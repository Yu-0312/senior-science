/* node tools/tests/threshold-model-test.js [--full] [--minified]
 * Pure Node, no browser. The exhaustive pass covers the native Threshold
 * detector, FlightProbe, Beacon, LightMessage, CutoffFit and plate tests.
 * --model=<file> and --minifier=<file> also support a standalone checkout. */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const argv = process.argv.slice(2);
const option = name => (argv.find(x => x.startsWith('--' + name + '=')) || '').slice(name.length + 3);
const full = argv.includes('--full');
const local = path.resolve(__dirname, 'model.js');
const file = option('model') || (fs.existsSync(local) ? local : path.resolve(__dirname, '../../js/threshold/model.js'));
let source = fs.readFileSync(file, 'utf8');
if (argv.includes('--minified')) {
  const tool = option('minifier') || path.resolve(__dirname, '../minify.js');
  const result = require(path.resolve(tool)).strip('js', source, file);
  assert(result.ok, result.reason);
  source = result.out;
}
const context = vm.createContext({ window: { location: { protocol: 'file:' } } });
const script = new vm.Script(source, { filename: file });
script.runInContext(context);
const P = context.window.ThresholdPhysics;
script.runInContext(context);
assert.equal(P, context.window.ThresholdPhysics);
const { step, create } = P;
const eq = assert.equal, ok = assert.ok;
const json = x => JSON.parse(JSON.stringify(x));
const same = (a, b) => assert.deepEqual(json(a), json(b));
const near = (x, y, error = 1e-12) => {
  if (!(Math.abs(x - y) <= error)) assert.fail(x + ' != ' + y + ' within ' + error);
};
const run = (s, ...list) => list.reduce((old, action) =>
  Array.isArray(action) ? step(old, ...action) : step(old, action), s);
const range = (lo, hi, step = 1) => Array.from({ length: Math.floor((hi - lo) / step) + 1 }, (_, i) => lo + i * step);
const selected = (items, sample) => full ? items : sample;
const HC = 1239.841984, K = HC / 460 - 2.30;
const metalNames = ['sodium', 'zinc', 'magnesium', 'copper'];
const emitters = ['A', 'B'], lamps = ['blue', 'bright', 'ultraviolet'];
const spectrum = range(240, 700, 5);
const colors = [410, 420, 430], singles = [0, 2, 3, 5, 6];
const slotPairs = singles.flatMap((a, i) => singles.slice(i + 1).map(b => [a, b]));
const stats = { flights: 0, stops: 0, brackets: 0, scans: 0, supplies: 0, images: 0, fits: 0, searches: 0, pairs: 0, saved: 0 };
function durable(s) {
  const record = P.save(s);
  ok(Object.isFrozen(s) && Object.isFrozen(record));
  same(P.restore(record), s);
  same(P.restore(JSON.stringify(record)), s);
  assert.doesNotMatch(JSON.stringify(s, (_, x) => {
    if (typeof x === 'number') ok(Number.isFinite(x));
    return x;
  }), /"undefined"/);
  stats.saved++;
}

function checkPhysics() {
  eq(P.HC, HC);
  same(P.metals, { sodium: 2.30, zinc: 4.30, magnesium: 3.68, copper: 4.70 });
  for (const m of metalNames) {
    const cost = P.metals[m];
    const threshold = P.beam(HC / cost, 5, m);
    ok(threshold.emits);
    eq(threshold.maximumEnergy, 0);
    eq(P.beam(HC / cost + 1e-8, 5, m).emits, false);
    eq(P.beam(240, 0, m).yield, 0);
    for (const n of spectrum) for (let flux = 1; flux <= 5; flux++) {
      const b = P.beam(n, flux, m);
      near(b.absorbed + b.shortfall, cost);
      near(b.absorbed + b.maximumEnergy, HC / n);
      eq(b.emits, n <= HC / cost);
      eq(b.yield, b.emits ? flux : 0);
      eq(b.maximumEnergy, Math.max(0, HC / n - cost));
    }
    for (const lamp of lamps) for (let i = 0; i <= 80; i++) {
      const nm = lamp === 'ultraviolet' ? 260 : 460;
      eq(P.outcome(m, lamp, i), HC / nm < cost ? 'bound' : HC / nm - cost > i / 100 ? 'crossed' : 'returned');
    }
  }
  eq(P.beam(540).emits, false);
  eq(P.beam(539).emits, true);
  same([379, 380, 450, 495, 570, 590, 620].map(n => P.beam(n).band),
    ['ultraviolet', 'violet', 'blue', 'green', 'yellow', 'orange', 'red']);
  for (const bad of [0, -1, NaN, Infinity, null, '460']) eq(P.beam(bad), null);
  eq(P.beam(460, 1, '__proto__'), null);
  eq(P.flight(-1, 0), null);
  eq(P.flight(K, -1), null);
  eq(P.flight(K, 0.80, NaN), null);
  eq(P.sensor(P.flight(0, 0.8), 0.4).kind, 'beyond');
  const exact = P.flight(K, K, 0.5);
  eq(exact.position, 1);
  eq(exact.collected, false);
  eq(exact.kinetic, 0);
  eq(P.sensor(exact, 1).kind, 'tangent');
  eq(P.at(exact, 1).direction, 'plate');
  eq(P.at(exact, 1).position, 0);
  for (let i = 0; i <= 80; i++) {
    const v = i / 100, base = P.flight(K, v);
    eq(base.closestTime, i < 40 ? 100 : 50);
    eq(!!base.collectorWindow, i >= 38 && i <= 41);
    if (base.collectorWindow) eq(base.collectorWindow.arrived, i < 40);
    if (i === 40) eq(P.positionText(base.reach), '98.83%');
    for (let p = 0; p <= 100; p++) {
      const t = p / 100, f = P.at(base, t), seconds = f.end * t;
      near(f.position, 2 * Math.sqrt(K) * seconds - v * seconds ** 2);
      near(f.kinetic + v * f.position, K);
      near(K * f.velocityFraction ** 2, f.kinetic);
      ok(f.position >= 0 && f.position <= f.reach + 1e-12);
      eq(f.collected, i < 40 && p === 100);
      eq(P.positionText(f.position) === '100.00%', f.collected);
      eq(P.energyText(f.kinetic) === '0.000 eV', i >= 40 && p === 50);
      const reverse = P.otherPass(f, p);
      if (reverse === null) ok(i < 40 || p === 50);
      else {
        eq(P.otherPass(f, reverse), p);
        const q = P.at(base, reverse / 100);
        near(q.position, f.position);
        near(q.velocityFraction, -f.velocityFraction);
      }
      stats.flights++;
    }
  }
  eq(P.positionText(0.999995), '>99.99%');
  eq(P.positionText(0.000001), '<0.01%');
  eq(P.energyText(0.0000001), '<0.001 eV');
  for (const low of selected(range(0, 79), [0, 1, 39, 79])) for (let high = low + 1; high <= 80; high++) {
    const scale = t => P.brake(low, high, t, (t - low) / (high - low));
    eq(scale(low).remaining, high - low - 1);
    eq(scale(low - 1).previous, low - 1);
    eq(scale(low - 1).next, low);
    eq(scale(high + 1).next, high + 1);
    eq(scale(high + 1).previous, high);
    for (let n = low; n <= high; n++) {
      const b = scale(n);
      eq(b.tick, n);
      eq(b.next, Math.min(n + 1, high));
      eq(b.previous, Math.max(n - 1, low));
    }
  }
}

