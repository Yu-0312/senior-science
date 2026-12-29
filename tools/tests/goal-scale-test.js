// Use real challenge targets and the same formatted readings as the table.
// Substitute readings at either side of a boundary, including values which
// round to the same three significant figures. Never change the scoring rule.
"use strict";
require("./harness.js");
const R = require("./_lib.js").reporter(), PL = window.PhysicsLab;
let context;
PL._hooks.onBuilt(c => { context = c; });

const close = (a, b) => Math.abs(a - b) < 1e-8;
function number(text) {
  const scientific = text.replace(/−/g, "-").replace(/×10([⁻⁰¹²³⁴⁵⁶⁷⁸⁹]+)/g,
    (_, power) => "e" + Array.from(power, c => "-0123456789"["⁻⁰¹²³⁴⁵⁶⁷⁸⁹".indexOf(c)]).join(""));
  return parseFloat(scientific);
}

for (const id of ["pendulum", "satellite-orbit", "em-spectrum", "reflection-boundary"]) {
  const root = document.createElement("div");
  root.dataset.simId = id;
  const api = PL.get(id).build(root);
  const panel = root.querySelector(".sim-challenge"), get = s => panel.querySelector(s);
  const meter = get(".sim-goal-scale"), pin = get(".sim-goal-pin"), zone = get(".sim-goal-zone");
  const {task, primary: {readout}} = context.insight, target = task.target;
  const caption = () => meter.getAttribute("aria-label");
  const current = () => panel.querySelectorAll(".sim-goal-data b")[1].textContent;
  const ticks = () => meter.querySelectorAll(".sim-goal-labels span").map(n => number(n.textContent));
  const [left, middle, right] = ticks(), extent = right - left;
  const position = x => 100 * (x - left) / extent;
  const paint = value => { readout.number = value; panel._labUpdate(); };
  const tolerance = Math.abs(target) * .03;
  R.section(id + " 量尺");
  R.ok(!meter.hidden && extent > 0 && close(position(middle), 50) &&
    meter.querySelectorAll(".sim-goal-tick").length === 11, "十等分、左中右刻度同單位");
  R.ok(close(parseFloat(pin.style.left), position(number(current()))) && caption().includes(current()),
    "實測指標、表格及語音名稱對齊");
  R.ok(close(parseFloat(zone.style.left), position(target - tolerance)) &&
    close(parseFloat(zone.style.width), 200 * tolerance / extent), "目標區與容差的實際寬度相符");
  if (id === "em-spectrum") R.ok(current().includes("×10⁻"), "保留科學記號");
  if (id === "satellite-orbit") R.ok(target < 0 && right <= 0, "負數刻度由左至右遞增");
  if (id === "reflection-boundary") R.ok(target === 0 && zone.classList.contains("is-exact") &&
    !caption().includes("±"), "歸零題只畫零點");

  for (const edge of [target - tolerance, target + tolerance]) {
    const tiny = (Math.abs(target) || 1) * 1e-8;
    for (const value of [edge - tiny, edge, edge + tiny]) {
      paint(value);
      const displayed = number(current());
      const marker = Math.min(100, Math.max(0, position(displayed)));
      R.ok(task.test(displayed) === task.test(value) && close(parseFloat(pin.style.left), marker) &&
        caption().includes(current()), "臨界讀值 " + value + " → " + current());
    }
    if (!tolerance) break;
  }
  paint(left - extent);
  R.ok(pin.classList.contains("is-low") && parseFloat(pin.style.left) === 0 &&
    caption().includes("超出量尺"), "量程以下以左箭頭標示");
  paint(right + extent);
  R.ok(pin.classList.contains("is-high") && parseFloat(pin.style.left) === 100 &&
    ticks().join() === [left, middle, right].join(), "量程以上以右箭頭標示，刻度保持固定");
  paint(NaN);
  R.ok(meter.hidden && !caption(), "沒有有效量測時不顯示舊資料");
  context.tourInput = true;
  paint(target);
  R.ok(meter.hidden && !caption(), "示範不留下量尺紀錄");
  context.tourInput = false;
  paint(target);
  R.ok(!meter.hidden && !panel.classList.contains("is-hit"), "只顯示達標讀數不算過關");
  api.stop?.();
}
R.done();
