/* A compass's north end and the field arrows must agree with the right-hand
   rule. In the top view the ordinate grows downwards, as on the real canvas. */
"use strict";
const assert = require("node:assert/strict");
const { window: app, document } = require("./harness.js");
const PL = app.PhysicsLab;
let ctx;
PL._hooks.onBuilt(c => { ctx = c; });
const root = document.createElement("div");
root.dataset = { simId: "current-field" };
const api = PL.get(root.dataset.simId).build(root);
const cv = ctx.canvases.find(c => c.isStage);
const [current, radius, direction] = ctx.states;
const { compass } = PL.apparatus, { arrow } = PL.draw;
let needles, field;
try {
  PL.apparatus.compass = (_, x, y, r, a) => needles.push([x, y, Math.cos(a), Math.sin(a)]);
  PL.draw.arrow = (_, x, y, u, v) => field.push([(x + u) / 2, (y + v) / 2, u - x, v - y]);
  needles = []; field = [];
  for (const [dir, sign] of [["out", -1], ["in", 1]]) {
    for (const r of [1, 3.2, 5]) {
      direction.set(dir); current.set(r * 2); radius.set(r);
      needles = []; field = [];
      api.rerender();
      assert.equal(needles.length, 4);
      assert.equal(field.length, 5);
      for (const [x, y, dx, dy] of needles.concat(field)) {
        const rx = x - cv.W / 2, ry = y - cv.H / 2;
        const norm = Math.hypot(rx, ry) * Math.hypot(dx, dy);
        assert(Math.abs(rx * dx + ry * dy) < norm * 1e-6, "B must be tangent to the field line");
        assert(sign * (rx * dy - ry * dx) > norm * .999, "wrong circulation for I = " + dir);
      }
    }
  }
} finally {
  PL.apparatus.compass = compass;
  PL.draw.arrow = arrow;
  api.stop();
}
console.log("current-field: 54 compass and field vectors follow the right-hand rule");
