/*
 * practice-test.js — 自學版的題目：答案要對、答錯的要記得回來
 *
 *   1. 量測題（sim-quiz.js）：題目說「變成 4 倍」，就真的去拉滑桿量一次。
 *      用的取樣點和出題時不同，等於另外驗算一遍。
 *   2. 答錯的題目（practice.js）：隔天、再 3 天、再 7 天回來；三次都對才從清單拿掉。
 *   3. 每個實驗實際出的題目：寫好的兩題或三題，中間夾一題量測題，不再有樣板題。
 *   4. 章節檢核：12 個模組各 3 題，選項、正解、解析都齊全（以前在每個人的瀏覽器裡檢查，現在移到這裡）。
 */
"use strict";
require("./harness.js");
const fs = require("fs"), path = require("path");
const { reporter, allIds } = require("./_lib.js");
const PL = window.PhysicsLab, R = reporter(), ROOT = path.join(__dirname, "../..");
document.documentElement.getAttribute = () => "light";

/* ---------- 1. 量測題 ---------- */
R.section("量測題：拿實驗台重新量一次，答案要一樣");
let ctx = null;
PL._hooks.onBuilt(c => { ctx = c; });
const TIMES = { "十六分之一": 1 / 16, "八分之一": 1 / 8, "四分之一": 1 / 4, "一半": 1 / 2, "不變": 1, "2 倍": 2, "4 倍": 4, "6 倍": 6, "8 倍": 8, "16 倍": 16 };
const num = r => (r.number != null ? r.number : parseFloat(r.value));
const kinds = {}, bad = []; let total = 0, some = 0;
allIds(PL).forEach(id => {
  ctx = null;
  const root = document.createElement("div"), api = PL.get(id).build(root), c = ctx, list = c && c.insight && c.insight.quiz || [];
  if (list.length) some += 1;
  const base = c ? c.sliders.map(s => s.read()) : [];
  const read = (s, v, r) => { s.write(v); api.rerender(); const y = num(r); s.write(base[c.sliders.indexOf(s)]); api.rerender(); return y; };
  const span = (s, r, lo, hi) => { const ys = []; for (let i = 0; i <= 17; i += 1) ys.push(read(s, (lo == null ? s.min : lo) + ((hi == null ? s.max : hi) - (lo == null ? s.min : lo)) * i / 17, r)); const m = Math.max(...ys.map(Math.abs), 1e-12); return { ys, rel: (Math.max(...ys) - Math.min(...ys)) / m }; };
  const of = label => c.sliders.find(s => s.label === label);
  list.forEach(q => {
    total += 1; kinds[q.kind] = (kinds[q.kind] || 0) + 1;
    const s = q.rel.slider, r = q.rel.readout; let ok = true;
    if (new Set(q.wrong.concat(q.right)).size !== q.wrong.length + 1) ok = false;
    if (q.kind === "times") { const a = read(s, q.from, r), b = read(s, q.to, r); ok = ok && Math.abs(b / a / TIMES[q.right] - 1) < 0.03; }
    if (q.kind === "same") ok = ok && span(s, r, q.from, q.to).rel < 0.02 && q.wrong.every(w => { const o = c.insight.relations.find(x => x.slider === of(w) && x.readout === r); return span(of(w), r, o.from, o.to).rel > 0.03; });
    if (q.kind === "turn") { const y = span(s, r, q.from, q.to).ys, top = q.right[1] === "變" && q.right.indexOf("大") < q.right.indexOf("小"), m = y.indexOf(top ? Math.max(...y) : Math.min(...y)); ok = ok && m > 0 && m < y.length - 1; }
    if (q.kind === "way") { const y = span(s, r, q.from, q.to).ys; ok = ok && (q.right === "變大" ? y[y.length - 1] > y[0] : y[y.length - 1] < y[0]); }
    if (q.kind === "pick") { const y = span(s, r, q.from, q.to).ys, d = y[y.length - 1] - y[0]; ok = ok && (/變小/.test(q.prompt) ? d < 0 : /變大/.test(q.prompt) ? d > 0 : span(s, r, q.from, q.to).rel < 0.02); }
    if (!ok) bad.push(id + " " + q.kind + "：" + q.prompt + " → " + q.right);
  });
  try { (c.loops || []).forEach(l => l.stop()); if (api && api.stop) api.stop(); } catch (e) {}
});
R.ok(some > 190 && total > 400, some + " 個實驗出得了量測題，共 " + total + " 題", JSON.stringify(kinds));
R.ok(!bad.length, "每一題重新量都是同一個答案", bad.slice(0, 5).join("；"));

