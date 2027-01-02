// node tools/studio-check.js https://senior-science.vercel.app/ chromium [--partial]
// Disposable browser profile. Drive the controls via pointer events and real UI navigation.
"use strict";
const assert=require("node:assert/strict");
const site=new URL("missions.html",process.argv[2]||"http://127.0.0.1:49318/").href;
const engine=process.argv[3]||"chromium";
const partial=process.argv.includes("--partial");
async function run(browser){
  const ctx=await browser.newContext({viewport:{width:375,height:808},reducedMotion:"reduce",serviceWorkers:"block"});
  const errors=[];
  ctx.on("page",p=>p.on("pageerror",e=>errors.push(e.message)));
  if(site.startsWith("file:"))await ctx.setOffline(true);
  const page=await ctx.newPage();page.setDefaultTimeout(25000);
  await page.goto(site,{waitUntil:"domcontentloaded"});
  await page.evaluate(()=>ProbeLab.prepareCatalogue());
  const ids=await page.evaluate(()=>Array.from(ProbeLab.studio.labs.keys()));
  if(!partial)assert.equal(ids.length,226);
  assert.equal(await page.locator(".ticket").count(),ids.length);
  const query=page.locator("input[type=search]");
  const prior=JSON.stringify({actions:[["aim",139,103],["shoot"]],proof:[["aim",139,103],["shoot"]]});
  await page.evaluate(value=>localStorage.setItem("probe-studio-v1-projectile",value),prior);
  await query.fill("projectile");
  await page.locator('a[href="#projectile/studio"]').click();
  const board=page.locator(".apparatus");
  await board.waitFor();
  assert(await page.locator(".archive").isVisible(),"missing previous session");
  assert.equal(await page.locator(".solved").count(),0,"old solution bypassed inquiry");
  const sample=await page.evaluate(()=>{
    const S=ProbeLab.studio,m=S.labs.get("projectile");
    const [key,x,y]=m.example[0],c=S.frame(m,m.initial).controls.get(key);
    return [c.x,c.y,x,y];
  });
  await board.scrollIntoViewIfNeeded();
  const r=await board.boundingBox();
  const point=(x,y)=>[r.x+r.width*x/480,r.y+r.height*y/240];
  await page.mouse.move(...point(sample[0],sample[1]));await page.mouse.down();
  await page.mouse.move(...point(sample[2],sample[3]),{steps:8});
  assert.equal(await page.locator(".transcript strong").count(),0);
  await page.mouse.up();
  await page.waitForSelector(".transcript strong");
  await page.reload({waitUntil:"domcontentloaded"});
  assert.equal(await page.locator(".transcript strong").count(),1);
  await page.locator('[data-action="undo"]').click();
  assert.equal(await page.locator(".transcript strong").count(),0);
  await page.locator('[data-action="hint"]').click();
  assert.equal(await page.locator('[data-action="hint"]').getAttribute("aria-pressed"),"true");
  await page.locator(".tool.drag").first().focus();
  await page.keyboard.press("Shift+ArrowLeft");
  await page.keyboard.press("Enter");
  await page.locator(".transcript strong").waitFor();
  await page.locator('[data-action="restart"]').click();
  await page.locator('[data-action="confirm"]').click();
  let total=0;
  const batch=3;
  for(let start=0;start<ids.length;start+=batch){
    // Short sessions avoid browser limits on rapid same-document navigations.
    const p=await ctx.newPage();
    await p.goto(site,{waitUntil:"domcontentloaded"});
    const stats=await p.evaluate(async(group)=>{
      const S=ProbeLab.studio;
      const visit=async path=>{
        await new Promise((ok,fail)=>{
          const timer=setTimeout(()=>fail(Error("route "+path)),6500);
          addEventListener("hashchange",()=>{clearTimeout(timer);ok();},{once:true});
          location.hash=path;
        });
      };
      let count=0;const failures=[];
      for(const id of group){
        try{
          const spec=S.labs.get(id),key="probe-studio-v3-"+id;
          const check=(x,text)=>{if(!x)throw Error(text);};
          const get=()=>S.load(spec);
          const safe=()=>check(document.documentElement.scrollWidth<=innerWidth+2,"mobile width");
          await visit(id+"/studio");
          const el=document.querySelector(".apparatus");
          check(el?.querySelector("svg").childElementCount,"scene");safe();
          check(!document.querySelector(".solved"),"already solved");
          const send=(type,x,y)=>{
            const r=el.getBoundingClientRect();
            el.dispatchEvent(new PointerEvent(type,{pointerId:1,pointerType:"mouse",isPrimary:true,bubbles:true,button:0,
              clientX:r.x+x*r.width/480,clientY:r.y+y*r.height/240}));
          };
          // Synthetic pointers have no browser-owned capture session.
          el.setPointerCapture=()=>{};
          let s=spec.initial;
          for(const act of spec.example){
            const v=S.frame(spec,s);
            const [name,x,y]=act,c=v.controls.get(name);
            const btn=Array.from(document.querySelectorAll(".tool")).find(b=>b.dataset.tool===name);
            check(btn&&!btn.disabled,name+" absent");
            if(c.kind==="drag"){
              send("pointerdown",c.x,c.y);
              for(let i=1;i<act.length;i+=2)send("pointermove",act[i],act[i+1]);
              send("pointerup",act.at(-2),act.at(-1));
            }else if(c.kind==="tap"){
              send("pointerdown",c.x,c.y);send("pointerup",c.x,c.y);
            }else btn.click();
            s=S.act(v,act);
            const actual=get().steps.at(-1).state;
            check(S.same(actual,s),name+" "+JSON.stringify(actual)+" vs "+JSON.stringify(s));
            if(name==="@next"){
              check(!get().proof,"checkpoint counted as completion");
              const stage=s.prior.length;
              check(document.querySelector(".brief").textContent===spec.stages[stage].goal,"incorrect prompt");
              check(document.querySelector(".pair-reading").textContent===v.reading,"wrong comparison");
              check(!document.querySelector(".paired").hidden,"comparison unavailable");
              check(!document.querySelector(".advance"),"skip button");
            }
            count++;
          }
          safe();check(get().proof&&document.querySelector(".solved"),"no proof");
          check(document.querySelector(".field-onward:not([hidden])")?.hash==="#"+id+"/transfer","missing student application");
          const saved=localStorage.getItem(key);
          await visit(id+"/demo");
          const nodes=document.querySelectorAll("[data-node]");
          check(nodes.length===spec.example.length+1,"teacher nodes");
          nodes[nodes.length-1].click();safe();check(document.querySelector(".solved"),"demo failed");
          check(document.querySelector(".field-onward:not([hidden])")?.hash==="#"+id+"/teach-field/1/start","missing guided application");
          const milestones=document.querySelectorAll(".phase-jump");
          check(milestones.length===spec.stages.length,"missing milestones");
          const groups=document.querySelectorAll(".node-group");
          check(groups.length===milestones.length,"missing chapter options");
          const next=document.querySelector('[data-action="next-node"]');
          const prev=document.querySelector('[data-action="previous-node"]');
          check(next.disabled&&!prev.disabled,"end of demo");
          for(const [idx,node] of Array.from(milestones).entries()){
            const chapter=spec.chapters[idx];
            check(node.textContent.includes(chapter)&&groups[idx].querySelector(".node-title").textContent.includes(chapter),"chapter title");
            node.click();
            check(document.querySelector(".brief").textContent===spec.stages[idx].goal,"teacher jump");
            const link="#"+id+"/demo/chapter-"+(idx+1);
            check(location.hash===link&&document.getElementById("language").hash===link,"chapter link");
            const buttons=groups[idx].querySelectorAll("[data-node]");
            check(groups[idx].classList.contains("active")&&buttons[0].getAttribute("aria-pressed")==="true","chapter start");
            check(buttons.length>=2&&buttons[buttons.length-1].classList.contains("answer-step"),"chapter reveal");
            for(const [j,target] of Array.from(buttons).entries()){
              if(j)next.click();else target.click();
              check(target.getAttribute("aria-pressed")==="true","chapter progression");
              const n=+target.dataset.node;
              const path="#"+id+"/demo"+(n?"/"+n:"");
              check(location.hash===path&&document.getElementById("language").hash===path,"shareable node "+n);
            }
            prev.click();
            check(buttons[buttons.length-2].getAttribute("aria-pressed")==="true","step back");
          }
          nodes[0].click();check(prev.disabled&&!next.disabled&&!document.querySelector(".solved")&&localStorage.getItem(key)===saved,"teacher isolation");
          for(const [i,stage] of spec.stages.entries()){
            await visit(id+"/demo/chapter-"+(i+1));
            check(document.querySelector(".brief").textContent===stage.goal,"direct chapter "+(i+1));
            const active=document.querySelector(".node-group.active");
            check(active.querySelector("[data-node]").getAttribute("aria-pressed")==="true","landed after chapter start");
            check(localStorage.getItem(key)===saved,"chapter link wrote to student history");
          }
        }catch(e){failures.push(id+" "+e.message);}
      }
      return [count,failures];
    },ids.slice(start,start+batch));
    total+=stats[0];errors.push(...stats[1]);await p.close();
    console.log(engine,Math.min(start+batch,ids.length),stats[1]);
  }
  // The primer tab is still on this exact URL. Reload to get the newer attempt.
  await page.reload({waitUntil:"domcontentloaded"});
  await page.locator(".maker.solved").waitFor();
  const transcript=()=>page.evaluate(()=>localStorage.getItem("probe-studio-v3-projectile"));
  const push=async name=>page.locator('[data-action="'+name+'"]').click();
  const before=await transcript();
  await page.locator(".field-onward").click();
  await page.locator('.field-room:not(.field-teach)[data-field=projectile]').waitFor();
  await page.goBack();
  await page.locator(".maker.solved").waitFor();
  assert.equal(await transcript(),before);
  assert.equal(await page.evaluate(()=>localStorage.getItem("probe-studio-v1-projectile")),prior);
  await push("compare-1");assert(await page.locator(".pair-grid").isVisible());
  assert.equal(await transcript(),before);
  await push("proof");await push("previous-frame");
  assert.equal(await page.locator(".maker.solved").count(),0);
  assert(await page.locator(".tool.drag").first().isDisabled());
  await push("next-frame");assert.equal(await page.locator(".maker.solved").count(),1);
  await push("leave");assert.equal(await transcript(),before);
  if(!site.startsWith("file:")){
    const duplicate=await ctx.newPage();await duplicate.goto(page.url());
    await push("undo");
    await duplicate.locator("[data-action=undo]").click();
    assert(await duplicate.locator(".conflict").isVisible());
    await duplicate.locator("[data-action=reload]").click();
    assert(!(await duplicate.locator(".conflict").isVisible()));
    await duplicate.close();
  }
  await page.goto(site+"#projectile/demo");
  await push("demo-1");
  assert(page.url().endsWith("#projectile/demo/1"));
  await page.reload({waitUntil:"domcontentloaded"});
  assert.equal(await page.locator(".transcript strong").count(),1);
  await push("share");
  const val=await page.locator(".studio-share input").inputValue();
  assert(val.endsWith((site.includes("/ja/")?"/ja/":"/")+"missions.html#projectile/studio"),val);
  assert.equal(await page.locator(".studio-code svg").count(),1);
  await push("close-share");
  assert(!(await page.locator(".studio-share").isVisible()));
  await page.setViewportSize({width:320,height:620});
  await page.goto(site+"#spring/studio");await page.locator(".apparatus").waitFor();
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));
  await page.emulateMedia({reducedMotion:"no-preference"});
  await push("motion");
  const svg=()=>page.locator(".apparatus svg:not(.stroke-layer)").innerHTML();
  const still=await svg();await page.waitForTimeout(190);
  assert.equal(still,await svg());
  console.log("actions",total,"errors",errors.length);
  assert.deepEqual(errors,[]);
  console.log("PASS",engine,site,ids.length);
  await ctx.close();
}
(async()=>{
  const b=await require("playwright")[engine].launch({timeout:90000});
  try{await run(b);}finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
