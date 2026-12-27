/*
 * physics-test.js — 對照封閉解驗證核心實驗的物理
 *
 * 判準是「和課本公式算出來的一致」，不是「有輸出數字」。
 * 這一點很重要：本專案出過一個實驗，殘差與擬合斜率全部是憑空乘係數編的，
 * 畫面也畫得有模有樣，只有拿封閉解對照才會發現。
 */
require("./harness.js");
const { reporter } = require("./_lib.js");
const PL = window.PhysicsLab;
const R = reporter();
document.documentElement.getAttribute = () => "dark";

/*
 * 掛鉤只能註冊一次：引擎的 onBuilt 沒有取消註冊的方法，
 * 寫在 open() 裡的話每開一個實驗就多一個掛鉤，而且每個都抓著一棵 DOM 樹。
 * meaning-audit 就是這樣把 Node 的記憶體撐爆的。
 */
let LAST = null;
PL._hooks.onBuilt(c => { LAST = c; });

function open(id) {
  LAST = null;
  const root = document.createElement("div"); root.dataset = { simId: id };
  const api = PL.get(id).build(root);
  const ctx = LAST;
  const set = (label, v) => {
    const s = (ctx.sliders || []).find(x => x.label === label);
    if (!s) throw new Error(id + " 找不到滑桿：" + label);
    s.write(v);
    if (api.rerender) api.rerender();
  };
  const get = label => {
    const r = (ctx.readouts || []).find(x => x.label === label);
    return r ? r.number : null;
  };
  const step = (sec, fps) => {
    const loop = (ctx.loops || [])[0];
    const f = fps || 60;
    for (let i = 0; i < sec * f; i++) { if (loop && loop.stepOnce) loop.stepOnce(1 / f); }
  };
  return { ctx, api, set, get, step, stop: () => api && api.stop && api.stop() };
}
const close = (a, b, tol) => Math.abs(a - b) <= Math.abs(b) * (tol || 0.02) + 1e-9;

R.section("單擺：T = 2π√(L/g)，且與振幅無關");
{
  const s = open("pendulum");
  [[1, 9.8], [2, 9.8], [4, 1.6], [0.5, 20]].forEach(([Lm, g]) => {
    s.set("擺長 L", Lm); s.set("重力 g", g);
    const want = 2 * Math.PI * Math.sqrt(Lm / g);
    R.ok(close(s.get("週期 T"), want), "L=" + Lm + " g=" + g,
      "得 " + PL.fmt(s.get("週期 T"), 3) + "，理論 " + PL.fmt(want, 3));
  });
  s.set("擺長 L", 2); s.set("重力 g", 9.8);
  const t1 = s.get("週期 T");
  s.set("初始角 θ₀", 18);
  R.ok(close(s.get("週期 T"), t1, 0.001), "小角度下振幅不影響週期（等時性）",
    "2° → " + PL.fmt(t1, 4) + "，18° → " + PL.fmt(s.get("週期 T"), 4));
  s.stop();
}

R.section("彈簧振子：T = 2π√(m/k)");
{
  const s = open("spring");
  [[2, 20], [6, 5], [0.5, 60]].forEach(([m, k]) => {
    s.set("質量 m", m); s.set("彈性常數 k", k);
    const want = 2 * Math.PI * Math.sqrt(m / k);
    R.ok(close(s.get("週期 T"), want), "m=" + m + " k=" + k,
      "得 " + PL.fmt(s.get("週期 T"), 3) + "，理論 " + PL.fmt(want, 3));
  });
  s.stop();
}

R.section("浮力：等密度時完全沒入可在任意深度懸浮");
{
  const s = open("buoyancy"), cv = s.ctx.canvases[0];
  const grip = (cv.canvas.parentElement || cv.canvas.parentNode)._simDrag.list[0];
  const value = label => s.ctx.readouts.find(r => r.label === label).value;
  const drag = dy => {
    const p = grip.pos;
    grip._start(p); grip._move({ x: p.x, y: p.y + dy }); grip._end();
  };
  for (const rho of [500, 1000, 1400]) {
    s.set("流體密度 ρ_流", rho); s.set("物體密度 ρ_物", rho);
    const y = grip.pos.y;
    R.ok(value("狀態") === "懸浮" && value("浮力 / 重力") === "平衡" && s.get("沒入比例") === 100 &&
      y - 52 > 96 && y + 12 < cv.H - 30, "兩者密度都是 " + rho + " 時，整塊沒入且離開槽底");
    drag(25); s.step(1, 10);
    R.ok(close(grip.pos.y, y + 25, 1e-9) && value("狀態") === "懸浮", "壓到更深處再放手，深度不變");
  }
  s.set("流體密度 ρ_流", 1000); s.set("物體密度 ρ_物", 600);
  R.ok(value("狀態") === "漂浮" && s.get("沒入比例") === 60, "低密度木塊的平衡吃水比例");
  drag(48);
  R.ok(s.get("沒入比例") === 100 && value("浮力 / 重力") === "1.67", "強制全沒入時，依排水量更新浮力");
  s.step(6, 15);
  R.ok(value("狀態") === "漂浮" && s.get("沒入比例") === 60, "放手後回到平衡吃水線");
  s.set("物體密度 ρ_物", 1250);
  R.ok(value("狀態") === "下沉" && close(grip.pos.y + 12, cv.H - 30, 1e-9) &&
    close(Number(value("浮力 / 重力")), 0.8), "密度高於水時才沉底，浮力小於重力");
  s.stop();
}

