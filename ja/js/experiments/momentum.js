/* 模組三 · 動量與碰撞 */
(function () {
  "use strict";
  const PL = window.PhysicsLab, D = PL.draw;
  const MC = () => PL.col("m-color", "#ba68c8");
  const CB = "#7ec7ff";
  /* 兩台滑車的初速把手：抓箭頭尖端左右拖。只在「剛重設、還沒開動」時出現——
     拖的是初始條件，跑到一半改的話滑車會瞬間跳回起點，手就抓不住了 */
  function arrowGrips(cv, su1, su2, unit) {
    const g = { x1: 0, x2: 0, k1: 8, k2: 8 };
    g.h1 = PL.ui.handle(cv, { slider: su1, label: "m₁ の初速度 u₁（ドラッグ：" + unit + "矢印）", toValue: x => (x - g.x1) / g.k1 });
    g.h2 = PL.ui.handle(cv, { slider: su2, label: "m₂ の初速度 u₂（ドラッグ：" + unit + "矢印）", toValue: x => (x - g.x2) / g.k2 });
    g.place = (show, y, x1, x2, k1, k2) => {
      Object.assign(g, { x1, x2, k1, k2 });
      if (show) { g.h1.place(x1 + su1.get() * k1, y); g.h2.place(x2 + su2.get() * k2, y); } else { g.h1.hide(); g.h2.hide(); }
    };
    return g;
  }

  /* 一維碰撞 */
  PL.register("collision", { build(root) {
    const L = PL.ui.layout(root, { controls: "bottom", chrome: "quiet" });
    const cv = PL.canvas.create(L.canvasWrap, 0.5);
    const TR = 24; // 軌道長 m
    let x1, x2, v1, v2, collided;
    const sm1 = PL.ui.slider(L.controls, { label: "質量 m₁", min: 1, max: 6, step: 0.5, value: 2, unit: "kg", digits: 1, onInput: reset });
    const sm2 = PL.ui.slider(L.controls, { label: "質量 m₂", min: 1, max: 6, step: 0.5, value: 3, unit: "kg", digits: 1, onInput: reset });
    const su1 = PL.ui.slider(L.controls, { label: "初速度 u₁", min: 0, max: 8, step: 0.5, value: 5, unit: "m/s", digits: 1, onInput: reset });
    const su2 = PL.ui.slider(L.controls, { label: "初速度 u₂", min: -8, max: 0, step: 0.5, value: -2, unit: "m/s", digits: 1, onInput: reset });
    const se = PL.ui.slider(L.controls, { label: "はね返り係数 e", min: 0, max: 1, step: 0.05, value: 1, unit: "", digits: 2, onInput: reset });
    const row = PL.ui.buttonRow(L.controls);
    /* 播放／暫停由引擎的傳輸列統一提供（還附單步與速度），實驗不再自備，避免兩個開關互相打架。 */
    PL.ui.button(row, "リセット", reset);
    const rP = PL.ui.readout(L.readouts, { label: "運動量の合計 p", unit: "kg·m/s" });
    const rK = PL.ui.readout(L.readouts, { label: "運動エネルギーの合計 K", unit: "J" });
    const rStat = PL.ui.readout(L.readouts, { label: "衝突の種類" });
    let fresh = true;
    function reset() { x1 = 6; x2 = 17; v1 = su1.get(); v2 = su2.get(); collided = false; fresh = true; }
    reset();
    const grips = arrowGrips(cv, su1, su2, "速さ");
    function draw() {
      const { ctx, W, H } = cv; cv.clear(); D.bg(cv);
      const AP = PL.apparatus;
      const gy = H - 46, sc = (W - 60) / TR, ox = 30;
      // 氣墊軌道：兩台滑車浮在軌道上對撞（幾乎沒有摩擦），車身寬度隨質量
      AP.benchTop(ctx, W, H, gy + 30);
      AP.airTrack(ctx, ox - 8, W - 38, gy);
      const w1 = 40 + sm1.get() * 7, w2 = 40 + sm2.get() * 7;
      const p = sm1.get() * v1 + sm2.get() * v2, K = 0.5 * sm1.get() * v1 * v1 + 0.5 * sm2.get() * v2 * v2;
      // 緩衝器種類就是恢復係數：彈簧撞針（e≈1）、橡皮筋（中間）、黏土（e≈0，碰後黏在一起）
      const e = se.get(), bumper = e >= 0.9 ? "spring" : e <= 0.1 ? "clay" : "rubber";
      AP.glider(ctx, ox + x1 * sc, gy, w1, 34, { tint: "#b48ad6", label: "m₁", bumperSide: 1, bumper });
      AP.glider(ctx, ox + x2 * sc, gy, w2, 34, { tint: "#7ec7ff", label: "m₂", bumperSide: -1, bumper });
      D.text(ctx, bumper === "spring" ? "緩衝器：ばねのついた針" : bumper === "clay" ? "緩衝器：粘土（くっつく）" : "緩衝器：輪ゴム",
        W - 44, 26, { color: PL.col("text-dim"), size: 10.5, align: "right", weight: "700" });
      D.arrow(ctx, ox + x1 * sc, gy - 66, ox + x1 * sc + v1 * 8, gy - 66, { color: "#fff", width: 2.2, label: PL.fmt(v1, 1) + " m/s" });
      D.arrow(ctx, ox + x2 * sc, gy - 66, ox + x2 * sc + v2 * 8, gy - 66, { color: "#fff", width: 2.2, label: PL.fmt(v2, 1) + " m/s" });
      grips.place(fresh && !anim.running, gy - 66, ox + x1 * sc, ox + x2 * sc, 8, 8);
      rP.set(p, 1); rK.set(K, 1);
      rStat.set(se.get() >= 0.99 ? "弾性衝突" : se.get() <= 0.01 ? "完全非弾性" : "非弾性衝突");
    }
    const anim = PL.loop(dt => {
      if (dt) {
        x1 += v1 * dt; x2 += v2 * dt; fresh = false;
        const m1 = sm1.get(), m2 = sm2.get(), e = se.get(), gap = (40 + m1 * 7 + 40 + m2 * 7) / 2 / ((cv.W - 60) / TR);
        if (!collided && x2 - x1 <= gap && (v1 - v2) > 0) {
          const nv1 = (m1 * v1 + m2 * v2 - m2 * e * (v1 - v2)) / (m1 + m2);
          const nv2 = (m1 * v1 + m2 * v2 + m1 * e * (v1 - v2)) / (m1 + m2);
          v1 = nv1; v2 = nv2; collided = true;
        }
        if (x1 < 1 || x2 > TR - 1 || x1 > TR || x2 < 0) reset();
      }
      draw();
    });
    cv.onResize(draw); anim.start();
    return { stop() { anim.stop(); cv.destroy(); }, rerender: draw };
  }});

  /* 動量守恆（動量向量與長條） */
  PL.register("momentum-cons", { build(root) {
    const L = PL.ui.layout(root, { chrome: "quiet" });
    const cv = PL.canvas.create(L.canvasWrap, 0.6);
    const TR = 24; let x1, x2, v1, v2, collided;
    const sm1 = PL.ui.slider(L.controls, { label: "質量 m₁", min: 1, max: 6, step: 0.5, value: 4, unit: "kg", digits: 1, onInput: reset });
    const sm2 = PL.ui.slider(L.controls, { label: "質量 m₂", min: 1, max: 6, step: 0.5, value: 2, unit: "kg", digits: 1, onInput: reset });
    const su1 = PL.ui.slider(L.controls, { label: "初速度 u₁", min: 0, max: 8, step: 0.5, value: 4, unit: "m/s", digits: 1, onInput: reset });
    const su2 = PL.ui.slider(L.controls, { label: "初速度 u₂", min: -8, max: 0, step: 0.5, value: -3, unit: "m/s", digits: 1, onInput: reset });
    PL.ui.note(L.controls, "ここは完全非弾性衝突です（衝突のあと一体になる）。運動量の合計は変わりませんが、運動エネルギーの合計は減ることに注意します。");
    const row = PL.ui.buttonRow(L.controls);
    PL.ui.button(row, "リセット", reset, { primary: true });
    const rP = PL.ui.readout(L.readouts, { label: "運動量の合計 p", unit: "kg·m/s" });
    const rK = PL.ui.readout(L.readouts, { label: "運動エネルギーの合計 K", unit: "J" });
    let fresh = true, rp = null;
    function start0() { x1 = 5; x2 = 18; v1 = su1.get(); v2 = su2.get(); collided = false; fresh = true; }
    function reset() { start0(); if (rp) rp.clear(); }
    reset();
    const grips = arrowGrips(cv, su1, su2, "運動量");
    function draw() {
      const { ctx, W, H } = cv; cv.clear(); D.bg(cv);
      const gy = 120, sc = (W - 60) / TR, ox = 30;
      const AP = PL.apparatus;
      ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, gy + 34); ctx.clip();
      AP.labRoom(ctx, W, gy + 34, gy + 30, { bench: "wood" });
      ctx.restore();
      AP.airTrack(ctx, ox - 8, W - 38, gy, { hose: false });
      const m1 = sm1.get(), m2 = sm2.get(), p = m1 * v1 + m2 * v2, K = 0.5 * m1 * v1 * v1 + 0.5 * m2 * v2 * v2;
      const w1 = 36 + m1 * 6, w2 = 36 + m2 * 6;
      // 完全非彈性：兩台滑車相對的一面貼著黏土，一碰就黏在一起
      AP.glider(ctx, ox + x1 * sc, gy, w1, 30, { tint: "#b48ad6", label: "m₁", bumperSide: 1, bumper: "clay" });
      if (rp) rp.mark(ox + x1 * sc, gy - 15);
      AP.glider(ctx, ox + x2 * sc, gy, w2, 30, { tint: "#7ec7ff", label: "m₂", bumperSide: -1, bumper: "clay" });
      D.arrow(ctx, ox + x1 * sc, gy - 56, ox + x1 * sc + m1 * v1 * 3, gy - 56, { color: MC(), width: 3, label: "p₁" });
      D.arrow(ctx, ox + x2 * sc, gy - 56, ox + x2 * sc + m2 * v2 * 3, gy - 56, { color: CB, width: 3, label: "p₂" });
      grips.place(fresh && !anim.running, gy - 56, ox + x1 * sc, ox + x2 * sc, 3 * m1, 3 * m2);
      // 長條：p1, p2, 總p, 總K
      const bx = 40, by = gy + 46, bw = W - 80, bh = H - by - 20;
      D.text(ctx, "運動量の合計 p = " + PL.fmt(p, 1) + " kg·m/s（保存）", bx, by + 6, { color: MC(), size: 12 });
      D.text(ctx, "運動エネルギーの合計 K = " + PL.fmt(K, 1) + " J（衝突のあと減る）", bx, by + 26, { color: PL.col("warn"), size: 12 });
      const drawBar = (label, val, max, y, c) => {
        D.text(ctx, label, bx, y - 3, { color: PL.col("text-dim"), size: 10 });
        D.rect(ctx, bx + 46, y - 12, bw - 60, 12, { fill: "rgba(255,255,255,0.05)", r: 4 });
        D.rect(ctx, bx + 46, y - 12, (bw - 60) * PL.clamp(Math.abs(val) / max, 0, 1), 12, { fill: c, r: 4 });
      };
      drawBar("p₁", m1 * v1, 40, by + 60, MC());
      drawBar("p₂", m2 * v2, 40, by + 84, CB);
      drawBar("Σp", p, 40, by + 108, PL.col("ok"));
      rP.set(p, 1); rK.set(K, 1);
    }
    const anim = PL.loop(dt => {
      if (dt) {
        x1 += v1 * dt; x2 += v2 * dt; fresh = false;
        const m1 = sm1.get(), m2 = sm2.get(), gap = (36 + m1 * 6 + 36 + m2 * 6) / 2 / ((cv.W - 60) / TR);
        if (!collided && x2 - x1 <= gap && (v1 - v2) > 0) { const vf = (m1 * v1 + m2 * v2) / (m1 + m2); v1 = v2 = vf; collided = true; }
        if (x1 < 1 || x2 > TR - 1) rp.end();         // 滑到氣墊軌道盡頭就停，不自己重來
      }
      draw();
    });
    rp = PL.motion.replay(cv, { loop: anim, label: "台車 m₁（始点にもどすとやり直し）",
      snapshot: () => ({ x1, x2, v1, v2, collided, fresh }),
      restore: q => { ({ x1, x2, v1, v2, collided, fresh } = q); },
      reset: start0, redraw: draw });
    cv.onResize(draw); anim.start();
    return { stop() { anim.stop(); cv.destroy(); }, rerender: draw };
  }});

  /* 衝量與動量定理 */
  PL.register("impulse", { build(root) {
    const L = PL.ui.layout(root, { chrome: "quiet" });
    const cv = PL.canvas.create(L.canvasWrap, 0.62);
    let t = 0, v = 0, x = 0, rp = null;
    const reset = () => { t = 0; v = 0; x = 0; if (rp) rp.clear(); };
    const sF = PL.ui.slider(L.controls, { label: "加える力 F", min: 1, max: 20, step: 0.5, value: 8, unit: "N", digits: 1, onInput: reset });
    const sDt = PL.ui.slider(L.controls, { label: "力がはたらく時間 Δt", min: 0.2, max: 3, step: 0.1, value: 1.2, unit: "s", digits: 1, onInput: reset });
    const sM = PL.ui.slider(L.controls, { label: "質量 m", min: 0.5, max: 6, step: 0.5, value: 2, unit: "kg", digits: 1, onInput: reset });
    const row = PL.ui.buttonRow(L.controls);
    PL.ui.button(row, "力積を加える", () => { reset(); anim.start(); }, { primary: true });
    PL.ui.button(row, "リセット", reset);
    const rJ = PL.ui.readout(L.readouts, { label: "力積 J=FΔt", unit: "N·s" });
    const rDv = PL.ui.readout(L.readouts, { label: "速度の変化 Δv", unit: "m/s" });
    const rV = PL.ui.readout(L.readouts, { label: "いまの速度", unit: "m/s" });
    // 推之前拖風扇推力箭頭改 F（5 px/N）；施力後收起，改了等於重做一次
    let iX0 = 0;
    const grip = PL.ui.handle(cv, { slider: sF, label: "扇風機の推力 F（矢印をドラッグ）", toValue: x => (x - iX0) / 5 });
    function draw() {
      const { ctx, W, H } = cv; cv.clear(); D.bg(cv);
      const F = sF.get(), Dt = sDt.get(), m = sM.get(), J = F * Dt;
      const gy = 128;
      const AP = PL.apparatus;
      ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, gy + 22); ctx.clip();
      AP.labRoom(ctx, W, gy + 22, gy, { bench: "wood" });
      ctx.restore();
      const sc = (W - 120) / 20, px = 60 + Math.min(x, 20) * sc;
      // 風扇車：風扇只在 Δt 內轉動，推力就是 F——「力作用多久」看得見
      const pushing = t < Dt && t > 0;
      AP.fanCart(ctx, px, gy, 70, 28, t, pushing);
      if (rp) rp.mark(px, gy - 14);
      D.text(ctx, m + " kg", px + 14, gy - 50, { color: PL.col("text"), size: 10.5, weight: "700" });
      if (t < Dt) D.arrow(ctx, px + 38, gy - 16, px + 38 + F * 5, gy - 16, { color: PL.col("accent-2"), width: 2.4, label: "F" });
      else if (v > 0) D.arrow(ctx, px + 38, gy - 16, px + 38 + v * 5, gy - 16, { color: "#fff", width: 2, label: "v" });
      iX0 = px + 38; if (t === 0) grip.place(px + 38 + F * 5, gy - 16); else grip.hide();
      // F–t 圖，面積=衝量
      const bx = 40, by = gy + 40, bw = W - 80, bh = H - by - 20;
      const g = PL.graph(cv, { x: bx, y: by, w: bw, h: bh }, { x0: 0, x1: Math.max(3, sDt.get() + 0.5), y0: 0, y1: 22 });
      g.frame({ title: "F – t（面積＝力積＝Δp）", xlabel: "t (s)", ylabel: "F (N)" }); g.grid(6, 4);
      g.area([[0, F], [Dt, F]], { fill: "rgba(186,104,204,0.22)" });
      g.curve([[0, 0], [0, F], [Dt, F], [Dt, 0]], { color: MC(), width: 2 });
      g.vline(Math.min(t, g.dom.x1), { color: PL.col("accent-2"), dash: [4, 3] });
      rJ.set(J, 1); rDv.set(J / m, 2); rV.set(v, 2);
    }
    const anim = PL.loop(dt => { if (dt) { const F = sF.get(), Dt = sDt.get(), m = sM.get(); if (t < Dt) v += F / m * dt; t += dt; x += v * dt; if (x >= 20) { x = 20; rp.end(); } else if (t > Dt + 3) rp.end(); } draw(); });
    // 滑到軌道盡頭或滑行 3 秒後就停；把車拖回起點（或再按「施加衝量」）重來
    rp = PL.motion.replay(cv, { loop: anim, label: "扇風機つきの台車（始点にもどすとやり直し）",
      snapshot: () => ({ t, v, x }), restore: q => { t = q.t; v = q.v; x = q.x; },
      reset: () => { t = 0; v = 0; x = 0; }, redraw: draw });
    cv.onResize(draw); draw();
    return { stop() { anim.stop(); cv.destroy(); }, rerender: draw };
  }});

  /* 二維碰撞 */
  PL.register("collision2d", { build(root) {
    const L = PL.ui.layout(root, { chrome: "quiet" });
    const cv = PL.canvas.create(L.canvasWrap, 0.66);
    let p1, p2, done, rp = null;
    const sB = PL.ui.slider(L.controls, { label: "衝突パラメータ b", min: -1, max: 1, step: 0.05, value: 0.4, unit: "×R", digits: 2, onInput: reset });
    const sMr = PL.ui.slider(L.controls, { label: "質量比 m₂/m₁", min: 0.3, max: 3, step: 0.1, value: 1, unit: "", digits: 1, onInput: reset });
    const row = PL.ui.buttonRow(L.controls);
    PL.ui.button(row, "発射", reset, { primary: true, trigger: true });
    PL.ui.note(L.controls, "同じ質量どうしの弾性衝突では、衝突後の 2 つの球の速度の向きはちょうど 90° になります（ビリヤード台でのきまり）。");
    const rA1 = PL.ui.readout(L.readouts, { label: "球 1 の散乱角", unit: "°" });
    const rA2 = PL.ui.readout(L.readouts, { label: "球 2 の散乱角", unit: "°" });
    const rAng = PL.ui.readout(L.readouts, { label: "なす角", unit: "°" });
    const R = 22, m1 = 1;
    /*
     * 球 2 的半徑跟著質量比走：同樣材質下 m ∝ r³，所以 r ∝ m^(1/3)。
     * 原本兩球永遠一樣大，於是「質量比」這支滑桿在發射前完全看不出效果——
     * 學生沒有任何線索知道自己正在改的是哪一顆球。
     * 半徑同時也是碰撞判定用的量，所以改了之後瞄準參數的意義仍然一致。
     */
    function reset() {
      const mr = sMr.get(), b = sB.get() * (R * 2);
      p1 = { x: -200, y: b, vx: 130, vy: 0, m: m1, r: R, c: MC() };
      p2 = { x: 0, y: 0, vx: 0, vy: 0, m: mr, r: R * Math.cbrt(mr), c: CB };
      done = false;
      if (rp) rp.clear();
    }
    reset();
    let oY = 0;
    const grip = PL.ui.handle(cv, { slider: sB, label: "白い球（上下に引いて衝突パラメータ b を変える）", toValue: (x, y) => (y - oY) / (2 * R) });
    function draw() {
      const { ctx, W, H } = cv; cv.clear(); D.bg(cv);
      const ox = W * 0.5, oy = H * 0.5;
      const AP = PL.apparatus;
      /* 撞球檯：白球（球 1）去撞號碼球（球 2），球 2 越重畫得越大 */
      AP.labRoom(ctx, W, H, H + 1, { bench: "none", panels: false });
      AP.billiardTable(ctx, 8, 8, W - 16, H - 16);
      D.line(ctx, 30, oy, W - 30, oy, "rgba(255,255,255,0.18)", 1, [4, 4]);
      AP.poolBall(ctx, ox + p2.x, oy + p2.y, p2.r, "#d9463b", 3);
      AP.poolBall(ctx, ox + p1.x, oy + p1.y, p1.r, "#f4f2ea", null);
      if (rp) rp.mark(ox + p1.x, oy + p1.y);
      // 發射前抓白球上下移改瞄準參數 b（偏離中線的距離 ÷ 2R）；打完停下後在起點留一顆淡白球，拖它就重擺下一球
      oY = oy;
      const sx0 = ox - 200, sy0 = oy + sB.get() * 2 * R, fresh = p1.x === -200;
      if (sx0 > 24 && (fresh || !anim.running)) {
        if (!fresh) { ctx.save(); ctx.globalAlpha = 0.35; AP.poolBall(ctx, sx0, sy0, R, "#f4f2ea", null); ctx.restore(); }
        grip.place(sx0, sy0);
      } else grip.hide();
      [p1, p2].forEach(o => { const sp = Math.hypot(o.vx, o.vy); if (sp > 1) D.arrow(ctx, ox + o.x, oy + o.y, ox + o.x + o.vx * 0.3, oy + o.y + o.vy * 0.3, { color: "#fff", width: 2 }); });
      const a1 = Math.atan2(-p1.vy, p1.vx) * 180 / Math.PI, a2 = Math.atan2(-p2.vy, p2.vx) * 180 / Math.PI;
      rA1.set(done ? a1 : 0, 1); rA2.set(done ? a2 : 0, 1); rAng.set(done ? Math.abs(a1 - a2) : 0, 1);
    }
    const anim = PL.loop(dt => {
      if (dt) {
        const d = Math.hypot(p2.x - p1.x, p2.y - p1.y);
        if (!done && d <= p1.r + p2.r) {
          const nx = (p2.x - p1.x) / d, ny = (p2.y - p1.y) / d;
          const v1n = p1.vx * nx + p1.vy * ny, v2n = p2.vx * nx + p2.vy * ny;
          const M = p1.m + p2.m;
          const v1nA = (v1n * (p1.m - p2.m) + 2 * p2.m * v2n) / M;
          const v2nA = (v2n * (p2.m - p1.m) + 2 * p1.m * v1n) / M;
          p1.vx += (v1nA - v1n) * nx; p1.vy += (v1nA - v1n) * ny;
          p2.vx += (v2nA - v2n) * nx; p2.vy += (v2nA - v2n) * ny;
          done = true;
        }
        p1.x += p1.vx * dt; p1.y += p1.vy * dt; p2.x += p2.vx * dt; p2.y += p2.vy * dt;
        if (Math.abs(p1.x) > cv.W || Math.abs(p2.x) > cv.W) rp.end();   // 兩球飛出檯面就停
      }
      draw();
    });
    rp = PL.motion.replay(cv, { loop: anim, label: "白い球（始点にもどすとまた打てる）",
      snapshot: () => ({ a: Object.assign({}, p1), b: Object.assign({}, p2), done }),
      restore: q => { p1 = Object.assign({}, q.a); p2 = Object.assign({}, q.b); done = q.done; },
      reset: () => { const keep = rp; rp = null; reset(); rp = keep; }, redraw: draw });
    cv.onResize(draw); anim.start();
    return { stop() { anim.stop(); cv.destroy(); }, rerender: draw };
  }});

  /* 反衝與爆炸 */
  PL.register("recoil", { build(root) {
    const L = PL.ui.layout(root, { controls: "bottom", chrome: "quiet" });
    const cv = PL.canvas.create(L.canvasWrap, 0.5);
    let x1, x2, v1, v2, fired, age = 0, rp = null;
    const sM1 = PL.ui.slider(L.controls, { label: "砲身の質量 M", min: 4, max: 30, step: 1, value: 16, unit: "kg", digits: 0, onInput: reset });
    const sM2 = PL.ui.slider(L.controls, { label: "砲弾の質量 m", min: 0.5, max: 6, step: 0.5, value: 2, unit: "kg", digits: 1, onInput: reset });
    const sE = PL.ui.slider(L.controls, { label: "爆発で出す（砲弾の速さ）", min: 4, max: 20, step: 1, value: 12, unit: "m/s", digits: 0, onInput: reset });
    const row = PL.ui.buttonRow(L.controls);
    PL.ui.button(row, "発射", () => { reset(); fired = true; anim.start(); }, { primary: true, trigger: true });
    PL.ui.button(row, "リセット", reset);
    const rV1 = PL.ui.readout(L.readouts, { label: "砲身の反動 V", unit: "m/s" });
    const rV2 = PL.ui.readout(L.readouts, { label: "砲弾の速さ v", unit: "m/s" });
    const rP = PL.ui.readout(L.readouts, { label: "運動量の合計 p", unit: "kg·m/s" });
    function reset() { x1 = 0; x2 = 0; v1 = 0; v2 = 0; fired = false; age = 0; if (rp) rp.clear(); }
    reset();
    // 發射前拖「預期砲彈」箭頭尖端改爆炸釋放的砲彈速度（6 px 代表 1 m/s）
    let rX0 = 0;
    const grip = PL.ui.handle(cv, { slider: sE, label: "砲弾の速さ（矢印をドラッグ）", toValue: x => (x - rX0) / 6 });
    function draw() {
      const { ctx, W, H } = cv; cv.clear(); D.bg(cv);
      const AP = PL.apparatus;
      const gy = H - 46, cx = W * 0.42;
      AP.benchTop(ctx, W, H, gy + 10);
      AP.steel(ctx, 20, gy, W - 40, 8, -6);
      const M = sM1.get(), m = sM2.get();
      if (fired && v2 === 0) { v2 = sE.get(); v1 = -m * v2 / M; }
      // 大砲放在軌道上、輪子可以自由滾：開砲時整台往後退
      const cs = 1.25 + M / 30 * 0.9, pivotY = gy - AP.cannonWheelDrop(cs), barrel = 58 * cs;
      // 右端的沙箱接住砲彈；左端的彈簧擋板緩衝後座
      const sbx = W - 70;
      AP.woodBlock(ctx, sbx, gy, 70, 44, 0);
      ctx.fillStyle = "rgb(218,190,130)"; ctx.fillRect(sbx - 31, gy - 44, 62, 8);
      D.text(ctx, "砂箱", sbx, gy - 50, { color: PL.col("text-dim"), size: 10, align: "center" });
      AP.steel(ctx, 26, gy - 36, 8, 36, 0);
      D.spring(ctx, 34, gy - 18, 70, gy - 18, 4, 5, "#9aa8b8");
      const ballR = 5 + m * 1.3;
      AP.sportBall(ctx, cx + barrel - ballR + x2 * 30, pivotY, ballR, "cannonball", x2);
      if (rp && fired) rp.mark(cx + barrel - ballR + x2 * 30, pivotY);
      AP.cannon(ctx, cx + x1 * 30, pivotY, 0, { s: cs, fired: fired ? age : null, roll: x1 * 30 / (12 * cs) });
      D.text(ctx, "M = " + M + " kg", cx + x1 * 30 - 10, gy + 26, { color: PL.col("text-dim"), size: 11, align: "center", weight: "700" });
      /*
       * 「爆炸釋放（砲彈速度）」原本只在按下發射之後才影響畫面。
       * 動量守恆的重點是「兩邊的 mv 大小相等、方向相反」，
       * 這件事在發射前就可以先算給學生看，讓他預測再驗證。
       */
      grip.hide();
      if (!fired) {
        const vp2 = sE.get(), vp1 = -m * vp2 / M;
        D.arrow(ctx, cx, gy - 70, cx + vp1 * 6, gy - 70,
          { color: MC(), width: 2, head: 7, label: "反動の予想 " + PL.fmt(Math.abs(vp1), 2) + " m/s" });
        D.arrow(ctx, cx + 40, gy - 70, cx + 40 + vp2 * 6, gy - 70,
          { color: CB, width: 2, head: 7, label: "砲弾の予想 " + PL.fmt(vp2, 1) + " m/s" });
        rX0 = cx + 40; grip.place(cx + 40 + vp2 * 6, gy - 70);
        D.text(ctx, "両側の運動量の大きさは同じ：M·v₁ = m·v₂ = " + PL.fmt(m * vp2, 1) + " kg·m/s",
          cx, 28, { color: PL.col("text-dim"), size: 11, align: "center" });
      }
      if (fired) { D.arrow(ctx, cx + x1 * 30, gy - 62, cx + x1 * 30 + v1 * 6, gy - 62, { color: MC(), width: 2, label: "反動" }); D.arrow(ctx, cx + barrel + x2 * 30, gy - 40, cx + barrel + x2 * 30 + v2 * 6, gy - 40, { color: CB, width: 2, label: "砲弾", lx: cx + barrel + x2 * 30 + v2 * 6 > W - 40 ? -v2 * 6 - 4 : 6 }); }      // 箭頭尖端快出畫面時，名字寫在箭頭尾端
      // 動量長條：砲身往左、砲彈往右，一樣長——合起來還是零
      {
        const pv = fired ? m * v2 : m * sE.get(), pw = Math.min(280, W * 0.38), px0 = W / 2, py0 = fired ? 22 : 44, bl = Math.min(pw / 2 - 10, pv * (pw / 2 - 10) / 60);
        AP.infoCard(ctx, px0 - pw / 2, py0, pw, 44);
        D.line(ctx, px0, py0 + 6, px0, py0 + 38, PL.col("text-faint"), 1);
        ctx.save(); if (!fired) ctx.globalAlpha = 0.45;
        D.rect(ctx, px0 - bl, py0 + 12, bl, 12, { fill: MC(), r: 3 });
        D.rect(ctx, px0, py0 + 12, bl, 12, { fill: CB, r: 3 });
        ctx.restore();
        D.text(ctx, "砲身 MV", px0 - 6, py0 + 38, { color: PL.col("text-dim"), size: 9.5, align: "right" });
        D.text(ctx, "砲弾 mv", px0 + 6, py0 + 38, { color: PL.col("text-dim"), size: 9.5 });
        D.text(ctx, "運動量の合計 " + PL.fmt(fired ? M * v1 + m * v2 : 0, 1), px0 + pw / 2 - 8, py0 + 10, { color: PL.col("text"), size: 9.5, align: "right", weight: "700" });
      }
      rV1.set(Math.abs(v1), 2); rV2.set(v2, 1); rP.set(M * v1 + m * v2, 2);
    }
    const anim = PL.loop(dt => { if (dt && fired) { age += dt; x1 += v1 * dt; x2 += v2 * dt; if (cv.W * 0.42 + 90 + x2 * 30 > cv.W - 100) rp.end(); } draw(); });
    // 砲彈飛到畫面邊緣就停；把砲彈拖回砲口（或再按「發射」）重來
    rp = PL.motion.replay(cv, { loop: anim, label: "砲弾（砲口にもどすとまた撃てる）",
      snapshot: () => ({ x1, x2, v1, v2, fired, age }), restore: q => { ({ x1, x2, v1, v2, fired, age } = q); },
      reset: () => { x1 = 0; x2 = 0; v1 = 0; v2 = 0; age = 0; fired = true; }, redraw: draw });
    cv.onResize(draw); draw();
    return { stop() { anim.stop(); cv.destroy(); }, rerender: draw };
  }});

  /* 彈道擺 */
  PL.register("ballistic-pendulum", { build(root) {
    const L = PL.ui.layout(root, { chrome: "quiet" });
    const cv = PL.canvas.create(L.canvasWrap, 0.66);
    const g = 9.8, Lp = 2; let phase = "ready", bx = 0, th = 0, V = 0, hmax = 0, t = 0;
    const sm = PL.ui.slider(L.controls, { label: "弾丸の質量 m", min: 0.005, max: 0.1, step: 0.005, value: 0.01, unit: "kg", digits: 3 });
    const sM = PL.ui.slider(L.controls, { label: "木片の質量 M", min: 1, max: 5, step: 0.5, value: 2, unit: "kg", digits: 1 });
    const sv = PL.ui.slider(L.controls, { label: "弾丸の初速度 v", min: 100, max: 500, step: 10, value: 300, unit: "m/s", digits: 0 });
    PL.ui.button(PL.ui.buttonRow(L.controls), "発射", () => { const m = sm.get(), M = sM.get(); V = m * sv.get() / (m + M); hmax = V * V / (2 * g); phase = "fly"; bx = 0; th = 0; t = 0; anim.start(); }, { primary: true, trigger: true });
    const rV = PL.ui.readout(L.readouts, { label: "一体になったときの速さ V", unit: "m/s" });
    const rH = PL.ui.readout(L.readouts, { label: "上がる高さ h", unit: "m" });
    const rTh = PL.ui.readout(L.readouts, { label: "振れの角", unit: "°" });
    // 待發射時拖子彈速度箭頭改初速（0.12 px 代表 1 m/s）；飛行與擺動中收起
    let bX0 = 0;
    const grip = PL.ui.handle(cv, { slider: sv, label: "弾丸の初速度 v（矢印をドラッグ）", toValue: x => (x - bX0) / 0.12 });
    function draw() {
      const { ctx, W, H } = cv; cv.clear(); D.bg(cv);
      const px = W * 0.6, py = 40, Lpx = Math.min(H - 110, W * 0.4);
      const AP = PL.apparatus;
      AP.benchTop(ctx, W, H, H - 22);
      const sX = px - Math.min(126, W * 0.16);           // 窄畫面時鐵架往內收，才不會擋在槍口前
      AP.standRod(ctx, sX, H - 20, py - 26);
      AP.crossArm(ctx, sX, py - 16, px);
      /*
       * 原本木塊固定 44×40、子彈固定半徑 5、而且子彈只在飛行中才畫出來，
       * 於是三根滑桿在按下發射之前對畫面毫無影響。
       *
       * 改成：木塊寬度隨 M、子彈半徑隨 m、待發射時子彈就停在槍口，
       * 並且用一條虛線先標出「這組設定會擺到多高」——
       * 讓學生可以先預測、再發射驗證，而不是盲目按按鈕。
       */
      const m = sm.get(), M = sM.get(), v0 = sv.get();
      const bw = 30 + M * 8, bh = 26 + M * 5;      // 1kg→38×31，5kg→70×51
      const br = 3 + m * 18;                        // 0.01kg→3.2，0.2kg→6.6
      /* 擺角超過約 100° 時繩子會鬆弛（題目只考小角度），畫面上最多畫到 100° */
      const thD = PL.clamp(th, -1.75, 1.75), restY = py + Lpx;
      const bxp = px + Lpx * Math.sin(thD), byp = py + Lpx * Math.cos(thD);
      AP.cord(ctx, px, py, bxp, byp);
      AP.woodBlock(ctx, bxp, byp + bh / 2, bw, bh, 0);
      D.text(ctx, "M = " + PL.fmt(M, 1) + " kg", bxp, byp + bh / 2 + 14,
        { color: PL.col("text-dim"), size: 10, align: "center" });

      // 這組設定的預期擺升高度：發射前就畫出來，可以先預測再驗證
      const Vpred = m * v0 / (m + M), hPred = Vpred * Vpred / (2 * g);
      const hPx = Math.min(Lpx * 0.92, hPred / Lp * Lpx);
      if (phase === "ready" && hPx > 1) {
        D.line(ctx, px - Lpx * 0.75, py + Lpx - hPx, px + Lpx * 0.5, py + Lpx - hPx,
          PL.col("warn"), 1.4, [6, 5]);
        D.text(ctx, "振れ上がりの予想 " + PL.fmt(hPred, 3) + " m", px + bw / 2 + 8, py + Lpx - hPx - 6,
          { color: PL.col("warn"), size: 10.5 });
      }
      // 發射器固定架在左邊，槍口對準木塊靜止時的高度（不會跟著木塊一起動）
      const gunX = 118;
      AP.steel(ctx, gunX - 70, restY + 12, 12, H - 22 - restY - 12, 8);
      AP.steel(ctx, gunX - 88, H - 30, 48, 8, -6);
      AP.launcher(ctx, gunX, restY, 0.95, 1);
      if (phase === "ready") {
        // 待發射的子彈停在槍口，大小隨質量；箭頭長度隨初速
        AP.sportBall(ctx, gunX + br, restY, br, "steel");
        D.arrow(ctx, gunX + 2 * br + 2, restY - 14, gunX + 2 * br + 2 + v0 * 0.12, restY - 14,
          { color: "#ff6b6b", width: 2, head: 7, label: PL.fmt(m, 2) + "kg · " + v0 + "m/s" });
        bX0 = gunX + 2 * br + 2; grip.place(bX0 + v0 * 0.12, restY - 14);
      } else grip.hide();
      if (phase === "fly") { const bulletX = gunX + bx; AP.sportBall(ctx, bulletX, restY, Math.max(4, br), "steel"); AP.smokePuff(ctx, gunX + 6, restY, bx / 420, { dir: 0, scale: 0.6, seed: 9 }); D.arrow(ctx, bulletX + 6, restY, bulletX + 30, restY, { color: "#ff6b6b", width: 2 }); }
      if (hmax > Lp) D.text(ctx, "上がる高さが振り子の長さをこえている：実際には糸がたるむので、弾動振り子は小さな角度でしか使えない", W / 2, H - 34, { color: PL.col("danger"), size: 11, align: "center", weight: "700" });
      D.text(ctx, "h = " + PL.fmt(hmax, 3) + " m", px + 34, py + 18, { color: PL.col("text-dim"), size: 11 });
      rV.set(V, 2); rH.set(hmax, 3); rTh.set(Math.acos(PL.clamp(1 - hmax / Lp, -1, 1)) * 180 / Math.PI, 1);
    }
    const anim = PL.loop(dt => {
      if (dt) {
        if (phase === "fly") { bx += 420 * dt; if (118 + bx >= cv.W * 0.6 - 22 - 4 * sM.get()) { phase = "swing"; t = 0; } }
        else if (phase === "swing") { t += dt; const thMax = Math.acos(PL.clamp(1 - hmax / Lp, -1, 1)), w = Math.sqrt(g / Lp); th = thMax * Math.sin(w * t) * Math.exp(-0.08 * t); if (t > 14) { phase = "ready"; th = 0; anim.stop(); } }
      }
      draw();
    });
    cv.onResize(draw); draw();
    return { stop() { anim.stop(); cv.destroy(); }, rerender: draw };
  }});
})();
