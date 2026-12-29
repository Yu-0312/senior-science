/* 模組十 · 電場與電路 */
(function () {
  "use strict";
  const PL = window.PhysicsLab, D = PL.draw, TAU = PL.TAU;
  const MC = () => PL.col("m-color", "#4db6ac");
  const POS = "#ff6b6b", NEG = "#5aa2ff";
  // 相對拖曳：電源旋鈕、電子槍這類「位置不等於數值」的器材，拖多少就加減多少（horiz 為左右拖）
  const relGrip = (s, k, label, horiz) => {
    let st = null;
    return { slider: s, label, onGrab: () => { st = null; }, onRelease: () => { st = null; },
      toValue: (x, y) => { if (!st) st = { x, y, v: s.get() }; return st.v + (horiz ? x - st.x : st.y - y) * k; } };
  };

  /* 庫侖定律 —— 絕緣架上的兩顆帶電金屬球，中間畫出電力線
   *
   * 舊版兩顆球只有 10–20 px，擠在畫面頂端一條窄帶裡，其餘全是圖表。
   * 現在上方是實驗桌：兩顆金屬球立在壓克力絕緣架上，桌前一支公分尺量 r，
   * 球面上的 +／− 記號多寡代表電量，兩球之間的電力線隨同性／異性電荷改變形狀
   * （異性相連、同性互相排開），兩球受力一樣大、方向相反。
   */
  PL.register("coulomb", { build(root) {
    const L = PL.ui.layout(root, { chrome: "quiet" });
    const cv = PL.canvas.create(L.canvasWrap, 0.7, 780, {minH:360});
    const sQ1 = PL.ui.slider(L.controls, { label: "電荷 q₁", min: -5, max: 5, step: 0.5, value: 3, unit: "μC", digits: 1, onInput: () => draw() });
    const sQ2 = PL.ui.slider(L.controls, { label: "電荷 q₂", min: -5, max: 5, step: 0.5, value: -2, unit: "μC", digits: 1, onInput: () => draw() });
    const sR = PL.ui.slider(L.controls, { label: "距離 r", min: 2, max: 10, step: 0.5, value: 5, unit: "cm", digits: 1, onInput: () => draw() });
    PL.ui.note(L.controls, "q₂ の絶縁台をつかんで左右に動かすと r が変わります。再生中、電気力線上の小さな光る点は、油の中に置いた「正の試験電荷」です。電場の向きに力を受けて流れ、電場が強いほど速く動きます。球の近くがいちばん速く、遠く離れるとほとんど動きません。");
    /*
     * 靜電力用真的牛頓顯示：電荷以 μC、距離以 cm 計，F = kq₁q₂/r² = 9×10⁹ × 10⁻¹² / 10⁻⁴ × q₁q₂/r² = 90 q₁q₂/r² N。
     * 以前顯示「2.16（相對）」，其實就是 21.6 N 除以 10，學生拿課本公式驗算永遠對不上。
     */
    const rF = PL.ui.readout(L.readouts, { label: "静電気力 F", unit: "N" });
    const rDir = PL.ui.readout(L.readouts, { label: "向き" });
    // 把手抓 q₂ 的絕緣架：水平位置直接換算成桌前公分尺上的 r
    let geo = { ox: 90, sc: 1 };
    const grip = PL.ui.handle(cv, { slider: sR, label: "q₂ の絶縁台（距離 r）", toValue: x => (x - geo.ox) / geo.sc });
    /*
     * 試探電荷的漂移：在黏滯液體（例如油）裡，帶電小粒子的終端速度 v = qE / b ∝ E，
     * 所以亮點沿電力線前進的速率正比於當地場強。亮點以固定的時間間隔從起點放出，
     * 場弱的地方走得慢、自然擠在一起，也畫得較淡——一眼看出哪裡場強、哪裡場弱。
     */
    const clock = PL.motion.clock(() => draw());
    const DRIFT_GAP = 0.3;                         // 每隔 0.3 秒放出一顆試探電荷
    function driftDots(ctx, pts, speedAt, t, color) {
      if (pts.length < 3) return;
      // 沿線累積「抵達時間」：dτ = ds / v
      const tau = [0];
      for (let i = 1; i < pts.length; i++) {
        const ds = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
        tau.push(tau[i - 1] + ds / speedAt(pts[i - 1]));
      }
      const T = tau[tau.length - 1];
      ctx.save(); ctx.fillStyle = color; ctx.shadowColor = color; ctx.shadowBlur = 5;
      let k = 1;
      for (let s = ((t % DRIFT_GAP) + DRIFT_GAP) % DRIFT_GAP; s < T; s += DRIFT_GAP) {
        while (k < tau.length - 1 && tau[k] < s) k++;
        const a = pts[k - 1], b = pts[k], u = (s - tau[k - 1]) / Math.max(1e-6, tau[k] - tau[k - 1]);
        const x = a[0] + (b[0] - a[0]) * u, y = a[1] + (b[1] - a[1]) * u;
        // 場越弱越淡：慢下來的亮點擠在一起時不至於糊成一條線
        ctx.globalAlpha = PL.clamp(speedAt(a) / 150, 0.2, 1);
        ctx.beginPath(); ctx.arc(x, y, 2.2, 0, TAU); ctx.fill();
      }
      ctx.restore();
    }
    function draw() {
      const { ctx, W, H } = cv; cv.clear(); D.bg(cv);
      const q1 = sQ1.get(), q2 = sQ2.get(), r = sR.get(), F = 90 * q1 * q2 / (r * r);
      const attract = q1 * q2 < 0, AP = PL.apparatus;
      // A separate strip keeps the sign and distance summary off the
      // moving test charge, in both writing systems.
      const sh=Math.round(H*.52),benchY=sh-24,cy=Math.round((benchY+26)*.49);
      const ox = PL.clamp(W * .133, 48, 90), sc = (W - 2 * ox) / 10, x1 = ox, x2 = ox + r * sc;
      geo = { ox, sc };
      const r1 = Math.min(sc * .8, 12 + Math.abs(q1) * 2.4), r2 = Math.min(sc * .8, 12 + Math.abs(q2) * 2.4);
      AP.labStrip(ctx, W, sh, benchY, {});
      // 電力線：從電荷出發沿電場一步一步走，碰到另一顆球或走出桌面上方就停
      const Ex = (x, y) => { let ex = 0, ey = 0; [[x1, q1], [x2, q2]].forEach(c => { const dx = x - c[0], dy = y - cy, d2 = dx * dx + dy * dy, d = Math.sqrt(d2) || 1; ex += c[1] * dx / (d2 * d); ey += c[1] * dy / (d2 * d); }); return [ex, ey]; };
      const trace = (sx, sy, sgn) => {
        const pts = [[sx, sy]]; let x = sx, y = sy;
        for (let k = 0; k < 420; k++) {
          const e = Ex(x, y), m = Math.hypot(e[0], e[1]);
          if (!m) break;
          x += sgn * e[0] / m * 3; y += sgn * e[1] / m * 3;
          if (x < 2 || x > W - 2 || y < 33 || y > benchY - 4) break;
          if (Math.hypot(x - x1, y - cy) < r1 || Math.hypot(x - x2, y - cy) < r2) { pts.push([x, y]); break; }
          // 同號電荷中間可能有零場點，步進跨過零點就停止，不反向重畫。
          if (pts.length > 1 && Math.hypot(x - pts.at(-2)[0], y - pts.at(-2)[1]) < 1) break;
          pts.push([x, y]);
        }
        return pts;
      };
      const lines = [];
      // 先從較強的電荷描線。另一球還有通往畫面外的場線也要保留，
      // 只有兩者之間相連的線不能再描第二遍。負電荷逆向求跡，箭頭照常沿 E。
      const charges = [[x1, q1, r1], [x2, q2, r2]].sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]));
      charges.forEach(([cx0, q, rr], index) => {
        if (!q) return;
        const n = 4 + Math.round(Math.abs(q) * 2), sgn = Math.sign(q);
        for (let i = 0; i < n; i++) {
          const a = (i + .5) / n * TAU, pts = trace(cx0 + Math.cos(a) * (rr + 1), cy + Math.sin(a) * (rr + 1), sgn);
          const [ex, ey] = pts.at(-1);
          if (index && attract && Math.hypot(ex - charges[0][0], ey - cy) <= charges[0][2]) continue;
          lines.push({ pts, sgn });
        }
      });
      ctx.save(); ctx.strokeStyle = PL.theme.isLight() ? "rgba(214,120,30,0.5)" : "rgba(255,196,110,0.45)"; ctx.lineWidth = 1.2;
      lines.forEach(l => { if (l.pts.length < 3) return; ctx.beginPath(); l.pts.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.stroke(); });
      ctx.restore();
      lines.forEach(l => {
        if (l.pts.length < 7) return;
        const k = Math.floor(l.pts.length * 0.4), a = l.pts[k], b = l.pts[k + 1], dx = (b[0] - a[0]) * l.sgn, dy = (b[1] - a[1]) * l.sgn, m = Math.hypot(dx, dy) || 1;
        D.arrow(ctx, a[0] - dx / m * 4, a[1] - dy / m * 4, a[0] + dx / m * 4, a[1] + dy / m * 4, { color: PL.theme.isLight() ? "rgba(214,120,30,0.75)" : "rgba(255,196,110,0.7)", width: 1.2, head: 5 });
      });
      // 試探正電荷沿 E 的方向漂移：從負電荷描出的線要反過來走（正電荷是被吸過去的）
      const speedAt = p => { const e = Ex(p[0], p[1]); return PL.clamp(2e5 * Math.hypot(e[0], e[1]), 24, 260); };
      const dotCol = PL.theme.isLight() ? "#c81e1e" : "#fff1b8";
      lines.forEach(l => driftDots(ctx, l.sgn > 0 ? l.pts : l.pts.slice().reverse(), speedAt, clock.t, dotCol));
      // 桌前的公分尺：兩球球心分別對準 0 與 r
      const ry = benchY + 2;
      ctx.fillStyle = "rgb(246,238,206)"; ctx.fillRect(ox - 16, ry, 10 * sc + 32, 19);
      ctx.strokeStyle = "rgba(120,104,60,0.7)"; ctx.lineWidth = 1; ctx.strokeRect(ox - 15.5, ry + 0.5, 10 * sc + 31, 18);
      ctx.beginPath();
      for (let c = 0; c <= 20; c++) { const x = Math.round(ox + c * sc / 2) + 0.5; ctx.moveTo(x, ry); ctx.lineTo(x, ry + (c % 2 ? 4 : 7)); }
      ctx.stroke();
      PL.theme.note(ctx, "rgb(246,238,206)", ox - 16, ry, 10 * sc + 32, 19);
      for (let c = 0; c <= 10; c += 2) D.text(ctx, String(c), ox + c * sc, ry + 17, { color: "#5a4a20", size: 10.5, align: "center" });
      // 絕緣架與帶電金屬球
      const ball = (x, q, rr) => {
        ctx.fillStyle = "rgba(214,232,246,0.55)"; ctx.fillRect(x - 3, cy + rr, 6, benchY - 6 - cy - rr);
        ctx.strokeStyle = "rgba(120,150,180,0.6)"; ctx.lineWidth = 1; ctx.strokeRect(x - 3.5, cy + rr, 7, benchY - 6 - cy - rr);
        AP.steel(ctx, x - 18, benchY - 6, 36, 6, -6);
        if (q) { ctx.save(); ctx.globalAlpha = 0.3; D.disc(ctx, x, cy, rr + 4, { fill: q > 0 ? POS : NEG, glow: q > 0 ? POS : NEG, glowSize: 14 }); ctx.restore(); }
        AP.sportBall(ctx, x, cy, rr, "steel");
        if(q){
          const shade=q>0?"#b12522":"#1646bb";
          // One clear sign plus a segmented charge scale. At ±5 μC the
          // old ring of ten tiny plus signs ran into itself.
          const n=Math.round(Math.abs(q)*2);
          ctx.save();ctx.strokeStyle=shade;ctx.lineWidth=2.4;ctx.lineCap="round";
          for(let j=0;j<n;j++){
            const a=-Math.PI/2+j*TAU/10;
            ctx.beginPath();ctx.arc(x,cy,rr-2.2,a+.07,a+TAU/10-.07);ctx.stroke();
          }
          ctx.restore();
          D.text(ctx,q>0?"+":"−",x,cy+5,{color:shade,size:16,align:"center",weight:"850"});
        }
        const gap=Math.max(0,75-(x2-x1))/2;
        D.text(ctx, (q > 0 ? "+" : q < 0 ? "−" : "") + Math.abs(q) + " μC", x+(x===x1?-gap:gap),cy-Math.max(r1,r2)-9, { color: q > 0 ? POS : q < 0 ? NEG : PL.col("text-dim"), size: 11, align: "center", weight: "800" });
      };
      ball(x1, q1, r1); ball(x2, q2, r2);
      grip.place(x2,benchY-14);
      // 一對大小相等、方向相反的靜電力
      if (q1 && q2) {
        const dir = attract ? 1 : -1, compact = attract && x2 - x1 - r1 - r2 < 84;
        const fl = Math.min(12 + 53 * Math.abs(F) / (Math.abs(F) + 50), compact ? (x2 - x1) / 2 - 6 : attract ? (x2 - x1 - r1 - r2) / 2 - 8 : ox - Math.max(r1, r2) - 11);
        for (const [x, sign, rad] of [[x1, dir, r1], [x2, -dir, r2]]) {
          const u = x + sign * (compact ? 2 : rad + 3), y = cy + (compact ? Math.max(r1, r2) + 12 : 0);
          D.arrow(ctx, u, y, u + sign * fl, y, { color: PL.col("warn"), width: 2.8, head: Math.min(8, fl * .5) });
          D.text(ctx,"F",u+sign*fl*.6,y-8, { color: PL.col("warn"), align: "center", size: 11, weight: "700" });
        }
      }
      const status=attract?"異なる符号は引き合う":q1*q2>0?"同じ符号はしりぞけ合う":"点電荷モデルで力はゼロ";
      D.text(ctx,status,14,21,{color:PL.col("text"),size:12,weight:"700",maxWidth:W-132});
      D.text(ctx,"r = "+r+" cm",W-14,21,{color:PL.col("text"),size:12,align:"right",weight:"700"});
      D.line(ctx,14,29,W-14,29,PL.theme.isLight()?"rgba(58,98,130,.22)":"rgba(203,232,248,.22)",1);
      // 下方：靜電力大小對距離（平方反比）
      const bx = 44, by = sh + 22, bw = W - 80, bh = H - by - 18;
      const g = PL.graph(cv, { x: bx, y: by, w: bw, h: bh }, { x0: 2, x1: 10, y0: 0, y1: 90 * Math.abs(q1 * q2) / 4 * 1.1 + 10 });
      g.frame({ title: "静電気力の大きさと距離（逆 2 乗）", xlabel: "r (cm)", ylabel: "|F| (N)" }); g.grid(4, 4);
      g.fn(rr => 90 * Math.abs(q1 * q2) / (rr * rr), { color: MC(), width: 2.2 });
      g.vline(r, { color: PL.col("text-dim"), dash: [3, 4], width: 1 });
      D.text(ctx, "|F| = " + PL.fmt(Math.abs(F), 2) + " N", bx + bw - 12, by + 22, { color: PL.col("warn"), size: 12, align: "right", weight: "700" });
      g.dot(r, Math.abs(F), { color: PL.col("warn"), glow: PL.col("warn") });
      rF.set(Math.abs(F), 2); rDir.set(attract ? "引き合う" : q1 * q2 > 0 ? "しりぞけ合う" : "なし");
      cv.state = { lines, x1, x2, cy, sc, t: clock.t };
    }
    cv.onResize(() => draw()); draw();
    return { stop() { clock.stop(); cv.destroy(); }, rerender: () => draw() };
  }});

  /* 歐姆定律與電路 */
  /* 歐姆定律與電路 —— 旗艦改版
   *
   * PhET 的設計文件說：「學生會刻意把模擬推到極端，看它會不會有合理的反應；
   * 模擬需要以有意義的方式壞掉。」他們的電路套件裡，電阻超載時真的會冒煙。
   *
   * 這一版把抽象的「電壓滑桿 + 電流讀數」換成一個看得懂的實體電路：
   *   - 燈泡會依功率改變亮度，電流大到超過額定就會燒掉（可換新的）
   *   - 保險絲會先斷，示範它存在的理由
   *   - 電子流的速度與電流成正比，看得見「電流大小」是什麼意思
   *   - 可以切換串聯與並聯，直接比較總電阻與各支路電流
   */
  PL.register("ohms", { build(root) {
    const L = PL.ui.layout(root, { controls: "bottom", chrome: "quiet" });
    const cv = PL.canvas.create(L.canvasWrap, 0.58, 820, { minH: 338 });
    let t = 0, burnt = false, fuseBlown = false, burnFlash = 0;

    const BULB_MAX_POWER = 12;   // 額定功率（W），超過就燒掉
    /*
     * 保險絲額定必須「低於」燈泡的額定電流，否則燈泡永遠先燒，
     * 保險絲就完全沒有保護作用，這個實驗要教的東西也就不成立。
     * 燈泡額定 12 W / 3Ω → 額定電流 √(12/3) = 2.0 A，因此保險絲取 1.5 A。
     */
    const FUSE_LIMIT = 1.5;      // 保險絲額定電流（A）

    PL.ui.section(L.controls, "電源と部品");
    const sV = PL.ui.slider(L.controls, { label: "電圧 V", min: 1, max: 24, step: 0.5, value: 6, unit: "V", digits: 1, onInput: onChange });
    const sR = PL.ui.slider(L.controls, { label: "抵抗 R", min: 1, max: 20, step: 0.5, value: 4, unit: "Ω", digits: 1, onInput: onChange });

    PL.ui.section(L.controls, "回路のつなぎ方");
    let wiring = "single";
    PL.ui.chipGroup(L.controls, {
      value: "single",
      options: [
        { value: "single", label: "抵抗 1 つ" },
        { value: "series", label: "2 つを直列" },
        { value: "parallel", label: "2 つを並列" }
      ],
      onChange: v => { wiring = v; onChange(); }
    });

    PL.ui.section(L.controls, "保護装置");
    const cFuse = PL.ui.checkbox(L.controls, { label: "ヒューズをつける（" + FUSE_LIMIT + " A）", checked: true, onChange: onChange });

    /*
     * 檢視切換：實物圖（器材擺在桌上）與標準電路圖（課本符號）共用同一個
     * 幾何外框，位置一一對應——學生卡在「實物連不成電路圖」的那道坎，
     * 就靠「同一個迴路、兩種畫法、同一組數值」解開。
     */
    PL.ui.section(L.controls, "表示");
    let view = "physical";
    PL.ui.chipGroup(L.controls, {
      value: "physical", viewOnly: true,
      options: [
        { value: "physical", label: "実体図" },
        { value: "schematic", label: "回路図" }
      ],
      onChange: v => { view = v; drawAll(); }
    });

    const row = PL.ui.buttonRow(L.controls);
    function replaceParts() { burnt = false; fuseBlown = false; burnFlash = 0; drawAll(); }
    PL.ui.button(row, "新しい豆電球／ヒューズに交換", replaceParts, { primary: true });

    PL.ui.note(L.controls,
      "電圧をどんどん上げて、先に何が起こるか見てみます。この豆電球の定格電力は " + BULB_MAX_POWER + " W。" +
      "ヒューズを外してもう一度やり、2 つの違いを比べます。次に直列と並列を切りかえて、全体の抵抗と豆電球の明るさがどう変わるかに注目します。");

    const rI = PL.ui.readout(L.readouts, { label: "電流 I", unit: "A" });
    const rReq = PL.ui.readout(L.readouts, { label: "全体の抵抗", unit: "Ω" });
    const rP = PL.ui.readout(L.readouts, { label: "豆電球の電力", unit: "W" });
    const rVb = PL.ui.readout(L.readouts, { label: "豆電球にかかる電圧", unit: "V" });

    const cc = PL.ui.chart(PL.ui.charts(root), {
      title: "I–V 特性（オームの法則）",
      cap: "直線は回路がつながっているときの電流と電圧の関係です。傾きは合成抵抗の逆数で、赤い破線は電球の定格電流を示します。"
    });

    function onChange() {
      // 拔除保險絲時改以導線接通。燒斷的燈絲仍須換新。
      if (!cFuse.get() && fuseBlown) { fuseBlown = false; burnFlash = 0; }
      drawAll();
    }
    // 實物圖上抓可變電阻的滑片左右推（串聯模式是兩顆固定電阻盒，沒有滑片可抓）；電池盒上下拖調電壓
    let rhX = 0;
    const gR = PL.ui.handle(cv, { slider: sR, label: "可変抵抗器の接点（左右に動かして R を変える）",
      toValue: x => +sR.el.min + (x - rhX) / 80 * (sR.el.max - sR.el.min) });
    const gV = PL.ui.handle(cv, relGrip(sV, 0.12, "電源（上下に引いて電圧 V を変える）"));

    /*
     * 電路計算
     * 燈泡本身也有電阻（這裡取固定值，不模擬燈絲的溫度效應），
     * 與可調電阻依接法組合出總電阻。
     */
    const BULB_R = 3;
    function circuit() {
      const V = sV.get(), R = sR.get();
      let Rtotal, bulbShare;
      if (wiring === "series") {
        Rtotal = BULB_R + R + R;          // 燈泡 + 兩個電阻串聯
        bulbShare = BULB_R / Rtotal;
      } else if (wiring === "parallel") {
        Rtotal = BULB_R + (R * R) / (R + R);  // 燈泡串上兩個並聯電阻
        bulbShare = BULB_R / Rtotal;
      } else {
        Rtotal = BULB_R + R;
        bulbShare = BULB_R / Rtotal;
      }
      const openCircuit = burnt || fuseBlown;
      const I = openCircuit ? 0 : V / Rtotal;
      const Vb = I * BULB_R;
      const P = I * I * BULB_R;
      return { V, R, Rtotal, I, Vb, P, bulbShare, openCircuit };
    }

    /* 額定判定：先斷保險絲，沒有保險絲才燒燈泡——這就是保險絲的用意 */
    function checkLimits() {
      if (burnt || fuseBlown) return;
      const c = circuit();
      if (cFuse.get() && c.I > FUSE_LIMIT) { fuseBlown = true; burnFlash = 1; return; }
      if (c.P > BULB_MAX_POWER) { burnt = true; burnFlash = 1; }
    }

    function scene() {
      const { ctx, W, H } = cv;
      cv.clear(); D.bg(cv);
      const c = circuit();

      const A = PL.apparatus;
      const x0 = 59, x1 = W - 92, y0 = 81, y1 = H - 65;
      const live = !c.openCircuit;
      const wireColor = live ? "rgb(186,54,48)" : "rgb(128,120,118)";
      const ink = live ? "rgba(34,42,54,0.92)" : "rgba(34,42,54,0.45)";

      // 檯面：實物圖是俯視的實驗桌，電路圖是桌上的一張白紙
      A.circuitBoard(ctx, W, H, view === "schematic");

      const by = (y0 + y1) / 2;
      const bulbX = (x0 + x1) / 2, bulbY = y0;
      const brightness = burnt ? 0 : Math.min(1, c.P / BULB_MAX_POWER);
      // 滑桿量程從 input 元素本身讀（slider 回傳物件不直接暴露 min/max）
      const rFrac = Math.max(0, Math.min(1,
        (sR.get() - Number(sR.el.min)) / Math.max(1e-9, Number(sR.el.max) - Number(sR.el.min))));

      // 實物圖和符號圖共用相同接點。每段亮點表示傳統電流，分流後兩等阻支路各取一半。
      const sym = view === "schematic", parallel = wiring === "parallel", double = wiring === "series";
      const color = sym ? ink : PL.col("text"), sw = x0 + .13 * (x1 - x0), fx = x0 + .335 * (x1 - x0);
      const wire = (pts, amps = c.I, negative = false) => {
        const list = pts.map(([x,y]) => ({x,y}));
        if (sym) A.symWire(ctx, list, ink);
        else A.cable(ctx, list, negative ? "#38445a" : wireColor, 3.4, 0);
        if (amps) A.flowDots(ctx, list, t, amps * 63, { color: sym ? "#d05b0f" : "#ffd96c", r: 2.6, gap: 24 });
      };
      const label = (txt, x, y, c = color, align = "center", size = 11) => D.text(ctx, txt, x, y, {color:c, size, align, weight:"700"});
      const lampDX = sym ? 15 : 22, batteryDY = sym ? 9 : 27, bladeDX = sym ? 12 : 16, fuseDX = sym ? 12 : 22;
      wire([[x0, by - batteryDY], [x0, y0], [bulbX - lampDX, y0]]);
      wire([[bulbX + lampDX, y0], [x1, y0]]);
      wire([[sw - bladeDX, y1], [x0, y1], [x0, by + batteryDY]], c.I, true);
      if (cFuse.get()) {
        wire([[x1, y1], [fx + fuseDX, y1]], c.I, true);
        wire([[fx - fuseDX, y1], [sw + bladeDX, y1]], c.I, true);
        if (sym) A.symFuse(ctx, fx, y1, fuseBlown, false, ink);
        else A.fuse(ctx, fx, y1, fuseBlown);
        label(fuseBlown ? "溶断" : FUSE_LIMIT + " A", fx, y1 + 22, fuseBlown ? PL.col("danger") : color);
      } else wire([[x1, y1], [sw + bladeDX, y1]], c.I, true);
      if (sym) {
        A.symBattery(ctx, x0, by, true, ink);
        label("＋", x0 + 14, by - 11, ink);
        A.symBulb(ctx, bulbX, y0, live, ink);
        for (const dx of [-12,12]) D.ring(ctx, sw + dx, y1, 2.4, ink, 2);
        D.line(ctx, sw - 12, y1, sw + 12, y1, ink, 2);
      } else {
        ctx.save(); ctx.translate(x0, by); ctx.rotate(Math.PI / 2);
        A.battery(ctx, -26, -20, 52, 40); ctx.restore();
        A.knifeSwitch(ctx, sw, y1 + 2, 46, 0);
        D.rect(ctx, bulbX - 23, y0 - 5, 46, 23, { fill: "#586477", stroke: "#303a45", r: 5 });
        for (const dx of [-22,22]) A.brassDisc(ctx, bulbX + dx, y0, 4);
        A.bulb(ctx, bulbX, bulbY - 14, 22, brightness);
      }
      if (burnt) for (const j of [-1,1]) D.line(ctx, bulbX - 12, y0 + j * 12, bulbX + 12, y0 - j * 12, PL.col("danger"), 3);
      const resistance = PL.fmt(c.R, 1) + " Ω";
      const drop = (x, y) => {
        if (sym) A.symResistor(ctx, x, y, true, ink);
        else A.resistorBox(ctx, x, y, 34, null, true);
      };
      const branch = c.I / (parallel ? 2 : 1);
      const h = 17;
      if (double) {
        const a = y0 + (y1 - y0) * .275, b = y1 - (y1 - y0) * .275;
        wire([[x1, y0], [x1, a - h]]);
        wire([[x1, a + h], [x1, b - h]]);
        wire([[x1, b + h], [x1, y1]], c.I, true);
        for (const y of [a,b]) { drop(x1,y); label(resistance,x1 + 16,y + 4,color,"left"); }
      } else {
        const j = y0 + 11, z = y1 - 10;
        wire([[x1, y0], [x1, j]]);
        wire([[x1, z], [x1, y1]], c.I, true);
        if (sym) {
          wire([[x1, j], [x1, by - h]], branch);
          wire([[x1, by + h], [x1, z]], branch, true);
          A.symRheostat(ctx, x1, by, true, ink);
          label(resistance, x1 + 20, by + 4, color, "left");
        } else {
          wire([[x1, j], [x1 + 40, j], [x1 + 40, by - 25]], branch);
          wire([[x1 - 38, by + 7], [x1 - 38, z], [x1, z]], branch, true);
          A.rheostat(ctx, x1, by + 9, 92, rFrac);
          label(resistance, x1 + 32, by + 24);
        }
        if (parallel) {
          const x = x1 - 77;
          wire([[x1,j], [x,j], [x,by - h]], branch);
          wire([[x,by + h], [x,z], [x1,z]], branch, true);
          drop(x, by); label(resistance, x - 13, by + 3, color, "right");
          for (const y of [j,z]) if (sym) A.symJunction(ctx, x1, y, ink); else A.brassDisc(ctx, x1, y, 4);
        }
      }
      rhX = x1 - 40;
      if (!sym && !double) gR.place(rhX + 80 * rFrac, by - 31); else gR.hide();
      gV.place(x0, by);
      const tint = sym ? "#265d88" : PL.col("accent-2");
      label(PL.fmt(c.V, 1) + " V", x0 + 29, by + 4, color, "left");
      label("I = " + PL.fmt(c.I, 2) + " A", x0 + 17, y0 - 23, tint);
      if (live) D.arrow(ctx, x0 + 9, y0 - 9, x0 + 43, y0 - 9, { color:tint, width:2.3, head:7 });
      label(burnt ? "切れた" : "P = " + PL.fmt(c.P, 2) + " W", bulbX, y0 - 47, burnt ? PL.col("danger") : color);
      // The short view used to place the lamp rating on the battery's
      // voltage and parallel resistor. Keep the rating with the lamp.
      const tagX=bulbX-(parallel?23:0);
      label("3 Ω   ·   12 W",tagX,y0+35);
      A.rrPath(ctx,tagX-37,y0+43,74,5,2.5);ctx.fillStyle=sym?"#b5c4cf":"#8093a6";ctx.fill();
      if(live&&c.P>0)D.rect(ctx,tagX-37,y0+43,74*brightness,5,
        {r:2.5,fill:brightness>.9?"#e37e32":sym?"#276892":"#198775"});
      D.line(ctx,tagX+37,y0+40,tagX+37,y0+51,sym?ink:color,1.4);
      if (parallel) {
        label("I₁ = I₂", x1 + 16, y0 - 41, tint);
        label(PL.fmt(branch, 3) + " A", x1 + 16, y0 - 23, tint);
      }
      label("R_eq = "+PL.fmt(c.Rtotal,1)+" Ω",x1,y1+22,tint,"center",14.6);
      if (sym) label("回路図", x0 + 6, y0 - 47);
      // 燒毀瞬間的回饋
      if (burnFlash > 0) {
        const target = fuseBlown ? { x: fx, y: y1 } : { x: bulbX, y: bulbY };
        ctx.save(); ctx.globalAlpha = burnFlash;
        D.ring(ctx, target.x, target.y, (1 - burnFlash) * 46 + 10, PL.col("danger"), 3);
        ctx.restore();
      }

      PL.ui.caption(cv,
        fuseBlown ? "電流が " + FUSE_LIMIT + " A をこえたので、先にヒューズが切れて豆電球は無事でした。ヒューズはこのためにつけます。"
          : burnt ? "電力が定格の " + BULB_MAX_POWER + " W をこえて、フィラメントが切れました。さっきヒューズをつけていれば、切れるのは豆電球ではなくヒューズでした。"
            : view === "schematic" ? "同じ回路の教科書での描き方です。実体図にもどして比べると、記号の位置がそのまま机の上の器具の位置です。"
              : "光点は電流の向きに進みます。電流が大きいほど速く動きます。電球の消費電力は P = I²R です。");
      if ((burnt || fuseBlown) && c.V / c.Rtotal > (cFuse.get() ? FUSE_LIMIT : Math.sqrt(BULB_MAX_POWER / BULB_R))) {
        D.text(ctx, "交換する前に電圧を下げないと、すぐにまた切れます", W / 2, H - 22,
          { color: PL.col("warn"), size: 11.5, align: "center" });
      }

      rI.set(c.I, 2); rReq.set(c.Rtotal, 1); rP.set(c.P, 2); rVb.set(c.Vb, 2);
      cv.state = { burnt, fuseBlown, t };
    }

    function chart() {
      cc.clear();
      const c = circuit();
      const gph = PL.graph(cc, { x: 40, y: 14, w: cc.W - 54, h: cc.H - 34 }, { x0: 0, x1: 24, y0: 0, y1: 5 });
      gph.frame({ xlabel: "V (V)", ylabel: "I (A)" });
      gph.grid(6, 5);
      // 燒毀區：把「極限」畫出來，學生才知道自己在逼近什麼
      const burnI = Math.sqrt(BULB_MAX_POWER / BULB_R);
      gph.hline(burnI, { color: PL.col("danger"), dash: [4, 3], width: 1.4 });
      gph.label(0.6, burnI + 0.22, "豆電球の定格の上限 " + burnI.toFixed(2) + " A",
        { color: PL.col("danger"), size: 9.5 });
      if (cFuse.get()) {
        gph.hline(FUSE_LIMIT, { color: PL.col("warn"), dash: [3, 3], width: 1.2 });
        gph.label(0.6, FUSE_LIMIT + 0.22, "ヒューズ " + FUSE_LIMIT + " A", { color: PL.col("warn"), size: 9.5 });
      }
      gph.fn(v => v / c.Rtotal, { color: MC(), width: 2.2 });
      gph.dot(c.V, c.I, { color: c.openCircuit ? PL.col("danger") : PL.col("accent-2"), glow: PL.col("accent-2") });
    }

    function drawAll() { scene(); chart(); }

    const anim = PL.loop(dt => {
      if (dt) {
        t += dt;
        checkLimits();
        if (burnFlash > 0) burnFlash = Math.max(0, burnFlash - dt * 1.1);
      }
      drawAll();
    }, 45);

    cv.onResize(scene); cc.onResize(chart);
    drawAll(); anim.start();
    return {
      resetScene: replaceParts,
      stop() { anim.stop(); cv.destroy(); cc.destroy(); },
      rerender: drawAll
    };
  }});

  /* 伏特計與安培計測電阻：安培計串聯、伏特計並聯，記錄 V–I 資料 */
  PL.register("iv-measurement", { build(root) {
    const L = PL.ui.layout(root, { controls: "bottom", chrome: "quiet" });
    const AP = PL.apparatus;
    // Keep the voltage branch below the rheostat, including its slide.
    const cv = PL.canvas.create(L.canvasWrap, 0.58, null, {minH:317});
    let records = [], feedback = "可変抵抗を調節したら、電圧計と電流計の読みを 1 組記録します。";
    PL.ui.section(L.controls, "測定回路");
    const sE = PL.ui.slider(L.controls, { label: "電源電圧 ε", min: 3, max: 12, step: 0.5, value: 9, unit: "V", digits: 1, onInput: () => draw() });
    const sR = PL.ui.slider(L.controls, { label: "測る抵抗 R", min: 2, max: 20, step: 1, value: 8, unit: "Ω", digits: 0, onInput: () => { records = []; feedback = "測る抵抗を取りかえました。もう一度測ってください。"; draw(); } });
    const sRv = PL.ui.slider(L.controls, { label: "可変抵抗 Rᵥ", min: 1, max: 40, step: 1, value: 10, unit: "Ω", digits: 0, onInput: () => draw() });
    PL.ui.note(L.controls, "測定のつなぎ方：電流計 A は測る抵抗と直列、電圧計 V は測る抵抗の両端に並列です。可変抵抗器の接点はそのままドラッグできます。再生中、導線上の光る点の速さは電流に比例し、電圧計の 2 本の線にはほとんど電流が流れていません。");
    /*
     * 檢視切換：實物圖用新器材（電池盒、圓形電表、編織導線），
     * 電路圖用課本符號，兩者共用同一個迴路外框。
     */
    PL.ui.section(L.controls, "表示");
    let view = "physical";
    PL.ui.chipGroup(L.controls, {
      value: "physical", viewOnly: true,
      options: [{ value: "physical", label: "実体図" }, { value: "schematic", label: "回路図" }],
      onChange: v => { view = v; draw(); }
    });
    const actions = PL.ui.buttonRow(L.controls);
    PL.ui.button(actions, "読みを記録", () => {
      const s = state();
      if (records.some(p => Math.abs(p.I - s.I) < 1e-8)) { feedback = "この測定値は記録済みです。電源電圧か可変抵抗を変えてください。"; draw(); return; }
      records.push({ I: s.I, U: s.U, Rv: s.Rv });
      if (records.length > 9) records.shift();
      feedback = "" + records.length + " 組目のデータを記録しました：U=" + PL.fmt(s.U, 2) + " V、I=" + PL.fmt(s.I, 3) + " A。";
      draw();
    }, { primary: true });
    PL.ui.button(actions, "データを消す", () => { records = []; feedback = "測定データを消しました。"; draw(); });
    const rI = PL.ui.readout(L.readouts, { label: "電流計 I", unit: "A" });
    const rU = PL.ui.readout(L.readouts, { label: "電圧計 V", unit: "V" });
    const rNowR = PL.ui.readout(L.readouts, { label: "いまの V/I", unit: "Ω" });
    const rFit = PL.ui.readout(L.readouts, { label: "グラフの傾き R", unit: "Ω" });
    const rN = PL.ui.readout(L.readouts, { label: "記録したデータ", unit: "組" });
    const note = PL.ui.note(L.controls, feedback);
    const chart = PL.ui.chart(PL.ui.charts(root), { title: "V–I グラフ", cap: "横軸が電流 I、縦軸が電圧 V です。直線の傾きが測る抵抗 R です。" });
    function state() {
      const E = sE.get(), R = sR.get(), Rv = sRv.get(), I = E / (R + Rv);
      return { E, R, Rv, I, U: I * R };
    }
    function fittedSlope() {
      if (records.length < 2) return null;
      let sx = 0, sy = 0, sxx = 0, sxy = 0;
      records.forEach(p => { sx += p.I; sy += p.U; sxx += p.I * p.I; sxy += p.I * p.U; });
      const den = records.length * sxx - sx * sx;
      return Math.abs(den) < 1e-10 ? null : (records.length * sxy - sx * sy) / den;
    }
    /*
     * 動態：主迴路上的亮點代表流動的電荷，速率正比於電流 I（每 1 A 約 90 px/s），
     * 所以調大 Rᵥ 時整圈一起慢下來——串聯電路電流處處相同。
     * 理想伏特計內阻極大，並聯的那兩條藍線上電荷不動。
     * 指針式電表的指針有轉動慣量與阻尼，換檔或調電阻後會晃一下再停在讀數上。
     */
    let sMain = 0;
    const needleA = PL.motion.follower(0, { omega: 9, zeta: 0.3 });
    const needleV = PL.motion.follower(0, { omega: 9, zeta: 0.3 });
    const clock = PL.motion.clock(dt => { sMain += Math.min(280, 90 * state().I) * dt; draw(dt); });
    const RV_MAX = 40;
    let rhGeo = { x0: 0, span: 1 };
    // 把手抓可變電阻的滑片：滑片離左端越遠，接入電路的電阻線越長
    const grip = PL.ui.handle(cv, { slider: sRv, label: "可変抵抗器の接点（Rᵥ）", toValue: x => (x - rhGeo.x0) / rhGeo.span * RV_MAX });
    function meter(x, y, value, max, label, unit, needle, dt) {
      const { ctx } = cv;
      // 圓形金屬框電表（實物級）；frac 帶動指針，指針用阻尼追隨器擺到讀數
      const f = needle.update(PL.clamp(value / max, 0, 1), dt, clock.running);
      AP.meter(ctx, x, y, 30, PL.clamp(f, 0, 1.03), label, { max });
      const align = label === "V" ? "left" : "right", dx = align === "left" ? 41 : -41;
      D.text(ctx, PL.fmt(value, value < 1 ? 3 : 2) + " " + unit, x + dx, y + 5, { color: PL.col("text"), size: 11, align, weight: "700" });
    }
    function draw(dt) {
      const { ctx, W, H } = cv, s = state(); cv.clear(); D.bg(cv);
      const top=100, bot = H - 46, left = 44, right = W - 37, mid = (top + bot) / 2;
      const ax = W * .37, rx = W * .55, vx = rx, vy = bot - 93, rvx = W * .72, aScale = s.I > 1.5 ? 5 : 1.5;
      const schematic = view === "schematic", ink = "#25364b", red = "#b73a37", black = "#34455a", blue = "#3f68b5";
      AP.circuitBoard(ctx, W, H, schematic);
      // 導線只接到端點，避免從表面或電阻中間畫一條繞過元件的導線。
      const line = (pts, color, flowing = true) => {
        const path = pts.map(([x, y]) => ({x, y}));
        if (schematic) AP.symWire(ctx, path, flowing ? ink : blue, 1.8);
        else AP.cable(ctx, path, color, flowing ? 3.1 : 2.2, 0);
        if (flowing) PL.motion.flow(ctx, pts, sMain, { gap: 22, r: 2.4, color: schematic ? "#cd5c21" : "#ffd662", glow: 4 });
      };
      const u = rx - 44, w = rx + 44;
      if (schematic) {
        line([[left, mid - 9], [left, top], [ax - 15, top]]);
        line([[ax + 15, top], [rvx - 17, top]]);
        line([[rvx + 17, top], [right, top], [right, bot], [rx + 17, bot]]);
        line([[rx - 17, bot], [left, bot], [left, mid + 9]]);
        line([[w, bot], [w, vy], [vx + 15, vy]], blue, false);
        line([[u, bot], [u, vy], [vx - 15, vy]], blue, false);
        AP.symBattery(ctx, left, mid, true, ink);
        AP.symMeter(ctx, ax, top, "A", PL.fmt(s.I, 3) + " A", ink, MC());
        AP.symRheostat(ctx, rvx, top, false, ink, "Rᵥ=" + s.Rv + "Ω");
        AP.symResistor(ctx, rx, bot, false, ink, "測る R=" + s.R + "Ω");
        for (const x of [u, w]) AP.symJunction(ctx, x, bot, ink);
        AP.symMeter(ctx, vx, vy, "V", PL.fmt(s.U, 2) + " V", ink, PL.col("accent-2"));
        D.text(ctx, "A は直列、V は並列。実体図と位置が 1 対 1 で対応", W / 2, 32, { color: ink, size: 11, align: "center" });
        grip.hide();
      } else {
        const rhW = Math.min(140, W * .24), frac = PL.clamp(s.Rv / RV_MAX, 0, 1), rodY = top - 32;
        const tubeL = rvx - rhW / 2 + 8, rodR = rvx + rhW / 2 - 6, needleX = rvx - rhW / 2 + 6 + frac * (rhW - 12);
        rhGeo = { x0: rvx - rhW / 2 + 6, span: rhW - 12 };
        line([[left, mid - 27], [left, top], [ax - 21.6, top]], red);
        line([[ax + 21.6, top], [tubeL, top]], red);
        line([[rodR, rodY], [right, rodY], [right, bot], [rx + 31, bot]], red);
        line([[rx - 31, bot], [left, bot], [left, mid + 27]], black);
        AP.rheostat(ctx, rvx, top + 2, rhW, frac);
        PL.motion.flow(ctx, [[tubeL, top], [tubeL, top - 14], [needleX, top - 14], [needleX, rodY], [rodR, rodY]], sMain, { gap: 22, r: 2.4, color: "#ffe14d", glow: 4 });
        ctx.save(); ctx.translate(left, mid); ctx.rotate(Math.PI / 2);
        AP.battery(ctx, -26, -19, 52, 38); ctx.restore();
        AP.resistorBox(ctx, rx, bot, 62, null, false);
        for (let j = -2; j <= 2; j++) D.rect(ctx, rx + j * 9 - 2, bot - 6, 4, 12, { fill: "#a65929" });
        meter(ax, top - 37.6, s.I, aScale, "A", "A", needleA, dt);
        meter(vx, vy, s.U, 12, "V", "V", needleV, dt);
        line([[u, bot], [u, vy + 60], [vx + 21.6, vy + 60], [vx + 21.6, vy + 37.6]], black, false);
        line([[w, bot], [w, vy + 47], [vx - 21.6, vy + 47], [vx - 21.6, vy + 37.6]], blue, false);
        grip.place(needleX, rodY - 6);
        D.text(ctx,"A は直列",W<480?ax-42:ax+40,W<480?32:44,{color:PL.col("text"),size:11,align:W<480?"right":"left",maxWidth:W<480?ax-50:.35*W-75});
        D.text(ctx, W < 560 ? "V を並列に" : "V は測る抵抗の両端に並列", vx + 41, vy < 119 ? vy+23 : vy-12,
          { color: PL.col("text"), size: 10, maxWidth:right-vx-57 });
        D.text(ctx, "Rᵥ = " + s.Rv + " Ω", rvx, rodY - 36, { color: PL.col("text"), size: 11, align: "center", weight: "700" });
        D.text(ctx, "測る R=" + s.R + " Ω", rx, bot + 24, { color: MC(), size: 11.5, align: "center", weight: "700" });
        for (const row of records) D.disc(ctx, rhGeo.x0 + row.Rv / RV_MAX * rhGeo.span, top + 9, 2.8, { fill: MC() });
      }
      D.arrow(ctx, right - 12, mid - 12, right - 12, mid + 14, { color: PL.col("warn"), width: 2, head: 6 });
      D.text(ctx, "ε = " + PL.fmt(s.E, 1) + " V", left + 26, mid + 4, { size: 11, color: schematic ? ink : PL.col("text"), weight: "700" });
      rI.set(s.I, 3); rU.set(s.U, 2); rNowR.set(s.U / s.I, 2); rN.set(records.length, 0); note.textContent = feedback;
      cv.state = { records, sMain, aScale, ia: needleA.value, iv: needleV.value };
      chart.clear();
      const xmax = Math.max(1.3, ...records.map(p => p.I * 1.15), s.I * 1.15), ymax = Math.max(10, ...records.map(p => p.U * 1.15), s.U * 1.15);
      const g = PL.graph(chart, { x: 42, y: 16, w: chart.W - 58, h: chart.H - 40 }, { x0: 0, x1: xmax, y0: 0, y1: ymax });
      g.frame({ xlabel: "I (A)", ylabel: "電圧 (V)" }); g.grid(5, 5);
      const slope = fittedSlope();
      if (slope != null) g.fn(i => slope * i, { color: MC(), width: 2.1 });
      g.vline(s.I, { color: PL.col("text-dim"), dash: [3, 4], width: 1 });
      g.hline(s.U, { color: PL.col("text-dim"), dash: [3, 4], width: 1 });
      records.forEach(p => g.dot(p.I, p.U, { color: PL.col("accent-2"), glow: PL.col("accent-2") }));
      g.dot(s.I, s.U, { color: PL.col("warn"), glow: PL.col("warn") });
      rFit.set(slope == null ? "測る抵抗" : slope, slope == null ? undefined : 2);
    }
    cv.onResize(() => draw()); chart.onResize(() => draw()); draw();
    return { stop() { clock.stop(); cv.destroy(); chart.destroy(); }, rerender: () => draw() };
  }});

  /* 閉合電路：用伏特計＋安培計、只用安培計、只用伏特計三種方法量內電阻 */
  PL.register("closed-circuit-emf", { build(root) {
    const L = PL.ui.layout(root, { chrome: "quiet" });
    const cv = PL.canvas.create(L.canvasWrap, 0.6, undefined, { minH: 348 });
    let closed = true, method = "va", records = [], feedback = "", guideStep = 0;

    PL.ui.section(L.controls, "電源と負荷");
    const clearForSourceChange = () => { records = []; feedback = "電源の設定を変えたので、前の測定データは消しました。"; draw(); };
    const sE = PL.ui.stepper(L.controls, { label: "起電力 ε", min: 1.5, max: 12, step: 0.5, value: 3, unit: "V", digits: 1, onInput: clearForSourceChange });
    const sr = PL.ui.stepper(L.controls, { label: "内部抵抗 r", min: 0.1, max: 4, step: 0.1, value: 0.5, unit: "Ω", digits: 1, onInput: clearForSourceChange });
    const sR = PL.ui.slider(L.controls, { label: "外部抵抗 R（接点）", min: 0.5, max: 30, step: 0.5, value: 12, unit: "Ω", digits: 1, onInput: () => { feedback = ""; draw(); } });
    PL.ui.section(L.controls, "メーターの設定");
    const sAmRange = PL.ui.select(L.controls, { label: "電流計の測定範囲", value: "0.6", options: [{ value: "0.6", label: "0 - 0.6 A" }, { value: "3", label: "0 - 3 A" }], onChange: () => draw() });
    const sVmRange = PL.ui.select(L.controls, { label: "電圧計の測定範囲", value: "3", options: [{ value: "3", label: "0 - 3 V" }, { value: "15", label: "0 - 15 V" }], onChange: () => draw() });
    const stateNote = PL.ui.note(L.controls, "スイッチを入れたら接点の位置を変えられます。設定ごとに 1 組の測定データとして記録できます。");

    PL.ui.section(L.controls, "測定の操作");
    const methodChips = PL.ui.chipGroup(L.controls, {
      value: method,
      options: [
        { value: "va", label: "電圧計と電流計", color: MC() },
        { value: "ar", label: "電流計と抵抗" },
        { value: "vr", label: "電圧計と抵抗" }
      ],
      onChange: value => { method = value; draw(); }
    });
    const switchRow = PL.ui.buttonRow(L.controls);
    const switchBtn = PL.ui.button(switchRow, "スイッチ S を切る", () => { closed = !closed; draw(); }, { primary: true });
    const actionRow = PL.ui.buttonRow(L.controls);
    const recordBtn = PL.ui.button(actionRow, "測定点を記録", () => {
      const s = circuitState();
      if (!closed || rangeError(s)) return;
      if (records.some(p => Math.abs(p.R - s.R) < 1e-8)) {
        feedback = "この抵抗の値はもう記録しました。外部抵抗を変えてから測ってください。";
        draw();
        return;
      }
      records.push({ R: s.R, I: s.I, U: s.U });
      if (records.length > 10) records.shift();
      feedback = "R=" + PL.fmt(s.R, 1) + " Ω の測定点を記録しました。";
      draw();
    });
    PL.ui.button(actionRow, "消す", () => { records = []; feedback = "測定データを消しました。"; draw(); });
    PL.ui.button(L.controls, "設定をもどす", () => {
      sE.set(3); sr.set(0.5); sR.set(12); closed = true; method = "va"; records = []; feedback = ""; guideStep = 0;
      methodChips.set(method); draw();
    });
    const guideHeader = PL.ui.section(L.controls, "実験の手引き");
    const guideNote = PL.ui.note(L.controls, "");
    const guideRow = PL.ui.buttonRow(L.controls);
    for (const element of [guideHeader,guideNote,guideRow]) element.classList.add("instrument-guide");
    const guidePrev = PL.ui.button(guideRow, "前へ", () => setGuideStep(guideStep - 1));
    const guideNext = PL.ui.button(guideRow, "次へ", () => setGuideStep(guideStep + 1), { primary: true });

    const rI = PL.ui.readout(L.readouts, { label: "電流 I", unit: "A" });
    const rU = PL.ui.readout(L.readouts, { label: "端子電圧 V", unit: "V" });
    const rIr = PL.ui.readout(L.readouts, { label: "内部抵抗の電圧 Ir", unit: "V" });
    const rP = PL.ui.readout(L.readouts, { label: "負荷の電力", unit: "W" });
    const rLoss = PL.ui.readout(L.readouts, { label: "内部で失う電力", unit: "W" });
    const rEta = PL.ui.readout(L.readouts, { label: "効率 η", unit: "%" });
    const rMeter = PL.ui.readout(L.readouts, { label: "メーターの測定範囲の状態", unit: "" });
    const rFit = PL.ui.readout(L.readouts, { label: "測定で求めた ε、r", unit: "" });

    const charts = PL.ui.charts(root);
    const fitChart = PL.ui.chart(charts, { title: "測定データのグラフ", cap: "外部抵抗を変えるたびに 1 点記録します。2 点以上あれば直線が引けて、ε と r が求まります。" });
    const charChart = PL.ui.chart(charts, { title: "端子電圧と電流の関係（V–I グラフ）", cap: "スイッチを切ると V = ε。電流が大きいほど内部抵抗の電圧 Ir が大きく、端子電圧は低くなります。" });

    function circuitState() {
      const E = sE.get(), r = sr.get(), R = sR.get();
      const I = closed ? E / (R + r) : 0;
      const U = E - I * r;
      return { E, r, R, I, U, drop: I * r, loadP: I * I * R, lossP: I * I * r, eta: closed ? R / (R + r) * 100 : 0 };
    }

    function rangeError(s) {
      if (method !== "vr" && s.I > +sAmRange.get() + 1e-8) return "電流計が範囲オーバー";
      if (method !== "ar" && s.U > +sVmRange.get() + 1e-8) return "電圧計が範囲オーバー";
      return "";
    }

    function pointFor(record) {
      if (method === "va") return { x: record.I, y: record.U };
      if (method === "ar") return { x: record.R, y: record.I > 1e-8 ? 1 / record.I : 0 };
      return { x: record.R, y: record.U > 1e-8 ? record.R / record.U : 0 };
    }

    function lineFit(points) {
      if (points.length < 2) return null;
      let sx = 0, sy = 0, sxx = 0, sxy = 0;
      points.forEach(p => { sx += p.x; sy += p.y; sxx += p.x * p.x; sxy += p.x * p.y; });
      const den = points.length * sxx - sx * sx;
      if (Math.abs(den) < 1e-9) return null;
      const m = (points.length * sxy - sx * sy) / den;
      return { m, b: (sy - m * sx) / points.length };
    }

    function inferredParams(fit) {
      if (!fit) return null;
      if (method === "va") return fit.b > 0 && fit.m < 0 ? { E: fit.b, r: -fit.m } : null;
      return fit.m > 0 ? { E: 1 / fit.m, r: fit.b / fit.m } : null;
    }

    function measurementMeta() {
      if (method === "va") return { title: "電圧計と電流計：V–I グラフ（切片 ε、傾き −r）", x: "I (A)", y: "電圧 (V)", eq: p => p.E - p.r * p.x };
      if (method === "ar") return { title: "電流計と抵抗：1/I-R グラフ", x: "R (Ω)", y: "1/I (A⁻¹)", eq: p => (p.x + p.r) / p.E };
      return { title: "電圧計と抵抗：R/U-R グラフ", x: "R (Ω)", y: "R/V (Ω/V)", eq: p => (p.x + p.r) / p.E };
    }

    const GUIDE_STEPS = [
      "起電力、内部抵抗、2 つのメーターの測定範囲を確かめます。はじめの設定のまま測りはじめてもかまいません。",
      "スイッチを入れ、まず R = 12 Ω で 1 組目の端子電圧と電流を記録します。",
      "外部抵抗を R = 24 Ω に大きくして、2 組目のデータを記録します。",
      "外部抵抗を R = 3 Ω に小さくして、3 組目のデータを記録します。",
      "データから求めた ε と r を、上の設定値と比べます。"
    ];

    function setGuideStep(next) {
      guideStep = PL.clamp(next, 0, GUIDE_STEPS.length - 1);
      const guideR = [12, 12, 24, 3, 3][guideStep];
      sR.set(guideR);
      if (guideStep > 0) closed = true;
      if (guideStep === 3 && method !== "vr" && circuitState().I > .6) sAmRange.set("3");
      feedback = "";
      draw();
    }

    function updateGuide() {
      guideNote.textContent = "ステップ " + (guideStep + 1) + "/" + GUIDE_STEPS.length + "：" + GUIDE_STEPS[guideStep];
      guidePrev.disabled = guideStep === 0;
      guideNext.disabled = guideStep === GUIDE_STEPS.length - 1;
    }

    /*
     * 動態：
     *  · 主迴路的亮點是流動的電荷，速率正比於電流 I；開關一斷開，整圈電荷立刻停住（I = 0）。
     *    R 調小時電流變大、亮點加快，同時伏特計讀數下降——內電阻上的電壓 Ir 變大的直接證據。
     *  · 電荷穿過電池盒時也在流動：內電阻 r 就在這段路上，所以 ε = V + Ir。
     *  · 兩個指針式電表有轉動慣量與阻尼：閉合開關或調電阻後，指針晃一下才停在讀數上。
     *  · 閘刀開關合上／拉開有一小段轉動過程。
     */
    let sMain = 0;
    const needleA = PL.motion.follower(0, { omega: 9, zeta: 0.3 });
    const needleV = PL.motion.follower(0, { omega: 9, zeta: 0.3 });
    const blade = PL.motion.follower(0, { omega: 16, zeta: 0.8 });
    const clock = PL.motion.clock(dt => { sMain += Math.min(300, 160 * circuitState().I) * dt; draw(dt); });
    let rhGeo = { x0: 0, span: 1 };
    const rMin = () => Number(sR.el.min), rMax = () => Number(sR.el.max);
    // 把手抓可變電阻的滑片：滑片離左端越遠，接入電路的電阻線越長，R 越大
    const grip = PL.ui.handle(cv, { slider: sR, label: "可変抵抗器の接点（外部抵抗 R）",
      toValue: x => rMin() + (x - rhGeo.x0) / rhGeo.span * (rMax() - rMin()) });

    function drawCircuit(dt) {
      const { ctx, W, H } = cv, s = circuitState();
      cv.clear(); D.bg(cv);
      const AP = PL.apparatus;
      /* 俯視的實驗桌：電池盒、閘刀開關、安培計、可變電阻、伏特計用導線接成閉合電路 */
      AP.circuitBoard(ctx, W, H, false);
      const top = Math.max(81, H * .297), bottom = Math.min(H * .76, H - 76), left = 37, right = W - 38;
      const switchX = left + 58, meterX = W * .43, resistorX = W * .72, sourceX = W * .274;
      const resistorW = Math.min(120, W * 0.2), batteryW = Math.min(96, W * 0.24);
      const red = "rgb(186,54,48)", black = "rgb(40,44,52)", blue = "rgb(52,98,178)";
      const meter = (x, y, value, unit, label, limit, needle) => {
        const over = value > limit + 1e-8;
        // 超出檔位時指針打到底（略超過滿刻度），沒有超出時阻尼擺到讀數
        const f = needle.update(over ? 1.04 : PL.clamp(value / limit, 0, 1), dt, clock.running);
        AP.meter(ctx, x, y, 26, PL.clamp(f, 0, 1.04), label, { max: limit });
        // 窄螢幕把電壓與檔位靠近表面，讓開右側黑色回路。
        const right = unit === "V", narrow = W < 520, short = !right && bottom - top < 113;
        const offset = right ? (narrow ? 36 : 41) : 0, dy = right ? -53 : short ? -103 : 0, align = right ? "left" : "center";
        D.text(ctx, over ? "範囲オーバー！" : PL.fmt(value, 2) + " " + unit, x + offset, y + 51 + dy, { color: over ? PL.col("danger") : PL.col("text"), size: 11, align, weight: "700" });
        D.text(ctx, (narrow ? "0–" : "範囲 0–") + PL.fmt(limit, 1) + " " + unit, x + offset, y + 68 + dy, { color: PL.col("text-dim"), size: 9, align });
      };
      // 上排：開關 → 安培計 → 變阻器
      const open01 = PL.clamp(blade.update(closed ? 0 : 1, dt, clock.running), 0, 1.05);
      // 開關底座兩端接線柱（與 AP.knifeSwitch 幾何一致）；開關本體等電荷畫完再蓋上，斷開時刀口下不會有懸空的亮點
      const sw = { left: { x: switchX - 32 + 7, y: top + 10 - 2 }, right: { x: switchX + 32 - 7, y: top + 10 - 2 } };
      const rh = AP.rheostat(ctx, resistorX, top + 16, resistorW, PL.clamp((s.R - rMin()) / Math.max(1e-9, rMax() - rMin()), 0, 1));
      rhGeo = { x0: rh.posts.rodL.x, span: rh.posts.rodR.x - rh.posts.rodL.x };
      // 標籤抬高到滑片把手之上，免得被把手蓋住
      D.text(ctx, (W < 520 ? "R = " : "可変抵抗器 R = ") + PL.fmt(s.R, 1) + " Ω", resistorX, top - 48, { color: PL.col("text"), size: 10.5, align: "center", weight: "700" });
      // 下排：電池盒（內阻 r）與伏特計
      const bh = 44;
      const vmX = W * .62, vmY = bottom - 4;
      // 導線（主迴路紅線，伏特計並聯在電池兩端用藍線）
      const jackY = top + 8 + 26 * 1.12 + 4;
      const pos = { x: sourceX - batteryW / 2 - 1, y: bottom }, neg = { x: sourceX + batteryW / 2 + 1, y: bottom };
      const bridge = method === "vr", bypassV = method === "ar";
      const inlet = { x: meterX - 18.72, y: jackY }, outlet = { x: meterX + 18.72, y: jackY };
      const leg = (points, color) => {
        AP.cable(ctx, points, color, 2.7, 0);
        if (closed) AP.flowDots(ctx, points, sMain, 1, { r: 2.5, gap: 21, color: "#ffdf6a" });
      };
      leg([pos, { x: left, y: bottom }, { x: left, y: sw.left.y }, sw.left], red);
      if (bridge) leg([sw.right, rh.posts.tubeL], red);
      else {
        leg([sw.right, inlet], red);
        leg([outlet, rh.posts.tubeL], red);
      }
      if (closed) AP.flowDots(ctx, [rh.posts.tubeL, {x:rh.posts.tubeL.x,y:top}, {x:rh.slider.x,y:top}, rh.slider], sMain, 1, {gap:21, r:2.3});
      // 主回路經變阻器回負端。電壓表兩筆獨立跨接到電源的正、負端。
      const elbow = { x: right, y: bottom };
      leg([rh.slider, { x: right, y: rh.slider.y }, elbow, { x: right, y: bottom + 51 },
        { x: neg.x + 12, y: bottom + 51 }, { x: neg.x + 12, y: bottom }, neg], black);
      AP.battery(ctx, sourceX - batteryW / 2, bottom - bh / 2, batteryW, bh);
      if (!bypassV) {
        const y = vmY + 26 * 1.12 + 4;
        AP.cable(ctx, [pos, { x: pos.x - 10, y: bottom }, { x: pos.x - 10, y: bottom + 55 },
          { x: neg.x + 16, y: bottom + 55 }, { x: neg.x + 30, y: y }, { x: vmX - 18.72, y }], blue, 2.2, 0);
        AP.cable(ctx, [neg, { x: neg.x, y: bottom - 15 }, { x: vmX - 40, y: bottom - 15 },
          { x: vmX - 40, y: y + 10 }, { x: vmX + 18.72, y: y + 10 }, { x: vmX + 18.72, y }], "#647a97", 2.2, 0);
      }
      // 最後再標註電動勢與內阻，避免手機上的兩條表線蓋住數字首尾。
      const cellLabel=W<520?"ε "+PL.fmt(s.E,1)+" V · r "+PL.fmt(s.r,1)+" Ω":"ε = "+PL.fmt(s.E,1)+" V　r = "+PL.fmt(s.r,1)+" Ω";
      D.text(ctx,cellLabel,sourceX,bottom+bh/2+18,{color:PL.col("text"),size:11,align:"center",weight:"700",maxWidth:batteryW+17});
      AP.knifeSwitch(ctx, switchX, top + 10, 64, open01);
      D.text(ctx, closed ? "S オン" : "S オフ", switchX, top + 30, { color: PL.col("text"), size: 10, align: "center", weight: "700" });
      if (!bridge) meter(meterX, top + 8, s.I, "A", "A", +sAmRange.get(), needleA);
      if (!bypassV) meter(vmX, vmY, s.U, "V", "V", +sVmRange.get(), needleV);
      grip.place(rh.slider.x, rh.slider.y - 6);
      if (closed) D.arrow(ctx, right + 11, top + 16, right + 11, top + 51, { color: PL.col("warn"), width: 1.8, label: "I", lx: -7 });
      // One shared ruler shows how much emf remains at the terminals.
      // The split is useful on a phone too, where the old drawing hid it.
      if(H>=315){
        const narrow=W<540,posX=W*(narrow ? .709:.757),full=W*(narrow ? .318:.237);
        const at=posX-full/2,y=(top+bottom)/2-(narrow?7:14);
        D.rect(ctx,at,y,full,9,{fill:"#b95535",r:3});
        D.rect(ctx,at,y,full*PL.clamp(s.U/s.E,0,1),9,{fill:"#296ba9",r:3});
        const desc=narrow?PL.fmt(s.U,2)+" V + "+PL.fmt(s.drop,2)+" V":"V + Ir = "+PL.fmt(s.U,2)+" V + "+PL.fmt(s.drop,2)+" V";
        D.text(ctx,desc,posX,y-8,{color:PL.col("text"),size:11.5,align:"center",maxWidth:full+12,weight:"650"});
      }
      const titleX = W < 520 ? W * .36 : bottom - top < 113 ? W * .22 : W / 2;
      D.text(ctx, closed ? "閉回路：ε = V + Ir" : "スイッチが切れている：I = 0、V = ε", titleX, 24, { color: PL.col("text"), size: 12, align: "center", weight: "700" });
    }

    function drawFitChart(s) {
      const meta = measurementMeta(), pts = records.map(pointFor), now = pointFor(s);
      const all = pts.concat([now]);
      const x1 = Math.max(1, ...all.map(p => p.x)) * 1.18;
      const y1 = Math.max(1, ...all.map(p => p.y), method === "va" ? s.E : 0) * 1.18;
      fitChart.clear(); D.bg(fitChart);
      const g = PL.graph(fitChart, { x: 38, y: 24, w: fitChart.W - 52, h: fitChart.H - 42 }, { x0: 0, x1, y0: 0, y1 });
      g.frame({ title: fitChart.W < 420 ? meta.title.split("：").pop() : meta.title, xlabel: meta.x, ylabel: meta.y }); g.grid(5, 4);      // 窄的時候只留圖名，讓「已記錄 n 點」有位置
      const fit = lineFit(pts);
      if (fit) g.fn(x => fit.m * x + fit.b, { color: MC(), width: 2.2 });
      pts.forEach(p => g.dot(p.x, p.y, { color: PL.col("accent-2"), glow: PL.col("accent-2") }));
      if (closed && !rangeError(s)) g.dot(now.x, now.y, { color: PL.col("warn"), glow: PL.col("warn"), r: 4.5 });
      D.text(fitChart.ctx, "記録 " + records.length + " 点", fitChart.W - 8, 14, { color: PL.col("text-faint"), size: 10, align: "right" });
    }

    function drawCharacteristic(s) {
      const maxI = s.E / s.r;
      charChart.clear(); D.bg(charChart);
      const g = PL.graph(charChart, { x: 38, y: 24, w: charChart.W - 52, h: charChart.H - 42 }, { x0: 0, x1: maxI, y0: 0, y1: Math.max(1, s.E * 1.12) });
      g.frame({ title: "V–I グラフ：開いた回路で V = ε、傾き = −r", xlabel: "I (A)", ylabel: "電圧 (V)" }); g.grid(5, 4);
      g.fn(i => Math.max(0, s.E - i * s.r), { color: "#5aa2ff", width: 2.3 });
      g.dot(0, s.E, { color: PL.col("accent-2"), glow: PL.col("accent-2") });
      if (closed) g.dot(s.I, s.U, { color: PL.col("warn"), glow: PL.col("warn"), r: 4.5 });
      D.text(charChart.ctx, "短絡電流 Iₛ=" + PL.fmt(s.E / s.r, 2) + " A", charChart.W - 8, 14, { color: PL.col("text-faint"), size: 10, align: "right" });
    }

    function draw(dt) {
      const s = circuitState(), fit = inferredParams(lineFit(records.map(pointFor)));
      const over = rangeError(s);
      switchBtn.textContent = closed ? "スイッチ S を切る" : "スイッチ S を入れる";
      recordBtn.disabled = !closed || !!over;
      const defaultNote = closed
        ? "いま記録できるのは " + (records.length + 1) + " 組目のデータです。R を変えてから記録すると、" + ({ va: "電圧計と電流計", ar: "電流計と抵抗", vr: "電圧計と抵抗" }[method]) + "。"
        : "スイッチが切れているので電流は 0 です。入れてから記録すると有効な測定点になります。";
      stateNote.textContent = closed && over ? over + "。測定レンジか負荷を変えてから記録してください。" : feedback || defaultNote;
      updateGuide(); drawCircuit(dt); drawFitChart(s); drawCharacteristic(s);
      rI.set(s.I, 3); rU.set(s.U, 3); rIr.set(s.drop, 3); rP.set(s.loadP, 3); rLoss.set(s.lossP, 3); rEta.set(s.eta, 1);
      cv.state = { records, sMain, ia: needleA.value, iv: needleV.value, blade: blade.value, closed };
      rMeter.set(over || "測定範囲内");
      rFit.set(fit ? "ε=" + PL.fmt(fit.E, 2) + " V；r=" + PL.fmt(fit.r, 2) + " Ω" : "違う設定で少なくとも 2 点記録する");
    }

    cv.onResize(() => draw()); fitChart.onResize(() => draw()); charChart.onResize(() => draw()); draw();
    return {
      // 開關不在滑桿清單中。選定負載演示時要接通，否則會沿用上一次的斷路狀態。
      teacherFrame() { closed = true; sMain = 0; draw(); },
      stop() { clock.stop(); cv.destroy(); fitChart.destroy(); charChart.destroy(); }, rerender: () => draw()
    };
  }});

  /* 電阻串並聯
   *
   * 改版原因：原本三根滑桿（R₁、R₂、V）拉到底，畫面上只有方塊裡的數字會變，
   * 電路圖本身完全靜止——學生看到的是一張標了數字的插圖，不是實驗。
   *
   * 這一版讓電路圖自己說話：
   *   · 電阻方塊的長度正比於電阻值，串聯時「兩塊加起來」就是等效電阻
   *   · 導線上有會跑的電流點，密度與速度正比於該段的電流
   *     → 串聯時兩顆電阻的電流點速度一樣（電流處處相同）
   *     → 並聯時電阻小的那條跑得快（電流大）
   *   · 電池的高度正比於電壓
   *   · 每顆電阻上標出它自己分到的電壓，串聯時可以直接看到分壓
   */
  PL.register("resistors", { build(root) {
    const L = PL.ui.layout(root, { controls: "bottom", chrome: "quiet" });
    const cv = PL.canvas.create(L.canvasWrap, 0.56, undefined, { minH: 392 });
    let flow = 0;
    const sCfg = PL.ui.select(L.controls, { label: "つなぎ方", value: "series", mode: true, options: [{ value: "series", label: "直列" }, { value: "parallel", label: "並列" }], onChange: draw });
    const sR1 = PL.ui.slider(L.controls, { label: "抵抗 R₁", min: 1, max: 20, step: 1, value: 6, unit: "Ω", digits: 0, onInput: draw });
    const sR2 = PL.ui.slider(L.controls, { label: "抵抗 R₂", min: 1, max: 20, step: 1, value: 3, unit: "Ω", digits: 0, onInput: draw });
    const sV = PL.ui.slider(L.controls, { label: "電圧 V", min: 1, max: 24, step: 1, value: 12, unit: "V", digits: 0, onInput: draw });
    const rReq = PL.ui.readout(L.readouts, { label: "合成抵抗", unit: "Ω" });
    const rItot = PL.ui.readout(L.readouts, { label: "全体の電流", unit: "A" });
    const rBranch = PL.ui.readout(L.readouts, { label: "枝の電流", unit: "A" });
    /* 電阻方塊：長度正比於電阻值，因此「哪一顆比較大」用看的就知道 */
    function resBox(ctx, x, y, r, lab, volts, amps, side) {
      const w = 26 + r * 3.4;                     // 1Ω→29px、20Ω→94px
      // 每單位長度同一種線繞、同一種線徑，拉長時線圈數也增加。
      PL.apparatus.resistorBox(ctx, x + w / 2, y, w, null, false);
      for (let dx = 6; dx < w - 5; dx += 3.5) D.line(ctx, x + dx, y - 5.5, x + dx + 1, y + 5.5, "#ad6131", 1.5);
      const tx = side ? cv.W / 2 + side * Math.min(88, cv.W * .207) : cv.W / 2;
      const ty=side?y-30:y+34;
      D.text(ctx, lab + " = " + r + " Ω", tx, y-(side?49:24), { color: MC(), size: 11, align: "center", weight: "700" });
      D.text(ctx, PL.fmt(volts, 2) + " V ／ " + PL.fmt(amps, 2) + " A", tx, ty, { color: PL.col("text"), size: 10.5, align: "center" });
      return w;
    }

    function currentDots(ctx, x0, y0, x1, y1, amps) {
      PL.apparatus.flowDots(ctx, [{ x: x0, y: y0 }, { x: x1, y: y1 }], flow, 44 * Math.sqrt(amps),
        { r: 2.45, gap: Math.max(15, 32 - amps * 2), color: PL.theme.isLight() ? "#ffba2e" : "#ffdf84" });
    }

    /* 導線畫成有厚度、帶陰影與高光的實物線，取代原本的示意細線 */
    const WIRECOLOR = "rgb(186,54,48)";
    function WIRELINE(ctx, ax, ay, bx, by, color, w) {
      PL.apparatus.wire(ctx, [{ x: ax, y: ay }, { x: bx, y: by }], color === WIRECOLOR ? WIRECOLOR : color, (w || 2) + 1.2);
    }

    /*
     * 電阻長度 ∝ 阻值，所以抓電阻右端左右拉＝換一顆更大／更小的電阻；電池高度 ∝ 電壓，抓電池頂端上下拉。
     * 兩顆電阻置中排列，toValue 依目前接法把「右端位置」反算回寬度 w = 26 + 3.4R。
     */
    let rg = null;
    const wOf = r => 26 + r * 3.4, rOf = w => (w - 26) / 3.4;
    const endW = (x, wo, sgn) => rg.series ? 2 * x - rg.W + sgn * (wo + 30) : x <= rg.W / 2 + wo / 2 ? x - rg.W / 2 + wo / 2 : 2 * (x - rg.W / 2);
    const gR1 = PL.ui.handle(cv, { slider: sR1, label: "R₁ の右端（左右に引いて抵抗を変える）", toValue: x => rOf(endW(x, wOf(sR2.get()), 1)) });
    const gR2 = PL.ui.handle(cv, { slider: sR2, label: "R₂ の右端（左右に引いて抵抗を変える）", toValue: x => rOf(endW(x, wOf(sR1.get()), -1)) });
    const gV = PL.ui.handle(cv, { slider: sV, vertical:true, label: "電池（上の端を上下に引いて電圧を変える）", toValue: (x, y) => (2 * (rg.mid - y) - 30) / 1.2 });
    function draw() {
      const { ctx, W, H } = cv; cv.clear(); D.bg(cv);
      const AP = PL.apparatus;
      const R1 = sR1.get(), R2 = sR2.get(), V = sV.get(), series = sCfg.get() === "series";
      const Req = series ? R1 + R2 : R1 * R2 / (R1 + R2), Itot = V / Req;
      AP.circuitBoard(ctx, W, H, false);
      /* 接上數位電表：伏特計並聯在電阻兩端、安培計串在主線上——課本量測串並聯的做法 */
      const x0=W<450?38:52,x1=W-45,top=Math.round(H*(series ? .33 : .31)),cy=Math.round(H*.857);
      const tight = W < 540 || H < 337, MW = tight ? 66 : 76, MH = tight ? 80 : 92, off = tight ? 56 : 88, black = "#2e3747";   // 手機上電表小一號，三顆才排得下
      const meterAt = (cx, y, val, unit) => AP.multimeter(ctx, cx - MW / 2, y, MW, MH, PL.fmt(val, val >= 10 ? 1 : 2), { unit });
      const bh = 30 + V * 1.2, mid = (top + cy - MH + 5) / 2, by = mid - bh / 2;
      WIRELINE(ctx, x0, top, x0, by - 1, WIRECOLOR, 2);
      WIRELINE(ctx, x0, mid + bh / 2 + 1, x0, cy, black, 2);
      ctx.save(); ctx.translate(x0, mid); ctx.rotate(Math.PI / 2);
      AP.battery(ctx, -bh / 2, -17, bh, 34); ctx.restore();
      rg = { W, series, mid }; gV.place(x0, by);
      D.text(ctx,V+" V",x0-12,top-10,{color:PL.col("text"),size:12,weight:"700"});
      // 主線上的安培計（坐在下方導線上，兩個接孔就是導線的斷點）
      // 窄畫面讓開左邊那顆伏特計（串聯時它在中線左邊 off px）
      const amX = Math.max(x0+MW/2+6, Math.round(series ? Math.min(W * 0.26, W / 2 - off - MW - 17) : W * 0.227)), amY = cy - MH + 14;
      WIRELINE(ctx, x1, top, x1, cy, black, 2); currentDots(ctx, x1, top, x1, cy, Itot);
      D.arrow(ctx, x1 + 11, mid - 12, x1 + 11, mid + 14, { color: PL.col("warn"), width: 2, head: 7 });
      D.text(ctx, "I", x1 + 17, mid + 5, { color: PL.col("warn"), size: 11 });
      const aj = meterAt(amX, amY, Itot, "A");
      for (const [x, side, pin] of [[x0, -1, aj.black], [x1, 1, aj.red]]) {
        const u = amX + side * (MW / 2 + 6);
        const lead = [{ x, y: cy }, { x: u, y: cy }, { x: u, y: cy + 18 }, { x: pin.x, y: cy + 18 }, pin];
        AP.cable(ctx, lead, black, 2.4, 0);
        currentDots(ctx, side > 0 ? x : u, cy, side > 0 ? u : x, cy, Itot);
      }
      D.text(ctx, "電流計（直列）", amX, amY + MH + 20, { color: PL.col("text-dim"), size: 10, align: "center" });
      // 紅筆量高電位、黑筆量低電位。兩條測試線分別走表殼外側，接回正確插孔。
      const voltmeter = (x, y, v, a, b, Y) => {
        const jack = meterAt(x, y, v, "V");
        for (const [u, side, j, col] of [[a, -1, jack.red, "#bf4a40"], [b, 1, jack.black, "#445370"]]) {
          const outer = x + side * (MW / 2 + 5), low = y + MH + (side < 0 ? 14 : 6);
          AP.cable(ctx, [{ x: u, y: Y }, { x: u, y: y - (side < 0 ? 16 : 10) }, { x: outer, y: y - (side < 0 ? 16 : 10) },
            { x: outer, y: low }, { x: j.x, y: low }, j], col, 2, 0);
        }
      };
      if (series) {
        // 串聯：兩顆電阻首尾相接，電流處處相同；兩顆伏特計各量一顆電阻的電壓
        const w1 = 26 + R1 * 3.4, w2 = 26 + R2 * 3.4, startX = (W - (w1 + w2 + 30)) / 2;
        WIRELINE(ctx, x0, top, startX, top, WIRECOLOR, 2); currentDots(ctx, x0, top, startX, top, Itot);
        resBox(ctx, startX, top, R1, "R₁", Itot * R1, Itot, -1);
        WIRELINE(ctx, startX + w1, top, startX + w1 + 30, top, WIRECOLOR, 2); currentDots(ctx, startX + w1, top, startX + w1 + 30, top, Itot);
        resBox(ctx, startX + w1 + 30, top, R2, "R₂", Itot * R2, Itot, 1);
        WIRELINE(ctx, startX + w1 + 30 + w2, top, x1, top, WIRECOLOR, 2); currentDots(ctx, startX + w1 + 30 + w2, top, x1, top, Itot);
        // Route both voltage leads clear of the current meter. The
        // battery return now actually enters its black jack from the left.
        const vy=top+41,shift=Math.max(0,amX+MW+13-(W/2-off));
        [[W/2-off+shift,startX,startX+w1,Itot*R1],[W/2+off+shift,startX+w1+30,startX+w1+30+w2,Itot*R2]].forEach(m => {
          voltmeter(m[0], vy, m[3], m[1], m[2], top);
        });
        gR1.place(startX + w1, top); gR2.place(startX + w1 + 30 + w2, top);
        rBranch.set(Itot, 2);
        PL.ui.caption(cv, "直列：2 つの抵抗で電流の点の速さがまったく同じなので、電流はどこも同じです。電圧は抵抗の比で分かれ、2 つの電圧計の読みをたすと電池の電圧になります。");
      } else {
        // 並聯：兩條支路電壓相同；電阻小的那條電流點跑得明顯比較快
        const i1 = V / R1, i2 = V / R2, w1 = 26 + R1 * 3.4, w2 = 26 + R2 * 3.4;
        const bx = W / 2 - Math.max(w1, w2) / 2, jx = bx - 34, jx2 = bx + Math.max(w1, w2) + 34, yA=top-38,yB=top+41;
        WIRELINE(ctx, x0, top, jx, top, WIRECOLOR, 2); currentDots(ctx, x0, top, jx, top, Itot);
        [[yA, R1, "R₁", i1, w1], [yB, R2, "R₂", i2, w2]].forEach(([yy, rr, lab, ii, ww]) => {
          WIRELINE(ctx, jx, top, jx, yy, WIRECOLOR, 2); WIRELINE(ctx, jx, yy, bx, yy, WIRECOLOR, 2); currentDots(ctx, jx, yy, bx, yy, ii);
          resBox(ctx, bx, yy, rr, lab, V, ii);
          WIRELINE(ctx, bx + ww, yy, jx2, yy, WIRECOLOR, 2); currentDots(ctx, bx + ww, yy, jx2, yy, ii);
          WIRELINE(ctx, jx2, yy, jx2, top, black, 2);
          currentDots(ctx, jx, top, jx, yy, ii); currentDots(ctx, jx2, yy, jx2, top, ii);
        });
        WIRELINE(ctx, jx2, top, x1, top, WIRECOLOR, 2); currentDots(ctx, jx2, top, x1, top, Itot);
        const vy=yB+55;
        voltmeter(W / 2, vy, V, jx, jx2, yB);
        D.text(ctx, "電圧計（並列）", W / 2 + MW / 2 + 14, vy + 25, { color:PL.col("text-dim"), size:11,maxWidth:W/2-MW/2-72 });
        for (const x of [jx, jx2]) AP.brassDisc(ctx, x, top, 4);
        gR1.place(bx + w1, yA); gR2.place(bx + w2, yB);
        rBranch.set(i1, 2);
        PL.ui.caption(cv, "並列：2 つの枝の電圧は同じですが、抵抗が小さいほうの電流の点ははっきり速く動きます。R₁ を最小、R₂ を最大にすると、速さの違いがいちばんよくわかります。");
      }
      D.text(ctx, "合成抵抗 " + PL.fmt(Req, 2) + " Ω　全体の電流 " + PL.fmt(Itot, 2) + " A", 26, 29, { color: PL.col("text-dim"), size: 11 });
      D.text(ctx, series ? "V = V₁ + V₂" : "I = I₁ + I₂", W - 26, 29, { align: "right", color: PL.col("text"), size: 12, weight: "700" });
      rReq.set(Req, 2); rItot.set(Itot, 2);
      cv.state = { flow };
    }
    const anim = PL.loop(dt => { if (dt) flow += dt; draw(); }, 40);
    cv.onResize(draw); draw(); anim.start();
    return { stop() { anim.stop(); cv.destroy(); }, rerender: draw };
  }});

  /* 電容器充放電 —— 木板上接好的 RC 電路
   *
   * 舊版幾乎整個畫面都是圖表，電容器只是左上角一個小圖示，
   * 而且極板間距會隨電壓改變——真正的電容器極板是固定的，會變的是板上的電荷。
   * 現在上半部是一塊接好的電路板：電池、單刀雙擲開關（充電／放電）、電阻、
   * 中心零點的安培計（放電時指針往反方向偏）、平行板電容器與跨在兩端的伏特計。
   * 板上的 + / − 電荷隨 Q = CV 增減，極板面積隨 C 變大（C ∝ A）；下半部保留 V–t 與 I–t 圖。
   */
  PL.register("capacitor", { build(root) {
    const L = PL.ui.layout(root, { chrome: "quiet" });
    const cv = PL.canvas.create(L.canvasWrap, 0.66, 780, {minH:399,minAspect:.51});
    let t = 0, mode = "charge", flow = 0;
    const sR = PL.ui.slider(L.controls, { label: "抵抗 R", min: 1, max: 10, step: 0.5, value: 4, unit: "kΩ", digits: 1, onInput: () => { t = 0; draw(); } });
    const sC = PL.ui.slider(L.controls, { label: "電気容量 C", min: 20, max: 200, step: 10, value: 100, unit: "μF", digits: 0, onInput: () => { t = 0; draw(); } });
    const row = PL.ui.buttonRow(L.controls);
    PL.ui.button(row, "充電", () => { mode = "charge"; t = 0; anim.start(); }, { primary: true });
    PL.ui.button(row, "放電", () => { mode = "discharge"; t = 0; anim.start(); });
    const rTau = PL.ui.readout(L.readouts, { label: "時定数 τ=RC", unit: "s" });
    const rV = PL.ui.readout(L.readouts, { label: "コンデンサーの電圧", unit: "×V₀" });
    const rI = PL.ui.readout(L.readouts, { label: "電流 I", unit: "×V₀/R" });
    /*
     * 單刀雙擲開關的閘刀：扳向「充電」或「放電」接點，等同按下對應的按鈕（從 t = 0 重新開始）。
     * 極板右緣左右拉：極板面積 ∝ C。
     */
    let cg = null;
    const gSw = PL.ui.handle(cv, { label: "ナイフスイッチ（充電／放電に切りかえる）",
      onDrag: (x, y) => {
        if (!cg) return;
        const m = Math.hypot(x - cg.C.x, y - cg.C.y) < Math.hypot(x - cg.D.x, y - cg.D.y) ? "charge" : "discharge";
        if (m !== mode) { mode = m; t = 0; anim.start(); draw(); }
      } });
    const gC = PL.ui.handle(cv, { slider: sC, label: "コンデンサーの極板（左右に引いて面積 C を変える）", toValue: x => (2 * (x - cg.xR) / cg.s - 44) / 66 * 200 });
    // 指針式電表：bipolar 為中心零點（−1..1），否則 0..1
    function gauge(ctx, cx, cy, r, val, label, bipolar) {
      const AP = PL.apparatus, w = r * 2.3, h = r * 1.9, x = cx - w / 2, y = cy - h / 2;
      AP.contactShadow(ctx, cx, y + h + 3, w * 0.6);
      AP.rrPath(ctx, x, y, w, h, 6); ctx.fillStyle = "rgb(60,66,78)"; ctx.fill(); ctx.strokeStyle = "rgba(0,0,0,0.55)"; ctx.lineWidth = 1; ctx.stroke();
      PL.theme.note(ctx, "rgb(60,66,78)", x, y, w, h);
      const fx = x + 5, fy = y + 5, fw = w - 10, fh = h * 0.64;
      AP.rrPath(ctx, fx, fy, fw, fh, 3); ctx.fillStyle = "rgb(247,243,232)"; ctx.fill();
      PL.theme.note(ctx, "rgb(247,243,232)", fx, fy, fw, fh);
      const pcx = cx, pcy = fy + fh * 0.95, R = fh * 0.84, span = 0.62;
      ctx.save(); ctx.strokeStyle = "rgba(40,44,52,0.85)"; ctx.lineWidth = 1; ctx.beginPath();
      for (let i = 0; i <= 10; i++) {
        const a = -Math.PI / 2 + (i / 5 - 1) * span, r0 = i % 5 === 0 ? R * 0.7 : R * 0.82;
        ctx.moveTo(pcx + Math.cos(a) * r0, pcy + Math.sin(a) * r0); ctx.lineTo(pcx + Math.cos(a) * R * 0.95, pcy + Math.sin(a) * R * 0.95);
      }
      ctx.stroke(); ctx.restore();
      // 手機上錶面太小，三個數字會疊成一團：只留指針和單位
      if (R >= 33) (bipolar ? ["−", "0", "+"] : ["0", "0.5", "1"]).forEach((tx, i) => {
        const a = -Math.PI / 2 + (i - 1) * span;
        D.text(ctx, tx, pcx + Math.cos(a) * R * 0.52, pcy + Math.sin(a) * R * 0.52 + 3, { color: "#33363c", size: 8.5, align: "center", weight: "700" });
      });
      const f = bipolar ? PL.clamp(val, -1, 1) : PL.clamp(val, 0, 1) * 2 - 1, a = -Math.PI / 2 + f * span;
      ctx.save(); ctx.strokeStyle = "rgb(198,56,46)"; ctx.lineWidth = 1.8; ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(pcx, pcy); ctx.lineTo(pcx + Math.cos(a) * R * 0.92, pcy + Math.sin(a) * R * 0.92); ctx.stroke(); ctx.restore();
      AP.brassDisc(ctx, pcx, pcy, 2.6);
      D.text(ctx, label, cx, y + h - 5, { color: "#e8ecf2", size: 10.5, align: "center", weight: "800" });
      const tl = { x: x + 8, y: y + h - 8 }, tr = { x: x + w - 8, y: y + h - 8 };
      [[tl, "rgb(196,62,52)"], [tr, "rgb(34,38,46)"]].forEach(q => { ctx.fillStyle = q[1]; ctx.beginPath(); ctx.arc(q[0].x, q[0].y, 4, 0, TAU); ctx.fill(); AP.brassDisc(ctx, q[0].x, q[0].y, 1.8); });
      return { l: tl, r: tr };
    }
    function draw() {
      const { ctx, W, H } = cv; cv.clear(); D.bg(cv);
      const AP=PL.apparatus,s=PL.clamp(W/800,.6,Math.min(1.2,H/402));
      const tau = sR.get() * sC.get() / 1000, charging = mode === "charge";
      const e = Math.exp(-t / tau), V = charging ? 1 - e : e, I = charging ? e : -e;
      const sh=Math.round(H*.51);
      /* 上半部：俯視的電路板 */
      AP.circuitBoard(ctx, W, sh, false);
      ctx.fillStyle = "rgba(0,0,0,0.18)"; ctx.fillRect(0, sh, W, 3);
      const xL = 44 * s, xS = 170 * s, xR = W - 170 * s, xJ = 250 * s, yT=Math.max(54,51*s),yB=sh-Math.max(35,40*s),yM=yB-Math.max(30,38*s);
      const yC = (yT + yB) / 2, gap=Math.max(49,42*s), pw = (44 + sC.get() / 200 * 66) * s, xA = xR - 116 * s, xRes = (xS + xA) / 2;
      const travel=Math.max(42,39*s),gaugeR=Math.max(20,26*s);
      const Cc={x:xS-50*s,y:yT},Dc={x:xS-36*s,y:yT+travel},P={x:xS,y:yT};
      const bx = xL + 64 * s, bw = 64 * s, bplus = { x: bx - 1, y: yB }, bminus = { x: bx + bw + 1, y: yB };
      const red = "rgb(186,54,48)", blk = "rgb(40,44,52)";
      const topPlate = { x: xR, y: yC - gap / 2 - 8 * s }, botPlate = { x: xR, y: yC + gap / 2 + 8 * s };
      // 導線（先畫，元件蓋在上面）
      const wBat = [bplus, { x: xL, y: yB }, { x: xL, y: yT }, Cc];
      const halfA=gaugeR*1.15-8,jackY=yT+6*s+gaugeR*.95-8;
      const wTop = [P, { x: xA - 39 * s, y: yT }, { x: xA - 39 * s, y: jackY }, { x: xA - halfA, y: jackY }];
      const wToC = [{ x: xA + halfA, y: jackY }, { x: xA + 39 * s, y: jackY }, { x: xA + 39 * s, y: yT }, { x: xR, y: yT }, topPlate];
      const wBot = [botPlate, { x: xR, y: yB }, bminus];
      const wDis = [Dc, { x: Dc.x, y: yM }, { x: xJ, y: yM }, { x: xJ, y: yB }];
      AP.cable(ctx, wBat, red, 2.6, 2); AP.cable(ctx, wTop, red, 2.6, 0);
      AP.cable(ctx, wToC, red, 2.6, 0);
      AP.cable(ctx, wBot, blk, 2.6, 2); AP.cable(ctx, wDis, "rgb(58,98,170)", 2.6, 2);
      // 電流流動（亮點沿著目前那個迴路跑，越跑越慢）
      if (Math.abs(I) > 0.02) {
        const o = { r: 2 * s, gap: 20 * s, color: "rgba(255,226,120," + PL.fmt(0.35 + 0.6 * Math.abs(I), 2) + ")" };
        if (charging) { AP.flowDots(ctx, wBat, flow, 1, o); AP.flowDots(ctx, wTop, flow, 1, o); AP.flowDots(ctx, wToC, flow, 1, o); AP.flowDots(ctx, wBot, flow, 1, o); }
        else {
          AP.flowDots(ctx, wToC, flow, -1, o); AP.flowDots(ctx, wTop, flow, -1, o);
          AP.flowDots(ctx, [Dc, { x: Dc.x, y: yM }, { x: xJ, y: yM }, { x: xJ, y: yB }, { x: xR, y: yB }, botPlate], flow, 1, o);
        }
      }
      // 電池組
      AP.brassDisc(ctx, xJ, yB, 3.2);
      AP.battery(ctx, bx, yB - 22 * s, bw, 44 * s);
      // 單刀雙擲開關（俯視）：電木底座、三個黃銅接點、閘刀倒向充電或放電
      AP.rrPath(ctx,xS-64*s,yT-16*s,80*s,travel+32*s,6); ctx.fillStyle = "rgb(72,60,54)"; ctx.fill();
      ctx.strokeStyle = "rgba(0,0,0,0.5)"; ctx.lineWidth = 1; ctx.stroke();
      PL.theme.note(ctx,"rgb(72,60,54)",xS-64*s,yT-16*s,80*s,travel+32*s);
      [P, Cc, Dc].forEach(q => AP.brassDisc(ctx, q.x, q.y, 5 * s));
      const tip = charging ? Cc : Dc;
      cg = { C: Cc, D: Dc, xR, s }; gSw.place(P.x + (tip.x - P.x) * 1.1, P.y + (tip.y - P.y) * 1.1); gC.place(xR + pw / 2, topPlate.y);
      ctx.save(); ctx.lineCap = "round";
      ctx.strokeStyle = "rgb(216,180,106)"; ctx.lineWidth = 5 * s; ctx.beginPath(); ctx.moveTo(P.x, P.y); ctx.lineTo(tip.x, tip.y); ctx.stroke();
      ctx.strokeStyle = "rgb(34,30,28)"; ctx.lineWidth = 8 * s; ctx.beginPath();
      ctx.moveTo(P.x + (tip.x - P.x) * 0.92, P.y + (tip.y - P.y) * 0.92); ctx.lineTo(P.x + (tip.x - P.x) * 1.22, P.y + (tip.y - P.y) * 1.22); ctx.stroke();
      ctx.restore();
      const on=PL.col("accent"),off=PL.col("text-dim");
      D.text(ctx,"充電",Cc.x,yT-29,{color:charging?on:off,size:12,align:"center",weight:"700"});
      D.text(ctx,"放電",xS+15*s,Dc.y+5,{color:charging?off:on,size:11,weight:"700"});
      AP.resistorBox(ctx, xRes, yT, 100 * s, null, false);
      D.text(ctx, "R = " + PL.fmt(sR.get(), 1) + " kΩ", xRes,yT-28, { color: PL.col("text"), size: 10.5, align: "center", weight: "700" });
      if (Math.abs(I) > .003) {
        const d = Math.sign(I) * 30 * s;
        D.arrow(ctx, xRes - d, yT + 20, xRes + d, yT + 20, { color: PL.col("warn"), width: 1.9, head: 7 });
        D.text(ctx, "I", xRes + 39 * s, yT + 24, { color: PL.col("warn"), size: 11, weight: "700" });
      }
      gauge(ctx,xA,yT+6*s,gaugeR,I,"A",true);
      // 平行板電容器：板面積隨 C 變大；電荷量 Q = CV
      AP.steel(ctx, xR - pw / 2, topPlate.y - 4 * s, pw, 8 * s, 6);
      AP.steel(ctx, xR - pw / 2, botPlate.y - 4 * s, pw, 8 * s, 6);
      ctx.fillStyle = "rgba(255,90,80," + PL.fmt(0.5 * V, 2) + ")"; ctx.fillRect(xR - pw / 2, topPlate.y - 4 * s, pw, 8 * s);
      ctx.fillStyle = "rgba(80,140,255," + PL.fmt(0.5 * V, 2) + ")"; ctx.fillRect(xR - pw / 2, botPlate.y - 4 * s, pw, 8 * s);
      // 每一對符號代表相同電荷，數量隨 Q = C V 變。板寬只用來方便操作。
      const nq = Math.round(V * sC.get() / 20);
      for (let i = 0; i < nq; i++) {
        const x = xR - pw / 2 + (i + 0.5) * pw / Math.max(1, nq);
        // Keep every +/- pair attached to its plate without overlapping
        // its neighbors, even at full capacitance on the narrow screen.
        const h=Math.min(4,pw/Math.max(1,nq)*.31),top=topPlate.y+11,bot=botPlate.y-11;
        D.line(ctx,x-h,top,x+h,top,POS,1.6);
        D.line(ctx,x,top-h,x,top+h,POS,1.6);
        D.line(ctx,x-h,bot,x+h,bot,NEG,1.6);
      }
      const nf = Math.round(V * 4);
      for (let i = 0; i < nf; i++) {
        const x = xR - pw / 2 + (i + 0.5) * pw / nf;
        D.arrow(ctx, x,topPlate.y+17,x,botPlate.y-17, { color: "rgba(255,210,110," + PL.fmt(0.3 + 0.6 * V, 2) + ")", width: 1.2, head: 4 });
      }
      D.text(ctx,"C = "+sC.get()+" μF",xR-9,yT-28,{color:PL.col("text"),size:11.5,align:"center",weight:"700"});
      // 伏特計並聯在電容器兩端
      const vm=gauge(ctx,xR+108*s,yC,gaugeR,V,"V",false);
      AP.cable(ctx, [{ x: xR + pw / 2, y: topPlate.y }, { x: vm.l.x, y: topPlate.y }, vm.l], red, 2, 2);
      AP.cable(ctx, [{ x: xR + pw / 2, y: botPlate.y }, { x: vm.r.x, y: botPlate.y }, vm.r], blk, 2, 2);
      const lcdW=Math.max(91,122*s);
      AP.lcd(ctx,W-14-lcdW,sh-34,lcdW,22,"t = "+PL.fmt(t,2)+" s");
      // The stage and the plot use distinct scales: the image shows
      // actual charge separation, the two traces are normalized to V₀.
      D.text(ctx,"τ = "+PL.fmt(tau,2)+" s",W*.51,yB+18,{color:PL.col("warn"),size:12,align:"center",weight:"700"});
      const gx = 56, gy = sh + 24, gw = W - gx - 20, gh = H - gy - 22;
      const g = PL.graph(cv, { x: gx, y: gy, w: gw, h: gh }, { x0: 0, x1: 5 * tau, y0: charging ? 0 : -1.05, y1: 1.05 });
      g.frame({ title: charging ? "充電：電圧は上がり、電流は減っていく" : "放電：電圧は下がり、電流は逆向きに減っていく", xlabel: "t (s)" }); g.grid(5, 4);
      if (!charging) g.hline(0, { color: PL.col("text-faint"), width: 1 });
      g.fn(tt => charging ? 1 - Math.exp(-tt / tau) : Math.exp(-tt / tau), { color: MC(), width: 2.2 });
      g.fn(tt => (charging ? 1 : -1) * Math.exp(-tt / tau), { color: PL.col("accent-2"), width: 2, dash: [4, 3] });
      const tint = PL.col("warn"), valueAtTau = charging ? 1 - 1 / Math.E : 1 / Math.E;
      g.vline(tau, { color: tint, dash: [4, 4], width: 1.5 });
      g.dot(tau, valueAtTau, { color: tint, r: 3.5 });
      // Mark the voltage fraction after one time constant. The current
      // trace is drawn with a dashed stroke for monochrome projection.
      D.text(ctx,charging?"63.2%":"36.8%",gx+gw*.2+8,gy+gh*(charging ? .53:.28),{color:tint,size:11,weight:"700"});
      g.vline(Math.min(t, 5 * tau), { color: PL.col("text-faint"), dash: [3, 3], width: 1 });
      g.dot(Math.min(t, 5 * tau), V, { color: MC(), glow: MC() });
      g.dot(Math.min(t, 5 * tau), I, { color: PL.col("accent-2") });
      const keyY=gy+gh*(charging ? .46 : .19);
      for (const [y, color, text, dash] of [[keyY, MC(), "V / V₀", []], [keyY + 18, PL.col("accent-2"), "I / (V₀/R)", [4, 3]]]) {
        D.line(ctx, gx + gw - 124, y - 5, gx + gw - 90, y - 5, color, 2, dash);
        D.text(ctx, text, gx + gw - 85, y, { color, size: 11, weight: "700" });
      }
      rTau.set(tau, 2); rV.set(V, 3); rI.set(I, 3);
      cv.state = { charging, nq, nf, flow };
    }
    const anim = PL.loop(dt => {
      if (dt) {
        const tau = sR.get() * sC.get() / 1000;
        const before = t;
        t = Math.min(5 * tau, t + dt);
        flow += 70 * tau * (Math.exp(-before / tau) - Math.exp(-t / tau));
        if (t >= 5 * tau) anim.stop();
      }
      draw();
    });
    cv.onResize(draw); draw();
    return { stop() { anim.stop(); cv.destroy(); }, rerender: draw };
  }});

  /* 惠斯登電橋
   *
   * 動態：四條橋臂、電池線與檢流計支路上的亮點都是流動的電荷，速率正比於該支路電流
   * （以克希荷夫定律解整個電橋，檢流計內阻取 5 Ω）。不平衡時檢流計支路有電流，
   * 亮點往電位低的一側跑、指針偏轉；調到 R₁Rₓ = R₂R₃ 時兩端等電位，
   * 檢流計支路的電荷停住、指針晃一晃後歸零——「指零」就是這個樣子。
   * 把手抓可變電阻 R₃ 上的滑片，邊看檢流計邊調，正是課堂上找平衡的動作。
   */
  PL.register("wheatstone", { build(root) {
    const L = PL.ui.layout(root, { chrome: "quiet" });
    const cv = PL.canvas.create(L.canvasWrap, 0.66, 780, {minH:317});
    const sR1 = PL.ui.slider(L.controls, { label: "R₁", min: 1, max: 20, step: 1, value: 6, unit: "Ω", digits: 0, onInput: () => draw() });
    const sR2 = PL.ui.slider(L.controls, { label: "R₂", min: 1, max: 20, step: 1, value: 4, unit: "Ω", digits: 0, onInput: () => draw() });
    const sR3 = PL.ui.slider(L.controls, { label: "R₃", min: 1, max: 20, step: 1, value: 9, unit: "Ω", digits: 0, onInput: () => draw() });
    const sRx = PL.ui.slider(L.controls, { label: "Rₓ（未知）", min: 1, max: 20, step: 1, value: 6, unit: "Ω", digits: 0, onInput: () => draw() });
    PL.ui.note(L.controls, "検流計が 0 になればつり合い：R₁Rₓ = R₂R₃。R₃ の接点はそのままドラッグできます。再生中は検流計の青い線の上の電荷を見ます。つり合うと止まって動かなくなります。");
    const rG = PL.ui.readout(L.readouts, { label: "検流計の電流", unit: "mA" });
    const rBal = PL.ui.readout(L.readouts, { label: "状態" });
    const rRx = PL.ui.readout(L.readouts, { label: "つり合ったときの Rₓ", unit: "Ω" });
    const EMF = 6, RG = 5, V_PER_A = 70;          // 電池 6 V、檢流計內阻 5 Ω；每 1 A 對應 70 px/s
    // 以節點電位法解電橋：上節點電位 E、下節點 0，左右兩節點電位 VL、VR
    function solve() {
      const R1 = sR1.get(), R2 = sR2.get(), R3 = sR3.get(), Rx = sRx.get();
      const a11 = 1 / R1 + 1 / R3 + 1 / RG, a12 = -1 / RG, b1 = EMF / R1;
      const a21 = -1 / RG, a22 = 1 / R2 + 1 / Rx + 1 / RG, b2 = EMF / R2;
      const det = a11 * a22 - a12 * a21;
      const VL = (b1 * a22 - a12 * b2) / det, VR = (a11 * b2 - a21 * b1) / det;
      return { VL, VR, I1: (EMF - VL) / R1, I2: (EMF - VR) / R2, I3: VL / R3, Ix: VR / Rx, Ig: (VL - VR) / RG };
    }
    const flow = { bat: 0, a1: 0, a2: 0, a3: 0, ax: 0, g: 0 };
    const needle = PL.motion.follower(0.5, { omega: 8, zeta: 0.22 });
    const clock = PL.motion.clock(dt => {
      const c = solve(), v = i => PL.clamp(i * V_PER_A, -260, 260);
      flow.bat += v(c.I1 + c.I2) * dt; flow.a1 += v(c.I1) * dt; flow.a2 += v(c.I2) * dt;
      flow.a3 += v(c.I3) * dt; flow.ax += v(c.Ix) * dt; flow.g += v(c.Ig) * dt;
      draw(dt);
    });
    // R₃ 的滑片沿橋臂方向移動：投影到橋臂上的位置換算成阻值
    let r3Geo = { mx: 0, my: 0, ux: 1, uy: 0, len: 1 };
    const grip = PL.ui.handle(cv, { slider: sR3, label: "可変抵抗 R₃ の接点",
      toValue: (x, y) => { const g = r3Geo, p = ((x - g.mx) * g.ux + (y - g.my) * g.uy) / g.len + 0.5; return 1 + p * 19; } });
    function draw(dt) {
      const { ctx, W, H } = cv; cv.clear(); D.bg(cv);
      const R1 = sR1.get(), R2 = sR2.get(), R3 = sR3.get(), Rx = sRx.get();
      const cx=W*.5+Math.max(0,Math.min(12,(470-W)*.12)),cy=H/2+6;
      const s=Math.min(W<470?W*.309:W*.363,H*.363);
      const AP = PL.apparatus;
      /* 桌上的惠斯登電橋：四顆電阻接成菱形，中間跨一個檢流計，上方接電池盒 */
      AP.circuitBoard(ctx, W, H, false);
      const T = { x: cx, y: cy - s }, B = { x: cx, y: cy + s }, Ln = { x: cx - s, y: cy }, Rn = { x: cx + s, y: cy };
      const red = "rgb(186,54,48)", dotCol = "#ffe14d", bodyLen = s * 0.5;
      const arm = (a, b, lab, c) => {
        AP.cable(ctx, [a, b], red, 2.6, 0);
        const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2, ang = Math.atan2(b.y - a.y, b.x - a.x);
        ctx.save(); ctx.translate(mx, my); ctx.rotate(ang); AP.resistorBox(ctx, 0, 0, bodyLen, null, false); ctx.restore();
        const low = my > cy;
        D.text(ctx, lab, mx + (mx < cx ? -1 : 1) * (low ? 42 : 30), my + (low ? 9 : -8), { color: c, size: 11.5, align: "center", weight: "800" });
      };
      arm(T,Ln,"R₁="+R1+" Ω",PL.col("accent-2"));arm(T,Rn,"R₂="+R2+" Ω",PL.col("accent-2"));
      const balanced = R1 * Rx === R2 * R3;
      arm(Ln, B, "R₃=" + R3 + " Ω", MC()); arm(Rn, B, balanced ? "Rₓ=" + Rx + " Ω" : "Rₓ", MC());
      // 電池盒接在上下兩個節點之間（繞到左側）
      const bx = Math.max(32, cx - s - 69);
      ctx.save(); ctx.translate(bx, cy); ctx.rotate(Math.PI / 2);
      AP.battery(ctx, -23, -22, 46, 44); ctx.restore();
      D.text(ctx, "6 V", bx < 66 ? bx + 10 : bx - 30, bx < 66 ? cy - 35 : cy + 4, { color: PL.col("text"), size: 11, align: bx < 66 ? "left" : "right", weight: "700" });
      AP.cable(ctx, [T, { x: bx, y: T.y }, { x: bx, y: cy - 24 }], red, 2.6, 0);
      AP.cable(ctx, [{ x: bx, y: cy + 24 }, { x: bx, y: B.y }, B], "rgb(40,44,52)", 2.6, 0);
      // 檢流計跨在左右兩節點之間
      // 電橋不平衡時檢流計也會分流。標出含此負載的實際節點電位。
      const { VL, VR, Ig } = solve(), color = PL.col("accent-2"), gY = cy - 13, rGau = 25, yJack = gY + 1.12 * rGau + 4;
      for (const [node, sign, label, value] of [[Ln, -1, "L", VL], [Rn, 1, "R", VR]]) {
        const points = [node, { x: cx + sign * 42, y: cy }, { x: cx + sign * 42, y: yJack }, { x: cx + sign * .72 * rGau, y: yJack }];
        AP.cable(ctx, points, "rgb(52,98,178)", 2.2, 0);
        AP.flowDots(ctx, points, flow.g, -sign, { r: 2.4, color: dotCol });
        D.text(ctx, label, node.x + sign * 11, node.y - 10, { color, size: 12, align: "center", weight: "800" });
        D.text(ctx, "V" + label + " = " + PL.fmt(value, 3) + " V", cx + sign * s * .77, 29, { color, size: 11.5, align: "center", weight: "700" });
      }
      D.text(ctx,"0 V",cx,B.y+21,{color:PL.col("text-dim"),size:11.5,weight:"700",align:"center"});
      // 電荷：電池 → 上節點 → 四條橋臂 → 下節點 → 回電池；檢流計支路由左往右為正
      const P = p => [p.x, p.y], o = { gap: 20, r: 2.4, color: dotCol, glow: 5 };
      PL.motion.flow(ctx, [[bx, cy - 24], [bx, T.y], P(T)], flow.bat, o);
      PL.motion.flow(ctx, [P(B), [bx, B.y], [bx, cy + 24]], flow.bat, o);
      PL.motion.flow(ctx, [P(T), P(Ln)], flow.a1, o); PL.motion.flow(ctx, [P(T), P(Rn)], flow.a2, o);
      PL.motion.flow(ctx, [P(Ln), P(B)], flow.a3, o); PL.motion.flow(ctx, [P(Rn), P(B)], flow.ax, o);
      if (!balanced) {
        const direction = Math.sign(Ig), x = cx + direction * 18;
        D.arrow(ctx, x - direction * 36, cy + 35, x, cy + 35, { color, width: 2.2, head: 7 });
      }
      // R₃ 是可變電阻：滑片位置對應阻值（1–20 Ω）
      const ux = (B.x - Ln.x) / Math.hypot(B.x - Ln.x, B.y - Ln.y), uy = (B.y - Ln.y) / Math.hypot(B.x - Ln.x, B.y - Ln.y);
      const mx3 = (Ln.x + B.x) / 2, my3 = (Ln.y + B.y) / 2, p3 = (R3 - 1) / 19 - 0.5;
      r3Geo = { mx: mx3, my: my3, ux, uy, len: bodyLen };
      const kx = mx3 + ux * p3 * bodyLen, ky = my3 + uy * p3 * bodyLen;
      // 滑片：垂直壓在電阻體上的一小塊金屬
      ctx.save(); ctx.translate(kx, ky); ctx.rotate(Math.atan2(uy, ux));
      D.rect(ctx, -3.5, -14, 7, 18, { fill: "rgb(96,106,120)", stroke: "rgba(24,32,44,0.85)", r: 2 });
      ctx.restore();
      AP.brassDisc(ctx, kx + uy * 12, ky - ux * 12, 3.6);
      grip.place(kx + uy * 12, ky - ux * 12);
      // 檢流計指針：有轉動慣量與阻尼，平衡時晃一晃後停在零點
      const nf = PL.clamp(needle.update(PL.clamp(0.5 + Ig / 1.6, 0, 1), dt, clock.running), 0, 1);
      AP.meter(ctx, cx, gY, rGau, nf, "G", { marks: ["−", "0", "+"] });
      [T, B, Ln, Rn].forEach(p => AP.brassDisc(ctx, p.x, p.y, 4));
      // 小幅圖上，中央電流讀數會壓到 R₃ 的滑片。右下讀數與平衡式對齊。
      const side=s<125||W<440;
      D.text(ctx, balanced ? "I_G = 0" : "I_G = " + PL.fmt(1000 * Ig, 1) + " mA", side ? W - 20 : cx, side ? H - 43 : cy + (balanced ? 41 : 54), { color: balanced ? PL.col("ok") : color, size: 11.5, align: side ? "right" : "center", weight: "700" });
      D.text(ctx, balanced ? "R₁Rₓ = R₂R₃" : "R₁Rₓ ≠ R₂R₃", W - 20, H - 23, { color: PL.col("text"), size: 11.5, align: "right", weight: "700" });
      rG.set(Ig * 1000, 1); rBal.set(balanced ? "つり合い ✓" : "つり合っていない"); rRx.set(R2 * R3 / R1, 2);
      cv.state = { nf, flow };
    }
    cv.onResize(() => draw()); draw();
    return { stop() { clock.stop(); cv.destroy(); }, rerender: () => draw() };
  }});

  /* 帶電粒子在電場中的偏轉 */
  PL.register("e-deflection", { build(root) {
    const L = PL.ui.layout(root, { controls: "bottom", chrome: "quiet" });
    const cv = PL.canvas.create(L.canvasWrap, 0.56, 840, {minH:284,minAspect:.5});
    let t = 0;
    const sV = PL.ui.slider(L.controls, { label: "入る速さ v", min: 2, max: 8, step: 0.5, value: 6, unit: "×10⁷ m/s", digits: 1 });
    const sE = PL.ui.slider(L.controls, { label: "偏向電圧 V", min: -1000, max: 1000, step: 50, value: 600, unit: "V", digits: 0 });
    PL.ui.note(L.controls, "極板間では水平方向は等速、鉛直方向は等加速度で、水平投射と同じ放物線を描きます。極板の長さは 9 cm、間隔は 2 cm、出口から蛍光板まではさらに 9 cm です。電子ビームは正極側に曲がり、中心が極板に 0.5 mm まで近づくと衝突とみなします。");
    const rY = PL.ui.readout(L.readouts, { label: "板の間でのずれ（上向きが正）", unit: "mm" });
    const rAng = PL.ui.readout(L.readouts, { label: "出ていく角度", unit: "°" });
    // 螢光屏上的亮點上下拖＝調偏轉電壓讓電子打到那裡；電子槍左右拖改加速（入射速度）
    let edg = null;
    const gSpot = PL.ui.handle(cv, { slider: sE, vertical: true, label: "蛍光面の光る点（上下に引いて偏向電圧を変える）", toValue: (x, y) => -(y - edg.cy) / edg.gain });
    const gGun = PL.ui.handle(cv, relGrip(sV, 0.05, "電子銃（左右に引いて入る速さを変える）", true));
    function draw() {
      const { ctx, W, H } = cv; cv.clear(); D.bg(cv);
      // 用同一長度單位繪製板內、板外與螢光屏。yR 是向上為正的出板位移 (cm)。
      const AP = PL.apparatus, v = sV.get(), V = sE.get(), speed = v * 1e7;
      const time = .09 / speed, gain = .5 * 1.75882e11 / .02 * time ** 2 * 100;
      const yR = gain * V, hitY = 3 * yR, beamRadius = .05, limit = 1 - beamRadius;
      const hitPlate = Math.abs(yR) >= limit, edge = hitPlate ? Math.sqrt(limit / Math.abs(yR)) : 2;
      const angle = Math.atan2(2 * yR, 9) * 180 / Math.PI;
      const cy=H*.49, scrX=W-66, plateL = Math.min(W * .22, 137), cm = (scrX - plateL) / 18, plateR = plateL + 9 * cm;
      const tx = 22, tubeH = Math.max(69,3.25 * cm), bottom = cy + tubeH + 24, gunX = plateL * .48;
      AP.labRoom(ctx, W, H, bottom, {});
      for (const x of [plateL, scrX - 12]) {
        AP.steel(ctx, x - 5, cy + tubeH, 10, 24, 8);
        AP.steel(ctx, x - 22, bottom - 4, 44, 6, -6);
      }
      const glass = ctx.createLinearGradient(0, cy - tubeH, 0, cy + tubeH);
      glass.addColorStop(0, "rgba(107,157,200,.26)");
      glass.addColorStop(.12, "rgba(175,215,255,.08)");
      glass.addColorStop(.75, "rgba(122,182,217,.14)");
      glass.addColorStop(1, "rgba(61,117,168,.32)");
      D.rect(ctx, tx, cy - tubeH, scrX - tx + 6, tubeH * 2, { r: 21, fill: glass, stroke: "#769bb7", width: 1.4 });
      // Frosted inner lip keeps the trajectories visibly inside the tube.
      const sheen=ctx.createLinearGradient(0,cy-tubeH,0,cy+tubeH);
      [[0,.55],[.11,.09],[.8,.035],[1,.29]].forEach(([p,a])=>sheen.addColorStop(p,"rgba(199,235,255,"+a+")"));
      D.rect(ctx,tx+4,cy-tubeH+4,scrX-tx,2*tubeH-8,{r:19,fill:sheen,stroke:"rgba(104,156,192,.34)",width:1});
      D.line(ctx, tx + 30, cy - tubeH + 6, scrX - 28, cy - tubeH + 6, "rgba(250,250,250,.75)", 2);
      const dim = PL.col("text-dim"), text = PL.col("text");
      const label = (t, x, y, c = text, size = 11) => D.text(ctx, t, x, y, { color: c, size, align: "center", weight: "700" });
      D.line(ctx, gunX, cy, scrX, cy, dim, 1.1, [5, 5]);
      // 電子槍的燈絲、聚焦電極與開口。速度箭頭和電場箭頭分開。
      AP.steel(ctx, gunX - 17, cy - 19, 28, 38, 10);
      for (const sign of [-1, 1]) {
        D.line(ctx, tx - 7, cy + sign * 8, gunX - 6, cy + sign * 8, "#4c5a69", 2);
        D.line(ctx, gunX - 6, cy + sign * 8, gunX, cy, "#ffac3f", 2.4);
        for (const d of [8, 17]) AP.steel(ctx, gunX + d, cy + (sign < 0 ? -14 : 3), 5, 11, 5);
      }
      label("電子銃", gunX, cy + 38, dim);
      D.arrow(ctx, gunX + 10, cy - 25, plateL - 4, cy - 25, { color: PL.col("accent-2"), width: 2.2, head: 6 });
      label("v", gunX + 12, cy - 32, PL.col("accent-2"));
      const shaft = plateL + 2.4 * cm;
      for (const sign of [-1, 1]) {
        const tint = V === 0 ? "#758297" : V * sign > 0 ? POS : NEG, y = cy - sign * (cm + 4);
        AP.steel(ctx, shaft - 2, Math.min(y, cy - sign * (tubeH + 7)), 4, tubeH + 3 - cm, 4);
        AP.brassDisc(ctx, shaft, cy - sign * (tubeH + 7), 4);
        D.rect(ctx, plateL, y - 4, 9 * cm, 8, { fill: tint, stroke: "rgba(30,50,70,.46)", r: 1.8 });
        if (V) label(V * sign > 0 ? "＋" : "－", plateL - 9, y + 4, tint, 13);
      }
      for (let j = 0; j < 6 && V; j++) {
        const x = plateL + (j + .5) * 1.5 * cm, d = Math.sign(V) * (cm - 1);
        D.arrow(ctx, x, cy - d, x, cy + d, { color: PL.theme.isLight() ? "rgba(29,116,115,.65)" : "rgba(135,230,222,.61)", width: 1.4, head: 5 });
      }
      const col = PL.theme.isLight() ? "#027752" : "#79ffbd";
      D.line(ctx, plateR, cy - tubeH + 12, plateR, cy + tubeH - 12, dim, 1, [2, 4]);
      D.rect(ctx, scrX, cy - tubeH, 16, 2 * tubeH, { fill: "rgba(61,155,117,.32)", stroke: "#44937b", width: 1.5, r: 5 });
      for (let j = -6; j <= 6; j++) D.line(ctx, scrX + 1, cy - j * .5 * cm, scrX + (j % 2 ? 6 : 12), cy - j * .5 * cm, col, 1.5);
      label("蛍光面",scrX+6,cy-tubeH-9,dim);
      for(const j of [-2,0,2])label(j===0?"0":j<0?"−20":"+20",scrX+46,cy-j*cm+4,dim,10.5);
      label("mm",scrX+46,cy-2*cm-15,dim,10.5);
      label("9 cm", plateR - 2.7 * cm, cy + cm + 26, dim);
      // 板內 y ∝ x²。出板後無電場，沿離開時的切線前進。碰板才在撞點截斷。
      const X = u => plateL + u * 9 * cm, Y = u => cy - cm * yR * (u <= 1 ? u ** 2 : 2 * u - 1);
      ctx.save(); ctx.lineCap = "round"; ctx.beginPath();
      ctx.moveTo(gunX + 4, cy); ctx.lineTo(plateL, cy);
      for (let j = 1; j <= 48; j++) { const u = j / 48 * Math.min(1, edge); ctx.lineTo(X(u), Y(u)); }
      if (!hitPlate) ctx.lineTo(scrX, Y(2));
      ctx.shadowColor = col; ctx.shadowBlur = 6; ctx.strokeStyle = col; ctx.lineWidth = Math.max(2, 2 * beamRadius * cm);
      ctx.stroke(); ctx.restore();
      const xp = t * v * .245 % 2;
      if (xp <= edge) D.disc(ctx, X(xp), Y(xp), 4, { fill: "#417adb", stroke: "#f0ffff", width: 1.2 });
      const spot = hitPlate ? PL.col("warn") : col;
      D.disc(ctx, X(edge), Y(edge), 4.8, { fill: spot, stroke: "#fdffff", width: 1, glow: spot, glowSize: 12 });
      if (!hitPlate && V) {
        D.disc(ctx, plateR, Y(1), 3.5, { fill: PL.col("accent-2"), stroke: "#ffffff" });
        D.line(ctx, plateR + 5, cy, plateR + 5, Y(1), PL.col("accent-2"), 2);
      }
      label("V = " + PL.fmt(V, 0) + " V   ·   d = 2 cm", W * .27, 25);
      label(hitPlate ? "極板に当たる" : "θ = " + PL.fmt(angle, 1) + "°", W * .73, 25, hitPlate ? PL.col("warn") : text, 12);
      // The plate exit and the screen have different displacements.
      // A collision is a real impact, never a predicted phosphor spot.
      const row=H-16;
      D.rect(ctx,12,row-16,W-24,24,{fill:"#14293d",r:5});
      label(hitPlate?"x = "+PL.fmt(edge*9,1)+" cm":"出口 y₁ = "+PL.fmt(yR*10,1)+" mm",W*.25,row,"#9ecaff",12);
      if(hitPlate){
        const y=cy-cm*Math.sign(V)*3,dy=18*Math.sign(V);
        D.arrow(ctx,scrX+7,y,scrX+7,y+dy,{color:spot,width:2.2,head:6});
      }
      if(V)label("E",plateL+1.1*cm,cy-cm-17,PL.col("accent-2"));
      label(hitPlate?"蛍光板に届かない":"蛍光面 y₂ = "+PL.fmt(hitY*10,1)+" mm",W*.725,row,hitPlate?"#ffc588":"#87efd1",12);
      edg = { gain: 3 * cm * gain, cy };
      gSpot.place(scrX + 6, cy - cm * PL.clamp(hitY, -3, 3)); gGun.place(gunX + 8, cy);
      rY.set(hitPlate ? "極板に当たる" : yR * 10, 1); rAng.set(hitPlate ? null : angle, 1);
      cv.state = { yR, xp, edge, hitPlate };
    }
    const anim = PL.loop(dt => { if (dt) t += dt; draw(); });
    cv.onResize(draw); anim.start();
    return { stop() { anim.stop(); cv.destroy(); }, rerender: draw };
  }});
})();
