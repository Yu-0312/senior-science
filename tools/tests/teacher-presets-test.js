/* 教師情境比較：照演示頁的實際套用路徑，核對設定、刻度與講解引用的量測值。 */
"use strict";
require("./harness.js");
const PL = window.PhysicsLab;
if (!PL.teacherPresets) require("../../js/teacher-presets.js");
if (!PL.teacherMoments) require("../../js/teacher-moments.js");
const R = require("./_lib.js").reporter();
document.documentElement.getAttribute = () => "dark";
let ctx;
PL._hooks.onBuilt(c => { ctx = c; });

// 欄位順序同實驗的量測面板。略過的欄位與判讀無關，例如光子累積數。
// 氣體的壓力由隨機抽樣分子撞擊活塞實測，容許量測波動。
const around = target => value => Math.abs(+value - target) < target * 0.01;
const readings = {
  "reflection-boundary": [[180, 0], [0, 12]],
  "resonance-tube": [[2, 172], [0.67, 515], [1, 343], [0.5, 686]],
  "spring-scale-buoyancy": [[11.76, 11.76, 0, 0], [11.76, 9.8, 1.96, 200], [11.76, 7.84, 3.92, 400], [11.76, 8.62, 3.14, 400]],
  wheatstone: [[-57.7, "不平衡"], [0, "平衡 ✓", 6], [35.1, "不平衡"]],
  "closed-circuit-emf": [[2, 2, 4, 4, 8, 33.3], [1.5, 3, 3, 4.5, 4.5, 50], [1, 4, 2, 4, 2, 66.7]],
  lorentz: [[2.27, 35.7], [4.55, 35.7], [2.27, 17.9], [2.27, 17.9]],
  lens: [[24, -0.6, "倒立縮小實像"], [30, -1, "倒立等大實像"], [40, -1.67, "倒立放大實像"], [-30, 3, "正立放大虛像"]],
  snell: [[30], [19.5], [48.6]],
  "critical-angle": [[41.81, 38], [41.81, 100], [48.75, 7.3]],
  "double-slit": [[3, , 1, "有干涉"], [1.5, , 1], [6, , 1], ["沒有條紋", , , "無干涉"]],
  diffraction: [[30], [15], [20]],
  polarization: [[1], [0.5], [0], [0.5]],
  ohms: [[0.5, 6, 0.75], [1, 6, 3], [0.67, 9, , 2], [1.33, 4.5]],
  coulomb: [[22.5, "相斥"], [22.5, "相吸"], [5.63, "相吸"]],
  gas: [[around(104), around(414), 517], [around(207), around(414), 517], [around(207), around(828), 731], [around(207), around(828), 517]],
  induction: [[0.016, 0, "無", 0], [0.12, 0, "無", 0], [0.24, 0, "無", 0]],
  lenz: [["N（排斥）", "互相排斥", "向 + 偏轉"], ["S（吸引）", "互相吸引", "向 − 偏轉"],
    ["S（排斥）", "互相排斥", "向 − 偏轉"], ["N（吸引）", "互相吸引", "向 + 偏轉"]],
  "ac-generator": [[, 1, 0.71, 3.14], [, 2, 1.41, 3.14], [, 2, 1.41, 1.57]],
  transformer: [[100, 1, 1], [200, 2, 4], [50, 0.5, 0.25, 25], [0, 0]],
  "wave-types": [[0.9, 1.8], [0.9, 0.9], [0.9, 0.9], [0.9, 0.9]],
  superposition: [["建設性干涉", 24], ["破壞性干涉", 0], ["破壞性干涉", 4]],
  "standing-wave": [[15, 2], [30, 3], [45, 4], [15, 3]],
  beats: [[0], [1], [2]],
  "em-spectrum": [[, , 0.001, "微波", "否"], [, , 2.256, "可見光", "否"], [, , 123.984, "紫外線", "是"], [, , 12398.4, "X 射線", "是"]],
  photoelectric: [[0, 5.6], [1.01, 5.6, 1.01], [1.01, 5.6, 1.01], [0, 10.4, 0, 4.3]],
  "satellite-orbit": [["落回地面"], ["圓軌道", , 107], ["脫離地球", 1.05], [, , , 7.673, 1.54, , 3.074, 23.94]],
  circular: [[2, 2, 6.28], [4, 8], [4, 4]],
  newton2: [[3], [6], [3], [0]],
  friction: [[4, "靜止", 0], [9.5, "靜止", 0], [5.9, "滑動", 2.06]],
  "torque-equilibrium": [[58.8, 58.8, "平衡"], [78.4, 58.8, "左傾"], [39.2, 58.8, "右傾"]],
  "hookes-law": [[9.8, 9.8, 100], [19.6, 19.6, 100], [9.8, 19.6, 200]]
};

