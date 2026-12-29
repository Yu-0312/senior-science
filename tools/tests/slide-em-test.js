/* Re-run the classroom poses through the real teacher node controller.
   In addition to the readouts, inspect the paths, series, angles, scales and
   physical labels used to draw the corresponding still images. */
"use strict";
const assert = require("node:assert/strict");
const { window: app, document } = require("./harness.js");
require("../../js/teacher-presets.js");
require("../../js/teacher-moments.js");
const PL = app.PhysicsLab, TM = PL.teacherMoments;
const near = (a, b, tol = 1e-7) => assert.ok(Math.abs(a - b) <= tol, a + " vs " + b);
let current, count = 0;
PL._hooks.onBuilt(c => { current = c; });

function lesson(id, check) {
  const root = document.createElement("div");
  root.dataset = { simId: id };
  const api = PL.get(id).build(root), c = current;
  const cv = c.canvases.find(x => x.isStage), plan = TM.plan(c);
  const meters = () => c.readouts.map(r => r.number ?? r.value);
  const select = i => {
    TM.apply(c, plan.items[i - 1]);
    TM.sample(c, null, true);
    return cv.state;
  };
  // Capture just the final rerender. Intermediate control changes intentionally
  // draw the previous pose before the complete set of parameters is applied.
  function render() {
    const labels = [], dials = [], discs = [];
    const { text } = PL.draw, { dial, brassDisc } = PL.apparatus;
    PL.draw.text = function(ctx, value, ...args) {
      if (ctx === cv.ctx) labels.push(String(value));
      return text.call(this, ctx, value, ...args);
    };
    PL.apparatus.dial = function(ctx, x, y, radius, fraction, options) {
      if (ctx === cv.ctx) dials.push({fraction, ...options});
      return dial.apply(this, arguments);
    };
    PL.apparatus.brassDisc = function(ctx, x, y, radius) {
      if (ctx === cv.ctx) discs.push([x, y, radius]);
      return brassDisc.apply(this, arguments);
    };
    try { api.rerender(); }
    finally {
      PL.draw.text = text;
      PL.apparatus.dial = dial;
      PL.apparatus.brassDisc = brassDisc;
    }
    return {labels, dials, discs};
  }
  try {
    check({ c, cv, api, root, select, meters, render });
    // The independent preview must have the same measurements as a single
    // selection, including when the nodes are visited in reverse order.
    const baseline = plan.items.map((_,i) => { select(i + 1); return meters(); });
    root.dataset.preview = "1";
    const rows = TM.previews(c);
    assert.equal(rows.length, plan.items.length, id);
    for (let i = rows.length - 1; i >= 0; i--) {
      select(i + 1);
      assert.deepEqual(meters(), baseline[i], id + " node " + (i + 1));
      assert.ok(rows[i].metrics.length, id);
    }
    count++;
  } finally { api.stop(); }
}

lesson("rutherford", ({ c, cv, select, meters }) => {
  assert.ok(cv.state.alphas.length, "free exploration retains the incoming beam");
  const trajectory = i => {
    const { ghosts, N, flashes } = select(i);
    const focus = ghosts.filter(g => g.hl);
    assert.equal(focus.length, 1);
    assert.equal(flashes.length, 1);
    const tr = focus[0].tr;
    const out = Math.atan2(tr.at(-3) - tr.at(-1), tr.at(-2) - tr.at(-4)) * 180 / Math.PI;
    let closest = Infinity;
    for (let j = 0; j < tr.length; j += 2)
      closest = Math.min(closest, Math.hypot(tr[j] - N.x, tr[j + 1] - N.y));
    near(closest * 4, meters()[1], .01);
    near(out, meters()[0], .3);
    return tr;
  };
  const first = trajectory(1);
  assert.notDeepEqual(first, trajectory(2), "changing Z changes the path");
  trajectory(3);
  assert.deepEqual(first, trajectory(1), "returning to a node discards stale trajectories");
  c.sliders[1].write(0);
  trajectory(1);
  near(meters()[0], 180);
  c.sliders[1].write(80);
  assert.ok(cv.state.alphas.some(p => p.hl));
});

lesson("bohr-hydrogen", ({ c, cv, select, meters }) => {
  assert.deepEqual(Object.keys(cv.state.lines), ["3-2"]);
  function emission(i, ni, nf) {
    const { lines, photons, st } = select(i);
    assert.deepEqual(Object.keys(lines), [ni + "-" + nf]);
    assert.equal(st.n, nf);
    assert.equal(photons.length, 1);
    near(photons[0].lam, meters()[1]);
    near(photons[0].lam * meters()[0], 1240);
  }
  emission(1, 3, 1); emission(2, 3, 2); emission(3, 6, 5); emission(1, 3, 1);
  c.sliders[0].write(4);
  emission(3, 6, 5); emission(2, 4, 2);
  c.states.find(s => s.options?.includes("cascade")).set("cascade");
  emission(1, 4, 1);
});

for (const [id, angle] of [
  ["compass-field", s => s.nd],
  ["electrostatic-induction", s => s.spr * 360 / Math.PI]
]) lesson(id, ({ cv, select, meters, render }) => {
  near(angle(cv.state), 0);
  for (const i of [3, 1, 2]) {
    near(angle(select(i)), meters()[0]);
    render();
    near(angle(cv.state), meters()[0]);
  }
});

