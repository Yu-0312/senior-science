/* 力學與熱學 */
(function () {
  "use strict";
  const PL = window.PhysicsLab, D = PL.draw, TAU = PL.TAU;
  const AP = PL.apparatus;                    // 器材層（各 kind 場景共用）
  const color = () => PL.col("m-color", "#35e0cf");

  function topic(kind, a, b, output, calc, unit) {
    return { kind, a, b, output, calc, unit: unit || "" };
  }
  /* 從靜止放開，t 秒後剩下的比例（ω₀ = 2.8 s⁻¹）：欠阻尼取包絡線；過阻尼是兩個指數，慢的那個拖住，所以 β 再大反而回得更慢 */
  function settle(b, t) {
    if(b===2.8) return (1+b*t)*Math.exp(-b*t);
    const d=(b-2.8)*(b+2.8);
    if(d<0) return Math.exp(-b*t);
    const q = Math.sqrt(Math.max(d, 1e-9)), s1 = b - q, s2 = b + q;
    return (s2 * Math.exp(-s1 * t) - s1 * Math.exp(-s2 * t)) / (s2 - s1);
  }
  const T = {
    "apparent-weight": topic("elevator", ["乗っている人の質量 m", 20, 100, 60, "kg"], ["加速度 a", -8, 8, 2, "m/s²"], "体重計の読み N", (a, b) => a * (9.8 + b), "N"),
    "spring-series-parallel": topic("spring", ["ばね k₁", 10, 80, 35, "N/m"], ["ばね k₂", 10, 80, 50, "N/m"], "直列の合成ばね定数", (a, b) => a * b / (a + b), "N/m"),
    "center-of-mass": topic("momentum", ["左の質量", 1, 10, 3, "kg"], ["右の質量", 1, 10, 7, "kg"], "重心の位置", (a, b) => 10 * b / (a + b), "m"),
    "force-time-profile": topic("impulse", ["力積 J", 5, 80, 30, "N·s"], ["力がはたらく時間 Δt", 0.1, 4, 1, "s"], "平均の力", (a, b) => a / b, "N"),
    "rocket-equation": topic("rocket", ["噴き出す速さ vₑ", 500, 5000, 2400, "m/s"], ["質量比 m₀/m_f", 1.1, 8, 3, ""], "速度の変化 Δv", (a, b) => a * Math.log(b), "m/s"),
    "work-angle": topic("work", ["外力 F", 5, 100, 48, "N"], ["角度 θ", 0, 180, 35, "°"], "単位変位あたりの仕事", (a, b) => a * PL.cosd(b), "J/m"),
    "power-lab": topic("power", ["仕事 W", 100, 3000, 1200, "J"], ["かかった時間 t", 1, 30, 8, "s"], "平均の仕事率", (a, b) => a / b, "W"),
    "friction-thermal": topic("energy", ["摩擦係数 μ", 0.05, 1, 0.32, ""], ["すべった距離 d", 1, 20, 8, "m"], "停止までの発熱量 Q", (a, b) => a * 9.8 * b, "J"),
    "banked-curve": topic("orbit", ["カーブの半径 r", 20, 200, 85, "m"], ["傾きの角 θ", 2, 45, 18, "°"], "設計速度", (a, b) => Math.sqrt(a * 9.8 * Math.tan(b * Math.PI / 180)), "m/s"),
    // β 上限 6 s⁻¹：要能超過 ω₀ ≈ 2.8，才看得到臨界與過阻尼
    "damped-oscillation": topic("oscillation", ["はじめの振幅 A₀", 1, 12, 7, "cm"], ["減衰 β", 0.05, 6, 0.3, "s⁻¹"], "5 秒後に残る振幅", (a, b) => a * settle(b, 5), "cm"),
    // 交換頻率＝模態差 (ω₂ − ω₁)/2π，不是 √(κ/m)/2π（見 SC 的耦合振子）
    "coupled-oscillators": topic("oscillation", ["結合ばねのばね定数", 1, 30, 6, "N/m"], ["質量 m", 0.2, 5, 1, "kg"], "やりとりの振動数", (a, b) => (Math.sqrt(40 + 2 * a) - Math.sqrt(40)) / Math.sqrt(b) / TAU, "Hz"),
    "hydrostatic-pressure": topic("thermal", ["深さ h", 0, 30, 12, "m"], ["液体の密度 ρ", 600, 1400, 1000, "kg/m³"], "ゲージ圧", (a, b) => a * b * 9.8 / 1000, "kPa"),
    "phase-change": topic("thermal", ["質量 m", 0.1, 4, 1, "kg", 0.01, 2], ["加熱の電力", 100, 2000, 800, "W", 1, 0], "とけるまでの時間", (a, b) => a * 334000 / b, "s")
  };

  const fillPill = (ctx, x, y, t, v, w, c) => PL.apparatus.readoutPill(ctx, x, y, t, v, c, w);

  /* 場景共用小工具 */
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const fr = (v, r) => clamp((v - r[1]) / Math.max(1e-9, r[2] - r[1]), 0, 1);
  const rad = d => d * Math.PI / 180;
  const isL = () => PL.theme.isLight();
  const noteC = (ctx, col, x, y, w, h) => PL.theme.note(ctx, col, x, y, w, h);
  function poly(ctx, pts, fill, stroke) {
    ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)); ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 1; ctx.stroke(); }
  }
  /* 木地板（側視）：floorY 以下 */
  function woodFloor(ctx, W, H, floorY) {
    const L = isL();
    const g = ctx.createLinearGradient(0, floorY, 0, H);
    g.addColorStop(0, L ? "#caa27a" : "#4a3626"); g.addColorStop(1, L ? "#b08558" : "#33251a");
    ctx.fillStyle = g; ctx.fillRect(0, floorY, W, H - floorY);
    noteC(ctx, L ? "#c09670" : "#402e20", 0, floorY, W, H - floorY);
    ctx.strokeStyle = L ? "rgba(110,70,36,0.3)" : "rgba(0,0,0,0.35)"; ctx.lineWidth = 1;
    for (let i = 1; i < 5; i++) { const y = Math.round(floorY + (H - floorY) * i * i / 25) + 0.5; ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
    ctx.fillStyle = L ? "rgba(255,244,222,0.5)" : "rgba(255,255,255,0.06)"; ctx.fillRect(0, floorY, W, 1.5);
  }

  const SC = {};
  /* 把手建立函式：GRIPS[id](st) 建置時呼叫一次 */
  const GRIPS = {};
  /* 簡式把手：GR[id]＝滑桿 a／b（- 為自訂）＋名稱；場景每格 gp() 放置，NaN 隱藏 */
  const GR = {
    "apparent-weight": ["b加速度の矢印"],
    "spring-series-parallel": ["aばね k₁ の下端", "b直列のおもり"],
    "force-time-profile": ["bF–t パルスの終わり", "aF–t パルスのピーク"],
    "rocket-equation": ["b燃料の液面"],
    "work-angle": ["b糸を引く手", "a引く力の矢印"],
    "power-lab": ["b巻き上げ機の速さ"],
    "friction-thermal": ["b止まる位置の旗"],
    "banked-curve": ["a上から見たコース", "b路面の外側のふち"],
    "damped-oscillation": ["a台車（引いてからはなす）", "b風よけの厚紙"],
    "coupled-oscillators": ["-振動子 1（引いてからはなす）"],
    "hydrostatic-pressure": ["aダイバー"],
    "phase-change": ["bホットプレートのつまみ", "a初めの氷の質量"]
  };
  const inv = (u, r) => r[1] + u * (r[2] - r[1]);
  function gp(k, i, x, y, f) { const h = k.st.gr[i]; if (h) { h.f = f; h.place(x, y); } }
  // 旋鈕：270° 行程（同 AP.powerSupply），繞軸轉
  function knob(k, i, kx, ky, R, r, v) {
    const a = Math.PI * (1.5 * fr(v, r) - 1.25);
    gp(k, i, kx + Math.cos(a) * R, ky + Math.sin(a) * R, (x, y) => { const b = ((Math.atan2(y - ky, x - kx) / Math.PI + 1.25) % 2 + 2) % 2; return inv(b > 1.75 ? 0 : b / 1.5, r); });
  }
  // 拖曳中凍結場景時間
  const hold = k => { const S = k.st; S.o = (S.o || 0) + (S.gr.some(h => h.dragging) ? k.dt : 0); return k.t - S.o; };

  /* 電梯體重計：車廂固定，樓層相對捲動 */
  SC["apparent-weight"] = k => {
    const { ctx, W, H, a: m, b: acc, t, s, c, v: N } = k;
    const L = isL();
    const floorH = Math.max(64, 112 * s), pxPerM = floorH / 3.2;
    const tau = k.once(3), disp = 0.5 * acc * tau * tau * pxPerM;
    k.cv.state = { tau };
    const shaftW = Math.min(W * 0.36, 260 * s), sx = W / 2 - shaftW / 2;
    let g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, L ? "#efe9df" : "#1b2230"); g.addColorStop(1, L ? "#e3dbce" : "#141a24");
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    noteC(ctx, L ? "#e9e2d7" : "#18202b", 0, 0, W, H);
    g = ctx.createLinearGradient(sx, 0, sx + shaftW, 0);
    g.addColorStop(0, L ? "#a4a8ae" : "#262b33"); g.addColorStop(0.5, L ? "#c4c7cc" : "#343a44"); g.addColorStop(1, L ? "#9aa0a7" : "#22262d");
    ctx.fillStyle = g; ctx.fillRect(sx, 0, shaftW, H);
    noteC(ctx, L ? "#b4b8bd" : "#2e333c", sx, 0, shaftW, H);
    AP.steel(ctx, sx + 7 * s, 0, 5 * s, H, -12); AP.steel(ctx, sx + shaftW - 12 * s, 0, 5 * s, H, -12);
    const cabY = H * 0.8;
    const q0 = Math.floor((disp - (H - cabY)) / floorH) - 1, q1 = Math.ceil((disp + cabY) / floorH) + 1;
    for (let q = q0; q <= q1; q++) {
      const y = cabY + disp - q * floorH;
      if (y < -floorH || y > H + floorH) continue;
      ctx.fillStyle = L ? "#a39b8f" : "#2d333d";
      ctx.fillRect(0, y, sx, 8 * s); ctx.fillRect(sx + shaftW, y, W - sx - shaftW, 8 * s);
      ctx.fillStyle = L ? "rgba(80,80,86,0.3)" : "rgba(0,0,0,0.35)";
      ctx.fillRect(sx + 14 * s, y, shaftW - 28 * s, 5 * s);
      const dh = Math.min(floorH * 0.66, 84 * s), dw = Math.min(40 * s, sx * 0.4), dx = sx - dw - 10 * s;
      AP.steel(ctx, dx - 3 * s, y - dh - 3 * s, dw + 6 * s, 3 * s, 10);
      g = ctx.createLinearGradient(dx, 0, dx + dw, 0);
      g.addColorStop(0, "rgb(170,178,188)"); g.addColorStop(0.5, "rgb(214,220,228)"); g.addColorStop(1, "rgb(160,168,178)");
      ctx.fillStyle = g; ctx.fillRect(dx, y - dh, dw, dh);
      ctx.fillStyle = "rgba(40,48,60,0.6)"; ctx.fillRect(dx + dw / 2 - 0.5, y - dh, 1, dh);
      if (y - 12 * s > (W < 620 ? 96 : 15) && y - 12 * s < H - 5) D.text(ctx, (q + 12) + "F", sx + shaftW + 12 * s, y - 12 * s, { color: L ? "rgba(70,64,56,0.75)" : "rgba(220,226,236,0.6)", size: 12, weight: "700" });
    }
    const cw = shaftW - 32 * s, ch = Math.min(H * .64, 287 * s), cx0 = W / 2 - cw / 2, cy0 = cabY - ch;
    ctx.strokeStyle = L ? "rgba(70,74,82,0.9)" : "rgba(150,158,170,0.8)"; ctx.lineWidth = 1.6;
    for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.moveTo(W / 2 + i * 6 * s, 0); ctx.lineTo(W / 2 + i * 6 * s, cy0 - 8 * s); ctx.stroke(); }
    AP.steel(ctx, W / 2 - 22 * s, cy0 - 10 * s, 44 * s, 10 * s, 6);
    g = ctx.createLinearGradient(cx0, 0, cx0 + cw, 0);
    g.addColorStop(0, "rgb(146,154,166)"); g.addColorStop(0.5, "rgb(206,212,220)"); g.addColorStop(1, "rgb(136,144,156)");
    ctx.fillStyle = g; ctx.fillRect(cx0, cy0, cw, ch);
    const ix = cx0 + 7 * s, iy = cy0 + 7 * s, iw = cw - 14 * s, ih = ch - 14 * s;
    g = ctx.createLinearGradient(0, iy, 0, iy + ih);
    g.addColorStop(0, "rgb(255,249,230)"); g.addColorStop(1, "rgb(230,220,196)");
    ctx.fillStyle = g; ctx.fillRect(ix, iy, iw, ih);
    noteC(ctx, "rgb(245,237,216)", ix, iy, iw, ih);
    ctx.save(); ctx.shadowColor = "rgba(255,240,190,0.9)"; ctx.shadowBlur = 12;
    ctx.fillStyle = "rgb(255,252,236)"; ctx.fillRect(W / 2 - iw * 0.25, iy + 2, iw * 0.5, 4 * s); ctx.restore();
    AP.steel(ctx, ix + 4 * s, iy + ih * 0.56, iw - 8 * s, 3 * s, 20);
    const fy = cabY - 7 * s;
    ctx.fillStyle = "rgb(120,112,100)"; ctx.fillRect(ix, fy - 3 * s, iw, 3 * s);
    const scW = 58 * s, scH = 7 * s;
    ctx.fillStyle = "rgb(238,241,245)"; AP.rrPath(ctx, W / 2 - scW / 2, fy - 3 * s - scH, scW, scH, 2.5 * s); ctx.fill();
    ctx.strokeStyle = "rgba(60,68,80,0.5)"; ctx.lineWidth = 1; ctx.stroke();
    ctx.fillStyle = "rgb(30,44,38)"; ctx.fillRect(W / 2 + scW * 0.1, fy - 3 * s - scH + 1.8 * s, scW * 0.3, scH - 3.6 * s);
    const ph = ih * (0.46 + 0.3 * fr(m, k.cfg.a)), feet = fy - 3 * s - scH;
    AP.person(ctx, W / 2 - 6 * s, feet, ph, { shirt: "#3f7fcf", facing: 1 });
    AP.lcd(ctx, ix + 8 * s, iy + 10 * s, Math.min(iw - 16 * s, Math.max(84, 112 * s)), Math.max(18, 20 * s), PL.fmt(N, 0) + " N", { color: "rgb(255,150,90)" });
    const kF = 98 * s / Math.max(N, m * 9.8), axx = W / 2 + ph * .16 + 8 * s;
    D.arrow(ctx, axx, feet - 1, axx, feet - 1 - N * kF, { color: "#2f7fd8", width: 2.6, label: "N", lx: -6, ly: -8 });
    const by = feet - 102 * s;
    D.arrow(ctx, axx + 18 * s, by, axx + 18 * s, by + m * 9.8 * kF, { color: PL.col("danger"), width: 2.6, label: "mg", lx: 4, ly: 4 });
    const aX = sx + shaftW + Math.max(71, 86 * s), aY = H * .58;
    if (Math.abs(acc) > 0.05) D.arrow(ctx, aX, aY, aX, aY - acc * 9 * s, { color: PL.col("warn"), width: 3.2, label: "a" });
    else D.text(ctx, "a = 0", aX, aY, { color: PL.col("warn"), size: 12, align: "center", weight: "700" });
    gp(k, 0, aX, aY - acc * 9 * s, (x, y) => (aY - y) / (9 * s));
    AP.infoCard(ctx, 9 * s, H * .34, sx - 20 * s, 73);
    for (const [i, line] of ["N − mg = ma", "mg = " + PL.fmt(m * 9.8, 0) + " N", "ma = " + PL.fmt(m * acc, 0) + " N"].entries())
      D.text(ctx, line, sx / 2, H * .34 + 19 + i * 21, { color: PL.col("text"), weight: "700", size: 11, align: "center" });
    const up = acc > 0.05, dn = acc < -0.05;
    D.text(ctx, up ? "重く感じる：N > mg" : dn ? "軽く感じる：N < mg" : "N = mg", W - 18 * s, W < 600 ? 47 : 78, { color: up ? PL.col("danger") : dn ? PL.col("accent-2") : c, size: 12.5, align: "right", weight: "700" });
    fillPill(ctx, W - 148, 20, "体重計の読み", PL.fmt(N, 0) + " N", 128, c);
  };

  /* 彈簧串聯與並聯：各吊 200 g 砝碼 */
  SC["spring-series-parallel"] = k => {
    const { ctx, W, H, a: k1, b: k2, t, s, c, v: kS } = k;
    const benchY = H - Math.max(22, 24 * s);
    AP.labRoom(ctx, W, H, benchY, {});
    const F = .2 * 9.8, L0 = Math.max(31, 40 * s), topY = Math.max(62 * s, 53);      // 200 g 砝碼
    const weightW = Math.max(43, 46 * s), weightH = Math.max(20, 24 * s);
    const pxPerM = (benchY - 18 * s - topY - 2 * L0 - 8 - weightH) / .405;
    const wob = 1 + .025 * Math.exp(-t * .8) * Math.sin(t * 3.4);
    k.cv.state = { wob };
    const col1 = "#3f86d6", col2 = "#e0843a";
    const R1 = (5 + 4 * fr(k1, k.cfg.a)) * s, R2 = (5 + 4 * fr(k2, k.cfg.b)) * s;
    const xS = W * .18, xP = W * .65;
    [xS, xP].forEach(x => { AP.standRod(ctx, x - 80 * s, benchY, topY - 28 * s); AP.crossArm(ctx, x - 80 * s, topY - 16 * s, x); });
    const pale = PL.theme.pale(.7), ruler = xS + Math.max(29, 36 * s);
    const e1 = F / k1 * pxPerM * wob, e2 = F / k2 * pxPerM * wob;
    let y = topY - 8 * s;
    D.spring(ctx, xS, y, xS, y + L0 + e1, 9, R1, col1); y += L0 + e1;
    ctx.strokeStyle = "rgb(150,160,176)"; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(xS, y + 3 * s, 3.5 * s, 0, PL.TAU); ctx.stroke();
    // 拉 k₁ 下端／砝碼＝伸長量 → k = F/x
    const ey = (Y, y0) => F * pxPerM / Math.max(1e-3, Y - y0 - L0);
    gp(k, 0, xS, y + 3 * s, (x, Y) => ey(Y - 3 * s, topY - 8 * s));
    y += 6 * s; const y1 = y;
    D.spring(ctx, xS, y, xS, y + L0 + e2, 9, R2, col2); y += L0 + e2;
    AP.weight(ctx, xS, y + 6, weightW, weightH, "200 g");
    gp(k, 1, xS, y + 6 + weightH * .5, (x, Y) => ey(Y - 6 - weightH * .5, y1));
    const natS = topY - 8 * s + 2 * L0 + 6 * s;
    AP.ruler(ctx, ruler, natS, benchY - 14 * s, pxPerM / 100);
    D.line(ctx, xS - 24 * s, natS, ruler, natS, pale, 1, [4, 3]);
    D.text(ctx, "自然の長さ", ruler - 3, natS - 6, { color: PL.col("text-dim"), size: 9.5 });
    D.line(ctx, xS + 18 * s, y, ruler, y, c, 2);
    const extension = (edge, Y, e) => {
      // 數字與尺保持一條水平對線；最窄時用 cm 直接標量，不跨越中間的立柱。
      const value = (W < 600 ? "" : "x = ") + PL.fmt(e / pxPerM * 100, 2) + " cm";
      D.text(ctx, value, edge + 5, Y + 4, { color: c, size: 11, weight: "700" });
    };
    extension(ruler + 26, y, e1 + e2);
    D.text(ctx, "k₁", xS - R1 - 10, topY + (L0 + e1) / 2, { align: "right", color: col1, size: 11, weight: "700" });
    D.text(ctx, "k₂", xS - R2 - 10, topY + L0 + e1 + (L0 + e2) / 2, { align: "right", color: col2, size: 11, weight: "700" });
    const eP = F / (k1 + k2) * pxPerM * wob;
    AP.steel(ctx, xP - 28 * s, topY - 6 * s, 56 * s, 6 * s, 8);
    D.spring(ctx, xP - 16 * s, topY, xP - 16 * s, topY + L0 + eP, 9, R1, col1);
    D.spring(ctx, xP + 16 * s, topY, xP + 16 * s, topY + L0 + eP, 9, R2, col2);
    AP.steel(ctx, xP - 26 * s, topY + L0 + eP, 52 * s, 5 * s, 6);
    AP.weight(ctx, xP, topY + L0 + eP + 5 * s + 7, weightW, weightH, "200 g");
    const edgeP = xP + Math.max(29, 36 * s);
    AP.ruler(ctx, edgeP, topY + L0, Math.min(H * .75 - 36, topY + L0 + .2 * pxPerM + 35 * s), pxPerM / 100);
    D.line(ctx, xP - 30 * s, topY + L0, edgeP, topY + L0, pale, 1, [4, 3]);
    D.line(ctx, xP + 20 * s, topY + L0 + eP, edgeP, topY + L0 + eP, c, 2);
    extension(edgeP + 26, topY + L0 + eP, eP);
    const origin = W * .62, span = W * .33, yy = H * .75;
    const share = k1 / (k1 + k2);
    D.text(ctx, "F₁ + F₂ = 1.96 N", origin + span / 2, yy - 13, { color: PL.col("text"), size: 11, align: "center" });
    D.line(ctx, origin, yy, origin + share * span, yy, col1, 10);
    D.line(ctx, origin + share * span, yy, origin + span, yy, col2, 10);
    D.text(ctx, PL.fmt(share * F, 2) + " N", origin, yy + 24, { color: col1, size: 11, weight: "700" });
    D.text(ctx, PL.fmt((1 - share) * F, 2) + " N", origin + span, yy + 24, { color: col2, size: 11, weight: "700", align: "right" });
    D.text(ctx, "直列：k = k₁k₂ / (k₁ + k₂)", W * .26, Math.max(20, 24 * s), { color: PL.col("text"), size: 11.5, align: "center", weight: "700" });
    D.text(ctx, "並列：k = k₁ + k₂", W * .744, Math.max(20, 24 * s), { color: PL.col("text"), size: 11.5, align: "center", weight: "700" });
    D.text(ctx, "k = " + PL.fmt(kS, 2) + " N/m", W * .246, H - 8, { color: c, size: 11, align: "center", weight: "700" });
    D.text(ctx, "k = " + PL.fmt(k1 + k2, 2) + " N/m", W * .744, H - 8, { color: c, size: 11, align: "center", weight: "700" });
  };

  /* 質心：木尺質量忽略，I = m₁d₁² + m₂d₂²、τ = g(m₂d₂ − m₁d₁)cosθ；條件一改就扶平，播放才放手 */
  GRIPS["center-of-mass"] = (st, B) => {
    // 支點不在滑桿中，換節點時也要回到同一個 5 m 的刀口位置。
    B.resetPivot = () => Object.assign(st, { xf: 5, th: 0, om: 0, released: false, holding: false });
    B.resetPivot();
    st.grip = PL.ui.handle(st.cv, { label: "刃の支点（左右に動かす）",
      onDrag: x => {
        const g = st.geo; if (!g) return;
        let m = clamp((x - g.x0) / g.Lp * 10, 0.3, 9.7);
        // 靠近質心吸附，否則對不準
        if (Math.abs(m - g.xc) < 0.15) m = g.xc;
        st.xf = m; st.holding = true; st.redraw();
      },
      onRelease: () => { st.holding = false; st.redraw(); } });
  };
  SC["center-of-mass"] = k => {
    const { ctx, W, H, a: m1, b: m2, s, c, v: xc, dt } = k;
    const S = k.st || {};
    const benchY = H * 0.82;
    AP.labRoom(ctx, W, H, benchY, {});
    const Lp = Math.min(W * 0.72, 600 * s), x0 = W / 2 - Lp / 2;
    const kh = Math.max(46, 54 * s), plankH = Math.max(12, 12 * s), pivotY = benchY - 6 - kh, plankY = pivotY - plankH;
    const xfm = S.xf == null ? xc : S.xf, xf = x0 + xfm / 10 * Lp;
    S.geo = { x0, Lp, xc };
    const key = [m1, m2, xfm, W, H].join("|");
    if (S.key !== key || k.clock < (S.lastClock || 0) || S.holding) { S.th = 0; S.om = 0; S.released = false; }
    S.key = key; S.lastClock = k.clock;
    const d1 = xfm, d2 = 10 - xfm, net = m2 * d2 - m1 * d1;      // 合力矩/g，順時針為正
    const balanced = Math.abs(net) < 1e-3;
    const hgt = benchY - pivotY;
    const thR = Math.asin(clamp(hgt / (x0 + Lp + 10 * s - xf), 0, 1)), thL = -Math.asin(clamp(hgt / (xf - x0 + 10 * s), 0, 1));
    if (dt > 0 && k.st && !S.holding) {
      S.released = true;
      if (!balanced) {
        const I = m1 * d1 * d1 + m2 * d2 * d2;
        let left = Math.min(dt, 0.1);
        while (left > 1e-6) {
          const h = Math.min(left, 1 / 240);
          S.om += 9.8 * net * Math.cos(S.th) / I * h; S.th += S.om * h; left -= h;
          if (S.th > thR || S.th < thL) { S.th = clamp(S.th, thL, thR); S.om = Math.abs(S.om) < 0.3 ? 0 : -0.2 * S.om; }
        }
      }
    }
    const th = S.th || 0, cth = Math.cos(th), sth = Math.sin(th);
    k.cv.state = { xfm, th };
    const rot = (x, y) => ({ x: xf + (x - xf) * cth - (y - pivotY) * sth, y: pivotY + (x - xf) * sth + (y - pivotY) * cth });
    AP.knifeEdge(ctx, xf, pivotY, kh, 46 * s);
    if (S.grip) S.grip.place(xf, pivotY + kh * 0.62);
    ctx.save(); ctx.translate(xf, pivotY); ctx.rotate(th); ctx.translate(-xf, -pivotY);
    const g = ctx.createLinearGradient(0, plankY, 0, plankY + plankH);
    g.addColorStop(0, "rgb(246,222,150)"); g.addColorStop(1, "rgb(204,168,92)");
    ctx.fillStyle = g; ctx.fillRect(x0 - 10 * s, plankY, Lp + 20 * s, plankH);
    ctx.strokeStyle = "rgba(110,80,30,0.7)"; ctx.lineWidth = 1; ctx.strokeRect(x0 - 10 * s, plankY, Lp + 20 * s, plankH);
    ctx.save(); ctx.font = Math.max(9, 8 * s) + "px system-ui,sans-serif"; ctx.textAlign = "center";
    for (let i = 0; i <= 20; i++) {
      const x = Math.round(x0 + i / 20 * Lp) + 0.5;
      ctx.strokeStyle = "rgba(60,44,16,0.8)"; ctx.beginPath(); ctx.moveTo(x, plankY); ctx.lineTo(x, plankY + (i % 2 ? 3 : 6) * s); ctx.stroke();
      if (i % 2 === 0 && i > 0 && i < 20) { ctx.fillStyle = "rgba(60,44,16,0.9)"; ctx.fillText(String(i / 2), x, plankY + plankH - 1.5 * s); }
    }
    ctx.restore();
    const side = m => Math.max(17, (16 + 30 * Math.sqrt(m / 10)) * s);
    AP.massBlock(ctx, x0, plankY, Math.max(52, side(m1)), side(m1), { color: "#d0643a", label: PL.fmt(m1, 1) + " kg" });
    AP.massBlock(ctx, x0 + Lp, plankY, Math.max(52, side(m2)), side(m2), { color: "#3f7fcf", label: PL.fmt(m2, 1) + " kg" });
    const xcp = x0 + xc / 10 * Lp, r = 7 * s, my = plankY + plankH / 2;
    [0, 1, 2, 3].forEach(q => { ctx.fillStyle = q % 2 ? "#1d232c" : "#f4f4f0"; ctx.beginPath(); ctx.moveTo(xcp, my); ctx.arc(xcp, my, r, q * Math.PI / 2, (q + 1) * Math.PI / 2); ctx.closePath(); ctx.fill(); });
    ctx.strokeStyle = "#1d232c"; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(xcp, my, r, 0, PL.TAU); ctx.stroke();
    ctx.restore();
    if (!S.released && !balanced) AP.hand(ctx, net > 0 ? x0 + Lp - 34 * s : x0 + 34 * s, pivotY, 1, 0.72 * s, { ang: -Math.PI / 2 });
    const p1 = rot(x0, plankY), p2 = rot(x0 + Lp, plankY), pc = rot(xcp, my);
    D.arrow(ctx, p1.x, p1.y, p1.x, p1.y + m1 * 8 * s, { color: PL.col("danger"), width: 2.2 });
    D.arrow(ctx, p2.x, p2.y, p2.x, p2.y + m2 * 8 * s, { color: PL.col("danger"), width: 2.2 });
    const yb = benchY + 18 * s, c1 = isL() ? "#8a3412" : "#d0643a", c2 = isL() ? "#1d4f9a" : "#3f7fcf";
    D.arrow(ctx, xf, yb, x0, yb, { color: c1, width: 2 });
    D.arrow(ctx, xf, yb, x0 + Lp, yb, { color: c2, width: 2 });
    // ℓ 以可移動的刀口為原點。d 以黑白質心標記為原點，與下方的距離比對應。
    const compact = H < 340, bottom = Math.min(H - 6, yb + Math.max(16, 16 * s));
    D.text(ctx, "ℓ₁ = " + PL.fmt(d1, 2) + " m", Math.max(46, (x0 + xf) / 2), bottom, { color: c1, size: 11, align: "center", weight: "700" });
    D.text(ctx, "ℓ₂ = " + PL.fmt(d2, 2) + " m", Math.min(W - 46, (xf + x0 + Lp) / 2), bottom, { color: c2, size: 11, align: "center", weight: "700" });
    const mx = W / 2, my0 = W < 530 ? H * .234 : Math.max(80, H * .29), armScale = W * 0.38 / Math.max(40, m1 * d1, m2 * d2);
    ctx.save();
    ctx.fillStyle = PL.theme.pale(0.16); ctx.fillRect(W * 0.12, my0, W * 0.76, 10 * s);
    ctx.fillStyle = c1; ctx.fillRect(mx, my0, -m1 * d1 * armScale, 10 * s);
    ctx.fillStyle = c2; ctx.fillRect(mx, my0, m2 * d2 * armScale, 10 * s);
    ctx.fillStyle = PL.col("text"); ctx.fillRect(mx - 1, my0 - 5 * s, 2, 20 * s);
    ctx.restore();
    D.text(ctx, "m₁ℓ₁ = " + PL.fmt(m1 * d1, 1) + " kg·m", W * 0.27, my0 - 9 * s, { color: c1, size: 12, align: "center", weight: "700" });
    D.text(ctx, "m₂ℓ₂ = " + PL.fmt(m2 * d2, 1) + " kg·m", W * 0.73, my0 - 9 * s, { color: c2, size: 12, align: "center", weight: "700" });
    const msg = balanced ? ["手を離しても水平を保つ", c]
      : !S.released ? ["支点を動かし、再生で手を離す", PL.col("warn")]
      : [(net > 0 ? "右側の力のモーメントが大きい：定規は時計回りに右へ倒れる" : "左側の力のモーメントが大きい：定規は反時計回りに左へ倒れる"), PL.col("danger")];
    if (!compact || W < 530) D.text(ctx, msg[0], mx, my0 + Math.max(29, 36 * s), { color: msg[1], size: 11.5, align: "center", weight: "700" });
    if (Math.abs(th) < 1e-5) {
      const dy = Math.max(my0 + (compact ? 29 : 68) * s, plankY - Math.max(side(m1), side(m2)) - 20 * s);
      for (const [x, mass, color, d, sym] of [[x0, m1, c1, xc, "d₁"], [x0 + Lp, m2, c2, 10 - xc, "d₂"]]) {
        D.line(ctx, x, dy, xcp, dy, color, 1.8);
        D.line(ctx, x, dy - 4, x, dy + 4, color, 1.5);
        D.line(ctx, x, dy + 4, x, plankY - side(mass), color, 1, [3, 3]);
        D.text(ctx, sym + " = " + PL.fmt(d, 2) + " m", PL.clamp((x + xcp) / 2, 46, W - 46), dy - 7, { color, size: 12, align: "center", weight: "700" });
      }
      D.line(ctx, xcp, dy - 4, xcp, my - r, PL.col("text"), 1.6, [4, 3]);
      D.disc(ctx, xcp, dy, 3.5, { fill: PL.col("text") });
    }
    D.text(ctx, "重心", pc.x + (xc < 5 ? 6 : -6), pc.y - r - 7, { color: PL.col("text"), size: 11, align: xc < 5 ? "left" : "right", weight: "700" });
    fillPill(ctx, 18, 18, "重心の位置（左端から）", PL.fmt(xc, 2) + " m", 132, c);
  };

  // A stopped bench may still have a pending play-button hint. Drop its
  // sample buffer as soon as this instrument is closed or built again.
  GRIPS["force-time-profile"] = st => {
    PL._hooks.current()?.dispose(() => {
      if(st.pulsePlot)st.pulsePlot.points=null;
      st.pulsePlot=null;
    });
  };

  // Keep a single calibration per sensor. Translated captions, theme colors
  // and the placement of labels are resolved on every draw.
  const pulseSteps=[8,6,5,4,3,2.4,2,1.6,1.2,1];
  function impulseScale({a:J,b:dt,v:Favg,st}){
    const plot=st.pulsePlot ??= {points:new Float64Array(2*73)};
    if(plot.J===J && plot.dt===dt && plot.Favg===Favg && plot.fmt===PL.fmt)return plot;
    const Fpk=Math.PI*J/(2*dt);
    // Couple the horizontal and vertical zooms. At fixed J their product is
    // constant, so stretching a pulse preserves its visible area as well as
    // its integral. The graph is linear. Both drag handles invert the zoom.
    const width=.48+.42*Math.log(dt/.1)/Math.log(40);
    const height=(.34+.58*Math.log(J/5)/Math.log(16))*.48/width;
    const T0=dt/width,F0=Fpk/height;
    function lastTick(limit){
      const step=10**Math.floor(Math.log10(limit));
      for(const unit of pulseSteps)if(unit*step<=limit)return +(unit*step).toPrecision(4);
      return +step.toPrecision(4);
    }
    const tTick=lastTick(.98*T0),fTick=lastTick(.98*F0);
    plot.J=J;plot.dt=dt;plot.Favg=Favg;plot.fmt=PL.fmt;
    plot.Fpk=Fpk;plot.width=width;plot.T0=T0;plot.F0=F0;plot.from=-1;
    plot.tTick=tTick;plot.fTick=fTick;
    plot.tMid=PL.fmt(tTick/2,2);plot.tEnd=PL.fmt(tTick,2);
    plot.fMid=PL.fmt(fTick/2,1);plot.fEnd=PL.fmt(fTick,1);
    plot.average=PL.fmt(Favg,2);plot.peak=PL.fmt(Fpk,2);
    plot.total=PL.fmt(J,1);plot.duration=PL.fmt(dt,2);
    return plot;
  }

  /* 力感測器與 F–t 圖：小車撞緩衝器 */
  SC["force-time-profile"] = k => {
    const {ctx, W, H, a:J, b:dt, s, c, v:Favg} = k;
    const benchY=H*.885, compact=W<520;
    AP.labRoom(ctx,W,H,benchY,{});
    // The vertical axis is the magnitude of the force on the cart.
    // For a lossless rebound J=2 m v_in. During contact v=v_in cos(πt/Δt)
    // and compression=v_in Δt sin(πt/Δt)/π. The rig is drawn to fit.
    const mass=.5, entry=J/(2*mass);
    const scale=impulseScale(k);
    const {Fpk,width,T0,F0,tTick,fTick}=scale;
    const displayTime=.35+dt*.5, tau=k.once(1.2+displayTime+.8);
    const u=(tau-1.2)/displayTime;
    const phase=u<1e-10?0:u>1-1e-10?1:Math.abs(u-.5)<1e-10?.5:u,tc=dt*phase;
    const inC=phase>0&&phase<1, done=phase===1;
    const pulse=inC?Math.sin(Math.PI*phase):0, Fnow=Fpk*pulse;
    const cosine=phase===.5?0:Math.cos(Math.PI*phase);
    const Jnow=J*(1-cosine)/2,velocity=entry*cosine;
    const lw=.526*W,lh=.716*H,lx=Math.max(11,17*s);
    const scr=AP.laptop(ctx,lx,benchY-lh-2,lw,lh);
    const left=scr.x+(F0>=1000?38:32),right=scr.x+scr.w-12;
    const top=scr.y+(compact?24:30),bottom=scr.y+scr.h-(compact?20:25);
    const X=t=>left+(right-left)*t/T0,Y=f=>bottom-(bottom-top)*f/F0;
    const gold="#ffd071",blue="#81ceff",mint="#6cf2c7",paper="#e4f0ff";
    ctx.save();
    const display=(str,x,y,align="center",col=paper,bold=false)=>{
      ctx.font=(bold?"700 ":"500 ")+(compact?10:12)+"px system-ui,sans-serif";
      ctx.fillStyle=col;ctx.textAlign=align;ctx.textBaseline="middle";ctx.fillText(str,x,y);
    };
    const segment=(x,y,x1,y1,col,w=1,dash=[])=>{
      ctx.strokeStyle=col;ctx.lineWidth=w;ctx.setLineDash(dash);
      ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x1,y1);ctx.stroke();
    };
    for(let i=1;i<=4;i++){
      const a=tTick*i/4,b=fTick*i/4,grid=i%2?"#2b3b4e":"#45586d";
      segment(X(a),top,X(a),bottom+3,grid);
      segment(left-3,Y(b),right,Y(b),grid);
      if(!(i%2)){
        display(i===2?scale.tMid:scale.tEnd,X(a),bottom+12);
        display(i===2?scale.fMid:scale.fEnd,left-5,Y(b),"right");
      }
    }
    segment(left,top,left,bottom,paper,1.2);
    segment(left,bottom,right,bottom,paper,1.2);
    display("0",left-3,bottom+11,"right");
    display("F (N)",scr.x+6,scr.y+12,"left",paper,true);
    display("t (s)",scr.x+scr.w-7,scr.y+12,"right",paper,true);
    display("F̄ = "+scale.average+" N",scr.x+scr.w*.53,scr.y+12,"center",gold,true);
    // The area and its outline follow the same 73 samples. Keep only the
    // last segment in screen coordinates, reusable on either side of contact.
    function curve(from,to){
      const xy=scale.points;
      ctx.beginPath();
      if(scale.from===from && scale.to===to && scale.left===left && scale.right===right &&
         scale.top===top && scale.bottom===bottom){
        ctx.moveTo(xy[0],xy[1]);
        for(let i=2;i<xy.length;i+=2)ctx.lineTo(xy[i],xy[i+1]);
        return;
      }
      scale.from=from;scale.to=to;scale.left=left;scale.right=right;
      scale.top=top;scale.bottom=bottom;
      for(let i=0;i<=72;i++){
        const q=from+(to-from)*i/72,x=X(dt*q),y=Y(Fpk*Math.sin(Math.PI*q));
        xy[2*i]=x;xy[2*i+1]=y;
        i?ctx.lineTo(x,y):ctx.moveTo(x,y);
      }
    }
    if(!done){
      curve(phase,1);ctx.setLineDash([5,3]);ctx.strokeStyle=blue;ctx.lineWidth=2;ctx.stroke();
    }
    if(phase>0){
      curve(0,phase);ctx.lineTo(X(tc),bottom);ctx.closePath();
      ctx.fillStyle="rgba(61,227,182,.28)";ctx.fill();
      curve(0,phase);ctx.strokeStyle=mint;ctx.setLineDash([]);ctx.lineWidth=2.3;ctx.stroke();
      if(inC)segment(X(tc),bottom,X(tc),Y(Fnow),mint,1.25);
    }
    segment(left,Y(Favg),X(dt),Y(Favg),gold,1.7,[5,4]);
    ctx.setLineDash([]);
    ctx.fillStyle="#fff3cc";ctx.beginPath();ctx.arc(X(tc),Y(Fnow),3.6,0,TAU);ctx.fill();
    ctx.fillStyle=blue;ctx.beginPath();ctx.arc(X(dt),bottom,2.7,0,TAU);ctx.fill();
    ctx.restore();
    gp(k,0,X(dt),bottom,x=>.1*40**clamp(((x-left)/(right-left)-.48)/.42,0,1));
    gp(k,1,X(dt/2),Y(Fpk),(x,y)=>5*16**clamp(((bottom-y)/(bottom-top)*width/.48-.34)/.58,0,1));

    const start=lx+lw+Math.max(15,24*s),end=W-16*s,mid=(start+end)/2,w=end-start;
    const txt=(text,y,sz=11.5,col=PL.col("text"))=>D.text(ctx,text,mid,y,{color:col,size:sz,align:"center",weight:"700",maxWidth:w-8});
    const panelY=H*.13,panelH=H*.335;
    AP.infoCard(ctx,start,panelY,w,panelH);
    txt("Fₘₐₓ = "+scale.peak+" N",panelY+panelH*.21,compact?11:14);
    txt("∫ F dt = "+PL.fmt(Jnow,2)+" / "+scale.total+" N·s",panelY+panelH*.43,compact?10:12,c);
    const bar=.81*w;
    ctx.fillStyle=PL.theme.pale(.22);ctx.fillRect(mid-bar/2,panelY+panelH*.535,bar,7*s);
    ctx.fillStyle=c;ctx.fillRect(mid-bar/2,panelY+panelH*.535,bar*Jnow/J,7*s);
    txt("t = "+PL.fmt(tc,2)+" / "+scale.duration+" s",panelY+panelH*.81,compact?10:12);
    txt(done?"塗った面積が力積":inC?"緑は測定値、青は予測値":"青の破線は予測値",H*.535,compact?10:11.5,PL.col("text-dim"));
    txt("v = "+PL.fmt(velocity,1)+" m/s",H*.622,compact?11:13);

    const railY=benchY-10*s,senW=39*s,senH=49*s,senX=end-senW-3*s;
    AP.steel(ctx,start,railY,end-start,8*s,2);
    ctx.fillStyle="#27394a";AP.rrPath(ctx,senX,railY-senH,senW,senH,4*s);ctx.fill();
    ctx.fillStyle="#334f67";ctx.fillRect(senX+4*s,railY-senH+6*s,senW-8*s,8*s);
    ctx.fillStyle="#ffbd58";ctx.fillRect(senX+4*s,railY-senH+6*s,(senW-8*s)*Fnow/F0,8*s);
    AP.cable(ctx,[{x:senX+senW/2,y:railY-senH},{x:senX+senW/2,y:railY-senH-19*s},
      {x:start+12*s,y:railY-senH-25*s},{x:scr.x+scr.w+9*s,y:benchY-12*s}],"#526478",2.4,6);
    const soft=dt>=.5,rest=soft?30+33*fr(dt,k.cfg.b):15;
    const pad=rest*(1-.7*(J/80)*pulse),stop=senX-6*s,by=railY-18*s;
    AP.steel(ctx,stop,by-7*s,6*s,14*s,10);
    if(soft)D.spring(ctx,stop,by,stop-pad*s,by,7,7*s,"#7593ae");
    else D.rect(ctx,stop-pad*s,by-7*s,pad*s,14*s,{fill:"#263749",r:2});
    AP.steel(ctx,stop-pad*s-3*s,by-10*s,4*s,20*s,12);
    const cwd=Math.min(60*s,w*.29),x0=start+cwd/2+7,x1=stop-pad*s-3*s-cwd/2-6;
    const travel=tau<1.2?tau/1.2:done?1-clamp((tau-1.2-displayTime)/1.2,0,1):1;
    const x=x0+(x1-x0)*travel;
    AP.cart(ctx,x,railY,cwd,24*s);
    D.rect(ctx,x-cwd*.36,railY-25*s,cwd*.72,12*s,{fill:"#367ac2",r:2});
    if(Fnow>.01)D.arrow(ctx,x+cwd*.35,railY-44*s,x+cwd*.35-.3*w*Fnow/F0,railY-44*s,
      {color:PL.col("warn"),width:2.6,head:Math.max(8,9*s)});
    k.cv.state={tc,Fpk,Fnow,Jnow,F0,T0,tTick,fTick,inC,soft,pad,travel,phase,velocity};
    fillPill(ctx,18,14,"平均の力 F̄ = J/Δt",scale.average+" N",134,c);
    D.text(ctx,"設定に応じて目盛りを調整",lx+lw*(compact?.49:.7),H*.106,{color:PL.col("text-dim"),size:11,align:"center",maxWidth:lw-15});
    txt("0.5 kg の台車・右が正",H*.076,compact?10:12);
  };

  /* 火箭方程式：燃料燒完時的速度即 Δv */
  SC["rocket-equation"] = k => {
    const { ctx, W, H, a: ve, b: ratio, t, s, c, v: dv } = k;
    const t0 = 1, burn = 4, tau = k.once(t0 + burn + 2);
    const fuel0 = 1 - 1 / ratio, u = clamp((tau - t0) / burn, 0, 1), on = tau > t0 && tau < t0 + burn;
    const vAt = uu => ve * Math.log(1 / (1 - fuel0 * uu));
    let alt = 0;
    for (let i = 0; i < 16; i++) alt += vAt((i + 0.5) / 16 * u) * burn * u / 16;
    if (tau > t0 + burn) alt += vAt(1) * (tau - t0 - burn);
    const vNow = vAt(u);
    k.cv.state = { u, on, vNow, alt };
    const gy = H * 0.88, hr = Math.min(H * 0.5, 278 * s), wr = hr * 0.17, padX = W * 0.5;
    const baseY = gy - 16 * s, rocketBase = baseY - alt * 0.04 * s;
    const shift = Math.max(0, H * 0.42 - (rocketBase - hr * 0.5));
    AP.outdoor(ctx, W, H, gy + shift, { t, hills: true, sunX: W * 0.84 });
    // 預計速度對已消耗燃料的關係。黃點標記目前狀態，虛線弦連接兩端供比較。
    const x1 = W * 0.056, x2 = W * 0.285, y1 = H * 0.334, y2 = H * 0.598;
    const X = b => x1 + b * (x2 - x1), Y = b => y2 - vAt(b) / dv * (y2 - y1);
    ctx.save();
    ctx.fillStyle = "rgba(15,29,49,0.9)"; AP.rrPath(ctx, x1 - 14 * s, y1 - Math.max(25, 30 * s), x2 - x1 + 28 * s, y2 - y1 + Math.max(50, 60 * s), 9 * s); ctx.fill();
    ctx.strokeStyle = "rgba(206,221,231,.7)"; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x1, y2); ctx.lineTo(x2, y2); ctx.stroke();
    ctx.setLineDash([3, 3]); ctx.beginPath(); ctx.moveTo(x1, y2); ctx.lineTo(x2, y1); ctx.stroke(); ctx.setLineDash([]);
    ctx.beginPath();
    for (let i = 0; i <= 48; i++) i ? ctx.lineTo(X(i / 48), Y(i / 48)) : ctx.moveTo(x1, y2);
    ctx.strokeStyle = "#6bd6ff"; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = "#ffc360"; ctx.beginPath(); ctx.arc(X(u), Y(u), 5 * s, 0, PL.TAU); ctx.fill();
    ctx.restore();
    D.text(ctx, "v / Δv", x1, y1 - 11 * s, { color: "#c6f1ff", size: 10.5, weight: "700" });
    D.text(ctx, "消費率 " + PL.fmt(100 * u, 0) + "%", (x1 + x2) / 2, y2 + Math.max(16, 19 * s), { color: "#ffc360", size: 10.5, align: "center", weight: "700" });
    const tx = padX - wr - 34 * s, tTop = gy + shift - hr * 1.12;
    if (tTop < H) {
      AP.steel(ctx, tx - 7 * s, tTop, 14 * s, gy + shift - tTop, -8);
      ctx.strokeStyle = "rgba(90,98,110,0.9)"; ctx.lineWidth = 1.4;
      for (let yy = tTop + 10 * s; yy < gy + shift - 6; yy += 18 * s) { ctx.beginPath(); ctx.moveTo(tx - 7 * s, yy); ctx.lineTo(tx + 7 * s, yy + 12 * s); ctx.stroke(); }
      AP.steel(ctx, tx, tTop + hr * 0.3, padX - wr / 2 - tx, 5 * s, 10);
      ctx.fillStyle = isL() ? "#9a9ea6" : "#3a3e46"; ctx.fillRect(padX - 70 * s, gy + shift - 14 * s, 140 * s, 14 * s);
    }
    if (on && alt * 0.04 * s < 120 * s) AP.smokePuff(ctx, padX, gy + shift - 10 * s, ((tau - t0) % 1.4), { scale: 1.8 * s, dir: Math.PI / 2, seed: 9, life: 1.4 });
    const ry = rocketBase + shift, bodyTop = ry - hr * 0.8;
    if (on) {
      const fl = (26 + 84 * fr(ve, k.cfg.a)) * s * (0.9 + 0.1 * Math.sin(t * 40));
      const fg = ctx.createLinearGradient(0, ry, 0, ry + fl);
      fg.addColorStop(0, "rgba(255,250,220,0.95)"); fg.addColorStop(0.35, "rgba(255,180,60,0.9)"); fg.addColorStop(1, "rgba(255,90,20,0)");
      ctx.fillStyle = fg; ctx.beginPath(); ctx.moveTo(padX - wr * 0.34, ry + 4 * s); ctx.quadraticCurveTo(padX, ry + fl * 1.1, padX + wr * 0.34, ry + 4 * s); ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = "rgb(60,64,72)"; ctx.beginPath(); ctx.moveTo(padX - wr * 0.3, ry); ctx.lineTo(padX + wr * 0.3, ry); ctx.lineTo(padX + wr * 0.38, ry + 7 * s); ctx.lineTo(padX - wr * 0.38, ry + 7 * s); ctx.closePath(); ctx.fill();
    let g = ctx.createLinearGradient(padX - wr / 2, 0, padX + wr / 2, 0);
    g.addColorStop(0, "rgb(190,196,206)"); g.addColorStop(0.35, "rgb(250,251,252)"); g.addColorStop(1, "rgb(170,176,188)");
    ctx.fillStyle = g; ctx.fillRect(padX - wr / 2, bodyTop, wr, ry - bodyTop);
    ctx.fillStyle = "rgb(214,60,52)";
    ctx.beginPath(); ctx.moveTo(padX - wr / 2, bodyTop); ctx.quadraticCurveTo(padX - wr * 0.45, ry - hr * 0.94, padX, ry - hr); ctx.quadraticCurveTo(padX + wr * 0.45, ry - hr * 0.94, padX + wr / 2, bodyTop); ctx.closePath(); ctx.fill();
    [-1, 1].forEach(sd => { ctx.beginPath(); ctx.moveTo(padX + sd * wr / 2, ry - hr * 0.2); ctx.lineTo(padX + sd * wr * 1.05, ry + 2 * s); ctx.lineTo(padX + sd * wr / 2, ry); ctx.closePath(); ctx.fill(); });
    const wy0 = bodyTop + hr * 0.1, wy1 = ry - hr * 0.1, ww = wr * 0.42;
    ctx.fillStyle = "rgb(30,36,46)"; ctx.fillRect(padX - ww / 2, wy0, ww, wy1 - wy0);
    const fuel = fuel0 * (1 - u), fh = (wy1 - wy0 - 4) * fuel;
    const fgd = ctx.createLinearGradient(0, wy1 - fh, 0, wy1);
    fgd.addColorStop(0, "rgb(255,196,90)"); fgd.addColorStop(1, "rgb(226,120,40)");
    ctx.fillStyle = fgd; ctx.fillRect(padX - ww / 2 + 2, wy1 - 2 - fh, ww - 4, fh);
    noteC(ctx, "rgb(30,36,46)", padX - ww / 2, wy0, ww, wy1 - wy0 - fh);
    // 點火前調燃料：m₀/m_f = 1/(1 − 燃料占比)
    gp(k, 0, padX, tau < t0 ? wy1 - 2 - fh : NaN, (x, y) => 1 / (1 - clamp((wy1 - 2 - y) / (wy1 - wy0 - 4), 0, 0.99)));
    D.text(ctx, "燃料", padX + wr / 2 + 6 * s, (wy0 + wy1) / 2, { color: PL.col("text-dim"), size: 10 });
    const lcdW = Math.max(132, 158 * s);
    AP.lcd(ctx, W - 18 * s - lcdW, 14, lcdW, Math.max(25, 24 * s), "v = " + PL.fmt(vNow, 0) + " m/s", { color: "rgb(120,236,255)" });
    AP.lcd(ctx, W - 18 * s - lcdW, 47, lcdW, Math.max(23, 20 * s), "m/m₀ = " + PL.fmt(1 - fuel0 * u, 2), { color: "rgb(255,200,110)", size: Math.max(11, 12 * s) });
    D.text(ctx, tau <= t0 ? "点火まで…" : on ? "燃焼中：噴き出しながら加速" : "燃料を使い切った：速度 = Δv", W - 18 * s, 90 + 4 * s, { color: PL.col("text"), size: 11, align: "right", weight: "700" });
    // v / Δv 會消去排氣速率；另用固定的 0 至 5 km/s 尺顯示相對噴嘴的排氣設定。
    // 此處是速度圖，點火之前不在火箭本身畫出燃燒或瞬時速度。
    const gaugeW=clamp(W*.285,110,155), gx=W-gaugeW-14, gy0=106, gh=H-gy0-13;
    if(gh>=73){
      const nx=gx+gaugeW*.24, y0=gy0+32, length=gh-44, speedLen=length*ve/5000;
      D.rect(ctx,gx,gy0,gaugeW,gh,{fill:"#10263d",r:8});
      D.text(ctx,"vₑ = "+PL.fmt(ve,0)+" m/s",gx+gaugeW/2,gy0+18,{color:"#ffce79",align:"center",size:11,weight:"700"});
      ctx.save();ctx.fillStyle="#91aec6";ctx.beginPath();
      ctx.moveTo(nx-5,y0-9);ctx.lineTo(nx+5,y0-9);ctx.lineTo(nx+10,y0-1);ctx.lineTo(nx-10,y0-1);ctx.closePath();ctx.fill();ctx.restore();
      const rx=gx+gaugeW*.49;
      D.line(ctx,rx,y0,rx,y0+length,"#89a5ba",1.3);
      for(let j=0;j<=5;j++){
        const yy=y0+j*length/5;
        D.line(ctx,rx-5,yy,rx+5,yy,"#bdd4e3",1.2);
        if(j===0||j===5||length>=94)D.text(ctx,j===5?"5 km/s":String(j),rx+9,yy,{color:"#d9efff",size:10,baseline:"middle"});
      }
      D.line(ctx,nx+5,y0+speedLen,rx,y0+speedLen,"#ffce79",1.6,[3,2]);
      D.arrow(ctx,nx,y0,nx,y0+speedLen,{color:"#ffb34e",width:3.5,head:Math.min(10,speedLen*.7)});
    }
    fillPill(ctx, 18, 18, "燃え終わったときの Δv", PL.fmt(dv, 0) + " m/s", 124, c);
  };

  /* 拉力作功：木箱前進 1 m */
  SC["work-angle"] = k => {
    const { ctx, W, H, a: F, b: th, t, s, c, v: Wv } = k;
    const floorY = H * 0.74;
    AP.labRoom(ctx, W, H, floorY, { bench: "none" });
    woodFloor(ctx, W, H, floorY);
    const dPx = Math.min(W * 0.32, 238 * s), x0 = W * 0.34, cw = 72 * s, chh = 56 * s;
    [x0, x0 + dPx].forEach((x, i) => {
      ctx.fillStyle = "rgba(246,200,60,0.9)"; ctx.fillRect(x - 2 * s, floorY + 2, 4 * s, 16 * s);
      D.text(ctx, i ? "1 m" : "始点", x, floorY + 32 * s, { color: PL.col("text-dim"), size: 10, align: "center" });
    });
    const tau = hold(k) % 3.4, u = clamp(tau / 2.6, 0, 1), bx = x0 + u * dPx;
    k.cv.state = { u };
    AP.crate(ctx, bx, floorY, cw, chh, {});
    // A single eyelet above the crate avoids a jump of one crate width
    // when the hand passes through 90° and the sign of the work changes.
    const thr = rad(th), ax = bx, ay = floorY - chh - 4 * s;
    const dxr = Math.cos(thr), dyr = -Math.sin(thr), mg = 49 * s;
    const tX = dxr > 1e-3 ? (W - mg - ax) / dxr : dxr < -1e-3 ? (mg - ax) / dxr : 1e9, tY = dyr < -1e-3 ? (ay - H * 0.34 - mg) / -dyr : 1e9;
    const Lr = Math.max(80 * s, Math.min(204 * s, tX, tY)), hx = ax + Lr * dxr, hy = ay + Lr * dyr;
    AP.rope(ctx, ax, ay, hx, hy, 3 * s, "#c8a46a");
    AP.hand(ctx, hx, hy, -1, 0.7 * s, { pull: true, ang: -thr, sleeve: "#d0643a" });
    ctx.strokeStyle = PL.col("text-dim"); ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(ax, ay, 5 * s, 0, PL.TAU); ctx.stroke();
    const fScale = Math.min(1.1 * s, W * 0.00127), fl = F * fScale, fx = fl * Math.cos(thr), fy = fl * Math.sin(thr);
    D.arrow(ctx, ax, ay, ax + fx, ay - fy, { color: PL.col("danger"), width: 3, label: "F", ly: -9 });
    // 手繞繩結轉＝θ；箭頭尖沿繩投影＝F
    gp(k, 0, hx, hy, (x, y) => Math.atan2(Math.max(0, ay - y), x - ax) * 180 / Math.PI);
    gp(k, 1, ax + fx, ay - fy, (x, y) => ((x - ax) * dxr + (y - ay) * dyr) / fScale);
    if (Math.abs(fx) > 4 && fy > 4) D.arrow(ctx, ax, ay, ax + fx, ay, { color: PL.col("accent-2"), width: 2.4 });
    D.line(ctx, ax + fx, ay, ax + fx, ay - fy, PL.col("warn"), 1.2, [4, 4]);
    ctx.save(); ctx.strokeStyle = PL.col("warn"); ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.arc(ax, ay, 26 * s, -thr, 0); ctx.stroke(); ctx.restore();
    const axisY = H * .267, axisX = W / 2, half = W * .384;
    D.line(ctx, axisX - half, axisY, axisX + half, axisY, PL.theme.pale(0.26), 7 * s);
    const proj = PL.col("accent-2");
    D.line(ctx, axisX, axisY, axisX + half * Wv / 100, axisY, Wv < -0.05 ? PL.col("danger") : proj, 7 * s);
    for (const n of [-1, 0, 1]) {
      const x = axisX + half * n;
      D.line(ctx, x, axisY - 6 * s, x, axisY + 6 * s, PL.col("text-dim"), 1.5);
      if (n) D.text(ctx, (n > 0 ? "+100" : "−100") + " N", x, axisY + 24 * s, { color: PL.col("text-dim"), size: 10.5, align: "center" });
    }
    D.text(ctx, "θ = " + PL.fmt(th, 0) + "°   F cosθ = " + PL.fmt(Wv, 1) + " N", axisX, axisY + Math.max(22, 24 * s), { color: proj, size: 11, align: "center", weight: "700" });
    D.arrow(ctx, x0, floorY + 48 * s, x0 + dPx, floorY + 48 * s, { color: "#1f8a50", width: 2.8 });
    D.text(ctx, "変位 d = 1 m", x0 + dPx / 2, floorY + 48 * s + 16, { color: "#1f8a50", size: 11, align: "center" });
    const neg = Wv < -0.05;
    D.text(ctx, "W = F cosθ · d = " + PL.fmt(Wv, 1) + " J", W - 18 * s, H * 0.105, { color: neg ? PL.col("danger") : c, size: 13, align: "right", weight: "700" });
    if (th > 90.5) D.text(ctx, "引く力に後ろ向きの成分がある：木箱に負の仕事をする", W - 18 * s, H * 0.185, { color: PL.col("danger"), size: 10.5, align: "right" });
    else if (Math.abs(th - 90) < 0.6) D.text(ctx, "引く力が変位と垂直：仕事をしない", W - 18 * s, H * 0.185, { color: PL.col("text-dim"), size: 10.5, align: "right" });
    fillPill(ctx, 18, 18, "1 m あたりの仕事", PL.fmt(Wv, 1) + " J", 118, c);
  };

  /* 捲揚機吊重物：P = W/t */
  SC["power-lab"] = k => {
    const { ctx, W, H, a: Wk, b: T, t, s, c, v: P } = k;
    const benchY = H * 0.86;
    AP.labRoom(ctx, W, H, benchY, {});
    const m = Wk / (9.8 * 3);
    const sxr = W * .604, topY = Math.max(62, H * .145), pr = 15 * s;
    AP.standRod(ctx, sxr, benchY, topY);
    AP.crossArm(ctx, sxr, topY + 14 * s, sxr + 84 * s);
    const px = sxr + 84 * s, py = topY + 14 * s + pr + 8 * s;
    AP.cord(ctx, px, topY + 20 * s, px, py);
    const mx = W * .27, mw = Math.max(111, 108 * s), mh = Math.max(47, 62 * s), drX = mx + mw / 2 + 4 * s, drY = benchY - mh * 0.62, drR = 13 * s;
    const bg = ctx.createLinearGradient(0, benchY - mh, 0, benchY);
    bg.addColorStop(0, "rgb(84,120,170)"); bg.addColorStop(1, "rgb(44,70,112)");
    AP.contactShadow(ctx, mx, benchY + 2, mw * 0.6);
    ctx.fillStyle = bg; AP.rrPath(ctx, mx - mw / 2, benchY - mh, mw, mh, 6 * s); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.14)"; for (let i = 0; i < 5; i++) ctx.fillRect(mx - mw / 2 + 8 * s, benchY - mh + 30 * s + i * 5 * s, 30 * s, 2 * s);
    AP.lcd(ctx, mx - mw / 2 + 8 * s, benchY - mh + 7 * s, mw - 16 * s, Math.max(19, 18 * s), PL.fmt(P, 1) + " W", { color: "rgb(255,180,90)" });
    // 調速滑軌：往右越快、t 越短
    const ml = mx - mw / 2 + 10 * s, mr = mw - 20 * s;
    D.line(ctx, ml, benchY - 20 * s, ml + mr, benchY - 20 * s, "rgba(20,26,36,0.6)", 4);
    gp(k, 0, ml + (1 - fr(T, k.cfg.b)) * mr, benchY - 20 * s, x => inv(1 - (x - ml) / mr, k.cfg.b));
    const tau = k.once(T + 0.4), u = clamp(tau / T, 0, 1);
    AP.brassDisc(ctx, ml + (1 - fr(T, k.cfg.b)) * mr, benchY - 20 * s, 6 * s);
    // 同一張 W–t 圖上，斜率就是平均功率。固定兩軸範圍，換條件仍可比較。
    const ox = W * .129, oy = H * .501, xEnd = ox + W * .28 * T / 30, yEnd = oy - H * .231 * Wk / 3000;
    D.line(ctx, ox, H * 0.27, ox, oy, PL.col("text-dim"), 1.1);
    D.line(ctx, ox, oy, ox + W * 0.28, oy, PL.col("text-dim"), 1.1);
    D.line(ctx, ox, oy, xEnd, yEnd, PL.theme.pale(0.57), 2, [4, 3]);
    D.line(ctx, xEnd, yEnd, xEnd, oy, PL.theme.pale(0.38), 1, [3, 3]);
    D.line(ctx, ox, yEnd, xEnd, yEnd, PL.theme.pale(0.38), 1, [3, 3]);
    const xLive = ox + (xEnd - ox) * u, yLive = oy + (yEnd - oy) * u;
    D.line(ctx, ox, oy, xLive, yLive, c, 2.8);
    ctx.beginPath(); ctx.arc(xLive, yLive, 5 * s, 0, PL.TAU); ctx.fillStyle = c; ctx.fill();
    ctx.beginPath(); ctx.arc(xEnd, yEnd, 5 * s, 0, PL.TAU); ctx.strokeStyle = c; ctx.lineWidth = 1.5; ctx.stroke();
    D.text(ctx, "3000 J", ox - 5, H * 0.27 + 5, { color: PL.col("text-dim"), align: "right", size: 10 });
    D.text(ctx, "30 s", ox + W * 0.28, oy + 16, { color: PL.col("text-dim"), align: "center", size: 10 });
    D.text(ctx, PL.fmt(Wk * u, 0) + " J · " + PL.fmt(T * u, 1) + " s", ox + W * .076, oy + 16, { color: c, align: "center", size: 11, weight: "700" });
    k.cv.state = { u };
    const bw = (24 + 38 * Math.sqrt(m / 102)) * s, bh = bw * 0.78;
    const liftTop = py + pr + 26 * s, liftBot = benchY - 2;
    const loadTop = (liftBot - bh) - ((liftBot - bh) - liftTop) * u;
    const spin = u * ((liftBot - bh - liftTop) / drR);
    ctx.fillStyle = "rgb(150,158,170)"; ctx.beginPath(); ctx.arc(drX, drY, drR, 0, PL.TAU); ctx.fill();
    ctx.strokeStyle = "rgba(40,46,56,0.8)"; ctx.lineWidth = 1.5;
    for (let i = 0; i < 4; i++) { const a = spin + i * Math.PI / 2; ctx.beginPath(); ctx.moveTo(drX, drY); ctx.lineTo(drX + Math.cos(a) * drR, drY + Math.sin(a) * drR); ctx.stroke(); }
    AP.brassDisc(ctx, drX, drY, 4 * s);
    const dx = px - drX, dy = py - drY;
    const a = Math.atan2(dy, dx) - Math.acos((drR - pr) / Math.hypot(dx, dy));
    AP.cord(ctx, drX + Math.cos(a) * drR, drY + Math.sin(a) * drR, px + Math.cos(a) * pr, py + Math.sin(a) * pr);
    AP.pulley(ctx, px, py, pr);
    ctx.beginPath(); ctx.arc(px, py, pr, a, 0); ctx.strokeStyle = "#b6a684"; ctx.lineWidth = 2; ctx.stroke();
    AP.cord(ctx, px + pr, py, px + pr, loadTop - 6 * s);
    AP.weight(ctx, px + pr, loadTop, bw, bh, null);
    D.text(ctx, "m = " + PL.fmt(m, 1) + " kg", W - 16, H - 14,
      { color: PL.col("text"), size: 12, align: "right", weight: "700" });
    const hx = px + pr + Math.max(36, bw / 2 + 24 * s);
    D.arrow(ctx, hx, liftBot, hx, liftTop + bh, { color: c, width: 2 });
    for (let i = 0; i <= 3; i++) {
      const y = liftBot + (liftTop + bh - liftBot) * i / 3;
      D.line(ctx, hx - 5, y, hx + 5, y, PL.col("text-dim"), 1.1);
      D.text(ctx, i + " m", hx + 8, y + 4, { color: c, size: 10 });
    }
    D.line(ctx, px + pr + bw / 2, loadTop + bh, hx, loadTop + bh, c, 1.8, [3, 3]);
    const timerW = Math.max(95, 114 * s);
    AP.lcd(ctx, W - 18 * s - timerW, 18, timerW, Math.max(23, 24 * s), PL.fmt(Math.min(tau, T), 1) + " s", { color: "rgb(130,240,170)" });
    D.text(ctx, "時間", W - 26 * s - timerW, 35, { color: PL.col("text-dim"), size: 10, align: "right" });
    D.text(ctx, "W = mgh = " + PL.fmt(Wk, 0) + " J", W * 0.221, benchY - mh - 12 * s, { color: PL.col("text"), size: 11, align: "center", weight: "700" });
    fillPill(ctx, 18, 18, "平均の仕事率 P = W/t", PL.fmt(P, 1) + " W", 126, c);
  };

  /* 摩擦生熱：木塊滑行後停下 */
  SC["friction-thermal"] = k => {
    const { ctx, W, H, a: mu, b: d, t, s, c, v: Q } = k;
    const benchY = H * 0.7;
    AP.labRoom(ctx, W, H, benchY, {});
    const x0 = 44 * s, x1 = W - 30 * s, pxPerM = (x1 - x0 - 60 * s) / 20, sy = benchY - 9 * s;
    const mat = mu < 0.15 ? "ice" : mu < 0.45 ? "wood" : mu < 0.75 ? "rubber" : "sand";
    const names = { ice: "ワックスをかけた氷", wood: "木の板", rubber: "ゴムのマット", sand: "紙やすり" };
    const cols = { ice: ["#dff3fb", "#a8d8ee"], wood: ["#d9b27c", "#b88a52"], rubber: ["#555a62", "#34383e"], sand: ["#c89c64", "#9c7442"] };
    const g = ctx.createLinearGradient(0, sy, 0, benchY);
    g.addColorStop(0, cols[mat][0]); g.addColorStop(1, cols[mat][1]);
    ctx.fillStyle = "rgba(0,0,0,0.25)"; ctx.fillRect(x0, benchY - 1, x1 - x0, 2);
    ctx.fillStyle = g; ctx.fillRect(x0, sy, x1 - x0, 9 * s);
    ctx.strokeStyle = "rgba(0,0,0,0.3)"; ctx.lineWidth = 1; ctx.strokeRect(x0 + 0.5, sy + 0.5, x1 - x0 - 1, 9 * s - 1);
    ctx.save(); ctx.beginPath(); ctx.rect(x0, sy, x1 - x0, 9 * s); ctx.clip();
    if (mat === "ice") { ctx.fillStyle = "rgba(255,255,255,0.8)"; for (let x = x0 + 10; x < x1; x += 46 * s) ctx.fillRect(x, sy + 1, 18 * s, 1.2); }
    else if (mat === "sand" || mat === "rubber") { ctx.fillStyle = mat === "sand" ? "rgba(60,40,20,0.45)" : "rgba(255,255,255,0.12)"; for (let i = 0; i < (x1 - x0) / 3; i++) ctx.fillRect(x0 + ((i * 37) % (x1 - x0)), sy + ((i * 7) % 5) * s, 1.4, 1.4); }
    else { ctx.strokeStyle = "rgba(110,70,30,0.4)"; for (let x = x0; x < x1; x += 70 * s) { ctx.beginPath(); ctx.moveTo(x, sy + 3 * s); ctx.lineTo(x + 40 * s, sy + 2.5 * s); ctx.stroke(); } }
    ctx.restore();
    for (let mm = 0; mm <= 20; mm += 5) {
      const x = x0 + 30 * s + mm * pxPerM;
      D.line(ctx, x, benchY + 4 * s, x, benchY + 12 * s, PL.theme.pale(0.6), 1.2);
      D.text(ctx, mm + " m", x, benchY + 24 * s, { color: PL.theme.pale(0.75), size: 9.5, align: "center" });
    }
    const stop = Math.sqrt(2 * d / (9.8 * mu)), tau = k.once(stop + 0.35), u = clamp(tau / stop, 0, 1);
    const dist = d * u * (2 - u), speed = (1 - u) * 9.8 * mu * stop, heat = mu * 9.8 * dist;
    k.cv.state = { dist, speed, heat };
    const barX = W * 0.12, barW = W * 0.76, barY = H * 0.28;
    ctx.fillStyle = PL.col("accent-2"); ctx.fillRect(barX, barY, barW, 12 * s);
    ctx.fillStyle = "#ef8233"; ctx.fillRect(barX, barY, barW * heat / Q, 12 * s);
    D.text(ctx, "Q(t) = " + PL.fmt(heat, 1) + " J", barX, barY - 10 * s, { color: PL.col("warn"), size: 11, weight: "700" });
    D.text(ctx, "K = " + PL.fmt(speed * speed / 2, 1) + " J", barX + barW, barY - 10 * s, { color: PL.col("accent-2"), size: 11, align: "right", weight: "700" });
    D.text(ctx, "v = " + PL.fmt(speed, 2) + " m/s", barX + barW, barY + 37 * s, { color: PL.col("text"), align: "right", size: 11 });
    const xs = x0 + 30 * s, bx = xs + dist * pxPerM, bw = 70 * s, bh = 44 * s;
    k.obj(bx, sy - bh * 0.5);
    if (bx > xs + 2) {
      const tg = ctx.createLinearGradient(xs, 0, bx, 0);
      tg.addColorStop(0, `rgba(255,110,30,${(0.08 + 0.25 * mu).toFixed(2)})`); tg.addColorStop(1, `rgba(255,150,50,${(0.3 + 0.65 * mu).toFixed(2)})`);
      ctx.save(); ctx.shadowColor = "rgba(255,120,40,0.8)"; ctx.shadowBlur = 8 * mu;
      ctx.fillStyle = tg; ctx.fillRect(xs, sy - 2 * s, bx - xs, 5 * s); ctx.restore();
    }
    const xe = xs + d * pxPerM;
    D.line(ctx, xe, sy, xe, sy - bh - 16 * s, PL.col("warn"), 2);
    ctx.fillStyle = PL.col("warn"); ctx.fillRect(xe, sy - bh - 16 * s, 17 * s, 11 * s);
    gp(k, 0, xe, sy - bh - 16 * s, x => (x - xs) / pxPerM);
    AP.woodBlock(ctx, bx, sy, bw, bh, 0);
    D.text(ctx, "1 kg", bx, sy - bh / 2 + 3, { color: "#362814", size: 10.5, align: "center", weight: "700" });
    if (u === 0) AP.hand(ctx, bx - bw / 2 - 2, sy - bh / 2, 1, 0.51 * s, {});
    AP.heatWaves(ctx, bx - bw / 2, sy - bh, bw, 50 * s, t, mu * Math.min(1, u * 5) * (u < 1 ? 1 : 0.35));
    if (u >= 1) {
      D.arrow(ctx, xs, sy - bh - 26 * s, bx, sy - bh - 26 * s, { color: "#1f8a50", width: 2.4 });
    }
    D.text(ctx, "表面：" + names[mat] + "（μ = " + PL.fmt(mu, 2) + "）", x0, sy - 70 * s - 30, { color: PL.col("text"), size: 12.5, weight: "700" });
    const heatW = Math.max(115, 132 * s);
    AP.lcd(ctx, W - 18 * s - heatW, 15, heatW, Math.max(22, 26 * s), "Q(t) " + PL.fmt(heat, 1) + " J", { color: "rgb(255,160,90)" });
    D.text(ctx, "累積発熱量", W - 26 * s - heatW, 32, { color: PL.col("text-dim"), size: 10, align: "right" });
    fillPill(ctx, 18, 18, "停止時 Q = μmgd", PL.fmt(Q, 1) + " J", 136, c);
  };

  /* 傾斜彎道：左俯視跑道、右車尾剖面受力 */
  SC["banked-curve"] = k => {
    const { ctx, W, H, a: r, b: th, t, s, c, v } = k;
    const gy = H * .775;
    AP.outdoor(ctx, W, H, gy, { t, hills: true, sunX: W * 0.94 });
    const ms = Math.min(H - 60 * s, W * 0.44), mx0 = 16 * s, my0 = (H - ms) / 2 + 12 * s;
    const L = isL();
    const gg = ctx.createLinearGradient(mx0, my0, mx0 + ms, my0 + ms);
    gg.addColorStop(0, L ? "#8cc46a" : "#2a4a2e"); gg.addColorStop(1, L ? "#6fae52" : "#1d3822");
    ctx.save(); ctx.fillStyle = "rgba(0,0,0,0.18)"; AP.rrPath(ctx, mx0 + 3, my0 + 4, ms, ms, 10); ctx.fill(); ctx.restore();
    AP.rrPath(ctx, mx0, my0, ms, ms, 10); ctx.fillStyle = gg; ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.6)"; ctx.lineWidth = 2; ctx.stroke();
    noteC(ctx, L ? "#7eb95e" : "#244228", mx0, my0, ms, ms);
    const cx = mx0 + ms / 2, cy = my0 + ms / 2, R = ms * (0.18 + 0.25 * fr(r, k.cfg.a));
    ctx.strokeStyle = L ? "#6d737c" : "#4b5059"; ctx.lineWidth = 20 * s; ctx.beginPath(); ctx.arc(cx, cy, R, 0, PL.TAU); ctx.stroke();
    ctx.strokeStyle = "rgba(255,255,255,0.8)"; ctx.lineWidth = 1.4; ctx.setLineDash([6, 6]); ctx.beginPath(); ctx.arc(cx, cy, R, 0, PL.TAU); ctx.stroke(); ctx.setLineDash([]);
    const ph = -t * v / r;
    // 每個金色分度相隔半秒，與上方車輛採同一角速度。
    const nMarks = Math.min(12, Math.floor(PL.TAU * r / v * 2) - 1);
    for (let i = 0; i <= nMarks; i++) {
      const a = -0.5 * i * v / r, r0 = R + 12 * s, r1 = r0 + (i % 2 ? 3 : 7) * s;
      D.line(ctx, cx + r0 * Math.cos(a), cy + r0 * Math.sin(a), cx + r1 * Math.cos(a), cy + r1 * Math.sin(a), "#ffe18a", i % 2 ? 1.1 : 1.9);
    }
    k.cv.state = { ph };
    ctx.save(); ctx.translate(cx + R * Math.cos(ph), cy + R * Math.sin(ph)); ctx.rotate(ph - Math.PI / 2);
    AP.carTop(ctx, 0, 0, 24 * s, "#e0473c"); ctx.restore();
    ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(cx, cy, 3, 0, PL.TAU); ctx.fill();
    D.line(ctx, cx, cy, cx + R * Math.cos(ph), cy + R * Math.sin(ph), "rgba(255,255,255,0.75)", 1, [3, 3]);
    D.text(ctx, "r = " + PL.fmt(r, 0) + " m", cx, my0 + ms + 21, { color: "#fff", size: 10.5, align: "center", weight: "700" });
    gp(k, 0, cx - R * 0.71, cy + R * 0.71, (x, y) => inv((Math.hypot(x - cx, y - cy) / ms - 0.18) / 0.25, k.cfg.a));
    D.text(ctx, "上面図 · Δt = 0.5 s", mx0 + 10, my0 - 8, { color: "#fff", size: 10, weight: "700" });
    const thr = rad(th), rl = Math.min(118 * s, W * 0.19), bx = mx0 + ms + (W - mx0 - ms) * 0.52;
    const by = gy - 6 * s - rl * Math.sin(thr);
    const A = { x: bx - rl * Math.cos(thr), y: by + rl * Math.sin(thr) }, B = { x: bx + rl * Math.cos(thr), y: by - rl * Math.sin(thr) };
    const eg = ctx.createLinearGradient(0, B.y, 0, gy);
    eg.addColorStop(0, L ? "#b9a386" : "#4a4034"); eg.addColorStop(1, L ? "#8f7a5f" : "#2c251d");
    poly(ctx, [{ x: A.x - 16 * s, y: gy }, A, B, { x: B.x + 22 * s, y: gy }], eg, null);
    noteC(ctx, L ? "#a79172" : "#3c342a", A.x, B.y, B.x - A.x, gy - B.y);
    ctx.strokeStyle = L ? "#555b63" : "#2a2e34"; ctx.lineWidth = 7 * s; ctx.beginPath(); ctx.moveTo(A.x, A.y); ctx.lineTo(B.x, B.y); ctx.stroke();
    gp(k, 1, B.x, B.y, (x, y) => Math.asin(clamp((A.y - y) / (2 * rl), 0, 1)) * 180 / Math.PI);
    ctx.save(); ctx.translate(bx, by); ctx.rotate(-thr);
    const cwid = 62 * s;
    ctx.fillStyle = "rgb(24,24,28)"; AP.rrPath(ctx, -cwid * 0.46, -11 * s, 12 * s, 11 * s, 2 * s); ctx.fill(); AP.rrPath(ctx, cwid * 0.46 - 12 * s, -11 * s, 12 * s, 11 * s, 2 * s); ctx.fill();
    const cg = ctx.createLinearGradient(0, -40 * s, 0, -6 * s);
    cg.addColorStop(0, "rgb(240,110,100)"); cg.addColorStop(1, "rgb(170,40,36)");
    ctx.fillStyle = cg; AP.rrPath(ctx, -cwid / 2, -26 * s, cwid, 19 * s, 5 * s); ctx.fill();
    AP.rrPath(ctx, -cwid * 0.34, -40 * s, cwid * 0.68, 17 * s, 6 * s); ctx.fill();
    ctx.fillStyle = "rgba(170,210,235,0.95)"; AP.rrPath(ctx, -cwid * 0.27, -37 * s, cwid * 0.54, 10 * s, 3 * s); ctx.fill();
    ctx.fillStyle = "rgb(255,70,60)"; ctx.fillRect(-cwid / 2 + 3 * s, -21 * s, 9 * s, 5 * s); ctx.fillRect(cwid / 2 - 12 * s, -21 * s, 9 * s, 5 * s);
    ctx.fillStyle = "rgb(236,236,230)"; ctx.fillRect(-8 * s, -15 * s, 16 * s, 5 * s);
    ctx.restore();
    const gx = bx - Math.sin(thr) * 24 * s, gyy = by - Math.cos(thr) * 24 * s, Lg = 58 * s;
    // 將 N 的垂直分量與 mg 拼成閉合方向，餘下的水平分量供應向心加速度。
    const nx = gx - Lg * Math.tan(thr);
    D.line(ctx, nx, gyy - Lg, nx, gyy, PL.col("danger"), 1.5, [4, 3]);
    D.line(ctx, nx, gyy - Lg, gx, gyy - Lg, PL.theme.pale(.5), 1.2, [4, 3]);
    D.arrow(ctx, gx, gyy, gx, gyy + Lg, { color: "#e0473c", width: 2.8, label: "mg" });
    D.arrow(ctx, gx, gyy, gx - Math.sin(thr) * Lg / Math.cos(thr), gyy - Lg, { color: "#2f7fd8", width: 2.8, label: "N" });
    if (thr > 0.02) D.arrow(ctx, gx, gyy, gx - Lg * Math.tan(thr), gyy, { color: "#1f9d55", width: 2.6, dash: [5, 4] });
    D.text(ctx, "ΣF", nx - 6 * s, gyy - 6 * s, { color: "#1f9d55", size: 10.5, align: "right", weight: "700" });
    ctx.save(); ctx.strokeStyle = "#fff"; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(A.x, A.y, 30 * s, -thr, 0); ctx.stroke(); ctx.restore();
    D.text(ctx, "θ", A.x + 36 * s * Math.cos(thr / 2), A.y - 36 * s * Math.sin(thr / 2) + 4, { color: "#fff", size: 11.5, weight: "700" });
    const ty = Math.max(54, H * .179);
    D.text(ctx, "θ = " + PL.fmt(th, 0) + "°", bx, ty + Math.max(20, 24 * s), { color: PL.col("text-dim"), size: 11, align: "center" });
    D.text(ctx, "v²/r = " + PL.fmt(v * v / r, 2) + " m/s²", bx, ty + Math.max(40, 51 * s), { color: c, size: 11, align: "center", weight: "700" });
    D.text(ctx, "← 円の中心の向き", A.x, gy + Math.max(52, 58 * s), { color: PL.col("text"), size: 10, align: "left" });
    D.text(ctx, "断面（車の後ろから見た図）", bx, ty, { color: PL.col("text"), size: 10.5, align: "center", weight: "700" });
    fillPill(ctx, W - 150, 18, "設計速度 v", PL.fmt(v, 1) + " m/s（" + PL.fmt(v * 3.6, 0) + " km/h）", 132, c);
  };

  /* 振動共用舞台：上半滑軌與彈簧小車，下半 x–t 波形條；以精確解動畫 */
  function oscStage(cv) {
    const { ctx, W, H } = cv;
    const wallX = 34, cartW = 52, ay = 123, railY = ay + 30;
    AP.labStrip(ctx, W, 198, railY + 9, {});
    return { ctx, W, H, wallX, cartW, ay, railY };
  }

  // 牆柱、軌道、彈簧與小車（dx 位移 px）；card（0–1）＝車頂擋風紙板，越大阻尼越大
  function oscCart(ctx, g, eqX, dx, coils, card) {
    const c = color();
    AP.steel(ctx, g.wallX - 10, g.railY, g.W - g.wallX - 26, 8, 4);
    const post = AP.wallPost(ctx, g.wallX - 4, g.railY - 1, g.ay - 32, g.ay);
    D.line(ctx, eqX, g.ay - 40, eqX, g.railY + 16, "rgba(120,190,255,0.5)", 1, [4, 4]);
    D.text(ctx, "x = 0", eqX, g.railY + 32, { color: PL.theme.pale(0.75), size: 10.5, align: "center" });
    D.spring(ctx, post.x, g.ay, eqX + dx - g.cartW / 2 - 2, g.ay, coils || 11, 11, c);
    AP.cart(ctx, eqX + dx, g.railY, g.cartW, 36, { cargo: true });
    if (card != null) {
      const x = eqX + dx, top = g.railY - 62, cw = 24 + 12 * card, chh = 8 + 34 * card;
      AP.steel(ctx, x - 1.5, top - 6, 3, 7, 10);
      const cg = ctx.createLinearGradient(x - cw / 2, 0, x + cw / 2, 0);
      cg.addColorStop(0, "rgb(214,188,140)"); cg.addColorStop(0.5, "rgb(238,216,172)"); cg.addColorStop(1, "rgb(196,168,120)");
      ctx.fillStyle = cg; ctx.fillRect(x - cw / 2, top - 6 - chh, cw, chh);
      ctx.strokeStyle = "rgba(110,84,40,0.7)"; ctx.lineWidth = 1; ctx.strokeRect(x - cw / 2 + 0.5, top - 6 - chh + 0.5, cw - 1, chh - 1);
    }
  }

  // ±A 與目前位置標線
  function oscMarks(ctx, g, eqX, ampPx, xPx) {
    const dash = [4, 4];
    if (ampPx > 6) {
      D.line(ctx, eqX - ampPx, g.ay - 40, eqX - ampPx, g.railY + 8, "rgba(255,255,255,0.15)", 1, dash);
      D.line(ctx, eqX + ampPx, g.ay - 40, eqX + ampPx, g.railY + 8, "rgba(255,255,255,0.15)", 1, dash);
      if (ampPx > 30) {
        D.text(ctx, "−A", eqX - ampPx, g.railY + 32, { color: PL.theme.pale(0.5), size: 10, align: "center" });
        D.text(ctx, "+A", eqX + ampPx, g.railY + 32, { color: PL.theme.pale(0.5), size: 10, align: "center" });
      }
    }
    const v = xPx - eqX;
    if (Math.abs(v) > 4) {
      const by = g.railY + 18;
      D.line(ctx, eqX, by, xPx, by, PL.theme.pale(0.4), 1.2);
      D.line(ctx, eqX, by - 4, eqX, by + 4, PL.theme.pale(0.4), 1.2);
      D.line(ctx, xPx, by - 4, xPx, by + 4, PL.theme.pale(0.4), 1.2);
    }
  }

  // x–t 波形條：橫軸是真的時間，從 from 秒起、寬 win 秒
  function oscStrip(cv, yTop, from, win, series, title, marks) {
    const { ctx, W, H } = cv;
    const g = PL.graph(cv, { x: 44, y: yTop, w: W - 88, h: H - yTop - 30 }, { x0: from, x1: from + win, y0: -1.15, y1: 1.15 });
    g.frame({ title, xlabel: "t (s)" }); g.grid(4, 2);
    (marks && marks.lines || []).forEach(l => g.vline(l.x, { color: l.color || PL.col("text-faint"), dash: [3, 4] }));
    series.forEach(s => { if (s.pts.length > 1) g.curve(s.pts, { color: s.color, width: s.width || 2, dash: s.dash }); });
    for (const [time, x, color] of marks.points) g.dot(time, x, { color });
  }

  /*
   * 阻尼振動（固定 ω₀，精確解，每週期自動重新釋放；紙板越大 β 越大）
   *   從靜止釋放，欠阻尼的位移含正弦修正項，臨界時取解析極限。
   */
  SC["damped-oscillation"] = k => {
    const { cv, ctx, a: A0, b: beta, t, c, v: val } = k;
    const g = oscStage(cv);
    const W0=2.8, CYCLE=14, S=k.st;
    if(S.gr[0].dragging) S.t0=t;
    if(S.t0>t) S.t0=0;
    const s=(t-(S.t0||0))%CYCLE, sg=S.sg||1;
    const wd=Math.sqrt(Math.max(0,(W0-beta)*(W0+beta)));
    const at=u=>sg*settle(beta,u)*(wd?Math.cos(wd*u)+beta/wd*Math.sin(wd*u):1);
    const xCm=A0*at(s), env=A0*settle(beta,s);
    k.cv.state = { xCm, env };
    const eqX=g.W*.56, sc=(g.W-eqX-56)/12;
    const xPx=eqX+xCm*sc;
    const card = fr(beta, k.cfg.b);
    oscCart(ctx, g, eqX, xCm * sc, 11, card);
    oscMarks(ctx,g,eqX,env*sc,xPx);
    gp(k, 0, xPx, g.railY - 18, x => { S.sg = x < eqX ? -1 : 1; return Math.abs(x - eqX) / sc; });
    gp(k, 1, xPx, g.railY - 76 - 34 * card, (x, y) => inv((g.railY - 76 - y) / 34, k.cfg.b));
    const regime=beta<W0?"減衰振動":beta>W0?"過減衰":"臨界減衰";
    D.text(ctx,regime+"   β = "+PL.fmt(beta,2)+" s⁻¹",g.W-12,16,{align:"right",color:c,weight:"700"});
    const pts=Array.from({length:301},(_,i)=>[CYCLE*i/300,at(CYCLE*i/300)]);
    const curves=[{pts,color:c,width:1.35,dash:[3,3]},{pts:pts.filter(q=>q[0]<=s),color:c,width:2.3}];
    if(wd) for(const d of [-1,1]) curves.push({pts:pts.map(([u])=>[u,d*Math.exp(-beta*u)]),color:PL.col("warn"),width:1.3,dash:[5,4]});
    oscStrip(cv,216,0,CYCLE,curves,"x/A₀   "+(wd?"橙線はピークの推移":""),{lines:[{x:5,color:PL.col("accent-2")}], points:[[s,at(s),c]]});
    D.text(ctx, "A₀ = " + PL.fmt(A0, 1) + " cm", g.W < 550 ? 12 : 157, 18, { color: c, weight: "700", size: 12 });
    fillPill(ctx, 18, 18, "5 秒後に残る振幅", PL.fmt(val, 2) + " cm", 118, c);
  };

  /*
   * 耦合振子（牆—k—車1—κ—車2—k—牆，k = 40 N/m）：模態 ω₁=√(k/m)、ω₂=√((k+2κ)/m)；只拉開車1：
   *   x₁ = A cos(Δt)cos(ω̄t)、x₂ = A sin(Δt)sin(ω̄t)，能量以模態差來回搬運
   */
  SC["coupled-oscillators"] = k => {
    const { cv, ctx, a: kap, b: mm, t, c, v: val } = k;
    const g = oscStage(cv);
    const m = Math.max(1e-6, mm);
    const w1 = Math.sqrt(40 / m), w2 = Math.sqrt((40 + 2 * kap) / m);
    const wm = (w1 + w2) / 2, dm = (w2 - w1) / 2;
    const Apx = clamp((g.W - 330) / 2,12,44), S = k.st;
    // 拖振子一時時間歸零，拉開量＝A，放手才交換能量
    if (S.gr[0].dragging) S.t0 = t;
    if (S.t0 > t) S.t0 = 0;
    const A = S.A == null ? 1 : S.A, t1 = t - (S.t0 || 0);
    const x1 = A * Math.cos(dm * t1) * Math.cos(wm * t1);
    const x2 = A * Math.sin(dm * t1) * Math.sin(wm * t1);
    const wallR = g.W - 30;
    const c1eq=Math.min(138,g.W*.29), c2eq=g.W-c1eq;
    const c1x = c1eq + x1 * Apx, c2x = c2eq + x2 * Apx;
    k.cv.state = { x1, x2, w1, w2 };
    gp(k, 0, c1x, g.railY - 18, x => { S.A = clamp((x - c1eq) / Apx, -1, 1); });
    AP.steel(ctx, g.wallX - 10, g.railY, wallR - g.wallX + 6, 8, 4);
    const postL = AP.wallPost(ctx, g.wallX - 4, g.railY - 1, g.ay - 32, g.ay);
    const postR = AP.wallPost(ctx, wallR + 4, g.railY - 1, g.ay - 32, g.ay);
    D.spring(ctx, postL.x, g.ay, c1x - g.cartW / 2 - 2, g.ay, 8, 10, c);
    D.spring(ctx, c1x + g.cartW / 2 + 2, g.ay, c2x - g.cartW / 2 - 2, g.ay, Math.round(23-kap*.43), 10, PL.col("accent-3"));
    D.spring(ctx, c2x + g.cartW / 2 + 2, g.ay, postR.x, g.ay, 8, 10, c);
    for(const [x,eq,color] of [[c1x,c1eq,c],[c2x,c2eq,PL.col("accent-3")]]){
      D.line(ctx,eq,g.ay-40,eq,g.railY+16,color,1,[4,4]);
      AP.cart(ctx,x,g.railY,g.cartW,36,{cargo:true});
      D.text(ctx,mm+" kg",x,g.railY+31,{color,align:"center",size:11,weight:"700"});
    }
    D.text(ctx,"40   /   "+kap+"   /   40 N/m",g.W-13,29,{align:"right",color:c,weight:"700"});
    const Tex = Math.PI / Math.max(1e-9, dm);
    const win = Math.min(30, Math.max(Tex * 1.15, 4));
    const from=Math.max(0,t1-win), curves=[];
    for(const [F,color] of [[Math.cos,c],[Math.sin,PL.col("accent-3")]]){
      const samples = Math.max(480, Math.ceil(win * w2 * 2));
      const pts=Array.from({length:samples+1},(_,i)=>{
        const q=from+win*i/samples;
        return [q,A*F(dm*q)*F(wm*q)];
      });
      curves.push({pts,color,width:1.4,dash:[3,3]},{pts:pts.filter(q=>q[0]<=t1),color,width:2.1});
    }
    oscStrip(cv,216,from,win,curves,"x₁   /   x₂",{lines:[{x:Tex/2}], points:[[t1,x1,c],[t1,x2,PL.col("accent-3")]]});
    fillPill(ctx, 18, 18, "やりとりの振動数", PL.fmt(val, 3) + " Hz", 118, c);
  };

  /* 潛水員（胸口在 (x, y)＝量測深度） */
  function diver(ctx, x, y, sc, t) {
    ctx.save(); ctx.translate(x, y); ctx.scale(sc, sc);
    const kick = Math.sin(t * 3) * 5;
    ctx.lineCap = "round";
    ctx.fillStyle = "rgb(240,190,40)"; AP.rrPath(ctx, -21, -30, 11, 40, 5); ctx.fill();
    ctx.strokeStyle = "rgb(28,36,50)"; ctx.lineWidth = 8;
    ctx.beginPath(); ctx.moveTo(-3, 12); ctx.lineTo(-5 + kick * 0.3, 40); ctx.moveTo(4, 12); ctx.lineTo(6 - kick * 0.3, 42); ctx.stroke();
    ctx.fillStyle = "rgb(250,200,40)";
    [[-5 + kick * 0.3, 40, -1], [6 - kick * 0.3, 42, 1]].forEach(f => { ctx.beginPath(); ctx.moveTo(f[0] - 5, f[1]); ctx.lineTo(f[0] + 5, f[1]); ctx.lineTo(f[0] + 9 * f[2], f[1] + 14); ctx.lineTo(f[0] - 3 * f[2], f[1] + 14); ctx.closePath(); ctx.fill(); });
    ctx.fillStyle = "rgb(30,40,56)"; AP.rrPath(ctx, -11, -30, 22, 46, 9); ctx.fill();
    ctx.strokeStyle = "rgb(30,40,56)"; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(6, -20); ctx.lineTo(22, -8); ctx.stroke();
    ctx.fillStyle = "rgb(30,40,56)"; ctx.beginPath(); ctx.arc(1, -40, 10, 0, PL.TAU); ctx.fill();
    ctx.fillStyle = "rgba(150,210,240,0.95)"; AP.rrPath(ctx, 2, -45, 11, 8, 3); ctx.fill();
    ctx.strokeStyle = "rgb(230,230,230)"; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.strokeStyle = "rgb(20,24,30)"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-16, -30); ctx.quadraticCurveTo(-6, -46, 8, -34); ctx.stroke();
    ctx.restore();
  }
  function fish(ctx, x, y, sz, dir, col) {
    ctx.save(); ctx.translate(x, y); ctx.scale(dir * sz, sz);
    ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(0, 0, 10, 5, 0, 0, PL.TAU); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-8, 0); ctx.lineTo(-15, -5); ctx.lineTo(-15, 5); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(5, -1.5, 1.6, 0, PL.TAU); ctx.fill();
    ctx.fillStyle = "#111"; ctx.beginPath(); ctx.arc(5.4, -1.5, 0.8, 0, PL.TAU); ctx.fill();
    ctx.restore();
  }

  /* 液體壓力：潛水員帶壓力錶下潛，液體顏色代表密度 */
  SC["hydrostatic-pressure"] = k => {
    const { ctx, W, H, a: h, b: rho, t, s, c, v: P } = k;
    const wl = H * .22, bed = H - 14 * s;
    AP.outdoor(ctx, W, H, wl, { t, ground: "none", hills: false, sunX: W * 0.84, sunY: wl * 0.42 });
    AP.water(ctx,0,wl,W,bed-wl,t);
    const d=(rho-1000)/400;
    ctx.save();ctx.globalAlpha=Math.abs(d)*.55;
    ctx.fillStyle=d<0?"#c39730":"#084355";ctx.fillRect(0,wl,W,bed-wl);ctx.restore();
    AP.ground(ctx, 0, W, bed, H - bed, "sand");
    const pxPerM = (bed - wl - Math.max(52, 68*s)) / 30, rx = 22 * s;
    for (let i = 0; i < 6; i++) {
      ctx.fillStyle = i % 2 ? "rgb(240,240,236)" : "rgb(214,60,52)";
      ctx.fillRect(rx, wl + i * 5 * pxPerM, 8 * s, 5 * pxPerM);
    }
    ctx.strokeStyle = "rgba(0,0,0,0.35)"; ctx.lineWidth = 1; ctx.strokeRect(rx, wl, 8 * s, 30 * pxPerM);
    for (let mm = 5; mm <= 30; mm += 5) D.text(ctx, mm + " m", rx + 12 * s, wl + mm * pxPerM + 4, { color: "#fff", size: 10, weight: "700" });
    [[0.38, 1, "rgb(255,150,60)"], [0.7, -1, "rgb(250,210,70)"]].forEach((f, i) => {
      const span = W + 60, x = ((t * (26 + i * 12) * s * f[1] + i * 300) % span + span) % span - 30;
      fish(ctx, x, wl + (bed - wl) * f[0], 1.1 * s, f[1], f[2]);
    });
    const dy = wl + h * pxPerM, dx = W * 0.44;
    D.line(ctx, rx + 10 * s, dy, dx - 26 * s, dy, "rgba(255,255,255,0.8)", 1.2, [5, 4]);
    D.text(ctx, "h = " + PL.fmt(h, 1) + " m", dx - 30 * s, dy - 6, { color: "#fff", size: 11, align: "right", weight: "700" });
    AP.bubbles(ctx, dx + 4 * s, wl, 16 * s, Math.max(0, dy - 44 * s - wl), t, Math.round(3 + h / 4), { speed: 40 * s, seed: 5 });
    diver(ctx, dx, dy, 1.05 * s, t);
    gp(k, 0, dx, dy, (x, y) => (y - wl) / pxPerM);
    const gX=dx+Math.max(65,76*s),meterW=Math.max(93,88*s),meterH=Math.max(21,20*s),radius=Math.max(22,26*s);
    AP.dial(ctx, gX, dy, radius, clamp(P / 500, 0, 1), { max: 500, unit: "kPa", majors: 5 });
    AP.lcd(ctx,gX-meterW/2,dy+radius+3,meterW,meterH,PL.fmt(P,1)+" kPa",{color:"rgb(130,240,170)",align:"center"});
    const name = rho < 860 ? "油" : rho < 1012 ? "淡水" : rho < 1100 ? "海水" : "こい食塩水";
    D.text(ctx,name+"（ρ = "+PL.fmt(rho,0)+" kg/m³）",W-16*s,W<590?17:wl+24*s,{color:"#fff",size:11.5,align:"right",weight:"700"});
    D.text(ctx,"P = ρgh",W-16*s,wl+42*s,{color:"#fff",size:11,align:"right"});
    fillPill(ctx, 18, 18, "ゲージ圧（水面からの深さ）", PL.fmt(P, 1) + " kPa", 124, c);
  };

  function iceCube(ctx, x, y, a, i) {
    ctx.save(); ctx.translate(x, y); ctx.rotate((i % 3 - 1) * 0.18);
    const g = ctx.createLinearGradient(-a / 2, -a / 2, a / 2, a / 2);
    g.addColorStop(0, "rgba(250,254,255,0.95)"); g.addColorStop(1, "rgba(176,216,238,0.8)");
    ctx.fillStyle = g; AP.rrPath(ctx, -a / 2, -a / 2, a, a, a * 0.22); ctx.fill();
    ctx.strokeStyle = "rgba(110,160,196,0.85)"; ctx.lineWidth = 1; ctx.stroke();
    ctx.fillStyle = "rgba(255,255,255,0.85)"; ctx.fillRect(-a * 0.3, -a * 0.34, a * 0.26, a * 0.1);
    ctx.restore();
  }

  function heatingPalette() {
    return PL.theme.isLight()
      ? { face:PL.col("sim-bg-1"), ink:"#142c40", dim:"#405b71", grid:"rgba(57,92,124,.23)", edge:"#91a9bc", cool:"#08658b", warm:"#a24113" }
      : { face:"#101c2c", ink:"#f7faff", dim:"#c2d1e3", grid:"#33475c", edge:"#455b73", cool:"#67dcfa", warm:"#ffae74" };
  }

  // 先熔化、後升溫。每一輪只用一個倍率，時間軸上兩段的斜率才能直接比較。
  function heatingTrace(k, time, temp, f, end) {
    const { ctx, W, H, v: tm, a: m, b: power, s } = k;
    const { face, ink, dim, grid, edge, cool, warm } = heatingPalette();
    const x = .425 * W, width = .55 * W, x0 = x + .079 * W, x1 = x + width - .042 * W;
    const top = .268 * H, bottom = .574 * H, L = (t) => x0 + (x1 - x0) * t / end;
    const Y = T => bottom - (bottom - top) * T / 40;
    const label = (v, x, y, color = ink, size = 12, align = "left") =>
      D.text(ctx, v, x, y, { size, align, color, weight: "600" });
    D.rect(ctx, x, H * .065, width, H * .77, {
      fill: face, stroke: edge, r: 13 * s, width: 1.3
    });
    const left = x + .025 * W, right = x + width - .025 * W;
    const narrow = W < 560;
    if (!narrow) label("加熱時間", left, H * .162, dim);
    AP.lcd(ctx, narrow ? left : x + .155 * W, .096 * H, narrow ? width * .443 : .154 * W, .092 * H, (narrow ? "t = " : "") + PL.fmt(time, 1) + " s",
      { color: "rgb(255,205,121)", bg: "rgb(20,37,51)" });
    label("Q = " + PL.fmt(time * power / 1000, 1) + " kJ", right, H * .16, ink, 11, "right");
    label("°C", x0 + 8, top + 16, dim, 11);
    for (let t = 0; t <= 40; t += 10) {
      D.line(ctx, x0, Y(t), x1, Y(t), grid, 1);
      if (t % 20 === 0) label("" + t, x0 - 10, Y(t) + 4, dim, 11, "right");
    }
    for (let i = 0; i <= 6; i++) {
      const u = L(i * end / 6);
      D.line(ctx, u, top, u, bottom, grid, 1);
    }
    D.line(ctx, x0, bottom, x1, bottom, dim, 1);
    D.line(ctx, x0, top, x0, bottom, dim, 1);
    D.line(ctx, L(tm), top, L(tm), bottom, cool, 1, [4, 5]);
    label("0", x0, bottom + H * .062, dim, 11, "center");
    label(PL.fmt(tm, 1) + " s", Math.min(L(tm), x1 - 67), bottom + H * .062, cool, 11, "center");
    label("t / s", x1 + 5, bottom + H * .062, dim, 11, "right");
    const at = L(time), here = Y(temp);
    D.line(ctx, x0, bottom, L(Math.min(time, tm)), bottom, cool, 3.2);
    if (temp > 0) {
      D.line(ctx, at, here, at, bottom, warm, 1, [4, 4]);
      D.line(ctx, L(tm), bottom, at, here, warm, 3.2);
    }
    D.disc(ctx, at, here, 5.5, { fill: temp > 0 ? warm : cool, stroke: face, width: 1.5 });
    label("残っている氷 " + PL.fmt(m * (1 - f), 2) + " kg", left, H * .73, cool, 12);
    label(PL.fmt(temp, 1) + " °C", right, H * .73, temp > 0 ? warm : cool, 15, "right");
    D.rect(ctx, left, H * .765, right - left, 8 * s, { fill: grid, r: 3 * s });
    if (f < 1) D.rect(ctx, left, H * .765, (right - left) * (1 - f), 8 * s, { fill: cool, r: 3 * s });
  }

  // A lesson can compare the complete energy budget while the unheated
  // sample is still in view. The live thermometer only runs to 40 °C.
  function boilingPrediction(k, rising, axis) {
    const {ctx,W,H,v:melt,s}=k, end=melt+rising;
    const x=.425*W, left=x+Math.max(.064*W,37), right=.943*W;
    const top=.26*H, low=.51*H, X=t=>left+(right-left)*t/axis;
    const { face, ink, grid, edge, cool:ice, warm:water } = heatingPalette();
    const label=(text,x,y,color,align="left",size=11)=>D.text(ctx,text,x,y,{color,align,size,weight:"700"});
    D.rect(ctx,x,.065*H,W*.55,H*.77,{fill:face,stroke:edge,r:12*s});
    label("加熱曲線の予測",x+.024*W,.16*H,ink,"left",12);
    label("°C",right,.16*H,ink,"right");
    for(const temp of [0,50,100]){
      const y=low-(low-top)*temp/100;
      D.line(ctx,left,y,right,y,grid,1);
      label(String(temp),left-4,y+4,ink,"right",10);
    }
    for(let i=0;i<=4;i++){
      const u=X(axis*i/4);
      D.line(ctx,u,top,u,low,grid,1);
      if(i===0||i===4||i===2&&W>460)
        label(PL.fmt(axis*i/4,0)+(i===4?" s":""),u,low+.079*H,ink,i===4?"right":"center",10);
    }
    D.line(ctx,X(end),top,X(end),low,water,1,[3,4]);
    D.line(ctx,left,low,X(melt),low,ice,3.6);
    D.line(ctx,X(melt),low,X(end),top,water,3.6);
    for(const [u,y,col] of [[X(melt),low,ice],[X(end),top,water]])
      D.disc(ctx,u,y,4.2,{fill:col,stroke:face,width:1.3});
    for(const [name,seconds,color,fraction] of [["融解",melt,ice,.685],["沸点まで",rising,water,.78]]){
      label(name,x+.024*W,H*fraction,color);
      label(PL.fmt(seconds,seconds===melt?2:0)+" s",right,H*fraction,color,"right");
    }
  }

  SC["phase-change"] = k => {
    const { ctx, W, H, a: m, b: P, s, v: tm } = k;
    const end = tm + 40 * m * 4186 / P;
    const playback = 4.6 + 1.6 * Math.log10(1 + tm / 60);
    const dt = end * clamp(k.once(playback) / playback, 0, 1);
    const f = Math.min(dt / tm, 1), temp = Math.min(40, Math.max(0, dt - tm) * P / (m * 4186));
    if(k.running||k.dt) k.st.forecast=false;
    const prediction=k.st.forecast&&dt===0;
    const rising=100*m*4186/P;
    // 1 and 4 kg in the comparison use exactly the same scale. Expand
    // the short 0.1 kg example so the plateau remains legible.
    const longest=(m<.5?m:4)*(334000+418600)/P;
    const step=10**Math.floor(Math.log10(longest)), axis=Math.ceil(longest/step)*step;
    k.cv.state = { f, temp, elapsed: dt, prediction:prediction?{melt:tm,rising,axis}:null };
    const bench = H * .86, cx = W * .226;
    AP.labRoom(ctx, W, H, bench, {});
    const plate = W * .277, ph = Math.max(14, plate * .18);
    const base = AP.hotPlate(ctx, cx, bench, plate, P / 2000);
    const knobX = cx + .3 * plate, knobY = bench - ph / 2;
    const theta = Math.PI * (1.5 * fr(P, k.cfg.b) - 1.25);
    D.line(ctx, knobX, knobY, knobX + ph * .24 * Math.cos(theta), knobY + ph * .24 * Math.sin(theta), "#fff", 1.7);
    knob(k, 0, knobX, knobY, ph * .28 + 8, k.cfg.b, P);
    AP.lcd(ctx, cx - plate * .335, bench - ph * .9, plate * .48, ph * .8, PL.fmt(P, 0) + " W");
    const w = W * .201, h = H * .49, rim = base - h, left = cx - w / 2;
    const color = isL() ? "#006989" : "#7ae7ff", edge = isL() ? "#7098ac" : "#a1cee9";
    const radius = w * .062, level = h * .8 * m / 4;
    // 未浮起的冰塊堆在杯底。碎冰逐漸浮起後，融水量增加但排開的總水量不再增加。
    const layers = Math.ceil(m / .8), side = .18 * w * Math.cbrt(m / (.8 * layers) * (1 - f));
    const stack = side * (.8 * layers + .2);
    const depth = level * Math.min(1, f / .46);
    const surface = base - depth;
    const oval = (y, col, stroke) => {
      ctx.beginPath(); ctx.ellipse(cx, y, w * .5, radius, 0, 0, TAU);
      if (col) { ctx.fillStyle = col; ctx.fill(); }
      ctx.lineWidth = 1.4; ctx.strokeStyle = stroke; ctx.stroke();
    };
    ctx.save();
    oval(base, "rgba(127,190,212,.18)", edge);
    D.rect(ctx, left, rim, w, h, { fill: isL() ? "rgba(194,232,253,.12)" : "rgba(182,220,238,.08)" });
    oval(rim, "rgba(207,238,252,.15)", edge);
    if (depth > 0) {
      const liquid = ctx.createLinearGradient(0, surface, 0, base);
      liquid.addColorStop(0, "rgba(85,193,234,.46)"); liquid.addColorStop(1, "rgba(26,116,186,.63)");
      ctx.fillStyle = liquid; ctx.fillRect(left, surface, w, depth);
      oval(base, "rgba(25,121,198,.36)", edge);
      oval(surface, "rgba(133,223,250,.52)", "rgba(110,204,246,.84)");
    }
    if (side > .4) for (let row = 0; row < layers; row++) for (let col = 0; col < 4; col++) {
      const y = Math.min(base - stack, surface - side * .14) + side * (.52 + row * .8);
      iceCube(ctx, left + w * (.124 + col * .194 + .022 * (row % 2)), y, side, row * 4 + col);
    }
    if (depth > 0) {
      ctx.fillStyle = "rgba(40,150,218,.19)"; ctx.fillRect(left, surface, w, depth);
      D.line(ctx, left + 3, surface, left + w - 3, surface, "rgba(217,249,255,.78)", 1.5);
    }
    const thX = left + w * .836;
    AP.thermometer(ctx, thX, rim - .087 * H, base - 3, 12 * s, (temp + 4) / 50);
    const glass = ctx.createLinearGradient(left, 0, left + w, 0);
    for (const [p, a] of [[0,.3],[.08,.02],[.11,.54],[.14,.05],[.7,0],[.92,.24],[1,.04]])
      glass.addColorStop(p, "rgba(255,255,255," + a + ")");
    ctx.fillStyle = glass; ctx.fillRect(left, rim, w, h);
    for (const x of [left, left + w]) D.line(ctx, x, rim, x, base, edge, 1.5);
    for (let j = 1; j <= 8; j++)
      D.line(ctx, left + w * .47, base - j * h * .1, left + w * (j % 2 ? .54 : .61), base - j * h * .1, edge, 1.3);
    ctx.restore();
    const gaugeX = .066 * W, scaleH = .80 * h;
    D.line(ctx, gaugeX, base, gaugeX, base - scaleH, edge, 1.5);
    for (let i = 0; i <= 4; i++) {
      const y = base - i * scaleH / 4;
      D.line(ctx, gaugeX - 5, y, gaugeX + 4, y, edge, 1.5);
      if (i % 2 === 0) D.text(ctx, "" + i, gaugeX - 9, y + 4, { size: 11, align: "right" });
    }
    D.text(ctx, "kg", gaugeX, base - scaleH - 11, { size: 11, align: "center", color });
    D.line(ctx, gaugeX, base - level, left - 2, base - level, color, 2);
    D.disc(ctx, gaugeX, base - level, 5, { fill: color });
    gp(k, 1, gaugeX, base - level, (_, y) => (base - y) * 4 / scaleH);
    AP.lcd(ctx, cx - w * .52, H * .073, w * 1.04, H * .092, PL.fmt(temp, 1) + " °C",
      { align: "center", color: temp > 0 ? "rgb(255,188,124)" : "rgb(140,227,255)", bg: "rgb(21,38,58)" });
    if(prediction) boilingPrediction(k,rising,axis);
    else heatingTrace(k, dt, temp, f, end);
    D.text(ctx, prediction?"0 °C の氷を 100 °C の水にするまでの予測":dt === 0 ? "0 °C の氷を加熱して温度を観察しよう" : f < 1 ? "氷と水がまざっている：温度は 0 °C のまま" : "氷がすべてとけた → 水温が上がりはじめる",
      W / 2, H * .948, { color: PL.col("text"), size: 12, weight: "700", align: "center" });
  };

  /* 畫布下方說明列 */
  const CAP = {
    "apparent-weight": "エレベーターが上向きに加速すると体重計の読みは大きくなり（重く感じる）、下向きに加速すると小さくなる（軽く感じる）：N = m(g + a)",
    "spring-series-parallel": "同じ 200 g のおもりでも、直列では 2 本のばねがそれぞれのびて全体ののびが最大になり、並列では 2 本で分け合う",
    "center-of-mass": "d は重心まで、ℓ は支点までの距離。支点と重心が重なると m₁ℓ₁ = m₂ℓ₂ となり、ものさしは水平を保つ。",
    "force-time-profile": "台車は弾性衝突で跳ね返ります。グラフは力の大きさを表し、曲線の下の面積が力積の大きさ J です。力積が同じなら、接触時間が長いほど平均の力は小さくなります。移動距離と再生時間は模式的に示しています。",
    "rocket-equation": "燃料を噴き出す速さが大きく、燃料の割合が高いほど、燃え終わったときの速さは大きい：Δv = vₑ ln(m₀/m_f)",
    "work-angle": "仕事をするのは変位の向きの成分 F cosθ だけ。θ > 90° では負の仕事になる",
    "power-lab": "重い物を 3 m 持ち上げる仕事は決まっているので、速く終わるほど仕事率は大きい：P = W / t",
    "friction-thermal": "摩擦力のした仕事はすべて熱になる：Q = μmgd（木片の質量 1 kg）",
    "banked-curve": "傾いた路面の垂直抗力が向心力になる：tanθ = v² / (rg)。設計速度で曲がれば摩擦力はいらない",
    "damped-oscillation": "厚紙が大きいほど空気による減衰が大きく、振幅は速く小さくなる。β が ω₀ をこえると往復しなくなる",
    "coupled-oscillators": "台車を 1 台だけ引いてはなすと、エネルギーがまん中のばねを通って 2 台のあいだを行き来する",
    "hydrostatic-pressure": "深いほど圧力は大きい：P = ρgh。密度の大きい液体にすると、同じ深さでも圧力が大きい",
    "phase-change": "氷がとけているあいだは熱を吸収し続けても、温度は 0 °C のまま。とけるまでの時間 t = mL / P"
  };

  // 關係圖掃阻尼，固定初始振幅
  if (T["damped-oscillation"]) T["damped-oscillation"].sweep = "b";

  for (const [id, cfg] of Object.entries(T)) {
    PL.register(id, { build(root) {
      let heating;
      const api=PL.bench.instrument(root, id, cfg, {
        draw: SC[id], caption: CAP[id],
        handles: GR[id], attach: id==="phase-change" ? (st,B)=>{heating={st,B};}:GRIPS[id],
        sceneTime: id === "center-of-mass" ? B => { B.resetPivot(); return 0; }
          : id === "spring-series-parallel" ? () => 0 : undefined,
        section: "実験の条件", ratio: .58, width: 860,
        minH: {
          "apparent-weight": 284, "spring-series-parallel": 347, "center-of-mass": 306,
          "force-time-profile": 308, "rocket-equation": 284, "work-angle": 338,
          "power-lab": 324, "friction-thermal": 288, "banked-curve": 326,
          "damped-oscillation": 368, "coupled-oscillators": 368, "hydrostatic-pressure": 296,
          "phase-change": 318
        }[id],
        input: id === "phase-change" ? B => {heating.st.forecast=false; B.once.reset();} : null,
        digits: p => p[6] ?? (p[4] === "" ? 2 : 1), places: v => v < 1 ? 3 : 2
      });
      if(heating) api.teacherFrame=()=>{
        const {st,B}=heating;
        B.once.reset(); B.loop.reset(); st.forecast=true; B.render();
      };
      return api;
    } });
  }
})();
