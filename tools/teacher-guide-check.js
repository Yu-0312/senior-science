/* 用法 node tools/teacher-guide-check.js https://senior-science.vercel.app/ chromium
 * 網址可指定日文 /ja/。用空白的瀏覽器設定檔測試，不會影響自己的備課清單。 */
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
    await p.waitForFunction(end => location.hash.endsWith(end) && document.querySelector(".guide-tab[aria-current=step]"), "guide=" + phase + "&teach=" + n);
    assert.equal(await p.locator(".guide-answer").isVisible(), false, "討論前不可先露出解答");
    assert.equal(await p.locator(".moment-jump:visible,.moments-note:visible,.stage-side .sim-predict:visible,.sim-visual-panel .sim-caption:visible,.lab3d-cap:visible,.sim-handle-hint:visible").count(), 0);
  };
  const key = k => p.keyboard.press(k);
  const main = () => p.click(".guide-main");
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
  await second.locator(".lesson-add").first().click();
  await p.waitForFunction(() => document.querySelectorAll(".lesson-entry").length === 2);
  await p.locator(".lesson-add").nth(1).click();
  assert.equal((await read()).length, 3, "跨分頁更新後不可覆寫另一份清單");
  await second.close();
  await p.locator(".lesson-guide-start").first().click();
  await guided("start", 1);
  const list = [saved, "#photoelectric?guide=start&teach=1"];
  await p.goto(base.href + "#prepare?list=" + encodeURIComponent(JSON.stringify(list)), { waitUntil: "domcontentloaded" });
  await p.click(".lesson-actions .primary"); await guided("step", 2);
  await p.click(".guide-next"); await guided("step", 3);
  await p.reload({ waitUntil: "domcontentloaded" }); await guided("step", 3);
  await p.waitForSelector(".lesson-go");
  await key("PageDown"); await guided("start", 1);
  assert.match(p.url(), /#photoelectric/);
  assert.equal((await read()).length, 3);
  console.log("✓ 備課、同步、分享預覽、同一實驗改步驟重整後仍能跨課翻頁");

  await main(); await guided("step", 1);
  await main();
  assert.match(await p.innerText(".guide-answer"), /5\.6/);
  await main(); await guided("step", 2);
  await p.locator(".guide-tab").last().click(); await guided("end", 4);
  await main();
  assert(await p.locator(".guide-point").isVisible());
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
