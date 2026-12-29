/* Regressions that can survive a formula-only audit. The 2D and 3D views
   both use the live canvas state, including the sign of each patch lead. */
"use strict";
const assert = require("node:assert/strict");
const { window: app, document } = require("./harness.js");
const PL = app.PhysicsLab;
let context;
PL._hooks.onBuilt(c => { context = c; });
const near = (a, b, tol = 1e-7) => assert(Number.isFinite(a) && Number.isFinite(b) && Math.abs(a - b) <= tol, a + " vs " + b);

function inspect(id, test) {
  const root = document.createElement("div");
  root.dataset = { simId: id };
  const api = PL.get(id).build(root), c = context, cv = c.canvases.find(v => v.isStage);
  const button = label => {
    const node = Array.from(root.querySelectorAll("button")).find(b => b.textContent === label);
    assert(node, id + " missing " + label);
    return node;
  };
  const set = (...values) => {
    values.forEach((v, i) => { if (v != null) c.states[i].set(v); });
    api.rerender();
  };
  try {
    set();
    test({ cv, set, button, read: i => c.readouts[i].number });
  } finally { api.stop(); }
}

inspect("circuit-sandbox", ({ cv, read, button, set }) => {
  const current = id => {
    const { wires, currents } = cv.state;
    const i = wires.findIndex(w => w.a === id || w.b === id);
    assert(i >= 0, "unconnected terminal " + id);
    return currents[i] * (wires[i].a === id ? 1 : -1);
  };
  near(current("bat+"), read(0));
  near(current("bat−"), -read(0));
  near(current("A1"), -read(1));
  near(current("A2"), read(1));
  near(current("V1"), -read(2) / 2e6);
  near(current("V2"), read(2) / 2e6);
  assert(read(3) > 0);

  // Removing the same wire in reverse order opens the loop. Reconnect
  // it backwards: wire orientation may change, the physical current cannot.
  const pair = (a, b) => { button(a).click(); button(b).click(); };
  pair("開關左", "電池 ＋");
  assert.equal(cv.state.wires.length, 5);
  assert.equal(cv.state.swClosed, true);
  near(read(0), 0);
  pair("開關左", "電池 ＋");
  assert.equal(cv.state.wires.length, 6);
  near(current("bat+"), read(0));
  assert(read(0) > .8);
  button("開關 S 開/合").click();
  near(read(0), 0);
  assert(cv.state.currents.every(i => Math.abs(i) < 1e-6));
  button("清除全部接線").click();
  set("schematic", .5, 1.5);
  pair("電池 ＋", "電池 −");
  assert.equal(cv.state.short, true, "a low-voltage short is still a short");
  pair("電池 ＋", "電池 −");
  pair("電池 ＋", "線圈端");
  pair("滑片端", "電池 −");
  set("physical", .5, 9);
  near(read(0), 9 / (.3 + .5 + 2 * .02), 1e-5);
  assert.equal(cv.state.short, false, "a finite load above 10 A is not a short");
});

inspect("iv-measurement", ({ cv, read, button, set }) => {
  const record = () => button("記錄讀值").click();
  record(); record();
  assert.equal(cv.state.records.length, 1);
  assert.equal(read(3), null);
  set(12);
  record();
  near(read(3), 8);
  set(12, 2, 1);
  assert.equal(read(3), null);
  near(read(0), 4);
  assert(cv.state.aScale >= read(0));
});

inspect("closed-circuit-emf", ({ cv, set, button }) => {
  const record = button("記錄量測點");
  set(3, .5, .5, "0.6", "3", "va");
  assert(record.disabled, "out-of-range reading must be excluded from fit");
  set(null, null, null, null, null, "vr");
  assert(!record.disabled, "unused ammeter should not block voltage-only measurement");
  record.click();
  assert.equal(cv.state.records.length, 1);
  button("斷開開關 S").click();
  assert(record.disabled);
});

inspect("diode-rectifier", ({ cv, read, set }) => {
  let mean = 0, ripple = Infinity;
  for (const capacitance of [0, 900, 3000]) {
    set(12, capacitance);
    const { signal } = cv.state;
    assert(signal.length >= 80);
    for (const [ac, dc] of signal) {
      assert(dc >= Math.abs(ac) - 1e-6 && dc <= 1 + 1e-6);
      if (!capacitance) near(dc, Math.abs(ac));
    }
    if (!capacitance) near(read(0), 24 / Math.PI, .0001);
    assert(read(0) > mean && read(1) < ripple);
    mean = read(0); ripple = read(1);
  }
});

inspect("oscilloscope", ({ cv, read, set }) => {
  for (const f of [1, 180, 1200]) for (const v of [.1, 3.2, 12]) {
    set(f, v);
    const { tdiv, vdiv } = cv.state;
    // Sweep starts at the rising zero crossing. The second positive
    // peak is at 1.25 periods; the display is 10 by 8 divisions.
    assert(1.25 * read(0) / 1000 / tdiv < 10);
    assert(read(1) / vdiv <= 8);
  }
});

inspect("e-deflection", ({ cv, read, set }) => {
  for (const V of [-600, 0, 600]) {
    set(6, V);
    const y = .5 * 1.759e11 * (V / .02) * (.09 / 6e7) ** 2;
    near(read(0), y * 1000, .002);
    near(read(1), Math.atan(2 * y / .09) * 180 / Math.PI, .002);
    assert.equal(cv.state.hitPlate, false);
    near(cv.state.edge, 2);
  }
  set(2, 1000);
  assert(cv.state.hitPlate && cv.state.edge < 1);
  assert.equal(read(1), null, "impact before the exit must not have an exit angle");
});

inspect("cyclotron-frequency", ({ cv }) => {
  const { orbits } = cv.state;
  assert(orbits.length >= 3 && orbits[0].d > 0);
  for (let j = 1; j < orbits.length; j++) {
    const a = orbits[j - 1], b = orbits[j];
    near(a.y - a.d * a.r, b.y + b.d * b.r);
    near(-a.d, b.d);
    near(b.r ** 2 - a.r ** 2, orbits[0].r ** 2);
  }
});
console.log("EM: signed wire currents, circuit edits, meter ranges, traces, beam and orbit geometry");
