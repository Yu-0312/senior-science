#!/usr/bin/env node
/* node tools/first-look-check.js [URL] [chromium|webkit|firefox] [--tiny] [--all]
   Inspect the real dialogs at normal zoom, then try switching parts and
   teaching chapters. Do not seed or write student answers. */
"use strict";
const assert=require("node:assert/strict");
const args=process.argv.slice(2);
const site=new URL("missions.html",args[0]||"http://127.0.0.1:8080/"),engine=args[1]||"chromium";
const flag=name=>args.includes("--"+name);
const width=flag("tiny")?320:flag("phone")?390:1280,touch=width<500;
(async()=>{
  const browser=await require("playwright")[engine].launch();
  try{
    const ctx=await browser.newContext({viewport:{width,height:width===320?716:touch?816:800},
      reducedMotion:"reduce",serviceWorkers:"block",colorScheme:flag("dark")?"dark":"light",
      hasTouch:touch,isMobile:touch&&engine!=="firefox"});
    if(site.protocol==="file:")await ctx.setOffline(true);
    const page=await ctx.newPage(),errors=[];
    page.setDefaultTimeout(16500);
    page.on("pageerror",e=>errors.push(e.message));
    page.on("requestfailed",r=>{if(!r.failure()?.errorText.includes("ABORT")
      &&r.url().startsWith(site.origin+"/"))errors.push([r.url(),r.failure()?.errorText]);});
    const q=s=>page.locator(s),hit=s=>q(s).first()[touch?"tap":"click"]();
    const search=q("input[type=search]"),look=".look[open]",open=".first-look";
    const results=".specimen .ticket",ring=look+" .look-pin";
    await page.goto(site.href+"#list");
    await q(results).first().waitFor();
    const ja=await page.evaluate(()=>document.documentElement.lang==="ja");
    const saved=()=>page.evaluate(()=>Object.keys(localStorage).filter(k=>k.startsWith("probe-studio-")).map(k=>[k,localStorage[k]]));
    const before=await saved();
    assert.equal(await q(results).count(),226);
    assert.equal(await q(open).count(),226);
    const info=await page.evaluate(()=>{
      const S=ProbeLab.studio,spec=S.labs.get("pendulum")||S.outline.get("pendulum");
      return {chapter:spec.chapters[1],question:spec.question,term:ProbeLab.catalog.find(c=>c[0]==="pendulum")[1]};
    });
    // Full-width characters, mixed case, arbitrary order, a caption hidden
    // on the listing, and a word in a description only.
    await search.fill("ＰｅＮＤｕＬｕＭ");
    await page.waitForFunction(()=>!!ProbeLab.studio.notes);
    const partName=await page.evaluate(()=>ProbeLab.studio.partCaptions.get("pendulum")[2]);
    await search.fill(partName+"　"+info.term);
    const card='.ticket[href="#pendulum/studio"]';
    const trigger=card+" ~ .card-links .first-look";
    await q(trigger).waitFor();
    assert((await q(card).innerText()).includes(partName),"no evidence of match");
    await hit(trigger);
    await q(ring).waitFor();
    const label=look+' .look-options [aria-pressed="true"]';
    assert.equal((await q(label+" span").textContent()),partName,"wrong part");
    assert((await q(look+" .look-near").getAttribute("href")).endsWith("/parts/3"));
    assert.equal(await q("#look-question").textContent(),info.question);
    const zoom=look+" .look-lens",scene=look+" .look-scene";
    await hit(zoom);
    assert.equal(await q(scene+".magnified").count(),1);
    await hit(zoom);
    const target=await page.evaluate(()=>{
      const el=document.querySelector(".look-scene"),r=el.getBoundingClientRect();
      const [x,y]=ProbeLab.studio.photoPins.get("pendulum")[1];
      return {x:r.left+x*r.width/1000,y:r.top+y*r.height/1000};
    });
    if(touch)await page.touchscreen.tap(target.x,target.y);else await page.mouse.click(target.x,target.y);
    await page.waitForSelector(look+' .look-near[href="#pendulum/parts/2"]');
    await q(label).focus();await page.keyboard.press("ArrowRight");
    assert.equal((await q(label+" span").textContent()),partName);
    await page.keyboard.press("End");assert.equal(await q(look+' .look-options button:last-child[aria-pressed="true"]').count(),1);
    await page.keyboard.press("Home");assert.equal(await q(look+' .look-options button:first-child[aria-pressed="true"]').count(),1);
    await page.keyboard.press("Escape");
    await page.waitForFunction(()=>!document.querySelector(".look")&&document.activeElement.matches(".first-look"));
    await search.fill(info.question);
    assert.equal(await q(card).count(),1);
    await search.fill(info.chapter);
    assert.equal(await q(card).count(),1);
    await hit(trigger);await q(ring).waitFor();
    await hit(look+' .look-chapters a[href$="/chapter-2"]');
    await q(".demo-mode .brief").waitFor({state:"attached"});
    const verify=async()=>page.evaluate(()=>{
      const S=ProbeLab.studio,spec=S.labs.get("pendulum");
      const demo=S.history(spec,spec.example).findIndex(x=>x.state.prior.length===1);
      return [location.hash,document.querySelector(".brief").textContent===spec.stages[1].goal,
        Number(document.querySelector('.nodes [data-node][aria-pressed="true"]').dataset.node)===demo,
        document.querySelector("#language").hash];
    });
    const chapter="#pendulum/demo/chapter-2";
    assert.deepEqual(await verify(),[chapter,true,true,chapter]);
    await hit(".breadcrumb .back");
    await q(trigger).waitFor();
    assert.equal(await search.inputValue(),info.chapter);
    assert(await q(trigger).evaluate(e=>e===document.activeElement),"lost focus after returning");
    await hit(trigger);await q(ring).waitFor();
    await hit(look+' .look-chapters a[href$="/chapter-2"]');
    await q(".demo-mode .brief").waitFor({state:"attached"});
    await page.reload();
    await q(".demo-mode .brief").waitFor({state:"attached"});
    assert.deepEqual(await verify(),[chapter,true,true,chapter]);
    await hit("#language");await q(".demo-mode .brief").waitFor({state:"attached"});
    await page.waitForFunction(ja=>(document.documentElement.lang==="ja")!==ja,ja);
    assert.deepEqual(await verify(),[chapter,true,true,chapter]);
    await page.goto(site.href+"#measurements");await q(".meter-links").first().waitFor();
    await search.fill(partName+" "+info.term);
    await q('.ticket[href="#pendulum"] .match-note').waitFor();
    assert.equal(await q(".first-look").count(),0);
    await search.fill("");assert.equal(await q(results).count(),226);
    await hit('.switcher a[href="#list"]');
    await q(open).first().waitFor();
    await hit(open);await q(ring).waitFor();
    await hit(".look-close");
    await page.waitForFunction(()=>!document.querySelector(".look"));
    assert.deepEqual(await saved(),before);
    const counts=await page.evaluate(async all=>{
      const S=ProbeLab.studio,buttons=[...document.querySelectorAll(".first-look")];
      const issues=[];
      let parts=0,chapters=0,models=0;
      await ProbeLab.spatial.load("js/missions/part-notes.js");
      await ProbeLab.spatial.load("js/missions/bench-pins.js");
      for(const btn of buttons){
        const card=btn.closest(".specimen");
        const id=card.querySelector(".ticket").hash.slice(1).split("/")[0];
        const spec=S.labs.get(id)||S.outline.get(id),names=S.partCaptions.get(id),coordinates=S.photoPins.get(id);
        if(!all&&!["freefall","pendulum","photoelectric","lens","wave-types","hydrostatic-pressure","kepler-orbits"].includes(id))continue;
        models++;
        const check=(ok,...msg)=>{if(!ok)issues.push([id,...msg]);};
        btn.click();
        const d=document.querySelector(".look[open]");
        const closed=new Promise(resolve=>d.addEventListener("close",resolve,{once:true}));
        const $=s=>d.querySelector(s),$$=s=>Array.from(d.querySelectorAll(s));
        const pic=$(".look-scene img");
        await pic.decode();
        for(let i=0;i<5&&!$(".look-pin");i++)await new Promise(requestAnimationFrame);
        check(!!$(".look-pin"),"initial marker");
        const stage=$(".look-body"),nodes=$$(".look-chapters a"),bs=$$(".look-options button");
        check(pic.naturalWidth===960&&pic.naturalHeight===480,"picture resolution");
        check(bs.length===names.length,"parts");check(nodes.length===spec.stages.length,"chapters");
        check($("#look-title").textContent===spec.title&&$("#look-question").textContent===spec.question,"text");
        check($(".look-foot .open-model").getAttribute("href")==="?view=3d#"+id+"/studio","3D path");
        check($(".look-practice").hash==="#"+id+"/studio","practice");
        for(const [i,node] of nodes.entries()){
          check(node.hash==="#"+id+"/demo/chapter-"+(i+1)&&node.textContent.includes(spec.chapters[i]),"node "+i);
          chapters++;
        }
        const box=d.getBoundingClientRect();
        check(box.x>=-1&&box.y>=-1&&box.right<=innerWidth+1&&box.bottom<=innerHeight+1,"viewport");
        for(const n of [card,d,stage,...$$("button,a,.look-frame,.look-minor,.look-options")]){
          check(n.scrollWidth<=n.clientWidth+1,"overflow "+n.className,n.scrollWidth,n.clientWidth);
          if(n.matches("button,a"))check(n.getBoundingClientRect().height>=40&&n.getBoundingClientRect().width>=35,"target "+n.textContent,n.clientWidth,n.clientHeight);
        }
        for(const [i,b] of bs.entries()){
          b.click();parts++;
          check(b.getAttribute("aria-pressed")==="true"&&b.querySelector("span").textContent===names[i],"wrong selected "+i);
          check($(".look-near").hash==="#"+id+"/parts/"+(i+1),"part URL "+i);
          check($(".look-detail").textContent.includes(S.notes.get(id)[i]),"wrong note "+i);
          const pin=$(".look-pin");
          if(!pin){issues.push([id,"marker "+i]);continue;}
          const [x,y]=coordinates[i];
          check(Math.abs(x-parseFloat(pin.style.left)*10)<.01&&Math.abs(y-parseFloat(pin.style.top)*10)<.01,"point "+i);
          $(".look-lens").click();
          const p=pin.getBoundingClientRect(),v=$(".look-frame").getBoundingClientRect();
          check(p.x+p.width/2>v.x&&p.y+p.height/2>v.y&&p.x+p.width/2<v.right&&p.y+p.height/2<v.bottom,"cropped zoom "+i);
          $(".look-lens").click();
          check(stage.scrollWidth<=stage.clientWidth+1,"part name "+i);
        }
        d.close();await closed;
      }
      return {models,chapters,parts,bad:issues.length,issues:issues.slice(0,8)};
    },flag("all"));
    console.log(JSON.stringify({site:site.href,engine,ja,width,...counts,errors:errors.slice(0,6)}));
    assert.deepEqual(await saved(),before);
    assert.equal(counts.bad,0);assert.deepEqual(errors,[]);
    if(flag("all"))assert.deepEqual([counts.models,counts.chapters,counts.parts],[226,501,820]);
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
