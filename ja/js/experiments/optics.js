/* 模組九 · 光學 */
(function () {
  "use strict";
  const PL = window.PhysicsLab, D = PL.draw;
  const MC = () => PL.col("m-color", "#f06292");
  function intersect(p1, d1, p2, d2) {
    const den = d1.x * d2.y - d1.y * d2.x; if (Math.abs(den) < 1e-6) return null;
    const t = ((p2.x - p1.x) * d2.y - (p2.y - p1.y) * d2.x) / den;
    return { x: p1.x + d1.x * t, y: p1.y + d1.y * t };
  }
  const nmRGB = nm => {
    let r = 0, g = 0, b = 0;
    if (nm < 440) { r = -(nm - 440) / 60; b = 1; } else if (nm < 490) { g = (nm - 440) / 50; b = 1; }
    else if (nm < 510) { g = 1; b = -(nm - 510) / 20; } else if (nm < 580) { r = (nm - 510) / 70; g = 1; }
    else if (nm < 645) { r = 1; g = -(nm - 645) / 65; } else { r = 1; }
    return [r, g, b];
  };
  const nmColor = nm => {
    const [r, g, b] = nmRGB(nm);
    return `rgb(${Math.round(r * 255)},${Math.round(g * 255)},${Math.round(b * 255)})`;
  };
  // 畫在台面上的光點／波前用：淺色台是米白底，黃綠色光點會直接消失，所以壓暗一些
  const nmInk = nm => {
    if (!PL.theme.isLight()) return nmColor(nm);
    const [r, g, b] = nmRGB(nm), k = 0.68 * 255;
    return `rgb(${Math.round(r * k)},${Math.round(g * k)},${Math.round(b * k)})`;
  };

  /* 反射與折射（司乃耳定律）
   *
   * 畫面照著課堂那一套走：光具座上的量角圓盤、盤心的半圓形介質、
   * 從左上打進來的雷射筆。學生在教室裡看到的是這些東西，
   * 螢幕上就該是這些東西——角度與光路疊在器材上面，而不是取代它。
   */
  PL.register("snell", { build(root) {
    const L = PL.ui.layout(root, { chrome: "quiet" });
    const cv = PL.canvas.create(L.canvasWrap,.66,780,{minH:254});
    const sTh = PL.ui.slider(L.controls, { label: "入射角 θ₁", min: 0, max: 89, step: 1, value: 35, unit: "°", digits: 0, onInput: () => draw() });
    const sN1 = PL.ui.slider(L.controls, { label: "媒質 1 の屈折率 n₁", min: 1, max: 2.4, step: 0.05, value: 1, unit: "", digits: 2, onInput: () => draw() });
    const sN2 = PL.ui.slider(L.controls, { label: "媒質 2 の屈折率 n₂", min: 1, max: 2.4, step: 0.05, value: 1.5, unit: "", digits: 2, onInput: () => draw() });
    const rTh2 = PL.ui.readout(L.readouts, { label: "屈折角 θ₂", unit: "°" });
    const rTIR = PL.ui.readout(L.readouts, { label: "臨界角 θ_c", unit: "°" });
    // 直接抓雷射筆繞盤心轉：位置換算成與法線的夾角
    let cx0 = 0, cy0 = 0;
    const grip = PL.ui.handle(cv, { slider: sTh, label: "レーザーポインター（入射角）",
      toValue: (x, y) => Math.atan2(Math.abs(x - cx0), Math.max(0.0001, cy0 - y)) * 180 / Math.PI });
    /*
     * 播放時光點沿光路前進。介質裡的光速 v = c / n，頻率不變，
     * 所以進入折射率大的介質後光點變慢、間距（波長）變短——這是折射的成因，
     * 不只是「線轉了個角度」。反射與折射光的亮度依菲涅耳公式分配。
     */
    const clock = PL.motion.clock(() => draw());
    function fresnel(n1, n2, ti, tt) {
      const ci = Math.cos(ti), ct = Math.cos(tt);
      const rs = (n1 * ci - n2 * ct) / (n1 * ci + n2 * ct), rp = (n1 * ct - n2 * ci) / (n1 * ct + n2 * ci);
      return Math.min(1, (rs * rs + rp * rp) / 2);
    }
    function draw() {
      const { ctx, W, H } = cv; cv.clear(); D.bg(cv);
      const A = PL.apparatus;
      const cx = W / 2, cy = H * 0.5;
      cx0 = cx; cy0 = cy;
      const R = Math.min(W*.245,H*.35);
      const th1 = sTh.get() * Math.PI / 180, n1 = sN1.get(), n2 = sN2.get();
      const t = clock.t;

      A.benchTop(ctx, W, H, H - 26);

      // 量角圓盤與盤心的半圓介質
      A.protractor(ctx, cx, cy, R);
      if(n2>1) A.semiCircleGlass(ctx,cx,cy,R*.68);
      if(n1>1) {
        ctx.save();ctx.translate(cx,cy);ctx.scale(1,-1);
        A.semiCircleGlass(ctx,0,0,R*.68);ctx.restore();
      }

      // 界面與法線
      D.line(ctx, cx - R, cy, cx + R, cy, PL.theme.pale(0.5), 1.6);
      D.line(ctx, cx, cy - R - 6, cx, cy + R + 6, PL.theme.pale(0.34), 1, [5, 4]);
      D.text(ctx, "法線", cx + 19, cy - R - 10, { color: PL.col("text-faint"), size: 10 });
      D.text(ctx, "n₁ = " + PL.fmt(n1, 2), cx - R - 12, cy - (th1>1.05?76:20), { color: PL.col("accent-2"), size: 12, align: "right" });
      D.text(ctx, "n₂ = " + PL.fmt(n2, 2), cx - R - 12, cy + 24, { color: MC(), size: 12, align: "right" });

      const Ln = R * 0.98;
      // 雷射筆放在入射線的外端，筆身指向盤心
      const ix = cx - Ln * Math.sin(th1), iy = cy - Ln * Math.cos(th1);
      A.laser(ctx,ix,iy,Math.atan2(cy-iy,cx-ix),{len:Math.min(45,H*.109)});
      grip.place(ix, iy);

      const sinth2 = n1 * Math.sin(th1) / n2;
      const tir = sinth2 > 1+1e-12;
      const th2 = tir ? 0 : Math.asin(Math.min(1,sinth2));
      const Rf = tir ? 1 : fresnel(n1, n2, th1, th2);
      const rx = cx + Ln * Math.sin(th1), ry = cy - Ln * Math.cos(th1);
      const tx = cx + Ln * Math.sin(th2), ty = cy + Ln * Math.cos(th2);

      // 入射：標籤放在光線中段，放在箭頭尖端會壓在盤心上和「折射」疊在一起
      D.arrow(ctx, ix, iy, cx, cy, { color: "#ffe08a", width: 2.4 });
      const deg=180/Math.PI;
      const ticks=(angle,dir,n,color)=>{
        const dx=dir*Math.sin(angle), dy=dir*Math.cos(angle);
        for(let r=15;r<Ln*.79;r+=24/n){
          const x=cx+r*dx,y=cy+r*dy;
          D.line(ctx,x-5*dy,y+5*dx,x+5*dy,y-5*dx,color,1.35);
        }
        ctx.save();ctx.strokeStyle=color;ctx.lineWidth=2;ctx.beginPath();
        const base=dir*Math.PI/2;
        ctx.arc(cx,cy,Math.min(40,R*.44),base-angle,base);
        ctx.stroke();ctx.restore();
      };
      ticks(th1,-1,n1,"#bd7824");
      D.text(ctx,"入射 "+sTh.get()+"°",W-12,H*.24,{align:"right",size:12,color:"#ffc14f",weight:"700"});
      // 反射：亮度依反射率
      if(Rf>0) D.arrow(ctx, cx, cy, rx, ry, { color: "rgba(255,224,138," + (0.25 + 0.75 * Rf).toFixed(2) + ")", width: 1 + 2 * Rf });
      D.text(ctx, "反射 " + Math.round(Rf * 100) + "%", W-12,H*.24+20,{color:"#ffe08a",size:12,align:"right"});   // 光再暗，字也要看得到
      if (!tir) {
        D.arrow(ctx, cx, cy, tx, ty, { color: MC(), width: 1 + 1.6 * (1 - Rf) + 0.4, });
        ticks(th2,1,n2,MC());
        D.text(ctx,"屈折 "+PL.fmt(th2*deg,1)+"°",W-12,cy+40,{align:"right",size:12,weight:"700",color:MC()});
        rTh2.set(th2 * 180 / Math.PI, 1);
      } else {
        D.text(ctx,"全反射！",W-12,cy+40,{color:PL.col("danger"),size:13,align:"right",weight:"700"});
        rTh2.set("全反射");
      }
      rTIR.set(n1 > n2 ? Math.asin(n2 / n1) * 180 / Math.PI : "該当なし");

      // 光點：c 對應畫面速率 150 px/s，頻率固定，間距 = 速率 / 頻率
      const c = 150, f = 6.5, v1 = c / n1, v2 = c / n2;
      const tHit = Ln / v1;                     // 光點走到盤心所需時間
      cv.state = { th1, th2, tir, Rf, tHit };
      PL.motion.flow(ctx, [[ix, iy], [cx, cy]], t * v1, { gap: v1 / f, r: 2.6, front: true });
      if(Rf>0) PL.motion.flow(ctx, [[cx, cy], [rx, ry]], (t - tHit) * v1, { gap: v1 / f, r: 2.2, alpha: 0.2 + 0.8 * Rf, front: true });
      if (!tir) PL.motion.flow(ctx, [[cx, cy], [tx, ty]], (t - tHit) * v2, { gap: v2 / f, color: PL.theme.isLight() ? "#c2185b" : "#ffd1e3", r: 2.4, alpha: 0.25 + 0.75 * (1 - Rf), front: true });
      D.text(ctx, W<510?"v = c/n":"光の速さ v = c/n", cx - R - 12, cy + 44, { color: PL.col("text-faint"), size: 10.5, align: "right" });
      D.text(ctx, (W<510?"v₁ = ":"媒質 1：") + (1 / n1).toFixed(2) + " c", cx - R - 12, cy + 60, { color: PL.col("text-faint"), size: 10.5, align: "right" });
      D.text(ctx, (W<510?"v₂ = ":"媒質 2：") + (1 / n2).toFixed(2) + " c", cx - R - 12, cy + 76, { color: PL.col("text-faint"), size: 10.5, align: "right" });
    }
    cv.onResize(draw); draw();
    return { stop() { clock.stop(); cv.destroy(); }, rerender: draw };
  }});

  /*
   * 單一透鏡或面鏡成的像：放大率為負就是倒立的實像，為正就是正立的虛像；大小看 |m|。
   * 凹透鏡與凸面鏡的虛像一定是縮小的，以前一律寫「正立放大虛像」。
   */
  const imageOf = m => { const k = Math.abs(m); return m > 0 ? (k > 1 ? "正立で拡大した虚像" : "正立で縮小した虚像") : Math.abs(k - 1) < 0.005 ? "倒立で同じ大きさの実像" : k > 1 ? "倒立で拡大した実像" : "倒立で縮小した実像"; };

  /* 透鏡成像
   *
   * 這一版把示意圖換成光具座：導軌上有蠟燭、透鏡與光屏，刻度是真的公分。
   * 原本焦距與物距的單位是 px——學生沒辦法把「200 px」跟課堂上那把
   * 光具座連起來，而這是本實驗最需要的那一步連結。
   *
   * 座標系：導軌左端為 0 cm，全長 BENCH_CM，透鏡固定在 LENS_CM。
   * 垂直與水平共用同一個 pxPerCm，因此可以呼叫 calibrate() 讓尺真的能量。
   */
  PL.register("lens", { build(root) {
    // 光具座需要橫向寬畫面：參數整列移到畫布下方，透鏡、物與像才放得下
    const L = PL.ui.layout(root, { controls: "bottom", chrome: "quiet", instrument: false });
    const cv = PL.canvas.create(L.canvasWrap,.58,780,{minH:292});
    const BENCH_CM = 120, LENS_CM = 45, OBJ_H_CM = 12;
    const sType = PL.ui.select(L.controls, { label: "レンズ", value: "conv", mode: true, options: [{ value: "conv", label: "凸レンズ（光を集める）" }, { value: "div", label: "凹レンズ（光を広げる）" }], onChange: draw });
    const sF = PL.ui.slider(L.controls, { label: "焦点距離 |f|", min: 8, max: 30, step: 1, value: 15, unit: "cm", digits: 0, onInput: draw });
    const sP = PL.ui.slider(L.controls, { label: "物体までの距離 p", min: 10, max: 40, step: 1, value: 34, unit: "cm", digits: 0, onInput: draw });
    const rQ = PL.ui.readout(L.readouts, { label: "像までの距離 q", unit: "cm" });
    const rM = PL.ui.readout(L.readouts, { label: "倍率 m", unit: "" });
    const rType = PL.ui.readout(L.readouts, { label: "像" });
    const rZone = PL.ui.readout(L.readouts, { label: "物体までの距離の範囲" });

    function zoneOf(u, f, conv) {
      if (!conv) return "凹レンズ：いつも正立で縮小した虚像";
      if (Math.abs(u - f) < 0.5) return "p = f：像はできない（平行光線になって出ていく）";
      if (u < f) return "p < f：正立で拡大した虚像（虫めがね）";
      if (Math.abs(u - 2 * f) < 0.5) return "p = 2f：倒立で同じ大きさの実像";
      if (u > 2 * f) return "p > 2f：倒立で縮小した実像（カメラ）";
      return "f < p < 2f：倒立で拡大した実像（プロジェクター）";
    }

    // 直接抓蠟燭在導軌上滑：位置換算成物距（透鏡固定在 LENS_CM）
    let gx1 = 44, gPx = 1;
    const grip = PL.ui.handle(cv, { slider: sP, label: "ろうそく（物体までの距離）",
      toValue: x => LENS_CM - (x - gx1) / gPx });
    /*
     * 播放時光點從燭焰頂端出發，沿三條特殊光線走：平行主軸 → 折向焦點、
     * 通過光心 → 不偏折、通過（或射向）焦點 → 折成平行。
     * 實像處三串光點真的會聚在同一點；虛像時出射光點彼此分開，
     * 只有虛線的反向延長線交在一起——「光屏接不到」就是這個意思。
     */
    const clock = PL.motion.clock(() => draw());

    function draw() {
      const { ctx, W, H } = cv; cv.clear(); D.bg(cv);
      const A = PL.apparatus;
      const conv = sType.get() === "conv";
      const f = sF.get() * (conv ? 1 : -1), u = sP.get();

      const x1 = 44, x2 = W - 44, pxPerCm = (x2 - x1) / BENCH_CM;
      gx1 = x1; gPx = pxPerCm;
      const X = cm => x1 + cm * pxPerCm;
      const tight=W<530,cy=Math.round(H*.485),railTop=H-36;
      cv.calibrate(pxPerCm, "cm");

      const hoPx = OBJ_H_CM * pxPerCm;          // 物高（畫面像素）
      const xL = X(LENS_CM), xo = X(LENS_CM - u);

      // 檯面與導軌
      A.benchTop(ctx, W, H, railTop + 26);
      A.bench(ctx, x1, x2, railTop, { pxPerCm, cm0: 0 });

      // 主光軸
      D.line(ctx, x1, cy, x2, cy, PL.theme.pale(0.30), 1.2, [6, 5]);

      // 焦點與二倍焦距標記（畫在光軸上，對應五分區）
      const marks = [];                                 // 名字等光屏畫好再寫：像剛好落在 2F′ 時，光屏會把它蓋住
      [[-2, "2F"], [-1, "F"], [1, "F′"], [2, "2F′"]].forEach(([k, lab]) => {
        const fx = xL + k * Math.abs(f) * pxPerCm;
        if (fx < x1 || fx > x2) return;
        D.line(ctx, fx, cy - 7, fx, cy + 7, PL.theme.pale(0.75), 1.6);
        marks.push([lab, fx]);
      });

      // 成像計算（實正虛負，v > 0 表示像在透鏡右側可用光屏承接）
      const denom = u - f;
      const v = Math.abs(denom) < 1e-6 ? Infinity : f * u / denom;
      const m = isFinite(v) ? -v / u : Infinity;
      const real = isFinite(v) && v > 0;
      const imgH = isFinite(m) ? Math.abs(m) * hoPx : 0;
      const xi = isFinite(v) ? xL + v * pxPerCm : NaN;

      // 光屏：只有成實像時才擺上導軌
      let screenCm = null, offRail = false;
      if (real) {
        screenCm = LENS_CM + v;
        if (screenCm > BENCH_CM - 3) { screenCm = BENCH_CM - 3; offRail = true; }
      }

      // ---- 器材（由後往前疊）----
      // 蠟燭（物）：光軸通過燭台底面，像才會清楚地倒在光軸另一側
      A.carrier(ctx, xo, railTop, cy);
      A.candle(ctx, xo, cy, { h: hoPx-13, r: Math.max(4, hoPx * 0.16) });
      D.text(ctx, "p = "+u+" cm", tight?W-52:xo, tight?21:cy-hoPx-22, { color: PL.col("accent-2"), size: 10, align: "center", weight: "600" });

      // 光屏
      const half=Math.min(cy-57,Math.max(52,hoPx+8));
      const hs=Math.min(cy-60,railTop-cy-8,Math.max(55,imgH+9));
      if (screenCm !== null) {
        const xs = X(screenCm);
        const sharp = offRail ? 0.25 : 1;
        A.carrier(ctx, xs, railTop, cy+hs);
        A.screen(ctx, xs, cy, 30, 2*hs, c => {
          if(imgH>1&&!offRail) A.projectedFlame(c,xs,cy+.72*imgH,Math.min(imgH,85),true,sharp);
        });
        D.text(ctx,offRail?(tight?"レール端":"スクリーン（レールの端に着いた）"):"スクリーン",Math.min(W-(offRail?62:34),Math.max(xs,xL+68)),cy-hs-10,{
          color: offRail ? PL.col("danger") : PL.col("text-dim"), size: 10, align: "center"
        });
      }



      // 透鏡
      A.carrier(ctx, xL, railTop, cy+half);
      A.lens(ctx, xL, cy, half, conv);
      D.text(ctx, conv ? "凸レンズ" : "凹レンズ", xL, cy-half-12, { color: MC(), size: 11, align: "center" });

      // ---- 光路（疊在器材上）----
      const rayY = cy - hoPx;                    // 燭焰頂端
      const Atop = { x: xL, y: rayY };
      const Fp = { x: xL + f * pxPerCm, y: cy };
      const d1 = conv ? { x: Fp.x - Atop.x, y: Fp.y - Atop.y } : { x: Atop.x - Fp.x, y: Atop.y - Fp.y };
      const d2 = { x: xL - xo, y: cy - rayY };
      const img = intersect(Atop, d1, { x: xo, y: rayY }, d2);

      // 淺色台是米白底，淡黃光線幾乎看不見，改用琥珀色
      const RAY = PL.theme.isLight() ? "#d08a10" : "#ffd77a", DASH = PL.theme.isLight() ? "rgba(190,120,10,0.55)" : "rgba(255,215,122,0.45)";
      // 第三條特殊光線：凸透鏡是「通過前焦點 F」，凹透鏡是「射向後焦點 F′」，出射後都平行主軸。
      // 交透鏡的高度由「燭焰頂端與該焦點的連線」決定（薄透鏡、近軸近似）。
      const Fc = xL - f * pxPerCm;   // f 帶號：凸透鏡得前焦點，凹透鏡得後焦點
      const yC = Math.abs(Fc - xo) > 1 ? rayY + (cy - rayY) * (xL - xo) / (Fc - xo) : NaN;
      const hasC = isFinite(yC) && Math.abs(yC - cy) < half;
      // 光線裁在導軌上方：射穿檯面的線只會讓畫面變亂，也不是真的會發生的事
      ctx.save(); ctx.beginPath(); ctx.rect(0,30,screenCm===null?W:X(screenCm),railTop-32); ctx.clip();
      D.line(ctx, xo, rayY, Atop.x, Atop.y, RAY, 1.8);          // 平行光軸入射
      D.line(ctx, xo, rayY, xL, cy, RAY, 1.8);                   // 通過光心
      const far = Math.max(W, H) * 1.6;
      const n1 = Math.hypot(d1.x, d1.y), n2 = Math.hypot(d2.x, d2.y);
      const endA = [Atop.x + d1.x / n1 * far, Atop.y + d1.y / n1 * far];
      const endB = [xL + d2.x / n2 * far, cy + d2.y / n2 * far];
      D.line(ctx, Atop.x, Atop.y, endA[0], endA[1], RAY, 1.8);
      D.line(ctx, xL, cy, endB[0], endB[1], RAY, 1.8);
      if (hasC) {
        D.line(ctx, xo, rayY, xL, yC, RAY, 1.4);
        D.line(ctx, xL, yC, x2 + 40, yC, RAY, 1.4);
      }
      // 光點：三串同時從燭焰頂端出發；光在空氣中等速，走到哪裡就是哪裡
      const s = clock.t * 120, fo = { gap: 20, r: 2.5, front: true };
      PL.motion.flow(ctx, [[xo, rayY], [Atop.x, Atop.y], endA], s, fo);
      PL.motion.flow(ctx, [[xo, rayY], [xL, cy], endB], s, fo);
      if (hasC) PL.motion.flow(ctx, [[xo, rayY], [xL, yC], [x2 + 40, yC]], s, fo);
      ctx.restore();
      grip.place(xo, cy - hoPx * 0.45);

      // 虛像：把反向延長線畫成虛線，並說明光屏接不到
      if(real&&!offRail&&imgH<=hs) D.disc(ctx,xi,cy+imgH,3.4,{fill:MC(),stroke:"#fff"});
      if(img&&!real) {
        const visible=img.x>8&&img.y>31;
        ctx.save();ctx.beginPath();ctx.rect(0,29,W,railTop-30);ctx.clip();
        D.line(ctx, Atop.x, Atop.y, img.x, img.y, DASH, 1.2, [5, 4]);
        D.line(ctx, xL, cy, img.x, img.y, DASH, 1.2, [5, 4]);
        if (hasC) D.line(ctx, xL, yC, img.x, yC, DASH, 1.2, [5, 4]);
        if(visible) D.arrow(ctx,img.x,cy,img.x,img.y,{color:MC(),width:2.4,dash:[4,3]});
        ctx.restore();
        D.text(ctx,visible?(tight?"虚像は投影できない。反対側から観察しよう":"虚像はスクリーンに映らない。レンズの反対側からのぞいて見る"):"像は視野の外です",W*.66,railTop-15,{
          color: PL.col("text-dim"),size:11,align:"center",maxWidth:W*.625
        });
      }

      // ---- 讀數 ----
      for(const [lab,x] of marks){
        const blocked=Math.abs(x-xo)<18 || real && Math.abs(x-xi)<15;
        const dir=blocked?(x<xL?-1:1):0;
        const y=cy+22+(blocked?11:0);
        if(blocked)D.line(ctx,x,cy+4,x+12*dir,y-11,PL.col("text-dim"),1);
        D.text(ctx,lab,x+13*dir,y,{color:PL.col("text"),size:10.5,align:"center",weight:"700"});
      }
      D.text(ctx,isFinite(v)?"q = "+PL.fmt(v,1)+" cm     m = "+PL.fmt(m,2):"平行光線になって出ていく",14,21,{size:12,weight:"700",color:MC()});
      if (!isFinite(v)) {
        rQ.set("像はできない"); rM.set("—"); rType.set("平行光線になって出ていく");
      } else {
        rQ.set(v, 1); rM.set(m, 2);
        rType.set(imageOf(m));
      }
      rZone.set(zoneOf(u, Math.abs(f), conv));
      cv.state = { conv, f: Math.abs(f), u, v, m, real, hObj: OBJ_H_CM, lens: LENS_CM, bench: BENCH_CM, screen: screenCm, off: offRail, t: clock.t };
    }
    cv.onResize(draw); draw();
    return { stop() { clock.stop(); cv.destroy(); }, rerender: draw };
  }});

  /* 面鏡成像 —— 同樣改成光具座上的實物配置，單位為公分 */
  PL.register("mirror", { build(root) {
    const L = PL.ui.layout(root, { controls: "bottom", chrome: "quiet", instrument: false });
    const cv = PL.canvas.create(L.canvasWrap,.58,780,{minH:278});
    const BENCH_CM = 120, MIRROR_CM = 104, OBJ_H_CM = 12;
    const sType = PL.ui.select(L.controls, { label: "鏡", value: "concave", mode: true, options: [{ value: "concave", label: "凹面鏡（光を集める）" }, { value: "convex", label: "凸面鏡（光を広げる）" }], onChange: draw });
    const sF = PL.ui.slider(L.controls, { label: "焦点距離 |f|", min: 8, max: 30, step: 1, value: 18, unit: "cm", digits: 0, onInput: draw });
    const sP = PL.ui.slider(L.controls, { label: "物体までの距離 p", min: 10, max: 50, step: 1, value: 30, unit: "cm", digits: 0, onInput: draw });
    const rQ = PL.ui.readout(L.readouts, { label: "像までの距離 q", unit: "cm" });
    const rM = PL.ui.readout(L.readouts, { label: "倍率 m", unit: "" });
    const rType = PL.ui.readout(L.readouts, { label: "像" });
    // 直接抓蠟燭在導軌上滑：面鏡固定在導軌右端，位置換算成物距
    let gx1 = 44, gPx = 1;
    const grip = PL.ui.handle(cv, { slider: sP, label: "ろうそく（物体までの距離）",
      toValue: x => MIRROR_CM - (x - gx1) / gPx });
    /*
     * 播放時光點從燭焰頂端出發，沿三條特殊光線打到鏡面再反射：
     * 平行主軸 → 反射經過（或好像來自）焦點 F、射向鏡頂 → 依主軸對稱反射、
     * 經過（或射向）F → 反射後平行主軸。凹面鏡的實像處三串光點會真的交會；
     * 凸面鏡的反射光點彼此分開，只有鏡後的虛線延長線交在一起。
     */
    const clock = PL.motion.clock(() => draw());
    function draw() {
      const { ctx, W, H } = cv; cv.clear(); D.bg(cv);
      const A = PL.apparatus;
      const concave = sType.get() === "concave";
      const fcm = sF.get() * (concave ? 1 : -1), u = sP.get();

      const x1 = 44, x2 = W - 44, pxPerCm = (x2 - x1) / BENCH_CM;
      gx1 = x1; gPx = pxPerCm;
      const X = cm => x1 + cm * pxPerCm;
      const cy=Math.round(H*.49),railTop=H-36;
      cv.calibrate(pxPerCm, "cm");

      const hoPx = OBJ_H_CM * pxPerCm;
      const xm = X(MIRROR_CM), xo = X(MIRROR_CM - u), f = fcm * pxPerCm;

      A.benchTop(ctx, W, H, railTop + 26);
      A.bench(ctx, x1, x2, railTop, { pxPerCm, cm0: 0 });
      D.line(ctx, x1, cy, xm, cy, PL.theme.pale(0.30), 1.2, [6, 5]);

      // 面鏡（安裝在導軌右端）
      const half=Math.min(Math.max(48,hoPx+8),Math.abs(f)*1.82);
      A.carrier(ctx,xm,railTop,cy+half);
      const surface=A.curvedMirror(ctx,xm,cy,half,Math.abs(f)*2,concave);
      const foot=surface(half);
      A.steel(ctx,Math.min(xm,foot.x)-4,foot.y-3,Math.abs(xm-foot.x)+8,7);
      A.brassDisc(ctx,xm,foot.y,4.3);
      D.text(ctx, concave ? "凹面鏡" : "凸面鏡", xm, cy - half - 10, { color: MC(), size: 11, align: "center" });

      // 焦點與曲率中心
      const marks=[];
      [[1, "F"], [2, "C"]].forEach(([k, lab]) => {
        const fx = xm - k * f;
        if (fx < x1 || fx > x2) return;
        D.line(ctx, fx, cy - 7, fx, cy + 7, PL.theme.pale(0.75), 1.6);
        marks.push([lab,fx]);
      });

      // 物（蠟燭）
      A.carrier(ctx, xo, railTop, cy);
      A.candle(ctx, xo, cy, { h: hoPx-13, r: Math.max(4, hoPx * 0.16) });
      D.text(ctx, "p = "+u+" cm", W-54, 23, { color: PL.col("accent-2"), size: 10, align: "center", weight: "600" });

      // 光路
      const rayY = cy - hoPx;
      const V = { x: xm, y: cy };
      // Measure in centimetres before projecting. Inverting rounded pixel
      // intersections used to move 26.25 cm across a rounding tie on resize.
      const vcm = u === fcm ? Infinity : u * fcm / (u - fcm), m = -vcm / u;
      const img = Number.isFinite(vcm) ? { x:xm-vcm*pxPerCm, y:cy-m*hoPx } : null;
      const ray=PL.theme.isLight()?"#bc7014":"#ffd77a";
      const dash=PL.theme.isLight()?"#b26733":"#cfb27a";
      const virtual=img&&img.x>xm, finite=img&&img.x>16&&img.x<W-16&&img.y>29&&img.y<railTop-7;
      const O=[xo,rayY], hit=surface(-hoPx), hits=[hit,V];
      // 像距由近軸公式決定；斜射線僅畫出實際打在鏡面上的部分。
      const y3=img?img.y-cy:Infinity;
      if(Math.abs(y3)<half) hits.push(surface(y3));
      ctx.save(); ctx.beginPath(); ctx.rect(2,30,W-4,railTop-34);ctx.clip();
      for(const P of hits){
        const point=[P.x,P.y];
        const slope=img?(img.y-P.y)/(img.x-P.x):-hoPx/(u*pxPerCm);
        const end=[0,P.y-P.x*slope];
        D.line(ctx,...O,...point,ray,1.65);
        D.line(ctx,...point,...end,ray,1.65);
        const dx=-Math.min(26,Math.max(12,(P.x-xo)*.35));
        D.arrow(ctx,P.x+dx*.55,P.y+slope*dx*.55,P.x+dx,P.y+slope*dx,{color:ray,head:7});
        PL.motion.flow(ctx,[O,point,end],clock.t*120,{gap:20,r:2.5,front:true});
        if(virtual) D.line(ctx,...point,img.x,img.y,dash,1.3,[5,4]);
      }
      ctx.restore();
      grip.place(xo,cy-hoPx*.45);
      for(const [lab,x] of marks){
        const blocked=Math.abs(x-xo)<18 || img&&Math.abs(x-img.x)<14;
        const dx=blocked?(x<xo?-14:14):0;
        if(blocked)D.line(ctx,x,cy+4,x+dx,cy+23,PL.col("text-dim"),1);
        D.text(ctx,lab,x+dx,cy+(blocked?35:22),{color:PL.col("text"),size:11,align:"center",weight:"700"});
      }
      if(img) {
        if(finite) {
          D.arrow(ctx,img.x,cy,img.x,img.y,{color:MC(),width:3,dash:virtual?[4,3]:null});
          D.disc(ctx,img.x,img.y,3.6,{fill:MC(),stroke:"#fff"});
        }
        const name=finite?(virtual?"虚像":"実像"):"像は視野の外です";
        D.text(ctx,name+"   q = "+PL.fmt(vcm,1)+" cm",14,23,{color:MC(),size:12,weight:"700"});
        if(virtual) D.text(ctx,W<560?"鏡の後ろの虚像は投影できない":"虚像は鏡の後ろにできるので、スクリーンに映らない",14,45,{color:PL.col("text-dim"),size:11});
        rQ.set(vcm,1); rM.set(m,2); rType.set(imageOf(m));
      } else {
        D.text(ctx,"反射すると平行光線になる",14,23,{color:MC(),size:12,weight:"700"});
        rQ.set("像はできない"); rM.set("—"); rType.set("反射すると平行光線になる");
      }
    }
    cv.onResize(draw); draw();
    return { stop() { clock.stop(); cv.destroy(); }, rerender: draw };
  }});

  /* 凸透鏡位移法：固定物屏距，找出兩個清晰成像位置 */
  PL.register("lens-displacement", { build(root) {
    const L = PL.ui.layout(root, { controls: "bottom", chrome: "quiet", instrument: false });
    const cv = PL.canvas.create(L.canvasWrap, 0.58, 780, {minH:278});
    let recorded = [], feedback = "レンズをスクリーンにいちばんはっきり映る位置まで動かしてから、位置を記録します。";
    PL.ui.section(L.controls, "物体、スクリーンとレンズ");
    const sD = PL.ui.slider(L.controls, { label: "物体からスクリーンまでの距離 D", min: 160, max: 320, step: 10, value: 240, unit: "cm", digits: 0, onInput: () => { recorded = []; feedback = "物体とスクリーンの距離が変わりました。もう一度、はっきりした像ができる 2 か所を探してください。"; draw(); } });
    const sF = PL.ui.slider(L.controls, { label: "実際の焦点距離 f", min: 20, max: 55, step: 1, value: 40, unit: "cm", digits: 0, onInput: () => { recorded = []; feedback = "レンズを取りかえました。もう一度測ってください。"; draw(); } });
    const sX = PL.ui.slider(L.controls, { label: "レンズの位置 x/D", min: 0.05, max: 0.95, step: 0.005, value: 0.28, unit: "", digits: 3, onInput: draw });
    const guided = PL.ask?.guided?.(root);
    if (!guided) {
      const posRow = PL.ui.buttonRow(L.controls);
      PL.ui.button(posRow, "近いほうの像に合わせる", () => setToSolution(0));
      PL.ui.button(posRow, "遠いほうの像に合わせる", () => setToSolution(1));
    }
    const actionRow = PL.ui.buttonRow(L.controls);
    if (guided) {
      // 每格跟滑桿和透鏡把手同解析度。窄螢幕也能停在成像位置，毋須直接公布位置。
      const move = dir => {
        const x = PL.clamp(Math.round(sX.get() * 200) + dir, 10, 190) / 200;
        sX.set(x);
        sX.el.dispatchEvent(new Event("input", { bubbles: true }));
      };
      PL.ui.button(actionRow, "左へ微調整", () => move(-1));
      PL.ui.button(actionRow, "右へ微調整", () => move(1));
    }
    PL.ui.button(actionRow, "はっきりした像の位置を記録", () => {
      const s = state();
      if (!s.valid) { feedback = "この物体とスクリーンの距離は D > 4f を満たしていないので、はっきりした像が 2 つは得られません。"; draw(); return; }
      if (!s.sharp) { feedback = "スクリーンの像はまだはっきりしていません。レンズの位置をもう少し調節してください。"; draw(); return; }
      if (recorded.some(v => (v-s.Dcm/2)*(s.x-s.Dcm/2)>=0)) { feedback = "この位置はもう記録しました。もう 1 つのはっきりした像の位置へ動かしてください。"; draw(); return; }
      recorded.push(s.x); recorded.sort((a, b) => a - b);
      feedback = "記録しました：x=" + PL.fmt(s.x, 1) + " cm。";
      draw();
    }, { primary: true });
    PL.ui.button(actionRow, "記録を消す", () => { recorded = []; feedback = "測定の記録を消しました。"; draw(); });
    const rX = PL.ui.readout(L.readouts, { label: "いまのレンズの位置 x", unit: "cm", setting: true });
    const rFocus = PL.ui.readout(L.readouts, { label: "スクリーンの像", unit: "" });
    const rD = PL.ui.readout(L.readouts, { label: "2 か所の距離 d", unit: "cm" });
    // 原欄名是舊記錄表的識別碼。自學畫面只顯示物理量，避免讀數標題先透露位置個數。
    if (guided) rD.box.querySelector(".readout-label").textContent = "変位 d";
    const rF = PL.ui.readout(L.readouts, { label: "共役法で求めた f", unit: "cm" });
    const rN = PL.ui.readout(L.readouts, { label: "記録した位置", unit: "個" });
    const note = PL.ui.note(L.controls, feedback);
    const chart = PL.ui.chart(PL.ui.charts(root), { title: "像のはっきりさとレンズの位置", cap: "レンズが 2 つの共役な位置にあるとき、像がちょうどスクリーンの上にできます。2 つの谷の位置から焦点距離が求められます。" });
    function state() {
      const Dcm = sD.get(), f = sF.get(), x = sX.get() * Dcm, valid = Dcm > 4 * f;
      const q = Math.abs(x-f)<1e-9 ? null : f*x/(x-f);
      const blur = Math.abs(1+(Dcm-x)*(1/x-1/f));
      const gap = valid ? Math.sqrt(Dcm * Dcm - 4 * Dcm * f) : 0;
      // 最近一格可達的位置視為同一焦點，格寬就是位置滑桿的解析度。
      const solutions = valid?[(Dcm-gap)/2,(Dcm+gap)/2]:[];
      const sharp = valid ? solutions.some(y=>Math.abs(y-x)<=Dcm*.00251) : Dcm===4*f&&Math.abs(x-Dcm/2)<1e-6;
      // 同一組物屏距及透鏡採固定縱向比例，近端共軛像也必須容得下。
      const ho=Math.min(23,48*(Dcm-gap)/(Dcm+gap));
      return {Dcm,f,x,valid,q,blur,sharp,solutions,ho};
    }
    function setToSolution(n) {
      const s = state();
      if (!s.valid) { if(s.Dcm===4*s.f) sX.set(.5); feedback = "まず D を 4f より大きくしてください。"; draw(); return; }
      sX.set(s.solutions[n] / s.Dcm); feedback = "" + (n === 0 ? "近いほう" : "遠いほう") + "のはっきりした像の位置です。値を記録できます。"; draw();
    }
    // 直接抓透鏡在物與屏之間滑動，找清晰像——這正是位移法實驗裡手在做的事
    let gObj = 58, gSpan = 1;
    const grip = PL.ui.handle(cv, { slider: sX, label: "レンズの位置",
      toValue: x => (x - gObj) / gSpan });
    /*
     * 播放時光點從燭焰頂端沿特殊光線穿過透鏡、打到光屏。
     * 清晰時各串光點在屏上落在同一點；像不在屏上時，它們在屏上分散成一段——
     * 這段長度就是「模糊」的來源，比只看屏上的圖更能說明為什麼要前後找。
     */
    const clock = PL.motion.clock(() => scene());
    function draw() { scene(); plot(); }
    function scene() {
      const { ctx, W, H } = cv, s = state(); cv.clear(); D.bg(cv);
      const A = PL.apparatus || {};
      const objectX = 53, screenX = W - 48, baseY = H - 38, cy = H*.48, span = screenX - objectX;
      const lensX = objectX + s.x / s.Dcm * span, focalPx = s.f / s.Dcm * span;
      gObj = objectX; gSpan = span;
      const lensHalf = Math.min(64, H * 0.30);
      // 實驗室裡的光具座：導軌上有公分刻度，蠟燭、透鏡、光屏都夾在滑座上
      if (A.bench) {
        A.benchTop(ctx, W, H, baseY + 26);
        A.bench(ctx, objectX, screenX, baseY, { pxPerCm: span / s.Dcm, cm0: 0 });
      }
      // 物體：蠟燭（擬真）
      // 蠟燭立在滑座的立柱上，燭焰高度對準光軸上方（光線從燭焰出發）
      const ho=s.ho;
      A.carrier(ctx,objectX,baseY,cy+21);
      A.candle(ctx,objectX,cy+21,{h:ho+8});
      const clarityNow=s.sharp?1:1/(1+36*s.blur*s.blur);
      if (guided) {
        // 與光屏上燭焰的模糊程度共用同一指標。微調時讀數就留在手指上方。
        const meter = s.sharp ? "はっきり" : "鮮明度 " + Math.floor(clarityNow * 100) + "%";
        const value = sX.get().toFixed(3) + " · " + meter;
        if (sX.valueEl.textContent !== value) {
          sX.valueEl.textContent = value;
          sX.el.setAttribute("aria-valuetext", value);
        }
      }
      cv.state={valid:s.valid,q:s.q,clarityNow,recorded,span,ho};
      const imgH=ho*(s.Dcm-s.x)/s.x;
      if (A.screen) {
        A.carrier(ctx, screenX, baseY, cy + 75);
        A.screen(ctx, screenX, cy, 30, 150, c2 => {
          if(imgH<82&&clarityNow>.08){
            const size=Math.max(imgH,6);
            A.projectedFlame(c2,screenX,cy+imgH-.28*size,size,true,clarityNow);
          }
        });
      } else { D.line(ctx, screenX, 24, screenX, baseY, PL.col("accent-2"), 3); }
      D.text(ctx, "スクリーン", screenX, A.screen ? cy - 101 : 20, { color: PL.col("accent-2"), size: 11, align: "center" });
      // 透鏡：擬真鏡片（描邊＋漸層玻璃）
      if (A.lens) { A.carrier(ctx, lensX, baseY, cy + Math.min(64, H * 0.30) + 6); A.lens(ctx, lensX, cy, Math.min(64, H * 0.30), true); }
      else { ctx.save(); ctx.strokeStyle = MC(); ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(lensX, 38); ctx.quadraticCurveTo(lensX - 14, cy, lensX, H - 56); ctx.quadraticCurveTo(lensX + 14, cy, lensX, 38); ctx.stroke(); ctx.restore(); }
      grip.place(lensX, cy + lensHalf * 0.55);
      // 薄透鏡折射後的斜率直接由入射斜率減去 h/f。物在焦點上、焦內，或 D≤4f 時仍有光傳到屏上。
      const ray=PL.theme.isLight()?"#b06c0c":"#ffd67b", brush=MC();
      const ends=[];
      ctx.save(); ctx.beginPath();ctx.rect(objectX-4,5,span+12,baseY-8);ctx.clip();
      for(const h of [-ho,0,ho]) {
        const dy=h+(s.Dcm-s.x)*((h+ho)/s.x-h/s.f);
        const a=[objectX,cy-ho], b=[lensX,cy+h], z=[screenX,cy+dy];
        D.line(ctx,...a,...b,ray,1.6);
        D.line(ctx,...b,...z,ray,1.6);
        PL.motion.flow(ctx,[a,b,z],clock.t*130,{gap:20,r:2.4,front:true});
        ends.push(dy);
        if(Math.abs(dy)<72) D.disc(ctx,...z,2.8,{fill:brush});
      }
      ctx.restore();
      const lo=Math.max(-72,Math.min(...ends)),hi=Math.min(72,Math.max(...ends));
      if(hi>lo) D.line(ctx,screenX,cy+lo,screenX,cy+hi,brush,3);
      for (const xx of [lensX-focalPx,lensX+focalPx]) {
        if(xx<=objectX||xx>=screenX) continue;
        const nearObject=xx-objectX<18, nearScreen=screenX-xx<24;
        const tx=nearObject?objectX-23:nearScreen?screenX+27:xx;
        D.line(ctx,xx,cy-4,xx,cy+5,brush,1.3);
        if(nearObject||nearScreen) D.line(ctx,xx,cy+5,tx,cy+23,brush,1.15,[3,2]);
        D.text(ctx,"F",tx,cy+(nearObject||nearScreen?36:20),{color:brush,size:11,align:"center",weight:"700"});
      }
      const label=s.sharp?(s.valid?"はっきりした像（倒立）":"鮮明に映る位置は1か所"):"ぼやけた像";
      D.text(ctx,label,screenX-8,cy-85,{align:"right",weight:"700",color:s.sharp?brush:PL.col("text-dim")});
      D.text(ctx,"x = "+PL.fmt(s.x,1)+" cm",13,23,{weight:"700",size:12,color:brush});
      for(const z of recorded){
        const xx=objectX+z/s.Dcm*span;
        D.line(ctx,xx,baseY-13,xx,baseY+8,brush,3);
        D.disc(ctx,xx,baseY-13,3.7,{fill:brush});
      }
      const rulerY=baseY-17, middle=(objectX+screenX)/2;
      const distance=(W<500?"D = ":"ろうそくからスクリーンまで D = ")+s.Dcm+" cm";
      const pad=D.labelWidth(ctx,distance,12,"700")/2+8;
      for(const sign of [-1,1])D.arrow(ctx,middle+sign*pad,rulerY,middle+sign*(span/2-6),rulerY,
        {color:PL.col("text-dim"),width:1.2,head:5});
      D.text(ctx,distance,middle,rulerY+4,{color:PL.col("text"),size:12,weight:"700",align:"center"});
      rX.set(s.x, 1); rFocus.set(s.valid ? (s.sharp ? "はっきり" : "まだぼやけている") : "D ≤ 4f"); rN.set(recorded.length, 0); note.textContent = feedback;
      const separation = recorded.length === 2 ? Math.abs(recorded[1] - recorded[0]) : 0;
      const measured = recorded.length === 2 ? (s.Dcm * s.Dcm - separation * separation) / (4 * s.Dcm) : 0;
      rD.set(recorded.length === 2 ? separation : "未記録", recorded.length === 2 ? 1 : undefined);
      rF.set(recorded.length === 2 ? measured : "測る抵抗", recorded.length === 2 ? 1 : undefined);
    }
    function plot() {
      const s = state();
      chart.clear();
      const g = PL.graph(chart, { x: 42, y: 16, w: chart.W - 58, h: chart.H - 40 }, { x0: 0, x1: s.Dcm, y0: 0, y1: 1 });
      g.frame({ xlabel: "レンズの位置 x (cm)", ylabel: "ぼやけ具合" }); g.grid(6, 4);
      g.fn(x => Math.min(1,Math.abs(1+(s.Dcm-x)*(1/Math.max(1e-6,x)-1/s.f))), { color: MC(), width: 2.1 });
      recorded.forEach(x => g.dot(x, 0, { color: PL.col("accent-2"), glow: PL.col("accent-2") }));
      g.dot(s.x, PL.clamp(s.blur, 0, 1), { color: PL.col("warn"), glow: PL.col("warn") });
    }
    cv.onResize(scene); chart.onResize(plot); draw();
    return { stop() { clock.stop(); cv.destroy(); chart.destroy(); }, rerender: draw,
      teacherFrame() { clock.reset(); draw(); },
      exploreReadings() { return [["物体からスクリーンまでの距離 D",sD.get()+" cm"]]; }
    };
  }});

  /* 雙縫干涉 — 光具座 · 單光子累積 */
  /* 雙狹縫干涉 —— 旗艦改版
   *
   * 這個實驗的重點不是把條紋畫得漂亮，而是三件課本只寫一句話的事：
   *
   *   1. 一次只發射一顆光子，前幾顆看起來完全隨機，
   *      累積到幾百顆之後條紋卻自己浮現——單一光子也會干涉。
   *   2. 兩條單縫圖樣相加，不等於雙縫圖樣。差別就是干涉。
   *   3. 只要在縫上裝偵測器去看光子走哪一條，條紋立刻消失。
   *
   * 依 PhET《Look and Feel》：學生會刻意測試極端狀況，
   * 因此「把光子速率降到 1」與「打開偵測器」都必須有立即、明確的反應。
   */
  PL.register("double-slit", { build(root) {
    const L = PL.ui.layout(root, { controls: "bottom", chrome: "quiet", instrument: false });
    const cv = PL.canvas.create(L.canvasWrap, 0.56, 880, { minH: 272 });

    let hits = [];            // 螢幕上累積的光子落點（單位：mm，以中心為 0）
    let flying = [];          // 飛行中的光子，用來呈現「一顆一顆」
    let emitTimer = 0, received = 0, profile = null;
    let compareFringes = false;
    const sensor = document.createElement("canvas"), pixels = sensor.getContext("2d");
    sensor.width = 100; sensor.height = 1000;
    let plotted = 0;
    let paused = false;

    PL.ui.section(L.controls, "光源と配置");
    const sLam = PL.ui.slider(L.controls, { label: "波長 λ", min: 400, max: 700, step: 10, value: 550, unit: "nm", digits: 0, onInput: clear });
    const sD = PL.ui.slider(L.controls, { label: "スリットの間隔 d", min: 0.10, max: 0.60, step: 0.02, value: 0.24, unit: "mm", digits: 2, onInput: slitGap });
    const sW = PL.ui.slider(L.controls, { label: "スリット 1 本の幅 a", min: 0.02, max: 0.14, step: 0.01, value: 0.06, unit: "mm", digits: 2, onInput: slitWidth });
    const sL = PL.ui.slider(L.controls, { label: "スクリーンまでの距離 L", min: 0.5, max: 3.0, step: 0.1, value: 1.5, unit: "m", digits: 1, onInput: clear });

    PL.ui.section(L.controls, "スリット");
    let mode = "double";
    PL.ui.chipGroup(L.controls, {
      value: "double", mode: "スリット",
      options: [
        { value: "double", label: "二重スリット" },
        { value: "single", label: "単スリット" },
        { value: "sum", label: "単スリット 2 本分のたし算" }
      ],
      onChange: v => { mode = v; clear(); }
    });

    PL.ui.section(L.controls, "光子の出し方");
    const sRate = PL.ui.slider(L.controls, { label: "1 秒あたりの光子の数", min: 1, max: 400, step: 1, value: 1, unit: "個/s", digits: 0 });
    const cDetect = PL.ui.checkbox(L.controls, { label: "スリットに検出器をつける（どちらのスリットを通ったか測る）", checked: false, mode: true, onChange: clear });

    const row = PL.ui.buttonRow(L.controls);
    const bPause = PL.ui.button(row, "発射を止める", () => { paused = !paused; bPause.textContent = paused ? "発射を続ける" : "発射を止める"; }, { primary: true });
    PL.ui.button(row, "スクリーンを消す", () => { clear(); drawAll(); });
    PL.ui.button(row, "500 個を一度に", () => { for (let i = 0; i < 500; i += 1) land(); trim(); drawAll(); });

    PL.ui.note(L.controls,
      "「1 秒あたりの光子の数」を 1 にして、最初の 20 個をじっくり見ます。きまりはまったく見えません。" +
      "次に「500 個を一度に」を押すと、しまがひとりでに現れます。干渉は光子どうしがはたらき合うのではなく、光子 1 個でも起こります。" +
      "検出器を入れると縞が消え、切ると戻ります。最後に「二重スリット」と「単スリット二つの和」を比べます。違いが干渉項です。スリット幅が間隔より小さくなるように、もう一方の目盛りが連動します。");

    const rDx = PL.ui.readout(L.readouts, { label: "しまの間隔 Δy", unit: "mm" });
    const rCount = PL.ui.readout(L.readouts, { label: "たまった光子", unit: "個" });
    const rVis = PL.ui.readout(L.readouts, { label: "しまのコントラスト", unit: "" });
    const rMode = PL.ui.readout(L.readouts, { label: "干渉の状態" });

    const cc = PL.ui.chart(PL.ui.charts(root), {
      title: "スクリーン上の光の強さの分布",
      cap: "曲線は理論上の強度、棒は実際の光子数です。光子が多いほど棒は曲線に近づきます。図には直近の2万個の到達点を表示します。"
    });

    function clear() {
      compareFringes = false;
      hits = []; flying = []; emitTimer = 0; received = 0; profile = null; plotted = 0;
    }
    // The two slits must have an opaque strip between them.
    function slitGap() {
      if(sW.get()>=sD.get())sW.set(+(sD.get()-.01).toFixed(2));
      clear();
    }
    function slitWidth() {
      if(sW.get()>=sD.get())sD.set((Math.floor(sW.get()*50+.0001)+1)/50);
      clear();
    }

    // 直接把光屏沿導軌前後推：位置換算成屏距 L。畫面上屏的位置也跟著 L 走，
    // 學生才看得到「屏拉遠 → 光子扇得更開」。
    let gSlit = 0, gSpan = 1;
    const grip = PL.ui.handle(cv, { slider: sL, label: "スクリーン（距離 L）",
      toValue: x => 0.5 + (x - 18 - gSlit - 70) / gSpan * 2.5 });

    // Retain a common millimetre scale while the screen moves. Zoom in steps only
    // when a fringe would be too narrow or its neighbours would be clipped.
    function halfWidth() {
      // The classroom pair has 1.5 and 6 mm spacing. Keep m = 4 on the
      // same scale for both; sampling, plot and image all use this window.
      if (compareFringes) return 27;
      const dx = mode==="single" ? sLam.get()*.001*sL.get()/(sW.get()*4) : fringeSpacing();
      return dx<.95 ? 4 : dx<=6 ? 12 : dx<=14 ? 30 : 60;
    }
    function peakIntensity() { return mode==="single" ? 1 : mode==="sum"||cDetect.get() ? 2 : 4; }
    function fringeSpacing() {
      // Δy = λL/d，λ 由 nm 轉 m、d 由 mm 轉 m，結果再轉回 mm
      return sLam.get()*sL.get()/(1000*sD.get());
    }

    /*
     * 螢幕位置 y（mm）處的相對強度
     *   單縫繞射包絡： sinc²(πa sinθ/λ)
     *   雙縫干涉條紋： cos²(πd sinθ/λ)
     * 裝了偵測器（知道走哪條縫）時，干涉項消失，只剩兩個單縫圖樣相加。
     */
    function intensity(yMm) {
      const lam = sLam.get() * 1e-9;
      const d = sD.get() * 1e-3;
      const a = sW.get() * 1e-3;
      const Lm = sL.get();
      const sinT = (yMm * 1e-3) / Math.sqrt(Lm * Lm + Math.pow(yMm * 1e-3, 2));

      const beta = Math.PI * a * sinT / lam;
      const env = beta === 0 ? 1 : Math.pow(Math.sin(beta) / beta, 2);

      if (mode === "single") return env;
      if (mode === "sum" || cDetect.get()) {
        // 沒有干涉：兩條縫各自的繞射圖樣直接相加（強度相加，不是振幅相加）
        return 2 * env;
      }
      const alpha = Math.PI * d * sinT / lam;
      return env * 4 * Math.pow(Math.cos(alpha), 2);
    }

    // Cumulative midpoint quadrature gives an unbiased choice among the bins.
    // Sampling and the projected trace use the same intensity, even for a narrow envelope.
    function distribution() {
      if(profile)return profile;
      const cdf=[0],half=halfWidth();
      for(let i=0;i<2048;i++)cdf.push(cdf[i]+intensity(half*((i+.5)/1024-1)));
      profile={half,cdf};
      return profile;
    }
    function sampleY() {
      const {half,cdf}=distribution();
      const pick=Math.random()*cdf[2048];
      let lo=0,hi=2048;
      while(hi-lo>1){
        const mid=(lo+hi)>>1;
        if(cdf[mid]<=pick)lo=mid;else hi=mid;
      }
      return half*((lo+Math.random())/1024-1);
    }
    function record(y) { hits.push(y);received++; }
    function trim() {
      if(hits.length>20000){hits=hits.slice(-20000);plotted=0;}
    }
    function land() { record(sampleY()); }
    /*
     * 條紋對比度 (Imax − Imin)/(Imax + Imin)
     *
     * 取樣範圍必須只涵蓋「一個條紋間距」的一半，不能掃過整個螢幕。
     * 因為單縫繞射的包絡本身就會由中央往外遞減，掃太寬的話，
     * 即使完全沒有干涉也會量到 0.46 的假對比度——那是包絡的起伏，
     * 不是條紋。限制在 ±Δy/2 之內，包絡幾乎是平的，量到的才是干涉條紋本身。
     */
    function visibility() {
      if(mode!=="double"||cDetect.get())return 0;
      const window = fringeSpacing() / 2;
      let lo = Infinity, hi = -Infinity;
      for (let i = 0; i <= 200; i += 1) {
        const y = -window + (2 * window) * i / 200;
        const v = intensity(y);
        if (v < lo) lo = v;
        if (v > hi) hi = v;
      }
      return hi + lo > 0 ? (hi - lo) / (hi + lo) : 0;
    }

    function scene() {
      const { ctx, W, H } = cv;
      cv.clear(); D.bg(cv);
      const m = PL.col("accent-2");
      const laserX = 46, slitX = W * 0.35;
      gSlit = slitX; gSpan = Math.max(18, W - 126 - slitX - 70);
      const screenX = slitX + 70 + gSpan * (sL.get() - 0.5) / 2.5;
      const cy = (H - 25) / 2;
      const half = halfWidth();
      const mmToPx = (H - 103) / (2 * half);
      const py = yMm => cy - yMm * mmToPx;

      // 光具座：實驗室長桌上的導軌，雷射、狹縫板、光屏都立在滑座上
      const AP = PL.apparatus;
      AP.benchTop(ctx, W, H, H - 20);
      AP.bench(ctx, 24, W - 24, H - 46, { pxPerCm: 6 });
      AP.carrier(ctx, laserX, H - 46, cy + 15);

      // 雷射：金屬外殼（圓柱漸層）＋散熱環＋出光口
      const lamColor = wavelengthColor(sLam.get());
      const fg=PL.col("text"), dim=PL.col("text-dim"), both=mode==="double"&&!cDetect.get();
      const slitHalf=7+40*sD.get(),gap=2+74*sW.get(),fan=mode==="single"?gap:slitHalf+gap;
      ctx.save();ctx.globalAlpha=PL.theme.isLight() ? .11 : .08;ctx.fillStyle=lamColor;
      ctx.beginPath();ctx.moveTo(laserX+23,cy-3);ctx.lineTo(slitX-4,cy-fan);
      ctx.lineTo(slitX-4,cy+fan);ctx.lineTo(laserX+23,cy+3);ctx.closePath();ctx.fill();ctx.restore();
      D.line(ctx,laserX+25,cy,screenX-3,cy,PL.theme.pale(.38),1.1,[5,4]);
      const railY=34;
      D.line(ctx,slitX+8,railY,screenX-9,railY,dim,1.1);
      for(const x of [slitX+8,screenX-9])D.line(ctx,x,railY-4,x,railY+4,dim,1.5);
      D.text(ctx,"L = "+PL.fmt(sL.get(),1)+" m",(slitX+screenX)/2,compareFringes?railY-7:railY+16,{color:fg,size:11,align:"center",weight:"700"});
      const lg = ctx.createLinearGradient(0, cy - 15, 0, cy + 15);
      lg.addColorStop(0, "rgb(150,156,170)");
      lg.addColorStop(0.35, "rgb(210,216,228)");
      lg.addColorStop(0.7, "rgb(126,132,148)");
      lg.addColorStop(1, "rgb(96,102,118)");
      ctx.fillStyle = lg;
      ctx.beginPath(); ctx.roundRect ? ctx.roundRect(laserX - 30, cy - 15, 54, 30, 6) : ctx.rect(laserX - 30, cy - 15, 54, 30); ctx.fill();
      ctx.strokeStyle = "rgba(70,76,92,0.6)"; ctx.lineWidth = 1; ctx.stroke();
      // 散熱環
      ctx.fillStyle = "rgba(96,102,118,0.7)";
      for (let i = 0; i < 3; i++) ctx.fillRect(laserX - 20 + i * 10, cy - 17, 4, 34);
      // 出光口
      const pg2 = ctx.createLinearGradient(0, cy - 7, 0, cy + 7);
      pg2.addColorStop(0, "rgb(70,76,92)"); pg2.addColorStop(0.5, "rgb(120,128,146)"); pg2.addColorStop(1, "rgb(60,66,80)");
      ctx.fillStyle = pg2;
      ctx.beginPath(); ctx.arc(laserX + 24, cy, 7, 0, Math.PI * 2); ctx.fill();
      D.disc(ctx, laserX + 24, cy, 3.4, { fill: lamColor, glow: lamColor, glowSize: 14 });
      D.text(ctx, sLam.get() + " nm", laserX - 2, cy + 37, { color: fg, size: 11, align: "center", weight: "700" });

      // 光束（速率高時像連續光束，速率低時只剩一顆一顆）
      const beamAlpha = Math.min(0.5, sRate.get() / 400 * 0.5);
      if (beamAlpha > 0.02) {
        ctx.save(); ctx.globalAlpha = beamAlpha;
        D.line(ctx, laserX + 26, cy, slitX - 6, cy, lamColor, 3);
        ctx.restore();
      }

      // 狹縫板
      const openings = mode === "single" ? [0] : [-slitHalf, slitHalf];
      AP.carrier(ctx, slitX, H - 46, H - 50);
      AP.slitPlate(ctx, slitX, (24 + H - 54) / 2, H - 78, openings.map(o => o + cy - (24 + H - 54) / 2), gap, lamColor);
      if (mode !== "single") {
        // 縫距標註：兩縫之間畫帶箭頭的標註線
        const ay = cy + 10;
        D.line(ctx, slitX + 14, cy - slitHalf, slitX + 14, cy + slitHalf, PL.col("warn"), 1.2);
        D.line(ctx, slitX + 9, cy - slitHalf, slitX + 19, cy - slitHalf, PL.col("warn"), 1.2);
        D.line(ctx, slitX + 9, cy + slitHalf, slitX + 19, cy + slitHalf, PL.col("warn"), 1.2);
        D.text(ctx, "d", slitX + 26, ay - 6, { color: PL.col("warn"), size: 11, weight: "700" });
      }
      D.text(ctx, mode === "single" ? "単スリット" : "二重 d = " + sD.get().toFixed(2) + " mm",
        slitX+12, 17, { color: fg, size: 11, align: "right",weight:"700" });

      // 偵測器：裝上去就看得到，關聯「知道路徑」與「條紋消失」
      if (cDetect.get() && mode !== "single") {
        openings.forEach(off => {
          D.disc(ctx, slitX - 18, cy + off, 6, { fill: PL.col("danger") });
        });
        D.text(ctx, "検出器をつけている", slitX - 26, cy - slitHalf - 18,
          { color: PL.col("danger"), size: 10.5, align: "right", weight: "700" });
      }

      // 飛行中的光子
      flying.forEach(p => {
        const x = laserX + 26 + p.progress * (screenX - laserX - 26);
        let y = cy;
        if (x > slitX) {
          const f = (x - slitX) / (screenX - slitX);
          y = cy + (py(p.y) - cy) * f;
        }
        D.disc(ctx, x, y, 2.6, { fill: lamColor, glow: lamColor, glowSize: 8 });
      });

      // 螢幕與累積的光點
      // 光屏正面：光點一顆一顆打上去，慢慢排成一條一條的亮紋
      AP.carrier(ctx, screenX + 18, H - 46, H - 50);
      const paper = AP.paperScreen(ctx, screenX + 18, (24 + H - 54) / 2, 40, H - 78);
      grip.place(screenX + 18, H - 74);
      // A teacher can compare predicted fringes at t = 0. No predictions
      // are written to the sensor or histogram used for real detections.
      const prediction = compareFringes && !received && !flying.length;
      if(!plotted){
        pixels.fillStyle="#071321";pixels.fillRect(0,0,sensor.width,sensor.height);
      }
      pixels.fillStyle=lamColor;
      for(let i=plotted;i<hits.length;i++){
        const X=6+((i*7919)%997)/997*88,Y=500*(1-hits[i]/half);
        pixels.fillRect(X-3,Y-4,6,8);
      }
      plotted=hits.length;
      const top=py(half),bot=py(-half),height=bot-top;
      ctx.save();ctx.fillStyle="#071321";ctx.fillRect(paper.x,paper.y,paper.w,paper.h);
      const axisX=screenX+56,span=W-axisX-14,peak=peakIntensity();
      if (prediction) {
        ctx.fillStyle=lamColor;
        for(let j=0;j<Math.ceil(height);j++) {
          const mm=half*(1-2*(j+.5)/height);
          ctx.globalAlpha=Math.sqrt(intensity(mm)/peak);
          ctx.fillRect(paper.x+2,top+j,paper.w-4,1);
        }
      } else ctx.drawImage(sensor,paper.x,top,paper.w,height);
      ctx.restore();
      D.rect(ctx,axisX-4,top-7,span+9,height+14,{fill:"#12263d",stroke:"#506780",width:1.2,r:5});
      for(let n=-2;n<=2;n++){
        const y=py(half*n/2);
        D.line(ctx,axisX,y,axisX+span,y,n?"#384f6b":"#7898b9",1,[4,3]);
      }
      ctx.save();ctx.beginPath();ctx.moveTo(axisX,top);
      for(let i=0;i<=360;i++){
        const mm=half*(1-i/180);
        ctx.lineTo(axisX+span*intensity(mm)/peak,py(mm));
      }
      ctx.lineTo(axisX,bot);ctx.lineWidth=2;ctx.strokeStyle="#77edce";ctx.stroke();
      ctx.closePath();ctx.fillStyle="rgba(110,235,201,.18)";ctx.fill();ctx.restore();
      D.text(ctx,prediction?"予測":"落下地点",screenX+18,17,{color:fg,size:11,align:"center",weight:"700"});
      D.text(ctx,"理論",axisX+span/2,16,{color:fg,size:11,align:"center",weight:"700"});
      D.text(ctx,"±"+half+" mm",axisX+span/2,29,{color:dim,size:10.5,align:"center"});
      const dx=fringeSpacing();
      if(both){
        for(let n=-Math.floor(half/dx);n<=Math.floor(half/dx);n++){
          const y=py(n*dx);
          D.line(ctx,screenX+42,y,screenX+49,y,m,n?1.3:2.4);
        }
        // Mark the same two interference orders, without printing their
        // separation. The envelope still attenuates the outer bright band.
        if(prediction) for(const n of [0,4]) {
          const y=py(n*dx), ink=n?PL.col("accent-2"):fg;
          D.line(ctx,screenX-10,y,screenX+1,y,ink,1.7);
          D.text(ctx,W<480?String(n):"m = "+n,screenX-13,y+4,{size:11,align:"right",weight:"700",color:ink});
        }
        const big=screenX-slitX>112;
        D.text(ctx,"Δy = "+dx.toFixed(2)+" mm",big?(screenX+slitX)/2:10,big?H-72:37,
          {color:m,size:11,weight:"700",align:big?"center":"left"});
      }

      const vis = visibility();
      PL.ui.caption(cv, cDetect.get() && mode === "double"
        ? "検出器をつけた：光子がどちらのスリットを通ったかがわかると、干渉の項は消え、スクリーンには単スリット 2 本分の模様をたしたものしか残りません。"
        : mode === "sum"
          ? "これは 2 本の単スリットの模様をそのままたしたもので、干渉はありません。二重スリットと比べたときに増えている項が干渉です。"
          : mode === "single"
            ? "単スリットには回折の包絡線だけがあり、細いしまはありません。"
            : "光子 1 個 1 個がどこに着くかはでたらめですが、たまっていくと干渉の模様になります。");

      rDx.set(mode === "double" && !cDetect.get() ? dx : "しまがない", 3);      // 單縫、裝了偵測器都沒有等距的條紋可以量
      rCount.set(received, 0);
      rVis.set(vis, 2);
      rMode.set(mode === "single" ? "回折だけ" : mode === "double" && !cDetect.get() ? "干渉あり" : "干渉なし");
      cv.state = { lam: sLam.get(), rgb: lamColor, d: sD.get(), a: sW.get(), L: sL.get(), mode, detect: cDetect.get(), hits, flying, half, dx, vis, rate: sRate.get(), at: intensity, peak: peakIntensity(), prediction };
    }

    /* 可見光波長轉近似顏色，讓「換波長」在畫面上看得出來 */
    function wavelengthColor(nm) {
      let r = 0, g = 0, b = 0;
      if (nm < 440) { r = -(nm - 440) / 60; b = 1; }
      else if (nm < 490) { g = (nm - 440) / 50; b = 1; }
      else if (nm < 510) { g = 1; b = -(nm - 510) / 20; }
      else if (nm < 580) { r = (nm - 510) / 70; g = 1; }
      else if (nm < 645) { r = 1; g = -(nm - 645) / 65; }
      else { r = 1; }
      const f = nm > 700 ? 0.4 : nm < 420 ? 0.4 : 1;
      return "rgb(" + Math.round(255 * r * f) + "," + Math.round(255 * g * f) + "," + Math.round(255 * b * f) + ")";
    }

    function chart() {
      cc.clear();
      const half = halfWidth();
      const peak = peakIntensity();
      const gph = PL.graph(cc, { x: 44, y: 14, w: cc.W - 58, h: cc.H - 36 },
        { x0: -half, x1: half, y0: 0, y1: 1.15 });
      gph.frame({ xlabel: "スクリーン上の位置 (mm)", ylabel: "強さ（相対値）" });
      gph.grid(6, 4);

      // 實際落點的直方圖：光子越多越貼近理論曲線
      const bins = 60;
      const counts = new Array(bins).fill(0);
      hits.forEach(y => {
        const i = Math.floor((y + half) / (2 * half) * bins);
        if (i >= 0 && i < bins) counts[i] += 1;
      });
      const maxCount = Math.max(1, ...counts);
      counts.forEach((n, i) => {
        if (!n) return;
        const y0 = -half + (2 * half) * i / bins;
        const y1 = -half + (2 * half) * (i + 1) / bins;
        const h = n / maxCount;
        const x0 = gph.X(y0), x1 = gph.X(y1);
        D.rect(cc.ctx, x0, gph.Y(h), Math.max(1, x1 - x0 - 1), gph.Y(0) - gph.Y(h),
          { fill: "rgba(140,190,230,0.35)" });
      });

      gph.fn(y => intensity(y) / peak, { color: MC(), width: 2.2, samples: 320 });
    }

    function drawAll() { scene(); chart(); }

    const anim = PL.loop(dt => {
      if (dt && !paused) {
        // 依速率發射光子；速率低時真的就是一顆一顆
        const rate = sRate.get();
        flying.forEach(p => { p.progress += dt * 1.4; });
        emitTimer += dt * rate;
        while (emitTimer >= 1) {
          emitTimer -= 1;
          // Age each photon from its own emission time, even at low frame rates.
          flying.push({ progress: emitTimer / rate * 1.4, y: sampleY() });
        }
        // 抵達螢幕就變成一個永久的光點
        const arrived = flying.filter(p => p.progress >= 1);
        arrived.forEach(p => record(p.y));
        trim();
        flying = flying.filter(p => p.progress < 1);
      }
      drawAll();
    }, 45);

    cv.onResize(scene); cc.onResize(chart);
    drawAll(); anim.start();
    return {
      stop() { anim.stop(); cv.destroy(); cc.destroy(); },
      teacherFrame() { clear(); compareFringes=true; anim.reset(); drawAll(); },
      rerender: drawAll
    };
  }});

  /* 單狹縫繞射 —— 光具座：雷射 → 單狹縫 → 光屏，光屏正面攤開後對齊強度曲線
   *
   * 舊版整個畫面只有一張 sinc² 圖和右邊一條直立的亮帶，看不出實驗是怎麼做的。
   * 現在上方是光具座：雷射（顏色跟著波長）、寬度可調的單狹縫、光屏，
   * 狹縫後的光張開的角度跟著 λ/a 變；中間一條是「從正面看光屏」看到的亮紋，
   * 與下方強度曲線的橫軸一一對齊——中央亮紋的寬度就是兩個第一暗紋之間。
   */
  PL.register("diffraction", { build(root) {
    const L = PL.ui.layout(root, { controls: "bottom", chrome: "quiet" });
    const cv = PL.canvas.create(L.canvasWrap,.66,820,{minH:362});
    const sA = PL.ui.slider(L.controls, { label: "スリットの幅 a", min: 20, max: 120, step: 5, value: 60, unit: "μm", digits: 0, onInput: () => draw() });
    const sLam = PL.ui.slider(L.controls, { label: "波長 λ", min: 400, max: 700, step: 10, value: 550, unit: "nm", digits: 0, onInput: () => draw() });
    PL.ui.note(L.controls, "微調整つまみで幅 a を変えよう。スリットが狭いほど、波長が長いほど中央の明線は広がる。第 1 暗線の条件は a sinθ = λ。スクリーンは 2 m 先にある。");
    const rW = PL.ui.readout(L.readouts, { label: "中央の明線の半分の幅 λL/a", unit: "mm" });
    const rTh = PL.ui.readout(L.readouts, { label: "1 番目の暗線の角度 θ", unit: "°" });
    const UM = 1.2, MM = 80;                          // 光屏位置的顯示範圍（內部單位）；1 單位 = 80 mm（L = 2 m）
    /*
     * 狹縫寬在畫面上的開口：刻意畫得比真實比例大，呈現上下刀片的位置。
     * 開口占板高 GAP0 ~ GAP0 + GAPK；把手位在微調輪的指標。
     */
    const GAP0 = 0.08, GAPK = 0.42;
    let wheelX=0,wheelY=0;
    const dial=2*Math.PI/3;
    const grip=PL.ui.handle(cv,{slider:sA,label:"スリットの微調整つまみ（回して幅を変える）",
      toValue:(x,y)=>70+50*Math.atan2(x-wheelX,wheelY-y)/dial});
    /*
     * 播放時：雷射的平面波前一道道打到狹縫板，只有開口那一段穿過去，
     * 之後以狹縫為中心向外擴散成弧形波前（惠更斯）。
     * 每段弧的亮度是該方向的振幅 |sinc|——中央方向最亮、第一暗紋方向完全沒有波，
     * 次亮紋方向淡淡的。縫越窄、λ 越長，亮的那一片張得越開。
     * 第一次開光時，波前要走到光屏，光屏才亮起來。
     */
    const clock = PL.motion.clock(() => draw());
    function draw() {
      const { ctx, W, H } = cv; cv.clear(); D.bg(cv);
      const AP = PL.apparatus, a = sA.get(), lam = sLam.get() / 40, col = nmColor(sLam.get()), ink = nmInk(sLam.get()), u1 = lam / a;
      const sinc = b => Math.abs(b) < 1e-4 ? 1 : (Math.sin(b) / b) ** 2;
      const I = u => sinc(Math.PI * a * u / lam);
      /* 上方：光具座（側視） */
      const sh = Math.round(H * 0.42), tableY = sh - 6, railY = tableY - 26, cyB = Math.round((16 + railY - 22) / 2);
      AP.labStrip(ctx, W, sh, tableY, {});
      AP.bench(ctx, 18, W - 18, railY, { pxPerCm: 5 });
      const lx=89, sx=Math.round(Math.max(150,W*.34)), scx = W - 60, hS = (railY - 22 - cyB) * 2, sc = (hS / 2 - 4) / UM;
      const plateH = (railY - 16 - cyB) * 1.4, gapPx = plateH * (GAP0 + GAPK * (a - 20) / 100);
      wheelX=sx-49;wheelY=cyB+Math.min(47,railY-cyB-31);
      // 光走過的距離：沒按過播放（t = 0）就當作已經是穩定狀態
      const t = clock.t, played = t > 0, V = 170, sFront = played ? t * V : Infinity;
      const ox = sx + 4, Ldist = scx - 11 - ox, s2 = sFront - (ox - lx);
      const lit = played ? PL.clamp((s2 - Ldist) / 40, 0, 1) : 1;
      cv.state = { lit, Ldist, wlOrigin: ox - lx };
      const wl = 9 + (sLam.get() - 400) / 300 * 9;     // 畫面上的波長（只做比例示意）
      AP.carrier(ctx, lx - 26, railY, cyB + 7);
      AP.laser(ctx, lx, cyB, 0, { len: 66 });
      D.text(ctx, sLam.get() + " nm", lx - 34, cyB - 14, { color: col, size: 10.5, align: "center", weight: "800" });
      // 擴束後的雷射光：寬度蓋過整個開口，平面波前一道道往右走
      const bh = plateH * (GAP0 + GAPK) / 2 + 3, bEnd = Math.min(sx - 5, lx + 2 + sFront);
      ctx.save(); ctx.globalAlpha = 0.16; ctx.fillStyle = ink; ctx.fillRect(lx + 2, cyB - bh, Math.max(0, bEnd - lx - 2), bh * 2); ctx.restore();
      ctx.save(); ctx.globalAlpha = 0.9; D.line(ctx, lx + 2, cyB, bEnd, cyB, col, 2.4); ctx.restore();
      ctx.save(); ctx.strokeStyle = ink; ctx.lineWidth = 1.6; ctx.globalAlpha = 0.75;
      const ph = ((played ? t * V : 0) % wl + wl) % wl;
      for (let x = lx + 4 + ph; x < bEnd; x += wl) { ctx.beginPath(); ctx.moveTo(x, cyB - bh); ctx.lineTo(x, cyB + bh); ctx.stroke(); }
      ctx.restore();
      // 狹縫後張開的光：中央亮紋（到第一暗紋）最亮，兩側次亮紋淡淡的；波前還沒到的地方不亮
      ctx.save();
      ctx.beginPath(); ctx.rect(ox, 0, Ldist, sh); ctx.clip();
      if (played) { ctx.beginPath(); ctx.arc(ox, cyB, Math.max(0, s2), 0, Math.PI * 2); ctx.clip(); }
      const fan = (u0, uA, alpha) => {
        ctx.save(); ctx.globalAlpha = alpha; ctx.fillStyle = col; ctx.beginPath();
        ctx.moveTo(ox, cyB); ctx.lineTo(scx - 11, cyB + PL.clamp(u0, -UM, UM) * sc); ctx.lineTo(scx - 11, cyB + PL.clamp(uA, -UM, UM) * sc); ctx.closePath(); ctx.fill(); ctx.restore();
      };
      fan(-u1, u1, 0.22); fan(u1, 2 * u1, 0.07); fan(-2 * u1, -u1, 0.07);
      // 弧形波前：亮度 = 該方向振幅 |sinc|
      const phMax=Math.atan(UM*sc/Ldist), rMax=Math.hypot(Ldist,UM*sc), dph=phMax/14;
      ctx.lineWidth = 1.6; ctx.strokeStyle = ink;
      const ph2 = played ? ((s2 % wl) + wl) % wl : 0;
      for (let r = ph2 + 2; r < Math.min(rMax, played ? s2 : Infinity); r += wl) {
        for (let p = -phMax; p < phMax; p += dph) {
          const amp = Math.sqrt(I(Math.tan(p + dph / 2) * Ldist / sc));
          if (amp < 0.04) continue;
          ctx.globalAlpha = 0.9 * amp;
          ctx.beginPath(); ctx.arc(ox, cyB, r, p, p + dph); ctx.stroke();
        }
      }
      ctx.restore();
      AP.slitPlate(ctx, sx, cyB, plateH, [0], gapPx, col);
      AP.carrier(ctx, sx, railY, cyB + plateH / 2 + 14);
      D.text(ctx,"a = "+a+" μm",sx,cyB-plateH/2-8, { color: PL.col("text"), size: 10.5, align: "center", weight: "700" });
      // 縫寬只佔幾個畫素。把刀片連到有刻度的微調輪，讓手指能轉到每一格。
      const angle=dial*(a-70)/50, wx=wheelX,wy=wheelY;
      AP.steel(ctx,wx,wy-3,sx-wx+2,6);
      D.line(ctx,sx+7,cyB-gapPx/2,sx+12,cyB-gapPx/2,PL.col("text"),1.4);
      D.line(ctx,sx+7,cyB+gapPx/2,sx+12,cyB+gapPx/2,PL.col("text"),1.4);
      D.disc(ctx,wx,wy,27,{fill:"#344051",stroke:"#9aabbc",width:2});
      D.disc(ctx,wx,wy,17,{fill:"#1e2635",stroke:"#56677a",width:1.4});
      const at=(a,r)=>[wx+r*Math.sin(a),wy-r*Math.cos(a)];
      for(let k=-10;k<=10;k++){
        const th=dial*k/10,major=k%5===0;
        D.line(ctx,...at(th,major?17:21),...at(th,24),major?"#eaf6ff":"#aabac9",major?1.8:1);
      }
      const tip=at(angle,20);
      D.line(ctx,wx,wy,...tip,"#ffcc69",3);
      AP.brassDisc(ctx,wx,wy,5);AP.brassDisc(ctx,...tip,4.4);
      grip.place(...tip);
      // 光屏（側視）：屏面上的亮度就是 sinc² 分布
      const paper = AP.paperScreen(ctx, scx, cyB, 18, hS);
      AP.carrier(ctx, scx, railY, cyB + hS / 2 + 20);
      for (let y = paper.y; y < paper.y + paper.h; y += 2) { ctx.globalAlpha = I((y - cyB) / sc) * lit; ctx.fillStyle = col; ctx.fillRect(paper.x + 1, y, paper.w - 2, 2); }
      ctx.globalAlpha = 1;
      D.text(ctx, "スクリーン", scx - 16, paper.y + 10, { color: PL.col("text-dim"), size: 10, align: "right" });
      /* 中間：從正面看光屏的亮紋，橫軸與下方的強度曲線對齊 */
      const gx = 44, gw = W - gx - 20, by = sh + 26, bh2 = 26;
      // 中央亮紋的標尺要在暗色亮紋條「之前」畫：墨色對比是依底下已畫的東西判斷，
      // 先畫暗條的話，淺色台上這條標尺會被當成畫在暗底上而變成淺色、看不見
      const cxB = gx + gw / 2, hw = u1 / UM * gw / 2;
      if (hw < gw / 2 - 4) {
        D.line(ctx, cxB - hw, by - 4, cxB + hw, by - 4, PL.col("text-dim"), 1.2);
        D.line(ctx, cxB - hw, by - 7, cxB - hw, by - 1, PL.col("text-dim"), 1.2); D.line(ctx, cxB + hw, by - 7, cxB + hw, by - 1, PL.col("text-dim"), 1.2);
        D.text(ctx, PL.fmt(u1*MM*2,1)+" mm",cxB,by-10, { color: PL.col("text"), align:"center", size: 11,weight:"700" });
      }
      ctx.fillStyle = "rgb(18,20,26)"; ctx.fillRect(gx, by, gw, bh2);
      PL.theme.note(ctx, "rgb(18,20,26)", gx, by, gw, bh2);
      for (let x = 0; x < gw; x += 2) { ctx.globalAlpha = Math.sqrt(I(-UM + 2 * UM * x / gw)) * lit; ctx.fillStyle = col; ctx.fillRect(gx + x, by + 1, 2, bh2 - 2); }
      ctx.globalAlpha = 1;
      D.text(ctx, lit < 1 ? "スクリーンを正面から見た図（光が届いたら）" : "暗部を強調", gx + 6, by + bh2 - 8, { color: "rgba(230,236,248,0.75)", size: 9.5 });
      /* 下方：強度曲線 */
      const gy = by + bh2 + 26, gh = H - gy - 22;
      const g = PL.graph(cv, { x: gx, y: gy, w: gw, h: gh }, { x0: -UM * MM, x1: UM * MM, y0: 0, y1: 1.05 });
      g.frame({ title: "回折の強さの分布 I ∝ sinc²", xlabel: "スクリーンの位置 (mm)" }); g.grid(6, 4);
      for(const sign of [-1,1]){
        const x=cxB+sign*hw;
        D.line(ctx,x,by+bh2,x,by+bh2+6,PL.theme.pale(.52),1.3);
      }
      g.fn(x => I(x / MM), { color: col, width: 2.2, samples: 320 });
      g.vline(u1 * MM, { color: PL.col("text-faint"), dash: [3, 3], width: 1 });
      g.vline(-u1 * MM, { color: PL.col("text-faint"), dash: [3, 3], width: 1 });
      rW.set(u1 * MM, 1); rTh.set(Math.asin(sLam.get() / 1000 / a) * 180 / Math.PI, 2);
    }
    cv.onResize(draw); draw();
    return { stop() { clock.stop(); cv.destroy(); }, rerender: draw };
  }});

  /* 偏振
   *
   * 播放時沿光束畫出電場向量（從正面看偏振片的同一個視角：箭頭方向 = 電場在橫截面上的方向）。
   *   光源 → 偏振片1：自然光，每一小段波列的振動方向都不一樣，隨光一起往前走
   *   偏振片1 → 2   ：只剩沿透光軸（鉛直）的振動，振幅降為 1/√2（強度減半）
   *   偏振片2 之後   ：電場投影到第二片的透光軸上，振幅 × cosθ，強度 × cos²θ（馬呂士定律）
   * 照度計指針是有阻尼的機械指針：轉動偏振片後會晃一下才停在 cos²θ。
   */
  PL.register("polarization", { build(root) {
    const L = PL.ui.layout(root, { controls: "bottom", chrome: "quiet" });
    const cv = PL.canvas.create(L.canvasWrap,.5,780,{minH:258});
    const sTh = PL.ui.slider(L.controls, { label: "2 枚の偏光板のなす角 θ", min: 0, max: 180, step: 1, value: 45, unit: "°", digits: 0, onInput: () => draw() });
    PL.ui.note(L.controls, "マリュスの法則：2 枚目を通ったあとの強さは I = I₀cos²θ。2 枚が垂直（90°）なら真っ暗です。");
    const rI = PL.ui.readout(L.readouts, { label: "通りぬける光の強さ I/I₀", unit: "" });
    // 直接抓第二片偏振片的轉鈕旋轉：轉鈕相對圓心的方向就是透光軸方向。
    // 滑桿 0–180° 對應轉鈕走右半圈（上 → 右 → 下）；手拖到左半圈時停在端點，
    // 不換算成 θ+180°——那樣轉鈕會突然跳到對面，學生會以為偏振片被翻了過去。
    let g2x = 0, gcy = 0;
    const grip = PL.ui.handle(cv, { slider: sTh, label: "偏光板 2（回す）",
      toValue: (x, y) => { const d = Math.atan2(x - g2x, gcy - y) * 180 / Math.PI; return d >= 0 ? d : (y < gcy ? 0 : 180); } });
    const needle = PL.motion.follower(Math.cos(sTh.get() * Math.PI / 180) ** 2, { omega: 6, zeta: 0.28 });
    const clock = PL.motion.clock(dt => draw(dt));
    // 自然光每段波列的振動方向：用波列編號做固定的偽亂數，讓它跟著光往前走而不是原地閃爍
    const randAng = k => { const x = Math.sin(k * 127.1 + 311.7) * 43758.5453; return (x - Math.floor(x)) * Math.PI; };
    function draw(dt) {
      const { ctx, W, H } = cv; cv.clear(); D.bg(cv);
      const th = sTh.get() * Math.PI / 180, cy = H * 0.49, I = PL.cosd(sTh.get()) ** 2;
      const p1x=W*.348,p2x=W*.59,r=Math.min(40,W*.077);
      g2x = p2x; gcy = cy;
      const AP = PL.apparatus;
      /* 光具座上：光源箱 → 偏振片 1 → 偏振片 2 → 照度計 */
      AP.benchTop(ctx, W, H, H - 18);
      AP.bench(ctx, 30, W - 30, H - 44, { pxPerCm: 5 });
      AP.carrier(ctx,65,H-44,cy+32);
      AP.lampHouse(ctx, 86, cy, 0.9);
      AP.carrier(ctx, p1x, H - 44, cy + r + 20); AP.carrier(ctx, p2x, H - 44, cy + r + 20);
      // 光束（亮度分段）
      const beam = (x0, x1, alpha, col) => { ctx.save(); ctx.globalAlpha = alpha; ctx.strokeStyle = col; ctx.lineWidth = 14; ctx.beginPath(); ctx.moveTo(x0, cy); ctx.lineTo(x1, cy); ctx.stroke(); ctx.restore(); };
      beam(90, p1x, 0.5, "#ffe08a"); beam(p1x, p2x, 0.5, MC()); if(I>0) beam(p2x,W-96,I*.9,MC());
      /* 電場向量：E = A cos(kx − ωt)，畫在每個取樣點上 */
      const light = PL.theme.isLight();
      const lamPx = 64, v = 70, t = clock.t, A0 = r * 0.62, A1 = A0 / Math.SQRT2;
      const eCol0 = light ? "#b8860b" : "#ffe9a8", eCol = light ? "#c2185b" : "#ffc1d8";
      const vec = (x, ang, amp, col) => {
        const e = amp * Math.cos(2 * Math.PI * (x - v * t) / lamPx);
        if (Math.abs(e) < 0.8) return;
        const dx = e * Math.sin(ang), dy = -e * Math.cos(ang);
        D.line(ctx, x, cy, x + dx, cy + dy, col, 1.6);
        D.disc(ctx, x + dx, cy + dy, 1.8, { fill: col });
      };
      ctx.save(); ctx.globalAlpha = 0.9;
      for (let x = 98; x < p1x - r * 0.2; x += 8) vec(x, randAng(Math.floor((x - v * t) / (lamPx * 0.5))), A0, eCol0);
      for (let x = p1x + 6; x < p2x - r * 0.2; x += 8) vec(x, 0, A1, eCol);
      // 通過偏振片2：只剩投影到它透光軸上的分量（cosθ 帶正負號，方向翻轉也照實畫）
      for (let x = p2x + 6; x < W - 100; x += 8) vec(x, th, A1 * Math.cos(th), eCol);
      ctx.restore();
      const disc = (x, ang, lab) => { AP.polarizer(ctx, x, cy, r, ang); D.arrow(ctx, x, cy, x + r * 0.8 * Math.sin(ang), cy - r * 0.8 * Math.cos(ang), { color: PL.col("accent-2"), width: 2.2 }); D.text(ctx, lab, x, cy-r-31, { color: PL.col("text"), size: 11, align: "center", weight: "700" }); };
      disc(p1x,0,"偏光板 1");disc(p2x,th,W<490?"θ = "+sTh.get()+"°":"偏光板 2（θ="+sTh.get()+"°）");
      ctx.save();ctx.strokeStyle=MC();ctx.lineWidth=1.5;ctx.beginPath();
      ctx.arc(p2x,cy,r*.56,-Math.PI/2,th-Math.PI/2);ctx.stroke();ctx.restore();
      D.line(ctx,p2x,cy,p2x,cy-r*.8,PL.theme.pale(.7),1,[3,3]);
      grip.place(p2x + Math.sin(th) * (r + 6), cy - Math.cos(th) * (r + 6));
      D.text(ctx, "自然光", (98+p1x-r)/2-17,cy+r+20, { color: PL.col("text-dim"), size: 10.5, align: "center" });
      D.text(ctx, "直線偏光", (p1x+p2x)/2,cy+r+20, { color: PL.col("text-dim"), size: 10.5, align: "center" });
      // 照度計：指針就是穿透強度（機械指針有慣性與阻尼）
      AP.carrier(ctx, W - 70, H - 44, cy + 30);
      AP.meter(ctx, W - 70, cy, 28, PL.clamp(needle.update(I, dt, clock.running), -0.05, 1.05), "I/I₀", { max: 1 });
      D.text(ctx,"I₀",(p1x+p2x)/2,cy-r*.56,{align:"center",color:MC(),weight:"700"});
      AP.lcd(ctx,W-105,cy-56,70,22,(I*100).toFixed(1)+" %",{align:"center"});
      cv.state = { ratio: needle.value, I };
      rI.set(I, 3);
    }
    cv.onResize(() => draw()); draw();
    return { stop() { clock.stop(); cv.destroy(); }, rerender: () => draw() };
  }});

  /* 色散與稜鏡
   *
   * 舊版的出射彩色扇形是固定角度畫出來的，入射角怎麼調、色散角讀數都不變。
   * 現在每個顏色都真的用司乃耳定律追跡：火石玻璃（F2）的折射率依柯西公式
   * n(λ) = 1.5942 + 0.00895/λ²（λ 以 µm 計），紫光 n≈1.650、紅光 n≈1.613。
   * 入射角太小時光在第二面發生全反射，也照實畫出來。
   *
   * 播放時白光是各色光點疊在一起前進（間距 ∝ 波長）；進入玻璃後每一色都變慢、
   * 間距縮短為 1/n，紫光的 n 最大所以最慢——這就是它偏折最多的原因。
   * 光屏裝在可轉的臂上，始終對著出射光譜（分光儀的望遠鏡也是這樣轉過去找譜線）。
   */
  PL.register("dispersion", { build(root) {
    const L = PL.ui.layout(root, { chrome: "quiet" });
    const cv = PL.canvas.create(L.canvasWrap,.62,780,{minH:268});
    const sTh = PL.ui.slider(L.controls, { label: "入射角", min: 20, max: 70, step: 1, value: 45, unit: "°", digits: 0, onInput: () => draw() });
    PL.ui.note(L.controls, "屈折率は波長によって違います。紫の光がいちばん大きく曲がり、赤がいちばん小さく曲がるので、白色光はスペクトルに分かれます。");
    const rSpread = PL.ui.readout(L.readouts, { label: "分散の角（紫−赤）", unit: "°" });
    // 第一面的折射角在整個入射角範圍內都有定義（全反射只會發生在第二面），
    // 讓「入射角 → 折射角」這條關係在任何角度都量得到
    const rRef = PL.ui.readout(L.readouts, { label: "1 つ目の面の屈折角（550 nm）", unit: "°" });
    const nGlass = nm => 1.5942 + 0.00895 / Math.pow(nm / 1000, 2);
    const LAMS = [400, 450, 500, 550, 600, 650, 700];
    // 直接抓光源箱繞入射點轉：光源到入射點的方向與法線的夾角就是入射角
    let gP = { x: 0, y: 0 }, gN = { x: 1, y: 0 };
    const grip = PL.ui.handle(cv, { slider: sTh, label: "光源（入射角）",
      toValue: (x, y) => {
        const dx = gP.x - x, dy = gP.y - y, m = Math.hypot(dx, dy) || 1;
        const dot = (gN.x * dx + gN.y * dy) / m, cr = (gN.x * dy - gN.y * dx) / m;
        return -Math.atan2(cr, dot) * 180 / Math.PI;
      } });
    const clock = PL.motion.clock(() => draw());
    const rot = (v, a) => ({ x: v.x * Math.cos(a) - v.y * Math.sin(a), y: v.x * Math.sin(a) + v.y * Math.cos(a) });
    const dotp = (a, b) => a.x * b.x + a.y * b.y;
    // 向量形式的司乃耳定律；nrm 指向入射側。全反射時回傳 null
    function refract(d, nrm, eta) {
      const ci = -dotp(nrm, d), k = 1 - eta * eta * (1 - ci * ci);
      if (k < 0) return null;
      const c = eta * ci - Math.sqrt(k);
      return { x: eta * d.x + c * nrm.x, y: eta * d.y + c * nrm.y };
    }
    function hitSeg(o, d, a, b) {
      const ex = b.x - a.x, ey = b.y - a.y, den = d.x * ey - d.y * ex;
      if (Math.abs(den) < 1e-9) return null;
      const t = ((a.x - o.x) * ey - (a.y - o.y) * ex) / den, u = ((a.x - o.x) * d.y - (a.y - o.y) * d.x) / den;
      return t > 1e-6 && u >= 0 && u <= 1 ? { t, x: o.x + d.x * t, y: o.y + d.y * t } : null;
    }
    function draw() {
      const { ctx, W, H } = cv; cv.clear(); D.bg(cv);
      const AP = PL.apparatus, light = PL.theme.isLight();
      const tableY = H - 22;
      const Lp = Math.min(W * 0.2, H * 0.36), hP = Lp * Math.sqrt(3) / 2;
      const cx = W * 0.4, cy = H * 0.36;
      const A = { x: cx, y: cy - hP * 2 / 3 }, B = { x: cx - Lp / 2, y: cy + hP / 3 }, C = { x: cx + Lp / 2, y: cy + hP / 3 };
      const faces = [[A, B], [B, C], [C, A]];
      // A→B→C 在 y 軸向下的畫布上是逆時針繞行，邊向量 (ex, ey) 的朝外法線是 (−ey, ex)
      const outN = faces.map(([a, b]) => { const ex = b.x - a.x, ey = b.y - a.y, m = Math.hypot(ex, ey); return { x: -ey / m, y: ex / m }; });
      AP.benchTop(ctx, W, H, tableY);
      // 稜鏡台：平台＋立柱
      AP.carrier(ctx, cx, tableY, B.y + 6);
      ctx.fillStyle = light ? "rgb(150,156,166)" : "rgb(120,128,140)"; ctx.fillRect(B.x - 10, B.y + 1, Lp + 20, 6);
      const P = { x: (A.x + B.x) / 2, y: (A.y + B.y) / 2 };
      const th = sTh.get() * Math.PI / 180, Nin = { x: -outN[0].x, y: -outN[0].y };
      gP = P; gN = Nin;
      const din = rot(Nin, -th);
      const reach=Math.min(170,P.x-54);
      const S={x:P.x-reach*din.x,y:P.y-reach*din.y};
      // 追跡一個波長：入射面折射 → 玻璃內（可能全反射幾次）→ 由某一面射出
      function trace(nm) {
        const n = nGlass(nm), inner = [P];
        let d = refract(din, outN[0], 1 / n), cur = P, from = 0;
        for (let k = 0; k < 4; k++) {
          let best = null, bi = -1;
          faces.forEach(([a, b], i) => { if (i === from) return; const h = hitSeg(cur, d, a, b); if (h && (!best || h.t < best.t)) { best = h; bi = i; } });
          if (!best) break;
          inner.push({ x: best.x, y: best.y });
          const N = outN[bi], out = refract(d, { x: -N.x, y: -N.y }, n);
          if (out) return { n, inner, out, Q: best, face: bi, tir: k > 0 };
          const dn = dotp(d, N); d = { x: d.x - 2 * dn * N.x, y: d.y - 2 * dn * N.y };   // 全反射
          cur = best; from = bi;
        }
        return { n, inner, out: null, Q: inner[inner.length - 1], face: -1, tir: true };
      }
      const rays = LAMS.map(nm => Object.assign({ nm }, trace(nm)));
      const ends = [trace(400), trace(700)];
      // 光屏臂：對準中間色（550 nm）的出射方向；若它沒從第二面射出就停在預設方向
      const mid = rays[3], viaAC = mid.out && mid.face === 2;
      const aim = viaAC ? mid.out : rot({ x: 1, y: 0 }, 0.6), Q0 = viaAC ? mid.Q : C;
      const Dscr=Math.min(W*.36,(tableY-56-Q0.y)/Math.max(.2,aim.y));
      const Sc = { x: Q0.x + aim.x * Dscr, y: Q0.y + aim.y * Dscr }, tan = { x: -aim.y, y: aim.x }, half = Math.min(52,H*.137);
      const onScreen = (o, d) => { const den = dotp(d, aim); if (den < 0.05) return null; const t = dotp({ x: Sc.x - o.x, y: Sc.y - o.y }, aim) / den; const x=o.x+d.x*t,y=o.y+d.y*t;
        return t>0&&Math.hypot(x-Sc.x,y-Sc.y)<=half?{x,y,t}:null; };

      // 光源箱（轉向入射點）
      const leg=S.x-18*din.x;
      AP.carrier(ctx,leg,tableY,S.y-18*din.y+10);
      AP.carrier(ctx,Sc.x,tableY,Sc.y);
      ctx.save(); ctx.translate(S.x, S.y); ctx.rotate(Math.atan2(din.y, din.x)); AP.lampHouse(ctx, 0, 0, 0.62); ctx.restore();
      grip.place(S.x - din.x * 18, S.y - din.y * 18);
      // 法線（入射點）
      D.line(ctx, P.x - Nin.x * 46, P.y - Nin.y * 46, P.x + Nin.x * 40, P.y + Nin.y * 40, PL.theme.pale(0.4), 1, [4, 4]);
      AP.prismGlass(ctx, A, B, C);
      // 光屏（可轉臂上的白紙）
      ctx.save(); ctx.translate(Sc.x, Sc.y); ctx.rotate(Math.atan2(aim.y, aim.x));
      ctx.fillStyle = "rgb(246,245,238)"; ctx.fillRect(0, -half, 7, half * 2);
      ctx.strokeStyle = "rgba(90,96,110,0.9)"; ctx.lineWidth = 2; ctx.strokeRect(0, -half, 7, half * 2);
      ctx.restore();
      D.text(ctx, "スクリーン", Sc.x + tan.x * (half + 14), Sc.y + tan.y * (half + 14), { color: PL.col("text-dim"), size: 10.5, align: "center" });

      // 靜態光路：入射白光、玻璃內、出射各色
      const white = light ? "rgba(120,110,90,0.75)" : "rgba(255,248,225,0.85)";
      D.line(ctx, S.x, S.y, P.x, P.y, white, 3);
      D.text(ctx, "白色光", (S.x + P.x) / 2 - 8, (S.y + P.y) / 2 - 10, { color: PL.col("text-dim"), size: 11, align: "right" });
      const t = clock.t, played = t > 0, c = 190;
      ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, tableY); ctx.clip();
      rays.forEach(r => {
        const col = nmInk(r.nm);
        ctx.save(); ctx.globalAlpha = 0.55; ctx.strokeStyle = col; ctx.lineWidth = 1.4;
        ctx.beginPath(); r.inner.forEach((q, i) => i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y)); ctx.stroke();
        if (r.out) {
          const hit = r.face === 2 ? onScreen(r.Q, r.out) : null;
          r.end = hit || {x:r.Q.x+r.out.x*W,y:r.Q.y+r.out.y*W};
          ctx.globalAlpha = 0.85; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.moveTo(r.Q.x, r.Q.y); ctx.lineTo(r.end.x, r.end.y); ctx.stroke();
        }
        ctx.restore();
        // 光點：空氣中速率 c、玻璃中 c/n；頻率不變，所以間距（波長）在玻璃裡縮成 1/n
        const gap = 24 * r.nm / 700, o = { gap, r: 2.1, color: col, glow: 4, front: true };
        const L1 = Math.hypot(P.x - S.x, P.y - S.y);
        let L2 = 0; for (let i = 1; i < r.inner.length; i++) L2 += Math.hypot(r.inner[i].x - r.inner[i - 1].x, r.inner[i].y - r.inner[i - 1].y);
        const t1 = L1 / c, t2 = L2 * r.n / c;
        r.arrive = r.end ? t1 + t2 + Math.hypot(r.end.x - r.Q.x, r.end.y - r.Q.y) / c : Infinity;
        PL.motion.flow(ctx, [S, P], t * c, Object.assign({}, o, { glow: false, alpha: 0.85 }));
        // 玻璃裡七色幾乎同路，光暈會糊成一團，所以不加光暈、點也小一點
        PL.motion.flow(ctx, r.inner, (t - t1) * c / r.n, Object.assign({}, o, { gap: gap / r.n, glow: false, r: 1.8 }));
        if (r.end) PL.motion.flow(ctx, [r.Q, r.end], (t - t1 - t2) * c, o);
      });
      ctx.restore();

      // 光屏上的光譜：每 5 nm 取一點連成色帶；各色光真正抵達後才亮
      // 光屏投影保持原來的非線性波長分布，以相同倍率放大實際落點。
      const sx=W-157,sy=15, steps=[];
      let prev = null;
      ctx.save(); ctx.lineWidth = 6; ctx.lineCap = "butt";
      for (let nm = 400; nm <= 700; nm += 5) {
        const r = trace(nm), hit = r.out && r.face === 2 ? onScreen(r.Q, r.out) : null;
        if (hit && prev && Math.hypot(hit.x - Sc.x, hit.y - Sc.y) < half) {
          const ray = rays.reduce((a, b) => Math.abs(b.nm - nm) < Math.abs(a.nm - nm) ? b : a);
          if (!played || t >= ray.arrive) {
            steps.push([dotp({x:prev.x-Sc.x,y:prev.y-Sc.y},tan),dotp({x:hit.x-Sc.x,y:hit.y-Sc.y},tan),nm]);
            ctx.strokeStyle = nmColor(nm); ctx.beginPath();
            ctx.moveTo(prev.x + aim.x * 3.5, prev.y + aim.y * 3.5); ctx.lineTo(hit.x + aim.x * 3.5, hit.y + aim.y * 3.5); ctx.stroke();
          }
        }
        prev = hit;
      }
      ctx.restore();

      AP.infoCard(ctx,sx,sy,144,65);
      D.text(ctx,"スクリーンの部分拡大",sx+72,sy+16,{align:"center",weight:"700",size:11,color:PL.col("text")});
      D.rect(ctx,sx+8,sy+24,128,19,{fill:"#151a29",r:3});
      const gain=Math.min(5,60/Math.max(1,...steps.map(([a,b])=>Math.max(Math.abs(a),Math.abs(b)))));
      const spot=p=>sx+72+gain*p;
      for(const [a,b,nm] of steps){
        ctx.fillStyle=nmColor(nm);
        ctx.fillRect(spot(Math.min(a,b)),sy+25,Math.max(.8,(spot(Math.max(a,b))-spot(Math.min(a,b)))+.3),17);
      }
      const okEnds = ends.every(r => r.out && r.face === 2);
      cv.state = { A, B, C, S, P, Sc, aim, half, rays, W, H };
      if (okEnds) {
        const a = Math.atan2(ends[0].out.y, ends[0].out.x) - Math.atan2(ends[1].out.y, ends[1].out.x);
        rSpread.set(Math.abs(a) * 180 / Math.PI, 2);
      } else rSpread.set("全反射");
      rRef.set(Math.asin(Math.sin(th) / nGlass(550)) * 180 / Math.PI, 1);
      const spread=ends[0].out&&ends[1].out?Math.acos(PL.clamp(dotp(ends[0].out,ends[1].out),-1,1))*180/Math.PI:0;
      const msg=okEnds?"Δθ = "+spread.toFixed(2)+"°":rays.some(r=>r.face===2)?"一部の色が全反射":"全反射";
      D.text(ctx,msg,sx+72,sy+58,{color:okEnds?MC():PL.col("danger"),align:"center",weight:"700",size:11});
      if(W<570){
        for(const [i,nm]of [400,700].entries()){
          D.line(ctx,12,15+17*i,21,15+17*i,nmInk(nm),3);
          D.text(ctx,"n("+nm+") = "+nGlass(nm).toFixed(3),26,19+17*i,{color:PL.col("text"),size:11,weight:"600"});
        }
      }else D.text(ctx, "n(400) = "+nGlass(400).toFixed(3)+"   n(700) = "+nGlass(700).toFixed(3), A.x-22, A.y-12, { color: PL.col("text-faint"), size: 10.5, align: "center" });
    }
    cv.onResize(draw); draw();
    return { stop() { clock.stop(); cv.destroy(); }, rerender: draw };
  }});

  /* 繞射光柵 —— 光具座上的雷射、光柵片與光屏
   *
   * 舊版的各級光線用 10% 白色畫，淺色主題下幾乎看不見，光屏也浮在空中。
   * 現在三樣器材都立在光具座的滑座上，各級光線用雷射的顏色畫，
   * 第一級的偏折角 θ₁ 直接標在光柵旁邊：d sinθ = mλ。
   */
  PL.register("grating", { build(root) {
    const L = PL.ui.layout(root, { controls: "bottom", chrome: "quiet" });
    const cv = PL.canvas.create(L.canvasWrap,.6,850,{minH:306});
    const sN = PL.ui.slider(L.controls, { label: "回折格子の溝", min: 100, max: 600, step: 20, value: 300, unit: "本/mm", digits: 0, onInput: () => draw() });
    const sLam = PL.ui.slider(L.controls, { label: "波長 λ", min: 400, max: 700, step: 10, value: 550, unit: "nm", digits: 0, onInput: () => draw() });
    PL.ui.note(L.controls, "拡大図の 2 本目の線をドラッグして間隔 d を変えよう。スクリーンに映る次数と理論上の上限を比べよう。d sinθ = mλ。");
    const rD = PL.ui.readout(L.readouts, { label: "格子定数 d", unit: "nm" });
    const rTh = PL.ui.readout(L.readouts, { label: "1 次の角度", unit: "°" });
    // Both are textual order labels. Only d and θ₁ are measured columns.
    const rOrders = PL.ui.readout(L.readouts, { label: "理論上の最高次数" });
    const rScreen = PL.ui.readout(L.readouts, { label: "スクリーン上の最高次数" });
    /*
     * 播放時：雷射的波前（垂直光束的短線，間距 ∝ λ）打到光柵，
     * 之後只沿 d sinθ = mλ 的方向各有一列波前前進——那是相鄰刻線的光程差
     * 剛好是整數個波長、彼此加強的方向；其餘方向互相抵消，所以什麼都沒有。
     * 各級波前走到光屏時亮點才出現；高級次的路徑較長，會晚一點亮。
     */
    let detail={x:0,k:1};
    const pitchGrip=PL.ui.handle(cv,{slider:sN,label:"2 本目の線（ドラッグして間隔を変える）",
      toValue:x=>1000*detail.k/Math.max(1,x-detail.x)});
    const clock = PL.motion.clock(() => draw());
    function draw() {
      const { ctx, W, H } = cv; cv.clear(); D.bg(cv);
      const lines = sN.get(), d = 1e6 / lines, lam = sLam.get(), col = nmColor(lam);
      const AP = PL.apparatus;
      const tableY = H - 12, railY = tableY - 26, cy = Math.round((16 + railY - 20) / 2);
      // A fixed 80 cm throw and 64 cm aperture. A change of viewport must
      // not change which orders hit the screen. The rim adds 4 px per end.
      const compact = W < 500, gx = Math.min(150,Math.max(111,.23*W));
      const run = Math.min(W-gx-76,(cy-28)/.4), scr = gx+run;
      AP.labRoom(ctx, W, H, tableY, {});
      AP.bench(ctx, 14, W - 14, railY, { pxPerCm: run/80 });
      AP.carrier(ctx, gx - 64, railY, cy + 7);
      AP.laser(ctx, gx - 38, cy, 0, { len: 66 });
      D.text(ctx, lam + " nm", gx - 72, cy - 14, { color: col, size: 10.5, align: "center", weight: "800" });
      const half = run*.4+4;
      const paper = AP.paperScreen(ctx, scr + 6, cy, 22, half * 2);
      AP.carrier(ctx, scr + 6, railY, cy + half + 20);
      D.text(ctx, "スクリーン", scr + 6, paper.y - 8, { color: PL.col("text-dim"), size: 10, align: "center" });
      let y1 = null;
      const t = clock.t, played = t > 0, c = 260, ink = nmInk(lam), wl = 8 + (lam - 400) / 300 * 8;
      const tIn = 34 / c;                                 // 波前從雷射口走到光柵的時間
      const limit=Math.floor(d/lam), edge=(paper.h/2-4);
      const visible=Math.floor(d/lam*edge/Math.hypot(scr-gx,edge));
      cv.state={half,scr,gx,cy,wl,tIn,yTop:paper.y,height:paper.h,visible,limit};
      // 沿方向 (ux, uy) 從 (x0, y0) 出發的一列波前：每一道是垂直傳播方向的短線
      const fronts = (x0, y0, ux, uy, len, sDist, hw) => {
        const reach = Math.min(len, played ? sDist : Infinity);
        if (reach <= 0) return;
        const ph = played ? ((sDist % wl) + wl) % wl : 0;
        ctx.beginPath();
        for (let q = ph; q < reach; q += wl) {
          const x = x0 + ux * q, y = y0 + uy * q;
          ctx.moveTo(x - uy * hw, y + ux * hw); ctx.lineTo(x + uy * hw, y - ux * hw);
        }
        ctx.stroke();
      };
      ctx.save(); ctx.lineCap = "round";
      for (let mm = -visible-1; mm <= visible+1; mm++) {
        const s = mm * lam / d;
        if (Math.abs(s) > 1) continue;
        const th = Math.asin(s), yy = cy + Math.tan(th) * (scr - gx);
        if (yy < paper.y + 4 || yy > paper.y + paper.h - 4) {
          // 角度太大、打不到光屏的級次：光還是有，畫到邊緣為止，不然看起來像「只有中央那一點」
          if (Math.abs(th) > 0.9) continue;
          const yE = mm > 0 ? paper.y + paper.h : paper.y, xE = gx + (yE - cy) / Math.tan(th), len = Math.hypot(xE - gx, yE - cy);
          ctx.globalAlpha = 0.28; ctx.strokeStyle = col; ctx.lineWidth = 1.4;
          ctx.beginPath(); ctx.moveTo(gx, cy); ctx.lineTo(xE, yE); ctx.stroke();
          ctx.globalAlpha = 0.45; ctx.strokeStyle = ink; fronts(gx, cy, Math.cos(th), Math.sin(th), len, (t - tIn) * c, 4);
          ctx.globalAlpha = 1;
          if (Math.abs(mm) === 1) D.text(ctx, compact ? "m=" + mm : "m=" + mm + "（スクリーンの外）",
            xE-10,yE+(mm>0?15:-7),{color:PL.col("text-dim"),size:10,align:"right"});
          if (mm === 1) y1 = yE;
          continue;
        }
        if (mm === 1) y1 = yy;
        ctx.globalAlpha = mm === 0 ? 0.8 : 0.5; ctx.strokeStyle = col; ctx.lineWidth = mm === 0 ? 2.2 : 1.6;
        ctx.beginPath(); ctx.moveTo(gx, cy); ctx.lineTo(scr, yy); ctx.stroke();
        const len = Math.hypot(scr - gx, yy - cy), sAfter = (t - tIn) * c;
        ctx.globalAlpha = 0.85; ctx.strokeStyle = ink; ctx.lineWidth = 1.5;
        fronts(gx, cy, Math.cos(th), Math.sin(th), len, sAfter, 5);
        // 亮點在該級波前抵達光屏後才出現
        const on = played ? PL.clamp((sAfter - len) / 24, 0, 1) : 1;
        ctx.globalAlpha = 1;
        if (on > 0) { ctx.save(); ctx.globalAlpha = on; D.disc(ctx, scr + 6, yy, mm === 0 ? 6 : 5, { fill: col, glow: col, glowSize: 10 }); ctx.restore(); }
        if(!mm || Math.abs(mm)===visible || visible<=3 && (!compact || run*lam/d>16))
          D.text(ctx, "m=" + mm, scr+24,yy+4,{color:PL.col("text"),size:10.5,weight:"700",maxWidth:W-scr-28});
      }
      ctx.restore();
      ctx.save(); ctx.globalAlpha = 0.9; D.line(ctx, gx - 36, cy, gx - 4, cy, col, 2.4);
      ctx.strokeStyle = ink; ctx.lineWidth = 1.5; fronts(gx - 36, cy, 1, 0, 32, t * c, 7);
      ctx.restore();
      const plateH = Math.min(84,cy*.64);
      AP.carrier(ctx, gx, railY, cy + plateH/2+6);
      AP.gratingSlide(ctx, gx, cy, plateH);
      D.text(ctx, lines + " 本/mm", gx+14,cy-plateH/2-10, { color: PL.col("text"), size: 11, align: "center", weight: "700" });
      const th1 = Math.asin(PL.clamp(lam / d, -1, 1));
      if (y1 != null) {
        const R = Math.min(run*.48,70);
        ctx.save(); ctx.strokeStyle = PL.col("text-dim"); ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(gx, cy, R, 0, th1); ctx.stroke(); ctx.restore();
        D.text(ctx, "θ₁ = " + PL.fmt(th1 * 180 / Math.PI, 1) + "°",10,51,{color:PL.col("text"),size:10.5,weight:"700"});
      }
      // 十微米的局部放大圖。第二道刻痕離第一道 d，拖它時所有間距一致改變。
      const iW=Math.min(164,gx+14), iH=44,iy=railY-iH-9,ix=10;
      const k=(iW-22)/10,x0=ix+11,pitch=d*.001*k;
      detail={x:x0,k};
      D.line(ctx,gx-5,cy+plateH*.5-3,ix+iW,iy,PL.col("text-dim"),1,[3,3]);
      AP.infoCard(ctx,ix,iy,iW,iH);
      const xg=x0+pitch,yg=iy+30;
      D.text(ctx,"d = "+PL.fmt(d*.001,2)+" μm",ix+iW*.5,iy+15,{size:11,weight:"700",align:"center",color:PL.col("text")});
      D.rect(ctx,x0-4,yg-10,iW-14,20,{r:3,fill:"#243549",stroke:"#768ba3"});
      for(let j=0;j<=6;j++){
        const x=x0+j*pitch;
        if(x>x0+iW-21.98) break;
        D.line(ctx,x,yg-9,x,yg+9,j===1?"#f4be64":"#b6e7fc",j===1?3:1.6);
      }
      D.line(ctx,x0,yg,xg,yg,"#f4be64",1.6);
      AP.brassDisc(ctx,xg,yg,4.3);pitchGrip.place(xg,yg);
      const screenOrder = visible ? "±" + visible : "0";
      D.text(ctx,"理論上限   ±"+limit,10,17,{size:11,color:PL.col("text"),weight:"700"});
      D.text(ctx,"投影面   "+screenOrder,10,34,{size:11,color:PL.col("accent-2"),weight:"700"});
      rD.set(d, 0); rTh.set(th1 * 180 / Math.PI, 1); rOrders.set("±" + limit); rScreen.set(screenOrder);
    }
    cv.onResize(draw); draw();
    return { stop() { clock.stop(); cv.destroy(); }, rerender: draw };
  }});
})();
