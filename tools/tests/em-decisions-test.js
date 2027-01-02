// Run with node tools/tests/em-decisions-test.js. Each acceptance model
// below is independent of the diagram code. Previous proofs are transcripts,
// never a shortcut to the score or a copy of a previously computed state.
"use strict";
const fs = require("node:fs"), path = require("node:path"), vm = require("node:vm");
const assert = require("node:assert/strict");
const root = process.env.PL_ROOT || path.resolve(__dirname, "../..");
const context = vm.createContext({ window: {} });
for (const file of ["engine", "catalog", "scene", "studio", "em-studio", "spatial", "em-solids"]) {
  const name = path.join(root, "js/missions", file + ".js");
  vm.runInContext(fs.readFileSync(name, "utf8"), context, { filename: name });
}
const { studio: S, spatial: B } = context.window.ProbeLab;
const next = ["@next"];
const previous = {
  "kirchhoff": [["a"],["flow",272,169],["@next"],["b"],["flow",176,169]],
  "meter-loading": [["meter1"],["meter2"],["@next"],["estimate",138,136],["scale",344,184],["probe"]],
  "semiconductor-led": [["flat0",228,114],["@next"],["flat1",368,114],["limit",295,201],["@next"],["supply",40,141],["limit",235,201]],
  "household-circuit": [["a0"],["a1"],["@next"],["a0"],["a2"],["next"],["next"],["a0"],["a1"],["next"]],
  "rlc-resonance": [["level",29,72],["probe",248,213],["@next"],["c"],["r",188,213]],
  "resistance-vs-temperature": [["dip",89,160,240,160],["@next"],["sensor"],["threshold",214,80],["dip",391,160,240,160,89,160,240,160]],
  "parallel-plate-capacitor": [["gap",188,118],["@next"],["open"],["gap",188,118],["work",376,84]],
  "lorentz": [["force",102,94],["fire"],["@next"],["pole"],["field",340,125],["fire"]],
  "ac-generator": [["rotor",120,200],["volts"],["mag"],["@next"],["rotor",120,40],["volts"],["rotor",40,120],["mag"]],
  "transformer": [["outA",316,111],["outB",410,111],["checkAB"],["@next"],["outA",316,35],["outB",410,149],["@next"],["outA",316,111],["outB",409,73]],
  "current-balance": [["weight",160,61],["@next"],["lower"],["weight",400,61],["guess",359,211]],
  "eddy-current": [["jaw0",95,58],["jaw0",95,80],["roll",167,110],["@next"],["jaw0",95,58],["jaw1",240,58],["jaw2",385,58],["jaw2",385,80],["roll",457,110]],
  "em-polarization": [["dipole",188,53],["@next"],["dipole",188,187],["@next"],["dipole",211,157],["sample"]],
  "compass-field": [["pad",357,99],["@next"],["pad",303,117],["@next"],["bearing",74,71],["pad",303,81]],
  "tangent-galvanometer": [["sight",213,57],["@next"],["plug",189,218],["@next"],["sight",57,57],["inspect"]],
  "mutual-induction": [["peak",107,127],["@next"],["peak",169,49],["@next"],["peak",169,127],["link",355,47]],
  "em-spectrum": [["low",192,185],["high",384,185],["@next"],["low",144,185],["high",288,185],["stub",305,22]],
  "radiation-shielding": [["wedgeA",80,191],["wedgeB",320,191],["@next"],["seam",228,80],["wedgeA",120,191]],
  "atom-structure": [["nuclide",360,94],["nuclide",396,94],["e",342,216],["@next"],["nuclide",396,79],["nuclide",378,79],["store"],["nuclide",396,79],["store"]],
  "x-ray-tube": [["kv",98,202],["ma",430,140],["@next"],["kv",226,202],["ma",430,90],["detector",149,19]],
  "nuclear-chain-reaction": [["gate0",164,152],["gate1",286,56],["@next"],["gate0",164,88],["gate1",286,120],["gate2",408,152]]
};
let checks = 0, bindings = 0;
function step(view, ...commands) {
  for (const a of commands) {
    const state = S.act(view, a);
    assert(state, view.spec.id + " invalid action " + a);
    view = S.frame(view.spec, state);
    assert(!/undefined|NaN|Infinity/.test(view.reading));
  }
  return view;
}
function verdict(view, expected) {
  assert.equal(view.won, Boolean(expected), view.spec.id + " " + JSON.stringify(view.state.base) + " " + view.reading);
  checks++;
}
function start(id) {
  const spec = S.labs.get(id);
  const route = previous[id];
  // A partial notebook can still retain a separate, complete proof.
  const saved = S.load(spec, JSON.stringify({ actions: route.slice(0, -1), proof: route }));
  assert.equal(JSON.stringify(saved.proof), JSON.stringify(route), id + " prior proof");
  assert.equal(saved.steps.length, route.length, id + " prior history");
  assert(!S.load(spec, JSON.stringify({ proof: route.slice(0, -1) })).proof);
  const archive = S.history(spec, route);
  for (let i = 0; i < route.length; i++) {
    const v = S.frame(spec, archive[i].state);
    if (v.legacyControls.has(route[i][0])) assert.equal(S.act(v, route[i]), null, "retired control is replay only");
  }
  const initial = S.frame(spec, spec.initial);
  let v = initial;
  for (const a of spec.example) {
    const model = B.build(id, v);
    for (const c of v.controls.values()) {
      if (!c.apply || c.key === "@next") continue;
      const p = model.parts.find(item => item.key === c.key);
      assert(p, id + " missing part " + c.key);
      if (c.kind === "drag") assert(["slide", "pad"].includes(p.kind) && p.points.every(pt => pt.length === 5 && pt.every(Number.isFinite)));
      bindings++;
    }
    assert.equal(v.met, a[0] === "@next");
    assert(!v.won);
    const after = step(v, a);
    assert(!S.same(after.state, v.state), id + " redundant action " + a);
    v = after;
  }
  verdict(v, true);
  return initial;
}

