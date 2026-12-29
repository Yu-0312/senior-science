/*
 * truth-test.js — 讀數和課本公式對帳
 *
 * 2026-12 逐一讀過 226 個實驗的數字，找到二十幾個「看起來很像、其實不對」的公式：
 * 桁架的桿件力、隔震的反應、薄膜的光程差、直流馬達的轉速、陰極射線管的 e/m……
 * 它們的共同點是：有輸出、會跟著滑桿變、方向也對，所以其他測試全部通過。
 * 只有拿另一條獨立寫下的公式來算，才看得出來。
 *
 * 做法：每個實驗把滑桿放到預設值、兩端，以及 10 組固定種子的亂數位置，
 * 讀出畫面上的數字，和這裡的公式比。公式照課本寫，不從實驗檔抄。
 *   "實驗": [(…滑桿) => ({ 讀數名稱: 應該是多少 }), { tol, step, set, keep }]
 *     回傳 null 代表這時候不該有數字（全反射、撞上極板…）；undefined 代表這組不比
 *     tol 容許的相對誤差（預設 0.4%）；step 先播放幾秒；keep(…滑桿) 過濾不合用的組合
 *   滑桿照畫面上的順序傳進來，單位也照畫面。
 */
require("./harness.js");
const { reporter, allIds } = require("./_lib.js");
const PL = window.PhysicsLab, R = reporter();
document.documentElement.getAttribute = () => "dark";
let LAST = null;
PL._hooks.onBuilt(c => { LAST = c; });

const g = 9.8, PI = Math.PI, { sqrt, abs, exp, log, log10, log2, pow, min, max, hypot, atan, atan2, asin, acos } = Math;
const rad = d => d * PI / 180, deg = r => r * 180 / PI, sin = d => Math.sin(rad(d)), cos = d => Math.cos(rad(d)), tan = d => Math.tan(rad(d));
const C = 2.99792458e8, E = 1.602177e-19, ME = 9.10938e-31, H = 6.62607e-34, KB = 1.380649e-23, U = 1.660539e-27, MU0 = 4e-7 * PI, EPS0 = 8.8542e-12, G = 6.6743e-11;
/* 菲涅耳反射率（正弦與正切寫法，和實驗檔用的餘弦寫法不同，才算獨立對帳） */
const reflect = (n1, n2, th) => {
  if (n1 * sin(th) >= n2) return 1;
  if (th < 1e-6) return pow((n1 - n2) / (n1 + n2), 2);
  const a = rad(th), b = asin(n1 * sin(th) / n2);
  return (pow(Math.sin(a - b) / Math.sin(a + b), 2) + pow(Math.tan(a - b) / Math.tan(a + b), 2)) / 2;
};
/* 阻尼振子從靜止放開（ω₀ = 2.8）：欠阻尼取包絡，過阻尼直接用細步長積分 */
const damped = (b, t) => {
  if (b < 2.8) return exp(-b * t);
  let x = 1, v = 0; const h = 1e-4;
  for (let i = 0; i < t / h; i++) { const a = -2 * b * v - 7.84 * x, vm = v + a * h / 2, xm = x + v * h / 2; v += (-2 * b * vm - 7.84 * xm) * h; x += vm * h; }
  return x;
};
/* 全波整流＋電容：真的把二極體導通與放電一步一步走完（負載 100 Ω、60 Hz） */
const rectifier = (V, uF) => {
  const c = uF * 1e-6, dt = 1 / 120 / 4000; let v = 0, sum = 0, lo = Infinity, hi = 0;
  for (let i = 0; i < 4000 * 6; i++) {
    const s = V * abs(Math.sin(2 * PI * 60 * i * dt));
    v = c > 0 ? max(s, v - v / (100 * c) * dt) : s;
    if (i >= 4000 * 5) { sum += v; lo = min(lo, v); hi = max(hi, v); }
  }
  return { mean: sum / 4000, ripple: hi - lo };
};

