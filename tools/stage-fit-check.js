/*
 * stage-fit-check.js — 教師演示版「一頁不捲動」的瀏覽器實測
 *
 * 用法（專案根目錄，需要 Playwright）：
 *   node tools/stage-fit-check.js                 # 1280×720、1366×768、1920×1080
 *   node tools/stage-fit-check.js 1366x768        # 只跑一種尺寸
 *   node tools/stage-fit-check.js 1366x768 solenoid-field,lens   # 只看這幾個實驗
 *   node tools/stage-fit-check.js 1280x720 --guided --ja  # 分步講解揭曉後的版面
 *
 * 逐一打開每個實驗，檢查：整頁不捲動、右欄每個分頁都放得下、畫布卡沒有被撐破；
 * 順便確認實驗真的畫得出來：沒有「模擬載入失敗」、畫布不是一片空白（2026-12 加：
 * 引擎包在 ctx.fill 外面的那一層傳錯參數，五個實驗只剩背景，Node 裡的測試用假畫布，看不出來）。
 * 不放在 tools/tests/ 是因為那裡的測試都在 Node 的 DOM 替身裡跑，這支需要真的瀏覽器。
 */
const http = require("http");
const fs = require("fs");
const path = require("path");
let chromium;
try { ({ chromium } = require("playwright")); } catch (e) {
  console.error("需要 Playwright：npm i -D playwright（或全域安裝）");
  process.exit(2);
}

const ROOT = path.resolve(__dirname, "..");
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png" };
const server = http.createServer((req, res) => {
  const file = path.normalize(path.join(ROOT, decodeURIComponent(req.url.split("?")[0])));
  // 要比對到路徑分隔符號：只用 startsWith(ROOT) 的話，隔壁叫 senior-science-xxx 的資料夾也會被放行
  if (!(file + path.sep).startsWith(ROOT + path.sep) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { "Content-Type": TYPES[path.extname(file)] || "application/octet-stream" });
  fs.createReadStream(file).pipe(res);
});

const guided = process.argv.includes("--guided"), ja = process.argv.includes("--ja");
const given = process.argv.slice(2).filter(s => !["--guided","--ja"].includes(s)), isSize = s => /^\d+x\d+$/.test(s);
const only = given.filter(s => !isSize(s)).join(",").split(",").filter(Boolean);
const query = guided ? "?guide=step&teach=1" : "";
const sizes = (given.some(isSize) ? given.filter(isSize) : ["1280x720", "1366x768", "1920x1080"]).map(s => s.split("x").map(Number));

