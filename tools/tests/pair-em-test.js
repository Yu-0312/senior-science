/* Replay the three comparisons through the teacher preview, including its
   metric ordering and text length filter. No lesson snapshots are written. */
"use strict";
const assert = require("node:assert/strict");
const { window: app, document } = require("./harness.js");
require("../../js/teacher-presets.js");
require("../../js/teacher-moments.js");
const PL = app.PhysicsLab;
let current;
PL._hooks.onBuilt(c => { current = c; });

function compare(id, check) {
  const root = document.createElement("div");
  root.dataset = { simId: id };
  const api = PL.get(id).build(root), c = current;
  try {
    root.dataset.preview = "1";
    const rows = PL.teacherMoments.previews(c);
    assert.equal(rows.length, 3, id);
    const sample = (...values) => {
      values.forEach((value, i) => c.sliders[i].write(value));
      api.rerender();
      return c.readouts;
    };
    check(rows, sample, c.canvases.find(cv => cv.isStage));
  } finally { api.stop(); }
}

compare("em-polarization", (rows, sample) => {
  assert.equal(rows[2].metrics[1], "通過的強度 cos² θ · 0%");
  for (const theta of [0, 32, 89, 90]) {
    const [amplitude, intensity] = sample(theta, 5);
    assert(Math.abs(intensity.number - 100 * (amplitude.number / 5) ** 2) < 1e-10);
    assert.equal(Number(intensity.value) === 0, theta === 90, "only crossed axes show zero");
  }
});

compare("cathode-ray-em", (rows, sample) => {
  [20, 180, 450].forEach((v, i) => {
    const [radius, estimate] = sample(v, 1.4);
    const cm = Math.round(radius.number * 10) / 10;
    const expected = 2 * v / (1.4e-3 * cm / 100) ** 2 / 1e11;
    assert(Math.abs(estimate.number - expected) < 1e-10);
    assert(rows[i].metrics[3].includes(cm.toFixed(1) + " cm"));
    assert(rows[i].metrics[1].includes(expected.toFixed(2)));
  });
  assert.equal(sample(450, .2)[1].number, null, "no ruler estimate for a clipped orbit");
  assert(Number.isFinite(sample(450, 1.4)[1].number), "estimate returns on a complete orbit");
});

compare("atom-structure", (rows, sample, stage) => {
  assert.equal(rows[0].metrics[1], "核種符號 · ⁷₁H⁵⁻（假設組合）");
  assert.equal(rows[1].metrics[1], "核種符號 · ¹²₆C");
  assert.equal(rows[2].metrics[1], "核種符號 · ²⁶₂₀Ca¹⁴⁺（假設組合）");
  for (const [z, n, e, hypothetical] of [[1, 6, 6, true], [20, 6, 6, true],
    [6, 8, 6, false], [2, 2, 0, false], [17, 18, 18, false]]) {
    const [symbol, mass, charge] = sample(z, n, e);
    assert.equal(stage.state.hypothetical, hypothetical);
    assert.equal(symbol.value.includes("假設組合"), hypothetical);
    assert.equal(mass.number, z + n);
    assert.equal(charge.number, z - e);
  }
});
console.log("Three teacher comparisons verified with their live measurements.");
