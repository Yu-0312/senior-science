#!/usr/bin/env node
/* Exercise controls on the physical models in real lessons, independent of
   mission progress and of the abstract dial coordinates in the unit tests.
   node tools/lesson-grip-check.js URL chromium --all [--phone] [--teacher]
   node tools/lesson-grip-check.js URL webkit --boards --cpu --phone
   node tools/lesson-grip-check.js URL chromium --scenes --phone --drag
   node tools/lesson-grip-check.js URL chromium --phone --touch --cancel
*/
"use strict";
const fs=require("node:fs"),assert=require("node:assert/strict");
const args=process.argv.slice(2);
const base=new URL(args[0]||"http://127.0.0.1:8080/"),engine=args[1]||"chromium";
const flag=k=>args.includes("--"+k),val=k=>args.find(s=>s.startsWith("--"+k+"="))?.split("=")[1];
const teacher=flag("teacher"),phone=flag("phone"),cpu=flag("cpu"),locked=flag("predict");
const width=Number(val("width"))||(phone?320:1366),height=Number(val("height"))||(phone?720:768);
const dir=process.env.LESSON_SHOTS;
async function run(browser){
  if(flag("touch"))assert(phone&&engine==="chromium","Raw touch requires --phone and Chromium");
  const ctx=await browser.newContext({viewport:{width,height},deviceScaleFactor:1,hasTouch:phone,
    colorScheme:flag("dark")?"dark":"light",reducedMotion:"reduce",serviceWorkers:"block"});
  if(base.protocol==="file:")await ctx.setOffline(true);
  await ctx.addInitScript(({teacher,cpu})=>{
    window.PhysicsLabNoAutoplay=true;
    try{
      localStorage.setItem("pl-view3d","2d");
      if(teacher){sessionStorage.setItem("pl-teacher-stage","1");localStorage.setItem("pl-demo-mode","1");}
    }catch{}
    if(cpu){
      const old=HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext=function(type,...args){return type.startsWith("webgl")?null:old.call(this,type,...args);};
    }
  },{teacher,cpu});
  let page,id,index=0,marks=0,dialogs=0,keys=0,choices=0,drags=0;
  const issues=[],notes=[],zombies=[];
  if(dir)fs.mkdirSync(dir,{recursive:true});
  const modal="dialog.lesson-adjust[open]";
  const visit=async()=>{
    if(page)await page.close();
    page=await ctx.newPage();page.setDefaultTimeout(15000);
    page.on("pageerror",e=>issues.push([id,e.message]));
    page.on("console",m=>{if(m.type()==="error")issues.push([id,m.text().slice(0,170)]);});
    await page.goto(new URL("index.html#"+(id==="projectile"?"freefall":"projectile")+"?step=try",base).href,{timeout:60000});
    await page.waitForFunction(()=>window.PhysicsLab?._hooks&&document.querySelector("#sim-root[data-sim-id]"));
    await page.evaluate(()=>window.PhysicsLab._hooks.onBuilt(c=>{window.currentLesson=c;}));
  };
  await visit();
  const [boards,scenes]=await page.evaluate(()=>[Object.keys(window.PhysicsLabBoards),Object.keys(window.PhysicsLabScenes)]);
  assert.equal(boards.length,210);assert.equal(scenes.length,16);
  const rows=val("id")?.split(",")||(flag("all")?[...boards,...scenes]:
    flag("boards")?boards:flag("scenes")?scenes:["apparent-weight","induction","transformer","photoelectric","malus-law","pendulum","solenoid-field","electric-potential"]);
  const settle=()=>page.evaluate(async()=>{for(let i=0;i<3;i++)await new Promise(next=>requestAnimationFrame(next));});
  const get=n=>page.evaluate(i=>window.currentLesson.states[i].get(),n);
  const tap=loc=>phone?loc.tap({timeout:4500}):loc.click({timeout:4500});
  const shot=name=>dir?page.screenshot({path:dir+"/"+id+"-"+name+".png"}):Promise.resolve();
  for(id of rows){
    let where="mount";
    if(index&&index%25===0)await visit();
    try{
      const scene=scenes.includes(id);
      assert(!scene||!cpu,"Dedicated scenes need WebGL");
      const hash=id+"?"+(teacher?"teach=1":locked?"step=guess":"step=try")+"&model=3d";
      await page.goto(new URL("index.html#"+hash,base).href,{waitUntil:"domcontentloaded",timeout:45000});
      const root=page.locator('#sim-root[data-sim-id="'+id+'"]');
      const panel=root.locator(scene?".lab3d":".board-volume[data-ready=true]").first();
      await panel.waitFor();await panel.scrollIntoViewIfNeeded();await settle();
      if(locked){
        assert.equal(await panel.locator("[data-axis]:visible").count(),0,"answer controls enabled before predicting");
        index++;continue;
      }
      const controls=panel.locator("[data-axis]:visible");
      await controls.first().waitFor({timeout:4500});await settle();
      const info=await panel.evaluate(p=>{
        const box=p.getBoundingClientRect();
        return [...p.querySelectorAll("[data-axis]")].filter(n=>n.offsetWidth&&n.offsetHeight).map(n=>{
          const r=n.getBoundingClientRect(),s=window.currentLesson.states[+n.dataset.axis.slice(1)];
          const edge=Math.min(r.left-box.left,r.top-box.top,box.bottom-r.bottom,box.right-r.right);
          const center=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
          return {axis:n.dataset.axis,name:n.textContent,desc:n.getAttribute("aria-label"),kind:s.kind,off:n.disabled,
            button:n.getAttribute("aria-haspopup"),edge:Math.floor(edge),size:Math.floor(Math.min(r.width,r.height)),
            blocked:center&&center!==n&&!n.contains(center)?center.className||center.nodeName:null};
        });
      });
      await shot("open");
      assert(info.length>0,"no controls");
      notes.push({id,info});marks+=info.length;
      for(const m of info){
        assert(m.desc&&!/NaN|undefined|null/.test(m.desc)&&!m.off&&m.button==="dialog",JSON.stringify(m));
        if(m.edge< -2||m.size<24||m.blocked)zombies.push([id,m]);
      }
      if(!flag("scan")){
        // A switch can turn off a manual control, e.g. a magnet in automatic motion.
        const axes=flag("every")?info.slice().sort((a,b)=>Number(b.kind==="number")-Number(a.kind==="number")):[info.find(m=>m.kind==="number"),info.find(m=>m.kind!=="number")].filter(Boolean);
        for(const m of axes){
          const k=m.axis,i=+k.slice(1),numeric=m.kind==="number";
          const handle=panel.locator('[data-axis="'+k+'"]:visible').first();
          const before=await get(i);
          where=k+" dialog";
          await tap(handle);
          const dlg=page.locator(modal);
          await dlg.waitFor({timeout:3500});await settle();
          assert(await dlg.isVisible(),"release dismissed a new dialog");
          const fit=await dlg.evaluate(d=>{const r=d.getBoundingClientRect();return [r.left,r.top,innerWidth-r.right,innerHeight-r.bottom,d.clientWidth-d.scrollWidth]});
          assert(Math.min(...fit)>=-1,"dialog bounds "+fit.join(","));
          if(numeric){
            const slider=dlg.locator("input");
            const [start,lo,hi]=await slider.evaluate(n=>[n.valueAsNumber,+n.min,+n.max]);
            const up=start!==hi;
            assert(Number.isFinite(start)&&Number.isFinite(lo)&&Number.isFinite(hi)&&lo<hi);
            await slider.press(up?"End":"Home");
            assert.equal(await get(i),before,"draft changed a live parameter");
            await page.keyboard.press("Escape");
            await dlg.waitFor({state:"detached"});
            assert.equal(await get(i),before);
            where=k+" keyboard";
            await handle.focus();
            await page.keyboard.press(up?"ArrowUp":"ArrowDown");await settle();
            assert.notEqual(await get(i),before,"key did not move the control");
            await page.keyboard.press(up?"ArrowDown":"ArrowUp");await settle();
            const restored=await get(i);
            assert(Math.abs(restored-before)<1e-6*Math.max(1,Math.abs(before)),"moved back to "+restored+" from "+before);
            keys++;
            if(flag("drag")||flag("touch")||flag("cancel")){
              const inspect=async()=>{
                assert.equal(await get(i),before,"preview changed the instrument");
                const caption=panel.locator(".model-reading:visible");
                assert(await caption.count(),"missing draft value while holding");
                if(flag("hold"))await shot(k+"-hold");
              };
              if(flag("cancel")){
                where=k+" cancel";
                await drag(page,panel,handle,"escape",inspect);
                await settle();
                assert.equal(await get(i),before,"Escape failed to discard drag");
                assert.equal(await dlg.count(),0);
                assert.equal(await panel.locator(".model-reading:visible").count(),0);
              }
              where=k+" drag";
              await drag(page,panel,handle,flag("touch")?"touch":"mouse",inspect);
              await settle();
              assert.notEqual(await get(i),before,"drag did not change the parameter");
              assert.equal(await dlg.count(),0,"drag opened dialog");drags++;
            }
          }else{
            const alt=dlg.locator('.axis-options [aria-pressed="false"]').first();
            await tap(alt);
            assert.equal(await get(i),before);
            await tap(dlg.locator('[data-action="apply"]'));
            await dlg.waitFor({state:"detached"});await settle();
            assert.notEqual(await get(i),before,"choice did not change");choices++;
          }
          dialogs++;
        }
      }
    }catch(e){
      issues.push([id,where,e.message.slice(0,240)]);
      console.log("FAIL",id,where,e.message.split("\n")[0].slice(0,180));
      await shot("error").catch(()=>{});
      if(index+1<rows.length)await visit();
    }
    index++;
    if(index%25===0)console.log(index,marks,dialogs,keys,choices,drags,issues.length);
  }
  if(dir)fs.writeFileSync(dir+"/review.json",JSON.stringify({issues,zombies,notes},null,1));
  await ctx.close();
  console.log(JSON.stringify({base,engine,width,height,index,marks,dialogs,keys,choices,drags,hidden:zombies.length,first:zombies.slice(0,3),issues:issues.slice(0,8)}));
  assert.equal(issues.length,0);assert.equal(zombies.length,0);
}

