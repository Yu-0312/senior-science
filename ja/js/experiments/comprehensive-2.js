/* 熱、波與光學 */
(function () {
  "use strict";
  const PL = window.PhysicsLab, D = PL.draw, TAU = PL.TAU;

  function lab(kind, a, b, output, unit, calc, status, chart) {
    return { kind, a, b, output, unit, calc, status, chart };
  }

  /* 隔震：地面晃動傳到建築的比例。r = f·T₀ 是頻率比，阻尼比 ζ = 0.15；r > √2 才開始有隔震效果 */
  const quake = (f, period) => { const r = f * period, z = 0.3 * r; return Math.sqrt((1 + z * z) / (Math.pow(1 - r * r, 2) + z * z)); };
  /* 光纖：每公里損耗 0.2 dB（1550 nm 的單模光纖）；彎曲半徑小於約 1 cm 才明顯漏光 */
  const bendLoss = r => 30 * Math.exp(-r / 3), fiber = (l, r) => 100 * Math.pow(10, -(0.2 * l + bendLoss(r)) / 10);      // 方位用東西說，不用負角度

  const LABS = {
    "calorimetry-mixing": lab("calorimetry", ["湯の温度", 35, 98, 82, "°C", 1, 0], ["水の温度", 0, 30, 18, "°C", 1, 0], "熱平衡の温度", "°C", (hot, cold) => (hot * 1.4 + cold) / 2.4, (hot, cold, temp) => "湯の質量は水の 1.4 倍とする。最後の温度は " + PL.fmt(temp, 1) + "°C", (x, cold) => (x * 1.4 + cold) / 2.4),
    "string-wave-speed": lab("string", ["張力 T", 1, 250, 65, "N", 1, 0], ["線密度 μ", 0.2, 12, 2.4, "g/m", 0.1, 1], "波の速さ v", "m/s", (tension, density) => Math.sqrt(tension / (density / 1000)), (tension, density, speed) => "v = √(T/μ) = " + PL.fmt(speed, 1) + " m/s", (x, density) => Math.sqrt(x / (density / 1000))),
    "sound-properties": lab("sound", ["周波数 f", 80, 2200, 440, "Hz", 1, 0], ["振幅（相対値）", 0.05, 2, 0.8, "", 0.01, 2], "音の強さのレベル", "dB", (frequency, amplitude) => 55 + 20 * Math.log10(Math.max(0.05, amplitude)), (frequency, amplitude, db) => "振動数 " + PL.fmt(frequency, 0) + " Hz で音の高さが決まる。音の強さのレベル " + PL.fmt(db, 1) + " dB", (x, amplitude) => 55 + 20 * Math.log10(Math.max(0.05, amplitude))),
    "echo-ultrasound": lab("echo", ["反射が返るまでの時間", 0.001, 0.2, 0.042, "s", 0.001, 3], ["音の速さ", 300, 360, 343, "m/s", 1, 0], "障害物までの距離", "m", (time, speed) => time * speed / 2, (time, speed, distance) => "音は往復するので、距離 = vt/2 = " + PL.fmt(distance, 2) + " m", (x, speed) => x * speed / 2),
    "seismic-waves": lab("seismic", ["地面のゆれの振動数", 0.2, 8, 2.6, "Hz", 0.01, 2], ["免震の周期", 0.2, 5, 1.8, "s", 0.01, 2], "応答（相対値）", "倍", quake, (frequency, period, response) => response > 2 ? "共振に近く、建物のゆれが大きくなっている" : response > 1 ? "まだ免震の効果がない：振動数の比が 1.41 を超える必要がある" : "免震が効いている：建物のゆれは地面より小さい", quake),
    "shadow-pinhole": lab("pinhole", ["物体までの距離", 0.2, 8, 2.5, "m", 0.1, 1], ["スクリーンまでの距離", 0.05, 2, 0.45, "m", 0.01, 2], "像の倍率", "倍", (objectDistance, screenDistance) => screenDistance / objectDistance, (objectDistance, screenDistance, scale) => "ピンホールの像は倒立で、倍率は約 " + PL.fmt(scale, 2) + " 倍", (x, screenDistance) => screenDistance / x),
    "rgb-color-mixing": lab("rgb", ["赤の光の強さ R", 0, 100, 76, "%", 1, 0], ["緑の光の強さ G", 0, 100, 54, "%", 1, 0], "感じる明るさ Y", "%", (red, green, blue) => 0.2126 * red + 0.7152 * green + 0.0722 * blue, (red, green, light) => "感じる明るさ " + PL.fmt(light, 3) + "%。同じ強さで緑が最も明るく、青が最も暗い"),
    "fiber-optics": lab("fiber", ["光ファイバーの長さ", 1, 120, 35, "km", 1, 0], ["曲げの半径", 1, 80, 24, "mm", 1, 0], "伝わる光の強さ", "%", fiber, (length, radius, intensity) => bendLoss(radius) > 1 ? "曲げがきつすぎる：曲がったところから光がもれる" : intensity < 50 ? "距離が長すぎる：増幅器が必要（1 km ごとに 0.2 dB 減る）" : "全反射で光を運び、ほとんどの光が届く", fiber),
    "human-eye": lab("eye", ["物体までの距離", 0.1, 8, 0.5, "m", 0.01, 2], ["水晶体の焦点距離", 0.016, 0.024, 0.0192, "m", 0.0001, 4], "像ができる距離", "cm", (objectDistance, focal) => 100 / (1 / focal - 1 / objectDistance), (objectDistance, focal, image) => Math.abs(image - 2) < 0.03 ? "像がちょうど網膜の上にでき、はっきり見える" : image < 2 ? "像が網膜の前にできる：近視の状態で、凹レンズのめがねが必要" : "像が網膜の後ろにできる：遠視や老眼の状態で、凸レンズのめがねが必要", (x, focal) => 100 / (1 / focal - 1 / x)),
    "camera-exposure": lab("camera", ["F 値 N", 1.4, 22, 5.6, "", 0.1, 1], ["シャッター時間", 0.001, 2, 0.08, "s", 0.001, 3], "露出（相対値）", "", (fNumber, time) => time * 100 / (fNumber * fNumber), (fNumber, time, exposure) => exposure < 0.3 ? "露出が少なめで、暗く写りそう" : exposure > 1.4 ? "露出が多めで、明るい所が白とびしそう" : "露出はちょうどよい範囲", (x, time) => time * 100 / (x * x))
  };

  const label = (ctx, x, y, title, value, color) => PL.apparatus.readoutPill(ctx, x, y, title, value, color, 156);

  /* ---------- 場景共用小工具 ---------- */
  const AP = PL.apparatus;
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const fr = (v, r) => clamp((v - r[1]) / Math.max(1e-9, r[2] - r[1]), 0, 1);
  const isL = () => PL.theme.isLight();
  const noteC = (ctx, col, x, y, w, h) => PL.theme.note(ctx, col, x, y, w, h);
  const TX = (ctx, str, x, y, size, align, color, w) => D.text(ctx, str, x, y, { color: color || PL.col("text"), size: size || 11, align: align || "left", weight: w === 0 ? "400" : "700" });
  const SC = {};

  /* 混合熱水與冷水：熱水放熱、冷水吸熱，最後停在同一個平衡溫度 */
  SC["calorimetry-mixing"] = k => {
    const { ctx, W, H, a: Th, b: Tc, t, s, c, v: Te, st } = k;
    const benchY = H * 0.84;
    AP.labRoom(ctx, W, H, benchY, {});
    const hx = W * 0.094, cx2 = W * 0.269, kx = W * 0.476, bw = 82*s, bh = 101*s;
    const hp = AP.hotPlate(ctx, hx, benchY, 92 * s, (Th - 30) / 70);
    AP.beaker(ctx, hx, hp, bw, bh, 0.77, "#e8785a");
    AP.heatWaves(ctx, hx - bw / 2, hp - bh - 4 * s, bw, 50 * s, t, (Th - 50) / 48);
    AP.thermometer(ctx, hx + bw * 0.28, hp - bh - 44 * s, hp - 10 * s, 8 * s, Th / 100);
    AP.beaker(ctx, cx2, benchY, bw, bh, 0.55, "#6fb7e0");
    AP.thermometer(ctx, cx2 + bw * 0.28, benchY - bh - 44 * s, benchY - 10 * s, 8 * s, Tc / 100);
    // 把手抓兩支溫度計的液柱頂：上下拖就是設定熱水、冷水的初溫
    [[hx, hp, Th, 0], [cx2, benchY, Tc, 1]].forEach(q => { const yT = q[1] - bh - 44 * s, yB = q[1] - 10 * s;
      put(st, q[3], q[0] + bw * 0.28, Math.max(thY(yT, yB, 8 * s, q[2] / 100), yT + 10), (x, y) => 100 * thF(yT, yB, 8 * s, y)); });
    const hot=PL.col("danger"),cold=PL.col("accent-2");
    for (const [x,b,T,col,name] of [[hx,hp,Th,hot,"お湯 1.4m"],[cx2,benchY,Tc,cold,"冷水 m"]]){
      TX(ctx,T+"°C",x,b-bh-65*s,12,"center",col);
      TX(ctx,W<430?(T===Th?"1.4 m":"m"):name,x,benchY+33*s,11,"center",col);
    }
    const q0=clamp(k.once(7.2)/7,0,1), at=T=>Te+(T-Te)*Math.exp(-q0/.16);
    k.cv.state={q:q0};
    // 杯蓋下兩支溫度計分別測量尚未混勻的兩部分。
    const top = benchY-116*s, probeTop=top-70;
    AP.calorimeter(ctx,kx,benchY,120*s,116*s,.8,"#ae96ae",at(Tc)/100);
    AP.thermometer(ctx,kx-22*s,probeTop,top+10,9,at(Th)/100);
    TX(ctx,"断熱容器",kx,benchY+33*s,11,"center");
    TX(ctx,PL.fmt(at(Th),1)+"°C",kx,probeTop-45*s,11,"center",hot);
    TX(ctx,PL.fmt(at(Tc),1)+"°C",kx,probeTop-15*s,11,"center",cold);
    for(const [x,y,col] of [[hx,H*.267,hot],[cx2,H*.34,cold]]){
      D.line(ctx,x,y+12*s,x,y,col,1.9);
      D.arrow(ctx,x,y,kx-65*s,y,{color:col,width:2,head:7});
    }
    const x0 = W * 0.6, y0 = 60 * s, cw = W - x0 - 16 * s, ch = benchY - y0 - 24 * s;
    AP.infoCard(ctx, x0, y0, cw, ch);
    const gx0 = x0 + Math.max(36 * s, 34), gx1 = x0 + cw - 14 * s, gy0 = y0 + 54*s, gy1 = y0 + ch - 41*s;
    const X = q => gx0 + q * (gx1 - gx0), Y = T => gy1 - T / 100 * (gy1 - gy0);
    TX(ctx, "平衡 " + PL.fmt(Te,1) + "°C", x0 + 14*s, y0 + 26*s, 10.5);
    ctx.strokeStyle = PL.theme.pale(0.45); ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(gx0, gy0 - 4 * s); ctx.lineTo(gx0, gy1); ctx.lineTo(gx1, gy1); ctx.stroke();
    [0, 50, 100].forEach(T => TX(ctx, T + "°", gx0 - 6 * s, Y(T) + 4, 9, "right", PL.col("text-dim"), 0));
    TX(ctx, "時間 →", gx1, gy1 + 29 * s, 9.5, "right", PL.col("text-dim"), 0);
    D.line(ctx, gx0, Y(Te), gx1, Y(Te), PL.col("text-dim"), 1, [4, 4]);
    [[Th, "#e0473c"], [Tc, "#2f7fd8"]].forEach(p => {
      const T = q => Te + (p[0] - Te) * Math.exp(-q / 0.16);
      ctx.save(); ctx.strokeStyle = p[1]; ctx.globalAlpha = 0.25; ctx.lineWidth = 2; ctx.beginPath();
      for (let i = 0; i <= 60; i++) { const q = i / 60; i ? ctx.lineTo(X(q), Y(T(q))) : ctx.moveTo(X(q), Y(T(q))); } ctx.stroke();
      ctx.globalAlpha = 1; ctx.lineWidth = 2.4; ctx.beginPath();
      for (let i = 0; i <= 60; i++) { const q = q0 * i / 60; i ? ctx.lineTo(X(q), Y(T(q))) : ctx.moveTo(X(q), Y(T(q))); } ctx.stroke();
      ctx.fillStyle = p[1]; ctx.beginPath(); ctx.arc(X(q0), Y(T(q0)), 4 * s, 0, PL.TAU); ctx.fill(); ctx.restore();
      if (p[0] === Th) k.obj(X(q0), Y(T(q0)));
    });
    TX(ctx, W<430?"1.4 (Tₕ − T) = T − Tc":"1.4m·c·(Tₕ − T) = m·c·(T − Tc)", W - 16*s,Math.min(42*s,probeTop-45*s-16),11,"right");
    TX(ctx, q0===0 ? "1.4 |ΔTₕ| = |ΔTc|" : "1.4 × " + PL.fmt(Th-at(Th),1) + " ≈ " + PL.fmt(at(Tc)-Tc,1) + " °C", x0+cw/2,benchY+33*s,11,"center");
    label(ctx, 20, 18, "熱平衡の温度", PL.fmt(Te, 1) + " °C", c);
  };

  /* 弦上的波：一端掛砝碼拉緊繩子，撥一下產生脈衝；張力越大、線越細，波跑得越快 */
  SC["string-wave-speed"] = k => {
    const { ctx, W, H, a: T, b: mu, t, s, c, v, cfg, st } = k;
    const benchY = H * 0.67;
    AP.labRoom(ctx, W, H, benchY, {});
    const x0 = W * 0.1, x1 = W * 0.84, sy = benchY - 95 * s, Ls = x1 - x0, pr = 13 * s;
    AP.standRod(ctx, x0 - 14 * s, benchY, sy - 40 * s);
    AP.clampHead(ctx, x0 - 14 * s, sy, 20 * s, 0);
    AP.steel(ctx, x1 - 6 * s, sy + pr, 12 * s, benchY - sy - pr, 10);
    const tv = clamp(2.6 - 1.0 * Math.log10(v / 9), 0.4, 2.6), u = k.once(tv + 0.3) / tv, xp = x0 + u * Ls;
    const sw = (1.2 + 4 * fr(mu, cfg.b)) * s, col = mu < 1 ? "rgb(238,238,232)" : mu < 5 ? "rgb(220,194,140)" : "rgb(172,122,70)";
    const m = T / 9.8, nd = clamp(Math.round(m / 2), 1, 12), hy = sy + pr, dw = 36 * s;
    const hgTop = benchY + 6*s;
    AP.cord(ctx, x1 + pr, hy, x1 + pr, hgTop);
    for (let i = 0; i < nd; i++) AP.weight(ctx, x1 + pr, hgTop + 6 * s + i * 7 * s, dw, 6.5 * s, null);
    // 把手在砝碼串底端：每片約 2 kg（19.6 N），往下拉就是多掛幾片
    put(st, 0, x1 + pr, hgTop + 3 * s + T / 19.6 * 7 * s, (x, y) => (y - hgTop - 3 * s) / (7 * s) * 19.6);
    AP.pulley(ctx, x1, hy, pr);
    ctx.save(); ctx.lineCap = "round"; ctx.strokeStyle = "rgba(40,30,20,0.5)"; ctx.lineWidth = sw + 1.5; ctx.beginPath();
    const yAt = x => sy - (u <= 1 ? 18 * s * Math.exp(-Math.pow((x - xp) / (24 * s), 2)) : 0);
    if (u <= 1) k.obj(xp, sy - 18 * s);
    for (let x = x0; x <= x1; x += 3) { const y = yAt(x); x === x0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y); }
    ctx.lineTo(x1 + pr * 0.2, sy); ctx.stroke(); ctx.strokeStyle = col; ctx.lineWidth = sw; ctx.stroke(); ctx.restore();
    AP.hand(ctx, x0 + 18 * s, sy + 16 * s, 1, 0.75 * s, { ang: -0.5 - (u < 0.08 ? 0.5 : 0) });
    [0.32, 0.78].forEach((q, i) => {
      const gx = x0 + q * Ls, lit = u >= q;
      ctx.fillStyle = "rgb(46,50,58)"; ctx.fillRect(gx - 8 * s, sy - 30 * s, 16 * s, 8 * s); ctx.fillRect(gx - 8 * s, sy + 14 * s, 16 * s, 8 * s); ctx.fillRect(gx - 8 * s, sy - 30 * s, 4 * s, 52 * s);
      ctx.fillStyle = lit ? "rgb(90,240,120)" : "rgb(200,60,50)"; ctx.beginPath(); ctx.arc(gx + 3 * s, sy - 26 * s, 2.5 * s, 0, PL.TAU); ctx.fill();
      AP.steel(ctx, gx - 2 * s, sy + 22 * s, 4 * s, benchY - sy - 22 * s, 10);
      TX(ctx, "光ゲート " + (i ? "B" : "A"), gx, sy - 38 * s, 10, "center", null, 0);
    });
    const dt = 1200/v * (u<.32 ? 1 : Math.min(1,(u-.32)/.46));
    const clockWidth=Math.min(.43*Ls,Math.max(112,154*s)),clockHeight=Math.max(19,26*s);
    AP.lcd(ctx, x0+.55*Ls-clockWidth/2, benchY-clockHeight-5*s,clockWidth,clockHeight,
      (u<.32?"予測 ":"Δt ") + PL.fmt(dt, dt < 10 ? 2 : 1) + " ms", { color:"rgb(255,200,110)",align:"center" });
    const y=sy-76*s;
    D.line(ctx,x0+.32*Ls,y,x0+.78*Ls,y,c,1.6);
    for(const a of [.32,.78]) D.line(ctx,x0+a*Ls,y-5*s,x0+a*Ls,y+22*s,c);
    TX(ctx, "A→B の距離 1.2 m（アニメーションはスロー）", x0 + 0.55 * Ls, y-12*s, 10, "center", PL.col("text-dim"), 0);
    TX(ctx, "張力 T = " + PL.fmt(T, 0) + " N（およそ " + PL.fmt(m, 1) + " kg）", x1 - 31 * s, benchY + 34 * s, 11, "right");
    TX(ctx, "線密度 μ = " + PL.fmt(mu, 1) + " g/m（" + (mu < 1 ? "つり糸" : mu < 5 ? "木綿の糸" : "太いロープ") + "）", W - 16 * s, 44 * s, 11, "right");
    TX(ctx, "v = √(T/μ) = " + PL.fmt(v, 1) + " m/s", W - 16 * s, 64 * s, 12.5, "right");
    label(ctx, 20, 18, "波の速さ v", PL.fmt(v, 1) + " m/s", c);
    if(!st.teaching)return;
    // A separate length of the same string is clamped at both ends.
    // The two timing gates above are not the fixed ends of this mode.
    const xx=W*.055, yy=H*.795, width=W*.716, height=H*.18;
    D.rect(ctx,xx,yy,width,height,{fill:"#152a40",stroke:"#476882",r:6});
    const scale=Ls*.46/1.2, lo=xx+width*.95-scale, hi=lo+scale, mid=yy+height/2;
    D.line(ctx,lo,mid,hi,mid,"#8197ad",1,[3,3]);
    for(const [sign,col] of [[1,"#738aa5"],[-1,"#80edda"]]){
      ctx.beginPath();
      for(let j=0;j<=48;j++){
        const x=lo+j*scale/48,y=mid+sign*height*.33*Math.sin(j*Math.PI/48);
        j?ctx.lineTo(x,y):ctx.moveTo(x,y);
      }
      ctx.strokeStyle=col;ctx.lineWidth=sign===1?1.2:2;ctx.stroke();
    }
    for(const x of [lo,hi])D.disc(ctx,x,mid,3.6,{fill:"#ffce77"});
    TX(ctx,"別の弦 · 1 m",xx+width*.055,yy+.41*height,10.5,"left","#d8e9ff");
    TX(ctx,"f₁ = "+PL.fmt(v/2,1)+" Hz",xx+width*.055,yy+.83*height,11,"left","#80edda");
  };

  /* 聲音的三要素：訊號產生器推動喇叭，空氣分子疏密傳到麥克風，示波器看頻率與振幅 */
  const NOTE = ["C", "C♯", "D", "D♯", "E", "F", "F♯", "G", "G♯", "A", "A♯", "B"], SOL = ["do", "do♯", "re", "re♯", "mi", "fa", "fa♯", "sol", "sol♯", "la", "la♯", "si"];
  SC["sound-properties"] = k => {
    const { ctx, W, H, a: f, b: A, t, s, c, v: db, cfg, st } = k;
    // Reserve an uninterrupted strip below the instruments for the keyboard and captions.
    const compact = W < 520, benchY = Math.min(H * .67, H - 80);
    AP.labRoom(ctx, W, H, benchY, {});
    const gw = Math.min(W * .232, Math.max(108, 128 * s)), gh = Math.min(benchY * .34, Math.max(45, 64 * s));
    const gx = W * .022, gy = benchY - gh - 2;
    const gen = AP.powerSupply(ctx, gx, gy, gw, gh, PL.fmt(f, 0) + " Hz", { color: "rgb(130,230,255)", knob: fr(f, cfg.a) });
    TX(ctx, "発振器", gx + gw / 2, gy - 6, 11, "center");
    const spx = W * .302, spy = benchY - 44 * s, pa = A/2, phase = f*t/500;
    AP.cable(ctx, [gen.red, { x: gen.red.x + 10 * s, y: benchY - 4 * s }, { x: spx - 20 * s, y: benchY - 4 * s }], "rgb(186,54,48)", 2.4 * s, 3);
    AP.speaker(ctx, spx, spy, 1.15 * s, -Math.sin(TAU*phase)*pa, 1);
    const mcx = W * 0.49, lam = 343 / f * 90 * s, x0 = spx + 18 * s, gap = Math.min(8*s,lam/4), amp = pa*Math.min(7*s,lam*.14);
    ctx.fillStyle = PL.theme.isLight() ? "rgba(40,70,110,0.55)" : "rgba(200,220,245,0.55)";
    for (let x = x0; x < mcx - 16 * s; x += gap) for (let j = 0; j < 9; j++) {
      const y = spy - 36 * s + j * 9 * s + ((x * 7 + j * 13) % 5), dx = amp * Math.sin(PL.TAU * ((x - x0) / lam - phase));
      ctx.fillRect(x + dx - 1.1, y - 1.1, 2.2, 2.2);
    }
    AP.microphone(ctx, mcx, benchY, 58 * s, -1);
    const ox = W * .602, ow = W - ox - 16 * s, oy = Math.max(24, 31*s), oh = benchY - oy - 2;
    const scr = AP.oscilloscope(ctx, ox, oy, ow, oh, {});
    const input = scr.ports[0], leadY = benchY + 2;
    AP.cable(ctx,[{x:mcx,y:benchY-3*s},{x:mcx+16*s,y:leadY},{x:input.x,y:leadY},input],"#657487",Math.max(1.9,2.3*s),1);
    TX(ctx, "オシロスコープ", ox + ow/2, oy - 6, 12, "center");
    const cyc=f*.005, ym=scr.y+(scr.h+15)/2;
    const amplitude=Math.max(1,(scr.h-25)/2);
    const ya = pa * amplitude;
    // Power-supply insets and knob size track its actual housing, including on a phone.
    const unit = Math.max(.6, Math.min(1, gw/116, gh/56)), knob = clamp(gh*.15, 5*unit, 10);
    put(st, 0, gx + gw - 11*unit - knob, gy + 10*unit + clamp(gh*.36, 12*unit, 24)/2);
    // A stable calibration cursor remains available even if the 5 ms
    // window contains less than a cycle and no crest is visible.
    const cursor=scr.x+scr.w*.82;
    put(st,1,cursor,ym-ya,(x,y)=>2*(ym-y)/amplitude);
    D.line(ctx,scr.x,ym,scr.x+scr.w,ym,"#61a998",.85,[3,3]);
    D.line(ctx,cursor,ym,cursor,ym-ya,"#80ffdb",1.5);
    ctx.save(); ctx.strokeStyle = "rgb(255,226,90)"; ctx.shadowColor = "rgba(255,226,90,0.8)"; ctx.shadowBlur = 5; ctx.lineWidth = 2; ctx.beginPath();
    for (let i = 0; i <= 240; i++) { const q = i / 240, x = scr.x + q * scr.w, y = ym - ya * Math.sin(PL.TAU * (q * cyc - phase)); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
    ctx.stroke(); ctx.restore();
    D.disc(ctx,cursor,ym-ya,3.4,{fill:"#80ffdb",stroke:"#0a4644"});
    D.text(ctx, "5 ms   n=" + PL.fmt(cyc, 1), scr.x + scr.w/2, scr.y + 13, {
      align:"center", maxWidth:scr.w, color:"#b2f4d1", size:11, halo:false });
    const levelW = Math.min(W*.202, Math.max(76, 100*s)), levelH = Math.max(21, 26*s);
    const levelY = benchY - Math.max(108*s, 51) - levelH;
    AP.lcd(ctx, mcx - levelW/2, levelY, levelW, levelH, PL.fmt(db, 1) + " dB", { color: "rgb(255,190,110)", align:"center" });
    TX(ctx, "騒音計", mcx, levelY - 6, 11, "center");
    TX(ctx, "λ = "+PL.fmt(343/f,2)+" m", Math.min(W*.277, mcx - levelW/2 - 47), levelY - 5, 12, "center");
    const n = Math.round(12 * Math.log2(f / 440)) + 57, pc = ((n % 12) + 12) % 12, oct = Math.floor(n / 12);
    const panelY = benchY + 7, panelH = Math.min(117, H - panelY - 7);
    const kx0 = W*.028 + 5, ky0 = panelY + 8, kw = W*.219/7, kh = panelH - 16;
    const wk = [0, 2, 4, 5, 7, 9, 11], bk = [[1, 1], [3, 2], [6, 4], [8, 5], [10, 6]];
    AP.infoCard(ctx, W*.02, panelY, W*.96, panelH);
    wk.forEach((p, i) => { ctx.fillStyle = p === pc ? "rgb(255,196,90)" : "rgb(252,252,248)"; ctx.fillRect(kx0 + i * kw, ky0, kw - 1.5, kh); ctx.strokeStyle = "rgba(40,40,40,0.5)"; ctx.lineWidth = 1; ctx.strokeRect(kx0 + i * kw, ky0, kw - 1.5, kh); });
    bk.forEach(b => { ctx.fillStyle = b[0] === pc ? "rgb(255,160,60)" : "rgb(30,30,34)"; ctx.fillRect(kx0 + b[1] * kw - kw * 0.3, ky0, kw * 0.6, kh * 0.6); });
    const x = kx0 + 7*kw + 13, width = W*.98 - x - 7;
    const pitch = "いちばん近い音：" + NOTE[pc] + oct + "（" + SOL[pc] + "）";
    const rows = [pitch, compact ? "振動数は音の高さ、振幅は大きさに影響" : "振動数で音の高さが、振幅で音の大きさが決まる", "振幅 ×2 → 音圧レベル 約 +6 dB"];
    rows.forEach((text,j) => D.text(ctx, text, x, panelY + panelH * (.21 + .30*j), {
      size:j ? 12 : 14, weight:j ? "500" : "700", baseline:"middle", color:PL.col("text"), maxWidth:width, halo:false }));
    label(ctx, 20, 18, "音の強さのレベル", PL.fmt(db, 1) + " dB", c);
  };

  /* 回聲定位：蝙蝠發出超音波，碰到飛蛾反彈回來；d = vt/2 */
  function bat(ctx, x, y, k, ph) {
    const w = 0.35 + 0.65 * Math.abs(Math.cos(ph));
    ctx.save(); ctx.translate(x, y); ctx.fillStyle = "rgb(62,50,66)";
    [-1, 1].forEach(sd => { ctx.beginPath(); ctx.moveTo(-8 * k, 0); ctx.lineTo(-18 * k, sd * 18 * k * w); ctx.quadraticCurveTo(-10 * k, sd * 14 * k * w, -4 * k, sd * 32 * k * w); ctx.quadraticCurveTo(0, sd * 20 * k * w, 6 * k, sd * 26 * k * w); ctx.quadraticCurveTo(6 * k, sd * 10 * k * w, 8 * k, 0); ctx.closePath(); ctx.fill(); });
    ctx.fillStyle = "rgb(84,68,86)"; ctx.beginPath(); ctx.ellipse(0, 0, 12 * k, 6 * k, 0, 0, PL.TAU); ctx.fill();
    ctx.beginPath(); ctx.arc(12 * k, -1 * k, 5.5 * k, 0, PL.TAU); ctx.fill();
    ctx.beginPath(); ctx.moveTo(10 * k, -5 * k); ctx.lineTo(9 * k, -12 * k); ctx.lineTo(13 * k, -6 * k); ctx.moveTo(14 * k, -5 * k); ctx.lineTo(16 * k, -11 * k); ctx.lineTo(17 * k, -4 * k); ctx.fill();
    ctx.fillStyle = "rgb(255,220,120)"; ctx.beginPath(); ctx.arc(14.5 * k, -2 * k, 1.2 * k, 0, PL.TAU); ctx.fill();
    ctx.restore();
  }
  SC["echo-ultrasound"] = k => {
    const { ctx, W, H, a: te, b: vs, t, s, c, v: d, st } = k;
    const gy = H * 0.88;
    AP.outdoor(ctx, W, H, gy, { t, hills: true, sunX: W * 0.5 });
    for (let i = 0; i < 7; i++) AP.tree(ctx, 20 * s + i * W / 6.5, gy + 2, (70 + (i % 3) * 22) * s, 5 + i);
    const bx = W * 0.1, by = H * 0.49, mx = bx + 50 * s + Math.sqrt(d / 36) * (W * 0.82 - 50 * s), my = by + Math.sin(t * 1.3) * 6 * s, D2 = mx - bx - 16 * s;
    const cyc = clamp(1 + 10 * te, 1, 3), u = k.once(cyc) / cyc;
    // 拖飛蛾改距離 d，再換回回波時間 t = 2d/v（mx 用 √d 刻度）
    put(st, 0, mx, by, x => { const q = clamp((x - bx - 50 * s) / (W * 0.82 - 50 * s), 0, 1); return 72 * q * q / vs; });
    ctx.save(); ctx.lineWidth = 2;
    for (let j = 0; j < 3; j++) {
      const q = u * 2 - j * 0.06;
      if (q > 0 && q < 1) { ctx.strokeStyle = `rgba(255,170,60,${(0.9 - j * 0.25).toFixed(2)})`; ctx.beginPath(); ctx.arc(bx + 16 * s, by, q * D2, -0.4, 0.4); ctx.stroke(); }
      if (q > 1 && q < 2) { ctx.strokeStyle = `rgba(80,210,255,${(0.9 - j * 0.25).toFixed(2)})`; ctx.beginPath(); ctx.arc(mx, my, (q - 1) * D2, Math.PI - 0.4, Math.PI + 0.4); ctx.stroke(); }
    }
    ctx.restore();
    ctx.save();
    if (!isL()) {
      ctx.shadowColor="rgba(196,224,255,.87)";
      ctx.shadowBlur=6*s;
    }
    bat(ctx, bx, by, 1.4 * s, t * 14);
    ctx.restore();
    ctx.save(); ctx.translate(mx, my); ctx.scale(1.45,1.45);
    const mw = .5+.5*Math.abs(Math.sin(t*22));
    for(const d of [-1,1]) D.line(ctx,-5*s,0,-11*s,d*6*s,"#60452b");
    ctx.fillStyle = "rgb(214,190,150)"; [-1, 1].forEach(sd => { ctx.beginPath(); ctx.ellipse(-2 * s, sd * 6 * s * mw, 5 * s, 6 * s * mw + 1, sd * 0.4, 0, PL.TAU); ctx.fill(); });
    ctx.fillStyle = "rgb(120,96,70)"; ctx.beginPath(); ctx.ellipse(0, 0, 7 * s, 2.5 * s, 0, 0, PL.TAU); ctx.fill(); ctx.restore();
    // Keep both halves of the measured interval on one time scale. The
    // launch and return labels have their own line below the playhead.
    const left = W < 500 ? 10 : Math.max(W*.34, 157);
    const cw = Math.min(W - left - 10, Math.max(300, 388*s)), ch = Math.max(51, 60*s);
    const x0 = W - cw - Math.max(9,16*s), y0 = Math.max(6,10*s);
    AP.infoCard(ctx, x0, y0, cw, ch);
    const tx0 = x0 + 12, tx1 = x0 + cw - 12, ty = y0 + ch*.49, mid = (tx0 + tx1)/2;
    const out = isL() ? "#9d4207" : "#ffbd76", back = isL() ? "#006287" : "#6edaff";
    const ms = PL.fmt(te*500,1)+" ms";
    TX(ctx, "→ "+ms, (tx0+mid)/2, ty-8, 11, "center", out);
    TX(ctx, ms+" ←", (mid+tx1)/2, ty-8, 11, "center", back);
    ctx.fillStyle = PL.theme.pale(.22); ctx.fillRect(tx0, ty-2, tx1-tx0, 4);
    ctx.fillStyle = out; ctx.fillRect(tx0, ty-2, (mid-tx0)*Math.min(u*2,1), 4);
    if (u>.5) { ctx.fillStyle=back; ctx.fillRect(mid, ty-2, (tx1-mid)*(2*u-1), 4); }
    D.line(ctx,mid,ty-5,mid,ty+5,PL.col("text-dim"),1.5);
    ctx.fillStyle=PL.col("text"); ctx.beginPath(); ctx.arc(tx0+(tx1-tx0)*u,ty,4,0,PL.TAU); ctx.fill();
    const row=ty+ch*.38;
    TX(ctx,"出した",tx0,row,11,"left",null,0);
    D.text(ctx,"反射音を受け取った：t = "+PL.fmt(te*1000,0)+" ms",tx1,row,{
      size:11,align:"right",weight:"700",maxWidth:tx1-tx0-59,color:PL.col("text")});
    for(const d of [-1,1]){
      const l=bx+22*s,r=mx-18*s;
      D.arrow(ctx,d>0?l:r,by-d*9*s,d>0?r:l,by-d*9*s,{color:d>0?out:back,dash:[4,4],head:6});
    }
    const heading = u<.5 ? "超音波を出す →" : "← 反射音";
    const headingX = clamp((bx+mx)/2, W*.264, W*.76);
    TX(ctx, heading, headingX, Math.max(y0+ch+17,by-Math.min(48*s,H*.119)), 12, "center", u<.5?out:back);
    const yd=by+H*.145;
    for(const [x,z] of [[bx+16*s,mx],[mx,bx+16*s]]) D.arrow(ctx,x,yd,z,yd,{color:PL.col("text"),width:1.4,head:6});
    const distance = "d = vt / 2 = " + PL.fmt(d, 2) + " m";
    const speed = "音の速さ " + PL.fmt(vs, 0) + " m/s（気温 約 " + PL.fmt((vs - 331) / 0.6, 0) + "°C）";
    const stacked = D.labelWidth(ctx,distance,13,"700")+D.labelWidth(ctx,speed,12,"500")+50>W;
    const barW = Math.min(W-20,stacked?307:514), barH = stacked?48:34, barX = (W-barW)/2, barY = yd+11;
    AP.infoCard(ctx, barX, barY, barW, barH);
    D.text(ctx,distance,stacked?W/2:barX+14,barY+(stacked?18:22),{size:13,align:stacked?"center":"left",color:PL.col("text"),weight:"700",halo:false});
    D.text(ctx,speed,stacked?W/2:barX+barW-14,barY+(stacked?38:22),{size:12,align:stacked?"center":"right",color:PL.col("text"),halo:false});
    label(ctx, 20, 18, "障害物までの距離", PL.fmt(d, 2) + " m", c);
  };

  /* 地震與隔震：地面左右搖晃，建築坐在橡膠隔震墊上；地面頻率接近建築的自然頻率就會共振 */
  SC["seismic-waves"] = k => {
    const { ctx, W, H, a: f, b: Tb, t, s, c, v: R, cfg, st } = k;
    const L = isL(), gy = H * 0.8;
    AP.outdoor(ctx, W, H, gy, { t, city: true, hills: true, sunX: W * 0.6 });
    const r=f*Tb, lag=Math.atan2(.3*r,1-r*r)-Math.atan(.3*r);
    const ph=TAU*f*t/2, ag=8*s, xg=ag*Math.sin(ph), xb=R*ag*Math.sin(ph-lag);
    const bx = W * 0.26, bw = 150 * s, nF = 8, fh = 26 * s, padH = (8 + 26 * fr(Tb, cfg.b)) * s, fy = gy - 12 * s;
    ctx.fillStyle = L ? "#b9b4aa" : "#55524c"; ctx.fillRect(bx - bw / 2 - 26 * s + xg, fy, bw + 52 * s, 16 * s);
    for (let i = 0; i < 4; i++) {
      const px = bx - bw / 2 + 14 * s + i * (bw - 28 * s) / 3, pw = 22 * s, x0 = px + xg, x1 = px + xb;
      AP.poly(ctx, [{ x: x0 - pw / 2, y: fy }, { x: x0 + pw / 2, y: fy }, { x: x1 + pw / 2, y: fy - padH }, { x: x1 - pw / 2, y: fy - padH }], "rgb(52,54,60)");
      ctx.strokeStyle = "rgba(200,204,210,0.6)"; ctx.lineWidth = 1;
      for (let j = 1; j < 4; j++) { const q = j / 4; ctx.beginPath(); ctx.moveTo(x0 - pw / 2 + (x1 - x0) * q, fy - padH * q); ctx.lineTo(x0 + pw / 2 + (x1 - x0) * q, fy - padH * q); ctx.stroke(); }
    }
    const baseY = fy - padH;
    // 地面的雙箭頭（搖晃頻率）與最右邊那顆隔震墊（墊越厚週期越長）
    put(st, 0, bx - 30 * s, gy + 30 * s); put(st, 1, bx + 61 * s, fy - padH / 2);
    for (let i = 0; i < nF; i++) {
      const y1 = baseY - i * fh, off = xb;
      ctx.fillStyle = i % 2 ? (L ? "#dfd6c6" : "#46464e") : (L ? "#e9e1d2" : "#4e4e56"); ctx.fillRect(bx - bw / 2 + off, y1 - fh, bw, fh);
      for (let j = 0; j < 5; j++) { ctx.fillStyle = L ? "rgba(110,160,205,0.85)" : ((i + j) % 3 ? "rgba(40,56,80,0.95)" : "rgba(255,210,120,0.8)"); ctx.fillRect(bx - bw / 2 + off + 10 * s + j * 27 * s, y1 - fh + 7 * s, 16 * s, 12 * s); }
    }
    noteC(ctx, L ? "#e4dccd" : "#4a4a52", bx - bw / 2, baseY - nF * fh, bw, nF * fh);
    ctx.fillStyle = L ? "#8a7f70" : "#2e2e34"; ctx.fillRect(bx - bw / 2 - 4 * s + xb, baseY - nF * fh - 6 * s, bw + 8 * s, 6 * s);
    const ry=baseY-nF*fh-17*s;
    for(const [y,u,a] of [[ry,xb,R],[gy+19*s,xg,1]]){
      D.line(ctx,bx-ag*a,y,bx+ag*a,y,c,2);
      D.disc(ctx,bx+u,y,4*s,{fill:c,stroke:"#fff"});
    }
    ctx.save(); ctx.strokeStyle = L ? "rgba(110,80,50,0.55)" : "rgba(220,200,170,0.4)"; ctx.lineWidth = 1.5;
    for (let i = 0; i < 5; i++) { const x = 30 * s + i * W / 5 + xg * 1.5; ctx.beginPath(); ctx.moveTo(x, gy + 10 * s); ctx.quadraticCurveTo(x + 6 * s, gy + 4 * s, x + 12 * s, gy + 10 * s); ctx.quadraticCurveTo(x + 18 * s, gy + 16 * s, x + 24 * s, gy + 10 * s); ctx.stroke(); }
    ctx.restore();
    D.arrow(ctx, bx + xg - 30 * s, gy + 30 * s, bx + xg + 30 * s, gy + 30 * s, { color: "#e0843a", width: 2.4, head: 7 }); D.arrow(ctx, bx + xg + 30 * s, gy + 30 * s, bx + xg - 30 * s, gy + 30 * s, { color: "#e0843a", width: 2.4, head: 7 });
    // Divide roof displacement amplitude by the base amplitude.
    // A logarithmic x-axis spans the entire attainable f T₀ range.
    const left=W*.52,right=W*.96,top=H*.23,bottom=H*.49;
    const X=q=>left+(right-left)*Math.log10(q/.04)/3,Y=q=>bottom-(bottom-top)*q/4;
    const accent=R>2?"#ffab72":R<1?"#72efd8":"#eff3ff";
    D.rect(ctx,left-15,Math.max(8,top-42),right-left+26,bottom-Math.max(8,top-42)+42,
      {fill:"#142539",stroke:"#566d84",r:8});
    TX(ctx,"f T₀ = "+PL.fmt(r,2),left-7,top-20,12,"left","#d8e7ff");
    TX(ctx,PL.fmt(R,2)+" ×",right+3,top-20,13,"right",accent);
    D.line(ctx,left,Y(1),right,Y(1),"#daaa59",1.3,[4,3]);
    D.line(ctx,left,bottom,right,bottom,"#7995ad",1);
    for(const q of [.1,1,10]){
      const x=X(q);
      D.line(ctx,x,top,x,bottom+3,"#526d87",1);
      TX(ctx,String(q),x,bottom+15,10,"center","#cde0f5");
    }
    ctx.save();ctx.strokeStyle="#a7d4ff";ctx.lineWidth=2;ctx.beginPath();
    for(let i=0;i<=144;i++){
      const q=.04*10**(i/48);
      if(i)ctx.lineTo(X(q),Y(quake(q,1)));else ctx.moveTo(X(q),Y(quake(q,1)));
    }
    ctx.stroke();ctx.restore();
    D.line(ctx,X(r),Y(R),X(r),bottom,accent,1.6);
    D.disc(ctx,X(r),Y(R),4,{fill:accent,stroke:"#101820"});
    TX(ctx,"建物のゆれ ÷ 地面のゆれ",(left+right)/2,bottom+33,11,"center","#dce9ff");
    TX(ctx,"f = "+PL.fmt(f,2)+" Hz",bx+46*s,gy+37*s,12);
    TX(ctx,"T₀ = "+PL.fmt(Tb,2)+" s",bx+bw/2+34*s,fy-padH/2+4,12);
    TX(ctx,R>2?"共振域":R<1?"免震が有効":"振幅の拡大",right,gy+37*s,12,"right",R>2?PL.col("danger"):PL.col("text"));
    label(ctx, 20, 18, "応答（相対値）", PL.fmt(R, 2) + " 倍", c);
  };

  // The teacher compares a 1.7 m subject. Use the same two endpoints in
  // side view and in the inverted front view. No guessed screen distance
  // is written back to the instrument.
  function pinholePortrait(k) {
    const {ctx,W,H,s,st,a:dO,b:dS,v:mag}=k;
    const bench=H*.8, cy=H*.485, xo=W*.105, xs=W*.657;
    const xp=xo+(xs-xo)*dO/(dO+dS), side=H*.46;
    const objectH=side*.82/Math.max(1,mag), pictureH=objectH*mag;
    const ink=PL.col("text"), red=PL.col("danger"), blue=PL.col("accent-2");
    AP.labRoom(ctx,W,H,bench,{});
    const person={pose:"walk",phase:1.15,shirt:"#d54f28",pants:"#245578"};
    AP.steel(ctx,xo-12*s,cy+objectH/2,24*s,bench-cy-objectH/2,-8);
    AP.person(ctx,xo,cy+objectH/2,objectH,person);
    TX(ctx,"1.7 m",xo,cy-objectH/2-10*s,11,"center",ink);
    D.rect(ctx,xp,cy-side/2,xs-xp,side,{fill:isL()?"#e3d6bf":"#30231b",stroke:"#927349"});
    for(const j of [-1,1])AP.steel(ctx,xp-2,cy+j*side/4-side/4+2,4,side/2-4);
    AP.steel(ctx,xs,cy-side/2,5,side);
    D.line(ctx,xo,cy,xs,cy,PL.theme.pale(.42),1,[4,4]);
    for(const j of [-1,1]){
      const y=cy+j*objectH/2, end=cy-j*pictureH/2, color=j<0?red:blue;
      D.line(ctx,xo,y,xs,end,color,1.65);
      D.disc(ctx,xs,end,2.5,{fill:color});
    }
    D.disc(ctx,xp,cy,3,{fill:ink,stroke:isL()?"#fff":"#121e2f",width:1});
    TX(ctx,"ピンホール",xp,cy-side/2-11*s,11,"center",ink);
    put(st,0,xp,cy+side*.3,x=>{const u=clamp((x-xo)/(xs-xo),.02,.98);return u*dS/(1-u);});
    const baseY=bench+10*s;
    for(const a of [xo,xp,xs])D.line(ctx,a,baseY-5*s,a,baseY+5*s,ink,1.4);
    D.line(ctx,xo,baseY,xs,baseY,ink,1.2);
    TX(ctx,"物体までの距離 "+PL.fmt(dO,1)+" m",W*.064,H*.945,11,"left",ink);
    TX(ctx,"像距離 ？",xs,H*.945,11,"right",ink);
    const cx=W*.842, w=.247*W, h=Math.min(side*1.17,H*.55);
    AP.steel(ctx,cx-4*s,cy,8*s,bench-cy);
    const pap=AP.paperScreen(ctx,cx,cy,w,h);
    ctx.save();
    ctx.beginPath();ctx.rect(pap.x,pap.y,w,h);ctx.clip();
    // A 34 cm field of view on both teaching screens. The closest
    // subject needs a wider view, marked as reduced on the frame.
    const ph=h*.83*Math.min(mag,.2)/.2;
    ctx.translate(cx,cy);ctx.rotate(Math.PI);
    AP.person(ctx,0,ph/2,ph,person);
    ctx.restore();
    const x=cx+w*.32;
    D.line(ctx,x,cy-ph/2,x,cy+ph/2,"#224c69",1.2);
    for(const j of [-1,1])D.line(ctx,x-4,cy+j*ph/2,x+4,cy+j*ph/2,"#224c69",1.3);
    TX(ctx,mag>.2?"像面（縮小）":"像面の正面図",cx,pap.y-11*s,11,"center",ink);
    TX(ctx,PL.fmt(170*mag,1)+" cm",cx,H*.945,11,"center",blue);
    TX(ctx,"倍率 = スクリーンまでの距離 ÷ 物体までの距離",W*.46,H*.121,11,"center");
    k.cv.state={portrait:true,objectH,pictureH};
  }

  /* 針孔成像：燭光穿過紙盒上的小孔，在半透明紙上形成倒立的像；像的大小 = 物高 × 光屏距離 ÷ 物距 */
  SC["shadow-pinhole"] = k => {
    const { ctx, W, H, a: dO, b: dS, t, s, c, v: mag, st } = k;
    if(st.teaching)return pinholePortrait(k);
    const benchY=H*.8;
    AP.labRoom(ctx, W, H, benchY, {});
    const xo = W * 0.08, ppm = W * 0.6 / (dO + dS), xp = xo + dO * ppm, xs = xp + dS * ppm, hC = clamp(.2*ppm, 24*s, 92*s);
    const bxh=H*.52, ay=benchY-bxh/2, cb=ay+hC/2+12*s;
    AP.steel(ctx,xo-16*s,cb,32*s,benchY-cb);
    const cd = AP.candle(ctx, xo, cb, { h: hC, r: Math.max(4, hC * 0.14) });
    const top = cd.flameY - 4 * s, bot = cb - 6 * s;
    // 畫面固定燭光到光屏的總長，針孔所在比例 u = dO/(dO+dS)；拖針孔（光屏距離不變）反解物距
    put(st, 0, xp, ay + bxh * 0.3, x => { const u = clamp((x - xo) / (0.6 * W), 0.001, 0.999); return u * dS / (1 - u); });
    D.rect(ctx,xp,ay-bxh/2,xs-xp,bxh,{fill:isL()?"#895e37":"#30231b",stroke:"#ab8455"});
    for(const j of [-1,1]) AP.steel(ctx,xp-2*s,ay+j*bxh/4-bxh/4+2*s,4*s,bxh/2-4*s);
    ctx.save();ctx.beginPath();ctx.rect(0,ay-bxh/2,xs,bxh);ctx.clip();
    for(const y of [top,bot]){
      const end=ay+(ay-y)*mag;
      D.line(ctx,xo,y,xs,end,"#fdc457",1.6);
      D.disc(ctx,xs,end,5*s,{fill:"#ffae39"});
    }
    ctx.restore();
    AP.steel(ctx,xs,ay-bxh/2,5*s,bxh);
    const yd=benchY+18*s;
    for(const [a,b] of [[xo,xp],[xp,xs]]) if(b-a>8*s) D.arrow(ctx,a,yd,b,yd,{color:PL.col("text-dim"),head:5});
    TX(ctx,W<480?"p = "+PL.fmt(dO,1)+" m":"物体までの距離 "+PL.fmt(dO,1)+" m",xo,yd+24*s,11);
    TX(ctx,W<480?"q = "+PL.fmt(dS,2)+" m":"スクリーンまで "+PL.fmt(dS,2)+" m",xs,yd+24*s,11,"right");
    TX(ctx,"ピンホール",xp,ay-bxh/2-12*s,11,"center");
    const iw=W*.25, ix=W*.85, iy=H*.38, hp=mag*iw*.97;
    AP.steel(ctx,ix-4*s,iy,8*s,benchY-iy);
    const pap=AP.paperScreen(ctx,ix,iy,iw,iw);
    ctx.save();ctx.beginPath();ctx.rect(pap.x,pap.y,iw,iw);ctx.clip();
    AP.projectedFlame(ctx,ix,iy,hp,true,1);
    ctx.globalAlpha=1-clamp((.45/dS)**2,.12,1);ctx.fillStyle="#131c29";ctx.fillRect(pap.x,pap.y,iw,iw);ctx.restore();
    TX(ctx,"倒立像",ix,pap.y-12*s,11,"center");
    TX(ctx,W<485?"遠いと暗い":"スクリーンを離すと暗くなる",ix,pap.y+iw+19,11,"center");
    TX(ctx,W<480?"M = q/p = "+PL.fmt(mag,2):"倍率 = スクリーンまでの距離 ÷ 物体までの距離",W*.5,44*s,12,"center");
    label(ctx, 20, 18, "像の倍率", PL.fmt(mag, 2) + " 倍", c);
  };

  /* 色光三原色：紅、綠、藍三盞投射燈打在黑幕上，重疊處相加混色 */
  SC["rgb-color-mixing"] = k => {
    const { ctx, W, H, a: R, b: G, t, s, c, v: Yl, st } = k;
    const B = st.c3, fy = H * 0.9;
    AP.labRoom(ctx, W, H, fy, { bench: "none" }); AP.woodFloor(ctx, W, H, fy);
    const bx0 = 18 * s, by0 = 80 * s, bw = W * 0.6, bh = fy - by0 - 6 * s;
    ctx.fillStyle="#000"; ctx.fillRect(bx0,by0,bw,bh); noteC(ctx,"rgb(0,0,0)",bx0,by0,bw,bh);
    AP.steel(ctx, bx0 - 6 * s, by0 - 16 * s, bw + 12 * s, 10 * s, 8);
    const cx = bx0 + bw / 2, cy = by0 + bh * 0.56, rr = Math.min(bw, bh) * 0.27, off = rr * 0.62;
    const P = [[cx - off * 0.87, cy - off * 0.5, [255, 0, 0], R], [cx + off * 0.87, cy - off * 0.5, [0, 255, 0], G], [cx, cy + off, [0, 0, 255], B]];
    const lamps = [bx0 + bw * 0.2, bx0 + bw * 0.8, bx0 + bw * 0.5];
    ctx.save(); ctx.globalCompositeOperation = "lighter";
    P.forEach((p, i) => {
      const col=a=>`rgba(${p[2]},${a*p[3]/100})`;
      const g = ctx.createRadialGradient(p[0], p[1], rr * 0.2, p[0], p[1], rr);
      g.addColorStop(0, col(1)); g.addColorStop(.85,col(1)); g.addColorStop(1, col(0));
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p[0], p[1], rr, 0, PL.TAU); ctx.fill();
    });
    const PH = ["rgb(255,96,84)", "rgb(96,255,128)", "rgb(120,150,255)"];
    P.forEach((p, i) => {
      const k2 = p[3] / 100; if (k2 < 0.02) return;
      const lx = lamps[i], ly = by0 + 12 * s, gap = 15 * s / Math.max(0.1, k2);
      [-0.55, 0, 0.55].forEach((q, j) => PL.motion.flow(ctx, [[lx + q * 6 * s, ly], [p[0] + q * rr, p[1] + q * rr * 0.25]],
        t * 170 * s + j * gap / 3, { gap, r: 2.2 * s, color: PH[i], glow: 6 }));
    });
    ctx.restore();
    lamps.forEach((lx, i) => { ctx.fillStyle = "rgb(40,42,48)"; AP.rrPath(ctx, lx - 12 * s, by0 - 10 * s, 24 * s, 22 * s, 4 * s); ctx.fill(); ctx.fillStyle = ["rgb(255,70,60)", "rgb(80,255,110)", "rgb(90,120,255)"][i]; ctx.beginPath(); ctx.arc(lx, by0 + 10 * s, 6 * s, 0, Math.PI); ctx.fill(); });
    // 三盞燈旁的調光推桿：把手抓的就是這三個推桿
    // 手機畫面 s 很小，推桿會頂到左上角的讀數卡，至少從 y = 70 開始
    const fy0=by0+25*s,fh=65*s;
    P.forEach((p,i)=>{
      const x=lamps[i]+(i===0?-32:32)*s, y=fy0+fh*(1-p[3]/100);
      D.line(ctx,x,fy0,x,fy0+fh,"#4b5360",6*s);
      D.line(ctx,x,y,x,fy0+fh,PH[i],5*s);
      AP.steel(ctx,x-11*s,y-5*s,22*s,10*s);
      // 中間燈下方正是紅、綠光斑交疊處，將藍燈標籤放到其左上方的黑幕。
      const tx = i === 2 ? lamps[i] - 10 * s : x;
      TX(ctx,"RGB"[i]+" "+p[3]+"%",tx,i === 2 ? fy0 + fh * .35 : fy0 + fh + 24 * s,10,i === 2 ? "right" : "center",PH[i]);
      if(st.grips) st.grips[i].place(x,y);
    });
    st.geo={fy0,fh};
    const [r8,g8,b8]=[R,G,B].map(q=>Math.round(q*255/100)), hex="#"+[r8,g8,b8].map(q=>q.toString(16).padStart(2,"0")).join("").toUpperCase();
    const px = W * 0.68, pw = W - px - 22 * s, py = by0, ph = Math.min(bh, pw * 1.8);
    ctx.fillStyle = "rgb(30,32,38)"; AP.rrPath(ctx, px, py, pw, ph, 14 * s); ctx.fill();
    const sx = px + 8 * s, sy = py + 14 * s, sw = pw - 16 * s, sh = ph - 28 * s;
    ctx.fillStyle = "rgb(8,8,10)"; ctx.fillRect(sx, sy, sw, sh); noteC(ctx, "rgb(8,8,10)", sx, sy, sw, sh);
    const cell = sw / 3, cy2 = sy + 34 * s, chh = sh * 0.42;
    [[r8, 0, 0], [0, g8, 0], [0, 0, b8]].forEach((q, i) => {
      const x = sx + cell * (i + .5);
      ctx.fillStyle = `rgb(${q[0]},${q[1]},${q[2]})`;
      ctx.fillRect(x - cell / 2 + 4 * s, cy2, cell - 8 * s, chh - 16);
      const name = "RGB"[i] + (cell > 55 ? " " + P[i][3] + "%" : "");
      D.text(ctx, name, x, cy2 + chh - 3, { color: PH[i], size: 10.5, align: "center", weight: "700" });
    });
    D.text(ctx, "1 つの画素を拡大", sx + sw / 2, sy + 20 * s, { color: "rgba(220,226,236,0.9)", size: 10, align: "center" });
    ctx.fillStyle = `rgb(${r8},${g8},${b8})`; ctx.fillRect(sx + 10 * s, cy2 + chh + 30 * s, sw - 20 * s, sh - chh - 70 * s);
    D.text(ctx, sw > 133 ? "できた色：" + hex : hex, sx + sw / 2, cy2 + chh + 20 * s, { color: "rgba(220,226,236,0.95)", size: 10.5, align: "center", weight: "700" });
    D.text(ctx,"Y = 0.2126R + 0.7152G + 0.0722B",W-16*s,44*s,
      {color:PL.col("text"),size:12,weight:"700",align:"right",maxWidth:W<500?W-136:W-185});
    if(W<500) TX(ctx,"Y = "+PL.fmt(Yl,3)+" %",9,44*s,11,"left",c);
    else label(ctx, 20, 18, "感じる明るさ Y", PL.fmt(Yl, 3) + " %", c);
  };

  /* 光纖：雷射光在纖芯裡一路全反射前進；距離越長、彎得越急，損耗越大 */
  SC["fiber-optics"] = k => {
    const { ctx, W, H, a: Lk, b: rb, t, s, c, v: I, cfg, st } = k;
    const L = isL(), benchY = H * 0.86;
    AP.labRoom(ctx, W, H, benchY, {});
    const lbx = 26 * s, spx = W * 0.42, spy = benchY - 56 * s, sr = 50 * s, mx = W * 0.8;
    ctx.fillStyle = "rgb(52,58,70)"; AP.rrPath(ctx, lbx, benchY - 46 * s, 92 * s, 46 * s, 6 * s); ctx.fill(); noteC(ctx, "rgb(52,58,70)", lbx, benchY - 46 * s, 92 * s, 46 * s);
    TX(ctx, "レーザー", lbx+46*s,benchY-58*s,11.5,"center");
    ctx.save(); ctx.shadowColor = "rgba(255,60,40,0.9)"; ctx.shadowBlur = 10; ctx.fillStyle = "rgb(255,70,50)"; ctx.beginPath(); ctx.arc(lbx + 92 * s, benchY - 24 * s, 3.5 * s, 0, PL.TAU); ctx.fill(); ctx.restore();
    const wr = (16 + 28 * fr(Lk, cfg.a)) * s;
    AP.cable(ctx, [{ x: lbx + 92 * s, y: benchY - 24 * s }, { x: spx - wr, y: spy }], "rgb(250,200,60)", 3 * s, 8);
    ctx.fillStyle = "rgb(236,196,70)"; ctx.beginPath(); ctx.arc(spx, spy, wr, 0, PL.TAU); ctx.fill();
    ctx.strokeStyle = "rgba(150,110,20,0.6)"; ctx.lineWidth = 1; for (let r = 12 * s; r < wr; r += 3 * s) { ctx.beginPath(); ctx.arc(spx, spy, r, 0, PL.TAU); ctx.stroke(); }
    ctx.strokeStyle = "rgb(70,76,88)"; ctx.lineWidth = 4 * s; ctx.beginPath(); ctx.arc(spx, spy, sr, 0, PL.TAU); ctx.stroke(); AP.brassDisc(ctx, spx, spy, 10 * s);
    AP.steel(ctx, spx - 6 * s, spy + sr, 12 * s, benchY - spy - sr, 10);
    TX(ctx, "光ファイバーの巻き " + PL.fmt(Lk, 0) + " km", spx, spy - sr - 7 * s, 11, "center");
    put(st, 0, spx + wr, spy);
    AP.cable(ctx, [{ x: spx + wr, y: spy }, { x: mx-Math.max(59,67*s), y: benchY - 24 * s }], "rgb(250,200,60)", 3 * s, 8);
    const meterWidth=Math.max(118,134*s),meterTop=benchY-Math.max(46,78*s);
    D.rect(ctx,mx-meterWidth/2,meterTop,meterWidth,benchY-meterTop,{fill:isL()?"#dce6f1":"#384459",stroke:isL()?"#556d8a":"#d5af55",r:6});
    AP.lcd(ctx,mx-meterWidth/2+5,meterTop+5,meterWidth-10,Math.max(19,33*s),
      PL.fmt(I,I<1?2:1)+"%",{align:"center"});
    TX(ctx,"光パワーメーター",mx,benchY-6*s-2,11,"center",isL()?"#132f50":"#ebf4ff");
    D.disc(ctx,mx-meterWidth/2,benchY-24*s,4*s,{fill:"#fb6242"});
    const cx0=24*s,cy0=W<500?12:60*s,cw=W-48*s,ch=spy-sr-45*s-cy0;
    ctx.fillStyle = "rgb(14,18,28)"; AP.rrPath(ctx, cx0, cy0, cw, ch, 10 * s); ctx.fill(); noteC(ctx, "rgb(14,18,28)", cx0, cy0, cw, ch);
    const fy=cy0+Math.max(32,ch*.36),fx0=cx0+17*s,fxb=cx0+cw*.46;
    const cl=22*s,co=9*s,available=cy0+ch-fy-5;
    const minR=16*s,maxR=Math.max(22*s,Math.min(available,cw*.26));
    const Rb=minR+(maxR-minR)*fr(rb,cfg.b),end=cy0+ch;
    put(st,1,fxb+Rb,fy+Rb,x=>1+79*(x-fxb-minR)/(maxR-minR));
    const path=()=>{
      ctx.beginPath();ctx.moveTo(fx0,fy);ctx.lineTo(fxb,fy);
      ctx.arc(fxb,fy+Rb,Rb,-Math.PI/2,0);
      ctx.lineTo(fxb+Rb,end);
    };
    ctx.save();ctx.beginPath();ctx.rect(cx0,cy0,cw,ch);ctx.clip();
    for(const [w,col]of [[cl,"#384e6c"],[co,"#769ec5"]]){
      path();ctx.strokeStyle=col;ctx.lineWidth=w;ctx.stroke();
    }
    // Schematic core and cladding. Keep bounce points on the two
    // interfaces, and let the light travel along the stationary path.
    const n=Math.max(2,Math.round((fxb-fx0)/(34*s))),d=(fxb-fx0)/n;
    const rays=Array.from({length:n+1},(_,j)=>[fx0+j*d,fy+(j%2?1:-1)*co/2]);
    const bend=[rays.at(-1)],steps=Math.max(3,Math.ceil(Math.PI*Rb/(2*d)));
    for(let j=1;j<=steps;j++){
      const phi=j*Math.PI/(2*steps),radius=Rb+((j+n)%2?-1:1)*co/2;
      bend.push([fxb+radius*Math.sin(phi),fy+Rb-radius*Math.cos(phi)]);
    }
    const straight=Math.max(1,Math.ceil((end-fy-Rb)/d));
    for(let i=1;i<=straight;i++)bend.push([fxb+Rb+((steps+n+i)%2?-1:1)*co/2,fy+Rb+(end-fy-Rb)*i/straight]);
    const loss=bendLoss(rb),transmit=10**(-loss/10);
    for(const [points,gain,offset]of [[rays,1,0],[bend,transmit,n*Math.hypot(d,co)]]){
      ctx.globalAlpha=gain;
      ctx.beginPath();for(const [x,y]of points)ctx.lineTo(x,y);
      ctx.strokeStyle="#ff725c";ctx.lineWidth=1.7;ctx.stroke();
      PL.motion.flow(ctx,points,t*65*s-offset,{gap:52*s,r:2.4*s,color:"#ffc071",glow:5});
    }
    ctx.globalAlpha=1;
    const nl = clamp(Math.round(2.2 * Math.sqrt(bendLoss(rb))), 0, 8);
    for (let i = 0; i < nl; i++) { const a = -Math.PI / 2 + (i + 0.5) / nl * Math.PI / 2, r1 = Rb + co / 2, r2 = Rb + cl / 2 + (18 + 10 * Math.sin(t * 3 + i)) * s; ctx.strokeStyle = `rgba(255,120,70,${(0.35 + 0.5 * nl / 8).toFixed(2)})`; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(fxb + Math.cos(a) * r1, fy + Rb + Math.sin(a) * r1); ctx.lineTo(fxb + Math.cos(a) * r2, fy + Rb + Math.sin(a) * r2); ctx.stroke(); }
    ctx.restore();
    TX(ctx,"コアでの全反射",fx0,fy-14*s-4,11,"left","#e0ecff");
    TX(ctx,"曲げの半径 "+PL.fmt(rb,0)+" mm",cx0+cw-16*s,fy-14*s-4,11,"right","#e0ecff");
    TX(ctx,"L · α = "+PL.fmt(.2*Lk,1)+" dB",fx0,end-13*s-3,11,"left","#a9cfff");
    TX(ctx,"曲げ "+PL.fmt(loss,1)+" dB",cx0+cw-16*s,end-13*s-3,11,"right",nl>1?"#ffac88":"#a9cfff");
    label(ctx, 20, 18, "伝わる光の強さ", PL.fmt(I, 1) + " %", c);
  };

  /* 人眼成像：光線經角膜與水晶體折射，要剛好聚在視網膜上才看得清楚 */
  SC["human-eye"] = k => {
    const { ctx, W, H, a: dO, b: f, t, s, c, v: vi, st } = k;
    const L = isL(), fy = H * 0.9;
    AP.labRoom(ctx, W, H, fy, { bench: "none" }); AP.woodFloor(ctx, W, H, fy);
    const ppc = 118 * s, ex = W * 0.565, ey = H * 0.46, er = 1.05 * ppc + 2*s, xl = ex - 0.95 * ppc, xr = xl + 2.0 * ppc;
    const near = W * 0.21;                          // 視力表最靠近時還在角膜外面（以前會疊到眼球上）
    const ox = 60 * s + (near - 60 * s) * (1 - Math.log10(dO / 0.1) / Math.log10(80)), oh = clamp(58 * s * (0.5 / dO) ** 0.35, 16 * s, 80 * s);
    ctx.fillStyle = "rgb(250,250,246)"; ctx.fillRect(ox - oh * 0.5, ey - oh, oh, oh); ctx.strokeStyle = "rgba(60,60,60,0.6)"; ctx.lineWidth = 1; ctx.strokeRect(ox - oh * 0.5, ey - oh, oh, oh); noteC(ctx, "rgb(250,250,246)", ox - oh * 0.5, ey - oh, oh, oh);
    D.text(ctx, "E", ox, ey - oh * 0.22, { color: "#1b1f27", size: Math.round(oh * 0.72), align: "center", weight: "700" });
    AP.steel(ctx, ox - 2 * s, ey, 4 * s, fy - ey, 10);
    // 把手抓視力表的立架：左右拖就是改物距（x 位置是物距的對數刻度，反解見 GRIPS）
    if (st.grips) st.grips[0].place(ox, (ey + 44 * s + fy) / 2);
    st.geo = { x0: 60 * s, x1: near };
    const chartX=W<485?W*.16:Math.max(70,ox);
    TX(ctx, "視力表 " + PL.fmt(dO, 2) + " m", chartX, ey + 33 * s, 10.5, "center");
    TX(ctx,W<485?"縮尺は異なる":"（距離は縮尺どおりではない）",chartX,ey+33*s+17,10,"center",PL.col("text-dim"),0);
    ctx.save(); ctx.strokeStyle = "rgb(236,206,120)"; ctx.lineWidth = 14 * s; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(ex + er * 0.8, ey + er * 0.2); ctx.quadraticCurveTo(ex + er * 1.25, ey + er * 0.3, ex + er * 1.45, ey + er * 0.62); ctx.stroke(); ctx.restore();
    const g = ctx.createRadialGradient(ex - er * 0.3, ey - er * 0.3, er * 0.2, ex, ey, er);
    g.addColorStop(0, "rgb(255,252,248)"); g.addColorStop(1, "rgb(236,214,206)");
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(ex, ey, er, 0, PL.TAU); ctx.fill();
    ctx.strokeStyle = "rgb(200,120,110)"; ctx.lineWidth = 4 * s; ctx.beginPath(); ctx.arc(ex, ey, er - 3 * s, -1.2, 1.2); ctx.stroke();
    noteC(ctx, "rgb(250,244,238)", ex - er * 0.6, ey - er * 0.6, er * 1.2, er * 1.2);
    ctx.fillStyle = "rgba(190,226,250,0.7)"; ctx.beginPath(); ctx.arc(xl - 0.05 * ppc, ey, 0.55 * ppc, Math.PI * 0.62, Math.PI * 1.38); ctx.fill();
    ctx.fillStyle = "rgb(90,130,170)"; ctx.fillRect(xl - 3 * s, ey - 0.62 * ppc, 5 * s, 0.4 * ppc); ctx.fillRect(xl - 3 * s, ey + 0.22 * ppc, 5 * s, 0.4 * ppc);
    const lt = clamp(1.9 - f * 65, 0.3, 0.9) * 0.55 * ppc, lh = 0.42 * ppc;
    ctx.fillStyle = "rgba(210,230,250,0.85)"; ctx.beginPath(); ctx.ellipse(xl + lt * 0.3, ey, lt, lh, 0, 0, PL.TAU); ctx.fill(); ctx.strokeStyle = "rgba(90,130,170,0.8)"; ctx.lineWidth = 1.2; ctx.stroke();
    const xi=xl+vi*ppc, yT=ey-oh*.8, yi=ey+(ey-yT)*vi/(100*dO);
    const hits=[-.2,0,.2].map(q=>ey+q*ppc);
    const amb = "#f08c00", vA = 120 * s, gA = 20 * s, nE = 1.34;
    hits.forEach((hy, j) => {
      const ye=hy+(yi-hy)*2/vi;
      D.line(ctx,ox,yT,xl,hy,amb,1.5);
      D.line(ctx,xl,hy,xr,ye,amb,1.5);
      if(vi>2) D.line(ctx,xr,ye,xi,yi,c,1,[3,3]);
      const len1 = Math.hypot(xl - ox, hy - yT), s0 = t * vA + j * gA / 3;
      PL.motion.flow(ctx, [[ox, yT], [xl, hy]], s0, { gap: gA, r: 2.2 * s, color: amb, glow: 4 });
      // 眼內段的起點相位接續眼外段：同一顆光點穿過水晶體後才開始變慢
      PL.motion.flow(ctx, [[xl, hy], [xr, ye]], (s0 - len1) / nE, { gap: gA / nE, r: 2.2 * s, color: amb, glow: 4 });
    });
    const blur = Math.abs(xi - xr) / ppc;
    ctx.strokeStyle = "rgb(214,70,70)"; ctx.lineWidth = 3 * s; ctx.beginPath(); ctx.arc(ex, ey, er - 2 * s, -0.9, 0.9); ctx.stroke();
    D.disc(ctx,xi,yi,4*s,{fill:vi>2?c:amb});
    TX(ctx,"網膜",ex+er,ey+.91*ppc,10.5,"left","#c0453c");
    D.line(ctx, xl - 0.3 * ppc + 20 * s, ey - 0.8 * ppc + 3 * s, xl, ey - lh * 0.8, PL.col("text-dim"), 1);
    TX(ctx, "水晶体", xl - 0.3 * ppc, ey - 0.8 * ppc, 10.5, "center");
    const vr = (W<485?51:64)*s, vx = W - 107*s, vy = Math.max(110*s,34+vr);
    ctx.save(); ctx.beginPath(); ctx.arc(vx, vy, vr, 0, PL.TAU); ctx.fillStyle = "rgb(246,246,240)"; ctx.fill(); ctx.clip();
    noteC(ctx, "rgb(246,246,240)", vx - vr * 0.7, vy - vr * 0.7, vr * 1.4, vr * 1.4);
    const bp = clamp((blur - 0.03) * 60, 0, 18) * s, n = bp > 0.5 ? 60 : 1;
    // 直接寫字：D.text 會把疊在一起的標籤互相推開
    ctx.globalAlpha = n > 1 ? 0.045 : 1; ctx.fillStyle = "#1b1f27"; ctx.textAlign = "center"; ctx.font = "700 " + Math.round(70 * s) + "px system-ui,sans-serif";
    for (let i = 0; i < n; i++) { const a = i * 2.39996, q = n > 1 ? bp * Math.sqrt((i + 0.5) / n) : 0; ctx.fillText("E", vx + Math.cos(a) * q, vy + 26 * s + Math.sin(a) * q); }
    ctx.restore();
    ctx.strokeStyle = "rgba(60,70,80,0.7)"; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(vx, vy, vr, 0, PL.TAU); ctx.stroke();
    TX(ctx, "目に見えるもの", W<485?vx-vr-4:vx, W<485?vy-vr+6:vy+vr+17, 10.5, W<485?"right":"center");
    const verdict = xi < xr - 0.03 * ppc ? "像が網膜の前にできる → ぼやけて見える（近視と同じ）" : xi > xr + 0.03 * ppc ? "像が網膜の後ろ → ぼやけて見える（遠視のように）" : "像がちょうど網膜の上にできる → はっきり見える";
    TX(ctx, verdict, W * 0.5, fy + 26 * s, 12, "center", Math.abs(xi - xr) <= 0.03 * ppc ? "#2f9a5a" : "#e0473c");
    TX(ctx, "焦点距離 " + PL.fmt(f * 100, 2) + " cm：水晶体が厚いほど焦点距離は短い", W * 0.5, Math.min(44*s,vy-vr-9), 11, "center");
    label(ctx, 20, 18, "像ができる距離", PL.fmt(vi, 2) + " cm", c);
  };

  /* 相機曝光：光圈（N 越小開越大）與快門時間一起決定進光量；快門久了，動的東西會拖影 */
  SC["camera-exposure"] = (() => {
    // A fixed viewpoint across the cycle path. All lengths on the photograph
    // use the same scale. The wheel radius is 0.34 m and the rider travels
    // 2 m/s. There are two wheel revolutions per crank revolution.
    const width = 800, height = 500, ground = 438, radius = 41, speed = 2;
    const velocity = speed * radius / .34, lap = TAU * radius * 4;
    const center = distance => (width-lap)/2 + ((335+distance-(width-lap)/2)%lap+lap)%lap;
    const sampleCount = travel => travel<1?1:Math.min(128,2**Math.ceil(Math.log2(travel/1.6)));
    const canvas = (w,h) => {
      const image = document.createElement("canvas");
      image.width = w; image.height = h;
      return image;
    };
    function tools(g){
      const rect = (c,x,y,w,h) => { g.fillStyle=c; g.fillRect(x,y,w,h); };
      const oval = (c,x,y,rx,ry=rx,a=0) => {
        g.fillStyle=c; g.beginPath(); g.ellipse(x,y,rx,ry,a,0,TAU); g.fill();
      };
      function path(points){
        g.beginPath();
        points.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));
      }
      const poly = (c,...pts) => { path(pts); g.fillStyle=c; g.closePath(); g.fill(); };
      const line = (c,w,...pts) => { path(pts); g.strokeStyle=c; g.lineWidth=w; g.stroke(); };
      const grad = (x,y,X,Y,...colors) => {
        const value=g.createLinearGradient(x,y,X,Y);
        colors.forEach((c,i)=>value.addColorStop(i/(colors.length-1),c));
        return value;
      };
      const arc=(c,w,x,y,r,a=0,b=TAU)=>{
        g.strokeStyle=c; g.lineWidth=w; g.beginPath(); g.arc(x,y,r,a,b); g.stroke();
      };
      g.lineJoin="round"; g.lineCap="round";
      return {rect,oval,poly,line,grad,arc};
    }

    // Draw the static landscape once, including its reflections. A fixed seed
    // keeps the foliage still across frames, slider changes and class replays.
    function lakeside(){
      const image=canvas(1200,750),g=image.getContext("2d");
      g.scale(1.5,1.5);
      const {rect,oval,poly,line,grad}=tools(g);
      let seed=137;
      const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
      rect(grad(0,0,0,246,"#64bdda","#b8e4e8","#ffe3a2","#ffce86"),0,0,width,height);
      const glow=g.createRadialGradient(546,119,8,546,119,198);
      glow.addColorStop(0,"#fffbd0");glow.addColorStop(.4,"#ffe09a82");glow.addColorStop(1,"#ffe4be00");
      rect(glow,335,0,450,240);
      oval("#fffde3",546,119,42);
      for(const [x,y,w] of [[130,77,145],[394,101,109],[648,65,92],[595,143,152]]){
        oval("#fff6d9bb",x,y,w,3);
        for(let j=0;j<8;j++)oval("#fff7df9c",x+(rnd()-.5)*w*1.2,y-2-rnd()*6,11+rnd()*28,3+rnd()*8);
      }
      for(const [x,y,r] of [[415,56,9],[443,70,6],[392,79,5]]){
        line("#405878",1.9,[x-r,y-r*.43],[x-2,y-2],[x,y],[x+3,y-3],[x+r,y-r*.45]);
      }
      // Sunlit folds on the far ridge descend into three bands of mist.
      poly(grad(0,96,0,251,"#7496b1","#d9c7b1"),[0,172],[125,116],[203,150],[254,133],[274,135],[336,90],[364,114],[390,123],[432,161],[491,142],[531,171],[635,117],[737,159],[800,126],[800,276],[0,276]);
      poly("#f6dcb7",[336,90],[364,114],[390,123],[431,161],[381,135],[366,129],[344,115],[327,122],[309,120]);
      poly("#aec4ce",[335,91],[324,115],[312,116],[285,144],[242,164]);
      poly("#e6d4b8",[635,117],[670,144],[652,140],[632,127],[592,153]);
      for(let i=0;i<12;i++)oval("#fff0c744",rnd()*800,155+30*rnd(),35+70*rnd(),2+rnd()*4);
      function ridge(top,from,to,pines){
        const pts=[];
        for(let i=1;i<top.length;i++){
          const [x,y]=top[i-1],[X,Y]=top[i],n=Math.ceil((X-x)/5);
          for(let j=0;j<n;j++)pts.push([x+(X-x)*j/n,y+(Y-y)*j/n+rnd()*3]);
        }
        const color=grad(0,Math.min(...top.map(p=>p[1])),0,251,from,to);
        poly(color,...pts,top.at(-1),[width,266],[0,266]);
        if(pines)for(const [x,y] of pts){
          const h=(.1+rnd())*pines;
          poly(color,[x-4,y+4],[x,y-h],[x+4,y+4]);
        }
      }
      ridge([[0,116],[114,139],[172,165],[255,155],[354,195],[404,179],[462,192],[538,201],[607,165],[655,166],[728,143],[800,147]],"#5a8ba2","#bcd2bc",0);
      ridge([[0,142],[78,153],[147,188],[252,202],[290,220],[403,232],[506,221],[602,199],[671,195],[724,161],[800,130]],"#376f82","#78aeaa",5);
      ridge([[0,173],[77,195],[156,205],[240,226],[350,246],[429,253],[586,238],[699,202],[800,181]],"#244e60","#378880",11);
      for(let i=0;i<68;i++){
        const u=rnd()*800,j=1-Math.abs(u-400)/400,z=228+24*j+11*rnd();
        if(z>248)continue;
        const h=5+15*rnd(),c=i%2?"#174d5b":"#296c6d";
        poly(c,[u-3,z],[u,z-h],[u+3,z]);
        poly(c,[u-5,z+4],[u,z-h*.7],[u+5,z+4]);
      }
      rect(grad(0,246,0,373,"#9cded1","#68c2c8","#238da7","#246e86"),0,246,width,150);
      for(let i=0;i<88;i++){
        const x=rnd()*800,y=248+rnd()*119;
        oval(i%2?"#166b822e":"#d0f5e855",x,y,4+29*rnd(),.6+rnd());
      }
      for(let i=0;i<80;i++){
        const z=rnd(),x=547+(rnd()-.5)*(70+143*z);
        oval(i%3?"#fff1aa99":"#fffcde",x,247+z*113,4+rnd()*(9+14*z),.6+rnd()*1.1);
      }
      poly("#245b61",[0,211],[111,224],[159,234],[249,248],[330,252],[261,256],[85,258],[0,264]);
      poly("#42988e88",[0,261],[257,254],[324,255],[135,277],[0,281]);
      for(const [x,y,w] of [[139,233,19],[162,236,24],[194,240,20],[215,241,16]]){
        rect("#ffdfa5",x,y,w,11);rect("#79533f",x+3,y+3,4,7);
        poly("#bc5a3c",[x-3,y],[x+4,y-7],[x+w-5,y-7],[x+w+3,y]);
      }
      // A small sailboat and broken reflection behind the railing.
      line("#72514a",2,[627,243],[627,294]);
      poly("#fffde6",[625,246],[625,282],[599,282]);
      poly("#ffae69",[630,256],[649,282],[630,282]);
      poly("#364d69",[596,286],[652,286],[640,293],[604,293]);
      line("#fff8d6",2,[582,294],[659,294]);
      for(let i=0;i<5;i++)oval("#f9e5cbbb",624+rnd()*7,299+i*4,14-i*2,1);
      rect(grad(0,353,0,500,"#b97a58","#e6a46f","#efc489","#cf9367"),0,353,width,147);
      rect("#694338",0,354,width,7);rect("#eac496",0,362,width,4);
      for(let x=-25;x<840;x+=97){
        const h=311+Math.sin(x/129)*2;
        poly("#804a46",[x-6,h],[x+7,h],[x+10,364],[x-7,364]);
        rect("#ffcb80",x+1,h,4,52);rect("#533943",x-9,h-6,20,8);
        rect("#fcb065",x-8,h-9,17,4);oval("#f7cc8b",x-3,329,1.7);
        poly("#57374442",[x-7,365],[x+9,365],[x-63,404],[x-76,404]);
      }
      for(const y of [311,342]){
        rect("#663a38",0,y,width,8);rect("#c16d3e",0,y,width,4);rect("#ffd183",0,y,width,1.7);
      }
      rect("#75434538",0,389,width,4);rect("#76414527",0,401,width,5);
      for(let x=-38;x<800;x+=154)rect("#ffe6a8",x,462,96,6);
      for(let i=0;i<108;i++)oval("#88483d35",rnd()*800,369+rnd()*132,1+rnd()*4,.8);
      for(const side of [0,1]){
        g.save();
        if(side){g.translate(width,0);g.scale(-1,1);}
        // Tapered branches with cool shadow, a warm edge and scattered light.
        const x=side?8:46;
        for(let i=0;i<78;i++)oval("#43344824",rnd()*200,379+rnd()*119,4+rnd()*22,2+rnd()*6,-.3);
        poly("#543640",[x-35,379],[x-11,238],[x-41,97],[x-23,20],[x+23,18],[x+9,109],[x+26,253],[x+12,341],[x+41,380]);
        poly("#965337",[x+9,109],[x+26,253],[x+12,341],[x+41,380],[x+4,364],[x+13,240]);
        poly("#59353d",[x-4,171],[x+71,86],[x+210,33],[x+82,107],[x-4,218]);
        line("#854633",8,[x+58,111],[x+103,61],[x+111,26]);
        line("#583540",6,[x+113,79],[x+182,72],[x+213,44]);
        const mass=side?[[-22,38,75],[49,10,78],[119,-2,48],[170,47,31],[43,114,47]]:[[25,34,100],[110,8,90],[105,87,53],[185,21,73],[240,10,56],[22,137,48]];
        for(const [a,b,r] of mass){
          oval("#9b392e",a,b,r,r*.66);
          for(let j=0;j<50;j++){
            const angle=rnd()*TAU,d=Math.sqrt(rnd()),x=a+r*Math.cos(angle)*d,y=b+.71*r*Math.sin(angle)*d;
            const tone=(x-a)*.6-(y-b)*.45+r*rnd()*.65;
            const col=tone>r*.64?"#ffca51":tone>r*.25?"#ff8425":tone>r*.08?"#e75720":"#bd3d24";
            oval(col,x,y,r*(.08+rnd()*.18),r*(.07+rnd()*.12),angle*.5);
            if(j%3===0)oval("#ffcf58",x+6,y-6,4,2,-.7);
          }
        }
        for(let j=0;j<27;j++){
          const u=54+146*rnd(),v=side?44+rnd()*71:55+rnd()*88;
          if(v>155-.41*u)continue;
          oval(j%2?"#ffb031":"#ce4e19",u,v,2+rnd()*5,2.1,rnd()*3);
        }
        for(let j=0;j<26;j++){
          const u=rnd()*164,v=362+rnd()*124;
          oval(j%3?"#ce5522":"#ffb035",u,v,4+rnd()*6,2+rnd()*2,rnd()*2);
        }
        for(let j=0;j<66;j++){
          const u=rnd()*146,v=498-rnd()*36+u*.2;
          oval(["#234d46","#42705a","#a39345","#e89231"][j%4],u,v,4+rnd()*13,4+rnd()*5,-rnd()*2);
        }
        g.restore();
      }
      return image;
    }

    // Solve hip–knee–ankle triangles for the two opposed pedals. Passing
    // through top dead centre bends the knee forward, never backwards.
    function leg(q){
      const pedal=[-4+18*Math.cos(q),-36+18*Math.sin(q)];
      const foot=[pedal[0]-7,pedal[1]-8],dx=foot[0]+23,dy=foot[1]+122;
      const d=Math.hypot(dx,dy),h=Math.sqrt(Math.max(0,51*51-d*d/4));
      return {pedal,foot,knee:[-23+dx/2+h*dy/d,-122+dy/2-h*dx/d]};
    }

    function cyclist(g,angle){
      const {line,oval,poly,arc}=tools(g);
      const ink="#122439",skin="#ffc18e",shirt="#ed3427",bright="#ff653c";
      const seat=[-23,-122],crank=[-4,-36],rear=[-64,-41],front=[64,-41];
      oval("#5123334a",4,-1,107,7);
      oval("#361d2f63",-64,-1,20,3);oval("#361d2f63",64,-1,20,3);
      for(const [x,y] of [rear,front]){
        const p=(r,q)=>[x+r*Math.cos(q),y+r*Math.sin(q)];
        for(let i=0;i<10;i++){
          const a=angle*2+i*TAU/10;
          line("#263e4da8",1.25,p(4,a+.6),p(37,a));
        }
        arc(ink,6,x,y,radius-3);arc("#b5c7c6",1.8,x,y,radius-7);
        arc("#fcd18c",1.7,x,y,radius-5,angle*2,angle*2+.74);
        oval("#233752",x,y,6);oval("#ffd55e",x,y,3);
      }
      const limb=(q,near)=>{
        const {knee,foot,pedal}=leg(q);
        const half=[.34*seat[0]+.66*knee[0],.34*seat[1]+.66*knee[1]];
        line(near?skin:"#c47753",12,knee,foot);
        line(near?skin:"#c47753",14,half,knee);
        line(near?ink:"#263c57",21,seat,half);
        line(near?"#30618d":"#4779a3",4,[-24,-129],half);
        line(near?"#fcf6da":"#a4ccd0",12,[foot[0]*.67+knee[0]*.33,foot[1]*.67+knee[1]*.33],foot);
        line(ink,9,[foot[0]-2,foot[1]],[foot[0]+13,foot[1]+3]);
        line("#f7edce",2,[foot[0]-5,foot[1]+4],[foot[0]+16,foot[1]+7]);
        line("#162b3d",4,[pedal[0]-6,pedal[1]],[pedal[0]+7,pedal[1]]);
      };
      limb(angle+Math.PI,false);
      line("#48565b",3.3,[-64,-47],[-5,-49]);line("#48565b",3.3,[-64,-34],[-5,-23]);
      line(ink,6,[-24,-119],crank);line(ink,6,front,[38,-106],[58,-114]);
      line("#ffb524",6,rear,[-19,-91],[42,-98],[46,-85],crank,rear);
      line("#ffd84f",7,[-19,-91],crank);line("#ffc13b",5,front,[50,-74]);
      line(ink,7,[-39,-113],[-9,-113]);line(ink,5,[49,-112],[69,-116],[70,-106]);
      line("#f4f9df",6,[6,-60],[15,-70]);line("#48cbd4",7,[5,-59],[11,-66]);
      arc("#23344a",5,-4,-36,11);oval("#aebec0",-4,-36,4);
      line("#26374c",4,crank,leg(angle).pedal);
      line("#6d1d32",12,[8,-155],[35,-136],[64,-113]);
      limb(angle,true);
      line(skin,14,[15,-166],[24,-180]);
      poly(shirt,[-35,-131],[-18,-159],[7,-173],[20,-167],[19,-151],[-7,-119]);
      poly(bright,[-34,-134],[-21,-158],[8,-173],[14,-166],[-8,-155],[-24,-130]);
      line("#fff1be",7,[-25,-146],[-6,-134]);
      line("#9c1b3d",8,[-32,-126],[-9,-118]);
      // Gloved hands, bent elbows and a two-tone vented helmet.
      line(skin,11,[21,-149],[32,-133],[61,-114]);
      line(shirt,17,[11,-162],[24,-147]);line("#fff2bc",4,[18,-141],[30,-151]);
      line(ink,9,[58,-115],[65,-112]);oval(skin,29,-185,14,16,.27);
      poly(skin,[35,-194],[46,-180],[42,-179],[39,-169],[27,-170]);
      oval("#4a2a29",19,-186,10,12);oval(skin,24,-183,4,5);
      line(ink,3,[23,-190],[31,-171],[38,-184]);
      line(ink,4,[29,-188],[43,-186]);line("#1a7893",3,[37,-184],[41,-184]);
      oval(ink,27,-195,20,11,.12);
      oval("#fff8d6",27,-199,21,11,.12);oval("#f24528",15,-198,8,9);
      line("#f66636",4,[19,-206],[32,-203],[41,-198]);
      line("#214057",3,[27,-198],[37,-195]);line(ink,3,[36,-191],[49,-190]);
    }

    function photograph(st,N,distance,travel,ex){
      // Cache the 64 crank poses as they are used, not 64 whole photographs.
      const art=st.camera||(st.camera={
        lake:lakeside(), background:canvas(1200,750), result:canvas(1200,750),
        moving:canvas(width,228), poses:canvas(224*8,228*8), ready:new Set()
      });
      if(art.aperture===N&&art.distance===distance&&art.travel===travel)return art.result;
      art.distance=distance; art.travel=travel;
      if(art.aperture!==N){
        art.aperture=N;
        const g=art.background.getContext("2d");
        // The focal plane stays on the bicycle. A wider entrance pupil blurs
        // the shoreline behind it, independently of the shutter time.
        const blur=Math.max(0,7/N-.75);
        g.save();
        g.clearRect(0,0,1200,750);
        if(!("filter" in g)&&blur>.1){
          // Canvas filters are absent on some tablets. Average a disc of
          // shifted views instead, once per aperture setting.
          g.globalCompositeOperation="lighter";g.globalAlpha=1/16;
          for(let i=0;i<16;i++){
            const a=i*2.39996,r=1.55*blur*Math.sqrt((i+.5)/16);
            g.drawImage(art.lake,r*Math.cos(a)-7,r*Math.sin(a)-7,1214,764);
          }
        }else{
          if(blur>.1)g.filter="blur("+blur+"px)";
          g.drawImage(art.lake,-7,-7,1214,764);
        }
        g.restore();
      }
      // Uniform temporal integration in a transparent strip. Add premultiplied
      // pixel contributions; normal source-over would bias the last pose.
      const g=art.moving.getContext("2d"),a=art.poses.getContext("2d");
      g.clearRect(0,0,width,228);g.save();
      const count=sampleCount(travel);
      g.globalCompositeOperation="lighter"; g.globalAlpha=1/count;
      for(let j=0;j<count;j++){
        const d=distance+travel*((j+.5)/count-.5),x=center(d);
        if(x< -112||x>width+112)continue;
        const f=(Math.round((.6+d/(2*radius))*64/TAU)%64+64)%64;
        const u=(f%8)*224,v=Math.floor(f/8)*228;
        if(!art.ready.has(f)){
          a.save();a.translate(u+112,v+216);cyclist(a,f*TAU/64);a.restore();
          art.ready.add(f);
        }
        g.drawImage(art.poses,u,v,224,228,x-112,0,224,228);
      }
      g.restore();
      const print=art.result.getContext("2d");
      print.drawImage(art.background,0,0);
      print.drawImage(art.moving,0,1.5*(ground-216),1200,342);
      // Approximate a display response in sRGB. Increasing exposure clips
      // pale highlights first, leaving darker areas distinguishable.
      const gain=clamp((ex/.65)**.40,.1,4);
      if(gain<1){
        print.fillStyle="rgba(0,0,0,"+(1-gain)+")";print.fillRect(0,0,1200,750);
      }else if(gain>1){
        print.save();print.globalCompositeOperation="lighter";
        // Doubling a premultiplied image is one stop in display values.
        for(let m=gain;m>1;m/=2){
          print.globalAlpha=Math.min(1,m-1);
          print.drawImage(art.result,0,0);
        }
        print.restore();
      }
      return art.result;
    }

    function body(g,N,time,r,twist,blades){
      const {rect,oval,line,poly,grad,arc}=tools(g);
      const round=(color,x,y,w,h,r)=>{
        AP.rrPath(g,x,y,w,h,r);g.fillStyle=color;g.fill();
      };
      const chrome=grad(-105,-70,109,43,"#798b9b","#fbf6e9","#96a5b3","#566c81","#d8e1e0");
      const barrel=grad(-56,-70,54,68,"#778996","#1c2c3e","#101b2e","#344c61","#0a1420");
      oval("rgba(9,24,36,.14)",0,83,124,9);
      oval("rgba(9,24,36,.19)",1,82,94,5);
      round("#203249",-124,-42,249,47,8);
      for(const x of [-117,118])oval("#96aaba",x,-32,4);
      round("#192632",-119,-69,238,148,13);
      round(chrome,-118,62,236,15,6);
      round(grad(0,-52,0,69,"#1e3548","#101a29","#1d2c3b"),-119,-52,238,119,8);
      round(grad(-110,-7,-68,0,"#15222c","#364759","#152432"),-117,-47,52,113,8);
      for(let i=0;i<10;i++)line("#111d2c",1.6,[-111+3.6*i,-37],[-111+3.6*i,55]);
      round(chrome,-119,-71,238,26,8);
      rect("#283646",-116,-48,232,5);
      line("#d7e0da",1.3,[-114,-66],[114,-66]);
      poly(grad(-52,-101,33,-54,"#a5b1bd","#43566e","#1a263b"),
        [-62,-53],[-37,-92],[-28,-97],[28,-97],[37,-92],[61,-53]);
      round("#253143",-28,-100,56,8,2);rect("#879aa9",-24,-103,48,4);
      round("#071726",-25,-91,50,22,5);round("#447091",-21,-87,42,14,4);
      poly("#86cdd9",[-18,-86],[7,-86],[-1,-75],[-21,-75]);
      round("#2f4658",-103,-81,32,11,2);
      round("#c5d1d7",-101,-86,28,8,2);
      for(let i=0;i<6;i++)rect("#506072",-100+5*i,-84,2,6);
      // Exposure-time wheel. Its index runs logarithmically from 1 ms to 2 s.
      const q=Math.log(time/.001)/Math.log(2000),a=-2.27+4.54*q;
      round("#172a37",67,-84,43,14,3);
      for(let i=0;i<12;i++)rect("#7e91a2",69+i*3.45,-83,1.6,11);
      oval("#d5dfdf",88,-84,21,7);oval("#233647",88,-85,17,6);
      oval("#ef5c3e",88,-86,9,4.7);
      line("#ffe180",3,[88+10*Math.sin(a),-85-4*Math.cos(a)],[88+19*Math.sin(a),-85-7*Math.cos(a)]);
      round("#111a29",81,-36,24,16,5);
      oval("#f86e43",89,-28,3.4);oval("#8cd3bc",98,-28,2);
      for(let i=0;i<5;i++)line("#405368",1.7,[88,-5+i*6],[103,-5+i*6]);
      oval("#121e2b",96,45,9);oval("#8094a4",96,45,6);line("#213648",1.6,[94,48],[99,42]);
      // Stacked lens barrels with a knurled focusing ring and coated glass.
      oval("#000b1880",4,5,83);
      oval(chrome,0,0,81);oval(barrel,0,0,78);
      const at=(r,a)=>[r*Math.cos(a),r*Math.sin(a)];
      for(let i=0;i<96;i++){
        const h=i*TAU/96;
        line(i%4?"#8598ab":"#e8eeed",i%4?.9:1.85,at(i%4?74:72,h),at(77,h));
      }
      arc("#080f1e",4,0,0,69);arc("#b77937",1.6,0,0,66);
      oval("#061229",0,0,65);
      const glass=g.createRadialGradient(-8,-6,1,0,0,63);
      glass.addColorStop(0,"#06101c");glass.addColorStop(.38,"#09263d");
      glass.addColorStop(.75,"#164264");glass.addColorStop(1,"#255269");
      oval(glass,0,0,63);
      // The two radial limits of each leaf follow tangents to the same
      // regular polygon used in 3D. Its area scales exactly with 1/N².
      for(let i=0;i<blades;i++){
        const a=TAU*i/blades,b=a+TAU/blades,u=at(r,a),v=at(r,b),w=at(63,b+twist);
        g.beginPath();g.moveTo(...u);g.lineTo(...v);g.lineTo(...w);
        g.arc(0,0,63,b+twist,a+twist,true);g.closePath();
        g.fillStyle=grad(...u,...w,i%2?"#4e657b":"#5a7088","#304257","#162334");g.fill();
        line("#0d1928",1.65,u,at(63,a+twist));
        line("#90a5b3",1.15,u,v);
      }
      g.save();g.beginPath();
      for(let i=0;i<blades;i++){const p=at(r,i*TAU/blades);i?g.lineTo(...p):g.moveTo(...p);}
      g.closePath();g.clip();
      oval("#8ae6f380",-r*.47,-r*.46,r*.38,r*.16,-.6);
      oval("#d2f5ffb0",-r*.61,-r*.21,r*.08);
      oval("#ba8dff55",r*.46,r*.48,r*.23,r*.11,-.68);
      g.restore();
      arc("#aedceb77",2.1,0,0,61,3.47,4.47);
      arc("#5ebac95c",2,0,0,59,.54,1.37);
      poly("#fbb760",[-4,-73],[4,-73],[0,-66]);
    }

    return k=>{
      const {ctx,W,H,a:N,b:ts,t,s,c,v:ex,st}=k;
      const light=isL(),fy=H*.946;
      AP.labRoom(ctx,W,H,fy,{bench:"none"}); AP.woodFloor(ctx,W,H,fy);
      const cx=.18*W,cy=.45*H,scale=Math.min(.335*W/250,.445*H/184);
      const blades=8,r=56*1.4/N,twist=Math.acos(r*Math.cos(Math.PI/blades)/63)-Math.PI/blades;
      const distance=velocity*t,travel=velocity*ts,mid=center(distance),angle=.6+distance/(2*radius);
      const ph=Math.min(.6*W*height/width,H*(W<500?.60:.626)),pw=ph*width/height,px=.675*W-pw/2,py=H*.118;
      const spans=[mid-lap,mid,mid+lap].map(u=>[Math.max(0,u-travel/2),Math.min(width,u+travel/2)]).filter(([l,r])=>l<r);
      k.cv.state={blades,r,twist,mid,angle,travel,spans,legA:leg(angle),legB:leg(angle+Math.PI),
        px,pw,rx0:px+pw*(mid-travel/2)/width,gh:sampleCount(travel)};
      put(st,0,cx,cy+r*scale,(x,y)=>56*scale*1.4/Math.max(1,Math.hypot(x-cx,y-cy)));
      put(st,1,cx+88*scale,cy-85*scale);
      if(ctx._muted||ctx._hidden)return;
      ctx.save();ctx.translate(cx,cy);ctx.scale(scale,scale);
      body(ctx,N,ts,r,twist,blades);
      ctx.restore();
      const ty=cy+106*scale;
      TX(ctx,"絞り f/"+PL.fmt(N,1),cx,ty,12,"center");
      TX(ctx,"シャッター "+PL.fmt(ts,3)+" s",cx,ty+Math.max(18,21*scale),12,"center");
      label(ctx,20,18,"露出（相対値）",PL.fmt(ex,2),c);

      const ev=Math.log2(ex/.65),border=Math.max(3,7*s);
      ctx.save();ctx.fillStyle="#fffaf0";ctx.shadowBlur=14*s;ctx.shadowColor="#0c284839";ctx.shadowOffsetY=3*s;
      ctx.fillRect(px-border,py-border,pw+border*2,ph+border*2);
      ctx.restore();
      ctx.drawImage(photograph(st,N,distance,travel,ex),px,py,pw,ph);
      noteC(ctx,ev< -1?"#31473f":"#c8e0d2",px,py,pw,ph);
      // Bracket the distance covered while the shutter was open on the
      // print margin. It is still measurable in a clipped or very dark shot.
      const rule=py+ph+border*.5;
      for(const [l,r] of spans){
        const a=px+l*pw/width,b=px+r*pw/width;
        D.line(ctx,a,rule,b,rule,"#d96b2b",Math.max(1,border*.44));
        for(const x of [a,b])D.line(ctx,x,rule-border*.4,x,rule+border*.4,"#4b2b22",1.4);
      }
      const heading=py-Math.max(10,16*s);
      if(pw>=195)TX(ctx,"撮れた写真",px,heading,11,"left");
      TX(ctx,"Δx = "+PL.fmt(speed*ts,3)+" m",px+pw,heading,11,"right");
      const meter=H*.861,midline=(py+ph+meter+border)/2;
      TX(ctx,"→ "+speed+" m/s",px,midline,11,"left",PL.col("text-dim"));
      TX(ctx,ex<.3?"露出不足":ex>1.4?"露出オーバー":"露出ちょうどよい",px+pw,midline,11,"right",
        ex<.3||ex>1.4?PL.col("danger"):light?"#227046":"#7ce3ae");
      D.line(ctx,px,meter,px+pw,meter,PL.theme.pale(.5),2.4);
      for(let e=-3;e<=3;e++){
        const x=px+(e+3)/6*pw;
        D.line(ctx,x,meter-3,x,meter+4,PL.col("text-dim"),1.2);
        TX(ctx,(e>0?"+":"")+e,x,meter+Math.max(16,20*s),9.5,"center",PL.col("text-dim"),0);
      }
      const x=px+(clamp(ev,-3,3)+3)/6*pw;
      D.disc(ctx,x,meter,Math.max(3.5,5*s),{fill:"#ef7628",stroke:light?"#773a27":"#ffd697",width:1.2});
    };
  })();

  const CAP = {
    "calorimetry-mixing": "湯が出した熱量は水が受け取った熱量に等しく、最後は同じ熱平衡の温度になる",
    "string-wave-speed": "弦を伝わる波の速さ v = √(T/μ)：張力が大きく、糸が細い（線密度が小さい）ほど波は速い",
    "sound-properties": "振動数で音の高さが、振幅で音の大きさが決まる。振幅を 2 倍にすると、音の強さのレベルは約 6 dB 上がる",
    "echo-ultrasound": "コウモリは超音波を出して反射音を聞く。音は往復で 2 倍の距離を進むので d = vt/2",
    "seismic-waves": "地面のゆれの振動数が建物の固有振動数に近いと共振する。免震装置で建物の周期を長くすれば、共振をさけられる",
    "shadow-pinhole": "光はまっすぐ進む：ピンホールを通った光はスクリーンに倒立の像をつくる。像の高さ : 物体の高さ = スクリーンまでの距離 : 物体までの距離",
    "rgb-color-mixing": "光の三原色のたし算：赤＋緑＝黄、緑＋青＝シアン、赤＋青＝マゼンタ、3 色ともつくと白",
    "fiber-optics": "光はコアとクラッドの境界面で全反射をくり返して進む。急に曲げすぎると全反射がくずれて光がもれる",
    "human-eye": "水晶体は厚さを変えて焦点距離を調節し、像をちょうど網膜の上につくる。像が網膜の前でも後ろでもぼやける",
    "camera-exposure": "入る光の量 ∝ シャッター時間 ÷ N²：絞りを開けても、シャッターを長くしても明るくなる。ただしシャッターが長すぎると動く物がぶれる"
  };
  /*
   * 精簡版把手（2026-10 第二批）：場景每格用 put() 擺好位置，並附上「畫布座標 → 滑桿值」的反算，
   * 把手就用當下的幾何換算，拖到哪器材就跟到哪。
   * 器材本身可動幅度太小（旋鈕、線圈匝數、砝碼大小）時改用相對拖曳 relG：
   * ax = "xy" 往右或往上增加、"-y" 往下增加、"x" 只看左右；log 為真時每 span px 變十倍。
   */
  function relG(cv, sl, label, span, ax, log) {
    let o = null;
    return PL.ui.handle(cv, { slider: sl, label, onRelease: () => { o = null; },
      toValue: (x, y) => {
        if (!o) o = { x, y, v: sl.get() };
        const d = (ax === "x" ? x - o.x : ax === "-y" ? y - o.y : x - o.x + o.y - y) / span;
        return log ? o.v * Math.pow(10, d) : o.v + d * (sl.el.max - sl.el.min);
      } });
  }
  const mk = list => (cv, st, a, b) => {
    st.grips = list.map((q, i) => { const sl = q[0] === "a" ? a : b;
      return q[2] ? relG(cv, sl, q[1], q[2], q[3] || "xy", q[4]) : PL.ui.handle(cv, { slider: sl, label: q[1], toValue: (x, y) => st.inv && st.inv[i] ? st.inv[i](x, y) : sl.get() }); });
  };
  function put(st, i, x, y, f) { if (st.grips && st.grips[i]) { st.grips[i].place(x, y); (st.inv || (st.inv = []))[i] = f; } }
  // 電源旋鈕中心（與 AP.powerSupply 內部同一套算法）
  const psKnob = (x, y, w, h) => ({ x: x + w - 11 - clamp(h * 0.15, 5, 10), y: y + 10 + clamp(h * 0.36, 12, 24) / 2 });
  // AP.thermometer 液柱頂端的位置與反算（球泡半徑 0.85w，液柱底在球心上方 0.4 個半徑）
  const thY = (yT, yB, w, f) => { const b = yB - 1.19 * w; return yT + (b - yT) * (1 - clamp(f, 0, 1)); };
  const thF = (yT, yB, w, y) => { const b = yB - 1.19 * w; return (b - y) / (b - yT); };

  /*
   * 需要「狀態」與「把手」的場景另外在這裡掛上（做法同 comprehensive.js）：
   * 場景函式每格重畫、沒有記憶，追隨器這類會隨時間演化的量放在每次建置各自的 st 裡；
   * st.dt（這一格前進的時間，0 表示只重畫）、st.running、st.fresh（t = 0 還沒播放）由模板填好。
   * 把手建立後放進 st.grips，場景算出物件位置時呼叫 place()；場景把反解要用的幾何放在 st.geo。
   */
  const GRIPS = {
    "rgb-color-mixing": (cv, st, a, b, c) => {
      const fader = sl => (x, y) => { const g = st.geo; if (!g) return sl.get(); return (g.fy0 + g.fh - y) / g.fh * 100; };
      st.grips = [
        PL.ui.handle(cv, { slider: a, label: "赤のライトの明るさのレバー", toValue: fader(a) }),
        PL.ui.handle(cv, { slider: b, label: "緑のライトの明るさのレバー", toValue: fader(b) }),
        PL.ui.handle(cv, { slider: c, label: "青いライトのつまみ", toValue: fader(c) })
      ];
    },
    "human-eye": (cv, st, a) => {
      // 反解 ox = x0 + (x1 − x0)·(1 − log₁₀(d/0.1)/log₁₀80)
      st.grips = [PL.ui.handle(cv, { slider: a, label: "視力表（左右に引いて距離を変える）",
        toValue: x => { const g = st.geo; if (!g) return a.get(); const u = 1 - (x - g.x0) / Math.max(1, g.x1 - g.x0); return 0.1 * Math.pow(80, u); } })];
    },
    // 第二批：[滑桿, 名稱] 用場景給的反算；[滑桿, 名稱, span, ax, log] 為相對拖曳
    "calorimetry-mixing": mk([["a", "湯の温度計（上下に引く）"], ["b", "水の温度計（上下に引く）"]]),
    "string-wave-speed": mk([["a", "おもり（下に引く＝おもりを増やす、張力が大きくなる）"]]),
    "sound-properties": mk([["a", "発振器のつまみ（上下に引いて振動数を変える）", 160], ["b", "オシロスコープの振幅カーソル（上下に動かす）"]]),
    "echo-ultrasound": mk([["a", "ガ（左右に引いて距離を変える）"]]),
    "seismic-waves": mk([["a", "地面のゆれ（左右に引いて振動数を変える）", 200, "x"], ["b", "免震装置（上下に引いて周期を変える）", 140]]),
    "shadow-pinhole": mk([["a", "ピンホール（左右に引いて物体までの距離を変える）"]]),
    "fiber-optics": mk([["a", "光ファイバーの巻き（右に引く＝長く巻く）", 160], ["b", "光ファイバーの曲がった所（左右に引いて曲げの半径を変える）"]]),
    "camera-exposure": mk([["a", "絞りの羽根（外に引く＝大きく開く）"], ["b", "シャッタースピードのダイヤル（左右に引く）", 75, "x", true]])
  };

  /*
   * sound-properties：聲級 dB 由振幅決定，與頻率無關（頻率決定的是音調）。
   * 原本關係圖掃頻率，畫出來是一條水平線。改掃振幅，才看得到 dB 的對數關係。
   */
  if (LABS["sound-properties"]) LABS["sound-properties"].sweep = "b";
  LABS["rgb-color-mixing"].c = ["青い光の強さ B", 0, 100, 42, "%", 1, 0];

  for (const [id, cfg] of Object.entries(LABS)) {
    PL.register(id, { build(root) {
      const illustrated=id==="shadow-pinhole" || id==="string-wave-speed";
      let demo;
      const api=PL.bench.instrument(root, id, cfg, {
        draw: SC[id], caption: CAP[id],
        attach(st, B) {
          if(illustrated) demo={st,B};
          if (GRIPS[id]) GRIPS[id](B.cv, st, B.a, B.b, B.c);
        },
        input:illustrated?()=>{demo.st.teaching=false;}:null
      });
      if(illustrated) api.teacherFrame=()=>{
        demo.st.teaching=true;
        demo.B.once.reset();demo.B.loop.reset();api.rerender();
      };
      return api;
    } });
  }
})();