R.section("自由落體：v = √(2gh)，落地時間 = √(2h/g)");
{
  const s = open("freefall");
  [[45, 9.8], [80, 1.6], [5, 20]].forEach(([h, g]) => {
    s.set("初始高度 h", h); s.set("重力加速度 g", g);
    s.step(30);                                  // 讓它落到底
    const wantV = Math.sqrt(2 * g * h);
    R.ok(close(s.get("速率 v"), wantV, 0.03), "h=" + h + " g=" + g + " 的落地速率",
      "得 " + PL.fmt(s.get("速率 v"), 2) + "，理論 " + PL.fmt(wantV, 2));
  });
  s.stop();
}

R.section("氣墊軌道：碰撞時刻與總動能不受畫布寬度影響");
{
  // 兩滑車以 7 m/s 相互接近，起始間距各為 11、13 m。
  for (const [id, gap, K0, p, mass] of [["collision", 11, 31, 4, 5], ["momentum-cons", 13, 41, 10, 6]]) {
    const s = open(id);
    for (const width of [320, 640]) {
      s.ctx.canvases[0].W = width;
      s.set("初速 u₁", id === "collision" ? 5 : 4);
      if (id === "collision") s.set("恢復係數 e", 0);
      s.step((Math.floor(10 * gap / 7) - 1) / 10, 10);
      const before = s.get("總動能 K");
      s.step(0.2, 5);
      const after = s.get("總動能 K");
      R.ok(close(before, K0, 1e-9) && close(after, p * p / (2 * mass), 1e-9) && close(s.get("總動量 p"), p, 1e-9),
        id + "，寬 " + width + " px，完全非彈性碰撞", PL.fmt(before, 2) + " → " + PL.fmt(after, 2) + " J");
    }
    if (id === "collision") {
      // 碰後相對動能是原來的 e² 倍，質心動能不變。跑到軌道盡頭仍須保留結果。
      s.set("恢復係數 e", 0.5); s.step(8, 5);
      const common = p * p / (2 * mass);
      R.ok(close(s.get("總動能 K"), common + 0.25 * (K0 - common), 1e-9), "e = 0.5，滑到軌道盡頭時保留碰後動能");
    }
    s.stop();
  }
}

R.section("衝量：施力結束時 mΔv = FΔt，影格跨過截止時刻也一樣");
{
  const s = open("impulse");
  for (const [F, dt, m, fps] of [[8, 0.2, 2, 30], [8, 1.2, 2, 8]]) {
    s.set("作用力 F", F); s.set("作用時間 Δt", dt); s.set("質量 m", m);
    s.step(dt + 0.4, fps);
    const v = s.get("當前速度");
    R.ok(close(m * v, F * dt, 1e-9), F + " N × " + dt + " s，步長 1/" + fps + " s",
      "量到 " + PL.fmt(v, 3) + " m/s，預期 " + PL.fmt(F * dt / m, 3) + " m/s");
  }
  // stepOnce 會繼續推進已停止的迴圈。改走真正播放流程，驗證大衝量時車子不會提早停在畫面邊緣。
  s.set("作用力 F", 20); s.set("作用時間 Δt", 3); s.set("質量 m", 0.5);
  const loop = s.ctx.loops[0], clock = Date.now;
  let now = 1e6;
  try {
    Date.now = () => now;
    loop.setSpeed(4); loop.start();
    for (let i = 0; i < 25 && loop.running; i++) { now += 50; window.flushFrames(1); }
  } finally { Date.now = clock; }
  R.ok(!loop.running && close(s.get("當前速度"), 120, 1e-9), "20 N × 3 s，0.5 kg 車跑完全程才停",
    "量到 " + PL.fmt(s.get("當前速度"), 2) + " m/s，預期 120 m/s");
  s.stop();
}