function validValues(values) {
  let slider = 0;
  return values.length === ctx.states.length && ctx.states.every((state, i) => {
    const value = values[i];
    if (state.kind === "number") {
      const { from0, step } = ctx.sliders[slider++];
      const ticks = (value - from0) / step;
      return Number.isFinite(value) && value >= state.min && value <= state.max && Math.abs(ticks - Math.round(ticks)) < 1e-6;
    }
    return typeof value === "string" && (state.multi ? value.split(" ") : [value]).every(v => state.options.includes(v));
  });
}

R.section("從其他節點直接切入，核對實驗讀數");
for (const [id, expected] of Object.entries(readings)) {
  const root = document.createElement("div");
  root.dataset = { simId: id };
  const api = PL.get(id).build(root);
  const { kind, items } = PL.teacherMoments.plan(ctx);
  const errors = [];
  if (kind !== "scene" || items.length !== expected.length || new Set(items.map(p => p.label)).size !== expected.length) errors.push("情境數或標題錯誤");
  else {
    // 切換教學情境時，控制項之外的舊狀態也要清掉。
    if (id === "ohms" || id === "induction" || id === "lenz") {
      if (id === "ohms") ctx.states[0].set(24);
      if (id === "induction") ctx.states[3].set("fast");
      if (id === "lenz") PL.teacherMoments.apply(ctx, items[items.length - 1]);
      for (let n = 0; n < 50; n++) ctx.loops[0].stepOnce();
      if (id === "ohms" && ctx.readouts[0].number !== 0) errors.push("未觸發熔斷");
      if (id === "induction" && !ctx.readouts[3].number) errors.push("未觸發磁鐵移動");
      if (id === "lenz" && ctx.readouts[1].value === "沒有作用力") errors.push("未觸發感應");
    }
    // 倒著切入，避免誤以為老師必須先用第一個設定。
    for (let i = items.length - 1; i >= 0; i--) {
      const item = items[i], values = item.values;
      if (!item.label.trim() || !item.note.trim() || !validValues(values)) { errors.push(item.label + " 的設定不完整或不在刻度上"); continue; }
      PL.teacherMoments.apply(ctx, item);
      if (id === "reflection-boundary" && Math.abs(ctx.loops[0].t - (48 + 638 * 4 / 3) / 190) > 1e-8) errors.push("應直接顯示反射中的脈衝");
      if (ctx.states.some((s, j) => s.get() !== values[j]) || ctx.loops.some(l => l.running)) errors.push(item.label + " 未正確還原並暫停");
      if (id === "lenz") {
        if (ctx.readouts[1].value !== "沒有作用力") errors.push(item.label + " 起始時磁鐵應靜止");
        for (let n = 0; n < 50; n++) ctx.loops[0].stepOnce();
      }
      expected[i].forEach((want, j) => {
        const { label, value } = ctx.readouts[j];
        const ok = typeof want === "function" ? want(value) : typeof want === "number" ? parseFloat(value) === want : value === want;
        if (!ok) errors.push(item.label + " 的" + label + "讀到 " + value);
      });
    }
  }
  R.ok(!errors.length, id + " 的 " + expected.length + " 組情境", errors.join("、"));
  api?.stop?.();
  root._plAbort?.abort();
}
R.done();