const T = {
  /* ---------------- 運動 ---------------- */
  "motion-sensor": [(d, t) => ({ "平均速度": d / t, "走到終點時的回音時間": 2 * d / 343 * 1000 })],
  "reaction-time": [(v, t) => ({ "反應距離": v * t, "停車總距離（煞車 μ = 0.7）": v * t + v * v / (2 * 0.7 * g) })],
  "uniform-accel": [(v0, a) => ({ "位置 x": v0 * 0.5 + a * 0.125, "速度 v": v0 + a * 0.5, "3 秒後的速度": v0 + 3 * a }), { step: 0.5, keep: (v0, a) => abs(v0 + a) > 0.5 }],
  "freefall": [(h, gg) => ({ "落地要花的時間": sqrt(2 * h / gg), "落地時的速率": sqrt(2 * gg * h) })],
  "projectile": [(v, th, h, d) => {
    const vy = v * sin(th), t = (vy + sqrt(vy * vy + 2 * g * h)) / g, x = v * cos(th) * t;
    return { "射程 R": x, "最大高度": h + vy * vy / (2 * g), "飛行時間": t, "距靶心": abs(x - d) > 1 ? abs(x - d) : undefined };
  }],
  "relative-motion": [(vb, vr, th) => ({ "合速率": hypot(vb * cos(th), vr + vb * sin(th)), "渡河時間": 60 / (vb * cos(th)), "下游漂移": abs(vr + vb * sin(th)) > 0.05 ? (vr + vb * sin(th)) * 60 / (vb * cos(th)) : undefined })],
  "ticker-tape": [(M, m, T0) => ({ "量得加速度": m * g / (M + m), "第 5 點速度": m * g / (M + m) * 5 * T0 }), { tol: 0.02 }],
  "chase-and-meet": [(v1, a1, v2, a2, d) => ({ "當前間距 Δx": abs(d + (v2 - v1) + (a2 - a1) / 2) > 1 ? d + (v2 - v1) + (a2 - a1) / 2 : undefined, "速度差 v_甲 − v_乙": v1 + a1 - v2 - a2 }), { set: { "觀察時刻 t": 1 }, keep: (v1, a1, v2, a2) => v1 + a1 > 0.5 && v2 + a2 > 0.5 }],
  "terminal-velocity": [(m, b) => ({ "終端速度 vₜ": sqrt(m * g / b), "此時的阻力 = 重力": m * g })],

  /* ---------------- 力 ---------------- */
  "newton2": [(F, m) => ({ "加速度 a": F / m, "速度 v": F / m * 0.5, "位移 x": F / m * 0.125 }), { step: 0.5, keep: (F, m) => F / m < 60 }],
  "incline": [(th, mu) => ({ "加速度 a": max(0, g * (sin(th) - mu * cos(th))), "正向力 N": cos(th) }), { keep: (th, mu) => abs(tan(th) - mu) > 0.02 }],
  "table-hanger": [(mt, mh, us, uk) => {
    const hold = mh <= us * mt, k = min(uk, us), a = hold ? 0 : g * (mh - k * mt) / (mt + mh);
    return { "系統加速度 a": a, "繩張力 T": hold ? mh * g : mh * (g - a), "桌面摩擦力": hold ? mh * g : k * mt * g };
  }],
  "rope-over-edge": [(r, L) => ({ "瞬時加速度 a": r * g, "垂落長度 x": r * L })],
  "friction": [(F, us, uk) => {
    const N = 2 * g, move = F > us * N, k = min(us, uk);
    return { "摩擦力 f": move ? k * N : F, "加速度 a": move ? (F - k * N) / 2 : 0 };
  }],
  "wall-friction": [(m, F, us, uk) => ({ "正向力 N": F, "實際摩擦力 f": us * F >= m * g ? m * g : min(us, uk) * F, "最大靜摩擦": us * F })],
  "stacked-block-friction": [(m1, m2, F, us, uk) => {
    const need = m1 * F / (m1 + m2), most = us * m1 * g;
    return { "所需摩擦力": need, "最大靜摩擦": most, "上方加速度": need <= most ? F / (m1 + m2) : min(us, uk) * g };
  }],
  "two-rope-equilibrium": [(m, a, b) => ({ "左繩張力 Tₗ": m * g * cos(b) / sin(a + b), "右繩張力 Tᵣ": m * g * cos(a) / sin(a + b), "鉛直分量合計": m * g })],
  "conveyor-friction": [(u, v, m, k) => ({ "摩擦力大小": k * m * g, "物體加速度": (u > v ? 1 : -1) * k * g, "預計同速時間": abs(u - v) / (k * g) }), { keep: (u, v) => abs(u - v) > 0.5 }],
  "atwood": [(m1, m2) => ({ "加速度 a": abs(m1 - m2) * g / (m1 + m2), "繩張力 T": 2 * m1 * m2 * g / (m1 + m2) }), { abs: true }],
  "newton3": [(F, m1, m2) => ({ "左車 |a₁|": F / m1, "右車 |a₂|": F / m2 })],
  "apparent-weight": [(m, a) => ({ "體重計讀數 N": m * (g + a), "是平常體重的": (g + a) / g })],
  "torque-equilibrium": [(m1, d1, m2, d2) => ({ "左力矩 τ₁": m1 * g * d1, "右力矩 τ₂": m2 * g * d2 })],
  "force-table": [(f1, a1, f2, a2, f3, a3) => {
    const x = f1 * cos(a1) + f2 * cos(a2), y = f1 * sin(a1) + f2 * sin(a2);
    return { "合力大小": hypot(x, y), "三力合力 ΣF": hypot(x + f3 * cos(a3), y + f3 * sin(a3)) };
  }],
  "hookes-law": [(m, k) => ({ "伸長量 x": 100 * m * g / k, "拉力 F=mg": m * g })],
  "spring-series-parallel": [(p, q) => ({ "串聯等效 k": 1 / (1 / p + 1 / q), "並聯等效 k": p + q })],
  "lever-machine": [(W, r) => ({ "所需施力": W / r, "負載升 10 cm，施力端要壓": 10 * r })],
  "pulley-system": [(W, n) => ({ "實際施力": W / (0.82 * n), "負載升 1 m 要作的功": W / 0.82 })],
  "contact-pressure": [(F, A) => ({ "壓力": F / (A * 1e-4) / 1000, "相當於幾個大氣壓": F / (A * 1e-4) / 101325 })],
  /* 桁架（6 格、高 2 m、載重在正中央）：用節點法從支點一路解到中央，不用弦桿公式 */
  "truss-bridge": [(P, L) => {
    const s = L / 6, h = 2, tan1 = h / (s / 2), sin1 = tan1 / hypot(1, tan1), web = P / 2 / sin1;
    // 每往中央走一格，斜桿的水平分力就多灌一份進上弦：3 根斜桿之後就是中央那一段
    let top = 0; for (let i = 0; i < 3; i++) top += 2 * web * (s / 2) / hypot(s / 2, h);
    return { "上弦中央受力": top, "端部斜桿受力": web };
  }],
  "rolling-motion": [(b, th) => ({ "下滑加速度 a": g * sin(th) / (1 + b), "轉動分走的動能": 100 * b / (1 + b) })],
  "center-of-mass": [(m1, m2) => ({ "質心位置": 10 * m2 / (m1 + m2), "兩邊到質心的距離比 d₁ ÷ d₂": m2 / m1 })],

  /* ---------------- 動量 ---------------- */
  "collision": [(m1, m2, u1, u2) => ({ "總動量 p": abs(m1 * u1 + m2 * u2) > 0.3 ? m1 * u1 + m2 * u2 : undefined, "總動能 K": (m1 * u1 * u1 + m2 * u2 * u2) / 2 })],
  "momentum-cons": [(m1, m2, u1, u2) => ({ "總動量 p": abs(m1 * u1 + m2 * u2) > 0.3 ? m1 * u1 + m2 * u2 : undefined, "總動能 K": (m1 * u1 * u1 + m2 * u2 * u2) / 2 })],
  "impulse": [(F, t, m) => ({ "衝量 J=FΔt": F * t, "速度變化 Δv": F * t / m })],
  "force-time-profile": [(J, t) => ({ "平均力": J / t, "0.5 kg 小車碰撞前後的 |Δv|": 2 * J })],
  "rocket-equation": [(ve, r) => ({ "速度改變 Δv": ve * log(r), "燃料占起飛質量": 100 * (1 - 1 / r) })],
  "multistage-rocket": [(ve, r) => ({ "兩級 Δv": 2 * ve * log(r), "達到繞地球所需速率的": 200 * ve * log(r) / 7900 })],
  "water-rocket": [(F, m) => ({ "初始加速度": max(0, F / m - g), "推力 ÷ 重力": F / (m * g) })],
  "crumple-zone": [(m, t) => ({ "平均緩衝力": m * 14 / t / 1000, "平均減速度": 14 / t / g })],
  "skateboard-push": [(t, m) => ({ "對方速度": 150 * t / m, "A 同學（60 kg）的速度": 150 * t / 60 })],

  /* ---------------- 功與能 ---------------- */
  "work-power": [(F, th, v) => ({ "功率 P": F * cos(th) * v, "有效分力": F * cos(th) })],
  "work-angle": [(F, th) => ({ "單位位移作功": F * cos(th), "不作功的分力 F sin θ": F * sin(th) }), { keep: (F, th) => abs(th - 90) > 1 }],
  "power-lab": [(W, t) => ({ "平均功率": W / t, "換算成馬力": W / t / 745.7 })],
  "friction-thermal": [(mu, d) => ({ "停止時熱量 Q": mu * g * d, "剛好滑這麼遠的初速": sqrt(2 * mu * g * d) })],
  "energy-forms": [(E0, n) => ({ "有用輸出": E0 * n / 100, "損耗的能量": E0 * (100 - n) / 100 })],
  "simple-machine-efficiency": [(W, l) => ({ "有用輸出功": W * (100 - l) / 100, "摩擦生熱": W * l / 100 })],
  "hydroelectric-power": [(Q, h) => ({ "輸出功率": 0.82 * 1000 * g * Q * h / 1000, "水流提供的功率 ρgQh": g * Q * h })],
  "wind-turbine": [(r, v) => ({ "輸出功率": 0.38 * 0.5 * 1.2 * PI * r * r * pow(v, 3) / 1000, "風的總功率 ½ρAv³": 0.5 * 1.2 * PI * r * r * pow(v, 3) / 1000 })],
  "solar-cell": [(s, A) => ({ "電力輸出": 0.21 * s * A, "4 小時日照的發電量": 0.21 * s * A * 4 / 1000 })],
  "potential": [(x, k, m) => ({ "理論最大高度": k * x * x / (2 * m * g) })],
  "conservative": [f => ({ "重力功 W_g": g * 8, "摩擦功 W_f": -f * hypot(16, 8), "路徑長": hypot(16, 8) })],
  "loop-track": [(m, Rr, gg, h) => ({ "總力學能 E": m * gg * h, "底部速度 v_底": sqrt(2 * gg * h), "臨界速度 v_(頂,min)": sqrt(gg * Rr), "最小高度 h_min": 2.5 * Rr, "高度比 h/h_min": h / (2.5 * Rr) })],

  /* ---------------- 圓周、重力、轉動 ---------------- */
  "circular": [(r, w) => ({ "線速率 v=ωr": w * r, "向心加速度": w * w * r, "週期 T": 2 * PI / w })],
  "centripetal": [(m, r, w) => ({ "向心力 F_c": m * w * w * r, "線速率 v": w * r, "需掛墊圈 M = F_c/g": 1000 * m * w * w * r / g, "週期 T": 2 * PI / w })],
  "banked-curve": [(r, th) => ({ "設計速率": sqrt(r * g * tan(th)), "向心加速度 g tan θ": g * tan(th) })],
  "vertical-circle": [(v, r) => ({ "底點張力": v * v / r + g, "過頂最小速率": sqrt(g * r) })],
  "conical-pendulum": [(w, L, m) => {
    const c = g / (w * w * L); if (c >= 0.98) return {};
    const s = sqrt(1 - c * c);
    return { "張角 θ": deg(acos(c)), "圓半徑 r": L * s, "鉛直高度 h": L * c, "擺錘速率 v": w * L * s, "週期 P": 2 * PI / w, "繩張力 T": m * g / c, "向心力 mω²r": m * w * w * L * s };
  }],
  "rotation": [(t, I) => ({ "角加速度 α": t / I })],
  "rotation-dynamics": [(t, I) => ({ "角加速度 α": t / I, "從靜止轉完第一圈要": sqrt(2 * 2 * PI * I / t) })],
  "kepler-orbits": [(e, a, b) => ({ "近日距 r₁": a * (1 - e), "遠日距 r₂": a * (1 + e), "近日速率 v₁": 29.785 * sqrt((1 + e) / (1 - e) / a), "遠日速率 v₂": 29.785 * sqrt((1 - e) / (1 + e) / a), "A 週期 T": pow(a, 1.5), "B 週期 T": pow(b, 1.5) }), { tol: 0.01 }],
  "satellite-orbit": [(v0, h1, h2) => {
    const GM = 3.986e14, r1 = 6.371e6 + h1 * 1e3, r2 = 6.371e6 + h2 * 1e3;
    return { "A 速率 v": sqrt(GM / r1) / 1000, "A 週期 T": 2 * PI * sqrt(pow(r1, 3) / GM) / 3600, "A 總力學能（1000 kg）": -GM * 1000 / (2 * r1) / 1e9, "B 速率 v": sqrt(GM / r2) / 1000, "B 週期 T": 2 * PI * sqrt(pow(r2, 3) / GM) / 3600 };
  }, { tol: 0.01 }],
  "cavendish-balance": [(M, r) => ({ "兩球之間的引力": G * M * 0.73 / (r * r) * 1e9, "扭轉角": 0.8 * M / (r * r) })],

  /* ---------------- 振動 ---------------- */
  "spring": [(m, k) => ({ "週期 T": 2 * PI * sqrt(m / k) })],
  "pendulum": [(L, gg) => ({ "週期 T": 2 * PI * sqrt(L / gg) })],
  "shm-energy": [(A, k) => ({ "總能 E": k * A * A / 2 })],
  "resonance": [(f, d) => { const w0 = 2 * PI, w = 2 * PI * f; return { "振幅是驅動端的": w0 * w0 / hypot(w0 * w0 - w * w, d * w), "自然頻率 f₀": 1 }; }],
  "damped-oscillation": [(A, b) => ({ "5 秒後還剩": A * damped(b, 5), "阻尼比 β ÷ ω₀": b / 2.8 }), { tol: 0.01, keep: (A, b) => A * damped(b, 5) > 1e-5 }],
  "coupled-oscillators": [(k, m) => { const f = (sqrt((40 + 2 * k) / m) - sqrt(40 / m)) / (2 * PI); return { "交換頻率": f, "能量來回一趟要": 1 / f }; }],
  "physical-pendulum": [(I, d) => { const m = 2.6, Ip = I + m * d * d; return { "週期 T": 2 * PI * sqrt(Ip / (m * g * d)), "繞支點的轉動慣量 I": Ip, "等效單擺長 I/(md)": Ip / (m * d) }; }],
  "torsion-pendulum": [(I, k) => ({ "週期 T": 2 * PI * sqrt(I / k), "扭轉 30° 的恢復力矩": k * rad(30) })],
  "resonance-phase-lag": [(f, n) => { const r = f / n; return { "相位差": deg(atan2(0.35 * r, 1 - r * r)), "振幅放大": 1 / sqrt(pow(1 - r * r, 2) + pow(0.35 * r, 2)) }; }],

  /* ---------------- 流體 ---------------- */
  "buoyancy": [(o, f) => ({ "沒入比例": min(100, 100 * o / f) })],
  "spring-scale-buoyancy": [(rho, V, p) => ({ "空氣中重量 W": rho * V * 1e-6 * g, "讀數差／浮力 F_b": 1000 * V * 1e-6 * p / 100 * g, "彈簧秤讀數 T": (rho - 1000 * p / 100) * V * 1e-6 * g, "排開液體體積": V * p / 100 })],
  "hydrostatic-pressure": [(h, r) => ({ "表壓": r * g * h / 1000, "絕對壓力 P₀ + ρgh": 101.3 + r * g * h / 1000 })],
  "density-lab": [(m, V) => ({ "物體密度": m / V, "放進水裡受到的浮力": min(m, V) / 1000 * g })],
  "atmospheric-pressure": [(h, A) => ({ "這個海拔的大氣壓": 101.3 * exp(-h / 8500), "壓差合力": 101.3 * exp(-h / 8500) * A })],
  "surface-tension": [(r, s) => ({ "毛細上升高度": 100 * 2 * s * cos(20) / (1000 * g * r * 1e-3), "撐起的水柱重量": 2 * PI * r * s * cos(20) })],
  "viscosity-reynolds": [(v, n) => ({ "雷諾數 Re（管徑 1 mm）": v * 1e-3 / (n * 1e-6), "開始變亂流的流速": 2300 * n * 1e-6 / 1e-3 })],
  "continuity-hydraulic": [(r, F) => ({ "舉升力 F₂": r * F, "小活塞壓 10 cm，大活塞升": 10 / r })],
  "u-tube-manometer": [(p, r) => ({ "液面高度差": 100 * p / (r * g), "換算成血壓計單位": p / 133.32 })],
  "bernoulli": [(v, r) => ({ "窄管流速 v₂": v * r, "壓力差 P₁−P₂": 500 * (pow(v * r, 2) - v * v) })],

  /* ---------------- 熱 ---------------- */
  "gas": [(N, T0) => ({ "方均根速率": sqrt(3 * 8.314 * T0 / 0.028), "平均動能": 1.5 * KB * T0 * 1e21 })],
  "heat": [(t1, m1, t2, m2) => ({ "熱平衡溫度": (t1 * m1 + t2 * m2) / (m1 + m2) }), { keep: (t1, m1, t2, m2) => (t1 * m1 + t2 * m2) > 1 }],
  "thermo1": [(Q, W) => ({ "內能變化 ΔU": abs(Q - W) > 0.5 ? Q - W : undefined })],
  "newton-cooling": [(t0, te, k) => ({ "溫差減半所需時間": log(2) / k })],
  "phase-change": [(m, P) => ({ "熔化時間": 334000 * m / P, "融化後再燒到沸騰要": 4186 * 100 * m / P })],
  "heat-transfer": [(dt, r) => ({ "熱流率": 1.2 * dt / r, "開 10 小時漏掉的電": 1.2 * dt / r * 10 / 1000 })],
  "heat-conduction": [(dt, L) => ({ "導熱功率": 400 * 1.2e-4 * dt / L, "1 小時可以熔掉的冰": 400 * 1.2e-4 * dt / L * 3600 / 334 })],
  "thermal-expansion": [(L, dt) => ({ "伸長 ΔL": 1.2e-5 * L * dt * 1000, "兩端卡死時的熱應力": 200e9 * 1.2e-5 * dt / 1e6 })],
  "calorimetry-mixing": [(h, c) => { const T1 = (140 * h + 100 * c) / 240; return { "平衡溫度": T1, "熱水放出的熱（冷水 100 g）": 0.14 * 4.186 * (h - T1) }; }],
  "metal-specific-heat": [(h, c) => { const m = 0.35 * 0.45, w = 0.25 * 4.186, T1 = (m * h + w * c) / (m + w); return { "平衡溫度": T1 > 1 ? T1 : undefined, "金屬放出的熱": m * (h - T1) }; }, { tol: 0.01 }],
  "brownian-diffusion": [t => ({ "水分子平均動能 3/2 kT": 1.5 * KB * (t + 273.15) * 1e21, "水分子方均根速率": sqrt(3 * KB * (t + 273.15) / (18.015 * U)) }), { tol: 0.01 }],
  "four-stroke-engine": [(n, r) => ({ "理想效率 η": 100 * (1 - pow(r, -0.4)) })],

  /* ---------------- 波與聲 ---------------- */
  "wave-types": [f => ({ "波速 v（由介質決定）": 0.9, "波長 λ = v/f": 0.9 / f })],
  "superposition": [(a, b, p) => { const x = a + b * cos(p), y = b * sin(p); return { "合成振幅": hypot(x, y) > 0.05 ? hypot(x, y) : undefined }; }],
  "standing-wave": [(n, v) => ({ "頻率 fₙ": n * v / (2 * 4), "節點數": n + 1 })],
  "doppler": [(v, f) => ({ "接近時 f′": v < 340 ? f * 340 / (340 - v) : null, "遠離時 f′": f * 340 / (340 + v) })],
  "beats": [(a, b) => ({ "拍頻 |f₁−f₂|": abs(a - b) > 0.05 ? abs(a - b) : undefined })],
  "resonance-tube": [(n, L) => ({ "波長 λ": 4 * L / (2 * n - 1), "共鳴頻率": (2 * n - 1) * 343 / (4 * L) })],
  "resonance-tube-sound-speed": [f => ({ "理論第一共鳴長": 343 / (4 * f) - 0.6 * 0.02 })],
  "reflection-boundary": [(x, free) => ({ "反射端的最大位移": free < 0.5 ? 0 : 2 * x })],
  "sound-intensity": [(r, x) => ({ "相對聲強": pow(x / r, 2), "聲級（1 m、振幅 1 為 60 dB）": 60 + 10 * log10(pow(x / r, 2)) })],
  "sound-properties": [(f, x) => ({ "聲級": 55 + 20 * log10(x), "在空氣中的波長": 343 / f })],
  "sound-vacuum": [(P, t) => ({ "空氣密度 ρ": P * 1000 * 0.028965 / (8.314 * (t + 273.15)), "聲速 v ≈ 331 + 0.6T": 331 + 0.6 * t }), { tol: 0.01 }],
  "sound-interference": [(f, d, y, L) => ({ "波長 λ = v/f": 343 / f, "到喇叭 A 距離 r₁": hypot(L, y - d / 2), "到喇叭 B 距離 r₂": hypot(L, y + d / 2), "相鄰小聲處間距 ≈ λL/d": 343 / f * L / d }), { pair: ["到喇叭 A 距離 r₁", "到喇叭 B 距離 r₂"] }],
  /* 空氣柱：管口開、水面閉。把往返的反射波一趟一趟加起來（每趟剩下 q 倍），和實驗檔用的近似式各走各的路 */
  "air-column-resonance": [(L, f) => ({ "第一共鳴長度 λ/4": 34300 / f / 4, "再加長 λ/2 又共鳴": 34300 / f / 2, "共鳴強度": abs(Math.cos(2 * PI * f * L / 34300)) < 0.004 ? 100 : undefined })],
  "string-wave-speed": [(t, mu) => ({ "波速 v": sqrt(t / (mu / 1000)), "1 m 長的弦，基頻": sqrt(t / (mu / 1000)) / 2 })],
  "string-harmonic-spectrum": [(L, t) => ({ "基頻 f₁": sqrt(t / 0.003) / (2 * L), "弦上的波速": sqrt(t / 0.003) })],
  "echo-ultrasound": [(t, v) => ({ "障礙物距離": v * t / 2, "這個聲速對應的氣溫": abs(v - 331) > 1 ? (v - 331) / 0.6 : undefined })],
  "noise-barrier": [(r, l) => ({ "相對聲強": 100 * pow(10 / r, 2) * pow(10, -l / 10), "比 10 m 處少了": -10 * log10(pow(10 / r, 2) * pow(10, -l / 10)) })],
  /* 隔震：m x″ = −k(x−y) − c(x′−y′) 的穩態解，用複數阻抗寫 */
  "seismic-waves": [(f, T0) => { const r = f * T0, z = 0.15, num = hypot(1, 2 * z * r), den = hypot(1 - r * r, 2 * z * r); return { "相對反應": num / den, "頻率比 f ÷ f₀": r }; }],
  "seismic-triangulation": [(t, vp) => { const vs = vp / 1.73, d = t / (1 / vs - 1 / vp); return { "測站距離": d, "S 波速度": vs, "P 波走到測站要": d / vp }; }],
  "ripple-tank": [(f, a, b, r, w, d) => ({ "深水波長 λ = v/f": 24 / f, "反射角": a > 0 ? a : undefined, "折射角 θ₂": b > 0 ? deg(asin(r * sin(b))) : undefined, "淺水波長 λ₂": 24 / f * r, "λ / w（繞射）": 24 / f / w })],

  /* ---------------- 光 ---------------- */
  "snell": [(a, n1, n2) => { const s = n1 * sin(a) / n2; return { "折射角 θ₂": abs(s - 1) < 1e-3 || a < 0.5 ? undefined : s > 1 ? null : deg(asin(s)), "臨界角 θ_c": n1 > n2 * 1.001 ? deg(asin(n2 / n1)) : undefined }; }],
  "critical-angle": [(n, a) => ({ "臨界角": deg(asin(1 / n)), "反射光占的比例": 100 * reflect(n, 1, a) })],
  "refraction-slab": [(t, a) => { const b = deg(asin(sin(a) / 1.5)); return { "側向位移": t * sin(a - b) / cos(b), "玻璃中的折射角": b }; }],
  "mirror": [(f, p) => abs(f - p) < 0.6 ? {} : ({ "像距 q": 1 / (1 / f - 1 / p), "放大率 m": -1 / (p / f - 1) })],
  "lens": [(f, p) => abs(f - p) < 0.6 ? {} : ({ "像距 q": 1 / (1 / f - 1 / p), "放大率 m": -1 / (p / f - 1) })],
  "lens-focal-measurement": [p => ({ "像距 q": 1 / (1 / 0.15 - 1 / p) }), { tol: 0.02 }],
  "lens-combination": [(a, b) => ({ "等效焦距": a * b / (a + b), "總屈光度": 100 / a + 100 / b })],
  "optical-instruments": [(o, e) => ({ "角放大率": o / e, "鏡筒長 fₒ + fₑ": (o + e) / 10 })],
  "human-eye": [(o, f) => ({ "成像距離": 100 / (1 / f - 1 / o), "看清楚需要的焦距": 100 / (1 / 0.02 + 1 / o) })],
  "apparent-depth": [(h, a, n) => {
    // 視深用兩條很接近的光線反向延長求交點，不用公式
    const enter = x => { const s = asin(sin(x) / n); return h * Math.tan(s); }, d = 0.01;
    const x1 = enter(a - d), x2 = enter(a + d), t1 = tan(a - d), t2 = tan(a + d), y = (x2 - x1) / (t2 - t1);
    return { "看起來的距離 h′（視深）": y, "h ÷ h′": h / y, "物體那一側光線與法線夾角": a > 0.5 ? deg(asin(sin(a) / n)) : undefined };
  }],
  "plane-mirror": [(d, Hh, top, bot, th) => ({ "像到鏡面的距離": d, "全身鏡最短長度 H/2": Hh / 2, "360° ÷ θ": 360 / th })],
  "shadow-pinhole": [(o, i) => ({ "像的倍率": i / o, "1.7 m 高的人，像高": 170 * i / o })],
  "polarization": [a => ({ "穿透強度 I/I₀": pow(cos(a), 2) })],
  "malus-law": [(a, I) => ({ "透射強度 I": I * pow(cos(a), 2), "電場振幅剩下 cos θ": 100 * cos(a) })],
  "brewster-angle": [(a, n) => { const t = deg(asin(sin(a) / n)); return { "布魯斯特角 θ_B = tan⁻¹ n₂": deg(atan(n)), "折射角 θ_t": t, "反射光與折射光夾角": 180 - a - t, "反射率 R（非偏振入射）": 100 * reflect(1, n, a) }; }],
  "double-slit": [(l, d, a, L) => ({ "條紋間距 Δy": l * 1e-9 * L / (d * 1e-3) * 1000 })],
  "diffraction": [(a, l) => ({ "中央亮紋半寬 λL/a": l * 1e-9 * 2 / (a * 1e-6) * 1000, "第一暗紋的角度 θ": deg(asin(l * 1e-9 / (a * 1e-6))) })],
  "grating": [(n, l) => ({ "縫距 d": 1e6 / n, "第一級角度": deg(asin(l * n / 1e6)) })],
  /* 薄膜：亮的條件是光程差加半波長等於整數倍；檢查讀到的波長真的符合某一級 */
  "thin-film": [(t, a, v) => { const opd = 2 * 1.33 * t * cos(deg(asin(sin(a) / 1.33))), m = Math.round(opd / v["反射最強的波長 λ"] - 0.5); return { "反射最強的波長 λ": opd / (m + 0.5), "膜裡的折射角 θ₂": a > 0.5 ? deg(asin(sin(a) / 1.33)) : undefined }; }, { own: true }],
  "fresnel-diffraction": [(a, z) => { const n = pow(a * 1e-3, 2) / (532e-9 * z); return { "菲涅耳數 N_F": n, "中心亮度是入射光的": hypot(1 - Math.cos(PI * n), Math.sin(PI * n)) ** 2 }; }, { floor: 0.01 }],
  "prism-spectrometer": [(A, D) => ({ "折射率 n": sin((A + D) / 2) / sin(A / 2), "對稱光路的入射角": (A + D) / 2 })],
  "rgb-color-mixing": [(r, gg, b) => ({ "感知亮度 Y": 0.2126 * r + 0.7152 * gg + 0.0722 * b })],
  "camera-exposure": [(n, t) => ({ "相對曝光量": 100 * t / (n * n), "曝光值 EV": 2 * log2(n) - log2(t) })],
  "photometry-inverse-square": [(r, I) => ({ "照度 E": I / (r * r), "剛好 500 lx（閱讀照明）的距離": sqrt(I / 500) })],
  "fiber-optics": [(L, r) => { const b = 30 * exp(-r / 3), dB = 0.2 * L + b; return { "總損耗": dB, "傳輸強度": 100 * pow(10, -dB / 10) }; }],
  /* 斐索：光來回一趟 57.6 μs，看這段時間齒輪轉了多少；第一次全暗時 4dNf 要等於光速 */
  "fizeau-light-speed": [(n, f) => { const turn = f * 2 * 8633 / C * n, u = turn - Math.floor(turn); return { "回來的光剩下": 100 * abs(1 - 2 * u), "光來回時，齒輪轉過": turn }; }, { floor: 0.3 }],

  /* ---------------- 靜電與電路 ---------------- */
  "coulomb": [(a, b, r) => ({ "靜電力 F": a * b === 0 ? undefined : 9e9 * abs(a * b) * 1e-12 / pow(r / 100, 2) })],
  "electrostatic-shield": [e => ({ "殼內電場": 0, "殼外表面的感應電荷": EPS0 * e * 1e12 })],
  /* 驗電器：量到的張角要讓庫侖力矩和重力矩真的平衡，而且和電荷平方成正比 */
  "electrostatic-induction": [(q, r, v) => { const k = 0.00677, x = rad(v["葉片平衡張角"] / 2), qi = 6 * q / (r + 6); return { "感應電量占棒子的": 600 / (r + 6), "葉片平衡張角": v["葉片平衡張角"] > 84 ? undefined : deg(2 * asin(min(1, sqrt(k * qi * qi / Math.tan(x))))) }; }, { own: true, tol: 0.01 }],
  "parallel-plate-capacitor": [(V, d, A, k, p) => { const c = EPS0 * A * 1e-4 / (d * 1e-3) * (1 + (k - 1) * p / 100); return { "電容 C": c * 1e12, "電量 Q": c * V * 1e9, "板間電場 E": V / d, "儲存能量 U": c * V * V / 2 * 1e9 }; }],
  /* 電子偏轉：在板間用小步長走一次，看出板時偏了多少、往哪個方向飛 */
  "e-deflection": [(v, V) => {
    const a = E / ME * V / 0.02, dt = 0.09 / (v * 1e7) / 2000; let y = 0, vy = 0;
    for (let i = 0; i < 2000; i++) { y += vy * dt + a * dt * dt / 2; vy += a * dt; }
    if (abs(y) > 0.0088) return abs(y) > 0.0095 ? { "板內偏轉量（向上為正）": null, "出射角": null } : {};
    return { "板內偏轉量（向上為正）": y * 1000, "出射角": deg(atan2(vy, v * 1e7)) };
  }],
  "ohms": [(V, Rr) => ({ "電流 I": V / (Rr + 3), "總電阻": Rr + 3, "燈泡功率": pow(V / (Rr + 3), 2) * 3, "燈泡分壓": 3 * V / (Rr + 3) }), { keep: (V, Rr) => pow(V / (Rr + 3), 2) * 3 < 11 }],
  "iv-measurement": [(e, r, rv) => ({ "安培計 I": e / (r + rv), "伏特計 V": e * r / (r + rv) }), { tol: 0.02 }],
  "closed-circuit-emf": [(e, r, Rr) => { const I = e / (Rr + r); return { "電流 I": I, "端電壓 V": e - I * r, "內電阻的電壓 Ir": I * r, "負載功率": I * I * Rr, "內耗功率": I * I * r, "效率 η": 100 * Rr / (Rr + r) }; }],
  "resistors": [(a, b, V) => ({ "等效電阻": a + b, "總電流": V / (a + b) })],
  "capacitor": [(r, c) => ({ "時間常數 τ=RC": r * 1000 * c * 1e-6 })],
  /* 電橋：不用節點電位法，改用戴維寧等效（從檢流計兩端看進去） */
  "wheatstone": [(a, b, c, x) => { const vth = 6 * (c / (a + c) - x / (b + x)), rth = a * c / (a + c) + b * x / (b + x); return { "檢流計的電流": abs(vth) < 1e-9 ? 0 : vth / (rth + 5) * 1000, "平衡時 Rₓ": b * c / a }; }],
  "kirchhoff": [(V, r) => ({ "支路電流": V / r, "另一支路 I₃（24 Ω）": V / 24, "總電流 I₁ = I₂ + I₃": V / (r * 24 / (r + 24)) })],
  /* 伏特計負載：12 V 接兩顆同樣的 R，量其中一顆。先把並聯算出來再分壓 */
  "meter-loading": [(r, m) => { const p = r * m / (r + m), v = 12 * p / (r + p); return { "伏特計讀到（真值 6 V）": v, "並聯量測誤差": 100 * (6 - v) / 6 }; }],
  "electric-heating": [(V, r) => ({ "電熱功率": V * V / r, "電流 I = V/R": V / r })],
  "household-circuit": [(P, A) => ({ "負載率": 100 * P / 110 / A, "總電流 I = P/V": P / 110 })],
  "voltage-divider": [(V, r) => ({ "輸出電壓 Vₒᵤₜ": V * r, "上方電阻分到": V * (1 - r) })],
  "rc-timer": [(t, tau) => ({ "電容電壓": 9 * (1 - exp(-t / tau)), "充電電流剩下": 100 * exp(-t / tau) }), { floor: 1e-6 }],
  "electrolysis": [(I, t) => ({ "析出銅質量": I * t / (2 * 96485) * 63.55 * 1000, "流過的電子數": I * t / E / 1e21 })],
  "bode-low-pass": [(f, fc) => ({ "電壓增益": f / fc > 0.02 ? -10 * log10(1 + pow(f / fc, 2)) : undefined, "輸出電壓剩下": 100 / hypot(1, f / fc), "相位落後": deg(atan(f / fc)) })],
  "rl-transient": [(L, r) => ({ "時間常數 τ": L / r, "最後的電流 V/R（12 V）": 12 / r, "線圈最後存的能量 ½LI²": L * pow(12 / r, 2) / 2 })],
  "rlc-resonance": [(L, c) => { const f = 1 / (2 * PI * sqrt(L * 1e-3 * c * 1e-6)); return { "共振頻率": f, "共振時的感抗 = 容抗": 2 * PI * f * L * 1e-3 }; }],
  "diode-rectifier": [(V, c) => { const r = rectifier(V, c); return { "平均輸出 V": r.mean, "漣波（最高 − 最低）": r.ripple }; }, { tol: 0.01 }],
  "semiconductor-led": [(V, e) => ({ "發光波長 λ": 1240 / e, "超過導通門檻的電壓": abs(V - e) > 0.02 ? V - e : undefined })],
  "oscilloscope": [(f, V) => ({ "週期 T": 1000 / f, "峰對峰值 Vpp": 2 * V, "有效值 V₀/√2": V / Math.SQRT2 })],
  "wire-resistivity": [(l, d) => ({ "截面積 A": PI * d * d / 4, "歐姆計讀數 R": 1.1e-6 * l / (PI * d * d / 4 * 1e-6) }), { tol: 0.02 }],

  /* ---------------- 磁 ---------------- */
  "current-field": [(I, r) => ({ "羅盤處的磁場 B": MU0 * I / (2 * PI * r / 100) * 1e6, "是地磁水平分量（36 μT）的": MU0 * I / (2 * PI * r / 100) * 1e6 / 36 })],
  "lorentz": [(v, B) => ({ "迴轉半徑 r": 100 * ME * v * 1e6 / (E * B * 1e-3), "週期 T": 2 * PI * ME / (E * B * 1e-3) * 1e9 })],
  "mass-spec": [(e, B, m) => { const v = e * 1000 / B, r = 100 * m * U * v / (E * B); return { "選擇速率 v=E/B": v / 1e5, "迴轉半徑 r": r, "落點離入口 2r": 2 * r }; }],
  "ampere-force": [(I, a) => ({ "磁力 F": 0.5 * I * 0.2 * sin(a), "占最大值的比例": 100 * sin(a) }), { floor: 1e-6 }],
  "motional-emf": [(v, B) => ({ "感應電動勢 ε": B * v, "迴路電流（R = 2 Ω）": B * v / 2, "推桿子要的力 F = BIL": B * (B * v / 2) })],
  "coil-torque": [(I, a) => ({ "力矩 τ": 50 * I * 0.01 * 0.2 * sin(a), "穿過線圈的磁通量": abs(a - 90) > 1 ? 0.2 * 0.01 * cos(a) * 1000 : undefined }), { floor: 1e-6 }],
  "current-balance": [(I, B) => ({ "天平受力 F": 0.18 * I * B, "天平多出的讀數 F/g": 1000 * 0.18 * I * B / g })],
  "hall-effect": [(I, B) => ({ "霍爾電壓 V_H": 2.5 * I * B, "載子漂移速率": 2.5e-3 * I / 0.005 })],
  "eddy-current": [(v, s) => ({ "煞車力 F": 0.45 * v * s, "煞車消耗的功率 Fv": 0.45 * v * v * s })],
  "compass-field": [(b, a) => { const x = b * sin(a), y = 36 + b * cos(a); return { "磁針偏角": abs(x) > 0.3 ? deg(atan2(x, y)) : undefined, "合磁場大小": sqrt(36 * 36 + b * b + 2 * 36 * b * cos(a)) }; }],
  "electromagnet": [(n, I) => ({ "沒有鐵芯時的磁場": MU0 * n / 0.1 * I * 1000, "鐵芯端的磁場": 20 * MU0 * n / 0.1 * I * 1000 })],
  "tangent-galvanometer": [(I, r) => { const b = MU0 * 40 * I / (2 * r) * 1e6; return { "線圈中心的磁場": b, "磁針偏角": deg(atan(b / 36)) }; }],
  "biot-savart-axis": [(z, r) => {
    // 把線圈切成 360 小段，用必歐－沙伐定律直接加總
    let b = 0; const N = 360, dl = 2 * PI * r / N, s = hypot(r, z);
    for (let i = 0; i < N; i++) b += MU0 / (4 * PI) * 40 * dl / (s * s) * (r / s);
    return { "軸線磁場 B": b * 1e6, "是線圈中心磁場的": 100 * b / (MU0 * 40 / (2 * r)) };
  }],
  "solenoid-field": [(I, N, L, r, x) => { const l = L / 100, a = r / 100, p = x / 100, u = p + l / 2, w = p - l / 2, b = MU0 * N / l * I / 2 * (u / hypot(u, a) - w / hypot(w, a)); return { "探棒處磁場 B": abs(b) * 1000 > 0.005 ? b * 1000 : undefined, "μ₀nI（無限長理論值）": MU0 * N / l * I * 1000, "每公尺匝數 n = N/L": N / l }; }],
  "cyclotron-frequency": [(B, m) => { const M = m * 1.67262e-27, v = sqrt(2 * 10e6 * E / M); return { "迴旋頻率": E * B / (2 * PI * M) / 1e6, "10 MeV 時的軌道半徑": 100 * M * v / (E * B) }; }],
  "mutual-induction": [(r, m) => ({ "感應電壓": m * r, "副線圈接 10 Ω 的電流": m * r / 10 * 1000 })],
  "ac-generator": [(n, B, w) => ({ "峰值 ε₀ = NBAω": n * B * 0.02 * w, "有效值 ε₀/√2": n * B * 0.02 * w / Math.SQRT2, "週期 T": 2 * PI / w })],
  "transformer": [(a, b, V, r) => ({ "副線圈電壓 V₂": V * b / a, "副線圈電流 I₂": V * b / a / r, "原線圈電流 I₁": V * pow(b / a, 2) / r, "功率 P₁ = P₂": pow(V * b / a, 2) / r })],
  "dc-motor": [(V, t) => {
    // 讓轉子從靜止自己加速到穩定，看最後轉多快（J 只影響多久穩定，不影響結果）
    let w = 0; for (let i = 0; i < 40000; i++) { const i1 = (V - 0.05 * w) / 1, net = 0.05 * i1 - t; w = max(0, w + net / 0.0005 * 5e-5); }
    return { "轉速": w * 60 / (2 * PI) > 1 ? w * 60 / (2 * PI) : undefined, "線圈電流 I": w > 0.5 ? V - 0.05 * w : V, "反電動勢 kω": w > 0.5 ? 0.05 * w : undefined };
  }, { tol: 0.01, floor: 0.02 }],
  "em-polarization": [(a, e) => ({ "透射振幅 E": e * cos(a), "通過的強度 cos² θ": 100 * pow(cos(a), 2) }), { floor: 1e-6 }],
  "antenna-resonance": [(f, L) => { const x = f * 1e6 / (C / (4 * L)); return { "波長 λ = c/f": C / (f * 1e6), "最佳長度 λ/4": C / (f * 1e6) / 4, "共振強度": 100 / hypot(1, 8 * (x - 1 / x)) }; }, { tol: 0.02 }],
  "em-spectrum": [x => ({ "波長 λ": pow(10, x), "頻率 f = c / λ": 3e8 / pow(10, x), "光子能量 E = 1240 / λ(nm)": 1240 / (pow(10, x) * 1e9) })],

  /* ---------------- 近代物理 ---------------- */
  "photoelectric": [(f, intensity) => {
    const k = H * f * 1e14 / E - 2.3, active = k > 0 && intensity > 0;
    return { "最大動能 Kmax": active ? k : null, "底限頻率 f₀": 2.3 * E / H / 1e14,
      "截止電壓 Vₛ": active ? k : null, "能量差 ΔE": k, "相對飽和電流": active ? intensity : 0 };
  }, { tol: 0.01, floor: 0.01 }],
  "halflife": [t => ({ "10 秒後平均剩下": 144 * pow(2, -10 / t) })],
  "rutherford": [(Z, b) => { const K = 1.44 * 2 * Z / (2 * 5); return { "此粒子散射角": b > 0 ? 2 * deg(atan(K / b)) : 180, "最靠近原子核時相距": K + hypot(K, b) }; }, { tol: 0.02 }],
  "blackbody": [(t, r) => ({ "峰值波長": 2.8978e6 / t, "光度（太陽的）": r * r * pow(t / 5772, 4) })],
  "spectroscopy": [e => ({ "發射波長": 1239.84 / e, "光的頻率 ΔE/h": e * E / H / 1e14 })],
  "cathode-ray-em": [(V, B) => { const v = sqrt(2 * E * V / ME); return { "電子束半徑 r": 100 * ME * v / (E * B * 1e-3), "電子速率": v / 1e6 }; }],
  "radiation-shielding": [(x, m) => ({ "相對計數 I/I₀": 100 * exp(-m * x), "半值層 ln 2 / μ": log(2) / m })],
  "atom-structure": [(Z, N, e) => ({ "質量數 A = Z + N": Z + N, "淨電荷": Z - e, "粒子質量總和": Z * 1.007276 + N * 1.008665 + e * 0.00054858, "核半徑 ≈ 1.2∛A": 1.2 * Math.cbrt(Z + N) })],
  "bohr-hydrogen": [(a, b) => a <= b ? {} : ({ "光子能量 hf = ΔE": 13.6 * (1 / b / b - 1 / a / a), "波長 λ = 1240/ΔE": 1240 / (13.6 * (1 / b / b - 1 / a / a)), "高能階能量 E_nᵢ": -13.6 / a / a, "軌道半徑 r = n²a₀": a * a * 0.0529, "由 nᵢ 最多幾種光子": a * (a - 1) / 2 }), { tol: 0.01 }],
  "matter-wave": [(V, d, L) => { const p = sqrt(2 * ME * E * V), l = H / p; return { "物質波波長 λ = h/p": l * 1e9, "動量 p = √(2meV)": p * 1e24, "電子速率 v": p / ME / 1e6, "條紋間距 Δy = λL/d": l * L / (d * 1e-9) * 1000 }; }, { tol: 0.01 }],
  "x-ray-tube": [V => ({ "截止波長 λ_min = 1.24/V": H * C / (E * V * 1000) * 1e9 })],
  "millikan": [(V, v) => { const mg = v["油滴重量 mg"] * 1e-14; return { "電力是重力的": 3 * E * V / 0.01 / mg }; }, { own: true, tol: 0.01 }]
};

