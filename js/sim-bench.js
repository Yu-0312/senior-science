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
    "motion-sensor": [["走到終點時的回音時間", "ms", d => 2 * d / 343 * 1000, 1]],
    "reaction-time": [["停車總距離（煞車 μ = 0.7）", "m", (v, t) => v * t + v * v / (2 * 0.7 * G), 1]],
    "terminal-velocity": [["此時的阻力 = 重力", "N", m => m * G, 2]],
    "apparent-weight": [["是平常體重的", "倍", (m, a) => (G + a) / G, 2]],
    "spring-series-parallel": [["並聯等效 k", "N/m", (p, q) => p + q, 1]],
    "rolling-motion": [["轉動分走的動能", "%", b => 100 * b / (1 + b), 1]],
    "lever-machine": [["負載升 10 cm，施力端要壓", "cm", (w, r) => 10 * r, 1]],
    "pulley-system": [["負載升 1 m 要作的功", "J", w => w / 0.82, 0]],
    "contact-pressure": [["相當於幾個大氣壓", "倍", (f, a, p) => p / 101.3, 2]],
    "truss-bridge": [["端部斜桿受力", "N", (p, l) => p / 2 / Math.sin(Math.atan(24 / l)), 0]],
    "center-of-mass": [["兩邊到質心的距離比 d₁ ÷ d₂", "", (p, q) => q / p, 2]],
    "force-time-profile": [["0.5 kg 小車碰撞前後的 |Δv|", "m/s", j => j / 0.5, 1]],
    "rocket-equation": [["燃料占起飛質量", "%", (v, r) => 100 * (1 - 1 / r), 1]],
    "multistage-rocket": [["達到繞地球所需速率的", "%", (v, r, d) => d / 7900 * 100, 0]],
    "water-rocket": [["推力 ÷ 重力", "倍", (f, m) => f / (m * G), 4]],
    "crumple-zone": [["平均減速度", "g", (m, t) => 14 / t / G, 1]],
    "skateboard-push": [["A 同學（60 kg）的速度", "m/s", t => 150 * t / 60, 2]],

    /* ---------- 能量 ---------- */
    "work-angle": [["不作功的分力 F sin θ", "N", (f, d) => f * PL.sind(d), 3]],
    "power-lab": [["換算成馬力", "hp", (w, t) => w / t / 746, 3]],
    "friction-thermal": [["剛好滑這麼遠的初速", "m/s", (m, d) => Math.sqrt(2 * m * G * d), 2]],
    "energy-forms": [["損耗的能量", "J", (e, n) => e * (1 - n / 100), 0]],
    "simple-machine-efficiency": [["摩擦生熱", "J", (w, l) => w * l / 100, 0]],
    "hydroelectric-power": [["水流提供的功率 ρgQh", "kW", (q, h) => G * q * h, 0]],
    // 最小葉片、最低風速只有 0.00377 kW，與記錄表同樣保留至 0.001 kW。
    "wind-turbine": [["風的總功率 ½ρAv³", "kW", (r, v) => 0.6 * PI * r * r * v * v * v / 1000, 3]],
    "solar-cell": [["4 小時日照的發電量", "度", (i, s, p) => p * 4 / 1000, 2]],

    /* ---------- 轉動、重力與振動 ---------- */
    "banked-curve": [["向心加速度 g tan θ", "m/s²", (r, d) => G * Math.tan(d * PI / 180), 2]],
    "rotation-dynamics": [["從靜止轉完第一圈要", "s", (t, i, al) => Math.sqrt(4 * PI / al), 2]],
    "cavendish-balance": [["兩球之間的引力", "nN", (m, d) => 6.674e-11 * m * 0.73 / (d * d) * 1e9, 2]],
    "damped-oscillation": [["阻尼比 β ÷ ω₀", "", (x, b) => b / 2.8, 2]],
    "coupled-oscillators": [["能量來回一趟要", "s", (k, m, f) => 1 / f, 1]],
    "physical-pendulum": [["繞支點的轉動慣量 I", "kg·m²", (i, d) => i + 2.6 * d * d, 3], ["等效單擺長 I/(md)", "m", (i, d) => (i + 2.6 * d * d) / (2.6 * d), 3]],
    "torsion-pendulum": [["扭轉 30° 的恢復力矩", "N·m", (i, k) => k * PI / 6, 3]],
    "resonance-phase-lag": [["振幅放大", "倍", (f, n) => { const r = f / n; return 1 / Math.hypot(1 - r * r, 0.35 * r); }, 2]],

    /* ---------- 流體與熱 ---------- */
    "hydrostatic-pressure": [["絕對壓力 P₀ + ρgh", "kPa", (h, d, p) => 101.3 + p, 1]],
    "density-lab": [["放進水裡受到的浮力", "N", (m, v) => Math.min(m, v) * G / 1000, 2]],
    "atmospheric-pressure": [["這個海拔的大氣壓", "kPa", h => 101.3 * Math.exp(-h / 8500), 1]],
    "surface-tension": [["撐起的水柱重量", "mN", (r, s) => 2 * PI * r * s * 0.94, 3]],
    "viscosity-reynolds": [["開始變亂流的流速", "m/s", (v, n) => 2.3 * n, 2]],
    "continuity-hydraulic": [["小活塞壓 10 cm，大活塞升", "cm", r => 10 / r, 2]],
    "u-tube-manometer": [["換算成血壓計單位", "mmHg", p => p / 133.3, 1]],
    "phase-change": [["融化後再燒到沸騰要", "s", (m, p) => m * 4186 * 100 / p, 0]],
    "heat-transfer": [["10 小時散失的熱能", "kWh", (t, r, q) => q / 100, 2]],
    "heat-conduction": [["1 小時可以熔掉的冰", "g", (t, l, p) => p * 3600 / 334, 0]],
    "thermal-expansion": [["兩端卡死時的熱應力", "MPa", (l, t) => 2.4 * t, 0]],
    "calorimetry-mixing": [["熱水放出的熱（冷水 100 g）", "kJ", (h, c, t) => 0.14 * 4.186 * (h - t), 2]],
    "metal-specific-heat": [["金屬放出的熱", "kJ", (h, c, t) => 0.35 * 0.45 * (h - t), 2]],

    /* ---------- 波動與聲音 ---------- */
    "reflection-boundary": [["反射端的最大位移", "cm", (x, free) => free < 0.5 ? 0 : 2 * x, 1]],
    "sound-intensity": [["聲級（1 m、振幅 1 為 60 dB）", "dB", (r, x) => 60 + 20 * Math.log10(x / r), 1]],
    "air-column-resonance": [["第一共鳴長度 λ/4", "cm", (l, f) => 34300 / f / 4, 1], ["再加長 λ/2 又共鳴", "cm", (l, f) => 34300 / f / 2, 1]],
    "string-wave-speed": [["1 m 長的弦，基頻", "Hz", (t, m, v) => v / 2, 1]],
    "string-harmonic-spectrum": [["弦上的波速", "m/s", (l, t) => Math.sqrt(t / 0.003), 1]],
    "sound-properties": [["在空氣中的波長", "m", f => 343 / f, 3]],
    "echo-ultrasound": [["這個聲速對應的氣溫", "°C", (t, v) => (v - 331) / 0.6, 0]],
    "noise-barrier": [["比 10 m 處少了", "dB", (r, l) => 20 * Math.log10(r / 10) + l, 1]],
    "seismic-waves": [["頻率比 f ÷ f₀", "", (f, t) => f * t, 2]],
    "seismic-triangulation": [["S 波速度", "km/s", (t, v) => v / 1.73, 2], ["P 波走到測站要", "s", (t, v, d) => d / v, 1]],

    /* ---------- 光學 ---------- */
    "critical-angle": [["反射光占的比例", "%", (n, d) => 100 * reflect(n, d), 1]],
    "refraction-slab": [["玻璃中的折射角", "°", (t, d) => Math.asin(sin(d) / 1.5) * 180 / PI, 1]],
    "optical-instruments": [["鏡筒長 fₒ + fₑ", "cm", (o, e) => (o + e) / 10, 1]],
    "malus-law": [["電場振幅剩下 cos θ", "%", d => 100 * PL.cosd(d), 1]],
    "thin-film": [["膜裡的折射角 θ₂", "°", (t, d) => Math.asin(sin(d) / 1.33) * 180 / PI, 1]],
    "fizeau-light-speed": [["光來回時，齒輪轉過", "個齒距", (n, f) => n * f * 2 * 8633 / 2.9979e8, 2]],
    "shadow-pinhole": [["1.7 m 高的人，像高", "cm", (o, i) => 170 * i / o, 1]],
    "rgb-color-mixing": [["混出來的色碼", "", (r, g, v, b) => "#" + hex(r) + hex(g) + hex(b == null ? 42 : b)]],
    "fiber-optics": [["總損耗", "dB", (l, r) => 0.2 * l + 30 * Math.exp(-r / 3), 2], ["其中彎曲造成的", "dB", (l, r) => 30 * Math.exp(-r / 3), 2]],
    "human-eye": [["像離視網膜（正值在後方）", "mm", (o, f, i) => (i - 2) * 10, 2], ["看清楚需要的焦距", "cm", o => 100 / (50 + 1 / o), 3]],
    "camera-exposure": [["曝光值 EV", "", (n, t) => Math.log2(n * n / t), 1]],
    "lens-combination": [["總屈光度", "D", (p, q) => 100 / p + 100 / q, 2]],
    "photometry-inverse-square": [["剛好 500 lx（閱讀照明）的距離", "m", (r, i) => Math.sqrt(i / 500), 2]],
    "prism-spectrometer": [["對稱光路的入射角", "°", (p, d) => (p + d) / 2, 1]],
    "fresnel-diffraction": [["中心亮度是入射光的", "倍", (r, z, n) => 4 * Math.pow(Math.sin(PI * n / 2), 2), 4]],

    /* ---------- 電 ---------- */
    "kirchhoff": [["另一支路 I₃（24 Ω）", "A", v => v / 24, 3], ["總電流 I₁ = I₂ + I₃", "A", (v, r) => v / r + v / 24, 3]],
    "meter-loading": [["伏特計讀到（真值 6 V）", "V", (r, m) => 12 * m / (r + 2 * m), 2]],
    "electrostatic-shield": [["殼外表面的感應電荷", "pC/m²", e => 8.854 * e, 0]],
    "electrostatic-induction": [["感應電量占棒子的", "%", (q, r) => 600 / (r + 6), 1]],
    "electric-heating": [["電流 I = V/R", "A", (v, r) => v / r, 2]],
    "household-circuit": [["總電流 I = P/V", "A", p => p / 110, 1]],
    "voltage-divider": [["上方電阻分到", "V", (v, r) => v * (1 - r), 2]],
    "rc-timer": [["時間 t", "s", t => t, 1], ["充電電流剩下", "%", (t, tau) => 100 * Math.exp(-t / tau), 1]],
    "electrolysis": [["流過的電子數", "×10²¹ 個", (i, t) => i * t / 160.2, 2]],
    "bode-low-pass": [["輸出電壓剩下", "%", (f, c) => 100 / Math.hypot(1, f / c), 1], ["相位落後", "°", (f, c) => Math.atan(f / c) * 180 / PI, 1]],
    "rl-transient": [["最後的電流 V/R（12 V）", "A", (l, r) => 12 / r, 2], ["線圈最後存的能量 ½LI²", "J", (l, r) => 0.5 * l * 144 / (r * r), 3]],
    "rlc-resonance": [["共振時的感抗 = 容抗", "Ω", (l, c) => Math.sqrt(l * 1000 / c), 1]],
    "semiconductor-led": [["超過導通門檻的電壓", "V", (v, e) => v - e, 2]],
    "oscilloscope": [["峰對峰值 Vpp", "V", (f, v) => 2 * v, 2], ["有效值 V₀/√2", "V", (f, v) => v / Math.SQRT2, 2]],

    /* ---------- 磁 ---------- */
    "ampere-force": [["占最大值的比例", "%", (i, d) => 100 * PL.sind(d), 1]],
    "motional-emf": [["迴路電流（R = 2 Ω）", "A", (v, b, e) => e / 2, 2], ["推桿子要的力 F = BIL", "N", (v, b, e) => b * e / 2, 2]],
    "coil-torque": [["穿過線圈的磁通量", "mWb", (i, d) => 2 * PL.cosd(d), 2]],
    "current-balance": [["天平多出的讀數 F/g", "g", (i, b, f) => f / G * 1000, 1]],
    "hall-effect": [["載子漂移速率", "m/s", i => i / 2, 2]],
    "eddy-current": [["煞車消耗的功率 Fv", "W", (v, s, f) => f * v, 2]],
    "compass-field": [["合磁場大小", "μT", (b, d) => Math.hypot(36 + b * cos(d), b * sin(d)), 1]],
    "electromagnet": [["沒有鐵芯時的磁場", "mT", (n, i) => MU0 * n * i / 0.1 * 1000, 2]],
    "tangent-galvanometer": [["線圈中心的磁場", "μT", (i, r) => MU0 * 40 * i / (2 * r) * 1e6, 1]],
    "biot-savart-axis": [["是線圈中心磁場的", "%", (z, r) => 100 * Math.pow(r * r / (r * r + z * z), 1.5), 1]],
    "cyclotron-frequency": [["10 MeV 時的軌道半徑", "cm", (b, m) => 45.7 * Math.sqrt(m) / b, 1]],
    "mutual-induction": [["副線圈接 10 Ω 的電流", "mA", (r, m, e) => e * 100, 1]],
    "em-polarization": [["通過的強度 cos² θ", "%", d => 100 * PL.cosd(d) ** 2, 2]],
    "antenna-resonance": [["波長 λ = c/f", "m", f => 299.8 / f, 3], ["最佳長度 λ/4", "m", f => 299.8 / f / 4, 3]],

    /* ---------- 近代物理 ---------- */
    "blackbody": [["光度（太陽的）", "倍", (t, r) => r * r * Math.pow(t / 5772, 4), 2]],
    "spectroscopy": [["光的頻率 ΔE/h", "×10¹⁴ Hz", e => 2.418 * e, 2]],
    "radiation-shielding": [["半值層 ln 2 / μ", "cm", (x, m) => Math.LN2 / m, 2]]
  };

  /* own：實驗自己算的（要用到場景裡的模型），接在共用的後面 */
  function second(parent, id, own) {
    const defs = (PL.second[id] || []).concat(own || []), outs = defs.map(d => PL.ui.readout(parent, { label: d[0], unit: d[1], second: true, displayLabel: id==="mutual-induction" ? "接 10 Ω 電流大小" : undefined }));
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
    else PL.ui.button(PL.ui.buttonRow(L.controls), "重設", () => { ["a", "b", "c"].forEach(k => B[k] && B[k].set(cfg[k][3])); once.reset(); render(); });
    const displayLabel = id==="mutual-induction" ? "感應電壓大小 |ε|" : undefined;
    const main = PL.ui.readout(L.readouts, { label: cfg.output, displayLabel, unit: cfg.unit }), more = second(L.readouts, id, cfg.own);
    const count = o.records && PL.ui.readout(L.readouts, { label: "量測紀錄", unit: "筆" });
    const says = cfg.status && PL.ui.readout(L.readouts, { label: "模型判讀" });
    const chart = PL.ui.chart(PL.ui.charts(root), { title: (displayLabel || cfg.output) + "關係圖", cap: "亮點是目前的設定。" });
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
      section: "操作條件",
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
