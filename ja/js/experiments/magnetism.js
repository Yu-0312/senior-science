/* 模組十一 · 磁場與電磁感應 */
(function () {
  "use strict";
  const PL = window.PhysicsLab, D = PL.draw, TAU = PL.TAU;
  const MC = () => PL.col("m-color", "#9575cd");
  const NP = "#ff6b6b", SP = "#5aa2ff";
  // 相對拖曳：電源旋鈕、線圈匝數這類「位置不等於數值」的東西，拖多少就加減多少（horiz 為左右拖）；
  // 也接受步進器（沒有 el 的 set/get 介面），那時改用 onDrag 直接 set
  const relGrip = (s, k, label, horiz) => {
    let st = null;
    const val = (x, y) => { if (!st) st = { x, y, v: s.get() }; return st.v + (horiz ? x - st.x : st.y - y) * k; };
    const o = { label, onGrab: () => { st = null; }, onRelease: () => { st = null; } };
    if (s.el && s.el.type === "range") { o.slider = s; o.toValue = val; } else o.onDrag = (x, y) => s.set(val(x, y));
    return o;
  };

  /* 載流導線的磁場 */
  PL.register("current-field", { build(root) {
    const L = PL.ui.layout(root, { chrome: "quiet" });
    const cv = PL.canvas.create(L.canvasWrap,.66,undefined,{minH:376});
    let t = 0;
    const sI = PL.ui.slider(L.controls, { label: "電流 I", min: 1, max: 10, step: 0.5, value: 5, unit: "A", digits: 1 });
    const sR = PL.ui.slider(L.controls, { label: "方位磁針と導線の距離 r", min: 1, max: 5, step: 0.1, value: 3, unit: "cm", digits: 1, onInput: () => draw() });
    const sDir = PL.ui.select(L.controls, { label: "電流の向き", value: "out", options: [{ value: "out", label: "紙面の手前向き ⊙" }, { value: "in", label: "紙面の奥向き ⊗" }] });
    PL.ui.note(L.controls, "右ねじの法則：右手の親指を電流の向きにすると、4 本の指の回る向きが磁場の向きです。B は電流に比例し、距離に反比例します。ここの方位磁針は導線の磁場だけを受け、地磁気は考えません。");
    const rB = PL.ui.readout(L.readouts, { label: "方位磁針の位置の磁場 B", unit: "μT" });
    const rE = PL.ui.readout(L.readouts, { label: "地磁気の水平成分（36 μT）の", unit: "倍" });
    // 第一個小羅盤可以拿起來繞著導線移動：走到哪，指針都沿該處的圓切線（右手定則）
    let ang = Math.PI / 4, cg = null;
    const grip = PL.ui.handle(cv, { label: "小さな方位磁針（導線のまわりのどこにでもドラッグ）",
      onDrag: (x, y) => { if (!cg) return; ang = Math.atan2(y - cg.cy, x - cg.cx); sR.set(Math.round(PL.clamp(Math.hypot(x - cg.cx, y - cg.cy) / cg.cm, 1, 5) * 10) / 10); draw(); } });
    function draw() {
      const { ctx, W, H } = cv; cv.clear(); D.bg(cv);
      const cx = W / 2, cy = H / 2, out = sDir.get() === "out", ccw = out ? -1 : 1, I = sI.get();
      // Canvas y increases downwards. For ⊙, B at the right points up (decreasing angle).
      const AP = PL.apparatus;
      /* 奧斯特實驗（俯視）：直導線垂直穿過一塊硬紙板，紙板上的鐵粉排成同心圓，小羅盤沿圓切線指向 */
      AP.deskTop(ctx, 0, 0, W, H);
      const compact=W<599;
      const card=compact?Math.min(W*.436,H*.5-45):Math.min(W,H)*.46, cm = (card - 14) / 5.2;      // 畫面上 1 cm 是幾個像素
      ctx.fillStyle = "rgba(0,0,0,0.2)"; ctx.fillRect(cx - card + 4, cy - card + 5, card * 2, card * 2);
      ctx.fillStyle = PL.theme.isLight() ? "#f3f0e6" : "#d8d3c4"; ctx.fillRect(cx - card, cy - card, card * 2, card * 2);
      PL.theme.note(ctx, "#ece8dc", cx - card, cy - card, card * 2, card * 2);
      // 鐵粉：沿切線排的短線，離導線越近越密、越整齊
      {
        let sd = 91;
        const rnd = () => { sd = (sd * 1664525 + 1013904223) | 0; return ((sd >>> 8) & 0xffffff) / 0xffffff; };
        ctx.save(); ctx.beginPath(); ctx.rect(cx - card, cy - card, card * 2, card * 2); ctx.clip();
        ctx.strokeStyle = "rgba(50,50,56,0.55)"; ctx.lineWidth = 1;
        for (let i = 0; i < 900; i++) {
          const rr = 18 + Math.pow(rnd(), 0.8) * card * 1.35, a = rnd() * TAU;
          const keep = Math.min(1, (I / 5) * 1.4 * cm / rr);
          if (rnd() > keep) continue;
          const px = cx + rr * Math.cos(a), py = cy + rr * Math.sin(a), ta = a + Math.PI / 2 + (rnd() - 0.5) * 0.25;
          ctx.beginPath(); ctx.moveTo(px - Math.cos(ta) * 2.5, py - Math.sin(ta) * 2.5); ctx.lineTo(px + Math.cos(ta) * 2.5, py + Math.sin(ta) * 2.5); ctx.stroke();
        }
        ctx.restore();
      }
      // The radial line ends at the actual movable compass. Its angle is independent of B.
      D.line(ctx, cx, cy, cx + sR.get() * cm * Math.cos(ang), cy + sR.get() * cm * Math.sin(ang), "#7a5440", 1.3, [4, 3]);
      const edge = (W - 2 * card) / 2;
      if(compact) {
        const style={color:PL.col("text"),size:12,weight:"700",align:"center"};
        D.text(ctx,(out?"⊙ ":"⊗ ")+PL.fmt(I,1)+" A   "+(out?"紙面の手前へ":"紙面の奥へ"),W*.264,cy-card-15,{...style,maxWidth:W*.47});
        D.text(ctx,"B ∝ I / r",W*.765,cy-card-15,style);
        D.text(ctx,"r = "+PL.fmt(sR.get(),1)+" cm     B = "+PL.fmt(20*I/sR.get(),2)+" μT",W/2,cy+card+28,style);
      } else {
        D.text(ctx, (out ? "⊙ " : "⊗ ") + PL.fmt(I, 1) + " A", edge * .5, cy - 17, { color: PL.col("text"), align: "center", weight: "700", size: 13 });
        D.text(ctx, out ? "紙面の手前へ" : "紙面の奥へ", edge * .5, cy + 3, { color: PL.col("text"), align: "center", size: 12 });
        D.text(ctx, "B ∝ I / r", W - edge * .5, cy - 17, { color: PL.col("text"), align: "center", weight: "700", size: 13 });
        D.text(ctx, PL.fmt(sR.get(), 1) + " cm", W - edge * .5, cy + 3, { color: PL.col("text"), align: "center", size: 12 });
      }
      // 導線截面
      D.disc(ctx, cx, cy, 12, { fill: MC(), glow: MC(), glowSize: 12 });
      if (out) D.disc(ctx, cx, cy, 4, { fill: "#fff" });
      else { D.line(ctx, cx - 6, cy - 6, cx + 6, cy + 6, "#fff", 2); D.line(ctx, cx - 6, cy + 6, cx + 6, cy - 6, "#fff", 2); }
      // 場圈
      /* B ∝ I/r，濃淡及箭長同步。 */
      for (let ri = 1; ri <= 5; ri++) {
        const R = ri * cm;                             // 一圈差 1 cm
        const B = (I / 5) * 0.6 / ri;                  // 只決定濃淡和箭頭長度
        D.text(ctx, ri + " cm", cx + 3, cy - R - 3, { color: "#4a4458", size: 9.5 });
        D.ring(ctx, cx, cy, R, "rgba(149,117,205," + PL.fmt(Math.min(0.75, 0.12 + B * 0.42), 3) + ")",
          Math.min(3.2, 0.8 + B * 1.5));
        const a = ccw * (t * 0.6) + ri;
        const ax = cx + R * Math.cos(a), ay = cy + R * Math.sin(a), ta = a + ccw * Math.PI / 2;
        const len = Math.min(14, 3 + B * 7);
        D.arrow(ctx, ax - Math.cos(ta) * len, ay - Math.sin(ta) * len,
          ax + Math.cos(ta) * len, ay + Math.sin(ta) * len, { color: MC(), width: 1.6, head: 6 });
      }
      // 三個小羅盤固定在 3 cm 那一圈，另一個由滑桿或手決定位置：N 極沿磁場方向（逆時針或順時針）
      [1,2,3,0].forEach(k => {
        const a = k ? k * Math.PI / 2 + Math.PI / 4 : ang, R = (k ? 3 : sR.get()) * cm;
        const x=cx+R*Math.cos(a), y=cy+R*Math.sin(a);
        // 活動羅盤經過固定參照點時，先收起底下那枚，避免兩根磁針看成一支。
        if(k && Math.hypot(x-cx-sR.get()*cm*Math.cos(ang),y-cy-sR.get()*cm*Math.sin(ang))<Math.min(33,cm))return;
        if(!k) D.ring(ctx,x,y,Math.min(20,cm*.57)+3,PL.col("accent-2"),1.6,[4,3]);
        AP.compass(ctx,x,y,Math.min(k?14:18,cm*(k?.44:.55)),a+ccw*Math.PI/2);
      });
      cg = { cx, cy, cm }; grip.place(cx + sR.get() * cm * Math.cos(ang), cy + sR.get() * cm * Math.sin(ang));
      const B = 20 * I / sR.get();                     // μ₀I/2πr，I 用 A、r 用 cm，結果是 μT
      rB.set(B, 1); rE.set(B / 36, 2);
      cv.state = { ang, t, out };
    }
    const anim = PL.loop(dt => { if (dt) t += dt * sI.get(); draw(); });
    cv.onResize(draw); anim.start();
    return { stop() { anim.stop(); cv.destroy(); }, rerender: draw };
  }});

  /* 勞侖茲力。B 入紙面時正電荷逆時針。 */
  PL.register("lorentz", { build(root) {
    const L = PL.ui.layout(root, { chrome: "quiet" });
    const cv = PL.canvas.create(L.canvasWrap, 0.66, undefined, { minH: 356 });
    let ang = 0;
    // 電子 m/e = 5.686×10⁻¹² kg/C：v 用 10⁶ m/s、B 用 mT 時，r(cm) = 0.5686·v/B，T(ns) = 35.72/B。
    // 球管半徑 8 cm；粒子槍在球心下方 0.55 倍半徑處
    const K = 0.5686, RB_CM = 8, GUN = 0.55, RIN = 0.96, RMAX = RB_CM * (RIN + GUN) / 2;
    PL.ui.section(L.controls, "粒子と磁場");
    const sV = PL.ui.slider(L.controls, { label: "速さ v", min: 2, max: 16, step: 1, value: 8, unit: "×10⁶ m/s", digits: 0 });
    const sB = PL.ui.slider(L.controls, { label: "磁場 B", min: 0.5, max: 3, step: 0.1, value: 1.5, unit: "mT", digits: 1 });
    const sQ = PL.ui.select(L.controls, { label: "電荷", value: "neg", options: [{ value: "neg", label: "負の電荷 −（電子線）" }, { value: "pos", label: "正の電荷 +（陽電子）" }], onChange: () => ang = 0 });
    PL.ui.note(L.controls, "磁気力はいつも速度に垂直なので、荷電粒子は等速円運動をします。半径は r = mv/qB です。B が画面の奥向きのとき、正電荷は反時計回り、負電荷は時計回りに回ります。v が大きすぎるか B が小さすぎると、円が大きくなってガラスの壁に当たります。");
    const rR = PL.ui.readout(L.readouts, { label: "回転半径 r", unit: "cm" });
    const rT = PL.ui.readout(L.readouts, { label: "周期 T", unit: "ns" });
    // 右側兩台電源的旋鈕上下拖：線圈電流 → B、加速電壓 → v（畫面太窄沒畫電源時就不提供）
    const gB = PL.ui.handle(cv, relGrip(sB, 0.02, "コイルの電流のつまみ（上下に引いて B を変える）"));
    const gV = PL.ui.handle(cv, relGrip(sV, 0.11, "加速電圧のつまみ（上下に引いて v を変える）"));
    const cc = PL.ui.chart(PL.ui.charts(root), { title: "回転半径 r と速さ v", cap: "r = mv/qB：磁場が一定なら半径は速さに比例します（原点を通る直線）。磁場が強いほど傾きは小さくなります。点線は球形の管に入る最大の半径です。" });
    function draw() {
      const { ctx, W, H } = cv; cv.clear(); D.bg(cv);
      const AP = PL.apparatus, Lt = PL.theme.isLight();
      const v = sV.get(), B = sB.get(), pos = sQ.get() === "pos", dir = pos ? 1 : -1;
      // 旋鈕位置（0–1）；線圈電流：130 匝、半徑 15 cm 的亥姆霍茲線圈每 1 A 約 0.78 mT；加速電壓 U = mv²/2e
      const nv = (v - 2) / 14, nB = (B - 0.5) / 2.5, I = B / 0.78, U = 2.843 * v * v;
      const benchY = Math.round(H * 0.88);
      AP.labRoom(ctx, W, H, benchY, {});
      const slim=W<565,Rb=Math.min(W*.19,benchY*.29,(benchY-58)/2.76),bx=W*(slim?.301:.386),by=(slim?45:34)+Rb*1.38;
      const Rc = Rb * 1.3, tw = Rb * 0.16, ro = Rc + tw / 2, ri = Rc - tw / 2;
      const ox = Rb * 0.1, oy = -Rb * 0.07;                 // 後線圈的透視位移
      const coil = (cx, cy, back) => {
        ctx.save();
        const g = ctx.createRadialGradient(cx - ro * 0.3, cy - ro * 0.35, ri * 0.5, cx, cy, ro);
        if (back) { g.addColorStop(0, "rgb(130,80,40)"); g.addColorStop(1, "rgb(82,46,22)"); }
        else { g.addColorStop(0, "rgb(226,156,88)"); g.addColorStop(0.7, "rgb(186,112,52)"); g.addColorStop(1, "rgb(126,72,32)"); }
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(cx, cy, ro, 0, TAU); ctx.arc(cx, cy, ri, 0, TAU, true); ctx.fill();
        ctx.strokeStyle = back ? "rgba(36,18,8,0.35)" : "rgba(92,50,18,0.45)"; ctx.lineWidth = 1;
        for (let k = 1; k < 6; k++) { ctx.beginPath(); ctx.arc(cx, cy, ri + tw * k / 6, 0, TAU); ctx.stroke(); }
        ctx.strokeStyle = "rgba(24,14,6,0.65)"; ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.arc(cx, cy, ro, 0, TAU); ctx.stroke();
        ctx.beginPath(); ctx.arc(cx, cy, ri, 0, TAU); ctx.stroke();
        if (!back) { ctx.strokeStyle = "rgba(255,228,184,0.4)"; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(cx, cy, Rc, Math.PI * 1.05, Math.PI * 1.45); ctx.stroke(); }
        ctx.restore();
      };
      const legs = (cx, cy, back) => {
        ctx.save(); ctx.lineCap = "round";
        [0.3, 0.7].forEach(f => {
          const a = Math.PI * f;
          ctx.strokeStyle = back ? "rgb(62,66,74)" : "rgb(104,110,122)"; ctx.lineWidth = back ? 6 : 7;
          ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * ro * 0.96, cy + Math.sin(a) * ro * 0.96);
          ctx.lineTo(cx + Math.cos(a) * ro * 1.1, benchY - 8); ctx.stroke();
        });
        ctx.restore();
      };
      // 後線圈、底座
      legs(bx + ox, by + oy, true); coil(bx + ox, by + oy, true);
      AP.contactShadow(ctx, bx, benchY + 2, ro * 1.2);
      AP.steel(ctx, bx - ro * 1.22, benchY - 10, ro * 2.44, 10, -10);
      // 球管燈座：球底伸出玻璃頸，插在黑色電木座上
      AP.rrPath(ctx, bx - Rb * 0.2, by + Rb + 8, Rb * 0.4, benchY - 10 - (by + Rb + 8), 3);
      ctx.fillStyle = "rgb(38,38,44)"; ctx.fill(); ctx.strokeStyle = "rgba(0,0,0,0.6)"; ctx.lineWidth = 1; ctx.stroke();
      ctx.fillStyle = "rgba(200,220,236,0.35)"; ctx.fillRect(bx - 7, by + Rb * 0.9, 14, Rb * 0.1 + 10);
      // 玻璃球：實驗在暗室裡做，球內偏暗，發光的粒子束才看得清楚
      const Rin = Rb * RIN;
      const gi = ctx.createRadialGradient(bx - Rb * 0.25, by - Rb * 0.3, Rb * 0.1, bx, by, Rb);
      gi.addColorStop(0, Lt ? "rgba(54,66,86,0.9)" : "rgba(24,32,46,0.94)");
      gi.addColorStop(1, Lt ? "rgba(26,34,48,0.94)" : "rgba(8,12,20,0.96)");
      ctx.fillStyle = gi; ctx.beginPath(); ctx.arc(bx, by, Rb, 0, TAU); ctx.fill();
      PL.theme.note(ctx, "rgb(30,38,52)", bx - Rb, by - Rb, Rb * 2, Rb * 2);
      // B 穿入畫面：叉叉越密代表磁場越強
      const bN = nB, sp = Math.max(10, Math.round(Rb * (0.36 - bN * 0.17)));
      ctx.save(); ctx.beginPath(); ctx.arc(bx, by, Rin, 0, TAU); ctx.clip();
      ctx.strokeStyle = "rgba(200,214,236," + PL.fmt(0.16 + bN * 0.24, 2) + ")"; ctx.lineWidth = 1;
      ctx.beginPath();
      for (let x = bx - Rb + sp / 2; x < bx + Rb; x += sp) for (let y = by - Rb + sp / 2; y < by + Rb; y += sp) { ctx.moveTo(x - 3, y - 3); ctx.lineTo(x + 3, y + 3); ctx.moveTo(x - 3, y + 3); ctx.lineTo(x + 3, y - 3); }
      ctx.stroke(); ctx.restore();
      // 粒子槍：從球底伸上來的電極筒，槍口朝發射方向
      const gx = bx, gy = by + GUN * Rb;
      ctx.fillStyle = "rgb(118,126,138)"; ctx.fillRect(gx - 3, gy + 5, 6, by + Rin - gy - 5);
      D.rect(ctx, gx - 11, gy - 6, 22, 12, { fill: "rgb(152,160,174)", stroke: "rgba(20,24,30,0.7)", r: 3 });
      D.rect(ctx, gx + dir * 9 - 3, gy - 3.5, 6, 7, { fill: "rgb(84,90,102)" });
      D.disc(ctx, gx - dir * 5, gy, 2.2, { fill: "#ffb070", glow: "#ff9040", glowSize: 8 });
      D.text(ctx, "粒子銃", gx, gy + 22, { color: "rgba(214,224,240,0.85)", size: 10, align: "center" });
      // 軌跡：以槍口為起點的圓，圓心在槍口正上方 r 處
      const rcm = K * v / B, rp = rcm * Rb / RB_CM, cx0 = gx, cy0 = gy - rp;
      const P = th => ({ x: cx0 + dir * rp * Math.sin(th), y: cy0 + rp * Math.cos(th) });
      // 直接求迴旋圓和管壁的第一個交點，避免小磁場時每隔 2° 採樣落到玻璃外。
      const offset=rp-GUN*Rb;
      const thEnd=rcm<=RMAX?TAU:Math.acos(PL.clamp((rp*rp+offset*offset-Rin*Rin)/(2*rp*offset),-1,1));
      const beam = pos ? "255,150,205" : "120,255,215";
      ctx.save(); ctx.beginPath(); ctx.arc(bx, by, Rin, 0, TAU); ctx.clip(); ctx.lineCap = "round";
      [[11, 0.1], [5, 0.22], [2.2, 0.92]].forEach(s => {
        ctx.strokeStyle = "rgba(" + beam + "," + s[1] + ")"; ctx.lineWidth = s[0];
        ctx.beginPath(); ctx.arc(cx0, cy0, rp, Math.PI / 2, Math.PI / 2 - dir * thEnd, pos); ctx.stroke();
      });
      ctx.restore();
      if (thEnd < TAU) {
        const hp = P(thEnd);
        D.disc(ctx, hp.x, hp.y, 5, { fill: "#fff0b0", glow: "rgb(" + beam + ")", glowSize: 16 });
        D.text(ctx, "ガラスの壁に当たった", hp.x + (bx - hp.x) * 0.3, hp.y + (by - hp.y) * 0.3 + 16, { color: "#ffe08a", size: 11, align: "center", weight: "700" });
      } else {
        D.disc(ctx, cx0, cy0, 2.2, { fill: "rgba(230,236,248,0.85)" });
      }
      // 粒子本身與 v、F 箭頭
      const thp = ang % thEnd, p = P(thp), al = PL.clamp(rp * 0.8, 14, 34);
      if (thEnd >= TAU && rp > 14) {
        D.line(ctx, cx0, cy0, cx0, cy0 - rp, "rgba(230,236,248,0.5)", 1, [3, 3]);
        D.text(ctx, "r", cx0 + 5, cy0 - rp / 2 + 4, { color: "rgba(230,236,248,0.9)", size: 11, weight: "700" });
      }
      D.disc(ctx, p.x, p.y, 6, { fill: pos ? NP : SP, glow: pos ? NP : SP, glowSize: 10 });
      const sideOn = Math.abs(Math.cos(thp)) < 0.25;
      D.arrow(ctx, p.x, p.y, p.x + dir * Math.cos(thp) * al, p.y - Math.sin(thp) * al, { color: "#fff", width: 2, label: "v", lx: sideOn ? (p.x < cx0 ? -11 : 5) : undefined });
      D.arrow(ctx, p.x, p.y, p.x + (cx0 - p.x) / rp * al * 0.85, p.y + (cy0 - p.y) / rp * al * 0.85, { color: "#ffc766", width: 2, label: "F", ly: sideOn ? 13 : undefined });
      // 玻璃的邊緣與反光
      ctx.save();
      ctx.strokeStyle = "rgba(214,232,246,0.6)"; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(bx, by, Rb, 0, TAU); ctx.stroke();
      ctx.strokeStyle = "rgba(255,255,255,0.3)"; ctx.lineWidth = 3; ctx.lineCap = "round";
      ctx.beginPath(); ctx.arc(bx, by, Rb * 0.9, Math.PI * 1.12, Math.PI * 1.4); ctx.stroke();
      ctx.fillStyle = "rgba(255,255,255,0.13)"; ctx.beginPath(); ctx.ellipse(bx - Rb * 0.42, by - Rb * 0.52, Rb * 0.2, Rb * 0.09, -0.6, 0, TAU); ctx.fill();
      ctx.restore();
      // 前線圈（蓋在最上面）與順時針的線圈電流（直接畫，不走主題墨色，銅色底上才看得清楚）
      legs(bx, by, false); coil(bx, by, false);
      ctx.save(); ctx.fillStyle = "#fff4cc"; ctx.strokeStyle = "rgba(60,30,8,0.8)"; ctx.lineWidth = 1;
      [0.15, 0.65, 1.15, 1.65].forEach(f => {
        const a = Math.PI * f, x = bx + Math.cos(a) * Rc, y = by + Math.sin(a) * Rc, tx = -Math.sin(a), ty = Math.cos(a), nx = Math.cos(a), ny = Math.sin(a), hl = tw * 0.42;
        ctx.beginPath(); ctx.moveTo(x + tx * hl * 1.3, y + ty * hl * 1.3); ctx.lineTo(x - tx * hl + nx * hl, y - ty * hl + ny * hl); ctx.lineTo(x - tx * hl - nx * hl, y - ty * hl - ny * hl); ctx.closePath(); ctx.fill(); ctx.stroke();
      });
      ctx.restore();
      D.text(ctx, "コイルの電流が時計回り ⇒ 管の中の B は画面の奥向き ⊗", 16, 20, { color: PL.col("text-dim"), size: 11, weight: "700" });
      // 右側兩台電源：加速電壓（決定 v）與線圈電流（決定 B）
      const px0=bx+ro+(slim?11:24),sw=Math.min(154,W-17-px0);
      const roomy = !slim && W-px0>236 && benchY>303;
      if (roomy) {
        const cw = W - px0 - 16;
        AP.infoCard(ctx, px0, 40, cw, 62);
        D.text(ctx, "球形の管には低い圧力の気体が入っている：", px0 + 10, 60, { color: PL.col("text"), size: 11, weight: "700" });
        D.text(ctx, "粒子が気体の分子にぶつかると光るので、", px0 + 10, 76, { color: PL.col("text-dim"), size: 10.5 });
        D.text(ctx, "円の軌道全体が見える。", px0 + 10, 91, { color: PL.col("text-dim"), size: 10.5 });
      }
      const settingsY=roomy?126:61;
      // 線圈電流與磁場強度是不同的量，兩台電源的數字不能直接當作 B、v。
      D.text(ctx, "B = " + PL.fmt(B, 1) + " mT", px0, settingsY, { color: PL.col("text"), size: 12, weight: "700" });
      D.text(ctx, "U ≈ " + Math.round(U) + " V", px0, settingsY + 18, { color: PL.col("text"), size: 12, weight: "700" });
      if(slim) {
        const style={size:11.5,color:PL.col("text-dim"),weight:"700",maxWidth:sw};
        D.text(ctx,"v = "+PL.fmt(v,0)+" ×10⁶ m/s",px0,settingsY+38,style);
        D.text(ctx,"r = "+PL.fmt(rcm,2)+" cm",px0,settingsY+57,style);
        D.text(ctx,pos?"q = +e":"q = −e",px0,settingsY+76,{...style,color:pos?PL.col("danger"):PL.col("accent-2")});
        D.text(ctx,"v ⟂ F",px0,settingsY+95,style);
      }
      if (sw >= 84) { gB.place(px0 + sw - 18.5, benchY - 89); gV.place(px0 + sw - 18.5, benchY - 35); } else { gB.hide(); gV.hide(); }
      if (sw >= 84) {
        const top = AP.powerSupply(ctx, px0, benchY - 108, sw, 50, "I " + PL.fmt(I, 2) + "A", { label: "コイルの電流", knob: nB, color: "rgb(130,230,255)" });
        const low = AP.powerSupply(ctx, px0, benchY - 54, sw, 50, "U " + Math.round(U) + "V", { label: "加速電圧", knob: nv });
        // 導線從機身右側繞出去，不壓住面板上的字
        const ex = px0 + sw + 8, upY = benchY - (roomy ? 120 : 135);
        AP.cable(ctx, [top.red, { x: ex, y: top.red.y }, { x: ex, y: upY }, { x: px0 - 8, y: upY }, { x: bx + ro * 0.8, y: by + ro * 0.62 }], "rgb(186,54,48)", 2.4, 4);
        AP.cable(ctx, [top.black, { x: ex + 5, y: top.black.y }, { x: ex + 5, y: upY - 6 }, { x: px0 - 15, y: upY - 6 }, { x: bx + ro * 0.72, y: by + ro * 0.72 }], "rgb(40,44,52)", 2.4, 4);
        AP.cable(ctx, [low.red, { x: ex, y: low.red.y }, { x: ex, y: benchY + 5 }, { x: bx + Rb * 0.32, y: benchY + 5 }, { x: bx + Rb * 0.2, y: benchY - 30 }], "rgb(186,54,48)", 2.4, 2);
        AP.cable(ctx, [low.black, { x: ex + 5, y: low.black.y }, { x: ex + 5, y: benchY + 9 }, { x: bx + Rb * 0.36, y: benchY + 9 }, { x: bx + Rb * 0.2, y: benchY - 18 }], "rgb(40,44,52)", 2.4, 2);
      }
      rR.set(rcm, 2); rT.set(35.72 / B, 1);
      cv.state = { v, B, nv, nB, pos, dir, r: rcm, th: thp, thEnd, I, U };
      // r–v 圖
      cc.clear();
      const gg = PL.graph(cc, { x: 36, y: 14, w: cc.W - 48, h: cc.H - 34 }, { x0: 0, x1: 16, y0: 0, y1: PL.clamp(K * 16 / B * 1.1, RMAX * 1.25, 20) });
      gg.frame({ xlabel: "v (×10⁶ m/s)", ylabel: "r (cm)" }); gg.grid(8, 4);
      gg.hline(RMAX, { color: PL.col("text-faint"), dash: [4, 4], width: 1 });
      gg.label(0.4, RMAX, "管の壁", { color: PL.col("text-faint"), size: 10, dy: -5 });
      gg.fn(vv => K * vv / B, { color: MC(), width: 2.2 });
      gg.dot(v, rcm, { color: PL.col("accent-2"), glow: PL.col("accent-2") });
    }
    const anim = PL.loop(dt => { if (dt) ang += sB.get() * dt * 1.8; draw(); });
    cv.onResize(draw); cc.onResize(draw); anim.start();
    return {
      // 同看轉過四分之一圈的瞬間，向心力、速度與發射口分開。
      teacherFrame() { ang = Math.PI / 2; draw(); },
      stop() { anim.stop(); cv.destroy(); cc.destroy(); }, rerender: draw
    };
  }});

  /* 電磁感應（法拉第定律） */

  PL.register("induction", { build(root) {
    const L = PL.ui.layout(root, { controls: "bottom", chrome: "quiet" });
    const cv = PL.canvas.create(L.canvasWrap, 0.56,860,{minH:322});

    let x = -0.6, v = 0, t = 0, mode = "manual", auto = 1;
    let history = [];

    PL.ui.section(L.controls, "磁石");

    const sPos = PL.ui.slider(L.controls, { label: "磁石の位置", min: -15, max: 15, step: 0.1, value: -6, unit: "cm", digits: 1,
      // 只在暫停時直接搬磁鐵；播放中交給迴圈由位置差算速度（舊版播放中也直接設 x，速度永遠是 0、拉滑桿不會感應）
      onInput: v => { if (mode === "manual" && !anim.running) { x = v / 10; stopMagnet(); } } });
    const sStrength = PL.ui.slider(L.controls, { label: "磁石の強さ（磁極の位置）", min: 0.08, max: 0.5, step: 0.02, value: 0.24, unit: "T", digits: 2 });
    const sTurns = PL.ui.stepper(L.controls, { label: "コイルの巻き数 N", value: 20, min: 5, max: 60, step: 5 });

    PL.ui.section(L.controls, "動かし方");
    const chips = PL.ui.chipGroup(L.controls, {
      value: "manual", mode: "動かし方",
      options: [
        { value: "manual", label: "自分でスライダーを動かす" },
        { value: "slow", label: "自動・ゆっくり" },
        { value: "fast", label: "自動・速く" }
      ],
      onChange: v2 => {
        mode = v2; sPos.show(v2 === "manual");      // 自動推動時這根滑桿沒有作用，收起來
        auto = v2 === "fast" ? 1.6 : 0.55;
        stopMagnet();
        if (v2 !== "manual") { x = -1.5; history = []; t = 0; }
      }
    });

    PL.ui.note(L.controls,
      "磁石をゆっくりコイルのまん中まで押しこんで止めます。このとき磁束は最大ですが、針は 0 にもどります。" +
      "起電力を生むのは磁束の変化で、磁束そのものではありません。" +
      "次に「自動・ゆっくり」と「自動・速く」を比べます。磁束の最大値はまったく同じなのに、起電力は大きく違います。");

    const rFlux = PL.ui.readout(L.readouts, { label: "磁束 Φ（1 巻き）", unit: "mWb" });
    const rEmf = PL.ui.readout(L.readouts, { label: "誘導起電力 ε", unit: "mV" });
    const rDir = PL.ui.readout(L.readouts, { label: "電流の向き" });
    const rSpeed = PL.ui.readout(L.readouts, { label: "磁石の速さ", unit: "cm/s" });
    /* 手拖磁鐵轉手動模式，以位置差分更新速度。 */
    // 相對拖曳：一按下磁鐵不會跳到游標處（那一跳會被算成極快的推動、檢流計亂甩）
    let ig = null, ist = null;
    const grip = PL.ui.handle(cv, { slider: sPos, label: "磁石（左右に引いてコイルに出し入れする）",
      toValue: px => { if (!ist) ist = { px, v: sPos.get() }; return ist.v + (px - ist.px) / ig.scale * 10; },
      onGrab: () => { ist = null; if (mode !== "manual") { mode = "manual"; chips.set("manual"); sPos.show(true); sPos.set(x * 10); } if (!anim.running) anim.start(); } });

    const charts = PL.el("div", "sim-charts", root);
    const w1 = PL.el("div", "sim-chart", charts);
    PL.el("div", "chart-title", w1).textContent = "磁束 Φ と誘導起電力 ε";
    const cvG = PL.canvas.create(w1, 0.62);
    PL.el("div", "cap", w1).textContent =
      "ε = −N·dΦ/dt。縦の破線にそって下を見ると、Φ が最大のとき、ε はちょうど 0 を通ります。山の頂上では傾きが 0 なので、最大のところに起電力はありません。";

    /* 截面 5 cm²，以高斯函數近似磁通，線圈中心最大，兩側衰減。 */
    function flux(pos) {
      return 0.5 * sStrength.get() * Math.exp(-Math.pow(pos / 0.42, 2));
    }
    /* ε = −N dΦ/dt = −N (dΦ/dx)(dx/dt)，dΦ/dx 用中央差分；Φ 是 mWb，算出來就是 mV */
    function emf(pos, speed) {
      const dPhidx = (flux(pos + 0.005) - flux(pos - 0.005)) / 0.01;
      return -sTurns.get() * dPhidx * speed;
    }
    function stopMagnet() { v = 0; }
    const FULL = 15;                                 // 檢流計滿刻度 15 mV

    function scene() {
      const { ctx, W, H } = cv;
      cv.clear(); D.bg(cv);
      const m = MC();
      const cx=W*.46,cy=H*.437;
      const scale = W * 0.24;                       // 位置 1.0 對應的像素

      // 線圈：一圈一圈畫出來，匝數改變看得見
      const turns = Math.min(18, Math.round(sTurns.get() / 3));
      const coilW=Math.min(160,Math.max(96,W*.159)),coilH=Math.min(121,H*.256);
      const AP = PL.apparatus;
      const benchY = cy + coilH / 2 + 54;
      AP.benchTop(ctx, W, H, benchY);
      // 線軸的兩片端板立在桌上，銅線繞在中間
      AP.steel(ctx, cx - coilW / 2 - 7, cy - coilH / 2 - 8, 6, benchY - (cy - coilH / 2 - 8), -12);
      AP.steel(ctx, cx + coilW / 2 + 1, cy - coilH / 2 - 8, 6, benchY - (cy - coilH / 2 - 8), -12);
      for (let i = 0; i < turns; i += 1) {
        const off = (i - (turns - 1) / 2) * (coilW / Math.max(1, turns));
        ctx.save();
        // 銅線有亮暗面，一圈一圈才看得出是繞上去的線而不是畫的橢圓
        const cg = ctx.createLinearGradient(cx + off - 9, 0, cx + off + 9, 0);
        cg.addColorStop(0, "rgb(140,86,40)");
        cg.addColorStop(0.35, "rgb(226,164,92)");
        cg.addColorStop(1, "rgb(150,94,44)");
        ctx.strokeStyle = cg; ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(cx + off, cy, 9, coilH / 2, 0, 0, TAU);
        ctx.stroke();
        ctx.restore();
      }
      D.text(ctx, "N = " + sTurns.get() + " 回巻き", cx, cy + coilH / 2 + 35,
        { color: "#c98a4b", size: 11, align: "center", weight: "700" });

      // 磁鐵：南北極用顏色與字標示
      const mx = cx + x * scale;
      ig = { cx, scale }; grip.place(mx, cy);

      const strength = sStrength.get() * 5;
      const magW = 24 + strength * 8, magH = 18 + strength * 6;
      // 磁力線：強度越大畫得越多
      const lines = Math.round(2 + strength * 2);
      for (let i = 1; i <= lines; i += 1) {
        // 外部場線由 N 極出發，繞過磁棒回到 S 極。兩端切線沿棒軸。
        const a = magW + 6 + i * 6, b = magH * .69 + i * 5;
        for (const side of [-1, 1]) {
          const y = cy + side * b;
          ctx.save(); ctx.strokeStyle = PL.col("accent-3"); ctx.lineWidth = 1.15; ctx.globalAlpha = .50;
          ctx.beginPath(); ctx.moveTo(mx - magW, cy);
          ctx.bezierCurveTo(mx - a, cy, mx - a * 1.4, y, mx, y);
          ctx.bezierCurveTo(mx + a * 1.4, y, mx + a, cy, mx + magW, cy); ctx.stroke(); ctx.restore();
          if (i === lines || i === 1) D.arrow(ctx, mx - 5, y, mx + 6, y, { color: PL.col("accent-3"), head: 4.5, width: 1 });
        }
      }
      ctx.save();
      const ng = ctx.createLinearGradient(0, cy - magH / 2, 0, cy + magH / 2);
      ng.addColorStop(0, "rgb(226,110,124)"); ng.addColorStop(0.4, "rgb(196,64,84)"); ng.addColorStop(1, "rgb(140,38,54)");
      ctx.fillStyle = ng; ctx.fillRect(mx - magW, cy - magH / 2, magW, magH);
      const sg = ctx.createLinearGradient(0, cy - magH / 2, 0, cy + magH / 2);
      sg.addColorStop(0, "rgb(118,152,206)"); sg.addColorStop(0.4, "rgb(66,102,158)"); sg.addColorStop(1, "rgb(38,62,104)");
      ctx.fillStyle = sg; ctx.fillRect(mx, cy - magH / 2, magW, magH);
      ctx.strokeStyle = "rgba(22,26,34,0.6)"; ctx.lineWidth = 1;
      ctx.strokeRect(mx - magW, cy - magH / 2, magW * 2, magH);
      ctx.restore();
      D.text(ctx, "N", mx - magW / 2, cy + 5, { color: "#fff", size: 13, align: "center", weight: "700" });
      D.text(ctx, "S", mx + magW / 2, cy + 5, { color: "#fff", size: 13, align: "center", weight: "700" });

      const phi = flux(x);
      const e = emf(x, v);

      // 導線與檢流計
      // 檢流計立在桌上：以前和線圈同高，磁鐵推到最右邊會躲到它後面；導線也改從線圈兩端貼著桌面走，不擋磁鐵的路
      const mr=Math.min(35,Math.max(25,W*.042)), gx = W * 0.83, gy = benchY - mr * 1.12 - 8, post = gy + mr * 1.12 + 5;
      AP.wire(ctx, [{ x: cx - coilW / 2 - 4, y: cy + coilH / 2 + 4 }, { x: cx - coilW / 2 - 4, y: benchY + 5 }, { x: gx + mr * 0.72, y: benchY + 5 }, { x: gx + mr * 0.72, y: post }], "rgb(58,96,168)", 2.6);
      AP.wire(ctx, [{ x: cx + coilW / 2 + 4, y: cy + coilH / 2 + 4 }, { x: cx + coilW / 2 + 4, y: benchY - 3 }, { x: gx - mr * 0.72, y: benchY - 3 }, { x: gx - mr * 0.72, y: post }], "rgb(186,54,48)", 2.6);
      // 指針：偏轉角正比於電動勢，方向就是電流方向；零在正中央
      AP.meter(ctx, gx, gy, mr, 0.5 + Math.max(-0.5, Math.min(0.5, e / FULL / 2)), "mV", { min: -FULL, max: FULL });
      D.text(ctx, "検流計 ±" + FULL + " mV", gx, 18, { color: PL.col("text-dim"), size: 10.5, align: "center" });
      D.text(ctx, "ε = " + PL.fmt(e, 2) + " mV", gx, 37, { color: PL.col(Math.abs(e) > FULL ? "danger" : "accent-2"), size: 12, align: "center", weight: "700" });
      // 磁通量顯示的是單匝的瞬時值，滿條固定為 0.25 mWb。
      const left=13,bar=Math.min(180,.28*W),rail=Math.min(H-39,benchY+24);
      D.text(ctx, "Φ = " + PL.fmt(phi, 3) + " mWb", left, 18, { color: PL.col("text"), size: 11.5, weight: "700" });
      D.rect(ctx, left, 26, bar, 6, { fill: PL.theme.pale(.25), r: 3 });
      if (phi > .0001) D.rect(ctx, left, 26, bar * phi / .25, 6, { fill: PL.col("accent-3"), r: 3 });
      AP.steel(ctx, cx - 1.5 * scale - 9, rail, 3 * scale + 18, 8, -8);
      for (let i = -15; i <= 15; i++) {
        const pos = cx + .1 * i * scale;
        D.line(ctx, pos, rail, pos, rail + (i % 5 ? 3 : 7), "#1a2739", i ? 1 : 2);
        if (!(i % 5)) D.text(ctx, String(i), pos, rail + 19, { color: "#fff8df", align: "center", size: 10 });
      }
      D.text(ctx,"cm",cx+1.5*scale+19,rail+19,{color:"#fff8df",size:11,weight:"700"});
      D.arrow(ctx, mx, rail - 11, mx, rail + 1, { color: "#ffd565", width: 2.7, head: 6 });
      if (Math.abs(v) > .02) D.arrow(ctx, mx, cy + magH * .55 + 8, mx + Math.sign(v) * Math.min(36, 14 + Math.abs(v) * 13), cy + magH * .55 + 8, { color: PL.col("warn"), width: 2.4, head: 7 });

      // 感應電流的方向：冷次定律
      if (Math.abs(e) > 0.02) {
        const dirText = e > 0 ? "時計回り（右から見て）" : "反時計回り（右から見て）";
        D.text(ctx, dirText, cx, Math.min(58, cy - coilH / 2 - 26),
          { color: PL.col("accent-2"), size: 11.5, align: "center", weight: "700" });
        // 線圈靠我們這一側的電流方向：由右看是順時針時往上流，逆時針時往下流（以前畫成沿著軸的水平箭頭，看不出繞哪一邊）
        const up = e > 0 ? -1 : 1;
        for (let i = 0; i < 3; i += 1) {
          const ax = cx - 26 + i * 30;
          D.arrow(ctx, ax, cy - up * 17, ax, cy + up * 17, { color: PL.col("accent-2"), width: 2.4, head: 8 });
        }
      } else {
        D.text(ctx, "電流なし", cx, Math.min(58, cy - coilH / 2 - 26),
          { color: PL.col("text-faint"), size: 11.5, align: "center" });
      }

      rFlux.set(phi, 3);
      rEmf.set(e, 2);
      rSpeed.set(Math.abs(v) * 10, 1);
      cv.state = { x, v, phi, e, t };
      rDir.set(Math.abs(e) <= 0.02 ? "なし" : (e > 0 ? "時計回り" : "反時計回り"));

      PL.ui.caption(cv, Math.abs(v) < 0.02 && Math.abs(x) < 0.15
        ? "磁石がコイルのまん中で止まっている：いま磁束は最大だが、変化していないので起電力は 0。"
        : Math.abs(v) < 0.02
          ? "磁石が止まっている：どこに置いても、どれだけ強い磁石でも、磁束が変わらなければ誘導起電力は生じない。"
          : "誘導起電力は磁束の変化の速さに比例し、磁束そのものには比例しない。向きはいつもその変化をさまたげる向き。");
    }

    /* 兩圖共用時間軸，Φ 極值時 ε 過零。 */
    function chart() {
      cvG.clear();
      const span = 6, x0 = Math.max(0, t - span), x1 = Math.max(span, t), recent = history.filter(p => p[0] > t - span);
      const h = (cvG.H - 62) / 2, peak = sTurns.get() * flux(0) * 0.8578 / 0.42 * 1.7;
      const limit = recent.reduce((max, p) => Math.max(max, Math.abs(p[2])), peak);
      const eMax = [2, 5, 10, 20, 50, 100, 200].find(q => q >= limit) || 200;
      const top = PL.graph(cvG, { x: 46, y: 14, w: cvG.W - 60, h }, { x0, x1, y0: 0, y1: 0.28 });
      const low = PL.graph(cvG, { x: 46, y: 14 + h + 24, w: cvG.W - 60, h }, { x0, x1, y0: -eMax, y1: eMax });
      top.frame({ ylabel: "Φ (mWb)", tickCount: 2 }); top.grid(6, 2);
      low.frame({ ylabel: "ε (mV)", xlabel: "t (s)", tickCount: 2 }); low.grid(6, 4);
      for (let k = 1; k < recent.length; k++) {
        const p = recent[k - 1], q = recent[k];
        if (p[2] * q[2] < 0 && q[1] > 0.02) {
          const at = p[0] + (q[0] - p[0]) * p[2] / (p[2] - q[2]); [top, low].forEach(g => g.vline(at, { color: PL.theme.pale(0.45), width: 1, dash: [4, 4] }));
        }
      }
      if (recent.length > 1) {
        top.curve(recent.map(p => [p[0], p[1]]), { color: MC(), width: 2.2 });
        low.curve(recent.map(p => [p[0], p[2]]), { color: PL.col("accent-2"), width: 2.2 });
      }
      top.dot(t, flux(x), { color: MC(), r: 3.5 });
      low.dot(t, emf(x, v), { color: PL.col("accent-2"), r: 3.5 });
    }

    function drawAll() { scene(); chart(); }

    const anim = PL.loop(dt => {
      if (dt) {
        t += dt;
        if (mode === "manual") {
          /* 不連續的拖曳事件先作指數平滑。 */
          const target = sPos.get() / 10;
          const instant = Math.max(-6, Math.min(6, (target - x) / Math.max(dt, 1e-3)));
          v = v * 0.55 + instant * 0.45;
          if (Math.abs(v) < 0.02) v = 0;
          x = target;
        } else {
          x += auto * dt;
          v = auto;
          if (x > 1.5) { x = -1.5; }
          sPos.set(Math.max(-15, Math.min(15, x * 10)));
        }
        history.push([t, flux(x), emf(x, v)]);
        if (history.length > 700) history.shift();
      }
      drawAll();
    }, 50);

    cv.onResize(scene); cvG.onResize(chart);
    drawAll(); anim.start();
    return {
      resetScene() { x = sPos.get() / 10; v = 0; history = []; t = 0; },
      stop() { anim.stop(); cv.destroy(); cvG.destroy(); },
      rerender: drawAll
    };
  }});

  /* 楞次定律。磁極和移動方向分開選擇。 */
  PL.register("lenz", { build(root) {
    const L = PL.ui.layout(root, { controls: "bottom", chrome: "quiet" });
    const cv = PL.canvas.create(L.canvasWrap, 0.56, 800, { minH: 362 });
    const P = 3.4, TEND = P * 0.62;     // 一次：停 → 移動 → 停住就結束（不自己重來）
    let t = 0, ended = false;            // 進場時磁鐵停在遠處：先猜會推還是會拉，再按播放
    const guided = PL.ask?.guided?.(root);
    const sPole = PL.ui.select(L.controls, { label: "コイルに向けた磁極", value: "N", options: [{ value: "N", label: "N 極" }, { value: "S", label: "S 極" }],
      onChange: () => { if (guided) resetMotion(); } });
    function resetScene() { hand = null; t = 0; ended = false; }
    // 換設定時先停住。不能靠前一輪的剩餘速度，自動把另一列也填完。
    function resetMotion() { if (guided) anim.stop(); resetScene(); draw(); }
    const sMode = PL.ui.select(L.controls, { label: "磁石の動き", value: "approach", options: [{ value: "approach", label: "コイルに近づける" }, { value: "leave", label: "コイルから遠ざける" }], onChange: resetMotion });
    /* hand.u 從遠處 0 到線圈口 1。 */
    let hand = null, lg = null;
    const grip = PL.ui.handle(cv, { label: "磁石（コイルに近づけたり遠ざけたりする）",
      onGrab: () => { hand = { u: lg ? lg.u : 0, v: 0, at: performance.now(), off: null }; if (!anim.running) anim.start(); },
      onDrag: x => {
        if (!lg || !hand) return;
        // 記住按下點與磁鐵的偏移，磁鐵不會一抓就跳到游標上（那一跳會被當成極快的推動）
        const up = (x - lg.x0) / lg.span;
        if (hand.off == null) hand.off = up - hand.u;
        const now = performance.now(), dt = Math.max(0.008, (now - hand.at) / 1000), u = PL.clamp(up - hand.off, -0.08, 1.04);
        hand.v = hand.v * 0.5 + (u - hand.u) / dt * 0.5; hand.u = u; hand.at = now;
        if (Math.abs(hand.v) > 0.05) sMode.set(hand.v > 0 ? "approach" : "leave");
        draw();
      } });
    PL.ui.note(L.controls, "誘導電流がつくる磁場は、いつも磁束の変化をさまたげます。近づけるとしりぞけ、遠ざけると引きつけます。磁石が止まると、検流計は 0 にもどります。");
    const rFace = PL.ui.readout(L.readouts, { label: "コイルの近い側にできる極" });
    const rForce = PL.ui.readout(L.readouts, { label: "磁石とコイル" });
    const rG = PL.ui.readout(L.readouts, { label: "検流計" });
    const seen = {};                                  // 做過的情況（"N1"：N 極接近）；表格只填做過的，沒做過的先寫「？」
    PL._hooks.current()?.controls.push(() => { for (const key of Object.keys(seen)) delete seen[key]; resetScene(); });
    // 中心零點檢流計：val −1..1
    function galvo(ctx, cx, baseY, w, val) {
      const AP = PL.apparatus, h = w * 0.8, x = cx - w / 2, y = baseY - h;
      AP.contactShadow(ctx, cx, baseY + 2, w * 0.6);
      AP.rrPath(ctx, x, y, w, h, 6); ctx.fillStyle = "rgb(58,64,74)"; ctx.fill(); ctx.strokeStyle = "rgba(0,0,0,0.6)"; ctx.lineWidth = 1; ctx.stroke();
      PL.theme.note(ctx, "rgb(58,64,74)", x, y, w, h);
      const fx = x + 6, fy = y + 6, fw = w - 12, fh = h * 0.6;
      AP.rrPath(ctx, fx, fy, fw, fh, 3); ctx.fillStyle = "rgb(246,242,230)"; ctx.fill(); ctx.strokeStyle = "rgba(0,0,0,0.3)"; ctx.stroke();
      PL.theme.note(ctx, "rgb(246,242,230)", fx, fy, fw, fh);
      const pcx = cx, pcy = fy + fh * 0.94, R = fh * 0.8;
      ctx.save(); ctx.strokeStyle = "rgba(40,44,52,0.85)"; ctx.lineWidth = 1; ctx.beginPath();
      for (let i = -5; i <= 5; i++) {
        const a = -Math.PI / 2 + i * 0.12, r0 = i % 5 === 0 ? R * 0.7 : R * 0.82;
        ctx.moveTo(pcx + Math.cos(a) * r0, pcy + Math.sin(a) * r0); ctx.lineTo(pcx + Math.cos(a) * R * 0.95, pcy + Math.sin(a) * R * 0.95);
      }
      ctx.stroke(); ctx.restore();
      D.text(ctx, "−", pcx - R * 0.62, pcy - R * 0.5, { color: "#33363c", size: 10, align: "center", weight: "700" });
      D.text(ctx, "0", pcx, pcy - R * 0.55, { color: "#33363c", size: 9, align: "center" });
      D.text(ctx, "+", pcx + R * 0.62, pcy - R * 0.5, { color: "#33363c", size: 10, align: "center", weight: "700" });
      const a = -Math.PI / 2 + PL.clamp(val, -1, 1) * 0.6;
      ctx.save(); ctx.strokeStyle = "rgb(198,56,46)"; ctx.lineWidth = 1.8; ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(pcx, pcy); ctx.lineTo(pcx + Math.cos(a) * R * 0.92, pcy + Math.sin(a) * R * 0.92); ctx.stroke(); ctx.restore();
      AP.brassDisc(ctx, pcx, pcy, 3);
      D.text(ctx, "G", cx, y + h - 8, { color: "#e8ecf2", size: 12, align: "center", weight: "800" });
      const tl = { x: x + 12, y: y + h - 11 }, tr = { x: x + w - 12, y: y + h - 11 };
      [[tl, "rgb(196,62,52)"], [tr, "rgb(34,38,46)"]].forEach(q => { D.disc(ctx, q[0].x, q[0].y, 4.5, { fill: q[1] }); AP.brassDisc(ctx, q[0].x, q[0].y, 2); });
      return { l: tl, r: tr };
    }
    function draw() {
      const { ctx, W, H } = cv; cv.clear(); D.bg(cv);
      const AP = PL.apparatus, s = PL.clamp(Math.min(W / 680,H / 360), 0.55, 1.5);
      const pole = sPole.get(), approach = sMode.get() === "approach", other = pole === "N" ? "S" : "N";
      const induced = approach ? pole : other;
      // 一次：停 → 移動（平滑加減速）→ 停住
      const u = Math.min(t, TEND) / P, k = PL.clamp((u - 0.08) / 0.5, 0, 1);
      let sm = k * k * (3 - 2 * k), speed = u > 0.08 && u < 0.58 ? 6 * k * (1 - k) / 1.5 : 0;   // 0..1
      // 手動：自動示範的峰速約每秒 0.9 段行程，拿來當 speed = 1 的基準
      if (hand) { sm = hand.u; speed = PL.clamp(Math.abs(hand.v) / 0.9, 0, 1); }
      const moving = speed > 0.02, alpha = hand ? 1 : u > 0.9 ? 1 - (u - 0.9) / 0.1 : 1;
      const benchY = Math.round(H * 0.815);
      AP.labRoom(ctx, W, H, benchY, {});
      const cy = benchY - Math.max(60,76*s), coilX = W * 0.56, span = Math.max(78,120*s), halfH = Math.max(34,44*s);
      const hw = Math.max(30,44*s), mh = Math.max(21,26*s);
      const xNear = coilX - span / 2 - 20 * s - hw, xFar = Math.max(1.2*hw+23*s,xNear-158*s);
      const mx = hand ? xFar + (xNear - xFar) * sm : approach ? xFar + (xNear - xFar) * sm : xNear + (xFar - xNear) * sm;
      lg = { x0: xFar, span: xNear - xFar, u: (mx - xFar) / (xNear - xFar) }; grip.place(mx, cy);
      const gsign = induced === "N" ? 1 : -1, g = moving ? gsign * speed : 0;
      // 線圈底座與線圈
      AP.woodBlock(ctx, coilX, benchY, span + 40 * s, cy + halfH + 8 * s < benchY ? benchY - (cy + halfH + 8 * s) : 6);
      AP.coilWinding(ctx, coilX, cy, span, halfH, 9);
      // 線圈兩端的感應磁極（只有電流流動時才存在）
      const ends = [[coilX - span / 2 - 16 * s, induced], [coilX + span / 2 + 16 * s, induced === "N" ? "S" : "N"]];
      if (moving) ends.forEach(e => {
        D.text(ctx, e[1], e[0], cy - halfH - 14 * s, { color: e[1] === "N" ? NP : SP, size: Math.max(13,16*s), align: "center", weight: "800" });
      });
      // 線圈正面的電流方向：近端感應 N 極 ⇒ 正面電流向上
      if (moving) {
        [-0.3, 0, 0.3].forEach(f => {
          const x = coilX + f * span, dy = -gsign * (16 + 10 * speed) * s;
          D.arrow(ctx, x, cy - dy / 2, x, cy + dy / 2, { color: PL.col("warn"), width: 2.4, head: 7 });
        });
        D.text(ctx, "I", coilX, cy - halfH - 8 * s, { color: PL.col("warn"), size: 14, weight: "800", align: "center" });
      }
      // 導線接到檢流計
      const gw = Math.max(68,92*s), gx = Math.min(W - gw / 2 - 12, coilX + span / 2 + 150 * s);
      const tm = galvo(ctx, gx, benchY, gw, g * 0.9);
      const lA = { x: coilX - span / 2, y: cy + halfH }, lB = { x: coilX + span / 2, y: cy + halfH };
      const routeA = [lA, { x: lA.x, y: benchY + 4 }, { x: tm.r.x, y: benchY + 4 }, tm.r];
      const routeB = [lB, { x: lB.x + 18 * s, y: benchY - 12 }, tm.l];
      AP.cable(ctx, routeA, "rgb(40,44,52)", 2.4, 2);
      AP.cable(ctx, routeB, "rgb(186,54,48)", 2.4, 3);
      if (moving) {
        AP.flowDots(ctx, routeA, t, -gsign * 60 * speed, { r: 1.8, gap: 18 });
        AP.flowDots(ctx, routeB, t, gsign * 60 * speed, { r: 1.8, gap: 18 });
      }
      // 導軌和滑座對準磁棒中心，極性翻轉時滑座跟著手的位置，不會跳邊。
      const trackY = benchY - 10 * s;
      AP.steel(ctx, xFar - hw, trackY, xNear - xFar + 1.8 * hw, 6 * s, 0);
      AP.steel(ctx, mx - 3 * s, cy, 6 * s, trackY - cy, 0);
      AP.steel(ctx, mx - .57 * hw, trackY - 6 * s, 1.14 * hw, 13 * s, -10);
      for (const side of [-1, 1]) AP.brassDisc(ctx, mx + side * hw * .36, trackY, 2.5 * s);
      // 磁鐵（可淡出）與手
      ctx.save(); ctx.globalAlpha = alpha;
      const nearX = mx + hw;                            // 朝向線圈的那一端
      // 近端磁力線：N 極向外、S 極向內
      [-1, 0, 1].forEach(j => {
        const x0 = nearX + 4, y0 = cy + j * mh * 0.3, x1 = nearX + 58 * s, y1 = cy + j * 30 * s;
        if (pole === "N") D.arrow(ctx, x0, y0, x1, y1, { color: "rgba(149,117,205,0.7)", width: 1.4, head: 5 });
        else D.arrow(ctx, x1, y1, x0, y0, { color: "rgba(149,117,205,0.7)", width: 1.4, head: 5 });
      });
      ctx.save(); ctx.translate(mx, 0); if (pole === "N") ctx.scale(-1, 1); AP.barMagnet(ctx, 0, cy, hw, mh); ctx.restore();
      PL.theme.note(ctx, "rgb(150,52,70)", mx - hw, cy - mh / 2, hw * 2, mh);
      D.text(ctx, other, mx - hw / 2, cy + Math.max(4,5*s), { color: "#fff", size: Math.max(11.5,13*s), align: "center", weight: "800" });
      D.text(ctx, pole, mx + hw / 2, cy + Math.max(4,5*s), { color: "#fff", size: Math.max(11.5,13*s), align: "center", weight: "800" });
      AP.hand(ctx, mx - hw + 5 * s, cy, 1, s, { pull: true });
      ctx.restore();
      // 速度與交互作用力（有電流時才有力）
      if (moving) {
        const vdir = approach ? 1 : -1;
        const vy=cy+mh/2+Math.max(17,16*s);
        D.arrow(ctx, mx, vy,mx+vdir*(24+26*speed)*s,vy,{color:PL.col("text-dim"),width:2,label:"v"});
        const fdir = approach ? -1 : 1, fl = (18 + 22 * speed) * s, lab = approach ? "しりぞける力" : "引きつける力";
        const forceText = { color: PL.col("danger"), size: 11.5, weight: "700", align: "center" };
        const labelHalf = D.labelWidth(ctx, lab, forceText.size, forceText.weight) / 2;
        const fy=cy - mh/2-Math.max(16,14*s);
        D.arrow(ctx,mx,fy,mx+fdir*fl,fy, { color: PL.col("danger"), width: 2.4 });
        D.text(ctx, lab, PL.clamp(mx, labelHalf + 7, coilX - span / 2 - labelHalf - 9), fy-9,forceText);
        const fy2 = cy - halfH - Math.max(31,34*s);
        D.arrow(ctx, coilX, fy2, coilX - fdir * fl, fy2, { color: PL.col("danger"), width: 2.4 });
        D.text(ctx,lab,coilX,fy2-9,forceText);
      }
      const cap = moving
        ? pole + " 極" + (approach ? "近づける" : "遠ざける") + " → コイルの近い側に " + induced + " 極ができる → " + (approach ? "しりぞけ合って、近づくのをさまたげる" : "引き合って、遠ざかるのをさまたげる")
        : "磁石が動いていない：磁束が変わらないので誘導電流は流れず、検流計は 0";
      const split = D.labelWidth(ctx, cap, 12.5, "700") > W - 28
        ? moving ? cap.lastIndexOf(" → ") : cap.indexOf("：") + 1 : 0;
      const lines = split > 0 ? [cap.slice(0, split), cap.slice(split).trim()] : [cap];
      lines.forEach((line, i) => D.text(ctx, line, W / 2, lines.length > 1 ? 15 + 17 * i : 24, { color: PL.col("text"), size: 12.5, align: "center", weight: "700", maxWidth: W - 24 }));
      if (moving && !PL.probing) seen[pole + +approach] = induced;
      // 課本的四種情況，做過才填，現在這一種標亮
      // 窄畫面為磁棒上方的力箭頭和文字留出空間，表格仍保留四個做過的結果。
      const slim = W < 600, tx = slim ? 9 : 16, ty = 43, rh = 17;
      const tw = Math.max(212,Math.min(300,W*.50));
      {
        AP.infoCard(ctx, tx, ty, tw, rh * 5 + 10);
        const cols = [tx+7,tx+tw*.375,tx+tw*.636];
        ["場合","手前の極","はたらき合い"].forEach((h, i) => D.text(ctx, h, cols[i], ty + 17, { color: PL.col("text-dim"), size: 10, weight: "700", maxWidth: (cols[i + 1] || tx + tw) - cols[i] - 4 }));
        [["N", 1], ["N", 0], ["S", 1], ["S", 0]].forEach((c, i) => {
          const yy = ty + 17 + rh * (i + 1), ind = c[1] ? c[0] : (c[0] === "N" ? "S" : "N"), cur = c[0] === pole && !!c[1] === approach;
          if (cur) D.rect(ctx, tx + 4, yy - 13, tw - 8, rh, { fill: "rgba(255,196,80,0.22)", r: 4 });
          D.text(ctx, c[0] + (c[1] ? " 極が接近" : " 極が後退"), cols[0], yy, { color: PL.col(cur ? "text" : "text-dim"), size: 10.5, weight: cur ? "700" : "400", maxWidth: cols[1] - cols[0] - 4 });
          const known = seen[c[0] + c[1]];
          D.text(ctx, known ? ind + " 極" : "？", cols[1], yy, { color: !known ? PL.col("text-faint") : ind === "N" ? NP : SP, size: 10.5, weight: "700" });
          D.text(ctx, known ? (c[1] ? "しりぞけ合う" : "引き合う") : "？", cols[2], yy, { color: PL.col(cur ? "text" : "text-dim"), size: 10.5, weight: cur ? "700" : "400", maxWidth: tx + tw - cols[2] - 5 });
        });
      }
      // 從磁棒望向線圈，正對 N 極時的電流為逆時針。
      const faceX = W*.795, faceY = ty+39, rad = Math.max(28,33*s);
      for (const d of [-3, 0, 3]) D.ring(ctx, faceX, faceY, rad + d, "#b57941", 2);
      D.text(ctx, "棒磁石側から見たコイル", faceX, faceY + rad + 21, { color: PL.col("text-dim"), size: 11, align: "center", maxWidth: Math.min(W*.38,2*(faceX-tx-tw-6)) });
      D.text(ctx, moving ? induced : "I = 0", faceX, faceY + 4, { color: moving ? (induced === "N" ? NP : SP) : PL.col("text-dim"), size: 13, weight: "700", align: "center" });
      if (moving) for (const d of [-1, 1]) {
        D.arrow(ctx, faceX + d * rad, faceY + d * gsign * 10, faceX + d * rad, faceY - d * gsign * 10, { width: 2.7, color: PL.col("warn"), head: 7 });
      }
      rFace.set(moving ? induced + (approach ? "（しりぞけ合う）" : "（引き合う）") : "なし（磁石が止まっている）");      // 沒有感應電流，就沒有磁極，也沒有力
      rForce.set(moving ? (approach ? "しりぞけ合う" : "引き合う") : "力ははたらかない");
      rG.set(moving ? (g > 0 ? "+ に振れる" : "− に振れる") : "0 にもどる（磁石が止まっている）");
      cv.state = { lg, moving, g, speed, induced, pole, approach, seen };
    }
    const anim = PL.loop(dt => {
      if (dt && !hand) {
        if (ended) { t = 0; ended = false; }          // 演完後再按播放：從頭再演一次
        t += dt;
        if (t >= TEND) { t = TEND; ended = true; anim.stop(); }
      }
      // 手停住（或放開）時速度很快衰減到零：沒有 pointermove 事件就代表磁鐵沒在動
      if (hand && dt && performance.now() - hand.at > 60) hand.v *= Math.exp(-dt * 14);
      draw();
    });
    cv.onResize(draw); anim.start();
    return { resetScene, stop() { anim.stop(); cv.destroy(); }, rerender: draw };
  }});

  /* 交流發電機 */

  PL.register("ac-generator", { build(root) {
    const L = PL.ui.layout(root, { controls: "bottom", chrome: "quiet" });
    // 教師輸出圖片另接固定刻度的 previewStrip，互動版直接把同一時間窗畫在儀器下方。
    const embedded=!root?.dataset?.preview;
    const cv=PL.canvas.create(L.canvasWrap,.61,900,{minH:embedded?445:294});
    let t = 0, hist = [];

    PL.ui.section(L.controls, "発電機のパラメータ");
    const sN = PL.ui.stepper(L.controls, { label: "巻き数 N", value: 50, min: 10, max: 200, step: 10, unit: "回巻き", digits: 0, onChange: reset });
    const sB = PL.ui.stepper(L.controls, { label: "磁場 B", value: 0.5, min: 0.1, max: 2, step: 0.1, unit: "T", digits: 1, onChange: reset });
    const sW = PL.ui.stepper(L.controls, { label: "角速度 ω", value: 3, min: 0.5, max: 8, step: 0.5, unit: "rad/s", digits: 1, onChange: reset });
    const sR = PL.ui.stepper(L.controls, { label: "外部抵抗 R", value: 10, min: 1, max: 100, step: 1, unit: "Ω", digits: 0, onChange: reset });

    PL.ui.presets(L.controls, {
      label: "回転の速さの選択",
      options: [
        { label: "ゆっくり 1.5", apply: () => { sW.set(1.5); reset(); } },
        { label: "ふつう 3.0", apply: () => { sW.set(3); reset(); } },
        { label: "速く 6.0", apply: () => { sW.set(6); reset(); } }
      ]
    });

    PL.ui.section(L.controls, "重ねて表示");
    const layers = PL.ui.chipGroup(L.controls, {
      multi: true, value: ["field", "neutral", "flow"],
      options: [
        { value: "field", label: "磁力線" },
        { value: "neutral", label: "中性面" },
        { value: "normal", label: "法線 n̂" },
        { value: "flow", label: "電流の流れ" }
      ]
    });

    const row = PL.ui.buttonRow(L.controls);

    PL.ui.button(row, "中性面にもどす", () => { t = 0; hist = []; update(); });
    PL.ui.button(row, "リセット", reset);
    function reset() { t = 0; hist = []; update(); }
    // 抓住線圈左右撥動，親手把它轉到任一角度（拖著時時間停住）；θ 往回轉時清掉波形歷史
    let held = false, gst = null, acR = 1;
    const grip = PL.ui.handle(cv, { label: "コイル（左右に動かして回転角を変える）",
      onGrab: () => { held = true; gst = null; }, onRelease: () => { held = false; },
      onDrag: x => {
        const w = sW.get();
        if (!gst) gst = { x, th: w * t };
        let th = gst.th + (x - gst.x) / acR;
        while (th < 0) th += TAU;
        if (th / w < t) hist = [];
        t = th / w; update();
      } });

    PL.ui.note(L.controls,
      "コイルは半回転するごとに中性面を通り、磁束は +BA と −BA に交互に達します。" +
      "Φ–t グラフは山の頂上でも谷底でも傾きが 0 なので、どちらでも誘導起電力は 0 です。" +
      "「中性面にもどす」を押し、電流の向きが変わる二つの角度を探してみよう。");

    const A = 0.02;                 // 線圈面積（m²），固定值
    const vd = PL.ui.verdict(L.readouts.parentNode || L.readouts, { label: "—" });
    const rE = PL.ui.readout(L.readouts, { label: "瞬間の起電力 e", unit: "V" });
    const rE0 = PL.ui.readout(L.readouts, { label: "最大値 E₀ = NBAω", unit: "V" });
    const rRms = PL.ui.readout(L.readouts, { label: "実効値 E₀/√2", unit: "V" });
    const rT = PL.ui.readout(L.readouts, { label: "周期 T", unit: "s" });
    const rPhi = PL.ui.readout(L.readouts, { label: "磁束 Φ（1 巻き）", unit: "Wb" });
    const rAng = PL.ui.readout(L.readouts, { label: "回転角 θ（中性面から）", unit: "°" });

    /*
     * 從中性面起算轉角 θ = ωt：
     *   Φ = B·A·cos θ        （中性面 θ=0 時最大）
     *   e = n·B·A·ω·sin θ    （中性面時為零，正要換向）
     */
    function model(tt) {
      const n = sN.get(), B = sB.get(), w = sW.get(), R = sR.get();
      const th = w * tt;
      // 只去掉 θ 在整數個四分之一圈附近累積的浮點尾數，不能把小電壓一律當零。
      const tol = Math.min(1e-12, 2 * Number.EPSILON * Math.abs(th));
      const c = Math.cos(th), s = Math.sin(th);
      const E0 = n * B * A * w;
      const phi = Math.abs(c) <= tol ? 0 : B * A * c;
      const e = Math.abs(s) <= tol ? 0 : E0 * s;
      return { n, B, w, R, th, phi, e, E0, rms: E0 / Math.SQRT2, T: TAU / w, i: e / R };
    }

    function draw() {
      const {ctx,W}=cv; cv.clear(); D.bg(cv);
      const m=model(t), hScope=embedded?PL.clamp(cv.H*.342,146,190):0,H=cv.H-hScope;
      const cx=W*.301,cy=H*.485,R=Math.min(W*.126,H*.258);
      acR = R; grip.place(cx, cy);

      // 磁極靴與磁力線
      const AP = PL.apparatus;
      AP.benchTop(ctx, W, H, cy + R + 42);
      AP.polePiece(ctx, cx - R - 46, cy - R * 0.9, 22, R * 1.8, true);
      D.text(ctx, "N", cx - R - 35, cy + 5, { color: "#fff", size: 14, align: "center", weight: "700" });
      AP.polePiece(ctx, cx + R + 24, cy - R * 0.9, 22, R * 1.8, false);
      D.text(ctx, "S", cx + R + 35, cy + 5, { color: "#fff", size: 14, align: "center", weight: "700" });
      if (layers.has("field")) {
        // 磁力線密度隨 B：這是 B 這根滑桿唯一看得見的地方
        const lines = PL.clamp(Math.round(2 + m.B * 3), 3, 9);
        for (let i = 0; i < lines; i += 1) {
          const y = cy - R * 0.8 + i * (R * 1.6 / Math.max(1, lines - 1));
          D.arrow(ctx, cx - R - 22, y, cx + R + 22, y, { color: "rgba(120,200,180,0.35)", width: 1.2, head: 5 });
        }
        D.text(ctx, "B = " + PL.fmt(m.B, 1) + " T", cx - R * .82, cy - R - 18,
          { color: PL.col("accent-2"), size: 11, align: "center" });
      }

      // 中性面：線圈平面垂直於 B 的位置
      if (layers.has("neutral")) {
        D.line(ctx, cx, cy - R - 10, cx, cy + R + 10, PL.col("ok"), 1.6, [5, 4]);
        D.text(ctx, "中性面", cx + R * .82, cy - R - 18, { color: PL.col("ok"), size: 11, align: "center" });
      }

      /* 線圈投影寬度 ∝ |sinθ|。 */
      const half = R * Math.sin(m.th), depth = -R * Math.cos(m.th) * .2;
      // 斜投影：近側較低。導線的寬度沿平面法線展開，側對觀察者仍看得見每一匝。
      const loop = (a, off = 0) => [cx + half * Math.cos(a) + off * Math.cos(m.th),
        cy + R * Math.sin(a) + depth * Math.cos(a) + .2 * off * Math.sin(m.th)];
      AP.steel(ctx, cx - 2, cy - R - 7, 4, 2 * R + 13, -3);
      for (const side of [-1, 1]) {
        const x0 = cx + (R + 35) * side;
        AP.steel(ctx, x0 - 4, cy + R * .9, 8, .1 * R + 37, -5);
        AP.steel(ctx, x0 - 15, cy + R + 36, 30, 6, -6);
      }
      ctx.save();
      // 線圈是銅線，用漸層畫出亮暗面，和其他電磁實驗的線圈長得一樣
      const wg = ctx.createLinearGradient(cx - Math.abs(half) - 5, 0, cx + Math.abs(half) + 5, 0);
      wg.addColorStop(0, "rgb(140,86,40)");
      wg.addColorStop(0.35, "rgb(232,170,96)");
      wg.addColorStop(1, "rgb(150,94,44)");
      ctx.strokeStyle = wg; ctx.lineWidth = 2.4;
      const stack=PL.clamp(Math.round(m.n/20),1,10);
      for (let k = -stack; k <= stack; k += 2) {
        ctx.beginPath();
        for (let i = 0; i <= 80; i++) {
          const pt = loop(i / 80 * TAU, k*1.52);
          if (i) ctx.lineTo(...pt); else ctx.moveTo(...pt);
        }
        ctx.stroke();
      }
      ctx.restore();
      // 線圈的兩側各標一個顏色：轉半圈，藍點和橘點就對調
      D.disc(ctx, ...loop(0), 5, { fill: PL.col("accent-2") });
      D.disc(ctx, ...loop(Math.PI), 5, { fill: PL.col("warn") });

      {
        const benchY = cy + R + 42, slim = W < 520, y1 = cy + R + 13, y2 = cy + R + 26, bxr = cx + 17;
        AP.steel(ctx, cx - 2, cy + R, 4, benchY - cy - R, 0);
        [y1, y2].forEach(y => {
          ctx.fillStyle = "rgb(214,168,84)"; ctx.strokeStyle = "rgba(90,60,20,0.8)"; ctx.lineWidth = 1;
          ctx.beginPath(); ctx.ellipse(cx, y, 11, 4.2, 0, 0, TAU); ctx.fill(); ctx.stroke();
          ctx.fillStyle = "rgb(52,56,64)"; ctx.fillRect(cx + 11, y - 3, 7, 6);
        });
        const mr=slim?28:38,mx=slim?(cx+R+46+W-67)/2:W*.679,my=cy-7,post=my+mr*1.12+5;
        const lamp={x:slim?W-33:W*.89,y:cy+7};
        AP.wire(ctx, [{ x: bxr, y: y1 }, { x: mx - mr * 0.72, y: y1 }, { x: mx - mr * 0.72, y: post }], "rgb(186,54,48)", 2.4);
        AP.wire(ctx, [{ x: bxr, y: y2 }, { x: mx + mr * 0.72, y: y2 }, { x: mx + mr * 0.72, y: post }], "rgb(58,96,168)", 2.4);
        if (lamp) {
          AP.wire(ctx, [{ x: mx - mr * 0.72, y: y1 }, { x: lamp.x - 8, y: y1 }, { x: lamp.x - 8, y: lamp.y + 24 }], "rgb(186,54,48)", 2.4);
          AP.wire(ctx, [{ x: mx + mr * 0.72, y: y2 }, { x: lamp.x + 8, y: y2 }, { x: lamp.x + 8, y: lamp.y + 24 }], "rgb(58,96,168)", 2.4);
          AP.bulb(ctx, lamp.x, lamp.y, 17, PL.clamp(Math.sqrt(m.i * m.i * m.R / 6), 0, 1));
          D.text(ctx, "R = " + PL.fmt(m.R, 0) + " Ω", lamp.x,lamp.y-29,{color:PL.col("text-dim"),size:11,align:"center",maxWidth:59});
        }
        const range=[.1,.5,1,2,5,10,20,50,100].find(x=>x>=m.E0-1e-9);
        AP.meter(ctx,mx,my,mr,.5+PL.clamp(m.e/range,-1,1)*.5,"V",{marks:["−","0","+"]});
        D.text(ctx,"±"+PL.fmt(range,1)+" V",mx,post+17,{size:11,color:PL.col("text-dim"),weight:"700",align:"center"});
        D.text(ctx, "ε = " + PL.fmt(m.e, 2) + " V", mx, my - mr * 1.14 - 10, { color: m.e === 0 ? PL.col("ok") : PL.col("text"), size: 12, align: "center", weight: "700" });
        D.text(ctx,"スリップリングとブラシ",cx,y2+34,{color:PL.col("text"),size:11,align:"center",weight:"700"});
      }

      // 法線：直接顯示線圈平面的朝向，與 B 的夾角就是 θ
      if (layers.has("normal")) {
        const nx = Math.cos(m.th), nz = Math.sin(m.th);
        D.arrow(ctx, cx, cy, cx + nx * R * 0.8, cy + nz * R * 0.16,
          { color: PL.col("accent-3"), width: 2, head: 7, label: "n̂" });
      }

      // 電流流動：方向隨 e 的正負反轉，密度隨電流大小
      if (layers.has("flow") && Math.abs(m.i) > 1e-4) {
        // 位移是正弦電流的積分；反向時沿著同一圈折回。
        const phase = .18 * Math.cos(m.th);
        const n = PL.clamp(Math.round(Math.abs(m.i) * 40), 3, 14);
        for (let i = 0; i < n; i += 1) {
          const f = ((i / n) + (phase + 1) % 1) % 1;
          const ang = f * TAU;
          D.disc(ctx, ...loop(ang), 2.6,
            { fill: PL.col("warn") });
        }
      }

      // 沿轉軸俯視：兩色端點與正面線圈同步，平面法線與磁場的夾角就是 θ。
      if (W >= 520) {
        const tx=W*.89,ty=H*.207,tr=H*.094;
        D.ring(ctx, tx, ty, tr + 5, PL.theme.pale(.34), 1.6, [3, 4]);
        if (layers.has("field")) D.arrow(ctx, tx - tr, ty, tx + tr, ty, { color: PL.col("accent-2"), head: 6, width: 1.3 });
        const dx = tr * Math.sin(m.th), dy = -tr * Math.cos(m.th);
        D.line(ctx, tx - dx, ty - dy, tx + dx, ty + dy, "#c68545", 4);
        D.disc(ctx, tx + dx, ty + dy, 4, { fill: PL.col("accent-2") });
        D.disc(ctx, tx - dx, ty - dy, 4, { fill: PL.col("warn") });
        if (layers.has("normal")) D.arrow(ctx, tx, ty, tx - dy, ty + dx, { color: PL.col("accent-3"), head: 7, width: 2.5 });
        AP.brassDisc(ctx, tx, ty, 3);
        D.text(ctx, "軸方向から見る", tx, ty - tr - 10, { size: 10.5, align: "center", color: PL.col("text-dim") });
      }
      // 轉角與磁通量的即時標示
      D.text(ctx, "回転角 θ = " + PL.fmt(m.th * 180 / Math.PI % 360, 0) + "°", cx, Math.max(14, cy - R - 48),
        { color: PL.col("text-dim"), size: 11, align: "center" });

      if(embedded) drawScope(ctx,W,H,hScope,m);
      PL.ui.caption(cv, m.e === 0
        ? "コイルが中性面を通り、コイルの面が B に垂直になりました。磁束の絶対値は最大で、変化率は 0 です。ε = 0 となり、電流の向きが変わります。"
        : "起電力 e = NBAω·sin θ と磁束 Φ = BA·cos θ は 4 分の 1 周期ずれています。Φ の極値がちょうど e の 0 の所です。");
    }

    /* Φ 與 e 同框（雙尺度）：兩條線錯開四分之一週期是本單元的核心圖像 */
    const chart = PL.ui.chart(PL.ui.charts(root), {
      title: "e − t と Φ − t の波形",
      cap: "e と Φ は 4 分の 1 周期ずれています。Φ が極値（中性面）のとき e = 0 で、波形が横軸を横切るたびに電流の向きが変わります。"
    });

    function drawScope(ctx,W,y,h,m) {
      // A/B 共用四秒的時間窗和同一組電壓檔位，轉速翻倍時波峰間距跟著減半。
      const x0=56,x1=W-27,y0=y+49,y1=y+h-33,mid=(y0+y1)/2;
      const range=[.1,.5,2,5,10,20,50,100].find(r=>m.E0<=r+1e-9);
      const start=4*Math.floor(t/4),X=s=>x0+(s-start)*(x1-x0)/4,Y=e=>mid-(y1-y0)*.5*e/range;
      ctx.save();
      D.rect(ctx,11,y+3,W-22,h-11,{fill:"#0b2130",stroke:"#324c5b",r:9});
      PL.theme.note(ctx,"#0b2130",11,y+3,W-22,h-11);
      D.text(ctx,"N = "+m.n+"    ω = "+PL.fmt(m.w,1)+" rad/s",24,y+26,{color:"#e5f1fa",size:12.5,weight:"700"});
      D.text(ctx,"T = "+PL.fmt(m.T,2)+" s",x1,y+26,{align:"right",size:12.5,weight:"700",color:"#72edd0"});
      for(let i=0;i<=8;i++) {
        const x=X(start+i*.5);
        D.line(ctx,x,y0,x,y1,i%2?"#233f51":"#36576c",1);
        if(i%2===0) D.text(ctx,(start+i/2)+(i===8?" s":""),x,y1+17,{size:10.5,color:"#bfdaea",align:i===8?"right":"center"});
      }
      for(const value of [-range,0,range]) {
        const yy=Y(value);
        D.line(ctx,x0,yy,x1,yy,value===0?"#83aebe":"#39586a",1.15);
        D.text(ctx,PL.fmt(value,1)+(value>0?" V":""),x0-7,yy+4,{color:"#beddec",size:10.5,weight:"700",align:"right"});
      }
      ctx.beginPath();
      for(let j=0;j<=220;j++) {
        const sec=start+4*j/220;
        ctx.lineTo(X(sec),Y(m.E0*Math.sin(sec*m.w)));
      }
      ctx.save();ctx.strokeStyle="#61e6c5";ctx.lineWidth=2.4;ctx.stroke();
      ctx.lineTo(x1,mid);ctx.lineTo(x0,mid);ctx.closePath();
      ctx.fillStyle="rgba(78,225,192,.18)";ctx.fill();ctx.restore();
      const xLive=X(t);
      D.line(ctx,xLive,y0-4,xLive,y1+4,"#ffca73",1.6,[3,3]);
      D.disc(ctx,xLive,Y(m.e),4.5,{fill:"#ffca73",glow:"#f2be6d",glowSize:8});
      ctx.restore();
    }

    function drawChart() {
      chart.clear();
      const m = model(t);
      const span = Math.max(2, m.T * 2);
      const g = PL.graph(chart, { x: 52, y: 18, w: chart.W - 76, h: chart.H - 46 },
        { x0: Math.max(0, t - span), x1: Math.max(span, t), y0: -m.E0 * 1.25, y1: m.E0 * 1.25 });
      g.frame({ xlabel: "t (s)", ylabel: "ε (V)" });
      g.grid(6, 4);
      g.hline(0, { color: PL.col("text-faint"), width: 1.2 });
      g.hline(m.rms, { color: PL.col("ok"), dash: [4, 3], width: 1.2 });
      g.label(Math.max(0, t - span) + span * 0.02, m.rms + m.E0 * 0.06,
        "実効値 " + PL.fmt(m.rms, 2) + " V", { color: PL.col("ok"), size: 9.5 });

      const recent = hist.filter(p => p[0] > t - span);
      if (recent.length > 1) {
        g.curve(recent.map(p => [p[0], p[1]]), { color: MC(), width: 2.4 });
        // Φ 用同一張圖但自行縮放到相同高度，重點是相位差不是絕對值
        const scale = m.E0 / Math.max(1e-9, m.B * A);
        g.curve(recent.map(p => [p[0], p[2] * scale * 0.72]),
          { color: PL.col("warn"), width: 2, dash: [6, 4] });
      } else {
        const a = Math.max(0, t - span);
        const preview = Array.from({ length: 181 }, (_, j) => a + j / 180 * span);
        g.curve(preview.map(x => [x, m.E0 * Math.sin(x * m.w)]), { color: MC(), width: 1.6, dash: [4, 5] });
        g.curve(preview.map(x => [x, .72 * m.E0 * Math.cos(x * m.w)]), { color: PL.col("warn"), width: 1.6, dash: [3, 6] });
        g.label(a + span * .75, m.E0 * 1.08, "理論波形", { color: PL.col("text-dim"), size: 11 });
      }
      g.dot(t, m.e, { color: MC(), r: 4 });
      g.dot(t, m.E0 * .72 * Math.cos(m.th), { color: PL.col("warn"), r: 4 });
      g.label(Math.max(0, t - span) + span * 0.02, m.E0 * 1.08, "起電力 ε", { color: MC(), size: 10 });
      g.label(Math.max(0, t - span) + span * 0.02, m.E0 * 0.9, "磁束 Φ（縮めて表示）",
        { color: PL.col("warn"), size: 10 });
    }

    function update() {
      const m = model(t);
      draw(); drawChart();
      cv.state = m;
      rE.set(m.e, 2); rE0.set(m.E0, 2); rRms.set(m.rms, 2);
      rT.set(m.T, 2); rPhi.set(m.phi, 4);
      rAng.set((m.th * 180 / Math.PI) % 360, 0);

      const nearNeutral=m.e === 0;
      if (nearNeutral) vd.set("中性面を通る：e = 0、電流の向きが変わる", "warn");
      else if (m.e > 0) vd.set("起電力は正（e = " + PL.fmt(m.e, 2) + " V）", "ok");
      else vd.set("起電力は負（e = " + PL.fmt(m.e, 2) + " V）。電流は逆向き", "ok");
    }

    const anim = PL.loop(dt => {
      if (dt && !held) {
        t += dt;
        const m = model(t);
        hist.push([t, m.e, m.phi]);
        if (hist.length > 1200) hist.shift();
      }
      update();
    }, 50);
    cv.onResize(update); chart.onResize(update); update(); anim.start();
    // At the neutral plane the 50- and 100-turn coils both present a
    // single edge, and the voltmeter is at zero. Use the same time and
    // voltage scales for the three teacher predictions, unlike the chart
    // which fits each signal to its own period and amplitude.
    function previewStrip(ctx, width, height) {
      const m = model(0), mid = height / 2;
      const x = width * .29, end = width * .975, w = end - x;
      const px = seconds => x + seconds * w / 4;
      const py = voltage => mid - voltage * height * .179;
      ctx.fillStyle = "#0b2130";
      ctx.fillRect(0, 0, width, height);
      ctx.strokeStyle = "#325365";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (let i=0;i<=8;i++) { ctx.moveTo(px(i/2),py(2)); ctx.lineTo(px(i/2),py(-2)); }
      for (let v=-2;v<=2;v++) { ctx.moveTo(x, py(v)); ctx.lineTo(end, py(v)); }
      ctx.stroke();
      ctx.strokeStyle = "#7c9cac"; ctx.beginPath(); ctx.moveTo(x,mid); ctx.lineTo(end,mid); ctx.stroke();
      ctx.lineWidth = width / 135; ctx.lineJoin = "round";
      ctx.beginPath();
      for (let j=0;j<=240;j++) {
        const sec = j / 60;
        ctx.lineTo(px(sec), py(model(sec).e));
      }
      ctx.strokeStyle = "#65efc0"; ctx.stroke();
      ctx.textAlign = "left"; ctx.textBaseline = "middle"; ctx.fillStyle = "#f1f9ff";
      ctx.font = "600 " + Math.round(width * .039) + "px system-ui, sans-serif";
      ctx.fillText("±2 V", width * .03, height * .23);
      ctx.fillText("0–4 s", width * .03, mid);
      ctx.fillStyle = "#65efc0";
      ctx.font = "600 " + Math.round(width * .035) + "px system-ui, sans-serif";
      ctx.fillText("T " + PL.fmt(m.T,2) + " s", width * .03, height * .8, width * .232);
    }
    return { stop() { anim.stop(); cv.destroy(); chart.destroy(); }, rerender: update, previewStrip };
  }});

  /* 變壓器 */

  PL.register("transformer", { build(root) {
    const L = PL.ui.layout(root, { controls: "bottom", chrome: "quiet" });
    const cv = PL.canvas.create(L.canvasWrap, 0.52, 880, { minH: 342 });
    let t = 0;

    PL.ui.section(L.controls, "変圧器のパラメータ");
    const sNp = PL.ui.stepper(L.controls, { label: "一次コイルの巻き数 n₁", value: 200, min: 20, max: 800, step: 20, unit: "回巻き", digits: 0, onChange: draw });
    const sNs = PL.ui.stepper(L.controls, { label: "二次コイルの巻き数 n₂", value: 200, min: 20, max: 800, step: 20, unit: "回巻き", digits: 0, onChange: draw });
    const sVp = PL.ui.stepper(L.controls, { label: "入力電圧 V₁", value: 220, min: 10, max: 400, step: 10, unit: "V", digits: 0, onChange: draw });
    const sR = PL.ui.stepper(L.controls, { label: "負荷の抵抗 R", value: 440, min: 10, max: 2000, step: 10, unit: "Ω", digits: 0, onChange: draw });

    PL.ui.presets(L.controls, {
      label: "おすすめの設定",
      options: [
        { label: "電圧を上げる 1:2", hint: "二次コイルの巻き数が一次コイルの 2 倍。電圧は 2 倍、電流は半分",
          apply: () => { sNp.set(200); sNs.set(400); draw(); } },
        { label: "電圧を下げる 4:1", hint: "電圧は 4 分の 1、電流は 4 倍",
          apply: () => { sNp.set(400); sNs.set(100); draw(); } },
        { label: "絶縁 1:1", hint: "電圧は変わらないが、一次側と二次側は回路として完全に分かれている",
          apply: () => { sNp.set(200); sNs.set(200); draw(); } }
      ]
    });

    PL.ui.section(L.controls, "電源と負荷");
    const srcChips = PL.ui.chipGroup(L.controls, {
      value: "ac", mode: "電源",
      options: [{ value: "ac", label: "交流 ~" }, { value: "dc", label: "直流 =" }],
      onChange: draw
    });
    const loadChips = PL.ui.chipGroup(L.controls, {
      value: "on", mode: "負荷",
      options: [{ value: "on", label: "つなぐ" }, { value: "off", label: "負荷なし" }],
      onChange: draw
    });
    const layers = PL.ui.chipGroup(L.controls, {
      multi: true, value: ["flux", "current"],
      options: [{ value: "flux", label: "磁束 Φ" }, { value: "current", label: "電流の向き" }]
    });

    const row = PL.ui.buttonRow(L.controls);

    PL.ui.button(row, "リセット", () => { sNp.set(200); sNs.set(200); sVp.set(220); sR.set(440); draw(); });

    PL.ui.note(L.controls,
      "まず「電圧を下げる 4:1」を押します。電圧は 4 分の 1 になりますが、電流は 4 倍になり、電力は変わりません。" +
      "次に負荷の抵抗を小さくします（負荷を重くする）。二次コイルの電流が大きくなり、一次コイルの電流もいっしょに大きくなります。" +
      "原因と結果の向きに注意します。電圧は一次側が二次側を決めますが、電流は二次側が一次側を決めます。" +
      "最後に電源を直流に切りかえます。磁束が変化しなくなるので、二次側にはまったく出力がありません。");

    const vd = PL.ui.verdict(L.readouts.parentNode || L.readouts, { label: "—" });
    const rVs = PL.ui.readout(L.readouts, { label: "二次コイルの電圧 V₂", unit: "V" });
    const rIs = PL.ui.readout(L.readouts, { label: "二次コイルの電流 I₂", unit: "A" });
    const rIp = PL.ui.readout(L.readouts, { label: "一次コイルの電流 I₁", unit: "A" });
    const rP = PL.ui.readout(L.readouts, { label: "電力 P₁ = P₂", unit: "W" });

    const cz = PL.ui.causality(L.canvasWrap.parentNode, {
      title: "何が何を決めるか",
      rows: [
        { name: "電圧", tone: "a", note: "一次 → 二次：一次コイルの電圧と巻き数の比で決まる。二次側にどんな負荷をつないでも V₂ は変わらない。" },
        { name: "電流", tone: "b", note: "二次 → 一次：I₂ は負荷で決まり、それが巻き数の比を通して I₁ を決める。いちばん逆に覚えやすい関係。" },
        { name: "仕事率", tone: "c", note: "出力 → 入力：負荷が重いほど出力の電力が大きく、入力の電力もいっしょに大きくなる。理想的な変圧器では P₁ = P₂。" }
      ]
    });

    // 原、副線圈上下拖＝多繞或拆掉幾匝；負載燈泡上下拖改電阻（步進器，直接 set 後重畫）
    const gN1 = PL.ui.handle(cv, relGrip(sNp, 4, "一次コイル（上下に引いて巻き数 n₁ を変える）"));
    const gN2 = PL.ui.handle(cv, relGrip(sNs, 4, "二次コイル（上下に引いて巻き数 n₂ を変える）"));
    const gR = PL.ui.handle(cv, relGrip(sR, 8, "負荷（上下に引いて抵抗 R を変える）"));
    /* 理想變壓器：不計損耗，P₁ = P₂ */
    function model() {
      const n1 = sNp.get(), n2 = sNs.get(), U1 = sVp.get(), R = sR.get();
      const ac = srcChips.get() === "ac";
      const loaded = loadChips.get() === "on";
      // 直流輸入：磁通量不變 → 沒有感應電動勢 → 副邊沒有輸出
      const U2 = ac ? U1 * n2 / n1 : 0;
      const I2 = ac && loaded ? U2 / R : 0;
      const I1 = ac && loaded ? I2 * n2 / n1 : 0;
      const P = U2 * I2;
      return { n1, n2, U1, U2, I1, I2, P, R, ac, loaded, ratio: n2 / n1 };
    }

    function draw() {
      const { ctx, W, H } = cv; cv.clear(); D.bg(cv);
      const m = model();
      const cx=W*.5, cy=H*.46;
      const compact=W<490, lx=Math.min(68,Math.max(36,W*.095)), rx=W-lx;
      const coreW=compact ? 96 : Math.min(166,W*.20), coreH=Math.min(160,H*.39);
      const ty=cy-coreH/2-23, by=cy+coreH/2+17;
      const footer=by+69, currentY=by+24;
      const volts=u=>PL.fmt(u,Number.isInteger(u)?0:u<10?2:1);
      const amps=i=>i>0&&i<.01 ? (i<.00001 ? "<0.01" : PL.fmt(i*1000,i<.001?2:1))+" mA" : PL.fmt(i,2)+" A";
      cv.state = { m, t };

      // 鐵芯：疊片矽鋼片疊成的口字形閉合磁路
      const AP = PL.apparatus;
      AP.circuitBoard(ctx, W, H, false);
      AP.ironCore(ctx, cx - coreW / 2, cy - coreH / 2, coreW, coreH, 18);

      // 磁通與感應電壓相差四分之一週期，兩邊磁軛的方向相反。
      const wave = t * TAU * .6, amp = m.ac ? Math.cos(wave) : 1;
      if (layers.has("flux")) {
        const col = m.ac ? PL.col("accent-3") : PL.col("text-faint");
        for (const dir of [-1, 1]) {
          const y = cy + dir * (coreH / 2 - 9);
          if (Math.abs(amp) > .08) D.arrow(ctx, cx - dir * amp * 26, y, cx + dir * amp * 26, y,
            { color: col, width: 2.7, head: 6 });
        }
        D.text(ctx, m.ac ? "Φ が変化している" : "Φ 一定", cx, ty + 3,
          { color: col, size: 12, align: "center", weight: "700" });
      }

      // 線圈匝數以疏密示意，兩側匝數在下方列出。

      function coil(x, n, color, side) {
        const turns = PL.clamp(Math.round(n/40),2,16);
        const half = (coreH - 26) / 2;
        ctx.save();
        ctx.translate(x, cy); ctx.rotate(Math.PI / 2);
        AP.coilWinding(ctx, 0, 0, half * 2 - 6, 12, turns, true);
        ctx.restore();
        const primary = side === "p";
        D.text(ctx, (primary ? "N₁ = " : "N₂ = ") + n + " 回巻き", cx + (primary ? -12 : 12), footer,
          { color, size: 11.5, align: primary ? "right" : "left", weight: "700" });
      }
      coil(cx - coreW / 2, m.n1, PL.col("accent-2"), "p");
      coil(cx + coreW / 2, m.n2, PL.col("danger"), "s");
      gN1.place(cx-coreW/2,cy); gN2.place(cx+coreW/2,cy);
      // 每一對等長底尺共享同一個比例，電壓與電流分開比較。直流原邊無量測值時不畫電流尺。
      function pair(y,a,b) {
        const max=Math.max(a,b), width=Math.min(cx-44,213);
        for(const d of [-1,1]){
          const x=cx+d*20, fill=d<0?PL.col("accent-2"):PL.col("danger");
          D.line(ctx,x,y,x+d*width,y,PL.theme.shade(.18),7);
          if(max>0)D.line(ctx,x,y,x+d*width*(d<0?a:b)/max,y,fill,5);
          D.line(ctx,x,y-6,x,y+6,fill,1.5);
        }
      }
      pair(ty-17,m.U1,m.U2);
      if(m.ac)pair(currentY+13,m.I1,m.I2);

      // 原邊迴路
      // 線頭接在各繞組的上下端，原、副邊不直接相連。
      const tap = coreW / 2 + (compact ? 18 : Math.min(46, W * .07));
      for (const d of [-1, 1]) {
        const color = PL.col(d < 0 ? "accent-2" : "danger"), at = cx + d * tap, port = d < 0 ? lx : rx;
        for (const side of [-1, 1]) {
          const y = side < 0 ? ty : by, terminal = cy + side * (coreH - 32) / 2;
          AP.wire(ctx, [{ x: port, y }, { x: at, y }, { x: at, y: terminal }, { x: cx + d * coreW / 2, y: terminal }], color, 2.5);
          AP.brassDisc(ctx, cx + d * coreW / 2, terminal, 3.4);
        }
      }
      D.line(ctx, lx, ty, lx, cy - 17, PL.col("accent-2"), 2);
      D.line(ctx, lx, cy + 17, lx, by, PL.col("accent-2"), 2);
      D.ring(ctx, lx, cy, 17, PL.col("accent-2"), 2);
      D.text(ctx, m.ac ? "~" : "=", lx, cy + 6, { color: PL.col("accent-2"), size: 17, align: "center", weight: "700" });
      D.text(ctx, "V₁ = " + PL.fmt(m.U1, 0) + " V", cx-20, ty-30, {color:PL.col("accent-2"),size:13,weight:"700",align:"right"});
      // 直流時磁通量不變，原線圈沒有感應電動勢可以抵住電源，只剩導線很小的電阻：電流會大到燒壞線圈，不是 0
      D.text(ctx,m.ac?"I₁ = "+amps(m.I1):"I₁ が過大",cx-20,currentY,{color:PL.col(m.ac?"accent-2":"danger"),size:12,weight:"700",align:"right"});

      // 副邊迴路
      if (m.loaded) {
        D.line(ctx, rx, ty, rx, cy - 16, PL.col("danger"), 2);
        D.line(ctx, rx, cy + 16, rx, by, PL.col("danger"), 2);
        // 燈泡：亮度隨功率
        const glow = PL.clamp(m.P / 200, 0, 1);
        D.disc(ctx, rx, cy, 14, {
          fill: m.P > 0.5 ? "rgba(255,214,120," + (0.25 + glow * 0.6) + ")" : PL.theme.shade(0.3),
          stroke: PL.col("warn"), width: 1.8,
          glow: m.P > 0.5 ? PL.col("warn") : null, glowSize: 6 + glow * 22
        });
        D.line(ctx, rx - 10, cy - 10, rx + 10, cy + 10, PL.col("warn"), 1.4);
        D.line(ctx, rx + 10, cy - 10, rx - 10, cy + 10, PL.col("warn"), 1.4);
        D.text(ctx, "R = " + PL.fmt(m.R, 0) + " Ω", rx + 13, cy + 42,
          {color:PL.col("warn"),size:11,align:"right"});
        gR.place(rx, cy);
      } else {
        gR.hide();
        // 空載：把斷口畫出來，「有電壓但沒電流」才看得懂
        D.line(ctx, rx, ty, rx, cy - 22, PL.col("danger"), 2);
        D.line(ctx, rx, cy + 22, rx, by, PL.col("danger"), 2);
        D.disc(ctx, rx, cy - 22, 3, { fill: PL.col("danger") });
        D.disc(ctx, rx, cy + 22, 3, { fill: PL.col("danger") });
        D.text(ctx,compact?"負荷なし":"負荷なし（回路が開いている）",rx-3,cy+4,{color:PL.col("text-dim"),size:11,align:"center",maxWidth:2*lx-6});
      }
      D.text(ctx,"V₂ = "+volts(m.U2)+" V",cx+20,ty-30,{color:PL.col("danger"),size:13,weight:"700"});
      D.text(ctx,"I₂ = "+amps(m.I2),cx+20,currentY,{color:PL.col("danger"),size:12,weight:"700"});

      // 電流流動的點：密度隨電流大小，兩側可以直接比較
      if (layers.has("current") && m.ac) {
        const flow = .5 - .42 * amp;
        const dots = (x0, y0, x1, y1, amps, color) => {
          if (amps <= 1e-6) return;
          const len = Math.hypot(x1 - x0, y1 - y0);
          const gap = PL.clamp(40 - amps * 12, 12, 40);
          const n = Math.floor(len / gap);
          for (let i = 0; i < n; i += 1) {
            const f = ((i + flow) / Math.max(1, n)) % 1;
            D.disc(ctx, x0 + (x1 - x0) * f, y0 + (y1 - y0) * f, 2.4, { fill: color });
          }
        };
        dots(lx, ty, cx - tap, ty, m.I1, PL.col("accent-2"));
        dots(cx - tap, by, lx, by, m.I1, PL.col("accent-2"));
        dots(cx + tap, ty, rx, ty, m.I2, PL.col("danger"));
        dots(rx, by, cx + tap, by, m.I2, PL.col("danger"));
      }

      PL.ui.caption(cv, !m.ac
        ? "直流を入れた場合：鉄心の中の磁束は一定で変化しないので誘導起電力は生じず、二次コイルにはまったく出力がありません。一次コイルには導線の抵抗しかなく、電流が大きすぎて焼けてしまいます。変圧器が変えられるのは交流だけです。"
        : !m.loaded
          ? "負荷なしの場合：二次コイルには電圧 V₂ がありますが、回路が開いているので電流は流れず、入力の電力もほぼ 0 です。電圧と電流は別のものです。"
          : "巻き数の比で電圧の比が決まり、電圧の比で電流の比が決まります（逆の比）。理想的な変圧器は電力を生みも消費もしません：P₁ = P₂。");
    }

    function update() {
      const m = model();
      draw();
      rVs.set(m.U2, 1); rIs.set(m.I2, 2); rIp.set(m.ac ? m.I1 : "大きすぎる", 2); rP.set(m.ac ? m.P : null, 1);

      cz.set(0, m.ac ? "V₁ " + PL.fmt(m.U1, 0) + "V　×" + PL.fmt(m.ratio, 2) + " →　V₂ " + PL.fmt(m.U2, m.U2<10?2:1) + "V" : "V₁ " + PL.fmt(m.U1, 0) + "V（直流）→　V₂ 0V");
      cz.set(1, m.ac ? "I₂ " + PL.fmt(m.I2, 2) + "A　×" + PL.fmt(m.ratio, 2) + " →　I₁ " + PL.fmt(m.I1, 2) + "A" : "I₂ 0A、I₁ を抑えるのは導線の抵抗だけ");
      cz.set(2, m.ac ? "P₂ " + PL.fmt(m.P, 1) + "W　=　P₁ " + PL.fmt(m.P, 1) + "W" : "P₂ 0W、P₁ はすべてコイルの熱になる");

      if (!m.ac) vd.set("直流：磁束が変わらず二次側に出力なし。一次コイルも焼ける", "bad");
      else if (!m.loaded) vd.set("負荷なし：電圧はあるが電流はない", "warn");
      else if (Math.abs(m.ratio - 1) < 1e-9) vd.set("絶縁変圧器 1:1（電圧は同じで、回路が分かれている）", "ok");
      else if (m.ratio > 1) vd.set("電圧を上げる 1:" + PL.fmt(m.ratio, 2) + "（電圧が上がり、電流が下がる）", "ok");
      else vd.set("電圧を下げる " + PL.fmt(1 / m.ratio, 2) + ":1（電圧が下がり、電流が上がる）", "ok");
    }

    const anim = PL.loop(dt => { if (dt) t += dt; update(); }, 40);
    cv.onResize(update); update(); anim.start();
    return { stop() { anim.stop(); cv.destroy(); }, rerender: update };
  }});

  /* 質譜儀。正離子向下，B 入紙面，半圓向右折返底片，2r ∝ m。 */
  PL.register("mass-spec", { build(root) {
    const L = PL.ui.layout(root, { chrome: "quiet" });
    const cv = PL.canvas.create(L.canvasWrap, 0.7, 800, { minH: 448 });
    let y = 0, ang = 0, phase = "acc", wait = 0, marks = [];
    const sE = PL.ui.slider(L.controls, { label: "選別器の電場 E", min: 10, max: 80, step: 5, value: 40, unit: "kV/m", digits: 0, onInput: newFilm });
    const sB = PL.ui.slider(L.controls, { label: "磁場 B", min: 0.1, max: 0.6, step: 0.05, value: 0.3, unit: "T", digits: 2, onInput: newFilm });
    const sM = PL.ui.slider(L.controls, { label: "イオンの質量 m", min: 10, max: 60, step: 1, value: 20, unit: "u", digits: 0, onInput: reset });
    const row = PL.ui.buttonRow(L.controls);
    PL.ui.button(row, "イオンを打ちこむ", () => { reset(); anim.start(); }, { primary: true });
    PL.ui.button(row, "フィルムを新しくする", () => { marks = []; draw(); });
    PL.ui.note(L.controls, "v = E/B のイオンだけが速度選別器をまっすぐ通ります。磁場に入ると r = mv/qB、着く位置は入口から 2r ∝ m です。どのイオンも電荷は +e。m = 20 と 22 を試します。ネオンの 2 つの同位体で、昔もこうして分けられました。");
    const rV = PL.ui.readout(L.readouts, { label: "選ばれる速さ v=E/B", unit: "×10⁵ m/s" });
    const rR = PL.ui.readout(L.readouts, { label: "回転半径 r", unit: "cm" });
    const rLand = PL.ui.readout(L.readouts, { label: "入口から着く位置まで 2r", unit: "cm" });      // 只放數值：以前寫「2r = 8.00」，網站自己量關係時讀到的是那個 2
    const MQ = 1.0364e-3;                                                  // 1 u ÷ e，配上 kV/m、T、cm 的換算
    const rUnits = () => MQ * sM.get() * sE.get() / (sB.get() * sB.get());     // r = mv/qB = mE/(qB²)，單位 cm
    // 兩台電源的旋鈕上下拖改 E、B；底片上的預測落點左右拖＝換一種質量的離子（落點 2r ∝ m）
    const gE = PL.ui.handle(cv, relGrip(sE, 0.5, "選別器の電圧のつまみ（上下に引いて E を変える）"));
    const gB = PL.ui.handle(cv, relGrip(sB, 0.004, "電磁石の電流のつまみ（上下に引いて B を変える）"));
    let msg = null;
    const gM = PL.ui.handle(cv, { slider: sM, label: "着く位置（左右に引いてイオンの質量 m を変える）", toValue: x => (x - msg.sx) / (2 * msg.U) * sB.get() * sB.get() / (MQ * sE.get()) });
    function geo() {
      const W = cv.W, H = cv.H, s = PL.clamp(Math.min(W / 800, H / 560), 0.5, 1.6);
      const sx = Math.round(W * 0.16), srcTop = 12 * s, srcH = Math.max(29, 40 * s), plateY = Math.round(H * 0.445);
      const accY = srcTop + srcH + Math.max(12,14 * s), selTop = accY + Math.max(22,22 * s), selBot = plateY - 16 * s;
      return { W, H, s, sx, srcTop, srcH, plateY, accY, selTop, selBot, x0: sx - 36 * s, x1: W - 16, yE: plateY + 7, y1: H - Math.max(20,32 * s), U: 9.2 * s };              // U：畫面上 1 cm 是幾個像素
    }
    const arcPt = (G, r, th) => ({ x: G.sx + r - r * Math.cos(th), y: G.yE + r * Math.sin(th) });
    function endAngle(G, r) {
      // 求軌跡首次觸及腔壁的角度。保留端部圓角，不能把離開磁場的點當作底片落點。
      const rr = Math.min(90 * G.s, (G.y1 - G.yE) * .45), clearance = 5;
      const outside = a => {
        const p = arcPt(G, r, a);
        const dx = Math.max(0, G.x0 + rr - p.x, p.x - G.x1 + rr), dy = Math.max(0, p.y - G.y1 + rr);
        return Math.hypot(dx, dy) > rr - clearance;
      };
      if (G.sx + 2 * r <= G.x1 - clearance && G.yE + r <= G.y1 - rr) return Math.PI;
      for (let i = 1; i <= 96; i++) {
        let lo = Math.PI * (i - 1) / 96, hi = Math.PI * i / 96;
        if (outside(hi)) {
          for (let j = 0; j < 14; j++) {
            const mid = (lo + hi) / 2;
            if (outside(mid)) hi = mid; else lo = mid;
          }
          return lo;
        }
      }
      return Math.PI;
    }
    function reset() { const G = geo(); y = G.srcTop + G.srcH; ang = 0; phase = "acc"; wait = 0; }
    function newFilm() { marks = []; reset(); }
    reset();
    const dPath = (ctx, x, yy, w, h, r) => {          // 上緣平直、下緣圓角（D 形磁極）
      r = Math.max(0, Math.min(r, w / 2, h)); ctx.beginPath(); ctx.moveTo(x, yy); ctx.lineTo(x + w, yy); ctx.lineTo(x + w, yy + h - r);
      ctx.arcTo(x + w, yy + h, x + w - r, yy + h, r); ctx.lineTo(x + r, yy + h); ctx.arcTo(x, yy + h, x, yy + h - r, r); ctx.closePath();
    };
    function draw() {
      const { ctx } = cv; cv.clear(); D.bg(cv);
      const G = geo(), { W, H, s, sx, plateY, selTop, selBot, x0, x1, yE, y1, U } = G;
      const AP = PL.apparatus, Lt = PL.theme.isLight();
      const E = sE.get(), B = sB.get(), v = E / B, ru = rUnits(), r = ru * U, thEnd = endAngle(G, r);
      AP.labRoom(ctx, W, H, H - 18 * s, {});
      // 電磁鐵：銅線圈包著鐵磁極，磁極面就在離子飛行平面的後方
      const rr = Math.min(90 * s, (y1 - yE) * 0.45), cw = 10 * s;
      AP.contactShadow(ctx, (x0 + x1) / 2, y1 + cw + 4, (x1 - x0) * 0.5);
      dPath(ctx, x0 - cw, yE - 4, x1 - x0 + cw * 2, y1 - yE + cw + 4, rr + cw);
      const cg = ctx.createLinearGradient(0, yE, 0, y1 + cw);
      cg.addColorStop(0, "rgb(216,146,80)"); cg.addColorStop(1, "rgb(138,80,34)");
      ctx.fillStyle = cg; ctx.fill(); ctx.strokeStyle = "rgba(60,30,10,0.6)"; ctx.lineWidth = 1; ctx.stroke();
      ctx.strokeStyle = "rgba(92,50,18,0.4)";
      for (let k = 1; k < 3; k++) { const d = k * cw / 3; dPath(ctx, x0 - cw + d, yE - 4, x1 - x0 + cw * 2 - 2 * d, y1 - yE + cw + 4 - d, rr + cw - d); ctx.stroke(); }
      dPath(ctx, x0, yE, x1 - x0, y1 - yE, rr);
      const pg = ctx.createLinearGradient(x0, yE, x1, y1);
      pg.addColorStop(0, Lt ? "rgb(150,158,172)" : "rgb(84,92,106)"); pg.addColorStop(1, Lt ? "rgb(102,110,124)" : "rgb(48,54,66)");
      ctx.fillStyle = pg; ctx.fill();
      PL.theme.note(ctx, Lt ? "rgb(124,132,146)" : "rgb(64,70,84)", x0, yE, x1 - x0, y1 - yE);
      const bN = (B - 0.1) / 0.5, sp = Math.max(16, Math.round((46 - bN * 20) * s));
      ctx.save(); dPath(ctx, x0, yE, x1 - x0, y1 - yE, rr); ctx.clip();
      ctx.strokeStyle = "rgba(226,232,244," + PL.fmt(0.2 + bN * 0.25, 2) + ")"; ctx.lineWidth = 1; ctx.beginPath();
      for (let x = x0 + sp / 2; x < x1; x += sp) for (let yy = yE + sp / 2; yy < y1; yy += sp) { ctx.moveTo(x - 3.5, yy - 3.5); ctx.lineTo(x + 3.5, yy + 3.5); ctx.moveTo(x - 3.5, yy + 3.5); ctx.lineTo(x + 3.5, yy - 3.5); }
      ctx.stroke(); ctx.restore();
      const narrow = W < 570;
      // 離子源：氣體由細管送入，燈絲把它游離
      const sw=Math.max(62,68*s);
      AP.steel(ctx, Math.max(4,sx-sw/2-23*s), G.srcTop + G.srcH * 0.42, 24 * s, Math.max(4,6*s), 0);
      AP.steel(ctx, sx - sw/2, G.srcTop, sw, G.srcH, -24);
      PL.theme.note(ctx, "rgb(112,122,138)", sx - sw/2, G.srcTop, sw, G.srcH);
      D.text(ctx, "イオン源", sx, G.srcTop + G.srcH * 0.49, { color: "#f4f6fa", size: 11, align: "center", weight: "700" });
      D.disc(ctx, sx, G.srcTop + G.srcH - 6 * s, 2.5, { fill: "#ffb070", glow: "#ff9040", glowSize: 8 });
      // 加速電極：兩片之間留一道狹縫
      AP.steel(ctx, sx - 32 * s, G.accY, 27 * s, 5, 0); AP.steel(ctx, sx + 5 * s, G.accY, 27 * s, 5, 0);
      D.text(ctx, "加速", sx - 38 * s, G.accY + 6, { color: PL.col("text-dim"), size: 10.5, align: "right" });
      // 速度選擇器：左板 −、右板 +（E 向左）；兩板之間 B 穿入畫面
      const pw = Math.max(4,7*s), gx = Math.max(15,18*s), sh = selBot - selTop;
      ctx.fillStyle = "rgba(149,117,205,0.14)"; ctx.fillRect(sx - gx, selTop, gx * 2, sh);
      ctx.save(); ctx.strokeStyle = "rgba(149,117,205," + PL.fmt(0.35 + bN * 0.4, 2) + ")"; ctx.lineWidth = 1; ctx.beginPath();
      const sps = Math.max(12, (30 - bN * 14) * s);
      for (let yy = selTop + sps / 2; yy < selBot; yy += sps) [-0.5, 0.5].forEach(f => { const x = sx + f * gx; ctx.moveTo(x - 2.5, yy - 2.5); ctx.lineTo(x + 2.5, yy + 2.5); ctx.moveTo(x - 2.5, yy + 2.5); ctx.lineTo(x + 2.5, yy - 2.5); });
      ctx.stroke(); ctx.restore();
      const nE = 2 + Math.round((E - 10) / 70 * 4);
      for (let i = 0; i < nE; i++) { const yy = selTop + (i + 0.5) * sh / nE; D.arrow(ctx, sx + gx - 3, yy, sx - gx + 3, yy, { color: "rgba(255,190,80,0.8)", width: 1.2, head: 4 }); }
      AP.steel(ctx, sx - gx - pw, selTop, pw, sh, -12); AP.steel(ctx, sx + gx, selTop, pw, sh, 8);
      ctx.fillStyle = "rgba(80,130,220,0.7)"; ctx.fillRect(sx - gx - 2, selTop, 2, sh);
      ctx.fillStyle = "rgba(220,80,70,0.7)"; ctx.fillRect(sx + gx, selTop, 2, sh);
      D.text(ctx, "−", sx - gx - pw - 8 * s, selTop + 14, { color: "#5aa2ff", size: 14, align: "center", weight: "800" });
      D.text(ctx, "+", sx + gx + pw + 8 * s, selTop + 14, { color: "#ff6b6b", size: 14, align: "center", weight: "800" });
      // 速率不對的離子被推到板上（淡虛線）：太快偏向 + 板、太慢偏向 − 板
      ctx.save(); ctx.setLineDash([2, 3]); ctx.lineWidth = 1.2;
      ctx.strokeStyle = "rgba(255,120,120,0.6)"; ctx.beginPath(); ctx.moveTo(sx, selTop); ctx.quadraticCurveTo(sx, selTop + sh * 0.45, sx + gx - 1, selTop + sh * 0.72); ctx.stroke();
      ctx.strokeStyle = "rgba(120,170,255,0.6)"; ctx.beginPath(); ctx.moveTo(sx, selTop); ctx.quadraticCurveTo(sx, selTop + sh * 0.35, sx - gx + 1, selTop + sh * 0.56); ctx.stroke();
      ctx.restore();
      const lx = sx + gx + pw + Math.max(12,16*s);
      const lineH = Math.max(16, 16 * s), last = plateY - 51, formulaY = last - (narrow ? 0 : lineH);
      D.text(ctx, "速度選別器", lx, formulaY - lineH, { color: PL.col("text"), size: 12, weight: "700" });
      D.text(ctx, "qE = qvB ⇒ v = E/B", lx, formulaY, { color: PL.col("text-dim"), size: 11 });
      if (!narrow) D.text(ctx, "速すぎると + の板に、遅すぎると − の板に当たる", lx, last, { color: PL.col("text-dim"), size: 10.5 });
      // 底片（偵測板）：水平橫在磁場區頂端，入口處留一道狹縫
      const fy = plateY - 4, fh = 8;
      AP.steel(ctx, x0 - cw, fy - 3, sx - 5 - (x0 - cw), fh + 6, -6);
      AP.steel(ctx, sx + 5, fy - 3, x1 + cw - sx - 5, fh + 6, -6);
      ctx.fillStyle = Lt ? "rgb(222,226,212)" : "rgb(176,182,168)"; ctx.fillRect(sx + 6, fy, x1 - sx - 6, fh);
      PL.theme.note(ctx, "rgb(206,210,196)", sx + 6, fy, x1 - sx - 6, fh);
      ctx.strokeStyle = "rgba(60,64,70,0.6)"; ctx.lineWidth = 1; ctx.beginPath();
      for (let d = 5; sx + d * U < x1 - 4; d += 5) { const x = Math.round(sx + d * U) + 0.5; ctx.moveTo(x, fy + fh); ctx.lineTo(x, fy + fh - (d % 10 === 0 ? 5 : 3)); }
      ctx.stroke();
      // 底片刻度：離入口幾公分
      for (let d = 10; sx + d * U < x1 - 26; d += 10) D.text(ctx, d + (d === 10 ? " cm" : ""), sx + d * U, plateY - 24, { color: PL.col("text-dim"), size: 10.5, align: "center" });
      D.text(ctx, "フィルム", narrow?sx-7:sx-gx-pw-5, narrow ? plateY + 36 : plateY - 24, { color: narrow?"#eef2fa":PL.col("text-dim"), size: 10.5, align: "right", weight: "700" });
      const lanes = [-Infinity, -Infinity, -Infinity];
      [...marks].sort((a, b) => a.r - b.r).forEach(mk => {
        const mxp = sx + 2 * mk.r * U;
        if (mxp > x1 - 6) return;
        ctx.fillStyle = "rgba(46,30,70,0.88)"; ctx.fillRect(mxp - 2, fy, 4, fh);
        const tx=PL.clamp(mxp,sx+16,x1-18), row = lanes.findIndex(pos => tx > pos + 35);
        if (row < 0) return;
        lanes[row] = tx;
        const tag = plateY + 39 + row * 17;
        D.rect(ctx,tx-16,tag-11,32,15,{r:4,fill:"#233444"});
        D.text(ctx, mk.m + " u", tx, tag, { color: "#e4f3ff", size: 10.5, align: "center", weight: "700" });
      });
      // 預測軌跡（虛線）與離子本身
      // 以虛線表示理論軌跡，實線只追到離子當前位置；底片上的黑色痕跡另由實際命中累積。
      const reaches = thEnd >= Math.PI - 1e-9;
      ctx.save(); ctx.strokeStyle = "#ffe08a"; ctx.setLineDash([6, 4]); ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(sx, G.srcTop + G.srcH); ctx.lineTo(sx, yE); ctx.stroke();
      ctx.beginPath(); ctx.arc(sx + r, yE, r, Math.PI, Math.PI - thEnd, true); ctx.stroke(); ctx.restore();
      if (reaches && r > 28) {
        const offset = Math.min(r * .43, 42);
        D.line(ctx, sx + r, yE, sx + r, yE + r, "rgba(255,243,190,.83)", 1.4, [3, 4]);
        D.disc(ctx, sx + r, yE, 2.6, { fill: "#fff1b0" });
        if (r > 48) D.text(ctx, "r", sx + r + 10, yE + r - offset, { color: "#fff4cf", weight: "700", size: 12 });
      }
      const keyX = x0 + Math.min(85*s,(x1-x0)*.12), keyY = y1 - (narrow ? 32 : 24);
      const dx = reaches ? "2r = " + PL.fmt(2 * ru, 1) + " cm" : "半径が大きすぎる：容器の壁に当たった";
      D.line(ctx,keyX,keyY-4,keyX+24,keyY-4,"#ffe08a",2,[5,4]);
      D.text(ctx, "予測の軌道", keyX + 30, keyY, {color:"#fff1bf",weight:"700",size:11});
      D.text(ctx, dx, keyX, keyY - 18, {color:"#fff0bf",weight:"700",size:12});
      D.text(ctx, "磁場の領域 B ⊗（電磁石の磁極）", x1 - 54*s, narrow ? keyY+19 : keyY, {color:"#eef2fa",size:11,align:"right",weight:"700"});
      const inArc = phase !== "acc" && phase !== "sel", th = Math.min(ang, thEnd);
      const ip = inArc ? arcPt(G, r, th) : { x: sx, y };
      ctx.save(); ctx.strokeStyle = "rgba(120,190,255,0.75)"; ctx.lineWidth = 2.2; ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(sx, G.srcTop + G.srcH);
      if (inArc) { ctx.lineTo(sx, yE); ctx.arc(sx + r, yE, r, Math.PI, Math.PI - th, true); } else ctx.lineTo(sx, y);
      ctx.stroke(); ctx.restore();
      D.disc(ctx, ip.x, ip.y, 5, { fill: "#9ad6ff", glow: "#5aa2ff", glowSize: 9 });
      if (phase === "arc") { const cx = sx + r, fl = Math.min(22 * s, r * 0.8); D.arrow(ctx, ip.x, ip.y, ip.x + (cx - ip.x) / r * fl, ip.y + (yE - ip.y) / r * fl, { color: "#ffc766", width: 2, label: "F", lsize: 10 }); }
      if (phase === "hit") D.disc(ctx, ip.x, ip.y, 6, { fill: "#fff0b0", glow: "#ffd27a", glowSize: 16 });
      msg = { sx, U }; if (reaches) { gM.place(sx + 2*r,plateY); D.ring(ctx,sx+2*r,plateY,5,"#ffd364",2); } else gM.hide();
      if (phase === "land") D.disc(ctx, sx + 2 * r, plateY, 7, { fill: "rgba(255,236,160,0.9)", glow: "#ffe08a", glowSize: 16 });
      // 右上方兩台電源：選擇器電壓（E）與電磁鐵電流（B）
      const px0 = W < 600 ? Math.min(W - 203, lx + 24) : lx + 150 * s;
      const bw = Math.min(Math.max(130, 150 * s), (W - 16 - px0 - 12) / 2), h = Math.max(54, 50 * s);
      if (bw >= 80) { const factor = PL.clamp(Math.min(bw / 116, h / 56), .6, 1), kx = 11 * factor + PL.clamp(.15 * h, 5 * factor, 10), ky = 16 * s + 10 * factor + PL.clamp(.36 * h, 12 * factor, 24) / 2; gE.place(px0 + bw - kx, ky); gB.place(px0 + 2 * bw + 12 - kx, ky); } else { gE.hide(); gB.hide(); }
      if (bw >= 80) {
        const top = 16 * s;
        const e1 = AP.powerSupply(ctx, px0, top, bw, h, E + " kV/m", { label: "選別器の電場", knob: (E - 10) / 70 });
        const e2 = AP.powerSupply(ctx, px0 + bw + 12, top, bw, h, PL.fmt(B, 2) + " T", { label: "電磁石の磁場", knob: bN, color: "rgb(130,230,255)" });
        AP.cable(ctx, [e1.red, { x: e1.red.x, y: top + h + 8 * s }, { x: px0 - 8, y: top + h + 8 * s }, { x: sx + gx + pw / 2, y: selTop }], "rgb(186,54,48)", 2.2, 3);
        AP.cable(ctx, [e1.black, { x: e1.black.x, y: top + h + 15 * s }, { x: px0 - 16, y: top + h + 15 * s }, { x: sx - gx - pw / 2, y: selTop }], "rgb(40,44,52)", 2.2, 3);
        if (W >= 600 && plateY - (top+h) > 122+Math.max(0,23*(s-1))) {
          // Keep both lines inside the card, clear of the magnet leads.
          const msg1 = "フィルムの感光のあと：着く位置は入口から 2r ∝ m", msg2 = "質量を変えて何回か打ちこむと、同位体が 1 列に並ぶ";
          const ix = lx + 116, iy = top + h + 19 * s;
          const iw = 22 + Math.max(D.labelWidth(ctx, msg1, 10.5, "700"), D.labelWidth(ctx, msg2, 10));
          AP.infoCard(ctx, ix, iy, iw, 36);
          D.text(ctx, msg1, ix + 10, iy + 14, { color: PL.col("text"), size: 10.5, weight: "700" });
          D.text(ctx, msg2, ix + 10, iy + 29, { color: PL.col("text-dim"), size: 10 });
        }
        AP.cable(ctx, [e2.red, { x: x1 - 44 * s, y: top + h + 11 }, { x: x1 - 44 * s, y: yE - 2 }], "rgb(186,54,48)", 2.2, 6);
        AP.cable(ctx, [e2.black, { x: x1 - 22 * s, y: top + h + 5 }, { x: x1 - 22 * s, y: yE - 2 }], "rgb(40,44,52)", 2.2, 6);
      }
      // 在選擇器中，向左的電力與向右的磁力等大，正離子不偏轉。
      const balanceX = narrow ? W*.735 : W*.68, balanceY = plateY-61;
      if (balanceX - lx > 142 && plateY - 102 * s > 76 * s) {
        const arm = Math.min(1.1*s,1,(balanceX-lx-113)/75) * (25 + 50*E/80);
        D.arrow(ctx, balanceX, balanceY, balanceX - arm, balanceY, { color: PL.col("warn"), width: 2.4, head: 7 });
        D.arrow(ctx, balanceX, balanceY, balanceX + arm, balanceY, { color: PL.col("accent-2"), width: 2.4, head: 7 });
        D.disc(ctx, balanceX, balanceY, 4, { fill: PL.col("text") });
        D.text(ctx, "qE", balanceX - arm, balanceY - 7, { color: PL.col("warn"), size: 11, align: "center", weight: "700" });
        D.text(ctx, "qvB", balanceX + arm, balanceY - 7, { color: PL.col("accent-2"), size: 11, align: "center", weight: "700" });
      }
      rV.set(v / 100, 2); rR.set(ru, 1); rLand.set(2 * ru, 1);
      cv.state = { G, marks, thEnd, phase, r, th, ip, inArc };
    }
    function addMark() { const m = sM.get(); if (!marks.some(mk => Math.abs(mk.m - m) < 1e-6)) marks.push({ r: rUnits(), m }); }
    const anim = PL.loop(dt => {
      if (dt) {
        const G = geo(), r = rUnits() * G.U, vpx = 170 * G.s;
        if (phase === "acc") { y += (60 * G.s + 4 * (y - G.srcTop - G.srcH)) * dt; if (y >= G.selTop) { y = G.selTop; phase = "sel"; } }
        else if (phase === "sel") { y += vpx * dt; if (y >= G.yE) { y = G.yE; phase = "arc"; ang = 0; } }
        else if (phase === "arc") {
          ang += vpx / r * dt;
          const te = endAngle(G, r);
          if (ang >= te) { ang = te; wait = 0; if (te >= Math.PI - 1e-9) { phase = "land"; addMark(); } else phase = "hit"; }
        } else { wait += dt; if (wait > 1.1) reset(); }
      }
      draw();
    });
    cv.onResize(draw); anim.start();
    return { stop() { anim.stop(); cv.destroy(); }, rerender: draw };
  }});
})();

