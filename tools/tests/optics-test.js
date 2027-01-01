/* node tools/tests/optics-test.js — 以教案節點重建讀數，再用獨立物理關係驗算自學題。 */
"use strict";
const fs = require("node:fs"), assert = require("node:assert/strict"), path = require("node:path");
const { ROOT } = require(path.resolve("tools/tests/harness.js"));
const lab = window.PhysicsLab;
for (const file of ["teacher-index", "teacher-presets", "teacher-moments", "teacher-questions", "explore-checks", "sim-explore"]) {
  let src = fs.readFileSync(path.join(ROOT, "js", file + ".js"), "utf8");
  if (file === "sim-explore") src = src.replace("PL.explore = { mount }", "PL.explore = { checkpoint, apply, snapshot }");
  new Function("window", src)(window);
}
const near = (v, want, tol = 1e-8) => assert.ok(Math.abs(v - want) <= tol, v + " ≠ " + want);
const rad = a => a * Math.PI / 180;
const specs = {
  "coupled-oscillators": ([k, m]) => Math.PI * Math.sqrt(m) / (Math.sqrt(40 + 2 * k) - Math.sqrt(40)),
  "thermo1": ([qa, wa], [qb, wb], [a, b]) => {
    assert.ok(qa < 0 && qb > 0); near(qa - a, wa); near(qb - b, wb); near(wa, wb);
    return wa;
  },
  "hydrostatic-pressure": ([x, rho], [y], [a, b, c, d]) => {
    assert.ok(x > 0 && y > x); near(a, rho * 9.8 * x / 1000); near(b, rho * 9.8 * y / 1000);
    near(c - a, d - b); return 101.3;
  },
  "heat-transfer": ([ta, ra], [tb, rb]) => 10 * 1.2 * (ta / ra - tb / rb) / 1000,
  "u-tube-manometer": ([pa], [pb], [a, b, c, d]) => {
    assert.notEqual(pa, pb); near(10 * a / c, 13.6, 0.1); near(10 * b / d, 13.6, 0.1);
    return 13.6;
  },
  "wave-types": ([p, f], [q, g]) => { assert.deepEqual([p, q], ["trans", "trans"]); return g / f; },
  "beats": (_, [u, v]) => 2 / Math.abs(u - v),
  "reflection-boundary": ([a, x], [b, y], cells) => {
    assert.deepEqual([x, y], [0, 1]); near(a, b); assert.deepEqual(cells, [180, 0, 0, 2 * b]); return 1;
  },
  "noise-barrier": ([x, ia], [y, ib]) => { near(ia, ib); return 20 * Math.log10(y / x); },
  "sound-interference": ([f, d, y, L, inv], [g, d2, y2, L2, inv2], [a, b], ctx) => {
    assert.deepEqual([d, y, L, inv], [d2, y2, L2, inv2]); near(y, 0); near(+inv, 0);
    const end = ctx.sliders[2].max;
    const delta = Math.hypot(L, end + d / 2) - Math.hypot(L, end - d / 2);
    near(delta, 0.79, 0.005); near(a, 343 / f, 0.00051); near(b, 343 / g, 0.00051);
    assert.ok(343 / (2 * f) > delta && 343 / (2 * g) < delta); return 1;
  },
  "snell": ([i, a, b], [j, c, d], [u, v]) => {
    const theta = (x, n, m) => Math.asin(Math.sin(rad(x)) * n / m) / rad(1);
    near(i, 30); near(j, 30); near(u, theta(i, a, b), 0.051); near(v, theta(j, c, d), 0.051);
    assert.ok(u < i && v > j && j < Math.asin(d / c) / rad(1));
    return (v - j) - (i - u);
  },
  "diffraction": ([a, l], [b, w]) => { assert.ok(a > b && l > w); return 4 * (w / b - l / a); },
  "polarization": ([a], [b], [x, y]) => {
    near(x, y); near(a, 45); near(b, 135);
    assert.ok(Math.cos(rad(a + 15)) ** 2 < x && Math.cos(rad(b + 15)) ** 2 > y); return 1;
  },
  "thin-film": ([x, a], [y, b], [u, v]) => { near(a, b); assert.ok(x < y && u > v); return 1; },
  "human-eye": ([p, f], [q, g]) => 1000 * (1 / (1/g - 1/q) - 1 / (1/f - 1/p)),
  "prism-spectrometer": ([a, d], [b, e], [, , i, j]) => {
    near(d, e); near(i, (a + d) / 2); near(j, (b + e) / 2); return d;
  },
  "fresnel-diffraction": ([a, z], [b, w], [u, v]) => {
    near(a, 0.8); near(b, 2.4); near(z, w);
    near(u, a * a / (0.532 * z), 0.00051); near(v, b * b / (0.532 * w), 0.00051);
    return (b / a) ** 2;
  }
};
let ctx;
lab._hooks.onBuilt(c => { ctx = c; });
for (const [id, expected] of Object.entries(specs)) {
  const root = lab.el("div"); root.dataset.simId = id;
  const api = lab.get(id).build(root);
  try {
    const plan = lab.teacherMoments.plan(ctx), [a, b] = lab.teacherPairs[id];
    const task = lab.explore.checkpoint(ctx, plan, b - 1);
    const read = n => {
      lab.explore.apply(ctx, plan.items[n - 1]);
      return { input: ctx.states.map(s => s.get()), cells: lab.explore.snapshot(ctx, plan) };
    };
    const left = read(a), right = read(b);
    const values = task.fields.flatMap(k => [left, right].map(t => parseFloat(t.cells[k][1].replace("−","-"))));
    const key = expected(left.input, right.input, values, ctx);
    const goal = task.goal(left.cells, right.cells);
    assert.ok(goal.matches(key), id + " " + key + " → " + goal.text);
    assert.ok(!goal.matches(key === 0 ? 1 : 0), id + " 不可接受反例");
    if (id === "snell") {
      lab.explore.apply(ctx, { values: [89, 1.5, 1] });
      assert.equal(lab.explore.snapshot(ctx, plan)[0][1], "全反射");
    }
    if (id === "reflection-boundary") near(ctx.sliders[1].step, 1);
  } finally { api.stop?.(); }
}
console.log("✓", Object.keys(specs).length, "組教案 A/B 與自學物理判斷");