/* ---------- 2. 答錯的題目 ---------- */
R.section("答錯的題目會回來");
new Function("window", "document", fs.readFileSync(path.join(ROOT, "js/practice.js"), "utf8"))(window, document);
const mem = {}, list = document.createElement("div"); let day = 0;
const key = d => { const t = new Date(2026, 11, 25 + day); if (d) t.setTime(d.getTime()); return t.getFullYear() + "-" + String(t.getMonth() + 1).padStart(2, "0") + "-" + String(t.getDate()).padStart(2, "0"); };
const RealDate = Date;
const shifted = n => { day = n; };
global.Date = class extends RealDate { constructor(...a) { if (a.length) super(...a); else super(2026, 11, 25 + day); } };
const store = { get: (k, d) => (k in mem ? mem[k] : d), set: (k, v) => { mem[k] = JSON.parse(JSON.stringify(v)); }, object: k => Object.assign({}, mem[k] || {}), strings: k => (mem[k] || []).slice(), remove: k => { delete mem[k]; } };
const C = window.PhysicsLabCurriculum, f = { exp: C.modules[0].experiments[0], mod: C.modules[0], order: 0, indexInMod: 0 };
const REAL_BANK = window.PhysicsLabQuestionBank;
const makeNumber = window.PhysicsLabBuildNumericQuestion;
window.PhysicsLabQuestionBank = { [f.exp.id]: [0, 1].map(i => ({ type: "單選題", prompt: "題目 " + i, options: ["對", "錯一", "錯二", "錯三"], correct: 0, hint: "提示", answer: "解析" })) };
window.PhysicsLabBuildNumericQuestion = null;
const P = window.PhysicsLabPractice({ $: s => (s === "#practice-list" ? list : null), el: PL.el, C, byId: {}, store, engine: () => PL, fmtNumber: v => String(v), todayKey: key, typeset() {}, updateFinish() {}, openExp() {}, bridges: {} });
const id = f.exp.id + "-w0", item = () => list.querySelectorAll(".practice-item")[0];
const pick = right => { const b = item().querySelectorAll(".practice-option").find(o => (o.querySelector(".practice-option-text").textContent === "對") === right); b.click(); };
const due = () => item().classList.contains("is-due"), open = () => !item().querySelectorAll(".practice-option")[0].disabled;
P.render(f); pick(false);
R.ok(mem["pl-review"] && mem["pl-review"][id].d === "2026-12-26", "答錯：記下來，明天再做", JSON.stringify(mem["pl-review"]));
pick(true); P.render(f);
R.ok(mem["pl-review"][id].d === "2026-12-26" && !due() && !open(), "當天改對：今天算答對，明天還是要再做一次");
shifted(1); P.render(f);
R.ok(due() && open(), "隔天：題目重新打開"); pick(true);
R.ok(mem["pl-review"][id].d === "2026-12-29" && mem["pl-review"][id].n === 1, "答對：3 天後", mem["pl-review"][id].d);
shifted(4); P.render(f); pick(true);
R.ok(mem["pl-review"][id].d === "2027-01-05", "再答對：7 天後", mem["pl-review"][id].d);
shifted(11); P.render(f); pick(true);
R.ok(!mem["pl-review"][id], "三次都對：從清單拿掉");
// 讓舊答案正好落在本次正解的位置，排除洗牌順序造成的偶然差異。
mem["pl-review"][id] = { d: key(), n: 1 };
P.render(f);
R.ok(due() && open() && item().querySelectorAll(".practice-option").every(b => b.getAttribute("aria-checked") === "false"),
  "複習時所有選項都未選取，報讀器不會先念出舊答案");
