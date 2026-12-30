// Run with node tools/tests/em-reasoning-test.js. The evidence must survive
// undo/replay. No generated catalog, storage, browser or Three.js is needed.
"use strict";
const fs = require("node:fs"), path = require("node:path"), vm = require("node:vm");
const assert = require("node:assert/strict");
const source = path.join(process.env.PL_ROOT || path.resolve(__dirname, "../.."), "js/missions");
// Each snapshot gets a fresh SVG so the test compares visible geometry and
// annotations, never implementation details such as a concealed state bit.
const context = vm.createContext({ window: {}, document: {
  createElementNS: (_, tag) => ({
    tag, attrs: {},
    getAttribute(key) { return this.attrs[key]; },
    setAttribute(key, value) { this.attrs[key] = value; }
  })
} });
for (const file of ["engine", "catalog", "scene", "studio", "em-studio", "spatial", "em-solids"]) {
  const name = path.join(source, file + ".js");
  vm.runInContext(fs.readFileSync(name, "utf8"), context, { filename: name });
}
const { studio: S, spatial: B } = context.window.ProbeLab;
const next = ["@next"], close = (a, b) => assert(Math.abs(a - b) < 1e-10, a + " ≠ " + b);

function instrument(id, archived = false) {
  const spec = S.labs.get(id);
  // The original bridge used polarity probes without a filter board.
  // Exercise those transcripts through replay instead of admitting retired
  // keys to S.act. Every other instrument uses the live controller.
  const records = new WeakMap();
  const frame = (state, actions = []) => {
    const view = S.frame(spec, state);
    if (archived) records.set(view, actions);
    return view;
  };
  const run = (view, ...actions) => {
    for (const action of actions) {
      if (typeof action === "string") throw Error("Use an action array");
      const route = archived ? [...records.get(view), action] : null;
      const state = archived ? S.history(spec, route)[route.length]?.state : S.act(view, action);
      assert(state, id + " unavailable " + action);
      view = frame(state, route);
    }
    return view;
  };
  const start = frame(spec.initial);
  const replay = actions => run(start, ...actions);
  const model = view => B.build(id, view);
  const diagram = view => {
    const svg = { children: [], append(node) { this.children.push(node); } };
    S.frame(spec, view.state, svg);
    return svg.children;
  };
  const verify = actions => {
    // A different solution can be kept as proof while the student rewinds.
    const rewound = actions.slice(0, -1);
    const saved = S.load(spec, JSON.stringify({ actions: rewound, proof: actions }));
    assert(S.same(saved.steps.at(-1).state, replay(rewound).state));
    assert.equal(JSON.stringify(saved.proof), JSON.stringify(actions), id + " alternate proof");
    const step = run(frame(saved.steps.at(-1).state, rewound), actions.at(-1));
    assert(step.won, id + " cannot resume alternative solution");
  };
  const transcript = S.history(spec, spec.example);
  assert.equal(transcript.length, spec.example.length + 1);
  for (const [i, {state}] of transcript.entries()) {
    const view = frame(state), parts = model(view).parts;
    assert.equal(view.won, i === spec.example.length, id + " early or missing win");
    assert.equal(view.met, spec.example[i]?.[0] === "@next", id + " checkpoint");
    for (const tool of view.controls.values()) {
      if (tool.key === "@next" || !tool.apply) continue;
      const part = parts.find(p => p.key === tool.key);
      assert(part, id + " missing hardware " + tool.key);
      if (tool.kind === "drag") assert.ok(part.kind, id + " not draggable " + tool.key);
    }
    const actions = spec.example.slice(0, i);
    const restored = S.load(spec, JSON.stringify({ actions, proof: actions }));
    assert(S.same(restored.steps.at(-1).state, state), id + " partial replay " + i);
    assert.equal(!!restored.proof, view.won);
  }
  const prefix = spec.example.slice(0, spec.example.map(a => a[0]).lastIndexOf("@next") + 1);
  const challenge = replay(prefix);
  // A one-knob sweep starting from the retained experiment cannot win.
  for (const c of challenge.controls.values()) if (c.kind === "drag" && c.apply) {
    for (let x = 0; x <= 480; x += 1) {
      assert(!run(challenge, [c.key, x, c.y]).won, id + " one-knob sweep " + x);
    }
  }
  return { start, run, replay, model, diagram, challenge, verify, prefix };
}

