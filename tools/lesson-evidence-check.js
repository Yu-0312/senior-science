// node tools/lesson-evidence-check.js URL [chromium|firefox|webkit] [--phone]
// A playback is an example. Only work done by the learner on this item counts.
"use strict";
const assert=require("node:assert/strict");
const base=new URL("index.html",process.argv[2]||"http://127.0.0.1:49455/");
const engine=process.argv[3]||"chromium", phone=process.argv.includes("--phone");
async function run(b){
  const p=await b.newPage({viewport:phone?{width:360,height:740}:{width:1360,height:810},
    reducedMotion:"reduce",hasTouch:phone,serviceWorkers:"block"});
  await p.addInitScript(()=>{
    window.PhysicsLabNoAutoplay=true;
    localStorage.setItem("pl-view3d","2d");
  });
  const $=s=>p.locator("#sim-root "+s),errors=[];
  const act=t=>phone?t.tap():t.press("Enter");
  p.on("pageerror",e=>errors.push(e.message));
  p.setDefaultTimeout(6000);
  const visit=async(id,step)=>{
    await p.goto(base.href+"#"+id+"?step="+step);
    await p.waitForFunction(([id,step])=>window.lab?.id===id&&lab.root.dataset.step===step&&
      (step!=="use"||lab.root.querySelectorAll(".path-jump").length>=2),[id,step]);
  };
  await p.goto(base.href+"#lenz?step=try");
  await $(".path-title").waitFor();
  await p.evaluate(()=>PhysicsLab._hooks.onBuilt(c=>{window.lab=c;}));
  await visit("pendulum","try");
  await p.evaluate(()=>{
    const t=PhysicsLab.tour.start();
    t.show(t.steps.findIndex(s=>s.kind==="move"&&s.rel?.slider===lab.insight.primary.slider));
  });
  await act($(".sim-tour-btn.is-main"));
  await p.waitForFunction(()=>PhysicsLab.tour.active.done);
  await act($(".sim-tour-btn.is-quit"));
  const evidence=()=>p.evaluate(()=>{
    const get=k=>JSON.parse(localStorage.getItem(k));
    return [get("pl-path")[lab.id].d.includes("try"),get("pl-path-pair-"+lab.id),get("pl-path-try-"+lab.id)];
  });
  assert.deepEqual(await evidence(),[false,null,null],"demo must not become observations");
  await act($(".path-end").first());await act($(".path-end").last());
  await $(".path-verdict").waitFor();
  const after=await evidence();
  assert.equal(after[0],true);
  const verdict=await $(".path-verdict .path-pair").innerText();
  await p.reload();await $(".path-verdict .path-pair").waitFor();
  assert.equal(await $(".path-verdict .path-pair").innerText(),verdict,"reload must recover the last comparison");
  await p.evaluate(()=>PhysicsLab._hooks.onBuilt(c=>{window.lab=c;}));
  await visit("lens","try");
  await p.evaluate(()=>{const m=lab.modes.list[0];m.set(m.options.find(x=>x!==m.get()));});
  await p.waitForFunction(()=>lab.modes.away());
  const shortcuts=$(".path-shortcuts");
  assert.equal(await shortcuts.count(),1);
  assert.equal(await shortcuts.locator("a,button").count(),4);
  for(const item of ["explore-entry","parts","mission","inquiry"])
    assert.equal(await shortcuts.locator(".path-"+item).count(),1,item+" survives a mode switch");
  await visit("uniform-accel","use");
  const current=$(".sim-challenge:not(.is-off)");
  const task=async key=>p.evaluate(key=>{
    const panel=lab.root.querySelector(".sim-challenge"),{primary:r,task}=lab.insight;
    const [s,x]=key==="other"?[lab.sliders.find(q=>q!==r.slider),task.target-3*r.slider.read()]:
        [r.slider,key==="start"?r.slider.initial:key==="coast"?0:task.x];
    s.el.value=String(x);
    for (const type of ["input","change"]) s.el.dispatchEvent(new Event(type,{bubbles:true}));
    lab.api.rerender();
    panel._labUpdate();
    return [panel.classList.contains("is-hit"), task.test(task.read())];
  },key);
  const noCredit=async why=>{
    await p.waitForTimeout(610);
    assert.equal(await p.evaluate(()=>localStorage.getItem("pl-challenge-"+lab.id)),null,why);
  };
  assert.deepEqual(await task("coast"),[false,false]);
  assert.deepEqual(await task("other"),[false,true],"a different starting velocity can match but does not solve");
  await noCredit("a different control cannot earn credit");
  await act(current.locator(".sim-goal-reset"));
  assert.equal(await current.locator(".sim-goal-reset").isVisible(),false);
  assert.deepEqual(await task("target"),[true,true]);
  await act($(".path-jump").nth(1));
  await noCredit("leaving the item cancels the dwell");
  await task("start");await task("target");
  await noCredit("hidden item cannot score");
  await act($(".path-jump").first());
  await noCredit("returning to a preselected reading cannot score");
  await task("start");await task("target");
  await p.waitForFunction(()=>lab.root.querySelector(".sim-challenge.is-cleared"));
  assert.equal(await $(".path-jump").first().evaluate(el=>el.classList.contains("is-done")),true);
  await visit("photoelectric","try");
  await p.evaluate(()=>{
    window.marks=0;
    window.addEventListener("pl-observe",e=>{ if(e.detail.id==="photoelectric") window.marks++; });
  });
  const note=$(".sim-observe-note"),first=$(".path-end").first(),last=$(".path-end").last();
  await act(first);
  await note.waitFor();
  assert.equal(await $(".sim-observe-backdrop").count(),0);
  assert.equal(await note.evaluate(el=>el.open),false);
  assert.ok(await last.isVisible()&&await $(".sim-control-deck").first().isVisible());
  await act(last);
  await $(".path-verdict").waitFor();
  assert.deepEqual(await p.evaluate(()=>[lab.insight.primary.slider.read(),window.marks]),[12,0]);
  const summary=note.locator("summary");
  await act(summary);
  await note.locator(".sim-observe-choice").first().waitFor();
  await act(note.locator(".sim-observe-skip"));
  assert.equal(await note.evaluate(el=>el.open),false);
  await act(summary);
  await act(note.locator(".sim-observe-choice").nth(1));
  await act(note.locator(".sim-observe-continue"));
  assert.deepEqual(await p.evaluate(()=>[window.marks,PhysicsLab.observe.done(lab.id).play]),[1,"right"]);
  await act(summary);
  await act($(".path-step").nth(2));
  await note.waitFor({state:"detached"});
  assert.equal(await $(".path-title").isVisible(),true);
  assert.equal(await $(".sim-observe-backdrop").count(),0);
  assert.deepEqual(errors,[]);
  console.log(engine,phone?"phone":"desktop","demo, endpoints, restore, mode, partial dwell, hidden item, manual success and optional observation OK");
}
require("playwright")[engine].launch({headless:true}).then(async b=>{
  try{await run(b);}finally{await b.close();}
}).catch(e=>{console.error(e);process.exitCode=1;});
