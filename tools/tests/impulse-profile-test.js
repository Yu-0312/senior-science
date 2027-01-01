/* Run at the project root. PL_ROOT=ja after build-ja exercises the same cases in Japanese. */
"use strict";
const assert = require("node:assert/strict");
const { window, document } = require("./harness.js");
const PL = window.PhysicsLab, id = "force-time-profile";
const mount = PL.bench.instrument, original = PL.fmt;
const cases = [], getAttribute = document.documentElement.getAttribute;
PL._hooks.onBuilt(context => { if (context.id === id) captured.readouts = context.readouts; });
let theme = "dark", captured;
document.documentElement.getAttribute = () => theme;
PL.bench.instrument = (root, key, cfg, options) => mount(root, key, cfg, {
  ...options, attach(st, B) { captured = { st, B }; options.attach?.(st, B); }
});
function sensor() {
  const root = document.createElement("div");
  root.dataset.simId = id;
  const api = PL.get(id).build(root);
  const { st, B, readouts } = captured, { cv } = B, ctx = cv.ctx;
  const paths = [], words = [];
  let points;
  // Observe the actual canvas calls, including a separate copy of the filled area.
  for (const key of ["beginPath", "moveTo", "lineTo", "stroke", "fill", "fillText"]) {
    const paint = ctx[key];
    ctx[key] = function (...a) {
      if (key === "beginPath") points = [];
      if (key === "moveTo" || key === "lineTo") points.push(a);
      if (key === "fillText") words.push(String(a[0]));
      if (key === "stroke" && (ctx.strokeStyle === "#81ceff" && ctx.lineWidth === 2 ||
          ctx.strokeStyle === "#6cf2c7" && ctx.lineWidth === 2.3)) paths.push([ctx.strokeStyle, points]);
      if (key === "fill" && ctx.fillStyle === "rgba(61,227,182,.28)") paths.push(["area", points]);
      return paint.apply(this, a);
    };
  }
  const storage = st.pulsePlot.points;
  assert.equal(storage.length, 146);
  const run = { api, root, B, st, readouts, storage, paths, words };
  cases.push(run);
  return run;
}
function near(actual, expected, label) {
  assert(Math.abs(actual - expected) <= 2e-9, label + " " + actual + " ≠ " + expected);
}
let drawn = 0, samples = 0;
function check(run, J, duration, phase, W, H) {
  const { B, st, storage, paths, words } = run;
  paths.length = words.length = 0;
  B.cv.W = W; B.cv.H = H;
  B.a.set(J); B.b.set(duration);
  B.time = 1.2 + (.35 + duration * .5) * phase;
  B.render(.02);
  const state = B.cv.state;
  const f = Math.PI * J / (2 * duration), mean = J / duration;
  near(state.phase, phase, "contact");
  near(state.tc, duration * phase, "clock");
  near(state.v, mean, "mean force");
  near(run.readouts[0].number, mean, "mean force readout");
  near(run.readouts[1].number, 2 * J, "velocity change readout");
  near(state.Fpk, f, "peak force");
  near(state.Fnow, f * Math.sin(Math.PI * phase), "sensor force");
  near(state.Jnow, J * Math.sin(Math.PI * phase / 2) ** 2, "integrated impulse");
  near(state.velocity, J - state.Jnow / .5, "cart momentum");
  assert.equal(state.soft, duration >= .5);
  assert.equal(st.pulsePlot.points, storage, "one bounded trace per mounted instrument");
  const s = Math.max(.5, Math.min(1.7, W / 800, H / 464));
  const width = .48 + .42 * Math.log(duration / .1) / Math.log(40);
  const height = (.34 + .58 * Math.log(J / 5) / Math.log(16)) * .48 / width;
  const x = Math.max(11, 17 * s) + 7, y = H * .885 - H * .716 + 5;
  const left = x + (f / height >= 1000 ? 38 : 32), right = x + W * .526 - 26;
  const top = y + (W < 520 ? 24 : 30), bottom = y + Math.round(H * .716 * .84) - 14 - (W < 520 ? 20 : 25);
  const span = (right - left) * width, peak = (bottom - top) * height;
  near(st.gr[0].f(left + span, bottom), duration, "duration grip");
  near(st.gr[1].f(left + span / 2, bottom - peak), J, "impulse grip");
  const expected = [...(phase < 1 ? ["#81ceff"] : []), ...(phase > 0 ? ["area", "#6cf2c7"] : [])];
  assert.deepEqual(paths.map(p => p[0]), expected);
  for (const [color, vertices] of paths) {
    const upcoming = color === "#81ceff";
    assert.equal(vertices.length, color === "area" ? 74 : 73);
    for (let i = 0; i <= 72; i++) {
      const t = upcoming ? phase + (1 - phase) * i / 72 : phase * i / 72;
      near(vertices[i][0], left + span * t, "time axis");
      near(vertices[i][1], bottom - peak * Math.sin(Math.PI * t), "force axis");
      samples++;
    }
    if (color === "area") {
      near(vertices[73][0], left + span * phase, "area endpoint");
      near(vertices[73][1], bottom, "area baseline");
      assert.deepEqual(vertices.slice(0, 73), paths.at(-1)[1], "same area and stroke");
    }
  }
  assert(words.includes("F̄ = " + PL.fmt(mean, 2) + " N"));
  assert(words.includes("Fₘₐₓ = " + PL.fmt(f, 2) + " N"));
  assert(words.includes("t = " + PL.fmt(state.tc, 2) + " / " + PL.fmt(duration, 2) + " s"));
  for (const tick of [.5, 1]) {
    assert(words.includes(PL.fmt(state.fTick * tick, 1)));
    assert(words.includes(PL.fmt(state.tTick * tick, 2)));
  }
  drawn++;
}
try {
  const a = sensor(), b = sensor();
  assert.notEqual(a.storage, b.storage);
  for (const phase of [0, 0, .125, .5, .5, .875, 1, 1, .5, 0]) {
    check(a, 30, 1, phase, 640, 400);
    check(b, 80, .1, phase, 320, 308);
  }
  for (let i = 0; i < 56; i++) {
    theme = i % 2 ? "light" : "dark";
    const j = [5, 80, 80, 30, 17.5, 42, 42][i % 7], t = [.5, .1, 4, 1, .49, .5, .5][i % 7];
    const w = [519, 520, 960, 288][i % 4], h = i % 3 ? 355 : 643;
    check(a, j, t, i % 3 / 2, w, h);
    check(a, j, t, i % 3 / 2, w === 519 ? 520 : 519, h + 47);
  }
  // A locale-specific formatter can change without either physical dial moving.
  check(b, 80, .1, 1, 320, 308);
  PL.fmt = (v, n) => original(v, n) + "·";
  check(b, 80, .1, 1, 320, 308);
  PL.fmt = original;
  check(b, 80, .1, 1, 320, 308);
  // Follow an actual advancing loop, changing one input at a time without
  // rewinding. A duration change can move the cart back into contact.
  a.B.once.reset();
  for (let i = 0; i < 70; ++i) {
    const slider = i % 2 ? a.B.a : a.B.b;
    slider.el.value = String(i % 2 ? 5 + i : i % 4 ? 4 : .1);
    slider.el.dispatch("input");
    a.B.loop.stepOnce(.04);
    const J = a.B.a.get(), duration = a.B.b.get(), state = a.B.cv.state;
    const phase = Math.max(0, Math.min(1, (state.t - 1.2) / (.35 + .5 * duration)));
    near(state.Jnow, J * Math.sin(Math.PI * phase / 2) ** 2, "live slider impulse");
    near(state.Fnow, Math.PI * J / (2 * duration) * Math.sin(Math.PI * phase), "live slider force");
  }
  console.log(id, drawn, "frames,", samples, "points, both grip inverses and 70 live changes passed");
} finally {
  PL.bench.instrument = mount; PL.fmt = original; document.documentElement.getAttribute = getAttribute;
  for (const {api,root,st} of cases) {
    const plot = st.pulsePlot;
    api.stop();
    assert.equal(plot.points, null);
    assert(root._plAbort.signal.aborted);
    assert.equal(st.pulsePlot, null);
  }
}
