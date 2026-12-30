/* node tools/prompt-check.js <site root, or ja/ root> [chromium|webkit|firefox]
   [--all|--only=id,id] [--cpu] [--width=320] [--height=740] [--teach|--try]
   [--executable=path]
   Default mode: challenge. Real keyboard presses for both recording buttons
   and the dial, DOM clicks for switching views and a pointer-confirmed
   reset. Uses touch at mobile widths and a mouse at desktop widths.
   Keep only one page at a time and recycle it before history writes throttle. */
"use strict";
const assert=require("node:assert/strict"),pw=require("playwright");
const [home="http://127.0.0.1:49317/",engine="chromium",...args]=process.argv.slice(2);
const arg=k=>args.find(t=>t.startsWith("--"+k+"="))?.split("=")[1];
const cpu=args.includes("--cpu"),width=+(arg("width")||390),height=+(arg("height")||834);
const mode=args.includes("--teach")?"teach":args.includes("--try")?"try":"challenge";
const url=new URL("missions.html",home);
const samples=["uniform-accel","incline","freefall","wind-turbine","spring","gas-laws","shm-energy",
  "sound-interference","torsion-pendulum","fizeau-light-speed","photoelectric","parallel-plate-capacitor","halflife"];
const marker=".meter-space [data-tool=read]",ready=".meter-space [data-ready=true]";

function observeWrites({cpu,teacher}){
  if(cpu){
    const get=HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext=function(k,...a){return k.startsWith("webgl")?null:get.call(this,k,...a);};
  }
  if(teacher){
    window.promptWrites=[];
    for(const method of ["setItem","removeItem","clear"]){
      const native=Storage.prototype[method];
      Storage.prototype[method]=function(...args){
        if(this===localStorage)window.promptWrites.push(method+" "+args[0]);
        return native.apply(this,args);
      };
    }
  }
}

