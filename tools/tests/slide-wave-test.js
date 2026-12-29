/* Each teaching stop must give a projected frame and a standalone demonstration
   the same settings, readings and apparatus. No experiment log is populated by
   taking a prediction, and the first student frame still starts at rest. */
"use strict";
require("./harness.js");
require("../../js/teacher-presets.js");
require("../../js/teacher-moments.js");
const assert = require("node:assert/strict");
const PL = window.PhysicsLab, TM = PL.teacherMoments;
const near = (n, expected, eps = 1e-9) =>
  assert(Math.abs(n - expected) <= eps, n + " vs " + expected);
let context, frames = 0;
PL._hooks.onBuilt(c => { context = c; });

const checks = {
  resonance({ s, ink, p }) {
    near(s.crank, 0);
    near(s.A, 1 / Math.hypot(1 - p[0] ** 2, p[1] * p[0] / (2 * Math.PI)));
    assert(ink.includes("0×") && ink.includes("1×") && ink.includes("2×"));
  },
  "torsion-pendulum"({ original, s, ink }) {
    near(original.ph, 1);
    near(s.ph, Math.PI / 6);
    near(-s.torque, s.reference.torque);
    assert(ink.includes("φ = π/6 rad"));
  },
  "pendulum-measure-g"({ original, s, ink, p, r, metrics }) {
    assert.equal(original.swings, 0);
    assert.equal(s.swings, p[1]);
    assert.equal(s.records.length, 0);
    assert(ink.includes((r[0].number * p[1]).toFixed(2)));
    assert(metrics.includes("擺長 L · " + p[0].toFixed(2) + " m"));
    assert(metrics.includes("碼錶總時間 · " + (r[0].number * p[1]).toFixed(2) + " s"));
    assert(ink.includes("40") && ink.includes("160"));
  },
  "phase-change"({ original, s, ink }) {
    assert.equal(original.prediction, null);
    assert.equal(s.elapsed, 0);
    assert(ink.includes("加熱曲線預測"));
    const { melt, rising, axis } = s.prediction;
    near(melt, s.a * 334000 / s.b);
    near(rising, s.a * 418600 / s.b);
    if (s.a >= 1) assert.equal(axis, 4000);
    assert(melt + rising <= axis);
  },
  "surface-tension"({ original, s, ink }) {
    assert.deepEqual(original.hs, [0,0,0]);
    assert(s.equilibrium && ink.includes("平衡水柱"));
    near(s.hs[0] * 2, s.v); near(s.hs[1], s.v); near(s.hs[2] / 2, s.v);
  },
  "u-tube-manometer"({ s, ink }) {
    near(s.hd, 100 * s.a / (9.8 * s.b));
    if (s.a >= 5600) assert.equal(s.R, 200);
    else assert(ink.includes("放大 · cm"));
  },
  "heat-conduction"({ original, s, ink }) {
    near(original.seconds, 0);
    near(s.seconds, 3600);
    assert(ink.includes("ΔT = " + s.a + " K"));
    assert(ink.includes("熔冰 " + Math.round(3600 * s.v / 334) + " g"));
  },
  "air-column-resonance"({ s, original, ink }) {
    near(original.a, 19.5);
    const first = 34300 / (4 * s.b);
    near(s.a, first, .250001);
    assert(s.v > 96);
    assert(ink.includes("理論 L₁ ≈ " + PL.fmt(first, 1) + " cm"));
  },
  "string-wave-speed"({ s, ink }) {
    assert(ink.includes("另一段弦 · 1 m"));
    assert(ink.some(t => t.includes("A→B 相距 1.2 m")));
    assert(ink.includes("f₁ = " + PL.fmt(s.v / 2, 1) + " Hz"));
  },
  "seismic-triangulation"({ s, ink }) {
    near(s.tP, s.v / s.b); near(s.tS - s.tP, s.a);
    if (s.a >= 10) {
      assert.equal(s.Tm, 300); assert.equal(s.Rk, 1400);
      assert(ink.includes("700 km"));
    }
    assert(s.tS < s.Tm && s.v < s.Rk);
  },
  "resonance-tube-sound-speed"({ s, p, r, rows, metrics }) {
    assert.equal(s.records.length, 0);
    near(p[1], r[1].number, .002501);
    assert(s.loud > .95);
    assert(metrics.includes("氣柱刻度 L · " + p[1].toFixed(3) + " m"));
    // Recover the same 12 mm correction from the displayed values, not
    // higher-precision model data unavailable on the printed comparison.
    const [l1,l2] = rows.map(row => parseFloat(row.metrics[0].split(" · ")[1]));
    near(1000 * (l1 - 2 * l2), 12);
  },
  "ripple-tank"({ original, s, ink, metrics }) {
    assert.equal(original.mode, "double");
    assert.equal(s.mode, "slit");
    assert(!original.compareSlit && s.compareSlit);
    assert(metrics.includes("起波器頻率 f · " + s.f.toFixed(1) + " Hz"));
    near(s.w, 2.4); near(s.la * s.f, 24);
    assert(ink.includes("w") && !ink.some(t => t.startsWith("w = ")));
    assert(ink.includes("λ / w = " + (s.la / s.w).toFixed(2)));
  },
  "sound-vacuum"({ s, p, ink, metrics }) {
    near(s.P, p[0]);
    assert.equal(s.ring, false);
    const distance = p[2].toFixed(2) + " m";
    assert(ink.includes("r = " + distance));
    assert(metrics.includes("分貝計距離 r · " + distance));
  },
  "lens-displacement"({ s, p, metrics }) {
    assert.equal(s.recorded.length, 0);
    assert(metrics.includes("物體到光屏距離 D · " + p[0] + " cm"));
    if (p[0] === 320) near(s.q + p[0] * p[2], p[0]);
  },
  "double-slit"({ original, s, ink }) {
    near(original.half, 12);
    assert(!original.prediction && s.prediction);
    assert.equal(s.hits.length, 0); assert.equal(s.flying.length, 0);
    assert(ink.includes("預測")); near(s.half, 27);
    const fourth = ink.includes("m = 4") || ink.includes("4");
    assert.equal(fourth, !s.detect);
    if (fourth) assert(4 * s.dx < s.half);
  },
  grating({ s, ink, p, r }) {
    const orders = 1e6 / (p[0] * p[1]);
    const angle = Math.atan(32 / 80);
    assert.equal(s.limit, Math.floor(orders));
    assert.equal(s.visible, Math.floor(orders * Math.sin(angle)));
    assert(ink.includes("理論上限   ±" + s.limit));
    assert(ink.includes("屏上   ±" + s.visible));
    assert.equal(r.filter(x => Number.isFinite(x.number)).length, 2);
    assert.equal(r[2].label, "理論最高級次"); assert.equal(r[3].label, "光屏最高級次");
  },
  "shadow-pinhole"({ original, s, ink }) {
    assert(!original.portrait && s.portrait);
    assert(ink.includes("屏距 ？") && !ink.some(t => t.includes("0.45 m")));
    near(s.pictureH / s.objectH, s.b / s.a);
    assert(ink.includes(PL.fmt(170 * s.v, 1) + " cm"));
  },
  "rgb-color-mixing"({ s, p, ink, rows }) {
    near(s.v, .2126 * p[0] + .7152 * p[1] + .0722 * p[2]);
    assert(ink.includes("Y = 0.2126R + 0.7152G + 0.0722B"));
    const [lo,,hi] = rows.map(row => parseFloat(row.metrics[0].split(" · ")[1]));
    near(hi - lo, 71.52);
  }
};

