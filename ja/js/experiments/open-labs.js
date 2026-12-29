/* 開放量測 */
(function () {
  "use strict";
  const PL = window.PhysicsLab, D = PL.draw, TAU = PL.TAU;
  const accent = () => PL.col("m-color", "#35e0cf");
  const cfg = (family, a, b, output, unit, calc, status) => ({ family, a, b, output, unit, calc, status });

  const LABS = {
    "u-tube-manometer": cfg("manometer", ["圧力の差 ΔP", 100, 18000, 5600, "Pa", 100, 0], ["液体の密度 ρ", 700, 13600, 1000, "kg/m³", 100, 0], "液面の高さの差", "cm", (p, rho) => p / (rho * 9.8) * 100, (a, b, o) => "圧力の差で " + PL.fmt(o, 1) + " cm の液面の差ができる"),
    "metal-specific-heat": cfg("calorimetry", ["金属のはじめの温度", 40, 180, 120, "°C", 1, 0], ["水のはじめの温度", 0, 40, 18, "°C", 1, 0], "熱平衡の温度", "°C", (tm, tw) => (0.35 * 0.45 * tm + 0.25 * 4.18 * tw) / (0.35 * 0.45 + 0.25 * 4.18), (a, b, o) => "混ぜたあとに近づく温度 " + PL.fmt(o, 1) + "°C"),
    "heat-conduction": cfg("conduction", ["両端の温度差 ΔT", 5, 180, 70, "°C", 1, 0], ["棒の長さ L", 0.1, 2, 0.6, "m", 0.01, 2], "熱が伝わる速さ", "W", (dt, length) => 400 * 0.00012 * dt / length, (a, b, o) => "銅の棒で一定になった熱の流れは約 " + PL.fmt(o, 1) + " W"),
    "seismic-triangulation": cfg("seismic", ["P 波と S 波の到着時刻の差", 1, 120, 28, "s", 1, 0], ["P 波の速さ", 4, 9, 6.2, "km/s", 0.1, 1], "観測点までの距離", "km", (dt, vp) => dt / (1.73 / vp - 1 / vp), (a, b, o) => "1 つの観測点で見積もった震源までの距離 " + PL.fmt(o, 0) + " km"),
    "string-harmonic-spectrum": cfg("harmonic", ["弦の長さ L", 0.2, 2.4, 0.8, "m", 0.01, 2], ["張力 T", 5, 240, 80, "N", 1, 0], "基本振動数 f₁", "Hz", (length, tension) => Math.sqrt(tension / 0.003) / (2 * length), (a, b, o) => "2 倍振動と 3 倍振動はそれぞれ " + PL.fmt(o * 2, 1) + "、" + PL.fmt(o * 3, 1) + " Hz"),
    "noise-barrier": cfg("noise", ["距離 r", 5, 160, 35, "m", 1, 0], ["防音壁でさえぎる量", 0, 35, 18, "dB", 1, 0], "音の強さ（相対値）", "%", (r, il) => 10000 / (r * r) * Math.pow(10, -il / 10), (a, b, o) => o < 1 ? "防音壁と距離で、音の強さは大きく下がっている" : "まだ距離を離すか、さえぎる量を増やす必要がある"),
    "lens-combination": cfg("lenses", ["凸レンズの焦点距離 f₁", 20, 60, 40, "cm", 1, 0], ["凹レンズの焦点距離 f₂", -180, -80, -120, "cm", 1, 0], "合成焦点距離", "cm", (f1, f2) => f1 * f2 / (f1 + f2), (a, b, o) => o > 0 ? "組み合わせても光を集める系のまま" : "凹レンズで、光を広げる系になる"),
    "photometry-inverse-square": cfg("photometry", ["距離 r", 0.5, 16, 3, "m", 0.1, 1], ["光源の強さ I", 100, 2400, 900, "cd", 10, 0], "照度 E", "lx", (r, intensity) => intensity / (r * r), (a, b, o) => "距離が 2 倍になると、照度は約 4 分の 1"),
    "prism-spectrometer": cfg("prism", ["プリズムの頂角 A", 30, 75, 60, "°", 1, 0], ["最小偏角 Dₘ", 10, 65, 38, "°", 1, 0], "屈折率 n", "", (a, d) => Math.sin((a + d) * Math.PI / 360) / Math.sin(a * Math.PI / 360), (a, b, o) => "対称な光の道すじで、屈折率は " + PL.fmt(o, 3)),
    "voltage-divider": cfg("divider", ["入力電圧 Vᵢₙ", 1, 24, 12, "V", 0.5, 1], ["下の抵抗の割合", 0.05, 0.95, 0.42, "", 0.01, 2], "出力電圧 Vₒᵤₜ", "V", (vin, ratio) => vin * ratio, (a, b, o) => "R₂ が全体の抵抗にしめる割合 " + PL.fmt(b * 100, 0) + "%"),
    "rc-timer": cfg("rc", ["時刻 t", 0, 10, 2.2, "s", 0.1, 1], ["時定数 RC", 0.2, 5, 1.5, "s", 0.1, 1], "コンデンサーの電圧", "V", (t, tau) => 9 * (1 - Math.exp(-t / tau)), (a, b, o) => "時定数 " + PL.fmt(a / b, 2) + " 個分の時間がたった"),
    "electrolysis": cfg("electrolysis", ["電流 I", 0.1, 8, 2.4, "A", 0.1, 1], ["電流を流した時間 t", 10, 1800, 420, "s", 10, 0], "析出した銅の質量", "mg", (current, time) => current * time * 63.5 / (2 * 96485) * 1000, (a, b, o) => "流れた電気量 Q = " + PL.fmt(a * b, 0) + " C"),
    "tangent-galvanometer": cfg("galvanometer", ["コイルの電流 I", 0, 0.5, 0.15, "A", 0.01, 2], ["コイルの半径 r", 0.04, 0.25, 0.1, "m", 0.01, 2], "磁針の振れの角", "°", (i, r) => Math.atan((4 * Math.PI * 1e-7 * 40 * i / (2 * r)) / 36e-6) * 180 / Math.PI, (a, b, o) => "磁針は地磁気とコイルの磁場を合成した向きを指す"),
    "cyclotron-frequency": cfg("cyclotron", ["磁場 B", 0.1, 3, 1.2, "T", 0.1, 1], ["粒子の質量比 m/mₚ", 0.2, 4, 1, "", 0.1, 1], "サイクロトロン振動数", "MHz", (b, ratio) => 15.25 * b / ratio, (a, b, o) => "相対性理論を考えなくてよい範囲では、軌道の半径に関係しない"),
    "mutual-induction": cfg("mutual", ["電流の変化の速さ ΔI/Δt", 0.1, 80, 18, "A/s", 0.1, 1], ["相互インダクタンス M", 0.001, 0.2, 0.04, "H", 0.001, 3], "誘導電圧", "V", (rate, mutual) => rate * mutual, (a, b, o) => "変化が速いほど、二次コイルの誘導電圧は大きい"),
    "fresnel-diffraction": cfg("fresnel", ["穴の半径 a", 0.1, 2.4, 0.8, "mm", 0.1, 1], ["伝わる距離 z", 0.2, 6, 1.5, "m", 0.1, 1], "フレネル数 N_F", "", (radius, distance) => (radius * 1e-3) ** 2 / (532e-9 * distance), (a, b, o) => o > 1 ? "近い場の回折が目立つので、フレネル領域を考える必要がある" : "遠い場の回折の条件にだんだん近づいている"),
    "bode-low-pass": cfg("bode", ["信号の周波数 f", 10, 20000, 1000, "Hz", 10, 0], ["遮断周波数 f_c", 100, 10000, 1800, "Hz", 100, 0], "電圧利得", "dB", (frequency, cutoff) => 20 * Math.log10(1 / Math.sqrt(1 + (frequency / cutoff) ** 2)), (a, b, o) => "f = f_c のとき利得は -3 dB。高い周波数の信号はだんだん取り除かれる"),
    "biot-savart-axis": cfg("biot", ["軸方向の距離 z", 0, 0.35, 0.08, "m", 0.01, 2], ["コイルの半径 R", 0.03, 0.2, 0.09, "m", 0.01, 2], "軸上の磁場 B", "μT", (z, radius) => 4 * Math.PI * 1e-7 * 50 * 0.8 * radius ** 2 / (2 * (radius ** 2 + z ** 2) ** 1.5) * 1e6, (a, b, o) => "コイルの中心で磁場が最大。軸にそって離れると急に弱くなる")
  };

  const label = (ctx, x, y, title, value, color) => PL.apparatus.readoutPill(ctx, x, y, title, value, color, 180);

  /* ---------- 場景共用小工具 ---------- */
  const AP = PL.apparatus;
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const fr = (v, r) => clamp((v - r[1]) / Math.max(1e-9, r[2] - r[1]), 0, 1);
  const isL = () => PL.theme.isLight();
  const noteC = (ctx, col, x, y, w, h) => PL.theme.note(ctx, col, x, y, w, h);
  const TX = (ctx, str, x, y, size, align, color, w) => D.text(ctx, str, x, y, { color: color || PL.col("text"), size: size || 11, align: align || "left", weight: w === 0 ? "400" : "700" });
  const RT = (ctx, str, x, y, size, color, align, w) => { ctx.save(); ctx.fillStyle = color; ctx.font = (w === 0 ? "" : "700 ") + size + "px 'Segoe UI','Hiragino Sans','Hiragino Kaku Gothic ProN','Yu Gothic UI','Meiryo',system-ui,sans-serif"; ctx.textAlign = align || "center"; ctx.textBaseline = "alphabetic"; ctx.fillText(str, x, y); ctx.restore(); };
  const niceCeil = x => { if (!(x > 0)) return 1; const p = Math.pow(10, Math.floor(Math.log10(x))), m = x / p; return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 5 ? 5 : 10) * p; };
  const SC = {};

  /* ---------- 動態與拖曳把手（2026-10） ----------
   * 模板實驗共用同一個 PL.loop（下方 build），場景函式另外拿到：
   *   k.dt       這一格前進的模擬時間；暫停中拉滑桿重畫時為 0
   *   k.running  是否正在播放。追隨器在暫停時直接跳到目標，滑桿一拉畫面立即改變
   *   k.st       這次建置專屬的狀態（追隨器、把手換算用的幾何量）
   *   k.grips    GRIPS[id] 建立的拖曳把手；場景算出器材位置後呼叫 place()
   * TICK[id] 則讓「時間本身就是參數」的實驗（RC 充電）在播放時自己把滑桿往前推。
   */
  const GRIPS = {}, TICK = {};
  const NOGRIP = { place() {}, hide() {} };
  const gripOf = (k, i) => (k.grips && k.grips[i]) || NOGRIP;
  const stOf = k => k.st || {};
  function follow(k, key, target, o) {
    const st = stOf(k);
    const f = st[key] || (st[key] = PL.motion.follower(target, o));
    return f.update(target, k.dt, k.running);
  }
  // 電源供應器旋鈕的位置：與 AP.powerSupply 內部同一套算法，把手才會剛好疊在旋鈕上
  function knobAt(x, y, w, h) { const lh = clamp(h * 0.36, 12, 24), kr = clamp(h * 0.15, 5, 10); return { x: x + w - 11 - kr, y: y + 10 + lh / 2, r: kr }; }
  // 旋鈕指針角從 −225° 轉到 +45°（對應 0～1）；把手拖到哪個方向，旋鈕就轉到哪
  function knobFrac(kn, px, py) { let ang = Math.atan2(py - kn.y, px - kn.x); if (ang > Math.PI / 2) ang -= TAU; return clamp((ang + Math.PI * 1.25) / (Math.PI * 1.5), 0, 1); }
  function knobTip(kn, f) { const ang = -Math.PI * 1.25 + clamp(f, 0, 1) * Math.PI * 1.5, rr = kn.r + 9; return { x: kn.x + Math.cos(ang) * rr, y: kn.y + Math.sin(ang) * rr }; }
  // 把數值寫回滑桿並走同一條 input 路徑（讀數、暫停重畫、探測引擎照舊）
  function pushSlider(sl, v) {
    const el = sl.el, min = +el.min, max = +el.max, step = +el.step || 0;
    let x = clamp(v, min, max);
    if (step > 0) x = clamp(Math.round((x - min) / step) * step + min, min, max);
    x = +x.toFixed(6);
    if (+el.value === x) return;
    el.value = String(x); el.dispatchEvent(new Event("input", { bubbles: true }));
  }
  /*
   * 相對拖曳把手：有些器材本身的可動幅度很小（橡皮球只能捏扁三成、放射源只有幾十 px 可挪），
   * 用絕對位置換算會一碰就到底。改成「從按下處拖了多少」換算：拖 span px 走完整個量程。
   * toF／fromF 是數值與 0–1 比例的互換；sign = −1 表示往左拖數值變大。
   */
  function relGrip(cv, sl, label, span, sign, toF, fromF, vert) {
    let x0 = null, f0 = 0;
    return PL.ui.handle(cv, { slider: sl, label,
      // vert：改看上下拖（往上為正）
      onDrag: (x, y) => { const p = vert ? -y : x; if (x0 == null) { x0 = p; f0 = toF(sl.get()); } pushSlider(sl, fromF(clamp(f0 + sign * (p - x0) / span, 0, 1))); },
      onRelease: () => { x0 = null; } });
  }
  // 依實驗參數 P = [名稱, 最小, 最大, …] 線性換算的相對把手
  const rg = (cv, sl, P, label, span, sign, vert) => relGrip(cv, sl, label, span, sign, v => fr(v, P), f => P[1] + f * (P[2] - P[1]), vert);
  // 以場景存在 st[key] 的反算函式當 toValue（場景每格依目前幾何更新）
  const ig = (cv, sl, st, key, label) => PL.ui.handle(cv, { slider: sl, label, toValue: (x, y) => st[key] ? st[key](x, y) : sl.get() });
  // AP.thermometer 液柱頂端的位置與反算（球泡半徑 0.85w，液柱底在球心上方 0.4 個半徑）
  const thY = (yT, yB, w, f) => { const b = yB - 1.19 * w; return yT + (b - yT) * (1 - clamp(f, 0, 1)); };
  const thF = (yT, yB, w, y) => { const b = yB - 1.19 * w; return (b - y) / (b - yT); };
  const lp = (P, f) => P[1] + clamp(f, 0, 1) * (P[2] - P[1]);
  // 線圈前半圈（ringCoil 的亮色那半）上的折線，讓電流光點沿線圈繞
  function coilFront(cx, cy, rx, ry, up) { const P = []; for (let i = 0; i <= 24; i++) { const ang = (up ? 1 : -1) * (Math.PI / 2 - Math.PI * i / 24); P.push([cx + Math.cos(ang) * rx, cy + Math.sin(ang) * ry]); } return P; }

  /* U 形管壓力計：捏橡皮球加壓，左管液面被壓低、右管升高；高度差 h = ΔP / ρg */
  SC["u-tube-manometer"] = k => {
    const { ctx, W, H, a: dP, b: rho, t, s, c, v: h, cfg } = k;
    const L = isL(), benchY = H * 0.9;
    AP.labRoom(ctx, W, H, benchY, {});
    const lx = W * 0.368, rx = W * 0.57, tTop = 85 * s, tBot = benchY - 46 * s, tw = 22 * s;
    const liq = rho > 10000 ? [rho===13600?"水銀":"液体", "rgba(186,192,204,0.97)"] : rho > 1100 ? [rho===1200?"こい食塩水":"液体", "rgba(70,140,215,0.72)"] : rho >= 950 ? [rho===1000?"水":"液体", "rgba(80,160,230,0.62)"] : [rho===800?"アルコール":"液体", "rgba(236,196,90,0.72)"];
    /*
     * 液柱有慣性：壓力差一變，液面會衝過頭、來回振盪幾次才停在 h = ΔP/ρg。
     * U 形管液柱的固有角頻率 ω = √(2g/L)，L 是液柱總長（這裡約 0.6 m）——與密度無關，
     * 所以換成水銀時晃動的快慢不變，只是停下來的高度差小很多。
     */
    // 按下播放＝重新示範一次：兩管液面先齊平，手在 0.5 s 內把球捏到 ΔP，液面跟著衝上去再晃停
    const stM = stOf(k);
    if (k.dt > 0 && k.t - k.dt <= 1e-9 && stM.level) { stM.level.value = 0; stM.level.vel = 0; }
    const ramp = k.running && k.t < 0.5 ? k.t / 0.5 : 1;
    const hd = follow(k, "level", h * ramp, { omega: 5.7, zeta: 0.12 });
    // Keep one scale across the working range for a given liquid. A small
    // differential gets a magnified scale and an overshoot may extend it.
    const capacity = cfg.a[2]*100/(rho*9.8);
    const R = niceCeil(Math.max(h<capacity/20?h*1.15:capacity,Math.abs(hd)));
    const span = (tBot - tTop) * 0.74, mid = (tTop + tBot) / 2 + 10 * s, lim = (tBot - tTop) / 2 - 12 * s;
    const half = clamp(hd / R * span / 2, -lim, lim), yL = mid + half, yR = mid - half;
    AP.standRod(ctx, W * 0.671, benchY, tTop - 6 * s);
    AP.crossArm(ctx, W * 0.671, tTop + 12 * s, rx + tw / 2);
    ctx.fillStyle = liq[1]; ctx.fillRect(lx - tw / 2 + 2, yL, tw - 4, tBot - yL); ctx.fillRect(rx - tw / 2 + 2, yR, tw - 4, tBot - yR);
    ctx.fillRect(lx - tw / 2 + 2, tBot, rx - lx + tw - 4, 18 * s);
    ctx.strokeStyle = L ? "rgba(84,124,152,0.85)" : "rgba(206,232,244,0.85)"; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(lx - tw / 2, tTop); ctx.lineTo(lx - tw / 2, tBot + 20 * s); ctx.lineTo(rx + tw / 2, tBot + 20 * s); ctx.lineTo(rx + tw / 2, tTop);
    ctx.moveTo(lx + tw / 2, tTop); ctx.lineTo(lx + tw / 2, tBot); ctx.lineTo(rx - tw / 2, tBot); ctx.lineTo(rx - tw / 2, tTop); ctx.stroke();
    [[lx, yL], [rx, yR]].forEach(p => { ctx.strokeStyle = "rgba(255,255,255,0.8)"; ctx.lineWidth = 1.4; ctx.beginPath(); if (rho > 10000) ctx.arc(p[0], p[1] + 4 * s, tw / 2 - 3, Math.PI * 1.15, Math.PI * 1.85); else ctx.arc(p[0], p[1] - 4 * s, tw / 2 - 3, Math.PI * 0.15, Math.PI * 0.85); ctx.stroke(); });
    const sx = (lx + rx) / 2, pxc = span / R;
    const rw = Math.min(68*s,rx-lx-2*tw);
    ctx.fillStyle="rgb(250,244,214)";
    ctx.fillRect(sx-rw/2,mid-span/2-10*s,rw,span+20*s);
    noteC(ctx,"rgb(250,244,214)",sx-rw/2,mid-span/2-10*s,rw,span+20*s);
    for (let i=-5; i<=5; i++){
      const y = mid - i*R/10*pxc, z = i*R/10;
      for(const d of [-1,1]) D.line(ctx,sx+d*rw/2,y,sx+d*(rw/2-(i%5?6:10)*s),y,"#6c5c33",1.3);
      if(i%5===0)RT(ctx,PL.fmt(z,R<1?2:R<10?1:0),sx,y+4,Math.max(10,11*s),"#403220","center");
    }
    const red=PL.col("danger"), xh=rx+36*s, right=W*.821;
    D.line(ctx,lx,yL,sx-rw/2,yL,red,1.3,[3,3]);
    D.line(ctx,sx+rw/2,yL,xh+5*s,yL,red,1.3,[3,3]);
    D.line(ctx,sx+rw/2,yR,xh+5*s,yR,red,1.3,[3,3]);
    if(Math.abs(yL-yR)>7*s)for(const [a,b] of [[yL,yR],[yR,yL]])D.arrow(ctx,xh,a,xh,b,{color:red,width:1.8,head:6});
    TX(ctx,R<capacity?"拡大 · cm":"cm",sx,mid-span/2-21*s,10,"center");
    TX(ctx,"液面差 "+PL.fmt(hd,2)+" cm",right,mid,11.5,"center",red);
    TX(ctx,"ΔP = ρ g h",right,mid+69*s,11,"center");
    TX(ctx,"つり合い時",right,mid+40*s,10.5,"center",PL.col("text-dim"));
    const bxl = W * 0.141, byl = H * 0.47, sq = 1 - 0.32 * fr(dP * ramp, cfg.a);
    k.cv.state = { sq, hd, R };
    ctx.save(); ctx.strokeStyle = "rgb(60,40,34)"; ctx.lineWidth = 6 * s; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(bxl + 30 * s, byl); ctx.quadraticCurveTo(lx - 40 * s, byl - 10 * s, lx - 20 * s, tTop - 20 * s); ctx.quadraticCurveTo(lx, tTop - 34 * s, lx, tTop); ctx.stroke(); ctx.restore();
    const bg = ctx.createRadialGradient(bxl - 8 * s, byl - 10 * s, 4 * s, bxl, byl, 40 * s); bg.addColorStop(0, "rgb(214,80,70)"); bg.addColorStop(1, "rgb(120,28,24)");
    ctx.fillStyle = bg; ctx.beginPath(); ctx.ellipse(bxl, byl, 34 * s * sq, 26 * s / Math.sqrt(sq), 0, 0, PL.TAU); ctx.fill();
    AP.hand(ctx, bxl - 6 * s, byl + 4 * s, 1, 0.8 * s, { pull: true, sleeve: "#3f7fcf" });
    // 把手抓在橡皮球右緣：往左推＝捏扁＝加壓（相對拖曳，見 relGrip）
    gripOf(k, 0).place(bxl + 34 * s * sq, byl + 8 * s);
    TX(ctx,"球を握って加圧",bxl,byl+62*s,11,"center");
    TX(ctx,"ΔP = "+PL.fmt(dP*ramp,0)+" Pa",bxl,byl+95*s,10.5,"center");
    TX(ctx,"右の管は大気につながっている",rx,tTop-15*s,10.5,"center",PL.col("text-dim"));
    TX(ctx,liq[0]+"  ρ = "+PL.fmt(rho,0)+" kg/m³",W-15*s,38*s,11,"right");
    label(ctx, 20, 18, "液面の高さの差", PL.fmt(h, h < 10 ? 2 : 1) + " cm", c);
  };

  /* 金屬比熱：把沸水中加熱過的金屬塊放進熱量計，看水溫升到多少 */
  SC["metal-specific-heat"] = k => {
    const { ctx, W, H, a: Tm, b: Tw, t, s, c, v: Te } = k;
    const benchY = H * 0.86;
    AP.labRoom(ctx, W, H, benchY, {});
    const hx = W*.15, kx = W*.448, bw = 121*s, bh = 94*s, rail=109*s;
    for(const x of [W*.042,W*.553]){
      AP.steel(ctx,x-4*s,rail,8*s,benchY-rail,-10);
      AP.steel(ctx,x-21*s,benchY-9*s,42*s,9*s,8);
    }
    AP.steel(ctx,W*.031,rail-5*s,W*.536,10*s,16);
    const clock=k.once(6.5), u=clamp((clock-.6)/2.4,0,1), travel=clamp((u-.27)/.46,0,1);
    const lift=clamp(Math.min(u,1-u)/.27,0,1), ex=hx+(kx-hx)*travel;
    const hp=AP.hotPlate(ctx,hx,benchY,138*s,(Tm-30)/150);
    const ey=(1-lift)*((1-travel)*(hp-bh*.38)+travel*(benchY-53*s))+lift*(rail+48*s);
    const water=Te+(Tw-Te)*Math.exp(-Math.max(0,clock-2.9)/.43);
    k.cv.state={ u,travel,lift,water };
    AP.beaker(ctx,hx,hp,bw,bh,.72,"#edaf49");
    AP.thermometer(ctx,hx-bw*.31,hp-138*s,hp-19*s,8*s,Tm/200);
    AP.beaker(ctx,kx,benchY,bw,127*s,.74,"#6fb7e0");
    AP.thermometer(ctx,kx+bw*.31,benchY-185*s,benchY-24*s,9*s,water/100);
    for(const d of [-1,1])AP.steel(ctx,kx+d*bw/2-6*s,benchY-126*s,12*s,126*s,14);
    AP.brass(ctx,ex-19*s,rail-11*s,38*s,23*s);
    AP.cord(ctx,ex,rail+11*s,ex,ey-16*s);
    AP.brassDisc(ctx,ex,ey-17*s,5*s);
    AP.steel(ctx,ex-16*s,ey-16*s,32*s,31*s,8);
    k.obj(ex,ey);
    TX(ctx,"金属 0.35 kg",hx,benchY+39*s,11,"center",PL.col("danger"));
    TX(ctx,"水 0.25 kg",kx,benchY+39*s,11,"center",PL.col("accent-2"));
    TX(ctx,"恒温油槽",hx,rail-29*s,10.5,"center");
    TX(ctx,"水温 "+PL.fmt(water,1)+"°C",kx,rail-29*s,11,"center",PL.col("accent-2"));
    const x0 = W * 0.6, cw = W - x0 - 16 * s, y0 = 57*s, ch = benchY - y0;
    AP.infoCard(ctx, x0, y0, cw, ch);
    TX(ctx, "温度の比較（0–200°C）", x0 + 16*s, y0 + 33*s, 10.5);
    const gy0=y0+91*s, gy1=y0+ch-58*s;
    [[Tm, "金属のはじめの温度", "#e0473c"], [Tw, "水のはじめの温度", "#2f7fd8"], [Te, "熱平衡の温度", "#46a36b"]].forEach((p, i) => {
      const x = x0 + cw * (0.2 + i * 0.3); AP.thermometer(ctx, x, gy0, gy1 + 10 * s, 12 * s, p[0] / 200);
      // 前兩支是初溫：抓液柱頂上下拖就是設定金屬、水的初溫（平衡溫度是算出來的，不給拖）
      if (i < 2) { stOf(k)["msh" + i] = (xx, y) => 200 * thF(gy0, gy1 + 10 * s, 12 * s, y); gripOf(k, i).place(x - 5 * s, Math.max(thY(gy0, gy1 + 10 * s, 12 * s, p[0] / 200), gy0 + 10)); }
      TX(ctx, PL.fmt(p[0],1)+"°", x, gy1+36*s,11,"center",p[2]);
      TX(ctx,cw<220?["金属","水","つり合い"][i]:p[1],x,gy0-17*s,10,"center",p[2]);
    });
    TX(ctx,"平衡時の水の吸熱量 "+PL.fmt(.25*4.18*(Te-Tw),2)+" kJ",W-15*s,34*s,11,"right");
    TX(ctx,"Q = mcΔT",x0+cw/2,benchY+39*s,11,"center");
    label(ctx, 20, 18, "熱平衡の温度", PL.fmt(Te, 1) + " °C", c);
  };

  /* 熱傳導：銅棒一端加熱，棒上用蠟黏的圖釘由熱端開始一顆顆掉落；溫差越大、棒越短，傳熱越快 */
  SC["heat-conduction"] = k => {
    const { ctx, W, H, a: dT, b: Lr, t, s, c, v: P, cfg } = k;
    const benchY = H * 0.86;
    AP.labRoom(ctx, W, H, benchY, {});
    const x0=W*.116,rl=(305+308*fr(Lr,cfg.b))*s,x1=x0+rl,ry=benchY-124*s,rh=17*s;
    // 定溫兩端、初始整棒 20°C。Fo = αt/L²。播放時間以三次方加速，讓短棒、長棒都看得見前緣。
    const elapsed=k.once(10),seconds=30*elapsed**3,fo=1.1e-4*seconds/(Lr*Lr);
    function profile(q,f){
      if(q<=0)return 1;
      if(q>=1||f<=0)return 0;
      if(f<.01){
        // 擴散長度還遠小於棒長時，改用半無限域的 erfc 近似以免截斷級數產生假振盪。
        const z=q/(2*Math.sqrt(f)),a=1/(1+.3275911*z);
        return a*(.254829592+a*(-.284496736+a*(1.421413741+a*(-1.453152027+1.061405429*a))))*Math.exp(-z*z);
      }
      let z=1-q;
      for(let i=1;i<17;i++){
        const n=i*Math.PI,term=Math.exp(-n*n*f);
        if(term<1e-12)break;
        z-=2*Math.sin(q*n)*term/n;
      }
      return clamp(z,0,1-q);
    }
    const pos=i=>(i+.6)/7.2, st=stOf(k);
    // 求各點第一次到達 55°C 的無因次時間，棒長改變時依 L² 換回秒。
    if(st.waxDT!==dT){
      st.waxDT=dT;
      st.wax=Array.from({length:7},(_,i)=>{
        const q=pos(i);
        if(dT*(1-q)<=35)return Infinity;
        let a=0,b=2;
        for(let j=0;j<26;j++){
          const m=(a+b)/2;
          if(profile(q,m)*dT<35)a=m;else b=m;
        }
        return b;
      });
    }
    const temps=st.wax.map((_,i)=>20+dT*profile(pos(i),fo));
    const drops=st.wax.map(f=>clamp((elapsed-Math.cbrt(f*Lr*Lr/.0033))/.26,0,1)**2);
    k.cv.state={temps,drops,seconds};
    AP.standRod(ctx, x0 + rl * 0.5, benchY, ry - 10 * s); AP.clampHead(ctx, x0 + rl * 0.5, ry, 12 * s, Math.PI / 2);
    const Th = 20 + dT, col = T => { const q = clamp((T - 20) / 180, 0, 1); return "rgb(" + Math.round(190 + 60 * q) + "," + Math.round(120 - 50 * q) + "," + Math.round(70 - 30 * q) + ")"; };
    const g = ctx.createLinearGradient(x0, 0, x1, 0); for(let i=0;i<=32;i++)g.addColorStop(i/32,col(20+dT*profile(i/32,fo)));
    ctx.fillStyle = g; AP.rrPath(ctx, x0, ry - rh / 2, rl, rh, rh / 2); ctx.fill(); ctx.strokeStyle = "rgba(90,50,20,0.6)"; ctx.lineWidth = 1; ctx.stroke();
    ctx.fillStyle = "rgba(255,255,255,0.35)"; ctx.fillRect(x0 + 4, ry - rh / 2 + 2, rl - 8, 2);
    ctx.fillStyle = isL() ? "rgb(176,132,84)" : "rgb(112,84,54)"; ctx.fillRect(x0 - 16 * s, benchY - 14 * s, 52 * s, 14 * s);
    AP.alcoholLamp(ctx, x0, benchY - 14 * s, 1.48 * s, 0.35 + 0.65 * fr(dT, cfg.a));
    // 酒精燈調火焰大小＝溫差；抓銅棒冷端左右拖＝換一根不同長度的棒
    gripOf(k, 0).place(x0, benchY - 40 * s); gripOf(k, 1).place(x1, ry);
    stOf(k).hcL = x => lp(cfg.b, ((x-x0)/s-305)/308);
    for (let i=0;i<7;i++){
      const x=x0+pos(i)*rl,drop=drops[i],fallen=drop>0;
      ctx.fillStyle = "rgba(250,244,220,0.95)"; ctx.beginPath(); ctx.ellipse(x, ry + rh / 2 + 2 * s, 5 * s, (fallen ? 1.5 : 4) * s, 0, 0, PL.TAU); ctx.fill();
      const ty = ry + rh / 2 + 8 * s + drop * (benchY - ry - 20 * s);
      ctx.fillStyle = "rgb(200,60,50)"; ctx.beginPath(); ctx.arc(x, ty, 4 * s, 0, PL.TAU); ctx.fill(); ctx.fillStyle = "rgb(170,176,186)"; ctx.fillRect(x - 0.8 * s, ty - 10 * s, 1.6 * s, 8 * s);
    }
    const y0=ry-69*s, y1=102*s, Y=q=>y0-(y0-y1)*q;
    const hot=PL.col("danger"),cold=PL.col("accent-2"),ink=PL.col("text-dim");
    D.line(ctx,x0,y1,x1,y0,ink,1.6,[5,4]);
    D.line(ctx,x0,y1,x0,y0,ink,1.3);
    D.line(ctx,x0,y0,x1,y0,ink,1.3);
    if(dT>35)D.line(ctx,x0,Y(35/dT),x1,Y(35/dT),PL.col("warn"),1.2,[3,3]);
    ctx.beginPath();
    for(let i=0;i<=90;i++)ctx[i?"lineTo":"moveTo"](x0+rl*i/90,Y(profile(i/90,fo)));
    ctx.strokeStyle=hot;ctx.lineWidth=2.5;ctx.stroke();
    for(let i=0;i<7;i++){
      const x=x0+rl*pos(i),y=Y((temps[i]-20)/dT);
      D.line(ctx,x,y,x,ry-rh/2,PL.theme.pale(.38),1,[3,4]);
      ctx.fillStyle=drops[i]?hot:cold;ctx.strokeStyle=isL()?"#ffffff":"#132338";
      ctx.lineWidth=1.2;ctx.beginPath();ctx.arc(x,y,4*s,0,PL.TAU);ctx.fill();ctx.stroke();
    }
    AP.thermometer(ctx,x0-16*s,ry-97*s,ry,9*s,Th/200);
    AP.thermometer(ctx,x1+16*s,ry-97*s,ry,9*s,20/200);
    TX(ctx,Th+"°C",x0-8*s,y1+5*s,10.5,"right",hot);
    TX(ctx,"20°C",x1+27*s,y0-13*s,10.5,"left",cold);
    TX(ctx,"L = "+PL.fmt(Lr,2)+" m",x0,ry-28*s,11);
    TX(ctx,"ろうの融点 55°C",x1,ry-28*s,10.5,"right",PL.col("warn"));
    TX(ctx,"P = kAΔT / L   (400 W/m·K, 1.2 cm²)",W-16*s,37*s,11,"right");
    TX(ctx,"ΔT = "+PL.fmt(dT,0)+" K",x0+rl*.14,80*s,11,"left",ink);
    TX(ctx,"破線は定常状態",x1,80*s,10.5,"right",ink);
    TX(ctx,"時間を短縮 "+PL.fmt(seconds/60,1)+" min",x0,benchY+40*s,11);
    TX(ctx,"定常電力 "+PL.fmt(P,2)+" W",W-18*s,benchY+40*s,11,"right");
    if(k.running||k.dt)st.iceEstimate=false;
    // Steady power over one hour, NOT the integrated heat of a rod
    // warming from room temperature. Use the model behind the readout.
    if(st.iceEstimate){
      const grams=PL.second["heat-conduction"][0][2](dT,Lr,P);
      const capacity=niceCeil(PL.second["heat-conduction"][0][2](cfg.a[2],Lr,cfg.calc(cfg.a[2],Lr)));
      const left=x1+27*s+36,room=W-left-7,wide=Math.min(room,.32*W);
      if(wide>68){
        const cx=left+room/2, top=.195*H, bottom=.823*H, r=Math.min(.23*wide,H*.13);
        const x=cx+Math.min(wide*.07,15), zero=bottom-31, max=top+31;
        const y=g=>zero-(zero-max)*g/capacity;
        AP.infoCard(ctx,cx-wide/2,top,wide,bottom-top);
        TX(ctx,"定常時 1 h",cx,top+18,10.5,"center",ink);
        D.rect(ctx,x-r,max-6,r*2,zero-max+9,{fill:"rgba(79,152,195,.12)",stroke:ink,r:4});
        ctx.fillStyle=isL()?"#45a5d5":"#409dc9";
        ctx.fillRect(x-r+2,y(grams),2*r-4,zero-y(grams));
        D.line(ctx,x-r+2,y(grams),x+r-2,y(grams),cold,2);
        for(let i=0;i<=10;i++){
          const g=capacity*i/10;
          D.line(ctx,x-r,y(g),x-r+(i%5?4:8),y(g),ink,i%5?1:1.5);
          if(i%5===0)TX(ctx,String(g),x-r-3,y(g)+3,10,"right",ink);
        }
        TX(ctx,"融解 "+PL.fmt(grams,0)+" g",cx,bottom-9,wide<100?10:12,"center",cold);
      }
    }
    k.obj(x0+rl*pos(0),ry+16*s+drops[0]*(benchY-ry-20*s));
    // On low projectors the temperature at the hot end occupies this
    // corner. The power is still printed below the rod.
    if(H>305 || W<500) label(ctx,20,18,"熱が伝わる速さ",PL.fmt(P,2)+" W",c);
  };

  /* 地震定位：測站記錄到 P 波與 S 波的時間差，換算震源距離；三個測站的圓交於一點就是震央 */
  SC["seismic-triangulation"] = k => {
    const { ctx, W, H, a: dt, b: vp, t, s, c, v: d } = k;
    const L = isL(), mx0 = 16 * s, my0 = 78 * s, mw = W * 0.48, mh = H - my0 - 16 * s;
    AP.labRoom(ctx, W, H, H * 0.94, { bench: "none" });
    ctx.fillStyle = L ? "#bfe0f2" : "#16324a"; AP.rrPath(ctx, mx0, my0, mw, mh, 8 * s); ctx.fill(); noteC(ctx, L ? "#bfe0f2" : "#16324a", mx0, my0, mw, mh);
    ctx.save(); AP.rrPath(ctx, mx0, my0, mw, mh, 8 * s); ctx.clip();
    ctx.fillStyle = L ? "#cfe3b4" : "#2c4230"; ctx.beginPath(); ctx.moveTo(mx0 + mw * 0.25, my0); ctx.bezierCurveTo(mx0 + mw * 0.1, my0 + mh * 0.3, mx0 + mw * 0.3, my0 + mh * 0.6, mx0 + mw * 0.2, my0 + mh); ctx.lineTo(mx0 + mw, my0 + mh); ctx.lineTo(mx0 + mw, my0); ctx.closePath(); ctx.fill();
    // Both axes have physical origins. Only near-source records need the
    // 10× magnifier. Keep that choice fixed while the S grip is held.
    const st=stOf(k), Tm=st.seisTm || (dt<10?30:300);
    const Rk=(vp>6.5?2000:1400)*Tm/300, ppk=Math.min(mw,mh)*.46/Rk;
    const ax=mx0+mw*.62, ay=my0+mh*.46;
    const P = (x, y) => ({ x: ax + x * ppk, y: ay + y * ppk }), E = P(-d * Math.cos(0.55), d * Math.sin(0.55)), B = P(0.55 * Rk, 0.75 * Rk), C = P(0.5 * Rk, -0.8 * Rk), A = P(0, 0);
    [[A, "#e0473c", "A"], [B, "#2f7fd8", "B"], [C, "#46a36b", "C"]].forEach(q => { const r = Math.hypot(E.x - q[0].x, E.y - q[0].y); ctx.strokeStyle = q[1]; ctx.lineWidth = q[2] === "A" ? 2.4 : 1.4; ctx.setLineDash(q[2] === "A" ? [] : [5, 4]); ctx.beginPath(); ctx.arc(q[0].x, q[0].y, r, 0, PL.TAU); ctx.stroke(); ctx.setLineDash([]); ctx.fillStyle = q[1]; ctx.beginPath(); ctx.moveTo(q[0].x, q[0].y - 7 * s); ctx.lineTo(q[0].x - 6 * s, q[0].y + 4 * s); ctx.lineTo(q[0].x + 6 * s, q[0].y + 4 * s); ctx.closePath(); ctx.fill(); TX(ctx, q[2], q[0].x - 8*s, q[0].y - 5*s, 11, "right", q[1]); });
    D.line(ctx,A.x,A.y,E.x,E.y,"#e0473c",1.5,[4,3]);
    const pul = 0.5 + 0.5 * Math.sin(t * 4);
    ctx.fillStyle = "rgba(224,71,60," + (0.25 + 0.4 * pul).toFixed(2) + ")"; ctx.beginPath(); ctx.arc(E.x, E.y, (6 + 6 * pul) * s, 0, PL.TAU); ctx.fill();
    D.disc(ctx,E.x,E.y,3.6*s,{fill:"#c0392b",stroke:"#fff",width:1});
    // Do not draw the epicentre label through the three intersecting circles.
    const tagW=Math.max(36,44*s), tagH=Math.max(17,21*s);
    const tx=clamp(E.x,mx0+tagW/2+3,mx0+mw-tagW/2-3);
    const ty=E.y+tagH+Math.max(7,10*s)<my0+mh-22*s ?
      E.y+tagH/2+Math.max(7,10*s) : E.y-tagH/2-Math.max(7,10*s);
    AP.rrPath(ctx,tx-tagW/2,ty-tagH/2,tagW,tagH,5);
    ctx.fillStyle=L?"#fffaf2":"#231c22";ctx.fill();
    noteC(ctx,ctx.fillStyle,tx-tagW/2,ty-tagH/2,tagW,tagH);
    D.text(ctx,"震央",tx,ty,{size:11,align:"center",baseline:"middle",weight:"700",color:L?"#9e241d":"#ff9d86"});
    ctx.restore();
    ctx.fillStyle = PL.col("text"); const sb = Rk / 2, sbx = mx0 + 14 * s, sby = my0 + mh - 16 * s; ctx.fillRect(sbx, sby, sb * ppk, 3 * s);
    TX(ctx, PL.fmt(sb, 0) + " km", sbx + sb * ppk + 6 * s, sby + 5 * s, 10, "left");
    TX(ctx, "A   r = " + PL.fmt(d, 0) + " km", mx0 + mw, my0 - 10 * s, 11, "right");
    const dx0 = W * 0.54, dw = W - dx0 - 16 * s, dy0 = 90 * s, dh = H * 0.5;
    AP.infoCard(ctx, dx0, dy0, dw, dh);
    const X = tm => dx0 + 14*s + tm/Tm*(dw-28*s), cyM=dy0+dh*.48;
    const tP=d/vp, tS=tP+dt, now=(t*Tm/6)%(Tm*1.1);
    k.cv.state = { Rk, now, tP, tS, Tm };
    for(let j=0;j<=3;j++){
      const x=X(j*Tm/3);
      D.line(ctx,x,dy0+28*s,x,dy0+dh-35*s,PL.theme.pale(.14),1);
      TX(ctx,String(j*Tm/3),x,dy0+dh-8*s,10,"center",PL.col("text-dim"),0);
    }
    ctx.save(); ctx.strokeStyle = t?PL.col("text"):c; ctx.lineWidth = 1.3; ctx.beginPath();
    const N=Math.max(420,Tm*6);
    for (let i = 0; i <= N; i++) {
      const tm=Tm*i/N;
      if(t && tm>now)break;
      let y=Math.sin(tm*37)*1.2*s;
      if(tm>tP)y+=Math.sin((tm-tP)*9)*10*s*Math.exp(-(tm-tP)/12);
      if(tm>tS)y+=Math.sin((tm-tS)*5)*30*s*Math.exp(-(tm-tS)/18);
      i?ctx.lineTo(X(tm),cyM+y):ctx.moveTo(X(tm),cyM+y);
    }
    ctx.stroke(); ctx.restore();
    const low=dy0+dh-35*s;
    for (const [u,lb,color,align] of [[tP,"P","#2f7fd8","right"],[tS,"S","#e0473c","left"]]) {
      const x=X(u);
      D.line(ctx,x,dy0+20*s,x,low,color,1.4,[4,3]);
      TX(ctx,lb,x+(align==="left"?2:-2)*s,dy0+26*s,11,align,color);
      D.disc(ctx,x,cyM,3*s,{fill:color});
    }
    st.seis = { Tm, X0:X(0), k:(X(tS)-X(0))/dt };
    gripOf(k, 0).place(X(tS), dy0+dh*.63);
    D.line(ctx,X(tP),low,X(tS),low,PL.col("text-dim"),1.7);
    for(const u of [tP,tS])D.line(ctx,X(u),low-4*s,X(u),low+4*s,PL.col("text-dim"),1.5);
    const center=clamp((X(tP)+X(tS))/2,dx0+42,dx0+dw-42);
    TX(ctx, "Δt = "+PL.fmt(dt,0)+" s",center,low-7*s,11,"center");
    TX(ctx, Tm===30?"A 点 · 発震後 (s) 拡大":"A 点 · 発震後 (s)", dx0 + dw / 2, dy0 - 10 * s, 11, "center");
    TX(ctx, "vₛ = vₚ/1.73 = " + PL.fmt(vp / 1.73, 1) + " km/s", W - 16 * s, dy0 + dh + 26 * s, 11, "right");
    TX(ctx, "vₚ = " + PL.fmt(vp, 1) + " km/s", W - 16 * s, dy0 + dh + 46 * s, 11, "right", PL.col("text-dim"), 0);
    if (dy0 + dh + 46 * s < H - 37) TX(ctx, "S を動かして A の円の半径を観察", W - 16 * s, H - 15, 11, "right");
    label(ctx, 20, 12, "観測点までの距離", PL.fmt(d, 0) + " km", c);
  };

  /* 弦的諧波：弦音計上的弦同時以基頻與倍頻振動，頻譜儀看到一排整數倍的峰 */
  const NOTE = ["C", "C♯", "D", "D♯", "E", "F", "F♯", "G", "G♯", "A", "A♯", "B"];
  SC["string-harmonic-spectrum"] = k => {
    const { ctx, W, H, a: Ls, b: T, t, s, c, v: f1, cfg } = k;
    const benchY = H * 0.45;
    AP.labRoom(ctx, W, H, benchY + 60 * s, {});
    const bx0 = W * 0.05, bx1 = W * 0.82, ppm = (bx1 - bx0 - 60 * s) / 2.5, xa = bx0 + 30 * s, xb = xa + Ls * ppm, sy = benchY - 53*s;
    const bg = ctx.createLinearGradient(0, benchY - 6 * s, 0, benchY + 50 * s); bg.addColorStop(0, "rgb(214,164,100)"); bg.addColorStop(1, "rgb(150,100,52)");
    ctx.fillStyle = bg; ctx.fillRect(bx0, benchY - 6 * s, bx1 - bx0, 56 * s); ctx.strokeStyle = "rgba(90,56,24,0.7)"; ctx.lineWidth = 1; ctx.strokeRect(bx0, benchY - 6 * s, bx1 - bx0, 56 * s);
    ctx.fillStyle = "rgba(60,36,14,0.8)"; ctx.beginPath(); ctx.ellipse((bx0 + bx1) / 2, benchY + 22 * s, 16 * s, 10 * s, 0, 0, PL.TAU); ctx.fill();
    for (let m = 0; m <= 2.5; m += 0.1) { const x = xa + m * ppm, mj = Math.abs(m - Math.round(m * 2) / 2) < 0.01; ctx.fillStyle = "rgba(60,36,14,0.8)"; ctx.fillRect(x - 0.5, benchY - 6 * s, 1, mj ? 8 * s : 4 * s); if (Math.abs(m - Math.round(m)) < 0.01) RT(ctx, Math.round(m) + " m", x, benchY + 12 * s, 9 * s, "rgba(50,30,10,0.9)", "center", 0); }
    [[xa, "固定"], [xb, "動かせる駒"]].forEach(q => { ctx.fillStyle = "rgb(236,230,214)"; AP.poly(ctx, [{ x: q[0] - 6 * s, y: benchY - 6 * s }, { x: q[0], y: sy }, { x: q[0] + 6 * s, y: benchY - 6 * s }], "rgb(236,230,214)", "rgba(80,60,30,0.6)"); });
    TX(ctx, "動かせる駒", xb, sy - 34 * s, 10, "center", PL.col("text-dim"), 0);
    const pr = 12 * s, px = bx1 + 4 * s, py = sy + pr;
    AP.pulley(ctx, px, py, pr);
    ctx.strokeStyle = "rgb(214,200,160)"; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(xb, sy); ctx.lineTo(px, sy); ctx.stroke();
    const nd = clamp(Math.round(T / 20), 1, 12);
    AP.cord(ctx, px + pr, py, px + pr, benchY + 60 * s);
    for (let i = 0; i < nd; i++) AP.weight(ctx, px + pr, benchY + 64 * s + i * 6 * s, 30 * s, 5.5 * s, null);
    TX(ctx, "張力 T = " + PL.fmt(T, 0) + " N", px - 10 * s, benchY + 80 * s, 10.5, "right");
    // 琴橋沿尺左右推＝弦長；砝碼串底端往下拉＝多掛幾片（每片 20 N）
    gripOf(k, 0).place(xb, benchY - 12 * s); gripOf(k, 1).place(px + pr, benchY + 61 * s + T / 20 * 6 * s);
    Object.assign(stOf(k), { shL: x => (x - xa) / ppm, shT: (x, y) => (y - benchY - 61 * s) / (6 * s) * 20 });
    const fv=f1/400;
    TX(ctx,"t × 1/400",W-16*s,66*s,10,"right");
    D.line(ctx,xa,sy,xb,sy,PL.theme.pale(.4),1,[3,4]);
    ctx.save(); ctx.strokeStyle = c; ctx.lineWidth = 2.8; ctx.shadowColor = "rgba(255,240,200,0.4)"; ctx.shadowBlur = 4; ctx.beginPath();
    for (let i = 0; i <= 120; i++) { const u = i / 120, x = xa + u * (xb - xa); let y = 0; for (let n = 1; n <= 4; n++) y += 20*s/n * Math.sin(n * Math.PI * u) * Math.cos(PL.TAU * fv * n * t + n); i ? ctx.lineTo(x, sy + y) : ctx.moveTo(x, sy + y); }
    ctx.stroke(); ctx.restore();
    const cx0 = W * 0.08, cy0 = benchY + 110 * s, cw = W * 0.6, ch = H - cy0 - 14 * s;
    ctx.fillStyle = "rgb(16,22,32)"; AP.rrPath(ctx, cx0, cy0, cw, ch, 8 * s); ctx.fill(); noteC(ctx, "rgb(16,22,32)", cx0, cy0, cw, ch);
    const Fm = niceCeil(f1 * 4.6), X = f => cx0 + 20 * s + f / Fm * (cw - 40 * s), yb = cy0 + ch - 25*s, hb = ch - 55*s;
    ctx.strokeStyle = "rgba(190,205,225,0.4)"; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(cx0 + 20 * s, yb); ctx.lineTo(cx0 + cw - 20 * s, yb); ctx.stroke();
    for (let n = 1; n <= 4; n++) { const x = X(n * f1), hh = hb / n; ctx.fillStyle = n === 1 ? "rgb(255,196,90)" : "rgb(110,200,255)"; ctx.fillRect(x - 4 * s, yb - hh, 8 * s, hh); D.text(ctx, n === 1 ? "f₁" : n + "f₁", x, yb - hh - 6 * s, { color: "rgba(220,230,244,0.9)", size: 10, align: "center", weight: "700" }); D.text(ctx, PL.fmt(n * f1, 0), x, yb + 17 * s, { color: "rgba(190,205,225,0.8)", size: 9, align: "center" }); }
    D.text(ctx, "スペクトル（Hz）", cx0 + cw - 12 * s, cy0 + 16 * s, { color: "rgba(214,224,240,0.9)", size: 10.5, weight: "700", align: "right" });      // 右邊的長條都比較矮，不會撞到
    const nn = Math.round(12 * Math.log2(f1 / 440)) + 57, pc = ((nn % 12) + 12) % 12;
    TX(ctx, "基本振動数 f₁ = √(T/μ) / 2L", W - 16 * s, 42 * s, 12, "right");
    TX(ctx, "音の高さはおよそ " + NOTE[pc] + Math.floor(nn / 12), W - 16 * s, cy0 + 20 * s, 12, "right");
    TX(ctx, "弦の長さ L = " + PL.fmt(Ls, 2) + " m", W - 16 * s, cy0 + 42 * s, 11, "right", PL.col("text-dim"), 0);
    label(ctx, 20, 18, "基本振動数 f₁", PL.fmt(f1, 1) + " Hz", c);
  };

  /* 噪音屏障：公路噪音向外擴散，距離越遠越小；隔音牆再擋掉一部分 */
  SC["noise-barrier"] = k => {
    const { ctx, W, H, a: r, b: IL, t, s, c, v: I, cfg } = k;
    const L = isL(), gy = H * 0.78;
    AP.outdoor(ctx, W, H, gy, { t, hills: true, sunX: W * 0.7 });
    AP.road(ctx, 0, W * 0.24, gy - 2, 18 * s, { laneAt: 0.5, offset: t * 80 });
    const cx = W*.12;
    AP.car(ctx, cx, gy + 4 * s, 70 * s, { color: "#e0843a", facing: 1, roll: t * 8, kind: "truck" });
    const wx = W * 0.28, wh = (8 + 104 * fr(IL, cfg.b)) * s, sx = W * 0.12, sy = gy - 20 * s;
    const hx = wx + 40 * s + (W - wx - 110 * s) * Math.log10(r / 5) / Math.log10(32), hwid = 58 * s;
    const edge=Math.hypot(wx-sx,gy-wh-sy);
    for(let i=0;i<9;i++) {
      const r=(t*90*s+i*W/10)%(W*.9);
      ctx.save(); ctx.lineWidth=2;
      ctx.beginPath(); ctx.rect(0,0,IL?wx:W,gy); ctx.clip();
      ctx.strokeStyle="#c86535"; ctx.globalAlpha=.85*(1-r/W);
      ctx.beginPath(); ctx.arc(sx,sy,r,-.95,0); ctx.stroke(); ctx.restore();
      if(IL && r>edge){
        ctx.save(); ctx.strokeStyle="#317aa3";
        ctx.globalAlpha=.14+.8*Math.pow(10,-IL/20);
        ctx.lineWidth=2;
        ctx.beginPath();ctx.arc(wx,gy-wh,r-edge,-.75,Math.asin(Math.min(1,wh/(r-edge))));ctx.stroke();ctx.restore();
      }
    }
    if (IL > 0.5) { const wg = ctx.createLinearGradient(wx, 0, wx + 12 * s, 0); wg.addColorStop(0, "rgb(150,160,170)"); wg.addColorStop(1, "rgb(110,118,128)"); ctx.fillStyle = wg; ctx.fillRect(wx, gy - wh, 12 * s, wh); ctx.strokeStyle = "rgba(40,44,52,0.5)"; ctx.lineWidth = 1; for (let y = gy - wh + 10 * s; y < gy; y += 12 * s) { ctx.beginPath(); ctx.moveTo(wx, y); ctx.lineTo(wx + 12 * s, y); ctx.stroke(); } noteC(ctx, "rgb(130,140,150)", wx, gy - wh, 12 * s, wh); }
    // 住家沿對數刻度左右拖＝距離 r；隔音牆頂端上下拖＝牆高（隔音量）
    gripOf(k, 0).place(hx + hwid / 2, gy - 22 * s); gripOf(k, 1).place(wx + 6 * s, gy - wh + 12 * s);
    Object.assign(stOf(k), { nbR: x => 5 * Math.pow(32, (x - hwid / 2 - wx - 40 * s) / (W - wx - 110 * s)), nbI: (x, y) => lp(cfg.b, ((gy - y + 12 * s) / s - 8) / 104) });
    ctx.fillStyle = L ? "#f1e6d2" : "#3d3a36"; ctx.fillRect(hx, gy - 44 * s, hwid, 44 * s);
    AP.poly(ctx, [{ x: hx - 6 * s, y: gy - 44 * s }, { x: hx + hwid / 2, y: gy - 70 * s }, { x: hx + hwid + 6 * s, y: gy - 44 * s }], L ? "#b05a3e" : "#6a3024");
    ctx.fillStyle = L ? "rgb(120,160,200)" : "rgb(255,210,120)"; ctx.fillRect(hx + 8 * s, gy - 34 * s, 14 * s, 12 * s); ctx.fillRect(hx + hwid - 22 * s, gy - 34 * s, 14 * s, 12 * s);
    const mtx = Math.min(hx - 6 * s, W - 88 * s);
    AP.microphone(ctx,hx-15*s,gy,42*s,-1);
    const pct = I<.001?I.toExponential(1):PL.fmt(I,I<1?3:2);
    AP.lcd(ctx, mtx, gy - 104 * s, 80 * s, 22 * s, pct + "%", { color: "rgb(255,190,110)" });
    TX(ctx, "音の強さの計", mtx - 6 * s, gy - 88 * s, 10.5, "right");
    D.arrow(ctx, sx, gy + 30 * s, hx + hwid / 2, gy + 30 * s, { color: PL.col("text-dim"), width: 1.3, head: 5 });
    TX(ctx, "距離 r = " + PL.fmt(r, 0) + " m（対数目盛り）", (sx + hx) / 2, gy + 48 * s, 11, "center");
    if (IL > 0.5) TX(ctx, "防音壁 −" + PL.fmt(IL, 0) + " dB", wx + 6 * s, gy - wh - 10 * s, 10.5, "center");
    // 100% 是「沒有牆、離聲源 10 m」的聲強（模型是 10000/r² %）
    const less = -10 * Math.log10(Math.max(I, 1e-9) / 100);
    TX(ctx, (less >= 0 ? "壁なしの 10 m 地点より小さい：" : "壁なしの 10 m 地点より大きい：") + PL.fmt(Math.abs(less), 0) + " dB", W - 16 * s, 62 * s, 11, "right");
    TX(ctx, "音の強さ ∝ 1/r²。それに防音壁による弱まりをかける", W - 16 * s, 42 * s, 11.5, "right");
    label(ctx, 20, 18, "音の強さ（相対値）", pct + " %", c);
  };

  /* 透鏡組合：凸透鏡與凹透鏡貼在一起，平行光匯聚到新的焦點；虛線是只用凸透鏡時的焦點 */
  SC["lens-combination"] = k => {
    const { ctx, W, H, a: f1, b: f2, t, s, c, v: fe } = k;
    const benchY = H * 0.86;
    AP.labRoom(ctx, W, H, benchY, {});
    const ay = H * 0.44, lbx = W * 0.14, xl = W * 0.3, ppc = (W - xl - 24 * s) / 250, xf1 = xl + f1 * ppc, xfe = xl + fe * ppc;
    AP.bench(ctx, xl-80*ppc, W - 20 * s, benchY - 30 * s, { pxPerCm: ppc, cm0:-80, h: 22 * s });
    AP.steel(ctx,lbx-3*s,ay,6*s,benchY-ay-30*s);
    AP.lampHouse(ctx,lbx,ay,1.2*s);
    const hs = [-0.8, -0.4, 0, 0.4, 0.8].map(q => q * 50 * s);
    const ex=Math.min(W-20*s,xl+3.6*(xfe-xl));
    hs.forEach(h=>{
      const y=ay+h, ey=y-h*(ex-xl)/(xfe-xl);
      D.line(ctx,lbx+4*s,y,xl,y,"#ffca55",1.5);
      D.line(ctx,xl,y,xf1,ay,"#87bdd8",1,[4,5]);
      D.line(ctx,xl,y,ex,ey,"#feb732",1.7);
      PL.motion.flow(ctx,[[lbx+4*s,y],[xl,y],[ex,ey]],t*150*s,{gap:30*s,r:2.6*s,front:true});
    });
    stOf(k).lens = { xl, ppc };
    gripOf(k, 0).place(xf1, ay + 22 * s);
    for(const j of [-1,1]){
      const x=xl+j*6*s;
      AP.lens(ctx,x,ay,64*s,j<0);
      AP.steel(ctx,x-2*s,ay+64*s,4*s,benchY-ay-94*s,10);
    }
    for(const [x,col] of [[xf1,"#72bada"],[xfe,"#f59522"]]){
      D.line(ctx,x,ay,x,benchY-30*s,col,1.5,[4,3]);
      D.disc(ctx,x,ay,4*s,{fill:col});
      D.disc(ctx,x,benchY-30*s,5*s,{fill:col});
    }
    TX(ctx,"F",xfe,ay-16*s,12,"center","#e0843a");
    TX(ctx,"F₁",xf1,ay+42*s,12,"center","#409ac8");
    TX(ctx, "凸 f₁ = " + PL.fmt(f1, 0) + " cm　凹 f₂ = " + PL.fmt(f2, 0) + " cm", xl, ay - 80 * s, 11, "center");
    D.arrow(ctx, xl, ay + 94 * s, xfe, ay + 94 * s, { color: "#e0843a", width: 1.6, head: 6 });
    TX(ctx, "合成焦点距離 " + PL.fmt(fe, 1) + " cm", (xl + xfe) / 2, ay + 122 * s, 11, "center", "#e0843a");
    TX(ctx, "1/f = 1/f₁ + 1/f₂（2 枚を近づけた場合）", W - 16 * s, 42 * s, 12, "right");
    label(ctx, 20, 18, "合成焦点距離", PL.fmt(fe, 1) + " cm", c);
  };

  /* 照度反平方：同樣的光落在越遠的面上，面積按 r² 放大，照度按 1/r² 變小 */
  SC["photometry-inverse-square"] = k => {
    const { ctx, W, H, a: r, b: Iv, t, s, c, v: E, cfg } = k;
    const benchY = H * 0.86;
    AP.labRoom(ctx, W, H, benchY, {});
    const bx = W * .08, by = H * .496, br = fr(Iv, cfg.b);
    const X = rr => rr <= 4 ? bx + rr * W * .13 : bx + W * .52 + (rr - 4) / 12 * W * .34, ppm = W * .13;
    // The right part of the ruler is compressed. The 1–3 m ray pyramid stays linear.
    const lineColor=isL()?"rgba(151,95,16,.86)":"rgba(255,207,95,.82)";
    AP.steel(ctx, bx - 3 * s, by + 14 * s, 6 * s, benchY - by - 14 * s, 10);
    AP.bulb(ctx, bx, by, 14 * s, 0.3 + 0.7 * br);
    const y=7, left=W<500?9:Math.max(133,W*.226), width=W-left-10;
    const h=Math.min(66,Math.max(43,H*.193)), main=y+h*.29;
    const u = Math.min(48*s,H*.095,Math.max(11,(by-y-h-22)/1.74)), frame = m => { const x = bx + m * ppm, hh = u * m, ww = hh * 0.38, sk = hh * 0.16; return (qi, qj) => ({ x: x + ww * qj / m, y: by - hh / 2 + hh * qi / m + sk * (qj / m - 0.5) }); };
    // 與 frame() 同一個斜投影：距離 d（m）處、框內比例位置 (p, q) 的點；對 d 是線性的，所以光子走直線
    const cone = (d, p, q) => ({ x: bx + d * ppm + 0.38 * u * d * q, y: by + u * d * (p - 0.5) + 0.16 * u * d * (q - 0.5) });
    [1, 2, 3].forEach(m => {
      const P = frame(m), a = (0.12 + 0.55 * br) / (m * m);
      for (let i = 0; i < m; i++) for (let j = 0; j < m; j++) AP.poly(ctx, [P(i, j), P(i, j + 1), P(i + 1, j + 1), P(i + 1, j)], `rgba(255,236,150,${a.toFixed(3)})`, lineColor);
      D.line(ctx,P(m,.5*m).x,P(m,.5*m).y,P(m,.5*m).x,benchY,PL.theme.pale(.38),2);
      TX(ctx, (m*m)+" マス",P(m,.5*m).x,by-u*m*.57-7, 11, "center", PL.col("text-dim"));
    });
    const P3 = frame(3);
    ctx.save(); ctx.strokeStyle = lineColor; ctx.lineWidth = 1; [P3(0, 0), P3(0, 3), P3(3, 0), P3(3, 3)].forEach(q => { ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(q.x, q.y); ctx.stroke(); }); ctx.restore();
    /*
     * 光子：燈泡每秒射出的光子數 ∝ 光源強度 I，方向在照向三個框的角錐內均勻分布。
     * 同一批光子先穿過 1 m 處的 1 格，到 2 m 攤在 4 格、3 m 攤在 9 格上——
     * 每一格分到的光點數 ∝ 1/r²，這就是照度反平方的來源（光沒有變少，只是攤開了）。
     */
    const rate = 160 * Iv / 2400, vph = 1.3, dmax = 3.5, life = dmax / vph;
    const hash = (n, kk) => { const q = Math.sin(n * 12.9898 + kk * 78.233) * 43758.5453; return q - Math.floor(q); };
    ctx.save(); ctx.fillStyle = isL() ? "#d98a00" : "#fff4c2";
    for (let n = Math.max(0, Math.ceil((t - life) * rate)); n <= Math.floor(t * rate); n++) {
      const d = vph * (t - n / rate);
      if (d <= 0.05 || d > dmax) continue;
      const p = cone(d, hash(n, 1), hash(n, 2));
      ctx.globalAlpha = d > 3.1 ? clamp((dmax - d) / 0.4, 0, 1) : 1;
      ctx.beginPath(); ctx.arc(p.x, p.y, 1.9 * s, 0, PL.TAU); ctx.fill();
    }
    ctx.restore();
    const mx = X(clamp(r, 0.5, 16));
    // 把手抓照度計本體：沿光具座前後推，看讀數跟距離平方成反比
    stOf(k).photo = { bx, W, X4: X(4) };
    gripOf(k, 0).place(mx, by);
    D.line(ctx,bx,by,mx,by,isL()?"#996000":"#f7ce55",1.7,[6,4]);
    ctx.fillStyle = "rgb(40,44,52)"; AP.rrPath(ctx, mx - 8 * s, by - 20 * s, 16 * s, 40 * s, 3 * s); ctx.fill();
    ctx.fillStyle = "rgb(236,240,246)"; ctx.beginPath(); ctx.arc(mx - 8 * s, by, 7 * s, Math.PI / 2, Math.PI * 1.5); ctx.fill();
    AP.steel(ctx, mx - 2 * s, by + 20 * s, 4 * s, benchY - by - 20 * s, 10);
    const displayW=Math.max(87,119*s), displayH=Math.max(21,29*s);
    const displayX=Math.min(mx+14*s,W-displayW-10),displayY=benchY-displayH-3;
    AP.cable(ctx,[{x:mx+8*s,y:by+10*s},{x:displayX+displayW*.5,y:displayY+2}],"rgb(40,44,52)",2*s,4);
    AP.lcd(ctx,displayX,displayY,displayW,displayH,PL.fmt(E,E<10?2:0)+" lx",{
      color:"rgb(255,220,110)",align:"center"});
    const axisY=benchY+(H-benchY)*.58,axisInk=PL.col("text");
    AP.infoCard(ctx, .024*W, benchY+1, W*.968, H-benchY-3);
    [0,1,2,3,4,8,12,16].forEach(m=>{
      const x=X(m);
      D.line(ctx,x,benchY+2,x,benchY+Math.min(7,H*.022),axisInk,1.5);
      D.text(ctx,m+(m===16?" m":""),m===16?Math.min(x,W-22):x,axisY,{color:axisInk,size:11,align:"center",baseline:"middle",halo:false});
    });
    D.text(ctx,"//",X(4)+W*.055,axisY,{size:12,weight:"700",align:"center",baseline:"middle",color:PL.col("text"),halo:false});
    AP.infoCard(ctx,left,y,width,h);
    D.text(ctx,"E = I / r²（光源 "+PL.fmt(Iv,0)+" cd）",left+9,main,{
      size:12.5,weight:"700",color:PL.col("text"),baseline:"middle",maxWidth:width*.54-13,halo:false});
    D.text(ctx,"照度計は r = "+PL.fmt(r,1)+" m",left+width-9,main,{
      size:12,weight:"700",align:"right",color:c,baseline:"middle",maxWidth:width*.46-13,halo:false});
    const note=width<355?"距離 ×2 → 面積 ×4 → 照度 ÷4":"距離 ×2 → 光が 4 倍の面積に広がる → 照度 ÷4";
    D.text(ctx,note,left+width/2,y+h*.738,{
      size:12,align:"center",baseline:"middle",color:PL.col("text"),maxWidth:width-14,halo:false});
    label(ctx, 20, 18, "照度 E", PL.fmt(E, E < 10 ? 2 : 1) + " lx", c);
  };

  /* 分光計量折射率：光對稱穿過稜鏡時偏向角最小；由頂角 A 與最小偏向角 Dₘ 算 n */
  SC["prism-spectrometer"] = k => {
    const { ctx, W, H, a: A, b: Dm, t, s, c, v: n } = k;
    AP.deskTop(ctx, 0, 0, W, H);
    const cx = W * .415, cy = H * 0.56, Rt = Math.min(H*.4,170*s), ra = A * Math.PI / 180, rd = Dm * Math.PI / 180;
    ctx.fillStyle = "rgb(58,62,70)"; ctx.beginPath(); ctx.arc(cx, cy, Rt, 0, PL.TAU); ctx.fill();
    ctx.strokeStyle = "rgb(200,206,214)"; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(cx, cy, Rt - 4 * s, 0, PL.TAU); ctx.stroke();
    noteC(ctx, "rgb(58,62,70)", cx - Rt * 0.7, cy - Rt * 0.7, Rt * 1.4, Rt * 1.4);
    for (let d = 0; d < 360; d += 5) { const a = d * Math.PI / 180, r1 = Rt - (d % 30 ? 10 : 18) * s; ctx.strokeStyle = "rgba(230,236,244,0.7)"; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1); ctx.lineTo(cx + Math.cos(a) * (Rt - 5 * s), cy + Math.sin(a) * (Rt - 5 * s)); ctx.stroke(); }
    const Lp = 120 * s, P0 = { x: cx, y: cy - Lp * 0.55 }, B1 = { x: P0.x - Lp * Math.sin(ra / 2), y: P0.y + Lp * Math.cos(ra / 2) }, B2 = { x: P0.x + Lp * Math.sin(ra / 2), y: B1.y };
    const yi = P0.y + (B1.y - P0.y) * 0.55, fx = y => P0.x - (y - P0.y) * Math.tan(ra / 2), pin = { x: fx(yi), y: yi }, pout = { x: 2 * cx - pin.x, y: yi };
    const din = { x: Math.cos(rd / 2), y: -Math.sin(rd / 2) }, dout = { x: Math.cos(rd / 2), y: Math.sin(rd / 2) }, Lr = Rt * 1.25;
    const src = { x: pin.x - din.x * Lr, y: pin.y - din.y * Lr };
    ctx.save(); ctx.lineWidth = 3 * s; ctx.strokeStyle="#ffd766"; ctx.shadowColor = "rgba(255,250,220,0.8)"; ctx.shadowBlur = 6;
    ctx.beginPath(); ctx.moveTo(src.x, src.y); ctx.lineTo(pin.x, pin.y); ctx.lineTo(pout.x, pout.y); ctx.stroke(); ctx.restore();
    AP.prismGlass(ctx,P0,B1,B2);
    const col="#ffd766", R=Rt*.75;
    const p=[pin.x,pin.y],q=[pout.x,pout.y],v=150*s,gap=24*s;
    const end=[q[0]+dout.x*R,q[1]+dout.y*R];
    D.line(ctx,...q,...end,col,2);
    const offset=t*v-Lr;
    PL.motion.flow(ctx,[[src.x,src.y],p],t*v,{gap,color:col,front:true});
    PL.motion.flow(ctx,[p,q],offset/n,{gap:gap/n,color:col,front:true});
    PL.motion.flow(ctx,[q,end],offset-n*(q[0]-p[0]),{gap,color:col,front:true});
    const tube = (p, d, len, lab) => { const ang = Math.atan2(d.y, d.x); ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(ang); AP.steel(ctx, 0, -9 * s, len, 18 * s, 8); AP.brass(ctx, len - 8 * s, -11 * s, 10 * s, 22 * s); ctx.restore(); TX(ctx, lab, p.x + d.x * len * 0.5, p.y + d.y * len * 0.5 - 18 * s, 10.5, "center"); };
    tube({ x: pin.x - din.x * Rt * 1.28, y: pin.y - din.y * Rt * 1.28 }, din, Rt * 0.55, "コリメーター");
    tube({ x: pout.x + dout.x * Rt * 0.75, y: pout.y + dout.y * Rt * 0.75 }, dout, Rt * 0.6, "望遠鏡");
    // 把手抓望遠鏡的目鏡端：繞稜鏡轉動望遠鏡，對準出射光的位置就是量到的最小偏向角
    stOf(k).prism = { x: pout.x, y: pout.y };
    gripOf(k, 0).place(pout.x + dout.x * Rt * 1.27, pout.y + dout.y * Rt * 1.27);
    ctx.save(); ctx.setLineDash([5, 5]); ctx.strokeStyle = "rgba(255,255,255,0.5)"; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(pin.x, pin.y); ctx.lineTo(pin.x + din.x * Lr * 0.8, pin.y + din.y * Lr * 0.8); ctx.stroke(); ctx.restore();
    const X0 = (pin.x + pout.x) / 2, vy = yi - (X0 - pin.x) * Math.tan(rd / 2), rr = Rt * 0.75;
    D.line(ctx,X0,vy,pout.x,pout.y,PL.theme.pale(.7),1,[4,4]);
    ctx.strokeStyle = "#ffcf5a"; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(X0, vy, rr * 0.5, -rd / 2, rd / 2); ctx.stroke();
    D.text(ctx, "Dₘ = " + PL.fmt(Dm, 0) + "°", X0 + rr * 0.54, vy + 4, { color: "#ffcf5a", size: 11.5, weight: "700" });
    ctx.strokeStyle = "#8fd0ff"; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(P0.x, P0.y, 22 * s, Math.PI / 2 - ra / 2, Math.PI / 2 + ra / 2); ctx.stroke();
    TX(ctx, "A = " + PL.fmt(A, 0) + "°", P0.x, P0.y - 10 * s, 11, "center", "#1c7fc0");
    TX(ctx, "n = sin[(A + Dₘ)/2] ÷ sin(A/2)", W - 16 * s, 42 * s, 12, "right");
    TX(ctx,"入射角 "+PL.fmt((A+Dm)/2,1)+"°",W-16*s,42*s+20,11,"right");
    TX(ctx,"n = "+PL.fmt(n,3),W-16*s,42*s+42,12,"right","#efbc49");
    label(ctx, 20, 18, "屈折率 n", PL.fmt(n, 3), c);
  };

  /* 分壓器：可變電阻接在電源兩端，滑片與接地端之間取出的電壓 = Vᵢₙ × R₂/(R₁+R₂) */
  SC["voltage-divider"] = k => {
    const { ctx, W, H, a: Vin, b: q, t, s, c, v: Vo, cfg } = k;
    const benchY = H * 0.8;
    AP.labRoom(ctx, W, H, benchY, {});
    const ps = AP.powerSupply(ctx, 20 * s, benchY - 74 * s, 140 * s, 72 * s, PL.fmt(Vin, 1) + " V", { label: "電源 Vᵢₙ", knob: fr(Vin, cfg.a) });
    const rx = W * 0.44, rw = 250 * s, rh = AP.rheostat(ctx, rx, benchY, rw, q), p = rh.posts;
    const dl = AP.dial(ctx, W * 0.8, benchY - 150 * s, 48 * s, Vo / 24, { max: 24, unit: "V", majors: 4 });
    AP.cable(ctx, [ps.red, { x: ps.red.x, y: benchY + 16 * s }, { x: p.tubeR.x, y: benchY + 16 * s }, p.tubeR], "rgb(186,54,48)", 2.6 * s, 3);
    AP.cable(ctx, [ps.black, { x: ps.black.x, y: benchY + 28 * s }, { x: p.tubeL.x - 20 * s, y: benchY + 28 * s }, p.tubeL], "rgb(40,44,52)", 2.6 * s, 3);
    AP.cable(ctx, [p.rodR, { x: dl.red.x, y: p.rodR.y - 30 * s }, dl.red], "rgb(186,54,48)", 2.4 * s, 4);
    AP.cable(ctx, [p.tubeL, { x: p.tubeL.x - 14 * s, y: benchY - 92 * s }, { x: dl.black.x, y: benchY - 92 * s }, dl.black], "rgb(40,44,52)", 2.4 * s, 4);
    const bxl = W * 0.8, byl = benchY - 40 * s;
    AP.cable(ctx, [dl.red, { x: dl.red.x, y: byl + 16 * s }, { x: bxl + 8 * s, y: byl + 16 * s }], "rgb(186,54,48)", 2 * s, 2); AP.cable(ctx, [{ x: dl.black.x, y: benchY - 92 * s }, { x: bxl - 8 * s, y: byl + 16 * s }], "rgb(40,44,52)", 2 * s, 2);
    AP.bulb(ctx, bxl, byl, 14 * s, clamp(Vo / 12, 0, 1));
    TX(ctx, "豆電球を出力につなぐ", bxl, byl + 36 * s, 10, "center", PL.col("text-dim"), 0);
    /*
     * 電荷流動（傳統電流方向），光點速率 ∝ 電流：
     *  · 主迴路：電源 + → 電阻線右端 → 整段電阻線 → 左端 → 電源 −，電流 ∝ Vᵢₙ（總電阻固定）
     *  · 輸出支路：滑片 → 金屬桿 → 小燈泡 → 回到電阻線左端，電流 ∝ Vₒᵤₜ（燈泡電阻固定）
     * 伏特計內阻極大，幾乎沒有電流流過，所以光點走燈泡那條路。
     * 滑片往左推，輸出支路的光點就慢下來、燈泡變暗。
     */
    const tubeY = benchY - 16, rodY = benchY - 34, jy = benchY - 92 * s, vI = 7 * s;
    const fo = { gap: 20 * s, r: 2.3 * s, glow: 4 };
    PL.motion.flow(ctx, [ps.red, { x: ps.red.x, y: benchY + 16 * s }, { x: p.tubeR.x, y: benchY + 16 * s }, p.tubeR, { x: p.tubeR.x, y: tubeY }, { x: p.tubeL.x, y: tubeY }, p.tubeL, { x: p.tubeL.x - 20 * s, y: benchY + 28 * s }, { x: ps.black.x, y: benchY + 28 * s }, ps.black], t * vI * Vin, fo);
    if (Vo > 0.05) PL.motion.flow(ctx, [{ x: rh.slider.x, y: tubeY }, { x: rh.slider.x, y: rodY }, p.rodR, { x: dl.red.x, y: p.rodR.y - 30 * s }, dl.red, { x: dl.red.x, y: byl + 16 * s }, { x: bxl + 8 * s, y: byl + 16 * s }, { x: bxl - 8 * s, y: byl + 16 * s }, { x: dl.black.x, y: jy }, { x: p.tubeL.x - 14 * s, y: jy }, p.tubeL], t * vI * Vo, fo);
    // 把手：可變電阻的滑片（R₂ 佔的比例），以及電源旋鈕（Vᵢₙ）
    const kn = knobAt(20 * s, benchY - 74 * s, 140 * s, 72 * s);
    stOf(k).div = { x0: rx - rw / 2 + 6, w: rw - 12, kn };
    gripOf(k, 0).place(rh.slider.x, rodY - 18);
    const kt = knobTip(kn, fr(Vin, cfg.a)); gripOf(k, 1).place(kt.x, kt.y);
    // 以相同長度比例標示滑片兩側電阻和分到的電壓，負載近似為高阻抗。
    const ya = H * .357, xs = rh.slider.x;
    D.line(ctx, xs, ya + 20, xs, rodY - 2, PL.col("text-dim"), 1.4, [3, 4]);
    const full = W * .456, x0 = rx - .5 * full, x1 = x0 + q * full;
    D.rect(ctx, x0, ya - 5, full, 10, { fill: "#c7593b", r: 4 });
    D.rect(ctx, x0, ya - 5, q * full, 10, { fill: "#387ace", r: 4 });
    D.line(ctx, x1, ya - 10, x1, ya + 10, PL.col("text"), 2);
    D.line(ctx, x1, ya + 10, xs, ya + 20, PL.col("text-dim"), 1.5);
    for (const [x, name, value, ratio, tint] of [[x0, "R₂", Vo, q, PL.col("accent-2")], [x0 + full * .61, "R₁", Vin - Vo, 1 - q, PL.col("danger")]]) {
      TX(ctx, name + "   " + PL.fmt(ratio * 100, 0) + "%", x, ya - 15, 11, "left", tint);
      TX(ctx, PL.fmt(value, 2) + " V", x, ya + 29, 11, "left", tint);
    }
    TX(ctx, "Vₒᵤₜ = Vᵢₙ × R₂/(R₁+R₂) = " + PL.fmt(Vo, 2) + " V", W - 16 * s, 42 * s, 12, "right");
    TX(ctx, "負荷への分流を無視", W - 16 * s, 42 * s + 20, 10.5, "right", PL.col("text-dim"), 0);
    label(ctx, 20, 18, "出力電圧 Vₒᵤₜ", PL.fmt(Vo, 2) + " V", c);
  };

  /* RC 延時電路：電容經電阻慢慢充電，電壓超過 6 V 時 LED 亮起 */
  SC["rc-timer"] = k => {
    const { ctx, W, H, a: tm, b: tau, t, s, c, v: Vc } = k;
    const benchY = H * 0.86;
    AP.labRoom(ctx, W, H, benchY, {});
    const bx = 20 * s, bw = W * 0.44, by = benchY - 170 * s, bh = 160 * s;
    ctx.fillStyle = "rgb(246,246,240)"; AP.rrPath(ctx, bx, by, bw, bh, 6 * s); ctx.fill(); noteC(ctx, "rgb(246,246,240)", bx, by, bw, bh);
    ctx.fillStyle = "rgba(120,120,110,0.45)"; for (let yy = by + 12 * s; yy < by + bh - 6 * s; yy += 9 * s) for (let xx = bx + 10 * s; xx < bx + bw - 6 * s; xx += 9 * s) ctx.fillRect(xx, yy, 2 * s, 2 * s);
    const on = Vc >= 6, T = by + 38 * s, B = by + bh - 30 * s, x1 = bx + 40 * s, x2 = bx + bw * 0.5, x3 = bx + bw - 40 * s;
    AP.wire(ctx, [{ x: x1, y: T + 32 * s }, { x: x1, y: T }, { x: x3, y: T }, { x: x3, y: (T + B) / 2 - 12 * s }], "#b33e38", 2.4 * s);
    AP.wire(ctx, [{ x: x3, y: (T + B) / 2 + 12 * s }, { x: x3, y: B }, { x: x1, y: B }, { x: x1, y: B - 32 * s }], "#3e4751", 2.4 * s);
    ctx.save(); ctx.translate(x1, (T + B) / 2); ctx.rotate(Math.PI / 2); AP.battery(ctx, -26 * s, -16 * s, 52 * s, 32 * s); ctx.restore();
    AP.resistorBox(ctx, x2, T, 50 * s, null, false);
    ctx.fillStyle = "rgb(40,60,120)"; AP.rrPath(ctx, x3 - 12 * s, (T + B) / 2 - 22 * s, 24 * s, 44 * s, 6 * s); ctx.fill(); ctx.fillStyle = "rgb(200,206,214)"; ctx.fillRect(x3 - 12 * s, (T + B) / 2 - 22 * s, 24 * s, 5 * s);
    const ledX = bx + bw * .69, ledY = by - 58 * s;
    // LED 是電壓偵測器的輸出，而非直接串入充電迴路中的壓降。
    D.rect(ctx, ledX - 19 * s, ledY - 21 * s, 38 * s, 41 * s, { fill: "#535d72", stroke: "#252f40", r: 3 });
    ctx.save(); ctx.translate(ledX - x2, ledY - B); if (on) { ctx.shadowColor = "rgba(255,70,50,0.95)"; ctx.shadowBlur = 16; } ctx.fillStyle = on ? "rgb(255,80,60)" : "rgb(120,40,36)"; ctx.beginPath(); ctx.arc(x2, B, 8 * s, Math.PI, 0); ctx.lineTo(x2 + 8 * s, B + 6 * s); ctx.lineTo(x2 - 8 * s, B + 6 * s); ctx.closePath(); ctx.fill(); ctx.restore();
    /*
     * 充電電流：光點走過的距離 ∝ 已經流過的電荷 Q = C·Vc，所以光點速率 ∝ 電流 I = (9 − Vc)/R。
     * 一接通時電流最大、光點衝得最快；電容越滿，光點越慢，最後幾乎停住（I → 0）。
     * 上面的光點流進電容上板，下面同樣多的電荷離開下板——兩板帶等量異號電荷。
     */
    const my = (T + B) / 2, sQ = Vc * 40 * s, fo = { gap: 18 * s, r: 2.3 * s, glow: 4 };
    PL.motion.flow(ctx, [[x1, my - 26 * s], [x1, T], [x3, T], [x3, my - 22 * s]], sQ, fo);
    PL.motion.flow(ctx, [[x3, my + 22 * s], [x3, B], [x1, B], [x1, my + 26 * s]], sQ, fo);
    TX(ctx, "9 V", x1 + 28 * s, my + 4, 11, "left");
    TX(ctx, "R", x2, T - Math.max(10, 15 * s), 10.5, "center");
    TX(ctx, "C", x3 + 20 * s, my + 4, 10.5, "left");
    const dlX = bx + bw * .336, dlY = by - 56 * s;
    const dl = AP.dial(ctx, dlX, dlY, 38 * s, Vc / 9, { max: 9, unit: "V", majors: 3 });
    TX(ctx, "コンデンサーの電圧", dlX, by - 104 * s, 10.5, "center");
    TX(ctx, on ? "LED がついた！" : "LED", ledX, by - 100 * s, 10.5, "center", on ? PL.col("danger") : PL.col("text-dim"));
    const red = { x: ledX - 10 * s, y: ledY + 17 * s }, black = { x: ledX + 10 * s, y: ledY + 17 * s };
    for (const [a, b, node, col] of [[dl.red, red, { x: x3, y: T }, "#c1473b"], [dl.black, black, { x: x3, y: B }, "#37415a"]]) {
      const positive = a === dl.red, h = by - (positive ? 24 : 10) * s;
      AP.wire(ctx, [a, { x: a.x, y: h }, { x: b.x, y: h }, b], col, 1.8);
      AP.wire(ctx, [{ x: b.x, y: h }, { x: positive ? x3 : bx + bw + 5 * s, y: h }, { x: positive ? x3 : bx + bw + 5 * s, y: node.y }, node], col, 1.8);
      AP.brassDisc(ctx, b.x, b.y, 2.2); AP.brassDisc(ctx, node.x, node.y, 2.8);
    }
    const lw = Math.min(W * 0.46, 380 * s), lh = Math.min(H * 0.62, 270 * s), scr = AP.laptop(ctx, W - lw - 16 * s, benchY - lh - 2, lw, lh);
    const gx0 = scr.x + 28 * s, gx1 = scr.x + scr.w - 12 * s, gy0 = scr.y + 24 * s, gy1 = scr.y + scr.h - 22 * s, X = u => gx0 + u / 10 * (gx1 - gx0), Y = v => gy1 - v / 9 * (gy1 - gy0);
    ctx.save(); ctx.strokeStyle = "rgba(190,205,225,0.5)"; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(gx0, gy0 - 4); ctx.lineTo(gx0, gy1); ctx.lineTo(gx1, gy1); ctx.stroke();
    ctx.setLineDash([4, 4]); ctx.strokeStyle = "rgba(255,120,100,0.6)"; ctx.beginPath(); ctx.moveTo(gx0, Y(6)); ctx.lineTo(gx1, Y(6)); ctx.stroke();
    ctx.strokeStyle = "rgba(190,205,225,0.3)"; for (let n = 1; n * tau <= 10; n++) { ctx.beginPath(); ctx.moveTo(X(n * tau), gy0); ctx.lineTo(X(n * tau), gy1); ctx.stroke(); } ctx.setLineDash([]);
    ctx.strokeStyle = "rgb(110,226,255)"; ctx.lineWidth = 2.2; ctx.beginPath(); for (let i = 0; i <= 100; i++) { const u = i / 10; i ? ctx.lineTo(X(u), Y(9 * (1 - Math.exp(-u / tau)))) : ctx.moveTo(X(u), Y(0)); } ctx.stroke();
    ctx.fillStyle = "rgb(255,220,110)"; ctx.beginPath(); ctx.arc(X(tm), Y(Vc), 5, 0, PL.TAU); ctx.fill(); ctx.restore();
    // 把手：資料擷取畫面上的時間游標，拖到哪一刻就看那一刻的電路狀態
    stOf(k).rc = { gx0, gx1 };
    gripOf(k, 0).place(X(tm), Y(Vc));
    D.text(ctx, "Vc（V）", scr.x + 8 * s, scr.y + 16 * s, { color: "rgba(210,220,236,0.9)", size: 10 });
    D.text(ctx, "6 V", gx1, Y(6) - 5, { color: "rgba(255,150,130,0.9)", size: 9.5, align: "right" });
    D.text(ctx, "t = " + PL.fmt(tm, 1) + " s（点線の間隔は τ）", gx1, gy1 + Math.max(12, 16 * s), { color: "rgba(210,220,236,0.9)", size: 9.5, align: "right" });
    const ton = -tau * Math.log(1 - 6 / 9);
    D.line(ctx, X(ton), gy1, X(ton), Y(6), "#ff9475", 1.5, [3, 4]);
    D.ring(ctx, X(ton), Y(6), 4.5, "#ff9475", 1.8);
    TX(ctx, "LED が光る境目 6 V", W - 16 * s, 42 * s, 11.5, "right");
    TX(ctx, "t = RC ln(3) = " + PL.fmt(ton, 2) + " s", W - 16 * s, 42 * s + 20, 11, "right", PL.col("warn"));
    label(ctx, 20, 18, "コンデンサーの電圧", PL.fmt(Vc, 2) + " V", c);
  };

  /* 電鍍銅：硫酸銅溶液中，銅離子往負極移動，在鑰匙上鍍出一層銅；析出量 ∝ 電量 It */
  SC["electrolysis"] = k => {
    const { ctx, W, H, a: I, b: tt, t, s, c, v: m, cfg } = k;
    const benchY = H * 0.86;
    AP.labRoom(ctx, W, H, benchY, {});
    const bx = W * 0.36, bw = 220 * s, bh = 170 * s, top = benchY - bh, wy = top + 28 * s, cov = clamp(Math.sqrt(m / 4700), 0, 1);
    AP.beaker(ctx, bx, benchY, bw, bh, 0.84, "#3a8fd8");
    // 絕緣橫梁分別吊住陽極和陰極，不把銅片與鑰匙短接。
    D.rect(ctx, bx - bw / 2 - 20 * s, top - 16 * s, bw + 40 * s, 7 * s, { fill: "#c1a67b", stroke: "#8b714e", r: 3 });
    for (const d of [-1, 1]) AP.steel(ctx, bx + d * (bw / 2 + 12 * s) - 2 * s, top - 9 * s, 4 * s, bh + 9 * s, -5);
    const ax = bx - bw * 0.28, cx = bx + bw * 0.28, pw = (16 - 8 * cov) * s;
    ctx.fillStyle = "rgb(200,120,70)"; ctx.fillRect(ax - pw / 2, top - 10 * s, pw, bh - 30 * s); ctx.strokeStyle = "rgba(90,50,20,0.6)"; ctx.lineWidth = 1; ctx.strokeRect(ax - pw / 2, top - 10 * s, pw, bh - 30 * s);
    D.line(ctx, cx, top - 10 * s, cx, top + 40 * s, "#a87b3a", 3 * s);
    const kc = "rgb(" + Math.round(196 + (204 - 196) * cov) + "," + Math.round(200 - 80 * cov) + "," + Math.round(206 - 136 * cov) + ")";
    ctx.save(); ctx.translate(cx, top + 70 * s); ctx.fillStyle = kc; ctx.beginPath(); ctx.arc(0, -18 * s, 16 * s, 0, PL.TAU); ctx.arc(0, -18 * s, 6 * s, 0, PL.TAU, true); ctx.fill("evenodd");
    ctx.fillRect(-4 * s, -4 * s, 8 * s, 58 * s); ctx.fillRect(4 * s, 30 * s, 8 * s, 6 * s); ctx.fillRect(4 * s, 42 * s, 10 * s, 6 * s); ctx.restore();
    const ps = AP.powerSupply(ctx, W * 0.7, benchY - 74 * s, 150 * s, 72 * s, PL.fmt(I, 1) + " A", { label: "直流電源", knob: fr(I, cfg.a) });
    AP.cable(ctx, [ps.red, { x: W - 26 * s, y: ps.red.y + 12 * s }, { x: W - 26 * s, y: top - 60 * s }, { x: ax, y: top - 60 * s }, { x: ax, y: top - 10 * s }], "rgb(186,54,48)", 2.6 * s, 4);
    AP.cable(ctx, [ps.black, { x: W - 43 * s, y: ps.black.y }, { x: W - 43 * s, y: top - 40 * s }, { x: cx, y: top - 40 * s }, { x: cx, y: top - 12 * s }], "rgb(40,44,52)", 2.6 * s, 4);
    AP.flowDots(ctx, [{ x: ax + 10 * s, y: wy + 40 * s }, { x: cx - 18 * s, y: wy + 40 * s }], t, 10 + 10 * I, { color: "rgba(40,110,220,0.95)", gap: 22 * s, r: 3 * s, glow: false });
    AP.flowDots(ctx, [{ x: ax + 10 * s, y: wy + 90 * s }, { x: cx - 18 * s, y: wy + 90 * s }], t + 0.4, 10 + 10 * I, { color: "rgba(40,110,220,0.95)", gap: 22 * s, r: 3 * s, glow: false });
    TX(ctx, "Cu²⁺ →", bx, wy + 30 * s, 10.5, "center", "#1f5fb0");
    TX(ctx, "正極：銅板（うすくなる）", ax, top - 111 * s, 10.5, "center", "#d0553a");
    TX(ctx, "負極：かぎ（銅でめっきされる）", cx + 30 * s, top - 81 * s, 10.5, "center");
    const gx = W * .588, gy = H * .463;
    const digits = m < 1 ? 2 : 1;
    TX(ctx, "Cu → Cu²⁺ + 2e⁻", gx, gy, 11, "left", PL.col("warn"));
    TX(ctx, "−" + PL.fmt(m, digits) + " mg", gx, gy + 18, 11, "left", PL.col("text-dim"));
    TX(ctx, "Cu²⁺ + 2e⁻ → Cu", gx, gy + 42, 11, "left", PL.col("accent-2"));
    TX(ctx, "+" + PL.fmt(m, digits) + " mg", gx, gy + 60, 11, "left", PL.col("text-dim"));
    AP.lcd(ctx, W * 0.54, benchY - 32 * s, 100 * s, 24 * s, "t = " + PL.fmt(tt, 0) + " s", { color: "rgb(130,240,170)" });
    const kn = knobAt(W * 0.7, benchY - 74 * s, 150 * s, 72 * s), kt = knobTip(kn, fr(I, cfg.a));
    stOf(k).elI = (x, y) => lp(cfg.a, knobFrac(kn, x, y)); gripOf(k, 0).place(kt.x, kt.y); gripOf(k, 1).place(W * 0.54 + 104 * s, benchY - 20 * s);
    TX(ctx, "電気量 Q = It = " + PL.fmt(I * tt, 0) + " C", W - 16 * s, 42 * s, 12, "right");
    TX(ctx, "m = QM / (2F)，M = 63.5 g/mol", W - 16 * s, 62 * s, 10.5, "right", PL.col("text-dim"), 0);
    label(ctx, 20, 18, "析出した銅の質量", PL.fmt(m, 1) + " mg", c);
  };

  /* 正切電流計：線圈立在南北方向，中心放羅盤；通電後線圈磁場（東西向）和地磁合成，磁針偏轉 θ */
  SC["tangent-galvanometer"] = k => {
    const { ctx, W, H, a: I, b: r, t, s, c, v: th, cfg } = k;
    const benchY = H * 0.88;
    AP.labRoom(ctx, W, H, benchY, {});
    const cx = W * 0.29, Rc = (56 + 100 * fr(r, cfg.b)) * s, cy = benchY - 30 * s - Rc, ra = th * Math.PI / 180;
    /*
     * 磁針有轉動慣量：電流一改變，合磁場方向立刻變，但磁針會擺過頭、來回晃幾下才停在 θ。
     * 磁針只畫顯示角 rd；讀數與向量圖仍用 tan θ = B線圈/B地磁 的平衡值。
     */
    const rdN = follow(k, "needle", ra, { omega: 4.2, zeta: 0.16 });
    k.cv.state = { rdN };
    AP.steel(ctx, cx - 50 * s, benchY - 10 * s, 100 * s, 10 * s, -8); AP.steel(ctx, cx - 5 * s, cy + Rc, 10 * s, benchY - cy - Rc - 10 * s, 10);
    AP.steel(ctx, cx - 4 * s, cy, 8 * s, Rc, 8);
    D.line(ctx, cx - 82 * s, cy, cx + 82 * s, cy, PL.theme.pale(.36), 1, [3, 4]);
    if (I > 0) D.arrow(ctx, cx + 54 * s, cy, cx + (64 + 54 * fr(I, cfg.a)) * s, cy, { color: "#d07926", width: 2.5, head: 7 });
    AP.ringCoil(ctx, cx, cy, Rc * 0.32, Rc, { part: "back", turns: 5, depth: 10 * s, w: 3 * s });
    ctx.fillStyle = "rgb(190,160,110)"; ctx.fillRect(cx - 34 * s, cy - 3 * s, 68 * s, 6 * s);
    ctx.fillStyle = "rgb(248,248,244)"; ctx.beginPath(); ctx.ellipse(cx, cy - 4 * s, 26 * s, 10 * s, 0, 0, PL.TAU); ctx.fill(); ctx.strokeStyle = "rgb(190,150,70)"; ctx.lineWidth = 2; ctx.stroke();
    const nx = Math.sin(rdN) * 22 * s, ny = -Math.cos(rdN) * 8 * s;
    ctx.lineWidth = 3 * s; ctx.strokeStyle = "rgb(214,52,44)"; ctx.beginPath(); ctx.moveTo(cx, cy - 4 * s); ctx.lineTo(cx + nx, cy - 4 * s + ny); ctx.stroke();
    ctx.strokeStyle = "rgb(52,98,178)"; ctx.beginPath(); ctx.moveTo(cx, cy - 4 * s); ctx.lineTo(cx - nx, cy - 4 * s - ny); ctx.stroke();
    AP.ringCoil(ctx, cx, cy, Rc * 0.32, Rc, { part: "front", turns: 5, depth: 10 * s, w: 3 * s });
    const ps = AP.powerSupply(ctx, W * 0.56, benchY - 70 * s, 140 * s, 68 * s, PL.fmt(I, 2) + " A", { label: "電流", knob: fr(I, cfg.a) });
    AP.cable(ctx, [{ x: cx - 12 * s, y: benchY - 12 * s }, { x: cx + 40 * s, y: benchY - 3 * s }, { x: ps.red.x, y: benchY - 3 * s }, ps.red], "rgb(186,54,48)", 2.4 * s, 2);
    AP.cable(ctx, [{ x: cx + 12 * s, y: benchY - 12 * s }, { x: cx + 50 * s, y: benchY - 6 * s }, { x: ps.black.x, y: benchY - 6 * s }, ps.black], "rgb(40,44,52)", 2.4 * s, 2);
    // 電流光點：速率 ∝ I，從電源 + 極沿導線進線圈、繞線圈前半圈，再回到 − 極；I = 0 時沒有電流就不畫
    if (I > 0.004) {
      const sI = t * 160 * s * I, fo = { gap: 18 * s, r: 2.2 * s, glow: 4 };
      PL.motion.flow(ctx, [ps.red, { x: ps.red.x, y: benchY - 3 * s }, { x: cx + 40 * s, y: benchY - 3 * s }, { x: cx - 12 * s, y: benchY - 12 * s }], sI, fo);
      PL.motion.flow(ctx, coilFront(cx + 5 * s, cy, Rc * 0.32, Rc, false), sI, fo);
      PL.motion.flow(ctx, [{ x: cx + 12 * s, y: benchY - 12 * s }, { x: cx + 50 * s, y: benchY - 6 * s }, { x: ps.black.x, y: benchY - 6 * s }, ps.black], sI, fo);
    }
    // 把手：電源旋鈕（線圈電流）
    const kn = knobAt(W * 0.56, benchY - 70 * s, 140 * s, 68 * s);
    stOf(k).galv = { kn };
    const kt = knobTip(kn, fr(I, cfg.a)); gripOf(k, 0).place(kt.x, kt.y);
    // Use the SAME scale for both components, including the high-current limit.
    const ix = W * .565, iy = H * .375, ir = 75 * s;
    const bE = 36, bC = Math.tan(ra) * bE, sc = Math.min(2.65 * s, W * .165 / Math.max(bC, 1));
    const ox = W * .78, oy = H * .48, xp = ox + bC * sc, yp = oy - bE * sc;
    const earth = "#229761", coil = "#d07926", total = "#e0473c";
    AP.compass(ctx, ix, iy, ir, -Math.PI / 2 + rdN);
    for (let i = 0; i < 36; i++) {
      const a = i * TAU / 36, r1 = ir * (i % 9 ? .75 : .66);
      D.line(ctx, ix + r1 * Math.cos(a), iy + r1 * Math.sin(a), ix + .79 * ir * Math.cos(a), iy + .79 * ir * Math.sin(a), "#46433c", i % 9 ? 1 : 2);
    }
    D.text(ctx, "N", ix, iy - ir - 5 * s, { color: earth, align: "center", size: 12, weight: "700" });
    if (bC > 0) {
      D.line(ctx, ox, yp, xp, yp, coil, 1.2, [4, 3]);
      D.line(ctx, xp, yp, xp, oy, earth, 1.2, [4, 3]);
      ctx.save(); ctx.strokeStyle = total; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(ox, oy, Math.min(29 * s, sc * 29), -Math.PI / 2, ra - Math.PI / 2); ctx.stroke(); ctx.restore();
    }
    D.arrow(ctx, ox, oy, ox, yp, { color: earth, width: 2.7, head: 7 });
    D.arrow(ctx, ox, oy, xp, oy, { color: coil, width: 2.7, head: 7 });
    D.arrow(ctx, ox, oy, xp, yp, { color: total, width: 2.7, head: 8 });
    TX(ctx, "地磁気 36 μT", W * .83, H * .22, 11, "center", earth);
    TX(ctx, "コイルの磁場 " + PL.fmt(bC, 1) + " μT", W * .835, H * .58, 11, "center", coil);
    TX(ctx, "上から見た図：磁針の振れ " + PL.fmt(th, 1) + "°", ix, H * .624, 11, "center");
    TX(ctx, "コイルの半径 " + PL.fmt(r * 100, 0) + " cm、40 回巻き", cx, cy - Rc - 12 * s, 10.5, "center");
    TX(ctx, "tan θ = Bコイル / B地磁気", W - 16 * s, 42 * s, 12, "right");
    label(ctx, 20, 18, "磁針の振れの角", PL.fmt(th, 1) + "°", c);
  };

  /* 迴旋加速器：兩個 D 形電極放在強磁場中，粒子每半圈被電場加速一次，沿螺旋向外 */
  SC["cyclotron-frequency"] = k => {
    const { ctx, W, H, a: B, b: mr, t, s, c, v: f, cfg } = k;
    const L = isL(), fy = H * 0.94;
    AP.labRoom(ctx, W, H, fy, { bench: "none" });
    const cx = W * .309, cy = H * .55, Rm = Math.min(H * .37, 168 * s), gap = 8 * s;
    const pg = ctx.createRadialGradient(cx - Rm * 0.3, cy - Rm * 0.3, Rm * 0.1, cx, cy, Rm * 1.1);
    pg.addColorStop(0, "rgb(96,104,118)"); pg.addColorStop(1, "rgb(44,48,58)");
    ctx.fillStyle = pg; ctx.beginPath(); ctx.arc(cx, cy, Rm * 1.08, 0, PL.TAU); ctx.fill(); noteC(ctx, "rgb(64,70,82)", cx - Rm * 0.7, cy - Rm * 0.7, Rm * 1.4, Rm * 1.4);
    const nb = Math.round(3 + 5 * fr(B, cfg.a)), stp = Rm * 2 / nb;
    ctx.fillStyle = "rgba(200,210,226,0.35)"; ctx.strokeStyle = "rgba(200,210,226,0.35)"; ctx.lineWidth = 1;
    for (let i = 0; i < nb; i++) for (let j = 0; j < nb; j++) { const x = cx - Rm + stp * (i + 0.5), y = cy - Rm + stp * (j + 0.5); if (Math.hypot(x - cx, y - cy) > Rm) continue; ctx.beginPath(); ctx.arc(x, y, 5 * s, 0, PL.TAU); ctx.stroke(); ctx.beginPath(); ctx.moveTo(x - 3 * s, y - 3 * s); ctx.lineTo(x + 3 * s, y + 3 * s); ctx.moveTo(x + 3 * s, y - 3 * s); ctx.lineTo(x - 3 * s, y + 3 * s); ctx.stroke(); }
    // 正離子、磁場入紙面。每次過縫動能增加相同的量，r² 等差。
    // 半圓的圓心隨 r 改變，選取圓心使前後兩次過縫的位置與切線連續。
    const N = 8, orbits = [];
    let crossing = 0;
    for (let i = 0; i < N; i++) {
      const d = i % 2 ? -1 : 1, r = .89 * Math.sqrt((i + 1) / N);
      const y = crossing - d * r;
      orbits.push({ d, r, y }); crossing = y - d * r;
    }
    const center = .5 * (Math.max(...orbits.map(q => q.y + q.r)) + Math.min(...orbits.map(q => q.y - q.r)));
    for (const q of orbits) q.y -= center;
    const orbit = (i, a) => {
      const { d, y, r } = orbits[i];
      return [cx + Rm * d * r * Math.sin(a), cy + Rm * (y + d * r * Math.cos(a))];
    };
    const wv = Math.min(f / 8, 3) + .6, tot = N * Math.PI, pos = (t * wv * 2) % (tot + 2);
    const kk = Math.min(N - 1, Math.floor(pos / Math.PI)), ph = Math.min(Math.PI, pos - kk * Math.PI);
    const polPlus = Math.cos(Math.min(tot, pos)) >= 0;
    k.cv.state = { pos, kk, ph, polPlus, nb, orbits };
    [[-1, "左"], [1, "右"]].forEach(q => { const g2 = ctx.createLinearGradient(cx + q[0] * Rm, 0, cx, 0); g2.addColorStop(0, "rgba(214,150,90,0.55)"); g2.addColorStop(1, "rgba(240,190,130,0.35)"); ctx.fillStyle = g2; ctx.beginPath(); ctx.arc(cx + q[0] * gap / 2, cy, Rm * 0.94, q[0] < 0 ? Math.PI / 2 : -Math.PI / 2, q[0] < 0 ? Math.PI * 1.5 : Math.PI / 2); ctx.closePath(); ctx.fill(); ctx.strokeStyle = "rgba(255,210,160,0.8)"; ctx.lineWidth = 1.5; ctx.stroke();
      D.text(ctx, ((q[0] < 0) === polPlus ? "+" : "−"), cx + q[0] * Rm * 0.7, cy - Rm * 0.55, { color: "rgb(255,230,190)", size: 20, align: "center", weight: "700" }); });
    ctx.save();
    for (let i = 0; i < N; i++) {
      const { y, d, r } = orbits[i];
      const arc = (a, col, width, dash) => {
        ctx.strokeStyle = col; ctx.lineWidth = width; ctx.setLineDash(dash);
        ctx.beginPath(); ctx.arc(cx, cy + y * Rm, r * Rm, d * Math.PI / 2, d * Math.PI / 2 - a, true); ctx.stroke();
      };
      arc(Math.PI, "rgba(144,236,255,.56)", 1.5, [4, 4]);
      if (i <= kk) arc(i < kk ? Math.PI : ph, "#97ebff", 2.3, []);
    }
    ctx.restore();
    if (pos < tot) {
      const [x, y] = orbit(kk, ph), { d, r } = orbits[kk], pr = (3 + 3 * Math.sqrt(mr)) * s;
      const speed = Math.min(Rm * .28, r * Rm * .56);
      D.arrow(ctx, x, y, x + d * speed * Math.cos(ph), y - d * speed * Math.sin(ph), { color: "#ffe386", width: 2.5, head: 6 });
      D.disc(ctx, x, y, Math.max(4, pr), { fill: "#c7f6ff", glow: "#6edfff", glowSize: 11 });
    } else {
      const [x, y] = orbit(N - 1, Math.PI);
      D.arrow(ctx, x, y, x + Rm * 1.25, y, { color: "#91e5ff", width: 3, head: 9 });
    }
    gripOf(k, 0).place(cx - Rm * 0.72, cy + Rm * 0.72);
    const ps = AP.powerSupply(ctx, W * 0.72, H * 0.2, W * 0.24, 70 * s, PL.fmt(f, 1) + " MHz", { label: "高周波の交流電源", color: "rgb(130,230,255)", knob: fr(f, [0, 0, 230]) });
    AP.cable(ctx, [ps.red, { x: ps.red.x, y: cy - Rm * 1.08 - 8 * s }, { x: cx - Rm * 0.4, y: cy - Rm * 1.08 - 8 * s }, { x: cx - Rm * 0.4, y: cy - Rm * 0.7 }], "rgb(186,54,48)", 2.4 * s, 2);
    AP.cable(ctx, [ps.black, { x: ps.black.x, y: cy - Rm * 1.08 - 16 * s }, { x: cx + Rm * 0.4, y: cy - Rm * 1.08 - 16 * s }, { x: cx + Rm * 0.4, y: cy - Rm * 0.7 }], "rgb(40,44,52)", 2.4 * s, 2);
    const left = W * .58, line = Math.max(17, H * .076), y0 = H * .505;
    TX(ctx, "B ⊗ = " + PL.fmt(B, 1) + " T", left, y0, 11.5, "left");
    TX(ctx, "q = +e    m = " + PL.fmt(mr, 1) + " mₚ", left, y0 + line, 11, "left");
    TX(ctx, "f = qB / (2πm)", left, y0 + 2 * line, 12, "left", PL.col("accent-2"));
    TX(ctx, "T/2 = " + PL.fmt(500 / f, 2) + " ns", left, y0 + 3 * line, 11, "left");
    // 軌跡隨條件自動縮放，外圈標尺重新換算。箭頭顯示瞬時速度方向。
    TX(ctx, "r (10 MeV) = " + PL.fmt(45.7 * Math.sqrt(mr) / B, 1) + " cm", left, y0 + 4 * line, 10.5, "left");
    label(ctx, 20, 18, "サイクロトロン振動数", PL.fmt(f, 2) + " MHz", c);
  };

  /* 互感：推動變阻器讓一次線圈電流變化，二次線圈的檢流計就偏轉；靠得越近（M 越大）偏得越多 */
  SC["mutual-induction"] = k => {
    const { ctx, W, H, a: dI, b: M, t, s, c, v: emf, cfg } = k;
    const benchY = H * 0.86;
    AP.labRoom(ctx, W, H, benchY, {});
    const cy = benchY - 128 * s, x1 = W * 0.26, gp = (14 + 150 * (1 - fr(M, cfg.b))) * s, x2 = x1 + 120 * s + gp;
    AP.ironCore(ctx, x1 - 80 * s, cy - 12 * s, x2 - x1 + 170 * s, 24 * s, 12 * s);
    AP.steel(ctx, x1 - 10 * s, cy + 12 * s, 8 * s, benchY - cy - 12 * s, 10); AP.steel(ctx, x2 + 50 * s, cy + 12 * s, 8 * s, benchY - cy - 12 * s, 10);
    AP.coilWinding(ctx, x1, cy, 90 * s, 30 * s, 9); AP.coilWinding(ctx, x2, cy, 70 * s, 30 * s, 7);
    // 二次線圈沿鐵芯左右推：靠近一次線圈 M 變大（與 gp 的算法互為反函數）
    gripOf(k, 0).place(x2, cy); stOf(k).miM = x => lp(cfg.b, 1 - ((x - x1 - 120 * s) / s - 14) / 150);
    // Constant |ΔI/Δt| calls for ramps. Positive current enters the left
    // winding terminal. The meter reads right minus left on the secondary.
    const phase = (t * (.11 + .33 * fr(dI, cfg.a)) + .25) % 1;
    const ph = 1 - 4 * Math.abs(phase - .5), dir = phase < .5 ? 1 : -1;
    const rh = AP.rheostat(ctx, x1 - 40 * s, benchY, 150 * s, 0.5 + 0.42 * ph);
    const ps = AP.powerSupply(ctx, 16 * s, benchY - 170 * s, 120 * s, 64 * s, "6.0 V");
    D.text(ctx, "一次側の回路", 10, cy - 75 * s, { size: 10.5, weight: "600", color: PL.col("text"), maxWidth: x1 - 15 });
    AP.cable(ctx, [ps.red, { x: ps.red.x, y: cy - 60 * s }, { x: x1 - 40 * s, y: cy - 28 * s }], "rgb(186,54,48)", 2.2 * s, 4);
    AP.cable(ctx, [{ x: x1 + 40 * s, y: cy - 28 * s }, { x: x1 + 50 * s, y: benchY - 60 * s }, rh.posts.rodR], "rgb(186,54,48)", 2.2 * s, 4);
    AP.cable(ctx, [rh.posts.tubeL, { x: ps.black.x, y: benchY + 10 * s }, ps.black], "rgb(40,44,52)", 2.2 * s, 3);
    const lg = Math.log10(Math.max(emf, 1e-4) / 1e-4) / Math.log10(16 / 1e-4), dl = AP.dial(ctx, W * .88, cy - 30 * s, 50 * s, 0.5 + 0.46 * lg * dir, { unit: "検流計", majors: 4 });
    AP.cable(ctx, [{ x: x2 - 24 * s, y: cy + 30 * s }, { x: x2 - 24 * s, y: cy + 58 * s }, { x: dl.black.x, y: cy + 58 * s }, dl.black], "rgb(40,44,52)", 2.2 * s, 2);
    AP.cable(ctx, [{ x: x2 + 24 * s, y: cy + 30 * s }, { x: x2 + 24 * s, y: cy + 70 * s }, { x: dl.red.x, y: cy + 70 * s }, dl.red], "rgb(186,54,48)", 2.2 * s, 2);
    ctx.save(); ctx.setLineDash([4, 5]); ctx.strokeStyle = PL.theme.isLight() ? "rgba(90,70,160,0.5)" : "rgba(190,170,255,0.5)"; ctx.lineWidth = 1.3;
    const nl = Math.round(1 + 3 * fr(M, cfg.b));
    k.cv.state = { ph, dir, nl, lg };
    for (let i = 1; i <= nl; i++) { ctx.beginPath(); ctx.ellipse((x1 + x2) / 2, cy, (x2 - x1) / 2 + 30 * s, 20 * s + i * 12 * s, 0, 0, PL.TAU); ctx.stroke(); }
    ctx.restore();
    // A synchronized miniature strip chart distinguishes direction from magnitude.
    const lx = W * .235, rx = W * .49, mid = (lx + rx) / 2;
    const yI = H * .13, yV = H * .248, cursor = lx + phase * (rx - lx);
    const dy = H * .043, dv = H * (.014 + .023 * lg);
    D.rect(ctx, lx - 27 * s, yI - 29 * s, rx - lx + 40 * s, yV - yI + 59 * s, { fill: "#15263b", r: 6 });
    for (const [y, str, col] of [[yI, "I", "#71e9cf"], [yV, "ε", "#ffbc6e"]]) {
      D.line(ctx, lx, y, rx, y, "#6f839a", 1, [3, 3]);
      TX(ctx, str, lx - 12 * s, y + 4, 12, "center", col);
    }
    D.line(ctx, lx, yI - dy, mid, yI + dy, "#71e9cf", 2);
    D.line(ctx, mid, yI + dy, rx, yI - dy, "#71e9cf", 2);
    D.line(ctx, lx, yV - dv, mid, yV - dv, "#ffbc6e", 2);
    D.line(ctx, mid, yV - dv, mid, yV + dv, "#ffbc6e", 2);
    D.line(ctx, mid, yV + dv, rx, yV + dv, "#ffbc6e", 2);
    D.line(ctx, cursor, yI - dy, cursor, yV + dy, "#b0becb", 1);
    for (const y of [yI + ph * dy, yV - dir * dv]) D.disc(ctx, cursor, y, 3, { fill: "#fff" });
    TX(ctx, dir > 0 ? "一次電流が減少" : "一次電流が増加", W * .69, H * .264, 11, "center", PL.theme.isLight() ? "#167048" : "#71e9cf");
    TX(ctx, dir > 0 ? "ε > 0" : "ε < 0", W * .88, H * .264, 11, "center", PL.theme.isLight() ? "#994108" : "#ffbc6e");
    TX(ctx, "一次コイル", x1, cy + 50 * s, 10.5, "center"); TX(ctx, "二次コイル", x2, cy + 50 * s, 10.5, "center");
    const sliderText = "接点を動かす：電流の変化 " + PL.fmt(dI, 1) + " A/s";
    TX(ctx, sliderText, Math.max(x1 - 40 * s, 12 + D.labelWidth(ctx, sliderText, 10.5, "700") / 2), benchY + 22 * s, 10.5, "center");
    TX(ctx, "M = " + PL.fmt(M, 3) + " H", W - 16 * s, 78 * s, 10.5, "right", PL.col("text-dim"), 0);
    TX(ctx, "|ε| = M × |ΔI/Δt|", W - 16 * s, 42 * s, 12.5, "right");
    label(ctx, 20, 18, "誘導電圧", PL.fmt(emf, emf < 1 ? 4 : 2) + " V", c);
  };

  /* 菲涅耳繞射：綠光雷射照過小圓孔，光屏上出現同心亮暗環；中心是亮是暗由菲涅耳數決定 */
  SC["fresnel-diffraction"] = k => {
    const { ctx, W, H, a: ar, b: z, t, s, c, v: NF, cfg } = k;
    const benchY = H * 0.86;
    AP.labRoom(ctx, W, H, benchY, {});
    const ay = benchY - 90 * s, lx = W * 0.1, px = W * 0.26, sx = px + 30 * s + z / 6 * (W * 0.34);
    AP.steel(ctx,lx-35*s,ay,6*s,benchY-ay);
    AP.steel(ctx,lx-55*s,benchY-6*s,46*s,6*s);
    AP.laser(ctx,lx,ay,0,{len:60*s});
    ctx.save(); ctx.strokeStyle = "rgba(60,255,110,0.85)"; ctx.shadowColor = "rgba(60,255,110,0.8)"; ctx.shadowBlur = 6; ctx.lineWidth = 3 * s; ctx.beginPath(); ctx.moveTo(lx, ay); ctx.lineTo(px, ay); ctx.stroke(); ctx.restore();
    ctx.fillStyle = "rgba(60,255,110,0.14)"; ctx.beginPath(); ctx.moveTo(px, ay - 2 * s); ctx.lineTo(sx, ay - 40 * s); ctx.lineTo(sx, ay + 40 * s); ctx.lineTo(px, ay + 2 * s); ctx.closePath(); ctx.fill();
    const gL = isL(), vw = 140 * s, lamPx = 16 * s, tA = t - (px - lx) / vw;

    PL.motion.flow(ctx, [[lx + 4 * s, ay], [px, ay]], t * vw, { gap: lamPx, r: 2.2 * s, color: gL ? "#0f9a3e" : "#c8ffd8", glow: 5, front: true });
    if (tA > 0) {
      ctx.save(); ctx.beginPath(); ctx.moveTo(px, ay - 2 * s); ctx.lineTo(sx, ay - 40 * s); ctx.lineTo(sx, ay + 40 * s); ctx.lineTo(px, ay + 2 * s); ctx.closePath(); ctx.clip();
      ctx.lineWidth = 1.6 * s; const span = sx - px, reach = Math.min(span, tA * vw);
      for (let rr = (tA * vw) % lamPx; rr <= reach; rr += lamPx) {
        const al = 0.75 * (1 - 0.7 * rr / Math.max(span, 1));
        ctx.strokeStyle = gL ? `rgba(14,140,60,${al.toFixed(3)})` : `rgba(170,255,195,${al.toFixed(3)})`;
        ctx.beginPath(); ctx.arc(px, ay, rr, -0.9, 0.9); ctx.stroke();
      }
      ctx.restore();
    }
    // 把手抓光屏：前後移動改變傳播距離 z
    stOf(k).fres = { px, s, W };
    gripOf(k, 0).place(sx, ay - 50 * s);
    AP.steel(ctx, px - 4 * s, ay - 50 * s, 8 * s, 100 * s, -14); ctx.fillStyle = "rgb(60,255,110)"; ctx.fillRect(px - 4 * s, ay - (1 + ar) * s, 8 * s, (2 + 2 * ar) * s);
    AP.steel(ctx, px - 3 * s, ay + 50 * s, 6 * s, benchY - ay - 50 * s, 10);
    AP.steel(ctx, sx - 3 * s, ay - 56 * s, 6 * s, 112 * s, 8); AP.steel(ctx, sx - 2 * s, ay + 56 * s, 4 * s, benchY - ay - 56 * s, 10);
    const yd = benchY - 20 * s;
    D.arrow(ctx, px, yd, sx, yd, { color: PL.col("text-dim"), width: 1.3, head: 5 }); D.arrow(ctx, sx, yd, px, yd, { color: PL.col("text-dim"), width: 1.3, head: 5 });
    TX(ctx, "z = " + PL.fmt(z, 1) + " m", (px + sx) / 2, yd - 8 * s, 10.5, "center");
    TX(ctx, "円い穴 a = " + PL.fmt(ar, 1) + " mm", px, ay - 60 * s, 10.5, "center");
    const ix = W * 0.8, iy = H * 0.42, ir = Math.min(110 * s, H * 0.3);
    ctx.fillStyle = "rgb(6,10,8)"; ctx.beginPath(); ctx.arc(ix, iy, ir, 0, PL.TAU); ctx.fill(); noteC(ctx, "rgb(6,10,8)", ix - ir * 0.7, iy - ir * 0.7, ir * 1.4, ir * 1.4);
    // 菲涅耳積分。以光屏取樣點的垂足為極點，每個方位沿圓孔內的弦積分。
    // 徑向原函數正比於 exp(iπNρ²)，只剩方向需要數值取樣。
    const memory=stOf(k), count=152;
    if(memory.lastNF!==NF){
      const b=Math.PI*NF, m=Math.ceil(40+10*NF), span=Math.max(1.43,1.28/NF);
      const ring=Array.from({length:count+1},(_,i)=>{
        const d=i*span/count, angle=d<=1?Math.PI:Math.asin(1/d);
        let re=0,im=0;
        for(let j=0;j<m;j++){
          const u=angle*(j+.5)/m, c=d*Math.cos(u), h=Math.sqrt(Math.max(0,1-(d*Math.sin(u))**2));
          const lo=d<=1?0:b*(c-h)**2,hi=b*(c+h)**2;
          re+=Math.cos(lo)-Math.cos(hi);im+=Math.sin(lo)-Math.sin(hi);
        }
        return (re*re+im*im)*(angle/Math.PI/m)**2;
      });
      const peak=Math.max(...ring);
      memory.rings=ring.map(v=>Math.sqrt(v/peak));
      memory.lastNF=NF;
    }
    const rings=memory.rings;
    k.cv.state={tA,rings};
    for(let i=count;i>=0;i--){
      const q=rings[i];
      ctx.fillStyle="rgb("+Math.round(80*q)+","+Math.round(8+246*q)+","+Math.round(4+130*q)+")";
      ctx.beginPath();ctx.arc(ix,iy,ir*(i+.75)/(count+1),0,PL.TAU);ctx.fill();
    }
    D.ring(ctx,ix,iy,ir,"rgb(160,170,160)",3);
    TX(ctx,"相対的な明るさ（拡大）",ix,iy-ir-12*s,11,"center");
    TX(ctx,"N_F = "+PL.fmt(NF,3),px,ay-143*s,12,"center",c);
    TX(ctx,"I(0)/I₀ = "+PL.fmt(4*Math.sin(Math.PI*NF/2)**2,3),px,ay-110*s,12,"center");
    TX(ctx, "N_F = a² / (λz)，λ = 532 nm", W * 0.42, 42 * s, 12, "center");
    label(ctx, 20, 18, "フレネル数 N_F", PL.fmt(NF, NF < 10 ? 2 : 1), c);
  };

  /* 低通濾波器：RC 電路讓低頻通過、擋掉高頻；示波器比較輸入（黃）與輸出（藍）的振幅 */
  SC["bode-low-pass"] = k => {
    const { ctx, W, H, a: f, b: fc, t, s, c, v: gdb, cfg } = k;
    const benchY = H * 0.86;
    AP.labRoom(ctx, W, H, benchY, {});
    const ps = AP.powerSupply(ctx, 16 * s, benchY - 72 * s, 140 * s, 70 * s, f < 1000 ? PL.fmt(f, 0) + " Hz" : PL.fmt(f / 1000, 2) + " kHz", { label: "発振器", color: "rgb(130,230,255)", knob: Math.log10(f / 10) / Math.log10(2000) });
    const bx = W * 0.26, by = benchY - 150 * s, bw = W * 0.2, bh = 100 * s;
    ctx.fillStyle = "rgb(246,246,240)"; AP.rrPath(ctx, bx, by, bw, bh, 6 * s); ctx.fill(); noteC(ctx, "rgb(246,246,240)", bx, by, bw, bh);
    const T = by + 30 * s, B = by + bh - 20 * s, xR = bx + bw * 0.35, xC = bx + bw * 0.72;
    AP.wire(ctx, [{ x: bx + 8 * s, y: T }, { x: bx + bw - 8 * s, y: T }], "rgb(186,54,48)", 2 * s); AP.wire(ctx, [{ x: bx + 8 * s, y: B }, { x: bx + bw - 8 * s, y: B }], "rgb(40,44,52)", 2 * s);
    AP.wire(ctx, [{ x: xC, y: T }, { x: xC, y: B }], "rgb(160,160,160)", 1.6 * s);
    AP.resistorBox(ctx, xR, T, 40 * s, null, false);
    const cs = (8 + 12 * (1 - fr(fc, cfg.b))) * s;
    ctx.fillStyle = "rgb(214,150,60)"; AP.rrPath(ctx, xC - cs * 0.7, (T + B) / 2 - cs, cs * 1.4, cs * 2, cs * 0.4); ctx.fill();
    TX(ctx, "R", xR, T - 14 * s, 10.5, "center"); TX(ctx, "C", xC + cs + 6 * s, (T + B) / 2 + 4, 10.5, "left");
    // 訊號產生器旋鈕是對數刻度（10 Hz–20 kHz）；電容往上拖＝電容變大、截止頻率變低
    const kn = knobAt(16 * s, benchY - 72 * s, 140 * s, 70 * s), kt = knobTip(kn, Math.log10(f / 10) / Math.log10(2000));
    stOf(k).bdF = (x, y) => 10 * Math.pow(2000, knobFrac(kn, x, y)); gripOf(k, 0).place(kt.x, kt.y); gripOf(k, 1).place(xC, (T + B) / 2);
    AP.cable(ctx, [ps.red, { x: ps.red.x, y: T - 30 * s }, { x: bx + 8 * s, y: T }], "rgb(186,54,48)", 2.2 * s, 4);
    AP.cable(ctx, [ps.black, { x: ps.black.x + 8 * s, y: B + 30 * s }, { x: bx + 8 * s, y: B }], "rgb(40,44,52)", 2.2 * s, 4);
    const ox = W * 0.5, ow = W - ox - 16 * s, oh = Math.min(200 * s, benchY - 60 * s), oy = benchY - oh - 2;
    const panel = ox + ow - Math.min(90, ow * .2) - 6;
    const scr = AP.oscilloscope(ctx, ox, oy, ow, oh);
    for (const [i, p, col] of [[0, { x: bx + 8 * s, y: T }, "#ca912c"], [1, { x: bx + bw - 8 * s, y: T }, "#4684d3"]]) {
      const end = i ? ox + ow - 18 : panel + 18, bottom = benchY + (i ? 22 : 10) * s;
      AP.wire(ctx, [p, { x: p.x + (i ? 14 : -15) * s, y: T + 8 * s }, { x: p.x + (i ? 14 : -15) * s, y: bottom }, { x: end, y: bottom }, { x: end, y: benchY - 24 }], col, 2);
    }
    const ratio = Math.pow(10, gdb / 20), phi = Math.atan(f / fc), cyc = 2.5, A0 = Math.min(scr.h * .3, scr.h / 2 - 20);
    [[A0, 0, "rgb(255,226,90)"], [A0 * ratio, phi, "rgb(100,210,255)"]].forEach(w => { ctx.save(); ctx.strokeStyle = w[2]; ctx.lineWidth = 2; ctx.shadowColor = w[2]; ctx.shadowBlur = 4; ctx.beginPath(); for (let i = 0; i <= 200; i++) { const q = i / 200, x = scr.x + q * scr.w, y = scr.y + scr.h * .5 - w[0] * Math.sin(PL.TAU * (q * cyc - t * 0.3) - w[1]); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } ctx.stroke(); ctx.restore(); });
    const legend = { color: "#d1f8e4", size: 10, align: "center", maxWidth: scr.w - 4 };
    D.text(ctx, "オシロスコープ", scr.x + scr.w / 2, scr.y + 12, { ...legend, weight: "700" });
    D.text(ctx, "黄：入力　青：出力（×" + PL.fmt(ratio, 2) + "）", scr.x + scr.w / 2, scr.y + scr.h - 3, legend);
    const gx0 = W * 0.5 + 16 * s, gx1 = W - 30 * s, gy0 = 96 * s, gy1 = oy - 34 * s;
    AP.infoCard(ctx, gx0 - 12 * s, gy0 - 24 * s, gx1 - gx0 + 24 * s, gy1 - gy0 + 44 * s);
    const X = ff => gx0 + Math.log10(ff / 10) / Math.log10(2000) * (gx1 - gx0), Y = g => gy0 + (-g) / 50 * (gy1 - gy0);
    D.line(ctx, X(fc), Y(-3.0103), X(fc), gy1, PL.col("warn"), 1.5, [3, 3]);
    D.ring(ctx, X(fc), Y(-3.0103), 4, PL.col("warn"), 1.7);
    ctx.strokeStyle = PL.theme.pale(0.4); ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(gx0, gy0); ctx.lineTo(gx0, gy1); ctx.lineTo(gx1, gy1); ctx.stroke();
    ctx.strokeStyle = "#2f7fd8"; ctx.lineWidth = 2; ctx.beginPath(); for (let i = 0; i <= 80; i++) { const ff = 10 * Math.pow(2000, i / 80), g = Math.max(-50, 20 * Math.log10(1 / Math.sqrt(1 + (ff / fc) ** 2))); i ? ctx.lineTo(X(ff), Y(g)) : ctx.moveTo(X(ff), Y(g)); } ctx.stroke();
    ctx.fillStyle = "#e0473c"; ctx.beginPath(); ctx.arc(X(f), Y(Math.max(-50, gdb)), 4 * s, 0, PL.TAU); ctx.fill();
    TX(ctx, "利得（dB）と周波数", gx0, gy0 - 8 * s, 10, "left");
    for (const [f, name, align] of [[10, "10", "left"], [1000, "1 k", "center"], [20000, "20 kHz", "right"]]) TX(ctx, name, X(f), gy1 + Math.max(12, 14 * s), 9.5, align);
    const x0 = W * .071, y0 = H * .271;
    TX(ctx, "f_c = " + PL.fmt(fc, 0) + " Hz", x0, y0, 11, "left", PL.col("warn"));
    TX(ctx, "−3 dB @ f_c", x0, y0 + 19, 10.5, "left");
    TX(ctx, "φ = −" + PL.fmt(phi * 180 / Math.PI, 1) + "°", x0, y0 + 40, 11, "left", PL.col("accent-2"));
    TX(ctx, "Vₒᵤₜ / Vᵢₙ = " + PL.fmt(ratio, 3), W - 16 * s, 42 * s, 11.5, "right");
    label(ctx, 20, 18, "電圧利得", PL.fmt(gdb, 2) + " dB", c);
  };

  /* 圓形線圈軸線上的磁場：霍爾探棒沿軸線移動，離線圈越遠磁場越弱 */
  SC["biot-savart-axis"] = k => {
    const { ctx, W, H, a: z, b: R, t, s, c, v: Bz, cfg } = k;
    const benchY = H * 0.86;
    AP.labRoom(ctx, W, H, benchY, {});
    const cx = W * 0.2, Rc = (40 + 90 * fr(R, cfg.b)) * s, cy = benchY - 36 * s - Rc, ppm = (W * 0.5) / 0.35;
    AP.steel(ctx, cx - 50 * s, benchY - 10 * s, 100 * s, 10 * s, -8); AP.steel(ctx, cx - 5 * s, cy + Rc, 10 * s, benchY - cy - Rc - 10 * s, 10);
    D.line(ctx, cx - 60 * s, cy, W * 0.78, cy, PL.col("text-dim"), 1, [5, 5]);
    ctx.save(); ctx.setLineDash([4, 5]); ctx.strokeStyle = PL.theme.isLight() ? "rgba(90,70,160,0.45)" : "rgba(190,170,255,0.45)"; ctx.lineWidth = 1.2;
    // 圓線圈外的場線從右側繞回左側，軸上朝右；不以同心圓代替。
    for (const d of [-1, 1]) for (let j = 1; j <= 3; j++) {
      const q = d * Rc, inner = cy + q * (.8 - j * .17), outer = cy + q * (1 + .12 * j);
      const dx = Rc * (.62 + .37 * j);
      ctx.beginPath(); ctx.moveTo(cx, inner);
      ctx.bezierCurveTo(cx + dx, inner, cx + dx, outer, cx, outer);
      ctx.bezierCurveTo(cx - dx, outer, cx - dx, inner, cx, inner);
      ctx.stroke();
    }
    ctx.restore();
    AP.ringCoil(ctx, cx, cy, Rc * 0.3, Rc, { part: "back", turns: 5, depth: 10 * s, w: 3 * s });
    AP.ringCoil(ctx, cx, cy, Rc * 0.3, Rc, { part: "front", turns: 5, depth: 10 * s, w: 3 * s });
    // 線圈裡的電流（固定 0.8 A）：光點沿線圈繞行，磁場就是這圈電流產生的
    PL.motion.flow(ctx, coilFront(cx + 5 * s, cy, Rc * 0.3, Rc, false), t * 14 * s, { gap: 18 * s, r: 2.2 * s, glow: 4 });
    D.arrow(ctx, cx + .3 * Rc + 6 * s, cy - .17 * Rc, cx + .3 * Rc + 6 * s, cy + .17 * Rc, { color: PL.col("warn"), width: 2, head: 6 });
    const px = cx + z * ppm;
    AP.steel(ctx, px, cy - 3 * s, W * 0.82 - px, 6 * s, 8); ctx.fillStyle = "rgb(60,64,72)"; ctx.fillRect(px - 4 * s, cy - 5 * s, 8 * s, 10 * s);
    AP.steel(ctx, W * 0.82 - 4 * s, cy, 8 * s, benchY - cy, 10);
    const mw = Math.max(93, 112 * s), mh = Math.max(96, 128 * s), left = W - mw - 12 * s;
    const tm = AP.multimeter(ctx, left, benchY - mh, mw, mh, PL.fmt(Bz, 1), { unit: "μT" });
    for (const [i, port] of [tm.black, tm.red].entries()) {
      const drop = benchY + (i ? 17 : 6) * s;
      AP.cable(ctx, [{ x: left - (12 + 9 * i) * s, y: cy }, { x: left - (12 + 9 * i) * s, y: drop }, { x: port.x, y: drop }, port], i ? "#bb3c38" : "#303842", 2 * s, 1);
    }
    D.arrow(ctx, px, cy - 12 * s, px + Math.max(7, 65 * Math.sqrt(Bz / 838)) * s, cy - 12 * s, { color: PL.col("accent-2"), width: 2.6, head: 6 });
    const yd = benchY + 14 * s;
    D.line(ctx, px, cy + 6 * s, px, yd, "rgba(224,132,58,0.6)", 1, [3, 3]);
    if (z > 0.005) { D.arrow(ctx, cx, yd, px, yd, { color: "#e0843a", width: 1.6, head: 6 }); }
    TX(ctx, "z = " + PL.fmt(z * 100, 0) + " cm", Math.max(cx + 30 * s, (cx + px) / 2), yd + Math.max(16, 18 * s), 10.5, "center", PL.theme.isLight() ? "#7b370e" : "#ffdc99");
    const probe = "ホール素子のプローブ", lo = cx + Rc * .34 + 10, room = left - lo - 9;
    const half = Math.min(room, D.labelWidth(ctx, probe, 10, "400")) / 2;
    D.text(ctx, probe, PL.clamp(px, lo + half, left - 9 - half), cy - 29 * s, { size: 10, weight: "400", color: PL.col("text-dim"), align: "center", maxWidth: room });
    /*
     * 探棒尖端旁的小羅盤：線圈軸線沿東西向擺放，地磁水平分量（臺灣約 36 μT）指北（穿入畫面）。
     * 磁針停在合磁場方向 tan θ = B / B地磁；探棒一移動，B 改變，磁針擺過頭再阻尼停下。
     * 靠近線圈中心 B 大、磁針幾乎轉向軸線；遠離後 B 衰減，磁針轉回指北。
     */
    const thN = follow(k, "needle", Math.atan(Bz / 36), { omega: 4.2, zeta: 0.16 }), ccy = cy + 22 * s;
    k.cv.state = { thN };
    ctx.fillStyle = "rgb(248,248,244)"; ctx.beginPath(); ctx.ellipse(px, ccy, 18 * s, 7 * s, 0, 0, PL.TAU); ctx.fill(); ctx.strokeStyle = "rgb(190,150,70)"; ctx.lineWidth = 1.6; ctx.stroke();
    const nx = Math.sin(thN) * 15 * s, ny = -Math.cos(thN) * 5.5 * s;
    ctx.lineWidth = 2.4 * s; ctx.strokeStyle = "rgb(214,52,44)"; ctx.beginPath(); ctx.moveTo(px, ccy); ctx.lineTo(px + nx, ccy + ny); ctx.stroke();
    ctx.strokeStyle = "rgb(52,98,178)"; ctx.beginPath(); ctx.moveTo(px, ccy); ctx.lineTo(px - nx, ccy - ny); ctx.stroke();
    // 把手抓探棒尖端：沿軸線推拉改變距離 z
    stOf(k).biot = { cx, ppm };
    gripOf(k, 0).place(px, cy);
    const gx0 = W * .48, gx1 = W - 32 * s, gy0 = Math.max(52, 96 * s), gy1 = Math.min(cy - 76 * s, benchY - mh - 42 * s), Bmax = 4 * Math.PI * 1e-7 * 40 / (2 * R) * 1e6;
    if (gy1 - gy0 > 50 * s) {
      AP.infoCard(ctx, gx0 - 12 * s, gy0 - 24 * s, gx1 - gx0 + 24 * s, gy1 - gy0 + 44 * s);
      const X = zz => gx0 + zz / 0.35 * (gx1 - gx0), Y = b => gy1 - b / Bmax * (gy1 - gy0);
      ctx.strokeStyle = PL.theme.pale(0.4); ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(gx0, gy0); ctx.lineTo(gx0, gy1); ctx.lineTo(gx1, gy1); ctx.stroke();
      ctx.strokeStyle = "#2f7fd8"; ctx.lineWidth = 2; ctx.beginPath(); for (let i = 0; i <= 70; i++) { const zz = 0.35 * i / 70, b = 4 * Math.PI * 1e-7 * 40 * R * R / (2 * Math.pow(R * R + zz * zz, 1.5)) * 1e6; i ? ctx.lineTo(X(zz), Y(b)) : ctx.moveTo(X(zz), Y(b)); } ctx.stroke();
      ctx.fillStyle = "#e0473c"; ctx.beginPath(); ctx.arc(X(z), Y(Bz), 4 * s, 0, PL.TAU); ctx.fill();
      D.line(ctx, X(z), gy1, X(z), Y(Bz), PL.col("warn"), 1.4, [3, 4]);
      TX(ctx, "B(0) = " + PL.fmt(Bmax, 1) + " μT", gx0, gy0 - 10 * s, 11, "left");
      TX(ctx, "0", gx0, gy1 + 13, 10, "left");
      TX(ctx, "z = 35 cm", gx1, gy1 + 13, 10, "right");
    }
    TX(ctx, "B = μ₀NIR² / 2(R² + z²)^(3/2)", W - 16 * s, 42 * s, 11, "right");
    label(ctx, 20, 18, "軸上の磁場 B", PL.fmt(Bz, 1) + " μT", c);
  };

  /* ---------- 各實驗的拖曳把手（都驅動既有滑桿，讀數與探測引擎照舊） ---------- */
  const lerpA = (C, f) => C.a[1] + clamp(f, 0, 1) * (C.a[2] - C.a[1]);
  GRIPS["u-tube-manometer"] = (cv, a, b, st, C) => [relGrip(cv, a, "ゴム球（左に押す＝にぎって加圧）", 110, -1,
    v => (v - C.a[1]) / (C.a[2] - C.a[1]), f => lerpA(C, f))];
  GRIPS["lens-combination"] = (cv, a, b, st) => [PL.ui.handle(cv, { slider: a, label: "凸レンズの焦点 F₁（ドラッグして焦点距離を変える）",
    toValue: x => { const g = st.lens; return g ? (x - g.xl) / g.ppc : a.get(); } })];
  GRIPS["photometry-inverse-square"] = (cv, a, b, st) => [PL.ui.handle(cv, { slider: a, label: "照度計（前後に動かす）",
    // 光具座 0–4 m 是等比刻度，4 m 之後壓縮成 12 m 一段（與 X() 互為反函數）
    toValue: x => { const g = st.photo; if (!g) return a.get(); return x <= g.X4 ? (x - g.bx) / (g.W * 0.13) : 4 + (x - g.X4) / (g.W * 0.34) * 12; } })];
  GRIPS["prism-spectrometer"] = (cv, a, b, st) => [PL.ui.handle(cv, { slider: b, label: "望遠鏡（出ていく光の向きに回す）",
    // 出射光與入射光對稱，各偏 Dₘ/2，所以望遠鏡方向角的兩倍就是偏向角
    toValue: (x, y) => { const g = st.prism; return g ? 2 * Math.atan2(y - g.y, x - g.x) * 180 / Math.PI : b.get(); } })];
  GRIPS["fresnel-diffraction"] = (cv, a, b, st) => [PL.ui.handle(cv, { slider: b, label: "スクリーン（ドラッグして距離 z を変える）",
    toValue: x => { const g = st.fres; return g ? (x - g.px - 30 * g.s) / (g.W * 0.34) * 6 : b.get(); } })];
  GRIPS["voltage-divider"] = (cv, a, b, st, C) => [
    PL.ui.handle(cv, { slider: b, label: "可変抵抗器の接点", toValue: x => { const g = st.div; return g ? (x - g.x0) / g.w : b.get(); } }),
    PL.ui.handle(cv, { slider: a, label: "電源のつまみ（入力電圧）", toValue: (x, y) => { const g = st.div; return g ? lerpA(C, knobFrac(g.kn, x, y)) : a.get(); } })];
  GRIPS["rc-timer"] = (cv, a, b, st) => [PL.ui.handle(cv, { slider: a, label: "時刻のカーソル（ドラッグして各時刻を見る）",
    toValue: x => { const g = st.rc; return g ? (x - g.gx0) / (g.gx1 - g.gx0) * 10 : a.get(); } })];
  GRIPS["tangent-galvanometer"] = (cv, a, b, st, C) => [PL.ui.handle(cv, { slider: a, label: "電源のつまみ（コイルの電流）",
    toValue: (x, y) => { const g = st.galv; return g ? lerpA(C, knobFrac(g.kn, x, y)) : a.get(); } })];
  GRIPS["metal-specific-heat"] = (cv, a, b, st) => [ig(cv, a, st, "msh0", "金属のはじめの温度の温度計（上下に引く）"), ig(cv, b, st, "msh1", "水のはじめの温度の温度計（上下に引く）")];
  GRIPS["heat-conduction"] = (cv, a, b, st, C) => [rg(cv, a, C.a, "アルコールランプ（上下に引いて炎を調節＝温度差）", 140, 1, true), ig(cv, b, st, "hcL", "銅の棒の冷たい端（左右に引いて棒の長さを変える）")];
  GRIPS["seismic-triangulation"] = (cv, a, b, st) => [PL.ui.handle(cv, { slider: a, label: "S 波の到着の印（左右に引く）",
    onGrab: () => { st.seisTm = st.seis && st.seis.Tm; }, onRelease: () => { st.seisTm = 0; st.rescale(); },
    // tS = (1 + 1/0.73) Δt, so moving S also moves P.
    toValue: x => { const g = st.seis; return g ? Math.min((x-g.X0)/g.k,g.Tm===30?12:120) : a.get(); } })];
  GRIPS["string-harmonic-spectrum"] = (cv, a, b, st) => [ig(cv, a, st, "shL", "動かせる駒（左右に引いて弦の長さを変える）"), ig(cv, b, st, "shT", "おもり（下に引く＝おもりを増やす、張力が大きくなる）")];
  GRIPS["noise-barrier"] = (cv, a, b, st) => [ig(cv, a, st, "nbR", "家（左右に引いて距離を変える）"), ig(cv, b, st, "nbI", "防音壁（上下に引いて高さを変える）")];
  GRIPS["electrolysis"] = (cv, a, b, st, C) => [ig(cv, a, st, "elI", "電源のつまみ（電流）"), rg(cv, b, C.b, "タイマー（左右に引いて電流を流す時間を変える）", 200, 1)];
  GRIPS["bode-low-pass"] = (cv, a, b, st, C) => [ig(cv, a, st, "bdF", "発振器のつまみ（周波数）"), rg(cv, b, C.b, "コンデンサー（上に引く＝電気容量が大きく、遮断周波数が低くなる）", 200, -1, true)];
  GRIPS["cyclotron-frequency"] = (cv, a, b, st, C) => [rg(cv, a, C.a, "電磁石の磁極（上下に引いて磁場 B を調節）", 140, 1, true)];
  GRIPS["mutual-induction"] = (cv, a, b, st) => [ig(cv, b, st, "miM", "二次コイル（左右に引いて 2 つのコイルの距離を変える）")];
  GRIPS["biot-savart-axis"] = (cv, a, b, st) => [PL.ui.handle(cv, { slider: a, label: "ホール素子のプローブ（軸にそって押したり引いたりする）",
    toValue: x => { const g = st.biot; return g ? (x - g.cx) / g.ppm : a.get(); } })];

  /*
   * RC 計時：播放＝開關接通，時間 t 自己往前走，電容一路充電（滑桿跟著動）。
   * 走到量程盡頭就停在「充飽」（一次就停，不自己重來）；再按播放才放電、從 t = 0 重新充。
   */
  TICK["rc-timer"] = (dt, a, b, st, C) => {
    let tt = st.aLive != null ? st.aLive : a.get();
    if (tt >= C.a[2] - 1e-9) {
      if (!st.ended) { st.ended = true; return; }
      st.ended = false; tt = 0;
    }
    else tt = Math.min(C.a[2], tt + dt);
    st.aLive = tt; a.set(tt);
  };

  const CAP = {
    "u-tube-manometer": "U 字管の両側の液面の高さの差は圧力の差を表す：ΔP = ρgh。液体の密度が大きいほど、高さの差は小さい",
    "metal-specific-heat": "熱した金属を水に入れると、金属が出した熱は水が受け取った熱に等しい。最後の温度から金属の比熱を求められる",
    "heat-conduction": "熱は銅の棒を伝わって高温の端から低温の端へ流れる。温度差が大きく、棒が短いほど速く伝わる（P = kAΔT/L）",
    "seismic-triangulation": "P 波は S 波より速く、到着時刻の差が大きいほど震源は遠い。3 つの観測点で描いた円が 1 点で交わる所が震央",
    "string-harmonic-spectrum": "両端を固定した弦は、基本振動と整数倍の倍音でいっしょに振動する。弦が短く、張力が大きいほど音は高い",
    "noise-barrier": "音は広がりながら進むので、音の強さは距離の 2 乗に反比例する。さらに防音壁が一部をさえぎるので、家に届く音はもっと小さくなる",
    "lens-combination": "2 枚の薄いレンズを重ねると、光を集める能力はたし算になる：1/f = 1/f₁ + 1/f₂。凹レンズを加えると焦点が遠くなる",
    "photometry-inverse-square": "点光源の光はどんどん大きな面積に広がる：距離が 2 倍になると面積は 4 倍で、照度は 1/4",
    "prism-spectrometer": "光がプリズムを対称に通るとき偏角は最小になる。頂角 A と最小偏角 Dₘ を測れば屈折率が計算できる",
    "voltage-divider": "直列の 2 つの抵抗が電源の電圧を分け合う：接点がアースの側に近いほど、出力電圧は小さい",
    "rc-timer": "コンデンサーは抵抗を通して充電され、電圧は指数関数のグラフにそって上がる。時定数 τ = RC が大きいほど、LED が光るまで長く待つ",
    "electrolysis": "電流が硫酸銅水溶液を流れると、負極に銅が析出する。流れた電気量 It が多いほど、めっきされる銅も多い（ファラデーの法則）",
    "tangent-galvanometer": "コイルの磁場と地磁気はたがいに垂直で、磁針は合成された磁場の向きで止まる：tan θ = Bコイル / B地磁気",
    "cyclotron-frequency": "磁場の中で荷電粒子が回る振動数 f = qB/(2πm) は半径に関係しないので、決まった周波数の電場で加速し続けられる",
    "mutual-induction": "一次コイルの電流が変わると、二次コイルを通る磁束もいっしょに変わり、電圧が誘導される：ε = M·ΔI/Δt",
    "fresnel-diffraction": "光が小さな円い穴を通ると、スクリーンに同心円の明暗の輪ができる。中心が明るいか暗いかはフレネル数で決まる",
    "bode-low-pass": "RC ローパスフィルターは低い周波数を通し、高い周波数をさえぎる。周波数が遮断周波数に等しいとき、出力は −3 dB に下がる",
    "biot-savart-axis": "円形コイルの中心で磁場がいちばん強く、軸にそってコイルから離れると磁場は急に弱くなる"
  };

  /* 沒有專屬場景的新題目（open-curriculum 可以持續追加）：先放在實驗桌上顯示讀數 */
  function fallback(k) {
    const { ctx, W, H, cfg, v, c } = k;
    AP.labRoom(ctx, W, H, H * 0.86, {});
    AP.lcd(ctx, W / 2 - 110, H * 0.4, 220, 44, PL.fmt(v, Math.abs(v) < 10 ? 3 : 1) + " " + cfg.unit, { color: "rgb(130,240,170)" });
    label(ctx, 20, 18, cfg.output, PL.fmt(v, Math.abs(v) < 10 ? 3 : 1) + " " + cfg.unit, c);
  }
  function scene(cv, config, a, b, out, time, ext) {
    const { ctx, W, H } = cv;
    cv.clear(); D.bg(cv);
    (SC[config.id] || fallback)(Object.assign({ cv, ctx, W, H, cfg: config, a, b, t: time, v: out, c: accent(), s: clamp(Math.min(W / 800, H / 464), 0.5, 1.7) }, ext));
  }

  Object.keys(LABS).forEach(id => { LABS[id].id = id; });

  // 蓋革統計有下方專屬的實作：一秒一秒計數，σ≈√N 要自己跑出來
  Object.keys(LABS).forEach(id => PL.register(id, { build(root) {
    // st.aLive：播放中由 TICK 推進的連續值（滑桿本身有步距，直接讀會一格一格跳）；使用者一動滑桿就作廢
    const st = {}, records = [];
    let grips = [];
    const now = B => st.aLive != null ? st.aLive : B.a.get();
    return PL.bench(root, id, LABS[id], {
      caption: CAP[id], ratio: 0.58, places: v => v < 10 ? 3 : 2, live: now,
      sceneTime: id==="seismic-triangulation" || id==="u-tube-manometer" ? ()=>0 :
        id==="heat-conduction" ? ()=>{st.iceEstimate=true;return Math.cbrt(3600/30);} : undefined,
      input(B, key) {
        if (key === "a") st.aLive = null;
        if (id==="heat-conduction") st.iceEstimate=false;
      },
      buttons(B) {
        PL.ui.note(B.L.controls, "この問題では測定点を続けて記録できます。データの数に上限はありません。記録した点は、関係のグラフに白丸でかかれます。");
        const row = PL.ui.buttonRow(B.L.controls);
        PL.ui.button(row, "測定点を記録", () => { records.push({ a: now(B), out: B.cfg.calc(now(B), B.b.get()) }); B.render(); }, { primary: true });
        PL.ui.button(row, "記録を消す", () => { records.length = 0; B.render(); });
      },
      setup(B) {
        if(id==="seismic-triangulation") st.rescale=B.render;
        if (GRIPS[id]) grips = GRIPS[id](B.cv, B.a, B.b, st, B.cfg);
      },
      tick(B, dt) { if (TICK[id]) { TICK[id](dt, B.a, B.b, st, B.cfg); if (st.ended && B.loop && B.loop.running) B.loop.stop(); } },
      scene(B, s) { scene(B.cv, B.cfg, s.a, s.b, s.v, s.t, Object.assign({ dt: s.dt, running: s.running, st, grips }, s.kit)); },
      records: () => records.length,
      extra: (B, g) => records.forEach(p => g.dot(p.a, p.out, { color: PL.col("text-dim"), r: 3 }))
    });
  } }));
})();
