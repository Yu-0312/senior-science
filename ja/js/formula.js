/*
 * formula.js — 把課程裡的公式（LaTeX）排成畫面上的公式
 *
 * 用在三個地方：實驗頁與題目（app.js）、說明頁與學習單（tools/build-static.js）、搜尋框比對公式。
 *   rich(latex)   HTML：分數上下疊、根號有蓋子、上下標、向量箭頭。樣式在 css/formula.css
 *   plain(latex)  純文字：T = 2π√(L/g)。給報讀器（aria-label）、搜尋和 meta
 *
 * 以前用 MathJax：第一次看到公式要先從 CDN 下載約 660 KB，學校擋掉 CDN 或沒有網路時只剩純文字。
 * 226 個實驗用到的寫法不多（分數、根號、上下標、向量、希臘字母），這一支幾 KB 就排得出來，也跟著網站離線。
 */
(function (root) {
  "use strict";
  const GREEK = {
    pi: "π", theta: "θ", lambda: "λ", mu: "μ", rho: "ρ", alpha: "α", beta: "β",
    gamma: "γ", Delta: "Δ", delta: "δ", omega: "ω", Omega: "Ω", varepsilon: "ε",
    epsilon: "ε", phi: "φ", sigma: "σ", tau: "τ", nu: "ν", eta: "η",
    kappa: "κ", psi: "ψ", varphi: "φ", xi: "ξ", zeta: "ζ", chi: "χ",
    Gamma: "Γ", Lambda: "Λ", Phi: "Φ", Psi: "Ψ", Sigma: "Σ", Theta: "Θ", Pi: "Π"
  };
  /*
   * 符號分兩類：關係和運算（兩邊要留空隙）與一般符號。
   * 以前表裡沒有的指令一律略過，⇌、↑↓ 整個不見，共 81 條公式意思走樣；
   * tools/tests/formula-text-test.js 會檢查課程裡用到的每一個指令都在這裡有對應。
   */
  const RELATION = {
    approx: "≈", Rightarrow: "⇒", rightarrow: "→", to: "→", leftarrow: "←", leftrightarrow: "↔", rightleftharpoons: "⇌", leftrightarrows: "⇄",
    propto: "∝", leq: "≤", geq: "≥", neq: "≠", ne: "≠", le: "≤", ge: "≥", equiv: "≡", sim: "∼", gg: "≫", ll: "≪", supset: "⊃", perp: "⊥", parallel: "∥", mid: "|"
  };
  const BINARY = { times: "×", cdot: "·", pm: "±", mp: "∓", oplus: "⊕" };
  const SYMBOL = {
    uparrow: "↑", downarrow: "↓", nabla: "∇", oint: "∮", langle: "⟨", rangle: "⟩", infty: "∞", ell: "ℓ", hbar: "ℏ", partial: "∂", circ: "°", degree: "°", prime: "′",
    cdots: "⋯", ldots: "…", dots: "…", sum: "Σ", int: "∫"
  };
  const SPACE = { quad: 1, qquad: 2 }, SKIP = ["left", "right", "displaystyle"];
  /* 加在字母上的記號：向量箭頭、平均值橫線、波浪號 */
  const ACCENT = { vec: "\u20d7", bar: "\u0304", tilde: "\u0303", dot: "\u0307", hat: "\u0302", overline: "\u0305" };
  const FUNCTIONS = ["sin", "cos", "tan", "cot", "sec", "csc", "ln", "log", "exp", "arcsin", "arccos", "arctan", "max", "min"];
  const HANDLED = ["dfrac", "frac", "tfrac", "sqrt", "text", "mathrm", "xrightarrow", "overset", "underset"]
    .concat(SKIP, Object.keys(GREEK), Object.keys(RELATION), Object.keys(BINARY), Object.keys(SYMBOL), Object.keys(SPACE), Object.keys(ACCENT), FUNCTIONS);

  /* ---------- 讀 LaTeX ---------- */
  // 從 index 位置（必須是 "{"）讀出成對的大括號內容；分子分母本身會含大括號，所以要數深度，不能用正規表示式
  function readGroup(src, index) {
    if (src[index] !== "{") return null;
    for (let i = index, depth = 0; i < src.length; i += 1) {
      if (src[i] === "{") depth += 1;
      else if (src[i] === "}" && (depth -= 1) === 0) return { body: src.slice(index + 1, i), end: i + 1 };
    }
    return null;
  }
  /*
   * 參數可以不加大括號：\tfrac12 是二分之一，\dfrac1\lambda 是 1/λ。
   * 以前沒有大括號就整個跳過，說明頁上的 ½mv² 印成「12mv²」、½CV² 印成「12CV²」（共 14 條）。
   */
  function readArg(src, index) {
    while (src[index] === " ") index += 1;
    const group = readGroup(src, index); if (group) return group;
    const cmd = /^\\([A-Za-z]+)/.exec(src.slice(index)), body = cmd ? cmd[0] : src[index];
    if (!body) return null;
    let end = index + body.length;                         // x_\text甲：下標是「\text 加上它自己的參數」，不能只讀到 \text
    if (cmd) for (let n = /^[dt]?frac$/.test(cmd[1]) ? 2 : /^(text|mathrm|sqrt)$/.test(cmd[1]) || ACCENT[cmd[1]] ? 1 : 0; n > 0; n -= 1) { const a = readArg(src, end); if (a) end = a.end; }
    return { body: src.slice(index, end), end };
  }

  /* 讀成一串節點：{ t: 種類, … }。純文字和 HTML 都從這裡產生，兩邊不會各錯各的 */
  function parse(src) {
    const out = []; let i = 0;
    const push = (t, o) => out.push(Object.assign({ t }, o));
    while (i < src.length) {
      const ch = src[i];
      if (ch === "\\") {
        const name = (/^[A-Za-z]+/.exec(src.slice(i + 1)) || [""])[0];
        if (!name) { if (/[,;: ]/.test(src[i + 1] || "")) push("gap", { n: 0 }); else if (/[%&#_$]/.test(src[i + 1] || "")) push("ch", { s: src[i + 1] }); i += 2; continue; }      // \, \; \ 是間隔，數值和單位中間那一格
        let j = i + 1 + name.length; while (src[j] === " ") j += 1;
        if (/^[dt]?frac$/.test(name)) { const a = readArg(src, j), b = a && readArg(src, a.end); if (b) { push("frac", { a: parse(a.body), b: parse(b.body), small: name === "tfrac" }); i = b.end; continue; } }
        if (name === "sqrt") { const a = readArg(src, j); if (a) { push("sqrt", { a: parse(a.body) }); i = a.end; continue; } }
        if (name === "text") { const a = readArg(src, j); if (a) { push("text", { s: a.body.replace(/\\[,;: ]/g, " ").replace(/\\!/g, "").replace(/\\([A-Za-z]+) ?/g, (m, n) => RELATION[n] || BINARY[n] || SYMBOL[n] || GREEK[n] || m) }); i = a.end; continue; } }
        if (name === "mathrm") { const a = readArg(src, j); if (a) { push("roman", { a: parse(a.body) }); i = a.end; continue; } }      // 直立的單位，裡面照樣有次方
        // \xrightarrow[下]{上} → 「 →(上／下) 」；\overset{上}{符號}、\underset{下}{符號} → 「符號(上／下)」
        if (name === "xrightarrow") {
          let below = null; if (src[j] === "[") { const close = src.indexOf("]", j); below = parse(src.slice(j + 1, close)); j = close + 1; while (src[j] === " ") j += 1; }
          const a = readGroup(src, j); push("over", { base: [{ t: "rel", s: "→" }], up: a ? parse(a.body) : null, down: below }); i = a ? a.end : j; continue;
        }
        if (name === "overset" || name === "underset") {
          const a = readGroup(src, j), b = a && readGroup(src, a.end);
          if (b) { const base = parse(b.body), inner = base.length === 1 && base[0].t === "over" ? base[0] : { base, up: null, down: null }; push("over", Object.assign({ base: inner.base, up: inner.up, down: inner.down }, name === "overset" ? { up: parse(a.body) } : { down: parse(a.body) })); i = b.end; continue; }
        }
        if (ACCENT[name]) { const a = readArg(src, j); if (a) { push("accent", { a: parse(a.body), kind: name }); i = a.end; continue; } }
        if (GREEK[name]) push(/^[A-Z]/.test(name) ? "big" : "var", { s: GREEK[name] });      // 大寫的 Δ、Φ、Ω 照課本印成正體
        else if (BINARY[name]) push("bin", { s: BINARY[name] });
        else if (RELATION[name]) push("rel", { s: RELATION[name] });
        else if (SYMBOL[name]) push("sym", { s: SYMBOL[name], big: /^(sum|o?int)$/.test(name) });
        else if (SPACE[name]) push("gap", { n: SPACE[name] });
        else if (FUNCTIONS.includes(name)) push("fn", { s: name });      // 函數名要保留：\tan\theta_c 掉了 tan 就變成看不懂的 θ_c
        i = SKIP.includes(name) ? i + 1 + name.length : j; continue;
      }
      if (ch === "^" || ch === "_") { const a = readArg(src, i + 1); if (a) { push(ch === "^" ? "sup" : "sub", { a: parse(a.body) }); i = a.end; continue; } }
      if (ch === "{" || ch === "}" || ch === "$") { i += 1; continue; }
      if (/[A-Za-z]/.test(ch)) push("var", { s: ch }); else if (/[=<>]/.test(ch)) push("rel", { s: ch }); else if (/[+-]/.test(ch)) push("bin", { s: ch }); else if (ch === "'") push("sym", { s: "′" }); else push("ch", { s: ch });
      i += 1;
    }
    return out;
  }

  /* ---------- 純文字 ---------- */
  const SUP = { "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴", "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹", "+": "⁺", "−": "⁻" };
  const SUB = { "0": "₀", "1": "₁", "2": "₂", "3": "₃", "4": "₄", "5": "₅", "6": "₆", "7": "₇", "8": "₈", "9": "₉", "+": "₊", "−": "₋" };
  const HALF = { "1/2": "½", "1/3": "⅓", "2/3": "⅔", "1/4": "¼", "3/4": "¾", "1/8": "⅛" };
  // 從第一個字的括號一路包到最後一個字：(a + b)、|a − b|
  function enclosed(s) {
    const close = { "(": ")", "[": "]", "|": "|" }[s[0]]; if (!close) return false;
    for (let i = 1, depth = 1; i < s.length; i += 1) { if (s[i] === close) { depth -= 1; if (!depth) return i === s.length - 1; } else if (s[i] === s[0]) depth += 1; }
    return false;
  }
  // 單一符號（可以帶上下標）、一個數字、Δt、√n、sin θ：當分母時不必加括號
  const single = s => /^(\d+(\.\d+)?|[Δd]?[A-Za-zℏℓα-ωΑ-Ω][\u0300-\u036f\u20d7]?′?[₀-₉₊₋⁰¹²³⁴-⁹⁺⁻]*(_[^\s+−*/=()]+)?|[\u4e00-\u9fff]+)$/.test(s) || enclosed(s) ||
    (/^√/.test(s) ? single(s.slice(1)) : /^(sin|cos|tan)/.test(s) && single(s.slice(3).trim()));
  // 括號外面有加減（或 ×、·）的式子，當分子時要加括號
  function sum(s) {
    for (let i = 0, depth = 0, bar = false; i < s.length; i += 1) { if (/[([]/.test(s[i])) depth += 1; else if (/[)\]]/.test(s[i])) depth -= 1; else if (s[i] === "|") bar = !bar; else if (!depth && !bar && /[−+=±∓×·]/.test(s[i])) return true; }
    return false;
  }
  const mapped = (s, table) => { let out = ""; for (const c of s) { if (!table[c]) return null; out += table[c]; } return s ? out : null; };
  /* 前面沒有東西的 − 是負號，不是減號，不留空隙 */
  const unary = (n, prev) => /[-+±∓]/.test(n.s) && (!prev || /^(rel|bin|gap|fn)$/.test(prev.t) || (prev.t === "ch" && /[([,;|]/.test(prev.s)));
  /* 這個節點是不是一個量的開頭（前面的分式、下標要和它分清楚） */
  const quantity = n => !!n && (/^(var|big|sqrt|frac|accent|roman|fn)$/.test(n.t) || (n.t === "sym" && n.big) || (n.t === "ch" && /[\d([|]/.test(n.s)));
  const dot = n => !!n && n.t === "bin" && n.s === "·";
  function text(list, tight) {
    const nodes = list.filter(n => !(n.t === "ch" && n.s === " ")); let out = "";
    nodes.forEach((n, i) => {
      const prev = nodes[i - 1], next = nodes[i + 1], script = prev && /^su[bp]$/.test(prev.t), afterFn = prev && (prev.t === "fn" || (script && nodes[i - 2] && nodes[i - 2].t === "fn"));
      if (prev && prev.t === "sub" && n.t !== "fn" && quantity(n) && /_[^\s()]+$/.test(out) && !(n.s === "|" && out.split("|").length % 2 === 0)) out += " ";      // m_h c：不空一格會讀成 m_hc
      if (n.t === "frac") {
        // nv/2L 會被讀成 (nv/2)L，所以分母不是單一符號就加括號；後面還接著別的量、或前面是 sin⁻¹、ln 時整個分式再包一層，「(4π²/g)L」才不會被讀成 4π²/(gL)
        const a = text(n.a).trim(), b = text(n.b).trim(), half = HALF[a + "/" + b], s = half || (sum(a) ? "(" + a + ")" : a) + "/" + (single(b) ? b : "(" + b + ")");
        out += !half && (quantity(next) || afterFn || dot(prev) || dot(next) || (next && next.t === "sup")) ? "(" + s + ")" : s;
      } else if (n.t === "sqrt") { const a = text(n.a).trim(); out += "√" + (single(a) ? a : "(" + a + ")"); }
      else if (n.t === "sup" || n.t === "sub") {
        // 數字與正負號換成 Unicode 上下標；字母下標（K_a）的字形在中文字型裡常常缺字，維持 _ 的寫法。e^(−E_a/RT) 的括號不能省
        const up = n.t === "sup", s = text(n.a, true).trim(), m = mapped(s, up ? SUP : SUB);
        out += /^[°′*]$/.test(s) ? s : m != null ? m : (up ? "^" : "_") + (s.length > 1 && (up ? /[−+/*=\s]/ : /[−+/→]/).test(s) ? "(" + s + ")" : s);
      } else if (n.t === "accent") out += text(n.a) + ACCENT[n.kind];
      else if (n.t === "roman") out += text(n.a);
      else if (n.t === "over") { const label = [n.up, n.down].filter(Boolean).map(x => text(x)).join("／"); out += (/→/.test(text(n.base)) ? " →" : text(n.base).trim()) + (label ? "(" + label + ")" : "") + " "; }
      else if (n.t === "gap") out += " ";
      else if (n.t === "fn") out += (prev && (script || quantity(prev) || (prev.t === "ch" && prev.s === ")")) && !/[([]$/.test(out) ? " " : "") + n.s + (next && (/^su[bp]$/.test(next.t) || next.t === "frac" || (next.t === "ch" && /[([|]/.test(next.s))) ? "" : " ");
      else if (n.t === "rel" || n.t === "bin") { const s = n.s === "-" ? "−" : n.s; out += tight || s === "·" || (n.t === "bin" && unary(n, prev)) ? s : " " + s + " "; }
      else out += n.s === "," || n.s === ";" ? n.s + (tight ? "" : " ") : n.s;
    });
    return out;
  }
  const plain = latex => text(parse(String(latex || ""))).replace(/\s+/g, " ").replace(/ ([,;)])/g, "$1").trim();

  /* ---------- HTML ---------- */
  const THIN = "\u202f";                                   // 窄的不斷行空格：公式只在等號、箭頭後面換行（<wbr>）
  const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const RADICAL = '<svg viewBox="0 0 10 20" preserveAspectRatio="none" aria-hidden="true"><path d="M.5 12.4 3 11l3 7.6L9.9.6"/></svg>';
  const OPEN = '<svg class="fm-p" viewBox="0 0 6 20" preserveAspectRatio="none" aria-hidden="true"><path d="M5.2.8C.6 5.6.6 14.4 5.2 19.2"/></svg>', CLOSE = OPEN.replace("M5.2.8C.6 5.6.6 14.4 5.2 19.2", "M.8.8c4.6 4.8 4.6 13.6 0 18.4");
  const tall = nodes => nodes.some(n => (n.t === "frac" && !n.small) || (n.a && n.t !== "sup" && n.t !== "sub" && tall(n.a)));
  /* small：上下標裡面不再留空隙 */
  function html(list, small) {
    const nodes = list.filter(n => !(n.t === "ch" && n.s === " ")); let out = "";
    for (let i = 0; i < nodes.length; i += 1) {
      const n = nodes[i], prev = nodes[i - 1];
      if (n.t === "ch" && n.s === "(") {                    // 括號裡有直式分數時，括號跟著長高
        let depth = 0, j = i; for (; j < nodes.length; j += 1) { if (nodes[j].t !== "ch") continue; if (nodes[j].s === "(") depth += 1; else if (nodes[j].s === ")" && (depth -= 1) === 0) break; }
        const inside = nodes.slice(i + 1, j);
        if (j < nodes.length && tall(inside)) { out += '<span class="fm-g">' + OPEN + "<span>" + html(inside, small) + "</span>" + CLOSE + "</span>"; i = j; continue; }
      }
      if (n.t === "var") { let s = n.s; while (nodes[i + 1] && nodes[i + 1].t === "var") { i += 1; s += nodes[i].s; } out += "<i>" + s + "</i>"; }
      else if (n.t === "frac") out += '<span class="fm-f' + (n.small ? " is-small" : "") + '"><span>' + html(n.a, small) + "</span><span>" + html(n.b, small) + "</span></span>";
      else if (n.t === "sqrt") out += '<span class="fm-r">' + RADICAL + "<span>" + html(n.a, small) + "</span></span>";
      else if (n.t === "sup" || n.t === "sub") {
        const other = nodes[i + 1];                         // 同時有上下標：上下疊，不要一前一後
        if (other && other.t !== n.t && /^su[bp]$/.test(other.t)) { const up = n.t === "sup" ? n : other, down = n.t === "sup" ? other : n; out += '<span class="fm-s"><sup>' + html(up.a, true) + "</sup><sub>" + html(down.a, true) + "</sub></span>"; i += 1; }
        else out += /^[°′]$/.test(text(n.a)) ? text(n.a) : "<" + n.t + ">" + html(n.a, true) + "</" + n.t + ">";
      }
      else if (n.t === "accent") out += '<span class="fm-a is-' + n.kind + (/[A-Zbdfhklt]/.test(text(n.a)) ? " is-high" : "") + '">' + html(n.a, true) + "</span>";
      else if (n.t === "roman") out += html(n.a, small).replace(/<\/?i>/g, "");
      else if (n.t === "text") out += '<span class="fm-t">' + esc(n.s) + "</span>";
      else if (n.t === "over") out += '<span class="fm-o">' + (n.up ? "<small>" + html(n.up, true) + "</small>" : "") + "<span>" + html(n.base, true) + "</span>" + (n.down ? "<small>" + html(n.down, true) + "</small>" : "") + "</span>";
      else if (n.t === "gap") out += n.n ? '<span class="fm-q"> </span><wbr>' : THIN;
      else if (n.t === "fn") {                              // sin θ、cos²θ：函數前後留一點空隙，後面接括號就不用
        const after = nodes[i + 1] && /^su[bp]$/.test(nodes[i + 1].t) ? nodes[i + 2] : nodes[i + 1];
        out += (prev && (/^(var|big|su[bp]|frac|sqrt|accent)$/.test(prev.t) || (prev.t === "ch" && /\d/.test(prev.s))) ? THIN : "") + n.s;
        if (after !== nodes[i + 1]) { i += 1; out += "<" + nodes[i].t + ">" + html(nodes[i].a, true) + "</" + nodes[i].t + ">"; }
        if (after && !(after.t === "ch" && /[([|]/.test(after.s))) out += THIN;
      }
      else if (n.t === "rel") out += small ? esc(n.s) : '<span class="fm-m">' + esc(n.s) + "</span><wbr>";
      else if (n.t === "bin") {
        const s = n.s === "-" ? "−" : n.s;
        out += small || unary(n, prev) ? s : '<span class="fm-b">' + s + "</span>";
      }
      else if (n.t === "sym") out += n.big ? '<span class="fm-n">' + n.s + "</span>" : n.s;
      else if (n.t === "big") out += n.s;
      else out += n.s === "," || n.s === ";" ? n.s + (small ? "" : THIN) : esc(n.s);
    }
    return out;
  }
  const rich = latex => { const src = String(latex || "").replace(/\\[()[\]]/g, ""), nodes = parse(src); return '<span class="fm" role="math" aria-label="' + esc(plain(src)) + '">' + html(nodes, false) + "</span>"; };

  /*
   * 內文（不是公式）裡的下標和負號：V_A → V<sub>A</sub>、v_(頂,min)、-6 → −6。回傳已經跳脫過的 HTML。
   * TAIL（下標）和 minus 的規則與 sim-core.js 畫在畫布上的那一份相同（formula-text-test 會比對），關卡版和說明頁用這裡的。
   */
  const TAIL = /([A-Za-z\u0370-\u03ff₀-₉])_(\([^()]{1,8}\)|[A-Za-z0-9ᵢ]{1,3}|[\u03b1-\u03c9\u4e00-\u9fff])/g;
  const minus = s => (s.indexOf("-") < 0 ? s : s.replace(/(^|[\s(（[=＝:：,，、~≈<>≤≥×+/|→「])-(?=\.?\d)/g, "$1−"));
  const inline = s => esc(minus(String(s == null ? "" : s))).replace(TAIL, (m, a, b) => a + "<sub>" + b.replace(/^\(|\)$/g, "") + "</sub>");

  const api = { plain, rich, inline, minus, SUB: TAIL, HANDLED };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (root) root.PhysicsLabFormula = api;
})(typeof window !== "undefined" ? window : null);
