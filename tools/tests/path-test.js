/* 自學版：使用實際的實驗、進度存取與步驟卡，題庫以幾個能辨認的題號代替。 */
"use strict";
const { ROOT, makeEl } = require("./harness.js");
const fs = require("fs"), path = require("path"), vm = require("vm");
const R = require("./_lib.js").reporter(), PL = window.PhysicsLab;
window.PhysicsLabSafe = require("../../js/safe.js");
window.dispatchEvent = () => {};
Object.assign(global, {
  innerWidth: 1280, innerHeight: 800, scrollY: 0, history: window.history,
  addEventListener() {}, removeEventListener() {}, scrollBy() {},
  CustomEvent: class { constructor(type) { this.type = type; } },
  MutationObserver: class { observe() {} disconnect() {} }
});
// 補足 harness 缺少的 DOM 搬移操作，確保同一道題不會出現在多個容器。
document.createElement = tag => {
  const n = makeEl(tag);
  n.contains = child => { for (let p = child; p; p = p.parentNode) if (p === n) return true; return false; };
  Object.defineProperty(n, "lastChild", { get: () => n.children[n.children.length - 1] });
  for (const key of ["appendChild", "insertBefore"]) {
    const move = n[key];
    n[key] = (node, ref) => { if (node.parentNode) node.remove(); return move.call(n, node, ref); };
  }
  return n;
};
vm.runInThisContext(fs.readFileSync(path.join(ROOT, "js/sim-path.js"), "utf8"), { filename: "js/sim-path.js" });
const get = key => JSON.parse(localStorage.getItem(key));
const progress = () => get("pl-path").pendulum;
const set = (k, v) => localStorage.setItem(k, JSON.stringify(v));
let api, root;
const one = sel => root.querySelector(sel);
const all = sel => root.querySelectorAll(sel);
const current = () => all(".path-jump").findIndex(b => b.getAttribute("aria-current") === "step");
const next = () => one(".path-acts button").click();
function open(options = {}) {
  if (api) api.stop();
  const view = PL.el("div", "is-path"), finish = PL.el("div", null, view), quiz = PL.el("div", "practice-list", finish);
  quiz.dataset.state = "ready";
  document.getElementById = id => ({ "exp-view": view, "finish-card": finish, "practice-list": quiz })[id] || null;
  for (const suffix of ["q0", "q1", "num"]) {
    const item = PL.el("article", "practice-item", quiz);
    item.dataset.practiceId = "pendulum-" + suffix;
    if (options.due === suffix) item.classList.add("is-due");
    if (options.right) item.classList.add("is-solved");
    if (suffix === "num") {
      item.classList.add("practice-numeric"); item.dataset.practiceSeed = options.seed || "100";
      PL.el("input", "numeric-input", item);
    }
  }
  const id = options.id || "pendulum";
  root = PL.el("div", null, view); root.dataset.simId = id; root.isConnected = true;
  location.hash = "#" + id + (options.step ? "?step=" + options.step : "");
  api = PL.get(id).build(root);
  window.flushFrames(2);
}
R.section("有操作才記錄進度");
open();
R.ok(PL.path?.step === "guess", "初次進入單擺先預測");
one(".path-choice").click();
R.ok(progress().d.includes("guess"), "選好預測立即保存");
next(); next();
R.ok(PL.path.step === "why" && !progress().d.includes("try"), "略過動手不打勾");
PL.path.go("try");
all(".path-end")[0].click();
const span = Number(one(".path-meter").getAttribute("aria-valuenow"));
open();
R.ok(span > 0 && span < 100 && Number(one(".path-meter").getAttribute("aria-valuenow")) === span && !one(".path-verdict"), "重開保留比較進度，不提前顯示答案");
all(".path-end")[1].click();
R.ok(progress().d.includes("try") && !!one(".path-verdict") && !get("pl-path-try-pendulum"), "兩端比較完成後顯示讀數、清除暫存範圍");
R.section("接著上次的題目");
PL.path.go("use");
all(".path-jump")[2].click(); open();
R.ok(current() === 2 && get("pl-path-use-pendulum") === "pendulum-q1", "跳題與重開都依穩定題碼接續");
open({ due: "q0", step: "use" });
R.ok(current() === 1, "複習入口先顯示今天的題目");
all(".path-jump")[3].click();
one(".numeric-input").value = "1.5×10⁻²"; one(".numeric-input").dispatch("input");
open(); R.ok(one(".numeric-input").value === "1.5×10⁻²", "未送出的數值與科學記號仍然在");
open({ seed: "101" }); R.ok(!one(".numeric-input").value, "更換數字後不套舊草稿");
R.section("交作業與回頭練習");
function finishQuiz() {
  for (let i = 0; i < 6 && current() >= 0; i++) {
    if (all(".path-jump").length > 4 && current() === 4) one(".path-acts .path-link").click();
    else next();
  }
}
finishQuiz();
R.ok(!progress().d.includes("use") && !progress().n, "全部略過不可計為已交");
R.ok(all(".path-jump").length === 4 && !one(".path-duo"), "結算列出可補做的四題，不把延伸考題算入成績");
next(); R.ok(current() === 0, "能直接回到第一個未完成的挑戰");
set("pl-path", { pendulum: { s: "use", d: ["use"], r: 3, n: 4 } });
PL.path.go("why");
R.ok(progress().d.includes("use") && progress().r === 3, "另一頁剛交的作業不會被舊畫面清掉");
open({ step: "use" });
one(".sim-challenge").classList.add("is-cleared");
finishQuiz();
one(".path-acts .path-link").click();
R.ok(progress().r === 3 && !!one(".path-duo"), "再次交出部分成績，保留同一份作業較高的分數");
open({ step: "use", right: true });
one(".sim-challenge").classList.add("is-cleared");
finishQuiz();
R.ok(progress().d.includes("use") && progress().r === 4 && progress().n === 4 && !get("pl-path-use-pendulum"), "全部答對自動完成並清除題目位置");
R.ok(one(".path-duo").href === "duo/#pendulum", "學完可直接前往同一個實驗的關卡");
open({ id: "projectile", step: "try" });
const bar = one(".ctrl-stepper input");
R.ok(Number(bar.value) === 24, "步進器附加的滑桿與初值一致");
all(".path-end").forEach(b => b.click());
R.ok(get("pl-path").projectile.d.includes("try") && Number(bar.value) === 45, "點比較端點也能操作步進器，滑桿跟著變化");
const old = localStorage.setItem;
localStorage.setItem = () => { throw new Error("QuotaExceeded"); };
open({ step: "guess" });
R.ok(!!one(".path-warning").textContent, "本機空間不足會顯示提醒");
localStorage.setItem = old;
api.stop();
R.done();