(function () {
  "use strict";
  const PL = window.PhysicsLab, D = PL.draw, TAU = PL.TAU;
  const AP = PL.apparatus;
  const color = () => PL.col("m-color", "#35e0cf");
  /* 雙棒導軌。 */
  PL.register("rail-rods", { build(root) {
    const L = PL.ui.layout(root, { controls: "bottom", chrome: "quiet" });
    const cv = PL.canvas.create(L.canvasWrap, 0.62, 780, { minH: 495 });
    const AP = PL.apparatus;
    const c = color();

    const sB = PL.ui.slider(L.controls, { label: "磁場 B", min: 0.2, max: 2, step: 0.1, value: 1.2, unit: "T", digits: 1 });
    const sR = PL.ui.slider(L.controls, { label: "回路の抵抗 R", min: 0.5, max: 6, step: 0.5, value: 1, unit: "Ω", digits: 1 });
    const sV0 = PL.ui.slider(L.controls, { label: "棒 1 の初速度 v₀", min: 1, max: 6, step: 0.5, value: 3, unit: "m/s", digits: 1, onInput: reset });
    PL.ui.note(L.controls,
      "棒 1 が磁場の中で磁力線を横切ると、回路に誘導電流が流れます。速い棒は磁場から受ける力でブレーキがかかり、遅い棒は押されます。" +
      "v–t グラフの 2 本の線が同じ水平線に近づくことに注目します。それが運動量保存で計算した共通の速さで、" +
      "B や R を変えると、2 本の棒が同じ速さになるまでの時間が変わります。速い棒が先に遅い棒に追いついてぶつかると、衝突でも運動エネルギーが失われます。ジュール熱に数えるのは電流によって生じる熱だけです。");

    const rEmf = PL.ui.readout(L.readouts, { label: "誘導起電力 ε", unit: "V" });
    const rI = PL.ui.readout(L.readouts, { label: "誘導電流 I", unit: "A" });
    const rF = PL.ui.readout(L.readouts, { label: "磁場から受ける力 F", unit: "N" });
    const rQ = PL.ui.readout(L.readouts, { label: "これまでに出たジュール熱", unit: "J" });

    /* 物理參數：導軌間距 L=0.8 m，兩棒質量各 1 kg，導軌光滑 */
    const Lm = 0.8, M1 = 1, M2 = 1;
    // 棒1 的起點。間距要比「靠磁場收斂要多滑的距離」v₀·R/(2B²L²) 長：一打開的設定是 1.6 m，
    // 兩條線才會慢慢靠攏；以前的設定要滑 7 m，0.4 秒就撞在一起，看不到收斂
    const START = 0.6, SPAN = 4, CONTACT = 0.3;
    // 導軌長度對應的像素比例：窄螢幕縮小，畫面上至少看得到 5.2 m 的導軌，兩棒不會還沒追上就跑出去
    const pxPerM = () => PL.clamp((cv.W - 96) / 5.2, 1, 110);
    let v1 = 0, v2 = 0, x1 = 0, x2 = 0, t = 0, settled = 0, impactLoss = 0, vStar = 0, KE0 = 0;
    let history = [];

    function reset() {
      v1 = sV0.get(); v2 = 0;
      KE0 = 0.5 * M1 * v1 * v1;
      vStar = M1 * v1 / (M1 + M2);
      x1 = START; x2 = 2.6; impactLoss = 0;    // 公尺
      t = 0; settled = 0; history = [[0, v1, v2]];
    }
    reset();

    // 推棒1：抓它的速度箭頭左右拉設定初速 v₀；一抓就回到起點（一次性運動，拖曳只改初始條件）
    let startDrag=null;
    const grip = PL.ui.handle(cv, { slider: sV0, label: "棒 1 の速度の矢印（左右に引いて初速度 v₀ を決める）", onGrab:()=>{startDrag=null;reset();drawScene();}, onRelease:()=>{startDrag=null;},toValue:x=>{if(!startDrag)startDrag={x,v:sV0.get()};return startDrag.v+(x-startDrag.x)/16;} });
    function drawScene() {
      const { ctx, W, H } = cv; cv.clear(); D.bg(cv);
      const B = sB.get(), R = sR.get();
      const emf = B * Lm * (v1 - v2), I = emf / R, F = B * Lm * I;
      const rail1 = 78, rail2 = 234, rx0 = 56, rx1 = W - 40;
      // 弱磁場下兩棒可能在到達畫面右邊時仍有速度差，讓視窗跟著它們前進。
      const offset = Math.max(0, x2 - (rx1 - rx0) / pxPerM() + 0.6);
      const mToPx = x => rx0 + (x - offset) * pxPerM();

      /* 俯視的實驗桌：導軌下方鋪一整片磁鐵，磁場垂直穿入桌面（×） */
      AP.deskTop(ctx,0,0,W,271);
      const mg = ctx.createLinearGradient(0, rail1, 0, rail2);
      const strength=B/2;
      mg.addColorStop(0,`rgb(${60+18*strength},70,${83+45*strength})`);mg.addColorStop(1,`rgb(42,48,${58+24*strength})`);
      ctx.fillStyle = mg; ctx.fillRect(rx0 - 10, rail1 + 4, rx1 - rx0 + 20, rail2 - rail1);
      PL.theme.note(ctx, "rgb(58,63,75)", rx0 - 10, rail1 + 4, rx1 - rx0 + 20, rail2 - rail1);
      ctx.save();
      ctx.strokeStyle=`rgba(227,205,255,${.3+strength*.51})`;ctx.lineWidth=1.5;
      const gapX=46-20*strength;
      for (let y = rail1 + 22; y < rail2 - 6; y += 30) {
        for (let x=rx0+17; x<rx1;x+=gapX) {
          ctx.beginPath();
          ctx.moveTo(x - 4, y - 4); ctx.lineTo(x + 4, y + 4);
          ctx.moveTo(x + 4, y - 4); ctx.lineTo(x - 4, y + 4);
          ctx.stroke();
        }
      }
      ctx.restore();

      // 兩條導軌（鋼條）
      AP.steel(ctx, rx0, rail1, rx1 - rx0, 7, 4);
      AP.steel(ctx, rx0, rail2, rx1 - rx0, 7, 4);
      // 導軌上的半公尺刻度跟著視窗移動，兩棒同速後仍看得出在前進。
      for (let px = mToPx(Math.ceil(offset * 2) / 2); px < rx1; px += pxPerM() / 2) {
        D.line(ctx, px, rail2 + 2, px, rail2 + 6, "rgba(30,40,50,0.6)", 1);
      }

      // 導體棒：1 號（主色）、2 號（紫）
      const rod = (xm, tint, lab) => {
        const px = mToPx(xm);
        const cg = ctx.createLinearGradient(px - 6, 0, px + 6, 0);
        cg.addColorStop(0, "rgb(150,86,40)"); cg.addColorStop(0.45, "rgb(236,170,110)"); cg.addColorStop(1, "rgb(140,80,36)");
        ctx.fillStyle = cg; AP.rrPath(ctx, px - 6, rail1 - 8, 12, rail2 - rail1 + 16, 5); ctx.fill();
        ctx.strokeStyle = "rgba(60,30,10,0.7)"; ctx.lineWidth = 1; ctx.stroke();
        ctx.fillStyle = tint; ctx.fillRect(px - 6, rail1 - 8, 12, 6); ctx.fillRect(px - 6, rail2 + 2, 12, 6);
        const near = Math.abs(x2 - x1) * pxPerM() < 40, left = lab === "棒 1";      // 兩棒靠在一起時，名字往兩邊讓
        D.text(ctx, lab, px, rail2 + 24, { color: tint, size: 10.5, align: near ? (left ? "right" : "left") : "center", weight: "700" });
        return px;
      };
      // 棒寬畫成 12 px，接觸時兩個內緣正好相接。
      const inset = CONTACT / 2 - 6 / pxPerM();
      const p1 = rod(x1 + inset, c, "棒 1");
      const p2 = rod(x2 - inset, PL.col("accent-3"), "棒 2");
      const spaces = [[rx0, p1 - 8], [p1 + 8, p2 - 8], [p2 + 8, rx1]];
      const [from, to] = spaces.reduce((a, b) => b[1] - b[0] > a[1] - a[0] ? b : a);
      const tag = to-from>185?"磁石：B は机の面に垂直で奥向き（×）":"B ×";
      const tagW=Math.min(to-from-2,tag==="B ×"?38:170);
      D.rect(ctx,to-tagW,rail2-25,tagW,20,{fill:PL.theme.isLight()?"#ece6ff":"#263342",stroke:PL.theme.isLight()?"#8063ab":"#8466ad",r:4});
      D.text(ctx,tag,to-4,rail2-10,
        { color:PL.theme.isLight()?"#472078":"#e5d3ff",size:11,align:"right",weight:"700",maxWidth:tagW-7 });
      // 同速且靠攏時只畫一支共同速度箭頭，其餘時候把相疊的兩支錯開。
      const vk = Math.min(16, (W - p1 - 24) / v1, (W - p2 - 24) / Math.max(0.01, v2));
      const tight = p2 - p1 < v1 * vk + 20;
      D.arrow(ctx, p1, rail1 - 22, p1 + v1 * vk, rail1 - 22, { color: c, width: 2.2, label: tight && settled ? "v*" : "v", lsize: 10 });
      if (v2 * vk > 4 && !(tight && settled)) {
        const y = tight ? rail1 + 55 : rail1 - 22;
        D.arrow(ctx, p2, y, p2 + v2 * vk, y, { color: PL.col("accent-3"), width: 2.2, label: "v", lsize: 10 });
      }
      if (settled) grip.hide(); else grip.place(p1 + v1 * vk, rail1 - 22);
      // 磁力箭頭：快棒受力與運動反向（煞車）、慢棒同向（推動）——兩棒力大小相等、方向相反
      const Flen = Math.min(54,W-p2-20,p1-20,56*Math.abs(F)/(Math.abs(F)+2));
      if (Flen > 9) {
        const dir1 = Math.sign(v1 - v2 || 1);
        D.arrow(ctx, p1, rail1 - 40, p1 - dir1 * Flen, rail1 - 40, { color: PL.col("danger"), width: 2.2, label: "F₁", lsize: 10 });
        D.arrow(ctx, p2, rail1 - 40, p2 + dir1 * Flen, rail1 - 40, { color: PL.col("danger"), width: 2.2, label: "F₂", lsize: 10 });
      }

      // 感應電流：迴路箭頭（只在有電流時出現，方向依相對速度）
      // 棒1向右、B 向內 ⇒ 棒1 內電流往上（畫布 −y），繞外圈回到棒2 往下
      if (Math.abs(I) > 0.02) {
        const sgn = Math.sign(I);
        const midX = (p1 + p2) / 2;
        D.arrow(ctx, midX, rail1 - 8, midX + sgn * 26, rail1 - 8, { color: PL.col("warn"), width: 2 });
        D.arrow(ctx, midX, rail2 + 10, midX - sgn * 26, rail2 + 10, { color: PL.col("warn"), width: 2 });
        A_arrowVert(p1, rail1 + 74, sgn > 0 ? -1 : 1);
        A_arrowVert(p2, rail1 + 74, sgn > 0 ? 1 : -1);
      }
      function A_arrowVert(x, y, dir) {
        D.arrow(ctx, x, y, x, y + dir * 24, { color: PL.col("warn"), width: 2 });
      }

      if (!settled) {
        D.text(ctx,"B = "+PL.fmt(B,1)+" T    R = "+PL.fmt(R,1)+" Ω",W/2,19,{size:11.5,weight:"700",color:PL.col("text"),align:"center"});
      }
      D.text(ctx,"a₁ = "+PL.fmt(-F/M1,2)+" m/s²",W*.25,293,{size:11.5,weight:"700",color:c,align:"center"});
      D.text(ctx,"a₂ = "+PL.fmt(F/M2,2)+" m/s²",W*.75,293,{size:11.5,weight:"700",color:PL.col("accent-3"),align:"center"});

      // v–t 圖：兩棒速度收斂到共同速度
      const bx=45,byB=346,bw=W-79,bh=H-byB-28;
      const g = PL.graph(cv, { x: bx, y: byB, w: bw, h: bh }, { x0: Math.max(0, t - SPAN), x1: Math.max(SPAN, t), y0: 0, y1: Math.max(1.2, sV0.get() * 1.15) });      // 前 4 秒從左邊畫起，之後整個窗往前捲
      g.frame({xlabel:"t (s)"}); g.grid(4,2);
      D.text(ctx,"v (m/s)      v* = "+PL.fmt(vStar,2)+" m/s",bx,325,{color:PL.col("ok"),size:11.5,weight:"700"});
      const win = history.filter(p => p[0] >= t - SPAN);
      if (win.length > 1) {
        g.curve(win.map(p => [p[0], p[1]]), { color: c, width: 2.1 });
        g.curve(win.map(p => [p[0], p[2]]), { color: PL.col("accent-3"), width: 2.1 });
      }
      g.hline(vStar, { color: PL.col("ok"), dash: [5, 4], width: 1.3 });
      if(!t) {
        // 假設磁場與迴路電阻不再改變，先標出預測軌跡。真正開始計時後只留實測。
        const mass=M1+M2, mu=M1*M2/mass, k=(B*Lm)**2/(R*mu), gap=x2-x1-CONTACT, u=v1-v2;
        const hit=k*gap<u ? -Math.log1p(-k*gap/u)/k : Infinity, end=Math.min(SPAN,hit);
        for(const [r,col] of [[M2/mass,c],[-M1/mass,PL.col("accent-3")]]) {
          const path=Array.from({length:121},(_,j)=>{
            const s=end*(j/120)**1.45; return [s,vStar+r*u*Math.exp(-k*s)];
          });
          if(hit<=SPAN) path.push([hit,vStar],[SPAN,vStar]);
          g.curve(path,{color:col,width:2.4,dash:[5,4]});
        }
        const sudden=hit<=SPAN;
        D.text(ctx,sudden?"接触予測 "+PL.fmt(hit,2)+" s":"破線は予測",bx+bw,325,{size:11.5,weight:"700",align:"right",color:PL.col("text-dim"),maxWidth:bw*.43});
      } else D.text(ctx,"t = "+PL.fmt(t,2)+" s",bx+bw,325,{size:11.5,weight:"700",align:"right",color:PL.col("text-dim")});
      g.dot(t,v1,{color:c,glow:c});
      g.dot(t,v2,{color:PL.col("accent-3"),r:3.5});

      // 先撞上的話，兩棒黏在一起也會損失動能，這一部分不屬於迴路的焦耳熱。
      const Q = Math.max(0, KE0 - 0.5 * M1 * v1 * v1 - 0.5 * M2 * v2 * v2 - impactLoss);
      if (settled > 0) {
        const result = W < 460 ? "v* = " + PL.fmt(vStar, 2) + " m/s     I = 0 A"
          : (impactLoss ? "2 本の棒がふれた" : "磁場で運動量のやりとりが終わった") + "：共通の速さ v* = " + PL.fmt(vStar, 2) + " m/s でいっしょに進み、電流は 0";
        D.text(ctx, result, W / 2, 22,
          { color: PL.col("ok"), size: 11.5, align: "center", weight: "700" });
        const energy = impactLoss ? "衝突での損失 " + PL.fmt(impactLoss, 3) + " J、ジュール熱 " + PL.fmt(Q, 3) + " J"
          : "減った運動エネルギー " + PL.fmt(Q, 3) + " J は回路のジュール熱になった";
        D.text(ctx, energy, W / 2, 38,
          { color: PL.col("text-faint"), size: 10.5, align: "center" });
      }

      rEmf.set(Math.abs(emf), 2); rI.set(Math.abs(I), 2); rF.set(Math.abs(F), 2);
      rQ.set(Q, 3);
      cv.state = { v1, v2, x1, x2, F, I, CONTACT, settled, Q };
    }

    const anim = PL.loop(dt => {
      if (dt) {
        t += dt;
        // 質心等速，相對速度 u 滿足 du/dt = −ku。逐格取解析解，快轉或中途調 B、R 時也守恆。
        const mass = M1 + M2, mu = M1 * M2 / mass;
        const k = (sB.get() * Lm) ** 2 / (sR.get() * mu), u = v1 - v2;
        const gap = Math.max(0, x2 - x1 - CONTACT);
        const advance = -u * Math.expm1(-k * dt) / k;
        const dx = Math.min(gap, advance);
        x1 += vStar * dt + M2 / mass * dx;
        x2 += vStar * dt - M1 / mass * dx;
        let next = u * Math.exp(-k * dt);
        if (u > 0 && advance >= gap) {
          // 接觸前 du/dx = −k，碰後完全非彈性合併。圖上在實際撞擊時刻畫出速度跳變。
          const hit = u - k * gap, at = t - dt - Math.log1p(-k * gap / u) / k;
          impactLoss = 0.5 * mu * hit * hit;
          history.push([at, vStar + M2 / mass * hit, vStar - M1 / mass * hit], [at, vStar, vStar]);
          next = 0;
        }
        v1 = vStar + M2 / mass * next;
        v2 = vStar - M1 / mass * next;
        if (next < 0.0005) {    // 已低於電表顯示精度
          v1 = v2 = vStar;
          settled += dt;
          if (settled > 3.4) reset();
        } else settled = 0;
        history.push([t, v1, v2]);
        if (history.length > 1200) history.shift();
      }
      drawScene();
    }, 45);

    cv.onResize(drawScene); drawScene(); anim.start();
    return { stop() { anim.stop(); cv.destroy(); }, rerender: drawScene };
  }});
})();