{
  const { run, replay, model, diagram, verify } = instrument("diode-rectifier", true);
  const A = ["testA"], B = ["testB"];
  // Enumerate directed paths independently from the renderer. With zero
  // resistance across a row, the supply is shunted before the load.
  function signal(mask, j) {
    const graph = [[], [], [], []];
    for (let n = 0; n < 4; n++) {
      const u = n % 2, v = 2 + Math.floor(n / 2);
      if (mask & (1 << n)) graph[u].push(v);
      else graph[v].push(u);
    }
    const paths = [];
    function walk(route) {
      const last = route.at(-1);
      if (last === 1 - j) { paths.push(route); return; }
      for (const to of graph[last]) if (!route.includes(to)) walk([...route, to]);
    }
    walk([j]);
    if (paths.length) return paths.length === 2 ? "兩排短路" : paths[0][1] === 2 ? "上排短路" : "下排短路";
    graph[2].push(3);
    graph[3].push(2);
    walk([j]);
    return paths.length ? paths[0][1] === 2 ? "I ↓" : "I ↑" : "斷路";
  }
  for (let mask = 0; mask < 16; mask++) {
    const turns = [];
    for (let n = 0; n < 4; n++) if ((mask ^ 5) & (1 << n)) turns.push(["d" + n]);
    const bridge = replay(turns);
    assert(!bridge.met);
    assert.equal(bridge.reading, "A＋ —   B＋ —");
    assert.equal(run(bridge, A).reading, "A＋ " + signal(mask, 0) + "   B＋ —");
    const complete = run(bridge, B, A);
    assert.equal(complete.reading, "A＋ " + signal(mask, 0) + "   B＋ " + signal(mask, 1));
    assert.equal(complete.met, mask === 3);
  }
  let concealed;
  for (let failed = 0; failed < 4; failed++) {
    const turns = failed < 2 ? [["d1"], ["d2"]] : [["d2"], ["d1"]];
    const sequence = [...turns, ...(failed % 2 ? [A, B] : [B, A]), next];
    const sealed = replay(sequence);
    const mask = 3 ^ (1 << failed);
    assert.equal(sealed.state.base[0], mask);
    const forms = JSON.stringify([diagram(sealed), model(sealed), sealed.reading]);
    if (concealed) assert.equal(forms, concealed, "unmeasured fault visible in 2D or 3D");
    concealed = forms;
    const one = run(sealed, A);
    assert.equal(S.act(one, ["d" + failed]), null, "must observe both half-cycles");
    const diagnosed = run(one, B);
    for (let candidate = 0; candidate < 4; candidate++) {
      const repair = run(diagnosed, ["d" + candidate]);
      assert.equal(repair.state.base[1], 0, "using pre-repair readings");
      assert.equal(repair.state.base[4], mask, "lost the original fault");
      assert(!run(repair, B).won);
      const result = run(repair, B, A);
      assert.equal(result.won, candidate === failed);
      if (!result.won) assert(run(result, ["d" + failed], A, B).won, "failed repair cannot be corrected");
    }
    verify([...sequence, B, A, ["d" + (failed ^ 1)], A, B, ["d" + failed], B, A]);
  }
  console.log("diode-rectifier: 16 circuits, 4 hidden faults, 16 repairs");
}

{
  const { start, run, verify } = instrument("wheatstone");
  const trim = r => ["trim", 30 + 24 * (r - 1), 201];
  const tag = r => ["tag", 286 + 18 * r, 201];
  assert.match(run(start, trim(4)).reading, /-0\.6 V/);
  const isolated = run(start, trim(6), next);
  for (const [position, x] of [[306, 6], [430, 4]]) {
    const plug = ["lock", position, 201];
    const wrong = run(isolated, trim(4.5), plug);
    assert(!wrong.met, "zero under the changed specimen is not a valid prediction");
    assert.equal(run(wrong, trim(3)).state.base[1], 0, "changing prediction must unplug the specimen");
    const prediction = run(isolated, trim(3));
    assert(!prediction.met);
    const first = run(prediction, plug);
    assert(first.met);
    assert.match(first.reading, x === 6 ? /-0\.571 V/ : /ΔV = 0 V/);
    const unknown = run(first, next);
    for (let r = 1; r <= 10; r += .5) {
      const live = run(unknown, trim(r));
      const reference = 6 * r / (6 + r) - 6 * x / (8 + x);
      assert(Math.abs(Number(live.reading.match(/ΔV = ([+\d.-]+)/)[1]) - reference) < .00051);
      assert.equal(live.state.base[2], 3, "forecast was changed retroactively");
      for (let value = 1; value <= 10; value++) {
        const pending = run(live, tag(value));
        assert(!pending.won);
        assert.equal(run(pending, ["check"]).won, value === x && r * 8 === value * 6);
      }
    }
    assert(run(unknown, tag(x), trim(x * 6 / 8), ["check"]).won, "label-first solution");
    verify([trim(6), next, trim(3), plug, next, tag(x), trim(x * 6 / 8), ["check"]]);
  }
  console.log("wheatstone: two specimens, all 380 balance and label combinations");
}