/* 固定種子，每次測的都是同一批位置 */
function rng(seed) { let s = seed; return () => { s = (Math.imul(s, 1664525) + 1013904223) | 0; return (s >>> 8) / 16777216; }; }
const seedOf = t => { let h = 7; for (const c of t) h = (Math.imul(h, 31) + c.charCodeAt(0)) | 0; return h; };

function check(id, [want, o]) {
  o = o || {}; LAST = null;
  const root = document.createElement("div"); root.dataset = { simId: id };
  const api = PL.get(id).build(root), ctx = LAST, S = ctx.sliders, n = S.length, bad = []; let count = 0, sets = 0;
  const rnd = rng(seedOf(id)), snap = (s, v) => {      // 測試環境的滑桿不會自己對齊刻度，真的瀏覽器會
    const step = Number(s.el && s.el.step) || 0;
    s.write(step ? Number((s.min + Math.round((v - s.min) / step) * step).toPrecision(10)) : v);
  };
  const base = S.map(s => s.read()), spots = [base, S.map(s => s.min), S.map(s => s.max)];
  for (let k = 0; k < 10; k++) spots.push(S.map(s => s.min + (s.max - s.min) * rnd()));
  spots.forEach((vals, k) => {
    S.forEach((s, i) => snap(s, vals[i]));
    Object.entries(o.set || {}).forEach(([label, v]) => S.find(s => s.label === label).write(v));
    const at = S.map(s => s.read());
    if (o.keep && !o.keep(...at)) return;
    if (api.rerender) api.rerender();
    if (o.step) {
      // 播放中的實驗：重新打開一次，從 t = 0 走同樣長的時間
      const r2 = document.createElement("div"); r2.dataset = { simId: id }; LAST = null;
      const a2 = PL.get(id).build(r2), c2 = LAST; c2.sliders.forEach((s, i) => s.write(at[i])); if (a2.rerender) a2.rerender();
      for (let i = 0; i < o.step * 60; i++) (c2.loops || []).forEach(l => l && l.stepOnce && l.stepOnce(1 / 60));
      compare(c2, at, k); if (a2.stop) a2.stop();
    } else compare(ctx, at, k);
  });
  function compare(c, at, k) {
    const read = {}; c.readouts.forEach(r => { read[r.label] = r.number; });
    const exp1 = want(...at.slice(0, o.own ? Math.min(at.length, want.length - 1) : at.length), ...(o.own ? [read] : []));
    if (!Object.keys(exp1).length) return;
    sets += 1;
    if (o.pair) { const [p, q] = o.pair; if (abs(read[p] - exp1[p]) > abs(read[p] - exp1[q])) { const t = exp1[p]; exp1[p] = exp1[q]; exp1[q] = t; } }      // A、B 哪一個在左邊不重要
    Object.entries(exp1).forEach(([label, y]) => {
      if (y === undefined) return;
      const where = S.map((s, i) => s.label + "=" + PL.fmt(at[i], 3)).join("、");
      if (!(label in read)) { bad.push("沒有這個讀數：" + label); return; }
      const got = read[label]; count += 1;
      if (y === null) { if (got != null) bad.push(label + " 不該有數字，得 " + PL.fmt(got, 3) + "（" + where + "）"); return; }
      const a = o.abs ? abs(got) : got;
      if (got == null || abs(a - y) > abs(y) * (o.tol || 0.004) + (o.floor || 0) + 1e-9) bad.push(label + " 得 " + (got == null ? "—" : PL.fmt(got, 4)) + "，應為 " + PL.fmt(y, 4) + "（" + where + "）");
    });
  }
  try { if (api.stop) api.stop(); } catch (e) { /* 收尾失敗不影響對帳 */ }
  return { bad: [...new Set(bad)], count, sets };
}

