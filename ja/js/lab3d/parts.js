/* lab3d/parts.js — 立體器材的零件庫
 *
 * 每個場景都是用這些零件拼起來的：鐵架、夾頭、旋鈕、接線柱、電表、線圈、光具座……
 * 形狀全部由程式產生，沒有下載任何模型檔；材質也共用同一組，所以十幾個場景看起來是同一間實驗室的器材。
 *
 * 會動的零件（電表指針、數位顯示、燈泡、箭頭）都附一個 set()，場景只要把狀態丟進去。
 * 單位是公分。
 */
(function () {
  "use strict";
  const T = window.THREE, PL = window.PhysicsLab;
  if (!T || !PL || !PL.lab3d) return;
  const TAU = Math.PI * 2;
  const V = (x, y, z) => new T.Vector3(x, y, z);
  const UP = V(0, 1, 0);
  const PANEL = "#3c424a";      // painted panels and bases; name plates print on the same colour

  /* ------------------------------ 材質 ------------------------------
   * 整站共用、換實驗也不丟掉（userData.keep），免得每開一個實驗就重新編譯一次著色器。 */
  const cache = new Map();
  function mat(name, make) {
    let m = cache.get(name);
    if (!m) { m = make(); m.userData.keep = true; cache.set(name, m); }
    return m;
  }
  const std = o => new T.MeshStandardMaterial(o);
  // Clear glass: thin face-on, denser at the rim, so it reads on cream and night backdrops alike.
  // Hot highlights raise alpha too; otherwise they fade with the body.
  function clearGlass(o) {
    const m = new T.MeshPhysicalMaterial(o);
    m.onBeforeCompile = s => {
      s.fragmentShader = s.fragmentShader.replace("#include <tonemapping_fragment>", [
        "float glassRim = 1.0 - abs( dot( normal, normalize( vViewPosition ) ) );",
        "float glassHot = max( gl_FragColor.r, max( gl_FragColor.g, gl_FragColor.b ) );",
        "gl_FragColor.a = min( 0.9, gl_FragColor.a + 0.5 * glassRim * glassRim * glassRim + 0.4 * smoothstep( 0.6, 2.4, glassHot ) );",
        "#include <tonemapping_fragment>"
      ].join("\n"));
    };
    return m;
  }
  const M = {
    steel: () => mat("steel", () => std({ color: 0xc4cad2, metalness: 0.95, roughness: 0.3 })),
    iron: () => mat("iron", () => std({ color: 0x6d7580, metalness: 0.8, roughness: 0.46 })),
    // Paint and plastic are non-metals; lifted just enough that faces and edges are not crushed to black.
    dark: () => mat("dark", () => std({ color: PANEL, metalness: 0, roughness: 0.6 })),
    black: () => mat("black", () => std({ color: 0x2a2d33, metalness: 0, roughness: 0.36 })),
    brass: () => mat("brass", () => std({ color: 0xe0c384, metalness: 0.95, roughness: 0.3 })),
    copper: () => mat("copper", () => std({ color: 0xd58a62, metalness: 0.9, roughness: 0.34 })),
    alu: () => mat("alu", () => std({ color: 0xd9dde2, metalness: 0.75, roughness: 0.42 })),
    // Cool light grey: ivory cases vanished into the paper and the cream backdrop.
    enamel: () => mat("enamel", () => new T.MeshPhysicalMaterial({ color: 0xc2c8c5, roughness: 0.46, metalness: 0, clearcoat: 0.35, clearcoatRoughness: 0.35 })),
    white: () => mat("white", () => std({ color: 0xf3f1ea, roughness: 0.6 })),
    paper: () => mat("paper", () => std({ color: 0xf8f5ec, roughness: 0.9, side: T.DoubleSide })),
    red: () => mat("red", () => new T.MeshPhysicalMaterial({ color: 0xb9362c, roughness: 0.42, clearcoat: 0.5, clearcoatRoughness: 0.3 })),
    blue: () => mat("blue", () => new T.MeshPhysicalMaterial({ color: 0x2c5aa8, roughness: 0.42, clearcoat: 0.5, clearcoatRoughness: 0.3 })),
    green: () => mat("green", () => new T.MeshPhysicalMaterial({ color: 0x2f6f5b, roughness: 0.45, clearcoat: 0.4, clearcoatRoughness: 0.35 })),
    teal: () => mat("teal", () => std({ color: 0x3c6f78, roughness: 0.5, metalness: 0.1 })),
    rubber: () => mat("rubber", () => std({ color: 0x303237, roughness: 0.88 })),
    wood: () => mat("wood", () => std({ map: woodTexture("#c99a63", "#8f6234"), roughness: 0.62 })),
    darkwood: () => mat("darkwood", () => std({ map: woodTexture("#7b4e2e", "#48290f"), roughness: 0.58 })),
    glass: () => mat("glass", () => clearGlass({ color: 0x86a3a8, roughness: 0.04, metalness: 0, transparent: true, opacity: 0.12, side: T.DoubleSide, depthWrite: false, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 1.7 })),
    // 大片玻璃（水槽、氣體槽）：薄一點，才不會蒙上一層霧
    pane: () => mat("pane", () => new T.MeshPhysicalMaterial({ color: 0xeaf4fb, roughness: 0.05, transparent: true, opacity: 0.07, side: T.DoubleSide, depthWrite: false, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 0.9 })),
    lensGlass: () => mat("lensGlass", () => new T.MeshPhysicalMaterial({ color: 0xbfe0ee, roughness: 0.03, metalness: 0, transparent: true, opacity: 0.42, side: T.DoubleSide, depthWrite: false, clearcoat: 1, clearcoatRoughness: 0.02, envMapIntensity: 2 })),
    tint: (hex, rough, metal) => mat("tint" + hex + "|" + rough + "|" + metal, () => std({ color: hex, roughness: rough == null ? 0.5 : rough, metalness: metal || 0 })),
    // 不吃光的顏色：光線、箭頭、軌跡
    flat: (hex, opacity) => mat("flat" + hex + "|" + opacity, () => new T.MeshBasicMaterial({ color: hex, toneMapped: false, transparent: opacity != null && opacity < 1, opacity: opacity == null ? 1 : opacity, depthWrite: !(opacity != null && opacity < 1) })),
    beam: (hex, opacity) => mat("beam" + hex + "|" + opacity, () => new T.MeshBasicMaterial({ color: hex, toneMapped: false, transparent: true, opacity: opacity == null ? 0.5 : opacity, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide }))
  };

  function keepTex(c, srgb) {
    const t = new T.CanvasTexture(c);
    if (srgb !== false) t.colorSpace = T.SRGBColorSpace;
    t.anisotropy = 8; t.userData = { keep: true };
    return t;
  }
  function woodTexture(a, b) {
    const c = document.createElement("canvas"); c.width = 512; c.height = 512;
    const x = c.getContext("2d");
    x.fillStyle = a; x.fillRect(0, 0, 512, 512);
    let s = 7; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    for (let i = 0; i < 260; i++) {
      const y = rnd() * 512, w = 0.6 + rnd() * 2.6;
      x.strokeStyle = b; x.globalAlpha = 0.05 + rnd() * 0.13; x.lineWidth = w;
      x.beginPath(); x.moveTo(0, y);
      x.bezierCurveTo(170, y + (rnd() - 0.5) * 16, 340, y + (rnd() - 0.5) * 16, 512, y + (rnd() - 0.5) * 6); x.stroke();
    }
    x.globalAlpha = 1;
    const t = keepTex(c); t.wrapS = t.wrapT = T.RepeatWrapping;
    return t;
  }
  let glowTex = null;
  function glowTexture() {
    if (glowTex) return glowTex;
    const c = document.createElement("canvas"); c.width = c.height = 128;
    const x = c.getContext("2d"), g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(0.18, "rgba(255,255,255,0.62)");
    g.addColorStop(0.45, "rgba(255,255,255,0.18)"); g.addColorStop(1, "rgba(255,255,255,0)");
    x.fillStyle = g; x.fillRect(0, 0, 128, 128);
    return (glowTex = keepTex(c));
  }

  /* ------------------------------ 基本形狀 ------------------------------ */
  const mesh = (g, m) => new T.Mesh(g, m);
  const at = (o, x, y, z) => { o.position.set(x, y, z); return o; };
  const grp = (...kids) => { const g = new T.Group(); kids.forEach(k => k && g.add(k)); return g; };
  const box = (w, h, d, m, r) => mesh(r === 0 ? new T.BoxGeometry(w, h, d) : new T.RoundedBoxGeometry(w, h, d, 3, Math.min(r == null ? 0.18 : r, w / 2.01, h / 2.01, d / 2.01)), m);
  const cyl = (r, h, m, seg, r2, open) => mesh(new T.CylinderGeometry(r2 == null ? r : r2, r, h, seg || 36, 1, !!open), m);
  const ball = (r, m, seg) => mesh(new T.SphereGeometry(r, seg || 36, Math.round((seg || 36) * 0.66)), m);
  const torus = (R, r, m, seg, arc) => mesh(new T.TorusGeometry(R, r, 14, seg || 72, arc || TAU), m);
  const lathe = (pts, m, seg) => mesh(new T.LatheGeometry(pts.map(p => new T.Vector2(p[0], p[1])), seg || 64), m);
  function rod(a, b, r, m, seg) {
    const d = b.clone().sub(a), len = d.length(), o = cyl(r, len, m, seg || 20);
    o.position.copy(a).addScaledVector(d, 0.5);
    o.quaternion.setFromUnitVectors(UP, d.normalize());
    return o;
  }
  function tube(pts, r, m, seg, closed) {
    const c = new T.CatmullRomCurve3(pts, !!closed, "catmullrom", 0.5);
    return mesh(new T.TubeGeometry(c, seg || Math.max(24, pts.length * 10), r, 12, !!closed), m);
  }
  /* 圓環柱：矩形截面的環（線圈骨架、刻度環） */
  function annulus(R0, R1, h, m, seg) {
    const e = Math.min(0.12, h * 0.2, (R1 - R0) * 0.3);
    return lathe([[R0 + e, -h / 2], [R1 - e, -h / 2], [R1, -h / 2 + e], [R1, h / 2 - e], [R1 - e, h / 2], [R0 + e, h / 2], [R0, h / 2 - e], [R0, -h / 2 + e], [R0 + e, -h / 2]], m, seg || 96);
  }
  /* 導線：兩端接在接線柱上，中間垂到桌面 */
  function cable(a, b, color, o) {
    o = o || {};
    const y = o.y == null ? 0.28 : o.y, r = o.r || 0.22, out = o.out || 2.2;
    const d = V(b.x - a.x, 0, b.z - a.z), n = d.length() || 1; d.divideScalar(n);
    const side = V(-d.z, 0, d.x).multiplyScalar(o.bow == null ? 1.6 : o.bow);
    const da = o.da || V(d.x, 0, d.z), db = o.db || V(-d.x, 0, -d.z);
    const pts = [a.clone(), a.clone().addScaledVector(da, out * 0.6).setY(a.y * 0.92 + y * 0.08), a.clone().addScaledVector(da, out).setY(Math.max(y, a.y * 0.35))];
    if (n > out * 2.4) { pts.push(a.clone().lerp(b, 0.36).add(side).setY(y), a.clone().lerp(b, 0.64).addScaledVector(side, 0.7).setY(y)); }
    pts.push(b.clone().addScaledVector(db, out).setY(Math.max(y, b.y * 0.35)), b.clone().addScaledVector(db, out * 0.6).setY(b.y * 0.92 + y * 0.08), b.clone());
    return tube(pts, r, M.tint(color == null ? 0xb3382e : color, 0.55), 64);
  }

  /* ------------------------------ 會寫字的面 ------------------------------ */
  const FONT = "'Hiragino Sans','Hiragino Kaku Gothic ProN','Yu Gothic UI','Meiryo','Noto Sans TC',system-ui,sans-serif";
  const MONO = "'JetBrains Mono','SFMono-Regular',Menlo,Consolas,monospace";
  /* 貼在器材上的面：draw(ctx, w, h) 自己畫；再呼叫 set() 才重畫 */
  function face(w, h, draw, o) {
    o = o || {};
    const k = o.px || 48, c = document.createElement("canvas");
    c.width = Math.round(w * k); c.height = Math.round(h * k);
    const x = c.getContext("2d");
    const tex = new T.CanvasTexture(c); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 8;
    const m = o.glow ? new T.MeshBasicMaterial({ map: tex, toneMapped: false, transparent: !!o.alpha }) : new T.MeshStandardMaterial({ map: tex, roughness: o.rough == null ? 0.6 : o.rough, transparent: !!o.alpha });
    const p = mesh(new T.PlaneGeometry(w, h), m);
    p.userData.shadow = false; p.castShadow = false;
    let lastKey = null;
    p.set = (key, arg) => { if (key === lastKey) return p; lastKey = key; x.clearRect(0, 0, c.width, c.height); draw(x, c.width, c.height, key, arg); tex.needsUpdate = true; return p; };
    p.set(o.init == null ? "" : o.init);
    return p;
  }
  /* 銘牌 */
  function plate(text, w, h, o) {
    o = o || {};
    return face(w, h, (x, W, H) => {
      x.fillStyle = o.bg || "#22262c"; x.fillRect(0, 0, W, H);
      x.strokeStyle = o.edge || "rgba(255,255,255,0.35)"; x.lineWidth = Math.max(1, H * 0.03); x.strokeRect(H * 0.07, H * 0.07, W - H * 0.14, H - H * 0.14);
      x.fillStyle = o.color || "#f3efe4"; x.textAlign = "center"; x.textBaseline = "middle";
      let s = H * 0.56; x.font = "700 " + s + "px " + FONT;
      while (x.measureText(text).width > W * 0.88 && s > 6) { s *= 0.93; x.font = "700 " + s + "px " + FONT; }
      x.fillText(text, W / 2, H * 0.54);
    }, { px: o.px || 64, init: text });
  }
  /* 數位顯示窗：器材自己把數值報出來 */
  function display(w, h, o) {
    o = o || {};
    return face(w, h, (x, W, H, s) => {
      x.fillStyle = "#0a1211"; x.fillRect(0, 0, W, H);
      x.strokeStyle = "#39434a"; x.lineWidth = H * 0.06; x.strokeRect(0, 0, W, H);
      x.fillStyle = o.color || "#8dffb0"; x.textBaseline = "middle"; x.textAlign = "center";
      let f = H * 0.62; x.font = "600 " + f + "px " + MONO;
      while (x.measureText(s).width > W * 0.88 && f > 6) { f *= 0.94; x.font = "600 " + f + "px " + MONO; }
      x.shadowColor = o.color || "#8dffb0"; x.shadowBlur = H * 0.12;
      x.fillText(s, W / 2, H * 0.55); x.shadowBlur = 0;
    }, { px: 56, glow: true, init: o.init || "—" });
  }
  /* 刻度尺面：從 v0 到 v1，每 step 一小格、每 major 標數字 */
  function scaleFace(len, h, v0, v1, step, major, o) {
    o = o || {};
    return face(len, h, (x, W, H) => {
      x.fillStyle = o.bg || "#efe9d8"; x.fillRect(0, 0, W, H);
      x.strokeStyle = o.ink || "#2a2d31"; x.fillStyle = o.ink || "#2a2d31"; x.textAlign = "center"; x.textBaseline = "alphabetic";
      const n = Math.round((v1 - v0) / step), pad = (o.pad || 0) / len * W;
      // Stroke follows tick spacing: heavy enough to project, never wide enough to merge.
      const wt = (k, lo, hi) => Math.max(lo, Math.min(hi, (W - pad * 2) / n * k));
      x.font = "600 " + H * (o.fs || 0.36) + "px " + FONT;
      for (let i = 0; i <= n; i++) {
        const v = v0 + i * step, px = pad + (W - pad * 2) * i / n, big = Math.abs(v / major - Math.round(v / major)) < 1e-6, mid = Math.abs(v / (major / 2) - Math.round(v / (major / 2))) < 1e-6;
        if (px < 0 || px > W) continue; // A calibrated scale may run under the end stops.
        x.lineWidth = big ? wt(0.3, 2.4, 6) : mid ? wt(0.2, 1.4, 4) : wt(0.15, 1.4, 3);
        x.beginPath(); x.moveTo(px, 0); x.lineTo(px, H * (big ? 0.46 : mid ? 0.34 : 0.22)); x.stroke();
        if (big) {
          const label = String(Math.round(v * 100) / 100), inset = x.measureText(label).width / 2 + 2;
          x.fillText(label, Math.max(inset, Math.min(W - inset, px)), H * 0.92);
        }
      }
    }, { px: o.px || Math.min(48, 2000 / len), rough: 0.7, init: "s" });
  }

  /* ------------------------------ 實驗室零件 ------------------------------ */
  /* 螺絲旋鈕（夾頭上那種） */
  function wing(m, r, seat = r * 0.51) {
    const g = grp(cyl(r * 0.42, r * 1.5, M.steel(), 16)), k = cyl(r, r * 0.9, m || M.black(), 10); k.position.y = r * 1.1; g.add(k);
    // Flat facets and a bright washer: the grip reads as a screw, apart from the clamp body.
    k.geometry = k.geometry.toNonIndexed(); k.geometry.computeVertexNormals();
    // Local y of the mounting face varies with clamp thickness.
    const grip = r * 0.65;
    g.add(at(cyl(r * 1.08, grip - seat, M.steel(), 24), 0, (seat + grip) / 2, 0));
    return g;
  }
  /* 鐵架：鑄鐵底座、鋼桿、頂帽。回傳的 group 原點在底座中心的桌面 */
  function stand(h, o) {
    o = o || {};
    const bw = o.w || 13, bd = o.d || 8, m = o.base || M.dark();
    const b = at(box(bw, 1.1, bd, m, 0.4), o.bx || 0, 0.55, o.bz || 0);
    const col = at(cyl(1.15, 1.2, M.iron(), 28), 0, 1.6, 0);
    const r = at(cyl(o.r || 0.5, h, M.steel(), 24), 0, 1.1 + h / 2, 0);
    const cap = at(ball((o.r || 0.5) * 1.18, M.black(), 20), 0, 1.1 + h, 0);
    const feet = [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(p => at(cyl(0.55, 0.35, M.rubber(), 16), (o.bx || 0) + p[0] * (bw / 2 - 1.1), 0.1, (o.bz || 0) + p[1] * (bd / 2 - 1.1)));
    return grp(b, col, r, cap, ...feet);
  }
  /* 夾頭：夾在直桿上、伸出一根橫桿 */
  function clampArm(len, o) {
    o = o || {};
    const m = o.color || M.blue();
    const g = grp(box(2.1, 2.0, 2.1, m, 0.35), at(rod(V(0, 0, 0), V(len, 0, 0), o.r || 0.36, M.steel()), 0, 0, 0));
    g.children[1].position.set(len / 2, 0, 0);
    const w1 = wing(M.black(), 0.55, 1.05 - 0.9); w1.rotation.x = Math.PI / 2; w1.position.set(0, 0, 0.9); g.add(w1);
    const w2 = wing(M.black(), 0.45, 1 - 0.9); w2.position.set(0.55, 0.9, 0); g.add(w2);
    if (o.tip !== false) g.add(at(ball((o.r || 0.36) * 1.25, M.brass(), 16), len, 0, 0));
    return g;
  }
  /* 接線柱 */
  function post(red) {
    return grp(at(cyl(0.52, 0.34, M.brass(), 20), 0, 0.17, 0), at(cyl(0.44, 0.85, red ? M.red() : M.black(), 14), 0, 0.74, 0), at(cyl(0.2, 0.3, M.brass(), 14), 0, 1.28, 0));
  }
  /* 有刻線的旋鈕，正面朝 +z */
  function dialKnob(r) {
    const g = new T.Group(), k = cyl(r, r * 0.72, M.black(), 28, r * 0.9); k.rotation.x = Math.PI / 2; k.position.z = r * 0.36; g.add(k);
    const cap = cyl(r * 0.62, r * 0.12, M.alu(), 24); cap.rotation.x = Math.PI / 2; cap.position.z = r * 0.76; g.add(cap);
    const mark = at(box(r * 0.14, r * 0.62, r * 0.1, M.white(), 0), 0, r * 0.55, r * 0.76); g.add(mark);
    g.set = u => { g.rotation.z = (0.75 - 1.5 * Math.max(0, Math.min(1, u))) * Math.PI; return g; };
    return g.set(0.5);
  }
  /* 電源供應器：琺瑯機殼、兩個數位窗、兩顆旋鈕 */
  function power(o) {
    o = o || {};
    const w = o.w || 15, h = o.h || 7.4, d = o.d || 10, g = new T.Group();
    g.add(at(box(w, h, d, M.enamel(), 0.5), 0, h / 2 + 0.5, 0));
    g.add(at(box(w - 0.9, h - 0.9, 0.3, M.dark(), 0.12), 0, h / 2 + 0.5, d / 2 + 0.02));
    [[-1, 1], [1, 1], [-1, -1], [1, -1]].forEach(p => g.add(at(cyl(0.6, 0.6, M.rubber(), 16), p[0] * (w / 2 - 1.3), 0.3, p[1] * (d / 2 - 1.3))));
    const n = (o.chan || [{}]).length;
    g.disp = []; g.knob = [];
    (o.chan || [{}]).forEach((c, i) => {
      const cx = n === 1 ? 0 : (i - (n - 1) / 2) * (w - 1.4) / n;
      const ds = at(display(w / n - 2.4, 1.9, { color: c.color, init: c.init }), cx, h - 0.9, d / 2 + 0.2); g.add(ds); g.disp.push(ds);
      const kn = at(dialKnob(1.05), cx - (n === 1 ? 2.6 : 0), h * 0.36 + 0.4, d / 2 + 0.2); g.add(kn); g.knob.push(kn);
      if (c.name) g.add(at(plate(c.name, Math.min(4.4, w / n - 1.6), 0.85, { bg: PANEL, edge: "rgba(0,0,0,0)", color: "#f0f2f4" }), cx, h - 2.35, d / 2 + 0.2));
    });
    // 接線柱在機頂後緣，導線往後繞，不擋住面板
    g.red = V(w / 2 - 2.2, h + 1.78, -d / 2 + 1.6); g.blk = V(w / 2 - 4.4, h + 1.78, -d / 2 + 1.6);
    g.add(at(post(true), g.red.x, h + 0.5, g.red.z), at(post(false), g.blk.x, h + 0.5, g.blk.z));
    return g;
  }
  /* 指針電表：正面朝 +z，set(-1…1 或 0…1) */
  function meter(o) {
    o = o || {};
    const w = o.w || 9.5, h = o.h || 9, d = o.d || 4.2, g = new T.Group(), zero = o.center ? 0 : -1;
    g.add(at(box(w, h, d, o.body || M.black(), 0.45), 0, h / 2, 0));
    const fw = w - 1.2, fh = h * 0.6, fy = h - fh / 2 - 0.6;
    let v1 = o.max || 1, v0 = o.min == null ? (o.center ? -v1 : 0) : o.min;
    const pivotY = 0.96, sweep = 0.82;
    const dial = face(fw, fh, (x, W, H) => {
      x.fillStyle = "#fbf8ee"; x.fillRect(0, 0, W, H);
      const cx = W / 2, cy = H * pivotY, R = H * 0.86; x.strokeStyle = "#23272d"; x.fillStyle = "#23272d";
      x.lineWidth = 4.5; x.beginPath(); x.arc(cx, cy, R, -Math.PI / 2 - sweep, -Math.PI / 2 + sweep); x.stroke();
      const nn = o.div || 10;
      for (let i = 0; i <= nn * 5; i++) {
        const u = i / (nn * 5) * 2 - 1, a = -Math.PI / 2 + u * sweep, big = i % 5 === 0, L = big ? 0.12 : 0.06;
        x.lineWidth = big ? 5 : 2.5; x.beginPath(); x.moveTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R); x.lineTo(cx + Math.cos(a) * R * (1 - L), cy + Math.sin(a) * R * (1 - L)); x.stroke();
      }
      x.textAlign = "center"; x.textBaseline = "middle"; x.font = "600 " + H * 0.11 + "px " + FONT;
      const lab = o.labels || 4;
      for (let i = 0; i <= lab; i++) {
        const u = i / lab * 2 - 1, a = -Math.PI / 2 + u * sweep;
        const v = Math.round((v0 + (v1 - v0) * i / lab) * 100) / 100;
        x.fillText((o.center && v > 0 ? "+" : "") + v, cx + Math.cos(a) * R * 0.77, cy + Math.sin(a) * R * 0.77);
      }
      x.font = "700 " + H * 0.2 + "px " + FONT; x.fillText(o.unit || "", cx, H * 0.6);
    }, { px: 60, init: "d" });
    g.add(at(dial, 0, fy, d / 2 + 0.03));
    // The dial and the needle share a pivot inside the glass, clear of the lower bezel.
    const piv = at(new T.Group(), 0, fy + fh * (0.5 - pivotY), d / 2 + 0.14), nl = fh * 0.84;
    const nd = at(box(0.1, nl, 0.05, M.red(), 0), 0, nl / 2, 0); piv.add(nd); g.add(piv);
    const pin = cyl(0.14, 0.04, M.brass(), 16); pin.rotation.x = Math.PI / 2; piv.add(at(pin, 0, 0, 0.035));
    g.add(at(box(w - 0.5, h - fh - 1.0, 0.24, M.dark(), 0.1), 0, (h - fh - 1.0) / 2 + 0.2, d / 2 + 0.04));
    g.add(at(box(fw, fh, 0.12, M.pane(), 0), 0, fy, d / 2 + 0.26));      // thin pane: no veil over the scale
    const scr = cyl(0.3, 0.2, M.steel(), 18); scr.rotation.x = Math.PI / 2; g.add(at(scr, 0, h - fh - 1.05, d / 2 + 0.2));
    const portZ = d / 2 + 0.1 + 0.9 * 1.28;
    g.red = V(w * 0.28, h * 0.13, portZ); g.blk = V(-w * 0.28, h * 0.13, portZ);
    const p1 = post(true), p2 = post(false); [p1, p2].forEach(p => { p.rotation.x = Math.PI / 2; p.scale.setScalar(0.9); });
    g.add(at(p1, g.red.x, g.red.y, d / 2 + 0.1), at(p2, g.blk.x, g.blk.y, d / 2 + 0.1));
    let cur = zero;
    g.set = (u, range) => {
      if (o.center && Number.isFinite(range) && range > 0 && range !== v1) {
        v1 = range; v0 = -range; dial.set(range);
      }
      u = Math.max(-1.06, Math.min(1.06, o.center ? u : u * 2 - 1));
      if (u !== cur) { cur = u; piv.rotation.z = -u * sweep; }
      return g;
    };
    cur = null; g.set(o.center ? 0 : 0);
    return g;
  }
  /* 電池盒：兩顆一號電池 */
  function battery(o) {
    o = o || {};
    const n = o.n || 2, L = n * 6.1 + 1.6, g = new T.Group();
    g.add(at(box(L + 1.2, 1, 5, M.black(), 0.3), 0, 0.5, 0));
    [-1, 1].forEach(s => g.add(at(box(0.7, 3.8, 4.2, M.black(), 0.2), s * (L / 2 + 0.2), 2.2, 0)));
    for (let i = 0; i < n; i++) {
      const cx = -L / 2 + 0.8 + 3.05 + i * 6.1, a = cyl(1.62, 4.2, M.tint(0x24427e, 0.38, 0.35), 32); a.rotation.z = Math.PI / 2; g.add(at(a, cx - 0.5, 2.75, 0));
      const b = cyl(1.63, 1.2, M.tint(0xd8a13a, 0.35, 0.5), 32); b.rotation.z = Math.PI / 2; g.add(at(b, cx + 2.2, 2.75, 0));
      const c = cyl(0.5, 0.36, M.steel(), 18); c.rotation.z = Math.PI / 2; g.add(at(c, cx + 2.96, 2.75, 0));
    }
    g.red = V(L / 2 + 0.2, 5.1, 0); g.blk = V(-L / 2 - 0.2, 5.1, 0);
    g.add(at(post(true), g.red.x, 4.1, 0), at(post(false), g.blk.x, 4.1, 0));
    return g;
  }
  /* 光暈（一律面向鏡頭） */
  function glow(color, size, opacity) {
    const s = new T.Sprite(new T.SpriteMaterial({ map: glowTexture(), color, transparent: true, opacity: opacity == null ? 0.9 : opacity, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false }));
    s.scale.setScalar(size); s.userData.shadow = false; s.userData.free = true;
    return s;
  }
  /* 小燈泡＋燈座，set(0…1) */
  function bulb(o) {
    o = o || {};
    const r = o.r || 1.9, g = new T.Group();
    g.add(at(cyl(2.6, 0.9, M.black(), 32), 0, 0.45, 0), at(cyl(1.15, 1.5, M.brass(), 28), 0, 1.5, 0));
    const gl = lathe([[0.72, 0], [0.86, 0.5], [r * 0.92, r * 0.95], [r, r * 1.5], [r * 0.82, r * 2.15], [r * 0.42, r * 2.5], [0, r * 2.6]], M.glass(), 40); g.add(at(gl, 0, 2.1, 0));
    const fil = tube([V(-0.55, 0, 0), V(-0.5, 1.3, 0), V(-0.25, 1.75, 0.1), V(0, 1.4, -0.1), V(0.25, 1.75, 0.1), V(0.5, 1.3, 0), V(0.55, 0, 0)], 0.055, new T.MeshBasicMaterial({ color: 0x5a4a3a, toneMapped: false }), 40); g.add(at(fil, 0, 2.3, 0));
    const h = at(glow(0xffc463, 11, 0), 0, 4.2, 0), core = at(glow(0xfff0cf, 4, 0), 0, 4.2, 0); g.add(h, core);
    const c0 = new T.Color(0x5a4a3a), c1 = new T.Color(0xffd98c);
    g.set = u => { u = Math.max(0, Math.min(1, u)); fil.material.color.copy(c0).lerp(c1, Math.min(1, u * 1.6)); h.material.opacity = u * 0.85; core.material.opacity = Math.min(1, u * 1.3); h.scale.setScalar(6 + u * 9); return g; };
    // Two insulated posts sit on the front of the socket, clear of the glass.
    [true, false].forEach(red => {
      const p = post(red), x = red ? 1.7 : -1.7;
      p.scale.setScalar(0.78); g.add(at(p, x, 0.9, 1.2));
      g[red ? "red" : "blk"] = V(x, 0.9 + 1.28 * 0.78, 1.2);
    });
    return g.set(0);
  }
  /* 立體箭頭：set(起點, 終點)。長度太短就藏起來 */
  function arrow(color, r) {
    r = r || 0.22;
    const m = M.flat(color), sh = mesh(new T.CylinderGeometry(r, r, 1, 14), m), hd = mesh(new T.ConeGeometry(r * 2.7, 1, 20), m);
    const g = grp(sh, hd); g.userData.shadow = false; g.userData.free = true; sh.userData.shadow = hd.userData.shadow = false;
    const d = V(0, 0, 0);
    g.tip = V(0, 0, 0);
    g.set = (a, b) => {
      d.copy(b).sub(a); const L = d.length();
      g.visible = L > r * 2.2; if (!g.visible) return g;
      const hl = Math.min(r * 7, L * 0.45), sl = L - hl;
      g.position.copy(a); g.quaternion.setFromUnitVectors(UP, d.divideScalar(L));
      sh.scale.set(1, sl, 1); sh.position.y = sl / 2; hd.scale.set(1, hl, 1); hd.position.y = sl + hl / 2;
      g.tip.copy(b);
      return g;
    };
    return g;
  }
  /* 可以改形狀的線（軌跡）：預先配好長度，每格只改座標 */
  function path(n, r, m) {
    const seg = 8, geo = new T.BufferGeometry(), pos = new Float32Array(n * seg * 3), idx = [];
    for (let i = 0; i < n - 1; i++) for (let j = 0; j < seg; j++) { const a = i * seg + j, b = i * seg + (j + 1) % seg, c = a + seg, d = b + seg; idx.push(a, c, b, b, c, d); }
    geo.setAttribute("position", new T.BufferAttribute(pos, 3)); geo.setIndex(idx);
    const o = mesh(geo, m); o.frustumCulled = false; o.userData.shadow = false; o.userData.free = true;
    const t = V(0, 0, 0), nn = V(0, 0, 0), bb = V(0, 0, 0), ref = V(0, 0, 0);
    /* pts：Vector3 陣列（可少於 n）；rad(i) 可讓線越舊越細 */
    o.set = (pts, rad) => {
      const c = Math.min(n, pts.length); o.visible = c > 1; if (!o.visible) return o;
      for (let i = 0; i < c; i++) {
        t.copy(pts[Math.min(c - 1, i + 1)]).sub(pts[Math.max(0, i - 1)]).normalize();
        ref.set(0, 1, 0); if (Math.abs(t.y) > 0.92) ref.set(1, 0, 0);
        nn.crossVectors(ref, t).normalize(); bb.crossVectors(t, nn);
        const q = r * (rad ? rad(i / (c - 1)) : 1);
        for (let j = 0; j < seg; j++) { const a = j / seg * TAU, k = (i * seg + j) * 3, ca = Math.cos(a) * q, sa = Math.sin(a) * q; pos[k] = pts[i].x + nn.x * ca + bb.x * sa; pos[k + 1] = pts[i].y + nn.y * ca + bb.y * sa; pos[k + 2] = pts[i].z + nn.z * ca + bb.z * sa; }
      }
      geo.setDrawRange(0, (c - 1) * seg * 6); geo.attributes.position.needsUpdate = true;
      return o;
    };
    return o;
  }
  /* 小羅盤：set(x, z) 指針轉到水平面上的那個方向 */
  function compass(r) {
    // Dark dial: the white (S) end was lost on a white one.
    const g = grp(at(cyl(r, r * 0.42, M.brass(), 36), 0, r * 0.21, 0), at(cyl(r * 0.88, 0.05, M.tint(0x2a3037, 0.7), 36), 0, r * 0.43, 0));
    const nd = at(new T.Group(), 0, r * 0.52, 0), ng = new T.ConeGeometry(r * 0.17, r * 0.74, 4);
    const a = mesh(ng, M.tint(0xc8352b, 0.4)), b = mesh(ng, M.tint(0xe8ecf0, 0.4));
    a.rotation.z = -Math.PI / 2; a.position.x = r * 0.37; b.rotation.z = Math.PI / 2; b.position.x = -r * 0.37; a.scale.x = b.scale.x = 0.35;      // local x is vertical here: lay the needle flat
    nd.add(a, b, at(cyl(r * 0.09, r * 0.16, M.brass(), 14), 0, 0, 0)); g.add(nd);
    g.add(at(cyl(r * 0.9, 0.06, M.pane(), 36), 0, r * 0.66, 0));
    g.set = (x, z) => { nd.rotation.y = Math.atan2(-z, x); return g; };
    return g;
  }
  /* 條形磁鐵，N 在 +x */
  function barMagnet(L, w, h) {
    const n = at(box(L / 2, h, w, M.red(), 0.22), L / 4, h / 2, 0), s = at(box(L / 2, h, w, M.blue(), 0.22), -L / 4, h / 2, 0);
    const pn = plate("N", w * 0.8, w * 0.8, { bg: "rgba(0,0,0,0)", edge: "rgba(0,0,0,0)" }), ps = plate("S", w * 0.8, w * 0.8, { bg: "rgba(0,0,0,0)", edge: "rgba(0,0,0,0)" });
    [pn, ps].forEach(p => { p.rotation.x = -Math.PI / 2; p.material.transparent = true; });
    return grp(n, s, at(pn, L * 0.36, h + 0.02, 0), at(ps, -L * 0.36, h + 0.02, 0));
  }
  /* 螺旋線圈，軸沿 x */
  function helix(R, L, turns, r, m) {
    const pts = [], n = Math.round(turns * 22);
    for (let i = 0; i <= n; i++) { const a = i / n * turns * TAU; pts.push(V(-L / 2 + L * i / n, Math.cos(a) * R, Math.sin(a) * R)); }
    const c = new T.CatmullRomCurve3(pts);
    return mesh(new T.TubeGeometry(c, n * 2, r, 8, false), m || M.copper());
  }
  /* 光具座：鋁軌＋刻度＋腳，軸沿 x；y 為軌面高度 */
  function rail(len, o) {
    o = o || {};
    const g = new T.Group(), y = 2.1;
    g.add(at(box(len, 1.5, 4.2, M.dark(), 0.2), 0, y - 0.75, 0), at(box(len, 0.45, 1.1, M.alu(), 0.1), 0, y + 0.12, 1.2), at(box(len, 0.45, 1.1, M.alu(), 0.1), 0, y + 0.12, -1.2));
    [-1, 1].forEach(s => { g.add(at(box(2.2, 1.5, 7.4, M.iron(), 0.3), s * (len / 2 - 2.4), 0.8, 0)); g.add(at(box(0.9, 2.6, 4.8, M.iron(), 0.25), s * (len / 2 + 0.1), y - 0.4, 0)); });
    const width = len - 1.4, from = o.v0 || 0, to = o.v1 == null ? len : o.v1;
    const pad = o.pitch ? (width - (to - from) * o.pitch) / 2 : 0;
    const f = scaleFace(width, 1.3, from, to, o.step || 1, o.major || 10, { fs: 0.44, pad });
    g.add(at(f, 0, y - 0.72, 2.12));
    g.y = y + 0.34;
    return g;
  }
  /* 光具座的滑座＋立桿；top 為立桿頂端離軌面的高度 */
  function rider(top, o) {
    o = o || {};
    const g = grp(at(box(3.4, 1.5, 5.2, o.color || M.blue(), 0.3), 0, 0.5, 0), at(cyl(0.42, Math.max(0.5, top - 1), M.steel(), 20), 0, 1.2 + Math.max(0.5, top - 1) / 2, 0), at(cyl(0.8, 1.2, M.iron(), 22), 0, 1.7, 0));
    const w = wing(M.black(), 0.55, 2.6 - 2.5); w.rotation.x = Math.PI / 2; w.position.set(0, 0.5, 2.5); g.add(w);
    return g;
  }

  /* 可以改兩端的細桿：繩子、電子束、尺寸線 */
  function link(r, m, seg) {
    const o = mesh(new T.CylinderGeometry(r, r, 1, seg || 12), m), d = V(0, 0, 0); o.userData.free = true;
    o.set = (a, b) => {
      d.copy(b).sub(a); const L = d.length();
      o.visible = L > 1e-3; if (!o.visible) return o;
      o.position.copy(a).addScaledVector(d, 0.5); o.quaternion.setFromUnitVectors(UP, d.divideScalar(L)); o.scale.set(1, L, 1);
      return o;
    };
    return o;
  }
  /* 虛線：固定段數，兩端可動 */
  function dash(n, r, m) {
    const g = new T.Group(), a = V(0, 0, 0), b = V(0, 0, 0); g.userData.free = true;
    for (let i = 0; i < n; i++) { const l = link(r, m, 8); l.userData.shadow = false; g.add(l); }
    g.set = (p, q) => { g.children.forEach((l, i) => l.set(a.copy(p).lerp(q, i / n), b.copy(p).lerp(q, (i + 0.55) / n))); return g; };
    return g;
  }
  /* 凸多邊形柱：pts 是俯視的 [x, z] 頂點，從第一點扇形展開（扇形、斜切的玻璃板都用它） */
  function prism(o, pts, y0, y1) {
    const n = pts.length, pos = [], tri = (a, b, c) => pos.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
    const up = p => [p[0], y1, p[1]], lo = p => [p[0], y0, p[1]];
    for (let i = 1; i < n - 1; i++) { tri(up(pts[0]), up(pts[i]), up(pts[i + 1])); tri(lo(pts[0]), lo(pts[i + 1]), lo(pts[i])); }
    for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % n]; tri(lo(a), lo(b), up(b)); tri(lo(a), up(b), up(a)); }
    const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
    if (o.geometry) o.geometry.dispose(); o.geometry = g;
    return o;
  }
  /*
   * 電場向量：沿 x 軸排一列短桿，桿尖連成波形。
   * set(x0, x1, y, amp, dir(x), k, ph)：dir 是振動方向（0 = 鉛直，往 +z 轉為正），非偏振光就讓 dir 隨位置亂跳。
   */
  function fieldWave(color, n, r) {
    const g = new T.Group(); g.userData.free = true;
    const m = M.flat(color), sticks = new T.InstancedMesh(new T.CylinderGeometry(r || 0.06, r || 0.06, 1, 8), M.flat(color, 0.75), n); sticks.frustumCulled = false; sticks.userData.shadow = false;
    const curve = path(n, (r || 0.06) * 1.9, m); g.add(sticks, curve);
    const m4 = new T.Matrix4(), q = new T.Quaternion(), p = V(0, 0, 0), sc = V(1, 1, 1), d = V(0, 0, 0), pts = Array.from({ length: n }, () => V(0, 0, 0));
    g.set = (x0, x1, y, amp, dir, k, ph, line) => {
      g.visible = amp > 0.03; if (!g.visible) return g;
      for (let i = 0; i < n; i++) {
        const x = x0 + (x1 - x0) * i / (n - 1), a = dir(x), e = amp * Math.cos(k * x - ph);
        d.set(0, Math.cos(a), Math.sin(a)); pts[i].set(x, y + d.y * e, d.z * e);
        if (e < 0) d.negate(); q.setFromUnitVectors(UP, d); p.set(x, y + (pts[i].y - y) / 2, pts[i].z / 2); sc.set(1, Math.max(1e-3, Math.abs(e)), 1);
        sticks.setMatrixAt(i, m4.compose(p, q, sc));
      }
      sticks.instanceMatrix.needsUpdate = true; if (line === false) curve.visible = false; else curve.set(pts);
      return g;
    };
    return g;
  }
  /* 單窗數位儀器：計時器、特斯拉計、光度計、電子秤都用它 */
  function counter(o) {
    o = o || {};
    const w = o.w || 9.5, h = o.h || 5, d = o.d || 6.5, g = new T.Group();
    g.add(at(box(w, h, d, o.body || M.enamel(), 0.45), 0, h / 2 + 0.3, 0), at(box(w - 0.8, h - 0.8, 0.26, M.dark(), 0.1), 0, h / 2 + 0.3, d / 2));
    [[-1, 1], [1, 1], [-1, -1], [1, -1]].forEach(p => g.add(at(cyl(0.45, 0.4, M.rubber(), 14), p[0] * (w / 2 - 0.9), 0.2, p[1] * (d / 2 - 0.9))));
    const ds = at(display(w - 1.7, h * 0.46, { color: o.color, init: o.init }), 0, h * 0.62 + 0.3, d / 2 + 0.16); g.add(ds);
    if (o.name) g.add(at(plate(o.name, w - 1.9, h * 0.2, { bg: PANEL, edge: "rgba(0,0,0,0)", color: "#f0f2f4" }), 0, h * 0.24 + 0.2, d / 2 + 0.16));
    g.set = v => { ds.set(v); return g; };
    g.jack = V(w / 2 - 1.2, h * 0.6, -d / 2);
    return g;
  }

  Object.assign(PL.lab3d.kit, { M, P: { link, dash, counter, prism, fieldWave, mesh, at, grp, box, cyl, ball, torus, lathe, rod, tube, annulus, cable, face, plate, display, scaleFace, wing, stand, clampArm, post, dialKnob, power, meter, battery, glow, bulb, arrow, path, compass, barMagnet, helix, rail, rider } });
})();
