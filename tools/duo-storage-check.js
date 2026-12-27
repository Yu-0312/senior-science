// 需安裝 Playwright。只在新建的無痕環境注入存檔和單次寫入失敗。
// node tools/duo-storage-check.js http://localhost:8000/ [chromium|firefox|webkit]
"use strict";
const assert = require("node:assert/strict");
const { chromium, firefox, webkit } = require("playwright");
const engine = process.argv[3] || "chromium";
const root = process.argv[2] || "http://localhost:8000/";
const base = new URL("duo/", root.endsWith("/") ? root : root + "/").href;

async function failOnce(page, key) {
  await page.evaluate(key => {
    const original = Storage.prototype.setItem;
    Storage.prototype.setItem = function (k, value) {
      if (this === localStorage && k === key) {
        Storage.prototype.setItem = original;
        throw new DOMException("測試儲存空間已滿", "QuotaExceededError");
      }
      return original.call(this, k, value);
    };
  }, key);
}

async function test(browser) {
  const ctx = await browser.newContext({ serviceWorkers: "block", reducedMotion: "reduce" });
  const errors = [];
  ctx.on("page", p => p.on("pageerror", e => errors.push(e.message)));
  const active = await ctx.newPage(), other = await ctx.newPage();
  await active.goto(base);
  const prefix = "duo-run-v1-" + await active.evaluate(() => document.documentElement.lang) + "-";
  const id = "spring-measure-k", key = prefix + id;
  const read = k => active.evaluate(k => JSON.parse(localStorage.getItem(k)), k);
  const state = () => read("duo2-state");
  const run = () => read(key);
  const seed = (k, value) => active.evaluate(([k, v]) => localStorage.setItem(k, JSON.stringify(v)), [k, value]);
  const click = page => page.click("#btn-check");
  const closed = page => page.waitForSelector("#lesson", { state: "hidden" });
  const ready = (page, phase) => page.waitForFunction(phase => window.DuoDebug?.phase === phase &&
    !document.querySelector("#lesson").hidden && !document.querySelector("#btn-check").hidden, phase);
  const open = async (page, phase, level = id) => {
    await page.goto(base + "#" + level);
    await ready(page, phase);
  };
  const final = token => ({ token, at: Date.now(), phase: "result", queue: [],
    result: { mode: "good", title: "答對了", prompt: "末題", text: "解析" },
    answered: 5, total: 5, mistakes: 0, combo: 3, firstSeen: 3, firstRight: 3, selected: null });

  // 保留另一頁的末題，稍後再按繼續，模擬隔一輪才回來的舊分頁。
  const last = final("a");
  await seed(key, last);
  await open(other, "result");
  await open(active, "result");
  await failOnce(active, "duo2-state");
  await click(active);
  await active.waitForSelector("#save-warning");
  assert.equal(await state(), null);
  assert.deepEqual(await run(), last, "通關寫入失敗時要保留最後一題，讓學生可以再結算");
  await active.reload();
  await ready(active, "result");
  await click(active);
  await ready(active, "done");
  assert.equal((await state()).xp, 25);
  assert.equal(await run(), null);
  console.log("✓ 通關寫入失敗、重開、補存與清除已結算快照");

  await click(active); await closed(active);
  await seed(key, final("b"));
  await open(active, "result");
  await click(active); await ready(active, "done");
  const won = await state();
  assert.equal(won.xp, 50);
  assert.equal(won.done[id].token, "b");
  if (await other.isVisible("#lesson")) await click(other);
  await closed(other);
  assert.deepEqual(await state(), won, "舊分頁不能重領 XP 或覆寫新一輪的成績");
  console.log("✓ 隔一輪重放舊結算，不重複加分");

  await click(active); await closed(active);
  // 兩組不同的彈簧實測題，標準答案均為 20 N/m，容許相對誤差 3%。
  const queue = await active.evaluate(id => [15, 44].map(seed => {
    const q = window.PhysicsLabBuildNumericQuestion(id, seed);
    return { kind: "calc", numeric: true, title: q.type, prompt: q.prompt, unit: q.unit,
      tolerance: q.tolerance, answer: q.answer, explain: q.steps.join(" → ") };
  }), id);
  const draft = { token: "c", at: Date.now(), phase: "answer", queue, answered: 2, total: 4,
    mistakes: 0, combo: 0, firstSeen: 0, firstRight: 0, selected: "19." };
  await seed(key, draft);
  await open(active, "answer"); await open(other, "answer");
  assert.equal(await other.inputValue(".num-input"), draft.selected);
  assert.deepEqual(await run(), draft, "僅在第二頁檢視草稿不該讓原頁失效");
  await active.fill(".num-input", "20.6");
  await click(active); await ready(active, "result");
  assert(await active.isVisible("#lesson-foot.good"), "容差邊界應判對");
  await click(active); await ready(active, "answer");
  const fourth = await run();
  assert.equal(fourth.answered, 3);
  assert.equal(fourth.queue[0].prompt, queue[1].prompt);
  if (await other.isVisible("#lesson")) await other.fill(".num-input", "21");
  await closed(other);
  assert.deepEqual(await run(), fourth, "舊頁輸入不能把第四題覆寫回第三題");
  console.log("✓ 浮點容差邊界與舊頁輸入保護");

  await failOnce(active, key);
  await active.fill(".num-input", "2");
  await active.waitForSelector("#save-warning");
  await active.fill(".num-input", "20.600001");
  await seed(prefix + "pendulum", final("d"));
  await open(other, "result", "pendulum");
  await click(other); await ready(other, "done");
  const newer = await state();
  assert.equal(newer.xp, 75);
  assert.equal(newer.done.pendulum.token, "d");
  await click(active); await ready(active, "result");
  assert(await active.isVisible("#lesson-foot.bad"), "超過容差應判錯");
  assert.equal(await active.evaluate(() => DuoDebug.state.mistakes.length), 1);
  assert.deepEqual(await state(), newer, "暫存分頁不能以舊成績覆蓋其他分頁的新成績");
  assert.deepEqual(await run(), fourth, "暫存分頁保留原本可復原的存檔");
  assert.deepEqual(errors, []);
  console.log("✓ 暫存模式仍可作答、判錯和記錄錯題，不覆寫其他分頁");
  await ctx.close();
}

(async () => {
  const browser = await ({ chromium, firefox, webkit })[engine].launch();
  try { await test(browser); console.log("PASS", engine, base); } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