// Compare all 6³ placements, including both wraps and simultaneous peaks.
// The two panels have independent 10 A breakers. An average 3 A for C
// misses its first 5 A burst.
{
  const first = start("household-circuit");
  assert(!step(first, ["a0"], ["a2"]).met);
  const s = step(first, ["a1"], ["a0"], next);
  const patch = (name, slot) => ["plug" + name, 245 + 92 * (slot % 3), slot < 3 ? 74 : 176];
  const valid = [];
  for (let a = 0; a < 6; a++) for (let b = 0; b < 6; b++) for (let c = 0; c < 6; c++) {
    const panel = [[4, 6, 3], [2, 4, 7]];
    const draw = (start, loads) => loads.forEach((amps, n) => { panel[start < 3 ? 0 : 1][(start + n) % 3] += amps; });
    draw(a, [6, 6]); draw(b, [5]); draw(c, [5, 2, 2]);
    const v = step(s, patch("B", b), patch("A", a), patch("C", c));
    for (const row of panel) assert(v.reading.includes(row.join(" / ") + " A"));
    const cells = panel.flat(), top = Math.max(...cells), safe = top <= 10;
    // Placing the plugs never passes alone. Only a reading of a largest cell counts.
    verdict(v, false);
    for (let n = 0; n < 6; n++) verdict(step(v, ["read" + n]), safe && cells[n] === top);
    if (safe) {
      valid.push([a,b,c]);
      const r = step(v, ["read" + cells.indexOf(top)]);
      verdict(r, true);
      verdict(step(r, ["plugB", 95, 130]), false);
    }
  }
  assert.deepEqual(valid, [[2,3,4],[3,2,0]]);
  // A schedule saved before the reading existed still replays, but as history only.
  const old = [["a0"],["a1"],["@next"],["timerC",337,176],["timerA",429,74],["timerB",245,176]];
  assert.equal(JSON.stringify(S.load(S.labs.get("household-circuit"), JSON.stringify({ actions: old, proof: old })).proof), JSON.stringify(old));
  assert.equal(S.act(s, ["timerA", 429, 74]), null);
}