{
  const { start, run, challenge, model, diagram, prefix, verify } = instrument("electrolysis");
  const pulse = ["step"], rotate = ["plate"], flip = ["pol"];
  assert.match(run(start, pulse, pulse).reading, /上一步/, "offer recovery after spending the budget");
  assert.match(run(start, pulse, pulse, flip, pulse).reading, /超過 600 C/);
  assert.match(run(start, rotate, pulse).reading, /B 通電前/);
  assert.match(run(start, pulse, flip, pulse).reading, /質量已回到起點/);
  assert(!run(start, rotate, pulse, flip, pulse).met, "B cannot count as A's demonstration");
  assert(!run(start, pulse, flip, pulse, rotate, flip, pulse, flip, pulse).met, "a zero net charge on B still used B");
  const base = Array.from(challenge.state.base);
  assert.deepEqual(base, [0, -1, 0, 0, 0, 0]);
  const equalMass = run(challenge, pulse, rotate, flip, pulse);
  assert(!equalMass.won, "equal masses with zero net transfer are not equal thicknesses");
  const displayedMass = view => Array.from(view.reading.matchAll(/([\d.]+) mg/g), m => Number(m[1]))
    .reduce((a, b) => a + b, 0);
  close(displayedMass(equalMass), displayedMass(challenge));
  const cost = 300 * 63500 / (2 * 96485);
  const gauges = v => diagram(v).map(n => n.textContent).filter(t => t?.endsWith(" μm"));
  assert.deepEqual(gauges(challenge), ["330.5 μm", "36.7 μm"]);
  for (const order of ["AABB", "ABAB", "ABBA", "BAAB", "BABA", "BBAA"]) {
    let view = challenge;
    for (const key of order) {
      const j = key === "A" ? 0 : 1;
      if (view.state.base[0] !== j) view = run(view, rotate);
      if (view.state.base[1] !== 2 * j - 1) view = run(view, flip);
      view = run(view, pulse);
    }
    assert(view.won);
    assert.deepEqual(Array.from(view.state.base.slice(2)), [-600, 600, 600, 600]);
    assert(view.reading.includes(cost.toFixed(2) + " mg") && view.reading.includes((3 * cost).toFixed(2) + " mg"));
    assert.match(view.reading, /ΣQ = 0 C.*Σ\|Q\| = 1200 C/);
    assert.deepEqual(gauges(view), ["110.2 μm", "110.2 μm"]);
    const coats = model(view).forms.filter(g => g.kind === "box" && g.mat === "copper" && g.h === 52);
    assert.equal(coats.length, 2);
    close(coats[0].d, coats[1].d);
    close(coats[0].w * 3, coats[1].w);
  }
  const waste = run(challenge, pulse, flip, pulse, flip, pulse, pulse, rotate, flip, pulse, pulse);
  assert(waste.won, "extra pulses count toward the energy budget, not the final coating");
  assert.match(waste.reading, /1800 C.*省下 600 C/);
  verify([...prefix, pulse, flip, pulse, flip, pulse, pulse, rotate, flip, pulse, pulse]);
  const bare = run(challenge, pulse, pulse, pulse, rotate, pulse);
  assert(!bare.won, "removing all copper is not a solution");
  assert.equal(S.act(bare, pulse), null, "cannot strip a bare substrate");
  console.log("electrolysis: all 6 transfer orders, wasted charge and bare substrate");
}