const ids = allIds(PL); let total = 0;
R.section("每個讀數都和獨立寫下的公式對帳（13 組滑桿位置）");
Object.entries(T).forEach(([id, row]) => {
  if (!ids.includes(id)) { R.ok(false, id, "課程裡沒有這個實驗"); return; }
  const r = check(id, row); total += r.count;
  if (r.bad.length || r.sets < 3) R.ok(false, id, r.sets < 3 ? "只比到 " + r.sets + " 組" : r.bad.slice(0, 3).join("；") + (r.bad.length > 3 ? "……共 " + r.bad.length + " 處" : ""));
});
R.ok(Object.keys(T).length >= 185, Object.keys(T).length + " 個實驗對過帳，共 " + total + " 個數字");

/*
 * 句子也要對帳。2026-12 逐句讀過三百多句判讀，抓到的都是這一類：
 * 凹透鏡的像寫「正立放大」、物體已經在滑了還說「撐得住」、平衡的兩條繩子一直顯示「不平衡」。
 *   n(讀數)、s(讀數的文字)、p(滑桿)、say 是旁邊那句判讀；回傳 false 就是說錯了，回傳 undefined 代表這組不比
 */
const image = ({ n, s }) => { const m = n("放大率 m"), t = s("成像"); return m == null ? undefined : /正立.*虛/.test(t) === (m > 0) && /放大/.test(t) === (abs(m) > 1.005) && /縮小/.test(t) === (abs(m) < 0.995); };
const SAYS = {
  "lens": image, "mirror": image,
  "friction": ({ s, say }) => /靜止/.test(s("狀態")) ? /^木塊靜止.*靜摩擦力/.test(say) : /^滑動時受動摩擦力/.test(say),
  "wall-friction": ({ s, say }) => /撐得住/.test(say) === /靜止/.test(s("判讀結果")),
  "incline-applied-force": ({ s, say }) => /^木塊靜止，所需靜摩擦力/.test(say) === /靜止/.test(s("受力判讀")),
  "stacked-block-friction": ({ s, say }) => /一起走/.test(say) === /不相對/.test(s("判讀結果")),
  "table-hanger": ({ n, say }) => /靜止/.test(say) === abs(n("系統加速度 a")) < 1e-6,
  "two-rope-equilibrium": ({ n, p, say }) => {
    const sum=n("鉛直分量合計"),top=max(n("左繩張力 Tₗ"),n("右繩張力 Tᵣ"));
    return abs(sum-p("重物質量 m")*g)<0.05 && (top>sum ? /^要維持平衡，張力較大/.test(say) : /^平衡時，兩條繩子/.test(say));
  },
  "vertical-circle": ({ p, say }) => { const x = p("最低點速率 v₀") ** 2 / (g * p("半徑 r")); return x < 1.99 ? /圓心等高處或更低處折返/.test(say) : x > 2.01 && x < 4.9 ? /鬆脫/.test(say) : x > 5.1 ? /順利/.test(say) : undefined; },
  "loop-track": ({ n, s, p }) => (p("釋放高度 h") < 2 * p("環半徑 R")) === /到不了/.test(s("最高點速度 v_頂")),
  "critical-angle": ({ n, say }) => /全反射/.test(say) === n("反射光占的比例") > 99.99 || /剛好/.test(say),
  "photoelectric": ({ n, p, say }) => /沒有光電子/.test(say) === (p("光強度")===0 || !(n("最大動能 Kmax") > 0)),
  "e-deflection": ({ n, say }) => /撞上/.test(say) === (n("板內偏轉量（向上為正）") == null),
  "skateboard-push": ({ n, s, p }) => (p("對方質量") > 60 ? /比較重.*慢/ : p("對方質量") < 60 ? /比較輕.*快/ : /一樣/).test(s("模型判讀")) && (n("對方速度") < n("A 同學（60 kg）的速度") - 1e-9) === p("對方質量") > 60
};
R.section("判讀那句話和畫面上的數字說的是同一件事");
{
  const timers = [], real = global.setInterval, wrong = []; let said = 0;
  global.setInterval = fn => { timers.push(fn); return 0; };            // 判讀靠計時器更新，這裡直接叫它
  Object.entries(SAYS).forEach(([id, rule]) => {
    timers.length = 0; LAST = null;
    const root = document.createElement("div"); root.dataset = { simId: id };
    const api = PL.get(id).build(root), c = LAST, S = c.sliders, rnd = rng(seedOf(id)), base = S.map(q => q.read());
    const spots = [base, S.map(q => q.min), S.map(q => q.max)]; for (let k = 0; k < 30; k++) spots.push(S.map(q => q.min + (q.max - q.min) * rnd()));
    const mode = (c.states || []).find(q => q.mode && q.labels), turns = mode ? mode.options : [null];
    turns.forEach(o => {
      if (o != null) mode.set(String(o));
      spots.forEach(v => {
        S.forEach((q, i) => q.write(v[i])); if (api.rerender) api.rerender(); timers.forEach(f => f());
        const of = l => c.readouts.find(q => q.label === l), box = root.querySelector(".sim-verdict-text");
        const ok = rule({ n: l => of(l).number, s: l => String(of(l).value), p: l => S.find(q => q.label === l).read(), say: box ? String(box.textContent) : "" });
        if (ok === undefined) return;
        said += 1; if (!ok) wrong.push(id + (o == null ? "" : "【" + o + "】") + " " + S.map(q => q.label + "=" + PL.fmt(q.read(), 2)).join("、") + "：" + (box ? box.textContent : ""));
      });
    });
    if (api.stop) api.stop();
  });
  global.setInterval = real;
  R.ok(!wrong.length && said > 400, Object.keys(SAYS).length + " 個實驗，" + said + " 組條件", wrong.slice(0, 5).join("；"));
}

R.section("第二個讀數是另一個物理量，不是把滑桿再抄一次");
{
  const copy = [];
  Object.keys(PL.second).forEach(id => {
    LAST = null;
    const root = document.createElement("div"); root.dataset = { simId: id };
    const api = PL.get(id).build(root), c = LAST, S = c.sliders;
    c.readouts.filter(r => r.second).forEach(r => {
      const same = S.find(s => [0.2, 0.5, 0.8].every(u => { s.write(s.min + (s.max - s.min) * u); api.rerender(); const v = s.read(), y = r.number; return y != null && abs(y - v) <= abs(v) * 1e-6 + 1e-9; }));
      if (same && !/時間/.test(same.label)) copy.push(id + "：" + r.label);
      S.forEach(s => s.write(s.initial));
    });
    if (api.stop) api.stop();
  });
  R.ok(!copy.length, Object.keys(PL.second).length + " 個實驗", copy.join("；"));
}
R.done();
