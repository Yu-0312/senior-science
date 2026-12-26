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
 *   experiments.html   245 個實驗的總索引，依模組分組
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

/*
 * 公式是 LaTeX，靜態頁不載入 MathJax，需要轉成可讀文字。
 *
 * 這裡不能用正規表示式處理 \dfrac{}{}：分子分母本身常含有大括號
 * （例如 \dfrac{4\pi^{2}}{g}），單層的 [^{}]* 會整個比對失敗，
 * 接著大括號被剝掉，T² = 4π²L/g 就會變成錯誤的 T² = 4π²gL。
 * 因此改用會數括號深度的小型解析器。
 */
const GREEK = {
  pi: "π", theta: "θ", lambda: "λ", mu: "μ", rho: "ρ", alpha: "α", beta: "β",
  gamma: "γ", Delta: "Δ", delta: "δ", omega: "ω", Omega: "Ω", varepsilon: "ε",
  epsilon: "ε", phi: "φ", sigma: "σ", tau: "τ", nu: "ν", eta: "η",
  kappa: "κ", psi: "ψ", varphi: "φ", xi: "ξ", zeta: "ζ", chi: "χ",
  Gamma: "Γ", Lambda: "Λ", Phi: "Φ", Psi: "Ψ", Sigma: "Σ", Theta: "Θ", Pi: "Π"
};

/*
 * 箭頭與關係符號（2026-11 補齊）
 * 以前表裡沒有的指令一律「直接略過」：N₂ + 3H₂ ⇌ 2NH₃ 變成「N₂+3H₂2NH₃」、
 * 「濃度↑ → 速率↑」掉了箭頭只剩「濃度 → 速率」，三站共 81 條公式在說明頁上意思走樣。
 * tools/tests/formula-text-test.js 會檢查課程裡用到的每一個指令都在這裡有對應。
 */
const SYMBOLS = {
  times: "×", cdot: "·", approx: "≈", Rightarrow: " ⇒ ", rightarrow: " → ", to: " → ",
  leftarrow: " ← ", leftrightarrow: " ↔ ", rightleftharpoons: " ⇌ ", leftrightarrows: " ⇄ ",
  uparrow: "↑", downarrow: "↓",
  propto: " ∝ ", pm: "±", mp: "∓", leq: "≤", geq: "≥", neq: "≠", ne: "≠", le: "≤", ge: "≥",
  equiv: " ≡ ", sim: "∼", gg: " ≫ ", ll: " ≪ ", supset: " ⊃ ", perp: " ⊥ ", parallel: "∥", mid: " | ", oplus: "⊕",
  nabla: "∇", oint: "∮", langle: "⟨", rangle: "⟩",
  infty: "∞", ell: "ℓ", hbar: "ℏ", partial: "∂", circ: "°", degree: "°",
  cdots: "⋯", ldots: "…", dots: "…", sum: "Σ", int: "∫", quad: " ", qquad: "  "
};
/* 加在字母上的記號：向量箭頭、平均值橫線、波浪號（Unicode 組合字元） */
const ACCENTS = { vec: "\u20d7", bar: "\u0304", tilde: "\u0303", dot: "\u0307", hat: "\u0302", overline: "\u0305" };
const HANDLED = ["dfrac", "frac", "tfrac", "sqrt", "text", "mathrm", "xrightarrow", "overset", "underset", "left", "right"]
  .concat(Object.keys(GREEK), Object.keys(SYMBOLS), Object.keys(ACCENTS),
    ["sin", "cos", "tan", "cot", "sec", "csc", "ln", "log", "exp", "arcsin", "arccos", "arctan", "max", "min"]);

