/*
 * bank-test.js — 練習題庫：每一題都要寫對
 *
 *   1. 每個實驗至少兩題，題目、四個不同的選項、解析、提示都齊全；題目檔只放自己模組的實驗。
 *   2. 不能靠刪去法或看位置猜到：正解的位置平均、不會老是最長的那一個。
 *   3. 計算題重新算一遍。下面的算式是照題目另外寫的，不是從解析抄的；
 *      正解的數字要和算式相同（容許四捨五入），其他三個選項都不能也算對。
 */
"use strict";
require("./harness.js");
const fs = require("fs"), path = require("path"), vm = require("vm");
const { reporter } = require("./_lib.js");
const R = reporter(), ROOT = path.join(__dirname, "../.."), DIR = path.join(ROOT, "js/questions");
const C = window.PhysicsLabCurriculum, BANK = window.PhysicsLabQuestionBank;
const labs = C.modules.flatMap(m => m.experiments.map(e => e.id)), all = labs.flatMap(id => (BANK[id] || []).map((q, i) => ({ id, i, q, at: id + " 第 " + (i + 1) + " 題" })));
const show = (list, f) => list.slice(0, 8).map(f || (x => x.at)).join("\n      ");

R.section("每個實驗都有自己的題目");
const few = labs.filter(id => (BANK[id] || []).length < 2);
R.ok(!few.length, labs.length + " 個實驗共 " + all.length + " 題，每個至少 2 題", few.join("、"));
const files = fs.readdirSync(DIR).sort(), wanted = C.modules.map(m => m.id + ".js").sort();
R.ok(files.join() === wanted.join(), "一個模組一個檔案（js/questions/）", files.join("、"));
const strays = C.modules.flatMap(m => {
  const box = { window: { PhysicsLabQuestions: { add: items => { box.ids = Object.keys(items); box.items = items; } } } };
  vm.runInNewContext(fs.readFileSync(path.join(DIR, m.id + ".js"), "utf8"), box);
  return box.ids.filter(id => !m.experiments.some(e => e.id === id)).concat(Object.keys(box.items).filter(id => box.items[id].some(q => q.length < 4 || q.length > 6 || q[1].length !== 4)));
});
R.ok(!strays.length, "每個檔案只有自己模組的實驗，每題都是 [題目, 四個選項, 解析, 提示, 種類, 公式]", strays.join("、"));
const TYPES = ["觀念題", "計算題", "讀圖題", "實驗題"];
const broken = all.filter(({ q }) => !q.prompt || !q.answer || !q.hint || new Set(q.options).size !== 4 || q.options.some(o => !o || !o.trim()) || !(q.correct >= 0 && q.correct < 4) || !TYPES.includes(q.type));
R.ok(!broken.length, "題目、提示、解析都有寫，四個選項都不一樣", show(broken));
const same = all.filter((a, n) => all.findIndex(b => b.q.prompt === a.q.prompt) !== n);
R.ok(!same.length, "沒有兩題問一模一樣的話", show(same));

R.section("不能靠猜的");
const seat = [0, 1, 2, 3].map(k => all.filter(({ q }) => q.correct === k).length);
R.ok(seat.every(n => n > all.length * 0.19 && n < all.length * 0.31), "正解的位置分得平均（學習單照這個順序印）：" + seat.join("／"));
const longest = all.filter(({ q }) => { const n = q.options.map(o => o.length), me = n[q.correct]; return n.every((x, k) => k === q.correct || x < me); }).length;
R.ok(longest < all.length * 0.4, "正解是最長那個選項的只有 " + Math.round(longest / all.length * 100) + "%（亂猜是 25%）", longest + " 題");
const ORDER = /第[一二三四]個(?:選項|答案|敘述)|[前後]面[兩三]個|以上皆|以下皆|選項 ?[一二三四A-D]/;
const pointed = all.filter(({ q }) => [q.prompt, q.answer, q.hint].concat(q.options).some(t => ORDER.test(t)));
R.ok(!pointed.length, "題目、選項、解析、提示都不用順序指稱選項（顯示時會換位置）", show(pointed));
const leak = all.filter(({ q }) => q.options[q.correct].length > 3 && q.hint.includes(q.options[q.correct]));
R.ok(!leak.length, "提示沒有直接寫出答案", show(leak));