const flash = (s, tick) => run(s, ['setVoltage', tick], 'pulse');
const opened = (emitter, pre = []) => {
  const start = create('dark', { emitter, seed: 12 });
  return step(flash(pre.reduce(flash, start), 0), 'diagnose', emitter);
};
const resolved = s => run(s, ['inspect', 25], 'replayJump', ['identifyChange', 'direction']);
function checkDark() {
  same(create('dark', { emitter: 'A' }), create('dark', { emitter: 'B' }));
  for (const emitter of emitters) {
    const wrong = emitter === 'A' ? 'B' : 'A', sodium = emitter.toLowerCase(), magnesium = wrong.toLowerCase();
    const start = create('dark', { emitter });
    eq(start.stage, 'investigate');
    eq(start.shots.length, 1);
    eq(start.source, null);
    eq(start.a.indicator, 'dark');
    eq(start.a.flight, null);
    eq(start.b.beam, null);
    eq(P.pair(start), null);
    eq(P.lampPlayback(start, 'blue', 40), null);
    eq(run(start, 'pulse', ['inspect', 75], ['diagnose', emitter], ['checkMeters', 'ultraviolet']), start);
    const bright = run(start, ['setLamp', 'bright'], 'pulse');
    ok(bright.needsBrightControl);
    const off = flash(bright, 0);
    ok(!off.needsBrightControl && off.current[sodium]);
    const alt = run(off, ['setLamp', 'ultraviolet'], ['setVoltage', 25], 'pulse');
    ok(alt.current.a && alt.current.b);
    const test = flash(step(alt, 'setLamp', 'blue'), -1);
    eq(test.stage, 'explain');
    eq(test.source, null);
    eq(test[sodium].indicator, 'lit');
    eq(test[sodium].outcome, null);
    eq(test.controlPair.length, 2);
    eq(run(test, 'pulse', ['setVoltage', 40], ['setLamp', 'bright'], ['slideBrake', 41]), test);
    const replay = run(test, ['slideBrake', 43], ['diagnose', wrong]);
    ok(replay.corrected);
    eq(replay.dial.ticks, 80);
    eq(replay.replayCount, 1);
    eq(replay.shots, test.shots);
    const lab = step(replay, 'diagnose', emitter);
    ok(lab.opened && !lab.corrected && lab.inviteSensor);
    eq(lab[sodium].metal, 'sodium');
    eq(lab[magnesium].metal, 'magnesium');
    eq(lab[sodium].outcome, 'returned');
    eq(lab[magnesium].outcome, 'bound');
    eq(P.lampPlayback(lab, 'ultraviolet', 50), null);
    eq(P.comparePulses(lab, 0, 0), null);
    eq(P.comparePulses(lab, 0, 999), null);
    eq(step(lab, 'pinPulses', 0, 3), lab);
    const pinned = step(lab, 'pinPulses', 0, 4);
    same(pinned.recordedPair.changes, ['voltage']);
    same(pinned.recordedPair.gains, [emitter]);
    eq(step(pinned, 'pinPulses', 0, 3), pinned);
    eq(lab.measurement.ticks, 40);
    eq(lab.measurement.record, false);
    const focus = step(lab, 'setVoltage', 40);
    eq(focus[sodium].flight, null);
    eq(focus[sodium].indicator, 'idle');
    const preview = step(focus, 'inspect', 50);
    ok(preview[sodium].flight.collectorWindow);
    eq(preview[sodium].measured, null);
    eq(preview.shots, lab.shots);
    eq(preview.sensorPair, null);
    eq(step(preview, 'pinSensor', 0.4), preview);
    const prepared = step(preview, 'prepareMeasurement', 40);
    eq(prepared.scrub, null);
    eq(prepared[sodium].flight, null);
    const first = step(prepared, 'pulse');
    eq(first.high, 40);
    for (let tick = 0; tick <= 80; tick++) {
      const row = step(first, 'setVoltage', tick);
      const inside = tick > 0 && tick < 40;
      eq(row.measurement.record, inside);
      eq(row.measurement.ticks, inside ? tick : 39);
      if (tick > 40 && tick < 80) eq(row.measurement.reason, 'outside');
    }
    let narrowed = lab;
    for (let count = 0; count < 7 && narrowed.stage === 'measure'; count++) {
      const prior = narrowed.high - narrowed.low;
      narrowed = run(narrowed, 'midpoint', 'pulse');
      ok(narrowed.high - narrowed.low < prior);
      eq(step(narrowed, 'pulse'), narrowed);
    }
    same([narrowed.low, narrowed.high], [39, 40]);
    eq(narrowed.stage, 'complete');
    eq(narrowed.measurement, null);
    eq(create('receiver', { dark: narrowed }), null);
    const predicted = step(narrowed, 'predict', false);
    eq(step(predicted, 'predict', true), predicted);
    const receiver = create('receiver', { dark: predicted });
    eq(receiver.ticks, 39);
    eq(receiver.current, null);
    eq(receiver.prediction, false);
    eq(receiver.blueProven, false);
    eq(step(receiver, 'scan').nextSetting, 40);
    durable(predicted);
    durable(receiver);

    for (const early of [false, true]) {
      const initial = opened(emitter, early ? [39, 40] : []);
      eq(initial.stage, early ? 'complete' : 'measure');
      eq(initial.turnStep, 'catchGlow');
      eq(initial.passOverlay, null);
      eq(step(initial, 'extendStudy'), initial);
      for (let t = 0; t <= 100; t++) {
        const other = 100 - t;
        const firstStop = step(initial, 'inspect', t);
        eq(firstStop.passOverlay, null);
        eq(firstStop.turnStep, 'otherPass');
        eq(step(firstStop, 'identifyChange', 'direction'), firstStop);
        const jumped = step(firstStop, 'swapPass');
        if ([0, 50, 100].includes(t)) {
          eq(jumped.comparing, null);
          eq(step(firstStop, 'replayJump').scrub, 25);
          continue;
        }
        eq(jumped.turnStep, 'decide');
        const preview = step(initial, 'previewTrace', t);
        eq(preview.passAnchor, null);
        const hold = step(preview, 'finishTrace');
        eq(hold.passAnchor, t);
        const seeking = step(hold, 'previewTrace', other);
        eq(seeking.comparing, null);
        eq(seeking.passOverlay, null);
        eq(run(seeking, 'holdPassHere', 'replayJump', ['identifyChange', 'direction']), seeking);
        const miss = step(seeking, 'finishTrace', other < 99 ? other + 1 : 98);
        eq(miss.passAnchor, t);
        eq(miss.comparing, null);
        const stopped = run(miss, ['previewTrace', other], 'finishTrace');
        same(stopped.comparing, jumped.comparing);
        eq(stopped.passOverlay.companion, t);
        eq(stopped.comparing.out, Math.min(t, other));
        near(stopped.comparing.position, (K / 0.8) * 4 * (t / 100) * (1 - t / 100));
        near(stopped.comparing.kinetic + 0.8 * stopped.comparing.position, K);
        const wrongAnswer = step(stopped, 'identifyChange', 'kineticEnergy');
        ok(wrongAnswer.reconsider);
        eq(wrongAnswer.evidence, null);
        const canceled = run(wrongAnswer, ['previewTrace', 50], 'cancelTrace');
        same(canceled, wrongAnswer);
        const chosen = step(canceled, 'identifyChange', 'direction');
        eq(chosen.turnStep, 'found');
        eq(chosen.evidence, stopped.comparing);
        const replayed = run(chosen, ['inspect', 63], 'replayJump');
        eq(replayed.scrub, 37);
        eq(replayed.passOverlay.companion, 63);
        eq(replayed.evidence, chosen.evidence);
        eq(replayed.shots, initial.shots);
        eq(step(replayed, 'selectPass', t).scrub, t);
        const explore = step(replayed, 'extendStudy');
        eq(explore.scrub, null);
        eq(explore.turnStep, null);
        eq(explore.evidence, chosen.evidence);
        stats.stops++;
      }
    }
    const finding = resolved(lab);
    const both = step(finding, 'checkMeters', 'ultraviolet');
    eq(both.shots.length, finding.shots.length + 1);
    eq(step(both, 'checkMeters', 'ultraviolet'), both);
    eq(both.current, finding.current);
    for (let t = -1; t <= 101; t++) {
      const p = Math.min(100, Math.max(t, 0)) / 100;
      const blue = P.lampPlayback(both, 'blue', t);
      const bright = P.lampPlayback(both, 'bright', t);
      near(blue[sodium].position, 4 * p * (1 - p) * K / 0.8);
      eq(blue[magnesium].position, null);
      same(blue, bright);
      const uv = P.lampPlayback(both, 'ultraviolet', t);
      eq(uv[sodium].arrived, t >= 56);
      eq(uv[magnesium].arrived, t >= 100);
      const slow = HC / 260 - 3.68;
      near(uv.duration, (Math.sqrt(slow) - Math.sqrt(slow - 0.8)) / 0.8);
      near(uv.time, uv.duration * p);
      if (t === 50) {
        near(uv[sodium].position, 0.9139850612814754);
        near(uv[magnesium].position, 0.5800537992267326);
      }
      eq(!!P.singleArrival(both, t), t >= 56 && t < 100);
    }
    const arrival = step(both, 'pinArrival', 56);
    eq(arrival.arrivalNote.first, emitter);
    eq(run(arrival, ['pinArrival', 55], ['pinArrival', 100]), arrival);
    durable(arrival);
  }
}
function checkLinkedClock() {
  const ties = [];
  let hits = 0;
  for (let high = 40; high <= 80; high++) {
    const f = P.flight(K, high / 100), turn = K / (high / 100);
    const exact = P.sensor(f, turn);
    eq(exact.kind, 'tangent');
    eq(exact.positionText, exact.turnText);
    eq(exact.offsetText, '0.0000%');
    same(exact.times, [0.5]);
    eq(exact.kinetic, 0);
    ok(exact.previous < turn && exact.next > turn);
    near(exact.next - exact.previous, 0.001);
    eq(P.sensor(f, turn - 1e-10).kind, 'pair');
    eq(P.sensor(f, turn + 1e-10).kind, 'beyond');
    eq(P.sensor(f, NaN).position, 1);
    eq(P.sensor(f, 0).position, 0.01);
    const nearest = Math.round(turn * 1000);
    for (let n = nearest - 1; n <= nearest + 1; n++) {
      const x = n / 1000, probe = P.sensor(f, x);
      eq(probe.previous, (n - 1) / 1000);
      eq(probe.next, (n + 1) / 1000);
      if (n === nearest) {
        if (x < turn) hits++;
        if (P.positionText(x) === P.positionText(turn)) ties.push(high);
      }
      ok(P.positionText(x, probe.nearTurn) !== P.positionText(turn, probe.nearTurn));
      assert.notEqual(probe.positionText, probe.turnText);
      if (x > turn) {
        eq(probe.kind, 'beyond');
        eq(probe.times.length, 0);
        eq(probe.kinetic, null);
      } else {
        const d = Math.sqrt(1 - x / turn);
        eq(probe.kind, 'pair');
        near(probe.interval, d, 2e-13);
        near(probe.times[0], (1 - d) / 2, 2e-13);
        near(probe.times[1], (1 + d) / 2, 2e-13);
        near(probe.kinetic, K - x * f.barrier);
      }
    }
    for (let j = 1; j < 50; j++) {
      const t = j / 100, x = P.at(f, t).position;
      near(P.trace(f, x).time, t);
      near(P.trace(f, x, 1 - t).time, 1 - t);
      eq(P.trace(f, x, 0.5), null);
      eq(P.trace(f, x, NaN), null);
    }
  }
  eq(hits, 24);
  same(ties, [59, 61, 66, 67, 72]);
  for (const low of selected(range(0, 39), [0, 19, 39])) {
    for (const high of selected(range(40, 80), [40, 59, 67, 80])) {
      const pre = [low, high].filter(n => n !== 0 && n !== 80);
      const s = opened('B', pre), p = s.pair;
      same([p.low, p.high], [low, high]);
      ok(p.arrival > 0 && p.arrival <= 1);
      ok(p.turn > 1 - p.window && p.turn < 1);
      eq(P.compare(p, p.arrival).collected, true);
      eq(P.compare(p, p.arrival - 1e-8).collected, false);
      eq(P.compare(p, 0.5).secondKinetic, 0);
      eq(P.compare(p, 1).secondPosition, 0);
      for (const x of [0.01, 0.15, 0.35, p.turn, 0.99, 1]) {
        const gate = P.gate(p, x), [rowA, rowB] = gate.rows;
        eq(rowA.times.length, 1);
        eq(rowB.times.length, x === p.turn ? 1 : x > p.turn ? 0 : 2);
        near(P.compare(p, rowA.times[0]).firstPosition, x);
        for (const t of rowB.times) near(P.compare(p, t).secondPosition, x);
        if (rowB.times.length) {
          ok(gate.delta > 0);
          eq(gate.deltaText, P.spacing(gate.delta));
        }
        else eq(gate.delta, null);
        if (x === 0.01) {
          const first = (100 * rowA.times[0]).toFixed(gate.places);
          const next = (100 * rowB.times[0]).toFixed(gate.places);
          assert.notEqual(first, next);
          if (low === 39 && high === 40) same([first, next], ['0.25359', '0.25361']);
        }
      }
      for (let n = 0; n <= 25; n++) {
        const t = n / 25, q = P.compare(p, t);
        const elapsed = t * p.returning.end, first = Math.min(p.passing.end, elapsed);
        near(q.firstPosition, 2 * Math.sqrt(K) * first - low / 100 * first ** 2);
        near(q.secondPosition, 2 * Math.sqrt(K) * elapsed - high / 100 * elapsed ** 2);
        ok(q.firstPosition + 1e-12 >= q.secondPosition);
        near(q.firstPosition * low / 100 + q.firstKinetic, K);
        near(q.secondPosition * high / 100 + q.secondKinetic, K);
      }
      stats.brackets++;
    }
  }
  let s = opened('A');
  eq(P.pair(s, 37), null);
  eq(step(s, 'pinFlights', Infinity), s);
  eq(step(s, 'pinSensor', 0), s);
  const x = P.at(s.pair.returning, 0.75).position;
  s = run(s, ['pinFlights', 0.5], 'visitSensor', ['pinSensor', x]);
  const note = s.sensorNote, pinned = s.pinned;
  eq(P.positionText(x, true), '37.0602%');
  eq(P.trace(s.pair.returning, 0.371, 0.75), null);
  near(note.rows[1].times[0], 0.25);
  near(note.rows[1].times[1], 0.75);
  eq(s.initialSensorPosition, x);
  const narrow = flash(flash(s, 39), 40);
  eq(narrow.sensorNote, note);
  eq(narrow.pinned, pinned);
  eq(narrow.pair.window, 0.04);
  eq(narrow.pair.high, 40);
  eq(step(narrow, 'setVoltage', 80).sensorPair.high, 80);
  eq(P.pair(narrow, 0).low, 0);
  eq(step(narrow, 'pinFlights', 2).pinned.time, 1);
  const oldFrame = step(narrow, 'setVoltage', 80);
  const witnessed = run(oldFrame, ['pinFlights', 0.5, 80], ['pinSensor', x]);
  same(witnessed.pinned.pair, witnessed.sensorNote.pair);
  same([witnessed.pinned.pair.low, witnessed.pinned.pair.high], [39, 80]);
  eq(witnessed.pair.high, 40);
  eq(step(witnessed, 'pinFlights', 0.9, 78), witnessed);
  eq(step(witnessed, 'pinFlights', 0.9, 81), witnessed);
  eq(step(witnessed, 'pinFlights', 0.9, null), witnessed);
  eq(step(witnessed, 'pinFlights', 0.9, 0).pinned.pair.low, 0);
  durable(narrow);
  durable(witnessed);
}

