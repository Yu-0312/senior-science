/* 牆面摩擦、繩索平衡、滑輪與輸送帶 */
(function () {
  "use strict";
  const PL = window.PhysicsLab, D = PL.draw;
  const MC = () => PL.col("m-color", "#ff8a65");

  /* 題型：水平推力壓住鉛直牆面的摩擦力 */
  PL.register("wall-friction", { build(root) {
    const L = PL.ui.layout(root, { controls: "bottom", chrome: "quiet" });
    const cv = PL.canvas.create(L.canvasWrap, 0.58, 900, { minH: 390 });
    let y = 0, v = 0, released = false;
    PL.ui.section(L.controls, "よくある場面");
    const sM = PL.ui.slider(L.controls, { label: "物体の質量 m", min: 0.5, max: 4, step: 0.5, value: 2, unit: "kg", digits: 1, onInput: () => draw(), onReset: reset });
    const sF = PL.ui.slider(L.controls, { label: "水平に押す力 F", min: 5, max: 200, step: 1, value: 60, unit: "N", digits: 0, onInput: () => draw(), onReset: reset });
    const sMs = PL.ui.slider(L.controls, { label: "静止摩擦係数 μₛ", min: 0.2, max: 0.9, step: 0.02, value: 0.4, unit: "", digits: 2, onInput: () => draw(), onReset: reset });
    const sMk = PL.ui.slider(L.controls, { label: "動摩擦係数 μₖ", min: 0.1, max: 0.7, step: 0.02, value: 0.3, unit: "", digits: 2, onInput: () => draw(), onReset: reset });
    const presets = PL.ui.chipGroup(L.controls, { value: "hold", options: [
      { value: "hold", label: "しっかり静止" }, { value: "critical", label: "ぎりぎりすべり落ちない" }, { value: "slip", label: "摩擦が足りない" }
    ], onChange: value => {
      if (value === "hold") { sM.set(2); sMs.set(0.4); sMk.set(0.3); sF.set(60); }
      if (value === "critical") { sM.set(2); sMs.set(0.4); sMk.set(0.3); sF.set(49); }
      if (value === "slip") { sM.set(2); sMs.set(0.4); sMk.set(0.3); sF.set(32); }
      reset();
    }});
    const row = PL.ui.buttonRow(L.controls);
    PL.ui.button(row, "物体をはなす", () => { reset(); released = true; if (model().sliding) anim.start(); else draw(); }, { primary: true, trigger: true });
    PL.ui.button(row, "リセット", reset);
    PL.ui.note(L.controls, "静止しているとき、摩擦力は重力とつり合うだけでよいので <b>fₛ = mg</b> です。押す力を大きくしても、N と最大摩擦力が大きくなるだけです。 ");
    const rN = PL.ui.readout(L.readouts, { label: "垂直抗力 N", unit: "N" });
    const rFriction = PL.ui.readout(L.readouts, { label: "実際の摩擦力 f", unit: "N" });
    const rLimit = PL.ui.readout(L.readouts, { label: "最大摩擦力", unit: "N" });
    const rState = PL.ui.readout(L.readouts, { label: "判断の結果" });
    const cc = PL.ui.chart(PL.ui.charts(root), { title: "押す力と最大摩擦力", cap: "緑の線は最大摩擦力 μₛF です。これが mg より大きければ、実際の静止摩擦力は mg のままです。" });
    function model() {
      const m = sM.get(), F = sF.get(), mg = m * 9.8, fsMax = sMs.get() * F;
      const sliding = fsMax + 1e-9 < mg;
      const muK = Math.min(sMk.get(), sMs.get());
      const f = sliding ? muK * F : mg;
      return { m, F, mg, fsMax, sliding, f, a: sliding ? (mg - f) / m : 0 };
    }
    let rp = null;
    function reset() { y = 0; v = 0; released = false; if (rp) rp.clear(); draw(); }
    let pushX0 = 0;
    const grip = PL.ui.handle(cv, { slider: sF, label: "矢印の根元を引く（押す力 F）", toValue: px => (pushX0 - px) / 0.47 });
    function draw() {
      const { ctx, W, H } = cv; cv.clear(); D.bg(cv);
      const q = model(), wallX = W * 0.72, bw = Math.min(68, 42 + q.m * 7), bh = 38 + q.m * 4;
      const minY = 46, maxY = H - bh - 50, by = PL.clamp(H * 0.46 + y, minY, maxY), bx = wallX - bw - 1;
      cv.state = { by, H, bh, f: q.f };
      const AP = PL.apparatus;
      AP.labRoom(ctx, W, H, H - 22, { bench: "wood" });
      AP.wallBlock(ctx, wallX, 0, H - 22, W - wallX, { dir: 1 });
      AP.massBlock(ctx, bx + bw / 2, by + bh, bw, bh, { color: MC(), noShadow: true });
      D.text(ctx, q.m + " kg", bx - 6, by + bh + 14, { color: PL.col("text"), size: 11.5, align: "right", weight: "700" });
      if (rp) rp.mark(bx + bw / 2, by + bh / 2);
      // 手把物體壓在牆上：推力的來源
      AP.hand(ctx, bx - 2, by + bh / 2, 1, 1.05);
      const cy = by + bh / 2, forceScale = 0.47;
      // 推力箭頭改成不封頂（0.47 px/N，200 N 時 94 px），尾端就能當把手：往左拉越長、推得越用力
      const pushLen = q.F * 0.47;
      D.arrow(ctx, bx - 70 - pushLen, cy - 32, bx - 70, cy - 32, { color: PL.col("accent-2"), width: 2.6, label: "押す力 F", lx: -15, ly: -12 });
      pushX0 = bx - 70; grip.place(bx - 70 - pushLen, cy - 32);
      D.arrow(ctx, bx + bw - 4, cy - 15, bx + bw - 4 - q.F * forceScale, cy - 15, { color: "#8db7ff", width: 2.3, label: "N", lx: -15 });
      const verticalScale = Math.min(2.8, 56 / q.mg, (cy - 158) / q.mg, (H - cy - 28) / q.mg);
      D.arrow(ctx, bx + bw / 2, by + bh / 2, bx + bw / 2, by + bh / 2 + verticalScale * q.mg, { color: PL.col("warn"), width: 2.3, label: "mg", lx: -24, ly: Math.max(3, bh / 2 + 16 - verticalScale * q.mg) });
      const fLen = q.f * verticalScale;      // 手機上物體就在卡片下面，箭頭不伸進卡片
      D.arrow(ctx, wallX - 9, cy, wallX - 9, cy - fLen, { color: q.sliding ? PL.col("danger") : "#7ee0c0", width: 2.4 });
      if (fLen > 0) D.text(ctx, q.sliding ? "fₖ" : "fₛ", wallX - 14, Math.min(cy - fLen - 5, cy - 35),
        { color: q.sliding ? PL.col("danger") : "#7ee0c0", size: 12, weight: "700" });
      D.text(ctx, released ? (q.sliding ? "摩擦が足りない：物体がすべり落ちる" : "力がつり合っている：静止したまま") : "押す力を決めて手を離すと？", 24, 30, { color: q.sliding ? PL.col("danger") : "#7ee0c0", size: 12 });
      /*
       * 「動摩擦係數 μₖ」原本只在物體真的開始下滑之後才影響畫面。
       * 物理上沒錯，但學生在靜止狀態拉這根滑桿會以為它壞了，
       * 也就學不到「一旦滑動，摩擦力會掉到比最大靜摩擦更小」這個重點。
       *
       * 改成兩條並排的對照棒：上面是最大靜摩擦 μₛN，下面是動摩擦 μₖN，
       * 再畫一條重力的參考線。μₖ 的棒子隨滑桿即時變化，
       * 而「動摩擦棒比靜摩擦棒短」這件事一眼就看得到。
       */
      const sx = 28, sy = 72, sw = Math.min(190, W * 0.32);      // 放在左上：物體往下滑時，手和箭頭才不會被卡片蓋住
      AP.infoCard(ctx, sx - 12, sy - 26, sw + 170, 91);
      const ratioS = q.fsMax / q.mg, FULL = Math.max(1.5, ratioS * 1.08), need = sx + sw / FULL;      // 整條長是重力的 1.5 倍，虛線是剛好 1 倍；以前截在 1，撐得住時棒子也不會超過虛線
      // 靠牆的情形，正向力就是水平推力本身（模型裡叫 q.F，不是 q.N）。
      // 第一版誤用 q.N，算出 NaN，長條完全沒畫出來——量化稽核抓到了這個錯。
      const ratioK = Math.min(sMk.get(), sMs.get()) * q.F / q.mg;
      D.text(ctx, "最大摩擦力 ÷ 重力", sx, sy - 10, { color: PL.col("text-dim"), size: 11 });
      [[0, ratioS, "最大摩擦力 ", q.sliding ? PL.col("danger") : "#4dd0a0"],
       [16, ratioK, "動摩擦力 ", PL.col("warn")]].forEach(([dy, ratio, lab, cc2]) => {
        D.rect(ctx, sx, sy + dy, sw, 10, { fill: PL.theme.pale(0.10), r: 5 });
        D.rect(ctx, sx, sy + dy, sw * Math.min(1, ratio / FULL), 10, { fill: cc2, r: 5 });
        D.text(ctx, lab + PL.fmt(ratio, 2) + " 倍", sx + sw + 8, sy + dy + 9,
          { color: cc2, size: 9.5 });
      });
      // 重力那條線：摩擦棒超過它就撐得住，沒超過就會滑
      D.line(ctx, need, sy - 4, need, sy + 30, PL.col("text-faint"), 1.4, [3, 3]);
      D.text(ctx, "支えるのに必要な力", sx + sw + 8, sy - 8, { color: PL.col("text-faint"), size: 9.5 });
      // 只增加水平推力時，靜摩擦仍等於 mg。多出來的是上限與需求之差。
      const margin=q.fsMax-q.mg, critical=Math.abs(margin)<1e-9;
      const ink=critical?PL.col("warn"):q.sliding?PL.col("danger"):PL.col("ok");
      if(!q.sliding&&!critical)D.rect(ctx,need,sy,sw*(ratioS-1)/FULL,10,{fill:PL.col("ok"),r:2});
      D.line(ctx,sx,sy+35,sx+sw+144,sy+35,PL.theme.pale(.18),1);
      D.text(ctx,"μₛN − mg = "+(critical?"0":(margin>0?"+":"")+PL.fmt(margin,2))+" N",sx,sy+54,{color:ink,size:11,weight:"700"});
      D.text(ctx,(q.sliding?"fₖ":"fₛ")+" = "+PL.fmt(q.f,2)+" N",sx+sw+144,sy+54,{color:PL.col("text"),size:11,align:"right",weight:"700"});
      D.line(ctx, wallX - 2, by, wallX - 2, by + bh, q.sliding ? PL.col("danger") : "#4dd0a0", 3.2);
      if (y > 0) D.line(ctx, wallX - 2, H * .4, wallX - 2, by, PL.col("warn"), 2, [4, 3]);
      rN.set(q.F, 1); rFriction.set(q.f, 1); rLimit.set(q.fsMax, 1); rState.set(q.sliding ? "すべり落ちる" : "静止");
      cc.clear();
      const ymax = Math.max(q.mg * 1.35, sMs.get() * 200 * 1.05, 10);
      const g = PL.graph(cc, { x: 42, y: 16, w: cc.W - 56, h: cc.H - 40 }, { x0: 0, x1: 200, y0: 0, y1: ymax });
      g.frame({ xlabel: "押す力 F (N)", ylabel: "力 (N)" }); g.grid(5, 4);
      g.fn(x => sMs.get() * x, { color: "#4dd0a0", width: 2.2 });
      g.hline(q.mg, { color: PL.col("warn"), dash: [4, 3], width: 1.4 });
      g.label(4, q.mg, "必要な fₛ = mg", { color: PL.col("warn"), size: 10, dy: -5 });
      g.dot(q.F, q.fsMax, { color: MC(), glow: MC() });
    }
    const anim = PL.loop(dt => {
      if (dt && released) {
        const q = model();
        if (q.sliding) { v += q.a * dt; y += v * dt * 34; if (y > cv.H * 0.42) { y = cv.H * 0.42; v = 0; rp.end(); } }
      }
      draw();
    });
    rp = PL.motion.replay(cv, { loop: anim, label: "物体（元の位置にもどすと、またはなせる）",
      snapshot: () => ({ y, v }), restore: q => { y = q.y; v = q.v; },
      reset: () => { y = 0; v = 0; released = true; }, redraw: draw });
    cv.onResize(draw); cc.onResize(draw); draw();
    return { stop() { anim.stop(); cv.destroy(); cc.destroy(); }, rerender: draw };
  }});

  /* 題型：推動下方物體時，上方物體受靜摩擦帶動 */
  PL.register("stacked-block-friction", { build(root) {
    const L = PL.ui.layout(root, { controls: "bottom", chrome: "quiet" });
    const cv = PL.canvas.create(L.canvasWrap, 0.58, undefined, { minH: 290 });
    let xTop = 0, xBottom = 0, vTop = 0, vBottom = 0, released = false;
    PL.ui.section(L.controls, "重ねた物体のパラメータ");
    const sTop = PL.ui.slider(L.controls, { label: "上の質量 m₁", min: 0.5, max: 4, step: 0.5, value: 1, unit: "kg", digits: 1, onInput: () => draw(), onReset: reset });
    const sBottom = PL.ui.slider(L.controls, { label: "下の質量 m₂", min: 0.5, max: 6, step: 0.5, value: 3, unit: "kg", digits: 1, onInput: () => draw(), onReset: reset });
    const sF = PL.ui.slider(L.controls, { label: "下の物体を押す力 F", min: 0, max: 100, step: 1, value: 20, unit: "N", digits: 0, onInput: () => draw(), onReset: reset });
    const sMs = PL.ui.slider(L.controls, { label: "静止摩擦係数 μₛ", min: 0.05, max: 0.9, step: 0.02, value: 0.5, unit: "", digits: 2, onInput: () => draw(), onReset: reset });
    const sMk = PL.ui.slider(L.controls, { label: "動摩擦係数 μₖ", min: 0.05, max: 0.7, step: 0.02, value: 0.35, unit: "", digits: 2, onInput: () => draw(), onReset: reset });
    const row = PL.ui.buttonRow(L.controls);
    PL.ui.button(row, "押す", () => { reset(); released = true; anim.start(); }, { primary: true, trigger: true });
    PL.ui.button(row, "リセット", reset);
    PL.ui.note(L.controls, "下の物体が右に押されると、上の物体は下の物体に対して<b>左にすべろう</b>とするので、上の物体が受ける摩擦力は右向きです。 ");
    const rNeed = PL.ui.readout(L.readouts, { label: "必要な摩擦力", unit: "N" });
    const rMax = PL.ui.readout(L.readouts, { label: "最大摩擦力", unit: "N" });
    const rA = PL.ui.readout(L.readouts, { label: "上の物体の加速度", unit: "m/s²" });
    const rState = PL.ui.readout(L.readouts, { label: "判断の結果" });
    const cc = PL.ui.chart(PL.ui.charts(root), { title: "必要な摩擦力と最大摩擦力", cap: "まず 2 つの物体をひとまとめにして a を求め、f = m₁a で静止摩擦力が足りるか確かめます。" });
    function model() {
      const m1 = sTop.get(), m2 = sBottom.get(), F = sF.get(), fNeed = m1 * F / (m1 + m2), fMax = sMs.get() * m1 * 9.8;
      const grip = fNeed <= fMax + 1e-9;
      const muK = Math.min(sMk.get(), sMs.get());
      const f = grip ? fNeed : muK * m1 * 9.8;
      return { m1, m2, F, fNeed, fMax, grip, f, aTop: f / m1, aBottom: grip ? F / (m1 + m2) : (F - f) / m2 };
    }
    let rp = null;
    function reset() { xTop = xBottom = vTop = vBottom = 0; released = false; if (rp) rp.clear(); draw(); }
    let pushX0 = 0;
    const grip = PL.ui.handle(cv, { slider: sF, label: "下の物体を押す力 F（矢印を引く）", toValue: px => (px - pushX0) / 0.86 });
    function draw() {
      const { ctx, W, H } = cv; cv.clear(); D.bg(cv);
      const q = model(), gy = H * 0.72, cx = Math.max(136, W * .28);
      const step = Math.min(8, Math.max(1, (W - cx - 190) / 26)), shiftTop = xTop * step, shiftBottom = xBottom * step;
      const AP = PL.apparatus;
      AP.labRoom(ctx, W, H, gy, { bench: "wood" });
      const lowerW = Math.min(160, 92 + q.m2 * 11), lowerH = 48, upperW = Math.min(112, 60 + q.m1 * 12), upperH = 40;
      const lowerX = cx + shiftBottom, upperX = cx + shiftTop;
      cv.state = { xTop, xBottom, grip: q.grip, f: q.f };
      AP.massBlock(ctx, lowerX, gy, lowerW, lowerH, { color: "#ffab80", label: "m₂" });
      if (rp) rp.mark(lowerX, gy - lowerH / 2);
      AP.massBlock(ctx, upperX, gy - lowerH, upperW, upperH, { color: MC(), label: "m₁", noShadow: true });
      if (!released || xBottom < 0.3) AP.hand(ctx, lowerX - lowerW / 2 - 1, gy - lowerH / 2, 1, Math.min(1.15, (cx - lowerW / 2 - 2) / 65));
      // 推力箭頭 0.86 px/N（100 N 時 86 px），不再封頂，尖端就是把手
      D.arrow(ctx, lowerX + lowerW / 2, gy - 18, lowerX + lowerW / 2 + q.F * 0.86, gy - 18, { color: PL.col("accent-2"), width: 2.6, label: "F" });
      pushX0 = lowerX + lowerW / 2; grip.place(pushX0 + q.F * 0.86, gy - 18);
      if (q.F < 2) D.ring(ctx, pushX0 + q.F * .86, gy - 18, 4, PL.col("accent-2"), 2);
      const blue = PL.col("accent-2"), warn = PL.col("warn"), yp = gy - lowerH;
      D.line(ctx, upperX, yp - 12, upperX, yp, blue, 3);
      D.line(ctx, lowerX, yp, lowerX, yp + 12, blue, 3);
      if (!q.grip && lowerX > upperX) D.line(ctx, upperX, yp, lowerX, yp, warn, 3);
      // 比較接觸面所需與可供的摩擦力，兩列共用零點、刻度，避免用外力門檻代替靜摩擦上限。
      const x0 = W < 450 ? 115 : 142, length = W - x0 - 85, scale = length / Math.max(20, q.fNeed, q.fMax);
      D.text(ctx, "F = " + q.F + " N", W - 22, 30, { color: blue, weight: "700", size: 11, align: "right" });
      [[q.fNeed, "必要な摩擦力", blue], [q.fMax, "最大摩擦力", warn]].forEach(([mag, name, color], i) => {
        const y = 55 + i * 24;
        D.text(ctx, name, x0 - 12, y + 4, { color, align: "right", weight: "700", size: 11 });
        D.rect(ctx, x0, y - 5, length, 10, { fill: PL.theme.pale(.14), r: 3 });
        if (mag > 0) D.rect(ctx, x0, y - 5, mag * scale, 10, { fill: color, r: 3 });
        D.text(ctx, PL.fmt(mag, 2) + " N", W - 22, y + 4, { color, align: "right", weight: "700", size: 11 });
      });
      D.line(ctx, x0 + q.fMax * scale, 46, x0 + q.fMax * scale, 88, warn, 1.5, [3, 3]);
      // 兩支摩擦力箭頭都畫在接觸面旁邊的空白處，不壓在木塊與 m₁、m₂ 的字上
      const fx1 = upperX + upperW / 2 + 5, fx2 = upperX - upperW / 2 - 5, fy = gy - lowerH - 7, fl = Math.max(0, Math.min(60, q.f * 3, fx2 - 6));
      const narrow = W < 540;
      D.arrow(ctx, fx1, fy, fx1 + fl, fy, { color: "#7ee0c0", width: 2.2, label: narrow ? "上段の f" : "上が受ける f" });
      D.arrow(ctx, fx2, fy, fx2 - fl, fy, { color: PL.col("danger"), width: 2.2 });
      D.text(ctx, narrow ? "下段の f" : "下が受ける f", fx2 - 3, fy - 10, { color: PL.col("danger"), size: 12, align: "right" });
      const status = narrow ? (q.grip ? "滑らず一緒に加速" : "上の物体が下の物体に対して後ろに滑る")
        : (q.grip ? "静止摩擦力が足りている：2 つの物体がいっしょに加速する" : "静止摩擦力が足りない：上の物体が下の物体に対して後ろへすべる");
      D.text(ctx, status, 24, 30, { color: q.grip ? "#7ee0c0" : PL.col("danger"), size: 12 });
      rNeed.set(q.fNeed, 2); rMax.set(q.fMax, 2); rA.set(q.aTop, 2); rState.set(q.grip ? "物体のあいだですべらない" : "物体のあいだですべる");
      cc.clear();
      const ymax = Math.max(q.fMax * 1.3, sTop.get() * 100 / (sTop.get() + sBottom.get()) * 1.1, 5);
      const g = PL.graph(cc, { x: 42, y: 16, w: cc.W - 56, h: cc.H - 40 }, { x0: 0, x1: 100, y0: 0, y1: ymax });
      g.frame({ xlabel: "押す力 F (N)", ylabel: "摩擦力 (N)" }); g.grid(5, 4);
      g.fn(x => q.m1 * x / (q.m1 + q.m2), { color: MC(), width: 2.2 });
      g.hline(q.fMax, { color: PL.col("warn"), dash: [4, 3], width: 1.4 });
      g.label(2, q.fMax, "最大摩擦力", { color: PL.col("warn"), size: 10, dy: -5 });
      g.dot(q.F, q.fNeed, { color: PL.col("accent-2"), glow: PL.col("accent-2") });
    }
    const anim = PL.loop(dt => {
      if (dt && released) {
        const q = model();
        xTop += vTop * dt + .5 * q.aTop * dt * dt;
        xBottom += vBottom * dt + .5 * q.aBottom * dt * dt;
        vTop += q.aTop * dt;
        vBottom += q.aBottom * dt;
        // End the contact model at the edge: after that a torque and
          // possible tipping must be considered.
          const edge = Math.min(59, (92 + q.m2 * 11) / 2);
          const f = Math.min(1, 26 / (xBottom || 26), edge / (8 * Math.max(.01, xBottom - xTop)));
          if (f < 1) { xTop *= f; xBottom *= f; rp.end(); }      // 推到桌邊就停；拖回起點（或再按播放）重來
      }
      draw();
    });
    rp = PL.motion.replay(cv, { loop: anim, label: "下の木片（始点にもどすと、もう一度押せる）",
      snapshot: () => ({ xTop, xBottom, vTop, vBottom }),
      restore: q => { ({ xTop, xBottom, vTop, vBottom } = q); },
      reset: () => { xTop = xBottom = vTop = vBottom = 0; released = true; }, redraw: draw });
    cv.onResize(draw); cc.onResize(draw); draw();
    return { stop() { anim.stop(); cv.destroy(); cc.destroy(); }, rerender: draw, teacherFrame: reset };
  }});

  /* 題型：兩條繩子共同懸掛重物
   *
   * 舊版是一張定格的受力圖。真實的繩子會微微伸長：手托住重物再放開，重物會往下掉、
   * 被兩條繩拉住後上下（拉偏的話還會左右）擺盪，最後停在兩繩張力與重力平衡的位置。
   * 這裡把兩條繩當成很硬的彈性繩，剛好在平衡點時伸長量給出公式算出的 Tₗ、Tᵣ；
   * 張力箭頭跟著實際伸長量變化，晃動停下後就落在讀數的值上。
   */
  PL.register("two-rope-equilibrium", { build(root) {
    const L = PL.ui.layout(root, { controls: "bottom", chrome: "quiet" });
    const cv = PL.canvas.create(L.canvasWrap, 0.58, undefined, { minH: 292 });
    PL.ui.section(L.controls, "つるし方の条件");
    const sM = PL.ui.slider(L.controls, { label: "おもりの質量 m", min: 0.5, max: 12, step: 0.5, value: 4, unit: "kg", digits: 1, onInput: () => draw() });
    const sL = PL.ui.slider(L.controls, { label: "左の糸と水平のなす角 θₗ", min: 12, max: 78, step: 1, value: 45, unit: "°", digits: 0, onInput: () => draw() });
    const sR = PL.ui.slider(L.controls, { label: "右の糸と水平のなす角 θᵣ", min: 12, max: 78, step: 1, value: 45, unit: "°", digits: 0, onInput: () => draw() });
    const presets = PL.ui.chipGroup(L.controls, { value: "symmetric", options: [
      { value: "symmetric", label: "左右対称につるす" }, { value: "uneven", label: "角度が違う" }, { value: "flat", label: "糸が水平に近い" }
    ], onChange: value => {
      if (value === "symmetric") { sL.set(45); sR.set(45); }
      if (value === "uneven") { sL.set(30); sR.set(60); }
      if (value === "flat") { sL.set(18); sR.set(18); }
      draw();
    }});
    PL.ui.note(L.controls, "2 本の糸が水平に近いほど、同じ上向きの成分を出すために張力が急に大きくなります。再生を押すとおもりをはなし、ゆれてからつり合いの位置で止まるのが見られます。おもりを引いてはなしたり、2 本の柱のてっぺんの輪をドラッグして糸の角度を変えたりもできます。 ");
    const rTL = PL.ui.readout(L.readouts, { label: "左の糸の張力 Tₗ", unit: "N" });
    const rTR = PL.ui.readout(L.readouts, { label: "右の糸の張力 Tᵣ", unit: "N" });
    const rV = PL.ui.readout(L.readouts, { label: "鉛直成分の合計", unit: "N" });
    const rState = PL.ui.readout(L.readouts, { label: "つり合いの判断" });
    const cc = PL.ui.chart(PL.ui.charts(root), { title: "左の糸の角度と張力", cap: "右の糸の角度を固定すると、左の糸が水平に近いほど 2 本の糸の張力は大きくなります。" });
    function model(leftDeg, rightDeg) {
      const m = sM.get(), l = (leftDeg == null ? sL.get() : leftDeg) * Math.PI / 180, r = (rightDeg == null ? sR.get() : rightDeg) * Math.PI / 180;
      const mg = m * 9.8, denom = Math.sin(l + r);
      return { m, l, r, mg, tl: mg * Math.cos(r) / denom, tr: mg * Math.cos(l) / denom };
    }
    /*
     * 繩結（與重物）的位移 p（px，相對平衡點）與速度 vel（px/s）。
     * 繩子的彈性常數取「受力較大的那條在平衡時伸長 STRETCH px」，所以不論多重都只晃幾個像素到十幾個像素；
     * 畫面上 1 m 當作 PX_PER_M px，用來把 N/kg 換成 px/s²。
     */
    const STRETCH = 9, PX_PER_M = 100;
    // 手要把重物托高多少，兩條繩才都鬆掉：繩越平，往上抬造成的縮短越少，要抬得越高
    const hold = () => Math.min(50, STRETCH / Math.sin(Math.min(sL.get(), sR.get()) * Math.PI / 180) + 3);
    let p = { x: 0, y: -hold() }, vel = { x: 0, y: 0 }, grabbed = false, geo = null, fromBalance = false;
    function ropes(q) {
      const k = Math.max(q.tl, q.tr) / STRETCH;
      return [
        { ax: geo.lx, ay: geo.ly, rest: geo.len - q.tl / k, k },
        { ax: geo.rx, ay: geo.ry, rest: geo.len - q.tr / k, k }
      ];
    }
    /* 繩結在 (x, y) 時兩條繩的張力（只拉不推：繩子鬆了張力就是 0） */
    function tensions(q, x, y) {
      return ropes(q).map(r => {
        const dx = r.ax - x, dy = r.ay - y, d = Math.hypot(dx, dy) || 1, ext = d - r.rest;
        return { T: ext > 0 ? r.k * ext : 0, ux: dx / d, uy: dy / d, slack: ext <= 0, d, rest: r.rest };
      });
    }
    function step(dt) {
      if (!geo || grabbed || !(dt > 0)) return;
      if (fromBalance) { fromBalance = false; p.y = -hold(); clock.seek(dt); }
      const q = model();
      let left = Math.min(dt, 0.1);
      while (left > 1e-6) {
        const h = Math.min(left, 1 / 480);
        const ts = tensions(q, geo.cx + p.x, geo.cy + p.y);
        const fx = ts[0].T * ts[0].ux + ts[1].T * ts[1].ux, fy = ts[0].T * ts[0].uy + ts[1].T * ts[1].uy + q.mg;
        vel.x += (fx / q.m * PX_PER_M - 1.6 * vel.x) * h; vel.y += (fy / q.m * PX_PER_M - 1.6 * vel.y) * h;
        p.x += vel.x * h; p.y += vel.y * h; left -= h;
      }
    }
    const clock = PL.motion.clock(dt => { step(dt); draw(); });
    const grip = PL.ui.handle(cv, { label: "おもり（引いてからはなす）",
      onDrag: (x, y) => {
        if (!geo) return;
        grabbed = true; vel = { x: 0, y: 0 };
        const dx = x - geo.cx, dy = y - geo.blockMid - geo.cy, d = Math.hypot(dx, dy), lim = 46;
        p = d > lim ? { x: dx / d * lim, y: dy / d * lim } : { x: dx, y: dy };
        draw();
      },
      onRelease: () => { grabbed = false; if (!clock.running) clock.start(); } });
    // 吊環：沿著以繩結為圓心的圓弧拖，就是改繩子的仰角
    const ringL = PL.ui.handle(cv, { slider: sL, label: "左の輪を動かし θₗ を調整", toValue: (x, y) => Math.atan2(geo.cy - y, geo.cx - x) * 180 / Math.PI });
    const ringR = PL.ui.handle(cv, { slider: sR, label: "右の輪を動かし θᵣ を調整", toValue: (x, y) => Math.atan2(geo.cy - y, x - geo.cx) * 180 / Math.PI });
    function draw() {
      const { ctx, W, H } = cv; cv.clear(); D.bg(cv);
      const q = model(), cx = W * 0.5, len = Math.min(W * 0.27, H * 0.55);
      const cy = PL.clamp(len * 0.98 + 44, H * 0.48, Math.max(H * 0.48, H - 134));      // 繩子調到最陡，吊環也還在狀態文字下面
      const lx = cx - len * Math.cos(q.l), ly = cy - len * Math.sin(q.l), rx = cx + len * Math.cos(q.r), ry = cy - len * Math.sin(q.r);
      geo = { cx, cy, len, lx, ly, rx, ry, blockMid: 78 };  // 把手放在重物底緣，不蓋住質量標示
      // t = 0：手托著重物、繩子還鬆著；按播放才放手。跑過之後暫停：時間不走，直接停在平衡點。
      const fresh = clock.t === 0 && !clock.running;
      if (fresh || grabbed) fromBalance = false;
      if (fresh && !grabbed) { p = { x: 0, y: -hold() }; vel = { x: 0, y: 0 }; }
      const kx = cx + p.x, ky = cy + p.y;
      const ts = tensions(q, kx, ky);
      const AP = PL.apparatus;
      AP.labRoom(ctx, W, H, H - 20, { bench: "wood" });
      // 兩條繩各綁在一根立柱頂的吊環上
      [[lx, ly], [rx, ry]].forEach(pt => {
        AP.steel(ctx, pt[0] - 4, pt[1], 8, H - 20 - pt[1], 8);
        AP.steel(ctx, pt[0] - 16, H - 26, 32, 7, -6);
        AP.brassDisc(ctx, pt[0], pt[1], 5);
      });
      // 繩子：拉緊時是直線；鬆的時候往下垂成一條弧
      [[lx, ly, ts[0]], [rx, ry, ts[1]]].forEach(([ax, ay, t]) => {
        if (!t.slack) { AP.rope(ctx, ax, ay, kx, ky, 3, "#c8a46a"); return; }
        const sag = Math.sqrt(Math.max(0, t.rest * t.rest - t.d * t.d)) * 0.5;
        ctx.save(); ctx.strokeStyle = "#c8a46a"; ctx.lineWidth = 3; ctx.lineCap = "round";
        ctx.beginPath(); ctx.moveTo(ax, ay); ctx.quadraticCurveTo((ax + kx) / 2, (ay + ky) / 2 + sag, kx, ky); ctx.stroke(); ctx.restore();
      });
      ctx.strokeStyle = "rgb(150,160,176)"; ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.arc(kx, ky, 6, 0, Math.PI * 2); ctx.stroke();
      AP.rope(ctx, kx, ky + 6, kx, ky + 40, 2.4, "#c8a46a");
      AP.massBlock(ctx, kx, ky + 78, 68, 34, { color: MC(), label: q.m + " kg", hook: true, noShadow: true });
      if (fresh) AP.hand(ctx, kx, ky + 80, 1, 0.9, { ang: -Math.PI / 2 });
      grip.place(kx, ky + geo.blockMid);
      ringL.place(lx, ly); ringR.place(rx, ry);
      // 張力箭頭用「此刻」的張力：晃動時忽長忽短，停下來就是讀數的值
      const tl = ts[0].T, tr = ts[1].T;
      // 左下平衡三角形保持三力比例；繩上的箭頭是瞬時張力，虛線顯示鉛直投影。
      const unit = Math.min(70 / q.mg, Math.min(74, W * .135) / Math.max(q.tl, q.tr)), ex = 16, ey = H - 48;
      const hx = ex + unit * q.tl * Math.cos(q.l), hy = ey - unit * q.tl * Math.sin(q.l);
      const left = PL.theme.isLight() ? "#184e9c" : "#8db7ff", right = PL.theme.isLight() ? "#0e6d57" : "#7ee0c0";
      D.text(ctx, "つり合う力の比", ex, ey - 82, { color: PL.col("text-dim"), size: 11.5 });
      D.arrow(ctx, hx, ey, ex, hy, { color: left, head: 6 });
      D.arrow(ctx, ex, hy, hx, ey - unit * q.mg, { color: right, head: 6 });
      D.arrow(ctx, hx, ey - unit * q.mg, hx, ey, { color: PL.col("danger"), head: 6 });
      D.text(ctx, "mg", hx + 6, ey - unit * q.mg / 2 + 4, { color: PL.col("danger"), size: 11, weight: "700" });
      D.line(ctx, ex, hy, hx, hy, PL.col("text-dim"), 1, [3, 4]);
      cv.state = { dx: p.x, dy: p.y, left: q.l, right: q.r, len, tl, tr };
      // 兩繩各 45° 時的滿載張力作為共用量程，窄螢幕也保留三倍關係。
      const scale = Math.min(1.35, len * .68 / Math.max(12 * 9.8 / Math.SQRT2, tl, tr));
      ts.forEach(({T, ux, uy}, i) => {
        if (T <= .05) return;
        const color = i ? right : left, x = kx + ux * T * scale, y = ky + uy * T * scale;
        D.line(ctx, x, y, x, ky, color, 1.6, [3, 3]);
        D.line(ctx, x, ky, kx, ky, color, 1.2, [3, 3]);
        D.arrow(ctx, kx, ky, x, y, { color, width: 3.2, head: 10 });
        D.text(ctx, i ? "Tᵣ" : "Tₗ", x + (i ? 8 : -8), y + 12, { color, align: i ? "left" : "right", weight: "700", size: 13 });
      });
      D.text(ctx, "θₗ = " + sL.get() + "°", lx - 22, ly - 4, { color: left, size: 11, align: "right" });
      D.text(ctx, "θᵣ = " + sR.get() + "°", rx + 22, ry - 4, { color: right, size: 11 });
      const swing = Math.hypot(p.x, p.y) > 0.4 || Math.hypot(vel.x, vel.y) > 2;
      // 窄螢幕上兩個吊環把手就在最上面，狀態文字會被蓋住，乾脆不畫
      if (W >= 480) D.text(ctx, fresh ? "手でおもりを支えています。再生で手を離します"
        : swing ? "いまの Tₗ = " + PL.fmt(tl, 1) + " N、Tᵣ = " + PL.fmt(tr, 1) + " N" + (W < 560 ? "" : "（ゆれていて、張力が大きくなったり小さくなったりする）")
        : "静止：Tₗ、Tᵣ、mg の 3 力がつり合っている",
        16, 24, { color: PL.col("text"), size: 12, weight: "700" });
      rTL.set(q.tl, 1); rTR.set(q.tr, 1); rV.set(q.tl * Math.sin(q.l) + q.tr * Math.sin(q.r), 1); rState.set("ΣF_x = 0，ΣF_y = 0");
      cc.clear();
      let yMax = 0;
      for (let a = 12; a <= 78; a += 1) { const pp = model(a, sR.get()); yMax = Math.max(yMax, pp.tl, pp.tr); }
      const g = PL.graph(cc, { x: 42, y: 16, w: cc.W - 56, h: cc.H - 40 }, { x0: 12, x1: 78, y0: 0, y1: yMax * 1.1 });
      g.frame({ xlabel: "左の糸の角度 θₗ (°)", ylabel: "張力 (N)" }); g.grid(6, 4);
      g.fn(a => model(a, sR.get()).tl, { color: "#8db7ff", width: 2.2 });
      g.fn(a => model(a, sR.get()).tr, { color: "#7ee0c0", width: 2.2 });
      g.dot(sL.get(), q.tl, { color: "#8db7ff", glow: "#8db7ff" }); g.dot(sL.get(), q.tr, { color: "#7ee0c0", glow: "#7ee0c0" });
    }
    function teacherFrame() {
      clock.seek(30); fromBalance = true;
      p = { x: 0, y: 0 }; vel = { x: 0, y: 0 };
      draw();
    }
    cv.onResize(() => draw()); cc.onResize(() => draw()); draw();
    return { stop() { clock.stop(); cv.destroy(); cc.destroy(); }, rerender: () => draw(), teacherFrame };
  }});

  /* 題型：輸送帶與物體的相對滑動 */
  PL.register("conveyor-friction", { build(root) {
    const L = PL.ui.layout(root, { controls: "bottom", chrome: "quiet" });
    const cv = PL.canvas.create(L.canvasWrap, 0.58, undefined, { minH: 282 });
    let v = 0, t = 0, x = 0, running = false;
    PL.ui.section(L.controls, "ベルトコンベアと物体");
    const sBelt = PL.ui.slider(L.controls, { label: "ベルトの速さ u", min: -6, max: 6, step: 0.5, value: 3, unit: "m/s", digits: 1, onInput: () => draw(), onReset: reset });
    const sV0 = PL.ui.slider(L.controls, { label: "物体の初速度 v₀", min: -8, max: 8, step: 0.5, value: 0, unit: "m/s", digits: 1, onInput: reset });
    const sM = PL.ui.slider(L.controls, { label: "物体の質量 m", min: 0.5, max: 6, step: 0.5, value: 2, unit: "kg", digits: 1, onInput: () => draw(), onReset: reset });
    const sMu = PL.ui.slider(L.controls, { label: "動摩擦係数 μₖ", min: 0.05, max: 0.8, step: 0.05, value: 0.3, unit: "", digits: 2, onInput: () => draw(), onReset: reset });
    const presets = PL.ui.chipGroup(L.controls, { value: "catch", options: [
      { value: "catch", label: "ベルトが物体を引っぱる" }, { value: "brake", label: "物体のほうが速い" }, { value: "opposite", label: "逆向きに出会う" }
    ], onChange: value => {
      if (value === "catch") { sBelt.set(3); sV0.set(0); sMu.set(0.3); }
      if (value === "brake") { sBelt.set(2); sV0.set(6); sMu.set(0.3); }
      if (value === "opposite") { sBelt.set(3); sV0.set(-4); sMu.set(0.3); }
      reset();
    }});
    const row = PL.ui.buttonRow(L.controls);
    PL.ui.button(row, "ベルトにのせる", () => { reset(); running = true; anim.start(); }, { primary: true, trigger: true });
    PL.ui.button(row, "リセット", reset);
    PL.ui.note(L.controls, "右向きを正とします。<b>ベルトの速度 u と物体の速度 v</b>を比べ、u − v の符号から物体に働く摩擦力の向きを判断します。");
    const rF = PL.ui.readout(L.readouts, { label: "摩擦力の大きさ", unit: "N" });
    const rA = PL.ui.readout(L.readouts, { label: "物体の加速度", unit: "m/s²" });
    const rV = PL.ui.readout(L.readouts, { label: "いまの物体の速さ", unit: "m/s" });
    const rMatch = PL.ui.readout(L.readouts, { label: "同じ速さになるまでの時間の予想", unit: "s" });
    const cc = PL.ui.chart(PL.ui.charts(root), { title: "物体の速さとベルトの速さ", cap: "物体とベルトが同じ速さになると、もう相対的なすべりはなく、動摩擦力はなくなります。" });
    function model(speed) {
      const u = sBelt.get(), current = speed == null ? v : speed, delta = u - current, direction = Math.abs(delta) < 1e-8 ? 0 : Math.sign(delta);
      const f = direction * sMu.get() * sM.get() * 9.8, a = f / sM.get();
      const tMatch = Math.abs(u - sV0.get()) / Math.max(0.0001, sMu.get() * 9.8);
      return { u, current, direction, f, a, tMatch };
    }
    let rp = null;
    function reset() { v = sV0.get(); t = 0; x = 0; running = false; if (rp) rp.clear(); draw(); }
    // 放上輸送帶前，直接拖物體上方的速度箭頭決定初速（9 px 代表 1 m/s，可往左拖成負值）
    let vX0 = 0;
    const grip = PL.ui.handle(cv, { slider: sV0, label: "物体の初速度 v₀（矢印をドラッグ）", toValue: px => (px - vX0) / 9 });
    function draw() {
      const { ctx, W, H } = cv; cv.clear(); D.bg(cv);
      const q = model(), beltY = H * 0.64, beltX = 32, beltW = W - 64, beltH = 38;
      const AP = PL.apparatus;
      AP.labRoom(ctx, W, H, beltY + beltH + 46, { bench: "wood" });
      AP.conveyor(ctx, beltX, beltX + beltW, beltY, beltH, t * q.u * 22);
      // Both velocities on a common signed axis. The gap closes as the
      // box approaches belt speed, including when they start in opposition.
      const compact=W<565||H<300,axisY=compact?31:45;
      const axis = v => compact?W-83+v*8:W-122+v*11, c=PL.col("accent-2");
      D.line(ctx,axis(-8),axisY,axis(8),axisY,PL.col("text-dim"),1.2);
      for(let i=-8;i<=8;i++)D.line(ctx,axis(i),axisY-4,axis(i),axisY+(i?4:8),PL.col("text-dim"),1);
      D.line(ctx,axis(q.u),axisY,axis(v),axisY,"#5acaae",3);
      D.disc(ctx,axis(v),axisY,4.3,{fill:c});
      D.ring(ctx,axis(q.u),axisY,7,PL.col("warn"),2);
      D.text(ctx,"u − v = "+PL.fmt(q.u-v,2)+" m/s",axis(0),axisY-15,{color:PL.col("text"),align:"center",size:11.5});
      // 帶面運動方向
      if (q.u) for (let px = beltX + 40; px < beltX + beltW - 30; px += 90) D.arrow(ctx, px, beltY + beltH / 2, px + 18 * Math.sign(q.u), beltY + beltH / 2, { color: "#e8eef5", width: 1.6, head: 5 });
      const bx = W * 0.5 + PL.clamp(x * 22, -W * 0.24, W * 0.24), bw = 80, bh = 54, by = beltY - bh;
      cv.state = { bx, W, t, v, f: q.f };
      AP.crate(ctx, bx, beltY, bw, bh, { label: sM.get() + " kg" });
      if (rp) rp.mark(bx, beltY - bh / 2);
      if (q.direction) {
        const xf = bx + q.direction * Math.min(72, Math.abs(q.f) * 7), color = q.direction > 0 ? "#7ee0c0" : PL.col("danger");
        D.arrow(ctx, bx, by - 14, xf, by - 14, { color, width: 2.5 });
        D.text(ctx, "fₖ", bx - q.direction * 14, by - 10, { color, align: "center", size: 12, weight: "700" });
      }
      // 物體速度（相對地面）：和帶速比較，就知道摩擦力往哪邊
      const vy=compact?by-37:by-44,tip=bx+q.current*9;
      if(v)D.arrow(ctx,bx,vy,tip,vy,{color:c,width:2.2,head:7});
      else D.ring(ctx,bx,vy,4.5,c,2);
      // 速度放在箭尾外，不占用上面的相對速度軸或可拖曳的箭尖。
      const side=v<0?1:-1;
      D.text(ctx,"v = "+PL.fmt(q.current,1)+" m/s",bx+side*15,vy,{color:c,size:11,align:side<0?"right":"left",baseline:"middle"});
      vX0=bx;if(running)grip.hide();else grip.place(tip,vy);
      D.text(ctx, "ベルト u = " + PL.fmt(q.u, 1) + " m/s", beltX + 62, beltY + beltH + 32, { color: PL.col("text-dim"), size: 12 });
      const state = q.direction === 0 ? "同じ速さ：相対的なすべりなし" : q.direction > 0 ? "u > v、摩擦力は右向き" : "u < v、摩擦力は左向き";
      D.text(ctx,state,compact?11:24,compact?22:30,{color:q.direction===0?PL.col("ok"):PL.col("text-dim"),size:12,maxWidth:axis(-8)-(compact?26:40)});
      rF.set(Math.abs(q.f), 2); rA.set(q.a, 2); rV.set(q.current, 2); rMatch.set(q.tMatch, 2);
      cc.clear();
      const span = Math.max(1, q.tMatch * 1.3), vMin = Math.min(q.u, sV0.get(), 0) - 1, vMax = Math.max(q.u, sV0.get(), 0) + 1;
      const g = PL.graph(cc, { x: 42, y: 16, w: cc.W - 56, h: cc.H - 40 }, { x0: 0, x1: span, y0: vMin, y1: vMax });
      g.frame({ xlabel: "時刻 t (s)", ylabel: "速さ (m/s)" }); g.grid(5, 4);
      g.hline(q.u, { color: "#8db7ff", dash: [4, 3], width: 1.5 });
      g.fn(tt => { const p = model(sV0.get()); const vv = sV0.get() + p.a * tt; return p.direction > 0 ? Math.min(vv, p.u) : p.direction < 0 ? Math.max(vv, p.u) : p.u; }, { color: MC(), width: 2.4 });
      g.dot(Math.min(t, span), q.current, { color: PL.col("accent-2"), glow: PL.col("accent-2") });
    }
    const anim = PL.loop(dt => {
      if (dt && running) {
        const q = model();
        if (q.direction === 0) { v = q.u; running = false; rp.end(); }
        else {
          const left = (q.u - v) / q.a, h = Math.min(dt, left);
          x += v * h + 0.5 * q.a * h * h;
          v += q.a * h;
          t += h;
          if (h >= left) { v = q.u; running = false; rp.end(); }
        }
      }
      draw();
    });
    rp = PL.motion.replay(cv, { loop: anim, label: "物体（始点にもどすと、またベルトにのせられる）",
      snapshot: () => ({ v, t, x, running }), restore: q => { ({ v, t, x, running } = q); },
      reset: () => { v = sV0.get(); t = 0; x = 0; running = true; }, redraw: draw });
    cv.onResize(draw); cc.onResize(draw); draw();
    return { resetScene: reset, stop() { anim.stop(); cv.destroy(); cc.destroy(); }, rerender: draw };
  }});
  /* 段考題型：沿斜面外力改變時的摩擦力方向
   *
   * 舊版是一張靜態受力圖。這一版讓木塊真的照受力運動：靜摩擦撐得住就不動；
   * 撐不住就往「驅動力」的方向滑（可能往上、也可能往下），滑動後摩擦力換成 μₖN、
   * 方向永遠與速度相反。滑到斜面一端後放回中間重來。讀數仍是起動瞬間的受力分析。
   * 預設外力 22 N 向上拉，超過最大靜摩擦：物體往上滑，摩擦力朝「下」——最常考錯的那一種。
   */
  PL.register("incline-applied-force", { build(root) {
    const L = PL.ui.layout(root, { chrome: "quiet" }), cv = PL.canvas.create(L.canvasWrap, 0.61, undefined, { minH: 414 });
    let forceDirection = "up";
    PL.ui.section(L.controls, "斜面と外力");
    const sM = PL.ui.slider(L.controls, { label: "物体の質量 m", min: 0.5, max: 5, step: 0.5, value: 2, unit: "kg", digits: 1, onInput: () => draw() });
    const sAngle = PL.ui.slider(L.controls, { label: "斜面の角度 θ", min: 5, max: 55, step: 1, value: 30, unit: "°", digits: 0, onInput: () => draw() });
    const sForce = PL.ui.slider(L.controls, { label: "斜面方向の外力 F", min: 0, max: 55, step: 1, value: 22, unit: "N", digits: 0, onInput: () => draw() });
    const sMs = PL.ui.slider(L.controls, { label: "静止摩擦係数 μₛ", min: 0.1, max: 0.9, step: 0.02, value: 0.5, unit: "", digits: 2, onInput: () => draw() });
    const sMk = PL.ui.slider(L.controls, { label: "動摩擦係数 μₖ", min: 0.05, max: 0.7, step: 0.02, value: 0.35, unit: "", digits: 2, onInput: () => draw() });
    PL.ui.section(L.controls, "外力の向き");
    PL.ui.chipGroup(L.controls, { value: forceDirection, mode: "外力の向き", options: [{ value: "up", label: "斜面にそって上へ引く" }, { value: "down", label: "斜面にそって下へ押す" }], onChange: value => { forceDirection = value; draw(); } });
    PL.ui.note(L.controls, "まず、摩擦がないとしたら物体がどちらへすべろうとするかを判断します。静止摩擦力は必ずその<b>逆向き</b>です。再生を押して、物体が動くか、どちらへ動くかを見ます。F の矢印の先をそのままドラッグして外力を変えることもできます。 ");
    const rN = PL.ui.readout(L.readouts, { label: "垂直抗力 N", unit: "N" });
    const rF = PL.ui.readout(L.readouts, { label: "実際の摩擦力", unit: "N" });
    const rMax = PL.ui.readout(L.readouts, { label: "最大摩擦力", unit: "N" });
    const rState = PL.ui.readout(L.readouts, { label: "力の判断" });
    const cc = PL.ui.chart(PL.ui.charts(root), { title: "外力と、斜面にそってすべろうとする傾向", cap: "正の値はすべり下りようとする傾向、負の値はすべり上がろうとする傾向です。2 本の点線のあいだなら、静止摩擦力で静止を保てます。" });
    function model(force) {
      const m = sM.get(), th = sAngle.get() * Math.PI / 180, F = force == null ? sForce.get() : force, N = m * 9.8 * Math.cos(th);
      const drive = m * 9.8 * Math.sin(th) + (forceDirection === "down" ? F : -F), fsMax = sMs.get() * N;
      const staticHold = Math.abs(drive) <= fsMax + 1e-9, muK = Math.min(sMs.get(), sMk.get());
      const friction = staticHold ? -drive : -Math.sign(drive || 1) * muK * N;
      const acceleration = staticHold ? 0 : (drive + friction) / m;
      return { m, th, F, N, drive, fsMax, staticHold, friction, acceleration, muK };
    }
    /*
     * 運動狀態：s 是木塊沿斜面離中點的距離（px，正值＝往下坡），v 為速度（m/s，正值＝往下坡）。
     * 斜面畫面上約 1 m = 60 px。滑動中的摩擦力看「速度」方向，不是看驅動力方向——
     * 例如往上拉得太猛又突然放鬆，木塊會先減速、停下，再由靜摩擦決定要不要倒滑回來。
     */
    const PX_PER_M = 60;
    let s = 0, v = 0, geo = { c: { x: 0, y: 0 }, dir: { x: 1, y: 0 }, half: 100 }, rp = null;
    function step(dt) {
      if (!(dt > 0)) return;
      const q = model();
      let left = Math.min(dt, 0.1);
      while (left > 1e-6) {
        const h = Math.min(left, 1 / 240);
        if (Math.abs(v) < 1e-6) {
          if (q.staticHold) { v = 0; break; }
          v += q.acceleration * h;
        } else {
          const nv = v + (q.drive - Math.sign(v) * q.muK * q.N) / q.m * h;
          // 速度過零：先停下來，再交給靜摩擦判斷
          v = Math.sign(nv) !== Math.sign(v) ? 0 : nv;
        }
        s += v * PX_PER_M * h; left -= h;
      }
      // 滑到斜面一端就停；把木塊拖回中間（或再按播放）重來
      if (Math.abs(s) > geo.half) { s = Math.sign(s) * geo.half; v = 0; rp.end(); }
    }
    const clock = PL.motion.clock(dt => { step(dt); draw(); });
    rp = PL.motion.replay(cv, { loop: clock, label: "木片（斜面のまん中にもどすとやり直し）",
      snapshot: () => ({ s, v }), restore: q => { s = q.s; v = q.v; },
      reset: () => { s = 0; v = 0; }, redraw: () => draw() });
    // 把手抓 F 箭頭的尖端：沿斜面拖離木塊越遠，外力越大。比例不隨 F 改變。
    const grip = PL.ui.handle(cv, { slider: sForce, label: "斜面方向の外力 F（矢印をドラッグ）",
      toValue: (x, y) => ((x - geo.c.x) * geo.dir.x + (y - geo.c.y) * geo.dir.y - 25) / (geo.ratio || 1.4) });
    function draw() {
      const { ctx, W, H } = cv; cv.clear(); D.bg(cv);
      const rowH = W < 600 ? 32 : 28, cardH = 28 + 3 * rowH, inset = W < 430 ? 10 : 24;
      // 斜面頂端不伸到右上角的卡片底下（手機上木塊滑上去會被蓋住）
      const q = model(), floorY = H - 75, baseX = Math.max(68, 96 * Math.cos(q.th));
      // Budget space at both ends even after a release, not just for
      // the bare ramp. All four vectors share the same pixels per N.
      const slopeLength = Math.min(W * .63, (floorY - cardH - 76) / Math.sin(q.th), (W - baseX - 77) / Math.cos(q.th));
      const top = { x: baseX + slopeLength * Math.cos(q.th), y: floorY - slopeLength * Math.sin(q.th) };
      const AP = PL.apparatus;
      AP.benchTop(ctx, W, H, floorY);
      AP.ramp(ctx, baseX, floorY, slopeLength, q.th);
      // Fixed ground reference and engraved angle sector.
      D.line(ctx, baseX, floorY, baseX + 87, floorY, PL.col("text-dim"), 1);
      for (let i = 0; i <= sAngle.get(); i += 5) {
        const t = i * Math.PI / 180, r = i % 10 ? 49 : 44;
        D.line(ctx, baseX + r * Math.cos(t), floorY - r * Math.sin(t), baseX + 54 * Math.cos(t), floorY - 54 * Math.sin(t), PL.col("text-dim"), 1);
      }
      D.text(ctx, "θ = " + sAngle.get() + "°", 24, H - 14, { color: PL.col("text"), size: 11.5, weight: "700" });
      const down = { x: -Math.cos(q.th), y: Math.sin(q.th) }, normal = { x: -Math.sin(q.th), y: -Math.cos(q.th) };
      const half = slopeLength * 0.36;
      if (clock.t === 0 && !clock.running) { s = 0; v = 0; }
      s = PL.clamp(s, -half, half);
      const d0 = slopeLength * 0.48 + s;
      const point = { x: top.x + down.x * d0, y: top.y + down.y * d0 };
      AP.massBlock(ctx, point.x + normal.x * 1, point.y + normal.y * 1, 50, 28, { color: MC(), ang: -q.th, noShadow: true });
      if (rp) rp.mark(point.x + normal.x * 14, point.y + normal.y * 14);
      const c = { x: point.x + normal.x * 13, y: point.y + normal.y * 13 };
      const moving = Math.abs(v) > 1e-6;
      const fric = moving ? -Math.sign(v) * q.muK * q.N : q.friction, isStatic = !moving && q.staticHold;
      const appSign = forceDirection === "down" ? 1 : -1;
      const fdir = { x: down.x * appSign, y: down.y * appSign };
      const forward = Math.min((W - c.x - 24) / -down.x, (c.y - cardH - 36) / down.y);
      const back = Math.min((c.x - 20) / -down.x, (H - 29 - c.y) / down.y);
      const normalRoom = Math.min((c.x - 17) / -normal.x, (c.y - 80) / -normal.y);
      const ratio = Math.max(.32, Math.min(1.65, (forward - 25) / 55, (back - 25) / 55,
        normalRoom / 49, (H - 34 - c.y) / 49));
      const appLen = 25 + q.F * ratio, weight = q.m * 9.8 * ratio, support = q.N * ratio;
      D.arrow(ctx, c.x, c.y, c.x, c.y + weight, { color: PL.col("warn"), width: 2.6 });
      D.text(ctx, "mg", c.x + (fric < 0 ? -7 : 7), Math.min(H - 30, c.y + Math.max(35, weight + 4)),
        { color: PL.col("warn"), size: 12, align: fric < 0 ? "right" : "left", weight: "700" });
      const nGap = Math.max(8, 25-support);
      D.arrow(ctx,c.x,c.y,c.x+normal.x*support,c.y+normal.y*support,
        {color:"#8db7ff",width:2.6,label:"N",lx:normal.x*nGap-5,ly:normal.y*nGap-4});
      const hookX = c.x + fdir.x * 25, hookY = c.y + fdir.y * 25;
      D.ring(ctx, hookX, hookY, 4, PL.col("accent-2"), 2);
      if (q.F > 0) D.arrow(ctx, hookX, hookY, c.x + fdir.x * appLen, c.y + fdir.y * appLen, { color: PL.col("accent-2"), width: 2.5 });
      D.text(ctx, "F", c.x + fdir.x * appLen + normal.x * 13, c.y + fdir.y * appLen + normal.y * 15,
        { color: PL.col("accent-2"), size: 12, align: "center", weight: "700" });
      geo = { c, dir: fdir, half, ratio };
      grip.place(c.x + fdir.x * appLen, c.y + fdir.y * appLen);
      cv.state = { d0, slopeLength, appSign, fric };
      const fSign = Math.sign(fric || 0), fLen = Math.abs(fric) * ratio;
      // The contact force starts at the interface, so even a very small
      // static force remains distinct from a pull in the same direction.
      const fx = point.x + down.x * fSign * 12, fy = point.y + down.y * fSign * 12;
      const tc = isStatic ? "#7ee0c0" : PL.col("danger");
      if (fLen > .001) {
        D.arrow(ctx, fx, fy, fx + down.x * fSign * fLen, fy + down.y * fSign * fLen, { color: tc, width: 2.7, head: 7 });
        const off = Math.max(28, fLen + 5);
        D.text(ctx, isStatic ? "fₛ" : "fₖ", fx + down.x * fSign * off - normal.x * 14,
          fy + down.y * fSign * off - normal.y * 15 + 4, { color: tc, align: "center", size: 12, weight: "700" });
      }
      D.text(ctx, "m = " + q.m + " kg", 103, H - 14, { color: PL.col("text"), size: 11.5, weight: "700" });
      D.text(ctx, "F = " + q.F + " N", inset, 79, { color: PL.col("accent-2"), size: 12, weight: "700" });
      D.text(ctx, (isStatic ? "fₛ" : "fₖ") + " = " + PL.fmt(Math.abs(fric), 2) + " N", inset, 101, { color: tc, size: 12, weight: "700" });
      if (moving) {
        const vx = W - 92, vy = H - 38, vl = Math.min(24, Math.abs(v) * 22) * Math.sign(v);
        D.arrow(ctx, vx, vy, vx + down.x * vl, vy + down.y * vl, { color: PL.col("accent"), width: 2, head: 7 });
        D.text(ctx, "v", vx + 15, vy + 12, { color: PL.col("accent"), size: 12 });
      }
      /*
       * μₖ 在物體靜止時同樣無法從畫面判讀。加一組對照棒：
       * 最大靜摩擦 μₛN 與動摩擦 μₖN 並排，並標出目前的驅動力。
       * 驅動力超過上面那條就會開始滑，滑動之後摩擦力掉到下面那條——
       * 這是斜面題最常考、也最常被搞混的一步。
       */
      const gx = W - 186, gy2 = 34, gw = 150;
      AP.infoCard(ctx, gx - 12, gy2 - 24, gw + 26, cardH);
      const gMax = Math.max(q.fsMax, q.muK * q.N, Math.abs(q.drive), 22) * 1.05;
      D.text(ctx, "斜面方向の力の比較（N）", gx, gy2 - 8, { color: PL.col("text-dim"), size: 10 });
      [["最大摩擦力 μₛN", q.fsMax, "#7ee0c0"],
       ["動摩擦力 μₖN", q.muK * q.N, PL.col("warn")],
       ["斜面方向の駆動力", Math.abs(q.drive), PL.col("accent-2")]].forEach((row, i) => {
        const yy = gy2 + i * rowH;
        D.rect(ctx, gx, yy, gw, 11, { fill: PL.theme.pale(0.10), r: 5 });
        D.rect(ctx, gx, yy, gw * Math.min(1, row[1] / gMax), 11, { fill: row[2], r: 5 });
        D.text(ctx, row[0] + " " + PL.fmt(row[1], 2), gx, yy + rowH - 6,
          { color: row[2], size: 10 });
      });

      const trend = q.drive > 0 ? "摩擦がなければ、物体はすべり下りようとする" : q.drive < 0 ? "摩擦がなければ、物体はすべり上がろうとする" : "外力と重力の成分がちょうどつり合っている";
      const left = inset, narrow = W < 540;
      const first = narrow ? (q.drive > 0 ? "摩擦なしなら下る" : q.drive < 0 ? "摩擦なしなら上る" : "斜面方向の合力はゼロ") : trend;
      const second = narrow ? (q.staticHold ? "静止摩擦力で静止" : q.acceleration > 0 ? "下り始める" : "上り始める")
        : (q.staticHold ? "静止摩擦力が足りていて、物体は静止" : "最大摩擦力をこえて、" + (q.acceleration > 0 ? "すべり下りる" : "すべり上がる"));
      D.text(ctx, first, left, 30, { color: q.staticHold ? "#7ee0c0" : PL.col("danger"), size: W < 430 ? 11 : 12 });
      D.text(ctx, moving ? "v = " + PL.fmt(v, 2) + " m/s" : second, left, 50, { color: PL.col("text-dim"), size: 11 });
      rN.set(q.N, 2); rF.set(Math.abs(fric), 2); rMax.set(q.fsMax, 2); rState.set(isStatic ? "静止" : (moving ? v : q.acceleration) > 0 ? "すべり落ちる" : "上へすべる");
      cc.clear();
      const forceLimit = 55, range = Math.max(20, Math.abs(model(0).drive), Math.abs(model(forceLimit).drive), q.fsMax) * 1.12;
      const g = PL.graph(cc, { x: 42, y: 16, w: cc.W - 56, h: cc.H - 40 }, { x0: 0, x1: forceLimit, y0: -range, y1: range });
      g.frame({ xlabel: "外力 F (N)", ylabel: "斜面方向の傾向 (N)" }); g.grid(5, 4);
      g.fn(F => model(F).drive, { color: MC(), width: 2.2 });
      g.hline(q.fsMax, { color: "rgba(126,224,192,0.65)", dash: [4, 3], width: 1.2 }); g.hline(-q.fsMax, { color: "rgba(126,224,192,0.65)", dash: [4, 3], width: 1.2 });
      g.dot(q.F, q.drive, { color: PL.col("accent-2"), glow: PL.col("accent-2") });
    }
    cv.onResize(() => draw()); cc.onResize(() => draw()); draw();
    return { stop() { clock.stop(); cv.destroy(); cc.destroy(); }, rerender: () => draw(),
      teacherFrame() { s = 0; v = 0; rp.clear(); clock.reset(); draw(); }
    };
  }});

  /* 段考題型：桌面物體與懸掛物的連接體 */
  PL.register("table-hanger", { build(root) {
    const L = PL.ui.layout(root, { chrome: "quiet" }), cv = PL.canvas.create(L.canvasWrap, 0.62, undefined, { minH: 362 });
    let y = 0, v = 0, released = false;
    PL.ui.section(L.controls, "連結した物体のパラメータ");
    const sTable = PL.ui.slider(L.controls, { label: "机の上の物体 mₜ", min: 0.5, max: 6, step: 0.5, value: 3, unit: "kg", digits: 1, onInput: () => draw(), onReset: reset });
    const sHang = PL.ui.slider(L.controls, { label: "つるしたおもり mₕ", min: 0.5, max: 5, step: 0.5, value: 2, unit: "kg", digits: 1, onInput: () => draw(), onReset: reset });
    const sMs = PL.ui.slider(L.controls, { label: "静止摩擦係数 μₛ", min: 0.05, max: 0.8, step: 0.02, value: 0.35, unit: "", digits: 2, onInput: () => draw(), onReset: reset });
    const sMk = PL.ui.slider(L.controls, { label: "動摩擦係数 μₖ", min: 0.05, max: 0.7, step: 0.02, value: 0.25, unit: "", digits: 2, onInput: () => draw(), onReset: reset });
    const row = PL.ui.buttonRow(L.controls); PL.ui.button(row, "はなす", () => { reset(); released = true; if (!model().staticHold) anim.start(); else draw(); }, { primary: true, trigger: true }); PL.ui.button(row, "リセット", reset);
    PL.ui.note(L.controls, "おもりの重さは、まず机の上の物体の最大摩擦力に勝つ必要があります。動き出したら、動摩擦力で加速度を計算します。 ");
    const rA = PL.ui.readout(L.readouts, { label: "全体の加速度 a", unit: "m/s²" });
    const rT = PL.ui.readout(L.readouts, { label: "糸の張力 T", unit: "N" });
    const rF = PL.ui.readout(L.readouts, { label: "机の面の摩擦力", unit: "N" });
    const rState = PL.ui.readout(L.readouts, { label: "動きの判断" });
    const cc = PL.ui.chart(PL.ui.charts(root), { title: "つるす質量と全体の加速度", cap: "ぎりぎりの値までは加速度は 0 です。最大摩擦力をこえたら、動摩擦力で加速度を計算します。" });
    function model(hangMass) {
      const mt = sTable.get(), mh = hangMass == null ? sHang.get() : hangMass, fsMax = sMs.get() * mt * 9.8, pull = mh * 9.8, staticHold = pull <= fsMax + 1e-9;
      const fk = Math.min(sMk.get(), sMs.get()) * mt * 9.8, a = staticHold ? 0 : Math.max(0, (pull - fk) / (mt + mh));
      const f = staticHold ? pull : fk, T = staticHold ? pull : mt * a + fk;
      return { mt, mh, fsMax, pull, staticHold, f, a, T };
    }
    function reset() { y = 0; v = 0; released = false; draw(); }
    /*
     * 把手抓懸掛物：手拉著它上下移動（整個系統跟著動），放手就是「釋放」。
     * 靜摩擦撐得住時放手後系統停在原地——這也是答案的一部分。
     */
    let hangTop = 0, hangScale = 1;
    const grip = PL.ui.handle(cv, { label: "おもりを引いてから手を離す",
      onDrag: (px, py) => { released = false; v = 0; y = PL.clamp((py - 34 - hangTop) / hangScale, 0, 9); draw(); },
      onRelease: () => { released = true; if (!model().staticHold) anim.start(); else draw(); } });
    function draw() {
      const { ctx, W, H } = cv; cv.clear(); D.bg(cv); const q = model(), tableY = H * 0.42, edge = W * 0.68, ropeY = tableY - 15;
      // A single unbroken rope constrains the two displacements to be equal.
      hangTop = tableY + 25;
      hangScale = Math.min(edge - 138, H - hangTop - 88) / 9;
      const startX = edge - 66 - 9 * hangScale, blockX = startX + y * hangScale, hy = hangTop + y * hangScale;
      const AP = PL.apparatus;
      AP.labRoom(ctx, W, H, H - 18, { bench: "none" });
      AP.table(ctx, 20, edge, tableY, H - 18, { thick: 16 });
      AP.ground(ctx, 0, W, H - 18, 18, "field");
      // 桌緣滑輪（夾具固定），繩子從輪頂水平拉向物體、從輪外緣垂下
      AP.steel(ctx, edge - 16, ropeY - 3, 22, 6, 6);
      AP.pulley(ctx, edge + 2, ropeY + 18, 18);
      AP.cord(ctx, blockX + 30, ropeY, edge + 2, ropeY); AP.cord(ctx, edge + 20, ropeY + 18, edge + 20, hy);
      AP.massBlock(ctx, blockX, tableY, 64, 30, { color: MC(), label: "mₜ" });
      const scale = Math.min(2.5, 42 / Math.max(q.T, q.pull, q.f));
      for (let j = 0; j <= 9; j++) {
        const X = startX + j * hangScale, Y = hangTop + j * hangScale, len = j % 3 ? 5 : 11;
        D.line(ctx, X, tableY + 2, X, tableY + len, PL.col("text"), 1);
        D.line(ctx, edge + 69, Y, edge + 69 + len, Y, PL.col("text"), 1);
        if (j % 3 === 0) {
          D.text(ctx, String(j), X, tableY + 32, { color: PL.col("text"), size: 11, align: "center" });
          D.text(ctx, String(j), edge + 86, Y + 4, { color: PL.col("text"), size: 11 });
        }
      }
      D.disc(ctx, blockX, tableY + 7, 4, { fill: PL.col("accent-2") });
      D.disc(ctx, edge + 69, hy, 4, { fill: PL.col("accent-2") });
      D.text(ctx, "Δx = Δy = " + PL.fmt(y, 2) + " m", 24, 51, { color: PL.col("accent-2"), size: 12 });
      cv.state = { y, T: q.T, f: q.f };
      AP.massBlock(ctx, edge + 20, hy + 40, 58, 40, { color: "#ffab80", label: "mₕ", hook: true, noShadow: true });
      grip.place(edge + 20, hy + 34);
      D.arrow(ctx, blockX, tableY - 45, blockX + scale * q.T, tableY - 45, { color: PL.col("accent-2"), width: 2.4, label: "T" }); if (q.f) D.arrow(ctx, blockX, tableY - 56, blockX - scale * q.f, tableY - 56, { color: q.staticHold ? "#7ee0c0" : PL.col("danger"), width: 2.2, label: "f", lx: -8 });
      D.arrow(ctx, edge + 56, hy + 16, edge + 56, hy + 16 - q.T * scale, { color: PL.col("accent-2"), width: 2.4, label: "T", lx: -12, ly: -9 });
      D.arrow(ctx, edge + 56, hy + 16, edge + 56, hy + 16 + q.pull * scale, { color: PL.col("warn"), width: 2.3, label: "mₕg", lx: -27, ly: Math.max(11, 45 - q.pull * scale) }); D.text(ctx, q.staticHold ? "最大摩擦力が足りている：全体は静止" : "おもりが下がり、2 つの物体がいっしょに加速する", 24, 30, { color: q.staticHold ? "#7ee0c0" : PL.col("danger"), size: 12 });
      rA.set(q.a, 2); rT.set(q.T, 2); rF.set(q.f, 2); rState.set(q.staticHold ? "静止したまま" : "mₕ が下に動く");
      cc.clear(); const g = PL.graph(cc, { x: 42, y: 16, w: cc.W - 56, h: cc.H - 40 }, { x0: 0.5, x1: 5, y0: 0, y1: 9 }); g.frame({ xlabel: "つるす質量 mₕ (kg)", ylabel: "a (m/s²)" }); g.grid(5, 4); g.fn(mh => model(mh).a, { color: MC(), width: 2.3 }); g.dot(q.mh, q.a, { color: PL.col("accent-2"), glow: PL.col("accent-2") });
    }
    const anim = PL.loop(dt => { if (dt && released) { const q = model(); if (!q.staticHold) { y += v * dt + 0.5 * q.a * dt * dt; v += q.a * dt; if (y > 9) { y = 9; v = 0; anim.stop(); } } } draw(); });
    cv.onResize(draw); cc.onResize(draw); draw(); return { stop() { anim.stop(); cv.destroy(); cc.destroy(); }, rerender: draw };
  }});

  /* 段考題型：均勻繩跨過光滑桌邊 */
  PL.register("rope-over-edge", { build(root) {
    const L = PL.ui.layout(root, { chrome: "quiet" }), cv = PL.canvas.create(L.canvasWrap, 0.60, undefined, { minH: 324 });
    let portion = 0.25, v = 0, elapsed = 0, released = false;
    PL.ui.section(L.controls, "一様な鎖の条件");
    const sPortion = PL.ui.slider(L.controls, { label: "はじめに垂れている割合 x / L", min: 0.05, max: 0.85, step: 0.01, value: 0.25, unit: "", digits: 2, onInput: reset });
    const sLength = PL.ui.slider(L.controls, { label: "鎖全体の長さ L", min: 1, max: 10, step: 0.5, value: 5, unit: "m", digits: 1, onInput: () => draw(), onReset: reset });
    const row = PL.ui.buttonRow(L.controls); PL.ui.button(row, "鎖をはなす", () => { reset(); released = true; anim.start(); }, { primary: true, trigger: true }); PL.ui.button(row, "リセット", reset);
    PL.ui.note(L.controls, "机の端に滑らかなガイドがあるとします。垂れた部分の重力 Wₕ が質量 M のひも全体を加速するので、<b>a = Wₕ/M = (x/L)g</b> です。机の上の部分を引く端の張力 T は、ひもの半分が垂れたとき最大になります。");
    const rA = PL.ui.readout(L.readouts, { label: "瞬間の加速度 a", unit: "m/s²" }); const rX = PL.ui.readout(L.readouts, { label: "垂れている長さ x", unit: "m" }); const rV = PL.ui.readout(L.readouts, { label: "鎖の速さ v", unit: "m/s" }); const rState = PL.ui.readout(L.readouts, { label: "力の判断" });
    const cc = PL.ui.chart(PL.ui.charts(root), { title: "垂れている割合と加速度", cap: "なめらかな机の上では、鎖全体の長さと質量は消えます。加速度は、その瞬間に垂れている割合だけで決まります。" });
    function reset() { portion = sPortion.get(); v = 0; elapsed = 0; released = false; draw(); }
    /*
     * 把手抓垂下來的繩端：往下拉就是讓更多繩子垂出桌邊（初始垂落比例），
     * 放手就是釋放——這正是做這個實驗時手在做的事。
     */
    let ropeGeo = { tableY: 0, ropePx: 1 };
    const grip = PL.ui.handle(cv, { slider: sPortion, label: "ひもの端を引き下げて手を離す",
      toValue: (px, py) => (py - ropeGeo.tableY) / ropeGeo.ropePx,
      onRelease: () => { reset(); released = true; anim.start(); } });
    function draw() {
      const { ctx, W, H } = cv; cv.clear(); D.bg(cv); const length = sLength.get(), a = portion * 9.8, tableY = H * 0.34, edge = W * 0.67;
      // Fit the whole rope, with the same scale along both legs.
      const ropePx = Math.min(H - tableY - 35, edge - 36) * (.7 + .3 * length / 10);
      const topLength = ropePx * (1 - portion), hangLength = ropePx * portion;
      cv.state = { portion };
      const AP = PL.apparatus;
      AP.labRoom(ctx, W, H, H - 16, { bench: "none" });
      AP.table(ctx, 20, edge, tableY, H - 16, { thick: 16 });
      AP.ground(ctx, 0, W, H - 16, 16, "field");
      // 光滑桌邊（圓角）＋一條均勻的粗繩
      ctx.fillStyle = "rgb(190,198,210)"; ctx.beginPath(); ctx.arc(edge, tableY + 8, 8, -Math.PI / 2, Math.PI / 2); ctx.fill();
      const bend = edge + 8, lineY = tableY - 3.5;
      AP.rope(ctx, bend - topLength, lineY, bend, lineY, 7, "#d09a4a");
      AP.rope(ctx, bend, lineY, bend, lineY + hangLength, 7, "#d09a4a");
      for (let i = 0; i <= 20; i++) {
        const d = ropePx * i / 20 - topLength;
        if (i % 5 && ropePx < 110) continue;
        D.disc(ctx, bend + Math.min(0, d), lineY + Math.max(0, d), i % 5 ? 1.5 : 3.4,
          { fill: i % 5 ? "#533410" : "#2189dc" });
      }
      ropeGeo = { tableY: lineY, ropePx };
      if (released) grip.hide(); else grip.place(bend, lineY + hangLength);
      const left = 55, total = Math.min(230, W * .41), yy = H * .64, cut = left + total * (1 - portion);
      D.line(ctx, left, yy, cut, yy, PL.col("accent-2"), 8);
      D.line(ctx, cut, yy, left + total, yy, PL.col("warn"), 8);
      for (let i = 0; i <= 10; i++) D.line(ctx, left + total * i / 10, yy - 4, left + total * i / 10, yy + 4, PL.col("text"), 1);
      D.text(ctx, "L = " + length + " m", left, yy - 12, { color: PL.col("text"), size: 11 });
      D.text(ctx, "x = " + PL.fmt(portion * length, 2) + " m", left + total, yy + 22, { color: PL.col("warn"), align: "right", size: 11 });
      // M is the total mass. Wₕ = pMg drives the whole rope. T at the
      // ideal guide accelerates only the horizontal leg of mass (1−p)M.
      const tension = portion * (1 - portion), ink = PL.col("accent-2");
      D.line(ctx, left, yy + 44, left + total, yy + 44, PL.col("border"), 5);
      D.line(ctx, left, yy + 44, left + total * tension / .25, yy + 44, ink, 5);
      D.text(ctx, "T / Mg = " + PL.fmt(tension, 3) + " ≤ 0.25", left, yy + 66, { color: ink, size: 11.5, weight: "700" });
      const mid = lineY + hangLength * .5;
      D.arrow(ctx, bend + 32, mid, bend + 32, mid + 86 * portion, { color: PL.col("danger"), width: 2.4, head: 8 });
      D.text(ctx, "Wₕ", bend + 42, mid + 43 * portion + 5, { color: PL.col("danger"), size: 13, weight: "700" });
      if (v > .01) D.arrow(ctx, edge - topLength * .52, tableY - 28, edge - topLength * .52 + Math.min(50, v * 6), tableY - 28, { color: ink, width: 2.2, label: "v" });
      D.text(ctx, "垂れている割合 x/L = " + PL.fmt(portion, 2), 22, 28, { color: PL.col("text-dim"), size: 12 });
      D.text(ctx, "Wₕ / Mg = " + PL.fmt(portion, 2), W - 20, 28, { color: PL.col("danger"), size: 12, align: "right" });
      D.text(ctx, released ? "垂れた部分が長いほど駆動力が増す" : "ひもの端を引き下げて放す", 22, 52, { color: PL.col("text-dim"), size: 11.5 });
      rA.set(a, 2); rX.set(portion * length, 2); rV.set(v, 2); rState.set("鎖全体がいっしょに加速する");
      cc.clear(); const g = PL.graph(cc, { x: 42, y: 16, w: cc.W - 56, h: cc.H - 40 }, { x0: 0, x1: 1, y0: 0, y1: 9.8 }); g.frame({ xlabel: "垂れている割合 x / L", ylabel: "a (m/s²)" }); g.grid(5, 4); g.fn(p => p * 9.8, { color: MC(), width: 2.3 }); g.dot(portion, a, { color: PL.col("accent-2"), glow: PL.col("accent-2") });
    }
    const anim = PL.loop(dt => {
      if (dt && released) {
        // x″=(g/L)x, released from rest. Freeze at the last observation,
        // preserving the nonzero speed, independent of frame rate.
        const L = sLength.get(), w = Math.sqrt(9.8 / L), p0 = sPortion.get();
        const last = Math.acosh(0.93 / p0) / w;
        elapsed = Math.min(elapsed + dt, last);
        portion = p0 * Math.cosh(w * elapsed);
        v = p0 * L * w * Math.sinh(w * elapsed);
        if (elapsed >= last) anim.stop();
      }
      draw();
    });
    cv.onResize(draw); cc.onResize(draw); draw(); return { stop() { anim.stop(); cv.destroy(); cc.destroy(); }, rerender: draw };
  }});
})();
