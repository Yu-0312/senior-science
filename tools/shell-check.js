/*
 * shell-check.js — 應用外殼的瀏覽器實測（路由、存檔、搜尋、離線、鍵盤）
 *
 * 用法（專案根目錄，需要 Playwright）：
 *   node tools/shell-check.js
 *   node tools/shell-check.js --2d    在沒有硬體加速的機器上使用平面圖，立體器材另跑 scene3d-check.js
 *
 * 由來：tools/tests/ 的二十幾支測試都在 Node 的 DOM 替身裡跑，守的是模擬引擎與每個實驗；
 * 應用外殼（js/app.js、duo/duo.js、sw.js）一行都沒被執行過。2026-11 的 code review 找到的問題
 * 全部落在這一塊，而且每一個都要真的瀏覽器才重現得出來：
 *
 *   · 網址 #%E0%A4%A、#constructor 讓整站停在空白頁
 *   · localStorage 裡一筆形狀不對的資料（或匯入一份壞掉的存檔）讓網站永遠開不起來
 *   · 實驗檔載入失敗一次，重新整理前就再也開不了，畫面還寫「尚在開發中」
 *   · 在實驗頁搜尋後清空搜尋框，畫面卡在舊的結果上
 *   · 「重設進度」只清掉一部分；已有計劃時改不了計劃天數
 *   · 課程目錄不能用鍵盤操作
 *   · 離線時沒存過的頁面變成一頁沒有樣式的首頁
 *
 * 2026-11 第二輪再加三項：
 *   · 每開一個實驗就多留一組監聽器、觀察器與輪詢，站開得越久、拉滑桿越卡
 *   · 實驗頁的 Ctrl／⌘+R 被攔下來當成「重設實驗」，沒辦法重新整理
 *   · 自訂實驗室放著不動也每秒重畫 60 次
 *
 * 2026-12 再加：分享連結、教師版的導覽按鍵、首頁與搜尋裡的「立體」、考試範圍、老師派作業、別種寫法的搜尋、看不到的圖表不畫、自己寫的第一個問題、用手指捲頁不會動到實驗、存起來的實驗換語言和換版都還在。
 *
 * 每一項都留在這裡。和 stage-fit-check.js 一樣不在 run-all 之列（CI 沒有瀏覽器），發佈前手動跑。
 */
"use strict";
const http = require("http");
const fs = require("fs");
const path = require("path");
let chromium;
try { ({ chromium } = require("playwright")); } catch (e) {
  console.error("需要 Playwright：npm i -D playwright（或全域安裝）");
  process.exit(2);
}

const ROOT = path.resolve(__dirname, "..");
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".webp": "image/webp" };
const BUILD = /BUILD\s*=\s*"([^"]+)"/.exec(fs.readFileSync(path.join(ROOT, "sw.js"), "utf8"))[1];
let broken = null;      // 符合的網址回 500，模擬下載到一半斷線
let release = null;     // 設成別的版本號，等於「網站剛剛更新了」
const server = http.createServer((req, res) => {
  let rel = decodeURIComponent(req.url.split("?")[0]);
  if (rel.endsWith("/")) rel += "index.html";
  const file = path.normalize(path.join(ROOT, rel));
  if (!(file + path.sep).startsWith(ROOT + path.sep) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end(); return; }
  if (broken && broken.test(rel)) { res.writeHead(500); res.end(); return; }
  if (release && /\.(html|js|json)$/.test(file)) {
    res.writeHead(200, { "Content-Type": TYPES[path.extname(file)], "Cache-Control": "no-cache" });
    res.end(fs.readFileSync(file, "utf8").split(BUILD).join(release)); return;
  }
  res.writeHead(200, { "Content-Type": TYPES[path.extname(file)] || "application/octet-stream" });
  fs.createReadStream(file).pipe(res);
});

let pass = 0, fail = 0;
const ok = (cond, name, detail) => {
  cond ? pass += 1 : fail += 1;
  console.log((cond ? "  ✓ " : "  ✗ ") + name + (detail ? "  " + detail : ""));
};
const section = t => console.log("\n=== " + t + " ===");

