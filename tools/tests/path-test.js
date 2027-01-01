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
R.section("自己選點才算證據");
const start = id => open({id,step:"try"});
const spanOf = id => get("pl-path-try-"+id);
const pairOf = id => get("pl-path-pair-"+id);
const marked = id => (get("pl-path")[id].d||[]).includes("try");
const move = (x, input=one(".is-key input")) => {
  input.value=String(x);
  for(const type of ["input","change"])input.dispatch(type);
};
const accel="uniform-accel";
start(accel);
const grip=one(".is-key input");
move(+grip.value);
R.ok(!spanOf(accel)&&!pairOf(accel), "載入和原地重繪不可算成第一筆");
grip.dispatch("pointerdown");
move(-6);move(6);move(-4);
R.ok(!marked(accel)&&!spanOf(accel), "同一次拖曳在兩端來回，沒有放手不記錄");
grip.dispatch("pointercancel");
R.ok(!marked(accel)&&!spanOf(accel), "取消手勢不留下滑過的數字");
grip.dispatch("pointerdown");
move(5);move(-2);grip.dispatch("pointerup");
const partial=spanOf(accel);
R.ok(partial?.lo===-2&&partial.hi===-2&&!marked(accel)&&one(".path-reference"), "只留下放手時選定的第一筆");
R.ok(window.PhysicsLabSafe.saveEntryOk("pl-path-try-"+accel,JSON.stringify(partial)), "單點暫存可沿用學習紀錄匯出格式");
start(accel);
R.ok(one(".path-reference")&&!one(".path-verdict")&&!marked(accel), "第一筆重開仍在，預設值不補成第二筆");
move(-5);
R.ok(!marked(accel)&&!one(".path-verdict"), "加速度同為負值，還沒有檢查負到正的預測");
move(3);
const measured=pairOf(accel);
R.ok(marked(accel)&&measured?.lo===-5&&measured.hi===3&&measured.left.y===-9&&measured.right.y===15, "自行選擇負值和正值，比較實際速度，不必按兩端");
start(accel);
R.ok(one(".path-verdict")&&one(".path-verdict").textContent.includes("上次"), "重整後保留學生實際對照");
all(".path-end")[0].click();
R.ok(!one(".path-verdict")&&pairOf(accel)?.hi===3, "重做時尚未完成新對照，不抹掉上一次的證據");
const time="reaction-time";
start(time);
move(15);move(31);
R.ok(!marked(time), "反應距離都已超過 10 m，尚未取得界線兩側的讀數");
move(12);
R.ok(marked(time)&&pairOf(time)?.left.y===9, "12 m/s 和 31 m/s 的讀數跨越 10 m");
start("freefall");
move(10);move(30);
R.ok(!marked("freefall"), "三倍高度還未達成四倍高度試驗");
move(40);
R.ok(marked("freefall")&&one(".path-scale"), "四倍高度可以比較落下時間");
start("incline");
move(25);move(60);
R.ok(!marked("incline"), "兩次均往下滑，仍需找未滑動的坡度");
move(5);
R.ok(marked("incline"), "找到運動與靜止兩種情況");
start("photoelectric");
move(3);move(4);
R.ok(!marked("photoelectric"), "兩次能量差均為負，仍需跨過門檻");
move(9);
R.ok(marked("photoelectric")&&pairOf("photoelectric")?.hi===9, "門檻兩側可用自選頻率");
start("bohr-hydrogen");
const jumps=all(".path-end");
jumps[0].click();jumps[1].click();
R.ok(!marked("bohr-hydrogen")&&one(".path-flat"), "連動改變高能階，不會混用原本的讀數");
jumps[0].click();
R.ok(marked("bohr-hydrogen"), "保持同一高能階再比較");
start("polarization");
const ends=all(".path-end");
ends[0].click();ends[2].click();
R.ok(!marked("polarization"), "偏振需另找谷底，兩端仍不足");
ends[1].click();
R.ok(marked("polarization")&&pairOf("polarization")?.middle?.x===90, "取得內部極小值後顯示三筆");
R.section("對照必須能從畫面驗算");
start("rolling-motion");
const slope=one(".is-key input");
slope.dispatch("keydown",{key:"ArrowUp"});
move(29);move(30);move(31);
R.ok(!spanOf("rolling-motion")&&!marked("rolling-motion"),"按住鍵經過 30° 只算預覽");
slope.dispatch("keyup",{key:"ArrowUp"});
move(30);
R.ok(!marked("rolling-motion"),"30° 和 31° 同側，界線不重複計入");
move(29);
R.ok(marked("rolling-motion")&&pairOf("rolling-motion")?.lo===29,"改到小於 30° 可完成滾動對照");
start("friction-thermal");
move(.1);move(.8);
const heat=pairOf("friction-thermal");
const initialSpeed=Math.sqrt(2*.8*9.8*8);
R.ok(marked("friction-thermal")&&Math.abs(heat.left.y-.1*9.8*8)<1e-8&&Math.abs(.5*initialSpeed**2-heat.right.y)<1e-8,
  "同一停止距離 8 m，1 kg 木塊的初動能與摩擦生熱相符");
start("electromagnet");
move(700);
R.ok(one(".path-meter").getAttribute("aria-valuetext")==="最多一半","先選大匝數時，提示可反向取樣");
move(350);
const coil=pairOf("electromagnet");
R.ok(marked("electromagnet")&&Math.abs(coil.left.y*2-coil.right.y)<1e-8,
  "固定電流和鐵芯，兩次讀數可比較每匝磁場");
