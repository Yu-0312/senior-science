/* 用法 node tools/teacher-guide-check.js https://senior-science.vercel.app/ chromium
 * 網址可指定日文 /ja/。用空白的瀏覽器設定檔測試，不會影響自己的備課清單。
 * 最後加 --compare 可只跑單頁課堂比較。 */
"use strict";
const assert = require("node:assert/strict");
const engine = process.argv[3] || "chromium";
const base = new URL(process.argv[2] || "http://127.0.0.1:8080/");
const launch = () => require("playwright")[engine].launch();
async function verify(browser) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 }, reducedMotion: "reduce", serviceWorkers: "block" });
  ctx.setDefaultTimeout(30000);
  await ctx.addInitScript(() => { if (!location.protocol.startsWith("http")) return; localStorage.setItem("pl-view3d", "2d"); window.PhysicsLabNoAutoplay = true; });
  const errors = [];
  ctx.on("page", p => p.on("pageerror", e => errors.push(e.message)));
  const p = await ctx.newPage();
  const go = async hash => {
    await p.goto(base.href + hash, { waitUntil: "domcontentloaded" });
    await p.waitForFunction(h => document.querySelector("#sim-root")?.dataset.simId === h.split("?")[0].slice(1)
      && document.querySelector(".moment-jump[aria-pressed=true]"), hash);
  };
  const guided = async (phase, n) => {
    // The next hash is visible before the previous experiment unmounts.
    // Require the matching instrument, node and discussion phase together.
    await p.waitForFunction(({phase, n}) => {
      const root = document.querySelector("#sim-root");
      if (root?.dataset.simId !== location.hash.slice(1).split("?")[0] ||
          !location.hash.endsWith("guide=" + phase + "&teach=" + n)) return false;
      const tabs = root.querySelectorAll(".guide-tab");
      const index = phase === "start" ? 0 : phase === "end" ? tabs.length - 1 : n;
      return tabs[index]?.getAttribute("aria-current") === "step" &&
        root.querySelectorAll(".moment-jump")[n - 1]?.getAttribute("aria-pressed") === "true";
    }, { phase, n });
    assert.equal(await p.locator(".guide-answer").isVisible(), false, "討論前不可先露出解答");
    assert.equal(await p.locator(".moment-jump:visible,.moments-note:visible,.stage-side .sim-predict:visible,.sim-visual-panel .sim-caption:visible,.lab3d-cap:visible,.sim-handle-hint:visible").count(), 0);
  };
  const key = k => p.keyboard.press(k);
  const main = () => p.click(".guide-main");
  const board = p.locator(".guide-compare"), live = p.locator(".stage-dock .sim-readouts");
  const values = () => board.locator(".guide-value").allTextContents();
  const fits = () => p.evaluate(() => {
    const nodes = [document.documentElement, ...document.querySelectorAll(".guide-compare,.guide-cell,.guide-actions,.guide-quantity")];
    return nodes.filter(n => n.scrollWidth > n.clientWidth + 1).map(n => n.className || n.tagName);
  });
  await go("#pendulum?s=0~2.5&guide=step&teach=1");
  await guided("step", 1); await main();
  await p.click(".guide-pin");
  assert(await board.isVisible() && !await live.isVisible());
  await key("ArrowRight"); await guided("step", 2);
  assert.deepEqual(await values(), ["8°", "？"]);
  await key("Enter");
  assert.deepEqual(await values(), ["8°", "0°"]);
  await p.click(".guide-quantity");
  const [period, again] = await values();
  assert.match(period, /^3\.17 s$/);
  assert.equal(period, again);
  assert.equal(await board.locator(".guide-arrow").textContent(), "=");
  await p.click("#stage-theme");
  assert.deepEqual(await values(), [period, period]);
  await p.click(".guide-quantity");
  await p.click(".guide-next"); await guided("step", 3);
  await main();
  assert.deepEqual(await values(), ["8°", "−8°"]);
  await p.click("#stage-moments");
  assert(!await board.isVisible() && await live.isVisible(), "收合講解時恢復原儀表");
  await p.click("#stage-moments");
  const range = p.locator(".sim-controls input[type=range]").first();
  await range.focus(); await key("ArrowLeft");
  assert(!await board.isVisible() && await live.isVisible(), "改變條件後收起舊比較");
  await main(); await guided("step", 3);
  assert.deepEqual(await values(), ["8°", "？"]);
  await main();
  assert.deepEqual(await values(), ["8°", "−8°"]);
  await p.click(".guide-pin");
  assert(!await board.isVisible() && await live.isVisible());
  await p.setViewportSize({ width: 1024, height: 600 });
  await go("#photoelectric?guide=step&teach=1");
  await main(); await p.click(".guide-pin"); await p.click(".guide-next");
  await guided("step", 2);
  // Below threshold there is no emitted electron with a measured Kmax.
  // Compare the signed photon energy margin across the threshold instead.
  assert.match(await board.locator(".guide-measure").textContent(), /ΔE/);
  assert.deepEqual(await values(), ["−0.23 eV", "？"]);
  await main();
  assert.deepEqual(await values(), ["−0.23 eV", "1.01 eV"]);
  assert.deepEqual(await fits(), []);
  const rect = await board.boundingBox();
  assert(rect.y >= 0 && rect.y + rect.height <= 601 && rect.height < 155, "低矮投影幕須看得到兩筆數據");
  await p.setViewportSize({ width: 360, height: 740 });
  await p.locator(".guide-pin").click({ trial: true });
  // Mobile quick actions have a tinted background. An active guide needs
  // the matching foreground AND background after all media queries apply.
  const guideContrast = () => p.locator(".moments button.guide-toggle[aria-pressed=true]").evaluate(button => {
    const style = getComputedStyle(button);
    const c = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
    function luminance(color) {
      c.clearRect(0, 0, 1, 1);
      c.fillStyle = color; c.fillRect(0, 0, 1, 1);
      const [r, g, b, alpha] = c.getImageData(0, 0, 1, 1).data;
      if (alpha !== 255) throw Error("Use an opaque pair on the active guide toggle");
      const linear = n => n <= .04045 ? n / 12.92 : ((n + .055) / 1.055) ** 2.4;
      return .2126 * linear(r / 255) + .7152 * linear(g / 255) + .0722 * linear(b / 255);
    }
    const a = luminance(style.color), b = luminance(style.backgroundColor);
    return (Math.max(a,b)+.05)/(Math.min(a,b)+.05);
  });
  assert(await guideContrast() >= 4.5, "手機版的回到節點要能讀取");
  await p.click("#stage-theme");
  assert(await guideContrast() >= 4.5, "切換主題後保留回到節點的文字對比");
  await p.click("#stage-theme");
  assert.deepEqual(await fits(), []);
  await p.click(".guide-toggle");
  assert(!await board.isVisible() && await live.isVisible());
  await p.setViewportSize({ width: 1280, height: 720 });
  assert.deepEqual(errors, []);
  console.log("✓ 釘選、遮住讀數、鍵盤揭曉、換量、主題、自由操作與恢復普通演示");
  if (process.argv.includes("--compare")) return;
  await go("#pendulum?s=0~2.5&teach=2");
  await p.click(".guide-toggle"); await guided("step", 2);
  await key("Enter");
  assert(await p.locator(".guide-answer").isVisible());
  await key("ArrowRight"); await guided("step", 3);
  await key("ArrowLeft"); await guided("step", 2);
  await main(); await p.reload({ waitUntil: "domcontentloaded" }); await guided("step", 2);
  const controls = p.locator(".sim-controls input[type=range]");
  await controls.first().focus(); await key("ArrowLeft");
  assert.notEqual(await controls.first().inputValue(), "2.5");
  assert.equal(await p.locator(".moment-jump[aria-pressed=true]").count(), 0);
  await main(); await guided("step", 2);
  assert.equal(await controls.first().inputValue(), "2.5", "回到本步要還原原本的參數");
  await p.locator(".sim-speed-btn").last().click();
  assert.equal(await p.locator(".moment-jump[aria-pressed=true]").count(), 1);
  console.log("✓ 直接跳選、鍵盤、重整、滑桿與還原");

  await p.click(".lesson-tools .lesson-plan");
  await p.click(".lesson-current");
  const saved = "#pendulum?s=0~2.5&guide=step&teach=2";
  const read = () => p.evaluate(() => JSON.parse(localStorage.getItem("pl-teacher-lesson-v1")));
  assert.deepEqual(await read(), [saved]);
  const second = await ctx.newPage();
  await second.goto(base.href + "#prepare", { waitUntil: "domcontentloaded" });
  const remote = second.locator(".lesson-add").first(), local = p.locator(".lesson-add").nth(1);
  const personal = [saved, await remote.getAttribute("data-key"), await local.getAttribute("data-key")];
  await remote.click();
  await p.waitForFunction(() => document.querySelectorAll(".lesson-entry").length === 2);
  await local.click();
  assert.deepEqual(await read(), personal, "跨分頁更新後不可覆寫另一份清單");
  await second.close();
  await p.locator(".lesson-guide-start").first().click();
  await guided("start", 1);
  const list = [saved, "#photoelectric?guide=start&teach=1"];
  const preview = items => "#prepare?list=" + encodeURIComponent(JSON.stringify(items));
  const dialog = p.locator("dialog.lesson[open]");
  const entries = dialog.locator(".lesson-entry");
  await p.goto(base.href + preview([saved]), { waitUntil: "domcontentloaded" });
  await entries.first().waitFor();
  assert.equal(await entries.count(), 1);
  // Reproduce a second navigation reaching the address bar before the old
  // dialog's queued close handler. Capture makes the event order deterministic.
  const afterClose = await dialog.evaluate((d, hash) => new Promise(resolve => {
    d.addEventListener("close", () => { location.hash = hash; }, {capture:true, once:true});
    d.addEventListener("close", () => resolve(location.hash), {once:true});
    d.querySelector(".lesson-header .lesson-close").click();
  }), preview(list));
  assert.equal(afterClose, preview(list), "上一份清單關閉時不可改寫新分享網址");
  await entries.nth(1).waitFor();
  assert.equal(await entries.count(), 2);
  assert.deepEqual(await read(), personal, "切換分享預覽不可覆寫個人清單");
  await dialog.locator(".lesson-actions .primary").click(); await guided("step", 2);
  await p.click(".guide-next"); await guided("step", 3);
  await p.reload({ waitUntil: "domcontentloaded" }); await guided("step", 3);
  await p.waitForSelector(".lesson-go");
  await key("PageDown"); await guided("start", 1);
  assert.match(p.url(), /#photoelectric/);
  assert.deepEqual(await read(), personal);
  console.log("✓ 備課、同步、分享預覽、同一實驗改步驟重整後仍能跨課翻頁");

  await main(); await guided("step", 1);
  await main();
  assert.match(await p.innerText(".guide-answer"), /5\.6/);
  await main(); await guided("step", 2);
  await p.locator(".guide-tab").last().click(); await guided("end", 4);
  await main();
  assert(await p.locator(".guide-point").isVisible());
  if(process.argv.includes("--field"))await require("./verify-field-sheet.js")(p, "photoelectric", true, "teacher");
  for (const [i, url] of ["#photoelectric?step=use", "duo/#photoelectric"].entries()) {
    await p.locator(".guide-link").nth(i).click();
    assert.equal(await p.inputValue(".share-link"), new URL(url, base).href, "學生要開到同語系的正確實驗");
    assert(await p.locator(".share-qr svg").isVisible());
    await key("Escape");
  }
  await main(); await guided("start", 1);
  await p.click(".guide-toggle");
  assert(!p.url().includes("guide="));
  assert(await p.locator(".moments-note").isVisible());
  console.log("✓ 提問、逐題討論、歸納、兩種學生 QR 與回到普通節點");

  // A custom setting restores its sliders on a later task. Follow another
  // link immediately after the controls mount, before that task can run.
  await p.evaluate(([custom, shared]) => {
    const watch = new MutationObserver(() => {
      if (!document.querySelector("#sim-root[data-sim-id=pendulum] .moment-jump")) return;
      watch.disconnect();
      location.hash = shared;
    });
    watch.observe(document.body, { childList: true, subtree: true });
    location.hash = custom;
  }, [saved, preview(list)]);
  await p.waitForFunction(() => document.querySelector(
    "dialog.lesson[open] .lesson-actions .primary, #sim-root[data-sim-id=pendulum] .moment-jump[aria-pressed=true]"));
  assert.equal(new URL(p.url()).hash, preview(list), "延後套用自訂節點不可改寫後來的分享清單");
  assert.equal(await entries.count(), 2);
  await dialog.locator(".lesson-header .lesson-close").click();
  await p.waitForFunction(() => location.hash === "#" + document.querySelector("#sim-root")?.dataset.simId);
  assert.deepEqual(await read(), personal);
  console.log("✓ 快速切換分享清單、自訂節點與關閉備課視窗");

  await go("#heat-engine-principle?guide=step&teach=3");
  const before = await p.innerText(".stage-dock");
  await p.click(".sim-transport-play");
  await p.waitForFunction(t => document.querySelector(".stage-dock")?.innerText !== t, before);
  await main(); await guided("step", 3);
  assert.equal(await p.innerText(".stage-dock"), before, "回到熱機示範的起點");
  await p.setViewportSize({ width: 1024, height: 600 });
  await go("#gas?guide=end&teach=4"); await main();
  await p.locator(".guide-toggle").click({ trial: true });
  await p.setViewportSize({ width: 360, height: 740 });
  await go("#pendulum?guide=start&teach=1");
  await p.locator(".guide-tab").nth(5).click(); await guided("step", 5);
  await main();
  assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
  assert.deepEqual(errors, []);
  console.log("✓ 熱機重播、低矮投影幕與手機尺寸");
}
if (require.main === module) (async () => {
  const b = await launch();
  try { console.log(engine, b.version(), base.href); await verify(b); }
  finally { await b.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
module.exports = verify;
