// Replay the redesigned instruments through the public bench, including
// each real 3D control. Compute independent predictions for alternatives.
"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs"), path = require("node:path"), vm = require("node:vm");
const ctx = vm.createContext({ window: {} });
const root = process.env.PL_ROOT || path.resolve(__dirname, "../..");
for (const name of ["engine", "catalog", "scene", "studio", "em-studio", "spatial", "em-solids"]) {
  vm.runInContext(fs.readFileSync(path.join(root, "js/missions", name + ".js"), "utf8"), ctx, { filename: name });
}
const {studio: S, spatial: B} = ctx.window.ProbeLab;
const next = ["@next"];
function bench(id) {
  const spec = S.labs.get(id);
  function run(actions) {
    const steps = S.history(spec, actions);
    assert.equal(steps.length, actions.length + 1, id + " invalid action " + JSON.stringify(actions));
    return S.frame(spec, steps.at(-1).state);
  }
  const steps = S.history(spec, spec.example);
  assert.equal(spec.stages.length, 2);
  assert.equal(steps.length, spec.example.length + 1);
  for (const [i, {state}] of steps.entries()) {
    if (i) assert(!S.same(state, steps[i - 1].state), id + " redundant step");
    const view = S.frame(spec, state);
    assert.equal(view.met, spec.example[i]?.[0] === "@next", id + " checkpoint");
    assert.equal(view.won, i === spec.example.length, id + " teacher path");
    const parts = B.build(id, view).parts;
    for (const [key, control] of view.controls) {
      if (key === "@next" || !control.apply) continue;
      const part = parts.find(p => p.key === key);
      assert(part, id + " missing 3D control " + key);
      if (control.kind === "drag") {
        assert(["pad", "slide"].includes(part.kind));
        // Ensure the 3D control covers the current position in 2D.
        for (let i = 0; i < 2; i++) {
          const stops = part.points.map(p => p[i+3]);
          const pos = i ? control.y : control.x;
          assert(pos >= Math.min(...stops)-1 && pos <= Math.max(...stops)+1, id + " track " + key);
        }
      }
    }
  }
  assert(S.load(spec, JSON.stringify({proof: spec.example})).proof);
  return run;
}

// At fixed RC the peak decreases monotonically with the gap. Distinct
// settings can classify both ranges, but must each be measured from scratch.
{
  const read = bench("rc-timer");
  const gap = t => ["gap", 108 + 60*t, 36];
  const rc = t => ["rc", 88 + 76*(t-1), 207];
  const hold = ["hold"], trial = ["test"], level = ["level"];
  const start = [gap(1), hold, gap(1.25), next];
  assert(!read([gap(1)]).met);
  assert(!read([gap(1), hold, gap(.75)]).met);
  assert(!read([gap(1), hold, gap(1.5)]).met);
  assert(!read([gap(1), hold, rc(2), rc(1.5), gap(1.25)]).met);
  assert(!read([...start, rc(2), level, gap(.5), trial, gap(3), trial]).won);
  const proof = [...start, rc(2), level, gap(2), trial, gap(1), trial];
  assert(read(proof).won);
  assert(!read([...proof, level]).won);
  assert(!read([...proof, rc(2.25)]).won);
  let wins = 0;
  for (let t = 1; t <= 3.5; t += .25) for (let n = 0; n < 3; n++) {
    const setup = [...start, rc(t), ...Array(n).fill(level)];
    const T = 4 + n/2, step = x => 9*(1 - Math.exp(-x/t));
    // Superpose switch-on and switch-off step responses at t=2+gap.
    const peak = wait => step(2+wait) - step(1+wait) + step(1);
    const ok = step(1) < T && peak(1) >= T && peak(2) < T;
    assert.equal(read([...setup, trial, gap(2), trial]).won, ok);
    if (ok) wins++;
  }
  assert(wins >= 4);
}

