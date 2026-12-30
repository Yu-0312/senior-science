// node tools/student-flow-check.js URL chromium|webkit|firefox
// Return paths, captured readings and hit testing at school projector sizes.
"use strict";
const assert=require("node:assert/strict");
const base=new URL(process.argv[2]||"http://127.0.0.1:49455/");
const engine=process.argv[3]||"chromium";
const dir=process.env.FLOW_SHOTS;
const option=k=>process.argv.includes("--"+k);
const phone={width:360,height:780};
async function check(browser){
  const ctx=await browser.newContext({
    viewport:phone,reducedMotion:"reduce",serviceWorkers:"block",
    hasTouch:true,isMobile:engine!=="firefox"
  });
  const p=await ctx.newPage(), errors=[];
  const q=s=>p.locator(s), seen=s=>q(s).first().waitFor();
  const frame=()=>p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(true)))));
  const visit=href=>p.goto(new URL(href,base).href,{waitUntil:"domcontentloaded"});
  const shot=name=>dir?p.screenshot({path:dir+"/"+name+".png"}):null;
  const disappears=s=>q(s).first().waitFor({state:"detached"});
  p.setDefaultTimeout(13000);
  if(base.protocol==="file:")await ctx.setOffline(true);
  p.on("pageerror",error=>errors.push(error.message));
  p.on("framenavigated",f=>{if(f===p.mainFrame())console.log(f.url().replace(base.href,""));});
  await p.addInitScript(()=>{
    window.PhysicsLabNoAutoplay=true;
    localStorage.setItem("pl-view3d","2d");
  });
  try{
    if(!option("projector")){
      await visit("index.html");
      await seen("#search-open");
      if(base.protocol!=="file:"){
        // A real previous URL. Back must close the workspace before leaving
        // this question. Explicit dismissals cannot leave phantom entries.
        await p.evaluate(()=>location.hash="pendulum?step=try");
        const target=".path-mission[data-instrument=pendulum]";
        await seen(target);
        const original=p.url();
        await q(".path-end").first().click();
        const value=()=>q("#sim-root .is-key input[type=range]").first().inputValue();
        const starting=await value();
        const open=async()=>{
          await p.frameLocator(".instrument-frame").locator(".volume[data-ready=true]").waitFor();
          assert.equal(p.url(),original);
        };
        const closed=async()=>{
          await disappears(".instrument-dialog");
          await p.waitForFunction(()=>!history.state?.plBench);
          assert.equal(p.url(),original);
          assert.equal(await value(),starting);
          assert(await q(target).evaluate(n=>n===document.activeElement));
        };
        await q(target).click();await open();
        await p.goBack();await closed();
        await p.goForward();await open();
        const volume=p.frameLocator(".instrument-frame"),angles=volume.locator("[data-action=angles]");
        if(await angles.isVisible()){
          await angles.click();
          assert.equal(await angles.getAttribute("aria-expanded"),"true");
        }
        await volume.locator("[data-action=camera-front]").press("Escape");
        await closed();
        await q(target).click();await open();await q(".instrument-return").tap();await closed();
        await q(".path-parts").click();await open();
        await p.frameLocator(".instrument-frame").locator('[data-action="part-detail"]').tap();
        await p.goBack();
        await disappears(".instrument-dialog");
        assert.equal(await value(),starting);
        // Keep a separate badge for the physical task. Neither an invalid
        // proof nor the instructor replay counts as a learner's result.
        const bench=await ctx.newPage();
        await bench.goto(new URL("missions.html#pendulum/studio",base).href);
        await bench.waitForFunction(()=>window.ProbeLab?.studio?.labs.has("pendulum"));
        const setWork=kind=>bench.evaluate(kind=>{
          const spec=ProbeLab.studio.labs.get("pendulum"),key="probe-studio-v3-pendulum";
          if(!kind)return localStorage.removeItem(key);
          localStorage.setItem(key,JSON.stringify({actions:kind===1?spec.example.slice(0,2):[],
            proof:kind===2?spec.example:[["bad"]]}));
        },kind);
        await setWork(1);
        await p.waitForFunction(()=>document.querySelector(".path-mission small")?.textContent.includes("/"));
        assert.equal(await q(".path-mission.has-proof").count(),0);
        await setWork(2);
        await seen(".path-mission.has-proof");
        await actOnTry();
        async function actOnTry(){
          await q(".path-step").last().press("Enter");
          await seen(".path-dots");
          assert.equal(await p.evaluate(()=>localStorage.getItem("pl-challenge-pendulum")),null);
          await q(".path-step").nth(1).press("Enter");
          await seen(".path-mission.has-proof");
        }
        await setWork(3);
        await disappears(".path-mission.has-proof");
        await setWork(0);await bench.close();
        await p.goBack();
        await p.waitForFunction(()=>!location.hash);
        assert.equal(await q(".instrument-dialog").count(),0);
        console.log("Back, forward, iframe Escape, tap and focus passed.");
      }
      await p.evaluate(()=>localStorage.setItem("pl-path",JSON.stringify({pendulum:{d:["guess","try","why"]}})));
      await visit("index.html#pendulum?step=try");
      await seen("#sim-root[data-sim-id=pendulum] .path-tools");
      await p.evaluate(()=>{
        document.documentElement.style.webkitTextSizeAdjust="200%";
        document.documentElement.style.textSizeAdjust="200%";
      });
      await q(".path-tools>summary").click();
      await frame();
      await shot("menu");
      for(const s of [".path-bar",".path-tools>summary",".path-tools-box"]){
        const b=await q(s).boundingBox();
        assert(b&&b.x>=-1&&b.x+b.width<=phone.width+1,s+" "+JSON.stringify(b));
      }
      await q(".path-tools>summary").focus();
      await p.keyboard.press(engine==="webkit"?"Alt+Tab":"Tab");
      assert(await q(".path-tools-box").evaluate(e=>e.contains(document.activeElement)));
      await p.keyboard.press("Escape");
      assert(await q(".path-tools>summary").evaluate(e=>e===document.activeElement));
      await p.evaluate(()=>{
        document.documentElement.style.webkitTextSizeAdjust="";
        document.documentElement.style.textSizeAdjust="";
      });
      await visit("index.html#photoelectric?step=try");
      await seen("#sim-root[data-sim-id=photoelectric] .path-end");
      await q(".path-end").first().click();
      await q(".ctrl-stepper.is-key input[type=range]").first().evaluate(input=>{
        input.value="9";
        for(const type of ["input","change"])input.dispatchEvent(new Event(type,{bubbles:true}));
      });
      const actual=async()=>{
        await seen(".path-verdict");
        const text=(await q(".path-verdict").textContent()).replace(/\s/g,"");
        assert(text.includes("1.43eV")&&!text.includes("2.67eV"),text);
        const pair=await p.evaluate(()=>JSON.parse(localStorage.getItem("pl-path-pair-photoelectric")));
        assert.deepEqual([pair.lo,pair.hi],[3,9]);
      };
      await actual();
      await shot("observed");
      await p.reload();
      await actual();
      await q(".ctrl-stepper:not(.is-key) .stepper-btn").last().evaluate(e=>e.click());
      await frame();await disappears(".path-verdict");
      console.log("200% menu, true partial interval, reload and changed condition passed.");
      if(base.protocol!=="file:"){
        await visit("index.html#prepare");
        const thumbnail=q("dialog.lesson[open] .lesson-instrument").first();
        await thumbnail.waitFor();
        await thumbnail.click();
        const detail=p.frameLocator(".instrument-frame").locator(".parts-view .volume[data-ready=true]");
        await detail.waitFor();
        await shot("prepare-parts");
        await q(".instrument-return").press("Escape");
        await disappears(".instrument-dialog");await p.waitForFunction(()=>!history.state?.plBench);
        assert(await thumbnail.evaluate(el=>el===document.activeElement));
        await visit("duo/#pendulum");
        await seen(".prediction-model");
        const answer=q(".choice").first();
        await answer.tap();
        const before=await answer.getAttribute("class");
        await q(".prediction-model").tap();
        await detail.waitFor();
        await shot("duo-parts");
        await q(".instrument-return").press("Escape");
        await disappears(".instrument-dialog");await p.waitForFunction(()=>!history.state?.plBench);
        assert.equal(await answer.getAttribute("class"),before);
        assert.equal(await q(".sheet-backdrop").count(),0);
        assert.equal(await p.evaluate(()=>localStorage.getItem("probe-studio-v3-pendulum")),null);
        console.log("Parts viewer preserved teacher and student sessions.");
      }
    }
    if(!option("phone")){
      await p.setViewportSize({width:1280,height:720});
      const subjects=["photoelectric","pendulum-measure-g","pendulum"];
      for(const id of subjects){
        await visit("missions.html?view=3d#"+id+"/studio");
        await q('.maker .verdict a[href="#'+id+'/challenge/board"]').waitFor({state:"attached"});
        await seen(".volume[data-ready=true]");
        await p.evaluate(id=>{
          const actions=ProbeLab.studio.labs.get(id).example;
          localStorage.setItem("probe-studio-v3-"+id,JSON.stringify({actions,proof:actions}));
        },id);
      }
      await p.reload();
      for(const width of [1280,1366]){
        await p.setViewportSize({width,height:width===1280?720:768});
        for(const id of subjects){
          await visit("missions.html?view=3d#"+id+"/studio");
          await seen(".maker.solved .volume[data-ready=true]");
          const expand=q('[data-action="volume-expand"]');
          await expand.click();
          await seen(".full-stage .volume.expanded");
          await expand.click();
          await seen(".volume-rail:not(.full-stage) .volume:not(.expanded)");
          await p.evaluate(()=>scrollTo(0,document.body.scrollHeight));
          await frame();
          await shot(width+"-"+id);
          const hit=async s=>q(".verdict "+s).evaluate(el=>{
            const b=el.getBoundingClientRect(), x=b.left+b.width*.5,y=b.top+b.height*.5;
            const top=document.elementFromPoint(x,y);
            return {point:[x,y],hit:top?.className||null,ok:el.contains(top),onscreen:y>=0&&y<innerHeight};
          });
          for(const name of ["h2","p.muted",".rethink","a.primary"]){
            const a=await hit(name);
            if(a.onscreen)assert(a.ok,id+" "+name+" "+JSON.stringify(a));
          }
          const link=q(".verdict a.primary");
          await link.focus();await frame();
          const button=await hit("a.primary");
          assert(button.ok,id+" "+JSON.stringify(button));
          // WebKit's macOS keyboard access shortcut includes links.
          await p.keyboard.press(engine==="webkit"?"Alt+Tab":"Tab");
          await p.keyboard.press(engine==="webkit"?"Shift+Alt+Tab":"Shift+Tab");
          assert(await link.evaluate(e=>e===document.activeElement));
          assert((await hit("a.primary")).ok);
          await link.press("Enter");
          await seen(".inquiry-intro");
          assert.equal(new URL(p.url()).hash,"#"+id+"/challenge/board");
          await q(".meter-space [data-ready=true]").waitFor({state:"attached"});
        }
      }
      console.log("6 projector layouts, expand/restore, pointer and keyboard passed.");
    }
    assert.deepEqual(errors,[]);
  }catch(error){
    await shot("failure");
    console.error(p.url(),errors.slice(0,3));
    throw error;
  }finally{await ctx.close();}
}
(async()=>{
  const b=await require("playwright")[engine].launch(engine==="chromium"?{args:["--enable-unsafe-swiftshader"]}:{});
  try{await check(b);}finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
