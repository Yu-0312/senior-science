/*
 * 關卡版用的不是固定題庫。把實際實驗台送給外層的量測資料拿來出題，
 * 再用實驗台的控制項操作一次。只檢查「答案在探測資料內」無法抓出
 * 能階連動、重設不完全或讀數還停在舊值等問題。
 */
"use strict";
const fs = require("node:fs"), path = require("node:path"), vm = require("node:vm");
const { ROOT, document, window, makeEl } = require("./harness.js");
const { reporter, allIds } = require("./_lib.js");
const PL = window.PhysicsLab, R = reporter(), ids = allIds(PL);
document.documentElement.getAttribute = () => "light";
const read = file => fs.readFileSync(path.join(ROOT, file), "utf8");

// 真正的 range 在設定 value 時就會對齊 step。一般 DOM 替身沒有這一步，
// 會讓探測引擎讀到例如 1.25 個電子，進而出現瀏覽器裡不存在的題目。
document.createElement = tag => {
  const node = makeEl(tag);
  if (node.tagName === "INPUT") {
    let value = "";
    Object.defineProperty(node, "value", {
      get() { return value; },
      set(v) {
        if (this.type !== "range" || !(this.step > 0)) { value = String(v); return; }
        const min = +this.min, max = +this.max, step = +this.step;
        const pos = Math.round((Number(v) - min) / step);
        value = String(Number(Math.min(max, Math.max(min, min + pos * step)).toPrecision(12)));
      }
    });
  }
  return node;
};

// 讓地圖與關卡外殼跑完初始化。出題走瀏覽器同一個 DuoDebug 介面。
const nodes = new Map();
const shell = { ...window, document: { ...document,
  querySelector(sel) {
    if (!nodes.has(sel)) nodes.set(sel, Object.assign(makeEl("div"), { value: "" }));
    return nodes.get(sel);
  }
} };
shell.window = shell;
const page = vm.createContext(shell);
for (const file of ["js/safe.js", "js/duo-progress.js", "duo/duo.js"]) {
  vm.runInContext(read(file), page, { filename: file });
}
const { buildItems } = shell.DuoDebug;

// 實驗本身已由 harness 載入。執行嵌入頁註冊的實際 hook，略過載入 script 與網路通訊。
const html = read("duo/embed.html"), begin = html.indexOf("PL._hooks.onBuilt(");
const bridge = html.slice(begin, html.indexOf("var file = FILES", begin));
const jobs = [];
const frame = { PL, window, document, Event, numeric: window.PhysicsLabInsight.numeric, setTimeout: f => jobs.push(f),
  post() {}, reportHeight() {} };
