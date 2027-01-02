/* lab3d/scenes-em.js — 電與磁的立體場景 */
(function () {
  "use strict";
  const PL = window.PhysicsLab;
  if (!PL || !PL.lab3d) return;
  const T = window.THREE, TAU = Math.PI * 2, scene = PL.lab3d.scene;

  /* ================= 磁場與勞侖茲力：亥姆霍茲線圈＋發光球管 =================
   * 平面圖上只看得到一個圓。立體版要讓學生看見的是「為什麼是圓」：
   * 磁場沿著線圈的軸、速度在圓的平面上、力同時垂直於兩者，三個方向要從側面看才分得開。 */
  scene("lorentz", {
    question: "速さを 2 倍にすると、粒子が 1 周する時間は長くなりますか？",
    answer: "なりません。速さが 2 倍になると円周の長さも 2 倍になり、1 周の時間はちょうど同じです。周期は質量、電荷、磁場だけで決まります。",
    radius: 24,
    views: [
      { id: "main", label: "全体", az: 27, el: 13, r: 74, at: [0, 14.5, 0] },
      { id: "front", label: "正面から", say: "正面から見ると、試験によく出る図になります。磁場は画面の奥に向かい、力はいつも円の中心を向くので、円を描きます。", az: 0, el: 2, r: 56, at: [0, 18.6, 0] },
      { id: "side", label: "横から磁場を見る", say: "横から見ると、磁場は左から右へぬけ、円の面に垂直です。力は円の面の中にあり、中心を向きます。", az: 82, el: 8, r: 66, at: [0, 17, 0] },
      { id: "gun", label: "粒子銃", az: 16, el: 8, r: 27, at: [0, 16.5, 0] }
    ],
    build(k) {
      const { P, M, V, world, label, part } = k, { at, grp, box, cyl, lathe, annulus, helix } = P;
      const CY = 19.2, RB = 8, RC = 10.6;
      // 機座：兩個數位窗直接報出線圈電流與加速電壓
      const psu = P.power({ w: 24, h: 6.2, d: 13, chan: [{ name: "コイルの電流", color: "#86e6ff", init: "1.92 A" }, { name: "加速電圧", color: "#ffd27a", init: "182 V" }] });
      world.add(psu);
      // 兩個線圈：米色骨架、銅線繞組，軸沿 z
      const rings = new T.Group();
      [-1, 1].forEach(s => {
        const ring = new T.Group();
        const f1 = annulus(RC - 1.15, RC + 1.35, 0.36, M.enamel()), f2 = f1.clone(), w = annulus(RC - 0.75, RC + 0.95, 1.5, M.copper());
        f1.position.y = 0.85; f2.position.y = -0.85;
        ring.add(f1, f2, w);
        for (let i = 0; i < 6; i++) { const g = P.torus(RC + 0.96, 0.05, M.tint(0x7d421c, 0.5, 0.6), 96); g.rotation.x = Math.PI / 2; g.position.y = -0.62 + i * 0.25; ring.add(g); }
        for (let i = 0; i < 4; i++) { const a = Math.PI / 4 + i * Math.PI / 2, sc = cyl(0.36, 2.3, M.steel(), 16); sc.position.set(Math.cos(a) * (RC + 1.05), 0, Math.sin(a) * (RC + 1.05)); ring.add(sc); }
        ring.rotation.x = Math.PI / 2; ring.position.set(0, CY, s * 5.3);
        rings.add(ring);
        [-1, 1].forEach(q => rings.add(at(box(1.5, CY - RC - 5.6, 1.9, M.enamel(), 0.3), q * 6.4, 6.4 + (CY - RC - 5.6) / 2 - 0.1, s * 5.3)));
      });
      [-1, 1].forEach(q => rings.add(P.rod(V(q * (RC + 1.05), CY, -5.3), V(q * (RC + 1.05), CY, 5.3), 0.34, M.steel())));
      world.add(rings);
      // 球管：裡面偏暗，發光的軌跡才看得清楚
      const tube = new T.Group(); tube.position.y = CY;
      const inner = P.mesh(new T.SphereGeometry(RB * 0.985, 56, 40), new T.MeshBasicMaterial({ color: 0x141b27, side: T.BackSide, transparent: true, opacity: 0.93, depthWrite: false })); inner.renderOrder = 1; inner.userData.shadow = false;
      const glass = P.mesh(new T.SphereGeometry(RB, 64, 48), M.glass()); glass.renderOrder = 6; glass.userData.shadow = false;
      const neck = lathe([[2.3, -RB * 0.955], [1.75, -RB - 0.4], [1.6, -RB - 1.6], [1.7, -RB - 2.6]], M.glass(), 40); neck.renderOrder = 6;
      const sock = at(cyl(2.2, 3.0, M.black(), 40), 0, -RB - 3.6, 0), cuff = at(cyl(2.35, 0.5, M.brass(), 40), 0, -RB - 2.2, 0);
      tube.add(inner, glass, neck, sock, cuff); world.add(tube);
      // 粒子槍（狀態裡的位置是以球心為原點的公分）
      const gun = new T.Group(); gun.position.y = CY;
      const gy = -0.55 * RB, stem = at(cyl(0.18, RB - 0.55 * RB + 0.8, M.steel(), 14), 0, (gy - RB) / 2 - 0.4, 0);
      const barrel = grp(cyl(0.72, 1.5, M.steel(), 24), at(cyl(0.86, 0.3, M.brass(), 24), 0, 0.7, 0), at(cyl(0.5, 0.7, M.dark(), 24), 0, 1.15, 0), at(cyl(0.86, 0.3, M.brass(), 24), 0, -0.6, 0));
      barrel.rotation.z = -Math.PI / 2; barrel.position.y = gy; const muzzle = at(P.glow(0xffa95a, 2.6, 0.9), 0, gy, 0);
      [-0.4, 0.4].forEach(d => gun.add(at(cyl(0.09, RB - 0.55 * RB + 0.8, M.brass(), 10), d, (gy - RB) / 2 - 0.4, 0)));
      gun.add(stem, barrel, muzzle); gun.traverse(o => { if (o.isMesh) o.renderOrder = 3; }); world.add(gun);
      // 軌跡：一條亮芯加一層光暈
      const N = 160, core = P.path(N, 0.13, M.flat(0xffffff)), halo = P.path(N, 0.5, null);
      halo.material = new T.MeshBasicMaterial({ color: 0x5fffd6, transparent: true, opacity: 0.28, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false });
      core.renderOrder = 4; halo.renderOrder = 4; core.position.y = halo.position.y = CY; world.add(core, halo);
      core.material = new T.MeshBasicMaterial({ color: 0x9dffe8, toneMapped: false });
      const dot = P.ball(0.42, new T.MeshBasicMaterial({ color: 0x4d9bff, toneMapped: false }), 24), dglow = P.glow(0x7fd8ff, 3.6, 0.9); dot.userData.shadow = false; dot.renderOrder = 5; dglow.renderOrder = 5;
      const hit = P.glow(0xffe08a, 6, 0.95); hit.renderOrder = 5; world.add(dot, dglow, hit);
      const av = P.arrow(0xffffff, 0.14), af = P.arrow(0xffc34d, 0.14); av.traverse(o => o.renderOrder = 7); af.traverse(o => o.renderOrder = 7); world.add(av, af);
      // 磁場：沿著軸穿過球管，越強越多條
      const bs = []; for (let i = 0; i < 13; i++) { const a = i * 2.39996, q = Math.sqrt((i + 0.4) / 13) * 9.4, ar = P.arrow(0x3f86e0, 0.11); ar.position.y = 0; bs.push({ ar, x: Math.cos(a) * q, y: Math.sin(a) * q }); world.add(ar); }
      const tv = label("v", av.tip, { cls: "is-vec", dy: -12,
        axis:[0,(v,s,[x,y,z],start)=>[x+(v-start)*s.dir*Math.cos(s.th),y+(v-start)*Math.sin(s.th),z]] }), tf = label("F", af.tip, { cls: "is-vec is-warn", dy: -12 }), tb = label("磁場 B", V(3.4, CY + 5, -13.5), { cls: "is-vec is-blue", dy: -4,
        axis:[1,(v,s,[x,y,z],start)=>[x,y,z-9*(v-start)]] });
      part("ヘルムホルツコイル", V(-9.2, CY + 8.4, 5.3)); part("ガラスの球形管（低圧の気体）", V(5.2, CY + 5.6, 2)); part("粒子銃", V(0, CY + gy, 0), { dy: 24 }); part("コイルの電流", V(-6, 5, 6.7), { dy: 18 }); part("加速電圧", V(6, 5, 6.7), { dy: 18 });
      const pts = Array.from({ length: N }, () => V(0, 0, 0)), a = V(0, 0, 0), b = V(0, 0, 0);
      let lastKey = "";
      return {
        update(s) {
          const g = gy, cy = g + s.r;
          psu.disp[0].set(PL.fmt(s.I, 2) + " A"); psu.disp[1].set(Math.round(s.U) + " V"); psu.knob[0].set(s.nB); psu.knob[1].set(s.nv);
          const key = [s.r.toFixed(3), s.dir, s.thEnd.toFixed(3)].join();
          if (key !== lastKey) {
            lastKey = key;
            for (let i = 0; i < N; i++) { const th = s.thEnd * i / (N - 1); pts[i].set(s.dir * s.r * Math.sin(th), cy - s.r * Math.cos(th), 0); }
            core.set(pts); halo.set(pts); barrel.rotation.z = -s.dir * Math.PI / 2; muzzle.position.x = s.dir * 1.5;
            const c = s.pos ? 0xff9bd0 : 0x9dffe8; core.material.color.setHex(c); halo.material.color.setHex(s.pos ? 0xff6fbf : 0x5fffd6); dot.material.color.setHex(s.pos ? 0xff5a5a : 0x4d9bff);
          }
          const x = s.dir * s.r * Math.sin(s.th), y = CY + cy - s.r * Math.cos(s.th), L = 4.2;
          dot.position.set(x, y, 0); dglow.position.set(x, y, 0);
          a.set(x, y, 0); av.set(a, b.set(x + s.dir * Math.cos(s.th) * L, y + Math.sin(s.th) * L, 0));
          af.set(a, b.set(x + (0 - x) / s.r * L * 0.8, y + (CY + cy - y) / s.r * L * 0.8, 0));
          const e = pts[N - 1]; hit.visible = s.thEnd < TAU - 1e-6; if (hit.visible) hit.position.set(e.x, CY + e.y, 0.2);
          const n = Math.round(4 + s.nB * 9);
          bs.forEach((q, i) => { if (i < n) q.ar.set(a.set(q.x, CY + q.y, 14), b.set(q.x, CY + q.y, -14)); else q.ar.visible = false; });
          tv.show(av.visible); tf.show(af.visible);
        },
        hero: s => ({ label: "回転半径 r", value: s.r, unit: "cm" }),
        caption: s => s.thEnd < TAU - 1e-6 ? "円が大きすぎて、粒子がガラスに当たっています。磁場を強くするか速さを小さくすると、円は管の中におさまります。"
          : "力 F はいつも速度 v に垂直で、向きだけを変えて速さは変えません。だから円を描きます。横から見ると、F と v と磁場 B がたがいに垂直だとわかります。"
      };
    }
  });

  const DEG = Math.PI / 180, fmt = PL.fmt, clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  /* 馬達與發電機共用：兩塊弧面磁極、鐵軛，磁場由左（N）往右（S） */
  function poles(k, Y, o) {
    const { P, M, V, world } = k, { at, grp, box } = P, g = new T.Group(), R = o.R, D = o.D;
    const block = (sg, m) => {
      const pts = [], n = 18, h = o.H / 2, back = R + o.W, q = Math.asin((h - 0.3) / R); for (let i = 0; i <= n; i++) { const a = -q + 2 * q * i / n; pts.push([Math.cos(a) * R, Math.sin(a) * R]); }
      const sh = new T.Shape(); sh.moveTo(back, -h); sh.lineTo(back, h); sh.lineTo(R * Math.cos(q) + 0.4, h); for (let i = n; i >= 0; i--) sh.lineTo(pts[i][0], pts[i][1]); sh.lineTo(R * Math.cos(q) + 0.4, -h); sh.closePath();
      const ex = new T.ExtrudeGeometry(sh, { depth: D, bevelEnabled: true, bevelSize: 0.18, bevelThickness: 0.18, bevelSegments: 2, curveSegments: 24 }); ex.translate(0, 0, -D / 2);
      const b = new T.Mesh(ex, m); if (sg < 0) b.rotation.y = Math.PI; return b;
    };
    const n = block(-1, M.red()), s = block(1, M.blue()); g.add(n, s);
    [[-1, "N"], [1, "S"]].forEach(([sg, t]) => { const p = P.plate(t, 3, 3, { bg: "rgba(0,0,0,0)", edge: "rgba(0,0,0,0)" }); p.material.transparent = true; p.position.set(sg * (R + o.W * 0.55), 0, D / 2 + 0.22); g.add(p); });
    g.position.y = Y; world.add(g, at(box(2 * (R + o.W) + 1.5, 1.6, D * 0.8, M.iron(), 0.3), 0, 0.8, 0));
    [-1, 1].forEach(sg => world.add(at(box(o.W * 0.72, Y - o.H / 2 - 1.2, D * 0.66, M.iron(), 0.25), sg * (R + o.W * 0.6), (Y - o.H / 2 + 1.4) / 2, 0)));
    return g;
  }
  /* 細腳軸承：一根鋼桿頂著一個環，不擋視線 */
  function bearing(k, Y, z) {
    const { P, M, V, world } = k, ring = P.torus(0.78, 0.28, M.steel(), 30); ring.position.set(0, Y, z);
    world.add(ring, P.rod(V(0, 0.6, z), V(0, Y - 0.9, z), 0.42, M.steel()), P.at(P.box(6.4, 1, 2.6, M.iron(), 0.3), 0, 0.5, z));
  }
  /* 電刷：低矮木座上豎起一片彈性銅片，頂端的碳刷貼著銅環 */
  function brush(k, Y, side, z, r) {
    const { P, M, V, world } = k, x0 = side * (r + 2.1), x1 = side * (r + 0.55), len = Math.hypot(x0 - x1, Y - 2), s = P.box(0.18, len, 0.85, M.brass(), 0.04);
    s.position.set((x0 + x1) / 2, 2 + (Y - 2) / 2, z); s.rotation.z = Math.atan2(x0 - x1, Y - 2);
    const x = side * (r + 3.2), pad = P.at(P.box(0.8, 1.3, 1, M.black(), 0.1), side * (r + 0.39), Y, z);
    const lug = P.at(P.box(1.9, 0.16, 0.92, M.brass(), 0.04), x - side * 0.4, 2.18, z);
    world.add(s, pad, lug, P.at(P.post(side > 0), x, 2.26, z));
    return V(x, 2.26 + 1.28, z);
  }
  /* 矩形線圈：半寬 a（垂直軸向）、半長 b（沿軸），圓角；回傳中心線的點，沿著它跑電流光點 */
  function loopPath(V, a, b, n) {
    const c = 0.9, pts = [], line = (x0, z0, x1, z1, m) => { for (let i = 0; i < m; i++) pts.push(V(0, x0 + (x1 - x0) * i / m, z0 + (z1 - z0) * i / m)); }, arc = (cx, cz, a0) => { for (let i = 0; i < 5; i++) { const q = a0 + i / 5 * Math.PI / 2; pts.push(V(0, cx + Math.cos(q) * c, cz + Math.sin(q) * c)); } };
    line(a, -b + c, a, b - c, n); arc(a - c, b - c, 0); line(a - c, b, -a + c, b, n); arc(-a + c, b - c, Math.PI / 2); line(-a, b - c, -a, -b + c, n); arc(-a + c, -b + c, Math.PI); line(-a + c, -b, a - c, -b, n); arc(a - c, -b + c, -Math.PI / 2);
    return pts;
  }
  // One open conductor. The end runs stay straight, in lanes either side of the
  // shaft. Only advance to the next lane on a long straight run. The y-z
  // projection, including the corner radii, is identical on every turn.
  function winding(k, rot, turns, radius) {
    const { T, V, M } = k, loop = loopPath(V, GEN.a, GEN.b, 10), n = loop.length;
    const start = loop.findIndex(p => Math.abs(p.y) < 1e-8 && p.z > 0), pts = [];
    const lane = u => (u - turns / 2) * 0.76 + (u < turns / 2 ? -0.98 : 0.98);
    for (let i = 1; i < turns * n; ++i) {
      const p = loop[(start + i) % n].clone(), u = i / n;
      const leg = Math.floor(2 * u), z = leg % 2 ? -p.z : p.z;
      const f = clamp(0.5 - z / (2 * (GEN.b - 0.9)), 0, 1);
      p.x = (1 - f) * lane(leg / 2) + f * lane((leg + 1) / 2);
      pts.push(p);
    }
    const curve = new T.CatmullRomCurve3(pts, false, "catmullrom", 0.3);
    curve.arcLengthDivisions = turns * 200;
    rot.add(new T.Mesh(new T.TubeGeometry(curve, turns * 160, radius, 10, false), M.copper()));
    const startPost = pts[0], endPost = pts[pts.length - 1];
    for (const p of [startPost, endPost]) {
      const contact = k.P.ball(radius + 0.02, M.brass(), 14); contact.position.copy(p); rot.add(contact);
    }
    return { curve, start: startPost, end: endPost };
  }
  /* 沿著繞組移動的電流光點 */
  function runners(k, parent, curve, n, size) {
    const a = Array.from({ length: n }, () => { const s = k.P.glow(0xffe27a, size, 0.95); s.renderOrder = 7; parent.add(s); return s; }), p = k.V(0, 0, 0);
    return { set(phase, on) { a.forEach((s, i) => { s.visible = on; if (on) { curve.getPointAt((((i / n + phase) % 1) + 1) % 1, p); s.position.copy(p); } }); } };
  }

  /* ================= 螺線管的磁場 =================
   * 磁力線沿用平面圖用橢圓積分追出來的那一組，繞著軸轉四個方向，看得出來它是立體的一束。 */
  const SOL = { y: 13 };
  scene("solenoid-field", {
    question: "管の中と外で、磁場の向きは同じですか？",
    answer: "逆です。磁力線は管の中では S から N へ進み、N 極を出ると外を回って S 極にもどる、閉じた線になっています。",
    radius: 31,
    views: [
      { id: "main", label: "全体", az: -24, el: 19, r: 88, at: [1, 10.5, 0] },
      { id: "side", label: "正面から", az: 0, el: 3, r: 84, at: [0, 11.5, 0] },
      { id: "end", label: "管の口を見る", say: "管の口から電流の回る向きを見ます。右手の 4 本の指を電流にそって曲げると、親指の指す側が N 極です。", az: 64, el: 12, r: 44, at: s => [(s.L || 30) / 2 - 2, 12.5, 0] },
      { id: "bore", label: "管の中をのぞく", say: "管の中をのぞくと、磁力線はまっすぐで間隔もそろっています。だから管の中の磁場は一様です。", az: 86, el: 4, r: 27, at: s => [(s.L || 30) / 2 - 5, SOL.y, 0] }
    ],
    build(k) {
      const { P, M, V, world, label, part } = k, { at, grp, box, cyl } = P, Y = SOL.y;
      let coil = null, former = null, curve = null, key = "", fkey = "";
      const cg = new T.Group(); cg.position.y = Y; world.add(cg);
      const feet = [-1, 1].map(() => { const g = grp(box(1.6, 1.2, 9, M.black(), 0.3), at(box(1.2, Y - 1, 3.4, M.tint(0x2f6b72, 0.5), 0.3), 0, (Y - 1) / 2, 0)); world.add(g); return g; });
      const caps = [-1, 1].map(() => { const c = P.annulus(1, 2, 0.5, M.tint(0x2f6b72, 0.5), 60); c.rotation.z = Math.PI / 2; cg.add(c); return c; });
      // 磁力線：4 條 × 4 個方位，箭頭另外用一組錐體
      const lineM = new T.MeshBasicMaterial({ color: 0x3f86e0, transparent: true, opacity: 0.85, toneMapped: false }), lines = Array.from({ length: 24 }, () => { const p = P.path(96, 0.075, lineM); world.add(p); return p; }), heads = new T.InstancedMesh(new T.ConeGeometry(0.3, 1.05, 14), lineM, 72); heads.frustumCulled = false; heads.userData.shadow = false; heads.userData.free = true; world.add(heads);
      // 霍爾探棒
      const pr = new T.Group(), rod = P.link(0.2, M.steel()), down = P.link(0.42, M.steel()), tip = grp(cyl(0.34, 1.5, M.black(), 18), at(box(0.3, 0.7, 0.62, M.brass(), 0.05), 0, -0.6, 0)), grip = box(4.6, 1.3, 1.3, M.black(), 0.3), foot = cyl(2.8, 0.9, M.dark(), 40); tip.rotation.z = Math.PI / 2; pr.add(rod, down, tip, grip, foot); world.add(pr);
      const tm = P.counter({ w: 11.5, h: 5.6, d: 6.6, name: "テスラメーター", color: "#86e6ff", init: "0 mT" }); tm.position.set(14, 0, 12); tm.rotation.y = -0.14; world.add(tm);
      const ps = P.power({ w: 11.5, h: 6, d: 7.6, chan: [{ name: "直流電源", color: "#ffd27a", init: "2.00 A" }] }); ps.position.set(-14, 0, 12); ps.rotation.y = 0.14; world.add(ps);
      // 三個指南針：兩端與管子外側
      const comp = [-1, 0, 1].map(() => { const g = grp(P.compass(1.75), at(cyl(0.3, Y - 1, M.steel(), 14), 0, -(Y - 1) / 2 - 0.1, 0), at(cyl(1.7, 0.6, M.dark(), 30), 0, -Y + 0.7, 0)); world.add(g); return g; });
      const tN = label("N", V(0, 0, 0), { cls: "is-red is-text" }), tS = label("S", V(0, 0, 0), { cls: "is-blue is-text" });
      const tag = part("コイル", V(0, Y - 3, 0), { dy: 20 });
      label("電流 I", V(-14, 6.4, 12), { cls: "is-text", dy: -16, side: -1, axis: [0, (v, s, [x, y, z], start) => [x + 3.5 * (v - start), y, z]] });
      const tNcnt = label("巻き数 N", V(0, Y - 3, 0), { cls: "is-text", dy: 30, axis: [1, (v, s, [x, y, z], start) => [x + (v - start) * 0.024, y, z]] });
      const tL = label("長さ L", V(15.45, Y, 0), { cls: "is-text", dy: 12, side: 1, axis: [2, v => [v / 2 + 0.45, Y, 0]] });
      const tR = label("半径 R", V(0, Y + 3, 0), { cls: "is-text", dy: -22, axis: [3, (v, s) => [-s.L * 0.24, Y + v, 0]] });
      label("ホール素子のプローブ", tip, { cls: "is-text", dy: 26, axis: [5, v => [v, Y, 0]] }); part("テスラメーター", V(14, 6.4, 12)); part("直流電源", V(-14, 2.2, 15.8), { dy: 18 }); part("方位磁針（白い側が S）", comp[1], { dy: 26 });
      const run = []; for (let i = 0; i < 34; i++) { const s = P.glow(0xffe27a, 1.05, 0.95); s.renderOrder = 7; world.add(s); run.push(s); }
      const m4 = new T.Matrix4(), q = new T.Quaternion(), up = V(0, 1, 0), a = V(0, 0, 0), b = V(0, 0, 0), one = V(1, 1, 1); let flow = 0, bore = false;
      function wind(s) {
        const turns = clamp(Math.round(s.N / 10), 6, Math.floor(s.L * 11 / 4.5)), r = Math.min(0.3, s.L / turns * 0.42), pts = [], n = turns * 20;
        if (coil) { cg.remove(coil, former); coil.geometry.dispose(); former.geometry.dispose(); }
        for (let i = 0; i <= n; i++) { const t = i / n * turns * TAU; pts.push(V(-s.L / 2 + s.L * i / n, Math.cos(t) * s.R, Math.sin(t) * s.R)); }
        curve = new T.CatmullRomCurve3(pts); coil = new T.Mesh(new T.TubeGeometry(curve, n, r, 7, false), M.copper()); coil.castShadow = true;
        former = cyl(s.R - r - 0.02, s.L + 0.6, M.glass(), 40, null, true); former.rotation.z = Math.PI / 2; former.renderOrder = 4; cg.add(coil, former);
        caps.forEach((c, i) => { c.position.x = (i ? 1 : -1) * (s.L / 2 + 0.45); c.geometry.dispose(); const g = P.annulus(s.R - r - 0.1, s.R + 1.1, 0.5, M.copper(), 60); c.geometry = g.geometry; });
        feet.forEach((f, i) => { f.position.set((i ? 1 : -1) * (s.L / 2 + 0.45), 0.6, 0); f.children[1].scale.y = (Y - s.R - 1.1) / (Y - 1); f.children[1].position.y = (Y - s.R - 1.1) / 2; });
        tag.move(V(-s.L * 0.24, Y - s.R - 0.8, 0));
        tNcnt.move(V(s.L * 0.18, Y - s.R, 0));
        tL.move(V(s.L / 2 + 0.45, Y, 0));
        tR.move(V(-s.L * 0.24, Y + s.R, 0));
      }
      /* 平面圖只追管內出發的線；這裡再從管外追兩條回程的，才看得到磁力線繞一圈回來 */
      function returns(s) {
        const l = s.L / 2, box = (x, r) => Math.abs(x) > 27 || r > 11.5;
        return [2.4, 6].map(d => {
          const go = sg => { let x = 0, r = s.R + d; const out = []; for (let n = 0; n < 260; n++) { const f = s.at(x, r), m = Math.hypot(f[0], f[1]); if (m < 1e-12) break; const st = 0.24 + 0.05 * r; x += sg * f[0] / m * st; r = Math.abs(r + sg * f[1] / m * st); if (box(x, r) || (r < s.R && Math.abs(x) < l - 1.5)) break; out.push([x, r]); } return out; };
          return go(-1).reverse().concat([[0, s.R + d]], go(1));
        });
      }
      function field(s) {
        let h = 0, j = 0;
        s.lines.concat(returns(s)).forEach(pl => {
          const src = pl.filter(p => Math.abs(p[0]) < 27 && p[1] < 11.5), n = 96, pts = src.length > 2 ? Array.from({ length: n }, (_, i) => { const u = i / (n - 1) * (src.length - 1), f = Math.floor(u), c = src[f], d = src[Math.min(src.length - 1, f + 1)]; return [c[0] + (d[0] - c[0]) * (u - f), c[1] + (d[1] - c[1]) * (u - f)]; }) : [];
          for (let w = 0; w < 4; w++) {
            const an = w * Math.PI / 2, C = Math.cos(an), S = Math.sin(an), P3 = p => V(p[0], Y + p[1] * C, p[1] * S), ln = lines[j++]; if (!ln) return; ln.set(pts.map(P3));
            if (pts.length) [0.12, 0.5, 0.86].forEach(u => { const i = Math.floor(u * (n - 2)); a.copy(P3(pts[i])); b.copy(P3(pts[i + 1])).sub(a).normalize().multiplyScalar(s.dir); q.setFromUnitVectors(up, b); heads.setMatrixAt(h++, m4.compose(a, q, one)); });
          }
        });
        heads.count = h; heads.instanceMatrix.needsUpdate = true;
      }
      return {
        view(id) { bore = id === "bore"; pr.visible = !bore; tm.visible = !bore; },
        update(s, dt) {
          const nk = [s.N, s.L, s.R].join(); if (nk !== key) { key = nk; wind(s); }
          const fk = [s.key, s.dir].join(); if (fk !== fkey) { fkey = fk; field(s); }
          const on = s.I > 0; lineM.opacity = on ? clamp(0.28 + s.B0 / 8, 0.3, 0.95) : 0; lines.forEach(l => { l.material.visible = on; }); heads.visible = on;
          flow += dt * s.I * 0.018 * s.dir; run.forEach((g, i) => { g.visible = on; if (on) { curve.getPointAt((((i / run.length + flow) % 1) + 1) % 1, a); g.position.set(a.x, a.y + Y, a.z); } });
          const X = Math.max(s.x + 9, s.L / 2 + 6); rod.set(a.set(s.x, Y, 0), b.set(X, Y, 0)); down.set(a.set(X, Y, 0), b.set(X, 0.6, 0)); tip.position.set(s.x, Y, 0); grip.position.set(X, Y, 0); foot.position.set(X, 0.45, 0);
          tm.set(fmt(s.B, 2) + " mT"); ps.disp[0].set(fmt(s.I, 2) + " A"); ps.knob[0].set(s.I / 3);
          comp.forEach((c, i) => { const x = (i - 1) * (s.L / 2 + 2.4), z = s.R + 3.6, f = s.at(x, z); c.position.set(x, Y, z); if (on) c.children[0].set(s.dir * f[0], s.dir * f[1]); });
          const e = s.L / 2 + 0.4; tN.move(V(s.dir * e, Y + s.R + 2.4, 0)).show(on && !bore); tS.move(V(-s.dir * e, Y + s.R + 2.4, 0)).show(on && !bore);
        },
        hero: s => ({ label: "プローブの位置の磁場 B", value: s.B, unit: "mT" }),
        caption: s => s.I === 0 ? "電流がなければ磁場もありません。方位磁針はもとの向きのままです。"
          : Math.abs(Math.abs(s.x) - s.L / 2) < 1.2 ? "プローブが管の口にあると、磁場は中央のおよそ半分です。コイルが片側にしかないからです。"
            : Math.abs(s.x) > s.L / 2 ? "管の口を出ると磁力線は四方に広がり、磁場はすぐに弱くなります。"
              : "管の中の磁力線はまっすぐで密で、向きもそろっています。横に置いた方位磁針は、管の中とちょうど逆を向きます。"
      };
    }
  });

  /* ================= 交流發電機 =================
   * 平面圖最難看懂的就是「中性面」：線圈平面垂直磁場時磁通量最大，電動勢卻是零。
   * 從正面沿著轉軸看，這一刻線圈剛好豎成一條線；轉到側面，整面都對著磁場。 */
  const GEN = { y: 15.5, a: 5.6, b: 7.2 };
  const voltageRanges = [0.1, 0.5, 1, 2, 5, 10, 20, 50, 100];
  // v, I and F are annotations, not new connections. Follow the near end of the
  // same two active runs as the student orbits. The copper never moves with the view.
  function armatureGuides(k, rot, coil, radius, reach) {
    const { P, M, V } = k, pts = coil.curve.points;
    const marks = [1, -1].map(sign => {
      const mid = pts.filter(p => sign * p.y > 0 && Math.abs(p.z) < 1e-6)
        .reduce((a, b) => Math.abs(a.x) < Math.abs(b.x) ? a : b);
      const i = pts.indexOf(mid), dash = P.dash(3, 0.055, M.flat(0x344655));
      rot.add(dash);
      return { i, step: pts[i + 1].z - mid.z, dash, foot: V(0, sign * radius, 0), wire: V(0, 0, 0) };
    });
    let last;
    return (visible = true) => {
      const z = reach * clamp(2 * Math.cos(k.stage.viewAzimuth * DEG), -1, 1);
      for (const m of marks) {
        m.dash.visible = visible;
        if (last === z) continue;
        // The physical anchor stays on the straight run in the gap (pole faces at |z| = 6).
        const u = m.i + clamp(z, -5.75, 5.75) / m.step;
        coil.curve.getPoint(u / (pts.length - 1), m.wire);
        m.foot.z = z; m.dash.set(m.foot, m.wire);
      }
      last = z;
      return z;
    };
  }
  // Thin back faces separate v from the page and F from the red pole.
  // Reuse the arrow meshes, leaving the original materials and depth test intact.
  function armatureOutline(vectors, color, width) {
    const ink = new T.MeshBasicMaterial({ color, side: T.BackSide, toneMapped: false });
    for (const vector of vectors) for (const body of vector.children) {
      const edge = new T.Mesh(body.geometry, ink);
      edge.scale.set(width, 1.05, width); edge.userData.shadow = false; body.add(edge);
    }
  }
  scene("ac-generator", {
    question: "コイルがどの位置に来たとき、電流はちょうど 0 になりますか？",
    answer: "コイルが中性面を通るとき、磁束の絶対値は最大ですが、その瞬間の変化率はゼロなので、誘導電流は流れません。",
    radius: 29,
    views: [
      { id: "main", label: "全体", az: 30, el: 24, r: 82, at: [1, 6.5, 2] },
      { id: "axis", label: "軸にそって見る", say: "軸にそって見ると、試験によく出る図になります。コイルが縦の線に見えるときが中性面で、横になったとき、両側の導線が磁力線をいちばん速く横切ります。", az: 0, el: 2, r: 62, at: [0, 13, 0] },
      { id: "ring", label: "スリップリングとブラシ", say: "2本の引き出し線は別々のスリップリングにつながり、ブラシは動きません。模型では5巻きで示し、計算には設定した巻き数と1巻きあたりの面積 0.020 m² を使います。", az: 40, el: 20, r: 36, at: [0, 12.5, 12] },
      { id: "top", label: "上から見た図", az: 0, el: 86, r: 84, at: [0, 10, 3] }
    ],
    build(k) {
      const { P, M, V, world, label, part } = k, { at, grp, box, cyl } = P, Y = GEN.y;
      poles(k, Y, { R: 7.1, W: 4.6, H: 8.6, D: 12 });
      // 轉子：線圈、軸、兩個滑環、搖把
      const rot = new T.Group(); rot.position.y = Y; world.add(rot);
      const ax = cyl(0.42, 34, M.steel(), 24); ax.rotation.x = Math.PI / 2; ax.position.z = 3.5; rot.add(ax);
      const turns = 5, coil = winding(k, rot, turns, 0.26);
      const flux = new T.Mesh(new T.PlaneGeometry(2 * GEN.b - 0.4, 2 * GEN.a - 0.4), new T.MeshBasicMaterial({ color: 0x3f86e0, transparent: true, opacity: 0.3, side: T.DoubleSide, depthWrite: false, toneMapped: false })); flux.rotation.y = Math.PI / 2; flux.userData.shadow = false; flux.renderOrder = 3; rot.add(flux);
      const rings = [11.4, 14.2].map(z => { const r = P.annulus(1.1, 1.75, 1.3, M.brass(), 48); r.rotation.x = Math.PI / 2; r.position.z = z; rot.add(r); const iso = cyl(1.1, 1.6, M.black(), 30); iso.rotation.x = Math.PI / 2; iso.position.z = z; rot.add(iso); return r; });
      // The second lead runs under the first slip ring inside the insulating sleeve.
      rot.add(P.tube([coil.end, V(2.31, 1.1, 8.05), V(0.78, 1.23, 9.54), V(0, 1.37, 10.82)], 0.17, M.copper(), 32),
        P.tube([coil.start, V(-2.31, -1.1, 8.05), V(-0.22, -0.89, 9.4), V(0, -0.78, 10.35),
          V(0, -0.78, 12.24), V(0, -1.37, 13.62)], 0.17, M.copper(), 44));
      const crank = grp(box(0.9, 7, 0.7, M.iron(), 0.3), at(cyl(0.65, 3.4, M.darkwood(), 24), 0, 3, 1.9)); crank.children[1].rotation.x = Math.PI / 2; crank.position.set(0, 3, -13.4); crank.children[0].position.y = 0; const cg = grp(crank); rot.add(cg); crank.position.y = 2.8; crank.children[1].position.z = -1.9;
      [-10.4, 17.6].forEach(z => bearing(k, Y, z));
      // 電刷不跟著轉：右邊那片貼前面的環，左邊那片貼後面的環
      world.add(at(box(12, 2, 6, M.wood(), 0.3), 0, 1.1, 12.8)); const j1 = brush(k, Y, 1, 11.4, 1.75), j2 = brush(k, Y, -1, 14.2, 1.75);
      // 兩支電刷各接燈座及伏特計的同色端。正半週時右側電刷接到電位較高的一端。
      const lamp = P.bulb({ r: 2.0 }); lamp.position.set(18.5, 0, 14); world.add(lamp);
      const volt = P.meter({ w: 10, h: 9.4, d: 4.4, center: true, max: 2, unit: "V", labels: 2 }); volt.position.set(-15, 0, 15); volt.rotation.y = 0.2; world.add(volt);
      const wire = (device, pole, via) => {
        const red = pole === "red", end = device.localToWorld(device[pole].clone());
        world.add(P.tube([red ? j1 : j2, ...via, end], 0.2, M.tint(red ? 0xb3382e : 0x2b2f36, 0.55), 64));
      };
      // Keep the two insulated crossings above the table and clear of the bearing.
      wire(lamp, "red", [V(7.4, 3.4, 10.4), V(9.5, 0.5, 9), V(17.5, 0.4, 9), V(22, 0.4, 11), V(22.6, 1.3, 14.4)]);
      wire(lamp, "blk", [V(-4.9, 3.3, 16.6), V(-4.4, 0.8, 19.85), V(1, 0.55, 20), V(10, 0.45, 18), V(13.8, 0.57, 16.8)]);
      wire(volt, "red", [V(5.85, 3.7, 13), V(6.6, 2.6, 16), V(5.6, 1.35, 20), V(0, 0.41, 22.6), V(-8, 0.31, 22.55), V(-10.8, 0.73, 20)]);
      wire(volt, "blk", [V(-6.8, 3.3, 14.5), V(-8.8, 1.55, 16.9), V(-10, 1.4, 21), V(-15, 0.45, 23), V(-16.64, 0.8, 21)]);
      // 磁力線、法線、切割速度
      const bs = []; for (let y = -1; y <= 1; y++) for (let z = -1; z <= 1; z++) { const r = P.arrow(0x3f86e0, 0.1); bs.push({ r, y: y * 3.1, z: z * 4 }); world.add(r); } bs.sort((p, q) => Math.abs(p.y) + Math.abs(p.z) - Math.abs(q.y) - Math.abs(q.z));
      const nv = P.arrow(0x1f9a5e, 0.17), vv = [P.arrow(0xffffff, 0.15), P.arrow(0xffffff, 0.15)]; world.add(nv, ...vv); const flow = runners(k, rot, coil.curve, 16, 1.7);
      armatureOutline(vv, 0x303f53, 1.4);
      const r = GEN.a - 0.95, placeV = armatureGuides(k, rot, coil, r, GEN.b - 1.35);
      const tn = label("法線 n̂", nv.tip, { cls: "is-green is-text", dy: -14 }), tv = label("v", vv[0].tip, { cls: "is-vec" }), t0 = label("中性面：電流は 0", V(0, Y + GEN.a + 3.6, 0), { cls: "is-warn is-text" });
      label("巻き数 N", V(0, Y + GEN.a + 0.3, -4.2), { cls: "is-text", dy: -26, side: 1,
        axis: [0, (v, s, [x, y, z], start) => [x + (v - start) * 0.055, y, z]] });
      label("磁場 B", V(-4.4, Y - 3.1, 0), { cls: "is-blue is-text", dy: 18,
        axis:[1,(v,s,[x,y,z],start)=>[x+7*(v-start),y,z]] });
      part("コイル（電機子）", V(0, Y + GEN.a + 0.8, 0)); part("スリップリング", V(0, Y + 1.9, 14.2)); part("ブラシ", V(2.8, Y - 4, 11.4), { side: 1 }); part("ハンドル", V(0, Y + 5, -14)); label("回転軸", V(0, Y, 20.2), { cls: "is-text", side: -1, axis: [2, (v, s, [x, y, z], start) => [x + 1.2 * (v - start), y, z]] }); part("電圧計（0 が中央）", V(-15, 10, 15)); part("電球", V(18.5, 8, 14), { axis: [3, (v, s, [x, y, z], start) => [x, y + 0.08 * (v - start), z]] }); part("磁石の N 極", V(-9.6, Y + 4.6, 3)); part("磁石の S 極", V(9.6, Y + 4.6, 3));
      const a = V(0, 0, 0), b = V(0, 0, 0); let ph = 0;
      return {
        update(s, dt) {
          const c = Math.cos(s.th), sn = Math.sin(s.th); rot.rotation.z = -s.th;
          flux.material.opacity = 0.04 + 0.42 * Math.abs(c); flux.material.color.setHex(c >= 0 ? 0x3f86e0 : 0xd9594c);
          const n = clamp(Math.round(2 + s.B * 3.5), 2, 9); bs.forEach((q, i) => { if (i < n) q.r.set(a.set(-6.9, Y + q.y, q.z), b.set(6.9, Y + q.y, q.z)); else q.r.visible = false; });
          nv.set(a.set(0, Y, 0), b.set(c * 5, Y - sn * 5, 0));
          // Straddle the guide with the tangent to keep the tip clear of the copper.
          const L = clamp(s.w * 0.62, 0.8, 4.4), head = Math.min(0.6 * L, 1.12), z = placeV();
          vv.forEach((q, i) => {
            const g = i ? -1 : 1, x = sn * r * g, y = Y + c * r * g, dx = c * g, dy = -sn * g;
            q.set(a.set(x - (L - head) * dx, y - (L - head) * dy, z), b.set(x + head * dx, y + head * dy, z));
          });
          const range = voltageRanges.find(v => v >= s.E0 - 1e-9) || 100, u = s.E0 ? s.e / s.E0 : 0;
          volt.set(clamp(s.e / range, -1, 1), range); lamp.set((1 - Math.exp(-s.i * s.i * s.R * 3)) * 0.95);
          ph += dt * clamp(u * 0.5, -0.5, 0.5) / turns; flow.set(ph, Math.abs(u) > 0.06); t0.show(s.e === 0); tv.show(vv[0].visible);
        },
        hero: s => ({ label: "瞬間の起電力 e", value: s.e, unit: "V" }),
        caption: s => { const v = Math.abs(Math.sin(s.th)); return v < 0.35 ? "中性面に近づくほど、両側の導線の動きは磁場と平行に近づき、起電力はゼロに近づきます。" : v > 0.86 ? "コイルの面が磁場と平行になると、磁束はゼロですが、導線が磁力線を横切る速さは最大です。起電力の絶対値は最大になり、正負は針の振れる向きで分かります。" : "中性面を通るたびに、導線が磁力線を横切る向きが入れかわり、電圧計の針も反対側に振れます。"; }
      };
    }
  });

  /* ================= 直流馬達 ================= */
  scene("dc-motor", {
    question: "コイルが半回転すると左右が入れかわるのに、なぜ同じ向きに回り続けるのですか？",
    answer: "整流子もいっしょに半回転して、電流を入れかえるからです。右側に来た導線には、いつも同じ向きに電流が流れるので、受ける力も変わりません。",
    radius: 29,
    views: [
      { id: "main", label: "全体", az: 30, el: 24, r: 82, at: [1, 6, 1] },
      { id: "axis", label: "軸にそって見る", say: "軸にそって見ると、左の導線は上へ、右の導線は下へ力を受け、2 つの力がいっしょにコイルを回します。", az: 0, el: 2, r: 60, at: [0, 13, 0] },
      { id: "comm", label: "整流子", say: "整流子は半分に切った銅の輪です。すき間がブラシの位置に来ると左右が入れかわり、電流の向きが変わります。", az: 26, el: 26, r: 30, at: [0, 14.6, 10] }
    ],
    build(k) {
      const { P, M, V, world, label, part } = k, { at, grp, box, cyl } = P, Y = GEN.y;
      poles(k, Y, { R: 7.1, W: 4.6, H: 8.6, D: 12 });
      const rot = new T.Group(); rot.position.y = Y; world.add(rot); const ax = cyl(0.42, 33, M.steel(), 24); ax.rotation.x = Math.PI / 2; ax.position.z = -1; rot.add(ax);
      const coil = winding(k, rot, 4, 0.3);
      // 兩邊漆成不同顏色：對調之後才認得出來
      coil.curve.points.forEach((p, i, pts) => {
        if (Math.abs(p.z) < 1e-6) rot.add(P.rod(pts[i - 2], pts[i + 2], 0.34, M.tint(p.y > 0 ? 0x55a868 : 0xe8a23a, 0.45), 16));
      });
      // The brush centre enters the visible split at the same angle as the classroom model.
      const cut = 0.17, seam = Math.asin(cut);
      const half = s => { const g = new T.Mesh(new T.ExtrudeGeometry((() => { const sh = new T.Shape(); sh.absarc(0, 0, 2.1, seam, Math.PI - seam, false); sh.absarc(0, 0, 1.2, Math.PI - seam, seam, true); sh.closePath(); return sh; })(), { depth: 3, bevelEnabled: false, curveSegments: 28 }), M.brass()); g.rotation.z = s > 0 ? 0 : Math.PI; g.position.z = 9.6; return g; }; rot.add(half(1), half(-1)); const iso = cyl(1.2, 3.2, M.black(), 30); iso.rotation.x = Math.PI / 2; iso.position.z = 11.1; rot.add(iso);
      [1, -1].forEach(s => rot.add(P.tube([s > 0 ? coil.end : coil.start,
        V(s * 1.75, s * 1.35, GEN.b + 1.2), V(0, s * 1.65, 9.9)], 0.2, M.copper(), 18)));
      [-10.4, 15].forEach(z => bearing(k, Y, z)); world.add(at(box(12.6, 2, 4, M.wood(), 0.3), 0, 1.1, 11.1)); const j1 = brush(k, Y, 1, 11.1, 2.1), j2 = brush(k, Y, -1, 11.1, 2.1);
      const ps = P.power({ w: 15, h: 6.2, d: 7.8, chan: [{ name: "電圧", color: "#ffd27a", init: "6.0 V" }, { name: "電流", color: "#86e6ff", init: "2.0 A" }] }); ps.position.set(-16.2, 0, 15); ps.rotation.y = 0.16; world.add(ps);
      world.add(P.tube([j1, V(7.1, 3.3, 12.6), V(7.5, 1.2, 15.8), V(3.8, 0.48, 18), V(-5, 0.42, 18.6),
        V(-7.6, 0.94, 15.8), V(-8, 4.4, 13), V(-9.2, 7.8, 11.6), ps.localToWorld(ps.red.clone())], 0.22, M.tint(0xb3382e, 0.55), 64),
        P.tube([j2, V(-6.8, 3.3, 10.1), V(-8.1, 1.8, 8), V(-10.5, 1.5, 7.3), V(-13.5, 3.5, 8),
          V(-14.4, 7.2, 9), ps.localToWorld(ps.blk.clone())], 0.22, M.tint(0x2b2f36, 0.55), 64));
      const tach = P.counter({ w: 11, h: 5.4, d: 6.4, name: "回転計", color: "#8dffb0", init: "0 rpm" }); tach.position.set(15.5, 0, 14.5); tach.rotation.y = -0.16; world.add(tach);
      // 絞盤與負載
      const drum = grp(cyl(2.4, 2.6, M.darkwood(), 40), at(cyl(2.8, 0.4, M.iron(), 40), 0, 1.4, 0), at(cyl(2.8, 0.4, M.iron(), 40), 0, -1.4, 0)); drum.rotation.x = Math.PI / 2; drum.position.z = -15; rot.add(drum); const cord = P.link(0.09, M.tint(0xe9e2d0, 0.8)), load = grp(cyl(1, 1, M.brass(), 40), at(P.torus(0.5, 0.13, M.steel(), 24), 0, 0.85, 0)); world.add(cord, load);
      const F = [P.arrow(0xe0483a, 0.24), P.arrow(0xe0483a, 0.24)], I = [P.arrow(0xffc93a, 0.17), P.arrow(0xffc93a, 0.17)], bs = [-3.1, 0, 3.1].map(y => { const r = P.arrow(0x3f86e0, 0.1); r.set(V(-6.9, Y + y, -4), V(6.9, Y + y, -4)); return r; }); world.add(...F, ...I, ...bs);
      armatureOutline(F, 0xfff0cb, 1.28);
      const r = GEN.a - 0.95, reach = GEN.b + 0.95, placeF = armatureGuides(k, rot, coil, r, reach);
      const tF = F.map(f => label("F", f.tip, { cls: "is-vec is-red", dy: 0, side: 1 })), tI = label("I", I[0].tip, { cls: "is-vec is-warn", dy: -12 }), t0 = label("ブラシがすき間に来た：電流の向きが変わるところ", V(0, Y + 4.4, 11), { cls: "is-warn is-text" }); label("磁場 B", V(-3, Y - 3.1, -4), { cls: "is-blue is-text", dy: 16 });
      part("整流子（2 つの半円の輪）", V(0, Y + 2.2, 11.1)); part("ブラシ", V(3, Y - 4, 11.1), { side: 1 }); part("コイル", V(0, Y + 1, -GEN.b), { dy: -30 });
      label("電源電圧 V", V(-16.2, 6.4, 15), { cls: "is-text", dy: -16, axis: [0, (v, s, [x, y, z], start) => [x, y + (v - start) * 0.9, z]] });
      label("負荷", load, { cls:"is-text", dy: 30,axis:[1,(v,s,[x,y,z],start)=>[x,y-25*(v-start),z]] }); part("ウインチ", V(0, Y + 2.8, -15)); part("磁石の N 極", V(-9.6, Y + 4.6, 3)); part("磁石の S 極", V(9.6, Y + 4.6, 3));
      const a = V(0, 0, 0), b = V(0, 0, 0);
      return {
        update(s) {
          const ang = s.t * Math.min(s.v / 60 * TAU, 9) * 0.25 + 1.05, sn = Math.sin(ang), c = Math.cos(ang); rot.rotation.z = -ang;
          const cur = Math.min(s.b / 0.05, s.a), ld = s.b * 10, L = 1 + cur * 0.72, live = Math.abs(sn) > cut && cur > 0.02;      // 負載力矩 ÷ 0.05 N·m/A 就是線圈電流，最大到 V/R
          // 右邊那條的電流永遠進去、左邊那條永遠出來 → 右邊受力向下、左邊向上，力矩方向不變
          // Keep F on I. Moving their drawing along the shaft never reverses either vector.
          const z = placeF(live), centre = z * (1 - 4.2 / reach);
          [0, 1].forEach(i => {
            const g = i ? -1 : 1, x = sn * r * g, y = Y + c * r * g, right = x > 0;
            if (live) {
              const dz = right ? -4.2 : 4.2;
              F[i].set(a.set(x, y, z), b.set(x, y + (right ? -L : L), z));
              I[i].set(a.set(x, y, centre - dz), b.set(x, y, centre + dz));
            } else F[i].visible = I[i].visible = false;
            tF[i].show(live);
          });
          I.forEach(q => q.traverse(o => { o.renderOrder = 8; })); tI.show(live); t0.show(Math.abs(sn) <= cut && s.v > 0);
          ps.disp[0].set(fmt(s.a, 1) + " V"); ps.disp[1].set(fmt(cur, 1) + " A"); ps.knob[0].set((s.a - 1) / 11); ps.knob[1].set(cur / 8); tach.set(fmt(s.v, 0) + " rpm");
          const w = 1.5 + ld * 0.42, lift = s.v > 0 ? ((s.t * s.v / 1200) % 1) * 6 : 0, ty = 5.2 + lift; load.scale.set(w, 1.6 + ld * 0.5, w); load.position.set(2.5, ty, -15); cord.set(a.set(2.5, Y, -15), b.set(2.5, ty + 1.2 + ld * 0.4, -15));
        },
        hero: s => ({ label: "回転の速さ", value: s.v, unit: "rpm", digits: 0 }),
        caption: s => s.v <= 0 ? "負荷が重すぎて、電流が最大でも回りません。コイルが熱くなります。電圧を上げるか、負荷を軽くします。"
          : "オレンジの辺と緑の辺が交代で右側に来ますが、整流子のおかげで「右側にある導線」の電流はいつも奥へ流れます。だから右側はいつも下へ押されます。"
      };
    }
  });

  /* ================= 磁力：電流、磁場、力三個方向互相垂直 ================= */
  scene("ampere-force", {
    question: "銅の棒を磁場と平行になるまで回しても、まだ上へ持ち上げられますか？",
    answer: "持ち上げられません。電流が磁場にそって流れると力を受けません。力を受けるのは、磁場に垂直な成分だけです。",
    radius: 27,
    views: [
      { id: "main", label: "全体", az: 30, el: 20, r: 84, at: [0, 12, 0] },
      { id: "top", label: "上から角度を見る", say: "真上からなす角 θ を見ます。銅の棒と青い磁力線が垂直に近いほど、力は大きくなります。", az: 0, el: 87, r: 62, at: [0, 14, 0] },
      { id: "side", label: "正面から", az: 0, el: 3, r: 78, at: [0, 13, 0] },
      { id: "along", label: "棒にそって見る", say: "棒にそって見ると、電流は手前へ、磁場は右へ、力は上へ。3 つの向きはたがいに垂直です。", az: 0, el: 8, r: 58, at: [0, 14, 0], follow: s => ({ az: (s.b == null ? 90 : s.b) - 90 }) }
    ],
    build(k) {
      const { P, M, V, world, label, part } = k, { at, grp, box, cyl } = P, Y = 14, L = 8, top = 27;
      // 磁鐵組放在電子秤上：棒子被往上抬，磁鐵就被往下壓
      world.add(at(box(34, 3, 15, M.enamel(), 0.5), 0, 1.7, 0), at(box(33, 2, 0.3, M.dark(), 0.1), 0, 1.7, 7.5), at(box(30, 0.7, 12, M.steel(), 0.25), 0, 3.6, 0)); const ds = at(P.display(9, 1.7, { color: "#8dffb0", init: "0" }), 0, 1.75, 7.7); world.add(ds);
      world.add(at(box(33, 1.7, 9, M.iron(), 0.3), 0, 4.8, 0)); const pole = (x, m, t) => { const b = at(box(6.4, 13, 9, m, 0.35), x, 12.1, 0), p = P.plate(t, 4, 4, { bg: "rgba(0,0,0,0)", edge: "rgba(0,0,0,0)" }); p.material.transparent = true; p.position.set(x, 13, 4.56); world.add(b, p); }; pole(-13.2, M.red(), "N"); pole(13.2, M.blue(), "S");
      // 絕緣轉盤吊著銅棒
      const st = P.stand(top + 3, { w: 10, d: 10, r: 0.65 }); st.position.set(0, 0, -14); world.add(st); const arm = P.rod(V(0, top + 1.6, -14), V(0, top + 1.6, 0), 0.5, M.steel()); world.add(arm, at(box(2.4, 2.4, 2.4, M.blue(), 0.3), 0, top + 1.6, -14));
      const prot = P.face(19, 19, (x, W) => { const c = W / 2, R = W * 0.49; x.fillStyle = "rgba(243,239,226,0.55)"; x.beginPath(); x.arc(c, c, R, 0, TAU); x.arc(c, c, R * 0.7, 0, TAU, true); x.fill(); x.strokeStyle = x.fillStyle = "#2a2d31"; x.textAlign = "center"; x.textBaseline = "middle"; x.font = "700 " + W * 0.045 + "px sans-serif"; for (let a = 0; a < 360; a += 5) { const q = -a * DEG, big = a % 30 === 0; x.lineWidth = big ? 4 : 2; x.beginPath(); x.moveTo(c + Math.cos(q) * R, c + Math.sin(q) * R); x.lineTo(c + Math.cos(q) * R * (big ? 0.9 : 0.95), c + Math.sin(q) * R * (big ? 0.9 : 0.95)); x.stroke(); if (big) x.fillText(a > 180 ? a - 180 : a, c + Math.cos(q) * R * 0.8, c + Math.sin(q) * R * 0.8); } }, { alpha: true, px: 44, init: "d" }); prot.rotation.x = -Math.PI / 2; prot.position.y = top + 0.42; const disc = at(cyl(9.6, 0.7, M.glass(), 72), 0, top, 0); disc.userData.shadow = false; world.add(disc, prot);
      const rot = new T.Group(); world.add(rot); const barr = cyl(0.62, 2 * L, M.copper(), 28); barr.rotation.z = Math.PI / 2; barr.position.y = Y; rot.add(barr); [-1, 1].forEach(s => rot.add(at(cyl(0.2, top - Y, M.copper(), 14), s * (L - 0.6), (top + Y) / 2, 0), at(P.ball(0.95, M.brass(), 24), s * (L - 0.6), Y, 0))); const ptr = box(2 * L + 1.6, 0.18, 0.4, M.flat(0xff7a1a), 0); ptr.position.y = top + 0.62; ptr.userData.shadow = false; rot.add(ptr, at(cyl(0.8, 1.2, M.brass(), 24), 0, top + 0.9, 0));
      const ps = P.power({ w: 12, h: 6.2, d: 7.8, chan: [{ name: "銅の棒の電流", color: "#ffd27a", init: "3.0 A" }] }); ps.position.set(21, 0, 14); ps.rotation.y = -0.2; world.add(ps); const w1 = P.link(0.2, M.tint(0xb3382e, 0.55)), w2 = P.link(0.2, M.tint(0x2b2f36, 0.55)); world.add(w1, w2, P.cable(V(ps.position.x + 3.2, 7.8, 11.6), V(9.4, top + 2.4, -13.4), 0xb3382e, { r: 0.2, da: V(0.4, 0, -1), db: V(1, 0, 0), y: 1, out: 2.4 }), P.cable(V(ps.position.x + 1, 7.8, 11.8), V(5.4, top + 2.4, -13.6), 0x2b2f36, { r: 0.2, da: V(-0.2, 0, -1), db: V(1, 0, 0), y: 1, out: 2.4 })); world.add(P.rod(V(0, top + 2.4, -13.6), V(9.6, top + 2.4, -13.6), 0.3, M.black()));
      const bs = [-3.4, 0, 3.4].map(z => { const r = P.arrow(0x3f86e0, 0.12); r.set(V(-9.6, Y - 3.4, z), V(9.6, Y - 3.4, z)); world.add(r); return r; });
      const fB = P.arrow(0x3f86e0, 0.22), fI = P.arrow(0xffc93a, 0.22), fF = P.arrow(0xe0483a, 0.32); world.add(fB, fI, fF); fI.traverse(o => { o.renderOrder = 8; if (o.material) { o.material = o.material.clone(); o.material.depthTest = false; } });
      const run = Array.from({ length: 14 }, () => { const s = P.glow(0xffe27a, 1.9, 0.95); world.add(s); return s; });
      const tF = label("F", fF.tip, { cls: "is-vec is-red", dy: -14 }), tI = label("I", fI.tip, { cls: "is-vec is-warn", dy: -14 }); label("B", fB.tip, { cls: "is-vec is-blue", dy: -14 });
      label("電流 I", V(21, 6.4, 14), { cls: "is-text", dy: -32, side: 1, axis: [0, (v, s, [x, y, z], start) => [x, y + (v - start) * 1.0, z]] });
      const tA = label("θ", V(0, 0, 0), { cls: "is-text",
        axis:[1,v=>[4.4*Math.cos(v*DEG/2),Y,-4.4*Math.sin(v*DEG/2)]] });
      part("銅の棒", V(0, Y, 0), { dy: 28 }); part("角度目盛りつきの回転台", V(-7, top + 0.8, 4)); part("電子てんびん", V(10, 1.7, 7.6), { dy: 24 }); part("磁石の N 極", V(-13.2, 19, 2)); part("磁石の S 極", V(13.2, 19, 2));
      const a = V(0, 0, 0), b = V(0, 0, 0), o = V(0, Y, 0);
      return {
        update(s) {
          const th = s.b * DEG, c = Math.cos(th), sn = Math.sin(th); rot.rotation.y = th;
          const e = V(c, 0, -sn);                                        // 電流沿 −e 流
          fB.set(o, b.set(6.2, Y, 0)); fI.set(o, b.set(-e.x * 6.2, Y, -e.z * 6.2)); const F = clamp((1.2 + s.a * 0.92) * Math.abs(sn), 0, 11); if (Math.abs(sn) > 0.02) fF.set(o, b.set(0, Y + F, 0)); else fF.visible = false;
          tF.show(fF.visible); w1.set(a.set(e.x * (L - 0.6), top + 0.6, e.z * (L - 0.6)), b.set(9.4, top + 2.4, -13.4)); w2.set(a.set(-e.x * (L - 0.6), top + 0.6, -e.z * (L - 0.6)), b.set(5.4, top + 2.4, -13.6));
          const v = 1.2 + s.a * 1.1; run.forEach((g, i) => { const u = (((i / run.length * 2 * L + s.t * v) % (2 * L)) + 2 * L) % (2 * L) - L; g.position.set(-e.x * u, Y + 0.55, -e.z * u); });
          tA.move(V(Math.cos(th / 2) * 4.4, Y, -Math.sin(th / 2) * 4.4)).set("θ = " + fmt(s.b, 0) + "°"); ds.set("F = " + fmt(s.v, 2) + " N"); ps.disp[0].set(fmt(s.a, 1) + " A"); ps.knob[0].set(s.a / 10);
        },
        hero: s => ({ label: "磁場から受ける力 F", value: s.v, unit: "N" }),
        caption: s => Math.abs(Math.sin(s.b * DEG)) < 0.03 ? "銅の棒が磁場と平行だと、電流をどれだけ大きくしても力を受けません。"
          : Math.abs(s.b - 90) < 4 ? "銅の棒が磁場と垂直で、力は最大です。電流、磁場、力の向きはたがいに垂直です。フレミングの左手の法則で確かめてください。"
            : "力を受けるのは磁場に垂直な成分だけなので、大きさは BIL sinθ です。力の向きは変わらず、いつも上向きです。"
      };
    }
  });

  /* ================= 電位：把數字變成地形 =================
   * 高度畫的是「這顆試驗電荷的電位能」，顏色才是電位。這樣不管正負電荷，球永遠往低處滾；
   * 換成負電荷，山谷對調，但顏色不變，剛好看出「負電荷往電位高的地方跑」。
   * 靠近點電荷時數值會衝到無限大，所以高度經過壓縮，等位線才是準的。 */
  const POT = { k: 40, base: 11, h: 9, c: 70 };
  scene("electric-potential", {
    question: "試験電荷を負に変えると、山の上へ転がりますか、谷の底へ転がりますか？",
    answer: "やはり谷の底へ転がりますが、山と谷が入れかわります。負の電荷にとって低い所は電位の高い所なので、赤い所へ向かいます。",
    radius: 32, sunk: true,
    views: [
      { id: "main", label: "全体", az: 22, el: 33, r: 88, at: [0, 9, 1] },
      { id: "top", label: "上から（等電位線の図）", say: "上から見ると、教科書の等電位線の図になります。線が密な所ほど坂が急で、電場も強くなります。", az: 0, el: 88, r: 82, at: [0, 10, 0] },
      { id: "low", label: "横から高さを見る", say: "横から高さを見ると、Q₁ は山、Q₂ は谷です。同じ等電位線の上を動くかぎり高さは変わらず、静電気力は仕事をしません。", az: 0, el: 9, r: 78, at: [0, 9.5, 0] }
    ],
    build(k) {
      const { P, M, V, world, label, part } = k, { at, grp, box, cyl, ball } = P, W = 48, D = 24, NX = 169, NY = 85, H0 = POT.base;
      const tall = v => H0 + POT.h * Math.sign(v) * (1 - Math.exp(-Math.abs(v) / POT.c));
      const geo = new T.PlaneGeometry(W, D, NX - 1, NY - 1); geo.rotateX(-Math.PI / 2); const pos = geo.attributes.position, val = new T.BufferAttribute(new Float32Array(NX * NY), 1); geo.setAttribute("volt", val);
      const mat = new T.MeshStandardMaterial({ roughness: 0.62, metalness: 0, side: T.DoubleSide });
      mat.onBeforeCompile = sh => {
        sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nattribute float volt; varying float vV;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvV = volt;");
        // 顏色＝電位；等位線取 ±20、40、80、160、320 kV，和平面圖同一組
        sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying float vV;").replace("#include <color_fragment>", "#include <color_fragment>\n" +
          "float s = 1.0 - exp(-abs(vV) / 70.0); vec3 hi = vec3(0.80, 0.13, 0.08), lo = vec3(0.05, 0.19, 0.72), mid = vec3(0.86, 0.84, 0.78);\n" +
          "diffuseColor.rgb = mix(mid, vV > 0.0 ? hi : lo, pow(s, 0.8) * 0.92);\n" +
          "float q = log2(max(abs(vV), 1.0) / 20.0), f = abs(fract(q + 0.5) - 0.5) / max(fwidth(q), 1e-4), ln = (1.0 - smoothstep(0.6, 1.5, f)) * step(14.0, abs(vV)) * step(abs(vV), 420.0);\n" +
          "diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.06, 0.07, 0.10), ln * 0.75);\n" +
          "float z = abs(vV) / max(fwidth(vV), 1e-4); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.02, 0.42, 0.24), 1.0 - smoothstep(1.2, 2.4, z));");
      };
      const land = new T.Mesh(geo, mat); world.add(land);
      // 模型的側壁與底座
      const rim = []; for (let i = 0; i < NX; i++) rim.push((NY - 1) * NX + i); for (let j = NY - 2; j >= 0; j--) rim.push(j * NX + NX - 1); for (let i = NX - 2; i >= 0; i--) rim.push(i); for (let j = 1; j < NY; j++) rim.push(j * NX);
      const wg = new T.BufferGeometry(), wp = new T.BufferAttribute(new Float32Array(rim.length * 6), 3), wi = []; for (let i = 0; i < rim.length - 1; i++) { const q = i * 2; wi.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); } wg.setAttribute("position", wp); wg.setIndex(wi); const wall = new T.Mesh(wg, M.tint(0xcfc7b4, 0.75)); wall.material.side = T.DoubleSide; world.add(wall, at(box(W + 3, 1.4, D + 3, M.darkwood(), 0.4), 0, 0.5, 0));
      const S = [0, 1].map(() => { const b = ball(1.25, new T.MeshStandardMaterial({ metalness: 0.85, roughness: 0.25 }), 40); world.add(b); return b; }), puck = ball(0.72, new T.MeshPhysicalMaterial({ color: 0xffc629, roughness: 0.25, clearcoat: 1 }), 32); world.add(puck);
      const trail = P.path(200, 0.16, M.flat(0xffe27a)), f = P.arrow(0xff7a1a, 0.18), kin = P.link(0.2, M.flat(0x1f9a5e)); world.add(trail, f, kin);
      const plane = new T.Mesh(new T.PlaneGeometry(W, D), new T.MeshBasicMaterial({ color: 0x35c6b4, transparent: true, opacity: 0.17, side: T.DoubleSide, depthWrite: false, toneMapped: false })); plane.rotation.x = -Math.PI / 2; plane.userData.shadow = false; plane.userData.free = true; plane.renderOrder = 4; world.add(plane);
      const p1 = P.path(60, 0.12, M.flat(0xf2f2f2)), p2 = P.path(60, 0.12, M.flat(0xb06be0)), flag = grp(at(cyl(0.12, 4, M.steel(), 10), 0, 2, 0), at(box(1.9, 1.2, 0.1, M.red(), 0), 1, 3.3, 0)); world.add(p1, p2, flag);
      const tQ = S.map((b,i) => label("", b, { cls: "is-text", dy: -34,
        axis:[i,(v,s,[x,y,z],start)=>[x,y+1.8*(v-start),z]] })), tD = label("2 つの球の距離 d", V(0, H0 + 1.2, 0), { cls: "is-text", dy: 22,
        axis: [2, (v, s, [x, y, z]) => [X(s.S[0].x + v / 200), y, z]] }), tX = label("はなす位置 x", V(0, H0 + 0.7, 0), { cls: "is-text", dy: -20, side: 1,
        axis: [4, (v, s) => [X(v / 100), tall(s.q * s.at(v / 100, s.A.y)) + 0.7, Z(s.A.y)]] }), tY = label("はなす位置 y", V(0, H0 + 0.7, 0), { cls: "is-text", dy: 24, side: -1,
        axis: [5, (v, s) => [X(s.A.x), tall(s.q * s.at(s.A.x, v / 100)) + 0.7, Z(v / 100)]] }), tK = label("K", V(0, 0, 0), { cls: "is-green is-text", side: 1 }), tE = label("全エネルギーの高さ U + K", V(-W / 2 + 6, 0, D / 2), { cls: "is-text" }), tB = label("B", flag, { cls: "is-text" }); flag.userData.tag = V(0, 4.4, 0); const tPuck = label("試験電荷", puck, { cls: "is-warn is-text", dy: 24 });
      part("色：赤＝電位が高い、青＝電位が低い", V(-14, H0 + 1, D / 2), { dy: 26 }); part("緑の線：電位が 0", V(0, H0, -D / 2)); part("黒い線：等電位線", V(14, H0 + 1, D / 2), { dy: 26 });
      let key = ""; const X = x => (x - 0.6) * POT.k, Z = y => (y - 0.3) * POT.k, a = V(0, 0, 0), b = V(0, 0, 0); let st = null;
      const hAt = (x, y) => tall(st.q * st.at(x, y));
      return {
        update(s) {
          st = s; const nk = s.key + "|" + s.q;
          if (nk !== key) {
            key = nk; const A = pos.array;
            for (let j = 0, i = 0; j < NY; j++) for (let q = 0; q < NX; q++, i++) { const v = s.at(q / (NX - 1) * s.wide, j / (NY - 1) * s.high); val.array[i] = v; A[i * 3 + 1] = tall(s.q * v); }
            pos.needsUpdate = val.needsUpdate = true; geo.computeVertexNormals();
            rim.forEach((r, i) => { wp.setXYZ(i * 2, A[r * 3], A[r * 3 + 1], A[r * 3 + 2]); wp.setXYZ(i * 2 + 1, A[r * 3], 1.1, A[r * 3 + 2]); }); wp.needsUpdate = true; wg.computeVertexNormals();
          }
          s.S.forEach((c, i) => { const up = c.q * s.q; S[i].position.set(X(c.x), up === 0 ? H0 + 1.2 : up > 0 ? H0 + POT.h + 0.5 : H0 - POT.h + 1.3, Z(c.y)); S[i].material.color.setHex(c.q > 0 ? 0xd8553f : c.q < 0 ? 0x3f6fd0 : 0xaab2bc); tQ[i].set((i ? "Q₂ = " : "Q₁ = ") + (c.q > 0 ? "+" : "") + fmt(c.q * 1e6, 1) + " μC"); });
          const mxS = (s.S[0].x + s.S[1].x) / 2;
          tD.move(V(X(mxS), hAt(mxS, s.S[0].y) + 1.2, Z(s.S[0].y)));
          const aPos = V(X(s.A.x), hAt(s.A.x, s.A.y) + 0.7, Z(s.A.y));
          tX.move(aPos); tY.move(aPos);
          tPuck.show(s.moving || s.stuck);
          const y = hAt(s.x, s.y); puck.position.set(X(s.x), y + 0.7, Z(s.y));
          const m = Math.hypot(s.fx, s.fy); if (m > 1 && !s.stuck) { const L = clamp(1.6 + 1.5 * Math.log10(1 + m / 2e3), 2, 7); f.set(a.set(X(s.x), y + 0.8, Z(s.y)), b.set(X(s.x) + s.fx / m * L, y + 0.8, Z(s.y) + s.fy / m * L)); } else f.visible = false;
          const T0 = s.trail, n = Math.min(200, T0.length); trail.set(n > 1 ? Array.from({ length: n }, (_, i) => { const p = T0[Math.round(i / (n - 1) * (T0.length - 1))]; return V(X(p[0]), hAt(p[0], p[1]) + 0.25, Z(p[1])); }) : []);
          // 總能的水平面：球爬不過這個高度；水面到球之間的落差就是動能
          const lv = tall((s.U + s.K) * 10); plane.position.y = lv + 0.02; plane.visible = !s.stuck; tE.move(V(-W / 2 + 7, lv, D / 2)).show(!s.stuck); const gap = lv - y; if (gap > 0.6 && !s.stuck) { kin.set(a.set(X(s.x), y + 0.7, Z(s.y)), b.set(X(s.x), lv, Z(s.y))); tK.move(V(X(s.x), (y + lv) / 2 + 0.4, Z(s.y))); } else kin.visible = false; tK.show(gap > 0.9 && !s.stuck);
          const on = s.path; p1.visible = p2.visible = flag.visible = on; tB.show(on);
          if (on) {
            const A = s.A, B = s.B, mx = (A.x + B.x) / 2, my = (A.y + B.y) / 2, ll = Math.hypot(B.x - A.x, B.y - A.y) || 1; let nx = -(B.y - A.y) / ll, ny = (B.x - A.x) / ll; if (my + ny * 0.24 < 0.04 || my + ny * 0.24 > 0.56) { nx = -nx; ny = -ny; } const cx = mx + nx * 0.24, cy = my + ny * 0.24;
            const on1 = (o, fx) => o.set(Array.from({ length: 60 }, (_, i) => { const p = fx(i / 59); return V(X(p[0]), hAt(p[0], p[1]) + 0.2, Z(p[1])); }));
            on1(p1, u => [A.x + (B.x - A.x) * u, A.y + (B.y - A.y) * u]); on1(p2, u => [(1 - u) ** 2 * A.x + 2 * u * (1 - u) * cx + u * u * B.x, (1 - u) ** 2 * A.y + 2 * u * (1 - u) * cy + u * u * B.y]); flag.position.set(X(B.x), hAt(B.x, B.y), Z(B.y));
          }
        },
        hero: s => ({ label: "静電気力による位置エネルギー U = qV", value: s.U, unit: "mJ" }),
        caption: s => s.stuck ? "底まで転がって、帯電した球にぶつかりました。位置エネルギーが減った分だけ、運動エネルギーが増えています。"
          : s.moving ? "球が透明な水平面から離れているほど、運動エネルギーは大きくなります。全エネルギーは変わらないので、その面より高い所へは上がれません。"
            : s.q < 0 ? "負の電荷に変えると、山と谷が入れかわります。球はやはり低い所へ転がりますが、足もとの色を見ると、電位の高い赤い所へ向かっているとわかります。"
              : "高さは位置エネルギー、色は電位です。白い直線を通っても紫の曲がった道を通っても、始点と終点の高さの差は同じで、静電気力のする仕事も同じです。"
      };
    }
  });
})();
