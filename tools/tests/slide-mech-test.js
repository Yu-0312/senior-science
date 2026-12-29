/* Check what is actually drawn on the instrument, not just the calculated
 * readouts. Revisit the live nodes after a preview to expose stale poses. */
"use strict";
const assert = require("node:assert/strict");
const { window: app, document } = require("./harness.js");
require("../../js/teacher-presets.js");
require("../../js/teacher-moments.js");
const PL = app.PhysicsLab, tm = PL.teacherMoments;
let active;
PL._hooks.onBuilt(c => { active = c; });

const close = (a,b) => assert.ok(Math.abs(a - b) < 1e-8, a + " ≠ " + b);
function compare(id, check) {
  const root = document.createElement("div");
  root.dataset = { simId: id };
  const api = PL.get(id).build(root), c = active;
  const stage = c.canvases.find(cv => cv.isStage), loop = c.loops[0];
  const { text, arrow } = PL.draw;
  let labels = [], arrows = [];
  try {
    const initial = { ...stage.state };
    root.dataset.preview = "1";
    const rows = tm.previews(c), items = tm.plan(c).items;
    assert.equal(rows.length, items.length, id);
    PL.draw.text = function (ctx, value) {
      if (ctx === stage.ctx) labels.push(String(value));
      return text.apply(this, arguments);
    };
    PL.draw.arrow = function (ctx, x, y, u, v, o) {
      if (ctx === stage.ctx) arrows.push({ label:o?.label, length:Math.hypot(u-x,v-y) });
      return arrow.apply(this, arguments);
    };
    const node = n => {
      tm.apply(c,items[n-1]); tm.sample(c,null,true);
      labels = []; arrows = [];
      api.rerender();
      assert(!loop.running, id + " must pause");
      return { ...stage.state, labels, arrows, metrics: rows[n-1].metrics };
    };
    check({ node, initial, loop, stage, api, c });
    if (["motion-sensor","multistage-rocket","cavendish-balance"].includes(id)) {
      // Play on a finished measurement must start a new run, not play
      // through the short pause that follows the measurement.
      loop.start(); loop.stop(); api.rerender();
      close(stage.state.t,0);
    }
  } finally {
    PL.draw.text = text; PL.draw.arrow = arrow; api.stop();
  }
}

compare("center-of-mass", ({ node,loop }) => {
  for (const [n,d1,d2] of [[2,7,3],[1,2.5,7.5]]) {
    loop.stepOnce(.1);
    const f = node(n);
    assert.equal(f.xfm,5); assert.equal(f.th,0);
    close(f.v,d1);
    for (const s of ["ℓ₁ = 5 m","ℓ₂ = 5 m","d₁ = "+PL.fmt(d1,2)+" m","d₂ = "+PL.fmt(d2,2)+" m"])
      assert.ok(f.labels.includes(s),s);
    assert.ok(f.metrics.some(m => m.endsWith((d1/d2).toFixed(2))));
  }
});
compare("work-energy", ({ node }) => {
  for (const [n,j] of [[3,20.25],[2,6.25]]) {
    const f = node(n), unit = j + " J";
    close(f.Wnet,j); close(f.v*f.v,j);
    assert.equal(f.labels.filter(m => m === unit).length,2);
    assert.equal(f.metrics.filter(m => m.endsWith(unit)).length,2);
  }
});
compare("cavendish-balance", ({ node,initial }) => {
  assert.equal(initial.t,0);
  for (const n of [2,3]) {
    const f = node(n);
    assert.equal(f.t,16);
    for (const tick of ["0","5","10","mm"]) assert.ok(f.labels.includes(tick));
    assert.ok(f.labels.includes("平衡 Δx = " + (.01*f.v).toFixed(2) + " mm"));
  }
});
compare("two-rope-equilibrium", ({ node, initial, loop, stage, api }) => {
  assert(initial.dy < 0 && !initial.tl && !initial.tr);
  const lengths = [];
  for (const [n,load] of [[3,117.6],[2,39.2]]) {
    const f = node(n);
    close(f.dy,0); close(f.dx,0);
    close(f.tl*Math.cos(f.left),f.tr*Math.cos(f.right));
    close(f.tl*Math.sin(f.left)+f.tr*Math.sin(f.right),load);
    lengths.push(f.arrows[f.arrows.length-1].length);
    loop.stepOnce(1/60);
    assert(stage.state.dy < 0);
    loop.reset(); api.rerender();
    close(stage.state.tl,0);
  }
  close(lengths[0]/lengths[1],3);
});
compare("hookes-law", ({ node,initial,loop,stage,api }) => {
  assert.equal(initial.y,0);
  for (const n of [1,3]) {
    const f = node(n);
    close(f.x,.098); close(f.y,f.x);
    assert.ok(f.labels.includes("x = 9.8 cm"));
    loop.stepOnce(1/60);
    assert(stage.state.y > 0 && stage.state.y < .01);
    loop.reset(); api.rerender();
    assert.equal(stage.state.y,0);
  }
});
compare("angular-momentum", ({ node,loop }) => {
  const a = node(1); loop.stepOnce(.1);
  const b = node(3);
  assert.equal(b.ang,0); assert.equal(b.trail.length,0);
  close(a.arrows[0].length,b.arrows[0].length);
  close(a.arrows.find(v => v.label === "v").length,4*b.arrows.find(v => v.label === "v").length);
  assert(b.metrics.some(m => m.includes("6 kg·m²/s")));
});
compare("relative-motion", ({ node,initial }) => {
  assert.equal(initial.pos.y,0);
  for (const [n,drift] of [[3,22.5],[2,45]]) {
    const f = node(n);
    close(f.pos.y,60); close(f.pos.x,drift);
  }
});
compare("motion-sensor", ({ node,initial }) => {
  assert.equal(initial.t,0);
  for (const n of [2,3]) {
    const f = node(n);
    close(f.t,f.b);
    assert(f.labels.some(m => m.includes((2000*f.a/343).toFixed(1)+" ms")));
  }
});
compare("multistage-rocket", ({ node,initial }) => {
  assert(!initial.sep && !initial.vNow);
  for (const n of [2,3]) {
    const f = node(n);
    assert(f.sep && !f.on1 && !f.on2);
    close(f.u1,1); close(f.u2,1); close(f.vNow,f.v);
  }
});
compare("potential", ({ node, c, api, stage }) => {
  for (const n of [3,2]) {
    const f = node(n);
    close(f.y,0); close(f.peak,f.Hmax);
    assert(f.labels.includes("8"));
  }
  c.states[0].set(.25); api.rerender();
  close(stage.state.comp,.25);
});
compare("incline-applied-force", ({ node, loop }) => {
  const support = f => f.arrows.find(v => v.label === "N").length;
  const a = node(2); loop.stepOnce(.12);
  const b = node(3);
  close(support(b)/support(a),5/2);
  close(b.d0,.48*b.slopeLength);
});
compare("atwood", ({ node }) => {
  for (const [n,expected] of [[1,7.84],[3,31.36]]) {
    const f = node(n);
    close(f.T,expected);
    assert(f.metrics.some(m => m.endsWith(expected+" N")));
    assert(f.labels.includes("T = "+expected+" N"));
  }
});
compare("conservative", ({ node,initial }) => {
  assert.equal(initial.dNow,0);
  for (const n of [2,3]) {
    const f = node(n);
    close(f.dNow,f.cum[f.cum.length-1]);
    close(f.pNow.x,18); close(f.pNow.y,2);
  }
});
console.log("Mechanics teacher frames, equilibrium replays and measurement labels verified.");
