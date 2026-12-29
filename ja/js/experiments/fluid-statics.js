/* 流體實驗 · 浮沉、馬德堡半球與毛細管 */
(function () {
  "use strict";
  const PL = window.PhysicsLab, D = PL.draw, TAU = PL.TAU;

  function lab(kind, a, b, output, unit, calc, status, chart) {
    return { kind, a, b, output, unit, calc, status, chart };
  }

  const LABS = {
    "density-lab": lab("density", ["物体の質量", 10, 2000, 420, "g", 1, 0], ["物体の体積", 10, 1800, 520, "cm³", 1, 0], "物体の密度", "g/cm³", (mass, volume) => mass / volume, (mass, volume, density) => density < 1 ? "密度が水より小さいので浮く" : density > 1 ? "密度が水より大きいので沈む" : "密度が水に近いので、水中で止まる", (x, volume) => x / volume),
    "atmospheric-pressure": lab("atmosphere", ["標高", 0, 5000, 350, "m", 10, 0], ["半球の口の面積", 0.01, 0.24, 0.08, "m²", 0.01, 2], "圧力の差による力", "kN", (height, area) => 101.3 * Math.exp(-height / 8500) * area, (height, area, force) => "外の大気圧で " + PL.fmt(force, 2) + " kN の力がかかる", (x, area) => 101.3 * Math.exp(-x / 8500) * area),
    "surface-tension": lab("surface", ["毛細管の半径", 0.1, 2.5, 0.45, "mm", 0.01, 2], ["表面張力 γ", 0.02, 0.09, 0.072, "N/m", 0.001, 3], "毛細管で上がる高さ", "cm", (radius, gamma) => 2 * gamma * 0.94 / (1000 * 9.8 * radius * 1e-3) * 100, (radius, gamma, height) => "管が細いほど液面は高く上がる：" + PL.fmt(height, 2) + " cm", (x, gamma) => 2 * gamma * 0.94 / (1000 * 9.8 * x * 1e-3) * 100)
  };

  const label = (ctx, x, y, title, value, color) => PL.apparatus.readoutPill(ctx, x, y, title, value, color, 156);

  const AP = PL.apparatus;
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const isL = () => PL.theme.isLight();
  const noteC = (ctx, col, x, y, w, h) => PL.theme.note(ctx, col, x, y, w, h);
  const TX = (ctx, str, x, y, size, align, color, w) => D.text(ctx, str, x, y, { color: color || PL.col("text"), size: size || 11, align: align || "left", weight: w === 0 ? "400" : "700" });
  const hexC = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const mixRgb = (a, b, u) => { const A = hexC(a), B = hexC(b); return "rgb(" + A.map((q, i) => Math.round(q + (B[i] - q) * u)).join(",") + ")"; };
  const SC = {};
  /* 把手共用：場景算出物件位置後 pin()（x 不是有限值就藏起來）；反算用的幾何量放在 st.g */
  const pin = (st, i, x, y) => { const h = st.grips && st.grips[i]; if (h) h.place(x, y); };

  /* 密度：先用電子秤量質量，再放進水族箱——密度比水小會浮、比水大會沉 */
  SC["density-lab"] = k => {
    const { ctx, W, H, a: m, b: V, t, s, c, v: rho } = k;
    const benchY = H * 0.86;
    AP.labRoom(ctx, W, H, benchY, {});
    const side = Math.cbrt(V) * 7.2 * s, mat = rho < 0.3 ? "#f2f2ee" : rho < 0.8 ? "#c8914f" : rho < 1 ? "#e4f3fa" : rho === 1 ? "#8fc9b0" : rho < 2 ? "#5a8fd8" : rho < 4 ? "#a4aab2" : "#7c828c";
    const cube = (x, yb, sd) => { const g = ctx.createLinearGradient(x - sd / 2, yb - sd, x + sd / 2, yb); g.addColorStop(0, mixRgb(mat, "#ffffff", 0.3)); g.addColorStop(1, mixRgb(mat, "#000000", 0.28)); ctx.fillStyle = g; ctx.fillRect(x - sd / 2, yb - sd, sd, sd); ctx.strokeStyle = "rgba(20,24,30,0.55)"; ctx.lineWidth = 1; ctx.strokeRect(x - sd / 2 + 0.5, yb - sd + 0.5, sd - 1, sd - 1); };
    const bx = W * 0.19, pan = AP.balance(ctx, bx, benchY, Math.max(160*s,Math.min(W*.34,126)), PL.fmt(m, 0) + " g");
    cube(bx, pan, side);
    k.st.g = { bx, s }; pin(k.st, 0, bx + side / 2, pan - side / 2);   // 拉方塊右緣改體積
    const edge = pan - side - 9 * s;
    D.line(ctx, bx - side/2, edge, bx + side/2, edge, PL.col("text"), 1.4);
    for (const d of [-1,1]) D.line(ctx, bx + d*side/2, edge - 4*s, bx + d*side/2, edge + 4*s, PL.col("text"), 1.4);
    TX(ctx, "一辺 " + PL.fmt(Math.cbrt(V),2) + " cm", bx, edge - 13*s, 11, "center");
    TX(ctx, "① 質量を量る", bx, edge - 40*s, 11.5, "center");
    const tx0 = W * 0.42, tx1 = W - 24 * s, tTop = W<550?Math.max(78,benchY-270*s):benchY-236*s, wTop = W<550?tTop+52*s:benchY-196*s, tb = benchY - 8 * s;
    ctx.fillStyle = PL.theme.isLight() ? "rgba(110,180,225,0.32)" : "rgba(60,130,180,0.4)"; ctx.fillRect(tx0, wTop, tx1 - tx0, tb - wTop);
    for (let i = 0; i < 70; i++) { ctx.fillStyle = ["#b89c78", "#8f7a60", "#d8c4a0"][i % 3]; ctx.beginPath(); ctx.arc(tx0 + 4 * s + ((i * 53) % 97) / 97 * (tx1 - tx0 - 8 * s), tb - 3 * s - (i % 4) * 2 * s, 3 * s, 0, PL.TAU); ctx.fill(); }
    [0.1, 0.86, 0.93].forEach((q, j) => { const px = tx0 + (tx1 - tx0) * q; ctx.strokeStyle = "rgba(60,150,80,0.85)"; ctx.lineWidth = 3 * s; ctx.lineCap = "round"; for (let b = -1; b <= 1; b++) { ctx.beginPath(); ctx.moveTo(px + b * 4 * s, tb - 4 * s); ctx.quadraticCurveTo(px + b * 10 * s + Math.sin(t * 1.5 + j + b) * 6 * s, tb - 50 * s, px + b * 6 * s + Math.sin(t * 1.5 + j + b) * 10 * s, tb - (80 - j * 18 + b * 8) * s); ctx.stroke(); } });
    const ox = (tx0 + tx1) / 2;
    const top = rho < 1 ? wTop - side * (1 - rho) : rho === 1 ? (wTop + tb - side) / 2 : tb - side;
    cube(ox, top + side, side);
    ctx.fillStyle = "rgba(120,196,236,0.3)"; ctx.fillRect(ox - side / 2, Math.max(top, wTop), side, top + side - Math.max(top, wTop));
    ctx.strokeStyle = "rgba(210,240,255,0.9)"; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(tx0, wTop); ctx.lineTo(tx1, wTop); ctx.stroke();
    if (rho > 1) AP.bubbles(ctx, ox - side / 2, wTop + 6 * s, side, tb - wTop - side - 6 * s, t, 5, { seed: 7 });
    ctx.fillStyle = "rgba(220,240,250,0.12)"; ctx.fillRect(tx0, tTop, tx1 - tx0, tb - tTop);
    ctx.strokeStyle = PL.theme.isLight() ? "rgba(70,110,140,0.85)" : "rgba(200,226,240,0.8)"; ctx.lineWidth = 2.2; ctx.strokeRect(tx0, tTop, tx1 - tx0, tb - tTop);
    AP.steel(ctx, tx0 - 6 * s, tb, tx1 - tx0 + 12 * s, 8 * s, -8);
    const Wt = m * 9.8e-3, Bf = Math.min(m, V) * 9.8e-3, cy = top + side / 2;
    const forces = [["↓ 重力", Wt, "danger"], ["↑ 浮力", Bf, "accent-2"]];
    if (rho > 1) forces.push(["↑ 垂直抗力", Wt - Bf, "ok"]);
    const forceTop=W<500?36:Math.max(61,59*s), lineH=Math.max(20,30*s);
    AP.infoCard(ctx,W*.018,forceTop,W*.384,lineH*forces.length+9);
    forces.forEach(([name, force, col], i) => {
      const y = forceTop+lineH*(i+.81)+2, color = PL.col(col), x = ox + side/2 + 19*s;
      TX(ctx, name, W*.034, y, 11, "left", color);
      TX(ctx, PL.fmt(force, 2) + " N", W*.39, y, 11, "right", color);
      const d = (i === 0 ? 1 : -1)*Math.min(34*s,side*.5+6)*force/Wt;
      const px = i === 1 ? ox - side/2 - 19*s : i === 0 ? x : ox, py = i === 2 ? tb : i === 0 ? cy : top + side - side*Math.min(1,rho)/2;
      if (Math.abs(d) > 1) D.arrow(ctx, px, py, px, py+d, {color, width:2.3, head:Math.min(7,Math.abs(d)*.4)});
    });
    TX(ctx, "② 水に入れる", ox, Math.min(tTop,top) - 17*s, 11.5, "center");
    const verdict = rho < 1 ? "密度が水より小さい → 水面に浮く。沈んでいる部分 " + PL.fmt(rho*100, 2) + "%" : rho === 1 ? "物体と水の密度が等しい → 水中にとどまる" : "密度が水より大きい → 底まで沈む";
    const density="ρ = "+PL.fmt(rho,3)+" g/cm³",result=density+"　"+verdict;
    const wrap=D.labelWidth(ctx,result,11.5,"700")>W-20;
    if(wrap)TX(ctx,density,W-18*s,44*s+18,11.5,"right",PL.col("accent-2"));
    D.text(ctx,wrap?verdict:result,W/2,benchY+Math.max(23,46*s),{size:11.5,align:"center",maxWidth:W-22,color:PL.col("text"),weight:"700"});
    TX(ctx, "ρ = m / V = " + PL.fmt(m, 0) + " g ÷ " + PL.fmt(V, 0) + " cm³", W - 18 * s, 44 * s, 12, "right");
    label(ctx, 20, 18, "物体の密度", PL.fmt(rho, 3) + " g/cm³", c);
  };

  /* 馬德堡半球：抽真空的銅球要兩隊馬才拉得開；越往高山，大氣壓越小、越好拉 */
  function horse(ctx, x, gy, L, f, ph) {
    ctx.save(); ctx.translate(x, gy); ctx.scale(f, 1); ctx.lineCap = "round";
    const leg = (x0, a, col) => { ctx.strokeStyle = col; ctx.lineWidth = L * 0.075; ctx.beginPath(); ctx.moveTo(x0, -L * 0.5); ctx.lineTo(x0 + Math.sin(a) * L * 0.2, -L * 0.25); ctx.lineTo(x0 + Math.sin(a) * L * 0.34, 0); ctx.stroke(); };
    leg(-L * 0.3, Math.sin(ph) * 0.35 - 0.35, "rgb(74,46,26)"); leg(L * 0.26, -Math.sin(ph) * 0.35 - 0.35, "rgb(74,46,26)");
    const g = ctx.createLinearGradient(0, -L * 0.78, 0, -L * 0.4); g.addColorStop(0, "rgb(166,112,64)"); g.addColorStop(1, "rgb(104,66,34)");
    ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(0, -L * 0.6, L * 0.42, L * 0.17, -0.08, 0, PL.TAU); ctx.fill();
    ctx.beginPath(); ctx.moveTo(L * 0.22, -L * 0.72); ctx.lineTo(L * 0.5, -L * 0.98); ctx.lineTo(L * 0.62, -L * 0.9); ctx.lineTo(L * 0.4, -L * 0.54); ctx.closePath(); ctx.fill();
    ctx.save(); ctx.translate(L * 0.63, -L * 0.88); ctx.rotate(0.75); ctx.beginPath(); ctx.ellipse(0, 0, L * 0.16, L * 0.07, 0, 0, PL.TAU); ctx.fill(); ctx.restore();
    ctx.strokeStyle = "rgb(60,38,20)"; ctx.lineWidth = L * 0.05; ctx.beginPath(); ctx.moveTo(L * 0.26, -L * 0.78); ctx.lineTo(L * 0.5, -L * 1.02); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-L * 0.4, -L * 0.66); ctx.quadraticCurveTo(-L * 0.6, -L * 0.56, -L * 0.56, -L * 0.3); ctx.stroke();
    leg(-L * 0.22, -Math.sin(ph) * 0.35 - 0.35, "rgb(120,78,42)"); leg(L * 0.33, Math.sin(ph) * 0.35 - 0.35, "rgb(120,78,42)");
    ctx.strokeStyle = "rgb(40,30,24)"; ctx.lineWidth = L * 0.05; ctx.beginPath(); ctx.moveTo(L * 0.28, -L * 0.8); ctx.lineTo(L * 0.36, -L * 0.52); ctx.stroke();
    ctx.restore();
  }
  SC["atmospheric-pressure"] = k => {
    const { ctx, W, H, a: alt, b: A, t, s, c, v: F, cfg } = k;
    const L = isL(), gy = H * 0.8, p = 101.3 * Math.exp(-alt / 8500);
    AP.outdoor(ctx, W, H, gy, { t, hills: true, ground: alt > 3000 ? "sand" : "grass", sunX: W * 0.6 });
    if (alt > 4200) { ctx.fillStyle = L ? "rgba(250,252,255,0.85)" : "rgba(200,210,226,0.55)"; ctx.fillRect(0, gy, W, H - gy); noteC(ctx, L ? "#f4f7fa" : "#707a88", 0, gy, W, H - gy); }
    const cx = W / 2, R = (14 + 56 * (Math.sqrt(A / Math.PI) - 0.056) / 0.22) * s, cy = gy - 34 * s - R;
    ctx.save(); ctx.strokeStyle = "rgb(120,82,44)"; ctx.lineWidth = 5 * s; ctx.beginPath(); ctx.moveTo(cx - 26 * s, gy); ctx.lineTo(cx, cy + R * 0.7); ctx.lineTo(cx + 26 * s, gy); ctx.stroke(); ctx.restore();
    const need = Math.ceil(F / 0.75 - 1e-9), n = Math.min(need, 3), HL = 62 * s, ph = t * 3;
    [-1, 1].forEach(sd => {
      const x0 = cx + sd * (R + 50 * s), far = x0 + sd * ((n - 1) * HL * 1.05 + HL * 0.45);
      AP.cord(ctx, cx + sd * (R + 8 * s), cy, far, gy - HL * 0.62);
      for (let i = n - 1; i >= 0; i--) horse(ctx, x0 + sd * (HL * 0.45 + i * HL * 1.05), gy, HL, sd, ph + i * 1.3 + (sd > 0 ? 0.7 : 0));
      const ax = cx + sd*(R + 66*s);
      D.arrow(ctx, ax, cy - 50*s, ax + sd*(15 + 88*F/24.312)*s, cy - 50*s, {color:PL.col("danger"),width:2.5,head:7});
      if (need > 3) TX(ctx, "×" + need + " 頭", far + sd * 20 * s, gy - HL - 15 * s, 12, sd < 0 ? "left" : "right");
    });
    for (let i = 0; i < 14; i++) { const a = i * PL.TAU / 14, l = (6 + 22 * p / 101.3) * s, r1 = R + 6 * s + l; D.arrow(ctx, cx + Math.cos(a) * r1, cy + Math.sin(a) * r1, cx + Math.cos(a) * (R + 4 * s), cy + Math.sin(a) * (R + 4 * s), { color: "#2f7fd8", width: 1.6, head: 5 }); }
    const g = ctx.createRadialGradient(cx - R * 0.35, cy - R * 0.4, R * 0.1, cx, cy, R);
    g.addColorStop(0, "rgb(250,200,150)"); g.addColorStop(0.55, "rgb(196,118,62)"); g.addColorStop(1, "rgb(120,62,30)");
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, R, 0, PL.TAU); ctx.fill();
    AP.brass(ctx, cx - 3 * s, cy - R - 4 * s, 6 * s, R * 2 + 8 * s);
    AP.steel(ctx, cx - 2 * s, cy - R - 16 * s, 4 * s, 12 * s, 8); ctx.fillStyle = "rgb(200,50,40)"; ctx.fillRect(cx - 7 * s, cy - R - 18 * s, 14 * s, 4 * s);
    ctx.strokeStyle = "rgb(150,156,166)"; ctx.lineWidth = 3 * s; [-1, 1].forEach(sd => { ctx.beginPath(); ctx.arc(cx + sd * (R + 5 * s), cy, 5 * s, 0, PL.TAU); ctx.stroke(); });
    TX(ctx,"球の中を真空にした",W<555?W*.285:cx,cy-R-49*s,11,"center");
    const mw=Math.min(W*.474,Math.max(168,248*s)), mx0=W-mw-22*s,my0=Math.max(44,62*s),mh=Math.max(74,112*s);
    AP.infoCard(ctx, mx0, my0, mw, mh);
    AP.poly(ctx, [{ x: mx0 + 10 * s, y: my0 + mh - 8 * s }, { x: mx0 + mw * 0.72, y: my0 + 12 * s }, { x: mx0 + mw - 10 * s, y: my0 + mh - 8 * s }], L ? "#9aa8a0" : "#4a5650");
    AP.poly(ctx, [{ x: mx0 + mw * 0.65, y: my0 + 21 * s }, { x: mx0 + mw * 0.72, y: my0 + 12 * s }, { x: mx0 + mw * 0.75, y: my0 + 21 * s }], "#fff");
    const u = alt / 5000, fx = mx0 + 10 * s + (mw * 0.72 - 10 * s) * u, fy = my0 + mh - 8 * s - (mh - 20 * s) * u;
    for(let i=0; i<=5; i++) D.disc(ctx,mx0+10*s+(mw*.72-10*s)*i/5,my0+mh-8*s-(mh-20*s)*i/5,2*s,{fill:PL.col("text")});
    D.line(ctx, fx, fy, fx, fy-18*s, PL.col("text"), 2);
    D.rect(ctx,fx,fy-19*s,16*s,9*s,{fill:"#e0473c"});
    D.disc(ctx,fx,fy,6*s,{fill:"#e0473c",stroke:"#fff"});
    // 登山的人沿山坡拖（海拔）；半球的拉環左右拖（大小）。標示往右移，避開把手
    k.st.g = { cx, s, x0: mx0 + 10 * s, w: mw * 0.72 - 10 * s }; pin(k.st, 0, fx, fy); pin(k.st, 1, cx + R + 5 * s, cy);
    TX(ctx,"5 km",mx0+mw-10*s,my0+mh-14*s,10.5,"right");
    TX(ctx, "標高 " + PL.fmt(alt, 0) + " m：大気圧 p = " + PL.fmt(p, 1) + " kPa", W - 18 * s, 44 * s, 11.5, "right");
    TX(ctx, "片側の張力 F = p × " + PL.fmt(A,2) + " m² = " + PL.fmt(F,2) + " kN", W/2, H-57*s,11.5,"center");
    TX(ctx, "片側 " + need + " 頭　1 頭あたり約 0.75 kN", W/2,H-22*s,11,"center");
    label(ctx, 20, 18, "圧力の差による力", PL.fmt(F, 2) + " kN", c);
  };

  /* 毛細現象：粗細不同的玻璃管插在水盆裡，越細的管子水爬得越高；水黽靠表面張力站在水面上 */
  /*
   * 動態：t = 0 時三根管子剛插進水裡，管內水面和盆面一樣高；按播放後水沿管壁往上爬，
   * 越爬越慢，最後停在 h = 2γcosθ/(ρgr)。爬升速率用 Lucas–Washburn（含重力）：
   *     d(h²)/dt = 2A·r²·(h_eq − h)
   * 管越粗流阻越小、爬得越快但停得越低；最細那根要爬最久才到最高——這也是真實觀察得到的。
   * 真實的水大約一秒內就爬完，A 取實際值的 1/10（慢動作），畫面上才看得清楚。
   * 把手：抓住管架往上提，管子離開水面、管內的水流掉；放手管子插回去，水重新爬升。
   */
  const WASHBURN_A = 12.25;    // cm/(s·mm²)；實際的水約 122（ρg/8η），這裡放慢 10 倍
  SC["surface-tension"] = k => {
    const { ctx, W, H, a: r, b: gam, t, s, c, v: hh, st } = k;
    const L = isL(), benchY = H * 0.88;
    AP.labRoom(ctx, W, H, benchY, {});
    const dx0 = W * 0.12, dx1 = W * 0.6, dTop = benchY - 64 * s, wy = benchY - 40 * s, tubeTop0 = Math.max(94,104*s);
    ctx.fillStyle = L ? "rgba(110,180,225,0.34)" : "rgba(60,130,180,0.42)"; ctx.fillRect(dx0, wy, dx1 - dx0, benchY - 4 * s - wy);
    const hc = rr => 2 * gam * 0.94 / (9800 * rr * 1e-3) * 100, rs = [r * 2, r, r / 2];
    const heq = rs.map(hc), ppc = (wy - tubeTop0 - 40*s)/Math.max(7,heq[2]);
    // 管內水柱高度（cm，相對盆內水面）：剛插入／被提起時為 0；暫停時保留目前的高度
    const lift = st.lift || 0;
    if (!st.hs || st.fresh || lift > 0) st.hs = [0, 0, 0];
    else if (st.dt > 0) st.hs = st.hs.map((h, i) => {
      const rr = rs[i], A = WASHBURN_A * rr * rr, kk = A / Math.max(heq[i], 0.01);
      const n = Math.min(400, Math.ceil(Math.min(st.dt, 0.1) * kk / 0.4) + 1), dt = Math.min(st.dt, 0.1) / n;
      let H2 = h * h;
      for (let j = 0; j < n; j++) H2 = Math.max(0, H2 + 2 * A * (heq[i] - Math.sqrt(H2)) * dt);
      return Math.sqrt(H2);
    });
    const tubeTop = tubeTop0 - lift, tubeBot = benchY - 14 * s - lift;
    // Compare equilibrium heights without passing off predicted levels as
    // measured or skipping the rise when the teacher presses play.
    if(st.running || st.dt || lift) st.balance=false;
    const heights=st.balance?heq:st.hs;
    k.cv.state = { hs: heights, lift, scale: s, equilibrium:!!st.balance };
    const cy=H*.601, statsX=W*.80, ww=W*.366;
    AP.infoCard(ctx,statsX-ww/2,cy,ww,H*.273);
    TX(ctx,W<550?"r (mm)":"半径 (mm)",statsX-ww*.24,cy+H*.055,10,"center");
    TX(ctx,W<550?"h (cm)":st.balance?"平衡時 h (cm)":"実測 h (cm)",statsX+ww*.23,cy+H*.055,10,"center");
    const xl=dx0+7*s;
    for (let i=0; i<=5; i++) {
      const j = i*Math.max(1, Math.ceil(heq[2]/7)), y = wy-j*ppc;
      if (y < tubeTop0+65*s) break;
      D.line(ctx,xl-7*s,y-4*s,xl-7*s,y+4*s,PL.col("text-dim"),1.2);
      D.line(ctx,xl-7*s,y,xl+1*s,y,PL.col("text-dim"),1.2);
      TX(ctx,j+"",xl+14*s,y+4*s,9,"left",PL.col("text-dim"));
    }
    TX(ctx,"cm",xl,tubeTop0+43*s,10,"left");
    AP.standRod(ctx, dx0 - 50 * s, benchY, tubeTop0 + 4 * s);
    AP.steel(ctx, dx0 - 54 * s, tubeTop + 16 * s, dx1 - dx0 + 34 * s, 7 * s, 8);
    rs.forEach((rr, i) => {
      const x = dx0 + (dx1 - dx0) * (0.25 + 0.25 * i);
      const tw = 6+clamp(9*rr,0,26)*s, h = heights[i], top = Math.max(tubeTop + 4 * s, wy - h * ppc), sel = i === 1;
      const eqTop = Math.max(tubeTop0 + 4 * s, wy - heq[i] * ppc);
      if (tubeBot > top) {
        ctx.fillStyle = L ? "#0575ba" : "#45bdfd"; ctx.fillRect(x - tw / 2 + 1, top, tw - 2, tubeBot - top);
        ctx.fillStyle = "rgba(230,248,255,0.9)"; ctx.beginPath(); ctx.moveTo(x - tw / 2 + 1, top - 2); ctx.quadraticCurveTo(x, top + tw * 0.4, x + tw / 2 - 1, top - 2); ctx.lineTo(x + tw / 2 - 1, top + 1); ctx.quadraticCurveTo(x, top + tw * 0.4 + 3, x - tw / 2 + 1, top + 1); ctx.closePath(); ctx.fill();
      }
      ctx.fillStyle = "rgba(220,240,250,0.18)"; ctx.fillRect(x - tw / 2, tubeTop, tw, tubeBot - tubeTop);
      ctx.strokeStyle = sel ? "#e0843a" : (L ? "rgba(70,110,140,0.85)" : "rgba(200,226,240,0.8)"); ctx.lineWidth = sel ? 2 : 1.2; ctx.strokeRect(x - tw / 2, tubeTop, tw, tubeBot - tubeTop);
      // 還在爬升時，用虛線標出最後會停的高度：先預測，再看水爬上去
      if (lift === 0) D.line(ctx,x-31*s,eqTop,x+31*s,eqTop,sel?PL.col("warn"):PL.col("text"),1.8,[4,3]);
      const yy = cy+H*(.112+.061*i), col=sel?PL.col("warn"):PL.col("text");
      TX(ctx, ["2r", "r", "r/2"][i], x, H-11, 11, "center",col);
      TX(ctx, PL.fmt(rr, 3),statsX-ww*.24,yy,10.5,"center",col);
      TX(ctx, PL.fmt(h,2),statsX+ww*.23,yy,10.5,"center",col);
    });
    if (st.grips) st.grips[0].place(dx1 - 34 * s, tubeTop + 19 * s);   // 抓管架右端（左端靠畫布邊，提示文字會被切掉）
    st.geo = { y0: tubeTop0 + 19 * s, max: 60 * s };
    if (lift===0) TX(ctx,st.balance?"平衡時の水柱":"破線は平衡時の高さ",W*.30, tubeTop0-18,11,"center");
    ctx.strokeStyle = "rgba(210,240,255,0.9)"; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(dx0, wy); ctx.lineTo(dx1, wy); ctx.stroke();
    ctx.fillStyle = "rgba(220,240,250,0.12)"; ctx.fillRect(dx0, dTop, dx1 - dx0, benchY - 4 * s - dTop);
    ctx.strokeStyle = L ? "rgba(70,110,140,0.85)" : "rgba(200,226,240,0.8)"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(dx0, dTop); ctx.lineTo(dx0, benchY - 4 * s); ctx.lineTo(dx1, benchY - 4 * s); ctx.lineTo(dx1, dTop); ctx.stroke();
    const sx = dx1 - 44 * s, sink = gam < 0.035, dip = clamp(0.1 / gam, 1, 5) * s, sy = wy + (sink ? 10 * s : -3 * s);
    ctx.strokeStyle = "rgb(60,50,40)"; ctx.lineWidth = 1.4;
    [-1, 1].forEach(sd => [0.3, 1, 1.6].forEach(q => { ctx.beginPath(); ctx.moveTo(sx + sd * 4 * s, sy); ctx.quadraticCurveTo(sx + sd * 14 * s * q, sy - 8 * s, sx + sd * (8 + 12 * q) * s, wy + (sink ? 6 * s : 0)); ctx.stroke(); if (!sink) { ctx.strokeStyle = "rgba(255,255,255,0.7)"; ctx.beginPath(); ctx.arc(sx + sd * (8 + 12 * q) * s, wy - dip * 0.3, dip, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke(); ctx.strokeStyle = "rgb(60,50,40)"; } }));
    ctx.fillStyle = "rgb(70,56,40)"; ctx.beginPath(); ctx.ellipse(sx, sy - 2 * s, 9 * s, 3 * s, 0, 0, PL.TAU); ctx.fill();
    if (sink) AP.bubbles(ctx,sx-10*s,wy+2,20*s,14*s,t,3,{seed:3});
    TX(ctx,sink?"アメンボが沈む":"アメンボ",dx1-4*s,wy-30*s,9.5,"right",sink?PL.col("warn"):PL.col("text"));
    const liq = gam < 0.03 ? "アルコールやせっけん水" : gam < 0.06 ? "洗剤を入れた水" : gam < 0.08 ? "きれいな水（約 0.072）" : "表面張力がもっと大きい液体";
    const ix=statsX,iy=H*.354,ir=Math.max(39,68*s);
    ctx.save(); ctx.beginPath(); ctx.arc(ix, iy, ir, 0, PL.TAU); ctx.fillStyle = L ? "#f7fbfd" : "#1a2230"; ctx.fill(); ctx.clip();
    noteC(ctx, L ? "#f7fbfd" : "#1a2230", ix - ir * 0.7, iy - ir * 0.7, ir * 1.4, ir * 1.4);
    const iw = ir * 0.9;
    ctx.fillStyle = L ? "rgba(70,150,215,0.55)" : "rgba(90,170,230,0.55)"; ctx.beginPath(); ctx.moveTo(ix - iw / 2, iy - 8 * s); ctx.quadraticCurveTo(ix, iy + 22 * s, ix + iw / 2, iy - 8 * s); ctx.lineTo(ix + iw / 2, iy + ir); ctx.lineTo(ix - iw / 2, iy + ir); ctx.closePath(); ctx.fill();
    ctx.fillStyle = L ? "rgba(150,190,215,0.8)" : "rgba(170,210,235,0.6)"; ctx.fillRect(ix - iw / 2 - 8 * s, iy - ir, 8 * s, ir * 2); ctx.fillRect(ix + iw / 2, iy - ir, 8 * s, ir * 2);
    ctx.restore();
    ctx.strokeStyle = L ? "rgba(70,90,110,0.7)" : "rgba(200,220,240,0.6)"; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(ix, iy, ir, 0, PL.TAU); ctx.stroke();
    const al = (10 + 260 * gam) * s;
    [-1, 1].forEach(sd => D.arrow(ctx, ix + sd * iw / 2, iy - 6 * s, ix + sd * iw / 2, iy - 6 * s - al, { color: "#e0473c", width: 2.2, head: 6 }));
    TX(ctx, "拡大図：へこんだ液面", ix, iy+ir+Math.max(16,16*s), 10.5, "center");
    TX(ctx,W<550?"張力が壁に沿って上に引く":"表面張力が管の壁にそって上に引く",ix,iy-ir-13*s,11,"center","#e0473c");
    TX(ctx, "液体：" + liq, W - 16 * s, 44 * s, 11, "right");
    TX(ctx,"h = 2γ cos θ / (ρgr)",statsX,H-11,11,"center");
    label(ctx, 20, 18, "平衡時の高さ", PL.fmt(hh, 2) + " cm", c);
  };

  const CAP = {
    "density-lab": "密度 = 質量 ÷ 体積：水より小さい物体は水面に浮き、水より大きい物体は底まで沈む",
    "atmospheric-pressure": "マクデブルクの半球：中を真空にすると、大気圧が 2 つの半球を強く押しつける。高い山の上は気圧が低いので、引き離しやすい",
    "surface-tension": "表面張力で水は細い管をのぼる：管が細いほど水面は高く上がる"
  };

  const SG = {
    "density-lab": [[1, "立方体（左右に引いて体積を変える）", (x, y, g) => Math.pow(Math.max(0, 2 * (x - g.bx)) / (7.2 * g.s), 3)]],
    "atmospheric-pressure": [[0, "山の上の位置（坂にそって引いて標高を変える）", (x, y, g) => 5000 * (x - g.x0) / g.w],
      [1, "半球の取っ手（左右に引いて大きさを変える）", (x, y, g) => { const q = Math.max(0, ((x - g.cx) / g.s - 19) / 56 * 0.22 + 0.056); return Math.PI * q * q; }]]
  };


  Object.keys(LABS).forEach(id => PL.register(id, { build(root) {
    let capillary;
    const api = PL.bench.instrument(root, id, LABS[id], {
      caption: CAP[id], draw: SC[id], minH: id==="density-lab"?294:id==="atmospheric-pressure"?276:294,
      input() { if (capillary) capillary.st.balance = false; },
      attach(st, B) {
        if (id === "surface-tension") {
          capillary = { st, B };
          st.grips = [PL.ui.handle(B.cv, {
            label: "管の台（上に引いて水から出し、はなすと差しこむ）",
            onDrag(x, y) {
              if (!st.geo) return;
              st.lift = clamp(st.geo.y0 - y, 0, st.geo.max);
              B.render();
            },
            onRelease() {
              st.lift = 0;
              st.hs = [0, 0, 0];
              if (!B.loop.running) B.loop.start();
            }
          })];
        } else {
          st.grips = SG[id].map(([k, label, f]) => PL.ui.handle(B.cv, {
            slider: k ? B.b : B.a, label, toValue: (x, y) => st.g && f(x, y, st.g, B.cfg)
          }));
        }
      }
    });
    if (capillary) api.teacherFrame = () => {
      const { st, B } = capillary;
      B.once.reset(); B.loop.reset();
      st.lift = 0; st.balance = true;
      B.render();
    };
    return api;
  } }));
})();