const topTick = nm => Math.floor((HC / nm - 2.30) * 100);
const scan = (s, tick) => run(s, ['move', tick], 'scan');
const receiver = (nm, slots = [2, 6], dark) => create('receiver', { wavelength: nm, slots, dark, seed: 9001 });
const balance = (nm, slots, dark) => [39, 40, topTick(nm), topTick(nm) + 1].reduce(scan, receiver(nm, slots, dark));
const calibrated = (nm, slots, dark) => run(balance(nm, slots, dark), ['move', Math.floor((40 + topTick(nm)) / 2)], 'test');
function checkReceiver() {
  const dark = step(opened('B', [39, 40]), 'predict', true);
  eq(create('receiver', { dark: opened('B') }), null);
  eq(create('receiver', { wavelength: 415 }), null);
  eq(create('receiver', { slots: [0, 0] }), null);
  eq(create('receiver', { slots: [0, 1] }), null);
  for (const nm of colors) {
    const top = topTick(nm);
    for (const slots of slotPairs) {
      const r = receiver(nm, slots);
      eq(r.current, null);
      eq(r.ticks, 0);
      eq(r.channelList.length, 0);
      eq(r.pulses.filter(p => p.source === 'unknown').length, 5);
      eq(create('fit', { receiver: r }), null);
      eq(create('message', { receiver: r }), null);
      eq(run(r, 'test', ['draft', 12], ['predictViolet', 70]), r);
      same(r, receiver(nm, [0, 6]));
      for (let t = 0; t <= 80; t++) {
        const next = scan(r, t);
        const row = next.current;
        eq(row.signal, t < 40 ? 'noise' : t <= top ? 'clear' : 'dark');
        for (let i = 0; i < 8; i++) {
          const count = slots.includes(i) ? +(t <= top) : t >= 40 ? 0 : singles.includes(i) ? 1 : 5;
          eq(row.counts[i], count);
        }
        if (row.signal !== 'clear') {
          eq(next.channelList.length, 0);
          eq(P.rates(next, row), null);
          eq(next.pulses.filter(p => p.source === 'unknown').length, 5);
        } else same(next.channelList, slots);
        eq(step(next, 'scan'), next);
        stats.scans++;
      }
      const limits = [top + 1, top, 40, 39].reduce(scan, r);
      same(limits.span, { low: 40, high: top });
      same(limits.channelList, slots);
      eq(limits.step, 'balance');
      eq(limits.ticks, 40);
      eq(limits.drift, Math.floor((top - 40) / 2));
      const drift = limits.drift;
      eq(P.rates(limits, json(limits.scans[0])), null);
      const ledger = P.ledger(limits);
      same(ledger.rows.map(row => row.ticks), [39, 40, top, top + 1]);
      eq(P.nearestScan(limits, (40 + top) / 2), 40);
      eq(ledger.canReplay, false);
      for (let i = 0; i < 8; i++) same(ledger.bounds[i], slots.includes(i) ? [top, top + 1] : [39, 40]);
      let solutions = 0;
      for (let nominal = drift; nominal <= 80 - drift; nominal++) {
        const ready = step(limits, 'move', nominal);
        const band = ready.supply;
        for (const x of [band.low, nominal, band.high]) for (const delta of [-110, -1, 0, 8, 110]) {
          eq(P.shifted(band, x, x + delta), Math.max(drift, Math.min(80 - drift, nominal + delta)));
        }
        eq(P.shifted(band, NaN, 42), nominal);
        const result = step(ready, 'test');
        const expected = nominal - drift >= 40 && nominal + drift <= top;
        eq(result.stress.passed, expected);
        eq(result.finished, expected);
        eq(result.scans, limits.scans);
        eq(result.attempts, 1);
        eq(run(result, 'scan', 'test'), result);
        if (expected) {
          solutions++;
          eq(step(result, 'move', 0), result);
          eq(result.step, 'finished');
        } else {
          eq(create('fit', { receiver: result }), null);
          eq(create('message', { receiver: result }), null);
          if (nominal !== drift) eq(step(result, 'move', 0).stress, null);
        }
        stats.supplies++;
      }
      eq(solutions, (top - 40) % 2 + 1);
      const blue = [40, 39].reduce(scan, r);
      ok(blue.forecasting && blue.canForecast && !blue.canScan);
      same(blue.blueEvidence, [
        { ticks: 39, faint: 1, bright: 5, violet: 1 },
        { ticks: 40, faint: 0, bright: 0, violet: 1 }
      ]);
      eq(blue.projectedLower, 39 + Math.round(HC * (1 / nm - 1 / 460) * 100));
      const drafted = step(blue, 'draft', 999);
      eq(drafted.draftLower, 79);
      eq(drafted.ticks, 39);
      eq(drafted.scans, blue.scans);
      const moved = step(drafted, 'move', 80);
      eq(moved.forecasting, false);
      eq(step(moved, 'draft', 2), moved);
      const back = step(moved, 'showForecast', true);
      eq(back.draftLower, 79);
      eq(step(back, 'scan'), back);
      const more = [80, 45].reduce(scan, blue);
      eq(step(more, 'predictViolet', 44), more);
      eq(step(scan(more, 77), 'predictViolet', 77).estimate, null);
      for (const mark of selected(range(40, 79), [40, 44, 60, 78, 79])) {
        let s = step(blue, 'predictViolet', mark);
        eq(s.estimate, mark);
        eq(s.scans, blue.scans);
        eq(s.current, null);
        ok(s.ticks === mark || s.ticks === mark + 1);
        eq(step(s, 'predictViolet', 50), s);
        for (let i = 0; i < 4 && s.step === 'ceiling'; i++) {
          ok(s.canScan);
          s = step(s, 'scan');
          if (s.nextSetting !== null) s = step(s, 'move', s.nextSetting);
        }
        eq(s.step, 'balance');
        eq(s.forecastDifference, top - mark);
        if (mark === blue.projectedLower) ok(s.scans.length <= 5);
      }
    }
    for (const t of selected(range(0, 80), [0, 39, 40, top, 80])) for (const source of [dark, undefined]) {
      let s = step(receiver(nm, [2, 3], source), 'move', t);
      for (let i = 0; i < 20 && s.step !== 'balance'; i++) {
        eq(s.current, null);
        ok(s.canScan);
        s = step(s, 'scan');
        if (s.step === 'balance') break;
        ok(Number.isInteger(s.nextSetting));
        ok(!s.scans.some(row => row.ticks === s.nextSetting));
        if (s.step === 'ceiling') eq(s.nextSetting, s.firstDark === null ? 80 : Math.floor((s.lastClear + s.firstDark) / 2));
        s = step(s, 'move', s.nextSetting);
      }
      eq(s.step, 'balance');
      eq(s.nextSetting, null);
    }
    const chosen = calibrated(nm, [2, 5], dark);
    eq(chosen.finished, true);
    durable(chosen);
  }
}
function checkMessage() {
  const dark = step(opened('B', [39, 40]), 'predict', false);
  for (const nm of colors) for (const slots of slotPairs) {
    const r = calibrated(nm, slots, dark);
    const message = create('message', { receiver: r });
    eq(message.ink, P.patterns.heart);
    same(message.calibration.map(row => row.ticks), [39, r.stress.lower.ticks, r.stress.upper.ticks, topTick(nm) + 1]);
    eq(step(message, 'pinMessage'), message);
    const empty = step(message, 'replace', 'empty');
    for (const i of selected(range(0, 63), [0, 7, 13, 36, 56, 63])) for (const bright of [false, true]) {
      const s = run(empty, ['bright', bright], ['toggle', i]);
      eq(s.frame.lit, 64);
      eq(s.frame.electrons, bright ? 316 : 64);
      eq(s.frame.contrast, 'washed');
      for (const stop of ['low', 'high']) {
        const f = P.frame(s, stop);
        same(f.received, s.ink);
        eq(f.lit, 1);
        eq(f.electrons, 1);
      }
      eq(P.frame(s, 'dark').lit, 0);
      eq(P.frame(s, 'dark').electrons, 0);
      stats.images++;
    }
    eq(r.scans.length, 4);
  }
  const m = create('message', { receiver: calibrated(410, [2, 6], dark) });
  const empty = step(m, 'replace', 'empty');
  const draw = run(empty, ['begin', 0], ['drag', 63], ['drag', 0], 'end');
  eq(draw.undoCount, 2);
  for (let i = 0; i < 64; i++) {
    eq(draw.ink[i], i % 9 === 0);
    eq(P.cell(i % 8 * 30.75, Math.floor(i / 8) * 30.75, 246), i);
  }
  eq(P.cell(246, 0, 246), null);
  eq(P.cell(0, -1, 246), null);
  eq(P.cell(NaN, 0, 246), null);
  eq(P.cell(0, 0, 0), null);
  const erased = run(draw, ['begin', 63], ['drag', 0], 'end');
  same(erased.ink, P.patterns.empty);
  same(step(erased, 'restore').ink, draw.ink);
  same(run(erased, 'restore', 'restore', 'restore').ink, m.ink);
  eq(run(m, ['select', 63], ['move', 1, 1], ['move', -1, -1]).cursor, 54);
  const dense = range(0, 63).reduce((s, i) => step(s, 'toggle', i), empty);
  eq(dense.undoCount, 32);
  eq(step(dense, 'stop', 'low').canPin, false);
  const wave = run(m, ['replace', 'wave'], ['bright', true]);
  same(P.probe(wave, 0), { address: 'A1', violet: false, photons: 5, electrons: 5 });
  same(P.probe(wave, 9), { address: 'B2', violet: true, photons: 1, electrons: 1 });
  eq(P.probe(wave, 64), null);
  for (const stop of ['blue', 'low', 'high', 'dark']) {
    let s = run(wave, ['stop', stop], ['sweep', false]);
    let count = 0;
    for (let i = 0; i < 64; i++) {
      count += P.probe(s, i).electrons;
      eq(s.sweep.shown, i + 1);
      eq(s.sweep.cursor, i);
      eq(s.sweep.electrons, count);
      if (i === 25) {
        s = step(s, 'sweep', false);
        eq(s.sweep.running, false);
        eq(step(s, 'advance'), s);
        eq(step(s, 'pinMessage'), s);
        s = step(s, 'sweep', false);
      }
      s = step(s, 'advance');
    }
    eq(s.sweep.running, false);
    eq(s.sweep.cursor, null);
    eq(s.frame.electrons, count);
    for (let row = 1; row <= 8; row++) {
      s = step(s, 'sweep', true);
      eq(s.sweep.shown, row * 8);
    }
    eq(step(s, 'sweep', true).sweep.cursor, null);
  }
  let seeking = step(wave, 'sweep', false);
  for (let i = 63; i >= 0; i--) {
    seeking = step(seeking, 'inspect', i);
    eq(seeking.sweep.running, false);
    eq(seeking.sweep.electrons, wave.frame.counts.slice(0, i + 1).reduce((a, b) => a + b, 0));
    seeking = run(seeking, ['sweep', false], 'advance');
    eq(seeking.sweep.cursor, i === 63 ? 1 : i + 1);
  }
  const pinned = run(wave, ['stop', 'high'], 'pinMessage');
  ok(pinned.saved);
  eq(step(pinned, 'stop', 'dark').saved, false);
  eq(step(pinned, 'stop', 'low').saved, true);
  eq(pinned.note.frames.length, 4);
  eq(pinned.note.pixels.length, 8);
  const changed = run(pinned, ['toggle', 5], ['sweep', true]);
  ok(!changed.saved && !changed.canPin);
  eq(changed.note, pinned.note);
  durable(changed);
}