lesson("closed-circuit-emf", ({ root, cv, select, meters }) => {
  const toggle = Array.from(root.querySelectorAll("button")).find(b => b.textContent === "斷開開關 S");
  toggle.click();
  assert.equal(cv.state.closed, false);
  for (const i of [1,3]) {
    assert.ok(select(i).closed);
    const [I,V,drop,load,loss] = meters();
    near(load, 4); near(I * V, load); near(I * drop, loss);
  }
});

lesson("wheatstone", ({ select, meters, render }) => {
  for (const [i,r] of [[1,6],[2,9],[3,12]]) {
    const {nf} = select(i);
    assert.equal(Math.sign(nf - .5), Math.sign(meters()[0]));
    near(meters()[2], 4 * r / 6);
    assert.ok(render().labels.includes("R₃=" + r + " Ω"));
  }
});

lesson("semiconductor-led", ({ c, select, render }) => {
  const [r] = c.readouts;
  assert.equal(r.label, "發光波長 λ");
  assert.equal(TM.teachingName(c, r), "能隙對應波長 λ₀");
  for (const i of [2,3]) {
    const s = select(i);
    near(s.v, 1240 / s.b);
    assert.equal(render().labels.includes("未達門檻，未發光"), s.a < s.b);
  }
});

lesson("lorentz", ({ select, meters }) => {
  const a = select(1), t = meters()[1], b = select(3);
  near(a.th, Math.PI / 2); near(b.th, a.th);
  near(a.r, b.r); near(t, 2 * meters()[1]);
  near(b.U, a.U * 4); near(b.B, a.B * 2);
});

lesson("kirchhoff", ({ select }) => {
  const a = select(2), b = select(3);
  near(a.rng, b.rng);
  near(a.I1, a.I2 + a.I3);
  near(b.I1 / b.rng, 2 * a.I1 / a.rng);
});

lesson("household-circuit", ({ select, render }) => {
  const curves = [[2,290],[4,90]].map(([i,other]) => {
    const state = select(i), {labels, dials} = render();
    assert.ok(labels.some(t => t.includes("含其他 " + other + " W")));
    const dial = dials.find(x => x.unit === "%");
    near(dial.fraction * dial.max, state.v);
    near(dial.ghost * dial.max, 100);
    return dial;
  });
  assert.equal(curves[0].max, curves[1].max);
  assert.ok(curves[0].fraction > curves[1].fraction);
});

lesson("antenna-resonance", ({ c, select, render }) => {
  const tips = [1,3].map(i => {
    const s = select(i);
    near(s.b, .27);
    return render().discs.at(-1);
  });
  assert.ok(tips[0]);
  assert.deepEqual(tips[0], tips[1], "the same physical antenna keeps its height");
  let previous = Infinity;
  for (const length of [.05, .27, .5, 1, 2, 3]) {
    c.sliders[1].write(length);
    const [,y] = render().discs.at(-1);
    assert.ok(y < previous, "extending the antenna raises the tip");
    previous = y;
  }
  c.sliders[1].write(.27);
});

lesson("electromagnet", ({ select, meters, render }) => {
  for (const i of [1,2,3]) {
    select(i);
    const [iron,air] = meters(), {labels} = render();
    near(iron, 20 * air);
    assert.ok(labels.includes(PL.fmt(iron, iron >= 100 ? 1 : 3) + " mT"));
    assert.ok(labels.includes(PL.fmt(air, 2) + " mT"));
  }
});

lesson("solenoid-field", ({ select, render }) => {
  const ranges = [2,3].map(i => {
    select(i);
    return render().labels.find(t => t.startsWith("B (mT)"));
  });
  assert.ok(ranges[0]);
  assert.equal(ranges[0], ranges[1]);
});

lesson("geiger-statistics", ({ c, cv, select, meters, render }) => {
  assert.equal(cv.state.trials.length, 0);
  assert.equal(c.readouts[3].label, "理論 √N̄");
  assert.equal(TM.teachingName(c,c.readouts[3]), "樣本估計 √N̄");
  for (const [i,mu] of [[2,150],[3,500]]) {
    assert.equal(select(i).trials.length, 8);
    const [,mean,,estimate] = meters(), {labels} = render();
    near(estimate, Math.sqrt(mean));
    assert.ok(labels.includes("理論 σ = √μ ≈ " + PL.fmt(Math.sqrt(mu), 2)));
    assert.ok(labels.includes("樣本估計 √N̄ ≈ " + PL.fmt(estimate, 2)));
  }
});

lesson("x-ray-tube", ({ c, cv, select, meters, render }) => {
  assert.equal(cv.state.modelCurve, null);
  for (const i of [1,2,3]) {
    const {modelCurve, BW} = select(i), [cutoff,V,,threshold] = meters();
    assert.ok(modelCurve.every((v,j) => Number.isFinite(v) && v >= 0 && ((j + .5) * BW >= cutoff || v === 0)));
    const {labels} = render();
    assert.equal(labels.includes("Kα"), V > threshold);
    assert.equal(labels.includes("Kβ"), V > threshold);
    assert.ok(labels.includes("X 射線光譜（理論曲線）"));
  }
  c.sliders[0].write(35);
  assert.equal(cv.state.modelCurve, null, "return to the detector when changing settings");
});

console.log(count + " classroom instruments verified against their readings and repeated node selections.");
