/* 模組十二 · 近代物理與宇宙學 */
(function () {
  "use strict";
  const PL = window.PhysicsLab, D = PL.draw, TAU = PL.TAU;
  const AP = () => PL.apparatus || {};
  const MC = () => PL.col("m-color", "#ffb74d");
  // 滑桿和步進器共用相對拖曳，horiz 為左右拖動。
  const relGrip = (s, k, label, horiz) => {
    let st = null;
    const val = (x, y) => { if (!st) st = { x, y, v: s.get() }; return st.v + (horiz ? x - st.x : st.y - y) * k; };
    return { label, slider: s, toValue: val, vertical: !horiz,
      onGrab: () => { st = null; }, onRelease: () => { st = null; } };
  };
  const nmColor = nm => { let r = 0, g = 0, b = 0; if (nm < 440) { r = -(nm - 440) / 60; b = 1; } else if (nm < 490) { g = (nm - 440) / 50; b = 1; } else if (nm < 510) { g = 1; b = -(nm - 510) / 20; } else if (nm < 580) { r = (nm - 510) / 70; g = 1; } else if (nm < 645) { r = 1; g = -(nm - 645) / 65; } else r = 1; return `rgb(${Math.round(r * 255)},${Math.round(g * 255)},${Math.round(b * 255)})`; };

  /* 光電效應 */
  PL.register("photoelectric", { build(root) {
    const L = PL.ui.layout(root, { controls: "bottom", chrome: "quiet" });
    const cv = PL.canvas.create(L.canvasWrap, 0.5, 860, { minH: 258 });
    let time=0, Wf=2.3;
    PL.ui.section(L.controls, "光源");
    const sF = PL.ui.stepper(L.controls, { label: "当てる光の振動数 f", unit: "×10¹⁴ Hz", value: 8, min: 3, max: 12, step: 0.5, digits: 1 });
    const sI = PL.ui.stepper(L.controls, { label: "光の強さ", unit: "%", value: 60, min: 0, max: 100, step: 10 });
    PL.ui.section(L.controls, "金属（仕事関数 W）");
    PL.ui.chipGroup(L.controls, { value: 2.3, mode: "金属（仕事関数 W）", options: [{ value: 2.3, label: "ナトリウム 2.3" }, { value: 2.9, label: "カルシウム 2.9" }, { value: 4.3, label: "亜鉛 4.3" }], onChange: v => { Wf = v; time = 0; } });
    PL.ui.note(L.controls, "エネルギー差 ΔE は、光子 1 個のエネルギーから金属の仕事関数を引いた値です。負なら電子を取り出すのに必要なエネルギーが足りません。光電子が出ないとき、最大運動エネルギーや阻止電圧は測定できません。光源の強度が最大で光電子が出るときの飽和電流を 100% とします。");
    const rK = PL.ui.readout(L.readouts, { label: "最大の運動エネルギー Kmax", unit: "eV", allowMissing: true });
    const rF0 = PL.ui.readout(L.readouts, { label: "限界振動数 f₀", unit: "×10¹⁴ Hz" });
    const rVs = PL.ui.readout(L.readouts, { label: "阻止電圧 Vₛ", unit: "V", allowMissing: true });
    const rW = PL.ui.readout(L.readouts, { label: "仕事関数 W", unit: "eV" });
    const rMargin = PL.ui.readout(L.readouts, { label: "エネルギー差 ΔE", unit: "eV" });
    const rCurrent = PL.ui.readout(L.readouts, { label: "相対飽和電流", unit: "%", second: true });
    const charts = PL.el("div", "sim-charts", root);
    const w1 = PL.el("div", "sim-chart", charts); PL.el("div", "chart-title", w1).textContent = "最大の運動エネルギー Kmax – 振動数 f";
    const cvK = PL.canvas.create(w1, 0.6); PL.el("div", "cap", w1).textContent = "Kmax = hf − W。金属を変えても傾きは h で、振動数軸との交点 f₀ は仕事関数によって決まる。";
    const w2 = PL.el("div", "sim-chart", charts); PL.el("div", "chart-title", w2).textContent = "光電流 – 電圧 I–V";
    const cvV = PL.canvas.create(w2, 0.6); PL.el("div", "cap", w2).textContent = "逆向きの電圧が阻止電圧 Vₛ に達すると電流は 0 になります（eVₛ = Kmax）。飽和電流は光の強さに比例します。";
    // 換光源：燈管上下拖改頻率（顏色跟著變）；光束左右拖改強度——對照「頻率決定有沒有、強度只決定多少」
    const gF = PL.ui.handle(cv, relGrip(sF, 0.05, "光源（上下に引いて振動数 f を変える）"));
    const gI = PL.ui.handle(cv, relGrip(sI, 0.8, "光の束（左右に引いて光の強さを変える）", true));
    const Eph = () => 0.414 * sF.get(), Kmax = () => Math.max(0, Eph() - Wf), f0 = () => Wf / 0.414;
    // The I–V sketch is a piecewise linear guide. Without illumination or
    // above-threshold photons both halves of the curve are identically zero.
    const Isat = () => Kmax() > 0 ? sI.get() / 100 : 0;
    function scene() {
      const { ctx, W, H } = cv; cv.clear(); D.bg(cv);
      const A = PL.apparatus, light = PL.theme.isLight(), small = W < 490;
      const freq = sF.get(), level = sI.get(), nm = 2998 / freq;
      const col = nm > 780 ? "rgb(193,63,36)" : nm < 380 ? "rgb(175,110,255)" : nmColor(PL.clamp(nm, 400, 700));
      const cath = Math.min(132,W*.27), anode = W - Math.min(81,W*.176);
      const top = 81, bottom = H-64, cy = (top+bottom)/2, r = Math.min(84,(bottom-top)/2);
      const left = cath-42, right = anode+42;
      const enough = Kmax()>0, emit = Isat()>0;
      const gray = PL.col("text-dim"), ink = PL.col("text"), green = PL.col("accent"), sky = PL.col("accent-2");
      const name = Wf < 2.6 ? "陰極（ナトリウム）" : Wf < 3.5 ? "陰極（カルシウム）" : "陰極（亜鉛）";
      const text = (label,x,y,color=ink,size=12,align="center") =>
        D.text(ctx,label,x,y,{color,align,size,weight:"650"});
      const box = (x,y,w,h,tint,radius=3) => {
        ctx.fillStyle=tint; A.rrPath(ctx,x,y,w,h,radius);ctx.fill();
      };
      const brushed = (x,y,w,h,tints) => {
        const g=ctx.createLinearGradient(x,0,x+w,0);
        tints.forEach((c,i)=>g.addColorStop(i/(tints.length-1),c));box(x,y,w,h,g,Math.min(3,w/3));
      };
      A.benchTop(ctx,W,H,H-12,{bench:"steel",panels:false});
      const metal = ["#374b62","#7891a7","#ecf3f9","#a1b8cb","#41546b"];
      // The evacuated glass envelope has a dark axial viewing port. All
      // parts use the same two coordinates as the data for the 3D view.
      for(const x of [cath-18,anode+18]){
        brushed(x-7,cy+r*.60,14,H-cy-r*.60-15,metal);
        box(x-24,H-19,48,8,"#2b4056");A.steel(ctx,x-19,H-22,38,4);
      }
      const glass=ctx.createLinearGradient(0,cy-r,0,cy+r);
      ["#73a7bf","#244863","#12293e","#112338","#1f415a","#527d97"].forEach((c,i)=>glass.addColorStop(i/5,c));
      box(left,cy-r,right-left,2*r,glass,Math.min(r,39));
      ctx.strokeStyle=light?"#475e76":"#9ac3d9";ctx.lineWidth=1.5;ctx.stroke();
      PL.theme.note(ctx,"#193149",left,cy-r,right-left,2*r);
      for(let i=1;i<10;i++){
        const x=cath+(anode-cath)*i/10;
        ctx.fillStyle="rgba(188,222,255,0.17)";
        ctx.fillRect(x,cy-r+10,1,i===5?11:5);ctx.fillRect(x,cy+r-15,1,5);
      }
      ctx.fillStyle="rgba(202,236,255,0.36)";
      ctx.fillRect(cath+6,cy-r+4,anode-cath-12,2);
      ctx.fillRect(cath+6,cy+r-5,anode-cath-12,1);
      for(const [x,side] of [[cath,-1],[anode,1]]){
        brushed(x+side*21-8,cy-r-2,16,2*r+4,metal);
        brushed(x+side*28-3,cy-r+1,6,2*r-2,["#794221","#ffd797","#a66328"]);
        for(const sy of [-1,1])A.brassDisc(ctx,x+side*21,cy+sy*(r-10),3.2);
        A.steel(ctx,Math.min(x,x+side*21),cy-6,21,12);
      }
      brushed(cath-10,cy-r*.72,12,r*1.44,Wf<2.6?["#a16332","#fbc170","#fff0c6","#bd7537"]:Wf<3.5?metal:["#667283","#d0e8ed","#4a6177"]);
      brushed(anode-2,cy-r*.72,12,r*1.44,metal);
      // Incoming photons enter obliquely from inside the front window.
      const lx=cath+Math.min((anode-cath)*.39,103),ly=cy-r+4,angle=Math.atan2(cy-ly,cath-lx);
      gF.place(lx+18*Math.cos(angle),ly+18*Math.sin(angle));
      gI.place(cath+13,cy+r*.31);
      if(level>0){
        ctx.save();
        ctx.fillStyle=col;ctx.globalAlpha=.07+level*.002;
        ctx.beginPath();ctx.moveTo(lx,ly);ctx.lineTo(cath+2,cy-r*.45);ctx.lineTo(cath+2,cy+r*.45);ctx.fill();
        ctx.globalAlpha=.9;ctx.strokeStyle=col;ctx.lineWidth=2;
        const n=level/10;
        for(let i=0;i<n;i++){
          const end=cy+Math.sin(i*2.4)*r*.43, t=(time*.7+i*.618+.63)%1;
          const x=lx+(cath+3-lx)*t,y=ly+(end-ly)*t;
          ctx.beginPath();ctx.moveTo(x+5,y-4);ctx.lineTo(x,y);ctx.stroke();
          ctx.beginPath();ctx.arc(x,y,2.7,0,TAU);ctx.fill();
        }
        ctx.restore();
      }
      ctx.save();ctx.translate(lx,ly);ctx.rotate(angle);
      A.steel(ctx,-24,-12,30,24);box(-27,-10,8,20,"#263e52");
      for(let i=0;i<4;i++)box(-17+i*5,-13,2,26,"#476079",1);
      A.steel(ctx,6,-8,14,16,21);box(18,-7,4,14,level?col:"#455563");
      ctx.restore();
      // An evenly spaced stream represents steady illumination even while
      // paused. Flux sets the count. Only Kmax controls speed along the gap.
      const electrons=[];
      if(emit)for(let i=0;i<level/10;i++){
        const u=(time*.39*Math.sqrt(Kmax())+(i+.43)/(level/10))%1;
        const x=cath+7+(anode-cath-16)*u, y=cy+Math.sin(i*2.4)*r*.39;
        electrons.push({x,y,vy:Math.sin(i*1.7)*2});
        ctx.save();ctx.fillStyle="#74ffdc";ctx.shadowColor="#2efce0";ctx.shadowBlur=9;
        ctx.beginPath();ctx.arc(x,y,4.5,0,TAU);ctx.fill();ctx.shadowBlur=0;
        ctx.fillStyle="#06382e";ctx.fillRect(x-2.8,y-.85,5.6,1.7);ctx.restore();
      }
      const tip=!level?"消灯中":!enough?"f < f₀：光電子は出ない":"Kmax = "+PL.fmt(Kmax(),2)+" eV";
      const meterX=Math.min(W/2+15,(cath+anode)*.5), meterY=H-26;
      const circuit=light?"#43576e":"#bacada";
      ctx.save();ctx.strokeStyle=circuit;ctx.lineWidth=2.5;
      ctx.beginPath();ctx.moveTo(cath,cy+r*.72);ctx.lineTo(cath,meterY);
      ctx.lineTo(anode,meterY);ctx.lineTo(anode,cy+r*.72);ctx.stroke();ctx.restore();
      box(meterX-72,meterY-13,144,26,"#0e2537",6);
      PL.theme.note(ctx,"#0e2537",meterX-72,meterY-13,144,26);
      ctx.save();ctx.fillStyle=emit?"#7afadb":"#ffd399";
      ctx.font="600 "+(small?11.5:12.5)+"px system-ui";ctx.textAlign="center";
      ctx.fillText(tip,meterX,meterY+4);ctx.restore();
      text(name,cath+6,cy+r+17,gray,11.5,"left");
      text("集電極",anode-6,cy+r+17,gray,11.5,"right");
      text("λ = "+PL.fmt(nm,0)+" nm"+(nm>780?"（赤外線）":nm<380?"（紫外線）":"（可視光）"),12,20,ink,12,"left");
      text("真空の光電管",W-13,20,gray,12,"right");
      // Photon budget and the work-function marker share the same eV scale.
      const unit=(W-26)/5;
      box(13,32,W-26,6,light?"#c3d0d9":"#35475c");
      box(13,32,Math.min(Eph(),Wf)*unit,6,sky);
      if(enough)box(13+Wf*unit,32,Kmax()*unit,6,green,1);
      ctx.fillStyle=ink;ctx.fillRect(12+unit*Wf,28,2,14);
      text("hf "+PL.fmt(Eph(),2)+" eV",13,53,sky,11.5,"left");
      text("W "+PL.fmt(Wf,1)+" eV",13+unit*Wf,53,ink,11.5);
      // A dark tube measures zero current. K and stopping voltage are
      // undefined there. Only the signed energy balance can be negative.
      rK.set(emit ? Kmax() : !level ? "消灯中" : "光電子なし",2);
      rF0.set(f0(),1);
      rVs.set(emit ? Kmax() : "該当なし",2);
      rW.set(Wf,1);
      rMargin.set(Eph()-Wf,2);
      rCurrent.set(Isat()*100,0);
      cv.state={Wf,nm,cath,anode,cy,electrons,saturation:Isat()};
    }
    function chartK() {
      const { W, H } = cvK; cvK.clear();
      const g = PL.graph(cvK, { x: 34, y: 14, w: W - 46, h: H - 34 }, { x0: 0, x1: 12, y0: -0.5, y1: 4 });
      g.frame({ xlabel: "f (×10¹⁴)", ylabel: "Kmax (eV)" }); g.grid(6, 4);
      [2.3, 2.9, 4.3].forEach(wf => g.curve([[wf/0.414,0],[12,0.414*12-wf]], { color: wf === Wf ? MC() : PL.col("text-faint"), width: wf === Wf ? 2.6 : 1.2, dash: wf === Wf ? undefined : [4,4] }));
      g.hline(0, { color: PL.col("text-faint"), width: 1 });
      g.vline(f0(), { color: "rgba(255,255,255,0.25)", dash: [3, 3] }); g.label(f0() + 0.2, 3.5, "f₀", { color: PL.col("text-faint"), size: 10 });
      if(Isat()>0)g.dot(sF.get(), Kmax(), { color: PL.col("accent-2"), glow: PL.col("accent-2") });
      else g.label(sF.get()<7?5.5:6,2.8,sI.get()?"光電子なし":"消灯中",{color:PL.col("text"),size:12});
    }
    function chartV() {
      const { W, H } = cvV; cvV.clear();
      const g = PL.graph(cvV, { x: 30, y: 14, w: W - 42, h: H - 34 }, { x0: -3, x1: 3, y0: 0, y1: 1.15 });
      g.frame({ xlabel: "V", ylabel: "I" }); g.grid(6, 4);
      const Vs = Kmax(), Is = Isat();
      g.fn(V => V >= 0 ? Is : (V <= -Vs ? 0 : Is * (1 + V / (Vs || 1e-3))), { color: MC(), width: 2.2, samples: 120 });
      if (Is > 0) { g.vline(-Vs, { color: "rgba(255,255,255,0.25)", dash: [3, 3] }); g.label(-Vs, 1.05, "−Vₛ", { color: PL.col("text-faint"), size: 10, dx: 2 }); }
    }
    const signature=()=>[sF.get(),sI.get(),Wf,PL.theme.name()].join("|");
    let last;
    function plots(){ chartK();chartV();last=signature(); }
    function drawAll() { scene(); plots(); }
    cv.onResize(drawAll); cvK.onResize(drawAll); cvV.onResize(drawAll);
    const anim = PL.loop(dt => {
      if(dt)time+=dt;
      // Only the particles move. Repaint the plots on a parameter change.
      scene();
      if(last!==signature())plots();
    });
    anim.start();
    return { stop() { anim.stop(); cv.destroy(); cvK.destroy(); cvV.destroy(); }, rerender: drawAll };
  }});




  /* 原子核與放射性半衰期 */
  PL.register("halflife", { build(root) {
    const L = PL.ui.layout(root, { chrome: "quiet" });
    const cv = PL.canvas.create(L.canvasWrap, 0.6);
    const N0 = 144; let t = 0, nuclei = [], history = [];
    const sT = PL.ui.slider(L.controls, { label: "半減期 T½", min: 1, max: 6, step: 0.5, value: 3, unit: "s", digits: 1, onInput: () => { reset(); draw(); }, onReset: reset });
    const row = PL.ui.buttonRow(L.controls);
    PL.ui.button(row, "崩壊を始める", () => { anim.start(); }, { primary: true });
    PL.ui.button(row, "リセット", reset);
    const rN = PL.ui.readout(L.readouts, { label: "残っている原子核の数", unit: "個" });
    const rHl = PL.ui.readout(L.readouts, { label: "たった半減期の回数", unit: "個" });
    const r10 = PL.ui.readout(L.readouts, { label: "10 秒後の平均の残り", unit: "個" });      // 不必等它衰變完，就看得出半衰期長短差多少
    function reset() { t = 0; history = [[0, N0]]; nuclei = []; for (let i = 0; i < N0; i++) nuclei.push(1); }
    reset();
    /* 曲線上「剩一半」的那一點：左右拖改半衰期。橫軸跟著 T½ 縮放，所以用相對拖曳（每 80 px 加倍） */
    let grab = null;
    const gT = PL.ui.handle(cv, { label: "半減期の点（左右に引く）",
      onGrab: () => { grab = null; },
      onDrag: x => {
        if (!grab) grab = { x, T: sT.get() };
        const v = PL.clamp(Math.round(grab.T * Math.pow(2, (x - grab.x) / 80) * 2) / 2, 1, 6);
        if (v !== sT.get()) { sT.el.value = String(v); sT.el.dispatchEvent(new Event("input", { bubbles: true })); }
      } });
    function draw() {
      const { ctx, W, H } = cv; cv.clear(); D.bg(cv);
      const remain = nuclei.reduce((a, b) => a + b, 0);
      // 核格
      const AP = PL.apparatus;
      /* 教室裡的經典模擬：一盤 144 枚硬幣，每隔一段時間搖一次，翻成反面（灰色）就代表那顆核衰變了 */
      AP.deskTop(ctx, 0, 0, W, H);
      const cols = 12, trayW = W * 0.44, cellW = (trayW - 24) / cols, r = Math.min(cellW * 0.42, 13);
      const rowsN = Math.ceil(N0 / cols), trayH = rowsN * cellW + 24;
      ctx.fillStyle = "rgba(0,0,0,0.22)"; ctx.fillRect(16, 20, trayW, trayH);
      ctx.fillStyle = PL.theme.isLight() ? "#7a4a2a" : "#4a2e1c"; ctx.fillRect(12, 16, trayW, trayH);
      ctx.fillStyle = PL.theme.isLight() ? "#2f6b4a" : "#1f4a34"; ctx.fillRect(22, 26, trayW - 20, trayH - 20);
      PL.theme.note(ctx, "#2a5e42", 22, 26, trayW - 20, trayH - 20);
      nuclei.forEach((alive, i) => {
        const cxp = 24 + (i % cols) * cellW + cellW / 2, cyp = 28 + Math.floor(i / cols) * cellW + cellW / 2;
        const g2 = ctx.createRadialGradient(cxp - r * 0.3, cyp - r * 0.35, 1, cxp, cyp, r);
        if (alive) { g2.addColorStop(0, "rgb(255,236,150)"); g2.addColorStop(0.7, "rgb(214,166,60)"); g2.addColorStop(1, "rgb(150,108,30)"); }
        else { g2.addColorStop(0, "rgb(214,218,224)"); g2.addColorStop(0.7, "rgb(150,156,166)"); g2.addColorStop(1, "rgb(100,106,116)"); }
        ctx.fillStyle = g2; ctx.beginPath(); ctx.arc(cxp, cyp, r, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = alive ? "rgba(120,84,20,0.7)" : "rgba(70,74,82,0.7)"; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.arc(cxp, cyp, r * 0.72, 0, Math.PI * 2); ctx.stroke();
      });
      D.text(ctx, "金色＝まだ崩壊していない　灰色＝崩壊した", 16, trayH + 36, { color: PL.col("text"), size: 10.5, weight: "700" });
      // 衰變曲線
      const bx = W * .525, by = 28, bw = W - bx - 20, bh = H - 53, Tm = sT.get() * 5;
      const g = PL.graph(cv, { x: bx, y: by, w: bw, h: bh }, { x0: 0, x1: Tm, y0: 0, y1: N0 });
      g.frame({ title: "残っている原子核の数 – 時間", xlabel: "t (s)", ylabel: "N" }); g.grid(5, 4);
      g.fn(tt => N0 * Math.pow(0.5, tt / sT.get()), { color: MC(), width: 2.2, dash: [6, 4] });
      D.line(ctx, bx, by + bh / 2, bx + bw / 5, by + bh / 2, PL.col("text-dim"), 1.2, [3, 3]);
      D.ring(ctx, bx + bw / 5, by + bh / 2, 5.5, MC(), 2);
      D.text(ctx, "T½ = " + PL.fmt(sT.get(), 1) + " s", bx + bw / 5 + 9, by + bh / 2 - 5, { color: MC(), size: 12, weight: "700" });
      D.text(ctx, "破線は理論平均", bx + bw - 10, by + 22, { color: MC(), size: 11, align: "right" });
      if (t > 0) g.curve(history.concat([[t, remain]]), { color: PL.col("accent-2"), width: 2 });
      for (let k = 1; k <= 4; k++) { g.vline(k * sT.get(), { color: "rgba(255,255,255,0.15)", dash: [2, 3], width: 1 }); }
      g.dot(Math.min(t, Tm), remain, { color: PL.col("accent-2"), glow: PL.col("accent-2") });
      gT.place(bx + bw / 5, by + bh / 2);
      rN.set(remain, 0); rHl.set(t / sT.get(), 2); r10.set(N0 * Math.pow(0.5, 10 / sT.get()), 0);
      cv.state = { nuclei, t };
    }
    const anim = PL.loop(dt => {
      if (dt) {
        const T = sT.get(), step = PL.clamp(T * 5 - t, 0, dt);
        t += step;
        const pDecay = 1 - Math.pow(.5, step / T);
        nuclei = nuclei.map(a => a && Math.random() < pDecay ? 0 : a);
        const count = nuclei.reduce((sum, n) => sum + n, 0), last = history[history.length - 1][1];
        if (count !== last) history.push([t, last], [t, count]);
        if (t >= T * 5) anim.stop();
      }
      draw();
    });
    cv.onResize(draw); draw();
    return { stop() { anim.stop(); cv.destroy(); }, rerender: draw };
  }});


  /* 密立根油滴實驗 */
  PL.register("millikan", { build(root) {
    const L = PL.ui.layout(root, { chrome: "quiet" });
    const cv = PL.canvas.create(L.canvasWrap, 0.72);
    const e = 1.6e-19, g = 9.8, d = 0.01;
    /*
     * 每顆油滴帶 n 個基本電荷，並且一定能在電源的範圍內懸浮（180–520 V）。
     * 以前質量是另外亂數決定的，常常要 700 V、900 V 才撐得住，學生怎麼調都調不到。
     */
    let y = .5, n = 3, mass = massFor(3, 360), held = 0; const log = [];
    function massFor(k, vBal) { return k * e * vBal / (d * g); }
    const sV = PL.ui.slider(L.controls, { label: "電圧 V", min: 0, max: 600, step: 5, value: 200, unit: "V", digits: 0 });
    PL.ui.button(PL.ui.buttonRow(L.controls), "別の油滴にする", () => { let k; do k = 1 + Math.floor(Math.random() * 5); while (k === n); n = k; mass = massFor(n, 180 + Math.random() * 340); y = .5; held = 0; draw(); }, { primary: true });
    PL.ui.note(L.controls, "油滴は負に帯電しているので、電気力は電場と逆向きです。電圧を調整して油滴を浮かせ、電荷の大きさ q = mgd/V を比べよう（極板間隔 1 cm）。測定値は数直線のどの目盛りに集まるだろう。");
    const rM = PL.ui.readout(L.readouts, { label: "油滴の重さ mg", unit: "×10⁻¹⁴ N" });
    const rQ = PL.ui.readout(L.readouts, { label: "油滴の電気量 q = mgd/V", unit: "×10⁻¹⁹ C" });
    const rN = PL.ui.readout(L.readouts, { label: "電気素量の", unit: "倍" });
    const rF = PL.ui.readout(L.readouts, { label: "電気力は重力の", unit: "倍" });         // 調到 1 倍就懸浮
    const rState = PL.ui.readout(L.readouts, { label: "状態" });
    // 極板上下拖調電壓找懸浮點（放在下極板，提示框才不會被畫布頂端切掉）；油滴本身可以拖回視野中央再觀察
    let mg = null;
    const gV = PL.ui.handle(cv, relGrip(sV, 2, "極板の電圧（上下に引いて V を調節）"));
    const gDrop = PL.ui.handle(cv, { label: "油滴（視野にもどしてもう一度観察）", onDrag: (x, py) => { if (mg) { y = PL.clamp((mg.botY - 14 - py) / mg.span, 0, 1); draw(); } } });
    function draw() {
      const { ctx, W, H } = cv; cv.clear(); D.bg(cv);
      const q = n * e, E = sV.get() / d, Fnet = q * E - mass * g;
      const topY = 40, botY = H - 84, cx = W / 2;
      const AP = PL.apparatus;
      /* 密立根裝置：兩片黃銅平行板（中間夾透明絕緣環），側面打光，用顯微鏡看油滴 */
      AP.labRoom(ctx, W, H, H - 56, {});
      AP.brass(ctx, cx - 100, topY - 12, 200, 12); AP.brass(ctx, cx - 100, botY, 200, 12);
      ctx.fillStyle = "rgba(210,236,248,0.18)"; ctx.fillRect(cx - 92, topY, 184, botY - topY);
      ctx.strokeStyle = PL.theme.isLight() ? "rgba(90,130,160,0.5)" : "rgba(206,232,244,0.5)"; ctx.lineWidth = 1.5;
      ctx.strokeRect(cx - 92, topY, 184, botY - topY);
      AP.steel(ctx, cx - 60, botY + 12, 120, H - 56 - botY - 12, 6);
      const midY = (topY + botY) / 2, supplyW = Math.min(123, cx - 128);
      // Field is down. The charge is negative, so the electric force is up.
      if (E > 0) {
        for (const dx of [-71, 67]) {
          const off = cx + dx, shade = PL.theme.isLight() ? "#667e95" : "#82aeca";
          D.arrow(ctx, off, topY + 12, off, botY - 13, { color: shade, width: 1.2 + sV.get() / 440, dash: [5, 3], head: 8 });
          D.text(ctx, "E", off + 8, midY + 4, { color: shade, size: 11 });
        }
        for (let dx = -76; dx <= 76; dx += 38) {
          for (const [yy, sign] of [[topY - 6, "+"], [botY + 6, "−"]]) {
            D.text(ctx, sign, cx + dx, yy + 4, { size: 11, align: "center", color: "#3a2b1b", weight: "700" });
          }
        }
      }
      // Scale on the glass is independent of viewport size.
      const wall = cx + 91;
      for (let n = 0; n <= 10; n++) {
        const yy = topY + (botY - topY) * n / 10;
        D.line(ctx, wall - (n % 5 ? 5 : 11), yy, wall, yy, PL.col("text-dim"), 1.1);
      }
      D.text(ctx, "d = 1 cm", wall + 16, topY + 19, { color: PL.col("text"), size: 12, weight: "700" });
      if (supplyW > 76) {
        const sx = cx - 116 - supplyW, sy = botY - 39;
        const ps = AP.powerSupply(ctx, sx, sy, supplyW, 61, sV.get() + " V", { knob: sV.get() / 600 });
        AP.cable(ctx, [ps.red, { x: sx - 7, y: botY + 9 }, { x: sx - 7, y: topY - 6 }, { x: cx - 98, y: topY - 6 }], "#bb3f30", 2, 1);
        AP.cable(ctx, [ps.black, { x: cx - 110, y: botY + 6 }, { x: cx - 98, y: botY + 6 }], "#242b37", 2, 1);
        AP.steel(ctx, cx - 137, midY + 20, 9, Math.max(1, sy - midY - 20), 5);
      }
      AP.steel(ctx, cx + 132, midY + 8, 9, botY - midY + 9, 9);
      AP.steel(ctx, cx + 108, botY + 17, 66, 11, -4);
      AP.steel(ctx, cx - 5, topY - 22, 10, 11, 5);
      D.rect(ctx, cx - 4, topY - 27, 29, 7, { fill: "#384451", r: 4 });
      D.disc(ctx, cx + 30, topY - 24, 9, { fill: "#222731", stroke: "#4b5866" });
      // 側光燈與顯微鏡
      AP.lampHouse(ctx, cx - 120, (topY + botY) / 2, 0.7, "rgb(255,248,225)");
      ctx.save(); ctx.globalAlpha = 0.18; ctx.fillStyle = "#fff6d0";
      ctx.beginPath(); ctx.moveTo(cx - 118, (topY + botY) / 2 - 6); ctx.lineTo(cx + 92, (topY + botY) / 2 - 40); ctx.lineTo(cx + 92, (topY + botY) / 2 + 40); ctx.lineTo(cx - 118, (topY + botY) / 2 + 6); ctx.fill(); ctx.restore();
      AP.steel(ctx, cx + 110, (topY + botY) / 2 - 9, 70, 18, 10);
      AP.steel(ctx, cx + 176, (topY + botY) / 2 - 13, 16, 26, -4);
      D.text(ctx, "顕微鏡", cx + 146, (topY + botY) / 2 - 16, { color: PL.col("text-dim"), size: 10, align: "center" });
      if (E > 0) { D.text(ctx, "＋ " + sV.get() + " V", cx - 100, topY - 18, { color: "#d9463b", size: 11, weight: "700" }); D.text(ctx, "－", cx - 100, botY + 26, { color: "#2f6fd0", size: 12, weight: "700" }); }
      else D.text(ctx, "0 V", cx - 100, topY - 18, { color: PL.col("text-dim"), size: 11, weight: "700" });
      const span = Math.max(1, botY - topY - 28), dropY = botY - 14 - span * y;
      mg = { botY, span }; gV.place(cx + 70, botY + 6); gDrop.place(cx, dropY);
      const ratio = q * E / (mass * g);
      // Both forces share a scale even when the droplet approaches a plate.
      const unit = Math.min(34, botY + 7 - dropY, (dropY - topY + 7) / Math.max(ratio, .01));
      D.disc(ctx, cx, dropY, 8, { fill: "#e8b748", stroke: "#8d651e", width: 1, glow: "#ffe08a", glowSize: 10 });
      D.line(ctx, cx - 4, dropY, cx + 4, dropY, "#232323", 1.9);
      D.arrow(ctx, cx + 19, dropY, cx + 19, dropY + unit, { color: PL.col("warn"), width: 2.4, head: 7 });
      D.text(ctx, "mg", cx + 26, Math.min(botY - 6, dropY + unit), { size: 12, color: PL.col("warn") });
      if (E > 0) {
        D.arrow(ctx, cx - 19, dropY, cx - 19, dropY - unit * ratio, { color: "#458cdd", width: 2.4, head: 7 });
        D.text(ctx, "qE", cx - 27, Math.max(topY + 15, dropY - unit * ratio + 5), { size: 12, color: "#458cdd", align: "right" });
      }
      const bal = Math.abs(Fnet) < mass * g * 0.02, qm = mass * g * d / sV.get() / 1e-19;
      /* 量過的油滴標在數線上：電量不會落在兩格中間，這就是「電荷量子化」的證據 */
      const nx0 = 40, nx1 = W - 40, ny = H - 26, X = v => nx0 + (nx1 - nx0) * v / 8.8;
      ctx.fillStyle = PL.theme.isLight() ? "rgb(250,250,247)" : "rgb(24,29,40)"; ctx.fillRect(0, H - 56, W, 56); PL.theme.note(ctx, PL.theme.isLight() ? "rgb(250,250,247)" : "rgb(24,29,40)", 0, H - 56, W, 56);
      D.line(ctx, nx0, ny, nx1, ny, PL.col("text-dim"), 1.4);
      for (let k = 0; k <= 5; k++) {
        D.line(ctx, X(1.6 * k), ny - 6, X(1.6 * k), ny + 5, PL.col("text-dim"), 1.4);
        D.text(ctx, k ? (k > 1 ? k : "") + "e" : "0", X(1.6 * k), ny + 18, { color: PL.col("text-dim"), size: 10.5, align: "center" });
      }
      D.text(ctx, "測った油滴 " + log.length + " 個　電気量 q（×10⁻¹⁹ C）", nx0, H - 42, { color: PL.col("text"), size: 10.5, weight: "700" });
      log.forEach((v, i) => D.disc(ctx, X(v), ny - 5 - 5 * log.slice(0, i).filter(o => Math.abs(o - v) < 0.5).length, 3.6, { fill: MC() }));
      rM.set(mass * g * 1e14, 2); rF.set(q * E / (mass * g), 2);
      rQ.set(bal ? qm : "浮いて止まると求まる", 2); rN.set(bal ? qm / 1.6 : "まず空中で止める", 2);
      if (bal) D.ring(ctx, cx, dropY, 12, PL.col("ok", "#36ad88"), 2);
      D.text(ctx, bal ? "qE = mg" : Fnet > 0 ? "qE > mg" : "qE < mg", cx + 143, midY + 40,
        { size: 12, color: PL.col("text"), weight: "700", align: "center" });
      rState.set(bal ? "止まっている ✓" : Fnet > 0 ? "上がる" : "下がる");
      cv.state = { dropY, topY, botY, bal, log };
    }
    const anim = PL.loop(dt => { if (dt) { const q = n * e, E = sV.get() / d, Fnet = q * E - mass * g; y = PL.clamp(y + (Fnet / (mass * g)) * dt * 42 / Math.max(1, cv.H - 152), 0, 1);
      // 懸浮滿半秒就記一筆，同一顆油滴只記一次
      if (held >= 0) { held = Math.abs(Fnet) < mass * g * 0.02 ? held + dt : 0; if (held > 0.5) { log.push(mass * g * d / sV.get() / 1e-19); if (log.length > 40) log.shift(); held = -1; } } } draw(); });
    cv.onResize(draw); anim.start();
    return { stop() { anim.stop(); cv.destroy(); }, rerender: draw };
  }});

  /* 拉塞福散射（金箔實驗）—— 放大到一顆金原子核附近
   *
   * 舊版的背景是網格底，α 粒子軌跡用半透明白線——淺色主題下幾乎看不見；
   * 粒子一格跑 150 px，軌跡只剩幾個折點；畫面剛打開時也空空的。
   * 現在：
   *   · 主畫面是固定暗色的「放大視窗」（兩種主題一樣），金原子的電子雲只是淡淡一團
   *   · 小步長積分，散射角符合 tan(θ/2) = K/(v²b)（K ∝ Z）：b 越小偏得越多，正對時彈回
   *   · 粒子束均勻鋪滿視窗：多數幾乎直走，極少數被彈回
   *   · 飛出視窗處閃一下（硫化鋅螢光屏的閃光），右下角累計各角度的次數
   *   · 進場先預跑幾秒，一打開就看得到殘影
   */
  PL.register("rutherford", { build(root) {
    const L = PL.ui.layout(root, { chrome: "quiet" });
    const cv = PL.canvas.create(L.canvasWrap, 0.66);
    const V0 = 260, bins = [0, 0, 0, 0];               // 0–10°、10–30°、30–90°、90–180°
    let alphas = [], ghosts = [], flashes = [], hi = null, seed = 7, acc = 0;
    let comparing = false;
    const exitComparison = () => {
      if (!comparing) return;
      comparing = false; ghosts = []; flashes = []; bins.fill(0);
    };
    const sZ = PL.ui.slider(L.controls, { label: "原子核の電荷 Z", min: 20, max: 90, step: 1, value: 79, unit: "", digits: 0, onInput: () => { exitComparison(); } });
    const sB = PL.ui.slider(L.controls, { label: "衝突パラメータ b", min: 0, max: 240, step: 8, value: 80, unit: "fm", digits: 0, onInput: () => { exitComparison(); if (hi) hi.hl = false; hi = spawn(bpx(), true); alphas.push(hi); } });
    PL.ui.note(L.controls, "多くの α 粒子（5 MeV）はほぼまっすぐ通ります。衝突パラメータ b が小さく原子核に近いほど、散乱角は大きく、正面ではね返されます。右下は蛍光板の角度ごとの光った回数です。1 fm = 10⁻¹⁵ m。");
    const rAng = PL.ui.readout(L.readouts, { label: "この粒子の散乱角", unit: "°" });
    const rMin = PL.ui.readout(L.readouts, { label: "原子核に最も近づく距離", unit: "fm" });
    const FM = 4, bpx = () => sB.get() / FM;         // 畫面上 1 px = 4 fm：Z = 79、5 MeV 時 kq₁q₂/2E = 23 fm，正好是下面的 5.75 px
    // 抓住入射的那條瞄準線上下移：離「正對原子核的中線」多遠就是瞄準參數 b
    const grip = PL.ui.handle(cv, { slider: sB, label: "ねらいの線（上下に引いて衝突パラメータ b を変える）", toValue: (x, y) => (cv.H / 2 - y) * FM });
    const rBack = PL.ui.readout(L.readouts, { label: "はね返った（>90°）割合", unit: "%" });
    const rnd = () => { seed = (seed * 1664525 + 1013904223) | 0; return ((seed >>> 8) & 0xffffff) / 0xffffff; };
    const nucleus = () => ({ x: cv.W * 0.58, y: cv.H / 2 });
    const Kof = () => sZ.get() / 79 * 5.75 * V0 * V0;    // Z = 79、b = 40 fm（10 px）時散射角約 60°
    const theta = b => b <= 0 ? 180 : 2 * Math.atan(Kof() / (V0 * V0 * b)) * 180 / Math.PI;
    function spawn(b, highlight) { const N = nucleus(); return { x: -8, y: N.y - b, vx: V0, vy: 0, tr: [-8, N.y - b], hl: highlight }; }
    function step(p, dt) {
      const N = nucleus(), K = Kof(), n = 8, h = dt / n;
      for (let i = 0; i < n; i++) {
        const dx = p.x - N.x, dy = p.y - N.y, r2 = dx * dx + dy * dy + 9, r = Math.sqrt(r2), a = K / r2;
        p.vx += a * dx / r * h; p.vy += a * dy / r * h; p.x += p.vx * h; p.y += p.vy * h;
      }
      p.tr.push(p.x, p.y); if (p.tr.length > 600) p.tr.splice(0, 2);
    }
    function tick(dt) {
      const W = cv.W, H = cv.H;
      acc += dt * 5;
      while (acc >= 1) { acc -= 1; alphas.push(spawn((rnd() * 2 - 1) * H * 0.48, false)); }
      alphas.forEach(p => step(p, dt));
      alphas = alphas.filter(p => {
        if (p.x < W + 10 && p.x > -20 && p.y > -10 && p.y < H + 10) return true;
        const deg = Math.atan2(Math.abs(p.vy), p.vx) * 180 / Math.PI;
        bins[deg < 10 ? 0 : deg < 30 ? 1 : deg < 90 ? 2 : 3]++;
        flashes.push({ x: PL.clamp(p.x, 3, W - 3), y: PL.clamp(p.y, 3, H - 3), age: 0 });
        ghosts.push({ tr: p.tr, age: 0, hl: p.hl }); if (ghosts.length > 24) ghosts.shift();
        return false;
      });
      if (!alphas.includes(hi)) { hi = spawn(bpx(), true); alphas.push(hi); }
      flashes.forEach(f => f.age += dt / 0.9); flashes = flashes.filter(f => f.age < 1);
      ghosts.forEach(g => g.age += dt); ghosts = ghosts.filter(g => g.age < 6);
    }
    // 靜態投影採同一組入射條件，取標記粒子到達螢光屏的一刻。
    // 和兩個讀數共用理想庫侖斥力解。雙曲線的徑距 r = K + R cosh(u)，
    // u = 0 恰為最近點，遠處切線的轉角為 2 atan(K/b)，正碰時沿原路折返。
    // 如此截短手機上的視野也不會改變入射能量、最近點與計數。
    function exposure(b, hl, age) {
      const N = nucleus(), K = Kof() / (V0 * V0), R = Math.hypot(K, b), tr = [];
      for (let j = -250; j <= 250; j++) {
        const u = j / 25, r = K + R * Math.cosh(u), e = Math.exp(u) / R;
        const x = N.x + b * b * e - r, y = N.y - b * (1 + K * e);
        if (x < 0 || x > cv.W || y < 0 || y > cv.H) {
          if (!tr.length) continue;
          const ax = tr[tr.length - 2], ay = tr[tr.length - 1];
          const f = Math.min(x < 0 ? ax / (ax - x) : x > cv.W ? (cv.W - ax) / (x - ax) : 1,
            y < 0 ? ay / (ay - y) : y > cv.H ? (cv.H - ay) / (y - ay) : 1);
          tr.push(ax + f * (x - ax), ay + f * (y - ay));
          break;
        }
        if (!tr.length) tr.push(0, y);
        tr.push(x, y);
      }
      const deg = theta(Math.abs(b));
      if (tr.length < 4) return;
      bins[deg < 10 ? 0 : deg < 30 ? 1 : deg < 90 ? 2 : 3]++;
      ghosts.push({ tr, hl, age });
      if (hl) flashes.push({ x: PL.clamp(tr[tr.length - 2], 3, cv.W - 3), y: PL.clamp(tr[tr.length - 1], 3, cv.H - 3), age: 0 });
    }
    function restart() {
      alphas = []; ghosts = []; flashes = [];
      if (comparing) {
        hi = null; bins.fill(0); acc = 0;
        const saved = seed;
        seed = 7;
        for (let i = 0; i < 5; i++) exposure((rnd() * 2 - 1) * 80, false, 4.5 - i * .6);
        seed = saved;
        exposure(bpx(), true, 0);
        return;
      }
      hi = spawn(bpx(), true); alphas.push(hi);
      for (let i = 0; i < 200; i++) tick(1 / 60);
    }
    function trail(ctx, tr, color, w) {
      if (tr.length < 4) return;
      ctx.strokeStyle = color; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(tr[0], tr[1]);
      for (let i = 2; i < tr.length; i += 2) ctx.lineTo(tr[i], tr[i + 1]);
      ctx.stroke();
    }
    function draw() {
      const { ctx, W, H } = cv; cv.clear();
      const AP = PL.apparatus, N = nucleus(), Z = sZ.get(), nr = 4 + 4 * Math.cbrt(Z / 79), b = bpx();
      // 固定暗色的放大視窗
      const bg = ctx.createRadialGradient(N.x, N.y, 10, N.x, N.y, Math.max(W, H) * 0.8);
      bg.addColorStop(0, "rgb(28,36,56)"); bg.addColorStop(1, "rgb(8,11,20)");
      ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
      PL.theme.note(ctx, "rgb(14,19,32)", 0, 0, W, H);
      // 金原子的電子雲（原子其實比核大上萬倍，這裡只能示意）
      const R = H * 0.46, eg = ctx.createRadialGradient(N.x, N.y, nr, N.x, N.y, R);
      eg.addColorStop(0, "rgba(120,160,255,0.18)"); eg.addColorStop(0.55, "rgba(120,160,255,0.07)"); eg.addColorStop(1, "rgba(120,160,255,0)");
      ctx.fillStyle = eg; ctx.beginPath(); ctx.arc(N.x, N.y, R, 0, TAU); ctx.fill();
      ctx.save(); ctx.lineCap = "round"; ctx.lineJoin = "round";
      ghosts.forEach(g => {
        if (comparing && g.hl) trail(ctx, g.tr, "#7fe7ff", 2.6);
        else trail(ctx, g.tr, g.hl ? "rgba(127,231,255," + PL.fmt(0.5 * (1 - g.age / 6), 3) + ")" : "rgba(255,210,110," + PL.fmt(0.3 * (1 - g.age / 6), 3) + ")", g.hl ? 1.6 : 1);
      });
      alphas.forEach(p => { if (!p.hl) trail(ctx, p.tr, "rgba(255,210,110,0.6)", 1.2); });
      if (hi) trail(ctx, hi.tr, "rgba(127,231,255,0.95)", 2.2);
      ctx.restore();
      alphas.forEach(p => D.disc(ctx, p.x, p.y, p.hl ? 5 : 2.8, { fill: p.hl ? "#7fe7ff" : "#ffd66e", glow: p.hl ? "#7fe7ff" : undefined, glowSize: 8 }));
      // 原子核
      D.disc(ctx, N.x, N.y, nr, { fill: "#ff5a4f", glow: "#ff5a4f", glowSize: 16 });
      D.text(ctx, (Z === 79 ? "金の原子核" : "原子核") + "（+" + Z + "e）", N.x, N.y + nr + 21, { color: "#ffb4ab", size: 11.5, align: "center", weight: "700" });
      // 瞄準參數 b：入射線到「正對原子核那條線」的垂直距離
      const hy = N.y - b;
      grip.place(34, hy);
      D.line(ctx, 0, hy, comparing ? W - 10 : N.x - 50, hy, "rgba(127,231,255,0.55)", 1, [4, 4]);
      if (comparing && b >= 6 && hy > 18) {
        // 兩條漸近線的交點略在原子核左方。
        const x = N.x - Kof() / (V0 * V0), angle = theta(b) * Math.PI / 180;
        const radius = Math.min((W - x) * .54, hy - 12);
        ctx.save(); ctx.strokeStyle = "#84d5ff"; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.arc(x, hy, radius, 0, -angle, true); ctx.stroke(); ctx.restore();
        D.text(ctx, "θ", x + radius - 1, hy + 16, { color: "#a8deff", size: 12, weight: "700" });
      }
      D.line(ctx, 0, N.y, N.x - nr - 4, N.y, "rgba(255,255,255,0.2)", 1, [2, 4]);
      if (b >= 6) {
        const bx = N.x - 56;
        D.line(ctx, bx, hy, bx, N.y, "rgba(127,231,255,0.85)", 1.2);
        D.line(ctx, bx - 4, hy, bx + 4, hy, "rgba(127,231,255,0.85)", 1.2); D.line(ctx, bx - 4, N.y, bx + 4, N.y, "rgba(127,231,255,0.85)", 1.2);
        D.text(ctx, "b", bx - 7, (hy + N.y) / 2 + 4, { color: "#7fe7ff", size: 12, align: "right", weight: "800" });
      }
      // Reference to the incident direction for the highlighted approach.
      D.arrow(ctx, 15, hy, 65, hy, { color: "#7fe7ff", width: 2, head: 7 });
      D.text(ctx, "α", 20, hy - 9, { color: "#7fe7ff", size: 13, weight: "700" });
      // 螢光屏上的閃光
      flashes.forEach(f => D.disc(ctx, f.x, f.y, 2.5 + 5 * (1 - f.age), { fill: "rgba(150,255,176," + PL.fmt(1 - f.age, 2) + ")", glow: "rgba(150,255,176,0.9)", glowSize: 10 }));
      // 左上：實驗裝置全貌（鉛盒 α 源 → 金箔 → 硫化鋅螢光屏）；畫面太窄時省略
      if (W >= 520 && hy > 133) {
        const ix = 12, iy = 12, iw = 196, ih = 104, cyI = iy + ih / 2 + 6;
        D.rect(ctx, ix, iy, iw, ih, { fill: "#14253b", stroke: "#46556b", r: 7 });
        ctx.fillStyle = "rgb(146,155,173)"; ctx.fillRect(ix + 12, cyI - 12, 30, 24);
        ctx.fillStyle = "rgb(40,42,48)"; ctx.fillRect(ix + 38, cyI - 3, 6, 6);
        ctx.strokeStyle = "rgba(230,170,40,0.95)"; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(ix + 44, cyI); ctx.lineTo(ix + 100, cyI); ctx.stroke();
        ctx.fillStyle = "rgb(222,182,70)"; ctx.fillRect(ix + 100, cyI - 22, 3, 44);
        ctx.strokeStyle = "rgba(80,190,120,0.95)"; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(ix + 101, cyI, 42, -1.2, 1.2); ctx.stroke();
        ctx.strokeStyle = "rgba(230,170,40,0.8)"; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(ix + 102, cyI); ctx.lineTo(ix + 138, cyI - 24); ctx.moveTo(ix + 102, cyI); ctx.lineTo(ix + 142, cyI + 6); ctx.moveTo(ix + 102, cyI); ctx.lineTo(ix + 72, cyI - 30); ctx.stroke();
        D.text(ctx, "α 線源", ix + 27, cyI + 24, { color: PL.col("text-dim"), size: 9, align: "center" });
        D.text(ctx, "金箔", ix + 101, cyI + 34, { color: PL.col("text-dim"), size: 9, align: "center" });
        D.text(ctx, "蛍光面", ix + 166, cyI + 4, { color: PL.col("text-dim"), size: 9, align: "center" });
        D.text(ctx, "装置の上面図 ↘ 原子核を拡大", ix + 8, iy + 15, { color: PL.col("text"), size: 10, weight: "700" });
      }
      // 右下：螢光屏各角度的累計閃光次數（對數長度，才看得到最稀少的那一格）
      const total = bins[0] + bins[1] + bins[2] + bins[3], pw = 196, ph = 104, px = W - pw - 12, py = H - ph - 12;
      if (W > 460) {
        AP.rrPath(ctx, px, py, pw, ph, 8); ctx.fillStyle = "rgba(6,10,18,0.82)"; ctx.fill(); ctx.strokeStyle = "rgba(150,255,176,0.35)"; ctx.lineWidth = 1; ctx.stroke();
        D.text(ctx, "蛍光スクリーンで光った回数（散乱角）", px + 10, py + 17, { color: "#d7f7df", size: 10.5, weight: "700" });
        const mx = Math.log10(1 + Math.max(1, ...bins));
        ["0–10°", "10–30°", "30–90°", ">90°"].forEach((lab, i) => {
          const yy = py + 36 + i * 17, bw = (pw - 108) * Math.log10(1 + bins[i]) / mx;
          D.text(ctx, lab, px + 10, yy + 4, { color: "#b9d3c2", size: 9.5 });
          ctx.fillStyle = i === 3 ? "rgba(255,120,110,0.85)" : "rgba(150,255,176,0.75)"; ctx.fillRect(px + 58, yy - 5, bw, 9);
          D.text(ctx, String(bins[i]), px + pw - 10, yy + 4, { color: "#e8f5ec", size: 9.5, align: "right" });
        });
      }
      D.text(ctx, W < 610 ? "原子核は約 10⁻¹⁴ m" : "イメージ：原子核は約 10⁻¹⁴ m、原子は約 10⁻¹⁰ m で、実際の大きさは 1 万倍違う", 12, H - 10, { color: "#c5d2ec", size: 9.5 });
      const K = Kof() / (V0 * V0) * FM, bf = sB.get();   // 能量與角動量守恆：r_min = K + √(K² + b²)
      rAng.set(theta(b), 1); rMin.set(K + Math.hypot(K, bf), 0); rBack.set(total ? bins[3] / total * 100 : 0, 2);
      cv.state = { N, W, H, b, nr, alphas, ghosts, flashes, hi };
    }
    restart();
    const anim = PL.loop(dt => { if (dt) { comparing = false; tick(Math.min(dt, 0.04)); } draw(); });
    cv.onResize(() => { restart(); draw(); }); anim.start();
    return {
      teacherFrame() { comparing = true; restart(); draw(); },
      stop() { anim.stop(); cv.destroy(); }, rerender: draw
    };
  }});
})();
