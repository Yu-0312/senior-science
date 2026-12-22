/*
 * exam-brief.js — 出一題考題講解需要知道的事，濃縮成幾行
 *
 *   node tools/exam-brief.js lorentz            印出這個實驗的滑桿、讀數、實測關係與鏡位
 *   node tools/exam-brief.js lorentz pendulum   一次印好幾個
 *
 * 用途：要請 AI（或自己）替某個實驗出題時，把這幾行連同 docs/exam-cards.md 的格式貼給它就夠了，
 * 不必讓它讀整份實驗程式。題目寫好放進 js/exam-cards.js，再跑 node tools/tests/exam-test.js 核對答案。
 */
const say = console.log; console.log = console.info = () => {};      // 引擎載入時的版本訊息不要印：這裡的每個字都會貼給 AI
require("./tests/harness.js");
const { loadScenes } = require("./tests/_lib.js");
const PL = window.PhysicsLab;
document.documentElement.getAttribute = () => "light";
const { defs } = loadScenes();

let ctx = null; PL._hooks.onBuilt(c => { ctx = c; });
const n = v => (typeof v === "number" ? String(+v.toFixed(4)) : v);
process.argv.slice(2).forEach(id => {
  if (!PL.get(id)) { say("沒有這個實驗：" + id); return; }
  const root = document.createElement("div"); root.dataset = { simId: id };
  const api = PL.get(id).build(root), L = PL.lesson(id) || {}, def = defs[id];
  say("# " + id + "　" + L.title);
  say("滑桿：" + ctx.sliders.map(s => s.label + " " + n(s.min) + "~" + n(s.max) + (s.unit ? " " + s.unit : "") + "（預設 " + n(s.initial) + "）").join("；"));
  say("讀數：" + ctx.readouts.map(r => r.label + "＝" + r.value + (r.unit ? " " + r.unit : "")).join("；"));
  const rel = (ctx.insight ? ctx.insight.relations : []).filter(r => r.direction !== "none" && !r.slider.named);
  say("關係：" + rel.map(r => r.slider.label + "→" + r.readout.label + (r.direction === "flat" ? " 不變" : r.exponent != null && r.r2 > 0.999 ? " ∝^" + n(+r.exponent.toFixed(2)) : r.direction === "up" ? " 變大" : r.direction === "down" ? " 變小" : " 先增後減")).join("；"));
  if (def) say("鏡位：" + def.views.map(v => v.id + "＝" + v.label).join("、") + "\n提問：" + (def.question || "") + "／" + (def.answer || ""));
  if (api && api.stop) api.stop(); if (root._plAbort) root._plAbort.abort();
});
process.exit(0);
