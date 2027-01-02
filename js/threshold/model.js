/* Threshold • single-photon bench, calibrated receiver and evidence notebooks.
 * No UI, storage or network. Positions are gap fractions, times are normalized
 * unless marked as durations, and voltage controls use 0.01 V integer ticks. */
(function (root) {
  'use strict';
  if (Object.prototype.hasOwnProperty.call(root, 'ThresholdPhysics')) return;

  const HC = 1239.841984; // eV nm
  const C = 299792.458;   // THz nm
  const metals = { sodium: 2.30, zinc: 4.30, magnesium: 3.68, copper: 4.70 };
  const lamps = {
    blue: { nm: 460, rate: 1 },
    bright: { nm: 460, rate: 5 },
    ultraviolet: { nm: 260, rate: 1 }
  };
  const channels = ['A', 'B'];
  const metalList = Object.keys(metals);
  const integer = Number.isSafeInteger;
  const finite = Number.isFinite;
  const between = (x, a, b) => finite(x) && x >= a && x <= b;
  const index = (i, n) => integer(i) && i >= 0 && i < n;
  const validMetal = m => metalList.includes(m);
  const validLamp = l => typeof l === 'string' && Object.prototype.hasOwnProperty.call(lamps, l);
  const isBoolean = v => typeof v === 'boolean';
  const clip = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const nmStep = n => 5 * Math.round(clip(n, 240, 700) / 5);
  const by = (rows, test) => rows.find(test) || null;
  const extreme = (items, op) => items.length ? op(...items) : null;
  const max = a => extreme(a, Math.max);
  const min = a => extreme(a, Math.min);
  const merge = (raw, patch) => Object.keys(patch).some(k => raw[k] !== patch[k]) ? { ...raw, ...patch } : null;

  function freeze(value) {
    if (value && (typeof value === 'object' || typeof value === 'function') && !Object.isFrozen(value)) {
      for (const child of Object.values(value)) freeze(child);
      Object.freeze(value);
    }
    return value;
  }

  function beam(nm, flux = 1, metal = 'sodium') {
    if (!finite(nm) || nm <= 0 || !finite(HC / nm) || !finite(flux) || flux < 0 || !validMetal(metal)) return null;
    const energy = HC / nm, workFunction = metals[metal], cutoff = HC / workFunction;
    const maximumEnergy = Math.max(0, energy - workFunction);
    const emits = energy >= workFunction && flux > 0;
    const band = nm < 380 ? 'ultraviolet' : nm < 450 ? 'violet' : nm < 495 ? 'blue' :
      nm < 570 ? 'green' : nm < 590 ? 'yellow' : nm < 620 ? 'orange' : 'red';
    return {
      nm, wavelength: nm, flux, metal, workFunction, cutoff, energy, maximumEnergy, emits,
      yield: emits ? flux : 0, band, shortfall: Math.max(0, workFunction - energy),
      absorbed: Math.min(workFunction, energy), nearEdge: Math.abs(energy - workFunction) < 0.22
    };
  }

  const lampBeam = (metal, lamp) => beam(lamps[lamp].nm, lamps[lamp].rate, metal);
  const blueEnergy = lampBeam('sodium', 'blue').maximumEnergy;
  const collects = (b, ticks) => b.emits && b.maximumEnergy > ticks / 100;
  function outcome(metal, lamp, ticks) {
    if (!validMetal(metal) || !validLamp(lamp) || !index(ticks, 81)) return null;
    const b = lampBeam(metal, lamp);
    return !b.emits ? 'bound' : collects(b, ticks) ? 'crossed' : 'returned';
  }

  // The field removes V*x eV. Equality at the collector is a turn, never
  // a collection. The rationalized crossing root remains finite at V=0.
  function flight(energy, barrier, progress = 0) {
    if (![energy, barrier, progress].every(finite) || energy < 0 || barrier < 0) return null;
    progress = clip(progress);
    const returns = energy > 0 && energy <= barrier;
    const reach = !energy ? 0 : returns ? energy / barrier : 1;
    const speed = Math.sqrt(energy);
    const end = !energy ? 0 : returns ? 2 * speed / barrier :
      1 / (speed + Math.sqrt(energy - barrier));
    const time = progress * end;
    const position = !energy ? 0 : returns ? reach * 4 * progress * (1 - progress) :
      progress === 1 ? 1 : clip(2 * speed * time - barrier * time * time);
    const kinetic = returns ? energy * (1 - 2 * progress) ** 2 :
      Math.max(0, energy - barrier * position);
    const velocityFraction = !energy ? 0 : returns ? 1 - 2 * progress : Math.sqrt(kinetic / energy);
    const direction = !energy ? 'bound' : !returns ? (progress === 1 ? 'arrived' : 'out') :
      progress < 0.5 ? 'out' : progress === 0.5 ? 'turn' : progress === 1 ? 'plate' : 'back';
    const collectorWindow = energy > 0 && Math.abs(energy - barrier) <= energy * 0.04 ?
      { reach, arrived: !returns, span: 0.04 } : null;
    return {
      energy, barrier, progress, end, reach, closestTime: energy > barrier ? 100 : 50, returns,
      position, kinetic, velocityFraction, direction, collected: direction === 'arrived', collectorWindow
    };
  }
  function at(f, progress) {
    return f ? flight(f.energy, f.barrier, progress) : null;
  }
  function otherPass(f, percent) {
    return f && f.energy > 0 && f.energy <= f.barrier && index(percent, 101) && percent !== 50 ?
      100 - percent : null;
  }
  function volts(ticks) {
    return integer(ticks) ? (ticks / 100).toFixed(2) + ' V' : null;
  }
  function positionText(fraction, fine = false) {
    if (!finite(fraction)) return null;
    if (!fine && fraction >= 0.99995 && fraction < 1) return '>99.99%';
    if (!fine && fraction > 0 && fraction < 0.00005) return '<0.01%';
    return (100 * fraction).toFixed(fine ? 4 : 2) + '%';
  }
  function energyText(eV) {
    if (!finite(eV) || eV < 0) return null;
    return eV > 0 && eV < 0.001 ? '<0.001 eV' : eV.toFixed(3) + ' eV';
  }
  function clockPlaces(times) {
    if (!Array.isArray(times) || !times.every(finite)) return null;
    const unique = Array.from(new Set(times));
    const near = unique.some(t => t !== 0.5 && Math.abs(t - 0.5) < 0.01);
    for (let places = near ? 3 : 2; places <= 5; places++) {
      const scale = 10 ** (places + 2);
      if (new Set(unique.map(t => Math.round(t * scale))).size === unique.length) return places;
    }
    return 6;
  }

  function spacing(fraction) {
    if (!finite(fraction)) return null;
    if (fraction <= 0) return '0%';
    if (fraction < 1e-8) return '<0.000001%';
    const places = clip(Math.ceil(-Math.log10(fraction)) - 1, 2, 6);
    return (100 * fraction).toFixed(places) + '%';
  }

  function sensor(f, position) {
    f = at(f, 0);
    if (!f) return null;
    position = finite(position) ? clip(position, 0.01, 1) : 1;
    const { energy, barrier, reach, returns, end } = f;
    const offset = Math.abs(position - reach);
    const nearTurn = returns && offset <= 0.001 + 1e-12;
    let kind = 'beyond', times = [], kinetic = null;
    if (returns && offset < 1e-12) {
      kind = 'tangent';
      times = [0.5];
      kinetic = 0;
    } else if (energy > 0 && position <= reach) {
      kinetic = Math.max(0, energy - barrier * position);
      const first = Math.min(1, position / (Math.sqrt(energy) + Math.sqrt(kinetic)) / end);
      kind = returns ? 'pair' : 'passage';
      times = returns ? [first, 1 - first] : [first];
    }
    // Preserve exact turn coordinates. Only the next detent snaps.
    const raw = position * 1000, nearest = Math.round(raw);
    const x = Math.abs(raw - nearest) < 1e-9 ? nearest : raw;
    const previous = Math.max(0.01, (Math.ceil(x) - 1) / 1000);
    const next = Math.min(1, (Math.floor(x) + 1) / 1000);
    const interval = kind === 'pair' ? times[1] - times[0] : null;
    return {
      position, kind, times, kinetic, reach, returns, nearTurn, previous, next,
      positionText: positionText(position, nearTurn || Math.abs(raw - nearest) > 1e-9),
      turnText: positionText(reach, nearTurn),
      offsetText: offset < 1e-6 && kind !== 'tangent' ? '<0.0001%' : positionText(offset, nearTurn),
      places: clockPlaces(times), interval, intervalText: interval === null ? null : spacing(interval)
    };
  }
  function trace(f, position, time) {
    if (!between(position, 0.01, 1)) return null;
    const probe = sensor(f, position);
    if (!probe || !probe.times.length) return null;
    if (time == null) time = probe.times[0];
    if (!between(time, 0, 1) || Math.abs(at(f, time).position - position) >= 1e-12) return null;
    return { position, time };
  }
  function brake(low, high, value, fraction) {
    if (!index(low, 81) || !index(high, 81) || low >= high || !integer(value)) return null;
    return {
      remaining: high - low - 1,
      fraction: (clip(value, low, high) - low) / (high - low),
      tick: finite(fraction) ? low + Math.round(clip(fraction) * (high - low)) : low,
      previous: value < low ? value : clip(value - 1, low, high),
      next: value > high ? value : clip(value + 1, low, high)
    };
  }

  // Only observations enter a sealed notebook. No plate ID, prediction or
  // calculated trajectory substitutes for a pulse.
  const setting = (lamp = 'blue', ticks = 80) => ({ lamp, ticks, volts: ticks / 100, ...lamps[lamp] });
  const sameSetting = (x, y) => x.lamp === y.lamp && x.ticks === y.ticks;
  const metalAt = (source, channel) => source === channel ? 'sodium' : 'magnesium';
  const hit = (row, c) => c === 'A' ? row.a : row.b;
  const interior = t => integer(t) && t >= 1 && t <= 99 && t !== 50;
  const recorded = (s, lamp, ticks) => by(s.shots, r => r.setting.lamp === lamp && r.setting.ticks === ticks);
  const lampControl = (s, lamp) => s && s.mode === 'dark' && validLamp(lamp) ? recorded(s, lamp, 80) : null;
  function observe(dial, emitter) {
    const detects = c => outcome(metalAt(emitter, c), dial.lamp, dial.ticks) === 'crossed';
    return { setting: dial, a: detects('A'), b: detects('B') };
  }
  // A learner can place a hypothetical stopping point behind each
  // sleeve before making a second observation. Nothing here consults the
  // hidden metal. In the original 0.80 V uniform field a turn at x% means
  // Kmax = 0.80 * x / 100 eV. A 0 mark means no motion from the plate.
  // At the collector equality is still a silent meter. Compare integers.
  function turnMap(s, a, b, ticks) {
    if (s.mode !== 'dark' || !index(a, 101) || !index(b, 101) || !index(ticks, 81)) return null;
    return channels.map((name, i) => {
      const mark = i ? b : a;
      const predicts = t => 4 * mark > 5 * t;
      let above = null, through = 80, conflict = null, seen = null;
      for (let j = 0; j < s.shots.length; j++) {
        const shot = s.shots[j];
        // Changing brightness is a separate investigation.
        if (shot.setting.lamp !== 'blue') continue;
        const t = shot.setting.ticks, signal = hit(shot, name);
        if (t === ticks) seen = signal;
        if (signal) above = Math.max(above ?? 0, t);
        else through = Math.min(through, t);
        if (signal !== predicts(t) && conflict === null) conflict = j;
      }
      // A signal gives a strict lower bound. A silent reading gives an
      // inclusive upper bound. Null and zero represent different evidence.
      const lower = above === null ? null : above * 1.25;
      const upper = through * 1.25;
      return { name, mark, lower, upper, conflict, seen, signal: predicts(ticks) };
    });
  }
  // Read only the journal for this channel. A mark on the full gap is
  // still measured against that gap after zooming in on the evidence.
  function positionRuler(s, name) {
    if (s.mode !== 'dark' || !channels.includes(name)) return null;
    const {lower,upper} = turnMap(s,0,0,0)[channels.indexOf(name)];
    const left = lower ?? 0, extent = upper-left;
    const span = extent <= 8 ? 10 : extent <= 18 ? 20 : 100;
    const start = clip(Math.floor((left+upper)*.5)-span/2,0,100-span);
    const readings = [];
    for (const [i,shot] of s.shots.entries()) {
      if (shot.setting.lamp !== 'blue') continue;
      const signal = hit(shot,name), ticks = shot.setting.ticks;
      const bound = ticks*1.25;
      if (bound === (signal ? lower : upper) && !readings.some(r=>r.signal===signal))
        readings.push({number:i+1,signal,bound,ticks});
    }
    readings.sort((a,b)=>Number(b.signal)-Number(a.signal));
    return {lower,upper,start,span,readings};
  }
  // Count positions on the learner's one-percent ruler, not electrons or
  // probabilities. Only previous measurements made with the same lamp count.
  function planVoltage(s, a, b, ticks, held = null) {
    if (s.mode !== 'dark' || !index(ticks,81) || (held !== null && !index(held,81)) ||
        [a,b].some(mark => mark !== null && !index(mark,101))) return null;
    const map = turnMap(s, a ?? 0, b ?? 0, ticks);
    const spans = map.map(({lower,upper},i) => {
      const lo = lower === null ? 0 : Math.floor(lower)+1, hi = Math.floor(upper);
      const mark = i ? b : a;
      return { lo, hi, pin:mark !== null && mark >= lo && mark <= hi ? mark : null };
    });
    if (spans.some(c=>c.lo>c.hi)) return null;

    function split(t) {
      let cost=1, tests=0, gap=401;
      const cut = Math.floor(5*t/4);
      const rows = spans.map(({lo,hi,pin})=>{
        const count = hi-lo+1;
        const off = Math.max(0,Math.min(count,cut-lo+1)), on=count-off;
        // In each outcome bin of size n, n² ordered pairs of drawings
        // give indistinguishable readings. The joint cost factors by tube.
        cost *= off*off + on*on;
        if (on && off && pin!==null) {
          tests++;
          gap = Math.min(gap,Math.abs(5*t-4*pin));
        }
        return {lo,hi,on,off};
      });
      return {t,cost,tests,gap,rows,useful:rows.some(row=>row.on>0 && row.off>0)};
    }
    const choice = split(ticks);
    let best=null;
    for (let t=0;t<=80;t++) {
      const r = split(t);
      // An already measured voltage cannot separate surviving marks.
      if (!r.useful) continue;
      if (!best || r.cost < best.cost || (r.cost === best.cost &&
          (r.tests > best.tests || (r.tests === best.tests && r.gap < best.gap)))) best=r;
    }
    return {
      rows:choice.rows, measured:map[0].seen!==null, useful:choice.useful,
      resolved:best===null, optimal:best!==null && choice.cost===best.cost,
      // A direction is only for the optional hint. Nothing sets the dial.
      direction:best && choice.cost!==best.cost ? Math.sign(best.t-ticks) : 0,
      compared:held===null ? null : Math.sign(split(held).cost-choice.cost)
    };
  }

  function initialDark(emitter) {
    const dial = setting();
    return {
      mode: 'dark', dial, shots: [observe(dial, emitter)], replayCount: 0, corrected: false, source: null,
      prediction: null, scrub: null, passAnchor: null, comparing: null, evidence: null, reconsider: false,
      exploring: false, traceStart: null, arrivalNote: null, leadTests: [], visitedSensor: false, sensorNote: null,
      pinned: null, recordedPair: null, sketch: null
    };
  }
  function comparePulses(s, i, j) {
    if (!s || s.mode !== 'dark' || i === j || !index(i, s.shots.length) || !index(j, s.shots.length)) return null;
    const reference = s.shots[i], test = s.shots[j];
    const x = reference.setting, y = test.setting;
    const changes = [];
    if (x.nm !== y.nm) changes.push('wavelength');
    if (x.rate !== y.rate) changes.push('rate');
    if (x.ticks !== y.ticks) changes.push('voltage');
    const gains = channels.filter(c => !hit(reference, c) && hit(test, c));
    const losses = channels.filter(c => hit(reference, c) && !hit(test, c));
    return { reference, test, changes, controlled: changes.length === 1, gains, losses };
  }

  function tubeSample(source, channel, dial, reading, preview, progress) {
    const metal = source ? metalAt(source, channel) : null;
    const measured = reading ? hit(reading, channel) : null;
    const ready = measured !== null || preview;
    const result = ready && metal ? outcome(metal, dial.lamp, dial.ticks) : null;
    const active = result ? result === 'crossed' : measured === true;
    const b = result ? lampBeam(metal, dial.lamp) : null;
    const f = b && b.emits ? flight(b.maximumEnergy, dial.volts, progress) : null;
    const indicator = !ready ? 'idle' : f && f.progress < 1 ? 'travel' : active ? 'lit' : 'dark';
    return { channel, setting: dial, metal, measured, preview, outcome: result, active, ready, beam: b, flight: f, indicator };
  }
  function tube(s, channel, progress) {
    if (!s || s.mode !== 'dark' || !channels.includes(channel)) return null;
    if (progress == null) progress = s.scrub === null ? 1 : s.scrub / 100;
    if (!finite(progress)) return null;
    const preview = s.opened && !s.current && (s.scrub !== null || s.stage === 'complete');
    return tubeSample(s.source, channel, s.dial, s.current, preview, progress);
  }

  // Use one physical clock for a lamp on two plates, not two local
  // percentages. A bound electron has no position, energy or arrival.
  function lampPlayback(s, lamp, percent) {
    const row = lampControl(s, lamp);
    if (!row || !s.opened || !integer(percent)) return null;
    const tubes = channels.map(c => tubeSample(s.source, c, row.setting, row, false, 0));
    const duration = Math.max(...tubes.map(t => t.flight ? t.flight.end : 0));
    if (!duration) return null;
    percent = clip(percent, 0, 100);
    const time = duration * (percent / 100);
    function sample(t) {
      const f = t.flight ? at(t.flight, time / t.flight.end) : null;
      const arrived = !!f && t.active && time >= f.end;
      return {
        progress: f ? f.progress : 0, position: f ? f.position : null, kinetic: f ? f.kinetic : null,
        arrived, flight: f, indicator: f && time < f.end ? 'travel' : arrived ? 'lit' : 'dark', metal: t.metal
      };
    }
    return { percent, duration, time, a: sample(tubes[0]), b: sample(tubes[1]) };
  }
  function singleArrival(s, percent) {
    if (!s || !s.evidence || !s.checkedBoth || !index(percent, 101)) return null;
    const frame = lampPlayback(s, 'ultraviolet', percent);
    if (!frame || frame.a.arrived === frame.b.arrived) return null;
    const first = frame.a.arrived ? 'A' : 'B';
    const other = first === 'A' ? 'B' : 'A';
    return { percent, first, other, distance: frame[other.toLowerCase()].position };
  }

  // Two measured brake settings. A pinned probe may keep a previously
  // recorded row even after a different reading narrowed the interval.
  function pair(s, hold) {
    if (!s || s.mode !== 'dark' || !s.opened || (hold != null && !index(hold, 81))) return null;
    const low = hold != null && hold <= s.low ? hold : s.low;
    const high = hold != null && hold >= s.high ? hold : s.high;
    if (hold != null && hold !== low && hold !== high) return null;
    const a = recorded(s, 'blue', low), b = recorded(s, 'blue', high);
    if (!a || !b || a.a === a.b || b.a || b.b || low / 100 >= blueEnergy || high / 100 < blueEnergy) return null;
    const passing = flight(blueEnergy, low / 100), returning = flight(blueEnergy, high / 100);
    const turn = returning.reach, remaining = 1 - turn;
    const window = [0.04, 0.10, 0.20, 0.40, 0.80, 1].find(span => remaining <= 0.76 * span) || 1;
    return { low, high, passing, returning, turn, arrival: passing.end / returning.end, remaining, window };
  }
  function compare(p, time) {
    if (!p || !finite(p.arrival) || !(p.arrival > 0) || !finite(time)) return null;
    time = clip(time);
    const first = at(p.passing, Math.min(1, time / p.arrival)), second = at(p.returning, time);
    if (!first || !second) return null;
    const collected = time >= p.arrival, turning = Math.abs(time - 0.5) < 1e-8;
    const direction = time === 0 ? 'released' : time >= 1 ? 'plate' : turning ? 'turn' : time < 0.5 ? 'out' : 'back';
    return {
      time, first, second, firstPosition: first.position, secondPosition: second.position,
      firstKinetic: first.kinetic, secondKinetic: second.kinetic, collected, turning, direction
    };
  }
  function gate(p, position) {
    if (!p || !between(position, 0.01, 1) || !finite(p.arrival)) return null;
    const a = sensor(p.passing, position), b = sensor(p.returning, position);
    if (!a || !b || !a.times.length) return null;
    const rows = [
      { ticks: p.low, reading: a, duration: p.arrival, collected: true, times: a.times.map(t => t * p.arrival) },
      { ticks: p.high, reading: b, duration: 1, collected: false, times: b.times }
    ];
    const places = clockPlaces(rows[0].times.concat(rows[1].times));
    const delta = b.times.length ? b.times[0] - rows[0].times[0] : null;
    return { pair: p, position, sensor: b, rows, delta, places, deltaText: delta === null ? null : spacing(delta) };
  }

  // A matched pair is about a single electron, on one measured pulse.
  // Verify full-precision positions and energies, not their string labels.
  function passes(source, first, second) {
    if (!interior(first) || second !== 100 - first) return null;
    const out = Math.min(first, second), back = 100 - out;
    const a = flight(blueEnergy, 0.8, out / 100), b = flight(blueEnergy, 0.8, back / 100);
    if (!(a.position > 0 && a.position < a.reach && a.kinetic > 0) ||
        Math.abs(a.position - b.position) >= 1e-12 || Math.abs(a.kinetic - b.kinetic) >= 1e-12) return null;
    return { source, out, back, position: a.position, kinetic: a.kinetic };
  }
  const opening = s => s.dial.lamp === 'blue' && s.dial.ticks === 80 && !!s.current;
  const findingPass = s => s.opened && !s.exploring && s.prediction === null && !s.evidence && opening(s);
  const hasTime = (p, t) => !!p && (p.out === t || p.back === t);

  function turnStep(s) {
    if (!s.opened || s.exploring || s.prediction !== null) return null;
    if (s.evidence) return 'found';
    if (!opening(s)) return 'restore';
    if (s.comparing) return 'decide';
    return s.scrub === null ? 'catchGlow' : 'otherPass';
  }
  function passOverlay(s) {
    if (!interior(s.scrub) || !s.opened || s.exploring || s.prediction !== null || !opening(s)) return null;
    const p = s.evidence ? passes(s.source, s.scrub, 100 - s.scrub) :
      !s.isSeekingPass && hasTime(s.comparing, s.scrub) ? s.comparing : null;
    return p ? { pair: p, selected: s.scrub, companion: 100 - s.scrub } : null;
  }

  function measurement(s) {
    if (s.stage !== 'measure') return null;
    const record = s.canMeasure && s.useful;
    const oneBelow = s.nearTurn && (!record || s.dial.ticks === s.high - 1);
    const ticks = record ? s.dial.ticks : oneBelow ? s.high - 1 : Math.floor((s.low + s.high) / 2);
    const reason = s.canMeasure && !s.useful ? 'outside' : oneBelow ? 'oneBelow' :
      record ? 'record' : s.inviteSensor ? 'sensor' : 'narrow';
    return { ticks, record, oneBelow, reason };
  }
  function darkView(raw) {
    const { traceStart, ...s } = raw;
    s.opened = !!s.source;
    s.canSketch = !s.opened && s.shots.length === 1;
    s.isSeekingPass = traceStart !== null;
    s.current = by(s.shots, r => sameSetting(r.setting, s.dial));
    s.comparison = recorded(s, 'blue', 0);
    s.controlPair = s.comparison ? [s.shots[0], s.comparison] : [];
    s.quietMeter = s.evidence && s.comparison && s.comparison.a !== s.comparison.b
      ? (s.comparison.a ? 'B' : 'A') : null;
    let low = 0, high = 80;
    for (const r of s.shots) {
      if (r.setting.lamp !== 'blue') continue;
      if (r.a || r.b) low = Math.max(low, r.setting.ticks);
      else high = Math.min(high, r.setting.ticks);
    }
    s.low = low;
    s.high = high;
    s.stage = !s.opened ? (s.comparison ? 'explain' : 'investigate') : high - low === 1 ? 'complete' : 'measure';
    s.canMeasure = !s.current && (s.stage === 'investigate' || s.stage === 'measure');
    s.useful = s.dial.ticks > low && s.dial.ticks < high;
    s.nearTurn = s.stage === 'measure' && Math.ceil(100 * blueEnergy) === high;
    s.needsBrightControl = s.dial.lamp === 'bright' && s.dial.ticks > 0 && !recorded(s, 'bright', 0);
    s.a = tube(s, 'A');
    s.b = tube(s, 'B');
    s.canProbe = s.opened && !!s.current && !!(s.source === 'A' ? s.a : s.b).flight;
    s.inviteSensor = s.canProbe && s.stage === 'measure' && !s.visitedSensor && !s.sensorNote &&
      s.dial.ticks === 80 && low === 0 && high === 80;
    s.measurement = measurement(s);
    s.canHoldPassHere = findingPass(s) && !s.isSeekingPass && !s.comparing && interior(s.scrub) && s.scrub !== s.passAnchor;
    s.turnStep = turnStep(s);
    s.passOverlay = passOverlay(s);
    const uv = lampControl(s, 'ultraviolet');
    s.checkedBoth = s.opened && !!uv && uv.a && uv.b;
    s.initialSensorPosition = s.sensorNote ? s.sensorNote.position : 1;
    s.pair = pair(s);
    s.sensorPair = s.canProbe ? pair(s, s.dial.ticks) : null;
    return s;
  }

  const clearTrace = { traceStart: null, scrub: null, passAnchor: null, comparing: null, reconsider: false };
  function cancelTrace(raw) {
    return raw.traceStart ? { ...raw, ...raw.traceStart, traceStart: null } : raw;
  }
  function setVoltage(raw, ticks) {
    const n = clip(ticks, 0, 80);
    if (n === raw.dial.ticks) return raw;
    return {
      ...cancelTrace(raw), dial: setting(raw.dial.lamp, n),
      passAnchor: null, comparing: null, reconsider: false
    };
  }
  function previewTrace(raw, percent) {
    const { scrub, comparing, reconsider } = raw;
    const traceStart = raw.traceStart || { scrub, comparing, reconsider };
    return merge(raw, { traceStart, scrub: clip(percent, 0, 100), comparing: null, reconsider: false });
  }
  function inspect(raw, s, percent) {
    if (!s.opened) return null;
    if (percent === null) return merge(raw, clearTrace);
    if (!integer(percent)) return null;
    if (raw.traceStart) return previewTrace(raw, percent);
    const scrub = clip(percent, 0, 100);
    let passAnchor = raw.passAnchor, comparing = raw.comparing;
    if (!findingPass(s)) {
      passAnchor = null;
      comparing = null;
    } else if (!hasTime(comparing, scrub)) {
      comparing = null;
      if (interior(scrub)) {
        if (passAnchor === null) passAnchor = scrub;
        else comparing = passes(s.source, passAnchor, scrub);
      }
    }
    return merge(raw, { scrub, comparing, passAnchor, reconsider: scrub === raw.scrub && raw.reconsider });
  }
  function jump(raw, s, lesson) {
    if (!s.opened || s.isSeekingPass || s.scrub === null) return null;
    if (lesson && s.turnStep && opening(s) && !interior(s.scrub)) {
      return inspect(raw, s, s.passAnchor || (s.evidence ? s.evidence.out : 25));
    }
    if (outcome('sodium', s.dial.lamp, s.dial.ticks) !== 'returned') return null;
    const next = s.scrub === 50 ? 25 : 100 - s.scrub;
    const anchor = findingPass(s) && !s.comparing && interior(s.scrub) ? s.scrub : s.passAnchor;
    const moved = inspect({ ...raw, passAnchor: anchor }, s, next);
    if (moved && !interior(s.scrub)) moved.comparing = null;
    return moved;
  }
  function darkAction(raw, s, emitter, name, v, w) {
    switch (name) {
      case 'sketchTurns':
        if (!s.canSketch || !index(v, 101) || !index(w, 101) ||
            (s.sketch && v === s.sketch[0] && w === s.sketch[1])) return null;
        return { ...raw, sketch: [v, w] };
      case 'setLamp':
        return s.stage === 'investigate' && validLamp(v) && v !== s.dial.lamp ?
          { ...raw, dial: setting(v, s.dial.ticks) } : null;
      case 'setVoltage':
        return integer(v) && s.stage !== 'explain' ? setVoltage(raw, v) : null;
      case 'slideBrake':
        if (!integer(v)) return null;
        if (s.stage === 'investigate') return setVoltage(raw, v);
        if (s.stage !== 'explain' || (v > 37 && v < 43)) return null;
        v = v < 40 ? 0 : 80;
        return v === s.dial.ticks ? null : darkAction(raw, s, emitter, 'replay', v);
      case 'replay': {
        const row = s.stage === 'explain' && by(s.controlPair, r => r.setting.ticks === v);
        return row ? { ...raw, dial: row.setting, replayCount: s.replayCount + 1 } : null;
      }
      case 'pulse':
        return s.canMeasure ? { ...raw, shots: [...s.shots, observe(s.dial, emitter)] } : null;
      case 'diagnose':
        if (s.stage !== 'explain' || !channels.includes(v)) return null;
        if (!hit(s.comparison, v)) return merge(raw, { corrected: true });
        return { ...raw, source: v, corrected: false, dial: setting() };
      case 'inspect': return inspect(raw, s, v);
      case 'previewTrace': return s.opened && integer(v) ? previewTrace(raw, v) : null;
      case 'finishTrace': {
        if (!raw.traceStart || (v != null && !integer(v))) return null;
        const start = cancelTrace(raw);
        return inspect(start, s, v == null ? s.scrub : v) || start;
      }
      case 'cancelTrace': return cancelTrace(raw);
      case 'holdPassHere': return s.canHoldPassHere ? { ...raw, passAnchor: s.scrub, reconsider: false } : null;
      case 'swapPass': return jump(raw, s, false);
      case 'replayJump': return jump(raw, s, true);
      case 'selectPass': {
        if (s.isSeekingPass || !['decide', 'found'].includes(s.turnStep)) return null;
        if (!hasTime(s.evidence, v) && !hasTime(s.passOverlay && s.passOverlay.pair, v)) return null;
        const start = setVoltage(raw, 80);
        return inspect(start, s, v) || start;
      }
      case 'identifyChange':
        if (s.isSeekingPass || s.turnStep !== 'decide' || !s.comparing) return null;
        if (v === 'kineticEnergy') return merge(raw, { reconsider: true });
        return v === 'direction' ? { ...raw, evidence: s.comparing, passAnchor: null, reconsider: false } : null;
      case 'extendStudy':
        return !s.isSeekingPass && s.turnStep === 'found' ? { ...raw, ...clearTrace, exploring: true } : null;
      case 'prepareMeasurement':
        if (!integer(v) || s.stage !== 'measure') return null;
        return merge(raw, { ...setVoltage(raw, v), ...clearTrace });
      case 'midpoint':
        return s.stage === 'measure' ? setVoltage(raw, Math.floor((s.low + s.high) / 2)) : null;
      case 'predict':
        return s.stage === 'complete' && s.prediction === null && isBoolean(v) ? { ...raw, prediction: v } : null;
      case 'checkMeters':
        if (!s.evidence || !validLamp(v) || lampControl(s, v)) return null;
        return { ...raw, shots: [...s.shots, observe(setting(v, 80), emitter)] };
      case 'crossLeads': {
        // Only route the buffered current signals. The plates are still
        // held at the chosen bias. Keep detector tests out of the shot log.
        if (!s.quietMeter || (v !== 0 && v !== 80) || s.leadTests.some(r => r.ticks === v)) return null;
        const original = recorded(s, 'blue', v);
        if (!original) return null;
        const collectors = observe(setting('blue', v), emitter);
        const row = { ticks: v, a: collectors.b, b: collectors.a };
        return { ...raw, leadTests: [...s.leadTests, row] };
      }
      case 'pinArrival': {
        const arrivalNote = singleArrival(s, v);
        return arrivalNote ? { ...raw, arrivalNote } : null;
      }
      case 'pinPulses': {
        const recordedPair = comparePulses(s, v, w);
        return recordedPair && recordedPair.controlled ? { ...raw, recordedPair } : null;
      }
      case 'pinFlights': {
        // A probe may be showing an older measured pulse. Pin the same
        // two rows that were actually on the shared clock.
        const shown = w === undefined ? s.pair : index(w, 81) ? pair(s, w) : null;
        const reading = compare(shown, v);
        return reading ? { ...raw, pinned: { pair: shown, time: reading.time, reading } } : null;
      }
      case 'visitSensor': return s.canProbe ? merge(raw, { visitedSensor: true }) : null;
      case 'pinSensor': {
        const sensorNote = gate(s.sensorPair, v);
        return sensorNote ? { ...raw, sensorNote } : null;
      }
      default: return null;
    }
  }

  // Eight equal-duration pulses. Two of the single-photon slots are violet.
  // Only scan and test may consult their hidden locations.
  const incoming = [1, 5, 1, 1, 5, 1, 1, 5];
  const wavelengths = [410, 420, 430];
  const slotPairs = [];
  incoming.forEach((n, i) => {
    if (n === 1) for (let j = i + 1; j < incoming.length; j++) {
      if (incoming[j] === 1) slotPairs.push([i, j]);
    }
  });
  function initialReceiver(wavelength, dark) {
    return {
      mode: 'receiver', wavelength, blueLow: dark ? dark.low : null, blueHigh: dark ? dark.high : null,
      prediction: dark ? dark.prediction : null, ticks: dark ? dark.low : 0, scans: [],
      selectedPulse: null, estimate: null, draftShift: null, forecastMode: null, stress: null, attempts: 0
    };
  }
  function samplePulse(wavelength, slots, ticks) {
    const counts = incoming.map((rate, i) => collects(beam(slots.includes(i) ? wavelength : 460, rate), ticks) ? rate : 0);
    return { ticks, counts, signal: counts.includes(5) ? 'noise' : counts.includes(1) ? 'clear' : 'dark' };
  }
  function pulseColumns(s) {
    const resolved = by(s.scans, row => row.signal === 'clear');
    const history = s.stress ? [...s.scans, s.stress.lower, s.stress.upper] : s.scans;
    return incoming.map((photons, id) => ({
      id, photons, source: photons === 5 ? 'blue' : !resolved ? 'unknown' : resolved.counts[id] === 1 ? 'violet' : 'blue',
      detectedThrough: max(history.filter(row => row.counts[id] > 0).map(row => row.ticks)),
      silentFrom: min(history.filter(row => row.counts[id] === 0).map(row => row.ticks))
    }));
  }
  function rates(s, scan) {
    if (!s || s.mode !== 'receiver' || !scan ||
        !(s.scans.includes(scan) || (s.stress && (scan === s.stress.lower || scan === s.stress.upper)))) return null;
    const faint = by(s.pulses, p => p.source === 'blue' && p.photons === 1);
    const bright = by(s.pulses, p => p.source === 'blue' && p.photons === 5);
    const violet = by(s.pulses, p => p.source === 'violet');
    if (!faint || !bright || !violet) return null;
    return { ticks: scan.ticks, faint: scan.counts[faint.id], bright: scan.counts[bright.id], violet: scan.counts[violet.id] };
  }
  function conflict(s, lower) {
    if (lower === null) return null;
    if (s.lastClear !== null && lower < s.lastClear) return 'higher';
    if (s.firstDark !== null && lower >= s.firstDark) return 'lower';
    return null;
  }
  function trial(s, lower) {
    if (!s || s.step !== 'ceiling' || s.estimate !== null || !index(lower, 80) || conflict(s, lower)) return null;
    const next = lower === s.lastClear ? lower + 1 : lower;
    return next < (s.firstDark === null ? 81 : s.firstDark) ? next : null;
  }
  function nextSetting(s, low = s.blueLow, high = s.blueHigh) {
    if (!s.current) return null;
    if (s.step === 'separate') {
      if (index(low, 81) && index(high, 81) && high > low) {
        for (const tick of [low, high]) if (!s.scans.some(row => row.ticks === tick)) return tick;
      }
      // A standalone bench has no previous voltage notebook. Seek the
      // transition using only this run, never a hard-coded blue threshold.
      if (s.lastNoise === null) return 0;
      const top = s.firstClear !== null ? s.firstClear : s.firstDark !== null ? s.firstDark : 80;
      return Math.floor((s.lastNoise + top) / 2);
    }
    if (s.step !== 'ceiling') return null;
    if (s.estimate === null) return s.midpoint === null ? 80 : s.midpoint;
    const upper = s.firstDark === null ? 80 : s.firstDark - 1;
    return clip(s.projectedLower, s.lastClear + 1, upper);
  }
  function shifted(supply, start, now) {
    if (!supply || !integer(supply.center) || !integer(supply.drift)) return null;
    if (!finite(start) || !finite(now)) return supply.center;
    const held = start >= supply.low - 0.5 && start <= supply.high + 0.5;
    return Math.round(clip(held ? supply.center + (now - start) : now, supply.drift, 80 - supply.drift));
  }
  function ledger(s) {
    if (!s || s.mode !== 'receiver') return null;
    const rows = s.scans.slice().sort((a, b) => a.ticks - b.ticks);
    const active = s.current || s.scans[s.scans.length - 1];
    const bounds = incoming.map((_, i) => [
      max(rows.filter(row => row.counts[i] > 0).map(row => row.ticks)),
      min(rows.filter(row => row.counts[i] === 0).map(row => row.ticks))
    ].filter(t => t !== null));
    return { rows, columns: s.pulses, active: active ? active.ticks : null, canReplay: s.drift === null, bounds };
  }
  function nearestScan(s, tick) {
    if (!s || s.mode !== 'receiver' || !finite(tick)) return null;
    let nearest = null;
    for (const row of s.scans) {
      const d = Math.abs(row.ticks - tick), best = Math.abs(nearest - tick);
      if (nearest === null || d < best || (d === best && row.ticks < nearest)) nearest = row.ticks;
    }
    return nearest;
  }

  function receiverView(raw) {
    const { forecastMode, ...s } = raw;
    const ticksFor = signal => s.scans.filter(r => r.signal === signal).map(r => r.ticks);
    s.current = by(s.scans, row => row.ticks === s.ticks);
    s.lastNoise = max(ticksFor('noise'));
    s.firstClear = min(ticksFor('clear'));
    s.lastClear = max(ticksFor('clear'));
    s.firstDark = min(ticksFor('dark'));
    s.blueProven = s.lastNoise !== null && s.firstClear !== null && s.firstClear - s.lastNoise === 1;
    s.violetProven = s.lastClear !== null && s.firstDark !== null && s.firstDark - s.lastClear === 1;
    s.pulses = pulseColumns(s);
    s.channelList = s.pulses.filter(p => p.source === 'violet').map(p => p.id);
    s.blueEvidence = s.blueProven ? [s.lastNoise, s.firstClear].map(t => rates(s, by(s.scans, r => r.ticks === t))) : [];
    s.finished = !!s.stress && s.stress.passed;
    s.step = !s.blueProven ? 'separate' : !s.violetProven ? 'ceiling' : s.finished ? 'finished' : 'balance';
    s.span = s.blueProven && s.violetProven ? { low: s.firstClear, high: s.lastClear } : null;
    s.drift = s.span ? Math.floor((s.span.high - s.span.low) / 2) : null;
    s.supply = s.span ? { span: s.span, center: s.ticks, drift: s.drift, low: s.ticks - s.drift, high: s.ticks + s.drift } : null;
    s.midpoint = s.step === 'ceiling' && s.firstDark !== null ? Math.floor((s.lastClear + s.firstDark) / 2) : null;
    s.extraEnergy = HC / s.wavelength - HC / 460;
    s.projectedLower = s.blueProven ? s.lastNoise + Math.round(s.extraEnergy * 100) : null;
    s.forecastDifference = s.estimate !== null && s.violetProven ? s.lastClear - s.estimate : null;
    s.hasVioletBounds = s.firstDark !== null || s.lastClear !== s.firstClear;
    s.canForecast = s.step === 'ceiling' && s.estimate === null;
    s.forecasting = s.canForecast && (forecastMode === null ? !s.hasVioletBounds : forecastMode);
    s.draftLower = s.canForecast && s.draftShift !== null ? s.lastNoise + s.draftShift : null;
    s.draftConflict = conflict(s, s.draftLower);
    s.draftTrial = trial(s, s.draftLower);
    s.nextSetting = nextSetting(s);
    s.canScan = !s.forecasting && !s.current && (s.step === 'separate' || s.step === 'ceiling');
    s.canTest = s.step === 'balance' && !s.stress;
    return s;
  }

  function receiverAction(raw, s, slots, name, v) {
    switch (name) {
      case 'move': {
        if (!integer(v) || s.finished) return null;
        const drift = s.drift || 0, ticks = clip(v, drift, 80 - drift);
        if (s.ticks === ticks) return null;
        return { ...raw, ticks, stress: null, forecastMode: s.canForecast ? false : raw.forecastMode };
      }
      case 'inspect':
        return index(v, 8) ? { ...raw, selectedPulse: s.selectedPulse === v ? null : v } : null;
      case 'scan': {
        if (!s.canScan) return null;
        const scans = [...s.scans, samplePulse(s.wavelength, slots, s.ticks)];
        const next = { ...raw, scans };
        const after = receiverView(next);
        if (after.step === 'balance') {
          next.draftShift = null;
          next.forecastMode = null;
          next.ticks = after.firstClear;
        }
        return next;
      }
      case 'showForecast': return s.canForecast && isBoolean(v) ? merge(raw, { forecastMode: v }) : null;
      case 'draft':
        if (!s.forecasting || (v !== null && !integer(v))) return null;
        return merge(raw, { draftShift: v === null ? null : clip(v, 0, 79 - s.lastNoise) });
      case 'predictViolet': {
        const ticks = trial(s, v);
        return ticks === null ? null : { ...raw, ticks, estimate: v, draftShift: null, forecastMode: null };
      }
      case 'test': {
        if (!s.canTest) return null;
        const lower = samplePulse(s.wavelength, slots, s.supply.low);
        const upper = samplePulse(s.wavelength, slots, s.supply.high);
        const passed = lower.signal === 'clear' && upper.signal === 'clear';
        return { ...raw, attempts: s.attempts + 1, stress: { center: s.ticks, lower, upper, passed } };
      }
      default: return null;
    }
  }

  // Four observations calibrate the image. No pixel may consult a new
  // voltage or the plate equation. Bit zero in the native mask is top left.
  const stops = ['blue', 'low', 'high', 'dark'];
  const decode = hex => Array.from({ length: 64 }, (_, i) =>
    !!(parseInt(hex[15 - Math.floor(i / 4)], 16) & (1 << (i % 4))));
  const patterns = {
    heart: decode('00183C7EFFFF6624'), wave: decode('0060524989040600'),
    empty: Array(64).fill(false), full: Array(64).fill(true)
  };
  const validInk = a => Array.isArray(a) && a.length === 64 && Array.from(a).every(isBoolean);
  const sameInk = (a, b) => a.every((v, i) => v === b[i]);
  const total = items => items.reduce((a, b) => a + Number(b), 0);
  function cell(x, y, size) {
    if (![x, y, size].every(finite) || size <= 0 || x < 0 || x >= size || y < 0 || y >= size) return null;
    return Math.min(7, Math.floor(y / size * 8)) * 8 + Math.min(7, Math.floor(x / size * 8));
  }
  const idle = { shutter: null, running: false };
  function initialMessage(receiver) {
    const last = by(receiver.scans, r => r.ticks === receiver.firstDark);
    const calibration = [
      receiver.blueEvidence[0], rates(receiver, receiver.stress.lower),
      rates(receiver, receiver.stress.upper), rates(receiver, last)
    ];
    if (!calibration.every((r, i) => r && (!i || calibration[i - 1].ticks < r.ticks))) return null;
    return {
      mode: 'message', wavelength: receiver.wavelength, calibration, ink: patterns.heart,
      undo: [], cursor: 27, stop: 'blue', bright: false, stroke: null, ...idle, note: null
    };
  }
  function frame(s, stop) {
    if (!s || s.mode !== 'message') return null;
    if (stop === undefined) stop = s.stop;
    const row = s.calibration[stops.indexOf(stop)];
    if (!row) return null;
    const violet = s.ink, bright = s.bright, background = bright ? row.bright : row.faint;
    const counts = violet.map(v => v ? row.violet : background);
    const received = counts.map(n => n > 0);
    const contrast = !violet.some(Boolean) ? 'empty' : violet.every(Boolean) ? 'full' :
      sameInk(violet, received) ? 'survives' : background ? 'washed' : 'lost';
    return { row, violet, bright, background, received, counts, lit: total(received), electrons: total(counts), contrast };
  }
  function probe(s, i) {
    if (!s || s.mode !== 'message' || !index(i, 64)) return null;
    const address = 'ABCDEFGH'[i % 8] + (Math.floor(i / 8) + 1);
    return { address, violet: s.ink[i], photons: !s.ink[i] && s.bright ? 5 : 1, electrons: s.frame.counts[i] };
  }
  function messageView(raw) {
    const { undo, stroke, shutter, running, ...s } = raw;
    s.undoCount = undo.length;
    s.drawing = !!stroke;
    s.mixed = s.ink.some(Boolean) && !s.ink.every(Boolean);
    s.frame = frame(s);
    const shown = shutter === null ? 64 : shutter + 1;
    s.sweep = {
      cursor: shutter, running, shown, complete: shown === 64,
      lit: total(s.frame.received.slice(0, shown)), electrons: total(s.frame.counts.slice(0, shown))
    };
    const survives = s.mixed && sameInk(s.ink, s.frame.received) &&
      ['low', 'high'].every(stop => sameInk(frame(s, stop).received, s.ink));
    s.saved = survives && !!s.note && s.note.frames[0].bright === s.bright && sameInk(s.note.frames[0].violet, s.ink);
    s.canPin = !s.saved && s.sweep.complete && survives;
    return s;
  }
  function replaceInk(raw, ink) {
    if (typeof ink === 'string' && Object.prototype.hasOwnProperty.call(patterns, ink)) ink = patterns[ink];
    if (!validInk(ink) || sameInk(ink, raw.ink)) return null;
    return { ...raw, ...idle, stroke: null, ink: ink.slice(), undo: [...raw.undo.slice(-31), raw.ink] };
  }
  const roundAway = n => n < 0 ? -Math.round(-n) : Math.round(n);
  function messageAction(raw, s, name, v, w) {
    switch (name) {
      case 'select': return index(v, 64) ? merge(raw, { cursor: v }) : null;
      case 'move': {
        if (!integer(v) || !integer(w)) return null;
        const cursor = 8 * clip(Math.floor(s.cursor / 8) + w, 0, 7) + clip(s.cursor % 8 + v, 0, 7);
        return merge(raw, { ...idle, cursor });
      }
      case 'replace': return replaceInk(raw, v);
      case 'restore':
        if (!raw.undo.length) return null;
        return { ...raw, ...idle, stroke: null, ink: raw.undo[raw.undo.length - 1], undo: raw.undo.slice(0, -1) };
      case 'toggle':
      case 'begin': {
        if (!index(v, 64)) return null;
        const ink = s.ink.slice();
        ink[v] = !ink[v];
        const stroke = name === 'begin' ? { draw: ink[v], previous: v } : null;
        return { ...replaceInk(raw, ink), cursor: v, stroke };
      }
      case 'drag': {
        if (!raw.stroke || !index(v, 64) || raw.stroke.previous === v) return null;
        const { draw, previous } = raw.stroke, x = previous % 8, y = Math.floor(previous / 8);
        const dx = v % 8 - x, dy = Math.floor(v / 8) - y, n = Math.max(Math.abs(dx), Math.abs(dy));
        const ink = s.ink.slice();
        for (let j = 1; j <= n; j++) {
          const col = x + roundAway(j * dx / n), row = y + roundAway(j * dy / n);
          ink[row * 8 + col] = draw;
        }
        return { ...raw, ...idle, stroke: { draw, previous: v }, ink, cursor: v };
      }
      case 'end': return merge(raw, { stroke: null });
      case 'stop': return stops.includes(v) ? merge(raw, { ...idle, stop: v }) : null;
      case 'bright': return isBoolean(v) && v !== s.bright ? { ...raw, ...idle, bright: v } : null;
      case 'inspect':
        return index(v, 64) ? merge(raw, { cursor: v, shutter: raw.shutter === null ? null : v, running: false }) : null;
      case 'sweep': {
        if (!isBoolean(v)) return null;
        const i = raw.shutter;
        if (v) {
          const shutter = i === null ? 7 : i === 63 ? null : Math.min(63, (Math.floor(i / 8) + 2) * 8 - 1);
          return { ...raw, running: false, shutter };
        }
        if (raw.running) return { ...raw, running: false };
        return { ...raw, running: true, shutter: i === null || i === 63 ? 0 : i };
      }
      case 'advance':
        if (!raw.running || raw.shutter === null) return null;
        return raw.shutter === 63 ? { ...raw, ...idle } : { ...raw, shutter: raw.shutter + 1 };
      case 'showAll': return merge(raw, idle);
      case 'pinMessage': {
        if (!s.canPin) return null;
        const frames = stops.map(stop => frame(s, stop));
        const pixels = Array.from({ length: 8 }, (_, y) =>
          s.ink.slice(y * 8, y * 8 + 8).map(mark => mark ? '◆' : '·').join(''));
        return { ...raw, note: { wavelength: s.wavelength, frames, pixels } };
      }
      default: return null;
    }
  }

  // The two measured windows are constraints on eVs = hf - phi.
  // In mV/THz the numerical slope is h in 10^-15 eV s.
  const frequency = nm => finite(nm) && nm > 0 && finite(C / nm) ? C / nm : null;
  const cutoff = (nm, hit, miss) => ({ nm, hit, miss, f: frequency(nm) });
  function initialFit(receiver) {
    return {
      mode: 'fit', tick: 12, log: [],
      blue: cutoff(460, receiver.lastNoise, receiver.firstClear),
      violet: cutoff(receiver.wavelength, receiver.lastClear, receiver.firstDark)
    };
  }
  function voltage(line, f) {
    if (!line || ![line.anchor, line.cutoff, line.slope, f].every(finite)) return null;
    return line.cutoff + (f - line.anchor) * line.slope / 1000;
  }
  function predictsHit(line, tick) {
    const green = voltage(line, frequency(500));
    return green !== null && integer(tick) ? green > tick / 100 : null;
  }
  function fitLine(s, id, anchor, v, slope) {
    const line = { id, anchor, cutoff: v, slope };
    line.green = voltage(line, frequency(500));
    line.predictsHit = predictsHit(line, s.tick);
    line.contradiction = by(s.log, r => r.hit !== predictsHit(line, r.tick));
    return line;
  }
  function fitBounds(s, includeGreen) {
    const { blue, violet } = s, f = frequency(500);
    const lows = [[blue.f, blue.hit], [violet.f, violet.hit]];
    const highs = [[blue.f, blue.miss], [violet.f, violet.miss]];
    if (includeGreen && s.hit !== null) lows.push([f, s.hit]);
    if (includeGreen && s.miss !== null) highs.push([f, s.miss]);
    // Eliminate one shared intercept across all pairs of hit/miss limits.
    let low = -Infinity, high = Infinity;
    for (const [fa, a] of lows) for (const [fb, b] of highs) {
      if (fa === fb) continue;
      const slope = 10 * (a - b) / (fa - fb);
      if (fa > fb) low = Math.max(low, slope);
      else high = Math.min(high, slope);
    }
    return { low, high, roundedLow: Math.floor(1000 * low) / 1000, roundedHigh: Math.ceil(1000 * high) / 1000 };
  }
  function fitView(raw) {
    const s = { ...raw }, { blue, violet, log } = s;
    s.hit = max(log.filter(r => r.hit).map(r => r.tick));
    s.miss = min(log.filter(r => !r.hit).map(r => r.tick));
    s.current = by(log, r => r.tick === s.tick);
    s.finished = s.hit !== null && s.miss !== null && s.miss - s.hit === 1;
    s.canTest = !s.finished && !s.current;
    s.green = s.finished ? cutoff(500, s.hit, s.miss) : null;
    s.before = fitBounds(s, false);
    s.after = fitBounds(s, true);
    // Both proposed lines pass strictly inside both original brackets.
    const line = (id, b, v) => fitLine(s, id, blue.f, b / 1000, (v - b) / (violet.f - blue.f));
    s.lines = [line('A', blue.miss * 10 - 1, violet.hit * 10 + 1), line('B', blue.hit * 10 + 1, violet.miss * 10 - 1)];
    s.remaining = s.lines.filter(l => !l.contradiction);
    s.examples = !s.green ? [] : [0.01, 0.99].map(fraction => {
      const slope = s.after.low + (s.after.high - s.after.low) * fraction;
      const windows = [s.green, blue, violet];
      const offset = w => slope * (w.f - s.green.f);
      const low = max(windows.map(w => 10 * w.hit - offset(w)));
      const high = min(windows.map(w => 10 * w.miss - offset(w)));
      return fitLine(s, fraction < 0.5 ? 'C' : 'D', s.green.f, (low + high) / 2000, slope);
    });
    return s;
  }
  function fitAction(raw, s, name, tick) {
    if (s.finished) return null;
    if (name === 'move' && integer(tick)) return merge(raw, { tick: clip(tick, 12, 24) });
    if (name !== 'test') return null;
    if (tick === undefined) tick = s.tick;
    if (!integer(tick) || !between(tick, 12, 24) || s.log.some(r => r.tick === tick)) return null;
    return { ...raw, tick, log: [...s.log, { tick, hit: collects(beam(500), tick) }] };
  }

  // The blind plate exposes one bit per measured wavelength. Guidance,
  // energy maps, conflicts and notebook snapshots see only those observations.
  function initialMystery() {
    return { mode: 'mystery', setting: 470, readings: [], guess: null, hintUsed: false, prediction: null };
  }
  function suggested(s) {
    if (s.canIdentify) return null;
    const low = s.longestYes || 240, high = s.shortestNo || 700;
    const midpoint = nmStep((low + high) / 2);
    let next = null;
    for (let n = low; n <= high; n += 5) {
      if (s.readings.some(r => r.nm === n)) continue;
      if (next === null || Math.abs(n - midpoint) < Math.abs(next - midpoint)) next = n;
    }
    return next;
  }
  function energyPlan(s, nm) {
    if (!s || s.mode !== 'mystery') return null;
    const short = s.longestYes, long = s.shortestNo;
    if (!short || !long || short >= long) return null;
    if (nm === undefined) nm = s.setting;
    if (!finite(nm)) return null;
    nm = nmStep(clip(nm, short, long));
    const lambdaGap = long - short, high = HC / short, low = HC / long;
    const lambda = n => (n - short) / lambdaGap;
    const energy = n => (high - HC / n) / (high - low);
    function best(position) {
      let answer = short, width = Infinity;
      for (let n = short; n <= long; n += 5) {
        const f = position(n), score = Math.max(f, 1 - f);
        if (score < width - 1e-12) { width = score; answer = n; }
      }
      return answer;
    }
    const edge = nm === short || nm === long;
    return {
      short, long, nm, lambdaGap, high, low, energy: HC / nm, lambdaPosition: lambda(nm), energyPosition: energy(nm),
      edge, canUse: lambdaGap > 15 && !edge, bestLambda: best(lambda), bestEnergy: best(energy)
    };
  }
  function mysteryView(raw) {
    const s = { ...raw };
    let lower = null, upper = null;
    s.snapshots = s.readings.map((reading, i) => {
      const oldLow = lower, oldHigh = upper;
      if (reading.emitted) lower = Math.max(lower || reading.nm, reading.nm);
      else upper = Math.min(upper || reading.nm, reading.nm);
      return { index: i + 1, reading, lower, upper, moved: oldLow !== lower || oldHigh !== upper };
    });
    s.longestYes = lower;
    s.shortestNo = upper;
    s.span = lower && upper ? upper - lower : null;
    s.canIdentify = s.span !== null && s.span <= 15;
    s.current = by(s.readings, r => r.nm === s.setting);
    s.canMeasure = !s.canIdentify && !s.current;
    s.energyBounds = lower && upper ? {
      low: Math.floor(100 * (HC / upper)) / 100, high: Math.ceil(100 * (HC / lower)) / 100
    } : null;
    s.nextSetting = suggested(s);
    s.conflict = !s.guess ? null : by(s.readings, r => (r.nm <= HC / metals[s.guess]) !== r.emitted);
    // Even the closest two library cutoffs are more than 15 nm apart.
    s.isSolved = s.canIdentify && !!s.guess && !s.conflict;
    s.revealed = s.isSolved ? s.guess : null;
    s.plan = energyPlan(s);
    return s;
  }
  function mysteryAction(raw, s, sample, name, v) {
    switch (name) {
      case 'tune': {
        if (!finite(v)) return null;
        const setting = nmStep(v);
        return s.setting === setting ? null : { ...raw, setting, prediction: null };
      }
      case 'predict':
        return s.canMeasure && ['escape', 'stay'].includes(v) ?
          { ...raw, prediction: s.prediction === v ? null : v } : null;
      case 'suggest':
        if (!s.nextSetting) return null;
        return merge(raw, {
          setting: s.nextSetting, hintUsed: true, prediction: s.nextSetting === s.setting ? s.prediction : null
        });
      case 'measure': {
        if (!s.canMeasure) return null;
        const emitted = beam(s.setting, 2, sample).emits, prediction = s.prediction;
        const matches = prediction === null ? null : (prediction === 'escape') === emitted;
        const reading = { nm: s.setting, emitted, prediction, matches };
        return { ...raw, readings: [...s.readings, reading], prediction: null };
      }
      case 'identify': return s.canIdentify && !s.isSolved && validMetal(v) ? merge(raw, { guess: v }) : null;
      default: return null;
    }
  }

  // Ordered distinct metal pairs. A contributes bit 1 and B contributes
  // bit 0. Forecasts partition the hypotheses before a flash is fired.
  const ordered = metalList.slice().sort((a, b) => HC / metals[a] - HC / metals[b]);
  const pairs = [];
  for (const a of ordered) for (const b of ordered) if (a !== b) pairs.push({ a, b });
  function response(p, nm) {
    if (!p || !validMetal(p.a) || !validMetal(p.b) || !finite(nm) || nm <= 0) return null;
    return (nm <= HC / metals[p.a] ? 2 : 0) + (nm <= HC / metals[p.b] ? 1 : 0);
  }
  const mismatch = (p, shots) => by(shots, r => response(p, r.nm) !== r.outcome);
  const possibilities = shots => pairs.filter(p => !mismatch(p, shots));
  function forecast(possible, nm) {
    const bins = [0, 0, 0, 0];
    for (const p of possible) bins[response(p, nm)]++;
    return bins;
  }
  function minimalProof(shots) {
    let kept = shots.filter(r => r.after < r.before);
    for (const shot of kept.slice().reverse()) {
      const other = kept.filter(r => r !== shot);
      if (possibilities(other).length === 1) kept = other;
    }
    return kept;
  }
  function flashMap(s, keptNmArray, nm) {
    if (!s || s.mode !== 'twins') return null;
    if (keptNmArray === undefined) keptNmArray = s.shots.map(r => r.nm);
    if (nm === undefined) nm = s.nm;
    if (!Array.isArray(keptNmArray) || !finite(nm)) return null;
    nm = nmStep(nm);
    const kept = s.shots.filter(r => keptNmArray.includes(r.nm));
    const mismatches = pairs.map(p => mismatch(p, kept));
    const remaining = pairs.filter((_, i) => !mismatches[i]);
    const counts = forecast(remaining, nm);
    const irreducible = remaining.length === 1 && kept.length < 4 &&
      kept.every(shot => possibilities(kept.filter(r => r !== shot)).length > 1);
    return {
      remaining, counts, useful: counts.filter(Boolean).length > 1,
      tested: s.shots.some(r => r.nm === nm), irreducible, mismatches
    };
  }
  function initialTwins() {
    return { mode: 'twins', nm: 310, a: null, b: null, shots: [], wrong: null, solved: false };
  }
  function twinsView(raw) {
    const s = { ...raw };
    s.possible = possibilities(s.shots);
    s.current = by(s.shots, r => r.nm === s.nm);
    s.unique = s.possible.length === 1;
    s.ready = !s.current && !s.unique;
    s.revealed = s.solved ? s.possible[0] : null;
    s.forecast = forecast(s.possible, s.nm);
    s.useful = s.forecast.filter(Boolean).length > 1;
    s.bestWorstCase = Math.max(...s.forecast);
    s.proof = s.unique ? minimalProof(s.shots) : [];
    return s;
  }
  function twinsAction(raw, s, sample, name, v, w) {
    switch (name) {
      case 'tune': return finite(v) ? merge(raw, { nm: nmStep(v) }) : null;
      case 'fire': {
        if (!s.ready) return null;
        const outcome = response(sample, s.nm);
        const shot = { nm: s.nm, outcome, before: s.possible.length, after: s.forecast[outcome] };
        return { ...raw, shots: [...s.shots, shot] };
      }
      case 'choose':
        return !s.solved && channels.includes(v) && validMetal(w) ?
          merge(raw, { [v.toLowerCase()]: w, wrong: null }) : null;
      case 'identify': {
        if (!s.unique || s.solved) return null;
        const a = v === undefined ? s.a : v, b = w === undefined ? s.b : w;
        if (!validMetal(a) || !validMetal(b)) return null;
        if (a === b) return { ...raw, a, b, wrong: { reason: 'same', shot: null, expected: null } };
        const shot = mismatch({ a, b }, s.shots);
        const wrong = shot ? { reason: 'conflict', shot, expected: response({ a, b }, shot.nm) } : null;
        return { ...raw, a, b, wrong, solved: !wrong };
      }
      default: return null;
    }
  }

  const trials = ['brightness', 'color', 'flux', 'material', 'conclusion'];
  const initialBeams = [beam(650), beam(650, 5), beam(460), beam(460, 5, 'zinc')];
  function initialGuided() {
    return { mode: 'guided', beam: initialBeams[0], prediction: null, captures: [], answer: null, selected: 3 };
  }
  function guidedView(raw) {
    const trial = trials[raw.captures.length];
    const changingRate = trial === 'brightness' || trial === 'flux';
    const success = changingRate ? raw.beam.flux === 5 : raw.beam.emits;
    return {
      ...raw, trial, changingRate, canRecord: raw.prediction !== null && trial !== 'conclusion' && success,
      solved: trial === 'conclusion' && raw.answer === 'sodium'
    };
  }
  function guidedAction(raw, s, name, v) {
    if (name === 'predict') return isBoolean(v) && s.prediction === null ? { ...raw, prediction: v } : null;
    if (s.prediction === null) return null;
    switch (name) {
      case 'flux': {
        if (!s.changingRate || !integer(v) || !between(v, 1, 5) || s.beam.flux === v) return null;
        return { ...raw, beam: beam(s.beam.nm, v, s.beam.metal) };
      }
      case 'tune': {
        if (s.changingRate || s.trial === 'conclusion' || !finite(v)) return null;
        const nm = nmStep(v);
        return nm === s.beam.nm ? null : { ...raw, beam: beam(nm, s.beam.flux, s.beam.metal) };
      }
      case 'record': {
        if (!s.canRecord) return null;
        const captures = [...s.captures, s.beam];
        return { ...raw, captures, beam: initialBeams[captures.length] || s.beam };
      }
      case 'back':
        if (!s.captures.length) return null;
        return {
          ...raw, captures: s.captures.slice(0, -1), beam: s.captures[s.captures.length - 1],
          answer: null, selected: 3
        };
      case 'choose':
        if (s.trial !== 'conclusion' || !['sodium', 'zinc'].includes(v)) return null;
        return { ...raw, answer: v, beam: beam(400, 5, v), selected: v === 'sodium' ? -1 : s.selected };
      case 'revisit':
        return s.solved && index(v, s.captures.length) ? merge(raw, { selected: v, beam: s.captures[v] }) : null;
      default: return null;
    }
  }

  // A view is a capability for exactly one immutable experiment. Private
  // setup and action history never appear in DOM-facing state. Export
  // replay inputs only, never trust stored detector readings or pass flags.
  const journals = new WeakMap();
  const modes = ['dark', 'receiver', 'message', 'fit', 'mystery', 'twins', 'guided'];
  const signatures = {
    dark: [
      'pulse cancelTrace holdPassHere swapPass replayJump extendStudy midpoint visitSensor finishTrace',
      'setLamp setVoltage slideBrake replay diagnose inspect previewTrace finishTrace selectPass identifyChange prepareMeasurement predict checkMeters crossLeads pinArrival pinFlights pinSensor',
      'pinPulses pinFlights sketchTurns'
    ],
    receiver: ['scan test', 'move inspect showForecast draft predictViolet'],
    message: ['restore end advance showAll pinMessage', 'select replace toggle begin drag stop bright inspect sweep', 'move'],
    fit: ['test', 'move test'],
    mystery: ['suggest measure another', 'tune predict identify'],
    twins: ['fire next identify', 'tune', 'choose identify'],
    guided: ['record back', 'predict flux tune choose revisit']
  };
  for (const mode of modes) signatures[mode] = signatures[mode].map(names => new Set(names.split(' ')));
  const views = {
    dark: darkView, receiver: receiverView, message: messageView, fit: fitView,
    mystery: mysteryView, twins: twinsView, guided: guidedView
  };
  function publish(raw, seed, parent, tail = null) {
    if (!raw) return null;
    const state = freeze(views[raw.mode](raw));
    journals.set(state, { raw, seed, parent, tail });
    return state;
  }
  const validSeed = seed => integer(seed) && seed >= 0 && seed <= 0xffffffff;
  function selectSeed(seed, count, which) {
    const n = seed - seed % count + which;
    return n > 0xffffffff ? n - count : n;
  }
  function create(mode, options = {}) {
    if (!modes.includes(mode) || !options || typeof options !== 'object' || Array.isArray(options)) return null;
    let seed = options.seed === undefined ? Math.floor(Math.random() * 4294967296) : options.seed;
    if (!validSeed(seed)) return null;
    switch (mode) {
      case 'dark': {
        if (options.emitter !== undefined) {
          const i = channels.indexOf(options.emitter);
          if (i < 0) return null;
          seed = selectSeed(seed, 2, i);
        }
        return publish(initialDark(channels[seed % 2]), seed, null);
      }
      case 'receiver': {
        const dark = options.dark;
        if (dark !== undefined && (!journals.has(dark) || dark.mode !== 'dark' || dark.prediction === null)) return null;
        const color = options.wavelength === undefined ? Math.floor((seed % 30) / 10) : wavelengths.indexOf(options.wavelength);
        if (color < 0) return null;
        let slot = seed % 10;
        if (options.slots !== undefined) {
          if (!Array.isArray(options.slots) || options.slots.length !== 2) return null;
          slot = slotPairs.findIndex(pair => pair.every(i => options.slots.includes(i)));
          if (slot < 0) return null;
        }
        seed = selectSeed(seed, 30, color * 10 + slot);
        return publish(initialReceiver(wavelengths[color], dark), seed, dark ? save(dark) : null);
      }
      case 'message':
      case 'fit': {
        const r = options.receiver;
        if (!journals.has(r) || r.mode !== 'receiver' || !r.finished) return null;
        return publish(mode === 'message' ? initialMessage(r) : initialFit(r), seed, save(r));
      }
      case 'mystery': {
        if (options.sample !== undefined) {
          const i = metalList.indexOf(options.sample);
          if (i < 0) return null;
          seed = selectSeed(seed, metalList.length, i);
        }
        return publish(initialMystery(), seed, null);
      }
      case 'twins': {
        if (options.sample !== undefined) {
          const p = options.sample;
          const i = pairs.findIndex(q => p && q.a === p.a && q.b === p.b);
          if (i < 0) return null;
          seed = selectSeed(seed, pairs.length, i);
        }
        return publish(initialTwins(), seed, null);
      }
      case 'guided': return publish(initialGuided(), seed, null);
    }
    return null;
  }

  function another(mode, seed, count) {
    const next = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const slot = Math.floor(next / 4294967296 * (count - 1));
    const i = slot >= seed % count ? slot + 1 : slot;
    return create(mode, { seed: selectSeed(next, count, i) });
  }
  function step(s, name, ...args) {
    const context = journals.get(s);
    if (!context) return null;
    while (args.length && args[args.length - 1] === undefined) args.pop();
    const allowed = signatures[s.mode][args.length];
    if (!allowed || !allowed.has(name)) return s;
    if (s.mode === 'message' && name === 'replace' && Array.isArray(args[0])) {
      if (!validInk(args[0])) return s;
      args[0] = args[0].slice();
    } else if (args.some(v => !(v === null || finite(v) || isBoolean(v) || typeof v === 'string'))) return s;
    const [v, w] = args, { raw, seed, parent, tail } = context;
    let next;
    switch (s.mode) {
      case 'dark': next = darkAction(raw, s, channels[seed % 2], name, v, w); break;
      case 'receiver': next = receiverAction(raw, s, slotPairs[seed % 10], name, v); break;
      case 'message': next = messageAction(raw, s, name, v, w); break;
      case 'fit': next = fitAction(raw, s, name, v); break;
      case 'mystery':
        if (name === 'another') return another(s.mode, seed, metalList.length);
        next = mysteryAction(raw, s, metalList[seed % metalList.length], name, v);
        break;
      case 'twins':
        if (name === 'next') return another(s.mode, seed, pairs.length);
        next = twinsAction(raw, s, pairs[seed % pairs.length], name, v, w);
        break;
      case 'guided': next = guidedAction(raw, s, name, v); break;
    }
    if (!next || next === raw) return s;
    return publish(next, seed, parent, { prior: tail, event: [name, ...args] });
  }

  function save(s) {
    const context = journals.get(s);
    if (!context) return null;
    const events = [];
    for (let p = context.tail; p; p = p.prior) events.push(p.event);
    return freeze({ v: 1, mode: s.mode, seed: context.seed, parent: context.parent, events: events.reverse() });
  }
  // Bundle validation: a finished receiver may still inspect pulses,
  // but a picture or fit taken from a different calibration cannot be
  // silently attached to it. Ignore only the non-physical selection.
  function matchesReceiver(child, receiver) {
    const context = journals.get(child);
    if (!context || !['message', 'fit'].includes(child.mode) ||
        !journals.has(receiver) || receiver.mode !== 'receiver' || !receiver.finished) return false;
    const original = context.parent, current = save(receiver);
    const measurements = data => data.events.filter(event => event[0] !== 'inspect');
    return original.seed === current.seed && JSON.stringify(original.parent) === JSON.stringify(current.parent) &&
      JSON.stringify(measurements(original)) === JSON.stringify(measurements(current));
  }
  function replay(data, depth) {
    if (!data || depth > 2 || data.v !== 1 || !modes.includes(data.mode) || !validSeed(data.seed) ||
        !Array.isArray(data.events) || data.events.length > 100000 || Object.keys(data).length !== 5 ||
        !Object.prototype.hasOwnProperty.call(data, 'parent')) return null;
    const options = { seed: data.seed };
    if (data.parent !== null) {
      const type = data.mode === 'receiver' ? 'dark' :
        data.mode === 'fit' || data.mode === 'message' ? 'receiver' : null;
      if (!type || !data.parent || data.parent.mode !== type) return null;
      const parent = replay(data.parent, depth + 1);
      if (!parent) return null;
      options[type] = parent;
    }
    let s = create(data.mode, options);
    if (!s) return null;
    for (const event of data.events) {
      if (!Array.isArray(event) || event.length < 1 || event.length > 3 ||
          event[0] === 'another' || event[0] === 'next') return null;
      const next = step(s, ...event);
      if (!next || next === s) return null;
      s = next;
    }
    return s;
  }
  function restore(input) {
    try {
      const data = typeof input === 'string' ? JSON.parse(input) : input;
      return replay(data, 0);
    } catch (_) {
      return null;
    }
  }

  // Freeze all externally produced data, not just the top-level namespace.
  const readonly = fn => (...args) => freeze(fn(...args));
  const fromView = fn => (s, ...args) => journals.has(s) ? freeze(fn(s, ...args)) : null;
  const api = {
    HC, metals, lamps, incoming, wavelengths, patterns, pairs, create, step, save, restore, matchesReceiver,
    beam: readonly(beam), outcome, flight: readonly(flight), at: readonly(at), otherPass,
    sensor: readonly(sensor), trace: readonly(trace), clockPlaces, spacing, positionText, energyText, volts,
    brake: readonly(brake), tube: fromView(tube), lampControl: fromView(lampControl),
    positionRuler: fromView(positionRuler), planVoltage: fromView(planVoltage), turnMap: fromView(turnMap), comparePulses: fromView(comparePulses), lampPlayback: fromView(lampPlayback),
    singleArrival: fromView(singleArrival), pair: fromView(pair), compare: readonly(compare), gate: readonly(gate),
    rates: fromView(rates), trial: fromView(trial), shifted, ledger: fromView(ledger), nearestScan: fromView(nearestScan),
    cell, frame: fromView(frame), probe: fromView(probe), frequency, voltage, predictsHit,
    energyPlan: fromView(energyPlan), response, flashMap: fromView(flashMap)
  };
  Object.defineProperty(root, 'ThresholdPhysics', { value: freeze(api), enumerable: true });
})(window);
