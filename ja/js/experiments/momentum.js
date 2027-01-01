/* 模組三 · 動量與碰撞 */
(function () {
  "use strict";
  const PL = window.PhysicsLab, D = PL.draw;
  const MC = () => PL.col("m-color", "#ba68c8");
  const CB = "#7ec7ff";
  // 滑桿最小的非零初速是 0.5 m/s，碰撞運算的尾差不應顯示成極小的速度或總動量。
  const cleanGlider = v => Math.abs(v) < 1e-12 ? 0 : v;
  /* 兩台滑車的初速把手：抓箭頭尖端左右拖。只在「剛重設、還沒開動」時出現——
     拖的是初始條件，跑到一半改的話滑車會瞬間跳回起點，手就抓不住了 */
  function arrowGrips(cv, su1, su2, unit) {
    const g = { x1: 0, x2: 0, k1: 8, k2: 8 };
    g.h1 = PL.ui.handle(cv, { slider: su1, label: "m₁ の初速度 u₁（ドラッグ：" + unit + "矢印）", toValue: x => (x - g.x1) / g.k1 });
    g.h2 = PL.ui.handle(cv, { slider: su2, label: "m₂ の初速度 u₂（ドラッグ：" + unit + "矢印）", toValue: x => (x - g.x2) / g.k2 });
    g.place = (show, y, x1, x2, k1, k2, y2) => {
      Object.assign(g, { x1, x2, k1, k2 });
      if (show) { g.h1.place(x1 + su1.get() * k1, y); g.h2.place(x2 + su2.get() * k2, y2); } else { g.h1.hide(); g.h2.hide(); }
    };
    return g;
  }

  /*
   * 兩個氣墊軌道實驗共用同一套運動。x₁、x₂ 是緩衝器前端在軌道上的公尺數，
   * 只在畫圖時換算成車身中心的像素位置。手機和投影幕看到的碰撞時刻必須相同。
   */
  function gliderRun(cv, params) {
    const { sm1, sm2, su1, su2, se, start1, start2, draw } = params;
    const length = 24, state = {}, launchSpeed = su1.get();
    function start() {
      const m1 = sm1.get(), m2 = sm2.get(), sum = m1 + m2;
      const v1 = su1.get(), v2 = su2.get(), common = (m1 * v1 + m2 * v2) / sum;
      const separation = (se ? se.get() : 0) * (v1 - v2);
      Object.assign(state, { x1: start1, x2: start2, v1, v2, fresh: true,
        after1: cleanGlider(common - m2 / sum * separation), after2: cleanGlider(common + m1 / sum * separation) });
    }
    start();
    const anim = PL.loop(dt => {
      if (dt && !rp.ended) {
        let { x1, x2, v1, v2 } = state;
        // 一格跨過碰撞時刻，分別用碰前、碰後速度走完兩段，避免滑車穿進彼此。
        const hit = v1 > v2 ? Math.max(0, (x2 - x1) / (v1 - v2)) : Infinity;
        if (hit <= dt + 1e-12) {
          x1 += v1 * hit; x2 = x1; dt = Math.max(0, dt - hit);
          v1 = state.after1; v2 = state.after2;
        }
        const edge = Math.min(v1 < 0 ? -x1 / v1 : Infinity, v2 > 0 ? (length - x2) / v2 : Infinity);
        const travel = Math.min(dt, edge);
        Object.assign(state, { x1: x1 + v1 * travel, x2: x2 + v2 * travel, v1, v2, fresh: false });
        if (dt >= edge || (v1 === 0 && v2 === 0)) rp.end();
      }
      draw();
    });
    const rp = PL.motion.replay(cv, { loop: anim, label: "台車 m₁（始点にもどすとやり直し）",
      snapshot: () => Object.assign({}, state), restore: q => Object.assign(state, q), reset: start, redraw: draw });
    // 理想碰撞的前後兩刻共用同一組位置與時間，只有速度改變。由碰前續播，下一格就碰撞。
    function contactMoment(label, after) {
      let adjusted = false;
      return {
        label,
        get note() {
          const intro = adjusted ? "両方とも静止していたため、左の台車の初速度を初期値に戻しました。" : "";
          if (!after) return intro + "接触直前の全運動量と運動エネルギーの合計を記録します。衝突後も必ず同じ値になるのはどちらですか？";
          if (!se || se.get() === 0) return intro + "2 台はくっついて同じ速度になります。全運動量は保存され、失われた運動エネルギーは変形や熱に使われます。";
          if (se.get() === 1) return intro + "反発係数が 1 なので弾性衝突です。全運動量も運動エネルギーの合計も変わりません。";
          return intro + "全運動量は一定です。衝突前後の運動エネルギーの合計を比べて、反発係数を 1 にして試してみます。";
        },
        apply() {
          anim.stop(); rp.clear(); start();
          // 左車只能向右、右車只能向左。只有兩車都靜止才需要補回示範初速。
          adjusted = state.v1 === 0 && state.v2 === 0;
          if (adjusted) {
            su1.set(launchSpeed);
            su1.el.dispatchEvent(new Event("input", { bubbles: true }));
          }
          const t = (start2 - start1) / (state.v1 - state.v2);
          state.x1 = state.x2 = start1 + state.v1 * t;
          state.fresh = false;
          if (after) { state.v1 = state.after1; state.v2 = state.after2; }
          anim.seek(t); draw();
        }
      };
    }
    const moments = [
      {
        label: "始点", note: "右向きを正とします。2 台の運動量を符号も含めて足すと、全運動量になります。",
        apply() { anim.stop(); rp.clear(); start(); anim.seek(0); draw(); }
      },
      contactMoment("衝突直前", false), contactMoment("衝突直後", true)
    ];
    return {
      state, anim, moments,
      reset() { start(); rp.clear(); anim.seek(0); },
      centers(w1, w2, bumper, y) {
        // 緩衝器伸出車身的長度與 AP.glider 相同，黏住時兩團黏土的邊緣正好接觸。
        const nose = bumper === "clay" ? 7.5 : bumper === "spring" ? 12.5 : 5.5;
        const scale = (cv.W - 48 - w1 - w2 - 2 * nose) / length;
        const a = 24 + w1 / 2 + state.x1 * scale;
        const b = cv.W - 24 - w2 / 2 - (length - state.x2) * scale;
        rp.mark(a, y);
        return [a, b];
      }
    };
  }

  /* 一維碰撞 */
  PL.register("collision", { build(root) {
    const L = PL.ui.layout(root, { controls: "bottom", chrome: "quiet" });
    const cv = PL.canvas.create(L.canvasWrap, 0.5, 780, { minH: 313 });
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
    const run = gliderRun(cv, { sm1, sm2, su1, su2, se, start1: 6, start2: 17, draw });
    function reset() { run.reset(); }
    const grips = arrowGrips(cv, su1, su2, "速さ");
    function draw() {
      const { ctx, W, H } = cv; cv.clear(); D.bg(cv);
      const AP = PL.apparatus;
      const gy = H - 46, { v1, v2, fresh } = run.state;
      cv.state = { x1: run.state.x1, x2: run.state.x2, v1, v2 };
      // 氣墊軌道：兩台滑車浮在軌道上對撞（幾乎沒有摩擦），車身寬度隨質量
      AP.benchTop(ctx, W, H, gy + 30);
      // 同尺度比較接近與分離速率，比值正是恢復係數。
      const approach = su1.get() - su2.get(), relative = cleanGlider(v2-v1);
      const col = PL.col("accent-2"), span = (W-190)/2, zero = W-20-span;
      const barY = Math.min(82, Math.max(50, (gy - 135) * .48));
      D.text(ctx, "e = " + PL.fmt(se.get(), 2), 22, 25, { color: MC(), size: 13, weight: "700" });
      for (const [i, speed, name, color] of [[0, approach, "u₁ − u₂", MC()], [1, relative, "v₂ − v₁", col]]) {
        const y = barY + i * 25;
        D.text(ctx, name + " = " + PL.fmt(speed, 3)+" m/s", 22, y + 4, { size: 11, color, weight: "700" });
        D.line(ctx,zero-span,y,zero+span,y,PL.theme.pale(.14),8);
        D.line(ctx,zero,y-10,zero,y+10,PL.col("text-dim"),1.3);
        const dx=span*speed/Math.max(.5,approach);
        if(speed)D.arrow(ctx,zero,y,zero+dx,y,{color,width:7,head:Math.min(10,Math.abs(dx)*.8)});
        else D.ring(ctx,zero,y,4,color,2);
      }
      // 上列固定為初始接近速率，下列跟著兩車間距的變化率，碰撞時由負轉正或歸零。
      const phase=approach===0?"両台とも静止":v1>v2?"衝突前・接近中":v1<v2?"衝突後・離れる":"衝突後・相対速度ゼロ";
      D.text(ctx,phase,22,barY+52,{color:PL.col("text-dim"),size:11,weight:"700"});
      if(approach>0&&v1<=v2)D.text(ctx,"(v₂ − v₁) / (u₁ − u₂) = "+PL.fmt(relative/approach,2),W-22,barY+52,{color:col,align:"right",size:11,weight:"700"});
      AP.airTrack(ctx, 22, W - 22, gy);
      const w1 = 40 + sm1.get() * 7, w2 = 40 + sm2.get() * 7;
      const p = cleanGlider(sm1.get() * v1 + sm2.get() * v2), K = 0.5 * sm1.get() * v1 * v1 + 0.5 * sm2.get() * v2 * v2;
      // 緩衝器種類就是恢復係數：彈簧撞針（e≈1）、橡皮筋（中間）、黏土（e≈0，碰後黏在一起）
      const e = se.get(), bumper = e >= 0.9 ? "spring" : e === 0 ? "clay" : "rubber";
      const [a, b] = run.centers(w1, w2, bumper, gy - 17);
      AP.glider(ctx, a, gy, w1, 34, { tint: "#b48ad6", label: "m₁", bumperSide: 1, bumper });
      AP.glider(ctx, b, gy, w2, 34, { tint: "#7ec7ff", label: "m₂", bumperSide: -1, bumper });
      D.text(ctx, bumper === "spring" ? "緩衝器：ばねのついた針" : bumper === "clay" ? "緩衝器：粘土（くっつく）" : "緩衝器：輪ゴム",
        W - 44, 26, { color: PL.col("text-dim"), size: 10.5, align: "right", weight: "700" });
      // 整趟維持同一把比例尺，箭頭接近時上下錯開，才不會看起來像碰前已經減速。
      const k=8, y1 = gy - (b - a < 100 || a + v1 * k > b + v2 * k - 48 ? 112 : 66);
      for(const [x,y,v] of [[a,y1,v1],[b,gy-66,v2]]){
        const dx=k*v,tail=PL.clamp(x,10-Math.min(0,dx),W-10-Math.max(0,dx));
        if(tail!==x)D.line(ctx,x,y+8,tail,y+8,PL.col("text-dim"),1,[3,3]);
        if(v)D.arrow(ctx,tail,y,tail+dx,y,{color:PL.col("text"),width:2.2,head:Math.min(8,Math.abs(dx)*.6)});
        else D.ring(ctx,x,y,4,PL.col("text-dim"),2);
        D.text(ctx,PL.fmt(v,Math.abs(v)<.01?3:2)+" m/s",x,y-18,{color:PL.col("text"),size:12,align:"center",weight:"650"});
      }
      grips.place(fresh && !run.anim.running, y1, a, b, k, k, gy - 66);
      // 小初速時，保留足夠位數讓近彈性碰撞的動能差也看得出來。
      rP.set(p, 1); rK.set(K, K < 10 ? 3 : 1);
      rStat.set(se.get() >= 0.99 ? "弾性衝突" : se.get() <= 0.01 ? "完全非弾性" : "非弾性衝突");
    }
    cv.onResize(draw); run.anim.start();
    function exploreReadings() {
      const { x1, x2, v1, v2 } = run.state;
      return [
        ["台車の緩衝器の間隔", PL.fmt(x2 - x1, 2) + " m"],
        ["台車 m₁ の速度", PL.minus(PL.fmt(v1, 2)) + " m/s"],
        ["台車 m₂ の速度", PL.minus(PL.fmt(v2, 2)) + " m/s"]
      ];
    }
    return { moments: run.moments, exploreReadings, stop() { run.anim.stop(); cv.destroy(); }, rerender: draw };
  }});

  /* 動量守恆（動量向量與長條） */
  PL.register("momentum-cons", { build(root) {
    const L = PL.ui.layout(root, { chrome: "quiet" });
    const cv = PL.canvas.create(L.canvasWrap, 0.6, 780, { minH: 346 });
    const sm1 = PL.ui.slider(L.controls, { label: "質量 m₁", min: 1, max: 6, step: 0.5, value: 4, unit: "kg", digits: 1, onInput: reset });
    const sm2 = PL.ui.slider(L.controls, { label: "質量 m₂", min: 1, max: 6, step: 0.5, value: 2, unit: "kg", digits: 1, onInput: reset });
    const su1 = PL.ui.slider(L.controls, { label: "初速度 u₁", min: 0, max: 8, step: 0.5, value: 4, unit: "m/s", digits: 1, onInput: reset });
    const su2 = PL.ui.slider(L.controls, { label: "初速度 u₂", min: -8, max: 0, step: 0.5, value: -3, unit: "m/s", digits: 1, onInput: reset });
    PL.ui.note(L.controls, "ここは完全非弾性衝突です（衝突のあと一体になる）。運動量の合計は変わりませんが、運動エネルギーの合計は減ることに注意します。");
    const row = PL.ui.buttonRow(L.controls);
    PL.ui.button(row, "リセット", reset, { primary: true });
    const rP = PL.ui.readout(L.readouts, { label: "運動量の合計 p", unit: "kg·m/s" });
    const rK = PL.ui.readout(L.readouts, { label: "運動エネルギーの合計 K", unit: "J" });
    const run = gliderRun(cv, { sm1, sm2, su1, su2, start1: 5, start2: 18, draw });
    function reset() { run.reset(); }
    const grips = arrowGrips(cv, su1, su2, "運動量");
    function draw() {
      const { ctx, W, H } = cv; cv.clear(); D.bg(cv);
      const gy = 138, { v1, v2, fresh } = run.state;
      cv.state = { x1: run.state.x1, x2: run.state.x2, v1, v2 };
      const AP = PL.apparatus;
      ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, gy + 34); ctx.clip();
      AP.labRoom(ctx, W, gy + 34, gy + 30, { bench: "wood" });
      ctx.restore();
      AP.airTrack(ctx, 22, W - 22, gy, { hose: false });
      const m1 = sm1.get(), m2 = sm2.get(), p = m1 * v1 + m2 * v2, K = 0.5 * m1 * v1 * v1 + 0.5 * m2 * v2 * v2;
      const w1 = 36 + m1 * 6, w2 = 36 + m2 * 6;
      // 完全非彈性：兩台滑車相對的一面貼著黏土，一碰就黏在一起
      const [a, b] = run.centers(w1, w2, "clay", gy - 15);
      AP.glider(ctx, a, gy, w1, 30, { tint: "#b48ad6", label: "m₁", bumperSide: 1, bumper: "clay" });
      AP.glider(ctx, b, gy, w2, 30, { tint: "#7ec7ff", label: "m₂", bumperSide: -1, bumper: "clay" });
      const k=2.3;
      const y1 = gy - (a + m1 * v1 * k > b + m2 * v2 * k - 50 ? 104 : 56);
      for (const [x,y,pv,col,label] of [[a,y1,m1*v1,MC(),"p₁"],[b,gy-56,m2*v2,CB,"p₂"]]){
        const dx=pv*k, tail=PL.clamp(x,12-Math.min(0,dx),W-12-Math.max(0,dx));
        if(tail!==x)D.line(ctx,x,y+9,tail,y+9,PL.col("text-dim"),1,[3,3]);
        if(pv)D.arrow(ctx,tail,y,tail+dx,y,{color:col,width:3,head:Math.min(9,Math.abs(dx)*.6)});
        else D.ring(ctx,x,y,4,col,2);
        D.text(ctx,label,tail+dx/2,y-10,{size:12,color:col,align:"center",weight:"700"});
      }
      grips.place(fresh && !run.anim.running, y1, a, b, k * m1, k * m2, gy - 56);
      // 正負動量必須畫在零軸兩側。質心游標則在兩車黏合前後連續移動。
      const cm = (a * m1 + b * m2) / (m1 + m2), bx = 26, by = gy + 52;
      D.arrow(ctx, cm, gy + 23, cm, gy + 6, { color: PL.col("warn"), width: 3, head: 8 });
      D.text(ctx, "CM", cm + 6, gy + 22, { color: PL.col("warn"), size: 10, weight: "700" });
      D.text(ctx, "Σp = " + PL.fmt(p, 2) + " kg·m/s", bx, by + 6, { color: MC(), size: 12, weight: "700" });
      D.text(ctx, "K = " + PL.fmt(K, 2) + " J", W - bx, by + 6, { color: PL.col("warn"), size: 12, align: "right" });
      const center = W / 2, span = center - 76;
      const limit = Math.max(1, Math.abs(m1 * su1.get()), Math.abs(m2 * su2.get()));
      const step = (H - by - 66) / 3;
      for (const [i, label, value, color] of [[0, "p₁", m1 * v1, MC()], [1, "p₂", m2 * v2, CB], [2, "Σp", p, PL.col("ok")]]) {
        const y = by + 40 + step * i, end = center + value * span / limit;
        D.text(ctx, label, bx, y + 4, { color, weight: "700", size: 12 });
        D.line(ctx, center - span, y, center + span, y, PL.theme.pale(.12), 10);
        if (value) D.arrow(ctx, center, y, end, y, { color, width: 7, head: 10 });
        D.text(ctx, (value > 0 ? "+" : "") + PL.fmt(value, 2), W - bx, y + 4, { color, size: 11, align: "right" });
      }
      D.line(ctx, center, by + 24, center, by + 57 + 2 * step, PL.col("text-dim"), 1);
      for (const [x, label] of [[center - span, "−"], [center, "0"], [center + span, "+"]])
        D.text(ctx, label, x, by + 71 + 2 * step, { color: PL.col("text-dim"), size: 12, align: "center" });
      rP.set(p, 1); rK.set(K, 1);
    }
    cv.onResize(draw); run.anim.start();
    return { moments: run.moments, stop() { run.anim.stop(); cv.destroy(); }, rerender: draw };
  }});

  /* 衝量與動量定理 */
  PL.register("impulse", { build(root) {
    const L = PL.ui.layout(root, { chrome: "quiet" });
    const cv = PL.canvas.create(L.canvasWrap, 0.62, 780, { minH: 336 });
    let t = 0, rp = null;
    const reset = () => { t = 0; if (rp) rp.clear(); };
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
      // 只有施力期間加速。直接從時間算位置與速度，跨過截止時刻的那一格也不會多推。
      const applied = Math.min(t, Dt), v = F * applied / m;
      const x = v * (t - applied / 2);
      // 大衝量時縮小比例尺，讓車能跑完施力全程，再滑行至少半秒。
      const track = Math.max(20, J / m * (Dt / 2 + 0.5));
      cv.state = { x, v, t, track };
      const px = 60 + Math.min(x / track, 1) * (W - 120);
      // 風扇車：風扇只在 Δt 內轉動，推力就是 F——「力作用多久」看得見
      const pushing = t < Dt && t > 0;
      D.text(ctx, "J = " + PL.fmt(applied * F, 2) + " / " + PL.fmt(J, 2) + " N·s", 20, 23, { color: MC(), size: 12, weight: "700" });
      D.text(ctx, "t = " + PL.fmt(t, 2) + " s", W - 20, 23, { color: PL.col("text"), align: "right", size: 12 });
      const stop = 60 + (W - 120) * J / m * Dt / (2 * track);
      // 以軌道下方的記號對準風扇車中心，不讓截止線穿過質量數字。
      D.arrow(ctx,stop,gy+18,stop,gy+2,{color:PL.col("accent-2"),width:2.1,head:7});
      D.text(ctx,"t = Δt",stop+9,gy+16,{size:11,color:PL.col("accent-2"),weight:"700"});
      AP.fanCart(ctx, px, gy, 70, 28, t, pushing);
      if (rp) rp.mark(px, gy - 14);
      D.text(ctx, m + " kg", px + 14, gy - 50, { color: PL.col("text"), size: 10.5, weight: "700" });
      if (t < Dt) {
        const ax = Math.min(px + 38, W - 20 - F * 5), ay = ax < px + 38 ? gy - 76 : gy - 16;
        D.arrow(ctx, ax, ay, ax + F * 5, ay, { color: PL.col("accent-2"), width: 2.4, head:Math.min(8,F*3),label: "F" });
      }
      else if (v > 0) {
        const dx=Math.min(v*5,88),sx=Math.min(px,W-24-dx);
        D.arrow(ctx,sx,gy-76,sx+dx,gy-76,{color:PL.col("text"),width:2,head:Math.min(8,dx*.55)});
        D.text(ctx,"v = "+PL.fmt(v,2)+" m/s",sx>122?sx-9:sx+dx+9,gy-72,{color:PL.col("text"),size:11,weight:"700",align:sx>122?"right":"left"});
      }
      iX0 = px + 38; if (t === 0) grip.place(px + 38 + F * 5, gy - 16); else grip.hide();
      // F–t 圖，面積=衝量
      const bx = 40, by = gy + 40, bw = W - 80, bh = H - by - 20;
      const g = PL.graph(cv, { x: bx, y: by, w: bw, h: bh }, { x0: 0, x1: Math.max(3, sDt.get() + 0.5), y0: 0, y1: 22 });
      g.frame({ title: "F – t（面積＝力積＝Δp）", xlabel: "t (s)", ylabel: "F (N)" }); g.grid(6, 4);
      g.area([[0, F], [Dt, F]], { fill: "rgba(186,104,204,0.13)" });
      if (applied > 0) g.area([[0, F], [applied, F]], { fill: "rgba(96,119,224,0.42)" });
      g.curve([[0, 0], [0, F], [Dt, F], [Dt, 0]], { color: MC(), width: 2 });
      if(t<=g.dom.x1)g.vline(t, { color: PL.col("accent-2"), dash: [4, 3] });
      rJ.set(J, 1); rDv.set(J / m, 2); rV.set(v, 2);
    }
    const anim = PL.loop(dt => {
      if (dt && !rp.ended) {
        const Dt = sDt.get(), vf = sF.get() * Dt / sM.get();
        const end = Dt + PL.clamp(20 / vf - Dt / 2, 0.5, 3);
        t = Math.min(t + dt, end);
        if(Math.abs(t-Dt)<1e-10)t=Dt;
        if (t >= end) rp.end();
      }
      draw();
    });
    // 滑到軌道盡頭或滑行 3 秒後就停；把車拖回起點（或再按「施加衝量」）重來
    rp = PL.motion.replay(cv, { loop: anim, label: "扇風機つきの台車（始点にもどすとやり直し）",
      snapshot: () => t, restore: q => { t = q; },
      reset: () => { t = 0; }, redraw: draw });
    function seek(seconds) {
      anim.stop(); rp.clear(); t = seconds; anim.seek(t); draw();
    }
    const moments = [
      { label: "始点", note: "台車はまだ静止しています。力と時間のグラフの長方形から、力を加え終えたときの速度を予想してください。", apply() { seek(0); } },
      { label: "加力の中間", note: "力は一定です。破線の左側の面積は力積全体の半分で、今の速度も力を加え終えたときの半分です。", apply() { seek(sDt.get() / 2); } },
      { label: "力を止める", note: "長方形の面積が力積です。質量に速度の変化を掛けた値と一致しますか？", apply() { seek(sDt.get()); } },
      { label: "惰性走行中", note: "ファンが止まっても台車は等速で進みます。この間の力積はゼロで、運動量は一定です。", apply() { seek(sDt.get() + 0.25); } }
    ];
    function exploreReadings() {
      const F = sF.get(), Dt = sDt.get(), m = sM.get();
      const accumulated = F * Math.min(t, Dt), total = F * Dt;
      return [
        ["この時点までの力積", PL.fmt(accumulated, 3) + " N·s"],
        ["いまの速度", PL.fmt(accumulated / m, 2) + " m/s"],
        ["全区間の力積 J=FΔt", PL.fmt(total, 3) + " N·s"],
        ["全区間の速度変化 Δv", PL.fmt(total / m, 2) + " m/s"]
      ];
    }
    cv.onResize(draw); draw();
    return { moments, exploreReadings, stop() { anim.stop(); cv.destroy(); }, rerender: draw };
  }});

  /* 二維碰撞 */
  PL.register("collision2d", { build(root) {
    const L = PL.ui.layout(root, { chrome: "quiet" });
    const cv = PL.canvas.create(L.canvasWrap, 0.72, undefined, { minH:330 });
    const guided = PL.ask?.guided?.(root);
    let p1, p2, done, rp = null;
    const ticks = 20;   // 一個白球直徑分成幾格
    const sB = PL.ui.slider(L.controls, { label: "衝突パラメータ b", min: -1, max: 1, step: 1 / ticks, value: 0.4, unit: "×2R", digits: 2, onInput: reset });
    const sMr = PL.ui.slider(L.controls, { label: "質量比 m₂/m₁", min: 0.3, max: 3, step: 0.1, value: 1, unit: "", digits: 1, onInput: reset });
    const row = PL.ui.buttonRow(L.controls);
    PL.ui.button(row, "発射", reset, { primary: true, trigger: true });
    PL.ui.note(L.controls, "質量が同じで、一方が静止している 2 球が斜めに弾性衝突すると、衝突後の速度の向きは直角になります。静止した球の速度には向きがないので、角度は「—」と表示します。");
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
      if (rp && guided) anim.stop(); // 改瞄準點先停球，下一次由學生自己發射
      if (rp) rp.clear();
    }
    reset();
    let oY = 0, scale = 1, halfW = 0, halfH = 0;
    const grip = PL.ui.handle(cv, { slider: sB, label: "白球を上下に動かし b を調整", toValue: (x, y) => (y - oY) / (2 * R * scale) });
    function draw() {
      const { ctx, W, H } = cv; cv.clear(); D.bg(cv);
      const top = 55, ox = W * 0.5, oy = (H+top) * 0.5;
      const AP = PL.apparatus;
      /* 撞球檯：白球（球 1）去撞號碼球（球 2），球 2 越重畫得越大 */
      AP.labRoom(ctx, W, H, H + 1, { bench: "none", panels: false });
      const table = AP.billiardTable(ctx, 8, top+8, W - 16, H - top - 16);
      // 窄螢幕也要看得見起點的白球。等比例縮放整個檯面座標系，碰撞時間和角度不變。
      scale = PL.clamp(Math.min(table.w / (2 * (200 + R + 8)), table.h / (2 * (3 * R + 8))), 0.1, 1);
      halfW = table.w / (2 * scale); halfH = table.h / (2 * scale);
      // 白球準線與紅球中心的距離為 b。靶球大小不同時要以兩球半徑和判定接觸。
      const startY = sB.get() * 2 * R, radii = p1.r + p2.r;
      const impactX = Math.abs(startY) < radii ? -Math.sqrt(radii * radii - startY * startY) : null;
      cv.state = { p1, p2, halfW, halfH, startY, impactX, done };
      D.line(ctx, 30, oy, W - 30, oy, "rgba(255,255,255,0.18)", 1, [4, 4]);
      const X = o => ox + o.x * scale, Y = o => oy + o.y * scale;
      const level = oy + startY * scale, hit = ox + (impactX || 0) * scale;
      const guide = "rgba(255,225,144,.86)";
      D.line(ctx, ox - 200 * scale, level, impactX === null ? W - 36 : hit, level, guide, 1.5, [5, 4]);
      if (impactX !== null) {
        D.line(ctx, hit, level, ox, oy, guide, 2);
        // 將碰撞法線延到球面外。位置取接觸瞬間，兩球分開後不隨新的球心位置旋轉。
        if (Math.abs(p1.x - impactX) < 1e-8 || done) {
          const ux = -impactX / radii, uy = -startY / radii;
          ctx.save(); ctx.beginPath();
          ctx.rect(ox - table.w / 2, oy - table.h / 2, table.w, table.h); ctx.clip();
          D.line(ctx, hit - ux * 88 * scale, level - uy * 88 * scale, ox + ux * 132 * scale, oy + uy * 132 * scale, "#ffe69c", 2.8, [7, 5]);
          ctx.restore();
        }
        if (!done) {
          ctx.save(); ctx.strokeStyle = guide; ctx.setLineDash([3, 4]); ctx.lineWidth = 1.6;
          ctx.beginPath(); ctx.arc(hit, level, R * scale, 0, PL.TAU); ctx.stroke(); ctx.restore();
          if (p1.x === -200) D.text(ctx, "接触時の白球", hit - 3, level + (startY < 0 ? -1 : 1) * (R * scale + 15) + 4, { color: guide, size: 11, align: "center" });
        } else {
          D.line(ctx, hit, level, X(p1), Y(p1), "#f8efc9", 2.2);
          D.line(ctx, ox, oy, X(p2), Y(p2), "#f7ac8a", 2.2);
        }
      }
      const ref = ox - 125 * scale;
      D.line(ctx, ref, oy, ref, level, guide, 2);
      for (const y of [oy, level]) D.line(ctx, ref - 4, y, ref + 4, y, guide, 2);
      D.text(ctx, "b", ref, Math.min(oy, level) - 8, { color: guide, align: "center", size: 13, weight: "700" });
      // R 是白球半徑，並非兩球必然相同。偏移量超過半徑和才是錯開。
      const tangent=Math.abs(Math.abs(startY)-radii)<1e-9;
      const meet=tangent?"接するだけ・力積ゼロ":impactX===null?"接触なし":startY===0?"正面衝突":"斜め衝突";
      const compare=tangent?"=":impactX===null?">":"<";
      D.text(ctx,"b / 2R = "+PL.fmt(sB.get(),2),20,22,{color:PL.col("text"),size:12,weight:"700"});
      D.text(ctx,"m₂/m₁ = "+PL.fmt(sMr.get(),1),W-20,22,{color:PL.col("text"),size:12,align:"right",weight:"700"});
      D.text(ctx,"|b| "+compare+" R + R₂",20,46,{color:PL.col("text-dim"),size:12,weight:"700"});
      D.text(ctx,meet,W-20,46,{color:impactX===null?PL.col("warn"):PL.col("ok"),size:12,align:"right",weight:"700"});
      AP.poolBall(ctx, X(p2), Y(p2), p2.r * scale, "#d9463b", null);
      AP.poolBall(ctx, X(p1), Y(p1), p1.r * scale, "#f4f2ea", null);
      if (Math.abs(Math.hypot(p1.x - p2.x, p1.y - p2.y) - p1.r - p2.r) < 1e-9) {
        D.line(ctx, X(p1), Y(p1), X(p2), Y(p2), "rgba(20,32,40,0.9)", 2.4, [4, 3]);
      }
      if (rp) rp.mark(X(p1), Y(p1));
      // 發射前抓白球上下移改瞄準參數 b（偏離中線的距離 ÷ 2R）；打完停下後在起點留一顆淡白球，拖它就重擺下一球
      oY = oy;
      const sx0 = ox - 200 * scale, sy0 = oy + sB.get() * 2 * R * scale, fresh = p1.x === -200;
      if (sx0 > 24 && (fresh || !anim.running)) {
        if (!fresh) { ctx.save(); ctx.globalAlpha = 0.35; AP.poolBall(ctx, sx0, sy0, R * scale, "#f4f2ea", null); ctx.restore(); }
        grip.place(sx0, sy0);
      } else grip.hide();
      [p1, p2].forEach(o => {
        const speed = Math.hypot(o.vx, o.vy);
        if (speed <= 1) return;
        const ux = o.vx / speed, uy = o.vy / speed, len = speed * .49 * scale, edge = o.r * scale + 3;
        // 白球將碰到紅球時，入射箭頭留在白球後方，避免橫穿紅球。
        const back = !done && p1.x > -110 || timeToRail(o) < .55;
        const from = back ? -edge - len : edge, to = from + len;
        const points = [X(o) + ux * from, Y(o) + uy * from, X(o) + ux * to, Y(o) + uy * to];
        D.arrow(ctx, ...points, { color: "#112938", width: 5.2, head: 12 });
        D.arrow(ctx, ...points, { color: o === p1 ? "#ffffff" : "#ffa898", width: 2.8, head: 9 });
      });
      const angle = p => done && Math.hypot(p.vx, p.vy) > 1e-9 ? Math.atan2(-p.vy, p.vx) * 180 / Math.PI : null;
      const a1 = angle(p1), a2 = angle(p2);
      rA1.set(a1, 1); rA2.set(a2, 1); rAng.set(a1 == null || a2 == null ? null : Math.abs(a1 - a2), 1);
    }
    function timeToRail(p) {
      const tx = p.vx ? (halfW - p.r - Math.sign(p.vx) * p.x) / Math.abs(p.vx) : Infinity;
      const ty = p.vy ? (halfH - p.r - Math.sign(p.vy) * p.y) / Math.abs(p.vy) : Infinity;
      return Math.max(0, Math.min(tx, ty));
    }
    // 動畫與跳選共用同一個碰撞解。偏移恰等於半徑和時只有擦邊，沒有法向衝量。
    function contactX() {
      const d = p1.r + p2.r;
      return Math.abs(p1.y) < d ? -Math.sqrt(d * d - p1.y * p1.y) : null;
    }
    function collide() {
      const d = p1.r + p2.r, nx = -p1.x / d, ny = -p1.y / d;
      const impulse = 2 * p1.vx * nx / (1 / p1.m + 1 / p2.m);
      p1.vx -= impulse * nx / p1.m; p1.vy -= impulse * ny / p1.m;
      p2.vx = impulse * nx / p2.m; p2.vy = impulse * ny / p2.m;
      done = true;
    }
    function move(dt) {
      p1.x += p1.vx * dt; p1.y += p1.vy * dt;
      p2.x += p2.vx * dt; p2.y += p2.vy * dt;
    }
    const railTime = () => Math.min(timeToRail(p1), timeToRail(p2));
    const anim = PL.loop(dt => {
      if (dt && !rp.ended) {
        // 球 2 靜止在原點。先走到兩球剛好相切，再沿球心連線交換衝量。
        // 若等到下一格才判斷，快轉時白球可能已經越過球心，連散射方向都會相反。
        const x = done ? null : contactX();
        if (x !== null) {
          const hit = (x - p1.x) / p1.vx;
          if (hit <= dt + 1e-12) { dt = Math.max(0, dt - hit); p1.x = x; collide(); }
        }
        const rail = railTime();
        move(Math.min(dt, rail));
        if (dt >= rail) rp.end();   // 任一球碰到檯邊就停，保留兩球位置供比較
      }
      draw();
    });
    rp = PL.motion.replay(cv, { loop: anim, label: "白い球（始点にもどすとまた打てる）",
      snapshot: () => ({ a: Object.assign({}, p1), b: Object.assign({}, p2), done }),
      restore: q => { p1 = Object.assign({}, q.a); p2 = Object.assign({}, q.b); done = q.done; },
      reset: () => { const keep = rp; rp = null; reset(); rp = keep; }, redraw: draw });
    function seek(phase) {
      anim.stop(); reset();
      const adjusted = contactX() === null;
      if (adjusted) {
        // 一般發射仍可擦過。只有跳選示範時，把偏移往中線移到最近的有效刻度。
        const limit = (p1.r + p2.r) / (2 * R);
        sB.set(Math.sign(p1.y) * (Math.ceil(limit * ticks) - 1) / ticks);
        sB.el.dispatchEvent(new Event("input", { bubbles: true }));
      }
      let t = 0;
      if (phase > 0) {
        const x = contactX();
        t = (x - p1.x) / p1.vx; p1.x = x;
        // 碰前和交換衝量那一刻，兩球的位置不變，可直接對照速度箭頭。
        if (phase >= 2) collide();
        if (phase === 3) {
          const dt = Math.min(0.65, railTime() / 2);
          move(dt); t += dt;
        }
      }
      anim.seek(t); draw();
      return adjusted;
    }
    const moments = [
      ["始点", "白い球は右に進み、赤い球は静止しています。2 球を合わせた上下方向の運動量はいくらですか？"],
      ["衝突直前", "衝突の直前です。2 球の中心を結ぶ破線を見て、赤い球がどちらへ進むか予想してください。"],
      ["衝突の瞬間", "2 球が受ける力積は大きさが等しく、向きが逆です。静止していた赤い球は、両球の中心を結ぶ直線に沿って飛び出します。"],
      ["衝突直後", "質量が等しく一方が初め静止していると、斜めの弾性衝突後に 2 球の速度がなす角は 90° です。一方が止まると角度は定まりません。"]
    ].map(([label, explanation], phase) => {
      let adjusted = false;
      return {
        label,
        get note() { return (adjusted ? "このままではかすめるかすれ違うため、白い球を中心線に近づけました。" : "") + explanation; },
        apply() { adjusted = seek(phase); }
      };
    });
    function exploreReadings() {
      // 檯面只有模型座標，以兩球相切時的球心距為基準，避免把畫布像素當作公尺。
      const distance = Math.hypot(p1.x - p2.x, p1.y - p2.y);
      return [["球の中心間距離（半径の和を基準）", PL.fmt(distance / (p1.r + p2.r), 2) + " 倍"]];
    }
    cv.onResize(draw); anim.start();
    return { moments, exploreReadings, stop() { anim.stop(); cv.destroy(); }, rerender: draw };
  }});

  /* 反衝與爆炸 */
  PL.register("recoil", { build(root) {
    const guided = PL.ask?.guided?.(root);
    const L = PL.ui.layout(root, { controls: "bottom", chrome: "quiet" });
    const cv = PL.canvas.create(L.canvasWrap, 0.5, 780, { minH: 322 });
    let x1, x2, v1, v2, fired, age = 0, rp = null;
    const sM1 = PL.ui.slider(L.controls, { label: "砲身の質量 M", min: 4, max: 30, step: 1, value: 16, unit: "kg", digits: 0, onInput: reset });
    const sM2 = PL.ui.slider(L.controls, { label: "砲弾の質量 m", min: 0.5, max: 6, step: 0.5, value: 2, unit: "kg", digits: 1, onInput: reset });
    const sE = PL.ui.slider(L.controls, { label: "爆発で出す（砲弾の速さ）", min: 4, max: 20, step: 1, value: 12, unit: "m/s", digits: 0, onInput: reset });
    const row = PL.ui.buttonRow(L.controls);
    PL.ui.button(row, "発射", () => { reset(); fired = true; anim.start(); }, { primary: true, trigger: true });
    PL.ui.button(row, "リセット", reset);
    const rV1 = PL.ui.readout(L.readouts, { label: "砲身の反動 V", displayLabel: "今の砲の速さ |V|", unit: "m/s" });
    const rV2 = PL.ui.readout(L.readouts, { label: "砲弾の速さ v", displayLabel: "今の弾の速さ |v|", unit: "m/s" });
    const rP = PL.ui.readout(L.readouts, { label: "運動量の合計 p", unit: "kg·m/s" });
    function reset() { x1 = 0; x2 = 0; v1 = 0; v2 = 0; fired = false; age = 0; if (rp) rp.clear(); }
    reset();
    // 發射前拖「預期砲彈」箭頭尖端改爆炸釋放的砲彈速度（兩支箭以相同單位換算）
    let rX0 = 0, arrowScale = 6;
    const grip = PL.ui.handle(cv, { slider: sE, label: "砲弾の速さ（矢印をドラッグ）", toValue: x => (x - rX0) / arrowScale });
    function draw() {
      const { ctx, W, H } = cv; cv.clear(); D.bg(cv);
      const AP = PL.apparatus;
      const gy = H - 46, cx = W * 0.42;
      AP.benchTop(ctx, W, H, gy + 10);
      AP.steel(ctx, 20, gy, W - 40, 8, -6);
      const M = sM1.get(), m = sM2.get();
      if (fired && v2 === 0) { v2 = sE.get(); v1 = -m * v2 / M; }
      cv.state = { x1, x2, fired, age, v1, v2 };
      // 大砲放在軌道上、輪子可以自由滾：開砲時整台往後退
      const cs = Math.min(1, W / 580) * (1.25 + M / 30 * 0.9), pivotY = gy - AP.cannonWheelDrop(cs), barrel = 58 * cs;
      // 右端的沙箱接住砲彈；左端的彈簧擋板緩衝後座
      const sbx = W - 55;
      const ppm = Math.min((cx - 66 - 38 * cs) / 4.5, (sbx - 35 - cx - barrel) / 6);
      arrowScale = Math.min(8, (W*.5-39)/Math.max(20,20*m/M));
      AP.woodBlock(ctx, sbx, gy, 70, 44, 0);
      ctx.fillStyle = "rgb(218,190,130)"; ctx.fillRect(sbx - 31, gy - 44, 62, 8);
      D.text(ctx, "砂箱", sbx, gy - 50, { color: PL.col("text-dim"), size: 10, align: "center" });
      AP.steel(ctx, 26, gy - 36, 8, 36, 0);
      D.spring(ctx, 34, gy - 18, 70, gy - 18, 4, 5, "#9aa8b8");
      const ballR = 5 + m * 1.3;
      AP.sportBall(ctx, cx + barrel - ballR + x2 * ppm, pivotY, ballR, "cannonball", x2);
      if (rp && fired) rp.mark(cx + barrel - ballR + x2 * ppm, pivotY);
      AP.cannon(ctx, cx + x1 * ppm, pivotY, 0, { s: cs, fired: fired ? age : null, roll: x1 * ppm / (12 * cs) });
      D.text(ctx, "M = " + M + " kg", cx + x1 * ppm - 10, gy + 26, { color: PL.col("text-dim"), size: 11, align: "center", weight: "700" });
      /*
       * 「爆炸釋放（砲彈速度）」原本只在按下發射之後才影響畫面。
       * 動量守恆的重點是「兩邊的 mv 大小相等、方向相反」，
       * 這件事在發射前就可以先算給學生看，讓他預測再驗證。
       */
      grip.hide();
      const vp2 = fired ? v2 : sE.get(), vp1 = -m * vp2 / M;
      // 固定兩個速度的起點，滑動器只改長度。極小後座仍能從正負號讀出方向。
      const pX=W/2-9,pY=gy-91,bX=W/2+9,hide=guided&&!fired;
      const recoilLen=-vp1*arrowScale;
      D.line(ctx,pX,pY,20,pY,PL.theme.pale(.18),1.7);
      D.line(ctx,bX,pY,W-20,pY,PL.theme.pale(.18),1.7);
      for(let n=0;n*arrowScale*5<W/2-34;n++){
        for(const x of [pX-5*n*arrowScale,bX+5*n*arrowScale])D.line(ctx,x,pY-5,x,pY+5,PL.col("text-faint"),1.15);
      }
      if(!hide)D.arrow(ctx,pX,pY,pX-recoilLen,pY,{color:MC(),width:2.5,head:Math.min(7,recoilLen*.8)});
      D.arrow(ctx,bX,pY,bX+vp2*arrowScale,pY,{color:CB,width:2.5,head:7});
      const predicted=fired?"":"予測 ";
      D.text(ctx,hide?"V = ?":predicted+"V = "+PL.fmt(vp1,recoilLen<6?3:2)+" m/s",W*.25,pY-22,{color:MC(),size:11,align:"center",weight:"700"});
      D.text(ctx,predicted+"v = "+PL.fmt(vp2,1)+" m/s",W*.75,pY-22,{color:CB,size:11,align:"center",weight:"700"});
      D.text(ctx,"5 m/s",bX+5*arrowScale,pY+22,{color:PL.col("text-dim"),size:10,align:"center"});
      if(fired)D.text(ctx,"|V| = "+PL.fmt(-vp1,2)+" m/s",W*.25,pY+22,{color:PL.col("text-dim"),size:10,align:"center"});
      if(!fired){rX0=bX;grip.place(bX+vp2*arrowScale,pY); }
      D.text(ctx, hide ? "M = " + M + " kg  ·  m = " + m + " kg" : "M V = −m v = −" + PL.fmt(m * vp2, 1) + " kg·m/s", W / 2, 25, { color: PL.col("text"), size: 12, align: "center" });
      // 動量長條：砲身往左、砲彈往右，一樣長——合起來還是零
      {
        const pv = fired ? m * v2 : hide ? 0 : m * sE.get(), pw = Math.min(340, W * .72), px0 = W / 2, py0 = 42, bl = Math.min(pw / 2 - 10, pv * (pw / 2 - 10) / 120);
        AP.infoCard(ctx, px0 - pw / 2, py0, pw, 63);
        D.line(ctx, px0, py0 + 22, px0, py0 + 56, PL.col("text-faint"), 1);
        ctx.save(); if (!fired) ctx.globalAlpha = 0.45;
        D.rect(ctx, px0 - bl, py0 + 27, bl, 12, { fill: MC(), r: 3 });
        D.rect(ctx, px0, py0 + 27, bl, 12, { fill: CB, r: 3 });
        ctx.restore();
        D.text(ctx, "砲身 MV", px0 - 6, py0 + 54, { color: PL.col("text-dim"), size: 10.5, align: "right" });
        D.text(ctx, "砲弾 mv", px0 + 6, py0 + 54, { color: PL.col("text-dim"), size: 10.5 });
        D.text(ctx, "運動量の合計 " + PL.fmt(fired ? M * v1 + m * v2 : 0, 1), px0, py0 + 17, { color: PL.col("text"), size: 11, align: "center", weight: "700" });
      }
      rV1.set(Math.abs(v1), 2); rV2.set(v2, 1); rP.set(M * v1 + m * v2, 2);
    }
    const anim = PL.loop(dt => {
      if (dt && fired && !rp.ended) {
        if (!v2) { v2 = sE.get(); v1 = -sM2.get() * v2 / sM1.get(); }
        const end = Math.min(6 / v2, -4.5 / v1);
        age = Math.min(end, age + dt); x1 = v1 * age; x2 = v2 * age;
        if (age >= end) rp.end();
      }
      draw();
    });
    // 任一側先抵達觀察終點就停；把砲彈拖回砲口（或再按「發射」）重來
    rp = PL.motion.replay(cv, { loop: anim, label: "砲弾（砲口にもどすとまた撃てる）",
      snapshot: () => ({ x1, x2, v1, v2, fired, age }), restore: q => { ({ x1, x2, v1, v2, fired, age } = q); },
      reset: () => { x1 = 0; x2 = 0; v1 = 0; v2 = 0; age = 0; fired = true; }, redraw: draw });
    cv.onResize(draw); draw();
    return { stop() { anim.stop(); cv.destroy(); }, rerender: draw };
  }});

  /* 彈道擺 */
  PL.register("ballistic-pendulum", { build(root) {
    const L = PL.ui.layout(root, { chrome: "quiet" });
    const cv = PL.canvas.create(L.canvasWrap, 0.66, 780, { minH: 375 });
    const guided = PL.ask?.guided?.(root);
    const g = 9.8, Lp = 2; let phase = "ready", bx = 0, th = 0, V = 0, hmax = 0, omega = 0;
    // 觀察範圍止於第一次折返、繩張力歸零或到達最高點。
    // T/(M+m) = V²/L + g(3 cos θ − 2)，不能把任意初動能都換成擺升高度。
    function limit(speed) {
      const q = speed * speed / (g * Lp);
      const kind = q <= 2 ? "turn" : q < 5 ? "slack" : "top";
      const cosine = kind === "turn" ? 1 - q / 2 : kind === "slack" ? (2 - q) / 3 : -1;
      return { kind, angle: Math.acos(cosine), rise: Lp * (1 - cosine) };
    }
    function reset() { phase = "ready"; bx = th = omega = V = hmax = 0; }
    const sm = PL.ui.slider(L.controls, { label: "弾丸の質量 m", min: 0.005, max: 0.1, step: 0.005, value: 0.01, unit: "kg", digits: 3, onInput: reset });
    const sM = PL.ui.slider(L.controls, { label: "木片の質量 M", min: 1, max: 5, step: 0.5, value: 2, unit: "kg", digits: 1, onInput: reset });
    const sv = PL.ui.slider(L.controls, { label: "弾丸の初速度 v", min: 100, max: 500, step: 10, value: 300, unit: "m/s", digits: 0, onInput: reset });
    PL.ui.button(PL.ui.buttonRow(L.controls), "発射", () => { const m = sm.get(), M = sM.get(); V = m * sv.get() / (m + M); hmax = limit(V).rise; phase = "fly"; bx = 0; th = 0; omega = V / Lp; anim.start(); }, { primary: true, trigger: true });
    const rV = PL.ui.readout(L.readouts, { label: "一体になったときの速さ V", unit: "m/s" });
    const rH = PL.ui.readout(L.readouts, { label: "上がる高さ h", unit: "m" });
    const rTh = PL.ui.readout(L.readouts, { label: "振れの角", unit: "°" });
    // 待發射時拖子彈速度箭頭改初速（0.12 px 代表 1 m/s）；飛行與擺動中收起
    let bX0 = 0;
    const grip = PL.ui.handle(cv, { slider: sv, label: "弾丸の初速度 v（矢印をドラッグ）", toValue: x => (x - bX0) / 0.12 });
    function draw() {
      const { ctx, W, H } = cv; cv.clear(); D.bg(cv);
      const Vpred = sm.get() * sv.get() / (sm.get() + sM.get()), goal = limit(Vpred);
      const px = W * .6, Lpx = Math.min(W * .4 - 68, (H - 224) / Math.max(1, goal.rise / Lp));
      const restY = H - 96, py = restY - Lpx;
      const AP = PL.apparatus;
      AP.benchTop(ctx, W, H, H - 22);
      const sX = px - Math.min(126, W * 0.16);           // 窄畫面時鐵架往內收，才不會擋在槍口前
      AP.standRod(ctx, sX, H - 20, py - 26);
      AP.crossArm(ctx, sX, py - 6, px);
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
      const thD = th;
      cv.state = { phase, thD, bx, px, rise: goal.rise / Lp, limit: goal.angle };
      // 自學時跟著木塊量高度；到達觀察終點後才拿到完整一筆。
      const angle = guided ? thD : goal.angle, height = guided ? Lp * (1 - Math.cos(thD)) : goal.rise;
      ctx.save(); ctx.strokeStyle = PL.col("text-dim"); ctx.lineWidth = 1.35;
      ctx.setLineDash([4, 5]); ctx.beginPath(); ctx.arc(px, py, Lpx, Math.PI / 2 - angle, Math.PI / 2); ctx.stroke(); ctx.restore();
      const bxp = px + Lpx * Math.sin(thD), byp = py + Lpx * Math.cos(thD);
      AP.cord(ctx, px, py, bxp, byp);
      const peakY=restY-height/Lp*Lpx;
      const ruler=W-22;
      D.line(ctx,px,peakY,ruler,peakY,PL.col("warn"),1.5,[6,5]);
      D.line(ctx,ruler,restY,ruler,peakY,PL.col("warn"),2.5);
      for (const y of [restY,peakY]) D.line(ctx,ruler-6,y,ruler+6,y,PL.col("warn"),2);
      D.disc(ctx,ruler,byp,4.5,{fill:PL.col("panel-solid"),stroke:MC(),width:2});
      AP.woodBlock(ctx, bxp, byp + bh / 2, bw, bh, 0);
      if (phase === "swing") AP.sportBall(ctx, bxp - bw * .38, byp, br, "steel");
      D.text(ctx, "M = " + PL.fmt(M, 1) + " kg", px, restY + 43,
        { color: PL.col("text-dim"), size: 10, align: "center" });

      // 自學保留實際量測值，示範模式則明示上方讀數為該次擺動的終點。
      const prefix = guided || thD>=goal.angle ? "" : "予測 ";
      D.text(ctx, guided ? "K₀ = " + PL.fmt(.5 * m * v0 * v0, 1) + " J" : "m v = (M + m)V", 18, 23, { color: MC(), size: 12, weight: "700" });
      D.text(ctx, guided ? "ΔU = " + PL.fmt((M + m) * g * height, 2) + " J" : (phase === "ready" ? "予測 " : "")+"V = "+PL.fmt(Vpred,2)+" m/s",18,46,{color:MC(),size:12});
      D.text(ctx,prefix+"h = "+PL.fmt(height,3)+" m",W-18,23,{color:PL.col("warn"),size:12,align:"right"});
      D.text(ctx,prefix+"θ = "+PL.fmt(angle*180/Math.PI,1)+"°",W-18,46,{color:PL.col("warn"),size:12,align:"right"});
      // 發射器固定架在左邊，槍口對準木塊靜止時的高度（不會跟著木塊一起動）
      const gunX = 118;
      AP.steel(ctx, gunX - 70, restY + 12, 12, H - 22 - restY - 12, 8);
      AP.steel(ctx, gunX - 88, H - 30, 48, 8, -6);
      AP.launcher(ctx, gunX, restY, 0.95, 1);
      if (phase === "ready") {
        // 待發射的子彈停在槍口，大小隨質量；箭頭長度隨初速
        AP.sportBall(ctx, gunX + br, restY, br, "steel");
        bX0=gunX-50;
        D.arrow(ctx,bX0,restY-43,bX0+v0*.12,restY-43,{color:"#ff6b6b",width:2.4,head:7});
        D.text(ctx,PL.fmt(m,3)+" kg · "+v0+" m/s",16,restY-68,{color:MC(),size:11,weight:"700"});
         grip.place(bX0+v0*.12,restY-43);
      } else grip.hide();
      if (phase === "fly") { const bulletX = gunX + bx; AP.sportBall(ctx, bulletX, restY, Math.max(4, br), "steel"); AP.smokePuff(ctx, gunX + 6, restY, bx / 420, { dir: 0, scale: 0.6, seed: 9 }); D.arrow(ctx,bulletX-32,restY,bulletX-8,restY,{color:"#ff6b6b",width:2}); }
      const caption = guided && thD < goal.angle ? "K₀ = ½mv²   ·   ΔU = (M + m)gh" : goal.kind === "slack" ? "糸の張力がゼロになる高さ"
        : goal.kind === "top" ? "頂点でも速度が残る" : "½(M + m)V² = (M + m)gh";
      D.text(ctx,caption,W/2,75,{color:PL.col(guided&&thD<goal.angle||goal.kind==="turn"?"text":"warn"),size:12,align:"center",weight:"700"});
      rV.set(guided && phase !== "swing" ? 0 : V, 2);
      rH.set(guided ? height : hmax, 3);
      rTh.set((guided ? angle : Math.acos(PL.clamp(1 - hmax / Lp, -1, 1))) * 180 / Math.PI, 1);
    }
    const anim = PL.loop(dt => {
      if (dt && phase === "fly") {
        // 碰撞前慢動作，碰後從同一幀餘下的時間開始解非線性單擺。
        const contact = Math.max(0, cv.W * .6 - 118 - 15 - 4 * sM.get() - (3 + sm.get() * 18));
        const arrive = (contact - bx) / 420;
        if (dt < arrive) { bx += 420 * dt; dt = 0; }
        else { bx = contact; phase = "swing"; dt -= Math.max(0, arrive); }
      }
      if (dt && phase === "swing") {
        const goal = limit(V);
        while (dt > 1e-9) {
          const h = Math.min(dt, 1 / 360);
          omega -= h / 2 * g / Lp * Math.sin(th);
          th += h * omega;
          omega -= h / 2 * g / Lp * Math.sin(th);
          dt -= h;
          if (omega <= 0 || th >= goal.angle) { th = goal.angle; anim.stop(); break; }
        }
      }
      draw();
    });
    cv.onResize(draw); draw();
    return { stop() { anim.stop(); cv.destroy(); }, rerender: draw };
  }});
})();
