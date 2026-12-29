// Independent evidence checks for the paired scans, transport, pickup,
// differential probe, leaky filters and blinded photoelectric current.
"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs"), path = require("node:path"), vm = require("node:vm");
const root = process.env.PL_ROOT || path.resolve(__dirname, "../..");
const ctx = vm.createContext({ window: {} });
for (const name of ["engine", "catalog", "scene", "studio", "em-studio", "spatial", "em-solids", "focus-solids"]) {
  const source = fs.readFileSync(path.join(root, "js/missions", name + ".js"), "utf8");
  vm.runInContext(source, ctx, { filename: name });
}
const { studio: S, spatial: B } = ctx.window.ProbeLab;
const next = ["@next"];
function instrument(id) {
  const spec = S.labs.get(id);
  const read = actions => {
    const steps = S.history(spec, actions);
    assert.equal(steps.length, actions.length + 1, id + " " + JSON.stringify(actions));
    return S.frame(spec, steps.at(-1).state);
  };
  const replay = S.history(spec, spec.example);
  for (const [i, { state }] of replay.entries()) {
    const view = S.frame(spec, state);
    assert.equal(view.won, i === spec.example.length, id + " demo");
    assert.equal(view.met, spec.example[i]?.[0] === "@next", id + " checkpoint");
    const model = B.build(id, view);
    for (const control of view.controls.values()) {
      if (!control.apply || control.key === "@next") continue;
      const part = model.parts.find(p => p.key === control.key);
      assert(part, id + " missing physical control " + control.key);
      if (control.kind === "drag") assert(["pad", "slide"].includes(part.kind), part.key);
    }
  }
  assert(read(spec.example).won);
  return read;
}

// Changed supply state is sampled at the actual scanner position. Scanning
// with power off must not fabricate the missing part of the powered survey.
{
  const read = instrument("solenoid-field"), toggle = ["supply"];
  const at = x => ["probe", 240 + 10*x, 174];
  const fit = (length, radius) => ["model", 240 + 5*length, 168 - 10*radius];
  const top = [at(20), toggle];
  assert(!read(top).met, "a single point cannot determine the drift");
  assert(!read([at(-5), toggle, at(5), toggle, at(20)]).met, "gap in the powered scan");
  for (const route of [
    [...top, at(19)],
    [toggle, at(-6), toggle, at(-20), at(20)],
    [at(9), toggle, at(-4), toggle, at(20)]
  ]) {
    const fitProfile = [...route, next];
    assert(!read([...fitProfile, fit(20, 1)]).won, "length alone");
    assert(!read([...fitProfile, fit(18, 2)]).won, "radius alone");
    const matched = read([...fitProfile, fit(20, 2)]);
    assert(matched.won);
    assert.match(matched.reading, /RMS = 0 μT/);
  }
}

// The two trips share a reversible energy supply, not two separate batteries.
{
  const read = instrument("electric-potential");
  const low = ["move", 142, 103, 328, 129, 408, 177];
  const over = ["move", 142, 103, 240, 51, 328, 129, 408, 177];
  const start = [low, next], divide = n => ["divide", 126 + n*23, 213];
  assert(!read([over]).met);
  assert(!read([...start, over]).won, "ten microjoules exceeds the six-microjoule store");
  assert(!read([...start, divide(5), low]).won, "the old bypass does not reach C");
  assert(read([...start, divide(5), ["move", 240, 51, 408, 177]]).won, "sparse segments pass both stations");
  assert(!read([...start, divide(5), ["move", 15, 55, 240, 51, 408, 177]]).won, "off the rails");
  for (let n = 0; n <= 10; n++) {
    const fits = Math.max(n, 10-n) <= 6;
    assert.equal(read([...start, divide(n), over]).won, fits);
    assert.equal(read([...start, over, divide(n)]).won, fits, "reuse the measured path");
  }
}

