/* 蓋革計數與測量統計 */
(function () {
  "use strict";
  const PL = window.PhysicsLab, D = PL.draw, TAU = PL.TAU;
  const accent = () => PL.col("m-color", "#35e0cf");

  /* ---------- 場景共用小工具 ---------- */
  const AP = PL.apparatus;
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  // 把數值寫回滑桿並走同一條 input 路徑（讀數、暫停重畫、探測引擎照舊）
  function pushSlider(sl, v) {
    const el = sl.el, min = +el.min, max = +el.max, step = +el.step || 0;
    let x = clamp(v, min, max);
    if (step > 0) x = clamp(Math.round((x - min) / step) * step + min, min, max);
    x = +x.toFixed(6);
    if (+el.value === x) return;
    el.value = String(x); el.dispatchEvent(new Event("input", { bubbles: true }));
  }
  /*
   * 相對拖曳把手：有些器材本身的可動幅度很小（橡皮球只能捏扁三成、放射源只有幾十 px 可挪），
   * 用絕對位置換算會一碰就到底。改成「從按下處拖了多少」換算：拖 span px 走完整個量程。
   * toF／fromF 是數值與 0–1 比例的互換；sign = −1 表示往左拖數值變大。
   */
  function relGrip(cv, sl, label, span, sign, toF, fromF, vert) {
    let x0 = null, f0 = 0;
    return PL.ui.handle(cv, { slider: sl, label,
      // vert：改看上下拖（往上為正）
      onDrag: (x, y) => { const p = vert ? -y : x; if (x0 == null) { x0 = p; f0 = toF(sl.get()); } pushSlider(sl, fromF(clamp(f0 + sign * (p - x0) / span, 0, 1))); },
      onRelease: () => { x0 = null; } });
  }

  /*
   * 蓋革統計：一秒一秒計數
   * σ≈√N 這種統計關係，滑桿算公式學生不會有感；
   * 按「計數 10 秒」累積多次，相對誤差自己會縮小。
   */
  PL.register("geiger-statistics", { build(root) {
    const L = PL.ui.layout(root, { controls: "bottom", chrome: "quiet" });
    const cv = PL.canvas.create(L.canvasWrap, 0.62, 820, { minH: 428 });
    let rate = 15;                 // 次/s
    let windowSec = 10;            // 每次量測的時間窗（s）
    let trials = [];               // 每次量測的總計數
    // 只保存同一計數率下、已累積足夠樣本的兩個讀數。學生剛按完連續計數
    // 就換時間窗，也不會因為還沒輪詢到畫面而遺失前一組。
    let comparison = {};
    let seed = 20260810;

    function rng() {
      seed = (seed + 0x9e3779b9) | 0;
      let t = seed ^ (seed >>> 16); t = Math.imul(t, 0x21f0aaad);
      t = t ^ (t >>> 15); t = Math.imul(t, 0x735a2d97);
      return ((t = t ^ (t >>> 15)) >>> 0) / 4294967296;
    }
    function poisson(lambda) {
      // Independent Poisson counts add. Keep each Knuth product far above
      // floating-point underflow even for the longest, fastest window.
      let total = 0;
      while (lambda > 0) {
        const block = Math.min(400, lambda), limit = Math.exp(-block);
        let p = 1;
        do { p *= rng(); if (p > limit) total++; } while (p > limit);
        lambda -= block;
      }
      return total;
    }

    /*
     * 即時計數（按播放）：一顆一顆衰變真的發生。
     * 衰變是泊松過程——相鄰兩次衰變的間隔服從指數分布 Δt = −ln(1−u)/R，
     * 所以喀嚓聲時密時疏，不是等間隔。每次衰變有一顆粒子從放射源飛進探管，
     * 管內氣體被游離、整根管閃一下，計數器 +1；時間窗走完就記成一次量測。
     * 用另一個亂數源，「計數一次」按鈕的結果序列不受影響。
     */
    let seed2 = 7310917;
    function rng2() {
      seed2 = (seed2 + 0x6d2b79f5) | 0;
      let t = Math.imul(seed2 ^ (seed2 >>> 15), 1 | seed2);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    }
    const FLIGHT = 0.16;           // 粒子從放射源飛到探管窗口的時間（示意）
    const live = { t: 0, n: 0, next: 0, flying: [], ticks: [], flash: 0 };
    const expGap = () => -Math.log(1 - rng2()) / Math.max(sRate.get(), 1e-6);
    function resetLive() {
      live.t = 0; live.n = 0; live.ticks = []; live.flying = []; live.flash = 0;
      // Schedule detections from t = 0. Flight is only a visual lead-in.
      live.next = expGap() - FLIGHT;
    }
    function stepLive(dt) {
      if (!(dt > 0)) return;
      live.t += dt; live.flash = Math.max(0, live.flash - dt * 9);
      live.flying.forEach(p => { p.age += dt; });
      live.next -= dt;
      while (live.next <= 0) { live.flying.push({ age: -live.next, dy: rng2() - 0.5 }); live.next += expGap(); }
      // Close each window exactly at its boundary, even within a frame.
      const win = sWin.get();
      function closeWindow() { trials.push(live.n); live.t -= win; live.n = 0; live.ticks = []; }
      live.flying = live.flying.filter(p => {
        if (p.age < FLIGHT) return true;
        while (live.t - (p.age - FLIGHT) >= win) closeWindow();
        live.n += 1; live.ticks.push(Math.max(0, live.t - (p.age - FLIGHT))); live.flash = 1;
        return false;
      });
      while (live.t >= win) closeWindow();
    }
    let clock = null;

    PL.ui.section(L.controls, "測定の条件");
    const sRate = PL.ui.slider(L.controls, { label: "平均のカウント率 R", min: 0.5, max: 50, step: 0.5, value: 15, unit: "回/s", digits: 1, onInput: () => clearTrials() });
    const sWin = PL.ui.slider(L.controls, { label: "1 回の測定時間", min: 1, max: 60, step: 1, value: 10, unit: "s", digits: 0, onInput: () => clearTrials() });
    // 把手抓放射源：拖近探管、計數率變大（與畫面上 srcX 的換算互為反函數）
    const srcGrip = relGrip(cv, sRate, "線源（検出管に近づける→カウント率が大きくなる）", 150, -1,
      v => (Math.sqrt(v) - Math.sqrt(0.5)) / (Math.sqrt(50) - Math.sqrt(0.5)),
      f => (Math.sqrt(0.5) + f * (Math.sqrt(50) - Math.sqrt(0.5))) ** 2);
    const row = PL.ui.buttonRow(L.controls);
    const bCount = PL.ui.button(row, "1 回数える", () => countOnce(), { primary: true });
    const bFill = PL.ui.button(row, "続けて 8 回数える", () => {
      for (let i = 0; i < 8; i++) countOnce(true);
      draw();
    });
    PL.ui.button(row, "記録を消す", () => { delete comparison[sWin.get()]; clearTrials(); });
    PL._hooks.current()?.controls.push(() => { comparison = {}; });
    PL.ui.note(L.controls,
      "「1回測定」で1区間分をシミュレートします。" +
      "測定時間を変え、区間ごとの平均計数と相対標準偏差の関係を調べよう。");

    const rN = PL.ui.readout(L.readouts, { label: "今回のカウント数 N", unit: "回" });
    const rMean = PL.ui.readout(L.readouts, { label: "何回かの平均 N̄", unit: "回" });
    const rS = PL.ui.readout(L.readouts, { label: "測った標準偏差 s", unit: "回" });
    const rTheory = PL.ui.readout(L.readouts, { label: "理論値 √N̄", unit: "回" });
    const rRel = PL.ui.readout(L.readouts, { label: "相対標準偏差 s/N̄", unit: "%" });
    const rTask = PL.ui.readout(L.readouts, { label: "課題の進み具合" });

    const chart = PL.ui.chart(PL.ui.charts(root), {
      title: "各回の計数と標本標準偏差",
      cap: "測るたびにカウント数は上下にばらつき、その幅はおよそ √N です。測定時間が長いほど N が大きく、相対誤差は小さくなります。"
    });

    function clearTrials() {
      if (!PL.probing && rate !== sRate.get()) comparison = {};
      rate = sRate.get();
      windowSec = sWin.get();
      trials = [];
      resetLive();
      draw();
    }
    function countOnce(silent) {
      rate = sRate.get();
      windowSec = sWin.get();
      trials.push(poisson(rate * windowSec));
      if (!silent) draw();
    }
    function stats() {
      if (!trials.length) return null;
      const mean = trials.reduce((s, v) => s + v, 0) / trials.length;
      const s2 = trials.length > 1
        ? trials.reduce((s, v) => s + (v - mean) ** 2, 0) / (trials.length - 1) : 0;
      const s = Math.sqrt(s2);
      return { mean, s, theory: Math.sqrt(Math.max(mean, 0)), last: trials[trials.length - 1] };
    }

    function draw() {
      const { ctx, W, H } = cv; cv.clear(); D.bg(cv);
      const st=stats(), stacked=W<590;
      rate = sRate.get(); windowSec = sWin.get();

      // 蓋革計數器（實物外觀）：黃色機身 + 數字窗 + 喇叭孔；下方的探管對著放射源
      ctx.save();
      ctx.fillStyle = "rgba(0,0,0,0.16)"; AP.rrPath(ctx, 23, 40, 176, 72, 10); ctx.fill();
      const body=ctx.createLinearGradient(0,36,0,108);
      body.addColorStop(0,"#ffdc78");body.addColorStop(.14,"#f4bc31");body.addColorStop(.9,"#e7a728");body.addColorStop(1,"#9f6922");
      ctx.fillStyle=body; AP.rrPath(ctx, 20, 36, 176, 72, 10); ctx.fill();
      ctx.fillStyle = "rgb(44,48,56)"; AP.rrPath(ctx, 27, 43, 162, 58, 7); ctx.fill();
      ctx.fillStyle = "rgba(200,206,214,0.55)";
      for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { ctx.beginPath(); ctx.arc(154 + i * 8, 54 + j * 9, 2, 0, TAU); ctx.fill(); }
      ctx.restore();
      // 播放過就顯示本窗的即時計數（一顆一顆往上跳），否則顯示上一次量測
      const liveOn = !!(clock && clock.t > 0);
      AP.lcd(ctx, 34, 50, 108, 28, liveOn ? "N=" + live.n : st ? "N=" + st.last : "N=—", { color: "rgb(130,240,170)" });
      if (live.flash > 0) {
        // 喇叭孔跟著「喀」一聲亮一下
        ctx.save(); ctx.fillStyle = `rgba(255,236,150,${(0.8 * live.flash).toFixed(3)})`;
        for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { ctx.beginPath(); ctx.arc(154 + i * 8, 54 + j * 9, 2.4, 0, TAU); ctx.fill(); }
        ctx.restore();
      }
      PL.theme.note(ctx, "rgb(44,48,56)", 27, 82, 120, 18);
      D.text(ctx, "ガイガーカウンター", 88, 96, { color: "rgba(230,236,244,0.9)", size: 10, align: "center", weight: "700" });
      AP.cable(ctx, [{ x: 24, y: 96 }, { x: 14, y: 118 }, { x: 34, y: 128 }], "rgb(40,44,52)", 3, 4);
      AP.steel(ctx, 34, 120, 92, 16, 8);
      if (live.flash > 0) {
        // 游離放電：整根探管閃一下（每一顆粒子都觸發一次完整的放電脈衝，所以只能「數顆數」）
        ctx.save(); ctx.shadowColor = "rgba(140,220,255,0.95)"; ctx.shadowBlur = 12 * live.flash;
        ctx.fillStyle = `rgba(150,225,255,${(0.75 * live.flash).toFixed(3)})`; AP.rrPath(ctx, 36, 122, 88, 12, 5); ctx.fill(); ctx.restore();
      }
      ctx.fillStyle = "rgb(30,32,38)"; ctx.beginPath(); ctx.ellipse(127, 128, 3, 8, 0, 0, TAU); ctx.fill();
      // 放射源的位置跟著計數率走：越近，進入探管窗口的立體角越大，計數率越高（約 ∝ 1/距離²）
      const fq = (Math.sqrt(rate) - Math.sqrt(0.5)) / (Math.sqrt(50) - Math.sqrt(0.5)), srcX = 154 + 38 * (1 - PL.clamp(fq, 0, 1));
      const relative = trials.length > 1 && st.mean > 0 ? st.s / st.mean * 100 : null;
      if (!PL.probing && trials.length >= 8 && (windowSec === 10 || windowSec === 60) && relative != null) {
        comparison[windowSec] = relative;
      }
      cv.state = { liveOn, elapsed: live.t, n: live.n, flying: live.flying, ticks: live.ticks, flash: live.flash, trials, fq, FLIGHT, comparison };
      AP.brassDisc(ctx, srcX, 128, 13);
      ctx.fillStyle = "rgb(30,30,30)";
      for (let i = 0; i < 3; i++) { const a = -Math.PI / 2 + i * TAU / 3; ctx.beginPath(); ctx.moveTo(srcX, 128); ctx.arc(srcX, 128, 10, a - 0.5, a + 0.5); ctx.closePath(); ctx.fill(); }
      ctx.fillStyle = "rgb(236,186,40)"; ctx.beginPath(); ctx.arc(srcX, 128, 3, 0, TAU); ctx.fill();
      ctx.save(); ctx.strokeStyle = "rgba(255,120,80,0.85)"; ctx.fillStyle = "rgb(255,110,70)"; ctx.lineWidth = 1.4;
      if (!liveOn) {
        // 還沒播放：畫幾道示意軌跡（條數隨 R）
        const nTr = Math.max(1, Math.min(10, Math.round(sRate.get() / 5))), rs = trials.length * 7 + 3;
        for (let i = 0; i < nTr; i++) { const q = Math.sin(rs + i * 12.9898) * 43758.5453, u = q - Math.floor(q), y0 = 122 + u * 12; ctx.beginPath(); ctx.moveTo(srcX - 14, 128 + (u - 0.5) * 8); ctx.lineTo(131 + u * 4, y0); ctx.stroke(); }
      } else {
        // 播放中：飛行中的粒子，帶一小段軌跡尾巴
        live.flying.forEach(p => {
          const f = PL.clamp(p.age / FLIGHT, 0, 1), x0 = srcX - 12, x = x0 + (130 - x0) * f, y = 128 + p.dy * 9 * (1 - f);
          const fb = Math.max(0, f - 0.25), xb = x0 + (130 - x0) * fb, yb = 128 + p.dy * 9 * (1 - fb);
          ctx.globalAlpha = 0.6; ctx.beginPath(); ctx.moveTo(xb, yb); ctx.lineTo(x, y); ctx.stroke();
          ctx.globalAlpha = 1; ctx.beginPath(); ctx.arc(x, y, 2.2, 0, TAU); ctx.fill();
        });
      }
      ctx.restore();
      srcGrip.place(srcX, 128);
      const tubeX=24;
      D.text(ctx, "R = " + PL.fmt(rate, 1) + " 回/s · 時間 " + windowSec + " s",tubeX,167,
        {color:PL.col("text"),size:11.5,weight:"700",maxWidth:184});
      // 左邊是探測器，量尺顯示一個時間窗的預測標準差，下方即時刻痕才是隨機到達記錄。
      const nExp = Math.max(0, rate * windowSec);
      const sigmaExp = Math.sqrt(nExp);
      const scaleMax = Math.sqrt(50 * 60); // 滑桿上界 R×窗 的量級
      const compact=!stacked&&H<326;
      const railX=stacked?215:tubeX, railY=stacked?51:(compact?176:202);
      const railW=stacked?W-railX-18:172, railH=13;
      const fillRatio=sigmaExp/scaleMax;
      const railStyle={size:11,color:PL.col("text-dim"),weight:"700",maxWidth:railW};
      if(!compact) D.text(ctx,"μ = R × Δt = "+PL.fmt(nExp,1),railX,railY-9,railStyle);
      D.rect(ctx,railX,railY,railW,railH,{fill:PL.theme.shade(.45),stroke:PL.theme.pale(.22),width:1,r:3});
      D.rect(ctx,railX+1,railY+1,(railW-2)*fillRatio,railH-2,{fill:PL.col("accent-2"),r:2});
      for(let i=1;i<=5;i++) {
        const x=railX+1+(railW-2)*10*i/scaleMax;
        D.line(ctx,x,railY+railH-4,x,railY+railH+1,PL.col("text-dim"),1.2);
      }
      const tickTop=railY+railH;
      // 已知計數率給出母體 σ，實驗時也可由樣本估計。兩行清楚標出根號內取的是哪一個平均。
      const theoryText = "理論 σ = √μ ≈ " + PL.fmt(sigmaExp, 2);
      const estimateText = st && "標本から推定 √N̄ ≈ " + PL.fmt(st.theory, 2);
      if(!compact) D.text(ctx,theoryText,railX,tickTop+19,{...railStyle,color:PL.col("accent-2")});
      if(st&&!compact) D.text(ctx,estimateText,railX,tickTop+39,{...railStyle,color:accent()});
      if(trials.length>1 && !compact) D.text(ctx,"s = "+PL.fmt(st.s,2),railX,tickTop+58,{...railStyle,color:PL.col("text")});

      // 本窗時間軸：每一道刻痕是一次「喀」——間隔時密時疏，這就是隨機（泊松）到達
      const stripY=compact?H-29:tickTop+92;
      D.text(ctx, liveOn ? "今回の時間 " + PL.fmt(Math.min(live.t, windowSec), 1) + " / " + windowSec + " s：これまで " + live.n + " 回" : "再生して計数を追う",
        railX,stripY-6,{...railStyle,size:10.5});
      D.rect(ctx, railX, stripY, railW, 14, { fill: PL.theme.shade(0.45), stroke: PL.theme.pale(0.22), width: 1, r: 3 });
      live.ticks.forEach(tk => { const tx = railX + railW * PL.clamp(tk / windowSec, 0, 1); D.line(ctx, tx, stripY + 2, tx, stripY + 12, PL.col("accent-2"), 1.2); });
      if (liveOn) { const cx0 = railX + railW * PL.clamp(live.t / windowSec, 0, 1); D.line(ctx, cx0, stripY - 2, cx0, stripY + 16, PL.col("warn"), 2); }

      const box=stacked?{x:57,y:217,w:W-84,h:H-275}:{x:251,y:52,w:W-278,h:H-110}, x1 = Math.max(8, Math.ceil((trials.length + 1) / 4) * 4);      // 橫軸是「第幾次」，刻度要落在整數
      const maxN = Math.max(2, nExp + 3 * sigmaExp, (liveOn ? live.n : 0) * 1.12,
        trials.reduce((m, v) => Math.max(m, v * 1.18), 0), st ? (st.mean + st.s) * 1.12 : 0);
      // 多次量測後，在主圖放大統計波動。下方的紀錄圖仍從零起算。即時累計中的未滿窗計數始終可見。
      const zoom=!liveOn&&trials.length>1&&nExp>36;
      const loN=zoom?Math.max(0,Math.floor(trials.reduce((m,n)=>Math.min(m,n-.4*sigmaExp),Math.min(nExp-4*sigmaExp,st.mean-st.s*1.2)))):0;
      const hiN=zoom?Math.ceil(trials.reduce((m,n)=>Math.max(m,n+.4*sigmaExp),Math.max(nExp+4*sigmaExp,st.mean+st.s*1.2))):maxN;
      function prediction(frame,bounds,g,loY=0,hiY=maxN) {
        const lo = Math.max(0, nExp - sigmaExp), hi = nExp + sigmaExp;
        const y=v=>bounds.y+bounds.h*(1-(v-loY)/(hiY-loY));
        D.rect(frame.ctx, bounds.x, y(hi), bounds.w, y(lo) - y(hi), { fill: "rgba(53,167,206,.19)" });
        g.hline(nExp, { color: "#3298bc", width: 1.6, dash: [6, 5] });
      }
      const g=PL.graph(cv,box,{x0:0,x1,y0:loN,y1:hiN});
      const ticks = divisions => {
        const step = [1,2,5,10,20,50,100].find(n => x1 / n <= divisions) || 200;
        return Array.from({ length: Math.floor(x1 / step) + 1 }, (_, i) => i * step);
      };
      g.frame({xlabel:"何回目の測定か",ylabel:loN>0?"計数 N（拡大）":"カウント数 N",xticks:ticks(box.w<220?4:6)}); g.grid(8,4);
      prediction(cv,box,g,loN,hiN);
      D.text(ctx, "μ=" + PL.fmt(nExp, 1) + "  σ≈" + PL.fmt(sigmaExp, 2), box.x, box.y - 15,
        { color: PL.col("text"), size: box.w < 140 ? 10 : 11.5, weight: "700" });
      if (compact) {
        // 橫向投影的高度較少，把兩種估計的來源移到曲線上方。
        D.text(ctx, theoryText, box.x + box.w * .5, box.y - 11,
          { color: PL.col("accent-2"), size: 10, weight: "700", align: "center" });
        if (st) D.text(ctx, estimateText, box.x + box.w, box.y - 11,
          { color: accent(), size: 10, weight: "700", align: "right" });
      }
      if (!trials.length) {
        const hintY = box.y + box.h * (nExp > maxN * .5 ? .74 : .25);
        D.text(ctx, "青帯は理論値 μ ± σ", box.x + box.w / 2, hintY,
          { color: PL.col("text"), size: 11, weight: "700", align: "center" });
        if (liveOn && live.n) g.dot(1, live.n, { color: PL.col("text-dim"), r: 3 });
        else D.text(ctx, "まだ測定点がありません", box.x + box.w / 2, hintY + 20,
          { color: PL.col("text-dim"), size: 11, align: "center" });
        rN.set("—"); rMean.set("—"); rS.set("—"); rTheory.set("—"); rRel.set("—");
        rTask.set("まだ数えていない：「1 回数える」を押して始める");
        chart.clear();
        const b = { x: 46, y: 16, w: chart.W - 62, h: chart.H - 40 };
        const cg = PL.graph(chart, b, { x0: 0, x1: 8, y0: 0, y1: maxN });
        cg.frame({ xlabel: "回", ylabel: "N" }); cg.grid(8, 4); prediction(chart, b, cg);
        D.text(chart.ctx, "青帯は理論値 μ ± σ", b.x + b.w / 2, b.y + b.h * (nExp > maxN * .5 ? .75 : .27),
          { color: PL.col("text-dim"), size: 12, align: "center" });
        return;
      }
      g.hline(st.mean, { color: accent(), width: 2 });
      if (trials.length > 1) {
        g.hline(st.mean + st.s, { color: PL.col("warn"), width: 1.4, dash: [5, 4] });
        g.hline(Math.max(0, st.mean - st.s), { color: PL.col("warn"), width: 1.4, dash: [5, 4] });
      }
      D.text(ctx, trials.length > 1 ? "青帯は理論値 μ ± σ、破線は N̄ ± s" : "青帯は理論値 μ ± σ", stacked?W/2:box.x+box.w/2,H-12,{align:"center",size:11.5,color:PL.col("text"),maxWidth:stacked?W-30:box.w-8});
      trials.forEach((v, i) => g.dot(i + 1, v, { color: PL.col("accent-2"), r: 4 }));
      // 正在累積的這一窗：淡色點隨每次喀嚓往上爬，窗結束就變成正式的一筆
      if (liveOn && live.n > 0) g.dot(trials.length + 1, live.n, { color: PL.col("text-dim"), r: 3 });

      chart.clear();
      const cg = PL.graph(chart, { x: 46, y: 16, w: chart.W - 62, h: chart.H - 40 },
        { x0: 0, x1, y0: 0, y1: maxN });
      cg.frame({ xlabel: "回", ylabel: "N", xticks: ticks(4) });
      cg.grid(8, 4);
      trials.forEach((v, i) => cg.dot(i + 1, v, { color: PL.col("accent-2"), r: 4 }));
      cg.hline(st.mean, { color: accent(), width: 2 });
      if (trials.length > 1) {
        cg.curve([[0.5, st.mean + st.s], [trials.length + 0.5, st.mean + st.s]],
          { color: PL.col("warn"), width: 1.3, dash: [5, 4] });
        cg.curve([[0.5, Math.max(0, st.mean - st.s)], [trials.length + 0.5, Math.max(0, st.mean - st.s)]],
          { color: PL.col("warn"), width: 1.3, dash: [5, 4] });
      }

      rN.set(st.last, 0);
      rMean.set(st.mean, 1);
      rS.set(trials.length > 1 ? st.s : "—", 2);
      rTheory.set(st.theory, 2);
      rRel.set(relative ?? "—", 1);
      rTask.set(trials.length < 4
        ? "これまで " + trials.length + " 回数えた。もう何回か数えて、s と √N を比べる"
        : "s ≈ " + PL.fmt(st.s, 1) + "，√N̄ ≈ " + PL.fmt(st.theory, 1) + "。これが統計的なゆらぎの大きさ");
    }

    resetLive();
    cv.onResize(() => draw()); chart.onResize(() => draw()); draw();
    clock = PL.motion.clock(dt => { stepLive(dt); draw(); });
    // 探索筆記重播原始樣本，回頭看時不重新取亂數。
    function sampleBatch(saved, example) {
      clearTrials();
      if (saved?.length) { trials = saved.slice(); draw(); }
      else if (example) {
        // The teacher's preview, slide and live node use the same eight
        // windows. Leave the learner's counting sequence untouched.
        const original = seed;
        seed = 48717;
        try { bFill.click(); } finally { seed = original; }
      }
      else bFill.click();
      return trials.slice();
    }
    return { sampleBatch, stop() { clock.stop(); cv.destroy(); chart.destroy(); }, rerender: () => draw() };
  }});
})();
