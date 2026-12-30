// 需安裝 Playwright。用無痕分頁從搜尋開始，實際完成一關與錯題重練。
// node tools/duo-check.js http://localhost:8000/ [chromium|firefox|webkit]
"use strict";
const assert = require("node:assert/strict");
const { chromium, firefox, webkit } = require("playwright");
const engine = process.argv[3] || "chromium";
const root = new URL(process.argv[2] || "http://localhost:8000/");
const disk = root.protocol === "file:";
const base = new URL(disk ? "duo/index.html" : "duo/", root).href;
async function test(browser) {
  const ctx = await browser.newContext({ offline: disk, serviceWorkers: "block", reducedMotion: "reduce", viewport: { width: 375, height: 760 } });
  const page = await ctx.newPage(), errors = [];
  page.on("pageerror", e => errors.push(e.message));
  page.setDefaultTimeout(20000);
  const current = () => page.evaluate(() => DuoDebug.current);
  const state = () => page.evaluate(() => JSON.parse(localStorage.getItem("duo2-state") || "{}"));
  const run = () => page.evaluate(() => JSON.parse(localStorage.getItem("duo-run-v1-" + document.documentElement.lang + "-pendulum")));
  const action = () => page.click("#btn-check");
  const ready = phase => page.waitForFunction(phase => window.DuoDebug?.phase === phase &&
    (phase !== "answer" || DuoDebug.current), phase);
  async function snapshot(name) {
    if (process.env.DUO_SHOTS) await page.screenshot({ path: process.env.DUO_SHOTS + "/" + name + ".png" });
    assert(await page.evaluate(() => [document.documentElement, ...document.querySelectorAll("#lesson-body, .lesson-main, .lesson-foot")]
      .every(e => e.scrollWidth <= e.clientWidth + 1)), name + " 超出畫面");
  }
  async function answer(q, wrong) {
    if (q.numeric) await page.fill(".num-input", String(wrong ? q.answer + Math.abs(q.answer) + 101 : q.answer));
    else await page.locator(".choice").nth(wrong ? (q.correct + 1) % q.options.length : q.correct).click();
    await action(); await ready("result");
    assert.equal(await page.locator("#lesson-foot.bad").count(), Number(!!wrong));
  }
  await page.goto(base);
  await page.fill("#find-level", "pendulum");
  assert(await page.locator(".found-level").count() >= 1);
  await snapshot("search");
  await page.locator(".found-level").first().click();
  await ready("answer");
  assert(page.url().endsWith("#pendulum"));
  assert.equal((await current()).kind, "predict");
  await page.locator(".choice").first().focus();
  await page.keyboard.press("ArrowDown");
  assert.equal((await run()).selected, 1);
  await page.goBack();
  await page.selectOption("#level-filter", "active");
  assert.equal(await page.locator(".found-level").count(), 1);
  await page.locator(".found-level").click(); await ready("answer");
  assert.equal(await page.locator('.choice[aria-checked="true"] .choice-key').textContent(), "2");
  await action(); await ready("result");
  await page.reload(); await ready("result"); await action(); await ready("answer");
  assert.equal((await current()).kind, "lab");
  await snapshot("lab");
  await page.evaluate(() => {
    const q = DuoDebug.current;
    document.querySelector("#lab-frame").contentWindow.DuoLab.set(q.rel.s, q.targetX);
  });
  await ready("result"); await action();
  console.log("✓ 搜尋、鍵盤選答、返回、篩選、接續上次回饋與實驗操作");
  let missed = 0, retries = 0, numeric = 0, first = 0;
  for (let i = 0; i < 16 && await page.evaluate(() => DuoDebug.phase !== "done"); i++) {
    const q = await current();
    assert(q && (q.numeric || q.options));
    if (q.retry) retries++; else first++;
    if (q.numeric) {
      numeric++;
      await page.fill(".num-input", "1/2"); await action();
      assert.equal(await page.getAttribute(".num-input", "aria-invalid"), "true");
      assert.equal(await page.evaluate(() => DuoDebug.phase), "answer");
      await page.fill(".num-input", "０．２５");
      await page.reload(); await ready("answer");
      assert.equal(await page.inputValue(".num-input"), "０．２５");
      assert.equal((await current()).answer, q.answer);
    }
    const wrong = missed < 2 && !q.retry;
    await answer(q, wrong);
    if (wrong) {
      missed++;
      const saved = await run();
      assert(saved.queue.some(x => x.retry && x.prompt === q.prompt));
      const text = await page.textContent("#feedback");
      await page.reload(); await ready("result");
      assert.equal(await page.textContent("#feedback"), text);
      assert.deepEqual((await run()).queue, saved.queue);
    }
    await action();
  }
  await ready("done");
  assert.equal(retries, 2);
  assert(numeric > 0);
  const won = await state();
  assert.equal(won.mistakes.length, 2);
  assert.equal(won.xp, 20);
  assert.equal(won.done.pendulum.stars, 2);
  assert.equal(await run(), null);
  assert.equal(await page.textContent(".result-cell.acc em"), Math.round(100 * (first - 2) / first) + "%");
  await snapshot("score");
  if(process.argv.includes("--field"))await require("./verify-field-sheet.js")(page, "pendulum", false, "level");
  console.log("✓ 格式錯誤不扣分、數字草稿、錯題與補答、首次答對率、星數及經驗值");
  await page.locator("button.result-link").first().click();
  assert(page.url().endsWith("#review"));
  await page.reload();
  assert.equal(await page.locator(".review-item details[open]").count(), 0);
  await snapshot("review");
  await page.click(".review-set");
  await answer(await current(), true); await action();
  await answer(await current(), false); await action();
  assert((await current()).retry);
  await answer(await current(), false); await action(); await ready("done");
  await action();
  assert.equal((await state()).mistakes.length, 1);
  await page.click(".review-controls > button");
  await answer(await current(), false); await action(); await ready("done"); await action();
  assert.equal((await state()).mistakes.length, 0);
  assert.equal((await state()).xp, won.xp);
  assert.deepEqual(errors, []);
  console.log("✓ 錯題合練、補答後保留、獨立作答後移出、複習不重發 XP");
  await ctx.close();
}
(async () => {
  const browser = await ({ chromium, firefox, webkit })[engine].launch();
  try { await test(browser); console.log("PASS", engine, base); } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
