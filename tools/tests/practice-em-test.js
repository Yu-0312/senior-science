/* node qa/practice-em-test.js    (may also be put under tools/tests/)
   Exercise the real lesson presets, not the independent free-play defaults.
   All comparisons use the strings a student can actually record. */
"use strict";
const assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path"), vm = require("node:vm");
const ROOT = path.resolve(__dirname, fs.existsSync(path.join(__dirname, "harness.js")) ? "../.." : "..");
const { window } = require(path.join(ROOT, "tools/tests/harness.js"));
for (const name of ["teacher-index", "teacher-presets", "teacher-moments", "teacher-questions", "explore-checks"])
  require(path.join(ROOT, "js", name + ".js"));
const file = path.join(ROOT, "js/sim-explore.js");
const source = fs.readFileSync(file, "utf8").replace("PL.explore = { mount };", "PL.explore = { mount, checkpoint, apply, snapshot };");
vm.runInThisContext(source, { filename: file });
const PL = window.PhysicsLab, lesson = PL.teacherMoments, student = PL.explore;
const ids = Object.keys(PL.teacherPairs);
assert.equal(ids[151], "lens-focal-measurement");
assert.equal(ids[225], "nuclear-chain-reaction");
const value = (row, i) => parseFloat(row.cells[i][1].replace("−", "-"));
const near = (x,y,t) => assert.ok(Math.abs(x-y) <= t, x + " vs " + y);
let c;
PL._hooks.onBuilt(x => c = x);
function run(id) {
  const root = PL.el("div");
  root.dataset.simId = id;
  root.dataset.preview = "1";
  const query = root.querySelector.bind(root);
  root.querySelector = s => s === "[data-trigger]" ? root.querySelectorAll("button").find(b => b.dataset.trigger) || null : query(s);
  const api = PL.get(id).build(root);
  try {
    const spec = lesson.plan(c), [ai, bi, , selected] = PL.teacherPairs[id];
    const rows = spec.items.map(item => {
      student.apply(c, item);
      return { cells: student.snapshot(c, spec), params: c.states.map(s => s.get()) };
    });
    const A = rows[ai-1], B = rows[bi-1];
    const task = student.checkpoint(c, spec, bi-1);
    assert.equal(task.ref, ai-1);
    const { question, rule, fields } = task, goal = task.goal(A.cells, B.cells);
    assert.ok(goal && question.endsWith("？"));
    const controls = rule.options ? rule.options.map((_,i) => i) :
      Array.from({length: Math.round(rule.max / rule.step)+1}, (_,i) => i*rule.step);
    const valid = controls.filter(goal.matches);
    assert.ok(valid.length && valid.length < controls.length);
    if (rule.options) assert.equal(valid.length, 1);
    for (const i of fields) assert.equal(A.cells[i][0], B.cells[i][0]);
    // The lesson reorders quantities for projection before applying its recommendation.
    const view = lesson.previews(c);
    for (const n of [ai, bi]) for (const i of selected) {
      const line = view[n-1].metrics[i];
      assert.ok(line && !/至少\s*2\s*筆|已記錄點數/.test(line), String(line));
    }
    const a = i => value(A,i), b = i => value(B,i), check = x => assert.ok(goal.matches(x), String(x));
    switch (id) {
      case "wheatstone": {
        const [r1,r2,,rx] = A.params, balance = r1*rx/r2;
        assert.deepEqual(rows.map(r => r.params[2]), [6,9,12]);
        assert.ok(a(0)<0 && b(0)>0 && balance===9 && value(rows[1],0)===0);
        assert.match(rule.options[1], /6 Ω < R₃ < 12 Ω/); check(1); break;
      }
      case "meter-loading":
        assert.ok(value(rows[0],1)===6 && value(rows[0],0)>0);
        assert.ok(6-a(1)<1 && 6-b(1)>1); check(1); break;
      case "electrostatic-shield":
        assert.match(task.heading(A.cells[1][0]), /面密度/);
        assert.ok(a(0)===0 && b(0)===0 && a(1)<b(1)); check(2); break;
      case "diode-rectifier":
        assert.deepEqual([Math.round(100*a(1)/a(0)), Math.round(100*b(1)/b(0))],[8,8]); check(2); break;
      case "oscilloscope": {
        const fa = A.params[0], fb = B.params[0];
        const auto = f => [1,2,5,10,20,50].map(n => n*1e-4).find(t => t>=.155/f);
        assert.equal(10*auto(fa)*fb, 12);
        near(10*auto(fb)*fb, 2.4, 1e-6);
        assert.match(question,/改用 A/); near(10 / b(0),12,.01); check(12); break;
      }
      case "induction":
        near(b(0)/a(0),2,1e-8);
        for (const r of [A,B]) assert.ok(value(r,3)===0 && value(r,1)===0);
        check(3); break;
      case "lenz":
        for (const r of [A,B]) {
          const reversed = rows.find(q => q.params[0]===r.params[0] && q.params[1]!==r.params[1]);
          assert.match(r.cells[2][1], /\+/); assert.match(reversed.cells[2][1], /−/);
        }
        check(2); break;
      case "ac-generator":
        assert.ok(a(1)===b(1) && a(3)===2*b(3)); check(1); break;
      case "transformer":
        near((a(0)/b(0))**2, a(3)/b(3), 1e-6); check(16); break;
      case "antenna-resonance":
        assert.deepEqual(fields,[1]);
        near(100*b(1)/4,100*b(2),.05); check(7.5); break;
      case "compass-field":
        assert.deepEqual([ai,bi,A.params[1],B.params[1]],[1,3,-90,90]);
        near(360/Math.PI*Math.atan(48/36),b(0)-a(0),.005); check(106); break;
      case "tangent-galvanometer":
        assert.deepEqual([ai,bi,A.params[0],B.params[0]],[2,3,.15,.5]);
        for (const r of [A,B]) near(value(r,1)/Math.tan(value(r,0)*Math.PI/180),36,.05);
        assert.equal(rule.options[1],"B₁/tan θ"); check(1); break;
      case "mutual-induction":
        for (const r of [A,B]) near(1000*value(r,0)/r.params[0],40,.01);
        check(40); break;
      case "em-spectrum":
        assert.ok(a(2)<13.6 && b(2)>13.6); check(1); break;
      case "photoelectric":
        assert.deepEqual([A.params,B.params],[[8,20,"2.3"],[8,100,"2.3"]]);
        assert.ok(b(5)/a(5)===5 && a(0)===b(0) && a(2)===b(2)); check(2); break;
      case "millikan":
        for (const r of [A,B]) near(r.params[0]/value(r,3),360,4);
        check(360); break;
      case "geiger-statistics":
        for (const [left,right,k] of [[4,4,2],[4.1,4,0],[4,4.1,1]]) {
          const pct = (r,v) => r.cells.map((p,i) => i===4 ? [p[0],v+"%"] : p);
          assert.ok(task.goal(pct(A,left), pct(B,right)).matches(k));
        }
        break;
      case "atom-structure":
        assert.deepEqual(fields,[1,0]);
        assert.deepEqual([A.params[0],B.params[0]],[6,20]);
        for (const r of [A,B]) assert.equal(value(r,1)-r.params[0],6);
        check(6); break;
      case "matter-wave":
        assert.equal(B.params[0]/A.params[0],16);
        near(a(3)/b(3),Math.sqrt(B.params[0]/A.params[0]),.01); check(4); break;
      case "x-ray-tube":
        for (const r of [A,B]) { assert.equal(r.params[2],"Mo"); assert.equal(value(r,3),20); }
        assert.ok(a(1)<a(3) && b(1)>b(3)); check(1); break;
      case "mass-energy":
        near((a(3)-b(3))/(a(2)-b(2)),931.5,.2);
        assert.doesNotMatch(task.heading(A.cells[3][0]), /931/); check(930); break;
    }
  } catch (err) {
    err.message = id+" "+err.message; throw err;
  } finally { api.stop?.(); }
}
for (const id of ids.slice(151,226)) run(id);
console.log("75 live student checkpoints and recommended teaching moments passed.");