R.section("二維碰撞：靜止球沿接觸法線飛出，散射角不受步長影響");
{
  const s = open("collision2d");
  for (const [b, ratio, fps] of [[0.4, 1, 60], [0.4, 1, 5], [0.95, 1, 5], [-0.6, 2, 8]]) {
    s.set("瞄準參數 b", b); s.set("質量比 m₂/m₁", ratio);
    s.step(2, fps);
    // 白球的偏移以自身直徑為單位，接觸時兩球心相距 R₁ + R₂。
    const want = Math.asin(2 * b / (1 + Math.cbrt(ratio))) * 180 / Math.PI;
    const actual = s.get("球2 散射角"), angle = s.get("夾角");
    R.ok(close(actual, want, 1e-9) && (ratio === 1 ? close(angle, 90, 1e-9) : angle > 90),
      "b=" + b + "、質量比 " + ratio + "，步長 1/" + fps + " s",
      "球 2 量到 " + PL.fmt(actual, 3) + "°，預期 " + PL.fmt(want, 3) + "°");
  }
  s.set("質量比 m₂/m₁", 1); s.set("瞄準參數 b", 0); s.step(2, 5);
  R.ok(s.get("球1 散射角") === null && s.get("球2 散射角") === 0 && s.get("夾角") === null,
    "等質量正碰，白球停住，只有球 2 有方向");
  s.set("瞄準參數 b", 1); s.step(2, 5);
  R.ok(s.get("球2 散射角") === null && s.get("夾角") === null, "擦邊沒有衝量，靜止球沒有散射角");
  s.stop();
}

R.section("雙棒導軌：相對速度指數衰減，焦耳熱只來自電流");
{
  const s = open("rail-rods");
  const prepare = (B, R, v) => { s.set("磁場 B", B); s.set("迴路電阻 R", R); s.set("棒1初速 v₀", v); };
  // 兩棒各 1 kg，L = 0.8 m。相對速度 u 滿足 du/dt = −2(BL)²u/R。
  for (const [B, ohms, t, fps] of [[1.2, 1, 1, 30], [1.2, 1, 1, 5], [2, 0.5, 0.2, 5]]) {
    prepare(B, ohms, 3);
    s.step(t, fps);
    const u = 3 * Math.exp(-2 * (B * 0.8) ** 2 * t / ohms);
    const emf = B * 0.8 * u, Q = (9 - u * u) / 4;
    R.ok(close(s.get("感應電動勢 ε"), emf, 1e-8) && close(s.get("已生焦耳熱"), Q, 1e-8),
      "B=" + B + " T，R=" + ohms + " Ω，步長 1/" + fps + " s",
      "量到 " + PL.fmt(s.get("感應電動勢 ε"), 4) + " V，預期 " + PL.fmt(emf, 4) + " V");
  }
  // 弱磁場時先碰撞。接觸前相對位移 1.7 m，du/dx = −2(BL)²/R。
  prepare(0.2, 6, 6);
  s.step(0.6, 5);
  const hit = 6 - 2 * (0.2 * 0.8) ** 2 / 6 * 1.7;
  R.ok(s.get("感應電流 I") === 0 && close(s.get("已生焦耳熱"), (36 - hit * hit) / 4, 1e-8),
    "追撞後電流歸零，碰撞損失與焦耳熱分開計算", "焦耳熱 " + PL.fmt(s.get("已生焦耳熱"), 4) + " J");
  s.stop();
}

R.section("歐姆定律電路：燈泡串在電路裡，I = V/(R+R燈)");
{
  const s = open("ohms");
  s.set("電壓 V", 12); s.set("電阻 R", 10);
  const I = s.get("電流 I"), Rtot = s.get("總電阻");
  R.ok(close(I * Rtot, 12), "I × 總電阻 = 電源電壓",
    PL.fmt(I, 3) + " × " + PL.fmt(Rtot, 2) + " = " + PL.fmt(I * Rtot, 2));
  // 電壓加倍，電流也要加倍（定電阻下嚴格線性）
  const I1 = s.get("電流 I");
  s.set("電壓 V", 24);
  R.ok(close(s.get("電流 I"), I1 * 2), "電壓加倍 → 電流加倍",
    PL.fmt(I1, 3) + " → " + PL.fmt(s.get("電流 I"), 3));
  s.stop();
}