start("electromagnet");
move(400);
const currentDial=one(".is-rest input");
const turns=one(".is-key input");
turns.dispatch("pointerdown");
move(2,currentDial);move(500);move(400);move(1.7,currentDial);
turns.dispatch("pointercancel");
R.ok(spanOf("electromagnet")?.hi===400,"連動調整取消時還原兩項設定，不丟掉選好的第一點");
move(2,currentDial);
R.ok(!spanOf("electromagnet")&&pairOf("electromagnet")?.lo===350&&!one(".path-verdict"),
  "修改電流只清空該次草稿，仍保留舊的完整對照");
move(200);
const elsewhere=spanOf("electromagnet");
elsewhere.lo=elsewhere.hi=450;
elsewhere.left=elsewhere.right={...elsewhere.left,x:450,y:226.19467,text:"226.19"};
set("pl-path-try-electromagnet",elsewhere);
move(2.1,currentDial);
R.ok(spanOf("electromagnet")?.hi===450,"條件改變也不能抹掉另一個分頁新選的讀數");
start("resonance-tube");
move(2);move(1);
const pipe=pairOf("resonance-tube");
R.ok(pipe?.left.y===2&&Math.abs(pipe.right.y-2/3)<1e-8,"管長 0.5 m，閉管基音與下一個共鳴的波長");
start("seismic-waves");
move(.2);move(.55);
R.ok(!marked("seismic-waves")&&spanOf("seismic-waves").right.y>spanOf("seismic-waves").left.y,
  "接近共振時讀值增加，頻率較高不代表一定有隔震效果");
move(1.2);
R.ok(pairOf("seismic-waves")?.right.y<1,"超過自然頻率的 √2 倍才有隔震效果");
PL.path.go("why");
R.ok(one(".path-law")?.textContent.includes("共振"),"說明不把跨過共振前後的趨勢當成單調");
start("seismic-triangulation");
move(11);move(12);
const quake=pairOf("seismic-triangulation");
R.ok(!!quake&&Math.abs(quake.left.y-11*6.2/.73)<1e-8&&quake.left.y<100&&quake.right.y>=100,
  "由 P、S 波到時差估算震源距離，11 秒和 12 秒分居 100 km 兩側");
start("fizeau-light-speed");
move(1060);move(1100);
const wheel=pairOf("fizeau-light-speed");
R.ok(!!wheel&&Math.abs(wheel.left.y-1060*8*2*8633/2.9979e8)<1e-8&&wheel.left.y<.5&&wheel.right.y>=.5,
  "光來回一次，齒輪的轉動跨越半個齒距");
start("prism-spectrometer");
move(45);move(60);
R.ok(pairOf("prism-spectrometer")?.hi===60,"頂角 60° 歸在大角一側");
start("thin-film");
move(200);move(350);
R.ok(!marked("thin-film"),"模型選出的兩個增強波長都不短於 400 nm，還沒有完成");
move(220);
const film=pairOf("thin-film");
R.ok(film?.lo===220&&film.left.y<400&&film.right.y>400,
  "膜厚介於前兩筆之間，增強波長可能跳到另一階，能採用這筆反例");
move(150);
const reverse=pairOf("thin-film");
R.ok(reverse?.lo===150&&reverse.hi===220&&reverse.left.y>400&&reverse.right.y<400,
  "換到更薄的膜，也要留下對應的另一側讀數");
PL.path.go("why");
R.ok(one(".path-law")?.textContent.includes("550 nm"),"模型選出代表波長的規則可查");
start("four-stroke-engine");
move(2300);move(3000);
R.ok(pairOf("four-stroke-engine")?.hi===3000,"引擎轉速以每分鐘 3000 轉為分界");
start("mutual-induction");
move(20);move(40);
R.ok(one(".is-key .readout-label")?.textContent.includes("大小")&&
  one(".path-result")?.textContent.includes("大小")&&pairOf("mutual-induction")?.readout==="感應電壓",
  "互感電表和證據都指出大小，筆記保留原來的量名");
R.section("舊紀錄與外部條件");
for(const [id,readout] of [["thin-film","反射最強的波長 λ"],["four-stroke-engine","輸出功率 P = W × (rpm/2) / 60"]]){
  const pair=pairOf(id);
  set("pl-path-pair-"+id,{...pair,readout});
  start(id);
  R.ok(one(".path-verdict")?.textContent.includes("上次"),id+" 保留舊量名的對照");
}
const legacy=pairOf("pendulum");
legacy.lo=1.5;
legacy.left={...legacy.left,x:1.5,y:2.46,text:"2.46"};
delete legacy.selected;
set("pl-path-pair-pendulum",legacy);
const oldPath=get("pl-path");
oldPath.pendulum.d.push("try");set("pl-path",oldPath);
start("pendulum");
R.ok(one(".path-verdict")?.textContent.includes("2.46")&&marked("pendulum"),"舊版六成區間仍可複習，新版的倍率條件不追溯");
const parked="motion-sensor";
start(parked);
all(".path-end")[0].click();
const oldSpan=spanOf(parked);delete oldSpan.selected;
oldSpan.hi=8;oldSpan.right={...oldSpan.right,x:8,y:2.5,text:"2.5"};
set("pl-path-try-"+parked,oldSpan);
start(parked);
all(".path-end")[1].click();
R.ok(!marked(parked)&&spanOf(parked)?.lo===16,"舊草稿中無法分辨是否親選的預設值不會代答");
all(".path-end")[0].click();
R.ok(marked(parked)&&one(".path-scale")?.textContent.includes("3.2"),"從兩次距離與速度反推移動時間");
const old = localStorage.setItem;
localStorage.setItem = () => { throw new Error("QuotaExceeded"); };
open({ step: "guess" });
R.ok(!!one(".path-warning").textContent, "本機空間不足會顯示提醒");
localStorage.setItem = old;
api.stop();
R.done();
