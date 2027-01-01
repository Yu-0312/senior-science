/* node tools/stage-chart-check.cjs [site root] [chromium|webkit]
   Reopen a paused experiment from the teacher toolbar and keyboard. Confirm
   the actual graph has pixels, settings survive, and the same chart returns. */
"use strict";
const assert = require("node:assert/strict");
const { pathToFileURL } = require("node:url");
const { resolve } = require("node:path");

async function check(page, root) {
  const q = s => page.locator(s).first();
  const button = q("#stage-chart"), region = q("#stage-chart-panel");
  const back = q("#stage-chart-panel .stage-chart-back"), first = q(".moment-jump");
  const raf = () => page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(() => done(true)))));
  const focus = e => e.evaluate(el => document.activeElement === el);
  const size = page.viewportSize();
  await page.goto(new URL("index.html#photoelectric?teach=1", root).href, { waitUntil: "domcontentloaded" });
  await button.waitFor();
  await first.waitFor();
  await raf();
  const source = await q(".sim-chart canvas").elementHandle();
  const ready = async () => {
    await region.waitFor();
    await page.waitForFunction(() => {
      const cv = Array.from(document.querySelectorAll("#stage-chart-panel .sim-chart canvas"));
      return cv.length === 2 && cv.every(c => {
        if (c.clientWidth < 200 || c.clientHeight < 110) return false;
        const pixels = c.getContext("2d").getImageData(0, 0, c.width, c.height).data;
        let marks = 0;
        for (let i = 3; i < pixels.length; i += 16) {
          if (pixels[i] > 16 && ++marks >= 80) return true;
        }
        return false;
      });
    });
    await raf();
    assert(await source.evaluate(c => c === document.querySelector("#stage-chart-panel .sim-chart canvas")));
    assert.equal(await button.getAttribute("aria-pressed"), "true");
    assert.equal(await button.getAttribute("aria-controls"), await region.getAttribute("id"));
    assert.equal(await button.getAttribute("aria-keyshortcuts"), "G");
    assert(await page.getByRole("region", { name: /放大的結果圖|拡大した結果のグラフ/ }).isVisible());
    assert(await focus(region), "The active chart region should be announced on entry");
    assert(await back.evaluate(el => {
      const r = el.getBoundingClientRect(), bar = document.querySelector(".stage-bar").getBoundingClientRect();
      const hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
      return r.top >= bar.bottom - 1 && r.bottom <= innerHeight && el.contains(hit);
    }), "The return button must be reachable below the toolbar");
  };
  const closed = async target => {
    await region.waitFor({ state: "detached" });
    await raf();
    assert.equal(await button.getAttribute("aria-pressed"), "false");
    assert.equal(await button.getAttribute("aria-controls"), null);
    assert(await source.evaluate(c => c === document.querySelector('.stage-pane[data-pane="charts"] .sim-chart canvas')));
    assert(await focus(target), "Closing should restore keyboard focus");
    assert(await target.evaluate(el => {
      const b = el.getBoundingClientRect(), bar = document.querySelector(".stage-bar");
      const rect = (bar.contains(el) ? document.querySelector(".sim-canvas-wrap") : el).getBoundingClientRect();
      return rect.top < innerHeight - 20 && rect.bottom > bar.getBoundingClientRect().bottom + 20 &&
        b.left >= -1 && b.right <= innerWidth + 1;
    }), "Return to a visible instrument or control");
  };

  await button.tap();
  await ready();
  const webkit = page.context().browser()?.browserType().name() === "webkit";
  await page.keyboard.press(webkit ? "Alt+Tab" : "Tab");
  assert(await focus(back));
  await page.keyboard.press("Enter");
  await closed(button);

  await first.focus();
  await page.keyboard.press("g");
  await ready();
  await page.keyboard.press("Escape");
  await closed(first);

  await button.tap();
  await ready();
  const stepper = q(".ctrl-stepper .stepper-box");
  const number = stepper.locator(".stepper-val"), plus = stepper.locator("button").last();
  const prior = await number.innerText();
  await plus.tap();
  const setting = await number.innerText();
  assert.notEqual(prior, setting);
  await button.tap();
  await closed(button);
  assert.equal(await number.innerText(), setting, "Moving the plot must not reset the experiment");

  await page.keyboard.press("G");
  await ready();
  await page.setViewportSize({ width: size.height, height: size.width });
  await raf();
  await ready();
  await back.tap();
  await closed(button);
  await page.setViewportSize(size);
  await raf();
  await page.keyboard.press("g");
  await ready();
  await page.keyboard.press("g");
  await closed(button);
  await source.dispose();
}

module.exports = { check };
if (require.main === module) (async () => {
  const root = new URL(process.argv[2] || pathToFileURL(resolve(__dirname, "..") + "/"));
  const engine = process.argv[3] || "chromium";
  const browser = await require("playwright")[engine].launch();
  try {
    for (const [width, height, locale, theme, scale] of [
      [320, 568, "ja/", "dark", 150], [390, 844, "", "light", 130],
      [568, 320, "ja/", "light", 150], [915, 412, "", "dark", 150],
      [1280, 720, "ja/", "light", 100]
    ]) {
      const ctx = await browser.newContext({ viewport: { width, height }, hasTouch: true, isMobile: width < 1024,
        serviceWorkers: "block", reducedMotion: "reduce" });
      try {
        const page = await ctx.newPage(), errors = [];
        page.on("pageerror", e => errors.push(e.message));
        page.setDefaultTimeout(11000);
        if (root.protocol === "file:") await ctx.setOffline(true);
        await page.addInitScript(({theme, scale}) => {
          localStorage.setItem("pl-theme", JSON.stringify(theme));
          localStorage.setItem("pl-view3d", "2d");
          addEventListener("DOMContentLoaded", () => document.documentElement.style.setProperty("-webkit-text-size-adjust", scale + "%"));
        }, { theme, scale });
        await check(page, new URL(locale, root));
        assert.deepEqual(errors, []);
        console.log("OK", width, height, locale || "zh", scale + "%");
      } finally { await ctx.close(); }
    }
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