// Matched shunt, electrical length in wavelengths. At the two antiresonant
// settings the open and short arms interchange their roles.
{
  const panel = start("em-spectrum");
  assert.equal(S.act(panel,["high",384,185]),null);
  const s = step(panel, ["refB",384,210], ["refA",192,210], next, ["high",288,185], ["low",144,185]);
  let choices = 0;
  for (const short of [false,true]) for (let mm4 = 40; mm4 <= 160; mm4++) {
    const length = mm4 / 4;
    const power = f => {
      const beta = 2 * Math.PI * length * f / 30000;
      const B = short ? -1 / Math.tan(beta) : Math.tan(beta);
      return 1 / (1 + B * B / 4);
    };
    const v = step(s, ["line", 92 + (mm4 - 40) * 3, short ? 77 : 29]);
    verdict(v, power(300) >= .30 && power(600) >= .30 && power(400) <= .10);
    choices += +v.won;
  }
  assert(choices > 2);
  verdict(step(s, ["line",197,77]), false);
  verdict(step(s, ["line",422,77]), true);
  verdict(step(s, ["line",197,29], ["low",192,185]), false);
}

// A compass sight alone cannot measure magnetic field strength.
{
  const s = step(start("tangent-galvanometer"), ["sight",213,57], next, ["plug",189,218], next);
  let ways = 0;
  for (let e = -37; e <= -20; e++) for (let n = 11; n <= 27; n++) {
    const draft = step(s, ["fieldTip",174 + 3*e,135 - 3*n]);
    verdict(draft, false);
    const v = step(draft, ["compare"]);
    const angle = Math.atan2(20*e + 30*n, -30*e + 20*n);
    verdict(v, Math.abs(angle) <= Math.PI/120 && Math.abs(Math.sqrt(e*e+n*n)-Math.sqrt(1300)) <= 1.5);
    ways += +v.won;
  }
  assert.equal(ways, 7);
  verdict(step(s, ["fieldTip",129,105], ["compare"]), false);
  verdict(step(s, ["fieldTip",264,75], ["compare"]), false);
}

// Check the replay with an independent time-domain RMS integral. Equally
// strong signals may add or cancel. A quarter-cycle delay cannot null them.
{
  const initial = start("em-polarization");
  const tip = (key, angle) => [key,Math.round(132+87*Math.sin(angle*Math.PI/180)),Math.round(120-87*Math.cos(angle*Math.PI/180))];
  for (const ref of [38,40,45,50]) {
    const s = step(initial, tip("dipole",ref), next, tip("dipole",180-ref), next);
    const first = 4*Math.cos(s.state.prior[0][0]*Math.PI/180);
    for (const angle of [0,25,25+ref,90,115,205-ref,180]) for (const delay of [25,50,75,100]) {
      const v = step(s, tip("receive",angle), ["delay",282+(delay-25)*1.6,204]);
      const [a,,d] = v.state.base, x = 4*Math.cos((a-25)*Math.PI/180);
      let sum = 0;
      for (let t=0;t<100;t++) sum += 2*(first*Math.sin(t*Math.PI/50)+x*Math.sin((t-d)*Math.PI/50))**2;
      verdict(v, Math.sqrt(sum/100)<=.3);
    }
  }
}

// Both illuminations integrate to the same initial count. A misplaced seam
// can leak more of one colour, even when the two openings are disjoint.
{
  const s = step(start("radiation-shielding"), ["wedgeB",320,191], ["wedgeA",80,191], next);
  const incoming = [[8,12,16,32,48,64,48,28],[36,64,56,40,24,16,12,8]];
  const ways = Array(8).fill(0);
  for (let g=0;g<8;g++) for (let i=0;i<=8;i++) for (let j=0;j<=8;j++) {
    const [h,v] = incoming.map((src,channel) => src.reduce((s,n,k) =>
      s + n / ((k===3?1:[2,4][channel]**(i/2)) * (k===g?1:[4,2][channel]**(j/2))),0));
    // Only a recorded plug can select the earlier integrating detector.
    const saved = S.history(s.spec,[["wedgeB",320,191],["wedgeA",80,191],next,
      ["windowB",217,29+g*17], ["wedgeB",280+j*20,191], ["wedgeA",40+i*20,191]]);
    assert.equal(saved.length,7);
    const view = S.frame(s.spec,saved.at(-1).state);
    verdict(view, h>=27 && v<=28);
    ways[g] += +view.won;
  }
  assert.deepEqual(ways,[0,0,0,0,6,11,8,2]);
}