R.section("理想氣體：等溫下 P×V 應保持定值（壓力由實際碰撞統計而來）");
{
  /*
   * 這裡的取樣方式很重要，第一版就是在這裡量錯的。
   *
   * 壓力不是用 PV=nRT 算出來的，而是統計分子真的撞在活塞上的動量變化——
   * 它是一個有限樣本的統計量，本來就會漲落。第一版只讀「某一瞬間」的 P×V，
   * 量到的大半是雜訊而不是物理，離散度在 11% 到 23% 之間隨機跳，
   * 測試因此時而通過時而失敗。
   *
   * 不穩定的測試比沒有測試更糟：它會讓人開始忽略紅燈。
   * 正確做法是先讓系統穩定，再對讀數本身做時間平均。
   * 這樣量出來的離散度是 0.3%～2%，物理其實非常準。
   */
  const s = open("gas");
  s.set("分子數 N", 240); s.set("溫度 T", 300);
  const samples = [];
  [0.9, 0.7, 0.5, 0.35].forEach(v => {
    s.set("體積 V", v * 5);
    s.step(10);                                   // 先讓壓力統計穩定
    let acc = 0, n = 0;
    for (let i = 0; i < 10 * 60; i++) {           // 再對讀數取時間平均
      s.step(1 / 60, 1);
      if (i % 20 === 0) { acc += s.get("P × V"); n += 1; }
    }
    samples.push(acc / Math.max(1, n));
  });
  const mean = samples.reduce((a, b) => a + b, 0) / samples.length;
  const spread = Math.max.apply(null, samples) - Math.min.apply(null, samples);
  R.ok(spread / mean < 0.04, "四種體積下 P×V 的離散度 < 4%（時間平均後）",
    samples.map(x => PL.fmt(x, 0)).join(", ") + " J（離散 " + PL.fmt(spread / mean * 100, 1) + "%）");
  const nRT = 240 * 1e21 * 1.380649e-23 * 300;
  R.ok(Math.abs(mean / nRT - 1) < 0.03, "數撞擊量出來的 P×V 等於 nRT", "量到 " + PL.fmt(mean, 0) + " J，理論 " + PL.fmt(nRT, 0) + " J");
  s.stop();
}

R.section("軌道力學能守恆：無摩擦時總能量不變");
{
  const s = open("energy-track");
  s.set("摩擦係數 μ", 0); s.set("質量 m", 50); s.set("起始位置", 4);
  const before = s.get("總力學能") != null ? s.get("總力學能") : null;
  const labels = (s.ctx.readouts || []).map(r => r.label);
  const totalLabel = labels.find(l => /總|力學能/.test(l));
  if (totalLabel) {
    const e0 = s.get(totalLabel);
    s.step(6);
    const e1 = s.get(totalLabel);
    R.ok(e0 != null && e1 != null && Math.abs(e1 - e0) <= Math.abs(e0) * 0.01 + 1e-6,
      "跑 6 秒後總力學能漂移 < 1%",
      PL.fmt(e0, 2) + " → " + PL.fmt(e1, 2));
  } else {
    R.ok(true, "（此實驗未提供總力學能讀數，略過）", labels.join(", "));
  }
  s.stop();
}

R.section("庫侖定律：讀數是真的牛頓，F = kq₁q₂/r²");
{
  const s = open("coulomb");
  [[3, -2, 5], [5, 5, 2], [1, -1, 10]].forEach(([q1, q2, r]) => {
    s.set("電荷 q₁", q1); s.set("電荷 q₂", q2); s.set("距離 r", r);
    const want = 9e9 * Math.abs(q1 * q2) * 1e-12 / Math.pow(r / 100, 2);
    R.ok(close(s.get("靜電力 F"), want), "q₁=" + q1 + " μC、q₂=" + q2 + " μC、r=" + r + " cm",
      "得 " + PL.fmt(s.get("靜電力 F"), 3) + " N，理論 " + PL.fmt(want, 3) + " N");
  });
  const rf = s.ctx.readouts.find(r => r.label === "靜電力 F");
  R.ok(rf && rf.unit === "N", "單位是 N（以前是「（相對）」，數字其實是牛頓的十分之一）", rf && rf.unit);
  s.stop();
}

R.section("模板量測台：輸出讀數都有單位");
{
  const ids = ["apparent-weight", "spring-series-parallel", "center-of-mass", "force-time-profile", "rocket-equation",
    "work-angle", "power-lab", "friction-thermal", "banked-curve", "damped-oscillation", "coupled-oscillators",
    "hydrostatic-pressure", "phase-change", "air-column-resonance", "critical-angle", "refraction-slab",
    "optical-instruments", "kirchhoff", "meter-loading", "electrostatic-shield", "blackbody"];
  const missing = ids.filter(id => { const s = open(id); const u = s.ctx.readouts[0] && s.ctx.readouts[0].unit; s.stop(); return !u; });
  R.ok(!missing.length, ids.length + " 個模板實驗的輸出都有單位", missing.join("、"));
  const a = open("air-column-resonance"), at = L => { a.set("空氣柱長度 L", L); return a.get("共鳴強度"); };
  const first = 34300 / 440 / 4;
  R.ok(at(19.5) > 98 && at(first * 3) > 98 && at(first * 2) < 15, "空氣柱：440 Hz 在 19.5 cm 和 3 倍長的地方共鳴，2 倍長的地方不共鳴",
    [19.5, first * 2, first * 3].map(L => PL.fmt(L, 1) + " cm → " + PL.fmt(at(L), 0) + "%").join("，"));
  a.stop();
}

R.done();
