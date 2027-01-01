/*
 * scene3d-check.js — 立體器材的瀏覽器實測
 *
 * 用法（專案根目錄，需要 Playwright）：
 *   node tools/scene3d-check.js                          # 16 個場景 × 投影機、筆電、手機
 *   node tools/scene3d-check.js 1366x768 390x844         # 只跑這幾種尺寸（900 以上用教師版，以下用自學版）
 *   node tools/scene3d-check.js --dark --ja 1280x720        # 日文、暗色的投影畫面
 *   node tools/scene3d-check.js --shots /tmp/s 1366x768  # 順便把每個鏡位存成圖檔
 *   node tools/scene3d-check.js --only lens,gas 1366x768
 *
 * 場景的計算在 tools/tests/scene3d-test.js 驗過了；這支看的是「真的畫到螢幕上」之後才會出現的問題：
 *   · 沒有錯誤訊息、不是一片空白；
 *   · 標籤沒有疊在一起、沒有跑出畫面，解說沒有蓋住大讀數；
 *   · 切到平面圖再切回來、換到別的實驗，都不會留下東西。
 * 沒有顯示卡的機器用軟體繪圖（SwiftShader），每一格要一秒左右，整套約 10 分鐘。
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
  if (!(file + path.sep).startsWith(ROOT + path.sep) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { "Content-Type": TYPES[path.extname(file)] || "application/octet-stream" });
  fs.createReadStream(file).pipe(res);
});

const args = process.argv.slice(2).filter(a=>a!=="--ja" && a!=="--dark");
const dark = process.argv.includes("--dark");
const locale = process.argv.includes("--ja")?"/ja":"";
const opt = name => { const i = args.indexOf(name); if (i < 0) return null; const v = args[i + 1]; args.splice(i, 2); return v; };
const shots = opt("--shots"), only = (opt("--only") || "").split(",").filter(Boolean);
const sizes = (args.length ? args : ["1920x1080", "1366x768", "390x844"]).map(s => s.split("x").map(Number));
if (shots) fs.mkdirSync(shots, { recursive: true });

/* 在頁面裡執行：把目前這一格畫出來，量亮度分布、標籤位置與面板位置 */
const inspect = ([view,parts]) => {
  const st = document.querySelector("#sim-root")._lab3d.stage;
  st.showParts(parts);
  st.still(view);
  const c = document.createElement("canvas"); c.width = 96; c.height = 60;
  const x = c.getContext("2d", { willReadFrequently: true }); x.drawImage(st.canvas, 0, 0, 96, 60);
  const d = x.getImageData(0, 0, 96, 60).data; let n = 0, sum = 0, sq = 0, painted = 0;
  for (let i = 0; i < d.length; i += 4) { const a = d[i + 3] / 255, v = (0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]) * a; n++; sum += v; sq += v * v; if (a > 0.5) painted++; }
  const stage = st.box.getBoundingClientRect(), out = { sd: Math.sqrt(sq / n - (sum / n) ** 2), painted: painted / n, off: [], hit: [], cover: "" };
  const seen = e => { const s = getComputedStyle(e), r = e.getBoundingClientRect(); return s.visibility !== "hidden" && s.display !== "none" && +s.opacity > 0.2 && r.width > 1 ? r : null; };
  const tags = Array.from(st.labels.children).map(e => ({ t: e.textContent.trim(), r: seen(e) })).filter(q => q.r && q.t);
  tags.forEach((q, i) => {
    if (q.r.left < stage.left - 6 || q.r.right > stage.right + 6 || q.r.top < stage.top - 6 || q.r.bottom > stage.bottom + 6) out.off.push(q.t);
    tags.slice(i + 1).forEach(p => { const w = Math.min(q.r.right, p.r.right) - Math.max(q.r.left, p.r.left), h = Math.min(q.r.bottom, p.r.bottom) - Math.max(q.r.top, p.r.top); if (w > 2 && h > 2 && w * h > 0.35 * Math.min(q.r.width * q.r.height, p.r.width * p.r.height)) out.hit.push(q.t + " × " + p.t); });
  });
  const cap = document.querySelector(".lab3d-cap"), hero = document.querySelector(".lab3d-hero"), a = cap && seen(cap), b = hero && seen(hero);
  const overlays=[a,b,seen(st.box.querySelector(".lab3d-tip"))].filter(Boolean);
  for(const {r,t} of tags)for(const h of overlays){
    const dx=Math.min(h.right,r.right)-Math.max(h.left,r.left);
    const dy=Math.min(h.bottom,r.bottom)-Math.max(h.top,r.top);
    if(dx>1&&dy>1)out.hit.push(t+"／面板");
  }
  if (a && b && Math.min(a.right, b.right) > Math.max(a.left, b.left) && Math.min(a.bottom, b.bottom) > Math.max(a.top, b.top)) out.cover = "解說蓋住大讀數";
  if (a && (a.left < stage.left - 2 || a.right > stage.right + 2 || a.bottom > stage.bottom + 2)) out.cover = "解說跑出實驗台";
  return out;
};