pick(false); P.render(f);
R.ok(open() && !item().classList.contains("is-solved") && !mem["pl-practice-done"].includes(id) &&
  !(id in mem["pl-practice-answers"]) && mem["pl-review"][id].n === 0, "複習答錯後重新打開，不沿用之前的答對紀錄");
pick(true); P.render(f);
R.ok(!open() && !due() && mem["pl-review"][id].n === 0, "今天重試可改對，隔天仍會安排複習");
mem["pl-review"] = { [f.exp.id + "-q9"]: { d: "2026-12-01", n: 0 }, "別的實驗-q9": { d: "2026-12-01", n: 0 } }; P.render(f);
R.ok(!mem["pl-review"][f.exp.id + "-q9"] && mem["pl-review"]["別的實驗-q9"], "改版後不存在的題目自動清掉，不動別的實驗");
mem["pl-review"] = { [id]: { d: "2026-12-01", n: 0 } }; const bank2 = window.PhysicsLabQuestionBank; window.PhysicsLabQuestionBank = {}; const left = P.render(f);
R.ok(mem["pl-review"][id], "題庫沒載到（離線）的時候，複習紀錄留著");
R.ok(left === 0, "一題都沒有時回報 0 題，重試按鈕另由瀏覽器實測", String(left));
window.PhysicsLabQuestionBank = bank2;
R.section("提示與訂正");
mem["pl-review"] = {}; mem["pl-practice-done"] = []; mem["pl-practice-answers"] = {};
P.render(f);
item().querySelector(".practice-ask").click();
pick(true);
R.ok(!open() && item().dataset.helped === "true" && item().dataset.practiceId === id && item().dataset.review === "tomorrow" &&
  mem["pl-practice-done"].includes(id) && mem["pl-review"][id].d === "2027-01-06", "看提示後答對照樣得分，明天再練");
mem["pl-review"][id] = { n: 2, d: key() };
P.render(f);
item().querySelectorAll(".practice-ask")[1].click(); pick(true);
R.ok(!due() && mem["pl-review"][id].n === 0 && item().dataset.review === "tomorrow", "到期時先看解析，不能當成第三次獨立答對");
mem["pl-review"][id] = { n: 2, d: key() };
P.render(f); pick(true);
R.ok(item().dataset.review === "complete" && !mem["pl-review"][id], "三次獨立答對，當場確認複習完成");
mem["pl-review"][id] = { n: 1, d: key() }; P.render(f);
const options = item().querySelectorAll(".practice-option").filter(b => b.querySelector(".practice-option-text").textContent !== "對");
options[0].click(); options[0].click();
R.ok(item().querySelector(".practice-feedback").textContent.includes("提示"), "連點同一個錯誤選項不累加排除數");
options[1].click();
R.ok(item().querySelectorAll(".is-incorrect").length === 2 && item().querySelector(".practice-feedback").textContent.includes("排除"),
  "第二個錯誤選項保留排除痕跡，改給比較提示");
pick(true);
R.ok(item().querySelector(".practice-feedback").textContent.includes("訂正") && item().dataset.review === "tomorrow", "訂正後指出下次練習時間");
R.section("數值題的輸入和隔日換題");
window.PhysicsLabBuildNumericQuestion = (_, seed) => ({ type: "計算題", prompt: String(seed), answer: -15 });
const numberCard = () => list.querySelector(".practice-numeric");
const numberPrompt = () => numberCard().querySelector(".practice-question").textContent;
const enterNumber = v => {
  numberCard().querySelector(".numeric-input").value = v;
  numberCard().querySelector(".numeric-submit").click();
};
P.render(f);
const original = numberPrompt();
enterNumber("-1,5");
R.ok(numberCard().querySelector(".practice-feedback").textContent === "請先輸入一個數值。", "錯誤的千分位不能當成正確答案");
enterNumber("−１．５Ｅ１"); P.render(f);
R.ok(original === numberPrompt() && numberCard().querySelector(".practice-status").textContent === "答對", "接受課本負號、全形與科學記號，重開同一題保留作答");
enterNumber("");
R.ok(numberCard().dataset.solved === "true" && mem["pl-practice-done"].includes(f.exp.id + "-num") &&
  numberCard().querySelector(".practice-feedback").textContent === "請先輸入一個數值。", "誤送空白只提醒輸入，交作業仍保留這題分數");