// Separate measured terminal voltages determine the common Thevenin source.
// A more sensitive movement can support two scales instead of just one.
{
  const startView = start("meter-loading");
  const spec = startView.spec;
  const old = S.frame(spec, S.history(spec, [["meter2"]]).at(-1).state);
  const archived = step(old, ["meter1"], next);
  const newBench = step(startView, ["cw"], ["cw"], ["cw"], ["wind",304,197],
    ["ccw"], ["ccw"], ["wind",304,43], next);
  for (const s of [archived, newBench]) {
    const ranges = [5,10,15,20,30,50], pass = [];
    for (const sensitivity of [2,4]) for (const [i,range] of ranges.entries()) {
      const r = sensitivity * range;
      const terminal = 9 - 9 * 1.5/(1.5+r);
      const v = step(s, ["tip",276+34*i,sensitivity===2?153:211], ["source",99,90]);
      verdict(v, terminal > range/2 && terminal <= range && terminal > 9*.95);
      if (v.won) pass.push([sensitivity,range]);
    }
    assert.deepEqual(pass,[[2,15],[4,10],[4,15]]);
    const good = step(s, ["tip",344,153]);
    for (const [x,y] of [[33,90],[55,90],[99,101],[209,35]]) verdict(step(good, ["source",x,y]), false);
    verdict(step(good, ["source",99,92]), true);
    verdict(step(good, ["source",99,93]), false);
  }
}

// A hot-to-cold or cold-to-hot cycle is evidence. The probe must be the
// same for both returns. A changed setting always invalidates the old pair.
{
  const s = step(start("resistance-vs-temperature"), ["dip",89,160,240,160], next);
  const on = v => ["pullIn", Math.round(130+(v-19)*5.5),23];
  const off = v => ["dropOut", Math.round(130+(v-19)*5.5),80];
  const hot = ["bathPath",391,160,240,160], cold = ["bathPath",89,160,240,160];
  for (const sensor of [0,1]) for (const i of [20,23,30,34,40,46,47,49,50,51,53,56]) {
    for (const j of [21,26,33,39,45,47,50,52,55,57]) {
      const setup = step(sensor ? step(s, ["plug"]) : s, on(i), off(j));
      const room = sensor ? 10/3 : 5;
      const ok = sensor ? i/10 <= 10*Math.exp(.5)/3 && i/10>room && j/10<room && j/10>=10*Math.exp(-.5)/3 :
        i/10>=50/11 && i/10<room && j/10>room && j/10<=50/9;
      verdict(step(setup, hot, cold),ok);
      verdict(step(setup, cold, hot),ok);
      // Hot, room, cold and room in one stroke is one path, so it cannot win
      // even for a correct setting. The same stroke twice still lacks the other state.
      verdict(step(setup, ["bathPath",391,160,240,160,89,160,240,160]),false);
      verdict(step(setup, hot, hot),false);
    }
  }
  const one = step(s,on(47),off(53),hot);
  verdict(step(one,["plug"],cold),false);
  verdict(step(one,off(54),cold),false);
  verdict(step(one,["bathPath",89,60,240,160]),false);
}

// Compare the measured work with Q²/(2C) at different switch positions.
// A fixed reading of 8 mN ceases to work after the release point moves.
{
  const fresh=start("parallel-plate-capacitor");
  const recording=S.history(fresh.spec,[["gap",188,118],next]);
  assert.equal(recording.length,3);
  const s=S.frame(fresh.spec,recording.at(-1).state);
  assert(!fresh.controls.has("gap"));
  for (const d0 of [2,2.5,3,3.5,4,4.5,5]) {
    const clip = ["cutClip",64+(d0-2)*48,211];
    const charge = 4 * 4/d0;
    const F = d0===4 ? 0 : (charge**2/(2*(4/4)) - charge**2/(2*(4/d0))) / (4-d0);
    for (const y of [84,90,118,137,149,180]) {
      const balance = ["balance",376,y];
      const ok = d0<4 && Math.abs(Math.round((180-y)/1.2)/10-F)<=.2+1e-9;
      verdict(step(s,clip,balance),ok);
      verdict(step(s,balance,clip),ok);
    }
  }
  verdict(step(s,["cutClip",64,211],["balance",370,84]),true);
  verdict(step(s,["cutClip",64,211],["balance",364,84]),false);
}

