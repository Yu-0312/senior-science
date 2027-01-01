#!/usr/bin/env node
/*
 * build-static.js — 產生可被搜尋引擎索引的靜態頁面
 *
 * 要解決的問題：
 * 整個網站的內容都由 JavaScript 在執行期生成，因此爬蟲抓到的首頁字面上
 * 寫著「0 個實驗主題、0 個互動模擬、搜尋結果共 0 筆」。245 個實驗的名稱、
 * 概念與公式一個字都不在 HTML 裡，等於這些內容對搜尋引擎完全不存在。
 * 一位老師 Google「單擺 測 重力加速度 模擬」永遠找不到這個網站。
 *
 * 這支腳本在部署前跑一次，產生：
 *   p/<實驗 id>.html   每個實驗一頁，含標題、概念、公式、學習重點（純 HTML）
 *   experiments.html   全部實驗的總索引，依模組分組
 *   sitemap.xml        供搜尋引擎抓取
 *   robots.txt         開放索引
 *
 * 靜態頁不是模擬本身，而是「這個實驗在講什麼」的可讀說明，
 * 頁面上再導向互動版本。這也順便解決了分享連結時對方看到什麼的問題。
 *
 * 用法：node tools/build-static.js
 */
"use strict";

const fs = require("fs");
const path = require("path");
const vm = require("vm");

const ROOT = path.resolve(__dirname, "..");
const OUT_DIR = path.join(ROOT, "p");
// 日文版由 build-ja 在獨立的輸出目錄裡跑同一支腳本，那裡沒有 build-ja.js。
const zh = fs.existsSync(path.join(ROOT, "tools", "build-ja.js"));
const PAGE_LANG = zh ? "zh-Hant" : "ja";

/* ---------------------------------------------------------------------------
   載入課程資料
   curriculum 系列檔案是瀏覽器腳本，這裡用最小的 window 代墊直接執行它們，
   避免課程資料在兩個地方各維護一份而失去同步。
   --------------------------------------------------------------------------- */
function loadCurriculum() {
  const sandbox = { window: {}, document: { documentElement: {}, createElement: () => ({}) }, console };
  sandbox.window.window = sandbox.window;
  sandbox.self = sandbox.window;
  vm.createContext(sandbox);

  const files = [
    "js/site-config.js",
    "js/missions/instruments.js",
    "js/missions/field-index.js",
    "js/curriculum.js",
    "js/advanced-curriculum.js",
    "js/comprehensive-curriculum.js",
    "js/extension-registry.js",
    "js/open-curriculum.js",
    "js/school-curriculum.js",
    "js/exam-curriculum.js",
    "js/question-bank.js"
  ].concat(fs.readdirSync(path.join(ROOT, "js/questions")).sort().map(f => "js/questions/" + f));
  for (const file of files) {
    const full = path.join(ROOT, file);
    if (!fs.existsSync(full)) continue;
    // site-config.js 會碰 document.head，這裡給個空殼即可
    sandbox.document.head = { appendChild() {} };
    vm.runInContext(fs.readFileSync(full, "utf8"), sandbox, { filename: file });
  }
  return {
    curriculum: sandbox.window.PhysicsLabCurriculum,
    site: sandbox.window.PhysicsLabSite || {},
    qbank: sandbox.window.PhysicsLabQuestionBank || {},
    instruments: sandbox.window.PhysicsLabVolumes || new Map(),
    fieldIndex: sandbox.window.PhysicsFieldIndex,
    scenes: loadScenes()
  };
}

/*
 * 立體器材的文案（想一想的問題、解答、每個鏡位要看什麼）直接從場景檔拿。
 * 場景檔開頭只登記資料，真正搭器材的 build() 不會被呼叫，所以用空殼就跑得起來。
 */
function loadScenes() {
  const dir = path.join(ROOT, "js/lab3d"), found = {};
  if (!fs.existsSync(dir)) return found;
  const blank = new Proxy(function () { return blank; }, { get: (t, k) => (k === Symbol.toPrimitive ? () => 0 : blank), apply: () => blank, construct: () => blank });
  const sandbox = { THREE: blank, document: blank, console, PhysicsLab: { fmt: String, el: blank, lab3d: { scene: (id, def) => { found[id] = def; }, scenes: {}, parts: blank } } };
  sandbox.window = sandbox.self = sandbox;
  vm.createContext(sandbox);
  fs.readdirSync(dir).filter(f => /^scenes-.+\.js$/.test(f)).sort()
    .forEach(f => vm.runInContext(fs.readFileSync(path.join(dir, f), "utf8"), sandbox, { filename: f }));
  return found;
}

/* ---------------------------------------------------------------------------
   工具
   --------------------------------------------------------------------------- */
