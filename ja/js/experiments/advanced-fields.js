/* 光、電子與電磁現象 */
(function () {
  "use strict";
  const PL = window.PhysicsLab, D = PL.draw, TAU = PL.TAU;
  const AP = PL.apparatus;
  const deg = value => value * Math.PI / 180;

  /* 光程差 2nt·cosθ₂：θ₂ 是膜裡的折射角（sinθ₂ = sinθ/1.33），不是外面的觀察角 */
  function visibleFilmWavelength(thickness, angle) {
    const raw = 4 * 1.33 * thickness * Math.sqrt(1 - Math.pow(Math.sin(deg(angle)) / 1.33, 2));
    let best = raw, distance = Infinity;
    for (let order = 0; order <= 8; order++) {
      const candidate = raw / (2 * order + 1);
      const delta = Math.abs(candidate - 550);
      if (candidate >= 360 && candidate <= 780 && delta < distance) { best = candidate; distance = delta; }
    }
    return best;
  }

  /*
   * 斐索齒輪（1849）：d = 8633 m，光來回要 57.6 μs。這段時間齒輪轉過 m = N·f·(2d/c) 個齒距：
   * m = 0 光從同一個齒縫回來；m = ½ 剛好被下一個齒擋住；m = 1 又從下一個齒縫回來。齒和縫一樣寬，亮度就是 |1 − 2·小數部分|。
   */
  const gearShift = (n, f) => n * f * 2 * 8633 / 2.9979e8;
  const gearGlow = (n, f) => { const m = gearShift(n, f); return 100 * Math.abs(1 - 2 * (m - Math.floor(m))); };
  /*
   * 全波整流接負載 100 Ω、市電 60 Hz、理想二極體。電容在兩個波峰之間放電，電壓 = 整流波形和放電曲線取高的那條。
   * 直接走一個週期算平均和谷底，只和電容有關，記起來重複用。
   */
  const ripple = {};
  function rectified(c) {
    const key = Math.round(c); if (ripple[key]) return ripple[key];
    const n = 600, dt = 1 / 120 / n, keep = c > 0 ? Math.exp(-dt / (100 * c * 1e-6)) : 0;
    let v = 1, sum = 0, low = 1;
    const samples = new Float32Array(n);
    for (let i = n / 2; i < 3 * n + n / 2; i++) {
      v = Math.max(Math.abs(Math.sin(Math.PI * i / n)), v * keep);
      if (i >= 2 * n + n / 2) {
        sum += v; low = Math.min(low, v);
        samples[i % n] = v;
      }
    }
    return ripple[key] = { mean: sum / n, low, samples };
  }
  /* 四分之一波長天線像一個 LC 電路：Q = 8 的共振曲線，f₀ = c/4L */
  const tuned = (f, l) => { const x = f * l / 74.95; return 100 / Math.sqrt(1 + 64 * Math.pow(x - 1 / x, 2)); };

  function cfg(kind, a, b, output, unit, calc, status, chart) {
    return { kind, a, b, output, unit, calc, status, chart };
  }

  // Preserve small differences near both ends of the analyzer scale.
  const malusPercent = p => PL.fmt(p, p > 99 && p < 100 ? 4 : p > 0 && p < 1 ? 3 : 1) + "%";
  const tauText = tau => tau < .01 ? PL.fmt(1000*tau, 2) + " ms" : PL.fmt(tau, 3) + " s";
  const LABS = {
    "malus-law": cfg("polarizer", ["偏光の角 θ", 0, 90, 38, "°", 0.1, 1], ["入ってくる光の強さ I₀", 1, 100, 72, "a.u."], "通りぬける光の強さ I", "a.u.", (theta, intensity) => intensity * PL.cosd(theta) ** 2, (theta, intensity, out) => "検光子の角度 " + PL.fmt(theta, 1) + "°、透過光の強度 " + PL.fmt(out, 3), (x, intensity) => intensity * PL.cosd(x) ** 2),
    "thin-film": cfg("thinfilm", ["膜の厚さ t", 20, 900, 320, "nm"], ["見る角度 θ", 0, 70, 18, "°"], "反射が強まる波長 λ", "nm", visibleFilmWavelength, (t, theta, l) => l < 360 ? "膜がうすすぎる：可視光はどれも打ち消し合い、黒く見える" : l > 780 ? "強め合うのは赤外線で、はっきりした色は見えない" : "いま強め合っているのは約 " + PL.fmt(l, 0) + " nm の光", visibleFilmWavelength),
    "fizeau-light-speed": cfg("fizeau", ["歯車の歯の数 N", 100, 1800, 720, "枚"], ["回転数 f", 0, 24, 8, "回転/s"], "もどってくる光の割合", "%", gearGlow, (n, f, i) => { const m = gearShift(n, f); return i < 6 && m < 0.6 ? "はじめて真っ暗：c = 4dNf = " + PL.fmt(4 * 8633 * n * f / 1e8, 2) + " × 10⁸ m/s" : m < 0.5 ? "まだ真っ暗ではない：もう少し速く回す" : "はじめて暗くなる点を過ぎ、光は次のすきまからもどっている"; }, gearGlow),
    "rl-transient": cfg("rl", ["インダクタンス L", 0.01, 3, 0.85, "H"], ["抵抗 R", 0.2, 50, 8, "Ω"], "時定数 τ", "s", (l, r) => l / r, (l, r, tau) => "電流は τ=" + tauText(tau) + " で増加する", (x, r) => x / r),
    "diode-rectifier": cfg("rectifier", ["入力の振幅 V₀", 1, 24, 12, "V"], ["平滑用のコンデンサー C", 0, 3000, 900, "μF"], "出力の平均 V", "V", (v, c) => v * rectified(c).mean, (v, c, out) => c < 1 ? "コンデンサーなし：平均は振幅の 2/π（約 64%）" : rectified(c).low > 0.8 ? "リプルは小さく、安定した直流に近い" : "谷がまだ深い：電気容量をもう少し大きくする", (x, c) => x * rectified(c).mean),
    "semiconductor-led": cfg("led", ["順方向の電圧 V", 0, 4, 2.4, "V"], ["バンドギャップ E_g", 1.6, 3.4, 2.25, "eV"], "発光の波長 λ", "nm", (v, gap) => 1240 / gap, (v, gap, wavelength) => v < gap ? "まだ電流が流れはじめる電圧に届いていない" : "電子とホールが再結合して光る。約 " + PL.fmt(wavelength, 0) + " nm", (x, gap) => 1240 / gap),
    "oscilloscope": cfg("scope", ["周波数 f", 1, 1200, 180, "Hz"], ["振幅 V₀", 0.1, 12, 3.2, "V"], "周期 T", "ms", (f) => 1000 / f, (f, amp, period) => "Vpp=" + PL.fmt(amp * 2, 2) + " V、周期 = " + PL.fmt(period, 2) + " ms", (x) => 1000 / x),
    "hall-effect": cfg("hall", ["電流 I", 0.1, 8, 2.2, "A"], ["磁場 B", 0.05, 2, 0.7, "T"], "ホール電圧 V_H", "mV", (i, b) => 2.5 * i * b, (i, b, voltage) => "ホール電圧の向きで、おもなキャリアがわかる。V_H=" + PL.fmt(voltage, 2) + " mV", (x, b) => 2.5 * x * b),
    "current-balance": cfg("balance", ["電流 I", 0.1, 10, 3.5, "A"], ["磁場 B", 0.05, 1.5, 0.65, "T"], "てんびんにかかる力 F", "N", (i, b) => i * b * 0.18, (i, b, force) => "てんびんの読みで F=BIL を確かめる。いまは " + PL.fmt(force, 3) + " N", (x, b) => x * b * 0.18),
    "eddy-current": cfg("eddy", ["磁石の速さ v", 0.1, 8, 2.3, "m/s"], ["導体の電気伝導率 σ", 0.1, 6, 3.5, "×10⁷ S/m"], "ブレーキの力 F", "N", (v, s) => v * s * 0.45, (v, s, force) => "誘導された渦電流が逆向きの磁気力を生む。ブレーキの力 " + PL.fmt(force, 2) + " N", (x, s) => x * s * 0.45),
    "em-polarization": cfg("emwave", ["偏光子の角 θ", 0, 90, 32, "°"], ["電場の振幅 E₀", 1, 10, 5, "a.u."], "通りぬける振幅 E", "a.u.", (theta, e) => e * PL.cosd(theta), (theta, e) => "透過軸と入射電場のなす角 " + PL.fmt(theta, 1) + "°，E₀ = " + PL.fmt(e, 2), (x, e) => e * PL.cosd(x)),
    "antenna-resonance": cfg("antenna", ["送信の周波数 f", 20, 1000, 280, "MHz"], ["アンテナの長さ L", 0.05, 3, 0.27, "m"], "共振の強さ", "%", tuned, (f, l, match) => match > 70 ? "アンテナの長さが λ/4 に近く、共振が最も強い" : f * l < 74.95 ? "アンテナは λ/4 より短い" : "アンテナは λ/4 より長い", tuned),
    "radiation-shielding": cfg("radiation", ["遮へいの厚さ x", 0, 20, 6, "cm"], ["吸収係数 μ", 0.03, 0.8, 0.23, "cm⁻¹"], "カウント数の比 I/I₀", "%", (x, mu) => 100 * Math.exp(-mu * x), (x, mu, value) => value < 10 ? "遮へいの効果がはっきり出ている。ただし材料は放射線の種類に合わせて選ぶ" : "まだかなりのカウントが通りぬけている", (x, mu) => 100 * Math.exp(-mu * x))
  };

  const label = (ctx, x, y, title, value, width, color) => PL.apparatus.readoutPill(ctx, x, y, title, value, color, width);

  /* ---------- 場景共用小工具 ---------- */
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const fr = (v, r) => clamp((v - r[1]) / Math.max(1e-9, r[2] - r[1]), 0, 1);
  const isL = () => PL.theme.isLight();
  const noteC = (ctx, col, x, y, w, h) => PL.theme.note(ctx, col, x, y, w, h);
  const SC = {};
  /* 拖曳把手的建立函式：GRIPS[id](st) 在建置時呼叫一次，st 與場景共用 */
  const GRIPS = {};
  /*
   * 旋鈕把手：抓住後左右拖，相對於按下時的值調整（旋鈕很小，用絕對位置換算會一抓就跳）。
   * perPx 是每 px 的變化量；log 為真時改成每 px 乘上固定倍率（頻率這類跨好幾個數量級的量）。
   */
  /* vert：1 上拖增、-1 下拖增（不給則左右拖）；perPx 可為函式（抓起時才算比例）；hold 見 holdOn */
  function knobGrip(st, slider, label, perPx, log, vert, hold) {
    let from = null;
    const h = PL.ui.handle(st.cv, { slider, label,
      toValue: (x, y) => {
        const p = vert ? -y * vert : x;
        if (!from) from = { p, v: slider.get(), k: perPx.call ? perPx() : perPx };
        const d = p - from.p;
        return log ? from.v * Math.pow(2, d * from.k) : from.v + d * from.k;
      },
      onGrab: () => holdOn(st, hold), onRelease: () => { from = null; st.hold = 0; } });
    (st.gs = st.gs || []).push(h);
    return h;
  }
  /* 一次性過程（滾下、落下、發射）：抓起時倒回起點並停住時間，只改初始條件；放手後才接著跑 */
  function holdOn(st, hold) { if (hold) { st.hold = 1; st.rewind(); } }
  /* 絕對位置把手：fn(x, y, g) 用場景存進 st.g 的幾何把座標反算成滑桿值 */
  function grip(st, slider, label, fn, hold) {
    (st.gs = st.gs || []).push(PL.ui.handle(st.cv, { slider, label, toValue: (x, y) => st.g ? fn(x, y, st.g) : NaN,
      onGrab: () => holdOn(st, hold), onRelease: () => { st.hold = 0; } }));
  }
  const pin = (k, i, x, y) => { const g = k.st && k.st.gs && k.st.gs[i]; if (g) x == null ? g.hide() : g.place(x, y); };
  const G = (k, o) => { if (k.st) k.st.g = o; };
  const unfr = (u, r) => r[1] + clamp(u, 0, 1) * (r[2] - r[1]);
  const toDeg = r => r * 180 / Math.PI;
  /* AP.powerSupply 的旋鈕中心（與其內部擺放公式相同） */
  const knobAt = (x, y, w, h) => {
    const k = clamp(Math.min(w / 116, h / 56), .6, 1);
    return [x + w - 11 * k - clamp(h * .15, 5 * k, 10), y + 10 * k + clamp(h * .36, 12 * k, 24) / 2];
  };

  /*
   * 馬呂斯定律：光源 → 起偏器 → 檢偏器（轉 θ）→ 光屏
   *
   * 播放時沿光束畫電場向量的振動（一排隨波前進的向量，尖端連成正弦）：
   *   · 光源到起偏器：非偏振光，每一段波列的振動方向都不同
   *   · 起偏器後：只剩鉛直振動，振幅 E₁ ∝ √I₀
   *   · 檢偏器後：振動方向轉到 θ，振幅只剩投影 E₁cosθ，強度 ∝ 振幅² → I = I₀cos²θ
   * 把手抓檢偏器邊緣的旋鈕，繞圓心轉動就是改 θ。
   */
  GRIPS["malus-law"] = st => {
    st.grip = PL.ui.handle(st.cv, { slider: st.sa, label: "検光子（θ 回す）",
      toValue: (x, y) => { const g = st.geo; return g ? Math.atan2(Math.abs(x - g.x2), Math.max(0.0001, g.cy - y)) * 180 / Math.PI : NaN; } });
  };
  /* 沿 xa→xb 畫電場向量：dirAt(x) 回傳該處振動方向（0 = 鉛直），amp 振幅 px，ph 相位 */
  function eField(ctx, xa, xb, cy, amp, dirAt, kw, ph, col) {
    if (amp < 0.6) return;
    ctx.save(); ctx.strokeStyle = col; ctx.lineCap = "round";
    let prev = null;
    for (let x = xa; x <= xb; x += 6) {
      const q = dirAt(x), e = amp * Math.cos(kw * x - ph);
      const tx = x + Math.sin(q) * e, ty = cy - Math.cos(q) * e;
      ctx.globalAlpha = 0.5; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(x, cy); ctx.lineTo(tx, ty); ctx.stroke();
      if (prev && prev.q === q) { ctx.globalAlpha = 0.95; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.moveTo(prev.x, prev.y); ctx.lineTo(tx, ty); ctx.stroke(); }
      prev = { x: tx, y: ty, q };
    }
    ctx.restore();
  }
  SC["malus-law"] = k => {
    const { ctx, W, H, a: th, b: I0, t, s, c, v: I } = k;
    const S = k.st || {};
    const benchY = H * 0.92;
    AP.labRoom(ctx, W, H, benchY, {});
    const railY = benchY - 30 * s, cy = H * 0.54, r = Math.min(40 * s, H * 0.1);
    const end = Math.max(17, 24*s);
    AP.bench(ctx, end, W-end, railY, { pxPerCm: (W - 2*end - .01) / 100, cm0: 0 });
    const xL = 96 * s, x1 = W * 0.36, x2 = W * 0.6, xS = W * 0.85, thr = th * Math.PI / 180;
    const band = (xa, xb, a) => { const g = ctx.createLinearGradient(0, cy - 10 * s, 0, cy + 10 * s); g.addColorStop(0, `rgba(255,240,170,0)`); g.addColorStop(0.5, `rgba(255,236,150,${a.toFixed(3)})`); g.addColorStop(1, `rgba(255,240,170,0)`); ctx.fillStyle = g; ctx.fillRect(xa, cy - 10 * s, xb - xa, 20 * s); };
    band(xL, x1, 0.5 + 0.35 * I0 / 100); band(x1, x2, 0.1 + 0.8 * I0 / 100); band(x2, xS, 0.9 * I / 100);
    /*
     * 電場向量：波以 90 px/s 前進、波長 44 px。非偏振段每 40 px 一段波列，
     * 方向由波列編號決定並跟著波一起往右移（不是原地亂轉）。
     */
    const vW = 90 * s, lamW = 44 * s, kw = TAU / lamW, ph = kw * vW * t;
    // Share the degree-based projection with both readouts. An ideal pair
    // of crossed transmission axes has no projected field.
    const projected = PL.cosd(th), E1 = r * 0.62 * Math.sqrt(I0 / 100), E2 = E1 * projected;
    k.cv.state = { projected, intensityRatio: I / I0 };
    const eCol = isL() ? "rgb(196,84,0)" : "rgb(255,176,80)";
    const train = 40 * s;
    // 振動方向畫在畫面平面（與偏振片圓盤的刻線同一套約定）；避開接近水平的方向，免得向量躺在光束上看不出來
    const QS = [0, Math.PI / 3, -Math.PI / 6, -Math.PI / 3, Math.PI / 6, Math.PI / 2.4, -Math.PI / 2.4];
    eField(ctx, xL + 18 * s, x1 - r * 0.2, cy, E1 * Math.SQRT2, x => { const n = Math.floor((x - vW * t) / train); return QS[((n * 5) % 7 + 7) % 7]; }, kw, ph, eCol);
    eField(ctx, x1 + r * 0.2, x2 - r * 0.2, cy, E1, () => 0, kw, ph, eCol);
    eField(ctx, x2 + r * 0.2, xS - 30 * s, cy, E2, () => thr, kw, ph, eCol);
    AP.carrier(ctx, xL - 26 * s, railY, cy + 34 * s);
    AP.lampHouse(ctx, xL, cy, s, "rgba(255,244,210," + (0.5 + 0.5 * I0 / 100).toFixed(2) + ")");
    AP.carrier(ctx, x1, railY, cy + r + 24 * s); AP.polarizer(ctx, x1, cy, r, 0);
    AP.carrier(ctx, x2, railY, cy + r + 24 * s); AP.polarizer(ctx, x2, cy, r, thr);
    // Keep the analyzer direction readable even when the field vanishes.
    for (const [x, a, ink] of [[x1, 0, PL.col("accent-2")], [x2, th, c]]) {
      const dx = (r - 5) * PL.sind(a), dy = (r - 5) * PL.cosd(a);
      D.line(ctx, x - dx, cy + dy, x + dx, cy - dy, ink, 2);
    }
    AP.carrier(ctx, xS, railY, cy + 60 * s);
    const pap = AP.paperScreen(ctx, xS, cy, 56 * s, 96 * s);
    const sg = ctx.createRadialGradient(xS, cy, 2, xS, cy, 26 * s);
    sg.addColorStop(0, `rgba(255,230,120,${(0.95 * I / 100).toFixed(3)})`); sg.addColorStop(1, "rgba(255,230,120,0)");
    ctx.fillStyle = sg; ctx.fillRect(pap.x, pap.y, pap.w, pap.h);
    // Leave separate space for the two bars, the LCD and the three
    // captions when the diagram is short, even at 320 × 190.
    const readW=Math.min(W*.278,Math.max(114,136*s)), readH=Math.min(32,Math.max(24,31*s));
    const readX=W-readW-Math.max(6,W*.015),readY=Math.max(H*.082+11,Math.min(H*.164,H*.44-56));
    const above = Math.max(cy-r-Math.max(33,33*s),H*.249+10,readY+readH+8), compact = W < 540;
    const note=(str,x,y,width,color=PL.col("text"),bold=false)=>D.text(ctx,str,x,y,{
      color,size:12,weight:bold?"700":"500",align:"center",baseline:"middle",maxWidth:width});
    // Reserve a separate band for the analyser and its free-turning handle.
    const lower=cy + r + (railY-cy-r)*.47;
    note("偏光していない光",W*.158,above,W*.287);
    note("I₀ = " + PL.fmt(I0, 2),W*.396,above,W*.153,PL.col("text"),true);
    note("E = E₁cos θ",W*.618,above,W*.24,PL.col("text"),true);
    const tabH = Math.min(24, (railY-cy-r)*.6);
    for(const [x,w] of [[x1,Math.min(87,W*.18)],[x2,Math.min(146,W*(compact ? .214 : .26))]])
      AP.infoCard(ctx,x-w/2,lower-tabH/2,w,tabH);
    note("偏光子",x1,lower,W*.18-9,PL.col("text"),true);
    note((compact?"θ = ":"検光子 θ = ")+PL.fmt(th,1)+"°",x2,lower,Math.min(137,W*(compact ? .214 : .26)-9),PL.col("text"),true);
    S.geo = { x2, cy };
    if (S.grip) S.grip.place(x2 + PL.sind(th) * (r + 6), cy - projected * (r + 6));
    // Keep enough space to display the small, nonzero signal near extinction.
    AP.lcd(ctx,readX,readY,readW,readH,"I = " + PL.fmt(I,3),{
      color:"rgb(255,221,130)",align:"center",size:Math.max(14,15*s)});
    note("I = I₀ cos²θ",readX+readW/2,H*.082,readW+3,PL.col("text"),true);
    const left=W<500 ? W*.024 : Math.max(155,W*.264), top=H*.032;
    const barHeight=Math.min(H*.217,89), room=readX-left-10;
    AP.infoCard(ctx,left,top,room,barHeight);
    for(const [j,q] of [projected,I/I0].entries()){
      const color=j?c:PL.col("accent-2"), y=top+barHeight*(.265+.47*j);
      const name=j?"I / I₀":"E / E₁", value=malusPercent(100*q);
      const x=left+Math.min(57,room*.235),width=room-(x-left)-Math.min(95,room*.353);
      const height=Math.min(11,barHeight*.2);
      D.text(ctx,name,x-8,y,{color,align:"right",weight:"700",size:12,baseline:"middle",maxWidth:x-left-14,halo:false});
      D.rect(ctx,x,y-height/2,width,height,{fill:PL.theme.pale(.15),r:3});
      if(q>0)D.rect(ctx,x,y-height/2,width*q,height,{fill:color,r:Math.min(3,width*q*.5)});
      D.text(ctx,value,x+width+7,y,{color,size:12,weight:"700",baseline:"middle",maxWidth:room-width-(x-left)-11,halo:false});
    }
    label(ctx, 20, 18, "通りぬける光の強さ I", PL.fmt(I,3), 104, c);
  };

  /* 薄膜干涉：鐵絲圈上的肥皂膜，厚度決定哪一種顏色被增強 */
  // 側視圖：繞入射點轉入射光 → 觀察角；上下拉膜的下表面 → 膜厚
  GRIPS["thin-film"] = st => {
    grip(st, st.sb, "入射光（入射点のまわりに回す）", (x, y, g) => toDeg(Math.atan2(g.ex - x, g.fy - y)));
    grip(st, st.sa, "膜の下の面（上下に引いて厚さを変える）", (x, y, g) => ((y - g.fy) / g.s - 8) * 900 / 48);
  };
  SC["thin-film"] = k => {
    const { ctx, W, H, a: tn, b: ang, t, s, c, v: lam } = k;
    const benchY = H * 0.9;
    AP.labRoom(ctx, W, H, benchY, {});
    const cx=W*.25,cy=H*.37,R=Math.min(H*.244,W*.182);
    const th1=ang*Math.PI/180, th2=Math.asin(Math.sin(th1)/1.33);
    const opd=2*1.33*tn*Math.cos(th2), strength=(path,nm)=>Math.sin(Math.PI*path/nm)**2;
    AP.steel(ctx, cx - 3 * s, cy + R, 6 * s, benchY - cy - R - 6 * s, -6);
    AP.steel(ctx, cx - 34 * s, benchY - 7 * s, 68 * s, 7 * s, -10);
    ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, R, 0, PL.TAU); ctx.clip();
    // 每一薄層由可見光多個波段的反射強度混合示意，中央厚度等於設定值。
    const reflect=(path,nm)=>Math.round(210*strength(path,nm)+18);
    for(let i=-60;i<60;i++){
      const h=i/60, path=opd*(1+.145*h+.022*h*Math.sin(6*h+t));
      const color=[640,535,445].map(nm=>reflect(path,nm));
      ctx.fillStyle="rgb("+color.join(",")+")";
      ctx.fillRect(cx-R,cy+h*R,R*2,R/60+1);
    }
    ctx.fillStyle = "rgba(255,255,255,0.35)"; ctx.beginPath(); ctx.ellipse(cx - R * 0.4, cy - R * 0.45, R * 0.25, R * 0.1, -0.6, 0, PL.TAU); ctx.fill();
    ctx.restore();
    ctx.strokeStyle = "rgb(150,160,176)"; ctx.lineWidth = 3 * s; ctx.beginPath(); ctx.arc(cx, cy, R, 0, PL.TAU); ctx.stroke();
    ctx.strokeStyle = "rgba(255,255,255,0.5)"; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(cx, cy, R - 1, Math.PI * 1.1, Math.PI * 1.6); ctx.stroke();
    D.line(ctx,cx-R-8,cy,cx-R+9,cy,c,2);
    D.line(ctx,cx+R-9,cy,cx+R+8,cy,c,2);
    D.text(ctx, "シャボン膜", cx, cy - R - 12 * s, { color: PL.col("text"), size: 11, align: "center", weight: "700" });
    const cw = Math.min(W * .485, Math.max(214, 405 * s)), ch = H * .81, cx0 = W - cw - 12 * s, cy0 = H * .051;
    AP.infoCard(ctx, cx0, cy0, cw, ch);
    D.text(ctx, "側面図 · 2 光束の干渉", cx0 + cw / 2, cy0 + Math.max(21,24*s), { color: PL.col("text"), align: "center", size: 11, weight: "700", maxWidth: cw - 16 });
    const fy = cy0 + ch * .47, ft = (8 + 48 * tn / 900) * s, fx0 = cx0 + 14 * s, fx1 = cx0 + cw - 14 * s;
    ctx.fillStyle = AP.nmColor(lam, 0.35) || "rgba(170,200,230,0.35)"; ctx.fillRect(fx0, fy, fx1 - fx0, ft);
    ctx.strokeStyle = "rgba(60,90,130,0.7)"; ctx.lineWidth = 1.2; ctx.strokeRect(fx0, fy, fx1 - fx0, ft);
    const ex=cx0+cw*.352, Lr=Math.min(ch*.242, ex-fx0-3);
    // 反射光在側視圖右邊界截斷，入射控制點仍沿等半徑弧線行進。
    const exitLen = Math.min(Lr, (fx1-ex-2*ft*Math.tan(th2)) / Math.max(.001,Math.sin(th1)));
    const ray = (x1, y1, x2, y2, col) => { ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); };
    ray(ex - Lr * Math.sin(th1), fy - Lr * Math.cos(th1), ex, fy, "rgba(230,150,30,0.95)");
    ray(ex, fy, ex + Lr * Math.sin(th1), fy - Lr * Math.cos(th1), "rgba(230,150,30,0.8)");
    const bx = ex + ft * Math.tan(th2), ox = ex + 2 * ft * Math.tan(th2);
    ray(ex, fy, bx, fy + ft, "rgba(230,150,30,0.6)"); ray(bx, fy + ft, ox, fy, "rgba(230,150,30,0.6)");
    ray(ox, fy, ox + exitLen * Math.sin(th1), fy - exitLen * Math.cos(th1), "rgba(230,150,30,0.8)");
    G(k, { ex, fy, s }); pin(k, 0, ex - Lr * Math.sin(th1), fy - Lr * Math.cos(th1)); pin(k, 1, fx1 - 10, fy + ft);
    D.line(ctx, fx1 - 22, fy + ft, fx1 + 1, fy + ft, PL.col("accent-2"), 3.6);
    D.disc(ctx, ex - Lr * Math.sin(th1), fy - Lr * Math.cos(th1), 4, {fill:"#e99528", stroke:"#fff", width:1.25});
    D.line(ctx, ex, fy - Lr * 0.8, ex, fy + ft + 14 * s, PL.theme.pale(0.4), 1, [3, 3]);
    D.text(ctx, "θ = " + PL.fmt(ang, 0) + "°", fx1 - 6, cy0 + ch * .202, { color: PL.col("text-dim"), size: 10, align: "right" });
    D.text(ctx, "t = " + PL.fmt(tn, 0) + " nm", fx0 + 1, fy + ft + Math.max(21,21*s), { color: PL.col("text"), size: 10.5, align: "left", weight: "700" });
    D.text(ctx, "2nt cos θ₂ = "+PL.fmt(opd,0)+" nm", cx0 + 12 * s, cy0 + ch - Math.max(26,36*s), { color: PL.col("text-dim"), size: 10 });
    const sw = AP.nmColor(lam, 1);
    ctx.fillStyle = sw || "rgb(120,120,130)"; AP.rrPath(ctx, cx0 + 12 * s, cy0 + ch - 26 * s, 26 * s, 16 * s, 3); ctx.fill();
    D.text(ctx, !sw?"主ピークは可視域外": "強め合う λ ≈ " + PL.fmt(lam, 0) + " nm", cx0 + 44 * s, cy0 + ch - 14 * s, { color: PL.col("text"), size: 11, weight: "700" });
    const left=22, w=cx*2-40,y=H*.83, h=H*.102;
    D.rect(ctx,left-4,y-h-4,w+8,h+8,{fill:isL()?"#617084":"#101522",r:4});
    for(let i=0;i<w;i++){
      const nm=380+400*i/w, v=h*strength(opd,nm);
      ctx.fillStyle=AP.nmColor(nm);ctx.fillRect(left+i,y-v,1.1,v);
    }
    if(sw){
      const x=left+w*(lam-380)/400;
      D.line(ctx,x,y-h-7,x,y+4,"#fff",1.6,[3,3]);
      D.disc(ctx,x,y-h,3,{fill:"#fff"});
    }
    D.text(ctx,"相対反射スペクトル",left+w/2,y-h-12,{align:"center",size:11,weight:"700",color:PL.col("text")});
    D.text(ctx,"380",left,y+18,{size:10,color:PL.col("text-dim")});
    D.text(ctx,"780 nm",left+w,y+18,{size:10,align:"right",color:PL.col("text-dim")});
    label(ctx, 20, 18, "反射が強まる波長 λ", PL.fmt(lam, 0) + " nm", 110, c);
  };

  /* 斐左測光速：光穿過轉動齒輪的縫，到遠方山頂的鏡子再回來 */
  // 抓齒輪左右撥 → 轉速
  GRIPS["fizeau-light-speed"] = st => knobGrip(st, st.sb, "歯車の回転数（左右に動かす）", 0.05);
  SC["fizeau-light-speed"] = k => {
    const { ctx, W, H, a: N, b: f, t, s, c, v: glow, cfg } = k;
    const gy = H * 0.86;
    AP.outdoor(ctx, W, H, gy, { t, hills: true, sunX: W * 0.6 });
    AP.building(ctx, 14 * s, gy, 120 * s, 96 * s, {});
    const L = isL(), mx = W - 64 * s, my = gy - 90 * s;
    ctx.fillStyle = L ? "rgba(110,140,110,0.95)" : "rgba(30,48,36,0.95)";
    ctx.beginPath(); ctx.moveTo(W * 0.62, gy); ctx.quadraticCurveTo(mx - 40 * s, my - 10 * s, mx, my + 6 * s); ctx.quadraticCurveTo(mx + 40 * s, my - 4 * s, W, gy - 40 * s); ctx.lineTo(W, gy); ctx.closePath(); ctx.fill();
    AP.steel(ctx, mx - 2 * s, my - 26 * s, 4 * s, 30 * s, 8);
    ctx.fillStyle = "rgb(210,230,245)"; ctx.fillRect(mx - 6 * s, my - 44 * s, 12 * s, 20 * s);
    const sx = 134 * s, sy = gy - 60 * s;
    const sp = 34 * s, off = (t * 160 * s) % sp, m = gearShift(N, f);
    ctx.save(); ctx.strokeStyle = "rgba(255,230,120,0.95)"; ctx.lineWidth = 2.4; ctx.shadowColor = "rgba(255,220,100,0.8)"; ctx.shadowBlur = 5;
    const segLine = (x1, y1, x2, y2, rev) => { const len = Math.hypot(x2 - x1, y2 - y1), ux = (x2 - x1) / len, uy = (y2 - y1) / len; for (let d = off; d < len; d += sp) { const d2 = Math.min(len, d + sp * 0.45); ctx.beginPath(); ctx.moveTo(x1 + ux * d, y1 + uy * d); ctx.lineTo(x1 + ux * d2, y1 + uy * d2); ctx.stroke(); } };
    segLine(sx, sy, mx - 6 * s, my - 36 * s, false); segLine(mx - 6 * s, my - 32 * s, sx + 60 * s, sy + 5 * s, true);
    // 回程的最後一小段在齒輪這一側：能通過多少就畫多亮
    ctx.globalAlpha = glow / 100; segLine(sx + 60 * s, sy + 5 * s, sx, sy + 5 * s, true);
    ctx.restore();
    D.text(ctx, "遠くの山の上の反射鏡", mx - 8 * s, my - 52 * s, { color: PL.col("text"), size: 10.5, align: "right", weight: "700" });
    D.text(ctx, "観測所", 74 * s, gy - 102 * s, { color: PL.col("text"), size: 10.5, align: "center", weight: "700" });
    const R = Math.min(H * 0.245, W * 0.132), wx = W * 0.345, wy = H * 0.36;
    ctx.save(); ctx.beginPath(); ctx.arc(wx, wy, R + 12 * s, 0, PL.TAU); ctx.fillStyle = "rgba(10,16,28,0.92)"; ctx.fill();
    PL.theme.note(ctx, "rgb(10,16,28)", wx - R * 0.8, wy - R * 0.8, R * 1.6, R * 1.6);
    ctx.clip();
    const nT = clamp(Math.round(N / 40), 10, 45), rot=t*1.6*f/24, per = PL.TAU / nT;
    const gph = ((-Math.PI / 2 - rot) % per + per) % per, open = gph > per * 0.5;
    if (open) { const sg = ctx.createRadialGradient(wx, wy - R * 0.93, 1, wx, wy - R * 0.93, 16 * s); sg.addColorStop(0, "rgba(255,240,160,1)"); sg.addColorStop(1, "rgba(255,220,100,0)"); ctx.fillStyle = sg; ctx.fillRect(wx - 16 * s, wy - R * 0.93 - 16 * s, 32 * s, 32 * s); }
    ctx.fillStyle = "rgb(190,196,206)"; ctx.beginPath();
    for (let i = 0; i < nT; i++) { const a0 = rot + i * PL.TAU / nT, a1 = a0 + PL.TAU / nT * 0.5; ctx.arc(wx, wy, R, a0, a1); ctx.arc(wx, wy, R * 0.86, a1, a1 + PL.TAU / nT * 0.5); }
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = "rgb(120,128,140)"; ctx.beginPath(); ctx.arc(wx, wy, R * 0.78, 0, PL.TAU); ctx.fill();
    AP.brassDisc(ctx, wx, wy, R * 0.12);
    ctx.restore(); pin(k, 0, wx, wy);
    // 目鏡：回來的光有多亮，看起來就多亮
    const ex = 74 * s, ey = H * 0.36, er = 26 * s;
    ctx.fillStyle = "rgb(8,10,16)"; ctx.beginPath(); ctx.arc(ex, ey, er, 0, PL.TAU); ctx.fill(); noteC(ctx, "rgb(8,10,16)", ex - er * 0.7, ey - er * 0.7, er * 1.4, er * 1.4);
    ctx.save(); ctx.globalAlpha = glow / 100; ctx.shadowColor = "rgba(255,230,130,0.9)"; ctx.shadowBlur = 14; ctx.fillStyle = "rgb(255,240,170)"; ctx.beginPath(); ctx.arc(ex, ey, er * 0.42, 0, PL.TAU); ctx.fill(); ctx.restore();
    ctx.strokeStyle = "rgb(96,104,116)"; ctx.lineWidth = 3 * s; ctx.beginPath(); ctx.arc(ex, ey, er, 0, PL.TAU); ctx.stroke();
    D.text(ctx, "接眼レンズ", ex, ey + er + Math.max(18,17*s), { color: PL.col("text"), size: 10.5, align: "center", weight: "700" });
    ctx.strokeStyle = "rgb(60,66,76)"; ctx.lineWidth = 4 * s; ctx.beginPath(); ctx.arc(wx, wy, R + 12 * s, 0, PL.TAU); ctx.stroke();
    const nx=wx+R+24*s,ny=wy-40*s;
    D.text(ctx, PL.fmt(N, 0) + " 枚の歯、毎秒 " + PL.fmt(f, 1) + " 回転", nx, ny, { color: PL.col("text"), size: 12, weight: "700" });
    D.text(ctx, PL.fmt(m,3)+" 歯の間隔", nx, ny + Math.max(17,20*s), { color: PL.col("text"), size: 11.5, weight: "700" });
    ["d = 8633 m", "c = 4dNf₁"].forEach((line, i) => D.text(ctx, line, W - 18 * s, (28 + 19 * i) * s, { color: PL.col("text"), size: 11.5, align: "right", weight: "700" }));
    const left=nx+42, pitch=Math.min(124*s,(W-left-12)/1.7),zero=left+.58*pitch;
    const shift=m-Math.round(m), h=Math.max(12,17*s);
    for(const j of [0,1]){
      const yy=ny+Math.max(29,30*s)+j*(h+3), start=zero+j*shift*pitch;
      D.text(ctx,j?"復路":"往路",left-6,yy+h-1,{align:"right",color:PL.col("text"),size:10,weight:"700"});
      D.rect(ctx,left,yy,1.65*pitch,h,{fill:"#364254",r:2});
      AP.steel(ctx,start,yy,pitch*.5,h,12);
      const a=Math.max(start,zero),w=(.5-Math.abs(shift))*pitch;
      if(w>0) D.rect(ctx,a,yy,w,h,{fill:"#ffcf47"});
    }
    D.text(ctx,PL.fmt(glow,1)+"%",ex,ey-er-8,{align:"center",size:11,weight:"700",color:PL.col("text")});
    label(ctx, 20, 18, "もどってくる光の割合", PL.fmt(glow, 0) + " %", 118, c);
  };

  /* RL 電路：開關一合上，電感讓電流慢慢爬上來，燈泡漸亮 */
  // 左右拖線圈（多繞幾匝）→ 電感；上下拖可變電阻 → 電阻
  GRIPS["rl-transient"] = st => {
    knobGrip(st, st.sa, "コイル（左右に引く：巻き数）", 0.015);
    knobGrip(st, st.sb, "可変抵抗（上下に引く）", 0.25, false, 1);
  };
  SC["rl-transient"] = k => {
    const { ctx, W, H, a: Lh, b: R, t, s, c, v: tau, cfg } = k;
    AP.circuitBoard(ctx, W, H, false);
    const tv = clamp(0.3 + 0.8 * Math.log10(1 + tau * 10), 0.25, 2.6), tt = k.once(6 * tv);
    const cur = -Math.expm1(-tt / tv);
    const Lx = W * 0.1, Rx = W * 0.56, T = H * 0.22, B = H * 0.8, mid = (T + B) / 2;
    const red = "rgb(186,54,48)";
    AP.cable(ctx, [{ x: Lx, y: mid - 36 * s }, { x: Lx, y: T }, { x: Rx, y: T }, { x: Rx, y: B }, { x: Lx, y: B }, { x: Lx, y: mid + 36 * s }], red, 3 * s, 3);
    if (cur > 0) AP.flowDots(ctx, [{ x: Lx, y: mid - 36 * s }, { x: Lx, y: T }, { x: Rx, y: T }, { x: Rx, y: B }, { x: Lx, y: B }, { x: Lx, y: mid + 36 * s }], t, 82 * s * cur);
    ctx.save(); ctx.translate(Lx, mid); ctx.rotate(Math.PI / 2); AP.battery(ctx, -34 * s, -22 * s, 68 * s, 44 * s); ctx.restore();
    AP.knifeSwitch(ctx, Lx + (Rx - Lx) * 0.22, T + 3 * s, 46 * s, 0);
    const turns = clamp(Math.round(4 + 10 * fr(Lh, cfg.a)), 4, 14), cxL = Lx + (Rx - Lx) * 0.62;
    AP.steel(ctx, cxL - 70 * s, T - 7 * s, 140 * s, 14 * s, -8);
    AP.coilWinding(ctx, cxL, T, 110 * s, 20 * s, turns, true);
    D.text(ctx, "インダクタンス L = " + PL.fmt(Lh, 2) + " H", cxL, T - Math.max(25, 36 * s), { color: PL.col("text"), size: 11, align: "center", weight: "700" });
    AP.resistorBox(ctx, Rx, mid, 56 * s, null, true);
    const rTxt = "R = " + PL.fmt(R, 1) + " Ω";
    AP.valueChip(ctx, Rx - Math.max(22, 25 * s) - AP.chipWidth(rTxt), mid + 16, rTxt, "rgba(255,200,110,0.95)");      // 放迴路內側，右邊是示波器
    pin(k, 0, cxL, T); pin(k, 1, Rx, mid);
    AP.bulb(ctx, (Lx + Rx) / 2, B - 22 * s, 17 * s, cur);
    // 導通後 V_L 下降，V_R 上升；兩端電壓之和維持為 12 V。
    const x0 = Lx + (Rx - Lx) * .14, bar = (Rx - Lx) * .47, top = mid - 12 * s;
    D.rect(ctx, x0, top, bar, 9, { fill: PL.col("accent-2"), r: 3 });
    if (cur > 0) D.rect(ctx, x0, top, cur * bar, 9, { fill: PL.col("warn"), r: 3 });
    D.text(ctx, "V_L = " + PL.fmt(12 * (1 - cur), 2) + " V", x0, top - 7, { color: PL.col("accent-2"), size: 10.5, weight: "700" });
    D.text(ctx, "V_R = " + PL.fmt(12 * cur, 2) + " V", x0, top + 25, { color: PL.col("warn"), size: 10.5, weight: "700" });
    const lw = Math.min(W * .37, 337 * s), lh = Math.min(H * .61, Math.max(166,266 * s));
    const scr = AP.laptop(ctx, W - lw - 16 * s, H * 0.5 - lh / 2, lw, lh);
    const gx0 = scr.x + 26 * s, gx1 = scr.x + scr.w - 10 * s, gy0 = scr.y + Math.max(25, 22 * s), gy1 = scr.y + scr.h - Math.max(20,20*s);
    const X = u => gx0 + u / 6 * (gx1 - gx0), Y = v => gy1 - v * (gy1 - gy0);
    ctx.save(); ctx.strokeStyle = "rgba(190,205,225,0.5)"; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(gx0, gy0 - 6); ctx.lineTo(gx0, gy1); ctx.lineTo(gx1, gy1); ctx.stroke();
    ctx.setLineDash([3, 4]); ctx.beginPath(); ctx.moveTo(X(1), gy1); ctx.lineTo(X(1), Y(0.632)); ctx.lineTo(gx0, Y(0.632)); ctx.stroke(); ctx.setLineDash([]);
    ctx.strokeStyle = "rgba(110,226,255,0.35)"; ctx.lineWidth = 1.5; ctx.beginPath();
    for (let i = 0; i <= 60; i++) { const u = 6 * i / 60; i ? ctx.lineTo(X(u), Y(1 - Math.exp(-u))) : ctx.moveTo(X(u), Y(0)); } ctx.stroke();
    const uc = tt / tv;
    k.cv.state = { cur, uc };
    ctx.strokeStyle = "rgb(110,226,255)"; ctx.lineWidth = 2.2; ctx.beginPath();
    for (let i = 0; i <= 60; i++) { const u = uc * i / 60; i ? ctx.lineTo(X(u), Y(1 - Math.exp(-u))) : ctx.moveTo(X(u), Y(0)); } ctx.stroke();
    ctx.fillStyle = "rgba(200,214,232,0.85)"; ctx.font = Math.max(11, 11.5 * s) + "px system-ui,sans-serif"; ctx.textAlign = "center";
    ctx.beginPath(); ctx.arc(X(uc), Y(cur), 3.4, 0, Math.PI * 2); ctx.fill();
    for (const u of (scr.w < 161 ? [0, 1, 3, 5] : [0, 1, 2, 3, 4, 5]))
      ctx.fillText(u === 0 ? "0" : u + "τ", X(u), gy1 + Math.max(15,15*s));
    ctx.restore();
    D.text(ctx, "I", scr.x + 8 * s, gy0 + 10, { color: "rgba(210,220,236,0.9)", size: 10 });
    D.text(ctx, "63%", gx0 + 4, Y(0.632) - 4, { color: "rgba(210,220,236,0.8)", size: 9 });
    D.text(ctx, (scr.w < 180 ? "τ = " : "τ = L/R = ") + tauText(tau), scr.x + scr.w / 2, scr.y + Math.max(13, 14 * s), { color: "rgb(140,224,255)", size: 10.5, align: "center", weight: "700" });
    D.text(ctx, "I = " + PL.fmt(12 * cur / R, 2) + " A", (Lx + Rx) / 2, B + Math.max(24, 28 * s), { color: PL.col("text"), size: 11, align: "center", weight: "700" });
    label(ctx, 20, 18, "時定数 τ", tauText(tau), 110, c);
  };

  /* 橋式整流：變壓器 → 四顆二極體 → 濾波電容 → 示波器比較輸入與輸出 */
  // 上下拉電容頂端（電容越大越高）→ 電容；左右撥變壓器分接頭 → 輸入振幅
  GRIPS["diode-rectifier"] = (st, C) => {
    grip(st, st.sb, "平滑用のコンデンサー（上下に引く）", (x, y, g) => unfr(Math.pow(Math.max(0, 2 * (g.y0 - y) / g.s - 10) / 50, 2), C.b));
    knobGrip(st, st.sa, "変圧器の出力（左右に動かす）", 0.115);
  };
  SC["diode-rectifier"] = k => {
    const { ctx, W, H, a: V0, b: C, t, s, c, v: Vout, cfg } = k;
    AP.circuitBoard(ctx, W, H, false);
    // 圖表、電流路徑、平均值與立體儀器共用同一筆穩態全波整流資料。
    const { samples, low } = rectified(C), phase = t * 3;
    const index = Math.round(phase * samples.length / Math.PI);
    const instant = Math.sin(index * Math.PI / samples.length);
    const voltage = samples[index % samples.length], conducting = Math.abs(instant) >= voltage - 1e-6 && Math.abs(instant) > 1e-6;
    const pair = !conducting ? 0 : instant > 0 ? 1 : -1;
    const signal = Array.from({ length: 161 }, (_, j) => {
      const n = index + 4 * samples.length * j / 160;
      return [Math.sin(n * Math.PI / samples.length), samples[Math.round(n) % samples.length]];
    });
    k.cv.state = { signal, pair };
    const y0 = H * .702, tx = W * .123;
    AP.ironCore(ctx, tx - 36 * s, y0 - 46 * s, 72 * s, 92 * s, 14 * s);
    AP.coilWinding(ctx, tx - 29 * s, y0, 30 * s, 26 * s, 5, true);
    AP.coilWinding(ctx, tx + 29 * s, y0, 30 * s, 20 * s, 4, true);
    D.text(ctx, "変圧器", tx, y0 + 64 * s, { color: PL.col("text"), size: 10.5, align: "center", weight: "700" });
    const bx = W * .353, bw = 51 * s, T = { x: bx, y: y0 - bw }, Rr = { x: bx + bw, y: y0 }, Bo = { x: bx, y: y0 + bw }, Lc = { x: bx - bw, y: y0 };
    const wire = "rgb(186,54,48)";
    AP.cable(ctx, [{ x: tx + 44 * s, y: y0 - 20 * s }, { x: tx + 60 * s, y: T.y - 16 * s }, { x: T.x, y: T.y - 16 * s }, T], "rgb(58,96,168)", 2.2 * s, 2);
    AP.cable(ctx, [{ x: tx + 44 * s, y: y0 + 20 * s }, { x: tx + 60 * s, y: Bo.y + 16 * s }, { x: Bo.x, y: Bo.y + 16 * s }, Bo], "rgb(58,96,168)", 2.2 * s, 2);
    [[Lc, T], [T, Rr], [Bo, Rr], [Lc, Bo]].forEach((pq, i) => {
      const p = pq[0], q = pq[1], mx = (p.x + q.x) / 2, my = (p.y + q.y) / 2, a = Math.atan2(q.y - p.y, q.x - p.x);
      const lit = pair === (i === 1 || i === 3 ? 1 : -1);
      AP.cable(ctx, [p, q], lit ? "#f9b638" : "#8f9ea9", (lit ? 3.4 : 2) * s, 0);
      if (lit) AP.flowDots(ctx, [p, q], t, 60 * s, { gap: 19 * s });
      ctx.save(); ctx.translate(mx, my); ctx.rotate(a);
      ctx.fillStyle = lit ? "#a36024" : "rgb(30,30,34)"; AP.rrPath(ctx, -10 * s, -4 * s, 20 * s, 8 * s, 3 * s); ctx.fill();
      ctx.fillStyle = "rgb(200,204,210)"; ctx.fillRect(5 * s, -4 * s, 2.5 * s, 8 * s);
      ctx.restore();
    });
    const outL = { x: W * 0.52, y: y0 - bw }, outR = { x: W * 0.52, y: y0 + bw };
    AP.cable(ctx, [Rr, { x: Rr.x + 20 * s, y: y0 }, { x: Rr.x + 20 * s, y: outL.y }, { x: W * .816, y: outL.y }], wire, 2.2 * s, 2);
    AP.cable(ctx, [Lc, { x: Lc.x - 18 * s, y: y0 }, { x: Lc.x - 18 * s, y: y0 + bw + 36 * s }, { x: W * .816, y: y0 + bw + 36 * s }], "rgb(40,44,52)", 2.2 * s, 2);
    const ch = (10 + 50 * Math.sqrt(fr(C, cfg.b))) * s, cxp = W * 0.56;
    if (C > 0) {
      AP.cable(ctx, [{ x: cxp, y: outL.y }, { x: cxp, y: y0 - ch / 2 }], "rgb(170,178,190)", 1.6 * s, 0);
      AP.cable(ctx, [{ x: cxp, y: y0 + ch / 2 }, { x: cxp, y: y0 + bw + 36 * s }], "rgb(170,178,190)", 1.6 * s, 0);
      const g = ctx.createLinearGradient(cxp - 13 * s, 0, cxp + 13 * s, 0);
      g.addColorStop(0, "rgb(30,70,150)"); g.addColorStop(0.45, "rgb(80,130,220)"); g.addColorStop(1, "rgb(26,56,120)");
      ctx.fillStyle = g; AP.rrPath(ctx, cxp - 13 * s, y0 - ch / 2, 26 * s, ch, 4 * s); ctx.fill();
      ctx.fillStyle = "rgb(200,204,210)"; ctx.fillRect(cxp - 13 * s, y0 - ch / 2, 26 * s, 3 * s);
      ctx.fillStyle = "rgba(255,255,255,0.8)"; ctx.fillRect(cxp + 6 * s, y0 - ch / 2 + 6 * s, 3 * s, ch - 10 * s);
    }
    G(k, { y0, s }); pin(k, 0, cxp, y0 - ch / 2); pin(k, 1, tx, y0);
    D.text(ctx, C > 0 ? "平滑用のコンデンサー " + PL.fmt(C, 0) + " μF" : "平滑用のコンデンサーなし", cxp + 16 * s, H * .933, { color: PL.col("text"), size: 10.5, align: "center", weight: "700" });
    AP.cable(ctx, [{ x: W * .816, y: outL.y }, { x: W * .816, y: y0 - 37 * s }], "rgb(170,178,190)", 1.6 * s, 0);
    AP.cable(ctx, [{ x: W * .816, y: y0 + 37 * s }, { x: W * .816, y: y0 + bw + 36 * s }], "rgb(170,178,190)", 1.6 * s, 0);
    AP.resistorBox(ctx, W * .816, y0, 50 * s, null, true);
    D.text(ctx, "100 Ω", W * .816 + 22 * s, y0 + 4, { color: PL.col("text-dim"), size: 10 });
    for (const [pt, text] of [[Rr, "+"], [Lc, "−"]]) D.text(ctx, text, pt.x, pt.y - 14 * s, { size: 14, weight: "700", align: "center", color: PL.col("text") });
    const x0 = W * .41, ow = W * .55, oy = H * .06, oh = H * .41;
    const sc = AP.oscilloscope(ctx, x0, oy, ow, oh, {});
    const [inputPort, outputPort] = sc.ports;
    AP.cable(ctx, [inputPort, { x: inputPort.x, y: oy + oh + 5 }, { x: T.x - 37 * s, y: oy + oh + 5 }, { x: T.x - 37 * s, y: T.y - 16 * s }], "#9e8844", 1.6, 2);
    AP.cable(ctx, [outputPort, { x: outputPort.x, y: outL.y }, { x: W * .816, y: outL.y }], "#479db1", 1.6, 2);
    const dx = sc.w / (signal.length - 1), amp = sc.h * .18 * V0 / 24;
    for (const ch of [0, 1]) {
      const y = sc.y + sc.h * (ch ? .905 : .342);
      D.line(ctx, sc.x, y, sc.x + sc.w, y, "rgba(164,218,200,.48)", 1, [3, 5]);
      const col = ch ? "#76e4ff" : "#ffe670";
      ctx.save(); ctx.beginPath(); ctx.strokeStyle = col; ctx.lineWidth = 1.8;
      signal.forEach((v, j) => {
        const py = y - amp * (ch ? 1.45 : 1) * v[ch];
        if (j) ctx.lineTo(sc.x + dx * j, py); else ctx.moveTo(sc.x, py);
      });
      ctx.stroke(); ctx.restore();
      D.text(ctx, ch ? "CH2" : "CH1", sc.x + 4, sc.y + 11 + ch * sc.h * .46, { color: col, size: 9.5, weight: "700" });
    }
    const xt = W * .036, room = x0 - xt - 7;
    D.text(ctx, "CH1  " + PL.fmt(V0, 1) + " V   60 Hz", xt, H * .236, { maxWidth:room, color: PL.col("text"), size: 11.5, weight: "700" });
    D.text(ctx, "CH2  ΔV = " + PL.fmt(V0 * (1 - low), 2) + " V", xt, H * .336, { maxWidth:room, color: PL.col("accent-2"), size: 11.5, weight: "700" });
    D.text(ctx, pair ? "整流ブリッジが導通" : C ? "コンデンサーから放電" : "入力が 0 V を通過", xt, H * .436, { maxWidth:room, color: PL.col("text-dim"), size: 11 });
    label(ctx, 20, 18, "出力電圧の平均", PL.fmt(Vout, 2) + " V", 118, c);
  };

  /* LED 發光：可調電源慢慢加壓，跨過能隙才亮；能隙決定顏色 */
  // 轉可調電源的電壓旋鈕（左右拖）→ 順向電壓
  GRIPS["semiconductor-led"] = st => knobGrip(st, st.sa, "電圧のつまみ（左右に引く）", 0.02);
  SC["semiconductor-led"] = k => {
    const { ctx, W, H, a: V, b: Eg, t, s, c, v: lam, cfg } = k;
    AP.circuitBoard(ctx, W, H, false);
    const psX = W * .055, psY = H * .23, sw = Math.max(117, W * .201), sh = Math.max(53, H * .185);
    const ps = AP.powerSupply(ctx, psX, psY, sw, sh, PL.fmt(V, 2) + " V", { label: "可変電源", knob: V / 4 });
    pin(k, 0, ...knobAt(psX, psY, sw, sh));
    const bx = W * .185, by = H * .493, bw = W * .387, bh = H * .349;
    AP.contactShadow(ctx, bx + bw * .5, by + bh + 2, bw * .56);
    D.rect(ctx, bx, by, bw, bh, { fill: PL.theme.isLight() ? "#f2f1e9" : "#34475b", stroke: "#8d959e", r: 6 });
    const hi = by + 8, lo = by + bh - 8, ly = by + bh * .57, lx = bx + bw * .75;
    for (const [y, col] of [[hi, "#da625a"], [lo, "#427cce"]]) D.line(ctx, bx + 8, y, bx + bw - 8, y, col, 2);
    for (let yi = 1; yi < 8; yi++) for (let xi = 1; xi < 21; xi++) D.disc(ctx, bx + xi * bw / 21, hi + (lo - hi) * yi / 8, Math.max(1.1, 1.9 * s), { fill: "#828890" });
    const lead = (port, y, off, col) => {
      const node = { x: bx + 8, y };
      AP.cable(ctx, [port, { x: port.x, y: by - off }, { x: bx - off, y: by - off }, { x: bx - off, y }, node], col, 2.4, 1);
      AP.brassDisc(ctx, node.x, y, 3);
    };
    lead(ps.red, hi, 9 * s, "#c13930");
    lead(ps.black, lo, 27 * s, "#272f39");
    const a = lx - 10 * s, b = lx + 10 * s, tip = ly - 17 * s, rx = bx + .32 * bw, left = bx + .12 * bw;
    AP.wire(ctx, [{ x: left, y: hi }, { x: left, y: ly }, { x: a, y: ly }, { x: a, y: tip - 12 * s }], "#b54b3c", 2.1);
    AP.wire(ctx, [{ x: b, y: tip - 12 * s }, { x: b, y: lo }], "#323e52", 2.1);
    AP.resistorBox(ctx, rx, ly, bw * .212, null, false);
    for (const [x, y] of [[left, hi], [b, lo], [a, ly]]) AP.brassDisc(ctx, x, y, 3);
    // 理想能隙門檻。材料決定的光子波長與是否有可見光分開呈現。
    const lit = V >= Eg, col = AP.nmColor(lam, 1), visible = lit && !!col;
    const power = PL.clamp((V - Eg) / 1.25, 0, 1);
    const r = 24 * s, ty = tip - 26 * s;
    if (visible) {
      const size = r * (1.7 + 1.6 * power);
      const glow = ctx.createRadialGradient(lx, ty, 0, lx, ty, size);
      glow.addColorStop(0, AP.nmColor(lam, .88)); glow.addColorStop(1, AP.nmColor(lam, 0));
      ctx.fillStyle = glow; ctx.fillRect(lx - size, ty - size, size * 2, size * 2);
    }
    AP.steel(ctx, a - 2 * s, tip - 24 * s, 4 * s, 27 * s, -5);
    AP.steel(ctx, b - 3 * s, tip - 20 * s, 6 * s, 23 * s, -5);
    AP.steel(ctx, lx - 1 * s, tip - 24 * s, 18 * s, 7 * s, -4);
    D.line(ctx, a, tip - 22 * s, lx - 3 * s, ty - 10 * s, "#bf8c40", 1.4);
    D.line(ctx, lx - 3 * s, ty - 10 * s, b, tip - 25 * s, "#bf8c40", 1.4);
    D.disc(ctx, b, tip - 25 * s, 4 * s, { fill: visible ? col : "#636775" });
    const dome = ctx.createLinearGradient(lx - r, ty, lx + r, ty);
    dome.addColorStop(0, "rgba(90,110,135,.42)"); dome.addColorStop(.28, "rgba(255,255,255,.65)");
    dome.addColorStop(.65, visible ? AP.nmColor(lam, .55) : "rgba(184,207,227,.45)"); dome.addColorStop(1, "rgba(92,108,124,.65)");
    ctx.fillStyle = dome; ctx.strokeStyle = "#8594a6"; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(lx - r, tip); ctx.lineTo(lx - r, ty); ctx.arc(lx, ty, r, Math.PI, Math.PI * 2); ctx.lineTo(lx + r, tip); ctx.closePath(); ctx.fill(); ctx.stroke();
    D.rect(ctx, lx - r * 1.16, tip - 3, 2.32 * r, 6, { fill: visible ? col : "#a2aeb4", stroke: "#828894", r: 2 });
    const slim = W < 500;
    D.text(ctx, !lit ? "しきい値未満・消灯" : visible ? "電流が流れている：LED が光る" : "導通中：紫外線", W * (slim ? .30 : .422), H * (slim ? .112 : .201), { color: PL.col(lit ? "ok" : "text"), size: 12, align: "center", weight: "700" });
    D.text(ctx, "eV − Eɡ = " + PL.fmt(V - Eg, 2) + " eV", W * (slim ? .30 : .427), H * (slim ? .195 : .297), { color: PL.col("text"), size: 11, align: "center" });
    // 電子與電洞復合；分開能帶與文字，不用發光特效掩蓋量測。
    const x0 = W * .623, x1 = W * .929, top = H * .253, lower = top + H * .35 * Eg / 3.4;
    AP.infoCard(ctx, x0 - 12, H * .081, x1 - x0 + 24, H * .808);
    D.text(ctx, "Eɡ = " + PL.fmt(Eg, 2) + " eV", x0, H * (slim ? .148 : .169), { color: PL.col("text"), size: 12, weight: "700" });
    for (const [y, tint, name] of [[top, "#428cc9", "伝導帯"], [lower, "#cb743e", "価電子帯"]]) {
      D.rect(ctx, x0, y - 5, x1 - x0, 9, { fill: tint, r: 2 });
      D.text(ctx, name, x1 - 4, y === top ? top - 9 : lower + 20, { color: PL.col("text"), size: 10, align: "right" });
    }
    const bx0 = x0 + .06 * W;
    if (lit) {
      D.arrow(ctx, bx0, top + 5, bx0, lower - 6, { color: PL.col("text-dim"), width: 1.8, head: 7 });
      const phase = t * .8 % 1, cy = top + phase * (lower - top);
      D.disc(ctx, bx0, cy, 4.2, { fill: PL.col("accent-2") });
      D.ring(ctx, bx0, lower, 4.3, PL.col("text"), 1.6);
      const len = x1 - bx0 - 18;
      ctx.save(); ctx.strokeStyle = col || "#9c7dca"; ctx.lineWidth = 2.4; ctx.beginPath();
      for (let j = 0; j <= 42; j++) {
        const x = bx0 + 13 + j / 42 * len, y = (top + lower) / 2 + Math.sin(j * .35 * 550 / lam - t * 9) * 6;
        if (j) ctx.lineTo(x, y); else ctx.moveTo(x, y);
      }
      ctx.stroke(); ctx.restore();
    } else {
      // 能隙仍存在，但沒有復合光子。用量距線代替躍遷箭頭。
      const ink = PL.col("text-dim");
      D.line(ctx, bx0, top + 11, bx0, lower - 11, ink, 1.5, [3, 3]);
      for (const y of [top + 11, lower - 11]) D.line(ctx, bx0 - 5, y, bx0 + 5, y, ink, 1.5);
      D.text(ctx, "Eɡ", bx0 + 10, (top + lower) / 2 + 4, { color: ink, size: 11, weight: "700" });
    }
    const line = H * .741;
    for (let j = 0; j < 104; j++) {
      ctx.fillStyle = AP.nmColor(360 + 420 * j / 103) || "#63557b";
      ctx.fillRect(x0 + j / 104 * (x1 - x0), line, (x1 - x0) / 104 + 1, 7);
    }
    const marker = x0 + (lam - 360) / 420 * (x1 - x0);
    D.line(ctx, marker, line - 4, marker, line + 12, PL.col("text"), 2.5);
    D.text(ctx, (lit ? "λ = " : "λ₀ = ") + PL.fmt(lam, 0) + " nm", (x0 + x1) / 2, H * .848, { color: PL.col("text"), size: 12, weight: "700", align: "center" });
    label(ctx, 20, 18, "バンドギャップに対応する波長 λ₀", PL.fmt(lam, 0) + " nm", 128, c);
  };

  /*
   * 示波器：訊號產生器送出正弦波，螢幕上讀週期與峰對峰值
   *
   * 波形是電子束亮點畫出來的：水平偏轉以固定速率（TIME/DIV）把亮點由左掃到右，
   * 垂直偏轉跟著當下的電壓上下走；掃到右邊後回到左邊，等訊號再次「由負轉正過零」
   * 才開始下一次掃描（觸發），所以每一次掃描都疊在同一個位置，波形看起來是靜止的。
   * 真實一次掃描只有幾毫秒，這裡以慢動作播放（每次掃描約 2.4 秒），
   * 亮點後面留下逐漸變暗的螢光餘暉；上一次掃描留下的整條波形以淡色顯示。
   */
  GRIPS["oscilloscope"] = st => {
    // 訊號產生器的頻率旋鈕：左右拖，每 40 px 頻率加倍／減半
    st.grip = knobGrip(st, st.sa, "周波数のつまみ（左右に引く）", 1 / 40, true);
  };
  SC["oscilloscope"] = k => {
    const { ctx, W, H, a: f, b: V0, t, s, c, v: Tms } = k;
    const S = k.st || {};
    const benchY = H * 0.9;
    AP.labRoom(ctx, W, H, benchY, {});
    const gw = Math.max(108, Math.min(W * .26, 190 * s)), gh = Math.max(56, 86 * s);
    const gen = AP.powerSupply(ctx, 20 * s, benchY - gh - 2, gw, gh, PL.fmt(f, 0) + " Hz", { label: (gw<132?"V₀  ":"発振器  ") + PL.fmt(V0, 1) + " V", face: "#d8d2c4", color: "rgb(120,236,255)", knob: f / 1200 });
    const ox = 20 * s + gw + 26 * s, ow = W - ox - 16*s, oh = Math.min(H * 0.66, benchY - 30 * s);
    const scr = AP.oscilloscope(ctx, ox, benchY - oh - 2, ow, oh, ow > 385 ? { label: "オシロスコープ" } : {});
    const input = scr.ports[0];
    AP.cable(ctx, [gen.red, { x: gen.red.x, y: benchY + 8 * s }, { x: input.x, y: benchY + 8 * s }, input], "rgb(40,44,52)", 2.6 * s, 2);
    // 1–2–5 步進的量程。整個頻率範圍內至少顯示一對相鄰波峰。
    const scale = x => {
      const d = 10 ** Math.floor(Math.log10(x));
      return d * [1, 2, 5, 10].find(m => m * d >= x);
    };
    const tdiv = scale(.155 / f), vdiv = scale(V0 / 3.2);
    const pxDiv = scr.w / 10, pyDiv = scr.h / 8, midY = scr.y + scr.h / 2;
    ctx.save(); ctx.beginPath(); ctx.rect(scr.x, scr.y, scr.w, scr.h); ctx.clip();
    const Yat = x => midY - Math.sin(2 * Math.PI * f * (x / pxDiv * tdiv)) * V0 / vdiv * pyDiv;
    const trace = (xa, xb, a, w) => {
      ctx.globalAlpha = a; ctx.lineWidth = w; ctx.beginPath();
      for (let x = xa; x <= xb + 0.01; x += 1.5) { const xx = Math.min(x, xb); x > xa ? ctx.lineTo(scr.x + xx, Yat(xx)) : ctx.moveTo(scr.x + xx, Yat(xx)); }
      ctx.stroke();
    };
    ctx.strokeStyle = "rgb(120,255,170)"; ctx.shadowColor = "rgba(120,255,170,0.8)"; ctx.shadowBlur = 6;
    // 掃描相位：時鐘 0 時亮點停在左端（剛觸發），整條淡色波形是上一次掃描的餘暉
    const SWEEP = 2.4, u = ((k.clock || 0) % SWEEP) / SWEEP, dotX = u * scr.w;
    k.cv.state = { u, tdiv, vdiv };
    trace(0, scr.w, .75, 1.8);
    // 亮點後方的餘暉：越久以前畫的越暗（分段畫出遞減亮度）
    const tail = scr.w * 0.45, seg = 10;
    for (let x = Math.max(0, dotX - tail); x < dotX; x += seg) trace(x, Math.min(dotX, x + seg + 1.5), .75 + .25 * (1 - (dotX - x) / tail), 2.2);
    ctx.globalAlpha = 1;
    const dy = Yat(dotX);
    ctx.fillStyle = "rgb(225,255,235)"; ctx.shadowBlur = 14; ctx.beginPath(); ctx.arc(scr.x + dotX, dy, 3.4, 0, TAU); ctx.fill();
    ctx.restore();
    // 觸發點記號：每次掃描都從「電壓由負轉正過零」開始
    ctx.fillStyle = "rgba(255,220,90,0.9)"; ctx.beginPath(); ctx.moveTo(scr.x + 1, midY - 5); ctx.lineTo(scr.x + 8, midY); ctx.lineTo(scr.x + 1, midY + 5); ctx.closePath(); ctx.fill();
    const tx = 28 * s, ty = H * .265;
    D.text(ctx, "TIME / DIV", tx, ty, { size: 10.5, color: PL.col("text-dim"), weight: "700" });
    D.text(ctx, tdiv >= .001 ? PL.fmt(1000 * tdiv, 1) + " ms" : PL.fmt(tdiv * 1e6, 0) + " μs", tx, ty + 19, { size: 14, color: PL.col("warn"), weight: "700" });
    D.text(ctx, "VOLTS / DIV", tx, ty + 44, { size: 10.5, color: PL.col("text-dim"), weight: "700" });
    D.text(ctx, PL.fmt(vdiv, 2) + " V", tx, ty + 63, { size: 14, color: PL.col("accent-2"), weight: "700" });
    // 旋鈕位置：與 AP.powerSupply 內部的擺放公式相同（它只回傳端子座標）
    if (S.grip) S.grip.place(...knobAt(20*s, benchY - gh - 2, gw, gh));
    const Tpx = (1 / f) / tdiv * pxDiv;
    const x1 = scr.x + .25 * Tpx, x2 = x1 + Tpx, peak = V0 / vdiv * pyDiv;
    for (const x of [x1, x2]) D.line(ctx, x, scr.y + 4, x, scr.y + scr.h - 4, "#ffe376", 1.2, [4, 4]);
    for (const y of [midY - peak, midY + peak]) D.line(ctx, scr.x + 4, y, scr.x + scr.w - 6, y, "#83d8ff", 1.2, [4, 5]);
    const y = scr.y + scr.h * .075;
    D.line(ctx, x1, y, x2, y, "#ffe376", 1.6);
    for (const x of [x1, x2]) D.disc(ctx, x, y, 2.8, { fill: "#ffe376" });
    const va = scr.x + .957 * scr.w;
    D.line(ctx, va, midY - peak, va, midY + peak, "#83d8ff", 1.7);
    for (const y1 of [midY - peak, midY + peak]) D.disc(ctx, va, y1, 2.7, { fill: "#83d8ff" });
    // Divisions count grid spaces. Show the calibration as a factor,
    // so a separation on the screen is never equated to a physical unit.
    const xText = W < 530 ? 12 : scr.x;
    const timeStep = tdiv >= .001 ? +(1000 * tdiv).toPrecision(3) + " ms" : Math.round(tdiv * 1e6) + " μs";
    const voltsStep = +vdiv.toPrecision(3) + " V";
    D.text(ctx, "T  " + PL.fmt(Tpx / pxDiv, 2) + " div × " + timeStep + "/div ≈ " + PL.fmt(Tms, 2) + " ms",
      xText, H * .082, { color: PL.col("warn"), size: 12, weight: "700" });
    D.text(ctx, "Vpp  " + PL.fmt(2 * V0 / vdiv, 2) + " div × " + voltsStep + "/div = " + PL.fmt(2 * V0, 1) + " V",
      xText, H * .168, { color: PL.col("accent-2"), size: 12, weight: "700" });
    if (W >= 530) label(ctx, 20, 18, "周期 T", PL.fmt(Tms, 2) + " ms", 104, c);
  };

  /* 霍爾效應（俯視）：半導體薄片放在磁極上，載子偏向一側，兩邊出現電壓 */
  // 轉電流源旋鈕（左右拖）→ 電流
  GRIPS["hall-effect"] = st => knobGrip(st, st.sa, "電流のつまみ（左右に引く）", 0.04);
  SC["hall-effect"] = k => {
    const { ctx, W, H, a: I, b: B, t, s, c, v: VH, cfg } = k;
    AP.circuitBoard(ctx, W, H, false);
    const cx = W * 0.44, cy = H * 0.50, Rp = Math.min(H * 0.375, W * 0.24);
    AP.poleFace(ctx, cx, cy, Rp);
    const nb = fr(B, cfg.b), xs = (3 + 4 * nb) * s;
    ctx.strokeStyle = `rgba(215,180,255,${(0.35 + 0.55 * nb).toFixed(2)})`; ctx.lineWidth = 1 + nb;
    for (let x = cx - Rp; x < cx + Rp; x += 26 * s) for (let y = cy - Rp; y < cy + Rp; y += 26 * s) { if (Math.hypot(x - cx, y - cy) > Rp - 8) continue; ctx.beginPath(); ctx.moveTo(x - xs, y - xs); ctx.lineTo(x + xs, y + xs); ctx.moveTo(x + xs, y - xs); ctx.lineTo(x - xs, y + xs); ctx.stroke(); }
    const pw = Rp * 1.3, ph = Rp * 0.62, px0 = cx - pw / 2, py0 = cy - ph / 2;
    const pg = ctx.createLinearGradient(px0, py0, px0, py0 + ph);
    pg.addColorStop(0, "rgba(90,110,130,0.95)"); pg.addColorStop(1, "rgba(60,76,96,0.95)");
    ctx.fillStyle = pg; ctx.fillRect(px0, py0, pw, ph);
    ctx.strokeStyle = "rgba(200,210,224,0.8)"; ctx.lineWidth = 1.4; ctx.strokeRect(px0, py0, pw, ph);
    PL.theme.note(ctx, "rgb(72,90,110)", px0, py0, pw, ph);
    const q = clamp(VH / 40, 0, 1), nq = Math.min(Math.floor(pw / 14), 2 + Math.round(7 * q));
    for (let i = 0; i < nq; i++) { const x = px0 + pw * (i + 0.5) / nq; D.text(ctx, "−", x, py0 + 13, { color: "rgb(140,190,255)", size: 13, align: "center", weight: "700" }); D.text(ctx, "+", x, py0 + ph - 4, { color: "rgb(255,140,130)", size: 13, align: "center", weight: "700" }); }
    const sp = (20 + 16 * I) * s;
    for (let i = 0; i < 16; i++) {
      const u = ((i * 0.618 + t * sp / pw) % 1 + 1) % 1, x = px0 + pw - u * pw;
      // 穩態：上下緣的累積電荷已形成抵銷磁力的電場；電子仍向左漂移。
      const lane = ((i * 5) % 7) / 6, yy = py0 + ph * (.32 + .36 * lane);
      D.disc(ctx, x, yy, 2.6 * s, { fill: "#9fd0ff" });
    }
    const sw = Math.max(117,150*s), sh = Math.max(54,62*s), sx = W - sw - 20*s;
    const ps = AP.powerSupply(ctx, sx, 16*s, sw, sh, PL.fmt(I, 2) + " A", { label: "電流源", knob: fr(I, cfg.a) });
    pin(k, 0, ...knobAt(sx, 16*s, sw, sh));
    // 供電極性與傳統電流一致：左端為正。橫向電表讀 V下 − V上。
    const east = px0 + pw, lip = px0 - 36 * s, top = cy - Rp - 10 * s;
    AP.cable(ctx, [ps.red, { x: ps.red.x, y: ps.red.y + 19 * s }, { x: sx - 4, y: ps.red.y + 19 * s }, { x: sx - 9, y: top }, { x: lip, y: top }, { x: lip, y: cy }, { x: px0, y: cy }], "rgb(186,54,48)", 2.4 * s, 3);
    AP.cable(ctx, [ps.black, { x: ps.black.x, y: H * .392 }, { x: east + 40 * s, y: cy }, { x: east, y: cy }], "rgb(40,44,52)", 2.4 * s, 4);
    const mw = Math.max(90, 106 * s), mh = Math.max(92, 129 * s);
    const mm = AP.multimeter(ctx, W - mw - 18 * s, H * .52, mw, mh, PL.fmt(VH, 2), { unit: "mV" });
    const meterX = W - mw - 40 * s;
    AP.cable(ctx, [{ x: cx, y: py0 }, { x: cx, y: py0 - 40 * s }, { x: meterX, y: py0 - 40 * s }, { x: meterX, y: mm.black.y }, mm.black], "rgb(40,44,52)", 2 * s, 5);
    AP.cable(ctx, [{ x: cx, y: py0 + ph }, { x: cx, y: py0 + ph + 26 * s }, { x: meterX - 16 * s, y: mm.red.y + 23 * s }, { x: mm.red.x, y: mm.red.y + 23 * s }, mm.red], "rgb(186,54,48)", 2 * s, 6);
    D.arrow(ctx, px0 + 16 * s, cy, px0 + pw - 16 * s, cy, { color: "rgba(255,210,90,0.9)", width: 2.2, label: "I", lsize: 12 });
    D.text(ctx, "B（× 紙面の奥向き）=" + PL.fmt(B, 2) + " T", cx, H * .95, { color: PL.col("text"), size: 11, align: "center", weight: "700" });
    // 放大一顆電子：v 向左、B 入紙面，帶負電，磁力向上、電力向下。
    const u0 = .104 * W, v0 = .536 * H, l = (24 + 29 * Math.sqrt(q)) * s;
    D.disc(ctx, u0, v0, 7, { fill: "#4887c6" });
    D.text(ctx, "−", u0, v0 + 4, { color: "#fff", size: 12, weight: "700", align: "center" });
    for (const d of [-1, 1]) {
      const y = v0 + d * (l + 7), col = PL.col(d < 0 ? "accent-3" : "danger");
      D.arrow(ctx, u0, v0 + 7 * d, u0, y, { color: col, width: 2.1, head: 6 });
      D.text(ctx, d < 0 ? "Fᴮ" : "Fᴱ", u0 + 8, y + 4, { color: col, weight: "700", size: 11 });
    }
    D.arrow(ctx, u0 - 9, v0, u0 - 46 * s, v0, { color: PL.col("accent-2"), width: 2.1, head: 5 });
    D.text(ctx, "v", u0 - 35 * s, v0 - 9, { color: PL.col("accent-2"), size: 11, weight: "700" });
    D.text(ctx, "電子に働く力", u0, v0 + 88 * s, { color: PL.col("text-dim"), size: 11, align: "center" });
    label(ctx, 20, 18, "ホール電圧 V_H", PL.fmt(VH, 2) + " mV", 118, c);
  };

  /*
   * 電流天平：U 形磁鐵放在電子秤上，載流導線受力，反作用力讓讀數改變
   *
   * 播放時電荷沿電源線流動，流速 ∝ 電流 I。改變 I 或 B 時，磁力瞬間改變，
   * 但秤盤（彈性元件 + 磁鐵質量）要晃幾下才停：讀數以阻尼振盪追到新值，
   * 暫停時直接顯示穩定讀數。
   * 把手抓電源供應器的電流旋鈕。
   */
  GRIPS["current-balance"] = st => {
    st.pan = PL.motion.follower(0, { omega: 9, zeta: 0.18 });
    st.grip = knobGrip(st, st.sa, "電流のつまみ（左右に引く）", 0.05, false);
  };
  SC["current-balance"] = k => {
    const { ctx, W, H, a: I, b: B, t, s, c, v: F, cfg } = k;
    const S = k.st || {};
    const benchY = H * 0.9;
    AP.labRoom(ctx, W, H, benchY, {});
    // 秤的讀數 = 彈性元件的形變力，跟著追隨器振盪；磁力 F 本身沒有延遲
    const Fs = S.pan ? S.pan.update(F, k.dt, k.running) : F;
    const cx = W * 0.42, base = 250, reading = base + Fs / 9.8 * 1000;
    k.cv.state = { Fs, reading };
    const panY = AP.balance(ctx, cx, benchY, 240 * s, PL.fmt(reading, 2) + " g");
    const gap = 58 * s, t0 = 30 * s, len = 124 * s;
    const poles = AP.horseshoe(ctx, cx, panY - len, gap, len, t0, "up");
    const wy = panY - len + 18 * s;
    const nb = fr(B, cfg.b);
    for (let i = 0; i < 2 + Math.round(4 * nb); i++) { const y = panY - len + 6 * s + i * 7 * s; D.arrow(ctx, cx - gap / 2 + 2, y, cx + gap / 2 - 2, y, { color: `rgba(170,110,230,${(0.35 + 0.5 * nb).toFixed(2)})`, width: 1.2, head: 5 }); }
    AP.standRod(ctx, W * 0.78, benchY, H * 0.14);
    AP.steel(ctx, cx, H * 0.14 + 20 * s, W * 0.78 - cx, 8 * s, 6);
    AP.steel(ctx, cx - 3 * s, H * 0.14 + 20 * s, 6 * s, wy - H * 0.14 - 20 * s - 8 * s, 10);
    ctx.fillStyle = "rgb(214,140,70)"; ctx.beginPath(); ctx.arc(cx, wy, 8 * s, 0, PL.TAU); ctx.fill();
    ctx.strokeStyle = "rgb(120,70,30)"; ctx.lineWidth = 1.4; ctx.stroke();
    ctx.fillStyle = "rgb(60,40,20)"; ctx.beginPath(); ctx.arc(cx, wy, 2.2 * s, 0, PL.TAU); ctx.fill();
    const fl = Math.min(80, 16 + 30 * F) * s;
    const wireX = cx - 28 * s, magnetX = cx + 69 * s, magnetY = panY - len * .72;
    D.arrow(ctx, wireX, wy, wireX, wy - fl, { color: "#e0473c", width: 2.8 });
    D.arrow(ctx, magnetX, magnetY, magnetX, magnetY + fl, { color: "#2f7fd8", width: 2.8 });
    const sw = Math.max(116,156*s), sh = Math.max(53,64*s), sx = W - sw - 14*s, sy = benchY - sh - 7*s;
    const ps = AP.powerSupply(ctx, sx, sy, sw, sh, PL.fmt(I, 2) + " A", { label: "直流電源", knob: fr(I, cfg.a) });
    // 電源、後端接頭、垂直紙面的銅棒、前端接頭與回線構成完整迴路。
    const tap = H * .14 + 40 * s;
    const forward = sx - 8*s, ret = W - 6*s;
    const wire = [ps.red, { x: ps.red.x, y: benchY }, { x: forward, y: benchY }, { x: forward, y: tap }, { x: cx + 8 * s, y: tap }, { x: cx + 5 * s, y: wy - 5 * s }];
    const back = [{ x: cx - 5 * s, y: wy - 5 * s }, { x: cx - 8 * s, y: tap - 27 * s }, { x: ret, y: tap - 27 * s }, { x: ret, y: ps.black.y }, ps.black];
    AP.cable(ctx, wire, "rgb(186,54,48)", 2.2 * s, 2);
    AP.cable(ctx, back, "rgb(40,44,52)", 2.2 * s, 2);
    PL.motion.flow(ctx, back, (k.clock || 0) * 14 * I * s, { gap: 16 * s, r: 2.3 * s });
    // 電荷沿電源線流向導線，流速 ∝ I（時鐘歸零時從頭流起）
    PL.motion.flow(ctx, wire, (k.clock || 0) * 14 * I * s, { gap: 16 * s, r: 2.3 * s });
    // Put the labels outside the poles and the current-carrying leads.
    D.text(ctx, "F（導線）", wireX - 8 * s, wy - Math.max(31 * s, fl * .68), { color: "#e0473c", size: 11.5, align: "right", weight: "700" });
    D.text(ctx, "⊙ 電流", cx + 30 * s, wy - 32 * s, { color: PL.col("text"), size: 11.5, weight: "700" });
    D.text(ctx, "−F（磁石）", W < 520 ? W * .82 : magnetX + 9 * s, magnetY + fl * .5 + 4, { color: "#2f7fd8", size: 11.5, weight: "700", align: W < 520 ? "center" : "left" });
    // 旋鈕位置：與 AP.powerSupply 內部的擺放公式相同
    if (S.grip) S.grip.place(...knobAt(sx, sy, sw, sh));
    // F/g 是平衡後的增量。秤盤短暫振盪時直接顯示實際秤讀數。
    const tx = W * .158, ty = H * .316;
    D.text(ctx, "Δm = F / g", tx, ty, { color: PL.col("text"), size: 11.5, weight: "700", align: "center" });
    D.text(ctx, "+" + PL.fmt(F / 9.8 * 1000, 2) + " g", tx, ty + 22, { color: PL.col("accent-2"), size: 13, weight: "700", align: "center" });
    D.text(ctx, "磁石 250 g ＋ Δm", W * .44, H * .974, { color: PL.col("text"), size: 10.5, align: "center", weight: "700" });
    D.text(ctx, "F = BIL（L = 0.18 m）", W - 18 * s, 44 * s, { color: PL.col("text"), size: 12.5, align: "right", weight: "700" });
    label(ctx, 20, 18, "てんびんにかかる力 F", PL.fmt(F, 3) + " N", 110, c);
  };

  /* 渦電流：磁鐵在金屬管內掉得很慢；管子導電性越好，煞車越強 */
  // 抓管內的磁鐵往下推（往下拖＝更快，往上拖＝放慢）→ 磁鐵速度
  GRIPS["eddy-current"] = st => knobGrip(st, st.sa, "磁石（下に引く＝速くする）", 0.04, false, -1);
  SC["eddy-current"] = k => {
    const { ctx, W, H, a: v, b: sig, t, s, c, v: Fb, cfg } = k;
    const benchY = H * 0.92;
    AP.labRoom(ctx, W, H, benchY, {});
    const tx = W * 0.32, tw = 70 * s, top = H * 0.08, bot = benchY - 24 * s;
    // 導電率（10⁷ S/m）：不鏽鋼 0.14、鉛 0.48、黃銅 1.6、鋁 3.8、銅 6.0
    const mat = sig < 0.3 ? ["ステンレス管", [188, 194, 202]] : sig < 0.9 ? ["鉛の管", [130, 136, 148]] : sig < 2.4 ? ["真ちゅうの管", [214, 178, 92]] : sig < 4.9 ? ["アルミニウムの管", [204, 210, 220]] : ["銅の管", [214, 136, 76]];
    AP.standRod(ctx, tx + 90 * s, benchY, top);
    AP.clampHead(ctx, tx + 90 * s, top + 30 * s, 58 * s, Math.PI);
    AP.clampHead(ctx, tx + 90 * s, bot - 30 * s, 58 * s, Math.PI);
    const mc = mat[1], g = ctx.createLinearGradient(tx - tw / 2, 0, tx + tw / 2, 0);
    const sh = (k2, a) => `rgba(${Math.round(mc[0] * k2)},${Math.round(mc[1] * k2)},${Math.round(mc[2] * k2)},${a})`;
    g.addColorStop(0, sh(0.7, 1)); g.addColorStop(0.35, sh(1.08, 1)); g.addColorStop(1, sh(0.62, 1));
    ctx.fillStyle = g; ctx.fillRect(tx - tw / 2, top, tw, bot - top);
    const win = { x: tx - tw * 0.24, w: tw * 0.48 };
    ctx.fillStyle = isL() ? "rgba(250,248,244,0.75)" : "rgba(30,36,46,0.8)"; ctx.fillRect(win.x, top + 10 * s, win.w, bot - top - 20 * s);
    // Speed is an input, independent of conductivity. This is a slow-motion
    // comparison at given v, not a second integration of a falling body.
    const vpx = 29 * v * s, span = bot - top - 92 * s;
    const y = top + 32 * s + ((span * .43 + t * vpx) % span);
    k.cv.state = { y, top, span, unit: s };
    ctx.save(); ctx.beginPath(); ctx.rect(win.x, top + 10 * s, win.w, bot - top - 20 * s); ctx.clip();
    ctx.translate(tx, y + 14 * s); ctx.rotate(Math.PI / 2); AP.barMagnet(ctx, 0, 0, 23 * s, win.w * 0.8);
    ctx.restore(); pin(k, 0, tx, y + 14 * s);
    const eb = clamp(Fb / 21.6, 0, 1);
    [-1, 1].forEach(sd => {
      const ey = y + 14 * s + sd * 33 * s;
      ctx.strokeStyle = `rgba(255,200,80,${(0.48 + 0.5 * eb).toFixed(2)})`; ctx.lineWidth = 1.5 + 2 * eb;
      ctx.beginPath(); ctx.ellipse(tx, ey, tw * 0.62, 7 * s, 0, 0, PL.TAU); ctx.stroke();
      D.arrow(ctx, tx + (sd > 0 ? 1 : -1) * tw * 0.1, ey + 7 * s, tx + (sd > 0 ? -1 : 1) * tw * 0.3, ey + 7 * s, { color: `rgba(255,200,80,${(0.75 + 0.25 * eb).toFixed(2)})`, width: 1.4, head: 5 });
    });
    const my = y + 14 * s, fx = tx - tw * 1.05, vx = fx - 47 * s;
    D.arrow(ctx, fx, my, fx, my - (13 + 43 * eb) * s, { color: "#267fe0", width: 2.6, head: 7 });
    D.text(ctx, "F", fx, my + 17 * s, { color: "#267fe0", align: "center", weight: "700" });
    D.arrow(ctx, vx, my, vx, my + (13 + 43 * v / 8) * s, { color: "#e0473c", width: 2.6, head: 7 });
    D.text(ctx, "v", vx, my - 8 * s, { color: "#e0473c", align: "center", weight: "700" });
    for (const side of [-1, 1]) {
      D.text(ctx, side < 0 ? "N" : "S", tx, my + (side * 11 + 5) * s, { color: "#fff", size: 11, align: "center", weight: "700" });
      ctx.beginPath(); ctx.ellipse(tx, side < 0 ? top : bot, tw / 2, 6 * s, 0, 0, PL.TAU);
      ctx.strokeStyle = sh(.62, 1); ctx.lineWidth = 4 * s; ctx.stroke();
    }
    const left = W * .58, right = W * .935, base = H * .71, gh = H * .35;
    const X = u => left + (right - left) * u / 8, Y = F => base - gh * F / 21.6;
    const col = PL.col("text"), faint = PL.col("text-dim");
    D.text(ctx, mat[0], W * .74, H * .088,
      { color: col, size: 12, align: "center", weight: "700" });
    D.text(ctx, "σ ≈ " + PL.fmt(sig, 2) + " × 10⁷ S/m", W * .74, H * .16,
      { color: col, size: 12, align: "center", weight: "700" });
    D.text(ctx, "速さをそろえて制動力を比べよう", W * .74, H * .24, { color: col, size: 12, align: "center" });
    for (const n of [1, 2, 3, 4]) D.line(ctx, X(0), Y(5 * n), X(8), Y(5 * n), PL.theme.pale(.2), 1, [3, 4]);
    D.line(ctx, left, base - gh, left, base, faint, 1.4);
    D.line(ctx, left, base, right, base, faint, 1.4);
    D.text(ctx, "F (N)", left, base - gh - 6, { color: col, align: "center", size: 11 });
    D.text(ctx, "20", left - 6, Y(20) + 4, { color: faint, align: "right", size: 10 });
    for (const u of [0, 4, 8]) D.text(ctx, u, X(u), base + 17, { color: faint, align: "center", size: 10 });
    D.line(ctx, X(0), Y(0), X(8), Y(.45 * sig * 8), "#267fe0", 2.4);
    D.line(ctx, X(v), Y(Fb), X(v), base, "#e0473c", 1.3, [4, 3]);
    D.disc(ctx, X(v), Y(Fb), 4.5, { fill: "#e0473c", stroke: "#fff", width: 1.4 });
    D.text(ctx, "v = " + PL.fmt(v, 2) + " m/s", (left + right) / 2, H * .88, { color: col, size: 12, align: "center", weight: "700" });
    label(ctx, 20, 18, "ブレーキの力 F", PL.fmt(Fb, 2) + " N", 100, c);
  };

  /* 微波偏振：發射號角 → 金屬柵網（可轉動）→ 接收號角與電表 */
  // 繞柵網中心轉透射軸 → 柵網角 θ（與馬呂斯定律的檢偏器同一套做法）
  GRIPS["em-polarization"] = st => grip(st, st.sa, "金属の格子（θ 回す）", (x, y, g) => toDeg(Math.atan2(Math.abs(x - g.x), Math.max(1e-4, g.y - y))));
  SC["em-polarization"] = k => {
    const { ctx, W, H, a: th, b: E0, t, s, c, v: E, cfg } = k;
    const benchY = H * 0.9, cy = H * 0.46;
    AP.labRoom(ctx, W, H, benchY, {});
    const horn = (x, dir, col) => {
      AP.steel(ctx, x - 4 * s, cy + 18 * s, 8 * s, benchY - cy - 18 * s, -6);
      AP.steel(ctx, x - 30 * s, benchY - 8 * s, 60 * s, 8 * s, -10);
      ctx.fillStyle = col; AP.rrPath(ctx, x - (dir > 0 ? 46 : -10) * s, cy - 16 * s, 36 * s, 32 * s, 4 * s); ctx.fill();
      const g = ctx.createLinearGradient(0, cy - 30 * s, 0, cy + 30 * s);
      g.addColorStop(0, "rgb(210,214,220)"); g.addColorStop(0.5, "rgb(150,156,166)"); g.addColorStop(1, "rgb(110,116,126)");
      AP.poly(ctx, [{ x: x - 10 * dir * s, y: cy - 10 * s }, { x: x + 30 * dir * s, y: cy - 32 * s }, { x: x + 30 * dir * s, y: cy + 32 * s }, { x: x - 10 * dir * s, y: cy + 10 * s }], g, "rgba(40,46,56,0.6)");
    };
    const xT = W * 0.14, xG = W * 0.46, xR = W * 0.78, thr = th * Math.PI / 180;
    horn(xT, 1, "rgb(60,90,140)"); horn(xR, -1, "rgb(70,70,78)");
    const phase = x => Math.sin((x - xT) * .085 / s - 7 * t);
    // 發射、接收兩段共用相位與比例。右段顯示沿透射軸量得的振幅。
    const wave = (x0, x1, amplitude) => {
      D.line(ctx, x0, cy, x1, cy, PL.theme.pale(.42), 1, [4, 4]);
      if (amplitude < .001) return;
      ctx.save(); ctx.strokeStyle = PL.col("warn"); ctx.lineWidth = 2;
      ctx.beginPath();
      for (let x = x0; x <= x1; x++) {
        const y = cy - phase(x) * 4.6 * s * amplitude;
        if (x === x0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke(); ctx.restore();
    };
    wave(xT + 32 * s, xG - 66 * s, E0); wave(xG + 66 * s, xR - 32 * s, E);
    const gs = Math.min(64 * s, H * 0.16);
    AP.steel(ctx, xG - 3 * s, cy + gs, 6 * s, benchY - cy - gs, -6); AP.steel(ctx, xG - 28 * s, benchY - 8 * s, 56 * s, 8 * s, -10);
    ctx.save(); ctx.translate(xG, cy);
    ctx.strokeStyle = "rgb(70,76,86)"; ctx.lineWidth = 5 * s; ctx.strokeRect(-gs, -gs, 2 * gs, 2 * gs);
    ctx.beginPath(); ctx.rect(-gs, -gs, 2 * gs, 2 * gs); ctx.clip();
    ctx.rotate(thr); ctx.strokeStyle = "rgba(170,178,190,0.95)"; ctx.lineWidth = 1.6;
    for (let o = -gs * 1.5; o <= gs * 1.5; o += 7 * s) { ctx.beginPath(); ctx.moveTo(-gs * 1.5, o); ctx.lineTo(gs * 1.5, o); ctx.stroke(); }
    ctx.restore();
    const la = gs + 16 * s;
    G(k, { x: xG, y: cy }); pin(k, 0, xG + Math.sin(thr) * gs * 0.8, cy - Math.cos(thr) * gs * 0.8);
    D.line(ctx, xG - Math.sin(thr) * la, cy + Math.cos(thr) * la, xG + Math.sin(thr) * la, cy - Math.cos(thr) * la, "rgba(230,120,20,0.9)", 1.6, [5, 3]);
    D.text(ctx, "透過軸（針金と垂直）", xG, cy - gs - Math.max(28, 34*s), { color: "rgb(210,110,20)", size: 10, align: "center", weight: "700" });
    const posts = AP.dial(ctx, xR + 10 * s, cy - 92 * s, 35 * s, E / 10, { max: 10, unit: "E" });
    [posts.red, posts.black].forEach((p, i) => {
      if (p) AP.cable(ctx, [p, { x: xR + (i ? 37 : 18) * s, y: cy - 16 * s }], i ? "#333d4a" : "#b52b26", 1.7, 1.4);
    });
    // 順著傳播方向看：垂直入射向量正交投影在透射軸上。
    const tx = W * .898, ty = H * .739, m = 7 * s;
    const x = tx + m * E * Math.sin(thr), y = ty - m * E * Math.cos(thr);
    D.line(ctx, tx - 15 * s * Math.sin(thr), ty + 15 * s * Math.cos(thr), tx + 73 * s * Math.sin(thr), ty - 73 * s * Math.cos(thr), PL.col("text-faint"), 1, [3, 4]);
    D.arrow(ctx, tx, ty, tx, ty - E0 * m, { color: PL.col("accent-2"), width: 3, head: 6 });
    D.line(ctx, tx, ty - E0 * m, x, y, PL.theme.pale(.6), 1.4, [3, 4]);
    if (E > .01) D.arrow(ctx, tx, ty, x, y, { color: PL.col("warn"), width: 2.4, head: 5 });
    D.text(ctx, "E₀", tx - 9, ty - E0 * m + 4, { color: PL.col("accent-2"), align: "right", size: 11 });
    D.text(ctx, "E = " + PL.fmt(E, 2), tx, ty + 22, { color: PL.col("warn"), align: "center", size: 11.5, weight: "700" });
    D.text(ctx, "送信器（電場は鉛直）", Math.max(xT, 74), cy + 58 * s, { color: PL.col("text"), size: 10.5, align: "center" });
    D.text(ctx, "受信器", xR - 12 * s, cy + 58 * s, { color: PL.col("text"), size: 10.5, align: "center" });
    D.text(ctx, "金属の格子 θ = " + PL.fmt(th, 1) + "°", xG, cy + gs + Math.max(33,33*s), { color: PL.col("text"), size: 10.5, align: "center", weight: "700" });
    D.text(ctx, "E = E₀ cosθ", W - 18 * s, 44 * s, { color: PL.col("text"), size: 13, align: "right", weight: "700" });
    label(ctx, 20, 18, "通りぬける振幅 E", PL.fmt(E, 2), 104, c);
  };

  /* 天線共振：天線長度接近 λ/4 時，遠處的電場強度計讀數最大 */
  /*
   * 上下拉伸縮天線的尖端 → 天線長度；轉發射機旋鈕（左右拖，每 40 px 加倍）→ 頻率。
   * 量尺只隨實體天線改變。h = h∞ L / (L + L₀) 單調遞增，短天線也能看清；
   * 同一畫面內實物與理想標尺共用每公尺像素數，拖曳用上式反解。
   */
  const antennaL0 = .4;
  GRIPS["antenna-resonance"] = st => {
    let off = null;
    const V = (L, g) => g.P * L / (L + antennaL0);
    const Vi = (h, g) => antennaL0 * h / Math.max(.01, g.P - h);
    st.gs = [PL.ui.handle(st.cv, { slider: st.sb, label: "アンテナの先（上下に引いてのばす）",
      toValue: (x, y) => { const g = st.g; if (!g) return NaN; if (off == null) off = V(st.sb.get(), g) - (g.y - y); return Vi(g.y - y + off, g); },
      onRelease: () => { off = null; } })];
    knobGrip(st, st.sa, "送信周波数のつまみ（左右に引く）", 1 / 40, true);
  };
  SC["antenna-resonance"] = k => {
    const { ctx, W, H, a: fM, b: Lm, t, s, c, v: match, cfg } = k;
    const gy = H * 0.86;
    AP.outdoor(ctx, W, H, gy, { t, hills: true });
    const q = 74.95 / fM, ax = Math.max(141,W * .26);
    const span = (gy - 96 * s) * .85, top = span * (1 + antennaL0 / cfg.b[2]);
    const pxPerM = top / (Lm + antennaL0), scale = span / pxPerM;
    AP.steel(ctx, ax - 40 * s, gy - 8 * s, 80 * s, 8 * s, -6);
    // Reserve enough LCD width for four digits and MHz on a phone.
    const sw = Math.min(158, ax - 24), sh = Math.max(54, 62 * s), sx = ax - sw - 16, sy = gy - sh - 8 * s;
    const box = AP.powerSupply(ctx, sx, sy, sw, sh, PL.fmt(fM, 0) + " MHz", { label: "送信機", knob: fM / 1000 });
    AP.cable(ctx, [box.red, { x: ax - 30 * s, y: gy - 14 * s }, { x: ax, y: gy - 10 * s }], "rgb(40,44,52)", 2.4 * s, 3);
    const ah = Lm * pxPerM, qh = Math.min(q, scale) * pxPerM;
    const ideal = gy - 8 * s - qh, actual = gy - 8 * s - ah;
    const tx = ax + 16 * s, ink = PL.col("ok"), clipped = q > scale;
    D.line(ctx, tx, gy - 8 * s, tx, ideal + (clipped ? 43 * s : 0), ink, 2, [5, 4]);
    if (clipped) {
      // 虛尺超出視野時畫斷尺，不改實際長度與發射機比例。
      for (const dy of [30, 38]) D.line(ctx, tx - 6 * s, ideal + (dy + 4) * s, tx + 6 * s, ideal + (dy - 3) * s, ink, 1.8);
      D.arrow(ctx, tx, ideal + 24 * s, tx, ideal - 8 * s, { color: ink, width: 2, head: 6 });
    } else D.line(ctx, ax + 10 * s, ideal, ax + 24 * s, ideal, ink, 2);
    const narrow = W < 475;
    const yL = narrow ? H * .252 : Math.max(74 * s, Math.min(gy-35, actual - 8));
    const yQ = narrow ? H * .343 : Math.min(gy - 7, actual - ideal > 38 ? ideal + 7 : Math.max(yL + 21, ideal + 7));
    const tx0 = narrow ? 16 : ax + Math.max(25,29*s), room = narrow ? ax - 46 : W * .635 - tx0 - 14;
    if (narrow) AP.infoCard(ctx, tx0 - 7, yL - 19, room + 13, yQ - yL + 27);
    D.text(ctx, (W < 575 ? "λ/4 = " : "理想的な λ/4 = ") + PL.fmt(q, 3) + " m", tx0, yQ, { color: ink, maxWidth: room, size: 10.5, weight: "700" });
    AP.steel(ctx, ax - 3 * s, gy - 8 * s - ah, 6 * s, ah, 14);
    for (let i = 1; i < 4; i++) AP.steel(ctx, ax - 5 * s, gy - 8 * s - ah * i / 4, 10 * s, 4 * s, -3);
    AP.brassDisc(ctx, ax, gy - 8 * s - ah, 4 * s);
    const bodyScale = clamp(Math.min(sw / 116, sh / 56), .6, 1);
    G(k, { y: gy - 8 * s, P: top }); pin(k, 0, ax, gy - 8 * s - ah);
    pin(k, 1, sx + sw - 11 * bodyScale - clamp(.15 * sh, 5 * bodyScale, 10),
      sy + 10 * bodyScale + clamp(.36 * sh, 12 * bodyScale, 24) / 2);
    const mq = match / 100;
    for (let i = 0; i < 6; i++) {
      const rr = ((t * 60 * s + i * 40 * s) % (240 * s)) + 20 * s;
      ctx.strokeStyle = `rgba(90,160,255,${(mq * 0.6 * (1 - rr / (260 * s))).toFixed(3)})`; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(ax, gy - 8 * s - ah * 0.5, rr, -1, 1); ctx.stroke();
    }
    const rx = W * 0.8, meterScale = Math.max(.87, s), meterY = gy - 8 * s;
    AP.steel(ctx, rx - 2 * s, gy - 120 * s, 4 * s, 112 * s, 12);
    ctx.fillStyle = "rgb(56,62,72)"; AP.rrPath(ctx, rx - 47 * meterScale, meterY - 52 * meterScale, 94 * meterScale, 52 * meterScale, 6 * meterScale); ctx.fill();
    for (let i = 0; i < 10; i++) { const on = i < Math.round(mq * 10); ctx.fillStyle = on ? (i < 6 ? "rgb(90,220,120)" : i < 8 ? "rgb(250,210,60)" : "rgb(250,90,70)") : "rgba(255,255,255,0.12)"; ctx.fillRect(rx - 36 * meterScale + i * 7.4 * meterScale, meterY - 26 * meterScale, 5 * meterScale, 18 * meterScale); }
    D.text(ctx, "電界強度計", rx, meterY - 32 * meterScale, { color: "rgb(220,226,236)", size: 11, align: "center", weight: "700" });
    D.text(ctx, (W < 575 ? "L = " : "アンテナの長さ L = ") + PL.fmt(Lm, 2) + " m", tx0, yL, { color: PL.col("text"), maxWidth: room, size: 11, weight: "700" });
    D.text(ctx, "λ = c / f = " + PL.fmt(299.8 / fM, 2) + " m", W - 18 * s, 44 * s, { color: PL.col("text"), size: 12, align: "right", weight: "700" });
    // 目前 L 固定，顯示發射頻率改變的理論響應。對數頻率軸涵蓋旋鈕的整個範圍。
    const x0 = W * .635, x1 = W * .941, y0 = H * .264, y1 = H * .496;
    AP.infoCard(ctx, x0 - 9, y0 - 21, x1 - x0 + 19, y1 - y0 + 43);
    const X = f => x0 + Math.log(f / 20) / Math.log(50) * (x1 - x0), Y = q => y1 - q / 100 * (y1 - y0);
    D.line(ctx, x0, y1, x1, y1, PL.theme.pale(.38), 1.2);
    D.line(ctx, x0, y1, x0, y0, PL.theme.pale(.38), 1.2);
    const at = 74.95 / Lm;
    if (at > 20 && at < 1000) D.line(ctx, X(at), y0, X(at), y1, PL.col("ok"), 1.2, [4, 4]);
    ctx.save(); ctx.beginPath(); ctx.strokeStyle = PL.col("accent-2"); ctx.lineWidth = 2;
    for (let j = 0; j <= 180; j++) {
      const f = 20 * Math.pow(50, j / 180), a = Y(tuned(f, Lm));
      if (j) ctx.lineTo(X(f), a); else ctx.moveTo(X(f), a);
    }
    ctx.stroke(); ctx.restore();
    D.disc(ctx, X(fM), Y(match), 4.2, { fill: PL.col("warn"), stroke: PL.col("text"), width: 1 });
    D.text(ctx, "f₀ = " + PL.fmt(at, 1) + " MHz", x0, y0 - 6, { color: PL.col("text"), size: 11.5, weight: "700" });
    for (const f of [20, 100, 1000]) D.text(ctx, String(f), X(f), y1 + 15, { size: 10, align: f === 20 ? "left" : f === 100 ? "center" : "right", color: PL.col("text-dim") });
    label(ctx, 20, 18, "共振の強さ", PL.fmt(match, 0) + " %", 110, c);
  };

  /* 輻射屏蔽：放射源與蓋革計數器之間疊屏蔽板，計數隨厚度指數下降 */
  // 左右拉屏蔽板堆的右側面 → 屏蔽厚度（每 cm 8 px）
  GRIPS["radiation-shielding"] = st => grip(st, st.sa, "遮へい板（左右に引いて厚さを変える）", (x, y, g) => (x - g.x0) / (8 * g.s));
  SC["radiation-shielding"] = k => {
    const { ctx, W, H, a: x, b: mu, t, s, c, v: pct, cfg } = k;
    const benchY = H * 0.8, cy = benchY - 72 * s;
    AP.labRoom(ctx, W, H, benchY, {});
    const sx = W * 0.14;
    for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) { const bx = sx - 54 * s + j * 54 * s, by = benchY - (i + 1) * 36 * s; AP.steel(ctx, bx, by, 52 * s, 34 * s, -20); }
    ctx.fillStyle = "rgb(250,210,40)"; ctx.beginPath(); ctx.arc(sx + 2 * s, cy, 16 * s, 0, PL.TAU); ctx.fill();
    ctx.fillStyle = "rgb(20,20,20)";
    for (let i = 0; i < 3; i++) { const a = -Math.PI / 2 + i * PL.TAU / 3; ctx.beginPath(); ctx.moveTo(sx + 2 * s, cy); ctx.arc(sx + 2 * s, cy, 13 * s, a - 0.5, a + 0.5); ctx.closePath(); ctx.fill(); }
    ctx.fillStyle = "rgb(250,210,40)"; ctx.beginPath(); ctx.arc(sx + 2 * s, cy, 4 * s, 0, PL.TAU); ctx.fill();
    const nm = fr(mu, cfg.b);
    const mats = nm < 0.2 ? ["プラスチック", [200, 226, 240]] : nm < 0.45 ? ["アルミニウム", [196, 202, 212]] : nm < 0.7 ? ["コンクリート", [170, 170, 164]] : ["鉛", [96, 100, 110]];
    const shX = W * 0.38, thick = x * 8 * s, n = Math.ceil(x / 2);
    for (let i = 0; i < n; i++) {
      const w = Math.min(16 * s, thick - i * 16 * s), px = shX + i * 16 * s, mc = mats[1];
      const g = ctx.createLinearGradient(px, 0, px + w, 0);
      g.addColorStop(0, `rgb(${Math.round(mc[0] * 0.8)},${Math.round(mc[1] * 0.8)},${Math.round(mc[2] * 0.8)})`); g.addColorStop(0.5, `rgb(${mc[0]},${mc[1]},${mc[2]})`); g.addColorStop(1, `rgb(${Math.round(mc[0] * 0.7)},${Math.round(mc[1] * 0.7)},${Math.round(mc[2] * 0.7)})`);
      ctx.fillStyle = g; ctx.fillRect(px, cy - 130 * s, Math.max(.1, w - .7), benchY - cy + 130 * s);
      ctx.strokeStyle = "rgba(0,0,0,0.3)"; ctx.lineWidth = 1; ctx.strokeRect(px, cy - 130 * s, Math.max(.1, w - .7), benchY - cy + 130 * s);
    }
    G(k, { x0: shX, s }); pin(k, 0, shX + thick, benchY - 24 * s);
    AP.steel(ctx, shX - 9 * s, benchY - 8 * s, 178 * s, 8 * s, -6);
    AP.steel(ctx, W * .8 + 20 * s, cy, 9 * s, benchY - cy, 8);
    AP.steel(ctx, W * .8 - 23 * s, benchY - 8 * s, 95 * s, 8 * s, -6);
    const dx = W * 0.8, frac = pct / 100;
    for (let i = 0; i < 26; i++) {
      const u = ((t * 0.9 + i * 0.137) % 1), pass = (((i + .5) * .618) % 1) < frac;
      const xEnd = pass ? dx - 30 * s : shX + Math.min(thick, ((i * 0.37) % 1) * Math.max(thick, 4 * s));
      const px = sx + 20 * s + u * (dx - sx), yy = cy + Math.sin(i * 7.7) * 30 * s;
      if (px > xEnd) continue;
      ctx.fillStyle = "rgba(255,110,70,0.95)"; ctx.beginPath(); ctx.arc(px, yy + (px - sx) * Math.sin(i) * 0.04, 3 * s, 0, PL.TAU); ctx.fill();
    }
    const tubeY = cy - 8 * s;
    const tg = ctx.createLinearGradient(0, tubeY - 10 * s, 0, tubeY + 10 * s);
    tg.addColorStop(0, "rgb(214,220,230)"); tg.addColorStop(0.5, "rgb(150,158,170)"); tg.addColorStop(1, "rgb(110,118,130)");
    ctx.fillStyle = tg; AP.rrPath(ctx, dx - 30 * s, tubeY - 14 * s, 96 * s, 28 * s, 10 * s); ctx.fill();
    ctx.fillStyle = "rgb(60,64,72)"; ctx.fillRect(dx - 33 * s, tubeY - 15 * s, 6 * s, 30 * s);
    AP.lcd(ctx, dx + 28*s - Math.max(39,48*s), cy - 70*s - Math.max(0,10-13*s), Math.max(78,96*s), Math.max(20,26*s), Math.round(pct * 6) + " /min", { color: "rgb(130,240,170)" });
    const blink = t > 0 && pct > .1 && (t * pct / 12) % 1 < 0.12;
    ctx.fillStyle = blink ? "rgb(255,80,60)" : "rgb(90,30,26)"; ctx.beginPath(); ctx.arc(dx + 28*s + Math.max(45,56*s), cy - 57 * s, 4 * s, 0, PL.TAU); ctx.fill();
    AP.cable(ctx, [{ x: dx + 40 * s, y: tubeY }, { x: dx + 58 * s, y: cy - 20 * s }, { x: dx + 28 * s, y: cy - 44 * s }], "rgb(40,44,52)", 2 * s, 4);
    D.text(ctx, "ガイガーカウンター", dx + 28 * s, cy - Math.max(50,82*s), { color: PL.col("text"), size: 10.5, align: "center", weight: "700" });
    D.text(ctx, "線源（鉛の容器）", sx, benchY - 4 * 36 * s - 10 * s, { color: PL.col("text"), size: 10.5, align: "center", weight: "700" });
    D.text(ctx, "x = " + PL.fmt(x, 1) + " cm", shX + Math.max(thick, 20 * s) / 2, cy - 140 * s, { color: PL.col("text"), size: 11, align: "center", weight: "700" });
    // Dimensionless transmission: only the model curve and the current setting.
    const left = W * .28, right = W * .71, y0 = H * .067, gh = H * .169;
    const X = u => left + (right - left) * u / 20, Y = f => y0 + gh * (1 - f);
    D.line(ctx, left, y0, left, Y(0), PL.col("text-dim"), 1);
    D.line(ctx, left, Y(0), right, Y(0), PL.col("text-dim"), 1);
    D.line(ctx, left, Y(.5), right, Y(.5), PL.theme.pale(.25), 1, [3, 3]);
    for (const f of [.5, 1]) D.text(ctx, 100 * f + "%", left - 5, Y(f) + 4, { color: PL.col("text-dim"), size: 10, align: "right" });
    for (const u of [0, 10, 20]) D.text(ctx, u + (u === 20 ? " cm" : ""), X(u), Y(0) + 15, { color: PL.col("text-dim"), size: 10, align: "center" });
    ctx.save(); ctx.strokeStyle = isL() ? "#157487" : "#74cede"; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(left, y0); for (let j = 1; j <= 120; j++) ctx.lineTo(X(j / 6), Y(Math.exp(-mu * j / 6))); ctx.stroke(); ctx.restore();
    D.line(ctx, X(x), Y(frac), X(x), Y(0), "#d67522", 1.3, [3, 3]);
    D.disc(ctx, X(x), Y(frac), 4, { fill: "#d67522", stroke: "#fff", width: 1.2 });
    D.text(ctx, "I = I₀ e^(−μx)", W - 18 * s, 44 * s, { color: PL.col("text"), size: 13, align: "right", weight: "700" });
    label(ctx, 20, 18, "カウント数の比 I/I₀", PL.fmt(pct, 1) + " %", 118, c);
  };

  const CAP = {
    "malus-law": "検光子を θ 回すと、通りぬける光の強さは I = I₀ cos²θ。90° まで回すと光は完全にさえぎられる",
    "thin-film": "膜の上の面と下の面で反射した光が干渉する。厚さが違うと、強め合う色も違う",
    "fizeau-light-speed": "回転を少しずつ速くして、光の点がはじめて真っ暗になる瞬間を見つける。歯の数・回転数・距離から光の速さが求まる",
    "rl-transient": "コイルは電流の変化をさまたげる：スイッチを入れると、電流は時定数 τ = L/R でだんだん増える",
    "diode-rectifier": "ダイオードは電流を一方向にしか通さない。コンデンサーは谷のところで放電して、脈流をならす",
    "semiconductor-led": "LED は電圧がバンドギャップをこえないと光らない。バンドギャップが大きいほど、出る光の波長は短い（青に寄る）",
    "oscilloscope": "オシロスコープの横軸は時間、縦軸は電圧：波形 1 つ分の幅が周期",
    "hall-effect": "磁場の中のうすい板に電流を流すと、キャリアが片側に押され、両側のあいだにホール電圧が生じる",
    "current-balance": "電流が流れる導線は磁場から F = BIL の力を受ける。作用・反作用の法則で磁石は逆向きの力を受け、電子てんびんの読みが変わる",
    "eddy-current": "磁石が導体の管の中を動くと管の壁に渦電流ができ、その磁場が磁石の落下をさまたげる",
    "em-polarization": "電磁波は横波：金属の格子は、針金に垂直な電場の成分だけを通す。E = E₀ cosθ",
    "antenna-resonance": "アンテナの長さが波長の約 4 分の 1 のとき共振して、送信も受信もいちばん効率がよい",
    "radiation-shielding": "遮へいが厚く、材料の吸収係数が大きいほど、通りぬける放射線は少ない：I = I₀ e^(−μx)"
  };

  // The wavelength depends on the band gap, not the applied voltage.
  LABS["semiconductor-led"].sweep = "b";
  // 要用到場景模型的第二個物理量（其他的在 sim-bench.js）
  LABS["diode-rectifier"].own = [["リプル（最高 − 最低）", "V", (v, c) => v * (1 - rectified(c).low), 2]];
  LABS["fizeau-light-speed"].sweep = "b";

  for (const [id, cfg] of Object.entries(LABS)) {
    PL.register(id, { build(root) {
      return PL.bench.instrument(root, id, cfg, {
        draw: SC[id], caption: CAP[id], minH: id === "thin-film" ? 314 : 286,
        places: id === "rl-transient" ? v => v < .01 ? 5 : 3 : undefined,
        attach(st, B) { if (GRIPS[id]) GRIPS[id](st, B.cfg); }
      });
    } });
  }
})();