(async () => {
  await new Promise(r => server.listen(0, "127.0.0.1", r));
  const base = "http://127.0.0.1:" + server.address().port;
  const browser = await chromium.launch();

  async function open(url, opts) {
    opts = opts || {};
    const ctx = await browser.newContext({ viewport: opts.viewport || { width: 1366, height: 768 }, serviceWorkers: opts.sw ? "allow" : "block" });
    if (process.argv.includes("--2d")) await ctx.addInitScript(() => {
      if (location.protocol === "http:" && !localStorage.getItem("pl-view3d")) localStorage.setItem("pl-view3d", "2d");
    });
    if (opts.init) await ctx.addInitScript(opts.init);
    const page = await ctx.newPage();
    page.errors = [];
    page.on("pageerror", e => page.errors.push(e.message));
    // 外部資源（Google Fonts）不影響這裡要驗的事，擋掉讓測試不依賴網路
    await page.route(/^https?:\/\/(?!127\.0\.0\.1)/, r => r.abort());
    if (opts.route) await opts.route(page);
    await page.goto(base + url);
    await page.waitForTimeout(opts.wait || 900);
    return page;
  }
  const view = page => page.evaluate(() => ({
    view: (document.querySelector(".app") || {}).dataset ? document.querySelector(".app").dataset.view : "",
    home: getComputedStyle(document.querySelector("#home-view")).display !== "none",
    exp: getComputedStyle(document.querySelector("#exp-view")).display !== "none",
    tabs: document.querySelectorAll("#catalog-modules .catalog-tab").length,
    canvas: !!document.querySelector("#sim-root canvas"),
    simText: (document.querySelector("#sim-root") || {}).textContent || ""
  }));

  /* ------------------------------------------------------------------ */
  section("引擎、外掛和步驟失敗後原頁重試");
  const paused2D = "window.PhysicsLabNoAutoplay=true; localStorage.setItem('pl-view3d','2d');";
  for (const file of ["js/sim-core.js", "js/sim-bench.js", "js/sim-insight.js", "css/bench.css"]) {
    const block = "**/" + file + "*";
    const p = await open("/index.html#terminal-velocity", { init: paused2D, route: p => p.route(block, r => r.abort()) });
    const optional = /insight|css$/.test(file), retry = (optional ? ".step-fallback" : ".sim-problem") + " button";
    await p.waitForSelector(retry);
    const v = await view(p);
    ok(v.canvas === optional, file + (optional ? " 失敗仍能操作實驗" : " 失敗會顯示重試鈕"));
    await p.unroute(block);
    await p.click(retry);
    await p.waitForSelector("#sim-root .path-step");
    const back = await p.evaluate(() => !!(window.PhysicsLab.bench && document.querySelector("#sim-root canvas")) &&
      !JSON.parse(localStorage.getItem("pl-progress") || "[]").includes("terminal-velocity"));
    ok(back && !p.errors.length, file + " 重試可恢復量測台與步驟，按重試不算做過", p.errors.join(" | "));
    await p.context().close();
  }
  {
    const block = "**/js/questions/shm.js*";
    const p = await open("/index.html#pendulum?step=use", { init: paused2D, route: p => p.route(block, r => r.abort()) });
    await p.waitForSelector('#practice-list[data-state="partial"]', { state: "attached" });
    await p.waitForSelector(".path-card .path-acts button");
    const partial = await p.evaluate(() => {
      for (let i = 0; i < 10; i++) {
        const next = Array.from(document.querySelectorAll(".path-card .path-acts button")).find(b => /跳過|做完了|下一題/.test(b.textContent));
        if (!next) break;
        next.click();
      }
      return !JSON.parse(localStorage.getItem("pl-path")).pendulum.d.includes("use") &&
        document.querySelector(".path-card").innerText.includes("題目還沒下載好");
    });
    ok(partial, "只收到部分題庫時，走到底也不能誤判練習已完成");
    await p.unroute(block);
    await p.click(".path-card .path-acts .path-go");
    await p.waitForSelector('#practice-list[data-state="ready"]', { state: "attached" });
    ok((await p.locator(".practice-item").count()) === 4 && !p.errors.length, "原頁重試後載入完整四題", p.errors.join(" | "));
    await p.locator(".skip-link").focus();
    await p.keyboard.press("Enter");
    ok(await p.evaluate(() => location.hash.startsWith("#pendulum?step=use") && document.activeElement.id === "main-content"), "跳到主要內容保留實驗和步驟");
    await p.context().close();
  }
  /* ------------------------------------------------------------------ */
  section("壞掉的網址");
  for (const hash of ["#%E0%A4%A", "#%", "#constructor", "#__proto__", "#toString", "#no-such-experiment"]) {
    const p = await open("/index.html" + hash);
    const v = await view(p);
    ok(!p.errors.length && v.home && v.tabs === 12, "index.html" + hash + " 回到首頁，沒有例外", p.errors.join(" | "));
    await p.context().close();
  }
  for (const hash of ["#%E0%A4%A", "#constructor"]) {
    const p = await open("/duo/" + hash);
    const units = await p.evaluate(() => document.querySelectorAll(".unit").length);
    ok(!p.errors.length && units === 12, "duo/" + hash + " 照常畫出地圖", p.errors.join(" | "));
    await p.context().close();
  }

  /* ------------------------------------------------------------------ */
  section("壞掉的 localStorage");
  {
    const p = await open("/index.html", { init: () => {
      localStorage.setItem("pl-last-viewed", JSON.stringify("pendulum"));
      localStorage.setItem("pl-path", JSON.stringify({ pendulum: { d: 1 } }));
    } });
    ok(!p.errors.length && (await view(p)).tabs === 12, "上次看的實驗步驟損毀時首頁仍能開啟", p.errors.join(" | "));
    await p.context().close();
  }
  const badStores = [
    ["pl-progress", "5"], ["pl-progress", "{\"a\":1}"], ["pl-practice-done", "7"], ["pl-practice-answers", "[1]"],
    ["pl-study-plan", "{\"days\":3}"], ["pl-study-plan", "\"x\""], ["pl-last-viewed", "42"], ["pl-theme", "{oops"]
  ];
  for (const [key, value] of badStores) {
    const p = await open("/index.html#pendulum", { init: `localStorage.setItem(${JSON.stringify(key)}, ${JSON.stringify(value)})`, wait: 1500 });
    const v = await view(p);
    ok(!p.errors.length && v.exp && v.canvas, key + " = " + value + " 時實驗照常打開", p.errors.join(" | "));
    await p.context().close();
  }
  {
    const p = await open("/duo/", { init: `localStorage.setItem("duo2-state", '{"streak":null,"mistakes":3,"done":{"x":true},"xp":"many"}')` });
    const units = await p.evaluate(() => document.querySelectorAll(".unit").length);
    ok(!p.errors.length && units === 12, "關卡版的進度存檔壞掉時照常畫出地圖", p.errors.join(" | "));
    await p.context().close();
  }

  /* ------------------------------------------------------------------ */
  section("匯入存檔");
  {
    const p = await open("/index.html");
    const save = { app: "senior-science", version: 1, data: { "pl-progress": "5", "pl-study-plan": "{\"days\":3}", "pl-practice-done": "[\"pendulum-q0\"]", "pl-theme": "\"dark\"", "evil": "1" } };
    await p.setInputFiles("#import-save-file", { name: "save.json", mimeType: "application/json", buffer: Buffer.from(JSON.stringify(save)) });
    await p.waitForTimeout(400);
    const after = await p.evaluate(() => ({
      progress: localStorage.getItem("pl-progress"), plan: localStorage.getItem("pl-study-plan"),
      done: localStorage.getItem("pl-practice-done"), evil: localStorage.getItem("evil"),
      theme: document.documentElement.getAttribute("data-theme"), status: document.querySelector("#save-status").textContent
    }));
    ok(after.progress === null && after.plan === null && after.evil === null, "形狀不對的那幾筆沒有寫進去", JSON.stringify(after));
    ok(after.done === "[\"pendulum-q0\"]" && after.theme === "dark", "其餘正常的資料照常匯入", after.status);
    await p.evaluate(() => {
      localStorage.setItem("pl-progress", JSON.stringify(["pendulum"]));
      localStorage.setItem("pl-lab-v1", JSON.stringify({ name: "我的實驗" }));
    });
    save.data["pl-theme"] = JSON.stringify("light");
    await p.setInputFiles("#import-save-file", { name: "partial.json", mimeType: "application/json", buffer: Buffer.from(JSON.stringify(save)) });
    await p.waitForSelector('html[data-theme="light"]');
    ok(await p.evaluate(() => JSON.parse(localStorage["pl-progress"])[0] === "pendulum" &&
      JSON.parse(localStorage["pl-lab-v1"]).name === "我的實驗"), "不完整的存檔不會覆蓋有效進度或清除未包含的自訂實驗");
    await p.reload(); await p.waitForTimeout(700);
    const v = await view(p);
    ok(!p.errors.length && v.home && v.tabs === 12, "匯入後重新整理，網站照常啟動", p.errors.join(" | "));
    await p.context().close();
  }
  {
    const p = await open("/index.html");
    await p.evaluate(() => {
      localStorage.setItem("pl-progress", JSON.stringify(["pendulum"]));
      const set = Storage.prototype.setItem;
      Storage.prototype.setItem = function (key, value) {
        if (key === "pl-reflection-gas") throw new DOMException("full", "QuotaExceededError");
        return set.call(this, key, value);
      };
    });
    const save = { app: "senior-science", version: 1, data: {
      "pl-progress": '["gas"]', "pl-reflection-ohms": '"成功寫入的第一筆"', "pl-reflection-gas": '"這一筆空間不夠"'
    } };
    await p.setInputFiles("#import-save-file", { name: "quota.json", mimeType: "application/json", buffer: Buffer.from(JSON.stringify(save)) });
    await p.waitForFunction(() => document.querySelector("#save-status").textContent.includes("寫入失敗"));
    ok(await p.evaluate(() => localStorage.getItem("pl-progress") === '["pendulum"]' &&
      !localStorage.getItem("pl-reflection-ohms") && !localStorage.getItem("pl-reflection-gas")),
      "匯入到一半超出配額，原進度復原、這次新增的項目撤回");
    await p.context().close();
  }

  /* ------------------------------------------------------------------ */
  section("實驗檔載入失敗");
  {
    let block = true;
    const p = await open("/index.html#pendulum", { wait: 1500, route: page => page.route("**/js/experiments/shm.js*", r => (block ? r.abort() : r.continue())) });
    let v = await view(p);
    ok(!v.canvas && !/尚在開發中|製作中/.test(v.simText) && !!(await p.$("#sim-root .sim-problem button")), "載不到時說明原因並給「重試」，不說成還沒做", v.simText.slice(0, 40));
    block = false;
    await p.click("#sim-root .sim-problem button"); await p.waitForTimeout(1500);
    v = await view(p);
    ok(v.canvas, "網路恢復後按重試就能打開（失敗的載入沒有被記住）");
    await p.context().close();
  }
  {
    const p = await open("/index.html", { route: page => page.route("**/js/experiments/shm.js*", async r => { await new Promise(s => setTimeout(s, 1200)); r.continue(); }) });
    await p.evaluate(() => { location.hash = "#pendulum"; }); await p.waitForTimeout(250);
    await p.evaluate(() => { location.hash = "#home"; }); await p.waitForTimeout(2200);
    const v = await view(p);
    ok(v.home && !v.canvas, "還在載入時回首頁，模擬不會偷偷建在看不見的實驗頁裡");
    await p.context().close();
  }

  /* ------------------------------------------------------------------ */
  section("搜尋面板");
  {
    const p = await open("/index.html#pendulum", { wait: 1500 });
    await p.keyboard.press("/"); await p.waitForTimeout(150);
    ok(await p.evaluate(() => !document.querySelector("#palette").hidden && document.activeElement.id === "search-input"), "按 / 打開面板，焦點在輸入框");
    await p.keyboard.type("透鏡"); await p.waitForTimeout(150);
    const hits = await p.evaluate(() => Array.from(document.querySelectorAll("#palette-list .palette-title")).map(n => n.textContent));
    ok(hits.length >= 3 && hits[0].indexOf("透鏡") >= 0, "標題命中的排在最前面", hits.slice(0, 3).join("、"));
    await p.fill("#search-input", ""); await p.waitForTimeout(100);
    await p.keyboard.press("Escape"); await p.waitForTimeout(150);
    let v = await view(p);
    ok(v.exp && v.canvas && await p.evaluate(() => document.querySelector("#palette").hidden), "清空再關掉，回到原本的實驗（以前會卡在舊的搜尋結果）");
    await p.keyboard.press("/"); await p.keyboard.type("F = ma"); await p.waitForTimeout(150);
    ok(await p.evaluate(() => document.querySelectorAll("#palette-list .palette-item").length > 0), "公式裡的符號也找得到（F = ma）");
    const first = async q => { await p.fill("#search-input", q); await p.waitForTimeout(150); return p.evaluate(() => ({ top: (document.querySelector("#palette-list .palette-title") || {}).textContent || "", mark: (document.querySelector("#palette-list mark") || {}).textContent || "", tip: (document.querySelector("#palette-list .palette-tip") || {}).textContent || "" })); };
    const dop = await first("多普勒"), mc2 = await first("e=mc2"), proj = await first("平拋");
    ok(/都卜勒/.test(dop.top) && dop.mark === "都卜勒" && dop.tip === "顯示「都卜勒」的結果", "多普勒找得到都卜勒效應，也說了這裡用哪一個寫法", JSON.stringify(dop));
    ok(/質能/.test(mc2.top) && /拋體/.test(proj.top), "e=mc2、平拋找得到", mc2.top + "、" + proj.top);
    await p.fill("#search-input", "<img src=x onerror=alert(1)>"); await p.waitForTimeout(150);
    ok(await p.evaluate(() => !document.querySelector("#palette-list img") && /找不到/.test(document.querySelector("#palette-list").textContent)), "查詢字串當成文字，不會變成 HTML");
    await p.fill("#search-input", "自由落體"); await p.waitForTimeout(150);
    await p.keyboard.press("Enter"); await p.waitForTimeout(1200);
    ok(await p.evaluate(() => location.hash === "#freefall" && document.querySelector("#palette").hidden), "Enter 開啟選到的實驗並關掉面板");
    await p.context().close();
  }

  /* ------------------------------------------------------------------ */
  section("重設進度與學習計劃");
  {
    const seed = () => {
      if (sessionStorage.getItem("seeded")) return;
      sessionStorage.setItem("seeded", "1");
      const set = (k, v) => localStorage.setItem(k, JSON.stringify(v));
      set("pl-progress", ["pendulum"]); set("pl-practice-done", ["pendulum-q0"]); set("pl-practice-answers", { "pendulum-q0": 1 });
      set("pl-checkpoint-shm", { score: 1, total: 3 }); set("pl-reflection-pendulum", "hi"); set("pl-record-pendulum", []);
      set("pl-record-pendulum:ja", []); set("pl-numeric-pendulum", 2);
      localStorage.setItem("pl-view3d", "2d");
      set("pl-path", { pendulum: { s: "why", d: ["guess"] } }); set("pl-guess-pendulum", "up"); set("pl-review", { "pendulum-q0": { d: "2026-01-01", n: 0 } });
      set("pl-theme", "dark"); localStorage.setItem("pl-lab-v1", "{\"v\":1,\"seq\":1,\"items\":[],\"wires\":[]}");
    };
    const p = await open("/index.html", { init: seed });
    let dialogs = 0; p.on("dialog", d => { dialogs += 1; d.dismiss(); });
    // 計劃、備份、離線收成三列（2026-12），要用再打開
    ok(await p.evaluate(() => document.querySelectorAll(".study-fold").length === 3 && !document.querySelector("#btn-reset").checkVisibility()), "重設進度平常收著，不和每天要按的按鈕擺在一起");
    for (const f of await p.$$(".study-fold > summary")) await f.click();
    await p.click("#btn-reset"); await p.waitForTimeout(200);
    ok(dialogs === 0 && await p.evaluate(() => !document.querySelector("#confirm").hidden && document.activeElement.id === "confirm-cancel"), "用頁面內的確認框（不是瀏覽器的 confirm），預設焦點在「取消」");
    await p.keyboard.press("Escape"); await p.waitForTimeout(150);
    ok(await p.evaluate(() => document.querySelector("#confirm").hidden && localStorage.getItem("pl-progress") === "[\"pendulum\"]"), "Esc 取消，進度還在");
    await p.click("#btn-reset"); await p.click("#confirm-ok"); await p.waitForTimeout(200);
    const left = await p.evaluate(() => Object.keys(localStorage).filter(k => k.indexOf("pl-") === 0).sort());
    const learning = left.filter(k => !/^pl-(theme|lab-v1|sidebar|sidebar-collapsed|layout|demo-mode|offline-cached|view3d)$/.test(k));
    ok(learning.length === 0, "學習進度全部清掉（練習題、檢核、結論、記錄表都算）", "還留著：" + learning.join(", "));
    ok(left.includes("pl-theme") && left.includes("pl-lab-v1") && await p.evaluate(() => localStorage.getItem("pl-view3d") === "2d"),
      "保留主題、平面或立體偏好及自訂實驗室的作品");

    await p.click("#btn-create-plan"); await p.waitForTimeout(150);
    await p.selectOption("#plan-days", "7"); await p.waitForTimeout(100);
    ok(await p.evaluate(() => document.querySelector("#plan-days").value === "7"), "已有 30 天計劃時仍可改選 7 天（以前會彈回 30）");
    await p.context().close();
  }

  /* ------------------------------------------------------------------ */
  section("學習進度只算真的操作");
  {
    // 拋體運動建置時會由程式補發 input 事件；以前這樣就被記成「做過」
    const p = await open("/index.html#projectile", { wait: 1800 });
    ok(await p.evaluate(() => (localStorage.getItem("pl-progress") || "[]") === "[]"), "只是打開實驗（沒有任何操作）不算做過", await p.evaluate(() => localStorage.getItem("pl-progress")));
    await p.click("#sim-root .sim-visual-panel canvas", { position: { x: 30, y: 30 } }); await p.waitForTimeout(200);
    ok(await p.evaluate(() => (localStorage.getItem("pl-progress") || "").indexOf("projectile") >= 0), "真的動手點了實驗台才算");
    await p.context().close();
  }

  /* ------------------------------------------------------------------ */
  section("教師備課清單");
  await require("./teacher-check.js")(open, ok);

  section("教師演示關鍵節點");
  {
    const p = await open("/index.html#projectile?teach=3");
    const now = () => p.evaluate(() => {
      const q = s => document.querySelector(s);
      return {
        hash: location.hash, visible: !!q(".moments")?.checkVisibility(),
        active: q('.moment-jump[aria-pressed="true"]')?.textContent || "",
        note: q(".moments-note")?.innerText || "", time: q(".sim-transport")?.innerText,
        guide: !!PhysicsLab.tour?.open
      };
    });
    let a = await now();
    ok(a.visible && a.active.includes("最高點") && a.note.includes("鉛直速度為零") && a.time.includes("1.73 s"),
      "從簡報連結直接停在最高點，講解與時間同步", a.active);
    await p.locator(".moment-jump").last().click();
    await p.keyboard.press("ArrowLeft"); a = await now();
    ok(a.active.includes("下降中") && a.hash === "#projectile?teach=4", "用方向鍵倒回前一格，網址可直接重開");
    await p.keyboard.press("Home"); await p.keyboard.press("ArrowRight"); a = await now();
    ok(a.hash === "#projectile?teach=2" && a.active.includes("上升中"), "焦點在節點時 Home 與方向鍵只改節點");
    await p.click(".sim-transport-play"); await p.waitForTimeout(250);
    const live = await now();
    ok(!live.active && live.time !== a.time && live.hash === "#projectile", "從節點接著播放，移除已失效的說明與節點網址");
    await p.keyboard.press("k"); const hidden = !(await now()).visible;
    await p.keyboard.press("k");
    ok(hidden && (await now()).visible, "K 收合與展開節點");
    await p.keyboard.press("n"); const guided = (await now()).guide;
    await p.keyboard.press("k"); a = await now();
    ok(guided && !a.guide && a.visible && !p.errors.length, "從帶著講一遍用 K 切回自由選點", p.errors.join("、"));
    await p.goto(base + "/index.html#projectile?s=0~32_1~30&teach=3");
    await p.waitForFunction(() => document.querySelector(".sim-transport")?.innerText.includes("1.63 s"));
    await p.locator(".moment-jump").nth(3).click();
    ok((await now()).hash === "#projectile?s=0~32_1~30&teach=4", "先還原 32 m/s、30° 再計算最高點，換到下降中也保留參數");
    await p.evaluate(() => { location.hash = "closed-circuit-emf"; });
    await p.waitForSelector('#sim-root[data-sim-id="closed-circuit-emf"] .moment-jump');
    await p.locator(".moment-jump").first().click(); await p.waitForTimeout(500);
    ok(await p.evaluate(() => {
      const wrap = document.querySelector(".sim-visual-panel .sim-canvas-wrap");
      return wrap.querySelector("canvas.sim-canvas").getBoundingClientRect().right <= wrap.getBoundingClientRect().right + 1;
    }), "切換到寬側欄實驗再選節點，畫布寬度隨欄位重算");
    await p.context().close();
  }
  section("教師演示與精簡版");
  {
    const p = await open("/index.html#pendulum", { wait: 1500 });
    const mode = () => p.evaluate(() => ({
      stage: document.body.classList.contains("stage-only"), demo: document.body.classList.contains("demo-mode"),
      predict: !!(document.querySelector(".path-choices") && document.querySelector(".path-choices").getClientRects().length),
      crumb: !!document.querySelector("#exp-crumb").getClientRects().length, hash: location.hash
    }));
    ok(await p.evaluate(() => !document.querySelector(".moments") && !performance.getEntriesByType("resource").some(r => /teacher-(moments|presets)\.js/.test(r.name))),
      "直接開自學版不下載教師專用模組");
    await p.click("#exp-present"); await p.waitForTimeout(1500);
    let m = await mode();
    ok(m.stage && m.demo && m.hash === "#pendulum", "實驗頁的「教師演示」直接把同一個實驗切成一頁式實驗台");
    await p.locator(".moment-jump").nth(1).click();
    await p.keyboard.press("Escape"); await p.waitForTimeout(600);
    await p.waitForSelector("#sim-root.is-path");
    m = await mode();
    ok(!m.stage && !m.demo && m.predict && m.crumb && m.hash==="#pendulum", "從學生版切到節點演示，Esc 回到原實驗，恢復預測與麵包屑", JSON.stringify(m));
    await p.context().close();
  }

  /* ------------------------------------------------------------------ */
  section("手機練習與返回章節");
  {
    const p = await open("/index.html#pendulum?step=use", { viewport: { width: 375, height: 740 }, init: paused2D });
    await p.waitForSelector(".practice-numeric", { state: "attached" });
    await p.evaluate(() => {
      const input = document.querySelector(".numeric-input");
      for (let i = 0; i < 8 && !input.checkVisibility(); i++) document.querySelector(".path-card .path-acts button").click();
      input.addEventListener("blur", () => { input.dataset.blurred = "1"; });
    });
    await p.click(".numeric-input"); await p.fill(".numeric-input", "100000"); await p.keyboard.press("Enter");
    await p.waitForSelector(".practice-numeric .practice-feedback");
    ok(await p.evaluate(() => {
      const n = document.querySelector(".numeric-input");
      return document.activeElement === n && !n.dataset.blurred;
    }), "點數值欄位和送出錯誤答案都不會失焦");

    await p.evaluate(() => localStorage.setItem("pl-progress", JSON.stringify(Object.keys(window.PhysicsLabExperimentFiles))));
    await p.reload(); await p.waitForSelector(".practice-numeric", { state: "attached" });
    await p.goto(base + "/index.html#gas"); await p.waitForSelector("#chapter-checkpoint");
    await p.goBack(); await p.waitForSelector("#chapter-checkpoint", { state: "hidden", timeout: 3000 }).catch(() => {});
    await p.keyboard.press("Escape"); await p.waitForSelector("#sim-root .path-step");
    ok(await p.evaluate(() => location.hash === "#pendulum?step=use" && document.querySelector("#sim-root").dataset.simId === "pendulum" &&
      document.querySelector("#chapter-checkpoint").hidden && !localStorage.getItem("pl-checkpoint-shm")),
      "從檢核畫面用上一頁返回，不記成略過，也不再打開原本要去的章節");
    await p.goto(base + "/index.html#gas"); await p.waitForSelector(".checkpoint-skip"); await p.click(".checkpoint-skip");
    await p.waitForSelector('#sim-root[data-sim-id="gas"] .path-step');
    ok(await p.evaluate(() => JSON.parse(localStorage.getItem("pl-checkpoint-shm"))?.skipped) && !p.errors.length,
      "主動略過時正常記錄並前進", p.errors.join(" | "));
    await p.context().close();
  }

  /* ------------------------------------------------------------------ */
  section("自學版：一次只做一步");
  for (const size of [{ width: 1366, height: 768 }, { width: 390, height: 844 }]) {
    const w = size.width + " 寬", p = await open("/index.html#pendulum", { wait: 1800, viewport: size, init: "if (!sessionStorage.s) { sessionStorage.s = 1; localStorage.setItem('pl-view3d', '2d'); }" });
    const now = () => p.evaluate(() => {
      const on = s => { const e = document.querySelector(s); return !!(e && e.checkVisibility()); }, q = s => (document.querySelector(s) || {}).textContent || "";
      return { step: PhysicsLab.path && PhysicsLab.path.step, title: q(".path-title"), choices: on(".path-choices"), slider: on(".sim-controls .is-key"), rest: document.querySelectorAll(".sim-controls > .is-rest").length,
        restOn: Array.from(document.querySelectorAll(".sim-controls > .is-rest")).filter(e => e.checkVisibility()).length, verdict: q(".path-verdict"), formula: on(".path-formula"), count: q(".path-count"),
        solid: Array.from(document.querySelectorAll(".path-side button, .path-side a")).filter(e => e.checkVisibility() && getComputedStyle(e).backgroundColor === getComputedStyle(document.querySelector(".path-step.is-now .path-step-n")).backgroundColor).length,
        wide: document.documentElement.scrollWidth - innerWidth, more: on(".sim-record") };
    });
    let v = await now();
    ok(v.step === "guess" && v.choices && !v.slider && !v.verdict, w + "：先猜，只有一個問題，滑桿和答案都還沒出現", v.title);
    await p.click('.path-choice[data-key="up"]'); await p.waitForTimeout(100);
    ok(!(await now()).verdict, w + "：猜了不會馬上說對錯");
    ok(await p.evaluate(() => (localStorage.getItem("pl-progress") || "[]") === "[]"), w + "：只猜答案不算做過");
    await p.click(".path-go"); await p.waitForTimeout(400); v = await now();
    ok(v.step === "try" && v.slider && v.rest > 0 && v.restOn === 0, w + "：動手，只留要動的那一根，其他收在「其他設定」", v.title);
    const drag = to => p.evaluate(k => { const i = document.querySelector(".is-key input[type=range]"); i.value = +i.min + (i.max - i.min) * k; i.dispatchEvent(new Event("input", { bubbles: true })); }, to);
    await drag(.4); await p.waitForTimeout(120); ok(!(await now()).verdict, w + "：只動一點點還不公布");
    for (let k = 0; k <= 40; k += 1) await drag(k / 40);      // 從頭拉到尾，中間一定會經過挑戰的目標
    await p.waitForTimeout(150); v = await now();
    ok(/猜對了/.test(v.verdict) && /→/.test(v.verdict), w + "：拉過一段才公布，而且附上量到的數字", v.verdict);
    // 手機上答案長在滑桿下面：放手之後要捲到看得見，滑桿也還在畫面上
    const seen = () => p.evaluate(() => { const y = s => { const r = document.querySelector(s).getBoundingClientRect(); return [r.top, r.bottom]; }, g = y(".path-go"), t = y(".path-verdict"), i = y(".is-key input[type=range]"); return g[1] <= innerHeight && t[0] > 60 && t[1] <= g[0] && i[0] > 60; });
    await p.evaluate(() => document.querySelector(".is-key input[type=range]").dispatchEvent(new Event("change", { bubbles: true }))); await p.waitForTimeout(900);
    ok(await seen(), w + "：放開滑桿，答案、滑桿和下一步都在畫面上");
    await p.click(".path-go"); await p.waitForTimeout(500); v = await now();
    ok(v.step === "why" && v.formula && await p.evaluate(() => document.querySelector(".path-go").getBoundingClientRect().bottom <= innerHeight), w + "：看懂，規律和公式，下一步不用捲就看得到");
    await p.click(".path-go"); await p.waitForTimeout(500); v = await now();
    ok(v.step === "use" && /第 1 題，共 \d 題/.test(v.count) && await p.evaluate(() => Array.from(document.querySelectorAll(".path-use > *, .path-use .practice-item")).filter(e => e.matches(".practice-item, .sim-challenge, .sim-puzzle") && e.checkVisibility()).length === 1), w + "：練習，一次一題", v.count);
    ok(v.wide <= 0, w + "：沒有左右捲動");
    const task = () => p.evaluate(() => { const c = document.querySelector(".path-use .sim-challenge"); return c ? (c.classList.contains("is-cleared") ? "達成" : "未達成") : ""; });
    ok(await task() === "未達成", w + "：剛才拉滑桿經過目標不算，挑戰還是沒做過的樣子");
    for (let k = 0; k <= 80; k += 1) { await drag(k / 80); await p.waitForTimeout(40); if (await p.evaluate(() => document.querySelector(".sim-challenge").classList.contains("is-hit"))) break; }
    await p.waitForTimeout(700);
    ok(await task() === "達成" && await p.evaluate(() => document.querySelector(".path-go").textContent === "下一題"), w + "：停在目標上才算達成，出現「下一題」");
    // 答錯會記下來；四個步驟都跳得過去；做到哪一步記得住
    await p.evaluate(() => { for (let i = 0; i < 8 && !Array.from(document.querySelectorAll(".path-use .practice-option")).some(b => b.checkVisibility()); i += 1) document.querySelector(".path-acts button").click(); });
    await p.waitForTimeout(150);
    await p.evaluate(() => { const o = Array.from(document.querySelectorAll(".path-use .practice-option")).filter(b => b.checkVisibility()); for (const b of o) { b.click(); if (b.classList.contains("is-incorrect")) break; } });
    await p.waitForTimeout(150);
    const wrong = await p.evaluate(() => Object.keys(JSON.parse(localStorage.getItem("pl-review") || "{}")).length + "/" + document.querySelectorAll(".practice-option.is-incorrect").length);
    ok(wrong === "1/1" || wrong === "0/0", w + "：答錯的題目記進複習清單", wrong);
    await p.reload(); await p.waitForTimeout(1800);
    ok((await now()).step === "use", w + "：重新整理後停在上次那一步");
    await p.click(".path-more");
    v = await now();
    ok(v.more, w + "：展開更多後，真的看得到記錄表");
    if (v.more) {
      await p.click(".sim-record-btn.primary");
      ok(await p.locator(".sim-record tbody tr").count() === 1 && (await now()).wide <= 0, w + "：能記一行，表格不會撐寬頁面");
    }
    ok(!p.errors.length, w + "：過程中沒有 JS 錯誤", p.errors.join(" | "));
    await p.context().close();
  }
  {
    // 226 個實驗都走得完四步，沒有一個排不出來（完整的版面數字在 design-qa.md）
    const p = await open("/index.html#newton2", { wait: 1500, init: "window.PhysicsLabNoAutoplay = true; localStorage.setItem('pl-view3d', '2d');" });
    const bad = await p.evaluate(async () => {
      const wait = ms => new Promise(r => setTimeout(r, ms)), out = [], ids = PhysicsLabCurriculum.modules.flatMap(m => m.experiments.map(e => e.id));
      for (const id of ids) {
        location.hash = "#" + id; let R = null;
        // 慢速裝置首度載入單元可能超過三秒。等這個實驗真正掛上步驟卡，
        // 不能把前一個實驗留下的 is-path 當成已就緒，或在找不到卡片時中斷全部檢查。
        const ready = () => R?.dataset.simId === id && R.querySelector(".path-title") && R.querySelector(".path-card");
        for (let i = 0; i < 400; i += 1) { await wait(25); R = document.querySelector("#sim-root"); if (ready()) break; }
        const P = PhysicsLab.path; if (!ready() || !P || !document.querySelector("#exp-view.is-path")) { out.push(id + "：沒套用"); continue; }
        for (const s of P.steps) {
          P.go(s); if (!R.querySelector(".path-card")?.children.length || document.documentElement.scrollWidth > innerWidth) out.push(id + "：" + s);
          // 公式一條一行（課程寫在同一對 \( \) 裡，用 \quad 隔開）；擠成一行會被卡片切掉
          if (s === "why") { const want = PhysicsLabCurriculum.modules.flatMap(m => m.experiments).find(e => e.id === id).formula.split(/\\q?quad/).length, f = document.querySelector(".path-formula"); if (!f || f.children.length !== want || /quad|\\/.test(f.textContent.replace(/\\\(.*?\\\)/g, ""))) out.push(id + "：公式 " + (f ? f.children.length : 0) + "/" + want + " 行"); }
        }
      }
      return out;
    });
    ok(!bad.length && !p.errors.length, "226 個實驗都走得完每一步", bad.slice(0, 5).concat(p.errors.slice(0, 3)).join("；"));
    await p.context().close();
  }
  {
    // 導覽排在右欄，猜答案不問第二次；考題換掉右欄，收起來回到原本那一步
    const p = await open("/index.html#pendulum?step=try", { wait: 1800, init: "localStorage.setItem('pl-view3d', '2d')" });
    await p.click(".sim-command-tour"); await p.waitForTimeout(500);
    ok(await p.evaluate(() => !!document.querySelector(".path-side > .sim-tour") && !document.querySelector(".sim-tour-choice") && !document.querySelector(".path-title").checkVisibility()), "「帶我做一遍」排在右欄，不和步驟卡疊在一起");
    await p.evaluate(() => PhysicsLab.tour.close()); await p.waitForTimeout(200);
    ok(await p.evaluate(() => document.querySelector(".path-title").checkVisibility() && PhysicsLab.path.step === "try"), "結束導覽回到原本那一步");
    await p.context().close();
    // 從首頁中段點進去，要從實驗頁的最上面開始（平滑捲動以前會被打斷，停在半路）
    const h = await open("/index.html", { init: `localStorage.setItem("pl-review", JSON.stringify({ "pendulum-q0": { d: "2026-01-01", n: 0 } }))` });
    ok(await h.evaluate(() => /今天有 1 題該複習/.test(document.querySelector("#hero-review").textContent) && document.querySelectorAll("#review-focus-list a").length === 1), "首頁列出今天該複習的題目");
    await h.click("#review-focus-list a");
    await h.waitForFunction(() => document.querySelector(".path-use .practice-item"), null, { timeout: 20000 }).catch(() => {}); await h.waitForTimeout(300);      // 題目比實驗台晚到
    const at = await h.evaluate(() => ({ y: Math.round(scrollY), step: PhysicsLab.path.step, due: !!Array.from(document.querySelectorAll(".practice-item.is-due")).find(e => e.checkVisibility()) }));
    ok(at.y === 0 && at.step === "use" && at.due, "點了直接到那一題，而且從頁首開始", JSON.stringify(at));
    ok(!h.errors.length, "沒有 JS 錯誤", h.errors.join(" | "));
    await h.context().close();
  }

  /* ------------------------------------------------------------------ */
  section("考試範圍");
  {
    const p = await open("/index.html");
    const cat = () => p.evaluate(() => ({ tabs: Array.from(document.querySelectorAll("#catalog-modules .catalog-tab")).filter(t => t.checkVisibility()).length, ids: Array.from(document.querySelectorAll("#catalog-panel .catalog-exp")).map(a => a.getAttribute("href").slice(1)) }));
    const all = await cat(), plan = () => p.evaluate(() => document.querySelector("#plan-preview").textContent), whole = await plan();
    await p.selectOption("#catalog-scope", "gsat"); await p.waitForTimeout(250);
    const some = await cat(), wrong = await p.evaluate(ids => ids.filter(id => !PhysicsLabCurriculum.scopeOf(id).fits("gsat")), some.ids);
    ok(all.tabs === 12 && some.tabs > 0 && some.tabs < 12 && some.ids.length && !wrong.length, "選「學測範圍」，目錄只剩範圍內的模組和實驗", some.tabs + " 個模組，第一個有 " + some.ids.length + " 個實驗");
    ok(await plan() !== whole, "每日計劃的估計跟著變", whole + " → " + await plan());
    // 實驗頁的「下一個」也只走範圍內的；重新整理還記得
    await p.goto(base + "/index.html#" + some.ids[0]); await p.waitForTimeout(1500);
    const next = [];
    for (let i = 0; i < 4; i += 1) { const id = await p.evaluate(() => (document.querySelector("#nav-next").getAttribute("href") || "").slice(1)); if (!id) break; next.push(id); await p.evaluate(h => { location.hash = h; }, "#" + id); await p.waitForTimeout(500); }
    ok(next.length === 4 && await p.evaluate(ids => ids.every(id => PhysicsLabCurriculum.scopeOf(id).fits("gsat")), next), "連按四次下一個實驗，都在學測範圍裡", next.join(" → "));
    await p.goto(base + "/index.html"); await p.reload(); await p.waitForTimeout(700);
    ok(await p.evaluate(() => document.querySelector("#catalog-scope").value === "gsat"), "重新整理後還記得範圍");
    ok(!p.errors.length, "沒有 JS 錯誤", p.errors.join(" | "));
    await p.context().close();
  }

  /* ------------------------------------------------------------------ */
  section("老師派作業");
  {
    // 老師：挑三個實驗、取名稱、拿到連結和 QR code
    const t = await open("/index.html");
    await t.click("#btn-homework"); await t.waitForSelector(".hw-bar"); await t.waitForTimeout(300);
    const row = i => t.locator("#catalog-panel .catalog-exp").nth(i);
    await row(0).click(); await row(2).click(); await row(2).press("Space"); await row(1).press("Space");      // 按兩次是取消，鍵盤也能選
    await t.click('.catalog-tab[data-mod="shm"]'); await t.waitForTimeout(200); await row(1).click();
    await t.fill(".hw-name", "第三章 練習"); await t.waitForTimeout(200);
    const link = await t.$eval(".hw-url", n => n.value), picked = await t.evaluate(() => PhysicsLabCurriculum.modules.flatMap(m => m.experiments.map(e => e.id)));
    const ids = (link.match(/l=([^&]+)/) || [])[1] || "";
    ok(ids.split(".").length === 3 && ids.split(".").every(id => picked.includes(id)) && t.url().indexOf("#hw?") < 0, "從目錄點三個實驗（滑鼠、鍵盤都行），得到一個連結", link.replace(base, ""));
    await t.click('.hw-bar button:has-text("QR code")'); await t.waitForSelector(".hw-qr svg", { timeout: 5000 }).catch(() => {});
    ok(await t.evaluate(() => !!document.querySelector(".hw-qr svg path")), "同一個連結的 QR code，在瀏覽器裡自己畫");
    ok(!t.errors.length, "老師這邊沒有 JS 錯誤", t.errors.join(" | "));
    await t.context().close();

    // 學生：打開連結，照順序做，做完把結果貼回去
    const s = await open(link.replace(base, ""), { viewport: { width: 390, height: 844 } });
    ok(await s.evaluate(() => /第三章 練習/.test(document.querySelector("#hw-view").innerText) && document.querySelectorAll(".hw-list > *").length === 3 && document.documentElement.scrollWidth <= innerWidth), "手機打開作業：名稱、三個實驗，沒有左右捲動");
    ok(await s.evaluate(() => !document.querySelector("#menu-toggle").checkVisibility() && !document.querySelector("#sidebar").checkVisibility()), "手機作業清單不顯示實驗頁的目錄鈕或側欄");
    await s.click(".hw-go"); await s.waitForSelector("#sim-root .path-card", { timeout: 20000 }); await s.waitForTimeout(700);
    const at = await s.evaluate(() => ({ id: location.hash.slice(1), crumb: document.querySelector("#exp-crumb").innerText, next: document.querySelector("#nav-next").getAttribute("href") }));
    ok(at.id === ids.split(".")[0] && /作業\s*1 \/ 3/.test(at.crumb) && at.next === "#" + ids.split(".")[1], "開始做第一個；上面寫作業 1 / 3，下一個照作業的順序", JSON.stringify(at).replace(/\\n/g, " "));
    await s.evaluate(list => { const m = {}; list.slice(0, 2).forEach((id, i) => { m[id] = { s: "use", d: ["guess", "try", "why", "use"], r: 3 - i, n: 3 }; }); localStorage.setItem("pl-path", JSON.stringify(m)); }, ids.split("."));
    await s.goto(base + "/index.html#hw"); await s.reload(); await s.waitForSelector(".hw-out", { state: "attached" }); await s.waitForTimeout(300);
    await s.click(".hw-hand summary");      // 還沒全部做完時收著，要交再打開
    await s.fill(".hw-who input", "12 王小明"); await s.waitForTimeout(100);
    const out = await s.$eval(".hw-out", n => n.value);
    ok(/12 王小明/.test(out) && (out.match(/：做完/g) || []).length === 2 && /3\/3/.test(out) && /還沒做/.test(out), "做完兩個之後的結果：座號姓名、每個實驗做完沒、答對幾題", out.replace(/\n/g, " ⏎ "));
    await s.evaluate(id => { location.hash = "#" + id; }, ids.split(".")[2]); await s.waitForTimeout(1500);
    ok(await s.evaluate(() => document.querySelector("#nav-next").getAttribute("href") === "#hw"), "最後一個實驗的「下一個」是回到作業清單");
    ok(!s.errors.length, "學生這邊沒有 JS 錯誤", s.errors.join(" | "));
    await s.context().close();
    const bad = await open("/index.html#hw?l=nope");
    ok(/連結不完整/.test(await bad.evaluate(() => document.querySelector("#hw-view").innerText)) && !bad.errors.length, "連結壞掉時說清楚，不停在空白頁");
    await bad.context().close();
  }

  /* ------------------------------------------------------------------ */
  section("鍵盤與語意");
  {
    const p = await open("/index.html#pendulum", { wait: 1500 });
    const info = await p.evaluate(() => {
      const head = document.querySelector("#module-list .module-head"), item = document.querySelector("#module-list .exp-item");
      const brand = document.querySelector("#brand-home"), active = document.querySelector("#module-list .exp-item.active");
      return {
        head: head.tagName + "/" + head.getAttribute("aria-expanded"), item: item.tagName + "/" + item.getAttribute("href"),
        brand: brand.tagName + "/" + brand.getAttribute("href"), current: active && active.getAttribute("aria-current"),
        openHead: active.closest(".module").querySelector(".module-head").getAttribute("aria-expanded")
      };
    });
    ok(info.head === "BUTTON/false" && /^A\/#/.test(info.item) && info.brand === "A/#home", "目錄的模組是按鈕、實驗與品牌是連結", JSON.stringify(info));
    ok(info.current === "page" && info.openHead === "true", "目前的實驗標成 aria-current，所在模組標成展開");
    ok(await p.evaluate(() => !document.querySelector("#sidebar").checkVisibility()), "自學版的側欄預設收著，實驗台多出一截寬度");
    await p.click("#sidebar-toggle"); await p.waitForTimeout(350);
    await p.focus("#module-list .module-head"); await p.keyboard.press("Enter"); await p.waitForTimeout(100);
    ok(await p.evaluate(() => document.querySelector("#module-list .module").classList.contains("open")), "鍵盤可以展開模組");
    const before = await p.evaluate(() => location.hash);
    await p.evaluate(() => document.body.focus());
    await p.keyboard.press("Alt+ArrowRight"); await p.waitForTimeout(200);
    ok(await p.evaluate(() => location.hash) === before, "Alt＋方向鍵留給瀏覽器，不會換實驗");
    await p.click(".path-tools > summary"); await p.click(".path-all"); await p.waitForTimeout(1500);      // 「一次看全部」的版面才有本頁導覽
    const toc = await p.evaluate(() => Array.from(document.querySelectorAll("#exp-toc .exp-toc-link")).map(b => b.textContent));
    ok(toc.length >= 4 && toc[0] === "實驗台", "本頁導覽依畫面順序列出區塊", toc.join(" → "));
    await p.context().close();
  }
  {
    const p = await open("/index.html");
    await p.focus("#catalog-modules .catalog-tab.is-active"); await p.keyboard.press("ArrowDown"); await p.waitForTimeout(100);
    const cat = await p.evaluate(() => ({
      selected: document.querySelector("#catalog-modules .catalog-tab[aria-selected='true']").dataset.mod,
      title: document.querySelector("#catalog-panel .catalog-title").textContent,
      links: Array.from(document.querySelectorAll("#catalog-panel .catalog-exp")).every(a => /^#/.test(a.getAttribute("href"))),
      sidebar: getComputedStyle(document.querySelector("#sidebar")).display
    }));
    ok(cat.selected === "newton" && cat.links, "首頁目錄用方向鍵換模組，實驗都是連結", cat.title);
    ok(cat.sidebar === "none", "首頁不放側欄（目錄只有一份）");
    await p.click('#catalog-views [data-view="path"]');
    await p.focus("#path-tabs .active");
    await p.keyboard.press("ArrowRight");
    await p.keyboard.press("Enter");
    ok(await p.evaluate(() => {
      const group = document.querySelector("#path-tabs"), second = group.children[1], panel = document.querySelector("#path-timeline");
      return document.activeElement === second && second.getAttribute("aria-selected") === "true" &&
        group.querySelectorAll('[tabindex="0"]').length === 1 && second.getAttribute("aria-controls") === panel.id &&
        panel.getAttribute("aria-labelledby") === second.id;
    }), "銜接主題用方向鍵切換，按 Enter 後保留焦點，內容標明對應的主題");
    await p.keyboard.press("End"); await p.keyboard.press("ArrowRight");
    ok(await p.evaluate(() => document.activeElement === document.querySelector("#path-tabs .path-tab")), "最後一個銜接主題再往右會回到第一個");
    // 首頁不會觸發公式排版：上面不可以留著 \\( … \\) 這種原始碼
    ok(await p.evaluate(() => !/\\\(|\\\[/.test(document.querySelector("#home-view").innerText)), "首頁沒有未排版的公式原始碼");
    await p.context().close();
  }

  {
    const p = await open("/index.html#pendulum?v=2d", { viewport: { width: 320, height: 700 }, wait: 1500 });
    await p.focus("#menu-toggle"); await p.keyboard.press("Enter");
    const state = () => p.evaluate(() => {
      const side = document.querySelector("#sidebar"), btn = document.querySelector("#menu-toggle");
      return { width: side.offsetWidth, expanded: btn.getAttribute("aria-expanded"), back: document.activeElement === btn,
        current: document.activeElement === side.querySelector(".exp-item.active"), inert: document.querySelector("#main-content").inert };
    });
    let v = await state();
    ok(v.expanded === "true" && v.width > 0 && v.current && v.inert, "320px 預設可開課程抽屜，焦點進入目前實驗，背景無法誤觸");
    await p.keyboard.press("Escape"); v = await state();
    ok(v.expanded === "false" && v.back && !v.inert, "Esc 關閉目錄，焦點回到目錄鈕");
    await p.click("#menu-toggle");
    await p.setViewportSize({ width: 1280, height: 800 });
    await p.waitForFunction(() => !document.querySelector("#main-content").inert, null, { timeout: 3000 }).catch(() => {});
    v = await state();
    ok(v.expanded === "false" && v.width === 0 && !v.inert, "切回桌機解除抽屜限制，側欄仍照桌機偏好收合");
    await p.context().close();
  }

  /* ------------------------------------------------------------------ */
  section("換實驗不留東西");
  {
    /*
     * 以前每個實驗掛在 #sim-root 上的監聽器、觀察器、輪詢都不會收：連開三十個實驗之後，
     * 暫停中拉一下滑桿，前面三十個實驗（早就不在畫面上了）也各重畫一次，一次輸入要花將近 0.2 秒。
     * 這裡數「拉滑桿時畫布被畫了幾筆」：先開過別的實驗，筆數也必須和剛打開網站時一樣。
     */
    const count = `
      window.__draw = 0;
      ["stroke", "fill", "fillRect", "fillText", "strokeRect", "clearRect", "drawImage"].forEach(k => {
        const o = CanvasRenderingContext2D.prototype[k];
        CanvasRenderingContext2D.prototype[k] = function () { window.__draw++; return o.apply(this, arguments); };
      });`;
    const drag = page => page.evaluate(async () => {
      const s = document.querySelector("#sim-root input[type=range]");
      const frame = () => new Promise(r => requestAnimationFrame(() => setTimeout(r, 0)));
      await frame(); await frame();
      const d0 = window.__draw;
      for (let i = 0; i < 12; i++) {
        s.value = String(+s.min + (+s.max - +s.min) * (i % 6) / 6);
        s.dispatchEvent(new Event("input", { bubbles: true }));
        await frame();
      }
      return window.__draw - d0;
    });
    const fresh = await open("/index.html#pendulum", { wait: 1800, init: count });
    const base0 = await drag(fresh);
    await fresh.context().close();

    const p = await open("/index.html", { init: count });
    const ids = await p.evaluate(() => window.PhysicsLabCurriculum.modules.flatMap(m => m.experiments.map(e => e.id)).filter((_, i) => i % 23 === 0).slice(0, 9));
    const roots = [];
    for (const id of ids) {
      await p.evaluate(i => { location.hash = "#" + i; }, id);
      await p.waitForFunction(i => { const r = document.querySelector("#sim-root"); return r && r.dataset.simId === i; }, id, { timeout: 8000 }).catch(() => {});
      roots.push(await p.evaluateHandle(() => document.querySelector("#sim-root")));
      await p.waitForTimeout(150);
    }
    await p.evaluate(() => { location.hash = "#pendulum"; }); await p.waitForTimeout(1500);
    const state = await p.evaluate(list => ({
      count: document.querySelectorAll("#sim-root").length,
      stale: list.filter(r => r.isConnected).length,
      aborted: list.filter(r => r._plAbort && r._plAbort.signal.aborted).length
    }), await p.evaluateHandle(list => list, roots));
    ok(state.count === 1 && state.stale === 0, "每開一個實驗換一個新的 #sim-root，舊的都離開頁面", JSON.stringify(state));
    ok(state.aborted === roots.length, "舊實驗的 signal 都已中止（監聽器、計時器、觀察器跟著收掉）", state.aborted + " / " + roots.length);
    const after = await drag(p);
    ok(base0 > 0 && Math.abs(after - base0) <= base0 * 0.1, "開過 " + ids.length + " 個實驗之後拉滑桿，畫布的繪圖量和剛開站時一樣", base0 + " 筆 → " + after + " 筆");
    ok(!p.errors.length, "過程中沒有 JS 錯誤", p.errors.slice(0, 2).join(" | "));
    await p.context().close();
  }

  /* ------------------------------------------------------------------ */
  section("快捷鍵不搶瀏覽器的組合鍵");
  {
    const press = (page, init) => page.evaluate(o => {
      const e = new KeyboardEvent("keydown", Object.assign({ bubbles: true, cancelable: true }, o));
      document.body.dispatchEvent(e);
      return e.defaultPrevented;
    }, init);
    const p = await open("/index.html#pendulum", { wait: 1800 });
    await p.evaluate(() => document.body.focus());
    ok(!(await press(p, { key: "r", ctrlKey: true })) && !(await press(p, { key: "r", metaKey: true })), "Ctrl／⌘+R 留給瀏覽器重新整理（以前被攔下來當成重設實驗）");
    ok(!(await press(p, { key: "s", ctrlKey: true })) && !(await press(p, { key: " ", ctrlKey: true })), "Ctrl+S、Ctrl+空白鍵也不攔");
    ok(await press(p, { key: "r" }), "單獨按 R 仍然是重設實驗");
    await p.click("#exp-present"); await p.waitForTimeout(900);
    await p.evaluate(() => document.body.focus());
    const stage = await p.evaluate(() => document.body.classList.contains("stage-only"));
    ok(stage && !(await press(p, { key: "f", ctrlKey: true })) && !(await press(p, { key: "g", metaKey: true })) && !(await press(p, { key: "1", altKey: true })),
      "教師演示版：Ctrl+F 頁內搜尋、⌘+G、Alt+1 都不攔");
    ok(await press(p, { key: "/" }) , "教師演示版：單獨按 / 仍然開實驗選單");
    await p.context().close();
  }

  /* ------------------------------------------------------------------ */
  section("分享、導覽與立體器材");
  {
    // 分享連結：打開就是當時的參數；同一頁面不會因為 # 後面多了參數而找不到實驗
    const p = await open("/index.html#pendulum?s=0~1.2_1~3&v=2d", { wait: 2200 });
    const st = await p.evaluate(() => Array.from(document.querySelectorAll("#sim-root input[type=range]")).slice(0, 2).map(i => Number(i.value)));
    ok(Math.abs(st[0] - 1.2) < 0.06 && Math.abs(st[1] - 3) < 0.11, "分享連結打開就是當時的參數", st.join("、"));
    await p.evaluate(() => document.querySelector("#sim-root")._labShareBtn.click()); await p.waitForTimeout(300);
    const box = await p.evaluate(() => { const b = document.querySelector(".share-box"), i = b && b.querySelector(".share-link"); return { link: i ? i.value.split("#")[1] : "", qr: b ? b.querySelectorAll("svg path").length : 0 }; });
    ok(/^pendulum\?s=.*&v=2d$/.test(box.link) && box.qr === 2, "分享面板有連結和 QR code，而且記得是平面圖", box.link);
    await p.keyboard.press("ArrowRight");
    ok(await p.evaluate(() => location.hash.startsWith("#pendulum") && !!document.querySelector(".share-box")), "分享時方向鍵不會切換實驗");
    await p.keyboard.press("Shift+Tab");
    const atClose = await p.evaluate(() => document.activeElement === document.querySelector(".share-row button:last-child"));
    await p.keyboard.press("Tab");
    ok(atClose && await p.evaluate(() => document.activeElement === document.querySelector(".share-link")), "Tab 與 Shift+Tab 在分享面板裡循環");
    await p.keyboard.press("Escape"); await p.waitForTimeout(200);
    ok(await p.evaluate(() => !document.querySelector(".share-box") && location.hash.startsWith("#pendulum")), "Esc 關掉面板，還在同一個實驗");

    // 教師版：一直按 N 從頭講到尾；導覽開著時 Esc 先收導覽、不會直接離開演示
    await p.click("#exp-present"); await p.waitForTimeout(1200);
    await p.evaluate(() => document.body.focus());
    await p.keyboard.press("n"); await p.waitForTimeout(500);
    const t0 = await p.evaluate(() => (document.querySelector(".sim-tour-count") || {}).textContent || "");
    await p.keyboard.press("n"); await p.waitForTimeout(500);
    const t1 = await p.evaluate(() => (document.querySelector(".sim-tour-count") || {}).textContent || "");
    ok(/^1 \//.test(t0) && /^2 \//.test(t1), "教師版按 N 開始導覽，再按往下一步", t0 + " → " + t1);
    await p.keyboard.press("Escape"); await p.waitForTimeout(300);
    ok(await p.evaluate(() => !document.querySelector(".sim-tour") && document.body.classList.contains("stage-only")), "導覽開著時按 Esc 只收掉導覽，不會離開演示");
    ok(!p.errors.length, "過程中沒有 JS 錯誤", p.errors.join("；"));
    await p.context().close();

    // 考題站起來：分享連結（x=1）打開就是考卷；教師版按 N 讓圖站起來，Esc 收起考卷但不離開演示
    const x = await open("/index.html#pendulum?x=1", { wait: 2600 });
    await x.waitForFunction(() => { const b = document.querySelector(".exam-btn.is-main"); return b && !b.disabled; }, null, { timeout: 20000 }).catch(() => {});
    ok(await x.evaluate(() => document.querySelectorAll(".exam-opt").length === 4 && !document.querySelector(".sim-tour")), "考題連結打開是還沒解的考卷");
    await x.click(".exam-opt"); await x.click(".exam-btn.is-main"); await x.waitForTimeout(700);
    ok(await x.evaluate(() => !!document.querySelector(".sim-tour") && !document.querySelector(".exam-board").hidden), "按下去圖站起來，出現黑板和下一步");
    await x.click('.exam-opt >> nth=1'); await x.waitForTimeout(400);
    ok(await x.evaluate(() => document.querySelectorAll(".exam-opt")[1].classList.contains("is-now")), "點選項直接跳到那一項");
    await x.keyboard.press("Escape"); await x.waitForTimeout(200);
    await x.evaluate(() => window.PhysicsLab.tour.close()); await x.click("#exp-present"); await x.waitForTimeout(1300);
    ok(await x.evaluate(() => !document.querySelector(".exam") && !/x=1/.test(location.hash)), "收起考卷之後切到教師版，考卷不會自己又攤開");
    await x.click("#stage-exam"); await x.waitForFunction(() => { const b = document.querySelector(".stage-side .exam") && document.querySelector(".exam-btn.is-main"); return b && !b.disabled; }, null, { timeout: 20000 }).catch(() => {});
    await x.evaluate(() => document.body.focus()); await x.keyboard.press("n"); await x.waitForTimeout(700);
    ok(await x.evaluate(() => /^1 \//.test((document.querySelector(".sim-tour-count") || {}).textContent || "")), "教師版按 N 讓圖站起來");
    ok(await x.evaluate(() => window.PhysicsLab.share.url().endsWith("#pendulum?x=1")), "看考題時分享的是考卷，不是解到一半的畫面");
    await x.keyboard.press("Escape"); await x.waitForTimeout(400);
    ok(await x.evaluate(() => !document.querySelector(".exam") && !document.querySelector(".sim-tour") && document.body.classList.contains("stage-only")), "按 Esc 收起考卷，還在演示");
    // 演示列的按鈕會隨實驗增減：不管多窄，實驗名稱看得到、每顆按鈕都在畫面裡；沒有題目的實驗不出現「考題」
    const bars = [];
    for (const [w, hgt] of [[360, 740], [390, 844], [721, 900], [844, 390], [1024, 768], [1280, 720]]) {
      await x.setViewportSize({ width: w, height: hgt }); await x.waitForTimeout(160);
      bars.push(...await x.evaluate(w => {
        const bar = document.getElementById("stage-bar"), low = bar.getBoundingClientRect().bottom, t = document.getElementById("stage-picker-title");
        const out = [...bar.querySelectorAll("button")].filter(b => b.getClientRects().length).filter(b => { const r = b.getBoundingClientRect(); return r.right > innerWidth + 0.5 || r.left < 0 || r.bottom > low + 0.5; }).map(b => w + "：" + b.id);
        return t.clientWidth < Math.min(110, t.scrollWidth) ? out.concat(w + "：實驗名稱只剩 " + t.clientWidth) : out;
      }, w));
    }
    ok(!bars.length, "演示列在手機到筆電的寬度都放得下", bars.join("；"));
    await x.evaluate(() => { location.hash = "#newton2"; }); await x.waitForTimeout(1200);
    ok(await x.evaluate(() => !document.getElementById("stage-exam").getClientRects().length), "沒有題目的實驗不出現「考題」按鈕");
    ok(!x.errors.length, "考題講解過程沒有 JS 錯誤", x.errors.join("；"));
    await x.context().close();

    // 立體標籤：目錄、搜尋都列得出來
    const h = await open("/index.html", { wait: 900 });
    await h.click('#catalog-views [data-view="3d"]'); await h.click('#catalog-views [data-view="exam"]');
    const n = await h.evaluate(() => ({ chips: document.querySelectorAll("#catalog-3d a").length, all: Object.keys(window.PhysicsLabScenes || {}).length }));
    ok(n.chips === n.all && n.all >= 16, "首頁列出每一組多鏡位導覽", n.chips + " / " + n.all);
    const e8 = await h.evaluate(() => [document.querySelectorAll("#catalog-exam a").length, Object.keys(window.PhysicsLabExams || {}).length]);
    ok(e8[0] === e8[1] && e8[1] >= 8, "首頁列出每一題考題講解", e8.join(" / "));
    await h.keyboard.press("/"); await h.waitForTimeout(150); await h.keyboard.type("立體"); await h.waitForTimeout(200);
    ok(await h.evaluate(()=>{
      const hits=new Set(Array.from(document.querySelectorAll("#palette-list .palette-item"),a=>a.hash));
      return hits.size===226 && Array.from(window.PhysicsLabVolumes.keys()).every(id=>hits.has("#"+id+"?step=try&model=3d"));
    }), "搜尋「立體」一次列出全部並直達課堂模型");
    await h.fill("#search-input", "單擺 3D");
    ok(await h.locator('#palette-list a[href="#pendulum?step=try&model=3d"] img').count()===1, "搜尋主題加 3D 顯示相符器材與圖片");
    await h.context().close();
  }

  /* ------------------------------------------------------------------ */
  section("自己寫的第一個問題");
  {
    // 量不到規律的實驗（要發射、要記錄好幾筆），問題和做法是人寫的；答案的對錯由 ask-test 守，這裡看畫面
    const p = await open("/index.html#recoil?step=guess", { wait: 1800 });
    const card = () => p.evaluate(() => { const g = s => document.querySelector(s), t = n => (n ? n.textContent.trim() : ""), seen = n => !!(n && n.offsetParent);
      return { title: t(g(".path-title")), choices: document.querySelectorAll(".path-choice").length, verdict: t(g(".path-verdict")), go: t(g(".path-go")), observe: !!g(".sim-observe-backdrop"),
        knobs: Array.from(document.querySelectorAll("#sim-root .sim-controls .ctrl-slider")).filter(seen).map(n => t(n.querySelector(".ctrl-label"))) }; });
    const ask = await card();
    ok(/砲身往後退/.test(ask.title) && ask.choices === 3 && !ask.knobs.length, "先猜：一個問題三個答案，控制項還沒出現", ask.title);
    await p.evaluate(() => document.querySelectorAll(".path-choice")[0].click()); await p.waitForTimeout(80);
    await p.evaluate(() => document.querySelector(".path-go").click()); await p.waitForTimeout(400);
    const todo = await card();
    ok(todo.knobs.join() === "砲身質量 M" && !todo.verdict, "動手：只留要動的那一根滑桿，還沒做就不公布答案", todo.knobs.join("、"));
    const fire = () => p.evaluate(() => { const b = Array.from(document.querySelectorAll("#sim-root button")).find(b => b.textContent.trim() === "發射"); b.click(); });
    await fire(); await p.waitForTimeout(1500); const once = await card();
    await p.evaluate(() => { const i = document.querySelector("#sim-root .ctrl-slider:not(.is-rest) input"); i.value = 30; ["input", "change"].forEach(t => i.dispatchEvent(new Event(t, { bubbles: true }))); }); await p.waitForTimeout(700);
    const moved = await card(); await fire(); await p.waitForTimeout(2600); const twice = await card();
    ok(!once.verdict && !moved.verdict && /答案是「變慢」/.test(twice.verdict) && twice.go === "看懂為什麼", "兩種砲都發射過才公布，而且說得出為什麼", twice.verdict.slice(0, 40));
    ok(!once.observe && !twice.observe, "做到一半、剛公布答案，都不會跳出別的問題");
    ok(!p.errors.length, "沒有 JS 錯誤", p.errors.slice(0, 2).join(" | "));
    await p.context().close();
  }

  /* ------------------------------------------------------------------ */
  section("用手指：捲頁不會動到實驗");
  {
    /* 真的觸控事件（不是滑鼠）：瀏覽器自己決定要不要捲。以前手指一碰到畫布就抓起最近的把手，捲過單擺它會自己擺起來 */
    const p = await open("/index.html#pendulum?step=try", { viewport: { width: 390, height: 844 }, wait: 1500, init: () => localStorage.setItem("pl-view3d", "2d") });
    const cdp = await p.context().newCDPSession(p);
    await cdp.send("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 1 });
    const touch = (type, x, y) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y }] });
    const swipe = async (x, y, dx, dy) => { await touch("touchStart", x, y); for (let i = 1; i <= 12; i++) { await touch("touchMove", x + dx * i / 12, y + dy * i / 12); await p.waitForTimeout(16); } await touch("touchEnd"); await p.waitForTimeout(450); };
    const look = () => p.evaluate(() => { const h = Array.from(document.querySelectorAll("#sim-root .sim-handle")).find(h => !h.hidden && h.getClientRects().length), b = h.getBoundingClientRect();
      return { v: Array.from(document.querySelectorAll("#sim-root input[type=range]")).map(i => i.value).join(","), y: scrollY, x0: b.left + b.width / 2, y0: b.top + b.height / 2, sw: h.classList.contains("is-dragging") }; });
    await p.evaluate(() => scrollTo(0, 0)); await p.waitForTimeout(150);
    const a = await look(); await swipe(a.x0 + 34, a.y0 + 20, 0, -130);
    const b = await look(); await p.waitForTimeout(400); const c = await look();
    ok(b.y - a.y > 60 && b.v === a.v && Math.abs((c.x0 - a.x0)) < 2, "從擺錘旁邊往上滑：頁面捲了，角度沒變，也沒有自己擺起來", "捲 " + Math.round(b.y - a.y) + " px，" + a.v + " → " + b.v);
    await p.evaluate(() => scrollTo(0, 0)); await p.waitForTimeout(150);
    const d = await look(); await swipe(d.x0 + 30, d.y0 + 16, 40, 2); const e = await look();
    ok(e.v !== d.v && e.y === d.y, "橫著拖：抓得到擺錘，頁面不捲", d.v + " → " + e.v);
    ok(!p.errors.length, "沒有 JS 錯誤", p.errors.slice(0, 2).join(" | "));
    await p.context().close();
  }

  section("學習單的格子圖");
  {
    // 軸名最長的幾張：名字要整個在圖裡（CSS 的 text-anchor 會蓋過屬性，曾經兩頭都被切掉）
    const p = await open("/p/worksheet-photoelectric.html", { viewport: { width: 820, height: 1160 }, wait: 300 }), cut = [];
    for (const f of ["p/worksheet-photoelectric", "p/worksheet-parallel-plate-capacitor", "ja/p/worksheet-photoelectric"]) {
      await p.goto(base + "/" + f + ".html");
      cut.push(...await p.evaluate(() => Array.from(document.querySelectorAll(".sheet-plot text")).filter(t => { const a = t.getBoundingClientRect(), b = t.ownerSVGElement.getBoundingClientRect(); return a.left < b.left - 0.5 || a.right > b.right + 0.5; }).map(t => t.textContent)));
    }
    ok(!cut.length, "軸的名字沒有被切掉", cut.join("、"));
    await p.context().close();
  }

  section("看不到的圖表不畫");
  {
    // 「動手」這一步圖表是收起來的，以前照樣每一格重畫
    const p = await open("/index.html#iv-measurement?step=use", { wait: 2200, init: `window.__n = { chart: 0, stage: 0 }; { const P = CanvasRenderingContext2D.prototype, own = P.fillText;
      P.fillText = function () { window.__n[this.canvas.closest(".sim-chart") ? "chart" : "stage"] += 1; return own.apply(this, arguments); }; }` });
    const count = () => p.evaluate(() => new Promise(done => { window.__n = { chart: 0, stage: 0 }; setTimeout(() => done(window.__n), 700); }));
    const hidden = await count();
    ok(hidden.chart === 0 && hidden.stage > 0, "動手時實驗台在動，看不到的圖表一個字都不寫", JSON.stringify(hidden));
    await p.evaluate(() => Array.from(document.querySelectorAll(".path-bar button")).find(b => /看懂/.test(b.textContent)).click()); await p.waitForTimeout(300);
    const shown = await p.evaluate(() => Array.from(document.querySelectorAll("#sim-root .sim-chart canvas")).filter(c => c.offsetParent).map(c => { const d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < d.length; i += 4 * 101) if (d[i] > 200) n += 1; return n / (d.length / 404); }));
    ok(shown.length > 0 && shown.every(v => v > 0.3), "換到「看懂」，圖表馬上補畫出來", shown.map(v => v.toFixed(2)).join("、"));
    ok(!p.errors.length, "沒有 JS 錯誤", p.errors.slice(0, 2).join(" | "));
    await p.context().close();
  }

  /* ------------------------------------------------------------------ */
  section("自訂實驗室：閒置時不空轉");
  {
    const p = await open("/lab.html", { wait: 2600, init: `
      window.__frames = 0;
      (function () { const o = CanvasRenderingContext2D.prototype.setTransform;
        CanvasRenderingContext2D.prototype.setTransform = function () { if (this.canvas && this.canvas.id === "lab-canvas") window.__frames++; return o.apply(this, arguments); }; })();` });
    const frames = async ms => { await p.evaluate(() => { window.__frames = 0; }); await p.waitForTimeout(ms); return p.evaluate(() => window.__frames); };
    const idle = await frames(2000);
    ok(idle >= 2 && idle <= 8, "放著不動時每 0.5 秒才重畫一次（以前每秒 60 次）", idle + " 格／2 秒");
    await p.click("#lab-examples-btn");
    await p.click("#lab-examples button >> nth=1"); await p.mouse.move(5, 300); await p.waitForTimeout(400);
    await p.keyboard.press("Space");
    const running = await frames(1000);
    ok(running >= 40, "按播放就恢復每一格都畫", running + " 格／1 秒");
    await p.keyboard.press("Space"); await p.waitForTimeout(1900);
    const paused = await frames(2000);
    ok(paused <= 8, "暫停 1.5 秒後又回到保險頻率", paused + " 格／2 秒");
    ok(!p.errors.length, "沒有 JS 錯誤", p.errors.slice(0, 2).join(" | "));
    await p.context().close();
  }

  /* ------------------------------------------------------------------ */
  section("自訂實驗室自動存檔");
  {
    const share = Buffer.from(JSON.stringify({ items: [{ id: "i1", type: "ball", x: 300, y: 100 }] })).toString("base64url");
    const p = await open("/lab.html#lab=" + share, { init: `localStorage.setItem("pl-lab-v1", '{"items":[]}')` });
    const result = await p.evaluate(async () => {
      const app = window.PhysicsLabLabApp, key = "pl-lab-v1";
      const hide = () => window.dispatchEvent(new Event("pagehide"));
      const shared = app.state.items.length === 1;
      app.play(); app.play(); app.addItem("ball", 100, 100); app.reset(); hide();
      const intact = shared && JSON.parse(localStorage.getItem(key)).items.length === 0;
      app.loadPreset(0); app.loadPreset(1);
      const snapshot = app.serialize();
      app.play(); app.state.items[0].x += 100; hide();
      const saved = localStorage.getItem(key) === snapshot;
      localStorage.setItem(key, '{"items":[]}'); // 另一分頁後來的編輯
      app.play(); app.reset(); hide();
      await new Promise(resolve => setTimeout(resolve, 500));
      const clean = JSON.parse(localStorage.getItem(key)).items.length === 0;
      app.addItem("ball", 300, 100);
      const edited = app.serialize();
      app.play(); app.play(); app.addItem("ball", 200, 100);
      Object.defineProperty(document, "hidden", { configurable: true, value: true });
      document.dispatchEvent(new Event("visibilitychange"));
      delete document.hidden;
      return { intact, saved, clean, paused: localStorage.getItem(key) === edited };
    });
    ok(result.intact, "試玩、暫停、重設分享連結不覆蓋本機實驗");
    ok(result.saved, "編輯後立刻播放、離頁會保存最後一次編輯，不存播放中的座標");
    ok(result.clean, "已存檔後的離頁或舊計時器不覆蓋其他分頁的更新");
    ok(result.paused, "分頁隱藏時保存播放前的編輯，不存暫停中的臨時變更");
    const pending = await p.evaluate(() => {
      const app = window.PhysicsLabLabApp;
      const set = Storage.prototype.setItem;
      Storage.prototype.setItem = function (key, value) {
        if (key === "pl-lab-v1") throw new DOMException("full", "QuotaExceededError");
        return set.call(this, key, value);
      };
      window.restoreStorage = () => { Storage.prototype.setItem = set; };
      app.loadPreset(0);
      return app.serialize();
    });
    await p.waitForTimeout(500);
    ok(await p.locator("#lab-toast").isVisible() && /下載實驗檔/.test(await p.locator("#lab-toast").textContent()), "自動存檔失敗時提示下載備份");
    await p.click("#lab-file-btn");
    const [file] = await Promise.all([p.waitForEvent("download"), p.click('[data-act="export"]')]);
    ok(fs.readFileSync(await file.path(), "utf8") === pending, "儲存空間已滿仍能下載最新編輯");
    const retried = await p.evaluate(() => {
      window.restoreStorage();
      document.dispatchEvent(new Event("visibilitychange"));
      return localStorage.getItem("pl-lab-v1");
    });
    ok(retried === pending && !p.errors.length, "切回分頁後重試尚未寫入的存檔", p.errors.join(" | "));
    await p.context().close();
  }

  /* ------------------------------------------------------------------ */
  section("自訂實驗室讀檔");
  {
    const scene = { v: 1, seq: 3, items: [{ id: "i1", type: "ball", x: 300, y: 100, a: 0, p: { m: 0, r: -5 } }, { id: "i2", type: "constructor", x: 1, y: 1 }], wires: [] };
    const p = await open("/lab.html", { init: `localStorage.setItem("pl-lab-v1", ${JSON.stringify(JSON.stringify(scene))})` });
    await p.click("#lab-play"); await p.waitForTimeout(700);
    const items = await p.evaluate(() => window.PhysicsLabLabApp.state.items.map(i => [i.x, i.y, i.p.m, i.p.r]));
    ok(!p.errors.length && items.length === 1 && items[0].every(n => typeof n === "number" && isFinite(n)) && items[0][2] > 0 && items[0][3] > 0,
      "質量 0、半徑 −5 的器材夾回合法範圍，播放後座標仍是有限的數", JSON.stringify(items));
    await p.context().close();
  }

  /* ------------------------------------------------------------------ */
  section("離線");
  {
    const p = await open("/index.html", { sw: true });
    await p.waitForFunction(() => navigator.serviceWorker && navigator.serviceWorker.controller, null, { timeout: 15000 }).catch(() => {});
    await p.waitForTimeout(1200);
    const ctx = p.context();
    await ctx.setOffline(true);
    const p2 = await ctx.newPage();
    await p2.goto(base + "/p/pendulum.html").catch(() => {}); await p2.waitForTimeout(500);
    const off = await p2.evaluate(() => ({ home: !!document.querySelector("#home-view"), text: document.body.innerText, link: (document.querySelector("a") || {}).href || "" }));
    ok(!off.home && /沒有網路/.test(off.text) && off.link === base + "/", "沒存過的頁面顯示離線說明，不是套錯路徑的首頁", off.text.slice(0, 20));
    const p3 = await ctx.newPage();
    await p3.goto(base + "/index.html?utm=x#pendulum").catch(() => {}); await p3.waitForTimeout(1500);
    const v = await p3.evaluate(() => ({ styled: getComputedStyle(document.body).fontFamily.indexOf("Times") < 0, problem: !!document.querySelector("#sim-root .sim-problem"), text: (document.querySelector("#sim-root") || {}).textContent || "" }));
    ok(v.styled && v.problem && /沒有網路/.test(v.text), "首頁帶查詢字串離線也開得起來；沒存過的實驗說明是離線", v.text.slice(0, 30));
    await ctx.close();
  }

  /* ------------------------------------------------------------------ */
  section("離線：全部存起來之後，換語言、網站更新都不會不見");
  {
    const p = await open("/index.html", { sw: true });
    const ctx = p.context();
    const until = async (page, fn, ms) => { for (let t = 0; t < (ms || 20000); t += 200) { if (await page.evaluate(fn).catch(() => false)) return true; await page.waitForTimeout(200); } return false; };
    const ready = page => until(page, () =>
      navigator.serviceWorker.controller?.scriptURL === new URL("sw.js", location.href).href &&
      !!document.querySelector("#offline-progress-fill").style.width);
    await ready(p);
    const card = page => page.evaluate(() => ({ btn: document.querySelector("#btn-cache-all").textContent, off: document.querySelector("#btn-cache-all").disabled, status: document.querySelector("#offline-status").textContent, note: document.querySelector("#offline-progress-text").textContent }));
    const save = async page => {
      await page.evaluate(() => document.querySelector("#btn-cache-all").click());
      await until(page, () => {
        const btn = document.querySelector("#btn-cache-all");
        return btn.disabled ? /已下載完成|ダウンロード完了/.test(btn.textContent) : /重試|もう一度試す/.test(btn.textContent);
      });
      return card(page);
    };

    broken = /\/experiments\/(waves|shm)\.js$/;
    let c = await save(p);
    const count = c.note.match(/(\d+) \/ (\d+)/);
    ok(count && count[2] - count[1] === 2 && /尚未全部下載/.test(c.status) && c.btn === "重試" && !c.off, "漏了兩個檔案就照實說，按鈕可以再按", c.note);
    broken = null;
    c = await save(p);
    ok(c.btn === "已下載完成" && c.off && /全部實驗都可以離線/.test(c.status), "再按一次，全部存好", c.status);

    const removed = await p.evaluate(async () => {
      const build = window.PhysicsLabSite.build;
      const cache = await caches.open("physics-lab-" + build);
      const deleted = await cache.delete("js/experiments/shm.js?v=" + build);
      document.querySelector("#btn-cache-all").closest("details").open = true;
      return deleted && !!await cache.match("offline-ready?v=" + build);
    });
    const missing = await until(p, () => !document.querySelector("#btn-cache-all").disabled);
    ok(removed && missing && (await save(p)).off, "留著完成記號但少了一個檔案，打開卡片就能發現並補下載");

    // 斷網，開一個從來沒打開過的實驗與關卡版
    const offline = async (dir = "") => {
      await ctx.setOffline(true);
      const a = await ctx.newPage(); await a.goto(base + dir + "/index.html#circuit-sandbox").catch(() => {});
      const lab = await until(a, () => !!document.querySelector("#sim-root canvas"), 8000);
      const b = await ctx.newPage(); await b.goto(base + dir + "/duo/").catch(() => {});
      const duo = await until(b, () => document.querySelectorAll(".unit").length === 12, 8000);
      await a.close(); await b.close(); await ctx.setOffline(false);
      return lab && duo;
    };
    const ja = await ctx.newPage();
    await ja.goto(base + "/ja/");
    await ready(ja);
    c = await card(ja);
    ok(c.btn === "全実験をダウンロード" && !c.off, "日文版沒下載過，就不說下載過了", c.btn);
    ok(await offline(), "打開過日文版之後斷網，中文版的實驗和關卡版還是打得開");
    c = await save(ja);
    ok(c.btn === "ダウンロード完了" && c.off, "日文版可獨立下載", c.status);

    release = "29990101-0000";
    await p.goto(base + "/index.html");
    const swapped = await until(p, async () => { const k = await caches.keys(); return k.includes("physics-lab-29990101-0000") && !k.some(x => /^physics-lab-2\d{7}-/.test(x) && !/29990101/.test(x)); }, 40000);
    await ready(p);
    c = await card(p);
    ok(swapped && c.btn === "已下載完成" && c.off && await offline(), "網站更新之後不必再按一次，斷網一樣打得開", c.btn);
    await ja.goto(base + "/ja/");
    await ready(ja);
    c = await card(ja);
    ok(c.btn === "ダウンロード完了" && c.off && await offline("/ja"), "日文版更新後同樣自動補齊，斷網一樣打得開", c.btn);
    await ja.close();
    release = null;
    ok(!p.errors.length, "整段沒有例外", p.errors.join(" | "));
    await ctx.close();
  }

  await browser.close();
  server.close();
  console.log("\n通過 " + pass + " 項，失敗 " + fail + " 項");
  process.exit(fail ? 1 : 0);
})().catch(err => { console.error(err); process.exit(1); });
