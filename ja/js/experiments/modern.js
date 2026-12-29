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
    const cv = PL.canvas.create(L.canvasWrap, 0.5, 860, { minH: 298 });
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
      const top = 93, bottom = H-73, cy = (top+bottom)/2, r = Math.min(84,(bottom-top)/2);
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
      // A second contour separates the vacuum from the window rim. The
      // electron paths stay inside the darker clear region at all sizes.
      box(left-2,cy-r+5,right-left+4,2*r,"rgba(10,28,44,.28)",Math.min(r,42));
      box(left,cy-r,right-left,2*r,glass,Math.min(r,39));
      ctx.strokeStyle=light?"#475e76":"#9ac3d9";ctx.lineWidth=1.5;ctx.stroke();
      PL.theme.note(ctx,"#193149",left,cy-r,right-left,2*r);
      const inner=ctx.createLinearGradient(left,0,right,0);
      for(const [p,c] of [[0,"rgba(209,239,255,.40)"],[.12,"rgba(73,169,235,.09)"],[.6,"rgba(34,83,132,0)"],[.94,"rgba(132,226,255,.12)"],[1,"rgba(217,244,255,.38)"]])inner.addColorStop(p,c);
      box(left+4,cy-r+5,right-left-8,2*r-10,inner,Math.min(r,35));
      ctx.strokeStyle="rgba(207,241,255,.4)";ctx.lineWidth=1;ctx.stroke();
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
      gF.place(lx-6*Math.cos(angle),ly-6*Math.sin(angle));
      // A visible aperture doubles as the intensity grip even in the dark.
      const iris=cath+13,iy=cy+r*.51;
      gI.place(iris,iy);
      if(level>0){
        ctx.save();
        ctx.fillStyle=col;ctx.globalAlpha=.07+level*.002;
        ctx.beginPath();ctx.moveTo(lx,ly);ctx.lineTo(cath+2,cy-r*.45);ctx.lineTo(cath+2,cy+r*.45);ctx.fill();
        ctx.globalAlpha=.9;ctx.strokeStyle=col;ctx.lineWidth=2;
        const n=level/10;
        for(let i=0;i<n;i++){
          const end=cy+Math.sin(i*2.4)*r*.43, t=(time*.7+i*.618+.63)%1;
          const x=lx+(cath+3-lx)*t,y=ly+(end-ly)*t;
          const len=Math.hypot(lx-cath-3,ly-end);
          ctx.beginPath();ctx.moveTo(x+(lx-cath-3)*7/len,y+(ly-end)*7/len);ctx.lineTo(x,y);ctx.stroke();
          ctx.beginPath();ctx.arc(x,y,2.7,0,TAU);ctx.fill();
        }
        ctx.restore();
      }
      ctx.save();ctx.translate(lx,ly);ctx.rotate(angle);
      A.steel(ctx,-24,-12,30,24);box(-27,-10,8,20,"#263e52");
      for(let i=0;i<4;i++)box(-17+i*5,-13,2,26,"#476079",1);
      A.steel(ctx,6,-8,14,16,21);box(18,-7,4,14,level?col:"#455563");
      ctx.restore();
      // Horizontal rays and the aperture marks represent flux, independent
      // of the energy carried by each photon.
      box(iris-14,iy-5,28,10,"#15293b",4);
      for(let i=0;i<5;i++){
        const t=PL.clamp(level/20-i,0,1);
        box(iris-11+i*4.7,iy-3,3,6,"#495e74",1);
        if(t>0)box(iris-11+i*4.7,iy+3-6*t,3,6*t,col,1);
      }
      // An evenly spaced stream represents steady illumination even while
      // paused. Flux sets the count. Only Kmax controls speed along the gap.
      const electrons=[];
      if(emit)for(let i=0;i<level/10;i++){
        const u=(time*.39*Math.sqrt(Kmax())+(i+.43)/(level/10))%1;
        const x=cath+7+(anode-cath-16)*u, y=cy+Math.sin(i*2.4)*r*.39;
        electrons.push({x,y,vy:Math.sin(i*1.7)*2});
        ctx.save();
        const end=x-5,tail=Math.max(cath+3,end-18*Math.sqrt(Kmax()));
        if(end>tail){
          const path=ctx.createLinearGradient(tail,0,end,0);
          path.addColorStop(0,"rgba(30,224,186,0)");path.addColorStop(1,"rgba(95,251,205,.62)");
          ctx.fillStyle=path;ctx.fillRect(tail,y-1,end-tail,2);
        }
        ctx.fillStyle="#74ffdc";ctx.shadowColor="#2efce0";ctx.shadowBlur=9;
        ctx.beginPath();ctx.arc(x,y,4.5,0,TAU);ctx.fill();ctx.shadowBlur=0;
        ctx.fillStyle="#06382e";ctx.fillRect(x-2.8,y-.85,5.6,1.7);ctx.restore();
      }
      const current=Isat()*100,tip=!level?"消灯中":!enough?"f < f₀":"Iₛ";
      const meterX=(cath+anode)*.5, meterY=H-29;
      const circuit=light?"#43576e":"#bacada";
      // The device in the return wire is an ammeter. Keep energy in the
      // budget at the top, so a bright subthreshold beam reads zero here.
      ctx.save();ctx.strokeStyle=circuit;ctx.lineWidth=2.5;
      ctx.beginPath();ctx.moveTo(cath,cy+r*.72);ctx.lineTo(cath,meterY);
      ctx.lineTo(anode,meterY);ctx.lineTo(anode,cy+r*.72);ctx.stroke();ctx.restore();
      const mx=meterX-86;
      box(mx,meterY-16,172,32,"#3d5267",7);
      box(mx+2,meterY-14,168,28,"#0e2537",5);
      PL.theme.note(ctx,"#0e2537",mx,meterY-16,172,32);
      const lcd=emit?"#7afadb":"#ffd399";
      ctx.save();ctx.fillStyle=lcd;ctx.font="600 13px system-ui";ctx.textAlign="left";
      ctx.fillText(tip,mx+9,meterY+4,55);
      ctx.textAlign="right";ctx.fillText(PL.fmt(current,0)+"%",mx+162,meterY+4);
      for(let n=0;n<10;n++)box(mx+64+5*n,meterY-6,n===9?4:3,12,current>10*n?lcd:"#39536b",1);
      ctx.restore();
      text(name,cath+6,cy+r+17,gray,11.5,"left");
      text("集電極",anode-6,cy+r+17,gray,11.5,"right");
      text("λ = "+PL.fmt(nm,0)+" nm"+(nm>780?"（赤外線）":nm<380?"（紫外線）":"（可視光）"),12,20,ink,12,"left");
      text("f "+PL.fmt(freq,1)+" ×10¹⁴ Hz",W-13,20,ink,12,"right");
      if(!small)text("真空の光電管",W*.53,20,gray,12);
      // hf, W and the surplus share a 0–5 eV ruler. Hatch the unpaid
      // part of the work function. Do not make it look like a negative K.
      const unit=(W-26)/5,point=e=>13+unit*e,deficit=!enough&&level>0;
      box(13,30,W-26,9,light?"#c3d0d9":"#35475c");
      if(level>0){
        box(13,30,Math.min(Eph(),Wf)*unit,9,sky);
        if(enough)box(point(Wf),30,Kmax()*unit,9,green,1);
        else {
          ctx.save();ctx.beginPath();ctx.rect(point(Eph()),30,(Wf-Eph())*unit,9);ctx.clip();
          ctx.strokeStyle=light?"#a95b27":"#eab462";ctx.lineWidth=2;ctx.beginPath();
          for(let x=point(Eph())-10;x<point(Wf);x+=6){ctx.moveTo(x,39);ctx.lineTo(x+6,30)}
          ctx.stroke();ctx.restore();
        }
      }
      ctx.fillStyle=ink;ctx.fillRect(point(Wf)-1,26,2,18);
      for(let i=1;i<=4;i++)ctx.fillRect(point(i),36,1,5);
      text("hf "+PL.fmt(Eph(),2)+" eV",13,58,sky,12,"left");
      text("W "+PL.fmt(Wf,1)+" eV",W/2,58,ink,12);
      const budget=emit?"Kmax "+PL.fmt(Kmax(),2)+" eV":deficit?"ΔE "+PL.fmt(Eph()-Wf,2)+" eV":"Kmax —";
      text(budget,W-13,58,deficit?PL.col("warn"):emit?green:gray,12,"right");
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
      g.frame({ xlabel: "f (×10¹⁴ Hz)", ylabel: "Kmax (eV)" }); g.grid(6, 4);
      [2.3, 2.9, 4.3].forEach(wf => g.curve([[wf/0.414,0],[12,0.414*12-wf]], { color: wf === Wf ? MC() : PL.col("text-faint"), width: wf === Wf ? 2.6 : 1.2, dash: wf === Wf ? undefined : [4,4] }));
      g.hline(0, { color: PL.col("text-faint"), width: 1 });
      g.vline(f0(), { color: "rgba(255,255,255,0.25)", dash: [3, 3] }); g.label(f0() + 0.2, 3.5, "f₀", { color: PL.col("text-faint"), size: 10 });
      if(Isat()>0)g.dot(sF.get(), Kmax(), { color: PL.col("accent-2"), glow: PL.col("accent-2") });
      else g.label(sF.get()<7?5.5:6,2.8,sI.get()?"光電子なし":"消灯中",{color:PL.col("text"),size:12});
    }
    function chartV() {
      const { W, H } = cvV; cvV.clear();
      const g = PL.graph(cvV, { x: 30, y: 14, w: W - 42, h: H - 34 }, { x0: -3, x1: 3, y0: 0, y1: 1.15 });
      g.frame({ xlabel: "V (V)", ylabel: "I / I₀" }); g.grid(6, 4);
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
    const cv = PL.canvas.create(L.canvasWrap, 0.6, 780, {minH:282});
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
    // Keep the first ten seconds fixed for comparisons. A change of T½
    // now moves the half-count handle as well as changing the curve.
    let ruler;
    const gT=PL.ui.handle(cv,{label:"半減期の点（左右に引く）", slider:sT,
      toValue:x=>ruler?(x-ruler.left)/ruler.scale:sT.get()});
    function draw() {
      const {ctx,W,H}=cv;cv.clear();D.bg(cv);
      const remain=nuclei.reduce((a,b)=>a+b,0),T=sT.get(),expected=tt=>N0*Math.pow(.5,tt/T);
      const A=PL.apparatus,light=PL.theme.isLight(),ink=PL.col("text"),dim=PL.col("text-dim"),
        theory=light?"#92500b":"#ffb868",trial=PL.col("accent-2");
      const label=(s,x,y,col=ink,align="left",size=12)=>D.text(ctx,s,x,y,{color:col,size,align,weight:"650"});
      A.deskTop(ctx,0,0,W,H);
      // Fit both dimensions of a 12 × 12 tray, including the lower row on
      // a short projector. Holes make spent counters identifiable by shape.
      const side=Math.min(W*.39,H-84,362),tx=10,ty=(H-side)/2;
      const cell=(side-16)/12,r=cell*.421;
      const round=(x,y,w,h,fill,radius=7)=>{A.rrPath(ctx,x,y,w,h,radius);ctx.fillStyle=fill;ctx.fill()};
      round(tx+3,ty+4,side,side,"rgba(26,18,13,.30)");
      const wood=ctx.createLinearGradient(0,ty,0,ty+side);
      ["#d8a66b","#a06a40","#86502c","#57361e"].forEach((c,i)=>wood.addColorStop([0,.03,.95,1][i],c));
      round(tx,ty,side,side,wood);round(tx+5,ty+5,side-10,side-10,"#142e29",4);
      round(tx+6,ty+7,side-12,side-13,light?"#275644":"#1a433c",3);
      for(let i=1;i<4;i++){
        const y=ty+8+i*3*cell;
        ctx.fillStyle=i===2?"rgba(219,240,218,.36)":"rgba(219,240,218,.15)";
        ctx.fillRect(tx+8,y-.5,side-16,1);
      }
      const coin=(x,y,alive,cr)=>{
        const metal=ctx.createRadialGradient(x-cr*.34,y-cr*.41,.1,x,y,cr);
        (alive?["#fff3c6","#ebbd4e","#b97719"]:["#e6edf4","#a6b2bc","#637382"]).forEach((c,i)=>metal.addColorStop([0,.65,1][i],c));
        ctx.beginPath();ctx.arc(x,y,cr,0,TAU);ctx.fillStyle=metal;ctx.fill();
        if(alive){ctx.strokeStyle="rgba(117,69,4,.7)";ctx.lineWidth=.8;ctx.beginPath();ctx.arc(x,y,cr*.68,0,TAU);ctx.stroke()}
        else{ctx.fillStyle="#45576a";ctx.beginPath();ctx.arc(x,y,cr*.44,0,TAU);ctx.fill()}
      };
      nuclei.forEach((v,i)=>coin(tx+8+(i%12+.5)*cell,ty+8+(Math.floor(i/12)+.5)*cell,v,r));
      const cx=tx+side/2;
      label("N = "+remain,cx,ty-13,trial,"center",15);
      coin(tx+12,ty+side+22,true,6);
      label("未崩壊",tx+22,ty+side+26,ink,"left",11);
      coin(tx+side*.51+6,ty+side+22,false,6);
      label("崩壊後",tx+side*.51+16,ty+side+26,ink,"left",11);

      const bx=tx+side+40,by=48,bw=W-bx-20,bh=H-103;
      // A long trial expands the axis only after passing the reference.
      // Grabbing the marker then starts a new run with the initial scale.
      const Tm=Math.max(10,Math.ceil(t/5)*5);
      const g=PL.graph(cv,{x:bx,y:by,w:bw,h:bh},{x0:0,x1:Tm,y0:0,y1:150});
      const fits=bw>285;
      const dx=Tm>15 ? (fits?5:10) : fits?2.5:5;
      const xs=Array.from({length:Math.floor(Tm/dx)+1},(_,i)=>i*dx);
      if(dx===2.5)xs.digits=1;
      g.frame({xticks:xs,yticks:[0,50,100,150]});g.grid(5,4);
      const x=g.X(T),y=g.Y(72),at10=expected(10);
      g.fn(expected,{color:theory,width:2.1,dash:[6,4]});
      if(t>0)g.curve(history.concat([[t,remain]]),{color:trial,width:2.4});
      label("72",bx-6,y+4,theory,"right");
      D.line(ctx,bx,y,x,y,theory,1.3,[3,3]);
      D.line(ctx,x,y,x,by+bh,theory,1.3,[3,3]);
      if(Tm>10)g.vline(10,{color:dim,width:1,dash:[3,4]});
      g.dot(10,at10,{color:theory,r:3});
      g.dot(t,remain,{color:trial,glow:trial});
      D.ring(ctx,x,y,6,theory,2.2);
      // Reserve the top row for the handle's value. At T½=1 it would
      // otherwise collide with the count axis and at T½=6 with the curve.
      label("T½ = "+PL.fmt(T,1)+" s",bx,27,theory,"left",14);
      label("t (s)",bx+bw,27,dim,"right");
      if(fits)label("N",bx-10,27,dim,"right");
      const ky=H-17;
      D.line(ctx,bx-34,ky-5,bx-14,ky-5,theory,2.4,[5,3]);
      label("N̄(10 s) ≈ "+PL.fmt(at10,1),bx-9,ky,theory);
      D.line(ctx,bx+bw-61,ky-5,bx+bw-40,ky-5,trial,2.6);
      label("実測",bx+bw-34,ky,trial);
      ruler={left:bx,scale:bw/Tm};gT.place(x,y);
      rN.set(remain, 0); rHl.set(t / sT.get(), 2); r10.set(at10, 1);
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
    const cv = PL.canvas.create(L.canvasWrap, 0.72, 780, {minH:333});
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
      const topY=40,botY=H-106,cx=W/2,base=H-78;
      const lampX=cx-117,scopeW=Math.min(82,cx-118),compact=cx<231;
      const AP = PL.apparatus;
      /* 密立根裝置：兩片黃銅平行板（中間夾透明絕緣環），側面打光，用顯微鏡看油滴 */
      AP.labRoom(ctx, W, H, base, {});
      AP.brass(ctx, cx - 100, topY - 12, 200, 12); AP.brass(ctx, cx - 100, botY, 200, 12);
      // Surface charge density and field both grow with V/d. Vary the number
      // of polarity marks, and keep each field arrow pointing downward.
      const fieldFraction=sV.get()/600;
      if (E>0) {
        ctx.save();
        ctx.globalAlpha=fieldFraction*.26;
        ctx.fillStyle=PL.theme.isLight()?"#2377d1":"#64bcff";
        ctx.fillRect(cx-92,topY,184,botY-topY);
        ctx.restore();
      }
      const glass=ctx.createLinearGradient(cx-92,0,cx+92,0);
      for(const [n,c] of [[0,.50],[.07,.21],[.15,.30],[.23,.14],[.91,.08],[1,.37]])glass.addColorStop(n,"rgba(189,227,247,"+c+")");
      ctx.fillStyle=glass;ctx.fillRect(cx-92,topY,184,botY-topY);
      ctx.strokeStyle = PL.theme.isLight() ? "rgba(90,130,160,0.5)" : "rgba(206,232,244,0.5)"; ctx.lineWidth = 1.5;
      ctx.strokeRect(cx - 92, topY, 184, botY - topY);
      AP.steel(ctx, cx - 60, botY + 12, 120, base - botY - 12, 6);
      const midY = (topY + botY) / 2, supplyW = Math.min(123, cx - 128);
      // Field is down. The charge is negative, so the electric force is up.
      if (E > 0) {
        for (const dx of [-71, 67]) {
          const off = cx + dx, shade = PL.theme.isLight() ? "#667e95" : "#82aeca";
          D.arrow(ctx, off, topY + 12, off, botY - 13, { color: shade, width: 1.2 + sV.get() / 440, dash: [5, 3], head: 8 });
          D.text(ctx, "E", off + 8, midY + 4, { color: shade, size: 11 });
        }
        const marks=2+Math.round(fieldFraction*8);
        for (let j=0;j<marks;j++) {
          const dx = -82+164*j/(marks-1);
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
      if (!compact) {
        const sx = cx - 116 - supplyW, sy = botY - 39;
        const ps = AP.powerSupply(ctx, sx, sy, supplyW, 61, sV.get() + " V", { knob: sV.get() / 600 });
        AP.cable(ctx, [ps.red, { x: sx - 7, y: botY + 9 }, { x: sx - 7, y: topY - 6 }, { x: cx - 98, y: topY - 6 }], "#bb3f30", 2, 1);
        AP.cable(ctx, [ps.black, { x: cx - 110, y: botY + 6 }, { x: cx - 98, y: botY + 6 }], "#242b37", 2, 1);
        AP.steel(ctx, cx - 137, midY + 20, 9, Math.max(1, sy - midY - 20), 5);
      }else{
        // A small rotary DC supply still closes the circuit on a phone.
        const sx=cx-142,sy=botY-9,hot="#c74a3f",cold="#405675";
        AP.cable(ctx,[{x:sx-13,y:sy},{x:sx-22,y:sy},{x:sx-22,y:topY-6},{x:cx-98,y:topY-6}],hot,2,1);
        AP.cable(ctx,[{x:sx+13,y:sy},{x:sx+26,y:sy},{x:sx+26,y:botY+6},{x:cx-98,y:botY+6}],cold,2,1);
        AP.steel(ctx,sx-18,sy-17,36,38,4);
        D.disc(ctx,sx,sy,13,{fill:"#202d3a",stroke:"#a5b5c8"});
        const a=Math.PI*(sV.get()/400-1.25);
        D.line(ctx,sx,sy,sx+10*Math.cos(a),sy+10*Math.sin(a),"#ffe3a4",2.6);
      }
      AP.steel(ctx,cx+132,midY+8,9,botY-midY+9,9);
      AP.steel(ctx,cx+108,botY+17,scopeW,11,-4);
      AP.steel(ctx, cx - 5, topY - 22, 10, 11, 5);
      D.rect(ctx, cx - 4, topY - 27, 29, 7, { fill: "#384451", r: 4 });
      D.disc(ctx, cx + 30, topY - 24, 9, { fill: "#222731", stroke: "#4b5866" });
      // 側光燈與顯微鏡
      AP.lampHouse(ctx, lampX, (topY + botY) / 2, 0.7, "rgb(255,248,225)");
      ctx.save(); ctx.globalAlpha = 0.18; ctx.fillStyle = "#fff6d0";
      ctx.beginPath(); ctx.moveTo(cx - 118, (topY + botY) / 2 - 6); ctx.lineTo(cx + 92, (topY + botY) / 2 - 40); ctx.lineTo(cx + 92, (topY + botY) / 2 + 40); ctx.lineTo(cx - 118, (topY + botY) / 2 + 6); ctx.fill(); ctx.restore();
      AP.steel(ctx,cx+106,midY-9,scopeW-5,18,10);
      AP.steel(ctx,cx+106+scopeW-14,midY-13,14,26,-4);
      for(let j=0;j<3;j++)D.line(ctx,cx+111+j*3,midY-9,cx+111+j*3,midY+9,"#4d6477",1.2);
      D.text(ctx,"顕微鏡",cx+104+scopeW/2,midY-17,{color:PL.col("text-dim"),size:11,align:"center"});
      if (E > 0) { D.text(ctx, "＋ " + sV.get() + " V", cx - 100, topY - 18, { color: "#d9463b", size: 11, weight: "700" }); D.text(ctx, "－", cx - 100, botY + 26, { color: "#2f6fd0", size: 12, weight: "700" }); }
      else D.text(ctx, "0 V", cx - 100, topY - 18, { color: PL.col("text-dim"), size: 11, weight: "700" });
      const span = Math.max(1, botY - topY - 28), dropY = botY - 14 - span * y;
      mg={botY,span};
      if(compact)gV.place(cx-142,botY-9);
      else gV.place(cx-136,botY-17); gDrop.place(cx, dropY);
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
      const nx0=28,nx1=W-18,ny=H-27,X=v=>nx0+(nx1-nx0)*v/8.8;
      const strip=PL.theme.isLight()?"rgb(250,250,247)":"rgb(24,29,40)";
      ctx.fillStyle=strip;ctx.fillRect(0,base,W,H-base);PL.theme.note(ctx,strip,0,base,W,H-base);
      D.text(ctx,"|q|   ·   e = 1.60 × 10⁻¹⁹ C",16,base+17,{color:PL.col("text"),size:12,weight:"700"});
      D.text(ctx,"N = "+log.length,W-16,base+17,{align:"right",color:PL.col("text"),size:12,weight:"700"});
      D.line(ctx,nx0,ny,nx1,ny,PL.col("text-dim"),1.4);
      for(let k=0;k<=5;k++){
        const x=X(1.6*k);
        D.line(ctx,x,ny-5,x,ny+5,PL.col("text-dim"),1.4);
        D.text(ctx,k?(k>1?k:"")+"e":"0",x,ny+18,{color:PL.col("text-dim"),size:11.5,align:"center"});
        // Plot the unrounded position. Repeated values share a compact
        // frequency label rather than an unbounded stack over the apparatus.
        const bin=log.filter(v=>Math.round(v/1.6)===k);
        for(const v of bin)D.disc(ctx,X(v),ny-9,3.7,{fill:MC(),stroke:PL.col("text-dim"),width:.8});
        if(bin.length>1)D.text(ctx,"×"+bin.length,x,ny-17,{size:11,color:PL.col("text"),weight:"650",align:"center"});
      }
      rM.set(mass * g * 1e14, 2); rF.set(q * E / (mass * g), 2);
      rQ.set(bal ? qm : "浮いて止まると求まる", 2); rN.set(bal ? qm / 1.6 : "まず空中で止める", 2);
      if (bal) D.ring(ctx, cx, dropY, 12, PL.col("ok", "#36ad88"), 2);
      const forceX=cx+104+scopeW/2;
      // Independent scale, normalised to the droplet's own weight.
      // The centre notch is zero net force. Saturate only the indicator.
      const pos = Math.max(-1,Math.min(1,ratio-1)), side=bal?"#48d6b3":pos>0?"#4d9cef":"#efac50";
      D.rect(ctx,forceX-38,midY+25,76,47,{fill:"#142a3f",r:5});
      D.line(ctx,forceX-29,midY+59,forceX+29,midY+59,"#506579",6);
      if(!bal)D.line(ctx,forceX,midY+59,forceX+29*pos,midY+59,side,7);
      D.line(ctx,forceX,midY+51,forceX,midY+67,"#ecf6fc",1.8);
      D.disc(ctx,forceX+(bal?0:29*pos),midY+59,4.3,{fill:side,stroke:"#fff",width:1});


      D.text(ctx,bal?"qE = mg":Fnet>0?"qE > mg ↑":"qE < mg ↓",forceX,midY+41,
        {size:12,color:bal?"#79ffdf":"#e9f4ff",weight:"700",align:"center"});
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
    const cv = PL.canvas.create(L.canvasWrap, 0.66, 780, {minH:288});
    const V0 = 260, bins = [0, 0, 0, 0];               // 0–10°、10–30°、30–90°、90–180°
    let alphas = [], ghosts = [], flashes = [], hi = null, seed = 7, acc = 0;
    let comparing=false,projectionKey="",projection=[];
    const exitComparison = () => {
      if (!comparing) return;
      comparing = false; ghosts = []; flashes = []; bins.fill(0);
    };
    const sZ = PL.ui.slider(L.controls, { label: "原子核の電荷 Z", min: 20, max: 90, step: 1, value: 79, unit: "", digits: 0, onInput: () => {
      // A change of target charge invalidates all old trajectories and hits.
      exitComparison();alphas=[];ghosts=[];flashes=[];bins.fill(0);acc=0;
      hi=spawn(bpx(),true);alphas.push(hi);
    } });
    const sB = PL.ui.slider(L.controls, { label: "衝突パラメータ b", min: 0, max: 240, step: 8, value: 80, unit: "fm", digits: 0, onInput: () => {
      exitComparison();
      // Moving the sight while paused replaces the pending launch. A
      // pointer move alone is not an additional scattering measurement.
      if (hi && hi.x < 0 && hi.u < 0) alphas = alphas.filter(p => p !== hi);
      else if (hi) hi.hl = false;
      hi = spawn(bpx(), true);
      alphas.push(hi);
    } });
    PL.ui.note(L.controls, "多くの α 粒子（5 MeV）はほぼまっすぐ通ります。衝突パラメータ b が小さく原子核に近いほど、散乱角は大きく、正面ではね返されます。右下は蛍光板の角度ごとの光った回数です。1 fm = 10⁻¹⁵ m。");
    const rAng = PL.ui.readout(L.readouts, { label: "この粒子の散乱角", unit: "°" });
    const rMin = PL.ui.readout(L.readouts, { label: "原子核に最も近づく距離", unit: "fm" });
    const FM = 4, bpx = () => sB.get() / FM;         // 畫面上 1 px = 4 fm：Z = 79、5 MeV 時 kq₁q₂/2E = 23 fm，正好是下面的 5.75 px
    // 抓住入射的那條瞄準線上下移：離「正對原子核的中線」多遠就是瞄準參數 b
    const fieldHeight=()=>cv.W<672||cv.H<316?Math.max(206,cv.H-70):cv.H;
    const grip = PL.ui.handle(cv, { slider: sB, vertical: true, label: "ねらいの線（上下に引いて衝突パラメータ b を変える）", toValue: (x, y) => (fieldHeight()/2-y)*FM });
    const rBack = PL.ui.readout(L.readouts, { label: "はね返った（>90°）割合", unit: "%" });
    const rnd = () => { seed = (seed * 1664525 + 1013904223) | 0; return ((seed >>> 8) & 0xffffff) / 0xffffff; };
    const nucleus = () => ({ x: cv.W * 0.58, y: fieldHeight()/2 });
    const Kof = () => sZ.get() / 79 * 5.75 * V0 * V0;    // Z = 79、b = 40 fm（10 px）時散射角約 60°
    const theta = b => b <= 0 ? 180 : 2 * Math.atan(Kof() / (V0 * V0 * b)) * 180 / Math.PI;
    // The same Coulomb hyperbola drives live and classroom exposures.
    // Finite time steps with a softened 1/r potential let a low-Z head-on
    // shot pass straight through the nucleus. Here d(tV₀)/du = r > 0.
    function orbit(N,K,b,R,u){
      const e=Math.exp(u)/R,r=K+R*Math.cosh(u),d=R*Math.sinh(u);
      return {
        x:N.x+b*b*e-r,y:N.y-b*(1+K*e),
        vx:V0*(b*b*e-d)/r,vy:-V0*b*K*e/r
      };
    }
    function spawn(b,highlight){
      const N=nucleus(),K=Kof()/(V0*V0),R=Math.hypot(K,b),d=N.x+8-K;
      const u=Math.log(R/(d+Math.sqrt(d*d+b*b-K*K)));
      const p=orbit(N,K,b,R,u);
      return {...p,b,u,K,R,s:R*Math.sinh(u)+K*u,tr:[p.x,p.y],hl:highlight};
    }
    function step(p,dt){
      const N=nucleus(),{b,K,R}=p;
      p.s+=dt*V0;
      let u=Math.asinh(p.s/R);
      for(let i=0;i<5;i++){
        const q=(R*Math.sinh(u)+K*u-p.s)/(R*Math.cosh(u)+K);
        u-=q;if(Math.abs(q)<1e-8)break;
      }
      // Resolve closest approach even on a slow display. A small b turns
      // sharply enough that one long chord would cut through the nucleus.
      const count=Math.max(1,Math.ceil((u-p.u)/.14));
      for(let i=1;i<=count;i++){
        const a=p.u+(u-p.u)*i/count;
        if(a>=0&&a-(u-p.u)/count<0){
          const m=orbit(N,K,b,R,0);p.tr.push(m.x,m.y);
        }
        const pose=orbit(N,K,b,R,a);
        p.tr.push(pose.x,pose.y);
        if(i===count)Object.assign(p,pose);
      }
      p.u=u;
      if(p.tr.length>600)p.tr.splice(0,p.tr.length-600);
    }
    function tick(dt) {
      const W=cv.W,H=fieldHeight();
      acc += dt * 5;
      while (acc >= 1) { acc -= 1; alphas.push(spawn((rnd() * 2 - 1) * H * 0.48, false)); }
      alphas.forEach(p => step(p, dt));
      alphas = alphas.filter(p => {
        if (p.x < W + 10 && p.x > -20 && p.y > -10 && p.y < H + 10) return true;
        const deg = theta(Math.abs(p.b));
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
    function trajectory(b) {
      const H=fieldHeight();
      const N = nucleus(), K = Kof() / (V0 * V0), R = Math.hypot(K, b), tr = [];
      for (let j = -250; j <= 250; j++) {
        const {x,y}=orbit(N,K,b,R,j/25);
        if (x < 0 || x > cv.W || y < 0 || y > H) {
          if (!tr.length) continue;
          const ax = tr[tr.length - 2], ay = tr[tr.length - 1];
          const f = Math.min(x < 0 ? ax / (ax - x) : x > cv.W ? (cv.W - ax) / (x - ax) : 1,
            y < 0 ? ay / (ay - y) : y > H ? (H - ay) / (y - ay) : 1);
          tr.push(ax + f * (x - ax), ay + f * (y - ay));
          break;
        }
        if (!tr.length) tr.push(0, y);
        tr.push(x, y);
      }
      return tr;
    }
    function exposure(b,hl,age){
      const tr=trajectory(b),H=fieldHeight(),deg=theta(Math.abs(b));
      if (tr.length < 4) return;
      bins[deg < 10 ? 0 : deg < 30 ? 1 : deg < 90 ? 2 : 3]++;
      ghosts.push({ tr, hl, age });
      if (hl) flashes.push({ x: PL.clamp(tr[tr.length - 2], 3, cv.W - 3), y: PL.clamp(tr[tr.length - 1], 3, H - 3), age: 0 });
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
      if(!comparing){
        const key=[W,H,Z,b].join("|");
        if(key!==projectionKey){projectionKey=key;projection=trajectory(b)}
        ctx.save();ctx.setLineDash([5,4]);
        trail(ctx,projection,"rgba(133,228,255,.83)",1.7);ctx.restore();
      }
      ghosts.forEach(g => {
        if (comparing && g.hl) trail(ctx, g.tr, "#7fe7ff", 2.6);
        else trail(ctx, g.tr, g.hl ? "rgba(127,231,255," + PL.fmt(0.5 * (1 - g.age / 6), 3) + ")" : "rgba(255,210,110," + PL.fmt(0.3 * (1 - g.age / 6), 3) + ")", g.hl ? 1.6 : 1);
      });
      alphas.forEach(p => { if (!p.hl) trail(ctx, p.tr, "rgba(255,210,110,0.6)", 1.2); });
      if (hi) trail(ctx, hi.tr, "rgba(127,231,255,0.95)", 2.2);
      ctx.restore();
      alphas.forEach(p => D.disc(ctx, p.x, p.y, p.hl ? 5 : 2.8, { fill: p.hl ? "#7fe7ff" : "#ffd66e", glow: p.hl ? "#7fe7ff" : undefined, glowSize: 8 }));
      // The luminous halo is schematic. Its small opaque core reveals the
      // turning point of a head-on approach even for the lowest Z.
      D.ring(ctx,N.x,N.y,nr,"rgba(255,131,119,.45)",1.4);
      D.disc(ctx,N.x,N.y,Math.min(nr*.74,Kof()/(V0*V0)*1.15),
        {fill:"#ff695c",glow:"#ff5248",glowSize:16});
      D.text(ctx, (Z === 79 ? "金の原子核" : "原子核") + "（+" + Z + "e）", N.x, N.y + nr + 21, { color: "#ffb4ab", size: 11.5, align: "center", weight: "700" });
      // 瞄準參數 b：入射線到「正對原子核那條線」的垂直距離
      const hy = N.y - b;
      grip.place(43, hy);
      D.line(ctx, 0, hy, comparing ? W - 10 : N.x - 50, hy, "rgba(127,231,255,0.55)", 1, [4, 4]);
      if (comparing && hy > 18) {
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
      D.text(ctx, "α", 16, hy - 12, { color: "#7fe7ff", size: 13, weight: "700" });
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
      const compact=fieldHeight()<H;
      if (!compact) {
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
      // The narrow view needs the same angular evidence as the projector.
      // Four independent counters keep the rare backward hits visible.
      if(compact){
        const y=H-63,step=(W-16)/4;
        AP.rrPath(ctx,8,y,W-16,54,7);
        ctx.fillStyle="rgba(7,19,32,.93)";ctx.fill();
        ctx.strokeStyle="#435e78";ctx.lineWidth=1;ctx.stroke();
        ["0–10°","10–30°","30–90°",">90°"].forEach((s,j)=>{
          const x=8+step*(j+.5);
          if(j)D.line(ctx,x-step/2,y+7,x-step/2,y+47,"#394f61",1);
          D.text(ctx,s,x,y+18,{size:11.5,align:"center",color:"#bdcfde"});
          D.text(ctx,String(bins[j]),x,y+42,{size:16,align:"center",weight:"750",color:j===3?"#ff9f89":"#9af4df"});
        });
      } else D.text(ctx,"イメージ：原子核は約 10⁻¹⁴ m、原子は約 10⁻¹⁰ m で、実際の大きさは 1 万倍違う",12,H-10,{color:"#c5d2ec",size:10.5,maxWidth:px-22});
      const detail="b "+sB.get()+" fm   θ "+PL.fmt(theta(b),1)+"°";
      const caption=compact?detail:detail+"   ·   5 MeV";
      D.text(ctx,caption,14,compact?fieldHeight()-13:H-36,{size:13,color:"#9eeaff",weight:"700"});
      if(b===0)D.arrow(ctx,N.x-35,N.y+7,N.x-92,N.y+7,{color:"#82d9fe",width:2,head:7});
      const K = Kof() / (V0 * V0) * FM, bf = sB.get();   // 能量與角動量守恆：r_min = K + √(K² + b²)
      rAng.set(theta(b), 1); rMin.set(K + Math.hypot(K, bf), 0); rBack.set(total ? bins[3] / total * 100 : 0, 2);
      cv.state = { N, W, H:fieldHeight(), b, nr, alphas, ghosts, flashes, hi };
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