for (const [id, check] of Object.entries(checks)) {
  const root = document.createElement("div");
  root.dataset = { simId: id, preview: "1" };
  const api = PL.get(id).build(root), c = context, cv = c.canvases.find(x => x.isStage);
  const original = cv.state, items = TM.plan(c).items, exported = [];
  const snapshot = () => ({
    settings: c.states.map(x => x.get()), readings: c.readouts.map(x => x.value),
    state: Object.fromEntries(Object.entries(cv.state).filter(([,v]) => typeof v !== "object"))
  });
  const create = document.createElement, draw = cv.ctx.fillText, ink = [];
  try {
    // Observe exactly what was drawn into the preview canvas, before the
    // next node overwrites it. Revisit each node in reverse order below.
    document.createElement = function (tag, ...args) {
      const el = create.call(this, tag, ...args);
      if (tag === "canvas") {
        const ctx = el.getContext("2d"), drawImage = ctx.drawImage;
        ctx.drawImage = function (source, ...args) {
          if (source === cv.canvas) exported.push(snapshot());
          return drawImage.call(this, source, ...args);
        };
      }
      return el;
    };
    const rows = TM.previews(c);
    document.createElement = create;
    assert.equal(exported.length, items.length, id);
    cv.ctx.fillText = function (txt, ...args) {
      ink.push(String(txt));
      return draw.call(this, txt, ...args);
    };
    const smallH = { resonance:244, "pendulum-measure-g":244, "resonance-tube-sound-speed":258,
      "ripple-tank":229, "sound-vacuum":300, "lens-displacement":278, "double-slit":272, grating:222 };
    const originalSize = [cv.W, cv.H];
    for (let i = items.length - 1; i >= 0; i--) {
      [cv.W, cv.H] = originalSize;
      TM.apply(c, items[i]);
      assert.deepEqual(snapshot(), exported[i], id + " #" + (i + 1));
      assert(c.loops.every(l => !l.running), id + " must remain paused");
      for (const [w,h] of [originalSize, [369,smallH[id] || 214]]) {
        cv.W = w; cv.H = h; ink.length = 0;
        api.rerender();
        assert.deepEqual(c.readouts.map(x => x.value), exported[i].readings);
        check({ original, s:cv.state, ink, rows, metrics:rows[i].metrics,
          r:c.readouts, p:c.states.map(x => x.get()) });
        frames++;
      }
    }
    if (id === "surface-tension" || id === "phase-change") {
      c.loops[0].stepOnce(.01);
      assert(!cv.state.prediction && !cv.state.equilibrium);
    }
  } catch (e) {
    console.error("Teaching frame", id);
    throw e;
  } finally {
    document.createElement = create;
    cv.ctx.fillText = draw;
    api.stop();
    root._plAbort?.abort();
  }
}
console.log(Object.keys(checks).length + " teaching comparisons, " + frames + " rerenders matched");
process.exit(0);
