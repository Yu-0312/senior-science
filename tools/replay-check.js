/* node tools/replay-check.js https://your-host/ chromium --all --width=390
   Run against an isolated classroom. The controls should work without
   autoplay and without needing to edit a pupil's drawing. */
"use strict";
const {strict:assert}=require("node:assert");
const [base,engine="chromium",...flags]=process.argv.slice(2);
const width=Number(flags.find(f=>f.startsWith("--width="))?.slice(8)||390);
const full=flags.includes("--all"),reduce=!flags.includes("--motion");
const shots=flags.find(f=>f.startsWith("--shots="))?.slice(8);
const url=hash=>new URL("missions.html?view=2d#"+hash,base).href;
(async()=>{
 const b=await require("playwright")[engine].launch({timeout:90000});
 try{
  const p=await b.newPage({viewport:{width,height:860},serviceWorkers:"block",reducedMotion:reduce?"reduce":"no-preference",
   colorScheme:flags.includes("--light")?"light":"dark",hasTouch:width<800});
  const errors=[];
  p.on("pageerror",e=>errors.push(e.message));
  await p.goto(url("measurements/apply"),{waitUntil:"domcontentloaded",timeout:70000});
  const tasks=await p.evaluate(full=>{
   const keys=Array.from(PhysicsApplicationIndex.keys());
   const wanted=new Set(["freefall","photoelectric","brewster-angle","projectile","wave-types","mass-energy","ohm","resistors","rl-transient","dispersion"]);
   const list=ProbeLab.catalog.map(([id])=>id);
   return [list,keys].flatMap((a,k)=>a.filter(id=>full||wanted.has(id)).map(id=>({id,app:!!k})));
  },full);
  let dynamic=0,stationary=0,overlays=0;
  const loc=id=>p.locator('[data-action="inquiry-'+id+'"]').first();
  const compare=async(shot,pause=false)=>{
   if(!shots)return;
   if(pause)await p.waitForTimeout(140);
   await p.screenshot({path:shots+"-"+shot+".png",animations:"disabled"});
  };
  const initial=await p.evaluate(()=>Object.keys(localStorage).filter(k=>k.startsWith("probe-")).map(k=>[k,localStorage.getItem(k)]));
  for(const [n,task] of tasks.entries()){
   const {id,app}=task,key=id+(app?"/teach/apply/1":"/teach/board/3");
   if(engine==="webkit"&&n&&n%54===0)await p.reload({waitUntil:"domcontentloaded"});
   await p.goto(url(key),{waitUntil:"domcontentloaded",timeout:45000});
   await p.waitForFunction(key=>document.querySelector('.inquiry-nodes [aria-current="step"]')?.hash==="#"+key &&
    document.querySelector(".inquiry-frame")&&document.querySelector('[data-action="inquiry-check"]'),key,{timeout:20000});
   const result=await p.evaluate(({id,app,reduce})=>{
    const q=s=>document.querySelector(s),btn=k=>q('[data-action="inquiry-'+k+'"]');
    const K=window.ProbeLab,C=K.consequence,B=K.inquiry,m=K.cases.get(id);
    const state=app?C.demo(m,0):B.demo(m,0,3);
    const plan=(app?C.open(m,state):B.open(m,0,state.rows)).plan;
    const check=(yes,label)=>{if(!yes)throw Error(location.hash+" "+label);};
    const shown=x=>!!x&&x.getBoundingClientRect().width>0&&!x.closest("[hidden]");
    const click=k=>{const e=btn(k);check(shown(e)&&!e.disabled,k+" hidden");e.click()};
    const input=(k,value)=>{const e=btn(k);e.value=String(value);e.dispatchEvent(new Event("input",{bubbles:true}));};
    const fit=label=>{
      check(document.documentElement.scrollWidth<=innerWidth+1,label+" viewport");
      for(const b of document.querySelectorAll(".inquiry-time,.inquiry-unit,.inquiry-partition,.inquiry-watch,.inquiry-wipe")){
        if(shown(b)&&b.scrollWidth>b.clientWidth+2)throw Error(location.hash+" "+label+" "+b.className+" "+b.scrollWidth+"/"+b.clientWidth+" "+b.textContent.slice(0,85));
      }
    };
    const old=()=>q(".inquiry-before svg");
    const ink=q("#inquiry-ink"),pos=btn("time");
    const moving=shown(pos);
    check(q("#inquiry-task").textContent===plan.ask,"typeset prompt");
    check(q("#inquiry-current").textContent===plan.live(B.start(plan)),"typeset current");
    check(!shown(btn("wipe"))&&!shown(btn("divider")),"prior before trial");
    fit("start");
    if(moving){
      const start=ink.innerHTML;
      check(!reduce||pos.valueAsNumber===100,"unexpected autoplay");
      input("time",51);click("step-back");check(pos.valueAsNumber===46,"step back");
      click("step-next");check(pos.valueAsNumber===51,"step forward");
      const frames=new Set([start]);
      for(const k of [0,23,50,83,100]){input("time",k);frames.add(ink.innerHTML);}
      check(frames.size>1,"no visible change");
    }else check(!shown(btn("play")),"inactive replay visible");
    click("check");
    check(shown(q(".inquiry-result.warning")),"initial solution accepted");
    if(!q(".inquiry-fine").open)click("fine");
    const axis=btn("axis-0");
    const other=axis.valueAsNumber===0?1:0;
    input("axis-0",other);
    if(q(".inquiry-fine").open)click("fine");
    check(shown(btn("wipe"))&&!shown(btn("divider")),"comparison not available");
    click("wipe");fit("wipe");
    check(shown(old())&&old().firstElementChild.childElementCount>0,"old image absent");
    check(shown(btn("divider")),"missing divider");
    input("divider",0);click("unwipe");click("wipe");
    check(btn("divider").valueAsNumber===0,"zero edge moved");
    input("divider",77);check(q(".inquiry-frame").style.getPropertyValue("--divide")==="77%","divider");
    if(shown(pos)){
     input("time",37);
     check(pos.valueAsNumber===37,"phase lost");
     for(const svg of [old(),q(".inquiry-frame > svg")])check(!/\b(?:undefined|NaN|Infinity)\b/.test(svg.innerHTML),"damaged image");
    }
    click("zoom");check(q(".inquiry-frame > svg").getAttribute("viewBox")===old().getAttribute("viewBox"),"zoom mismatch");
    click("zoom");input("divider",50);
    return {moving,other};
   },{id,app,reduce});
   if(result.moving)dynamic++;else stationary++;
   overlays++;
   if(id==="freefall"&&app){
    const bounds=await p.locator(".inquiry-before").boundingBox();
    assert(bounds,"overlay");
    await p.mouse.move(bounds.x+bounds.width*.18,bounds.y+bounds.height/2);
    await p.mouse.down();
    assert(Math.abs(Number(await loc("divider").inputValue())-18)<2);
    await p.keyboard.press("Escape");
    await p.mouse.up();
    assert.equal(await loc("divider").inputValue(),"50");
    await p.mouse.move(bounds.x+bounds.width/2,bounds.y+bounds.height/2);
    await p.mouse.down();
    await p.mouse.move(bounds.x+bounds.width*.32,bounds.y+bounds.height/2);
    await p.mouse.up();
    assert(Math.abs(Number(await loc("divider").inputValue())-32)<2);
    await compare("split");
    await loc("screen").click();
    await p.locator(".inquiry-stage[open]").waitFor();
    await compare("present",true);
    await loc("time").focus();await p.keyboard.press("Home");await p.keyboard.press("ArrowRight");
    assert.equal(await loc("time").inputValue(),"1");
    await loc("play").click();
    await p.waitForFunction(()=>document.querySelector('[data-action="inquiry-time"]').valueAsNumber>5);
    await loc("play").click();
    const paused=await loc("time").inputValue();
    await p.waitForTimeout(170);
    assert.equal(await loc("time").inputValue(),paused);
    await loc("screen").click();
    assert.equal(await loc("time").inputValue(),paused);
   }
   await p.evaluate(other=>{
    const $=k=>document.querySelector('[data-action="inquiry-'+k+'"]');
    $("unwipe").click();
    if(Number($("axis-0").value)!==other||!$("divider").closest("[hidden]"))throw Error(location.hash+" modified state");
    $("undo").click();
    if(!$("wipe").hidden||$("check").disabled)throw Error(location.hash+" stale comparison");
   },result.other);
   assert.deepEqual(errors,[]);
   if(n%50===49)console.log("checked",n+1,id);
  }
  assert.deepEqual(await p.evaluate(()=>Object.keys(localStorage).filter(k=>k.startsWith("probe-")).map(k=>[k,localStorage.getItem(k)])),initial);
  console.log("PASS",engine,base,width,{dynamic,stationary,overlays});
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
