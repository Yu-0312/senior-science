/* 在 shell-check.js 執行。也能指定已啟動的完整站台作重驗：
 * node tools/teacher-check.js http://127.0.0.1:8080/ */
"use strict";
async function verify(open, ok) {
  const store = "pl-teacher-lesson-v1";
  const p = await open("/index.html#prepare", {
    init: () => {
      if (!location.protocol.startsWith("http")) return;
      localStorage.setItem("pl-view3d", "2d");
      if (!localStorage.getItem("pl-last-viewed")) localStorage.setItem("pl-last-viewed", JSON.stringify("freefall"));
      Object.defineProperty(navigator, "clipboard", { value: { writeText: text => { window.copied = text; } } });
    }
  });
  const wait = async (id, n) => p.waitForFunction(([id, n]) => {
    const root = document.querySelector("#sim-root");
    return root?.dataset.simId === id && root?._teacherMoments?.index === n - 1;
  }, [id, n]);
  const first = ".lesson-add[data-key='#projectile?teach=3']";
  const queue = () => p.evaluate(k => JSON.parse(localStorage.getItem(k)), store);
  await p.waitForSelector(first);
  ok(await p.locator(".lesson-guide").getAttribute("href") === "lessons.html", "能從備課清單找到 12 單元示範課");
  ok(await p.locator(".lesson-sample").count() >= 3, "可直接從範例開始備課");
  await p.fill(".lesson-filters input", "−500 V");
  ok((await p.locator(".lesson-jump").first().textContent()) === "-500 V", "課本的數學負號可找到負電壓");
  await p.fill(".lesson-filters input", "最高點");
  ok((await p.locator(".lesson-jump").first().textContent()) === "最高點", "搜尋節點時，名稱精確命中排在講解之前");
  await p.fill(".lesson-filters input", "拋體運動 最高點");
  ok((await p.locator(".lesson-jump").first().textContent()) === "最高點", "同時搜尋實驗與節點仍能精準跳選");
  await p.click(first);
  await p.fill(".lesson-filters input", "單擺");
  await p.click(".lesson-add[data-key='#pendulum?teach=2']");
  await p.locator(".lesson-entry").last().locator(".lesson-shift").first().click();
  const list = await queue();
  ok(list.join() === "#pendulum?teach=2,#projectile?teach=3", "排序後儲存的是節點與實驗，不只存名稱");
  await p.reload(); await p.waitForSelector(".lesson-entry");
  ok((await p.locator(".lesson-entry").first().innerText()).includes("單擺"), "重開後清單仍在");
  await p.click(".lesson-actions .lesson-btn:not(.primary)");
  await p.waitForFunction(() => !!window.copied);
  const share = await p.evaluate(() => window.copied);
  await p.click(".lesson-btn.primary"); await wait("pendulum", 2);
  await p.keyboard.press("PageDown"); await wait("projectile", 3);
  ok(await p.locator(".lesson-tools .lesson-plan").textContent() === "2 / 2", "Page Down 跨實驗，停在拋體最高點");
  await p.reload(); await wait("projectile", 3);
  await p.waitForSelector(".lesson-go");
  ok(await p.locator(".lesson-tools .lesson-plan").textContent() === "2 / 2", "重新整理後保留清單位置");
  await p.keyboard.press("PageUp"); await wait("pendulum", 2);
  ok(await p.locator(".moments-note").isVisible(), "Page Up 回到上一個講解節點");
  await p.keyboard.press("p"); await p.waitForSelector(".lesson-entry");
  await p.locator(".lesson-entry .remove").first().click();
  const short = await queue();
  await p.goto(share); await p.waitForSelector(".lesson-entry:nth-child(2)");
  ok(short.length === 1 && (await queue()).join() === short.join(), "檢視分享清單不會覆蓋自己的備課內容");
  await p.click(".lesson-btn.primary"); await wait("pendulum", 2);
  await p.reload(); await wait("pendulum", 2); await p.waitForSelector(".lesson-go");
  await p.keyboard.press("p"); await p.waitForSelector(".lesson-entry[aria-current]");
  ok(await p.locator(".lesson-warning").isVisible() && (await queue()).length === 1, "分享清單演示重整後仍記得頁碼並保留個人清單");
  await p.locator(".lesson-current").last().click();
  ok((await p.locator(".lesson-entry").count()) === 1, "一鍵回到本機清單");
  await p.keyboard.press("Escape");
  await p.waitForSelector("dialog.lesson", { state: "hidden" });
  ok(await p.evaluate(() => document.body.classList.contains("stage-only")), "關閉備課視窗仍留在教師演示");
  await p.goto(share.split("#")[0] + "#projectile?s=0~32_1~30&teach=3"); await wait("projectile", 3);
  await p.click(".lesson-tools .lesson-plan"); await p.waitForSelector(".lesson-current");
  await p.click(".lesson-current");
  ok((await queue()).at(-1) === "#projectile?s=0~32_1~30&teach=3", "能把老師改過的角度和初速一起存進清單");
  await p.setViewportSize({ width: 360, height: 780 });
  await p.locator(".lesson-tabs button").last().click();
  await p.locator(".lesson-entry .lesson-skip").last().click(); await wait("projectile", 3);
  ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth &&
    document.querySelector(".sim-transport").innerText.includes("1.63 s")), "手機也能從清單切到自訂的最高點");
  await p.goto(share.split("#")[0] + "#prepare?list=" + encodeURIComponent(JSON.stringify(["#constructor?teach=1"])));
  await p.waitForSelector(".lesson-notice:not(:empty)");
  ok((await queue()).length === 2 && !p.errors.length, "無效分享不破壞本機清單，整段沒有例外", p.errors.join(" | "));
  await p.setViewportSize({ width: 667, height: 375 });
  await p.goto(share.split("#")[0] + "#lens-displacement?s=0~320_1~45_2~0.25&teach=3");
  await wait("lens-displacement", 3);
  await p.keyboard.press("p"); await p.locator(".lesson-tabs button").last().click();
  await p.click(".lesson-current");
  ok((await p.locator(".lesson-entry strong").last().innerText()).includes("320 cm"), "自訂參數的舊簡報會保留原來的比較標籤");
  await p.evaluate(key => {
    const set = Storage.prototype.setItem;
    Storage.prototype.setItem = function (k, v) {
      if (k === key) throw new DOMException("Full", "QuotaExceededError");
      return set.call(this, k, v);
    };
  }, store);
  await p.click(".lesson-current");
  await p.locator(".lesson-tabs button").first().click();
  ok(await p.locator(".lesson-warning").isVisible(), "手機橫放或切換分頁後仍看得到儲存空間不足的提醒");
  ok(await p.evaluate(() => JSON.parse(localStorage.getItem("pl-last-viewed")) === "freefall" &&
    !JSON.parse(localStorage.getItem("pl-progress") || "[]").length), "演示不會覆蓋學生的自學進度與上次位置");
  ok(!p.errors.length, "演示與備課沒有頁面例外", p.errors.join(" | "));
  await p.evaluate(() => {
    localStorage.setItem("pl-scope", JSON.stringify("gsat"));
    localStorage.setItem("pl-hw", JSON.stringify({ ids: ["freefall", "pendulum"] }));
  });
  await p.goto(share.split("#")[0] + "#freefall?teach=1");
  await p.reload(); await wait("freefall", 1);
  await p.click("#stage-next");
  await p.waitForSelector('#sim-root[data-sim-id="inertia"] .lesson-tools');
  ok(await p.evaluate(() => location.hash === "#inertia" && window.PhysicsLabCurriculum.scopeOf("inertia").fits("gsat")),
    "教師下一個實驗沿用學測範圍，不跳到範圍外的拋體或學生作業的單擺");
  await p.context().close();
}
module.exports = verify;
if (require.main === module) {
  (async () => {
    const browser = await require("playwright").chromium.launch();
    try {
      const open = async (path, opts) => {
        const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, serviceWorkers: "block" });
        page.errors = [];
        page.on("pageerror", e => page.errors.push(e.message));
        page.setDefaultTimeout(30000);
        await page.addInitScript(opts.init);
        await page.goto(new URL(path.slice(1), process.argv[2]).href, { waitUntil: "domcontentloaded" });
        return page;
      };
      await verify(open, (pass, name, detail) => {
        require("node:assert").ok(pass, name + (detail || ""));
        console.log("✓ " + name);
      });
    } finally { await browser.close(); }
  })().catch(e => { console.error(e); process.exitCode = 1; });
}
