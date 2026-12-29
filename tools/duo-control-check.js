#!/usr/bin/env node
// node tools/duo-control-check.js http://127.0.0.1:8080/ chromium [--all] [--wide] [--tiny] [--touch]
// A real press, slide past a solution, release, and a second attempt.
// Other levels exercise the instrument's registered control plus a nudge.
"use strict";
const assert = require("node:assert/strict");
const engine = process.argv[3] || "chromium";
const base = new URL("duo/", process.argv[2] || "http://127.0.0.1:8080/");
const has = x => process.argv.includes("--" + x);
const width = has("wide") ? 1340 : has("tiny") ? 320 : 375;
const height = has("wide") ? 860 : has("tiny") ? 736 : 812;
const touch = has("touch");
const small = ["pendulum", "uniform-accel", "beats", "relative-motion", "photoelectric",
  "double-slit", "plane-mirror", "bohr-hydrogen", "snell", "inertia", "geiger-statistics"];

async function check(browser) {
  const ctx = await browser.newContext({viewport: {width, height}, reducedMotion: "reduce",
    hasTouch: touch, isMobile: touch, serviceWorkers: "block"});
  const page = await ctx.newPage(), errors = [];
  page.on("pageerror", e => errors.push(e.message));
  page.setDefaultTimeout(11000);
  await page.goto(base.href, {timeout: 60000});
  const session = touch ? await ctx.newCDPSession(page) : null;
  const send = (type, x, y) => session.send("Input.dispatchTouchEvent", {
    type, touchPoints: x == null ? [] : [{x, y, radiusX: 5, radiusY: 5, id: 1}]
  });
  const labs = has("all") ? await page.evaluate(() => [...PhysicsLabVolumes.keys()]) : small;
  assert.equal(labs.length, has("all") ? 226 : small.length);
  const iframe = page.frameLocator("#lab-frame");
  const ctl = iframe.locator(".duo-aim");
  const committed = async () => {
    // The child frame can receive the last native drag one paint later.
    await page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => r()))));
    await page.waitForFunction(() => !document.getElementById("lab-frame").contentWindow.DuoLab.pending());
  };
  async function dragPendulum() {
    await committed();
    const input = ctl.locator('input[type="range"]');
    const rect = await input.boundingBox();
    const target = await page.evaluate(() => DuoDebug.current.targetX);
    const x = length => rect.x + 11 + (rect.width - 22) * (length - .25) / 3.75;
    const y = rect.y + rect.height / 2;
    const down = async length => {
      if (touch) return send("touchStart", x(length), y);
      await page.mouse.move(x(length), y); await page.mouse.down();
    };
    const move = length => touch ? send("touchMove", x(length), y) : page.mouse.move(x(length), y, {steps: 3});
    const up = () => touch ? send("touchEnd") : page.mouse.up();
    const info = () => page.evaluate(() => {
      const lab = document.getElementById("lab-frame").contentWindow.DuoLab, item = DuoDebug.current;
      return {phase: DuoDebug.phase, active: lab.adjusting(), v: lab.slider(0),
        ok: item.test(lab.read(item.rel.r))};
    });
    await down(2); await move(target); await committed();
    const mid = await info();
    assert(mid.ok && mid.active && mid.phase === "answer", "mid-stroke reading " + JSON.stringify({mid,rect,target}));
    await move(.4); await up(); await committed();
    const missed = await info();
    assert(!missed.ok && !missed.active && missed.phase === "answer", "overshoot " + JSON.stringify(missed));
    if (touch) {
      await down(missed.v); await move(target); await send("touchCancel"); await committed();
      assert.deepEqual(await info(), missed, "cancel must restore the setting");
    }
    await down(missed.v); await move(target); await up();
    await page.waitForFunction(() => DuoDebug.phase === "result");
    assert(await page.locator(".trial-evidence").isVisible());
  }
  let knobs = 0, buttons = 0, others = 0;
  let plots = 0;
  async function evidence() {
    await page.waitForFunction(() => DuoDebug.phase === "result");
    await page.locator(".chart-open").click();
    const ok = await page.evaluate(() => {
      const chart = document.querySelector(".evidence-plot");
      const table = document.querySelector(".trial-evidence tbody");
      return chart.querySelectorAll("svg circle").length === table.rows.length + 1 &&
        !/NaN|Infinity/.test(chart.innerHTML) && chart.clientWidth > 180 &&
        [chart,chart.parentNode,chart.querySelector(".plot-pair"),chart.querySelector(".plot-result")]
          .every(n => n.scrollWidth <= n.clientWidth + 1);
    });
    assert.ok(ok,"chart layout or reading");
    plots++;
  }
  const issues = [];
  for (const id of labs) {
    try {
      await page.goto(base.href + "#" + id);
      await page.waitForFunction(id => window.DuoDebug?.current?.kind === "predict" &&
        document.getElementById("lab-frame").contentWindow.DuoLab?.summary?.id === id, id);
      await page.locator(".choice").first().click();
      await page.locator("#btn-check").click();
      await page.waitForFunction(() => DuoDebug.phase === "result");
      await page.locator("#btn-check").click();
      await page.locator(".task").waitFor();
      const data = await page.evaluate(() => {
        const item = DuoDebug.current, f = document.getElementById("lab-frame"), rel = item.rel || item.flat;
        const api = f.contentWindow.DuoLab, d = f.contentDocument;
        const row = d.querySelector(".duo-aim");
        const boxes = [document.documentElement, ...document.querySelectorAll(".task,.lab-dock,.task-tools,.lesson-body"),
          d.documentElement, ...d.querySelectorAll(".duo-aim,.duo-aim .ctrl-head,.duo-aim .stepper-box")];
        const overflow = boxes.filter(b => b.clientWidth > 0 && b.scrollWidth > b.clientWidth + 1)
          .map(b => (b.className || b.tagName) + " +" + (b.scrollWidth - b.clientWidth));
        if (!rel) return {overflow};
        return {overflow, s: rel.s, x: api.summary.sliders[rel.s], found: !!row, flat: !!item.flat,
          expected: item.flat ? rel.xs.find(v => v !== api.summary.sliders[rel.s].initial) : item.targetX,
          count: d.querySelectorAll(".duo-aim").length,
          slider: !!row?.querySelector("input"), bottom: f.getBoundingClientRect().y + row?.getBoundingClientRect().bottom};
      });
      assert.deepEqual(data.overflow, [], "overflow " + data.overflow);
      if (data.s == null) { others++; continue; }
      assert.equal(data.count, 1);
      assert.ok(data.bottom > 0 && data.bottom <= height, "control below fold " + data.bottom);
      if (id === "pendulum") {
        await dragPendulum(); await evidence(); knobs++; continue;
      }
      const inc = data.x.initial + data.x.step <= data.x.max + 1e-10;
      const pair = ctl.locator(data.slider ? ".duo-nudge" : ".stepper-btn");
      assert.equal(await pair.count(), 2);
      await pair.nth(inc ? 1 : 0).click();
      await committed();
      const actual = await page.evaluate(i => document.getElementById("lab-frame").contentWindow.DuoLab.slider(i), data.s);
      const expected = data.x.initial + (inc ? 1 : -1) * data.x.step;
      assert.ok(Math.abs(actual - expected) < Math.abs(data.x.step) / 1000,
        "control did not move one tick " + actual + " / " + expected);
      await page.evaluate(([index,value]) => {
        if (DuoDebug.phase === "answer") document.getElementById("lab-frame").contentWindow.DuoLab.set(index,value);
      }, [data.s,data.expected]);
      await committed();
      if (data.flat) await page.locator("#btn-check").click();
      await evidence();
      if (data.slider) knobs++; else buttons++;
    } catch (e) {
      issues.push([id, e.message.slice(0, 170)]);
      console.error(id, e.message.slice(0, 170));
    }
  }
  await ctx.close();
  console.log({base:base.href, engine, touch, width, knobs, buttons, others, plots, errors, failed:issues.map(a => a[0])});
  assert.deepEqual(errors, []);
  assert.equal(issues.length, 0);
}
(async () => {
  const browser = await require("playwright")[engine].launch();
  try { await check(browser); } finally { await browser.close(); }
})().catch(e => {console.error(e); process.exitCode = 1;});