function checkFit() {
  const h = HC * 1000 / 299792.458;
  for (const nm of colors) {
    const initial = create('fit', { receiver: calibrated(nm) });
    eq(run(initial, ['test', 11], ['test', 25]), initial);
    for (const line of initial.lines) {
      eq(P.predictsHit(line, 17), P.predictsHit(line, 18));
      for (const w of [initial.blue, initial.violet]) {
        const v = P.voltage(line, w.f);
        ok(v > w.hit / 100 && v <= w.miss / 100);
      }
    }
    for (const order of [[17, 18], [18, 17]]) {
      const first = run(initial, ['move', order[0]], 'test');
      eq(first.current.hit, order[0] === 17);
      eq(first.remaining.length, 1);
      eq(first.green, null);
      eq(step(first, 'test'), first);
      const final = step(first, 'test', order[1]);
      eq(final.green.hit, 17);
      eq(final.green.miss, 18);
      eq(final.remaining.length, 0);
      eq(final.examples.length, 2);
      eq(step(final, 'test', 15), final);
      for (const line of final.examples) for (const w of [final.blue, final.violet, final.green]) {
        const v = P.voltage(line, w.f);
        ok(v > w.hit / 100 && v <= w.miss / 100);
      }
      durable(final);
    }
    // Every subset of the 13-stop green dial. A monotonic run ends as soon
    // as a hit and a miss are consecutive. Reuse immutable prefixes.
    function subset(s, tick) {
      if (tick > 24) {
        const b = s.after;
        ok(b.low < h && h < b.high);
        ok(b.low >= s.before.low && b.high <= s.before.high);
        ok(b.roundedLow <= b.low && b.roundedHigh >= b.high);
        if (s.green) {
          ok(b.high - b.low < s.before.high - s.before.low);
          eq(s.remaining.length, 0);
        }
        stats.fits++;
        return;
      }
      subset(s, tick + 1);
      const next = step(s, 'test', tick);
      if (s.green) eq(next, s);
      else eq(next.current.hit, tick <= 17);
      subset(next, tick + 1);
    }
    subset(initial, 12);
  }
}