enterNumber("15"); P.render(f);
R.ok(original === numberPrompt() && numberCard().dataset.solved === "false" && numberCard().querySelector(".practice-feedback").hidden &&
  !mem["pl-practice-done"].includes(f.exp.id + "-num"), "數值題改答錯誤，重開時保留同一道題且不把它判為答對");
enterNumber("15");
R.ok(numberCard().querySelector(".practice-feedback").textContent.includes("正負號"), "數值大小對、符號相反，先提醒符號");
enterNumber("−1.5 × 10¹");
R.ok(numberCard().dataset.solved === "true", "接受課本的上標科學記號");
enterNumber("-150 × 10^-1");
R.ok(numberCard().dataset.solved === "true", "接受鍵盤輸入的十次方記號");
shifted(12); P.render(f);
const today = numberPrompt();
R.ok(original !== today && numberCard().querySelector(".practice-feedback").hidden, "隔天的數值題不會先公布答案");
enterNumber("-15");
numberCard().querySelectorAll(".practice-btn").find(b => b.textContent === "換一題").click();
R.ok(today !== numberPrompt() && list.querySelectorAll(".practice-numeric").length === 1 &&
  numberCard().querySelector(".practice-feedback").hidden, "換一題只替換當前數值題並清除舊的得分");
window.PhysicsLabBuildNumericQuestion = makeNumber;
const pendulum = { exp: { id: "pendulum" } };
P.render(pendulum);
const pendulumCard = numberCard(), pendulumSeed = +pendulumCard.dataset.practiceSeed;
const pendulumQuestion = makeNumber("pendulum", pendulumSeed);
enterNumber(String(pendulumQuestion.answer / (2 * Math.PI)));
R.ok(pendulumCard.querySelector(".practice-feedback").textContent.includes("2π") && pendulumCard.dataset.review === "tomorrow",
  "單擺漏乘 2π 時給對應提示");
enterNumber(String(pendulumQuestion.answer / 2));
R.ok(pendulumCard.querySelector(".practice-feedback").textContent.includes("半個週期"), "半週期與全振動分開回饋");
enterNumber(String(pendulumQuestion.answer));
R.ok(pendulumCard.dataset.solved === "true" && pendulumCard.dataset.review === "tomorrow", "當場訂正數值題不影響隔日練習");
const damp = makeNumber("damped-oscillation", 95);
const shown = Number(damp.steps[2].match(/≈ ([\d.]+) cm/)[1]);
R.ok(Math.abs(shown / damp.answer - 1) <= damp.tolerance, "阻尼振動標示的振幅能通過該題的判分容差");
const rods = makeNumber("rail-rods", 4);
R.ok(rods.unit === "m/s" && !rods.prompt.includes("焦耳熱") && rods.steps.some(s => s.includes("焦耳熱")), "雙棒題只問能作答的速度，焦耳熱作延伸說明");
window.PhysicsLabBuildNumericQuestion = null;
global.Date = RealDate;

