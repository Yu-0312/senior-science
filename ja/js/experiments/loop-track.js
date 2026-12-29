/* 力學能守恆與圓環軌道 —— 雲霄飛車能不能過得了圓環
 *
 * 這一題的答案 h ≥ 2.5R 幾乎每個學生都背得出來，但問「為什麼不是 2R」
 * 就答不上來。差的那 0.5R 來自一個完全不同的條件：
 *
 *   2R  是「爬得上去」——能量夠把物體舉到環頂
 *   2.5R 是「過得去」——到了環頂還要有足夠的速率維持圓周運動，
 *        否則軌道給不出向下的力，物體會在環頂之前就脫離軌道
 *
 * 所以這個模擬的重點不是把球畫得會轉，而是：
 *   · 能量夠不夠爬上去，和夠不夠轉過去，是兩個要分開看的判準
 *   · h < 2.5R 時必須真的脫軌（在 N = 0 的位置），而不是硬讓它滑過去
 *   · 動能裕度 ΔEk = mg(h − 2.5R) 要能直接讀到，正負一目了然
 *
 * 依 PhET 的原則：把參數推到極端時，模擬要以「有意義的方式壞掉」。
 * 這裡壞掉的方式就是脫軌，而且脫軌點會隨 h 改變。
 */
(function () {
  "use strict";
  const PL = window.PhysicsLab, D = PL.draw, TAU = PL.TAU;
  const MC = () => PL.col("m-color", "#81c784");
  const KE_C = "#5aa2ff";        // 動能
  const PE_C = "#81c784";        // 位能

  PL.register("loop-track", { build(root) {
    const L = PL.ui.layout(root, { controls: "bottom", chrome: "quiet" });
    const cv = PL.canvas.create(L.canvasWrap, 0.52, 900, {minH:356});

    let s = 0;                   // 沿軌道走過的弧長（m）
    let detached = null;         // 脫軌時的狀態 {x, y, vx, vy}
    let flightT = 0;

    /* ---------------- 控制項 ---------------- */
    PL.ui.section(L.controls, "パラメータの調節");
    const sM = PL.ui.stepper(L.controls, { label: "質量 m", value: 0.5, min: 0.1, max: 3, step: 0.1, unit: "kg", digits: 1, onChange: reset });
    const sR = PL.ui.stepper(L.controls, { label: "ループの半径 R", value: 0.4, min: 0.2, max: 1.2, step: 0.05, unit: "m", digits: 2, onChange: reset });
    const sG = PL.ui.stepper(L.controls, { label: "重力加速度 g", value: 9.8, min: 1.6, max: 20, step: 0.1, unit: "m/s²", digits: 1, onChange: reset });
    const sH = PL.ui.slider(L.controls, { label: "はなす高さ h", min: 0, max: 3, step: 0.005, value: 1.2, unit: "m", digits: 3, onInput: reset });

    PL.ui.presets(L.controls, {
      label: "大事な位置",
      options: [
        { label: "ぎりぎりの h_min にする", hint: "ループを通りぬけられる最小の高さ 2.5R",
          apply: () => { sH.set(hMin()); reset(); } },
        { label: "ループのてっぺんまでしか上がれない 2R", hint: "エネルギーは物体をちょうどてっぺんまで持ち上げられるが、速さが 0 なので通りぬけられない",
          apply: () => { sH.set(2 * sR.get()); reset(); } },
        { label: "十分な余裕 3R", hint: "ぎりぎりの値よりはっきり高く、問題なく通りぬける",
          apply: () => { sH.set(Math.min(3, 3 * sR.get())); reset(); } }
      ]
    });

    const row = PL.ui.buttonRow(L.controls);
    /*
     * 「釋放」是單向觸發：回到起點並開始跑，不是播放／暫停開關。
     *
     * 第一版把它做成 running 的 toggle，等於在引擎的傳輸列之外又多一個播放鍵——
     * 兩個開關必須同時打開才會動，而傳輸列按了沒反應時學生完全看不出原因。
     * 播放、暫停、單步、速度一律交給傳輸列，實驗只負責「開始這一次實驗」。
     */
    PL.ui.button(row, "はなす", () => {
      s = 0; detached = null; flightT = 0;
      if (rp) rp.clear();
      anim.start();
      update();
    }, { primary: true, trigger: true });
    PL.ui.button(row, "リセット", reset);

    let rp = null;
    function reset() { s = 0; detached = null; flightT = 0; anim.stop(); if (rp) rp.clear(); update(); }

    PL.ui.note(L.controls,
      "高さを 2R にすると、力学的エネルギーだけから求めた頂点の速さは 0 です。手を離して、どこで先に N が 0 になるかを見てください。次に限界の高さ h_min に変え、車両がレールから離れないか比べます。");

    /* ---------------- 幾何與物理 ----------------
     * 軌道由三段組成，全部以「弧長 s」為參數：
     *   ① 斜坡：從釋放高度平滑降到地面
     *   ② 平直段
     *   ③ 圓環：半徑 R，最低點與地面相切
     * 高度 y(s) 決定速率：v = √(2g(h − y))，這就是力學能守恆。
     */
    const hMin = () => 2.5 * sR.get();
    const RAMP_LEN = () => Math.max(0.8, sH.get() * 2.2);     // 斜坡水平長度
    const FLAT_LEN = 0.6;

    function rampY(u) {                       // u: 0..1，平滑的下坡
      return sH.get() * (1 - u) ** 2;
    }
    // 拋物線在接平軌處斜率恰為零。查表反解弧長，車廂、繫木和受力共用同一幾何。
    const nRamp = 240, lengths = new Float64Array(nRamp + 1);
    let rampHeight = null;
    function rampArc() {
      if (rampHeight !== sH.get()) {
        rampHeight = sH.get();
        const dx = RAMP_LEN() / nRamp;
        for (let i = 1; i <= nRamp; i++) {
          const dy = rampY(i / nRamp) - rampY((i - 1) / nRamp);
          lengths[i] = lengths[i - 1] + Math.hypot(dx, dy);
        }
      }
      return lengths[nRamp];
    }
    function pointAt(arc) {
      const ra = rampArc(), R = sR.get();
      if (arc <= ra) {
        let left = 0, right = nRamp;
        while (right - left > 1) {
          const mid = (left + right) >> 1;
          if (lengths[mid] < arc) left = mid; else right = mid;
        }
        const u = (left + (arc - lengths[left]) / (lengths[right] - lengths[left])) / nRamp;
        const slope = -2 * sH.get() * (1 - u) / RAMP_LEN();
        return { x: u * RAMP_LEN(), y: rampY(u), part: "ramp", slope };
      }
      if (arc <= ra + FLAT_LEN) {
        return { x: RAMP_LEN() + (arc - ra), y: 0, part: "flat", theta: 0 };
      }
      // 圓環：從最低點起算，φ 為繞行角
      const phi = (arc - ra - FLAT_LEN) / R;
      const cx = RAMP_LEN() + FLAT_LEN, cy = R;
      return {
        x: cx + R * Math.sin(phi),
        y: cy - R * Math.cos(phi),
        part: "loop",
        phi,
        // θ 定義為「距離環頂的角度」，環頂 θ=0
        theta: Math.abs(Math.PI - phi)
      };
    }
    const loopStart = () => rampArc() + FLAT_LEN;
    const loopEnd = () => loopStart() + TAU * sR.get();

    /* 力學能守恆：v² = 2g(h − y) */
    function speedAt(y) {
      const v2 = 2 * sG.get() * (sH.get() - y);
      return v2 > 0 ? Math.sqrt(v2) : 0;
    }

    // φ 從環底算。低於側邊先在 v = 0 折返，較高則由 N/mg = 2(h/R − 1) + 3cosφ 求首次脫軌。
    function event() {
      const R = sR.get(), h = sH.get(), q = h / R;
      if (h <= 0) return { type: "rest", arc: 0 };
      if (q >= 2.5 - 1e-10) return { type: "pass", arc: loopEnd() };
      const turn = q <= 1 + 1e-10, phi = Math.acos((turn ? 1 : 2 / 3) * (1 - q));
      return { type: turn ? "turn" : "leave", arc: loopStart() + R * phi };
    }

    /* 關鍵能量（都以地面為位能零點） */
    function energies() {
      const m = sM.get(), g = sG.get(), R = sR.get(), h = sH.get();
      const total = m * g * h;
      const topKE = Math.max(0, m * g * (h - 2 * R));       // 到環頂還剩多少動能
      const critKE = 0.5 * m * g * R;                        // 環頂維持圓周所需的最小動能
      // 剛好臨界（h = 2.5R）時相減會剩 -2×10⁻¹⁶，那是浮點誤差：當成 0，徽章才不會在課本的標準答案上亮紅燈
      const gap = m * g * (h - 2.5 * R);
      return { total, topKE, critKE, margin: Math.abs(gap) < total * 1e-9 ? 0 : gap, m, g, R, h };
    }

    /* ---------------- 讀數 ---------------- */
    const vd = PL.ui.verdict(L.readouts.parentNode || L.readouts, { label: "—", meter: true });
    const rE = PL.ui.readout(L.readouts, { label: "力学的エネルギー E", unit: "J" });
    const rVb = PL.ui.readout(L.readouts, { label: "いちばん下の速さ v_底", unit: "m/s" });
    const rVt = PL.ui.readout(L.readouts, { label: "てっぺんの速さ v_頂", unit: "m/s" });
    const rVc = PL.ui.readout(L.readouts, { label: "ぎりぎりの速さ v_(頂,min)", unit: "m/s" });
    const rHm = PL.ui.readout(L.readouts, { label: "最小の高さ h_min", unit: "m" });
    const rRatio = PL.ui.readout(L.readouts, { label: "高さの比 h/h_min" });

    const dv = PL.ui.derived(L.canvasWrap.parentNode, [
      { label: "てっぺんでの運動エネルギー E<sub>k,頂</sub>", unit: "J", hint: "頂点までレールに沿って進むと仮定した場合、Eₖ = mg(h − 2R)" },
      { label: "ぎりぎりの運動エネルギー ½mgR", unit: "J", hint: "円運動を続けるのに必要" },
      { label: "運動エネルギーの余裕 ΔE<sub>k</sub>", unit: "J", hint: "= mg(h − 2.5R)。負なら通りぬけられない" }
    ]);

    PL.ui.causality(L.canvasWrap.parentNode, {
      title: "2 つの条件は分けて考える",
      rows: [
        { name: "上がれる", tone: "a", note: "h ≥ 2R なら 2R 上がるだけのエネルギーがあります。頂点までレールに沿って進めるかは、垂直抗力も調べて判断します。" },
        { name: "通りぬけられる", tone: "b", note: "頂点では重力も垂直抗力も下向きです。mg + N = mv²/R と N ≥ 0 より、v には少なくとも √(gR) が必要です。" },
        { name: "質量には関係しない", tone: "c", note: "m は不等式の両辺に出てきて消えるので、重い車にしてもぎりぎりの高さは同じ。" }
      ]
    });

    PL.ui.procedure(L.controls, {
      title: "なぜ 2R ではなく 2.5R なのか",
      steps: [
        "h を <strong>2R</strong> にする：エネルギーは球をちょうどてっぺんまで持ち上げられるが、v_頂 = 0 なので、てっぺんの手前で落ちてしまう。",
        "てっぺんで円運動を続けるには、向心力が少なくとも重力と同じ必要がある：<strong>mv²/R ≥ mg</strong>、つまり v_頂 ≥ √(gR)。",
        "この運動エネルギーを高さに直す：½mv² = ½mgR は、さらに <strong>0.5R</strong> 分にあたる。2 つを合わせて h ≥ 2.5R。"
      ],
      rule: "「上がれる」と「通りぬけられる」は別の条件。2R まで上がるエネルギーがあるかだけを計算するのが、この問題でいちばん多い失点。"
    });

    /*
     * 把手抓斜坡頂端的釋放點，上下拖就是改釋放高度 h。
     * h 一變，畫面比例尺也跟著變；拖曳期間用按下時的比例尺做相對換算，
     * 否則指標底下的尺度一直改、把手會亂跳。
     */
    let geo = null, hDrag = null;
    const grip = PL.ui.handle(cv, { slider: sH, label: "放す位置を上下に動かす（高さ h）",
      toValue: (x, y) => { if (!hDrag) hDrag = { y, h: sH.get(), sc: geo ? geo.sc : 100 }; return hDrag.h + (hDrag.y - y) / hDrag.sc; },
      onRelease: () => { hDrag = null; } });

    /* ---------------- 主畫面 ---------------- */
    function draw() {
      const { ctx, W, H } = cv;
      cv.clear(); D.bg(cv);
      const R = sR.get();
      const worldW = RAMP_LEN() + FLAT_LEN + R + 0.28;
      const worldH = Math.max(sH.get(), hMin()) + 0.15;
      const pad = 58;
      const sc = Math.min((W - pad * 2) / worldW, (H - 155) / worldH);
      const ox = pad + (W - pad * 2 - worldW * sc) * .4, oy = H - 51;
      const PX = x => ox + x * sc;
      const PY = y => oy - y * sc;
      cv.calibrate(sc, "m");

      // 場景：遊樂園。地面就是 y = 0 基準面
      const AP = PL.apparatus;
      AP.outdoor(ctx, W, H, PY(0), { ground: "grass", city: true, sunX: W * 0.12, sunY: 34 });
      D.text(ctx, "y = 0 の基準面", 14, PY(0) + 36,
        { color: PL.col("text-dim"), size: 10.5, weight:"650" });

      // 高度座標
      for (let y = 0; y <= worldH; y += sc < 35 ? 1 : 0.5) {
        D.line(ctx, 26, PY(y), 34, PY(y), PL.theme.pale(0.25), 1);
        D.text(ctx, PL.fmt(y, 1), 24, PY(y) + 3,
          { color: PL.col("text-faint"), size: 8.5, align: "right" });
      }
      D.text(ctx, "高さ / m", 8, 89, { color: PL.col("text-dim"), size: 10.5 });

      // 軌道：斜坡＋平段＋圓環 —— 雙鋼軌 + 枕木 + 支撐柱
      // 每影格只重畫「跟著球動」的部分；鋼軌與柱子用靜態圖層，改參數時才重畫。
      const total = loopEnd();
      const railKey = [sR.get(), sH.get(), W, H, sc, ox, oy, PL.theme.name()].join("|");
      if (!draw._railKey || draw._railKey !== railKey) {
        draw._railKey = railKey;
        draw._rails = document.createElement("canvas");
        draw._rails.width = Math.round(W * cv.dpr);
        draw._rails.height = Math.round(H * cv.dpr);
        const rctx = draw._rails.getContext("2d");
        rctx.setTransform(cv.dpr, 0, 0, cv.dpr, 0, 0);
        // 立柱先畫（在軌道後面）：白色鋼管
        rctx.lineCap = "round";
        for (let i = 4; i <= 32; i += 3) {
          const p = pointAt(total * i / 36);
          if (p.part === "loop" || p.y < 0.04) continue;
          rctx.strokeStyle = "rgba(90,98,112,0.9)"; rctx.lineWidth = 5;
          rctx.beginPath(); rctx.moveTo(PX(p.x), PY(p.y) + 2); rctx.lineTo(PX(p.x), PY(0)); rctx.stroke();
          rctx.strokeStyle = "rgba(235,238,242,0.95)"; rctx.lineWidth = 3;
          rctx.beginPath(); rctx.moveTo(PX(p.x), PY(p.y) + 2); rctx.lineTo(PX(p.x), PY(0)); rctx.stroke();
          rctx.fillStyle = "rgba(120,126,136,0.9)"; rctx.fillRect(PX(p.x) - 5, PY(0) - 3, 10, 4);
        }
        // 圓環底下的支撐 A 字架
        {
          const lc = { x: RAMP_LEN() + FLAT_LEN, y: sR.get() };
          rctx.strokeStyle = "rgba(235,238,242,0.9)"; rctx.lineWidth = 3;
          rctx.beginPath();
          rctx.moveTo(PX(lc.x - sR.get() * 0.7), PY(0)); rctx.lineTo(PX(lc.x), PY(lc.y));
          rctx.lineTo(PX(lc.x + sR.get() * 0.7), PY(0)); rctx.stroke();
        }
        rctx.strokeStyle = "rgba(150,24,20,0.95)";
        rctx.lineWidth = 6; rctx.lineCap = "round";
        rctx.beginPath();
        for (let i = 0; i <= 160; i++) {
          const p = pointAt(total * i / 160);
          i ? rctx.lineTo(PX(p.x), PY(p.y)) : rctx.moveTo(PX(p.x), PY(p.y));
        }
        rctx.stroke();
        rctx.strokeStyle = "rgba(236,86,70,0.95)";
        rctx.lineWidth = 2.6;
        rctx.beginPath();
        for (let i = 0; i <= 160; i++) {
          const p = pointAt(total * i / 160);
          const q = pointAt(Math.min(total, total * i / 160 + total / 200));
          const dx = q.x - p.x, dy = q.y - p.y, len = Math.hypot(dx, dy) || 1;
          const oxn = -dy / len * 0.012, oyn = dx / len * 0.012;
          i ? rctx.lineTo(PX(p.x + oxn), PY(p.y + oyn)) : rctx.moveTo(PX(p.x + oxn), PY(p.y + oyn));
        }
        rctx.stroke();
        // 枕木
        rctx.strokeStyle = "rgba(90,100,118,0.75)";
        rctx.lineWidth = 1.6;
        for (let i = 0; i <= 36; i++) {
          const a = total * i / 36, p = pointAt(a), q = pointAt(Math.min(total, a + total / 200));
          const dx = q.x - p.x, dy = q.y - p.y, len = Math.hypot(dx, dy) || 1;
          const nx = -dy / len * 0.055, ny = dx / len * 0.055;
          rctx.beginPath();
          rctx.moveTo(PX(p.x - nx), PY(p.y - ny));
          rctx.lineTo(PX(p.x + nx), PY(p.y + ny));
          rctx.stroke();
        }
      }
      if (draw._rails) ctx.drawImage(draw._rails, 0, 0, W, H);
      grip.place(PX(0), PY(sH.get()));
      geo = { sc };

      // 釋放高度線與 h_min 線
      D.line(ctx, PX(0) - 10, PY(sH.get()), PX(RAMP_LEN() * 0.5), PY(sH.get()),
        MC(), 1.4, [6, 5]);
      // 同一列比高度，避免在接近臨界時兩個數值和車廂重疊。
      D.text(ctx, "h = " + PL.fmt(sH.get(), 3) + " m", 15, 62,
        { color: MC(), size: 11, weight: "700" });
      const hm = hMin();
      const center = RAMP_LEN() + FLAT_LEN, xC = PX(center);
      D.line(ctx, PX(center - R), PY(hm), PX(center + R), PY(hm), PL.col("warn"), 1.4, [4, 4]);
      D.text(ctx, "2R = " + PL.fmt(2*R, 2) + " m", W*.47, 62,
        { color: PL.col("text"), size: 11, align: "center", weight: "700" });
      D.text(ctx, "2.5R = " + PL.fmt(hm, 3) + " m", W-15, 62,
        { color: PL.col("warn"), size: 11, align: "right", weight: "700" });
      D.line(ctx, xC, PY(0), xC, PY(2 * R), PL.theme.pale(.52), 1.2, [4, 4]);
      const zoomLoop=R*sc<21;
      if(!zoomLoop)D.text(ctx,"2R",xC,PY(R)+4,{color:PL.col("text"),size:11,align:"center",weight:"700"});
      const stop = event(), mark = pointAt(stop.arc);
      if (stop.type === "turn" || stop.type === "leave") {
        const danger = stop.type === "leave" ? PL.col("danger") : PL.col("warn");
        D.disc(ctx, PX(mark.x), PY(mark.y), 5, { stroke: danger, width: 2 });
        const endX = Math.min(W - 30, xC+R*sc+30);
        const endY = PY(hm) - 12;
        D.line(ctx, PX(mark.x), PY(mark.y), endX, endY + 4, danger, 1.5);
        D.text(ctx, stop.type === "leave" ? "N = 0" : "v = 0", endX, endY, { color: danger, size: 10, align: "center", weight: "700" });
      }
      if (detached) {
        ctx.save(); ctx.beginPath();
        for (let i = 0; i <= 32; i++) {
          const u = flightT * i / 32, x = detached.x0 + detached.vx * u, y = detached.y0 + detached.vy0 * u - .5 * sG.get() * u * u;
          i ? ctx.lineTo(PX(x), PY(y)) : ctx.moveTo(PX(x), PY(y));
        }
        ctx.strokeStyle = PL.col("danger"); ctx.lineWidth = 2; ctx.setLineDash([4, 4]); ctx.stroke(); ctx.restore();
      }

      // 小球
      let bx, by, v;
      if (detached) {
        bx = detached.x; by = detached.y; v = Math.hypot(detached.vx, detached.vy);
      } else {
        const p = pointAt(Math.min(s, total));
        bx = p.x; by = p.y; v = s === stop.arc && stop.type === "turn" ? 0 : speedAt(p.y);
      }
      if (rp) rp.mark(PX(bx), PY(by));
      const E = energies();
      const ke = 0.5 * sM.get() * v * v;
      const pe = sM.get() * sG.get() * by;
      const totalE = Math.max(1e-9, ke + pe);

      // 球外圈的能量環：動能與位能各佔一段弧，兩者相加永遠是整圈
      /*
       * 球的半徑隨質量改變。
       * 臨界高度 2.5R 確實與質量無關——那正是要教的結論——
       * 但如果畫面上完全看不出「這顆比較重」，學生只會覺得滑桿壞了。
       * 讓球變大、同時保持軌道與臨界線紋風不動，結論才有說服力。
       */
      const r0 = 7 + sM.get() * 3.2;
      ctx.save();
      ctx.lineWidth = 4; ctx.lineCap = "butt";
      const keFrac = ke / totalE;
      ctx.strokeStyle = KE_C;
      ctx.beginPath(); ctx.arc(PX(bx), PY(by), r0 + 5, -Math.PI / 2, -Math.PI / 2 + TAU * keFrac); ctx.stroke();
      ctx.strokeStyle = E.total ? PE_C : PL.theme.pale(.36);
      ctx.beginPath(); ctx.arc(PX(bx), PY(by), r0 + 5, -Math.PI / 2 + TAU * keFrac, -Math.PI / 2 + TAU); ctx.stroke();
      ctx.restore();
      // 車廂沿切線擺放（脫軌後沿速度方向）；車越重畫得越大
      let tang;
      if (detached) tang = Math.atan2(-detached.vy, detached.vx);
      else { const p = pointAt(s); tang = p.part === "loop" ? -p.phi : -Math.atan(p.slope || 0); }
      AP.coasterCar(ctx, PX(bx), PY(by) + 1, tang, r0 * 2.3, "#e0473c");
      cv.state = { bx, by, tang, v, event: stop.type, mark, flying: !!detached, flightT };
      D.disc(ctx, 22, 19, 4, { fill: KE_C });
      D.text(ctx, "Ek = " + PL.fmt(ke, 2) + " J", 31, 23, { color: KE_C, size: 10.5, weight: "700" });
      D.disc(ctx, W * .36, 19, 4, { fill: PE_C });
      D.text(ctx, "Ep = " + PL.fmt(pe, 2) + " J", W * .36 + 9, 23, { color: PE_C, size: 10.5, weight: "700" });
      D.text(ctx, "E = " + PL.fmt(E.total, 2) + " J", W - 19, 23, { color: PL.col("text"), size: 11, align: "right", weight: "700" });
      const barW = W - 42;
      ctx.fillStyle = PE_C; ctx.fillRect(21, 31, E.total ? barW : 0, 5);
      ctx.fillStyle = KE_C; ctx.fillRect(21, 31, E.total ? barW * keFrac : 0, 5);

      /*
       * 底部速度指示。
       * 重力加速度只改變速率、不改變軌道形狀與臨界高度，
       * 因此在靜止畫面上原本完全看不出 g 有沒有變。
       * 這裡把 v_底 = √(2gh) 畫成一支箭頭：換到月球重力，箭頭就明顯變短。
       */
      const vBottom = speedAt(0);
      const ay=PY(0)+32,ax=Math.min(133,W*.33);
      if(vBottom>0)D.arrow(ctx,ax,ay,ax+vBottom*5.1,ay,{color:KE_C,width:2.4,head:7});
      else D.ring(ctx,ax,ay,4,KE_C,2);
      D.text(ctx, "v = √(2gh) = " + PL.fmt(vBottom, 2) + " m/s",
        W - 14, ay + 4, { color: KE_C, size: 11, weight: "700", align: "right" });

      // 即使放得很高、半徑很小，也能辨認過頂或脫軌的位置。
      if(zoomLoop) {
        const ix=W-101,iy=155,rr=42,mag=rr/(R*sc);
        const lx=x=>ix+(x-center)*rr/R, ly=y=>iy+rr-y*rr/R;
        D.rect(ctx,ix-89,iy-78,178,134,{fill:PL.col("panel-solid"),r:8});
        D.ring(ctx,ix,iy,rr,PL.col("danger"),3);
        D.line(ctx,ix-rr,ly(hm),ix+rr,ly(hm),PL.col("warn"),1.5,[4,3]);
        D.line(ctx,ix,iy-rr,ix,iy+rr,PL.col("text-dim"),1.4,[4,3]);
        D.text(ctx,"2R",ix-6,iy+5,{color:PL.col("text"),align:"right",size:11,weight:"700"});
        D.text(ctx,"×"+PL.fmt(mag,1),ix-82,iy-58,{size:10,color:PL.col("text-dim"),weight:"700"});
        D.line(ctx,ix+15,iy-rr,ix+48,iy-rr,PL.col("text-dim"),1);
        D.line(ctx,ix+42,ly(hm),ix+42,iy-rr,PL.col("warn"),1.3);
        D.text(ctx,"½R",ix+48,iy-rr*1.25+5,{size:11,color:PL.col("warn"),weight:"700"});
        if(sH.get()<=hm)D.line(ctx,ix-rr-14,ly(sH.get()),ix-rr/2,ly(sH.get()),MC(),1.6,[3,3]);
        if(stop.type==="leave"||stop.type==="turn")D.ring(ctx,lx(mark.x),ly(mark.y),6,stop.type==="leave"?PL.col("danger"):PL.col("warn"),2);
        if(s>=loopStart()||detached)D.disc(ctx,lx(bx),ly(by),5,{fill:MC(),stroke:PL.col("text"),width:1.4});
      }
      PL.ui.caption(cv, stop.type === "pass"
        ? "球が下るとき重力による位置エネルギーが運動エネルギーに変わり、力学的エネルギー E = mgh は変わりません。てっぺんでの運動エネルギーが ½mgR 以上あるので、通りぬけられます。"
        : stop.type === "leave"
          ? "垂直抗力がゼロになると車両は接線方向に離れます。破線はレールに再び触れるまでの放物線です。"
          : stop.type === "turn" ? "車両はループの側面かそれより下で速さがゼロになり、折り返す瞬間に画面が止まります。"
          : "出発点と地面が同じ高さなので車両は静止したままです。");
    }

    /* ---------------- 能量–高度圖 ---------------- */
    const chart = PL.ui.chart(PL.ui.charts(root), {
      title: "エネルギーと高さのグラフ（Ep + Ek = E）",
      cap: "球が下るとき重力による位置エネルギーが運動エネルギーに変わり、力学的エネルギーは変わりません。てっぺんでの運動エネルギーが ½mgR 以上あれば通りぬけられ、これが h_min = 2.5R にあたります。"
    });

    function drawChart() {
      chart.clear();
      const E = energies();
      const yMax = Math.max(sH.get(), 2 * sR.get()) * 1.12 + 0.05;
      const eMax = Math.max(E.total, E.critKE, E.m * E.g * yMax) * 1.1;
      const g = PL.graph(chart, { x: 52, y: 18, w: chart.W - 70, h: chart.H - 46 },
        { x0: 0, x1: yMax, y0: 0, y1: eMax });
      g.frame({ xlabel: "高さ y (m)", ylabel: "E / J" });
      g.grid(5, 4);
      // 位能隨高度線性上升、動能線性下降、總和是水平線
      g.fn(y => E.m * E.g * y, { color: PE_C, width: 2.4 });
      if (E.h > 0) g.curve([[0, E.total], [E.h, 0]], { color: KE_C, width: 2.4 });
      g.dot(cv.state.by, E.m * E.g * cv.state.by, { color: PE_C, r: 4 });
      g.dot(cv.state.by, .5 * E.m * cv.state.v ** 2, { color: KE_C, r: 4 });
      g.hline(E.total, { color: PL.col("text-dim"), dash: [6, 5], width: 1.6 });
      g.label(0.05, E.total + eMax * 0.03, "力学的エネルギー E = mgh（水平 → 保存）",
        { color: PL.col("text-dim"), size: 9.5 });
      // 環頂位置與臨界動能
      const topY = 2 * sR.get();
      if (topY <= yMax) {
        g.vline(topY, { color: PL.col("warn"), dash: [5, 4], width: 1.5 });
        g.label(topY, eMax * 0.94, "てっぺん 2R", { color: PL.col("warn"), size: 9.5 });
        if (E.h >= topY) g.dot(topY, Math.max(0, E.total - E.m * E.g * topY),
          { color: KE_C, glow: KE_C, r: 5 });
        g.dot(topY, E.critKE, { color: PL.col("danger"), r: 4 });
        g.label(topY + yMax * 0.02, E.critKE, "½mgR", { color: PL.col("danger"), size: 9.5 });
      }
    }

    /* ---------------- 更新 ---------------- */
    function update() {
      const E = energies();
      draw();
      drawChart();

      const vTop = speedAt(2 * sR.get());
      const vCrit = Math.sqrt(sG.get() * sR.get());
      rE.set(E.total, 2);
      rVb.set(speedAt(0), 2);
      rVt.set(sH.get() < 2 * sR.get() ? "ループのてっぺんに届かない" : vTop, 2);
      rVc.set(vCrit, 2);
      rHm.set(hMin(), 2);
      rRatio.set(hMin() > 0 ? sH.get() / hMin() : 0, 2);

      dv.set(0, E.topKE, 2); dv.tone(0, "");
      dv.set(1, E.critKE, 2); dv.tone(1, "");
      dv.set(2, E.margin, 2); dv.tone(2, E.margin >= 0 ? "ok" : "bad");

      /*
       * 臨界值要用容差判斷，而且要有自己的判定。
       * h 剛好等於 2.5R 時，mg(h−2.5R) 在浮點運算下會算出 −2.22e-16，
       * 用 margin >= 0 判斷會掉到「過不去」那一邊——明明是課本的標準答案。
       * 而且「剛好臨界」本來就是這一題最值得標出來的狀態：
       * 環頂速率恰好等於 √(gR)，軌道正向力恰好為零。
       */
      const tol = Math.max(1e-9, E.total * 1e-9);
      if (Math.abs(E.margin) <= tol) {
        vd.set("ちょうどぎりぎり：てっぺんでの速さがちょうど √(gR) で、レールの垂直抗力は 0", "warn", 1);
      } else if (E.margin > 0) {
        vd.set("ループを通りぬけた（余裕 " + PL.fmt(E.margin, 2) + " J）", "ok",
          Math.min(1, sH.get() / Math.max(1e-9, hMin())));
      } else if (sH.get() >= 2 * sR.get()) {
        vd.set("位置エネルギーは足りても必要な速さが不足しています", "warn",
          Math.min(1, sH.get() / Math.max(1e-9, hMin())));
      } else {
        vd.set("てっぺんの 2R まで上がるエネルギーがない", "bad",
          Math.min(1, sH.get() / Math.max(1e-9, hMin())));
      }
    }

    const anim = PL.loop(dt => {
      if (dt) {
        const stop = event(), g = sG.get();
        let remaining = dt;
        while (remaining > 1e-10) {
          if (detached) {
            // 接觸點為拋物線與圓的二次相交，代入 N = 0 後得到 t = 4vy₀/g。
            const contact = 4 * detached.vy0 / g;
            flightT = Math.min(contact, flightT + remaining);
            detached.vy = detached.vy0 - g * flightT;
            detached.x = detached.x0 + detached.vx * flightT;
            detached.y = Math.max(0, detached.y0 + detached.vy0 * flightT - .5 * g * flightT * flightT);
            if (flightT >= contact) rp.end();
            break;
          }
          if (s >= stop.arc) { rp.end(); break; }
          const p = pointAt(s), v = speedAt(p.y), h = Math.min(remaining, 1 / 240);
          const slope = p.slope || 0, sin = p.part === "loop" ? Math.sin(p.phi) : slope / Math.hypot(1, slope);
          const ds = v * h - .5 * g * sin * h * h;
          if (ds > 0 && s + ds < stop.arc) { s += ds; remaining -= h; continue; }
          remaining -= ds > 0 ? h * (stop.arc - s) / ds : h;
          s = stop.arc;
          if (stop.type !== "leave") { rp.end(); break; }
          const q = pointAt(s), speed = speedAt(q.y), vy = speed * Math.sin(q.phi);
          detached = { x: q.x, y: q.y, x0: q.x, y0: q.y, vx: speed * Math.cos(q.phi), vy, vy0: vy };
          flightT = 0;
        }
      }
      update();
    }, 50);
    // 跑完（過環、脫軌落地或爬不上去）就停；把小球拖回起點（或再按「釋放」）重來
    rp = PL.motion.replay(cv, { loop: anim, label: "球（始点にもどすと、またはなせる）",
      snapshot: () => ({ s, flightT, d: detached ? Object.assign({}, detached) : null }),
      restore: q => { s = q.s; flightT = q.flightT; detached = q.d ? Object.assign({}, q.d) : null; },
      reset: () => { s = 0; detached = null; flightT = 0; }, redraw: update });

    cv.onResize(update); chart.onResize(update);
    update();

    return {
      stop() { anim.stop(); cv.destroy(); chart.destroy(); },
      rerender: update
    };
  }});
})();
