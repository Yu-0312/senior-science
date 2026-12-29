/* Count statistics at the longest allowed measurement window.
   In particular exp(-3000) underflows. One undivided Knuth product then
   quietly saturates at about 745, while the chart still predicts 3000. */
"use strict";
const assert = require("node:assert/strict");
const { window: app, document } = require("./harness.js");
const PL = app.PhysicsLab;
let ctx;
PL._hooks.onBuilt(c => { ctx = c; });
const root = document.createElement("div");
root.dataset = { simId: "geiger-statistics" };
const api = PL.get(root.dataset.simId).build(root);
const cv = ctx.canvases.find(c => c.isStage);
try {
  const [rate, duration] = ctx.states;
  for (const [r, t] of [[.5, 1], [15, 10], [50, 60]]) {
    rate.set(r); duration.set(t);
    // The experiment uses a seeded PRNG. A generous statistical bound
    // preserves the test when the initial seed or trial ordering changes.
    const counts = Array.from({ length: 64 }, () => api.sampleBatch()).flat();
    assert(counts.every(n => Number.isInteger(n) && n >= 0));
    const mean = counts.reduce((s, n) => s + n, 0) / counts.length;
    const variance = counts.reduce((s, n) => s + (n - mean) ** 2, 0) / (counts.length - 1);
    const expected = r * t;
    assert(Math.abs(mean - expected) < 5 * Math.sqrt(expected / counts.length), "inconsistent Poisson mean at " + expected);
    assert(Math.abs(variance / expected - 1) < .5, "inconsistent Poisson variance at " + expected);
    assert.deepEqual(api.sampleBatch(counts.slice(-8)), counts.slice(-8));
    assert.deepEqual(cv.state.trials, counts.slice(-8));
  }
} finally {
  api.stop();
}
console.log("geiger-statistics: 1,536 samples at low, default and maximum settings");