// Install per-route checks without altering application state.
function prepare({id,mode,cpu,width}){
  const K=window.ProbeLab,m=K.cases.get(id),guide=K.measure.questions.get(id);
  const $=s=>document.querySelector(s),all=s=>Array.from(document.querySelectorAll(s));
  const button=name=>$('[data-action="'+name+'"]');
  const ja=document.documentElement.lang==="ja";
  const labels=ja?["操作して観察","次の測定","結果を比べる","クラスへの問い"]:["動手觀察","下一筆怎麼量","比較你的證據","課堂提問"];
  const teacher=mode==="teach",free=mode==="try",live=$("#live");
  const saved=()=>JSON.parse(localStorage.getItem(K.storeKey(m,free)));
  const totals={checks:0,questions:0,asks:0,maxLines:0,recovered:0};
  let step="start";
  function ok(value,message){if(!value)throw Error(step+": "+message);}
  function click(name){
    step=name;
    const b=button(name);
    ok(b&&!b.disabled&&b.offsetWidth,"missing control "+name);
    b.focus();b.click();
  }
  function focused(name){
    const active=document.activeElement;
    ok(active===button(name),"expected focus "+name+", got "+(active.dataset.action||active.tagName));
    ok(!active.closest("[hidden],[inert]")&&active.tabIndex>=0&&active.offsetWidth,"inactive focus target");
    const r=active.getBoundingClientRect();
    if(active.matches(":focus-visible")){
      ok(active.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)),"focused "+name+" is blocked or off screen");
    }
  }
  function textBox(box,text,index){
    const title=box.querySelector("strong"),p=box.querySelector("p");
    ok(title?.textContent===labels[index]&&p?.textContent===text,"incorrect label or question");
    const frame=box.getBoundingClientRect(),r=p.getBoundingClientRect();
    ok(!box.closest("[hidden],[inert],[aria-hidden=true]")&&box.offsetWidth&&getComputedStyle(box).visibility==="visible",
      "hidden or inaccessible question");
    ok(frame.left>=-1&&frame.right<=innerWidth+1,"question off page");
    ok(title.getBoundingClientRect().bottom<=r.top+1,"title overlaps question");
    const range=document.createRange();range.selectNodeContents(p);
    const rects=Array.from(range.getClientRects());
    ok(rects.length&&parseFloat(getComputedStyle(p).fontSize)>=14,"empty or tiny question");
    for(const a of rects)ok(a.left>=frame.left-1&&a.right<=frame.right+1&&a.top>=frame.top-2&&a.bottom<=frame.bottom+2,
      "clipped question line "+JSON.stringify([a.left,a.top,a.right,a.bottom]));
    const next=box.nextElementSibling;
    if(next?.offsetHeight)ok(frame.bottom<=next.getBoundingClientRect().top+1,"question overlaps controls");
    totals.maxLines=Math.max(totals.maxLines,Math.round(r.height/parseFloat(getComputedStyle(p).lineHeight)));
  }
  function check(view,n,recorded=n>0){
    step=view+"/"+n;
    const index=Math.min(n,2),phase=["setup","first","compare"][index];
    const expected=n>0||view==="3d";
    const q=$(".meter-question"),ask=$(".meter-ask"),measure=button("measure");
    ok($(".bench").dataset.view===view,"wrong view");
    ok(all('.scene-modes [aria-pressed=true]').length===1&&
      button({"2d":"diagram","3d":"apparatus",chart:"chart"}[view]).getAttribute("aria-pressed")==="true","view selection");
    ok(innerWidth===width&&document.documentElement.scrollWidth<=innerWidth+1,"page width "+document.documentElement.scrollWidth);
    ok(all(".meter-question").length===+expected,"wrong question count");
    ok(all(".meter-ask").length===+teacher,"teacher question visibility");
    ok(all(".log tbody tr").length===n&&measure.disabled===recorded,"wrong log count or measure state");
    ok(!teacher||!window.promptWrites.length,"teacher wrote storage "+window.promptWrites);
    if(!teacher)ok(saved()?.rows.length===n,"saved row count");
    const descriptions=(measure.getAttribute("aria-describedby")||"").split(/\s+/).filter(Boolean);
    ok(descriptions.every(key=>document.getElementById(key)),"missing description node");
    if(q){
      ok(q.dataset.phase===phase&&q.id&&descriptions.includes(q.id),"phase or accessible description");
      textBox(q,guide[phase],index);totals.questions++;
    }
    if(ask){textBox(ask,guide.teacher,3);totals.asks++;}
    if(n){
      // Spoken command users should be able to name a measurement with
      // the same number, setting and value that they see on the button.
      for(const b of all(".recall-reading,.selection .evidence,[data-action^=row-]")){
        const normalize=t=>t.replace(/\s+/g,"");
        const label=b.getAttribute("aria-label")||b.innerText;
        ok(normalize(label).includes(normalize(b.innerText)),"visible text missing from "+b.dataset.action);
        const context=label+" "+(b.getAttribute("aria-description")||"");
        ok([m.x,...(K.two(m)?[m.z]:[]),...m.y].every(t=>context.includes(t)),"missing units on "+b.dataset.action);
      }
    }
    const show=free||recorded,digits=all(".readings .meter:not(.target) .digit");
    ok(digits.length===m.y.length&&digits.every(t=>(t.textContent!=="—")===show),"meter disclosure");
    if(m.kind==="B"&&!free)ok($(".readings .target .digit")?.textContent==="?","hidden sample exposed");
    if(view==="3d"){
      const canvas=$(".meter-space canvas"),read=$("[data-tool=read]");
      ok(canvas&&read?.getAttribute("aria-label"),"missing instrument or trigger");
      if(cpu)ok(canvas.dataset.engine==="cpu","not using CPU");
    }else if(view==="2d"){
      const display=$(".display");
      if(show)ok(display?.querySelector("svg")&&display.getAttribute("role")==="img"&&
        display.getAttribute("aria-label")?.includes(m.title),"diagram needs accessible reading");
      else ok(display?.querySelector(".covered")&&!display.querySelector("svg"),"unrecorded diagram disclosure");
    }else ok($(".plot"),"chart missing");
    totals.checks++;
  }
  function announced(key){
    ok(live.textContent.includes(guide[key]),"guide not included in live status");
    ok(live.textContent.indexOf(guide[key])===live.textContent.lastIndexOf(guide[key]),"duplicate announcement");
  }
  ok(guide&&$("h1").textContent===m.title&&$("#live[role=status]")&&!live.textContent,"wrong page or stale status");
  check("3d",0);
  click("diagram");check("2d",0);
  click("chart");check("chart",0);
  click("apparatus");
  window.promptCheck={
    first(){
      check("3d",1);announced("first");
      ok(document.activeElement===$("[data-tool=read]"),"3D trigger lost keyboard focus");
      click("diagram");check("2d",1);
    },
    moved(){
      check("2d",1,false);focused("axis-x-1");
      ok(button("axis-x-1").getAttribute("aria-pressed")==="true"&&button("axis-x-0").tabIndex===-1,"dial selection");
    },
    second(){
      check("2d",2);announced("compare");focused("axis-x-1");
      click("chart");check("chart",2);click("apparatus");
    },
    review(){
      check("3d",2);
      if(free&&m.kind==="B"){
        const copy=saved();
        click("axis-v-"+((copy.v+1)%m.zs.length));check("3d",0);
        click("recover-variant");check("3d",2);focused("axis-v-"+copy.v);
        ok(JSON.stringify(saved())===JSON.stringify(copy),"sample restore changed progress");
        totals.recovered++;
      }
      click("reset");focused("cancel");
      click("cancel");focused("reset");check("3d",2);
      click("reset");
    },
    finish(){
      check("3d",0);focused("axis-x-0");
      const a=document.activeElement.getBoundingClientRect(),q=$(".meter-question").getBoundingClientRect();
      ok(a.top>=-1&&a.bottom<=innerHeight+1,"reset leaves dial out of view");
      if(a.bottom-q.top<innerHeight-3)ok(q.top>=-1&&q.bottom<=innerHeight+1,"reset leaves setup out of view");
      ok(!live.textContent,"stale status after reset");
      // Leave a real status message for the following hash route to clear.
      click("axis-x-1");ok(live.textContent,"missing dial announcement");
      return totals;
    }
  };
}

