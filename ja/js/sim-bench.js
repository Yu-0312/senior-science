/*
 * sim-bench.js — 模板式量測台
 *
 * extended、advanced、comprehensive 與 open-labs 系列共用量測、記錄和繪圖工具。
 *
 * 一、PL.bench 負責量測與關係圖。PL.bench.instrument 把時間和器材把手傳給各場景。
 *
 * 二、PL.second：第二個物理量。
 *   以前第二個讀數只是把滑桿的值再印一次，等於整個實驗只量得到一個量。
 *   這裡替每個實驗補上真正會跟著變的第二個（有些有第三個）物理量：
 *     實驗代號: [[名稱, 單位, (a, b, v, c) => 值, 小數位], …]      a、b、c 是滑桿，v 是主讀數
 *   挑選的原則：和主讀數一起看，才看得出一件事。
 *     滑輪組：施力變小了，要作的功沒有變；毛細管：越細爬得越高，撐起的水卻越少；
 *     RL 電路：時間常數變了，最後的電流不一定變。
 *   公式放在一起，truth-test 才能逐條和課本公式對帳。
 */
(function () {
  "use strict";
  const PL = window.PhysicsLab;
  if (!PL || !PL.ui) return;
  const G = 9.8, PI = Math.PI, MU0 = 4e-7 * PI, sin = d => Math.sin(d * PI / 180), cos = d => Math.cos(d * PI / 180);
  const hex = q => Math.round(q * 255 / 100).toString(16).padStart(2, "0").toUpperCase();
  /* 光從折射率 n 的介質射向空氣，反射光占多少（非偏振光的菲涅耳公式；超過臨界角就是全部） */
  const reflect = (n, deg) => {
    const s2 = n * sin(deg); if (s2 >= 1) return 1;
    const c1 = cos(deg), c2 = Math.sqrt(1 - s2 * s2), rs = (n * c1 - c2) / (n * c1 + c2), rp = (c1 - n * c2) / (c1 + n * c2);
    return (rs * rs + rp * rp) / 2;
  };

  PL.second = {
    /* ---------- 運動與力 ---------- */
    "motion-sensor": [["終点での反射音の時間", "ms", d => 2 * d / 343 * 1000, 1]],
    "reaction-time": [["停止距離（ブレーキの μ = 0.7）", "m", (v, t) => v * t + v * v / (2 * 0.7 * G), 1]],
    "terminal-velocity": [["このときの抵抗力 = 重力", "N", m => m * G, 2]],
    "apparent-weight": [["ふだんの体重の", "倍", (m, a) => (G + a) / G, 2]],
    "spring-series-parallel": [["並列の合成ばね定数", "N/m", (p, q) => p + q, 1]],
    "rolling-motion": [["回転に使われる運動エネルギー", "%", b => 100 * b / (1 + b), 1]],
    "lever-machine": [["荷物を 10 cm 上げるのに押す距離", "cm", (w, r) => 10 * r, 1]],
    "pulley-system": [["荷物を 1 m 上げる仕事", "J", w => w / 0.82, 0]],
    "contact-pressure": [["大気圧の", "倍", (f, a, p) => p / 101.3, 2]],
    "truss-bridge": [["端の斜めの部材にかかる力", "N", (p, l) => p / 2 / Math.sin(Math.atan(24 / l)), 0]],
    "center-of-mass": [["重心までの距離の比 d₁ ÷ d₂", "", (p, q) => q / p, 2]],
    "force-time-profile": [["0.5 kg の台車の衝突前後の |Δv|", "m/s", j => j / 0.5, 1]],
    "rocket-equation": [["打ち上げ質量にしめる燃料", "%", (v, r) => 100 * (1 - 1 / r), 1]],
    "multistage-rocket": [["第一宇宙速度の", "%", (v, r, d) => d / 7900 * 100, 0]],
    "water-rocket": [["推力 ÷ 重力", "倍", (f, m) => f / (m * G), 4]],
    "crumple-zone": [["平均の減速の大きさ", "g", (m, t) => 14 / t / G, 1]],
    "skateboard-push": [["A（60 kg）の速さ", "m/s", t => 150 * t / 60, 2]],

    /* ---------- 能量 ---------- */
    "work-angle": [["仕事をしない分力 F sin θ", "N", (f, d) => f * PL.sind(d), 3]],
    "power-lab": [["馬力に換算", "hp", (w, t) => w / t / 746, 3]],
    "friction-thermal": [["ちょうどこの距離をすべる初速", "m/s", (m, d) => Math.sqrt(2 * m * G * d), 2]],
    "energy-forms": [["失われたエネルギー", "J", (e, n) => e * (1 - n / 100), 0]],
    "simple-machine-efficiency": [["摩擦で出た熱", "J", (w, l) => w * l / 100, 0]],
    "hydroelectric-power": [["水の流れの仕事率 ρgQh", "kW", (q, h) => G * q * h, 0]],
    // 最小葉片、最低風速只有 0.00377 kW，與記錄表同樣保留至 0.001 kW。
    "wind-turbine": [["風の仕事率 ½ρAv³", "kW", (r, v) => 0.6 * PI * r * r * v * v * v / 1000, 3]],
    "solar-cell": [["日照 4 時間の発電量", "kWh", (i, s, p) => p * 4 / 1000, 2]],

    /* ---------- 轉動、重力與振動 ---------- */
    "banked-curve": [["向心加速度 g tan θ", "m/s²", (r, d) => G * Math.tan(d * PI / 180), 2]],
    "rotation-dynamics": [["静止から 1 回転する時間", "s", (t, i, al) => Math.sqrt(4 * PI / al), 2]],
    "cavendish-balance": [["2 つの球の間の引力", "nN", (m, d) => 6.674e-11 * m * 0.73 / (d * d) * 1e9, 2]],
    "damped-oscillation": [["減衰比 β ÷ ω₀", "", (x, b) => b / 2.8, 2]],
    "coupled-oscillators": [["エネルギーが往復する時間", "s", (k, m, f) => 1 / f, 1]],
    "physical-pendulum": [["支点のまわりの慣性モーメント I", "kg·m²", (i, d) => i + 2.6 * d * d, 3], ["同じ周期の単振り子の長さ I/(md)", "m", (i, d) => (i + 2.6 * d * d) / (2.6 * d), 3]],
    "torsion-pendulum": [["30° ねじったときのもどす力のモーメント", "N·m", (i, k) => k * PI / 6, 3]],
    "resonance-phase-lag": [["振幅の拡大", "倍", (f, n) => { const r = f / n; return 1 / Math.hypot(1 - r * r, 0.35 * r); }, 2]],

    /* ---------- 流體與熱 ---------- */
    "hydrostatic-pressure": [["絶対圧 P₀ + ρgh", "kPa", (h, d, p) => 101.3 + p, 1]],
    "density-lab": [["水に入れたときの浮力", "N", (m, v) => Math.min(m, v) * G / 1000, 2]],
    "atmospheric-pressure": [["この高さでの大気圧", "kPa", h => 101.3 * Math.exp(-h / 8500), 1]],
    "surface-tension": [["持ち上がった水の重さ", "mN", (r, s) => 2 * PI * r * s * 0.94, 3]],
    "viscosity-reynolds": [["乱流になりはじめる流速", "m/s", (v, n) => 2.3 * n, 2]],
    "continuity-hydraulic": [["小ピストンを 10 cm 押すと大ピストンが上がる高さ", "cm", r => 10 / r, 2]],
    "u-tube-manometer": [["血圧計の単位に換算", "mmHg", p => p / 133.3, 1]],
    "phase-change": [["とけたあと沸とうするまでの時間", "s", (m, p) => m * 4186 * 100 / p, 0]],
    "heat-transfer": [["10 時間で失われる熱エネルギー", "kWh", (t, r, q) => q / 100, 2]],
    "heat-conduction": [["1 時間でとかせる氷", "g", (t, l, p) => p * 3600 / 334, 0]],
    "thermal-expansion": [["両端を固定したときの熱応力", "MPa", (l, t) => 2.4 * t, 0]],
    "calorimetry-mixing": [["湯が出した熱（冷水 100 g）", "kJ", (h, c, t) => 0.14 * 4.186 * (h - t), 2]],
    "metal-specific-heat": [["金属が出した熱", "kJ", (h, c, t) => 0.35 * 0.45 * (h - t), 2]],

    /* ---------- 波動與聲音 ---------- */
    "reflection-boundary": [["反射する端の最大の変位", "cm", (x, free) => free < 0.5 ? 0 : 2 * x, 1]],
    "sound-intensity": [["音のレベル（1 m・振幅 1 で 60 dB）", "dB", (r, x) => 60 + 20 * Math.log10(x / r), 1]],
    "air-column-resonance": [["1 番目の共鳴の長さ λ/4", "cm", (l, f) => 34300 / f / 4, 1], ["さらに λ/2 長いと、また共鳴", "cm", (l, f) => 34300 / f / 2, 1]],
    "string-wave-speed": [["長さ 1 m の弦の基本振動数", "Hz", (t, m, v) => v / 2, 1]],
    "string-harmonic-spectrum": [["弦を伝わる波の速さ", "m/s", (l, t) => Math.sqrt(t / 0.003), 1]],
    "sound-properties": [["空気中の波長", "m", f => 343 / f, 3]],
    "echo-ultrasound": [["この音速になる気温", "°C", (t, v) => (v - 331) / 0.6, 0]],
    "noise-barrier": [["10 m の位置より小さくなった分", "dB", (r, l) => 20 * Math.log10(r / 10) + l, 1]],
    "seismic-waves": [["振動数の比 f ÷ f₀", "", (f, t) => f * t, 2]],
    "seismic-triangulation": [["S 波の速さ", "km/s", (t, v) => v / 1.73, 2], ["P 波が観測点に着くまで", "s", (t, v, d) => d / v, 1]],

    /* ---------- 光學 ---------- */
    "critical-angle": [["反射する光の割合", "%", (n, d) => 100 * reflect(n, d), 1]],
    "refraction-slab": [["ガラスの中の屈折角", "°", (t, d) => Math.asin(sin(d) / 1.5) * 180 / PI, 1]],
    "optical-instruments": [["鏡筒の長さ fₒ + fₑ", "cm", (o, e) => (o + e) / 10, 1]],
    "malus-law": [["残った電場の振幅 cos θ", "%", d => 100 * PL.cosd(d), 1]],
    "thin-film": [["膜の中の屈折角 θ₂", "°", (t, d) => Math.asin(sin(d) / 1.33) * 180 / PI, 1]],
    "fizeau-light-speed": [["光の往復で歯車が回る分", "歯分", (n, f) => n * f * 2 * 8633 / 2.9979e8, 2]],
    "shadow-pinhole": [["身長 1.7 m の人の像の高さ", "cm", (o, i) => 170 * i / o, 1]],
    "rgb-color-mixing": [["混ざった色のコード", "", (r, g, v, b) => "#" + hex(r) + hex(g) + hex(b == null ? 42 : b)]],
    "fiber-optics": [["損失の合計", "dB", (l, r) => 0.2 * l + 30 * Math.exp(-r / 3), 2], ["うち曲げによる損失", "dB", (l, r) => 30 * Math.exp(-r / 3), 2]],
    "human-eye": [["網膜から像までのずれ（正は後ろ）", "mm", (o, f, i) => (i - 2) * 10, 2], ["はっきり見える焦点距離", "cm", o => 100 / (50 + 1 / o), 3]],
    "camera-exposure": [["露出値 EV", "", (n, t) => Math.log2(n * n / t), 1]],
    "lens-combination": [["屈折力の合計", "D", (p, q) => 100 / p + 100 / q, 2]],
    "photometry-inverse-square": [["ちょうど 500 lx（読書の明るさ）になる距離", "m", (r, i) => Math.sqrt(i / 500), 2]],
    "prism-spectrometer": [["対称な光路での入射角", "°", (p, d) => (p + d) / 2, 1]],
    "fresnel-diffraction": [["中心の明るさは入射光の", "倍", (r, z, n) => 4 * Math.pow(Math.sin(PI * n / 2), 2), 4]],

    /* ---------- 電 ---------- */
    "kirchhoff": [["もう一方の電流 I₃（24 Ω）", "A", v => v / 24, 3], ["全体の電流 I₁ = I₂ + I₃", "A", (v, r) => v / r + v / 24, 3]],
    "meter-loading": [["電圧計の読み（本当は 6 V）", "V", (r, m) => 12 * m / (r + 2 * m), 2]],
    "electrostatic-shield": [["殻の外側の面の誘導電荷", "pC/m²", e => 8.854 * e, 0]],
    "electrostatic-induction": [["棒の電気量に対する誘導電荷", "%", (q, r) => 600 / (r + 6), 1]],
    "electric-heating": [["電流 I = V/R", "A", (v, r) => v / r, 2]],
    "household-circuit": [["全体の電流 I = P/V", "A", p => p / 110, 1]],
    "voltage-divider": [["上の抵抗にかかる電圧", "V", (v, r) => v * (1 - r), 2]],
    "rc-timer": [["時刻 t", "s", t => t, 1], ["残っている充電電流", "%", (t, tau) => 100 * Math.exp(-t / tau), 1]],
    "electrolysis": [["流れた電子の数", "×10²¹ 個", (i, t) => i * t / 160.2, 2]],
    "bode-low-pass": [["残っている出力電圧", "%", (f, c) => 100 / Math.hypot(1, f / c), 1], ["位相の遅れ", "°", (f, c) => Math.atan(f / c) * 180 / PI, 1]],
    "rl-transient": [["最後の電流 V/R（12 V）", "A", (l, r) => 12 / r, 2], ["コイルにたまるエネルギー ½LI²", "J", (l, r) => 0.5 * l * 144 / (r * r), 3]],
    "rlc-resonance": [["共振時の誘導リアクタンス = 容量リアクタンス", "Ω", (l, c) => Math.sqrt(l * 1000 / c), 1]],
    "semiconductor-led": [["光りはじめる電圧を超えた分", "V", (v, e) => v - e, 2]],
    "oscilloscope": [["最大と最小の差 Vpp", "V", (f, v) => 2 * v, 2], ["実効値 V₀/√2", "V", (f, v) => v / Math.SQRT2, 2]],

    /* ---------- 磁 ---------- */
    "ampere-force": [["最大値に対する割合", "%", (i, d) => 100 * PL.sind(d), 1]],
    "motional-emf": [["回路の電流（R = 2 Ω）", "A", (v, b, e) => e / 2, 2], ["棒を押す力 F = BIL", "N", (v, b, e) => b * e / 2, 2]],
    "coil-torque": [["コイルを貫く磁束", "mWb", (i, d) => 2 * PL.cosd(d), 2]],
    "current-balance": [["てんびんの読みの増加 F/g", "g", (i, b, f) => f / G * 1000, 1]],
    "hall-effect": [["キャリアの平均の速さ", "m/s", i => i / 2, 2]],
    "eddy-current": [["ブレーキの仕事率 Fv", "W", (v, s, f) => f * v, 2]],
    "compass-field": [["合成した磁場の大きさ", "μT", (b, d) => Math.hypot(36 + b * cos(d), b * sin(d)), 1]],
    "electromagnet": [["鉄しんがないときの磁場", "mT", (n, i) => MU0 * n * i / 0.1 * 1000, 2]],
    "tangent-galvanometer": [["コイルの中心の磁場", "μT", (i, r) => MU0 * 40 * i / (2 * r) * 1e6, 1]],
    "biot-savart-axis": [["コイルの中心の磁場の", "%", (z, r) => 100 * Math.pow(r * r / (r * r + z * z), 1.5), 1]],
    "cyclotron-frequency": [["10 MeV での軌道半径", "cm", (b, m) => 45.7 * Math.sqrt(m) / b, 1]],
    "mutual-induction": [["2 次コイルに 10 Ω をつないだ電流", "mA", (r, m, e) => e * 100, 1]],
    "em-polarization": [["通りぬける強さ cos² θ", "%", d => 100 * PL.cosd(d) ** 2, 2]],
    "antenna-resonance": [["波長 λ = c/f", "m", f => 299.8 / f, 3], ["最もよい長さ λ/4", "m", f => 299.8 / f / 4, 3]],

    /* ---------- 近代物理 ---------- */
    "blackbody": [["光度（太陽の）", "倍", (t, r) => r * r * Math.pow(t / 5772, 4), 2]],
    "spectroscopy": [["光の振動数 ΔE/h", "×10¹⁴ Hz", e => 2.418 * e, 2]],
    "radiation-shielding": [["半価層 ln 2 / μ", "cm", (x, m) => Math.LN2 / m, 2]]
  };

  /* own：實驗自己算的（要用到場景裡的模型），接在共用的後面 */
  function second(parent, id, own) {
    const defs = (PL.second[id] || []).concat(own || []), outs = defs.map(d => PL.ui.readout(parent, { label: d[0], unit: d[1], second: true, displayLabel: id==="mutual-induction" ? "10 Ω の電流の大きさ" : undefined }));
    return (a, b, v, c) => defs.forEach((d, i) => outs[i].set(d[2](a, b, v, c), d[3]));
  }

  /*
   * 外殼。cfg 是實驗表裡的一列：{ a, b, c?, output, unit, calc, status?, sweep?, own? }，
   * 滑桿的寫法是 [名稱, 最小, 最大, 預設, 單位, 步距?, 小數位?]。o 是各檔不一樣的地方：
   *   caption、section、ratio、width、digits(滑桿)、places(主讀數)
   *   setup(B)        滑桿建好之後：掛把手、準備場景要用的狀態
   *   scene(B, s)     畫一格。s = { a, b, c, v, dt, t, running, kit }
   *   buttons(B, row)／records(B)／extra(B, 圖)   連續記錄的實驗用
   *   tick(B, dt)、live(B)    播放時第一根滑桿自己往前走的實驗用
   *   hold(B)         回傳 true 時時間暫停（正在被拖著）
   */
  PL.bench = function (root, id, cfg, o) {
    const L = PL.ui.layout(root, { controls: "bottom", chrome: "quiet" }), cv = PL.canvas.create(L.canvasWrap, o.ratio || 0.59, o.width || 920, { minH: o.minH });
    const B = { id, cfg, L, cv, time: 0, loop: null, render: dt => render(dt) };
    PL.ui.caption(cv, o.caption || "");
    if (o.section) PL.ui.section(L.controls, o.section);
    const slide = (p, key) => p && PL.ui.slider(L.controls, {
      label: p[0], min: p[1], max: p[2], value: p[3], unit: p[4], step: p[5] == null ? (p[2] - p[1]) / 100 : p[5],
      digits: o.digits ? o.digits(p) : p[6] == null ? 2 : p[6],
      onInput: () => { if (o.input) o.input(B, key); render(); }          // onInput 會帶滑桿的值進來，render 的參數是 dt，要包一層
    });
    B.a = slide(cfg.a, "a"); B.b = slide(cfg.b, "b"); B.c = slide(cfg.c, "c");
    PL.ui.note(L.controls, PL.templateGuide(id, cfg));
    // 一次性的動作（發射、煞車、加熱…）跑完就停，拖回起點重來。播放／暫停由引擎的傳輸列提供
    const once = B.once = PL.motion.onceDriver(cv, { get: () => B.time, set: v => { B.time = v; }, render: () => render() });
    if (o.buttons) o.buttons(B);
    else PL.ui.button(PL.ui.buttonRow(L.controls), "リセット", () => { ["a", "b", "c"].forEach(k => B[k] && B[k].set(cfg[k][3])); once.reset(); render(); });
    const displayLabel = id==="mutual-induction" ? "誘導起電力の大きさ |ε|" : undefined;
    const main = PL.ui.readout(L.readouts, { label: cfg.output, displayLabel, unit: cfg.unit }), more = second(L.readouts, id, cfg.own);
    const count = o.records && PL.ui.readout(L.readouts, { label: "測定の記録", unit: "件" });
    const says = cfg.status && PL.ui.readout(L.readouts, { label: "モデルの読み取り" });
    const chart = PL.ui.chart(PL.ui.charts(root), { title: (displayLabel || cfg.output) + "関係のグラフ", cap: "光る点がいまの設定です。" });
    let drawn = "";
    function render(dt, force) {
      dt = dt > 0 ? dt : 0;
      if (dt && o.tick) o.tick(B, dt);
      const a = o.live ? o.live(B) : B.a.get(), b = B.b.get(), c = B.c ? B.c.get() : undefined, v = cfg.calc(a, b, c);
      once.before();
      const previousGeometry = cv.state;
      o.scene(B, { a, b, c, v, dt, t: B.time, running: !!(B.loop && B.loop.running), clock: B.loop ? B.loop.t : 0, kit: once.kit(B.time) });
      once.after();
      // Preserve only geometry written by this frame. A mode change can
      // remove a probe or swap a lens and must not leave a stale surface.
      cv.state = { ...(cv.state !== previousGeometry ? cv.state : null), a, b, v, t: B.time };
      main.set(v, o.places ? o.places(Math.abs(v)) : Math.abs(v) >= 100 ? 1 : 3); more(a, b, v, c);
      if (count) count.set(o.records(B), 0);
      if (says) says.set(cfg.status(a, b, v));
      // 關係圖只跟滑桿有關，動畫在跑的時候每一格都一樣：沒變就不重畫（舊手機每格省下幾毫秒）
      const now = [a, b, c, chart.W, chart.H, chart.ctx && chart.ctx._muted === true, chart.ctx && chart.ctx._hidden === true].join("|");
      if (now === drawn && !force && !o.extra) return;
      drawn = now;
      chart.setCap(PL.ui.relationChart(chart, {
        a: cfg.a, b: cfg.b, av: a, bv: b, calc: (x, y) => cfg.calc(x, y, c),
        output: displayLabel || cfg.output, unit: cfg.unit, sweep: cfg.sweep, extra: o.extra && (g => o.extra(B, g))
      }));
    }
    if (o.setup) o.setup(B);
    B.loop = PL.loop(dt => { if (dt && !(o.hold && o.hold(B))) B.time = once.advance(B.time, dt); render(dt); });
    once.attach(B.loop);
    cv.onResize(() => render()); chart.onResize(() => render(0, true)); render(); B.loop.start();
    return {
      stop() { B.loop.stop(); cv.destroy(); chart.destroy(); },
      rerender: () => render(0, true),
      resetScene: o.sceneTime && (() => {
        once.reset();
        B.time = o.sceneTime(B);
        B.loop.seek(B.time);
        if (o.replayScene) once.finish();
      })
    };
  };

  // Scene packs share a clock and a coordinate system, but every mounted
  // experiment owns its followers, slider inverses and transient drag state.
  PL.bench.instrument = function (root, id, config, options) {
    const { draw, attach, handles, ...layout } = options;
    const st = { dt: 0, running: false, fresh: true };
    const cfg = { ...config, id };
    const designHeight = Math.round(800 * (layout.ratio || 0.59));
    return PL.bench(root, id, cfg, {
      section: "操作の条件",
      ...layout,
      hold: () => st.hold,
      setup(B) {
        Object.assign(st, {
          cv: B.cv, sa: B.a, sb: B.b,
          redraw: () => B.render(),
          rewind: () => { B.time = 0; B.render(); }
        });
        if (attach) attach(st, B);
        st.gr = (handles || []).map(q => {
          const name = q.slice(1), slider = B[q[0]];
          const grip = PL.ui.handle(B.cv, slider ? {
            slider, label: name + "（" + B.cfg[q[0]][0] + "）",
            toValue: (x, y) => grip.f(x, y)
          } : {
            label: name, onDrag: (x, y) => { grip.f(x, y); B.render(); }
          });
          return grip;
        });
      },
      scene(B, frame) {
        const { a, b, t, v, dt, running, clock, kit } = frame;
        const { cv } = B, { ctx, W, H } = cv;
        st.dt = dt;
        st.running = running;
        st.fresh = !running && clock === 0;
        st.c3 = frame.c;
        cv.clear();
        PL.draw.bg(cv);
        const s = PL.clamp(Math.min(W / 800, H / designHeight), 0.5, 1.7);
        draw({ cv, ctx, W, H, cfg, a, b, t, v, s, c: PL.col("m-color", "#35e0cf"),
          dt, running, clock, st, ...kit });
      }
    });
  };
})();
