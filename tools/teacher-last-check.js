// node tools/teacher-last-check.js <site> chromium [--all] [--width=1280] [--height=720]
// Switch between real nodes. The remembered picture may use empty space
// below the controls, but never change the size of the main instrument.
"use strict";
const assert=require("node:assert/strict"),fs=require("fs");
const root=new URL(process.argv[2]||"http://127.0.0.1:49455/");
const engine=process.argv[3]||"chromium";
const dir=process.env.LAST_SHOTS;
const opt=k=>Number(process.argv.find(s=>s.startsWith("--"+k+"="))?.split("=")[1]);
const width=opt("width")||1366,height=opt("height")||768;
const ids=["pendulum","projectile","uniform-accel","freefall","incline","coupled-oscillators",
"collision","recoil","gas","heat-engine-principle","mutual-induction","rail-rods","fiber-optics","photoelectric","double-slit"];
(async()=>{
  if(dir)fs.mkdirSync(dir,{recursive:true});
  const b=await require("playwright")[engine].launch();
  const all=process.argv.includes("--all"),faults=[];
  let i=0,shown=0,returns=0,id;
  try {
    const ctx=await b.newContext({viewport:{width,height},serviceWorkers:"block",reducedMotion:"reduce"});
    await ctx.addInitScript(()=>{
      sessionStorage.setItem("pl-teacher-stage","1");localStorage.setItem("pl-demo-mode","1");
      localStorage.setItem("pl-view3d","2d");window.PhysicsLabNoAutoplay=true;
    });
    const p=await ctx.newPage();p.setDefaultTimeout(22000);
    p.on("pageerror",e=>faults.push([id,e.message]));
    await p.goto(root.href);
    const settle=()=>p.evaluate(async()=>{
      for(let i=0;i<5;i++)await new Promise(f=>requestAnimationFrame(f));
    });
    const rows=all?await p.evaluate(()=>window.PhysicsLabCurriculum.modules.flatMap(m=>m.experiments.map(e=>e.id))):ids;
    for(id of rows){
      try{
        await p.goto(new URL("index.html#"+id+"?teach=1",root).href,{waitUntil:"domcontentloaded"});
        const host=p.locator('#sim-root[data-sim-id="'+id+'"]'),keys=host.locator(".moment-jump");
        const last=host.locator(".moment-last");
        await host.locator('.moment-jump[aria-pressed="true"]').waitFor({state:"attached"});
        await settle();
        assert(!await last.isVisible(),"new lesson displayed a stale node");
        const first=await keys.first().innerText();
        await keys.nth(1).click();
        await settle();
        const info=await host.evaluate(r=>{
          const el=r.querySelector(".moment-last"),side=r.querySelector(".stage-side");
          if(!el||el.hidden)return null;
          const a=el.getBoundingClientRect(),panel=side.getBoundingClientRect();
          const cv=el.querySelector("canvas");
          const d=cv.getContext("2d").getImageData(0,0,cv.width,cv.height).data;
          let colors=new Set();
          for(let i=0;i<d.length;i+=256)if(d[i+3])colors.add(d[i]+256*d[i+1]+65536*d[i+2]);
          return {edge:panel.bottom-a.bottom,room:cv.clientHeight,visible:colors.size,
            over:[...side.children].filter(n=>n!==el&&n.getBoundingClientRect().bottom>a.top+.1).map(n=>n.className),
            target:el.querySelector(".last-head strong").textContent};
        });
        if(dir&&(ids.includes(id)||i<2))await p.screenshot({path:dir+"/"+id+".png"});
        if(width<=740)assert(!info,"phone must retain the compact lesson");
        if(info){
          shown++;
          assert(info.edge>=-1&&info.room>=78&&info.visible>=5&&!info.over.length,JSON.stringify(info));
          assert.equal(info.target.replace(/\s/g,""),first.replace(/\s/g,""));
          await last.click();await settle();
          assert.equal(await keys.first().getAttribute("aria-pressed"),"true");
          assert.match(await last.locator(".last-head strong").textContent(),/^02/);
          assert.equal(await keys.first().evaluate(n=>n===document.activeElement),true);
          assert(new URL(await p.url()).hash.includes("teach=1"));
          returns++;
        }
        if(id==="pendulum"&&width>=1280){
          assert(info,"pendulum should have enough space");
          await host.locator(".guide-toggle").click();await settle();
          assert(!await last.isVisible(),"guided answers stay hidden");
        }
      }catch(e){faults.push([id,e.message.slice(0,240)]);}
      i++;
      if(i%50===0)console.log(i,shown,returns,faults.length);
    }
    console.log(JSON.stringify({root,engine,width,height,i,shown,returns,faults:faults.slice(0,12)}));
    assert.equal(faults.length,0);assert.equal(returns,shown);
    if(all)assert.equal(i,226);
  }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
