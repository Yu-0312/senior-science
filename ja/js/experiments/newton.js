/* 模組二 · 牛頓運動定律與力 */
(function () {
  "use strict";
  const PL = window.PhysicsLab, D = PL.draw;
  const MC = () => PL.col("m-color", "#ff8a65");
  /* 質量塊：烤漆金屬塊（保留用顏色區分兩個物體的教學約定） */
  const block = (ctx, x, y, w, h, m, label, ang) => {
    const AP = PL.apparatus;
    if (AP && AP.massBlock) { AP.massBlock(ctx, x, y, w, h, { color: m, label, ang }); return; }
    D.rect(ctx, x - w / 2, y - h, w, h, { fill: m, stroke: "rgba(255,255,255,0.35)", width: 1.5, r: 5 });
    if (label) D.text(ctx, label, x, y - h / 2 + 4, { color: "#04121a", size: 12, align: "center", weight: "700" });
  };

  /* 慣性與牛頓第一定律 */
  PL.register("inertia", { build(root) {
    const L = PL.ui.layout(root, { controls: "bottom", chrome: "quiet" });
    const cv = PL.canvas.create(L.canvasWrap, 0.52, undefined, { minH: 231 });
    const guided = PL.ask?.guided?.(root);
    let x = 0, v = 0, launch = 0, rp = null;
    const sV = PL.ui.slider(L.controls, { label: "押し出す初速度", min: 2, max: 14, step: 0.5, value: 8, unit: "m/s", digits: 1 });
    const sMu = PL.ui.slider(L.controls, { label: "摩擦係数 μ", min: 0, max: 0.4, step: 0.01, value: 0.1, unit: "", digits: 2 });
    const row = PL.ui.buttonRow(L.controls);
    PL.ui.button(row, "押す", () => { x = 0; launch = v = sV.get(); if (rp) rp.clear(); anim.start(); }, { primary: true, trigger: true });
    PL.ui.button(row, "リセット", () => { x = 0; launch = v = 0; if (rp) rp.clear(); draw(); });
    PL.ui.note(L.controls, "μ = 0 なら物体はずっと等速で進みます。これが慣性です。");
    const rV = PL.ui.readout(L.readouts, { label: "速さ v", unit: "m/s" });
    const rX = PL.ui.readout(L.readouts, { label: "すべる距離", unit: "m" });
    // 推之前可以直接拖初速箭頭的尖端（4 px 代表 1 m/s）；滑行中箭頭是實際速度，就把把手收起來
    let arrowX0 = 0;
    const grip = PL.ui.handle(cv, { slider: sV, label: "矢印を引いて初速度 v₀ を調整", toValue: px => (px - arrowX0) / 4 });
    function draw() {
      const { ctx, W, H } = cv; cv.clear(); D.bg(cv);
      const gy = H - 40, sc = (W - 120) / 30;
      const AP = PL.apparatus, mu0 = sMu.get();
      /* 場景：室內長走道。μ 越小地面越像冰面——μ = 0 時就是一片光滑的冰 */
      AP.labRoom(ctx, W, H, gy, { bench: mu0 < 0.02 ? "steel" : "wood", window: { x: W * 0.62, w: Math.min(170, W * 0.2), h: (gy) * 0.42 } });
      if (mu0 < 0.05) {
        ctx.fillStyle = "rgba(200,235,255," + (0.55 - mu0 * 8) + ")"; ctx.fillRect(0, gy, W, H - gy);
        D.text(ctx, "氷の面", W - 60, gy + 30, { color: PL.col("text-dim"), size: 10, weight: "700" });
      }
      for (let gx = 0; gx <= 30; gx += 5) { const px = 60 + gx * sc; if (px < W - 20) { D.line(ctx, px, gy, px, gy + 6, PL.col("text"), 1.2); D.text(ctx, gx + " m", px, gy + 19, { color: PL.col("text"), size: 9, align: "center" }); } }
      const px = 60 + Math.min(x, 30) * sc;
      AP.crate(ctx, px, gy, 62, 50, {});
      if (rp) rp.mark(px, gy - 25);
      if (v < 0.01 && x === 0) AP.hand(ctx, px - 32, gy - 25, 1, 1.15);

      const atStart = x === 0 && v === 0, u = atStart ? sV.get() : v;
      const mu = sMu.get(), a = mu * 9.8;
      cv.state = { x, v, launch };
      // Predict *from this position*. A stopped crate no longer receives
      // either its launch arrow or a fictional kinetic friction force.
      const stop = a ? x + u * u / (2 * a) : Infinity;
      const mx = 60 + Math.min(30, stop) * sc;
      if (u > 0) {
        const blue = PL.col("accent-2"), amber = PL.col("warn"), y = gy - 101;
        const future = !a ? "μ = 0 · " + (atStart ? "v₀" : "v") + " = " + PL.fmt(u, 1) + " m/s"
          : (stop > 30 ? "画面外で停止する予想位置" : "予想停止位置") + " " + PL.fmt(stop, 1) + " m";
        D.text(ctx, future, 22, 26, { color: amber, size: 12, weight: "700" });
        if (guided && !mu && x < 8) {
          const end = 60 + 8 * sc;
          D.line(ctx, end, y - 10, end, gy, amber, 1.5, [5, 4]);
          D.text(ctx, "8 m", end + 7, y, { color: amber, size: 12 });
        } else {
          D.text(ctx, "t = 0, 1, 2 … s", 22, 47, { color: PL.col("text-dim"), size: 11 });
          D.line(ctx, px, y, mx, y, PL.col("text-dim"), 1.2, [3, 4]);
          // Predicted positions a second apart, recomputed after each change of μ.
          for (let j = 0; j <= 30 && u > a * j; j++) {
            const t = x + u * j - a * j * j / 2;
            if (t > 30) break;
            const X = 60 + t * sc;
            D.line(ctx, X, y + 3, X, y + 9, blue, 1.3);
            D.disc(ctx, X, y, j ? 3.2 : 5, { fill: blue });
          }
          D.line(ctx, mx, y - 14, mx, gy, amber, 1.5, [5, 4]);
          if (stop > 30) D.arrow(ctx, mx, y, mx + 26, y, { color: amber });
          else D.ring(ctx, mx, y, 7, amber, 2);
        }
        const from = Math.min(px + 27, W - u * 4 - 15);
        D.arrow(ctx, from, gy - 64, from + u * 4, gy - 64, { color: blue, width: 2.5 });
        D.text(ctx, (atStart ? "v₀ = " : "v = ") + PL.fmt(u, 1) + " m/s", Math.min(W - 12, from + u * 4), gy - 74,
          { color: blue, size: 11, align: "right", weight: "700" });
        arrowX0 = from;
        if (mu > 0) {
          D.arrow(ctx, px - 8, gy - 5, px - 8 - mu * 108, gy - 5, { color: PL.col("danger"), width: 2.5 });
          D.text(ctx, "μ = " + PL.fmt(mu, 2), px, gy - 54, { color: PL.col("danger"), size: 11, align: "center" });
        }
      } else {
        D.text(ctx, "v = 0 m/s   ·   x = " + PL.fmt(x, 2) + " m", px, gy - 78, { color: PL.col("text"), align: "center", weight: "700" });
      }
      if (atStart) grip.place(arrowX0 + u * 4, gy - 64); else grip.hide();
      PL.ui.caption(cv, guided && !mu ? "木箱が 8 m を通過するときの速さと、手を離した直後の速さを比べましょう。" : mu <= 0
        ? "摩擦係数を 0 にします。物体は力がなくても等速のままで、もともとの運動の状態を続けます。"
        : "摩擦力の矢印と点線の印は、2 本のスライダーに合わせて変わります。まずどこで止まるか予想してから、「押す」で確かめます。");
      rV.set(v, 2); rX.set(x, 1);
    }
    const anim = PL.loop(dt => {
      if (dt && v > 0) {
        const a = sMu.get() * 9.8, h = a ? Math.min(dt, v / a) : dt;
        const dx = v * h - a * h * h / 2;
        if (x + dx >= 30) v = Math.sqrt(Math.max(0, v * v - 2 * a * (30 - x)));
        else v = a && h < dt ? 0 : Math.max(0, v - a * h);
        x += dx;
      }
      // 停下來或滑出 30 m 地板就結束（μ = 0 時不再繞回原點無限重跑）
      if (dt && (x >= 30 || (v <= 0 && x > 0))) { x = Math.min(x, 30); v = x >= 30 ? v : 0; rp.end(); }
      draw();
    });
    rp = PL.motion.replay(cv, { loop: anim, label: "木箱（始点にもどすと、もう一度押せる）",
      snapshot: () => ({ x, v, launch }), restore: q => { x = q.x; v = q.v; launch = q.launch; },
      reset: () => { x = 0; launch = v = sV.get(); }, redraw: draw });
    cv.onResize(draw); draw();
    return { stop() { anim.stop(); cv.destroy(); }, rerender: draw };
  }});

  /* 牛頓第二定律 F = ma —— 手拉彈簧秤＋打點計時器
   *
   * 舊版只有一台小車和一支箭頭。現在照課本的實驗：手透過彈簧秤以固定的力拉小車
   * （秤的指針就是 F），小車尾巴拖著一條紙帶穿過打點計時器，每隔固定時間打一個點——
   * 點距越來越大，「等加速度」就留在紙帶上看得見。
   */
  PL.register("newton2", { build(root) {
    const L = PL.ui.layout(root, { controls: "bottom", chrome: "quiet" });
    const cv = PL.canvas.create(L.canvasWrap, 0.52, undefined, { minH: 312 });
    let x = 0, v = 0, t = 0, dots = [], nextDot = 0, rp = null;
    const DT_DOT = 0.1;                                // 每 0.1 s 打一點
    const reset = () => { x = 0; v = 0; t = 0; dots = []; nextDot = 0; if (rp) rp.clear(); };
    const sF = PL.ui.slider(L.controls, { label: "加える力 F", min: 0, max: 24, step: 1, value: 10, unit: "N", digits: 0, onInput: () => draw(), onReset: reset });
    const sM = PL.ui.slider(L.controls, { label: "質量 m", min: 0.5, max: 10, step: 0.5, value: 2, unit: "kg", digits: 1, onInput: () => draw(), onReset: reset });
    const row = PL.ui.buttonRow(L.controls);
    PL.ui.button(row, "加える力", () => { reset(); anim.start(); }, { primary: true });
    PL.ui.button(row, "リセット", reset);
    const rA = PL.ui.readout(L.readouts, { label: "加速度 a", unit: "m/s²" });
    const rV = PL.ui.readout(L.readouts, { label: "速さ v", unit: "m/s" });
    const rX = PL.ui.readout(L.readouts, { label: "変位 x", unit: "m" });
    // 手拉彈簧秤：拖拉力箭頭的尖端改 F（4 px/N），小車跑動中也即時生效
    let fX0 = 0;
    const grip = PL.ui.handle(cv, { slider: sF, label: "手の引く力 F（矢印をドラッグ）", toValue: x => (x - fX0) / 4 });
    function draw() {
      const { ctx, W, H } = cv; cv.clear(); D.bg(cv);
      const AP = PL.apparatus;
      const gy = H - 40, F = sF.get(), a = F / sM.get();
      AP.benchTop(ctx, W, H, gy + 6);
      AP.steel(ctx, 18, gy, W - 36, 7, -6);
      const x0 = Math.min(158, W * .37), sc = Math.max(24, W - x0 - 197) / 24;               // 0–24 m 的行程
      const w = 56 + sM.get() * 6, ch = 30 + sM.get() * 1.5, px = x0 + Math.min(x, 24) * sc;
      // 打點計時器與紙帶：點是在計時器底下打的，之後跟著紙帶一起被拉走
      const tx = Math.min(70, x0 - 82), tapeY = gy - 16;
      cv.state = { x, dots };
      // A magnified six-interval strip, clearly separated from observations.
      // A dot belongs at x(tick), even when the browser skipped that frame.
      const samples = t ? dots.slice(-7) : Array.from({ length: 7 }, (_, j) => 0.5 * a * (j * DT_DOT) ** 2);
      const d0 = samples[0], span = samples[samples.length - 1] - d0;
      const yTape = Math.max(82, Math.min(gy - 130, H * 0.34)), left = 42, right = W - 42;
      // 兩個起步預測都量到 0.6 s；至少留出 a = 6 m/s² 所需的紙帶長度。
      const tapeScale = (right - left) / Math.max(.5 * 6 * (6 * DT_DOT) ** 2, span);
      const end = left + span * tapeScale;
      AP.paperTape(ctx, 23, W - 23, yTape, 31);
      const ink = PL.col("text-dim"), shown = t ? "実測" : "予測";
      D.text(ctx, shown + "　Δt = 0.1 s", W - 23, 30, { color: PL.col("text"), align: "right", weight: "700", size: 11.5 });
      samples.forEach((val, i) => {
        const px = left + (val - d0) * tapeScale;
        D.disc(ctx, px, yTape, 3, { fill: "#283043" });
        if (!i) return;
        const prev = left + (samples[i - 1] - d0) * tapeScale;
        if (px - prev > 72) D.text(ctx, PL.fmt(val - samples[i - 1], 3) + " m", (px + prev) / 2, yTape + 4, { color: "#283043", size: 10, align: "center" });
      });
      if (span > 0 && gy - yTape > 145) {
        D.line(ctx, left, yTape + 22, end, yTape + 22, ink, 1);
        for (const x of [left, end]) D.line(ctx, x, yTape + 17, x, yTape + 27, ink, 1.5);
        D.text(ctx, "Δx = " + PL.fmt(span, 3) + " m", PL.clamp((left + end) / 2, 78, W - 78), yTape + 40, { color: ink, size: 11, weight: "700", align: "center" });
      }
      AP.paperTape(ctx, tx - 58, px - w / 2, tapeY, 12);
      dots.forEach(xk => { const dx = tx + (x - xk) * sc; if (dx < px - w / 2 - 2 && dx > tx - 56) D.disc(ctx, dx, tapeY, 1.8, { fill: "#26262c" }); });
      AP.tickerTimer(ctx, tx, tapeY, 10, v > 0.01);
      AP.cart(ctx, px, gy, w, ch, {});
      if (rp) rp.mark(px, gy - ch * 0.5);
      // 車上疊的砝碼越多，車越重：質量是看得見的
      const nW = Math.max(1, Math.min(8, Math.round(sM.get())));
      const bodyTop = gy - Math.max(4, Math.min(9, ch * 0.26)) * 1.1 - ch;
      for (let i = 0; i < nW; i++) {
        const col = i % 4, rowI = Math.floor(i / 4);
        AP.weight(ctx, px - 21 + col * 14, bodyTop - 16 - rowI * 17, 12, 16, null);
      }
      D.text(ctx, sM.get() + " kg", px, bodyTop - 20 - Math.ceil(nW / 4) * 17, { color: PL.col("text"), size: 11, align: "center", weight: "700" });
      // 手透過彈簧秤拉車：指針位置就是施力 F
      const hy = gy - ch / 2 - 8, hx = px + w / 2 + 6;
      AP.springScale(ctx, hx, hy, 70, F / 24);
      AP.hand(ctx, hx + 86, hy, -1, 0.85, { pull: true });
      if (F > 0) D.arrow(ctx, hx + 4, hy - 24, hx + 4 + F * 4, hy - 24, { color: PL.col("accent-2"), width: 2.5 });
      D.text(ctx, "F = " + F + " N", hx + 4, hy - 35, { color: PL.col("accent-2"), weight: "700", size: 11 });
      fX0 = hx + 4; grip.place(hx + 4 + F * 4, hy - 24);
      D.text(ctx, "a = F / m = " + PL.fmt(a, 2) + " m/s²", 24, 28, { color: MC(), size: 13 });
      D.text(ctx, "力を一定にして、隣り合う区間の長さの差を比べよう。", 24, 48, { color: PL.col("text-dim"), size: 10.5 });
      rA.set(a, 2); rV.set(v, 2); rX.set(x, 1);
    }
    const anim = PL.loop(dt => {
      if (dt) {
        const a = sF.get() / sM.get(), left = 24 - x;
        const finalSpeed = Math.sqrt(v * v + 2 * a * Math.max(0, left));
        const run = Math.min(dt, v + finalSpeed ? 2 * left / (v + finalSpeed) : dt);
        while (t + run >= nextDot - 1e-9) {
          const q = nextDot - t;
          dots.push(x + v * q + a * q * q / 2);
          nextDot += DT_DOT;
        }
        x += v * run + 0.5 * a * run * run;
        v += a * run;
        t += run;
        if (run < dt) x = 24;
        if (x >= 24) { x = 24; rp.end(); }           // 跑到軌道盡頭就停（不自己重跑）
      }
      draw();
    });
    rp = PL.motion.replay(cv, { loop: anim, label: "台車（始点までもどすとやり直し）",
      snapshot: () => ({ x, v, t, nextDot, d: dots, n: dots.length }),
      restore: q => { x = q.x; v = q.v; t = q.t; nextDot = q.nextDot; dots = q.d.slice(0, q.n); },
      reset: () => { x = 0; v = 0; t = 0; dots = []; nextDot = 0; }, redraw: draw });
    cv.onResize(draw); draw();
    return { stop() { anim.stop(); cv.destroy(); }, rerender: draw, teacherFrame() { reset(); draw(); } };
  }});

  /* 斜面受力 */
  PL.register("incline", { build(root) {
    const L = PL.ui.layout(root, { chrome: "quiet" });
    const cv = PL.canvas.create(L.canvasWrap, 0.62, undefined, { minH: 310 });
    let s = 0, v = 0, rp = null;
    const reset = () => { s = 0; v = 0; if (rp) rp.clear(); };
    PL.ui.section(L.controls, "斜面のパラメータ");
    const sTh = PL.ui.slider(L.controls, { label: "傾きの角 θ", min: 5, max: 60, step: 1, value: 30, unit: "°", digits: 0, onInput: () => draw(), onReset: reset });
    const sMu = PL.ui.slider(L.controls, { label: "摩擦係数 μ", min: 0, max: 1, step: 0.02, value: 0.2, unit: "", digits: 2, onInput: () => draw(), onReset: reset });
    const row = PL.ui.buttonRow(L.controls);
    PL.ui.button(row, "はなす", () => { reset(); anim.start(); }, { primary: true, trigger: true });
    PL.ui.button(row, "リセット", reset);
    const rA = PL.ui.readout(L.readouts, { label: "加速度 a", unit: "m/s²" });
    const rN = PL.ui.readout(L.readouts, { label: "垂直抗力 N", unit: "×mg" });
    const rState = PL.ui.readout(L.readouts, { label: "状態" });
    const cc = PL.ui.chart(PL.ui.charts(root), { title: "加速度 a と傾きの角 θ", cap: "a = g(sinθ − μcosθ)。θ ≤ 摩擦角 θ_c = tan⁻¹μ のとき物体は静止します（a = 0）。" });
    // 木塊、滑動行程及拖曳共用同一個底角。比較尺獨立放在實驗台前緣，
    // 避開從 5° 到 60° 時法向量和木塊會掃過的範圍。
    const baseY = () => cv.H - 92;
    const length = th => Math.min((cv.W - 98) / Math.cos(th), (baseY() - 52) / Math.sin(th));
    const grip = PL.ui.handle(cv, { slider: sTh, label: "斜面の上端を回し傾き θ を調整", toValue: (x, y) => Math.atan2(baseY() - y, x - 50) * 180 / Math.PI });
    function draw() {
      const { ctx, W, H } = cv; cv.clear(); D.bg(cv);
      const th = sTh.get() * Math.PI / 180, mu = sMu.get(), m = MC();
      const A = { x: 50, y: baseY() }, Lpx = length(th);
      const apex = { x: A.x + Lpx * Math.cos(th), y: A.y - Lpx * Math.sin(th) };
      /* 斜面畫成實物斜面板（有厚度、有支撐面），不是一個三角形線框 */
      const AP = PL.apparatus;
      AP.benchTop(ctx, W, H, A.y + 4);
      AP.ramp(ctx, A.x, A.y, Lpx, th);
      D.disc(ctx, apex.x, apex.y, 5, { fill: PL.col("accent-2"), stroke: PL.col("text"), width: 1 });
      grip.place(apex.x, apex.y);
      const u = { x: -Math.cos(th), y: Math.sin(th) }; // 下坡方向
      const n = { x: -Math.sin(th), y: -Math.cos(th) }; // 外法線
      // 斜面上貼的刻度尺（每一格代表斜面長的十分之一）
      ctx.save(); ctx.strokeStyle = PL.theme.isLight() ? "rgba(60,50,30,0.55)" : "rgba(230,220,200,0.5)"; ctx.lineWidth = 1; ctx.beginPath();
      for (let k = 1; k < 20; k++) {
        const d = Lpx * k / 20, px = A.x + Math.cos(th) * d, py = A.y - Math.sin(th) * d, l = k % 2 ? 4 : 8;
        ctx.moveTo(px + n.x * 2, py + n.y * 2); ctx.lineTo(px + n.x * (2 + l), py + n.y * (2 + l));
      }
      ctx.stroke(); ctx.restore();
      // 底角的量角器弧
      ctx.save(); ctx.strokeStyle = PL.col("text-dim"); ctx.lineWidth = 1.4; ctx.beginPath(); ctx.arc(A.x, A.y, 52, -th, 0); ctx.stroke();
      ctx.lineWidth = 1; ctx.beginPath();
      for (let dg = 0; dg <= sTh.get(); dg += 5) { const r0 = dg % 10 === 0 ? 45 : 48, aa = -dg * Math.PI / 180; ctx.moveTo(A.x + Math.cos(aa) * r0, A.y + Math.sin(aa) * r0); ctx.lineTo(A.x + Math.cos(aa) * 52, A.y + Math.sin(aa) * 52); }
      ctx.stroke(); ctx.restore();
      const s0 = Lpx * 0.24, bs = Math.min(s, Lpx - s0 - 40);      // 木塊從斜面上段放手，力的箭頭才有空間
      cv.state = { bs, Lpx };
      const bx = apex.x + u.x * (bs + s0), by = apex.y + u.y * (bs + s0);
      AP.woodBlock(ctx, bx, by, 54, 34, -th);
      const cx = bx + n.x * 17, cy = by + n.y * 17;
      if (rp) rp.mark(cx, cy);
      const tan = Math.tan(th), moving = tan > mu + 1e-6;
      const a = moving ? 9.8 * (Math.sin(th) - mu * Math.cos(th)) : 0;
      const f = moving ? mu * Math.cos(th) : Math.sin(th);
      const FS = Math.min(78, cy - 18, H - 70 - cy, (cx - 14) / Math.max(.1, Math.sin(th)));
      const down = Math.sin(th), limit = mu * Math.cos(th);
      const X = cx + u.x * FS * Math.sin(th), Y = cy + u.y * FS * Math.sin(th);
      // The dashed parallelogram closes onto the weight vector. N and f
      // exactly cancel its components when the block stays on the ramp.
      D.line(ctx, X, Y, cx, cy + FS, PL.col("text-dim"), 1.3, [3, 4]);
      D.arrow(ctx, cx, cy, cx, cy + FS, { color: PL.col("warn"), width: 2.6, label: "mg" });
      D.arrow(ctx, cx, cy, cx + n.x * FS * Math.cos(th), cy + n.y * FS * Math.cos(th), { color: PL.col("accent-2"), width: 2.6, label: "N" });
      const slopeInk = PL.theme.isLight() ? "#0c7863" : "#7ee0c0";
      D.arrow(ctx, cx, cy, X, Y, { color: slopeInk, width: 2, dash: [3, 3] });
      if (f) {
        D.arrow(ctx, cx, cy, cx - u.x * FS * f, cy - u.y * FS * f, { color: PL.col("danger"), width: 2.8, head: 7 });
        // Even a short static force has its label outside the wood.
        const offset = Math.max(32, FS * f + 3);
        D.text(ctx, "f", cx - u.x * offset - n.x * 11, cy - u.y * offset - n.y * 11 + 4,
          { color: PL.col("danger"), weight: "700", size: 13, align: "center" });
      }
      // With a steep slope the vectors on the block are short and the
      // right side is clear. Place them head-to-tail there at one scale.
      // The gap closes exactly for static friction, including at tan θ = μ.
      const free = W - apex.x - 46;
      if (free >= 155 && A.y >= 176) {
        const w = Math.min(free, 265), h = Math.min(224, A.y - 10);
        const l = apex.x + 32 + (free - w) / 2, top = (A.y - h) / 2;
        const k = Math.min(w * .55, h - 87), ox = l + w * .63, oy = top + 23;
        const px = ox + n.x * k * Math.cos(th), py = oy + k + n.y * k * Math.cos(th);
        const ex = px - u.x * k * f, ey = py - u.y * k * f;
        AP.infoCard(ctx, l, top, w, h);
        D.arrow(ctx, ox, oy, ox, oy + k, { color: PL.col("warn"), label: "mg", width: 2.6, ly: -k / 2 + 4 });
        D.arrow(ctx, ox, oy + k, px, py, { color: PL.col("accent-2"), label: "N", width: 2.6, lx: -18, ly: 7 });
        if (f) D.arrow(ctx, px, py, ex, ey, { color: PL.col("danger"), width: 2.4 });
        if (moving) D.arrow(ctx, ox, oy, ex, ey, { color: slopeInk, width: 2.5, dash: [4, 3] });
        D.ring(ctx, ox, oy, 3, PL.col("text"), 1.4);
        D.line(ctx, l + 12, top + h - 53, l + w - 12, top + h - 53, PL.col("border"), 1.2);
        D.text(ctx, "f = " + PL.fmt(f, 3) + " × mg", l + w / 2, top + h - 33, { color: PL.col("danger"), size: 12, weight: "700", align: "center" });
        D.text(ctx, "ΣF = " + PL.fmt(down - f, 3) + " × mg", l + w / 2, top + h - 13, { color: slopeInk, size: 12, weight: "700", align: "center" });
      }
      // A shared 0 … mg scale. The lower track is the available limit,
      // not the actual static friction; the arrow above shows the latter.
      const width = Math.min(530, W - 20), x0 = (W - width) / 2, left = x0 + 145, right = x0 + width - 99;
      AP.infoCard(ctx, x0, H - 64, width, 56);
      D.text(ctx, "θ = " + sTh.get() + "°", x0 + 36, H - 31, { color: PL.col("text"), size: 13, weight: "700", align: "center" });
      D.line(ctx, x0 + 71, H - 55, x0 + 71, H - 17, PL.col("border"), 1.5);
      const bars = [[down, "mg sinθ", slopeInk], [limit, "μN", PL.col("danger")]];
      bars.forEach(([v, label, color], i) => {
        const y = H - 47 + i * 22;
        D.text(ctx, label, left - 7, y + 4, { color, align: "right", size: 11, weight: "700" });
        D.line(ctx, left, y, right, y, PL.theme.pale(0.22), 6);
        if (v) D.line(ctx, left, y, left + (right - left) * v, y, color, 6);
        D.text(ctx, PL.fmt(v, 2) + " × mg", right + 7, y + 4, { color, size: 11, weight: "700" });
      });
      rA.set(a, 2); rN.set(Math.cos(th), 2); rState.set(moving ? "すべり下りる" : "静止");
      // a–θ 圖
      cc.clear();
      const gg = PL.graph(cc, { x: 36, y: 14, w: cc.W - 48, h: cc.H - 34 }, { x0: 0, x1: 60, y0: 0, y1: 10 });
      gg.frame({ xlabel: "θ (°)", ylabel: "a (m/s²)" }); gg.grid(6, 5);
      gg.fn(deg => { const r = deg * Math.PI / 180; return Math.tan(r) > mu ? 9.8 * (Math.sin(r) - mu * Math.cos(r)) : 0; }, { color: MC(), width: 2.2, samples: 90 });
      const thc = Math.atan(mu) * 180 / Math.PI; gg.vline(thc, { color: "rgba(255,255,255,0.25)", dash: [3, 3] }); gg.label(thc + 1, 9.2, "θ_c", { color: PL.col("text-faint"), size: 10 });
      gg.dot(sTh.get(), a, { color: PL.col("accent-2"), glow: PL.col("accent-2") });
    }
    const anim = PL.loop(dt => {
      if (dt) { const th = sTh.get() * Math.PI / 180, mu = sMu.get(); const a = Math.tan(th) > mu ? 9.8 * (Math.sin(th) - mu * Math.cos(th)) : 0; v += a * dt * 8; s += v * dt; const Lpx = length(th); if (s > Lpx * 0.76 - 44) { s = Lpx * 0.76 - 44; v = 0; rp.end(); } else if (a === 0) rp.end(); }
      draw();
    });
    rp = PL.motion.replay(cv, { loop: anim, label: "木片（斜面の上にもどすとやり直し）",
      snapshot: () => ({ s, v }), restore: q => { s = q.s; v = q.v; },
      reset: () => { s = 0; v = 0; }, redraw: draw });
    cv.onResize(draw); cc.onResize(draw); draw();
    return { stop() { anim.stop(); cv.destroy(); cc.destroy(); }, rerender: draw };
  }});

  /* 靜摩擦與動摩擦
   *
   * 舊版木塊位置是 (x % 20) 換算的，滑動時每 20 m 就瞬移回原點；預設 F 又小於最大靜摩擦，
   * 按播放後畫面完全不動。這一版預設 F 略大於最大靜摩擦，讓木塊真的沿桌面滑出去：F 超過 μₛN 才起動，
   * 起動後摩擦掉到 μₖN，木塊照 a = (F − μₖN)/m 越滑越快，滑到桌面盡頭才放回起點重拉。
   * F 不夠時木塊不動，但拖曳拉力時靜摩擦箭頭會跟著一起變長——靜摩擦是「被動」的，F 多大它就多大。
   */
  PL.register("friction", { build(root) {
    const L = PL.ui.layout(root, { chrome: "quiet" });
    const cv = PL.canvas.create(L.canvasWrap, 0.62, undefined, { minH: 298 });
    let x = 0, v = 0, geo = { x0: 142 }, rp = null;
    const sF = PL.ui.slider(L.controls, { label: "加える力 F", min: 0, max: 30, step: 0.5, value: 12, unit: "N", digits: 1, onInput: () => draw() });
    const sMs = PL.ui.slider(L.controls, { label: "静止摩擦係数 μₛ", min: 0.1, max: 0.9, step: 0.02, value: 0.5, unit: "", digits: 2, onInput: () => draw() });
    const sMk = PL.ui.slider(L.controls, { label: "動摩擦係数 μₖ", min: 0.05, max: 0.8, step: 0.02, value: 0.3, unit: "", digits: 2, onInput: () => draw() });
    const mass = 2, N = mass * 9.8;
    const muK = () => Math.min(sMk.get(), sMs.get());      // 滑動後的摩擦不會比最大靜摩擦還大，μₖ 調過頭就以 μₛ 計算
    const PX_PER_M = 40;
    PL.ui.note(L.controls, "引く力を少しずつ大きくします。F が最大摩擦力を超えないうちは木片は動かず、静止摩擦力 f = F です。超えると急にすべり出し、摩擦力は μₖN に下がります。μₖ は μₛ より大きくならないので、超えたときは μₛ で計算します。引く力の矢印の先をドラッグできます。");
    const rF = PL.ui.readout(L.readouts, { label: "摩擦力 f", unit: "N" });
    const rState = PL.ui.readout(L.readouts, { label: "状態" });
    const rA = PL.ui.readout(L.readouts, { label: "加速度 a", unit: "m/s²" });
    // 把手抓住拉力箭頭的尖端：往右拉越長，施力越大（箭頭 5 px/N）
    const grip = PL.ui.handle(cv, { slider: sF, label: "引く力 F（矢印をドラッグ）", toValue: px => (px - geo.x0) / (geo.ratio || 5) });
    function draw() {
      const { ctx, W, H } = cv; cv.clear(); D.bg(cv);
      const F = sF.get(), fsMax = sMs.get() * N, fk = muK() * N, moving = v > 0 || F > fsMax;
      const f = moving ? fk : F, a = moving ? (F - fk) / mass : 0;
      const AP = PL.apparatus;
      const gy = 124;
      /* 桌面：摩擦力發生在木塊與桌面之間，那個接觸面要看得見。
         只鋪一條窄帶，不能鋪到畫布底部——下面還有 f–F 圖。 */
      ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, gy + 20); ctx.clip();
      AP.labRoom(ctx, W, gy + 20, gy, { bench: "wood" });
      ctx.restore();
      D.line(ctx, 0, gy + 20, W, gy + 20, PL.col("border"), 1);

      const px = Math.min(W - 150, 120 + x * PX_PER_M);
      const ratio = Math.min(5, (W - px - 36) / 30);
      for (let i = 120; i < W - 110; i += PX_PER_M) D.line(ctx, i, gy + 4, i, gy + 14, PL.col("text"), 1.2);
      if (px > 120) D.line(ctx, 120, gy + 3, px, gy + 3, PL.col("warn"), 3);
      cv.state = { f, px, W };
      AP.woodBlock(ctx, px, gy, 52, 32, 0);
      if (rp) rp.mark(px, gy - 16);
      D.text(ctx, mass + " kg", px, gy - 12, { color: "#2b1f10", size: 11, align: "center", weight: "700" });
      AP.hand(ctx, px + 28 + 62 + 16, gy - 16, -1, 0.85, { pull: true });
      // 拉力用彈簧秤施加，指針位置就是施力大小
      AP.springScale(ctx, px + 28, gy - 16, 62, F / 30);
      // 力向量畫在木塊上方，避開彈簧秤
      D.arrow(ctx, px + 22, gy - 46, px + 22 + F * ratio, gy - 46, { color: PL.col("accent-2"), width: 2.4 });
      D.arrow(ctx, px - 22, gy - 46, px - 22 - f * ratio, gy - 46, { color: PL.col("danger"), width: 2.4 });
      D.text(ctx, "F = " + PL.fmt(F, 1) + " N", px + 22, gy - 57, { color: PL.col("accent-2"), size: 11 });
      D.text(ctx, (moving ? "fₖ = " : "fₛ = ") + PL.fmt(f, 1) + " N", px - 22, gy - 57, { color: PL.col("danger"), size: 11, align: "right" });
      geo = { x0: px + 22, ratio };
      grip.place(px + 22 + F * ratio, gy - 46);
      // 窄螢幕只留前半句，免得超出畫布
      D.text(ctx, (moving && F <= fsMax ? "滑っている間は、引く力を弱めても動摩擦力が働く。" : moving ? "F > 最大摩擦力 " + PL.fmt(fsMax, 1) + " N" + (W < 560 ? "：すべる" : "：木片がすべり、摩擦力は動摩擦力になる")
                          : "F ≤ 最大摩擦力 " + PL.fmt(fsMax, 1) + " N" + (W < 560 ? "：動かない" : "：木片は動かず、静止摩擦力 = F")),
        16, 22, { color: PL.col(moving ? "danger" : "text"), size: 12, weight: "700" });
      // 摩擦力 vs 施力 圖
      const bx = 40, by = gy + 32, bw = W - 80, bh = H - by - 20;
      const g = PL.graph(cv, { x: bx, y: by, w: bw, h: bh }, { x0: 0, x1: 30, y0: 0, y1: Math.max(fsMax, fk) * 1.3 + 1 });
      g.frame({ title: "摩擦力 f と加える力 F", xlabel: "F (N)", ylabel: "f (N)" }); g.grid(6, 4);
      g.curve([[0, 0], [fsMax, fsMax]], { color: PL.col("warn"), width: 2 });        // 靜摩擦：f=F
      g.curve([[fsMax, fsMax], [fsMax, fk]], { color: PL.col("danger"), width: 2, dash: [3, 3] }); // 掉落
      g.curve([[fsMax, fk], [30, fk]], { color: PL.col("danger"), width: 2 });         // 動摩擦：定值
      g.hline(fsMax, { color: "rgba(255,204,102,0.4)", dash: [2, 3], width: 1 });
      g.label(20, fsMax, "最大摩擦力", { color: PL.col("warn"), size: 9, dy: -4 });
      g.dot(F, f, { color: MC(), glow: MC() });
      if (moving && F <= fsMax) g.curve([[0, fk], [fsMax, fk]], { color: PL.col("danger"), dash: [3, 3], width: 1.3 });
      rF.set(f, 1); rState.set(moving ? "すべる" : "静止"); rA.set(a, 2);
    }
    const anim = PL.loop(dt => {
      if (dt) {
        const F = sF.get(), moving = v > 0 || F > sMs.get() * N;
        if (moving) {
          const a = (F - muK() * N) / mass, h = a < 0 ? Math.min(dt, -v / a) : dt;
          x += v * h + 0.5 * a * h * h;
          v = h < dt ? 0 : Math.max(0, v + a * h);
          // 滑到桌面盡頭就停；把木塊拖回起點（或再按播放）重新拉一次
          if (120 + x * PX_PER_M > cv.W - 150) { x = (cv.W - 270) / PX_PER_M; v = 0; rp.end(); }
        } else v = 0;
      }
      draw();
    });
    rp = PL.motion.replay(cv, { loop: anim, label: "木片（始点にもどすと、もう一度引ける）",
      snapshot: () => ({ x, v }), restore: q => { x = q.x; v = q.v; },
      reset: () => { x = 0; v = 0; }, redraw: () => draw() });
    cv.onResize(() => draw()); anim.start();
    return { stop() { anim.stop(); cv.destroy(); }, rerender: () => draw() };
  }});

  /* 連接體與張力（阿特午機） */
  PL.register("atwood", { build(root) {
    const L = PL.ui.layout(root, { chrome: "quiet" });
    const cv = PL.canvas.create(L.canvasWrap, 0.72);
    /* y0：用手把砝碼拉到的起始高度差（預設 0＝兩邊等高），「釋放」從這裡開始；「重設」才歸零 */
    let y = 0, v = 0, y0 = 0, held = false;
    const reset = () => { y = y0; v = 0; }, clear = () => { y0 = 0; reset(); };
    const s1 = PL.ui.slider(L.controls, { label: "左の質量 m₁", min: 0.5, max: 8, step: 0.5, value: 3, unit: "kg", digits: 1, onInput: () => draw(), onReset: clear });
    const s2 = PL.ui.slider(L.controls, { label: "右の質量 m₂", min: 0.5, max: 8, step: 0.5, value: 2, unit: "kg", digits: 1, onInput: () => draw(), onReset: clear });
    const row = PL.ui.buttonRow(L.controls);
    PL.ui.button(row, "はなす", () => { reset(); anim.start(); }, { primary: true, trigger: true });
    PL.ui.button(row, "リセット", clear);
    // 用手抓住任一邊砝碼上下移（另一邊跟著反向）；抓著時不受力，放手後若在播放就從這裡接著動
    const lim = () => Math.max(1, (cv.H - 160) / 2);
    const pxPerM = 6;
    const hold = sgn => PL.ui.handle(cv, { label: (sgn > 0 ? "左" : "右") + "おもりを上下に動かし初期位置を設定",
      onGrab: () => { held = true; }, onRelease: () => { held = false; },
      onDrag: (x, py) => { y0 = y = PL.clamp(sgn * (py - 14 - cv.H / 2), -lim(), lim()); v = 0; draw(); } });
    const g1 = hold(1), g2 = hold(-1);
    const rA = PL.ui.readout(L.readouts, { label: "加速度 a", unit: "m/s²" });
    const rT = PL.ui.readout(L.readouts, { label: "糸の張力 T", unit: "N" });
    function draw() {
      const { ctx, W, H } = cv; cv.clear(); D.bg(cv);
      const m1 = s1.get(), m2 = s2.get(), m = MC();
      const a = (m1 - m2) * 9.8 / (m1 + m2), T = 2 * m1 * m2 * 9.8 / (m1 + m2);
      const A = PL.apparatus;
      const cx = W / 2, py = 52, pr = 24;
      A.benchTop(ctx, W, H, H - 22);
      A.standRod(ctx, cx - 132, H - 20, py - 30);
      A.crossArm(ctx, cx - 132, py - 20, cx);
      A.pulley(ctx, cx, py, pr);
      const lx = cx - pr, rx = cx + pr;
      const mid = H / 2, dy = PL.clamp(y, -lim(), lim()), y1 = mid + dy, y2 = mid - dy;
      const scale = 48 / Math.max(25, m1 * 9.8, m2 * 9.8);
      // 等高線為零，兩個指標讀相同的尺。刻度比例和下方積分一致。
      const ruler = Math.min(cx + 138, W - 37), step = H < 315 ? 2 : 5;
      D.line(ctx, ruler, 80, ruler, H - 80, PL.col("text-dim"), 1.5);
      for (let j = -Math.floor(lim() / (step * pxPerM)); j * step * pxPerM <= lim(); j++) {
        const Y = mid + j * step * pxPerM;
        D.line(ctx, ruler, Y, ruler + (j ? 6 : 10), Y, PL.col("text-dim"), j ? 1 : 2);
        if (!j || step === 5 || !(j % 2)) D.text(ctx, String(-j * step), ruler + 13, Y + 4, { size: 10, color: PL.col("text-dim") });
      }
      D.text(ctx, "m", ruler, 69, { size: 11 });
      for (const [weight, sgn, pos] of [[m1, -1, y1], [m2, 1, y2]]) {
        const X = cx + sgn * 62, Y = pos + 13;
        D.line(ctx, X, pos, cx + sgn * 40, pos, PL.col("text-dim"), 1.1, [2, 3]);
        D.arrow(ctx, X, Y, X, Y - T * scale, { color: PL.col("accent-2"), width: 2.6, label: "T", lx: 9 * sgn });
        D.arrow(ctx, X, Y, X, Y + weight * 9.8 * scale, { color: PL.col("warn"), width: 2.6, label: sgn < 0 ? "m₁g" : "m₂g", lx: sgn < 0 ? -32 : 8 });
        const tone = sgn < 0 ? PL.col("accent-2") : PL.col("warn");
        D.line(ctx, ruler - 10, pos, ruler, pos, tone, 3);
        if (W > 405) D.text(ctx, sgn < 0 ? "m₁" : "m₂", ruler - 3, pos + sgn * (dy > 0 ? -10 : 10) + 4, { size: 11, align: "right", color: tone });
      }
      D.text(ctx, "T = " + PL.fmt(T, 2) + " N", W - 20, 29, { align: "right", color: PL.col("accent-2"), size: 12, weight: "700" });
      A.cord(ctx, lx, py, lx, y1); A.cord(ctx, rx, py, rx, y2);
      // 寬度最多 44，兩個並排時才不會黏在一起；再重就往下長
      const box = mm => [Math.min(44, 39 + mm), 23 + mm * 1.5];
      for (const [x, y, mass] of [[lx, y1, m1], [rx, y2, m2]]) {
        const [w, h] = box(mass);
        A.weight(ctx, x, y, w, h, null);
        D.rect(ctx, x - w / 2 + 1, y + h / 2 - 9, w - 2, 18, { fill: "#263243", r: 3 });
        D.text(ctx, mass + " kg", x, y + h / 2 + 4, { align: "center", size: 11, color: "#f6f9ff", weight: "700", maxWidth: w - 4, halo: false });
      }
      g1.place(lx - 6, y1 + 14); g2.place(rx + 6, y2 + 14);
      const dir = a > 0.01 ? "m₁ が下がる" : a < -0.01 ? "m₂ が下がる" : "つり合って静止";
      const falling = a > 0 ? lx : rx, at = Math.min(H - 33, (a > 0 ? y1 : y2) + 76);
      if (Math.abs(a) > .01 && at - (a > 0 ? y1 : y2) > 66) {
        D.arrow(ctx, falling, at - 34, falling, at - 14, { color: PL.col("danger"), width: 2.4, head: 7 });
      }
      D.text(ctx, dir, Math.abs(a) > .01 ? falling : cx, at, { color: PL.col("text"), size: 12, weight: "700", align: "center" });
      rA.set(Math.abs(a), 2); rT.set(T, 2);
      cv.state = { m1, m2, a, T, u: dy / Math.max(1, lim()) };
    }
    const anim = PL.loop(dt => { if (dt && !held) { const m1 = s1.get(), m2 = s2.get(); const a = (m1 - m2) * 9.8 / (m1 + m2); y += v * dt + .5 * pxPerM * a * dt * dt; v += a * dt * pxPerM; if (Math.abs(y) >= lim()) v = 0; y = PL.clamp(y, -lim(), lim()); } draw(); });
    cv.onResize(draw); draw();
    return { stop() { anim.stop(); cv.destroy(); }, rerender: draw, teacherFrame() { clear(); anim.reset(); draw(); } };
  }});

  /* 牛頓第三定律 */
  PL.register("newton3", { build(root) {
    const L = PL.ui.layout(root, { controls: "bottom", chrome: "quiet" });
    const cv = PL.canvas.create(L.canvasWrap, 0.5, undefined, { minH: 242 });
    let phase = "idle", x1 = 0, x2 = 0, v1 = 0, v2 = 0, pt = 0, tt = -1;
    const sF = PL.ui.slider(L.controls, { label: "押し合う力 F", min: 4, max: 24, step: 1, value: 12, unit: "N", digits: 0 });
    const sm1 = PL.ui.slider(L.controls, { label: "左の台車の質量 m₁", min: 1, max: 8, step: 0.5, value: 2, unit: "kg", digits: 1 });
    const sm2 = PL.ui.slider(L.controls, { label: "右の台車の質量 m₂", min: 1, max: 8, step: 0.5, value: 4, unit: "kg", digits: 1 });
    const row = PL.ui.buttonRow(L.controls);
    PL.ui.button(row, "押し合う", () => { x1 = 0; x2 = 0; v1 = 0; v2 = 0; pt = 0; tt = 0; phase = "push"; anim.start(); }, { primary: true, trigger: true });
    PL.ui.button(row, "リセット", () => { phase = "idle"; x1 = x2 = v1 = v2 = 0; tt = -1; });
    PL.ui.note(L.controls, "2 台の台車が受ける力は大きさが等しく向きが逆です。質量の小さい台車のほうが加速度は大きくなります。");
    const rA1 = PL.ui.readout(L.readouts, { label: "左の台車 |a₁|", unit: "m/s²" });
    const rA2 = PL.ui.readout(L.readouts, { label: "右の台車 |a₂|", unit: "m/s²" });
    const rF = PL.ui.readout(L.readouts, { label: "力の大きさ", unit: "N" });
    // 互推力把手：抓右車受力箭頭的尖端（4 px/N）。左車的箭頭跟著等長變化——第三定律就在手上
    let fX0 = 0, forceScale = 4;
    const grip = PL.ui.handle(cv, { slider: sF, label: "押し合う力 F（矢印をドラッグ）", toValue: px => (px - fX0) / forceScale });
    function draw() {
      const { ctx, W, H } = cv; cv.clear(); D.bg(cv);
      const gy = H - 46, cx = W / 2, F = sF.get();
      const AP = PL.apparatus;
      AP.benchTop(ctx, W, H, gy);
      AP.steel(ctx, 18, gy - 6, W - 36, 6, -6);
      // Push arrows last exactly as long as the sensor pulse. After that
      // the cars coast at their respective velocities with no horizontal force.
      const m1 = sm1.get(), m2 = sm2.get();
      const w1 = 48 + m1 * 7, w2 = 48 + m2 * 7;     // 1kg→55px，8kg→104px
      const sc = Math.min(30, (cx - w1 - 23) / Math.max(.01, x1), (cx - w2 - 23) / Math.max(.01, x2));
      const bx1 = cx - 12 - w1 / 2 - x1 * sc, bx2 = cx + 12 + w2 / 2 + x2 * sc;
      cv.state = { phase, x1, x2, v1, v2 };
      // 兩台力學車：中間的彈簧撞針就是「互推」的來源
      AP.cart(ctx, bx1, gy - 6, w1, 30, {});
      AP.cart(ctx, bx2, gy - 6, w2, 30, {});
      if (phase === "push" || x1 + x2 < 1e-9) {
        D.spring(ctx, bx1 + w1 / 2 + 2, gy - 30, bx2 - w2 / 2 - 2, gy - 30, 5, 6, "#9aa8b8");
      }
      D.text(ctx, PL.fmt(m1, 1) + " kg", bx1, gy - 47, { color: PL.col("text"), size: 11, align: "center", weight: "700" });
      D.text(ctx, PL.fmt(m2, 1) + " kg", bx2, gy - 47, { color: PL.col("text"), size: 11, align: "center", weight: "700" });

      const a1 = F / m1, a2 = F / m2, driving = phase === "push" || tt < 0;
      const scale = Math.min(78, bx1 - 10, W - 10 - bx2) / Math.max(a1, a2);
      if (driving) {
        forceScale = Math.min(4, (bx1 + w1 / 2 - 8) / 24, (W - bx2 + w2 / 2 - 8) / 24);
        const fLen = F * forceScale;
        for (const [bx, w, a, d] of [[bx1, w1, a1, -1], [bx2, w2, a2, 1]]) {
          const origin = bx - d * w / 2, color = PL.col(d < 0 ? "danger" : "accent-2");
          D.arrow(ctx, origin, gy - 61, origin + d * fLen, gy - 61, { color, width: 2.6 });
          D.text(ctx, (d < 0 ? "−" : "+") + F + " N", origin + d * 24, gy - 68, { color, align: "center", weight: "700", size: 11 });
          D.arrow(ctx, bx, gy - 91, bx + d * a * scale, gy - 91, { color: PL.col("warn"), head: 7 });
          D.text(ctx, (d < 0 ? "a₁ = −" : "a₂ = +") + PL.fmt(a, 1) + " m/s²",
            PL.clamp(bx + d * 18, 58, W - 58), gy - 101, { align: "center", color: PL.col("warn"), size: 11 });
        }
        fX0 = bx2 - w2 / 2;
        grip.place(fX0 + fLen, gy - 61);
      } else {
        grip.hide();
        const scV = Math.min(88, bx1 - 9, W - 9 - bx2) / Math.max(.1, v1, v2);
        for (const [bx, v, d] of [[bx1, v1, -1], [bx2, v2, 1]]) {
          D.arrow(ctx, bx, gy - 78, bx + d * v * scV, gy - 78, { color: PL.col("accent-2"), width: 2.3 });
          D.text(ctx, PL.fmt(d * v, 2) + " m/s", PL.clamp(bx, 56, W - 56), gy - 90, { align: "center", color: PL.col("accent-2"), size: 11 });
        }
      }
      const narrow = H < 284, meterY = narrow ? 26 : 29;
      D.text(ctx, "Δt = 0.35 s", 18, meterY, { color: PL.col("text"), size: 12, weight: "700" });
      D.text(ctx, "|J| = " + PL.fmt(F * .35, 2) + " N·s", narrow ? W / 2 : 18, narrow ? meterY : 48, { color: PL.col("text-dim"), size: 11, align: narrow ? "center" : "left" });
      D.text(ctx, "右向きが正", narrow ? W - 18 : 18, narrow ? meterY : 67, { color: PL.col("text-dim"), size: 11, align: narrow ? "right" : "left" });
      /* 兩支力感測器接到資料擷取器：互推期間一條 +F、一條 −F，互為鏡像——作用力與反作用力同時出現、同時消失 */
      if (W >= 520 && gy - 120 > Math.min(260, W * .34) * .62 + 18) {
        const lw = Math.min(260, W * 0.34), lh = lw * 0.62, lx = W - lw - 16, ly = 12;
        const scr = AP.laptop(ctx, lx, ly, lw, lh);
        const T0 = -0.08, T1 = 0.72, X = t => scr.x + 8 + (scr.w - 16) * (t - T0) / (T1 - T0), Y = f => scr.y + scr.h / 2 - f / 26 * (scr.h / 2 - 12);
        ctx.save(); ctx.strokeStyle = "rgba(160,190,220,0.35)"; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(scr.x + 6, Y(0)); ctx.lineTo(scr.x + scr.w - 6, Y(0)); ctx.stroke(); ctx.restore();
        const pulse = (t, sg) => (t >= 0 && t < 0.35) ? sg * F : 0;
        const plot = (sg, col, upto, dash) => {
          ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = 1.8; if (dash) ctx.setLineDash([4, 3]);
          ctx.beginPath(); for (let t = T0; t <= upto + 1e-9; t += 0.004) { const x = X(t), y = Y(pulse(t, sg)); t === T0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y); } ctx.stroke(); ctx.restore();
        };
        const rec = tt < 0 ? T0 : Math.min(T1, tt);
        if (rec < T1) { plot(-1, "rgba(255,120,110,0.4)", T1, true); plot(1, "rgba(110,170,255,0.4)", T1, true); }
        if (rec > T0) { plot(-1, "#ff7b6e", rec, false); plot(1, "#6fb0ff", rec, false); }
        ctx.save(); ctx.font = "700 9.5px system-ui,sans-serif"; ctx.textAlign = "left";
        ctx.fillStyle = "#6fb0ff"; ctx.fillText("右の台車が受ける力 +" + F + " N", scr.x + 8, scr.y + 13);
        ctx.fillStyle = "#ff7b6e"; ctx.fillText("左の台車が受ける力 −" + F + " N", scr.x + 8, scr.y + scr.h - 6);
        ctx.fillStyle = "rgba(210,222,238,0.8)"; ctx.textAlign = "right"; ctx.fillText("力センサー F–t", scr.x + scr.w - 6, scr.y + 13);
        ctx.restore();
      }
      PL.ui.caption(cv, !driving ? "押し合った後は、それぞれの台車が等速で進みます。表示値は押し合っていた間の力と加速度の大きさです。"
        : Math.abs(m1 - m2) < .05 ? "質量が等しいので、押し合う力も加速度も、互いに大きさが等しく向きは逆です。"
        : "押し合う力は互いに大きさが等しく、向きは逆です。" + (m1 < m2 ? "左" : "右") + "の台車の方が軽いので、速さの増え方が大きくなります。");
      rA1.set(a1, 2); rA2.set(a2, 2); rF.set(F, 0);
    }
    const anim = PL.loop(dt => {
      if (dt) {
        if (tt >= 0 && tt < 5) tt += dt;
        if (phase !== "idle") {
          const h = phase === "push" ? Math.max(0, Math.min(.35 - pt, dt)) : 0;
          const impulse = sF.get() * h;
          x1 += v1 * dt + impulse * (dt - h / 2) / sm1.get();
          x2 += v2 * dt + impulse * (dt - h / 2) / sm2.get();
          v1 += impulse / sm1.get(); v2 += impulse / sm2.get(); pt += h;
          if (pt >= .35 - 1e-9) phase = "glide";
          if (cv.W / 2 + 34 + Math.max(x1, x2) * 30 > cv.W - 30) phase = "idle";
        }
      }
      draw();
    });
    cv.onResize(draw); draw();
    return { stop() { anim.stop(); cv.destroy(); }, rerender: draw };
  }});

  /* 力矩與靜力平衡 —— 天平式槓桿
   *
   * 這一題學生會背 m₁d₁ = m₂d₂，但畫面上原本看不到「力臂」這個量本身：
   * 兩個砝碼掛在那裡，d 只是隱含在位置裡。於是「力臂是支點到作用線的垂直距離」
   * 這句定義沒有對應的視覺，學生記的是公式而不是概念。
   *
   * 因此這一版把三件看不見的事畫出來：
   *   · 力臂 d₁、d₂ 用標註線從支點量到懸掛點，長度會隨滑桿改變
   *   · 重量 W = mg 用向下箭頭畫在懸掛點，箭頭長度正比於重量
   *   · 兩側力矩用長條並排比較，誰長誰把桿子壓下去，一眼可見
   *
   * 另外把力矩改成真正的 N·m（τ = m g d），不再是沒有單位的 m×d。
   * 單位是實驗課要求的東西，模擬器自己就該做對。
   */
  PL.register("torque-equilibrium", { build(root) {
    const L = PL.ui.layout(root, { controls: "bottom", chrome: "quiet" });
    const cv = PL.canvas.create(L.canvasWrap, 0.56, 900, { minH: 350 });
    const G = 9.8;
    let ang = 0;

    PL.ui.section(L.controls, "左側（荷物の側）");
    const sM1 = PL.ui.slider(L.controls, { label: "左側の質量 m₁", min: 1, max: 8, step: 0.5, value: 3, unit: "kg", digits: 1 });
    const sD1 = PL.ui.slider(L.controls, { label: "左側のうでの長さ d₁", min: 1, max: 5, step: 0.5, value: 3, unit: "m", digits: 1 });
    PL.ui.section(L.controls, "右側（力を加える側）");
    const sM2 = PL.ui.slider(L.controls, { label: "右側の質量 m₂", min: 1, max: 8, step: 0.5, value: 2, unit: "kg", digits: 1 });
    const sD2 = PL.ui.slider(L.controls, { label: "右側のうでの長さ d₂", min: 1, max: 5, step: 0.5, value: 4, unit: "m", digits: 1 });

    const tau1 = () => sM1.get() * G * sD1.get();
    const tau2 = () => sM2.get() * G * sD2.get();

    PL.ui.presets(L.controls, {
      label: "よく使う設定",
      options: [
        { label: "ちょうどつり合わせる", hint: "いまの m₁、d₁、m₂ のまま、d₂ をつり合う位置に動かす",
          apply: () => {
            const need = sM1.get() * sD1.get() / sM2.get();
            sD2.set(PL.clamp(Math.round(need * 2) / 2, 1, 5));
            settle();
          } },
        { label: "小さな力ですむてこ", hint: "力を加える側のうでが荷物の側より長いので、小さな力で持ち上げられる。そのかわり長い距離を動かす必要がある",
          apply: () => { sM1.set(6); sD1.set(1.5); sM2.set(2); sD2.set(4.5); settle(); } },
        { label: "うでの長さが等しいてんびん", hint: "両側のうでの長さが同じなので、つり合えば両側の重さが同じ。てんびんはこうして質量を量る",
          apply: () => { sD1.set(3); sD2.set(3); sM1.set(4); sM2.set(4); settle(); } }
      ]
    });

    PL.ui.note(L.controls,
      "力のモーメント τ = 力 × うでの長さ。うでの長さは、支点から力の作用線までの垂直距離です。左右の力のモーメントが等しいとき、横棒は水平のままです。" +
      "まず「小さな力ですむてこ」を押します。右に 2 kg しかつるしていないのに、左の 6 kg を持ち上げられます。増えたのは力ではなく、うでの長さです。");

    const vd = PL.ui.verdict(L.readouts.parentNode || L.readouts, { label: "—", meter: true });
    const rL = PL.ui.readout(L.readouts, { label: "左の力のモーメント τ₁", unit: "N·m" });
    const rR = PL.ui.readout(L.readouts, { label: "右の力のモーメント τ₂", unit: "N·m" });
    const rS = PL.ui.readout(L.readouts, { label: "状態" });

    const dv = PL.ui.derived(L.canvasWrap.parentNode, [
      { label: "左側の重さ W₁", unit: "N", hint: "= m₁g。これが力で、質量ではない" },
      { label: "右側の重さ W₂", unit: "N", hint: "= m₂g" },
      { label: "力のモーメントの合計 τ₂ − τ₁", unit: "N·m", hint: "0 のときだけつり合う" },
      { label: "つり合いに必要な d₂", unit: "m", hint: "= m₁d₁ / m₂" }
    ]);

    PL.ui.causality(L.canvasWrap.parentNode, {
      title: "回るかどうかは、力ではなく力のモーメントで決まる",
      rows: [
        { name: "力 × うでの長さ", tone: "a", note: "同じ力でも、支点から遠いほど回すはたらきは大きくなります。だからスパナは端をにぎり、ドアの取っ手はちょうつがいからいちばん遠い側についています。" },
        { name: "うでの長さは支点から測る", tone: "b", note: "支点から「作用線」までの垂直距離で、物体までの距離ではありません。力の向きが斜めになると、うでの長さは見た目より短くなります。" },
        { name: "力は小さくなっても仕事は小さくならない", tone: "c", note: "うでの長さを 2 倍にすると力は半分ですみますが、力を加える側は 2 倍の距離を動かす必要があります。W = Fd で両側をかけ算すると、まったく同じです。" }
      ]
    });

    PL.ui.procedure(L.controls, {
      title: "てこの原理の実験のふつうの手順",
      steps: [
        "まず<strong>何もつるさずに水平に調節</strong>する：おもりをつるしていないとき、横棒は水平でなければならない。調節せずにつるしはじめると、棒自身の重さがどちらかの側の力のモーメントにこっそり加わる。",
        "左側の決まった位置に、質量のわかっているおもりをつるし、m₁ と d₁ を記録する。",
        "右側には質量の違うおもりをつるし、そのたびに横棒が水平にもどるまで位置を動かして、そのときの m₂ と d₂ を記録する。",
        "少なくとも 5 組とり、m₂ を 1/d₂ に対してグラフにする。原点を通る直線になれば、τ₁ = τ₂ が確かめられる。"
      ],
      rule: "うでの長さは<strong>支点</strong>から<strong>つるした点</strong>まで測り、おもりのふちまでではない。また横棒には自分の重さがあるので、" +
            "先に何もつるさずに水平に調節しないと、どの組のデータも同じ側にかたよる。この誤差は何回やっても消えない。"
    });

    /* 抓砝碼沿橫桿左右滑：位置就是力臂（只看水平投影，桿子傾斜時一樣準） */
    let tg = { cx: 0, k: 1 };
    const gD1 = PL.ui.handle(cv, { slider: sD1, label: "左のおもりを滑らせて d₁ を調整", toValue: x => (tg.cx - x) / tg.k });
    const gD2 = PL.ui.handle(cv, { slider: sD2, label: "右のおもりを滑らせて d₂ を調整", toValue: x => (x - tg.cx) / tg.k });

    /* 目前的滑桿設定下，桿子最終會停在哪個角度 */
    const targetAng = () => PL.clamp((tau2() - tau1()) / 60, -0.34, 0.34);
    /* 預設值切換後讓桿子直接就位，不必等動畫 */
    function settle() { ang = targetAng(); draw(); }

    function draw() {
      const { ctx, W, H } = cv; cv.clear(); D.bg(cv);
      const m1 = sM1.get(), d1 = sD1.get(), m2 = sM2.get(), d2 = sD2.get();
      const t1 = tau1(), t2 = tau2(), W1 = m1 * G, W2 = m2 * G;
      const cx = W / 2, cy = H * 0.30, half = Math.min(W * 0.38, 180), sc = half / 5;
      const c = Math.cos(ang), s = Math.sin(ang);
      cv.state = { ang };

      // 支架與支點：三角刀口座立在檯面上
      const AP = PL.apparatus;
      // 桌面放低，槓桿架在一根立柱上：砝碼才有空間往下掛
      const benchY = H - 88;
      AP.benchTop(ctx, W, H, benchY);
      AP.steel(ctx, cx - 5, cy + 48, 10, benchY - cy - 48, 8);
      AP.steel(ctx, cx - 40, benchY - 7, 80, 8, -6);
      AP.knifeEdge(ctx, cx, cy + 2, 44, 50);
      // 水平參考線：桿子傾斜時才看得出來偏了多少
      D.line(ctx, cx - half, cy, cx + half, cy, PL.col("text-faint"), 1, [4, 5]);
      ctx.save();
      const bg = ctx.createLinearGradient(0, cy - 4, 0, cy + 4);
      bg.addColorStop(0, "rgb(206,214,226)"); bg.addColorStop(0.45, "rgb(140,150,166)"); bg.addColorStop(1, "rgb(80,88,102)");
      ctx.strokeStyle = bg; ctx.lineWidth = 7; ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(cx - half * c, cy - half * s); ctx.lineTo(cx + half * c, cy + half * s);
      ctx.stroke();
      ctx.restore();
      for (let i = -10; i <= 10; i++) {
        const x = cx + c * i * sc / 2, y = cy + s * i * sc / 2, r = i % 2 ? 2 : 4;
        D.line(ctx, x - r * s, y + r * c, x + r * s, y - r * c, PL.col("text"), 1.2);
      }
      D.disc(ctx, cx, cy, 5, { fill: PL.col("text-dim") });
      D.text(ctx, "支点", cx, cy - 14, { color: PL.col("text-dim"), size: 11, align: "center" });      // 寫在桿子上面：砝碼滑到支點旁邊時，下面沒有空位

      /* 一側的砝碼、重量箭頭與力臂標註 */
      function side(dist, m, weight, sign, name, tone, gp) {
        const ax = cx + sign * dist * sc * c, ay = cy + sign * dist * sc * s;
        const bw = 20 + m * 4, bh = 16 + m * 2;
        gp.place(ax, ay + 22 + bh / 2);
        AP.cord(ctx, ax, ay, ax, ay + 18);
        AP.massBlock(ctx, ax, ay + 22 + bh, bw, bh, { color: tone, label: PL.fmt(m, 1) + " kg", hook: true, noShadow: true });
        // 重量箭頭：長度正比於 W，讓「力」有大小可看
        const dimY = Math.max(cy + 70, benchY - 23);
        const tail = ay + 24 + bh, tip = tail + weight / 78.4 * Math.min(46, Math.max(8, dimY - tail - 7));
        D.arrow(ctx, ax, tail, ax, tip, { color: PL.col("accent-2"), width: 2 });
        const atEdge = tip + 18 > dimY;
        const wx = atEdge ? ax - sign * 47 : cx + sign * Math.max(47, Math.abs(ax - cx));
        D.text(ctx, name + " " + PL.fmt(weight, 1) + " N", PL.clamp(wx, 42, W - 42), atEdge ? tip - 3 : tip + 14,
          { color: PL.col("accent-2"), size: 11, weight: "700", align: "center" });
        // 力臂標註：從支點沿水平量到懸掛點正下方
        D.line(ctx, cx, dimY, ax, dimY, PL.col("accent"), 1.5);
        D.line(ctx, cx, dimY - 5, cx, dimY + 5, PL.col("accent"), 1.5);
        D.line(ctx, ax, dimY - 5, ax, dimY + 5, PL.col("accent"), 1.5);
        D.text(ctx, (sign < 0 ? "d₁ = " : "d₂ = ") + PL.fmt(dist, 1) + " m", cx + sign * Math.max(45, Math.abs(cx - ax) / 2), dimY + 15,
          { color: PL.col("accent"), size: 11, align: "center" });
      }
      tg = { cx, k: sc * c };
      side(d1, m1, W1, -1, "W₁", MC(), gD1);
      side(d2, m2, W2, 1, "W₂", "#ffab80", gD2);

      /* 力矩長條比較：把「誰比較大」變成長度而不是兩個數字 */
      const barY = H - 46, barX = 56, barW = W - 112 - 110, tMax = Math.max(t1, t2, 80);
      AP.infoCard(ctx, barX - 14, barY - 30, W - 84, 64);
      D.text(ctx, "力のモーメントの比較 τ = W × d", barX, barY - 12, { color: PL.col("text-dim"), size: 11 });
      [[t1, MC(), "τ₁"], [t2, "#ffab80", "τ₂"]].forEach((b, i) => {
        const y = barY + i * 15;
        D.rect(ctx, barX, y, barW * (b[0] / tMax), 11, { fill: b[1], r: 3 });
        D.text(ctx, b[2] + " = " + PL.fmt(b[0], 1) + " N·m", barX + barW * (b[0] / tMax) + 6, y + 9,
          { color: PL.col("text-dim"), size: 10 });
      });

      const net = t2 - t1, need = m1 * d1 / m2;
      // 力臂與兩側力矩都以水平放手瞬間計算。弧箭頭標示接著轉動的方向。
      if (Math.abs(net) >= .05 && Math.abs(ang) < .01) {
        const sign = Math.sign(net), rad = 43, start = -Math.PI / 2 - sign * 1.15, end = -Math.PI / 2 + sign * 1.15;
        const tint = PL.col("danger");
        ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, rad, start, end, sign < 0); ctx.strokeStyle = tint; ctx.lineWidth = 2.7; ctx.stroke(); ctx.restore();
        D.arrow(ctx, cx + rad * Math.cos(end), cy + rad * Math.sin(end), cx + (rad + 1) * Math.cos(end + sign * .23), cy + (rad + 1) * Math.sin(end + sign * .23), { color: tint, width: 2.7, head: 10 });
        D.text(ctx, "手を離すと回る向き", cx, cy - rad - 12, { color: tint, size: 12, weight: "700", align: "center" });
      }
      dv.set(0, W1, 1); dv.set(1, W2, 1); dv.set(2, net, 1); dv.set(3, need, 2);
      dv.tone(2, Math.abs(net) < 0.05 ? "good" : "warn");

      rL.set(t1, 1); rR.set(t2, 1);
      const balanced = Math.abs(net) < 0.05;
      rS.set(balanced ? "つり合い" : net < 0 ? "左にかたむく" : "右にかたむく");
      if (balanced) {
        vd.set("つり合い：両側の力のモーメントが等しく、合計は 0", "good", 1);
      } else {
        const heavier = net < 0 ? "左" : "右";
        const move = PL.fmt(Math.abs(need - d2), 2);
        vd.set(heavier + "側の力のモーメントが大きく、棒は" + heavier + "にかたむく。d₂ を " + PL.fmt(need, 2) +
          " m（あと " + move + " m）に動かすとつり合う", "warn",
          1 - Math.min(1, Math.abs(net) / Math.max(t1, t2, 1)));
      }
    }

    const anim = PL.loop(dt => {
      if (dt) ang += (targetAng() - ang) * Math.min(1, dt * 3);
      draw();
    });
    cv.onResize(draw); anim.start();
    return { stop() { anim.stop(); cv.destroy(); }, rerender: draw, teacherFrame() { ang = 0; anim.reset(); draw(); } };
  }});

  /* 力的合成與分解（力桌）
   *
   * 舊版只畫一張受力圖：第三個砝碼標著「?」，放在算好的平衡方向上，中心環永遠乖乖待在中央。
   * 可是力桌實驗的重點正是「找」平衡力：學生自己調第三個砝碼的大小與方向，
   * 看中心環有沒有被拉向一側、靠在中心銷上——環不碰銷、停在正中央，才代表三力平衡。
   *
   * 因此這一版讓中心環真的受三條繩的拉力運動：每條繩的拉力大小是砝碼重量，
   * 方向從環指向各自的滑輪。環移動時三條繩的方向跟著微微改變，
   * 這正是力桌在平衡點附近有恢復力的原因（環被推開一點會自己回來）。
   * 合力不為零時環會一路滑到碰到中心銷，並停在合力的方向上。
   */
  PL.register("force-table", { build(root) {
    const L = PL.ui.layout(root, { chrome: "quiet" });
    const cv = PL.canvas.create(L.canvasWrap, 0.72, undefined, { minH: 425 });
    const sF1 = PL.ui.slider(L.controls, { label: "F₁ の大きさ", min: 1, max: 8, step: 0.5, value: 5, unit: "N", digits: 1, onInput: () => draw() });
    const sA1 = PL.ui.slider(L.controls, { label: "F₁ の向き", min: 0, max: 360, step: 5, value: 30, unit: "°", digits: 0, onInput: () => draw() });
    const sF2 = PL.ui.slider(L.controls, { label: "F₂ の大きさ", min: 1, max: 8, step: 0.5, value: 4, unit: "N", digits: 1, onInput: () => draw() });
    const sA2 = PL.ui.slider(L.controls, { label: "F₂ の向き", min: 0, max: 360, step: 5, value: 120, unit: "°", digits: 0, onInput: () => draw() });
    PL.ui.section(L.controls, "3 つ目のおもり（つり合いは自分で探す）");
    const sF3 = PL.ui.slider(L.controls, { label: "F₃ の大きさ", min: 1, max: 16, step: 0.5, value: 6, unit: "N", digits: 1, onInput: () => draw() });
    const sA3 = PL.ui.slider(L.controls, { label: "F₃ の向き", min: 0, max: 360, step: 5, value: 240, unit: "°", digits: 0, onInput: () => draw() });
    PL.ui.note(L.controls, "再生を押すと中心の輪をはなします。3 力がつり合っていないと、輪は合力の向きに引かれて中心のピンに当たります。F₃ を調節して（または台のふちの滑車をそのままドラッグして）、輪がピンにふれずにまん中で止まるようにします。このときの F₃ が、F₁ と F₂ の合力とつり合う力です。");
    const rMag = PL.ui.readout(L.readouts, { label: "合力の大きさ", unit: "N" });
    const rAng = PL.ui.readout(L.readouts, { label: "合力の向き", unit: "°" });
    const rEq = PL.ui.readout(L.readouts, { label: "つり合わせる力の向き", unit: "°" });
    const rNet = PL.ui.readout(L.readouts, { label: "3 力の合力 ΣF", unit: "N" });

    /*
     * 中心環的狀態：p 是環心相對盤心的位移（px），vel 為速度（px/s）。
     * 盤面半徑當作 15 cm，用來把 N/kg 的加速度換成 px/s²。
     * 中心銷讓環最多只能偏 CLR px——真實力桌上環就是這樣被銷子擋住的。
     */
    const RING = 15, PIN = 4, CLR = RING - PIN;
    let p = { x: 0, y: 0 }, vel = { x: 0, y: 0 }, geo = null;
    const forces = () => [[sF1.get(), sA1.get()], [sF2.get(), sA2.get()], [sF3.get(), sA3.get()]];
    /* 環在位置 q 時三條繩的合力（N，畫布座標：y 向下） */
    function netAt(q) {
      const R = geo.R + 6;
      let fx = 0, fy = 0;
      forces().forEach(([f, deg]) => {
        const a = deg * Math.PI / 180, dx = Math.cos(a) * R - q.x, dy = -Math.sin(a) * R - q.y, d = Math.hypot(dx, dy) || 1;
        fx += f * dx / d; fy += f * dy / d;
      });
      return { x: fx, y: fy };
    }
    /* 中心銷擋住環：超出間隙就推回來，並吃掉往外的速度（輕微反彈） */
    function pinContact(q, w) {
      const d = Math.hypot(q.x, q.y);
      if (d <= CLR) return false;
      const nx = q.x / d, ny = q.y / d;
      q.x = nx * CLR; q.y = ny * CLR;
      if (w) { const vr = w.x * nx + w.y * ny; if (vr > 0) { w.x -= 1.3 * vr * nx; w.y -= 1.3 * vr * ny; } }
      return true;
    }
    function step(dt) {
      if (!geo || !(dt > 0)) return;
      const M = forces().reduce((s, f) => s + f[0], 0) / 9.8 + 0.01;   // 環＋三組砝碼一起被拉動
      const pxPerM = geo.R / 0.15;
      let left = Math.min(dt, 0.1);
      while (left > 1e-6) {
        const h = Math.min(left, 1 / 240), F = netAt(p);
        vel.x += (F.x / M * pxPerM - 3 * vel.x) * h; vel.y += (F.y / M * pxPerM - 3 * vel.y) * h;
        p.x += vel.x * h; p.y += vel.y * h;
        pinContact(p, vel);
        left -= h;
      }
    }
    /* 暫停時時間不走：直接求出環最後會停的位置（沿合力方向鬆弛，並受中心銷限制） */
    function settle() {
      const q = { x: 0, y: 0 };
      for (let i = 0; i < 400; i++) { const F = netAt(q); q.x += F.x * 1.5; q.y += F.y * 1.5; pinContact(q); }
      p = q; vel = { x: 0, y: 0 };
    }
    const clock = PL.motion.clock(dt => { step(dt); draw(); });
    const angOf = (x, y) => ((Math.atan2(-(y - geo.cy), x - geo.cx) * 180 / Math.PI) + 360) % 360;
    // When pulleys coincide, separate the tabs only. The rope, the actual
    // pulley and the vector still point at precisely the selected angle.
    const tabs = Array.from({ length: 3 }, () => ({ dx: 0, dy: 0, grabX: 0, grabY: 0 }));
    const grips = [[sA1, "F₁ の滑車で向きを調整"], [sA2, "F₂ の滑車で向きを調整"], [sA3, "F₃ の滑車で釣り合いを探す"]]
      .map(([sl, label], i) => PL.ui.handle(cv, { slider: sl, label,
        onGrab: () => { const t = tabs[i]; t.grabX = t.dx; t.grabY = t.dy; },
        toValue: (x, y) => angOf(x - tabs[i].grabX, y - tabs[i].grabY)
      }));

    function draw() {
      const { ctx, W, H } = cv; cv.clear(); D.bg(cv);
      const narrow = W < 600, areaH = narrow ? H - 116 : H - 36;
      const cx = W / 2, cy = areaH / 2 + (narrow ? 38 : 30);
      const AP = PL.apparatus;
      /* 真實的力桌（俯視）：盤緣夾滑輪，繩子吊砝碼。砝碼的重量就是那一條繩的拉力 */
      const deskG = ctx.createLinearGradient(0, 0, 0, H);
      deskG.addColorStop(0, PL.theme.isLight() ? "#d9b88a" : "#4f3a26"); deskG.addColorStop(1, PL.theme.isLight() ? "#c9a26d" : "#3f2e1e");
      ctx.fillStyle = deskG; ctx.fillRect(0, 0, W, H);
      PL.theme.note(ctx, PL.theme.isLight() ? "#d2ae7c" : "#473422", 0, 0, W, H);
      const f1 = sF1.get(), a1 = sA1.get() * Math.PI / 180, f2 = sF2.get(), a2 = sA2.get() * Math.PI / 180, f3 = sF3.get(), a3 = sA3.get() * Math.PI / 180;
      const R = Math.min(Math.min(W, areaH) * 0.36, Math.min(W, areaH) / 2 - 44), S = Math.min(15, R * .77 / Math.max(7, f3, Math.hypot(f1 * Math.cos(a1) + f2 * Math.cos(a2), f1 * Math.sin(a1) + f2 * Math.sin(a2))));
      geo = { cx, cy, R };
      // 還沒開始：手指按住中心環在正中央，按播放才放手；跑過之後暫停，就直接顯示最後停的位置
      const fresh = clock.t === 0 && !clock.running;
      if (fresh) { p = { x: 0, y: 0 }; vel = { x: 0, y: 0 }; } else if (!clock.running) settle();
      const rx = cx + p.x, ry = cy + p.y;
      cv.state = { x: p.x, y: p.y };
      const pulleyAt = AP.forceTableTop(ctx, cx, cy, R);
      // 三條繩從「環」拉到滑輪（環偏離中心時繩的方向跟著變，這就是恢復力的來源）
      const ropes = [[sA1.get(), f1, "#2f6fd0"], [sA2.get(), f2, "#7a4fd0"], [sA3.get(), f3, "#b0801e"]];
      // 砝碼一律列在盤外。方位很接近時，隱藏盤內向量名以免文字相疊。
      const crowded = ropes.some(([a, f], i) => f * S < 22 || ropes.some(([b], j) =>
        j < i && Math.abs((a - b + 540) % 360 - 180) < 28));
      const grams = f => PL.fmt(f / 9.8 * 1000, 0) + "g";
      ropes.forEach(([deg]) => {
        const a = -deg * Math.PI / 180, px = cx + Math.cos(a) * (R + 6), py = cy + Math.sin(a) * (R + 6);
        const d = Math.hypot(px - rx, py - ry) || 1;
        ctx.strokeStyle = "rgba(90,70,40,0.9)"; ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.moveTo(rx + (px - rx) / d * RING, ry + (py - ry) / d * RING); ctx.lineTo(px, py); ctx.stroke();
      });
      // 器材函式會從盤心畫一段繩到滑輪；盤面內那段改由上面從環畫出，所以把它裁掉
      ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.arc(cx, cy, R - 5, 0, Math.PI * 2, true); ctx.clip("evenodd");
      ropes.forEach(([deg, f, tint]) => pulleyAt(deg, "", tint));
      ctx.restore();
      // Split crowded tabs along a tangent. Sum pairwise displacements
      // so that even 355°, 0° and 5° remain three separate drag targets.
      ropes.forEach(([deg,, color], i) => {
        const a = -deg * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
        let delta = 0, multiple = false;
        for (const [j, [other]] of ropes.entries()) {
          if (i === j) continue;
          const d = (deg - other + 540) % 360 - 180;
          const gap = (R + 24) * Math.abs(d) * Math.PI / 180;
          if (gap < 46) { delta += (Math.sign(d) || Math.sign(i - j)) * (46 - gap) / 2; multiple = true; }
        }
        const px = cx + c * (R + 6), py = cy + s * (R + 6), t = tabs[i];
        t.dx = multiple ? 18 * c + s * delta : 0;
        t.dy = multiple ? 18 * s - c * delta : 0;
        const x = px + t.dx, y = py + t.dy;
        if (multiple) {
          D.line(ctx, px, py, x, y, color, 2.5);
          D.disc(ctx, x, y, 12, { fill: color, stroke: "#fff", width: 1.5 });
          D.text(ctx, String(i + 1), x, y + 5, { size: 13, weight: "700", align: "center", color: "#ffffff" });
        }
        grips[i].place(x, y);
      });
      // 中心銷與中心環
      D.disc(ctx, cx, cy, PIN, { fill: "rgb(60,66,78)" });
      ctx.strokeStyle = "rgb(150,160,176)"; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(rx, ry, RING, 0, Math.PI * 2); ctx.stroke();

      const v1 = { x: f1 * Math.cos(a1), y: -f1 * Math.sin(a1) }, v2 = { x: f2 * Math.cos(a2), y: -f2 * Math.sin(a2) }, rs = { x: v1.x + v2.x, y: v1.y + v2.y };
      const v3 = { x: f3 * Math.cos(a3), y: -f3 * Math.sin(a3) };
      // 盤面是淺色鋁盤（深色主題也一樣），輔助線一律用深色才看得到
      const pale = "rgba(40,50,64,0.38)";
      D.line(ctx, rx + v1.x * S, ry + v1.y * S, rx + rs.x * S, ry + rs.y * S, pale, 1, [4, 4]);
      D.line(ctx, rx + v2.x * S, ry + v2.y * S, rx + rs.x * S, ry + rs.y * S, pale, 1, [4, 4]);
      D.arrow(ctx, rx, ry, rx + v1.x * S, ry + v1.y * S, { color: PL.col("accent-2"), width: 2.4, label: crowded ? "" : "F₁", lx: -v1.x * S * .34 + 6, ly: -v1.y * S * .34 + 12 });
      D.arrow(ctx, rx, ry, rx + v2.x * S, ry + v2.y * S, { color: PL.col("accent-3"), width: 2.4, label: crowded ? "" : "F₂" });
      // 名字寫在箭頭中段旁邊：箭頭尖端剛好是盤面的角度數字
      const beside = (v, side) => { const m = Math.hypot(v.x, v.y) || 1; return { lx: -v.x * S * 0.45 - side * v.y / m * 14, ly: -v.y * S * 0.45 + side * v.x / m * 14 + 4 }; };
      D.arrow(ctx, rx, ry, rx + rs.x * S, ry + rs.y * S, { color: MC(), width: 3 });
      D.arrow(ctx, rx, ry, rx - rs.x * S, ry - rs.y * S, { color: PL.col("warn"), width: 2, dash: [5, 4] });
      D.arrow(ctx, rx, ry, rx + v3.x * S, ry + v3.y * S, Object.assign({ color: "#c98a1c", width: 2.6, label: crowded ? "" : "F₃" }, beside(v3, 1)));
      {
        const top = narrow ? 5 : 35;
        AP.infoCard(ctx, 8, top, narrow ? W - 16 : 100, narrow ? 30 : 66);
        ropes.forEach(([, f, tint], i) => {
          const x = narrow ? 24 + (W - 16) * i / 3 : 18, y = top + (narrow ? 20 : 15 + i * 19);
          D.disc(ctx, x, y - 4, 4, { fill: tint });
          D.text(ctx, ["F₁ ", "F₂ ", "F₃ "][i] + grams(f), x + 9, y, { color: PL.col("text"), size: 11, weight: "700" });
        });
      }
      D.line(ctx, 16, H - 63, 38, H - 63, MC(), 3);
      D.text(ctx, "F₁ + F₂ = " + PL.fmt(Math.hypot(rs.x, rs.y), 2) + " N", 43, H - 59, { color: PL.col("text"), size: 11 });
      D.line(ctx, 16, H - 45, 38, H - 45, PL.col("warn"), 2, [4, 3]);
      D.text(ctx, "つり合わせる力", 43, H - 41, { color: PL.col("text"), size: 11 });
      const mag = Math.hypot(rs.x, rs.y), ang = (Math.atan2(-rs.y, rs.x) * 180 / Math.PI + 360) % 360;
      const net = Math.hypot(rs.x + v3.x, rs.y + v3.y), netAng = (Math.atan2(-(rs.y + v3.y), rs.x + v3.x) * 180 / Math.PI + 360) % 360;
      // 判讀看的是環本身：碰到中心銷＝三力不平衡（實驗上就是這樣判斷的）
      const touching = Math.hypot(p.x, p.y) > CLR - 0.6;
      D.text(ctx, "3力の合力 " + PL.fmt(net, 2) + " N", W - 14, H - 38, { color: PL.col("text"), size: 12, weight: "700", align: "right" });
      const msg = fresh ? "再生で中央の輪を放す"
        : touching ? (W < 560 ? "3 力がつり合っていない：輪が中心のピンに当たっている" : "輪は " + PL.fmt(netAng, 0) + "° の向きに引かれて中心のピンに当たっている：3 力はつり合っていない（ΣF = " + PL.fmt(net, 2) + " N）")
        : net > .08 ? "リングの中心がどの方向へずれるか観察しよう。" : "輪はピンにふれずにまん中で止まっている：3 力はつり合っている";
      D.text(ctx, msg, 16, W < 600 ? H - 8 : 24, { color: PL.col(touching && !fresh ? "danger" : "text"), size: 12, weight: "700" });      // 手機上寫在下面，不蓋住左上的砝碼
      rMag.set(mag, 2); rAng.set(mag < 1e-9 ? "—" : ang, 0); rEq.set(mag < 1e-9 ? "—" : (ang + 180) % 360, 0); rNet.set(net, 2);
    }
    cv.onResize(() => draw()); draw();
    return { stop() { clock.stop(); cv.destroy(); }, rerender: () => draw(), teacherFrame() { clock.reset(); draw(); } };
  }});

  /* 虎克定律與彈簧 */
  PL.register("hookes-law", { build(root) {
    const L = PL.ui.layout(root, { chrome: "quiet" });
    const cv = PL.canvas.create(L.canvasWrap, 0.72, undefined, { minH: 310 });
    const sM = PL.ui.slider(L.controls, { label: "つるす質量 m", min: 0, max: 5, step: 0.5, value: 2, unit: "kg", digits: 1, onInput: () => draw() });
    const sK = PL.ui.slider(L.controls, { label: "ばね定数 k", min: 20, max: 200, step: 10, value: 100, unit: "N/m", digits: 0, onInput: () => draw() });
    PL.ui.note(L.controls, "のび x = mg/k。F–x グラフは原点を通る直線で、傾きが k です。再生中におもりを変えると、ばねは上下に振動してから新しいつり合いの位置で止まります。おもりを直接下に引いてはなすこともできます。");
    const rX = PL.ui.readout(L.readouts, { label: "のび x", unit: "cm" });
    const rF = PL.ui.readout(L.readouts, { label: "引く力 F=mg", unit: "N" });
    const rK = PL.ui.readout(L.readouts, { label: "ばね定数 k", unit: "N/m" });
    /*
     * 砝碼的實際伸長量 y 照 m·y'' = mg − k·y − b·y' 演化（b 為空氣與彈簧內摩擦）。
     * 平衡位置 mg/k 是讀數；畫面上的砝碼要先振盪一陣子才停在那裡——
     * 「平衡」是運動停下來的結果，不是一開始就在那裡。
     */
    let y = 2 * 9.8 / 100, vy = 0, grabbed = false, geo = { topY: 44, natural: 66, cx: 0 };
    let pxPerM = 320, fromBalance = false;
    const clock = PL.motion.clock(dt => { step(dt); draw(); });
    function step(dt) {
      const m = Math.max(sM.get(), 0.05), k = sK.get(), eq = sM.get() * 9.8 / k;
      if (grabbed || !dt) return;
      // 平衡特寫後直接播放或單步，從放手重看。手動拉過砝碼時沿用手的位置。
      if (fromBalance) { fromBalance = false; y = vy = 0; clock.seek(dt); }
      if (!sM.get()) { y = 0; vy = 0; return; }
      let left = Math.min(dt, 0.1);
      while (left > 1e-6) {
        const h = Math.min(left, 1 / 240);
        const acc = (m * 9.8 - k * y) / m - 0.9 * vy;
        vy += acc * h; y += vy * h; left -= h;
      }
      if (sM.get() === 0 && Math.abs(y) < 1e-4) { y = eq; vy = 0; }
    }
    const grip = PL.ui.handle(cv, { label: "おもり（下に引いてからはなす）",
      onDrag: (x, py) => {
        grabbed = true; vy = 0;
        y = PL.clamp((py - 18 - geo.topY - geo.natural) / pxPerM, 0, (cv.H - 190) / pxPerM);      // 把手在砝碼中間，比彈簧下端低 18 px
        draw();
      },
      onRelease: () => { grabbed = false; if (!clock.running) clock.start(); } });
    function draw() {
      const { ctx, W, H } = cv; cv.clear(); D.bg(cv);
      const A = PL.apparatus;
      const m = sM.get(), k = sK.get(), F = m * 9.8, x = F / k;
      // 還沒開始（t = 0）：手托著砝碼停在彈簧原長，按播放才放手。
      const fresh = clock.t === 0 && !clock.running;
      if (fresh || grabbed || Math.abs(y - x) > 1e-8) fromBalance = false;
      if ((fresh && !grabbed) || !m) { y = 0; vy = 0; }
      pxPerM = Math.min(320, (H - 190) / Math.max(.25, 2 * x));
      const topY = 44, cx = Math.max(81, W * 0.25), natural = 66, ext = PL.clamp(y * pxPerM, 0, H - 190);
      geo = { topY, natural, cx };
      const baseY = H - 26;

      /* 鐵架 + 橫桿：彈簧是掛在實驗架上的，不是憑空吊著 */
      A.benchTop(ctx, W, H, baseY - 6);
      A.standRod(ctx, cx - 78, baseY, topY - 24);
      A.crossArm(ctx, cx - 78, topY - 6, cx);

      // 對照用的刻度尺，讓「伸長量」是量出來的
      const pxPerCm = pxPerM / 100;
      const rulerX = Math.min(cx + 52, W * .58 - 56), startY = topY + natural;
      D.text(ctx, "cm", rulerX + 15, startY - 8, { color: PL.col("text"), size: 11, align: "center", weight: "700" });
      // 桿長大時依每公分像素調整標號間距，保留三位數公分的字寬。
      const gap = [1, 2, 5, 10, 20, 50, 100].find(v => v * pxPerCm >= 18) || 200;
      ctx.save(); ctx.fillStyle = "rgb(244,231,194)"; ctx.fillRect(rulerX, startY, 30, baseY - 12 - startY);
      ctx.fillStyle = "#402f18"; ctx.font = "10px system-ui"; ctx.textAlign = "left";
      for (let i = 0; i * gap * pxPerCm / 5 < baseY - 12 - startY; i++) {
        const yy = startY + i * gap * pxPerCm / 5;
        ctx.fillRect(rulerX, yy, i % 5 ? 4 : 8, 1);
        if (!(i % 5) && yy < baseY - 17) ctx.fillText(String(i * gap / 5), rulerX + 10, yy + (i ? 3 : 9));
      }
      ctx.restore();

      // 平衡位置的虛線：砝碼最後會停在這裡
      const eqY = topY + natural + x * pxPerM;
      cv.state = { x, y };
      D.line(ctx, cx - 40, eqY, cx + 50, eqY, PL.theme.pale(0.45), 1, [4, 4]);
      D.text(ctx, "平衡点", cx - 26, eqY + 4, { color: PL.col("text-faint"), size: 10, align: "right" });

      D.spring(ctx, cx, topY, cx, topY + natural + ext, 10, 11, MC());
      if (m) {
        A.weight(ctx, cx, topY + natural + ext, 44, 36, m + " kg");
        grip.place(cx, topY + natural + ext + 18);
      } else grip.hide();
      if (fresh && m > 0) D.text(ctx, "手でおもりを支えている · 再生を押すと手をはなす", 12, 16, { color: PL.col("text-dim"), size: 11 });      // 寫在砝碼旁邊會蓋住尺、又被圖表切掉

      // 伸長量標註
      D.line(ctx, cx + 34, topY + natural, cx + 34, topY + natural + ext, PL.col("accent-2"), 2);
      D.line(ctx, cx + 28, topY + natural, cx + 40, topY + natural, PL.col("accent-2"), 1.4);
      D.line(ctx, cx + 28, topY + natural + ext, cx + 40, topY + natural + ext, PL.col("accent-2"), 1.4);
      D.text(ctx, "x", cx + 28, topY + natural - 8, { color: PL.col("accent-2"), size: 12, weight: "700" });
      const bx = W * (W < 530 ? .59 : .52), by = 30, bw = W - bx - 20, bh = H - 60;
      const fMax = Math.max(60, Math.ceil(F * 2 / 20) * 20);      // 放手後最多伸長到平衡的兩倍，這樣點不會跑出圖
      const xMax = Math.max(.6, 2 * x);
      const g = PL.graph(cv, { x: bx, y: by, w: bw, h: bh }, { x0: 0, x1: xMax, y0: 0, y1: fMax });
      g.frame({ title: "F – x（傾き = k）", xlabel: "x (m)", ylabel: "F (N)" }); g.grid(4, 4);
      g.fn(xx => k * xx, { color: MC(), width: 2.2 });
      // 彈力 k·y 隨振盪在直線上來回滑動；停下來時落在 F = mg 那一點
      if (m) {
        g.hline(F, { color: PL.col("text-dim"), width: 1, dash: [4, 3] });
        g.dot(x, F, { color: PL.col("warn") });
        g.label(x, F, "mg", { color: PL.col("warn"), size: 11, dx: 9, dy: -5 });
      }
      const on = Math.min(1, xMax / Math.max(y, 1e-6), fMax / Math.max(k * y, 1e-6));      // 拉過頭就停在線的盡頭，不離開直線
      if (m && Math.abs(y - x) < .0001) {
        D.line(ctx, g.X(x), g.Y(0), g.X(x), g.Y(F), PL.col("accent-2"), 1.6, [4, 3]);
        D.text(ctx, "x = " + PL.fmt(x * 100, 1) + " cm", cx, baseY - 8, { align: "center", weight: "700", size: 12, color: PL.col("accent-2") });
      }
      g.dot(y * on, k * y * on, { color: PL.col("accent-2"), glow: PL.col("accent-2") });
      rX.set(x * 100, 1); rF.set(F, 1); rK.set(k, 0);
    }
    // 教師比較的是振動消退後的靜力平衡。時鐘歸零時 draw 仍回到原長。
    function teacherFrame() {
      clock.seek(30); fromBalance = true;
      y = sM.get() * 9.8 / sK.get(); vy = 0;
      draw();
    }
    cv.onResize(draw); draw();
    return { stop() { clock.stop(); cv.destroy(); }, rerender: draw, teacherFrame };
  }});
})();
