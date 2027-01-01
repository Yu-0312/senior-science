/* 學測／分科／國中銜接 · 光學與熱學實驗台
 * apparent-depth（視深）、plane-mirror（平面鏡）、brewster-angle（布魯斯特角）、
 * four-stroke-engine（四行程引擎）、brownian-diffusion（布朗運動與擴散）、em-spectrum（電磁波譜）
 *
 * 共同原則：畫面是學生在實驗室或生活中真的會看到的東西（水槽、全身鏡、雷射與偏光片、
 * 引擎剖面、顯微鏡視野、波譜掛圖），公式與判讀直接寫在器材旁邊；
 * 把手抓的是真實實驗裡用手去動的東西（硬幣、眼睛、鏡框、雷射筆、油門、飛輪、溫度計）。
 */
(function () {
  "use strict";
  const PL = window.PhysicsLab, D = PL.draw, AP = PL.apparatus;
  const TAU = Math.PI * 2, DEG = Math.PI / 180;
  const col = (k, f) => PL.col(k, f);
  const isL = () => PL.theme.isLight();
  const T = (ctx, s, x, y, o) => D.text(ctx, s, x, y, o);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const fmt = (v, d) => PL.fmt(v, d);
  // 光線色：深色台用亮黃，淺色台的米白牆上黃色會消失，改用深橘
  const rayCol = () => isL() ? "#d84315" : "#ffd54f";
  const tri = x => { const m = ((x % 2) + 2) % 2; return m > 1 ? 2 - m : m; };
  function seeded(seed) { let s = seed >>> 0; return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; }
  function gauss() { let u = 0; while (!u) u = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * Math.random()); }
  const SUP = "⁰¹²³⁴⁵⁶⁷⁸⁹";
  // 科學記號（上標指數），課本寫法 5.45×10¹⁴
  function sci(v, d) {
    if (!isFinite(v) || v === 0) return "0";
    const e = Math.floor(Math.log10(Math.abs(v)) + 1e-9);
    if (e >= -2 && e <= 3) return String(+v.toPrecision(3));
    const m = v / Math.pow(10, e);
    return m.toFixed(d == null ? 2 : d) + "×10" + (e < 0 ? "⁻" : "") + String(Math.abs(e)).split("").map(c => SUP[+c]).join("");
  }

  /* 畫布上的說明卡：lines 每列為字串或 [文字, 顏色, 粗細] */
  function card(ctx, x, y, lines, o) {
    o = o || {};
    const fs = o.size || 12, lh = fs + 5;
    ctx.save(); ctx.font = "600 " + fs + "px system-ui,sans-serif";
    let w = 0;
    lines.forEach(l => { w = Math.max(w, ctx.measureText(Array.isArray(l) ? l[0] : l).width); });
    ctx.restore();
    w = Math.ceil(w + 18);
    const h = lines.length * lh + 9, X = o.right ? x - w : x;
    AP.infoCard(ctx, X, y, w, h);
    lines.forEach((l, i) => {
      const a = Array.isArray(l) ? l : [l];
      T(ctx, a[0], X + 9, y + 3 + fs + i * lh, { size: fs, color: a[1] || col("text"), weight: a[2] || "" });
    });
    return { x: X, y, w, h };
  }
  /* 眼睛：ang 是視線方向（看向光進來的地方） */
  function eyeIcon(ctx, x, y, ang, s) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
    ctx.beginPath(); ctx.moveTo(-s, 0); ctx.quadraticCurveTo(0, -s * 0.95, s, 0); ctx.quadraticCurveTo(0, s * 0.95, -s, 0); ctx.closePath();
    ctx.fillStyle = "rgb(250,247,240)"; ctx.fill();
    ctx.lineWidth = 1.8; ctx.strokeStyle = "rgb(110,72,52)"; ctx.stroke();
    ctx.clip();
    ctx.fillStyle = "rgb(84,120,66)"; ctx.beginPath(); ctx.arc(s * 0.42, 0, s * 0.42, 0, TAU); ctx.fill();
    ctx.fillStyle = "rgb(16,16,20)"; ctx.beginPath(); ctx.arc(s * 0.5, 0, s * 0.2, 0, TAU); ctx.fill();
    ctx.restore();
  }
  /* 鉛直尺寸標示：雙箭頭＋左側標籤 */
  function dimV(ctx, x, y1, y2, label, c) {
    if (Math.abs(y2 - y1) < 8) return;
    const m = (y1 + y2) / 2;
    D.arrow(ctx, x, m, x, y1, { color: c, width: 1.3, head: 6 });
    D.arrow(ctx, x, m, x, y2, { color: c, width: 1.3, head: 6 });
    if (label) T(ctx, label, x - 4, m + 4, { size: 12, align: "right", color: c, weight: "700" });
  }
  /* 折射率對到的介質；對不到常見的就寫「透明介質」，不要把 n = 1.50 也叫做水 */
  const mediumOf = n => Math.abs(n - 1.33) < 0.025 ? "水" : n >= 1.45 && n <= 1.62 ? "ガラス" : Math.abs(n - 2.42) < 0.03 ? "ダイヤモンド" : "透明な媒質";
  /* 角度弧：由 a0 到 a1（兩者差小於 π） */
  function arcA(ctx, x, y, r, a0, a1, c) {
    ctx.save(); ctx.strokeStyle = PL.theme.ink(ctx, c, x, y); ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.arc(x, y, r, Math.min(a0, a1), Math.max(a0, a1)); ctx.stroke(); ctx.restore();
  }
  /* 側視硬幣（金色扁橢圓）；ghost 為虛像 */
  function coinSide(ctx, x, y, ghost) {
    ctx.save(); ctx.globalAlpha = ghost ? 0.55 : 1;
    const g = ctx.createLinearGradient(x - 12, 0, x + 12, 0);
    g.addColorStop(0, "#9c6b22"); g.addColorStop(0.45, "#f6d77e"); g.addColorStop(1, "#a8782c");
    ctx.beginPath(); ctx.ellipse(x, y, 12, 3.4, 0, 0, TAU); ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = "rgba(90,60,20,0.9)"; ctx.lineWidth = 1; if (ghost) ctx.setLineDash([3, 2]); ctx.stroke();
    ctx.restore();
  }

  /* =====================================================================
     視深與實深：水槽側視
     眼睛只認得「光從哪個方向進來」。把進入瞳孔的幾條折射光反向延長，
     它們交在一起的地方就是看到的虛像。瞳孔兩側的光線來自略為不同的角度，
     交點（包絡點）的深度 h′ = h·(n₂/n₁)·cos³θ₂ / cos³θ₁，
     θ → 0 時正是課本的 h′ = h/n；斜著看時 cos³ 比值變小 → 更淺。
     ===================================================================== */
  PL.register("apparent-depth", { build(root) {
    const L = PL.ui.layout(root, { chrome: "quiet" });
    const cv = PL.canvas.create(L.canvasWrap,0.66,780,{minH:276});
    const sMode = PL.ui.select(L.controls, { label: "見る向き", value: "coin", mode: true, options: [
      { value: "coin", label: "岸から水の中の硬貨を見下ろす" },
      { value: "lamp", label: "水にもぐって岸の明かりを見上げる" }], onChange: () => draw() });
    const sH = PL.ui.slider(L.controls, { label: "物体から水面までの距離 h", min: 4, max: 30, step: 0.5, value: 20, unit: "cm", digits: 1, onInput: () => draw() });
    const sA = PL.ui.slider(L.controls, { label: "視線と法線のなす角 θ（目の側）", min: 0, max: 65, step: 1, value: 20, unit: "°", digits: 0, onInput: () => draw() });
    const sN = PL.ui.slider(L.controls, { label: "水やほかの媒質の屈折率 n", min: 1.2, max: 1.8, step: 0.01, value: 1.33, digits: 2, onInput: () => draw() });
    PL.ui.presets(L.controls, { label: "出題の場面", options: [
      { label: "真上から見下ろす", hint: "法線に近い向きで見る：見かけの深さ ≈ 実際の深さ ÷ n", apply: () => { sMode.set("coin"); sA.set(0); draw(); } },
      { label: "50° 斜めから見る", hint: "斜めから見ると、底はもっと浅く見える", apply: () => { sMode.set("coin"); sA.set(50); draw(); } },
      { label: "ガラス n = 1.5", hint: "屈折率が大きいほど浅く見える", apply: () => { sN.set(1.5); draw(); } },
      { label: "水の中から岸を見る", hint: "岸の物体は実際より高く見える", apply: () => { sMode.set("lamp"); sA.set(0); draw(); } }
    ]});
    PL.ui.note(L.controls, "水槽の上でそのままドラッグします。硬貨（または明かり）を上下に引くと距離が、目を弧にそって引くと見る角度が変わります。目は光がどの向きから来たかしかわからないので、屈折した光を逆にのばした交点に虚像を見ます。");
    const vd = PL.ui.verdict(L.readouts.parentNode || L.readouts, { label: "—" });
    const rH = PL.ui.readout(L.readouts, { label: "実際の距離 h（実際の深さ）", unit: "cm" });
    const rD = PL.ui.readout(L.readouts, { label: "見かけの距離 h′（見かけの深さ）", unit: "cm" });
    const rK = PL.ui.readout(L.readouts, { label: "h ÷ h′" });
    const rA = PL.ui.readout(L.readouts, { label: "物体側での光線と法線のなす角", unit: "°" });

    const G = { s: 6, R: 120, ys: 200, x0: 20, x1: 600 };
    // 給定眼睛側角度（度）算出整組幾何；把手換算也用同一個函式，拖到哪就畫到哪
    function lay(a2d) {
      const coin = sMode.get() === "coin", n = sN.get(), h = sH.get();
      const n1 = coin ? n : 1, n2 = coin ? 1 : n, sg = coin ? 1 : -1;
      const a2 = a2d * DEG, s1 = n2 * Math.sin(a2) / n1, tir = s1 >= 1;
      const a1 = tir ? 0 : Math.asin(s1);
      const off = tir ? h * 2 : h * Math.tan(a1);
      const d = tir ? NaN : h * (n2 / n1) * Math.pow(Math.cos(a2) / Math.cos(a1), 3);
      const span=G.x1-G.x0, margin=Math.max(88,span*.30);
      const space=Math.max(20,span-margin-G.R*Math.sin(a2)-27);
      const scale=Math.min(G.s,space/(30*(tir?2:Math.max(.01,Math.tan(a1)))));
      const xc=G.x0+margin;
      const P={x:xc+off*scale,y:G.ys},O={x:xc,y:G.ys+sg*h*scale};
      const E={x:P.x+G.R*Math.sin(a2),y:G.ys-sg*G.R*Math.cos(a2)};
      const I=tir?null:{x:P.x-d*scale*Math.tan(a2),y:G.ys+sg*d*scale};
      return {coin,n,h,n1,n2,sg,a1,a2,tir,d,xc,P,O,E,I,scale};
    }
    function through(g, tx, ty) {
      const dist = Math.abs(ty - G.ys);
      const m = g.n1 > g.n2 ? Math.asin(g.n2 / g.n1) - 1e-4 : 89.5 * DEG;
      const a2of = a1 => Math.asin(clamp(g.n1 * Math.sin(a1) / g.n2, -0.99999, 0.99999));
      const X = a1 => g.xc + g.h * g.scale * Math.tan(a1) + dist * Math.tan(a2of(a1));
      let lo = -m, hi = m;
      for (let i = 0; i < 40; i++) { const mid = (lo + hi) / 2; if (X(mid) < tx) lo = mid; else hi = mid; }
      return { x: g.xc + g.h * g.scale * Math.tan(lo), y: G.ys };
    }
    let cur = null;
    const hObj = PL.ui.handle(cv, { slider: sH, label: "物体（引いて距離 h を変える）", toValue: (x, y) => (cur ? cur.sg : 1) * (y-G.ys)/(cur?.scale||G.s) });
    const hEye = PL.ui.handle(cv, { slider: sA, label: "目（弧にそって引いて見る角度を変える）", toValue: (x, y) => {
      let best = sA.get(), bd = Infinity;
      for (let a = 0; a <= 65; a++) { const E = lay(a).E, dd = Math.hypot(E.x - x, E.y - y); if (dd < bd) { bd = dd; best = a; } }
      return best;
    } });
    const clock = PL.motion.clock(() => draw(), { ambient: true });

    function draw() {
      const { ctx, W, H } = cv; cv.clear(); D.bg(cv);
      const t = clock.t, light = isL();
      const slim=W<550, benchY = Math.round(H * 0.9), yb = benchY - 3;
      AP.labRoom(ctx, W, H, benchY);
      G.x0 = Math.round(W * 0.04); G.x1 = Math.round(W * 0.96); G.ys = Math.round(H * 0.44);
      G.R = Math.min(H * 0.3, 150);
      // 從水中看岸上時虛像約在 n·h 高，比例尺要讓它留在畫面內
      G.s = Math.min((yb - G.ys - 16) / 30, (G.ys - 24) / (sMode.get() === "coin" ? 30 : 33 * sN.get()), W / 105);
      const g = cur = lay(sA.get()), s=g.scale, ys=G.ys, { O, P, E, I } = g;
      cv.state = { coin: g.coin, a1: g.a1, a2: g.a2, tir: g.tir };
      // 水槽：玻璃壁、水、槽底細砂；硬幣模式時槽壁貼一把尺（0 在水面）
      const tTop = ys - Math.round(H * 0.07);
      AP.water(ctx, G.x0, ys, G.x1 - G.x0, yb - ys, t, { flow: 4 });
      ctx.fillStyle = "rgba(205,232,245,0.10)"; ctx.fillRect(G.x0, tTop, G.x1 - G.x0, ys - tTop);
      const sand = ctx.createLinearGradient(0, yb - 8, 0, yb); sand.addColorStop(0, "#cdb98f"); sand.addColorStop(1, "#a48a5c");
      ctx.fillStyle = sand; ctx.fillRect(G.x0, yb - 8, G.x1 - G.x0, 8);
      if(g.coin&&W>700){
        const rect={x:W*.66,y:ys+64,w:W*.26,h:yb-ys-120};
        if(rect.h>=78){
          const graph=PL.graph(cv,rect,{x0:0,x1:70,y0:0,y1:32});
          graph.frame({ylabel:"h′ / cm",xlabel:"θ₂ / °",tickCount:3});
          graph.grid(4,3);
          graph.fn(a=>lay(a).d,{color:col("accent-2"),width:2});
          graph.vline(g.a2/DEG,{color:col("text-dim"),dash:[4,3]});
          D.disc(ctx,graph.X(g.a2/DEG),graph.Y(g.d),4,{fill:col("accent-2")});
        }
      }
      if (g.coin) AP.ruler(ctx, G.x0 + 4, ys, yb - 8, s);
      ctx.strokeStyle = light ? "rgba(60,100,130,0.85)" : "rgba(200,230,245,0.7)"; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(G.x0, tTop); ctx.lineTo(G.x0, yb); ctx.lineTo(G.x1, yb); ctx.lineTo(G.x1, tTop); ctx.stroke();
      D.line(ctx, G.x0, ys, G.x1, ys, light ? "rgba(20,80,130,0.9)" : "rgba(190,230,255,0.9)", 1.8);
      T(ctx, "空気 n = 1.00", G.x1 - 8, ys - 8, { size: 11, align: "right", color: col("text-dim") });
      T(ctx, (slim&&!g.coin?"":mediumOf(g.n)+" ")+"n = "+g.n.toFixed(2), G.x1 - 8, ys + 18, { size: 11, align: "right", color: col("text") });

      // 物體：硬幣放在透明壓克力墊台上（才能改深度）；或吊在水面上方的燈
      if (g.coin) {
        ctx.fillStyle = "rgba(225,242,252,0.30)"; ctx.fillRect(O.x - 13, O.y + 3, 26, yb - 8 - O.y - 3);
        ctx.strokeStyle = "rgba(225,242,252,0.7)"; ctx.lineWidth = 1; ctx.strokeRect(O.x - 12.5, O.y + 3.5, 25, Math.max(0, yb - 8 - O.y - 4));
        coinSide(ctx, O.x, O.y, false);
      } else {
        D.line(ctx, O.x, 0, O.x, O.y - 12, light ? "rgba(60,60,60,0.8)" : "rgba(200,200,200,0.7)", 1.4);
        ctx.save(); ctx.translate(O.x, O.y); ctx.rotate(Math.PI); AP.bulb(ctx, 0, 0, 9, 1); ctx.restore();
      }
      D.line(ctx, P.x, ys - 56, P.x, ys + 56, PL.theme.pale(0.5), 1, [4, 4]);

      const rc = rayCol();
      if (!g.tir) {
        // 三條進入瞳孔的光線（中央＋兩側），各自反向延長
        const px = Math.cos(g.a2), py = g.sg * Math.sin(g.a2);
        [-6, 6, 0].forEach(k => {
          const tg = { x: E.x + px * k, y: E.y + py * k };
          const Pi = k ? through(g, tg.x, tg.y) : P;
          D.line(ctx, O.x, O.y, Pi.x, Pi.y, rc, k ? 1 : 2);
          D.line(ctx, Pi.x, Pi.y, tg.x, tg.y, rc, k ? 1 : 2);
          const ux = tg.x - Pi.x, uy = tg.y - Pi.y, ul = Math.hypot(ux, uy) || 1;
          const back = Math.hypot(I.x - Pi.x, I.y - Pi.y);
          D.line(ctx, Pi.x, Pi.y, Pi.x - ux / ul * back, Pi.y - uy / ul * back, col("accent-2"), 1.4, [5, 4]);
        });
        // 光點：在水中走 c/n，在空氣中走 c，頻率不變
        const c0 = 130, f0 = 5, v1 = c0 / g.n1, v2 = c0 / g.n2, l1 = Math.hypot(P.x - O.x, P.y - O.y);
        PL.motion.flow(ctx, [[O.x, O.y], [P.x, P.y]], t * v1, { gap: v1 / f0, r: 2.6, color: rc });
        PL.motion.flow(ctx, [[P.x, P.y], [E.x, E.y]], (t - l1 / v1) * v2, { gap: v2 / f0, r: 2.6, color: rc });
        const visible=I.y>15&&I.x>18;
        if(visible){
        if(g.coin)coinSide(ctx,I.x,I.y,true);
        else { ctx.save(); ctx.globalAlpha = 0.5; ctx.translate(I.x, I.y); ctx.rotate(Math.PI); AP.bulb(ctx, 0, 0, 9, 0.6); ctx.restore(); }
        T(ctx, "虚像", I.x+18, I.y + (g.coin?3:-8), {size:12,align:"left", color: col("accent-2"), weight: "700" });
        } else T(ctx,"虚像は表示範囲外",14,25,{size:11.5,color:col("accent-2"),weight:"700"});
        if (g.a2 > 0.035) {
          const nv = g.coin ? -Math.PI / 2 : Math.PI / 2;
          arcA(ctx, P.x, P.y, 26, nv, Math.atan2(E.y - P.y, E.x - P.x), rc);
          arcA(ctx, P.x, P.y, 34, -nv, Math.atan2(O.y - P.y, O.x - P.x), col("accent-2"));
          }
        if(visible) {
          D.line(ctx, I.x, I.y, O.x - 49, I.y, PL.theme.pale(0.45), 1, [3, 3]);
        dimV(ctx,O.x-46,ys,I.y,"h′",col("accent-2"));
        }
      } else {
        // 超過臨界角：眼睛沿這方向看到的是水面的全反射，岸上的光進不來
        D.line(ctx, E.x, E.y, P.x, P.y, rc, 1.4, [5, 4]);
        D.line(ctx, P.x, P.y, 2 * P.x - E.x, E.y, rc, 1.4, [5, 4]);
        T(ctx, "全反射", P.x + 8, ys + 18, { size: 12, color: col("danger"), weight: "700" });
      }
      dimV(ctx, O.x - 24, ys, O.y, "h", col("text"));
      T(ctx, "物体", O.x + 18, g.coin?Math.max(O.y+10,I.y+19):Math.min(ys-5,O.y+9), { size: 12, weight: "700", color: col("text") });

      eyeIcon(ctx, E.x, E.y, Math.atan2(P.y - E.y, P.x - E.x), 13);
      if (!g.coin) { ctx.save(); ctx.strokeStyle = "rgba(30,34,40,0.9)"; ctx.lineWidth = 3; AP.rrPath(ctx, E.x - 21, E.y - 15, 42, 30, 9); ctx.stroke(); ctx.restore(); }
      const eyeL=E.x>W*.5;
      T(ctx,g.coin||slim?"目":"目（水中めがね）",E.x+(eyeL?-22:22),g.coin?E.y-17:Math.min(yb-5,E.y+27),{size:11,weight:"700",align:eyeL?"right":"left"});
      const left=g.coin&&E.x>W*.56&&E.y<110, right=!left;
      const x=right?W-14:14, align=right?"right":"left";
      const lines=g.tir?["陸上からの光は届かない","θ > "+fmt(Math.asin(1/g.n)/DEG,1)+"°"]:[
        "h = "+fmt(g.h,1)+" cm",
        "h′ = "+fmt(g.d,1)+" cm",
        "θ₁ "+fmt(g.a1/DEG,1)+"° → θ₂ "+fmt(g.a2/DEG,1)+"°"
      ];
      if(slim){
        const labels=lines.length===2?lines:[lines[0],lines[1],lines[2].replace(/ /g,"")];
        labels.forEach((str,i)=>T(ctx,str,8+i*(W-16)/(labels.length===2?2:3.3),H-9,{size:11,maxWidth:(W-16)*(i===2?.39:labels.length===2?.49:.29),weight:"700",color:i===1?col("accent-2"):col("text")}));
      }else lines.forEach((str,i)=>T(ctx,str,x,23+22*i,{size:11.5,align,weight:"700",color:i===1?col("accent-2"):col("text")}));
      rH.set(g.h, 1); rA.set(g.a1 / DEG, 1);
      if (g.tir) {
        rD.set("見えない"); rK.set("—"); rA.set("—");
        vd.set("臨界角 " + fmt(Math.asin(1 / g.n) / DEG, 1) + "° をこえた：水面が鏡のようになり、見えるのは水中の景色の全反射。岸の明かりは見えない", "bad");
      } else {
        rD.set(g.d, 1); rK.set(g.h / g.d, 2);
        if (g.coin) vd.set(g.a2 < 0.06 ? "法線に近い向きで見る：見かけの深さ h′ ≈ h ÷ n = " + fmt(g.h / g.n, 1) + " cm。底が浅く見える"
          : "斜めから見る：見かけの深さ " + fmt(g.d, 1) + " cm で、h ÷ n = " + fmt(g.h / g.n, 1) + " cm よりさらに浅い。斜めに見るほど底は浅く見える", g.a2 < 0.06 ? "ok" : "warn");
        else vd.set("水の中から見上げる：明かりは水面の上 " + fmt(g.d, 1) + " cm にあるように見え、実際の " + fmt(g.h, 1) + " cm より高い（虚像は高めにできる）", "ok");
      }
      hObj.place(O.x, O.y);
      if (E.x > 4 && E.x < W - 4 && E.y > 4 && E.y < H - 4) hEye.place(E.x, E.y); else hEye.hide();
    }
    cv.onResize(draw); draw();
    return { stop() { clock.stop(); cv.destroy(); }, rerender: draw };
  }});

  /* =====================================================================
     平面鏡成像
     左：側視全身鏡。頭頂與腳底的光經鏡面反射進眼睛，鏡子上真正被用到的
     只是「頭頂—眼睛」與「眼睛—腳底」兩個中點之間——恰好身高的一半，與距離無關。
     右：俯視兩面鏡。像由「反射再反射」產生：沿 A→B→A… 與 B→A→B… 兩條鏈
     逐次對鏡線反射，只要上一個像還在下一面鏡子的前方就繼續。
     360°/θ 為整數時共有 360°/θ − 1 個像。每隔幾秒點亮一個像的真實光路。
     ===================================================================== */
  function mirrorImages(th, P0) {
    const out = [];
    for (let first = 0; first < 2; first++) {
      let m = first, p = P0, pts = [P0], seq = [], M = [1, 0, 0, 1];
      for (let k = 0; k < 40; k++) {
        const b = m ? th : 0, ang = Math.atan2(p.y, p.x);
        if ((m ? Math.sin(th - ang) : Math.sin(ang)) <= 1e-6) break;   // 已在這面鏡子背後
        const c = Math.cos(2 * b), s2 = Math.sin(2 * b);
        p = { x: c * p.x + s2 * p.y, y: s2 * p.x - c * p.y };
        M = [c * M[0] + s2 * M[2], c * M[1] + s2 * M[3], s2 * M[0] - c * M[2], s2 * M[1] - c * M[3]];
        seq = seq.concat(m); pts = pts.concat([p]);
        if (!out.some(q => Math.hypot(q.p.x - p.x, q.p.y - p.y) < 1e-3 * (1 + Math.hypot(p.x, p.y)))) out.push({ p, M, seq, pts });
        m = 1 - m;
      }
    }
    return out;
  }
  // 從眼睛往回追：瞄準最後一個像 → 打在最後那面鏡子上 → 再瞄準前一個像…
  function mirrorPath(im, E, Lm, th) {
    let from = E; const qs = [];
    for (let j = im.seq.length - 1; j >= 0; j--) {
      const b = im.seq[j] ? th : 0, ux = Math.cos(b), uy = Math.sin(b), to = im.pts[j + 1];
      const dx = to.x - from.x, dy = to.y - from.y, den = dx * uy - dy * ux;
      if (Math.abs(den) < 1e-9) return null;
      const tt = -(from.x * uy - from.y * ux) / den, q = { x: from.x + dx * tt, y: from.y + dy * tt }, sa = q.x * ux + q.y * uy;
      if (tt <= 1e-6 || tt >= 1 || sa <= 0 || sa > Lm) return null;
      qs.push(q); from = q;
    }
    return [im.pts[0]].concat(qs.reverse(), [E]);
  }

  PL.register("plane-mirror", { build(root) {
    const L = PL.ui.layout(root, { chrome: "quiet" });
    const cv = PL.canvas.create(L.canvasWrap,0.68,780,{minH:254});
    PL.ui.section(L.controls, "全身鏡（左：横から見た図）");
    const sD = PL.ui.slider(L.controls, { label: "人から鏡までの距離 d", min: 50, max: 150, step: 1, value: 100, unit: "cm", digits: 0, onInput: () => draw() });
    const sH = PL.ui.slider(L.controls, { label: "身長 H", min: 120, max: 190, step: 1, value: 160, unit: "cm", digits: 0, onInput: () => draw() });
    const sTop = PL.ui.slider(L.controls, { label: "鏡の上の端の高さ", min: 80, max: 220, step: 1, value: 170, unit: "cm", digits: 0,
      onInput: () => { if (sTop.get() - sBot.get() < 40) sBot.set(sTop.get() - 40); draw(); } });
    const sBot = PL.ui.slider(L.controls, { label: "鏡の下の端の高さ", min: 0, max: 140, step: 1, value: 50, unit: "cm", digits: 0,
      onInput: () => { if (sTop.get() - sBot.get() < 40) sTop.set(sBot.get() + 40); draw(); } });
    PL.ui.section(L.controls, "2 枚の鏡の角度（右：上から見た図）");
    const sTh = PL.ui.slider(L.controls, { label: "2 枚の鏡のなす角 θ", min: 30, max: 180, step: 1, value: 60, unit: "°", digits: 0, onInput: () => draw() });
    const sK = PL.ui.slider(L.controls, { label: "物体の位置 φ／θ（鏡 A からの割合）", min: 0.1, max: 0.9, step: 0.01, value: 0.5, digits: 2, onInput: () => draw() });
    const eyeOf = Hc => 0.8985 * Hc;     // 人偶的眼高約為身高的 0.9
    PL.ui.presets(L.controls, { label: "出題の場面", options: [
      { label: "ちょうど H/2 の全身鏡", hint: "下の端は目の高さの半分、上の端は目と頭のてっぺんのまん中", apply: () => {
        const Hc = sH.get(), e = eyeOf(Hc); sBot.set(Math.floor(e / 2)); sTop.set(Math.ceil((e + Hc) / 2)); draw(); } },
      { label: "鏡に近づく d = 50", hint: "像までの距離は小さくなるが、必要な鏡の長さは変わらない", apply: () => { sD.set(50); draw(); } },
      { label: "角度 90°", hint: "360/90 − 1 = 3 個の像", apply: () => { sTh.set(90); draw(); } },
      { label: "角度 60°", hint: "360/60 − 1 = 5 個の像", apply: () => { sTh.set(60); draw(); } },
      { label: "角度 45°", hint: "360/45 − 1 = 7 個の像", apply: () => { sTh.set(45); draw(); } }
    ]});
    const vd = PL.ui.verdict(L.readouts.parentNode || L.readouts, { label: "—" });
    const rImg = PL.ui.readout(L.readouts, { label: "像から鏡までの距離", unit: "cm" });
    const rImgH = PL.ui.readout(L.readouts, { label: "像の高さ", unit: "cm" });
    const rNeed = PL.ui.readout(L.readouts, { label: "全身鏡の最小の長さ H/2", unit: "cm" });
    const rUse = PL.ui.readout(L.readouts, { label: "鏡のうち使われている長さ", unit: "cm" });
    const rN = PL.ui.readout(L.readouts, { label: "2 枚の鏡による像の数 N" });
    const rQ = PL.ui.readout(L.readouts, { label: "360° ÷ θ" });

    const G = { s: 1, xm: 0, floorY: 0, cx: 0, cy: 0, th: 1, rho: 0 };
    const hPer = PL.ui.handle(cv, { slider: sD, label: "人（前後に歩く）", toValue: x => (G.xm + G.foot - x) / G.s });
    const hTop = PL.ui.handle(cv, { slider: sTop, vertical: true, label: "鏡の上の端", toValue: (x, y) => (G.floorY - G.lift - y) / G.s });
    const hBot = PL.ui.handle(cv, { slider: sBot, vertical: true, label: "鏡の下の端", toValue: (x, y) => (G.floorY - y) / G.s });
    const mAng = (x, y) => Math.atan2(G.cy - y, x - G.cx);
    const hB = PL.ui.handle(cv, { slider: sTh, label: "鏡 B（回して角度を変える）", toValue: (x, y) => {
      let a = mAng(x, y); if (a < -Math.PI / 2) a += TAU; return 2 * (a - Math.PI / 2 - G.arm) / DEG; } });
    const hO = PL.ui.handle(cv, { slider: sK, label: "物体（2 枚の鏡のあいだで動かす）", toValue: (x, y) => {
      let a = mAng(x, y) - G.rho; while (a < -Math.PI) a += TAU; while (a > Math.PI) a -= TAU; return a / G.th; } });
    const clock = PL.motion.clock(() => draw(), { ambient: true });

    function draw() {
      const { ctx, W, H } = cv; cv.clear(); D.bg(cv);
      const t = clock.t, light = isL(), rc = rayCol();
      const split = Math.round(W * 0.6), floorY = Math.round(H * 0.9);
      AP.labRoom(ctx, W, H, floorY, { bench: "none" });
      AP.woodFloor(ctx, W, H, floorY);
      const s = Math.min((floorY - 30) / 235, (split - 26) / 315), xm = Math.round(16 + 165 * s);
      G.s = s; G.xm = xm; G.floorY = floorY;
      const d = sD.get(), Hc = sH.get(), top = sTop.get(), bot = sBot.get();
      const hp = Hc * s / 0.985, xp = xm - d * s, xi = xm + d * s;
      const yHead = floorY - Hc * s, yEye = floorY - 0.885 * hp, eyeX = xp + 0.05 * hp, eCm = eyeOf(Hc);
      const yTopM = floorY - top * s, yBotM = floorY - bot * s;
      const m1 = (yHead + yEye) / 2, m2 = (yEye + floorY) / 2;

      // 鏡後是虛像區：光沒有真的到這裡
      ctx.fillStyle = light ? "rgba(70,90,130,0.08)" : "rgba(0,0,0,0.22)"; ctx.fillRect(xm + 8, 0, split - xm - 8, floorY);
      T(ctx,W<470?"d′ = d":"像距離 = 物体距離",(xm+8+split)/2,25,{size:11,maxWidth:split-xm-18,align:"center",weight:"700",color:col("text-dim")});
      const wg = ctx.createLinearGradient(xm, 0, xm + 8, 0); wg.addColorStop(0, "#a3abb5"); wg.addColorStop(1, "#6b737d");
      ctx.fillStyle = wg; ctx.fillRect(xm, 0, 8, floorY);
      const mg = ctx.createLinearGradient(xm - 6, 0, xm, 0); mg.addColorStop(0, "#eef7fc"); mg.addColorStop(1, "#9fb8c8");
      ctx.fillStyle = mg; ctx.fillRect(xm - 6, yTopM, 6, yBotM - yTopM);
      ctx.strokeStyle = "rgba(60,80,100,0.9)"; ctx.lineWidth = 1; ctx.strokeRect(xm - 6.5, yTopM + 0.5, 6, yBotM - yTopM - 1);
      ctx.save(); ctx.globalAlpha = 0.42; AP.person(ctx, xi, floorY, hp, { facing: -1 }); ctx.restore();
      T(ctx, "虚像", Math.min(xi,split-19), yHead - 10, { size: 12, align: "center", color: col("accent-2"), weight: "700" });
      AP.person(ctx, xp, floorY, hp, { facing: 1 });
      D.line(ctx, eyeX + 6, yEye, xm - 6, yEye, PL.theme.pale(0.4), 1, [3, 4]);

      const onGlass=y=>y>=yTopM-1e-7&&y<=yBotM+1e-7;
      const headOK=onGlass(m1),footOK=onGlass(m2),paths=[];
      [[yHead,m1,headOK,eyeX],[floorY,m2,footOK,eyeX]].forEach(([yo, ym, ok, xo]) => {
        if (ok) {
          D.line(ctx, xo, yo, xm,ym, rc, 1.8);
          D.arrow(ctx, xm,ym, eyeX,yEye, { color: rc, width: 1.8, head: 7 });
          D.line(ctx, xm, ym, 2 * xm - xo, yo, rc, 1.1, [5, 4]);
          paths.push([[xo, yo], [xm,ym], [eyeX,yEye]]);
        } else {
          D.line(ctx, xo, yo, xm,ym, col("danger"), 1.3, [3, 4]);
          T(ctx, "✕", xm - 18, ym + 5, { color: col("danger"), size: 15, weight: "700" });
        }
      });
      paths.forEach(p => PL.motion.flow(ctx, p, t * 110, { gap: 22, r: 2.3, color: rc }));
      const u1 = Math.max(m1, yTopM), u2 = Math.min(m2, yBotM);
      if (u2 > u1) D.line(ctx, xm - 3, u1, xm - 3, u2, col("ok"), 4);
      D.arrow(ctx, xm + 20, (m1 + m2) / 2, xm + 20, m1, { color: col("ok"), width: 1.3, head: 6 });
      D.arrow(ctx, xm + 20, (m1 + m2) / 2, xm + 20, m2, { color: col("ok"), width: 1.3, head: 6 });
      T(ctx, "H/2 = " + fmt(Hc/2,1)+" cm",15,25, { size: 11.5, color: col("ok"), weight: "700" });
      const compact=xm<170;
      if(compact){
        T(ctx,"上の端 "+top+" cm",9,46,{size:11,weight:"700",color:col("accent")});
        T(ctx,"下の端 "+bot+" cm",9,64,{size:11,weight:"700",color:col("accent-2")});
        [[yTopM,col("accent")],[yBotM,col("accent-2")]].forEach(([y,c])=>D.line(ctx,xm-10,y,xm+4,y,c,3));
      }else{
        T(ctx, "上の端 " + top + " cm", xm - 24, yTopM - 5, { size: 11, align: "right", color: col("text-dim") });
        T(ctx, "下の端 " + bot + " cm", xm - 24, Math.min(floorY - 4, yBotM + 14), { size: 11, align: "right", color: col("text-dim") });
      }
      // 地板上的距離：物距 = 像距
      const fy=floorY+5;
      [[xp, xm, "d = " + d + " cm"], [xm, xi, (compact?"d′ = ":"像距離 ") + d + " cm"]].forEach(([a, b, lab]) => {
        D.arrow(ctx, (a + b) / 2, fy, a, fy, { color: col("text"), width: 1.2, head: 6 });
        D.arrow(ctx, (a + b) / 2, fy, b, fy, { color: col("text"), width: 1.2, head: 6 });
        const mid=a===xm?(xm+split)/2:xm/2;
        T(ctx,lab,mid,H-7, { size: 11, maxWidth:(a===xm?split-xm:xm)-10,align:"center", color: col("text"), weight: "600" });
      });

      const px0 = split + 8, py0 = 10, pw = W - px0 - 10, ph = floorY - 20;
      const tg = ctx.createLinearGradient(px0, py0, px0 + pw, py0 + ph);
      tg.addColorStop(0, light ? "#e6cfaa" : "#4c3a28"); tg.addColorStop(1, light ? "#d4b88c" : "#3c2d1f");
      AP.rrPath(ctx, px0, py0, pw, ph, 10); ctx.fillStyle = tg; ctx.fill();
      ctx.strokeStyle = light ? "rgba(110,80,40,0.5)" : "rgba(255,255,255,0.12)"; ctx.lineWidth = 1; ctx.stroke();
      PL.theme.note(ctx, light ? "#ddc39b" : "#45352a", px0, py0, pw, ph);
      T(ctx, "鏡の角度 "+sTh.get()+"°", px0 + 10, py0 + 18, { size: 12, color: col("text"), weight: "700" });
      const th = sTh.get() * DEG, rho = Math.PI / 2 - th / 2, Lm = Math.min(pw * 0.42, ph * 0.3);
      const cx = px0 + pw / 2, cy = py0 + ph * 0.56;
      // The object is held at its foot. On a small bench, a short lever
      // behind B clears the flag without changing either reflecting edge.
      const zoom = cv.zoom || 1, close = clamp((48 - Lm * zoom / 2) / 18, 0, 1);
      const armR = Lm + 12 * close / zoom, armBack = 17 * close / zoom;
      Object.assign(G, { cx, cy, th, rho, arm: Math.atan2(armBack, armR) });
      const S = p => ({ x: cx + p.x * Math.cos(rho) - p.y * Math.sin(rho), y: cy - (p.x * Math.sin(rho) + p.y * Math.cos(rho)) });
      // 鏡中鏡：鏡線本身的像（淡虛線）
      const nRay = Math.floor(TAU / th + 1e-6);
      for (let j = -nRay; j <= nRay; j++) {
        if (j === 0 || j === 1) continue;
        const a = j * th, e = S({ x: Math.cos(a) * Lm, y: Math.sin(a) * Lm });
        D.line(ctx, cx, cy, e.x, e.y, PL.theme.pale(0.22), 1, [4, 5]);
      }
      const phi = sK.get() * th, r0 = Lm * 0.5, O = { x: Math.cos(phi) * r0, y: Math.sin(phi) * r0 };
      const er = { x: Math.cos(phi), y: Math.sin(phi) }, et = { x: -Math.sin(phi), y: Math.cos(phi) };
      // 物體：旗子插在一邊，奇數次反射後旗子會跑到另一邊（左右相反）
      const shape = [[-11, 0], [13, 0], [13, 10], [4, 10]].map(([a, b]) => ({ x: O.x + er.x * a + et.x * b, y: O.y + er.y * a + et.y * b }));
      const drawFlag = (M, alpha, ring) => {
        const q = shape.map(p => S({ x: M[0] * p.x + M[1] * p.y, y: M[2] * p.x + M[3] * p.y }));
        ctx.save(); ctx.globalAlpha = alpha;
        ctx.strokeStyle = light ? "#4e342e" : "#efebe9"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(q[0].x, q[0].y); ctx.lineTo(q[1].x, q[1].y); ctx.stroke();
        ctx.fillStyle = "#e53935"; ctx.beginPath(); ctx.moveTo(q[1].x, q[1].y); ctx.lineTo(q[2].x, q[2].y); ctx.lineTo(q[3].x, q[3].y); ctx.closePath(); ctx.fill();
        ctx.fillStyle = "#ffb300"; ctx.beginPath(); ctx.arc(q[0].x, q[0].y, 3.5, 0, TAU); ctx.fill();
        ctx.restore();
        if (ring) D.ring(ctx, (q[0].x + q[1].x) / 2, (q[0].y + q[1].y) / 2, 15, col("accent-2"), 1.6);
      };
      const imgs = mirrorImages(th, O), N = imgs.length;
      const E = { x: Math.cos(th / 2) * Lm * 1.45, y: Math.sin(th / 2) * Lm * 1.45 };
      const vis = imgs.map(im => ({ im, path: mirrorPath(im, E, Lm, th) })).filter(v => v.path);
      const curV = vis.length ? vis[Math.floor(t / 2.4) % vis.length] : null;
      cv.state = { imgs, Lm, curV, O, headOK, footOK };
      imgs.forEach(im => drawFlag(im.M, 0.85 * Math.pow(0.82, im.seq.length), curV && curV.im === im));
      // 兩面真實的鏡子：亮面朝內，背面畫斜線
      [0, th].forEach((b, k) => {
        const e = S({ x: Math.cos(b) * Lm, y: Math.sin(b) * Lm }), nb = k ? b + Math.PI / 2 : b - Math.PI / 2;
        const bk = S({ x: Math.cos(nb) * 5, y: Math.sin(nb) * 5 });
        ctx.save(); ctx.strokeStyle = light ? "rgba(70,60,50,0.6)" : "rgba(220,220,220,0.35)"; ctx.lineWidth = 1;
        for (let u = 0.1; u <= 1; u += 0.09) {
          const x = cx + (e.x - cx) * u, y = cy + (e.y - cy) * u;
          ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + (bk.x - cx) + 3 * (e.x - cx) / Lm, y + (bk.y - cy) + 3 * (e.y - cy) / Lm); ctx.stroke();
        }
        ctx.restore();
        ctx.save(); ctx.strokeStyle = "#cfe3ee"; ctx.lineWidth = 4.5; ctx.lineCap = "round";
        ctx.shadowColor = "rgba(0,0,0,0.35)"; ctx.shadowBlur = 3;
        ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(e.x, e.y); ctx.stroke(); ctx.restore();
        let x = e.x, y = e.y;
        if (k && close) {
          x = cx - armR * Math.sin(th / 2) - armBack * Math.cos(th / 2);
          y = cy - armR * Math.cos(th / 2) + armBack * Math.sin(th / 2);
          D.line(ctx, e.x, e.y, x, y, col("text-dim"), 3);
        }
        T(ctx, k ? "鏡 B" : "鏡 A", k && close ? x : clamp(e.x + (k ? -18 : 18), px0 + 14, W - 19), y + (k && close ? 4 : 14),
          { size: 11, align: "center", maxWidth: 25 / zoom, color: col("text"), weight: "700" });
        if (k) hB.place(x, y);
      });
      AP.brassDisc(ctx, cx, cy, 4);
      drawFlag([1, 0, 0, 1], 1, false);
      // Keep enough radius for a small angular drag even at 30°.
      const so = S({ x: O.x - 9 * close * er.x, y: O.y - 9 * close * er.y });
      hO.place(so.x, so.y);
      const se = S(E);
      if (curV) {
        const pp = curV.path.map(S);
        PL.motion.flow(ctx, pp.map(p => [p.x, p.y]), (t % 2.4) * 120, { gap: 14, r: 2.2, color: rc });
        ctx.save(); ctx.globalAlpha = 0.6; D.line(ctx, pp[pp.length - 2].x, pp[pp.length - 2].y, S(curV.im.p).x, S(curV.im.p).y, rc, 1.2, [4, 4]); ctx.restore();
        for (let i = 0; i < pp.length - 1; i++) D.line(ctx, pp[i].x, pp[i].y, pp[i + 1].x, pp[i + 1].y, rc, 1);
      }
      eyeIcon(ctx, se.x, se.y, Math.atan2(cy - se.y, cx - se.x), 10);
      const q = 360 / sTh.get(), qi = Math.abs(q - Math.round(q)) < 1e-6;
      const ly = py0 + ph - 46;
      T(ctx, "像の数 N = "+N, px0 + 10, ly, { size: 12.5, color: col("accent-2"), weight: "700" });
      const count=qi&&N===Math.round(q)-1?"360°/θ − 1 = "+N:"360°/θ = "+fmt(q,2);
      T(ctx,count,px0+10,ly+19,{size:11,color:col("text")});
      if(curV) T(ctx,"反射 "+curV.im.seq.length+" 回",px0+10,ly+38,{size:11,color:col("text-dim")});
      // A 40 cm mirror can be shorter on screen than one fingertip. The
      // upper latch lifts vertically, the lower one projects behind the glass.
      G.foot = 0.015 * hp;
      G.lift = clamp(40 / zoom - 40 * s, 0, 16 / zoom);
      const rear = clamp(41 / zoom - (50 * s - G.foot - 3), 0, 24 / zoom);
      const gx = xm - 3;
      for (const [x, y, endY, color] of [[gx, yTopM - G.lift, yTopM, "accent"], [gx + rear, yBotM, yBotM, "accent-2"]]) {
        if (Math.hypot(gx - x, endY - y) < 3) continue;
        D.line(ctx, gx, endY, x, y, col(color), 2);
        AP.brassDisc(ctx, x, y, 3.5);
      }
      hPer.place(xp + G.foot, floorY - 8);
      hTop.place(gx, yTopM - G.lift); hBot.place(gx + rear, yBotM);
      rImg.set(d, 0); rImgH.set(Hc, 0); rNeed.set(Hc / 2, 1);
      rUse.set(Math.max(0, (u2 - u1) / s), 1); rN.set(N, 0); rQ.set(q, 2);
      if (headOK && footOK) vd.set("全身が見える：鏡で使っているのは " + fmt(Hc / 2, 1) + " cm（身長の半分）だけで、近づいても離れても同じ", "ok");
      else vd.set((yTopM>m1?"上端は最低 "+fmt((eCm+Hc)/2,1)+" cm。":"")+(yBotM<m2?"下端は最高 "+fmt(eCm/2,1)+" cm。":""),"warn");
    }
    cv.onResize(draw); draw();
    return { stop() { clock.stop(); cv.destroy(); }, rerender: draw };
  }});

  /* =====================================================================
     反射光的偏振（布魯斯特角）
     入射雷射是非偏振光：沿光線同時畫「點」（垂直入射面＝平行水面的振動 s）
     與「短線」（在入射面內的振動 p），大小代表振幅。反射與折射依菲涅耳公式分配；
     tan θ_B = n₂/n₁ 時 Rp = 0，反射光只剩點——完全偏振，且反射光 ⊥ 折射光。
     偏光片正面朝向觀察者：透光軸水平（φ = 0）讓 s 通過，鉛直（太陽眼鏡）擋掉 s。
     ===================================================================== */
  function fresnel(n1, n2, ti) {
    const st = n1 * Math.sin(ti) / n2;
    if (st >= 1) return { Rs: 1, Rp: 1, tt: Math.PI / 2 };
    const tt = Math.asin(st), ci = Math.cos(ti), ct = Math.cos(tt);
    const rs = (n1 * ci - n2 * ct) / (n1 * ci + n2 * ct), rp = (n2 * ci - n1 * ct) / (n2 * ci + n1 * ct);
    return { Rs: rs * rs, Rp: rp * rp, tt };
  }
  function polMarks(ctx, A, B, t, v, as, ap, alpha) {
    const dx = B.x - A.x, dy = B.y - A.y, len = Math.hypot(dx, dy);
    if (len < 20 || alpha < 0.02) return;
    const ux = dx / len, uy = dy / len, gap = 30, off = ((t * v) % gap + gap) % gap;
    const sc = isL() ? "#1565c0" : "#82b1ff", pc = isL() ? "#2e7d32" : "#a5d6a7";
    ctx.save(); ctx.globalAlpha = alpha;
    for (let d = off + 10; d < len - 8; d += gap) {
      const x = A.x + ux * d, y = A.y + uy * d;
      if (ap > 0.04) { ctx.strokeStyle = pc; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.moveTo(x - uy * 9 * ap, y + ux * 9 * ap); ctx.lineTo(x + uy * 9 * ap, y - ux * 9 * ap); ctx.stroke(); }
      if (as > 0.04) { ctx.fillStyle = sc; ctx.beginPath(); ctx.arc(x, y, 1.3 + 2.9 * as, 0, TAU); ctx.fill(); }
    }
    ctx.restore();
  }
  function beam(ctx, A, B, a, w) {
    if (a < 0.02) return;
    ctx.save(); ctx.strokeStyle = "rgba(255,45,35," + a.toFixed(3) + ")"; ctx.lineWidth = w || 2.2;
    ctx.shadowColor = "rgba(255,70,50,0.8)"; ctx.shadowBlur = 7;
    ctx.beginPath(); ctx.moveTo(A.x, A.y); ctx.lineTo(B.x, B.y); ctx.stroke(); ctx.restore();
  }

  PL.register("brewster-angle", { build(root) {
    const L = PL.ui.layout(root, { chrome: "quiet" });
    const cv = PL.canvas.create(L.canvasWrap,0.64,780,{minH:304});
    const sTh = PL.ui.slider(L.controls, { label: "入射角 θ₁", min: 10, max: 85, step: 0.5, value: 40, unit: "°", digits: 1, onInput: () => draw() });
    const sN = PL.ui.slider(L.controls, { label: "反射面の媒質の屈折率 n₂", min: 1.2, max: 2.42, step: 0.01, value: 1.33, digits: 2, onInput: () => draw() });
    const sP = PL.ui.slider(L.controls, { label: "偏光板の透過軸と水平のなす角 φ", min: 0, max: 180, step: 1, value: 0, unit: "°", digits: 0, onInput: () => draw() });
    const thB = () => Math.atan(sN.get()) / DEG;
    PL.ui.presets(L.controls, { label: "出題の場面", options: [
      { label: "水 n = 1.33", hint: "θ_B ≈ 53°", apply: () => { sN.set(1.33); draw(); } },
      { label: "ガラス n = 1.50", hint: "θ_B ≈ 56°", apply: () => { sN.set(1.5); draw(); } },
      { label: "ブリュースター角にする", hint: "tan θ_B = n₂/n₁", apply: () => { sTh.set(Math.round(thB() * 2) / 2); draw(); } },
      { label: "偏光サングラスをかける", hint: "透過軸が鉛直で、水平に振動するまぶしい光をさえぎる", apply: () => { sP.set(90); draw(); } }
    ]});
    PL.ui.note(L.controls, "青い点＝入射面に垂直（水面に平行）な振動、緑の短い線＝入射面の中の振動です。レーザーポインターを引くと入射角が変わり、偏光板の金色の取っ手を回すと照度計の値が変わります。");
    const vd = PL.ui.verdict(L.readouts.parentNode || L.readouts, { label: "—" });
    const rB = PL.ui.readout(L.readouts, { label: "ブリュースター角 θ_B = tan⁻¹ n₂", unit: "°" });
    const rT = PL.ui.readout(L.readouts, { label: "屈折角 θ_t", unit: "°" });
    const rAng = PL.ui.readout(L.readouts, { label: "反射光と屈折光のなす角", unit: "°" });
    const rR = PL.ui.readout(L.readouts, { label: "反射率 R（偏光していない光を入れた場合）", unit: "%" });
    const rPol = PL.ui.readout(L.readouts, { label: "反射光の偏光度", unit: "%" });
    const rI = PL.ui.readout(L.readouts, { label: "偏光板を通ったあとの明るさ（入射光に対して）", unit: "%" });
    const G = { X0: 0, ys: 0, pc: { x: 0, y: 0 } };
    const hLas = PL.ui.handle(cv, { slider: sTh, label: "レーザーポインター（入射角）", toValue: (x, y) => Math.atan2(Math.abs(x - G.X0), Math.max(1e-3, G.ys - y)) / DEG });
    const hPol = PL.ui.handle(cv, { slider: sP, label: "偏光板の取っ手（回す）", toValue: (x, y) => {
      const dx = G.pc.x - x, dy = G.pc.y - y;
      return Math.hypot(dx, dy) < 3 ? sP.get() : Math.atan2(Math.max(0, dy), dx) / DEG; } });
    const clock = PL.motion.clock(() => draw(), { ambient: true });

    function draw() {
      const { ctx, W, H } = cv; cv.clear(); D.bg(cv);
      const t = clock.t, light = isL();
      const dock = W < 680 || H < 394, benchY = Math.round(H * 0.93), X0 = Math.round(W * 0.42);
      const ys = Math.round(Math.max(H * 0.56, Math.min(170, H - 62)));
      const radius = H < 240 ? 20 : 24;
      G.X0 = X0; G.ys = ys;
      AP.labRoom(ctx, W, H, benchY);
      const n2 = sN.get(), th = sTh.get() * DEG, phi = sP.get() * DEG, tB = Math.atan(n2);
      const F = fresnel(1, n2, th), R = (F.Rs + F.Rp) / 2, tt = F.tt;
      const Iout = (F.Rs * Math.cos(phi) ** 2 + F.Rp * Math.sin(phi) ** 2) / 2;
      cv.state = { R, Iout, tt };
      // 介質：n 接近水時畫水槽，否則畫玻璃磚
      const bx0 = Math.round(W * 0.27), bx1 = W - 10;
      if (n2 < 1.4) {
        AP.water(ctx, bx0, ys, bx1 - bx0, benchY - ys, t, { flow: 3 });
        ctx.strokeStyle = light ? "rgba(60,100,130,0.85)" : "rgba(200,230,245,0.7)"; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(bx0, ys - 18); ctx.lineTo(bx0, benchY); ctx.lineTo(bx1, benchY); ctx.lineTo(bx1, ys - 18); ctx.stroke();
      } else {
        const gg = ctx.createLinearGradient(0, ys, 0, benchY);
        gg.addColorStop(0, light ? "rgba(170,215,232,0.75)" : "rgba(80,140,170,0.55)"); gg.addColorStop(1, light ? "rgba(130,190,215,0.85)" : "rgba(40,90,120,0.6)");
        ctx.fillStyle = gg; ctx.fillRect(bx0, ys, bx1 - bx0, benchY - ys);
        PL.theme.note(ctx, light ? "#a6d2e4" : "#2d5a72", bx0, ys, bx1 - bx0, benchY - ys);
        ctx.strokeStyle = "rgba(220,240,250,0.85)"; ctx.lineWidth = 1.5; ctx.strokeRect(bx0 + 0.5, ys + 0.5, bx1 - bx0 - 1, benchY - ys - 1);
      }
      D.line(ctx, bx0, ys, bx1, ys, light ? "rgba(20,80,130,0.9)" : "rgba(200,235,255,0.9)", 1.6);
      T(ctx, "空気 n₁ = 1.00", bx1 - 10, 24, { size: 11, align: "right", color: col("text-dim") });
      D.line(ctx, X0, ys - H * 0.36, X0, ys + H * 0.3, PL.theme.pale(0.45), 1, [4, 4]);

      const barrel = 30, rearX = X0 - (ys - 32) * Math.tan(th);
      const laserTop = PL.clamp(146 - rearX, 32, 56);
      const left = Math.min((ys - laserTop) / Math.cos(th), (X0 - 34) / Math.sin(th));
      const sensorTop = dock ? Math.min(65, ys - 102) : 24;
      const right = Math.min((ys - sensorTop) / Math.cos(th), (W - X0 - 42) / Math.sin(th));
      const Ll = Math.min(left - barrel, 0.42 * H), reach = Math.min(0.57 * H, right);
      const Lp = Math.max(36, reach - (dock ? 61 : 88));
      const las = { x: X0 - Ll * Math.sin(th), y: ys - Ll * Math.cos(th) }, P0 = { x: X0, y: ys };
      const ur = { x: Math.sin(th), y: -Math.cos(th) }, pc = { x: X0 + ur.x * Lp, y: ys + ur.y * Lp }, det = { x: X0 + ur.x * reach, y: ys + ur.y * reach };
      G.pc = pc;
      const tl = (benchY - ys) / Math.max(0.2, Math.cos(tt)), tEnd = { x: X0 + Math.sin(tt) * tl, y: ys + Math.cos(tt) * tl };
      // 光束與偏振記號：s 與 p 振幅各自依菲涅耳係數，畫面內各光束自己正規化
      const v = 60, aS = Math.sqrt(F.Rs), aP = Math.sqrt(F.Rp), mx = Math.max(aS, aP, 1e-6);
      const tS = Math.sqrt(1 - F.Rs), tP = Math.sqrt(1 - F.Rp), mt = Math.max(tS, tP, 1e-6);
      beam(ctx, las, P0, 1, 2.4);
      beam(ctx, P0, pc, 0.25 + 0.75 * Math.min(1, R * 4), 2);
      beam(ctx, pc, det, Math.min(1, Iout * 8), 1.8);
      beam(ctx, P0, tEnd, 0.35 + 0.65 * (1 - R), 2);
      polMarks(ctx, las, P0, t, v, 1, 1, 1);
      polMarks(ctx, P0, pc, t, v, aS / mx, aP / mx, 0.65 + 0.35 * Math.min(1, R * 5));
      polMarks(ctx, P0, tEnd, t, v / n2, tS / mt, tP / mt, 0.9);
      // 角度：θ₁、θ_t，以及反射光與折射光的夾角
      const incidentR = Math.min(34, Lp - radius - 5);
      arcA(ctx, X0, ys, incidentR, -Math.PI / 2 - th, -Math.PI / 2, col("text"));
      arcA(ctx, X0, ys, 34, Math.PI / 2 - tt, Math.PI / 2, col("text"));
      const angleLabel = (name, a, side, radius) => {
        const dx = side * Math.sin(a / 2), dy = side * Math.cos(a / 2);
        const labelR = side > 0 ? Math.min(61, benchY - ys - 7) : 66;
        const outside = Math.abs(labelR * dx) < 20;
        const x = X0 + (outside ? 72 * side : labelR * dx), y = ys + (outside ? 40 * side : labelR * dy);
        if (outside) D.line(ctx, x - 12 * side, y, X0 + radius * dx, ys + radius * dy, PL.theme.pale(.65), 1, [3,3]);
        T(ctx, name, x, y + 4, { size: 12, align: "center", color: col("text"), weight: "700" });
      };
      angleLabel("θ₁", th, -1, incidentR);
      angleLabel("θ_t", tt, 1, 34);
      T(ctx, mediumOf(n2) + " n₂ = " + n2.toFixed(2), bx1 - 10, H - ys < 84 || tEnd.x > bx1 - 124 ? H - 5 : benchY - 12,
        { size: 12, align: "right", color: col("text"), weight: "600" });
      const angR = -(Math.PI / 2 - th), angT = Math.PI / 2 - tt, between = 180 - (th + tt) / DEG, atB = Math.abs(th-tB)<=.250001*DEG;
      const exactB = F.Rp === 0;
      if (atB) {
        const k = 14, a = { x: Math.cos(angR) * k, y: Math.sin(angR) * k }, b = { x: Math.cos(angT) * k, y: Math.sin(angT) * k };
        ctx.save(); ctx.strokeStyle = PL.theme.ink(ctx, col("ok"), X0, ys); ctx.lineWidth = 1.6; ctx.beginPath();
        ctx.moveTo(X0 + a.x, ys + a.y); ctx.lineTo(X0 + a.x + b.x, ys + a.y + b.y); ctx.lineTo(X0 + b.x, ys + b.y); ctx.stroke(); ctx.restore();
      } else arcA(ctx, X0, ys, 20, angR, angT, col("warn"));
      const mid = (angR + angT) / 2;
      const behindLens = H < 286 && th > 25 * DEG;
      const readX = behindLens ? Math.max(X0 + 98, pc.x + 48) : X0 + Math.cos(mid) * 30 + 4;
      const readY = behindLens ? ys + 18 : ys + Math.sin(mid) * 30 + 4;
      if (behindLens) D.line(ctx, X0 + 22, ys + 6, readX - 5, readY - 4, PL.theme.pale(.65), 1, [3,3]);
      T(ctx, atB ? (exactB ? "90°" : "≈90°") : fmt(between, 0) + "°", readX, readY, { size: 12, color: atB ? col("ok") : col("warn"), weight: "700" });
      PL.motion.flow(ctx, [[las.x, las.y], [X0, ys]], t * 90, { gap: 18, r: 2, color: "#ffecb3" });
      AP.laser(ctx,las.x,las.y,Math.atan2(ys-las.y,X0-las.x),{len:barrel});
      // 偏光片（正面）與光度計
      AP.polarizer(ctx, pc.x, pc.y, radius, phi - Math.PI / 2);
      T(ctx,"検光子の軸 "+sP.get()+"°",bx1-10,45,{size:11.5,align:"right",color:col("text"),weight:"700"});
      const percent = v => (v > 0 && v < .0001 ? sci(100 * v, 2) : fmt(100 * v, 2)) + "%";
      const reading = percent(Iout), extended = reading.length > 6;
      const face = extended ? Math.min(112, W - 212) : 72;
      const meterX = H < 240 ? W - 126 - face / 2 : extended ? W / 2 - 7 : Math.min(X0 + 52, W - 150);
      const meter = dock ? { x: meterX, y: 24 } : det;
      if(dock){
        ctx.save();ctx.translate(det.x,det.y);ctx.rotate(th);
        D.rect(ctx,-10,-4,20,8,{fill:"#363a44",r:2,stroke:"#88909d"});
        D.line(ctx,-7,4,7,4,"#92d3a8",2);
        ctx.restore();
      }
      D.rect(ctx,meter.x-face/2,meter.y-15,face,30,{fill:"#363a44",r:4,stroke:"#88909d"});
      AP.lcd(ctx,meter.x-face/2+4,meter.y-11,face-8,22,reading,{align:"center",size:12});
      const box = { x: 44, y: ys + 26, w: Math.max(80, bx0 - 64), h: benchY - ys - 60 };
      if(box.h>84&&box.w>133) {
        const gr = PL.graph(cv, box, { x0: 0, x1: 90, y0: 0, y1: 1 });
        gr.frame({ title: "反射率と入射角", ylabel: "R", xticks: Object.assign([0, 30, 60, 90], { digits: 0 }), tickCount: 3 });
        const sc = light ? "#1565c0" : "#82b1ff", pcl = light ? "#2e7d32" : "#a5d6a7";
        gr.fn(x => fresnel(1, n2, x * DEG).Rs, { color: sc, width: 2 });
        gr.fn(x => fresnel(1, n2, x * DEG).Rp, { color: pcl, width: 2 });
        gr.vline(tB / DEG, { color: col("ok"), width: 1.2, dash: [4, 3] });
        gr.vline(th / DEG, { color: col("danger"), width: 1.4 });
        gr.label(15,.9,"Rs",{color:sc,size:11});
        gr.label(15,.7,"Rp",{color:pcl,size:11});
        gr.label(tB / DEG, 0.3, "θ_B", { color: col("ok"), size: 11, dx: 3, weight: "700" });
        for(const [v,color] of [[F.Rs,sc],[F.Rp,pcl]])
          D.disc(ctx,gr.X(th/DEG),gr.Y(v),3.5,{fill:color,stroke:col("text"),width:1});
      }else{
        const stack = bx0 < 132 || (H >= 240 && H - ys < 110);
        const lines=[[F.Rs,"Rs",light?"#1565c0":"#82b1ff"],[F.Rp,"Rp",light?"#2e7d32":"#a5d6a7"]];
        lines.forEach(([v,name,color],i)=>{
          const y = ys + (H < 240 ? 14 + i * 27 : stack ? 22 + i * (H - ys < 110 ? 28 : 44) : 34 + i * 42);
          const x = stack ? 31 : 17, w = bx0 - x - 12, barY = y + (stack ? -8 : 6);
          const style = {size:11,color,weight:"700"};
          if (stack) {
            T(ctx,name,7,y,style);
            T(ctx,percent(v),7,y+14,style);
          } else T(ctx,name+" "+percent(v),x,y,style);
          D.rect(ctx,x,barY,w,8,{fill:PL.theme.pale(.2),r:2});
          if(v>0)D.rect(ctx,x,barY,w*v,8,{fill:color});
        });
      }
      T(ctx,"θ_B = "+fmt(tB/DEG,1)+"°",12,24,{size:12,color:col("ok"),weight:"700"});
      hLas.place(las.x - (barrel - 1) * Math.sin(th), las.y - (barrel - 1) * Math.cos(th));
      hPol.place(pc.x + Math.sin(phi - Math.PI / 2) * (radius + 6), pc.y - Math.cos(phi - Math.PI / 2) * (radius + 6));
      const pol = (F.Rs - F.Rp) / (F.Rs + F.Rp);
      rB.set(tB / DEG, 1); rT.set(tt / DEG, 1); rAng.set(between, 1); rR.set(R * 100, 2); rPol.set(pol * 100, 1); rI.set(Iout * 100, 2);
      if (atB) {
        const state = exactB
          ? "ブリュースター角：反射光は入射面に垂直（水面に平行）な振動だけになり、完全に偏光する。しかも反射光 ⊥ 屈折光"
          : "入射角がブリュースター角に近く、反射光と屈折光はほぼ直交する。反射光はほぼ完全に偏光し、振動の大部分は入射面に垂直（水面に平行）になる";
        const glare = sP.get() === 90
          ? (exactB ? "。偏光板の透過軸が鉛直なので、まぶしい光は完全にさえぎられる" : "。透過軸が鉛直なので、偏光板がまぶしい光をほぼすべて遮る")
          : Iout < 0.002 ? "。偏光板を通った光の強さは入射光の 0.2% 未満" : "";
        vd.set(state + glare, "ok");
      }
      else vd.set("反射光は一部だけ偏光している（偏光度 " + fmt(pol * 100, 0) + "%）：入射角を" + (th < tB ? "もっと大きくして" : "もっと小さくして") + " θ_B = " + fmt(tB / DEG, 1) + "° にすると完全に偏光する", "info");
    }
    cv.onResize(draw); draw();
    return { stop() { clock.stop(); cv.destroy(); }, rerender: draw };
  }});

  /* =====================================================================
     四行程引擎（理想奧圖循環）
     曲軸角 0–720°：進氣 0–180、壓縮 180–360、動力 360–540、排氣 540–720。
     活塞位置用曲柄連桿的精確幾何；汽缸壓力：壓縮與膨脹走絕熱 PV^γ = 定值，
     上死點點火時等容加熱 Q入，下死點排氣門開時等容降壓（Q出 隨廢氣離開）。
     單缸排氣量 500 cm³，每循環 Q入 = 900 J，η = 1 − 1/r^(γ−1)。
     畫面放慢 30 倍，轉速仍與油門成正比。
     ===================================================================== */
  const P0 = 100, T1 = 300, VS = 500, GAM = 1.4, QIN = 900, RG = 8.314, LAM = 3.2, SLOW = 30;
  function otto(r) {
    const Vc = VS / (r - 1), V1 = VS + Vc, n = P0 * 1e3 * V1 * 1e-6 / (RG * T1);
    const T2 = T1 * Math.pow(r, GAM - 1), T3 = T2 + QIN / (n * 2.5 * RG);
    const P2 = P0 * Math.pow(r, GAM), P3 = P2 * T3 / T2, P4 = P3 / Math.pow(r, GAM), T4 = T3 / Math.pow(r, GAM - 1);
    const eta = 1 - Math.pow(r, 1 - GAM);
    return { Vc, V1, n, T2, T3, P2, P3, P4, eta, W: eta * QIN, Tex: T4 * Math.pow(P0 / P4, (GAM - 1) / GAM) };
  }
  const crankDisp = ph => { const a = ph * DEG; return (1 + LAM - (Math.cos(a) + Math.sqrt(LAM * LAM - Math.sin(a) ** 2))) / 2; };
  function engineState(ph, c) {
    const V = c.Vc + VS * crankDisp(ph);
    const comp = P0 * Math.pow(c.V1 / V, GAM), pw = c.P3 * Math.pow(c.Vc / V, GAM);
    let P, k;
    if (ph < 180) { P = P0; k = 0; }
    else if (ph < 360) { P = comp; k = 1; }
    // 理想等容加熱、放熱發生在死點，避免橫跨數度的平滑插值讓壓力離開 P–V 曲線。
    else if (ph < 540) { P = pw; k = 2; }
    else { P = P0; k = 3; }
    const Tk = k === 0 ? T1 : Math.max(k === 3 ? c.Tex : 0, P * 1e3 * V * 1e-6 / (c.n * RG));
    return { V, P, k, T: Tk };
  }
  const STROKES = [
    ["① 吸気行程", "吸気弁が開き、ピストンが下がって、ガソリン＋空気を吸いこむ", "#42a5f5"],
    ["② 圧縮行程", "2 つの弁が閉じ、ピストンが上がって混合気を圧縮する（はずみ車の慣性で動く）", "#ffa726"],
    ["③ 燃焼行程", "点火プラグで点火し、高温・高圧の気体がピストンを押し下げて外に仕事をする", "#ef5350"],
    ["④ 排気行程", "排気弁が開き、ピストンが上がって排気ガスを押し出す（Q出 を持ち去る）", "#9e9e9e"]
  ];

  PL.register("four-stroke-engine", { build(root) {
    const L = PL.ui.layout(root, { chrome: "quiet" });
    const cv = PL.canvas.create(L.canvasWrap,0.66,780,{minH:350});
    const sRpm = PL.ui.slider(L.controls, { label: "回転数（アクセル）", min: 800, max: 6000, step: 100, value: 2400, unit: "rpm", digits: 0, onInput: () => draw() });
    const sR = PL.ui.slider(L.controls, { label: "圧縮比 r = V最大 / V最小", min: 6, max: 12, step: 0.5, value: 9, digits: 1, onInput: () => draw() });
    PL.ui.presets(L.controls, { label: "場面", options: [
      { label: "アイドリング 800 rpm", apply: () => { sRpm.set(800); draw(); } },
      { label: "全開 6000 rpm", hint: "1 サイクルの仕事は同じで、1 秒あたりのサイクル数が増える → 仕事率が大きくなる", apply: () => { sRpm.set(6000); draw(); } },
      { label: "低い圧縮比 r = 6", apply: () => { sR.set(6); draw(); } },
      { label: "高い圧縮比 r = 12", hint: "圧縮比が大きいほど理想的な効率は高い", apply: () => { sR.set(12); draw(); } }
    ]});
    PL.ui.note(L.controls, "吸気管のアクセルレバーを直接引くと回転数が変わります。はずみ車をつかむと手でクランク軸をゆっくり回せるので、4 つの行程を 1 つずつ見られます。外に仕事をするのは燃焼行程だけで、残りの 3 つの行程ははずみ車の慣性で進みます。");
    const vd = PL.ui.verdict(L.readouts.parentNode || L.readouts, { label: "—" });
    const dv = PL.ui.derived(L.canvasWrap.parentNode, [
      { label: "Q入（1 サイクル）", unit: "J" }, { label: "W = Q入 − Q出", unit: "J" }, { label: "Q出（排気ガス＋冷却）", unit: "J" }, { label: "η = W / Q入", unit: "%" }]);
    const rS = PL.ui.readout(L.readouts, { label: "いまの行程" });
    const rA = PL.ui.readout(L.readouts, { label: "クランク軸の角度（1 サイクル 720°）", unit: "°" });
    const rP = PL.ui.readout(L.readouts, { label: "シリンダーの中の圧力", unit: "kPa" });
    const rE = PL.ui.readout(L.readouts, { label: "理想的な効率 η", unit: "%" });
    const rW = PL.ui.readout(L.readouts, { label: "出力 P = W(J) × rpm / 120000", unit: "kW" });
    let phi = 30, therm = 0, grabbed = false;
    const G = { cx: 0, cy: 0, piv: { x: 0, y: 0 } };
    const hThr = PL.ui.handle(cv, { slider: sRpm, label: "アクセルレバー（回転数）", toValue: (x, y) => {
      const a = Math.atan2(x - G.piv.x, G.piv.y - y) / DEG; return 800 + clamp(a / 80, 0, 1) * 5200; } });
    const hCr = PL.ui.handle(cv, { label: "はずみ車（手でクランク軸を回す）", onGrab: () => { grabbed = true; }, onRelease: () => { grabbed = false; },
      onDrag: (x, y) => {
        const a = (Math.atan2(x - G.cx, G.cy - y) / DEG + 360) % 360;
        let c = Math.floor(phi / 360) * 360 + a;
        if (c - phi > 180) c -= 360; if (phi - c > 180) c += 360;
        phi = ((c % 720) + 720) % 720; draw();
      } });
    const clock = PL.motion.clock((dt) => draw(dt), { ambient: true });

    function draw(dt) {
      const { ctx, W, H: canvasH } = cv; cv.clear(); D.bg(cv);
      const H=canvasH-38;
      const rpm = sRpm.get(), r = sR.get(), c = otto(r), t = clock.t, light = isL();
      if (dt > 0 && !grabbed) phi = (phi + dt * 6 * rpm / SLOW) % 720;
      const st = engineState(phi, c);
      if (dt > 0) therm += dt * Math.sqrt(st.T / 300);
      const benchY = Math.round(H * 0.95);
      AP.labRoom(ctx, W, canvasH, benchY);
      // ---------- 引擎剖面 ----------
      const ex = Math.round(W * 0.25), bw = Math.min(H * 0.2, W * 0.16), wall = bw * 0.28;
      const Cy = H * 0.79, cr = H * 0.076, lr = cr * LAM, pistonH = H * 0.075;
      const crownT = Cy - cr - lr - H * 0.05, hc = 2 * cr / (r - 1), yc = crownT - hc;
      const a = phi * DEG, pin = { x: ex + cr * Math.sin(a), y: Cy - cr * Math.cos(a) };
      const yPin = Cy - (cr * Math.cos(a) + Math.sqrt(lr * lr - (cr * Math.sin(a)) ** 2)), yCrown = yPin - H * 0.05;
      const blockBot = crownT + 2 * cr + pistonH + 6, xl = ex - bw / 2, xr = ex + bw / 2, headTop = yc - H * 0.085;
      G.cx = ex; G.cy = Cy;
      // 曲軸箱
      const ck = ctx.createLinearGradient(0, blockBot, 0, Cy + cr * 1.8);
      ck.addColorStop(0, "rgb(70,76,86)"); ck.addColorStop(1, "rgb(40,44,52)");
      AP.rrPath(ctx, xl - wall - 10, blockBot - 4, bw + 2 * wall + 20, Cy + cr * 1.8 - blockBot, 16); ctx.fillStyle = ck; ctx.fill();
      ctx.fillStyle = "rgb(26,29,35)"; AP.rrPath(ctx, xl - wall, blockBot, bw + 2 * wall, Cy + cr * 1.65 - blockBot, 12); ctx.fill();
      AP.flywheel(ctx, ex, Cy, cr * 1.5, a, cr * 1.24, 6);
      // 曲柄臂＋配重、連桿
      ctx.save(); ctx.lineCap = "round";
      // 配重在曲柄銷的對面（畫布角度：銷在 a − π/2，配重在 a + π/2）
      ctx.fillStyle = "rgb(120,128,140)"; ctx.beginPath(); ctx.moveTo(ex, Cy); ctx.arc(ex, Cy, cr * 0.8, a + Math.PI / 2 - 1, a + Math.PI / 2 + 1); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = "rgb(150,158,170)"; ctx.lineWidth = 13; ctx.beginPath(); ctx.moveTo(ex, Cy); ctx.lineTo(pin.x, pin.y); ctx.stroke();
      ctx.strokeStyle = "rgb(60,66,76)"; ctx.lineWidth = 11; ctx.beginPath(); ctx.moveTo(pin.x, pin.y); ctx.lineTo(ex, yPin); ctx.stroke();
      ctx.strokeStyle = "rgb(176,184,196)"; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(pin.x, pin.y); ctx.lineTo(ex, yPin); ctx.stroke();
      ctx.restore();
      AP.brassDisc(ctx, pin.x, pin.y, 5); AP.brassDisc(ctx, ex, Cy, 6);
      // 汽缸壁（含冷卻水套：帶走一部分 Q出）
      AP.steel(ctx, xl - wall, yc, wall, blockBot - yc); AP.steel(ctx, xr, yc, wall, blockBot - yc);
      [xl - wall * 0.65, xr + wall * 0.25].forEach(jx => {
        ctx.fillStyle = "rgba(66,165,245,0.7)"; ctx.fillRect(jx, yc + 6, wall * 0.4, blockBot - yc - 18);
        PL.motion.flow(ctx, [[jx + wall * 0.2, blockBot - 14], [jx + wall * 0.2, yc + 8]], t * 18, { gap: 12, r: 1.4, color: "#e3f2fd", glow: false });
      });
      // 汽缸內氣體：顏色隨溫度
      const hot = clamp((st.T - 300) / 2400, 0, 1);
      ctx.fillStyle = st.k === 3 ? "rgba(150,150,150,0.35)" : st.k === 2 ? "rgba(255," + Math.round(150 - 70 * hot) + ",40," + (0.18 + 0.45 * hot).toFixed(2) + ")" : "rgba(120,200,255,0.28)";
      ctx.fillRect(xl, yc, bw, Math.max(0, yCrown - yc));
      if (phi > 358 && phi < 440) {
        const gl = ctx.createRadialGradient(ex, yc, 2, ex, yc, bw * 0.9), k = 1 - (phi - 358) / 82;
        gl.addColorStop(0, "rgba(255,240,170," + (0.9 * k).toFixed(2) + ")"); gl.addColorStop(1, "rgba(255,120,30,0)");
        ctx.save(); ctx.beginPath(); ctx.rect(xl, yc, bw, yCrown - yc); ctx.clip(); ctx.fillStyle = gl; ctx.fillRect(xl, yc, bw, yCrown - yc); ctx.restore();
      }
      // 氣體分子：進氣時逐漸進來、排氣時逐漸被推出；速率隨 √T
      const NM = 44, nVis = st.k === 0 || st.k === 3 ? Math.round(NM * (st.V / c.V1)) : NM, rnd = seeded(11);
      for (let i = 0; i < NM; i++) {
        const u0 = rnd(), v0 = rnd(), au = 0.5 + rnd(), av = 0.5 + rnd();
        if (i >= nVis) continue;
        const x = xl + 4 + tri(u0 + au * therm * 0.6) * (bw - 8), y = yc + 3 + tri(v0 + av * therm * 0.6) * Math.max(1, yCrown - yc - 6);
        ctx.fillStyle = st.k === 3 ? "#757575" : st.k === 2 ? (hot > 0.45 ? "#ff6d00" : "#bf360c") : i % 5 === 0 ? "#ff8f00" : light ? "#0277bd" : "#4fc3f7";
        ctx.beginPath(); ctx.arc(x, y, 2.2, 0, TAU); ctx.fill();
      }
      // 活塞
      AP.steel(ctx, xl + 1, yCrown, bw - 2, pistonH);
      ctx.fillStyle = "rgba(20,24,30,0.6)"; [5, 9, 13].forEach(k => ctx.fillRect(xl + 1, yCrown + k, bw - 2, 1.5));
      AP.brassDisc(ctx, ex, yPin, 5);
      // 汽缸頭、進排氣道、氣門與彈簧、火星塞
      AP.steel(ctx, xl - wall, headTop, bw + 2 * wall, yc - headTop);
      const portY = yc - H * 0.045, vxI = ex - bw * 0.27, vxE = ex + bw * 0.27, pW = bw * 0.2;
      const liftI = phi < 180 ? Math.sin(phi * DEG) : 0, liftE = phi >= 540 ? Math.sin((phi - 540) * DEG) : 0;
      cv.state = { phi, liftI, liftE, therm, hot, nVis, stroke: st.k, volume: st.V, pressure: st.P, work: c.W };
      const intakeGas = light ? "rgb(150,205,240)" : "rgb(70,130,170)", exGas = "rgb(120,120,120)";
      [[vxI, xl - wall - bw * 0.85, intakeGas], [vxE, xr + wall + bw * 0.75, exGas]].forEach(([vx, endX, gc]) => {
        ctx.save(); ctx.lineCap = "butt"; ctx.lineJoin = "round";
        ctx.strokeStyle = "rgb(58,62,70)"; ctx.lineWidth = pW + 8;
        ctx.beginPath(); ctx.moveTo(vx, yc); ctx.lineTo(vx + (endX < vx ? -8 : 8), portY); ctx.lineTo(endX, portY); ctx.stroke();
        ctx.strokeStyle = gc; ctx.lineWidth = pW;
        ctx.beginPath(); ctx.moveTo(vx, yc + 1); ctx.lineTo(vx + (endX < vx ? -8 : 8), portY); ctx.lineTo(endX, portY); ctx.stroke();
        ctx.restore();
      });
      if (liftI > 0.05) PL.motion.flow(ctx, [[xl - wall - bw * 0.85, portY], [vxI - 8, portY], [vxI, yc]], t * 70, { gap: 9, r: 2, color: light ? "#0277bd" : "#b3e5fc", glow: false });
      if (liftE > 0.05) PL.motion.flow(ctx, [[vxE, yc], [vxE + 8, portY], [xr + wall + bw * 0.75, portY]], t * 70, { gap: 9, r: 2.2, color: "#e0e0e0", glow: false });
      [[vxI, liftI], [vxE, liftE]].forEach(([vx, lf]) => {
        const vy = yc + lf * H * 0.022, sTop = headTop - H * 0.06;
        D.spring(ctx, vx, sTop, vx, headTop - 2, 5, 5, "#b0bec5");
        AP.steel(ctx, vx - 1.5, sTop, 3, vy - sTop);
        ctx.fillStyle = "rgb(150,158,170)"; ctx.beginPath(); ctx.moveTo(vx - pW * 0.65, vy); ctx.lineTo(vx + pW * 0.65, vy); ctx.lineTo(vx + 2, vy - 6); ctx.lineTo(vx - 2, vy - 6); ctx.closePath(); ctx.fill();
      });
      const plugTop = headTop - H * 0.07;
      const ce = ctx.createLinearGradient(ex - 5, 0, ex + 5, 0); ce.addColorStop(0, "#d7d7d7"); ce.addColorStop(0.5, "#ffffff"); ce.addColorStop(1, "#bdbdbd");
      ctx.fillStyle = ce; ctx.fillRect(ex - 5, plugTop, 10, headTop - plugTop + 2);
      AP.steel(ctx, ex - 8, headTop - 4, 16, 8);
      ctx.fillStyle = "rgb(90,96,104)"; ctx.fillRect(ex - 1.5, headTop + 4, 3, yc - headTop - 2);
      if (phi > 352 && phi < 366) {
        ctx.save(); ctx.strokeStyle = "rgba(255,255,210,1)"; ctx.shadowColor = "#fff59d"; ctx.shadowBlur = 14; ctx.lineWidth = 2;
        for (let i = 0; i < 8; i++) { const b = i * TAU / 8 + t * 9; ctx.beginPath(); ctx.moveTo(ex, yc + 3); ctx.lineTo(ex + Math.cos(b) * 10, yc + 3 + Math.sin(b) * 8); ctx.stroke(); }
        ctx.restore();
      }
      // 油門：進氣管上的節氣門（蝶形閥）與拉桿
      const f = (rpm - 800) / 5200, tx = xl - wall - bw * 0.5, fa = f * 80 * DEG;
      ctx.save(); ctx.strokeStyle = "rgb(40,44,52)"; ctx.lineWidth = 3; ctx.beginPath();
      ctx.moveTo(tx - Math.sin(fa) * pW * 0.5, portY - Math.cos(fa) * pW * 0.5); ctx.lineTo(tx + Math.sin(fa) * pW * 0.5, portY + Math.cos(fa) * pW * 0.5); ctx.stroke(); ctx.restore();
      const piv = { x: tx, y: portY - pW / 2 - 4 }, tip = { x: piv.x + Math.sin(fa) * 30, y: piv.y - Math.cos(fa) * 30 };
      G.piv = piv;
      ctx.save(); ctx.strokeStyle = "rgb(200,60,50)"; ctx.lineWidth = 4; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(piv.x, piv.y); ctx.lineTo(tip.x, tip.y); ctx.stroke(); ctx.restore();
      AP.brassDisc(ctx, piv.x, piv.y, 3.5);
      T(ctx, "アクセル", Math.max(25,piv.x-20),W<470?piv.y-40:piv.y-8, { size: 10.5, align: "center", color: col("text"), weight: "600" });
      T(ctx, "混合気", Math.max(7,xl - wall - bw * 0.85), portY + pW / 2 + 16, { size: 10.5, color: col("text-dim") });
      T(ctx, "排気ガス", xr + wall + bw * 0.66, portY + pW / 2 + 16, { size: 10.5, align: "right", color: col("text-dim") });
      T(ctx,"点火プラグ",vxE+8,plugTop+2,{size:10.5,maxWidth:W*.482-vxE-8,color:col("text-dim")});
      T(ctx, "ピストン", xl - wall - (W<550?6:12), yc + H*.209, { size: 10.5, align:"right",color: col("text-dim") });
      T(ctx, "はずみ車", W<470?ex-cr*1.87:ex+cr*2.42,Cy+4,{size:10.5,align:W<470?"right":"left",maxWidth:W<470?ex-cr*1.87-3:W*.52-ex-cr*2.42,color:col("text-dim")});
      const dir = st.k === 0 || st.k === 2 ? 1 : -1;
      const lineY=yc+H*.146;
      D.arrow(ctx,xl-wall-27,lineY-(dir+1)*12,xl-wall-27,lineY+(dir-1)*12,{color:STROKES[st.k][2],width:2.4,head:8});
      T(ctx,STROKES[st.k][0],12,21,{size:14.5,color:STROKES[st.k][2],weight:"700"});
      const short=["下降して混合気を吸入","上昇して混合気を圧縮","燃焼ガスでピストンが下降","上昇して排気"];
      T(ctx,W<650?short[st.k]:STROKES[st.k][1],12,41,{size:11,color:col("text")});
      T(ctx,fmt(phi,0)+"°",W*.457,21,{size:11.5,align:"right",color:col("text")});
      // 窄版把兩個時間讀數排在汽缸圖下緣，與進氣、點火及壓力刻度分開。
      const small=W<620;
      T(ctx,rpm+" rpm",small?6:12,small?H-10:H*.65,{size:11,color:col("text")});
      T(ctx,"スロー再生 1/30",small?W*.505:12,small?H-10:H*.71,{size:10,align:small?"right":"left",color:col("text-dim"),maxWidth:small?W*.291:W*.2});

      // ---------- P–V 圖 ----------
      const gx = Math.round(W * (small?.555:.53)), gy = Math.round(H * 0.092), gw = Math.round(W * (small?.415:.44)), gh = Math.round(H * 0.35);
      const gr = PL.graph(cv, { x: gx, y: gy, w: gw, h: gh }, { x0: 0, x1: 600, y0: 0, y1: 12 });
      gr.frame({xlabel:"V (cm³)",ylabel:"P (MPa)",yticks:small?Object.assign([0,4,8,12],{digits:0}):undefined,tickCount:4});
      T(ctx,small?"P–V · 面積 = W":"P–V グラフ（理想的なオットーサイクル）",gx+gw/2,gy-6,{size:11,weight:"700",align:"center",maxWidth:gw,color:col("text")});
      const comp = [], exp = [];
      for (let i = 0; i <= 48; i++) { const V = c.Vc + (c.V1 - c.Vc) * i / 48; comp.push([V, P0 * Math.pow(c.V1 / V, GAM) / 1e3]); exp.push([V, c.P3 * Math.pow(c.Vc / V, GAM) / 1e3]); }
      ctx.save(); ctx.beginPath(); ctx.rect(gx, gy, gw, gh); ctx.clip(); ctx.beginPath();
      exp.forEach((p, i) => i ? ctx.lineTo(gr.X(p[0]), gr.Y(p[1])) : ctx.moveTo(gr.X(p[0]), gr.Y(p[1])));
      for (let i = comp.length - 1; i >= 0; i--) ctx.lineTo(gr.X(comp[i][0]), gr.Y(comp[i][1]));
      ctx.closePath(); ctx.fillStyle = "rgba(239,83,80,0.18)"; ctx.fill(); ctx.restore();
      gr.curve([[c.Vc, P0 / 1e3], [c.V1, P0 / 1e3]], { color: "#42a5f5", width: 2 });
      gr.curve(comp, { color: "#ffa726", width: 2 });
      gr.curve([[c.Vc, c.P2 / 1e3], [c.Vc, c.P3 / 1e3]], { color: "#ef5350", width: 2, dash: [4, 3] });
      gr.curve(exp, { color: "#ef5350", width: 2.2 });
      gr.curve([[c.V1, c.P4 / 1e3], [c.V1, P0 / 1e3]], { color: "#9e9e9e", width: 2, dash: [4, 3] });
      gr.label(c.Vc, c.P3 / 1e3, "点火 Q入", { dx: small?gx+gw-61-gr.X(c.Vc):12,dy: small?gy+36-gr.Y(c.P3/1e3):12, size: 10.5, color: col("danger"), weight: "700" });
      gr.label(c.V1, c.P4 / 1e3, "Q出", { dx: -28, dy: -31, size: 10.5, color: col("text-dim"), weight: "700" });
      if(!small)gr.label(317,3.3, "面積 = W", { dx: -20, size: 11, color: col("danger"), weight: "700" });
      gr.dot(st.V, st.P / 1e3, { r: 5, color: STROKES[st.k][2], glow: STROKES[st.k][2] });
      // 行程時間軸：曲軸轉兩圈完成一個循環
      const ty = gy + gh + 34, sw = gw / 4;
      STROKES.forEach((s, i) => {
        D.rect(ctx, gx + i * sw + 1, ty, sw - 2, 16, { fill: s[2], r: 3 });
        T(ctx, s[0].slice(2, 4), gx + i * sw + sw / 2, ty + 12, { size: 10.5, align: "center", color: "#ffffff", weight: "700" });
      });
      const mx = gx + gw * phi / 720;
      D.arrow(ctx, mx, ty - 10, mx, ty - 1, { color: col("text"), width: 2, head: 6 });
      T(ctx, W < 700 ? "1 回転目" : "クランク軸 1 回転目", gx + gw * 0.25, ty + 30, { size: 10.5, align: "center", color: col("text-dim") });
      T(ctx, W < 700 ? "2 回転目" : "2 回転目（1 サイクル = 2 回転）", gx + gw * 0.75, ty + 30, { size: 10.5, align: "center", color: col("text-dim") });
      // 每循環能量流
      const ey=ty+46,eh=Math.min(H-ey-8,125),bx=gx+12,bwid=gw-24;
      if(eh>=56){
        AP.infoCard(ctx,gx,ey,gw,eh);
        T(ctx,"1 周期の吸熱 Q入 = "+QIN+" J",gx+gw/2,ey+18,{size:11,align:"center",maxWidth:gw-7,color:col("text"),weight:"700"});
        D.rect(ctx,bx,ey+25,bwid*c.eta,10,{fill:"#43a047",r:3});
        D.rect(ctx,bx+bwid*c.eta+2,ey+25,bwid*(1-c.eta)-2,10,{fill:"#9e9e9e",r:3});
        T(ctx,"W="+fmt(c.W,0)+" J",gx+7,ey+52,{size:11,maxWidth:gw*.45-9,color:col("ok"),weight:"700"});
        T(ctx,"Q出 = "+fmt(QIN-c.W,0)+" J",gx+gw-7,ey+52,{size:10.5,maxWidth:gw*.55-9,align:"right",color:col("text"),weight:"700"});
        if(eh>=81)T(ctx,"理想効率 η = "+fmt(c.eta*100,1)+"%",bx,ey+73,{size:10.5,color:col("text")});
        if(eh>=107)T(ctx,"r = "+fmt(r,1),bx,ey+96,{size:11,color:col("text")});
      }

      // 每秒 0–50 次做功行程（曲軸兩圈一次）。同角度定格也能比較作功頻率和功率。
      const firing=rpm/120, strip=W*.45, sx=12, sy=H+16;
      D.rect(ctx,4,H,W-8,34,{fill:"#142b40",r:7});
      D.rect(ctx,sx,sy-5,strip,10,{fill:"#3d556b",r:3});
      D.rect(ctx,sx,sy-5,strip*firing/50,10,{fill:"#68ded0",r:3});
      for(let n=1;n<10;n++){
        const u=sx+strip*n/10;
        D.line(ctx,u,sy-5,u,sy+5,"#172f42",1.7);
      }
      T(ctx,"毎秒 "+fmt(firing,1)+" 回",W*.56,sy+4,{size:12,align:"left",maxWidth:W*.203,weight:"700",color:"#8bf6df"});
      T(ctx,fmt(firing*c.W/1000,2)+" kW",W-11,sy+4,{size:12,align:"right",maxWidth:W*.188,weight:"700",color:"#fff"});
      hThr.place(tip.x, tip.y);
      hCr.place(pin.x, pin.y);
      const kw = c.W * rpm / 120 / 1000;
      rS.set(STROKES[st.k][0].slice(2)); rA.set(phi, 0); rP.set(st.P, 0); rE.set(c.eta * 100, 1); rW.set(kw, 2);
      dv.set(0, QIN, 0); dv.set(1, c.W, 0); dv.set(2, QIN - c.W, 0); dv.set(3, c.eta * 100, 1);
      vd.set(st.k === 2 ? "燃焼行程：燃えたガスがピストンを押す。4 つの行程で外に仕事をするのはこれだけ（内部エネルギー → 力学的エネルギー）"
        : st.k === 1 ? "圧縮行程：はずみ車の慣性でピストンが上がり、外から気体に仕事をするので、混合気の温度が上がる"
          : st.k === 0 ? "吸気行程：ピストンが下がって混合気を吸いこむ。はずみ車の慣性で動く" : "排気行程：排気ガスが使えない熱 Q出 を持って出ていくので、η は 100% になれない",
        st.k === 2 ? "ok" : st.k === 3 ? "warn" : "info");
    }
    cv.onResize(() => draw()); draw();
    return {
      resetScene() { phi = 30; therm = 0; grabbed = false; },
      stop() { clock.stop(); cv.destroy(); }, rerender: () => draw()
    };
  }});

  /* =====================================================================
     布朗運動與擴散
     左：顯微鏡視野。花粉顆粒的位移每一步取 √(2D·Δt) × 常態亂數，
     D = kT / (6πηa)（斯托克斯—愛因斯坦），水的黏滯係數 η 隨溫度下降。
     藍點是「示意放大」的水分子，只表達「被四面八方撞擊」；真正的分子小到看不見。
     右：墨水在靜水中擴散（D_墨 約 4×10⁻¹⁰ m²/s 並隨 T/η 變大），
     ⟨x²⟩ 隨時間成直線：⟨x²⟩ = 2Dt，所以擴散距離 ∝ √t。
     ===================================================================== */
  const KB = 1.380649e-23, M_H2O = 18.015 * 1.66054e-27;
  const etaW = TK => 2.414e-5 * Math.pow(10, 247.8 / (TK - 140));
  const dGrain = (TK, a) => KB * TK / (6 * Math.PI * etaW(TK) * a * 1e-6) * 1e12;   // μm²/s
  const dInk = TK => 4e-10 * (TK / 293.15) * (etaW(293.15) / etaW(TK));             // m²/s

  PL.register("brownian-diffusion", { build(root) {
    const L = PL.ui.layout(root, { chrome: "quiet" });
    const cv = PL.canvas.create(L.canvasWrap,0.62,780,{minH:324});
    const sT = PL.ui.slider(L.controls, { label: "水温 T", min: 0, max: 100, step: 1, value: 20, unit: "°C", digits: 0, onInput: () => { resetInk(); draw(); } });
    const sA = PL.ui.slider(L.controls, { label: "花粉の粒子の半径 a", min: 0.5, max: 3, step: 0.1, value: 1, unit: "μm", digits: 1, onInput: () => draw() });
    PL.ui.presets(L.controls, { label: "比べる", options: [
      { label: "氷水 0 °C", apply: () => { sT.set(0); resetInk(); draw(); } },
      { label: "室温 20 °C", apply: () => { sT.set(20); resetInk(); draw(); } },
      { label: "湯 80 °C", hint: "分子が速く、粘性が小さい → はげしく動き、速く拡散する", apply: () => { sT.set(80); resetInk(); draw(); } },
      { label: "大きい粒子 3 μm", hint: "大きいほど、当たり方がかたよりにくい", apply: () => { sA.set(3); draw(); } },
      { label: "小さい粒子 0.5 μm", apply: () => { sA.set(0.5); draw(); } }
    ]});
    const cz = PL.ui.causality(L.controls, { title: "何が何を決めるか", rows: [
      { name: "温度 T ↑", note: "分子の平均の運動エネルギー ½mv² = 3/2 kT は温度だけで決まる" },
      { name: "粒子の半径 a ↓", note: "粒子が小さいほど、いろいろな向きからの衝突が打ち消し合いにくい" }] });
    const vd = PL.ui.verdict(L.readouts.parentNode || L.readouts, { label: "—" });
    const rKE = PL.ui.readout(L.readouts, { label: "水分子の平均の運動エネルギー 3/2 kT", unit: "×10⁻²¹ J" });
    const rV = PL.ui.readout(L.readouts, { label: "水分子の二乗平均速度", unit: "m/s" });
    const rD = PL.ui.readout(L.readouts, { label: "粒子の拡散係数 D", unit: "μm²/s" });
    const rX = PL.ui.readout(L.readouts, { label: "10 秒間の粒子の二乗平均変位 √(2D·10 s)", unit: "μm" });
    const rDi = PL.ui.readout(L.readouts, { label: "インクの拡散係数", unit: "×10⁻¹⁰ m²/s" });

    const RF = 20, rnd = seeded(5);
    const grains = [[-7, -5], [8, 3], [1, 10]].map(p => ({ x: p[0], y: p[1], tr: [] }));
    const mols = Array.from({ length: 120 }, () => { const a = rnd() * TAU, rr = Math.sqrt(rnd()) * RF, b = rnd() * TAU; return { x: rr * Math.cos(a), y: rr * Math.sin(a), dx: Math.cos(b), dy: Math.sin(b) }; });
    let flashes = [], ink = [], inkT = 0, hist = [], lastS = 0, held = false;
    const HX = 50, HY = 20;   // 局部水域：寬 100 mm、深 40 mm；高溫時也讓處於水平方向中央的墨滴有足夠空間
    function resetInk() { const r2 = seeded(9); ink = Array.from({length:260},()=>{
        const x=(r2()-.5)*1.2;
        return {x,y:(r2()-.5)*1.2,x0:x};
      }); inkT = 0; hist = [[0, 0]]; lastS = 0; }
    resetInk();
    const G = { mx: 0, my: 0, pu: 1, th: { x: 0, y0: 0, y1: 1 } };
    const hTh = PL.ui.handle(cv, { slider: sT, label: "温度計（液柱を引いて水温を変える）", toValue: (x, y) => 100 * (G.th.y1 - y) / (G.th.y1 - G.th.y0) });
    const hG = PL.ui.handle(cv, { slider: sA, label: "花粉の粒子のふち（引いて大きさを変える）", onGrab: () => { held = true; }, onRelease: () => { held = false; },
      toValue: (x, y) => (Math.hypot(x - (G.mx + grains[0].x * G.pu), y - (G.my + grains[0].y * G.pu)) - 4) / G.pu });

    function step(dt) {
      const TK = sT.get() + 273.15, a = sA.get(), Dg = dGrain(TK, a), k = Math.sqrt(2 * Dg * dt * 10);
      grains.forEach((g, i) => {
        if (!(i === 0 && held)) { g.x += k * gauss(); g.y += k * gauss(); }
        const rr = Math.hypot(g.x, g.y), lim = RF - a - 0.5; if (rr > lim) { g.x *= lim / rr; g.y *= lim / rr; }
        g.tr.push([g.x, g.y]); if (g.tr.length > 300) g.tr.shift();
      });
      const vm = 26 * Math.sqrt(TK / 293);
      mols.forEach(m => {
        m.x += m.dx * vm * dt; m.y += m.dy * vm * dt;
        if (Math.random() < dt * 3) { const b = Math.random() * TAU; m.dx = Math.cos(b); m.dy = Math.sin(b); }
        if (Math.hypot(m.x, m.y) > RF) { m.x *= -0.97; m.y *= -0.97; }
        grains.forEach(g => {
          const qx = m.x - g.x, qy = m.y - g.y, q = Math.hypot(qx, qy);
          if (q < a + 0.25 && q > 1e-6) {
            const nx = qx / q, ny = qy / q, dd = m.dx * nx + m.dy * ny;
            if (dd < 0) { m.dx -= 2 * dd * nx; m.dy -= 2 * dd * ny; flashes.push({ x: g.x + nx * a, y: g.y + ny * a, life: 0.22, g }); }
            m.x = g.x + nx * (a + 0.26); m.y = g.y + ny * (a + 0.26);
          }
        });
      });
      flashes.forEach(f => { f.life -= dt; }); flashes = flashes.filter(f => f.life > 0).slice(-60);
      const idt = dt * 3600, kk = Math.sqrt(2 * dInk(TK) * idt) * 1e3;
      ink.forEach(p => {
        p.x += kk * gauss(); p.y += kk * gauss();
        if (p.x > HX) p.x = 2 * HX - p.x; if (p.x < -HX) p.x = -2 * HX - p.x;
        if (p.y > HY) p.y = 2 * HY - p.y; if (p.y < -HY) p.y = -2 * HY - p.y;
      });
      inkT += idt;
      if (inkT - lastS >= 900) { lastS = inkT; hist.push([inkT / 3600, ink.reduce((s, p) => s + (p.x-p.x0)**2, 0) / ink.length]); }
      if (inkT > 12 * 3600) resetInk();
    }
    const clock = PL.motion.clock((dt) => { if (dt > 0) step(Math.min(dt, 0.05)); draw(); }, { ambient: true });

    function draw() {
      const { ctx, W, H } = cv; cv.clear(); D.bg(cv);
      const light = isL(), TK = sT.get() + 273.15, a = sA.get();
      const benchY = Math.round(H * 0.526);
      AP.labRoom(ctx, W, H, benchY);
      // ---------- 顯微鏡視野 ----------
      const mx = W * 0.25, my = H * 0.5, Rv = Math.min(W * 0.22, H * 0.39), pu = Rv / RF;
      Object.assign(G, { mx, my, pu });
      const ring = ctx.createRadialGradient(mx, my, Rv, mx, my, Rv + 14);
      ring.addColorStop(0, "rgb(14,14,16)"); ring.addColorStop(1, "rgba(14,14,16,0)");
      ctx.fillStyle = ring; ctx.beginPath(); ctx.arc(mx, my, Rv + 14, 0, TAU); ctx.fill();
      const fld = ctx.createRadialGradient(mx - Rv * 0.2, my - Rv * 0.2, Rv * 0.1, mx, my, Rv);
      fld.addColorStop(0, "#f7f4ea"); fld.addColorStop(1, "#d6d0bf");
      ctx.save(); ctx.beginPath(); ctx.arc(mx, my, Rv, 0, TAU); ctx.fillStyle = fld; ctx.fill(); ctx.clip();
      PL.theme.note(ctx, "#ebe6d8", mx - Rv * 0.7, my - Rv * 0.7, Rv * 1.4, Rv * 1.4);
      ctx.fillStyle = "rgba(30,100,200,0.55)";
      mols.forEach(m => { ctx.beginPath(); ctx.arc(mx + m.x * pu, my + m.y * pu, 1.6, 0, TAU); ctx.fill(); });
      const TR = ["#c62828", "#6a1b9a", "#00838f"];
      grains.forEach((g, i) => {
        ctx.strokeStyle = TR[i]; ctx.globalAlpha = 0.8; ctx.lineWidth = 1.4; ctx.beginPath();
        g.tr.forEach((p, j) => j ? ctx.lineTo(mx + p[0] * pu, my + p[1] * pu) : ctx.moveTo(mx + p[0] * pu, my + p[1] * pu)); ctx.stroke();
        ctx.globalAlpha = 1;
      });
      grains.forEach(g => {
        const x = mx + g.x * pu, y = my + g.y * pu, R = a * pu;
        const gg = ctx.createRadialGradient(x - R * 0.35, y - R * 0.35, R * 0.1, x, y, R);
        gg.addColorStop(0, "#f5d77a"); gg.addColorStop(0.7, "#d9a33a"); gg.addColorStop(1, "#9c6a1c");
        ctx.fillStyle = gg; ctx.beginPath(); ctx.arc(x, y, R, 0, TAU); ctx.fill();
        ctx.fillStyle = "rgba(120,80,20,0.55)";
        for (let k = 0; k < 9; k++) { const b = k * TAU / 9; ctx.beginPath(); ctx.arc(x + Math.cos(b) * R * 0.62, y + Math.sin(b) * R * 0.62, Math.max(0.8, R * 0.09), 0, TAU); ctx.fill(); }
      });
      ctx.strokeStyle = "rgba(255,170,0,0.95)"; ctx.lineWidth = 1.3;
      flashes.forEach(f => { ctx.globalAlpha = f.life / 0.22; ctx.beginPath(); ctx.arc(mx + f.x * pu, my + f.y * pu, 2.6, 0, TAU); ctx.stroke(); });
      ctx.globalAlpha = 1;
      const sbx = mx - 5*pu, sby = my + Rv * 0.87;
      ctx.fillStyle = "#222222"; ctx.fillRect(sbx, sby - 1.2, 10 * pu, 2.4);
      ctx.font = "700 10.5px system-ui,sans-serif"; ctx.textAlign = "center"; ctx.fillText("10 μm", sbx + 5 * pu, sby - 6); ctx.textAlign = "left";
      ctx.restore();
      T(ctx,"花粉（時間 ×10）",mx,my-Rv-12,{size:11,align:"center",color:col("text"),weight:"700"});
      T(ctx,"a = "+fmt(a,1)+" μm",mx-Rv+1,H-13,{size:10.5,color:col("text")});
      T(ctx,"水分子は拡大模式図",mx+Rv,W<630?H-33:H-13,{size:10,align:"right",color:col("text-dim")});
      const cx = W * 0.747, base = benchY + 6, bw = Math.min(W * 0.36, (benchY - 50) * 1.8), pm = (bw - 8) / (2 * HX), bh = (2 * HY / 0.85) * pm + 4;
      const lev = AP.beaker(ctx, cx, base, bw, bh, 0.85);
      const wy = lev.waterY, cyI = wy + (base - 2 - wy) / 2;
      ctx.save(); ctx.beginPath(); ctx.rect(cx - bw / 2 + 2, wy + 2, bw - 4, base - wy - 4); ctx.clip();
      ctx.fillStyle = light ? "rgba(40,30,140,0.2)" : "rgba(200,160,255,0.28)";
      ink.forEach(p => { ctx.beginPath(); ctx.arc(cx + p.x * pm, cyI + p.y * pm, 3.6, 0, TAU); ctx.fill(); });
      ctx.restore();
      const thx = cx + bw / 2 - 18, thTop = base - bh - 28, thBot = base - 8, tw = 8, bR = tw * 0.85, colBot = thBot - bR - bR * 0.4;
      G.th = { y0: thTop, y1: colBot };
      AP.thermometer(ctx, thx, thTop, thBot, tw, sT.get() / 100);
      T(ctx, sT.get() + " °C", thx - 8, thTop + 10, { size: 11.5, align: "right", color: col("text"), weight: "700" });
      T(ctx,"インクの拡散 · 1 秒 = 1 時間",cx,W<500?thTop-13:18,{size:11.5,align:"center",color:col("text"),weight:"700"});
      T(ctx, "t = " + fmt(inkT / 3600, 1) + " h", cx - bw / 2 + 6, wy + 16, { size: 11, color: col("text") });
      // ⟨x²⟩–t 圖
      const box = { x: Math.round(W * 0.56), y: benchY + 34, w: Math.round(W * 0.41), h: H - benchY - 62 };
      const Di = dInk(TK);
      T(ctx,"⟨Δx²⟩ = 2Dt",cx-bw/2,thTop+10,{size:10.5,color:col("text-dim")});
      if (box.h > 40) {
        // 比較不同水溫時共用時間和位移尺度。固定標出第六小時的理論值，避免自動換檔顛倒斜率。
        const ymax=200, theory6=2*Di*6*3600*1e6;
        const gr=PL.graph(cv,box,{x0:0,x1:12,y0:0,y1:ymax});
        gr.frame({ title: W<615?"⟨Δx²⟩ (mm²)":"水平方向の拡散", xlabel: "", ylabel: W<615?"":"⟨Δx²⟩ (mm²)", xticks:Object.assign([0,2,4,6,8,10,12],{digits:0}), yticks:Object.assign([0,ymax/2,ymax],{digits:0}) });
        gr.grid(6,2);
        gr.fn(x => 2 * Di * x * 3600 * 1e6, { color: col("text-faint"), width: 1.4, dash: [5, 4] });
        gr.curve(hist, { color: light ? "#4527a0" : "#b39ddb", width: 2.2 });
        const last = hist[hist.length - 1]; gr.dot(last[0], last[1], { r: 4, color: light ? "#4527a0" : "#b39ddb" });
        const marker=col("accent-2");
        D.line(ctx,gr.X(6),gr.Y(0),gr.X(6),gr.Y(theory6),marker,1.4,[3,3]);
        D.ring(ctx,gr.X(6),gr.Y(theory6),4.1,marker,1.6);
        T(ctx,"t (h)",box.x+box.w-7,box.y+15,{size:10.5,align:"right",color:col("text-dim")});
        T(ctx,"理論 2Dt",box.x+8,box.y+15,{size:10.5,color:col("text-dim")});
        T(ctx,"6 h → "+fmt(theory6,1)+" mm²",box.x+8,box.y+32,{size:10.5,color:marker,weight:"700"});
      }
      const g0 = grains[0];
      cv.state = { grains, ink, mols, hist, inkT };
      hG.place(mx + (g0.x + a) * pu + 4, my + g0.y * pu);
      hTh.place(thx, G.th.y0 + (G.th.y1 - G.th.y0) * (1 - sT.get() / 100));
      const Dg = dGrain(TK, a), ke = 1.5 * KB * TK;
      rKE.set(ke * 1e21, 2); rV.set(Math.sqrt(3 * KB * TK / M_H2O), 0); rD.set(Dg, 3); rX.set(Math.sqrt(2 * Dg * 10), 2); rDi.set(Di * 1e10, 2);
      cz.set(0, "T = " + sT.get() + " °C → 平均の運動エネルギー " + fmt(ke * 1e21, 2) + "×10⁻²¹ J");
      cz.set(1, "a = " + fmt(a, 1) + " μm → D = " + fmt(Dg, 3) + " μm²/s（D ∝ T / ηa）");
      vd.set("粒子は 10 秒間で約 " + fmt(Math.sqrt(2 * Dg * 10), 2) + " μm 不規則に動く：温度が高く粒子が小さいほどはげしく動く。これは水分子がずっとぶつかっている証拠", "info");
    }
    cv.onResize(draw); draw();
    return { stop() { clock.stop(); cv.destroy(); }, rerender: draw };
  }});

  /* =====================================================================
     電磁波譜
     上：教室牆上的波譜掛圖（波長取對數刻度，長波長在左），游標可拖。
     中：發射源 → 前進中的電磁波 → 偵測器。畫面上的波長只是示意（非等比例），
     但所有波段的波前都用同一個速率前進——真空中速率都是 c；
     波長越短，同樣速率下每秒經過的波峰越多（f = c/λ），光子能量 E = hc/λ 越大。
     ===================================================================== */
  const lg47 = Math.log10(4e-7), lg77 = Math.log10(7e-7);
  const BANDS = [
    ["電波", 0, 3.01, "#8d6e63", "アンテナの中で往復する電流", "AM／FM ラジオ、テレビ、無線通信", "radio"],
    ["マイクロ波", -3, 0, "#fb8c00", "マグネトロン（電子レンジ）、基地局", "電子レンジでの加熱、レーダー、Wi-Fi、スマートフォン", "mw"],
    ["赤外線", lg77, -3, "#e53935", "温かいものすべて（人の体、ストーブ）", "リモコン、耳で測る体温計、サーモグラフィー", "ir"],
    ["可視光", lg47, lg77, null, "太陽、電球、LED", "照明、ものを見ること、光合成", "vis"],
    ["紫外線", -8, lg47, "#8e24aa", "太陽、紫外線ランプ（ブラックライト）", "殺菌灯、紙幣の蛍光チェック、ビタミン D の合成", "uv"],
    ["X 線", -11, -8, "#3949ab", "X 線管：速い電子が金属のターゲットに当たる", "胸部 X 線、CT、手荷物検査", "xray"],
    ["γ 線", -13.01, -11, "#00897b", "放射性の原子核（コバルト 60 など）", "放射線治療、医療器具や食品の滅菌", "gamma"]
  ];
  const bandOf = lg => BANDS.find(b => lg >= b[1] && lg < b[2]) || BANDS[0];
  function lamStr(m) {
    const U = [[1e3, "km"], [1, "m"], [1e-2, "cm"], [1e-3, "mm"], [1e-6, "μm"], [1e-9, "nm"]];
    for (const [k, u] of U) if (m >= k * 0.9995) return +(m / k).toPrecision(3) + " " + u;
    return +(m / 1e-12).toPrecision(3) + " pm";
  }
  function srcIcon(ctx, k, x, by, t, glow) {
    ctx.save();
    if (k === "radio") {
      ctx.strokeStyle = "rgb(200,60,50)"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(x - 18, by); ctx.lineTo(x, by - 86); ctx.lineTo(x + 18, by); ctx.stroke();
      ctx.lineWidth = 1.2;
      for (let i = 1; i < 6; i++) { const y = by - i * 14, w = 18 * (1 - i * 14 / 86); ctx.beginPath(); ctx.moveTo(x - w, y); ctx.lineTo(x + w * 0.85, y + 12); ctx.stroke(); }
      ctx.fillStyle = (t % 1) < 0.5 ? "#ff1744" : "#7f0000"; ctx.beginPath(); ctx.arc(x, by - 88, 3, 0, TAU); ctx.fill();
    } else if (k === "mw") {
      const g = ctx.createLinearGradient(0, by - 50, 0, by); g.addColorStop(0, "#eceff1"); g.addColorStop(1, "#b0bec5");
      ctx.fillStyle = g; AP.rrPath(ctx, x - 34, by - 50, 68, 48, 4); ctx.fill();
      ctx.fillStyle = "rgb(30,34,40)"; ctx.fillRect(x - 28, by - 44, 42, 36);
      ctx.fillStyle = "rgba(255,200,120," + (0.35 + 0.15 * Math.sin(t * 4)).toFixed(2) + ")"; ctx.fillRect(x - 25, by - 41, 36, 30);
      ctx.fillStyle = "rgb(60,66,76)"; ctx.beginPath(); ctx.arc(x + 24, by - 30, 4.5, 0, TAU); ctx.fill();
      ctx.fillRect(x + 19, by - 44, 10, 5);
    } else if (k === "ir") {
      const g = ctx.createLinearGradient(x - 26, 0, x + 26, 0); g.addColorStop(0, "#9e9e9e"); g.addColorStop(1, "#616161");
      ctx.fillStyle = g; AP.rrPath(ctx, x - 26, by - 66, 52, 60, 6); ctx.fill();
      ctx.fillStyle = "rgb(40,40,44)"; ctx.fillRect(x - 20, by - 58, 40, 44);
      ctx.shadowColor = "#ff3d00"; ctx.shadowBlur = 10; ctx.strokeStyle = "rgb(255," + Math.round(80 + 30 * Math.sin(t * 3)) + ",30)"; ctx.lineWidth = 3;
      [-46, -36, -26].forEach(dy => { ctx.beginPath(); ctx.moveTo(x - 16, by + dy); ctx.lineTo(x + 16, by + dy); ctx.stroke(); });
      ctx.shadowBlur = 0; ctx.fillStyle = "rgb(50,50,54)"; ctx.fillRect(x - 22, by - 6, 8, 6); ctx.fillRect(x + 14, by - 6, 8, 6);
    } else if (k === "vis") {
      AP.standRod(ctx, x, by, by - 46);
      AP.bulb(ctx, x, by - 62, 15, 1);
      if (glow) { ctx.fillStyle = glow; ctx.globalAlpha = 0.35; ctx.beginPath(); ctx.arc(x, by - 62, 15, 0, TAU); ctx.fill(); }
    } else if (k === "uv") {
      AP.standRod(ctx, x, by, by - 40);
      ctx.fillStyle = "rgb(70,74,84)"; ctx.fillRect(x - 34, by - 58, 68, 8);
      ctx.shadowColor = "#d500f9"; ctx.shadowBlur = 14; ctx.fillStyle = "rgb(190,120,255)"; AP.rrPath(ctx, x - 30, by - 50, 60, 9, 4); ctx.fill();
    } else if (k === "xray") {
      ctx.fillStyle = "rgba(200,230,245,0.35)"; ctx.strokeStyle = "rgba(160,200,220,0.9)"; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.ellipse(x, by - 50, 34, 17, 0, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = "rgb(255,170,60)"; ctx.lineWidth = 1.4; ctx.beginPath();
      for (let i = 0; i <= 6; i++) ctx.lineTo(x - 26 + i * 1.6, by - 50 + (i % 2 ? -4 : 4)); ctx.stroke();
      ctx.fillStyle = "rgb(184,115,51)"; ctx.beginPath(); ctx.moveTo(x + 12, by - 58); ctx.lineTo(x + 30, by - 58); ctx.lineTo(x + 30, by - 42); ctx.lineTo(x + 18, by - 42); ctx.closePath(); ctx.fill();
      PL.motion.flow(ctx, [[x - 16, by - 50], [x + 14, by - 50]], t * 60, { gap: 7, r: 1.6, color: "#64b5f6" });
      ctx.fillStyle = "rgb(60,64,72)"; ctx.fillRect(x - 40, by - 24, 80, 24);
    } else {
      const g = ctx.createLinearGradient(x - 20, 0, x + 20, 0); g.addColorStop(0, "#9e9e9e"); g.addColorStop(0.5, "#616161"); g.addColorStop(1, "#424242");
      ctx.fillStyle = g; ctx.fillRect(x - 20, by - 46, 40, 46); ctx.fillRect(x - 23, by - 52, 46, 8);
      ctx.fillStyle = "#ffd600"; ctx.beginPath(); ctx.arc(x, by - 24, 11, 0, TAU); ctx.fill();
      ctx.fillStyle = "#212121";
      for (let i = 0; i < 3; i++) { const b = -Math.PI / 2 + i * TAU / 3; ctx.beginPath(); ctx.moveTo(x, by - 24); ctx.arc(x, by - 24, 9.5, b - 0.5, b + 0.5); ctx.closePath(); ctx.fill(); }
      ctx.fillStyle = "#ffd600"; ctx.beginPath(); ctx.arc(x, by - 24, 2.6, 0, TAU); ctx.fill();
      ctx.fillStyle = "#212121"; ctx.beginPath(); ctx.arc(x, by - 24, 1.8, 0, TAU); ctx.fill();
    }
    ctx.restore();
  }

  PL.register("em-spectrum", { build(root) {
    const L = PL.ui.layout(root, { chrome: "quiet" });
    const cv = PL.canvas.create(L.canvasWrap,0.6,780,{minH:332});
    const guided = PL.ask?.guided?.(root);
    let samples = {}, chosen = false;
    const lgAt = lam => Math.round(Math.log10(lam) * 100) / 100;
    const sL = PL.ui.slider(L.controls, { label: "波長 log₁₀(λ / m)", min: -13, max: 3, step: 0.01, value: -6.26, digits: 2,
      fmt: v => v.toFixed(2) + "（λ = " + lamStr(Math.pow(10, v)) + "）", onInput: () => draw() });
    // 量到一種才添一筆。初始綠光、探測程式路過的波長都不算學生選取。
    function sample() {
      if (PL.probing) { draw(); return; }
      const lg = sL.get(), key = lg === lgAt(3) ? "fm" : lg === lgAt(5.5e-7) ? "green" : lg === lgAt(5e-11) ? "x" : "";
      if (key) samples[key] = 1239.84 / (Math.pow(10, lg) * 1e9);
      chosen = true;
      draw();
    }
    sL.el.addEventListener("input", event => {
      if (!chosen && !PL.probing && (event.isTrusted || root.querySelector(".sim-handle.is-dragging"))) {
        chosen = true; draw();
      }
    });
    sL.el.addEventListener("change", event => { if (event.isTrusted) sample(); });
    sL.el.addEventListener("lesson-adjusted", sample);
    PL._hooks.current()?.controls.push(() => { samples = {}; chosen = false; });
    const at = lam => () => { sL.set(lgAt(lam)); sample(); };
    PL.ui.presets(L.controls, { label: "身のまわりの例", options: [
      { label: "FM ラジオ 100 MHz", hint: "λ = c/f = 3 m", apply: at(3) },
      { label: "電子レンジ 2.45 GHz", hint: "λ ≈ 12 cm", apply: at(0.1224) },
      { label: "人の体の赤外線 10 μm", apply: at(1e-5) },
      { label: "緑の光 550 nm", apply: at(5.5e-7) },
      { label: "UV-B 300 nm", hint: "日焼けの原因になる紫外線", apply: at(3e-7) },
      { label: "X 線 0.05 nm", apply: at(5e-11) },
      { label: "コバルト 60 の γ 線 1.33 MeV", hint: "λ = 1240 / 1.33×10⁶ nm", apply: at(9.32e-13) }
    ]});
    PL.ui.note(L.controls, "スペクトルのカーソルか λ の目盛りをドラッグして波長を選ぼう。可視光なら拡大した色帯で微調整できる。真空ではどの波も速さは c。波長が短いほど、毎秒通過する波の山は多くなる。");
    const vd = PL.ui.verdict(L.readouts.parentNode || L.readouts, { label: "—" });
    const rL = PL.ui.readout(L.readouts, { label: "波長 λ", unit: "m" });
    const rF = PL.ui.readout(L.readouts, { label: "振動数 f = c / λ", unit: "Hz" });
    const rE = PL.ui.readout(L.readouts, { label: "光子のエネルギー E = 1240 / λ(nm)", unit: "eV" });
    const rB = PL.ui.readout(L.readouts, { label: "範囲" });
    const rIon = PL.ui.readout(L.readouts, { label: "電離放射線？" });
    const G = { bx0: 0, bx1: 1, x0: 0 };
    const lvOf = lg => 9 + (lg + 13) / 16 * G.span;   // 畫面上的示意波長（px）
    const hCur = PL.ui.handle(cv, { slider: sL, label: "スペクトルのカーソル（波長を選ぶ）", toValue: x => 3 - (x - G.bx0) / (G.bx1 - G.bx0) * 16 });
    const hLv = PL.ui.handle(cv, { slider: sL, label: "λ のものさし（引いて長さを変える）", toValue: x => (x - G.x0 - 9) / G.span * 16 - 13 });
    const hVis=PL.ui.handle(cv,{slider:sL,label:"可視光の拡大帯（波長を微調整）",toValue:x=>clamp(Math.log10(clamp(700-300*(x-G.zx0)/G.zw,400,700)*1e-9),-6.39,-6.16)});
    const clock = PL.motion.clock(() => draw(), { ambient: true });

    function draw() {
      const { ctx, W, H } = cv; cv.clear(); D.bg(cv);
      const t = clock.t, light = isL(), lg = sL.get(), lam = Math.pow(10, lg), nm = lam * 1e9;
      const f = 2.998e8 / lam, E = 1239.84 / nm, band = bandOf(lg), isVis = band[6] === "vis";
      const narrow = W < 600 || H < 342, benchY = Math.round(H * (narrow ? .806 : .76));
      AP.labRoom(ctx, W, H, benchY);
      // ---------- 掛圖 ----------
      const px = W * 0.03, pw = W * 0.94, ph = H * 0.42;
      AP.whiteboard(ctx, px, 8, pw, ph);
      const bx0 = W * 0.07, bx1 = W * 0.93, by = Math.max(50, Math.round(H * 0.13)), bh = Math.round(H * 0.065);      // 至少 50：手機上刻度才不會撞到標題
      G.bx0 = bx0; G.bx1 = bx1;
      const X = l => bx1 - (l + 13) / 16 * (bx1 - bx0);
      T(ctx, "電磁波のスペクトル（波長は対数目盛り）", px + 12, 28, { size: 12.5, color: col("text"), weight: "700" });
      BANDS.forEach(b => {
        const xa = X(Math.min(3, b[2])), xb = X(Math.max(-13, b[1]));
        if (b[3]) { D.rect(ctx, xa, by, xb - xa, bh, { fill: b[3] }); }
        else {
          const rg = ctx.createLinearGradient(xa, 0, xb, 0);
          [700, 620, 580, 530, 480, 420].forEach((w, i) => rg.addColorStop(i / 5, AP.nmColor(w)));
          ctx.fillStyle = rg; ctx.fillRect(xa, by, xb - xa, bh);
        }
        if (b[6] !== "vis") T(ctx, b[0], (xa + xb) / 2, by + bh + 15, { size: 11, align: "center", color: col("text"), weight: band === b ? "700" : "" });
      });
      ctx.strokeStyle = "rgba(0,0,0,0.35)"; ctx.lineWidth = 1; ctx.strokeRect(bx0, by, bx1 - bx0, bh);
      [[3, "1 km"], [0, "1 m"], [-3, "1 mm"], [-6, "1 μm"], [-9, "1 nm"], [-12, "1 pm"]].forEach(([l, s]) => {
        D.line(ctx, X(l), by - 4, X(l), by, col("text-dim"), 1);
        T(ctx, s, X(l), by - 7, { size: 10.5, align: "center", color: col("text-dim") });
      });
      // 可見光放大條（線性 700 → 400 nm）
      const zx0 = W * (narrow?.301:.33), zx1 = W * (narrow?.73:.67), zy = Math.max(Math.round(H * 0.29), by + bh + (narrow?34:24)), zv = n => zx0 + (700 - n) / 300 * (zx1 - zx0);
      G.zx0=zx0;G.zw=zx1-zx0;
      const zg = ctx.createLinearGradient(zx0, 0, zx1, 0);
      for (let n = 700; n >= 400; n -= 25) zg.addColorStop((700 - n) / 300, AP.nmColor(n));
      ctx.fillStyle = zg; ctx.fillRect(zx0, zy, zx1 - zx0, 12);
      D.line(ctx, X(lg77), by + bh, zx0, zy, col("text-faint"), 1, [3, 3]); D.line(ctx, X(lg47), by + bh, zx1, zy, col("text-faint"), 1, [3, 3]);
      [700, 600, 500, 400].forEach(n => T(ctx, n + "", zv(n), zy + 24, { size: 10, align: "center", color: col("text-dim") }));
      const ryText = zy + 10;
      T(ctx,narrow?"λ (nm)":"可視光線の拡大（nm）", zx0 - 15, ryText, { size: 10.5, align: "right", color: col("text"), weight: "600", maxWidth: zx0 - px - 24 });
      T(ctx, narrow ? "← λ" : "← 波長が長い", bx0, ryText + 17, { size: 11, color: col("text-dim") });
      T(ctx, narrow ? "f、E →" : "振動数と光子のエネルギーが高い →", bx1, ryText, { size: 11, align: "right", color: col("text-dim") });
      const cx = X(lg);
      ctx.save(); ctx.fillStyle = PL.theme.ink(ctx, col("danger"), cx, by); ctx.beginPath(); ctx.moveTo(cx - 7, by - 3); ctx.lineTo(cx + 7, by - 3); ctx.lineTo(cx, by + 7); ctx.closePath(); ctx.fill(); ctx.restore();
      D.line(ctx, cx, by - 2, cx, by + bh + 2, col("danger"), 2.4);
      if (isVis) D.line(ctx, zv(nm), zy - 3, zv(nm), zy + 15, col("danger"), 2.4);

      // ---------- 發射源 → 電磁波 → 偵測器 ----------
      const sx = W * 0.1, x0 = sx + 44, dx = Math.min(W * 0.88, W - 54), x1 = dx - 50, wy = benchY - 52, A = Math.min(24, H * (W < 450 ? .04 : .055));
      G.x0 = x0;
      G.span = Math.min(190,x1-x0-17);
      const vc = isVis ? AP.nmColor(nm) : band[3];
      srcIcon(ctx, band[6], sx, benchY + 4, t, isVis ? AP.nmColor(nm, 0.9) : null);
      const lv = lvOf(lg), v = 80;
      cv.state = { source: band[6], lv, isVis, samples, chosen };
      ctx.save(); ctx.strokeStyle = vc; ctx.lineWidth = 2.4; ctx.shadowColor = vc; ctx.shadowBlur = isVis ? 8 : 0; ctx.beginPath();
      for (let x = x0; x <= x1; x += 1) { const y = wy - A * Math.sin(TAU * (x - x0 - v * t) / lv); x === x0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y); }
      ctx.stroke(); ctx.restore();
      D.line(ctx, x0, wy, x1, wy, PL.theme.pale(0.3), 1, [3, 4]);
      const fx = x0 + (v * t) % (x1 - x0);
      D.disc(ctx, fx, wy, 4, { fill: col("accent-2"), glow: col("accent-2") });
      T(ctx, narrow?"真空中で v = c":"波面は c で進む（どの範囲も同じ速さ）", (x0 + x1) / 2, wy - A - 10, { size: 11, align: "center", color: col("text"), weight: "600" });
      // λ 尺標
      const ry = wy + A + 12;
      D.line(ctx, x0, ry, x0 + lv, ry, col("text"), 1.4);
      D.line(ctx, x0, ry - 5, x0, ry + 5, col("text"), 1.4); D.line(ctx, x0 + lv, ry - 5, x0 + lv, ry + 5, col("text"), 1.4);
      const legend = W<430?"λ（模式図）":"λ（イメージ。縮尺どおりではない）";
      const far = x0 + lv + 38 + D.labelWidth(ctx, legend, 10.5) > x1;
      T(ctx, legend, far ? x0 + 4 : x0 + lv + 28, far ? ry + 17 : ry + 4, { size: 10.5, color: col("text-dim"), maxWidth: x1 - x0 - (far ? 10 : lv + 34) });
      // 偵測器
      ctx.save(); const dg = ctx.createLinearGradient(0, benchY - 62, 0, benchY); dg.addColorStop(0, "rgb(70,76,86)"); dg.addColorStop(1, "rgb(36,40,48)");
      ctx.fillStyle = dg; AP.rrPath(ctx, dx - 48, benchY - 62, 96, 62, 6); ctx.fill(); ctx.restore();
      ctx.fillStyle = "rgb(20,22,26)"; ctx.beginPath(); ctx.arc(dx - 48, wy, 7, 0, TAU); ctx.fill();
      AP.lcd(ctx, dx - 42, benchY - 36, 84, 26, sci(E, 2), { size: 13, align: "center" });
      T(ctx, "検出器（eV）", dx, benchY - 68, { size: 10.5, align: "center", color: col("text-dim") });
      // ---------- 說明卡 ----------
      const ion = E >= 10, uvc = !ion && E >= 3.1, hide = guided && !chosen;
      const iy = benchY + 10, ih = H - iy - 6;
      if (narrow || ih <= 50) {
        T(ctx, band[0] + "　λ = " + lamStr(lam) + "　f = " + sci(f) + " Hz", W * .5, iy + 14, { align: "center", size: 11, weight: "700", color: col("text") });
      } else {
        AP.infoCard(ctx, W * 0.03, iy, W * 0.94, ih);
        const tx = W * 0.03 + 10, roomy = ih > (W > 640 ? 60 : 76), fs = Math.min(12, roomy ? (ih - 26) / 4 : (ih - 20) / 3);      // 矮的畫面少寫一行：公式在「看懂」有
        T(ctx, band[0] + "　λ = " + lamStr(lam) + "　f = " + sci(f) + " Hz　E = hc/λ = " + sci(E) + " eV", tx, iy + fs + 4, { size: fs + 0.5, color: col("text"), weight: "700" });
        T(ctx, "出どころ：" + band[4] + "　｜　使いみち：" + band[5], tx, iy + 2 * fs + 10, { size: fs, color: col("text") });
        T(ctx, hide ? "波を一つ選び、光子のエネルギーと 10 eV のしきい値を比べましょう。" : ion ? "電離放射線。このモデルでは 10 eV を境界とし、実際のしきい値は物質によって異なります。" : "非電離放射線。このモデルでは 10 eV を境界とし、実際のしきい値は物質によって異なります。",
          tx, iy + 3 * fs + 16, { size: fs, color: ion ? col("danger") : uvc ? col("warn") : col("ok"), weight: "600" });
        if (roomy) T(ctx, "c = fλ = 3.0×10⁸ m/s；E = hf = hc/λ，hc ≈ 1240 eV·nm", tx, iy + 4 * fs + 22, { size: fs, color: col("text-dim") });
      }
      hCur.place(cx, by + bh / 2);
      hLv.place(x0 + lv, ry);
      if(isVis)hVis.place(zv(nm),zy+6);else hVis.hide();
      rL.set(lam, 3); rF.set(f, 3); rE.set(E, 3); rB.set(band[0]); rIon.set(hide ? "—" : ion ? "はい" : "いいえ");
      if (hide) { vd.set("波を一つ選び、光子のエネルギーと 10 eV のしきい値を比べましょう。"); return; }
      vd.set(ion ? band[0] + "：E = " + sci(E) + " eV ≥ 10 eV で、電離放射線" : band[0] + "：E = " + sci(E) + " eV で、電離放射線ではない" + (uvc ? "（ただし化学結合はこわせる）" : ""), ion ? "bad" : uvc ? "warn" : "ok");
    }
    cv.onResize(draw); draw();
    return { stop() { clock.stop(); cv.destroy(); }, rerender: draw };
  }});
})();