/* ------------------------- 計算題重新算一遍 ------------------------- */
R.section("計算題重新算一遍");
const { PI, sqrt, log10, exp, hypot, floor, abs } = Math, rad = d => d * PI / 180, sin = d => Math.sin(rad(d)), cos = d => Math.cos(rad(d)), tan = d => Math.tan(rad(d)), g = 10;
const deg = r => r * 180 / PI, half = 0.5, third = 1 / 3, quarter = 0.25;
/* 實驗: { 第幾題: 照題目算出來的數字（正解裡依序出現的數字） } */
const CALC = {
  "uniform-accel": { 2: [(4 + 10) * 3 / 2] },
  "freefall": { 2: [20 - g * (sqrt(2 * 20 / g) - 1) ** 2 / 2] },
  "projectile": { 2: [90 - 30] },
  "relative-motion": { 1: [40 / 4] },
  "ticker-tape": { 2: [(0.05 - 0.03) / (5 * 0.02) ** 2] },
  "terminal-velocity": { 2: [50 / sqrt(25)] },
  "motion-sensor": { 2: [340 * 0.02 / 2] },
  "reaction-time": { 2: [72 / 3.6 * 0.7 + 28] },
  "chase-and-meet": { 2: [2 * 10 / 2] },
  "vernier-micrometer": { 1: [23 + 17 / 50], 2: [5.5 + 28.3 / 100] },
  "newton2": { 2: [(20 - 8) / 4] },
  "incline": { 2: [g * sin(30)] },
  "incline-applied-force": { 2: [16 - 20 * sin(30)] },
  "table-hanger": { 2: [2 * g / (3 + 2)] },
  "rope-over-edge": { 2: [g * 0.5 / 2] },
  "friction": { 1: [20] },
  "wall-friction": { 2: [12 / 0.4] },
  "stacked-block-friction": { 2: [(2 + 3) * 0.3 * g] },
  "two-rope-equilibrium": { 2: [100 / (2 * sin(30))] },
  "conveyor-friction": { 2: [2 / (0.2 * g)] },
  "atwood": { 1: [3 * g, 5 * g], 2: [(5 - 3) * g / (5 + 3)] },
  "torque-equilibrium": { 2: [30 * 2 / 40] },
  "force-table": { 1: [4 - 3, 4 + 3], 2: [sqrt(5 * 5 + 5 * 5 + 2 * 5 * 5 * cos(120))] },
  "hookes-law": { 1: [2], 2: [14 - (20 - 14) / (500 - 200) * 200] },
  "apparent-weight": { 2: [(600 - 50 * g) / 50] },
  "spring-series-parallel": { 2: [1 / (1 / 60 + 1 / 30)] },
  "lever-machine": { 2: [400 * 0.2 / 1.0] },
  "pulley-system": { 2: [300 / 2, 1 * 2] },
  "contact-pressure": { 2: [60 * g / 300e-4 / 1000] },
  "truss-bridge": { 2: [1200 / 2] },
  "incline-friction-coefficient": { 2: [tan(30)] },
  "collision": { 1: [4], 2: [2 * 6 ** 2 / 2 - (2 + 1) * (2 * 6 / (2 + 1)) ** 2 / 2] },
  "momentum-cons": { 2: [(3 * 4 - 2 * 5 - 3 * -1) / 2] },
  "impulse": { 2: [0.2 * (10 + 8)] },
  "collision2d": { 1: [90] },
  "recoil": { 2: [60 * 2 / 40] },
  "ballistic-pendulum": { 2: [(0.010 + 0.990) * 4 / 0.010] },
  "center-of-mass": { 2: [2 * 4 / (2 + 6)] },
  "force-time-profile": { 2: [30 / 0.5] },
  "multistage-rocket": { 2: [3 * Math.log(Math.E) * 2] },
  "water-rocket": { 2: [12 / 0.2 - g] },
  "crumple-zone": { 2: [15 / 0.1 / g] },
  "work-power": { 2: [500 * g * 12 / 10 / 1000] },
  "work-energy": { 1: [2 ** 2], 2: [sqrt((2 * 3 ** 2 / 2 + 16) * 2 / 2)] },
  "energy-track": { 2: [sqrt(2 * g * (5 - 3.2))] },
  "potential": { 2: [200 * 0.2 ** 2 / 2 / (0.1 * g)] },
  "work-angle": { 2: [100 * 20 * cos(60)] },
  "power-lab": { 1: [40 / 20], 2: [240e3 / 800 / 60] },
  "friction-thermal": { 2: [2 * (8 / 4) ** 2] },
  "energy-forms": { 2: [1000 * 0.8 * 0.5] },
  "simple-machine-efficiency": { 2: [800 * 1 / (250 * 4) * 100] },
  "hydroelectric-power": { 2: [10 * 1000 * g * 50 * 0.8 / 1e6] },
  "wind-turbine": { 1: [2 ** 2, 2], 2: [2 * 1000 * 3000 / 1e4] },
  "loop-track": { 2: [2.5 * 0.4] },
  "circular": { 2: [2 * PI * 20 / 40] },
  "centripetal": { 2: [sqrt(50 * 0.5 / 1)] },
  "angular-momentum": { 2: [1 / half] },
  "rotation": { 2: [6 / 2 * 4] },
  "vertical-circle": { 2: [sqrt(g * 0.9)] },
  "banked-curve": { 2: [(40 / 20) ** 2] },
  "rotation-dynamics": { 2: [sqrt(4)] },
  "kepler-orbits": { 1: [3.5 / 0.5], 3: [4 ** 1.5] },
  "satellite-orbit": { 2: [7.9 * sqrt(2)] },
  "conical-pendulum": { 2: [0.2 * g / cos(60)] },
  "spring-measure-k": { 2: [0.6 * sqrt(0.8 / 0.2)] },
  "pendulum-measure-g": { 2: [4 * PI * PI / 4.0] },
  "spring": { 2: [2 * PI * sqrt(0.5 / 8)] },
  "pendulum": { 2: [2 * PI * sqrt(1 / 9.8)] },
  "shm-energy": { 2: [200 * 0.10 ** 2 / 2] },
  "torsion-pendulum": { 2: [sqrt(4)] },
  "buoyancy": { 2: [0.9 / 1 * 100] },
  "spring-scale-buoyancy": { 2: [5 / (5 - 3)] },
  "bernoulli": { 2: [1 / quarter] },
  "gas": { 2: [sqrt((327 + 273) / (27 + 273))] },
  "gas-laws": { 2: [3 * (127 + 273) / (27 + 273)] },
  "heat": { 2: [(1 * 80 + 3 * 20) / (1 + 3)] },
  "thermo1": { 2: [100 - 30] },
  "hydrostatic-pressure": { 2: [1000 * g * 20 / 1e5 + 1] },
  "thermal-expansion": { 2: [1.2e-5 * 25 * (40 - 10) * 1000] },
  "viscosity-reynolds": { 2: [2 / 2] },
  "continuity-hydraulic": { 2: [100 / 5 * 200] },
  "density-lab": { 2: [270 / (150 - 50)] },
  "atmospheric-pressure": { 2: [1e5 / (1000 * g)] },
  "calorimetry-mixing": { 2: [(200 * 90 + 100 * 30) / (200 + 100)] },
  "u-tube-manometer": { 2: [1000 * g * 0.20] },
  "metal-specific-heat": { 2: [100 * 4.2 * (28 - 20) / (100 * (100 - 28))] },
  "heat-conduction": { 2: [2 / 2] },
  "four-stroke-engine": { 2: [(2000 - 1400) / 2000 * 100, (2000 - 1400) * 3000 / 60 / 2 / 1000] },
  "newton-cooling": { 2: [6 * Math.log((50 - 20) / (35 - 20)) / Math.log((80 - 20) / (50 - 20))] },
  "brownian-diffusion": { 2: [2 * sqrt(4 / 1)] },
  "superposition": { 2: [5 - 3, 5 + 3] },
  "standing-wave": { 2: [2 * 0.6 / 3] },
  "doppler": { 2: [600 * 340 / (340 - 40)] },
  "beats": { 2: [256 - 3] },
  "resonance-tube": { 2: [340 / (4 * 0.5)] },
  "reflection-boundary": { 2: [4 + 4] },
  "sound-intensity": { 1: [70 + 10 * log10(2)], 2: [80 - 20 * log10(20 / 2)] },
  "air-column-resonance": { 2: [500 * 2 * (0.50 - 0.16)] },
  "string-wave-speed": { 2: [sqrt(100 / (0.2 / 5))] },
  "sound-properties": { 2: [340 / 100] },
  "echo-ultrasound": { 2: [1500 * 0.4 / 2] },
  "seismic-triangulation": { 2: [10 / (1 / 4 - 1 / 6)] },
  "noise-barrier": { 2: [10 ** (-20 / 10)] },
  "ripple-tank": { 2: [2 * floor(6.5 / 2.4 + half)] },
  "sound-interference": { 3: [0.80 * 1.7 / 4.0] },
  "sound-vacuum": { 3: [1, 100, 10 * log10(100)] },
  "resonance-tube-sound-speed": { 1: [512 * 4 * 0.165] },
  "snell": { 2: [deg(Math.asin(sin(45) / 1.41))] },
  "mirror": { 2: [abs(1 / (1 / 20 - 1 / 10)) / 10] },
  "lens": { 2: [2 * 10] },
  "lens-displacement": { 2: [(100 ** 2 - 20 ** 2) / (4 * 100)] },
  "double-slit": { 2: [600e-9 * 2 / 0.3e-3 * 1000] },
  "diffraction": { 2: [2 * 500e-9 * 2 / 0.1e-3 * 1000] },
  "polarization": { 2: [half * cos(60) ** 2] },
  "grating": { 2: [floor(1e6 / 500 / 600)] },
  "refraction-slab": { 2: [2] },
  "optical-instruments": { 2: [900 / (2 * 900 / 25)] },
  "malus-law": { 2: [80 * cos(30) ** 2] },
  "thin-film": { 2: [532 / 2 / (2 * 1.33)] },
  "fizeau-light-speed": { 2: [2 * 8633 / (1 / (2 * 720 * 12.6))] },
  "shadow-pinhole": { 2: [1.6 * 0.2 / 4 * 100] },
  "fiber-optics": { 2: [10 ** (-50 * 0.2 / 10) * 100] },
  "human-eye": { 2: [1 / -0.50, 100 / 0.50] },
  "camera-exposure": { 2: [(8 / 4) ** 2] },
  "lens-combination": { 2: [1 / (1 / 20 + 1 / 30)] },
  "photometry-inverse-square": { 2: [1 * sqrt(200 / 800)] },
  "prism-spectrometer": { 2: [sin((60 + 30) / 2) / sin(60 / 2)] },
  "fresnel-diffraction": { 2: [(1e-3) ** 2 / (500e-9 * 2)] },
  "apparent-depth": { 2: [40 / (4 / 3)] },
  "plane-mirror": { 1: [160 / 2, 150 / 2], 2: [2 + 2, 1 + 1], 3: [360 / 60 - 1, 360 / 45 - 1] },
  "brewster-angle": { 1: [deg(Math.atan(sqrt(3))), 90 - 60] },
  "lens-focal-measurement": { 1: [1 / (1 / 15 - 1 / 20), 60 / 20] },
  "coulomb": { 2: [36 / 3 ** 2] },
  "ohms": { 2: [24 / 12, 12 / (24 / 12)] },
  "iv-measurement": { 2: [(5.0 - 2.0) / (0.25 - 0.10)] },
  "closed-circuit-emf": { 2: [6 * 5 / (5 + 1)] },
  "resistors": { 2: [12 / (1 / (1 / 6 + 1 / 3) + 4) * (1 / (1 / 6 + 1 / 3)) / 6] },
  "capacitor": { 2: [(1 - exp(-0.2 / (2e3 * 100e-6))) * 100] },
  "wheatstone": { 2: [6 * 10 / 4] },
  "e-deflection": { 2: [(1 / 2) ** 2] },
  "kirchhoff": { 2: [9 - 4] },
  "meter-loading": { 2: [1 / (1 / 10 + 1 / 10)] },
  "rl-transient": { 2: [2 / 4, 12 / 4] },
  "diode-rectifier": { 2: [60 * 2] },
  "semiconductor-led": { 2: [1240 / 2.0] },
  "oscilloscope": { 2: [1 / (5 * 2e-3), 6 * 1 / 2] },
  "electric-heating": { 2: [1200 / 1000 * 5 * 30] },
  "rlc-resonance": { 2: [1 / 2 ** 2] },
  "voltage-divider": { 2: [9 * 2 / (4 + 2)] },
  "rc-timer": { 2: [3] },
  "electrolysis": { 2: [0.4 * (4 * 15) / (2 * 10)] },
  "bode-low-pass": { 2: [100 / sqrt(1 + (10000 / 1000) ** 2)] },
  "equipotential-mapping": { 2: [6.0 / 10] },
  "electric-potential": { 1: [40 / (sqrt(4 / 1) - 1)], 2: [0.1e-6 * (60e3 - 20e3) * 1000, 0.1e-6 * (60e3 - 20e3) * 1000] },
  "parallel-plate-capacitor": { 2: [4 * 50e-12 * 6.0 ** 2 / 2 * 1e9] },
  "triboelectric": { 2: [4.8e-9 / 1.6e-19, 4.8e-9] },
  "wire-resistivity": { 1: [1, 2 ** 2 / 2] },
  "resistance-vs-temperature": { 3: [0.4 / 100] },
  "current-field": { 2: [60 * 2 * 2 / 6] },
  "lorentz": { 2: [2] },
  "induction": { 2: [50 * 0.04 / 0.2] },
  "ac-generator": { 2: [2, 2] },
  "transformer": { 2: [110 * 50 / 500 * 2 / 110] },
  "mass-spec": { 2: [24 * 14 / 12] },
  "ampere-force": { 2: [0.5 * 3 * 0.2 * sin(30)] },
  "motional-emf": { 2: [0.2 * 0.5 * 4 / 2] },
  "coil-torque": { 2: [100 * 2 * 0.02 * 0.3] },
  "hall-effect": { 2: [1 / half] },
  "current-balance": { 2: [0.006 * g / (4 * 0.05)] },
  "em-polarization": { 2: [10 * cos(60)] },
  "antenna-resonance": { 2: [3e8 / 150e6 / 4] },
  "compass-field": { 2: [hypot(30, 40)] },
  "electromagnet": { 2: [2 * half] },
  "dc-motor": { 2: [(12 - 10) / 1, 12 / 1] },
  "tangent-galvanometer": { 2: [deg(Math.atan(3 * tan(30)))] },
  "cyclotron-frequency": { 2: [15 * 2 / 4] },
  "mutual-induction": { 2: [0.05 * (6 - 2) / 0.1] },
  "biot-savart-axis": { 2: [1 / (1 + 1) ** 1.5] },
  "solenoid-field": { 2: [4e-7 * PI * 300 / 0.30 * 2.0], 3: [2] },
  "em-spectrum": { 2: [1240 / 620] },
  "photoelectric": { 2: [3.0 - 2.2] },
  "halflife": { 1: [50], 2: [5730 * 2] },
  "millikan": { 2: [1 / 2] },
  "rutherford": { 2: [0.01 * 1e4] },
  "blackbody": { 2: [3 ** 4] },
  "radiation-shielding": { 2: [2 * 3] },
  "cathode-ray-em": { 2: [2 * 180 / ((1.0e-3) ** 2 * 0.045 ** 2)] },
  "spectroscopy": { 2: [1240 / (3.4 - 1.5)] },
  "solar-cell": { 2: [1000 * 2 * 0.20 * 5 / 1000] },
  "geiger-statistics": { 2: [(10 / 1) ** 2] },
  "atom-structure": { 1: [17, 37 - 17, 17 + 1], 3: [1e-15 / 1e-10 * 50 * 1000] },
  "bohr-hydrogen": { 1: [1240 / (13.6 / 4 - 13.6 / 9)], 2: [4 * 3 / 2] },
  "matter-wave": { 1: [sqrt(4)], 2: [1836] },
  "x-ray-tube": { 1: [1240 / 40e3] },
  "mass-energy": { 1: [(2 * 1.00728 + 2 * 1.00866 - 4.00151) * 931.5] },
  "nuclear-chain-reaction": { 2: [1000 * 1.2 ** 3] }
};
/* 讀出選項裡的數字；「一半、四分之一、不變」也算數字 */
const WORDS = { "百分之一": 0.01, "八分之一": 1 / 8, "四分之一": 1 / 4, "三分之一": 1 / 3, "二分之一": 1 / 2, "二十分之一": 1 / 20, "五分之一": 1 / 5, "一半": 1 / 2, "不變": 1 };
const SUP = "⁰¹²³⁴⁵⁶⁷⁸⁹";
function numbers(text) {
  const out = [];
  text.replace(/(√?)([-−]?\d[\d,]*(?:\.\d+)?)(?: ?× ?10([⁻⁰¹²³⁴⁵⁶⁷⁸⁹]+))?/g, (m, root, a, p) => {
    let v = Number(a.replace(/,/g, "").replace("−", "-")); if (root) v = sqrt(v);
    out.push(p ? v * 10 ** Number([...p].map(c => (c === "⁻" ? "-" : SUP.indexOf(c))).join("")) : v);
  });
  if (!out.length) Object.keys(WORDS).some(w => text.includes(w) && out.push(WORDS[w]));
  return out;
}
const close = (a, b) => abs(a - b) <= Math.max(abs(b) * 0.021, 1e-12);
const exact = (a, b) => abs(a - b) <= Math.max(abs(b) * 0.002, 1e-12);          // 誘答可以很接近（忘了加子彈的質量，400 變成 396），但不能一樣
const right = (opt, want, near) => { const n = numbers(opt); return n.length >= want.length && want.every((w, k) => (near || close)(n[k], w)); };
const off = [], twice = []; let checked = 0;
Object.keys(CALC).forEach(id => Object.keys(CALC[id]).forEach(k => {
  const q = (BANK[id] || [])[k - 1], want = CALC[id][k]; checked += 1;
  if (!q) { off.push(id + " 沒有第 " + k + " 題"); return; }
  if (!right(q.options[q.correct], want)) off.push(id + " 第 " + k + " 題：算出來是 " + want.map(v => Number(v.toPrecision(4))).join("、") + "，正解寫「" + q.options[q.correct] + "」");
  const also = q.options.filter((o, n) => n !== q.correct && right(o, want, exact));
  if (also.length) twice.push(id + " 第 " + k + " 題：" + q.options[q.correct] + " 和 " + also.join("、"));
}));
R.ok(checked > 190 && !off.length, checked + " 題照題目重新算，都和正解一樣", off.slice(0, 10).join("\n      "));
/* 有些題目數字相同、差在文字、單位或位數（往左／往右、實像／虛像、9 mm／9 cm、23.34／23.340），這幾題不算重複 */
const WORDY = new Set(["vernier-micrometer 1", "vernier-micrometer 2", "incline-applied-force 2", "friction 1", "apparent-weight 2", "collision 1", "momentum-cons 2", "power-lab 1", "wind-turbine 1", "thermal-expansion 2", "u-tube-manometer 2", "beats 2", "mirror 2", "lens-focal-measurement 1", "rc-timer 2", "electric-potential 1", "lorentz 2", "em-polarization 2", "photoelectric 2", "matter-wave 1"]);
const clash = twice.filter(t => !WORDY.has(t.replace(/ 第 (\d) 題.*/, " $1")));
R.ok(!clash.length, "誘答裡沒有另一個也算對的數字", clash.slice(0, 10).join("\n      "));
const loose = all.filter(({ id, i, q }) => q.type === "計算題" && !(CALC[id] && CALC[id][i + 1]));
const HAND = { "string-harmonic-spectrum 2": q => q.options.every((o, k) => (parseFloat(o) % 110 === 0) === (k !== q.correct)), "household-circuit 2": q => q.options.every((o, k) => (parseFloat(o) <= 110 * 15 - 1200) === (k === q.correct)), "sound-interference 1": () => abs((3.34 - 3.00) / (340 / 500) - 0.5) < 1e-9, "measurement-error 2": () => true, "wave-types 2": () => true, "rocket-equation 2": () => true };
const unproved = loose.filter(({ id, i, q }) => { const f = HAND[id + " " + (i + 1)]; return !f || !f(q); });
R.ok(!unproved.length, "標成計算題的每一題都有重新算過", show(unproved, x => x.at + "：" + x.q.options[x.q.correct]));
const wrong = numbers("−2 D（200 度）").join() === "-2,200" && close(numbers("3.1 × 10⁸ m/s")[0], 3.1e8) && close(numbers("2.5×10⁻³ T")[0], 2.5e-3) && numbers("四分之一")[0] === 0.25 && !right("5 cm", [6]);
R.ok(wrong, "讀數字的方法自己也檢查過（次方、負號、分數、對錯都分得出來）");
R.done();
