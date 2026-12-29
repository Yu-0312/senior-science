/* 電路、磁場與近代物理 */
(function () {
  "use strict";
  const PL = window.PhysicsLab, D = PL.draw, TAU = PL.TAU;
  const rad = degree => degree * Math.PI / 180;

  function lab(kind, a, b, output, unit, calc, status, chart) {
    return { kind, a, b, output, unit, calc, status, chart };
  }
  /*
   * 驗電器：棒子讓金箔帶上感應電 q′ ≈ q·a/(r + a)（a = 6 cm，球和桿的大小）。
   * 張開到「庫侖斥力和重力平衡」為止：tan x · sin² x = K q′²，x 是半張角，沒有封閉解，用二分法解。
   */
  const leaves = (q, r) => {
    const s = 0.00677 * Math.pow(6 * q / (r + 6), 2); let lo = 0, hi = 1.5;
    for (let i = 0; i < 40; i++) { const x = (lo + hi) / 2; Math.tan(x) * Math.sin(x) * Math.sin(x) < s ? lo = x : hi = x; }
    return Math.min(85, (lo + hi) * 180 / Math.PI);
  };
  /* 直流馬達：k = 0.05 V·s/rad（也是 N·m/A）、線圈電阻 1 Ω。負載決定電流，轉起來的反電動勢吃掉其餘的電壓 */
  const motor = (v, load) => { const i = Math.min(load / 0.05, v); return { i, w: (v - i) / 0.05 }; };
  const EM = 1.759, beam = (v, b) => 100 * Math.sqrt(2 * v / (EM * 1e11)) / (b * 1e-3);      // 電子束半徑（cm）
  // 以整圈直徑定位圓心，再按 1 mm 刻度讀半徑。主讀值和軌跡仍用未取整的模型半徑。
  const beamLimit = 7.8, rulerRadius = r => Math.round(r * 10) / 10;
  const beamEstimate = (v, b, r = beam(v, b)) => r > beamLimit ? null :
    2 * v / (b * 1e-3 * (rulerRadius(r) / 100)) ** 2 / 1e11;

  const east = (d, n) => (Math.abs(d) < 0.5 * 10 ** -n ? "真北" : (d < 0 ? "西へ " : "東へ ") + PL.fmt(Math.abs(d), n) + "°");      // 方位用東西說，不用負角度

  const LABS = {
    "electrostatic-induction": lab("induction", ["帯電した棒の電気量", 0.1, 10, 3.8, "μC", 0.1, 1], ["距離", 1, 30, 8, "cm", 0.1, 1], "平衡時の箔の開き角", "°", leaves, (charge, distance, angle) => "誘導で箔に同じ符号の電荷がたまってしりぞけ合い、開く角 " + PL.fmt(angle, 1) + "°", leaves),
    "electric-heating": lab("heating", ["電圧 V", 3, 240, 110, "V", 1, 0], ["抵抗 R", 1, 200, 44, "Ω", 1, 0], "発熱の電力", "W", (voltage, resistance) => voltage * voltage / resistance, (voltage, resistance, power) => "P = V²/R = " + PL.fmt(power, 1) + " W", (x, resistance) => x * x / resistance),
    "household-circuit": lab("house", ["全体の電力", 100, 9000, 3600, "W", 10, 0], ["ブレーカーの定格電流", 5, 40, 20, "A", 1, 0], "負荷率", "%", (power, breaker) => power / (110 * breaker) * 100, (power, breaker, load) => load > 100 ? "定格電流をこえている。保護装置が回路を切るはず" : "負荷は定格の範囲内：" + PL.fmt(load, 0) + "%", (x, breaker) => x / (110 * breaker) * 100),
    "rlc-resonance": lab("rlc", ["インダクタンス L", 1, 200, 35, "mH", 1, 0], ["電気容量 C", 0.1, 200, 12, "μF", 0.1, 1], "共振周波数", "Hz", (inductance, capacitance) => 1 / (TAU * Math.sqrt(inductance * 1e-3 * capacitance * 1e-6)), (inductance, capacitance, frequency) => "誘導リアクタンスと容量リアクタンスが等しいとき共振する：" + PL.fmt(frequency, 1) + " Hz", (x, capacitance) => 1 / (TAU * Math.sqrt(x * 1e-3 * capacitance * 1e-6))),
    "compass-field": lab("compass", ["外からの磁場", 0, 120, 48, "μT", 1, 0], ["外からの磁場の向き", -90, 90, 28, "°", 1, 0], "磁針の振れの角", "°", (field, angle) => Math.atan2(field * Math.sin(rad(angle)), 36 + field * Math.cos(rad(angle))) * 180 / Math.PI, (field, angle, deflect) => "地磁気と外からの磁場が重なり、磁針は" + east(deflect, 1), (x, angle) => Math.atan2(x * Math.sin(rad(angle)), 36 + x * Math.cos(rad(angle))) * 180 / Math.PI),
    "electromagnet": lab("electromagnet", ["コイルの巻き数 N", 10, 800, 240, "回巻き", 1, 0], ["電流 I", 0.1, 5, 1.7, "A", 0.1, 1], "鉄しんの端の磁場", "mT", (turns, current) => turns * current * 0.08 * Math.PI, (turns, current, field) => "鉄しんで磁場は約 20 倍：" + PL.fmt(field, 0) + " mT", (x, current) => x * current * 0.08 * Math.PI),
    "dc-motor": lab("motor", ["電源電圧 V", 1, 12, 6, "V", 0.1, 1], ["負荷の力のモーメント", 0, 0.4, 0.1, "N·m", 0.01, 2], "回転の速さ", "rpm", (v, load) => motor(v, load).w * 30 / Math.PI, (v, load, speed) => speed > 0 ? "負荷が重いほど、電流は大きく、回転はおそい" : "負荷が重すぎて回らない：逆起電力がなく、電流が最大になってコイルが焼ける", (x, load) => motor(x, load).w * 30 / Math.PI),
    "cathode-ray-em": lab("cathode", ["加速電圧 V", 20, 450, 180, "V", 1, 0], ["磁場 B", 0.2, 5, 1.4, "mT", 0.1, 1], "電子線の半径 r", "cm", beam,
      (voltage, field, r) => r > beamLimit ? "電子が管壁に衝突。B を強めるか V を下げて円軌道にしよう" :
        "目盛りで読んだ半径 " + rulerRadius(r).toFixed(1) + " cm、e/m は推定値", beam),
    "spectroscopy": lab("spectrum", ["エネルギー準位の差 ΔE", 1.2, 5.4, 2.4, "eV", 0.01, 2], ["輝線の強さ", 0.1, 1, 0.68, "", 0.01, 2], "出る光の波長", "nm", (energy) => 1240 / energy, (energy, intensity, wavelength) => "準位のあいだを移って出る " + PL.fmt(wavelength, 0) + " nm の輝線", (x) => 1240 / x),
    "solar-cell": lab("solar", ["放射照度", 100, 1200, 780, "W/m²", 10, 0], ["パネルの面積", 0.05, 20, 1.8, "m²", 0.05, 2], "電力の出力", "W", (irradiance, area) => irradiance * area * 0.21, (irradiance, area, power) => "発電の効率は 21% とする。出力 " + PL.fmt(power, 1) + " W", (x, area) => x * area * 0.21)
  };

  const label = (ctx, x, y, title, value, color) => PL.apparatus.readoutPill(ctx, x, y, title, value, color, 156);

  /* ---------- 場景共用小工具 ---------- */
  const AP = PL.apparatus;
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const fr = (v, r) => clamp((v - r[1]) / Math.max(1e-9, r[2] - r[1]), 0, 1);
  const isL = () => PL.theme.isLight();
  const noteC = (ctx, col, x, y, w, h) => PL.theme.note(ctx, col, x, y, w, h);
  const TX = (ctx, str, x, y, size, align, color, w) => D.text(ctx, str, x, y, { color: color || PL.col("text"), size: size || 11, align: align || "left", weight: w === 0 ? "400" : "700" });
  const SC = {};
  const minH = { "electrostatic-induction": 265, spectroscopy: 328, "electric-heating": 324, "dc-motor": 334, "cathode-ray-em": 328, "solar-cell": 322 };

  /* 靜電感應：毛皮摩擦過的塑膠棒靠近驗電器（不接觸），金屬球感應出正電、金箔帶負電互相排斥而張開 */
  SC["electrostatic-induction"] = k => {
    const { ctx, W, H, a: q, b: d, t, s, c, v: ang, st } = k;
    const benchY = H * 0.86;
    AP.labRoom(ctx, W, H, benchY, {});
    const ex = W * .298, sc2 = 1.88 * s, sp = ang / 2 * Math.PI / 180, pT = ang / 85;
    /*
     * 兩個時間尺度：自由電子先被帶電棒推到金箔（很快、不會過衝），
     * 金箔帶了同號電才互相排斥、張開——金箔很輕，會晃幾下才停在平衡角。
     * t = 0 時棒子剛靠近、電荷還沒重新分布，按播放才看到這個過程；
     * 暫停時追隨器直接跳到平衡（時間不走就不該有過渡）。
     */
    if (!st.eF) { st.eF = PL.motion.follower(0, { omega: 11, zeta: 1 }); st.leafF = PL.motion.follower(0, { omega: 5, zeta: 0.2 }); }
    let pe, spr;
    if (st.running) st.equilibrium = false;
    if (st.fresh && !st.equilibrium) { st.eF.value = 0; st.eF.vel = 0; st.eF.target = pT; st.leafF.value = 0; st.leafF.vel = 0; pe = 0; spr = 0; }
    else {
      pe = clamp(st.eF.update(pT, st.dt, st.running), 0, 1);
      spr = st.leafF.update(sp * clamp(pe / Math.max(1e-6, pT), 0, 1), st.dt, st.running);
    }
    const es = AP.electroscope(ctx, ex, benchY, sc2, spr), br = 9 * sc2;
    const ppc = 7 * s, tipX = es.ball.x + br + 6 * s + d * ppc, tipY = es.ball.y, ra = -.39, rl = Math.min(230 * s, (W - tipX - 21 * s) / Math.cos(ra));
    ctx.save(); ctx.translate(tipX, tipY); ctx.rotate(ra);
    const g = ctx.createLinearGradient(0, -7 * s, 0, 7 * s); g.addColorStop(0, "rgb(120,126,140)"); g.addColorStop(0.4, "rgb(70,76,90)"); g.addColorStop(1, "rgb(36,40,48)");
    ctx.fillStyle = g; AP.rrPath(ctx, 0, -7 * s, rl, 14 * s, 7 * s); ctx.fill();
    const nq = clamp(Math.round(q * 1.2), 1, 12);
    for (let i = 0; i < nq; i++) {
      const x = 10 * s + i * (rl * .71 - 14 * s) / Math.max(1, nq - 1);
      D.line(ctx, x - 3.5 * s, 0, x + 3.5 * s, 0, "#fff", 1.8);
    }
    ctx.restore();
    AP.hand(ctx, tipX + Math.cos(ra) * rl * 0.86, tipY + Math.sin(ra) * rl * 0.86, -1, 0.9 * s, { ang: ra, sleeve: "#3f7fcf" });
    if (st.grips) st.grips[0].place(tipX + 4 * s, tipY);
    st.geo = { x0: es.ball.x + br + 6 * s, ppc, s };
    // 電子離開後，金屬球上留下的正電（數量跟著已移走的電子一起長出來）
    const nb = clamp(Math.round(ang / 9 * clamp(pe / Math.max(1e-6, pT), 0, 1)), 0, 9);
    k.cv.state = { pe, spr, nb, nq };
    if (nb > 0) {
      const count = Math.min(3, nb);
      for (let i = 0; i < count; i++) {
        const a = count === 1 ? 0 : -1.13 + 2.26 * i / (count - 1);
        const x = es.ball.x + Math.cos(a) * br * .85, y = es.ball.y + Math.sin(a) * br;
        D.disc(ctx, x, y, 5.3 * s, { fill: "#c83834" });
        D.line(ctx, x - 3.4 * s, y, x + 3.4 * s, y, "#fff", 1.3);
        D.line(ctx, x, y - 3.4 * s, x, y + 3.4 * s, "#fff", 1.3);
      }
    }
    /*
     * 自由電子：沿「金屬球 → 金屬桿 → 兩片金箔」這條導體路徑分布。
     * 參數 u = 0 在球上、u = 1 在箔尖；未感應時均勻散布，
     * 感應比例 pe 越大，每顆電子越往箔尖擠（被帶負電的棒子推開）。
     * 小幅的隨機抖動是電子在金屬裡的熱運動，時間不走就不動。
     */
    const L2 = 28 * sc2, rodTop = es.ball.y + br * 0.7, NE = 16;
    for (let i = 0; i < NE; i++) {
      const u0 = (i + 0.5) / NE, u = u0 + (1 - u0) * pe * 0.9, sg = i % 2 ? 1 : -1;
      let x, y;
      if (u < 0.22) { const a = i * 2.4; x = es.ball.x + Math.cos(a) * br * 0.55; y = es.ball.y + Math.sin(a) * br * 0.55; }
      else if (u < 0.55) { x = es.ball.x; y = rodTop + (es.pivot.y - rodTop) * (u - 0.22) / 0.33; }
      else { const dd = (u - 0.55) / 0.45 * L2 * 0.92, a = Math.max(0.03, spr); x = es.pivot.x + dd * Math.sin(sg * a); y = es.pivot.y + dd * Math.cos(a); }
      x += Math.sin(t * 7 + i * 1.7) * 1.4 * s; y += Math.cos(t * 5.3 + i * 2.3) * 1.4 * s;
      ctx.fillStyle = "#3b8cff"; ctx.beginPath(); ctx.arc(x, y, 3 * s, 0, PL.TAU); ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,0.9)"; ctx.lineWidth = 1; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x - 1.6 * s, y); ctx.lineTo(x + 1.6 * s, y); ctx.stroke();
    }
    // 角尺在金箔外緣，標記平衡角位置。初始位置及阻尼晃動另以實體金箔呈現。
    const pivot = es.pivot, radius = L2 * 1.2;
    const tick = (angle, r) => [pivot.x + r * Math.sin(angle), pivot.y + r * Math.cos(angle)];
    for (let i = -4; i <= 4; i++) D.line(ctx, ...tick(i * .17453, radius - 3), ...tick(i * .17453, radius + 2), PL.col("text-dim"), 1);
    if (st.equilibrium) {
      // 量角弧與金箔共用半張角，在放大的投影畫面上也能辨別兩葉的夾角。
      ctx.save(); ctx.strokeStyle = PL.col("warn"); ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.arc(pivot.x, pivot.y, radius, Math.PI / 2 - sp, Math.PI / 2 + sp); ctx.stroke(); ctx.restore();
    } else {
      for (const side of [-1, 1]) D.line(ctx, pivot.x, pivot.y, ...tick(side * sp, radius), PL.col("warn"), 1.5, [3, 4]);
    }
    const x=W*.553, yy=Math.max(H*.542,tipY+38);
    TX(ctx, "電荷の再分布", x, yy, 11);
    TX(ctx, "検電器の正味電荷 Q = 0", x, yy + 20, 12.5, "left", PL.col("ok"));
    TX(ctx, W >= 500 && !st.equilibrium ? "破線はつり合いの位置" : "つり合いの角度 " + PL.fmt(ang, 1) + "°", x, yy + 42, 11, "left", PL.col("warn"));
    const yd = es.ball.y - Math.max(24,32*s);
    D.arrow(ctx, es.ball.x + br, yd, tipX, yd, { color: PL.col("text-dim"), width: 1.3, head: 5 }); D.arrow(ctx, tipX, yd, es.ball.x + br, yd, { color: PL.col("text-dim"), width: 1.3, head: 5 });
    TX(ctx, "距離 " + PL.fmt(d, 1) + " cm", (es.ball.x + tipX) / 2, yd - 8 * s, 10.5, "center");
    ctx.fillStyle = "rgb(160,120,80)"; AP.rrPath(ctx, W * 0.66, benchY - 10 * s, 90 * s, 12 * s, 6 * s); ctx.fill();
    ctx.strokeStyle = "rgba(90,60,30,0.5)"; ctx.lineWidth = 1; for (let i = 0; i < 14; i++) { const x = W * 0.66 + 6 * s + i * 6 * s; ctx.beginPath(); ctx.moveTo(x, benchY - 9 * s); ctx.lineTo(x + 3 * s, benchY - 2 * s); ctx.stroke(); }
    TX(ctx, "毛皮", W * 0.66 + 45 * s, benchY + 16 * s, 10, "center", PL.col("text-dim"), 0);
    TX(ctx, "プラスチックの棒は負に帯電 " + PL.fmt(q, 1) + " μC（毛皮でこすった）", W - 18 * s, 44 * s, 11, "right");
    if (!st.equilibrium) TX(ctx, "現在の開き角 " + PL.fmt(Math.max(0, spr) * 360 / Math.PI, 1) + "°", ex, H - 14 * s, 11, "center");
    label(ctx, 20, 18, "平衡時の開き角", PL.fmt(ang, 1) + "°", c);
  };

  /* 電熱：電源加在電熱絲上，功率 P = V²/R 轉成熱，把水加熱 */
  SC["electric-heating"] = k => {
    const { ctx, W, H, a: V, b: R, t, s, c, v: P, cfg, st } = k;
    const benchY = H * 0.84;
    AP.labRoom(ctx, W, H, benchY, {});
    const sw = Math.max(109,138*s), sh = Math.max(52,72*s), sx = 13*s, sy = benchY - sh - 4*s;
    const ps = AP.powerSupply(ctx, sx, sy, sw, sh, PL.fmt(V, 0) + " V", { label: "電源装置", knob: fr(V, cfg.a) });
    const bx = W * .453, bw = 174 * s, bh = 186 * s, lp = Math.log10(Math.max(P, 0.01)), heat = clamp(lp / Math.log10(3000), 0, 1);
    const wy = benchY - bh * 0.72, coilX = bx - 44 * s, coilW = 86 * s, turns = 4 + Math.round(8 * fr(R, cfg.b)), cy2 = benchY - 63 * s;
    AP.cable(ctx, [ps.red, { x:ps.red.x, y:benchY }, { x:sx-3, y:benchY }, { x:sx-3, y:sy-28*s }, { x:coilX, y:benchY-245*s }, { x:coilX, y:cy2 }], "rgb(186,54,48)", 2.7*s, 4);
    AP.cable(ctx, [ps.black, { x:sx+sw+2, y:ps.black.y }, { x:sx+sw+2, y:sy-17*s }, { x:coilX+coilW, y:benchY-245*s }, { x:coilX+coilW, y:cy2 }], "rgb(40,44,52)", 2.7*s, 4);
    const kn = psKnob(sx, sy, sw, sh); put(st, 0, kn.x, kn.y); put(st, 1, coilX + coilW / 2, cy2);
    const elapsed = k.once(10), energy = elapsed * P, T0 = Math.min(100, 20 + energy / 60), boil = T0 >= 100;
    k.cv.state = { T0, elapsed };
    const glow = P < 1 ? "#80543d" : AP.kColor(660 + 940 * heat);
    ctx.save(); if (heat > 0.3) { ctx.shadowColor = glow; ctx.shadowBlur = 12 * heat; }
    ctx.strokeStyle = glow; ctx.lineWidth = 3 * s; ctx.beginPath();
    for (let i = 0; i <= turns * 16; i++) { const u = i / (turns * 16), x = coilX + coilW * u, y = cy2 + Math.sin(u * turns * PL.TAU) * 12 * s; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
    ctx.stroke(); ctx.restore();
    AP.beaker(ctx, bx, benchY, bw, bh, 0.72, boil ? "#e8a07a" : "#6fb7e0");
    if (boil) AP.bubbles(ctx, bx - bw / 2 + 6 * s, wy + 4 * s, bw - 12 * s, cy2 - wy, t, Math.round(2 + 16 * heat), { speed: 20 + 60 * heat, seed: 9 });
    if (T0 > 35) AP.heatWaves(ctx, bx - bw / 2, wy - 6 * s, bw, 60 * s, t, boil ? 1 : heat * 0.6);
    AP.thermometer(ctx, bx + bw * 0.34, benchY - bh - 50 * s, benchY - 16 * s, 9 * s, T0 / 100);
    TX(ctx, PL.fmt(T0, 0) + "°C", bx + bw * .34, benchY - 269*s, 11, "center");
    TX(ctx, "電熱線 R = " + PL.fmt(R, 0) + " Ω", coilX + coilW / 2, H * .93, 10.5, "center");
    const x0 = W * .599, cw = W - x0 - 12 * s, y0 = H * .156, ch = H * .333;
    AP.infoCard(ctx, x0, y0, cw, ch);
    D.text(ctx, W < 588 ? "電力（対数目盛）" : "身近な電気器具の消費電力（対数目盛り）", x0+cw/2, y0+19, {color:PL.col("text"), size:10.5, weight:"700", align:"center", maxWidth:cw-10});
    const references = [[5,"スマホ"],[60,"ノートPC"],[1200,"ドライヤー"]];
    if (cw < 239) {
      // Narrow screen: vertical log axis, with one appliance per level.
      const x = x0 + 18, Y = w => y0 + ch - 14 - (ch-49)*clamp(Math.log10(w/5)/Math.log10(400),0,1);
      D.line(ctx,x,Y(5),x,Y(2000),PL.theme.pale(.46),2);
      for (const [p,name] of references) {
        const y = Y(p);
        D.line(ctx,x-3,y,x+5,y,PL.col("text-dim"),1.2);
        D.text(ctx,name,x + 8,y+4,{color:PL.col("text"),size:10,weight:"700",maxWidth:cw-81});
        D.text(ctx,p+" W",x0+cw-6,y+4,{color:PL.col("text-dim"),size:10,align:"right",maxWidth:45});
      }
      const y = Y(P);
      D.arrow(ctx,x-17,y,x-3,y,{color:PL.col("danger"),width:2.5,head:7});
      if (P<5 || P>2000) TX(ctx,P<5?"↓":"↑",x-9,y+(P<5?12:-6),10,"center",PL.col("danger"));
    } else {
      const X = w => x0 + 21 + (cw - 42)*clamp(Math.log10(w/5)/Math.log10(400),0,1);
      const by2 = y0 + ch * .48;
      D.line(ctx,X(5),by2,X(2000),by2,PL.theme.pale(.4),3);
      for (const [p,name] of references) {
        const x = X(p);
        D.line(ctx,x,by2-5,x,by2+5,PL.col("text-dim"),1.2);
        TX(ctx,name,x,by2+18,10,"center");
        TX(ctx,p+" W",x,by2+33,9.5,"center",PL.col("text-dim"),0);
      }
      const xm = X(P);
      D.arrow(ctx,xm,by2-15,xm,by2,{color:PL.col("danger"),width:2.5,head:7});
    }
    // 以同一發熱體比較功率與電能，簡化熱容量 60 J/K，沸騰後不再推算升溫。
    const gy = H * .594, row = H * .091;
    TX(ctx, "P = " + PL.fmt(P, 2) + " W", x0, gy, 11, "left", PL.col("warn"));
    TX(ctx, "t = " + PL.fmt(elapsed, 1) + " s", x0, gy + row, 11);
    TX(ctx, "Q = Pt = " + PL.fmt(energy, 1) + " J", x0, gy + 2 * row, 11, "left", PL.col("accent-2"));
    const span = W * .323, top = benchY - 245 * s;
    D.line(ctx, span, top, bx + bw * .44, top, "#9a9eaa", 5 * s);
    D.line(ctx, span, top, span, benchY, "#9a9eaa", 5 * s);
    AP.steel(ctx, span - 13 * s, benchY - 4 * s, 26 * s, 4 * s, -3);
    for (const u of [coilX, coilX + coilW]) {
      D.line(ctx, u, top, u, cy2, "#8397a3", 3.5 * s);
      AP.brassDisc(ctx, u, top, 4);
    }
    // Area under the constant-power line is the energy delivered so far.
    // Keep the axis fixed when varying V. The 10 s frame is a reference,
    // not energy already delivered at the instant of switching on.
    const gx = W*.046, gw = W*.267, gh = H*.194;
    const gy1 = Math.min(H*.411,top-8), gy0=gy1-gh;
    const powerRatio = (V/240)**2, level=gy1-gh*powerRatio;
    const capText = "I = " + PL.fmt(V/R, 2)+" A";
    AP.infoCard(ctx,gx-7,gy0-24,gw+14,gh+48);
    D.text(ctx,capText,gx+gw/2,gy0-7,{align:"center",color:PL.col("text"),size:11,weight:"700",maxWidth:gw});
    const height = gy1-level;
    D.rect(ctx,gx,level,gw,height,{fill:isL()?"rgba(225,144,36,.21)":"rgba(255,193,99,.22)"});
    if (elapsed>0) D.rect(ctx,gx,level,gw*elapsed/10,height,{fill:isL()?"rgba(216,107,22,.55)":"rgba(255,190,96,.62)"});
    D.line(ctx,gx,gy1,gx+gw,gy1,PL.col("text-dim"),1.35);
    D.line(ctx,gx,gy0,gx,gy1,PL.col("text-dim"),1.35);
    D.line(ctx,gx,level,gx+gw,level,PL.col("warn"),2.3,[4,3]);
    D.disc(ctx,gx+gw*elapsed/10,level,3.25,{fill:PL.col("warn")});
    TX(ctx,"P",gx,gy1+16,10,"left",PL.col("text-dim"));
    TX(ctx,"10 s",gx+gw,gy1+16,10,"right",PL.col("text-dim"));
    TX(ctx, "P = V² / R", W - 18 * s, 44 * s, 13, "right");
    label(ctx, 20, 18, "発熱の電力", PL.fmt(P, P < 10 ? 2 : 1) + " W", c);
  };

  /* 家庭用電：電器一個個打開，總電流 I = P/110 V；超過斷路器額定電流就跳脫斷電 */
  const APPL = [["照明", 60], ["テレビ", 150], ["炊飯器", 800], ["電子レンジ", 1100], ["ドライヤー", 1200], ["電気ストーブ", 1500], ["エアコン", 2000], ["給湯器", 2190]];
  SC["household-circuit"] = k => {
    const { ctx, W, H, a: P, b: Ir, t, s, c, v: load, st } = k;
    const L = isL(), fy = H * 0.86;
    AP.labRoom(ctx, W, H, fy, { bench: "none" }); AP.woodFloor(ctx, W, H, fy);
    const I = P / 110, over = load > 100, tt = k.once(2.6), tripped = over && tt > 1.3, on = !tripped;
    const px = 24 * s, py = Math.max(67, 91*s), pw = 110 * s, ph = 150 * s;
    ctx.fillStyle = L ? "rgb(206,210,216)" : "rgb(70,74,82)"; AP.rrPath(ctx, px, py, pw, ph, 6 * s); ctx.fill(); ctx.strokeStyle = "rgba(30,34,40,0.5)"; ctx.lineWidth = 1; ctx.stroke();
    ctx.fillStyle = "rgb(236,238,240)"; ctx.fillRect(px + 22 * s, py + 30 * s, pw - 44 * s, 70 * s); noteC(ctx, L ? "rgb(206,210,216)" : "rgb(70,74,82)", px, py + 104 * s, pw, 30 * s);
    ctx.fillStyle = "rgb(40,44,52)"; ctx.fillRect(px + pw / 2 - 12 * s, py + 44 * s, 24 * s, 42 * s);
    const lvY = tripped ? py + 72 * s : py + 50 * s;
    ctx.fillStyle = tripped ? "rgb(220,60,50)" : "rgb(60,170,90)"; ctx.fillRect(px + pw / 2 - 8 * s, lvY, 16 * s, 12 * s);
    TX(ctx, PL.fmt(Ir, 0) + " A", px + pw / 2, py + 133 * s, 13, "center");
    TX(ctx, "ブレーカー", px + pw / 2, py + 21 * s, 11, "center");      // 寫在箱子上緣：箱子上面是「負載率」卡片
    if (over && tt > 1.2 && tt < 1.6) AP.muzzleFlash(ctx, px + pw / 2, lvY, Math.PI / 2, tt - 1.2, 0.8 * s);
    const wy = py + 36 * s, wx1 = W - 30 * s, hot = over && !tripped ? clamp(tt / 1.3, 0, 1) : 0;
    ctx.save(); ctx.lineWidth = 4 * s; ctx.lineCap = "round";
    ctx.strokeStyle = hot > 0 ? `rgb(${Math.round(186 + 69 * hot)},${Math.round(54 + 100 * hot)},${Math.round(48)})` : "rgb(186,54,48)";
    if (hot > 0.4) { ctx.shadowColor = "rgba(255,120,40,0.9)"; ctx.shadowBlur = 10 * hot; }
    ctx.beginPath(); ctx.moveTo(px + pw, wy); ctx.lineTo(wx1, wy); ctx.stroke(); ctx.restore();
    ctx.strokeStyle = "rgb(60,110,190)"; ctx.lineWidth = 4 * s; ctx.beginPath(); ctx.moveTo(px + pw, wy + 10 * s); ctx.lineTo(wx1, wy + 10 * s); ctx.stroke();
    // 市電方向交替，兩條幹線上的光點來回振動，斷路時停止。
    if (on) {
      const offset = Math.sin(t * PL.TAU * .6) * Math.min(22, .85 * I) * s;
      for (const d of [-1, 1]) {
        const y = wy + (d < 0 ? 10 * s : 0);
        AP.flowDots(ctx, [{ x: px + pw, y }, { x: wx1, y }], offset, d, { gap: 18 * s, r: 2.4 * s });
      }
    }
    // 手機：卡片加寬、上下錯開兩排，名稱和瓦數才放得下
    let sum = 0; const n = APPL.length, cw = (W - px - pw - 40 * s) / n, slim = W < 520;
    // Let the actual appliance names decide whether a second row is needed.
    const paired = slim || APPL.some(([name]) => D.labelWidth(ctx, name, 11, "700") + 9 > cw * .94);
    const cardW = cw * (paired ? 1.68 : .94), cardH = slim ? 34 : Math.max(34, 50 * s);
    const left = px + pw + 12 * s, xAt = i => (paired ? left + cardW / 2 + i * (W - 8 - left - cardW) / (n - 1) : px + pw + 30 * s + i * cw + cw / 2);
    APPL.forEach((ap, i) => {
      sum += ap[1];
      const act = sum <= P + 1 && on, x = xAt(i), top = fy - cardH - (slim ? 1 : 6 * s) - (paired ? (i % 2) * (cardH + 6) : 0);
      // 每一支路跨接在相同兩條幹線之間。
      for (const side of [-1, 1]) {
        const px = x + side * 5 * s, y = wy + (side < 0 ? 0 : 10 * s);
        const col = act ? (side < 0 ? "#b9342f" : "#386aba") : PL.theme.pale(.28);
        D.line(ctx, px, y, px, top, col, Math.max(1.25, 2 * s));
        D.disc(ctx, px, y, 2.8 * s, { fill: col });
      }
      const radius = Math.min((top - wy - 18 * s) / 2.3, 23 * s), cy = slim ? wy + 42 * s : wy + 83 * s;
      ctx.save(); ctx.translate(x, cy); ctx.scale(radius / 20, radius / 20);
      const shell = act ? "#f0d19d" : "#a3b0bf", slate = "#344653", led = act ? "#ffbc45" : "#677886";
      const box = (x, y, w, h, fill, r = 2) => D.rect(ctx, x, y, w, h, { fill, r, stroke: slate, width: 1.4 });
      if (!i) AP.bulb(ctx, 0, -4, 14, act ? 1 : 0);
      else if (i === 1) {
        box(-19, -13, 38, 23, slate); box(-16, -10, 32, 17, act ? "#75c5df" : "#66707d");
        D.line(ctx, 0, 10, 0, 16, slate, 3); D.line(ctx, -9, 16, 9, 16, slate, 3);
      } else if (i === 2) {
        box(-15, -11, 30, 26, shell, 6); box(-18, -9, 36, 5, slate); box(-6, -14, 12, 4, slate); box(-5, 3, 10, 7, led);
      } else if (i === 3) {
        box(-18, -12, 36, 25, shell); box(-15, -9, 22, 19, slate); box(-13, -7, 18, 15, led); box(10, -7, 5, 4, slate);
      } else if (i === 4) {
        box(-6, 0, 10, 18, shell); box(-18, -12, 29, 18, shell, 7); box(10, -9, 10, 12, slate); D.disc(ctx, -8, -3, 5, { fill: led });
      } else if (i === 5) {
        box(-14, -17, 28, 34, slate, 5); for (let n = -1; n <= 1; n++) box(-10, n * 8 - 2, 20, 4, led);
      } else if (i === 6) {
        box(-19, -10, 38, 20, shell, 5); box(-14, 2, 28, 5, slate); box(10, -6, 4, 3, led);
      } else {
        box(-12, -18, 24, 32, shell, 4); box(-6, -11, 12, 8, led); for (const d of [-1, 1]) D.line(ctx, d * 6, 14, d * 6, 20, slate, 3);
      }
      ctx.restore();
      const card = act ? "rgb(250,244,220)" : (L ? "rgb(210,210,206)" : "rgb(49,58,72)");
      ctx.fillStyle = card; AP.rrPath(ctx, x - cardW / 2, top, cardW, cardH, 6 * s); ctx.fill();
      ctx.strokeStyle = "rgba(40,44,52,0.5)"; ctx.lineWidth = 1; ctx.stroke(); noteC(ctx, card, x - cardW / 2, top, cardW, cardH);
      if (act) { ctx.save(); ctx.shadowColor = "rgba(255,210,90,0.95)"; ctx.shadowBlur = 10; ctx.fillStyle = "rgb(255,210,90)"; ctx.beginPath(); ctx.arc(x + cardW / 2 - cw * 0.1, top + 8 * s, 3 * s, 0, PL.TAU); ctx.fill(); ctx.restore(); }
      // The lit face is cream in both themes. Use its actual material for
      // the two lines of print, even when the label exactly fills the card.
      const face = act || L;
      ctx.save(); ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.font = "600 12px system-ui,sans-serif"; ctx.fillStyle = face ? "#162130" : "#fafbfd";
      ctx.fillText(ap[0], x, top + cardH * .32, cardW - 6);
      ctx.font = "500 12px system-ui,sans-serif"; ctx.fillStyle = face ? "#354154" : "#e4e9f1";
      ctx.fillText(ap[1] + " W", x, top + cardH * .74, cardW - 6);
      ctx.restore();
    });
    /*
     * 沿電線拖的把手：第 i 台電器的位置對應「開到第 i 台」的累計功率，中間線性內插，
     * 往右拖就是一台台把電器打開。斷路器本身上下拖換一顆不同額定的。
     */
    const xs = [], ps = []; let cum = 0;
    APPL.forEach((ap, i) => { cum += ap[1]; xs.push(xAt(i)); ps.push(Math.max(100, cum)); });
    const seg = (A, B, v) => { for (let i = 1; i < A.length; i++) if (v <= A[i] || i === A.length - 1) return B[i - 1] + (B[i] - B[i - 1]) * clamp((v - A[i - 1]) / (A[i] - A[i - 1]), 0, 1); };
    put(st, 0, seg(ps, xs, P), wy + 5 * s, x => seg(xs, ps, x)); put(st, 1, px + pw / 2, py + 65 * s);
    const nOn = APPL.filter((ap, i) => APPL.slice(0, i + 1).reduce((a, b) => a + b[1], 0) <= P + 1).length;
    k.cv.state = { nOn, tripped };
    const rest = Math.round(P - APPL.slice(0, nOn).reduce((a, b) => a + b[1], 0));      // 總功率是連續調的，卡片加起來不夠的那一點寫明白
    // 同一只斷路器比較各組電器時固定量程，額定負載的位置另以綠標標明。
    const range = Math.ceil(k.cfg.a[2] / (110 * Ir)) * 100;
    AP.dial(ctx, px + pw / 2, py + ph + 81 * s, 44 * s, load / range, { max: range, unit: "%", majors: 5, ghost: 100 / range });
    TX(ctx, "想定負荷率", px + pw / 2, py + ph + 29 * s, 10.5, "center");
    const demand = "想定負荷 " + PL.fmt(P, 0) + " W" + (rest > 0 ? "（うちその他 " + rest + " W）" : "");
    const amps = "I = P / 110 V = " + PL.fmt(I, 1) + " A";
    const edge = W - 18 * s;
    if (slim) {
      TX(ctx, demand, edge, 15, 11, "right");
      TX(ctx, amps, edge, 32, 11, "right");
    } else TX(ctx, demand + "    " + amps, edge, 44 * s, 11.5, "right");
    TX(ctx, tripped ? "ブレーカー作動後の実電流は 0 A" : over ? "定格をこえる電流で、電線が熱くなっている…" : "使っている器具 " + nOn + " 台、負荷率 " + PL.fmt(load, 0) + "%", edge, slim ? 49 : 67 * s, 11.5, "right", over ? "#e0473c" : "#2f9a5a");
    if (py > 60) label(ctx, 20, 18, "想定負荷率", PL.fmt(load, 0) + " %", c);
  };

  /* RLC 共振：訊號產生器從 10 Hz 掃到 20 kHz，頻率等於 f₀ 時電流最大、燈泡最亮 */
  SC["rlc-resonance"] = k => {
    const { ctx, W, H, a: Lm, b: Cu, t, s, c, v: f0, cfg, st } = k;
    const benchY = H * 0.86;
    AP.circuitBoard(ctx, W, H, false);
    const su = k.once(7) / 7, fs = 10 * Math.pow(2000, su), Q = 4, resp = 1 / Math.sqrt(1 + Q * Q * Math.pow(fs / f0 - f0 / fs, 2));
    const ps = AP.powerSupply(ctx, 31 * s, H * .61, Math.max(111,152*s), Math.max(53,76*s), fs < 1000 ? PL.fmt(fs, 0) + " Hz" : PL.fmt(fs / 1000, 2) + " kHz", { label: "周波数掃引", color: "rgb(130,230,255)", knob: su });
    const T = H * .268, xL = W * .084, xR = W * .494, ly = T, cxC = xR, cyC = H * 0.5;
    const lampX = (xL + xR) / 2 + 60 * s;
    AP.wire(ctx, [ps.red, { x: ps.red.x, y: ps.red.y + 16 * s }, { x: 15 * s, y: ps.red.y + 16 * s }, { x: 15 * s, y: T }, { x: lampX - 7 * s, y: T }], "#b63431", 2.5);
    AP.wire(ctx, [{ x: lampX + 7 * s, y: T }, { x: xR, y: T }, { x: xR, y: cyC }], "#b63431", 2.5);
    AP.cable(ctx, [{ x: xR, y: cyC }, { x: xR, y: H * 0.9 }, { x: ps.black.x, y: H * 0.9 }, ps.black], "rgb(40,44,52)", 3 * s, 3);
    const turns = clamp(Math.round(4 + 12 * fr(Lm, cfg.a)), 4, 16), lx = (xL + xR) / 2 - 40 * s;
    AP.steel(ctx, lx - 60 * s, ly - 6 * s, 120 * s, 12 * s, -8); AP.coilWinding(ctx, lx, ly, 100 * s, 18 * s, turns, true);
    TX(ctx, (W < 530 ? "L = " : "インダクタンス L = ") + PL.fmt(Lm, 0) + " mH", lx, ly - Math.max(24,34*s), 11, "center");
    const cr = (8 + 16 * Math.sqrt(fr(Cu, cfg.b))) * s, ch2 = cr * 2.4;
    ctx.fillStyle = "rgb(40,70,140)"; AP.rrPath(ctx, cxC - cr, cyC - ch2 / 2, cr * 2, ch2, cr * 0.4); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.8)"; ctx.fillRect(cxC + cr * 0.4, cyC - ch2 / 2 + 3, cr * 0.25, ch2 - 6);
    ctx.fillStyle = "rgb(190,196,206)"; ctx.fillRect(cxC - cr, cyC - ch2 / 2, cr * 2, 4 * s);
    TX(ctx, (W < 530 ? "C = " : "電気容量 C = ") + PL.fmt(Cu, 1) + " μF", cxC - Math.max(25,cr + 14 * s), cyC + 4, 11, "right");
    AP.bulb(ctx, lampX, T - 21 * s, 16 * s, resp);
    put(st, 0, lx, ly); put(st, 1, cxC, cyC);
    const lw = Math.min(W * 0.38, 320 * s), lh = Math.min(H * .544, Math.max(162,248*s));
    const scr = AP.laptop(ctx, W - lw - 16 * s, H * 0.14, lw, lh);
    const gx0 = scr.x + 26 * s, gx1 = scr.x + scr.w - 10 * s, gy0 = scr.y + Math.max(34, 33 * s), gy1 = scr.y + scr.h - Math.max(20,22*s);
    const X = f => gx0 + (Math.log10(f) - 1) / Math.log10(2000) * (gx1 - gx0), Yr = r => gy1 - r * (gy1 - gy0);
    ctx.save(); ctx.strokeStyle = "rgba(190,205,225,0.5)"; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(gx0, gy0 - 6); ctx.lineTo(gx0, gy1); ctx.lineTo(gx1, gy1); ctx.stroke();
    ctx.fillStyle = "rgba(200,214,232,0.85)"; ctx.font = Math.max(11.1, 11 * s) + "px system-ui,sans-serif"; ctx.textAlign = "center";
    [10, 100, 1000, 10000].forEach(f => ctx.fillText(f < 1000 ? f + "" : f / 1000 + "k", X(f), gy1 + Math.max(15,15*s)));
    ctx.strokeStyle = "rgb(110,226,255)"; ctx.lineWidth = 2.2; ctx.beginPath();
    for (let i = 0; i <= 120; i++) { const f = 10 * Math.pow(2000, i / 120), r = 1 / Math.sqrt(1 + Q * Q * Math.pow(f / f0 - f0 / f, 2)); i ? ctx.lineTo(X(f), Yr(r)) : ctx.moveTo(X(f), Yr(r)); }
    ctx.stroke();
    if (f0 >= 10 && f0 <= 20000) { ctx.setLineDash([3, 3]); ctx.strokeStyle = "rgba(255,220,110,0.7)"; ctx.beginPath(); ctx.moveTo(X(f0), gy0); ctx.lineTo(X(f0), gy1); ctx.stroke(); ctx.setLineDash([]); }
    ctx.fillStyle = "rgb(255,220,110)"; ctx.beginPath(); ctx.arc(X(fs), Yr(resp), 4.5, 0, PL.TAU); ctx.fill();
    ctx.restore();
    D.text(ctx, W < 586 ? "I vs. f (Hz)" : "電流の大きさと周波数（Hz）", scr.x + 10 * s, scr.y + Math.max(12, 14 * s), { color: "rgba(210,220,236,0.9)", size: 10, maxWidth:scr.w-20*s });
    D.text(ctx, "f₀ = " + PL.fmt(f0, 0) + " Hz", clamp(X(f0), gx0 + 42, gx1 - 42), gy0 - 4, { color: "rgb(255,220,110)", size: 10.5, align: "center", weight: "700" });
    // 在相同刻度下看感抗與容抗，掃過共振時兩者相等。
    const XL = TAU * fs * Lm * .001, XC = 1e6 / (TAU * fs * Cu);
    const x0 = W * .591, width = W * .256, top = H * .814, scale = Math.max(XL, XC);
    for (const [j, x, color] of [[0, XL, PL.col("accent-2")], [1, XC, PL.col("warn")]]) {
      const y = top + j * Math.max(24, H * .079), n = x < 1000 ? PL.fmt(x, 1) + " Ω" : PL.fmt(x / 1000, 2) + " kΩ";
      D.rect(ctx, x0, y, width * x / scale, 4, { fill: color, r: 2 });
      TX(ctx, (j ? "X_C = " : "X_L = ") + n, x0, y - 4, 10.5, "left", color);
    }
    TX(ctx, "f₀ = 1 / (2π√LC)", W - 16 * s, 40 * s, 12.5, "right");
    label(ctx, 20, 18, "共振周波数", PL.fmt(f0, 1) + " Hz", c);
  };

  /* 指南針偏轉：地磁場（向北）和外加磁場合成，磁針指向合磁場方向 */
  SC["compass-field"] = k => {
    const { ctx, W, H, a: B, b: th, t, s, c, v: dfl, st } = k;
    AP.circuitBoard(ctx, W, H, false);
    const cx = W * .306, cy = H * .465, r = 72 * s, a0 = -Math.PI / 2, ar = th * Math.PI / 180;
    // 箭頭放大到剛好用滿右邊的卡片：三支的長度比不變，小磁場也看得清楚
    const vs = Math.min(190 / (36 + Math.max(0, Math.cos(ar) * B)), 105 / Math.max(1, Math.abs(Math.sin(ar)) * B), 2.4) * s;
    ctx.fillStyle = "rgba(255,255,255,0.12)"; ctx.beginPath(); ctx.arc(cx, cy, r * 1.9, 0, PL.TAU); ctx.fill();
    // 磁鐵與指南針中心的距離：外加磁場越強代表磁鐵擺得越近（GRIPS 反解同一條式子）
    const dist = r + (34 + 90 * (1 - Math.min(B, 120) / 120)) * s, mx = cx - Math.sin(ar) * dist, my = cy + Math.cos(ar) * dist;
    if (B > 0) { ctx.save(); ctx.translate(mx, my); ctx.rotate(ar + Math.PI / 2); AP.barMagnet(ctx, 0, 0, 34 * s, 16 * s); ctx.restore(); ctx.save(); ctx.translate(mx, my); ctx.rotate(ar + Math.PI / 2); D.text(ctx, "N", -24 * s, 4, { color: "#fff", size: 11, align: "center", weight: "700" }); D.text(ctx, "S", 24 * s, 4, { color: "#fff", size: 11, align: "center", weight: "700" }); ctx.restore(); }
    if (!B) D.ring(ctx, mx, my, 9 * s, PL.theme.pale(.5), 2, [3, 4]);
    if (st.grips) st.grips[0].place(mx, my);
    st.geo = { cx, cy, r, s };
    /*
     * 磁針有轉動慣量，水平面上又只有支點與空氣的小阻尼：
     * 合磁場方向一改變，它會先擺過頭、來回晃幾下才停在新方向（真的指南針就是這樣）。
     * t = 0 時磁鐵剛放上桌、磁針還指著地磁北；按播放才開始擺。
     */
    if (!st.needle) st.needle = PL.motion.follower(0, { omega: 4.2, zeta: 0.15 });
    let nd;
    if (st.running) st.equilibrium = false;
    if (st.fresh && !st.equilibrium) { st.needle.value = 0; st.needle.vel = 0; st.needle.target = dfl; nd = 0; }
    else nd = st.needle.update(dfl, st.dt, st.running);
    k.cv.state = { nd };
    AP.compass(ctx, cx, cy, r, a0 + nd * Math.PI / 180);
    // 虛線是靜止後的預測，實心磁針保留真實的起始位置與阻尼過程。
    const target = a0 + dfl * Math.PI / 180;
    if (st.equilibrium) {
      D.line(ctx, cx, cy - r * .83, cx, cy - r * 1.22, PL.col("text-dim"), 1.2, [3, 3]);
      ctx.save(); ctx.lineWidth = 2.6; ctx.strokeStyle = "#dc544a";
      ctx.beginPath(); ctx.arc(cx, cy, r * 1.1, a0, target, dfl < 0); ctx.stroke(); ctx.restore();
      D.line(ctx, cx + r * .92 * Math.cos(target), cy + r * .92 * Math.sin(target), cx + r * 1.2 * Math.cos(target), cy + r * 1.2 * Math.sin(target), "#dc544a", 2);
    } else {
      D.line(ctx, cx, cy, cx + r * 1.28 * Math.cos(target), cy + r * 1.28 * Math.sin(target), "#dc544a", 2, [3, 4]);
      D.ring(ctx, cx + r * 1.28 * Math.cos(target), cy + r * 1.28 * Math.sin(target), 4, "#dc544a", 2);
    }
    for (let dg = 0; dg < 360; dg += 10) { const a = dg * Math.PI / 180; ctx.strokeStyle = "rgba(40,40,40,0.55)"; ctx.lineWidth = dg % 90 ? 1 : 2; ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * r * 0.8, cy + Math.sin(a) * r * 0.8); ctx.lineTo(cx + Math.cos(a) * r * (dg % 30 ? 0.74 : 0.68), cy + Math.sin(a) * r * (dg % 30 ? 0.74 : 0.68)); ctx.stroke(); }
    const ox = W * .795, oy = H * .61, eL = 36 * vs, bx = Math.sin(ar) * B * vs, by = -Math.cos(ar) * B * vs;
    AP.infoCard(ctx, W * .61, H * .07, W * .37, H * .86);
    ctx.save(); ctx.setLineDash([4, 4]); ctx.strokeStyle = PL.theme.pale(0.45); ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(ox + bx, oy + by); ctx.lineTo(ox + bx, oy + by - eL); ctx.lineTo(ox, oy - eL); ctx.stroke(); ctx.restore();
    D.arrow(ctx, ox, oy, ox, oy - eL, { color: "#2f9a5a", width: 3, head: 8 });
    if (B > 0) D.arrow(ctx, ox, oy, ox + bx, oy + by, { color: "#e0843a", width: 3, head: 8 });
    D.arrow(ctx, ox, oy, ox + bx, oy + by - eL, { color: "#e0473c", width: 3.4, head: 9 });
    // 以固定色票對應向量，夾角接近零時也能辨認分量。
    const sum = Math.hypot(B * Math.sin(ar), 36 + B * Math.cos(ar));
    const key = (name, col, y) => {
      D.line(ctx, W * .642, y - 4, W * .672, y - 4, col, 3);
      ctx.save();
      D.text(ctx, name, W * .684, y, {size:10.5, color:col, weight:"700", maxWidth:W*.28});
      ctx.restore();
    };
    key(W < 520 ? "B₀ = 36 μT" : "地磁気の水平成分 36 μT", "#2f9a5a", H * .707);
    key((W < 520 ? "外部磁場 " : "外からの磁場 ") + PL.fmt(B, 0) + " μT", "#dc8431", H * .791);
    key("合成磁場 " + PL.fmt(sum, 1) + " μT", "#d6453e", H * .875);
    TX(ctx, "ベクトルの合成", ox, H * .144, 11.5, "center");
    D.arrow(ctx, 31 * s, 142 * s, 31 * s, 98 * s, { color: "#2f9a5a", width: 3, head: 8 });
    TX(ctx, "N", 46 * s, 114 * s, 11, "left", "#2f9a5a");
    TX(ctx, st.equilibrium ? "外部磁場は" + east(th, 1) : "磁針" + east(nd, 1), cx, H * .125, 12, "center");
    TX(ctx, "つり合う向き" + east(dfl, 1), cx, H * .201, 11, "center", "#dc544a");
    if (98 * s > 60) label(ctx, 20, 18, "磁針の振れの角", PL.fmt(dfl, 1) + "°", c);
  };

  /* 電磁鐵：鐵釘繞漆包線通電就能吸迴紋針；匝數越多、電流越大，吸得越多 */
  SC["electromagnet"] = k => {
    const { ctx, W, H, a: N, b: I, t, s, c, v: B, cfg, st } = k;
    const benchY = H * 0.86;
    AP.labRoom(ctx, W, H, benchY, {});
    const nx = W * 0.44, nTop = H * 0.14, nBot = H * 0.56, nw = 16 * s;
    AP.standRod(ctx, nx - 120 * s, benchY, nTop - 10 * s); AP.crossArm(ctx, nx - 120 * s, nTop + 8 * s, nx - 14 * s);
    AP.steel(ctx, nx - nw / 2, nTop, nw, nBot - nTop, 10);
    ctx.fillStyle = "rgb(150,156,166)"; ctx.fillRect(nx - nw, nTop - 6 * s, nw * 2, 8 * s);
    ctx.beginPath(); ctx.moveTo(nx - nw / 2, nBot); ctx.lineTo(nx + nw / 2, nBot); ctx.lineTo(nx, nBot + 16 * s); ctx.closePath(); ctx.fill();
    const tv = 4 + Math.round(22 * fr(N, cfg.a)), c0 = nTop + 24 * s, c1 = nBot - 20 * s;
    const coil = ctx.createLinearGradient(nx - nw, 0, nx + nw, 0);
    coil.addColorStop(0, "#944719"); coil.addColorStop(.35, "#f3be77"); coil.addColorStop(1, "#9d5524");
    for (let i = 0; i < tv; i++) {
      const a = c0 + (c1 - c0) * i / tv, b = c0 + (c1 - c0) * (i + 1) / tv;
      ctx.strokeStyle = coil; ctx.lineWidth = Math.max(1.4, Math.min(6 * s, (b - a) * .73));
      ctx.beginPath(); ctx.moveTo(nx + nw, a); ctx.bezierCurveTo(nx + nw, b, nx - nw, a, nx - nw, b); ctx.stroke();
      D.line(ctx, nx - nw, b, nx - nw, b - Math.min(3 * s, (b - a) * .3), "#b56338", 2);
    }
    const sw = Math.max(117,140*s), sh = Math.max(55,70*s), sx = W - sw - 65*s, sy = benchY - sh - 5*s;
    const ps = AP.powerSupply(ctx, sx, sy, sw, sh, PL.fmt(I, 1) + " A", { label: "直流電源", knob: fr(I, cfg.b) });
    const kn = psKnob(sx, sy, sw, sh); put(st, 0, nx, (c0 + c1) / 2); put(st, 1, kn.x, kn.y);
    const w1 = [{ x: nx + nw, y: c0 }, { x: nx + 70 * s, y: c0 - 20 * s }, { x: W - 20 * s, y: c0 + 30 * s }, { x: W - 20 * s, y: benchY }, { x: ps.red.x, y: benchY }, ps.red],
      w2 = [{ x: nx + nw, y: c1 }, { x: nx + 80 * s, y: c1 + 10 * s }, { x: W - 42 * s, y: sy - 12*s }, { x: W - 42 * s, y: ps.black.y }, ps.black];
    AP.cable(ctx, w1, "rgb(186,54,48)", 2.6 * s, 4); AP.cable(ctx, w2, "rgb(40,44,52)", 2.6 * s, 4);
    AP.flowDots(ctx, w1.slice().reverse(), t, 10 + 14 * I, { gap: 16 * s });
    AP.flowDots(ctx, w2, t, 10 + 14 * I, { gap: 16 * s });
    const nl = clamp(Math.round(B / 50), 0, 6);
    ctx.save(); ctx.setLineDash([4, 5]); ctx.strokeStyle = PL.theme.isLight() ? "rgba(90,70,160,0.45)" : "rgba(190,170,255,0.45)"; ctx.lineWidth = 1.3;
    for (let i = 1; i <= nl; i++) { const w = (18 + i * 16) * s; for (const side of [-1, 1]) {
        ctx.beginPath(); ctx.moveTo(nx, nTop); ctx.bezierCurveTo(nx + side * w, nTop - 38 * s, nx + side * w, nBot + 42 * s, nx, nBot + 14 * s); ctx.stroke();
      } }
    ctx.restore();
    const nc = clamp(Math.round(B / 12.6), 0, 24);
    const y = nBot + 16 * s;
    const clip = (x, yy, a) => { ctx.save(); ctx.translate(x, yy); ctx.rotate(a); ctx.strokeStyle = PL.theme.isLight() ? "#697686" : "#c6d0dc"; ctx.lineWidth = Math.max(1, 1.4 * s);
      AP.rrPath(ctx, -3.5 * s, 0, 7 * s, 16 * s, 3.5 * s); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-1.5 * s, 5 * s); ctx.lineTo(-1.5 * s, 11 * s); ctx.quadraticCurveTo(0, 15 * s, 1.5 * s, 11 * s); ctx.lineTo(1.5 * s, 4 * s); ctx.stroke(); ctx.restore(); };
    for (let i = 0; i < nc; i++) { const col = i % 3, row = Math.floor(i / 3); clip(nx + (col - 1) * 9 * s + Math.sin(t * 2 + i) * 1.2, y + row * 14 * s, (col - 1) * 0.35); }
    for (let i = 0; i < 24 - nc; i++) clip(nx - 66 * s + (i % 8) * 20 * s, benchY + (Math.floor(i / 8) * 10 + 2) * s, 1.2 + (i % 4) * .35);
    D.text(ctx, "クリップを " + nc + " 本持ち上げた", W*.736, H*.395, {align:"center", color:PL.col("text"), size:12, weight:"700", maxWidth:W*.394});
    const slim = W < 600, title = slim ? "N = " + PL.fmt(N, 0) : "コイル " + PL.fmt(N, 0) + " 回巻き";
    TX(ctx, slim ? "B ∝ N × I" : "B ∝ N × I（コイルの長さ 10 cm、鉄しんで磁場は約 20 倍）", W - 18 * s, 44 * s, 12, "right");
    if (st.running) st.equilibrium = false;
    if (st.equilibrium) {
      // 圖中仍有鐵芯。把固定匝數、電流下抽去鐵芯的估值另列，與主讀值同精度。
      const left = slim ? 7 : 18, side = Math.min(165, nx - 120 * s - left - 14);
      const mid = left + side / 2, y0 = Math.max(36, H * .22);
      TX(ctx, title, mid, y0 - 10, 12, "center");
      AP.infoCard(ctx, left, y0, side, 96);
      TX(ctx, "鉄心あり", mid, y0 + 18, 11, "center", PL.col("text-dim"));
      TX(ctx, PL.fmt(B, B >= 100 ? 1 : 3) + " mT", mid, y0 + 37, 12, "center", c);
      D.line(ctx, left + 8, y0 + 47, left + side - 8, y0 + 47, PL.col("text-faint"), .7);
      TX(ctx, "鉄心なし推定", mid, y0 + 65, 11, "center", PL.col("text-dim"));
      TX(ctx, PL.fmt(B / 20, 2) + " mT", mid, y0 + 84, 12, "center", PL.col("accent-2"));
    } else {
      if (slim) TX(ctx, title, 12, H * .32, 11);
      else TX(ctx, title, nx - nw - 10 * s, (c0 + c1) / 2, 11, "right");
      label(ctx, 20, 18, "鉄しんの端の磁場", PL.fmt(B, B >= 100 ? 1 : 3) + " mT", c);
    }
  };

  /* 直流馬達：磁場中的線圈通電受力轉動，換向器每半圈換一次電流方向；帶動絞盤把重物吊起 */
  SC["dc-motor"] = k => {
    const { ctx, W, H, a: V, b: tq, t, s, c, v: rpm, cfg, st } = k;
    const benchY = H * 0.86;
    AP.labRoom(ctx, W, H, benchY, {});
    const mx = W * 0.34, my = H * 0.44, gap = 150 * s, ang = t * Math.min(rpm / 60 * PL.TAU, 9) * .25 + 1.05;
    AP.polePiece(ctx, mx - gap / 2 - 50 * s, my - 60 * s, 50 * s, 120 * s, true);
    AP.polePiece(ctx, mx + gap / 2, my - 60 * s, 50 * s, 120 * s, false);
    noteC(ctx, "rgb(196,64,84)", mx - gap / 2 - 50 * s, my - 60 * s, 50 * s, 120 * s); noteC(ctx, "rgb(66,102,158)", mx + gap / 2, my - 60 * s, 50 * s, 120 * s);
    D.text(ctx, "N", mx - gap / 2 - 25 * s, my + 5, { color: "#fff", size: 16, align: "center", weight: "700" });
    D.text(ctx, "S", mx + gap / 2 + 25 * s, my + 5, { color: "#fff", size: 16, align: "center", weight: "700" });
    ctx.save(); ctx.setLineDash([4, 5]); ctx.strokeStyle = "rgba(120,130,150,0.5)"; ctx.lineWidth = 1; for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(mx - gap / 2, my + i * 22 * s); ctx.lineTo(mx + gap / 2, my + i * 22 * s); ctx.stroke(); } ctx.restore();
    const cw = 54 * s * Math.sin(ang), chh = 50 * s, front = Math.cos(ang) >= 0;
    const current = motor(V, tq).i, live = current > .02 && Math.abs(Math.sin(ang)) > .17;
    for (const side of [-1, 1]) {
      const x = mx + side * (gap / 2 + 25 * s);
      AP.steel(ctx, x - 8 * s, my + 60 * s, 16 * s, benchY - my - 60 * s, -8);
      AP.steel(ctx, x - 25 * s, benchY - 6 * s, 50 * s, 6 * s, -5);
    }
    ctx.save(); ctx.lineWidth = 5 * s; ctx.strokeStyle = front ? "rgb(214,136,64)" : "rgb(160,96,44)"; ctx.lineJoin = "round";
    ctx.beginPath(); ctx.moveTo(mx - cw, my + chh); ctx.lineTo(mx - cw, my - chh); ctx.lineTo(mx + cw, my - chh); ctx.lineTo(mx + cw, my + chh); ctx.stroke(); ctx.restore();
    const ay = my + chh + 14 * s;
    // 兩條垂直導線輪流接到不同半環。換向間隙不標示通電方向。
    for (const sign of [-1, 1]) {
      const x = mx + sign * cw, side = Math.sign(x - mx) || sign;
      D.line(ctx, x, my + chh, mx + side * 6 * s, ay - 4 * s, "#bb7635", 3 * s);
      D.disc(ctx, x, my - chh, 4 * s, { fill: sign < 0 ? "#ffb556" : "#55ca9b" });
      if (live) D.arrow(ctx, x, my - side * 24 * s, x, my + side * 24 * s, { color: "#ffdf86", width: 2.6, head: 7 });
    }
    AP.steel(ctx, mx - 3 * s, my - chh - 16 * s, 6 * s, 2 * chh + 60 * s, 10);
    ctx.fillStyle = "rgb(214,168,72)"; ctx.fillRect(mx - 10 * s, ay - 6 * s, 9 * s, 14 * s); ctx.fillRect(mx + 1 * s, ay - 6 * s, 9 * s, 14 * s);
    [-1, 1].forEach(sd => { ctx.fillStyle = "rgb(60,64,72)"; ctx.fillRect(mx + sd * 12 * s - (sd < 0 ? 12 * s : 0), ay - 3 * s, 12 * s, 7 * s); });
    const sw = Math.max(115,136*s), sh = Math.max(52,68*s), sx = 15*s, sy = benchY - sh - 5*s;
    const ps = AP.powerSupply(ctx, sx, sy, sw, sh, PL.fmt(V, 1) + " V", {label:"直流電源",knob:fr(V,cfg.a)});
    AP.cable(ctx, [ps.red, { x:ps.red.x, y:benchY }, { x:sx+sw+6, y:benchY }, { x:sx+sw+6, y:ay+33*s }, { x:mx-24*s, y:ay+33*s }, { x:mx-24*s, y:ay }], "rgb(186,54,48)", 2.6*s, 3);
    AP.cable(ctx, [ps.black, { x:mx+45*s, y:ps.black.y }, { x:mx+45*s, y:ay }, { x:mx+24*s, y:ay }], "rgb(40,44,52)", 2.6*s, 3);
    const dx = W * .59, dy = my - 128 * s, dR = 22 * s;
    const drum = -(ang - 1.05) * 12 / 22;
    AP.steel(ctx, mx - 3 * s, dy, 6 * s, my - chh - 16 * s - dy, 10);
    ctx.save(); ctx.strokeStyle = isL() ? "rgb(40,40,44)" : "rgb(150,150,160)"; ctx.lineWidth = 3 * s; ctx.beginPath(); ctx.moveTo(mx, dy - 12 * s); ctx.lineTo(dx, dy - dR); ctx.moveTo(mx, dy + 12 * s); ctx.lineTo(dx, dy + dR); ctx.stroke(); ctx.restore();
    ctx.fillStyle = "rgb(150,156,166)"; ctx.beginPath(); ctx.arc(mx, dy, 12 * s, 0, PL.TAU); ctx.fill(); AP.brassDisc(ctx, mx, dy, 3 * s);
    TX(ctx, "ベルト", (mx + dx) / 2, dy - 22 * s, 10, "center", PL.col("text-dim"), 0);
    AP.steel(ctx, dx + dR + 10 * s, dy - 30 * s, 8 * s, benchY - dy + 30 * s, 10);
    ctx.fillStyle = "rgb(150,104,58)"; ctx.beginPath(); ctx.arc(dx, dy, dR, 0, PL.TAU); ctx.fill();
    ctx.strokeStyle = "rgba(255,230,190,0.6)"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(dx, dy); ctx.lineTo(dx + Math.cos(drum) * dR, dy + Math.sin(drum) * dR); ctx.stroke(); AP.brassDisc(ctx, dx, dy, 4 * s);
    const lift = rpm > 0 ? ((t * rpm / 1200) % 1) * 60 * s : 0, ww = (22 + 26 * fr(tq, cfg.b)) * s, wt = benchY - 40 * s - ww * 0.8 - lift;
    AP.cord(ctx, dx + dR, dy, dx + dR, wt);
    if (tq > 0) AP.weight(ctx, dx + dR, wt, ww, ww * .8, null);
    else D.ring(ctx, dx + dR, wt + 4 * s, 4 * s, PL.col("text-dim"), 1.7);
    const kn = psKnob(sx, sy, sw, sh); put(st, 0, kn.x, kn.y); put(st, 1, dx + dR, wt + ww * 0.4);
    D.text(ctx, "負荷の力のモーメント", W*.825, H*.721, {size:10.5,align:"center",weight:"700",maxWidth:W*.273,color:PL.col("text")});
    TX(ctx, PL.fmt(tq, 2) + " N·m", W*.825, H*.721 + 21, 11.5, "center", PL.col("accent-2"));
    if (rpm <= 0) TX(ctx, "負荷が重すぎて、モーターが回らない！", mx, my - chh - 40 * s, 12, "center", "#e0473c");
    else { ctx.save(); ctx.strokeStyle = "#e0843a"; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(mx, my - chh - 12 * s, 36 * s, 8 * s, 0, 0.2, Math.PI * 1.7); ctx.stroke(); ctx.restore(); TX(ctx, PL.fmt(rpm, 0) + " rpm", mx, my - chh - 28 * s, 11.5, "center", "#e0843a"); }
    TX(ctx, "整流子 + ブラシ", mx, ay + Math.max(21,26*s), 10, "center", PL.col("text-dim"), 0);
    // 固定 12 V 滿刻度。等負載提高電壓時，紅色 IR 段原長不變，只有反電動勢增長。
    const x0 = W * .714, width = W * .239, at = H * .484;
    const back = V - current, split = width * current / 12; // R = 1 Ω
    D.rect(ctx, x0, at, width, 11, { fill: PL.theme.pale(.24), r: 2 });
    if (split > 0) D.rect(ctx, x0, at, split, 11, { fill: PL.col("danger"), r: 1 });
    if (back > 0) D.rect(ctx, x0 + split, at, width * back / 12, 11, { fill: PL.col("accent-2"), r: 1 });
    for(let v=1;v<12;v++) D.line(ctx,x0+v*width/12,at,x0+v*width/12,at+(v%3 ? 3 : 6),"rgba(255,255,255,.78)",1.1);
    TX(ctx, "kω = " + PL.fmt(back, 2) + " V", x0, at - 8, 11, "left", PL.col("accent-2"));
    TX(ctx, "IR = " + PL.fmt(current, 1) + " V", x0, at + 26, 11, "left", PL.col("danger"));
    // Tachometer uses one fixed full scale for every supply and load.
    // At stall there is still winding current, but no speed or back EMF.
    const tachX = x0 + width/2, tachY = H*.337, r = Math.min(width*.451,H*.181);
    const start = Math.PI, end = start + Math.PI*clamp(rpm/2400,0,1);
    ctx.save();
    ctx.lineCap = "round";
    const arc = (to,color,weight) => {
      ctx.beginPath(); ctx.arc(tachX,tachY,r,start,to); ctx.lineWidth=weight;ctx.strokeStyle=color;ctx.stroke();
    };
    arc(2*Math.PI,PL.theme.pale(.27),r*.205);
    if (rpm>0) {
      ctx.save();
      ctx.beginPath(); ctx.moveTo(tachX,tachY); ctx.arc(tachX,tachY,r*.89,start,end); ctx.closePath();
      ctx.fillStyle=PL.col("accent-2"); ctx.globalAlpha=.24; ctx.fill();
      ctx.restore();
      arc(end,PL.col("accent-2"),r*.205);
    }
    for (let j=0; j<=12; j++){
      const a = start+Math.PI*j/12, dx=Math.cos(a), dy=Math.sin(a), inner=r*(j%3?.80:.7);
      D.line(ctx,tachX+inner*dx,tachY+inner*dy,tachX+r*.94*dx,tachY+r*.94*dy,PL.col("text-dim"),1.45);
    }
    D.line(ctx,tachX,tachY,tachX+r*.79*Math.cos(end),tachY+r*.79*Math.sin(end),PL.col("danger"),2.8);
    AP.brassDisc(ctx,tachX,tachY,4);
    ctx.restore();
    D.text(ctx,"rpm",tachX,tachY+17,{size:10.5,align:"center",color:PL.col("text-dim")});
    D.text(ctx,"0",tachX-r,tachY+17,{size:10,color:PL.col("text-dim")});
    D.text(ctx,"2400",tachX+r,tachY+17,{size:10,color:PL.col("text-dim"),align:"right"});
    TX(ctx, "V = kω + IR", W - 18 * s, 38 * s, 12.5, "right");
    label(ctx, 20, 18, "回転の速さ", PL.fmt(rpm, 0) + " rpm", c);
  };

  /* 荷質比 e/m：7.5 cm 的虛線環只供對照，實際代入的是當下的尺讀半徑。 */
  SC["cathode-ray-em"] = k => {
    const { ctx, W, H, a: V, b: Bm, t, s, c, v: rT, st, cfg } = k, em = beamEstimate(V, Bm, rT);
    const benchY = H * 0.88;
    AP.labRoom(ctx, W, H, benchY, {});
    const ppc = 11 * s, cx = W * .303, cy = H * .462, Rs = 8.5 * ppc;
    ctx.fillStyle = "rgb(14,16,22)"; ctx.fillRect(cx - Rs * 1.9, 30 * s, Rs * 3.8, benchY - 30 * s); noteC(ctx, "rgb(14,16,22)", cx - Rs * 1.9, 30 * s, Rs * 3.8, benchY - 30 * s);
    const ring = (dx, col, lw) => { ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.beginPath(); ctx.arc(cx + dx, cy, Rs * 1.45, 0, PL.TAU); ctx.stroke(); };
    ring(-6 * s, "rgb(110,66,30)", 12 * s);
    const g = ctx.createRadialGradient(cx - Rs * 0.3, cy - Rs * 0.3, Rs * 0.1, cx, cy, Rs);
    g.addColorStop(0, "rgba(70,90,120,0.35)"); g.addColorStop(1, "rgba(30,40,60,0.55)");
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, Rs, 0, PL.TAU); ctx.fill(); ctx.strokeStyle = "rgba(200,226,240,0.6)"; ctx.lineWidth = 1.5; ctx.stroke();
    const gx = cx, gyy = cy + Rs * 0.86, rr = 7.5 * ppc;
    ctx.save(); ctx.setLineDash([3, 4]); ctx.strokeStyle = "rgba(255,220,110,0.7)"; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(gx, gyy - rr, rr, 0, PL.TAU); ctx.stroke(); ctx.restore();
    const rp = rT * ppc;
    ctx.save(); ctx.strokeStyle = "rgba(90,240,200,0.95)"; ctx.shadowColor = "rgba(90,240,200,0.9)"; ctx.shadowBlur = 10; ctx.lineWidth = 2.6; ctx.beginPath();
    // 管壁按物理尺寸截斷，避免同一圈軌跡在手機上被判撞壁、投影時卻沒有。
    const hit = rT > beamLimit, wall = 2 * beamLimit * ppc - (gyy - cy);
    const orbit = [];
    for (let i = 0; i <= 200; i++) { const a = i / 200 * PL.TAU, x = gx + Math.sin(a) * rp, y = gyy - rp + Math.cos(a) * rp; if (hit && Math.hypot(x - cx, y - cy) > wall) break; orbit.push([x, y]); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
    ctx.globalAlpha = 0.55; ctx.stroke(); ctx.restore();
    if (!hit) {
      const center = gyy - rp, ink = "#d8eeff";
      D.line(ctx, gx, center, gx, center - rp, ink, 1);
      for (let cm = 1; cm < rT; cm++) D.line(ctx, gx - 3, center - cm * ppc, gx + 3, center - cm * ppc, ink, 1);
      D.disc(ctx, gx, center, Math.min(2, rp * .25), { fill: ink });
      if (rp > 16) D.text(ctx, "r", gx + 7, center - rp / 2 + 4, { color: ink, size: 11 });
    }
    /*
     * 電子一顆顆從電子槍射出、沿圓軌道跑。
     * 角速度 ω = eB/m 只由磁場決定、與加速電壓無關；光點沿軌道的速率 = ω·r，
     * 所以加大 V 時圈變大、光點跑得更快，但繞一圈的時間不變——改 B 才會改變週期。
     * 波前（front）讓剛通電時電子束從槍口一路長出來。
     */
    const omega = 1.6 * Bm, sE = t * omega * Math.max(rp, 1);
    PL.motion.flow(ctx, orbit, sE, { gap: 15 * s, r: 2.4 * s, color: "rgb(200,255,236)", glow: 9, front: true });
    if (hit && orbit.length > 1) {
      const pEnd = orbit[orbit.length - 1], arc = rp * PL.TAU * (orbit.length - 1) / 200;
      // 打到管壁的地方閃一下：電子束到了才開始閃
      if (sE > arc) { ctx.save(); ctx.fillStyle = "rgba(160,255,220," + (0.45 + 0.4 * Math.abs(Math.sin(t * 13))).toFixed(2) + ")"; ctx.shadowColor = "rgba(160,255,220,0.9)"; ctx.shadowBlur = 12; ctx.beginPath(); ctx.arc(pEnd[0], pEnd[1], 4 * s, 0, PL.TAU); ctx.fill(); ctx.restore(); }
    }
    ctx.fillStyle = "rgb(120,126,140)"; ctx.fillRect(gx - 12 * s, gyy, 24 * s, 10 * s); ctx.fillStyle = "rgb(255,160,80)"; ctx.fillRect(gx + 8 * s, gyy + 2 * s, 4 * s, 4 * s);
    ring(6 * s, "rgb(196,122,56)", 12 * s);
    AP.steel(ctx, cx - 5 * s, cy + Rs * 1.45, 10 * s, benchY - cy - Rs * 1.45, 10);
    if (!hit) {
      // 放大半徑末端所在的一公分。光點指真值，亮刻度是代入公式的尺讀值。
      const lo = Math.floor(rT), step = 15 * s, x0 = cx - 5 * step - 8, y = benchY - Math.max(15,22*s);
      const tick = Math.round((rT - lo) * 10), pointer = x0 + (rT - lo) * 10 * step;
      const light = isL(), ticks = light ? "#456379" : "#bed1dd";
      const mark = light ? "#007457" : "#8bffe2", digits = light ? "#1c3447" : "#d8eeff";
      D.rect(ctx, cx - 154 * s, y - Math.max(16,21*s), 308 * s, Math.max(28,37*s), { fill: light ? PL.col("sim-bg-1") : "#1f2b3b", stroke:ticks, r: 5 * s });
      D.line(ctx, x0, y, x0 + 10 * step, y, ticks, 1);
      for (let j = 0; j <= 10; j++) {
        const x = x0 + j * step;
        D.line(ctx, x, y, x, y + (j === tick || j % 5 === 0 ? 10 : 6) * s, j === tick ? (light ? "#ae4b07" : "#ffda6e") : ticks, j === tick ? 2 : 1);
      }
      D.line(ctx, pointer, y - 11 * s, pointer, y, mark, 1.5);
      D.disc(ctx, pointer, y - 11 * s, 3 * s, { fill: mark });
      D.text(ctx, String(lo), x0 - 10 * s, y + 4, { align: "right", size: 10, color: digits });
      D.text(ctx, (lo + 1) + " cm", x0 + 10 * step + 10 * s, y + 4, { size: 10, color: digits });
    }
    D.text(ctx, W < 520 ? "7.5 cm" : "7.5 cm の目印の輪", gx + rr * .69, gyy - rr * 1.72, { color: "rgb(255,220,110)", size: 10.5, align: "left", weight: "700" });
    D.text(ctx, hit ? (W<530?"電子が管壁に衝突":"半径が大きすぎて、電子が管の壁に当たる") : "目盛りで読んだ半径 " + rulerRadius(rT).toFixed(1) + " cm", cx, H*.2, { color: "rgb(140,250,210)", size: 11.5, align: "center", weight: "700", maxWidth:Rs*3.62 });
    const px = W * .635, pw = W - px - 16*s, ph = Math.max(54,64*s), ty = H*.16, ty2 = ty + ph + Math.max(13,20*s);
    const beamPS = AP.powerSupply(ctx, px, ty, pw, ph, PL.fmt(V, 0) + " V", { label: "加速電圧", knob: fr(V, cfg.a) });
    const coilPS = AP.powerSupply(ctx, px, ty2, pw, ph, PL.fmt(Bm / 0.78, 2) + " A", { label: pw < 210 ? "B = " + PL.fmt(Bm, 1) + " mT" : "コイルの電流（B = " + PL.fmt(Bm, 1) + " mT）", color: "rgb(130,230,255)", knob: fr(Bm, cfg.b) });
    // Seen from the front, a right-moving electron turns upward for B out.
    const bx = cx + 151 * s;
    for (const [i, ps] of [beamPS, coilPS].entries()) {
      for (const [j, pin] of [ps.red, ps.black].entries()) {
        const y = cy + (i ? 32 : 96) * s + j * 7 * s;
        const u = bx + (8 + 9 * (2 * i + j)) * s;
        const lead = pin.y + (18 + 8*j) * s;
        AP.cable(ctx, [pin, { x: pin.x, y: lead }, { x: u, y: lead }, { x: u, y }, { x: cx + (i ? 135 : 22) * s, y }],
          j ? "#303d51" : "#c64e35", 1.8, .5);
      }
    }
    AP.steel(ctx, gx - 19 * s, gyy + 8 * s, 41 * s, 28 * s, 12);
    D.text(ctx, "B ⊙", cx - 132 * s, H*.124, { color: "#a9c6fd", size: 12, weight: "700" });
    D.arrow(ctx, gx + 8 * s, gyy + 3 * s, gx + 49 * s, gyy + 3 * s, { color: "#85e9f5", width: 2, head: 7 });
    D.text(ctx, "v", gx + 53 * s, gyy + 6 * s, { color: "#85e9f5", size: 12 });
    // 把手放在兩台電源的旋鈕上（位置照 powerSupply 內部的旋鈕算法）
    if (st.grips) {
      for (const [i,y] of [ty,ty2].entries()) {
        const p = psKnob(px,y,pw,ph);
        st.grips[i].place(p.x,p.y);
      }
    }
    const infoY = ty2 + ph + 36, room = Math.min(W*.42,W-cx-Rs*1.95-18*s);
    D.text(ctx, hit ? "B を強めるか V を下げる" : "半径の目盛りは 0.1 cm 刻み", W-16*s,infoY,{size:11,weight:"700",align:"right",color:PL.col("warn"), maxWidth:room});
    D.text(ctx, hit ? "円が閉じないため測定できません" : room < 265 ? "e/m ≈ " + PL.fmt(em, 2) + " × 10¹¹ C/kg" : "推定値 " + PL.fmt(em, 2) + "、文献の値 1.76（× 10¹¹ C/kg）", W-16*s,infoY + 22,{size:11,align:"right",color:PL.col("text-dim"),maxWidth:room});
    TX(ctx, "e/m = 2V / (B² r²)", W - 16 * s, 40 * s, 12.5, "right");
    label(ctx, 20, 18, "理論半径 r", PL.fmt(rT, 3) + " cm", c);
  };

  /* 原子光譜：放電管裡的原子從高能階跳回低能階放出光子，分光鏡看到一條亮線；λ = 1240/ΔE */
  SC["spectroscopy"] = k => {
    const { ctx, W, H, a: dE, b: In, t, s, c, v: lam, st } = k;
    const benchY = H * 0.86;
    AP.labRoom(ctx, W, H, benchY, {});
    const col = AP.nmColor(lam), gc = col || "rgb(170,160,200)", vis = !!col;
    const short = W < 580, tx = 90*s, ty0 = short ? H*.505 : benchY - 218*s, ty1 = short ? H*.72 : benchY - 65*s;
    AP.steel(ctx, tx - 49 * s, benchY - 13 * s, W * .9, 13 * s, -11);
    AP.steel(ctx, tx - 30 * s, benchY - 24 * s, 60 * s, 11 * s, -8);
    AP.steel(ctx, tx - 3 * s, ty1, 6 * s, benchY - ty1 - 20 * s, 10);
    AP.steel(ctx, tx - 10 * s, ty0 - 14 * s, 20 * s, 14 * s, 8); AP.steel(ctx, tx - 10 * s, ty1, 20 * s, 12 * s, 8);
    ctx.save(); ctx.shadowColor = vis ? col : "rgba(170,160,200,0.5)"; ctx.shadowBlur = vis ? 24 * In : 6;
    ctx.fillStyle = vis ? AP.nmColor(lam, 0.35 + 0.6 * In) : "rgba(150,140,180,0.25)"; AP.rrPath(ctx, tx - 7 * s, ty0, 14 * s, ty1 - ty0, 7 * s); ctx.fill(); ctx.restore();
    ctx.strokeStyle = "rgba(220,236,248,0.7)"; ctx.lineWidth = 1.2; AP.rrPath(ctx, tx - 7 * s, ty0, 14 * s, ty1 - ty0, 7 * s); ctx.stroke();
    D.text(ctx, "放電管", tx, ty0 - 24 * s, { size: 10.5, weight: "600", align: "center", color: PL.col("text") });
    const gx = W * 0.3, gy = (ty0 + ty1) / 2;
    ctx.save(); ctx.strokeStyle = vis ? AP.nmColor(lam, 0.5 * In + 0.2) : "rgba(170,160,200,0.3)"; ctx.lineWidth = 4 * s; ctx.beginPath(); ctx.moveTo(tx + 8 * s, gy); ctx.lineTo(gx, gy); ctx.stroke(); ctx.restore();
    AP.steel(ctx, gx - 4 * s, gy, 8 * s, benchY - gy - 22 * s, 9);
    AP.steel(ctx, gx - 27 * s, benchY - 24 * s, 54 * s, 11 * s, -7);
    D.line(ctx, gx, gy, W * .4, gy, vis ? gc : "#9094ab", 2.2, vis ? [] : [4, 4]);
    AP.gratingSlide(ctx, gx, gy, 60 * s);
    TX(ctx, "回折格子", gx, gy - 46 * s, 10.5, "center");
    const x0 = W * .367, cw = W - x0 - 16 * s, y0 = H * .485, ch = H*.314;
    for (const u of [x0 + 35 * s, x0 + cw - 35 * s]) AP.steel(ctx, u - 5 * s, y0 + ch - 4 * s, 10 * s, benchY - y0 - ch - 9 * s, 10);
    AP.infoCard(ctx, x0, y0, cw, ch);
    const X = nm => x0 + 16 * s + (nm - 200) / 900 * (cw - 32 * s), sy = y0 + ch * .241, sh = ch * .306;
    ctx.fillStyle = "rgb(12,12,16)"; ctx.fillRect(X(200), sy, X(1100) - X(200), sh);
    for (let nm = 380; nm < 780; nm += 4) { ctx.fillStyle = AP.nmColor(nm, 0.16); ctx.fillRect(X(nm), sy, X(nm + 4) - X(nm) + 0.5, sh); }
    noteC(ctx, "rgb(12,12,16)", X(200), sy, X(1100) - X(200), sh);
    ctx.save(); const lx = X(clamp(lam, 200, 1100));
    if (vis) { ctx.shadowColor = col; ctx.shadowBlur = 14 * In; ctx.fillStyle = AP.nmColor(lam, 0.22 + .78 * In); ctx.fillRect(lx - 2.8 * s, sy, 5.6 * s, sh); }
    else { ctx.setLineDash([3, 3]); ctx.strokeStyle = "rgba(200,200,220,0.8)"; ctx.lineWidth = 2; ctx.strokeRect(lx - 3 * s, sy + 2, 6 * s, sh - 4); }
    ctx.restore();
    for (let nm = 200; nm <= 1100; nm += 100) { ctx.fillStyle = PL.col("text-dim"); ctx.fillRect(X(nm) - 0.5, sy + sh, 1, 5 * s); if (W > 540 || nm % 200 === 0) TX(ctx, nm + "", X(nm), sy + sh + Math.max(17,18*s), 9, "center", PL.col("text-dim"), 0); }
    TX(ctx, "紫外", X(290), sy - 6 * s, 10, "center"); TX(ctx, "可視光", X(580), sy - 6 * s, 10, "center"); TX(ctx, "赤外", X(940), sy - 6 * s, 10, "center");
    const lineText = vis ? "見えた輝線：" + PL.fmt(lam, 0) + " nm" :
      (lam < 380 ? "紫外線" : "赤外線") + "  " + PL.fmt(lam, 0) + " nm";
    D.text(ctx, lineText, x0 + cw / 2, y0 + ch - 10, {size:11, color: PL.col("text"), weight:"700", align:"center", maxWidth:cw-14});
    const lx0 = W * (short ? .332 : .39), lyT = H*.115, lyB = H*.396, e2y = lyB - (lyB - lyT) * dE / 5.4;
    ctx.strokeStyle = PL.col("text"); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(lx0, lyB); ctx.lineTo(lx0 + 120 * s, lyB); ctx.moveTo(lx0, e2y); ctx.lineTo(lx0 + 120 * s, e2y); ctx.stroke();
    // 抓高能階那條線上下拖：與 e2y 的算法互為反函數
    D.disc(ctx, lx0 + 110*s, e2y, Math.max(4.4,5*s), { fill:"#3181ce", stroke:"#fff",width:1 });
    put(st, 0, lx0 + 110 * s, e2y, (x, y) => 5.4 * (lyB - y) / (lyB - lyT)); put(st, 1, tx, (ty0 + ty1) / 2);
    const u = (t % 2.4) / 2.4, ey = u < 0.5 ? e2y : e2y + (lyB - e2y) * Math.min(1, (u - 0.5) * 4);
    ctx.fillStyle = "#2f7fd8"; ctx.beginPath(); ctx.arc(lx0 + 40 * s, ey, 5 * s, 0, PL.TAU); ctx.fill();
    D.arrow(ctx, lx0 + 74 * s, e2y + 3, lx0 + 74 * s, lyB - 3, { color: "#358cef", width: 2.4, head: 8 });
    // The same drawing scale for every photon. Intensity affects brightness,
    // while only the energy gap changes the wavelength.
    const wx = W * (short ? .645 : .68), ww = W * .952 - wx, wy = H * .283;
    D.rect(ctx, wx - 11 * s, wy - 38 * s, ww + 22 * s, 114 * s, { fill: "#102034", r: 8 });
    ctx.save(); ctx.strokeStyle = vis ? gc : "#9dafce"; ctx.lineWidth = 2.2; ctx.globalAlpha = .45 + In * .55;
    if (!vis) ctx.setLineDash([4, 3]);
    ctx.beginPath();
    for (let n = 0; n <= 135; n++) {
      const x = n / 135, y = wy + Math.sin((x * 1900 - t * 500) * TAU / lam) * 18 * s;
      if (n) ctx.lineTo(wx + x * ww, y); else ctx.moveTo(wx, y);
    }
    ctx.stroke(); ctx.restore();
    // A detector still measures an invisible line. Give intensity its own
    // scale so it remains readable in monochrome, without widening the line
    // or suggesting a change in wavelength or individual photon energy.
    const meterY = wy + 34 * s;
    ctx.save();
    ctx.fillStyle = "#3d566c"; ctx.fillRect(wx, meterY, ww, 7 * s);
    ctx.fillStyle = "#83eed2"; ctx.fillRect(wx, meterY, ww * In, 7 * s);
    ctx.fillStyle = "#f1f9ff";
    ctx.fillRect(wx + ww * In - s, meterY - 3 * s, 2 * s, 13 * s);
    ctx.restore();
    D.text(ctx, "I = " + PL.fmt(In, 2), wx + ww / 2, wy + 65 * s,
      { align: "center", size: 11, weight: "700", color: "#f1f9ff", maxWidth: ww });
    TX(ctx, "Eγ = hc / λ", wx + ww / 2, wy - 50 * s, 11, "center");
    TX(ctx, "高い準位", lx0 - 9, e2y + 4, 10, "right", null, 0);
    TX(ctx, "低い準位", lx0 - 9, lyB + 4, 10, "right", null, 0);
    TX(ctx, "ΔE = " + PL.fmt(dE, 2) + " eV", lx0 - 12, H*.066, 11, "right");
    TX(ctx, "λ = 1240 / ΔE（nm）", W - 16 * s, H*.083, 12.5, "right");
    label(ctx, 20, 18, "出る光の波長", PL.fmt(lam, 0) + " nm", c);
  };

  /* 太陽能發電：屋頂太陽能板把陽光轉成電，輻照度越強、面積越大，能供應的電器越多 */
  const LOADS = [["LED 照明", 10], ["扇風機", 50], ["テレビ", 150], ["冷蔵庫", 300], ["エアコン", 1000], ["給湯器", 2000]];
  // Each window doubles as a load indicator. Shape and fill both change
  // when the next appliance can run on the available power.
  function loadWindow(ctx, x, y, w, h, i, on, compact) {
    ctx.save();
    const fg=on?"#432c0d":"#e1edfd", lit=on?"#ffeda9":"#243549";
    const pane=ctx.createLinearGradient(x,y,x,y+h);
    pane.addColorStop(0,on?"#fff4ce":"#2a4159");
    pane.addColorStop(1,on?"#ffda78":"#152235");
    AP.rrPath(ctx,x,y,w,h,Math.min(6,h*.13));
    ctx.fillStyle=pane; ctx.fill();
    ctx.strokeStyle=on?"#a46510":"#728197";ctx.lineWidth=1;ctx.stroke();
    noteC(ctx,lit,x,y,w,h);
    ctx.save();
    const a=Math.min(w*.125,h*.35),cx=x+w*.155,cy=y+h*.5;
    ctx.translate(cx,cy);ctx.scale(a,a);
    ctx.strokeStyle=fg;ctx.fillStyle=fg;ctx.lineJoin="round";ctx.lineCap="round";
    ctx.lineWidth=.13;
    const segment=(x,y,u,v)=>{ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);ctx.stroke();};
    const box=(w,h,v)=>{AP.rrPath(ctx,-w/2,v,w,h,.15);ctx.stroke();};
    if (i===0) {
      ctx.beginPath();ctx.arc(0,-.24,.54,0,PL.TAU);ctx.stroke();
      segment(-.21,.54,.21,.54);segment(-.1,.78,.1,.78);
      if(on)for(let j=0;j<5;j++){const t=j*Math.PI/4;segment(.74*Math.cos(t),-.76*Math.sin(t)-.18,.93*Math.cos(t),-.93*Math.sin(t)-.18);}
    } else if (i===1) {
      for(let j=0;j<3;j++){
        ctx.beginPath();ctx.moveTo(0,0);ctx.bezierCurveTo(-1,-.8,.47,-1.18,.33,-.44);ctx.closePath();ctx.fill();
        ctx.rotate(PL.TAU/3);
      }
      ctx.beginPath();ctx.arc(0,0,.14,0,PL.TAU);ctx.fill();
    } else if(i===2) {
      box(1.68,1.04,-.66);segment(0,.38,0,.68);segment(-.4,.7,.4,.7);
    } else if(i===3) {
      box(1.08,1.68,-.84);segment(-.54,-.18,.54,-.18);segment(-.26,.1,-.26,.36);
    } else if(i===4) {
      box(1.76,.77,-.68);segment(-.56,-.16,.56,-.16);
      for(const j of [-1,0,1])segment(j*.37,.36,j*.53,.72);
    } else {
      box(1.21,1.29,-.78);segment(-.3,.51,-.3,.85);segment(.3,.51,.3,.85);
      ctx.beginPath();ctx.arc(0,-.18,.24,0,PL.TAU);ctx.stroke();
    }
    ctx.restore();
    const tx=x+w*.64;
    ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillStyle=fg;
    ctx.font="700 "+Math.max(9,Math.min(13,h*.34))+"px system-ui,sans-serif";
    ctx.fillText(LOADS[i][0],tx,y+h*(compact ? .50 : .31),w*.66);
    if(!compact){
      ctx.font="560 "+Math.max(9,Math.min(12,h*.30))+"px system-ui,sans-serif";
      ctx.fillText(LOADS[i][1]+" W",tx,y+h*.72,w*.66);
    }
    ctx.restore();
  }
  SC["solar-cell"] = k => {
    const { ctx, W, H, a: G, b: A, t, s, c, v: P, st } = k;
    const L = isL(), gy = H * 0.86, sunX = W * 0.12, sunY = H * 0.28, cl = 1 - G / 1200;
    AP.outdoor(ctx, W, H, gy, { t, hills: true, daylight: true, sunX, sunY });
    for (let i = 0; i < 3; i++) AP.cloud(ctx, sunX + (i - 1) * 50 * s + Math.sin(t * 0.3 + i) * 10 * s, sunY + (i % 2) * 14 * s, 60 * s, Math.min(1, cl * 1.1));
    const hx = W * .207, hw = 390 * s, hh = 109 * s, rt = gy - hh - 155 * s;
    ctx.fillStyle = L ? "#f0e6d4" : "#3e3a36"; ctx.fillRect(hx, gy - hh, hw, hh); noteC(ctx, L ? "#f0e6d4" : "#3e3a36", hx, gy - hh, hw, hh);
    AP.poly(ctx, [{ x: hx - 16 * s, y: gy - hh }, { x: hx + 30 * s, y: rt }, { x: hx + hw - 30 * s, y: rt }, { x: hx + hw + 16 * s, y: gy - hh }], L ? "#9a5a44" : "#5a3428");
    const nT = Math.min(20, Math.ceil(A)), tw = 56 * s, th2 = 28 * s;
    // Mark the mounting positions so a fractional panel can be dragged onto the next row.
    for (let i = 0; i < 20; i++) {
      const x = hx + 45 * s + (i % 5) * tw * 1.06, y = rt + 16 * s + Math.floor(i / 5) * (th2 + 5 * s);
      ctx.save(); ctx.strokeStyle = "rgba(255,237,212,.39)"; ctx.lineWidth = 1; ctx.setLineDash([4, 4]);
      ctx.strokeRect(x, y, tw, th2); ctx.restore();
    }
    AP.steel(ctx, hx - 16 * s, gy - hh - 5 * s, hw + 32 * s, 10 * s, -9);
    for (let i = 0; i < nT; i++) {
      const cI=i%5,rI=Math.floor(i/5),w=tw*Math.min(1,A-i);
      // A fractional square metre fills from the same edge as the handle.
      ctx.save();ctx.translate(hx+45*s+cI*tw*1.06,rt+16*s+rI*(th2+5*s));
      const glass=ctx.createLinearGradient(0,0,tw,th2);
      glass.addColorStop(0,"#4177bd");glass.addColorStop(.36,"#21447c");glass.addColorStop(1,"#142d58");
      ctx.fillStyle=glass;ctx.fillRect(0,0,w,th2);
      ctx.strokeStyle="#c5deff";ctx.lineWidth=1;ctx.strokeRect(0,0,w,th2);
      ctx.strokeStyle="rgba(200,223,255,.68)";ctx.lineWidth=.75;
      ctx.beginPath();ctx.moveTo(0,th2/2);ctx.lineTo(w,th2/2);
      for(let u=tw/4;u<w-.2;u+=tw/4){ctx.moveTo(u,0);ctx.lineTo(u,th2);}
      ctx.stroke();ctx.restore();
    }
    /*
     * 鋪板把手：每片 1 m²、一排 5 片。把手停在最後一片的右緣，
     * 拖到第 r 排第 c 片的位置就是 5r + c 片（同一排內連續變化）。
     */
    const gx0 = hx + 45 * s, cw2 = tw * 1.06, rh = th2 + 5 * s, row = Math.floor((Math.ceil(A) - 1) / 5);
    put(st, 0, sunX, sunY);
    put(st, 1, gx0 + (A - row * 5) * cw2, rt + 16 * s + row * rh + th2 / 2, (x, y) => clamp(Math.floor((y - rt - 16 * s) / rh), 0, 3) * 5 + clamp((x - gx0) / cw2, 0, 5));
    // More rays per unit panel area for greater irradiance. Their ends
    // stay inside the first panel even when only a fraction is installed.
    const rays = Math.max(1, Math.round(G / 150));
    const aimX = gx0 + .5 * tw * Math.min(1,A), aimY = rt + 16 * s + th2 / 2;
    ctx.save();
    ctx.strokeStyle = L ? "rgba(216,128,12,.83)" : "rgba(255,220,110,.91)";
    ctx.lineWidth = Math.max(1,1.6*s);
    ctx.lineCap = "round";
    for (let i = 0; i < rays; i++) {
      const offset = (i - (rays-1)/2) * th2 / 9;
      ctx.beginPath();
      ctx.moveTo(sunX + 22 * s, sunY + offset);
      ctx.lineTo(aimX, aimY + offset);
      ctx.stroke();
    }
    ctx.restore();
    const ix = hx + hw + 23 * s, iw = Math.min(W-ix-5, Math.max(70,86*s)), ih = Math.max(43,50*s);
    AP.cable(ctx, [{ x: gx0 + 15 * s, y: rt + 14 * s }, { x: gx0 + 15 * s, y: rt + 7 * s },
      { x: hx + hw - 22 * s, y: rt + 7 * s }, { x: ix + 31 * s, y: gy - hh - 12 * s }, { x: ix + 31 * s, y: gy - hh + 19 * s }], "#3e4758", 2, 0);
    AP.cable(ctx, [{ x: ix + 22 * s, y: gy - hh + 46 * s }, { x: ix + 22 * s, y: gy - 15 * s }, { x: hx + hw, y: gy - 15 * s }], "#354760", 2, 0);
    ctx.fillStyle = "rgb(220,224,230)"; AP.rrPath(ctx, ix, gy - hh + 10*s, iw, ih, 5*s);ctx.fill();
    AP.lcd(ctx,ix+4,gy-hh+10*s+4,iw-8,ih*.45,PL.fmt(P,0)+"W",{color:"rgb(130,240,170)",size:11,align:"center"});
    const slim=W<520;
    ctx.save();ctx.fillStyle="#273340";ctx.font="700 11px system-ui,sans-serif";ctx.textAlign="center";
    ctx.fillText("DC → AC",ix+iw/2,gy-hh+10*s+ih-6,iw-6);ctx.restore();
    D.text(ctx,"インバータ",ix+iw/2,gy-hh+10*s+ih+17,{color:PL.col("text"),size:11,weight:"700",align:"center",maxWidth:iw+5});
    let sum=0;
    LOADS.forEach((ld, i) => {
      sum+=ld[1];
      loadWindow(ctx,hx+(12+124*(i%3))*s,gy-hh+(13+47*Math.floor(i/3))*s,118*s,41*s,i,sum<=P,slim);
    });
    D.text(ctx, "太陽電池パネル " + PL.fmt(A, 2) + " m²（1 枚 約 1 m²）", W * .57, rt - Math.max(16,19*s), { color:PL.col("text"),size:11,weight:"700",align:"center",maxWidth:W*.696 });
    TX(ctx, "放射照度 " + PL.fmt(G, 0) + " W/m²" + (G < 400 ? "（くもり）" : G > 900 ? "（晴れた日の正午）" : ""), W - 16 * s, slim ? 20 : 44 * s, 11.5, "right");
    TX(ctx, "P = 放射照度 × 面積 × 効率 21%", W - 16 * s, slim ? 37 : 64 * s, 11.5, "right");
    D.text(ctx,"ついている器具：この電力までは同時にまかなえる（順にたし算）",W/2,H-13*s,{size:11,weight:"600",maxWidth:W-26,align:"center",color:PL.col("text")});
    label(ctx, 20, 18, "電力の出力", PL.fmt(P, 1) + " W", c);
  };

  const CAP = {
    "electrostatic-induction": "帯電した棒を近づけるがふれない：金属の球には逆の符号、金箔には同じ符号の電荷が誘導され、しりぞけ合って開く",
    "electric-heating": "電流が電熱線を流れると熱が出る。発熱の電力 P = V²/R：電圧が大きく、抵抗が小さいほど速く熱くなる",
    "household-circuit": "表示される合計電流 I = P/V と負荷率は 110 V で通電したときの値です。定格を超えるとブレーカーが作動し、遮断後の実際の電流はゼロになります。",
    "rlc-resonance": "周波数が f₀ = 1/(2π√LC) のとき誘導リアクタンスと容量リアクタンスが等しく、電流が最大になる。ラジオの選局はこのしくみ",
    "compass-field": "方位磁針は、地磁気と外からの磁場を合成した向きを指す。外からの磁場が強いほど大きく振れる",
    "electromagnet": "電流が流れるコイルは磁石のようになり、鉄心を入れるとさらに強くなる。巻き数が多く電流が大きいほど、多くのクリップを持ち上げる",
    "dc-motor": "磁場の中で電流の流れるコイルが力を受けて回る。整流子が半回転ごとに電流の向きを変えるので回り続ける。負荷が重いほど、電流は大きく、回転はおそい",
    "cathode-ray-em": "光点は理論上の半径、強調された目盛りは読み取った値です。電子の比電荷 e/m は一定ですが、円が小さいほど 1 目盛りのずれが推定値に大きく影響します。",
    "spectroscopy": "電子が高い準位から低い準位へ移ると光子を出す。エネルギーの差が大きいほど波長は短い：λ(nm) = 1240/ΔE(eV)",
    "solar-cell": "太陽電池パネルは光エネルギーを電気エネルギーに変える。放射照度が高く面積が大きいほど発電電力は大きい（効率 約21%）"
  };

  /*
   * 旋鈕型把手：電源旋鈕太小，不適合用「指到哪就是哪」的絕對對應，
   * 改成相對拖曳——按住後往上拖增加、往下拖減少，拖滿約 140 px 走完整個量程。
   */
  function knobGrip(cv, sl, cfgP, label) {
    let start = null;
    return PL.ui.handle(cv, { slider: sl, label,
      toValue: (x, y) => { if (!start) start = { y, v: sl.get() }; return start.v + (start.y - y) / 140 * (cfgP[2] - cfgP[1]); },
      onRelease: () => { start = null; } });
  }
  /*
   * 精簡版把手（2026-10 第二批）：場景每格用 put() 擺好位置，並附上「畫布座標 → 滑桿值」的反算，
   * 把手就用當下的幾何換算，拖到哪器材就跟到哪。
   * 器材本身可動幅度太小（旋鈕、線圈匝數、砝碼大小）時改用相對拖曳 relG：
   * ax = "xy" 往右或往上增加、"-y" 往下增加、"x" 只看左右；log 為真時每 span px 變十倍。
   */
  function relG(cv, sl, label, span, ax, log) {
    let o = null;
    return PL.ui.handle(cv, { slider: sl, label, onRelease: () => { o = null; },
      toValue: (x, y) => {
        if (!o) o = { x, y, v: sl.get() };
        const d = (ax === "x" ? x - o.x : ax === "-y" ? y - o.y : x - o.x + o.y - y) / span;
        return log ? o.v * Math.pow(10, d) : o.v + d * (sl.el.max - sl.el.min);
      } });
  }
  const mk = list => (cv, st, a, b) => {
    st.grips = list.map((q, i) => { const sl = q[0] === "a" ? a : b;
      return q[2] ? relG(cv, sl, q[1], q[2], q[3] || "xy", q[4]) : PL.ui.handle(cv, { slider: sl, label: q[1], toValue: (x, y) => st.inv && st.inv[i] ? st.inv[i](x, y) : sl.get() }); });
  };
  function put(st, i, x, y, f) { if (st.grips && st.grips[i]) { st.grips[i].place(x, y); (st.inv || (st.inv = []))[i] = f; } }
  // 電源旋鈕中心（與 AP.powerSupply 內部同一套算法）
  const psKnob = (x, y, w, h) => {
    const k = clamp(Math.min(w / 116, h / 56), .6, 1);
    return { x: x + w - 11*k - clamp(h * .15, 5*k, 10), y: y + 10*k + clamp(h * .36, 12*k, 24) / 2 };
  };

  /*
   * 需要「狀態」與「把手」的場景另外在這裡掛上（做法同 comprehensive.js）：
   * 場景函式每格重畫、沒有記憶，追隨器這類會隨時間演化的量放在每次建置各自的 st 裡；
   * st.dt（這一格前進的時間，0 表示只重畫）、st.running、st.fresh（t = 0 還沒播放）由模板填好。
   * 把手建立後放進 st.grips，場景算出物件位置時呼叫 place()；場景把反解要用的幾何放在 st.geo。
   */
  const GRIPS = {
    "electrostatic-induction": (cv, st, a, b) => {
      st.grips = [PL.ui.handle(cv, { slider: b, label: "帯電したプラスチックの棒（左右に引いて距離を変える）",
        toValue: x => { const g = st.geo; if (!g) return b.get(); return (x - 4 * g.s - g.x0) / g.ppc; } })];
    },
    "compass-field": (cv, st, a, b) => {
      /*
       * 抓著磁鐵繞指南針拖：方位角就是外場方向（這支把手對應的滑桿，方向鍵也能調），
       * 離中心的距離同時決定外加磁場強度——磁鐵拿近，磁場就強。
       */
      st.grips = [PL.ui.handle(cv, { slider: b, label: "棒磁石（まわりを回すと向きが、近づけたり遠ざけたりすると強さが変わる）",
        toValue: (x, y) => { const g = st.geo; return g ? Math.atan2(g.cx - x, y - g.cy) * 180 / Math.PI : b.get(); },
        also: { slider: a, toValue: (x, y) => { const g = st.geo; return g ? 120 * (1 - (Math.hypot(x - g.cx, y - g.cy) - g.r - 34 * g.s) / (90 * g.s)) : a.get(); } } })];
    },
    "cathode-ray-em": (cv, st, a, b) => {
      st.grips = [knobGrip(cv, a, LABS["cathode-ray-em"].a, "加速電圧のつまみ（上下に引く）"), knobGrip(cv, b, LABS["cathode-ray-em"].b, "コイルの電流のつまみ（上下に引く）")];
    },
    "electric-heating": mk([["a", "電源のつまみ（上下に引いて電圧を変える）", 140], ["b", "電熱線（左右に引く：巻き数が多い＝抵抗が大きい）", 160]]),
    "household-circuit": mk([["a", "電線にそって右に引く＝器具をもっとつける"], ["b", "ブレーカー（上下に引いて定格電流を変える）", 140]]),
    "rlc-resonance": mk([["a", "コイル（左右に引いてインダクタンスを変える）", 90, "xy", true], ["b", "コンデンサー（上下に引いて電気容量を変える）", 70, "xy", true]]),
    "electromagnet": mk([["a", "コイル（上下に引いて巻き数を変える）", 140], ["b", "電源のつまみ（上下に引いて電流を変える）", 140]]),
    "dc-motor": mk([["a", "電源のつまみ（上下に引いて電圧を変える）", 140], ["b", "負荷のおもり（下に引く＝重くする）", 120, "-y"]]),
    "spectroscopy": mk([["a", "高い準位（上下に引いて準位の差 ΔE を変える）"], ["b", "放電管（上下に引いて明るさを変える）", 140]]),
    "solar-cell": mk([["a", "太陽（上に引くと雲が晴れ、放射照度が上がる）", 160], ["b", "太陽電池パネル（ドラッグして並べる面積を変える）"]])
  };
  // 要用到場景模型的第二個物理量（其他的在 sim-bench.js）
  LABS["dc-motor"].own = [["コイルの電流 I", "A", (v, load) => motor(v, load).i, 2], ["逆起電力 kω", "V", (v, load) => 0.05 * motor(v, load).w, 2]];
  LABS["cathode-ray-em"].own = [["r から計算した e/m", "×10¹¹ C/kg", beamEstimate, 2], ["電子の速さ", "×10⁶ m/s", v => Math.sqrt(2 * EM * v / 10), 2]];

  for (const [id, cfg] of Object.entries(LABS)) {
    PL.register(id, { build(root) {
      let instrument;
      const api = PL.bench.instrument(root, id, cfg, {
        draw: SC[id], caption: CAP[id], minH: minH[id] || 295,
        input() { if (instrument) instrument.equilibrium = false; },
        attach(st, B) {
          if (id === "electrostatic-induction" || id === "compass-field" || id === "electromagnet") instrument = st;
          if (GRIPS[id]) GRIPS[id](B.cv, st, B.a, B.b, B.c);
        }
      });
      // 老師單格、分鏡及學生主動選的觀察節點都取同一平衡態。
      // 用暫停時的追隨器定位，不讓時鐘前進，也不改自由操作的起始狀態。
      if (instrument) api.teacherFrame = () => { instrument.equilibrium = true; instrument.redraw(); };
      return api;
    } });
  }
})();
