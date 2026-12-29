/* Teaching pairs 080 and 140: check the actual canvas labels as well as the
   raw measurements. A zero on the dial must also be zero in the optics. */
"use strict";
require("./harness.js");
require("../../js/teacher-presets.js");
require("../../js/teacher-moments.js");
const assert = require("node:assert/strict");
const { loadScenes } = require("./_lib.js");
const PL = window.PhysicsLab;
let context;
PL._hooks.onBuilt(c => { context = c; });
const near = (a, b) => assert(Math.abs(a - b) < 1e-11, a + " vs " + b);

function mount(id, check) {
  const root = document.createElement("div");
  root.dataset = { simId: id, preview: "1" };
  const api = PL.get(id).build(root), c = context, cv = c.canvases.find(x => x.isStage);
  const ink = [], draw = cv.ctx.fillText;
  cv.ctx.fillText = function (text, ...args) {
    ink.push(String(text));
    return draw.call(this, text, ...args);
  };
  const show = (a, b) => {
    c.states[0].set(a); c.states[1].set(b);
    ink.length = 0;
    api.rerender();
    return cv.state;
  };
  try {
    // Preserve the metric slots used by the teacher pair. Malus displays
    // the fixed incident intensity alongside the two varying readings.
    const order = id === "torsion-pendulum" ? [0, 2, 1] : [0, 1, 2];
    const labels = order.map(j => c.readouts[j].label);
    if (id === "malus-law") labels[2] = "入射強度 I₀";
    const rows = PL.teacherMoments.previews(c);
    assert.equal(rows.length, 3);
    for (const row of rows) {
      assert.deepEqual(row.metrics.map(m => m.split(" · ")[0]), labels);
      if (id === "malus-law") assert.equal(row.metrics[2],rows[0].metrics[2]);
    }
    if (id === "malus-law") assert(rows[2].metrics[1].endsWith(" · 0%"));
    check({ show, ink, reads: c.readouts, advance(t) { c.loops[0].stepOnce(t); return cv.state; } });
  } finally {
    cv.ctx.fillText = draw;
    api.stop();
    root._plAbort?.abort();
  }
}

mount("torsion-pendulum", ({ show, ink, reads, advance }) => {
  const [period, torque, status] = reads;
  const seen = new Set();
  for (const [I, k] of [[.01, .74], [.48, .74], [3, .74], [.48, 2.96], [.01, 5], [3, .02]]) {
    const s = show(I, k), ref = k * Math.PI / 6, angular = ref / I;
    near(period.number, 2 * Math.PI * Math.sqrt(I / k));
    near(torque.number, ref);
    near(s.reference.torque, ref);
    near(s.reference.acceleration, angular);
    assert(ink.includes("φ = 30°"));
    assert(ink.includes("|τ| = " + PL.fmt(ref, 3) + " N·m"));
    assert(ink.includes("|α| = " + PL.fmt(angular, 3) + " rad/s²"));
    assert(status.value.includes("30°") && status.value.endsWith(PL.fmt(angular, 3) + " rad/s²"));
    if (k === .74) seen.add(status.value);
  }
  assert.equal(seen.size, 3, "same wire, three different angular accelerations");
  const original = show(.48, .74);
  const half = advance(period.number / 2);
  near(half.ph, -original.ph);
  near(half.torque, -original.torque);
  near(half.reference.torque, original.reference.torque);
  near(half.reference.acceleration, original.reference.acceleration);
});

document.documentElement.getAttribute = () => "light";
const { defs } = loadScenes();
mount("malus-law", ({ show, ink, reads }) => {
  const host = document.createElement("div");
  // Capture the real three.js field geometry inputs before the renderer
  // culls tiny arrows, which can otherwise hide a spurious residual.
  const parts = PL.lab3d.kit.P, fieldWave = parts.fieldWave;
  const fields = [];
  let st;
  try {
    parts.fieldWave = (...args) => {
      const wave = fieldWave(...args), set = wave.set;
      fields.push(wave);
      wave.set = (...params) => { wave.amplitude = params[3]; return set(...params); };
      return wave;
    };
    st = PL.lab3d.createStage(host, defs["malus-law"], { title: "Malus", points: [], color: "#2f6f5b" });
    const [intensity, projection, status] = reads;
    for (const angle of [0, .1, 38, 60, 89.1, 89.9, 90, 0]) {
      const s = show(angle, 72), expected = angle === 90 ? 0 : Math.cos(angle * Math.PI / 180);
      near(s.a, angle);
      near(projection.number, 100 * expected);
      near(intensity.number, 72 * expected ** 2);
      near(s.projected, expected);
      near(s.intensityRatio, expected ** 2);
      st.push(s); st.still("proj");
      const hero = st.api.hero(s), caption = st.api.caption(s);
      const [, incident, transmitted] = fields;
      near(transmitted.amplitude, incident.amplitude * expected);
      assert.equal(hero.value, intensity.number);
      assert(ink.includes("I = " + PL.fmt(hero.value, hero.digits)));
      if (angle === 90) {
        for (const v of [intensity.number, projection.number, s.projected, transmitted.amplitude]) assert.equal(v, 0);
        assert(!transmitted.visible && caption.includes("90°"));
        assert.equal(ink.filter(t => t === "0%").length, 2);
        assert(!ink.some(t => t.includes("×10")));
      } else {
        assert(intensity.number > 0 && projection.number > 0);
        assert(!ink.includes("0%") && !ink.includes("I = 0"));
        assert(!caption.includes("90°") && !status.value.endsWith("強度 0"));
        if (angle > 0) assert(!ink.includes("100%"));
      }
    }
  } finally {
    parts.fieldWave = fieldWave;
    st?.destroy();
  }
});
console.log("080 / 140: fixed-angle comparison, two-dimensional meters and three-dimensional field passed");
process.exit(0);