// At incidence angle a the return chord is 2 sqrt(r² - (r sin a)²).
// Both signs of incidence are admissible. Reversing charge alone isn't.
{
  const s = step(start("lorentz"), ["force",102,94], ["fire"], next);
  let hits = 0;
  for (const b of [0,1,3,4,5,6,7,13]) for (const dir of [1,-1]) for (let u=-40;u<=40;u+=4) {
    const a = u*Math.PI/180;
    const v = step(s, ["gun",Math.round(102-54*Math.cos(a)),Math.round(55-54*Math.sin(a))],
      ["coil",323+b*10,dir===1?94:149],
      ["catch",Math.round(102-54*Math.cos(a)),Math.round(181+54*Math.sin(a))],["launch"]);
    const r = b ? 315/b : 0, angle = v.state.base[4]*Math.PI/180;
    const chord = 2*Math.sqrt(r*r-(r*Math.sin(angle))**2);
    verdict(v, dir<0 && Math.abs(chord-126)<7);
    hits+=+v.won;
  }
  assert(hits>3);
  // Misaligned return collector does not win even when the ion clears the slit.
  verdict(step(s, ["gun",59,87], ["coil",363,149], ["launch"]), false);
}

// A continuous path and distinct legs have identical crossings. Backtracking
// does not create energy. The same exit speed can hide an overheated brake.
{
  const s = step(start("eddy-current"), ["jaw0",95,80], ["roll",167,110],next);
  const v = step(s, ["course",95,115,240,115,385,170,457,170]);
  verdict(v,true);
  const first = step(s, ["course",95,115]);
  const legs = step(first, ["course",22,60,95,115,240,115], ["course",385,170,457,170]);
  assert(S.same(v.state,legs.state));
  verdict(step(s, ["course",95,170,240,115,385,115]),false);
  verdict(step(s, ["course",95,115,240,170,385,115]),true);
  verdict(step(v, ["retryCourse"]),false);
  for (let a=0;a<=20;a+=4) for (let b=0;b<=20;b+=4) for(let c=0;c<=20;c+=4) {
    const zs=[a,b,c], out = step(s, ["course",95,60+a*5.5,240,60+b*5.5,385,60+c*5.5]);
    let K = 16,peak = 0;
    for(const z of zs) { const after=K*(1-z/40);peak=Math.max(peak,K-after);K=after; }
    verdict(out,peak<=6+1e-9&&Math.abs(K-4.5)<=.1+1e-9);
  }
}

// Each time bin contributes current × duration, with charge carried over
// from the two real nodes. The last steady current cannot erase that debt.
{
  const s = step(start("kirchhoff"), ["a"], ["flow",272,169], next);
  const draw=(p,q,r)=>["pulse",156,172-12*p,212,172-12*q,296,172-12*r];
  let pass=0;
  for (const A of [1,-1]) for (const B of [-1,1]) {
    const setup = step(s, ...(A===1?[]:[["a"]]), ...(B===-1?[]:[["b"]]));
    for(let p=-3;p<=3;p+=.5)for(let q=-3;q<=3;q+=.5)for(const r of [-2,-1,0,2]) {
      const v = step(setup,draw(p,q,r));
      const transfer=5*A+3*B;
      const after=3+.5*(9-3-transfer-p)+.5*(9-3-transfer-q);
      const afterRight=-after+1-7+transfer+r;
      verdict(v,after===0 && afterRight===0);
      pass+=+v.won;
    }
  }
  assert.equal(pass,9);
  // The same mean in the first second gives the same pair of balances
  // even when the hand never pauses at the two sampling instants.
  verdict(step(s, ["b"], ["pulse",141,160,222,160,311,203]),true);
  verdict(step(s, ["b"], draw(-2,-2,-2)),false);
  verdict(step(s, ["b"], ["pulse",156,148,212,172,292,196]),true);
  verdict(step(s, ["b"], ["pulse",156,148,212,172,291,196]),false);
}

// The two LED forward voltages change together. The resistor sees the
// remaining drop. Enumerate both wires and all hot and cold values.
{
  const s=step(start("semiconductor-led"),["sweepLED",366,190,100,190],next,["limit",295,201],["flat1",368,114],next);
  const solutions=[];
  for (const heatFactor of [100,116]) for(let R=20;R<=100;R+=5)for(let U=4600;U<=5500;U+=100) {
    const wire=["wire",70+3*R,heatFactor===100?183:218],supply=["supply",40,45+16*(55-U/100)];
    const v=step(s,wire,supply);
    // Integer inequalities, including the power cap and both inclusive limits.
    const p=U-4400,h=U-4240;
    const ok=p>=9*R&&p<=12*R&&100*h>=9*R*heatFactor&&100*h<=12*R*heatFactor&&h*h<=80*R*heatFactor;
    verdict(v,ok);
    if(ok) {
      solutions.push([heatFactor,R,U]);
      verdict(step(s,supply,wire),true);
      verdict(step(v,["flat1",302,114]),false);
    }
  }
  assert.deepEqual(solutions, [[100,55,4900],[116,50,4900],[116,55,4900],[116,65,5000]]);
}

