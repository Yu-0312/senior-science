/* 模組四 · 功與能量 */
(function () {
  "use strict";
  const PL = window.PhysicsLab, D = PL.draw;
  const AP = () => PL.apparatus || {};
  const MC = () => PL.col("m-color", "#81c784");
  const KEc = "#5aa2ff", PEc = "#81c784", THc = "#ff6b6b";

  function energyBars(cv, x, y, w, parts, total) {
    const ctx = cv.ctx; let yy = y;
    // 長條墊在一張卡片上：直接畫在木桌或牆上會看不清楚
    const A = PL.apparatus;
    if (A && A.infoCard) A.infoCard(ctx, x - 10, y - 8, w + 58, parts.length * 20 + 10);
    parts.forEach(p => {
      D.text(ctx, p.label, x, yy + 10, { color: PL.col("text-dim"), size: 11 });
      D.rect(ctx, x + 52, yy, w - 52, 13, { fill: "rgba(255,255,255,0.05)", r: 4 });
      D.rect(ctx, x + 52, yy, (w - 52) * PL.clamp(p.v / total, 0, 1), 13, { fill: p.c, r: 4 });
      D.text(ctx, PL.fmt(p.v, 1) + " J", x + w + 6, yy + 10, { color: p.c, size: 10 });
      yy += 20;
    });
  }

  /* 功與功率 */
  PL.register("work-power", { build(root) {
    const L = PL.ui.layout(root, { controls: "bottom", chrome: "quiet" });
    const cv = PL.canvas.create(L.canvasWrap, 0.52);
    let x = 0, W_ = 0, rp = null;
    const reset = () => { x = 0; W_ = 0; if (rp) rp.clear(); };
    const sF = PL.ui.slider(L.controls, { label: "加える力 F", min: 2, max: 20, step: 1, value: 10, unit: "N", digits: 0, onInput: () => draw(), onReset: reset });
    const sTh = PL.ui.slider(L.controls, { label: "力の角度 θ", min: 0, max: 80, step: 1, value: 30, unit: "°", digits: 0, onInput: () => draw(), onReset: reset });
    const sV = PL.ui.slider(L.controls, { label: "動く速さ v", min: 0.5, max: 4, step: 0.5, value: 2, unit: "m/s", digits: 1, onInput: () => draw(), onReset: reset });
    const row = PL.ui.buttonRow(L.controls);
    /* 播放／暫停由引擎的傳輸列統一提供（還附單步與速度），實驗不再自備，避免兩個開關互相打架。 */
    PL.ui.button(row, "リセット", reset);
    const rW = PL.ui.readout(L.readouts, { label: "たまった仕事 W", unit: "J" });
    const rP = PL.ui.readout(L.readouts, { label: "仕事率 P", unit: "W" });
    const rFx = PL.ui.readout(L.readouts, { label: "仕事をする成分", unit: "N" });
    /* 抓拉繩的手繞掛鉤轉＝改施力角 θ；拖 F 箭頭尖端沿繩方向伸縮＝改施力大小（6k px/N）。邊走邊拖即時生效 */
    let wp = { px: 0, ay: 0, hx: 0, hy: 0, k: 1, th: 0 };
    const gTh = PL.ui.handle(cv, { slider: sTh, label: "糸を引く手（フックのまわりを回して力の角度 θ を変える）", toValue: (x, y) => Math.atan2(wp.hy - y, x - wp.hx) * 180 / Math.PI });
    const gF = PL.ui.handle(cv, { slider: sF, label: "加える力 F（糸の向きに矢印をドラッグ）", toValue: (x, y) => ((x - wp.px) * Math.cos(wp.th) + (wp.ay - y) * Math.sin(wp.th)) / (6 * wp.k) });
    function draw() {
      const { ctx, W, H } = cv; cv.clear(); D.bg(cv);
      const A = AP(), F = sF.get(), th = sTh.get() * Math.PI / 180, v = sV.get();
      const k = Math.max(0.6, Math.min(1.5, W / 800)), gy = H * 0.8, sc = (W - 190 * k) / 16, px = 70 * k + Math.min(x, 16) * sc;
      /* 操場上用繩子斜拉一箱木頭雪橇：繩子方向就是施力方向 θ，地上的標線看得出走了多遠 */
      if (A.outdoor) {
        A.outdoor(ctx, W, H, gy, { t: x * 0.3, hills: true, ground: "field", sunX: W * 0.5 });
        for (let mm = 0; mm <= 16; mm += 2) { const mx = 70 * k + mm * sc; ctx.fillStyle = "rgba(255,255,255,0.85)"; ctx.fillRect(mx - 1, gy + 2, 2, 10 * k); D.text(ctx, mm + " m", mx, gy + 24 * k, { color: PL.col("text"), size: 9.5, align: "center" }); }
        const fx0 = 70 * k + Math.min(x, 16) * sc;
        if (rp) rp.mark(px, gy - 14 * k);
        ctx.fillStyle = "rgba(47,174,133,0.35)"; ctx.fillRect(70 * k, gy + 12 * k, Math.max(0, fx0 - 70 * k), 5 * k);
        ctx.strokeStyle = "rgb(120,84,44)"; ctx.lineWidth = 3 * k; ctx.beginPath(); ctx.moveTo(px - 34 * k, gy - 3 * k); ctx.lineTo(px + 30 * k, gy - 3 * k); ctx.quadraticCurveTo(px + 42 * k, gy - 4 * k, px + 40 * k, gy - 16 * k); ctx.stroke();
        A.crate(ctx, px, gy - 6 * k, 62 * k, 44 * k, { label: "木箱" });
      }
      const fx = F * Math.cos(th), fy = F * Math.sin(th);
      if (A.rope) {
        const hx = px + 38 * k, hy = gy - 18 * k, rl = 110 * k;
        const ex = hx + rl * Math.cos(th), ey = hy - rl * Math.sin(th);
        A.rope(ctx, hx, hy, ex, ey, 2.6 * k, "#c8a46a");
        A.hand(ctx, ex + 8 * Math.cos(th), ey - 8 * Math.sin(th), 1, 0.9 * k, { pull: true, ang: -th });
        gTh.place(ex + 8 * Math.cos(th), ey - 8 * Math.sin(th)); wp = { hx, hy };
        ctx.save(); ctx.strokeStyle = PL.col("text-dim"); ctx.lineWidth = 1; ctx.setLineDash([3, 3]); ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(hx + 70 * k, hy); ctx.stroke(); ctx.setLineDash([]); ctx.beginPath(); ctx.arc(hx, hy, 34 * k, -th, 0); ctx.stroke(); ctx.restore();
        D.text(ctx, "θ = " + sTh.get() + "°", hx + 40 * k, hy - 6 * k, { color: PL.col("text"), size: 10.5, weight: "700" });
      }
      const ay = gy - 80 * k;
      D.arrow(ctx, px, ay, px + fx * 6 * k, ay - fy * 6 * k, { color: PL.col("accent-2"), width: 2.6, label: "F" });
      Object.assign(wp, { px, ay, k, th }); gF.place(px + fx * 6 * k, ay - fy * 6 * k);
      D.arrow(ctx, px, ay, px + fx * 6 * k, ay, { color: "#2fae85", width: 2.2, label: "F cosθ", dash: [3, 3] });
      /* 速率 v 也要畫得出來：速度箭頭與功率錶（P = F cosθ · v）跟著滑桿變 */
      D.arrow(ctx, px - 30 * k, gy - 130 * k, px - 30 * k + v * 24 * k, gy - 130 * k, { color: "#e0843a", width: 2.5, label: "v" });
      if (A.dial) { A.dial(ctx, W - 74 * k, 70 * k, 38 * k, fx * v / 80, { max: 80, unit: "W", majors: 4 }); D.text(ctx, "仕事率 P = F cosθ · v", W - 74 * k, 22 * k, { color: PL.col("text"), size: 11, align: "center", weight: "700" }); }
      if (A.lcd) A.lcd(ctx, 20 * k, 20 * k, 150 * k, 26 * k, "W = " + PL.fmt(W_, 1) + " J", { color: "rgb(130,240,170)" });
      PL.ui.caption(cv, "仕事をするのは、移動の向きの成分 F cosθ だけ：W = F cosθ × 変位");
      rW.set(W_, 1); rP.set(fx * v, 1); rFx.set(fx, 1);
    }
    const anim = PL.loop(dt => { if (dt) { const F = sF.get(), th = sTh.get() * Math.PI / 180, v = sV.get(); const dx = v * dt; x += dx; W_ += F * Math.cos(th) * dx; if (x >= 16) { x = 16; rp.end(); } } draw(); });
    // 拉到 16 m 標線就停；把雪橇拖回起點（或再按播放）重新拉
    rp = PL.motion.replay(cv, { loop: anim, label: "そり（始点までもどすとやり直し）",
      snapshot: () => ({ x, W_ }), restore: q => { x = q.x; W_ = q.W_; },
      reset: () => { x = 0; W_ = 0; }, redraw: draw });
    cv.onResize(draw); anim.start();
    return { stop() { anim.stop(); cv.destroy(); }, rerender: draw };
  }});

  /* 功能定理 */
  PL.register("work-energy", { build(root) {
    const L = PL.ui.layout(root, { controls: "bottom", chrome: "quiet" });
    const cv = PL.canvas.create(L.canvasWrap, 0.56);
    let x = 0, v = 0, Wnet = 0, rp = null;
    const reset = () => { x = 0; v = 0; Wnet = 0; if (rp) rp.clear(); };
    const sF = PL.ui.slider(L.controls, { label: "加える力 F", min: 2, max: 20, step: 1, value: 12, unit: "N", digits: 0, onInput: () => draw(), onReset: reset });
    const sFr = PL.ui.slider(L.controls, { label: "抵抗 f", min: 0, max: 10, step: 0.5, value: 2, unit: "N", digits: 1, onInput: () => draw(), onReset: reset });
    const sM = PL.ui.slider(L.controls, { label: "質量 m", min: 1, max: 6, step: 0.5, value: 2, unit: "kg", digits: 1, onInput: reset });
    const row = PL.ui.buttonRow(L.controls);
    PL.ui.button(row, "加える力", () => { reset(); anim.start(); }, { primary: true });
    PL.ui.button(row, "リセット", reset);
    const rWn = PL.ui.readout(L.readouts, { label: "合力のした仕事 W_net", unit: "J" });
    const rK = PL.ui.readout(L.readouts, { label: "運動エネルギー K", unit: "J" });
    const rV = PL.ui.readout(L.readouts, { label: "速さ v", unit: "m/s" });
    // 拖拉力箭頭（往右）改 F、拖阻力箭頭（往左）改 f，都是 4 px/N；小車跑動中也即時生效
    let we = { F0: 0, f0: 0 };
    const gF = PL.ui.handle(cv, { slider: sF, label: "手の引く力 F（矢印をドラッグ）", toValue: x => (x - we.F0) / 4 });
    const gFr = PL.ui.handle(cv, { slider: sFr, label: "抵抗 f（矢印を左へドラッグ）", toValue: x => (we.f0 - x) / 4 });
    function draw() {
      const { ctx, W, H } = cv; cv.clear(); D.bg(cv);
      const A = AP(), m = sM.get(), F = sF.get(), f = sFr.get();
      /* 實驗桌上的軌道：手拉彈簧秤以固定的力 F 拉小車，桌前的尺量位移 s——淨功就是 (F − f)·s */
      const gy = Math.round(H * 0.44), sc = (W - 170) / 16, x0 = 70, px = x0 + Math.min(x, 16) * sc, K = 0.5 * m * v * v;
      const bw = 40 + m * 7, bh = 24 + m * 2.4;
      A.labRoom(ctx, W, H, gy + 10, { window: { x: W * 0.74, y: 14, w: Math.min(150, W * 0.18), h: gy * 0.5 } });
      A.steel(ctx, 20, gy - 1, W - 40, 7, -6);
      // 桌前的公尺尺與位移
      const ry = gy + 12;
      ctx.fillStyle = "rgb(246,238,206)"; ctx.fillRect(x0 - 10, ry, 16 * sc + 20, 13);
      ctx.strokeStyle = "rgba(120,104,60,0.7)"; ctx.lineWidth = 1; ctx.strokeRect(x0 - 9.5, ry + 0.5, 16 * sc + 19, 12);
      ctx.beginPath(); for (let k = 0; k <= 16; k++) { const xx = Math.round(x0 + k * sc) + 0.5; ctx.moveTo(xx, ry); ctx.lineTo(xx, ry + (k % 2 ? 4 : 7)); } ctx.stroke();
      PL.theme.note(ctx, "rgb(246,238,206)", x0 - 10, ry, 16 * sc + 20, 13);
      for (let k = 0; k <= 16; k += 4) D.text(ctx, k + " m", x0 + k * sc, ry + 12, { color: "#5a4a20", size: 8, align: "center" });
      D.line(ctx, x0, gy - bh - 30, x0, gy + 4, PL.col("text-faint"), 1, [4, 4]);
      if (x > 0.05) {
        D.line(ctx, x0, gy - bh - 22, px, gy - bh - 22, PL.col("text-dim"), 1.2);
        D.text(ctx, "s = " + PL.fmt(Math.min(x, 16), 1) + " m", (x0 + px) / 2, gy - bh - 27, { color: PL.col("text-dim"), size: 10, align: "center" });
      }
      A.cart(ctx, px, gy, bw + 10, bh);
      if (rp) rp.mark(px, gy - bh * 0.5);
      D.text(ctx, PL.fmt(m, 1) + " kg", px, gy - bh - 8, { color: PL.col("text"), size: 10, align: "center", weight: "700" });
      // 手拉彈簧秤：指針就是 F
      const hy = gy - bh / 2 - 8, hx = px + (bw + 10) / 2 + 6;
      A.springScale(ctx, hx, hy, 62, F / 20);
      A.hand(ctx, hx + 78, hy, -1, 0.85, { pull: true });
      D.arrow(ctx, hx + 4, hy - 22, hx + 4 + F * 4, hy - 22, { color: KEc, width: 2.2, label: "F" });
      if (f > 0) D.arrow(ctx, px - bw / 2, gy - 6, px - bw / 2 - f * 4, gy - 6, { color: THc, width: 2, label: "f" });
      we = { F0: hx + 4, f0: px - bw / 2 }; gF.place(hx + 4 + F * 4, hy - 22); gFr.place(px - bw / 2 - f * 4, gy - 6);
      energyBars(cv, 40, gy + 60, W - 120, [{ label: "合力のした仕事", v: Wnet, c: MC() }, { label: "運動エネルギー K", v: K, c: KEc }], Math.max(Wnet, K, 10));
      D.text(ctx, "W合力 = (F − f)·s = (" + F + " − " + f + ")·s　　K = ½mv²", 40, gy + 120, { color: PL.col("text-dim"), size: 11 });
      PL.ui.caption(cv, "合力のした仕事 = 運動エネルギーの変化：2 本のバーはいつも同じ長さ");
      // 逐格累加和直接平方在半刻度兩側可能只差數個 ulp，避免同一結果顯示成不同數字。
      const same = Math.abs(Wnet - K) < 1e-12 * Math.max(1, K);
      rWn.set(same ? K : Wnet, 1); rK.set(K, 1); rV.set(v, 2);
    }
    const anim = PL.loop(dt => { if (dt) { const F = sF.get(), f = sFr.get(), m = sM.get(); const net = F - f; const a = net / m; const next = Math.max(0, v + a * dt); const dx = a < 0 && next === 0 ? -v * v / (2 * a) : (v + next) * dt / 2; v = next; x += dx; Wnet += net * dx; if (x >= 16) { x = 16; rp.end(); } } draw(); });
    // 拉到 16 m 尺的盡頭就停；把小車拖回起點（或再按「施力」）重新開始
    rp = PL.motion.replay(cv, { loop: anim, label: "台車（始点までもどすとやり直し）",
      snapshot: () => ({ x, v, Wnet }), restore: q => { x = q.x; v = q.v; Wnet = q.Wnet; },
      reset: () => { x = 0; v = 0; Wnet = 0; }, redraw: draw });
    cv.onResize(draw); draw();
    return { stop() { anim.stop(); cv.destroy(); }, rerender: draw };
  }});

  /* 軌道上的力學能守恆 */
  /* 軌道上的力學能守恆 —— 旗艦改版
   *
   * 依 PhET《Look and Feel》的「鼓勵探索」原則重做：
   *   · 用認得出來的場景（滑板場），而不是抽象的曲線與圓點
   *   · 能量長條即時變動，「總量不變」這件事要用看的就懂，不是用背的
   *   · 學生會刻意把參數推到極端，模擬必須有合理的反應——
   *     這裡是「速度不夠就上不去、翻不過去會倒退」與「能量全被摩擦吃掉會停下來」
   *   · 可以換軌道形狀，因為守恆與路徑無關才是重點
   */
  PL.register("energy-track", { build(root) {
    const L = PL.ui.layout(root, { controls: "bottom", chrome: "quiet" });
    const cv = PL.canvas.create(L.canvasWrap, 0.56, 860);
    const g = 9.8;

    /*
     * 軌道以「水平位置 → 高度」的函數描述，單位都是公尺。
     * 用函數而不是取樣點，是為了能精確算出任意位置的斜率與高度。
     */
    const TRACKS = {
      valley: {
        label: "U 字の谷",
        length: 24,
        h: x => 5.2 * Math.pow((x - 12) / 12, 2) + 0.4,
        note: "いちばん低い所で最も速く、両側の同じ高さの所では速さが同じです。"
      },
      /*
       * 小丘和雙丘的左邊都要有一面坡：滑板者是從靜止放開的，起點不夠高就翻不過山。
       * 以前小丘的左邊是平地、雙丘的第二座山比起點高，兩種都永遠翻不過去，說明寫的情形根本看不到。
       */
      hill: {
        label: "小さな山",
        length: 24,
        h: x => 0.4 + 5.6 * (Math.exp(-Math.pow(x / 4, 2)) + Math.exp(-Math.pow((24 - x) / 4, 2))) + 3 * Math.exp(-Math.pow((x - 12) / 2.4, 2)),
        note: "エネルギーが足りないと越えられず、山の途中で戻ってきます。出発位置を左（高いほう）へ動かして、もう一度放してみよう。"
      },
      double: {
        label: "2 つの山",
        length: 26,
        h: x => 0.4 + 5.6 * (Math.exp(-Math.pow(x / 5, 2)) + Math.exp(-Math.pow((26 - x) / 3.4, 2))) + 1.8 * Math.exp(-Math.pow((x - 9.8) / 1.9, 2)) + 3 * Math.exp(-Math.pow((x - 16.4) / 2, 2)),
        note: "何度も上り下りしますが、摩擦がなければ同じ高さにもどったときの速さは同じです。"
      },
      ramp: {
        label: "坂",
        length: 24,
        h: x => Math.max(0.4, 5.6 - x * 0.24),
        note: "一定の傾きですべり下り、位置エネルギーが少しずつ運動エネルギーに変わります。"
      }
    };
    let trackKey = "valley";

    let s = 4, v = 0, t = 0, thermal = 0, running = false, trail = [];
    let mech = 0;   // 力學能：速率的大小一律由它決定，守恆才會精確
    let fellOff = false, stopped = false;

    PL.ui.section(L.controls, "スケートボードの人");
    const sMass = PL.ui.slider(L.controls, { label: "質量 m", min: 20, max: 90, step: 5, value: 50, unit: "kg", digits: 0, onInput: resetRun });
    const sStart = PL.ui.slider(L.controls, { label: "はじめの位置", min: 1, max: 12, step: 0.5, value: 4, unit: "m", digits: 1, onInput: resetRun });
    const sFric = PL.ui.slider(L.controls, { label: "摩擦係数 μ", min: 0, max: 0.25, step: 0.01, value: 0, unit: "", digits: 2, onInput: () => drawAll(), onReset: resetRun });

    PL.ui.section(L.controls, "レールの形");
    PL.ui.chipGroup(L.controls, {
      value: trackKey, mode: "レールの形",
      options: Object.keys(TRACKS).map(k => ({ value: k, label: TRACKS[k].label })),
      onChange: k => { trackKey = k; resetRun(); }
    });

    PL.ui.section(L.controls, "表示");
    const layers = PL.ui.chipGroup(L.controls, {
      multi: true, value: ["bars", "trail", "ref"],
      options: [
        { value: "bars", label: "エネルギーのバー" }, { value: "trail", label: "軌跡の点" },
        { value: "ref", label: "はじめの高さの線" }
      ]
    });

    const row = PL.ui.buttonRow(L.controls);
    const bPlay = PL.ui.button(row, "はなす", () => {
      // 只在這裡處理切換。先前另外掛了一個 addEventListener，
      // 兩個處理器會互相抵銷（一個設 true、另一個馬上 toggle 回 false）。
      if (!fellOff && !stopped) running = !running;
    }, { primary: true, trigger: true });
    PL.ui.button(row, "始点にもどす", resetRun);

    PL.ui.note(L.controls,
      "まず摩擦を 0 にします。レールがどう上り下りしても、3 本のバーの合計はずっと変わりません。" +
      "次に摩擦を大きくします。運動エネルギーがどんどん熱に変わり、最後にスケートボードの人は止まりますが、3 本のバーを足した高さは変わりません。" +
      "さらに質量を 20 kg から 90 kg に変えて、いちばん低い所での速さが変わるか見てみます。");

    const rH = PL.ui.readout(L.readouts, { label: "高さ h", unit: "m" });
    const rV = PL.ui.readout(L.readouts, { label: "速さ v", unit: "m/s" });
    const rKE = PL.ui.readout(L.readouts, { label: "運動エネルギー K", unit: "J" });
    const rPE = PL.ui.readout(L.readouts, { label: "位置エネルギー U", unit: "J" });
    const rTh = PL.ui.readout(L.readouts, { label: "熱", unit: "J" });
    const rTot = PL.ui.readout(L.readouts, { label: "エネルギーの合計", unit: "J" });

    const charts = PL.el("div", "sim-charts", root);
    const w1 = PL.el("div", "sim-chart", charts);
    PL.el("div", "chart-title", w1).textContent = "エネルギーと時間";
    const cvE = PL.canvas.create(w1, 0.56);
    PL.el("div", "cap", w1).textContent =
      "運動エネルギーと位置エネルギーは一方が増えると他方が減ります。摩擦がなければ 2 つの和は水平な線です。摩擦を入れると、熱が両方をいっしょに減らしていきます。";
    let history = [];

    const track = () => TRACKS[trackKey];
    const height = x => track().h(Math.max(0, Math.min(track().length, x)));
    /* 斜率用中央差分，比解析微分好維護，精度也足夠 */
    const slope = x => (height(x + 0.01) - height(x - 0.01)) / 0.02;

    function resetRun() {
      s = Math.min(sStart.get(), track().length - 1);
      v = 0; t = 0; thermal = 0; running = false;
      fellOff = false; stopped = false;
      // 從靜止放開：此刻的力學能全部是位能，之後只會被摩擦搬走
      mech = sMass.get() * g * height(s);
      trail = []; history = [];
    }
    resetRun();

    /* 抓滑板者沿軌道左右拖＝換起始位置（同時回到靜止、等待放開）；拖的是初始條件，不會自己開始滑 */
    let et = { ox: 46, sc: 1 };
    const grip = PL.ui.handle(cv, { slider: sStart, label: "スケートボードの人（レールにそってドラッグしてはじめの位置を変える）", toValue: x => (x - et.ox) / et.sc });

    function energies() {
      const m = sMass.get();
      const h = height(s);
      const U = m * g * h;
      return { m, h, K: Math.max(0, mech - U), U, Q: thermal };
    }

    /*
     * 沿軌道的運動
     *
     * 做法：以「力學能」為狀態，速率由能量反推，而不是對加速度做數值積分。
     *
     * 原因：這個實驗要教的就是能量守恆。用顯式積分寫在彎曲軌道上時，
     * 正確的方程含有向心項 −f'f''ẋ²/(1+f'²)，漏掉它會讓總能量持續漂移
     * （實測 6 秒漂 7.4%）——畫面上「總能量」那條線會自己往下掉，
     * 等於用一個不守恆的模型去演示守恆定律。
     *
     * 改成由能量求速率後，守恆是結構上保證的：
     *   K = E力學 − mgh，  v = √(2K/m)
     * 摩擦則明確地把力學能搬進熱能，四項總和恆為定值。
     *
     * 正向力取 N = mg·cosθ，忽略向心加速度的貢獻——這與高中課本的處理一致。
     */
    function step(dt) {
      if (!running || fellOff || stopped) return;
      const mass = sMass.get(), mu = sFric.get();
      const sub = 8, h = dt / sub;

      for (let i = 0; i < sub; i += 1) {
        const k = slope(s);
        const cosT = 1 / Math.sqrt(1 + k * k);
        const sinT = k * cosT;

        /*
         * 速度用切線方向的加速度推進，位置再依速度前進；
         * 每一步結束後用「剩下多少力學能」把速率校正回來（能量投影）。
         *
         * 為什麼要兩者並用：
         *   · 只用能量反推速率的話，從靜止放開時 K 恰好為 0，
         *     位置永遠不會前進，滑板者卡在原地。
         *   · 只用顯式積分的話，彎曲軌道的正確方程含向心項
         *     −f'f''ẋ²/(1+f'²)，漏掉它總能量會一路漂移（實測 6 秒掉 7.4%），
         *     等於用不守恆的模型演示守恆定律。
         * 由積分決定方向、由能量決定大小，兩個問題都解決。
         */
        let a = -g * sinT;
        if (mu > 0 && Math.abs(v) > 1e-6) a -= Math.sign(v) * mu * g * cosT;
        v += a * h;

        const ds = v * h;                 // 沿軌道的有號位移
        s += ds * cosT;                   // 換算成水平位移

        if (mu > 0 && ds !== 0) {
          const dQ = mu * mass * g * cosT * Math.abs(ds);
          const usable = Math.max(0, mech - mass * g * height(s));
          const spend = Math.min(dQ, usable);
          mech -= spend;
          thermal += spend;
        }

        // 能量投影：速率的大小一律以剩餘力學能為準
        const K = mech - mass * g * height(s);
        if (K <= 0) {
          // 高度已經吃掉全部動能 → 折返；同時把力學能對齊目前高度，避免負動能
          mech = mass * g * height(s);
          v = -v * 0.0;                   // 這一瞬間靜止，下一步由重力決定方向
          const k0 = slope(s);
          // 坡度撐不過靜摩擦就真的停住
          if (mu > 0 && Math.abs(k0) <= mu) { stopped = true; running = false; break; }
        } else {
          v = (v >= 0 ? 1 : -1) * Math.sqrt(2 * K / mass);
        }

        // 衝出軌道兩端：把參數推到極端時該有的合理反應
        if (s < 0.2 || s > track().length - 0.2) {
          s = Math.max(0.2, Math.min(track().length - 0.2, s));
          fellOff = true; running = false; break;
        }
      }

      t += dt;
      trail.push([s, height(s)]);
      if (trail.length > 260) trail.shift();
      const e = energies();
      history.push([t, e.K, e.U, e.Q]);
      if (history.length > 900) history.shift();
    }

    function scene() {
      const { ctx, W, H } = cv;
      cv.clear(); D.bg(cv);
      const m = MC();
      const tk = track();
      const groundY = H - 52, topY = 26;
      const maxH = 6.2;
      const sc = Math.min((W - 90) / tk.length, (groundY - topY) / maxH);
      const ox = 46;
      const px = xm => ox + xm * sc;
      const py = hm => groundY - hm * sc;
      cv.calibrate(sc, "m");

      /* 場景：戶外滑板場。軌道是有支架的木造滑板坡道 */
      AP().outdoor(ctx, W, H, groundY, { ground: "asphalt", t: t, hills: true, sunX: W * 0.35 });
      ctx.save();
      ctx.beginPath();
      for (let x = 0; x <= tk.length; x += 0.2) { const X = px(x), Y = py(tk.h(x)); x === 0 ? ctx.moveTo(X, Y) : ctx.lineTo(X, Y); }
      ctx.lineTo(px(tk.length), groundY); ctx.lineTo(px(0), groundY); ctx.closePath();
      const rg = ctx.createLinearGradient(0, topY, 0, groundY);
      rg.addColorStop(0, PL.theme.isLight() ? "#d9b27c" : "#6a4d30"); rg.addColorStop(1, PL.theme.isLight() ? "#b7894f" : "#4a341f");
      ctx.fillStyle = rg; ctx.fill();
      ctx.clip();
      // 木板接縫與支架
      ctx.strokeStyle = "rgba(90,56,24,0.35)"; ctx.lineWidth = 1;
      for (let x = 0; x <= tk.length; x += 2) { ctx.beginPath(); ctx.moveTo(px(x), topY); ctx.lineTo(px(x), groundY); ctx.stroke(); }
      ctx.strokeStyle = "rgba(90,56,24,0.22)";
      for (let x = 0; x < tk.length; x += 4) { ctx.beginPath(); ctx.moveTo(px(x), groundY); ctx.lineTo(px(x + 2), py(tk.h(x + 2)) + 6); ctx.stroke(); }
      ctx.restore();
      PL.theme.note(ctx, PL.theme.isLight() ? "#c99d66" : "#5a4128", px(0), py(2), px(tk.length) - px(0), groundY - py(2));

      // 軌道本體
      ctx.save();
      /*
       * 「摩擦係數 μ」原本只在滑板真的開始滑之後才影響畫面（熱能長條），
       * 學生在靜止狀態拉這根滑桿完全看不到差別。
       * 改成軌道本身的粗糙度隨 μ 改變：μ = 0 是一條光滑細線，
       * μ 越大線越粗、顏色越暖，並在軌道上畫出摩擦紋路。
       */
      const muNow = sFric.get();   // 這個實驗的摩擦滑桿叫 sFric（第一版誤用 sMu，直接丟出 ReferenceError）
      ctx.strokeStyle = muNow > 0.001
        ? "rgba(255,183,77," + (0.35 + muNow * 2.2) + ")"
        : PL.theme.pale(0.45);
      ctx.lineWidth = 4 + muNow * 26;
      ctx.lineCap = "round";
      ctx.beginPath();
      for (let x = 0; x <= tk.length; x += 0.2) {
        const X = px(x), Y = py(tk.h(x));
        x === 0 ? ctx.moveTo(X, Y) : ctx.lineTo(X, Y);
      }
      ctx.stroke();
      ctx.restore();

      // 起始高度參考線：守恆時滑板者永遠回不到比它更高的位置
      if (layers.has("ref")) {
        const h0 = height(Math.min(sStart.get(), tk.length - 1));
        D.line(ctx, 24, py(h0), W - 24, py(h0), PL.theme.pale(0.22), 1, [5, 4]);
        // U 型谷的右邊是坡道和能量卡片，改寫在兩側坡道中間
        const mid = W < 600 || trackKey === "valley";
        const lx = mid ? px(tk.length * 0.5) : py(h0) < 216 && layers.has("bars") ? W - 152 : W - 28, onHead = Math.abs(px(s) - lx) < 60 && Math.abs(height(s) - h0) < 1.2;
        D.text(ctx, "はじめの高さ " + PL.fmt(h0, 1) + " m", lx, py(h0) - (onHead ? 66 : 6),      // 人就站在標籤上時寫到頭頂上面
          { color: PL.col("text-dim"), size: 10, align: mid ? "center" : "right" });
      }

      if (layers.has("trail")) {
        trail.forEach((p, i) => {
          if (i % 3) return;
          D.disc(ctx, px(p[0]), py(p[1]), 1.8, { fill: PL.theme.pale(0.3) });
        });
      }

      // 滑板者：認得出是個人，但保持卡通化不誤導
      const hNow = height(s);
      const bx = px(s), by = py(hNow);
      const tilt = -Math.atan(slope(s));
      ctx.save();
      ctx.translate(bx, by - 2);
      ctx.rotate(tilt);
      const hk = 30 + (sMass.get() - 20) / 70 * 14;                   // 越重的滑板者畫得越高大
      AP().skateboard(ctx, 0, 1, hk * 0.95, { color: "#e2574c" });
      AP().person(ctx, 0, -hk * 0.2, hk, { pose: "arms-up", shirt: "#2f7fd8", facing: v >= 0 ? 1 : -1 });
      ctx.restore();
      et = { ox, sc }; grip.place(bx + Math.sin(tilt) * hk * 0.5, by - Math.cos(tilt) * hk * 0.5);

      // 能量長條：守恆最有說服力的呈現方式
      if (layers.has("bars")) {
        const e = energies();
        const total = e.K + e.U + e.Q;
        const barX = W - 132, barY = 20, barW = 108, barH = 132;
        D.rect(ctx, barX - 8, barY - 8, barW + 16, barH + 46,
          { fill: PL.theme.shade(0.4), stroke: PL.theme.pale(0.2), r: 8 });
        D.text(ctx, "エネルギーの分かれ方", barX, barY + 4, { color: PL.col("text-faint"), size: 10 });

        const items = [
          { label: "運動エネルギー", value: e.K, color: m },
          { label: "位置エネルギー", value: e.U, color: PL.col("accent-2") },
          { label: "熱", value: e.Q, color: PL.col("warn") }
        ];
        /*
         * 原本是 scale = total / barH，也就是把長條正規化到「當下的總能量」。
         * 後果是質量從 20 kg 拉到 90 kg，三根長條完全一樣高——
         * 能量明明變成 4.5 倍，畫面卻看不出任何差別，
         * 「質量」這根滑桿對學生來說等於沒有作用。
         *
         * 後來改用固定的參考能量（最大質量 × g × 最高起點），重的滑板長條明顯比較高，
         * 但預設的 1,328 J 只有滿格的八分之一，三根長條小到看不出誰在變。
         * 現在和電表一樣分檔：總能量落在哪一檔就用哪一檔的滿格值（寫在卡片右上角），
         * 同一檔裡質量變大長條就變高，「三根加起來的高度不變」這個守恆的重點也仍然成立。
         */
        const REF = [2000, 5000, 12000].find(q => total <= q * 0.9) || 12000;
        const scale = REF / barH;
        D.text(ctx, "最大目盛 " + REF + " J", barX + barW, barY + 4, { color: PL.col("text-faint"), size: 9, align: "right" });
        let cursor = barY + barH + 12;
        items.forEach((item, i) => {
          const w = barW / 3 - 6;
          const x = barX + i * (barW / 3);
          const h = Math.max(0, item.value / scale);
          D.rect(ctx, x, cursor - h, w, h, { fill: item.color, r: 2 });
          D.text(ctx, item.label, x + w / 2, cursor + 12,
            { color: PL.col("text-faint"), size: 9, align: "center" });
          D.text(ctx, PL.fmt(item.value, 0), x + w / 2, cursor - h - 4,
            { color: item.color, size: 9.5, align: "center", weight: "700" });
        });
        // 總量線：不論怎麼滑，這條線都不會動
        D.line(ctx, barX - 4, cursor - total / scale, barX + barW, cursor - total / scale,
          PL.col("ok"), 1.6, [4, 3]);
        D.text(ctx, "合計 " + PL.fmt(total, 0) + " J", barX + barW, cursor - total / scale - 5,
          { color: PL.col("ok"), size: 9.5, align: "right", weight: "700" });
      }

      // 推到極端時的合理反應
      if (fellOff && trackKey === "ramp") {
        D.text(ctx, sFric.get() > 0 ? "下まで着いた：減った位置エネルギーは運動エネルギーと熱になった" : "下まで着いた：減った位置エネルギーはすべて運動エネルギーになった", W / 2, topY + 14,
          { color: PL.col("ok"), size: 13, align: "center", weight: "700" });
      } else if (fellOff) {
        D.text(ctx, "レールから飛び出した！ はじめの高さを下げるか、摩擦を少し入れてもう一度", W / 2, topY + 14,
          { color: PL.col("danger"), size: 13, align: "center", weight: "700" });
      } else if (stopped) {
        D.text(ctx, thermal < 0.5 ? "ここは傾きが小さく、静止摩擦力で止まったまま。放しても滑らない" : "運動エネルギーが摩擦ですべて熱になり、止まった", W / 2, topY + 14,
          { color: PL.col("warn"), size: 13, align: "center", weight: "700" });
      } else if (running && !v && Math.abs(slope(s)) < 1e-6) {
        D.text(ctx, "ここはちょうど平らなので、放しても滑らない", W / 2, topY + 14,
          { color: PL.col("warn"), size: 13, align: "center", weight: "700" });
      }

      PL.ui.caption(cv, tk.note + (sFric.get() > 0
        ? "　いまは摩擦あり：力学的エネルギーは熱に変わり続けますが、3 つのエネルギーの合計は保存されています。"
        : "　いまは摩擦なし：運動エネルギーと位置エネルギーが入れかわり、合計は一定です。"));

      const e = energies();
      rH.set(e.h, 2); rV.set(Math.abs(v), 2);
      rKE.set(e.K, 0); rPE.set(e.U, 0); rTh.set(e.Q, 0);
      rTot.set(e.K + e.U + e.Q, 0);
    }

    function chart() {
      cvE.clear();
      const span = 12;
      const recent = history.filter(p => p[0] > t - span);
      const now = energies(), total = Math.max(1, now.K + now.U + now.Q, ...history.map(p => p[1] + p[2] + p[3]));
      const gph = PL.graph(cvE, { x: 44, y: 14, w: cvE.W - 58, h: cvE.H - 36 },
        { x0: Math.max(0, t - span), x1: Math.max(span, t), y0: 0, y1: total * 1.15 });
      gph.frame({ xlabel: "t (s)", ylabel: "エネルギー (J)" });
      gph.grid(6, 4);
      if (recent.length > 1) {
        gph.curve(recent.map(p => [p[0], p[1]]), { color: MC(), width: 2 });
        gph.curve(recent.map(p => [p[0], p[2]]), { color: PL.col("accent-2"), width: 2 });
        if (sFric.get() > 0) gph.curve(recent.map(p => [p[0], p[3]]), { color: PL.col("warn"), width: 2 });
        gph.curve(recent.map(p => [p[0], p[1] + p[2] + p[3]]), { color: PL.col("ok"), width: 2.4, dash: [5, 4] });
      }
      else gph.wait();
      // 每條線是什麼：顏色和線一樣，排在右上角
      let lx = cvE.W - 18;
      [["合計", PL.col("ok")], sFric.get() > 0 && ["熱", PL.col("warn")], ["位置エネルギー", PL.col("accent-2")], ["運動エネルギー", MC()]].filter(Boolean).forEach(([s, c]) => { D.text(cvE.ctx, s, lx, 27, { color: c, size: 11, weight: "700", align: "right" }); lx -= 36; });
    }

    function drawAll() { scene(); chart(); }

    const anim = PL.loop(dt => {
      if (dt) {
        step(dt);
        bPlay.textContent = running ? "一時停止" : "はなす";
      }
      drawAll();
    }, 50);

    cv.onResize(scene); cvE.onResize(chart);
    drawAll(); anim.start();
    return {
      stop() { anim.stop(); cv.destroy(); cvE.destroy(); },
      rerender: drawAll
    };
  }});

  /* 重力位能與彈性位能 */
  PL.register("potential", { build(root) {
    const L = PL.ui.layout(root, { chrome: "quiet" });
    const cv = PL.canvas.create(L.canvasWrap, 0.72);
    const g = 9.8; let phase = "ready", y = 0, v = 0, comp = 0;
    const sX = PL.ui.slider(L.controls, { label: "ばねの縮み x", min: 0.1, max: 0.6, step: 0.05, value: 0.4, unit: "m", digits: 2, onInput: r });
    const sK = PL.ui.slider(L.controls, { label: "ばね定数 k", min: 100, max: 800, step: 20, value: 400, unit: "N/m", digits: 0, onInput: r });
    const sM = PL.ui.slider(L.controls, { label: "物体の質量 m", min: 0.5, max: 4, step: 0.5, value: 1, unit: "kg", digits: 1, onInput: r });
    const row = PL.ui.buttonRow(L.controls);
    PL.ui.button(row, "はなす", () => { r(); comp = sX.get(); phase = "spring"; anim.start(); }, { primary: true, trigger: true });
    PL.ui.button(row, "リセット", r);
    const rHmax = PL.ui.readout(L.readouts, { label: "理論上の最高点", unit: "m" });
    const rV = PL.ui.readout(L.readouts, { label: "速さ v", unit: "m/s" });
    const rH = PL.ui.readout(L.readouts, { label: "いまの高さ", unit: "m" });
    function r() { phase = "ready"; y = 0; v = 0; comp = sX.get(); }
    r();
    /* 把物體往下壓＝壓縮彈簧。畫面比例尺會隨壓縮量（最大高度）改變，所以逐一試算
       每個壓縮量下物體畫在哪裡，挑離游標最近的；釋放前才能壓 */
    const blockAt = c => { const H = cv.H, k = sK.get(), mm = sM.get(), sc = (H - 80) / (0.5 * k * c * c / (mm * g) + 0.6);
      return H - 30 - (0.6 - c) * sc * 0.4 - 44 - (26 + mm * 6) * 0.4; };
    const grip = PL.ui.handle(cv, { slider: sX, label: "物体（下に押してばねを縮める）", toValue: (x, y) => {
      let best = 0.1; for (let c = 0.1; c < 0.6001; c += 0.05) if (Math.abs(blockAt(c) - y) < Math.abs(blockAt(best) - y)) best = c; return best; } });
    function draw() {
      const { ctx, W, H } = cv; cv.clear(); D.bg(cv);
      const k = sK.get(), x0 = sX.get(), m = sM.get(), Hmax = 0.5 * k * x0 * x0 / (m * g);
      const groundY = H - 30, sc = (H - 80) / (Hmax + 0.6), cx = W * 0.34;
      AP().benchTop && AP().benchTop(ctx, W, H, groundY + 4);
      // 彈簧座：底板＋兩根導桿，物體沿導桿被彈上去
      AP().steel(ctx, cx - 46, groundY - 6, 92, 10, 6);
      AP().steel(ctx, cx - 40, 30, 5, groundY - 36, 8);
      AP().steel(ctx, cx + 35, 30, 5, groundY - 36, 8);
      const springTop = groundY - (0.6 - comp) * sc * 0.4 - 40;
      D.spring(ctx, cx, groundY - 6, cx, springTop, 9, 12, "#9aa8b8");
      AP().steel(ctx, cx - 24, springTop - 4, 48, 5, 10);
      const by = springTop - 4 - y * sc;
      const bs = 26 + m * 6;
      if (phase === "ready") grip.place(cx, by - bs * 0.4); else grip.hide();
      AP().massBlock ? AP().massBlock(ctx, cx, by, bs + 8, bs * 0.8, { color: "#e0703a", label: PL.fmt(m, 1) + " kg", noShadow: true })
                : D.rect(ctx, cx - 20, by - 20, 40, 20, { fill: MC(), stroke: "rgba(255,255,255,0.4)", r: 4 });
      // 高度尺
      AP().ruler && AP().ruler(ctx, cx + 56, 30, groundY - 8, Math.max(4, sc / 10));
      // 能量長條
      const spE = 0.5 * k * comp * comp, ke = 0.5 * m * v * v, pe = m * g * y;
      const ex = Math.max(W * 0.5, cx + 100);           // 不蓋住左邊高度尺的數字
      energyBars(cv, ex, 50, Math.min(W * 0.42, W - ex - 56), [{ label: "弾性エネルギー", v: spE, c: MC() }, { label: "運動エネルギー", v: ke, c: KEc }, { label: "重力による位置エネルギー", v: pe, c: PEc }], Math.max(spE, 0.5 * k * x0 * x0, 1));
      rHmax.set(Hmax, 2); rV.set(v, 2); rH.set(y, 2);
    }
    const anim = PL.loop(dt => {
      if (dt) {
        dt = Math.min(dt, 0.02); const k = sK.get(), m = sM.get();
        if (phase === "spring") { const F = k * comp - m * g; v += F / m * dt; comp -= v * dt; if (comp <= 0) { comp = 0; phase = "fly"; } }
        else if (phase === "fly") { v -= g * dt; y += v * dt; if (y <= 0 && v < 0) { y = 0; phase = "ready"; anim.stop(); } }
      }
      draw();
    });
    cv.onResize(draw); draw();
    return { stop() { anim.stop(); cv.destroy(); }, rerender: draw };
  }});

  /* 保守力與非保守力 */
  PL.register("conservative", { build(root) {
    const L = PL.ui.layout(root, { chrome: "quiet" });
    const cv = PL.canvas.create(L.canvasWrap, 0.6);
    const m = 1, g = 9.8; let s = 0;
    const sPath = PL.ui.select(L.controls, { label: "道すじを選ぶ", value: "diag", options: [{ value: "diag", label: "道すじ 1：まっすぐ" }, { value: "L", label: "道すじ 2：下ってから水平" }, { value: "arc", label: "道すじ 3：遠回りの弧" }], onChange: () => { s = 0; } });
    const sMu = PL.ui.slider(L.controls, { label: "摩擦の抵抗 f（大きさは一定）", min: 0, max: 4, step: 0.1, value: 2, unit: "N", digits: 1 });
    const row = PL.ui.buttonRow(L.controls);
    // 「出發」是單向觸發（回到 A 再走一次），傳輸列的播放鍵因此收起，只留單步與速度
    PL.ui.button(row, "スタート", () => { s = 0; anim.start(); }, { primary: true, trigger: true });
    PL.ui.note(L.controls, "重力の仕事は、始点と終点の高さの差だけで決まります（道すじによりません）。大きさが一定の摩擦の抵抗は、仕事が道のりに比例します。「出発」を押すと小球が道すじを進み、右上の棒がたまっていきます。小球を道すじの好きな点へドラッグすることもできます。");
    const rWg = PL.ui.readout(L.readouts, { label: "重力の仕事 W_g", unit: "J" });
    const rWf = PL.ui.readout(L.readouts, { label: "摩擦力の仕事 W_f", unit: "J" });
    const rLen = PL.ui.readout(L.readouts, { label: "道のり", unit: "m" });
    const A = { x: 2, y: 10 }, B = { x: 18, y: 2 };
    function pathPts() {
      const p = sPath.get();
      if (p === "diag") return [A, B];
      if (p === "L") return [A, { x: A.x, y: B.y }, B];
      const pts = []; for (let i = 0; i <= 40; i++) { const t = i / 40; const x = PL.lerp(A.x, B.x, t); const y = PL.lerp(A.y, B.y, t) + 5 * Math.sin(Math.PI * t); pts.push({ x, y }); } return pts;
    }
    function draw() {
      const { ctx, W, H } = cv; cv.clear(); D.bg(cv);
      const sx = (W - 60) / 20, sy = (H - 60) / 12, PX = p => 30 + p.x * sx, PY = p => H - 30 - p.y * sy;
      const pts = pathPts();
      // 沿路徑的累積長度：小球以弧長定位，直線路徑才不會「停在 A、最後一瞬間跳到 B」
      const cum = [0];
      for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y));
      const at = dist => {
        let i = 1; while (i < pts.length - 1 && cum[i] < dist) i++;
        const u = PL.clamp((dist - cum[i - 1]) / Math.max(1e-9, cum[i] - cum[i - 1]), 0, 1);
        return { x: PL.lerp(pts[i - 1].x, pts[i].x, u), y: PL.lerp(pts[i - 1].y, pts[i].y, u) };
      };
      geo = { PX, PY, pts, cum };
      AP().outdoor ? AP().outdoor(ctx, W, H, H - 26, { ground: "grass", hills: false }) : null;
      // 地形填充：路徑以下鋪一層山坡（與路徑同形，落到底部）
      ctx.save();
      ctx.beginPath();
      pts.forEach((p, i) => { const px = PX(p), py = PY(p); i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); });
      ctx.lineTo(PX(pts[pts.length - 1]), H - 26);
      ctx.lineTo(PX(pts[0]), H - 26);
      ctx.closePath();
      const hg = ctx.createLinearGradient(0, 60, 0, H - 26);
      const Lt = PL.theme.isLight();
      hg.addColorStop(0, Lt ? "#a8d383" : "#2d5232");
      hg.addColorStop(1, Lt ? "#7fb35a" : "#1d3a22");
      ctx.fillStyle = hg; ctx.fill();
      ctx.restore();
      PL.theme.note(ctx, Lt ? "#94c56e" : "#26452a", PX(pts[0]), PY(B), PX(pts[pts.length - 1]) - PX(pts[0]), H - 26 - PY(B));
      // 高度參考線
      D.line(ctx, 20, PY(A), W - 20, PY(A), "rgba(160,170,190,0.18)", 1, [3, 3]);
      D.line(ctx, 20, PY(B), W - 20, PY(B), "rgba(160,170,190,0.18)", 1, [3, 3]);
      // 路徑是山坡上的一條泥土步道
      ctx.save(); ctx.lineCap = "round"; ctx.lineJoin = "round";
      ctx.strokeStyle = PL.theme.isLight() ? "#b98a55" : "#6d5033"; ctx.lineWidth = 9; ctx.beginPath();
      pts.forEach((p, i) => { const px = PX(p), py = PY(p); i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); }); ctx.stroke();
      ctx.strokeStyle = MC(); ctx.lineWidth = 2.5; ctx.setLineDash([6, 5]); ctx.beginPath();
      pts.forEach((p, i) => { const px = PX(p), py = PY(p); i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); }); ctx.stroke(); ctx.restore();
      D.disc(ctx, PX(A), PY(A), 6, { fill: PL.col("accent-2") }); D.text(ctx, "A", PX(A) - 14, PY(A) + 4, { color: PL.col("accent-2"), size: 13 });
      D.disc(ctx, PX(B), PY(B), 6, { fill: PL.col("warn") }); D.text(ctx, "B", PX(B) + 8, PY(B) + 4, { color: PL.col("warn"), size: 13 });
      // 長度與功
      let len = 0; for (let i = 1; i < pts.length; i++) len += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
      /*
       * 阻力取固定大小 f，W_f = −f × 路徑長。
       * 不能寫成 μmg × 路徑長：坡上的正向力是 mg cos θ，算下來 μmg cos θ × 斜長 = μmg × 水平距離，
       * 三條路的水平距離一樣，摩擦功反而會一樣大，這個實驗就說不通了。
       */
      const Wg = m * g * (A.y - B.y), Wf = -sMu.get() * len;
      // 移動點：走過的距離 d = s × 路徑長；走過的那一段路徑加亮
      const dNow = s * len, pNow = at(dNow);
      ctx.save(); ctx.strokeStyle = PL.col("danger"); ctx.globalAlpha = 0.75; ctx.lineWidth = 3.5; ctx.lineCap = "round"; ctx.beginPath();
      ctx.moveTo(PX(pts[0]), PY(pts[0]));
      for (let i = 1; i < pts.length && cum[i] < dNow; i++) ctx.lineTo(PX(pts[i]), PY(pts[i]));
      ctx.lineTo(PX(pNow), PY(pNow)); ctx.stroke(); ctx.restore();
      AP().sportBall ? AP().sportBall(ctx, PX(pNow), PY(pNow) - 9, 9, "steel", dNow * 1.2) : D.disc(ctx, PX(pNow), PY(pNow), 8, { fill: MC() });
      grip.place(PX(pNow), PY(pNow) - 9);

      /*
       * 摩擦這根滑桿原本只改變讀數上的數字，畫面完全沒反應。
       * 這個實驗的整個重點就是「重力功與路徑無關、摩擦功與路徑長有關」，
       * 看不到差別的話滑桿等於白放。
       *
       * 改成畫一組能量長條：重力功固定不動，摩擦功隨 f 與路徑長一起長，
       * 淨功 = 兩者相加。切換路徑時重力功那一條紋風不動，
       * 摩擦那一條卻明顯變長——這就是「保守力」與「非保守力」的差別。
       */
      const bx = W - 160, by = 30, bw = 104, rowH = 17;   // 卡片寬 bw + 60，要整張留在畫布內
      const scale = bw / Math.max(1, Math.abs(Wg) * 1.6);
      AP().infoCard && AP().infoCard(ctx, bx - 10, by - 24, bw + 60, 3 * (rowH + 18) + 44);
      D.text(ctx, "仕事の比較", bx, by - 8, { color: PL.col("text-dim"), size: 10.5, weight: "700" });
      /*
       * 淡色長條是走完全程的總功（讀數欄位的值），實色是小球「目前為止」作了多少功：
       * 重力功只跟已經下降的高度有關——先下後平的路徑一開始就做完，之後完全不長；
       * 摩擦功則每走一步都在累積。邊走邊看，兩種力的差別比只看終點更清楚。
       */
      const WgNow = m * g * (A.y - pNow.y), WfNow = -sMu.get() * dNow;
      [["重力の仕事 W_g", Wg, WgNow, PL.col("ok")],
       ["摩擦力の仕事 W_f", Wf, WfNow, PL.col("danger")],
       ["合力のした仕事", Wg + Wf, WgNow + WfNow, PL.col("accent-2")]].forEach((row, i) => {
        const y = by + i * (rowH + 18);
        D.text(ctx, row[0], bx, y + 8, { color: PL.col("text-faint"), size: 9.5 });
        D.rect(ctx, bx, y + 12, bw, rowH, { fill: PL.theme.pale(0.07), r: 3 });
        const len2 = Math.min(bw, Math.abs(row[1]) * scale), lenNow = Math.min(bw, Math.abs(row[2]) * scale);
        ctx.save(); ctx.globalAlpha = 0.32; D.rect(ctx, bx, y + 12, len2, rowH, { fill: row[3], r: 3 }); ctx.restore();
        if (lenNow > 0.5) D.rect(ctx, bx, y + 12, lenNow, rowH, { fill: row[3], r: 3 });
        D.text(ctx, PL.fmt(row[1], 1) + " J", bx + bw + 4, y + 25, { color: row[3], size: 10 });
      });
      D.text(ctx, "うすい色＝全体　濃い色＝いままで", bx, by + 3 * (rowH + 18) + 10, { color: PL.col("text-faint"), size: 9 });

      PL.ui.caption(cv, sMu.get() <= 0
        ? "摩擦の抵抗が 0：3 つの道すじで仕事の合計は同じ。仕事をするのは重力だけで、重力の仕事は高さの差だけで決まるからです。"
        : "3 つの道すじを切りかえてみます。重力の仕事のバーは長さがまったく変わらず（高さの差だけで決まる）、" +
          "摩擦力の仕事のバーは道のりとともに長くなります。これが保存力と保存力でない力の違いです。");
      rWg.set(Wg, 1); rWf.set(Wf, 1); rLen.set(len, 1);
    }
    /* 小球以固定速率 7 m/s 沿路徑前進：路徑越長走得越久，摩擦功也累積得越多 */
    const anim = PL.loop(dt => {
      if (dt && !grip.dragging) {
        const pts = pathPts(); let len = 0;
        for (let i = 1; i < pts.length; i++) len += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
        s += dt * 7 / Math.max(1, len);
        if (s >= 1) { s = 1; anim.stop(); }
      }
      draw();
    });
    /* 把手抓小球：拖到路徑上哪一點，就看到走到那裡為止重力與摩擦各作了多少功 */
    let geo = null;
    const grip = PL.ui.handle(cv, { label: "球（道すじにそってドラッグ）",
      onDrag: (x, y) => {
        if (!geo) return;
        if (anim.running) anim.stop();
        const { PX, PY, pts, cum } = geo; let best = Infinity, bd = 0;
        for (let i = 1; i < pts.length; i++) {
          const ax = PX(pts[i - 1]), ay = PY(pts[i - 1]), bx2 = PX(pts[i]), by2 = PY(pts[i]);
          const vx = bx2 - ax, vy = by2 - ay, L2 = vx * vx + vy * vy || 1;
          const u = PL.clamp(((x - ax) * vx + (y + 9 - ay) * vy) / L2, 0, 1);
          const dd = Math.hypot(ax + vx * u - x, ay + vy * u - y - 9);
          if (dd < best) { best = dd; bd = cum[i - 1] + (cum[i] - cum[i - 1]) * u; }
        }
        s = bd / Math.max(1e-9, cum[cum.length - 1]);
        draw();
      } });
    cv.onResize(draw); draw();
    return { stop() { anim.stop(); cv.destroy(); }, rerender: draw };
  }});
})();
