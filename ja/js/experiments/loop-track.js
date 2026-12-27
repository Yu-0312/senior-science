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
    const cv = PL.canvas.create(L.canvasWrap, 0.52, 900);

    let s = 0;                   // 沿軌道走過的弧長（m）
    let detached = null;         // 脫軌時的狀態 {x, y, vx, vy}
    let flightT = 0;

    /* ---------------- 控制項 ---------------- */
    PL.ui.section(L.controls, "パラメータの調節");
    const sM = PL.ui.stepper(L.controls, { label: "質量 m", value: 0.5, min: 0.1, max: 3, step: 0.1, unit: "kg", digits: 1, onChange: reset });
    const sR = PL.ui.stepper(L.controls, { label: "ループの半径 R", value: 0.4, min: 0.2, max: 1.2, step: 0.05, unit: "m", digits: 2, onChange: reset });
    const sG = PL.ui.stepper(L.controls, { label: "重力加速度 g", value: 9.8, min: 1.6, max: 20, step: 0.1, unit: "m/s²", digits: 1, onChange: reset });
    const sH = PL.ui.slider(L.controls, { label: "はなす高さ h", min: 0, max: 3, step: 0.01, value: 1.2, unit: "m", digits: 2, onInput: reset });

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
      "まず、はなす高さをちょうど 2R にします。エネルギーは球をてっぺんまで持ち上げるのに足りますが、そこで速さが 0 になるので通りぬけられません。" +
      "次に「ぎりぎりの h_min にする」を押します。高さは 0.5R 増えただけなのに、球は通りぬけられます。" +
      "その 0.5R で手に入れたのは高さではなく、てっぺんで円運動を続けるのに必要な最小の速さ √(gR) です。");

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
      return sH.get() * (1 - u) * (1 - u * 0.35);
    }
    function rampArc() {
      // 數值積分斜坡弧長
      let len = 0, prev = { x: 0, y: rampY(0) };
      for (let i = 1; i <= 60; i++) {
        const u = i / 60, p = { x: RAMP_LEN() * u, y: rampY(u) };
        len += Math.hypot(p.x - prev.x, p.y - prev.y);
        prev = p;
      }
      return len;
    }

    /* 由弧長取得位置、高度與軌道類型 */
    function pointAt(arc) {
      const ra = rampArc(), R = sR.get();
      if (arc <= ra) {
        // 反解斜坡上的 u（線性搜尋足夠，段數不多）
        let len = 0, prev = { x: 0, y: rampY(0) };
        for (let i = 1; i <= 120; i++) {
          const u = i / 120, p = { x: RAMP_LEN() * u, y: rampY(u) };
          const d = Math.hypot(p.x - prev.x, p.y - prev.y);
          if (len + d >= arc) {
            const f = (arc - len) / (d || 1);
            return { x: prev.x + (p.x - prev.x) * f, y: prev.y + (p.y - prev.y) * f, part: "ramp", theta: 0 };
          }
          len += d; prev = p;
        }
        return { x: RAMP_LEN(), y: 0, part: "ramp", theta: 0 };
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

    /*
     * 圓環內側的軌道正向力：N = m v²/R − m g cosθ（θ 為距環頂的角度）
     * N < 0 代表軌道必須「拉」住物體才行，但軌道只能推不能拉 → 脫軌。
     */
    function normalForce(p) {
      if (p.part !== "loop") return Infinity;
      const v = speedAt(p.y), R = sR.get(), m = sM.get(), g = sG.get();
      return m * v * v / R - m * g * Math.cos(p.theta);
    }

    /* 關鍵能量（都以地面為位能零點） */
    function energies() {
      const m = sM.get(), g = sG.get(), R = sR.get(), h = sH.get();
      const total = m * g * h;
      const topKE = Math.max(0, m * g * (h - 2 * R));       // 到環頂還剩多少動能
      const critKE = 0.5 * m * g * R;                        // 環頂維持圓周所需的最小動能
      // 剛好臨界（h = 2.5R）時相減會剩 -2×10⁻¹⁶，那是浮點誤差：當成 0，徽章才不會在課本的標準答案上亮紅燈
      const gap = topKE - critKE;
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
      { label: "てっぺんでの運動エネルギー E<sub>k,頂</sub>", unit: "J", hint: "= mg(h − 2R)" },
      { label: "ぎりぎりの運動エネルギー ½mgR", unit: "J", hint: "円運動を続けるのに必要" },
      { label: "運動エネルギーの余裕 ΔE<sub>k</sub>", unit: "J", hint: "= mg(h − 2.5R)。負なら通りぬけられない" }
    ]);

    PL.ui.causality(L.canvasWrap.parentNode, {
      title: "2 つの条件は分けて考える",
      rows: [
        { name: "上がれる", tone: "a", note: "エネルギーは物体をループのてっぺんの高さ 2R まで持ち上げるのに足りる。これは「届く」ことしか保証せず、「通りぬけられる」ことは保証しない。" },
        { name: "通りぬけられる", tone: "b", note: "てっぺんでも速さ √(gR) が残っていないと、レールが下向きの力を出せない。2 つを合わせて初めて h ≥ 2.5R。" },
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
    const grip = PL.ui.handle(cv, { slider: sH, label: "はなす位置（上下に引いて高さ h を変える）",
      toValue: (x, y) => { if (!hDrag) hDrag = { y, h: sH.get(), sc: geo ? geo.sc : 100 }; return hDrag.h + (hDrag.y - y) / hDrag.sc; },
      onRelease: () => { hDrag = null; } });

    /* ---------------- 主畫面 ---------------- */
    function draw() {
      const { ctx, W, H } = cv;
      cv.clear(); D.bg(cv);
      const R = sR.get();
      const worldW = RAMP_LEN() + FLAT_LEN + 2 * R + 0.6;
      const worldH = Math.max(sH.get(), 2 * R) + 0.5;
      const pad = 46;
      const sc = Math.min((W - pad * 2) / worldW, (H - pad * 1.7) / worldH);
      const ox = pad, oy = H - pad * 0.9;
      const PX = x => ox + x * sc;
      const PY = y => oy - y * sc;
      cv.calibrate(sc, "m");

      // 場景：遊樂園。地面就是 y = 0 基準面
      const AP = PL.apparatus;
      AP.outdoor(ctx, W, H, PY(0), { ground: "grass", city: true, sunX: W * 0.12, sunY: 34 });
      D.text(ctx, "y = 0 の基準面", 78, PY(0) + 18,
        { color: PL.col("text-faint"), size: 9.5 });

      // 高度座標
      for (let y = 0; y <= worldH; y += 0.5) {
        D.line(ctx, 26, PY(y), 34, PY(y), PL.theme.pale(0.25), 1);
        D.text(ctx, PL.fmt(y, 1), 24, PY(y) + 3,
          { color: PL.col("text-faint"), size: 8.5, align: "right" });
      }
      D.text(ctx, "高さ / m", 26, Math.max(44, PY(worldH) - 8), { color: PL.col("text-faint"), size: 9 });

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
      // 文字往右讓出起點，起點上有「釋放點」把手
      D.text(ctx, "はなす高さ h = " + PL.fmt(sH.get(), 2) + " m", PX(0) + 18, PY(sH.get()) - 10,
        { color: MC(), size: 10.5, weight: "700" });
      const hm = hMin();
      const hmEnd = Math.min(PX(RAMP_LEN() + FLAT_LEN + 2 * sR.get() + 0.3), W - 106);
      D.line(ctx, PX(RAMP_LEN() + FLAT_LEN - 0.3), PY(hm), hmEnd, PY(hm),
        PL.col("warn"), 1.4, [4, 4]);
      D.text(ctx, "h_min = 2.5R = " + PL.fmt(hm, 2) + " m", hmEnd + 5, PY(hm) + 4,
        { color: PL.col("warn"), size: 10 });
      // 環頂 2R：圓環小的時候，上面緊接著就是 h_min 的虛線，改寫在環頂左邊
      const topY = 2 * sR.get(), snug = PY(topY) - PY(hm) < 24;
      D.text(ctx, "てっぺん 2R", PX(RAMP_LEN() + FLAT_LEN - (snug ? 0.7 * sR.get() : 0)) - (snug ? 6 : 0), PY(topY) + (snug ? 6 : -10),
        { color: PL.col("text-faint"), size: 9.5, align: snug ? "right" : "center" });

      // 小球
      let bx, by, v;
      if (detached) {
        bx = detached.x; by = detached.y; v = Math.hypot(detached.vx, detached.vy);
      } else {
        const p = pointAt(Math.min(s, total));
        bx = p.x; by = p.y; v = speedAt(p.y);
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
      ctx.strokeStyle = PE_C;
      ctx.beginPath(); ctx.arc(PX(bx), PY(by), r0 + 5, -Math.PI / 2 + TAU * keFrac, -Math.PI / 2 + TAU); ctx.stroke();
      ctx.restore();
      // 車廂沿切線擺放（脫軌後沿速度方向）；車越重畫得越大
      let tang;
      if (detached) tang = Math.atan2(-detached.vy, detached.vx);
      else { const pA = pointAt(Math.min(s, total)), pB = pointAt(Math.min(total, Math.min(s, total) + 0.01)); tang = Math.atan2(-(pB.y - pA.y), pB.x - pA.x || 1e-6); }
      AP.coasterCar(ctx, PX(bx), PY(by) + 1, tang, r0 * 2.3, "#e0473c");

      D.text(ctx, "球のまわりの輪：", 40, 24, { color: PL.col("text-faint"), size: 9.5 });
      D.disc(ctx, 104, 21, 4, { fill: KE_C });
      D.text(ctx, "運動エネルギー Ek", 112, 24, { color: KE_C, size: 9.5 });
      D.disc(ctx, 168, 21, 4, { fill: PE_C });
      D.text(ctx, "位置エネルギー Ep", 176, 24, { color: PE_C, size: 9.5 });
      D.text(ctx, "2 つの和（力学的エネルギー）はずっと変わらない", 232, 24, { color: PL.col("text-faint"), size: 9.5 });

      /*
       * 底部速度指示。
       * 重力加速度只改變速率、不改變軌道形狀與臨界高度，
       * 因此在靜止畫面上原本完全看不出 g 有沒有變。
       * 這裡把 v_底 = √(2gh) 畫成一支箭頭：換到月球重力，箭頭就明顯變短。
       */
      const vBottom = speedAt(0);
      const bxBottom = RAMP_LEN() + FLAT_LEN * 0.5;
      D.arrow(ctx, PX(bxBottom - 0.05), PY(0) - 16, PX(bxBottom - 0.05) + vBottom * sc * 0.10, PY(0) - 16,
        { color: KE_C, width: 2.2, head: 7 });
      // 寫在草地上：圓環裡面有支架、背景有房子，字放那裡看不清楚
      D.text(ctx, "v_底 = √(2gh) = " + PL.fmt(vBottom, 2) + " m/s",
        PX(bxBottom - 0.05), PY(0) + 17, { color: KE_C, size: 11, weight: "700" });

      // 脫軌點標記
      if (detached) {
        D.disc(ctx, PX(detached.x0), PY(detached.y0), 4, { fill: PL.col("danger") });
        D.text(ctx, "ここでレールから離れる（N = 0）", PX(detached.x0) + 8, PY(detached.y0) - 6,
          { color: PL.col("danger"), size: 10, weight: "700" });
      }

      PL.ui.caption(cv, E.margin >= -Math.max(1e-9, E.total * 1e-9)
        ? "球が下るとき重力による位置エネルギーが運動エネルギーに変わり、力学的エネルギー E = mgh は変わりません。てっぺんでの運動エネルギーが ½mgR 以上あるので、通りぬけられます。"
        : "エネルギーが足りない：てっぺんでの運動エネルギーが ½mgR より少ない。不足分 " + PL.fmt(-E.margin, 3) + " J，" +
          "レールが下向きの力を出せないので、球はてっぺんの手前でレールから離れます。");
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
      const eMax = Math.max(E.total, 1e-6) * 1.15;
      const g = PL.graph(chart, { x: 52, y: 18, w: chart.W - 70, h: chart.H - 46 },
        { x0: 0, x1: yMax, y0: 0, y1: eMax });
      g.frame({ xlabel: "高さ y (m)", ylabel: "E / J" });
      g.grid(5, 4);
      // 位能隨高度線性上升、動能線性下降、總和是水平線
      g.fn(y => E.m * E.g * y, { color: PE_C, width: 2.4 });
      g.fn(y => Math.max(0, E.total - E.m * E.g * y), { color: KE_C, width: 2.4 });
      g.hline(E.total, { color: PL.col("text-dim"), dash: [6, 5], width: 1.6 });
      g.label(0.05, E.total + eMax * 0.03, "力学的エネルギー E = mgh（水平 → 保存）",
        { color: PL.col("text-dim"), size: 9.5 });
      // 環頂位置與臨界動能
      const topY = 2 * sR.get();
      if (topY <= yMax) {
        g.vline(topY, { color: PL.col("warn"), dash: [5, 4], width: 1.5 });
        g.label(topY, eMax * 0.94, "てっぺん 2R", { color: PL.col("warn"), size: 9.5 });
        g.dot(topY, Math.max(0, E.total - E.m * E.g * topY),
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
        vd.set("上がれるが通りぬけられない：てっぺんでの速さが √(gR) に足りない", "warn",
          Math.min(1, sH.get() / Math.max(1e-9, hMin())));
      } else {
        vd.set("てっぺんの 2R まで上がるエネルギーがない", "bad",
          Math.min(1, sH.get() / Math.max(1e-9, hMin())));
      }
    }

    const anim = PL.loop(dt => {
      if (dt) {
        const total = loopEnd();
        if (detached) {
          // 脫軌後的拋體運動
          flightT += dt;
          detached.vy -= sG.get() * dt;
          detached.x += detached.vx * dt;
          detached.y += detached.vy * dt;
          if (detached.y <= 0) { detached.y = 0; rp.end(); }
        } else {
          const p = pointAt(Math.min(s, total));
          const v = speedAt(p.y);
          if (v <= 1e-6 && p.part === "loop") {
            // 速度歸零：能量連爬到這裡都不夠，往回滑
            rp.end();
          } else {
            /*
             * 只用 v = √(2g(h − y)) 推進，從靜止釋放的那一刻 v = 0，小球永遠起不了步
             * （按「釋放」畫面完全不動）。補上切線加速度 a = −g·dy/ds 的二階項：
             * 起點 v = 0 但 a > 0，小球就會開始滑；之後速率仍由能量守恆決定，讀數不變。
             */
            const q2 = pointAt(Math.min(total, s + 1e-3));
            const at = -sG.get() * (q2.y - p.y) / 1e-3;
            const ds = v * dt + 0.5 * at * dt * dt;
            if (ds > 0) s += ds;
          }
          const q = pointAt(Math.min(s, total));
          // 脫軌判斷同樣要容差：臨界狀態下 N 理論上恰為零，
          // 浮點誤差會讓它變成 −1e-16 而誤判成脫軌。
          if (q.part === "loop" && normalForce(q) < -1e-9 * sM.get() * sG.get()) {
            const vv = speedAt(q.y);
            // 脫軌瞬間的速度方向 = 軌道切線
            const tang = q.phi;
            detached = {
              x: q.x, y: q.y, x0: q.x, y0: q.y,
              vx: vv * Math.cos(tang), vy: vv * Math.sin(tang)
            };
            flightT = 0;
          }
          if (s >= total) { s = total; rp.end(); }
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