// Use impedance in rectangular form. High and low half-power runs select
// different interferers and different admissible capacitor positions.
{
  const first=step(start("rlc-resonance"),["level",29,72]);
  const sets=[];
  for(const lo of [true,false]){
    const scan=step(first,["probe",lo?248:324,213],next);
    const pass=[];
    for(let i=0;i<=82;i++)for(let r=2;r<=28;r++){
      const C=(68+i)*1e-8;
      const v=step(scan,["blade",Math.round(236+216*i/82),23],["r",44+12*r,213]);
      const fr=.5/(Math.PI*Math.sqrt(.01*C));
      const power=f=>{
        const angular=2*Math.PI*f;
        const z2=r*r+(.01*angular-1/(angular*C))**2;
        return r*r/z2;
      };
      const ok=fr>=1570&&fr<=1610&&power(lo?1500:1530)>=.5&&power(lo?1680:1650)>=.5&&power(lo?1300:1840)<=.1;
      verdict(v,ok);
      if(ok)pass.push(i+":"+r);
    }
    assert(pass.length>1);sets.push(pass);
  }
  assert.notDeepEqual(...sets);
}

// A force balance with a fixed tare: the two weight readings differ by
// 4 I (10 + L) / 10. Reading as though both arms were 10 cm is not valid.
{
  const s=step(start("current-balance"),["weight",160,61],next);
  let solutions=0;
  for(let leg=2.5;leg<=15;leg+=2.5)for(const dir of [-1,1]){
    const run=step(s,["carriage",240-leg*10,dir>0?210:151]);
    for(let pos=-18;pos<=18;pos++)for (const guess of [1.5,2,2.5,3,3.5,4]){
      const v=step(run,["weight",240+10*pos,61],["caliper",285+30*guess,211]);
      const inferred=10*(pos+8)/(4*(10+leg));
      verdict(v,dir===1&&inferred===3&&guess===inferred);
      solutions+=+v.won;
    }
  }
  assert.equal(solutions,4);
}

// Check the field at the sensor via a unit direction and dot product.
// A reflected magnet usually fails. A half turn about the sensor succeeds.
{
  // Separate a 25 µT field that is not north from a much weaker field
  // that is north. The compass mark is not the coil direction.
  const initial=start("compass-field");
  const first=step(initial,["pad",357,99]);
  const middle=step(first,next);
  const second=step(middle,["pad",303,117]);
  for(const q of [first,middle]) assert.match(q.reading,/36\.9°.*25 μT.*E 15 \/ N 20 μT/);
  assert.match(second.reading,/0°.*15 μT.*E 0 \/ N 15 μT/);
  for(let a=-4;a<=4;a++)for(let b=-4;b<=4;b++){
    const E=15+a*5,N=15+b*5,B=Math.hypot(E,N);
    const v=step(initial,["pad",357+18*a,117-18*b]);
    assert(v.reading.includes("E "+E+" / N "+N+" μT"),v.reading);
    assert(Math.abs(Number(v.reading.match(/B = ([\d.]+)/)[1])-B)<=0.011);
    if(B===0) assert(v.reading.includes("θ = –"));
  }
  const s=step(start("compass-field"),["pad",357,99],next,["pad",303,117],next,["bearing",74,71]);
  const sites=[];
  for(let x=-4;x<=4;x+=.5)for(let y=-4;y<=4;y+=.5) {
    const v=step(s,["trimMagnet",357+18*x,117-18*y]),r=Math.sqrt(x*x+y*y);
    if(r<2){assert(S.same(v.state,s.state));continue;}
    const nx=-x/r,ny=-y/r;
    const E=15+848/r**3*(3*ny*nx),N=15+848/r**3*(3*ny*ny-1);
    const ok=N>0&&Math.abs(E)<=Math.tan(3*Math.PI/180)*N&&E*E+N*N>=24**2&&E*E+N*N<=26**2;
    verdict(v,ok);
    if(ok){sites.push([x,y]);verdict(step(v,["bearing",143,36]),false);}
  }
  assert.deepEqual(sites,[[-2.5,3.5],[2.5,-3.5]]);
}

