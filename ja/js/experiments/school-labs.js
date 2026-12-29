/*
 * school-labs.js — 台灣國高中「必做實驗」補充包
 *
 * 這一批刻意都採同一種學習動線，也就是實驗課真正在做的事：
 *
 *     調整一個變因 → 讀出儀器數值 → 按「記錄一筆」→ 累積資料點
 *     → 自動作出線性圖 → 從斜率算出要求的物理量 → 和公認值比誤差
 *
 * 重點不是看到漂亮的動畫，而是讓學生看見「為什麼要作圖」：
 * 單一次量測會有誤差，多點連成直線後，斜率才是可信的結果。
 * 因此每個實驗都提供「加入量測誤差」開關，讓資料點自然散開，
 * 學生能親眼看到最小平方法把散點收斂成一條線。
 */
(function () {
  "use strict";
  const PL = window.PhysicsLab, D = PL.draw, TAU = PL.TAU;
  const MC = () => PL.col("m-color", PL.col("accent"));
  // AP.thermometer 液柱頂端的位置與反算（球泡半徑 0.85w，液柱底在球心上方 0.4 個半徑）：把手抓液柱頂上下拖
  const thY = (yT, yB, w, f) => { const b = yB - 1.19 * w; return yT + (b - yT) * (1 - PL.clamp(f, 0, 1)); };
  const thF = (yT, yB, w, y) => { const b = yB - 1.19 * w; return (b - y) / (b - yT); };

  /* ------------------------------------------------------------------
     共用：量測 → 作圖 → 求斜率
     ------------------------------------------------------------------ */

  // 最小平方法直線擬合，同時回傳判定係數 r²，讓學生看得出資料好不好。
  function leastSquares(points) {
    const n = points.length;
    if (n < 2) return null;
    let sx = 0, sy = 0, sxy = 0, sxx = 0, syy = 0;
    points.forEach(([x, y]) => { sx += x; sy += y; sxy += x * y; sxx += x * x; syy += y * y; });
    const denom = n * sxx - sx * sx;
    if (Math.abs(denom) < 1e-12) return null;
    const slope = (n * sxy - sx * sy) / denom;
    const intercept = (sy - slope * sx) / n;
    const varY = n * syy - sy * sy;
    const r2 = varY <= 0 ? 1 : Math.pow(n * sxy - sx * sy, 2) / (denom * varY);
    return { slope, intercept, r2, n };
  }

  // 固定的偽隨機誤差：同一組設定重跑會得到同樣的資料，方便老師在課堂上重現。
  function jitter(seed, spread) {
    const s = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
    return (s - Math.floor(s) - 0.5) * 2 * spread;
  }

  /*
   * 建立「資料表＋擬合圖」的量測面板。
   * cfg: { title, cap, xLabel, yLabel, unitX, unitY, xMax, yMax }
   */
  // Keep units and the record/preview distinction off the plotted
  // samples. In particular a low NTC value at 100 °C sits in the old
  // x-label area and a mid-range lens setting sits under the empty prompt.
  function labAxes(chart, vertical, horizontal, legend) {
    const dim = PL.col("text-dim");
    const text = (s,x,y,align) => D.text(chart.ctx,s,x,y,{ color:dim, size:11.5, align, weight:"650" });
    text(vertical,10,13,"left");
    text(horizontal,chart.W-12,chart.H-4,"right");
    if (legend) text(legend,chart.W-12,13,"right");
  }

  function fitPanel(root, cfg) {
    const chart = PL.ui.chart(PL.ui.charts(root), { title: cfg.title, cap: cfg.cap, aspect: 0.62 });
    const records = [];
    const panel = {
      chart, records,
      add(x, y) {
        // 同一個 x 只留最新一次量測，避免重複按鈕堆出假的資料密度。
        const hit = records.findIndex(p => Math.abs(p[0] - x) < (cfg.xTolerance || 1e-6));
        if (hit >= 0) records[hit] = [x, y]; else records.push([x, y]);
        records.sort((a, b) => a[0] - b[0]);
        return panel.fit();
      },
      clear() { records.length = 0; },
      fit() { return leastSquares(records); },
      draw(highlight) {
        chart.clear();
        const ctx = chart.ctx;
        const xs = records.map(p => p[0]).concat(highlight ? [highlight[0]] : []);
        const ys = records.map(p => p[1]).concat(highlight ? [highlight[1]] : []);
        const xMax = Math.max(cfg.xMax || 0, ...xs) * 1.12 || 1;
        const yMax = Math.max(cfg.yMax || 0, ...ys) * 1.12 || 1;
        // 小圖若在右下角標橫軸，長擺端的斜率三角形會穿過單位。
        const box = cfg.outsideLabels ? { x: 22, y: 19, w: chart.W - 62, h: chart.H - 43 } :
          { x: 46, y: 21, w: chart.W - 60, h: chart.H - 59 };
        const g = PL.graph(chart, box,
          { x0: 0, x1: xMax, y0: cfg.yMin != null ? cfg.yMin : 0, y1: yMax });
        if (cfg.outsideLabels) {
          g.frame({ xticks: cfg.xTicks });
          const style = { size: 11, color: PL.col("text-dim"), weight: "650" };
          D.text(ctx, cfg.yLabel, box.x, 13, style);
          D.text(ctx, cfg.xLabel, box.x + box.w + 4, box.y + box.h, style);
        } else {
          g.frame({ xunit: cfg.xUnit, xticks: cfg.xTicks });
          labAxes(chart, cfg.yLabel, cfg.xLabel, records.length ? "" : "未記録");
        }
        g.grid(5, 4);
        const fit = panel.fit();
        if (fit) {
          // 先畫擬合線再畫點，資料點才不會被線蓋住。
          g.fn(x => fit.slope * x + fit.intercept, { color: MC(), width: 2.2 });
        }
        if (cfg.drawSamples) {
          cfg.drawSamples(ctx, g, records, fit, highlight);
          return fit;
        }
        records.forEach(p => g.dot(p[0], p[1], { r: 4, color: PL.col("accent-2") }));
        if (highlight) g.dot(highlight[0], highlight[1], { r: 5, color: PL.col("warn"), glow: PL.col("warn") });
        return fit;
      }
    };
    return panel;
  }

  // 誤差百分比的統一呈現
  function errorPct(measured, accepted) {
    if (!isFinite(measured) || !accepted) return null;
    return Math.abs(measured - accepted) / Math.abs(accepted) * 100;
  }

  /* 畫一支刻度尺，讓「長度」這個變因是看得見的，而不只是滑桿上的數字。 */
  function ruler(ctx, x, y, w, label) {
    D.rect(ctx, x, y, w, 13, { fill: PL.theme.pale(0.10), stroke: PL.theme.pale(0.22), r: 2 });
    for (let i = 0; i <= 20; i++) {
      const gx = x + w * i / 20;
      D.line(ctx, gx, y, gx, y + (i % 5 === 0 ? 11 : 6), PL.theme.pale(0.4), 1);
    }
    if (label) D.text(ctx, label, x + w / 2, y + 26, { color: PL.col("text-dim"), size: 11, align: "center" });
  }

  /* ==================================================================
     模組六 · 單擺測重力加速度 g
     ================================================================== */
  // 斜率三角形的兩端在擬合線上。用三筆以上資料時，不能直接連頭尾兩顆實測點。
  function pendulumSamples(ctx, axes, points, fit, preview) {
    const { X, Y } = axes;
    if (fit && fit.slope > 0) {
      const l = points[0][0], r = points[points.length - 1][0];
      const y = Y(fit.slope * l + fit.intercept), z = Y(fit.slope * r + fit.intercept);
      const ink = PL.col("text-dim");
      if (X(r) - X(l) > 26 && y - z > 20) {
        D.line(ctx, X(l), y, X(r), y, ink, 1.4, [4, 4]);
        D.line(ctx, X(r), y, X(r), z, ink, 1.4, [4, 4]);
        if (X(r) - X(l) > 98 && y - z > 58) {
          D.text(ctx, "ΔL", (X(l) + X(r)) / 2, y - 5, { size: 12, weight: "700", align: "center", color: ink });
          D.text(ctx, "ΔT²", X(r) - 5, (y + z) / 2 + 3, { size: 12, weight: "700", align: "right", color: ink });
        }
      }
    }
    for (const [x, y] of points) axes.dot(x, y, { r: 4.3, color: PL.col("accent-2") });
    // 預覽與記錄重合時仍要辨認得出內部實心點，空心圈不計入迴歸。
    if (preview) D.disc(ctx, X(preview[0]), Y(preview[1]), 7.6, { stroke: PL.col("warn"), width: 2.2 });
  }

  PL.register("pendulum-measure-g", { build(root) {
    const L = PL.ui.layout(root, { controls: "bottom", chrome: "quiet" });
    const cv = PL.canvas.create(L.canvasWrap, 0.66, 800, {minH:355});
    const G_TRUE = 9.80;
    // 學生主實驗台才接記錄表。教師演示、分鏡和嵌入的挑戰各用獨立的暫時量測。
    const context = PL._hooks?.current?.();
    const linked = context && PL.canRecord && root.id === "sim-root" && window.self === window.top &&
      document.getElementById("exp-view")?.contains(root) && !document.body.matches(".stage-only, .demo-mode");
    let book = null;
    let t=0;

    PL.ui.section(L.controls, "実験の設定");
    const sL = PL.ui.slider(L.controls, { label: "振り子の長さ L（つるした点から球の中心まで）", min: 0.20, max: 1.60, step: 0.05, value: 0.40, unit: "m", digits: 2 });
    const sN = PL.ui.stepper(L.controls, { label: "1 回に測る往復の数 n", min: 5, max: 50, step: 5, value: 20 });
    const cErr = PL.ui.checkbox(L.controls, { label: "時間を測るときの反応の誤差を入れる（±0.2 s）", checked: true, mode: true });
    // 跟擺長放在一起，讓「動手」的學生不用先展開其他設定。
    const compact = linked && document.getElementById("exp-view").classList.contains("is-path");
    const row = PL.ui.buttonRow(compact ? sL.el.parentElement : L.controls);
    const bRec = PL.ui.button(row, "1 回記録", () => book ? book.add() : record(), { primary: true });
    const bTable = PL.ui.button(row, "データを消す", () => {
      if (book) return book.table();
      panel.clear(); refresh(); draw();
    });
    PL.ui.note(L.controls,
      "ストップウォッチのスタートとストップは各 1 回。合計時間の誤差が最大 0.2 s なら、5 往復を測ると周期の誤差は最大 0.04 s です。50 往復ならどうでしょう？" +
      "結果を再現できるよう、同じ設定では計時の誤差も同じにしています。");

    // 把手抓擺錘：離懸點多遠就是擺長（改擺長會從頭計時）
    let pg = { x: 0, y: 0, k: 1 };
    const grip = PL.ui.handle(cv, { slider: sL, label: "おもり（上下に引いて振り子の長さを変える）", toValue: (x, y) => Math.hypot(x - pg.x, y - pg.y) / pg.k });
    const rT = PL.ui.readout(L.readouts, { label: "今回の周期 T", unit: "s" });
    const rSlope = PL.ui.readout(L.readouts, { label: "T²–L の傾き", unit: "s²/m" });
    const rG = PL.ui.readout(L.readouts, { label: "求めた g = 4π²/傾き", unit: "m/s²" });
    const rErr = PL.ui.readout(L.readouts, { label: "9.80 との差", unit: "%" });

    const panel = fitPanel(root, {
      title: "T² – L グラフ", xLabel: "L (m)", yLabel: "T² (s²)", xMax: 1.6, yMax: 6.5, xTolerance: 0.01,
      cap: "理論上 T² = (4π²/g)·L は原点を通ります。傾きが正確なほど、求めた g は 9.80 m/s² に近くなります。",
      xTicks: [0, 0.5, 1, 1.5], outsideLabels: linked, drawSamples: linked ? pendulumSamples : null
    });

    // 真實週期加上一次計時的反應誤差，再除以 n。
    function measure(Lm) {
      const T = TAU * Math.sqrt(Lm / G_TRUE);
      if (!cErr.get()) return T;
      const n = sN.get();
      const timingError = jitter(Lm * 1000 + n, 0.20);   // 一次啟停碼錶的誤差，不隨 n 變大
      return T + timingError / n;                        // 攤到每一次全振動上
    }

    function record() {
      const Lm = sL.get();
      const T = measure(Lm);
      panel.add(Lm, T * T);
      refresh(); draw();
    }

    function refresh() {
      const Lm = sL.get(), T = measure(Lm);
      rT.set(T, 3);
      const fit = panel.draw([Lm, T * T]);
      if (fit && fit.slope > 0) {
        const g = 4 * Math.PI * Math.PI / fit.slope;
        rSlope.set(fit.slope, 3);
        rG.set(g, 2);
        const e = errorPct(g, G_TRUE);
        rErr.set(e < 1e-10 ? 0 : e, 1);
      } else {
        rSlope.set(fit ? fit.slope : "—", 3);
        rG.set(fit ? "傾きが正になりません" : "2 回以上");
        rErr.set("—");
      }
      if (book && !PL.probing) book.update(Lm, T, fit);
    }

    function draw() {
      const { ctx, W, H } = cv;
      cv.clear(); D.bg(cv);
      const Lm = sL.get();
      const th0 = 8 * Math.PI / 180;                       // 小角度近似成立的範圍
      const w = Math.sqrt(G_TRUE / Lm);
      const th = th0 * Math.cos(w * t);

      // 計數目前累積的全振動次數，讓「數 20 次」這件事真的看得到。
      const nTarget=sN.get(), period=TAU/w;
      const elapsed=Math.min(t,period*nTarget);
      const swings=Math.min(nTarget,Math.floor(elapsed/period+1e-9));
      const pivotX=W*.435, pivotY = 44;
      const scale = (H - 130) / 1.6;                       // 擺長 1.6 m 對應可用高度
      cv.calibrate(scale, "m");   // 學生可以自己拿尺量擺長，而不只是讀滑桿
      const len = Lm * scale;
      const bobX = pivotX + Math.sin(th) * len, bobY = pivotY + Math.cos(th) * len;

      // 支架：鐵架直柱 + 橫桿夾頭。擺長是從夾頭量到球心，架子畫出來這件事就自己解釋了
      const AP = PL.apparatus;
      AP.benchTop(ctx, W, H, H - 22);
      const pole=Math.max(47,pivotX-139);
      AP.standRod(ctx,pole,H-20,pivotY-26);
      AP.crossArm(ctx,pole,pivotY-9,pivotX);
      const rule=pole+(pivotX-pole)*.283;
      // Keep three-digit centimetre marks clear of both the ticks and
      // pointer, including when the projected instrument is short.
      const every=scale<80?40:20;
      ctx.save();
      ctx.fillStyle="#f3e9be";ctx.strokeStyle="#aa955a";ctx.lineWidth=1;
      ctx.fillRect(rule,pivotY,43,scale*1.6+9);
      ctx.strokeRect(rule,pivotY,43,scale*1.6+9);
      ctx.restore();
      PL.theme.note(ctx,"#f3e9be",rule,pivotY,43,scale*1.6+9);
      for(let cm=0;cm<=160;cm+=scale<90?5:2){
        const y=pivotY+scale*cm/100,major=cm%every===0;
        D.line(ctx,rule,y,rule+(major?10:5),y,"#705b37",major?1.5:.9);
        if(major&&cm)D.text(ctx,String(cm),rule+41,y+4,{size:10,align:"right",weight:"700",color:"#473719",halo:false});
      }
      D.text(ctx,"cm",rule+22,pivotY-25,{size:10,align:"center",weight:"700",color:PL.col("text")});
      for(const [l] of panel.records) D.disc(ctx,rule-3,pivotY+l*scale,3,{fill:MC()});
      const refY=pivotY+len;
      D.arrow(ctx,rule-17,refY,rule+1,refY,{color:PL.col("warn"),width:2.4,head:6});
      D.line(ctx,rule+44,refY,pivotX,refY,PL.theme.pale(.48),1,[3,3]);
      for(const j of [-1,1])D.line(ctx,pivotX,pivotY,pivotX+j*len*Math.sin(th0),pivotY+len*Math.cos(th0),PL.theme.pale(.27),1,[3,4]);
      // 鉛直參考線與擺線
      D.line(ctx, pivotX, pivotY, pivotX, pivotY + len, PL.theme.pale(0.18), 1, [4, 4]);
      AP.cord(ctx, pivotX, pivotY, bobX, bobY);
      AP.bob(ctx, bobX, bobY, Math.min(13,len*.43));
      pg = { x: pivotX, y: pivotY, k: scale }; grip.place(bobX, bobY);

      // 擺長標示
      D.text(ctx,"L = "+Lm.toFixed(2)+" m",pivotX,(H-54),{color:PL.col("accent-2"),size:12,weight:"700",align:"center"});
      cv.state={nTarget,swings,th,t:elapsed,records:panel.records};
      const cx=W*.778, cy=H*.316, r=Math.min(72,W*.135,H*.201);
      AP.stopwatch(ctx,cx,cy,r);
      const display=swings===nTarget?measure(Lm)*nTarget:elapsed;
      AP.lcd(ctx,cx-r*.56,cy-r*.22,1.12*r,.43*r,display.toFixed(2),{align:"center"});
      D.text(ctx,"s",cx,cy+r*.5,{size:11,weight:"700",align:"center",color:"#233043"});
      const x0=W*.612,gw=W*.335, y=H*.66;
      D.text(ctx,swings+" / "+nTarget+" 回の往復",cx,y-10,{size:12,align:"center",color:MC(),weight:"700"});
      const cols=Math.min(nTarget,25),cw=gw/cols;
      for(let i=0;i<nTarget;i++)
        D.rect(ctx,x0+(i%cols)*cw,y+Math.floor(i/cols)*12,cw-1,9,{fill:i<swings?MC():PL.theme.pale(.2),r:1.5});
      D.text(ctx,"±"+PL.fmt(cErr.get() ? .2/nTarget:0,3)+" s / T",cx,y+48,{size:11,align:"center",color:PL.col("text-dim")});
      PL.ui.caption(cv, "振れが小さい（ここでは 8°）とき T = 2π√(L/g) で、おもりの質量にも振幅にも関係しません。");
    }

    const duration = () => sN.get() * TAU * Math.sqrt(sL.get() / G_TRUE);
    const anim = PL.loop(dt => {
      if (dt) {
        const end = duration();
        if (linked && t >= end) { t = 0; anim.seek(dt); }
        t += dt;
        if (linked && t >= end) { t = end; anim.seek(t); anim.stop(); }
      }
      draw();
    }, 45);
    const restart = () => {
      t = 0;
      anim.seek(0);
      if (linked && !anim.running && !PL.probing) anim.stop();
      draw(); refresh();
    };
    if (context) context.controls.push(restart);
    sL.el.addEventListener("input",restart);
    sN.el.addEventListener("input",restart);
    cErr.el.addEventListener("change", () => { draw(); refresh(); });

    if (linked) {
      // 記錄表保有原始量測順序。重測一個長度時，只把最後一筆交給擬合，
      // 撤回該列便可找回前次量測。程式掃描滑桿和分享連結都不會新增資料。
      const latest = new Map();
      const lengthKey = x => Math.round(20 * x) / 20;
      const temporary = !!document.querySelector('#exp-crumb a[href="#hw"]');
      const covered = () => !compact && !!root.querySelector(".sim-charts.is-veiled");
      const allowed = () => !context.signal?.aborted && !covered() && !root.matches(".is-exam, .is-exploring, .is-touring") &&
        !document.body.matches(".stage-only, .demo-mode") &&
        (!root.classList.contains("is-path") || ["try", "why"].includes(root.dataset.step));
      const same = (length, cycles, mode, period) => {
        const before = latest.get(lengthKey(length));
        return before && before.s[1] === cycles && before.m[0] === mode && Math.abs(before.r[0] - period) < 1e-8;
      };
      context.pendulumLog = {
        temporary, allowed, covered,
        valid(sample) {
          const [length, cycles] = sample.s, period = sample.r[0];
          return length >= 0.2 && length <= 1.6 && cycles >= 5 && cycles <= 50 && cycles % 5 === 0 &&
            Math.abs(length * 20 - Math.round(length * 20)) < 1e-6 && period > 0 &&
            Math.abs(period - TAU * Math.sqrt(length / G_TRUE)) <= 0.20 / cycles + 0.001;
        },
        used: sample => latest.get(lengthKey(sample.s[0])) === sample,
        same: sample => same(sample.s[0], sample.s[1], sample.m[0], sample.r[0]),
        summary: () => book.summary,
        connect(add, table, tableButton) {
          const el = PL.el;
          const card = el("section", "pendulum-fit");
          card.setAttribute("aria-label", "単振り子のグラフから g を求める");
          row.parentElement.insertBefore(card, row);
          const prompt = el("p", "pendulum-prompt", card);
          card.appendChild(row);
          const notice = el("p", "pendulum-warning", card);
          notice.setAttribute("role", "status");
          const plot = el("details", "pendulum-plot", card);
          const summary = el("summary", null, plot);
          const title = el("span", null, summary);
          const result = el("strong", null, summary);
          result.setAttribute("role", "status");
          const graph = root.querySelector(":scope > .sim-charts");
          if (covered()) {
            // 一次看全部仍先做預測。若要自行量測，可直接揭開結果圖。
            const begin = el("button", "btn pendulum-begin");
            begin.type = "button";
            begin.textContent = "測定と作図を始める";
            begin.addEventListener("click", () => this.returnToPlot());
            card.before(begin);
          }
          const legend = el("div", "pendulum-legend", plot);
          el("span", null, legend).textContent = "現在の設定";
          el("span", null, legend).textContent = "記録済み";
          plot.appendChild(graph);
          const canvas = graph.querySelector("canvas");
          canvas.setAttribute("role", "img");
          const timing = el("div", "pendulum-time", plot);
          const time = el("p", null, timing), point = el("p", null, timing);
          const math = el("div", "pendulum-math", plot);
          const rise = el("p", null, math), slope = el("p", null, math), gravity = el("p", null, math);
          const reason = el("p", "pendulum-reason", plot);
          plot.addEventListener("toggle", () => {
            if (plot.open && allowed()) { panel.chart.sync(); refresh(); }
          });

          book = {
            add, table, card, plot, notice, rows: 0,
            update(length, period, fit) {
              if (card.hidden) return;
              const cycles = sN.get(), count = latest.size;
              const prev = latest.get(lengthKey(length));
              const recorded = same(length, cycles, cErr.get() ? "1" : "0", period);
              const valid = fit && fit.slope > 0;
              const g = valid ? TAU * TAU / fit.slope : 0;
              const span = fit ? panel.records[count - 1][0] - panel.records[0][0] : 0;
              const measureText = recorded ? "この点は記録済み" : prev ? "この点を更新" : "記録して作図";
              for (const button of [bRec, tableButton]) {
                button.textContent = measureText;
                button.setAttribute("aria-disabled", String(!!recorded));
              }
              bTable.textContent = "記録表" + (book.rows ? " · " + book.rows : "");
              prompt.textContent = !count ? "まず " + cycles + " 往復を早送りで測り、次に長さを変えて g を求めよう。" :
                prev && !recorded ? "同じ長さで測り直すと、最新の値だけをグラフに使います。" :
                count === 1 ? (recorded ? "長さを変えてもう 1 点記録すると、傾きが求められます。" : "2 つ目の長さも記録して、直線の傾きから g を求めよう。") :
                !valid || span < 0.4 ? "長さを大きく変えてもう 1 点測ると、計時の誤差が傾きに与える影響を小さくできます。" :
                count === 2 ? "2 点を通る直線は必ず引けます。3 点目もその上にのるでしょうか？" :
                "長さを変えてもう一度測り、g の推定値が安定するか確かめよう。";
              title.textContent = "T²–L グラフ" + (count ? " · " + count + " 点" : "");
              const answer = valid ? "g ≈ " + g.toFixed(2) + " m/s²" :
                fit ? "傾きが正になりません" : count ? "別の長さでもう 1 点" : "作図の手順";
              if (result.textContent !== answer) result.textContent = answer;
              book.summary = title.textContent + " · " + answer;
              canvas.setAttribute("aria-label", book.summary);
              const total = (cycles * period).toFixed(2);
              time.textContent = (recorded ? "測定" : "プレビュー") + " · T ≈ " + total + " s ÷ " + cycles + " ≈ " + period.toFixed(3) + " s";
              point.textContent = "L = " + length.toFixed(2) + " m · T² ≈ " + (period * period).toFixed(3) + " s²";
              math.hidden = !valid;
              if (valid) {
                rise.textContent = "ΔT² ≈ " + (span * fit.slope).toFixed(3) + " s² · ΔL = " + span.toFixed(2) + " m";
                slope.textContent = "傾き k = ΔT² / ΔL ≈ " + fit.slope.toFixed(3) + " s²/m";
                gravity.textContent = "g = 4π² / k ≈ " + g.toFixed(2) + " m/s²";
              }
              reason.textContent = valid ? (count > 2 ? "傾きは近似直線の縦と横の変化量から求めます。直線がすべての点を通るとは限りません。" :
                "振れ角が小さいときは T² ≈ (4π²/g)L なので、傾きは約 4π²/g です。") +
                "9.80 m/s² に対する相対誤差は約 " + errorPct(g, G_TRUE).toFixed(1) + "%。" :
                fit ? "計時の誤差が 2 点の差より大きいため、この傾きからは g を求められません。" :
                "記録すると計時が終わるまで早送りします。合計時間を往復回数で割って T を求め、その 2 乗を縦軸にとります。";
            }
          };
          if (context.signal) window.addEventListener("resize", () => this.place(), { signal: context.signal });
        },
        place() {
          // 寬螢幕「看懂」保留原有的大圖，讓學生把推導和剛量的資料左右對照。
          const { plot, card } = book;
          const wide = root.dataset.step === "why" && !card.hidden && latest.size > 0 && root.clientWidth >= 760;
          if (wide === (plot.parentElement === root)) return;
          plot.classList.toggle("sim-charts", wide);
          if (wide) { root.appendChild(plot); plot.open = true; }
          else card.appendChild(plot);
        },
        replace(rows, added) {
          const active = allowed(), first = book.card.hidden || !book.rows;
          book.card.hidden = !active;
          const begin = root.querySelector(".pendulum-begin");
          if (begin && !covered()) begin.remove();
          latest.clear();
          panel.clear();
          if (active) {
            for (const sample of rows) latest.set(lengthKey(sample.s[0]), sample);
            for (const [x, sample] of latest) panel.add(x, sample.r[0] ** 2);
            // 只有學生明確按記錄才快轉。開舊表、刪列、更換分頁都不改儀器設定。
            if (added) {
              t = duration();
              anim.seek(t);
              anim.stop();
            }
            if (added || (first && rows.length)) book.plot.open = true;
            if (!rows.length && book.rows) book.plot.open = false;
          }
          book.rows = rows.length;
          this.place();
          refresh();
          draw();
        },
        storage(failed) {
          book.notice.textContent = failed ? (book.rows ? "保存できません。移動する前に記録表から CSV をダウンロードしてください。" : "ブラウザーに変更を保存できません。") :
            temporary ? "課題のデータはこのページを離れると消えます。CSV で保存できます。" : "";
          book.notice.hidden = !book.notice.textContent;
        },
        returnToPlot() {
          if (covered()) root.querySelector(".sim-charts-reveal")?.click();
          else if (!allowed()) PL.path?.go("try");
          requestAnimationFrame(() => {
            if (!allowed()) return;
            sL.el.focus({ preventScroll: true });
            sL.el.scrollIntoView({ block: "center" });
          });
        }
      };
    }
    cv.onResize(draw); panel.chart.onResize(refresh);
    refresh(); anim.start();
    return { stop() { anim.stop(); cv.destroy(); panel.chart.destroy(); }, rerender() { draw(); refresh(); },
      // The watch displays nT including its one reaction delay. A lesson
      // demonstration never commits a row to a student's log.
      teacherFrame() { t=duration(); anim.seek(t); draw(); refresh(); },
      exploreReadings() {
        const rows=[["糸の長さ L",sL.get().toFixed(2)+" m"]];
        if(t>=duration())rows.push(["計測時間の合計",(measure(sL.get())*sN.get()).toFixed(2)+" s"]);
        return rows;
      }
    };
  }});

  /* ==================================================================
     模組六 · 彈簧振子測彈性常數 k
     ================================================================== */
  PL.register("spring-measure-k", { build(root) {
    const L = PL.ui.layout(root, { chrome: "quiet" });
    const cv = PL.canvas.create(L.canvasWrap, 0.62, 780, {minH:414});
    const K_TRUE = 24;              // N/m，學生要求出來的目標
    let t = 0;

    PL.ui.section(L.controls, "つるす質量");
    const sM = PL.ui.slider(L.controls, { label: "おもりの質量 m", min: 0.10, max: 1.00, step: 0.05, value: 0.30, unit: "kg", digits: 2 });
    const cErr = PL.ui.checkbox(L.controls, { label: "時間を測るときの誤差を入れる", checked: true });
    const row = PL.ui.buttonRow(L.controls);
    PL.ui.button(row, "1 回記録", () => record(), { primary: true });
    PL.ui.button(row, "データを消す", () => { panel.clear(); refresh(); });
    PL.ui.note(L.controls,
      "同じばねの k は 2 つの方法で求められます。おもりをつるして伸びを測る静的な方法（フックの法則）と、" +
      "周期を測る動的な方法です。画面には 2 つの結果が同時に出るので、たがいに確かめ合えます。");

    // 把手抓左邊（靜態）那顆砝碼：往下拉到哪，就換成伸長到那裡所需的質量
    let sg = { y0: 0, k: 1 };
    const grip = PL.ui.handle(cv, { slider: sM, label: "おもり（下に引く＝重くする）", toValue: (x, y) => (y - sg.y0) / sg.k });
    const rT = PL.ui.readout(L.readouts, { label: "周期 T", unit: "s" });
    const rX = PL.ui.readout(L.readouts, { label: "静的な伸び x", unit: "cm" });
    const rKs = PL.ui.readout(L.readouts, { label: "静的な方法 k = mg/x", unit: "N/m" });
    const rKd = PL.ui.readout(L.readouts, { label: "動的な方法 k = 4π²/傾き", unit: "N/m" });

    const panel = fitPanel(root, {
      title: "T² – m グラフ", xLabel: "m (kg)", yLabel: "T² (s²)", xMax: 1.0, yMax: 1.8, xTolerance: 0.01,
      cap: "T² = (4π²/k)·m。傾きが大きいほどばねはやわらかく、傾きからばね定数 k が求められます。"
    });

    function period(m) {
      const T = TAU * Math.sqrt(m / K_TRUE);
      return cErr.get() ? T + jitter(m * 1000, 0.012) : T;
    }

    function record() { const m = sM.get(); const T = period(m); panel.add(m, T * T); refresh(); }

    function refresh() {
      const m = sM.get(), T = period(m);
      const x = m * 9.8 / K_TRUE;                     // 靜態伸長量（公尺）
      rT.set(T, 3); rX.set(x * 100, 1); rKs.set(m * 9.8 / x, 1);
      const fit = panel.draw([m, T * T]);
      if (fit && fit.slope > 0) rKd.set(4 * Math.PI * Math.PI / fit.slope, 1);
      else rKd.set("2 回以上");
    }

    function draw() {
      const { ctx, W, H } = cv;
      cv.clear(); D.bg(cv);
      const m = sM.get(), w = Math.sqrt(K_TRUE / m);
      const natural = 90, stretch = m * 9.8 / K_TRUE * 260;   // 靜態伸長（像素）
      const amp = 26, dy = amp * Math.cos(w * t);
      cv.state = { dy, stretch, natural, t, records: panel.records };

      const topY=54, AP=PL.apparatus;
      const factor=Math.min(1.28,(H-173)/224), unit=260*factor;
      cv.calibrate(unit,"m");
      AP.benchTop(ctx,W,H,H-22);
      for(const moving of [false,true]){
        const x=W*(moving ? .69 : .267), support=x-Math.min(76,W*.15);
        const y0=topY+factor*natural, ye=y0+factor*stretch;
        const bottom=ye+(moving?factor*dy:0);
        AP.standRod(ctx,support,H-20,topY-22);
        AP.crossArm(ctx,support,topY-12,x);
        AP.clampHead(ctx,x,topY-4,16,0);
        D.spring(ctx,x,topY,x,bottom,9,11,MC());
        AP.weightStack(ctx,x,bottom,m,{w:42,bigH:4,smallH:3});
        const tag=(text,xx,yy,color=PL.col("text"))=>D.text(ctx,text,xx,yy,{align:"center",size:11,weight:"700",color});
        if(!moving){
          sg={y0:y0+9,k:9.8/K_TRUE*unit};grip.place(x,bottom+9);
          const r=x+Math.min(113,W*.138);
          AP.ruler(ctx,r,y0,y0+unit*.45,unit/100);
          D.line(ctx,x-25,y0,r,y0,PL.theme.pale(.56),1,[4,4]);
          D.line(ctx,x,bottom,r+17,bottom,PL.col("warn"),1.5);
          D.arrow(ctx,r-12,y0,r-12,bottom,{color:PL.col("warn"),width:2,head:5});
          tag("自然の長さ",r+3,y0-19,PL.col("text-dim"));
          tag(m.toFixed(2)+" kg",x,H-39);
          tag("静止時の伸び  "+PL.fmt(m*9.8/K_TRUE*100,1)+" cm",x,20);
        }else{
          const r=x+Math.min(113,W*.146);
          D.line(ctx,x-32,ye,r+33,ye,PL.theme.pale(.58),1,[3,3]);
          tag("つり合いの位置",r+7,ye-amp*factor-19,PL.col("text-dim"));
          tag(m.toFixed(2)+" kg",x,H-39);
          D.line(ctx,r,ye-amp*factor,r,ye+amp*factor,PL.theme.pale(.5),3);
          D.line(ctx,x+19,bottom,r,bottom,MC(),1.5);
          D.disc(ctx,r,bottom,4,{fill:MC()});
          tag("振動周期  "+PL.fmt(period(m),3)+" s",x,20);
        }
      }
    }
    const anim = PL.loop(dt => { if (dt) t += dt; draw(); }, 45);
    sM.el.addEventListener("input", refresh);
    cErr.el.addEventListener("change", refresh);
    cv.onResize(draw); panel.chart.onResize(refresh);
    refresh(); anim.start();
    return { stop() { anim.stop(); cv.destroy(); panel.chart.destroy(); }, rerender() { draw(); refresh(); } };
  }});

  /* ==================================================================
     模組二 · 斜面法測靜摩擦係數
     ================================================================== */
  PL.register("incline-friction-coefficient", { build(root) {
    const L = PL.ui.layout(root, { chrome: "quiet" });
    const cv = PL.canvas.create(L.canvasWrap, 0.62, 780, { minH: 374 });
    const SURFACES = {
      wood: { label: "木片 / 木の板", mu: 0.42 },
      rubber: { label: "ゴム / 木の板", mu: 0.72 },
      steel: { label: "鋼のかたまり / 鋼板", mu: 0.24 },
      teflon: { label: "テフロン / 鋼板", mu: 0.08 }
    };
    let angle = 0, sliding = false, slideS = 0, key = "wood", held = false, rg = null;

    PL.ui.section(L.controls, "ふれ合う面と荷重");
    PL.ui.select(L.controls, {
      label: "ふれ合う面の組み合わせ",
      options: Object.entries(SURFACES).map(([value, s]) => ({ value, label: s.label })),
      value: "wood",
      onChange: v => { key = v; panel.clear(); lower(); }
    });
    const sM = PL.ui.slider(L.controls, { label: "木片の質量 m", min: 0.2, max: 2.0, step: 0.2, value: 0.6, unit: "kg", digits: 1 });
    const row = PL.ui.buttonRow(L.controls);
    function lower() {
      angle = 0; sliding = false; slideS = 0;
      refresh(); draw();
    }
    PL.ui.button(row, "すべるまでゆっくり持ち上げる", lower, { primary: true, trigger: true });
    const saveAngle = PL.ui.button(row, "今回の摩擦角を記録", () => record());
    PL.ui.button(row, "データを消す", () => { panel.clear(); refresh(); });
    PL.ui.note(L.controls,
      "「滑り始めるまでゆっくり上げる」を押すか、板の端を上にドラッグしよう。滑り始めた瞬間の角度を 0.1° 刻みで記録できるよ。質量を変えて 2 回測ると、グラフの傾きはどうなるかな？");

    /*
     * 把手抓斜面木板的上端：學生自己用手慢慢抬，超過臨界角木塊就開始滑（播放時才會滑下去）；
     * 放低到臨界角以下，木塊放回原位。抓著的時候自動抬升暫停。
     */
    const grip = PL.ui.handle(cv, { label: "斜面の板（上下に引いて傾きを変える）",
      onGrab: () => { held = true; }, onRelease: () => { held = false; },
      onDrag: (x, y) => {
        if (!rg) return;
        angle = PL.clamp(Math.atan2(rg.y - y, x - rg.x) * 180 / Math.PI, 0, 45);
        if (angle < criticalAngle()) { sliding = false; slideS = 0; } else sliding = true;
        rAngle.set(angle, 1); draw();
      } });
    const rAngle = PL.ui.readout(L.readouts, { label: "いまの傾きの角 θ", unit: "°" });
    const rCrit = PL.ui.readout(L.readouts, { label: "臨界角 θ_c", unit: "°" });
    const rMu = PL.ui.readout(L.readouts, { label: "μₛ = tan θ_c" });
    const rAvg = PL.ui.readout(L.readouts, { label: "何回かの平均 μs" });

    const panel = fitPanel(root, {
      title: "μₛ – 質量グラフ", xLabel: "m (kg)", yLabel: "μₛ = tan θ_c", xMax: 2.2, yMax: 0.9, xTolerance: 0.05,
      cap: "理論上は水平な線になるはずです。傾き≈0 は、静止摩擦係数が質量で変わらず、2 つの面の材質だけで決まることを表します。"
    });

    const criticalAngle = () => Math.atan(SURFACES[key].mu) * 180 / Math.PI;

    function record() {
      // 穿越臨界角時鎖存量角器讀數。拖得更高也不會把滑動中的角度誤存為起滑角。
      if (angle < criticalAngle()) return;
      const m = sM.get(), theta = Math.round(criticalAngle() * 10) / 10;
      panel.add(m, Math.tan(theta * Math.PI / 180));
      refresh();
    }

    function refresh() {
      const thc = criticalAngle();
      rAngle.set(angle, 1);
      rCrit.set(thc, 1);
      rMu.set(SURFACES[key].mu, 3);
      const avg = panel.records.length
        ? panel.records.reduce((s, p) => s + p[1], 0) / panel.records.length : null;
      rAvg.set(avg == null ? "未記録" : avg.toFixed(3));
      panel.draw();
    }

    function draw() {
      const { ctx, W, H } = cv;
      cv.clear(); D.bg(cv);
      const thc = criticalAngle(), rad = angle * Math.PI / 180;
      saveAngle.disabled = angle < thc;
      // 木板繞左端鉸鏈轉，板長固定到 45° 也不會超出畫面。
      const baseX = 45, baseY = H - 58;
      const length = Math.min(W-89,(baseY-82)*Math.SQRT2);
      const run = length * Math.cos(rad), tipY = baseY - length * Math.sin(rad), tipX = baseX + run;
      const AP = PL.apparatus;
      AP.labRoom(ctx, W, H, baseY + 6, { bench: "none" });
      AP.benchTop(ctx, W, H, baseY + 6);
      AP.ramp(ctx, baseX, baseY, length, rad);
      D.line(ctx, baseX, baseY, tipX, tipY, key === "wood" || key === "rubber" ? "#ba8657" : "#9da6af", 4);
      AP.brassDisc(ctx, baseX, baseY + 2, 6);
      AP.steel(ctx, tipX - 8, baseY - 5, 29, 11, 5);
      AP.brassDisc(ctx, tipX, tipY, 8);
      D.disc(ctx, tipX, tipY, 5, { fill: "#169f88" });
      rg = { x: baseX, y: baseY }; grip.place(tipX, tipY);
      const at = (theta, distance) => [baseX + Math.cos(theta) * distance, baseY - Math.sin(theta) * distance];
      const radius = Math.min(92, length * .33);
      ctx.save(); ctx.beginPath(); ctx.lineWidth = 12; ctx.strokeStyle = "rgba(126,145,166,.36)";
      ctx.arc(baseX, baseY, radius, -Math.PI / 4, 0); ctx.stroke(); ctx.restore();
      for (let i = 0; i <= 9; i++) {
        const a = i * Math.PI / 36;
        D.line(ctx, ...at(a, radius - (i % 2 ? 3 : 7)), ...at(a, radius + 5), PL.col("text-dim"), 1.25);
      }
      const threshold = thc * Math.PI / 180, end = at(threshold, length);
      D.line(ctx, ...at(threshold, radius + 6), ...end, PL.col("warn"), 1.4, [5, 5]);
      D.disc(ctx, ...at(threshold, radius), 4, { fill: PL.col("warn") });
      D.text(ctx,"θc = "+thc.toFixed(1)+"°",W-24,35,{color:PL.col("warn"),weight:"700",size:13,align:"right"});
      D.line(ctx, ...at(rad, 7), ...at(rad, radius + 7), "#d85337", 2.4);
      D.text(ctx,"θ = "+angle.toFixed(1)+"°",baseX,baseY-radius-13,{color:PL.col("accent-2"),size:13,weight:"700"});
      const demand = sM.get() * 9.8 * Math.sin(rad), limit = sM.get() * 9.8 * Math.cos(rad) * SURFACES[key].mu;
      // 把沿斜面的重力分量與靜摩擦力的上限放在同一把尺，兩者相等才到起滑的邊界。
      const rail=Math.min(188,W*.43);
      for(const [i,force,col] of [[0,demand,PL.col("accent-2")],[1,limit,PL.col("warn")]]){
        const y=67+i*40;
        D.text(ctx,(i?"μₛN = ":"mg sinθ = ")+PL.fmt(force,2)+" N",19,y,{color:col,size:12,weight:"700"});
        D.line(ctx,19,y+11,19+rail,y+11,PL.theme.pale(.20),7);
        if(force>0) D.line(ctx,19,y+11,19+rail*force/15,y+11,col,5);
      }
      // 木塊沿斜面擺放（含滑動後的位移）
      const along = 0.42 + slideS;
      cv.state = { key, rad, sliding, along, records: panel.records };
      const [bx, by] = at(rad, Math.max(24, length * (1 - along)));
      const colors = { wood: "#c48846", rubber: "#585f69", steel: "#8293ab", teflon: "#94bfcb" };
      AP.massBlock(ctx, bx, by, 46, 26 + sM.get() * 6, { color: colors[key], label: sM.get().toFixed(1) + "kg", ang: -rad, noShadow: true });
      // 狀態徽章：靜止 / 剛好要滑 / 滑動
      const state = slideS >= .5 ? "下端に到着" : sliding ? "すべっている" : (angle >= thc - 0.4 ? "すべり出しそう" : "静止（静止摩擦力が足りている）");
      const stateColor = sliding ? PL.col("danger") : (angle >= thc - 0.4 ? PL.col("warn") : PL.col("ok"));
      D.rect(ctx,14,14,214,30, { fill: PL.theme.shade(0.45), stroke: stateColor, r: 6 });
      D.text(ctx,state,24,34,{color:stateColor,size:13,weight:"700",maxWidth:194});

      D.text(ctx, "臨界角 θ_c = " + thc.toFixed(1) + "° ， μₛ = tan θ_c = " + SURFACES[key].mu.toFixed(2),
        W/2,H-20,{color:PL.col("text"),size:12,align:"center"});
    }

    const anim = PL.loop(dt => {
      if (dt) {
        const thc = criticalAngle();
        if (!held && !sliding && angle < thc) { angle = Math.min(thc, angle + dt * 7); }        // 緩慢抬升
        else if (!sliding && angle >= thc) { sliding = true; }
        if (sliding) { slideS = Math.min(0.5, slideS + dt * 0.35); if (slideS >= .5) anim.stop(); }
        rAngle.set(angle, 1);
      }
      draw();
    }, 45);

    sM.el.addEventListener("input", lower);
    cv.onResize(draw); panel.chart.onResize(refresh);
    refresh(); draw();
    return { stop() { anim.stop(); cv.destroy(); panel.chart.destroy(); }, rerender() { draw(); refresh(); } };
  }});

  /* ==================================================================
     模組十 · 導線電阻與長度、截面積（電阻率 ρ）
     ================================================================== */
  PL.register("wire-resistivity", { build(root) {
    const L = PL.ui.layout(root, { controls: "bottom", chrome: "quiet" });
    const cv = PL.canvas.create(L.canvasWrap,0.5,800,{minH:349});
    const MATERIALS = {
      copper: { label: "銅", rho: 1.68e-8, color: "#e08a4a" },
      aluminum: { label: "アルミニウム", rho: 2.65e-8, color: "#b8c3cf" },
      iron: { label: "鉄", rho: 9.71e-8, color: "#8d9099" },
      nichrome: { label: "ニクロム（電熱線）", rho: 1.10e-6, color: "#c4707a" }
    };
    let key = "nichrome";

    PL.ui.section(L.controls, "導線の規格");
    PL.ui.select(L.controls, {
      label: "材質", value: key,
      options: Object.entries(MATERIALS).map(([value, m]) => ({ value, label: m.label })),
      onChange: v => { key = v; panel.clear(); draw(); refresh(); }
    });
    const sLen = PL.ui.slider(L.controls, { label: "導線の長さ ℓ", min: 0.2, max: 2.0, step: 0.1, value: 1.0, unit: "m", digits: 1 });
    const sD = PL.ui.slider(L.controls, { label: "導線の直径 d", min: 0.2, max: 1.2, step: 0.1, value: 0.5, unit: "mm", digits: 1 });
    const row = PL.ui.buttonRow(L.controls);
    PL.ui.button(row, "1 回記録", () => record(), { primary: true });
    PL.ui.button(row, "データを消す", () => { panel.clear(); refresh(); });
    PL.ui.note(L.controls,
      "まず直径を固定して長さだけを変え、4〜5 回記録します。次に長さを固定して直径だけを変えます。" +
      "横軸で ℓ と A をまとめて ℓ/A にしているので、2 組のデータはどちらも原点を通る同じ直線にのります。");

    const rArea = PL.ui.readout(L.readouts, { label: "断面積 A", unit: "mm²" });
    const rR = PL.ui.readout(L.readouts, { label: "抵抗計の読み R", unit: "Ω" });
    const rRho = PL.ui.readout(L.readouts, { label: "求めた ρ（傾き）", unit: "Ω·m" });
    const rErr = PL.ui.readout(L.readouts, { label: "理論値とのずれ", unit: "%" });

    const panel = fitPanel(root, {
      title: "R – ℓ/A グラフ", xLabel: "ℓ/A (×10⁶ 1/m)", yLabel: "R (Ω)", xTolerance: 1e4, xUnit: 1e6,
      cap: "R = ρ·(ℓ/A)。導線をのばしても細くしても、ℓ/A が同じなら抵抗は同じです。傾きが抵抗率 ρ です。"
    });

    const area = () => Math.PI * Math.pow(sD.get() / 2000, 2);      // m²（直徑單位為 mm）
    const resistance = () => MATERIALS[key].rho * sLen.get() / area();

    function record() { panel.add(sLen.get() / area(), resistance()); refresh(); }

    function refresh() {
      const A = area();
      rArea.set(A * 1e6, 3);
      rR.set(resistance(), 3);
      const fit = panel.draw([sLen.get() / A, resistance()]);
      if (fit && fit.slope > 0) {
        rRho.set(PL.sci(fit.slope, 2));
        const e = errorPct(fit.slope, MATERIALS[key].rho);
        rErr.set(e == null ? "—" : e.toFixed(1));
      } else { rRho.set("2 回以上"); rErr.set("—"); }
    }

    /*
     * 動態：歐姆檔量電阻時，電表送出一個固定的小測試電流 I 穿過導線。
     * 電荷的漂移速率 v = I / (n·e·A)：同一種材質、同樣的電流，截面積越大走得越慢——
     * 把直徑加倍，導線裡的亮點就慢成四分之一；探棒導線粗細不變，亮點速率始終一樣。
     * 這也是 R ∝ 1/A 的直觀圖像：同樣的電流分散在更寬的通道裡，電荷不必「擠著跑」。
     * 長度只改變電荷要走的路有多長（R ∝ ℓ），漂移速率不變。
     */
    const DRIFT_K = 60 * 0.5 * 0.5;               // d = 0.5 mm 時漂移 60 px/s（v ∝ 1/d²）
    const LEAD_V = 60;                            // 探棒導線上的速率（截面固定）
    let sWire = 0, sLead = 0;
    const driftV = () => Math.min(400, DRIFT_K / (sD.get() * sD.get()));
    let geo = { x0: 70, span: 1 };
    // 把手抓右端的鱷魚夾：夾在導線上的位置決定接入電路的長度 ℓ
    const grip = PL.ui.handle(cv, { slider: sLen, label: "右端のクリップ（導線の長さ ℓ）", toValue: x => (x-geo.x0-7)/geo.span*2 });
    const gauge=PL.ui.handle(cv,{slider:sD,label:"断面の拡大図（左右に引いて直径 d を変更）",toValue:x=>1.2*(x-geo.center)/geo.radius});

    function draw() {
      const { ctx, W, H } = cv;
      cv.clear(); D.bg(cv);
      const mat = MATERIALS[key];
      const x0=43,span=W-98,x1=x0+span*sLen.get()/2;
      cv.calibrate(span/2,"m");
      const y=H*.595;
      const thick = 3 + sD.get() * 7;                                // 直徑直接對應線粗

      // 俯視的實驗桌：待測導線拉直、兩端鎖在黃銅接線座上
      const AP = PL.apparatus;
      AP.deskTop(ctx, 0, 0, W, H);
      // Magnified end view. A proportional diameter makes area changes visible
      // even when the wire itself has to be drawn thicker than its true scale.
      const ux=Math.min(154,W*.18),uy=y*.435,ur=Math.min(75,.223*y),radius=ur*.8,d=radius*sD.get()/1.2;
      geo={x0,span,center:ux,radius};
      D.disc(ctx, ux, uy, ur, { fill: "#243044", stroke: "#7e98a9", width: 2.4 });
      D.disc(ctx, ux, uy, d, { fill: mat.color, stroke: "#f2ebcd", width: 1.4 });
      D.line(ctx, ux - d, uy, ux + d, uy, "#fff", 1.25);
      gauge.place(ux+d,uy);
      const tx=ux+ur+13;
      D.text(ctx,"A = πd² / 4",tx,uy-10,{size:12,weight:"700",color:PL.col("text")});
      D.text(ctx,PL.fmt(area()*1e6,3)+" mm²",tx,uy+9,{size:12,color:PL.col("text")});
      D.text(ctx,"R = ρℓ / A",tx,uy+32,{size:13,color:PL.col("text"),weight:"700"});
      AP.steel(ctx,x0-16,y+12,span+32,7,-7);
      [x0 - 14, x1].forEach(cx0 => { AP.brass(ctx, cx0, y - 16, 14, 32); AP.brassDisc(ctx, cx0 + 7, y - 9, 3.5); AP.brassDisc(ctx, cx0 + 7, y + 9, 3.5); });
      ctx.save();
      ctx.strokeStyle = "rgba(0,0,0,0.25)"; ctx.lineWidth = thick; ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(x0, y + 2); ctx.lineTo(x1, y + 2); ctx.stroke();
      ctx.strokeStyle = mat.color; ctx.lineWidth = thick;
      ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x1, y); ctx.stroke();
      ctx.strokeStyle = "rgba(255,255,255,0.45)"; ctx.lineWidth = Math.max(1, thick * 0.3);
      ctx.beginPath(); ctx.moveTo(x0, y - thick * 0.2); ctx.lineTo(x1, y - thick * 0.2); ctx.stroke();
      ctx.restore();

      // 尺和兩支夾子使用相同零點。游標的中心比導線的端點多了半個夾寬。
      ruler(ctx,x0,y+34,span);
      for(let i=0;i<=4;i++) D.text(ctx,(i*.5).toFixed(1),x0+span*i/4,y+62,{size:11,color:PL.col("text-dim"),align:"center"});
      D.line(ctx,x0,y+27,x1,y+27,PL.col("accent-2"),2.4);
      for(const x of [x0,x1]) D.line(ctx,x,y+20,x,y+34,PL.col("accent-2"),2);
      D.text(ctx,"ℓ = "+sLen.get().toFixed(1)+" m",W/2,y+88,{size:13,align:"center",color:PL.col("text"),weight:"700"});
      D.text(ctx,"d = "+sD.get().toFixed(1)+" mm",ux,uy+ur+17,{color:PL.col("accent-2"),size:12,align:"center",weight:"700"});
      // 紅、黑表筆從同一側進入，穿過電阻線兩端，避免把量尺切成兩段。
      const mW=Math.min(144,W*.32),mH=Math.min(161,y-90),mX=W-mW-21,mY=37;
      const jacks=AP.multimeter(ctx,mX,mY,mW,mH,PL.fmt(resistance(),resistance()<.1?4:2),{unit:"Ω"});
      const low=y-41;
      const blackPath=[jacks.black,{x:jacks.black.x,y:low},{x:x0-7,y:low},{x:x0-7,y:y-9}];
      const redPath=[jacks.red,{x:jacks.red.x,y:low+12},{x:x1+7,y:low+12},{x:x1+7,y:y-9}];
      AP.cable(ctx,blackPath,"rgb(30,32,36)",3,2);
      AP.cable(ctx,redPath,"rgb(200,44,40)",3,2);
      cv.state={key,sWire,sLead,records:panel.records};
      // 測試電流：紅探棒 → 右端 → 沿導線往左 → 左端 → 黑探棒
      const dot = PL.theme.isLight() ? "#fff06a" : "#fff4c2";
      PL.motion.flow(ctx, redPath, sLead, { gap: 22, r: 2.2, color: dot, glow: 5 });
      PL.motion.flow(ctx, blackPath.slice().reverse(), sLead, { gap: 22, r: 2.2, color: dot, glow: 5 });
      PL.motion.flow(ctx, [[x1, y], [x0, y]], sWire, { gap: 16, r: Math.min(2.6, 1.2 + thick * 0.18), color: dot, glow: 5 });
      D.text(ctx, "導線の中の電荷の流れる速さ ∝ 1/A（同じ試験電流のとき）", W/2,H-16,{color:PL.col("text-dim"),size:11,align:"center",maxWidth:W-34});
      // Direction of conventional test current, opposite to electron drift.
      const tipX = jacks.black.x - 39;
      D.arrow(ctx, tipX - 37, low, tipX, low, { color: "#1b8c89", head: 8, width: 2.4 });
      D.text(ctx, "I", tipX + 6, low + 5, { color: PL.col("text"), size: 12, weight: "700" });
      // 右端鱷魚夾：夾在導線上，拖曳即改變接入長度
      grip.place(x1 + 7, y);

      // 放左上角：左下角會被「可直接拖曳」提示蓋住
      D.text(ctx, mat.label + "：ρ = " + PL.sci(mat.rho, 2) + " Ω·m",
        W/2,22,{color:PL.col("text"),size:12,align:"center",weight:"700"});
    }

    const anim = PL.loop(dt => { if (dt) { sWire += driftV() * dt; sLead += LEAD_V * dt; } draw(); }, 30);
    // 暫停時拉滑桿也要立即重畫主畫面（迴圈停著時 draw 不會被呼叫）
    [sLen, sD].forEach(s => s.el.addEventListener("input", () => { draw(); refresh(); }));
    cv.onResize(() => draw()); panel.chart.onResize(refresh);
    refresh(); anim.start();
    return { stop() { anim.stop(); cv.destroy(); panel.chart.destroy(); }, rerender() { draw(); refresh(); } };
  }});

  /* ==================================================================
     模組十 · 溫度對電阻的影響（金屬 vs 熱敏電阻）
     ================================================================== */
  PL.register("resistance-vs-temperature", { build(root) {
    const L = PL.ui.layout(root, { controls: "bottom", chrome: "quiet" });
    const cv = PL.canvas.create(L.canvasWrap,0.56,800,{minH:348});
    const R0 = 100, ALPHA = 0.00385;        // 白金 Pt100：R = R0(1 + αΔT)；α 照 IEC 60751 的定義（0 °C 時 100 Ω、100 °C 時 138.5 Ω）
    const B = 3500, RT25 = 100;             // NTC 熱敏電阻：R = R25·exp(B(1/T − 1/298))

    PL.ui.section(L.controls, "湯せんの温度");
    const sT = PL.ui.slider(L.controls, { label: "温度 T", min: 0, max: 100, step: 5, value: 25, unit: "°C", digits: 0 });
    const row = PL.ui.buttonRow(L.controls);
    PL.ui.button(row, "1 回記録", () => record(), { primary: true });
    PL.ui.button(row, "データを消す", () => { metalPanel.records.length = 0; ntcPanel.records.length = 0; refresh(); });
    PL.ui.note(L.controls,
      "0 °C から 100 °C まで、10 °C ごとに 1 回記録します。金属の点は直線に並びます（温度とともに抵抗が上がる）が、" +
      "低温と高温で二つの曲線の傾きを比べよう。同じ温度差で抵抗の変化量が大きいのは、どちらの素子だろう。");

    let tg = null;
    const grip = PL.ui.handle(cv, { slider: sT, vertical:true, label: "温度計（上下に引いて水温を決める）", toValue: (x, y) => tg ? 100 * thF(tg[0], tg[1], 16, y) : sT.get() });
    const rMetal = PL.ui.readout(L.readouts, { label: "金属の抵抗", unit: "Ω" });
    const rNtc = PL.ui.readout(L.readouts, { label: "サーミスター", unit: "Ω" });
    const rAlpha = PL.ui.readout(L.readouts, { label: "求めた温度係数 α", unit: "/°C" });
    const rRatio = PL.ui.readout(L.readouts, { label: "サーミスター / 金属 の感度の比" });

    const metalR = T => R0 * (1 + ALPHA * (T - 0));
    const ntcR = T => RT25 * Math.exp(B * (1 / (T + 273.15) - 1 / 298.15));

    const charts = PL.ui.charts(root);
    // 兩張圖並排：同一組溫度、兩種元件，差異一目了然。
    const metalChart = PL.ui.chart(charts, {
      title: "金属（Pt100）：R – T", aspect: 0.62,
      cap: "R = R₀(1 + αT) は直線で、傾きは R₀α です。金属は温度が上がると結晶の格子の振動がはげしくなり、電子が散乱されやすくなるので、抵抗が上がります。"
    });
    const ntcChart = PL.ui.chart(charts, {
      title: "サーミスター（NTC）：R – T", aspect: 0.62,
      cap: "NTC は温度が上がると動けるキャリアが増え、抵抗は初め急に下がり、次第に緩やかに変化する。"
    });
    const metalPanel = { records: [] };
    const ntcPanel = { records: [] };

    function record() {
      const T = sT.get();
      const put = (arr, y) => {
        const i = arr.findIndex(p => Math.abs(p[0] - T) < 0.5);
        if (i >= 0) arr[i] = [T, y]; else arr.push([T, y]);
        arr.sort((a, b) => a[0] - b[0]);
      };
      put(metalPanel.records, metalR(T));
      put(ntcPanel.records, ntcR(T));
      refresh();
    }

    function drawPanel(chart, records, current, color, opts) {
      chart.clear();
      const ys = records.map(p => p[1]).concat([current[1]]);
      const g = PL.graph(chart, { x: 48, y: 21, w: chart.W - 62, h: chart.H - 59 },
        { x0: 0, x1: 105, y0: 0, y1: Math.max(opts.yMax, ...ys) * 1.15 });
      g.frame();
      labAxes(chart,"R (Ω)","T (°C)","破線は理論曲線");
      g.grid(5, 4);
      if (opts.theory) g.fn(opts.theory, { color: PL.theme.pale(0.35), width: 1.6, dash: [5, 4] });
      const fit = records.length >= 2 ? leastSquares(records) : null;
      if (fit && opts.linear) g.fn(x => fit.slope * x + fit.intercept, { color, width: 2.2 });
      records.forEach(p => g.dot(p[0], p[1], { r: 4, color }));
      g.dot(current[0], current[1], { r: 5, color: PL.col("warn"), glow: PL.col("warn") });
      return fit;
    }

    function refresh() {
      const T = sT.get(), rm = metalR(T), rn = ntcR(T);
      rMetal.set(rm, 1); rNtc.set(rn, 1);
      const fit = drawPanel(metalChart, metalPanel.records, [T, rm], PL.col("accent-2"),
        { yMax: 150, linear: true, theory: metalR });
      drawPanel(ntcChart, ntcPanel.records, [T, rn], PL.col("accent-3"),
        { yMax: 400, linear: false, theory: ntcR });
      if (fit && fit.intercept > 0) rAlpha.set(fit.slope / fit.intercept, 5); else rAlpha.set("2 回以上");
      // 靈敏度比：同樣升 1 °C，兩者電阻變化量的比值（取絕對值）
      const dm = Math.abs(metalR(T + 0.5) - metalR(T - 0.5));
      const dn = Math.abs(ntcR(T + 0.5) - ntcR(T - 0.5));
      rRatio.set(dm > 0 ? (dn / dm).toFixed(1) + " 倍" : "—");
    }

    function draw() {
      const { ctx, W, H } = cv;
      cv.clear(); D.bg(cv);
      const T = sT.get();
      const AP = PL.apparatus;
      const beakerX = W * .055, beakerW = W * .425;
      // 水浴放在電熱板上：溫度越高加熱盤越紅、水色越暖
      const warm = Math.max(0, Math.min(1, T / 100));
      const water = "rgb(" + Math.round(55 + warm * 112) + "," + Math.round(156 - warm * 31) + "," + Math.round(211 - warm * 71) + ")";
      AP.labRoom(ctx, W, H, H - 20, {});
      const plateTop = AP.hotPlate(ctx, beakerX + beakerW / 2, H - 20, beakerW + 24, warm);
      const beakerY = H * .205, beakerH = plateTop - beakerY;
      AP.beaker(ctx, beakerX + beakerW / 2, plateTop, beakerW, beakerH, (beakerH - 20) / beakerH, water);

      // 加熱時冒出的氣泡數量隨溫度增加
      const bubbles = Math.round(Math.max(0, warm - .58) * 32);
      for (let i = 0; i < bubbles; i++) {
        const bx = beakerX + 16 + ((i * 53) % (beakerW - 32));
        const by = beakerY + beakerH - ((i * 37 + Date.now() / 22) % (beakerH - 40));
        D.disc(ctx, bx, by, 2 + (i % 3), { fill: "rgba(255,255,255,0.5)" });
      }

      // Three independent immersions. Leads go to the matching pair of sockets.
      const tx = beakerX + beakerW * .19, top = beakerY - 15, bottom = plateTop - 9;
      AP.thermometer(ctx, tx, top, bottom, 16, warm);
      tg = [top, bottom]; grip.place(tx,thY(top,bottom,16,warm));
      // The hotplate has a light brushed-metal face in both themes.
      const th = H - 24 - plateTop, displayH = Math.min(30, th - 6), displayW = Math.min(104, beakerW * .45);
      AP.lcd(ctx, beakerX + (beakerW - displayW) / 2, plateTop + 4 + (th - displayH) / 2,
        displayW, displayH, T + " °C", { size: 16, color: "#ffbf87", align: "center" });
      cv.state = { records: metalPanel.records };
      const mx = W * .59, mw = W * .36, mh = (H * .78 - 28) / 2;
      const lightMeter = PL.theme.isLight();
      const bezel = lightMeter ? "#b5c9da" : "#31445b";
      const display = lightMeter ? PL.col("sim-bg-1") : "#0c1a2a";
      const meters = [
        { label: "Pt100", value: metalR(T), c: lightMeter ? "#ac3222" : "#ff8976", u: .52, f: .56 },
        { label: "NTC", value: ntcR(T), c: lightMeter ? "#075d9b" : "#5fb9ff", u: .82, f: .74 }
      ];
      for (const [k, m] of meters.entries()) {
        const x = beakerX + beakerW * m.u, y = beakerY + beakerH * m.f;
        const my = H - 20 - (2 - k) * mh - (1 - k) * 8;
        D.rect(ctx, mx + 2, my + 4, mw, mh, { fill: lightMeter ? "#75869a" : "#101d2f", r: 8 });
        D.rect(ctx, mx, my, mw, mh, { fill: bezel, stroke: "#72869a", r: 8 });
        const small=mw<175;
        D.rect(ctx,mx+10,my+9,mw-20,mh*.503,{fill:display,r:4});
        D.text(ctx,m.label,mx+17,my+(small?27:12+mh*.25),{size:13,weight:"700",color:m.c});
        D.text(ctx,PL.fmt(m.value,1)+" Ω",mx+mw-18,my+(small?54:12+mh*.25),
          {size:Math.min(20,mw*.129),weight:"700",color:lightMeter?"#183d33":"#ecf6ed",align:"right"});
        // One common scale, including the cold end of the thermistor curve.
        const left = mx + 14, right = mx + mw - 14, bar = my + mh * .704;
        ctx.fillStyle = display; ctx.fillRect(left, bar - 3, right - left, 6);
        for (let i = 0; i <= 16; i++) {
          const u = left + (right - left) * i / 16;
          D.line(ctx, u, bar + 3, u, bar + (i % 4 ? 5 : 8), lightMeter ? "#43596d" : "#abc2d5", 1);
        }
        ctx.fillStyle = m.c; ctx.fillRect(left, bar - 2.5, (right - left) * m.value / 400, 5);
        for(const [v,align] of [[0,"left"],[200,"center"],[400,"right"]]) D.text(ctx,String(v),left+(right-left)*v/400,bar+23,{size:10,color:lightMeter?"#324353":"#d8e7f4",align});
        const jackY = my + mh * .31;
        for (const i of [-1, 1]) {
          const c = i < 0 ? m.c : PL.theme.isLight() ? "#222835" : "#bac7d2", offset = i * 3, level = beakerY - 9 - (1 - k) * 15 + offset;
          const turn = mx - 14 - k * 15 - offset;
          ctx.save(); ctx.strokeStyle = c; ctx.lineWidth = 2.3; ctx.lineCap = "round";
          ctx.beginPath(); ctx.moveTo(x + offset, y); ctx.lineTo(x + offset, level + 9);
          ctx.quadraticCurveTo(x + offset, level, x + offset + 9, level);
          ctx.lineTo(turn - 10, level); ctx.quadraticCurveTo(turn, level, turn, level + 10);
          ctx.lineTo(turn, jackY + 3 * offset - 10); ctx.quadraticCurveTo(turn, jackY + 3 * offset, mx, jackY + 3 * offset); ctx.stroke(); ctx.restore();
          D.disc(ctx, mx, jackY + 3 * offset, 4.4, { fill: c, stroke: "#cfd5d7", width: 1.3 });
        }
        if (k === 0) {
          AP.steel(ctx, x - 6, beakerY + 1, 12, y - beakerY, 5);
          D.rect(ctx, x - 9, beakerY - 4, 18, 10, { fill: m.c, r: 3 });
        } else {
          D.disc(ctx, x, y, 9, { fill: "#142232", stroke: m.c, width: 2 });
          D.disc(ctx, x - 3, y - 3, 2, { fill: "#e6f3fa" });
        }
        D.text(ctx, m.label, x, y + 24, { color: PL.col("text"), size: 12, weight: "700", align: "center" });
      }

      PL.ui.caption(cv, "同じ湯せん、同じ温度でも、2 つの部品の反応はまったく違います。");
    }

    const anim = PL.loop(() => draw(), 30);
    sT.el.addEventListener("input", refresh);
    cv.onResize(draw); metalChart.onResize(refresh); ntcChart.onResize(refresh);
    refresh(); anim.start();
    return {
      stop() { anim.stop(); cv.destroy(); metalChart.destroy(); ntcChart.destroy(); },
      rerender() { draw(); refresh(); }
    };
  }});

  /* ==================================================================
     模組七 · 牛頓冷卻定律
     ================================================================== */
  PL.register("newton-cooling", { build(root) {
    const L = PL.ui.layout(root, { controls: "bottom", chrome: "quiet" });
    const cv = PL.canvas.create(L.canvasWrap,0.54,800,{minH:361});
    let t = 0, curve = [];

    PL.ui.section(L.controls, "はじめの条件");
    const sT0 = PL.ui.slider(L.controls, { label: "湯のはじめの温度 T₀", min: 40, max: 95, step: 5, value: 90, unit: "°C", digits: 0 });
    const sEnv = PL.ui.slider(L.controls, { label: "室温 T室温", min: 5, max: 35, step: 1, value: 25, unit: "°C", digits: 0 });
    const sK = PL.ui.slider(L.controls, { label: "冷えやすさ k（保温の具合）", min: 0.004, max: 0.05, step: 0.002, value: 0.016, unit: "1/s", digits: 3 });
    const row = PL.ui.buttonRow(L.controls);
    /* 播放／暫停一律交給引擎的傳輸列。實驗自己再維護一個 running 旗標的話，
       兩個開關必須同時打開才會動，而學生看不出來要按哪一個——這是實際回報過的問題。 */
    PL.ui.button(row, "やり直す", () => reset());
    PL.ui.note(L.controls,
      "冷えていくグラフはそのままだと曲がっていて、「速さ」が判断しにくいです。右下のグラフは縦軸を ln(T − T室温) にしたので直線になり、" +
      "傾きが −k です。指数の関係を「まっすぐ」にしてパラメータを読む、ふつうのやり方です。");

    /*
     * 兩個把手：溫度計液柱頂上下拖＝重新倒一杯這個溫度的熱水（從 t = 0 重來，不會自己開始播放）；
     * 保溫套外緣左右拖＝加厚或變薄（套子只有十幾 px 可動，改成相對拖曳，拖 150 px 走完整個量程）。
     */
    let ng = null, j0 = null;
    const gripT = PL.ui.handle(cv, { slider:sT0,vertical:true,label: "温度計（上下に引いて湯のはじめの温度を決める）", toValue: (x, y) => ng ? 5 + 95 * thF(ng[0], ng[1], 16, y) : sT0.get() });
    const gripK = PL.ui.handle(cv, { slider: sK, label: "保温カバー（外に引く＝厚くなり、冷えにくくなる）", onRelease: () => { j0 = null; },
      toValue: x => { if (!j0) j0 = { x, v: sK.get() }; return j0.v + (x - j0.x) / 150 * 0.046; } });
    const rT = PL.ui.readout(L.readouts, { label: "いまの水温", unit: "°C" });
    const rDiff = PL.ui.readout(L.readouts, { label: "室温との温度差", unit: "°C" });
    const rHalf = PL.ui.readout(L.readouts, { label: "温度差が半分になるまでの時間", unit: "s" });
    const rFit = PL.ui.readout(L.readouts, { label: "直線の傾きから求めた k", unit: "1/s" });

    const charts = PL.ui.charts(root);
    const rawChart = PL.ui.chart(charts, {
      title: "元のデータ：T – t の冷却曲線", aspect: 0.62,
      cap: "温度差が大きいほど速く冷え、室温に近づくほどゆっくりになるので、だんだん平らになるグラフで、室温より下がることはありません。"
    });
    const logChart = PL.ui.chart(charts, {
      title: "対数をとると：ln(T − T室温) – t", aspect: 0.62,
      cap: "同じデータでも縦軸を変えると直線になります。直線の傾き = −k。実験で「グラフからパラメータを求める」のはこのためです。"
    });

    /*
     * 拿掉播放鍵時漏刪了這一行：bRun 已經不存在，按「重新開始」會丟 ReferenceError，
     * 整個實驗當場停住。刪東西比加東西更容易留下這種懸空的引用。
     */
    function reset() { t = 0; curve = []; }

    function temperature(time) {
      const env = sEnv.get();
      return env + (sT0.get() - env) * Math.exp(-sK.get() * time);
    }

    function drawCharts() {
      const env = sEnv.get(), T0 = sT0.get();
      rawChart.clear();
      const g1 = PL.graph(rawChart, { x: 46, y: 16, w: rawChart.W - 60, h: rawChart.H - 40 },
        { x0: 0, x1: 300, y0: 0, y1: 100 });
      g1.frame({ xlabel: "t (s)", ylabel: "T (°C)" }); g1.grid(6, 5);
      // 室溫水平線：說明曲線的漸近線在哪裡
      g1.hline(env, { color: PL.col("accent-2"), dash: [5, 4], width: 1.4 });
      g1.label(6, env + 4, "室温 " + env + "°C", { color: PL.col("accent-2"), size: 10 });
      if (curve.length > 1) g1.curve(curve, { color: MC(), width: 2.4 }); else g1.wait();
      if (curve.length) g1.dot(curve[curve.length - 1][0], curve[curve.length - 1][1], { r: 5, color: PL.col("warn"), glow: PL.col("warn") });

      logChart.clear();
      const logPts = curve.filter(p => p[1] - env > 0.5).map(p => [p[0], Math.log(p[1] - env)]);
      const maxLn = Math.log(Math.max(1, T0 - env));
      const g2 = PL.graph(logChart, { x: 50, y: 16, w: logChart.W - 64, h: logChart.H - 40 },
        { x0: 0, x1: 300, y0: -1, y1: Math.ceil(maxLn) + 0.5 });
      g2.frame({ xlabel: "t (s)", ylabel: "ln(T−T室温)" }); g2.grid(6, 5);
      const fit = logPts.length >= 2 ? leastSquares(logPts) : null;
      if (fit) g2.fn(x => fit.slope * x + fit.intercept, { color: PL.col("accent-3"), width: 2.4 });
      if (logPts.length > 1) g2.curve(logPts, { color: MC(), width: 1.6, dash: [3, 3] }); else g2.wait();
      return fit;
    }

    function draw() {
      const { ctx, W, H } = cv;
      cv.clear(); D.bg(cv);
      const env = sEnv.get(), T = temperature(t);
      const warm = Math.max(0, Math.min(1, (T - 5) / 95));

      // 燒杯與水：放在隔熱墊上的一杯熱水，水色隨溫度由紅轉藍
      const AP = PL.apparatus;
      const bx = W*.12, by=H*.226, bw=W*.262, bh=H-by-48;      // 手機上杯子畫窄一點，右邊才放得下讀數和溫差
      const water = "rgb(" + Math.round(60 + warm * 175) + "," + Math.round(150 - warm * 100) + "," + Math.round(215 - warm * 160) + ")";
      AP.labRoom(ctx, W, H, by + bh + 6, {});
      ctx.fillStyle = "rgb(214,210,196)"; ctx.fillRect(bx - 8, by + bh, bw + 16, 6);
      AP.beaker(ctx, bx + bw / 2, by + bh, bw, bh + 10, bh / (bh + 10) * 0.92, water);
      /* 保溫套：k 越小（保溫越好）套子越厚，暫停時拉滑桿也看得到差別 */
      const ins = 3 + 19 * (1 - (sK.get() - 0.004) / 0.046);
      gripK.place(bx - ins, by + bh * 0.55);
      ctx.fillStyle = "rgba(226,196,146,0.8)"; ctx.fillRect(bx - ins, by + 10, ins, bh - 10); ctx.fillRect(bx + bw, by + 10, ins, bh - 10);
      ctx.strokeStyle = "rgba(150,110,60,0.45)"; ctx.lineWidth = 1;
      for (let yy = by + 18; yy < by + bh; yy += 10) { ctx.beginPath(); ctx.moveTo(bx - ins, yy); ctx.lineTo(bx, yy + 4); ctx.moveTo(bx + bw, yy); ctx.lineTo(bx + bw + ins, yy + 4); ctx.stroke(); }

      // 蒸氣：溫差越大冒得越多，直接對應「散熱速率正比於溫差」
      const steam = Math.max(0, Math.min(10, Math.round((T - env) / 7)));
      cv.state = { T, steam, t, curve };
      for (let i = 0; i < steam; i++) {
        const sx = bx + bw * (0.2 + 0.6 * ((i * 7) % 10) / 10);
        const phase = (t * 30 + i * 24) % 60;
        D.disc(ctx, sx + Math.sin(phase / 9) * 6, by - phase * 0.5, 3 + (i % 2),
          { fill: "rgba(200,215,230," + (0.35 * (1 - phase / 60)).toFixed(2) + ")" });
      }

      // 溫度計
      const tx=bx+bw*.75,top=by-26,base=by+bh-18;
      AP.thermometer(ctx,tx,top,base,16,warm);
      ng=[top,base];gripT.place(tx,thY(top,base,16,warm));
      const text=(str,x,y,color,align="center",size=11)=>D.text(ctx,str,x,y,{size,align,color,weight:"700"});
      const red=PL.col("danger"),blue=PL.col("accent-2"),ink=PL.col("text"),dim=PL.col("text-dim");
      text(T.toFixed(1)+" °C",bx+bw*.53,18,red,"center",13);
      text("室温 "+env+" °C",bx+bw*.53,H-15,blue);
      const start=sT0.get()-env,diff=T-env,half=Math.log(2)/sK.get();
      const left=W*.476,right=W*.967,low=by+bh+4;
      AP.infoCard(ctx,left,15,right-left,low-15);
      const x0=left+31,x1=right-13,y0=103,y1=low-38;
      // 所有初溫都以同一套溫差刻度顯示，低溫差時保留至少 20 °C 的量程。
      const full=Math.max(20,Math.ceil(start/10)*10);
      const X=sec=>x0+(x1-x0)*sec/300,Y=d=>y1-(y1-y0)*d/full;
      text("ΔT = "+diff.toFixed(1)+" °C",left+15,39,ink,"left",13);
      text("k = "+PL.fmt(sK.get(),3)+" s⁻¹",left+15,61,dim,"left",11);
      text("破線は予測",left+15,81,dim,"left",11);
      for(const amount of [0,full/2,full]){
        D.line(ctx,x0,Y(amount),x1,Y(amount),PL.theme.pale(.21),1,[3,3]);
        text(String(amount),x0-7,Y(amount)+4,dim,"right",10);
      }
      D.line(ctx,x0,y0,x0,y1,dim,1);
      D.line(ctx,x0,y1,x1,y1,dim,1);
      D.line(ctx,X(half),Y(start/2),X(half),y1,blue,1.4,[3,3]);
      D.line(ctx,x0,Y(start/2),X(half),Y(start/2),blue,1.4,[3,3]);
      ctx.save();ctx.beginPath();
      for(let i=0;i<=75;i++)ctx[i?"lineTo":"moveTo"](X(i*4),Y(temperature(i*4)-env));
      ctx.setLineDash([4,4]);ctx.strokeStyle=dim;ctx.lineWidth=1.6;ctx.stroke();ctx.restore();
      if(t>0){
        ctx.beginPath();
        for(let i=0;i<=75;i++)ctx[i?"lineTo":"moveTo"](X(t*i/75),Y(temperature(t*i/75)-env));
        ctx.strokeStyle=red;ctx.lineWidth=2.4;ctx.stroke();
      }
      D.disc(ctx,X(half),Y(start/2),4,{fill:blue});
      text("半減 "+PL.fmt(half,1)+" s",x1,81,blue,"right",10.5);
      D.disc(ctx,X(t),Y(diff),5,{fill:red});
      text("t = "+PL.fmt(t,1)+" s",left+14,low-14,ink,"left");
      text("300 s",x1,low-14,dim,"right");
      PL.ui.caption(cv, "冷える速さ ∝ ΔT なので、温度差が小さいほどゆっくり冷えます。");


    }

    const anim = PL.loop(dt => {
      if (dt && t < 300) {
        if(!curve.length)curve.push([0,temperature(0)]);
        t=Math.min(300,t+dt*12);
        curve.push([t,temperature(t)]);
        // 降採樣時不捨棄初溫和剛量到的值。
        if(curve.length>1200)curve=curve.filter((_,i)=>i%2===0||i===curve.length-1);
      }
      show();
    }, 40);
    // 讀數和畫面一起更新：以前讀數只寫在迴圈裡，網站自己量關係時一直讀到舊的，就說散熱快慢和「溫差減半所需時間」沒有關係
    function show() {
      draw();
      const env = sEnv.get(), T = temperature(t);
      rT.set(T, 1);
      rDiff.set(T - env, 1);
      rHalf.set(Math.log(2) / sK.get(), 0);
      const fit = drawCharts();
      rFit.set(fit ? Math.abs(fit.slope).toFixed(4) : "データを集めているところ");
    }

    [sT0, sEnv, sK].forEach(s => s.el.addEventListener("input", reset));
    cv.onResize(draw); rawChart.onResize(drawCharts); logChart.onResize(drawCharts);
    anim.start();
    return {
      stop() { anim.stop(); cv.destroy(); rawChart.destroy(); logChart.destroy(); },
      rerender: show
    };
  }});

  /* ==================================================================
     模組九 · 凸透鏡成像規律（1/q – 1/p 作圖求焦距）
     ================================================================== */
  PL.register("lens-focal-measurement", { build(root) {
    const L = PL.ui.layout(root, { controls: "bottom", chrome: "quiet" });
    const cv = PL.canvas.create(L.canvasWrap,0.5,800,{minH:352});
    const F_TRUE = 0.15;             // 公尺；學生要量出來的焦距

    PL.ui.section(L.controls, "光学台");
    const sU = PL.ui.slider(L.controls, { label: "物体までの距離 p（物体からレンズまで）", min: 0.18, max: 0.80, step: 0.02, value: 0.30, unit: "m", digits: 2 });
    const cErr = PL.ui.checkbox(L.controls, { label: "ピント合わせの誤差を入れる（±2 mm）", checked: true });
    const row = PL.ui.buttonRow(L.controls);
    PL.ui.button(row, "ピントを合わせて記録", () => record(), { primary: true });
    PL.ui.button(row, "データを消す", () => { panel.clear(); refresh(); });
    PL.ui.note(L.controls,
      "物体が焦点に近いほど、像までの距離はぐんと遠くなり、像も大きくなります。だからプロジェクターではスクリーンを遠くに置きます。" +
      "1/p と 1/q をグラフにすると傾き −1 の直線になり、どちらの軸の切片も 1/f です。");

    const rV = PL.ui.readout(L.readouts, { label: "像までの距離 q", unit: "m" });
    const rMag = PL.ui.readout(L.readouts, { label: "倍率 |q/p|" });
    const rF = PL.ui.readout(L.readouts, { label: "求めた焦点距離 f", unit: "m" });
    const rSlope = PL.ui.readout(L.readouts, { label: "直線の傾き（理論 −1）" });

    const panel = fitPanel(root, {
      title: "1/q – 1/p グラフ", xLabel: "1/p (1/m)", yLabel: "1/q (1/m)", xMax: 6, yMax: 6, xTolerance: 0.05,
      cap: "1/p + 1/q = 1/f から 1/q = −1/p + 1/f。傾きは −1 で、縦軸の切片が 1/f のはずです。"
    });

    // 成像公式；對焦誤差加在像距上（實際實驗中就是螢幕位置抓不準）
    function imageDistance(u) {
      const v = 1 / (1 / F_TRUE - 1 / u);
      return cErr.get() ? v + jitter(u * 1000, 0.002) : v;
    }

    // 「對焦並記錄」：先把光屏推回最清晰的位置，再記下這一筆
    function record() { const u = sU.get(); screenM = null; panel.add(1 / u, 1 / imageDistance(u)); draw(); refresh(); }

    function refresh() {
      const u = sU.get(), v = imageDistance(u);
      rV.set(v, 3); rMag.set(Math.abs(v / u), 2);
      const fit = panel.draw([1 / u, 1 / v]);
      if (fit) {
        rSlope.set(fit.slope, 2);
        rF.set(fit.intercept > 0 ? (1 / fit.intercept).toFixed(3) : "データが足りない");
      } else { rSlope.set("—"); rF.set("2 回以上"); }
    }

    /*
     * 動態與操作：
     *  · 光點從燭焰頂端出發，沿三條特徵光線前進（平行光→過 F′、過光心不偏折、過 F→平行射出），
     *    經透鏡後會聚到同一點——像就是光真的匯聚的地方，不是畫上去的。
     *  · 可以抓蠟燭改物距，也可以抓光屏前後移動自己對焦：光屏不在會聚點時，
     *    光點在屏前就交叉（或還沒交會）打在屏上散成一片，像就糊了。
     *    「對焦並記錄」會先把光屏推到最清晰的位置，讀數仍以清晰成像的像距 q 為準。
     */
    const C_PX = 150;                  // 光點速率（px/s），只是讓傳播方向看得見
    let screenM = null;                // 光屏離透鏡的距離（m）；null＝自動對焦在像距上
    let geo = { lensX: 0, scale: 1, W: 0 };
    const gripObj = PL.ui.handle(cv, { slider: sU, label: "ろうそく（物体までの距離 p）", toValue: x => (geo.lensX - x) / geo.scale });
    const gripScr = PL.ui.handle(cv, { label: "スクリーン（前後に動かしてピントを合わせる）",
      onDrag: x => { screenM = PL.clamp((x - geo.lensX) / geo.scale, 0.10, (geo.W - 34 - geo.lensX) / geo.scale); draw(); } });

    function draw() {
      const { ctx, W, H } = cv;
      cv.clear(); D.bg(cv);
      const u = sU.get(), v = imageDistance(u);
      const axisY=H*.471,ideal=1/(1/F_TRUE-1/u);
      const lensX = W * .462;
      const scale = Math.min((lensX-37)/.8, (W-lensX-40)/.905);
      cv.calibrate(scale, "m");   // 可自己量物距與像距，不必只信讀數
      geo = { lensX, scale, W };

      // 光具座：導軌 + 滑座
      const AP = PL.apparatus;
      AP.benchTop(ctx,W,H,axisY+93);
      AP.bench(ctx,lensX-scale*.83,W-23,axisY+62,{pxPerCm:scale/100,cm0:-83});
      D.line(ctx, 24, axisY, W - 24, axisY, PL.theme.pale(0.22), 1, [5, 4]);

      // 透鏡
      AP.carrier(ctx, lensX, axisY + 62, axisY + 62);
      AP.lens(ctx, lensX, axisY, 56, true);
      D.text(ctx,"凸レンズ",lensX,axisY-96,{color:MC(),size:11,weight:"700",align:"center"});

      // 物體：蠟燭（燭焰頂端就是物高）
      const objX=lensX-u*scale;
      const imgX=lensX+ideal*scale;
      const scrX=Math.min(W-34,lensX+(screenM??v)*scale);
      // 將燭台調到令燭焰尖端與光軸的距離足夠小，使大倍率的像仍在紙屏內。
      const objH=Math.min(35,50*u/ideal), base=axisY-objH+42;
      AP.carrier(ctx,objX,axisY+62,base);
      const flame=AP.candle(ctx,objX,base,{h:20,r:6});
      const imgH=objH*ideal/u;
      gripObj.place(objX,axisY+32);
      const blurPx = 84 * Math.abs(scrX - imgX) / Math.max(1, imgX - lensX);
      const sharp = 1 / (1 + blurPx / 5);

      // 三條特徵光線：在透鏡上的入射點，之後都朝像點前進，畫到光屏為止
      const tip=[objX,flame.flameTop], img = [imgX, axisY + imgH];
      // 光線畫到光屏為止；從屏下緣漏過去的光打到導軌就停（不畫進桌子裡）
      const toScreen = p => {
        const k = (scrX - p[0]) / (img[0] - p[0]), y = p[1] + (img[1] - p[1]) * k, floor = axisY + 60;
        if (y <= floor) return [scrX, y];
        const k2 = (floor - p[1]) / (img[1] - p[1]);
        return [p[0] + (img[0] - p[0]) * k2, floor];
      };
      const yF = axisY + objH * F_TRUE / (u - F_TRUE);        // 過 F 的光線打在透鏡上的高度
      const rays = [[tip, [lensX, axisY - objH]], [tip, [lensX, axisY]]];
      if (Math.abs(yF - axisY) < 52) rays.push([tip, [lensX, yF]]);
      const lightCol = PL.theme.isLight() ? "#e39400" : "#fff4c2";
      AP.carrier(ctx,scrX,axisY+62,axisY+62);
      const kS=(scrX-lensX)/(imgX-lensX), fh=PL.clamp(32*ideal/u*kS,8,160);
      const tipY=axisY+imgH*kS,anchor=tipY-(.58*fh+2);
      AP.screen(ctx,scrX,axisY,Math.min(24,Math.max(8,2*(scrX-lensX)-26)),124,p=>AP.projectedFlame(p,scrX,anchor,fh+blurPx*.4,true,sharp));
      rays.forEach((r, i) => {
        const end = toScreen(r[1]), pts = [r[0], r[1], end];
        ctx.save(); ctx.globalAlpha = i === 0 ? 0.85 : 0.5;
        D.line(ctx, r[0][0], r[0][1], r[1][0], r[1][1], i === 0 ? PL.col("warn") : lightCol, 1.2, i === 1 ? [4, 3] : null);
        D.line(ctx, r[1][0], r[1][1], end[0], end[1], i === 0 ? PL.col("warn") : lightCol, 1.2, i === 1 ? [4, 3] : null);
        ctx.restore();
        if(end[0]===scrX)D.disc(ctx,scrX,end[1],2.8,{fill:"#cf792c"});
        PL.motion.flow(ctx, pts, anim.t * C_PX, { gap: 20, r: 2.3, color: lightCol, glow: 6 });
      });

      // 焦點標示往上引，避免被燭座或近距的光屏遮住。光線按理想薄透鏡追跡，±2 mm 只移動實際光屏。
      for(const side of [-1,1]){
        const fx=lensX+side*F_TRUE*scale;
        D.disc(ctx,fx,axisY,3,{fill:PL.col("warn")});
        D.line(ctx,fx,axisY-4,fx,axisY-68,PL.col("warn"),1.1,[3,4]);
        D.text(ctx,side<0?"F":"F′",fx,axisY-75,{color:PL.col("warn"),size:11,weight:"700",align:"center"});
      }
      cv.state={u,v,ideal,lensX,scrX,scale,sharp,kS,records:panel.records};
      gripScr.place(scrX,axisY-34);
      const txt=(str,x,y,color=PL.col("text"))=>D.text(ctx,str,x,y,{weight:"700",color,size:12,align:"center"});
      const focus=sharp>.8;
      txt(focus?"鮮明な倒立像":"スクリーンを動かして合わせる",W*.21,29,PL.col(focus?"ok":"warn"));
      txt("スクリーンまで "+(kS*ideal).toFixed(3)+" m",W*.741,29);
      // 同一把尺比較物距和像距。移動光屏時，刻度上明示屏距與聚焦位置之差。
      const ay=axisY+111, ac=PL.col("accent-2"),bc=PL.col("warn");
      for(const [x,y,col] of [[objX,lensX,ac],[lensX,lensX+v*scale,bc]]){
        D.arrow(ctx,x,ay,y,ay,{color:col,width:1.9,head:6});
        D.line(ctx,x,ay-6,x,ay+6,col,1.8);
      }
      D.line(ctx,scrX,axisY+91,scrX,ay+5,PL.col(focus?"ok":"danger"),2);
      txt("p = "+u.toFixed(2)+" m",W*.25,H-23,ac);
      txt("q = "+v.toFixed(3)+" m",W*.75,H-23,bc);
    }
    const anim = PL.loop(() => draw(), 30);
    sU.el.addEventListener("input", () => { screenM = null; draw(); refresh(); });
    cErr.el.addEventListener("change", () => { draw(); refresh(); });
    cv.onResize(() => draw()); panel.chart.onResize(refresh);
    refresh(); anim.start();
    return { stop() { anim.stop(); cv.destroy(); panel.chart.destroy(); }, rerender() { draw(); refresh(); } };
  }});

  /* ==================================================================
     模組八 · 共鳴管測聲速
     ================================================================== */
  PL.register("resonance-tube-sound-speed", { build(root) {
    const L = PL.ui.layout(root, { controls: "bottom", chrome: "quiet" });
    const cv = PL.canvas.create(L.canvasWrap, 0.62, 780, {minH:416});
    const V_TRUE = 343;              // 約 20 °C 空氣中的聲速
    const TUBE_R = 0.02;             // 管半徑，用於端點修正
    let t = 0, rejected = false;

    PL.ui.section(L.controls, "音さと水位");
    const sF = PL.ui.slider(L.controls, { label: "音さの振動数 f", min: 256, max: 1024, step: 32, value: 512, unit: "Hz", digits: 0 });
    const sLen = PL.ui.slider(L.controls, { label: "空気の柱の長さ L（水位を調節）", min: 0.05, max: 0.60, step: 0.005, value: 0.16, unit: "m", digits: 3 });
    const row = PL.ui.buttonRow(L.controls);
    PL.ui.button(row, "1 回目の共鳴の位置を自動で探す", () => { rejected=false; sLen.set(firstResonance()); refresh(); }, { primary: true });
    PL.ui.button(row, "この共鳴の位置を記録", () => record());
    PL.ui.button(row, "データを消す", () => { rejected=false; panel.clear(); refresh(); });
    PL.ui.note(L.controls,
      "水位をゆっくり変えていき、音がいちばん大きい位置が共鳴の位置です。5 種類の音さでそれぞれ記録すると、" +
      "L と 1/f は直線になり、傾きを 4 倍したものが音の速さです。進んでいく音波を実際に追いかけなくても求められます。");

    // 把手抓管內水面：上下拖就是升降水位、改變空氣柱長度
    let rq = { top: 0, k: 1 };
    const grip = PL.ui.handle(cv, { slider:sLen,vertical:true,label:"水位（上下に引いて空気の柱の長さを変える）", toValue: (x, y) => (y - rq.top) / rq.k });
    // 右下方讓學生在 8 cm 視窗裡比較相鄰的 5 mm 刻度。拖曳中不滑動尺，放手後才重新置中。
    let fine={x:0,w:1,start:.12,hold:false};
    const vernier=PL.ui.handle(cv,{slider:sLen,label:"拡大目盛り（左右に引いて気柱の長さを微調整）",
      toValue:x=>fine.start+.08*PL.clamp((x-fine.x)/fine.w,0,1),
      onGrab(){fine.hold=true;},onRelease(){fine.hold=false;draw();}});
    const rLoud = PL.ui.readout(L.readouts, { label: "共鳴の強さ", unit: "%" });
    const rFirst = PL.ui.readout(L.readouts, { label: "理論上の 1 回目の共鳴の長さ", unit: "m" });
    const rSlope = PL.ui.readout(L.readouts, { label: "L–1/f の傾き", unit: "m·Hz" });
    const rV = PL.ui.readout(L.readouts, { label: "求めた音の速さ v = 4×傾き", unit: "m/s" });

    const panel = fitPanel(root, {
      title: "L – 1/f グラフ", xLabel: "1/f (s)", yLabel: "L (m)", xMax: 0.004, yMax: 0.4, xTolerance: 1e-5,
      cap: "一端が開いた空気の柱の 1 回目の共鳴は L + 0.6r = v/(4f) なので、L と 1/f は直線になり、傾き = v/4 です。"
    });

    // 第一共鳴（基音）所需的空氣柱長度，含端點修正
    const firstResonance = () => V_TRUE / (4 * sF.get()) - 0.6 * TUBE_R;

    // 距離共鳴點越近，聲音越大；用高斯型描述共鳴峰
    function loudness() {
      const d = sLen.get() - firstResonance();
      return Math.exp(-Math.pow(d / 0.012, 2));
    }

    function record() {
      const f = sF.get();
      // 用「耳朵判斷最大聲」的位置，本身就有幾 mm 的不確定度
      rejected = loudness() < .75;
      if (!rejected) panel.add(1 / f, sLen.get());
      refresh();
    }

    function refresh() {
      rLoud.set(Math.round(loudness() * 100), 0);
      // Tenths of a millimetre keep 256 and 512 Hz consistent when
      // subtracting two near lengths to infer the small end correction.
      rFirst.set(firstResonance(), 4);
      const fit = panel.draw([1 / sF.get(), sLen.get()]);
      if (fit && fit.slope > 0) {
        rSlope.set(fit.slope, 1);
        rV.set(4 * fit.slope, 1);
      } else { rSlope.set("—"); rV.set("2 回以上"); }
    }

    function draw() {
      const { ctx, W, H } = cv;
      cv.clear(); D.bg(cv);
      const f = sF.get(), Lm = sLen.get(), loud = loudness();
      const small = W < 600, tubeX = small ? Math.min(W*.202,94) : W*.265, tubeW = small?38:W<500?48:66;
      const top = 68, bottom = H - 29, span = bottom - top;      // 管口上面要放得下整支音叉
      const scale = span / 0.62;                        // 0.62 m 對應整支管子
      cv.calibrate(scale, "m");   // 可自己量空氣柱長度，對照理論共鳴長
      const waterY = top + Lm * scale;

      // 管壁與水柱：鐵架夾住的玻璃共鳴管，管內水位可以上下調
      const AP = PL.apparatus;
      AP.labRoom(ctx, W, H, bottom + 20, {});
      AP.standRod(ctx, tubeX - 60, bottom + 20, top - 10);
      AP.clampHead(ctx, tubeX - 60, top + 40, 62, 0);
      AP.clampHead(ctx, tubeX - 60, bottom - 28, 62, 0);
      AP.glassTube(ctx, tubeX + tubeW / 2, top, bottom, tubeW, waterY);
      AP.steel(ctx,tubeX-63,top-39,6,34);
      AP.steel(ctx,tubeX-60,top-39,60+tubeW/2,5);
      for(let i=0;i<=60;i++){
        const yy = top + scale*i/100;
        D.line(ctx,tubeX+tubeW-1,yy,tubeX+tubeW-(i%10?4:10),yy,PL.theme.pale(.7),1);
        if(i%10===0) D.text(ctx,String(i),tubeX+tubeW+12,yy+3,{size:10,align:"center",color:PL.col("text-dim")});
      }
      D.text(ctx,"cm",tubeX+tubeW+12,top-12,{align:"center",size:10});
      rq = { top, k: scale }; grip.place(tubeX + tubeW / 2, waterY);
      // 水位很高（管子很短）時，三個字擠在一起會換位置：腹點寫到管口上緣，節點和水位往下排
      const shortTube = waterY - top < 34;
      D.text(ctx, "水位", tubeX + tubeW + 28, waterY + (shortTube ? 18 : 4), { color: PL.col("accent-2"), size: 11 });

      // 空氣柱長度標示
      D.arrow(ctx, tubeX - 20, top, tubeX - 20, waterY, { color: PL.col("accent-2"), width: 1.5, head: 7 });
      const meterX=small?12:tubeX-74, meterY=small?17:(top+waterY)/2;
      D.text(ctx, "L = " + Lm.toFixed(3) + " m",meterX,meterY,
        {color: PL.col("accent-2"),size:11.5,weight:"700",align:small?"left":"right"});

      // 管內駐波：開口是腹點、水面是節點
      ctx.save();
      ctx.strokeStyle = MC(); ctx.lineWidth = 2; ctx.globalAlpha = 0.35 + loud * 0.65;
      ctx.beginPath();
      const amp = (tubeW / 2 - 8) * (0.35 + loud * 0.65) * Math.cos(TAU * f * t/256);
      for (let y = top; y <= waterY; y += 2) {
        const phase = (waterY - y) / (waterY - top) * (Math.PI / 2);
        const x = tubeX + tubeW / 2 + Math.sin(phase) * amp;
        y === top ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.globalAlpha = 1; ctx.restore();
      D.text(ctx, "腹", tubeX + tubeW + 28, top + (shortTube ? 0 : 12), { color: MC(), size: 10 });
      D.text(ctx, "節", tubeX + tubeW + 28, waterY + (shortTube ? 4 : -8), { color: MC(), size: 10 });

      // 音叉：振動幅度固定，聲音大小由共鳴決定
      const forkX = tubeX + tubeW / 2, forkY = top - 22;
      const wob = Math.sin(TAU * f * t/256) * 1.5;
      cv.state = { wob, loud, t, amp, records: panel.records };
      AP.tuningFork(ctx, forkX + wob, forkY + 12, 36);
      D.text(ctx, f + " Hz", forkX + 24, forkY - 8, { color: PL.col("text-dim"), size: 11 });

      // 音量計：共鳴時衝到滿格，是最直觀的「找到了」訊號
      const mW = Math.min(Math.max(154,.39*W),W-tubeX-tubeW-98),mX=W-mW-19,mY=43,mH=15;
      AP.infoCard(ctx, mX - 12, mY - 28, mW + 24, 100);
      D.text(ctx, "第1共鳴の応答", mX, mY - 10, { color: PL.col("text-dim"), size: 11 });
      D.text(ctx,Math.round(loud*100)+" %",mX+mW,mY-10,{align:"right",size:12,color:PL.col("text"),weight:"700"});
      D.rect(ctx, mX, mY, mW, mH, { fill: PL.theme.pale(0.10), stroke: PL.theme.pale(0.22), r: 8 });
      const barColor = loud > 0.85 ? PL.col("ok") : (loud > 0.4 ? PL.col("warn") : PL.col("text-faint"));
      D.rect(ctx, mX + 2, mY + 2, (mW - 4) * loud, mH - 4, { fill: barColor, r: 6 });
      D.text(ctx, loud >= .75 ? "第1ピーク付近" : "第1ピークに合わせて記録",
        mX,mY+36,{color:barColor,size:11.5,weight:"700",maxWidth:mW+4});
      D.text(ctx, (mW<200?"L₁ = ":"理論上の共鳴の長さ ") + firstResonance().toFixed(4) + " m", mX, mY + 58, { color: PL.col("text-dim"), size: 11 });
      const chartH=bottom-248;
      if(chartH>=65){
        AP.infoCard(ctx,mX-12,123,mW+24,chartH);
        const gy=bottom-153,gx=z=>mX+z/.6*mW,h=chartH-48;
        fine.x=mX;fine.w=mW;
        if(!fine.hold)fine.start=PL.clamp(Math.round((Lm-.04)*50)/50,.05,.52);
        D.rect(ctx,gx(fine.start),gy-h,gx(.08)-gx(0),h,{fill:PL.theme.pale(.102)});
        D.line(ctx,mX,gy,mX+mW,gy,PL.col("text-faint"));
        ctx.save();ctx.beginPath();ctx.strokeStyle=MC();ctx.lineWidth=2;
        for(let j=0;j<=240;j++){
          const z=j/400;
          ctx.lineTo(gx(z),gy-h*Math.exp(-((z-firstResonance())**2)/.012**2));
        }
        ctx.stroke();ctx.restore();
        D.line(ctx,gx(Lm),gy-h,gx(Lm),gy,barColor,1.4,[3,3]);
        D.disc(ctx,gx(Lm),gy-loud*h,4.3,{fill:barColor,stroke:"#fff"});
        D.text(ctx,"0",mX,gy+16,{size:11});
        D.text(ctx,"L (m)",mX+mW/2,gy+16,{size:11,align:"center"});
        D.text(ctx,"0.6",mX+mW,gy+16,{size:11,align:"right"});
      }
      const y=bottom-56;
      AP.infoCard(ctx,mX-12,y-57,mW+24,111);
      D.text(ctx,"微調整 5 mm",mX,y-35,{size:11,weight:"700",color:PL.col("text-dim")});
      D.text(ctx,Math.round(Lm*1000)+" mm",mX+mW,y-35,{size:12,align:"right",color:PL.col("accent-2"),weight:"700"});
      for(let j=0;j<=16;j++){
        const x=mX+mW*j/16,z=fine.start+.005*j;
        const a=Math.exp(-(((z-firstResonance())/.012)**2));
        D.line(ctx,x,y+13,x,y+13-a*31,MC(),Math.min(6,mW/22));
        D.line(ctx,x,y+14,x,y+(j%4?18:23),PL.col("text-dim"),1);
      }
      D.line(ctx,mX,y+13,mX+mW,y+13,PL.col("text-dim"),1.4);
      const dotX=mX+(Lm-fine.start)*mW/.08;
      D.line(ctx,dotX,y-21,dotX,y+16,PL.col("accent-2"),1.7);
      D.disc(ctx,dotX,y-2,5,{fill:PL.col("accent-2"),stroke:"#fff"});
      vernier.place(dotX,y-2);
      for(const j of [0,.5,1])D.text(ctx,String(Math.round((fine.start+.08*j)*1000)),mX+mW*j,y+42,{size:11,align:"center"});
      if(rejected) D.text(ctx,"第1ピークから離れているため記録されません",W-10,H-9,{align:"right",size:11,color:PL.col("danger"),weight:"700"});
    }

    const anim = PL.loop(dt => { if (dt) t += dt; draw(); }, 45);
    [sF, sLen].forEach(s => s.el.addEventListener("input", () => { rejected=false; refresh(); }));
    cv.onResize(draw); panel.chart.onResize(refresh);
    refresh(); anim.start();
    return { stop() { anim.stop(); cv.destroy(); panel.chart.destroy(); }, rerender() { draw(); refresh(); },
      teacherFrame() {
        // Locate the nearest reachable mark without pretending to have
        // measured it or copying the calculated value into the data table.
        rejected=false; t=0; anim.reset();
        sLen.set(Math.round(firstResonance()*200)/200);
        draw(); refresh();
      },
      exploreReadings() { return [["気柱の目盛り L",sLen.get().toFixed(3)+" m"]]; }
    };
  }});

})();
