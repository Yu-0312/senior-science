/* 模組五 · 圓周運動與萬有引力 */
(function () {
  "use strict";
  const PL = window.PhysicsLab, D = PL.draw, TAU = PL.TAU;
  const MC = () => PL.col("m-color", "#ffd54f");
  /* 場景層：星空與行星是共用器材，延遲載入後由 PL.apparatus 取用 */
  const AP = () => PL.apparatus || {};

  /* 等速圓周運動 */
  PL.register("circular", { build(root) {
    const L = PL.ui.layout(root, { chrome: "quiet" });
    const cv = PL.canvas.create(L.canvasWrap, 0.66, 780, { minH: 344 });
    let ang = 0;
    const sR = PL.ui.slider(L.controls, { label: "半径 r", min: 1, max: 5, step: 0.5, value: 3, unit: "m", digits: 1 });
    const sW = PL.ui.slider(L.controls, { label: "角速度 ω", min: 0.5, max: 4, step: 0.1, value: 1.6, unit: "rad/s", digits: 1 });
    PL.ui.note(L.controls, "速さは変わらなくても速度の向きが変わり続けるので、円の中心を向く向心加速度があります。");
    const rV = PL.ui.readout(L.readouts, { label: "速さ v=ωr", unit: "m/s" });
    const rA = PL.ui.readout(L.readouts, { label: "向心加速度", unit: "m/s²" });
    const rT = PL.ui.readout(L.readouts, { label: "周期 T", unit: "s" });
    // 抓鋼珠往外／往內拖＝改它黏在盤上的半徑（只看離軸心的距離，轉盤照轉）
    const grip = PL.ui.handle(cv, { slider: sR, label: "鋼球を外に引くと半径 r が増す", toValue: (x, y) => Math.hypot(x - cv.W / 2, y - cv.H / 2) / (Math.min(cv.W, cv.H) * .32) * 5 });
    function draw() {
      const { ctx, W, H } = cv; cv.clear(); D.bg(cv);
      const A = AP();
      const cx = W / 2, cy = H / 2, r = sR.get(), w = sW.get(), R = Math.min(W, H) * .32 * r / 5;
      /* 俯視的實驗桌：馬達轉盤等速轉動，鋼珠黏在盤上距軸心 r 的位置 */
      if (A.deskTop) {
        A.deskTop(ctx, 0, 0, W, H);
        A.turntable(ctx, cx, cy, Math.min(W, H) * .38, ang);
      }
      // 以四分之一秒為閃光間隔，淡藍弧是等速轉動時每次閃光間的弧長。
      D.ring(ctx, cx, cy, R, "rgba(180,200,230,0.45)", 2);
      ctx.save(); ctx.strokeStyle = "rgba(120,190,255,0.45)"; ctx.lineWidth = 6; ctx.lineCap = "round";
      ctx.beginPath(); ctx.arc(cx, cy, R, ang - .25 * w, ang); ctx.stroke(); ctx.restore();
      for (let i = 1; i <= 3; i++) {
        const q = ang - i * w * .25;
        D.disc(ctx, cx + R * Math.cos(q), cy + R * Math.sin(q), 3, { fill: "rgb(145,207,248)" });
      }
      D.text(ctx, "Δt = 0.25 s", 14, 22, { color: PL.col("text"), size: 11, weight: "700" });
      D.text(ctx, "Δs = " + PL.fmt(.25 * r * w, 2) + " m", W - 14, 22, { color: PL.col("text"), size: 11, weight: "700", align: "right" });
      const bx = cx + R * Math.cos(ang), by = cy + R * Math.sin(ang);
      cv.state = { ang };
      // 半徑
      D.line(ctx, cx, cy, bx, by, "rgba(255,255,255,0.2)", 1.5);
      // 速度（切線）與加速度（向心）
      /* 箭頭長度跟著 v = ωr 與 a = ω²r：角速度一變，箭頭就變，暫停時也看得出來 */
      const vl = 14 + w * r * Math.min(W, H) * .007, al = Math.min(.88, (12 + w * w * r * 1.9) / R);
      D.arrow(ctx, bx, by, bx - vl * Math.sin(ang), by + vl * Math.cos(ang), { color: "#6bd4fc", width: 2.5, label: "v", ly: 15 });
      D.arrow(ctx, bx, by, bx + (cx - bx) * al, by + (cy - by) * al, { color: "#ff785c", width: 2.5, label: "a_c", lx: -12, ly: -13 });
      A.sportBall ? A.sportBall(ctx, bx, by, 11, "steel") : D.disc(ctx, bx, by, 11, { fill: MC() });
      grip.place(bx, by);
      rV.set(w * r, 2); rA.set(w * w * r, 2); rT.set(TAU / w, 2);
    }
    const anim = PL.loop(dt => { if (dt) ang += sW.get() * dt; draw(); });
    cv.onResize(draw); anim.start();
    return { stop() { anim.stop(); cv.destroy(); }, rerender: draw };
  }});

  /* 向心力 —— 課本的「向心力實驗器」：手握玻璃管甩橡皮塞，繩子另一端掛墊圈
   *
   * 舊版是俯視木桌上一顆球繞著一個圓點轉，半徑 1–4 m、質量 1 kg——手甩不動那種東西。
   * 現在照高中實驗的器材與數量級：橡皮塞 10–50 g、半徑 0.2–0.8 m、角速度 2–12 rad/s。
   * 繩子穿過玻璃管，下端掛墊圈（每片 10 g）；墊圈的重量就是繩子的張力，也就是向心力 mω²r。
   * 從斜上方看：橡皮塞在水平面上畫圓（透視成橢圓），轉到後方時會被玻璃管和手擋住。
   * 斷繩時橡皮塞沿切線飛出、墊圈往下掉。
   */
  PL.register("centripetal", { build(root) {
    const L = PL.ui.layout(root, { chrome: "quiet" });
    const cv = PL.canvas.create(L.canvasWrap, 0.66, undefined, { minH: 400 });
    let ang = 0, broken = false, fly = null, drop = 0, dropV = 0, gone = false;
    const sM = PL.ui.slider(L.controls, { label: "ゴム栓の質量 m", min: 0.01, max: 0.05, step: 0.005, value: 0.02, unit: "kg", digits: 3 });
    const sR = PL.ui.slider(L.controls, { label: "半径 r", min: 0.2, max: 0.8, step: 0.05, value: 0.5, unit: "m", digits: 2 });
    const sW = PL.ui.slider(L.controls, { label: "角速度 ω", min: 2, max: 12, step: 0.2, value: 6.2, unit: "rad/s", digits: 1 });
    const row = PL.ui.buttonRow(L.controls);
    PL.ui.button(row, "糸が切れた！", () => { if (!broken) { broken = true; fly = null; drop = 0; dropV = 0; gone = false; if (!anim.running) anim.start(); } }, { primary: true });
    PL.ui.button(row, "もう一度回す", () => { broken = false; fly = null; ang = 0; drop = 0; dropV = 0; gone = false; draw(); });
    PL.ui.note(L.controls, "糸の張力は、下につるした座金の重さがあたえています：Mg = mω²r。速く回すほど、半径が大きいほど、ゴム栓が重いほど、たくさんの座金をつるす必要があります。糸が切れるとゴム栓は接線の向きに飛び、外向きに飛ぶのではありません。");
    const rF = PL.ui.readout(L.readouts, { label: "向心力 F_c", unit: "N" });
    const rV = PL.ui.readout(L.readouts, { label: "速さ v", unit: "m/s" });
    const rMg = PL.ui.readout(L.readouts, { label: "必要な座金 M = F_c/g", unit: "g" });
    const rT = PL.ui.readout(L.readouts, { label: "周期 T", unit: "s" });
    const K = 0.26;                                  // 透視：水平圓看成橢圓的扁率
    const TUBE = 90;                                // 玻璃管長：再長的話，半徑縮到最小時墊圈會沉進桌子裡
    const geo = () => { const W = cv.W, H = cv.H, Rmax = Math.min(W * .355, (H * .7 - TUBE - 82) / .75); return { W, H, cx: W * 0.44, ty: H * 0.3, Rmax, R: Rmax * sR.get() / 0.8 }; };
    /* 抓管子下方的墊圈上下拉：繩子穿過玻璃管，下端往下拉、上面甩的那段就變短（半徑變小）。
       墊圈高度 = 管口 + 24 + (Rmax − R)，反算回 r */
    const grip = PL.ui.handle(cv, { slider: sR, label: "糸を上下に引き半径 r を調整", toValue: (x, y) => {
      const G = geo(); return (G.Rmax - (y - 10 - G.ty - TUBE - 24)) / G.Rmax * 0.8; } });
    function draw() {
      const { ctx, W, H } = cv; cv.clear(); D.bg(cv);
      const A = AP(), G = geo(), { cx, ty, R, Rmax } = G;
      const m = sM.get(), r = sR.get(), w = sW.get(), Fc = m * w * w * r, Mg = Fc / 9.8 * 1000;
      A.labRoom(ctx, W, H, Math.round(H * 0.93), { window: { x: W * 0.76, y: H * 0.07, w: Math.min(160, W * 0.19), h: H * 0.36 } });
      const tb = ty + TUBE, hy = tb + 24 + (Rmax - R) + drop;
      const fl = PL.clamp(12 + Fc * 40, 12, Math.min(R * 0.8, H - 26 - (tb + 24 + (Rmax - R))));      // Mg 和 F_c 一樣大，兩支箭頭用同一個長度
      let sx, sy;
      if (broken && fly) { sx = fly.x; sy = fly.y; } else { sx = cx + R * Math.cos(ang); sy = ty + K * R * Math.sin(ang); }
      const behind = !broken && Math.sin(ang) < 0;
      cv.state = { ang, broken, sx, sy, cx, ty, Rmax, K, drop };
      if (broken && fly) {
        D.line(ctx, cx + R * Math.cos(ang), ty + K * R * Math.sin(ang), sx, sy, PL.col("accent-2"), 1.8, [4, 4]);
        D.text(ctx, "水平面への投影", 16, 43, { color: PL.col("text"), size: 11 });
      }
      // 水平圓軌道（透視成橢圓）
      ctx.save(); ctx.strokeStyle = PL.theme.pale(0.32); ctx.setLineDash([5, 5]); ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.ellipse(cx, ty, R, K * R, 0, 0, TAU); ctx.stroke(); ctx.restore();
      const rs = (4 + 45 * Math.cbrt(m)) * (1 + (sy - ty) / (K * Rmax + 1) * 0.08);
      const stopperAndString = () => { if (!broken) A.cord(ctx, cx, ty, sx, sy); A.stopper(ctx, sx, sy, rs); };
      if (behind) stopperAndString();
      // 玻璃管
      ctx.save();
      const tg = ctx.createLinearGradient(cx - 6, 0, cx + 6, 0);
      tg.addColorStop(0, "rgba(200,226,240,0.55)"); tg.addColorStop(0.45, "rgba(255,255,255,0.3)"); tg.addColorStop(1, "rgba(170,200,220,0.6)");
      ctx.fillStyle = tg; ctx.fillRect(cx - 6, ty, 12, tb - ty);
      ctx.strokeStyle = PL.theme.isLight() ? "rgba(84,124,152,0.85)" : "rgba(206,232,244,0.8)"; ctx.lineWidth = 1.2; ctx.strokeRect(cx - 6, ty, 12, tb - ty);
      ctx.restore();
      // 管下的繩、迴紋針記號與墊圈
      if (broken) A.cord(ctx, cx, hy - 50, cx, hy); else A.cord(ctx, cx, ty, cx, hy);
      if (!broken) { ctx.strokeStyle = "rgb(150,160,176)"; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.ellipse(cx, tb + 12, 3, 6, 0, 0, TAU); ctx.stroke(); }
      if (broken) grip.hide(); else grip.place(cx, hy + 10);
      // 一片墊圈約 10 g；片數多的時候畫薄一點，疊起來的高度才放得下
      const n = Math.max(1, Math.round(Mg / 10)), step = Math.min(3.4, Math.max(22, H - hy - 42) / n);
      ctx.strokeStyle = "rgb(150,160,176)"; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(cx, hy + 3, 4, Math.PI * 1.1, Math.PI * 1.9 + Math.PI * 0.2); ctx.stroke();
      for (let i = 0; i < n; i++) {
        const yy = hy + 7 + i * step;
        const g = ctx.createLinearGradient(cx - 14, 0, cx + 14, 0);
        g.addColorStop(0, "rgb(96,104,118)"); g.addColorStop(0.4, "rgb(196,204,216)"); g.addColorStop(1, "rgb(104,112,126)");
        ctx.fillStyle = g; A.rrPath(ctx, cx - 14, yy, 28, step * 0.88, Math.min(1.5, step * 0.4)); ctx.fill();
        ctx.strokeStyle = "rgba(30,36,46,0.45)"; ctx.lineWidth = Math.min(0.8, step * 0.3); ctx.stroke();
      }
      if (!broken) {
        D.arrow(ctx, cx - 24, hy + 6, cx - 24, hy + 6 + fl, { color: PL.col("danger"), width: 2.4 });
        D.text(ctx, "Mg", cx - 31, hy + 10 + fl / 2, { color: PL.col("danger"), size: 12, align: "right" });
      }
      if (!broken) {
        const ly = Math.min(hy + 16, H - 49);
        D.text(ctx, "M ≈ " + PL.fmt(Mg, 1) + " g", cx + 24, ly, { color: PL.col("text"), size: 11, weight: "700" });
        D.text(ctx, "Mg = mω²r", cx + 24, ly + 17, { color: PL.col("text-dim"), size: 11 });
        D.text(ctx, "F_c = " + PL.fmt(Fc, 3) + " N", 16, 23, { color: PL.col("text"), size: 12, weight: "700" });
        D.text(ctx, "ω = " + PL.fmt(w, 1) + " rad/s", W - 16, 23, { color: PL.col("text"), size: 12, align: "right" });
      }
      // 手握住玻璃管
      A.hand(ctx, cx + 2, ty + TUBE - 34, 1, 1, { pull: true, ang: -0.7 });
      if (!behind) stopperAndString();
      if (!broken) {
        const ux = cx - sx, uy = ty - sy, ul = Math.hypot(ux, uy) || 1;
        D.arrow(ctx, sx, sy, sx + ux / ul * fl, sy + uy / ul * fl, { color: PL.col("danger"), width: 2.4, label: "F_c", ly: -13, lx: -15 });
        const tx = -Math.sin(ang) * R, tv = K * R * Math.cos(ang), tl = Math.hypot(tx, tv) || 1;
        const edgeX = (tx < 0 ? sx - 18 : W - sx - 22) * tl / Math.max(.01, Math.abs(tx));
        const edgeY = (tv < 0 ? sy - 56 : H - sy - 34) * tl / Math.max(.01, Math.abs(tv));
        const vl = Math.min(90, 26 + w * r * 7, edgeX, edgeY);
        D.arrow(ctx, sx, sy, sx + tx / tl * vl, sy + tv / tl * vl, { color: PL.col("accent-2"), width: 2, label: "v" });
        D.text(ctx, "r = " + PL.fmt(r, 2) + " m", 16, 43, { color: PL.col("text"), size: 11 });
      } else if (fly) {
        const vl = Math.hypot(fly.vx, fly.vy) || 1;
        D.arrow(ctx, sx, sy, sx + fly.vx / vl * 50, sy + fly.vy / vl * 50, { color: PL.col("accent-2"), width: 2 });
        D.text(ctx, "接線の向きに飛んでいく", W - 16, 24, { color: PL.col("accent-2"), size: 12, weight: "700", align: "right" });
        D.text(ctx, "スロー ×0.35", 16, 22, { color: PL.col("text-dim"), size: 11, weight: "700" });
      }
      rF.set(Fc, 3); rV.set(w * r, 2); rMg.set(Mg, 1); rT.set(TAU / w, 2);
    }
    const anim = PL.loop(dt => {
      if (dt) {
        // 塞子飛出畫面後就停在那裡；之後再按播放，才把新的塞子綁回去重新旋轉
        if (gone) { broken = false; fly = null; ang = 0; drop = 0; dropV = 0; gone = false; }
        if (!broken) ang += sW.get() * dt;
        else {
          const G = geo(), w = sW.get();
          if (!fly) fly = { x: G.cx + G.R * Math.cos(ang), y: G.ty + K * G.R * Math.sin(ang), vx: -G.R * Math.sin(ang) * w, vy: K * G.R * Math.cos(ang) * w };
          const sl = dt * 0.35;                         // 斷繩後放慢動作，切線方向才看得清楚
          fly.x += fly.vx * sl; fly.y += fly.vy * sl;
          const gravity = 9.8 * G.Rmax / .8;
          drop += (dropV + .5 * gravity * sl) * sl; dropV += gravity * sl;
          if ((fly.x < -30 || fly.x > cv.W + 30 || fly.y < -30 || fly.y > cv.H + 30) && drop > cv.H) { gone = true; anim.stop(); }
        }
      }
      draw();
    });
    cv.onResize(draw); anim.start();
    return { stop() { anim.stop(); cv.destroy(); }, rerender: draw };
  }});

  /* 角動量守恆 */
  PL.register("angular-momentum", { build(root) {
    const L = PL.ui.layout(root, { chrome: "quiet" });
    const cv = PL.canvas.create(L.canvasWrap, 0.66, 780, { minH: 344 });
    const m = 1, Lmom = 1 * 3 * 2; // L = m v r（固定）
    let ang = 0, trail = [];
    const sR = PL.ui.slider(L.controls, { label: "半径 r（糸を引いて調節）", min: 0.8, max: 3.2, step: 0.1, value: 3, unit: "m", digits: 1 });
    PL.ui.note(L.controls, "糸の力は円の中心を向いていて力のモーメントを生まないので、角運動量 L は保存されます。半径を小さくすると、回る速さが速くなります。");
    const rL = PL.ui.readout(L.readouts, { label: "角運動量 L", unit: "kg·m²/s" });
    const rW = PL.ui.readout(L.readouts, { label: "角速度 ω", unit: "rad/s" });
    const rV = PL.ui.readout(L.readouts, { label: "速さ v", unit: "m/s" });
    // 抓小球往洞口拖＝把繩子往下拉、縮短半徑；球照轉，只看離洞口多遠
    const unit = () => Math.min(51, cv.W * .11, cv.H * .094);
    const grip = PL.ui.handle(cv, { slider: sR, label: "球を穴に引き寄せて半径を縮める", toValue: (x, y) => Math.hypot(x - cv.W / 2, y - cv.H / 2) / unit() });
    function draw() {
      const { ctx, W, H } = cv; cv.clear(); D.bg(cv);
      const A = AP();
      const cx = W / 2, cy = H / 2, r = sR.get(), R = r * unit();
      const v = Lmom / (m * r), w = v / r;
      /* 氣墊桌（幾乎無摩擦）中央開一個洞，繩子穿過洞，從桌下把繩子往下拉 → 半徑變小 */
      if (A.airTable) {
        A.deskTop(ctx, 0, 0, W, H);
        A.airTable(ctx, cx - Math.min(W * 0.46, 210), 8, Math.min(W * 0.92, 420), H - 16, { hole: { x: cx, y: cy } });
      }
      D.ring(ctx, cx, cy, R, "rgba(90,110,140,0.35)", 1.5, [4, 4]);
      const bx = cx + R * Math.cos(ang), by = cy + R * Math.sin(ang);
      cv.state = { ang, trail };
      // 最近兩秒的軌跡：拉繩時畫出向內捲的螺線，轉速變快一眼看得出來
      if (trail.length > 1) {
        ctx.save(); ctx.lineCap = "round";
        for (let i = 1; i < trail.length; i++) {
          const a = i / trail.length;
          if (Math.abs(trail[i].r - trail[i - 1].r) > .15) continue;      // 拉繩瞬間半徑跳動，不畫那條弦
          ctx.strokeStyle = "rgba(47,111,208," + PL.fmt(a * 0.55, 3) + ")"; ctx.lineWidth = 1 + a * 3;
          ctx.beginPath(); ctx.moveTo(cx + trail[i - 1].r * unit() * Math.cos(trail[i - 1].a), cy + trail[i - 1].r * unit() * Math.sin(trail[i - 1].a));
          ctx.lineTo(cx + trail[i].r * unit() * Math.cos(trail[i].a), cy + trail[i].r * unit() * Math.sin(trail[i].a)); ctx.stroke();
        }
        ctx.restore();
      }
      A.cord ? A.cord(ctx, cx, cy, bx, by) : D.line(ctx, cx, cy, bx, by, MC(), 2);
      // 繩長隨半徑變，紅色箭頭只標力的方向；切向箭頭從球面起算並共用速率比例。
      const ca = Math.cos(ang), sa = Math.sin(ang), va = 12 + v * 11, inward = Math.min(27, .8 * unit() - 6);
      D.arrow(ctx, bx - 11 * ca, by - 11 * sa, bx - inward * ca, by - inward * sa, { color: PL.col("danger"), width: 3, head: 8 });
      D.arrow(ctx, bx - 12 * sa, by + 12 * ca, bx - va * sa, by + va * ca, { color: PL.col("accent-2"), width: 2.8, label: "v", lx: -sa > .7 ? -12 : 6 });
      A.poolBall ? A.poolBall(ctx, bx, by, 12, "#2f6fd0", null) : D.disc(ctx, bx, by, 11, { fill: MC() });
      grip.place(bx, by);
      D.text(ctx, "r = " + PL.fmt(r, 1) + " m   ·   ω = " + PL.fmt(w, 2) + " rad/s", cx, H - 25, { color: PL.col("text"), size: 11, weight: "700", align: "center" });
      D.text(ctx, "L = mrv = " + PL.fmt(Lmom, 1) + " kg·m²/s", cx, 28, { color: PL.col("text-dim"), size: 11, align: "center" });
      D.arrow(ctx, cx - 74, 46, cx - 56, 46, { color: PL.col("danger"), width: 3, head: 8 });
      D.text(ctx, "張力の向きのみ", cx - 46, 50, { color: PL.col("danger"), size: 11, weight: "700" });
      // 右下角側視小圖：桌面下的手把繩子往下拉，拉得越多半徑越小
      if (W >= 640 && A.infoCard) {
        const iw = 150, ih = 118, ix = W - iw - 12, iy = H - ih - 12;
        A.infoCard(ctx, ix, iy, iw, ih);
        ctx.save(); ctx.beginPath(); ctx.rect(ix, iy, iw, ih); ctx.clip();
        D.text(ctx, "横から見た図：机の下で糸を引く", ix + 8, iy + 15, { color: PL.col("text"), size: 10, weight: "700" });
        const tyy = iy + 38, hx = ix + iw / 2;
        A.steel(ctx, ix + 12, tyy, iw - 24, 6, -6);
        ctx.fillStyle = "rgb(20,22,26)"; ctx.fillRect(hx - 2, tyy, 4, 6);
        const pullY = tyy + 12 + (3.2 - r) / 2.4 * 34;
        A.cord(ctx, hx + 8 + r * 12, tyy - 5, hx, tyy); A.cord(ctx, hx, tyy + 6, hx, pullY);
        A.poolBall(ctx, hx + 8 + r * 12, tyy - 6, 5, "#2f6fd0", null);
        A.hand(ctx, hx - 5, pullY + 3, 1, 0.5, { pull: true, ang: -1.4 });
        D.arrow(ctx, hx + 20, pullY, hx + 20, pullY + 16, { color: PL.col("danger"), width: 2, head: 7 });
        ctx.restore();
      }
      rL.set(Lmom, 1); rW.set(w, 2); rV.set(v, 2);
    }
    const anim = PL.loop(dt => {
      if (dt) {
        const r = sR.get(); ang += (Lmom / (m * r * r)) * dt;
        trail.push({ a: ang, r }); if (trail.length > 110) trail.shift();
      }
      draw();
    });
    cv.onResize(draw); anim.start();
    return { stop() { anim.stop(); cv.destroy(); }, rerender: draw,
      teacherFrame() { ang = 0; trail = []; anim.reset(); draw(); }
    };
  }});

  /* 剛體轉動與轉動慣量 */
  PL.register("rotation", { build(root) {
    const L = PL.ui.layout(root, { chrome: "quiet" });
    const cv = PL.canvas.create(L.canvasWrap, 0.66, 780, { minH: 344 });
    let w = 0, ang = 0;
    const sTau = PL.ui.slider(L.controls, { label: "外から加える力のモーメント τ", min: 0, max: 12, step: 0.5, value: 6, unit: "N·m", digits: 1 });
    const sI = PL.ui.slider(L.controls, { label: "慣性モーメント I", min: 1, max: 10, step: 0.5, value: 4, unit: "kg·m²", digits: 1 });
    const row = PL.ui.buttonRow(L.controls);
    PL.ui.button(row, "力のモーメントを加える", () => { anim.start(); }, { primary: true });
    PL.ui.button(row, "リセット", () => { w = 0; ang = 0; });
    PL.ui.note(L.controls, "τ = Iα は運動方程式の回転版です。慣性モーメントが大きいほど、回転の状態を変えにくくなります。");
    const rI = PL.ui.readout(L.readouts, { label: "慣性モーメント I", unit: "kg·m²" });
    const rA = PL.ui.readout(L.readouts, { label: "角加速度 α", unit: "rad/s²" });
    const rW = PL.ui.readout(L.readouts, { label: "角速度 ω", unit: "rad/s" });
    // 固定輪轂 I₀ = 0.15，六個等質量配重提供其餘轉動慣量，I − I₀ 與半徑平方成正比。
    const orbit = () => .90 * Math.sqrt((sI.get() - .15) / 9.85);
    const rg = () => ({ cx: cv.W / 2, cy: cv.H * 0.46, R: Math.min(cv.W, cv.H) * 0.32 });
    const gI = PL.ui.handle(cv, { slider: sI, label: "おもりを外へ動かすと I が増す", toValue: (x, y) => {
      const G = rg(), u = Math.hypot(x - G.cx, y - G.cy) / (.9 * G.R); return .15 + 9.85 * u * u; } });
    const gTau = PL.ui.handle(cv, { slider: sTau, label: "トルク τ（矢印を弧に沿って引く）", toValue: (x, y) => {
      const G = rg(); return (Math.atan2(y - G.cy, x - G.cx) - 0.12) / 1.1 * 12; } });
    function draw() {
      const { ctx, W, H } = cv; cv.clear(); D.bg(cv);
      const cx = W / 2, cy = H * 0.46, R = Math.min(W, H) * 0.32;
      const A = AP();
      /* 轉動慣量實驗：飛輪架在支架上。I 越大，配重塊被推得離軸越遠 */
      if (A.flywheel) {
        A.benchTop(ctx, W, H, H - 30);
        A.steel(ctx, cx - 7, cy, 14, H - 30 - cy, 8);
        A.steel(ctx, cx - 60, H - 38, 120, 9, -6);
        const massR = R * orbit();
        A.flywheel(ctx, cx, cy, R, ang, massR, 6);
        // 標記線：看得出轉了幾圈
        D.line(ctx, cx, cy, cx + (R - 8) * Math.cos(ang), cy + (R - 8) * Math.sin(ang), MC(), 3);
      }
      /* 力矩箭頭的弧長 ∝ τ；配重所在半徑畫成虛線圈，I 一變就看得到 */
      if (A.flywheel) D.ring(ctx, cx, cy, R * orbit(), "rgba(255,210,110,0.55)", 1.4, [4, 4]);
      const tq = sTau.get(), span = .12 + 1.1 * tq / 12, ring = R + 23;
      cv.state = { ang, w };
      const gripX = cx + R * orbit() * Math.cos(ang), gripY = cy + R * orbit() * Math.sin(ang);
      gI.place(gripX, gripY);
      A.brassDisc(ctx, gripX, gripY, 6);
      D.text(ctx, "τ = " + PL.fmt(tq, 1) + " N·m", 16, 24, { color: PL.col("danger"), size: 12, weight: "700" });
      D.text(ctx, "I = " + PL.fmt(sI.get(), 1) + " kg·m²", W - 16, 24, { color: PL.col("text"), size: 12, align: "right" });
      D.text(ctx, "α = τ/I = " + PL.fmt(tq / sI.get(), 2) + " rad/s²", 16, H - 12, { color: PL.col("text"), size: 11, weight: "700" });
      D.text(ctx, "ω = " + PL.fmt(w, 2) + " rad/s", W - 16, H - 12, { color: PL.col("text"), size: 11, align: "right" });
      // The arrowhead itself is the grip. Show the neutral stop too,
      // even after the first-visit pointer hints have been dismissed.
      const tipX = cx + ring * Math.cos(span), tipY = cy + ring * Math.sin(span);
      gTau.place(tipX, tipY);
      ctx.save(); ctx.strokeStyle = PL.col("text-faint"); ctx.lineWidth = 1.2; ctx.setLineDash([3, 5]);
      ctx.beginPath(); ctx.arc(cx, cy, ring, .12, 1.22); ctx.stroke(); ctx.restore();
      if (tq > 0) {
        ctx.save(); ctx.strokeStyle = PL.col("danger"); ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.arc(cx, cy, ring, .12, span - Math.min(.04, (span - .12) * .5)); ctx.stroke(); ctx.restore();
        const tail = Math.max(.12, span - .115);
        D.arrow(ctx, cx + ring * Math.cos(tail), cy + ring * Math.sin(tail), tipX, tipY, { color: PL.col("danger"), width: 2.4, head: 9 });
      } else D.ring(ctx, tipX, tipY, 5, PL.col("danger"), 2);
      D.text(ctx, "τ", tipX + 10, tipY + 4, { color: PL.col("danger"), size: 12, weight: "700" });
      rI.set(sI.get(), 1); rA.set(sTau.get() / sI.get(), 2); rW.set(w, 2);
    }
    const anim = PL.loop(dt => { if (dt) { const a = sTau.get() / sI.get(); ang += dt * (w + .5 * a * dt); w += a * dt; } draw(); });
    cv.onResize(draw); draw();
    return { stop() { anim.stop(); cv.destroy(); }, rerender: draw };
  }});

  /* 鉛直圓周運動 */
  /* 鉛直圓周運動 —— 甩一桶水：速率夠，水不會灑出來
   *
   * 舊版是鐵架上一顆小球繞著轉，畫面大半空著。現在把小球換成一小桶水：
   * 桶底朝外、桶口朝向圓心，水被壓在桶底；到了最高點若速率不到 √(gr)，
   * 繩子鬆掉，水桶脫離圓周、水整個灑出來——課本那個「甩水桶」的經典示範。
   * 物理模型與舊版相同（繩張力 T < 0 即脫離），只是物體換成看得出後果的水桶。
   */
  PL.register("vertical-circle", { build(root) {
    const L = PL.ui.layout(root, { chrome: "quiet" });
    const cv = PL.canvas.create(L.canvasWrap, 0.8, 780, { minH: 460 });
    const g = 9.8, m = 1; let beta = 0, omega = 0, dir = 1, mode = "circle", px = 0, py = 0, vx = 0, vy = 0, spin = 0, drops = [];
    const sV = PL.ui.slider(L.controls, { label: "最下点での速さ v₀", min: 2, max: 10, step: 0.5, value: 9, unit: "m/s", digits: 1, onInput: reset });
    const sR = PL.ui.slider(L.controls, { label: "半径 r", min: 1, max: 3, step: 0.5, value: 1.5, unit: "m", digits: 1, onInput: reset });
    PL.ui.button(PL.ui.buttonRow(L.controls), "やり直す", reset, { primary: true });
    PL.ui.note(L.controls, "バケツは途中で折り返すことも、上半分で糸がたるむこともあります。一周するには頂点で √(gr) 以上の速さが必要で、最下点では √(5gr) 以上になります。");
    const rTop = PL.ui.readout(L.readouts, { label: "最高点での速さ", unit: "m/s" });
    const rT = PL.ui.readout(L.readouts, { label: "最下点での張力", unit: "N" });
    const rMin = PL.ui.readout(L.readouts, { label: "最高点を通る最小の速さ", unit: "m/s" });
    function reset() { beta = 0; omega = sV.get() / sR.get(); dir = 1; mode = "circle"; drops = []; spin = 0; }
    reset();
    const speed2 = b => sV.get() * sV.get() - 2 * g * sR.get() * (1 - Math.cos(b));
    // Round only at physical thresholds. At v₀=7 m/s and r=1 m,
    // subtracting 4gr first can put the exact equality below gr.
    const ratio = () => {
      const value = sV.get() ** 2 / (g * sR.get());
      return Math.abs(value - 5) < 1e-10 ? 5 : Math.abs(value - 2) < 1e-10 ? 2 : value;
    };
    // 開甩前（水桶在最低點、未播放）拖速度箭頭尖端改 v₀（7 px 代表 1 m/s）；甩動中收起
    let vX0 = 0;
    const grip = PL.ui.handle(cv, { slider: sV, label: "最下点の速さ v₀（矢印を引く）", toValue: x => (x - vX0) / 7 });
    const geo = () => { const W = cv.W, H = cv.H; return { W, H, cx: W / 2, cy: H * .53, R: Math.min(W, H) * .232 * (46 + 10 * sR.get()) / 66 }; };
    // 水桶：原點在提把頂端（繩子綁的地方），局部 +y 朝外（桶底方向）
    function bucket(ctx, x, y, ang, water) {
      ctx.save(); ctx.translate(x, y); ctx.rotate(ang); ctx.scale(1.3, 1.3);
      ctx.strokeStyle = "rgb(120,128,140)"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-15, 12); ctx.quadraticCurveTo(0, -8, 15, 12); ctx.stroke();
      const body = () => { ctx.beginPath(); ctx.moveTo(-16, 12); ctx.lineTo(16, 12); ctx.lineTo(12, 42); ctx.lineTo(-12, 42); ctx.closePath(); };
      const bg = ctx.createLinearGradient(-16, 0, 16, 0);
      bg.addColorStop(0, "rgb(110,120,134)"); bg.addColorStop(0.35, "rgb(206,214,224)"); bg.addColorStop(1, "rgb(104,112,126)");
      body(); ctx.fillStyle = bg; ctx.fill();
      if (water > 0) {
        ctx.save(); body(); ctx.clip();
        const wy = 42 - 22 * water;
        ctx.fillStyle = "rgba(64,150,230,0.88)"; ctx.fillRect(-18, wy, 36, 44 - wy);
        ctx.fillStyle = "rgba(190,230,255,0.9)"; ctx.fillRect(-18, wy, 36, 2);
        ctx.restore();
      }
      body(); ctx.strokeStyle = "rgba(40,46,56,0.75)"; ctx.lineWidth = 1.2; ctx.stroke();
      ctx.fillStyle = "rgb(150,158,170)"; ctx.fillRect(-17, 10, 34, 3);
      ctx.restore();
    }
    function draw() {
      const { ctx } = cv; cv.clear(); D.bg(cv);
      const { W, H, cx, cy, R } = geo(), r = sR.get(), A = AP();
      const q = ratio();
      const mark = q <= 2 ? Math.acos(1 - q / 2) : q < 5 ? Math.acos((2 - q) / 3) : Math.PI;
      cv.state = { beta, dir, mode, px, py, spin, drops, cx, cy, R, mark };
      /* 鐵架上的轉軸：水桶綁在繩子一端，在鉛直面上繞著轉軸甩 */
      A.labRoom(ctx, W, H, H - 20, { window: { x: W * 0.78, y: H * 0.06, w: Math.min(140, W * 0.17), h: H * 0.3 } });
      const rod = Math.max(44, cx - R - 70);
      A.standRod(ctx, rod, H - 18, cy - 30);
      A.crossArm(ctx, rod, cy-6, cx);
      D.ring(ctx, cx, cy, R, PL.theme.pale(0.35), 1.4, [5, 5]);
      // 最高點的門檻：頂點速率要 ≥ √(gr)
      const vmin = Math.sqrt(g * r), vt2 = speed2(Math.PI), ok = q >= 5;
      D.line(ctx, cx, cy - R - 8, cx, cy - R + 8, ok ? PL.col("ok", "#3fb950") : PL.col("danger"), 2);
      const color = ok ? PL.col("ok") : PL.col("danger");
      D.text(ctx, "v₀ = " + PL.fmt(sV.get(), 1) + " m/s", 16, 23, { color: PL.col("text"), size: 12, weight: "700" });
      D.text(ctx, "√(5gr) = " + PL.fmt(Math.sqrt(5 * g * r), 2) + " m/s", W - 16, 23, { color, size: 12, align: "right", weight: "700" });
      const event = q <= 2 ? "折り返し" : q < 5 ? "張力がゼロ" : "頂点を通過";
      D.text(ctx, event + "  " + PL.fmt(mark * 180 / Math.PI, 1) + "°", 16, 45, { color, size: 11, weight: "700" });
      // q = v₀²/(gr) 的兩條界線是 2（剛到水平）與 5（剛能過頂）。
      const qx=150,qy=68,qUnit=(W-qx-18)/10.5;
      D.text(ctx,"v₀²/(gr) = "+PL.fmt(q,2),16,qy+4,{color:PL.col("text"),size:11,weight:"700"});
      D.line(ctx,qx,qy,W-18,qy,PL.theme.pale(.18),8);
      D.line(ctx,qx,qy,qx+q*qUnit,qy,color,7);
      for(const n of [2,5]){
        const x=qx+n*qUnit;
        D.line(ctx,x,qy-8,x,qy+8,PL.col("text"),1.4);
        D.text(ctx,String(n),x,qy+22,{color:PL.col("text"),size:10.5,weight:"700",align:"center"});
      }
      D.disc(ctx,qx+q*qUnit,qy,4,{fill:PL.col("panel-solid"),stroke:color,width:2});
      ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(cx, cy, R, Math.PI / 2, Math.PI / 2 - mark, true); ctx.stroke(); ctx.restore();
      D.disc(ctx, cx + R * Math.sin(mark), cy + R * Math.cos(mark), 4, { fill: color });
      A.brassDisc(ctx, cx, cy, 6);
      if (mode === "circle") {
        const ax = cx + R * Math.sin(beta), ay = cy + R * Math.cos(beta);
        A.cord(ctx, cx, cy, ax, ay);
        bucket(ctx, ax, ay, -beta, 1);
        const v2 = Math.max(0, speed2(beta)), v = Math.sqrt(v2), T = m * v2 / r + m * g * Math.cos(beta);
        const bxm = ax + 36 * Math.sin(beta), bym = ay + 36 * Math.cos(beta);
        // Compare both forces on one scale throughout the turn. At
        // the critical top, tension can shrink continuously to zero.
        const scaleN = Math.min(3.45, (R - 15) / (m * (100 / r + g)));
        const tl = Math.max(0, T) * scaleN;
        if (tl > .5) D.arrow(ctx, ax, ay, ax - Math.sin(beta) * tl, ay - Math.cos(beta) * tl,
          { color: PL.col("danger"), width: 2.4, label: "T", lx: 12, ly: 5 });
        D.line(ctx, bxm, bym, bxm, bym + m * g * scaleN, "#f9f3df", 5);
        D.arrow(ctx, bxm, bym, bxm, bym + m * g * scaleN, { color: PL.col("warn"), width: 2.4, label: "mg", lx: -37, ly: 10 });
        D.text(ctx, "T = " + PL.fmt(Math.max(0, T), 2) + " N", W - 16, 45,
          { color: PL.col("text"), size: 11, align: "right", weight: "700" });
        const dx=dir*Math.cos(beta),dy=-dir*Math.sin(beta),vl=12+v*7;
        if(v>.01)D.arrow(ctx,bxm+dx*12,bym+dy*12,bxm+dx*vl,bym+dy*vl,{color:PL.col("accent-2"),width:2.4,head:Math.min(8,v*4),label:"v"});
        vX0 = bxm + 12;
      } else {
        bucket(ctx, px, py, spin, 0.15);
        drops.forEach(d => D.disc(ctx, d.x, d.y, d.r, { fill: "rgba(70,160,235,0.85)" }));
        D.text(ctx, "糸がたるみ、バケツが円軌道を離れる", cx, H - 30, { color: PL.col("danger"), size: 12, align: "center", weight: "700" });
      }
      if (mode === "circle" && beta === 0 && !anim.running) grip.place(vX0 + sV.get() * 7, cy + R + 36); else grip.hide();
      rTop.set(ok ? Math.sqrt(vt2) : "てっぺんに届かない", 2); rT.set(m * sV.get() * sV.get() / r + m * g, 1); rMin.set(vmin, 2);
    }
    const anim = PL.loop(dt => {
      if (dt) {
        const r = sR.get(), G = geo(), scale = G.R / r, q = ratio();
        const release = q > 2 && q < 5 ? Math.acos((2 - q) / 3) : Infinity;
        while (dt > 1e-9) {
          const h = Math.min(dt, 1 / 360); dt -= h;
          if (mode === "circle") {
            // 同一擺方程能連續通過折返點，只有在上半圈首次 T = 0 時鬆繩。
            const old = beta;
            omega -= .5 * h * g / r * Math.sin(beta);
            beta += h * omega;
            omega -= .5 * h * g / r * Math.sin(beta);
            dir = omega >= 0 ? 1 : -1;
            if (beta < release) continue;
            dt += h * (beta - release) / Math.max(1e-12, beta - old);
            beta = release;
            const v = Math.sqrt(Math.max(0, speed2(beta)));
            px = G.cx + G.R * Math.sin(beta); py = G.cy + G.R * Math.cos(beta);
            vx = v * Math.cos(beta); vy = -v * Math.sin(beta); mode = "projectile"; spin = -beta;
            for (let i = 0; i < 26; i++) {
              const u = (i * 17 % 26) / 26;
              drops.push({ x: px + 31 * Math.sin(beta) + (u - .5) * 20, y: py + 31 * Math.cos(beta),
                vx: vx * scale * (.72 + u * .5), vy: vy * scale * (.7 + ((i * 7) % 10) / 20), r: 1.5 + i % 3 });
            }
          } else {
            px += vx * scale * h; py += (vy + .5 * g * h) * scale * h; vy += g * h; spin -= h * 3;
            drops.forEach(d => { d.x += d.vx * h; d.y += (d.vy + .5 * g * scale * h) * h; d.vy += g * scale * h; });
            if (py > cv.H + 40) { reset(); break; }
          }
        }
      }
      draw();
    });
    cv.onResize(draw); anim.start();
    return { stop() { anim.stop(); cv.destroy(); }, rerender: draw };
  }});
})();