// V₂ = −M ΔI / Δt. Times, the upper current limit, and the quiet interval
// are all checked against the two independent, nonzero ramps.
{
  const s=step(start("mutual-induction"),["peak",107,127],next,["peak",169,49],next);
  const pass=[];
  for(let M=2;M<=8;M+=2)for(let amp=.5;amp<=4;amp+=.5)for(let d=1;d<8;d++)for(let e=d;e<8;e++){
    const x=t=>Math.round(45+23.25*t),y=Math.round(205-39*amp);
    const v=step(s,["link",386-15*(M-4),47],["plateau",x(d),y,x(e),y]);
    const rise=d/2,pause=(e-d)/2,fall=4-e/2;
    const neg=-M*amp/rise,pos=M*amp/fall;
    assert(Math.abs(rise*neg+fall*pos)<1e-10);
    verdict(v,amp<=2&&rise===2&&pause===1&&fall===1&&neg===-6&&pos===12);
    if(v.won)pass.push([M,amp]);
  }
  assert.deepEqual(pass,[[6,2],[8,1.5]]);
  verdict(step(s,["plateau",185,147,138,147],["link",326,47]),true);
  verdict(step(s,["plateau",138,127,185,148],["link",356,47]),false);
}

// Numerically integrate the schematic X-ray spectrum on the indicated
// window. The total for a cutoff l is l/2, including the unplotted tail.
{
  const s=step(start("x-ray-tube"),["kv",98,202],["ma",430,140],next,["ma",430,90],["kv",226,202]);
  const fraction=(l,lo,hi)=>{
    let area=0;
    const width=(hi-lo)/192;
    for(let i=0;i<192;i++){
      const lambda=lo+(i+.5)*width;
      if(lambda>l)area+=(l/lambda)**2*(1-l/lambda)*width;
    }
    return area/(l/2);
  };
  let solutions=0;
  for(let x=35;x<=115;x++)for(let w=1;w<=20;w++) {
    const v=step(s,["film",Math.round(42+2.37*x),143-5*w]);
    const p=fraction(62,x-w,x+w),q=fraction(31,x-w,x+w);
    verdict(v,p<=.01&&q>=.2);
    solutions+=+v.won;
  }
  assert(solutions>5);
  const ok=step(s,["film",153,78]);
  verdict(ok,true);
  verdict(step(ok,["ma",430,115]),false);
  verdict(step(ok,["film",153,138]),false); // Sits on the peak, too narrow.
  verdict(step(ok,["film",196,53]),false); // Overlaps with the old spectrum.
}

// Independent forward convolution of candidate successes, including the
// zero-event outcome. Compare the quantitative reading for all 9³ triples.
{
  const initial=start("nuclear-chain-reaction");
  const legacy=[["gate0",164,152],["gate1",286,56],next];
  for(const a of legacy.slice(0,2))assert.equal(S.act(initial,a),null);
  const transcript=S.history(initial.spec,legacy);
  assert.equal(transcript.length,4);
  const s=S.frame(initial.spec,transcript.at(-1).state);
  assert(s.archive); // Edition metadata is checked with instruments.js in em-branch-lattice-test.
  const paired=step(initial,["tile0",120,140],["tile1",420,38],next);
  assert(!paired.archive);
  const pass=[];
  const binomial=(n,p)=>{
    let row=[1];
    for(let j=0;j<n;j++)row=Array.from({length:j+2},(_,k)=>(row[k]||0)*(1-p)+(row[k-1]||0)*p);
    return row;
  };
  const table=Array.from({length:9},(_,z)=>Array.from({length:17},(_,n)=>binomial(2*n,z/8)));
  const nextGen=(dist,gate)=>{
    const next=Array(2*dist.length-1).fill(0);
    for(let n=0;n<dist.length;n++)for(const [m,p]of table[gate][n].entries())next[m]+=dist[n]*p;
    return next;
  };
  for(let i=0;i<=8;i++)for(let j=0;j<=8;j++)for(let k=0;k<=8;k++){
    const v=step(s,["sweep",164,184-16*i,286,184-16*j,408,184-16*k]);
    let dist=[0,0,0,0,1],mean,total=0;
    for(const gate of [i,j,k]){
      dist=nextGen(dist,gate);
      mean=dist.reduce((sum,p,n)=>sum+p*n,0); total+=mean;
    }
    const percent=Number(v.reading.match(/([\d.]+)%$/)[1]);
    assert(Math.abs(percent-100*(1-dist[0]))<.0050001);
    verdict(v,Math.abs(mean-3)<1e-10&&total<=15+1e-10&&1-dist[0]>=.93);
    // The equal-probability brush still visits every old setting.
    const twin=step(paired,["twin",134,160-13*i,270,160-13*j,406,160-13*k]);
    assert.deepEqual([...twin.state.base],[i,j,k,i,j,k]);
    verdict(twin,v.won);
    assert.equal(Number(twin.reading.match(/([\d.]+)%$/)[1]),percent);
    if(v.won)pass.push([i,j,k]);
  }
  assert.deepEqual(pass,[[6,4,2]]);
  const early=step(s,["card1",286,88]);
  verdict(early,false);
  verdict(step(early,["card0",408,152]),true);
  verdict(step(s,["card0",164,88],["card1",286,120],["card2",408,152]),true);
}

