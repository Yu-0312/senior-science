/* 模組七 · 流體與熱學 */
(function () {
  "use strict";
  const PL = window.PhysicsLab, D = PL.draw, TAU = PL.TAU;
  const MC = () => PL.col("m-color", "#e57373");
  // 相對拖曳：旋鈕、火焰這類沒有「位置＝數值」對應的東西，按下後上下（或左右）拖多少就加減多少
  const relGrip = (s, k, label, horiz) => {
    let st = null;
    return { slider: s, label, onGrab: () => { st = null; }, onRelease: () => { st = null; },
      toValue: (x, y) => { if (!st) st = { x, y, v: s.get() }; return st.v + (horiz ? x - st.x : st.y - y) * k; } };
  };

  /* 浮力與阿基米德原理 */
  PL.register("buoyancy", { build(root) {
    const L = PL.ui.layout(root, { chrome: "quiet" });
    const cv = PL.canvas.create(L.canvasWrap, 0.66, undefined, { minH: 250 });
    const boxH = 64;
    let push = 0, pushV = 0, held = false, geo = null, firstRelease = true;
    function reset() { push = pushV = 0; held = false; }
    function resetRelease() { reset(); firstRelease = true; }
    const sObj = PL.ui.slider(L.controls, { label: "物体の密度 ρ_物体", min: 200, max: 2000, step: 50, value: 600, unit: "kg/m³", digits: 0, onInput: reset, onReset: resetRelease });
    const sFl = PL.ui.slider(L.controls, { label: "流体の密度 ρ_流体", min: 500, max: 1400, step: 50, value: 1000, unit: "kg/m³", digits: 0, onInput: reset, onReset: resetRelease });
    PL.ui.note(L.controls, "初回再生では液面から物体を放します。ドラッグでも深さを変えられます。浮いているときに沈む体積の割合は物体と液体の密度比に等しくなります。密度が等しければ液中にとどまり、比が 1 を超えると底に沈みます。");
    const rState = PL.ui.readout(L.readouts, { label: "状態" });
    const rSub = PL.ui.readout(L.readouts, { label: "沈んでいる割合", unit: "%" });
    const rFb = PL.ui.readout(L.readouts, { label: "浮力 / 重力" });
    // 抓木塊往下壓（或往上提）再放手：漂浮的會上下晃回平衡吃水線，下沉的會落回槽底
    const grip = PL.ui.handle(cv, { label: "物体（押し下げたり持ち上げたりしてはなす）",
      onDrag: (x, y) => { firstRelease = false; held = true; pushV = 0; push = PL.clamp(y - geo.grabY, geo.lo, geo.hi); draw(); },
      onRelease: () => { held = false; if (!anim.running) anim.start(); } });
    function settle(dt) {
      if (held || !dt || !geo) return;
      // 進場停格先展示平衡位置，第一次播放以底面剛碰到液面為初始條件。
      if (firstRelease) { firstRelease = false; push = -geo.sub * boxH; }
      // 浮力取決於當下排水體積。等密度且完全沒入時沒有恢復力，放手後能停在任意深度。
      const ratio = sObj.get() / sFl.get();
      while (dt > 0) {
        const d = Math.min(dt, 1 / 90); dt -= d;
        const sub = PL.clamp(geo.sub + push / boxH, 0, 1);
        pushV += (900 * (1 - sub / ratio) - 4 * pushV) * d;
        push += pushV * d;
        if (push >= geo.hi) { push = geo.hi; pushV = 0; }
        if (ratio < 1 && Math.abs(push) < 0.01 && Math.abs(pushV) < 0.05) push = pushV = 0;
      }
    }
    function draw() {
      const { ctx, W, H } = cv; cv.clear(); D.bg(cv);
      const ro = sObj.get(), rf = sFl.get(), ratio = ro / rf, floats = ratio < 1;
      const AP = PL.apparatus;
      const surf=96,tankL=W*.066,tankR=W*.64, bottom = H - 30;
      // 玻璃水槽：水面、杯壁與刻度都畫出來，「沒入多少」才量得出來
      AP.labRoom(ctx,W,H,bottom);
      AP.beaker(ctx, (tankL + tankR) / 2, bottom, tankR - tankL, bottom - 70, (bottom-surf)/(bottom-70),rf<850?"#d7b768":rf>1150?"#458eba":"#75bbd0");
      const boxW=84,cx=(tankL+tankR)/2;
      const rest = floats ? surf - boxH * (1 - ratio) : ratio === 1 ? (surf + bottom - boxH) / 2 : bottom - boxH;
      geo = { grabY: rest + boxH - 12, lo: surf - boxH - 30 - rest, hi: bottom - boxH - rest,
        sub: floats ? ratio : (rest + boxH - surf) / boxH };
      push = PL.clamp(push, geo.lo, geo.hi);
      const topY = rest + push, sub = PL.clamp(geo.sub + push / boxH, 0, 1);
      grip.place(cx, topY + boxH - 12);
      if(ro<790)AP.woodBlock(ctx,cx,topY+boxH,boxW,boxH,0);
      else AP.steel(ctx,cx-boxW/2,topY,boxW,boxH,ro>1100?-40:10);
      for(let i=1;i<10;i++){
        const y=topY+i*boxH/10;
        D.line(ctx,cx-boxW/2+3,y,cx-boxW/2+(i===5?20:12),y,"#fff",1.3);
      }
      if(sub>0){
        const y=topY+boxH*(1-sub);
        D.rect(ctx,cx-boxW/2,y,boxW,boxH*sub,{fill:"rgba(40,135,215,.32)"});
        D.line(ctx,cx-boxW*.62,y,cx+boxW*.62,y,"#9ae5ff",1.8);
      }
      // 所有力用同一比例尺。槽底上的方塊仍要能完整畫出向下的重力。
      const wY=topY+boxH/2,fb=sub/ratio,unit=(boxH/2-4)/Math.max(1,fb);
      const supported=!held&&ratio>1&&Math.abs(push-geo.hi)<.01;
      cv.state={topY,boxH,surf,bottom,sub,fb,held,supported};
      const vector=(x,y,m,label,color,side,captionY)=>{
        if(Math.abs(m)<.003)return;
        const tip=y+unit*m;
        const edge=cx+side*(boxW/2+9);
        const width=D.labelWidth(ctx,label,11,"700")+10;
        const cy=PL.clamp(captionY,13,bottom-12);
        D.line(ctx,x,tip,edge,cy,color,1.3,[3,2]);
        D.arrow(ctx,x,y,x,tip,{color,width:2.8,head:7});
        D.rect(ctx,edge+(side<0?-width:0),cy-10,width,20,{fill:PL.col("panel-solid"),r:5});
        D.text(ctx,label,edge+side*width/2,cy,{size:11,weight:"600",color,align:"center",baseline:"middle"});
      };
      vector(cx-22,wY,1,"重力",PL.col("warn"),-1,wY+unit);
      vector(cx+23,topY+boxH*(1-sub/2),-fb,"浮力",PL.col("accent-2"),1,topY+5);
      if(supported)vector(cx,bottom,fb-1,"垂直抗力",PL.col("ok"),1,bottom-13);
      else if(held)vector(cx,fb>1?topY:topY+boxH,fb-1,"手の力",MC(),fb>1?-1:1,topY+(fb>1?8:51));
      const right=W*.813, y0=H*.38, base=bottom-13, w=Math.min(71,W*.125),h=base-y0;
      AP.steel(ctx,right-w*.72,base,w*1.44,13,-24);
      AP.beaker(ctx,right,base,w,h,sub,"#64c1eb");
      for(let i=0;i<=10;i++){
        const y=base-i*h/10;
        D.line(ctx,right+w/2-4,y,right+w/2-(i%5?10:17),y,PL.col("text-dim"),1.2);
      }
      const text=(q,x,y,color=PL.col("text"))=>D.text(ctx,q,x,y,{size:11,align:"center",color,weight:"700"});
      text("排除した体積の割合",right,y0-44);
      text(PL.fmt(sub*100,1)+"%",right,y0-19,PL.col("accent-2"));
      text("ρ "+ro+" kg/m³",cx,H-9);
      text("流体 "+rf+" kg/m³",right,22);
      rState.set(held ? "手で保持" : fb > 1 ? "浮上" : fb < 1 ? "沈む" : floats ? "浮く" : "液中で静止");
      rSub.set(sub * 100, 0); rFb.set(fb === 1 ? "つり合い" : PL.fmt(fb, 2));
    }
    const anim = PL.loop((dt, t) => { settle(dt); draw(); });
    cv.onResize(draw); anim.start();
    return { stop() { anim.stop(); cv.destroy(); }, rerender: draw };
  }});

  /* 彈簧秤示重差量浮力 */
  PL.register("spring-scale-buoyancy", { build(root) {
    const L = PL.ui.layout(root, { chrome: "quiet" });
    const cv = PL.canvas.create(L.canvasWrap,.62,780,{minH:318});
    PL.ui.section(L.controls, "沈めて測る");
    const sRho = PL.ui.slider(L.controls, { label: "物体の密度 ρ_物体", min: 1200, max: 8000, step: 100, value: 2700, unit: "kg/m³", digits: 0, onInput: () => draw() });
    const sVol = PL.ui.slider(L.controls, { label: "物体の体積 V", min: 100, max: 800, step: 25, value: 300, unit: "cm³", digits: 0, onInput: () => draw() });
    const sSub = PL.ui.slider(L.controls, { label: "沈めた割合", min: 0, max: 100, step: 5, value: 0, unit: "%", digits: 0, onInput: () => draw() });
    const sFluid = PL.ui.select(L.controls, { label: "液体", value: "1000", options: [{ value: "1000", label: "水（1000 kg/m³）" }, { value: "800", label: "アルコール（800 kg/m³）" }, { value: "1260", label: "食塩水（1260 kg/m³）" }], onChange: () => draw() });
    PL.ui.note(L.controls, "まず空気中での値を読み、それから少しずつ液体に沈めます。2 回のばねばかりの値の差が浮力です。再生を押して手をはなすと、金属のかたまりはばねの上で何回かゆれてから止まります。液体の中ではゆれが少なく、早く止まります。金属のかたまりを直接つかんで上下にドラッグし、沈める割合を変えることもできます。");
    const rW = PL.ui.readout(L.readouts, { label: "空気中での重さ W", unit: "N" });
    const rT = PL.ui.readout(L.readouts, { label: "ばねばかりの値 T", unit: "N" });
    const rFb = PL.ui.readout(L.readouts, { label: "値の差／浮力 F_b", unit: "N" });
    const rVd = PL.ui.readout(L.readouts, { label: "押しのけた液体の体積", unit: "cm³" });
    const chart = PL.ui.chart(PL.ui.charts(root), { title: "ばねばかりの値と沈めた割合", cap: "物体が全部沈むまでは、押しのける水が増えるので浮力が増え、ばねばかりの値は直線的に下がります。全部沈むと値は変わらなくなります。" });
    function data() {
      const rho = sRho.get(), volCm = sVol.get(), rhoL=Number(sFluid.get()),frac=Math.min(sSub.get()/100,rho/rhoL), vol = volCm * 1e-6;
      const W = rho * vol * 9.8, Fb = rhoL * vol * frac * 9.8;
      return { rho, volCm, frac, rhoL, W, Fb: Math.min(Fb, W), T:frac===rho/rhoL?0:Math.max(0,W-Fb) };
    }
    // 靜止時呈現平衡示值。播放時從稍托高的位置釋放，指針依阻尼收斂。
    let xr=0,vr=0;
    let geo = null;
    const clock = PL.motion.clock(dt => draw(dt));
    const grip = PL.ui.handle(cv, { slider: sSub, label: "金属のかたまり（上下に引いて沈める割合を変える）",
      toValue: (x, y) => geo ? 100 * (1 - (geo.surface - (y - geo.boxH + 6 - geo.bob)) / geo.boxH) : sSub.get() });
    function draw(dt) {
      const { ctx, W, H } = cv, s = data(); cv.clear(); D.bg(cv);
      const AP = PL.apparatus;
      const fresh = clock.t === 0 && !clock.running;
      if(fresh){xr=s.T;vr=0;}
      else if (dt > 0) {
        if(clock.t<=dt+1e-8){xr=.7*s.T;vr=0;}
        const om=9,ze = 0.07 + 0.35 * s.frac;
        let left = Math.min(dt, 0.1);
        while (left > 1e-6) { const h = Math.min(left, 1 / 240); vr += (-om * om * (xr - s.T) - 2 * ze * om * vr) * h; xr += vr * h; left -= h; }
      } else if (!clock.running) { xr = s.T; vr = 0; }
      /* 矮畫面時整組縮小、水面往下移，彈簧秤才掛得在鐵架橫桿底下 */
      const k=PL.clamp(H/407,.54,1)*Math.cbrt(s.volCm/800),boxW=76*k,boxH=59*k;
      const tankL = W * 0.45, tankR = W - 36, surface=Math.max(H*.56,117+boxH), floor = H - 28;
      AP.benchTop(ctx, W, H, floor - 2);
      AP.beaker(ctx, (tankL + tankR) / 2, floor, tankR - tankL, floor - surface + 26,
        (floor - surface) / (floor - surface + 26));

      const topEq = surface - boxH * (1 - s.frac), cx = (tankL + tankR) / 2;
      // 依空氣中的重量選擇量程，為剛放手時指針的擺動預留餘量。
      const capacity=Math.max(20,10*Math.ceil(1.4*s.W/10)),ext=v=>24*PL.clamp(v/capacity,0,1),bob=ext(xr)-ext(s.T),top=topEq+bob;
      cv.state={xr,boxH,bob,capacity,effective:s.frac,loose:s.T===0};
      /* 鐵架吊著彈簧秤，彈簧秤下掛金屬塊：浸得越深，整組跟著放低 */
      const len = PL.clamp(surface - boxH - 83 - 24, 30, Math.max(60, H * 0.16)), scaleTop = topEq - 18 - ext(s.T) - 21 - len;
      AP.standRod(ctx, tankL - 40, floor, 14);
      AP.crossArm(ctx, tankL - 40, 24, cx);
      AP.cord(ctx, cx, 33, cx, scaleTop - 11);
      const hook = AP.springScaleV(ctx, cx, scaleTop, len, PL.clamp(xr/capacity,0,1), PL.fmt(Math.max(0, xr), 2) + " N");
      if(s.T===0) AP.cable(ctx,[{x:cx,y:hook.y},{x:cx+9,y:(hook.y+top)/2},{x:cx,y:top}],"#738598",1.7,0);
      else AP.cord(ctx,cx,hook.y,cx,top);
      AP.massBlock(ctx, cx, top + boxH, boxW, boxH, { color: "#8d97a6", noShadow: true });
      geo = { surface, boxH, bob };
      grip.place(cx, top + boxH - 6);
      const mid = top + boxH / 2;
      // 水線會穿過半浸的物體。把說明引到吊架旁，依語系量字，讓刻度和受力方向清楚可見。
      const name="金属のかたまり",room=cx-(tankL-40)-34;
      const width=Math.min(room,D.labelWidth(ctx,name,11,"700")+14);
      const edge=cx-21,cy=surface-boxH-16;
      D.line(ctx,edge-8,cy+9,cx-boxW/2,top+3,PL.col("text-dim"),1.3);
      D.rect(ctx,edge-width,cy-10,width,20,{fill:PL.col("panel-solid"),stroke:PL.col("border"),width:1,r:4});
      D.text(ctx,name,edge-width/2,cy,{size:11,weight:"700",align:"center",baseline:"middle",maxWidth:width-8,color:PL.col("text")});
      if(top<surface&&s.frac>0)D.line(ctx,cx-boxW*.65,surface,cx+boxW*.65,surface,"#9dedff",2);
      const unit=Math.max(10,Math.min(36,floor-26-mid)),buoyTip=mid-unit*s.Fb/s.W;
      D.arrow(ctx,cx-boxW*.44,mid,cx-boxW*.44,mid+unit,{color:PL.col("warn"),width:2.2,label:"W",lx:-20,ly:Math.abs(mid+unit-surface)<16?16:-3});
      D.arrow(ctx,cx+boxW*.44,mid,cx+boxW*.44,buoyTip,{color:PL.col("accent-2"),width:2.2,label:"F_b",lx:10,ly:Math.min(-7,surface-buoyTip-10)});
      if(s.T>0)D.arrow(ctx,cx,top,cx,top-unit*s.T/s.W,{color:MC(),width:2,label:"T",lx:9});
      const label=(text,x,y,color=PL.col("text"))=>D.text(ctx,text,x,y,{align:"center",size:11,color,weight:"700"});
      label(s.T===0?"糸がたるみ、自然に浮く":"沈めた割合 "+PL.fmt(s.frac*100,0)+"%",cx,floor-10);
      const x=W*.17,w=W*.26;
      for(const [i,[name,val,color]] of [["空気中",s.W,"#ffce68"],["安定時の値",s.T,"#ff969a"],["浮力 W−T",s.Fb,"#88d3ff"]].entries()){
        const y=H*(.14+.211*i);
        label(name,x,y);
        AP.lcd(ctx,x-w/2,y+8,w,24,PL.fmt(val,2)+" N",{color,align:"center"});
      }
      label(s.rhoL+" kg/m³",x,H*.829);
      label(PL.fmt(s.volCm*s.frac,0)+" cm³",x,H*.753,PL.col("accent-2"));
      rW.set(s.W, 2); rT.set(s.T, 2); rFb.set(s.Fb, 2); rVd.set(s.volCm * s.frac, 0);
      chart.clear();
      const g = PL.graph(chart, { x: 42, y: 16, w: chart.W - 58, h: chart.H - 40 }, { x0: 0, x1: 100, y0: 0, y1: Math.max(1, s.W * 1.15) });
      g.frame({ xlabel: "沈めた割合 (%)", ylabel: "T (N)" }); g.grid(5, 4);
      g.fn(p => Math.max(0, s.W - s.rhoL * s.volCm * 1e-6 * 9.8 * p / 100), { color: MC(), width: 2.1 });
      g.dot(s.frac * 100, s.T, { color: PL.col("accent-2"), glow: PL.col("accent-2") });
    }
    cv.onResize(() => draw()); chart.onResize(() => draw()); draw();
    return { stop() { clock.stop(); cv.destroy(); chart.destroy(); }, rerender: () => draw() };
  }});

  /* 白努利原理 */
  PL.register("bernoulli", { build(root) {
    const L = PL.ui.layout(root, { chrome: "quiet" });
    const cv = PL.canvas.create(L.canvasWrap,.6,780,{minH:284});
    const rho=1000,parts=[];
    let flux=0;
    const sV = PL.ui.slider(L.controls, { label: "入口の流れの速さ v₁", min: 1, max: 6, step: 0.5, value: 3, unit: "m/s", digits: 1 });
    const sN = PL.ui.slider(L.controls, { label: "細い管のしぼり具合", min: 1.5, max: 4, step: 0.1, value: 2.5, unit: "×", digits: 1 });
    const rV2 = PL.ui.readout(L.readouts, { label: "細い管の流れの速さ v₂", unit: "m/s" });
    const rDp = PL.ui.readout(L.readouts, { label: "圧力の差 P₁−P₂", unit: "Pa" });
    function shape(x, W) { const wide = 46, t = x / W; // 中段收縮
      const narrow = wide / sN.get();
      const c = 0.5, band = 0.16;
      let f = 1; if (t > c - band && t < c + band) { const u = (t - (c - band)) / (2 * band); f = 1 - (1 - narrow / wide) * Math.sin(Math.PI * u); }
      return wide * f;
    }
    // 抓窄管下緣上下拖：管子捏得越細，收縮比越大、流速越快、壓力計水柱越低（上緣接著壓力計，所以抓下緣）
    let midYg = 0;
    const grip = PL.ui.handle(cv, { slider: sN, label: "細い管の壁（上下に引いてしぼり具合を変える）", toValue: (x, y) => 46 / Math.max(1, y - midYg) });
    // 穿過每個截面的體積流率相同。把粒子等距放在累計體積軸上，再反推橫坐標。
    for(let i=0;i<74;i++) parts.push({x:0,y:((i*.618034)%1-.5)*1.86});
    function position(q,f){
      const a=f*.32/Math.PI;
      const volume=q*(1-2*a);
      if(volume<.34)return volume;
      if(volume>.66-2*a)return volume+2*a;
      let lo=.34,hi=.66;
      for(let i=0;i<16;i++){
        const x=(lo+hi)*.5;
        if(x-a*(1-Math.cos(Math.PI*(x-.34)/.32))<volume)lo=x;
        else hi=x;
      }
      return (lo+hi)/2;
    }
    function draw() {
      const { ctx, W, H } = cv; cv.clear(); D.bg(cv);
      const midY=H*.537, x0 = 30, x1 = W - 30, PW = x1 - x0;
      const AP = PL.apparatus;
      /* 文氏管：透明玻璃管裡流著水，上面接三支壓力計玻璃管 */
      AP.benchTop(ctx, W, H, H - 24);
      [0.12, 0.88].forEach(t => { AP.steel(ctx, x0 + PW * t - 4, midY + 46, 8, H - 24 - midY - 46, 8); AP.steel(ctx, x0 + PW * t - 18, H - 30, 36, 7, -6); });
      ctx.save();
      ctx.beginPath();
      for (let i = 0; i <= 100; i++) { const x = x0 + PW * i / 100, h = shape(PW * i / 100, PW); i ? ctx.lineTo(x, midY - h) : ctx.moveTo(x, midY - h); }
      for (let i = 100; i >= 0; i--) { const x = x0 + PW * i / 100, h = shape(PW * i / 100, PW); ctx.lineTo(x, midY + h); }
      ctx.closePath();
      const wg = ctx.createLinearGradient(0, midY - 46, 0, midY + 46);
      wg.addColorStop(0, "rgba(120,196,230,0.55)"); wg.addColorStop(0.5, "rgba(80,160,210,0.45)"); wg.addColorStop(1, "rgba(60,130,190,0.6)");
      ctx.fillStyle = wg; ctx.fill();
      ctx.strokeStyle = PL.theme.isLight() ? "rgba(70,110,140,0.85)" : "rgba(200,230,245,0.85)"; ctx.lineWidth = 2.4; ctx.stroke();
      ctx.restore();
      PL.theme.note(ctx, "#4f93c4", x0, midY - 46, PW, 92);
      // 粒子
      const v1 = sV.get(), A1 = 46;
      cv.state = { parts };
      parts.forEach((p,i)=>{
        p.x=position((flux+(i+.5)/parts.length)%1,1-1/sN.get());
        const h = shape(p.x * PW, PW), v = v1 * A1 / h;
        D.disc(ctx, x0 + p.x * PW, midY + p.y * (h - 6), 2.2, { fill: "rgba(235,248,255,0.9)" });
      });
      // 壓力管（越窄壓力越低）
      for(const j of [-.65,.65]){
        ctx.save();ctx.beginPath();
        for(let i=0;i<=86;i++){
          const x=i*PW/86,y=midY+j*shape(x,PW);
          if(i)ctx.lineTo(x0+x,y);else ctx.moveTo(x0,y);
        }
        ctx.strokeStyle="rgba(190,238,255,.57)";ctx.lineWidth=1.4;ctx.stroke();ctx.restore();
      }
      for(const u of [.18,.5,.82]){
        const x=x0+u*PW, v=v1*A1/shape(u*PW,PW), half=1.6*v+5;
        D.arrow(ctx,x-half,midY,x+half,midY,{color:PL.col("warn"),head:7,width:2.6});
        D.text(ctx,"v"+(u===.5?"₂":u<.5?"₁":"₃")+" "+PL.fmt(v,2)+" m/s",x,midY+70,{align:"center",size:11,weight:"700",color:PL.col("text")});
      }
      const gauge = (t, label) => {
        const x = x0 + PW * t, h = shape(PW * t, PW), v = v1 * A1 / h; const P = 0.5 * rho * (v1 * v1 - v * v);
        /* 壓力越低，水柱越矮。壓力差從 600 Pa 到 27 萬 Pa，照比例畫不下，所以壓縮過：只比高低，不能拿尺量。
           （以前正負號寫反，窄管的水柱反而衝出管口。） */
        const tubeTop = Math.max(47, midY - 170), full = tubeTop + 22, low = midY - shape(PW * 0.5, PW) - 8;
        const y = full + (low - full) * -P / (-P + 20000);
        AP.glassTube(ctx, x, tubeTop, midY - h + 2, 12, y);
        D.text(ctx, label, x, tubeTop - 8, { color: PL.col("text-dim"), size: 10, align: "center", weight: "700" });
        return { x, y, P };
      };
      const g1 = gauge(0.12, "P₁ 高い"), g2 = gauge(0.5, "P₂ 低い"), g3 = gauge(0.88, "P₃ = P₁");
      // 三支水柱比高低：虛線是 P₁ 的高度，箭頭是窄管少掉的壓力
      D.line(ctx, g1.x + 9, g1.y, g3.x - 9, g3.y, PL.col("accent-2"), 1.2, [5, 4]);
      if(g2.y-g1.y>7){
        D.arrow(ctx, g2.x + 16, g1.y, g2.x + 16, g2.y, { color: PL.col("danger"), width: 1.8, head: 7 });

      }
      D.text(ctx,"ΔP = "+PL.fmt(-g2.P/1000,2)+" kPa",W/2,Math.max(19,g1.y-54),{size:11.5,weight:"700",color:PL.col("danger"),align:"center"});
      D.text(ctx,"液柱高は圧縮表示",W/2,H-7,{align:"center",size:10,color:PL.col("text-dim")});
      const v2 = v1 * A1 / shape(PW * 0.5, PW);
      const throat=midY+shape(PW*.5,PW);
      D.line(ctx,W/2-8,throat+1,W/2+8,throat+1,PL.col("accent-2"),3);
      midYg=midY;grip.place(W/2,throat);
      rV2.set(v2, 2); rDp.set(0.5 * rho * (v2 * v2 - v1 * v1), 0);
    }
    const anim=PL.loop(dt=>{
      if(dt)flux=(flux+sV.get()*.08*dt/(1-.64/Math.PI*(1-1/sN.get())))%1;
      draw();
    });
    cv.onResize(draw); anim.start();
    return { stop() { anim.stop(); cv.destroy(); }, rerender: draw };
  }});

  /* 理想氣體與分子動能論 */
  /* 理想氣體與分子動能論 —— 旗艦改版
   *
   * 課本說「壓力來自分子碰撞器壁」，但學生看到的通常只是 PV = nRT 這條公式。
   * 這一版讓壓力真的「被撞出來」：
   *
   *   · 畫面裡是真的在運動與碰撞的分子，壓力由實際撞擊器壁的動量變化統計而來，
   *     不是用公式算出來再顯示
   *   · 推動活塞改變體積，壓力跟著變，PV 乘積維持不變（等溫）
   *   · 升溫時分子明顯變快，速率分布往右移，並自己長成馬克士威分布
   *
   * 依 PhET 的原則，把活塞推到極端會有合理反應：體積被壓到很小時，
   * 壓力急遽上升並顯示警示。
   */
  PL.register("gas", { build(root) {
    const L = PL.ui.layout(root, { chrome: "quiet" });
    const cv = PL.canvas.create(L.canvasWrap,.6,840,{minH:286});

    const BOX_W = 1.0, BOX_H = 0.62;      // 容器的模型尺寸（無單位，僅作幾何用）
    /*
     * 模型裡的數字換成真的單位（以前讀數寫「壓力 4.832」，沒有單位，也沒辦法和 nRT 對帳）：
     *   一顆代表 10²¹ 個氮氣分子，汽缸全長是 5 L。
     *   300 K 時模型的方均根速率 V0 = 0.42 × 1.15，對應氮氣的 √(3RT/M) = 517 m/s。
     *   模型的壓力是「單位時間、單位長度的動量變化」，兩邊各自滿足 P·V = N·k·T，比值是常數 PK。
     */
    const KB = 1.380649e-23, DOT = 1e21, VMAX = 5, V0 = 0.42 * 1.15;
    const MS = Math.sqrt(3 * 8.314 * 300 / 0.028) / V0, KEK = 1.5 * KB * 300 * 1e21 / (0.5 * V0 * V0);
    const PK = DOT * KB * 300 * 3 * BOX_H / (VMAX * 1e-3 * V0 * V0) / 1000;
    let particles = [];
    let pistonX = 0.78;                    // 活塞位置（0～1，佔容器寬的比例）
    let impulseAcc = 0, sampleTime = 0, shown = 0, pressure = 0;
    let speedHist = new Array(25).fill(0);

    PL.ui.section(L.controls, "気体の状態");
    const sN = PL.ui.slider(L.controls, { label: "分子の数 N", min: 20, max: 240, step: 10, value: 90, unit: "個", digits: 0, onInput: rebuild });
    const sT = PL.ui.slider(L.controls, { label: "温度 T", min: 100, max: 900, step: 25, value: 300, unit: "K", digits: 0, onInput: retemp });
    /* 活塞位置原本只在 stepPhysics 裡讀取，暫停時推活塞畫面完全不動——
       而「把體積壓小」正是波以耳定律要學生親手做的那個動作。 */
    const sPiston = PL.ui.slider(L.controls, { label: "体積 V", min: 1.25, max: 4.9, step: 0.05, value: 3.9, unit: "L", digits: 2,
      onInput: v => {
        // 等溫調整只改位置，不改速度。暫停中把活塞推到底也不能讓分子留在缸外。
        const next = v / VMAX, ratio = next / pistonX;
        particles.forEach(p => { p.x *= ratio; });
        pistonX = next; count();
      } });

    PL.ui.section(L.controls, "表示");
    const layers = PL.ui.chipGroup(L.controls, {
      multi: true, value: ["trails", "hist"],
      options: [
        { value: "trails", label: "衝突の光" },
        { value: "hist", label: "速さの分布" }
      ]
    });

    const row = PL.ui.buttonRow(L.controls);
    // 探測會反覆調整分子數。沿用同一批初始條件，只有「重新灑點」才重新抽樣。
    const sample = [];
    PL.ui.button(row, "分子をまきなおす", () => { sample.length = 0; rebuild(); drawAll(); }, { primary: true });

    PL.ui.note(L.controls,
      "1 粒は窒素分子 10²¹ 個を表します。圧力の値は PV = nRT で計算したものではなく、400 秒の間に分子が 1 粒ずつピストンに何回、どれだけの強さで当たるかを数えて足したものです。" +
      "温度を固定して、ピストンをゆっくり左へ押します。体積が小さくなると圧力は大きくなりますが、P×V はほとんど変わりません（ボイルの法則）。" +
      "次に温度を 100 K から 900 K まで上げて、分子が速くなり、速さの分布全体が右へ移る様子を見ます。");

    const rP = PL.ui.readout(L.readouts, { label: "圧力 P（測定）", unit: "kPa" });
    const rPV = PL.ui.readout(L.readouts, { label: "P × V", unit: "J" });
    const rVrms = PL.ui.readout(L.readouts, { label: "二乗平均速度", unit: "m/s" });
    const rKE = PL.ui.readout(L.readouts, { label: "平均の運動エネルギー", unit: "×10⁻²¹ J" });

    // 活塞左右推拉 → 體積；電熱板旋鈕上下拖 → 溫度
    let gOx = 0, gBw = 1;
    const gPiston = PL.ui.handle(cv, { slider: sPiston, label: "ピストン（左右に押したり引いたりして体積を変える）", toValue: x => (x - 7 - gOx) / gBw * VMAX });
    let column={base:1,span:1};
    const gColumn=PL.ui.handle(cv,{slider:sT,label:"温度計の液柱（上下にドラッグして温度を変える）",
      toValue:(x,y)=>100+800*((column.base-y)/column.span-.08)/.90});
    const gHeat = PL.ui.handle(cv, relGrip(sT, 5, "ホットプレートのつまみ（上下に引いて温度を調節）"));

    const cc = PL.ui.chart(PL.ui.charts(root), {
      title: "分子の速さの分布",
      cap: "棒は3方向の速度成分を合成した速さの集計で、曲線はマクスウェルの速さの分布。温度が高いほど分布は右に移り、幅も広くなる。"
    });

    /* 由溫度決定的特徵速率；係數只是為了讓畫面上的速度好看 */
    const speedScale = () => Math.sqrt(sT.get() / 300) * 0.42;

    function rebuild() {
      const n = sN.get();
      particles = [];
      /*
       * 三軸速率分量各自為常態分布，畫面投影到 x、y，直方圖使用三軸合成速率。
       * 分子之間不互撞，一開始灑成什麼樣子就會一直是那樣：
       * 以前用均勻亂數灑，直方圖永遠是一塊平台，和旁邊畫的理論曲線對不起來。
       */
      for (let i = 0; i < n; i += 1) {
        if (!sample[i]) {
          const sp = Math.sqrt(-Math.log(1 - Math.random())), a = Math.random() * TAU;
          sample.push({ x: Math.random() * 0.94 + 0.03, y: Math.random() * BOX_H * 0.94 + 0.02,
            vx:Math.cos(a)*sp,vy:Math.sin(a)*sp,
            vz:Math.sqrt(-Math.log(1-Math.random()))*Math.cos(Math.random()*TAU) });
        }
        const p = sample[i];
        particles.push({ x: p.x * pistonX * BOX_W, y: p.y, vx:p.vx,vy:p.vy,vz:p.vz,flash:0 });
      }
      /*
       * 顆數不多，亂數抽出來的能量會偏一點，而且左右、上下兩個方向分到的不一樣多；
       * 分子不互撞，這個偏差會一直留著（壓力因此可能差到 8%）。三個方向各自校正，P×V 才對得上 nRT。
       */
      const half = speedScale() * 1.15 / Math.sqrt(3), scale = key => {
        const k = half / (Math.sqrt(particles.reduce((s, p) => s + p[key] * p[key], 0) / Math.max(1, n)) || 1);
        particles.forEach(p => { p[key] *= k; });
      };
      scale("vx");scale("vy");scale("vz");count();
    }

    /* 改溫度時不重灑，而是等比例縮放速度——這樣看得出「同一群分子變快了」 */
    function retemp() {
      const target = speedScale();
      const current = Math.sqrt(particles.reduce((s, p) => s + p.vx*p.vx+p.vy*p.vy+p.vz*p.vz, 0) /
        Math.max(1, particles.length)) || 1e-6;
      const k = target * 1.15 / current;
      particles.forEach(p => { p.vx*=k;p.vy*=k;p.vz*=k; }); count();
    }
    /*
     * 條件一改，就把這群分子往後 400 秒會怎麼撞活塞數一遍：撞幾下、每下給多少動量。
     * 分子之間不互撞，每一顆什麼時候撞、撞幾次都直接算得出來，不必真的等 400 秒。
     * 數得不夠久讀數會亂跳：0.5 秒只撞到七、八下，誤差四成；40 秒約 0.5%，400 秒約 0.05%。
     * 播放時繼續往下累計。
     */
    function count() {
      const COUNT = 400, right = pistonX * BOX_W;
      impulseAcc = 0; sampleTime = COUNT; shown = 0;
      particles.forEach(p => {
        const v = Math.abs(p.vx), x = Math.min(p.x, right); if (v < 1e-6) return;
        const first = (p.vx > 0 ? right - x : right + x) / v;
        if (first <= COUNT) impulseAcc += 2 * v * (1 + Math.floor((COUNT - first) * v / (2 * right)));
      });
      pressure = impulseAcc / (COUNT * BOX_H);
    }
    rebuild();

    function stepPhysics(dt) {
      pistonX = sPiston.get() / VMAX;
      const right = pistonX * BOX_W;
      const sub = 2, h = dt / sub;
      for (let k = 0; k < sub; k += 1) {
        particles.forEach(p => {
          p.x += p.vx * h; p.y += p.vy * h;
          if (p.flash > 0) p.flash -= h * 4;

          if (p.x < 0) { p.x = -p.x; p.vx = -p.vx; }
          if (p.y < 0) { p.y = -p.y; p.vy = -p.vy; }
          if (p.y > BOX_H) { p.y = 2 * BOX_H - p.y; p.vy = -p.vy; }
          if (p.x > right) {
            p.x = 2 * right - p.x;
            p.vx = -p.vx;
            /*
             * 壓力就在這裡產生：每一次撞擊活塞，動量改變 2m|vx|。
             * 把一段時間內的總動量變化除以（時間 × 受力面積），就是壓力。
             * 這是「壓力來自碰撞」的字面實作，不是套公式。
             */
            impulseAcc += 2 * Math.abs(p.vx);
            p.flash = 1;
          }
        });
      }
      sampleTime += dt; shown += dt;
      if (shown >= 0.5) { pressure = impulseAcc / (sampleTime * BOX_H); shown = 0; }
    }

    function stats() {
      const n = Math.max(1, particles.length);
      const sumSq = particles.reduce((s, p) => s + p.vx*p.vx+p.vy*p.vy+p.vz*p.vz, 0);
      const vrms = Math.sqrt(sumSq / n);
      return { vrms, ke: 0.5 * sumSq / n, volume: pistonX * BOX_H };
    }

    function scene() {
      const { ctx, W, H } = cv;
      cv.clear(); D.bg(cv);
      const m = MC();
      const pad=38;
      const boxW = W - pad * 2 - 90, boxH = H - pad * 2 - 26;
      const ox=pad,oy=pad+3;
      const px = xm => ox + xm / BOX_W * boxW;
      const py = ym => oy + ym / BOX_H * boxH;

      const AP = PL.apparatus;
      AP.labRoom(ctx, W, H, oy + boxH + 36, { bench: "wood" });
      // 汽缸架在支腳上，底下的電熱板溫度越高越紅
      [ox + 20, ox + boxW - 30].forEach(lx => AP.steel(ctx, lx, oy + boxH, 8, 36, 8));
      AP.hotPlate(ctx, ox + boxW * 0.45, oy + boxH + 36, 120, (sT.get() - 100) / 800);
      // 容器：厚壁玻璃汽缸，看得出來是一個「裝著氣體的東西」
      D.rect(ctx, ox, oy, boxW, boxH, { fill: PL.theme.shade(0.28), stroke: PL.theme.pale(0.35), width: 2 });
      ctx.save();
      const cg = ctx.createLinearGradient(0, oy, 0, oy + boxH);
      cg.addColorStop(0.00, "rgba(226,244,252,0.16)");
      cg.addColorStop(0.12, "rgba(255,255,255,0.07)");
      cg.addColorStop(1.00, "rgba(180,206,222,0.05)");
      ctx.fillStyle = cg; ctx.fillRect(ox, oy, boxW, boxH);
      ctx.strokeStyle = "rgba(206,232,244,0.55)"; ctx.lineWidth = 2;
      ctx.strokeRect(ox, oy, boxW, boxH);
      ctx.restore();

      // 活塞：金屬盤 + 推桿
      const pistonPx = px(pistonX * BOX_W);
      AP.steel(ctx, pistonPx, oy + 2, 15, boxH - 4, -10);
      ctx.strokeStyle = "rgba(28,34,44,0.6)"; ctx.lineWidth = 1;
      ctx.strokeRect(pistonPx + 0.5, oy + 2.5, 14, boxH - 5);
      const handleX=ox+boxW+32;
      AP.steel(ctx,pistonPx+15,oy+boxH/2-5,handleX-pistonPx-15,10,8);
      // 推桿末端的握把
      AP.brassDisc(ctx,handleX,oy+boxH/2,8);
      const nrt=particles.length*DOT*KB*sT.get();
      const tx=(q,x,y,align="center")=>D.text(ctx,q,x,y,{size:11,weight:"700",align,color:PL.col("text")});
      tx("PV = "+PL.fmt(pressure*PK*pistonX*VMAX,0)+" J",ox,22,"left");
      tx("nRT = "+PL.fmt(nrt,0)+" J",ox+boxW+28,22,"right");
      D.line(ctx,pistonPx,oy-7,pistonPx,oy,PL.col("warn"),3);
      AP.steel(ctx,ox-5,oy-3,boxW+9,6,4);
      AP.steel(ctx,ox-5,oy+boxH-3,boxW+9,6,4);
      AP.steel(ctx,ox-5,oy-3,7,boxH+6,-14);
      AP.lcd(ctx,W-110,H-52,100,20,PL.fmt(sPiston.get(),2)+" L",{align:"center"});
      gOx = ox; gBw = boxW; gPiston.place(pistonPx + 7, oy + boxH / 2);
      gHeat.place(ox + boxW * 0.45 + 36, oy + boxH + 25);

      // 分子
      const ramp=["#317bfa","#38d3be","#f2c241","#ff673c"];
      ctx.save();ctx.beginPath();ctx.rect(ox+2,oy+3,pistonPx-ox-2,boxH-6);ctx.clip();
      particles.forEach((p,i)=>{
        const X=px(p.x),Y=py(p.y), speed=Math.hypot(p.vx,p.vy);
        const color=ramp[Math.min(3,Math.floor(speed*2.25+.43))];
        if (layers.has("trails") && p.flash > 0) {
          ctx.save(); ctx.globalAlpha = p.flash * 0.6;
          D.disc(ctx, pistonPx, Y, 7, { fill: PL.col("warn") });
          ctx.restore();
        }
        if(i%5===0)D.line(ctx,X,Y,X+12*p.vx,Y+12*p.vy,color,1.35);
        D.disc(ctx,X,Y,2.7,{fill:color});
      });

      // 溫度計式的側邊指示
      ctx.restore();
      const s = stats();
      const barX = W - 62;
      D.text(ctx, sT.get() + " K", barX + 16, oy + 12, { color: PL.col("danger"), size: 12, align: "center", weight: "700" });
      const warm = Math.min(1, (sT.get() - 100) / 800);
      AP.thermometer(ctx,barX+16,oy+22,oy+boxH,16,.08+.9*warm);
      const base=oy+boxH-16*.85*1.4,span=base-oy-22;
      column={base,span};
      gColumn.place(barX+16,base-span*(.08+.9*warm));

      // 壓力過高的警示：把活塞推到極端時該有的反應
      const volume=pistonX;
      AP.lcd(ctx,W-110,H-27,100,22,PL.fmt(pressure*PK,1)+" kPa",{align:"center"});
      cv.state = { ps: particles, x: pistonX, high: BOX_H, T: sT.get(), P: pressure * PK, V: pistonX * VMAX, vrms: s.vrms * MS, v0: speedScale() };
      rP.set(pressure * PK, 1);
      rPV.set(pressure * PK * pistonX * VMAX, 0);      // kPa × L = J
      rVrms.set(s.vrms * MS, 0);
      rKE.set(s.ke * KEK, 2);

      PL.ui.caption(cv,
        "圧力の値は、分子が実際にピストンにぶつかるときの運動量の変化を数えて求めています。ピストンを左へ押すと衝突が増え、圧力が上がります。");
    }

    function chart(){
      const visible=layers.has("hist");
      const parent=cc.canvas.parentElement||cc.canvas.parentNode;
      if(parent)parent.hidden=!visible;
      cc.clear();
      if(!visible)return;
      /*
       * 統計速率直方圖。橫軸固定、縱軸是真的顆數：
       * 以前兩軸都跟著溫度縮放，加熱之後圖形一模一樣，看不出「往右移、變矮變寬」。
       */
      const VX=Math.max(2000,500*Math.ceil(Math.max(...particles.map(p=>Math.hypot(p.vx,p.vy,p.vz)*MS))/500)),N=particles.length, bin = VX / speedHist.length;
      speedHist.fill(0);
      particles.forEach(p => { const i = Math.floor(Math.hypot(p.vx,p.vy,p.vz)*MS / bin); if (i < speedHist.length) speedHist[i] += 1; });
      // 低溫、大量分子時，最高柱和理論曲線都可能超過原本的 32 顆。
      const sigma = speedScale() * 1.15 / Math.sqrt(3) * MS, rms = sigma*Math.sqrt(3);
      const peak = Math.max(N*bin/sigma*Math.sqrt(8/Math.PI)/Math.E, ...speedHist);
      const TOP = Math.max(32, Math.ceil((peak + 1) / 8) * 8);
      const gph = PL.graph(cc, { x: 46, y: 14, w: cc.W - 60, h: cc.H - 36 }, { x0: 0, x1: VX, y0: 0, y1: TOP });
      gph.frame({ xlabel: "速さ (m/s)", ylabel: "分子の粒の数" });
      gph.grid(5, 3);
      speedHist.forEach((n, i) => {
        if (!n) return;
        const x0 = gph.X(bin * i), x1 = gph.X(bin * (i + 1));
        D.rect(cc.ctx, x0, gph.Y(n), Math.max(1, x1 - x0 - 1), gph.Y(0) - gph.Y(n),
          { fill: "rgba(150,190,230,0.38)" });
      });
      /* 二維的馬克士威分布：f(v) = v/σ²·exp(−v²/2σ²)，乘上顆數與格寬就是每一格該有幾顆 */
      gph.fn(v => N*bin*Math.sqrt(2/Math.PI)*v*v/(sigma**3)*Math.exp(-v*v/(2*sigma*sigma)), { color: MC(), width: 2.2, samples: 200 });
      D.line(cc.ctx, gph.X(rms), gph.Y(0), gph.X(rms), gph.Y(TOP) + 16, PL.theme.pale(0.5), 1.2, [4, 3]);
      D.text(cc.ctx, "二乗平均速度 " + PL.fmt(rms, 0) + " m/s", gph.X(rms) + 6, gph.Y(TOP) + 14, { color: PL.col("text-dim"), size: 11 });
    }

    function drawAll() { scene(); chart(); }

    const anim = PL.loop(dt => {
      if (dt) stepPhysics(Math.min(dt, 0.05));
      drawAll();
    }, 50);

    cv.onResize(scene); cc.onResize(chart);
    drawAll(); anim.start();
    return {
      stop() { anim.stop(); cv.destroy(); cc.destroy(); },
      rerender: drawAll
    };
  }});

  /* 氣體定律（波以耳 / 查理） */
  PL.register("gas-laws", { build(root) {
    const L = PL.ui.layout(root, { chrome: "quiet" });
    const cv = PL.canvas.create(L.canvasWrap,.66,780,{minH:306});
    const sProc = PL.ui.select(L.controls, { label: "過程", value: "iso", mode: true, options: [{ value: "iso", label: "等温（ボイル）" }, { value: "isobar", label: "定圧（シャルル）" }], onChange: () => pick() });
    /* 等溫時學生動的是體積、等壓時動的是溫度：各給一根有名字、有單位的滑桿，用不到的那根收起來 */
    const sV = PL.ui.slider(L.controls, { label: "体積 V", min: 0.8, max: 3.2, step: 0.04, value: 2, unit: "L", digits: 2, onInput: () => draw() });
    const sT = PL.ui.slider(L.controls, { label: "温度 T", min: 120, max: 480, step: 5, value: 300, unit: "K", digits: 0, onInput: () => draw() });
    const pick = () => { const iso = sProc.get() === "iso"; sV.show(iso); sT.show(!iso); draw(); };
    sT.show(false);
    PL.ui.note(L.controls, "再生を押して、シリンダーの中の分子を見ます。等温ではピストンを直接つかんで押し下げると、分子の速さは変わりませんが、ピストンにぶつかる回数が増えて圧力が大きくなります。定圧ではホットプレートを引いて温度を上げると、分子が速くなり、ピストンが押し上げられて体積が大きくなります。");
    const rP = PL.ui.readout(L.readouts, { label: "圧力 P", unit: "kPa" });
    const rV = PL.ui.readout(L.readouts, { label: "体積 V", unit: "L" });
    const rT = PL.ui.readout(L.readouts, { label: "温度 T", unit: "K" });
    const rC = PL.ui.readout(L.readouts, { label: "P × V ÷ T", unit: "J/K" });
    function state() {                       // 一瓶 0.24 mol 的氣體：300 kPa、2 L、300 K，P × V ÷ T 一直是 2 J/K
      if (sProc.get() === "iso") { const V = sV.get(); return { V, T: 300, P: 600 / V }; }
      const T = sT.get(); return { V: 2 * T / 300, T, P: 300 };
    }
    /*
     * 汽缸裡的分子：位置用「佔氣柱寬、高的比例」存，活塞一動整群跟著壓扁或拉開。
     * 速率 ∝ √T（每顆分子有自己的速率倍數，模擬速率分布）；撞到四壁彈性反射。
     * 撞活塞的次數就是壓力的來源：
     *   等溫壓縮——速率不變、氣柱變矮，撞得更頻繁 → P ∝ 1/V
     *   等壓加熱——分子變快、但活塞被推高，撞擊頻率 × 每次的動量剛好不變 → P 固定
     * 讀數仍由 PV = 常數 × T 計算；分子只負責讓學生看見這件事為什麼成立。
     */
    const N = 36, mol = [];
    let seed = 11;
    const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    for (let i = 0; i < N; i++) {
      const a = rnd() * TAU, f = 0.55 + rnd() * 0.9;
      mol.push({ x: rnd(), y: rnd(), vx: Math.cos(a) * f, vy: Math.sin(a) * f, flash: 0 });
    }
    const BASE = 95;                           // 300 K 時的典型速率（px/s，慢動作）
    const piston = PL.motion.follower(2, { omega: 6, zeta: 0.6 });
    let hits=0,rate=0,rateT=0,flashes=[],last="";
    const clock = PL.motion.clock(dt => draw(dt));
    let geo = null;
    // 等溫：抓活塞壓；等壓：活塞自由浮動，學生能動的是加熱板
    const gPiston = PL.ui.handle(cv, { slider: sV, label: "ピストン（上下に引いて体積を変える）",
      toValue: (x, y) => geo ? (geo.cylBot - (y + 6)) / geo.fullH * 3.2 : sV.get() });
    let scale={left:0,width:1};
    // 等壓模式下，從最高溫往下拖加熱板時會碰到螢幕底邊；曲線上的點可以向左降溫。
    const temperatureDot=PL.ui.handle(cv,{slider:sT,label:"等圧線上の点（左右に動かして温度を変える）",toValue:x=>540*(x-scale.left)/scale.width});
    let heatStart = null;
    const gHeat = PL.ui.handle(cv, { slider: sT, label: "ホットプレート（上下に引いて温度を調節）",
      toValue: (x, y) => { if (!heatStart) heatStart = { y, v: sT.get() }; return heatStart.v + (heatStart.y - y) / 140 * 360; },
      onRelease: () => { heatStart = null; } });
    function draw(dt) {
      const { ctx, W, H } = cv; cv.clear(); D.bg(cv);
      const s=state(), key=sProc.get()+s.V+"/"+s.T;
      if(last!==key){hits=rate=rateT=0;flashes=[];last=key;}
      // 汽缸
      const AP = PL.apparatus;
      const cylX = 40, cylW = 80, cylTop = 70, cylBot = H - 56, fullH = cylBot - cylTop;
      // 活塞追上新體積：有質量的活塞被推動，會稍微晃一下才停（暫停時直接到位）
      const Vs = piston.update(s.V, dt, clock.running);
      const gasH = fullH * PL.clamp(Vs / 3.2, 0.1, 1);
      AP.benchTop(ctx, W, H, H - 30);
      /* 等溫：壓力靠活塞上的砝碼決定（砝碼越多壓力越大）；等壓：砝碼不變、底下加熱 */
      const iso = sProc.get() === "iso";
      AP.hotPlate(ctx, cylX + cylW / 2, H - 30, cylW + 30, iso ? 0 : (s.T - 120) / 360);
      const hue = PL.clamp((s.T - 120) / 360, 0, 1);
      const pistonY = cylBot - gasH;
      AP.cylinderPiston(ctx, cylX, cylTop, cylW, fullH, pistonY, {
        gas: "rgb(" + Math.round(120 + 110 * hue) + "," + Math.round(150 - 60 * hue) + "," + Math.round(220 - 150 * hue) + ")",
        weights: Math.max(1, Math.round(s.P / 110)), rod: 16
      });
      // 分子運動：px/s 換成「每秒走過幾個氣柱寬／高」，氣柱變矮時同樣速率撞頂更頻繁
      const gw = cylW - 10, gh = Math.max(6, gasH - 6), k = Math.sqrt(s.T / 300);
      if (dt > 0) {
        mol.forEach(m => {
          m.x += m.vx * BASE * k * dt / gw; m.y += m.vy * BASE * k * dt / gh;
          if (m.x < 0) { m.x = -m.x; m.vx = Math.abs(m.vx); }
          if (m.x > 1) { m.x = 2 - m.x; m.vx = -Math.abs(m.vx); }
          if (m.y > 1) { m.y = 2 - m.y; m.vy = -Math.abs(m.vy); }
          if (m.y < 0) { m.y = -m.y; m.vy = Math.abs(m.vy); hits++; m.flash = 1; flashes.push({ x: m.x, a: 1 }); }
          m.x = PL.clamp(m.x, 0, 1); m.y = PL.clamp(m.y, 0, 1);
          if (m.flash > 0) m.flash -= dt * 5;
        });
        flashes.forEach(f => { f.a -= dt * 4; }); flashes = flashes.filter(f => f.a > 0);
        // 撞擊頻率：每 0.5 秒結算一次，再做指數平滑，數字才讀得出來
        rateT += dt;
        if (rateT >= 0.5) { rate = rate ? rate * 0.6 + (hits / rateT) * 0.4 : hits / rateT; hits = 0; rateT = 0; }
      }
      const Lt = PL.theme.isLight(), dotC = Lt ? "rgba(26,40,90,0.85)" : "rgba(236,242,255,0.92)";
      const gx0 = cylX + 5, gy0 = pistonY + 3;
      cv.state = { Vs, mol, flashes };
      ctx.save();
      mol.forEach((m,i)=>{
        const px = gx0 + m.x * gw, py = gy0 + m.y * gh;
        ctx.fillStyle = m.flash > 0 ? (Lt ? "#d0453a" : "#ffd36b") : dotC;
        if(i%4===0) D.line(ctx,px,py,px+7*m.vx*k,py+7*m.vy*k,dotC,1.2);
        ctx.beginPath();ctx.arc(px,py,2.6,0,TAU);ctx.fill();
      });
      // 撞到活塞底面的位置亮一下：每一下都是一次推力
      ctx.strokeStyle = Lt ? "#d0453a" : "#ffd36b"; ctx.lineWidth = 2;
      flashes.forEach(f => { ctx.globalAlpha = Math.max(0, f.a); const x = gx0 + f.x * gw; ctx.beginPath(); ctx.moveTo(x - 5, pistonY + 1); ctx.lineTo(x + 5, pistonY + 1); ctx.stroke(); });
      ctx.restore();
      D.text(ctx,iso?"等温 300 K":"定圧 300 kPa", cylX + cylW / 2, 18, { color: PL.col("text"), size: 11, align: "center", weight: "700" });
      geo = { cylBot, fullH };
      if (iso) { gHeat.hide(); gPiston.place(cylX + cylW / 2, pistonY - 6); }
      else { gPiston.hide(); gHeat.place(cylX + cylW / 2 + 34, H - 40); }
      // P–V 圖
      const bx=cylX+cylW+40,by=54,bw=W-bx-20,bh=H-84;
      const g=PL.graph(cv,{x:bx,y:by,w:bw,h:bh},iso?{x0:0,x1:4,y0:0,y1:800}:{x0:0,x1:540,y0:0,y1:4});
      g.frame({title:iso?"P – V グラフ":"V – T グラフ",xlabel:iso?"V (L)":"T (K)",ylabel:iso?"P (kPa)":"V (L)"});
      g.grid(4,4);
      const curve=iso?Array.from({length:121},(_,i)=>[.8+i*.02,600/(.8+i*.02)]):[[120,.8],[480,3.2]];
      g.curve(curve,{color:MC(),width:2.2});
      if(!iso)g.curve([[0,0],[120,.8]],{color:MC(),width:1.4,dash:[3,3]});
      const x=iso?s.V:s.T,y=iso?s.P:s.V,color=PL.col("accent-2");
      D.line(ctx,g.X(x),g.Y(y),g.X(x),g.Y(0),color,1.3,[3,3]);
      D.line(ctx,g.X(x),g.Y(y),g.X(0),g.Y(y),color,1.3,[3,3]);
      g.dot(x,y,{color,glow:color});
      scale={left:bx,width:bw};
      if(iso)temperatureDot.hide();else temperatureDot.place(g.X(x),g.Y(y));
      const detail=iso?"PV = 600 J":"V/T = 1/150 L/K";
      D.text(ctx,detail,bx+bw-9,by+22,{size:11,weight:"700",align:"right",color});
      if(clock.running&&rate>0)D.text(ctx,"毎秒の衝突 "+PL.fmt(rate,0),W-20,22,{size:10.5,align:"right",color:PL.col("text-dim")});
      rP.set(s.P, 0); rV.set(s.V, 2); rT.set(s.T, 0); rC.set(s.P * s.V / s.T, 2);
    }
    cv.onResize(() => draw()); draw();
    return { stop() { clock.stop(); cv.destroy(); }, rerender: () => draw() };
  }});

  /* 熱平衡與比熱 */
  PL.register("heat", { build(root) {
    const L = PL.ui.layout(root, { controls: "bottom", chrome: "quiet" });
    const cv = PL.canvas.create(L.canvasWrap,.56,780,{minH:304});
    let T1, T2, running = false, tRun = 0;
    const s1 = PL.ui.slider(L.controls, { label: "物体 1 の温度", min: 0, max: 100, step: 1, value: 80, unit: "°C", digits: 0, onInput: reset });
    const sm1 = PL.ui.slider(L.controls, { label: "物体 1 の質量", min: 0.5, max: 4, step: 0.5, value: 2, unit: "kg", digits: 1, onInput: reset });
    const s2 = PL.ui.slider(L.controls, { label: "物体 2 の温度", min: 0, max: 100, step: 1, value: 20, unit: "°C", digits: 0, onInput: reset });
    const sm2 = PL.ui.slider(L.controls, { label: "物体 2 の質量", min: 0.5, max: 4, step: 0.5, value: 1, unit: "kg", digits: 1, onInput: reset });
    const row = PL.ui.buttonRow(L.controls);
    PL.ui.button(row, "ふれさせる", () => { running = true; anim.start(); }, { primary: true, trigger: true });
    PL.ui.button(row, "リセット", reset);
    const rTf = PL.ui.readout(L.readouts, { label: "熱平衡の温度", unit: "°C" });
    const rT1 = PL.ui.readout(L.readouts, { label: "物体 1", unit: "°C" });
    const rT2 = PL.ui.readout(L.readouts, { label: "物体 2", unit: "°C" });
    function reset() { T1 = s1.get(); T2 = s2.get(); running = false; tRun = 0; }
    reset();
    // 接觸前把兩支溫度計的液柱拉到想要的初溫（溫度計 0–100 °C 對應整支液柱）
    let th1 = null, th2 = null;
    const thermoT = (g, y) => g ? 100 * (1 - (y - g.top) / (g.bot - g.top)) : 0;
    const g1 = PL.ui.handle(cv, { slider: s1, label: "物体 1 の温度計（上下に引いてはじめの温度を決める）", toValue: (x, y) => thermoT(th1, y) });
    const g2 = PL.ui.handle(cv, { slider: s2, label: "物体 2 の温度計（上下に引いてはじめの温度を決める）", toValue: (x, y) => thermoT(th2, y) });
    const tcol = T => { const t = PL.clamp(T / 100, 0, 1); return `rgb(${Math.round(60 + 195 * t)},${Math.round(120 - 60 * t)},${Math.round(220 - 200 * t)})`; };
    function draw() {
      const { ctx, W, H } = cv; cv.clear(); D.bg(cv);
      const m1 = sm1.get(), m2 = sm2.get(), Tf = (m1 * T1 + m2 * T2) / (m1 + m2);
      const AP = PL.apparatus;
      /* 左半：兩杯水靠在一起（中間夾一片銅板），溫度計插在水裡；右半：溫度–時間曲線 */
      const benchY = Math.round(H * 0.8), sceneW = W * 0.5, bh = Math.min(120, benchY * 0.42);
      AP.labRoom(ctx, W, H, benchY, {});
      const touching=running||tRun>0,gap=touching?4:12;
      const cx=sceneW*.506, maxWidth=Math.min(115,sceneW*.43);
      const w1=maxWidth*(.59+.1025*m1),w2=maxWidth*(.59+.1025*m2);
      const b1=cx-gap-w1/2,b2=cx+gap+w2/2;
      for(const [x,w,temp] of [[b1,w1,T1],[b2,w2,T2]]){
        ctx.fillStyle=tcol(temp);ctx.fillRect(x-w/2+3,benchY-bh*.84,w-6,bh*.84-3);
        AP.beaker(ctx,x,benchY,w,bh,.84);
      }
      if(touching){
        AP.brass(ctx,cx-4,benchY-bh*.9,8,bh*.9);
        for(let j=0;j<5;j++)D.line(ctx,cx-4,benchY-bh*(.12+.16*j),cx+4,benchY-bh*(.12+.16*j),"#71421d",1);
      }
      AP.thermometer(ctx, b1 - w1 * 0.22, Math.max(44,benchY-bh-58), benchY - 16, 11, PL.clamp(T1, 0, 100) / 100);
      AP.thermometer(ctx, b2 + w2 * 0.22, Math.max(44,benchY-bh-58), benchY - 16, 11, PL.clamp(T2, 0, 100) / 100);
      // 液柱頂端位置：與 apparatus.thermometer 的算法一致（球泡半徑 0.85w）
      const tTop = Math.max(44,benchY-bh-58), tBot = benchY - 16 - 11 * 0.85 * 1.4, colY = T => tBot - (tBot - tTop) * PL.clamp(T, 0, 100) / 100;
      th1 = th2 = { top: tTop, bot: tBot };
      if (running || tRun > 0) { g1.hide(); g2.hide(); }
      else { g1.place(b1 - w1 * 0.22, colY(T1)); g2.place(b2 + w2 * 0.22, colY(T2)); }
      D.text(ctx, PL.fmt(T1,1)+"°C",b1,tTop-13, { color: PL.col("text"), size: 11, align: "center", weight: "700" });
      D.text(ctx, PL.fmt(T2,1)+"°C",b2,tTop-13, { color: PL.col("text"), size: 11, align: "center", weight: "700" });
      D.text(ctx, "① " + m1 + " kg", b1, benchY + 16, { color: PL.col("text"), size: 10.5, align: "center", weight: "700" });
      D.text(ctx, "② " + m2 + " kg", b2, benchY + 16, { color: PL.col("text"), size: 10.5, align: "center", weight: "700" });
      // 接觸後熱量經銅板由高溫流向低溫（箭頭越粗，溫差越大）
      const dT = T1 - T2;
      cv.state = { running, tRun, T1, T2 };
      if (running&&Math.abs(dT)>.1) {
        const dir = dT > 0 ? 1 : -1, k = PL.clamp(Math.abs(dT) / 60, 0.2, 1);
        [.28,.49].forEach(f => D.arrow(ctx, cx - dir * 18, benchY - bh * f, cx + dir * 18, benchY - bh * f, { color: PL.col("danger"), width: 1.5 + 2.5 * k, head: 7 }));
        D.text(ctx, "熱", cx, benchY - bh * 0.72, { color: PL.col("danger"), size: 11, align: "center", weight: "800" });
      }
      D.text(ctx, !touching?"離した状態":Math.abs(dT)<.1?"熱平衡":"熱は高温から低温へ移る", cx, 24, { color: PL.col("text-dim"), size: 11, align: "center" });
      // 右半：溫度–時間（兩條線往終溫靠攏）
      const T10 = s1.get(), T20 = s2.get(), Tf0 = (m1 * T10 + m2 * T20) / (m1 + m2);
      const rate=1/m1+1/m2,end=6/rate;
      const gx = W * 0.558, gy = 26, gw = W - gx - 18, gh = benchY - 44;
      const g = PL.graph(cv, { x: gx, y: gy, w: gw, h: gh }, { x0: 0, x1:end,y0:0, y1: 100 });
      g.frame({ title: "温度－時間", xlabel: "t（イメージ）", ylabel: "T (°C)" }); g.grid(4, 5);
      g.hline(Tf0, { color: PL.col("warn"), dash: [6, 5], width: 1.4 });
      D.text(ctx,"最後の温度 "+PL.fmt(Tf0,1)+" °C",gx+gw/2,benchY+24,{size:11,color:PL.col("warn"),align:"center",weight:"700"});
      const tNow=Math.min(tRun,end);
      for(const [start,value,color] of [[T10,T1,T10>=T20?"#e5484d":"#3b82f6"],[T20,T2,T10>=T20?"#3b82f6":"#e5484d"]]){
        const curve=u=>Tf0+(start-Tf0)*Math.exp(-rate*u);
        g.fn(curve,{color,width:1.5,dash:[4,3]});
        if(tNow>0)g.curve(Array.from({length:80},(_,i)=>{const u=i*tNow/79;return [u,curve(u)];}),{color,width:2.5});
        g.dot(tNow,value,{color});
      }
      PL.ui.caption(cv, "最後の温度の点線はまん中には来ず、質量の大きいほうに寄ります。" +
        "2 つの質量を同じにすると、点線はちょうど 2 つの温度のまん中に来ます。");
      rTf.set(Tf, 1); rT1.set(T1, 1); rT2.set(T2, 1);
    }
    const anim = PL.loop(dt => {
      if(dt&&running){
        const m1=sm1.get(),m2=sm2.get(),rate=1/m1+1/m2;
        const Tf=(m1*s1.get()+m2*s2.get())/(m1+m2);
        tRun=Math.min(6/rate,tRun+dt);
        const factor=Math.exp(-rate*tRun);
        T1=Tf+(s1.get()-Tf)*factor;
        T2=Tf+(s2.get()-Tf)*factor;
        if(Math.abs(T1-T2)<.05||tRun>=6/rate){T1=T2=Tf;running=false;}
      }
      draw();
    });
    cv.onResize(draw); draw();
    return { stop() { anim.stop(); cv.destroy(); }, rerender: draw };
  }});

  /* 熱力學第一定律 */
  PL.register("thermo1", { build(root) {
    const L = PL.ui.layout(root, { controls: "bottom", chrome: "quiet" });
    const cv = PL.canvas.create(L.canvasWrap,.56,780,{minH:308});
    const sQ = PL.ui.slider(L.controls, { label: "吸収した熱量 Q", min: -50, max: 100, step: 5, value: 60, unit: "J", digits: 0, onInput: draw });
    const sW = PL.ui.slider(L.controls, { label: "外にした仕事 W", min: -50, max: 100, step: 5, value: 40, unit: "J", digits: 0, onInput: draw });
    PL.ui.note(L.controls, "ΔU = Q − W。等温では ΔU=0、定積では W=0（ΔU=Q）、断熱では Q=0（ΔU=−W）。");
    const rU = PL.ui.readout(L.readouts, { label: "内部エネルギーの変化 ΔU", unit: "J" });
    const rTrend = PL.ui.readout(L.readouts, { label: "温度の変化" });
    let tt = 0, pg = null;
    // 活塞高度直接對應作功 W（氣柱 = 0.45 缸高 + 0.5 px/J）；電熱板旋鈕上下拖改吸放熱 Q
    const gW = PL.ui.handle(cv, { slider: sW, label: "ピストン（上下に引く：外にする仕事 W）", toValue: (x, y) => (pg.bot-y-6-pg.h0)/pg.unit });
    let qScale={mid:0,w:1};
    const heatDot=PL.ui.handle(cv,{slider:sQ,label:"熱量の棒（左は放熱、右は吸熱）",toValue:x=>300*(x-qScale.mid)/qScale.w});
    const gQ = PL.ui.handle(cv, relGrip(sQ, 0.8, "ホットプレートのつまみ（上下に引く：熱の出入り Q）"));
    function draw() {
      const { ctx, W, H } = cv; cv.clear(); D.bg(cv);
      const Q = sQ.get(), Wk = sW.get(), dU = Q - Wk, T = 300 + dU * 1.2;
      /* 汽缸：活塞上壓著砝碼，氣體分子的跑動快慢跟著溫度（內能）走 */
      const AP = PL.apparatus;
      const benchY=H-30,cylX=W*.114,cylW=Math.min(146,W*.23),cylH=Math.min(252,H-110),cylBot=benchY-26,unit=cylH*.0031,gasH=cylH*.48+Wk*unit;
      cv.state = { tt, T, gasH, cylH };
      AP.labRoom(ctx, W, H, benchY, {});
      // 吸熱時底下的電熱板發紅；放熱時換成一盆冰
      if (Q >= 0) AP.hotPlate(ctx, cylX + cylW / 2, benchY, cylW + 30, Q / 100);
      else {
        ctx.fillStyle = "rgba(170,215,240,0.9)"; ctx.fillRect(cylX - 12, benchY - 22, cylW + 24, 22);
        for(let i=0;i<Math.floor((cylW+20)/17);i++) { ctx.fillStyle = "rgba(235,248,255,0.95)"; ctx.fillRect(cylX - 8 + i * 17, benchY - 26 + (i % 2) * 3, 13, 10); }
      }
      const hue = PL.clamp(0.5 + dU / 200, 0, 1);
      AP.cylinderPiston(ctx, cylX, cylBot - cylH, cylW, cylH, cylBot - gasH, {
        gas: "#" + [Math.round(120 + 110 * hue), Math.round(150 - 60 * hue), Math.round(220 - 150 * hue)].map(v => v.toString(16).padStart(2, "0")).join(""),
        rod: 18, weights: 2, particles: 34, t: tt * Math.sqrt(T / 300) * 1.6
      });
      pg={bot:cylBot,h0:cylH*.48,unit};
      gW.place(cylX + cylW / 2, cylBot - gasH - 6);
      gQ.place(cylX + cylW / 2 + (cylW + 30) * 0.3, benchY - 13);
      // 溫度計貼在汽缸旁：溫度 ∝ 內能
      AP.thermometer(ctx, cylX + cylW + 22, cylBot - cylH + 10, cylBot - 4, 12, PL.clamp((T-120)/360, 0, 1));
      D.text(ctx, PL.fmt(T, 0) + " K", cylX + cylW + 22, cylBot - cylH, { color: PL.col("text"), size: 10.5, align: "center", weight: "700" });
      if (Q !== 0) {                                   // 吸熱往氣體裡指，放熱往外指
        const qx = cylX + cylW / 2 - 30, yIn = cylBot - 30, yOut = benchY + 2, inn = Q > 0;
        D.arrow(ctx, qx, inn ? yOut : yIn, qx, inn ? yIn : yOut, { color: PL.col("danger"), width: 2.2 });
        D.text(ctx, inn ? "Q 入" : "Q 出", qx + 6, yIn - 6, { color: PL.col("danger"), size: 12 });
      }
      if (Wk !== 0) {
        const py=cylBot-gasH-7,up=Wk>0,x=cylX-20;
        const h=13+Math.abs(Wk)*.24;
        D.arrow(ctx,x,py+(up?h:0),x,py+(up?0:h),{color:PL.col("accent-2"),width:2.7});
        D.text(ctx,"W",x,py-6,{size:12,align:"center",weight:"700",color:PL.col("accent-2")});
      }
      const bx=W*.494,bw=W-bx-14,bh=Math.min(198,H*.695);
      AP.infoCard(ctx,bx,10,bw,bh);
      D.text(ctx,"ΔU = Q − W",bx+bw/2,32,{align:"center",weight:"700",size:12});
      const bar=(i,name,v,color)=>{
        const y=40+i*(bh-40)/3, w=bw-30;
        D.text(ctx,name,bx+14,y+8,{weight:"700",size:11,color});
        D.text(ctx,v+" J",bx+bw-14,y+8,{size:11,align:"right",color,weight:"700"});
        D.rect(ctx,bx+15,y+14,w,9,{fill:PL.theme.pale(.18),r:3});
        const dx=v*w/300,mid=bx+bw/2;
        if(v)D.rect(ctx,mid+Math.min(dx,0),y+14,Math.abs(dx),9,{fill:color});
        D.line(ctx,mid,y+12,mid,y+25,PL.col("text"),1);
        if(i===0){
          qScale={mid,w};
          D.disc(ctx,mid+dx,y+18.5,5.5,{fill:color,stroke:PL.col("text"),width:1.25});
          heatDot.place(mid+dx,y+18.5);
        }
      };
      bar(0,"Q",Q,PL.col("danger"));
      bar(1,"W",Wk,PL.col("accent-2"));
      bar(2,"ΔU",dU,PL.col(dU>0?"warn":dU<0?"accent-2":"ok"));
      const kind=Wk===0&&Q!==0?"定積":Q===0&&Wk!==0?"断熱":dU===0?"内部エネルギーは一定":"";
      const mid=bx+bw/2;
      D.text(ctx,kind+"  300 K → "+T+" K",mid,bh+34,{size:11,align:"center",weight:"700",maxWidth:bw});
      rU.set(dU, 0); rTrend.set(dU > 0 ? "温度が上がる" : dU < 0 ? "温度が下がる" : "変わらない");
    }
    const anim = PL.loop(dt => { if (dt) tt += dt; draw(); });
    cv.onResize(draw); draw(); anim.start();
    return { stop() { anim.stop(); cv.destroy(); }, rerender: draw };
  }});

  /*
   * 熱機原理：試管噴塞（國中經典演示，教學模型對齊公開國中實驗設計）
   *
   * 不是卡諾效率，而是「受熱氣體膨脹作功 → 內能變力學能」：
   *   酒精燈加熱 → 水汽化、管內壓力升高 → 壓力剛好克服塞子阻力 → 塞子射出
   *   → 氣體對外作功、內能下降 → 管口白霧（水蒸氣遇冷液化，不是蒸氣本身）
   * 台灣 108：國中自然「物質與能量／能源」內能與熱機簡介；
   * 高中必修能量守恆定性 → 選修熱力學 → 本站 heat-engine（效率與卡諾）。
   */
  PL.register("heat-engine-principle", { build(root) {
    const L = PL.ui.layout(root, { controls: "bottom", chrome: "quiet" });
    const cv = PL.canvas.create(L.canvasWrap, 0.72, 920, {minH:320});
    const AP = PL.apparatus;

    /* 0待加熱 1加熱 2壓力升高 3膨脹作功 4白霧消散 —— 一次性，不自動循環 */
    let stage = 0, U = 0, corkX = 0, corkV = 0, fog = 0, bubble = 0, elapsed = 0, heatIn = 0, release = null;

    function reset() {
      stage = 0; U = 0; corkX = 0; corkV = 0; fog = 0; bubble = 0; elapsed = 0; heatIn = 0; release = null;
      draw();
    }

    PL.ui.section(L.controls, "演示の条件");
    const sHeat = PL.ui.slider(L.controls, {
      label: "アルコールランプの加熱の強さ", min: 0, max: 100, step: 5, value: 70, unit: "%", digits: 0, onInput: () => draw(), onReset: reset
    });
    const sWater = PL.ui.slider(L.controls, {
      label: "試験管の中の水の量", min: 5, max: 40, step: 1, value: 15, unit: "mL", digits: 0, onInput: () => draw(), onReset: reset
    });
    const sFriction = PL.ui.slider(L.controls, {
      label: "栓のきつさ（おさえる力）", min: 20, max: 90, step: 5, value: 45, unit: "", digits: 0, onInput: () => draw(), onReset: reset
    });

    PL.ui.presets(L.controls, {
      label: "演示の場面",
      options: [
        { label: "教科書どおり", hint: "中火、水は少し、栓のきつさはふつう",
          apply: () => { sHeat.set(70); sWater.set(15); sFriction.set(45); reset(); } },
        { label: "弱火でゆっくり", hint: "熱し方がゆっくりなので、圧力が上がって飛ぶまで長くかかる",
          apply: () => { sHeat.set(30); sWater.set(20); sFriction.set(45); reset(); } },
        { label: "強火ですぐ飛ぶ", hint: "火が強いので、すぐに栓をおさえる力をこえる",
          apply: () => { sHeat.set(95); sWater.set(12); sFriction.set(35); reset(); } },
        { label: "栓がとてもきつい", hint: "おさえる力が大きい：長くためてから、勢いよく飛ぶ",
          apply: () => { sHeat.set(75); sWater.set(18); sFriction.set(80); reset(); } }
      ]
    });

    PL.ui.note(L.controls,
      "再生したら順に見ていきます：炎と泡 → 圧力のバーが上がる → 栓が飛ぶ → 管の口の白いけむり。" +
      "白いけむりは水蒸気ではなく、液体になった小さな水滴です。これは 1 回きりの演示で、ひとりでにくり返しはしません。");

    const rStage = PL.ui.readout(L.readouts, { label: "いまの段階" });
    const rU = PL.ui.readout(L.readouts, { label: "管の中の気体の内部エネルギー（相対値）" });
    const rP = PL.ui.readout(L.readouts, { label: "圧力のたまり具合（100% で栓が飛ぶ）", unit: "%" });
    const rWork = PL.ui.readout(L.readouts, { label: "栓の力学的エネルギー" });
    const rFog = PL.ui.readout(L.readouts, { label: "白いけむりの濃さ" });
    PL.ui.button(PL.ui.buttonRow(L.controls), "リセット", reset);

    PL.ui.causality(L.canvasWrap.parentNode, {
      title: "熱機関のしくみ：エネルギーの流れ",
      rows: [
        { name: "炎 → 内部エネルギー", tone: "a", note: "化学エネルギーがまず熱になり、熱が伝わって水と管の中の気体の内部エネルギーが上がる。これは熱の吸収で、仕事ではない。" },
        { name: "内部エネルギー → 力学的エネルギー", tone: "b", note: "圧力が栓をおさえる力にちょうど勝ったとき、気体が膨張して栓を押す：外に仕事をして、気体の内部エネルギーは下がる。" },
        { name: "白いけむり ≠ 水蒸気", tone: "c", note: "水蒸気は見えない。白いけむりは、仕事をして温度が下がり、水蒸気が冷えて液体になった小さな水滴。" },
        { name: "続けて動く熱機関ではない", tone: "d", note: "1 回飛んだら終わり。本物の熱機関には、サイクル、排熱、熱を加え続けることが必要で、これは仕事をするしくみの演示にすぎない。" }
      ]
    });

    PL.ui.procedure(L.controls, {
      title: "観察の手順（先に予想してから見る）",
      steps: [
        "まず<strong>炎と水の量</strong>を見て予想する：強く熱し、栓がきついほど、飛ぶのは早くなるか、遅くなるか？",
        "<strong>圧力のバー</strong>を見る：栓をおさえる力の線をこえるまでたまってから飛ぶ。一瞬でいっぱいになるのではない。",
        "栓が<strong>飛んだのと同じ瞬間</strong>に管の口に白いけむりが出る。内部エネルギーが力学的エネルギーに変わっているしるし。",
        "白いけむりは数秒で消える：水滴が広がったり蒸発したりするためで、「水蒸気が水にもどる」の一言ではすまない。",
        "リセットを押して別のパラメータにし、圧力の上がる速さと飛ぶタイミングを比べる。"
      ],
      rule: "よくある誤解：① 白いけむりを水蒸気だと思う、② 内部エネルギーがすべて栓の運動エネルギーになると思う。" +
        "管の壁が熱を吸うこと、熱が逃げること、音が出ることでもエネルギーは使われるので、変換効率は必ず 100% より小さい。"
    });

    const verdict = PL.ui.verdict(L.readouts.parentNode || L.readouts, { label: "—", tone: "a" });
    const derived = PL.ui.derived(L.canvasWrap.parentNode, [
      { label: "入れた熱（化学エネルギー→内部エネルギー）", unit: "", hint: "∝ 加熱の強さ × 時間" },
      { label: "飛ぶ前の圧力のたまり具合", unit: "%", hint: "U と、栓をおさえる力の境目の比" },
      { label: "飛んだあとに残る内部エネルギー", unit: "", hint: "仕事をして下がるが、0 にはならない" }
    ]);

    const thr = () => sFriction.get();
    // 學生動手的兩件事：調酒精燈火焰（上下拖）、把塞子塞緊（往下壓）；塞子噴出後就不能再抓
    const gLamp = PL.ui.handle(cv, relGrip(sHeat, 0.8, "アルコールランプの炎（上下に引いて加熱の強さを調節）"));
    const gCork = PL.ui.handle(cv, relGrip(sFriction, -0.6, "栓（下に押してきつくする）"));
    const stageName = s => ["加熱前", "加熱中：泡", "圧力が上がる", "膨張して仕事をする：栓が飛ぶ", "白いけむりが消える"][s] || "—";

    function draw() {
      const { ctx, W, H } = cv; cv.clear(); D.bg(cv);
      const heat = sHeat.get(), water = sWater.get(), th = thr();
      const pRatio=stage<3?PL.clamp(U/th,0,1):0;

      /* 左：實驗台 */
      const short = H < 286;
      const baseY = H - (short ? 34 : 46), lampScale = short ? .86 : 1.15;
      const tubeX=W*.23,tubeBot=baseY+6-75*lampScale/1.15;
      // Even the lowest projector setting needs space above the stopper
      // and a real water column below it. Keep the flame aligned to the base.
      const tubeH=Math.max(64,Math.min(247,H*.45,tubeBot-(short?46:60)));
      const tubeW=Math.min(54,tubeH*.4),tilt=.236;
      const tubeTop=tubeBot-Math.cos(tilt)*tubeH,rodX=tubeX-W*.138;
      if (AP && AP.benchTop) AP.benchTop(ctx, W, H, baseY + 6);

      // 鐵架與試管夾
      AP.standRod(ctx,Math.max(44,rodX),baseY+6,tubeTop+10);
      AP.clampHead(ctx,Math.max(44,rodX),tubeTop+44,tubeX-Math.max(44,rodX)+(tubeH-44)*Math.sin(tilt)-tubeW*.42,0);

      ctx.save();
      ctx.translate(tubeX, tubeBot);
      ctx.rotate(tilt);
      const waterH=tubeW*.5+tubeH*.4*water/40;
      AP.testTube(ctx, tubeW, tubeH, waterH, {});
      if (stage === 1 || stage === 2) {
        const n = Math.round(3 + heat / 18);
        for (let i = 0; i < n; i++) {
          const ph = (bubble + i * 0.37) % 1;
          D.disc(ctx, (i % 2 ? 1 : -1) * Math.min(tubeW*.5-7,3 + (i * 7) % 12), -waterH+(1-ph)*Math.max(2,waterH-13),
            2 + (i % 3), { fill: "rgba(230,240,255,0.8)" });
        }
      }
      // 壓力色帶（幾何隨 U 變化）
      const pressH = Math.max(3, (tubeH - waterH - 24) * pRatio * 0.4);
      D.rect(ctx, -tubeW / 2 + 7, -tubeH + 10, tubeW - 14, pressH,
        { fill: "rgba(229,115,115," + (0.12 + pRatio * 0.5) + ")" });

      const corkW=tubeW*(1.02+th/960),corkH=tubeW*.395;
      let cx0 = 0, cy0 = -tubeH - 2;
      let angle=0;
      const height=Math.min(51,Math.max(17,tubeTop-26));
      if(stage>=3){
        const a=Math.min(1,corkX),rise=height*Math.min(1,corkV*corkV/80);
        const depth=(tubeH+2)*Math.cos(tilt)+52;
        // 在試管的局部座標做拋體運動，僅重力貢獻沿橫向的分量。
        const launch=2*(rise+Math.sqrt(rise*(rise+depth)));
        const fall=(depth+launch)*a*a;
        cx0=Math.sin(tilt)*fall;
        cy0=-tubeH-2-launch*a/Math.cos(tilt)+Math.cos(tilt)*fall;
        angle=4.8*a;
      }
      else if (stage === 2) cx0 = Math.sin(elapsed * 26) * 1.6;
      cv.state = { stage, pRatio, bubble, elapsed, waterH, tubeH, corkW,cx0,cy0,fog,angle,tilt,th,release };
      ctx.save(); ctx.translate(cx0, cy0); ctx.rotate(angle);
      AP.cork(ctx, corkW, corkH);
      ctx.restore();

      if (fog > 0.02) {
        for (let i = 0; i < 16; i++) {
          const ang = (i / 16) * TAU + elapsed * 0.8;
          const rr = 12 + (i % 5) * 7 + fog * 30;
          D.disc(ctx, Math.cos(ang) * rr * 0.75, -tubeH - 30 + Math.sin(ang) * rr * 0.4,
            3 + (i % 3), { fill: "rgba(245,248,252," + (0.12 + fog * 0.5) + ")" });
        }
        }
      ctx.restore();

      const lampX = tubeX+3, lampY = baseY - 16;
      gLamp.place(lampX, lampY - (short ? 11 : 22));
      if (stage >= 3) gCork.hide(); else gCork.place(tubeX+Math.sin(tilt)*(tubeH+2),tubeBot-Math.cos(tilt)*(tubeH+2));
      // 酒精燈：火焰大小跟著加熱功率
      AP.alcoholLamp(ctx, lampX, baseY + 6, lampScale, heat > 5 && stage < 3 ? heat / 100 : 0);
      D.text(ctx, "アルコールランプ", lampX, baseY + 24, { color: PL.col("text-faint"), size: 10, align: "center" });
      D.text(ctx, "水量 "+water+" mL",14,23, { color: PL.col("text-dim"), size: 12, weight: "700" });

      /* 右：壓力門檻、能量鏈、階段說明 */
      const px = W * 0.46, pw = W * 0.5;
      D.text(ctx, "圧力差による力と抵抗", px, short ? 18 : 34, { color: PL.col("text-dim"), size: 12, weight: "700" });
      const barY = short ? 30 : 48, barH = short ? 17 : 24, barW = pw - 16;
      D.rect(ctx, px, barY, barW, barH, { fill: PL.theme.shade(0.45), stroke: PL.theme.pale(0.22), width: 1, r: 5 });
      D.rect(ctx, px + 1, barY + 1, Math.max(.1,(barW-2)*pRatio*th/100), barH - 2,
        { fill: stage >= 3 ? PL.col("accent-2") : PL.col("danger"), r: 4 });
      const thrX=px+barW*th/100;
      D.line(ctx, thrX, barY - 8, thrX, barY + barH + 8, PL.col("warn"), 2.2);
      D.text(ctx, "抵抗力 "+th,PL.clamp(thrX,px+30,px+barW-26), barY + barH + 20, { color: PL.col("warn"), size: 10, align: "center" });

      const compact=W<467&&H>=280;
      const chainY=compact?(short?95:127):short?77:111,bw=(pw-30)/3,bh=compact?30:bw>74?(short?51:59):42;
      if(compact)D.text(ctx,"エネルギーの変換",px,chainY-9,{size:11,color:PL.col("text-dim"),weight:"700"});
      const chainBox = (i, title, sub, color, on) => {
        const x = px + i * (bw + 12);
        D.rect(ctx, x, chainY, bw, bh, { fill: PL.theme.shade(0.4), stroke: on ? color : PL.theme.pale(0.22), width: on ? 2 : 1.5, r: 8 });
        // 亮起來的那一格直接填（走 D.rect 會被墨色層壓暗成咖啡色）；顏色登記進去，上面的字才會選對
        if(on){
          PL.apparatus.rrPath(ctx,x+1,chainY+1,bw-2,bh-2,7);ctx.fillStyle=color;ctx.fill();
          PL.theme.note(ctx,color,x+1,chainY+1,bw-2,bh-2);
        }
        // 長標題依字寬折行，縮小後仍辨得出三種能量的轉換次序。
        if(compact)title=["化学","内部","力学"][i];
        const wrap=D.labelWidth(ctx,title,13,"700")>bw-5;
        const kana=title.search(/[\u30a0-\u30ff]/);
        const split=kana>0?kana:Math.ceil(title.length/2),lines=wrap?[title.slice(0,split),title.slice(split)]:[title];
        const detail=bw>74&&(!wrap||bh>=58);
        lines.forEach((line,n)=>D.text(ctx,line,x+bw/2,chainY+(detail?bh/2-9:bh/2)+(n-(lines.length-1)/2)*16,
          {color:on?"#141414":PL.col("text"),size:wrap?11:13,maxWidth:bw-6,align:"center",weight:"700",baseline:"middle",halo:!on}));
        if(detail)D.text(ctx,sub,x+bw/2,chainY+bh-8,{color:on?"#222222":PL.col("text-dim"),size:10.5,maxWidth:bw-6,align:"center"});
        if (i < 2) D.text(ctx, "→", x + bw + 6, chainY + bh / 2 + 4, { color: PL.col("text-dim"), size: 14, align: "center" });
      };
      chainBox(0, "化学エネルギー", "アルコールランプ", "#e8c39e", heat > 5 && stage <= 2);
      chainBox(1, "内部エネルギー", "管の中の気体の圧力が上がる", "#e57373", stage >= 1);
      chainBox(2, "力学的エネルギー", "栓が運動エネルギーを得る", "#64b5f6", stage >= 3);

      // 現在走到哪一步。每一步兩句，分兩行寫，窄畫面也放得下（課綱對應寫在頁面下方，不佔實驗台）
      const noteY=chainY+bh+(short?4:17);
      const tip=["試験管内の水が熱を吸収する","圧力上昇","圧力が栓の抵抗に近づく。","白い霧は細かな水滴","白い霧が徐々に消える"][stage];
      D.text(ctx,stageName(stage),px,noteY+18,{color:PL.col("text"),size:12,weight:"600",maxWidth:pw});
      D.text(ctx,heat<=5&&stage<3?"加熱停止":tip,px,noteY+39,{size:11,color:PL.col("text-dim")});
      if(H>314) D.text(ctx,"U = "+PL.fmt(U,1)+"（相対値）",px,noteY+63,{size:11,maxWidth:pw,color:PL.col("text")});
      D.text(ctx,"密閉加熱はシミュレーション専用",W-12,H-11,{size:11,maxWidth:W*.56,align:"right",color:PL.col("warn"),weight:"700"});
      rStage.set(stageName(stage));
      rU.set(U, 1);
      rP.set(PL.clamp(pRatio, 0, 1) * 100, 0);
      rWork.set(stage>=3?(0.5*corkV*corkV).toFixed(2)+"（飛び出した時点）" : "0");
      rFog.set(fog > 0.02 ? (fog * 100).toFixed(0) + "%" : "—");
      if (verdict && verdict.set) {
        verdict.set(stageName(stage), stage >= 3 ? "b" : stage >= 1 ? "a" : "c");
      }
      if (derived && derived.set) {
        derived.set(0, heatIn.toFixed(1));
        derived.set(1,((stage>=3?1:pRatio)*100).toFixed(0));
        derived.set(2, stage >= 3 ? U.toFixed(1) : "—");
      }
    }

    const anim = PL.loop(dt => {
      if (dt) {
        elapsed += dt;
        const heat = sHeat.get(), th = thr(), water = sWater.get();
        if (stage <= 2 && heat > 5) {
          // 水越多，要更多熱才能把壓力拉高
          const gain=Math.min(Math.max(0,th-U),heat*dt*(.55-water*.006));
          if (gain > 0) { U+=gain;heatIn+=gain/(.55-water*.006); }
          bubble += dt * (0.6 + heat / 80);
        }
        if (stage === 0 && U > th * 0.18) stage = 1;
        if (stage === 1 && U > th * 0.72) stage = 2;
        if (stage === 2 && U >= th) {
          stage = 3;
          // 一次性作功：部分內能轉成塞子力學能，其餘留在管氣／散失
          const work = U * 0.45;
          // 把這次膨脹的兩側讀數留在同一格，避免輪詢只取到白霧消散後的值。
          release = { before: U, after: U - work };
          U -= work;
          corkV=Math.sqrt(2*work);
          fog = 1;
        }
        if (stage === 3) {
          corkX=Math.min(1,corkX+dt/(1.38+.03*corkV));
          fog = Math.max(0, fog - dt * 0.35);
          if (fog <= 0.05) stage = 4;
        } else if (stage === 4) {
          fog = Math.max(0, fog - dt * 0.2);
          U = Math.max(0, U - dt * 2);
        }
      }
      draw();
    });

    cv.onResize(draw); anim.start();
    return { resetScene: reset, stop() { anim.stop(); cv.destroy(); }, rerender: draw };
  }});
})();