/* ---------- 3. 每個實驗實際會出哪幾題 ---------- */
R.section("每個實驗出的題目");
window.PhysicsLabQuestionBank = REAL_BANK; Object.keys(mem).forEach(k => delete mem[k]);
const counts = {}, odd = []; let linked = 0;
C.modules.forEach(mod => mod.experiments.forEach((exp, i) => {
  ctx = null; const api = PL.get(exp.id).build(document.createElement("div")), c = ctx;
  P.render({ exp, mod, order: 0, indexInMod: i });
  const cards = list.querySelectorAll(".practice-item"), types = cards.map(n => n.querySelector(".practice-type").textContent.replace(/^Q\d+ · /, "")), at = types.indexOf("量測題"), own = REAL_BANK[exp.id].length;
  counts[cards.length] = (counts[cards.length] || 0) + 1;
  if (at >= 0) linked += 1;
  if (cards.length < 2 || cards.length > 4 || (at >= 0 && (at !== 1 || own !== 2)) || types.filter(t => t !== "量測題").length !== own) odd.push(exp.id + "：" + types.join("、"));
  try { (c.loops || []).forEach(l => l.stop()); if (api && api.stop) api.stop(); } catch (e) {}
}));
R.ok(!odd.length, "每個實驗 2 到 4 題，寫好的題目都在；量測題夾在兩題中間（" + linked + " 個實驗有）", odd.slice(0, 5).join("；") || JSON.stringify(counts));

/* ---------- 4. 章節檢核 ---------- */
R.section("章節檢核題庫");
const wrong = C.modules.filter(m => (P.checkpoints[m.id] || []).length !== 3 || P.checkpoints[m.id].some(q => !q.prompt || !q.explanation || !Array.isArray(q.choices) || q.choices.length !== 4 || !(q.correct >= 0 && q.correct < 4)));
R.ok(!wrong.length, C.modules.length + " 個模組各 3 題，四個選項、正解與解析都齊全", wrong.map(m => m.id).join("、"));
R.section("章節檢核能只重練錯題");
const panel = document.createElement("div"), content = document.createElement("div");
const mod = C.modules[0], to = C.modules[1].experiments[0].id;
let opened = "", closed = 0;
const CP = window.PhysicsLabPractice({ $: s => s === "#checkpoint-content" ? content : panel,
  el: PL.el, C, byId: { [to]: true }, store, todayKey: key, openExp(id) { opened = id; } });
const cpKey = "pl-checkpoint-" + mod.id;
const answer = right => {
  const q = CP.checkpoints[mod.id].find(o => o.prompt === content.querySelector(".checkpoint-question").textContent);
  const b = content.querySelectorAll(".checkpoint-choice").find(n => (n.querySelector(".checkpoint-choice-label").textContent === q.choices[q.correct]) === right);
  b.click();
  content.querySelector(".checkpoint-next").click();
};
CP.checkpoint(mod, C.modules[1], to);
answer(false); answer(true); answer(false);
R.ok(mem[cpKey].score === 1 && mem[cpKey].missed.join() === "0,2" && content.querySelectorAll(".checkpoint-review-item").length === 3,
  "第一次檢核保留未答對的題目與原始成績");
content.querySelector(".checkpoint-retry").click();
answer(true); answer(false);
R.ok(mem[cpKey].score === 2 && mem[cpKey].firstScore === 1 && mem[cpKey].missed.join() === "2" && mem[cpKey].reviewedAt,
  "第一次答對的那題不用重做，訂正後合計答對兩題");
content.querySelector(".checkpoint-retry").click();
CP.leaveCheckpoint();
R.ok(opened === to && mem[cpKey].score === 2 && !mem[cpKey].skipped, "重練時離開，仍保留已完成的成績並前進");
CP.checkpoint(mod, null, null, () => { closed++; });
R.ok(content.querySelector(".checkpoint-question").textContent === CP.checkpoints[mod.id][2].prompt, "從首頁再開，直接練上回沒答對的題目");
answer(true);
R.ok(!content.querySelector(".checkpoint-retry") && mem[cpKey].score === 3 && mem[cpKey].firstScore === 1, "全部訂正，保留初次成績");
content.querySelector(".checkpoint-next").click();
R.ok(closed === 1 && !CP.checking && panel.hidden, "從首頁進入的檢核可通知首頁更新");
mem[cpKey] = { score: 1, total: 3 };
CP.checkpoint(mod, null, null);
answer(true); answer(true); answer(true);
R.ok(mem[cpKey].score === 3 && mem[cpKey].firstScore === 1, "舊存檔只有總分時重練三題");
CP.leaveCheckpoint();
R.done();
