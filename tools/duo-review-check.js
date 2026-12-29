#!/usr/bin/env node
// node tools/duo-review-check.js http://localhost:8000/ chromium [--all]
// Use the same command with /ja/ and/or webkit. DUO_SHOTS is optional.
"use strict";
const assert = require("node:assert/strict");
const engine = process.argv[3] || "chromium";
const site = new URL(process.argv[2] || "http://localhost:8000/");
const base = new URL("duo/", site).href;
// Collect one model at a time. Check the controls in the actual frame,
// including range snapping, interdependent settings and displayed precision.
async function sweep(browser) {
  const ctx = await browser.newContext({viewport:{width:360,height:740}, serviceWorkers:"block", reducedMotion:"reduce"});
  const page = await ctx.newPage(), errors = [];
  page.on("pageerror", e => errors.push(e.message));
  page.setDefaultTimeout(12000);
  await page.goto(base,{timeout:60000});
  const ids = await page.evaluate(() => [...PhysicsLabVolumes.keys()]);
  let controls = 0, situations = 0, samples = 0;
  for (const id of ids) {
    await page.evaluate(id => { location.hash = id; },id);
    await page.waitForFunction(id => document.getElementById("lab-frame").contentWindow.DuoLab?.summary?.id === id &&
      DuoDebug.current?.kind === "predict",id);
    const row = await page.evaluate(async id => {
      const lab = document.getElementById("lab-frame").contentWindow.DuoLab, S = lab.summary;
      const items = DuoDebug.buildItems(id, S);
      const task = items.find(q => q.kind === "lab");
      const settle = async () => { while (lab.pending()) await new Promise(r=>setTimeout(r,1)); };
      const issues = [];
      let controls = 0, situations = 0, samples = 0;
      for (const item of items.filter(i=>i.canPeek)) {
        const plan = DuoDebug.comparisonPlan(DuoProgress.question(item),items,S);
        if (!plan) { issues.push("plan"); continue; }
        const {s, r, x} = plan;
        if (task.rel) { lab.set(task.rel.s, task.targetX); await settle(); }
        lab.beginReview(plan); await settle();
        if (lab.advanced() || !S.sliders.every((v, i) => lab.slider(i) === (i === s ? x : v.initial))) issues.push("initial controls");
        const value = lab.read(r), origin = lab.settings(), initial = lab.reviewReading(r);
        if (!Number.isFinite(value)) issues.push("no reading");
        if (s == null) {
          if (Number(value).toPrecision(3) !== Number(S.current[r]).toPrecision(3)) issues.push("default reading");
          controls++;
          continue;
        }
        situations++;
        const rel = S.relations.find(t=>t.s === s && t.r === r), k = rel.xs.indexOf(x);
        if (Number(value).toPrecision(3) !== rel.ys[k].toPrecision(3)) issues.push("start reading");
        for (const j of [k-1, k+1]) {
          lab.set(s,rel.xs[j]); await settle();
          const attempt = lab.settings(), actual = lab.read(r);
          if (lab.advanced() || !lab.fixed(s) || attempt.filter((v,i)=>v!==origin[i]).length !== 1 ||
              lab.slider(s)!==rel.xs[j] || lab.reviewReading(r)===initial ||
              Number(actual).toPrecision(3)!==rel.ys[j].toPrecision(3)) issues.push(["sample",rel.xs[j],actual]);
          lab.beginReview(plan); await settle();
          if (lab.read(r)!==value || !lab.resumeReview(attempt)) issues.push("resume");
          await settle();
          if (lab.read(r)!==actual) issues.push("attempt reading");
          samples++;
        }
      }
      return {controls,situations,samples,issues};
    },id);
    if (row.issues.length) errors.push([id,row.issues]);
    controls += row.controls; situations += row.situations; samples += row.samples;
  }
  console.log(engine,base,{labs:ids.length,controls,situations,samples});
  assert.equal(ids.length,226);
  assert.deepEqual(errors,[]);
  assert(controls>=106 && situations>=209);
  await ctx.close();
}
async function exercise(browser, phone) {
  const id = phone ? "conveyor-friction" : "uniform-accel";
  const viewport = phone ? {width:360,height:740} : {width:1366,height:768};
  const ctx = await browser.newContext({viewport, reducedMotion:"reduce", serviceWorkers:"block",
    isMobile:phone && engine !== "firefox", hasTouch:phone});
  const page = await ctx.newPage(), errors = [];
  page.on("pageerror", e => errors.push(e.message));
  page.setDefaultTimeout(14000);
  await page.goto(base + "#" + id, {timeout:60000});
  const q = s => page.locator(s), lab = page.frameLocator("#lab-frame");
  const press = el => phone ? el.tap() : el.press("Enter");
  const action = () => press(q("#btn-check"));
  const phase = mode => page.waitForFunction(m => window.DuoDebug?.phase === m &&
    (m !== "answer" || DuoDebug.current), mode);
  const item = () => page.evaluate(() => DuoDebug.current);
  const run = () => page.evaluate(id => JSON.parse(localStorage.getItem("duo-run-v1-"+document.documentElement.lang+"-"+id)), id);
  const ready = () => page.waitForFunction(() => !document.getElementById("lab-frame").contentWindow.DuoLab.pending());
  const controls = () => page.evaluate(() => document.getElementById("lab-frame").contentWindow.DuoLab.settings());
  const reading = r => page.evaluate(i => document.getElementById("lab-frame").contentWindow.DuoLab.read(i),r);
  const shot = async name => {
    assert(await page.evaluate(() => [document.documentElement, ...document.querySelectorAll(
      ".lesson-body, .lesson-main, .lesson-lab, .peek-panel, .peek-values, .lesson-foot")]
      .every(n => n.scrollWidth <= n.clientWidth + 1)), "overflow " + name);
    if (process.env.DUO_SHOTS) await page.screenshot({path:process.env.DUO_SHOTS + "/" + id + "-" + name + ".png"});
  };
  async function answer(cur) {
    if (cur.numeric) await q(".num-input").fill(String(cur.answer));
    else await press(q(".choice").nth(cur.correct));
    await action(); await phase("result");
    assert(!await q("#lesson-foot").evaluate(n=>n.classList.contains("bad")));
    await action();
  }
  const open = async () => {
    await press(q(".peek")); await q(".peek-panel").waitFor(); await ready();
    assert.equal(await q(".peek").getAttribute("aria-expanded"),"true");
    assert(await q(".peek-reset").evaluate(n => n===document.activeElement));
    const box = await q(".peek-panel").boundingBox();
    assert(box.y >= 0 && box.y + box.height < viewport.height,"visible origin");
  };
  const close = async () => {
    await press(q(".peek-back"));
    assert(!await q("#lesson-lab").isVisible());
    assert(await q(".choice:focus").count());
  };
  await phase("answer"); await answer(await item());
  const task = await item();
  assert.equal(task.kind,"lab");
  assert.equal(task.targetX,phone ? 0 : -3);
  // Use the actual control, in particular a motionless belt with no slip.
  const minus = lab.locator(".duo-aim .duo-nudge").first();
  const knob = lab.locator(".duo-aim input");
  for (let i=0; i<(phone ? 6 : 10); i++) {
    if (phone) await minus.tap(); else await knob.press("ArrowLeft");
    await ready();
  }
  await phase("result");
  const evidence = (await run()).evidence;
  assert(evidence?.rows.length >= 2);
  await action();
  let control = false, applied = false;
  while (await page.evaluate(() => DuoDebug.phase !== "done")) {
    const cur = await item();
    if (cur.canPeek) {
      assert(cur.comparison);
      await open();
      if (cur.comparison.s == null) {
        control = true;
        assert.deepEqual((await controls()).slice(0,4),[3,0,2,.3]);
        assert(Math.abs(await reading(cur.comparison.r) - 2.94) < 1e-8);
        await shot("control");
        await lab.locator('input[type="range"]').first().press("ArrowRight"); await ready();
        await close();
      } else {
        applied = true;
        const {r, s, x} = cur.comparison;
        assert.equal(x, phone ? .45 : 0);
        const start = await controls();
        assert.deepEqual(start.slice(0,phone ? 4 : 2),phone ? [3,0,2,.45] : [6,0]);
        assert(Math.abs(await reading(r) - (phone ? 8.82 : 6)) < 1e-8);
        await shot("origin");
        if (phone) await lab.locator(".duo-aim .duo-nudge").last().tap();
        else await knob.press("ArrowRight");
        await ready();
        const edited = await controls();
        assert.equal(edited[s],.5);
        assert.deepEqual((await run()).attempt,edited);
        await close(); await open();
        assert.deepEqual(await controls(),edited);
        await shot("reopened");
        await page.reload(); await phase("answer");
        assert.equal((await item()).prompt,cur.prompt);
        await open();
        assert.deepEqual(await controls(),edited);
        assert.equal((await run()).selected,null);
        await press(q(".peek-reset")); await ready();
        assert.deepEqual(await controls(),start);
        assert(!(await run()).attempt);
        assert.deepEqual((await run()).evidence,evidence);
        // A run without a stored plan or trial uses the question's own origin.
        await page.reload(); await phase("answer"); await open();
        assert.deepEqual(await controls(),start);
        await knob.press("End"); await ready();
        assert(Math.abs(await reading(r) - (phone ? 15.68 : 24)) < 1e-8);
        await shot("increase");
        await lab.locator('.sim-controls input[type="range"]').first().press("ArrowRight"); await ready();
        assert(await q(".peek-alert").textContent());
        await press(q(".peek-reset")); await ready();
        assert.equal(await q(".peek-alert").textContent(),"");
        if (!phone) {
          await lab.locator(".sim-transport-play").press("Enter"); await ready();
          assert(await q(".peek-alert").textContent(),"running time differs from origin");
          await press(q(".peek-reset")); await ready();
          assert.equal(await q(".peek-alert").textContent(),"");
        }
        await close();
        assert.deepEqual((await run()).evidence,evidence);
        assert.equal((await run()).selected,null);
        const draft = (cur.correct+1)%cur.options.length;
        await press(q(".choice").nth(draft)); await open();
        await press(q(".peek-reset")); await ready(); await close();
        assert.equal((await run()).selected,draft);
        assert.equal(await q(".choice").nth(draft).getAttribute("aria-checked"),"true");
      }
    }
    await answer(cur);
  }
  assert.equal(control,phone); assert(applied);
  await shot("score");
  const back = q("a.result-link");
  assert.equal(await back.getAttribute("href"),"../#"+id+"?step=why");
  const box = await back.boundingBox(), foot = await q("#lesson-foot").boundingBox();
  assert(box.y >= 0 && box.y + box.height < foot.y, "theory link below fold");
  await press(back);
  await q('#sim-root[data-sim-id="'+id+'"][data-step="why"]').waitFor();
  if (phone) {
    // The same model has locating buttons in teacher previews. In a student
    // lesson the two buttons must nudge one tick, never solve either point.
    await page.goto(base+"#lens-displacement"); await phase("answer");
    await answer(await item());
    const actions = lab.locator(".sim-controls .btn-row:has(.btn-primary) button");
    assert.equal(await actions.count(),4);
    for (const [index, near, aligned] of [[0,.215,.21],[1,.785,.79]]) {
      await page.evaluate(x=>document.getElementById("lab-frame").contentWindow.DuoLab.set(2,x),near);
      await ready();
      await actions.nth(index).tap(); await ready();
      assert.equal((await controls())[2],aligned);
      assert(await q("#btn-check").isDisabled(),"record before claiming an observation");
      await actions.nth(2).tap(); await ready();
    }
    await action(); await phase("result");
    assert.deepEqual(await q(".trial-evidence tbody td").allTextContents(),["50.4 cm","189.6 cm"]);
    await shot("guided-lens");
    for (const flag of ["preview=teacher","sheet=1"]) {
      await page.goto(base+"embed.html?id=lens-displacement&"+flag);
      await page.waitForFunction(()=>window.DuoLab?.summary?.id==="lens-displacement");
      assert.equal(await q("#sim-root[data-duo-guide]").count(),0);
      assert.equal(await q(".sim-controls .btn-row:has(.btn-primary) button").count(),2);
    }
  }
  assert.deepEqual(errors, []);
  console.log("PASS",engine,base,id,viewport);
  await ctx.close();
}
(async () => {
  const browser = await require("playwright")[engine].launch();
  try {
    for (const phone of [true,false]) await exercise(browser,phone);
    if (process.argv.includes("--all")) await sweep(browser);
  }
  finally { await browser.close(); }
})().catch(e=>{console.error(e); process.exitCode=1;});
