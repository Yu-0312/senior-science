/* 模組八 · 波動與聲音 */
(function () {
  "use strict";
  const PL = window.PhysicsLab, D = PL.draw, TAU = PL.TAU;
  const MC = () => PL.col("m-color", "#7986cb");
  // 相對拖曳：音叉、重物這類「位置不等於數值」的東西，拖多少就加減多少（horiz 為左右拖）
  const relGrip = (s, k, label, horiz) => {
    let st = null;
    return { slider: s, label, onGrab: () => { st = null; }, onRelease: () => { st = null; },
      toValue: (x, y) => { if (!st) st = { x, y, v: s.get() }; return st.v + (horiz ? x - st.x : st.y - y) * k; } };
  };

  /* 橫波與縱波 */
  PL.register("wave-types", { build(root) {
    const L = PL.ui.layout(root, { controls: "bottom", chrome: "quiet" });
    const cv = PL.canvas.create(L.canvasWrap,.6,780,{minH:257});
    let t = 0;
    const sType = PL.ui.select(L.controls, { label: "波の種類", value: "trans", options: [{ value: "trans", label: "横波（ひもを伝わる波など）" }, { value: "long", label: "縦波（音波など）" }] });
    const sF = PL.ui.slider(L.controls, { label: "周波数 f", min: 0.3, max: 1.5, step: 0.1, value: 0.7, unit: "Hz", digits: 1 });
    const sA = PL.ui.slider(L.controls, { label: "振幅 A", min: 2, max: 9, step: 0.5, value: 6, unit: "cm", digits: 1 });
    PL.ui.note(L.controls,
      "赤い点はその場で振動するだけですが、波形は右へ伝わっていきます。伝わるのはエネルギーで、媒質ではありません。" +
      "波の速さは媒質で決まるので、振動数を上げても波は速くならず、波長が短くなるだけです：λ = v / f。ロープの長さは 3 m です。");
    const rV = PL.ui.readout(L.readouts, { label: "波の速さ v（媒質で決まる）", unit: "m/s" });
    const rLam = PL.ui.readout(L.readouts, { label: "波長 λ = v/f", unit: "m" });
    // 抓住抖繩子（推彈簧）的那隻手：橫波上下拖、縱波左右拖，離中心多遠就是振幅 A
    let gMid = 0, gCm = 1;
    const grip = PL.ui.handle(cv, { slider: sA, label: "手（ドラッグして振幅 A を変える）",
      toValue: (x, y) => (sType.get() === "trans" ? Math.abs(y - gMid) / 3 : Math.abs(x - 34) / gCm) });
    function draw() {
      const { ctx, W, H } = cv; cv.clear(); D.bg(cv);
      /*
       * 波速由介質決定，是這一版的重點修正。
       *
       * 舊版把波長寫死（k 是常數），頻率只出現在 ω·t 裡。結果有二：
       *   · 靜止畫面上調整頻率完全看不出差別
       *   · 讀數寫著「波速 v = fλ」，而 λ 固定，等於在教「頻率越高波速越快」
       * 這對繩波與聲波都是錯的——同一條繩、同一團空氣，v 是定值，
       * 改變頻率改的是波長。現在固定 v，由 λ = v/f 反推 k。
       */
      const midY = H * .52, span = W - 68, V = span * .30, f = sF.get();
      const lambda = V / f, k = TAU / lambda, w = TAU * f, A = sA.get() * 3;
      gCm = span / 300;
      const trans = sType.get() === "trans", dxMax = sA.get() * gCm;
      cv.state = { t, W };
      const AP = PL.apparatus;
      AP.labRoom(ctx, W, H, H - 28, {});
      const ink = PL.col("text"), light = PL.theme.isLight();
      const red = light ? "#a51d2e" : "#ff9c99", wave = light ? "#344c9e" : "#afc7ff";
      const cy = midY * .27;
      D.line(ctx, 34, midY, W-34, midY, PL.theme.pale(.28), 1, [4,5]);
      D.line(ctx, 34, cy + 7, 34+lambda, cy + 7, wave, 1.6);
      for(const x of [34,34+lambda]) {
        D.line(ctx,x,cy+1,x,cy+13,wave,2.3);
        D.line(ctx,x,cy+14,x,midY,PL.theme.pale(.23),1,[3,4]);
      }
      D.text(ctx,"λ = " + (.9/f).toFixed(2) + " m",Math.max(59,34+lambda/2),cy,{align:"center",weight:"700",color:wave});
      if (sType.get() === "trans") {
        /* 橫波：手抓著繩子上下抖，繩子另一端綁在牆柱上 */
        const post = AP.wallPost(ctx, W - 34, H - 28, midY - 44, midY);
        ctx.save(); ctx.lineCap = "round";
        ctx.strokeStyle = "rgb(140,100,52)"; ctx.lineWidth = 5.5; ctx.beginPath();
        for (let x = 30; x <= post.x; x += 3) { const y = midY + A * Math.sin(k * (x-34) - w * t) * Math.min(1, (post.x - x) / 30); x === 30 ? ctx.moveTo(x, y) : ctx.lineTo(x, y); } ctx.stroke();
        ctx.strokeStyle = "rgb(214,170,100)"; ctx.lineWidth = 3.5; ctx.stroke(); ctx.restore();
        AP.hand(ctx, 34, midY + A * Math.sin(k * -4 - w * t), 1, 0.9, { pull: true });
        for (let i = 0; i < 14; i++) { const x = 40 + i * (W - 80) / 13; const y = midY + A * Math.sin(k * (x-34) - w * t) * Math.min(1, (post.x - x) / 30); D.disc(ctx, x, y, i === 4 ? 6 : 3.5, { fill: i === 4 ? PL.col("danger") : "rgba(255,255,255,0.85)" }); if (i === 4) D.line(ctx, x, midY - A - 6, x, midY + A + 6, "rgba(255,107,107,0.45)", 1, [3, 3]); }
      } else {
        /* 縱波：手推拉一條彈簧（Slinky），線圈疏密往右傳 */
        AP.hand(ctx, 34 - dxMax * Math.sin(w * t), midY, 1, 0.9);
        // Paint the tracked coil last so it remains red at maximum compression.
        for (let j = 0; j < 60; j++) {
          const i = j === 59 ? 20 : j < 20 ? j : j+1;
          const x0 = 34 + i * (W - 68) / 59; const dx = dxMax * Math.sin(k * (x0-34) - w * t);
          const tracked = i === 20;
          ctx.save();
          ctx.strokeStyle = tracked ? (light ? "#bb1629" : "#ff8887") : (light ? "#66758c" : "#9faec4"); ctx.lineWidth = tracked ? 3.1 : 1.8;
          ctx.beginPath(); ctx.ellipse(x0 + dx, midY, 3.2, 20, 0, 0, Math.PI * 2); ctx.stroke();
          ctx.strokeStyle = "rgba(255,255,255,0.5)"; ctx.lineWidth = 0.8;
          ctx.beginPath(); ctx.ellipse(x0 + dx - 0.8, midY, 2.2, 18, 0, Math.PI * 1.1, Math.PI * 1.6); ctx.stroke();
          ctx.restore();
        }
        // 在未變形座標上找 ∂u/∂x 的極值；這些點 u=0，標記也是真實的圈位。
        for (const [p, label] of [[0, "疎"], [.5, "密"]]) {
          const u = ((f*t+p)%1+1)%1;
          const q = u + Math.round(.5*span/lambda-u);
          const x = 34 + q*lambda;
          D.line(ctx,x,midY-24,x,midY-33,ink,1.4);
          D.text(ctx,label,x,midY-37,{align:"center",color:ink,weight:"700"});
        }
      }
      const mx = trans?40+4*(W-80)/13:34+20*span/59;
      // Keep the vibration legend on a plain face clear of the room's baseboard.
      const cardH=Math.min(46,Math.max(34,H*.135)), y=Math.min(H-cardH-5,midY+41);
      const ay=y+cardH/2;
      AP.infoCard(ctx,W*.036,y,W*.417,cardH);
      AP.infoCard(ctx,W*.486,y,W*.479,cardH);
      const ex=trans?0:Math.min(W*.058,Math.max(15,dxMax)),ey=trans?Math.min(16,cardH*.39):0;
      const guideX=Math.max(W*.338,mx);
      for(const d of [-1,1]) D.arrow(ctx,guideX,ay,guideX+d*ex,ay+d*ey,{color:red,head:6,width:2.2});
      D.text(ctx,"粒子の振動",W*.176,ay,{align:"center",baseline:"middle",color:red,weight:"700",size:13,maxWidth:W*.241,halo:false});
      D.text(ctx,"波の進行方向",W*.65,ay,{align:"center",baseline:"middle",color:wave,weight:"700",size:13,maxWidth:W*.282,halo:false});
      D.arrow(ctx,W*.807,ay,W*.93,ay,{color:wave,width:2.5,head:7});
      gMid = midY;
      // 把手標的是最大位移，實際的手仍跟著波振動。
      const tipX=34+(trans?0:dxMax),tipY=midY-(trans?A:0);
      D.line(ctx,34,midY,tipX,tipY,wave,1.2,[3,2]);
      D.disc(ctx,tipX,tipY,4.5,{fill:wave,stroke:PL.col("text"),width:1});
      D.text(ctx,"A = "+PL.fmt(sA.get(),1)+" cm",14,midY-54,{size:11,weight:"700",color:wave});
      grip.place(tipX,tipY);
      // 兩個端點之間的平衡長度為 3 m。
      rV.set(.9, 2); rLam.set(.9 / f, 2);
    }
    const anim = PL.loop(dt => { if (dt) t += dt; draw(); });
    cv.onResize(draw); anim.start();
    return { stop() { anim.stop(); cv.destroy(); }, rerender: draw };
  }});

  /* 波的疊加與干涉 */
  PL.register("superposition", { build(root) {
    const L = PL.ui.layout(root, { controls: "bottom", chrome: "quiet" });
    const cv = PL.canvas.create(L.canvasWrap,.7,780,{minH:338});
    let t = 0;
    const sA1 = PL.ui.slider(L.controls, { label: "波 1 の振幅", min: 5, max: 25, step: 1, value: 16, unit: "mV", digits: 0 });
    const sA2 = PL.ui.slider(L.controls, { label: "波 2 の振幅", min: 5, max: 25, step: 1, value: 16, unit: "mV", digits: 0 });
    const sPh = PL.ui.slider(L.controls, { label: "位相差 Δφ", min: 0, max: 360, step: 5, value: 0, unit: "°", digits: 0 });
    const rState = PL.ui.readout(L.readouts, { label: "干渉の結果" });
    const rSum = PL.ui.readout(L.readouts, { label: "合成波の振幅", unit: "mV" });
    // 示波器上直接調訊號：兩條波右端上下拖改振幅；波 2 中段左右拖＝把它相對波 1 平移（相位差）
    let sg = null, phSt = null;
    const gA1 = PL.ui.handle(cv, { slider: sA1, label: "CH1（短い横棒を上下に動かして振幅を変える）", toValue: (x, y) => (sg.r0 - y) / sg.amp });
    const gA2 = PL.ui.handle(cv, { slider: sA2, label: "CH2（短い横棒を上下に動かして振幅を変える）", toValue: (x, y) => (sg.r1 - y) / sg.amp });
    const gPh = PL.ui.handle(cv, { slider: sPh, label: "波 2（左右に引いてずらし、位相差を変える）",
      onGrab: () => { phSt = null; },
      toValue: x => { if (!phSt) phSt = { x, v: sPh.get() }; const v = phSt.v - (x - phSt.x) * sg.k * 180 / Math.PI; return ((v % 360) + 360) % 360; } });
    function draw() {
      const { ctx, W, H } = cv; cv.clear(); D.bg(cv);
      const AP = PL.apparatus;
      /* 兩台訊號產生器接到示波器：CH1、CH2 與相加後的波形同時顯示在螢光幕上 */
      AP.labRoom(ctx, W, H, H - 22, {});
      const scr = AP.oscilloscope(ctx, 16, 12, W - 32, H - 44, { label: "CH1 + CH2" });
      const k = TAU / (scr.w * 0.36), w = 2.2, ph = sPh.get() * Math.PI / 180;
      cv.state = { t, offset: scr.x, k };
      const amp = scr.h / 330, A1 = sA1.get() * amp, A2 = sA2.get() * amp;
      const rows = [scr.y + scr.h * 0.20, scr.y + scr.h * 0.46, scr.y + scr.h * 0.80];
      sg = { r0: rows[0], r1: rows[1], amp, k };
      const xAmp=scr.x+scr.w*.94,xPhase=scr.x+scr.w*.62;
      gA1.place(xAmp,rows[0]-A1);gA2.place(xAmp,rows[1]-A2);gPh.place(xPhase,rows[1]);
      const wave = (y0, f, col, wid) => {
        ctx.save(); ctx.beginPath(); ctx.rect(scr.x, scr.y, scr.w, scr.h); ctx.clip();
        ctx.shadowColor = col; ctx.shadowBlur = 6; ctx.strokeStyle = col; ctx.lineWidth = wid; ctx.beginPath();
        for (let x = scr.x; x <= scr.x + scr.w; x += 2) { const y = y0 - f(x); x === scr.x ? ctx.moveTo(x, y) : ctx.lineTo(x, y); }
        ctx.stroke(); ctx.restore();
      };
      wave(rows[0], x => A1 * Math.sin(k * x - w * t), "#f5d442", 1.8);
      wave(rows[1], x => A2 * Math.sin(k * x - w * t + ph), "#4fd8ff", 1.8);
      wave(rows[2], x => A1 * Math.sin(k * x - w * t) + A2 * Math.sin(k * x - w * t + ph), "#7dff9a", 2.6);
      // 同一個採樣時刻。先加兩個未取整的訊號，再顯示各通道的讀數。
      const sampleX = scr.x + scr.w * .39, p = k*sampleX - w*t;
      const u = A1*Math.sin(p), v = A2*Math.sin(p+ph);
      D.line(ctx,sampleX,scr.y+8,sampleX,scr.y+scr.h-7,"rgba(210,240,238,.7)",1,[3,4]);
      for (const [i,signal] of [u,v,u+v].entries()) {
        const row = rows[i], color = ["#f5d442","#4fd8ff","#7dff9a"][i];
        const y0 = scr.y + scr.h * [.065,.325,.595][i] + 4;
        D.line(ctx,scr.x,row,scr.x+scr.w,row,"rgba(162,205,189,.4)",1,[4,5]);
        D.line(ctx,sampleX,row,sampleX,row-signal,color,2.6);
        D.disc(ctx,sampleX,row-signal,3.6,{fill:color,stroke:"#fff",width:1});
        if(i<2){
          const yPeak=row-(i?A2:A1);
          D.line(ctx,xAmp,row,xAmp,yPeak,color,1.15);
          D.line(ctx,xAmp-7,yPeak,xAmp+7,yPeak,color,2.5);
        }
        if(i===1){
          for(const sign of [-1,1])D.arrow(ctx,xPhase,row,xPhase+14*sign,row,{color:"#ddf4ff",head:5,width:1.4});
          D.text(ctx,"Δφ "+sPh.get()+"°",xPhase,y0,{size:11,color:"#ddf4ff",weight:"700",align:"center"});
        }
        ctx.save(); ctx.font = "700 12px system-ui,sans-serif"; ctx.fillStyle = color;
        ctx.textAlign = "left";
        ctx.fillText(["CH1","CH2","CH1 + CH2"][i],scr.x+7,y0);
        ctx.textAlign = "right";
        ctx.fillText((Math.abs(signal/amp)<.05?"0.0":(signal/amp).toFixed(1)) + " mV",scr.x+scr.w-8,y0);
        ctx.restore();
      }
      const sum = sPh.get()===180 ? Math.abs(A1-A2) : Math.hypot(A1+A2*Math.cos(ph), A2*Math.sin(ph));
      rState.set(sPh.get() < 30 || sPh.get() > 330 ? "強め合う干渉" : Math.abs(sPh.get() - 180) < 30 ? "弱め合う干渉" : "一部だけ強め合う／弱め合う");
      rSum.set(sum / amp, 1);        // 除掉畫面比例：兩個 16 同相疊加就是 32
    }
    const anim = PL.loop(dt => { if (dt) t += dt; draw(); });
    cv.onResize(draw); anim.start();
    return { stop() { anim.stop(); cv.destroy(); }, rerender: draw };
  }});

  /* 弦上的駐波 */
  PL.register("standing-wave", { build(root) {
    const L = PL.ui.layout(root, { controls: "bottom", chrome: "quiet" });
    const cv = PL.canvas.create(L.canvasWrap,.56,780,{minH:302});
    let t = 0;
    const sN = PL.ui.slider(L.controls, { label: "倍振動 n", min: 1, max: 6, step: 1, value: 3, unit: "", digits: 0 });
    const sV = PL.ui.slider(L.controls, { label: "波の速さ v", min: 40, max: 200, step: 10, value: 120, unit: "m/s", digits: 0 });
    PL.ui.note(L.controls, "両端を固定すると、決まった振動数でしか定常波はできません。節は動かず、腹は振幅が最大です。");
    const rF = PL.ui.readout(L.readouts, { label: "振動数 fₙ", unit: "Hz" });
    const rNodes = PL.ui.readout(L.readouts, { label: "節の数" });
    // 重物往下拉＝加大張力→波速變快；第一個腹點左右拖＝改變一段弦上容納幾個半波長（諧波 n）
    let swg = null;
    const gW = PL.ui.handle(cv, relGrip(sV, -2.55, "おもり（上下に引いて張力／波の速さを変える）"));
    const gN = PL.ui.handle(cv, { slider: sN, label: "最初の区間の金色の点（左右に動かして次数 n を変える）", toValue: x => swg.Ls / (2 * Math.max(4, x - swg.x0)) });
    function draw() {
      const { ctx, W, H } = cv; cv.clear(); D.bg(cv);
      const AP = PL.apparatus;
      const n = sN.get(), x0 = 76, x1 = W - 88, Ls = x1 - x0, midY = H * 0.47, A = H * 0.22;
      // 畫面以固定的 1/20 時間比例播放，所有讀數均為實際值。
      const vWave = sV.get(), Lm = 4, freq = n * vWave / (2 * Lm);
      const k = n * Math.PI / Ls, w = TAU * freq / 20;
      cv.state = { t, w };
      /* 實驗裝置：左端電動振動器驅動，右端跨過滑輪掛重物提供張力。
         「波速由張力決定」這句話，要看得見那顆重物才成立。 */
      const deskY = H - 23, px = x1 + 14, wx = px + 13;
      AP.benchTop(ctx, W, H, deskY);
      const ink = PL.col("text-dim"), red = PL.col("danger");
      const q = (vWave - 40) / 160, wwid = 18 + 10 * q, whgt = Math.min(14 + 30 * q * q, deskY - midY - 50);
      for (const x of [x0 - 26, x1]){
        AP.contactShadow(ctx, x, deskY + 1, 22);
        AP.steel(ctx, x - 18, deskY - 7, 36, 7);
        AP.steel(ctx, x - 4, midY + 5, 8, deskY - midY - 10);
        AP.brass(ctx, x - 6, deskY - 18, 12, 6);
      }
      AP.vibrator(ctx, x0 - 26, midY + 26, 52);
      AP.steel(ctx, x1 - 4, midY - 4, 8, 23);
      AP.steel(ctx, x1, midY + 9, 16, 8);
      AP.pulley(ctx, px, midY + 13, 13);
      AP.cord(ctx, x1, midY, px, midY);
      AP.cord(ctx, wx, midY + 13, wx, midY + 38);
      AP.weight(ctx, wx, midY + 38, wwid, whgt, null);
      D.text(ctx, "T ∝ v²", wx, midY + 58 + whgt, { color: ink, size: 11, align: "center" });
      D.text(ctx, "振動子", x0 - 26, midY - 32, { color: ink, size: 11, align: "center" });
      AP.lcd(ctx, 8, 7, 89, 22, freq.toFixed(1) + " Hz", {align: "center"});
      D.text(ctx, "λ/2 = " + (Lm/n).toFixed(2) + " m", (x0+x1)/2, 21, { align: "center", weight: "700", color: MC() });
      D.text(ctx, "t × 1/20", W-12, 21, {align:"right", color:ink});
      D.line(ctx, x0, midY, x1, midY, PL.theme.pale(.25), 1, [4,4]);
      const yR = Math.max(36, midY - A - 18);
      for (let i=0;i<=n;i++) {
        const x=x0+i*Ls/n;
        D.line(ctx,x,yR-5,x,yR+5,ink,1.5);
        D.line(ctx,x,yR+7,x,midY-6,PL.theme.pale(.16),1,[3,5]);
        if(i<n){
          D.line(ctx,x+2,yR,x+Ls/n-2,yR,MC(),1.6);
          AP.brassDisc(ctx,x+Ls/(2*n),yR,3.2);
        }
      }
      swg = {x0,Ls};gW.place(wx,midY+38+whgt/2);
      // 第一個腹點用上方尺標上的銅珠標示，避免在波形中央抓空。
      gN.place(x0+Ls/(2*n),yR);

      // 包絡
      ctx.save(); ctx.strokeStyle = PL.theme.pale(0.28); ctx.lineWidth = 1; ctx.setLineDash([4, 4]);
      ctx.beginPath(); for (let x = x0; x <= x1; x += 2) ctx.lineTo(x, midY - A * Math.abs(Math.sin(k * (x - x0)))); ctx.stroke();
      ctx.beginPath(); for (let x = x0; x <= x1; x += 2) ctx.lineTo(x, midY + A * Math.abs(Math.sin(k * (x - x0)))); ctx.stroke(); ctx.restore();
      ctx.save(); ctx.strokeStyle = MC(); ctx.lineWidth = 2.6; ctx.beginPath();
      for (let x = x0; x <= x1; x += 2) { const y = midY - 2 * A * 0.5 * Math.sin(k * (x - x0)) * Math.cos(w * t); x === x0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y); } ctx.stroke(); ctx.restore();
      // 節點
      for (let i = 0; i <= n; i++) { const x = x0 + Ls * i / n; D.disc(ctx, x, midY, 4, { fill: red }); }
      const yL = midY + A + 18;
      D.line(ctx, x0, yL, x1, yL, ink, 1.3);
      for (let i=0;i<=16;i++) {
        const x = x0 + i * Ls / 16;
        D.line(ctx, x, yL, x, yL - (i%4?4:8), ink, 1.4);
        if(i%4===0) D.text(ctx, i/4 + (i===16?" m":""), x, yL+14, {align:"center", color:ink});
      }
      rF.set(freq, 1); rNodes.set(n + 1, 0);
    }
    const anim = PL.loop(dt => { if (dt) t += dt; draw(); });
    cv.onResize(draw); anim.start();
    return { stop() { anim.stop(); cv.destroy(); }, rerender: draw };
  }});

  /* 都卜勒效應 */
  /* 都卜勒效應 —— 旗艦改版
   *
   * 課本寫「音源接近時頻率變高」，但學生真正該看見的是「為什麼」：
   * 波前是一圈一圈以固定速度擴散的，音源自己往前跑，就把前方的波前擠在一起。
   *
   * 這一版用救護車跑過觀測者面前，並且刻意把速度上限開到超越音速——
   * 依 PhET 的原則，學生會去測試極端值，模擬必須有合理反應：
   * 這裡的反應是波前疊成一個馬赫錐，也就是音爆。
   */
  PL.register("doppler", { build(root) {
    const L = PL.ui.layout(root, { controls: "bottom", chrome: "quiet" });
    const cv = PL.canvas.create(L.canvasWrap,.58,880,{minH:288});

    const C_SOUND = 340;             // 空氣中的聲速（m/s）
    let t = 0, sourceX = 0;

    PL.ui.section(L.controls, "音源");
    const sVs = PL.ui.slider(L.controls, { label: "音源の速さ vₛ", min: 0, max: 400, step: 10, value: 90, unit: "m/s", digits: 0, onInput: () => drawAll(), onReset: reset });
    const sF0 = PL.ui.slider(L.controls, { label: "元の振動数 f₀", min: 200, max: 1200, step: 20, value: 600, unit: "Hz", digits: 0, onInput: () => drawAll(), onReset: reset });

    PL.ui.section(L.controls, "観測者");
    const sObsY = PL.ui.slider(L.controls, { label: "観測者から道路までの距離", min: 0, max: 120, step: 5, value: 40, unit: "m", digits: 0 });

    PL.ui.section(L.controls, "表示");
    const layers = PL.ui.chipGroup(L.controls, {
      multi: true, value: ["fronts", "mach", "obs"],
      options: [
        { value: "fronts", label: "波面" },
        { value: "mach", label: "マッハコーン" },
        { value: "obs", label: "観測者への線" }
      ]
    });

    const row = PL.ui.buttonRow(L.controls);
    /* 播放／暫停一律交給引擎的傳輸列。實驗自己再維護一個 running 旗標的話，
       兩個開關必須同時打開才會動，而學生看不出來要按哪一個——這是實際回報過的問題。 */
    PL.ui.button(row, "やり直す", reset);

    PL.ui.note(L.controls,
      "まず 90 m/s で、波面が前ではつまり、後ろでは間があく様子を見ます。振動数はこうして変わります。" +
      "次に速さをゆっくり 340 m/s 以上まで上げます。波面が広がりきれずに重なって円すいになります。これが衝撃波（ソニックブーム）です。" +
      "音源が音速をこえると、前にいる観測者には、音源が通りすぎるまでまったく音が聞こえません。");

    const rFront = PL.ui.readout(L.readouts, { label: "近づくときの f′", unit: "Hz" });
    const rBack = PL.ui.readout(L.readouts, { label: "遠ざかるときの f′", unit: "Hz" });
    const rNow = PL.ui.readout(L.readouts, { label: "観測者がいま聞く f′", unit: "Hz" });

    const cc = PL.ui.chart(PL.ui.charts(root), {
      title: "観測者が聞く振動数の時間変化",
      cap: "音源が近づくときは振動数が高く、通りすぎる瞬間に急に下がり、遠ざかると低くなります。道路に近いほど下がり方は急です。救急車がそばを通りすぎるときに聞こえるのは、この変化です。"
    });
    let history = [];
    // 救護車左右拖到任何位置（拖著時不前進，像停在原地鳴笛）；觀測者上下拖改離馬路距離
    let held = false, dg = null;
    const gCar = PL.ui.handle(cv, { label: "救急車（左右に引いて位置を変える）",
      onGrab: () => { held = true; }, onRelease: () => { held = false; },
      onDrag: x => { if (!dg) return; sourceX = PL.clamp((x - dg.cx) / dg.sc, -340, 290); drawAll(); } });
    const gObs = PL.ui.handle(cv, { slider: sObsY, label: "観測者（上下に引いて道路までの距離を変える）", toValue: (x, y) => (y-dg.roadY-26)/dg.sc });

    function reset() {
      t = 0; sourceX = -260; history = [];
    }
    reset();

    /*
     * 移動音源的都卜勒公式（觀測者靜止）
     *   f′ = f₀ · v / (v − vₛ·cosθ)
     * θ 是音源速度方向與「發聲的那個位置到觀測者」連線的夾角。
     * 正對著來時 cosθ = 1，得到最高頻；正在遠離時 cosθ = −1，得到最低頻。
     *
     * 現在聽到的聲音是 Δ 秒前發出來的，那時音源還在後面 vₛΔ 的地方：
     *   cΔ = √((dx + vₛΔ)² + dy²)    解這個二次式就得到 Δ
     * 超音速時，馬赫錐還沒掃過觀測者之前無解，也就是什麼都聽不到（回傳 NaN）；
     * 掃過之後取比較晚發出的那一個，音源正在遠離，所以音調偏低。
     */
    function observedFreq(sx, obsX, obsY, vs) {
      const dx = obsX - sx, dy = obsY, c2 = C_SOUND * C_SOUND - vs * vs;
      const disc = C_SOUND * C_SOUND * dx * dx + c2 * dy * dy;
      if (disc < 0 || (c2 <= 0 && dx >= 0)) return NaN;
      // vₛ=c 時二次項消失，音源通過後仍有一個正的傳播時間。
      const delay = c2 === 0 ? -(dx*dx+dy*dy)/(2*dx*vs) : (dx * vs + Math.sqrt(disc)) / c2;
      const cosT = delay > 1e-9 ? (dx + vs * delay) / (C_SOUND * delay) : 0;
      return sF0.get() * C_SOUND / (C_SOUND - vs * cosT);
    }

    function scene() {
      const { ctx, W, H } = cv;
      cv.clear(); D.bg(cv);
      const m = MC();
      const vs = sVs.get();
      const mach = vs / C_SOUND;

      // 世界座標：以公尺為單位，畫面中央為 x = 0
      const spanM = 700;
      const sc = (W - 60) / spanM;
      const roadY = H * 0.38;
      const px = xm => W / 2 + xm * sc;
      const py = ym => roadY + ym * sc;
      cv.calibrate(sc, "m");

      // 俯視街景：草地中間一條馬路
      const AP = PL.apparatus;
      AP.ground(ctx, 0, W, 0, H, "grass");
      AP.road(ctx, 0, W, roadY - 18, 36, { laneAt: 0.5 });
      for (let i = 0; i < 7; i++) AP.tree(ctx, 40 + i * (W - 60) / 6, roadY - 30, 26, 11 + i);

      // 波前：每一圈都是在某個時刻、某個位置發出的，之後以聲速等速擴散
      // 讀數假設等速直線運動。畫同一等速解的取樣圓，即使拖動時間截面也保有聲源的發射位置。
      const interval = 64 / sF0.get(), wavefronts = [];
      for(let age=t%interval; age<1.71; age+=interval) wavefronts.push({t:t-age, x:sourceX-vs*age});
      if (layers.has("fronts")) {
        wavefronts.forEach(w => {
          const r = (t - w.t) * C_SOUND * sc;
          if (r <= 0) return;
          const alpha = Math.max(0, 0.82 - (t - w.t) * 0.46);
          if (alpha <= 0.02) return;
          ctx.save();
          ctx.globalAlpha = alpha;
          D.ring(ctx, px(w.x), roadY, r, m, 1.4);
          ctx.restore();
        });
      }

      // 馬赫錐：超音速時波前的共同切線
      if (layers.has("mach") && mach > 1.001) {
        const halfAngle = Math.asin(1 / mach);
        const len = 460 * sc;
        ctx.save();
        ctx.strokeStyle = PL.col("danger"); ctx.lineWidth = 2;
        [1, -1].forEach(sgn => {
          ctx.beginPath();
          ctx.moveTo(px(sourceX), roadY);
          ctx.lineTo(px(sourceX) - Math.cos(halfAngle) * len,
            roadY + sgn * Math.sin(halfAngle) * len);
          ctx.stroke();
        });
        ctx.restore();
        D.text(ctx, "マッハコーン　半頂角 " + (halfAngle * 180 / Math.PI).toFixed(1) + "°",
          W-14,22, { color: PL.col("danger"), size: 12, align: "right", weight: "700" });
      }

      // 救護車：認得出來的物件比抽象的點更容易理解
      const carX = px(sourceX);
      // 閃燈：頻率固定，和聲音無關，但讓畫面活起來
      const blink = Math.floor(t * 4) % 2 === 0;
      cv.state = { t, blink, wavefronts, sourceX };
      AP.ambulanceTop(ctx, carX, roadY - 8, 44, blink);
      D.text(ctx, vs + " m/s（" + PL.fmt(mach, 2) + " マッハ）",14,22,{color:PL.col("text"),size:11,align:"left",weight:"700"});

      // 觀測者
      const obsY = sObsY.get();
      const ox = W / 2, oy = py(obsY);
      // 小圖上人物比道路寬，讓人形固定在接收點下方，以小圓點標明真實測量位置。
      D.line(ctx,ox,oy,ox,oy+17,PL.col("text"),1.15);
      D.disc(ctx,ox,oy,4,{fill:"#43a2ef",stroke:PL.col("text"),width:1.2});
      AP.personTop(ctx,ox,oy+26,1,"#2f7fd8");
      D.text(ctx,"観測者 "+obsY+" m",ox,oy+51,{color:PL.col("text"),size:11,align:"center",weight:"700"});
      if (layers.has("obs")) {
        D.line(ctx, carX, roadY, ox, oy, PL.theme.pale(0.22), 1, [4, 4]);
      }

      dg = { cx: W / 2, sc, roadY };
      gCar.place(carX, roadY - 8); gObs.place(ox,oy+26);
      const fNow = observedFreq(sourceX, 0, obsY, vs);
      const fFront = vs < C_SOUND ? sF0.get() * C_SOUND / (C_SOUND - vs) : NaN;      // 超音速時前方沒有聲音
      const fBack = sF0.get() * C_SOUND / (C_SOUND + vs);

      if (layers.has("fronts")) {
        AP.infoCard(ctx,10,H-39,149,29);
        D.text(ctx,"64 周期ごとに 1 本",84,H-20,{color:PL.col("text-dim"),size:11,align:"center",weight:"700"});
      }
      AP.lcd(ctx,W-124,H-39,114,27,isFinite(fNow)?Math.round(fNow)+" Hz":"— Hz",{align:"center"});
      rFront.set(vs < C_SOUND ? fFront : "聞こえない", 0);
      rBack.set(fBack, 0);
      rNow.set(isFinite(fNow) ? fNow : "まだ聞こえない", 0);

      PL.ui.caption(cv, mach > 1.001
        ? "音源が音より速い：波面が広がりきれずに重なり、マッハコーンになります。円すいの面が通る瞬間が衝撃波で、それまで観測者にはまったく聞こえません。"
        : mach > 0.9
          ? "音速に近い：前の波面がとてもつまり、近づくときの振動数が急に高くなります。"
          : "波面は音速で一定の速さで外へ広がります。音源が前へ進むので、前の波面はつまり、後ろは間があいて、振動数が変わります。");
    }

    function chart() {
      cc.clear();
      const start=Math.max(0,t-7.5), predicted=history.length<2;
      const samples = predicted ? Array.from({length:241},(_,i)=>{
        const dt=i/30;
        return [dt,observedFreq(sourceX+sVs.get()*dt,0,sObsY.get(),sVs.get())];
      }) : history;
      const data = samples.filter(([time,f])=>isFinite(f) && f<1e5 && time>=start);
      const ymax = Math.max(1400,sF0.get()*1.25,...data.map(p=>1.15*p[1]));
      const gph = PL.graph(cc, { x: 48, y: 14, w: cc.W - 62, h: cc.H - 36 },
        { x0: start, x1: start+8, y0: 0, y1: ymax });
      gph.frame({ xlabel: "t (s)", ylabel: "f′ (Hz)" });
      gph.grid(6, 4);
      gph.hline(sF0.get(), { color: PL.theme.pale(0.3), dash: [4, 3], width: 1.2 });
      gph.label(start+.2, sF0.get()+.03*ymax, "元の振動数 " + sF0.get() + " Hz",
        { color: PL.col("text-faint"), size: 9.5 });
      if (data.length>1) {
        gph.curve(data,{color:MC(),width:2.2,dash:predicted?[5,4]:[]});
        if(predicted) gph.label(start+6.3,.80*ymax,"等速を仮定した予測",{color:MC(),size:11});
      } else gph.wait();
    }

    function drawAll() { scene(); chart(); }

    const anim = PL.loop(dt => {
      if (dt) {
        t += dt;
        if (!held) sourceX += sVs.get() * dt;
        if (sourceX > 300) reset();
        const f = observedFreq(sourceX, 0, sObsY.get(), sVs.get());
        history.push([t, f]);
        if (history.length > 600) history.shift();
      }
      drawAll();
    }, 50);

    cv.onResize(scene); cc.onResize(chart);
    drawAll(); anim.start();
    return {
      stop() { anim.stop(); cv.destroy(); cc.destroy(); },
      rerender: drawAll
    };
  }});

  /* 拍 */
  PL.register("beats", { build(root) {
    const L = PL.ui.layout(root, { controls: "bottom", chrome: "quiet" });
    const cv = PL.canvas.create(L.canvasWrap,.56,780,{minH:298});
    let t = 0;
    const sF1 = PL.ui.slider(L.controls, { label: "振動数 f₁", min: 4, max: 12, step: 0.1, value: 8, unit: "Hz", digits: 1 });
    const sF2 = PL.ui.slider(L.controls, { label: "振動数 f₂", min: 4, max: 12, step: 0.1, value: 9, unit: "Hz", digits: 1 });
    PL.ui.note(L.controls, "音叉を上下にドラッグしよう。長くすると振動数が下がる。低い振動数でうなりを示している。2 秒間に振幅が最大になる回数を数えよう。");
    const rBeat = PL.ui.readout(L.readouts, { label: "うなりの振動数 |f₁−f₂|", unit: "Hz" });
    // 兩支音叉各自上下拖微調頻率（像在叉臂上滑動小夾子），兩個把手錯開高度以免互搶
    let tuning={base:0,stem:1};
    const tine=(slider,label)=>PL.ui.handle(cv,{slider,label,toValue:(x,y)=>{
      const length=Math.max(1,tuning.base-y);
      return 8*(tuning.stem*.85/length)**2;
    }});
    const gF1=tine(sF1,"音さ 1（上下に引いて f₁ を微調整）");
    const gF2=tine(sF2,"音さ 2（上下に引いて f₂ を微調整）");
    function draw() {
      const { ctx, W, H } = cv; cv.clear(); D.bg(cv);
      const AP = PL.apparatus;
      /* 兩支音叉同時敲響，麥克風把聲音送進示波器：看得到響度一強一弱 */
      AP.labRoom(ctx, W, H, H - 24, {});
      const f1 = sF1.get(), f2 = sF2.get();
      const stem=Math.min(160,(H-105)/Math.SQRT2);
      tuning={base:H-24,stem};
      for (const [x,hz,grip] of [[34,f1,gF1],[89,f2,gF2]]) {
        const h = stem*Math.sqrt(8/hz);
        AP.tuningFork(ctx,x,H-24,h);
        AP.brass(ctx,x-17,H-29,34,6);
        D.text(ctx, hz.toFixed(1)+" Hz", x, H - h - 33, {color:PL.col("text"),size:11,align:"center",weight:"700"});
        const gy=H-24-.85*h;
        D.line(ctx,x-13,gy,x+13,gy,MC(),2);
        AP.brassDisc(ctx,x,gy,4);grip.place(x,gy);
      }
      const env = Math.abs(Math.cos(Math.PI*(f1-f2)*t));
      AP.infoCard(ctx,11,12,133,41);
      D.text(ctx,"A(t)",19,29,{color:PL.col("text-dim"),size:11,weight:"700"});
      D.text(ctx,"Δf " + Math.abs(f1-f2).toFixed(1)+" Hz",135,29,{color:MC(),align:"right",weight:"700"});
      D.rect(ctx,19,36,117,8,{r:3,fill:PL.theme.pale(.13)});
      if(env>.005) D.rect(ctx,19,36,117*env,8,{r:Math.min(3,env*50),fill:MC()});
      AP.microphone(ctx, 130, H - 24, 70, 1);
      const scr = AP.oscilloscope(ctx, 170, 14, W - 186, H - 46, { label: "MIC" });
      const input = scr.ports[0];
      AP.cable(ctx,[{x:140,y:H-25},{x:158,y:H-18},{x:input.x,y:H-18},input],"#566574",2.4,3);
      const midY = scr.y + scr.h * .46, A = scr.h * 0.18, x0 = scr.x, span = scr.w;
      cv.state = { t };
      // 包絡
      ctx.save(); ctx.strokeStyle = "rgba(190,252,172,0.72)"; ctx.lineWidth = 1; ctx.setLineDash([4, 4]);
      ctx.beginPath(); for (let i = 0; i <= span; i += 2) { const x = x0 + i, tt = i / span * 2 + t; const env = 2 * A * Math.abs(Math.cos(Math.PI * (f1 - f2) * tt)); ctx.lineTo(x, midY - env); } ctx.stroke();
      ctx.beginPath(); for (let i = 0; i <= span; i += 2) { const x = x0 + i, tt = i / span * 2 + t; const env = 2 * A * Math.abs(Math.cos(Math.PI * (f1 - f2) * tt)); ctx.lineTo(x, midY + env); } ctx.stroke(); ctx.restore();
      ctx.save(); ctx.strokeStyle = "#7dff9a"; ctx.shadowColor = "#7dff9a"; ctx.shadowBlur = 5; ctx.lineWidth = 1.8; ctx.beginPath();
      for (let i=0;i<=span;i+=Math.min(1,span/(24*Math.max(f1,f2)))) { const x = x0 + i, tt = i / span * 2 + t; const y = midY - A * (Math.sin(TAU * f1 * tt) + Math.sin(TAU * f2 * tt)); i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y); } ctx.stroke(); ctx.restore();
      const yt=scr.y+scr.h-19;
      for (let j=0;j<=4;j++){
        const xp=x0+span*j/4;
        D.line(ctx,xp,yt-3,xp,yt+3,"#baddd3",1.5);
        if(j%2===0||span>210) D.text(ctx,(j/2)+" s",xp,yt+15,{align:j===0?"left":j===4?"right":"center",size:11,color:"#caeee5"});
      }
      rBeat.set(Math.abs(f1 - f2), 1);
    }
    const anim = PL.loop(dt => { if (dt) t += dt * 0.4; draw(); });
    cv.onResize(draw); anim.start();
    return { stop() { anim.stop(); cv.destroy(); }, rerender: draw };
  }});

  /* 聲音的共鳴（共鳴管）
   *
   * 舊版只有一根橫放的玻璃管和一條抖動的曲線，而且開管畫成「兩端都是節」——
   * 那是兩端封閉的管子。開口端的空氣可以自由進出，位移應該最大（腹）。
   * 聲音是縱波：管內空氣是沿著管子前後擠壓，那條曲線畫的是「位移大小」。
   * 現在管內加上一排排空氣分子，依駐波的位移前後振動（節附近幾乎不動、腹附近動最多，
   * 疏密交替看得見），曲線保留成位移圖並標出節與腹；手拿音叉在開口端振動發聲，管子架在夾具上。
   */
  PL.register("resonance-tube", { build(root) {
    const L = PL.ui.layout(root, { chrome: "quiet" });
    const cv = PL.canvas.create(L.canvasWrap,.5,780,{minH:294});
    let t = 0; const v = 343;
    const sType = PL.ui.select(L.controls, { label: "管の種類", value: "closed", mode: true, options: [{ value: "closed", label: "閉管（一方が閉じている）" }, { value: "open", label: "開管（両方が開いている）" }] });
    const sN = PL.ui.slider(L.controls, { label: "倍振動 n", min: 1, max: 5, step: 1, value: 1, unit: "", digits: 0 });
    const sL = PL.ui.slider(L.controls, { label: "管の長さ L", min: 0.2, max: 1, step: 0.05, value: 0.5, unit: "m", digits: 2 });
    PL.ui.note(L.controls, "音は縦波で、管の中の空気は管にそって前後に振動します。閉管の閉じた端は変位の節、開いた端は腹で、開管は両端とも腹です。赤い点は印をつけた空気の分子です。");
    const rLam = PL.ui.readout(L.readouts, { label: "波長 λ", unit: "m" });
    const rF = PL.ui.readout(L.readouts, { label: "共鳴する振動数", unit: "Hz" });
    // 抓管口左右拉：管子伸長縮短（管長 L），音叉跟著換成新的共鳴頻率
    let tW = 1;
    const grip = PL.ui.handle(cv, { slider: sL, label: "管の口（左右に引いて管の長さ L を変える）", toValue: x => ((x - 50) / (tW - 170) - 0.25) / 0.75 });
    function draw() {
      const { ctx, W, H } = cv; cv.clear(); D.bg(cv);
      const AP = PL.apparatus, Lt = PL.theme.isLight();
      const closed = sType.get() === "closed", n = sN.get(), Lm = sL.get();
      const lam = closed ? 4 * Lm / (2 * n - 1) : 2 * Lm / n, f = v / lam;
      const benchY = Math.round(H * 0.86), midY = Math.round(H * 0.49), th = Math.round(Math.min(34, H * 0.085));
      AP.labRoom(ctx, W, H, benchY, {});
      /* 管長以滑桿上限 1 m 對應最大寬度——「管子多長決定哪些頻率會共鳴」要看得見 */
      const x0 = 50, x1 = 50 + (W - 170) * (0.25 + 0.75 * Lm / 1.0), span = x1 - x0;
      tW = W; grip.place(x1, midY);
      const shape = u => closed ? Math.sin((2 * n - 1) * Math.PI / 2 * u) : Math.cos(n * Math.PI * u);
      const ph = Math.cos(TAU * f * t / 1000);
      cv.state = { ph, t };
      // 夾具的立桿與底座（先畫，玻璃管擱在上面）
      const clamps = [x0 + span * 0.2, x0 + span * 0.8];
      clamps.forEach(sx => {
        AP.contactShadow(ctx, sx, benchY + 2, 34);
        AP.steel(ctx, sx - 3, midY + th, 6, benchY - 6 - midY - th, 4);
        AP.steel(ctx, sx - 24, benchY - 7, 48, 7, -8);
      });
      // 管內空氣分子：依位移駐波前後振動
      const A = Math.min(7, span / 40);
      ctx.save(); ctx.beginPath(); ctx.rect(x0, midY - th, span, th * 2); ctx.clip();
      const cols=Math.max(6*n,Math.floor(span/9));
      const grain=Math.max(.95,Math.min(2,span/cols*.27));
      for (let i = 0; i <= cols; i++) {
        const xe = x0 + 3 + i * (span - 6) / cols, dx = A * shape((xe - x0) / span) * ph;
        for (let j = 0; j < 5; j++) {
          const jit = ((i * 73 + j * 151) % 17) / 17 - 0.5, tracer = j === 2 && i % 10 === 5;
          ctx.fillStyle = tracer ? "#e5484d" : (Lt ? "rgba(46,96,156,0.62)" : "rgba(150,200,255,0.7)");
          ctx.beginPath(); ctx.arc(xe + dx + jit * 2, midY + (j - 2) * th * 0.37 + jit * 3, tracer?2.9:grain, 0, TAU); ctx.fill();
        }
      }
      ctx.restore();
      // 玻璃管本體
      ctx.save();
      const gg = ctx.createLinearGradient(0, midY - th, 0, midY + th);
      gg.addColorStop(0.00, "rgba(226,244,252,0.34)"); gg.addColorStop(0.16, "rgba(255,255,255,0.16)");
      gg.addColorStop(0.84, "rgba(200,224,238,0.10)"); gg.addColorStop(1.00, "rgba(226,244,252,0.34)");
      ctx.fillStyle = gg; ctx.fillRect(x0, midY - th, span, th * 2);
      ctx.strokeStyle = Lt ? "rgba(84,124,152,0.85)" : "rgba(206,232,244,0.8)"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(x0, midY - th); ctx.lineTo(x1, midY - th); ctx.moveTo(x0, midY + th); ctx.lineTo(x1, midY + th); ctx.stroke();
      ctx.strokeStyle = "rgba(255,255,255,0.5)"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(x0 + 6, midY - th + 5); ctx.lineTo(x1 - 6, midY - th + 5); ctx.stroke();
      ctx.restore();
      // 開口端的管口（橢圓）；閉管那端塞上橡皮塞
      [closed ? null : x0, x1].forEach(xe => { if (xe == null) return; ctx.strokeStyle = Lt ? "rgba(84,124,152,0.85)" : "rgba(206,232,244,0.8)"; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.ellipse(xe, midY, 6, th, 0, 0, TAU); ctx.stroke(); });
      if (closed) {
        AP.rrPath(ctx, x0 - 12, midY - th - 3, 18, th * 2 + 6, 4);
        const rg = ctx.createLinearGradient(x0 - 12, 0, x0 + 6, 0); rg.addColorStop(0, "rgb(60,62,68)"); rg.addColorStop(1, "rgb(104,106,114)");
        ctx.fillStyle = rg; ctx.fill();
      }
      // 夾具的夾環
      clamps.forEach(sx => { AP.steel(ctx, sx - 5, midY - th - 5, 10, th * 2 + 10, -18); AP.brassDisc(ctx, sx + 9, midY + th + 1, 3.5); });
      // 位移圖：包絡線（虛線）與此刻的位移（縱波的位移畫成上下）
      const Ac = th * 0.76, axis = midY - th - Ac - 11;
      D.line(ctx,x0,axis,x1,axis,PL.theme.pale(.32),1.25,[4,4]);
      ctx.save(); ctx.strokeStyle = PL.theme.pale(0.22); ctx.lineWidth = 1; ctx.setLineDash([4, 4]);
      [1, -1].forEach(sg => { ctx.beginPath(); for (let x = x0; x <= x1; x += 2) { const yy = axis + sg * Ac * Math.abs(shape((x - x0) / span)); x === x0 ? ctx.moveTo(x, yy) : ctx.lineTo(x, yy); } ctx.stroke(); });
      ctx.restore();
      ctx.save(); ctx.strokeStyle = MC(); ctx.globalAlpha = 0.85; ctx.lineWidth = 2.4; ctx.beginPath();
      for (let x = x0; x <= x1; x += 2) { const yy = axis - Ac * shape((x - x0) / span) * ph; x === x0 ? ctx.moveTo(x, yy) : ctx.lineTo(x, yy); }
      ctx.stroke(); ctx.restore();
      // 節與腹
      const nodes = [], anti = [];
      if (closed) for (let k = 0; k < n; k++) { nodes.push(2 * k / (2 * n - 1)); anti.push((2 * k + 1) / (2 * n - 1)); }
      else { for (let k = 0; k <= n; k++) anti.push(k / n); for (let k = 0; k < n; k++) nodes.push((k + 0.5) / n); }
      for(const u of nodes) {
        const x=x0+u*span;
        D.line(ctx,x,axis,x,midY+th+5,"rgba(220,68,62,.52)",1,[3,4]);
        D.disc(ctx,x,axis,3.4,{fill:PL.col("danger")});
      }
      const tight = span/(closed?2*n-1:2*n)<18;
      nodes.forEach(u => D.text(ctx, "節", x0 + u * span, midY + th + 17, { color: "#e5484d", size: 10.5, align: "center", weight: "800" }));
      anti.forEach(u => D.text(ctx, "腹", x0 + u * span, midY + th + (tight?31:17), { color: PL.col("accent-2"), size: 10.5, align: "center", weight: "800" }));
      // 管長標示
      const dy=midY+th+(tight?52:40);
      D.arrow(ctx, (x0 + x1) / 2 - 36, dy, x0, dy, { color: PL.col("text-faint"), width: 1.2, head: 6 });
      D.arrow(ctx, (x0 + x1) / 2 + 36, dy, x1, dy, { color: PL.col("text-faint"), width: 1.2, head: 6 });
      D.text(ctx, "L = " + PL.fmt(Lm, 2) + " m", (x0 + x1) / 2, dy + 4, { color: PL.col("text"), size: 11, align: "center", weight: "700" });
      D.text(ctx, W<540?"縦波の変位（上下に表示）":"変位のグラフ（縦波の変位を上下に描いている）", x0-18, 21, { color: PL.col("text-dim"), size: 11 });
      D.text(ctx,"L = "+(closed?2*n-1:2*n)+"λ/4",W-12,21,{color:MC(),size:12,align:"right",weight:"700"});
      D.text(ctx,"t × 1/1000",W-12,39,{color:PL.col("text-dim"),size:10.5,align:"right"});
      // 手拿音叉在開口端振動發聲
      const fx = x1 + 34, fBase = midY + 50, sw = 1.6 * ph;
      ctx.save(); ctx.translate(fx, fBase); ctx.rotate(sw * 0.004); ctx.translate(-fx, -fBase);
      AP.tuningFork(ctx, fx, fBase, 80);
      ctx.restore();
      ctx.save(); ctx.strokeStyle = PL.theme.pale(0.5); ctx.lineWidth = 1.2;
      for (let k = 0; k < 3; k++) {
        const r = 14 + ((t * 36 + k * 15) % 45), a = Math.max(0, 1 - r / 60);
        ctx.globalAlpha = a; ctx.beginPath(); ctx.arc(fx - 6, midY - 6, r, Math.PI - 0.55, Math.PI + 0.55); ctx.stroke();
      }
      ctx.restore();
      AP.hand(ctx, fx - 7, fBase - 10, -1, 0.9, { pull: true });
      D.text(ctx, "音さ f = " + Math.round(f) + " Hz", W<500?W-77:fx, W<500?H-17:fBase+20, { color: PL.col("text"), size: 10.5, align: "center", weight: "700" });
      rLam.set(lam, 2); rF.set(f, 0);
    }
    const anim = PL.loop(dt => { if (dt) t += dt; draw(); });
    cv.onResize(draw); anim.start();
    return { stop() { anim.stop(); cv.destroy(); }, rerender: draw };
  }});

  /* 波的反射：甩繩脈衝在端點反射 */
  PL.register("reflection-boundary", { build(root) {
    const AP = PL.apparatus, min = 1, max = 12;
    // 在 800 寬的實驗台中，兩端各留 66 與 96。重排後繩長、波速和脈衝寬度一起縮放。
    const length = 800 - 66 - 96, speed = 190, sigma = 24;
    const cfg = {
      id: "reflection-boundary", kind: "wave", sweep: "b",
      a: ["パルスの振幅", min, max, 7, "cm"], b: ["反射する端（0 固定／1 自由）", 0, 1, 0, "", 1],
      output: "反射の位相", calc: (a, b) => b < 0.5 ? 180 : 0, unit: "°"
    };
    const scaleOf = cv => PL.clamp(Math.min(cv.W / 800, cv.H / 464), 0.5, 1.7);
    let grip;
    return PL.bench(root, cfg.id, cfg, {
      section:"実験の条件",ratio:.58,width:860,minH:264,
      caption: "ひもの端が固定：反射したパルスは上下が逆（位相差 180°）。端が自由：反射したパルスは上下そのまま",
      digits: p => p[4] === "" ? 0 : 1, places: v => v < 1 ? 3 : 2,
      // 跳選時直接讓反射脈衝離開左端三分之一繩長，看清波峰或波谷。
      sceneTime: () => (2 * sigma + length * 4 / 3) / speed,
      setup({ cv, a }) {
        grip = PL.ui.handle(cv, {
          slider: a, label: "ひもを振る手" + "（" + cfg.a[0] + "）",
          toValue: (x, y) => min + ((cv.H * 0.5 - y) / scaleOf(cv) - 14) / 42 * (max - min)
        });
      },
      scene({ cv }, { a: amp0, b: endB, kit }) {
        const { ctx, W, H } = cv, s = scaleOf(cv), c = MC();
        cv.clear(); D.bg(cv);
        const fixed = endB < 0.5;
        const benchY = H * 0.84;
        AP.labRoom(ctx, W, H, benchY, {});
        const ropeY = H * 0.5, wallX = 66 * s, handX = W - 96 * s;
        const scale = (handX - wallX) / length, sig = sigma * scale, v = speed * scale;
        if (fixed) AP.wallBlock(ctx, wallX, 0, benchY, wallX, { dir: -1 });
        else {
          AP.steel(ctx, wallX - 3 * s, H * 0.14, 6 * s, benchY - H * 0.14, -4);
          AP.steel(ctx, wallX - 26 * s, benchY - 8 * s, 52 * s, 8 * s, -10);
        }
        const A = (14 + 42 * ((amp0 - min) / (max - min))) * s;
        const tau = kit.once(2 * length / speed + 1.1);
        cv.state = { tau, length, speed, sigma };
        const cpos = handX + 2 * sig - v * tau, img = 2 * wallX - cpos, sg = fixed ? -1 : 1;
        const gf = x => A * Math.exp(-(x / sig) * (x / sig));
        const yAt = x => gf(x - cpos) + sg * gf(x - img);
        D.line(ctx, wallX, ropeY, handX, ropeY, PL.theme.pale(0.25), 1, [4, 5]);
        ctx.save(); ctx.lineCap = "round"; ctx.lineJoin = "round";
        [["rgb(120,84,40)", 5 * s], ["rgb(206,164,96)", 3.4 * s]].forEach(st => {
          ctx.strokeStyle = st[0]; ctx.lineWidth = st[1]; ctx.beginPath();
          for (let i = 0; i <= 140; i++) { const x = wallX + (handX - wallX) * i / 140, y = ropeY - yAt(x); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
          ctx.stroke();
        });
        ctx.restore();
        const endY = ropeY - yAt(wallX);
        if (fixed) { ctx.strokeStyle = "rgb(150,160,176)"; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.arc(wallX + 4 * s, ropeY, 5 * s, 0, PL.TAU); ctx.stroke(); AP.steel(ctx, wallX, ropeY - 4 * s, 4 * s, 8 * s, 6); }
        else { ctx.strokeStyle = "rgb(198,160,80)"; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(wallX, endY, 8 * s, 3.5 * s, 0, 0, PL.TAU); ctx.stroke(); }
        AP.hand(ctx, handX + 6 * s, ropeY - yAt(handX), -1, 0.85 * s, { pull: true, sleeve: "#3b82c4" });
        grip.place(handX+6*s,ropeY-A);
        D.disc(ctx,handX+6*s,ropeY-A,4,{fill:PL.col("danger"),stroke:PL.col("text"),width:1});
        D.text(ctx, fixed ? "固定端：ひもを壁に結んでいる" : "自由端：輪がなめらかな棒にそって上下にすべる", W / 2, 36 * s + 10, { color: PL.col("text"), size: 12.5, align: "center", weight: "700" });
        const travel = (v*tau-2*sig)/(handX-wallX);
        const left = wallX+29*s, len = handX-wallX+4*s, barY = H*.78;
        D.line(ctx,left,barY,left+len,barY,PL.theme.pale(.24),3);
        for(const [i,label] of ["発振","端点に到達","戻り"].entries()){
          const x=left+i*len/2;
          D.line(ctx,x,barY-4,x,barY+4,PL.col("text-dim"),1.5);
          D.text(ctx,label,x,barY+15,{align:"center",size:11,color:PL.col("text-dim")});
        }
        D.disc(ctx,left+len*PL.clamp(travel/2,0,1),barY,4.8,{fill:c,stroke:"#fff"});
        if(tau===0) {
          const mx=handX-7*sig;
          ctx.save(); ctx.strokeStyle=c; ctx.setLineDash([5,4]); ctx.lineWidth=2;
          ctx.beginPath();
          for(let j=-36;j<=36;j++){
            const dx=j*sig/12;
            ctx.lineTo(mx+dx,ropeY-gf(dx));
          }
          ctx.stroke(); ctx.restore();
          D.arrow(ctx,mx-2*sig,ropeY-.6*A,mx-5*sig,ropeY-.6*A,{color:c});
          D.text(ctx,"入射パルスの模式図",mx,ropeY-A-9,{size:11,color:c,align:"center",weight:"700"});
          D.line(ctx,handX+6*s,ropeY-A,handX+6*s,ropeY,PL.col("danger"),1.6,[3,3]);
          D.text(ctx,amp0.toFixed(1)+" cm",handX+10*s,ropeY-A-20,{align:"center",size:11,weight:"700",color:PL.col("danger")});
        } else if (img > wallX + sig * 0.5) {
          const lx = PL.clamp(img, wallX + 60 * s, handX - 60 * s);
          D.text(ctx, fixed ? "反射波は上下が逆（位相差 180°）→" : "反射波は上下そのまま（同じ位相）→", lx, ropeY + (fixed ? A + 30 * s : -A - 22 * s), { color: fixed ? PL.col("danger") : c, size: 12, align: "center", weight: "700" });
        } else if (cpos < handX - sig) {
          D.text(ctx, "← 入射パルス", PL.clamp(cpos, wallX + 50 * s, handX - 50 * s), ropeY - A - 18 * s, { color: PL.col("warn"), size: 11, align: "center" });
        }
        AP.readoutPill(ctx, 18, 18, "反射の位相", fixed ? "180°（逆の位相）" : "0°（同じ位相）", c, 118);
      }
    });
  }});
})();
