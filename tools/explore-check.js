// 自學版分步探索。只使用無痕分頁，透過學生看得到的按鈕操作。
// node tools/explore-check.js http://localhost:8000/ [chromium|firefox|webkit]
// 驗日文時把網址改成 http://localhost:8000/ja/ 。
"use strict";
const assert = require("node:assert/strict");
const { chromium, firefox, webkit } = require("playwright");
const engine = process.argv[3] || "chromium";
const base = new URL(process.argv[2] || "http://localhost:8000/");
async function test(browser) {
  const ctx = await browser.newContext({ reducedMotion: "reduce", serviceWorkers: "block", viewport: { width: 375, height: 760 } });
  await ctx.route("**/*", route => new URL(route.request().url()).origin === base.origin ? route.continue() : route.abort());
  await ctx.addInitScript(() => { localStorage.setItem("pl-view3d", "2d"); });
  const page = await ctx.newPage(), errors = [];
  page.setDefaultTimeout(25000);
  page.on("pageerror", e => errors.push(e.message));
  const q = s => page.locator(s);
  const click = s => q(s).click();
  const route = hash => page.goto(new URL("#" + hash, base).href);
  const root = id => '#sim-root[data-sim-id="' + id + '"]';
  const panel = id => q(root(id) + ".is-exploring .explore-panel").waitFor();
  const entry = ".path-explore-entry", picks = ".explore-actions .explore-pick";
  const record = ".explore-record", input = ".explore-thought input";
  const book = id => page.evaluate(id => JSON.parse(localStorage.getItem("pl-path-explore-" + id)), id);
  const position = () => page.evaluate(() => Array.from(document.querySelectorAll(".explore-track button")).findIndex(b => b.hasAttribute("aria-current")));
  const choose = i => q(picks).nth(i).click();
  async function estimateAt(n) {
    const slider = q(".study-estimate");
    assert(await q(record).isDisabled(), "只套用條件無法跳過判斷");
    await slider.press("Home");
    for (let j = 0; j < n; j++) await slider.press("ArrowRight");
    assert(await q(record).isEnabled());
  }
  const take = async i => {
    await choose(i);
    if (await q(".study-estimate").count()) await estimateAt(10);  // 斜面 μ = 0.20
    assert(await q(record).isEnabled());
    await click(record); await q(input).waitFor();
  };
  async function layout(name) {
    if (process.env.EXPLORE_SHOTS) await page.screenshot({ path: process.env.EXPLORE_SHOTS + "/" + name + ".png" });
    const overflow = await page.evaluate(() => [document.documentElement,
      ...document.querySelectorAll("#sim-root, .path-side, .explore-panel, .explore-actions, .explore-track, .explore-table, .explore-check, .explore-evidence, .explore-pair, .explore-field, .explore-memo, .explore-settings, .explore-plan, .explore-profile")]
      .filter(n => n.clientWidth > 0 && n.scrollWidth > n.clientWidth + 1).map(n => [n.className, n.scrollWidth, n.clientWidth]));
    assert.deepEqual(overflow, [], name + " 不得超出畫面");
  }

  // 一般自學使用者不需知道探索網址。先操作一下，再確認探索不覆寫原設定。
  const id = "incline", note = "5° < 30° & θ ↑";
  await route(id);
  await q(root(id) + " " + entry).waitFor();
  assert(!await q(".explore-panel").count());
  await q(".path-step").nth(1).click();
  const angle = q(root(id) + " .sim-controls .is-key input[type=range]").first();
  const original = await angle.inputValue();
  await angle.press("ArrowRight");
  const changed = await angle.inputValue();
  assert.notEqual(changed, original);
  await click(entry); await panel(id);
  assert.equal(await position(), 0);
  assert.equal(await q(picks).count(), 3);
  assert.equal(await q(".explore-track button:disabled").count(), 2);
  assert(await q(record).isDisabled());
  await choose(1);
  assert(await q(record).isDisabled());
  assert(await q(".explore-status").innerText());
  assert(await q(".explore-table tbody tr").count() > 0);
  assert(!(await book(id))?.rows.length);
  await choose(0);
  assert(await q(record).isEnabled());
  await choose(2);
  assert(await q(record).isDisabled(), "改成錯誤條件後，不能沿用上一次可記錄的讀數");
  await layout("explore-other");
  await take(0);
  await q(input).fill(note);
  const first = await book(id);
  assert.equal(first.rows[0].note, note);
  assert(first.rows[0].cells.length > 0);
  await page.reload(); await panel(id);
  assert.equal(await q(input).inputValue(), note);
  assert.deepEqual(await book(id), first);
  // 保留同一份筆記的舊分頁，等另一頁完成整個探索再嘗試編輯。
  const stale = await ctx.newPage();
  stale.on("pageerror", e => errors.push(e.message));
  await stale.goto(page.url());
  assert.equal(await stale.locator(input).inputValue(), note);
  await page.bringToFront();
  await click(".explore-next");
  assert.equal(await position(), 1);
  assert(await q(record).isDisabled());
  await choose(1);
  assert.equal(await q(".explore-conditions .explore-table thead th").count(), 3);
  assert(await q(".explore-conditions .is-changed").count() > 0);
  await click(".explore-notes summary");
  assert.equal(await q(".explore-memo p").first().textContent(), note);
  await layout("explore-compare");
  await click(record);
  await click(".explore-next");
  await page.reload(); await panel(id);
  assert.equal(await position(), 2);
  assert.equal((await book(id)).rows.length, 2);
  assert(await q(record).isDisabled());
  await take(2);
  const readings = () => q(root(id) + " .readout").allTextContents();
  const lastReadings = await readings();
  assert(lastReadings.length);
  await click(".explore-next");
  console.log("✓ 自學進入、條件不符不得記錄、兩次讀數比較、筆記與步驟重整續接");

  // 正誤兩個選項每次都會打亂。依本語言題庫選擇，不把翻譯內容寫死。
  const [question, right, wrong, hint] = await page.evaluate(id => PhysicsLab.exploreChecks[id], id);
  assert.equal(await q(".explore-panel .path-title").textContent(), question);
  assert(right && wrong && right !== wrong && hint);
  const chooseAnswer = async text => {
    const options = q(".explore-check button"), labels = await options.allTextContents();
    assert.equal(labels.length, 2);
    assert(labels.includes(text));
    await options.nth(labels.indexOf(text)).click();
  };
  await chooseAnswer(wrong);
  assert.equal(await q(".explore-status").textContent(), hint);
  assert.equal((await book(id)).solved, false);
  assert.equal(await q(".explore-success").count(), 0);
  await layout("explore-retry");
  const retry = await book(id);
  const summary = q(".explore-notes summary"), selectors = q(".explore-select"), replay = q(".explore-replay");
  await summary.press("Enter");
  await q(".explore-evidence-data tbody").waitFor();
  const indices = () => selectors.evaluateAll(nodes => nodes.map(n => n.value));
  const focus=await page.evaluate(id=>PhysicsLab.teacherPairs[id],id);
  assert.deepEqual(await indices(),focus.slice(0,2).map(i=>String(i-1)));
  assert.equal(await q(".explore-focus p").textContent(),focus[2]);
  await selectors.first().selectOption("0");
  await selectors.last().selectOption("2");
  assert.equal(await q(".explore-memo p").first().textContent(), note);
  const table = q(".explore-evidence-data tbody tr");
  assert.equal(await table.count(), retry.rows[0].cells.length);
  assert(await q(".explore-evidence-data .is-changed").count());
  await layout("explore-evidence");
  await selectors.last().selectOption("1");
  assert.deepEqual(await indices(), ["0", "1"]);
  await selectors.first().selectOption("1");
  assert.deepEqual(await indices(), ["1", "0"], "選同一筆交換兩欄");
  await replay.last().press("Space");
  assert.equal(await position(), 0);
  assert.notDeepEqual(await readings(), lastReadings, "模型重現第一筆");
  assert.deepEqual(await book(id), retry, "回看不改答題位置與筆記");
  await replay.last().press("Escape");
  await q(".explore-check").waitFor();
  assert(await summary.evaluate(n => document.activeElement === n));
  assert.deepEqual(await readings(), lastReadings);
  assert.equal(await q(".explore-status").textContent(), hint);
  await click(".explore-panel .path-title");
  for (const key of ["r", "s", "n", "Space"]) await page.keyboard.press(key);
  assert.deepEqual(await readings(), lastReadings, "一般實驗的重設與播放快捷鍵不可改變探索條件");
  assert(!await q("#sim-root.is-touring").count());
  console.log("✓ 跨步比較、鍵盤重現模型、保留答錯提示、隔離操作快捷鍵");
  await chooseAnswer(right);
  assert((await q(".explore-success").textContent()).includes(right));
  const completed = await book(id);
  assert(completed.solved && completed.rows.length === 3);
  await page.reload(); await panel(id);
  await q(".explore-success").waitFor();
  assert.deepEqual(await book(id), completed);
  assert.deepEqual(await readings(), lastReadings, "新情境重整後仍要顯示最後一次的測量結果");
  assert.equal(await q("a.explore-exit").evaluate(a => a.href), new URL("duo/#" + id, base).href);
  if(process.argv.includes("--field"))await require("./verify-field-sheet.js")(page, id);
  await layout("explore-solved");
  await summary.click(); await replay.first().click();
  await click(".explore-return");
  await q(".explore-success").waitFor();
  assert.deepEqual(await book(id), completed);
  assert.deepEqual(await readings(), lastReadings);
  await stale.bringToFront();
  await stale.locator(input).fill("另一頁的過期草稿");
  const conflict = stale.locator(".explore-conflict");
  await conflict.waitFor({ state: "visible" });
  assert.deepEqual(await book(id), completed, "舊分頁不可覆寫新筆記");
  await conflict.click();
  await stale.locator(".explore-success").waitFor();
  await stale.click(".explore-notes summary");
  // A completed notebook opens at the recommended comparison. Check the
  // actual student entry, even when the prompt precedes it in the document.
  assert.equal(await stale.locator(".explore-focus p").textContent(),focus[2]);
  await stale.locator(".explore-select").first().selectOption("0");
  assert.equal(await stale.locator(".explore-memo p").first().textContent(), note);
  await stale.close(); await page.bringToFront();
  console.log("✓ 新情境保留最後讀數、舊分頁無法覆寫、從最新筆記續接");
  await click("button.path-link.explore-exit");
  await q(root(id) + '[data-step="try"]:not(.is-exploring) ' + entry).waitFor();
  assert(!page.url().includes("explore=1"));
  await page.waitForFunction(expected => document.querySelector("#sim-root .sim-controls .is-key input[type=range]")?.value === expected, changed);
  assert.deepEqual(await book(id), completed);
  await click(entry); await panel(id);
  await click("button.btn.explore-exit");
  await q(root(id) + '[data-step="use"]:not(.is-exploring) .path-use').waitFor();
  assert(!page.url().includes("explore=1"));
  assert.deepEqual(await book(id), completed);
  console.log("✓ 新情境答錯提示、答對歸納、完成狀態、闖關連結、回復原角度與前往練習");

  // 時間型與整組參數型均只顯示一個操作。檢查實驗數值確實有變。
  for (const [id, count, width, height] of [["pendulum", 5, 320, 680], ["newton2", 4, 1280, 720]]) {
    await page.setViewportSize({ width, height });
    await route(id + "?step=try&explore=1"); await panel(id);
    assert.equal(await q(".explore-track button").count(), count);
    assert.equal(await q(picks).count(), 1);
    await take(0); await click(".explore-next"); await take(0);
    const rows = (await book(id)).rows;
    assert.equal(rows.length, 2);
    assert.notDeepEqual(rows[0].cells, rows[1].cells);
    assert(await q(".explore-conditions .is-changed").count() > 0);
    await layout("explore-" + id);
    await click(".explore-notes summary");
    await q(".explore-replay").first().click();
    assert.equal(await position(), 0);
    assert.deepEqual((await book(id)).rows, rows);
    if (width > 1000) await click("#theme-toggle");
    await layout("explore-review-" + id);
    if (width > 1000) await click("#theme-toggle");
    await click(".explore-return");
    await q(input).waitFor();
    assert.equal(await position(), 1);
  }
  assert.deepEqual(await book("incline"), completed);
  // 手寫觀察點每 300 ms 掃描一次。先等它掃過兩次，避免只驗到手速快的路徑。
  await page.setViewportSize({ width: 390, height: 844 });
  await route("photoelectric?step=try&explore=1"); await panel("photoelectric");
  const label = await page.evaluate(() => window.PhysicsLab.teacherPresets.photoelectric[0].label);
  assert(!(await q(".explore-panel").innerText()).includes(label));
  await choose(0);
  await page.waitForTimeout(750);
  assert.equal(await q(".sim-observe-backdrop").count(), 0);
  assert(await q(record).isVisible());
  await click(record);
  assert.equal(await q(".explore-target").textContent(), label);
  assert.equal((await book("photoelectric")).rows.length, 1);
  await layout("explore-photoelectric");
  console.log("✓ 光電效應停下來觀察時，記錄鍵仍可操作，記錄後才公布結論");
  await page.setViewportSize({ width: 320, height: 680 });
  await route("double-slit?step=try&explore=1"); await panel("double-slit");
  const changedSettings = q(".explore-settings tbody tr"), peaks = q(".explore-peak");
  assert.equal(await changedSettings.count(), 5);
  assert.deepEqual(await changedSettings.first().locator("td").allTextContents(), ["550 nm", "600 nm"]);
  assert(!await q(record).isVisible() && await q(".explore-actions .btn-primary").isVisible());
  await layout("explore-double-slit-plan");
  await q(picks).press("Enter");
  assert.equal(await peaks.count(), 5);
  assert(!await q(picks).isVisible() && !await q(record).isVisible());
  await click(".explore-applied summary");
  assert(await changedSettings.first().isVisible());
  await click(".explore-applied summary");
  await peaks.nth(2).press("ArrowLeft");
  assert(await peaks.nth(1).evaluate(n => n === document.activeElement));
  await page.keyboard.press("Space");
  assert(!await q(record).isVisible());
  await page.keyboard.press("End");
  await page.keyboard.press("Enter");
  assert(await q(record).isEnabled() && await q(record).isVisible());
  assert.equal(await q(".explore-peak[aria-pressed=true]").count(), 2);
  assert.equal(await q(".explore-table tbody tr:last-child td").textContent(), "9 ÷ 3 = 3");
  await layout("explore-double-slit-distance");
  await peaks.nth(4).click();
  assert(!await q(record).isVisible() && !await q(".explore-table").count(), "撤下游標，暫存讀數也要撤下");
  await peaks.nth(2).click();
  await click(record);
  assert.equal((await book("double-slit")).rows[0].cells.at(-1)[1], "3 ÷ 1 = 3");
  for (const count of [9, 3, 0]) {
    await click(".explore-next"); await choose(0);
    assert.equal(await peaks.count(), count);
    if (count) assert(await peaks.first().evaluate(n => n.getBoundingClientRect().width >= 24));
    else assert.equal(await q(".explore-bracket").count(), 0);
    if (count === 3) await estimateAt(12);  // 第四級亮紋 24 mm
    await layout("explore-double-slit-peaks-" + count);
    await click(record);
  }
  assert.deepEqual((await book("double-slit")).rows.map(row => row.cells.at(-1)[1]),
    ["3 ÷ 1 = 3", "1.5 ÷ 1 = 1.5", "6 ÷ 1 = 6", "—"]);
  console.log("✓ 雙縫調整前後的條件、方向鍵選峰、跨距除以間距數、開啟路徑偵測器");
  assert.deepEqual(errors, []);
  console.log("✓ 時間節點、整組情境、回看筆記、跨實驗隔離與手機寬度");
  await ctx.close();
}
(async () => {
  const browser = await ({ chromium, firefox, webkit }[engine]).launch();
  try { await test(browser); console.log("PASS", engine, base.href); } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