async function check(browser, base, w, h) {
  let page = null;
  const open = async (id, listen) => {
    if (page) await page.close();
    page = await browser.newPage({ viewport: { width: w, height: h } });
    if (listen) listen(page);
    await page.route(/^https?:\/\/(?!127\.0\.0\.1)/, r => r.abort());
    await page.addInitScript(() => { sessionStorage.setItem("pl-teacher-stage", "1"); localStorage.setItem("pl-demo-mode", "1"); });
    await page.goto(base + (ja ? "/ja" : "") + "/index.html#" + id + query);
    await page.waitForTimeout(1200);
  };
  await open("uniform-accel");
  const ids = await page.evaluate(only => window.PhysicsLabCurriculum.modules.flatMap(m => m.experiments.map(e => e.id)).filter(id => !only.length || only.includes(id)), only);
  if (!ids.length || only.some(id => !ids.includes(id))) throw Error("請檢查實驗代號");
  const bad = [];
  let fault = "";
  const listen = p => {
    p.on("pageerror", e => { fault = e.message; });
    p.on("console", m => {
      if (/^Stage canvas resize|模擬載入失敗/.test(m.text()))
        fault = m.text().split("\n")[0].slice(0, 190);
    });
  };
  listen(page);
  for (let i = 0; i < ids.length; i++) {
    fault = "";
    // 每 20 個換一個分頁：大量畫布累積在無頭瀏覽器裡會把行程撐垮
    if (i % 20 === 0) { await open(ids[i], listen); }
    else {
      await page.evaluate(route => { location.hash = "#" + route; }, ids[i] + query);
      // 實驗程式是延遲載入的：等這個實驗真的建好（較大的檔案要一秒左右），再給排版一點時間
      await page.waitForFunction(id => { const r = document.querySelector("#sim-root"); return r && r.dataset.simId === id && r.querySelector(".stage-side"); }, ids[i], { timeout: 8000 }).catch(() => {});
      await page.waitForTimeout(500);
    }
    const r = await page.evaluate(async guided => {
      const raf = () => new Promise(res => requestAnimationFrame(() => requestAnimationFrame(res)));
      const side = document.querySelector(".stage-side");
      if (!side) return { missing: true };
      const moments = [...document.querySelectorAll(".moment-jump")];
      if (!moments.length) return { missing: "沒有教師演示節點" };
      if (guided) {
        const tabs = [...document.querySelectorAll(".guide-tab")], main = document.querySelector(".guide-main");
        if (tabs.length < 3 || !main) return { missing: "沒有分步講解" };
        for (let k = 1; k < tabs.length; k++) {
          if (Array.from(document.querySelectorAll(".guide-boards [data-board-invite]")).filter(a=>a.checkVisibility()).length !== 3)
            return { missing: "缺少教師解圖節點" };
          tabs[k].click();
          await raf();
          main.click();
          await raf();
          const visual = document.querySelector(".sim-visual-panel");
          if (visual.scrollHeight > visual.clientHeight + 2) return { missing: "第 " + k + " 步畫布超出 " + (visual.scrollHeight - visual.clientHeight) };
          if (k === tabs.length - 1 && !document.querySelector(".guide-handoff [data-field-invite]")?.checkVisibility()) return { missing: "沒有情境應用入口" };
        }
      } else {
        moments[Math.floor(moments.length / 2)].click();
        await new Promise(res => setTimeout(res, 200));
        await raf();
        if (!document.querySelector(".moments-note")?.checkVisibility()) return { missing: "節點沒有講解" };
      }
      // 內容長高時程式會自己重排（最慢一秒）；電腦忙的時候晚一點才排好，等它一下，最後還放不下才算
      const excess = async () => { let v = side.scrollHeight - side.clientHeight; for (let k = 0; v > 2 && k < 14; k++) { await new Promise(res => setTimeout(res, 150)); v = side.scrollHeight - side.clientHeight; } return v; };
      let over = await excess();
      const tabs = Array.from(side.querySelectorAll(".stage-tab")).filter(t => !t.hidden && !t.parentNode.hidden);
      for (const t of tabs) { t.click(); await raf(); await new Promise(res => setTimeout(res, 150)); over = Math.max(over, await excess()); }
      if (tabs[0]) tabs[0].click();
      const vis = document.querySelector(".sim-visual-panel");
      // A thrown paint operation can leave just the background on canvas
      // and a stale input layer at its previous size.
      const plane = vis?.querySelector(".sim-canvas-wrap > canvas.sim-canvas");
      const tools = vis?.querySelector(".sim-canvas-wrap > .sim-tool-host");
      if (plane && tools?.offsetHeight && (
        Math.abs(tools.offsetHeight - plane.offsetHeight) > 2 ||
        Math.abs(tools.offsetWidth - plane.offsetWidth) > 2
      )) return {missing: "測量工具與實驗圖尺寸不一致"};
      // 畫布上至少要有東西：抽樣看亮度的起伏（立體畫面看它自己的畫布，要在同一個工作裡重畫才讀得到）
      const lab = (document.querySelector("#sim-root") || {})._lab3d, st = lab && lab.on && lab.stage, cv = document.querySelector("#sim-root canvas.sim-canvas");
      const small = document.createElement("canvas"); small.width = 80; small.height = 50; const x = small.getContext("2d", { willReadFrequently: true });
      if (st) st.still(); x.drawImage(st ? st.canvas : cv, 0, 0, 80, 50);
      const d = x.getImageData(0, 0, 80, 50).data; let n = 0, a = 0, q = 0;
      for (let k = 0; k < d.length; k += 4) { const v = d[k] * 0.3 + d[k + 1] * 0.6 + d[k + 2] * 0.1; n++; a += v; q += v * v; }
      return {
        blank: Math.sqrt(q / n - (a / n) ** 2) < 3,
        page: document.scrollingElement.scrollHeight - innerHeight,
        over, left: vis ? Math.max(vis.scrollHeight - vis.clientHeight, vis.scrollWidth - vis.clientWidth) : 0,
        scroll: side.classList.contains("is-overflowing")
      };
    }, guided);
    if (fault) bad.push(ids[i] + " " + fault);
    else if (r.missing || r.blank || r.page > 0 || r.over > 2 || r.left > 2 || r.scroll) bad.push(ids[i] + " " + JSON.stringify(r));
  }
  await page.close();
  return { total: ids.length, bad };
}

(async () => {
  await new Promise(r => server.listen(0, "127.0.0.1", r));
  const base = "http://127.0.0.1:" + server.address().port;
  const browser = await chromium.launch();
  let failed = 0;
  for (const [w, h] of sizes) {
    const { total, bad } = await check(browser, base, w, h);
    console.log((bad.length ? "✗ " : "✓ ") + w + "×" + h + "：" + (total - bad.length) + " / " + total + " 個實驗畫得出來、一頁放得下");
    bad.forEach(b => console.log("    " + b));
    failed += bad.length;
  }
  await browser.close();
  server.close();
  process.exit(failed ? 1 : 0);
})();
