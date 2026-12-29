/* node tools/explore-pair-check.js URL chromium [--all] [--tiny] [--id=a,b]
   Inspect both drawings and verify that trying the viewer leaves the live
   readings, original observations, response and notebook intact. */
"use strict";
const fs = require("node:fs"), assert = require("node:assert/strict");
const base = new URL(process.argv[2] || "http://localhost:8000/");
const engine = process.argv[3] || "chromium", flag = s => process.argv.includes("--" + s);
const width = flag("tiny") ? 320 : flag("phone") ? 390 : 1280, height = width === 320 ? 695 : 820;
const sample = ["incline", "photoelectric", "double-slit", "pendulum", "projectile", "brownian-diffusion", "hydroelectric-power"];
const custom = process.argv.find(n => n.startsWith("--id="));
const list = custom ? custom.slice(5).split(",") : flag("all") ? Object.keys(require("./field-paths.json")) : sample;
const out = process.env.PAIR_CHECK_DIR;
async function test(browser) {
  if (out) fs.mkdirSync(out, { recursive: true });
  const ctx = await browser.newContext({ reducedMotion: "reduce", serviceWorkers: "block",
    viewport: { width, height }, hasTouch: width < 600 });
  await ctx.route("**/*", r => new URL(r.request().url()).origin === base.origin ? r.continue() : r.abort());
  await ctx.addInitScript(view => localStorage.setItem("pl-view3d", view), flag("3d") ? "3d" : "2d");
  const page = await ctx.newPage(), errors = [], results = [];
  page.setDefaultTimeout(23000);
  page.on("pageerror", e => errors.push(e.message));
  for (const id of list) {
    try {
      await page.goto(new URL("#" + id + "?step=try&explore=1", base).href);
      const root = '#sim-root[data-sim-id="' + id + '"]';
      await page.locator(root + " .explore-panel").waitFor();
      const row = await page.evaluate(async id => {
        const q = s => document.querySelector(s), nodes = s => Array.from(document.querySelectorAll(s));
        const frame = async () => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        const state = () => JSON.stringify([
          localStorage.getItem("pl-path-explore-" + id), q(".explore-record").disabled,
          q(".explore-record").hidden, q(".study-proof > .study-focus > .study-meters").innerText,
          q(".sim-visual-panel").innerText, q(".study-estimate")?.value,
          nodes(".study-choice").map(b => b.getAttribute("aria-pressed"))
        ]);
        const tap = el => { if (!el || el.disabled || el.hidden) throw Error("missing or disabled"); el.click(); };
        await document.fonts.ready;
        await frame();
        for (let i = 0; i < 16; i++) {
          const picks = nodes(".explore-actions .explore-pick");
          if (!picks.length) throw Error("no condition at " + i);
          if (q(".study-open:not([hidden])")) throw Error("stale preview before B");
          tap(picks.length === 1 ? picks[0] : picks[i]);
          if (id === "double-slit" && i === 0) {
            const peaks = nodes(".explore-peak");
            if (peaks.length > 1) { tap(peaks[0]); tap(peaks.at(-1)); }
          }
          if (q(".study-focus")) break;
          tap(q(".explore-record")); tap(q(".explore-next"));
          await frame();
        }
        await frame();
        const before = state();
        tap(q(".study-open"));
        await frame();
        const dialog = q(".study-compare[open]");
        if (!dialog) throw Error("no viewer");
        const photos = nodes(".study-compare canvas");
        if (photos.length !== 2) throw Error("need two stills");
        const check = () => {
          if (dialog.scrollWidth > dialog.clientWidth + 1) throw Error("overflow " + dialog.scrollWidth);
          const b = dialog.getBoundingClientRect();
          if (b.x < -1 || b.right > innerWidth + 1 || b.top < -1 || b.bottom > innerHeight + 1) throw Error("dialog clipped");
        };
        check();
        const labels = nodes(".study-still b").map(b => b.textContent);
        const pixels = photos.map(cv => {
          if (cv.getBoundingClientRect().width < 80) throw Error("hidden still");
          return cv.getContext("2d").getImageData(0, 0, cv.width, cv.height).data;
        });
        let diff = 0;
        for (let j = 0; j < pixels[0].length; j += 4) {
          for (let k = j; k < j + 3; k++) if (Math.abs(pixels[0][k] - pixels[1][k]) > 8) { diff++; break; }
        }
        const colors = pixels.map(p => {
          const seen = new Set();
          for (let j = 0; j < p.length; j += 12) seen.add((p[j] << 16) + (p[j+1] << 8) + p[j+2]);
          return seen.size;
        });
        if (Math.min(...colors) < 3) throw Error("empty image " + colors);
        const tabs = nodes(".study-frame-tab"), split = q(".study-frame-split");
        if (q(".study-curtain")?.offsetWidth) throw Error("hidden slider covers both measurements");
        for (const [j, tab] of tabs.entries()) {
          tap(tab); check();
          if (!photos[j].offsetWidth || photos[1-j].offsetWidth) throw Error("wrong single view");
        }
        if (split) {
          tap(q(".study-frame-blend")); check();
          const fade = q(".study-fade");
          if (!fade.offsetWidth || q(".study-curtain").offsetWidth) throw Error("transparent mode");
          for (const x of [0, 25, 100, 50]) {
            fade.value = String(x);
            fade.dispatchEvent(new Event("input", { bubbles: true }));
            if (+getComputedStyle(q(".study-still")).opacity !== x / 100) throw Error("blended image");
          }
          tap(split); check();
          if (fade.offsetWidth) throw Error("blend control still visible");
          const input = q(".study-curtain");
          if (input.hidden || +input.value !== 50) throw Error("divider");
          for (const x of [0, 25, 100, 50]) {
            input.value = String(x);
            input.dispatchEvent(new Event("input", { bubbles: true }));
            if (q(".study-frame").style.getPropertyValue("--split") !== x + "%") throw Error("edge");
          }
        }
        tap(q(".study-frame-pair")); check();
        tap(q(".study-close"));
        if (state() !== before) throw Error("changed reading or notebook");
        return { id, labels, colors, diff, split: !!split, size: photos.map(p => [p.width, p.height]) };
      }, id);
      results.push(row);
      if (!row.diff || !row.split) console.log(id, row.diff, row.split, row.size);
      if (out && (flag("images") || !row.diff || !row.split)) {
        await page.locator(".study-open").evaluate(n => n.click());
        await page.screenshot({path:out+"/"+id+".png"});
        await page.keyboard.press("Escape");
      }
      if (results.length % 25 === 0) console.log(results.length, "of", list.length);
    } catch(e) {
      const detail = id + " " + String(e).slice(0, 280);
      errors.push(detail); console.error(detail);
    }
  }
  if (out) fs.writeFileSync(out+"/report.json", JSON.stringify({results, errors}, null, 2));
  console.log({ engine, width, pairs: results.length, split: results.filter(r=>r.split).length,
    identical: results.filter(r=>!r.diff).length, errors: errors.length });
  assert.deepEqual(errors, []);
  assert.deepEqual(results.filter(r => !r.diff).map(r => r.id), [], "兩次量測的畫面必須能辨識變化");
}
(async () => {
  const browser = await require("playwright")[engine].launch();
  try { await test(browser); } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
