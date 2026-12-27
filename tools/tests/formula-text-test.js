/*
 * formula-text-test.js — 公式排版（js/formula.js）：不可以漏掉符號，也不可以排錯
 *
 * 實驗頁、題目、說明頁、學習單和關卡版的公式都由這一支排：rich() 是畫面上的樣子，plain() 是報讀器念的純文字。
 * 2026-11 以前轉換器只認得一小撮指令，其他一律略過：
 * N₂ + 3H₂ ⇌ 2NH₃ 變成「N₂+3H₂2NH₃」，「濃度↑ → 速率↑」掉了箭頭，三站共 81 條公式意思走樣。
 * 這裡逐條檢查：課程與題庫用到的每一個 LaTeX 指令都要有對應，轉出來不能殘留 \ 或大括號。
 */
require("./harness.js");
const fs = require("fs");
const path = require("path");
const { reporter } = require("./_lib.js");
const R = reporter();
const { plain, rich, HANDLED } = require(path.join(process.cwd(), "js/formula.js"));
const handled = new Set(HANDLED);

const C = window.PhysicsLabCurriculum;
const QB = window.PhysicsLabQuestionBank || {};
const sources = [];
C.modules.forEach(m => m.experiments.forEach(e => {
  if (e.formula) sources.push([e.id + " 公式", e.formula]);
  (e.points || []).forEach((p, i) => { if (/\\[a-zA-Z]/.test(p)) sources.push([e.id + " 重點" + (i + 1), p]); });
  if (/\\[a-zA-Z]/.test(e.concept || "")) sources.push([e.id + " 概念", e.concept]);
  (QB[e.id] || []).forEach((q, i) => { if (q.formula) sources.push([e.id + " 第 " + (i + 1) + " 題", q.formula]); });
}));

R.section("每一個 LaTeX 指令都有純文字對應");
const unknown = {};
sources.forEach(([where, src]) => {
  for (const m of src.matchAll(/\\([A-Za-z]+)/g)) if (!handled.has(m[1])) (unknown[m[1]] = unknown[m[1]] || []).push(where);
});
const names = Object.keys(unknown);
R.ok(names.length === 0, "課程用到的指令都認得（共 " + sources.length + " 段含公式的文字）",
  names.map(n => "\\" + n + "：" + unknown[n].slice(0, 3).join("、")).join("\n      "));

R.section("轉出來的文字乾淨");
const dirty = sources.map(([where, src]) => [where, plain(src)])
  .filter(([, out]) => /[\\{}]/.test(out));
R.ok(dirty.length === 0, "沒有殘留 \\ 或大括號", dirty.slice(0, 5).map(d => d[0] + "：" + d[1]).join("\n      "));

R.section("抽查");
const sample = (latex, expect) => R.ok(plain(latex) === expect, latex + " → " + expect, "得到 " + plain(latex));
sample("\\text{N}_2+3\\text{H}_2\\rightleftharpoons2\\text{NH}_3", "N₂ + 3H₂ ⇌ 2NH₃");
sample("\\text{Zn}+\\text{Cu}^{2+}", "Zn + Cu²⁺");
sample("r\\approx10^{-15}\\,\\text{m}", "r ≈ 10⁻¹⁵ m");
sample("\\tfrac12 mv^2", "½mv²");                       // 分數可以不加大括號：以前印成「12 mv²」
sample("\\dfrac1\\lambda=R\\left(\\dfrac1{n_f^2}-\\dfrac1{n_i^2}\\right)", "1/λ = R(1/n_f² − 1/n_i²)");
sample("u=\\dfrac{s}{\\sqrt n}", "u = s/√n");
sample("v=\\sqrt{2gh}", "v = √(2gh)");
sample("T^2=\\dfrac{4\\pi^2}{g}L", "T² = (4π²/g)L");
sample("f=\\dfrac{nv}{2L}", "f = nv/(2L)");
sample("\\theta_c=\\sin^{-1}\\dfrac{n_2}{n_1}", "θ_c = sin⁻¹(n₂/n₁)");    // 不能念成 (sin⁻¹n₂)/n₁
sample("m_hc(T_h-T_f)", "m_h c(T_h − T_f)");              // 不空一格會讀成「m_hc」
sample("v_{A/B}=v_A-v_B", "v_(A/B) = v_A − v_B");
sample("I=I_0\\cos^2\\theta", "I = I₀ cos²θ");
sample("m=0,\\pm1", "m = 0, ±1");                       // ± 在前面沒有東西時是正負號，不留空隙
sample("g=9.8\\ \\mathrm{m/s^2}", "g = 9.8 m/s²");
sample("pK_a", "pK_a");
sample("k=Ae^{-E_a/RT}", "k = Ae^(−E_a/RT)");
sample("q_{\\text{放}}=q_{\\text{吸}}", "q_放 = q_吸");
sample("x_\\text甲=x_\\text乙", "x_甲 = x_乙");             // 下標是「\\text 加上它自己的參數」
sample("\\eta\\times100\\%", "η × 100%");
sample("90^{\\circ}", "90°");
sample("A\\xrightarrow{\\text{加熱}}B", "A →(加熱) B");
sample("\\underset{\\text{升溫}}{\\overset{\\text{過熱}}{\\rightleftharpoons}}", "⇌(過熱／升溫)");

