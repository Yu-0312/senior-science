// node tools/tests/pair-mech-test.js
// Exercise the teacher snapshots and student record table through the same
// controls. The harness provides isolated storage and captures canvas text.
"use strict";
const assert = require("node:assert/strict");
const path = require("node:path");
const { window: app, document, ROOT } = require("./harness.js");
for (const file of ["teacher-index", "teacher-presets", "teacher-moments", "sim-record"]) {
  require(path.join(ROOT, "js", file + ".js"));
}
const PL = app.PhysicsLab;
let current;
PL._hooks.onBuilt(c => { current = c; });
const close = (x, y) => assert(Math.abs(x - y) < 1e-10 * Math.max(1, Math.abs(y)), x + " ≠ " + y);

async function check(id, inspect) {
  const root = document.createElement("div");
  root.dataset.simId = id;
  root.isConnected = true;
  const api = PL.get(id).build(root), c = current;
  try {
    app.flushFrames(2);
    await new Promise(resolve => setTimeout(resolve, 0));
    const panel = root.querySelector(".sim-record");
    assert(panel, "missing measurement table " + id);
    const ctx = c.canvases.find(cv => cv.isStage).ctx;
    const text = [];
    ctx.fillText = s => text.push(s);
    const plan = PL.teacherMoments.plan(c);
    root.dataset.preview = "true";
    const rows = PL.teacherMoments.previews(c);
    delete root.dataset.preview;
    assert.equal(rows.length, plan.items.length);
    assert.equal(rows.length, 3);
    const sample = (a, b) => {
      c.states[0].set(a);
      c.states[1].set(b);
      text.length = 0;
      api.rerender();
      return c.readouts;
    };
    const record = () => {
      const actual = c.readouts.filter(r => r.number != null);
      assert.equal(actual.length, 2);
      const i = panel.querySelector("tbody").children.length;
      panel.querySelector(".sim-record-btn").click();
      const key = "pl-record-" + id + ":" + (document.documentElement.lang || "zh-Hant");
      const data = JSON.parse(app.localStorage.getItem(key)).at(-1);
      assert.deepEqual(data.r, actual.map(r => r.number), id + " rounded or reordered the saved data");
      assert.deepEqual(data.s, c.sliders.map(s => s.read()));
      const cells = Array.from(panel.querySelector("tbody").children[i].children).slice(-2);
      for (const [j, reading] of actual.entries()) {
        const saved = cells[j].textContent;
        if (j === 1) {
          assert.equal(saved, reading.value, id + " table and projection disagree");
        } else {
          // Other quantities use different precision on the projector and
          // in the measurement table. Check both against the unrounded data.
          for (const value of [saved, reading.value]) {
            const decimals = (value.split(".")[1] || "").length;
            assert.equal(value, PL.fmt(reading.number, decimals));
            if (+value === 0) assert.equal(reading.number, 0);
          }
        }
      }
      return cells.map(cell => cell.textContent);
    };
    for (const [i, item] of plan.items.entries()) {
      PL.teacherMoments.apply(c, item);
      // These experiments have exactly two numeric records. Teacher fields
      // 0 and 1 must continue to name them in the original order.
      const shown = c.readouts.filter(r => r.number != null).map(r => r.label + " · " + r.value + PL.unitText(r.unit));
      assert.deepEqual(rows[i].metrics.slice(0, 2), shown);
      record();
    }
    inspect({ rows, sample, text, record });
    // Restoring a measurement after changing both controls must recover the
    // exact projected quantities, including zero and small nonzero powers.
    panel.querySelector("tbody").children[0].click();
    for (const [i, r] of c.readouts.slice(0, 2).entries()) {
      assert.equal(rows[0].metrics[i], r.label + " · " + r.value + PL.unitText(r.unit));
    }
  } finally {
    api.stop();
  }
}

(async () => {
  await check("work-angle", ({ rows, sample }) => {
    for (const i of [0, 2]) assert(rows[i].metrics[1].endsWith(" · 0 N"));
    const [positive, transverse] = sample(48, 35);
    close(Math.hypot(positive.number, transverse.number), 48);
    assert(Math.abs(Math.hypot(+positive.value, +transverse.value) - 48) < .001);
    for (const angle of [0, 90, 180]) {
      const [along, across] = sample(48, angle);
      assert.equal(along.number, angle === 0 ? 48 : angle === 90 ? 0 : -48);
      assert.equal(across.number, angle === 90 ? 48 : 0);
    }
    const [along, across] = sample(100, 179);
    assert(across.number > 0, "a genuine small component was removed");
    close(Math.hypot(along.number, across.number), 100);
  });
  await check("wind-turbine", ({ rows, sample, text, record }) => {
    assert(rows.every(r => r.metrics.length === 3));
    assert(rows[0].metrics[1].endsWith(" · 0.471 kW"));
    for (const [r, speed] of [[.5, 2], [.5, 10], [11, 10], [18, 10], [60, 10], [60, 28]]) {
      const [out, wind, verdict] = sample(r, speed);
      close(wind.number, 1.2 * Math.PI * r ** 2 * speed ** 3 / 2000);
      close(out.number, .38 * wind.number);
      const output = out.value + " kW";
      assert(verdict.value.endsWith(output), "wind status differs from the primary reading");
      assert.equal(text.filter(t => t === output).length, 2, "wind LCD or corner readout differs from projection");
      if (wind.number < 1e5) assert(+wind.value > +out.value && +out.value > 0, "rounded input and output violate the power balance");
      if (r === .5 && speed === 2) assert.deepEqual(record(), ["0.001", "0.004"]);
    }
  });
  await check("water-rocket", ({ rows, sample, text, record }) => {
    assert(rows.every(r => r.metrics.length === 3));
    assert(!rows[0].metrics[2].includes("m/s²"), "zero acceleration described as lifting off");
    for (const [thrust, mass] of [[10, 1.1], [24, 2.45], [25, 2.55], [260, 1.1]]) {
      const [a, ratio, verdict] = sample(thrust, mass);
      close(a.number, Math.max(0, thrust / mass - 9.8));
      close(ratio.number, thrust / (mass * 9.8));
      if (Math.abs(ratio.number - 1) < .005) {
        const expected = ratio.number < 1 ? "0.9996" : "1.0004";
        assert.equal(ratio.value, expected);
        assert(text.includes("F/mg = " + expected));
        assert.equal(record()[1], expected);
      }
      if (ratio.number > 1) {
        assert(+a.value > 0 && verdict.value.includes(a.value + " m/s²"));
        assert(text.includes("a = F/m − g") && !text.includes("F + N = mg"));
      } else {
        assert.equal(a.number, 0);
        assert(!verdict.value.includes("m/s²"));
        assert(text.includes("F + N = mg") && !text.includes("a = F/m − g"));
        assert(text.some(line => line.endsWith(" " + PL.fmt(mass * 9.8 - thrust, 2) + " N")));
      }
    }
  });
  console.log("mechanics pairs: 9 projected frames, recorded samples, restored rows and physical limits passed");
})().catch(error => { console.error(error); process.exitCode = 1; });