function checkBlind() {
  for (const sample of metalNames) {
    const start = create('mystery', { sample });
    same(start, create('mystery', { sample: 'copper' }));
    eq(step(start, 'identify', sample), start);
    const plan = step(start, 'predict', 'escape');
    eq(plan.readings.length, 0);
    eq(step(plan, 'predict', 'escape').prediction, null);
    eq(step(plan, 'tune', 475).prediction, null);
    for (const nm of spectrum) {
      const tuned = step(start, 'tune', nm);
      const one = run(tuned, ['predict', 'stay'], 'measure');
      eq(one.current.emitted, nm <= HC / P.metals[sample]);
      eq(one.current.matches, !one.current.emitted);
      eq(one.revealed, null);
      eq(one.span, null);
      eq(one.energyBounds, null);
      eq(step(one, 'measure'), one);
      let s = one;
      for (let i = 1; i < 10 && !s.canIdentify; i++) {
        const prev = s.span || 461;
        s = step(s, 'suggest');
        eq(s.current, null);
        s = step(s, 'measure');
        if (s.span !== null) ok(s.span < prev);
      }
      ok(s.canIdentify && s.span <= 15);
      ok(s.longestYes <= HC / P.metals[sample] && s.shortestNo > HC / P.metals[sample]);
      ok(s.energyBounds.low < P.metals[sample] && s.energyBounds.high >= P.metals[sample]);
      eq(s.nextSetting, null);
      eq(step(s, 'measure'), s);
      eq(s.snapshots.length, s.readings.length);
      for (const candidate of metalNames) {
        const guess = step(s, 'identify', candidate);
        eq(guess.isSolved, candidate === sample);
        eq(guess.revealed, candidate === sample ? sample : null);
        if (candidate !== sample) ok(guess.conflict && s.readings.includes(guess.conflict));
      }
      const solved = step(s, 'identify', sample);
      eq(step(solved, 'tune', nm).current, s.readings[0]);
      eq(step(solved, 'another').readings.length, 0);
      if (nm === 470) durable(solved);
      stats.searches++;
    }
  }
  const test = [350, 670, 320, 300, 334].reduce((s, nm) => run(s, ['tune', nm], 'measure'),
    create('mystery', { sample: 'magnesium' }));
  same(test.snapshots.map(p => p.moved), [true, false, true, false, true]);
  same(test.energyBounds, { low: 3.54, high: 3.71 });
  same([test.longestYes, test.shortestNo], [335, 350]);
  const big = run(create('mystery', { sample: 'magnesium' }), ['tune', 240], 'measure', ['tune', 700], 'measure');
  eq(big.plan.bestLambda, 470);
  eq(big.plan.bestEnergy, 355);
  for (const nm of spectrum) {
    const p = P.energyPlan(big, nm);
    near(p.lambdaPosition, (nm - 240) / 460);
    near(p.energyPosition, (1 / 240 - 1 / nm) / (1 / 240 - 1 / 700));
    eq(p.canUse, nm !== 240 && nm !== 700);
  }
}