const flush = () => { while (jobs.length) jobs.shift()(); };
vm.runInNewContext(bridge, frame, { filename: "duo/embed.html" });
const bad = { practice: [], lab: [], prediction: [], initial: [], goal: [], fixed: [], tol: [], reset: [], distractors: [] };
let numeric = 0, authored = 0, flat = 0, fixedControl = false, snell = false, emission = false;
const review = { setup: [], options: [], resume: [], control: [] };
const pictures = { mismatches: [], old: [], output: [], types: {} };
function checkPicture(id, S, items, q) {
  const plan = shell.DuoDebug.predictionSettings, old = shell.DuoProgress.question(q);
  const pair = plan(q,items,S), rel = q.prediction.rel;
  const inputs = {id, sliders:S.sliders, readouts:S.readouts.map(r=>({unit:r.unit}))};
  if (JSON.stringify(plan(old,items,S)) !== JSON.stringify(pair) ||
      plan({ ...old, prompt: old.prompt + "…" },items,S) || plan(q,items,null)) pictures.old.push(id);
  // 兩個手寫的連續調整題必須含中間設定，不能只比較端點。
  if (!rel) {
    const expected = id === "beats" ? [4,9,12] : id === "polarization" ? [0,90,180] : null;
    if (!expected) {
      if (pair || !S.ask) pictures.mismatches.push(id);
      return;
    }
    if (pair?.kind !== id || pair.values.length !== 3 || expected.some((v,i)=>
        pair.values[i] !== v || pair.text[i] !== (id === "beats" ? "f₁ = "+v+" Hz" : v+"°")) ||
        (id === "beats" && !pair.label.includes("f₂ = 9 Hz"))) pictures.mismatches.push(id);
    const askOnly = { ...q, correct:-1, prediction:{ask:{q:S.ask.q}} };
    if (JSON.stringify(plan(old,[askOnly],inputs)) !== JSON.stringify(pair)) pictures.output.push(id);
    askOnly.prediction.ask.q = S.ask.q.replace(String(expected[2]),"999");
    if (plan(old,[askOnly],S)) pictures.old.push(id);
    pictures.types[id] = (pictures.types[id] || 0) + 1;
    return;
  }
  const x = S.sliders[rel.s], ends = [rel.xs[0],rel.xs[rel.xs.length-1]];
  const expected = ends.map(v=>String(Number(v.toPrecision(12)))+(!x.unit?"":/^[°%]$/.test(x.unit)?x.unit:" "+x.unit));
  if (!pair || pair.label !== x.label || pair.values.length !== 2 || ends.some((v,i)=>
      pair.values[i] !== v || pair.text[i] !== expected[i] || !q.prompt.includes(expected[i]))) {
    pictures.mismatches.push(id);
    return;
  }
  pictures.types[pair.kind] = (pictures.types[pair.kind] || 0) + 1;
  // 能只用輸入值重畫，且改變答案與所有輸出值都不影響配圖。
  const noAnswer = { ...q, correct:-1, prediction:{rel:{s:rel.s,r:rel.r,xs:ends}} };
  if (JSON.stringify(plan(old,[noAnswer],inputs)) !== JSON.stringify(pair) ||
      Object.keys(pair).some(k=>!["label","text","values","kind","angle"].includes(k))) pictures.output.push(id);
  if ((["pendulum","pendulum-measure-g"].includes(id) && (pair.kind !== "pendulum" || pair.angle !== 8)) ||
      (id === "reflection-boundary" && pair.kind !== "boundary") ||
      (id === "snell" && pair.kind !== "incidence") ||
      (id === "incline" && pair.kind !== "angle")) pictures.mismatches.push(id);
}
let situations = 0, controls = 0;
function checkReview(id, lab, items, task) {
  const S = lab.summary;
  // 依關卡題面三位有效數字驗收。等位線數值解的迭代收斂尾差可小於最後一位。
  const near = (a,b) => Number.isFinite(a) && Number.isFinite(b) && a.toPrecision(3) === b.toPrecision(3);
  for (const item of items.filter(q => q.canPeek)) {
    const old = shell.DuoProgress.question(item); // 舊紀錄只知道題幹、選項與 canPeek
    const plan = shell.DuoDebug.comparisonPlan(old, items, S);
    if (!plan || !S.readouts[plan.r]) { review.setup.push(id); continue; }
    const { s, r, x } = plan;
    const start = () => { lab.beginReview(plan); flush(); };
    if (task.rel) { lab.set(task.rel.s, task.targetX); flush(); }
    start();
    if (lab.advanced() || !S.sliders.every((v, i) => lab.slider(i) === (i === s ? x : v.initial))) review.setup.push(id);
    if (s == null) {
      controls++;
      // 選項各自在同一組初始條件下試兩端，不能用上一根滑桿的終點。
      const initial = lab.read(r);
      if (!near(initial,S.current[r])) review.setup.push(id);
      const labels = item.fixedOrder ? S.sliders.filter(v => item.prompt.includes("「"+v.label+"」")).map(v=>v.label) : item.options;
      if (!labels.length) review.control.push(id);
      for (const label of labels) {
        const i = S.sliders.findIndex(v => v.label === label);
        const fixed = item.fixedOrder || label === item.options[item.correct];
        const ys = [S.sliders[i].min, S.sliders[i].max].map(v => {
          start(); lab.set(i,v); flush();
          return lab.read(r);
        });
        const span = Math.max(...ys) - Math.min(...ys);
        if (!ys.every(Number.isFinite) || (span <= Math.max(...ys.map(Math.abs))*.01) !== fixed) review.control.push(id + "/" + label);
      }
      continue;
    }
    situations++;
    const rel = S.relations.find(t => t.s === s && t.r === r);
    const k = rel?.xs.indexOf(x), expected = lab.read(r), initialReading = lab.reviewReading(r);
    if (!(k > 0 && k < rel.xs.length-1) || !near(expected,rel.ys[k])) { review.setup.push(id+"="+expected); continue; }
    for (const j of [k-1,k+1]) {
      const value = rel.xs[j];
      const option = item.options.findIndex(o => o.includes("→ " + value));
      start(); lab.set(s,value); flush();
      const actual = lab.read(r), draft = lab.settings();
      if (lab.advanced() || lab.reviewReading(r) === initialReading || lab.slider(s) !== value || !lab.fixed(s) ||
          !near(actual,rel.ys[j]) || option < 0 ||
          ((actual > expected) === item.prompt.includes("比現在大一些")) !== (option === item.correct)) review.options.push(id+"="+actual);
      start();
      if (!near(lab.read(r),expected) || !lab.resumeReview(draft)) review.resume.push(id);
      flush();
      if (!near(lab.read(r),actual)) review.resume.push(id);
    }
    if (id === "conveyor-friction" && (x !== .45 || !near(expected,8.82))) review.setup.push(id);
  }
}

