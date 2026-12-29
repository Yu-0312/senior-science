#!/usr/bin/env node
// Refresh README illustrations from a local build. Run in the project root:
// node tools/render-tour.js http://127.0.0.1:8080/ [hero|teacher|pair|student|gallery|lab3d|parts|studio|mobile|duo|exam|worksheet]
// Each page gets a fresh context, so progress, particles and labels stay local.
"use strict";
const fs = require("node:fs");
const assert = require("node:assert/strict");
const {chromium} = require("playwright");
const root = new URL(process.argv[2] || "http://127.0.0.1:8080/");
const match = name => process.argv.length <= 3 || process.argv.slice(3).includes(name);
const output = "docs/images";
fs.mkdirSync(output, {recursive: true});

async function render(browser) {
  const errors = [];
  const desk = await browser.newPage({offline: true, serviceWorkers: "block"});
  async function shoot(path, dark, width = 1360, height = 845, selector, action) {
    const ctx = await browser.newContext({reducedMotion: "reduce", colorScheme: dark ? "dark" : "light",
      viewport: {width, height}, deviceScaleFactor: 1.5, serviceWorkers: "block"});
    const page = await ctx.newPage();
    try {
      page.on("pageerror", e => errors.push([path, e.message]));
      await page.route(/^https?:/, r => new URL(r.request().url()).origin === root.origin ? r.continue() : r.abort());
      await page.addInitScript(d => {
        localStorage.setItem("pl-theme", JSON.stringify(d ? "dark" : "light"));
        localStorage.setItem("pl-view3d", "2d");
        window.PhysicsLabNoAutoplay = true;
      }, dark);
      page.setDefaultTimeout(15000);
      await page.goto(new URL(path, root).href);
      if (action) await action(page);
      const subject = selector && page.locator(selector).first();
      if (subject) await subject.waitFor();
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(/=3d|x=1/.test(path) ? 1150 : 490);
      const data = await (subject || page).screenshot({animations: "disabled"});
      return "data:image/png;base64," + data.toString("base64");
    } finally { await ctx.close(); }
  }
  async function save(name, src, cols, width, color = "#ecf2f8") {
    const uri = await desk.evaluate(async ({src, cols, width, color}) => {
      const images = await Promise.all(src.map(async url => {
        const im = new Image(); im.src = url; await im.decode(); return im;
      }));
      const gap = src.length === 1 ? 0 : 16;
      const w = (width - gap * (cols + 1)) / cols;
      const h = Math.max(...images.map(i => w * i.height / i.width));
      const canvas = document.createElement("canvas");
      canvas.width = width; canvas.height = Math.round((h + gap) * Math.ceil(src.length / cols) + gap);
      const ctx = canvas.getContext("2d");
      ctx.imageSmoothingQuality = "high"; ctx.fillStyle = color;
      ctx.fillRect(0, 0, width, canvas.height);
      images.forEach((img, index) => {
        const height = Math.round(w * img.height / img.width);
        const x = Math.round(gap + (index % cols) * (w + gap));
        const y = Math.round(gap + Math.floor(index / cols) * (h + gap) + (h - height) / 2);
        ctx.save();
        ctx.beginPath(); ctx.roundRect(x, y, w, height, gap * .9); ctx.clip();
        ctx.drawImage(img, x, y, Math.round(w), height); ctx.restore();
      });
      return canvas.toDataURL("image/webp", .9);
    }, {src, cols, width, color});
    assert(uri.startsWith("data:image/webp;base64,"));
    const file = output + "/" + name + ".webp";
    fs.writeFileSync(file, Buffer.from(uri.split(",")[1], "base64"));
    console.log(file, Math.round(fs.statSync(file).size / 1024), "KiB");
  }
  for (const dark of [false, true]) {
    const suffix = dark ? "-dark" : "-light", bg = dark ? "#0f1721" : "#e9eff5";
    for (const [name, path, height] of [
      ["hero", "", 788],
      ["teacher", "#uniform-accel?teach=2", 768],
      ["pair", "#prepare?pair=freefall.2.3.both", 768],
      ["parts", "missions.html?view=3d#pendulum/parts/3", 885],
      ["student", "#double-slit?step=try&explore=1", 880],
      ["studio", "missions.html?view=3d#photoelectric/studio", 885]
    ]) {
      if (match(name)) await save(name + suffix, [await shoot(path, dark, 1366, height)], 1, 1640, bg);
    }
    if (match("gallery")) {
      const src = [];
      for (const id of ["projectile", "loop-track", "ticker-tape", "double-slit", "ripple-tank", "lens",
        "ac-generator", "gas", "rutherford"])
        src.push(await shoot("#" + id + "?teach=2", dark, 1280, 768, "#sim-root canvas.sim-canvas"));
      await save("gallery" + suffix, src, 3, 1732, bg);
    }
    if (match("lab3d")) {
      const src = [];
      for (const id of ["lorentz", "ac-generator", "pendulum", "freefall", "air-column-resonance", "photoelectric"])
        src.push(await shoot("#" + id + "?step=try&model=3d", dark, 1336, 855,
          ".lab3d-canvas, .board-volume[data-ready=true] .viewport"));
      await save("lab3d" + suffix, src, 3, 1732, bg);
    }
  }
  if (match("mobile")) {
    const src = [];
    for (const path of ["", "#pendulum?step=try", "missions.html?view=3d#projectile/studio"])
      src.push(await shoot(path, false, 390, 844));
    await save("mobile", src, 3, 1456, "#d5e0ed");
  }
  if (match("duo")) {
    const src = [await shoot("duo/", false, 390, 844), await shoot("duo/#pendulum", false, 390, 844)];
    src.push(await shoot("duo/#pendulum", false, 390, 844, null, async p => {
      await p.locator(".choice").first().click();
      await p.locator("#btn-check").click();
      await p.waitForFunction(() => DuoDebug.phase === "result");
      await p.locator("#btn-check").click();
      await p.locator("#lab-frame").waitFor();
    }));
    await save("duo", src, 3, 1456, "#d5e0ed");
  }
  if (match("exam")) {
    const src = [];
    for (const raised of [false, true])
      src.push(await shoot("#ac-generator?x=1", false, 1300, 895, null, async p => {
        const lift = p.locator(".exam-lift:enabled");
        await lift.waitFor();
        if (raised) {
          await lift.click();
          await p.locator(".exam-board").waitFor();
          for (const b of await p.locator(".exam-opt").all()) await b.click();
        }
      }));
    await save("exam", src, 2, 2144, "#dae6f1");
  }
  if (match("worksheet")) await save("worksheet",
    [await shoot("p/worksheet-pendulum.html", false, 1340, 875)], 1, 1610);
  assert.deepEqual(errors, []);
}
(async () => {
  const browser = await chromium.launch({args: ["--enable-unsafe-swiftshader"]});
  try { await render(browser); } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