/* 上下標：只換 Unicode 有、而且中文字型普遍有字形的字元 */
// 字母上標只有 ⁿ ⁱ 少數幾個，混用會變成「[A]^m[B]ⁿ」這種一半換一半沒換的寫法，乾脆只換數字與正負號
const SUP = { "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴", "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹", "+": "⁺", "-": "⁻" };
const SUB = { "0": "₀", "1": "₁", "2": "₂", "3": "₃", "4": "₄", "5": "₅", "6": "₆", "7": "₇", "8": "₈", "9": "₉", "+": "₊", "-": "₋" };
function mapScript(body, table) {
  if (!body) return null;
  let out = "";
  for (const c of body) { if (!table[c]) return null; out += table[c]; }
  return out;
}

/* LaTeX 用空白當指令名的結尾，那個空白不是真的空格：\Delta P 應該是 ΔP */
const skipSpace = (src, i) => { while (i < src.length && src[i] === " ") i += 1; return i; };

// 從 index 位置（必須是 "{"）讀出成對的大括號內容
function readGroup(src, index) {
  if (src[index] !== "{") return null;
  let depth = 0;
  for (let i = index; i < src.length; i += 1) {
    if (src[i] === "{") depth += 1;
    else if (src[i] === "}") {
      depth -= 1;
      if (depth === 0) return { body: src.slice(index + 1, i), end: i + 1 };
    }
  }
  return null;
}

// 單一符號（不需要括號保護）
const isAtomic = s => /^[A-Za-z0-9ℏℓπθλμρσταβγδεφωνηΔΩ]+$/.test(s);

/*
 * 分式的括號規則
 * 「(4π^2)/g L」會被讀成 4π²/(gL)，意思完全相反，因此只要有一邊不是
 * 單一符號，就把整個分式再包一層括號，確保後面接東西時不會被誤讀。
 */
function fraction(a, b) {
  if (isAtomic(a) && isAtomic(b)) return a + "/" + b;
  return "(" + (isAtomic(a) ? a : "(" + a + ")") + "/" + (isAtomic(b) ? b : "(" + b + ")") + ")";
}