// Read the projected SVG guide that the student sees. Choose a point along
// its longest reachable stroke, without calling the simulation setter.
async function drag(page,panel,handle,mode,check){
  await handle.scrollIntoViewIfNeeded();
  const r=await handle.boundingBox(),x=r.x+r.width/2,y=r.y+r.height/2;
  const session=mode==="touch"?await page.context().newCDPSession(page):null;
  const touch=(type,x,y)=>session.send("Input.dispatchTouchEvent",{type,touchPoints:x==null?[]:[{x,y,id:1}]});
  if(session)await touch("touchStart",x,y);
  else{
    await page.mouse.move(x,y);
    await page.mouse.down();
  }
  try{
    const p=await panel.locator(".grip-guide").first().evaluate((svg,{x,y})=>{
      const path=svg.querySelector("path"),cursor=svg.querySelector("circle");
      const start=[+cursor.getAttribute("cx"),+cursor.getAttribute("cy")];
      const L=path.getTotalLength(),pts=[];
      for(let i=0;i<=30;i++){
        const q=path.getPointAtLength(i*L/30);
        const a=x+q.x-start[0],b=y+q.y-start[1];
        if(a>=3&&a<innerWidth-3&&b>=3&&b<innerHeight-3)pts.push([a,b,Math.hypot(a-x,b-y)]);
      }
      return pts.sort((a,b)=>b[2]-a[2])[0];
    },{x,y});
    assert(p&&p[2]>=4,"no stroke inside the screen");
    if(session){
      for(let i=1;i<=4;i++)await touch("touchMove",x+(p[0]-x)*i/4,y+(p[1]-y)*i/4);
    }else await page.mouse.move(p[0],p[1],{steps:4});
    await check();
    if(mode==="escape")await page.keyboard.press("Escape");
  }finally{
    if(session){
      try{await touch("touchEnd");}finally{await session.detach();}
    }else await page.mouse.up();
  }
}
(async()=>{
  const b=await require("playwright")[engine].launch({args:engine==="chromium"?["--enable-unsafe-swiftshader"]:[]});
  try{await run(b);}finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
