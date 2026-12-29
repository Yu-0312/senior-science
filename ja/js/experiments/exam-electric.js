/*
 * exam-electric.js — 學測／分科常考的電學實驗與國中銜接（2026-10）
 *
 *   equipotential-mapping     導電紙描繪等位線（伏特計探針、兩點／平行板／點與板電極）
 *   electric-potential        點電荷的電位地形：氣墊桌上的帶電小圓盤放手後沿電場加速
 *   parallel-plate-capacitor  平行板電容器：接著／斷開電池時拉板距、插介電質
 *   triboelectric             摩擦起電：電子一顆顆搬家、帶電尺吸紙屑
 *   solenoid-field            螺線管的磁場：霍爾探棒沿軸線畫 B–x 曲線
 *
 * 版面一律畫在 800 寬的虛擬座標裡（ctx.scale），把手座標再乘回實際比例。
 */
(function () {
  "use strict";
  const PL = window.PhysicsLab, D = PL.draw, AP = PL.apparatus;
  const TAU = Math.PI * 2, VW = 800;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const FONT = "'Segoe UI','Hiragino Sans','Hiragino Kaku Gothic ProN','Yu Gothic UI','Meiryo',system-ui,sans-serif";
  const POS = "rgb(214,58,48)", NEG = "rgb(44,102,206)";
  const light = () => PL.theme.isLight();

  /* 把手 → 滑桿：依滑桿範圍與步距寫入，再派發 input（和學生拖滑桿走同一條路） */
  function push(sl, v) {
    const el = sl.el, min = +el.min, max = +el.max, st = +el.step || 0;
    let x = clamp(v, min, max);
    if (st > 0) x = Math.round((x - min) / st) * st + min;
    x = clamp(+x.toFixed(6), min, max);
    if (+el.value === x) return;
    el.value = String(x);
    el.dispatchEvent(new Event("input", { bubbles: true }));
  }
  /* 相對拖曳（旋鈕一類）：抓住時記下起點，位移 × perPx 加到滑桿上；vertical 時往上為正 */
  function relGrip(cv, sl, perPx, label, vertical) {
    let p0 = null, v0 = 0;
    return PL.ui.handle(cv, { slider: sl, label,
      onGrab: () => { p0 = null; },
      onDrag: (x, y) => { const p = vertical ? -y : x; if (p0 == null) { p0 = p; v0 = sl.get(); } push(sl, v0 + (p - p0) * perPx * VW / cv.W); },
      onRelease: () => { p0 = null; } });
  }
  /* 主題面板底的小標籤 */
  function tag(ctx, s, x, y, o) {
    o = o || {};
    const size = o.size || 11;
    ctx.save(); ctx.font = "700 " + size + "px " + FONT;
    const w = ctx.measureText(s).width + 10, h = size + 7;
    ctx.restore();
    const x0 = o.align === "center" ? x - w / 2 : o.align === "right" ? x - w : x;
    D.rect(ctx, x0, y - h + 4, w, h, { fill: PL.col("panel-solid"), stroke: o.border || PL.col("border"), width: 1, r: 4 });
    D.text(ctx, s, x0 + 5, y, { size, color: o.color || PL.col("text"), weight: "700" });
  }
  /* 直接用固定顏色寫字（畫在固定深色的導電紙、液晶上，不需要墨色層翻色） */
  function raw(ctx, s, x, y, color, size, align, weight) {
    ctx.save(); ctx.font = (weight || "700") + " " + (size || 11) + "px " + FONT;
    ctx.fillStyle = color; ctx.textAlign = align || "left"; ctx.textBaseline = "alphabetic";
    ctx.fillText(s, x, y); ctx.restore();
  }
  // The LCD in a standard multimeter has a fixed cap on its digit size.
  // On a scaled laboratory bench enlarge the whole unit, then return both
  // jacks in bench coordinates so that leads still terminate at the sockets.
  function voltageMeter(ctx, x, y, w, h, text, compact) {
    const z = compact ? 1.23 : 1;
    ctx.save(); ctx.translate(x,y); ctx.scale(z,z);
    const pins = AP.multimeter(ctx,0,0,w/z,h/z,text,{unit:"V"});
    ctx.restore();
    const pin = p => ({x:x+z*p.x,y:y+z*p.y});
    return {red:pin(pins.red),black:pin(pins.black)};
  }
  /* 等值線（marching squares）：F 為 nx×ny 格點值，seg 收到格點座標的線段 */
  function contour(F, nx, ny, lev, seg) {
    for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
      const n = j * nx + i, a = F[n] - lev, b = F[n + 1] - lev, c = F[n + nx + 1] - lev, d = F[n + nx] - lev;
      const P = [];
      if ((a < 0) !== (b < 0)) P.push(i + a / (a - b), j);
      if ((b < 0) !== (c < 0)) P.push(i + 1, j + b / (b - c));
      if ((d < 0) !== (c < 0)) P.push(i + d / (d - c), j + 1);
      if ((a < 0) !== (d < 0)) P.push(i, j + a / (a - d));
      if (P.length === 4) seg(P[0], P[1], P[2], P[3]);
      else if (P.length === 8) {
        // 鞍點：看格子中心和左上角是否同側，決定怎麼配對
        const m = (a + b + c + d) / 4;
        if ((m < 0) === (a < 0)) { seg(P[0], P[1], P[2], P[3]); seg(P[4], P[5], P[6], P[7]); }
        else { seg(P[0], P[1], P[6], P[7]); seg(P[2], P[3], P[4], P[5]); }
      }
    }
  }
  function arrowHead(ctx, x, y, ang, s, color) {
    ctx.save(); ctx.fillStyle = color; ctx.translate(x, y); ctx.rotate(ang);
    ctx.beginPath(); ctx.moveTo(s, 0); ctx.lineTo(-s * 0.7, -s * 0.6); ctx.lineTo(-s * 0.7, s * 0.6); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  const scaled = (cv, fn) => { const { ctx, W, H } = cv, k = W / VW; ctx.save(); ctx.scale(k, k); try { fn(ctx, H / k, k); } finally { ctx.restore(); } };

  /* =====================================================================
     1. 等位線與電場（導電紙描繪）
     導電紙上的電位滿足拉普拉斯方程式：電極是固定電位、紙邊絕緣（電流不能流出紙外，
     邊界上電場平行紙邊）。用 SOR 直接解，所以「點對板」這種課本沒有公式的情形也畫得出來。
     ===================================================================== */
  PL.register("equipotential-mapping", { build(root) {
    const L = PL.ui.layout(root, { chrome: "quiet" });
    const cv = PL.canvas.create(L.canvasWrap, 0.66, null, {minAspect:.57,minH:306});
    const PW = 24, PH = 16, NX = 73, NY = 49, G = PW / (NX - 1);   // 24×16 cm 導電紙，格點 1/3 cm
    const RA = 0.6, BT = 0.3, BH = 5;                                // 點電極半徑、板電極半厚與半長（cm）
    let mode = "points", layers = ["eq", "field", "flow"], recs = [], flowS = 0;

    PL.ui.section(L.controls, "電極の形");
    const cMode = PL.ui.chipGroup(L.controls, { value: "points", mode: "電極", options: [
      { value: "points", label: "2 つの点電極" }, { value: "plates", label: "平行板電極" }, { value: "pp", label: "点と板" }],
      onChange: v => { mode = v; recs = []; draw(); } });
    const sV = PL.ui.slider(L.controls, { label: "電源電圧 V₀", min: 2, max: 12, step: 1, value: 6, unit: "V", digits: 0, onInput: () => { recs = []; draw(); } });
    const sD = PL.ui.slider(L.controls, { label: "電極の間隔 d", min: 6, max: 18, step: 0.5, value: 12, unit: "cm", digits: 1, onInput: () => { recs = []; draw(); } });
    PL.ui.section(L.controls, "電圧計の探針（赤い棒）");
    const sX = PL.ui.slider(L.controls, { label: "探針 x", min: 0, max: 24, step: 0.1, value: 8.5, unit: "cm", digits: 1, onInput: () => draw() });
    const sY = PL.ui.slider(L.controls, { label: "探針 y", min: 0, max: 16, step: 0.1, value: 5, unit: "cm", digits: 1, onInput: () => draw() });
    const row = PL.ui.buttonRow(L.controls);
    PL.ui.button(row, "この点を記録", () => { if (recs.length < 60) recs.push({ x: sX.get(), y: sY.get(), v: sV.get() * phiAt(sX.get(), sY.get()) }); draw(); }, { primary: true });
    PL.ui.button(row, "記録を消す", () => { recs = []; draw(); });
    PL.ui.chipGroup(L.controls, { multi: true, value: ["eq", "field", "flow"], options: [
      { value: "eq", label: "等電位線" }, { value: "field", label: "電気力線" }, { value: "flow", label: "電荷の流れ" }],
      onChange: v => { layers = v; draw(); } });
    function setup(m, d, x, y) { mode = m; cMode.set(m); recs = []; push(sD, d); push(sX, x); push(sY, y); draw(); }
    PL.ui.presets(L.controls, { label: "出題の場面", options: [
      { label: "2 つの点電極・探針は 4 V", apply: () => setup("points", 12, 8.5, 5) },
      { label: "平行板：一様な電場", apply: () => setup("plates", 10, 12, 8) },
      { label: "点と板", apply: () => setup("pp", 12, 10, 4) }] });
    PL.ui.procedure(L.controls, { title: "等電位線を描く手順", steps: [
      "電源装置の正極と負極を 2 つの電極につなぐと、導電紙に弱い電流が流れる。",
      "電圧計の黒い棒（COM）を<b>負の電極</b>につないで 0 V とし、赤い棒を探針として紙の上で動かす。",
      "読みが同じ点を見つけたら「この点を記録」を押す。それをつなぐと 1 本の等電位線になる。",
      "電圧の値を変えてくり返す。最後に、どこでも等電位線と垂直な電気力線を描く（高い電位 → 低い電位）。"],
      rule: "電圧計が読んでいるのは「探針と負の電極の電位差」です。探針を等電位線にそって動かしても読みが変わらないのは、等電位線にそって電荷を動かすとき静電気力が仕事をしないということです。", ruleTag: "ポイント" });

    const vd = PL.ui.verdict(L.readouts.parentNode || L.readouts, { label: "—" });
    const rV = PL.ui.readout(L.readouts, { label: "探針の電位 V", unit: "V" });
    const rE = PL.ui.readout(L.readouts, { label: "探針の位置の電場 E", unit: "V/cm" });
    const rN = PL.ui.readout(L.readouts, { label: "記録した点の数", unit: "" });
    const dv = PL.ui.derived(L.canvasWrap.parentNode, [
      { label: "探針と負極の電位差", unit: "V" },
      { label: "ここでの E = |ΔV/Δd|", unit: "V/cm", hint: "等電位線が密なほど大きい" },
      { label: "V₀/d（平行板の理論値）" },
      { label: "+1 μC を探針から負極まで動かすとき静電気力がする仕事", unit: "μJ", hint: "W = q(V_A − V_B)" }]);

    /* 拉普拉斯方程式數值解（phi 為 0～1，乘上 V₀ 就是電位） */
    const phi = new Float64Array(NX * NY), fix = new Uint8Array(NX * NY);
    let key = "", lines = [], solved = false;
    const elecs = () => { const d = sD.get(); return [{ bar: mode === "plates", x: 12 - d / 2 }, { bar: mode !== "points", x: 12 + d / 2 }]; };
    const onE = (e, x, y, pad) => e.bar ? Math.abs(x - e.x) <= BT + pad && Math.abs(y - 8) <= BH + pad : Math.hypot(x - e.x, y - 8) <= RA + pad;
    function phiAt(x, y) {
      const fx = clamp(x / G, 0, NX - 1.001), fy = clamp(y / G, 0, NY - 1.001), i = fx | 0, j = fy | 0, u = fx - i, v = fy - j, n = j * NX + i;
      return (phi[n] * (1 - u) + phi[n + 1] * u) * (1 - v) + (phi[n + NX] * (1 - u) + phi[n + NX + 1] * u) * v;
    }
    const grad = (x, y) => { const h = G * 0.6; return [(phiAt(x + h, y) - phiAt(x - h, y)) / (2 * h), (phiAt(x, y + h) - phiAt(x, y - h)) / (2 * h)]; };
    function solve() {
      const k = mode + sD.get();
      if (k === key) return;
      key = k;
      const E = elecs();
      for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
        const n = j * NX + i, x = i * G, y = j * G;
        fix[n] = onE(E[0], x, y, 0.01) ? 1 : onE(E[1], x, y, 0.01) ? 2 : 0;
        if (fix[n]) phi[n] = fix[n] === 1 ? 1 : 0;
        else if (!solved) phi[n] = clamp((E[1].x - x) / (E[1].x - E[0].x), 0, 1);
      }
      solved = true;
      // SOR；紙邊用鏡像鄰點（∂V/∂n = 0，電流不會流出紙外）
      for (let it = 0; it < 2500; it++) {
        let mx = 0;
        for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
          const n = j * NX + i;
          if (fix[n]) continue;
          const s = phi[i > 0 ? n - 1 : n + 1] + phi[i < NX - 1 ? n + 1 : n - 1] + phi[j > 0 ? n - NX : n + NX] + phi[j < NY - 1 ? n + NX : n - NX];
          const dd = 1.9 * (s / 4 - phi[n]);
          phi[n] += dd;
          if (dd > mx) mx = dd; else if (-dd > mx) mx = -dd;
        }
        if (mx < 2e-6) break;
      }
      // 電力線：從正電極表面出發，沿 −∇V 一路走到負電極
      lines = [];
      const p = E[0], seeds = [];
      if (p.bar) {
        for (let y = 8 - BH + 0.5; y <= 8 + BH - 0.4; y += 1) seeds.push([p.x + BT + 0.15, y]);
        [-4, -1.5, 1.5, 4].forEach(dy => seeds.push([p.x - BT - 0.15, 8 + dy]));
      } else for (let a = 0; a < 16; a++) { const t = (a + 0.5) / 16 * TAU; seeds.push([p.x + (RA + 0.15) * Math.cos(t), 8 + (RA + 0.15) * Math.sin(t)]); }
      seeds.forEach(sd => {
        let x = sd[0], y = sd[1];
        const pts = [[x, y]];
        for (let n = 0; n < 900; n++) {
          const g = grad(x, y), m = Math.hypot(g[0], g[1]);
          if (m < 1e-5) break;
          x = clamp(x - g[0] / m * 0.15, 0.02, PW - 0.02); y = clamp(y - g[1] / m * 0.15, 0.02, PH - 0.02);
          pts.push([x, y]);
          if (onE(E[1], x, y, 0.05) || phiAt(x, y) < 0.002) break;
        }
        if (pts.length > 4) lines.push(pts);
      });
    }
    const eqCol = f => "rgb(" + Math.round(120 + 135 * f) + "," + Math.round(150 + 40 * (1 - Math.abs(2 * f - 1))) + "," + Math.round(255 - 135 * f) + ")";

    let geo = { ox: 16, oy: 86, s: 26 }, knob = { x: 0, y: 0 };
    const probe={x:20,y:-26,held:false};
    const gProbe = PL.ui.handle(cv, { slider: sX, label: "電圧計の探針（紙の上のどこにでもドラッグ）",
      onGrab(){probe.held=true;},onRelease(){probe.held=false;draw();},
      onDrag: (x, y) => { const k = cv.W / VW; push(sX,(x/k-probe.x-geo.ox)/geo.s);push(sY,(y/k-probe.y-geo.oy)/geo.s);} });
    const gElec = PL.ui.handle(cv, { slider: sD, label: "負の電極（左右に引いて間隔 d を変える）",
      toValue: x => 2 * ((x * VW / cv.W - geo.ox) / geo.s - 12) });
    const gKnob = relGrip(cv, sV, 0.06, "電源のつまみ（上下に引いて電圧 V₀ を変える）", true);

    // Fixed 0–12 V colour scale shared by every electrode layout. Reuse the
    // solved grid while moving the probe. Only the source and geometry can
    // change the false-colour map, not the red lead position.
    let tint, tintKey;
    const tones = [[22,53,101],[31,78,96],[105,78,43],[145,51,39]];
    function potentialMap(ctx, V0, d, x, y, w, h) {
      if (!ctx.canvas?.ownerDocument || typeof ctx.drawImage !== "function") return;
      const key = [V0,d,mode].join("/");
      if (!tint) {
        tint = ctx.canvas.ownerDocument.createElement("canvas");
        tint.width = NX; tint.height = NY;
      }
      if (key !== tintKey) {
        const pen = tint.getContext("2d");
        if (!pen?.createImageData) return;
        const img = pen.createImageData(NX,NY);
        for(let j=0; j<phi.length; j++){
          const u=clamp(V0*phi[j]/4,0,3), i=Math.min(2,Math.floor(u));
          for(let c=0;c<3;c++) img.data[4*j+c]=tones[i][c]+(u-i)*(tones[i+1][c]-tones[i][c]);
          img.data[4*j+3]=255;
        }
        pen.putImageData(img,0,0);
        tintKey=key;
      }
      ctx.drawImage(tint,.5,.5,NX-1,NY-1,x,y,w,h);
    }
    const clock = PL.motion.clock(dt => { flowS += dt * (12 + 5 * sV.get()); draw(); }, { ambient: true });
    function draw() {
      solve();
      cv.clear(); D.bg(cv);
      const V0 = sV.get(), d = sD.get(), E = elecs();
      const tx = sX.get(), ty = sY.get(), pv = phiAt(tx, ty), V = V0 * pv, g = grad(tx, ty), Em = V0 * Math.hypot(g[0], g[1]);
      scaled(cv, (ctx, VH, k) => {
        AP.deskTop(ctx, 0, 0, VW, VH);
        const phone = cv.W<565, oy = phone ? 124:86, s = Math.min((VH-oy-(phone?84:42))/PH,(VW-(phone?189:150))/PW), ox = 16, pw = PW * s, ph = PH * s;
        geo = { ox, oy, s };
        const P = (x, y) => ({ x: ox + x * s, y: oy + y * s });
        // 導電紙（黑色碳膜紙）＋印刷座標格
        ctx.fillStyle = "rgba(0,0,0,0.28)"; ctx.fillRect(ox + 4, oy + 5, pw, ph);
        const pg = ctx.createLinearGradient(ox, oy, ox + pw, oy + ph);
        pg.addColorStop(0, "#36393e"); pg.addColorStop(1, "#25272b");
        ctx.fillStyle = pg; ctx.fillRect(ox, oy, pw, ph);
        const colour = layers.indexOf("eq") >= 0;
        if (colour) potentialMap(ctx,V0,d,ox,oy,pw,ph);
        PL.theme.note(ctx, "#2e3034", ox, oy, pw, ph);
        ctx.lineWidth = 1;
        for (let pass = 0; pass < 2; pass++) {
          ctx.strokeStyle = pass ? "rgba(255,255,255,0.16)" : "rgba(255,255,255,0.06)"; ctx.beginPath();
          for (let i = 1; i < PW; i++) if ((i % 4 === 0) === !!pass) { ctx.moveTo(ox + i * s, oy); ctx.lineTo(ox + i * s, oy + ph); }
          for (let j = 1; j < PH; j++) if ((j % 4 === 0) === !!pass) { ctx.moveTo(ox, oy + j * s); ctx.lineTo(ox + pw, oy + j * s); }
          ctx.stroke();
        }
        for (let i = 4; i < PW; i += 4) raw(ctx, String(i), ox + i * s + 3, oy + (phone?25:13), "rgba(255,255,255,0.78)", phone?23:10, "left", "400");
        raw(ctx, "導電紙（cm）", ox+(tx<8&&ty>12?pw*.385:6), oy + ph - 7, "rgba(255,255,255,0.8)", phone?23:11, "left", "600");
        const gs = s * G, GX = gx => ox + gx * gs, GY = gy => oy + gy * gs;
        // 等位線（每 1 V 一條；電壓高時每 2 V）
        if (layers.indexOf("eq") >= 0) {
          const step = V0 > 8 ? 2 : 1;
          let li = 0;
          for (let lv = step; lv < V0 - 1e-6; lv += step, li++) {
            const f = lv / V0;
            ctx.strokeStyle = eqCol(f); ctx.lineWidth = 1.5; ctx.setLineDash([5, 3]); ctx.beginPath();
            contour(phi, NX, NY, f, (a, b, c, e) => { ctx.moveTo(GX(a), GY(b)); ctx.lineTo(GX(c), GY(e)); });
            ctx.stroke(); ctx.setLineDash([]);
            // 標籤放在兩電極連線（y = 8 cm）與等位線的交點
            const j0 = Math.round(8 / G);
            for (let i = 0; i < NX - 1; i++) {
              const a = phi[j0 * NX + i] - f, b = phi[j0 * NX + i + 1] - f, x = (i + a / (a - b)) * G;
              if ((a < 0) !== (b < 0) && x > E[0].x && x < E[1].x) {
                // A single reference contour is sufficient beside the live
                // voltmeter on small devices. Keep all visible isolines.
                if (!phone || lv === Math.round(.5*V0/step)*step)
                  raw(ctx,lv + " V", ox+x*s+3, oy+8*s+(phone ? -32 : li%2 ? 16 : -7),eqCol(f),phone?24:10);
                break;
              }
            }
          }
          // 探針所在的那一條等位線
          if (pv > 0.004 && pv < 0.996) {
            ctx.strokeStyle = "rgb(110,244,190)"; ctx.lineWidth = 2.6; ctx.beginPath();
            contour(phi, NX, NY, pv, (a, b, c, e) => { ctx.moveTo(GX(a), GY(b)); ctx.lineTo(GX(c), GY(e)); });
            ctx.stroke();
          }
        }
        const lp = lines.map(l => l.map(q => [ox + q[0] * s, oy + q[1] * s]));
        if (layers.indexOf("field") >= 0) {
          ctx.strokeStyle = "rgba(255,232,160,0.55)"; ctx.lineWidth = 1.2;
          lp.forEach(l => {
            ctx.beginPath(); l.forEach((q, i) => i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])); ctx.stroke();
            const m = Math.floor(l.length * 0.45), a = l[m], b = l[Math.min(l.length - 1, m + 2)];
            arrowHead(ctx, a[0], a[1], Math.atan2(b[1] - a[1], b[0] - a[0]), 5, "rgba(255,232,160,0.9)");
          });
        }
        // 導電紙上的電流：沿電力線由正電極流向負電極（速率跟著 V₀）
        if (layers.indexOf("flow") >= 0) lp.forEach(l => PL.motion.flow(ctx, l, flowS, { gap: 34, r: 2.1, color: "#ffd45a", glow: 4 }));
        // 記錄點
        recs.forEach(r => {
          const q = P(r.x, r.y);
          ctx.fillStyle = eqCol(r.v / V0); ctx.beginPath(); ctx.arc(q.x, q.y, 4, 0, TAU); ctx.fill();
          ctx.strokeStyle = "#fff"; ctx.lineWidth = 1.2; ctx.stroke();
          if (recs.length <= 24) raw(ctx, r.v.toFixed(1), q.x + 6, q.y - 5, "rgba(255,255,255,0.85)", 9.5);
        });
        // 電極
        E.forEach((e, idx) => {
          const c = P(e.x, 8);
          if (e.bar) {
            const bw = Math.max(5, 2 * BT * s), bh = 2 * BH * s, gr = ctx.createLinearGradient(c.x - bw / 2, 0, c.x + bw / 2, 0);
            gr.addColorStop(0, "rgb(150,84,40)"); gr.addColorStop(0.5, "rgb(232,160,98)"); gr.addColorStop(1, "rgb(140,78,36)");
            ctx.fillStyle = gr; ctx.fillRect(c.x - bw / 2, c.y - bh / 2, bw, bh);
            ctx.strokeStyle = "rgba(60,30,10,0.8)"; ctx.lineWidth = 1; ctx.strokeRect(c.x - bw / 2, c.y - bh / 2, bw, bh);
            AP.brassDisc(ctx, c.x, c.y - bh / 2 + 6, 4);
          } else { AP.brassDisc(ctx, c.x, c.y, RA * s); AP.brassDisc(ctx, c.x, c.y, 3); }
          raw(ctx, idx ? "−" : "+", c.x, c.y - (e.bar ? BH * s + 6 : RA * s + 6), idx ? "rgb(140,190,255)" : "rgb(255,150,130)", 16, "center", "800");
        });
        const term = e => e.bar ? P(e.x, 8 - BH + 0.25) : P(e.x, 8);
        // 電源供應器、三用電表與導線
        const ps = AP.powerSupply(ctx,16,12,phone?224:150,phone?92:62,phone?"":V0.toFixed(1)+" V",{knob:(V0-2)/10});
        if (phone) AP.lcd(ctx,26,22,143,37,V0.toFixed(1)+" V",{color:"#ff9772",size:24,align:"center"});
        raw(ctx,"直流電源",27,phone?89:65,"#eef3fc",phone?22:13,"left","600");
        knob = { x:phone?219:145.7,y:phone?34:33 };
        const mw = phone?146:108, mx = VW-mw-16, mh=phone?Math.min(205,VH-379):156;
        const mm=voltageMeter(ctx,mx,oy,mw,mh,V.toFixed(2),phone);
        raw(ctx,"電圧計",mx+mw/2,oy+mh+(phone?27:20),light() ? "rgb(60,40,20)" : "rgb(240,220,190)",phone?23:13,"center");
        AP.cable(ctx, [ps.red, term(E[0])], "rgb(200,46,40)", 2.4, 20);
        AP.cable(ctx, [ps.black, term(E[1])], "rgb(36,36,40)", 2.4, 26);
        const tb = E[1].bar ? P(E[1].x, 8 + BH - 0.25) : P(E[1].x, 8);
        AP.cable(ctx, [mm.black, tb], "rgb(36,36,40)", 2, 30);
        // 探針：鋼針＋紅色握柄，導線接回電表紅孔
        const t = P(tx, ty);
        // 把探針握柄朝紙內收，拖曳期間保持方向。紙邊上的電位與供電讀數不會被握柄遮住。
        if(!probe.held){const dx=tx>18?-1:1;probe.x=dx*(ty<4?13:20);probe.y=ty<4?38:-26;}
        const at=d=>[t.x+d*probe.x,t.y+d*probe.y], [xEnd,yEnd]=at(1.53);
        AP.cable(ctx,[{x:xEnd,y:yEnd},mm.red],"rgb(200,46,40)",2,24);
        ctx.lineCap="round";
        D.line(ctx,...at(0),...at(.46),"rgb(206,212,220)",2);
        D.line(ctx,...at(.46),...at(1.53),"rgb(190,38,34)",8);
        D.line(ctx,...at(.55),...at(1.4),"rgba(255,190,180,0.6)",2);
        ctx.lineCap="butt";
        // 探針處的電場方向（⊥ 等位線）
        if (Em > 0.02 && pv > 0.004 && pv < 0.996) {
          const ux = -g[0] / Math.hypot(g[0], g[1]), uy = -g[1] / Math.hypot(g[0], g[1]), len = clamp(14 + Em * 26, 18, 54);
          ctx.strokeStyle = "rgb(110,244,190)"; ctx.lineWidth = 1.4; ctx.beginPath();
          ctx.moveTo(t.x - uy * 14, t.y + ux * 14); ctx.lineTo(t.x + uy * 14, t.y - ux * 14); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(t.x + ux * 6 - uy * 6, t.y + uy * 6 + ux * 6); ctx.lineTo(t.x - uy * 6, t.y + ux * 6); ctx.stroke();
          D.arrow(ctx, t.x, t.y, t.x + ux * len, t.y + uy * len, { color: "#ffe36e", width: 2.2, head: 8 });
          raw(ctx, "E", t.x + ux * (len + 9) - 4, t.y + uy * (len + 9) + 4, "#ffe36e", 12, "left", "800");
        }
        ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(t.x, t.y, 2.2, 0, TAU); ctx.fill();
        // Keep a local field reading beside the probe's voltmeter.
        const ey = oy + mh + (phone?58:61), ex = mx + mw/2;
        D.rect(ctx, mx + 1, ey - 17, mw-2, phone?130:103, { fill: "#172a3d", r: 7, stroke: "#47627a" });
        D.text(ctx, "|E|", ex, ey + 8, { color: "#f3f9fc", size: phone?23:15, align: "center", weight: "700" });
        D.text(ctx, Em.toFixed(2) + " V/cm", ex, ey + (phone?42:30), { color: "#ffcf63", maxWidth:mw-7,size: phone?23:14, align: "center", weight: "700" });
        if (Math.hypot(...g) > 1e-8 && Em > 0) {
          const a = Math.atan2(-g[1], -g[0]), yd = ey+(phone?77:56);
          D.line(ctx, ex - 15 * Math.sin(a), yd + 15 * Math.cos(a), ex + 15 * Math.sin(a), yd - 15 * Math.cos(a), "#83e8c5", 2);
          D.arrow(ctx, ex, yd, ex + 20 * Math.cos(a), yd + 20 * Math.sin(a), { color: "#ffcf63", width: 2, head: 7 });
        }
        // 畫布上的關鍵式
        const cx0 = phone?276:182, cw = VW-cx0-16, slim=phone;
        AP.infoCard(ctx, cx0, 12, cw, slim?90:62);
        D.text(ctx, slim?"E = −ΔV/Δd    W = q(V_A − V_B)":"E = −ΔV/Δd　　W_AB = q(V_A − V_B)", cx0 + 12, slim?44:36, {maxWidth:cw-24,size: slim ? 24 : 14, weight: "800", color: PL.col("text") });
        D.text(ctx, slim ? "等電位線が密 → 電場が強い" : "電気力線 ⊥ 等電位線。高い電位から低い電位へ向かう。等電位線が密 → 電場が強い", cx0 + 12, slim?82:60, {maxWidth:cw-24,size: slim ? 22 : 11.5, color: PL.col("text-dim") });
        gProbe.place((t.x+probe.x)*k,(t.y+probe.y)*k);
        const em = P(E[1].x, 8);
        if (colour) {
          const y = ey + (phone ? 126:105), grad = ctx.createLinearGradient(mx,y,mx+mw,y);
          tones.forEach((tone,j)=>grad.addColorStop(j/3,"rgb("+tone.join(",")+")"));
          D.rect(ctx,mx,y,mw,phone?21:13,{fill:grad,r:4});
          const x=mx+mw*V/12;
          D.line(ctx,x,y-3,x,y+(phone?24:16),"#ffffff",phone?4:2);
          for(const q of [0,12]) raw(ctx,q+" V",mx+mw*q/12,y+(phone?48:29),light()?"#453224":"#f7efe1",phone?23:12,q?"right":"left");
        }
        const railY = oy + ph + (phone ? 36 : 21), xL = P(E[0].x,8).x;
        D.line(ctx,xL,railY,em.x,railY,PL.col("text-dim"),2);
        for(const x of [xL,em.x]) D.line(ctx,x,railY-8,x,railY+8,PL.col("text-dim"),3);
        D.disc(ctx,em.x,railY,phone?10:6,{fill:NEG,stroke:PL.col("panel-solid"),width:1.5});
        tag(ctx,"d = "+PL.fmt(sD.get(),1)+" cm",ox+6,railY+7,{size:phone?23:13});
        gElec.place(em.x * k, railY * k);
        gKnob.place(knob.x * k, knob.y * k);
      });
      // 讀數與判讀
      rV.set(V, 2); rE.set(Em, 2); rN.set(String(recs.length));
      cv.state = { phi, NX, NY, G, contour, lines, flowS, E, g, recs, layers, pv };
      dv.set(0, V, 2); dv.set(1, Em, 2); dv.set(2, (V0 / d).toFixed(2) + " V/cm"); dv.set(3, V, 2);
      if (mode !== "plates") dv.set(2, "平行板のときだけ使える");
      const step = V0 > 8 ? 2 : 1, near = Math.round(V / step) * step;
      if (pv >= 0.996) vd.set("探針が正の電極にふれた：V = V₀ = " + V0 + " V（電極全体が等電位）", "warn");
      else if (pv <= 0.004) vd.set("探針が負の電極にふれた：V = 0（電圧計の黒い棒がここにつながっている）", "warn");
      else if (Math.abs(V - near) < 0.06 && near > 0 && near < V0) vd.set("探針は " + near + " V の等電位線の上：この線にそって電荷を動かしても静電気力は仕事をしない", "ok");
      else vd.set("探針の電位 " + V.toFixed(2) + " V、電場 " + Em.toFixed(2) + " V/cm" + (mode === "plates" && Math.abs(tx - 12) < d / 2 - 1 && Math.abs(ty - 8) < 3.5 ? "。板のあいだの等電位線は等間隔で、一様な電場" : "。向きは電位の低いほう"), "info");
    }
    cv.onResize(() => draw()); draw();
    return { stop() { clock.stop(); cv.destroy(); }, rerender: () => draw() };
  }});

  /* =====================================================================
     2. 電位與電位能：點電荷的電位地形
     氣墊桌（幾乎無摩擦）上放兩顆帶電金屬球，帶電小圓盤是試驗電荷。
     色階＝電位（紅高藍低），放手後小圓盤受 qE 加速：U 減少多少、K 就增加多少。
     ===================================================================== */
  PL.register("electric-potential", { build(root) {
    const L = PL.ui.layout(root, { chrome: "quiet" });
    const cv = PL.canvas.create(L.canvasWrap, 0.64, null, {minAspect:.56,minH:309});
    const KC = 8.99e9, QT = 1e-7, MS = 0.005, RS = 0.03, RP = 0.015, TW = 1.2, TH = 0.6, X1 = 0.35, Y0 = 0.3, SLOW = 0.25;
    const NXg = 61, NYg = 31;
    let qs = 1, layers = ["map", "path", "axis"];
    PL.ui.section(L.controls, "電場をつくる電荷（絶縁棒の上の金属球）");
    const sQ1 = PL.ui.slider(L.controls, { label: "Q₁", min: -5, max: 5, step: 0.5, value: 3, unit: "μC", digits: 1, onInput: () => resetPuck() });
    const sQ2 = PL.ui.slider(L.controls, { label: "Q₂", min: -5, max: 5, step: 0.5, value: -3, unit: "μC", digits: 1, onInput: () => resetPuck() });
    const sD = PL.ui.slider(L.controls, { label: "2 つの球の距離 d", min: 20, max: 75, step: 1, value: 50, unit: "cm", digits: 0, onInput: () => resetPuck() });
    PL.ui.section(L.controls, "試験電荷（帯電した小さな円板、m = 5 g）");
    const cQ = PL.ui.chipGroup(L.controls, { value: "p", mode: "置く電荷", options: [{ value: "p", label: "+q = +0.1 μC" }, { value: "n", label: "−q = −0.1 μC" }],
      onChange: v => { qs = v === "p" ? 1 : -1; resetPuck(); } });
    const sX = PL.ui.slider(L.controls, { label: "はなす位置 x", min: 2, max: 118, step: 1, value: 48, unit: "cm", digits: 0, onInput: () => resetPuck() });
    const sY = PL.ui.slider(L.controls, { label: "はなす位置 y", min: 2, max: 58, step: 1, value: 14, unit: "cm", digits: 0, onInput: () => resetPuck() });
    const row = PL.ui.buttonRow(L.controls);
    PL.ui.button(row, "試験電荷をはなす", () => release(), { trigger: true });
    PL.ui.button(row, "はなす位置にもどす", () => resetPuck());
    PL.ui.chipGroup(L.controls, { multi: true, value: ["map", "path", "axis"], options: [
      { value: "map", label: "電位の色分け＋等電位線" }, { value: "path", label: "A→B の 2 つの道すじ" }, { value: "axis", label: "結ぶ線上の E=0／V=0" }],
      onChange: v => { layers = v; draw(); } });
    const pre = (a, b, d, q) => () => { qs = q; cQ.set(q > 0 ? "p" : "n"); push(sQ1, a); push(sQ2, b); push(sD, d); resetPuck(); };
    PL.ui.presets(L.controls, { label: "出題の場面", options: [
      { label: "電気双極子 +3／−3", apply: pre(3, -3, 50, 1) },
      { label: "同じ符号で同じ量 +3／+3", apply: pre(3, 3, 50, 1) },
      { label: "+4 と −1（E=0 は外側）", apply: pre(4, -1, 40, 1) },
      { label: "負の試験電荷 −q", apply: pre(3, -3, 50, -1) }] });

    const vd = PL.ui.verdict(L.readouts.parentNode || L.readouts, { label: "—" });
    const rV = PL.ui.readout(L.readouts, { label: "その位置の電位 V", unit: "kV" });
    const rU = PL.ui.readout(L.readouts, { label: "静電気力による位置エネルギー U = qV", unit: "mJ" });
    const rK = PL.ui.readout(L.readouts, { label: "運動エネルギー K", unit: "mJ" });
    const rW = PL.ui.readout(L.readouts, { label: "静電気力のする仕事 W = U₀ − U", unit: "mJ" });
    const rE = PL.ui.readout(L.readouts, { label: "電場の大きさ E", unit: "kN/C" });
    const dv = PL.ui.derived(L.canvasWrap.parentNode, [
      { label: "結ぶ線上で E = 0（Q₁ からの距離）", unit: "", hint: "同じ符号ならあいだに、違う符号なら小さい電荷の外側に" },
      { label: "結ぶ線上で V = 0（Q₁ からの距離）", unit: "", hint: "電位はスカラーなので、そのままたす" },
      { label: "無限遠からはなす位置まで運ぶとき、外力がする仕事 qV", unit: "mJ" }]);

    const src = () => [{ x: X1, y: Y0, q: sQ1.get() * 1e-6 }, { x: X1 + sD.get() / 100, y: Y0, q: sQ2.get() * 1e-6 }];
    function field(x, y, S) {
      let V = 0, ex = 0, ey = 0;
      // 金屬球：外面和點電荷一樣，裡面電場是零、電位等於球面的電位
      S.forEach(c => { const dx = x - c.x, dy = y - c.y, r = Math.hypot(dx, dy); if (r < RS) { V += KC * c.q / RS; return; } const f = KC * c.q / (r * r * r); V += KC * c.q / r; ex += f * dx; ey += f * dy; });
      return { V, ex, ey };
    }
    const P = { x: 0.48, y: 0.14, vx: 0, vy: 0, ax: 0, ay: 0 };
    let works = { key: "" };
    let moving = false, stuck = "", U0 = 0, trail = [], B = { x: 1.02, y: 0.5 }, gridKey = "", grid = new Float64Array(NXg * NYg), escale = 10;
    function accel(S) { const f = field(P.x, P.y, S); P.ax = qs * QT * f.ex / MS; P.ay = qs * QT * f.ey / MS; }
    function resetPuck() {
      moving = false; stuck = ""; trail = [];
      P.x = sX.get() / 100; P.y = sY.get() / 100; P.vx = P.vy = 0;
      U0 = qs * QT * field(P.x, P.y, src()).V;
      escale = Math.max(5, Math.abs(U0) * 1000 * 1.5);
      draw();
    }
    function release() {
      if (stuck) resetPuck();
      if (moving) return;
      const S = src();
      if (S.some(c => Math.hypot(P.x - c.x, P.y - c.y) < RS + RP)) { stuck = "球の上"; draw(); return; }
      U0 = qs * QT * field(P.x, P.y, S).V; accel(S); moving = true; trail = [[P.x, P.y]];
      clock.start();
    }
    function advance(dt) {
      const S = src();
      let left = dt * SLOW;
      while (left > 1e-9 && moving) {
        const h = Math.min(left, 2e-4); left -= h;
        // 速度 Verlet：能量守恆比尤拉法好得多
        P.vx += P.ax * h / 2; P.vy += P.ay * h / 2;
        P.x += P.vx * h; P.y += P.vy * h;
        if (P.x < RP) { P.x = 2 * RP - P.x; P.vx = -P.vx; } if (P.x > TW - RP) { P.x = 2 * (TW - RP) - P.x; P.vx = -P.vx; }
        if (P.y < RP) { P.y = 2 * RP - P.y; P.vy = -P.vy; } if (P.y > TH - RP) { P.y = 2 * (TH - RP) - P.y; P.vy = -P.vy; }
        accel(S);
        P.vx += P.ax * h / 2; P.vy += P.ay * h / 2;
        S.forEach((c, i) => { if (Math.hypot(P.x - c.x, P.y - c.y) < RS + RP) { moving = false; stuck = i ? "Q₂" : "Q₁"; P.vx = P.vy = 0; } });
      }
      const last = trail[trail.length - 1];
      if (!last || Math.hypot(P.x - last[0], P.y - last[1]) > 0.006) { trail.push([P.x, P.y]); if (trail.length > 400) trail.shift(); }
    }
    function workAlong(pt, S) {
      /*
       * 沿路把 F·Δs 加起來。電荷旁邊的電場變化很快、穿過球面時還會突然變成零，等距切 500 段會差到一倍以上，
       * 「和路徑無關」反而被自己算出來的數字推翻；所以變化大的地方自動對半切細（自適應辛普森積分）。
       */
      const h = 1e-6, g = u => {
        const a = pt(Math.max(0, u - h)), b = pt(Math.min(1, u + h)), p = pt(u), f = field(p.x, p.y, S), k = 1 / (Math.min(1, u + h) - Math.max(0, u - h));
        return qs * QT * (f.ex * (b.x - a.x) + f.ey * (b.y - a.y)) * k;
      };
      const part = (a, b, fa, fm, fb, whole, n) => {
        const m = (a + b) / 2, fl = g((a + m) / 2), fr = g((m + b) / 2), l = (m - a) / 6 * (fa + 4 * fl + fm), r = (b - m) / 6 * (fm + 4 * fr + fb);
        return n <= 0 || Math.abs(l + r - whole) < 1e-9 ? l + r : part(a, m, fa, fl, fm, l, n - 1) + part(m, b, fm, fr, fb, r, n - 1);
      };
      let W = 0;
      for (let i = 0; i < 40; i++) {
        const a = i / 40, b = (i + 1) / 40, fa = g(a), fm = g((a + b) / 2), fb = g(b);
        W += part(a, b, fa, fm, fb, (b - a) / 6 * (fa + 4 * fm + fb), 26);
      }
      return W;
    }
    function axisRoots(S) {
      const out = { e: [], v: [] };
      let pe = null, pv = null;
      for (let x = 0.005; x <= TW - 0.005; x += 0.0025) {
        if (S.some(c => Math.abs(x - c.x) < RS)) { pe = pv = null; continue; }
        const f = field(x, Y0, S);
        if (pe != null && (pe < 0) !== (f.ex < 0) && Math.abs(f.ex) + Math.abs(pe) > 1) out.e.push(x - 0.00125);
        if (pv != null && (pv < 0) !== (f.V < 0)) out.v.push(x - 0.00125);
        pe = f.ex; pv = f.V;
      }
      return out;
    }

    let geo = { ox: 24, oy: 24, s: 600 };
    const gQ2 = PL.ui.handle(cv, { slider: sD, label: "金属球 Q₂（左右に引いて距離 d を変える）", toValue: x => ((x * VW / cv.W - geo.ox) / geo.s - X1) * 100 });
    const gPuck = PL.ui.handle(cv, { slider: sX, label: "試験電荷（どこにでもドラッグしてはなす）",
      onDrag: (x, y) => { const k = cv.W / VW; push(sX, (x / k - geo.ox) / geo.s * 100); push(sY, (y / k - geo.oy) / geo.s * 100); },
      onRelease: () => release() });
    const gB = PL.ui.handle(cv, { label: "終点 B（2 つの道すじを比べる）",
      onDrag: (x, y) => { const k = cv.W / VW; B = { x: clamp((x / k - geo.ox) / geo.s, 0.03, TW - 0.03), y: clamp((y / k - geo.oy) / geo.s, 0.03, TH - 0.03) }; draw(); } });

    const clock = PL.motion.clock(dt => { if (moving && dt > 0) advance(dt); draw(); });
    function draw() {
      const S = src(), f = field(P.x, P.y, S), U = qs * QT * f.V, K = 0.5 * MS * (P.vx * P.vx + P.vy * P.vy);
      const VA = field(sX.get() / 100, sY.get() / 100, S).V;
      const rts = axisRoots(S);
      cv.clear(); D.bg(cv);
      scaled(cv, (ctx, VH, k) => {
        AP.deskTop(ctx, 0, 0, VW, VH);
        const t = AP.airTable(ctx, 14, 14, VW - 28, Math.min(VH - 112, (VW - 48) * TH / TW + 20));
        const s = t.w / TW, ox = t.x, oy = t.y;
        geo = { ox, oy, s };
        const X = x => ox + x * s, Y = y => oy + y * s;
        // 電位色階與等位線（格點值只在電荷或距離改變時重算）
        const kk = sQ1.get() + "|" + sQ2.get() + "|" + sD.get();
        if (kk !== gridKey) { gridKey = kk; for (let j = 0; j < NYg; j++) for (let i = 0; i < NXg; i++) grid[j * NXg + i] = field(i * TW / (NXg - 1), j * (t.h / s) / (NYg - 1), S).V / 1000; }
        const cw = t.w / (NXg - 1), ch = t.h / (NYg - 1);
        if (layers.indexOf("map") >= 0) {
          for (let j = 0; j < NYg - 1; j++) for (let i = 0; i < NXg - 1; i++) {
            const n = j * NXg + i, v = (grid[n] + grid[n + 1] + grid[n + NXg] + grid[n + NXg + 1]) / 4, a = 0.46 * (1 - Math.exp(-Math.abs(v) / 70));
            if (a < 0.02) continue;
            ctx.fillStyle = v > 0 ? "rgba(232,70,52," + a.toFixed(3) + ")" : "rgba(48,110,232," + a.toFixed(3) + ")";
            ctx.fillRect(ox + i * cw, oy + j * ch, cw + 0.6, ch + 0.6);
          }
          [-320, -160, -80, -40, -20, 20, 40, 80, 160, 320].forEach(lv => {
            ctx.strokeStyle = lv > 0 ? "rgba(196,50,36,0.75)" : "rgba(36,84,196,0.75)"; ctx.lineWidth = 1; ctx.beginPath();
            contour(grid, NXg, NYg, lv, (a, b, c, e) => { ctx.moveTo(ox + a * cw, oy + b * ch); ctx.lineTo(ox + c * cw, oy + e * ch); });
            ctx.stroke();
          });
          ctx.strokeStyle = PL.col("accent"); ctx.lineWidth = 2; ctx.setLineDash([6, 4]); ctx.beginPath();
          contour(grid, NXg, NYg, 0, (a, b, c, e) => { ctx.moveTo(ox + a * cw, oy + b * ch); ctx.lineTo(ox + c * cw, oy + e * ch); });
          ctx.stroke(); ctx.setLineDash([]);
        }
        const fz = cv.W < 565 ? Math.min(2.38,1.17/k) : 1;
        const chargeLabel = (p,i) => {
          const x = X(p.x) + (i?1:-1)*(fz>1?58:13);
          return { x:clamp(x, fz>1?121:80,VW-(fz>1?121:80)), y:Y(p.y)+RS*s+(fz>1?59:25) };
        };      // 手機上整張圖縮小，字跟著放大
        // 連線上的 V = 0 與 E = 0。小螢幕把標注朝上引出，避免壓住試驗電荷或右邊的帶電球。
        const zeroLabels=[];
        if(layers.indexOf("axis")>=0){
          const y=Y(Y0);
          D.line(ctx,ox,y,ox+t.w,y,PL.col("text-faint"),1,[3,4]);
          for(const zeroE of [false,true]){
            const color=zeroE?"#8e44ad":PL.col("accent");
            for(const pos of zeroE?rts.e:rts.v){
              const x=X(pos),tx=clamp(x,69,VW-69);
              if(zeroE){
                D.line(ctx,x-6,y-6,x+6,y+6,color,2.4);
                D.line(ctx,x-6,y+6,x+6,y-6,color,2.4);
              }else{
                ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(x,y-6);ctx.lineTo(x+6,y);ctx.lineTo(x,y+6);ctx.lineTo(x-6,y);ctx.closePath();ctx.fill();
              }
              const close=[S[1],P,B].some(p=>Math.abs(X(p.x)-tx)<(fz>1?97:52)&&Math.abs(Y(p.y)-y)<(fz>1?92:47));
              const dy=close?(zeroE?-63:fz>1?133:75):zeroE?-21:fz>1?34:26;
              if(close)D.line(ctx,x,y+(zeroE?-9:9),tx,y+dy+(zeroE?10:-24),color,1,[3,4]);
              tag(ctx,zeroE?"E = 0":"V = 0",tx,y+dy,{align:"center",color,size:10*fz});
              zeroLabels.push({x:tx,y:y+dy});
            }
          }
        }
        // 兩條路徑：A（放手點）→ B
        let W1 = 0, W2 = 0;
        const A = { x: sX.get() / 100, y: sY.get() / 100 };
        if (layers.indexOf("path") >= 0) {
          const mx = (A.x + B.x) / 2, my = (A.y + B.y) / 2, ll = Math.hypot(B.x - A.x, B.y - A.y) || 1;
          let nx = -(B.y - A.y) / ll, ny = (B.x - A.x) / ll;
          if (my + ny * 0.24 < 0.04 || my + ny * 0.24 > TH - 0.04) { nx = -nx; ny = -ny; }
          const cxp = mx + nx * 0.24, cyp = my + ny * 0.24;
          const p1 = u => ({ x: A.x + (B.x - A.x) * u, y: A.y + (B.y - A.y) * u });
          const p2 = u => ({ x: (1 - u) * (1 - u) * A.x + 2 * u * (1 - u) * cxp + u * u * B.x, y: (1 - u) * (1 - u) * A.y + 2 * u * (1 - u) * cyp + u * u * B.y });
          const wk = [A.x, A.y, B.x, B.y, qs, S[0].q, S[1].q, S[1].x].join("|");      // 兩個端點和電荷沒動就不用重算
          if (wk !== works.key) works = { key: wk, a: workAlong(p1, S), b: workAlong(p2, S) };
          W1 = works.a; W2 = works.b;
          ctx.setLineDash([4, 4]); ctx.lineWidth = 2;
          ctx.strokeStyle = PL.col("accent-2"); ctx.beginPath(); ctx.moveTo(X(A.x), Y(A.y)); ctx.lineTo(X(B.x), Y(B.y)); ctx.stroke();
          ctx.strokeStyle = PL.col("accent-3"); ctx.beginPath(); ctx.moveTo(X(A.x), Y(A.y)); ctx.quadraticCurveTo(X(cxp), Y(cyp), X(B.x), Y(B.y)); ctx.stroke();
          ctx.setLineDash([]);
          // 編號放在離兩個電量標籤最遠的那一段
          const far = (p, us, avoid) => us.flatMap(u => [0,-31,31].map(dy => {
            const q = p(u), qx = X(q.x), qy = Y(q.y)+dy;
            const d = Math.min(...S.map((c,i) => {
              const tag = chargeLabel(c,i);
              return Math.hypot(Math.max(0,Math.abs(qx+15-tag.x)-(fz>1?121:67)), Math.abs(qy-tag.y));
            }), ...zeroLabels.map(t=>Math.hypot(Math.max(0,Math.abs(qx+15-t.x)-51),qy-t.y)),
            Math.hypot(qx-X(A.x),qy-Y(A.y)), Math.hypot(qx-X(B.x),qy-Y(B.y)),
            avoid ? Math.hypot(qx-avoid.qx,qy-avoid.qy) : Infinity);
            return { qx,qy,dy,d:Math.min(d,55)-Math.abs(dy)*.55 };
          })).sort((a,b)=>b.d-a.d)[0];
          const n1 = far(p1,[.19,.27,.36,.45,.54,.63,.72,.81]), n2 = far(p2,[.17,.23,.31,.42,.49,.58,.69,.77,.84],n1);
          for (const n of [n1,n2]) if (n.dy) D.line(ctx,n.qx,n.qy-n.dy,n.qx+4,n.qy-6,PL.col("text-dim"),1.25);
          D.text(ctx, "①", n1.qx + 5, n1.qy - 5, { color: PL.col("accent-2"), size: 12 * fz, weight: "800" });
          D.text(ctx, "②", n2.qx + 4, n2.qy - 4, { color: PL.col("accent-3"), size: 12 * fz, weight: "800" });
          D.disc(ctx, X(B.x), Y(B.y), 6, { fill: PL.col("panel-solid"), stroke: PL.col("text"), width: 2 });
          D.text(ctx, "B", X(B.x) + 9, Y(B.y) + 4, { size: 12 * fz, weight: "800", color: PL.col("text") });
          D.text(ctx, "A", X(A.x) - (fz>1?35:22), Y(A.y) + 4, { size: 12 * fz, weight: "800", color: PL.col("text") });
        }
        // 金屬球（絕緣柱頂端，俯視）
        S.forEach((c, i) => {
          const cx = X(c.x), cy = Y(c.y), r = RS * s;
          ctx.fillStyle = "rgba(0,0,0,0.25)"; ctx.beginPath(); ctx.arc(cx + 3, cy + 4, r, 0, TAU); ctx.fill();
          const gr = ctx.createRadialGradient(cx - r * 0.35, cy - r * 0.4, 1, cx, cy, r);
          gr.addColorStop(0, "rgb(250,252,255)"); gr.addColorStop(0.55, c.q > 0 ? "rgb(226,150,140)" : c.q < 0 ? "rgb(140,170,226)" : "rgb(176,184,196)"); gr.addColorStop(1, c.q > 0 ? "rgb(150,50,40)" : c.q < 0 ? "rgb(40,70,150)" : "rgb(90,98,110)");
          ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(cx, cy, r, 0, TAU); ctx.fill();
          raw(ctx, c.q > 0 ? "+" : c.q < 0 ? "−" : "0", cx, cy + 6, "#fff", 17, "center", "800");
          tag(ctx, (i ? "Q₂ = " : "Q₁ = ") + (c.q > 0 ? "+" : "") + (c.q * 1e6).toFixed(1) + " μC", chargeLabel(c,i).x,chargeLabel(c,i).y, { align: "center", color: c.q >= 0 ? POS : NEG, size: 10 * fz });
        });
        // 軌跡與試驗電荷
        if (trail.length > 1) { ctx.strokeStyle = "rgba(255,190,40,0.85)"; ctx.lineWidth = 2; ctx.beginPath(); trail.forEach((q, i) => i ? ctx.lineTo(X(q[0]), Y(q[1])) : ctx.moveTo(X(q[0]), Y(q[1]))); ctx.stroke(); }
        const px = X(P.x), py = Y(P.y), pr = RP * s;
        ctx.fillStyle = "rgba(0,0,0,0.25)"; ctx.beginPath(); ctx.arc(px + 2, py + 3, pr, 0, TAU); ctx.fill();
        const pg = ctx.createRadialGradient(px - pr * 0.3, py - pr * 0.3, 1, px, py, pr);
        pg.addColorStop(0, "rgb(255,246,190)"); pg.addColorStop(1, "rgb(222,160,20)");
        ctx.fillStyle = pg; ctx.beginPath(); ctx.arc(px, py, pr, 0, TAU); ctx.fill();
        ctx.strokeStyle = "rgba(110,70,0,0.8)"; ctx.lineWidth = 1; ctx.stroke();
        raw(ctx, qs > 0 ? "+" : "−", px, py + 4.5, "rgb(90,50,0)", 13, "center", "800");
        const Fm = Math.hypot(f.ex, f.ey);
        if (Fm > 1 && !stuck) { const len = clamp(10 + 9 * Math.log10(1 + Fm / 2e3), 14, 60), ux = qs * f.ex / Fm, uy = qs * f.ey / Fm; D.arrow(ctx, px + ux * (pr + 2), py + uy * (pr + 2), px + ux * (pr + 2 + len), py + uy * (pr + 2 + len), { color: "#e67e22", width: 2.4, head: 8 }); }
        // 下方：關鍵式與能量長條
        const by = t.y + t.h + 18, bh = VH - by - 8;
        AP.infoCard(ctx, 14, by, 380, bh);
        const crowded = fz > 1 && layers.indexOf("path") >= 0;      // 手機上放兩行就好
        if (crowded && bh > 94) {
          for(const [i,value] of [W1,W2].entries()) D.text(ctx, (i ? "②  " : "①  ") + (value*1e3).toFixed(2) + " mJ", 30, by+bh*(.256+i*.31), {size:26,weight:"700",color:i?PL.col("accent-3"):PL.col("accent-2")});
          D.text(ctx, "2 つの道で仕事は同じ", 30, by+bh*.87, {size:22,weight:"700",maxWidth:345,color:PL.col("ok")});
        } else {
        if (!crowded) D.text(ctx, fz > 1 ? "V = kQ/r　　U = qV" : "V = kQ/r　U = qV　W_A→B = q(V_A − V_B) = −ΔU", 24, by + 22, { size: 12.5 * fz, weight: "800", color: PL.col("text") });
        if (layers.indexOf("path") >= 0) {
          D.text(ctx, crowded ? "仕事：① " + (W1 * 1e3).toFixed(2) + "　② " + (W2 * 1e3).toFixed(2) + " mJ" : "道すじ① W = " + (W1 * 1e3).toFixed(2) + " mJ　道すじ② W = " + (W2 * 1e3).toFixed(2) + " mJ", 24, by + (crowded ? 26 : 42), { maxWidth:354, size: 11.5 * Math.min(fz, 1.8), color: PL.col("text") });
          D.text(ctx, fz > 1 ? "2 つの道で仕事は同じ" : "q(V_A − V_B) = " + (qs * QT * (VA - field(B.x, B.y, S).V) * 1e3).toFixed(2) + " mJ → 静電気力の仕事は道すじによらない", 24, by + (crowded ? 54 : 60), { maxWidth:354,size: 11 * fz, color: PL.col("ok"), weight: "700" });
        } else (fz > 1 ? ["正電荷は電位の低いほうへ加速", "負電荷は電位の高いほうへ加速"] : ["正電荷は電位の低いほうへ、負電荷は電位の高いほうへ加速する"]).forEach((q, i) => D.text(ctx, q,24,by+(fz>1?56+i*29:46), { size: 11.5 * Math.min(fz, 1.82), color: PL.col("text-dim") }));
        }
        const ex0 = 404, ew = VW - 14 - ex0;
        AP.infoCard(ctx, ex0, by, ew, bh);
        const big = fz > 1 && bh > 94, half = big ? 65 : (ew-180)/2, zx = ex0 + 99 + half, bars = [["U = qV", U * 1e3, U >= 0 ? POS : NEG], ["K", K * 1e3, "#27ae60"], ["U + K", (U + K) * 1e3, PL.col("text-dim")]];
        bars.forEach((b, i) => {
          const row = (bh - 12)/3, hh = Math.min(28,row-5), yy = by + 6 + (i+.5)*row - hh/2, w = clamp(b[1] / escale, -1, 1) * half;
          D.text(ctx, b[0], ex0 + 10, yy + hh*.5 + (big?7:4), { maxWidth:86,size: big?22:11, weight: "700", color: PL.col("text") });
          ctx.fillStyle = b[2]; ctx.fillRect(Math.min(zx, zx + w), yy, Math.abs(w), hh);
          D.text(ctx, b[1].toFixed(2) + " mJ", ex0 + ew - 10, yy + hh*.5 + (big?7:4), {maxWidth:big?139:100,size:big?22:11, align: "right", color: PL.col("text") });
        });
        D.line(ctx, zx, by + 8, zx, by + bh - 6, PL.col("text-faint"), 1);
        gQ2.place(X(S[1].x) * k, Y(S[1].y) * k);
        gPuck.place(px * k, py * k);
        if (layers.indexOf("path") >= 0) gB.place(X(B.x) * k, Y(B.y) * k); else gB.hide();
      });
      cv.state = { S, at: (x, y) => field(x, y, S).V / 1000, key: gridKey, wide: TW, high: TH, x: P.x, y: P.y, trail, q: qs, U: U * 1e3, K: K * 1e3, V: f.V / 1000, moving, stuck, fx: qs * f.ex, fy: qs * f.ey, map: layers.indexOf("map") >= 0, path: layers.indexOf("path") >= 0, A: { x: sX.get() / 100, y: sY.get() / 100 }, B };
      rV.set(f.V / 1000, 1); rU.set(U * 1e3, 2); rK.set(K * 1e3, 2); rW.set((U0 - U) * 1e3, 2); rE.set(Math.hypot(f.ex, f.ey) / 1000, 1);
      const fmtR = a => a.length ? a.map(x => ((x - X1) * 100).toFixed(1) + " cm").join("、") : "なし";
      dv.set(0, fmtR(rts.e)); dv.set(1, fmtR(rts.v)); dv.set(2, qs * QT * VA * 1e3, 2);
      if (stuck) vd.set("試験電荷が " + stuck + " にぶつかった：ずっと引きよせられ、U は減り続け、K は増え続ける", "warn");
      else if (moving) vd.set("U が " + ((U0 - U) * 1e3).toFixed(2) + " mJ 減る → K が " + (K * 1e3).toFixed(2) + " mJ 増える：U + K は保存", "ok");
      else vd.set(qs > 0 ? "正電荷ははなすと、電位の低いほう（青）へ加速する" : "負電荷ははなすと、電位の高いほう（赤）へ加速する", "info");
    }
    cv.onResize(() => draw());
    resetPuck();
    return { stop() { clock.stop(); cv.destroy(); }, rerender: () => draw() };
  }});

  /* =====================================================================
     3. 平行板電容器
     與 PhET 相同的理想化：介電質塊的厚度恰好填滿板間，只改變插入的比例 f，
     等效為兩個並聯電容：C = ε₀A[(1 − f) + κf]/d。
     ===================================================================== */
  PL.register("parallel-plate-capacitor", { build(root) {
    const L = PL.ui.layout(root, { chrome: "quiet" });
    const cv = PL.canvas.create(L.canvasWrap, 0.64, null, {minAspect:.55,minH:303});
    const EPS = 8.85e-12, PXMM = 14, PXCM = 12, CX = 330;
    let conn = true, Qlock = 0, base = null, flowS = 0, flowA = 0, lastQ = null;
    PL.ui.section(L.controls, "電池");
    const cSw = PL.ui.chipGroup(L.controls, { value: "on", mode: "電池", options: [{ value: "on", label: "電池をつないだまま" }, { value: "off", label: "電池を外す" }], onChange: v => setConn(v === "on") });
    const sVb = PL.ui.slider(L.controls, { label: "電池の電圧 ε", min: 1.5, max: 12, step: 0.5, value: 6, unit: "V", digits: 1, onInput: () => draw() });
    PL.ui.section(L.controls, "コンデンサー");
    const sD = PL.ui.slider(L.controls, { label: "極板の間隔 d", min: 2, max: 10, step: 0.5, value: 4, unit: "mm", digits: 1, onInput: () => draw() });
    const sA = PL.ui.slider(L.controls, { label: "極板の面積 A", min: 100, max: 400, step: 25, value: 225, unit: "cm²", digits: 0, onInput: () => draw() });
    const sK = PL.ui.slider(L.controls, { label: "比誘電率 κ", min: 1, max: 8, step: 0.5, value: 4, unit: "", digits: 1, onInput: () => draw() });
    const sF = PL.ui.slider(L.controls, { label: "誘電体を入れる", min: 0, max: 100, step: 5, value: 0, unit: "%", digits: 0, onInput: () => draw() });
    const row = PL.ui.buttonRow(L.controls);
    PL.ui.button(row, "比べる基準にする", () => { base = model(); draw(); });
    function model() {
      const d = sD.get() / 1000, A = sA.get() / 1e4, k = sK.get(), f = sF.get() / 100, C = EPS * A * (1 - f + k * f) / d;
      const Q = conn ? C * sVb.get() : Qlock, V = Q / C;
      return { d, A, k, f, C, Q, V, E: V / d, U: 0.5 * Q * V };
    }
    function setConn(on) { if (!on && conn) Qlock = model().Q; conn = on; base = model(); draw(); }
    const Qv = PL.motion.follower(0, { omega: 4.5, zeta: 1 }), sw = PL.motion.follower(0, { omega: 9, zeta: 0.75 });
    const scen = (on, d0, f0, d1, f1) => () => {
      conn = true; cSw.set("on"); push(sK, 4); push(sD, d0); push(sF, f0);
      if (!on) { Qlock = model().Q; conn = false; cSw.set("off"); }
      base = model(); Qv.target = base.Q; Qv.snap(); lastQ = null;
      push(sD, d1); push(sF, f1); draw();
    };
    PL.ui.presets(L.controls, { label: "出題の場面", options: [
      { label: "電池をつないだまま・間隔を 2 倍", apply: scen(true, 3, 0, 6, 0) },
      { label: "電池を外して・間隔を 2 倍", apply: scen(false, 3, 0, 6, 0) },
      { label: "電池をつないだまま・誘電体を入れる", apply: scen(true, 4, 0, 4, 100) },
      { label: "電池を外して・誘電体を入れる", apply: scen(false, 4, 0, 4, 100) }] });
    const cz = PL.ui.causality(L.canvasWrap.parentNode, { title: "まず区別する：電池はつないだまま？ 外した？", rows: [
      { name: "電池をつないだまま", tone: "a", note: "電池が極板の電位差を ε に保つ：V が一定で、Q = CV は C とともに変わる" },
      { name: "電池を外す", tone: "b", note: "電荷の逃げ道がない：Q が一定で、V = Q/C は C とともに変わる" },
      { name: "E と U", tone: "c", note: "E = V/d；U = ½CV² = Q²/(2C)" }] });
    const dv = PL.ui.derived(L.canvasWrap.parentNode, [
      { label: "C／C₀" }, { label: "Q／Q₀" }, { label: "V／V₀" }, { label: "E／E₀" }, { label: "U／U₀" }]);
    const vd = PL.ui.verdict(L.readouts.parentNode || L.readouts, { label: "—" });
    const rC = PL.ui.readout(L.readouts, { label: "電気容量 C", unit: "pF" });
    const rQ = PL.ui.readout(L.readouts, { label: "電気量 Q", unit: "nC" });
    const rV = PL.ui.readout(L.readouts, { label: "極板間の電圧 V", unit: "V" });
    const rE = PL.ui.readout(L.readouts, { label: "極板間の電場 E", unit: "kV/m" });
    const rU = PL.ui.readout(L.readouts, { label: "たくわえたエネルギー U", unit: "nJ" });

    let G = { yb: 368, gap: 56, pw: 180, pl: 240, slabL: 420 };
    const gTop = PL.ui.handle(cv, { slider: sD, label: "上の極板（上下に引いて間隔 d を変える）", toValue: (x, y) => (G.yb - G.grip - y * VW / cv.W) / PXMM });
    const gSlab = PL.ui.handle(cv, { slider: sF, label: "誘電体の板（左右に引いて入れる）", toValue: x => (1 - (x * VW / cv.W + 14 - G.pw - G.pl) / G.pw) * 100 });
    const gArea = PL.ui.handle(cv, { slider: sA, label: "極板のふち（左右に引いて面積 A を変える）", toValue: x => { const side = 2 * Math.max(0,CX + 6 - x*VW/cv.W) / PXCM; return side * side; } });
    const clock = PL.motion.clock(dt => draw(dt), { ambient: true });
    function draw(dt) {
      const m = model();
      if (!base) base = m;
      const running = !!(clock && clock.running);
      const q = Qv.update(m.Q, dt, running);
      if (lastQ == null) lastQ = q;
      const dq = q - lastQ; lastQ = q;
      flowS += dq * 1e9 * 500;
      flowA = dt > 0 ? clamp(Math.abs(dq) * 1e9 / dt / 0.4, 0, 1) : 0;
      const so = sw.update(conn ? 0 : 1, dt, running);
      cv.clear(); D.bg(cv);
      scaled(cv, (ctx, VH, k) => {
        const benchY = VH - 58, slim = cv.W < 520, S = slim ? 2.12 : 1;
        AP.labRoom(ctx, VW, VH, benchY, {});
        const yb = benchY - 86, gap = sD.get() * PXMM, pw = Math.sqrt(sA.get()) * PXCM, pl = CX - pw / 2, pr = CX + pw / 2, yt = yb - gap, f = m.f;
        const slabL = pl + (1 - f) * pw;
        G = { yb, gap, pw, pl, slabL, grip: slim ? 59 : 30 };
        // 層板：電源與開關放在上面
        ctx.fillStyle = light() ? "rgb(176,128,80)" : "rgb(92,64,40)"; ctx.fillRect(10, 128, 300, 9);
        ctx.fillStyle = "rgba(0,0,0,0.25)"; ctx.fillRect(10, 137, 300, 4);
        [40, 280].forEach(x => AP.steel(ctx, x - 3, 137, 6, 22, 10));
        const supplyText = sVb.get().toFixed(1) + " V";
        const ps = AP.powerSupply(ctx, 14, slim ? 35 : 64, slim ? 158 : 132, slim ? 91 : 62, slim ? "" : supplyText, { label: slim ? null : "電池（直流電源）", knob: (sVb.get() - 1.5) / 10.5 });
        if (slim) {
          AP.lcd(ctx,24,45,113,38,supplyText,{size:24,color:"#ff9470",align:"center"});
          raw(ctx,"電池",31,112,"#eef3fc",23);
        }
        const ks = AP.knifeSwitch(ctx, 232, 128, 78, so);
        D.text(ctx, slim ? (conn ? "S · ON" : "S · OFF") : (conn ? "スイッチを入れた" : "スイッチを切った"), 249, 86, { maxWidth:143, size: 10.5 * S, align: "center", color: conn ? PL.col("ok") : PL.col("warn"), weight: "700" });
        // 支架：鐵架＋橫桿＋絕緣棒吊著上極板
        AP.standRod(ctx, 96, benchY, yt - 64);
        AP.crossArm(ctx, 96, yt - 52, CX + 8);
        ctx.fillStyle = "rgba(236,226,196,0.95)"; ctx.fillRect(CX - 4, yt - 52, 8, 45);
        ctx.strokeStyle = "rgba(90,80,60,0.6)"; ctx.lineWidth = 1; ctx.strokeRect(CX - 4, yt - 52, 8, 45);
        // 下極板的壓克力底座
        ctx.fillStyle = "rgba(190,226,240,0.35)"; ctx.fillRect(CX - 22, yb + 7, 44, benchY - yb - 7);
        ctx.strokeStyle = "rgba(120,170,200,0.7)"; ctx.strokeRect(CX - 22, yb + 7, 44, benchY - yb - 7);
        AP.contactShadow(ctx, CX, benchY + 2, 40);
        // 介電質塊（厚度恰好等於板距）
        ctx.fillStyle = "rgba(255,190,96," + (0.14 + 0.05 * m.k).toFixed(3) + ")"; ctx.fillRect(slabL, yt, pw, gap);   // κ 越大的材料畫得越不透明
        ctx.strokeStyle = "rgba(196,120,30,0.9)"; ctx.lineWidth = 1.4; ctx.strokeRect(slabL, yt, pw, gap);
        ctx.fillStyle = "rgba(255,255,255,0.25)"; ctx.fillRect(slabL + 3, yt + 2, pw - 6, Math.min(5, gap / 4));
        // 介電質內的分子偶極：κ 越大可極化的分子越多；在板間被電場排成「−在上、+在下」，板外則雜亂
        const nd = Math.round((m.k - 1) * 4), cols = Math.max(1, Math.ceil(nd / 2));
        for (let i = 0; i < nd; i++) {
          const x = slabL + (i % cols + 0.5) * pw / cols, y = yt + gap * (i < cols ? 0.32 : 0.7), inGap = x < pr && m.E > 0;
          ctx.save(); ctx.translate(x, y); ctx.rotate(inGap ? Math.PI / 2 : (i * 2.4) % TAU);
          ctx.fillStyle = "rgba(44,102,206,0.55)"; ctx.beginPath(); ctx.ellipse(-2.2, 0, 2.4, 1.6, 0, 0, TAU); ctx.fill();
          ctx.fillStyle = "rgba(214,58,48,0.55)"; ctx.beginPath(); ctx.ellipse(2.2, 0, 2.4, 1.6, 0, 0, TAU); ctx.fill();
          ctx.restore();
        }
        if (!slim && f < .35) D.text(ctx, "κ = " + m.k.toFixed(1), slabL + pw / 2, yt + gap / 2 + 4, { size: 11 * S, align: "center", weight: "700", color: light() ? "rgb(140,80,10)" : "rgb(255,200,120)" });
        // 電力線：密度 ∝ E（兩區 E 相同，都等於 V/d）
        const nL = clamp(Math.round(m.E / 150), 0, 36), fc = light() ? "rgba(196,104,10,0.85)" : "rgba(255,196,90,0.8)";
        for (let i = 0; i < nL; i++) {
          const x = pl + (i + 0.5) * pw / nL;
          D.line(ctx, x, yt + 3, x, yb - 3, fc, 1.2);
          if (gap > 30) arrowHead(ctx, x, yt + gap / 2 + 3, Math.PI / 2, 4, fc);
        }
        // 極板上的電荷（面密度在介電質那一段是 κ 倍）
        const unit = 0.02e-9, n = Math.min(70, Math.round(Math.abs(q) / unit)), wA = 1 - f, wK = f * m.k, tot = wA + wK || 1;
        const xs = [];
        for (let i = 0; i < n; i++) {
          const c = (i + 0.5) / n * tot;
          xs.push(c < wA ? pl + c / (wA || 1) * (1 - f) * pw : slabL + (c - wA) / (wK || 1) * f * pw);
        }
        // 金屬板
        const plate = (y, label) => {
          const g = ctx.createLinearGradient(0, y, 0, y + 7);
          g.addColorStop(0, "rgb(224,230,238)"); g.addColorStop(1, "rgb(132,142,156)");
          ctx.fillStyle = g; ctx.fillRect(pl, y, pw, 7);
          ctx.strokeStyle = "rgba(40,48,60,0.7)"; ctx.lineWidth = 1; ctx.strokeRect(pl, y, pw, 7);
          D.text(ctx, label, pl - 8, y + 7, { size: 13 * (slim ? 1.69 : 1), align: "right", weight: "800", color: label[0] === "+" ? POS : NEG });
        };
        plate(yt - 7, "+Q"); plate(yb, "−Q");
        xs.forEach(x => { D.disc(ctx, x, yt + 3.5, 2.6, { fill: POS }); D.disc(ctx, x, yb - 3.5, 2.6, { fill: NEG }); });
        // 介電質表面的極化（束縛）電荷：靠 + 板那面是 −、靠 − 板那面是 +
        if (f > 0 && m.k > 1) {
          const nb = Math.min(Math.max(1,Math.floor(f*pw/11)), Math.round(xs.filter(x => x >= slabL).length * (1 - 1 / m.k)));
          for (let i = 0; i < nb; i++) {
            const x = slabL + (i + 0.5) / nb * f * pw;
            raw(ctx, "−", x, yt + 15, "rgba(44,102,206,0.9)", 10, "center", "800");
            raw(ctx, "+", x, yb - 7, "rgba(214,58,48,0.9)", 10, "center", "800");
          }
        }
        // A top view shows why the two regions share V and contribute in parallel.
        const u = slim ? 433 : 476, v = slim ? 177 : 117, w = slim ? 317 : 270, depth = 46, edge = u + w * (1 - f);
        D.rect(ctx, u, v, w, depth, { r: 4, fill: "rgba(118,171,192,.19)", stroke: "#7594a6", width: 1.5 });
        if (f > 0) D.rect(ctx, edge, v, w * f, depth, { fill: "rgba(244,170,40,.52)" });
        D.line(ctx, edge, v - 3, edge, v + depth + 3, "#bf6817", 1.7);
        D.text(ctx, "A = " + sA.get() + " cm²", u, v - 8, { color: PL.col("text"), size: 12 * S, weight: "700" });
        D.text(ctx, "κ = " + m.k.toFixed(1), u + w, v - 8, { align: "right", color: PL.col("text"), size: 12 * S, weight: "700" });
        D.text(ctx, "誘電体の占める割合 " + Math.round(f * 100) + "%", u + w / 2, v + depth / 2 + 5,
          { color: PL.col("text"), size: 12 * S, align: "center", weight: "700" });
        D.rect(ctx, slabL + pw - 18, yt + gap / 2 - 10, 12, 20, { fill: "#23786f", r: 3 });
        D.line(ctx, slabL + pw - 12, yt + gap / 2 - 5, slabL + pw - 12, yt + gap / 2 + 5, "#c6f5dc", 1.5);
        // 板距標示
        D.line(ctx, pl - 22, yt, pl - 22, yb, PL.col("text-dim"), 1);
        D.text(ctx, "d = " + sD.get().toFixed(1) + " mm", pl - 37, (yt + yb) / 2 + 4, { size: 11 * S, align: "right", color: PL.col("text") });
        // 電表與導線
        const mw = slim ? 137 : 98, mmX = VW - mw - 14, mm = voltageMeter(ctx, mmX, benchY - (slim?197:150), mw, slim?193:146, m.V.toFixed(2), slim);
        D.text(ctx, "電圧計", mmX + mw*.5, benchY - (slim?212:156), { size: 11 * S, align: "center", weight: "700", color: PL.col("text") });
        const wR = [ps.red, ks.left], wT = [ks.right, { x: ks.right.x, y: yt - 30 }, { x: pl + 8, y: yt - 7 }], wB = [ps.black, { x: 120, y: yb + 30 }, { x: pl + 8, y: yb + 7 }];
        AP.cable(ctx, wR, "rgb(200,46,40)", 2.4, 8); AP.cable(ctx, wT, "rgb(200,46,40)", 2.4, 6); AP.cable(ctx, wB, "rgb(36,36,40)", 2.4, 10);
        AP.cable(ctx,[mm.red,{x:mm.red.x,y:benchY},{x:mmX-15,y:benchY},{x:mmX-15,y:yt-34},{x:pr-8,y:yt-34},{x:pr-8,y:yt-7}],"rgb(200,46,40)",1.8,2);
        AP.cable(ctx, [mm.black, { x: pr - 8, y: yb + 7 }], "rgb(36,36,40)", 1.8, 16);
        // 充放電時導線上的電荷流動
        if (flowA > 0.02) {
          const o = { gap: 16, r: 2.4, color: "#ffd45a", glow: 5, alpha: flowA };
          PL.motion.flow(ctx, [[ps.red.x, ps.red.y], [ks.left.x, ks.left.y], [ks.right.x, ks.right.y], [ks.right.x, yt - 30], [pl + 8, yt - 7]], flowS, o);
          PL.motion.flow(ctx, [[pl + 8, yb + 7], [120, yb + 30], [ps.black.x, ps.black.y]], flowS, o);
        }
        // 畫布上的關鍵式
        AP.infoCard(ctx, 326, 12, VW - 340, slim?103:70);
        D.text(ctx, slim ? "C = κε₀A/d　　Q = CV" : "C = κε₀A/d　Q = CV　E = V/d　U = ½CV²", 344, slim?49:38, { size: slim?25:14, weight: "800", color: PL.col("text") });
        const state = slim ? (conn ? "接続中 · V 一定" : "切断後 · Q 一定") :
          (conn ? "電池をつないだまま → V が一定（= ε）、Q は C とともに変わる" : "電池を外す → Q が一定、V = Q/C は C とともに変わる");
        D.text(ctx,state,344,slim?91:64,{size:slim?25:12,maxWidth:422,weight:"700",color:conn?PL.col("accent"):PL.col("warn")});
        const edgeY = yb + (slim ? 63 : 30);
        D.line(ctx,pl+6,yb+9,pl+6,edgeY,PL.col("accent-2"),2,[4,4]);
        D.disc(ctx,pl+6,edgeY,slim ? 8 : 5,{fill:PL.col("accent-2")});
        D.disc(ctx,CX,yt-G.grip,slim?8:5,{fill:PL.col("accent-2")});
        gTop.place(CX * k, (yt - G.grip) * k);
        gSlab.place((slabL + pw - 14) * k, (yt + gap / 2) * k);
        gArea.place((pl + 6) * k, edgeY * k);
      });
      rC.set(m.C * 1e12, 1); rQ.set(m.Q * 1e9, 3); rV.set(m.V, 2); rE.set(m.E / 1000, 2); rU.set(m.U * 1e9, 2);
      cv.state = { q, so, flowS, flowA, conn };
      const r = (a, b) => b ? "× " + (a / b).toFixed(2) : "—";
      [["C", "C"], ["Q", "Q"], ["V", "V"], ["E", "E"], ["U", "U"]].forEach((p, i) => { dv.set(i, r(m[p[0]], base[p[1]])); const x = m[p[0]] / base[p[1]]; dv.tone(i, x > 1.005 ? "ok" : x < 0.995 ? "warn" : ""); });
      cz.set(0, conn ? "<b>いま</b>：V = " + m.V.toFixed(2) + " V で一定、Q = " + (m.Q * 1e9).toFixed(3) + " nC" : "—");
      cz.set(1, conn ? "—" : "<b>いま</b>：Q = " + (m.Q * 1e9).toFixed(3) + " nC で一定、V = " + m.V.toFixed(2) + " V");
      cz.set(2, "E = " + (m.E / 1000).toFixed(2) + " kV/m，U = " + (m.U * 1e9).toFixed(2) + " nJ");
      const ch = base && Math.abs(m.C / base.C - 1) > 0.005 ? "。C が " + (m.C / base.C).toFixed(2) + " 倍になった → " + (conn ? "Q × " + (m.Q / base.Q).toFixed(2) + "、U × " + (m.U / base.U).toFixed(2) : "V × " + (m.V / base.V).toFixed(2) + "、U × " + (m.U / base.U).toFixed(2)) : "";
      vd.set((conn ? "電池をつないだまま：V が一定 = " + m.V.toFixed(1) + " V" : "電池を外した：Q が一定 = " + (m.Q * 1e9).toFixed(3) + " nC") + ch, conn ? "info" : "warn");
    }
    cv.onResize(() => draw()); draw();
    return { stop() { clock.stop(); cv.destroy(); }, rerender: () => draw() };
  }});

  /* =====================================================================
     4. 摩擦起電與電荷守恆
     每顆「−」代表 10⁹ 個電子。摩擦只把電子從序列中較易失去電子的一方搬到另一方，
     兩邊的點數永遠一樣多（總電量為零）。紙屑被吸起的判準：誘發偶極受力 ∝ Q²/r⁵，
     大於紙屑重量才會跳起，因此臨界距離 r* ∝ Q^(2/5)。
     ===================================================================== */
  PL.register("triboelectric", { build(root) {
    const L = PL.ui.layout(root, { chrome: "quiet" });
    const cv = PL.canvas.create(L.canvasWrap, 0.54, null, {minAspect:.54,minH:288});
    const SER = ["ウサギの毛皮", "ガラス", "羊毛", "絹", "木綿の布", "ゴム", "プラスチック"];
    const RODS = { plastic: ["プラスチックの定規", 6], glass: ["ガラス棒", 1], rubber: ["ゴム棒", 5] };
    const CLOTHS = { fur: ["毛皮", 0], silk: ["絹", 3], cotton: ["木綿の布", 4] };
    const DOT = 1e9, E_C = 1.6e-19, PXCM = 16, TX = 600, RL = 250, RH = 14;
    let rodM = "plastic", clothM = "fur", dragging = false, auto = null, parts = [];
    PL.ui.section(L.controls, "材料（帯電列で比べる）");
    const cRod = PL.ui.chipGroup(L.controls, { value: "plastic", options: [{ value: "plastic", label: "プラスチックの定規" }, { value: "glass", label: "ガラス棒" }, { value: "rubber", label: "ゴム棒" }], onChange: v => { rodM = v; neutral(); } });
    const cCloth = PL.ui.chipGroup(L.controls, { value: "fur", options: [{ value: "fur", label: "毛皮" }, { value: "silk", label: "絹" }, { value: "cotton", label: "木綿の布" }], onChange: v => { clothM = v; neutral(); } });
    const sN = PL.ui.slider(L.controls, { label: "こする回数 N", min: 0, max: 40, step: 1, value: 10, unit: "回", digits: 0, onInput: () => draw() });
    const sH = PL.ui.slider(L.controls, { label: "棒と紙くずの距離 h", min: 0.5, max: 10, step: 0.5, value: 3, unit: "cm", digits: 1, onInput: () => { if (!dragging) overPaper(); draw(); } });
    const row = PL.ui.buttonRow(L.controls);
    PL.ui.button(row, "自動で 5 回こする", () => { auto = { t: 0, done: 0 }; clock.start(); }, { primary: true, trigger: true });
    PL.ui.button(row, "紙くずの上に持っていく", () => { overPaper(); draw(); });
    const preset = (r, c) => () => { rodM = r; clothM = c; cRod.set(r); cCloth.set(c); push(sN, 10); push(sH, 3); overPaper(); draw(); };
    PL.ui.presets(L.controls, { label: "出題の場面", options: [
      { label: "プラスチックの定規＋毛皮", apply: preset("plastic", "fur") },
      { label: "ガラス棒＋絹", apply: preset("glass", "silk") },
      { label: "ガラス棒＋毛皮（ガラスが負に帯電！）", apply: preset("glass", "fur") }] });
    const vd = PL.ui.verdict(L.readouts.parentNode || L.readouts, { label: "—" });
    const rQr = PL.ui.readout(L.readouts, { label: "棒の電気量", unit: "nC" });
    const rQc = PL.ui.readout(L.readouts, { label: "布の電気量", unit: "nC" });
    const rSum = PL.ui.readout(L.readouts, { label: "2 つの電気量の合計", unit: "nC" });
    const rNe = PL.ui.readout(L.readouts, { label: "移った電子の数 n", unit: "×10⁹ 個" });
    const rLift = PL.ui.readout(L.readouts, { label: "引きつけた紙くず", unit: "枚" });
    const dv = PL.ui.derived(L.canvasWrap.parentNode, [
      { label: "電子を失う（正に帯電する）のは", hint: "帯電列で左にあるほう" },
      { label: "1 回こするごとに約", unit: "×10⁹ 個の電子が移る" },
      { label: "Q = ne", unit: "nC" }]);
    PL.ui.note(L.controls,"帯電列"+" · "+SER.join(" → "));

    function model() {
      const ri = RODS[rodM][1], ci = CLOTHS[clothM][1], rate = Math.abs(ri - ci) * 0.5;
      // 電量會飽和（太多電荷會經空氣漏掉），所以用 1 − e^(−x) 而不是無限線性增加
      const n = Math.round(80 * (1 - Math.exp(-sN.get() * rate / 80))), sg = ri > ci ? -1 : 1;
      return { n, sg, rate, Qr: sg * n * DOT * E_C, Qc: -sg * n * DOT * E_C };
    }
    let roomOffset = 0;
    const benchY = 372, furTop = benchY - 22, trayY = benchY - 4;
    const rod = { x: TX, y: 0 }, cloth = { x: 205 };
    function overPaper() { rod.x = TX; rod.y = trayY - sH.get() * PXCM - RH / 2; }
    overPaper();
    function neutral() { auto = null; parts = []; push(sN, 0); draw(); }
    // 紙屑：位置與質量固定（同一組種子），被吸起的與否完全由當下狀態決定
    const bits = [];
    for (let i = 0, s = 7; i < 16; i++) {
      s = (s * 9301 + 49297) % 233280; const a = s / 233280; s = (s * 9301 + 49297) % 233280; const b = s / 233280;
      bits.push({ x: TX - 92 + i * 12 + (a - 0.5) * 6, w: 9 + b * 7, m: 0.3 * Math.pow(10, ((i * 7) % 16 + 0.5) / 16), rot: (a - 0.5) * 1.2, f: PL.motion.follower(0, { omega: 7, zeta: 0.55 }), slot: (i * 37) % 16 });
    }
    function liftOf(b, Q) {
      const rb = rod.y + RH / 2, dx = Math.max(0, Math.abs(b.x - rod.x) - RL / 2) / PXCM, dy = (trayY - rb) / PXCM;
      if (dy < -0.5) return { up: false, near: false };
      const r = Math.max(0.2, Math.hypot(dx, dy)), rs = 3.1 * Math.pow(Math.abs(Q) / 4e-9, 0.4) * Math.pow(b.m, -0.2);
      return { up: Q !== 0 && r < rs, near: Q !== 0 && r < 2 * rs };
    }
    function contact() { return Math.abs(rod.y + RH / 2 - furTop) < 3 && Math.abs(rod.x - cloth.x) < 150; }
    let lastRel = null, dir = 0, acc = 0;
    function stroke() {
      const n0 = model().n;
      push(sN, sN.get() + 1);
      const m = model(), dn = m.n - n0;
      for (let i = 0; i < Math.min(dn, 8); i++) {
        const x = rod.x + (Math.random() - 0.5) * Math.min(RL, 200), down = { x, y: furTop + 2 }, up = { x: x + (Math.random() - 0.5) * 20, y: rod.y };
        parts.push(m.sg < 0 ? { a: down, b: up, t: -i * 0.05 } : { a: up, b: down, t: -i * 0.05 });
      }
    }
    function rub() {
      if (!contact()) { lastRel = null; return; }
      const rel = rod.x - cloth.x;
      if (lastRel == null) { lastRel = rel; return; }
      const d = rel - lastRel; lastRel = rel;
      if (!d) return;
      const sg = Math.sign(d);
      if (sg !== dir) { if (acc >= 25) stroke(); dir = sg; acc = 0; }
      acc += Math.abs(d);
      if (acc >= 90) { stroke(); acc = 0; }
    }
    const gRod = PL.ui.handle(cv, { slider: sH, label: "棒（布の上に引いて往復させてこすり、紙くずの上に持っていく）",
      onGrab: () => { dragging = true; auto = null; },
      onRelease: () => { dragging = false; draw(); },
      onDrag: (x, y) => {
        const k = cv.W / VW, X = x / k - 30, Y = y / k - roomOffset;
        rod.x = clamp(X, 140, VW - 140);
        rod.y = clamp(Y,130,(Math.abs(rod.x-TX)<110 ? trayY-.5*PXCM : furTop)-RH/2);
        if (Math.abs(rod.x - cloth.x) < 150 && rod.y + RH / 2 > furTop - 22) { rod.y = furTop - RH / 2; rub(); }
        else { lastRel = null; if (Math.abs(rod.x - TX) < 110 && rod.y + RH / 2 < trayY - 4) { push(sH, (trayY - rod.y - RH / 2) / PXCM); rod.y = trayY - sH.get() * PXCM - RH / 2; } }
        draw();
      } });
    const gCloth = PL.ui.handle(cv, { label: "布（左右に引いて、棒の下でこする）",
      onDrag: x => { cloth.x = clamp(x * VW / cv.W + 80, 140, 330); rub(); draw(); } });

    const clock = PL.motion.clock(dt => {
      if (auto && dt > 0) {
        auto.t += dt; rod.y = furTop - RH / 2;
        rod.x = cloth.x + 55 * Math.sin(auto.t / 0.32 * Math.PI);
        const done = Math.floor(auto.t / 0.32);
        if (done > auto.done) { auto.done = done; stroke(); }
        if (auto.done >= 5) auto = null;
      }
      draw(dt);
    }, { ambient: true });

    function draw(dt) {
      const m = model(), running = !!(clock && clock.running);
      parts = parts.filter(p => (p.t += dt || 0) < 0.6);
      let nLift = 0;
      const st = bits.map(b => { const s = liftOf(b, m.Qr); if (s.up) nLift++; b.f.update(s.up ? 1 : 0, dt, running); return s; });
      cv.clear(); D.bg(cv);
      scaled(cv, (ctx, VH, k) => {
        roomOffset = Math.max(0,VH-432);
        AP.labRoom(ctx, VW, VH, benchY+roomOffset, {});
        // 摩擦起電序列（牆上的掛圖）
        const slim = cv.W < 565, S = slim ? 1.8 : 1;      // 手機上整張圖縮小，字要跟著放大，放不下的寫短一點
        const ri=RODS[rodM][1],ci=CLOTHS[clothM][1];
        const fq=q=>(q>0?"+":q<0?"−":"")+Math.abs(q*1e9).toFixed(2)+" nC";
        AP.infoCard(ctx,14,12,500,slim ? 96 : 74);
        AP.infoCard(ctx,528,12,VW-542,96);
        if (slim) {
          // Show the two materials being rubbed, ordered as in the complete
          // series below the controls. Each charge follows its own material.
          const pair=[[rodM === "plastic" ? "樹脂製の定規" : RODS[rodM][0],ri,m.Qr],[CLOTHS[clothM][0],ci,m.Qc]].sort((a,b)=>a[1]-b[1]);
          pair.forEach(([name,,q],i)=>{
            const x=i?404:120, sign=i?NEG:POS;
            D.rect(ctx,x-97,21,194,78,{fill:PL.col("panel-solid"),stroke:sign,width:2,r:9});
            D.text(ctx,name,x,50,{size:23,weight:"700",align:"center",maxWidth:186,color:PL.col("text")});
            D.text(ctx,fq(q),x,84,{size:22,weight:"800",align:"center",maxWidth:182,color:q===0?PL.col("text"):sign});
          });
          D.arrow(ctx,226,73,298,73,{color:NEG,width:3,head:12});
          D.text(ctx,"e⁻",262,56,{size:26,weight:"800",align:"center",color:NEG});
          D.text(ctx,"合計：0 nC",657,49,{size:23,weight:"800",align:"center",color:PL.col("ok"),maxWidth:236});
          D.text(ctx,"● 1 つが電子 10⁹ 個",657,85,{size:22,align:"center",color:PL.col("text-dim"),maxWidth:236});
        } else {
          D.text(ctx,"帯電列",26,32,{size:12.5,weight:"800",color:PL.col("text")});
          D.text(ctx,"← 電子を失いやすい（正に帯電）　　電子を受け取りやすい（負に帯電）→",500,32,{size:10.5,align:"right",maxWidth:356,color:PL.col("text-dim")});
          SER.forEach((nm,i)=>{
            const x=26+i*68,on=i===ri||i===ci;
            D.rect(ctx,x,42,60,24,{fill:on?(i===Math.min(ri,ci)?"rgba(214,58,48,0.22)":"rgba(44,102,206,0.22)"):PL.col("panel-solid"),
              stroke:on?PL.col("text"):PL.col("border"),width:on?1.4:1,r:4});
            D.text(ctx,nm,x+30,59,{size:12,align:"center",maxWidth:56,weight:on?"800":"500",color:PL.col("text")});
          });
          const xa=26+Math.min(ri,ci)*68+30,xb=26+Math.max(ri,ci)*68+30;
          D.arrow(ctx,xa,79,xb,79,{color:NEG,width:1.8,head:7});
          D.text(ctx,"e⁻",(xa+xb)/2,76,{size:11,align:"center",weight:"800",color:NEG});
          D.text(ctx,RODS[rodM][0]+"："+fq(m.Qr),540,34,{size:12.5,weight:"800",maxWidth:235,color:m.Qr<0?NEG:m.Qr>0?POS:PL.col("text")});
          D.text(ctx,CLOTHS[clothM][0]+"："+fq(m.Qc),540,55,{size:12.5,weight:"800",maxWidth:235,color:m.Qc<0?NEG:m.Qc>0?POS:PL.col("text")});
          D.text(ctx,"合計：0（電荷の保存）　Q = ne",540,76,{size:11.5,weight:"700",maxWidth:235,color:PL.col("ok")});
          D.text(ctx,"● は電子 10⁹ 個　e ≈ 1.6×10⁻¹⁹ C",540,97,{size:10,maxWidth:235,color:PL.col("text-dim")});
        }
        const instruction = slim ? "① 布の上で棒をこする　② 棒を紙くずに近づける" : "① 棒を布の上に引いて往復させてこする　② 紙くずの上に持っていき、ゆっくり下げる";
        D.text(ctx,instruction,VW/2,slim?148:140,{align:"center",maxWidth:750,size:slim?24:12,weight:"700",color:PL.col("text-dim")});
        ctx.translate(0,roomOffset);
        // Magnify a neutral paper fragment. Paired charges remain on it even
        // when the rod reverses polarity. Only the dipole direction reverses.
        const lensX = rod.x < 394 ? 600 : 205, lensY = 237, polarized = st.some(p => p.near);
        D.disc(ctx, lensX, lensY, 70, { fill: "#102238", stroke: "#8099af", width: 4 });
        const up = m.sg < 0 ? POS : NEG, down = m.sg < 0 ? NEG : POS;
        D.rect(ctx, lensX - 53, lensY - 6, 106, 44, { fill: light() ? "#f5efdf" : "#607081", r: 4 });
        for (let j = 0; j < 4; j++) {
          const u = lensX - 38 + 25 * j, v = lensY + 16;
          const a = polarized ? Math.PI / 2 : .6 + j * 2.26;
          const ux = 10 * Math.cos(a), uy = 10 * Math.sin(a);
          D.line(ctx, u - ux, v - uy, u + ux, v + uy, light() ? "#68635e" : "#c5d9ed", 1.3);
          for (const i of [-1, 1]) {
            const x = u + i * ux, y = v + i * uy;
            D.disc(ctx, x, y, 6.8, { fill: i < 0 ? up : down });
            raw(ctx, i * m.sg > 0 ? "+" : "−", x, y + 4, "#fff", 11, "center", "800");
          }
        }
        if (polarized) {
          D.rect(ctx, lensX - 49, lensY - 39, 98, 14, { fill: down, r: 5 });
          for (const d of [-32, -11, 11, 32]) raw(ctx, m.sg > 0 ? "+" : "−", lensX + d, lensY - 27, "#fff", 13, "center", "800");
        }
        // The lens and its surround are always navy, including in daylight.
        raw(ctx, polarized ? "紙片の分極" : "中性の紙片", lensX, lensY + (polarized ? 55 : -27), "#fff", 12 * S, "center", "700");
        const statX = lensX + (lensX > 400 ? -99 : 99);
        D.text(ctx, "Σq = 0", statX, lensY - 19, { color: PL.col("text"), size: 15 * S, align: lensX > 400 ? "right" : "left", weight: "700" });
        D.text(ctx, "↑ " + nLift + " / " + bits.length, statX, lensY + 18, { color: PL.col("text"), size: 14 * S, align: lensX > 400 ? "right" : "left" });
        // A graduated height guide next to the tray.
        for (let j = 0; j <= 10; j++) {
          const y = trayY - j * PXCM;
          D.line(ctx, TX + 124, y, TX + (j % 5 ? 130 : 135), y, PL.col("text-dim"), 1);
        }
        // 紙屑盤
        ctx.fillStyle = "rgba(200,230,245,0.35)"; ctx.fillRect(TX - 110, trayY - 4, 220, 8);
        ctx.strokeStyle = "rgba(120,170,200,0.8)"; ctx.lineWidth = 1.2; ctx.strokeRect(TX - 110, trayY - 4, 220, 8);
        if (slim) D.text(ctx, "小さな紙くず", TX-93, benchY+37, { size: 12 * S, align: "center", weight: "700", color: PL.col("text") });
        else D.text(ctx, "小さな紙くず", TX + 118, trayY + 2, { size: 10.5, color: PL.col("text-dim") });
        // 布料
        const cw = 230, cxL = cloth.x - cw / 2;
        const clothCol = { fur: ["rgb(150,104,62)", "rgb(196,148,96)"], silk: ["rgb(206,190,230)", "rgb(244,236,252)"], cotton: ["rgb(222,220,210)", "rgb(248,246,238)"] }[clothM];
        const cg = ctx.createLinearGradient(0, furTop, 0, benchY);
        cg.addColorStop(0, clothCol[1]); cg.addColorStop(1, clothCol[0]);
        AP.rrPath(ctx, cxL, furTop, cw, benchY - furTop + 2, 5); ctx.fillStyle = cg; ctx.fill();
        if (clothM === "fur") { ctx.strokeStyle = "rgba(90,56,26,0.7)"; ctx.lineWidth = 1; ctx.beginPath(); for (let x = cxL + 4; x < cxL + cw - 2; x += 5) { ctx.moveTo(x, furTop + 4); ctx.lineTo(x + 2, furTop - 3 - ((x * 7) % 4)); } ctx.stroke(); }
        else { ctx.strokeStyle = "rgba(255,255,255,0.55)"; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(cxL + 10, furTop + 4); ctx.lineTo(cxL + cw - 10, furTop + 4); ctx.stroke(); }
        D.text(ctx, CLOTHS[clothM][0], cloth.x+19, benchY+(slim?37:22), { size: 12 * S, align: "center", weight: "700", color: PL.col("text") });
        // 布料上的電荷（與棒等量異號）
        const mk = (x, y, sgn) => { ctx.fillStyle = sgn < 0 ? NEG : POS; ctx.beginPath(); ctx.arc(x, y, 2.6, 0, TAU); ctx.fill(); };
        for (let i = 0; i < m.n; i++) mk(cxL + 8 + (i % 40) * (cw - 16) / 39, furTop + 4 + Math.floor(i / 40) * 5, -m.sg);
        // 紙屑（被吸起時飛到棒的下緣）
        const rb = rod.y + RH / 2;
        bits.forEach((b, i) => {
          const f = clamp(b.f.value, 0, 1.15), tx2 = clamp(b.x, rod.x - RL / 2 + 6, rod.x + RL / 2 - 6), ty2 = rb + 3 + (b.slot % 3);
          const x = b.x + (tx2 - b.x) * f, y = trayY - 3 + (ty2 - trayY + 3) * f;
          ctx.save(); ctx.translate(x, y); ctx.rotate(b.rot * (1 - f) + (f > 0.5 ? Math.sin((b.slot + 1) * 1.3) * 0.4 : 0));
          ctx.fillStyle = light() ? "rgb(250,250,246)" : "rgb(236,236,230)"; ctx.fillRect(-b.w / 2, -2.5, b.w, 5);
          ctx.strokeStyle = "rgba(90,90,90,0.6)"; ctx.lineWidth = 0.8; ctx.strokeRect(-b.w / 2, -2.5, b.w, 5);
          ctx.restore();
          if (st[i].near && f < 0.5) { raw(ctx, m.Qr < 0 ? "+" : "−", x, y - 4, m.Qr < 0 ? POS : NEG, 8, "center", "800"); }
        });
        // 棒＋手
        AP.hand(ctx, rod.x - RL / 2 + 4, rod.y, 1, 1, { pull: true });
        const rx = rod.x - RL / 2, ry = rod.y - RH / 2;
        if (rodM === "plastic") {
          ctx.fillStyle = "rgba(110,180,250,0.6)"; ctx.fillRect(rx, ry, RL, RH);
          ctx.strokeStyle = "rgba(30,80,150,0.8)"; ctx.lineWidth = 1; ctx.strokeRect(rx, ry, RL, RH);
          ctx.beginPath(); for (let x = rx + 6; x < rx + RL - 2; x += 8) { ctx.moveTo(x, ry); ctx.lineTo(x, ry + ((x - rx - 6) % 40 === 0 ? 7 : 4)); } ctx.stroke();
        } else {
          const g = ctx.createLinearGradient(0, ry, 0, ry + RH);
          if (rodM === "glass") { g.addColorStop(0, "rgba(240,250,255,0.85)"); g.addColorStop(0.5, "rgba(190,220,236,0.55)"); g.addColorStop(1, "rgba(150,190,210,0.8)"); }
          else { g.addColorStop(0, "rgb(96,96,104)"); g.addColorStop(0.5, "rgb(48,48,54)"); g.addColorStop(1, "rgb(26,26,30)"); }
          AP.rrPath(ctx, rx, ry, RL, RH, RH / 2); ctx.fillStyle = g; ctx.fill();
          ctx.strokeStyle = rodM === "glass" ? "rgba(90,140,170,0.9)" : "rgba(0,0,0,0.6)"; ctx.lineWidth = 1; ctx.stroke();
        }
        for (let i = 0; i < m.n; i++) {
          const x = rx + 12 + (i % 40) * (RL - 24) / 39, y = ry + (m.n > 40 ? (i < 40 ? 4.5 : 9.5) : 7);
          ctx.fillStyle = m.sg < 0 ? "rgb(18,56,170)" : "rgb(200,30,24)"; ctx.beginPath(); ctx.arc(x, y, 2.6, 0, TAU); ctx.fill();
        }
        const transfer = m.n ? (m.sg < 0 ? "電子を受け取る → 負に帯電" : "電子を失う → 正に帯電") : "中性";
        const name = slim ? transfer : RODS[rodM][0] + "（" + transfer + "）";
        D.text(ctx,name,clamp(rod.x,166,VW-166),ry-(slim?43:17),{size:slim?23:12,maxWidth:slim?299:310,align:"center",weight:"700",color:m.n?(m.sg<0?NEG:POS):PL.col("text")});
        parts.forEach(p => {
          const u = clamp(p.t / 0.6, 0, 1);
          if (p.t < 0) return;
          const x = p.a.x + (p.b.x - p.a.x) * u, y = p.a.y + (p.b.y - p.a.y) * u - Math.sin(u * Math.PI) * 26;
          ctx.fillStyle = NEG; ctx.shadowColor = "rgba(80,150,255,0.9)"; ctx.shadowBlur = 6;
          ctx.beginPath(); ctx.arc(x, y, 3.4, 0, TAU); ctx.fill(); ctx.shadowBlur = 0;
          raw(ctx, "−", x, y + 3, "#fff", 8, "center", "800");
        });
        // 距離標示
        if (Math.abs(rod.x - TX) < 110 && rb < trayY - 4) {
          D.line(ctx, TX + 132, rb, TX + 132, trayY, PL.col("text-dim"), 1, [3, 3]);
          D.text(ctx, (slim ? "" : "h = ") + ((trayY - rb) / PXCM).toFixed(1) + " cm", TX + 108, (rb + trayY) / 2 + 4, { maxWidth:94,size: 11 * S, color: PL.col("text") });
        }
        gRod.place((rod.x+30)*k, (rod.y+roomOffset) * k);
        gCloth.place((cloth.x - 80) * k, (furTop+6+roomOffset) * k);
      });
      const nm = (m.sg < 0 ? CLOTHS[clothM][0] : RODS[rodM][0]);
      rQr.set(m.Qr * 1e9, 2); rQc.set(m.Qc * 1e9, 2); rSum.set(0, 2); rNe.set(m.n, 0); rLift.set(nLift, 0);
      cv.state = { rod, cloth, parts, bits, st };
      dv.set(0, nm); dv.set(1, m.rate, 1); dv.set(2, m.n * DOT * E_C * 1e9, 2);
      if (!m.n) vd.set("まだこすっていない：どちらも帯電していない（電子の数 = 陽子の数）", "info");
      else vd.set("電荷の保存：" + RODS[rodM][0] + " " + (m.Qr * 1e9).toFixed(2) + " nC ＋ " + CLOTHS[clothM][0] + (m.Qc > 0 ? " +" : " ") + (m.Qc * 1e9).toFixed(2).replace("-", "−") + " nC ＝ 0" + (nLift ? "。紙くずを " + nLift + " 枚引きつけた（誘電分極）" : ""), "ok");
    }
    cv.onResize(() => draw()); draw();
    return { stop() { clock.stop(); cv.destroy(); }, rerender: () => draw() };
  }});

  /* =====================================================================
     5. 螺線管的磁場
     軸上用有限長螺線管的封閉解：B(x) = ½μ₀nI[(x+L/2)/√((x+L/2)²+R²) − (x−L/2)/√((x−L/2)²+R²)]，
     管口恰好是中央的一半左右。磁力線與指南針則把螺線管拆成 30 個圓線圈，
     用橢圓積分精確計算離軸的磁場（管外的形狀才會像條形磁鐵）。
     ===================================================================== */
  PL.register("solenoid-field", { build(root) {
    const L = PL.ui.layout(root, { chrome: "quiet" });
    const cv = PL.canvas.create(L.canvasWrap, 0.72, null, {minAspect:.64, minH:322});
    const MU = 4e-7 * Math.PI, S = 11, CX = 400, CY = 150, BENCH = 296, NLOOP = 30;
    let dirS = 1, recs = [], scan = null, fieldKey = "", flines = [];
    const comp = { x: 640, y: 78 };
    const sI = PL.ui.slider(L.controls, { label: "電流 I", min: 0, max: 3, step: 0.1, value: 2, unit: "A", digits: 1, onInput: () => { recs = []; draw(); } });
    const sN = PL.ui.slider(L.controls, { label: "巻き数 N", min: 100, max: 600, step: 50, value: 300, unit: "回巻き", digits: 0, onInput: () => { recs = []; draw(); } });
    const sL = PL.ui.slider(L.controls, { label: "長さ L", min: 10, max: 40, step: 1, value: 30, unit: "cm", digits: 0, onInput: () => { recs = []; draw(); } });
    const sR = PL.ui.slider(L.controls, { label: "半径 R", min: 1.5, max: 4, step: 0.5, value: 2, unit: "cm", digits: 1, onInput: () => { recs = []; draw(); } });
    PL.ui.chipGroup(L.controls, { value: "f", options: [{ value: "f", label: "電流：正の向き" }, { value: "r", label: "電流：逆向き" }], onChange: v => { dirS = v === "f" ? 1 : -1; recs = []; draw(); } });
    PL.ui.section(L.controls, "ホール素子のプローブ");
    const sX = PL.ui.slider(L.controls, { label: "プローブの位置 x", min: -30, max: 30, step: 0.5, value: 0, unit: "cm", digits: 1, onInput: () => { record(); draw(); } });
    const row = PL.ui.buttonRow(L.controls);
    PL.ui.button(row, "B–x を自動で測る", () => { scan = { x: -30 }; recs = []; clock.start(); }, { primary: true });
    PL.ui.button(row, "点を消す", () => { recs = []; draw(); });
    PL.ui.presets(L.controls, { label: "出題の場面", options: [
      { label: "細長いソレノイド", apply: () => { push(sL, 40); push(sR, 1.5); push(sX, 0); } },
      { label: "短くて太い", apply: () => { push(sL, 10); push(sR, 4); push(sX, 0); } },
      { label: "巻き数を 2 倍 300→600", apply: () => { push(sN, 300); push(sN, 600); } },
      { label: "プローブを管の口に", apply: () => push(sX, sL.get() / 2) }] });
    const vd = PL.ui.verdict(L.readouts.parentNode || L.readouts, { label: "—" });
    const rB = PL.ui.readout(L.readouts, { label: "プローブの位置の磁場 B", unit: "mT" });
    const rB0 = PL.ui.readout(L.readouts, { label: "μ₀nI（無限に長い場合の理論値）", unit: "mT" });
    const rn = PL.ui.readout(L.readouts, { label: "1 m あたりの巻き数 n = N/L", unit: "回/m" });
    const rRat = PL.ui.readout(L.readouts, { label: "B／中央の B", unit: "%" });
    const dv = PL.ui.derived(L.canvasWrap.parentNode, [
      { label: "中央の B（x = 0）", unit: "mT" }, { label: "管の口の B（x = L/2）", unit: "mT" }, { label: "管の口 ÷ 中央", hint: "長いソレノイドではほぼ ½" }]);

    const Bax = x => { const l = sL.get() / 2, R = sR.get(), n = sN.get() / (sL.get() / 100), f = u => u / Math.sqrt(u * u + R * R); return 0.5 * MU * n * sI.get() * (f(x + l) - f(x - l)) * 1000; };
    function record() {
      const x = sX.get();
      recs = recs.filter(r => Math.abs(r.x - x) > 0.4);
      recs.push({ x, b: Bax(x) });
      if (recs.length > 140) recs.shift();
    }
    // 完全橢圓積分 K(m)、E(m)：算術—幾何平均法
    function KE(m) {
      let a = 1, b = Math.sqrt(1 - m), c, s = 0.5 * m, p = 1;
      for (let i = 0; i < 14; i++) { c = (a - b) / 2; const an = (a + b) / 2; b = Math.sqrt(a * b); a = an; p *= 2; s += 0.5 * p * c * c; if (Math.abs(c) < 1e-10) break; }
      const K = Math.PI / (2 * a); return [K, K * (1 - s)];
    }
    // 圓線圈（半徑 a）在軸向距離 z、離軸 r 處的磁場（省略 μ₀I/2π）
    function loopB(a, z, r) {
      const a2 = a * a, r2 = r * r, z2 = z * z, al2 = Math.max(1e-9, a2 + r2 + z2 - 2 * a * r), be2 = a2 + r2 + z2 + 2 * a * r, be = Math.sqrt(be2), ke = KE(1 - al2 / be2);
      return [((a2 - r2 - z2) * ke[1] + al2 * ke[0]) / (al2 * be), r < 1e-6 ? 0 : z * ((a2 + r2 + z2) * ke[1] - al2 * ke[0]) / (al2 * be * r)];
    }
    function Bshape(x, r) {
      const l = sL.get(), R = sR.get();
      let bz = 0, br = 0;
      for (let i = 0; i < NLOOP; i++) { const b = loopB(R, x - (-l / 2 + (i + 0.5) * l / NLOOP), r); bz += b[0]; br += b[1]; }
      return [bz, br];
    }
    function traceLines() {
      const k = sL.get() + "|" + sR.get();
      if (k === fieldKey) return;
      fieldKey = k; flines = [];
      const R = sR.get(), l = sL.get() / 2;
      [0.15, 0.42, 0.68, 0.9].forEach(fr => {
        const run = sgn => {
          let x = 0, r = fr * R; const pts = [];
          for (let n = 0; n < 1400; n++) {
            const b = Bshape(x, r), m = Math.hypot(b[0], b[1]);
            if (m < 1e-12) break;
            const out = Math.max(0, Math.abs(x) - l) + Math.max(0, r - R), ds = 0.22 + 0.06 * out;
            x += sgn * b[0] / m * ds; r += sgn * b[1] / m * ds;
            if (r < 0) r = -r;
            pts.push([x, r]);
            if (Math.abs(x) > 40 || r > 14) return { pts, open: true };
            if (n > 20 && sgn > 0 && Math.abs(x) < ds && r < R && pts[pts.length - 2][0] < 0) return { pts, open: false };
          }
          return { pts, open: true };
        };
        const f = run(1);
        flines.push(f.open ? run(-1).pts.reverse().concat([[0, fr * R]], f.pts) : [[0, fr * R]].concat(f.pts));
      });
    }
    const gProbe = PL.ui.handle(cv, { slider: sX, label: "ホール素子のプローブ（軸にそって左右に引く）", toValue: x => (x * VW / cv.W - CX) / S });
    const gEnd = PL.ui.handle(cv, { slider: sL, label: "コイルの右端（左右に引いて長さ L を変える）", toValue: x => 2 * (x * VW / cv.W - CX) / S });
    const gComp = PL.ui.handle(cv, { label: "方位磁針（ソレノイドのそばに引く）",
      onDrag: (x, y) => { const k = cv.W / VW; comp.x = clamp(x / k, 30, VW - 30); comp.y = clamp(y / k, 24, BENCH - 26); draw(); } });
    const needle = PL.motion.follower(0, { omega: 6, zeta: 0.25 });
    let flowS = 0;
    const clock = PL.motion.clock(dt => {
      flowS += dt * 26 * sI.get();
      if (scan && dt > 0) { scan.x += dt * 12; push(sX, Math.min(30, scan.x)); if (scan.x >= 30) scan = null; }
      draw(dt);
    }, { ambient: true });

    function draw(dt) {
      traceLines();
      const I = sI.get(), N = sN.get(), Lc = sL.get(), R = sR.get(), n = N / (Lc / 100), B0 = MU * n * I * 1000, x = sX.get(), Bp = Bax(x), Bc = Bax(0), Be = Bax(Lc / 2);
      const running = !!(clock && clock.running);
      cv.clear(); D.bg(cv);
      scaled(cv, (ctx, VH, k) => {
        const slim = cv.W < 565, fz = slim ? Math.min(2.5,1.17/k) : 1;
        AP.labStrip(ctx, VW, 330, BENCH, {});
        const Lp = Lc * S, Rp = R * S, xl = CX - Lp / 2, xr = CX + Lp / 2;
        const X = xc => CX + xc * S;
        // 支架
        [xl + Lp * 0.18, xr - Lp * 0.18].forEach(sx => { AP.steel(ctx, sx - 3, CY + Rp, 6, BENCH - CY - Rp, 10); AP.steel(ctx, sx - 18, BENCH - 6, 36, 6, -8); });
        const nt = Math.max(6, Math.min(Math.round(N / 10), Math.floor(Lp / 4.5))), rx = Math.max(2.5, Rp * 0.22);
        const turns = []; for (let i = 0; i < nt; i++) turns.push(xl + (i + 0.5) * Lp / nt);
        // 線圈後半圈
        ctx.strokeStyle = "rgb(122,72,34)"; ctx.lineWidth = 2.2;
        turns.forEach(t => { ctx.beginPath(); ctx.ellipse(t, CY, rx, Rp, 0, Math.PI / 2, Math.PI * 1.5); ctx.stroke(); });
        // 透明管身
        ctx.fillStyle = "rgba(200,226,240,0.16)"; ctx.fillRect(xl, CY - Rp, Lp, 2 * Rp);
        ctx.strokeStyle = "rgba(150,190,214,0.5)"; ctx.lineWidth = 1; ctx.strokeRect(xl, CY - Rp, Lp, 2 * Rp);
        // 霍爾探棒：沿軸線伸入，尾端握柄接到特斯拉計
        const tip = X(x), rodEnd = Math.min(VW - 6, tip + 170);
        ctx.fillStyle = "rgb(170,178,190)"; ctx.fillRect(tip, CY - 2, rodEnd - tip, 4);
        ctx.fillStyle = "rgb(40,44,52)"; ctx.fillRect(tip - 3, CY - 4, 9, 8);
        if (rodEnd - tip > 120) { ctx.fillStyle = "rgb(36,40,48)"; AP.rrPath(ctx, tip + 120, CY - 6, rodEnd - tip - 120, 12, 4); ctx.fill(); }
        // 線圈前半圈＋電流
        ctx.strokeStyle = "rgb(204,128,60)"; ctx.lineWidth = 2.4;
        turns.forEach(t => { ctx.beginPath(); ctx.ellipse(t, CY, rx, Rp, 0, -Math.PI / 2, Math.PI / 2); ctx.stroke(); });
        if (I > 0) turns.forEach(t => {
          const pts = []; for (let j = 0; j <= 8; j++) { const a = -Math.PI / 2 + j / 8 * Math.PI; pts.push([t + rx * Math.cos(a), CY + Rp * Math.sin(a)]); }
          // 正向：前半圈電流向下 → 右手定則磁場向右（右端為 N 極）
          PL.motion.flow(ctx, dirS > 0 ? pts : pts.reverse(), flowS, { gap: 13, r: 1.7, color: "#ffe066", glow: 3 });
        });
        // 磁力線（上下對稱）
        const lc = light() ? "rgba(40,92,196,0.78)" : "rgba(140,190,255,0.78)";
        ctx.save(); ctx.beginPath(); ctx.rect(0, 0, VW, BENCH); ctx.clip();
        ctx.strokeStyle = lc; ctx.lineWidth = 1.3;
        // 沒有電流就沒有磁場：電流調到 0 時不畫磁力線，也不標 N、S
        if (I > 0) flines.forEach(pl => [1, -1].forEach(sg => {
          ctx.beginPath(); pl.forEach((p, i) => { const px = X(p[0]), py = CY - sg * p[1] * S; i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); }); ctx.stroke();
          [0.12, 0.5, 0.86].forEach(u => {
            const i = Math.floor(u * (pl.length - 2)), a = pl[i], b = pl[i + 1];
            if (!a || !b) return;
            const ax = X(a[0]), ay = CY - sg * a[1] * S, bx = X(b[0]), by = CY - sg * b[1] * S;
            if (ay > BENCH - 6 || ay < 6 || ax < 6 || ax > VW - 6) return;
            arrowHead(ctx, ax, ay, Math.atan2(by - ay, bx - ax) + (dirS < 0 ? Math.PI : 0), 4.5, lc);
          });
        }));
        ctx.restore();
        steel(ctx, xl, Rp); steel(ctx, xr, Rp);
        const nR = dirS > 0;
        if (I > 0) {
          D.text(ctx, nR ? "S" : "N", xl - 16, CY + 6, { size: 17, align: "center", weight: "800", color: nR ? NEG : POS });
          D.text(ctx, nR ? "N" : "S", xr + 16, CY + 6, { size: 17, align: "center", weight: "800", color: nR ? POS : NEG });
        } else D.text(ctx, "電流がなければ磁場もない", CX, slim ? CY + Rp + 52 : CY-Rp-16, { size: slim ? 22 : 12, align: "center", weight: "700", color: PL.col("warn") });
        if (I > 0) {
          // Front segments carry current down for a north pole at the right.
          const windingX = turns[Math.floor(nt * .28)] + rx;
          D.arrow(ctx, windingX, CY - 11 * dirS, windingX, CY + 11 * dirS, { color: "#ffe35a", width: 2.4, head: 7 });
          const ay = CY - .41 * Rp;
          D.line(ctx, CX - 40, ay, CX + 40, ay, PL.theme.shade(.65), 6);
          D.arrow(ctx, CX - 38 * dirS, ay, CX + 38 * dirS, ay, { color: lc, width: 2.8, head: 9 });
          D.text(ctx, "B", CX + 45 * dirS, ay + 5, { color: PL.col("text"), align: "center", size: 14, weight: "800" });
        }
        // 電源、特斯拉計與導線
        const ps = AP.powerSupply(ctx, 18, BENCH - (slim ? 91 : 66), slim ? 211 : 150, slim ? 87 : 62, slim ? "" : I.toFixed(2) + " A", { knob: I / 3 });
        if (slim) AP.lcd(ctx, 28, BENCH-80, 147, 37, I.toFixed(2)+" A", {color:"#ff9772",size:23,align:"center"});
        raw(ctx, "直流電源", 29, BENCH - 15, "#eef3fc", slim ? 23 : 13, "left", "600");
        AP.cable(ctx, [ps.red, { x: nR ? xl + rx : xr - rx, y: CY + Rp }], "rgb(200,46,40)", 2.2, 16);
        AP.cable(ctx, [ps.black, { x: nR ? xr - rx : xl + rx, y: CY + Rp }], "rgb(36,36,40)", 2.2, 30);
        const meterName = slim ? "テスラメーター" : "テスラメーター（ホール素子のプローブ）", meterSize = slim ? 23 : 13;
        ctx.save(); ctx.font = "600 " + meterSize + "px " + FONT;
        const meterW = Math.max(slim ? 180 : 150, Math.ceil(ctx.measureText(meterName).width) + 20), mx = VW - 18 - meterW;
        ctx.restore();
        ctx.fillStyle = "rgb(58,64,76)"; AP.rrPath(ctx, mx, BENCH - (slim ? 91 : 62), meterW, slim ? 87 : 58, 7); ctx.fill();
        ctx.strokeStyle = "rgba(0,0,0,0.5)"; ctx.stroke();
        AP.lcd(ctx, mx + 10, BENCH - (slim ? 80 : 54), meterW - 20, slim ? 37 : 28, Bp.toFixed(2) + " mT", { color: "rgb(130,230,255)" });
        raw(ctx, meterName, mx + meterW / 2, BENCH - (slim ? 14 : 10), "#f4f7fc", meterSize, "center", "600");
        AP.cable(ctx, [{ x: rodEnd, y: CY }, { x: mx + meterW - 10, y: BENCH - (slim ? 91 : 62) }], "rgb(36,36,40)", 2, 20);
        // 指南針
        let cx = comp.x, cy = comp.y;
        const xc = (cx - CX) / S, rc = Math.abs(cy - CY) / S;
        if (Math.abs(xc) < Lc / 2 + 1.2 && rc < R + 1.6) cy = CY + (cy < CY ? -1 : 1) * (R + 1.6) * S;
        const bs = Bshape((cx - CX) / S, Math.abs(cy - CY) / S), bx = dirS * bs[0], by = dirS * bs[1] * Math.sign(cy - CY || 1);
        let tgt = I > 0 ? Math.atan2(by, bx) : needle.target;
        while (tgt - needle.value > Math.PI) tgt -= TAU;
        while (tgt - needle.value < -Math.PI) tgt += TAU;
        if (!slim) D.text(ctx, "方位磁針の N 極が磁場の向きを指す", clamp(cx, 106, VW - 106), cy > 60 ? cy - 31 : cy + 42, { size: 10 * fz, align: "center", color: PL.col("text-dim") });
        else D.text(ctx, "N 極は磁場に沿う", 772, 27, { size: 23, align:"right", color:PL.col("text-dim"), maxWidth:277 });
        // Right hand rule and a separate, physically aligned length rail.
        const rule = "右手の 4 本の指を電流にそわせると、親指が N 極を指す";
        const ruleW = slim ? 453 : Math.max(262,24 + D.labelWidth(ctx, rule, 11)*1.35);
        AP.infoCard(ctx,14,10,ruleW,slim ? 62 : 50);
        D.text(ctx,"B₀ = μ₀nI，n = N/L",24,slim ? 34 : 30,{size:slim ? 24 : 14,weight:"800",color:PL.col("text")});
        D.text(ctx,slim ? "右手で電流に沿って握ると親指が N" : rule,24,slim ? 62 : 50,{size:slim ? 21 : 11,maxWidth:ruleW-20,color:PL.col("text-dim")});
        AP.compass(ctx, cx, cy, slim ? 24 : 17, needle.update(tgt, dt, running));
        // On phones keep the length carriage and Hall probe on separate
        // tracks. The two stops mark the actual coil ends at the graph scale.
        const rail = slim ? 377 : 348, gy0 = slim ? 422 : 377, gh = VH - gy0 - 10;
        const ink = PL.col("accent-2");
        D.line(ctx, X(-20), rail, X(20), rail, PL.theme.pale(.33), slim ? 4 : 2);
        D.line(ctx, xl, rail, xr, rail, ink, slim ? 5 : 3);
        for (const x of [xl,xr]) D.line(ctx,x,rail-10,x,rail+10,ink,slim ? 4 : 2);
        D.disc(ctx,xr,rail,slim ? 11 : 6,{fill:ink,stroke:PL.col("panel-solid"),width:1.5});
        D.text(ctx,"L = " + Lc + " cm",30,rail+7,{size:slim ? 23 : 13,weight:"700",color:PL.col("text")});
        AP.infoCard(ctx, 14, gy0, VW - 28, gh);
        const ybase = gy0 + gh - (slim ? 36 : 26), ytop = gy0 + (slim ? 65 : 37), ladder = [0.5, 1, 2, 3, 5, 10, 15, 25];
        // 同一線圈固定 B 軸範圍，才可直接把兩次電流的曲線疊在一起比。
        const maxField = MU * n * Number(sI.el.max) * 1000;
        const ymax = ladder.find(v => v >= maxField * 1.12) || 30, Y = b => ybase - b / ymax * (ybase - ytop);
        ctx.fillStyle = light() ? "rgba(204,128,60,0.12)" : "rgba(204,128,60,0.16)"; ctx.fillRect(xl, ytop - 6, Lp, ybase - ytop + 6);
        D.line(ctx, X(-30), ybase, X(30), ybase, PL.col("text-dim"), 1.2);
        D.line(ctx, X(-30), ybase, X(-30), ytop - 8, PL.col("text-dim"), 1.2);
        for (let t = -30; t <= 30; t += 10) { D.line(ctx, X(t), ybase, X(t), ybase + 4, PL.col("text-dim"), 1); D.text(ctx, String(t), X(t), ybase + (slim ? 25 : 15), { size: 9.5 * fz, align: "center", color: PL.col("text-dim") }); }
        D.text(ctx, "x (cm)", slim ? X(30)-26 : X(30)+5, slim ? gy0+30 : ybase + 4, { maxWidth:77, size: 10 * fz, color: PL.col("text-dim") });
        D.text(ctx, "B (mT)　0～" + ymax, X(-30) + 6, gy0 + (slim ? 29 : 16), { size: 10.5 * fz, weight: "700", color: PL.col("text") });
        if (B0 > 0) {
          D.line(ctx, X(-30), Y(B0), X(30), Y(B0), PL.col("accent"), 1, [5, 4]);
          if (ybase - Y(B0) > 12 * fz) D.text(ctx, slim?"B₀":"μ₀nI", X(30) + 4, Y(B0) + 4, { maxWidth:58,size: 10 * fz, color: PL.col("accent"), weight: "700" });
          D.line(ctx, X(-30), Y(B0 / 2), X(30), Y(B0 / 2), PL.col("warn"), 1, [2, 4]);
          if (Y(B0 / 2) - Y(B0) > 12 * fz) D.text(ctx, slim?"B₀/2":"½μ₀nI", X(30) + 1, Y(B0 / 2) + 4, { maxWidth:65,size: 10 * fz, color: PL.col("warn"), weight: "700" });
        }
        D.text(ctx, "管の口", xl, ytop - 10, { size: 10 * fz, align: "center", color: PL.col("text-dim") });
        D.text(ctx, "管の口", xr, ytop - 10, { size: 10 * fz, align: "center", color: PL.col("text-dim") });
        ctx.strokeStyle = PL.col("text-faint"); ctx.lineWidth = 1.2; ctx.beginPath();
        for (let t = -30; t <= 30.01; t += 0.5) { const yy = Y(Bax(t)); t > -30 ? ctx.lineTo(X(t), yy) : ctx.moveTo(X(t), yy); }
        ctx.stroke();
        recs.forEach(r => D.disc(ctx, X(r.x), Y(r.b), 3, { fill: PL.col("accent-2") }));
        D.line(ctx, X(x), ytop - 6, X(x), ybase, PL.col("accent-3"), 1.2, [3, 3]);
        D.disc(ctx, X(x), Y(Bp), 5, { fill: PL.col("accent-3"), stroke: PL.col("panel-solid"), width: 1.5 });
        gProbe.place(tip * k, CY * k);
        gEnd.place(xr * k, rail * k);
        gComp.place(cx * k, cy * k);
      });
      cv.state = { I, N, L: Lc, R, dir: dirS, x, B: Bp, B0, Bc, Be, lines: flines, key: fieldKey, at: Bshape };
      rB.set(Bp, 3); rB0.set(B0, 3); rn.set(n, 0); rRat.set(Bc ? Bp / Bc * 100 : 0, 1);
      dv.set(0, Bc, 3); dv.set(1, Be, 3); dv.set(2, Bc ? (Be / Bc).toFixed(3) : "—");
      const ax = Math.abs(x), l = Lc / 2;
      const pole = "、" + (dirS > 0 ? "右" : "左") + "の端が N 極";
      if (I === 0) vd.set("電流がなければ磁場もない", "info");
      else if (ax < l - 2 * R) vd.set("管の中ほど：B ≈ μ₀nI で一様（磁力線は平行で等間隔）" + pole, "ok");
      else if (l < 4 * R && ax < l / 2) vd.set("短くて太いソレノイド：中央でも μ₀nI に届かず、中の磁場は一様でない" + pole, "warn");
      else if (Math.abs(ax - l) <= Math.min(1.5 * R, l / 2)) vd.set("管の口の近く：B は中央の約半分（" + (Bp / Bc * 100).toFixed(0) + "%）" + pole, "warn");
      else if (ax > l) vd.set("管の外：磁場は急に弱くなり、棒磁石のような形" + pole, "info");
      else vd.set("中ほどから管の口へ向かって、B はだんだん下がる" + pole, "info");
    }
    function steel(ctx, x, Rp) { AP.steel(ctx, x - 3, CY - Rp - 6, 6, 2 * Rp + 12, 10); }
    cv.onResize(() => draw()); draw();
    return { stop() { clock.stop(); cv.destroy(); }, rerender: () => draw() };
  }});
})();
