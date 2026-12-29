// node tools/field-space-check.js URL chromium --all [--cpu] [--phone] [--grips] [--variants]
// Uses the public drawing and the camera's visible guide. No stored answer or
// internal state is injected. Each run owns a disposable browser context.
"use strict";
const assert=require("node:assert/strict");
const args=process.argv.slice(2),flag=s=>args.includes("--"+s);
const engine=args[1]||"chromium";
const base=new URL("missions.html?view=3d",args[0]||"http://127.0.0.1:49455/");
const cpu=flag("cpu"),grips=flag("grips"),phone=flag("phone")||flag("tiny");
const touch=flag("touch"),teacher=flag("teacher");
const width=flag("tiny")?320:phone?390:1280,height=flag("tiny")?700:phone?844:720;
const only=args.find(t=>t.startsWith("--id="))?.slice(5).split(",");
const sample=["freefall","projectile","refraction-slab","spring"];
const suite=Object.keys(require("./field-paths.json"));
const ids=only||(flag("all")?suite:sample);
async function run(browser){
  const ctx=await browser.newContext({viewport:{width,height},serviceWorkers:"block",reducedMotion:"reduce",
    hasTouch:touch,isMobile:touch,deviceScaleFactor:1});
  if(base.protocol==="file:")await ctx.setOffline(true);
  const p=await ctx.newPage(),issues=[],skipped=[],engines={},errors=[];
  const cd=touch?await ctx.newCDPSession(p):null;
  const touchAt=(type,x,y)=>cd.send("Input.dispatchTouchEvent",{type,touchPoints:x==null?[]:[{x,y}]});
  p.setDefaultTimeout(8000);
  p.on("pageerror",e=>errors.push([p.url(),e.message]));
  p.on("console",msg=>{if(msg.type()==="error"||msg.text().startsWith("3D "))errors.push([p.url(),msg.text().slice(0,200)]);});
  if(cpu&&engine!=="chromium")await p.addInitScript(()=>{
    const get=HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext=function(t,...args){return t.startsWith("webgl")?null:get.call(this,t,...args);};
  });
  let first=true,frames=0,parts=0,steps=0,switches=0,rotations=0,lowest=1,belowFold=0;
  const presentation={checked:0,hidden:0};
  const paint=()=>p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve(true)))));
  const instrument=p.locator(".volume .viewport");
  const btn=k=>p.locator('[data-action="'+k+'"]');
  const settings=()=>p.locator(".field-values select").evaluateAll(a=>a.map(n=>n.selectedIndex));
  async function inspect(name){
    await paint();
    const info=await p.evaluate(()=>{
      const items=[],q=document.querySelector(".volume .viewport"),c=q.querySelector("canvas");
      const bounds=q.getBoundingClientRect(),visible=Array.from(q.querySelectorAll(".instrument-mark:not([hidden])"));
      const thumb=document.createElement("canvas");
      thumb.width=160;thumb.height=90;
      const g=thumb.getContext("2d",{willReadFrequently:true});
      g.drawImage(c,0,0,160,90);
      const pixels=g.getImageData(0,0,160,90).data;
      let painted=0,checksum=0;
      for(let i=3;i<pixels.length;i+=4)if(pixels[i]>12){painted++;checksum+=pixels[i-2]*((i%113)+1);}
      if(painted<15||!checksum)items.push("empty rendering");
      const display=c.getBoundingClientRect();
      if(Math.abs(display.width-bounds.width)>3||Math.abs(display.height-bounds.height)>3)
        items.push(["canvas size",display.width,display.height,bounds.width,bounds.height]);
      if(document.documentElement.scrollWidth>innerWidth+1)items.push("horizontal scroll");
      const boxes=visible.map(m=>m.getBoundingClientRect());
      for(const [i,b] of boxes.entries()){
        if(b.x<bounds.x-1||b.y<bounds.y-1||b.right>bounds.right+1||b.bottom>bounds.bottom+1)items.push(["clipped",i]);
        for(const [j,r] of boxes.slice(0,i).entries()){
          if(Math.min(r.right,b.right)-Math.max(r.x,b.x)>2&&Math.min(r.bottom,b.bottom)-Math.max(b.y,r.y)>2)
            items.push(["overlap",i,j]);
        }
      }
      const action=document.querySelector(".field-test").getBoundingClientRect();
      const result=document.querySelector(".field-result p").getBoundingClientRect();
      const cue=document.querySelector(".field-cues")?.getBoundingClientRect();
      return {items,painted,checksum,engine:c.dataset.engine,marks:visible.length,
        controlBelow:action.bottom>innerHeight+1,
        sceneY:bounds.top,lid:cue?.bottom??0,noteBottom:result.bottom,
        // One coupled grip and one independent grip can address the same
        // axis. Exercise each handle by its own node, in display order.
        direct:visible.filter(m=>m.dataset.grip).map(m=>({key:m.dataset.grip,part:m.dataset.action})),
        switches:visible.filter(m=>m.dataset.switch).map(m=>({key:m.dataset.switch,part:m.dataset.action}))};
    });
    lowest=Math.min(lowest,info.painted/14400);frames++;
    if(info.controlBelow)belowFold++;
    // A complete instrument and its observation should both be visible on
    // opening a saved teacher point or pressing the test button. Dials and
    // replay controls below them can be reached by scrolling.
    if(phone&&((teacher&&!name.includes(" "))||name.endsWith(" measure"))){
      presentation.checked++;
      if(info.noteBottom>height+1||info.sceneY<info.lid-1){
        presentation.hidden++;
        info.items.push(["scene or reading obscured",info.sceneY,info.lid,info.noteBottom]);
      }
    }
    if(info.items.length){issues.push([name,info.items]);console.log("Scene issue",name,JSON.stringify(info.items));}
    parts+=info.marks;engines[info.engine]=(engines[info.engine]||0)+1;
    return info;
  }
  async function drag({key,part},cancel=false){
    const axis=Number(key.slice(1)),before=await settings();
    const marker=instrument.locator('[data-grip="'+key+'"][data-action="'+part+'"]');
    await instrument.scrollIntoViewIfNeeded();await paint();
    const rect=await marker.boundingBox(),second=Number(await marker.getAttribute('data-second')??-1);
    if(!rect)throw Error(key+" is not in view");
    const x=Math.round(rect.x+rect.width/2),y=Math.round(rect.y+rect.height/2);
    if(touch)await touchAt("touchStart",x,y);
    else {await p.mouse.move(x,y);await p.mouse.down();}
    const target=await instrument.evaluate(el=>{
      if(!el.classList.contains("holding-part"))return null;
      const line=el.querySelector(".grip-guide path");
      const cursor=el.querySelector(".grip-guide circle");
      const u=Number(cursor.getAttribute("cx")),v=Number(cursor.getAttribute("cy"));
      const stops=line.getAttribute("d").slice(1).replace(/ Z$/,"").split(" L").map(n=>n.split(",").map(Number));
      return stops.map(([a,b])=>[a-u,b-v]).sort((a,b)=>Math.hypot(...b)-Math.hypot(...a))[0];
    });
    if(!target){
      if(touch)await touchAt("touchCancel");else await p.mouse.up();
      throw Error("unreachable grip "+key);
    }
    const [dx,dy]=target;
    if(touch)for(let i=1;i<=3;i++)await touchAt("touchMove",x+i*dx/3,y+i*dy/3);
    else await p.mouse.move(x+dx,y+dy,{steps:3});
    // The touchscreen dispatches the last coalesced pointermove on paint.
    if(touch)await paint();
    const during=await settings();
    if(cancel&&!touch)await p.keyboard.press("Escape");
    if(touch)await touchAt(cancel?"touchCancel":"touchEnd");else await p.mouse.up();
    await paint();
    const after=await settings();
    if(before[axis]===during[axis]&&(second<0||before[second]===during[second]))throw Error("stationary "+key+" "+JSON.stringify({before,during,target}));
    if(during.some((v,i)=>i!==axis&&i!==second&&before[i]!==v))throw Error("other axis moved "+key);
    assert.deepEqual(after,cancel?before:during,"release "+key);
    if(!cancel){
      await btn("field-undo").click();await paint();
      assert.deepEqual(await settings(),before,"undo "+key);
      steps++;
    }
  }

  async function replace({key,part},name){
    const i=+key.slice(1),before=await settings();
    const count=await p.locator(".field-values select").nth(i).locator("option").count();
    const marker=instrument.locator('[data-switch="'+key+'"][data-action="'+part+'"]');
    const start=await marker.textContent();
    for(let j=1;j<=count;j++){
      if(touch)await marker.tap();else await marker.click();
      const expected=before.slice();expected[i]=(expected[i]+j)%count;
      assert.deepEqual(await settings(),expected,key+" cycle");
      await inspect(name+" "+key);
      const text=await marker.textContent();
      assert((text===start)===(j===count),key+" switch label");
      switches++;
    }
    await btn("field-undo").click();await paint();
    assert.notDeepEqual(await settings(),before);
    await btn("field-redo").click();await paint();
    assert.deepEqual(await settings(),before);
  }

  let checked=0;
  for(const id of ids){
    for(const which of flag("variants")?[1,2,3]:[1]){
      const route="#"+id+(teacher?"/teach-field/":"/transfer/")+which+(teacher?"/pass":"");
      try{
        if(first){await p.goto(base.href+route,{waitUntil:"domcontentloaded",timeout:45000});first=false;}
        else await p.evaluate(s=>{location.hash=s;},route);
        await p.locator('[data-field="'+id+'"][data-scenario="'+which+'"]').waitFor();
        if(!await btn("field-model").count()){skipped.push(id);break;}
        await p.locator('.volume[data-ready="true"]').waitFor();
        const original=await inspect(route);
        if(grips){
          if(steps===0&&original.direct.length)await drag(original.direct[0],true);
          for(const handle of original.direct)await drag(handle);
          for(const handle of original.switches)await replace(handle,route);
        }
        if(checked%15===0||!flag("all")){
          const before=await settings();
          await btn("camera-side").click();
          const moved=await inspect(route+" side");
          if(moved.checksum===original.checksum)issues.push([route,"camera did not move"]);
          await btn("camera-home").click();rotations++;
          await btn("field-both").click();await paint();
          if(!await p.locator(".field-bench .field-chart").isVisible())issues.push([route,"no second view"]);
          await btn("field-both").click();
          assert.deepEqual(await settings(),before,"camera or dual view changed a value");
        }
        await p.locator(".field-test").click();
        await inspect(route+" measure");
        if(!flag("all")||checked%12===0){
          await btn("motion-0").click();
          await inspect(route+" first stage");
          await btn("motion-2").click();
          const before=await settings();
          await btn("field-model").click();
          await p.locator(".field-bench .field-chart").waitFor();
          assert.deepEqual(await settings(),before,"return to calibrated view");
          await btn("field-model").click();
          await p.locator('.volume[data-ready="true"]').waitFor();
          await p.waitForFunction(()=>location.search.includes("view=3d"));
        }
        if(teacher&&await p.evaluate(()=>Object.keys(localStorage).some(k=>k.startsWith("field-"))))
          issues.push([route,"wrote to student notebook"]);
        checked++;
        if(checked%50===0)console.log(checked,"scenes",steps,"gestures",issues.length,"issues");
      }catch(e){
        if(process.env.FIELD_SHOTS){
          console.log(e.message.slice(0,1300));
          await p.screenshot({path:process.env.FIELD_SHOTS+"/"+id+"-"+which+".png"});
        }
        console.log("issue",route,e.message.slice(0,230));
        issues.push([route,e.message.slice(0,230)]);
        if(issues.length>=15)break;
      }
    }
    if(issues.length>=15)break;
  }
  console.log(JSON.stringify({site:base.href,engine,width,cpu,touch,teacher,checked,skipped,frames,steps,switches,rotations,
    engines,parts,lowest,belowFold,presentation,issues:issues.length,errors:errors.length}));
  if(issues.length)console.log(JSON.stringify(issues.slice(0,16)));
  if(errors.length)console.log(JSON.stringify(errors.slice(0,5)));
  assert.equal(issues.length+errors.length,0);
  assert(checked>0);
  if(cpu)assert.equal(engines.cpu,frames);
  await ctx.close();
}
(async()=>{
  const browser=await require("playwright")[engine].launch({args:engine==="chromium"?[cpu?"--disable-webgl":"--enable-unsafe-swiftshader"]:[]});
  try{await run(browser);}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
