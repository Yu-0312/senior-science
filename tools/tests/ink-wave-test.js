/* Scene geometry at narrow and desktop widths. The browser audit separately
   checks glyphs after layout, translation and device scaling. */
"use strict";
require("./harness.js");
const assert = require("node:assert/strict");
const PL = window.PhysicsLab, AP = PL.apparatus;
let context;
PL._hooks.onBuilt(c => { context = c; });
const near = (a, b) => assert(Math.abs(a - b) < 1e-9, a + " vs " + b);

function scene(id, check) {
  const root = document.createElement("div");
  root.dataset = { simId: id, preview: "1" };
  const api = PL.get(id).build(root), c = context, cv = c.canvases.find(x => x.isStage);
  const traces = {}, restore = [];
  function watch(object, name) {
    const original = object[name];
    traces[name] = [];
    object[name] = function (ctx, ...args) {
      if (ctx === cv.ctx) traces[name].push(args);
      return original.call(this, ctx, ...args);
    };
    restore.push(() => { object[name] = original; });
  }
  watch(PL.draw, "text");
  for (const name of ["infoCard", "oscilloscope", "lcd"]) watch(AP, name);
  function show(...values) {
    values.forEach((v, i) => c.states[i].set(v));
    for (const rows of Object.values(traces)) rows.length = 0;
    api.rerender();
    return cv.state;
  }
  function label(prefix) {
    const item = traces.text.find(([t]) => String(t).startsWith(prefix));
    assert(item, id + " " + prefix);
    const [text, x, y, style] = item;
    assert(x >= 0 && x < cv.W && y > 0 && y < cv.H, text);
    return { text, x, y, style };
  }
  try {
    for (const [W, H] of [[320, 190], [462, 273], [524, 310], [800, 460]]) {
      cv.W = W; cv.H = H;
      check({ W, H, show, label, traces, reads: c.readouts });
    }
  } finally {
    restore.forEach(f => f());
    api.stop();
    root._plAbort?.abort();
  }
}

scene("sound-properties", ({ show, label, traces, reads }) => {
  for (const freq of [80, 440, 2200]) {
    show(freq, 2);
    near(reads[0].number, 55 + 20 * Math.log10(2));
    near(reads[1].number, 343 / freq);
    const [x, y, w, , options] = traces.oscilloscope[0], scope = label("示波器");
    assert(!options.label && scope.y < y);
    near(scope.x, x + w / 2);
    const rows = ["最接近的音", "頻率", "振幅 ×2"].map(label);
    for (const i of [1, 2]) assert(rows[i].y - rows[i - 1].y >= 17);
    const [lx, ly, lw, lh, db] = traces.lcd.find(row => row[4].endsWith(" dB"));
    assert(lx + lw < x && ly + lh < rows[0].y && db === "61 dB");
  }
});

scene("echo-ultrasound", ({ show, label, reads }) => {
  for (const time of [.001, .042, .2]) {
    show(time, 343);
    near(reads[0].number, 343 * time / 2);
    const ms = PL.fmt(time * 500, 1) + " ms";
    const left = label("→ " + ms), right = label(ms + " ←");
    const arrival = label("收到回聲：t = " + PL.fmt(time * 1000, 0) + " ms");
    near(left.y, right.y);
    assert(left.x < right.x && arrival.y > right.y + 16);
    near(label("發出").y, arrival.y);
    assert(label("d = vt / 2").y > arrival.y + 55);
  }
});

scene("critical-angle", ({ W, show, label, reads }) => {
  for (const angle of [0, 30, 41, 42, 90]) {
    const state = show(1.5, angle);
    near(reads[0].number, Math.asin(2 / 3) * 180 / Math.PI);
    assert.equal(state.tir, angle >= 42);
    if (state.tir) near(state.Rf, 1);
    else near(Math.sin(state.t2), 1.5 * Math.sin(angle * Math.PI / 180));
    const rows = ["臨界角 θ", "sin θ", "玻璃", "空氣", "入射 ", state.tir ? "全反射" : "折射 ", "R ="].map(label);
    for (const [index, line] of rows.entries()) {
      assert(line.x - line.style.maxWidth / 2 > W * .54);
      if (index) assert(line.y > rows[index - 1].y + 15);
    }
  }
});

scene("photometry-inverse-square", ({ show, label, traces, reads }) => {
  for (const r of [.5, 1, 2, 4, 16]) {
    show(r, 900);
    near(reads[0].number, 900 / (r * r));
    const source = label("E = I / r²"), meter = label("照度計在"), note = label("距離 ×2");
    assert(source.x + source.style.maxWidth < meter.x - meter.style.maxWidth);
    assert(note.y > source.y + 16 && note.y < label("9 格").y - 16);
    const [ , y, , h, text] = traces.lcd.find(row => row[4].endsWith(" lx"));
    assert(y + h < label("16 m").y && text.startsWith(PL.fmt(900 / (r * r), r === 16 ? 2 : 0)));
  }
});

scene("malus-law", ({ W, show, label, traces }) => {
  for (const angle of [0, 38, 89.9, 90]) {
    const state = show(angle, 72);
    near(state.intensityRatio, Math.cos(angle * Math.PI / 180) ** 2);
    const [x, y, w, h, value] = traces.lcd.find(row => row[4].startsWith("I = "));
    assert(w >= 86 && h >= 23 && x + w <= W);
    assert(y > label("I = I₀").y + 10 && y + h < label("非偏振光").y - 4);
    assert.equal(value, "I = " + PL.fmt(72 * state.intensityRatio, 3));
  }
});

scene("wave-types", ({ W, H, show, label, traces, reads }) => {
  for (const type of ["trans", "long"]) {
    let row;
    for (const amplitude of [2, 9]) {
      show(type, 1.5, amplitude);
      near(reads[0].number, .9);
      near(reads[1].number, .6);
      const vibration = label("質點振動"), direction = label("傳播方向");
      assert.notEqual(vibration.style.color, direction.style.color);
      for (const item of [vibration, direction]) {
        assert(item.y > H * .52 + 30);
        assert(traces.infoCard.some(([x, y, w, h]) =>
          x < item.x && item.x < x + w && y < item.y && item.y < y + h && x + w <= W && y + h <= H));
      }
      if (row) near(row, vibration.y);
      row = vibration.y;
    }
  }
});

console.log("Six wave and optics scenes passed at four widths.");