(async () => {
  await new Promise(r => server.listen(0, "127.0.0.1", r));
  const base = "http://127.0.0.1:" + server.address().port;
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined, args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] })
    .catch(() => chromium.launch({ channel: "chrome", args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] }));
  let failed = 0;
  for (const [w, h] of sizes) {
    const teacher = w >= 900, bad = [];
    const page = await browser.newPage({ viewport: { width: w, height: h }, hasTouch: !teacher, isMobile: !teacher });
    const errors = []; page.on("pageerror", e => errors.push(e.message)); page.on("console", m => { if (m.type() === "error" && !/net::|Failed to load resource/.test(m.text())) errors.push(m.text().slice(0, 160)); });
    await page.route(/^https?:\/\/(?!127\.0\.0\.1)/, r => r.abort());
    await page.addInitScript(t=>localStorage.setItem("pl-theme",JSON.stringify(t)),dark?"dark":"light");
    await page.addInitScript(t => { window.PhysicsLabNoAutoplay = true; localStorage.setItem("pl-view3d", "3d"); if (t) { sessionStorage.setItem("pl-teacher-stage", "1"); localStorage.setItem("pl-demo-mode", "1"); } }, teacher);
    await page.goto(base + locale + "/index.html#pendulum", {waitUntil:"domcontentloaded",timeout:120000});
    if (await page.evaluate(()=>document.documentElement.dataset.theme)!==(dark?"dark":"light")) bad.push("主題載入錯誤");
    const ids = (await page.evaluate(() => Object.keys(window.PhysicsLabScenes))).filter(id => !only.length || only.includes(id));
    if (!ids.length || (!only.length && ids.length < 16)) bad.push("缺少場景，載入 "+ids.length+" 個");
    for (const name of only) if (!ids.includes(name)) bad.push(name+" 沒有註冊");
    let views = 0;
    for (const id of ids) {
      await page.evaluate(i => { location.hash = "#" + i; }, id);
      const up = await page.waitForFunction(i => { const r = document.querySelector("#sim-root"); return r && r.dataset.simId === i && r._lab3d && r._lab3d.stage; }, id, { timeout: 100000 }).then(() => true, () => false);
      if (!up) { bad.push(id + "：立體畫面沒有出現"); continue; }
      const list = await page.evaluate(() => document.querySelector("#sim-root")._lab3d.stage.views.map(v => [v.id, v.label]));
      if (!list.length) bad.push(id+" 沒有可檢查的鏡位");
      if (await page.evaluate(()=>!!document.querySelector(".lab3d.is-night"))!==dark) bad.push(id+" 立體光線與主題不同");
      for (const [vid, label] of list) {
        const r = await page.evaluate(inspect, [vid,false]); views++;
        const labeled = await page.evaluate(inspect,[vid,true]);
        r.hit.push(...labeled.hit);
        r.off.push(...labeled.off);
        const say = m => bad.push(id + "「" + label + "」：" + m);
        if (r.sd < 6) say("畫面幾乎是單一顏色（標準差 " + r.sd.toFixed(1) + "）");
        if (r.off.length) say("標籤跑出畫面：" + r.off.join("、"));
        if (r.hit.length) say("標籤疊在一起：" + r.hit.join("、"));
        if (r.cover) say(r.cover);
        if (shots) { const c = teacher ? page : await page.$("#sim-root .sim-visual-panel"); await c.screenshot({ path: path.join(shots, w + "_" + id + "_" + vid + ".jpg"), type: "jpeg", quality: 88 }); }
      }
      const back = await page.evaluate(async () => {
        const v = document.querySelector("#sim-root")._lab3d, wait = ms => new Promise(r => setTimeout(r, ms));
        v.set(false); await wait(150); const flat = document.querySelectorAll(".lab3d").length === 0 && !document.querySelector("#sim-root").classList.contains("is-3d");
        v.set(true); for (let i = 0; i < 40 && !v.stage; i++) await wait(100);
        return flat && !!v.stage && document.querySelectorAll(".lab3d").length === 1;
      });
      if (!back) bad.push(id + "：切到平面圖再切回來不對");
    }
    await page.evaluate(() => { location.hash = "#ohms"; }); await page.waitForTimeout(1500);
    if (await page.evaluate(() => document.querySelectorAll(".lab3d, .view3d-bar:not(.board-bar)").length||
      document.querySelectorAll("#sim-root[data-sim-id=ohms] .board-bar").length!==1))
      bad.push("換到歐姆定律後舊立體場景沒有清乾淨，或新器材無法使用");
    errors.forEach(e => bad.push("錯誤訊息：" + e));
    console.log((bad.length ? "✗ " : "✓ ") + (dark?"暗色 ":"亮色 ") + w + "×" + h + (teacher ? "（教師版）" : "（自學版）") + "  " + ids.length + " 個場景、" + views + " 個鏡位" + (bad.length ? "，" + bad.length + " 個問題" : ""));
    bad.forEach(b => console.log("    " + b));
    failed += bad.length;
    await page.close();
  }
  await browser.close(); server.close();
  process.exit(failed ? 1 : 0);
})();