function checkTwins() {
  eq(P.pairs.length, 12);
  const orders = [[310, 275, 430], [310, 430, 275], [275, 310, 430], [275, 430, 310], [430, 275, 310], [430, 310, 275]];
  for (const sample of P.pairs) {
    const start = create('twins', { sample });
    same(start, create('twins', { sample: P.pairs[0] }));
    for (const nm of spectrum) {
      const count = metalNames.filter(m => nm <= HC / P.metals[m]).length, other = 4 - count;
      const forecast = step(start, 'tune', nm).forecast;
      same(forecast, [other * (other - 1), count * other, count * other, count * (count - 1)]);
    }
    for (const order of orders) {
      let s = run(start, ['tune', 700], 'fire');
      eq(s.possible.length, 12);
      eq(step(s, 'fire'), s);
      eq(step(s, 'identify', sample.a, sample.b), s);
      for (const n of order) {
        if (s.unique) break;
        const tuned = step(s, 'tune', n);
        s = step(tuned, 'fire');
        eq(tuned.forecast[s.current.outcome], s.possible.length);
        eq(P.response(sample, n), s.current.outcome);
      }
      ok(s.unique);
      eq(step(s, 'fire'), s);
      eq(step(s, 'identify', sample.a, sample.a).wrong.reason, 'same');
      const wrong = step(s, 'identify', sample.b, sample.a);
      eq(wrong.revealed, null);
      eq(wrong.wrong.reason, 'conflict');
      const right = run(wrong, ['choose', 'A', sample.a], ['choose', 'B', sample.b], 'identify');
      same(right.revealed, sample);
      const proof = s.proof.map(r => r.nm);
      const map = P.flashMap(right, proof);
      ok(map.irreducible && map.remaining.length === 1);
      eq(P.flashMap(right, []).remaining.length, 12);
      for (const n of proof) ok(P.flashMap(right, proof.filter(i => i !== n)).remaining.length > 1);
      const next = step(right, 'next');
      eq(next.shots.length, 0);
      if (order === orders[0]) durable(right);
      stats.pairs++;
    }
  }
}

