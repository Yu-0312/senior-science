/* 從專案根目錄執行 node tools/tests/mechanics-explore-test.js。
 * 由教學儀器重播對照節點，獨立驗算物理量。隨機抽樣另外檢查端點。 */
"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs"), path = require("node:path"), vm = require("node:vm");
const { ROOT } = require(path.resolve("tools/tests/harness.js"));
window.PhysicsLabSafe = require(path.join(ROOT, "js/safe.js"));
for (const f of ["teacher-index", "teacher-presets", "teacher-moments", "teacher-questions", "explore-checks"]) {
  require(path.join(ROOT, "js", f + ".js"));
}
const file = path.join(ROOT, "js/sim-explore.js");
const source = fs.readFileSync(file, "utf8").replace("PL.explore = { mount };",
  "PL.explore = { mount, apply, snapshot, checkpoint };");
vm.runInThisContext(source, { filename: file });
const PL = window.PhysicsLab, E = PL.explore;
let c;
PL._hooks.onBuilt(ctx => { c = ctx; });
function replay(id) {
  const root = PL.el("div");
  root.dataset.simId = id;
  const query = root.querySelector.bind(root);
  root.querySelector = sel => sel === "[data-trigger]" ?
    root.querySelectorAll("button").find(b => b.dataset.trigger) || null : query(sel);
  const api = PL.get(id).build(root);
  try {
    const spec = PL.teacherMoments.plan(c), [left, right] = PL.teacherPairs[id];
    const task = E.checkpoint(c, spec, right - 1);
    const read = i => { E.apply(c, spec.items[i - 1]); return E.snapshot(c, spec); };
    const before = read(left), after = read(right);
    return { task, before, after, correct: task.goal(before, after) };
  } finally { api.stop(); }
}
// 以獨立的理論式或實驗設定驗算，刻度比對依照畫面已顯示的精度。
const cases = [
  ["ticker-tape", 50 * .25 ** 2 * .15 * 9.8 * (1 / .35 - 1 / 1.35), "cm", 5],
  ["vernier-micrometer", 231.50 - 81.32 - 150, "mm", .32],
  ["inertia", .1 * 9.8, "m/s²", .3],
  ["friction", 9.5 - 2 * .3 * 9.8, "N", .5],
  ["conveyor-friction", 6 - 3, "m/s", 6],
  ["hookes-law", 100 * 9.8 / 200, "cm", 9.8],
  ["rolling-motion", 35 / 1.4, "J", 10],
  ["collision", 5 - (-2), "m/s", 3.6],
  ["momentum-cons", 100 * (4 * 4 - 2 * 3) ** 2 / (2 * 6 * 41), "%", 80],
  ["collision2d", Math.sqrt(1 - .4 ** 2) / .4, "倍", 1],
  ["recoil", 2 * 12, "kg·m/s", 0],
  ["crumple-zone", 60 * 14 / .32 / 1000, "kN", 4.5],
  ["work-energy", ((20 - 2) ** 2 - (12 - 2) ** 2) * .5 ** 2 / (2 * 2), "J", 20.25],
  ["work-angle", 3 * 48 * (1 - Math.cos(35 * Math.PI / 180)), "J", 48],
  ["loop-track", (3 - .5) * (2 * 9.8 * (1.2 - 2 * .4) / .4 - 9.8), "N", 0],
  ["rotation", (12 - 6) / 4 * 3 ** 2 / 2, "rad", 4],
  ["kepler-orbits", 1.4 * .7, "AU", 1.4]
];
for (const [id, result, unit, wrong] of cases) {
  const { task, correct } = replay(id);
  assert.equal(task.rule.unit, unit, id);
  assert.ok(Number.isFinite(result) && result > 0 && result <= task.rule.max && correct.matches(result), id + " " + correct.text);
  assert.equal(correct.matches(wrong), false, id + " 不可抄下個別讀數或混淆物理量");
}
assert.equal(replay("ballistic-pendulum").correct.text, "V²");
const { task, before, after } = replay("measurement-error");
const row = (origin, mean, u) => origin.map(([name, value], i) => [name, i === 1 ? mean + " mm" : i === 3 ? u + " mm" : value]);
for (const [a, b, index] of [[100,100.5,0],[99.99,100.45,1],[100,100.45,2],[99.99,100.46,3]]) {
  const result = task.goal(row(before, a, .05), row(after, b, .4));
  assert.deepEqual([0,1,2,3].filter(result.matches), [index], "當次區間包含端點且僅有一個判斷");
}
console.log("19 題實際儀器對照與 4 組區間邊界通過");