{
  const { run, challenge, prefix, verify } = instrument("rl-transient");
  const time = tick => ["dt", 258 + 5 * tick, 149], resistance = r => ["extra", 66 + 34 * r, 211];
  const fire = ["shunt"], solutions = [];
  for (let tick = 5; tick <= 30; tick++) for (let r = 0; r <= 10; r += .5) {
    const setup = run(challenge, time(tick), resistance(r));
    assert(!setup.won, "preselection is not a measurement");
    const result = run(setup, fire);
    const [, , at, i, total, u, residual] = result.state.base;
    const measured = 1 - Math.exp(-10 * tick / 100);
    assert.equal(at, tick);
    close(i, measured);
    close(total, 10 + r);
    close(u, -(10 + r) * measured);
    close(residual, measured * Math.exp(-(10 + r) / 10));
    assert.equal(result.won, i >= .8 && i <= .9 && -u <= 10.5 && residual <= .27);
    if (result.won) solutions.push([tick, r]);
  }
  assert.equal(solutions.length, 9);
  for (const [t, r] of solutions) verify([...prefix, time(t), resistance(r), fire]);
  const at200 = r => run(challenge, resistance(r), time(20), fire);
  assert.match(at200(1).reading, /殘流偏高/);
  assert.match(at200(3).reading, /反壓超限/);
  assert.match(at200(2).reading, /0\.865 A.*-10\.376 V.*0\.26 A/);
  const failed = at200(3), armed = run(failed, resistance(2));
  assert.deepEqual(armed.state.base.slice(2), failed.state.base.slice(2), "changing R rewrote an earlier voltage");
  assert(!armed.won && run(armed, fire).won);
  console.log("rl-transient: 546 time and resistance pairs, 9 solutions");
}

{
  const { start, run, challenge, model, prefix, verify } = instrument("matter-wave");
  const oldArc = count => ["arc", ...Array.from({length:count}, (_, i) => {
    const a = Math.PI * (i + 1) / 6;
    return [Math.round(120 + 80 * Math.cos(a)), Math.round(120 - 80 * Math.sin(a))];
  }).flat()];
  const oldVoltage = v => ["voltage", 250 + 17 * (4 * Math.sqrt(v) - 12), 199];
  const voltage = v => ["pitch", Math.round(248 + 618 / Math.sqrt(v)), 181];
  const arc = count => ["gate", ...oldArc(count).slice(-2)];
  const spec = S.labs.get("matter-wave");
  assert.equal(S.act(challenge, oldVoltage(16)), null);
  assert.equal(S.act(challenge, oldArc(6)), null);
  assert(!run(challenge, voltage(16), ["gate",120,120]).won, "detector off ring");
  assert(!run(start, ["arc", 120, 120, 120, 40]).met, "shortcut through centre");
  assert(!run(start, ["arc", 189, 160, 160, 189, 120, 200]).met, "clockwise");
  assert(!run(challenge, voltage(16)).won, "single voltage sweep");
  const local = run(challenge, voltage(14.0625), arc(8));
  assert.match(local.reading, /7\.5 λ.*4 λ → 5 λ/);
  assert(!local.won, "local match with an open seam");
  const gap = view => {
    const points = model(view).forms.find(f => f.kind === "path" && f.mat === "glow").points;
    return Math.hypot(...points[0].map((x, j) => x - points.at(-1)[j]));
  };
  assert(gap(local) > 10, "half-integer trial joined in 3D");
  close(gap(challenge), 0);
  const opposite = run(challenge, voltage(25), arc(3));
  assert.match(opposite.reading, /1\.5 λ → 2\.5 λ/);
  assert(!opposite.won, "both endpoints half a wavelength out");
  const solutions = [];
  for (let half = 12; half <= 24; half++) {
    const volts = half ** 2 / 16;
    const setup = run(challenge, voltage(volts));
    for (let j = 1; j <= 12; j++) {
      const view = run(setup, arc(j));
      assert.equal(view.state.base[1], j);
      assert.equal(view.state.base[2], volts);
      if (view.won) solutions.push([volts, j]);
      const saved = [...prefix, oldVoltage(volts), oldArc(j)];
      const old=S.history(spec,saved);
      assert.equal(old.length,saved.length+1);
      const previous=S.frame(spec,old.at(-1).state);
      assert.equal(previous.won,view.won,"previous sample lost its verdict");
      assert.deepEqual([...previous.state.base],[...view.state.base]);
    }
  }
  assert.deepEqual(solutions, [[16, 6], [20.25, 4], [36, 2]]);
  for (const [v, j] of solutions) verify([...prefix, voltage(v), arc(j)]);
  const changed = run(challenge, voltage(25), arc(6), voltage(16));
  assert(!changed.won, "retuning alone reused a measurement from 25 V");
  assert(run(changed, arc(6)).won);
  console.log("matter-wave: 156 voltage and arc choices, 3 solutions");
}