for (const id of ids) {
  frame.id = id;
  const root = frame.simRoot = makeEl("div");
  root.dataset = { simId: id, duoGuide:"1" };
  const api = PL.get(id).build(root);
  flush();
  const lab = window.DuoLab, S = lab.summary;
  const practice = buildItems(id, null);
  if (!practice.length || practice.some(q => q.kind === "predict" || q.kind === "lab")) bad.practice.push(id);
  const items = buildItems(id, S), [predict, q] = items;
  if (id === "snell") snell = !items.some(item => item.kind === "reason" || item.title === "看數據找關係");
  if (id === "photoelectric") emission = q.targetValue > 0;
  if (S.id !== id || q.kind !== "lab" || predict.kind !== "predict" || items.filter(q => q.kind === "lab").length !== 1) {
    bad.lab.push(id);
  } else {
    const r = q.rel || q.flat;
    checkPicture(id,S,items,predict);
    if (q.prediction !== predict.prediction || (r && !S.ask && q.prediction.rel !== r)) bad.prediction.push(id);
    if (q.ask) {
      authored++;
      if (!q.ask.run || !q.ask.see || lab.got()) bad.initial.push(id);
    } else if (r) {
      const x = S.sliders[r.s], value = q.flat ? r.xs.find(v => v !== x.initial) : q.targetX;
      if (q.flat) flat++;
      else {
        numeric++;
        if ([lab.read(r.r), null, NaN, Infinity, -Infinity].some(q.test)) bad.initial.push(id);
        if (!(q.tol > 0) || (q.mode === "target" && q.targetValue && q.tol > Math.abs(q.targetValue) * 0.03)) bad.tol.push(id);
      }
      const stepIndex = (value - x.from0) / x.step;
      if (x.off || x.named || value === x.initial || value < x.min || value > x.max || !r.xs.includes(value) ||
          !Number.isFinite(stepIndex) || Math.abs(stepIndex - Math.round(stepIndex)) > 1e-6) bad.goal.push(id);
      lab.set(r.s, value); flush();
      const measured = lab.read(r.r);
      if (lab.pending() || !lab.fixed(r.s)) bad.fixed.push(id);
      if (q.flat ? Math.abs(measured - S.current[r.r]) > 1e-8 : !q.test(measured)) bad.goal.push(id + "=" + measured);
      if (id === "pendulum") {
        // 初始角不影響小角度週期，卻違反了這題只改變擺長的條件。
        lab.set(2, 6); flush();
        fixedControl = q.test(lab.read(r.r)) && !lab.fixed(r.s);
      }
      lab.reset(); flush();
      if (!lab.fixed(r.s) || lab.slider(r.s) !== x.initial || (!q.flat && q.test(lab.read(r.r)))) bad.reset.push(id);
    } else bad.lab.push(id);
    for (const item of items.filter(i => i.title === "控制變因" && i.canPeek && !i.fixedOrder)) {
      const labels = S.invariants.map(i => S.relations[i]).filter(rel => item.prompt.includes(S.readouts[rel.r].label))
        .map(rel => S.sliders[rel.s].label);
      if (item.options.filter(o => labels.includes(o)).length !== 1 || !labels.includes(item.options[item.correct])) bad.distractors.push(id);
    }
    checkReview(id, lab, items, q);
  }
  if (api && api.stop) api.stop();
  if (root._plAbort) root._plAbort.abort();
}
R.section("物理關卡的實驗與預測");
R.ok(numeric + authored + flat === ids.length && !bad.lab.length, ids.length + " 關各有一次預測和實驗", bad.lab.join("、"));
R.ok(!bad.practice.length, "實驗台無法使用時仍有可作答的純練習題", bad.practice.join("、"));
R.ok(!bad.prediction.length, "實驗檢驗上一題預測的同一組變因", bad.prediction.join("、"));
R.ok(!pictures.mismatches.length && Object.values(pictures.types).reduce((a,b)=>a+b,0) === numeric+flat,
  "預測圖對準變因及單位，連續調整題含中間設定，定性題保留器材圖", JSON.stringify(pictures.types) + pictures.mismatches.join("、"));
