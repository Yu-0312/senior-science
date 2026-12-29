// 需安裝 Playwright。使用全新的暫存分頁，不讀寫平日使用的瀏覽器資料。
// node tools/duo-explore-check.js http://localhost:8000/ [chromium|firefox|webkit]
"use strict";
const assert = require("node:assert/strict");
const { chromium, firefox, webkit } = require("playwright");
const engine = process.argv[3] || "chromium";
const base = new URL("duo/", process.argv[2] || "http://localhost:8000/");

async function test(browser) {
  const ctx = await browser.newContext({ reducedMotion: "reduce", serviceWorkers: "block", viewport: { width: 375, height: 760 } });
  await ctx.route("**/*", r => new URL(r.request().url()).origin === base.origin ? r.continue() : r.abort());
  const page = await ctx.newPage(), errors = [];
  page.on("pageerror", e => errors.push(e.message));
  page.setDefaultTimeout(30000);
  const q = s => page.locator(s);
  const click = s => q(s).click();
  const phase = value => page.waitForFunction(value => window.DuoDebug?.phase === value &&
    (value !== "answer" || DuoDebug.current), value);
  const current = () => page.evaluate(() => DuoDebug.current);
  const go = async id => {
    await page.goto(new URL("#" + id, base).href);
    await page.waitForFunction(id => window.DuoDebug?.current?.kind === "predict" &&
      document.querySelector("#lab-frame").contentWindow.DuoLab?.summary?.id === id, id);
    assert.equal(await q(".q-scenario").count(), 0, "預測前不能顯示概念結論");
    assert.equal(await q(".trial-path li").count(), 4);
    // 故意猜錯，確認探索中的對照顯示原預測，且不影響星數。
    const prediction = await current();
    const picked = (prediction.correct + 1) % prediction.options.length;
    await q(".choice").nth(picked).click();
    await click("#btn-check"); await phase("result");
    await click("#btn-check"); await phase("answer");
    assert.equal((await current()).kind, "lab");
    assert(!await q(".trial-panel").isVisible());
    await click(".trial-toggle");
    assert((await q(".trial-guess").textContent()).includes(prediction.options[picked]));
    return prediction.options[picked];
  };
  async function layout(name) {
    if (process.env.DUO_SHOTS) await page.screenshot({ path: process.env.DUO_SHOTS + "/" + name + ".png" });
    assert.deepEqual(await page.evaluate(() => [document.documentElement,
      ...document.querySelectorAll(".lesson-body,.lesson-main,.task,.task-live,.task-tools,.trial-panel,.lab-dock,.trial-evidence,.feedback,.lesson-foot")]
      .filter(e => e.scrollWidth > e.clientWidth + 1).map(e => e.className)), [], name);
  }
  async function set(index, value) {
    await page.evaluate(([i, v]) => document.querySelector("#lab-frame").contentWindow.DuoLab.set(i, v), [index, value]);
    await page.waitForFunction(() => !document.querySelector("#lab-frame").contentWindow.DuoLab.pending());
  }
  async function compare(count) {
    const samples = q(".trial-sample");
    assert.equal(await samples.count(), count);
    for (let i = 0; i < count; i++) {
      assert(!await samples.nth(i).evaluate(b => b.classList.contains("measured")));
      await samples.nth(i).click();
      await page.waitForFunction(i => document.querySelectorAll(".trial-sample")[i]?.classList.contains("measured"), i);
      assert(await page.evaluate(() => {
        const item = DuoDebug.current, lab = document.querySelector("#lab-frame").contentWindow.DuoLab;
        return DuoDebug.phase === "answer" && lab.fixed(item.rel.s) && !item.test(lab.read(item.rel.r));
      }), "示範不得更動其他條件或達標");
    }
    assert(new Set(await q(".trial-sample strong").allTextContents()).size > 1);
    assert(await q(".trial-status").innerText());
  }
  async function reachGoal() {
    const item = await current();
    await set(item.rel.s, item.targetX);
    await phase("result");
    assert.equal(await q(".lab-dock").count(), 0);
    assert.equal(await q("#lesson-foot.good").count(), 1);
    assert.equal(await q(".trial-evidence[open] thead th[scope=col]").count(), 3);
    assert(await q(".trial-forecast").textContent());
  }

  const guess = await go("pendulum");
  await compare(2); await layout("duo-compare");
  await click(".trial-find");
  assert(!await q(".trial-panel").isVisible());
  assert(await q(".lab-dock").isVisible());
  await layout("duo-manual");
  await click(".lab-dock button");
  await set(2, 6); // 額外改動初始角，實驗的週期仍然相同
  await q(".task-hint").first().waitFor({ state: "visible" });
  await click(".trial-toggle");
  assert.equal(await q(".trial-sample:disabled").count(), 2);
  await click(".task-tools .ghost");
  await q(".task-hint").first().waitFor({ state: "hidden" });
  assert.equal(await q(".trial-sample.measured").count(), 0);
  await compare(2);
  const measurements = await q(".trial-sample strong").allTextContents();
  await set((await current()).rel.s, 2.3);
  await reachGoal();
  const evidence = await q("#feedback").textContent();
  const record = await q(".trial-evidence").textContent();
  assert(record.includes(guess));
  assert.equal(await q(".trial-evidence tbody th[scope=row]").count(), 5);
  assert.deepEqual((await q(".trial-evidence tbody td:last-child").allTextContents()).slice(1, 3), measurements);
  await layout("duo-evidence");
  await click(".chart-open");
  const comparison = q(".evidence-plot");
  assert(await comparison.isVisible());
  assert.equal(await comparison.locator("svg circle").count(), 6, "five actual points plus the A marker");
  const initial = await q(".plot-result").innerText();
  assert(initial.startsWith("① → ②"));
  await q(".plot-pair select").first().selectOption("2");
  const changed = await q(".plot-result").innerText();
  assert.notEqual(initial, changed);
  await q(".plot-pair select").last().selectOption("2");
  assert(!(await q(".plot-result").innerText()).includes("① → ②"),"same row is not a comparison");
  await q(".plot-pair select").last().selectOption("4");
  assert.equal(await q(".plot-result").innerText(), changed);
  await q(".plot-pair select").last().press("Enter");
  assert.equal(await page.evaluate(() => DuoDebug.phase), "result");
  await q(".plot-pair select").last().press("Escape");
  await layout("duo-plot");
  await click(".chart-open");
  await q(".trial-evidence summary").press("Enter");
  assert.equal(await q(".trial-evidence[open]").count(), 0, "展開與收合不能跳題");
  await page.reload(); await phase("result");
  assert.equal(await q("#feedback").textContent(), evidence);
  assert.equal(await q(".trial-evidence").textContent(), record);
  await click(".chart-open");
  assert.equal(await q(".plot-result").innerText(), initial);
  await click(".chart-open");
  // 照原來的流程完成後續題目，不另添闖關門檻或獎勵。
  await click("#btn-check");
  for (let i = 0; i < 8 && await page.evaluate(() => DuoDebug.phase !== "done"); i++) {
    const item = await current();
    assert(!["predict", "lab"].includes(item.kind));
    if (item.numeric) await q(".num-input").fill(String(item.answer));
    else await q(".choice").nth(item.correct).click();
    await click("#btn-check"); await phase("result"); await click("#btn-check");
  }
  await phase("done");
  assert.deepEqual(await page.evaluate(() => [DuoDebug.state.done.pendulum.stars, DuoDebug.state.xp, DuoDebug.state.mistakes.length]), [3, 25, 0]);
  assert(await page.evaluate(() => document.querySelector(".result-take").textContent.includes(PhysicsLab.teacherSummaries.pendulum)));
  assert.equal(await q(".result .trial-evidence:not([open])").textContent(), record);
  console.log("✓ 手機預測、探索、控制變因、重設、自己達標、續玩、計分與歸納");

  await go("relative-motion");
  const inverse = await current();
  assert.equal(inverse.rel.direction, "down");
  await click(".task-help"); await click(".task-help");
  const hint = () => q(".task-hint").last().textContent();
  const before = await hint();
  await set(inverse.rel.s, 8);
  const after = await hint();
  assert.notEqual(before, after);
  assert(after.includes("4") && after.includes("8") && !after.includes(String(inverse.targetX)), "提示只用已量過的區間");
  assert.equal(await q(".task-meter").getAttribute("aria-valuetext"), await q(".trial-distance").innerText());
  await click(".task-help");
  assert(await q("#btn-skip").isVisible());
  assert(!(await hint()).includes(String(inverse.targetX)), "最後一層提示也不直接給達標刻度");
  await click(".task-tools .ghost");
  assert(!await q("#btn-skip").isVisible());
  assert(!await q(".task-help").isDisabled());
  await reachGoal();
  assert.equal(await q(".trial-evidence tbody tr").count(), 2, "清除前的讀數不得混入本次結果");
  await click("#btn-check"); await phase("answer");
  const wrong = await current();
  await q(".choice").nth((wrong.correct + 1) % wrong.options.length).click();
  await click("#btn-check"); await phase("result");
  assert.equal(await q(".choice.right").count(), 0);
  const tip = await q("#feedback p").textContent();
  await page.reload(); await phase("result");
  assert.equal(await q("#feedback p").textContent(), tip);
  await click(".feedback-hint");
  assert.notEqual(await q("#feedback p").textContent(), tip);
  await layout("duo-hint");
  await click(".feedback-hint");
  assert((await q("#feedback h4").textContent()).includes(wrong.options[wrong.correct]));
  assert.equal(await page.evaluate(() => DuoDebug.state.mistakes.length), 1);
  console.log("✓ 反向調整、縮小區間、重設提示、清空讀數、錯題漸進提示與自主揭答");

  await page.setViewportSize({ width: 1280, height: 720 });
  await go("beats"); await compare(3); await layout("duo-turn"); await reachGoal();
  assert.equal(await q(".trial-evidence tbody tr").count(), 5);
  await go("plane-mirror"); await compare(2); await reachGoal();
  await go("incline-friction-coefficient");
  assert.equal(await q(".trial-sample").count(), 0);
  assert(await q("#btn-check").isDisabled());
  await set(0, 1.2); await click("#btn-check"); await phase("result");
  const constant = await q(".trial-evidence tbody td:last-child").allTextContents();
  assert.equal(constant.length, 2); assert.equal(constant[0], constant[1]);
  console.log("✓ 非單調關係、平面鏡上下緣連動、不變量");

  await go("em-spectrum");
  const frame = page.frameLocator("#lab-frame");
  const sample = text => frame.locator(".sim-preset").filter({hasText:text}).click();
  const readings = async n => {
    await page.waitForFunction(n => {
      const data = document.querySelectorAll(".trial-observations td");
      return data.length === 3 && Array.from(data).filter(cell => cell.textContent !== "—").length === n;
    }, n);
    return q(".trial-observations td").allTextContents();
  };
  await readings(0);
  await sample("0.05 nm"); await readings(1);
  assert(await q("#btn-check").isDisabled(), "只量 X 光不能代替三組資料");
  await click(".task-tools .ghost"); await readings(0);
  await sample("100 MHz"); await readings(1);
  await click(".trial-actions button");
  await sample("550 nm"); await readings(2);
  assert(await q("#btn-check").isDisabled());
  await sample("0.05 nm");
  const measured = await readings(3);
  assert.deepEqual(measured,["4.11×10⁻⁷","2.26","24738.06"]);
  await layout("duo-spectrum");
  await frame.locator(".sim-transport-reset").click();
  await readings(0);
  assert(await q("#btn-check").isDisabled(), "從實驗台重設也要清除已達成的觀察");
  await sample("550 nm"); await sample("100 MHz"); await sample("0.05 nm");
  assert.deepEqual(await readings(3), measured);
  await click("#btn-check"); await phase("result");
  assert((await q("#feedback").textContent()).includes("→"));
  assert.deepEqual(await q(".trial-evidence tbody td").allTextContents(), measured);
  await page.reload(); await phase("result");
  assert.deepEqual(await q(".trial-evidence tbody td").allTextContents(), measured);
  await page.setViewportSize({ width: 320, height: 680 });
  await go("reflection-boundary");
  assert.equal(await q(".trial-sample").count(), 0);
  await layout("duo-boundary");
  const boundary = await current();
  assert.deepEqual([...new Set(boundary.rel.xs)], [0,1]);
  assert.equal(boundary.targetX, 1);
  await frame.locator(".duo-aim .duo-nudge").last().click();
  await phase("result");
  assert.deepEqual(await q(".trial-evidence tbody td:last-child").allTextContents(), ["180°","0°"]);
  await layout("duo-narrow-evidence");
  assert.deepEqual(errors, []);
  console.log("✓ 情境實驗記下讀數、比較、繩端切換與小螢幕寬度");
  await ctx.close();
}
(async () => {
  const browser = await ({ chromium, firefox, webkit }[engine]).launch();
  try { await test(browser); console.log("PASS", engine, base.href); } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
