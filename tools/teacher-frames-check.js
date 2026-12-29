#!/usr/bin/env node
// node tools/teacher-frames-check.js <site root> chromium [--all] [--phone] [--tiny] [--dark]
// All measurements stay in an isolated context. Verify that images are
// produced by a separate model and that a snapshot opens the correct node.
"use strict";
const assert = require("node:assert/strict"), fs = require("node:fs");
const base = new URL(process.argv[2] || "http://127.0.0.1:49455/");
const engine = process.argv[3] || "chromium";
const opt = flag=>process.argv.includes("--" + flag);
const size = opt("tiny") ? [320,736] : opt("phone") ? [375,812] : [1310,840];
const dir = process.env.FRAME_SHOTS;
const only = process.argv.find(x => x.startsWith("--id="))?.slice(5).split(",");
const sample = ["freefall","uniform-accel","pendulum","projectile","gas","resonance","inertia","photoelectric",
  "double-slit","mass-energy","geiger-statistics","bohr-hydrogen","relative-motion","ac-generator","impulse"];
async function check(browser){
  if(dir)fs.mkdirSync(dir,{recursive:true});
  const ctx = await browser.newContext({viewport:{width:size[0],height:size[1]},hasTouch:opt("touch"),serviceWorkers:"block",reducedMotion:"reduce"});
  const page=await ctx.newPage(),errors=[],issues=[],same=[],noop=[];
  const review=process.env.FRAME_REVIEW;
  if(review) {
    fs.mkdirSync(review,{recursive:true});
    await page.addInitScript(()=>addEventListener("message",e=>{
      if(e.data?.type==="teacher-preview" && e.source===document.querySelector(".lesson-engine")?.contentWindow)
        window.previewRows=e.data.rows.map(({label,reading,metrics})=>({label,reading,metrics}));
    }));
  }
  page.setDefaultTimeout(12500);
  if(base.protocol==="file:")await ctx.setOffline(true);
  page.on("pageerror",e=>errors.push(e.message));
  await page.addInitScript(d=>{localStorage.setItem("pl-theme",JSON.stringify(d?"dark":"light"));localStorage.setItem("pl-view3d","2d");},opt("dark"));
  await page.goto(new URL("#prepare",base).href,{timeout:60000});
  const q=s=>page.locator(s);
  await q(".lesson-frames").first().waitFor();
  const original=() => page.evaluate(()=> {
    const root = document.getElementById("sim-root");
    return [location.href, root.dataset.simId, root._teacherMoments.index,
      [...root.querySelectorAll("input, select")].map(n=>n.value),
      localStorage.getItem("pl-teacher-lesson-v1")];
  });
  const before=await original();
  await q(".lesson-frames").first().click();
  await q(".lesson-filters input").fill("no matches here");
  assert.equal(await q(".lesson-engine").count(),0);
  await q(".lesson-filters input").fill("");
  await page.evaluate(()=>{while(document.querySelector(".lesson-btn.more"))document.querySelector(".lesson-btn.more").click();});
  const ids=await page.evaluate(()=>Array.from(document.querySelectorAll(".lesson-frames"),n=>n.getAttribute("aria-controls").slice(15)));
  assert.equal(ids.length,226);
  const targets=only || (opt("all") ? ids : sample.filter(id => ids.includes(id)));
  assert.ok(targets.length>0);
  let count=0, n=0, readings=0, pairs=0;
  for(const id of targets) {
    try {
      const prefix="#lesson-options-"+id;
      const toggle=q(".lesson-frames[aria-controls='lesson-options-"+id+"']");
      const strip=q(prefix);
      await toggle.click();
      await page.waitForFunction(selector=>document.querySelector(selector)?.matches(".with-frames .lesson-strip") ||
        !document.querySelector(".lesson-engine"),prefix);
      const value=await strip.evaluate(async strip=>{
        const group=strip.closest(".lesson-unit"),images=Array.from(strip.querySelectorAll(".frame-shot"));
        if(!images.length)throw Error("no preview " + document.querySelector(".lesson-notice").textContent);
        const issues=[],labels=[];
        await Promise.all(images.map(im=>im.decode()));
        await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
        for(const im of images) {
          await im.decode();
          const target=im.closest("button"),label=target.querySelector(".frame-title");
          const btn=target.parentNode.querySelector(".lesson-add");
          if(im.naturalWidth<230 || im.naturalHeight<70)issues.push("low resolution " + im.naturalWidth+"x"+im.naturalHeight);
          const ctx=document.createElement("canvas").getContext("2d",{willReadFrequently:true});
          ctx.drawImage(im,0,0,300,150);
          const rgba=new Uint32Array(ctx.getImageData(0,0,300,150).data.buffer);
          const colors=new Set(rgba).size;
          if(colors<24)issues.push("blank "+label.textContent+" "+colors+" "+rgba[0]+"/"+im.src.length);
          for (const node of [label,target.querySelector(".frame-reading")]) {
            if(!node||node.scrollWidth>node.clientWidth+1)issues.push("overflow");
            if(node && node.textContent) {
              const range=document.createRange();
              range.selectNodeContents(node);
              const r=range.getBoundingClientRect(),b=btn.getBoundingClientRect();
              if(r.right>b.left+.1&&r.bottom>b.top+.1)issues.push("overlaps +");
            }
          }
          if(!label||!label.textContent.trim())issues.push("empty node");
          labels.push(label?.textContent);
        }
        for(const node of [group,strip,group.parentNode,document.querySelector(".lesson-grid")]){
          if(node.scrollWidth>node.clientWidth+1)issues.push("scroll "+node.className+" "+node.scrollWidth+"/"+node.clientWidth);
        }
        return {labels,shots:images.length, all:strip.querySelectorAll(".lesson-jump").length, unique:new Set(images.map(im=>im.src)).size,
          readings:[...strip.querySelectorAll(".frame-reading")].filter(n=>n.textContent).length,issues};
      });
      if(dir && (sample.includes(id)||only||value.issues.length))await page.screenshot({path:dir+"/"+id+".png"});
      if(review) {
        const item=await page.evaluate(id=>({
          id, title:document.querySelector("#lesson-options-"+id).closest(".lesson-unit").querySelector("h3").textContent,
          rows:window.previewRows, questions:PhysicsLab.teacherQuestions[id]
        }),id);
        assert.deepEqual(item.rows.map(r=>r.label),value.labels);
        fs.writeFileSync(review+"/"+id+".json",JSON.stringify(item,null,1));
      }
      assert.deepEqual(value.issues,[]);
      assert.equal(value.shots,value.all);
      assert.equal(await q(".lesson-engine").count(),0);
      if(value.unique<value.shots)same.push([id,value.unique,value.shots]);
      if(value.readings<value.shots)noop.push(id);
      count+=value.shots;readings+=value.readings;n++;
      if(opt("compare") || opt("slides") || sample.includes(id)) {
        const open=q(prefix).locator("..").locator(".frame-actions .frame-compare");
        await open.click();
        const dialog=q("dialog.frame-lens[open]"), picks=dialog.locator("select"), grip=dialog.locator("input");
        const left=picks.first(), right=picks.last();
        const options=await left.locator("option").count();
        assert.ok(options>=2);
        const [a,b,question,metrics]=await page.evaluate(id=>PhysicsLab.teacherPairs[id],id);
        const first=String(a-1),last=String(b-1);
        assert.equal(await left.inputValue(),first);
        assert.equal(await right.inputValue(),last);
        assert.equal(await dialog.locator(".frame-lead p").textContent(),question);
        assert.equal(await dialog.locator(".frame-data > div").first().locator("span").count(),metrics.length);
        await left.selectOption({value:last});
        assert.equal(await right.inputValue(),first);
        await left.selectOption({value:first});
        assert.equal(await right.inputValue(),last);
        let visits=0;
        for(let i=0;i<options;i++)for(let j=i+1;j<options;j++){
          await left.selectOption({value:String(i)});
          await right.selectOption({value:String(j)});
          const expected=await page.evaluate(([id,labels])=>{
            const {title,kind}=PhysicsLab.teacherIndex[id];
            return labels.map(label=>kind==="compare" && /^[-−+]?\d/.test(label) ? title+" · "+label : label);
          },[id,[value.labels[i],value.labels[j]]]);
          assert.deepEqual(await dialog.locator(".frame-data strong").allTextContents(),expected);
          const errors=await dialog.evaluate(async (panel,[i,j])=>{
            const out=[];
            const images=panel.querySelectorAll("img");
            await Promise.all(Array.from(images,im=>im.decode()));
            for(const [index,n] of [i,j].entries()) {
              if(images[index].src!==document.querySelector(".with-frames .lesson-jump[data-index='"+n+"'] .frame-shot").src)
                out.push("wrong capture");
            }
            if(images[0].naturalWidth!==images[1].naturalWidth || images[0].naturalHeight!==images[1].naturalHeight)
              out.push("incompatible image size");
            const [a,b]=Array.from(images,im=>im.getBoundingClientRect());
            if(Math.abs(a.width-b.width)+Math.abs(a.height-b.height)>.5 || a.width<220 || a.height<55)out.push("incompatible frames");
            for (const node of [panel,...panel.querySelectorAll(".frame-pane,.frame-data,.frame-data>div,.frame-tools button,.frame-hint")]){
              if(node.scrollWidth>node.clientWidth+1)out.push("overflow "+node.className+" "+node.scrollWidth+"/"+node.clientWidth);
            }
            return out;
          },[i,j]);
          assert.deepEqual(errors,[]);
          visits++;
        }
        pairs+=visits;
        if(dir && (sample.includes(id)||only))await page.screenshot({path:dir+"/lens-"+id+".png"});
        const rect=await grip.boundingBox(), y=rect.y+rect.height*.6;
        await page.mouse.move(rect.x+rect.width*.5,y);
        await page.mouse.down();
        await page.mouse.move(rect.x+rect.width*.28,y,{steps:3});
        await page.mouse.up();
        const pos=Number(await grip.inputValue());
        assert.ok(Math.abs(pos-28)<=1,"drag gave "+pos);
        await grip.press("ArrowRight");
        assert.equal(Number(await grip.inputValue()),pos+1);
        for(const n of [100,0,50]){
          await dialog.locator("[data-position='"+n+"']").click();
          assert.equal(Number(await grip.inputValue()),n);
        }
        if (opt("touch")) {
          await grip.tap({position:{x:rect.width*.78,y:rect.height*.7}});
          assert.ok(Math.abs(Number(await grip.inputValue())-78)<=1);
          if (engine==="chromium" && n===1) {
            const session=await ctx.newCDPSession(page), point=await grip.boundingBox();
            for(const [type,f] of [["touchStart",.8],["touchMove",.68],["touchMove",.31],["touchEnd",0]]) {
              const touchPoints=f?[{x:point.x+point.width*f,y:point.y+point.height*.6}]:[];
              await session.send("Input.dispatchTouchEvent",{type,touchPoints});
            }
            await page.waitForFunction(()=>Math.abs(Number(document.querySelector(".frame-handle").value)-31)<=1);
            await session.detach();
          }
        }
        const split=await grip.inputValue();
        const dual=dialog.locator(".frame-side");
        if(opt("slides")) {
          await left.selectOption({value:first});
          await right.selectOption({value:last});
          assert.equal(await dialog.locator(".frame-lead p").textContent(),question);
        }
        await dual.click();
        assert.equal(await grip.isVisible(),false);
        const check=await dialog.evaluate(async panel=>{
          const ims=[...panel.querySelectorAll(".frame-wipe img")];
          await Promise.all(ims.map(im=>im.decode()));
          const [a,b]=ims.map(im=>im.getBoundingClientRect());
          return [
            a.width>225 && a.height>55 && Math.abs(a.width-b.width)<1,
            innerWidth>660 ? b.left>a.right : b.top>a.bottom,
            getComputedStyle(ims[1]).clipPath==="none",
            panel.scrollWidth<=panel.clientWidth+1,
            panel.querySelectorAll(".frame-ask").length===2
          ];
        });
        assert.deepEqual(check,[true,true,true,true,true],"parallel positions, images and prompts");
        if(dir && (sample.includes(id)||only))await page.screenshot({path:dir+"/dual-"+id+".png"});
        if (opt("slides") || (opt("png") && (opt("all")||sample.includes(id)||only))) {
          const [file]=await Promise.all([page.waitForEvent("download",{timeout:5000}),dialog.locator(".frame-save").click()]);
          assert.ok(file.suggestedFilename().startsWith("PhysicsLab-"+id+"-"));
          const path=await file.path(),bytes=fs.readFileSync(path);
          assert.equal(bytes.toString("ascii",1,4),"PNG");
          assert.deepEqual([bytes.readUInt32BE(16),bytes.readUInt32BE(20)],[1920,1080]);
          if(dir&&(opt("slides")||sample.includes(id)||only))await file.saveAs(dir+"/slide-"+id+".png");
          await file.delete();
        }
        await dual.click();
        assert.equal(await grip.isVisible(),true);
        assert.equal(await grip.inputValue(),split);
        if (n%2) await page.keyboard.press("Escape");
        else await dialog.locator(".lesson-close").click();
        await dialog.waitFor({state:"detached",timeout:4000});
        assert.ok(await open.evaluate(el=>el===document.activeElement));
        assert.equal(await q("dialog.lesson[open]").count(),1);
      }
      await toggle.click();
      assert.equal(await strip.locator(".frame-shot").count(),0);
      assert.deepEqual(await strip.locator(".lesson-jump").allTextContents(),value.labels);
    } catch(e) {
      const msg=[id,e.message.slice(0,170)];
      issues.push(msg);console.error(...msg);
      if(await q("dialog.frame-lens[open]").count()){
        if(dir) await page.screenshot({path:dir+"/fail-"+id+".png"});
        await page.keyboard.press("Escape");
      }
      if(issues.length>=8)break;
      const btn=q(".lesson-frames[aria-controls='lesson-options-"+id+"'][aria-expanded=true]");
      if(await btn.count())await btn.click();
    }
  }
  assert.deepEqual(await original(),before);
  console.log(JSON.stringify({site:base.href,engine,size,n,count,readings,pairs,same,noop,errors,issues}));
  assert.deepEqual(same,[]);
  assert.deepEqual(noop,[]);
  assert.deepEqual(errors,[]);
  assert.equal(issues.length,0);
  if (opt("all")&&!only)assert.equal(count,720);
  const id="freefall", key=".lesson-frames[aria-controls=lesson-options-freefall]";
  await q(key).click();
  const chosen=q("#lesson-options-freefall .lesson-option").nth(2);
  await chosen.locator(".frame-shot").waitFor();
  await chosen.locator(".lesson-add").click();
  assert.equal(await q(".lesson-entry").count(),1);
  await chosen.locator(".frame-shot").click();
  await page.waitForFunction(()=>location.hash==="#freefall?teach=3" && document.querySelector("#sim-root")?._teacherMoments?.index===2);
  assert.equal(await q(".lesson-engine").count(),0);
  await ctx.close();
}
(async()=>{
  const browser=await require("playwright")[engine].launch({args:engine==="chromium"?["--enable-unsafe-swiftshader"]:[]});
  try{await check(browser);}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