R.ok(!pictures.old.length, "舊進度只重畫仍與現有模型吻合的預測圖", pictures.old.join("、"));
R.ok(!pictures.output.length, "預測圖不依賴答案與輸出讀數", pictures.output.join("、"));
R.ok(!bad.initial.length, "未動手、沒有數值或無效讀數都不能通過", bad.initial.join("、"));
R.ok(!bad.tol.length, "指定非零目標的容差不超過目標值的 3%", bad.tol.join("、"));
R.ok(!bad.goal.length, numeric + " 個調整題與 " + flat + " 個不變量任務的刻度可操作且實測正確", bad.goal.join("、"));
R.ok(!bad.fixed.length, "調到目標時其他控制變因未改動", bad.fixed.join("、"));
R.ok(fixedControl, "單擺同時改過擺長與初始角，即使週期相符也提醒控制變因");
R.ok(snell, "不把折射角與折射率的近似擬合誤當反比定律");
R.ok(emission, "光電效應題目要求有電子逸出，不拿無電子時的零值當目標");
R.ok(!bad.reset.length, "重設實驗台可還原條件並再次挑戰", bad.reset.join("、"));
R.ok(!bad.distractors.length, "控制變因題不把第二個不變量放進干擾選項", bad.distractors.join("、"));
R.section("情境題回看實驗台");
R.ok(situations >= 209 && controls >= 106 && !review.setup.length, situations + " 題情境與 " + controls + " 題控制變因可從前題終點復原", review.setup.join("、"));
R.ok(!review.options.length, "題目兩種設定均可操作，驗算所得變化與選項相符", review.options.join("、"));
R.ok(!review.control.length, "控制變因的選項各自從預設條件重測，讀數變化符合原題", review.control.join("、"));
R.ok(!review.resume.length, "回到起點和恢復學生的本題嘗試，兩次讀數各自可重現", review.resume.join("、"));
R.done();
