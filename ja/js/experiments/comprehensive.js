/* 第四批互動實驗（上）：力學、轉動與能量實驗。 */
(function () {
  "use strict";
  const PL = window.PhysicsLab, D = PL.draw, TAU = PL.TAU;
  const rad = degree => degree * Math.PI / 180;

  function lab(kind, a, b, output, unit, calc, status, chart) {
    return { kind, a, b, output, unit, calc, status, chart };
  }

  /* 複擺：繞支點的轉動慣量 I = I_c + md²（平行軸定理），木板 m = 2.6 kg */
  const pivotPeriod = (ic, d) => TAU * Math.sqrt((ic + 2.6 * d * d) / (2.6 * 9.8 * d));

  const torsionPeriod = (inertia, kappa) => TAU * Math.sqrt(inertia / kappa);
  // Compare at the same twist even when the arms are at different phases.
  const torsionAt30 = (inertia, kappa) => {
    const torque = kappa * rad(30);
    return { torque, acceleration: torque / inertia };
  };

  const LABS = {
    "motion-sensor": lab("sensor", ["動いた距離", 0.5, 16, 8, "m", 0.1, 1], ["かかった時間", 0.2, 12, 3.2, "s", 0.1, 1], "平均の速度", "m/s", (d, t) => d / t, (d, t, v) => "位置－時間グラフの傾き = " + PL.fmt(v, 2) + " m/s", (x, t) => x / t),
    "reaction-time": lab("reaction", ["車の速さ", 5, 35, 18, "m/s", 0.1, 1], ["反応時間", 0.1, 2, 0.75, "s", 0.01, 2], "空走距離", "m", (v, t) => v * t, (v, t, d) => "ブレーキを踏む前にもう進んだ距離 " + PL.fmt(d, 1) + " m", (x, t) => x * t),
    "lever-machine": lab("lever", ["負荷", 20, 1000, 360, "N", 1, 0], ["力点のうで / 作用点のうで", 0.2, 5, 2.4, "", 0.1, 1], "必要な力", "N", (load, ratio) => load / ratio, (load, ratio, force) => "うでの長さの比 " + PL.fmt(ratio, 1) + "。必要な力は約 " + PL.fmt(force, 0) + " N", (x, ratio) => x / ratio),
    "pulley-system": lab("pulley", ["荷物の重さ", 50, 1200, 480, "N", 1, 0], ["支える糸の本数", 1, 6, 3, "本", 1, 0], "実際に必要な力", "N", (load, segments) => load / segments / 0.82, (load, segments, force) => "摩擦を考えると効率は約 82%。必要な力 " + PL.fmt(force, 0) + " N", (x, segments) => x / segments / 0.82),
    "contact-pressure": lab("pressure", ["垂直に押す力 F", 80, 1400, 640, "N", 1, 0], ["ふれている面積", 2, 500, 80, "cm²", 1, 0], "圧縮", "kPa", (force, area) => force / (area * 1e-4) / 1000, (force, area, p) => "面積が小さいほど圧力は大きい：" + PL.fmt(p, 1) + " kPa", (x, area) => x / (area * 1e-4) / 1000),
    "truss-bridge": lab("truss", ["荷重", 100, 3000, 1200, "N", 10, 0], ["橋の長さ", 2, 20, 8, "m", 0.1, 1], "上弦の中央にかかる力", "N", (load, span) => load * span / 8, (load, span, force) => force > load / 2 / Math.sin(Math.atan(24 / span)) ? "いちばん力がかかるのは上弦の中央：橋の長さが 2 倍なら力も 2 倍" : "橋が短い：いちばん力がかかるのは斜めの部材", (x, span) => x * span / 8),
    "water-rocket": lab("rocket", ["噴射の推力", 10, 900, 260, "N", 1, 0], ["ロケット全体の質量", 0.1, 4, 1.1, "kg", 0.05, 2], "はじめの加速度", "m/s²", (thrust, mass) => Math.max(0, thrust / mass - 9.8),
      (thrust, mass, a) => a > 0 ? "発射時の上向き加速度 " + PL.fmt(a, a >= 100 ? 1 : 3) + " m/s²" : "推力が重力を超えず、発射台にとどまる。",
      (x, mass) => Math.max(0, x / mass - 9.8)),
    "crumple-zone": lab("crumple", ["車の質量", 300, 2200, 1200, "kg", 10, 0], ["止まるまでの時間", 0.03, 1.5, 0.32, "s", 0.01, 2], "衝撃をやわらげる平均の力", "kN", (mass, time) => mass * 14 / time / 1000, (mass, time, force) => "止まるまでの時間を長くすると、平均の力は " + PL.fmt(force, 1) + " kN", (x, time) => x * 14 / time / 1000),
    "skateboard-push": lab("skate", ["押す力がはたらく時間", 0.1, 2, 0.7, "s", 0.01, 2], ["相手の質量", 25, 120, 65, "kg", 1, 0], "相手の速さ", "m/s", (time, mass) => 150 * time / mass, (time, mass) => "2 人が受ける力積は同じ。" + (mass > 60 ? "相手のほうが重く、A より遅い" : mass < 60 ? "相手のほうが軽く、A より速い" : "重さが同じなので、速さも同じ"), (x, mass) => 150 * x / mass),
    "energy-forms": lab("energy", ["入れたエネルギー", 100, 5000, 1800, "J", 10, 0], ["変換効率", 10, 95, 68, "%", 1, 0], "役に立つ出力", "J", (energy, efficiency) => energy * efficiency / 100, (energy, efficiency, out) => "損失 " + PL.fmt(energy - out, 0) + " J の多くは熱や音になる", (x, efficiency) => x * efficiency / 100),
    "simple-machine-efficiency": lab("machine", ["入れた仕事", 100, 4000, 1200, "J", 10, 0], ["摩擦による損失", 0, 45, 18, "%", 1, 0], "役に立つ仕事", "J", (work, loss) => work * (1 - loss / 100), (work, loss, out) => "効率 " + PL.fmt(out / work * 100, 1) + "%。エネルギー全体は保存されている", (x, loss) => x * (1 - loss / 100)),
    "hydroelectric-power": lab("hydro", ["流量 Q", 0.05, 30, 5.5, "m³/s", 0.05, 2], ["落差 h", 2, 180, 42, "m", 1, 0], "出力", "kW", (flow, height) => 1000 * 9.8 * flow * height * 0.82 / 1000, (flow, height, power) => "タービンの効率を 82% とする。出力は約 " + PL.fmt(power, 0) + " kW", (x, height) => 1000 * 9.8 * x * height * 0.82 / 1000),
    "wind-turbine": lab("wind", ["羽根の半径", 0.5, 60, 18, "m", 0.1, 1], ["風速", 2, 28, 10, "m/s", 0.1, 1], "出力", "kW", (radius, speed) => 0.5 * 1.2 * Math.PI * radius * radius * Math.pow(speed, 3) * 0.38 / 1000,
      (radius, speed, power) => "変換率 38%、出力約 " + PL.fmt(power, power >= 100 ? 1 : 3) + " kW",
      (x, speed) => 0.5 * 1.2 * Math.PI * x * x * Math.pow(speed, 3) * 0.38 / 1000),
    "cavendish-balance": lab("cavendish", ["大きい鉛の球の質量", 1, 120, 40, "kg", 1, 0], ["球の中心どうしの距離", 0.05, 1.4, 0.32, "m", 0.01, 2], "ねじれの角", "μrad", (mass, distance) => 0.8 * mass / (distance * distance), (mass, distance, angle) => "とても弱い引力で、約 " + PL.fmt(angle, 2) + " μrad 回る", (x, distance) => 0.8 * x / (distance * distance)),
    "physical-pendulum": lab("pendulum", ["重心のまわりの慣性モーメント I_c", 0.02, 2, 0.3, "kg·m²", 0.01, 2], ["重心までの距離 d", 0.05, 1.5, 0.42, "m", 0.01, 2], "周期 T", "s", pivotPeriod, (inertia, distance, period) => { const best = Math.sqrt(inertia / 2.6); return Math.abs(distance - best) < 0.02 ? "この d でいちばん速くゆれる：d = √(I_c/m)" : distance < best ? "支点が重心に近すぎる：もどす力のモーメントが小さく、ゆっくりゆれる" : "支点が重心から十分遠い：単振り子に近づき、d が大きいほどゆっくり"; }, pivotPeriod),
    "torsion-pendulum": lab("torsion", ["慣性モーメント I", 0.01, 3, 0.48, "kg·m²", 0.01, 2], ["ねじれ定数 κ", 0.02, 5, 0.74, "N·m/rad", 0.01, 2], "周期 T", "s", torsionPeriod,
      (inertia, kappa) => "30°での角加速度の大きさ " + PL.fmt(torsionAt30(inertia, kappa).acceleration, 3) + " rad/s²", torsionPeriod),
    "resonance-phase-lag": lab("phase", ["加える振動数 f", 0.1, 6, 1.4, "Hz", 0.01, 2], ["固有振動数 f₀", 0.2, 6, 2.1, "Hz", 0.01, 2], "位相差", "°", (frequency, natural) => Math.abs(Math.atan2(0.35 * frequency * natural, natural * natural - frequency * frequency) * 180 / Math.PI), (frequency, natural, phase) => "共振に近いと位相差が急に変わる。いまは " + PL.fmt(phase, 0) + "°", (x, natural) => Math.abs(Math.atan2(0.35 * x * natural, natural * natural - x * x) * 180 / Math.PI))
  };

  const label = (ctx, x, y, title, value, color) => PL.apparatus.readoutPill(ctx, x, y, title, value, color, 156);

  /* ---------- 場景共用小工具 ---------- */
  const AP = PL.apparatus;
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const fr = (v, r) => clamp((v - r[1]) / Math.max(1e-9, r[2] - r[1]), 0, 1);
  const isL = () => PL.theme.isLight();
  const noteC = (ctx, col, x, y, w, h) => PL.theme.note(ctx, col, x, y, w, h);
  const TX = (ctx, str, x, y, size, align, color, w) => D.text(ctx, str, x, y, { color: color || PL.col("text"), size: size || 11, align: align || "left", weight: w === 0 ? "400" : "700" });
  const niceCeil = x => { if (!(x > 0)) return 1; const p = Math.pow(10, Math.floor(Math.log10(x))), m = x / p; return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 5 ? 5 : 10) * p; };
  const RT = (ctx, str, x, y, size, color, align, w) => { ctx.save(); ctx.fillStyle = color; ctx.font = (w === 0 ? "" : "700 ") + size + "px 'Segoe UI','Hiragino Sans','Hiragino Kaku Gothic ProN','Yu Gothic UI','Meiryo',system-ui,sans-serif"; ctx.textAlign = align || "center"; ctx.textBaseline = "alphabetic"; ctx.fillText(str, x, y); ctx.restore(); };
  const SC = {};
  /* 把手共用：場景算出物件位置後 pin()（x 不是有限值就藏起來）；反算用的幾何量放在 st.g */
  const pin = (st, i, x, y) => { const h = st.grips && st.grips[i]; if (h) h.place(x, y); };
  const inv = (u, r) => r[1] + clamp(u, 0, 1) * (r[2] - r[1]);
  const at = (cx, cy, r, a0, sp, f) => { const q = a0 + sp * clamp(f, 0, 1); return [cx + Math.cos(q) * r, cy + Math.sin(q) * r]; };
  // (x, y) 繞 (cx, cy) 的角度 → 0–1（從 a0 順時針掃 sp；沒用到的角度從中間切開）
  const ang = (cx, cy, x, y, a0, sp) => { const g = (TAU - sp) / 2; return (((Math.atan2(y - cy, x - cx) - a0 + g) % TAU + TAU) % TAU - g) / sp; };
  const GA = 1.22 * Math.PI, GS = 0.56 * Math.PI;
  // 指針式錶頭 AP.dial：轉軸在 (cx, cy + 0.22r)，指針尖端半徑 0.855r
  const tip = (cx, cy, r, f) => at(cx, cy + r * 0.22, r * 0.855, GA, GS, f);

  /* 筆電螢幕上的小折線圖（固定深色底）：pts 為 [0..1, 0..1] */
  function screenPlot(ctx, scr, pts, o) {
    o = o || {};
    const x0 = scr.x + 14, x1 = scr.x + scr.w - 9, y0 = scr.y + 20, y1 = scr.y + scr.h - 17;
    ctx.save();
    ctx.strokeStyle = "rgba(190,205,225,0.5)"; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(x0, y0 - 4); ctx.lineTo(x0, y1); ctx.lineTo(x1, y1); ctx.stroke();
    ctx.strokeStyle = "rgba(190,205,225,0.12)";
    for (let i = 1; i < 4; i++) { const y = y1 - (y1 - y0) * i / 4; ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x1, y); ctx.stroke(); }
    ctx.strokeStyle = o.color || "rgb(110,226,255)"; ctx.lineWidth = 2.2; ctx.beginPath();
    pts.forEach((p, i) => { const x = x0 + p[0] * (x1 - x0), y = y1 - p[1] * (y1 - y0); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); });
    ctx.stroke();
    if (o.dot) { ctx.fillStyle = "rgb(255,220,110)"; ctx.beginPath(); ctx.arc(x0 + o.dot[0] * (x1 - x0), y1 - o.dot[1] * (y1 - y0), 4, 0, PL.TAU); ctx.fill(); }
    ctx.fillStyle = "rgba(200,214,232,0.85)"; ctx.font = "9px system-ui,sans-serif";
    if (o.xl) { ctx.textAlign = "right"; ctx.fillText(o.xl, x1, y1 + 13); }
    if (o.yl) { ctx.textAlign = "left"; ctx.fillText(o.yl, scr.x + 4, y0 - 6); }
    ctx.restore();
    return { x0, x1, y0, y1 };
  }

  /* 運動感測器：同學從超音波感測器前走開，筆電即時畫出 x–t 圖 */
  SC["motion-sensor"] = k => {
    const { ctx, W, H, a: d, b: T, t, s, c, v } = k;
    const floorY = H * 0.86;
    AP.labRoom(ctx, W, H, floorY, { bench: "none", window: { x: W * 0.5, y: 64 * s, w: Math.min(220 * s, W * 0.26), h: H * 0.34 } });
    AP.woodFloor(ctx, W, H, floorY);
    const tbX = 16 * s, tbW = Math.min(W * 0.32, 250 * s), tbTop = floorY - 70 * s;
    AP.table(ctx, tbX, tbX + tbW, tbTop, floorY, { thick: 10 * s });
    const lw = tbW - 40 * s, lh = Math.min(H * 0.46, Math.max(106, lw * 0.72));
    const scr = AP.laptop(ctx, tbX + 10 * s, tbTop - lh - 2, lw, lh);
    const tau = k.once(T + 0.4), u = clamp(tau / T, 0, 1);
    screenPlot(ctx, scr, [[0, 0], [T / 12, d / 16]], { dot: [u * T / 12, u * d / 16], xl: "t (s)", yl: "x (m)" });
    // On a phone the axes belong to the plot. Put the slope above the
    // laptop and keep the live travel time on a separate, readable display.
    if (scr.w >= 150) D.text(ctx, "傾き = " + PL.fmt(v, 2) + " m/s", scr.x + scr.w - 8, scr.y + 14, { color: "rgb(140,224,255)", size: 10, align: "right", weight: "700" });
    else if (W < 500) TX(ctx, "v = " + PL.fmt(v, 2) + " m/s", 15, 33, 13, "left", c);
    const snX = tbX + tbW - 14 * s, snY = tbTop - 22 * s;
    ctx.fillStyle = "rgb(40,44,52)"; AP.rrPath(ctx, snX - 16 * s, snY - 16 * s, 30 * s, 32 * s, 4 * s); ctx.fill();
    ctx.fillStyle = "rgb(214,180,90)"; ctx.beginPath(); ctx.arc(snX + 10 * s, snY, 11 * s, -Math.PI / 2, Math.PI / 2); ctx.fill();
    AP.cable(ctx, [{ x: snX - 16 * s, y: snY + 8 * s }, { x: scr.x + scr.w + 6 * s, y: tbTop - 6 * s }], "rgb(40,44,52)", 2 * s, 4);
    const x0 = snX + 60 * s, pxPerM = (W - x0 - Math.max(28,40*s)) / 16, px = x0 + u * d * pxPerM, xd = x0 + d * pxPerM;
    k.st.g = { x0, p: pxPerM };
    // 以出發點歸零，Δτ 是往返時間相對起點的變化量（聲速取 343 m/s）。
    const echoX = snX + 19 * s, back = px - 8 * s, yTrack = floorY - 128 * s;
    D.arrow(ctx, echoX, snY - 6 * s, back, snY - 6 * s, { color: "#b87319", width: 2, head: 6 });
    D.arrow(ctx, back, snY + 6 * s, echoX, snY + 6 * s, { color: c, width: 2, head: 6 });
    for (let i = 0; i < 3; i++) {
      const f = (t * 2 + i / 3) % 1, r = f * (back - echoX);
      ctx.strokeStyle = "rgba(217,149,22,0.58)"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(echoX, snY, r, -.32, .32); ctx.stroke();
    }
    D.line(ctx, x0, yTrack, xd, yTrack, PL.col("text-dim"), 1.5, [3, 5]);
    D.line(ctx, x0, yTrack, px, yTrack, c, 3);
    for (const xx of [x0, xd]) D.line(ctx, xx, yTrack - 6 * s, xx, yTrack + 6 * s, c, 2);
    AP.brassDisc(ctx, px, yTrack, 5 * s);
    TX(ctx, "Δx = " + PL.fmt(d * u, 2) + " / " + PL.fmt(d, 2) + " m", x0, yTrack - 12 * s, 12);
    TX(ctx, "Δτ ≈ 2Δx / c = " + PL.fmt(2000 * d * u / 343, 1) + " ms", x0, yTrack - Math.max(34 * s, 25), 11);
    for (let m = 0; m <= 16; m += 4) { const x = x0 + m * pxPerM; ctx.fillStyle = "rgba(246,200,60,0.9)"; ctx.fillRect(x - 1.5 * s, floorY + 2, 3 * s, 12 * s); D.text(ctx, m + " m", x, floorY + Math.max(28,28*s), { color: PL.col("text-dim"), size: 10, align: "center" }); }
    AP.person(ctx, px, floorY, 96 * s, { pose: u < 1 ? "walk" : "stand", phase: t * 7, shirt: "#e0843a", facing: 1 });
    // 終點錐位在走道前緣。抵達後仍看得見，也能從相同刻度拖回。
    const h=Math.max(17,20*s),base=floorY+5,half=.44*h;
    ctx.fillStyle="#df542f";ctx.beginPath();
    ctx.moveTo(xd-half,base);ctx.lineTo(xd,base-h);ctx.lineTo(xd+half,base);ctx.closePath();ctx.fill();
    D.line(ctx,xd-half*.55,base-h*.45,xd+half*.55,base-h*.45,"#fff6e8",2.6);
    D.rect(ctx,xd-half-2,base-1,2*half+4,3,{fill:"#623c29",r:1});
    pin(k.st,0,xd,base-h*.5);
    k.obj(px, floorY - 48 * s);
    const lcdW = Math.max(106, 132 * s);
    AP.lcd(ctx, W - 14 - lcdW, 14, lcdW, Math.max(24, 24 * s), "t = " + PL.fmt(u * T, 1) + " s", { color: "rgb(130,240,170)", align: "center" });
    label(ctx, 20, 18, "平均の速度 v = Δx/Δt", PL.fmt(v, 2) + " m/s", c);
  };

  /* 反應距離：看到路上滾出來的球，腳還沒踩下煞車前車子已經開了一段 */
  SC["reaction-time"] = k => {
    const { ctx, W, H, a: vv, b: tr, t, s, c, v: d } = k;
    const gy = H * 0.66;
    AP.outdoor(ctx, W, H, gy, { t, city: true, hills: false, ground: "grass", sunX: W * 0.55 });
    const roadY = gy + 6 * s, roadH = H * 0.24;
    AP.road(ctx, 0, W, roadY, roadH, { laneAt: 0.55 });
    for (let i = 0; i < 6; i++) AP.tree(ctx, 30 * s + i * W / 6, gy + 2, (46 + (i % 3) * 10) * s, 11 + i);
    // 與停車總距離的讀數一致，煞車減速度 μg，反應期間仍以原速行駛。
    const tSee = 0.6, tBrake = tSee + tr, brakeT = vv / (0.7 * 9.8), tau = k.once(tBrake + brakeT + 0.5);
    const pxPerM = (W - 118 * s) / Math.max(32, vv * (tSee + 2 + brakeT / 2));
    const x0 = 40 * s, cl = 64 * s, vpx = vv * pxPerM;
    const P1 = x0 + vpx * tSee, P2 = P1 + vpx * tr;
    let x;
    if (tau < tBrake) x = x0 + vpx * tau;
    else { const tb = Math.min(tau - tBrake, brakeT); x = P2 + vpx * (tb - tb * tb / (2 * brakeT)); }
    const carY = roadY + roadH * 0.78;
    ctx.fillStyle = "rgba(246,170,60,0.22)"; ctx.fillRect(P1 + cl / 2, roadY + 4 * s, P2 - P1, roadH - 8 * s);
    // 車速表指針（踩油門）與反應區的右端（踩下煞車的位置）
    const P3 = P2 + vpx * brakeT / 2, run = P1 + cl / 2, slow = P2 + cl / 2, end = P3 + cl / 2;
    ctx.fillStyle = "rgba(213,69,41,0.21)"; ctx.fillRect(slow, roadY + 4 * s, end - slow, roadH - 8 * s);
    D.line(ctx, run, roadY + 3, run, roadY + roadH, "#edab28", 2, [4, 3]);
    D.line(ctx, slow, roadY + 3, slow, roadY + roadH, "#d94f3b", 2, [4, 3]);
    D.line(ctx, end, roadY + 3, end, roadY + roadH, PL.col("text"), 2);
    for (const [x1, x2, col, name] of [[run,slow,"#edab28","空走距離"],[slow,end,"#d94f3b","制動距離"]]) {
      const y = roadY + roadH + 10 * s;
      D.arrow(ctx, x1, y, x2, y, { color: col, width: 3, head: Math.min(8, (x2 - x1) / 2) });
      if (H - y >= 18 && x2 - x1 > D.labelWidth(ctx, name, 11, "700") + 8) TX(ctx, name, (x1 + x2) / 2, y + 14, 11, "center");
    }
    const gap = Math.max(17, 23 * s);
    TX(ctx, "空走距離 v·t = " + PL.fmt(d, 1) + " m", 20, H * .295, 13, "left", "#ba7704");
    TX(ctx, "制動距離 v²/(2μg) = " + PL.fmt(vv * brakeT / 2, 1) + " m", 20, H * .295 + gap, 13, "left", "#c94532");
    TX(ctx, "μ = 0.70", 20, H * .295 + 2 * gap, 11);
    const gaugeR = Math.max(32, 34 * s), dialX = W - Math.max(60, 64 * s), dialY = 48 + gaugeR;
    k.st.g = { dx: dialX, dy: dialY + .22 * gaugeR, P1: run, v: vpx };
    pin(k.st, 0, ...tip(dialX, dialY, gaugeR, vv / 40)); pin(k.st, 1, slow, roadY + 16 * s);
    AP.dial(ctx, dialX, dialY, gaugeR, vv / 40, { max: 40, unit: "m/s", majors: 4 });
    const bx = P2 + vpx * brakeT / 2 + cl * 0.9, bph = clamp((tau - 0.2) / 0.8, 0, 1);
    { const by = roadY + roadH * (0.05 + 0.5 * bph) - Math.abs(Math.sin(bph * 9)) * 16 * s * (1 - bph); AP.sportBall(ctx, bx, by, 9 * s, "rubber", tau * 6); }
    AP.car(ctx, x, carY, cl, { color: "#2f7fd8", facing: 1, roll: x / (cl * 0.1), brake: tau >= tBrake });
    k.obj(x, carY - cl * 0.15);
    if (tau >= tSee) {
      const yb = roadY + roadH - 3 * s;
      D.line(ctx, run, yb, x + cl / 2, yb, "#fffcdf", 3);
      const xt = clamp(x, 102, W - 102);
      if (tau < tBrake) D.text(ctx, "！ 見えた……（反応中 " + PL.fmt(tau - tSee, 2) + " s）", xt, roadY - 14 * s, { color: "#e0473c", size: 11.5, align: "center", weight: "700" });
      else if (tau < tBrake + 0.6) D.text(ctx, "ブレーキ！", xt, roadY - 14 * s, { color: "#e0473c", size: 12, align: "center", weight: "700" });
    }
    AP.lcd(ctx, dialX - 46, 12, 92, 24, PL.fmt(vv * 3.6, 0) + " km/h", { color: "rgb(255,180,90)", align: "center" });
    label(ctx, 20, 18, "停止距離", PL.fmt(d + vv * brakeT / 2, 1) + " m", c);
  };

  /* 槓桿：用長木桿撬大石頭，支點越靠近石頭越省力 */
  SC["lever-machine"] = k => {
    const { ctx, W, H, a: load, b: ratio, t, s, c, v: F, cfg } = k;
    const gy = H * 0.84;
    AP.outdoor(ctx, W, H, gy, { t, hills: true });
    const x0 = W * 0.12, x1 = W * 0.84, Lt = x1 - x0, xf = x0 + Lt / (1 + ratio);
    const ph = 96 * s, beamY = gy - ph * 0.44;
    const rk = 34 * s;
    k.st.g = { L: Lt, x0 }; pin(k.st, 0, xf, beamY - 2 * s);   // 把墊在木桿下的石頭（支點）左右挪
    ctx.fillStyle = isL() ? "rgb(150,140,128)" : "rgb(80,76,70)";
    ctx.beginPath(); ctx.moveTo(xf - rk, gy); ctx.quadraticCurveTo(xf - rk * 0.6, beamY + 2, xf, beamY + 4); ctx.quadraticCurveTo(xf + rk * 0.6, beamY + 2, xf + rk, gy); ctx.closePath(); ctx.fill();
    const br = (18 + 42 * Math.sqrt(fr(load, cfg.a))) * s;
    const g = ctx.createRadialGradient(x0 + br * 0.2 - br * 0.3, beamY - br * 0.9, br * 0.2, x0 + br * 0.2, beamY - br * 0.6, br * 1.1);
    g.addColorStop(0, isL() ? "rgb(190,184,176)" : "rgb(120,116,110)"); g.addColorStop(1, isL() ? "rgb(110,104,96)" : "rgb(60,58,54)");
    ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(x0 + br * 0.2, beamY - br * 0.62, br * 1.1, br * 0.72, 0, 0, PL.TAU); ctx.fill();
    ctx.fillStyle = isL() ? "rgb(170,120,70)" : "rgb(110,78,46)"; ctx.fillRect(x0 - 16 * s, beamY - 5 * s, Lt + 26 * s, 10 * s);
    ctx.strokeStyle = "rgba(60,36,14,0.6)"; ctx.lineWidth = 1; ctx.strokeRect(x0 - 16 * s, beamY - 5 * s, Lt + 26 * s, 10 * s);
    AP.person(ctx, x1 + 14 * s, gy, ph, { shirt: "#3f7fcf", facing: -1 });
    // 相同的力用相同箭長，作用線與下方力臂兩端重合。
    const scale = Math.min(132 * s, H * .32) / Math.max(load, F), headY = beamY - 8 * s;
    for (const [x, force, color, name] of [[x0, load, "#2f7fd8", "荷物 "], [x1, F, "#e0473c", "F = "]]) {
      D.arrow(ctx, x, headY - force * scale, x, headY, { color, width: 3, head: 9 });
      TX(ctx, name + PL.fmt(force, 0) + " N", x + (x === x0 ? 9 : -9), headY - force * scale - 10 * s, 12, x === x0 ? "left" : "right", color);
      D.line(ctx, x, beamY + 6 * s, x, gy + 20 * s, color, 1.5, [3, 4]);
    }
    AP.brassDisc(ctx, xf, beamY + 9 * s, 6 * s);
    for (let i = 0; i <= 20; i++) {
      const x = x0 + i * Lt / 20;
      D.line(ctx, x, beamY - 4 * s, x, beamY + (i % 5 ? 0 : 4 * s), "#fcebc1", 1.3);
    }
    const yb = gy + 18 * s;
    D.arrow(ctx, xf, yb, x0, yb, { color: "#2f7fd8", width: 2, head: 7 }); D.arrow(ctx, xf, yb, x1, yb, { color: "#e0473c", width: 2, head: 7 });
    D.text(ctx, "作用点のうで", (x0 + xf) / 2, yb + 16 * s, { color: "#2f7fd8", size: 11, align: "center", weight: "700" });
    D.text(ctx, "力点のうで（" + PL.fmt(ratio, 1) + " 倍）", Math.min(W - 58, (xf + x1) / 2), yb + 16 * s, { color: "#e0473c", size: 11, align: "center", weight: "700" });
    D.text(ctx, "支点", xf, beamY + 31 * s, { color: "#fff", size: 11, align: "center", weight: "700" });
    D.text(ctx, "F × 力点のうで = 荷物 × 作用点のうで", W - 18 * s, 44 * s, { color: PL.col("text"), size: 12.5, align: "right", weight: "700" });
    label(ctx, 20, 18, "必要な力", PL.fmt(F, 0) + " N", c);
  };

  /* 滑輪組：天花板吊著動滑輪組，支撐繩段越多越省力 */
  SC["pulley-system"] = k => {
    const { ctx, W, H, a: load, b: seg, t, s, c, v: F, cfg } = k;
    const floorY = H * 0.9;
    AP.labRoom(ctx, W, H, floorY, { bench: "none" });
    AP.concreteFloor(ctx, W, H, floorY);
    const compact = W < 660;
    const n = Math.max(1, Math.round(seg)), beamY = 34 * s, cx = W * (compact ? .255 : .42);
    AP.ceilingBeam(ctx, 0, W, beamY, 26 * s);
    // 沿一條連續的繩子排出各輪。奇數段時固定端在動滑輪架，偶數段在梁上。
    const pr = 15 * s, upY = beamY + 44 * s, pos = i => cx + (i - (n - 1) / 2) * 2 * pr;
    const lift = k.st.pull != null ? k.st.pull : k.once(4) / 4 * 30 * s;
    const rise = .6 * lift, cw = (40 + 50 * Math.sqrt(fr(load, cfg.a))) * s;
    k.cv.state = { pullLift: lift, scale: s };
    const loadTop = floorY - cw * .85 - 30 * s - rise, lowY = loadTop - 39 * s;
    const anchor = n % 2 ? lowY + pr + 4 * s : beamY + 14 * s;
    AP.steel(ctx, pos(0) - 12 * s, lowY + pr + 2 * s, (n - 1) * 2 * pr + 24 * s, 7 * s, 10);
    for (let i = 0; i < n; i++) {
      const x = pos(i), fixed = (n - i) % 2 === 1, y = fixed ? upY : lowY;
      AP.cord(ctx, x, !i && !fixed ? anchor : upY, x, !i && fixed ? anchor : lowY);
      AP.steel(ctx, x + pr - 3 * s, fixed ? beamY + 12 * s : lowY, 6 * s, fixed ? upY - beamY - 12 * s : pr + 7 * s, 6);
      AP.pulley(ctx, x + pr, y, pr - 1.2);
      ctx.strokeStyle = isL() ? "#79562b" : "#e3bc81"; ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.arc(x + pr, y, pr, Math.PI, fixed ? TAU : 0, !fixed); ctx.stroke();
      const my = (lowY + upY) / 2;
      D.arrow(ctx, x, my + 10 * s, x, my - 10 * s, { color: c, width: 2, head: 6 });
    }
    AP.brassDisc(ctx, pos(0), anchor, 5 * s);
    AP.cord(ctx, cx, lowY + pr + 8 * s, cx, loadTop);
    AP.crate(ctx, cx, loadTop + cw * .85, cw, cw * .85, { label: PL.fmt(load, 0) + " N" });
    k.obj(cx, loadTop + cw * .42);
    const freeX = pos(n), h0 = floorY - 150 * s, handY = h0 + n * rise;
    k.st.g = { h0, n, s }; pin(k.st, 0, freeX, handY);
    AP.cord(ctx, freeX, upY, freeX, handY);
    D.line(ctx, freeX + 16 * s, h0, freeX + 16 * s, h0 + n * 18 * s, c, 1.6);
    for (let i = 0; i <= n; i++) D.line(ctx, freeX + 11 * s, h0 + i * 18 * s, freeX + 21 * s, h0 + i * 18 * s, c, 1.6);
    ctx.fillStyle = "#119988"; AP.rrPath(ctx, freeX - 6 * s, handY - 13 * s, 12 * s, 26 * s, 4 * s); ctx.fill();
    AP.brassDisc(ctx, freeX, handY, 3 * s);
    D.arrow(ctx, freeX + 34 * s, handY - 16 * s, freeX + 34 * s, handY + 16 * s, { color: "#e0473c", width: 3, label: "F", lsize: 12 });
    if (compact) {
      const x = W * .75, y = .39 * H;
      AP.infoCard(ctx, x - 79, y - 28, 158, 112);
      TX(ctx, "n = " + n + "    η = 82%", x, y - 5, 12, "center", c);
      TX(ctx, "F = W / (nη)", x, y + 16, 12, "center");
      TX(ctx, "F = " + PL.fmt(F, 1) + " N", x, y + 37, 13, "center", "#e0473c");
      D.line(ctx, x - 63, y + 49, x + 63, y + 49, PL.col("border"), 1.2);
      TX(ctx, "Δs = " + n + " × Δh", x, y + 70, 12, "center");
    } else {
      TX(ctx, n + " 本の糸でいっしょに荷物を支える", W - 18 * s, H * .41, 12, "right", c);
      TX(ctx, "η = 82%   F = W/(nη)", W - 18 * s, H * .41 + 22 * s, 11, "right");
      TX(ctx, "Δs = " + n + " × Δh", W - 18 * s, H * .41 + 44 * s, 12, "right");
      label(ctx, 20, 60 * s, "実際に必要な力", PL.fmt(F, 0) + " N", c);
    }
  };

  /* 壓力：同一個人穿高跟鞋、雪靴或雪鞋站在雪地上，剖面看得到陷進去多深 */
  SC["contact-pressure"] = k => {
    const { ctx, W, H, a: F, b: A, t, s, c, v: p, cfg } = k;
    const L = isL(), gy = H * 0.6, cx = W * 0.4;
    AP.outdoor(ctx, W, H, gy, { t, hills: true, ground: "none", sunX: W * 0.66 });
    const dep = clamp(3 * Math.log2(Math.max(1, p / 2)), 0, 30), dp = dep * 2.6 * s, fw = (10 + 96 * Math.sqrt(fr(A, cfg.b))) * s;
    const g = ctx.createLinearGradient(0, gy, 0, H);
    g.addColorStop(0, L ? "#fdfeff" : "#cfd8e3"); g.addColorStop(1, L ? "#cfdeec" : "#7e8c9e");
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(cx - fw / 2 - 12 * s, gy);
    ctx.quadraticCurveTo(cx - fw / 2, gy, cx - fw / 2, gy + dp); ctx.lineTo(cx + fw / 2, gy + dp); ctx.quadraticCurveTo(cx + fw / 2, gy, cx + fw / 2 + 12 * s, gy);
    ctx.lineTo(W, gy); ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.closePath(); ctx.fill();
    noteC(ctx, L ? "#eaf1f8" : "#a4b0bf", 0, gy, W, H - gy);
    ctx.strokeStyle = L ? "rgba(110,140,180,0.22)" : "rgba(40,56,80,0.3)"; ctx.lineWidth = 1;
    for (let i = 1; i < 5; i++) { const y = gy + i * 18 * s + 20 * s; ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(cx - fw / 2 - 4, y); ctx.moveTo(cx + fw / 2 + 4, y); ctx.lineTo(W, y); ctx.stroke(); }
    const hg = ctx.createLinearGradient(0, gy, 0, gy + dp + 4 * s); hg.addColorStop(0, L ? "rgba(170,196,226,0.55)" : "rgba(70,90,120,0.6)"); hg.addColorStop(1, L ? "rgba(120,150,190,0.8)" : "rgba(40,56,80,0.8)");
    ctx.fillStyle = hg; ctx.fillRect(cx - fw / 2, gy, fw, dp + 3 * s);
    ctx.fillStyle = L ? "#ffffff" : "#dde4ec";
    [-1, 1].forEach(sd => { ctx.beginPath(); ctx.ellipse(cx + sd * (fw / 2 + 10 * s), gy - 1, 12 * s, 4 * s + dp * 0.08, 0, Math.PI, 0); ctx.fill(); });
    const ph = (96 + 56 * fr(F, cfg.a)) * s, footY = gy + dp;
    // 人越高大體重越大（上下拖頭）；鞋底寬度就是接觸面積（左右拖鞋緣）
    k.st.g = { f: footY, s, cx }; pin(k.st, 0, cx, footY - ph * 0.93); pin(k.st, 1, cx + fw / 2, footY - 4 * s);
    AP.person(ctx, cx, footY, ph, { shirt: "#e0473c", facing: 1 });
    if (F > 700) { const bs = (0.18 + 0.16 * fr(F, [0, 700, 1400])) * ph; ctx.fillStyle = "rgb(62,100,150)"; AP.rrPath(ctx, cx - ph * 0.1 - bs * 0.62, footY - ph * 0.78, bs * 0.62, bs, 5); ctx.fill(); }
    const kind = A < 20 ? 0 : A < 150 ? 1 : 2;
    if (kind === 0) { ctx.fillStyle = "rgb(170,30,40)"; ctx.fillRect(cx - fw / 2, footY - 5 * s, fw, 5 * s); ctx.fillRect(cx - fw / 2 - 1, footY - 14 * s, 3 * s, 14 * s); }
    else if (kind === 1) { ctx.fillStyle = "rgb(96,66,40)"; AP.rrPath(ctx, cx - fw / 2, footY - 13 * s, fw, 17 * s, 4 * s); ctx.fill(); }
    else { ctx.strokeStyle = "rgb(60,90,140)"; ctx.lineWidth = 3 * s; ctx.beginPath(); ctx.ellipse(cx, footY - 3 * s, fw / 2, 5 * s, 0, 0, PL.TAU); ctx.stroke(); ctx.lineWidth = 1; for (let x = -fw / 2 + 8 * s; x < fw / 2; x += 8 * s) { ctx.beginPath(); ctx.moveTo(cx + x, footY - 7 * s); ctx.lineTo(cx + x, footY + 1 * s); ctx.stroke(); } }
    const ax = cx + fw / 2 + 30 * s;
    if (dp > 6 * s) { D.arrow(ctx, ax, gy, ax, gy + dp, { color: "#2f7fd8", width: 2, head: 6 }); D.arrow(ctx, ax, gy + dp, ax, gy, { color: "#2f7fd8", width: 2, head: 6 }); }
    // 雪的材料常數未知，凹陷只表達趨勢，右側俯視圖才是按面積比例畫的接觸板。
    TX(ctx, "沈み込みの模式図", ax + 8 * s, gy + dp / 2 + 4, 11);
    const size = 120 * s, side = size * Math.sqrt(A / 500), ox = W * .79, oy = H * .34;
    ctx.save(); ctx.strokeStyle = PL.col("text-dim"); ctx.lineWidth = 1.5;
    ctx.setLineDash([4, 4]); ctx.strokeRect(ox - size / 2, oy - size / 2, size, size);
    ctx.setLineDash([]); ctx.fillStyle = "rgba(27,116,200,.34)"; ctx.strokeStyle = "#207ac1";
    ctx.fillRect(ox - side / 2, oy - side / 2, side, side);
    ctx.strokeRect(ox - side / 2, oy - side / 2, side, side); ctx.restore();
    TX(ctx, "A = " + PL.fmt(A, 0) + " cm²", ox, oy + size / 2 + 21 * s, 12, "center");
    const fx = cx - ph * .5, fy = footY - ph * 1.08;
    D.arrow(ctx, fx, fy, fx, fy + F * .075 * s, { color: "#e0473c", width: 3 });
    TX(ctx, "F = " + PL.fmt(F, 0) + " N", fx - 8, fy + 10, 11, "right", "#e0473c");
    const shoe = ["ハイヒール", "スノーブーツ", "スノーシュー（かんじき）"][kind];
    const title = "はいているもの：" + shoe + (W < 540 ? " · A = " : "、ふれている面積 ") + PL.fmt(A, 0) + " cm²";
    D.text(ctx, title, W / 2, H - Math.max(12, 16 * s), { size: 12, weight: "700", color: PL.col("text"), align: "center", maxWidth: W - 28 });
    TX(ctx, "P = F / A", W - 18 * s, 44 * s, 13, "right");
    label(ctx, 20, 18, "圧力 P", PL.fmt(p, 1) + " kPa", c);
  };

  /* 桁架橋：冰棒棍橋樑架在兩張桌子之間，中央吊重物，受壓紅、受拉藍 */
  /*
   * 動態：t = 0 時手托著砝碼，橋還沒受力；按播放放手，橋面先往下沉、上下振動幾次再停在
   * 撓度 sag 的位置（阻尼彈簧追隨器，木頭結構阻尼小，所以多晃幾下）。
   * 桿件的受力顏色跟著「此刻」的撓度深淺變化：彈性結構的內力正比於變形量，
   * 往下沉得最深的那一瞬間桿件受力最大，比靜止時還大——這就是動載重比靜載重危險的原因。
   * 把手：直接把砝碼往下拉再放手；或拖右邊的桌子改變橋跨。
   */
  SC["truss-bridge"] = k => {
    const { ctx, W, H, a: load, b: span, t, s, c, v: fmax, cfg, st } = k;
    const floorY = H * 0.94;
    AP.labRoom(ctx, W, H, floorY, { bench: "none" });
    AP.woodFloor(ctx, W, H, floorY);
    const Lb = 100 * s + (W - 220 * s) * fr(span, cfg.b), bx0 = W / 2 - Lb / 2, bx1 = W / 2 + Lb / 2;
    // 桁架高 2 m，和橋跨用同一個比例尺畫：橋跨 2 m 時高度和跨度一樣長，斜桿的角度才是真的
    const tTop = H * (W < 600 ? .56 : .5), n = 6, hT = 2 * Lb / span;
    AP.table(ctx, bx0 - 120 * s, bx0 + 20 * s, tTop, floorY, { thick: 12 * s });
    AP.table(ctx, bx1 - 20 * s, bx1 + 120 * s, tTop, floorY, { thick: 12 * s });
    /*
     * 每根桿件真正的受力（載重掛在正中央、兩端簡支，桁架高 h = 2 m）：
     *   弦桿：對對面的節點取力矩，F = (P/2)·x ÷ h，x 是節點到最近支座的距離，越靠中央越大
     *   斜桿：鉛直分力要撐住 P/2，每一根都一樣大，(P/2) ÷ sin α
     */
    const chord = u => load / 2 * Math.min(u, 1 - u) * span / 2, web = load / 2 / Math.sin(Math.atan(24 / span));
    const k1 = clamp(fmax / 6000, 0, 1), target = k1 * 16 * s;
    if (!st.sagF) st.sagF = PL.motion.follower(0, { omega: 12, zeta: 0.1 });
    const F = st.sagF;
    let sag;
    if (st.fresh && !st.grabbed) { F.value = 0; F.vel = 0; F.target = target; sag = 0; }
    else if (st.grabbed) { F.target = target; sag = F.value; }
    else sag = Math.max(0, F.update(target, st.dt, st.running));
    // 受力比例：此刻撓度 ÷ 靜止撓度（振動的最低點會超過 1）
    const ratio = target > 1e-6 ? clamp(sag / target, 0, 1.8) : 0;
    k.cv.state = { sag, scale: s };
    // 橋面往「下」沉：中央節點的 y 增加
    const bot = i => ({ x: bx0 + Lb * i / n, y: tTop - 2 + sag * Math.sin(Math.PI * i / n) });
    const top = i => ({ x: bx0 + Lb * (i + 0.5) / n, y: tTop - 2 - hT + sag * Math.sin(Math.PI * (i + 0.5) / n) });
    const stick = (p, q, col, w) => { ctx.strokeStyle = "rgb(120,84,40)"; ctx.lineWidth = w + 2; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.stroke(); ctx.strokeStyle = col; ctx.lineWidth = w; ctx.stroke(); };
    const cm = (a, tint) => `rgb(${Math.round(226 + (tint[0] - 226) * a)},${Math.round(196 + (tint[1] - 196) * a)},${Math.round(140 + (tint[2] - 140) * a)})`;
    for (let i = 0; i < n; i++) {
      const q = f => Math.min(1, Math.sqrt(f / 4500) * ratio), w = q(web);
      stick(bot(i), bot(i + 1), cm(q(chord((i + 0.5) / n)), [60, 110, 220]), 4 * s);
      stick(bot(i), top(i), cm(w, i < n / 2 ? [220, 60, 50] : [60, 110, 220]), 3 * s);
      stick(top(i), bot(i + 1), cm(w, i < n / 2 ? [60, 110, 220] : [220, 60, 50]), 3 * s);
      if (i < n - 1) stick(top(i), top(i + 1), cm(q(chord((i + 1) / n)), [220, 60, 50]), 4 * s);
    }
    for (let i = 0; i < n; i++) AP.brassDisc(ctx, top(i).x, top(i).y, 2.7 * s);
    for (const x of [bx0, bx1]) {
      AP.steel(ctx, x - 11 * s, tTop - 4 * s, 22 * s, 7 * s, 5);
      AP.brassDisc(ctx, x, tTop - 3 * s, 5 * s);
      if (ratio > 0) D.arrow(ctx, x, tTop + ratio * 42 * s, x, tTop + 4 * s, { color: c, width: 2.4, head: 7 });
    }
    for (let i = 0; i <= n; i++) AP.brassDisc(ctx, bot(i).x, bot(i).y, 2.4 * s);
    const mid = bot(n / 2), ww = (20 + 30 * Math.sqrt(fr(load, cfg.a))) * s;
    AP.cord(ctx, mid.x, mid.y, mid.x, mid.y + 40 * s);
    AP.weight(ctx, mid.x, mid.y + 46 * s, ww, ww * 0.8, null);
    const plateY = mid.y + 46 * s + ww * .4;
    D.line(ctx, mid.x - ww / 2, plateY, mid.x - ww / 2 - 10, plateY, PL.col("text-dim"), 1.5);
    TX(ctx, PL.fmt(load, 0) + " N", mid.x - ww / 2 - 15, plateY + 4, 12, "right");
    if (st.fresh && !st.grabbed) {
      AP.hand(ctx, mid.x, mid.y + 46 * s + ww * 0.8 + 2, 1, 0.9 * s, { ang: -Math.PI / 2 });
      if (W >= 560) D.text(ctx, "手でおもりを支えている · 再生を押すと手をはなす", mid.x + ww / 2 + 18, plateY + 5, { color: PL.col("text-dim"), size: 11 });
    }
    // Grab the wood on the right, not the load. At short spans the outer
    // end of the board is free. The long-span stop stays inside the canvas.
    const zoom = k.cv.zoom || 1, inset = Math.max(26, 26 / zoom);
    const start = W / 2 + Math.max(110 * s - inset, 49 / zoom);
    const travel = W - inset - start;
    st.geo = { base: tTop - 2, off: 46 * s + ww * 0.4, max: target * 2.5 + 14 * s, start, travel };
    if (st.grips) {
      st.grips[0].place(mid.x, plateY);
      st.grips[1].place(start + travel * fr(span, cfg.b), tTop + 6 * s);
    }
    // 砝碼尚由手托住時，標成靜載預測，與播放後的瞬間受力顏色區分。
    const bw = W * .21, bx = W - 20 * s, by = Math.max(18, 32 * s);
    for (const [i, value, col, name] of [[0, fmax, "#d45040", "上弦材"], [1, web, "#337bcb", "斜材"]]) {
      const y = by + i * Math.max(19, 25 * s);
      D.line(ctx, bx - bw, y, bx, y, "rgba(134,143,155,.26)", 8 * s);
      D.line(ctx, bx - bw, y, bx - bw + bw * value / Math.max(fmax, web), y, col, 8 * s);
      TX(ctx, name + "   " + PL.fmt(value, 0) + " N", bx - bw - 10 * s, y + 4, 11, "right");
    }
    TX(ctx, "静荷重の予測", bx, by + Math.max(40, 52 * s), 11, "right");
    TX(ctx, "赤は圧縮　青は引張", 16, W < 500 ? 30 : Math.max(77, 89 * s), 11);
    D.arrow(ctx, bx0, tTop + 28 * s, bx1, tTop + 28 * s, { color: PL.col("text-dim"), width: 1.4, head: 6 });
    D.arrow(ctx, bx1, tTop + 28 * s, bx0, tTop + 28 * s, { color: PL.col("text-dim"), width: 1.4, head: 6 });
    // 標示放在吊繩左側：橋面下沉時砝碼和吊繩會經過正中央
    D.text(ctx, "橋の長さ " + PL.fmt(span, 1) + " m、トラスの高さ 2 m", W / 2, tTop - hT - 22 * s, { color: PL.col("text"), size: 11, align: "center", weight: "700" });
    label(ctx, 20, 18, "上弦の中央にかかる力", PL.fmt(fmax, 0) + " N", c);
  };

  /* 水火箭：操場上的寶特瓶火箭，推力大、質量小就飛得猛 */
  SC["water-rocket"] = k => {
    const { ctx, W, H, a: Fth, b: m, t, s, c, v: acc, cfg } = k;
    const gy = H * 0.86;
    AP.outdoor(ctx, W, H, gy, { t, hills: true, ground: "field", sunX: W*.34, sunY: gy*.30 });
    const rx = W * 0.44, t0 = 1, burn = 0.35;
    // 以初始質量作定推力近似；熄火後只受重力。長航程等比例縮時以保留最高點。
    const v1 = acc * burn, h1 = .5 * v1 * burn, peak = h1 + v1 * v1 / 19.6;
    const flightTime = (v1 + Math.sqrt(v1 * v1 + 19.6 * h1)) / 9.8;
    const coast = Math.min(3.6, flightTime), tau = k.once(t0 + burn + coast + .4);
    const powered = clamp(tau - t0, 0, burn), coastT = clamp(tau - t0 - burn, 0, coast) * (flightTime / (coast || 1));
    const altitude = Math.max(0, .5 * acc * powered * powered + v1 * coastT - 4.9 * coastT * coastT);
    const fraction = altitude / Math.max(.8, peak), y = fraction * (gy - 211 * s);
    const base = gy - 20 * s - y, bw = 16 * s, bh = 64 * s;
    AP.steel(ctx, rx - 40 * s, gy - 6 * s, 80 * s, 6 * s, -8);
    ctx.strokeStyle = "rgb(120,128,140)"; ctx.lineWidth = 3 * s;
    [-1, 1].forEach(sd => { ctx.beginPath(); ctx.moveTo(rx + sd * 30 * s, gy - 4 * s); ctx.lineTo(rx + sd * 8 * s, gy - 30 * s); ctx.stroke(); });
    const dialR = Math.max(30, 28 * s), dx = rx + Math.max(102, 140 * s), dy = gy - dialR - 10;
    AP.cable(ctx, [{ x: rx, y: gy - 10 * s }, { x: rx + 60 * s, y: gy - 4 * s }, { x: dx - .8 * dialR, y: dy + .5 * dialR }], "rgb(40,120,70)", 3 * s, 6);
    AP.dial(ctx, dx, dy, dialR, Fth / 900, { unit: "N", max: 900, majors: 3 });
    const thrusting = tau > t0 && tau < t0 + burn;
    if (thrusting) { for (let i = 0; i < 10; i++) { ctx.fillStyle = i % 2 ? "rgba(140,196,255,0.6)" : "rgba(220,240,255,0.7)"; ctx.beginPath(); ctx.ellipse(rx + (i % 3 - 1) * 3 * s, base + 10 * s + i * 8 * s * (0.6 + fr(Fth, cfg.a)), (3 + i * 2) * s, 5 * s, 0, 0, PL.TAU); ctx.fill(); } }
    const wl = clamp((m - 0.1) / 3.9, 0, 1) * (1 - powered / burn);
    k.cv.state = { y, wl, thrusting, scale: s, fraction };
    // 打氣到多少壓力（轉錶針）、瓶裡裝多少水（拖水面）；水面把手只在發射前出現
    k.st.g = { dx, dy: dy + .22 * dialR, base, bh };
    pin(k.st, 0, ...tip(dx, dy, dialR, Fth / 900)); pin(k.st, 1, rx, tau <= t0 ? base - bh * wl : NaN);
    const g = ctx.createLinearGradient(rx - bw, 0, rx + bw, 0);
    g.addColorStop(0, "rgba(160,200,235,0.8)"); g.addColorStop(0.3, "rgba(230,244,252,0.92)"); g.addColorStop(1, "rgba(140,180,215,0.8)");
    ctx.fillStyle = g; AP.rrPath(ctx, rx - bw, base - bh, bw * 2, bh, 10 * s); ctx.fill();
    if (wl > 0) {
      ctx.save(); ctx.clip();
      ctx.fillStyle = "rgba(51,132,216,0.67)"; ctx.fillRect(rx - bw + 2, base - bh * wl, bw * 2 - 4, bh * wl);
      ctx.restore();
    }
    for (let i = 1; i < 8; i++) D.line(ctx, rx - bw, base - i * bh / 8, rx - bw + (i % 2 ? 5 : 9) * s, base - i * bh / 8, "#41617e", 1);
    ctx.fillStyle = "rgb(230,70,60)"; ctx.beginPath(); ctx.moveTo(rx - bw + 2, base - bh + 4); ctx.quadraticCurveTo(rx - 8 * s, base - bh - 14 * s, rx, base - bh - 30 * s); ctx.quadraticCurveTo(rx + 8 * s, base - bh - 14 * s, rx + bw - 2, base - bh + 4); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "rgb(250,150,70)"; [-1, 1].forEach(sd => { ctx.beginPath(); ctx.moveTo(rx + sd * bw, base - 26 * s); ctx.lineTo(rx + sd * (bw + 14 * s), base + 2 * s); ctx.lineTo(rx + sd * bw, base); ctx.closePath(); ctx.fill(); });
    ctx.fillStyle = "rgb(60,64,72)"; ctx.fillRect(rx - 5 * s, base, 10 * s, 6 * s);
    k.obj(rx, base - bh * 0.5);
    // 這裡畫的是噴射開始時的受力。底座只能向上推，不會把火箭拉回去。
    const weight = m * 9.8, support = Math.max(0, weight - Fth);
    if (acc <= 0) D.text(ctx, "台からの垂直抗力 " + PL.fmt(support, 2) + " N", rx + 15, gy - 168 * s, { color: PL.col("text"), size: 12.5, align: "center", weight: "700" });
    else if (tau < t0) D.text(ctx, "空気を入れて加圧中…", rx, gy - 148 * s, { color: PL.col("text"), size: 11.5, align: "center", weight: "700" });
    const forceScale = 100 * s / Math.max(Fth, weight), ox = W * .15, oy = H * .54;
    AP.brassDisc(ctx, ox, oy, 6 * s);
    D.arrow(ctx, ox, oy, ox, oy - Fth * forceScale, { color: "#07857f", head: 8, width: 3 });
    D.arrow(ctx, ox, oy, ox, oy + weight * forceScale, { color: "#d95428", head: 8, width: 3 });
    if (support > 0) {
      const nx = ox - 30 * s, length = support * forceScale, color = "#7047aa";
      D.line(ctx, nx, oy, ox - 6 * s, oy, PL.col("text-dim"), 1, [2, 3]);
      D.arrow(ctx, nx, oy, nx, oy - length, { color, head: Math.min(8, length * .65), width: 3 });
      TX(ctx, "N", nx - 7 * s, oy - 14 * s, 12, "right", color);
    }
    TX(ctx, "F", ox + 10 * s, oy - 14 * s, 12, "left", "#07857f");
    TX(ctx, "mg", ox + 10 * s, oy + 23 * s, 12, "left", "#d95428");
    TX(ctx, "離陸条件", ox, oy - 124 * s, 11, "center");
    const x = W - 18 * s, top = 39 * s, gap = Math.max(19, 24 * s), ratio = Fth / weight;
    D.text(ctx, acc > 0 ? "a = F/m − g" : "F + N = mg", x, top, { color: PL.col("text"), size: 13, align: "right", weight: "700" });
    D.text(ctx, "推力 " + PL.fmt(Fth, 0) + " N、全体の質量 " + PL.fmt(m, 2) + " kg", x, top + gap, { color: PL.col("text-dim"), size: 10.5, align: "right" });
    TX(ctx, "F/mg = " + PL.fmt(ratio, Math.abs(ratio - 1) < .005 ? 4 : 2), x, top + 2 * gap, 12, "right");
    label(ctx, 20, 18, "はじめの加速度", PL.fmt(acc, acc >= 100 ? 1 : 3) + " m/s²", c);
  };

  /* 汽車撞擊測試：潰縮區讓停止時間變長，平均撞擊力變小 */
  SC["crumple-zone"] = k => {
    const { ctx, W, H, a: m, b: ts, t, s, c, v: F, cfg } = k;
    const floorY = H * 0.78;
    AP.labRoom(ctx, W, H, floorY, { bench: "none" });
    AP.concreteFloor(ctx, W, H, floorY);
    const wallX = W * 0.74, cl = (m < 700 ? 110 : m < 1500 ? 140 : 160) * s, kind = m < 1500 ? "car" : "truck";
    const vis = 0.3 + 0.9 * fr(ts, cfg.b), tau = k.once(1.4 + vis + 0.9);
    const crush = (6 + 40 * fr(ts, cfg.b)) * s;
    // 半正弦力脈衝積分後：v/v₀=(1+cos πu)/2，車頭壓縮比例為 u+sin(πu)/π。
    const u = clamp((tau - 1.4) / vis, 0, 1), compression = u + Math.sin(Math.PI * u) / Math.PI;
    const front = wallX - Math.max(0, 1.4 - tau) * 200 * s + crush * compression;
    k.cv.state = { u, compression };
    const cx = front - cl / 2;
    AP.car(ctx, cx, floorY, cl, { color: "#f0a020", facing: 1, kind, roll: cx / 14 });
    const tipX = Math.min(front, wallX), start = front - .36 * cl;
    for (let i = 0; i < 8; i++) {
      const pt = j => [start + (tipX - start) * j / 8, floorY - cl * .11 + Math.cos(j * Math.PI) * 5 * s];
      D.line(ctx, ...pt(i), ...pt(i + 1), "#683917", 2);
    }
    k.obj(cx, floorY - cl * 0.2);
    const hit = tau >= 1.4;
    const hx = cx + cl * 0.02 + (hit ? Math.min(1, (tau - 1.4) / vis) * cl * 0.1 : 0);
    ctx.fillStyle = "rgb(250,210,60)"; ctx.beginPath(); ctx.arc(hx, floorY - cl * 0.24, cl * 0.06, 0, PL.TAU); ctx.fill();
    ctx.fillStyle = "rgb(20,20,20)"; ctx.beginPath(); ctx.arc(hx, floorY - cl * 0.24, cl * 0.03, 0, Math.PI); ctx.fill();
    if (hit && tau < 1.4 + vis + 0.8) { ctx.fillStyle = "rgba(250,250,250,0.9)"; ctx.beginPath(); ctx.ellipse(hx + cl * 0.1, floorY - cl * 0.22, cl * 0.07 * Math.min(1, (tau - 1.4) * 6), cl * 0.08, 0, 0, PL.TAU); ctx.fill(); }
    const wg = ctx.createLinearGradient(wallX, 0, wallX + 60 * s, 0);
    wg.addColorStop(0, "rgb(170,172,176)"); wg.addColorStop(1, "rgb(130,132,138)");
    ctx.fillStyle = wg; ctx.fillRect(wallX, floorY - 150 * s, W - wallX, 150 * s);
    for (let y = floorY - 150 * s; y < floorY; y += 20 * s) { ctx.fillStyle = "rgb(250,200,40)"; ctx.fillRect(wallX, y, 10 * s, 10 * s); ctx.fillStyle = "rgb(30,30,34)"; ctx.fillRect(wallX, y + 10 * s, 10 * s, 10 * s); }
    if (hit && tau < 1.4 + vis) { AP.dustKick(ctx, wallX, floorY - 20 * s, (tau - 1.4), 1.4 * s); for (let i = 0; i < 6; i++) { ctx.fillStyle = "rgba(255,210,90,0.9)"; ctx.fillRect(wallX - 6 * s - i * 5 * s, floorY - 50 * s + Math.sin(i * 3 + tau * 20) * 30 * s, 3 * s, 3 * s); } }
    const cw = Math.min(W * .44, Math.max(178, 250 * s)), ch = Math.max(86, 96 * s);
    const cTop = W < 500 ? 14 : Math.max(64 * s, 62);                // 上面是「平均撞擊力」卡片
    AP.infoCard(ctx, 20 * s, cTop, cw, ch);
    const gx0 = 34 * s, gx1 = 20 * s + cw - 12 * s, gy0 = cTop + Math.max(27, 23 * s), gy1 = cTop + ch - 16;
    const Tax = 1.6, peak = F * Math.PI / 2, hmax = Math.max(250, niceCeil(peak)), pk = peak / hmax;
    // 車在動，抓不住：改拖感測器 F–t 圖上撞擊脈衝的結束點
    k.st.g = { x0: gx0, w: gx1 - gx0 }; pin(k.st, 0, gx0 + ts / Tax * (gx1 - gx0), gy1);
    ctx.strokeStyle = PL.theme.pale(0.4); ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(gx0, gy0); ctx.lineTo(gx0, gy1); ctx.lineTo(gx1, gy1); ctx.stroke();
    ctx.strokeStyle = "#e0473c"; ctx.lineWidth = 2; ctx.beginPath();
    for (let i = 0; i <= 40; i++) { const tt = ts * i / 40, x = gx0 + tt / Tax * (gx1 - gx0), y = gy1 - pk * Math.sin(Math.PI * i / 40) * (gy1 - gy0); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
    ctx.stroke(); ctx.closePath(); ctx.fillStyle = "rgba(220,86,41,.18)"; ctx.fill();
    const xMax = gx0 + ts / Tax * (gx1 - gx0), yAvg = gy1 - (gy1 - gy0) * F / hmax;
    D.line(ctx, gx0, yAvg, xMax, yAvg, c, 1.8, [3, 3]);
    AP.brassDisc(ctx, gx0 + (xMax - gx0) * u, gy1 - pk * Math.sin(Math.PI * u) * (gy1 - gy0), 4 * s);
    TX(ctx, "F–t   " + PL.fmt(hmax, 0) + " kN", 20 * s + 9, cTop + 17, 10);
    const line = Math.max(21, 25 * s), first = Math.max(27, 43 * s), textX = W - Math.max(12, 18 * s);
    TX(ctx, "|J| = " + PL.fmt(m * 14 / 1000, 1) + " kN·s", textX, first, 13, "right");
    TX(ctx, "Fₘₐₓ = " + PL.fmt(peak, 1) + " kN", textX, first + line, 12, "right", "#e0473c");
    TX(ctx, "|v| = " + PL.fmt(7 * (1 + Math.cos(Math.PI * u)), 1) + " m/s", textX, first + 2 * line, 12, "right");
    TX(ctx, "止まるまでの時間 " + PL.fmt(ts, 2) + " s", textX, first + 3 * line, 11.5, "right");
    D.text(ctx, (m < 700 ? "軽自動車 " : m < 1500 ? "セダン " : "SUV ") + PL.fmt(m, 0) + " kg · 14 m/s (50.4 km/h)", W / 2, floorY + Math.max(30, 26 * s), { color: PL.col("text"), size: 11.5, align: "center", weight: "700", maxWidth: W - 22 });
    label(ctx, 20, 18, "衝突の平均の力", PL.fmt(F, 1) + " kN", c);
  };

  /* 溜滑板互推：兩人推開後往反方向滑，質量小的滑得快 */
  SC["skateboard-push"] = k => {
    const { ctx, W, H, a: tp, b: mB, t, s, c, v: vB, cfg } = k;
    const gy = H * 0.8;
    AP.outdoor(ctx, W, H, gy, { t, hills: true, ground: "asphalt", city: true, sunX: W * 0.5 });
    const mA = 60, vA = 150 * tp / mA, pushV = 0.3 + 0.8 * fr(tp, cfg.a), tau = k.once(pushV + 3);
    const hA = 88 * s, hB = (68 + 36 * fr(mB, cfg.b)) * s, cx = W / 2;
    // 推力以衝量近似，分開後水平無外力。等時間刻痕同時檢查速度比與質心位置。
    const k2 = Math.min(50 * s, (W / 2 - 44 * s - 10) / (4 * Math.max(vA, vB)));
    const tt = clamp(tau - pushV, 0, 3), dA = vA * k2 * tt, dB = vB * k2 * tt;
    const xA = cx - 22 * s - dA, xB = cx + 22 * s + dB;
    // B 越高大越重；推開滑走時藏起把手（只改初始條件）
    k.st.g = { f: gy - 11 * s, s }; pin(k.st, 0, xB, !k.st.running || tau < pushV ? gy - 11 * s - hB * 0.93 : NaN);
    AP.skateboard(ctx, xA, gy, 60 * s, { color: "#e2574c" });
    AP.skateboard(ctx, xB, gy, 60 * s, { color: "#2f7fd8" });
    AP.person(ctx, xA, gy - 11 * s, hA, { shirt: "#e0843a", facing: 1, pose: tau < pushV ? "push" : "stand" });
    AP.person(ctx, xB, gy - 11 * s, hB, { shirt: "#3f7fcf", facing: -1, pose: tau < pushV ? "push" : "stand" });
    k.obj(xA, gy - hA * 0.5);
    const cm = (mA * xA + mB * xB) / (mA + mB), ay = gy - Math.max(hA, hB) - 41 * s;
    for (const [side, x, vel, color] of [[-1, xA, vA, "#bb5528"], [1, xB, vB, "#307edc"]]) {
      const len = tau < pushV ? 74 * s : vel * k2;
      D.arrow(ctx, x, ay, x + side * len, ay, { color, width: 3, head: 8 });
      for (let i = 0; i <= 3; i++) {
        const xx = cx + side * (22 * s + i * k2 * vel);
        D.line(ctx, xx, gy + 43 * s, xx, gy + 59 * s, color, 2);
      }
    }
    D.line(ctx, cm, gy + 38 * s, cm, gy + 63 * s, PL.col("text"), 2);
    TX(ctx, "CM", cm, Math.min(H - 6, gy + 82 * s), 11, "center");
    TX(ctx, "J = ±150 × " + PL.fmt(tp, 2) + " = ±" + PL.fmt(tp * 150, 1) + " N·s", W / 2, ay - 26 * s, 12, "center");
    if (tau >= pushV) {
      TX(ctx, "vₐ = −" + PL.fmt(vA, 2) + " m/s", W * .27, ay - Math.max(50 * s, 34), 11, "center", "#bb5528");
      TX(ctx, "vᵦ = +" + PL.fmt(vB, 3) + " m/s", W * .73, ay - Math.max(50 * s, 34), 11, "center", "#307edc");
    }
    if (W < 560) AP.lcd(ctx, 15, 12, 84, 22, PL.fmt(tp, 2) + " s", { align: "center" });
    else AP.dial(ctx, W - 64 * s, 96 * s, 32 * s, tp / 2, { max: 2, unit: "押す s", majors: 4 });
    D.text(ctx, "A 60 kg", Math.max(66, xA + 8 * s), gy + Math.max(16, 22 * s), { color: "#fff", size: 11, align: "right", weight: "700" });
    D.text(ctx, "B " + PL.fmt(mB, 0) + " kg", Math.min(W - 80, xB - 8 * s), gy + Math.max(16, 22 * s), { color: "#fff", size: 11, align: "left", weight: "700" });
    D.text(ctx, "mₐ vₐ + mᵦ vᵦ = 0", W - 18 * s, 44 * s, { color: PL.col("text"), size: 12, align: "right", weight: "700" });
    label(ctx, 20, 18, "B の速さ", PL.fmt(vB, 3) + " m/s", c);
  };

  /* 能量轉換：檯燈把電能變成光和熱，能量流向畫成桑基圖 */
  SC["energy-forms"] = k => {
    const { ctx, W, H, a: E, b: eff, t, s, c, v: out, cfg } = k;
    const benchY = H * 0.84;
    AP.labRoom(ctx, W, H, benchY, {});
    const lx = W * 0.205, useful = out / 5000, loss = (E - out) / 5000;
    ctx.fillStyle = "rgb(60,64,72)"; ctx.beginPath(); ctx.ellipse(lx, benchY - 4 * s, 40 * s, 8 * s, 0, 0, PL.TAU); ctx.fill();
    AP.steel(ctx, lx - 3 * s, benchY - 130 * s, 6 * s, 126 * s, 10);
    ctx.strokeStyle = "rgb(150,158,170)"; ctx.lineWidth = 5 * s; ctx.beginPath(); ctx.moveTo(lx, benchY - 128 * s); ctx.lineTo(lx + 70 * s, benchY - 170 * s); ctx.stroke();
    // 讓光、熱和電源輸入能同時在器材上找到。
    AP.brassDisc(ctx, lx, benchY - 128 * s, 8 * s);
    AP.steel(ctx, lx - 42 * s, benchY - 72 * s, 84 * s, 66 * s, 11);
    for (const d of [-1, 1]) {
      AP.brassDisc(ctx, lx + 23 * s * d, benchY - 72 * s, 4 * s);
      AP.cable(ctx, [{ x: lx + 23 * s * d, y: benchY - 72 * s }, { x: lx + d * 5 * s, y: benchY - 124 * s }], d < 0 ? "#404854" : "#cd412b", 2 * s, 6);
    }
    ctx.fillStyle = "#283340"; ctx.fillRect(lx - 35 * s, benchY - 60 * s, 70 * s, 10 * s);
    ctx.fillStyle = "#44d387"; ctx.fillRect(lx - 35 * s, benchY - 60 * s, 70 * s * E / 5000, 10 * s);
    const hx = lx + 76 * s, hy = benchY - 164 * s;
    const lg = ctx.createRadialGradient(hx, hy + 30 * s, 4, hx, hy + 60 * s, 130 * s);
    lg.addColorStop(0, `rgba(255,240,170,${(0.15 + 0.7 * useful).toFixed(2)})`); lg.addColorStop(1, "rgba(255,240,170,0)");
    ctx.fillStyle = lg; ctx.beginPath(); ctx.moveTo(hx - 18 * s, hy + 10 * s); ctx.lineTo(hx + 18 * s, hy + 10 * s); ctx.lineTo(hx + 90 * s, benchY); ctx.lineTo(hx - 90 * s, benchY); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "rgb(214,70,60)"; ctx.beginPath(); ctx.moveTo(hx - 10 * s, hy - 14 * s); ctx.lineTo(hx + 10 * s, hy - 14 * s); ctx.lineTo(hx + 30 * s, hy + 12 * s); ctx.lineTo(hx - 30 * s, hy + 12 * s); ctx.closePath(); ctx.fill();
    AP.bulb(ctx, hx, hy + 16 * s, 9 * s, clamp(useful * 1.6 + 0.2, 0, 1));
    AP.heatWaves(ctx, hx - 26 * s, hy - 16 * s, 52 * s, 60 * s, t, clamp(loss * 1.6, 0, 1));
    const screenW=Math.max(80,100*s),screenH=Math.max(21,22*s);
    AP.lcd(ctx,lx-screenW/2,benchY-screenH-1,screenW,screenH,PL.fmt(E,0)+" J",{color:"rgb(130,210,255)",align:"center"});
    // 小螢幕讓兩個讀數共用一整行，左、右各自對齊流帶端點。
    const slim=W<600,cw=Math.min(W*(slim ? .61 : .54),500*s),ch=Math.min(H*.75,Math.max(208,340*s));
    const x0=W-cw-16*s,y0=H*.11;
    AP.infoCard(ctx,x0,y0,cw,ch);
    D.text(ctx,"エネルギーの流れ（幅 ∝ エネルギー）",x0+10,y0+17,{color:PL.col("text"),size:11,weight:"700",maxWidth:cw-20});
    const wIn = 80 * E / 5000 * s, wU = wIn * eff / 100, wL = wIn - wU, ay = y0 + ch * .44;
    const ax0 = x0 + 20 * s, ax1 = x0 + cw * 0.45;
    // 桑基圖：拖輸入帶下緣改輸入能量、拖光／熱分界改效率
    k.st.g = { ay, s, top: ay - wIn / 2, w: wIn }; pin(k.st, 0, (ax0 + ax1) / 2, ay + wIn / 2); pin(k.st, 1, ax1 + cw * 0.2, ay - wIn / 2 + wU);
    ctx.fillStyle = "rgba(80,150,230,0.85)"; ctx.fillRect(ax0, ay - wIn / 2, ax1 - ax0, wIn);
    ctx.fillStyle = "rgba(246,200,60,0.9)"; ctx.fillRect(ax1, ay - wIn / 2, cw * 0.4, wU);
    ctx.beginPath(); ctx.moveTo(ax1 + cw * 0.4, ay - wIn / 2 - 6 * s); ctx.lineTo(ax1 + cw * 0.4 + 16 * s, ay - wIn / 2 + wU / 2); ctx.lineTo(ax1 + cw * 0.4, ay - wIn / 2 + wU + 6 * s); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "rgba(230,90,60,0.85)"; ctx.beginPath();
    // 同心的內外弧保持熱損耗帶在轉角的寬度，不會交叉或憑空分岔。
    const curve = 18 * s, bend = ay + wIn / 2 + curve, low = y0 + ch - Math.max(53, 54 * s);
    ctx.moveTo(ax1, ay - wIn / 2 + wU);
    ctx.arc(ax1, bend, curve + wL, -Math.PI / 2, 0);
    ctx.lineTo(ax1 + curve + wL, low); ctx.lineTo(ax1 + curve, low);
    ctx.arc(ax1, bend, curve, 0, -Math.PI / 2, true); ctx.closePath(); ctx.fill();
    // Two fixed strips leave the actual split and its drag handles clear
    // at both 100 J and 5000 J. Widths remain proportional to energy.
    const rowY = y0 + 43, lossY = y0 + ch - 33;
    TX(ctx, "電気エネルギー " + PL.fmt(E, 0) + " J", x0 + 10, rowY, 10.5);
    TX(ctx, (slim ? "光 " : "光（役に立つ）") + PL.fmt(out, 1) + " J", x0 + cw - 10, rowY, 10.5, "right", PL.col("warn"));
    TX(ctx, (slim ? "損失 " : "熱と音（損失）") + PL.fmt(E - out, 1) + " J", x0 + cw - 10, lossY, 10.5, "right", PL.col("danger"));
    TX(ctx, "η = " + PL.fmt(eff, 0) + "%", x0 + 10, lossY, 11);
    D.text(ctx, PL.fmt(E, 0) + " = " + PL.fmt(out, 1) + " + " + PL.fmt(E - out, 1) + " J", x0 + cw / 2, y0 + ch - 12,
      { size: 11, align: "center", color: PL.col("text"), weight: "700", maxWidth: cw - 18 });
    label(ctx, 20, 18, "役に立つ出力", PL.fmt(out, 0) + " J", c);
  };


  /* 轆轤提水：輸入功扣掉摩擦生熱，剩下的有用功 = mgh，決定 15 kg 水桶能提多高 */
  SC["simple-machine-efficiency"] = k => {
    const { ctx, W, H, a: Win, b: loss, t, s, c, v: out } = k;
    const L = isL(), gy = H * 0.42, wx = W * 0.34, sw = 46 * s, wY = H - 22 * s, ppm = (wY - gy - 10 * s) / 28;
    AP.outdoor(ctx, W, H, gy, { t, ground: "none", sunX: W * 0.5 });
    let g = ctx.createLinearGradient(0, gy, 0, H);
    g.addColorStop(0, L ? "#b48a60" : "#4a3524"); g.addColorStop(1, L ? "#8d6844" : "#2a1d13");
    ctx.fillStyle = g; ctx.fillRect(0, gy, W, H - gy); noteC(ctx, L ? "#a57d55" : "#3b2a1c", 0, gy, W, H - gy);
    ctx.strokeStyle = L ? "rgba(90,60,30,0.3)" : "rgba(0,0,0,0.35)"; ctx.lineWidth = 1;
    for (let i = 1; i < 6; i++) { ctx.beginPath(); for (let x = 0; x <= W; x += 30) { const y = gy + (H - gy) * i / 6 + Math.sin(x * 0.015 + i * 2) * 4; x ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } ctx.stroke(); }
    ctx.fillStyle = L ? "#8cc56b" : "#27452b"; ctx.fillRect(0, gy - 3, W, 6);
    g = ctx.createLinearGradient(wx - sw / 2, 0, wx + sw / 2, 0);
    g.addColorStop(0, "rgb(26,22,20)"); g.addColorStop(0.5, "rgb(56,48,40)"); g.addColorStop(1, "rgb(22,18,16)");
    ctx.fillStyle = g; ctx.fillRect(wx - sw / 2, gy, sw, H - gy);
    for (let y = gy, i = 0; y < H; y += 12 * s, i++) [-1, 1].forEach(sd => { ctx.fillStyle = (i + (sd > 0 ? 1 : 0)) % 2 ? "rgb(126,116,104)" : "rgb(100,92,84)"; ctx.fillRect(sd < 0 ? wx - sw / 2 - 8 * s : wx + sw / 2, y, 8 * s, 11 * s); });
    AP.water(ctx, wx - sw / 2, wY, sw, H - wY, t);
    for (let m = 0; m <= 28; m += 4) { const y = wY - m * ppm; ctx.fillStyle = "rgba(250,236,200,0.9)"; ctx.fillRect(wx + sw / 2 + 8 * s, y - 1, 10 * s, 2); TX(ctx, m + " m", wx + sw / 2 + 22 * s, y + 4, 9.5, "left", null, 0); }
    const hOut = out / 147, u = clamp(k.once(3.6) / 3.4, 0, 1), hb = hOut * u * u * (3 - 2 * u) * ppm;
    [-1, 1].forEach(sd => { const x0 = sd < 0 ? wx - sw / 2 - 16 * s : wx + sw / 2; ctx.fillStyle = L ? "rgb(166,156,142)" : "rgb(96,90,84)"; ctx.fillRect(x0, gy - 20 * s, 16 * s, 20 * s); ctx.strokeStyle = "rgba(40,34,28,0.5)"; ctx.strokeRect(x0 + 0.5, gy - 20 * s + 0.5, 16 * s - 1, 20 * s - 1); ctx.beginPath(); ctx.moveTo(x0, gy - 10 * s); ctx.lineTo(x0 + 16 * s, gy - 10 * s); ctx.stroke(); });
    const dR = 13 * s, dx = wx - dR, dy = gy - 78 * s;
    ctx.save(); ctx.strokeStyle = L ? "rgb(128,88,48)" : "rgb(104,72,42)"; ctx.lineWidth = 7 * s; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(dx - 46 * s, gy - 2); ctx.lineTo(dx, dy); ctx.lineTo(dx + 62 * s, gy - 2); ctx.stroke(); ctx.restore();
    const bw = 26 * s, bh = 22 * s, by = wY + 5 * s - hb - bh;
    AP.cord(ctx, wx, dy, wx, by - bw * 0.45);
    k.obj(wx, by + bh * 0.5);
    ctx.fillStyle = "rgb(150,104,58)"; ctx.beginPath(); ctx.moveTo(wx - bw / 2, by); ctx.lineTo(wx + bw / 2, by); ctx.lineTo(wx + bw * 0.38, by + bh); ctx.lineTo(wx - bw * 0.38, by + bh); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "rgb(66,70,78)"; ctx.fillRect(wx - bw * 0.47, by + 4 * s, bw * 0.94, 2.5 * s); ctx.fillRect(wx - bw * 0.41, by + bh - 6 * s, bw * 0.82, 2.5 * s);
    if (hb > 2) { ctx.fillStyle = "rgba(120,190,235,0.9)"; ctx.beginPath(); ctx.ellipse(wx, by + 1, bw * 0.46, 2.5 * s, 0, 0, PL.TAU); ctx.fill(); }
    ctx.strokeStyle = "rgb(96,98,106)"; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(wx, by, bw * 0.45, Math.PI, 0); ctx.stroke();
    ctx.fillStyle = "rgb(122,84,46)"; ctx.beginPath(); ctx.arc(dx, dy, dR, 0, PL.TAU); ctx.fill();
    ctx.strokeStyle = "rgb(214,194,150)"; ctx.lineWidth = 1.2;
    for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(dx, dy, dR * (0.55 + i * 0.16), 0, PL.TAU); ctx.stroke(); }
    const gl = loss / 45, gr = (6 + 22 * gl) * s;
    if (gl > 0.02) { const rg = ctx.createRadialGradient(dx, dy, 1, dx, dy, gr); rg.addColorStop(0, `rgba(255,110,40,${(0.35 + 0.55 * gl).toFixed(2)})`); rg.addColorStop(1, "rgba(255,110,40,0)"); ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(dx, dy, gr, 0, PL.TAU); ctx.fill(); }
    AP.brassDisc(ctx, dx, dy, 4 * s);
    AP.heatWaves(ctx, dx - 14 * s, dy - 12 * s, 28 * s, 46 * s, t, gl);
    AP.person(ctx, dx - 60 * s, gy, 100 * s, { shirt: "#3f7fcf", facing: 1, pose: "push" });
    const ca = -hb / dR - 0.6, hx = dx + Math.cos(ca) * 28 * s, hy = dy + Math.sin(ca) * 28 * s;
    ctx.save(); ctx.strokeStyle = "rgb(88,92,100)"; ctx.lineWidth = 4 * s; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(dx, dy); ctx.lineTo(hx, hy); ctx.stroke(); ctx.restore();
    ctx.fillStyle = "rgb(150,104,58)"; ctx.beginPath(); ctx.arc(hx, hy, 4.5 * s, 0, PL.TAU); ctx.fill();
    const yl = wY - hOut * ppm;
    k.st.g = { wY, ppm, loss }; pin(k.st, 0, wx, yl);   // 水桶最後停的高度 ↔ 輸入功
    ctx.save(); ctx.setLineDash([6, 4]); ctx.strokeStyle = "#3fb86e"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(wx - sw / 2 - 18 * s, yl); ctx.lineTo(wx + sw / 2 + 62 * s, yl); ctx.stroke(); ctx.restore();
    const idealY = wY - Win / 147 * ppm, markX = wx - sw / 2 - 34 * s;
    D.line(ctx, markX, wY, markX, idealY, "#ee965a", 2, [3, 3]);
    D.line(ctx, markX - 9 * s, idealY, wx - sw / 2, idealY, "#ee965a", 2);
    D.arrow(ctx, markX + 12 * s, wY, markX + 12 * s, yl, { color: "#3fb86e", width: 2, head: 6 });
    TX(ctx, "η = 100%", markX - 9 * s, idealY - 14 * s, 11, "right");
    TX(ctx, PL.fmt(Win / 147, 1) + " m", markX - 9 * s, idealY + 5, 11, "right");
    const readX=wx+sw/2+22*s+Math.max(58*s,D.labelWidth(ctx,"28 m",9.5,"400")+12);
    TX(ctx, "15 kg   ↑ " + PL.fmt(hOut, 1) + " m", readX, yl + 4, 12);
    TX(ctx, "Δh = " + PL.fmt((Win - out) / 147, 2) + " m", readX, yl + (yl < H * .75 ? 23 : -16), 11);
    const cw=Math.min(W*.54,Math.max(211,350*s)),ch=Math.max(62,84*s),x0=W-cw-14*s,y0=14*s;
    AP.infoCard(ctx,x0,y0,cw,ch);
    const heading="エネルギーの分かれ方（長さ ∝ エネルギー、いっぱいで 4000 J）";
    TX(ctx,D.labelWidth(ctx,heading,10.5,"700")>cw-24*s?"エネルギーの内訳":heading,x0+12*s,y0+Math.max(15,18*s),10.5);
    const bw0=cw-24*s,bL=bw0*Win/4000,bU=bL*(1-loss/100),yb=y0+Math.max(22,30*s);
    ctx.fillStyle = "rgba(70,190,110,0.92)"; ctx.fillRect(x0 + 12 * s, yb, bU, 16 * s);
    ctx.fillStyle = "rgba(230,90,60,0.92)"; ctx.fillRect(x0 + 12 * s + bU, yb, bL - bU, 16 * s);
    ctx.strokeStyle = PL.theme.pale(0.4); ctx.lineWidth = 1; ctx.strokeRect(x0 + 12 * s + 0.5, yb + 0.5, bw0 - 1, 16 * s - 1);
    TX(ctx, (W < 600 ? "W = " : "役に立つ仕事 ") + PL.fmt(out, 0) + " J", x0 + 12 * s, yb + 16*s + 17, 10.5, "left", PL.col("ok"));
    TX(ctx, (W < 600 ? "Q = " : "摩擦で出た熱 ") + PL.fmt(Win - out, 0) + " J", x0 + cw - 12 * s, yb + 16*s + 17, 10.5, "right", PL.col("danger"));
    TX(ctx, (W < 600 ? "η = " : "効率 η = 役に立つ仕事 ÷ 入れた仕事 = ") + PL.fmt(100 - loss, 0) + "%", x0 + cw / 2, y0 + ch + Math.max(17,20*s), 11.5, "center");
    label(ctx, 20, 18, "役に立つ仕事", PL.fmt(out, 0) + " J", c);
  };

  /* 水力發電：水庫的水從高處經壓力鋼管衝下，推動渦輪發電，點亮下游的城鎮 */
  SC["hydroelectric-power"] = k => {
    const { ctx, W, H, a: Q, b: h, t, s, c, v: P, cfg } = k;
    const L = isL(), gy = H * 0.84, dX = W * 0.27, dh = (46 + 250 * fr(h, cfg.b)) * s, top = gy - dh, db = 26 * s + dh * 0.5;
    AP.outdoor(ctx, W, H, gy, { t, sunX: W*.36, sunY: gy*.31 });
    AP.water(ctx, 0, top + 10 * s, dX, gy - top - 4 * s, t);
    k.st.g = { gy, s }; pin(k.st, 0, dX * 0.55, top + 10 * s);   // 水庫水面：拉高水位 = 加大落差
    AP.poly(ctx, [{ x: 0, y: top + 34 * s }, { x: dX * 0.42, y: gy + 2 }, { x: 0, y: gy + 2 }], L ? "#9c8a70" : "#3c342a");
    const dg = ctx.createLinearGradient(dX, 0, dX + db, 0);
    dg.addColorStop(0, L ? "#dcdad4" : "#6c6e72"); dg.addColorStop(1, L ? "#a6a49f" : "#46484c");
    AP.poly(ctx, [{ x: dX, y: top - 6 * s }, { x: dX + 16 * s, y: top - 6 * s }, { x: dX + db, y: gy }, { x: dX, y: gy }], dg, "rgba(30,34,40,0.5)");
    noteC(ctx, L ? "#c8c6c0" : "#5a5b5f", dX, top, db * 0.5, dh);
    ctx.fillStyle = "rgba(60,64,72,0.8)"; ctx.fillRect(dX - 2, top - 9 * s, 20 * s, 3 * s);
    const phX = dX + db + 14 * s, phW = 86 * s, phH = 54 * s;
    const pw = (6 + 14 * Math.sqrt(fr(Q, cfg.a))) * s, p0 = { x: dX + 6 * s, y: top + dh * 0.42 }, p1 = { x: phX + 22 * s, y: gy - 20 * s };
    ctx.save(); ctx.lineCap = "round"; ctx.strokeStyle = "rgb(58,62,70)"; ctx.lineWidth = pw + 5; ctx.beginPath(); ctx.moveTo(p0.x, p0.y); ctx.lineTo(p1.x, p1.y); ctx.stroke();
    ctx.strokeStyle = "rgb(44,112,172)"; ctx.lineWidth = pw; ctx.stroke(); ctx.restore();
    AP.flowDots(ctx, [p0, p1], t, (30 + 10 * Math.sqrt(h)) * s, { color: "rgba(206,238,255,0.95)", gap: 14 * s, r: Math.max(1.4, pw * 0.2) });
    AP.water(ctx, phX + phW - 4 * s, gy - 2, W - phX - phW + 4 * s, 12 * s, t, { flow: 20 + 40 * fr(Q, cfg.a) });
    ctx.fillStyle = L ? "#ebe0cc" : "#4c4842"; ctx.fillRect(phX, gy - phH, phW, phH);
    ctx.fillStyle = L ? "#b04a36" : "#6e3326"; ctx.fillRect(phX - 5 * s, gy - phH - 8 * s, phW + 10 * s, 9 * s);
    noteC(ctx, L ? "#ebe0cc" : "#4c4842", phX, gy - phH, phW, phH);
    const tcx = phX + 26 * s, tcy = gy - 24 * s, rr = 14 * s, sp = t * (1.5 + 7 * fr(P, [0, 0, 12000]));
    ctx.fillStyle = "rgb(20,28,38)"; ctx.fillRect(tcx - 20 * s, tcy - 20 * s, 40 * s, 40 * s);
    ctx.strokeStyle = "rgb(190,200,212)"; ctx.lineWidth = 3 * s; ctx.beginPath(); ctx.arc(tcx, tcy, rr, 0, PL.TAU); ctx.stroke();
    for (let i = 0; i < 7; i++) { const a = sp + i * PL.TAU / 7; ctx.beginPath(); ctx.moveTo(tcx, tcy); ctx.quadraticCurveTo(tcx + Math.cos(a + 0.5) * rr * 0.7, tcy + Math.sin(a + 0.5) * rr * 0.7, tcx + Math.cos(a) * rr, tcy + Math.sin(a) * rr); ctx.stroke(); }
    AP.brassDisc(ctx, tcx, tcy, 3.5 * s);
    AP.lcd(ctx, phX + 50 * s, gy - phH + 10 * s, 30 * s, 16 * s, "kW", { color: "rgb(255,220,110)", align: "center" });
    const twX = W * 0.69, twT = gy - 118 * s;
    ctx.save(); ctx.strokeStyle = L ? "rgb(110,118,130)" : "rgb(150,158,170)"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(twX - 16 * s, gy); ctx.lineTo(twX, twT); ctx.lineTo(twX + 16 * s, gy);
    for (let i = 1; i < 6; i++) { const y = gy - (gy - twT) * i / 6, hw = 16 * s * (1 - i / 6); ctx.moveTo(twX - hw, y); ctx.lineTo(twX + hw, y); }
    ctx.moveTo(twX - 22 * s, twT + 12 * s); ctx.lineTo(twX + 22 * s, twT + 12 * s); ctx.stroke();
    ctx.strokeStyle = L ? "rgba(40,44,52,0.7)" : "rgba(200,206,216,0.6)"; ctx.lineWidth = 1.2;
    [-1, 1].forEach(sd => { ctx.beginPath(); ctx.moveTo(phX + phW, gy - phH - 4 * s); ctx.quadraticCurveTo((phX + phW + twX) / 2, twT + 30 * s, twX + sd * 20 * s, twT + 12 * s); ctx.quadraticCurveTo((twX + W) / 2, twT + 40 * s, W, gy - 60 * s + sd * 6 * s); ctx.stroke(); });
    ctx.restore();
    const lit = clamp(Math.log10(1 + P) / Math.log10(45000), 0, 1), nh = 8, on = Math.round(lit * nh);
    for (let i = 0; i < nh; i++) {
      const hx = W * .74 + (i % 4) * W * .059 + (i > 3 ? W * .021 : 0), hy = gy - 2 - (i > 3 ? 0 : 26 * s), hw = W * .041, hh = 22 * s;
      ctx.fillStyle = L ? "#f1e6d2" : "#3d3a36"; ctx.fillRect(hx, hy - hh, hw, hh);
      ctx.fillStyle = L ? "#c0583e" : "#6a3024"; ctx.beginPath(); ctx.moveTo(hx - 4 * s, hy - hh); ctx.lineTo(hx + hw / 2, hy - hh - 14 * s); ctx.lineTo(hx + hw + 4 * s, hy - hh); ctx.closePath(); ctx.fill();
      const onW = i < on;
      ctx.save(); if (onW) { ctx.shadowColor = "rgba(255,210,110,0.9)"; ctx.shadowBlur = 8; }
      ctx.fillStyle = onW ? "rgb(255,214,110)" : (L ? "rgb(120,140,160)" : "rgb(30,36,46)");
      ctx.fillRect(hx + 6 * s, hy - hh + 6 * s, 9 * s, 8 * s); ctx.fillRect(hx + hw - 15 * s, hy - hh + 6 * s, 9 * s, 8 * s); ctx.restore();
    }
    // 水頭從上游自由液面量到尾水面，避開輸電線與屋頂。
    const ax = W * .072, upper = top + 10 * s, lower = gy - 2;
    for (const yy of [upper, lower]) D.line(ctx, ax - 10 * s, yy, dX + 4 * s, yy, PL.col("text-dim"), 1.5, [4, 4]);
    D.arrow(ctx, ax, upper, ax, lower, { color: "#1e568d", width: 2, head: 6 });
    D.arrow(ctx, ax, lower, ax, upper, { color: "#1e568d", width: 2, head: 6 });
    TX(ctx, "h = " + PL.fmt(h, 0) + " m", ax + 9 * s, (upper + lower) / 2 + 4 * s, 12);
    TX(ctx, "Q = " + PL.fmt(Q, 2) + " m³/s", W * .045, gy + 41 * s, 12);
    TX(ctx, "ρgQh = " + PL.fmt(9.8 * Q * h, P < 10 ? 2 : 1) + " kW", W * .955, gy + 41 * s, 12, "right");
    const panelW = Math.max(108, 152 * s), panelH = Math.max(24, 26 * s), margin = Math.max(9, 16 * s);
    AP.lcd(ctx, W - panelW - margin, margin, panelW, panelH, PL.fmt(P, P < 10 ? 2 : 1) + " kW", { color: "rgb(255,210,110)", align: "center" });
    if (W >= 600) TX(ctx, "およそ " + PL.fmt(P, 0) + " 世帯分の電気をまかなえる（1 世帯 平均 約 1 kW）", W - margin, margin + panelH + 20, 10.5, "right");
    TX(ctx, "P = ρgQh × 効率 82%", W - margin, margin + panelH + (W >= 600 ? 39 : 20), 11.5, "right");
    label(ctx, 20, 18, "出力", PL.fmt(P, 0) + " kW", c);
  };

  /* 風力發電機：葉片越長、風越強，發電越多（P ∝ r²v³）；旁邊的人是比例尺 */
  SC["wind-turbine"] = k => {
    const { ctx, W, H, a: r, b: v, t, s, c, v: P } = k;
    const L = isL(), gy = H * 0.86, bx = W * 0.4;
    AP.outdoor(ctx, W, H, gy, { t: t * v / 3, hills: true, sunX: W * .12 });
    const hub = 1.3 * r + 2.5, ppm = (gy - 44 * s) / (hub + r + 0.6), hy = gy - hub * ppm, R = r * ppm;
    k.st.g = { bx, G: gy - 44 * s }; pin(k.st, 0, bx + R, hy);   // 掃掠圓右緣 = 葉尖
    // 正面所見的氣流穿過葉輪，不是沿著葉輪平面吹過去。
    ctx.save(); ctx.strokeStyle = L ? "rgba(40,108,162,.58)" : "rgba(138,211,255,.68)"; ctx.lineWidth = 1.5;
    for (let i = 0; i < 6; i++) {
      const a = i * Math.PI / 3 + .52, xx = bx + .71 * R * Math.cos(a), yy = hy + .71 * R * Math.sin(a);
      const rr = Math.min(.2 * R, (5 + 5 * ((i / 6 + t * v * .08) % 1)) * s);
      ctx.beginPath(); ctx.arc(xx, yy, rr, 0, PL.TAU);
      for (const side of [-1, 1]) {
        ctx.moveTo(xx - .65 * rr, yy - side * rr * .65); ctx.lineTo(xx + .65 * rr, yy + side * rr * .65);
      }
      ctx.stroke();
    }
    ctx.restore();
    const bw = Math.max(5 * s, (0.12 + 0.2 * r) * ppm), tw = bw * 0.6;
    const tg = ctx.createLinearGradient(bx - bw / 2, 0, bx + bw / 2, 0);
    tg.addColorStop(0, "rgb(196,200,206)"); tg.addColorStop(0.4, "rgb(248,249,250)"); tg.addColorStop(1, "rgb(166,172,180)");
    AP.contactShadow(ctx, bx, gy + 2, bw * 1.6);
    AP.poly(ctx, [{ x: bx - bw / 2, y: gy }, { x: bx - tw / 2, y: hy }, { x: bx + tw / 2, y: hy }, { x: bx + bw / 2, y: gy }], tg, "rgba(60,66,76,0.5)");
    const nw = Math.max(8 * s, (0.2 * r + 0.3) * ppm), nh = Math.max(6 * s, (0.14 * r + 0.25) * ppm);
    ctx.fillStyle = "rgb(228,232,236)"; AP.rrPath(ctx, bx - nw / 2, hy - nh / 2, nw, nh, nh * 0.3); ctx.fill(); ctx.strokeStyle = "rgba(60,66,76,0.5)"; ctx.lineWidth = 1; ctx.stroke();
    ctx.save(); ctx.setLineDash([5, 5]); ctx.strokeStyle = L ? "rgba(40,90,150,0.45)" : "rgba(170,210,255,0.4)"; ctx.beginPath(); ctx.arc(bx, hy, R, 0, PL.TAU); ctx.stroke(); ctx.restore();
    const ang = t * Math.min(6 * v / r, 5);
    for (let i = 0; i < 3; i++) {
      ctx.save(); ctx.translate(bx, hy); ctx.rotate(ang + i * PL.TAU / 3);
      ctx.beginPath(); ctx.moveTo(0, -R * 0.05); ctx.quadraticCurveTo(R * 0.25, -R * 0.11, R, -R * 0.014); ctx.lineTo(R, R * 0.014); ctx.quadraticCurveTo(R * 0.3, R * 0.05, 0, R * 0.05); ctx.closePath();
      const bg = ctx.createLinearGradient(0, -R * 0.08, 0, R * 0.06); bg.addColorStop(0, "rgb(252,252,252)"); bg.addColorStop(1, "rgb(190,196,206)");
      ctx.fillStyle = bg; ctx.fill(); ctx.strokeStyle = "rgba(70,78,90,0.6)"; ctx.lineWidth = 1; ctx.stroke();
      if (R > 50) { ctx.fillStyle = "rgb(222,60,50)"; ctx.fillRect(R * 0.88, -R * 0.022, R * 0.07, R * 0.044); }
      ctx.restore();
    }
    ctx.fillStyle = "rgb(236,238,242)"; ctx.beginPath(); ctx.arc(bx, hy, Math.max(3 * s, R * 0.07), 0, PL.TAU); ctx.fill(); ctx.strokeStyle = "rgba(60,66,76,0.6)"; ctx.stroke();
    const ph = 1.7 * ppm, px = bx + bw / 2 + Math.max(16 * s, ph * 0.5);
    if (ph > 5) AP.person(ctx, px, gy, ph, { shirt: "#e0843a", facing: -1 });
    else { ctx.fillStyle = "#e0843a"; ctx.fillRect(px - 1, gy - Math.max(2, ph), 2, Math.max(2, ph)); }
    TX(ctx, "人 1.7 m", px, gy - Math.max(ph, 4) - 8 * s, 9.5, "center", null, 0);
    const wsX = W - 46 * s, wsY = gy - 62 * s, droop = (1 - clamp(v / 14, 0, 1)) * 1.2;
    ctx.fillStyle = "rgb(120,128,140)"; ctx.fillRect(wsX - 1.5, wsY, 3, gy - wsY);
    ctx.save(); ctx.translate(wsX, wsY + 3 * s); ctx.rotate(droop + Math.sin(t * v) * 0.05);
    for (let i = 0; i < 4; i++) { ctx.fillStyle = i % 2 ? "#fff" : "#e8573c"; const x0 = i * 9 * s, h0 = 8 * s - i * 1.4 * s, h1 = 8 * s - (i + 1) * 1.4 * s; AP.poly(ctx, [{ x: x0, y: -h0 }, { x: x0 + 9 * s, y: -h1 }, { x: x0 + 9 * s, y: h1 }, { x: x0, y: h0 }], i % 2 ? "#fff" : "#e8573c"); }
    ctx.restore();
    // 風的名稱照中央氣象署的蒲福風級表（2 到 10 級）
    const bf = [[3.4, "軽風"], [5.5, "軟風"], [8, "和風"], [10.8, "疾風"], [13.9, "雄風"], [17.2, "強風"], [20.8, "疾強風"], [24.5, "大強風"], [99, "全強風"]].find(q => v < q[0])[1];
    const output = PL.fmt(P, P >= 100 ? 1 : 3) + " kW";
    // 手機的風速文字會放大，留出數字窗下緣與下一行之間的空間。
    const right = W - 16 * s, lcdW = Math.max(124, 150 * s), lcdH = Math.max(22, 26 * s);
    const line = 16 * s + lcdH + Math.max(18, 20 * s), gap = Math.max(19, 18 * s), lowerGap = Math.max(19, 22 * s);
    AP.lcd(ctx, right - lcdW, 16 * s, lcdW, lcdH, output, { color: "rgb(130,240,170)" });
    TX(ctx, "風速 " + PL.fmt(v, 1) + " m/s（" + bf + "）", right, line, 11, "right");
    TX(ctx, (W < 600 ? "πr² = " : "羽根が回る面積 A = πr² = ") + PL.fmt(Math.PI * r * r, r < 2 ? 2 : 0) + " m²", right, line + gap, 11, "right");
    if (v > 25) {
      const compact = W < 600;
      TX(ctx, "本物の風車は約 25 m/s を超えると安全のため止まる", compact ? W / 2 : right, compact ? (gy + H) / 2 + 5 : line + 2 * gap, 10.5, compact ? "center" : "right", PL.col("warn"), 0);
    } else if (W >= 600) TX(ctx, "P ∝ r² v³：風速が 2 倍になると電力は 8 倍", right, line + 2 * gap, 10.5, "right", PL.col("text-dim"), 0);
    TX(ctx, "r = " + PL.fmt(r, 1) + " m", right, H * .41, 12, "right");
    TX(ctx, "⊗ 風を受ける面", right, H * .41 + lowerGap, 11, "right");
    TX(ctx, "η = 38%", right, H * .41 + 2 * lowerGap, 11, "right");
    // 主圖隨塔高自動取景。旁邊的掃掠圓固定以 60 m 為外圈，半徑和面積都可直接對照。
    const rr = Math.min(W * .062, H * .094), rx = W * .787, ry = H * .711;
    const edge = L ? "#17385c" : "#e8f3ff";
    D.disc(ctx, rx, ry, rr, { fill: L ? "rgba(255,255,255,.5)" : "rgba(22,38,53,.58)" });
    D.disc(ctx, rx, ry, rr * r / 60, { fill: L ? "rgba(15,106,184,.7)" : "rgba(111,215,242,.86)" });
    D.ring(ctx, rx, ry, rr, edge, 1.3, [4, 3]);
    D.line(ctx, rx, ry, rx + rr, ry, edge, 1.6);
    TX(ctx, "60 m", rx, ry + rr + 15, 10.5, "center", edge);
    label(ctx, 20, 18, "出力", output, c);
  };

  /* 卡文迪西扭秤：大鉛球吸引小鉛球讓細絲扭轉一點點，靠「光槓桿」把偏轉放大來讀 */
  SC["cavendish-balance"] = k => {
    const { ctx, W, H, a: M, b: d, t, s, c, v: th, cfg } = k;
    const L = isL();
    AP.labRoom(ctx, W, H, H * .88, { bench: "none" });
    // 俯視扭秤。兩個引力對軸的力矩要同向，不能把四球畫在同一直線上。
    const cx = W * .345, cy = H * .555, rh = H * .184;
    const dp = (32 + 128 * Math.sqrt(fr(d, cfg.b))) * s, rB = (5 + 17 * Math.cbrt(M / 120)) * s;
    const tw = k.once(16), wob = tw >= 16 ? 1 : 1 - .45 * Math.exp(-tw / 4) * Math.cos(tw * 1.6);
    const q = th * 1e-6 * wob, rx = rh * Math.sin(q), ry = rh * Math.cos(q);
    const rLead = mass => Math.cbrt(3 * mass / (4 * Math.PI * 11340)), clearance = rLead(M) + rLead(.73);
    k.st.g = { x: cx + 16 * s, s }; pin(k.st, 0, cx + dp, cy - rh);
    ctx.save();
    ctx.fillStyle = L ? "rgba(127,158,184,.10)" : "rgba(126,175,205,.09)";
    ctx.strokeStyle = L ? "rgba(80,112,136,.6)" : "rgba(200,226,240,.54)"; ctx.lineWidth = 1.7;
    AP.rrPath(ctx, cx - 28 * s, cy - rh - 23 * s, 56 * s, 2 * rh + 46 * s, 16 * s); ctx.fill(); ctx.stroke();
    D.line(ctx, cx, cy - rh - 14 * s, cx, cy + rh + 14 * s, PL.col("text-dim"), 1, [3, 4]);
    D.line(ctx, cx - rx, cy + ry, cx + rx, cy - ry, "#8392a2", 5 * s);
    for (const sign of [-1, 1]) {
      const bx = cx + sign * dp, by = cy - sign * rh, sx = cx + sign * rx, sy = cy - sign * ry;
      AP.bob(ctx, sx, sy, 6 * s);
      const g = ctx.createRadialGradient(bx - rB * .35, by - rB * .4, rB * .1, bx, by, rB);
      g.addColorStop(0, "rgb(198,203,215)"); g.addColorStop(.6, "rgb(94,100,110)"); g.addColorStop(1, "rgb(48,52,60)");
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(bx, by, rB, 0, TAU); ctx.fill();
      D.arrow(ctx, sx + sign * 6 * s, sy, bx - sign * rB, by, { color: "#dc543b", width: 2.5, head: 7 });
    }
    ctx.restore();
    AP.brassDisc(ctx, cx, cy, 9 * s);
    AP.steel(ctx, cx + 3 * s, cy - 13 * s, 6 * s, 26 * s, 6);
    const yd = cy - rh - Math.max(30, 33 * s);
    D.arrow(ctx, cx, yd, cx + dp, yd, { color: PL.col("text-dim"), width: 1.5, head: 6 });
    D.arrow(ctx, cx + dp, yd, cx, yd, { color: PL.col("text-dim"), width: 1.5, head: 6 });
    TX(ctx, "d = " + PL.fmt(d, 2) + " m", cx + dp / 2, yd - 10 * s, 11, "center");
    const massY = W < 550 ? H - 16 : H * .855;
    TX(ctx, "M = " + PL.fmt(M, 0) + " kg", 20, massY, 12);
    TX(ctx, "m = 0.73 kg", W < 550 ? W - 20 : 20, W < 550 ? massY : massY + Math.max(18, 23 * s), 11, W < 550 ? "right" : "left");
    TX(ctx, "ねじり秤を上から見る", 20, W < 500 ? 22 : H * .39, 11);
    if (d < clearance) TX(ctx, "2 つの球がぶつかる：d は少なくとも " + PL.fmt(clearance * 100, 1) + " cm", W - 20, H * .855, 11, "right", "#e0473c");
    const my = cy, lx = W * .83, ly = cy + 22 * s, caseT = H * .34;
    AP.laser(ctx, lx, ly, Math.PI, { len: 50 * s });
    // 比較用的兩個平衡光點共用 0–10 mm 主尺；右側再留三格給振盪時的超越量。
    const dx = 0.01 * th, R = dx >= 1 && dx <= 10 ? 10 : niceCeil(dx * 1.25);
    const um = R < 1, un = um ? "μm" : "mm", k2 = um ? 1000 : 1;
    // Keep room for a three-digit tick and the μm suffix. The 0–13
    // divisions, spot and equilibrium mark all use the same optical scale.
    const sx0 = W * .6, sw = W * .38, sy = caseT - 6 * s;
    const zx = sx0 + Math.max(10, sw * .08), spp = (sx0 + sw - zx - 26) / (1.3 * R);
    const spot = zx + dx * spp * wob;
    const sh = Math.max(26, 33 * s), hitY = sy + sh - 5 * s;
    ctx.fillStyle = "rgb(250,248,238)"; ctx.fillRect(sx0, sy, sw, sh); ctx.strokeStyle = "rgba(60,60,50,0.6)"; ctx.strokeRect(sx0 + 0.5, sy + 0.5, sw - 1, sh - 1);
    noteC(ctx, "rgb(250,248,238)", sx0, sy, sw, sh);
    for (let i = 0; i <= 13; i++) {
      const x = zx + R * i / 10 * spp;
      ctx.fillStyle = "rgba(40,40,40,0.8)"; ctx.fillRect(x - 0.5, sy + sh, 1, i % 5 ? -7 * s : -12 * s);
      if (i % 5 === 0) {
        const lv = R * i / 10 * k2;
        TX(ctx, PL.fmt(lv, Math.abs(lv - Math.round(lv)) > 1e-6 ? 1 : 0), x, sy + sh * .50, 10, "center", "#333", 0);
      }
    }
    TX(ctx, un, sx0 + sw - 4, sy + sh * .50, 10, "right", "#333", 1);
    ctx.save(); ctx.strokeStyle = "rgba(255,40,30,0.85)"; ctx.lineWidth = 1.5; ctx.shadowColor = "rgba(255,40,30,0.8)"; ctx.shadowBlur = 5;
    ctx.beginPath(); ctx.moveTo(lx, ly); ctx.lineTo(cx + 5 * s, my); ctx.lineTo(spot, hitY); ctx.stroke();
    ctx.fillStyle = "rgb(255,60,40)"; ctx.beginPath(); ctx.arc(spot, hitY, Math.max(3, 4 * s), 0, PL.TAU); ctx.fill(); ctx.restore();
    k.obj(spot, hitY);
    ctx.fillStyle = "rgb(20,132,78)"; ctx.fillRect(zx + dx * spp - 1.5, sy + sh, 3, 8 * s);
    TX(ctx, "平衡時 Δx = " + PL.fmt(dx * k2, dx * k2 < 10 ? 2 : 1) + " " + un, sx0 + sw, sy - 15 * s, 12, "right", L ? "#146141" : "#98eec2");
    if (tw < 16) TX(ctx, "光点 " + PL.fmt(dx * wob * k2, 2) + " " + un, sx0 + sw, sy - Math.max(36 * s, 25), 11, "right", PL.col("danger"));
    TX(ctx, "Δx ≈ 2θL   (L = 5 m)", W * .94, H * .70, 11, "right");
    TX(ctx, "鏡", cx + 15 * s, my - 29 * s, 10.5, "left");
    label(ctx, 20, 18, "ねじれの角 θ", PL.fmt(th, 2) + " μrad", c);
  };

  /* 複擺：多孔長木板掛在刀口上擺動；旁邊畫出週期相同的「等效單擺」 */
  SC["physical-pendulum"] = k => {
    const { ctx, W, H, a: I, b: d, t, s, c, v: T, cfg } = k;
    const benchY = H * 0.9;
    AP.labRoom(ctx, W, H, benchY, {});
    const Lp = H * 0.5, px = W * 0.34, py=43*s+Lp/2, dpx = d / 1.5 * Lp * 0.46, th = 0.28 * Math.cos(PL.TAU * t / Math.max(T, 0.45));
    // 木板換一個孔掛上刀口：抓質心沿木板上下拖，改變 d（擺動中也能拖）
    k.st.g = { px, py, th, L: Lp * 0.46 }; pin(k.st, 0, px + dpx * Math.sin(th), py + dpx * Math.cos(th));
    AP.standRod(ctx, px - 112 * s, benchY, py - 34 * s);
    AP.crossArm(ctx, px - 112 * s, py - 6,px);
    ctx.save(); ctx.translate(px, py); ctx.rotate(-th);
    const pw = 32 * s, y0 = dpx - Lp / 2;
    const g = ctx.createLinearGradient(-pw / 2, 0, pw / 2, 0);
    g.addColorStop(0, "rgb(168,118,68)"); g.addColorStop(0.45, "rgb(224,180,122)"); g.addColorStop(1, "rgb(148,102,56)");
    ctx.fillStyle = g; AP.rrPath(ctx, -pw / 2, y0, pw, Lp, 5 * s); ctx.fill(); ctx.strokeStyle = "rgba(90,56,24,0.7)"; ctx.lineWidth = 1; ctx.stroke();
    for (let y = y0 + 12 * s; y < y0 + Lp - 6 * s; y += 18 * s) { ctx.fillStyle = "rgba(60,36,14,0.5)"; ctx.beginPath(); ctx.arc(0, y, 2.6 * s, 0, PL.TAU); ctx.fill(); }
    const mr=7*s, spread=Lp*(.15+.285*Math.sqrt(fr(I,cfg.a)));
    for(const y of [dpx-spread,dpx+spread]){
      AP.brass(ctx,-pw*.7,y-mr,pw*1.4,2*mr);
      AP.brassDisc(ctx,0,y,4*s);
    }
    for (let i = 0; i < 4; i++) { ctx.fillStyle = i % 2 ? "#fff" : "#1b1f27"; ctx.beginPath(); ctx.moveTo(0, dpx); ctx.arc(0, dpx, 7 * s, i * Math.PI / 2, (i + 1) * Math.PI / 2); ctx.closePath(); ctx.fill(); }
    ctx.strokeStyle = "#e0473c"; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(pw / 2 + 8 * s, 0); ctx.lineTo(pw / 2 + 8 * s, dpx); ctx.stroke();
    D.text(ctx, "d", pw / 2 + 13 * s, dpx / 2 + 4, { color: "#e0473c", size: 11, weight: "700" });
    ctx.restore();
    AP.brassDisc(ctx,px,py,8*s);
    const Cx=px+dpx*Math.sin(th),Cy=py+dpx*Math.cos(th);
    D.line(ctx,Cx,py,Cx,Cy,PL.col("warn"),1,[3,3]);
    D.line(ctx,px,py,Cx,py,PL.col("warn"),3);
    D.arrow(ctx,Cx,Cy,Cx,Cy+56*s,{color:PL.col("warn"),label:"mg",head:6});
    const qx=W*.7, qy=Math.max(56,70*s), Lq = (I + 2.6 * d * d) / (2.6 * d);
    const lcdW = Math.max(105, 156*s), lcdH = Math.max(24,31*s), lcdY = Math.min(H*.66, benchY-lcdH-47);
    const maxL=lcdY-qy-18*s, lq = Math.min(Lq * Lp, maxL);
    AP.standRod(ctx,W*.88,benchY,qy-21);
    AP.crossArm(ctx,W*.88,qy-6,qx);
    D.line(ctx,qx,qy,qx,qy+lq,PL.theme.pale(.48),1,[3,3]);
    const bxq = qx + Math.sin(th) * lq, byq = qy + Math.cos(th) * lq;
    ctx.save(); ctx.globalAlpha = 0.85; AP.cord(ctx, qx, qy, bxq, byq); AP.bob(ctx, bxq, byq, 10 * s); ctx.restore();
    if (Lq * Lp > maxL) { const mx = (qx + bxq) / 2, my = (qy + byq) / 2; ctx.fillStyle = PL.theme.isLight() ? "#ede8df" : "#161c26"; ctx.fillRect(mx - 8 * s, my - 5 * s, 16 * s, 10 * s); TX(ctx, "≈", mx, my + 4, 12, "center"); }
    TX(ctx,"等価単振り子  L = "+PL.fmt(Lq,2)+" m",W*.70,21,11,"center");
    AP.lcd(ctx,qx-lcdW/2,lcdY,lcdW,lcdH,"T = "+PL.fmt(T,2)+" s",{align:"center"});
    TX(ctx,"L = I/(md)",qx,lcdY+lcdH+18,11,"center");
    TX(ctx,"I = I_c + md²",qx,lcdY+lcdH+37,11,"center");
    TX(ctx,"d = "+PL.fmt(d,2)+" m",px,benchY+27*s,11,"center");
    label(ctx, 20, 18, "周期 T", PL.fmt(T, 2) + " s", c);
  };

  /* 扭擺：鋼絲吊著橫桿與兩個配重來回扭轉；配重越外側 I 越大、鋼絲越粗 κ 越大 */
  SC["torsion-pendulum"] = k => {
    const { ctx, W, H, a: I, b: kap, t, s, c, v: T, cfg } = k;
    const benchY = H * 0.9;
    AP.labRoom(ctx, W, H, benchY, {});
    const cx=W*.32, topY = 34 * s, rodY = H * 0.52, ph = Math.cos(PL.TAU * t / Math.max(T, 0.5));
    const reference = torsionAt30(I, kap), torque = -kap * ph;
    k.cv.state = { ph, torque, reference };
    AP.ceilingBeam(ctx, 0, W, topY, topY);
    AP.steel(ctx, cx - 16 * s, topY, 32 * s, 14 * s, 8);
    const wl = (1 + 3.5 * fr(kap, cfg.b)) * s;
    ctx.save(); ctx.strokeStyle = "rgb(120,128,140)"; ctx.lineWidth = wl + 1.5; ctx.beginPath(); ctx.moveTo(cx, topY + 14 * s); ctx.lineTo(cx, rodY - 8 * s); ctx.stroke();
    ctx.strokeStyle = "rgb(214,220,228)"; ctx.lineWidth = Math.max(0.8, wl * 0.5); ctx.stroke(); ctx.restore();
    const RL = 130 * s, ey=.33, dyc = 86 * s, dcy = rodY + dyc;
    ctx.fillStyle = PL.theme.isLight() ? "rgba(246,242,230,0.95)" : "rgba(50,56,66,0.95)"; ctx.beginPath(); ctx.ellipse(cx, dcy, RL + 18 * s, (RL + 18 * s) * ey, 0, 0, PL.TAU); ctx.fill();
    ctx.strokeStyle = PL.theme.isLight() ? "rgba(80,70,50,0.6)" : "rgba(220,226,236,0.5)"; ctx.lineWidth = 1; ctx.stroke();
    for (let dg = 0; dg < 360; dg += 15) { const a = dg * Math.PI / 180, r1 = RL + (dg % 45 ? 10 : 4) * s, r2 = RL + 16 * s; ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * r1, dcy + Math.sin(a) * r1 * ey); ctx.lineTo(cx + Math.cos(a) * r2, dcy + Math.sin(a) * r2 * ey); ctx.stroke(); }
    D.line(ctx,cx-RL,dcy,cx+RL,dcy,PL.theme.pale(.38),1.3);
    const mark = PL.col("warn");
    const rx = cx + (RL + 15 * s) * PL.cosd(30), ry = dcy + (RL + 15 * s) * ey * PL.sind(30);
    D.line(ctx,cx,dcy,rx,ry,mark,1.5,[3,3]);
    TX(ctx,"30°",Math.min(rx + 4, W * .535 - 25),ry+6,11,"left",mark);
    ctx.save();ctx.translate(cx,dcy);ctx.scale(1,ey);
    ctx.beginPath();ctx.arc(0,0,RL*.74,0,ph,ph<0);ctx.strokeStyle=c;ctx.lineWidth=4*s;ctx.stroke();ctx.restore();
    AP.brassDisc(ctx,cx,dcy,6*s);
    const P = (u, y0) => ({ x: cx + Math.cos(ph) * u, y: y0 + Math.sin(ph) * u * ey });
    ctx.save(); ctx.setLineDash([4, 4]); ctx.strokeStyle = "rgba(224,71,60,0.7)"; ctx.lineWidth = 1.5; const s1 = P(RL, dcy), s2 = P(-RL, dcy); ctx.beginPath(); ctx.moveTo(s1.x, s1.y); ctx.lineTo(s2.x, s2.y); ctx.stroke(); ctx.restore();
    const rm = RL * (0.28 + 0.66 * Math.sqrt(fr(I, cfg.a))), near = Math.sin(ph) > 0 ? 1 : -1, gp = P(rm, rodY);
    k.st.g = { cx, y: rodY, ph, R: RL, e: ey }; pin(k.st, 0, gp.x, gp.y);   // 配重沿橫桿往外滑 → I 變大
    const mass = u => { const p = P(u, rodY), sc = 1 + 0.1 * Math.sin(ph) * Math.sign(u), mw = 18 * s * sc, mh = 22 * s * sc; AP.brass(ctx, p.x - mw / 2, p.y - mh / 2, mw, mh); ctx.fillStyle = "rgba(255,240,200,0.6)"; ctx.beginPath(); ctx.ellipse(p.x, p.y - mh / 2, mw / 2, mw * 0.18, 0, 0, PL.TAU); ctx.fill(); };
    for(const j of [-1,1]){
      const u=P(j*RL,rodY);
      D.line(ctx,u.x,u.y,u.x,u.y+dyc,PL.theme.pale(.54),1,[3,4]);
    }
    mass(-rm*near);
    const e1 = P(RL, rodY), e2 = P(-RL, rodY);
    ctx.save(); ctx.lineCap = "round"; ctx.strokeStyle = "rgb(70,76,86)"; ctx.lineWidth = 6 * s; ctx.beginPath(); ctx.moveTo(e1.x, e1.y); ctx.lineTo(e2.x, e2.y); ctx.stroke();
    ctx.strokeStyle = "rgb(186,194,206)"; ctx.lineWidth = 3 * s; ctx.stroke(); ctx.restore();
    AP.steel(ctx,cx-9*s,rodY-19*s,18*s,31*s,-10);
    AP.brassDisc(ctx,cx,rodY,6*s);
    mass(rm * near);
    const x=W*.759, w=Math.min(.452*W,Math.max(167,218*s)), lcdW = Math.max(120, 172*s);
    AP.lcd(ctx,x-lcdW/2,H*.15,lcdW,Math.max(24,34*s),"T = "+PL.fmt(T,3)+" s",{align:"center"});
    TX(ctx,"T = 2π√(I/κ)",x,H*.315,12,"center");
    TX(ctx,"I = "+PL.fmt(I,2)+" kg·m²",x,H*.4,11,"center");
    TX(ctx,"κ = "+PL.fmt(kap,2)+" N·m/rad",x,H*.485,11,"center");
    // The signed readings follow the arm. The card describes the 30° mark.
    if (W < 500) AP.infoCard(ctx, 7, H * .13, 136, H * .237);
    TX(ctx,Math.abs(ph-Math.PI/6)<1e-8?"φ = π/6 rad":"φ = "+PL.fmt(+ph.toFixed(2),2)+" rad",Math.max(cx*.49,70),H*.205,11,"center",c);
    TX(ctx,"τ = "+PL.fmt(+torque.toFixed(3),3)+" N·m",Math.max(cx*.49,70),H*.3,11,"center");
    if(T<.5) TX(ctx,"スロー再生 ×"+PL.fmt(T/.5,2),cx*1.53,H*.205,10.5,"center");
    AP.infoCard(ctx,x-w/2,H*.536,w,H*.293);
    TX(ctx,"φ = 30°",x,H*.616,11,"center",mark);
    TX(ctx,"|τ| = "+PL.fmt(reference.torque,3)+" N·m",x,H*.701,11,"center");
    TX(ctx,"|α| = "+PL.fmt(reference.acceleration,3)+" rad/s²",x,H*.786,11,"center",c);
  };

  /* 受迫振動：馬達帶動彈簧上端上下動，資料擷取器同時畫出「驅動」與「物體」兩條曲線 */
  SC["resonance-phase-lag"] = k => {
    const { ctx, W, H, a: f, b: f0, t, s, c, v: pd, cfg } = k;
    const benchY = H * 0.9;
    AP.labRoom(ctx, W, H, benchY, {});
    const r = f / f0, amp = 1 / Math.sqrt(Math.pow(1 - r * r, 2) + Math.pow(0.35 * r, 2)), phi = pd * Math.PI / 180;
    const tt = t * 0.5, wv = PL.TAU * f, th = wv * tt, Ad=14*s,mx=W*.19, my = Math.max(68, 100 * s);
    AP.standRod(ctx, mx - 70 * s, benchY, my - 30 * s);
    AP.crossArm(ctx, mx - 70 * s, my - 20 * s, mx - 20 * s);
    ctx.fillStyle = "rgb(60,66,78)"; AP.rrPath(ctx, mx - 44 * s, my - 18 * s, 30 * s, 36 * s, 4 * s); ctx.fill();
    ctx.fillStyle = "rgb(200,206,216)"; ctx.beginPath(); ctx.arc(mx, my, 16 * s, 0, PL.TAU); ctx.fill(); ctx.strokeStyle = "rgba(40,46,56,0.7)"; ctx.lineWidth = 1; ctx.stroke();
    const crank = { x: mx + Math.cos(th) * Ad, y: my + Math.sin(th) * Ad };
    const ys = my + Math.sin(th) * Ad;
    AP.steel(ctx, mx - 20 * s, ys - 2 * s, 40 * s, 4 * s, 8);
    AP.brassDisc(ctx, crank.x, crank.y, 3.5 * s);
    AP.steel(ctx, mx - 2 * s, ys, 4 * s, 40 * s, 10);
    const yTop = ys + 40 * s, yEq = my + 160 * s, ym = yEq + Math.min(amp, 3) * Ad * Math.sin(th - phi);
    const mw = (22 + 26 * (1 - fr(f0, cfg.b))) * s, mh = mw * 0.72;
    // 馬達調速：沿馬達左半圈轉（下慢上快）；重物左緣：拉大 = 換重的物體、f₀ 變低
    k.st.g = { mx, my, s }; pin(k.st, 0, ...at(mx, my, 16 * s, 0.6 * Math.PI, 0.8 * Math.PI, fr(f, cfg.a))); pin(k.st, 1, mx - mw / 2, ym);
    D.line(ctx,mx-43*s,yEq,mx+43*s,yEq,PL.theme.pale(.54),1,[3,4]);
    D.spring(ctx,mx,yTop,mx,ym-mh/2,Math.round(6+f0),9*s,c);
    AP.massBlock(ctx, mx, ym + mh / 2, mw, mh, { color: "#e0703a", label: "m", noShadow: true });
    TX(ctx,"f = "+PL.fmt(f,2)+" Hz",mx,my-Math.max(37,36*s),11,"center");
    TX(ctx,"f₀ = "+PL.fmt(f0,2)+" Hz",mx,yEq+80*s,11,"center");
    const lw = Math.min(W * 0.56, 440 * s), lh = Math.min(H * 0.66, 300 * s);
    const scr = AP.laptop(ctx, W - lw - 18 * s, benchY - lh - 2, lw, lh);
    const gx0 = scr.x + 12 * s, gx1 = scr.x + scr.w - 12 * s, gc = scr.y + scr.h * 0.55, ga=scr.h*.206/Math.max(1,amp),span=2.5/f;
    const X = u => gx0 + u * (gx1 - gx0);
    ctx.save(); ctx.strokeStyle = "rgba(190,205,225,0.3)"; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(gx0, gc); ctx.lineTo(gx1, gc); ctx.stroke();
    const curve = (A, lag, col, dash) => { ctx.setLineDash(dash || []); ctx.strokeStyle = col; ctx.lineWidth = 2.2; ctx.beginPath(); for (let i = 0; i <= 160; i++) { const u = i / 160, tm = tt - span * (1 - u); const y = gc - A * Math.sin(wv * tm - lag); i ? ctx.lineTo(X(u), y) : ctx.moveTo(X(u), y); } ctx.stroke(); };
    curve(ga, 0, "rgba(150,200,255,0.9)", [5, 4]);
    curve(ga*amp, phi, "rgb(255,150,80)");
    ctx.setLineDash([]); ctx.restore();
    const nPk = Math.floor((wv*tt-Math.PI/2-phi-.35)/PL.TAU), tPk = (Math.PI / 2 + nPk * PL.TAU) / wv, tPk2 = tPk + phi / wv;
    const ua = 1 - (tt - tPk) / span, ub = 1 - (tt - tPk2) / span;
    const yb=scr.y+scr.h*.23;
    D.line(ctx,X(ua),yb,X(ua),gc,"#8bbcea",1,[3,3]);
    D.line(ctx,X(ub),yb,X(ub),gc,"#ffa060",1,[3,3]);
    D.line(ctx,X(ua),yb,X(ub),yb,"#f5d06a",2.4);
    const xmid=(gx0+gx1)/2;
    TX(ctx,"モーター（破線）",gx0,scr.y+scr.h-17*s,10,"left","#96ceff");
    TX(ctx,"物体（実線）",gx1,scr.y+scr.h-17*s,10,"right","#ff9650");
    TX(ctx,"φ = "+PL.fmt(pd,1)+"°",gx1,scr.y+20*s,11,"right","#ffb967");
    TX(ctx,"スロー ×0.5",gx0,scr.y+20*s,10,"left","#d2dcec");
    TX(ctx,"Δt = "+PL.fmt(phi/wv,3)+" s",xmid,scr.y-Math.max(19,14*s),11.5,"center");
    label(ctx, 20, 18, "位相差", PL.fmt(pd, 0) + "°", c);
  };

  const CAP = {
    "motion-sensor": "クラスメートが超音波センサーから遠ざかると、ノートパソコンがその場で位置－時間グラフを描く。グラフの傾きが平均の速度 v = Δx/Δt",
    "reaction-time": "危ないと気づいてからブレーキを踏むまでには反応時間があり、そのあいだ車は元の速さのまま進む：反応するまでに進む距離 d = v × t",
    "lever-machine": "てこの原理：力 × 力点のうで = 荷物 × 作用点のうで。支点が荷物に近いほど小さな力ですむ",
    "pulley-system": "滑車の組み合わせでは n 本の糸でいっしょに荷物を支えるので、理想的には重さの 1/n の力ですむ。ただし糸の端は n 倍長く引く",
    "contact-pressure": "同じ体重でも、ふれている面積が小さいほど圧力は大きい。ハイヒールは雪にしずみ、スノーシューは雪の上に浮く（p = F/A）",
    "truss-bridge": "トラスは荷重を部材に分ける。上弦は圧縮、下弦は引っ張り。橋の長さが 2 倍なら、弦材にかかる力も 2 倍",
    "water-rocket": "水が下に噴き出し、その反作用でロケットは上へ押される。推力が重力より大きくないと飛べない：a = F/m − g",
    "crumple-zone": "運動量の変化が同じなら、クラッシャブルゾーンで衝突の時間を長くすると、衝突の平均の力は小さくなる（FΔt = mΔv）",
    "skateboard-push": "2 人が押し合うと、大きさが等しく向きが逆の力積を受ける。質量の小さいほうが速くすべる",
    "energy-forms": "電気スタンドは電気エネルギーを光と熱に変える。エネルギーは消えず、失われた分の多くは熱になる",
    "simple-machine-efficiency": "ろくろを回すと軸受けの摩擦で熱が出る：入れた仕事 = 役に立つ仕事（mgh）+ 損失、効率 = 役に立つ仕事 ÷ 入れた仕事",
    "hydroelectric-power": "水が高い所から流れ落ち、重力による位置エネルギーが電気エネルギーに変わる。流量が大きく落差が高いほど、発電の電力は大きい",
    "wind-turbine": "羽根が風の運動エネルギーを受け取る。発電の電力は羽根の半径の 2 乗と風速の 3 乗に比例する",
    "cavendish-balance": "キャベンディッシュはねじればかりで 2 つの球のあいだのとても弱い万有引力を測り、そこから万有引力定数 G を求めた",
    "physical-pendulum": "実体振り子の周期は、慣性モーメントと支点から重心までの距離で決まり、長さ L = I/(md) の単振り子と同じ周期になる",
    "torsion-pendulum": "おもりを外側に動かすほど慣性モーメント I は大きくなる。同じ30°のねじれで復元トルク τ と角加速度 α を比べよう。両者の関係は τ = Iα だ。",
    "resonance-phase-lag": "加える振動数が低いと物体はいっしょに動き、固有振動数に近いと 90° 遅れて振幅が最大になり、とても高いとほぼ逆の位相になる"
  };

  /*
   * 需要「狀態」與「把手」的場景另外在這裡掛上：
   * 場景函式本身每格重畫、沒有記憶，追隨器、水柱高度這類會隨時間演化的量放在每次建置各自的 st 裡；
   * st.dt（這一格前進的時間，0 表示只重畫）、st.running、st.fresh（t = 0 還沒播放）由模板填好。
   * 把手建立後放進 st.grips，場景算出物件位置時呼叫 place()。
   */
  const GRIPS = {
    "truss-bridge": (cv, st, a, b, render, play) => {
      st.grips = [
        PL.ui.handle(cv, { label: "おもり（下に引いてからはなす）",
          onDrag: (x, y) => {
            const g = st.geo; if (!g || !st.sagF) return;
            st.grabbed = true; st.sagF.vel = 0;
            st.sagF.value = clamp(y - g.off - g.base, 0, g.max);
            render();
          },
          onRelease: () => { st.grabbed = false; play(); } }),
        // 右桌的抓點沿可見桌板移動，拖曳反解同一段行程。
        PL.ui.handle(cv, { slider: b, label: "右の台を動かし橋の支間を調整",
          toValue: x => {
            const g = st.geo, cfg = LABS["truss-bridge"].b; if (!g) return Number(b.el.value);
            const u = clamp((x - g.start) / g.travel, 0, 1);
            return cfg[1] + u * (cfg[2] - cfg[1]);
          } })
      ];
    },
    // 抓繩子自由端往下拉：重物只升高繩端的 1/n；放手重物落回
    "pulley-system": (cv, st, a, b, render) => {
      st.grips = [PL.ui.handle(cv, { label: "糸の端（下に引くと荷物が上がる）",
        onDrag: (x, y) => { const g = st.g; if (g) { st.pull = clamp((y - g.h0) / (g.n * 0.6), 0, 30 * g.s); render(); } },
        onRelease: () => { st.pull = null; render(); } })];
    }
  };

  /*
   * 驅動滑桿的把手：id → [[0 = 第一根滑桿／1 = 第二根, 名稱, (x, y, g, cfg) → 滑桿值], …]
   * g 是場景存在 st.g 的幾何量；順序對應場景裡 pin(st, i, …) 的 i。
   */
  const tall = (y, g, h0, dh, r) => inv(((g.f - y) / 0.93 / g.s - h0) / dh, r);   // 人越高越重：頭頂位置 → 體重
  const SG = {
    "motion-sensor": [[0, "終点を左右に動かし距離を調整", (x, y, g) => (x - g.x0) / g.p]],
    "reaction-time": [[0, "速度計の針を回して車速を調整", (x, y, g) => 40 * ang(g.dx, g.dy, x, y, GA, GS)],
      [1, "制動点を左右に動かし反応時間を調整", (x, y, g) => (x - g.P1) / g.v]],
    "lever-machine": [[1, "支点を左右に動かし腕の比を調整", (x, y, g) => g.L / Math.max(1, x - g.x0) - 1]],
    "contact-pressure": [[0, "人（上下に引いて体重を変える）", (x, y, g, c) => tall(y, g, 96, 56, c.a)],
      [1, "靴底の端を左右に引き接触面積を調整", (x, y, g, c) => inv(Math.pow(clamp((2 * (x - g.cx) / g.s - 10) / 96, 0, 1), 2), c.b)]],
    "water-rocket": [[0, "推力計（針を回して推力を変える）", (x, y, g) => 900 * ang(g.dx, g.dy, x, y, GA, GS)],
      [1, "水面を上下に動かし総質量を調整", (x, y, g) => 0.1 + 3.9 * (g.base - y) / g.bh]],
    "crumple-zone": [[1, "衝突の終点を左右に動かし時間を調整", (x, y, g) => 1.6 * (x - g.x0) / g.w]],
    "skateboard-push": [[1, "B さん（上下に引いて体重を変える）", (x, y, g, c) => tall(y, g, 68, 36, c.b)]],
    "energy-forms": [[0, "入力電気エネルギー（上下で太さ調整）", (x, y, g) => 2 * (y - g.ay) / g.s / 80 * 5000],
      [1, "光と熱の境界を上下に動かし効率調整", (x, y, g) => (y - g.top) / g.w * 100]],
    "simple-machine-efficiency": [[0, "バケツの高さを変え、加える仕事を調整", (x, y, g) => (g.wY - y) / g.ppm * 147 / (1 - g.loss / 100)]],
    "hydroelectric-power": [[1, "水面を上下に動かし落差を調整", (x, y, g, c) => inv(((g.gy - y) / g.s + 10 - 46) / 250, c.b)]],
    // R = r·G/(2.3r + 3.1)（畫面隨葉片自動縮放）的反函數
    "wind-turbine": [[0, "羽根の先を左右に引き半径を調整", (x, y, g) => { const u = Math.min(0.4345, (x - g.bx) / g.G); return 3.1 * u / (1 - 2.3 * u); }]],
    "cavendish-balance": [[1, "大鉛球を左右に動かし中心間距離を調整", (x, y, g, c) => inv(Math.pow(clamp(((x - g.x) / g.s - 16) / 128, 0, 1), 2), c.b)]],
    "physical-pendulum": [[1, "板の重心を上下に動かし d を調整", (x, y, g) => ((x - g.px) * Math.sin(g.th) + (y - g.py) * Math.cos(g.th)) / g.L * 1.5]],
    "torsion-pendulum": [[0, "おもりを滑らせ慣性モーメントを調整", (x, y, g, c) => {
      const u = Math.abs((x - g.cx) * Math.cos(g.ph) + (y - g.y) / g.e * Math.sin(g.ph));
      return inv(Math.pow(clamp((u / g.R - 0.28) / 0.66, 0, 1), 2), c.a);
    }]],
    "resonance-phase-lag": [[0, "モーター（上向きに回すと加速）", (x, y, g, c) => inv(ang(g.mx, g.my, x, y, 0.6 * Math.PI, 0.8 * Math.PI), c.a)],
      [1, "左右に動かす。重いほど f₀ が下がる", (x, y, g, c) => inv(1 - (2 * (g.mx - x) / g.s - 22) / 26, c.b)]]
  };

  Object.keys(LABS).forEach(id => PL.register(id, { build(root) {
    let sample;
    const api = PL.bench.instrument(root, id, LABS[id], {
      caption: CAP[id], draw: SC[id],
      minH: { "motion-sensor": 283, "reaction-time": 283, "pulley-system": 300, "truss-bridge": 308,
        "water-rocket": 291, "crumple-zone": 295, "skateboard-push": 291,
        "energy-forms": 304, "simple-machine-efficiency": 300, "hydroelectric-power": 270, "cavendish-balance": 300,
        "physical-pendulum": 320, "torsion-pendulum": 300, "resonance-phase-lag": 287 }[id],
      replayScene: id === "motion-sensor" || id === "cavendish-balance",
      sceneTime: id === "motion-sensor" ? B => B.b.get()
        : id === "cavendish-balance" ? () => 16
        // 互推結束後一秒，正、負速度與腳下第一條等時刻痕都可以對照。
        : id === "skateboard-push" ? B => 1.3 + .8 * fr(B.a.get(), B.cfg.a)
        : undefined,
      attach(st, B) {
        if(id==="torsion-pendulum") sample=()=>{
          // First crossing of the 30° reference in the original trajectory.
          const T=torsionPeriod(B.a.get(),B.b.get());
          B.time=Math.acos(Math.PI/6)*Math.max(T,.5)/PL.TAU;
          B.loop.seek(B.time); B.render();
        };
        if (GRIPS[id]) GRIPS[id](B.cv, st, B.a, B.b, () => B.render(), () => { if (B.loop && !B.loop.running) B.loop.start(); });
        if (SG[id]) st.grips = SG[id].map(([k, label, f]) => PL.ui.handle(B.cv, { slider: k ? B.b : B.a, label, toValue: (x, y) => st.g && f(x, y, st.g, B.cfg) }));
      }
    });
    if (sample) api.teacherFrame = sample;
    return api;
  } }));
})();