R.section("排成 HTML");
{
  // 標籤要成對、不能有沒跳脫的 <，畫面上的字和純文字說的是同一條式子
  const bad = [], strip = h => h.replace(/<[^>]*>/g, "").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/[\s\u202f\u2009]+/g, "");
  sources.forEach(([where, src]) => {
    const h = rich(src), open = [];
    for (const m of h.matchAll(/<(\/?)([a-z]+)([^>]*)>/g)) { if (m[2] === "wbr" || /\/$/.test(m[3])) continue; if (!m[1]) open.push(m[2]); else if (open.pop() !== m[2]) { bad.push(where + "：標籤沒有成對"); break; } }
    if (open.length) bad.push(where + "：標籤沒有關");
    if (/[\\{}]/.test(strip(h))) bad.push(where + "：殘留 LaTeX：" + strip(h));
    // 把兩邊都拿掉排版用的符號之後，剩下的字母、數字和文字要一樣多
    const letters = t => t.normalize("NFKD").replace(/[^A-Za-z0-9\u0370-\u03ff\u4e00-\u9fff]/g, "").split("").sort().join("");
    if (letters(strip(h)) !== letters(plain(src))) bad.push(where + "：畫面 " + strip(h) + "｜文字 " + plain(src));
  });
  R.ok(!bad.length, sources.length + " 段公式的標籤都成對，畫面和純文字的字母、數字一致", bad.slice(0, 6).join("\n      "));
  R.ok(/<span class="fm-f is-small"><span>1<\/span><span>2<\/span><\/span><i>mv<\/i><sup>2<\/sup>/.test(rich("\\tfrac12 mv^2")), "½mv²：分數上下疊，平方在右上角", rich("\\tfrac12 mv^2"));
  R.ok(/role="math" aria-label="v = √\(2gh\)"/.test(rich("v=\\sqrt{2gh}")), "報讀器念的是純文字版本", rich("v=\\sqrt{2gh}"));
  R.ok(/&lt;/.test(rich("\\eta<1")) && !/<1/.test(rich("\\eta<1")), "小於號有跳脫，不會被當成標籤", rich("\\eta<1"));
}

R.section("內文裡的下標和負號");
{
  const fs = require("fs"), path = require("path"), F = require(path.join(process.cwd(), "js/formula.js"));
  const core = fs.readFileSync(path.join(process.cwd(), "js/sim-core.js"), "utf8"), rule = (src, name) => (src.match(new RegExp("const " + name + " = (?:s => \\([^\\n]*?s\\.replace\\()?(/.*?/g)")) || [])[1];
  R.ok(String(F.SUB) === rule(core, "SUB"), "畫布（sim-core.js）和內文（formula.js）用同一條下標規則", rule(core, "SUB"));
  R.ok(rule(fs.readFileSync(path.join(process.cwd(), "js/formula.js"), "utf8"), "minus") === rule(core, "minus"), "負號也是同一條規則", rule(core, "minus"));
  R.ok(F.inline("θ_c 從 -6 到 v_(頂,min) <b>") === "θ<sub>c</sub> 從 −6 到 v<sub>頂,min</sub> &lt;b&gt;", "θ_c 變真的下標、-6 變 −6，角括號有跳脫", F.inline("θ_c 從 -6 到 v_(頂,min) <b>"));
  R.ok(F.minus("p-n、5-10、2026-12-27、10⁻³") === "p-n、5-10、2026-12-27、10⁻³", "範圍、日期、p-n 的連字號不動");
}
R.done();
