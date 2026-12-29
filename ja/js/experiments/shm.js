/* 模組六 · 簡諧運動 */
(function () {
  "use strict";
  const PL = window.PhysicsLab, D = PL.draw, TAU = PL.TAU;
  const MC = () => PL.col("m-color", "#4fc3f7");
  // 四分之一週期的整數倍，正弦或餘弦應恰為零。清除 π 換算的浮點尾差，讀數和立體場景才會一致。
  const cleanTrig = v => Math.abs(v) < 8 * Number.EPSILON ? 0 : v;
  // 每次點選才依目前的參數換算相位與秒數，換過擺長或彈簧後仍能精確停在端點。
  function phaseMoments(items, seek) {
    return items.map(([fraction, label, note]) => ({ label, note, apply() { seek(fraction); } }));
  }

  /* 彈簧振子 */
  PL.register("spring", { build(root) {
    const L = PL.ui.layout(root, { chrome: "quiet", instrument: false });
    const cv = PL.canvas.create(L.canvasWrap,.62,780,{minH:314});
    // ph 是累加的相位（ω 每格積分）：播放中改 m 或 k，振子從當下的相位接著振，不會瞬間跳位置
    let t = 0, ph = 0, hist = [], prevX = null, prevCross = null, crossGaps = [];
    const resetHist = () => { hist = []; prevX = null; prevCross = null; crossGaps = []; };
    const sM = PL.ui.slider(L.controls, { label: "質量 m", min: 0.5, max: 6, step: 0.5, value: 2, unit: "kg", digits: 1, onInput: resetHist,
      onReset: () => { t = ph = 0; resetHist(); } });
    const sK = PL.ui.slider(L.controls, { label: "ばね定数 k", min: 5, max: 60, step: 1, value: 20, unit: "N/m", digits: 0, onInput: resetHist });
    const sA = PL.ui.slider(L.controls, { label: "振幅 A", min: 0.5, max: 2.5, step: 0.1, value: 1.6, unit: "m", digits: 1, onInput: resetHist });
    const row = PL.ui.buttonRow(L.controls);
    /* 播放／暫停由引擎的傳輸列統一提供（還附單步與速度），實驗不再自備，避免兩個開關互相打架。 */
    const rT = PL.ui.readout(L.readouts, { label: "周期 T", unit: "s" });
    const rTm = PL.ui.readout(L.readouts, { label: "測った周期（0 を通る時刻で測定）", unit: "s" });
    const rX = PL.ui.readout(L.readouts, { label: "変位 x", unit: "m" });
    const rV = PL.ui.readout(L.readouts, { label: "速さ v", unit: "m/s" });
    const rA = PL.ui.readout(L.readouts, { label: "加速度 a", unit: "m/s²" });
    const rF = PL.ui.readout(L.readouts, { label: "復元力 F", unit: "N" });
    // 抓滑車左右拉開：離平衡多遠就是振幅 A，放手從靜止開始振（相位 0 或 π 看拉向哪邊）
    let grabbed = false, geo = null;
    const grip = PL.ui.handle(cv, { slider: sA, label: "台車（左右に引いて振幅を決め、はなすと振動する）",
      toValue: px => {
        const d = (px - geo.eqX) / geo.sc; ph = d < 0 ? Math.PI : 0;
        t = ph / Math.sqrt(sK.get() / sM.get()); anim.seek(t);
        if (!anim.running) setTimeout(draw);
        return Math.abs(d);
      },
      onGrab: () => { grabbed = true; resetHist(); }, onRelease: () => { grabbed = false; resetHist(); anim.seek(t); if (!anim.running) anim.start(); } });
    function draw() {
      const { ctx, W, H } = cv; cv.clear(); D.bg(cv);
      const m = sM.get(), k = sK.get(), A = sA.get(), w = Math.sqrt(k / m);
      const x = A * cleanTrig(Math.cos(ph)), v = -A * w * cleanTrig(Math.sin(ph)), a = -w * w * x, F = -k * x;
      const AP = PL.apparatus;
      // 幾何：牆在左，滑軌貫穿全場，平衡點讓最大振幅的滑塊兩端都撞不到牆
      const wallX = 34, cartW=43+2*m, ay = 66, railY = ay + 27;
      const sc=(W-190)/5;   // 位移滿檔 5 m
      const eqX = 119+2.5*sc;
      cv.calibrate(sc, "m");      // 尺可直接量振幅與位移
      const mx = eqX + x * sc;
      geo = { eqX, sc };

      // 場景：上半是實驗桌上的彈簧振子，下半是圖表
      AP.labStrip(ctx, W, 150, railY + 8, {});
      // 滑軌與牆面固定柱（含掛簧螺栓座）
      AP.steel(ctx,wallX-10,railY,W-wallX-5,8,4);
      const post = AP.wallPost(ctx, wallX - 4, railY - 1, ay - 32, ay);
      // 平衡位置用主題藍強調（liziwuli 同款語彙）；±A 跟著 A 滑桿伸縮
      const dash = [4, 4];
      D.line(ctx, eqX, ay - 52, eqX, railY + 14, "rgba(110,180,255,0.55)", 1.2, dash);
      D.line(ctx, eqX - A * sc, ay - 46, eqX - A * sc, railY + 8, "rgba(255,255,255,0.13)", 1, dash);
      D.line(ctx, eqX + A * sc, ay - 46, eqX + A * sc, railY + 8, "rgba(255,255,255,0.13)", 1, dash);
      // 端點接近平衡位置時，以引線保留兩端真實位置。
      const offset=Math.max(A*sc,W<535?54:49);
      if(offset>A*sc)for(const dir of [-1,1])
        D.line(ctx,eqX+dir*A*sc,ay-37,eqX+dir*offset,ay-46,PL.theme.pale(.55),1);
      D.text(ctx, "−A", eqX-offset,ay-48,{color:PL.col("text-dim"),size:11,align:"center"});
      D.text(ctx, "+A", eqX+offset,ay-48,{color:PL.col("text-dim"),size:11,align:"center"});
      D.text(ctx, "つり合いの位置",eqX,ay-48, { color: "rgba(140,196,255,0.9)", size: 10.5, align: "center" });

      // 彈簧（端圈套進牆上螺栓、勾進車側眼環）與滑塊
      D.spring(ctx, post.x, ay, mx - cartW / 2 - 1, ay, 9+Math.round(6*(60-k)/55),11,MC());
      AP.cart(ctx,mx,railY,cartW,34);
      D.text(ctx,m+" kg",mx,ay+6,{size:10,color:"#1f3046",align:"center",weight:"700"});
      for(const j of [-1,1])AP.brassDisc(ctx,eqX+j*A*sc,railY+5,4);
      grip.place(mx, railY - 17);

      // 力與速度箭頭：以「目前設定的最大值」歸一，長度在情況之間可比較
      const fLen = A > 0 ? (F / (k * A)) * 62 : 0, vLen = A * w > 0 ? (v / (A * w)) * 62 : 0;
      cv.state = { x, fLen, vLen };
      if (Math.abs(fLen) > 3) D.arrow(ctx, mx, ay - 25, mx + fLen, ay - 25, { color: PL.col("ok"), width: 2.4, label: "F", lsize: 11 });
      if (Math.abs(vLen) > 3) D.arrow(ctx, mx, railY + 16, mx + vLen, railY + 16, { color: PL.col("accent-3"), width: 2.4, label: "v", lsize: 11 });
      // 位移標註：從平衡位置量到現在位置
      if (Math.abs(mx - eqX) > 5) {
        const by2 = railY + 30;
        D.line(ctx, eqX, by2, mx, by2, PL.theme.pale(0.4), 1.2);
        D.line(ctx, eqX, by2 - 4, eqX, by2 + 4, PL.theme.pale(0.4), 1.2);
        D.line(ctx, mx, by2 - 4, mx, by2 + 4, PL.theme.pale(0.4), 1.2);
        D.text(ctx, "x = " + PL.fmt(x, 2) + " m", (eqX + mx) / 2, by2 + 14, { color: PL.theme.pale(0.75), size: 10.5, align: "center" });
      }

      // x–t、v÷ω–t、a÷ω²–t 三線同軸：除以 ω、ω² 後三條振幅都是 A，相位關係直接可讀
      const bx = 40, by = 166, bw = W - 80, bh = H - by - 24, Tw = TAU / w;
      const g = PL.graph(cv, { x: bx, y: by, w: bw, h: bh }, { x0: Math.max(0, t - Tw), x1: Math.max(Tw, t), y0: -A * 1.15, y1: A * 1.15 });      // 第一個週期從左邊畫起，之後整個窗往前捲
      g.frame({ xlabel: "t (s)" }); g.grid(4, 2);
      // 圖例與曲線現在位置共用形狀，投影時也能不靠顏色辨認。
      const legendX = W / 2 - 115, ly = by - 12;
      D.rect(ctx, legendX - 10, ly - 9, 242, 19, { fill: PL.col("sim-bg-1"), r: 5 });
      D.text(ctx, "破線は予測", legendX + 151, ly + 4, { size: 11, color: PL.col("text-dim") });
      for (const [offset, color, name, dx, dash] of [[0, MC(), "x", 4, [3,4]], [Math.PI/2, PL.col("accent-3"), "v/ω", 40, [1,4]], [Math.PI, PL.col("warn"), "a/ω²", 92, [7,4]]]) {
        const mark = (x, y) => {
          if (offset === 0) D.disc(ctx, x, y, 3.8, { fill: color });
          else if (offset === Math.PI) AP.poly(ctx, [{ x, y: y-5 }, { x: x-4.5, y: y+3.5 }, { x: x+4.5, y: y+3.5 }], color);
          else D.rect(ctx, x - 3.5, y - 3.5, 7, 7, { fill: color });
        };
        mark(legendX + dx, ly);
        D.text(ctx, name, legendX + dx + 9, ly + 4, { size: 11.5, weight: "700", color });
        g.fn(u => A * Math.cos(ph + offset + w * (u - t)), { color, dash, width: 1.4 });
        mark(g.X(t), g.Y(A * cleanTrig(Math.cos(ph + offset))));
      }
      const win = hist.filter(h => h[0] >= t - Tw);
      const xs = win.map(h => [h[0], h[1]]);
      const vs = win.map(h => [h[0], h[2] / w]);
      const as = win.map(h => [h[0], h[3] / (w * w)]);
      if (xs.length > 1) g.curve(as, { color: PL.col("warn"), width: 1.8 });
      if (xs.length > 1) g.curve(vs, { color: PL.col("accent-3"), width: 1.6 });
      if (xs.length > 1) g.curve(xs, { color: MC(), width: 2.2 });
      g.vline(t,{color:PL.theme.pale(.42),width:1.2});
      rT.set(TAU / w, 2); rX.set(x, 2); rV.set(v, 2); rA.set(a, 2); rF.set(F, 2);
      // 實測週期：往上過零的間隔平均；至少兩個間隔才顯示，避免開場誤導
      if (crossGaps.length >= 2) {
        const avg = crossGaps.reduce((s, gap) => s + gap, 0) / crossGaps.length;
        rTm.set(avg, 2);
      } else rTm.set("測定中…");
    }
    const anim = PL.loop(dt => {
      if (dt && !grabbed) {
        const m = sM.get(), k = sK.get(), A = sA.get(), w = Math.sqrt(k / m);
        // 快轉仍每週期取樣至少 48 次。在相鄰位移之間插值，避免把過零時刻延到下一幀。
        const n = Math.ceil(48 * w * dt / TAU), d = dt / n;
        for (let i = 0; i < n; i++) {
          ph += w * d; t += d;
          const xn = A * cleanTrig(Math.cos(ph));
          if (prevX !== null && prevX < 0 && xn >= 0) {
            const cross = t - d * xn / (xn - prevX);
            if (prevCross !== null) {
              crossGaps.push(cross - prevCross);
              if (crossGaps.length > 4) crossGaps.shift();
            }
            prevCross = cross;
          }
          prevX = xn;
          hist.push([t, xn, -A * w * cleanTrig(Math.sin(ph)), -w * w * xn]);
        }
        if (hist.length > 900) hist.splice(0, hist.length - 900);
      }
      draw();
    });
    const moments = phaseMoments([
      [0, "右端", "速度はゼロですが、左向きの復元力は最大です。放すと台車はどちらへ進みますか？"],
      [0.25, "中央を左へ", "ばねが自然長に戻り、復元力はゼロです。台車は左向きに進み、速さは最大です。"],
      [0.5, "左端", "変位は負で、復元力は右向きです。グラフで変位と加速度の符号を見比べてください。"],
      [0.75, "中央を右へ", "同じ変位ゼロでも、今度は速度が正です。位置だけで進む向きは分かりますか？"],
      [1, "1 周期", "台車が右端に戻り、位置も速度も初めと同じになります。"]
    ], fraction => {
      anim.stop(); resetHist();
      const w = Math.sqrt(sK.get() / sM.get()), A = sA.get();
      ph = fraction * TAU; t = ph / w;
      // 用相同的解析式補回曲線，不把跳轉當成實際量到的過零事件。
      const n = Math.round(fraction * 120);
      for (let i = 0; i <= n; i++) {
        const angle = n ? ph * i / n : 0, x = A * cleanTrig(Math.cos(angle));
        hist.push([angle / w, x, -A * w * cleanTrig(Math.sin(angle)), -w * w * x]);
      }
      prevX = hist[n][1];
      anim.seek(t); draw();
    });
    cv.onResize(draw); anim.start();
    return { moments, stop() { anim.stop(); cv.destroy(); }, rerender: draw };
  }});

  /* 單擺 */
  // Three photo-gate timestamps. Test every zero crossed by the simulation
  // clock, even if a fast replay skips the exact frame of a crossing.
  function pendulumTimer(parent,now,play){
    const card=PL.el("section","gate-log",parent);
    const head=PL.el("div","gate-log-head",card);
    PL.el("strong",null,head).textContent="フォトゲート";
    const action=PL.el("button","sim-command",head);
    action.type="button";action.textContent="通過を3回記録";
    const row=PL.el("div","gate-stamps",card);row.hidden=true;
    const keys=Array.from({length:3},(_,i)=>{
      const b=PL.el("button",null,row);b.type="button";
      const name=PL.el("span",null,b),time=PL.el("b",null,b);
      b.onclick=()=>pick(i);
      return {b,name,time};
    });
    const msg=PL.el("p",null,card);msg.setAttribute("role","status");
    const idle="最下点を通るどの2回の時間差が1周期ですか？";
    let start=null,events=[],pair=[],setup="";
    msg.textContent=idle;
    function paint(){
      row.hidden=start==null&&!events.length;
      keys.forEach(({b,name,time},i)=>{
        const e=events[i];
        name.textContent=(i+1)+" · "+(e?e.left?"← 左へ":"右へ →":"待機中");
        time.textContent=e?e.sec.toFixed(3)+" s":"—";
        b.disabled=!e;
        b.setAttribute("aria-pressed",String(pair.includes(i)));
      });
      action.textContent=start!=null?"計測を中止":events.length?"再計測":"通過を3回記録";
      if(pair.length===2){
        const [a,b]=pair.map(i=>events[i]);
        msg.textContent="Δt = "+Math.abs(a.sec-b.sec).toFixed(3)+" s · "+
          (a.left===b.left?"同じ向きです。おもりが1往復しました。":"逆向きです。半周期だけ経過しました。");
      }else if(pair.length)msg.textContent="もう1回の通過を選び、時間差を測ります。";
      else if(start!=null)msg.textContent="計測開始を0秒として、おもりの中心が最下点を通過する時刻と向きを記録します。";
      else if(events.length)msg.textContent="通過を2回選び、時間差と向きを比べます。";
      else msg.textContent=idle;
    }
    function pick(i){
      if(!events[i])return;
      if(pair.includes(i))pair=pair.filter(q=>q!==i);
      else pair=[...pair.slice(-1),i];
      paint();
      msg.scrollIntoView?.({block:"nearest"});
    }
    function reset(){
      if(start==null&&!events.length)return;
      events=[];pair=[];start=null;paint();
    }
    action.onclick=()=>{
      if(start!=null){reset();return;}
      start=now();events=[];pair=[];paint();play();
      card.scrollIntoView?.({block:"nearest"});
    };
    return {
      reset,
      setup(key){
        if(!PL.probing&&setup!==key){setup=key;reset();}
      },
      tick(t0,t1,period){
        if(start==null||PL.probing)return;
        const half=period/2;
        let n=Math.floor(t0/half-.5+1e-10)+1;
        while((n+.5)*half<=t1+1e-10&&start!=null){
          // Model a 1 ms counter. Subtraction uses the same ticks that
          // students transcribe, without hidden sub-millisecond precision.
          events.push({sec:Math.round(((n+.5)*half-start)*1000)/1000,left:n%2===0});
          if(events.length===3)start=null;
          paint();n++;
        }
      }
    };
  }

  PL.register("pendulum", { build(root) {
    const L = PL.ui.layout(root, { chrome: "quiet", instrument: false });
    const cv = PL.canvas.create(L.canvasWrap, 0.72, undefined, { minH: 305 });
    let t = 0;
    const gate=pendulumTimer(L.readoutPanel,()=>t,()=>anim.start());
    const sL = PL.ui.slider(L.controls, { label: "糸の長さ L", min: 0.25, max: 4, step: 0.01, value: 2, unit: "m", digits: 2, onReset: () => { t = 0; gate.reset(); } });
    const sG = PL.ui.slider(L.controls, { label: "重力 g", min: 1.6, max: 20, step: 0.1, value: 9.8, unit: "m/s²", digits: 1 });
    const sTh = PL.ui.slider(L.controls, { label: "はじめの角度 θ₀", min: 2, max: 18, step: 1, value: 8, unit: "°", digits: 0 });
    const rT = PL.ui.readout(L.readouts, { label: "周期 T", unit: "s" });
    const rTh = PL.ui.readout(L.readouts, { label: "いまの角度", unit: "°" });
    PL.ui.note(L.controls, "振れが小さいとき、周期は振り子の長さと重力だけで決まり、おもりの質量や振幅には関係しません。おもりを直接引いてはなすこともできます。");
    // 抓擺錘繞懸點拉開 → 初始角 θ₀；拉住時時間停住，放手從該側靜止開始擺
    let grabbed = false, piv = null, magnified = null;
    const makeGrip = (label, origin) => PL.ui.handle(cv, { slider: sTh, label,
      toValue: (x, y) => {
        const center=origin();
        gate.reset();
        const a = Math.atan2(x - center.x, y - center.y);
        t = a < 0 ? Math.PI / Math.sqrt(sG.get() / sL.get()) : 0;
        anim.seek(t);
        if (!anim.running) setTimeout(draw);
        return Math.abs(a) * 180 / Math.PI;
      },
      onGrab: () => { grabbed = true; }, onRelease: () => { grabbed = false; anim.seek(t); if (!anim.running) anim.start(); } });
    const grip = makeGrip("おもり（角度をつけて引き、はなすと振れる）",()=>piv);
    const fine = makeGrip("拡大したおもり（引いて角度を調節）",()=>magnified||piv);
    function draw() {
      const { ctx, W, H } = cv; cv.clear(); D.bg(cv);
      const Lm = sL.get(), g = sG.get(), th0 = sTh.get() * Math.PI / 180, w = Math.sqrt(g / Lm);
      const th = th0 * cleanTrig(Math.cos(w * t));
      gate.setup([Lm,g,th0].join("/"));
      const halfTurns=w*t/Math.PI;
      const gatePulse=Math.abs(halfTurns-Math.floor(halfTurns)-.5)<Math.min(.12,.05*w/Math.PI);
      const A = PL.apparatus;
      const ink=PL.col("text"), cyan=PL.col("accent-2"), brass=PL.col("warn");
      const px=W*.385, py=39, base=H-24, standX=Math.max(48,px-W*.248);
      const length=Math.min(base-py-79,W*.505), Lpx=length*Lm/4;
      const r=Math.min(17,Math.max(4.5,Math.min(Lpx*.33,6+Lpx*.051)));
      const point=(a,d)=>[px+d*Math.sin(a),py+d*Math.cos(a)];
      const [bx,by]=point(th,Lpx);
      A.benchTop(ctx,W,H,base);
      A.standRod(ctx,standX,base+2,py-21);
      A.crossArm(ctx,standX,py-6,px);
      // A fixed scale makes a change of length visible. The arc ends where the bob turns.
      cv.calibrate(length/4,"m");
      for(let n=1;n<=8;n++){
        const y=py+n*length/8;
        D.line(ctx,standX+6,y,standX+(n%2?12:17),y,ink,1.3);
        if(n%2===0)D.text(ctx,n/2+" m",standX-12,y+4,{color:ink,size:10.5,align:"right",weight:"650"});
      }
      D.line(ctx,standX+6,py,standX+17,py,ink,1.4);
      D.line(ctx,standX+8,py+Lpx,px,py+Lpx,cyan,1.1,[3,4]);
      D.rect(ctx,standX-7,py+Lpx-2,18,4,{fill:cyan,r:2});
      if(gatePulse)D.disc(ctx,standX,py+Lpx,5,{fill:"#6efc97",stroke:"#1b472d",width:1.5});
      D.line(ctx,px,py,px,py+Lpx+8,PL.theme.pale(.46),1.3,[3,4]);
      for (const a of [-th0,th0]){
        const [x,y]=point(a,Lpx);
        D.line(ctx,px,py,x,y,PL.theme.pale(.33),1.15,[2,5]);
        D.ring(ctx,x,y,r,PL.theme.pale(.35),1.35);
      }
      ctx.save();ctx.strokeStyle=cyan;ctx.lineWidth=2.8;ctx.beginPath();
      ctx.arc(px,py,Lpx,Math.PI/2-th0,Math.PI/2+th0);ctx.stroke();ctx.restore();
      // 以實際時間回推最近 1/8 週期。過中線時，短弧和殘影在入射側，速度箭頭在另一側。
      if(t>0&&!grabbed){
        const lag=Math.min(t,Math.PI/(4*w));
        ctx.save();
        for(let i=4;i>0;i--){
          const a=th0*cleanTrig(Math.cos(w*(t-lag*i/4)));
          const [qx,qy]=point(a,Lpx);
          ctx.globalAlpha=.41-.065*i;
          D.line(ctx,px,py,qx,qy,cyan,1.7);
          D.disc(ctx,qx,qy,r*.85,{fill:cyan});
        }
        ctx.restore();
      }
      A.cord(ctx,px,py,bx,by);
      A.bob(ctx,bx,by,r);
      piv={x:px,y:py};grip.place(bx,by);
      // 水平讀尺是長度參考；藍色速度則沿圓弧切線，端點速率為零。
      const tangent = -Lm * th0 * w * cleanTrig(Math.sin(w * t));
      if (Math.abs(tangent) > 1e-5) {
        const sign = Math.sign(tangent), dx = sign * Math.cos(th), dy = -sign * Math.sin(th);
        const room = sign < 0 ? bx - standX - 23 : W * .645 - bx - 14;
        const tail = r + 3, end = Math.min(room, tail + Math.abs(tangent) * 85);
        if (end > tail + 2) {
          D.arrow(ctx, bx + tail * dx, by + tail * dy, bx + end * dx, by + end * dy, { color: cyan, width: 3.4, head: 11 });
          D.text(ctx, "v", bx + end * dx, by + end * dy - 9, { color: cyan, size: 14, weight: "700", align: "center" });
        }
      }
      const tip=by+r+2+g*2.7;
      D.arrow(ctx,bx,by+r+2,bx,tip,{color:PL.col("danger"),width:2.4,head:Math.min(8,g*1.5)});
      D.text(ctx,"mg",bx+10,tip+1,{color:PL.col("danger"),weight:"700",size:12});
      D.text(ctx,"L = "+PL.fmt(Lm,2)+" m",standX+22,base-12,{color:ink,size:12,weight:"700"});

      // A second live view of a short swing. Its centre of rotation stays
      // three times as far from the bob, including during direct manipulation.
      if(Lm<=1 && base-py-Lpx-r-2-20*2.7>131){
        const lensW=Math.min((px-standX-19)*2,W*.455,252);
        const cy=base-72, half=lensW/2, boost=3, arm=Lpx*boost;
        const pivotY=cy-arm, x=px+(bx-px)*boost, y=pivotY+(by-py)*boost;
        magnified={x:px,y:pivotY};
        D.rect(ctx,px-half,cy-53,lensW,94,{fill:"#143448",stroke:"#5f8799",width:1.3,r:12});
        D.text(ctx,"拡大 ×3",px-half+11,cy-35,{color:"#b5f3de",size:12,weight:"700"});
        ctx.save();ctx.beginPath();ctx.rect(px-half+3,cy-31,lensW-6,66);ctx.clip();
        D.line(ctx,px,pivotY,px,cy+32,"#8cb4c5",1.3,[3,5]);
        for(const a of [-th0,th0]){
          const ex=px+Math.sin(a)*arm,ey=pivotY+Math.cos(a)*arm;
          D.line(ctx,px,pivotY,ex,ey,"rgba(163,214,227,.53)",1,[3,5]);
          D.ring(ctx,ex,ey,r*boost,"rgba(163,214,227,.42)",1.3);
        }
        ctx.strokeStyle="#6ff0cb";ctx.lineWidth=2;ctx.beginPath();
        ctx.arc(px,pivotY,arm,Math.PI/2-th0,Math.PI/2+th0);ctx.stroke();
        A.cord(ctx,px,pivotY,x,y);
        A.bob(ctx,x,y,r*boost);ctx.restore();
        fine.place(x,y);
      }else fine.hide();

      // An enlarged scale stays legible even for a short string and a 2° release.
      const left=W*.645,pw=W-left-12,mid=left+pw/2,top=15;
      const bottom=base-14,ph=bottom-top;
      const center=top+Math.min(ph*.515,pw*.58+59),radius=Math.min(pw*.418,ph*.207);
      const fg="#e6f4ff",aux="#9ab8d6",turquoise="#67e3cc";
      D.rect(ctx,left,top,pw,ph,{fill:"#12263d",stroke:"#536c85",width:1.3,r:13});
      D.text(ctx,"θ = "+PL.fmt(th*180/Math.PI,1)+"°",mid,top+24,{color:fg,size:Math.min(16,pw*.125),align:"center",weight:"700"});
      const speedColor=tangent<0?"#81c9ff":tangent>0?"#ffcb76":fg;
      const speedX=mid+tangent/(Lm*th0*w)*(pw/2-10);
      const speed=PL.fmt(Math.abs(tangent),2)+" m/s";
      D.text(ctx,tangent<0?"← "+speed:tangent>0?speed+" →":speed,mid,top+43,{color:speedColor,size:11.5,align:"center",weight:"700",maxWidth:pw-6});
      D.rect(ctx,left+9,top+51,pw-18,5,{fill:"#36546d",r:2});
      D.rect(ctx,Math.min(mid,speedX),top+51,Math.abs(speedX-mid),5,{fill:speedColor,r:2});
      D.line(ctx,mid,top+49,mid,top+58,fg,1.35);
      const scale=a=>Math.PI/2+a*Math.PI/50;
      for(let deg=-20;deg<=20;deg+=2){
        const a=scale(deg),long=deg%10===0,dx=Math.cos(a),dy=Math.sin(a);
        D.line(ctx,mid+dx*(radius-(long?8:4)),center-dy*(radius-(long?8:4)),mid+dx*radius,center-dy*radius,aux,long?1.85:1);
      }
      for(const a of [th0,-th0]){
        const ang=scale(-a*180/Math.PI);
        D.disc(ctx,mid+Math.cos(ang)*radius,center-Math.sin(ang)*radius,2.8,{fill:"#ffcb76"});
      }
      const needle=scale(-th*180/Math.PI);
      D.line(ctx,mid,center,mid+Math.cos(needle)*(radius-6),center-Math.sin(needle)*(radius-6),turquoise,2.7);
      D.disc(ctx,mid,center,4.4,{fill:turquoise,stroke:fg,width:1});
      D.text(ctx,"−20°",left+9,center+7,{color:aux,size:10.5});
      D.text(ctx,"20°",left+pw-9,center+7,{color:aux,size:10.5,align:"right"});
      // Quarter-period markers and the dot use the same time as the five teaching stops.
      const T=TAU/w,phase=t/T-Math.floor(t/T);
      const u=phase<1e-9&&t>0?1:phase;
      const x0=left+13,span=pw-26,y0=(center+18+bottom-50)/2;
      const height=Math.min(42,(bottom-center-78)*.46);
      if(height>=9){
        for(let i=0;i<=4;i++){
          const x=x0+span*i/4;
          D.line(ctx,x,y0-height-2,x,y0+height+2,"#3d5872",1);
        }
        D.line(ctx,x0,y0,x0+span,y0,"#8fa9bf",1);
        ctx.save();ctx.beginPath();
        for(let i=0;i<=80;i++)ctx.lineTo(x0+span*i/80,y0-height*Math.cos(TAU*i/80));
        ctx.lineWidth=2.1;ctx.strokeStyle=turquoise;ctx.stroke();ctx.restore();
        const cursor=x0+span*u;
        D.line(ctx,cursor,y0-height-2,cursor,y0+height+2,speedColor,1.8);
        D.disc(ctx,cursor,y0-height*th/th0,4.6,{fill:speedColor,stroke:"#12263d",width:1.25});
      }
      D.text(ctx,"T = "+PL.fmt(T,2)+" s",mid,bottom-30,{color:fg,size:12,align:"center",weight:"700"});
      const place=Math.abs(g-1.6)<.05?"月":Math.abs(g-3.7)<.05?"火星":Math.abs(g-9.8)<.05?"地球":"g";
      D.text(ctx,place+"  "+PL.fmt(g,1)+" m/s²",mid,bottom-12,{color:aux,size:10.5,align:"center"});
      rT.set(TAU / w, 2); rTh.set(th * 180 / Math.PI, 1);
      cv.state = { L: Lm, g, th, th0, T: TAU / w, gatePulse };
    }
    const anim = PL.loop(dt => {
      const from=t;
      if(dt&&!grabbed)t+=dt;
      draw();
      if(t>from)gate.tick(from,t,TAU*Math.sqrt(sL.get()/sG.get()));
    });
    const moments = phaseMoments([
      [0, "右端", "静止したおもりを放します。重力の接線方向の成分がおもりを最下点へ引きます。"],
      [0.25, "最下点を左へ", "位置エネルギーは最小で、速さは最大です。糸がおもりの進む向きを変えるため、張力は重力より大きくなります。"],
      [0.5, "左端", "おもりが一瞬止まります。角度は初めと同じ大きさで、向きは逆です。ここまでで半周期です。"],
      [0.75, "最下点を右へ", "再び最下点を通ります。前回とは逆向きで、前の通過から半周期だけたっています。"],
      [1, "1 周期", "元の端まで戻ると 1 往復です。糸の長さを 2 倍にすると、周期も 2 倍になりますか？"]
    ], fraction => {
      anim.stop(); gate.reset(); t = fraction * TAU / Math.sqrt(sG.get() / sL.get());
      anim.seek(t); draw();
    });
    cv.onResize(draw); anim.start();
    return { moments, stop() { anim.stop(); cv.destroy(); }, rerender: draw };
  }});


  /* 簡諧運動的能量 */
  PL.register("shm-energy", { build(root) {
    const L = PL.ui.layout(root, { chrome: "quiet" });
    const cv = PL.canvas.create(L.canvasWrap,.66,780,{minH:326});
    let t = 0;
    const sA = PL.ui.slider(L.controls, { label: "振幅 A", min: 0.5, max: 2, step: 0.1, value: 1.5, unit: "m", digits: 1, onReset: () => { t = 0; } });
    const sK = PL.ui.slider(L.controls, { label: "ばね定数 k", min: 5, max: 40, step: 1, value: 16, unit: "N/m", digits: 0 });
    const rE = PL.ui.readout(L.readouts, { label: "エネルギーの合計 E", unit: "J" });
    const rK = PL.ui.readout(L.readouts, { label: "運動エネルギー K", unit: "J" });
    const rU = PL.ui.readout(L.readouts, { label: "位置エネルギー U", unit: "J" });
    // 抓滑車拉離平衡：拉多遠就是振幅 A（總能 ½kA² 跟著變），放手從端點開始振
    let grabbed = false, geo = null;
    const grip = PL.ui.handle(cv, { slider: sA, label: "台車（引いて振幅を決め、はなすと振動する）",
      toValue: px => { const d = (px - geo.eqX) / geo.sc; t = d < 0 ? Math.PI / Math.sqrt(sK.get()) : 0; anim.seek(t); if (!anim.running) setTimeout(draw); return Math.abs(d); },
      onGrab: () => { grabbed = true; }, onRelease: () => { grabbed = false; anim.seek(t); if (!anim.running) anim.start(); } });
    function draw() {
      const { ctx, W, H } = cv; cv.clear(); D.bg(cv);
      const A = sA.get(), k = sK.get(), w = Math.sqrt(k / 1), x = A * cleanTrig(Math.cos(w * t));
      const E = 0.5 * k * A * A, U = 0.5 * k * x * x, K = E - U;
      cv.state = { x, K, U, E };
      // 振子
      /*
       * sc 以滑桿上限為準的固定比例尺：振幅變大，振子真的跑更遠。
       * 能量圖的橫軸同樣固定；縱軸分檔，不然 k、A 小的時候整張圖會貼在底線上。
       */
      const A_MAX = 2, K_MAX = 40;
      const AP = PL.apparatus;
      const midY = 58, sc=(W-164)/(2*A_MAX), eqX = W / 2, mx = eqX + x * sc;
      const cartW = 42, railY = midY + 27;
      // 牆柱、軌道與平衡位置：振子畫成真的彈簧掛車，不是幾何符號
      AP.labStrip(ctx, W, 112, railY + 8, {});
      AP.steel(ctx, 28, railY, W - 52, 8, 4);
      const postE = AP.wallPost(ctx, 30, railY - 1, midY - 30, midY);
      D.line(ctx, eqX, midY - 48, eqX, railY + 12, "rgba(255,255,255,0.22)", 1, [4, 4]);
      const kinetic=PL.col("accent-3"), potential=MC();
      const width=Math.min(222,W*.44),left=(W-width)/2,split=width*K/E;
      D.rect(ctx,left,9,width,9,{fill:potential});
      if(split>0)D.rect(ctx,left,9,split,9,{fill:kinetic});
      D.text(ctx,"K "+PL.fmt(K,1)+" J",left-10,18,{align:"right",size:11,weight:"700",color:kinetic});
      D.text(ctx,"U "+PL.fmt(U,1)+" J",left+width+10,18,{size:11,weight:"700",color:potential});
      D.line(ctx, eqX - A * sc, midY - 42, eqX - A * sc, railY + 6, "rgba(255,255,255,0.13)", 1, [4, 4]);
      D.line(ctx, eqX + A * sc, midY - 42, eqX + A * sc, railY + 6, "rgba(255,255,255,0.13)", 1, [4, 4]);
      D.spring(ctx,postE.x,midY,mx-cartW/2-1,midY,Math.max(4,Math.min(11,Math.floor((mx-54)/5))),10,MC());
      AP.cart(ctx, mx, railY, cartW, 32);
      geo = { eqX, sc }; grip.place(mx, railY - 16);
      // 能量對位置 圖
      const bx=82, by=132, bw=W-164, bh = H - by - 24;
      const E_MAX = [1, 2, 4, 8, 12, 24, 48].find(q => E * 1.12 <= q) || 0.5 * K_MAX * A_MAX * A_MAX * 1.2;
      const g = PL.graph(cv, { x: bx, y: by, w: bw, h: bh }, { x0: -A_MAX, x1: A_MAX, y0: 0, y1: E_MAX });
      g.frame({ title: "K = ½k(A² − x²)   U = ½kx²",xlabel:"x (m)",ylabel:"J" }); g.grid(4, 4);
      g.fn(xx => 0.5 * k * xx * xx, { color: MC(), width: 2 });                 // U
      g.vline(x,{color:PL.theme.pale(.58),width:1,dash:[4,3]});
      g.curve(Array.from({length:121},(_,i)=>{
        const p=A*(i/60-1);return [p,.5*k*(A*A-p*p)];
      }),{color:kinetic,width:2});
      g.hline(E, { color: PL.col("ok"), dash: [4, 3], width: 1.5 });
      // E 恆定，跟著等能線讀；不把名稱疊在拋物線、座標軸或標題上。
      const ex=bx+bw+9,ey=g.Y(E);
      D.line(ctx,ex-9,ey,ex-2,ey,PL.col("ok"),1.5);
      D.text(ctx,"E =",ex,ey-2,{size:11,color:PL.col("ok"),weight:"700"});
      D.text(ctx,PL.fmt(E,1)+" J",ex,ey+14,{size:11,color:PL.col("ok"),weight:"700"});
      g.dot(x, U, { color: MC(), glow: MC() }); g.dot(x,K,{color:kinetic,glow:kinetic});
      rE.set(E, 1); rK.set(K, 1); rU.set(U, 1);
    }
    const anim = PL.loop(dt => { if (dt && !grabbed) t += dt; draw(); });
    const moments = phaseMoments([
      [0, "右端", "台車は静止し、力学的エネルギーはすべて伸びたばねに蓄えられています。"],
      [0.125, "半分ずつ", "運動エネルギーと位置エネルギーが等しくなります。位置エネルギーは変位の 2 乗に比例するので、変位は振幅を √2 で割った値です。"],
      [0.25, "つり合いの位置", "ばねが自然長に戻り、位置エネルギーはゼロです。運動エネルギーが力学的エネルギーのすべてを占めます。"],
      [0.5, "左端", "ばねを同じ長さだけ縮めても伸ばしても、蓄えられるエネルギーは同じです。"]
    ], fraction => {
      anim.stop(); t = fraction * TAU / Math.sqrt(sK.get());
      anim.seek(t); draw();
    });
    cv.onResize(draw); anim.start();
    return { moments, stop() { anim.stop(); cv.destroy(); }, rerender: draw };
  }});

  /* 共振 */
  PL.register("resonance", { build(root) {
    const L = PL.ui.layout(root, { chrome: "quiet" });
    const cv = PL.canvas.create(L.canvasWrap,.66,780,{minH:334});
    let t = 0; const w0 = 2 * Math.PI * 1.0; // 自然頻率 f0 = 1 Hz
    const sF = PL.ui.slider(L.controls, { label: "加える振動数 f", min: 0.2, max: 2, step: 0.02, value: 0.6, unit: "Hz", digits: 2 });
    const sD = PL.ui.slider(L.controls, { label: "減衰 γ", min: 0.5, max: 8, step: 0.1, value: 2, unit: "s⁻¹", digits: 1 });
    PL.ui.note(L.controls, "曲線上の点を動かし、右の減衰弁を回そう。振幅が最大になる振動数と台車の位相が駆動側より 90° 遅れる振動数は同じかな？");
    const rAmp = PL.ui.readout(L.readouts, { label: "振幅は、ゆらす側の", unit: "倍" });
    const rF0 = PL.ui.readout(L.readouts, { label: "固有振動数 f₀", unit: "Hz" });
    let compareDamping=false;
    for(const slider of [sF,sD]) slider.el.addEventListener("input",()=>{ compareDamping=false; });
    // 調整頻率與阻尼時，分別對照振幅峰值與四分之一週期的相位落後。
    let gX = null;
    const grip = PL.ui.handle(cv, { slider: sF, label: "動作点（グラフにそって引いて加える振動数 f を変える）", toValue: x => gX(x) });
    let valveX=0;
    const valve=PL.ui.handle(cv,{slider:sD,label:"減衰弁（回して減衰を調節）",
      toValue:(x,y)=>4.25+3.75*Math.atan2(x-valveX,56-y)/(Math.PI*.64)});
    const amp = wd => 1 / Math.sqrt((w0 * w0 - wd * wd) ** 2 + (sD.get() * wd) ** 2) * (w0 * w0);
    function draw() {
      const { ctx, W, H } = cv; cv.clear(); D.bg(cv);
      const wd = TAU * sF.get(), A = amp(wd);
      // 被驅動的振子：彈簧一端接驅動源（左牆），滑車在軌道上被推著走
      const AP = PL.apparatus;
      const midY=56,eqX=W/2+9,cartW=42,railY=midY+25;
      const crank=wd*t, gamma=sD.get(),lag=Math.atan2(gamma*wd,w0*w0-wd*wd);
      const response=A*Math.cos(crank-lag), eccentricity=Math.min(11,(W/2-104)/12.7);
      const x=eqX+response*eccentricity, dx=eccentricity*Math.cos(crank),dy=eccentricity*Math.sin(crank);
      cv.state={x:26*response,A,crank,lag};
      AP.labStrip(ctx,W,100,railY+8,{});
      AP.steel(ctx,28,railY,W-48,8,4);
      AP.steel(ctx,9,midY-23,34,48,-10);
      AP.brassDisc(ctx,26,midY,15);
      AP.steel(ctx,45+dx,midY-4,15,8,4);
      D.line(ctx,26+dx,midY+dy,50+dx,midY,"#748597",5);
      D.disc(ctx,26+dx,midY+dy,3.2,{fill:"#e45239"});
      AP.steel(ctx,W-32,midY-20,15,45,-12);
      D.line(ctx,x+18,midY,W-39,midY,"#a7b8ce",6);
      AP.steel(ctx,W-71,midY-10,41,20,-24);
      valveX=W-50;
      const a=(gamma-4.25)/3.75*Math.PI*.64;
      const handle=(t,r)=>[valveX+Math.sin(t)*r,midY-Math.cos(t)*r];
      D.disc(ctx,valveX,midY,21,{fill:"#263343",stroke:"#a2adbf",width:2});
      for(let i=-4;i<=4;i++){
        const angle=i*Math.PI*.16;
        D.line(ctx,...handle(angle,14),...handle(angle,18),"#dbe7f5",1.7);
      }
      D.line(ctx,valveX,midY,...handle(a,15),"#fac665",3);
      AP.brassDisc(ctx,valveX,midY,4.5);
      AP.brassDisc(ctx,...handle(a,15),4);
      valve.place(...handle(a,15));
      for(const q of [-1,0,1]){
        const xm=eqX+q*A*eccentricity;
        D.line(ctx,xm,midY-23,xm,railY+7,PL.theme.pale(.38),1,[4,4]);
        AP.brassDisc(ctx,xm,railY+4,3.5);
      }
      D.spring(ctx,59+dx,midY,x-cartW/2-1,midY,10,9,MC());
      AP.cart(ctx,x,railY,cartW,30);
      D.text(ctx,"f = "+PL.fmt(sF.get(),2)+" Hz",14,19,{size:11,weight:"700",color:PL.col("text")});
      D.text(ctx,"A × "+PL.fmt(A,2),eqX,19,{size:11,weight:"700",align:"center",color:MC()});
      D.text(ctx,"γ = "+PL.fmt(gamma,1)+" s⁻¹",W-14,19,{size:11,weight:"700",align:"right",color:PL.col("text")});
      const v0=25,v1=Math.min(W*.56,W-160),y0=110;
      D.line(ctx,v0,y0,v1,y0,PL.theme.pale(.4),3);
      for(const [j,s] of ["0°","90°","180°"].entries()){
        const px=v0+(v1-v0)*j/2;
        D.line(ctx,px,y0-5,px,y0+4,PL.col("text"),1.1);
        D.text(ctx,s,px,y0+18,{size:10,color:PL.col("text-dim"),align:"center"});
      }
      D.disc(ctx,v0+(v1-v0)*lag/Math.PI,y0,5,{fill:MC(),stroke:PL.col("text"),width:1});
      D.text(ctx,"台車の遅れ "+PL.fmt(lag*180/Math.PI,1)+"°",W-14,y0+8,{size:11.5,weight:"700",align:"right",color:MC(),maxWidth:W-v1-35});
      const bx = 40, by = 158, bw = W - 92, bh = H - by - 23;
      const peak=Math.sqrt(w0*w0-gamma*gamma/2)/TAU,amax=amp(TAU*peak);
      // A fixed scale for the three damping comparisons, including the
      // narrow peak at γ = 0.5. Manual scans retain their local detail.
      const ymax=compareDamping?14:amax*1.1;
      const g = PL.graph(cv, { x: bx, y: by, w: bw, h: bh }, { x0: 0.2, x1: 2, y0: 0, y1: ymax });
      g.frame({ title: "共振ピーク "+PL.fmt(peak,3)+" Hz", ylabel: "A" }); g.grid(6, 4);
      D.text(ctx,"f (Hz)",W-7,by+bh-4,{align:"right",color:PL.col("text-dim"),size:10.5});
      g.fn(f => amp(TAU * f), { color: MC(), width: 2.4, samples: 180 });
      g.dot(peak,amax,{color:PL.col("warn"),r:3.4});
      g.vline(1.0,{color:PL.theme.pale(.52), dash: [3, 3], width: 1 });
      g.label(1.06,ymax*.81, "f₀", { color: PL.col("text-dim"), size: 10 });
      if(compareDamping){
        // At the selected driving frequency the largest possible response
        // occurs at the minimum damping. Its span is shared across frames.
        const span=Math.max(2,Math.ceil(w0*w0/Math.hypot(w0*w0-wd*wd,.5*wd)));
        const left=bx+bw*.66,wide=bw*.30,y=by+32;
        D.text(ctx,"A × "+PL.fmt(A,2),left+wide/2,y-11,{size:11,color:PL.col("text"),weight:"700",align:"center"});
        D.rect(ctx,left,y,wide,7,{fill:PL.theme.pale(.25),r:3});
        D.rect(ctx,left,y,wide*A/span,7,{fill:PL.col("accent-2"),r:3});
        for(const n of [0,1,span]){
          const px=left+wide*n/span;
          D.line(ctx,px,y-3,px,y+9,PL.col("text"),1.1);
          if(n!==1||wide/span>15)D.text(ctx,n+"×",px,y+23,{size:10,color:PL.col("text"),align:"center"});
        }
      }
      g.dot(sF.get(), A, { color: PL.col("accent-2"), glow: PL.col("accent-2") });
      gX = x => 0.2 + (x - bx) / bw * 1.8; grip.place(g.X(sF.get()), g.Y(A));
      rAmp.set(A, 2); rF0.set(1.0, 2);
    }
    const anim = PL.loop(dt => { if (dt) t += dt; draw(); });
    cv.onResize(draw); anim.start();
    return { stop() { anim.stop(); cv.destroy(); }, rerender: draw,
      teacherFrame(){compareDamping=true; t=0; anim.reset(); draw();}
    };
  }});
})();