function checkGuided() {
  for (const prediction of [false, true]) {
    const s = create('guided');
    eq(run(s, ['flux', 5], 'record', ['choose', 'sodium']), s);
    let state = step(s, 'predict', prediction);
    eq(step(state, 'predict', !prediction), state);
    for (const [trial, op, value] of [
      ['brightness', 'flux', 5], ['color', 'tune', 460], ['flux', 'flux', 5], ['material', 'tune', 260]
    ]) {
      eq(state.trial, trial);
      eq(state.canRecord, false);
      eq(step(state, 'record'), state);
      state = step(state, op, value);
      ok(state.canRecord);
      state = step(state, 'record');
    }
    eq(state.trial, 'conclusion');
    same(state.captures.map(b => b.yield), [0, 5, 5, 5]);
    const zinc = step(state, 'choose', 'zinc');
    ok(!zinc.beam.emits && !zinc.solved);
    eq(step(zinc, 'revisit', 0), zinc);
    const sodium = step(zinc, 'choose', 'sodium');
    ok(sodium.solved);
    near(sodium.beam.maximumEnergy, 0.7996, 0.0001);
    eq(sodium.selected, -1);
    eq(step(sodium, 'revisit', 0).beam.nm, 650);
    eq(step(sodium, 'revisit', 3).beam.metal, 'zinc');
    const back = step(sodium, 'back');
    eq(back.captures.length, 3);
    eq(back.trial, 'material');
    eq(back.answer, null);
    eq(back.beam, state.captures[3]);
    durable(sodium);
  }
}

