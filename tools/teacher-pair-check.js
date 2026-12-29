// node tools/teacher-pair-check.js URL chromium [--phone] [--all]
// Verify overlays in a disposable classroom. Preserve the current scene,
// lesson and URL until the teacher explicitly chooses a new scene.
"use strict";
const assert = require("node:assert/strict"), fs = require("node:fs");
const base = new URL("index.html",process.argv[2] || "http://127.0.0.1:49455/");
const engine = process.argv[3] || "chromium", flag = name => process.argv.includes("--"+name);
const narrow = flag("phone"), shots = process.env.TEACHER_PAIRS;
const size = narrow ? {width:320,height:740} : {width:1280,height:720};
async function verify(browser) {
  const p = await browser.newPage({viewport:size,hasTouch:narrow,serviceWorkers:"block",reducedMotion:"reduce"});
  p.setDefaultTimeout(12500);
  const errors = [];
  p.on("pageerror",e=>errors.push(e.message));
  if (base.protocol==="file:") await p.context().setOffline(true);
  await p.addInitScript(dark => {
    localStorage.setItem("pl-theme",JSON.stringify(dark ? "dark" : "light"));
    localStorage.setItem("pl-view3d","2d");
    window.PhysicsLabNoAutoplay = true;
  },narrow);
  const q = s => p.locator(s);
  const act = s => narrow ? q(s).tap() : q(s).click();
  const shot = async name => {
    if (!shots) return;
    fs.mkdirSync(shots,{recursive:true});
    await p.screenshot({path:shots+"/"+name+".png"});
  };
  const wait = (id,index) => p.waitForFunction(([id,index])=>{
    const root = document.getElementById("sim-root");
    return root?.dataset.simId===id && root._teacherMoments?.index===index && !document.querySelector("#stage-pair").hidden;
  },[id,index]);
  const state = () => p.evaluate(()=>{
    const root = document.getElementById("sim-root");
    return [location.hash,history.state?.lesson,localStorage.getItem("pl-teacher-lesson-v1"),
      root.dataset.simId,root._teacherMoments.index,
      [...root.querySelectorAll("input,select")].map(n=>[n.value,n.checked]),
      root.querySelector(".sim-readouts")?.innerText, root.querySelector(".moments-note")?.innerText];
  });
  const noOverlay = () => p.waitForFunction(()=>!document.querySelector("dialog.lesson,.lesson-engine"));
  const lensReady = async () => {
    await q(".frame-lens[open].show-both").waitFor();
    const sizes = await q(".frame-lens").evaluate(async lens => {
      const imgs = [...lens.querySelectorAll(".frame-wipe img")];
      await Promise.all(imgs.map(im=>im.decode()));
      return [lens.scrollWidth-lens.clientWidth,imgs.map(im=>Math.round(im.getBoundingClientRect().width))];
    });
    assert.ok(sizes[0]<=2 && sizes[1].length===2 && sizes[1].every(v=>v>100),JSON.stringify(sizes));
  };
  const expectPair = async ([a,b,question]) => {
    const values = await q(".frame-select select").evaluateAll(items=>items.map(n=>Number(n.value)+1));
    assert.deepEqual(values,[a,b]);
    assert.equal(await q(".frame-lead p").textContent(),question);
    assert.equal(await q(".lesson-engine").count(),0);
  };
  await p.goto(base.href+"#photoelectric?teach=1");
  await wait("photoelectric",0);
  const pairs = await p.evaluate(()=>PhysicsLab.teacherPairs);
  assert.equal(Object.keys(pairs).length,226);
  const ids = flag("all") ? Object.keys(pairs) : ["photoelectric","projectile","coil-torque","pendulum","freefall","bohr-hydrogen"];
  for (const [i,id] of ids.entries()) {
    try {
      if (i || id !== "photoelectric") {
        await p.evaluate(id=>{location.hash="#"+id+"?teach=1";},id);
        await wait(id,0);
      }
      const old = await q(".moment-copy").textContent();
      assert.equal(await q(".stage-side .sim-predict:visible,.stage-side .sim-demo-tip:visible").count(),0);
      if (await q(".moment-flip").count()) {
        await act(".moment-flip");
        const expected = await p.evaluate(id=>PhysicsLab.teacherQuestions[id][1],id);
        assert.equal(await q(".moment-copy").textContent(),expected);
        await act(".moment-flip");
        assert.equal(await q(".moment-copy").textContent(),old);
      }
      const before = await state();
      await act("#stage-pair");
      await lensReady();
      await expectPair(pairs[id]);
      if (i===0) {
        await shot("pair");
        await act(".frame-side");
        await q(".frame-handle").press("ArrowLeft");
        assert.equal(await q(".frame-handle").inputValue(),"49");
      }
      if (i%2===0) await p.keyboard.press("Escape");
      else await act(".frame-lens .lesson-close");
      await noOverlay();
      await p.waitForFunction(()=>document.activeElement.id==="stage-pair");
      assert.deepEqual(await state(),before);
      if (i===0 && base.protocol!=="file:") {
        await p.waitForFunction(()=>!history.state?.plPair);
        await act("#stage-pair"); await lensReady();
        await p.goBack(); await noOverlay();
        assert.deepEqual(await state(),before);
        await p.goForward(); await lensReady();
        await expectPair(pairs[id]);
        await act(".frame-lens .lesson-close"); await noOverlay();
        await p.waitForFunction(()=>!history.state?.plPair && document.activeElement.id==="stage-pair");
        assert.deepEqual(await state(),before);
      }
    } catch (e) { console.error(id); await shot("failure-"+id); throw e; }
  }
  const prev = await state();
  await act(".lesson-tools .lesson-plan");
  const titles = await p.evaluate(()=>Object.fromEntries(PhysicsLabCurriculum.modules.flatMap(m=>m.experiments.map(e=>[e.id,e.title]))));
  const search = q(".lesson-filters input");
  await search.fill(titles.pendulum);
  await search.fill(titles.photoelectric);
  await search.fill("no such result");
  assert.equal(await q(".lesson-engine,.suggestion-open:visible").count(),0);
  await search.fill(titles.projectile);
  const tabs = ".lesson-tabs button";
  if (narrow) await act(tabs+":last-child");
  await q(".suggestion-frame img").last().waitFor();
  assert.equal(await q(".suggestion-name").textContent(),titles.projectile);
  assert.equal(await q(".suggestion-question").textContent(),pairs.projectile[2]);
  assert.equal(await q(".suggestion-frame b").count(),2);
  await shot("cart");
  await act(".suggestion-open");
  await lensReady(); await expectPair(pairs.projectile);
  await p.keyboard.press("Escape");
  await q(".frame-lens").waitFor({state:"detached"});
  await act(".suggestion-add");
  assert.equal(await q(".lesson-entry").count(),2);
  const saved = () => p.evaluate(()=>JSON.parse(localStorage.getItem("pl-teacher-lesson-v1")));
  const entries = id=>pairs[id].slice(0,2).map(n=>"#"+id+"?teach="+n);
  assert.deepEqual(await saved(),entries("projectile"));
  if (narrow) await act(tabs+":first-child");
  await search.fill(titles.photoelectric);
  await act('[aria-controls="lesson-options-photoelectric"]');
  await act(".frame-add-pair");
  const list = [...entries("projectile"),...entries("photoelectric")];
  assert.deepEqual(await saved(),list);
  await act(".lesson > .lesson-header > .lesson-close");
  await noOverlay();
  assert.equal((await state())[0],prev[0]);
  await p.reload(); await q(".lesson-tools .lesson-plan").waitFor();
  await act(".lesson-tools .lesson-plan");
  if (narrow) await act(tabs+":last-child");
  await q(".lesson-skip").first().click();
  await wait("projectile",pairs.projectile[0]-1);
  await noOverlay();
  const playing = await state();
  await act("#stage-pair"); await lensReady();
  await p.keyboard.press("Escape"); await noOverlay();
  assert.deepEqual(await state(),playing);
  assert.deepEqual(await saved(),list);
  await p.keyboard.press("PageDown");
  await wait("projectile",pairs.projectile[1]-1);
  // A teacher may start a demonstration from the completed scene.
  // Pressing Play must run the observation again from zero.
  for (const id of ["motion-sensor","multistage-rocket","cavendish-balance"]) {
    await p.evaluate(id=>{location.hash="#"+id+"?teach=2";},id);
    await wait(id,1);
    const timer = ".sim-transport-time";
    const time = () => p.evaluate(s=>parseFloat(document.querySelector(s).textContent.split("=")[1]),timer);
    const end = await time();
    assert.ok(end>1,id+" did not display a terminal reading: "+end);
    await act(".sim-transport-play");
    await p.waitForFunction(([s,end])=>{
      const t=parseFloat(document.querySelector(s).textContent.split("=")[1]);
      return t>0 && t<end/2;
    },[timer,end]);
    await act(".sim-transport-play");
    assert.equal(await q(".moments-note").isVisible(),false);
  }
  assert.deepEqual(errors,[]);
  console.log(engine,base.pathname,size,ids.length,"stage comparisons, focus, queue, search and resume OK");
}
(async()=>{
  const b = await require("playwright")[engine].launch({args:engine==="chromium"?["--enable-unsafe-swiftshader"]:[]});
  try { await verify(b); } finally { await b.close(); }
})().catch(e=>{console.error(e);process.exitCode=1;});