async function run(browser){
  const context=await browser.newContext({viewport:{width,height},reducedMotion:"reduce",serviceWorkers:"block",
    hasTouch:width<=500,...(engine==="firefox"?{}:{isMobile:width<=500})});
  await context.addInitScript(observeWrites,{cpu:cpu&&engine!=="chromium",teacher:mode==="teach"});
  if(url.protocol==="file:")await context.setOffline(true);
  const totals={passed:0,checks:0,questions:0,asks:0,maxLines:0,recovered:0},errors=[],failed=[];
  let p,age=0;
  async function open(id){
    const hash=id+"/"+mode;
    if(!p||age===10){
      if(p)await p.close();
      p=await context.newPage();age=0;
      p.setDefaultTimeout(8000);
      p.on("pageerror",e=>errors.push(e.message));
      p.on("download",d=>errors.push("Unexpected download "+d.suggestedFilename()));
      await p.goto(url.href+"#"+hash,{waitUntil:"domcontentloaded",timeout:45000});
    }else if(await p.evaluate(h=>location.hash.slice(1)!==h,hash)){
      await p.evaluate(h=>{location.hash=h;},hash);
      await p.waitForFunction(id=>document.querySelector(".mission h1")?.textContent===ProbeLab.cases.get(id).title,id);
    }
    age++;
    await p.locator(ready).waitFor({state:"attached"});
  }
  try{
    // Teacher storage remains isolated even when an existing student log is present.
    await open("spring");
    const {ids,lang}=await p.evaluate(()=>{
      const k=ProbeLab,ids=k.catalog.map(row=>row[0]);
      if(k.measure.questions.size!==ids.length||!ids.every(id=>{
        const q=k.measure.questions.get(id);
        return q&&["setup","first","compare","teacher"].every(key=>q[key]?.trim());
      }))throw Error("incomplete prompt catalog");
      return {ids,lang:document.documentElement.lang};
    });
    assert.equal(ids.length,226);
    const chosen=arg("only")?.split(",")||(args.includes("--all")?ids:samples);
    for(const id of chosen)assert(ids.includes(id),"unknown id "+id);
    let snapshot;
    if(mode==="teach"){
      // Use this disposable context only. Exercise teacher mode against
      // real, non-empty student records in both storage namespaces.
      snapshot=await p.evaluate(ids=>{
        if(promptWrites.length)throw Error("teacher wrote during load");
        const K=ProbeLab;
        for(const id of ids){
          const m=K.cases.get(id),s=K.fresh(m,0);
          K.record(s,0);K.record(s,1);s.cursor=1;
          for(const free of [false,true])localStorage.setItem(K.storeKey(m,free),JSON.stringify(s));
        }
        promptWrites.length=0;
        return JSON.stringify(Object.entries(localStorage).sort());
      },chosen);
    }
    for(const id of chosen){
      try{
        await open(id);
        await p.evaluate(prepare,{id,mode,cpu,width});
        await p.locator(ready).waitFor({state:"attached"});
        await p.locator(marker).press("Enter");
        await p.evaluate(()=>window.promptCheck.first());
        await p.locator("[data-action=axis-x-0]").press("ArrowRight");
        await p.evaluate(()=>window.promptCheck.moved());
        await p.locator("[data-action=measure]").press("Enter");
        await p.evaluate(()=>window.promptCheck.second());
        await p.locator(ready).waitFor({state:"attached"});
        await p.evaluate(()=>window.promptCheck.review());
        const confirm=p.locator("[data-action=confirm]");
        if(width<=500)await confirm.tap();else await confirm.click();
        const result=await p.evaluate(()=>window.promptCheck.finish());
        totals.passed++;
        for(const key of Object.keys(result)){
          if(key==="maxLines")totals[key]=Math.max(totals[key],result[key]);else totals[key]+=result[key];
        }
      }catch(e){
        failed.push([id,e.message.split("\n")[0].slice(0,200)]);
        if(failed.length<=6)console.log(failed.at(-1));
        if(failed.length>=6&&totals.passed===0)break;
      }
    }
    if(mode==="teach")assert(snapshot===await p.evaluate(()=>JSON.stringify(Object.entries(localStorage).sort())),
      "teacher changed student storage");
    console.log(engine,lang,mode,width,height,totals,"failed",failed.length,"errors",errors.slice(0,4));
    assert(!errors.length&&!failed.length&&totals.passed===chosen.length,"prompt checks failed");
  }finally{await context.close();}
}
(async()=>{
  const launch=cpu&&engine==="chromium"?{args:["--disable-webgl"]}:{};
  if(arg("executable"))launch.executablePath=arg("executable");
  const browser=await pw[engine].launch(launch);
  try{await run(browser);}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