function checkIndependentRoute() {
  // A learner calibrated the receiver first, made a picture and tested
  // green, and only later recorded a prediction in the dark-meter lesson.
  const bag = { dark: create('dark', { emitter: 'B' }), receiver: calibrated(420) };
  bag.message = run(create('message', { receiver: bag.receiver }), ['stop', 'high'], ['toggle', 27], 'pinMessage');
  bag.fit = run(create('fit', { receiver: bag.receiver }), ['test', 18], ['test', 17]);
  const resume = Object.fromEntries(Object.entries(bag).map(([k, s]) => [k, P.restore(json(P.save(s)))]));
  resume.dark = run(resume.dark, ['setVoltage', 0], 'pulse', ['diagnose', 'B'], ['inspect', 30],
    'swapPass', ['identifyChange', 'direction'], 'extendStudy', ['setVoltage', 40], 'pulse',
    ['setVoltage', 39], 'pulse', ['predict', true]);
  // Mimic the page's lazy initialization, never replace an existing record.
  if (!resume.receiver) resume.receiver = create('receiver', { dark: resume.dark });
  eq(resume.dark.prediction, true);
  eq(resume.receiver.prediction, null);
  same(resume.receiver, bag.receiver);
  same(resume.message.note, bag.message.note);
  same(resume.fit.green, bag.fit.green);
  for (const child of [resume.message, resume.fit]) {
    ok(P.matchesReceiver(child, resume.receiver));
    ok(P.matchesReceiver(child, step(resume.receiver, 'inspect', 1)));
    eq(P.matchesReceiver(child, calibrated(420, [0, 5])), false);
    eq(P.matchesReceiver(child, calibrated(430)), false);
    eq(P.matchesReceiver(child, balance(420)), false);
    eq(P.matchesReceiver(child, json(resume.receiver)), false);
    eq(P.matchesReceiver(child, calibrated(420, [2, 6], resume.dark)), false);
    eq(P.matchesReceiver(child, null), false);
    durable(child);
  }
  eq(P.matchesReceiver(resume.dark, resume.receiver), false);
  eq(P.matchesReceiver(null, resume.receiver), false);
  const prior = create('receiver', { dark: resume.dark });
  eq(prior.scans.length, 0);
  eq(prior.prediction, true);
  eq(prior.ticks, 39);
}

function checkIntegrity() {
  ok(Object.isFrozen(P) && Object.isFrozen(P.lamps.blue));
  const descriptor = Object.getOwnPropertyDescriptor(context.window, 'ThresholdPhysics');
  eq(descriptor.writable, false);
  eq(descriptor.configurable, false);
  eq(create('unknown'), null);
  eq(create('dark', { emitter: 'C' }), null);
  eq(create('dark', { seed: -1 }), null);
  eq(create('twins', { sample: { a: 'sodium', b: 'sodium' } }), null);
  eq(create('fit', { receiver: { mode: 'receiver', finished: true } }), null);
  const s = resolved(opened('B'));
  ok(Object.isFrozen(s.shots[0].setting) && Object.isFrozen(s.evidence));
  assert.throws(() => { s.shots[0].a = true; });
  eq(P.save(json(s)), null);
  eq(P.lampPlayback(json(s), 'blue', 50), null);
  eq(P.comparePulses(json(s), 0, 1), null);
  eq(P.tube(json(s), 'B'), null);
  eq(P.spacing(1e-9), '<0.000001%');
  eq(step(json(s), 'pulse'), null);
  eq(step(s, 'inspect', NaN), s);
  eq(step(s, 'setVoltage', Infinity), s);
  eq(step(s, 'constructor'), s);
  const data = json(P.save(s));
  for (const invalid of [
    null, [], '{broken', s, { ...data, v: 2 }, { ...data, seed: -1 }, { ...data, evidence: s.evidence },
    { ...data, events: [['pulse']] }, { ...data, events: [['diagnose', 'A']] },
    { ...data, events: [['setVoltage', 40], ['pulse'], ['pulse']] },
    { ...data, events: [['inspect', 20], ['identifyChange', 'direction']] }
  ]) eq(P.restore(invalid), null);
  const receiver = calibrated(420);
  const picture = create('message', { receiver });
  const mask = Array(64).fill(true);
  const edited = step(picture, 'replace', mask);
  mask[0] = false;
  eq(edited.ink[0], true);
  durable(edited);
  const bad = json(P.save(edited));
  bad.parent.events.pop();
  eq(P.restore(bad), null);
  eq(P.restore({ ...bad, parent: null }), null);
}
function checkCrossedLeads() {
  for (const emitter of ['A', 'B']) {
    const quiet = emitter === 'A' ? 'B' : 'A';
    for (const order of [[0, 80], [80, 0]]) {
      const first = create('dark', { emitter });
      const uncovered = opened(emitter, [39, 40]);
      for (const locked of [first, flash(first, 0), uncovered]) {
        eq(locked.quietMeter, null);
        for (const v of order) eq(step(locked, 'crossLeads', v), locked);
      }
      const start = resolved(uncovered);
      eq(start.quietMeter, quiet);
      for (const v of [-1, false, 1, 40, 79, 81, '0', null, undefined]) {
        eq(step(start, 'crossLeads', v), start);
      }
      let s = start;
      for (const v of order) {
        const count = s.leadTests.length;
        const direct = s.controlPair.find(r => r.setting.ticks === v);
        s = step(s, 'crossLeads', v);
        eq(s.leadTests.length, count + 1);
        const r = s.leadTests[count];
        eq(r.a, emitter === 'B' && v === 0);
        eq(r.b, emitter === 'A' && v === 0);
        eq(r.a, direct.b);
        eq(r.b, direct.a);
        eq(step(s, 'crossLeads', v), s);
        for (const key of ['shots', 'controlPair', 'dial', 'low', 'high', 'evidence', 'checkedBoth', 'stage']) {
          same(s[key], start[key]);
        }
        const record = json(P.save(s));
        same(P.restore(record), s);
        same(record.events.at(-1), ['crossLeads', v]);
        // Never accept a reading from an untrusted notebook.
        record.events.at(-1).push({a: true, b: true});
        eq(P.restore(record), null);
      }
      const after = run(s, ['checkMeters', 'bright'], ['checkMeters', 'ultraviolet'], 'extendStudy');
      ok(after.checkedBoth);
      same(after.leadTests, s.leadTests);
      same(P.restore(P.save(after)), after);
    }
  }
}

checkCrossedLeads();
checkPhysics();
checkDark();
checkLinkedClock();
checkReceiver();
checkMessage();
checkFit();
checkBlind();
checkTwins();
checkGuided();
checkIndependentRoute();
checkIntegrity();
console.log('ThresholdPhysics ' + (full ? 'sweep' : 'core') + (argv.includes('--minified') ? ' minified' : ''), JSON.stringify(stats));
