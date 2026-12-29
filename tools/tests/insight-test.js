/*
 * insight-test.js — 自動關係摘要（探測引擎）
 *
 * 探測引擎會在建置時掃描滑桿，用對數迴歸找出冪次律，
 * 自動寫出「T ∝ √L」這類結論。兩個要求：
 *   1. 結論要和已知物理相符
 *   2. 探測完必須把滑桿還原——否則學生一進場看到的就不是預設值
 */
require("./harness.js");
const { reporter } = require("./_lib.js");
const PL = window.PhysicsLab;
const R = reporter();
document.documentElement.getAttribute = () => "dark";

const insights = {};
PL._hooks.onBuilt(c => { if (c.insight) insights[c.id] = c.insight; });

function build(id) {
  const root = document.createElement("div"); root.dataset = { simId: id };
  return { root, api: PL.get(id).build(root) };
}

R.section("控制值換單位後仍是輸入條件");
{
  const id="lens-displacement";
  let context;
  PL._hooks.onBuilt(c => { if(c.id===id) context=c; });
  const {api}=build(id);
  const reading=context.readouts.find(r=>r.label==="目前透鏡位置 x");
  R.ok(reading?.setting && Number.isFinite(reading.number),"仍能記錄透鏡在尺上的位置");
  R.ok(!context.insight?.relations.some(r=>r.readout===reading),"不可用 x/D 與 x 出預測題");
  api.stop?.();
}
R.section("探測結果要符合已知物理");
[
  ["pendulum", "擺長 L", "週期 T", 0.5, "T ∝ √L"],
  ["pendulum", "重力 g", "週期 T", -0.5, "T ∝ 1/√g"],
  ["spring", "質量 m", "週期 T", 0.5, "T ∝ √m"],
  ["spring", "彈性常數 k", "週期 T", -0.5, "T ∝ 1/√k"],
  ["ohms", "電壓 V", "電流 I", 1, "I ∝ V"]
].forEach(([id, sl, ro, wantExp, desc]) => {
  if (!PL.has(id)) return;
  const b = build(id);
  const ins = insights[id];
  const rel = ins && (ins.relations || []).find(r => r.slider.label === sl && r.readout.label === ro);
  if (!rel) { R.ok(false, id + "：" + desc, "找不到這組關係"); }
  else {
    const e = rel.exponent;
    R.ok(e != null && Math.abs(e - wantExp) < 0.12, id + "：" + desc,
      "指數 " + (e == null ? "—" : e.toFixed(3)) + "，理論 " + wantExp);
  }
  if (b.api && b.api.stop) b.api.stop();
});

R.section("探測不可以污染實驗狀態（滑桿必須還原）");
["pendulum", "ohms", "spring", "freefall", "projectile", "vernier-micrometer"].forEach(id => {
  if (!PL.has(id)) return;
  let ctx = null;
  PL._hooks.onBuilt(c => { if (c.id === id) ctx = c; });
  const b = build(id);
  const bad = [];
  (ctx && ctx.sliders || []).forEach(m => {
    if (Math.abs(m.read() - m.initial) > 1e-9) bad.push(m.label + "=" + m.read() + "≠" + m.initial);
  });
  R.ok(bad.length === 0, id.padEnd(20) + " 滑桿已還原", bad.join("、"));
  if (b.api && b.api.stop) b.api.stop();
});

R.section("課堂預設要指出比較的物理量，只改一個條件");
require("../../js/teacher-moments.js");
require("../../js/teacher-presets.js");
document.body.classList.add("stage-only");
for (const [id, fixedValue, target] of [["coil-torque", 45, "穿過線圈的磁通量"], ["photoelectric", 9, "能量差 ΔE"]]) {
  const { root, api } = build(id);
  const ins = insights[id], inv = ins.invariants[0], other = ins.sliders.find(s => s !== inv.slider);
  const controls = root.querySelectorAll(".sim-preset"), change = controls.find(b => b.textContent.includes(target));
  R.ok(change && change.textContent.includes(inv.slider.label) && !change.textContent.includes("無關"),
    id + "：毋須滑鼠停留就能看到操作量和對照讀數");
  if (id === "coil-torque") R.ok(!controls.some(b => / 最[大小]$/.test(b.textContent)), "投影節點已有電流上下限，右欄不重複");
  if (change) {
    other.write(fixedValue);
    inv.slider.write(id === "coil-torque" ? 2 : 20);
    api.rerender();
    const before = inv.readout.value, original = inv.slider.read(), primary = ins.primary.readout.value;
    const energy = id === "photoelectric" ? ins.readouts.find(r=>r.label==="最大動能 Kmax").number : null;
    change.click();
    if (id==="photoelectric") {
      const light = name => ins.readouts.find(r=>r.label===name).number;
      R.ok(energy>0 && energy===light("最大動能 Kmax") && light("相對飽和電流")===inv.to,
        "有光電子時只改變亮度，飽和電流增加，最大動能不變");
    }
    R.ok(other.read() === fixedValue && inv.slider.read() !== original && before === inv.readout.value,
      id + "：保留教師選好的另一個條件，只切換待測變因");
    if (id === "coil-torque") R.ok(primary !== ins.primary.readout.value, "改變電流會影響力矩，同時磁通量不變");
    change.click();
    R.ok(inv.slider.read() === original && other.read() === fixedValue, id + "：再次切換回到剛才的實際設定");
  }
  api.stop?.();
}
document.body.classList.remove("stage-only");
R.done();
