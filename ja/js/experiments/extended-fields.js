/* 波動、電磁與黑體輻射 */
(function () {
  "use strict";
  const PL = window.PhysicsLab, D = PL.draw, TAU = PL.TAU;
  const AP = PL.apparatus;

  function topic(kind, a, b, output, calc, unit) {
    return { kind, a, b, output, calc, unit: unit || "" };
  }
  /* 空氣柱：管口有音叉推、水面是節點，共鳴強度 ∝ 1/√(cos²kL + ε²)，在 L = λ/4、3λ/4… 最大（聲速 343 m/s） */
  const ring = (cm, f) => 100 * 0.12 / Math.hypot(Math.cos(TAU * f / 343 * cm / 100), 0.12);
  const T = {
    "sound-intensity": topic("wave", ["距離 r", 1, 30, 8, "m"], ["音源の振幅", 1, 10, 5, ""], "音の強さ（相対値）", (a, b) => b * b / (a * a)),
    "air-column-resonance": topic("wave", ["空気の柱の長さ L", 5, 120, 19.5, "cm"], ["音さの振動数 f", 100, 800, 440, "Hz"], "共鳴の強さ", ring, "%"),
    "critical-angle": topic("optics", ["媒質の屈折率 n₁", 1.1, 2.4, 1.5, ""], ["入射角 θ", 0, 90, 48, "°"], "臨界角", (a) => Math.asin(1 / a) * 180 / Math.PI, "°"),
    "refraction-slab": topic("optics", ["ガラスの厚さ", 1, 30, 12, "mm"], ["入射角 θ", 0, 75, 42, "°"], "横のずれ", (a, b) => { const th = b * Math.PI / 180, r = Math.asin(Math.sin(th) / 1.5); return a * Math.sin(th - r) / Math.cos(r); }, "mm"),
    "optical-instruments": topic("optics", ["対物レンズの焦点距離 fₒ", 100, 1600, 800, "mm"], ["接眼レンズの焦点距離 fₑ", 5, 80, 25, "mm"], "角倍率", (a, b) => a / b, "×"),
    "kirchhoff": topic("circuit", ["電源電圧 V", 1, 24, 12, "V"], ["枝の抵抗 R", 1, 100, 24, "Ω"], "枝の電流", (a, b) => a / b, "A"),
    "meter-loading": topic("circuit", ["測る抵抗 R", 10, 10000, 1200, "Ω"], ["電圧計の内部抵抗", 1000, 100000, 10000, "Ω"], "並列で測ったときの誤差", (a, b) => 100 * a / (a + 2 * b), "%"),
    "electrostatic-shield": topic("field", ["外からの電場の強さ E", 1, 100, 45, "V/m"], ["遮へいの厚さ", 1, 12, 5, "mm"], "殻の中の電場の強さ", () => 0, "V/m"),
    "ampere-force": topic("magnetic", ["電流 I", 0.1, 10, 3, "A"], ["角度 θ", 0, 180, 90, "°"], "磁場から受ける力 F", (a, b) => 0.1 * a * PL.sind(b), "N"),
    "motional-emf": topic("magnetic", ["導体の速さ v", 0.1, 12, 4, "m/s"], ["磁場 B", 0.05, 2, 0.8, "T"], "誘導起電力 ε", (a, b) => a * b, "V"),
    "coil-torque": topic("magnetic", ["コイルの電流 I", 0.1, 8, 3, "A"], ["回転角 θ", 0, 180, 70, "°"], "力のモーメント τ", (a, b) => 0.1 * a * PL.sind(b), "N·m"),
    "blackbody": topic("cosmos", ["表面温度 T", 2000, 14000, 5800, "K"], ["半径の比", 0.2, 8, 1, "R☉"], "ピークの波長", (a) => 2898000 / a, "nm")
  };

  const fillPill = (ctx, x, y, t, v, w, c) => PL.apparatus.readoutPill(ctx, x, y, t, v, c, w);

  /* 場景共用小工具 */
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const fr = (v, r) => clamp((v - r[1]) / Math.max(1e-9, r[2] - r[1]), 0, 1);
  const rad = d => d * Math.PI / 180;
  const isL = () => PL.theme.isLight();
  const noteC = (ctx, col, x, y, w, h) => PL.theme.note(ctx, col, x, y, w, h);
  function poly(ctx, pts, fill, stroke) {
    ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)); ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 1; ctx.stroke(); }
  }
  /* 斜投影：x 右、y 往深處（右上）、z 上 → 畫面座標 */
  const oblique = (ox, oy, sc) => (x, y, z) => ({ x: ox + (x + y * 0.55) * sc, y: oy - (z + y * 0.38) * sc });
  function obBox(ctx, P, x0, x1, y0, y1, z0, z1, top, front, side) {
    poly(ctx, [P(x0, y0, z1), P(x1, y0, z1), P(x1, y1, z1), P(x0, y1, z1)], top, "rgba(20,24,30,0.45)");
    poly(ctx, [P(x0, y0, z0), P(x1, y0, z0), P(x1, y0, z1), P(x0, y0, z1)], front, "rgba(20,24,30,0.45)");
    poly(ctx, [P(x1, y0, z0), P(x1, y1, z0), P(x1, y1, z1), P(x1, y0, z1)], side, "rgba(20,24,30,0.45)");
  }

  const SC = {};
  /* 把手建立函式：GRIPS[id](st) 建置時呼叫一次 */
  const GRIPS = {};
  /* 簡式把手：GR[id]＝滑桿 a／b（- 為自訂）＋名稱；場景每格 gp() 放置，NaN 隱藏 */
  const GR = {
    "sound-intensity": ["a騒音計を持ったクラスメート"],
    "air-column-resonance": ["a水面"],
    "optical-instruments": ["a対物レンズの側"],
    "kirchhoff": ["b可変抵抗の接点"],
    "meter-loading": ["a可変抵抗の接点"],
    "electrostatic-shield": ["b金属のかごの壁"],
    "ampere-force": ["b銅の棒の片方の端", "a電源のつまみ"],
    "motional-emf": ["a速度の矢印"],
    "coil-torque": ["bコイルの 1 辺"]
  };
  const inv = (u, r) => r[1] + u * (r[2] - r[1]);
  function gp(k, i, x, y, f) { const h = k.st.gr[i]; if (h) { h.f = f; h.place(x, y); } }
  // 旋鈕：270° 行程（同 AP.powerSupply），繞軸轉
  function knob(k, i, kx, ky, R, r, v) {
    const a = Math.PI * (1.5 * fr(v, r) - 1.25);
    gp(k, i, kx + Math.cos(a) * R, ky + Math.sin(a) * R, (x, y) => { const b = ((Math.atan2(y - ky, x - kx) / Math.PI + 1.25) % 2 + 2) % 2; return inv(b > 1.75 ? 0 : b / 1.5, r); });
  }
  function wiper(k, x, yc, len, r, v) {
    const y = yc - len / 2 + fr(v, r) * len, x0 = x - 24 * k.s;
    D.arrow(k.ctx, x0, y, x - 9 * k.s, y, { color: k.c, width: 2, head: 6 });
    gp(k, 0, x0, y, (X, Y) => inv((Y - yc) / len + 0.5, r));
  }
  // oblique 反算：畫面點投回高度 z 平面
  const obInv = (ox, oy, sc, X, Y, z) => { const y = ((oy - Y) / sc - z) / 0.38; return [(X - ox) / sc - 0.55 * y, y]; };

  /* 光點：深色底圈＋亮芯，淺色器材上才看得見 */
  function lightDots(ctx, pts, dist, o) {
    o = o || {};
    PL.motion.flow(ctx, pts, dist, Object.assign({}, o, { r: (o.r || 2.4) + 1.3, color: "rgba(120,10,0,0.55)", glow: false }));
    PL.motion.flow(ctx, pts, dist, Object.assign({}, o, { color: "#fff6c8", glow: 5 }));
  }
  /* 菲涅耳反射率（s、p 平均） */
  function fresnelR(n1, n2, ti, tt) {
    const ci = Math.cos(ti), ct = Math.cos(tt);
    const rs = (n1 * ci - n2 * ct) / (n1 * ci + n2 * ct), rp = (n1 * ct - n2 * ci) / (n1 * ct + n2 * ci);
    return Math.min(1, (rs * rs + rp * rp) / 2);
  }

  /* 聲強與距離：同學拿聲音計遠離喇叭 */
  SC["sound-intensity"] = k => {
    const { ctx, W, H, a: r, b: A, t, s, c, v: I } = k;
    const gy=H*.818;
    AP.outdoor(ctx, W, H, gy, { t, hills: true, sunX: W * 0.9 });
    const spX = 62 * s, spY = gy - 112 * s, pxPerM = (W - spX - 86 * s) / 31;
    ctx.strokeStyle = "rgb(60,64,72)"; ctx.lineWidth = 3 * s;
    [[-24, 0], [22, 0], [0, 0]].forEach(l => { ctx.beginPath(); ctx.moveTo(spX - 12 * s, spY + 34 * s); ctx.lineTo(spX - 12 * s + l[0] * s, gy); ctx.stroke(); });
    const spacing = 34 * s, ph = (t * 110 * s) % spacing;
    for (let rr = 20 * s + ph; rr < W - spX; rr += spacing) {
      const meters = rr / pxPerM, al = clamp((0.2 + 0.07 * A) * 3 / (meters + 3), 0.03, 0.85);
      ctx.strokeStyle = `rgba(255,186,70,${al.toFixed(3)})`; ctx.lineWidth = (1 + A * 0.25) * s;
      ctx.beginPath(); ctx.arc(spX + 12 * s, spY, rr, -0.62, 0.62); ctx.stroke();
    }
    AP.speaker(ctx, spX, spY, 1.2 * s, 0.5 + 0.5 * Math.sin(t * 24), 1);
    for (let mm = 0; mm <= 30; mm += 5) {
      const x = spX + 12 * s + mm * pxPerM;
      ctx.fillStyle = "rgb(236,236,230)"; ctx.fillRect(x - 1.5 * s, gy - 12 * s, 3 * s, 12 * s);
      D.text(ctx, mm + " m", x, gy + 16 * s, { color: PL.theme.pale(0.8), size: 11, align: "center" });
    }
    const px = spX + 12 * s + r * pxPerM;
    D.line(ctx, spX + 12 * s, gy - 22 * s, px, gy - 22 * s, PL.theme.pale(0.6), 1, [4, 4]);
    AP.person(ctx, px + 12 * s, gy, 82 * s, { shirt: "#46a36b", facing: -1 });
    const mx = px, my = spY + 26*s;
    gp(k, 0, mx, my, x => (x - spX - 12 * s) / pxPerM);
    ctx.fillStyle = "rgb(236,186,40)"; AP.rrPath(ctx, mx - 13 * s, my - 22 * s, 26 * s, 40 * s, 4 * s); ctx.fill();
    ctx.fillStyle = "rgb(60,64,72)"; ctx.beginPath(); ctx.arc(mx, my - 26 * s, 5 * s, 0, PL.TAU); ctx.fill();
    AP.lcd(ctx, mx - 10 * s, my - 16 * s, 20 * s, 11 * s, "", { color: "rgb(120,240,160)" });
    // 一把距離尺、兩個取樣位置。參照點在聲音計的兩倍或一半距離。
    const r2=r<=15?r*2:r/2, I2=A*A/(r2*r2), compareX=spX+12*s+r2*pxPerM;
    const mint=isL()?"#075b50":"#83f1bc", blue=isL()?"#174fa4":"#9ecaff";
    D.line(ctx,compareX,gy-71*s,compareX,gy,blue,2.4,[4,3]);
    D.ring(ctx,compareX,gy-76*s,4.5,blue,2);
    const lx=clamp(px-39,spX+37*s,W-88),ly=spY-48;
    AP.lcd(ctx,lx,ly,76,26,PL.fmt(I,3),{color:"rgb(120,240,160)"});
    D.text(ctx,"騒音計（音の強さの相対値）",clamp(px,86,W-88),ly-7,{color:PL.col("text"),size:11,align:"center",maxWidth:158});
    const pw=Math.min(315,W-30), ax=W-pw-14, bar=pw*.456;
    AP.infoCard(ctx,ax,12,pw,60);
    [[r,I,mint],[r2,I2,blue]].forEach(([dist,value,ink],j)=>{
      const y=34+j*24;
      D.text(ctx,"I("+PL.fmt(dist,2)+" m) = "+PL.fmt(value,3),ax+11,y,{color:ink,size:11.5,weight:"700",maxWidth:pw-bar-30});
      D.line(ctx,ax+pw-bar-11,y-5,ax+pw-11,y-5,PL.theme.pale(.18),9);
      D.line(ctx,ax+pw-bar-11,y-5,ax+pw-bar-11+bar*value/Math.max(I,I2),y-5,ink,9);
    });
    fillPill(ctx, 18, 18, "音の強さ（相対値）I ∝ A²/r²", PL.fmt(I, I < 1 ? 3 : 2), 132, c);
  };

  /* 空氣柱共鳴：玻璃管在水槽中上下移 */
  SC["air-column-resonance"] = k => {
    const { ctx, W, H, a: Lcm, b: f, t, s, c, v: vs } = k;
    const benchY=H*.91,cx=W*.31,top=H*.245,base=benchY-9*s;
    const p=(base-top)/129,tw=80*s,wY=top+Lcm*p;
    const kL=TAU*f*Lcm/34300,loud=vs/100,osc=Math.cos(t*TAU*f/343);
    const ink=PL.col("text"),metal=PL.col("text-dim"),light=isL();
    k.cv.state={kL,osc};
    AP.labRoom(ctx,W,H,benchY,{});
    // The tube remains fixed. The water surface is the moving end of the air column.
    AP.contactShadow(ctx,cx,benchY+2,tw*.93);
    AP.steel(ctx,cx-tw*.87,base-3*s,tw*1.74,benchY-base+4*s,-18);
    const rod=cx-98*s,prong=top-31*s;
    AP.standRod(ctx,rod,benchY,prong-13*s);
    const fh=Math.min(118*s,108*s*Math.pow(440/f,.35));
    AP.steel(ctx,rod,prong-3*s,cx+22*s-fh-rod,6*s,-12);
    ctx.save();ctx.translate(cx+18*s,prong);ctx.rotate(Math.PI/2);ctx.scale(s,s);
    AP.tuningFork(ctx,0,fh/s,fh/s);ctx.restore();
    D.text(ctx,PL.fmt(f,0)+" Hz",cx,prong-19*s,{color:ink,weight:"700",align:"center",size:12});
    AP.glassTube(ctx,cx,top,base,tw,wY);
    D.ring(ctx,cx,prong,1.8,PL.col("accent-2"),1);
    const water=ctx.createLinearGradient(cx-tw/2,0,cx+tw/2,0);
    water.addColorStop(0,"rgba(13,104,158,.57)");water.addColorStop(.3,"rgba(29,161,200,.26)");
    water.addColorStop(.7,"rgba(16,144,200,.2)");water.addColorStop(1,"rgba(10,88,142,.65)");
    ctx.save();ctx.fillStyle=water;ctx.fillRect(cx-tw/2+2,wY,tw-4,base-wY);
    ctx.fillStyle=light?"#88daef":"#64c7ee";ctx.strokeStyle=light?"#176482":"#cff8ff";ctx.lineWidth=1.5;
    ctx.beginPath();ctx.ellipse(cx,wY,tw/2-2,3*s,0,0,TAU);ctx.fill();ctx.stroke();ctx.restore();
    // Air layers move parallel to the tube. The graph at right shows the signed displacement.
    for(let i=0;i<12;i++){
      const u=(i+.5)/12;
      const y=top+u*(wY-top)+Math.min((wY-top)/33,5)*Math.sin(kL*(1-u))*osc*loud;
      for(let n=-2;n<=2;n++)D.disc(ctx,cx+n*tw*.16,y,Math.min(2.3*s,(wY-top)/32),{fill:light?"#285675":"#bae7fb"});
    }
    const x=cx+tw/2+15*s;
    D.line(ctx,x,top,x,base,metal,1.5);
    for(let cm=0;cm<=120;cm+=5){
      const y=top+cm*p,major=cm%20===0;
      D.line(ctx,x,y,x+(major?10:5)*s,y,metal,major?1.6:1);
      if(major)D.text(ctx,String(cm),x+14*s,y+4,{color:ink,size:10.5,weight:"650"});
    }
    D.text(ctx,"cm",x+12*s,top-10,{color:metal,size:11,weight:"650"});
    const stop=rod+24*s;
    D.line(ctx,stop,top,stop,wY,c,1.8);
    for(const y of [top,wY])D.line(ctx,stop-6*s,y,stop+6*s,y,c,2);
    D.line(ctx,cx-tw*.6,wY,x+6*s,wY,PL.col("accent-2"),1.9);
    gp(k,0,cx,wY,(_,y)=>(y-top)/p);
    const textY=Math.min(base-5,Math.max(top+26,wY));
    D.text(ctx,"L (cm)",rod-12*s,textY-15,{color:metal,size:11,weight:"700",align:"right"});
    D.text(ctx,PL.fmt(Lcm,1),rod-12*s,textY,{color:ink,size:13,weight:"700",align:"right"});

    const left=W*.545,pw=W-left-13,mid=left+pw/2,bottom=benchY-6*s;
    D.rect(ctx,left,10,pw,bottom-10,{fill:"#11263c",stroke:"#536c85",width:1.3,r:12});
    const fg="#e1f1ff",hot="#ffcc74",gTop=59,gEnd=bottom-40,gH=gEnd-gTop;
    D.text(ctx,"空気の変位",mid,30,{color:fg,align:"center",size:12,weight:"700"});
    const theory=k.st.tuned?"理論値 L₁ ≈ "+PL.fmt(34300/(4*f),1):"λ = "+PL.fmt(34300/f,1);
    D.text(ctx,theory+" cm",mid,47,{color:"#aed0ed",align:"center",size:11});
    const center=left+pw*.624,unit=pw*.293,side=left+pw*.285;
    D.line(ctx,center,gTop,center,gEnd,"#6b8dae",1.1,[3,4]);
    for(let i=0;i<=4;i++){
      const y=gTop+gH*i/4;
      D.line(ctx,side,y,left+pw*.937,y,i===4?"#77d9fc":"#3d5b77",i===4?2:1);
    }
    D.text(ctx,"管の口",left+9,gTop+6,{color:fg,size:10.5});
    D.text(ctx,"水面",left+9,gEnd+3,{color:"#a6e5ff",size:10.5});
    const wave=(factor,line,width,dashed)=>{
      ctx.save();ctx.strokeStyle=line;ctx.lineWidth=width;if(dashed)ctx.setLineDash([3,3]);ctx.beginPath();
      for(let i=0;i<=112;i++){
        const q=i/112,dx=unit*loud*Math.sin(kL*(1-q));
        ctx.lineTo(center+dx*factor,gTop+gH*q);
      }
      ctx.stroke();ctx.restore();
    };
    wave(1,"#88aaca",1.2,true);wave(-1,"#88aaca",1.2,true);wave(osc,hot,2.5,false);
    for(let n=0;n*Math.PI<=kL;n++){
      D.disc(ctx,center,gEnd-gH*(n*Math.PI/kL),3.3,{fill:"#90e8ff",stroke:"#11263c",width:1});
    }
    D.text(ctx,"共鳴の強さ "+PL.fmt(vs,0)+" %",mid,bottom-18,{color:hot,align:"center",size:11,weight:"700"});
    D.rect(ctx,left+13,bottom-12,pw-26,4,{fill:"#37526d",r:2});
    D.rect(ctx,left+13,bottom-12,(pw-26)*loud,4,{fill:hot,r:2});
  };

  /* 臨界角：雷射沿半徑射向半圓玻璃磚圓心，亮度依菲涅耳分配 */
  GRIPS["critical-angle"] = st => {
    st.grip = PL.ui.handle(st.cv, { slider: st.sb, label: "レーザーポインター（入射角）",
      toValue: (x, y) => { const g = st.geo; return g ? Math.atan2(Math.abs(g.cx - x), Math.max(0.0001, y - g.cy)) * 180 / Math.PI : NaN; } });
  };
  SC["critical-angle"] = k => {
    const { ctx, W, H, a: n1, b: thDeg, t, s, c, v: thC } = k;
    const S = k.st || {};
    const benchY = H * 0.93;
    AP.labRoom(ctx, W, H, benchY, {});
    const R = Math.min(H * .367, W * .218), cx = W*.293, cy = H * .45;
    AP.steel(ctx, cx - 5 * s, cy + R * 0.6, 10 * s, benchY - cy - R * 0.6, -6);
    AP.steel(ctx, cx - 50 * s, benchY - 8 * s, 100 * s, 8 * s, -10);
    // Make room for the moving laser and all three rays on the scale.
    // Only numerals directly under an active ray are omitted. Ticks remain.
    const th = rad(thDeg), tc = rad(thC), ri = R - 1;
    const sin2 = n1 * Math.sin(th), tir = sin2 >= 1;
    const t2 = tir ? 0 : Math.asin(sin2), Rf = tir ? 1 : fresnelR(n1, 1, th, t2);
    k.cv.state = { th, t2, tir, Rf };
    const headings = [Math.PI + th, Math.PI - th, Math.PI + tc];
    if(!tir) headings.push(t2);
    const point = (q,r) => [cx + r*Math.sin(q), cy - r*Math.cos(q)];
    const face=ctx.createRadialGradient(cx-R*.32, cy-R*.38, 1, cx, cy, R);
    face.addColorStop(0,"#fcfdff"); face.addColorStop(.76,"#d8e3ee"); face.addColorStop(1,"#b0c6d6");
    ctx.save();
    ctx.fillStyle=face;ctx.beginPath();ctx.arc(cx,cy,R,0,PL.TAU);ctx.fill();
    ctx.lineWidth=2;ctx.strokeStyle="#556678";ctx.stroke();
    noteC(ctx, "rgb(222,226,232)", cx-R*.71, cy-R*.71, R*1.42, R*1.42);
    const step=R<106?30:15;
    for(let d=0;d<360;d+=5){
      const a=rad(d), major=d%step===0;
      ctx.beginPath();ctx.moveTo(...point(a,R-2));ctx.lineTo(...point(a,R-(major?10:6)));
      ctx.strokeStyle=major?"#213a52":"#597087";ctx.lineWidth=major?1.6:1;ctx.stroke();
      if(major && !headings.some(v=>Math.abs(Math.sin((a-v)/2))*2*(R-19)<14)){
        ctx.fillStyle="#1a3446";ctx.font="600 11px system-ui,sans-serif";
        ctx.textAlign="center";ctx.textBaseline="middle";
        ctx.fillText(String(Math.min(d%180,180-d%180)),...point(a,R-19));
      }
    }
    ctx.restore();
    const gr = Math.min(R*.68,R-28);
    AP.semiCircleGlass(ctx, cx, cy, gr);
    const tn = clamp((n1 - 1.1) / 1.3, 0, 1);
    ctx.save(); ctx.beginPath(); ctx.moveTo(cx - gr, cy); ctx.arc(cx, cy, gr, 0, Math.PI, false); ctx.closePath();
    ctx.fillStyle = `rgba(80,140,220,${(0.05 + 0.32 * tn).toFixed(3)})`; ctx.fill(); ctx.restore();
    D.line(ctx, cx, cy - gr, cx, cy + gr, "rgba(40,48,60,0.6)", 1, [5, 4]);
    D.line(ctx, cx, cy, ...point(Math.PI + tc,ri), "#a4520d", 1.8, [4, 3]);
    D.disc(ctx,...point(Math.PI + tc,R),3.9,{fill:"#ffbe52",stroke:"#6c3900",width:1.3});
    const P0 = { x: cx - ri * Math.sin(th), y: cy + ri * Math.cos(th) };
    const beam = (x1, y1, x2, y2, a) => {
      ctx.save(); ctx.strokeStyle = `rgba(255,46,36,${a})`; ctx.lineWidth = 2.4 * s; ctx.shadowColor = "rgba(255,40,30,0.9)"; ctx.shadowBlur = 8 * a;
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); ctx.restore();
    };
    beam(P0.x, P0.y, cx, cy, 0.95);
    const Pt = { x: cx + ri * Math.sin(t2), y: cy - ri * Math.cos(t2) }, Pr = { x: cx + ri * Math.sin(th), y: cy + ri * Math.cos(th) };
    if (!tir) beam(cx, cy, Pt.x, Pt.y, 0.25 + 0.65 * (1 - Rf));
    beam(cx, cy, Pr.x, Pr.y, tir ? 0.95 : 0.2 + 0.75 * Rf);
    // 光點：玻璃中速度與間距都 ÷n；沿半徑射入弧面不偏折
    const cL = 150 * s, fL = 6.5, vG = cL / n1, clk = k.clock || 0;
    const C0 = { x: cx, y: cy }, onR = (ang, rr, sg) => ({ x: cx - sg * rr * Math.sin(ang), y: cy + rr * Math.cos(ang) });
    const Ein = onR(th, gr, 1), Eout = onR(th, gr, -1);
    const tIn = (ri - gr) / cL, tHit = tIn + gr / vG, tOut = tHit + gr / vG;
    const dg = { gap: vG / fL, front: true }, da = { gap: cL / fL, front: true };
    lightDots(ctx, [P0, Ein], clk * cL, da);
    lightDots(ctx, [Ein, C0], (clk - tIn) * vG, dg);
    const aR = 0.15 + 0.85 * Rf;
    lightDots(ctx, [C0, Eout], (clk - tHit) * vG, Object.assign({ alpha: aR, r: 2.1 }, dg));
    lightDots(ctx, [Eout, Pr], (clk - tOut) * cL, Object.assign({ alpha: aR, r: 2.1 }, da));
    if (!tir) lightDots(ctx, [C0, Pt], (clk - tHit) * cL, Object.assign({ alpha: 0.15 + 0.85 * (1 - Rf) }, da));
    const pen=Math.min(42*s,H*.112,W*.068);
    AP.laser(ctx, P0.x, P0.y, Math.atan2(cy - P0.y, cx - P0.x), { len:pen });
    S.geo = { cx, cy };
    if (S.grip) S.grip.place(P0.x-(cx-P0.x)/ri*pen*.5, P0.y-(cy-P0.y)/ri*pen*.5);
    // A dedicated monitor is stable even when the refracted ray grazes the surface.
    const x=W*.568, w=W*.412, h=Math.min(292,H*.845), y=(benchY-h)/2, tx=x+w/2;
    AP.infoCard(ctx,x,y,w,h);
    const row=(str,j,color=PL.col("text"),strong=false)=>D.text(ctx,str,tx,y+h*j,{
      size:strong?14:12,weight:strong?"700":"500",align:"center",baseline:"middle",color,maxWidth:w-13,halo:false});
    const mats = [["水", 1.33], ["ガラス", 1.5], ["ダイヤモンド", 2.42]];
    const mt = mats.find(q => Math.abs(q[1] - n1) < 0.04);
    const from = (mt ? mt[0] : "透明な媒質") + "  n = " + PL.fmt(n1, 2);
    const amber=isL()?"#8a4700":"#ffcb76";
    row("臨界角 θ_c = " + PL.fmt(thC, 1) + "°", .10, amber, true);
    row("sin θ_c = 1 / n", .213);
    for(const pct of [.297,.599])D.line(ctx,x+10,y+h*pct,x+w-10,y+h*pct,PL.theme.pale(.32),1);
    row(from,.375);
    row("空気"+"   n = 1.00",.512);
    row("入射 " + PL.fmt(thDeg, 0) + "°", .673);
    row(tir?"全反射！":"屈折 " + PL.fmt(t2 * 180 / Math.PI, 0) + "°",.795,tir?PL.col("danger"):c,true);
    row("R = "+PL.fmt(Rf*100,1)+" %",.913,PL.col("text"),true);
  };

  /* 平行玻璃磚（插針法俯視）：玻璃中光點 c/1.5，出射光平行側移 d */
  GRIPS["refraction-slab"] = st => {
    st.grip = PL.ui.handle(st.cv, { slider: st.sb, label: "レーザーポインター（入射角）",
      toValue: (x, y) => { const g = st.geo; return g ? Math.atan2(Math.abs(g.ex - x), Math.max(0.0001, g.by - y)) * 180 / Math.PI : NaN; } });
    st.grip2 = PL.ui.handle(st.cv, { slider: st.sa, label: "ガラスブロックの下の面（厚さ）",
      toValue: (x, y) => { const g = st.geo; return g ? 2 * (y - g.mid) / g.pxmm : NaN; } });
  };
  SC["refraction-slab"] = k => {
    const { ctx, W, H, a: tmm, b: thDeg, s, c, v: dmm } = k;
    const S = k.st || {};
    AP.circuitBoard(ctx, W, H, true);
    const n = 1.5, th = rad(thDeg), r2 = Math.asin(Math.sin(th) / n);
    k.cv.state = { th, r2 };
    const pxmm = Math.min(6.25*s,(H*.425)/30), T = tmm * pxmm;
    const bw = Math.min(W * 0.62, 470 * s), bx = W * 0.5 - bw / 2, by = H * 0.52 - T / 2;
    const gg = ctx.createLinearGradient(bx, by, bx, by + T);
    gg.addColorStop(0, "rgba(160,214,234,0.6)"); gg.addColorStop(0.5, "rgba(210,238,248,0.45)"); gg.addColorStop(1, "rgba(146,200,224,0.6)");
    ctx.fillStyle = "rgba(0,0,0,0.12)"; ctx.fillRect(bx + 3, by + 4, bw, T);
    ctx.fillStyle = gg; ctx.fillRect(bx, by, bw, T);
    ctx.strokeStyle = "rgba(50,100,134,0.85)"; ctx.lineWidth = 1.6; ctx.strokeRect(bx, by, bw, T);
    ctx.fillStyle = "rgba(255,255,255,0.7)"; ctx.fillRect(bx + 4, by + 2, bw - 8, 1.4);
    const ex = W*.355, Lr=Math.min(by-47*s,H-by-T-26*s,154*s);
    const inS = { x: ex - Lr * Math.sin(th), y: by - Lr * Math.cos(th) };
    const exX = ex + T * Math.tan(r2), outE = { x: exX + Lr * Math.sin(th), y: by + T + Lr * Math.cos(th) };
    const ink = "rgba(40,50,64,0.6)";
    [ex, exX].forEach((x, i) => { const y0 = i ? by + T : by; D.line(ctx, x, y0 - 44 * s, x, y0 + 44 * s, ink, 1, [4, 4]); });
    D.line(ctx, ex, by, ex + (T + Lr * 0.8) * Math.tan(th), by + T + Lr * 0.8, "rgba(200,60,50,0.45)", 1.2, [5, 4]);
    const ray = (a, b2) => { ctx.save(); ctx.strokeStyle = "rgba(230,40,32,0.95)"; ctx.lineWidth = 2 * s; ctx.shadowColor = "rgba(255,40,30,0.6)"; ctx.shadowBlur = 5; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b2.x, b2.y); ctx.stroke(); ctx.restore(); };
    ray(inS, { x: ex, y: by }); ray({ x: ex, y: by }, { x: exX, y: by + T }); ray({ x: exX, y: by + T }, outE);
    const cL = 150 * s, vG = cL / n, fL = 6.5, clk = k.clock || 0;
    const E1 = { x: ex, y: by }, E2 = { x: exX, y: by + T };
    const t1 = Lr / cL, t2 = t1 + Math.hypot(exX - ex, T) / vG;
    lightDots(ctx, [inS, E1], clk * cL, { gap: cL / fL, front: true });
    lightDots(ctx, [E1, E2], (clk - t1) * vG, { gap: vG / fL, front: true });
    lightDots(ctx, [E2, outE], (clk - t2) * cL, { gap: cL / fL, front: true });
    AP.laser(ctx, inS.x, inS.y, Math.atan2(Math.cos(th), Math.sin(th)), { len: 38 * s });
    S.geo = { ex, by, mid: H * 0.52, pxmm };
    if (S.grip) S.grip.place(inS.x - Math.sin(th) * 20 * s, inS.y - Math.cos(th) * 20 * s);
    const thicknessX=bx+bw*.913;
    D.line(ctx,thicknessX-12,by+T,thicknessX+12,by+T,"#286986",4);
    if(S.grip2) S.grip2.place(thicknessX,by+T);
    const pin=(x,y,fill)=>D.disc(ctx,x,y,3.8*s,{fill,stroke:ink});
    [0.3, 0.72].forEach(u => pin(inS.x + (ex - inS.x) * u, inS.y + (by - inS.y) * u, "rgb(214,60,52)"));
    [0.35, 0.8].forEach(u => pin(exX + (outE.x - exX) * u, by + T + (outE.y - by - T) * u, "rgb(52,110,200)"));
    const ux = Math.sin(th), uy = Math.cos(th), wx = exX - ex, wy = T, pr = wx * ux + wy * uy;
    const foot = { x: ex + pr * ux, y: by + pr * uy };
    if (Math.hypot(foot.x - exX, foot.y - by - T) > 2) {
      const x=exX+ux*Lr*.53, y=by+T+uy*Lr*.53;
      const dx = foot.x + ux * Lr * .53, dy = foot.y + uy * Lr * .53;
      D.line(ctx,x,y,dx,dy,"#138958",2.5);
      D.text(ctx, "d", dx + 12 * uy, dy - 12 * ux + 4, { color: "#087547", size: 12, weight: "700", align: "center" });
    }
    ctx.save(); ctx.strokeStyle = "rgba(200,110,20,0.9)"; ctx.lineWidth = 1.3;
    ctx.beginPath(); ctx.arc(ex, by, 24 * s, -Math.PI / 2 - th, -Math.PI / 2); ctx.stroke();
    const arc = Math.min(26 * s, T * .6);
    ctx.beginPath(); ctx.arc(ex, by, arc, Math.PI / 2 - r2, Math.PI / 2); ctx.stroke(); ctx.restore();
    D.text(ctx, "θ", ex - 30 * s * Math.sin(th / 2) - 4, by - 30 * s * Math.cos(th / 2), { color: "rgb(190,100,20)", size: 11, weight: "700" });
    if (T > 19 && r2 > .04) D.text(ctx, "r", ex - 6, by + arc + 4, { color: "rgb(160,85,15)", size: 12, align: "right", weight: "700" });
    // 把厚度尺和數值分開，厚玻璃在大角度入射時仍能讀出側移。
    const scaleX=bx-13*s, mid=by+T/2;
    D.line(ctx,scaleX,by,scaleX,by+T,ink,1.7);
    [by,by+T].forEach(y=>D.line(ctx,scaleX-5,y,bx,y,ink,1.5));
    D.text(ctx,"t",scaleX-9,mid+4,{size:13,weight:"700",align:"right",color:"#225572"});
    D.text(ctx,"ガラスブロック（n = 1.50）",W-21,Math.max(31,48*s)+20,{color:"#264964",size:11.5,align:"right"});
    D.text(ctx,"t = "+PL.fmt(tmm,1)+" mm",22,H-17,{color:"#225572",size:12.5,weight:"700"});
    D.text(ctx,"d = "+PL.fmt(dmm,2)+" mm",W-21,H-17,{color:"#087547",size:12.5,weight:"700",align:"right"});
    D.text(ctx,"θ = "+thDeg+"°   r = "+PL.fmt(r2*180/Math.PI,1)+"°",W-21,Math.max(31,48*s),{align:"right",color:"#263c5c",weight:"700"});
  };

  /* 折射望遠鏡對準月亮，右為目鏡視野 */
  SC["optical-instruments"] = k => {
    const { ctx, W, H, a: fo, b: fe, t, s, c, v: M } = k;
    const gy = H * 0.86, L = isL();
    AP.outdoor(ctx, W, H, gy, { t, sun: false, hills: true, city: true });
    const mX = W * 0.46, mY = H * 0.13, mR = 12 * s;
    ctx.save();ctx.translate(mX,mY);AP.moonBall(ctx,0,0,mR,[226,226,216]);ctx.restore();
    const tx=W*.193,headY=gy-Math.max(73,132*s);
    ctx.strokeStyle = "rgb(58,62,70)"; ctx.lineWidth = 4 * s; ctx.lineCap = "round";
    [[-36, 0], [32, 0], [4, 10]].forEach(l => { ctx.beginPath(); ctx.moveTo(tx, headY + 8 * s); ctx.lineTo(tx + l[0] * s, gy + l[1] * s * 0.2); ctx.stroke(); });
    const elev = Math.atan2(headY - mY, mX - tx);
    const len = (46+(fo+fe)/5.6)*s, ro = (8 + 6 * fr(fo, k.cfg.a)) * s;
    ctx.save(); ctx.translate(tx, headY); ctx.rotate(-elev);
    const tg = ctx.createLinearGradient(0, -ro, 0, ro);
    tg.addColorStop(0, "rgb(236,238,242)"); tg.addColorStop(0.45, "rgb(250,250,252)"); tg.addColorStop(1, "rgb(170,176,188)");
    ctx.fillStyle = tg; ctx.fillRect(-len * 0.28, -ro * 0.8, len, ro * 1.6);
    ctx.fillRect(len * 0.62, -ro, len * 0.12, ro * 2);
    ctx.fillStyle = "rgb(40,44,52)"; ctx.fillRect(len * 0.72, -ro * 1.04, 4 * s, ro * 2.08);
    ctx.fillStyle = "rgba(120,180,230,0.8)"; ctx.fillRect(len * 0.72 + 3 * s, -ro * 0.9, 2 * s, ro * 1.8);
    ctx.fillStyle = "rgb(40,44,52)"; ctx.fillRect(-len * 0.28 - 16 * s, -ro * 0.36, 16 * s, ro * 0.72);
    ctx.fillRect(-len * 0.1, ro * 0.8, 10 * s, 5 * s);
    ctx.strokeStyle = "rgba(0,0,0,0.3)"; ctx.lineWidth = 1; ctx.strokeRect(-len * 0.28, -ro * 0.8, len, ro * 1.6);
    ctx.restore();
    AP.steel(ctx, tx - 9 * s, headY - 4 * s, 18 * s, 14 * s, 6);
    // 沿鏡筒拉物鏡端（筒長隨 fₒ + fₑ）
    const ce = Math.cos(elev), se = Math.sin(elev);
    gp(k, 0, tx + ce * len * 0.7, headY - se * len * 0.7, (x, y) => (((x - tx) * ce - (y - headY) * se) / 0.7 / s - 46) * 5.6 - fe);
    D.text(ctx,"対物レンズ",tx+ce*len*.7,headY-se*len*.7-29,{color:PL.col("text"),size:11.5,align:"center"});
    D.text(ctx,"接眼レンズ",Math.max(36,tx-ce*(len*.28+16*s)-12*s),headY+se*(len*.28+16*s)+18,{color:PL.col("text"),size:11.5,align:"center"});
    const vr = Math.min(H * 0.22, W * 0.16), vx = W - vr - 28 * s, vy = 22 * s + vr;
    ctx.save();
    ctx.beginPath(); ctx.arc(vx, vy, vr, 0, PL.TAU); ctx.fillStyle = "rgb(6,10,22)"; ctx.fill();
    noteC(ctx, "rgb(6,10,22)", vx - vr * 0.7, vy - vr * 0.7, vr * 1.4, vr * 1.4);
    ctx.clip();
    const zoom=.014*vr*M/mR;
    ctx.translate(vx,vy);ctx.scale(-zoom,-zoom);
    AP.moonBall(ctx,0,0,mR,[226,226,216]);
    ctx.restore();
    ctx.strokeStyle = "rgb(40,44,52)"; ctx.lineWidth = 7 * s; ctx.beginPath(); ctx.arc(vx, vy, vr + 3 * s, 0, PL.TAU); ctx.stroke();
    ctx.strokeStyle = "rgba(255,255,255,0.3)"; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(vx, vy, vr + 6.5 * s, Math.PI * 1.1, Math.PI * 1.6); ctx.stroke();
    // The Moon can fill the entire field of view. Keep the magnification
    // legible against both the sky and the bright lunar disk.
    const badge = Math.min(vr*1.22,72), bh=Math.min(24,vr*.48), by=vy+vr*.62;
    ctx.save();
    ctx.fillStyle = "#122439";
    AP.rrPath(ctx,vx-badge/2,by-bh/2,badge,bh,bh/2); ctx.fill();
    ctx.strokeStyle = "#8092aa"; ctx.lineWidth=1; ctx.stroke();
    ctx.textAlign="center"; ctx.textBaseline="middle"; ctx.fillStyle="#f3f7ff";
    ctx.font="700 "+Math.min(14,bh*.62)+"px system-ui,sans-serif";
    ctx.fillText("×"+PL.fmt(M,1),vx,by,badge-6);
    ctx.restore();
    const cw=Math.min(W*.505,416*s), chh=Math.min(H*.32,Math.max(84,127*s)), cx0 = W - cw - 14 * s, cy0 = gy - chh - 8 * s;
    AP.infoCard(ctx, cx0, cy0, cw, chh);
    const ax = cy0 + chh * 0.55, x1 = cx0 + 30 * s, span = cw - 70 * s;
    const foPx = span * fo / (fo + fe), fePx = span - foPx, xF = x1 + foPx, x2 = x1 + span;
    D.line(ctx, cx0 + 10, ax, cx0 + cw - 10, ax, PL.theme.pale(0.4), 1, [3, 3]);
    const tilt=Math.min(.04,.65/M), yImg = ax - foPx*tilt;
    ctx.save(); ctx.strokeStyle = "rgba(230,120,30,0.9)"; ctx.lineWidth = 1.3;
    [-12, 0, 12].forEach(h0 => {
      const y1 = ax + h0 * s, y0 = y1 + 22*s*tilt;
      const y2 = yImg + (yImg - y1) / Math.max(1, foPx) * fePx;
      ctx.beginPath(); ctx.moveTo(x1 - 22 * s, y0); ctx.lineTo(x1, y1); ctx.lineTo(xF, yImg); ctx.lineTo(x2, y2);
      ctx.lineTo(x2+26*s,y2+26*s*tilt*M); ctx.stroke();
    });
    ctx.restore();
    [[x1, 24 * s, "#5aa0d8"], [x2, 14 * s, "#5aa0d8"]].forEach(q => { ctx.fillStyle = "rgba(120,190,240,0.55)"; ctx.beginPath(); ctx.ellipse(q[0], ax, 3.5 * s, q[1], 0, 0, PL.TAU); ctx.fill(); ctx.strokeStyle = "rgba(40,100,160,0.8)"; ctx.lineWidth = 1; ctx.stroke(); });
    D.text(ctx, "fₒ", (x1 + xF) / 2, cy0 + chh - 8, { color: PL.col("text"), size: 10.5, align: "center", weight: "700" });
    D.text(ctx, "fₑ", (xF + x2) / 2, cy0 + chh - 8, { color: PL.col("text"), size: 10.5, align: "center", weight: "700" });
    D.line(ctx, xF, ax - 4, xF, ax + 4, PL.col("text"), 1.2);
    D.text(ctx,"光の道すじ：M = fₒ / fₑ",cx0+10,cy0+17,{color:PL.col("text-dim"),size:11,weight:"700"});
    fillPill(ctx, 18, 18, "角倍率 M", PL.fmt(M, 1) + " 倍", 110, c);
  };

  /* 克希荷夫電流定律：並聯電路三安培計 */
  SC["kirchhoff"] = k => {
    const { ctx, W, H, a: V, b: R, t, s, c } = k;
    AP.circuitBoard(ctx, W, H, false);
    const I2 = V / R, I3 = V / 24, I1 = I2 + I3;
    // 以電源可調的最大電壓決定量程。只調電壓時三個錶頭都不換檔。
    const rng = Math.ceil(k.cfg.a[2] / R + k.cfg.a[2] / 24);
    k.cv.state = { I1, I2, I3, rng };
    const Lx = W * 0.13, T = H * 0.22, B = H * 0.8, mid = (T + B) / 2, xa=W*.442, xb=W*.802;
    const red = "rgb(186,54,48)", blk = "rgb(40,44,52)";
    // 共用相同的電流比例，支路光點的通過率相加等於幹線。
    const radius = Math.max(21, 28*s), main = (Lx + xa) / 2, branch = T + (B - T) * .7;
    const line = (I, color, ...pairs) => {
      const pts = pairs.map(([x, y]) => ({ x, y }));
      AP.wire(ctx, pts, color, Math.max(2, 3.2 * s));
      AP.flowDots(ctx, pts, t, 115 * s * I / rng);
    };
    line(I1, red, [Lx, mid - 34 * s], [Lx, T], [main - 1.35 * radius, T]);
    line(I1, red, [main + 1.35 * radius, T], [xa, T]);
    line(I2, red, [xa, T], [xb, T], [xb, branch - 1.32 * radius]);
    line(I3, red, [xa, T], [xa, branch - 1.32 * radius]);
    line(I2, blk, [xb, branch + 1.25 * radius], [xb, B], [xa, B]);
    line(I3, blk, [xa, branch + 1.25 * radius], [xa, B]);
    line(I1, blk, [xa, B], [Lx, B], [Lx, mid + 34 * s]);
    ctx.save(); ctx.translate(Lx, mid); ctx.rotate(Math.PI / 2); AP.battery(ctx, -34 * s, -22 * s, 68 * s, 44 * s); ctx.restore();
    AP.valueChip(ctx, Lx + 28 * s, mid - 9, PL.fmt(V, 1) + " V", "rgba(120,190,255,0.95)");
    AP.knifeSwitch(ctx, (Lx + xa) / 2, B + 3 * s, 46 * s, 0);
    const resistorH=Math.max(42,54*s), rMid=T+(B-T)*.319;
    for(const [x,r] of [[xa,24],[xb,R]]) {
      AP.resistorBox(ctx,x,rMid,resistorH,null,true);
      AP.valueChip(ctx,x+Math.max(10,16*s),rMid-9,PL.fmt(r,2)+" Ω","rgba(255,200,110,0.95)");
    }
    wiper(k,xb,rMid,resistorH,k.cfg.b,R);
    const meters = [[(Lx + xa) / 2, T, I1, "I₁"], [xa, T + (B - T) * 0.7, I3, "I₃"], [xb, T + (B - T) * 0.7, I2, "I₂"]];
    meters.forEach(q => {
      const r=radius,side=q[1]>T;
      const posts = AP.dial(ctx, q[0], q[1], r, q[2] / rng, { max: rng, unit: "A" });
      // 錶頭紅端接上游，黑端接下游。
      const x = q[0], y = q[1];
      const start = side ? { x, y: y - r * 1.32 } : { x: x - r * 1.35, y };
      const end = side ? { x, y: y + r * 1.25 } : { x: x + r * 1.35, y };
      const upper = side ? [start] : [start, { x: start.x, y: y - 1.13 * r }];
      AP.wire(ctx, [...upper, { x: x + 1.27 * r, y: upper[upper.length - 1].y }, { x: x + 1.27 * r, y: y + r * .94 }, { x: posts.red.x, y: y + r * .94 }, posts.red], red, 1.6);
      AP.wire(ctx, [posts.black, { x: posts.black.x, y: y + r * 1.18 }, { x: end.x, y: y + r * 1.18 }, end], blk, 1.6);
      // 支路的標籤放左側，放右側會被畫布切掉
      const v=q[3]+(side&&W<444?"=":" = ")+PL.fmt(q[2],2)+" A";
      const chip=AP.chipWidth(v);
      AP.valueChip(ctx,q[0]-(side?r+7+chip:chip/2), side ? q[1]-9 : q[1]-r-26,v,"rgba(126,222,190,.95)");
    });
    [[xa, T], [xa, B]].forEach(p => AP.brassDisc(ctx, p[0], p[1], 5 * s));
    D.text(ctx, "節点 P", xa + 10 * s, T + 26 * s, { color: PL.col("text"), size: 11, weight: "700" });
    for (const [x, y, dx, dy] of [[xa - 68 * s, T - 9 * s, 39 * s, 0], [xa + 43 * s, T - 9 * s, 39 * s, 0], [xa - 10 * s, T + 10 * s, 0, 32 * s]]) {
      D.arrow(ctx, x, y, x + dx, y + dy, { color: PL.col("warn"), width: 2, head: 6 });
    }
    // 在節點外比較總電流中兩支路所佔的比例，和三個錶頭共用同一組數字。
    const bar=W*.514, x0=(W-bar)/2, split=bar*I3/I1, y=H-39;
    D.line(ctx,x0,y,x0+split,y,PL.col("accent"),8);
    D.line(ctx,x0+split,y,x0+bar,y,PL.col("accent-2"),8);
    D.text(ctx,"I₃",x0-13,y+4,{size:11.5,color:PL.col("accent"),align:"center",weight:"700"});
    D.text(ctx,"I₂",x0+bar+13,y+4,{size:11.5,color:PL.col("accent-2"),align:"center",weight:"700"});
    const exact = Math.round(I1*100)===Math.round(I2*100)+Math.round(I3*100);
    D.text(ctx, "I₁ = I₂ + I₃  →  " + PL.fmt(I1, 2) + (exact ? " = " : " ≈ ") + PL.fmt(I2, 2) + " + " + PL.fmt(I3, 2) + "（A）", W / 2, H - 17, { color: PL.col("text"), size: 12, align: "center", weight: "700" });
    fillPill(ctx, 18, 18, "枝の電流 I₂ = V/R", PL.fmt(I2, 2) + " A", 130, c);
  };

  /* 電表負載效應：伏特計分走電流 */
  SC["meter-loading"] = k => {
    const { ctx, W, H, a: R, b: Rv, t, s, c, v: err } = k;
    AP.circuitBoard(ctx, W, H, false);
    const Lx=W*.118, T=H*.26, B=H*.815, mid = (T + B) / 2, xr = W * 0.52, xm = W * 0.78;
    const red = "rgb(186,54,48)", blk = "rgb(40,44,52)", blue = "rgb(58,96,168)";
    const fracV = R / (R + Rv), sp = 76 * s;
    const line = (frac, col, points) => {
      AP.wire(ctx, points, col, 2.5);
      AP.flowDots(ctx, points, t, sp * frac, { color: col === blue ? "#90d9ff" : "#ffe078" });
    };
    line(1, red, [{ x: Lx, y: mid - 35 * s }, { x: Lx, y: T }, { x: xr, y: T }]);
    line(1 - fracV, red, [{ x: xr, y: T }, { x: xr, y: B }]);
    line(1, blk, [{ x: xr, y: B }, { x: Lx, y: B }, { x: Lx, y: mid + 35 * s }]);
    ctx.save(); ctx.translate(Lx, mid); ctx.rotate(Math.PI / 2); AP.battery(ctx, -34 * s, -22 * s, 68 * s, 44 * s); ctx.restore();
    AP.valueChip(ctx, Lx + 28 * s, mid - 9, "12 V", "rgba(120,190,255,0.95)");
    AP.resistorBox(ctx, (Lx + xr) / 2, T, 56 * s, null, false);
    D.text(ctx, "直列の抵抗（同じく R）", (Lx + xr) / 2, T - Math.max(16,16*s), { color: PL.col("text"), size: 10.5, align: "center", weight: "700" });
    const resistorH=Math.max(48,56*s);
    AP.resistorBox(ctx,xr,mid,resistorH,null,true);
    wiper(k,xr,mid,resistorH,k.cfg.a,R);
    const rTag = "測る R = " + PL.fmt(R, 0) + " Ω", rw = AP.chipWidth(rTag), tight = xr + 16 * s + rw > xm - 48 * s;      // 手機上右邊是電表，改放到左邊
    AP.valueChip(ctx, tight ? xr - 16 * s - rw : xr + 16 * s, tight ? mid+resistorH/2+24 : mid-8, rTag, "rgba(255,200,110,0.95)");
    const vTrue = 6, vMeas = vTrue * (1 - err / 100);
    k.cv.state = { vTrue, vMeas };
    const rr = Math.max(30, 43*s), ry = mid + rr * 1.32, far = xm + rr * 1.46;
    const posts = AP.dial(ctx, xm, mid, rr, vMeas / 10, { max: 10, unit: "V", ghost: vTrue / 10 });
    line(fracV, red, [{ x: xr, y: T }, { x: far, y: T }, { x: far, y: ry }, { x: posts.red.x, y: ry }, posts.red]);
    line(fracV, blue, [posts.black, { x: posts.black.x, y: B }, { x: xr, y: B }]);
    for (const y of [T, B]) AP.brassDisc(ctx, xr, y, 3.2);
    D.text(ctx, "電圧計の内部抵抗 " + PL.fmt(Rv/1000,2)+" kΩ",xm,B-12,{color:PL.col("text"),size:11,align:"center",weight:"700",maxWidth:W*.375});
    D.text(ctx, "▲ 緑：実際の電圧 " + PL.fmt(vTrue, 2) + " V", xm, T - 32, { color: PL.col("ok"), size: 10.5, align: "center", weight: "700" });
    D.text(ctx, "針の読み " + PL.fmt(vMeas, 2) + " V", xm, T - 12, { color: PL.col("danger"), size: 11.5, align: "center", weight: "700" });
    const bar=W*.34, split=bar*(1-fracV), yy=H*.89;
    D.rect(ctx,W*.112,yy,bar,11,{fill:PL.col("accent-2"),r:3});
    D.rect(ctx,W*.112,yy,split,11,{fill:PL.col("warn"),r:3});
    D.text(ctx,"電圧計に流れる割合 "+PL.fmt(100*fracV,2)+"%",W*.48,yy+10,{color:PL.col("accent-2"),size:11.5,weight:"700",maxWidth:W*.485});
    fillPill(ctx, 18, 18, "並列で測ったときの誤差", PL.fmt(err, 2) + " %", 118, c);
  };

  /* 靜電屏蔽：帶電板間的金屬籠 */
  SC["electrostatic-shield"] = k => {
    const { ctx, W, H, a: E, b: th, t, s, c } = k;
    const benchY = H * 0.88;
    AP.labRoom(ctx, W, H, benchY, {});
    const pT = H * 0.16, pB = benchY - 34 * s, pL = W * 0.13, pR = W * 0.87, pw = 10 * s;
    [[pL - pw, "+"], [pR, "−"]].forEach(q => {
      AP.steel(ctx, q[0], pT, pw, pB - pT, 6);
      ctx.fillStyle = "rgb(240,238,230)"; ctx.fillRect(q[0] + pw / 2 - 5 * s, pB, 10 * s, benchY - pB);
      ctx.strokeStyle = "rgba(0,0,0,0.25)"; ctx.lineWidth = 1; for (let y = pB + 4; y < benchY; y += 6 * s) { ctx.beginPath(); ctx.moveTo(q[0] + pw / 2 - 5 * s, y); ctx.lineTo(q[0] + pw / 2 + 5 * s, y); ctx.stroke(); }
    });
    const nQ = 3 + Math.round(6 * fr(E, k.cfg.a));
    for (let i = 0; i < nQ; i++) {
      const y = pT + 14 * s + (pB - pT - 28 * s) * (i + 0.5) / nQ;
      D.text(ctx, "+", pL + 8 * s, y + 4, { color: "rgb(220,60,50)", size: 13, align: "center", weight: "700" });
      D.text(ctx, "−", pR - 8 * s, y + 4, { color: "rgb(50,100,210)", size: 13, align: "center", weight: "700" });
    }
    const half=Math.max(W*.116,71), pixelsPerMm=Math.min(2.7,(half-43)/12), thk=th*pixelsPerMm;
    const cL = W * .53 - half, cR = W * .53 + half, cT = pT + 34 * s, cB = pB - 4 * s;
    const nLines = 3 + Math.round(4 * fr(E, k.cfg.a)), al = 14 * s + 18 * s * fr(E, k.cfg.a);
    for (let i = 0; i < nLines; i++) {
      const y = pT + 18 * s + (pB - pT - 36 * s) * (i + 0.5) / nLines;
      const inside = y > cT && y < cB;
      if (inside) {
        D.arrow(ctx, pL + 18 * s, y, cL - 12, y, { color: PL.col("accent-2"), width: 1.5, head: 7 });
        D.arrow(ctx, cR + 12, y, pR - 18 * s, y, { color: PL.col("accent-2"), width: 1.5, head: 7 });
      } else D.arrow(ctx, pL + 18 * s, y, pR - 18 * s, y, { color: PL.col("accent-2"), width: 1.5, head: 7 });
    }
    const mesh = (x, y, w, h) => {
      const g = ctx.createLinearGradient(x, 0, x + w, 0);
      g.addColorStop(0, "rgb(120,128,140)"); g.addColorStop(0.5, "rgb(186,194,206)"); g.addColorStop(1, "rgb(110,118,130)");
      ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
      ctx.strokeStyle = "rgba(40,46,56,0.45)"; ctx.lineWidth = 0.8;
      for (let yy = y + 4; yy < y + h; yy += 6) { ctx.beginPath(); ctx.moveTo(x, yy); ctx.lineTo(x + w, yy); ctx.stroke(); }
    };
    const L = isL();
    ctx.fillStyle = L ? "rgba(255,255,255,0.35)" : "rgba(255,255,255,0.04)"; ctx.fillRect(cL, cT, cR - cL, cB - cT);
    // 切開正面顯示內部，保留後方網格與四邊支架。
    ctx.save(); ctx.strokeStyle = PL.theme.pale(.15); ctx.lineWidth = .8;
    ctx.beginPath();
    for (let x = cL + 13 * s; x < cR; x += 13 * s) { ctx.moveTo(x, cT); ctx.lineTo(x, cB); }
    for (let y = cT + 13 * s; y < cB; y += 13 * s) { ctx.moveTo(cL, y); ctx.lineTo(cR, y); }
    ctx.stroke(); ctx.restore();
    AP.steel(ctx, cL + 14 * s, cB, 10 * s, benchY - cB, -8);
    AP.steel(ctx, cR - 24 * s, cB, 10 * s, benchY - cB, -8);
    mesh(cL, cT, thk, cB - cT); mesh(cR - thk, cT, thk, cB - cT); mesh(cL, cT, cR - cL, thk); mesh(cL, cB - thk, cR - cL, thk);
    gp(k,0,cL+thk,(cT+cB)/2,x=>(x-cL)/pixelsPerMm);   // 拖籠壁內緣改殼厚
    for (let i = 0; i < nQ; i++) {
      const y = cT + 14 * s + (cB - cT - 28 * s) * (i + 0.5) / nQ;
      D.text(ctx, "−", cL - 8 * s, y + 4, { color: "rgb(50,100,210)", size: 12, align: "center", weight: "700" });
      D.text(ctx, "+", cR + 8 * s, y + 4, { color: "rgb(220,60,50)", size: 12, align: "center", weight: "700" });
    }
    AP.electroscope(ctx, (cL + cR) / 2, cB - thk, 0.72 * s, 0.03);
    const maxWidth = cR-cL-2*thk-6;
    D.text(ctx, "かごの中 E = 0", (cL + cR) / 2, cT + thk + 18, { color: PL.col("ok"), size: 12.5, align: "center", weight: "700", maxWidth });
    D.text(ctx, "金箔は開かない", (cL + cR) / 2, cT + thk + 36, { color: PL.col("text-dim"), size: 11, align: "center", maxWidth });
    const gx = (pL + cL) / 2, gy0 = cT + 6 * s, ang = 0.08 + 0.7 * fr(E, k.cfg.a) + Math.sin(t * 3) * 0.03;
    AP.steel(ctx, gx - 2 * s, pT - 20 * s, 4 * s, gy0 - pT + 20 * s, 10);
    AP.steel(ctx, pL, pT - 24 * s, gx - pL + 3 * s, 5 * s, -5);
    AP.brassDisc(ctx, gx, gy0, 3.5 * s);
    ctx.save(); ctx.translate(gx, gy0); ctx.rotate(ang);
    ctx.fillStyle = "rgb(250,248,240)"; ctx.fillRect(-4 * s, 0, 8 * s, 48 * s); ctx.strokeStyle = "rgba(0,0,0,0.25)"; ctx.strokeRect(-4 * s, 0, 8 * s, 48 * s);
    for (const f of [12, 25, 38]) D.line(ctx, -3 * s, f * s, 3 * s, f * s, "#285eaf", 1.8);
    ctx.restore();
    const captionY = benchY + (H - benchY) * .56 + 3;
    D.text(ctx, "外側の負に帯電した紙片", gx, captionY, { color: PL.col("text"), size: 10.5, align: "center", weight: "700", maxWidth: gx * 2 - 14 });
    D.text(ctx, "殻の厚さ " + PL.fmt(th, 1) + " mm", cR, captionY, { color: PL.col("text"), size: 10.5, align: "center", weight: "600" });
    const lcdScale = Math.max(.87, s);
    AP.lcd(ctx, W / 2 - 64 * lcdScale, 9, 128 * lcdScale, 22 * lcdScale, "E外 = " + PL.fmt(E, 0) + " V/m", { color: "rgb(130,210,255)", size: 12 * lcdScale });
    fillPill(ctx, 18, 18, "殻の中の電場の強さ", "0 V/m", 104, c);
  };

  /* 磁力（斜視）：銅棒與 B 夾角 θ */
  SC["ampere-force"] = k => {
    const { ctx, W, H, a: I, b: th, t, s, c, v: F } = k;
    AP.labRoom(ctx, W, H, H * .645, {});
    const sc=Math.min(W/800,H/464)*1.01, originX=W*.359,originY=H*.724,P=oblique(originX,originY,sc);
    const zR = 48, thr = rad(th);
    // 量角轉盤懸吊著導體，電流從紅端 A2 走向黑端 A1。
    const pole = P(0, 152, 194), axis = P(0, 0, 194), base = P(0, 152, 0);
    AP.standRod(ctx, pole.x, base.y, pole.y);
    D.line(ctx, axis.x, axis.y, pole.x, pole.y, "#738593", 8 * sc);
    D.line(ctx, axis.x, axis.y - sc, pole.x, pole.y - sc, "#c6d6de", 2 * sc);
    const ring = (r, a) => P(r * Math.cos(a), r * Math.sin(a), 192);
    const pts = Array.from({ length: 72 }, (_, i) => ring(95, 2 * Math.PI * i / 72));
    poly(ctx, pts, "rgba(143,183,216,.32)", "rgba(104,160,218,.88)");
    for (let i = 0; i < 36; i++) {
      const p = ring(94, i * Math.PI / 18), q = ring(i % 3 ? 87 : 81, i * Math.PI / 18);
      D.line(ctx, p.x, p.y, q.x, q.y, PL.col("text-dim"), 1);
    }
    const da = ring(80, thr), db = ring(-80, thr);
    D.line(ctx, da.x, da.y, db.x, db.y, "#d8862d", 3.4 * sc);
    AP.brassDisc(ctx, axis.x, axis.y, 5 * sc);
    D.text(ctx,"θ = "+PL.fmt(th,1)+"°",axis.x-42*sc,axis.y-56*sc,{color:PL.col("text"),size:13,weight:"700",align:"center"});
    // 題目給的是棒軸與 B 的夾角；紅端流往黑端，實際電流取補角，磁力大小相同。
    D.text(ctx,"∠(I, B) = "+PL.fmt(180-th,1)+"°",axis.x-42*sc,axis.y-56*sc-20,{color:PL.col("text-dim"),size:11.5,align:"center"});
    obBox(ctx, P, -210, 210, 70, 100, 0, 30, "rgb(150,158,170)", "rgb(116,124,136)", "rgb(96,104,116)");
    obBox(ctx, P, -210, -130, -70, 70, 0, 96, "rgb(236,120,114)", "rgb(206,64,58)", "rgb(170,44,40)");
    const nf = P(-130, 0, 60); D.text(ctx, "N", nf.x + 6, nf.y + 6, { color: "#fff", size: 16, align: "center", weight: "700" });
    for (let yy = -40; yy <= 40; yy += 40) {
      const a = P(-124, yy, zR), b = P(124, yy, zR);
      D.arrow(ctx, a.x, a.y, b.x, b.y, { color: "rgba(160,110,230,0.8)", width: 1.6, head: 8 });
    }
    const bl = P(80, -60, zR); D.text(ctx, "B", bl.x, bl.y + 12, { color: "rgb(150,90,220)", size: 13, weight: "700" });
    const Lr = 80, e1 = { x: -Lr * Math.cos(thr), y: -Lr * Math.sin(thr) }, e2 = { x: Lr * Math.cos(thr), y: Lr * Math.sin(thr) };
    const A1 = P(e1.x, e1.y, zR), A2 = P(e2.x, e2.y, zR), O = P(0, 0, zR);
    const pw=Math.max(151,160*s),ph=64,py=19,px=W-pw-23;
    const ps=AP.powerSupply(ctx,px,py,pw,ph,PL.fmt(I,2)+" A",{label:"直流電源",knob:fr(I,k.cfg.a)});
    AP.cable(ctx, [db, pole, { x: ps.black.x, y: ps.black.y + 14 * s }, ps.black], "rgb(40,44,52)", 2.4 * s, 6);
    AP.cable(ctx, [da, axis, { x: ps.red.x, y: ps.red.y + 30 * s }, ps.red], "rgb(186,54,48)", 2.4 * s, 8);
    for (const [a, b] of [[A1, db], [A2, da]]) {
      D.line(ctx, a.x, a.y, b.x, b.y, "#955024", 2.3 * sc);
      AP.brassDisc(ctx, b.x, b.y, 4 * sc);
    }
    ctx.save(); ctx.lineCap = "round";
    ctx.strokeStyle = "rgb(120,70,30)"; ctx.lineWidth = 9 * sc; ctx.beginPath(); ctx.moveTo(A1.x, A1.y + 1); ctx.lineTo(A2.x, A2.y + 1); ctx.stroke();
    ctx.strokeStyle = "rgb(214,140,70)"; ctx.lineWidth = 7 * sc; ctx.beginPath(); ctx.moveTo(A1.x, A1.y); ctx.lineTo(A2.x, A2.y); ctx.stroke();
    ctx.strokeStyle = "rgba(255,226,180,0.7)"; ctx.lineWidth = 2 * sc; ctx.beginPath(); ctx.moveTo(A1.x, A1.y - 2); ctx.lineTo(A2.x, A2.y - 2); ctx.stroke();
    ctx.restore();
    AP.flowDots(ctx, [A2, A1], t, (14 + 12 * I) * s, { color: "rgba(255,240,150,0.95)", r: 1.8 * s });
    gp(k, 0, A2.x, A2.y, (X, Y) => { const q=obInv(originX,originY,sc,X,Y,zR); return Math.atan2(Math.abs(q[1]), q[0]) * 180 / Math.PI; });
    const kr=ph*.15;
    knob(k,1,px+pw-11-kr,py+10+ph*.18,kr+5,k.cfg.a,I);
    D.arrow(ctx, O.x, O.y, A1.x, A1.y, { color: PL.col("warn"), width: 2.2, head: 7 });
    D.text(ctx, "I", A1.x - 4, A1.y + 15, { color: PL.col("warn"), size: 12, weight: "700", align: "right" });
    const arc = [];
    for (let i = 0; i <= 16; i++) { const a = thr * i / 16; arc.push(P(34 * Math.cos(a), 34 * Math.sin(a), zR)); }
    ctx.strokeStyle = "rgba(240,160,40,0.95)"; ctx.lineWidth = 1.6; ctx.beginPath(); arc.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)); ctx.stroke();

    obBox(ctx, P, 130, 210, -70, 70, 0, 96, "rgb(130,164,220)", "rgb(62,100,170)", "rgb(44,78,140)");
    const sf = P(170, -70, 60); D.text(ctx, "S", sf.x, sf.y + 6, { color: "#fff", size: 16, align: "center", weight: "700" });
    const fl=F*122*sc;
    if(F>1e-9) {
      D.line(ctx,O.x,O.y,O.x,O.y-fl,PL.col("danger"),4.1);
      if(fl>6) D.arrow(ctx,O.x,O.y,O.x,O.y-fl,{color:PL.col("danger"),width:3.9,head:Math.min(10,fl*.64)});
    }
    // 用與立體版相同的歸零秤讀出反作用力，滿刻度固定 1 N。
    const ox=W*.71, oy=H*.359, mw=W-ox-11, mh=H*.441, cx=ox+mw/2;
    AP.infoCard(ctx,ox,oy,mw,mh);
    const mint=PL.col("accent-2"), red=PL.col("danger");
    const colX=ox+mw*.32, colW=Math.min(56,mw*.358), y0=oy+31, y1=oy+mh-40;
    D.text(ctx,"磁石に働く力 ↓",cx,oy+18,{size:11.5,color:PL.col("text"),align:"center",weight:"700",maxWidth:mw-10});
    D.rect(ctx,colX-colW/2,y0,colW,y1-y0,{fill:PL.theme.pale(.155),r:3});
    if(F>1e-9) D.rect(ctx,colX-colW/2,y0,colW,(y1-y0)*F,{fill:mint,r:1});
    for(let i=0;i<=10;i++) {
      const y=y0+(y1-y0)*i/10, x=colX+colW/2;
      D.line(ctx,x+2,y,x+(i%5?6:10),y,PL.col("text-dim"),1.35);
      if(i%5===0) D.text(ctx,PL.fmt(i/10,1),x+13,y+4,{color:PL.col("text-dim"),size:11});
    }
    const dY=y0+F*(y1-y0);
    D.line(ctx,colX-colW*.67,dY,colX+colW*.67,dY,red,3);
    AP.lcd(ctx,ox+7,oy+mh-30,mw-14,24,PL.fmt(F,F<.01?4:3)+" N",{color:"#92ffd8"});
    AP.steel(ctx,originX-184*sc,originY+31*sc,395*sc,15*sc,-5);
    D.text(ctx,"B = 0.5 T    L = 0.2 m",originX,originY+46*sc+18,{size:11.5,align:"center",color:PL.col("text"),weight:"700"});
    D.text(ctx,F<1e-9?"F = 0（導線が磁場と平行）":"F = BIL sinθ。向きは導線にも磁場にも垂直",W/2,H-14,{color:PL.col("text"),size:11.5,align:"center",weight:"700",maxWidth:W-28});
    fillPill(ctx, 18, 18, "磁場から受ける力 F", PL.fmt(F, 2) + " N", 110, c);
  };

  /* 動生電動勢（俯視）：導體棒在導軌上滑 */
  SC["motional-emf"] = k => {
    const { ctx, W, H, a: v, b: B, t, s, c, v: emf } = k;
    AP.circuitBoard(ctx, W, H, false);
    const fx0=W*.252,fx1=W*.939,fy0=H*.173,fy1=H*.794;
    const pg = ctx.createLinearGradient(fx0, fy0, fx1, fy1);
    pg.addColorStop(0, "rgb(96,104,118)"); pg.addColorStop(1, "rgb(60,66,78)");
    ctx.fillStyle = "rgba(0,0,0,0.2)"; AP.rrPath(ctx, fx0 + 4, fy0 + 5, fx1 - fx0, fy1 - fy0, 12); ctx.fill();
    AP.rrPath(ctx, fx0, fy0, fx1 - fx0, fy1 - fy0, 12); ctx.fillStyle = pg; ctx.fill();
    noteC(ctx, "rgb(78,86,98)", fx0, fy0, fx1 - fx0, fy1 - fy0);
    const nb = fr(B, k.cfg.b), xs = (4 + 5 * nb) * s;
    ctx.strokeStyle = `rgba(210,170,255,${(0.35 + 0.55 * nb).toFixed(2)})`; ctx.lineWidth = 1.2 + nb * 1.3;
    for (let x=fx0+22*s;x<fx1-10;x+=34*s) for(let y=fy0+H*.131;y<fy1-H*.089;y+=34*s) {
      ctx.beginPath(); ctx.moveTo(x - xs, y - xs); ctx.lineTo(x + xs, y + xs); ctx.moveTo(x + xs, y - xs); ctx.lineTo(x - xs, y + xs); ctx.stroke();
    }
    D.text(ctx, "磁場 B（× 机の面の奥向き）= " + PL.fmt(B, 2) + " T", fx1 - 10, fy1 - 10, { color: "rgb(230,210,255)", size: 11, align: "right", weight: "700" });
    const ry1=H*.329,ry2=H*.681,rx0=W*.099,rx1=W*.969;
    [ry1, ry2].forEach(y => {
      const g = ctx.createLinearGradient(0, y - 4 * s, 0, y + 4 * s);
      g.addColorStop(0, "rgb(236,170,110)"); g.addColorStop(0.5, "rgb(200,124,60)"); g.addColorStop(1, "rgb(140,80,34)");
      ctx.fillStyle = g; ctx.fillRect(rx0, y - 4 * s, rx1 - rx0, 8 * s);
    });
    const bxl = rx0, bmid = (ry1 + ry2) / 2;
    AP.cable(ctx, [{ x: rx0, y: ry1 }, { x: rx0 - 26 * s, y: ry1 }, { x: rx0 - 26 * s, y: bmid - 26 * s }], "rgb(186,54,48)", 2.6 * s, 0);
    AP.cable(ctx, [{ x: rx0 - 26 * s, y: bmid + 16 * s }, { x: rx0 - 26 * s, y: ry2 }, { x: rx0, y: ry2 }], "rgb(40,44,52)", 2.6 * s, 0);
    const bright = clamp(emf / 10, 0, 1);
    AP.bulb(ctx, rx0 - 26 * s, bmid - 8 * s, 14 * s, bright);
    // 比較相同時間內掃過的面積。兩軸沿用棒長 L = 1 m 的比例，影子代表從起點出發 0.10 s 後的位置。
    const xStart=fx0+30*s, pxM=ry2-ry1, duration=.1;
    const dx=v*duration, xEnd=xStart+dx*pxM, speedY=H*.235;
    const span=fx1-65*s-xStart, vpx=v*pxM*.1; // 十倍慢放，棒和刻度使用同一長度尺
    const Pd=span/vpx, tau=t%Pd, S=k.st, dr=S.gr[0].dragging;
    const xr=dr&&Number.isFinite(S.xr)?S.xr:S.xr=xStart+vpx*tau, moving=v>0;
    k.cv.state={rodPos:clamp((xr-xStart)/Math.max(1,span),0,1),moving};
    ctx.fillStyle="rgba(48,215,195,.29)";ctx.fillRect(xStart,ry1+4*s,xEnd-xStart,pxM-8*s);
    for(const x of [xStart,xEnd]) D.line(ctx,x,speedY+8,x,ry2+5,"#96f7ef",1.8,[5,4]);
    D.line(ctx,xStart,speedY,xStart+1.2*pxM,speedY,"rgba(180,245,242,.55)",1.4);
    for(let j=0;j<=12;j++) {
      const x=xStart+j*.1*pxM;
      D.line(ctx,x,speedY+3,x,speedY+(j%5?7:12),"#a8e4e1",1.4);
    }
    if(xEnd-xStart>6) D.arrow(ctx,xStart,speedY,xEnd,speedY,{color:"#ffd77e",width:4,head:Math.min((xEnd-xStart)*.6,11)});
    D.disc(ctx,xEnd,speedY,5.6,{fill:"#ffdb83",glow:"#ffcd5a",glowSize:9});
    gp(k,0,xEnd,speedY,x=>(x-xStart)/(duration*pxM));
    D.text(ctx,"v = "+PL.fmt(v,2)+" m/s",W*.934,24,{color:PL.col("text"),align:"right",weight:"700",size:13});
    D.text(ctx,"0 → 0.10 s     Δx = "+PL.fmt(dx,3)+" m",W*.934,44,{color:PL.col("text"),align:"right",size:12,weight:"700"});
    if (moving) AP.flowDots(ctx, [{ x: xr, y: ry2 }, { x: xr, y: ry1 }, { x: bxl, y: ry1 }, { x: bxl - 26 * s, y: ry1 }, { x: bxl - 26 * s, y: ry2 }, { x: xr, y: ry2 }], t, 20 * s + 10 * emf * s, { color: "rgba(255,236,140,0.95)", r: 2 * s });
    const rg = ctx.createLinearGradient(xr - 6 * s, 0, xr + 6 * s, 0);
    rg.addColorStop(0, "rgb(120,128,140)"); rg.addColorStop(0.5, "rgb(226,232,240)"); rg.addColorStop(1, "rgb(110,118,130)");
    ctx.fillStyle = rg; AP.rrPath(ctx, xr - 6 * s, ry1 - 16 * s, 12 * s, ry2 - ry1 + 32 * s, 4 * s); ctx.fill();
    ctx.strokeStyle = "rgba(20,24,30,0.5)"; ctx.lineWidth = 1; ctx.stroke();
    if (moving) {
      AP.hand(ctx, xr - 7 * s, bmid, 1, 0.8 * s, { sleeve: "#d0643a" });
    }
    if (moving) {
      D.arrow(ctx, xr + 12 * s, bmid + 30 * s, xr + 12 * s, bmid - 20 * s, { color: "rgb(255,220,90)", width: 2, label: "I", lsize: 11 });
    }
    D.text(ctx,"×0.1",W*.13,H*.227,{size:11.5,color:PL.col("text-dim"),align:"center",weight:"700"});
    const ink=isL()?"#05645e":"#88eddd";
    D.text(ctx,"|ΔΦ| = "+PL.fmt(emf*duration,emf<.1?5:4)+" Wb",W/2,H*.867,{color:ink,weight:"700",size:12.5,align:"center"});
    D.text(ctx,"ε = BLv = "+PL.fmt(emf,emf<.1?4:3)+" V",W/2,H*.931,{color:PL.col("text"),size:14,weight:"700",align:"center"});
    // 正電荷隨棒向右，受到向上的磁力。上下軌分別接到正負端。
    for (const side of [-1, 1]) {
      const y = side < 0 ? ry1 : ry2;
      AP.brassDisc(ctx, xr, y, 6 * s);
      D.text(ctx, side < 0 ? "+" : "−", xr - 14 * s, y + (side < 0 ? 18 : -8) * s, { align: "center", size: 15, weight: "800", color: side < 0 ? "#ffae9f" : "#9acbff" });
      D.arrow(ctx, xr - 30 * s, y - side * 10 * s, xr - 30 * s + 29 * side * s, y - side * 10 * s, { color: "#ffd77f", width: 1.8, head: 6 });
    }
    const dim = rx1 - 11 * s;
    D.line(ctx, dim, ry1, dim, ry2, PL.col("text-dim"), 1.2);
    for (const y of [ry1, ry2]) D.line(ctx, dim - 6, y - 4, dim + 6, y + 4, PL.col("text-dim"), 1.2);
    D.text(ctx,"L = 1 m",W*.137,ry2+28,{color:PL.col("text"),size:11.5,weight:"700",align:"center"});
    fillPill(ctx, 18, 18, "誘導起電力 ε", PL.fmt(emf, 2) + " V", 118, c);
  };

  /* 線圈力矩（斜視）：線圈繞鉛直軸轉 */
  SC["coil-torque"] = k => {
    const { ctx, W, H, a: I, b: th, t, s, c, v: tq } = k;
    AP.labRoom(ctx, W, H, H * .726, {});
    const sc=Math.min(W/800,H/464)*.953, xAxis=W*.345,yAxis=H*(W<580?.727:.75), P=oblique(xAxis,yAxis,sc);
    const phi = rad(th - 90), hw = 72, z0 = 44, z1 = 168, u = { x: Math.cos(phi), y: -Math.sin(phi) };
    obBox(ctx, P, -244, 244, -88, 88, -10, 0, "#667587", "#364658", "#455567");
    obBox(ctx, P, -230, -150, -80, 80, 0, 190, "rgb(236,120,114)", "rgb(206,64,58)", "rgb(170,44,40)");
    const nf = P(-150, -10, 110); D.text(ctx, "N", nf.x + 8, nf.y + 6, { color: "#fff", size: 17, align: "center", weight: "700" });
    for (let z = 70; z <= 150; z += 40) { const a = P(-144, -76, z), b = P(144, -76, z); D.arrow(ctx, a.x, a.y, b.x, b.y, { color: "rgba(160,110,230,0.55)", width: 1.3, head: 7 }); }
    obBox(ctx, P, 150, 230, -80, 80, 0, 190, "rgb(130,164,220)", "rgb(62,100,170)", "rgb(44,78,140)");
    const sf = P(190, -80, 110); D.text(ctx, "S", sf.x, sf.y + 6, { color: "#fff", size: 17, align: "center", weight: "700" });
    const ax0 = P(0, 0, 0), ax1 = P(0, 0, 200);
    AP.steel(ctx, ax0.x - 3, ax1.y, 6, ax0.y - ax1.y, 12);
    const cm = P(0, 0, 22); AP.brassDisc(ctx, cm.x, cm.y, 9 * sc);
    ctx.strokeStyle = "rgba(60,40,10,0.8)"; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(cm.x, cm.y - 9 * sc); ctx.lineTo(cm.x, cm.y + 9 * sc); ctx.stroke();
    const corner = (sg, z) => P(sg * hw * u.x, sg * hw * u.y, z);
    const loop = [corner(-1, z0), corner(1, z0), corner(1, z1), corner(-1, z1)];
    ctx.save(); ctx.lineJoin = "round";
    for (let i = 0; i < 3; i++) {
      ctx.strokeStyle = i === 2 ? "rgb(222,150,80)" : "rgb(170,100,44)"; ctx.lineWidth = 3 * sc;
      ctx.beginPath(); loop.forEach((p, j) => j ? ctx.lineTo(p.x + i * 1.5, p.y - i * 1.5) : ctx.moveTo(p.x + i * 1.5, p.y - i * 1.5)); ctx.closePath(); ctx.stroke();
    }
    ctx.restore();
    AP.flowDots(ctx, [corner(-1, z0), corner(1, z0), corner(1, z1), corner(-1, z1), corner(-1, z0)], t, (12 + 10 * I) * s, { color: "rgba(255,240,150,0.95)", r: 1.8 * s });
    const fL=11*I, zm = (z0 + z1) / 2, cs = corner(1, zm);
    gp(k, 0, cs.x, cs.y, (X, Y) => {
      const [dx,dy]=obInv(xAxis,yAxis,sc,X,Y,zm);
      // The physical handle covers a semicircle. Outside the arc the
      // nearest end stays put, including when atan2 crosses ±π.
      if (Math.hypot(dx,dy)<1e-7) return th;
      return Math.atan2(Math.max(0,dx),dy) * 180 / Math.PI;
    });
    [[1, 1], [-1, -1]].forEach(q => {
      const m0 = P(q[0] * hw * u.x, q[0] * hw * u.y, (z0 + z1) / 2), m1 = P(q[0] * hw * u.x, q[0] * hw * u.y + q[1] * fL, (z0 + z1) / 2);
      D.line(ctx,m0.x,m0.y,m1.x,m1.y,PL.col("danger"),3);
      if(fL*sc>9) D.arrow(ctx,m0.x,m0.y,m1.x,m1.y,{color:PL.col("danger"),width:3,head:6});
      D.arrow(ctx, m0.x, m0.y + q[1] * 27 * sc, m0.x, m0.y + q[1] * 4 * sc, { color: "#ffc163", width: 2, head: 5 });
    });
    // 電流沿 u 走，再沿 +z 向上。因此磁矩方向為 u × z，與 +x 的夾角剛好為 θ。
    const nrm = { x: u.y, y: -u.x }, cc = P(0, 0, (z0 + z1) / 2), ce = P(nrm.x * 60, nrm.y * 60, (z0 + z1) / 2);
    D.arrow(ctx, cc.x, cc.y, ce.x, ce.y, { color: PL.col("accent-2"), width: 1.6, dash: [4, 3] });
    const tt = P(0, 0, 214), sweep = Math.PI*1.68*tq/.8;
    if (sweep > 0.08) {
      ctx.save(); ctx.strokeStyle = PL.col("warn"); ctx.lineWidth = 2.4; ctx.beginPath(); ctx.ellipse(tt.x, tt.y, 30 * sc, 11 * sc, 0, -Math.PI / 2, -Math.PI / 2 - sweep, true); ctx.stroke(); ctx.restore();
      const ea = -Math.PI / 2 - sweep, ex = tt.x + Math.cos(ea) * 30 * sc, ey = tt.y + Math.sin(ea) * 11 * sc;
      D.arrow(ctx, ex-Math.sin(ea)*8, ey+Math.cos(ea)*3, ex, ey, { color: PL.col("warn"), width: 2.4, head: 8 });
    }
    D.text(ctx, "τ", tt.x + 36 * sc, tt.y - 6, { color: PL.col("warn"), size: 14, weight: "700" });
    // 俯視圖讀取力臂。兩條力的作用線重合時，線圈仍受力而力矩為零。
    // 同一比例尺畫相反的兩力，兩力作用線的間距才是整個力偶的力臂。
    // 平行四邊形以力向量為一邊，底乘高正比於力矩。力臂為零時兩力仍在。
    const panelX=W*.678,panelY=H*.174,pw=W-panelX-11,ph=H*.628;
    AP.infoCard(ctx,panelX,panelY,pw,ph);
    const topX=panelX+pw/2, topY=panelY+ph*.475, radius=Math.min(pw*.366,ph*.209);
    const halfD=radius*u.x, drop=radius*u.y, v=radius*I/8*.92;
    const warn=PL.col("danger"), ink=PL.col("text-dim");
    D.text(ctx,"上から見た腕の長さ",topX,panelY+19,{color:ink,size:11.5,weight:"700",align:"center",maxWidth:pw-12});
    D.ring(ctx,topX,topY,radius+5,PL.theme.pale(.33),1.4,[3,4]);
    D.arrow(ctx,topX-radius*1.2,topY,topX+radius*1.2,topY,{color:PL.col("accent-3"),head:6,width:1.5});
    const end=(d,z=0)=>({x:topX+d*halfD,y:topY-d*drop+z});
    if(tq>1e-9) {
      ctx.save();
      ctx.globalAlpha=.235;
      poly(ctx,[end(-1,v/2),end(1,v/2),end(1,-v/2),end(-1,-v/2)],warn);
      ctx.restore();
    }
    D.line(ctx,topX-halfD,topY+drop,topX+halfD,topY-drop,"#b77f41",3.4);
    for(const d of [-1,1]) {
      const {x,y}=end(d);
      D.line(ctx,x,topY-1.26*radius,x,topY+1.26*radius,PL.theme.pale(.56),1.4,[3,4]);
      if(v>4) D.arrow(ctx,x,y,x,y-d*v,{color:warn,width:3.6,head:Math.min(v*.6,7)});
      else D.line(ctx,x,y,x,y-d*v,warn,2.5);
      AP.brassDisc(ctx,x,y,3.4);
    }
    D.arrow(ctx,topX,topY,topX+nrm.x*radius*.91,topY-nrm.y*radius*.91,{color:PL.col("accent-2"),width:2.5,head:7});
    D.text(ctx,"τ = "+PL.fmt(tq,tq<.01?4:3)+" N·m",topX,panelY+ph-13,{color:warn,size:12.5,align:"center",weight:"700",maxWidth:pw-10});
    // 手機上用共用的百分比長度尺，讓學生區分「每邊受力不變」和「力矩變了」。
    if(W<680) {
      const w=Math.min(W*.583,244),x=22,bar=w-115;
      AP.infoCard(ctx,x-9,55,w,66);
      [["I",I,8," A",PL.col("accent-2")],["τ",tq,.8," N·m",warn]].forEach(([sym,value,limit,unit,col],j)=>{
        const y=74+j*27;
        D.text(ctx,sym+" = "+PL.fmt(value,j?(value<.01?4:3):2)+unit,x,y+4,{color:PL.col("text"),size:11.5,maxWidth:97,weight:"700"});
        D.line(ctx,x+100,y,x+100+bar,y,PL.theme.pale(.17),12);
        D.line(ctx,x+100,y,x+100+bar*value/limit,y,col,12);
      });
    } else {
      D.text(ctx,"I = "+PL.fmt(I,2)+" A",xAxis-80,H*.865,{color:PL.col("text"),size:13,align:"center",weight:"700"});
    }
    const bp = { x: W - 120 * s, y: H - 62 * s };
    AP.battery(ctx, bp.x, bp.y, 64 * s, 40 * s);
    AP.cable(ctx, [{ x: cm.x - 12 * sc, y: cm.y }, { x: cm.x - 40 * s, y: H - 20 * s }, { x: bp.x - 1, y: bp.y + 20 * s }], "rgb(186,54,48)", 2.2 * s, 6);
    AP.cable(ctx, [{ x: cm.x + 12 * sc, y: cm.y }, { x: cm.x + 50 * s, y: H - 14 * s }, { x: bp.x + 64 * s + 1, y: bp.y + 20 * s }], "rgb(40,44,52)", 2.2 * s, 6);
    D.text(ctx,"θ = "+PL.fmt(th,1)+"°（法線と B のなす角）",W-18,24,{color:PL.col("text"),size:12,align:"right",weight:"700",maxWidth:W*.82});
    D.text(ctx,tq<1e-9?"コイルの面が磁場に垂直：力のモーメントは 0":"力のモーメント τ ∝ I sinθ",W-18,46,{color:PL.col("text-dim"),size:11.5,align:"right"});
    D.text(ctx,"色の面積 ∝ 力 × 腕の長さ",W-16,H*.849,{size:11,align:"right",color:PL.col("danger"),weight:"700",maxWidth:W*.45});
    fillPill(ctx, 18, 18, "力のモーメント τ", PL.fmt(tq, 2) + " N·m", 112, c);
  };

  /* 黑體：光子波長由 n(λ) ∝ λ⁻⁴/(e^(hc/λkT) − 1) 抽樣；把手拖峰值線＝改溫度 */
  const BB_L0 = 100, BB_L1 = 3000;
  function bbTable(T) {
    // 累積分布表（反函數抽樣）；hc/k = 1.4388×10⁷ nm·K
    const n = 240, cdf = new Float64Array(n + 1);
    for (let i = 1; i <= n; i++) {
      const l = BB_L0 + (BB_L1 - BB_L0) * (i - 0.5) / n;
      cdf[i] = cdf[i - 1] + Math.pow(l, -4) / Math.expm1(1.4388e7 / (l * T));
    }
    for (let i = 1; i <= n; i++) cdf[i] /= cdf[n] || 1;
    return cdf;
  }
  function bbSample(cdf, u) {
    const n = cdf.length - 1;
    let lo = 0, hi = n;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (cdf[m] < u) lo = m; else hi = m; }
    const f = (u - cdf[lo]) / Math.max(1e-12, cdf[hi] - cdf[lo]);
    return BB_L0 + (BB_L1 - BB_L0) * (lo + f) / n;
  }
  GRIPS["blackbody"] = st => {
    st.ph = []; st.acc = 0;
    st.grip = PL.ui.handle(st.cv, { slider: st.sa, label: "スペクトルのピーク（ドラッグして温度を変える）",
      toValue: x => { const g = st.geo; if (!g) return NaN; const l = g.l0 + (x - g.gx0) / (g.gx1 - g.gx0) * (g.l1 - g.l0); return l > 1 ? 2898000 / l : NaN; } });
  };
  SC["blackbody"] = k => {
    const { ctx, W, H, a: T, b: Rr, t, s, c, v: lam, dt } = k;
    const S = k.st || {};
    const compact = W<656, benchY=compact?H-18:H*.9;
    AP.labRoom(ctx, W, H, benchY, {});
    const vr=compact ? Math.min(H*.178,W*.212) : Math.min(H*.29,W*.181), vx=W*.224, vy=H*(compact?.211:.463);
    AP.steel(ctx, vx - 5 * s, vy + vr, 10 * s, benchY - vy - vr, -6);
    AP.steel(ctx, vx - 40 * s, benchY - 8 * s, 80 * s, 8 * s, -10);
    ctx.save(); ctx.beginPath(); ctx.arc(vx, vy, vr, 0, PL.TAU); ctx.fillStyle = "rgb(4,8,18)"; ctx.fill();
    noteC(ctx, "rgb(4,8,18)", vx - vr * 0.7, vy - vr * 0.7, vr * 1.4, vr * 1.4);
    ctx.clip();
    for (let i = 0; i < 26; i++) { const a = i * 2.39996, rr = vr * Math.sqrt((i * 0.618) % 1); ctx.fillStyle = "rgba(230,236,255," + (0.2 + (i % 5) * 0.12) + ")"; ctx.fillRect(vx + Math.cos(a) * rr, vy + Math.sin(a) * rr, 1.3, 1.3); }
    const sr = vr * clamp(0.1 + 0.12 * Math.sqrt(Rr), 0.1, 0.5), col = AP.kColor(T);
    const glow = ctx.createRadialGradient(vx, vy, sr * 0.2, vx, vy, sr * 2.4);
    glow.addColorStop(0, AP.kColor(T, 0.55)); glow.addColorStop(1, AP.kColor(T, 0));
    ctx.fillStyle = glow; ctx.fillRect(vx - sr * 2.5, vy - sr * 2.5, sr * 5, sr * 5);
    const body = ctx.createRadialGradient(vx - sr * 0.3, vy - sr * 0.3, sr * 0.1, vx, vy, sr);
    body.addColorStop(0, "rgb(255,255,250)"); body.addColorStop(0.5, col); body.addColorStop(1, AP.kColor(T * 0.8));
    ctx.fillStyle = body; ctx.beginPath(); ctx.arc(vx, vy, sr, 0, PL.TAU); ctx.fill();
    if (S.ph) {
      if (S.cdfT !== T) { S.cdf = bbTable(T); S.cdfT = T; }
      if (k.clock < (S.lastClock || 0)) { S.ph.length = 0; S.acc = 0; }      // 重設
      S.lastClock = k.clock;
      if (dt > 0) {
        // 光子數率 ∝ R²T³，取 0.35 次方壓縮
        const rate = clamp(34 * Math.pow(Math.pow(T / 5800, 3) * Rr * Rr, 0.35), 3, 140);
        S.acc += rate * dt;
        while (S.acc >= 1 && S.ph.length < 260) {
          S.acc -= 1;
          S.ph.push({ a: Math.random() * PL.TAU, r: 0, l: bbSample(S.cdf, Math.random()) });
        }
        if (S.acc >= 1) S.acc = 0;
        const v = 60 * s;
        S.ph.forEach(p => { p.r += v * dt; });
        S.ph = S.ph.filter(p => sr + p.r < vr + 6);
      }
      S.ph.forEach(p => {
        const x = vx + Math.cos(p.a) * (sr + p.r), y = vy + Math.sin(p.a) * (sr + p.r);
        const vis = AP.nmColor(p.l, 0.95);
        if (vis) { ctx.fillStyle = vis; ctx.beginPath(); ctx.arc(x, y, 2.2 * s, 0, PL.TAU); ctx.fill(); }
        else {
          ctx.strokeStyle = p.l < 380 ? "rgba(190,140,255,0.75)" : "rgba(255,120,90,0.55)"; ctx.lineWidth = 1;
          ctx.beginPath(); ctx.arc(x, y, 2.4 * s, 0, PL.TAU); ctx.stroke();
        }
      });
    }
    ctx.restore();
    ctx.strokeStyle = "rgb(44,48,56)"; ctx.lineWidth = 8 * s; ctx.beginPath(); ctx.arc(vx, vy, vr + 4 * s, 0, PL.TAU); ctx.stroke();
    // 星體影像只顯示顏色和光子，不讓讀值蓋住星體外緣。窄版光譜改為整排。
    const tx=compact ? W*.721 : vx, wText=compact ? W*.49 : W*.416;
    const read=(str,y,ink,size=11.5)=>D.text(ctx,str,tx,y,{color:ink,size,align:"center",weight:"700",maxWidth:wText});
    if(compact) AP.infoCard(ctx,tx-wText/2-2,vy-65,wText+4,130);
    read("T = "+PL.fmt(T,0)+" K",compact?vy-39:vy-vr-18,PL.col("text"),14);
    read("望遠鏡の画像：R = "+PL.fmt(Rr,2)+" R☉",compact?vy-15:vy+vr+21,PL.col("text"),11);
    read(compact?"● 可視　○ 不可視":"● 可視光線　○ 赤外線／紫外線（見えない）",compact?vy+15:vy+vr+40,PL.col("text-dim"));
    if(S.ph && S.ph.length) {
      const nIR=S.ph.filter(p=>p.l>780).length, nUV=S.ph.filter(p=>p.l<380).length;
      read("可視 "+(S.ph.length-nIR-nUV)+"　赤外 "+nIR+"　紫外 "+nUV,compact?vy+41:vy+vr+59,PL.col("text"),11);
    }
    const lw=compact?W-38:W*.517, lh=compact?H*.528:Math.min(H*.78,340);
    const scr=AP.laptop(ctx,compact?19:W*.459,benchY-lh-2,lw,lh);
    const gx0=scr.x+19,gx1=scr.x+scr.w-18,gy0=scr.y+51,gy1=scr.y+scr.h-33;
    const l0 = 100, l1 = 2000, X = l => gx0 + (l - l0) / (l1 - l0) * (gx1 - gx0), Y = v => gy1 - v * (gy1 - gy0);
    for (let l = 380; l < 780; l += 4) { ctx.fillStyle = AP.nmColor(l, 0.9); ctx.fillRect(X(l), gy1 + 2, Math.max(1, X(l + 4) - X(l)), 7 * s); }
    ctx.save(); ctx.strokeStyle = "rgba(190,205,225,0.5)"; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(gx0, gy0 - 6); ctx.lineTo(gx0, gy1); ctx.lineTo(gx1, gy1); ctx.stroke();
    const lm = 2898000 / T, a = 4.965, pl = l => { const x = lm / l; return Math.pow(x, 5) * (Math.exp(a) - 1) / (Math.exp(a * x) - 1); };
    ctx.beginPath(); ctx.moveTo(X(l0), gy1);
    for (let i = 0; i <= 120; i++) { const l = l0 + (l1 - l0) * i / 120; ctx.lineTo(X(l), Y(Math.min(1.05, pl(l)))); }
    ctx.lineTo(X(l1), gy1); ctx.closePath(); ctx.fillStyle = AP.kColor(T, 0.25); ctx.fill();
    ctx.strokeStyle = "rgb(255,210,120)"; ctx.lineWidth = 2.2; ctx.beginPath();
    for (let i = 0; i <= 120; i++) { const l = l0 + (l1 - l0) * i / 120, y = Y(Math.min(1.05, pl(l))); i ? ctx.lineTo(X(l), y) : ctx.moveTo(X(l), y); }
    ctx.stroke();
    if (lm > l0 && lm < l1) { ctx.setLineDash([4, 4]); ctx.strokeStyle = "rgb(130,220,255)"; ctx.beginPath(); ctx.moveTo(X(lm), gy0); ctx.lineTo(X(lm), gy1); ctx.stroke(); ctx.setLineDash([]); }
    // Same wavelength coordinate below and above the spectrum.
    for (const l of [380, 780]) {
      ctx.strokeStyle = "rgba(182,210,242,.38)"; ctx.lineWidth = 1; ctx.setLineDash([3, 4]);
      ctx.beginPath(); ctx.moveTo(X(l), gy0 + 13); ctx.lineTo(X(l), gy1); ctx.stroke();
    }
    ctx.setLineDash([]);
    ctx.fillStyle = "rgba(200,214,232,0.85)"; ctx.font = "11.5px system-ui,sans-serif"; ctx.textAlign = "center";
    [500, 1000, 1500, 2000].forEach(l => {
      ctx.textAlign = l === 2000 ? "right" : "center";
      ctx.fillText(l + "", X(l), gy1+22);
    });
    ctx.textAlign="left"; ctx.fillText("λ (nm)",gx0-6,gy1+22);
    ctx.restore();
    S.geo={l0,l1,gx0,gx1};
    D.disc(ctx,X(lm),gy0,5,{fill:"#7ae7ff",glow:"#42caff",glowSize:10});
    if(S.grip) S.grip.place(X(lm),gy0);
    D.text(ctx,"スペクトル（最大値 1）",scr.x+9,scr.y+18,{color:"#d3def1",size:11.5,maxWidth:scr.w*.56,weight:"700"});
    D.text(ctx,"λmax = "+PL.fmt(lm,0)+" nm",scr.x+scr.w-10,scr.y+18,{color:"#8ee6ff",size:12,align:"right",weight:"700",maxWidth:scr.w*.39});
    fillPill(ctx, 18, 18, "ピークの波長 λmax", PL.fmt(lam, 1) + " nm", 124, c);
  };

  /* 畫布下方說明列 */
  const CAP = {
    "sound-intensity": "音のエネルギーはまわりに広がる：距離が 2 倍になると、音の強さは 4 分の 1",
    "air-column-resonance": "管の口が腹、水面が節のとき共鳴する：L = λ/4、3λ/4…。はじめて音が最大のとき v = 4fL",
    "critical-angle": "光がガラスから空気へ進むとき、入射角が臨界角をこえると全反射する：sin θ_c = 1/n",
    "refraction-slab": "光は平行なガラスブロックを通っても向きは変わらず、横に d ずれるだけ。ガラスが厚く入射角が大きいほど、大きくずれる",
    "optical-instruments": "望遠鏡の角倍率 M = fₒ / fₑ：対物レンズの焦点距離が長く、接眼レンズの焦点距離が短いほど大きく見える",
    "kirchhoff": "節点に流れこむ電流は、流れ出る電流に等しい：I₁ = I₂ + I₃",
    "meter-loading": "電圧計の内部抵抗は無限大ではないので、並列につなぐと電流が流れこみ、読みは実際の電圧より小さくなる",
    "electrostatic-shield": "金属のかごの外側に誘導された電荷が外の電場をさえぎる：かごの中の電場は 0 で、殻の厚さには関係しない",
    "ampere-force": "F = BIL sinθ：導線が磁場と平行なら力を受けず、垂直なら力は最大",
    "motional-emf": "導体棒が磁力線を横切ると誘導起電力 ε = BLv が生じる。速く押すほど電球は明るい",
    "coil-torque": "コイルの 2 辺は大きさが同じで向きが逆の力を受け、偶力になる。力のモーメント τ ∝ I sinθ",
    "blackbody": "温度が高いほどスペクトルのピークは短い波長へ移り（λmax·T = 2.898×10⁻³ m·K）、色は赤から白、さらに青へ変わる"
  };

  for (const [id, cfg] of Object.entries(T)) {
    PL.register(id, { build(root) {
      let airColumn;
      const api=PL.bench.instrument(root, id, cfg, {
        draw: SC[id], caption: CAP[id],
        handles: GR[id], attach: id==="air-column-resonance" ? (st,B)=>{airColumn={st,B};}:GRIPS[id],
        input: id==="air-column-resonance" ? ()=>{airColumn.st.tuned=false;} : null,
        section: "実験の条件", ratio: 0.58, width: 860, minH: { 'blackbody':390, 'ampere-force':357, 'coil-torque':367, 'motional-emf':350, 'sound-intensity':310, 'refraction-slab':315, 'meter-loading':314, 'kirchhoff':323, 'electrostatic-shield':310 }[id] || 286,
        digits: p => p[4] === "" ? 2 : 1, places: v => v < 1 ? 3 : 2
      });
      if(airColumn) api.teacherFrame=()=>{
        // Locate the first maximum to the instrument's own resolution.
        // λ/4 remains a prediction and is not rounded to this mark.
        const {a,b,loop,once,render}=airColumn.B;
        const step=Number(a.el.step), start=Number(a.el.min);
        const first=34300/(4*b.get());
        a.set(start+step*Math.round((first-start)/step));
        airColumn.st.tuned=true;
        once.reset(); loop.reset(); render();
      };
      return api;
    } });
  }
})();