// Integrate the sampled voltage directly over every pair of angles,
// including sectors that cross the zero-angle index or have no width.
{
  const s=step(start("ac-generator"),["rotor",120,200],["volts"],["mag"],next);
  const pick=(name,n,r)=>[name,Math.round(120+r*Math.cos(n*Math.PI/12)),Math.round(120-r*Math.sin(n*Math.PI/12))];
  const valid=[];
  for(let a=0;a<24;a++)for(let b=0;b<24;b++){
    const v=step(s,pick("end",b,48),pick("begin",a,96));
    const sweep=(24+b-a)%24*Math.PI/12;
    let mean=0;
    for(let i=0;i<480;i++)mean+=Math.sin(Math.PI*a/12+sweep*(i+.5)/480)/480;
    verdict(v,mean*sweep>=1.5&&mean>=.82);
    if(v.won)valid.push([a*15,b*15]);
  }
  assert.deepEqual(valid,[[30,135],[30,150],[45,150]]);
}

// AC tap magnitudes are differences in turns divided by turns per volt.
// Rotating the common lead can brighten one lamp while dimming the other.
{
  const s=step(start("transformer"),["outA",316,111],["outB",410,111],["checkAB"],next,["outA",316,35],["outB",410,149],next);
  const valid=[];
  for(let a=0;a<=8;a++)for(let b=0;b<=8;b++)for(let c=0;c<=8;c++){
    const v=step(s,["lampB",421,187-18*b],["lampA",297,187-18*a],["return",359,187-18*c]);
    const read=(x,y)=>24*Math.abs((x-y)*15)/240;
    verdict(v,read(a,c)===6&&read(b,c)===9);
    assert(v.reading.includes("AB "+read(a,b)+" V"));
    if(v.won)valid.push([a,b,c]);
  }
  assert.deepEqual(valid,[[2,0,6],[3,1,7],[4,2,8],[4,6,0],[5,7,1],[6,8,2]]);
}

// A/z alone has isobars with the same charge. The previously measured
// electron count disambiguates the particles, in either assignment order.
{
  const s=step(start("atom-structure"),["nuclide",396,94],["e",342,216],next);
  const grid=(z,n)=>["nuclide",288+18*(n-7),154-15*(z-7)];
  const match=(which)=>["assign",60+102*which,217];
  for(let z=7;z<=16;z++)for(let n=7;n<=16;n++)for(let e=7;e<=16;e++)for(let j=0;j<2;j++){
    const v=step(s,grid(z,n),["e",288+18*(e-7),216],match(j));
    const ok=z===12&&n===12+j&&e===10;
    verdict(v,false);
    assert.equal(v.state.base[3],ok?1<<j:0);
    assert(!v.legacyControls.has("store")&&!v.legacyControls.has("p")&&!v.legacyControls.has("n"));
    if(ok){
      verdict(step(v,match(j)),false);
      verdict(step(v,grid(12,13-j),match(1-j)),true);
    }
  }
}

console.log(Object.keys(previous).length, "EM instruments,", checks, "independent verdicts,", bindings, "spatial controls");