// Project a sampled, delayed two-tone signal onto the first two harmonics.
// A silent output is not a clean channel. Reversing the input swaps ports.
{
  const read = bench("oscilloscope");
  const cursor = (a,b) => [["cursorA", 40 + a*50, 51], ["cursorB", 40 + b*50, 185]];
  assert(!read(cursor(0,2)).met);
  assert(!read(cursor(2,6)).met);
  assert(!read(cursor(0,8)).met);
  const start = [...cursor(4,8), next], turn = 2*Math.PI;
  const signal = x => Math.sin(x) + .5*Math.sin(2*x);
  let wins = 0;
  for (let d = 0; d < 16; d++) for (const g of [4,5,6]) {
    const phi = turn*d/16, r = 12+10*g;
    const dial = ["phase", Math.round(394+r*Math.sin(phi)), Math.round(114-r*Math.cos(phi))];
    assert(!read([...start, dial]).won);
    function component(port, order) {
      let a = 0, b = 0;
      for (let j = 0; j < 32; j++) {
        const t = turn*j/32, v = signal(t) + port*g/5*signal(t-phi);
        a += Math.sin(order*t)*v;
        b += Math.cos(order*t)*v;
      }
      return Math.hypot(a,b)/16;
    }
    for (const sign of [1,-1]) for (const port of [-1,1]) {
      const selected = sign*port;
      const ok = component(selected,2) < 1e-9 && component(-selected,1) < 1e-9
        && component(selected,1) > 1 && component(-selected,2) > .5;
      const actions = [...start, [port < 0 ? "phonesD" : "phonesS"], dial];
      if (sign < 0) actions.push(["polarity"]);
      assert.equal(read(actions).won, ok);
      if (ok) wins++;
    }
  }
  assert.equal(wins,2);
}

// The two inner nodes of mode three move with the whole antenna. Both
// ends are nodes too, but there is no fundamental pickup there.
{
  const read = bench("antenna-resonance");
  const move = (key, x) => [key,240+6*x, key === "probe" ? 29 : key === "feed" ? 182 : 112];
  const start = [move("endL",-15),move("endR",35),next], mode = ["mode"];
  for (const center of [-6,0,5]) {
    const setup = [...start,move("endL",center-30),move("endR",center+30),move("feed",center)];
    const position = offset => move("probe",center+offset);
    assert(!read([...setup,position(-10)]).won, "inspect the actual third mode");
    for (const offset of [-30,-10,0,10,30]) {
      const done = [...setup,mode,position(offset)];
      const ok = Math.abs(offset) === 10;
      assert.equal(read(done).won,ok);
      if (ok) {
        assert(!read([...done,move("feed",center+1)]).won);
        assert(!read([...done,move("endR",center+27)]).won);
      }
    }
  }
}

// Each hour's surplus can only charge the battery up to its capacity.
// A late surplus cannot restore a missed transmission earlier in the day.
{
  const read = bench("solar-cell");
  const load = r => ["load",49+28*r,157];
  const start = [load(7),next];
  const plan = [...start,["bridge0",140,24],["bridge2",272,118]];
  let wins = 0;
  for (let r = 1; r <= 12; r++) for (let hour = 0; hour < 5; hour++) {
    const p = limit => Math.min(9*r, limit**2/r);
    let energy = 10, ok = true;
    for (let j = 0; j < 5; j++) {
      energy = Math.min(15,energy + p(j === 0 || j === 4 ? 15 : 20) - (hour === j ? 60 : 40));
      if (energy < 0) ok = false;
    }
    ok &&= energy >= 5;
    const solution = [...plan,load(r),["send"+hour]];
    assert.equal(read(solution).won,ok);
    if (ok) {
      wins++;
      assert(!read([...solution,["bridge0",206,24]]).won);
      assert(!read([...solution,["bridge2",74,118]]).won);
    }
  }
  assert(wins >= 6);
  assert(!read([...plan,load(6),["send0"]]).won, "same harvest, early outage");
  assert(read([...plan,load(6),["send2"]]).won);
  assert(!read([...plan,load(7),["send3"]]).won, "insufficient evening reserve");
}
console.log("Four EM workbenches passed replay, spatial controls, alternate solutions and counterexamples.");
