#!/usr/bin/env node
// node tools/mobile-task-check.js URL chromium [--3d] [--cpu] [--touch]
// Check a fresh student's initial viewport before tapping or scrolling.
// Optional MOBILE_SHOTS=dir saves the report and captures failures.
"use strict";
const fs=require("node:fs"),assert=require("node:assert/strict");
const [url="http://127.0.0.1:49455/",engine="chromium",...args]=process.argv.slice(2);
const dir=process.env.MOBILE_SHOTS, [w,h]=(args.find(s=>/^\d+x\d+$/.test(s))||"375x812").split("x");
let changes=0, cameras=0, panels=0, chapters=0;
const option=k=>args.includes("--"+k),solid=option("3d"),n=Number(w),t=Number(h);
const only=args.find(x=>x.includes("--only="))?.split("=")[1].split(",");
if(dir)fs.mkdirSync(dir,{recursive:true});
(async()=>{
const b=await require("playwright")[engine].launch(engine==="chromium"?{args:["--enable-unsafe-swiftshader"]}:{});
try{
 const ctx=await b.newContext({viewport:{width:n,height:t},hasTouch:true,reducedMotion:"reduce",serviceWorkers:"block"});
 await ctx.addInitScript(use=>{
  window.PhysicsLabNoAutoplay=true;
  localStorage.setItem("pl-view3d","2d");
  if(use){
    const get=HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext=function(k,...a){return k.startsWith("webgl")?null:get.call(this,k,...a)};
  }
 },option("cpu"));
 if(url.startsWith("file:"))await ctx.setOffline(true);
 const errors=[],stats=[],misses=[],manual=[],issues=[];
 let now;
 async function fresh(){
  const p=await ctx.newPage();
  p.on("pageerror",e=>errors.push([now,e.message]));p.setDefaultTimeout(6500);
  return p;
 }
 let p=await fresh();
 await p.goto(url);
 const modules=await p.evaluate(()=>window.PhysicsLabCurriculum.modules.map(m=>m.experiments.map(e=>e.id)));
 const ids=modules.flat();
 assert.equal(ids.length,226);
 for(const id of (only||ids)){
  now=id;
  try{
   if(!option("continue")&&modules.some(m=>m[0]===id)){
    await p.close(); p=await fresh();
   }
   const url2=new URL("#"+id+"?step=try"+(solid?"&model=3d":""),url);
   await p.goto(url2.href,{waitUntil:"domcontentloaded"});
   if(option("continue")&&modules.some(m=>m[0]===id)&&id!==ids[0]){
    await p.waitForSelector('#chapter-checkpoint:visible,#sim-root[data-sim-id="'+id+'"][data-step="try"] .path-title');
    if(await p.locator("#chapter-checkpoint").isVisible()){
     for(let i=0;i<3;i++){
      await p.locator(".checkpoint-choice").nth(i%2).tap();
      await p.locator(".checkpoint-feedback").waitFor();
      await p.locator(".checkpoint-next").tap();
     }
     await p.locator(".checkpoint-next").tap();
     await p.locator("#chapter-checkpoint").waitFor({state:"hidden"});
     chapters++;
    }
   }
   await p.locator('#sim-root[data-sim-id="'+id+'"][data-step="try"] .path-title').first().waitFor();
   const board=await p.evaluate(id=>!!window.PhysicsLabBoards[id],id);
   if(solid&&(board||!option("cpu")))await p.locator(board?'.board-volume[data-ready="true"]':'.lab3d-canvas').first().waitFor();
   await p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done(true)))));
   const row=await p.evaluate(id=>{
    const root=document.querySelector("#sim-root"),find=q=>root.querySelector(q);
    const seen=s=>Array.from(root.querySelectorAll(s)).filter(n=>n.offsetWidth&&n.offsetHeight);
    const trial=!!find(".path-now");
    const el=seen(".sim-controls .is-key input[type=range],.sim-controls .is-key button:not([disabled])")[0]||seen(".sim-controls .is-key")[0];
    const first=seen(".path-first button,.path-first input,.path-first select").sort((a,b)=>a.getBoundingClientRect().top-b.getBoundingClientRect().top)[0];
    const ctrl=trial?el:first;
    const box=x=>x?.getBoundingClientRect(),bottom=x=>Math.ceil(box(x)?.bottom||0);
    const action=box(ctrl),title=box(find(".path-title")),screen=box(find(".sim-canvas-wrap"));
    const top=action&&action.top+action.height/2;
    const hit=top&&top<innerHeight?document.elementFromPoint(action.left+action.width/2,top):null;
    const blocked=!ctrl || ctrl.disabled ? "inactive" : !hit ? "outside" :
      !hit.contains(ctrl)&&!ctrl.contains(hit)?hit.className||hit.tagName:null;
    const overflow=seen(".path-title,.sim-stage,.view3d-bar,.sim-control-deck,.sim-controls,.path-range,.readout.is-key")
      .filter(e=>e.scrollWidth-e.clientWidth>2).map(e=>e.className);
    if(document.documentElement.scrollWidth>innerWidth+1)overflow.push("document");
    return {id,trial,el:!!el,title:Math.floor(title.top),lead:Math.ceil(title.height),screen:Math.floor(screen.top),
     h:Math.round(screen.height),view:Math.round(box(find(".view3d-bar"))?.height||0),panel:bottom(find(".sim-visual-panel")),reading:bottom(find(".readout.is-key")),
     control:bottom(ctrl),kind:ctrl?.className||ctrl?.tagName,blocked,overflow};
   },id);
   stats.push(row);
   const bad=(row.trial&&(!row.el||row.title>row.screen))||row.blocked||row.overflow.length;
   const missesEnd=row.control>t||!row.control;
   if(!row.trial)manual.push(row);
   if(bad)issues.push(row);
   if(missesEnd)misses.push(row);
   if(dir&&(only||bad||missesEnd||!row.trial))await p.screenshot({path:dir+"/"+id+".png"});
   if(!bad&&option("touch")){
    if(row.trial){
     const control=p.locator(".sim-controls .is-key input[type=range]").first();
     const previous=await control.inputValue();
     const ratio=await control.evaluate(el=>(+el.value-Number(el.min))/(Number(el.max)-Number(el.min)));
     if(await control.isVisible()){
      const {width,height}=await control.boundingBox();
      await control.tap({position:{x:Math.round(width*(ratio>.5?.18:.82)),y:Math.round(height/2)}});
     }else{
      const step=p.locator(".sim-controls .is-key .stepper-btn:enabled");
      await (ratio>.5?step.first():step.last()).tap();
     }
     assert.notEqual(await control.inputValue(),previous,"Parameter did not change on tap");
     changes++;
    }else{
     await p.locator(".path-first button:visible:enabled,.path-first input:visible:enabled,.path-first select:visible:enabled").first().tap({trial:true});
    }
    const more=p.locator(".path-readings");
    if(await more.isVisible()){
     await more.tap();
     assert.equal(await more.getAttribute("aria-expanded"),"true");
     assert.ok((await p.locator(".sim-readouts>.readout:visible").count())>=2);
     await more.tap();
     assert.equal(await more.getAttribute("aria-expanded"),"false");
     panels++;
    }
    const view=p.locator(".view3d-menu");
    if(await view.isVisible()){
     await view.tap();
     assert.equal(await view.getAttribute("aria-expanded"),"true");
     assert.ok(await p.locator(".view3d-cams button:visible").count());
     await view.press("Escape");
     assert.equal(await view.getAttribute("aria-expanded"),"false");
     cameras++;
    }
   }
  }catch(e){
   errors.push([id,String(e).slice(0,350)]);console.log(id,String(e).slice(0,280));
   if(dir)await p.screenshot({path:dir+"/"+id+"-error.png"}).catch(()=>{});
  }
  if(modules.some(m=>m.at(-1)===id)){
   console.log(stats.length,misses.length,issues.length,errors.length);
  }else if(!option("continue")&&(stats.length+errors.length)%35===0){
   await p.close();p=await fresh();console.log(stats.length,misses.length,issues.length,errors.length);
  }
 }
 if(dir)fs.writeFileSync(dir+"/report.json",JSON.stringify({stats,misses,manual,issues,errors},null,1));
 console.log(JSON.stringify({url,engine,n,t,solid,count:stats.length,changes,panels,cameras,chapters,manual:manual.length,misses:misses.length,numeric:misses.filter(v=>v.trial).length,issues:issues.length,errors:errors.length,first:errors.slice(0,2)}));
 assert.deepEqual(errors,[]);
 assert.deepEqual(issues,[]);
 assert.deepEqual(misses,[]);
 if(!only){
  assert.equal(stats.length,226); assert.equal(manual.length,11);
  if(option("continue"))assert.ok(chapters>0);
  if(option("touch")){
   assert.equal(changes,215);
   assert.ok(panels>150);
   if(solid)assert.equal(cameras,option("cpu")?210:226);
  }
 }
}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