function plainFormula(latex) {
  const src = String(latex || "");
  let out = "";
  let i = 0;
  while (i < src.length) {
    const ch = src[i];
    if (ch !== "\\") {
      // ^\circ、^\prime：上標的是符號本身，直接交給後面的指令（以前會留下「6.5^°C」）
      if (ch === "^" && src[i + 1] === "\\") { i += 1; continue; }
      if (ch === "^" || ch === "_") {
        const group = readGroup(src, i + 1);
        const raw = group ? group.body : src[i + 1];
        const next = group ? group.end : i + 2;
        if (raw != null && raw !== "\\") {
          const inner = plainFormula(raw);
          // ^{\circ}：整個上標就是一個符號時，不留插入號（以前輸出「90^°」）
          if (ch === "^" && /^\\(circ|prime)$/.test(raw.trim())) { out += inner; i = next; continue; }
          /*
           * 數字與正負號換成 Unicode 上下標：N_2 → N₂、Zn^{2+} → Zn²⁺、10^{-15} → 10⁻¹⁵。
           * 說明頁是給搜尋引擎與列印看的，「H_2SO_4」對學生來說是亂碼。
           * 字母下標（K_a、E_a）的上下標字形在中文字型裡常常缺字，維持 _ 的寫法。
           */
          const mapped = mapScript(inner, ch === "^" ? SUP : SUB);
          if (mapped != null) { out += mapped; i = next; continue; }
          // e^{-E_a/RT}：多字元的上標裡有運算子時要包括號，否則讀成 e^-E_a 再除以 RT
          out += ch + (ch === "^" && inner.length > 1 && /[-+/*=\s]/.test(inner) ? "(" + inner + ")" : inner);
          i = next; continue;
        }
      }
      if (ch === "{" || ch === "}") { i += 1; continue; }
      out += ch; i += 1; continue;
    }

    const name = (src.slice(i + 1).match(/^[a-zA-Z]+/) || [""])[0];
    if (!name) { i += 2; continue; }                       // \( \) \[ \] \, \; 等
    let cursor = i + 1 + name.length;

    if (name === "dfrac" || name === "frac" || name === "tfrac") {
      const a = readGroup(src, cursor);
      const b = a ? readGroup(src, a.end) : null;
      if (a && b) {
        out += fraction(plainFormula(a.body), plainFormula(b.body));
        i = b.end; continue;
      }
    }
    if (name === "sqrt") {
      const a = readGroup(src, cursor);
      if (a) { const inner = plainFormula(a.body); out += "√" + (isAtomic(inner) ? inner : "(" + inner + ")"); i = a.end; continue; }
    }
    if (name === "text" || name === "mathrm") {
      const a = readGroup(src, cursor);
      // 文字模式裡的間距指令（\, \; \ ）照樣是空白；\cdot、\mu 這類符號也照樣換，不能原樣留下反斜線
      if (a) { out += a.body.replace(/\\[,;: ]/g, " ").replace(/\\!/g, "").replace(/\\([A-Za-z]+) ?/g, (m, n) => SYMBOLS[n] != null ? SYMBOLS[n] : GREEK[n] || m); i = a.end; continue; }
    }
    // \xrightarrow[下方]{上方} → 「 →(上方／下方) 」
    if (name === "xrightarrow") {
      let below = "";
      let j = skipSpace(src, cursor);
      if (src[j] === "[") { const close = src.indexOf("]", j); below = plainFormula(src.slice(j + 1, close)); j = close + 1; }
      const a = readGroup(src, skipSpace(src, j));
      const above = a ? plainFormula(a.body) : "";
      const label = [above, below].filter(Boolean).join("／");
      out += " →" + (label ? "(" + label + ")" : "") + " ";
      i = a ? a.end : j; continue;
    }
    // \overset{上}{符號}、\underset{下}{符號} → 「符號(上／下)」
    if (name === "overset" || name === "underset") {
      const a = readGroup(src, cursor), b = a ? readGroup(src, a.end) : null;
      if (a && b) {
        const base = plainFormula(b.body), note = plainFormula(a.body);
        out += base.endsWith(")") && name === "underset" ? base.slice(0, -1) + "／" + note + ")" : base + "(" + note + ")";
        i = b.end; continue;
      }
    }
    if (ACCENTS[name]) {
      const a = readGroup(src, cursor);
      if (a) { out += plainFormula(a.body) + ACCENTS[name]; i = a.end; continue; }
      // \vec B（不加大括號）：記號加在下一個字母上
      const c = skipSpace(src, cursor);
      if (/[A-Za-z]/.test(src[c] || "")) { out += src[c] + ACCENTS[name]; i = c + 1; continue; }
    }
    if (GREEK[name]) { out += GREEK[name]; i = skipSpace(src, cursor); continue; }
    if (SYMBOLS[name] != null) { out += SYMBOLS[name]; i = skipSpace(src, cursor); continue; }

    // 函數名要保留：\tan\theta_c 掉了 tan 就變成看不懂的 θ_c
    const functions = ["sin", "cos", "tan", "cot", "sec", "csc", "ln", "log", "exp",
      "arcsin", "arccos", "arctan", "max", "min"];
    if (functions.indexOf(name) >= 0) { out += name + " "; i = skipSpace(src, cursor); continue; }

    if (name === "left" || name === "right") { i = cursor; continue; }

    i = skipSpace(src, cursor);                            // 其餘未知指令直接略過
  }
  return out.replace(/\s+/g, " ").trim();
}

/*
 * 社群分享預覽圖（og:image）。LINE、Facebook、Discord 分享連結時顯示的那張卡片；
 * 以前全站沒有，分享出去只有一行灰字。網址必須是絕對網址，所以在 main() 依 siteUrl 設定。
 */
let OG_IMAGE = "";

function layout(o) {
  return `<!DOCTYPE html>
<html lang="zh-Hant">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${escapeHtml(o.title)}</title>
<meta name="description" content="${escapeHtml(o.description)}" />
<link rel="canonical" href="${escapeHtml(o.canonical)}" />
<meta property="og:type" content="article" />
<meta property="og:title" content="${escapeHtml(o.title)}" />
<meta property="og:description" content="${escapeHtml(o.description)}" />
<meta property="og:locale" content="zh_TW" />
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
<link rel="stylesheet" href="${o.base}css/style.css?v=${o.build}" />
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
${o.jsonLd ? '<script type="application/ld+json">' + JSON.stringify(o.jsonLd) + "</script>\n" : ""}</head>
<body class="static-page">
<header class="license-topbar">
  <a class="license-home" href="${o.base}index.html"><span class="license-home-mark" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="#1a1a1a" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M2.8 10.8h18.4M4.4 10.8v1.6h15.2v-1.6M5.8 12.4v6.8M18.2 12.4v6.8M5.8 16h12.4M10.1 10.8V8.1l-1.75 2.7M11.7 10.8V8.1M9.65 8.1h1.2M14.2 10.8V9h3.2v1.8"/></svg></span>物理實驗室</a>
  <div class="license-topbar-actions">
    <a class="license-toplink" href="${o.base}experiments.html">全部實驗</a>
    <a class="license-toplink" href="${o.base}licensing.html">授權</a>
  </div>
</header>
<main class="license-page">
${o.body}
</main>
</body>
</html>
`;
}

/* ---------------------------------------------------------------------------
   單一實驗頁
   --------------------------------------------------------------------------- */
function experimentPage(exp, mod, moduleIndex, site, prev, next, scene, scope) {
  const formula = plainFormula(exp.formula);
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

  const body = `  <p class="license-kicker">模組${escapeHtml(mod.no)} · ${escapeHtml(mod.title)}</p>
  <h1>${escapeHtml(exp.title)}</h1>
  <p class="license-lead">${escapeHtml(exp.concept)}</p>
  <div class="license-meta">
    ${(scope ? [scope.label].concat(scope.books) : [mod.track]).map(t => `<span>${escapeHtml(t)}</span>`).join("\n    ")}
    <span>互動模擬</span>${scene ? "\n    <span>立體器材</span>" : ""}
    <span>繁體中文</span>
  </div>

  <section class="license-section">
    <h2>會用到的公式</h2>
    <p class="static-formula">${escapeHtml(formula)}</p>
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
      <a href="worksheet-${escapeHtml(exp.id)}.html">列印學習單</a>
    </div>
  </section>

  <nav class="license-section static-nav">
    ${prev ? `<a href="${escapeHtml(prev.id)}.html">← ${escapeHtml(prev.title)}</a>` : "<span></span>"}
    ${next ? `<a href="${escapeHtml(next.id)}.html">${escapeHtml(next.title)} →</a>` : "<span></span>"}
  </nav>`;

  return layout({
    title: exp.title + "｜物理實驗室 · " + mod.title,
    description: description,
    canonical, base: "../", build: site.build,
    body,
    jsonLd: {
      "@context": "https://schema.org",
      "@type": "LearningResource",
      name: exp.title,
      description: exp.concept,
      inLanguage: "zh-Hant",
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
   --------------------------------------------------------------------------- */
function worksheetPage(exp, mod, site, qbank) {
  const formula = plainFormula(exp.formula);
  const rows = Array.from({ length: 6 }, (_, i) =>
    `        <tr><td>${i + 1}</td><td></td><td></td><td></td></tr>`).join("\n");
  const points = (exp.points || []).slice(0, 3).map(p =>
    `        <li><span class="ws-box"></span>${escapeHtml(p)}</li>`).join("\n");
  // 題庫第一題當「動手前先預測」：誘答全是真實迷思，圈選完進模擬驗證
  const qs = (qbank && qbank[exp.id]) || [];
  const q1 = qs.length ? qs[0] : null;
  const q1Opts = q1 ? q1.options.map((o, i) =>
    `        <label class="ws-pick"><input type="checkbox" disabled><span class="ws-pick-key">${"ABCD"[i] || "?"}</span>${escapeHtml(o)}</label>`).join("\n") : "";
  const trapText = q1 ? escapeHtml(q1.hint) : "先寫下一個你覺得大部分人都會搞錯的地方，做完實驗回來看看自己有沒有猜對。";
  const num = n => `<h2><span class="ws-num">${n}</span>${""}</h2>`;

  const body = `  <div class="worksheet">
    <div class="worksheet-head">
      <div>
        <p class="license-kicker">模組${escapeHtml(mod.no)} · ${escapeHtml(mod.title)}</p>
        <h1>${escapeHtml(exp.title)}　學習單</h1>
      </div>
      <div class="worksheet-meta">
        <span>班級 ____________</span>
        <span>座號 ______</span>
        <span>姓名 ____________</span>
      </div>
    </div>

    <section class="worksheet-block ws-mission">
      <h2><span class="ws-num">1</span>本次任務</h2>
      <p class="ws-hook">打開模擬，操作、量測、作圖，最後用數據說明你的結論。下面三件事都做到，任務就完成了：</p>
      <ul class="ws-goals">
${points}
      </ul>
    </section>

    <section class="worksheet-block">
      <h2><span class="ws-num">2</span>大部分的人第一次都會在這裡出錯</h2>
      <div class="ws-trap">
        <p>${trapText}</p>
      </div>
      <p class="ws-trap-note">先記住這一點，做完實驗回來看看自己有沒有犯這個錯。</p>
    </section>

    <section class="worksheet-block">
      <h2><span class="ws-num">3</span>動手前，先預測（圈選你的答案）</h2>
${q1 ? `      <p>${escapeHtml(q1.prompt)}</p>
      <div class="ws-predict">
${q1Opts}
      </div>
      <p class="worksheet-lines">我的理由：_______________________________________________________</p>` :
`      <p>先不要動手。看著實驗目標，寫下你預期會看到什麼現象、哪個量會變大：</p>
      <p class="worksheet-lines">我的預測：_______________________________________________________</p>`}
    </section>

    <section class="worksheet-block">
      <h2><span class="ws-num">4</span>操作步驟檢核（做到才打勾）</h2>
      <div class="ws-step"><span class="ws-box"></span>打開模擬，先只改<strong>一個</strong>變因，其他滑桿固定。</div>
      <div class="ws-step"><span class="ws-box"></span>記錄改變前的讀值，再慢慢改變它，觀察哪個量跟著變。</div>
      <div class="ws-step"><span class="ws-box"></span>換另一個變因重做一次，比較兩次的差別。</div>
      <div class="ws-step"><span class="ws-box"></span>把數據填進下面的表格，完成作圖與斜率計算。</div>
    </section>

    <section class="worksheet-block">
      <h2><span class="ws-num">5</span>資料記錄</h2>
      <p>每次只改變一個變因，其餘固定。把改變的量與量測到的量記在表格裡（單位記得先寫）。</p>
      <div class="worksheet-table-wrap">
      <table class="worksheet-table">
        <thead>
          <tr><th>次數</th><th>改變的量（　　　　）</th><th>量測到的量（　　　　）</th><th>備註</th></tr>
        </thead>
        <tbody>
${rows}
        </tbody>
      </table>
      </div>
    </section>

    <section class="worksheet-block worksheet-grid-block">
      <h2><span class="ws-num">6</span>作圖</h2>
      <p>把資料點畫上去，如果不是直線，想想看要把哪一軸換成平方、平方根或倒數才會變直。</p>
      <div class="worksheet-grid" aria-hidden="true"></div>
    </section>

    <section class="worksheet-block">
      <h2><span class="ws-num">7</span>由圖求值</h2>
      <p class="worksheet-lines">直線斜率 = ________________　　截距 = ________________</p>
      <p class="worksheet-lines">由斜率求得的物理量 = ________________</p>
      <p class="worksheet-lines">與公認值的誤差 = ____________ %　　可能的誤差來源：____________________</p>
    </section>

    <section class="worksheet-block">
      <h2><span class="ws-num">8</span>一句話結論</h2>
      <p class="ws-hook">如果只能說一句話，你會怎麼跟沒做過這個實驗的人解釋你發現了什麼？</p>
      <p class="worksheet-lines">_______________________________________________________________</p>
      <p class="worksheet-lines">_______________________________________________________________</p>
    </section>

    <p class="worksheet-foot">物理實驗室（${escapeHtml(site.siteUrl)}）· 採 CC BY-NC-SA 4.0 授權，歡迎教學使用與改編</p>
  </div>

  <div class="worksheet-actions">
    <button type="button" onclick="window.print()">列印這張學習單</button>
    <a href="${escapeHtml(exp.id)}.html">回到實驗說明</a>
  </div>`;


  return layout({
    title: exp.title + " 學習單｜物理實驗室",
    description: "可列印的「" + exp.title + "」實驗學習單，含資料記錄表格、作圖區與由圖求值欄位。",
    canonical: site.siteUrl + "p/worksheet-" + exp.id + ".html",
    base: "../", build: site.build,
    body
  });
}

/* ---------------------------------------------------------------------------
   總索引頁
   --------------------------------------------------------------------------- */
function indexPage(modules, site, total, scenes) {
  const sections = modules.map(mod => {
    const items = mod.experiments.map(exp =>
      `      <li><a href="p/${escapeHtml(exp.id)}.html">${escapeHtml(exp.title)}${scenes[exp.id] ? ' <em class="tag-3d">立體</em>' : ""}</a><span>${escapeHtml((exp.concept || "").slice(0, 60))}…</span></li>`
    ).join("\n");
    return `  <section class="license-section">
    <h2>模組${escapeHtml(mod.no)}　${escapeHtml(mod.title)}<small>（${mod.experiments.length} 個實驗）</small></h2>
    <ul class="static-list">
${items}
    </ul>
  </section>`;
  }).join("\n");

  const body = `  <p class="license-kicker">全部實驗一覽</p>
  <h1>${total} 個互動物理實驗</h1>
  <p class="license-lead">從國中自然銜接到高中 108 課綱，每個實驗都有可以操作的模擬、可以拖曳的量測工具和可以印的學習單。全部免費、繁體中文原創。</p>
${sections}`;

  return layout({
    title: "全部實驗一覽｜物理實驗室 · 台灣中學互動物理",
    description: total + " 個對齊 108 課綱的互動物理模擬，涵蓋運動學、力學、波動、光學、電磁與近代物理，全部免費使用。",
    canonical: site.siteUrl + "experiments.html",
    base: "", build: site.build,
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
  const { curriculum, site, qbank, scenes } = loadCurriculum();
  if (!curriculum || !Array.isArray(curriculum.modules)) {
    console.error("找不到課程資料，請確認 js/curriculum.js 是否正常。");
    process.exit(1);
  }
  const siteUrl = resolveSiteUrl(site);
  OG_IMAGE = siteUrl + "icons/og-card.png";
  const conf = { siteUrl, build: site.build || "dev" };
  // 日文版是在 ja/ 底下跑同一支腳本，那裡沒有 build-ja.js；考試範圍是台灣的，日文版改寫模組的冊別
  const zh = fs.existsSync(path.join(ROOT, "tools", "build-ja.js"));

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
      worksheetPage(item.exp, item.mod, conf, qbank), "utf8");
    written.add(pageName); written.add(sheetName);
  });

  const stale = [...before].filter(f => !written.has(f));

  fs.writeFileSync(path.join(ROOT, "experiments.html"),
    indexPage(curriculum.modules, conf, flat.length, scenes), "utf8");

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
module.exports = { plainFormula, HANDLED };
