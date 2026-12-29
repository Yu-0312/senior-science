// node tools/handle-check.js URL chromium [--all] [--phone] [--dark]
// Use a clean classroom profile. Read the real layout, including the
// box of the tooltip in both languages. No state injection on a model.
"use strict";
const assert = require("node:assert/strict"), fs = require("node:fs");
const base = new URL(process.argv[2] || "http://localhost:8000/");
const engine = process.argv[3] || "chromium", flags = process.argv.slice(4);
const tiny = flags.includes("--phone"), dark = flags.includes("--dark"), out = process.env.GRIP_DIR;
const width = tiny ? 320 : 1320, height = tiny ? 730 : 850;
const ids = flags.find(f => f.startsWith("--id="))?.slice(5).split(",") ||
  (flags.includes("--all") ? Object.keys(require("./field-paths.json")) :
  ["force-table", "incline", "vernier-micrometer", "gas", "photoelectric", "pendulum", "geiger-statistics", "projectile", "double-slit"]);
async function run(browser) {
  const ctx = await browser.newContext({ reducedMotion: "reduce", viewport: { width, height },
    serviceWorkers: "block", hasTouch: tiny, isMobile: tiny && engine !== "firefox" });
  await ctx.route("**/*", r => new URL(r.request().url()).origin === base.origin ? r.continue() : r.abort());
  await ctx.addInitScript(dark => {
    localStorage.setItem("pl-theme", JSON.stringify(dark ? "dark" : "light"));
    localStorage.setItem("pl-view3d", "2d");
    sessionStorage.setItem("pl-teacher-stage", "1");
    localStorage.setItem("pl-demo-mode", "1");
  }, dark);
  if (out) fs.mkdirSync(out, { recursive: true });
  const page = await ctx.newPage(), errors = [], cases = [];
  page.setDefaultTimeout(25000);
  page.on("pageerror", e => errors.push(e.message));
  const stats = { engine, width, dark, lessons: 0, grips: 0, sliders: 0, positions: 0 };
  for (const id of ids) {
    try {
      await page.goto(new URL("#" + id, base).href, { waitUntil: "domcontentloaded" });
      await page.locator('#sim-root[data-sim-id="' + id + '"] .sim-canvas-wrap .sim-canvas').first().waitFor();
      const obs = await page.evaluate(async () => {
        const tick = () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
        await document.fonts.ready; await tick();
        const root = document.getElementById("sim-root"), lines = [], issues = [];
        const list = () => Array.from(root.querySelectorAll(".sim-handle")).filter(el => el.offsetWidth > 0);
        const grips = list(), sliders = grips.filter(h => h.getAttribute("role") === "slider");
        const visible = n => n && !n.hidden && n.offsetWidth > 0;
        function read(h, k) {
          if (!visible(h)) return;
          const box = h.querySelector(".sim-handle-tip"), val = h.querySelector(".sim-handle-setting");
          const c = h.closest(".sim-handles").parentElement.querySelector("canvas").getBoundingClientRect();
          const [x,y,p,q] = [h.getBoundingClientRect(), box.getBoundingClientRect(), h.getAttribute("aria-valuenow"), h.getAttribute("aria-valuetext")];
          const name = h.getAttribute("aria-label");
          const over = [c.left-y.left, y.right-c.right, c.top-y.top, y.bottom-c.bottom, box.scrollWidth-box.clientWidth].map(Math.round);
          if (Math.max(...over) > 1) issues.push([k, name, "overflow", over]);
          if (h.getAttribute("role") === "slider" && (!q || q !== val?.textContent ||
            !Number.isFinite(+p) || +p < +h.getAttribute("aria-valuemin") || +p > +h.getAttribute("aria-valuemax"))) {
            issues.push([k, name, "value", p, q]);
          }
          lines.push({ name, k, p, q, x: Math.round(x.left - c.left), top: Math.round(y.top - c.top), w: Math.ceil(y.width), h: Math.ceil(y.height) });
        }
        for (const h of grips) read(h, "start");
        for (const key of ["Home", "End"]) {
          for (const h of sliders) {
            if (!visible(h)) continue;
            h.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }));
            read(h, key);
          }
        }
        return { lines, issues, grips: grips.length, sliders: sliders.length };
      });
      stats.lessons++; stats.grips += obs.grips; stats.sliders += obs.sliders; stats.positions += obs.lines.length;
      if (obs.issues.length) errors.push([id, ...obs.issues]);
      cases.push({ id, ...obs });
      if (out && (flags.includes("--images") || obs.issues.length)) {
        const layer = page.locator(".sim-canvas-wrap .sim-handles").first();
        if (await layer.count()) {
          const handles = layer.locator(".sim-handle:visible");
          for (let i = 0; i < await handles.count(); i++) {
            const grip = handles.nth(i);
            await page.keyboard.press("Tab");
            await grip.focus();
            await layer.screenshot({ path: out + "/" + id + "-" + i + ".png", animations: "disabled" });
          }
        }
      }
    } catch(e) { errors.push([id, String(e).slice(0, 240)]); }
  }
  if (out) fs.writeFileSync(out + "/report.json", JSON.stringify({ stats, cases, errors }, null, 2));
  console.log(stats, errors.length, "errors", JSON.stringify(errors.slice(0, 4)).slice(0, 630));
  assert.equal(errors.length, 0);
  await ctx.close();
}
(async () => {
  const browser = await require("playwright")[engine].launch();
  try { await run(browser); } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
