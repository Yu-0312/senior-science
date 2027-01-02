/* 運動、熱傳與流體 */
(function () {
  "use strict";
  const PL = window.PhysicsLab, D = PL.draw, TAU = PL.TAU;
  const AP = PL.apparatus;
  const deg = value => value * Math.PI / 180;

  function cfg(kind, a, b, output, unit, calc, status, chart) {
    return { kind, a, b, output, unit, calc, status, chart };
  }

  /*
   * 鋼軌伸縮縫：自由伸長 ΔL = αL₀ΔT。伸長未達縫寬時鋼軌自由；縫閉合後鋼軌受壓、不再伸長，
   * 軸向壓應力 σ = E(ΔL − 縫寬)/L₀（鋼 E = 200 GPa、α = 1.2×10⁻⁵ /K）。
   * 挫曲是另一個穩定條件（側向約束與臨界載重），不能只看縫用完就判定。
   */
  const RAIL = { gap: 10, alpha: 1.2e-5, E: 200e9 };
  const railStress = (length, change) => RAIL.E * (change - RAIL.gap) / 1000 / length / 1e6; // MPa
  const railStatus = (length, dt, change) => {
    if (change > RAIL.gap + 1e-9) return "のび " + PL.fmt(change, 2) + " mm。すき間が閉じて、レールは圧縮 " + PL.fmt(railStress(length, change), 0) + " MPa（座屈するかは横方向の拘束で決まる）";
    if (change >= RAIL.gap - 1e-9) return "のび ΔL = " + PL.fmt(RAIL.gap, 2) + " mm。すき間がちょうど閉じて、レールは圧縮されない";
    return "のび ΔL = " + PL.fmt(change, 2) + " mm。すき間はまだ足りている";
  };

  const LABS = {
    "terminal-velocity": cfg("fall", ["物体の質量 m", 0.02, 5, 0.35, "kg"], ["抵抗の係数 b", 0.01, 2, 0.22, "kg/m"], "終端速度 vₜ", "m/s", (m, b) => Math.sqrt(m * 9.8 / b), (m, b, v) => "抵抗 = 重力。" + PL.fmt(v, 2) + " m/s で等速で落ちる", (x, b) => Math.sqrt(x * 9.8 / b)),
    "rolling-motion": cfg("rolling", ["慣性モーメントの係数 β", 0, 1, 0.4, ""], ["斜面の角 θ", 3, 40, 19, "°"], "転がり下りる加速度 a", "m/s²", (beta, theta) => 9.8 * Math.sin(deg(theta)) / (1 + beta), (beta, theta, a) => "エネルギーは並進と回転に分かれる。a =" + PL.fmt(a, 2) + " m/s²", (x, theta) => 9.8 * Math.sin(deg(theta)) / (1 + x)),
    "multistage-rocket": cfg("rocket", ["噴き出す速さ vₑ", 1200, 4600, 3100, "m/s"], ["各段の質量比", 1.2, 6, 2.8, ""], "2 段の Δv", "m/s", (ve, ratio) => 2 * ve * Math.log(ratio), (ve, ratio, v) => "1 段目を切り離して機体の質量を減らす。速度の増加の合計 " + PL.fmt(v, 1) + " m/s", (x, ratio) => 2 * x * Math.log(ratio)),
    "rotation-dynamics": cfg("rotor", ["加える力のモーメント τ", 0.2, 20, 7.5, "N·m"], ["慣性モーメント I", 0.1, 8, 2.2, "kg·m²"], "角加速度 α", "rad/s²", (torque, inertia) => torque / inertia, (torque, inertia, a) => "角加速度の向きは力のモーメントの向き。α = " + PL.fmt(a, 2), (x, inertia) => x / inertia),
    "heat-transfer": cfg("heat", ["温度差 ΔT", 5, 160, 75, "K"], ["壁の断熱値 R", 0.1, 3, 1.2, "m²·K/W"], "熱の流れの速さ", "W", (dt, insulation) => 1.2 * dt / insulation, (dt, insulation, q) => "断熱値が 2 倍なら、もれる熱は半分。いまは " + PL.fmt(q, 1) + " W", (x, insulation) => 1.2 * x / insulation),
    "thermal-expansion": cfg("expand", ["元の長さ L₀", 0.1, 12, 2.4, "m"], ["温度差 ΔT", 5, 300, 120, "K"], "のび ΔL", "mm", (l, dt) => l * RAIL.alpha * dt * 1000, railStatus, (x, dt) => x * RAIL.alpha * dt * 1000),
    "viscosity-reynolds": cfg("viscosity", ["流れの速さ v", 0.05, 6, 1.7, "m/s"], ["動粘度 ν", 0.1, 6, 1.1, "mm²/s"], "レイノルズ数 Re（管の直径 1 mm）", "", (v, nu) => 1000 * v / nu, (v, nu, re) => re < 2300 ? "流れは層流に近い" : "流れが乱流になりそう", (x, nu) => 1000 * x / nu),
    "continuity-hydraulic": cfg("hydraulic", ["大きいピストンの面積比", 1, 30, 12, ""], ["小さいピストンに加える力 F₁", 10, 600, 120, "N"], "持ち上げる力 F₂", "N", (ratio, force) => ratio * force, (ratio, force, out) => "圧力は同じで、動く距離は反比例する。持ち上げる力 " + PL.fmt(out, 0) + " N", (x, force) => x * force)
  };

  const label = (ctx, x, y, title, value, width, color) => PL.apparatus.readoutPill(ctx, x, y, title, value, color, width);

  /* ---------- 場景共用小工具 ---------- */
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const fr = (v, r) => clamp((v - r[1]) / Math.max(1e-9, r[2] - r[1]), 0, 1);
  const isL = () => PL.theme.isLight();
  const noteC = (ctx, col, x, y, w, h) => PL.theme.note(ctx, col, x, y, w, h);
  const SC = {};
  /* 拖曳把手的建立函式：GRIPS[id](st) 在建置時呼叫一次，st 與場景共用 */
  const GRIPS = {};
  /*
   * 旋鈕把手：抓住後左右拖，相對於按下時的值調整（旋鈕很小，用絕對位置換算會一抓就跳）。
   * perPx 是每 px 的變化量；log 為真時改成每 px 乘上固定倍率（頻率這類跨好幾個數量級的量）。
   */
  /* vert：1 上拖增、-1 下拖增（不給則左右拖）；perPx 可為函式（抓起時才算比例）；hold 見 holdOn */
  function knobGrip(st, slider, label, perPx, log, vert, hold) {
    let from = null;
    const h = PL.ui.handle(st.cv, { slider, label,
      toValue: (x, y) => {
        const p = vert ? -y * vert : x;
        if (!from) from = { p, v: slider.get(), k: perPx.call ? perPx() : perPx };
        const d = p - from.p;
        return log ? from.v * Math.pow(2, d * from.k) : from.v + d * from.k;
      },
      onGrab: () => holdOn(st, hold), onRelease: () => { from = null; st.hold = 0; } });
    (st.gs = st.gs || []).push(h);
    return h;
  }
  /* 一次性過程（滾下、落下、發射）：抓起時倒回起點並停住時間，只改初始條件；放手後才接著跑 */
  function holdOn(st, hold) { if (hold) { st.hold = 1; st.rewind(); } }
  /* 絕對位置把手：fn(x, y, g) 用場景存進 st.g 的幾何把座標反算成滑桿值 */
  function grip(st, slider, label, fn, hold) {
    (st.gs = st.gs || []).push(PL.ui.handle(st.cv, { slider, label, toValue: (x, y) => st.g ? fn(x, y, st.g) : NaN,
      onGrab: () => holdOn(st, hold), onRelease: () => { st.hold = 0; } }));
  }
  const pin = (k, i, x, y) => { const g = k.st && k.st.gs && k.st.gs[i]; if (g) x == null ? g.hide() : g.place(x, y); };
  const G = (k, o) => { if (k.st) k.st.g = o; };
  const unfr = (u, r) => r[1] + clamp(u, 0, 1) * (r[2] - r[1]);
  const toDeg = r => r * 180 / Math.PI;

  /* 火箭（側視）：底部中心 (x, by)、寬 w、高 h；fuel 0..1 為剖面窗燃料量；nose 是否有鼻錐 */
  function rocketBody(ctx, x, by, w, h, fuel, nose, fins, col) {
    const top = by - h;
    const g = ctx.createLinearGradient(x - w / 2, 0, x + w / 2, 0);
    g.addColorStop(0, "rgb(190,196,206)"); g.addColorStop(0.35, "rgb(250,251,252)"); g.addColorStop(1, "rgb(168,174,186)");
    ctx.fillStyle = g; ctx.fillRect(x - w / 2, top, w, h);
    ctx.strokeStyle = "rgba(40,48,60,0.35)"; ctx.lineWidth = 1; ctx.strokeRect(x - w / 2, top, w, h);
    ctx.fillStyle = col || "rgb(214,60,52)";
    if (nose) { ctx.beginPath(); ctx.moveTo(x - w / 2, top); ctx.quadraticCurveTo(x - w * 0.45, top - w * 0.9, x, top - w * 1.2); ctx.quadraticCurveTo(x + w * 0.45, top - w * 0.9, x + w / 2, top); ctx.closePath(); ctx.fill(); }
    if (fins) [-1, 1].forEach(sd => { ctx.beginPath(); ctx.moveTo(x + sd * w / 2, by - h * 0.28); ctx.lineTo(x + sd * w * 1.05, by + 2); ctx.lineTo(x + sd * w / 2, by); ctx.closePath(); ctx.fill(); });
    const wy0 = top + h * 0.14, wy1 = by - h * 0.14, ww = w * 0.42;
    ctx.fillStyle = "rgb(30,36,46)"; ctx.fillRect(x - ww / 2, wy0, ww, wy1 - wy0);
    const fh = (wy1 - wy0 - 4) * clamp(fuel, 0, 1);
    const fg = ctx.createLinearGradient(0, wy1 - fh, 0, wy1);
    fg.addColorStop(0, "rgb(255,196,90)"); fg.addColorStop(1, "rgb(226,120,40)");
    ctx.fillStyle = fg; ctx.fillRect(x - ww / 2 + 2, wy1 - 2 - fh, ww - 4, fh);
    ctx.fillStyle = "rgb(60,64,72)"; ctx.beginPath(); ctx.moveTo(x - w * 0.3, by); ctx.lineTo(x + w * 0.3, by); ctx.lineTo(x + w * 0.38, by + 7); ctx.lineTo(x - w * 0.38, by + 7); ctx.closePath(); ctx.fill();
  }
  function flame(ctx, x, y, w, len, t) {
    const fl = len * (0.9 + 0.1 * Math.sin(t * 40));
    const fg = ctx.createLinearGradient(0, y, 0, y + fl);
    fg.addColorStop(0, "rgba(255,250,220,0.95)"); fg.addColorStop(0.35, "rgba(255,180,60,0.9)"); fg.addColorStop(1, "rgba(255,90,20,0)");
    ctx.fillStyle = fg; ctx.beginPath(); ctx.moveTo(x - w * 0.34, y); ctx.quadraticCurveTo(x, y + fl * 1.1, x + w * 0.34, y); ctx.closePath(); ctx.fill();
  }

  /* 終端速度：空投物資掛著降落傘，雲往上捲動（我們跟著它一起往下掉） */
  // 拉傘緣撐大傘面 → 阻力係數；拉貨箱右上角放大貨箱 → 質量
  GRIPS["terminal-velocity"] = (st, C) => {
    grip(st, st.sb, "かさのふち（引いて広げる）", (x, y, g) => unfr(Math.pow(clamp((2 * (x - g.cx) / g.s - 70) / 170, 0, 1), 2), C.b));
    grip(st, st.sa, "荷物の箱（角を引いて大きくする）", (x, y, g) => 5 * Math.pow(clamp(((Math.abs(x - g.cx) + (g.cy - y) / 2) / g.s - 28) / 36, 0, 1), 3));
  };
  SC["terminal-velocity"] = k => {
    const { ctx, W, H, a: m, b: bd, t, s, c, v: vt, cfg } = k;
    AP.outdoor(ctx, W, H, H * 1.7, { ground: "none", hills: false, clouds: false, sunX: W * 0.86, sunY: H * 0.13 });
    const sp = Math.min(560, 8 * vt) * s;
    for (let i = 0; i < 7; i++) {
      const x = ((i * 173) % 100) / 100 * W, span = H + 160;
      const y = ((i * 97 + 40 - t * sp * (0.7 + (i % 3) * 0.15)) % span + span) % span - 80;
      AP.cloud(ctx, x, y, (40 + (i % 3) * 18) * s, isL() ? 0.9 : 1);
    }
    const ax = W * 0.14 + ((t * 30 * s) % (W * 0.9)), ay = H * 0.16;
    ctx.fillStyle = isL() ? "rgba(90,100,120,0.8)" : "rgba(180,190,210,0.7)";
    ctx.beginPath(); ctx.ellipse(ax, ay, 14 * s, 3 * s, 0, 0, PL.TAU); ctx.fill(); ctx.fillRect(ax - 3 * s, ay - 9 * s, 5 * s, 18 * s); ctx.fillRect(ax - 13 * s, ay - 5 * s, 4 * s, 5 * s);
    const cx = W * 0.5 + Math.sin(t * 1.2) * 6 * s, cy = H * .61;
    const cw = (70 + 170 * Math.sqrt(fr(bd, cfg.b))) * s, chh = cw * .33, ctop = cy - 207 * s;
    const box = (28 + 36 * Math.cbrt(m / 5)) * s;
    const hem = ctop + chh, radius = cw / 2;
    for (let i = 0; i <= 8; i++) {
      const f = i / 4 - 1;
      D.line(ctx, cx + radius * f, hem, cx + box * .39 * f, cy - box, PL.col("text-dim"), 1.25);
    }
    // 傘面從頂部排氣孔展開，吊索接在每一瓣的傘緣與箱頂。
    ctx.save(); ctx.beginPath(); ctx.ellipse(cx, hem, radius, chh, 0, Math.PI, PL.TAU); ctx.fillStyle = "#c1cad6"; ctx.fill(); ctx.clip();
    for (let i = 0; i < 8; i++) {
      const f = i / 4 - 1, a = cx + radius * f, b = cx + radius * (f + .25);
      const grad = ctx.createLinearGradient(a, ctop, b, hem);
      grad.addColorStop(0, i % 2 ? "#eef2fa" : "#f8967b");
      grad.addColorStop(1, i % 2 ? "#b6c5d9" : "#bf3925");
      ctx.fillStyle = grad; ctx.beginPath(); ctx.moveTo(cx + f * radius * .16, ctop);
      ctx.quadraticCurveTo(a, ctop, a, hem); ctx.lineTo(b, hem);
      ctx.quadraticCurveTo(b, ctop, cx + (f + .25) * radius * .16, ctop); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
    D.line(ctx, cx - radius, hem, cx + radius, hem, "#934438", 1.5);
    ctx.fillStyle = "#a7bcc8"; ctx.beginPath(); ctx.ellipse(cx, ctop, radius * .15, 3 * s, 0, 0, PL.TAU); ctx.fill();
    AP.crate(ctx, cx, cy, box, box, { noShadow: true });
    G(k, { cx, cy, s }); pin(k, 0, cx + cw / 2, ctop + chh); pin(k, 1, cx + box / 2, cy - box);
    for (let i = 0; i < Math.min(12, Math.round(vt / 3) + 2); i++) {
      const lx = cx + ((i * 53) % 140 - 70) * s, ly = ((cy + 60 * s - t * sp * 1.4 - i * 37) % (H * 0.5) + H * 0.5) % (H * 0.5) + cy - H * 0.2;
      ctx.strokeStyle = isL() ? "rgba(255,255,255,0.9)" : "rgba(200,215,240,0.45)"; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.moveTo(lx, ly); ctx.lineTo(lx, ly - 22 * s); ctx.stroke();
    }
    // 在終端速度的左右比較阻力大小，橫向參照為固定重力。
    const x0 = W * .09, y0 = H * .83, span = W * .25, yScale = H * .12;
    D.line(ctx, x0, y0 - 1.9 * yScale, x0, y0, PL.col("text"), 1.2);
    D.line(ctx, x0, y0, x0 + span * 1.3, y0, PL.col("text"), 1.2);
    D.line(ctx, x0, y0 - yScale, x0 + span * 1.3, y0 - yScale, "#cf4f38", 2, [4, 3]);
    ctx.strokeStyle = "#296dbb"; ctx.lineWidth = 2.3; ctx.beginPath();
    for (let i = 0; i <= 39; i++) {
      const f = i / 30;
      ctx.lineTo(x0 + span * f, y0 - yScale * f * f);
    }
    ctx.stroke(); AP.brassDisc(ctx, x0 + span, y0 - yScale, 5 * s);
    D.line(ctx, x0 + span, y0 - yScale, x0 + span, y0, PL.col("text-dim"), 1, [3, 3]);
    D.text(ctx, "vₜ", x0 + span, y0 + 17, { color: PL.col("text"), align: "center", size: 11 });
    D.text(ctx, "bv² = mg", x0, y0 - yScale * 2.3, { color: PL.col("text"), size: 11, weight: "700" });
    D.text(ctx, PL.fmt(m * 9.8, 2) + " N", x0 + 6, y0 - yScale - 7, { color: PL.col("text"), size: 10 });
    const fl = (32 + 56 * Math.sqrt(m / 5)) * s;
    D.arrow(ctx, cx + box / 2 + 18 * s, cy - box / 2, cx + box / 2 + 18 * s, cy - box / 2 + fl, { color: "#e0473c", width: 2.8, label: "mg", lx: 10, ly: 4 });
    D.arrow(ctx, cx - box / 2 - 23 * s, cy - box / 2, cx - box / 2 - 23 * s, cy - box / 2 - fl, { color: "#2f7fd8", width: 2.8, label: "抵抗", lx: -38, ly: 12 });
    // 右上角是太陽或月亮，字壓上去會看不見：整組往左讓開
    const lcdW = Math.max(152 * s, 130);
    AP.lcd(ctx, W * .78 - lcdW, 12, lcdW, Math.max(26 * s, 23), "v = " + PL.fmt(vt, 3) + " m/s", { color: "rgb(120,236,255)" });
    D.text(ctx, "等速で落ちている：抵抗 = 重力", W - 18 * s, H * .91, { color: PL.col("text"), size: 11.5, align: "right", weight: "700" });
    D.text(ctx, "m = " + PL.fmt(m, 2) + " kg", W * .82, cy - box / 2, { color: PL.col("text"), size: 11, align: "center", weight: "700" });
    label(ctx, 20, 18, "終端速度 vₜ", PL.fmt(vt, 3) + " m/s", 118, c);
  };

  /* 滾動：斜面上的滑塊／球／圓柱／圓環，頻閃殘影看得出加速度 */
  // 固定同一條 2 m 軌道的全長，從頂端高度反求傾角。抓起時物體回到頂端。
  GRIPS["rolling-motion"] = st => grip(st, st.sb, "斜面のてっぺん（上下に動かす）", (x, y, g) => toDeg(Math.asin(clamp((g.yB - y) / g.len, 0, 1))), 1);
  SC["rolling-motion"] = k => {
    const { ctx, W, H, a: beta, b: th, t, s, c, v: acc } = k;
    const benchY = H * 0.88;
    AP.labRoom(ctx, W, H, benchY, {});
    const thr = th * Math.PI / 180, xA = 60 * s;
    const len = Math.min(W - 130 * s, (benchY - 106 * s) / Math.sin(deg(40)));      // 斜坡最陡時，頂端還在左上角的讀數下面
    const xB = xA + len * Math.cos(thr), yA = benchY - 6 * s - len * Math.sin(thr), yB = benchY - 6 * s;
    const nx = Math.sin(thr), ny = -Math.cos(thr);
    AP.poly(ctx, [{ x: xA, y: yA }, { x: xB, y: yB }, { x: xB, y: yB + 8 * s }, { x: xA, y: yA + 8 * s }], "rgb(196,150,96)", "rgba(90,60,30,0.7)");
    ctx.fillStyle = "rgb(160,116,64)"; ctx.fillRect(xA, yA + 8 * s, 14 * s, benchY - yA - 8 * s);
    G(k, { xA, xB, yB, len }); pin(k, 0, xA + 7 * s, yA);
    AP.steel(ctx, xB + 2 * s, yB - 18 * s, 6 * s, 20 * s, 6);
    const R = 20 * s, pxPerM = len / 2, aPx = Math.max(0.02, acc) * pxPerM;
    const T = Math.sqrt(2 * (len - 2.6 * R) / aPx), tau = k.once(T + 0.3), tt = Math.min(tau, T);
    const pos = d => ({ x: xA + (R * 0.6 + d) * Math.cos(thr) + nx * R, y: yA + (R * 0.6 + d) * Math.sin(thr) + ny * R });
    const kind = beta < 0.03 ? "block" : beta < 0.45 ? "ball" : "disk";
    const hole = kind === "disk" ? R * Math.sqrt(clamp(2 * beta - 1, 0, .81)) : 0;
    const drawObj = (p, rot, alpha) => {
      ctx.save(); ctx.globalAlpha = alpha;
      if (kind === "block") { AP.woodBlock(ctx, p.x - nx * R, p.y - ny * R, 2 * R, 1.3 * R, thr); ctx.restore(); return; }
      if (kind === "ball") {
        const g = ctx.createRadialGradient(p.x - R * 0.35, p.y - R * 0.4, R * 0.1, p.x, p.y, R);
        g.addColorStop(0, "rgb(236,242,250)"); g.addColorStop(0.55, "rgb(150,162,180)"); g.addColorStop(1, "rgb(60,68,82)");
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p.x, p.y, R, 0, PL.TAU); ctx.fill();
      } else {
        if (hole > 1) {
          ctx.beginPath(); ctx.rect(p.x - R, p.y - R, R * 2, R * 2);
          ctx.arc(p.x, p.y, hole, 0, PL.TAU, true); ctx.clip("evenodd");
        }
        ctx.fillStyle = "rgb(120,130,146)"; ctx.beginPath(); ctx.arc(p.x, p.y, R, 0, PL.TAU); ctx.fill();
        const g = ctx.createRadialGradient(p.x - R * 0.3, p.y - R * 0.3, R * 0.1, p.x, p.y, R);
        g.addColorStop(0, "rgb(214,220,230)"); g.addColorStop(1, "rgb(130,140,156)");
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p.x, p.y, R * 0.92, 0, PL.TAU); ctx.fill();
        if (hole > 1) { ctx.strokeStyle = "rgba(40,48,60,0.6)"; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(p.x, p.y, hole, 0, PL.TAU); ctx.stroke(); }
      }
      ctx.strokeStyle = "rgba(214,60,52,0.95)"; ctx.lineWidth = 2.4;
      const r0 = Math.max(hole, 0), r1 = R * 0.92;
      ctx.beginPath(); ctx.moveTo(p.x + Math.cos(rot) * r0, p.y + Math.sin(rot) * r0); ctx.lineTo(p.x + Math.cos(rot) * r1, p.y + Math.sin(rot) * r1); ctx.stroke();
      ctx.restore();
    };
    for (let q = 0.25; q < tt; q += 0.25) { const d = 0.5 * aPx * q * q; drawObj(pos(d), d / R, 0.22); }
    const d = 0.5 * aPx * tt * tt, p = pos(d);
    k.cv.state = { d, R, len, tt, T };
    drawObj(p, d / R, 1);
    k.obj(p.x, p.y);
    const v = aPx * tt;
    if (v > 4) D.arrow(ctx, p.x, p.y - R - 8 * s, p.x + Math.cos(thr) * Math.min(90 * s, v * 0.35), p.y - R - 8 * s + Math.sin(thr) * Math.min(90 * s, v * 0.35), { color: PL.col("accent-2"), width: 2.2, label: "v" });
    const names = { block: "摩擦のない物体（β = 0）", ball: "中身の詰まった球（β ≈ 0.4）", disk: beta < 0.7 ? "中身の詰まった円柱（β ≈ 0.5）" : "輪（β ≈ 1）" };
    const typical = [0, .4, .5, 1].some(v => Math.abs(beta - v) < 1e-7);
    D.text(ctx, typical ? names[kind] : "β = " + PL.fmt(beta, 2), W - 18 * s, 44 * s, { color: PL.col("text"), size: 12.5, align: "right", weight: "700" });
    D.text(ctx, "a = g sinθ / (1 + β)", W - 18 * s, 44 * s + 19, { color: PL.col("text-dim"), size: 11, align: "right" });
    const share = beta / (1 + beta), end = W - 18 * s, width = W * .3, y = 44 * s + 36;
    D.line(ctx, end - width, y, end - width * share, y, "#3886c8", 9);
    if (share) D.line(ctx, end - width * share, y, end, y, "#db7134", 9);
    D.text(ctx, "回転の割合 " + PL.fmt(share * 100, 1) + "%", end, y + 22, { color: PL.col("text"), size: 11, align: "right", weight: "700" });
    for (let i = 1; i < 10; i++) {
      const x = xA + (xB - xA) * i / 10, y = yA + (yB - yA) * i / 10;
      D.line(ctx, x, y, x - nx * 6 * s, y - ny * 6 * s, "#81532b", 1.3);
    }
    D.text(ctx, "残像の間隔 0.25 s", W * 0.16, yB + 28 * s, { color: PL.col("text-dim"), size: 10.5 });
    ctx.save(); ctx.strokeStyle = PL.col("warn"); ctx.lineWidth = 1.4; ctx.beginPath(); ctx.arc(xB, yB, 34 * s, Math.PI, Math.PI + thr); ctx.stroke(); ctx.restore();
    D.text(ctx, "θ = " + PL.fmt(th, 0) + "°", W - 28 * s, yB + 28 * s, { color: PL.col("warn"), size: 11, align: "right", weight: "700" });
    label(ctx, 20, 18, "転がり下りる加速度 a", PL.fmt(acc, 2) + " m/s²", 118, c);
  };

  /* 兩節火箭：第一節燒完就丟掉，第二節接著加速 */
  // 發射前在剖面窗上下拉燃料液面 → 質量比 = 1 / (1 − 燃料比例)；點火後把手收起
  GRIPS["multistage-rocket"] = st => grip(st, st.sb, "1 段目の燃料（上下に引く）", (x, y, g) => 1 / (1 - clamp((g.w1 - 2 - y) / (g.w1 - g.w0 - 4), 0, 0.9)), 1);
  SC["multistage-rocket"] = k => {
    const { ctx, W, H, a: ve, b: ratio, t, s, c, v: dv, cfg } = k;
    const tau = k.once(7.5), f1 = 1 - 1 / ratio;
    const u1 = clamp((tau - 1) / 2.5, 0, 1), u2 = clamp((tau - 4) / 2.5, 0, 1);
    const on1 = tau > 1 && tau < 3.5, on2 = tau > 4 && tau < 6.5, sep = tau >= 3.5;
    const v1 = ve * Math.log(1 / (1 - f1 * u1)), vNow = v1 + ve * Math.log(1 / (1 - f1 * u2));
    let alt = 0;
    for (let i = 0; i < 24; i++) { const tt = (i + 0.5) / 24 * tau; const a1 = clamp((tt - 1) / 2.5, 0, 1), a2 = clamp((tt - 4) / 2.5, 0, 1); alt += (ve * Math.log(1 / (1 - f1 * a1)) + ve * Math.log(1 / (1 - f1 * a2))) * tau / 24; }
    const gy = H * .9, hr = Math.min(H * .52, 280 * s), wr = hr * .153, padX = W * (W < 500 ? .348 : .412);
    const h1 = hr * 0.55, h2 = hr * 0.45 - wr * 1.2;
    const base = gy - 14 * s - alt * 0.03 * s;
    const shift = Math.max(0, H * 0.45 - (base - hr * 0.5));
    AP.outdoor(ctx, W, H, gy + shift, { t, hills: true, sunX: W * .14 });
    if (gy + shift < H + 20) { ctx.fillStyle = isL() ? "#9a9ea6" : "#3a3e46"; ctx.fillRect(padX - 70 * s, gy + shift - 12 * s, 140 * s, 12 * s); AP.steel(ctx, padX - wr - 40 * s, gy + shift - hr * 1.05, 12 * s, hr * 1.05 - 12 * s, -8); }
    const by = base + shift, flameL = (26 + 80 * fr(ve, cfg.a)) * s;
    k.cv.state = { alt, tau, u1, u2, on1, on2, sep, vNow };
    const w0 = by - h1 * 0.86, w1 = by - h1 * 0.14;
    G(k, { w0, w1 }); tau < 1 ? pin(k, 0, padX, w1 - 2 - (w1 - w0 - 4) * f1) : pin(k, 0);
    // 第一節（分離後往下掉並旋轉）
    if (!sep) { if (on1) flame(ctx, padX, by + 6, wr, flameL, t); rocketBody(ctx, padX, by, wr, h1, f1 * (1 - u1), false, true); }
    else {
      const ts = tau - 3.5, fx = padX - ts * 26 * s, fy = by - h1 * 0 + ts * ts * 60 * s + ts * 20 * s;
      ctx.save(); ctx.translate(fx, fy - h1 / 2); ctx.rotate(-ts * 0.9); ctx.translate(-fx, -(fy - h1 / 2)); rocketBody(ctx, fx, fy, wr, h1, 0, false, true); ctx.restore();
      if (ts < 1.2) AP.smokePuff(ctx, padX, by - h1, ts, { scale: 1.2 * s, seed: 4, life: 1.2 });
    }
    const b2 = by - h1 - 2 * s;
    if (on2) flame(ctx, padX, b2 + 6, wr * 0.9, flameL * 0.9, t);
    rocketBody(ctx, padX, b2, wr * 0.92, h2, f1 * (1 - u2), true, false, "rgb(70,110,200)");
    // 相同質量比下，共用最大排氣速度對應的一級增速作為滿刻度。
    const vmax = cfg.a[2] * Math.log(ratio);
    const small = W < 500, x0 = W * (small ? .541 : .602), pw = W * .95 - x0, py = H * .385, step = H * .152;
    ctx.save(); ctx.fillStyle = "rgba(15,29,49,.88)"; AP.rrPath(ctx, x0 - 12 * s, py - 25 * s, pw + 24 * s, 2 * step + 42 * s, 9 * s); ctx.fill();
    [v1, vNow - v1].forEach((v, i) => {
      const y = py + step * i, col = i ? "#85cdff" : "#ffd07b";
      ctx.fillStyle = "rgba(202,224,245,.24)"; ctx.fillRect(x0, y + 10 * s, pw, 11 * s);
      ctx.fillStyle = col; ctx.fillRect(x0, y + 10 * s, pw * v / vmax, 11 * s);
      D.text(ctx, (i ? "Δv₂ = " : "Δv₁ = ") + PL.fmt(v, 2) + " m/s", x0, y, { color: col, size: 11, weight: "700", maxWidth: pw });
    });
    D.text(ctx, "vₑ ln r = " + PL.fmt(dv / 2, 2) + " m/s", x0, py + step * 2, { color: "#f3f7ff", size: 10.5, weight: "700", maxWidth: pw });
    ctx.restore();
    k.obj(padX, b2 - h2 * 0.5);
    const lcdW = Math.max(148, 158 * s);
    AP.lcd(ctx, W - 18 * s - lcdW, 18 * s, lcdW, Math.max(21, 24 * s), "v = " + PL.fmt(vNow, 1) + " m/s", { color: "rgb(120,236,255)" });
    const st = tau <= 1 ? "点火まで…" : on1 ? "1 段目が燃焼中" : tau <= 4 ? "1 段目を切り離した！ 空の機体を捨てる" : on2 ? "2 段目が燃焼中" : "2 段とも燃え終わった：Δv = 2vₑ ln(比)";
    D.text(ctx, st, W - 18 * s, Math.max(66 * s, 50), { color: sep && tau < 4 ? PL.col("danger") : PL.col("text"), size: 12, align: "right", weight: "700" });
    if (!sep) D.text(ctx, "1 段目", padX + wr * 0.7, by - h1 * 0.5, { color: PL.col("text-dim"), size: 10 });
    D.text(ctx, "2 段目", padX + (small ? -.7 : .7) * wr, b2 - h2 * .5, { color: PL.col("text-dim"), size: 10, align: small ? "right" : "left" });
    if (tau >= 5.4) {
      // 固定縱軸畫出兩段燃燒間的等速滑行；未經過的時刻不畫線。
      const ox = W * .088, oy = H * .82, dx = W * .373 / 6.5, dy = H * .252 / (2 * vmax);
      const X = t => ox + t * dx, Y = v => oy - v * dy, ink = isL() ? "#163751" : "#e3f1ff";
      AP.infoCard(ctx, ox - 14, oy - .267 * H - 28, dx * 6.5 + 52, .267 * H + 57);
      D.line(ctx, ox, oy - .267 * H, ox, oy, ink, 1.5);
      D.line(ctx, ox, oy, X(6.5) + 4, oy, ink, 1.5);
      D.text(ctx, "v (m/s)", ox - 4, oy - .267 * H - 5, { color: ink, size: 11, weight: "700" });
      D.text(ctx, "t (s)", X(6.5) + 11, oy + 4, { color: ink, size: 10 });
      for (const tick of [1, 3.5, 6.5]) {
        D.line(ctx, X(tick), oy, X(tick), oy + 4, ink, 1.5);
        D.text(ctx, String(tick), X(tick), oy + 18, { color: ink, size: 10, align: "center" });
      }
      const speed = t => [1,4].reduce((v,start) => v - ve * Math.log(1 - f1 * clamp((t - start) / 2.5, 0, 1)), 0);
      const end = Math.min(6.5, tau);
      ctx.save(); ctx.lineWidth = 3; ctx.lineJoin = "round";
      for (const [a,b,tint] of [[0,1,ink],[1,3.5,isL()?"#a65112":"#ffc46f"],[3.5,4,ink],[4,end,isL()?"#165da1":"#72cfff"]]) {
        ctx.strokeStyle = tint; ctx.beginPath(); ctx.moveTo(X(a), Y(speed(a)));
        for (let t = a + .05; t < b; t += .05) ctx.lineTo(X(t), Y(speed(t)));
        ctx.lineTo(X(b), Y(speed(b))); ctx.stroke();
      }
      ctx.restore();
      D.disc(ctx, X(end), Y(speed(end)), 4, { fill: ink });
      D.line(ctx, X(3.5), Y(v1), X(3.5), oy, ink, 1.2, [3, 4]);
    }
    label(ctx, 20, 18, "2 段の Δv の合計", PL.fmt(dv, 1) + " m/s", 126, c);
  };

  /* 轉動定律：砝碼拉動飛輪；配重往外移，轉動慣量變大 */
  // 沿輻條推拉配重塊 → 轉動慣量；上下拖砝碼（往下＝加砝碼）→ 力矩。抓起時砝碼回到起點
  GRIPS["rotation-dynamics"] = (st, C) => {
    grip(st, st.sb, "おもり（スポークにそって動かす）", (x, y, g) => unfr((Math.hypot(x - g.cx, y - g.cy) - g.near) / (g.far - g.near), C.b), 1);
    knobGrip(st, st.sa, "おもり（下に引く＝重くする）", 0.12, false, -1, 1);
  };
  SC["rotation-dynamics"] = k => {
    const { ctx, W, H, a: tq, b: I, t, s, c, v: alpha, cfg } = k;
    const benchY = H * 0.9;
    AP.labRoom(ctx, W, H, benchY, {});
    const cx = W * .266, cy = H * .45, R = Math.min(H * .3, W * .196), rh = 12;
    AP.steel(ctx, cx - 7 * s, cy, 14 * s, benchY - cy - 8 * s, -6);
    AP.steel(ctx, cx - 60 * s, benchY - 9 * s, 120 * s, 9 * s, -10);
    // Keep the nearest brass weight clear of the hub. Its displacement
    // is a schematic control for I, not a calibrated radial ruler.
    const near = Math.max(25, R * .26), far = Math.min(R - 12, R * .9);
    const massR = near + (far - near) * fr(I, cfg.b);
    const mw = (18 + 26 * fr(tq, cfg.a)) * s, mh = mw * 0.8;
    const drop0 = cy + R * 0.2, maxDrop = benchY - 14 * s - mh - drop0;
    // 落距等於槽半徑乘轉角。依 α 求出到達底端的確切時刻，避免高速封頂後讀數和輪角分離。
    const tEnd = Math.sqrt(2 * maxDrop / (rh * alpha));
    const tc = Math.min(t % (tEnd + 1), tEnd), ang = 0.5 * alpha * tc * tc, w = alpha * tc;
    AP.flywheel(ctx, cx, cy, R, ang, massR, 6);
    const drop = Math.min(maxDrop, rh * ang);
    k.cv.state = { ang, drop, maxDrop, tc, w };
    const pointer = (a, r) => [cx + r * Math.cos(a), cy + r * Math.sin(a)];
    for (let i = 0; i < 24; i++) {
      const a = i * TAU / 24;
      D.line(ctx, ...pointer(a, R + 8), ...pointer(a, R + 8 + (i % 6 ? 4 : 9) * s), PL.theme.pale(.54), i % 6 ? 1 : 2);
    }
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(ang);
    ctx.fillStyle = "#c75039"; ctx.fillRect(massR - 6, -5, 12, 10);
    AP.brassDisc(ctx, massR, 0, 2.5);
    ctx.restore();
    // 力矩刻度固定在架上，從頂端順時針走半圈代表 20 N·m。
    // 總轉角另由輪上的紅色配重與 θ 顯示，不讓靜止時的弧長看似已轉過的角度。
    const arcR=R+14, start=-Math.PI/2, sweep=Math.PI*tq/20, end=start+sweep;
    const torqueColor=PL.col("warn");
    ctx.save();
    ctx.strokeStyle=PL.theme.pale(.22);ctx.lineWidth=5;
    ctx.beginPath();ctx.arc(cx,cy,arcR,start,start+Math.PI);ctx.stroke();
    ctx.strokeStyle=torqueColor;ctx.lineWidth=4;
    ctx.beginPath();ctx.arc(cx,cy,arcR,start,end);ctx.stroke();
    ctx.restore();
    for(let j=0;j<=4;j++){
      const a=start+Math.PI*j/4;
      D.line(ctx,...pointer(a,arcR-3),...pointer(a,arcR+4),PL.col("text-dim"),1.2);
    }
    if(sweep*arcR>9)D.arrow(ctx,...pointer(end-10/arcR,arcR),...pointer(end,arcR),{color:torqueColor,width:3.4,head:9});
    else D.disc(ctx,...pointer(end,arcR),3.5,{fill:torqueColor});
    D.text(ctx,"τ",cx-12,cy-arcR,{color:torqueColor,size:13,weight:"700",align:"right"});
    // Pull at the top of the drum and deflect over a fixed pulley.
    // The drum lever arm is still rh, and the payout is still rh·θ.
    const pulleyR = Math.max(9, 14 * s), pulleyX = cx + R + Math.max(28, 34 * s), pulleyY = cy - rh + pulleyR;
    const loadX = pulleyX + pulleyR, loadY = drop0 + drop + 5;
    AP.steel(ctx, pulleyX - 3, pulleyY, 6, benchY - pulleyY - 4, -7);
    AP.pulley(ctx, pulleyX, pulleyY, pulleyR);
    AP.cord(ctx, cx, cy - rh, pulleyX, cy - rh);
    AP.cord(ctx, loadX, pulleyY, loadX, loadY);
    AP.weight(ctx, loadX, loadY, mw, mh, null);
    G(k, { cx, cy, R, near, far });
    pin(k, 0, cx + Math.cos(ang) * massR, cy + Math.sin(ang) * massR);
    pin(k, 1, loadX, loadY + mh / 2);
    D.text(ctx, "τ", loadX + Math.max(mw * .5 + 6, 23), loadY + mh / 2 + 4, { color: PL.col("warn"), size: 12, weight: "700" });
    const lcdW = Math.max(139, 147 * s);
    AP.lcd(ctx, W - lcdW - 10, 14, lcdW, Math.max(23, 24 * s), "ω = " + PL.fmt(w, 1) + " rad/s", { color: "rgb(130,240,170)" });
    const rx = W * .813, y0 = H * .254, pad = H * .086;
    D.text(ctx, "α = τ / I", rx, y0, { color: PL.col("text"), size: 13, align: "center", weight: "700" });
    D.text(ctx, "I = " + PL.fmt(I, 2) + " kg·m²", rx, y0 + pad, { color: PL.col("text-dim"), size: 11, align: "center" });
    D.text(ctx, "τ = " + PL.fmt(tq, 1) + " N·m", rx, y0 + 2 * pad, { color: torqueColor, size: 11, align: "center", weight:"700" });
    D.text(ctx, W < 560 ? "r ↑ → I ↑" : "おもりが軸から遠いほど I が大きい", rx, y0 + 3 * pad, { color: PL.col("accent-2"), size: 11, align: "center", weight: "700" });
    D.text(ctx,"α = "+PL.fmt(alpha,alpha<1?3:2)+" rad/s²",rx,y0+4*pad,{color:PL.col("text"),size:11,align:"center",weight:"700"});
    D.text(ctx, "t = " + PL.fmt(tc, 2) + " s", rx, y0 + 5 * pad, { color: c, size: 11, align: "center", weight: "700" });
    D.text(ctx, "θ = " + PL.fmt(ang, 2) + " rad", rx, y0 + 6 * pad, { color: c, size: 11, align: "center", weight: "700" });
    label(ctx, 20, 18, "角加速度 α", PL.fmt(alpha, 2) + " rad/s²", 118, c);
  };

  /* 熱傳導與保溫：烤箱壁的玻璃棉越厚，漏出來的熱越少 */
  // 左右拉玻璃棉外緣 → 保溫層厚度；上下拉烤箱溫度計的紅柱 → 爐內溫度（溫差）
  GRIPS["heat-transfer"] = (st, C) => {
    grip(st, st.sb, "断熱材の外側（左右に引く）", (x, y, g) => unfr(((x - g.x0) / g.s - 8) / 46, C.b));
    grip(st, st.sa, "オーブンの温度（上下に引く）", (x, y, g) => 200 * (1 - (y - g.y0) / g.ys) - 20);
  };
  SC["heat-transfer"] = k => {
    const { ctx, W, H, a: dT, b: ins, t, s, c, v: q, cfg } = k;
    const floorY = H * 0.9;
    AP.labRoom(ctx, W, H, floorY, { bench: "none" });
    AP.woodFloor(ctx, W, H, floorY);
    const wx = W * 0.42, gw = (8 + 46 * fr(ins, cfg.b)) * s, sw = 6 * s, top = H * 0.14;
    const inT = 20 + dT, heat = clamp(dT / 160, 0, 1);
    const og = ctx.createLinearGradient(0, top, 0, floorY);
    og.addColorStop(0, `rgb(${Math.round(90 + 150 * heat)},${Math.round(60 + 50 * heat)},40)`); og.addColorStop(1, `rgb(${Math.round(50 + 90 * heat)},30,20)`);
    ctx.fillStyle = og; ctx.fillRect(0, top, wx, floorY - top);
    noteC(ctx, `rgb(${Math.round(70 + 120 * heat)},45,30)`, 0, top, wx, floorY - top);
    AP.steel(ctx, 0, top - 10 * s, wx + 2 * sw + gw, 10 * s, -10);
    for (let i = 0; i < 2; i++) {
      const hy = top + (floorY - top) * (0.22 + i * 0.5);
      ctx.save(); ctx.strokeStyle = `rgb(${Math.round(120 + 135 * heat)},${Math.round(40 + 60 * heat)},30)`; ctx.lineWidth = 4 * s; ctx.shadowColor = "rgba(255,120,40,0.9)"; ctx.shadowBlur = 14 * heat;
      ctx.beginPath(); for (let x = 16 * s; x < wx - 16 * s; x += 3) { const y = hy + Math.sin(x * 0.2) * 5 * s; x === 16 * s ? ctx.moveTo(x, y) : ctx.lineTo(x, y); } ctx.stroke(); ctx.restore();
    }
    const tray = top + (floorY - top) * 0.55;
    AP.steel(ctx, 30 * s, tray, wx - 60 * s, 5 * s, 10);
    for (let i = 0; i < 4; i++) { ctx.fillStyle = "rgb(214,160,90)"; ctx.beginPath(); ctx.ellipse(56 * s + i * (wx - 100 * s) / 3, tray - 5 * s, 16 * s, 6 * s, 0, 0, PL.TAU); ctx.fill(); ctx.fillStyle = "rgb(90,50,20)"; ctx.fillRect(50 * s + i * (wx - 100 * s) / 3, tray - 8 * s, 3, 3); }
    AP.steel(ctx, wx, top, sw, floorY - top, 10);
    const gl = ctx.createLinearGradient(wx + sw, 0, wx + sw + gw, 0);
    gl.addColorStop(0, "rgb(236,206,100)"); gl.addColorStop(0.5, "rgb(250,224,140)"); gl.addColorStop(1, "rgb(226,192,88)");
    ctx.fillStyle = gl; ctx.fillRect(wx + sw, top, gw, floorY - top);
    ctx.strokeStyle = "rgba(170,130,40,0.5)"; ctx.lineWidth = 1;
    for (let y = top + 6; y < floorY; y += 9 * s) { ctx.beginPath(); ctx.moveTo(wx + sw, y); ctx.quadraticCurveTo(wx + sw + gw / 2, y + 5 * s, wx + sw + gw, y); ctx.stroke(); }
    AP.steel(ctx, wx + sw + gw, top, sw, floorY - top, 16);
    const outX = wx + 2 * sw + gw, lq = Math.log10(Math.max(1, q / 2)) / 3;
    for (let i = 0; i < 5; i++) {
      const y = top + (floorY - top) * (0.15 + i * 0.17), ph = ((t * 0.8 + i * 0.37) % 1);
      const x0=wx-16*s+ph*8*s, x1 = outX + 20 * s + (30 + 90 * lq) * s * (0.5 + ph * 0.5);
      D.arrow(ctx, x0, y, x1, y, { color: `rgba(255,${Math.round(120 - 60 * lq)},60,${(0.35 + 0.6 * lq).toFixed(2)})`, width: 1.5 + 3.5 * lq, head: 10 });
    }
    AP.heatWaves(ctx, outX + 4 * s, floorY - 6, 90 * s, floorY - top, t, 0.2 + 0.8 * lq);
    AP.thermometer(ctx, wx - 36 * s, top + 20 * s, top + 130 * s, 11 * s, clamp(inT / 200, 0, 1));
    // 紅柱頂端位置：與 AP.thermometer 內部公式相同（球泡半徑 0.85w）
    const ys = 110 * s - 11 * s * 0.85 * 1.4;
    G(k, { x0: wx + sw, y0: top + 20 * s, ys, s });
    pin(k, 0, wx + sw + gw, top + (floorY - top) * 0.4); pin(k, 1, wx - 36 * s, top + 20 * s + ys * (1 - clamp(inT / 200, 0, 1)));
    D.text(ctx, "オーブンの中 " + PL.fmt(inT, 0) + " °C", wx - 50 * s, top + 37 * s, { color: "#fff", size: 12, align: "right", weight: "700", maxWidth: wx - 64 * s });
    AP.thermometer(ctx, W - 50 * s, top + 60 * s, top + 170 * s, 11 * s, 0.1);
    D.text(ctx, "室温 20 °C", W - 64 * s, top + 76 * s, { color: PL.col("text"), size: 11.5, align: "right", weight: "700" });
    D.text(ctx,"R = "+PL.fmt(ins,2)+" m²·K/W",W-12,floorY-12,{size:11,align:"right",weight:"700"});
    const lcdW = Math.max(120, 150 * s);
    D.text(ctx, "A = 1.2 m²", W - 70 * s, H * .475, { color: PL.col("text"), size: 11.5, align: "right" });
    AP.lcd(ctx,W-lcdW-10,H*.58,lcdW,Math.max(24,30*s),PL.fmt(q,1)+" W",{align:"center"});
    label(ctx, 20, 18, "熱の流れの速さ", PL.fmt(q, 0) + " W", 104, c);
  };

  /* 熱膨脹：鐵軌之間的伸縮縫，熱天會被吃掉 */
  // 左右拉這段鐵軌的左端 → 原長 L₀（右端固定在伸縮縫）
  GRIPS["thermal-expansion"] = (st, C) => grip(st, st.sa, "線路の左端（左右に引く）", (x, y, g) => {
    // The thermal gap itself depends on L₀. Invert both terms together.
    let lo = C.a[1], hi = C.a[2];
    for (let i = 0; i < 15; i++) {
      const mid = (lo + hi) / 2;
      if (g.leftOf(mid) > x) lo = mid; else hi = mid;
    }
    return (lo + hi) / 2;
  });
  SC["thermal-expansion"] = k => {
    const { ctx, W, H, a: L0, b: dT, t, s, c, v: dL, cfg } = k;
    const gy=H*.675;
    AP.outdoor(ctx, W, H, gy, { t, hills: true, sunX: W * 0.84 });
    const bedY=gy+24*s,railY=bedY-10*s;
    D.rect(ctx,0,bedY,W,37*s,{fill:"#6a625a"});
    for(let x=8*s;x<W;x+=38*s)D.rect(ctx,x,bedY-7*s,23*s,14*s,{fill:"#664427",r:2});
    const gap0 = RAIL.gap, gapMm = Math.max(0, gap0 - dL), gapPx = gapMm*1.4*s, xj = W * 0.52;
    // 縫閉合後鋼軌受壓、不再伸長，但保持筆直。挫曲與否是另一個條件，
    // 要看側向約束和臨界載重，不由「縫用完」自動決定。
    const pressed = dL > gap0 + 1e-9, stress = pressed ? railStress(L0, dL) : 0;
    const maxSeg = Math.min(xj - 26, 380 * s);
    const segment = length => 60 * s + (maxSeg - 60 * s) * fr(length, cfg.a);
    const leftOf = length => xj - Math.max(0, gap0 - RAIL.alpha * length * dT) * .7 * s - segment(length);
    const seg = segment(L0);
    const rail = (x0, x1) => {
      ctx.save(); ctx.lineCap = "butt";
      ctx.strokeStyle = "rgb(120,126,136)"; ctx.lineWidth=13*s; ctx.beginPath();
      ctx.moveTo(x0, railY); ctx.lineTo(x1, railY);
      ctx.stroke(); ctx.strokeStyle = "rgba(255,255,255,0.55)"; ctx.lineWidth = 1.6; ctx.stroke(); ctx.restore();
    };
    rail(Math.max(0, xj - gapPx / 2 - seg), xj - gapPx / 2);
    rail(xj + gapPx / 2, W);
    if (xj - gapPx / 2 - seg > 0) rail(0, xj - gapPx / 2 - seg - 3 * s);
    G(k, { leftOf }); pin(k, 0, leftOf(L0), railY);
    for(const j of [-1,1]) AP.brassDisc(ctx,xj+j*(gapPx/2+9*s),railY,3*s);
    AP.heatWaves(ctx, 0, railY - 8 * s, W, 50 * s, t, clamp(dT / 300, 0, 1));
    if (pressed) {
      // 兩端頂住：向內的箭頭表示軸向壓力，不是彎曲。
      for (const j of [-1, 1]) D.arrow(ctx, xj + j * 46 * s, railY - 26 * s, xj + j * 5 * s, railY - 26 * s, { color: PL.col("danger"), width: 1.8, head: 7 });
    } else {
      D.arrow(ctx, xj - gapPx / 2 - seg, railY - 26 * s, xj - gapPx / 2, railY - 26 * s, { color: PL.col("text"), width: 1.4, head: 6 });
    }
    D.text(ctx, "L₀ = " + PL.fmt(L0, 1) + " m", xj - gapPx / 2 - seg / 2, railY - 42 * s, { color: PL.col("text"), size: 11, align: "center", weight: "700" });
    const y=H*.206,px=W*.034,w=W*.59,scale=w/18;
    AP.infoCard(ctx,px,y-42*s,w,116*s);
    const zero=px+w*.5,dy=gapMm*scale*.5;
    for(const j of [-1,1]){
      const x=zero+j*dy, end=zero+j*(w/2-13*s);
      D.line(ctx,x,y+74*s,xj+j*gapPx/2,railY-3*s,PL.theme.pale(.25),1);
      AP.steel(ctx,Math.min(x,end),y,Math.abs(x-end),24*s,1);
      AP.brassDisc(ctx,end-13*s*j,y+12*s,4*s);
      const oldEnd = zero + j * gap0 * scale / 2;
      D.line(ctx,oldEnd,y-6*s,oldEnd,y+44*s,c,1.8,[3,3]);
      D.line(ctx,oldEnd,y+24*s,x,y+24*s,c,4);
    }
    for(let i=-5;i<=5;i++)D.line(ctx,zero+i*scale,y+27*s,zero+i*scale,y+(i%5?35:41)*s,PL.col("text-dim"));
    const txt=(str,x,yy,color)=>D.text(ctx,str,x,yy,{align:"center",size:11,color,weight:"700"});
    txt("元のすき間 10 mm",zero,y-12*s);
    txt("残りのすき間 "+PL.fmt(gapMm,2)+" mm",zero,y+63*s);
    txt("ΔT = "+dT+" K",W*.812,y);
    txt("ΔL = αL₀ΔT",W*.812,y+20);
    txt("ΔL = "+PL.fmt(dL,2)+" mm",W*.812,y+40,c);
    if(pressed)txt("圧縮 "+PL.fmt(stress,0)+" MPa",W*.812,y+60,PL.col("danger"));
  };

  /* 雷諾實驗：染料線在層流時筆直，流速變快就開始抖動、散成紊流 */
  // 轉出口閥門把手 → 流速（把手繞閥軸轉，開得越大流越快）
  GRIPS["viscosity-reynolds"] = (st, C) => grip(st, st.sa, "出口のバルブのハンドル（回す）", (x, y, g) => unfr((Math.atan2(x - g.px, g.py - y) + 0.9) / 0.8, C.a));
  SC["viscosity-reynolds"] = k => {
    const { ctx, W, H, a: v, b: nu, t, s, c, v: Re, cfg } = k;
    const benchY = H * 0.88;
    AP.labRoom(ctx, W, H, benchY, {});
    const L = isL(), vis = fr(nu, cfg.b);
    const liq = [Math.round(120 + 110 * vis), Math.round(192 - 34 * vis), Math.round(228 - 160 * vis)];
    const tx = 26 * s, tw = 112 * s, tTop = H * 0.22, pipeY = H * 0.56, pr=19*s, px1 = W - 78 * s;
    const lg = ctx.createLinearGradient(0, tTop, 0, benchY);
    lg.addColorStop(0, `rgba(${liq[0]},${liq[1]},${liq[2]},0.42)`); lg.addColorStop(1, `rgba(${Math.round(liq[0] * 0.8)},${Math.round(liq[1] * 0.8)},${Math.round(liq[2] * 0.8)},0.6)`);
    ctx.fillStyle = lg; ctx.fillRect(tx + 2, tTop + 16 * s, tw - 4, benchY - tTop - 18 * s);
    ctx.strokeStyle = L ? "rgba(84,124,152,0.8)" : "rgba(206,232,244,0.85)"; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.moveTo(tx, tTop); ctx.lineTo(tx, benchY); ctx.lineTo(tx + tw, benchY); ctx.lineTo(tx + tw, tTop); ctx.stroke();
    ctx.fillStyle = "rgba(255,255,255,0.5)"; ctx.fillRect(tx + 5, tTop + 20 * s, 2, benchY - tTop - 30 * s);
    // 染料瓶與針頭
    const bx = tx + tw * 0.5, bTop = tTop - 50 * s;
    ctx.fillStyle = "rgba(226,244,252,0.5)"; AP.rrPath(ctx, bx - 14 * s, bTop, 28 * s, 34 * s, 6 * s); ctx.fill();
    ctx.fillStyle = "rgba(210,30,60,0.85)"; ctx.fillRect(bx - 11 * s, bTop + 12 * s, 22 * s, 20 * s);
    ctx.strokeStyle = L ? "rgba(84,124,152,0.8)" : "rgba(206,232,244,0.8)"; ctx.lineWidth = 1.2; AP.rrPath(ctx, bx - 14 * s, bTop, 28 * s, 34 * s, 6 * s); ctx.stroke();
    ctx.strokeStyle = "rgb(150,158,170)"; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(bx, bTop + 34 * s); ctx.lineTo(bx, pipeY - 10 * s); ctx.quadraticCurveTo(bx, pipeY, bx + 14 * s, pipeY); ctx.lineTo(tx + tw + 4 * s, pipeY); ctx.stroke();
    // 喇叭口與玻璃管
    AP.poly(ctx, [{ x: tx + tw - 14 * s, y: pipeY - pr * 2 }, { x: tx + tw, y: pipeY - pr }, { x: tx + tw, y: pipeY + pr }, { x: tx + tw - 14 * s, y: pipeY + pr * 2 }], "rgba(226,244,252,0.4)", L ? "rgba(84,124,152,0.8)" : "rgba(206,232,244,0.8)");
    ctx.fillStyle = `rgba(${liq[0]},${liq[1]},${liq[2]},0.38)`; ctx.fillRect(tx + tw, pipeY - pr, px1 - tx - tw, pr * 2);
    AP.steel(ctx, (tx + tw + px1) / 2 - 4 * s, pipeY + pr, 8 * s, benchY - pipeY - pr, -8);
    const xs = tx + tw + 6 * s, xe = px1 - 6 * s, len = xe - xs;
    const regime=clamp((Re-2300)/1700,0,1);
    ctx.save(); ctx.beginPath(); ctx.rect(xs - 2, pipeY - pr + 2, len + 4, 2 * pr - 4); ctx.clip();
    ctx.fillStyle = "rgba(255,255,255,0.8)";
    for (let i = 0; i < 14; i++) { const x = xs + (((i * 0.37 + t * (0.05 + v * 0.12)) % 1 + 1) % 1) * len, y = pipeY + (((i * 7) % 11) - 5) / 6 * pr * 0.8; ctx.fillRect(x, y, 2, 1.4); }
    ctx.strokeStyle = "rgba(214,30,60,0.92)"; ctx.lineWidth = 2 * s; ctx.beginPath();
    for (let i = 0; i <= 140; i++) {
      const x = xs + len * i / 140, u = i / 140, grow = clamp((u - 0.12) / 0.4, 0, 1) * regime;
      const y = pipeY + pr * 0.85 * grow * (0.6 * Math.sin(u * 40 - t * (2 + v * 3)) + 0.4 * Math.sin(u * 91 + t * 5));
      i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
    }
    ctx.stroke();
    if (regime > 0.4) {
      const n = Math.round(46 * regime);
      for (let i = 0; i < n; i++) {
        const u = 0.42 + (((i * 0.618 + t * 0.2 * (1 + v)) % 0.58) + 0.58) % 0.58, fu = (u - 0.42) / 0.58;
        ctx.fillStyle = `rgba(214,40,70,${(0.1 + 0.25 * regime * fu).toFixed(2)})`;
        ctx.beginPath(); ctx.arc(xs + len * u, pipeY + pr * 0.75 * Math.sin(i * 12.99 + t * 3), (2.5 + 6 * fu) * s, 0, PL.TAU); ctx.fill();
      }
    }
    ctx.restore();
    ctx.strokeStyle = L ? "rgba(84,124,152,0.85)" : "rgba(206,232,244,0.85)"; ctx.lineWidth = 1.6;
    ctx.strokeRect(tx + tw, pipeY - pr, px1 - tx - tw, pr * 2);
    ctx.fillStyle = "rgba(255,255,255,0.55)"; ctx.fillRect(tx + tw + 4, pipeY - pr + 3, px1 - tx - tw - 8, 2);
    AP.steel(ctx, px1, pipeY - pr - 4 * s, 16 * s, pr * 2 + 8 * s, 10);
    const hang = -0.9 + 0.8 * fr(v, cfg.a);
    ctx.save(); ctx.translate(px1 + 8 * s, pipeY - pr - 4 * s); ctx.rotate(hang); ctx.fillStyle = "rgb(214,60,52)"; ctx.fillRect(-3 * s, -36 * s, 6 * s, 36 * s); ctx.restore();
    G(k, { px: px1 + 8 * s, py: pipeY - pr - 4 * s }); pin(k, 0, px1 + 8 * s + Math.sin(hang) * 32 * s, pipeY - pr - 4 * s - Math.cos(hang) * 32 * s);
    const sw = (2 + 7 * fr(v, cfg.a)) * s;
    ctx.fillStyle = `rgba(${liq[0]},${liq[1]},${liq[2]},0.6)`; ctx.fillRect(px1 + 16 * s, pipeY - sw / 2, 10 * s, sw);
    ctx.beginPath(); ctx.moveTo(px1 + 24 * s, pipeY - sw / 2); ctx.quadraticCurveTo(px1 + 40 * s, pipeY, px1 + 40 * s, benchY - 40 * s); ctx.lineTo(px1 + 40 * s + sw, benchY - 40 * s); ctx.quadraticCurveTo(px1 + 40 * s + sw, pipeY + sw, px1 + 24 * s, pipeY + sw / 2); ctx.closePath(); ctx.fill();
    AP.beaker(ctx, px1 + 42 * s, benchY, 50 * s, 42 * s, 0.5, `rgb(${liq[0]},${liq[1]},${liq[2]})`);
    const st = Re < 2300 ? "層流：色素の線がまっすぐ" : Re < 4000 ? "移り変わり：色素の線がふるえはじめる" : "乱流：色素が広がって混ざる";
    D.text(ctx, "Re = " + PL.fmt(Re, 0), (xs + xe) / 2, pipeY-pr-25*s-11, { color: PL.col("text"), size: 14, align: "center", weight: "700" });
    D.text(ctx, st, (xs + xe) / 2, pipeY-pr-12*s, { color: Re < 2300 ? PL.col("ok") : Re < 4000 ? PL.col("warn") : PL.col("danger"), size: 12, align: "center", weight: "700" });
    D.text(ctx,"D = 1 mm     Re = vD/ν",W*.57,44*s,{align:"center",weight:"700",size:12});
    D.text(ctx,"v = "+PL.fmt(v,2)+" m/s",W*.31,H*.765,{size:11,align:"center"});
    D.text(ctx,"ν = "+PL.fmt(nu,1)+" mm²/s",W*.73,H*.765,{size:11,align:"center"});
    label(ctx, W - 150, 18, "相対的なレイノルズ数 Re", PL.fmt(Re, 0), 130, c);
  };

  /* 油壓千斤頂：小活塞推一下，大活塞把汽車頂高一點點 */
  // 左右拉大活塞缸壁 → 面積比（缸寬 ∝ √比）；上下拖小活塞上的手（往下＝更用力）→ F₁
  GRIPS["continuity-hydraulic"] = st => {
    grip(st, st.sa, "大ピストンの筒壁を左右に引く", (x, y, g) => Math.pow(2 * (x - g.xl) / g.ws, 2));
    knobGrip(st, st.sb, "小ピストンの手を下へ押すと力が増す", 4, false, -1);
  };
  SC["continuity-hydraulic"] = k => {
    const { ctx, W, H, a: ratio, b: F1, t, s, c, v: F2, cfg } = k;
    const floorY = H * 0.62;
    AP.labRoom(ctx, W, H, floorY, { bench: "none" });
    AP.concreteFloor(ctx, W, H, floorY);
    const L = isL(), pitY = floorY + 8 * s, oilY = H - 30 * s;
    ctx.fillStyle = L ? "rgba(90,84,76,0.35)" : "rgba(0,0,0,0.35)"; ctx.fillRect(W * 0.1, pitY, W * 0.8, H - pitY - 8 * s);
    D.text(ctx, "床の断面", W * 0.1 + 6 * s, H - 14 * s, { color: PL.theme.pale(0.7), size: 9.5 });
    const xs = W * 0.22, xl = W * 0.62, ws = 26 * s, wl=ws*Math.sqrt(ratio);
    const oil = "rgba(222,168,44,0.9)", cyc = 1.4, tp = k.once(8 * cyc - 0.01), n = Math.min(7, Math.floor(tp / cyc)), ph = (tp - n * cyc) / cyc;
    const push=1-Math.abs(1-2*ph),d1=Math.min(34,12*ratio)*s;
    const lift = Math.min(96 * s, (n + (ph < 0.5 ? push : 1)) * d1 / ratio);
    k.cv.state = { push, lift, unit: s };
    const sTop = floorY - 80 * s, pS = sTop + 14 * s + push * d1;
    ctx.fillStyle = oil;
    ctx.fillRect(xs - ws / 2 + 3, pS, ws - 6, oilY - pS);
    ctx.fillRect(xs, oilY - 14 * s, xl - xs, 14 * s);
    const lTop=floorY-10*s, pL = lTop + 20 * s - lift;
    ctx.fillRect(xl - wl / 2 + 3, pL, wl - 6, oilY - pL);
    [[xs,ws,sTop],[xl,wl,lTop-lift]].forEach(q => {
      const g = ctx.createLinearGradient(q[0] - q[1] / 2, 0, q[0] + q[1] / 2, 0);
      g.addColorStop(0, "rgba(200,208,220,0.55)"); g.addColorStop(0.5, "rgba(255,255,255,0.12)"); g.addColorStop(1, "rgba(180,190,204,0.55)");
      ctx.fillStyle = g; ctx.fillRect(q[0] - q[1] / 2, q[2], q[1], oilY - q[2]);
      ctx.strokeStyle = "rgba(60,68,80,0.8)"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(q[0] - q[1] / 2, q[2]); ctx.lineTo(q[0] - q[1] / 2, oilY); ctx.moveTo(q[0] + q[1] / 2, q[2]); ctx.lineTo(q[0] + q[1] / 2, oilY); ctx.stroke();
    });
    ctx.strokeStyle = "rgba(60,68,80,0.8)"; ctx.lineWidth = 2; ctx.strokeRect(xs, oilY - 14 * s, xl - xs, 14 * s);
    AP.steel(ctx, xs - ws / 2 + 2, pS - 8 * s, ws - 4, 8 * s, 8);
    AP.steel(ctx, xs - 3 * s, pS - 64 * s, 6 * s, 56 * s, 12);
    AP.hand(ctx, xs, pS - 64 * s, 1, 0.8 * s, { ang: Math.PI / 2, sleeve: "#d0643a" });
    G(k, { xl, ws }); pin(k, 0, xl + wl / 2, oilY - 40 * s); pin(k, 1, xs, pS - 70 * s);
    AP.steel(ctx, xl - wl / 2 + 2, pL - 10 * s, wl - 4, 10 * s, 8);
    const platY = floorY - 30 * s - lift, cl = Math.min(200 * s, W * 0.34);
    AP.steel(ctx, xl - wl * 0.18, platY, wl * 0.36, pL - 10 * s - platY, 14);
    AP.steel(ctx, xl - cl * 0.6, platY, cl * 1.2, 8 * s, 6);
    AP.car(ctx, xl, platY, cl, { color: "#2f7fd8" });
    if(ph<.5)D.arrow(ctx,xs+19*s,oilY-7*s,xs+59*s,oilY-7*s,{width:2,color:"#55371a"});
    const valve=(xl+xs)*.5;
    D.line(ctx,valve-7*s,oilY-14*s,valve,oilY-7*s,"#714520",2);
    D.line(ctx,valve-7*s,oilY,valve,oilY-7*s,"#714520",2);
    AP.brassDisc(ctx,valve+(ph<.5?12:4)*s,oilY-7*s,5*s);
    const fa = (14 + 40 * fr(F1, cfg.b)) * s;
    D.arrow(ctx, xs + 22 * s, pS - 70 * s, xs + 22 * s, pS - 70 * s + fa, { color: "#e0473c", width: 3, label: "F₁" });
    const fb=Math.min(85*s,fa*ratio);
    const arrowX = xl + Math.max(cl * .6, wl * .5) + 14 * s;
    D.arrow(ctx, arrowX, pL + 20 * s, arrowX, pL + 20 * s - fb, { color: "#1f9d55", width: 3.4, label: "F₂" });
    D.text(ctx, "A₂ / A₁ = " + PL.fmt(ratio, 1), (xs + xl) / 2, oilY - 14 * s - 8, { color: PL.theme.pale(0.85), size: 11, align: "center", weight: "700" });
    const top=(str,x,y)=>D.text(ctx,str,W*x,y,{size:11,weight:"700",align:"center"});
    top("F₁ "+F1+" N",.20,22);
    top("F₂ "+PL.fmt(F2,0)+" N",.72,22);
    top("F₁/A₁ = F₂/A₂",.72,43);
    top("d₂ / d₁ = 1 / "+ratio,.396,H*.71);
    label(ctx, 20, 18, "持ち上げる力 F₂", PL.fmt(F2, 0) + " N", 110, c);
  };

  const CAP = {
    "terminal-velocity": "速いほど空気抵抗は大きい。抵抗が重力と等しくなると、物体は等速で落ちるようになる：vₜ = √(mg/b)",
    "rolling-motion": "同じ斜面で、すべる物体がいちばん速く、中身の詰まった球が 2 番、輪がいちばん遅い。慣性モーメントが大きいほど、回転に使われるエネルギーが多い",
    "multistage-rocket": "1 段目の燃料を使い切ったら空の機体を捨てるので、2 段目は軽い質量を押すだけでよい。速度の増加の合計は 2 段分のたし算",
    "rotation-dynamics": "同じ力のモーメントなら、おもりを外にするほど慣性モーメントが大きく、はずみ車は速く回りにくい：α = τ / I",
    "heat-transfer": "温度差が大きいほど熱の流れは大きく、断熱材が厚いほど熱の流れは小さい",
    "thermal-expansion": "レールは熱で ΔL = αL₀ΔT だけのびるので、あらかじめ伸縮継手を設ける。継手が閉じるとレールは圧縮されて、それ以上はのびない。座屈するかどうかは別の条件で決まる",
    "viscosity-reynolds": "レイノルズ数 Re = vD/ν が小さいと層流（色素の線がまっすぐ）、大きいと乱流（色素が広がる）",
    "continuity-hydraulic": "パスカルの原理：閉じこめた液体の中では圧力はどこも等しく、大きいピストンは面積が大きいので持ち上げる力も大きい"
  };

  for (const [id, cfg] of Object.entries(LABS)) {
    PL.register(id, { build(root) {
      return PL.bench.instrument(root, id, cfg, {
        draw: SC[id], caption: CAP[id],
        minH: ({ "terminal-velocity": 316, "rolling-motion": 283, "multistage-rocket": 300, "rotation-dynamics": 287,
          "heat-transfer": 283, "thermal-expansion": 283, "continuity-hydraulic": 295 })[id],
        replayScene: id === "multistage-rocket",
        sceneTime: id === "multistage-rocket" ? () => 6.5 : undefined,
        attach(st, B) { if (GRIPS[id]) GRIPS[id](st, B.cfg); }
      });
    } });
  }
})();