// A flux ramp can be drawn before or after connecting a pickup. Reversing
// both the winding and the flux preserves the voltage, but either alone fails.
{
  const read = instrument("induction");
  const start = [["write", 176, 92, 303, 92], next];
  assert(!read([["write", 176, 92, 303, 145]]).met, "returning flux is not a plateau");
  const taps = [[34, 50], [82, 100], [130, -100], [178, -50]];
  for (const [y, n] of taps) {
    const first = 200 / n, last = first / 2;
    const ramp = ["write", 224, 95 - 17*first, 332, 95 - 17*last, 440, 95];
    assert(!read([...start, ramp]).won, "disconnected pickup");
    for (const [tab, count] of taps) {
      const lead = ["terminal", 48, tab];
      assert.equal(read([...start, ramp, lead]).won, n === count);
      assert.equal(read([...start, lead, ramp]).won, n === count);
    }
    assert(!read([...start, ["terminal", 48, y], [...ramp, 240, 95]]).won, "reversed time");
  }
}

// An equipotential chord has equal endpoints only. Reversing a symmetric
// two-point probe reverses its signed voltage without changing the null.
{
  const read = instrument("equipotential-mapping");
  const chord = ["sweep", 212, 180], start = [chord, next];
  const arc = ["sweep", 227, 89, 232, 120, 227, 151, 212, 180];
  const set = (x, y) => ["angle", x, y];
  assert(!read([...start, arc]).won);
  for (const p of [set(324, 173), set(406, 75)]) {
    assert(!read([...start, p, chord]).won, "null at B but excessive potential along chord");
    assert(read([...start, p, arc]).won);
    assert(read([...start, arc, p]).won);
  }
  assert(!read([...start, arc, set(418, 163)]).won, "radial probe");
}

// Add eight independently attenuated fluxes; there is no path to victory
// with aligned seams, no matter how thick the wedges become.
{
  const read = instrument("radiation-shielding");
  const start = [["wedgeA", 80, 191], ["wedgeB", 320, 191], next];
  let solutions = 0;
  for (let i = 0; i <= 8; i++) for (let j = 0; j <= 8; j++) {
    const filters = [["wedgeA", 40 + 20*i, 191], ["wedgeB", 280 + 20*j, 191]];
    assert(!read([...start, ...filters]).won);
    const sum = (a,b) => 32 * (2**-a + 2**-b + 6 * 2**(-a-b));
    const ok = sum(i/2, j) >= 27 && sum(i, j/2) <= 28;
    for (const y of [30, 86]) assert.equal(read([...start, ...filters, ["seam", 228, y]]).won, ok);
    solutions += Number(ok);
  }
  assert(solutions > 1);
}

// A wrong tube is a hypothesis, not the observation. Both energies must
// be available in the shared reading when there is no 2D diagram on screen.
{
  const read = instrument("photoelectric");
  const zero = ["bias", 48, 207], scan = ["scan"];
  const pending = read([zero]);
  assert(!pending.controls.get("dark1").apply);
  assert(!pending.reading.includes("100 nA"));
  for (const [choice, tube] of [["dark1", "B"], ["dark2", "C"]]) {
    const miss = read([zero, scan, [choice]]);
    assert(!miss.met);
    assert(miss.controls.get(choice).label.includes("推測"));
    assert(miss.reading.includes("你選 " + tube + "，但 " + tube + " 表仍有 100 nA"));
    assert(!miss.reading.includes("2.1 eV"));
    const corrected = read([zero, scan, [choice], ["dark0"]]);
    assert(corrected.met && !corrected.reading.includes("你選"));
  }
  const estimate = read([zero, scan, ["dark0"], next, ["bias", 210, 207], scan, next]);
  assert(estimate.reading.includes("B 3.0 eV") && estimate.reading.includes("C 3.6 eV"));
  assert(!estimate.won && !estimate.reading.includes("2.1 eV"));
}
console.log("Six EM instruments passed replay, 3D binding, independent evidence and alternate-path checks.");