const escapeHtml = s => String(s == null ? "" : s)
  .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
  .replace(/"/g, "&quot;").replace(/'/g, "&#39;");

/* 公式：js/formula.js 把 LaTeX 排成 HTML（rich）和純文字（plain，給報讀器），和實驗頁用同一支 */
const FORMULA = require(path.join(__dirname, "..", "js", "formula.js"));

/* 下標：重點、題目和標籤裡的 V_A、h_min 換成真的下標，和實驗頁（sim-core.js 的 subscripts）同一個寫法 */
const { SUB, minus } = require("../js/formula.js");      // 下標和負號的規則和實驗頁同一份
const subscripts = html => html.replace(/(<svg[\s\S]*?<\/svg>|<script[\s\S]*?<\/script>|<[^>]*>)|[^<]+/g, (all, tag) => tag || minus(all).replace(SUB, (m, a, b) => a + "<sub>" + b.replace(/^\(|\)$/g, "") + "</sub>"));

/*
 * 社群分享預覽圖（og:image）。LINE、Facebook、Discord 分享連結時顯示的那張卡片；
 * 以前全站沒有，分享出去只有一行灰字。網址必須是絕對網址，所以在 main() 依 siteUrl 設定。
 */
let OG_IMAGE = "";

function layout(site, o) {
  // 從本站網址取相對頁名，保留部署在子目錄時的共同前綴。
  const root = zh ? site.siteUrl : new URL("../", site.siteUrl).href;
  const page = o.canonical.slice(site.siteUrl.length);
  const zhUrl = escapeHtml(root + page), jaUrl = escapeHtml(root + "ja/" + page);
  return `<!DOCTYPE html>
<html lang="${PAGE_LANG}">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${escapeHtml(o.title)}</title>
<meta name="description" content="${escapeHtml(o.description)}" />
<link rel="canonical" href="${escapeHtml(o.canonical)}" />
<link rel="alternate" hreflang="zh-Hant" href="${zhUrl}" />
<link rel="alternate" hreflang="ja" href="${jaUrl}" />
<link rel="alternate" hreflang="x-default" href="${zhUrl}" />
<meta property="og:type" content="article" />
<meta property="og:title" content="${escapeHtml(o.title)}" />
<meta property="og:description" content="${escapeHtml(o.description)}" />
<meta property="og:locale" content="${zh ? "zh_TW" : "ja_JP"}" />
<meta property="og:url" content="${escapeHtml(o.canonical)}" />
<meta property="og:site_name" content="物理實驗室" />
${OG_IMAGE ? `<meta property="og:image" content="${escapeHtml(OG_IMAGE)}" />
<meta property="og:image:width" content="1200" />
<meta property="og:image:height" content="630" />
<meta name="twitter:card" content="summary_large_image" />
` : ""}<meta name="theme-color" content="#13171c" media="(prefers-color-scheme: dark)" />
<meta name="theme-color" content="#eef2f8" media="(prefers-color-scheme: light)" />
<meta name="color-scheme" content="dark light" />
<link rel="icon" type="image/svg+xml" href="${o.base}icons/icon.svg?v=${o.build}" />
<link rel="apple-touch-icon" href="${o.base}icons/icon-192.png?v=${o.build}" />
${(o.css || []).map(f => `<link rel="stylesheet" href="${o.base}${f}?v=${o.build}" />\n`).join("")}<link rel="stylesheet" href="${o.base}css/style.css?v=${o.build}" />
<script>
(function () {
  try {
    var saved = JSON.parse(localStorage.getItem("pl-theme"));
    // 與首頁一致：第一次造訪預設亮色（以前這裡跟作業系統走，深色系統的人
    // 從搜尋結果進說明頁是深色、點進互動版又變亮色，像是兩個不同的網站）
    if (saved !== "light" && saved !== "dark") saved = "light";
    document.documentElement.setAttribute("data-theme", saved);
  } catch (e) { document.documentElement.setAttribute("data-theme", "light"); }
})();
</script>
${o.catalog ? '<script defer src="js/missions/inquiry-index.js?v=' + o.build + '"></script>\n' +
  '<script defer src="js/catalog-filter.js?v=' + o.build + '"></script>\n' : ""}
${o.sheet ? '<script defer src="../js/sheet.js?v=' + o.build + '"></script>\n' : ""}
${o.jsonLd ? '<script type="application/ld+json">' + JSON.stringify(o.jsonLd) + "</script>\n" : ""}</head>
<body class="static-page">
<header class="license-topbar">
  <a class="license-home" href="${o.base}index.html"><img class="license-home-mark" src="${o.base}icons/icon.svg?v=${o.build}" width="30" height="30" alt="">物理實驗室</a>
  <div class="license-topbar-actions">
    <a class="license-toplink" href="${o.base}experiments.html">全部實驗</a>
    <a class="license-toplink" href="${o.base}missions.html">立體實作</a>
    <a class="license-toplink" href="${o.base}licensing.html">授權</a>
  </div>
</header>
<main class="license-page${o.catalog ? ' all-experiments' : o.sheet ? ' sheet-page' : ''}">
${subscripts(o.body)}
</main>
</body>
</html>
`;
}

/* ---------------------------------------------------------------------------
   單一實驗頁
   --------------------------------------------------------------------------- */
function imageOf(exp, site, base = "") {
  if (!site.instruments.has(exp.id)) return "";
  const src = base + (zh ? "" : "../") + "icons/benches/" + encodeURIComponent(exp.id) + ".webp?v=" + site.build;
  return `<img class="index-art" src="${src}" width="640" height="320" alt="" loading="${base?"eager":"lazy"}" decoding="async">`;
}
function experimentPage(exp, mod, moduleIndex, site, prev, next, scene, scope) {
  const description = (exp.concept || "").slice(0, 150);
  const canonical = site.siteUrl + "p/" + exp.id + ".html";
  const appUrl = "../index.html#" + encodeURIComponent(exp.id);

  const points = (exp.points || [])
    .map(p => `      <li>${escapeHtml(p)}</li>`).join("\n");

  // 有立體器材的實驗：把「想一想」和換個角度要看的重點寫出來，還沒打開模擬也讀得到
  const solid = !scene ? "" : `
  <section class="license-section">
    <h2>立體器材</h2>
    <p>這個實驗的器材可以用手轉，也可以直接切換角度：</p>
    <ul>
${scene.views.filter(v => v.say).map(v => `      <li><strong>${escapeHtml(v.label)}</strong>　${escapeHtml(v.say)}</li>`).join("\n")}
    </ul>
    <details class="static-think">
      <summary>想一想：${escapeHtml(scene.question)}</summary>
      <p>${escapeHtml(scene.answer)}</p>
    </details>
  </section>
`;

  const art = imageOf(exp, site, "../");
  const portrait = !art ? "" : `<a class="instrument-cover" href="../missions.html?view=3d#${escapeHtml(exp.id)}/studio">
    ${art}
    <span>${escapeHtml(site.instruments.get(exp.id))}</span><b>${"立體實作 ↗"}</b>
  </a>`;
  const body = `  <div class="experiment-intro"><div>
  <p class="license-kicker">模組${escapeHtml(mod.no)} · ${escapeHtml(mod.title)}</p>
  <h1>${escapeHtml(exp.title)}</h1>
  <p class="license-lead">${escapeHtml(exp.concept)}</p>
  <div class="license-meta">
    ${(scope ? [scope.label].concat(scope.books) : [mod.track]).map(t => `<span>${escapeHtml(t)}</span>`).join("\n    ")}
    <span>互動模擬</span>${scene ? "\n    <span>立體器材</span>" : ""}
    <span>繁體中文</span>
  </div>
  <div class="experiment-links">
    <a class="static-cta" href="${escapeHtml(appUrl)}?study=1">${"開始自學"}</a>
    <a href="${escapeHtml(appUrl)}?teach=1">${"教師演示"}</a>
    <a href="../duo/index.html#${escapeHtml(exp.id)}">${"關卡挑戰"}</a>
  </div>
  </div>${portrait}</div>

  <section class="license-section">
    <h2>會用到的公式</h2>
    <p class="static-formula">${FORMULA.rich(exp.formula)}</p>
  </section>

  <section class="license-section">
    <h2>學習重點</h2>
    <ul>
${points}
    </ul>
  </section>
${solid}
  <section class="license-section">
    <h2>動手操作</h2>
    <p>這個實驗有可以直接操作的模擬：調參數、用碼錶和量角器量測、記錄資料，並自動作圖求出物理量。</p>
    <div class="license-cta">
      <a class="static-cta" href="${escapeHtml(appUrl)}">開啟「${escapeHtml(exp.title)}」互動模擬</a>
      <a href="worksheet-${escapeHtml(exp.id)}.html">互動學習單</a>
    </div>
  </section>

  <nav class="license-section static-nav">
    ${prev ? `<a href="${escapeHtml(prev.id)}.html">← ${escapeHtml(prev.title)}</a>` : "<span></span>"}
    ${next ? `<a href="${escapeHtml(next.id)}.html">${escapeHtml(next.title)} →</a>` : "<span></span>"}
  </nav>`;

  return layout(site, {
    title: exp.title + "｜物理實驗室 · " + mod.title,
    description: description,
    canonical, base: "../", build: site.build, css: ["css/formula.css"],
    body,
    jsonLd: {
      "@context": "https://schema.org",
      "@type": "LearningResource",
      name: exp.title,
      description: exp.concept,
      inLanguage: PAGE_LANG,
      learningResourceType: "互動模擬",
      educationalLevel: scope && scope.books.length ? scope.books.join("、") : mod.track,
      isAccessibleForFree: true,
      license: "https://creativecommons.org/licenses/by-nc-sa/4.0/",
      url: canonical
    }
  });
}

/* ---------------------------------------------------------------------------
   學習單（可列印）
   老師最需要的不是再一個網站，而是一張能印出來帶進教室的紙。
   正面做實驗、背面寫題目，兩頁 A4。要動哪個量、調哪幾個值、看哪個讀數，都來自
   tools/lab-data.json（tools/build-lab-data.js 把每個實驗真的做一次量出來的），不是通用的空表格。
   --------------------------------------------------------------------------- */
const LAB_FILE = path.join(__dirname, "lab-data.json");
const LAB = fs.existsSync(LAB_FILE) ? JSON.parse(fs.readFileSync(LAB_FILE, "utf8")) : {};
/* 冪次 → 規律怎麼說。選項固定這幾個，題目才看不出答案 */
const LAWS = [[1, "成正比"], [2, "和平方成正比"], [0.5, "和平方根成正比"], [-1, "成反比"], [-2, "和平方成反比"]];
const RARE = { "3": "和立方成正比", "4": "和四次方成正比", "-3": "和立方成反比", "-0.5": "和平方根成反比", "1.5": "平方和立方成正比" };
const amount = (v, unit) => v + (unit === "°" ? "°" : unit ? " " + unit : "");
const headed = (name, unit) => name + (unit ? "（" + unit + "）" : "");
const pickOne = list => `<p class="sheet-pick">${list.map(t => `<span><i class="sheet-box"></i>${escapeHtml(t)}</span>`).join("")}</p>`;
const blank = n => `<span class="sheet-blank" style="width:${n}em"></span>`;

/* SVG 裡沒有 <sub>：把下標那幾個字縮小往下移，後面的字再移回來 */
const axisName = (name, unit) => escapeHtml(headed(name, unit)).replace(SUB, (all, a, b, at, whole) => a + '<tspan dy="3" font-size="9">' + b + "</tspan>" + (at + all.length < whole.length ? '<tspan dy="-3">\u200b</tspan>' : ""));
/* 作圖格子：軸的名字印好，橫軸的刻度照表裡的值，縱軸留給學生自己訂 */
function plotSvg(d) {
  const W = 660, H = 300, L = 14, B = H - 34, R = W - 14, T = 24, step = 18, lines = [];
  for (let x = L; x <= R + 0.5; x += step) lines.push(`<path d="M${x} ${T}V${B}"${Math.round((x - L) / step) % 4 ? "" : ' class="is-main"'}/>`);
  for (let y = B; y >= T - 0.5; y -= step) lines.push(`<path d="M${L} ${y}H${R}"${Math.round((B - y) / step) % 4 ? "" : ' class="is-main"'}/>`);
  let ticks = "";
  if (d) {
    const xs = d.rows.map(r => r[0]), u = xs[1] - xs[0], even = xs.every((x, i) => !i || Math.abs(x - xs[i - 1] - u) < u * 1e-3), n = xs.length;
    if (even) {
      const zero = xs[0] <= u * 2.01, from = zero ? 0 : xs[0] - u, count = Math.round((xs[n - 1] - from) / u), gap = Math.floor((R - L) / step / (count + 0.5)) * step;
      if (gap >= step) for (let i = zero ? 0 : 1; i <= count; i += 1) ticks += `<text x="${L + i * gap}" y="${B + 14}">${Number((from + i * u).toPrecision(6))}</text>`;
    }
  }
  return `<svg class="sheet-plot" viewBox="0 0 ${W} ${H}" role="img" aria-label="作圖用的格子">${lines.join("")}<path class="is-axis" d="M${L} ${T - 6}V${B}H${R + 6}"/>${ticks}<text class="is-name" x="${L + 6}" y="14">${d ? axisName(d.y, d.yu) : ""}</text><text class="is-name is-x" x="${R}" y="${H - 4}">${d ? axisName(d.x, d.xu) : ""}</text></svg>`;
}

/* 找規律：問法跟著量到的關係走。回傳 [題目 HTML, 答案文字] */
function lawBlock(d) {
  const x = "「" + d.x + "」", y = "「" + d.y + "」";
  if (d.p != null) {
    const k = d.pair ? d.pair[1] / d.pair[0] : Math.abs(d.p) % 1 ? 4 : 2, times = Number(Math.pow(k, d.p).toPrecision(3)), said = LAWS.find(l => l[0] === d.p);
    const list = LAWS.map(l => l[1]); if (!said) list[1] = RARE[String(d.p)];
    return [`<p>${escapeHtml(d.pair ? x + "從 " + amount(d.pair[0], d.xu) + " 變成 " + amount(d.pair[1], d.xu) + "，是原來的 " + Math.round(k) + " 倍" : x + "變成原來的 " + k + " 倍時")}，${escapeHtml(y)}會是原來的 ${blank(4)} 倍。</p>
      <p>所以${escapeHtml(y)}和${escapeHtml(x)}的關係是：</p>
      ${pickOne(list.concat("都不是"))}`, times + " 倍，" + (said ? said[1] : RARE[String(d.p)]) + "。"];
  }
  if (d.turn) {
    const top = d.turn > 0;
    return [`<p>${escapeHtml(x)}從小調到大，${escapeHtml(y)}先 ${blank(4)} 再 ${blank(4)}。</p>
      <p>${escapeHtml(y)}最${top ? "大" : "小"}的時候，${escapeHtml(x)}大約是 ${blank(6)}${d.xu ? " " + escapeHtml(d.xu) : ""}。表裡的值不夠細，就回實驗在那附近多量幾個。</p>`,
    "先變" + (top ? "大再變小" : "小再變大") + "，轉折大約在 " + amount(d.at, d.xu) + "。"];
  }
  const dir = d.way > 0 ? "一直變大" : "一直變小", pace = { even: "一樣多", more: "越來越多", less: "越來越少" }[d.pace];
  return [`<p>${escapeHtml(x)}從小調到大，${escapeHtml(y)}：</p>
      ${pickOne(["一直變大", "一直變小", "先變大再變小"])}
      ${pace ? `<p>${escapeHtml(x)}每次多一樣多，${escapeHtml(y)}每次改變的量：</p>
      ${pickOne(["一樣多", "越來越多", "越來越少"])}` : `<p>改變最明顯的一段，是${escapeHtml(x)}在 ${blank(4)} 到 ${blank(4)} 之間。</p>`}`, dir + (pace ? "，每次改變的量" + pace : "") + "。"];
}

function worksheetPage(exp, mod, site, qbank, qr) {
  const d = LAB[exp.id], url = site.siteUrl + "#" + exp.id, qs = ((qbank && qbank[exp.id]) || []).slice(0, 2);
  const law = d && lawBlock(d), first = d && d.rows[0], last = d && d.rows[d.rows.length - 1], keep = d && (d.keep || []).map(k => k[0] + " " + amount(k[1], k[2])).join("、");
  const rows = (d ? d.rows : [1, 2, 3, 4, 5, 6].map(() => ["", ""])).map(r => `        <tr><td>${r[0]}</td><td></td><td></td></tr>`).join("\n");
  const say = t => escapeHtml(t), lines = n => Array.from({ length: n }, () => `<p class="sheet-line"></p>`).join("");
  const questions = qs.map((q, i) => `
    <section class="sheet-block">
      <h2><span class="sheet-num">${i + 6}</span>${q.type === "計算題" ? "算一算" : "想一想"}</h2>
      <p>${say(q.prompt)}</p>
      <ol class="sheet-options">${q.options.map((o, k) => `<li><b>${"ABCD"[k]}</b>${say(o)}</li>`).join("")}</ol>
      ${q.type === "計算題" ? `<p class="sheet-small">算式</p><div class="sheet-space"></div>` : `<p class="sheet-small">為什麼不是其他三個？</p>${lines(2)}`}
    </section>`).join("");
  const key = !d && !qs.length ? "" : `
  <details class="sheet-key">
    <summary>老師看：答案（不會印出來）</summary>
    ${d ? `<div class="worksheet-table-wrap"><table class="worksheet-table"><thead><tr><th>${say(headed(d.x, d.xu))}</th><th>${say(headed(d.y, d.yu))}</th></tr></thead><tbody>${d.rows.map(r => `<tr><td>${r[0]}</td><td>${say(r[1])}</td></tr>`).join("")}</tbody></table></div>
    <p><b>規律</b>　${say(law[1])}</p>` : ""}
    ${qs.map((q, i) => `<p><b>第 ${i + 6} 題</b>　${"ABCD"[q.correct]}。${say(q.answer)}</p>`).join("\n    ")}
  </details>`;

  const body = `  <aside class="sheet-bench" data-experiment="${say(exp.id)}" data-x="${say(d?.x)}" data-y="${say(d?.y)}" data-xu="${say(d?.xu)}" data-yu="${say(d?.yu)}">
    <div class="sheet-preview">${imageOf(exp, site, "../")}</div>
    <div class="sheet-resource">
      <div class="sheet-label"><span>實驗記錄</span><b class="sheet-count"></b></div>
      <p class="sheet-help">${d ? "先預測，再用實驗台逐筆量測。也可以直接在表格填入自己的讀數。" : "自己決定改變的條件，把觀察寫進表格。"}</p>
      <a class="sheet-primary" href="../index.html#${say(exp.id)}?step=try" target="_blank" rel="noopener">開啟實驗台</a>
      <div class="sheet-tools">
        <a href="#data">記錄表</a>
        <a href="#plot">看圖表</a>
        <button type="button" onclick="window.print()">列印</button>
      </div>
      <span class="sheet-storage" role="status"></span>
    </div>
  </aside>
  <div class="worksheet">
    <div class="sheet-front">
    <div class="worksheet-head">
      <div>
        <p class="license-kicker">模組${say(mod.no)} · ${say(mod.title)}</p>
        <h1>${say(exp.title)}</h1>
        <p class="sheet-who"><span>班級</span><span>座號</span><span>姓名</span></p>
      </div>
      <figure class="sheet-qr">${qr.svg(url)}<figcaption>掃了直接開實驗</figcaption></figure>
    </div>

    <section class="sheet-block">
      <h2><span class="sheet-num">1</span>先猜</h2>
${d ? `      <p>把「${say(d.x)}」從 ${say(amount(first[0], d.xu))} 調到 ${say(amount(last[0], d.xu))}，其他都不動，「${say(d.y)}」會怎麼變？</p>
      ${pickOne(["變大", "變小", "先變大再變小", "先變小再變大", "幾乎不變"])}
      <p class="sheet-small">我這樣想，是因為</p>${lines(1)}` : `      <p>還沒打開實驗之前，先寫下你覺得會看到什麼。</p>${lines(2)}`}
    </section>

    <section class="sheet-block" id="data">
      <h2><span class="sheet-num">2</span>動手量</h2>
${d ? `      <p>只動「${say(d.x)}」，照左邊的值一個一個調，把畫面上的「${say(d.y)}」抄下來。${keep ? "其他維持一打開的樣子：" + say(keep) + "。" : ""}</p>` : `      <p>一次只改一個量，其他維持一打開的樣子。先寫下你要改的量、要看的量和單位。</p>`}
      <div class="worksheet-table-wrap">
      <table class="worksheet-table">
        <thead><tr><th>${d ? say(headed(d.x, d.xu)) : "改變的量："}</th><th>${d ? say(headed(d.y, d.yu)) : "量到的量："}</th><th>自己再算的量：</th></tr></thead>
        <tbody>
${rows}
        </tbody>
      </table>
      </div>
    </section>

    <section class="sheet-block is-plot" id="plot">
      <h2><span class="sheet-num">3</span>畫圖</h2>
      <p>${d ? "縱軸的刻度自己訂，讓點散開到大半張格子。" : "橫軸放改變的量，縱軸放量到的量，刻度自己訂。"}如果連起來是彎的，試試把其中一個量平方、開根號或取倒數，寫在表格第三欄再畫一次。</p>
      ${plotSvg(d)}
    </section>

    <section class="sheet-block">
      <h2><span class="sheet-num">4</span>找規律</h2>
${d ? "      " + law[0] : `      <p>你發現了什麼？用「什麼變大，什麼就跟著怎麼變」的句子寫。</p>${lines(3)}`}
    </section>

    </div>
    <section class="sheet-block">
      <h2><span class="sheet-num">5</span>用公式驗算</h2>
      <p>會用到的公式：<span class="sheet-formula">${FORMULA.rich(exp.formula)}</span></p>
      <p>從表裡挑一組數據代進去，和量到的比比看。</p>
      <div class="sheet-space"></div>
      <p>算出來是 ${blank(7)}，量到的是 ${blank(7)}，差了 ${blank(5)} %。</p>
    </section>
${questions}

    <section class="sheet-block">
      <h2><span class="sheet-num">${qs.length + 6}</span>一句話結論</h2>
      <p>跟沒做過這個實驗的人說：你發現了什麼？</p>${lines(2)}
    </section>

    <p class="worksheet-foot">物理實驗室（${say(site.siteUrl)}）· 採 CC BY-NC-SA 4.0 授權，歡迎教學使用與改編</p>
  </div>

  <div class="worksheet-actions">
    <button type="button" onclick="window.print()">列印這張學習單</button>
    <span>正反兩面 A4</span>
    <a href="${say(exp.id)}.html">回到實驗說明</a>
  </div>${key}`;

  return layout(site, {
    title: exp.title + " 學習單｜物理實驗室",
    description: "可列印的「" + exp.title + "」學習單，正反兩面 A4：" + (d ? "量「" + d.x + "」和「" + d.y + "」的關係，" : "") + "有記錄表、作圖格子、題目和老師用的答案。",
    canonical: site.siteUrl + "p/worksheet-" + exp.id + ".html",
    base: "../", build: site.build, css: ["css/formula.css", "css/sheet.css"], sheet: true,
    body
  });
}

/* ---------------------------------------------------------------------------
   總索引頁
   --------------------------------------------------------------------------- */
// Read the same named nodes as the live lab, without loading a simulation
// into the catalogue page or relying on the ordering of individual steps.
function observationStarts() {
  const sandbox = vm.createContext({window:{}});
  for (const file of ["engine","catalog","scene","studio","mech-studio","wave-studio","em-studio","instruments"]) {
    const source = path.join(ROOT,"js/missions",file+".js");
    vm.runInContext(fs.readFileSync(source,"utf8"),sandbox,{filename:source});
  }
  const S=sandbox.window.ProbeLab.studio, starts=new Map();
  for (const [id,spec] of S.labs) {
    const {first}=spec.evidence, t=S.timeline(spec), point=t.seek(first);
    if (!point.chapter || point.changed || t.token(point.index)!==first) throw Error("Invalid demo: "+id);
    starts.set(id,first);
  }
  return starts;
}
function indexPage(modules, site, total) {
  const starts=observationStarts();
  let number = 0;
  const sections = modules.map(mod => {
    const items = mod.experiments.map(exp => {
      const id=escapeHtml(exp.id), art=imageOf(exp,site);
      const copy=site.instruments.get(exp.id) || (exp.concept || "").slice(0, 74);
      const code=String(++number).padStart(3,"0");
      const first=starts.get(exp.id);
      if (!first) throw Error("No paired observation: "+id);
      return `      <li data-id="${id}" data-no="${code}" data-observation="${escapeHtml(first)}">
        <a class="experiment-entry" href="p/${id}.html">
          ${art}
          <div><b>${code}</b><strong>${escapeHtml(exp.title)}</strong></div>
          <span>${escapeHtml(copy)}</span>
        </a>
        <div class="entry-actions">
          <a href="index.html#${id}?study=1">${"開始自學"}</a>
          ${art?`<a href="missions.html?view=3d#${id}/studio">${"立體實作 ↗"}</a>`:""}
        </div>
      </li>`;
    }).join("\n");
    return `  <section class="license-section catalog-unit" data-unit="${escapeHtml(mod.id)}">
    <h2>模組${escapeHtml(mod.no)}　${escapeHtml(mod.title)}<small>（${mod.experiments.length} 個實驗）</small></h2>
    <ul class="static-list">
${items}
    </ul>
  </section>`;
  }).join("\n");
  const prompt="搜尋名稱、器材或編號";
  const units=modules.map(mod=>`<option value="${escapeHtml(mod.id)}">${escapeHtml(mod.no+" · "+mod.title)}</option>`).join("");
  const body = `  <p class="license-kicker">全部實驗一覽</p>
  <h1>${total} 個互動物理實驗</h1>
  <p class="license-lead">${"點圖讀實驗說明，或直接進入自學與立體實作。"}</p>
  <nav id="catalog-roles" aria-label="${"選擇學習方式"}" hidden>
    <a href="#study">${"自主學習"}</a>
    <a href="#challenge">${"動手挑戰"}</a>
    <a href="#teach">${"教師示範"}</a>
  </nav>
  <div id="catalog-filter" hidden>
    <input type="search" aria-label="${prompt}" placeholder="${prompt}">
    <select aria-label="${"全部單元"}"><option value="">${"全部單元"}</option>${units}</select>
    <button type="button" aria-label="${"清除篩選"}"><b>${"清除篩選"}</b><i>${"清除"}</i></button>
    <span role="status"></span>
  </div>
  <p id="catalog-no-match" hidden>${"沒有符合的實驗。請減少關鍵字，或清除篩選後再試。"}</p>
${sections}`;

  return layout(site, {
    title: "全部實驗一覽｜物理實驗室 · 台灣中學互動物理",
    description: total + " 個對齊 108 課綱的互動物理模擬，涵蓋運動學、力學、波動、光學、電磁與近代物理，全部免費使用。",
    canonical: site.siteUrl + "experiments.html",
    base: "", build: site.build, catalog: true, css: ["css/catalog.css"],
    body
  });
}


/* ---------------------------------------------------------------------------
   正式網址的判定
   ---------------------------------------------------------------------------
   canonical 與 sitemap 需要一個絕對網址，而這個網址在不同環境下不一樣：
   本機是 file://、Vercel 預覽是隨機子網域、正式站才是真正的網址。

   優先順序刻意這樣排：
     1. SITE_URL 環境變數 —— 接自訂網域時只要在 Vercel 後台設一個變數，不必改程式
     2. VERCEL_PROJECT_PRODUCTION_URL —— Vercel 自動注入的「正式站網址」。
        用它而不是 VERCEL_URL 是關鍵：VERCEL_URL 每次部署都不同，
        預覽部署會把 canonical 指到那個一次性網址，等於每推一次就多一份重複內容。
     3. js/site-config.js 裡的 siteUrl —— 本機建置與其他環境的預設值

   注意 Vercel 給的是不含協定的主機名（example.vercel.app），要自己補 https:// 與結尾斜線。
   --------------------------------------------------------------------------- */
function resolveSiteUrl(site) {
  const withSlash = u => (u.endsWith("/") ? u : u + "/");
  const env = process.env.SITE_URL || process.env.VERCEL_PROJECT_PRODUCTION_URL;
  if (env) {
    const url = /^https?:\/\//.test(env) ? env : "https://" + env;
    return withSlash(url);
  }
  /* 最後一道預設值。GitHub Pages 已停用（見 DEPLOY.md），所以這裡跟著指向
     Vercel 正式站——萬一 site-config.js 的 siteUrl 漏掉，至少不會整批產出
     指向死網址的 canonical。 */
  return withSlash(site.siteUrl || "https://senior-science.vercel.app/");
}

/* ---------------------------------------------------------------------------
   主流程
   --------------------------------------------------------------------------- */
function main() {
  const { curriculum, site, qbank, scenes, instruments, fieldIndex } = loadCurriculum();
  if (!curriculum || !Array.isArray(curriculum.modules)) {
    console.error("找不到課程資料，請確認 js/curriculum.js 是否正常。");
    process.exit(1);
  }
  const siteUrl = resolveSiteUrl(site);
  OG_IMAGE = siteUrl + "icons/og-card.png";
  const conf = { siteUrl, build: site.build || "dev", instruments };
  const qr = require(path.join(ROOT, "js/qr.js"));
  // The worker is also evaluated outside a Window. Keep it self-contained
  // with a stable list of the pictures included in "Download all".
  const worker = path.join(ROOT, "sw.js");
  const ids = [...instruments.keys()].sort();
  if (fs.existsSync(worker)) {
    const src = fs.readFileSync(worker,"utf8");
    // Both languages share /icons/field. A missing picture is a build
    // error, never evidence that an experiment is meant to be planar.
    // Verify files in the source build. The Japanese output may be
    // generated in a temporary directory with no files beside it.
    const art = path.join(ROOT, "icons", "field");
    const planar = ids.filter(id => {
      const entry = fieldIndex?.get(id);
      if (typeof entry?.solid !== "boolean") throw Error("Missing field index entry for " + id);
      if (zh && entry.solid && !fs.existsSync(path.join(art, id + ".webp")))
        throw Error("Missing shared apparatus picture for " + id);
      return !entry.solid;
    });
    const next = src
      .replace(/const BENCH_IDS = \[[^;]*\];/, "const BENCH_IDS = " + JSON.stringify(ids) + ";")
      .replace(/const FIELD_PLANES = \[[^;]*\];/, "const FIELD_PLANES = " + JSON.stringify(planar) + ";");
    if (next !== src) fs.writeFileSync(worker,next);
  }

  /*
   * 不整個刪掉重建：直接覆寫。
   * 一來避免建置中途失敗就把整個目錄清空，二來某些部署環境不允許刪檔。
   * 課程若移除了實驗，殘留的舊頁面不會出現在新的 sitemap 裡，
   * 下面會列出來提醒手動處理。
   */
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const before = new Set(fs.readdirSync(OUT_DIR).filter(f => f.endsWith(".html")));
  const written = new Set();

  const flat = [];
  curriculum.modules.forEach(mod => mod.experiments.forEach(exp => flat.push({ exp, mod })));

  flat.forEach((item, i) => {
    const prev = i > 0 ? flat[i - 1].exp : null;
    const next = i < flat.length - 1 ? flat[i + 1].exp : null;
    const pageName = item.exp.id + ".html";
    const sheetName = "worksheet-" + item.exp.id + ".html";
    fs.writeFileSync(path.join(OUT_DIR, pageName),
      experimentPage(item.exp, item.mod, i, conf, prev, next, scenes[item.exp.id], zh && curriculum.scopeOf(item.exp.id)), "utf8");
    fs.writeFileSync(path.join(OUT_DIR, sheetName),
      worksheetPage(item.exp, item.mod, conf, qbank, qr), "utf8");
    written.add(pageName); written.add(sheetName);
  });

  const stale = [...before].filter(f => !written.has(f));

  // Keep the 452 printable and reading pages available offline in 15
  // requests. The same sort and batch size are used in the service worker.
  const batchSize = 16;
  for (let i = 0; i < ids.length; i += batchSize) {
    const pages = {};
    for (const id of ids.slice(i, i + batchSize)) {
      for (const file of [id + ".html", "worksheet-" + id + ".html"]) {
        if (!written.has(file)) throw Error("Missing offline file " + file);
        pages[file] = fs.readFileSync(path.join(OUT_DIR, file), "utf8");
      }
    }
    fs.writeFileSync(path.join(OUT_DIR, "reading-" + i / batchSize + ".json"), JSON.stringify(pages, null, 1) + "\n");
  }

  fs.writeFileSync(path.join(ROOT, "experiments.html"),
    indexPage(curriculum.modules, conf, flat.length), "utf8");

  /* sitemap */
  const urls = [
    { loc: siteUrl, priority: "1.0" },
    { loc: siteUrl + "experiments.html", priority: "0.9" },
    { loc: siteUrl + "lab.html", priority: "0.8" },
    { loc: siteUrl + "licensing.html", priority: "0.3" }
  ].concat(flat.map(item => ({ loc: siteUrl + "p/" + item.exp.id + ".html", priority: "0.8" })))
   .concat(flat.map(item => ({ loc: siteUrl + "p/worksheet-" + item.exp.id + ".html", priority: "0.5" })));

  /*
   * lastmod 取自建置版本，不是「執行這支腳本的當天」。
   *
   * 原本寫 new Date()，於是同一份原始碼在不同日子建置會產生不同的 sitemap。
   * 這件事本身就不對（建置應該是可重現的），而且會讓 CI 那道
   * 「建置產物有沒有和版控同步」的檢查從隔天開始每天都失敗——
   * 明明沒有人改任何東西。這種每天固定紅一次的檢查，很快就會被當成雜訊忽略，
   * 然後它真正該擋的問題也一起被忽略掉。
   *
   * 版本號本來就是 YYYYMMDD-n 的格式，拿它當 lastmod 語意也更準：
   * 標示的是「內容更新到哪一版」，而不是「CI 剛好幾點跑的」。
   */
  const stamp = /^(\d{4})(\d{2})(\d{2})/.exec(String(site.build || ""));
  const today = stamp ? `${stamp[1]}-${stamp[2]}-${stamp[3]}`
                      : new Date().toISOString().slice(0, 10);
  const sitemap = '<?xml version="1.0" encoding="UTF-8"?>\n' +
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    urls.map(u => `  <url><loc>${u.loc}</loc><lastmod>${today}</lastmod><priority>${u.priority}</priority></url>`).join("\n") +
    "\n</urlset>\n";
  fs.writeFileSync(path.join(ROOT, "sitemap.xml"), sitemap, "utf8");

  // 有日文版（tools/build-ja.js）的站，robots.txt 也列出 ja/sitemap.xml
  const jaSitemap = zh ? "Sitemap: " + siteUrl + "ja/sitemap.xml\n" : "";
  const robots = "User-agent: *\nAllow: /\n\nSitemap: " + siteUrl + "sitemap.xml\n" + jaSitemap;
  fs.writeFileSync(path.join(ROOT, "robots.txt"), robots, "utf8");

  console.log("已產生靜態頁面：");
  console.log("  實驗說明頁      " + flat.length + " 頁  → p/<id>.html");
  console.log("  可列印學習單    " + flat.length + " 頁  → p/worksheet-<id>.html");
  console.log("  總索引頁        1 頁   → experiments.html");
  console.log("  sitemap.xml     " + urls.length + " 筆網址");
  console.log("  robots.txt      " + "Allow（已公開）");
  console.log("");
  if (stale.length) {
    console.log("");
    console.log("提醒：p/ 底下有 " + stale.length + " 個檔案不在這次的課程資料中，");
    console.log("      可能是已移除的實驗，確認後可手動刪除：");
    stale.slice(0, 10).forEach(f => console.log("        p/" + f));
    if (stale.length > 10) console.log("        …等共 " + stale.length + " 個");
  }
  console.log("");
  console.log("已是公開模式，搜尋引擎可以索引全部內容。");
}

if (require.main === module) main();
module.exports = {};
