/* lab3d/scenes-wave.js — 水波、光學與電磁波的立體場景 */
(function () {
  "use strict";
  const PL = window.PhysicsLab;
  if (!PL || !PL.lab3d) return;
  const T = window.THREE, TAU = Math.PI * 2, DEG = Math.PI / 180, scene = PL.lab3d.scene, fmt = PL.fmt;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  /* ================= 水波槽 =================
   * 平面圖畫的其實是投影在白紙上的亮暗紋。立體版把水面、燈和白紙一起擺出來，
   * 學生才看得懂「亮紋是波峰聚光」這句話在說什麼。波高放大約 5 倍，不然從旁邊看不到起伏。 */
  const RIP = { y: 17 };
  scene("ripple-tank", {
    question: "白い紙に映る明るいしまは、水面の山ですか、谷ですか？",
    answer: "山です。山の水面は凸レンズのように光を集めるので、紙の上では明るくなります。",
    radius: 31, sheet: false,
    views: [
      { id: "main", label: "全体", az: 28, el: 24, r: 106, at: [1, 15.5, 0] },
      { id: "top", label: "上から水面を見る", az: 0, el: 88, r: 70, at: [0, RIP.y, 0] },
      { id: "low", label: "水面すれすれで見る", say: "水面すれすれで見ると、山と谷が外へ伝わっていきます。水はその場で上下に動くだけで、いっしょに進んではいきません。", az: 16, el: 15, r: 58, at: [0, RIP.y - 1, 1] },
      { id: "paper", label: "白い紙の影", say: "光が水面を通って白い紙に当たります。山は光を集めて明るいしまに、谷は光を広げて暗いしまになります。試験の図は、この影をかいたものです。", az: 22, el: 16, r: 80, at: [0, 6, 6] }
    ],
    build(k) {
      const { P, M, V, world, label, part } = k, { at, grp, box, cyl, ball } = P, Y = RIP.y, W = 40;
      // 會跟著水槽深度伸縮的東西先建好，深度變了再擺
      const frame = new T.Group(), legs = []; world.add(frame);
      const barF = [0, 1].map(() => { const b = box(W + 3.4, 2.4, 1.5, M.alu(), 0.25); frame.add(b); return b; }), barS = [0, 1].map(() => { const b = box(1.5, 2.4, 1, M.alu(), 0); frame.add(b); return b; });
      const glass = box(W + 0.4, 0.3, 1, M.pane(), 0); glass.userData.shadow = false; frame.add(glass);
      for (let i = 0; i < 4; i++) { const l = grp(at(cyl(0.6, Y - 1.6, M.steel(), 20), 0, (Y - 1.6) / 2, 0), at(cyl(1.1, 0.6, M.rubber(), 20), 0, 0.1, 0)); world.add(l); legs.push(l); }
      // 水面
      const NX = 210, NZ = 112, geo = new T.PlaneGeometry(1, 1, NX - 1, NZ - 1); geo.rotateX(-Math.PI / 2);
      const pos = geo.attributes.position, nor = geo.attributes.normal, col = new T.BufferAttribute(new Float32Array(NX * NZ * 3), 3); geo.setAttribute("color", col); [pos, nor, col].forEach(a => a.setUsage(T.DynamicDrawUsage));
      const water = new T.Mesh(geo, new T.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.12, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.05, transparent: true, opacity: 0.9, side: T.DoubleSide })); water.position.y = Y; water.frustumCulled = false; water.userData.shadow = false; water.userData.free = true; world.add(water);
      const h = new Float32Array(NX * NZ), mask = new Uint8Array(NX * NZ);
      // 桌上的白紙：直接貼上平面圖算好的亮暗紋
      const paper = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ color: 0xffffff, toneMapped: false })); paper.rotation.x = -Math.PI / 2; paper.position.y = -0.18; paper.userData.shadow = false;
      const board = box(1, 0.4, 1, M.white(), 0); board.position.y = -0.42; world.add(board, paper);
      // 頻閃燈
      const lampY = 36; const st = P.stand(lampY + 2, { w: 9, d: 9, r: 0.7 }); st.position.set(-W / 2 - 7, 0, -6); world.add(st);
      const arm = P.rod(V(-W / 2 - 7, lampY, -6), V(0, lampY, 0), 0.4, M.steel()); world.add(arm);
      world.add(at(grp(at(cyl(1.3, 2.4, M.dark(), 30), 0, 0.6, 0), at(cyl(1.4, 2.6, M.dark(), 40, 3.4, true), 0, -1.6, 0), at(ball(0.95, new T.MeshBasicMaterial({ color: 0xfff3cf, toneMapped: false }), 20), 0, -1.8, 0)), 0, lampY - 0.4, 0));
      const glow = at(P.glow(0xffe9b0, 12, 0.65), 0, lampY - 3, 0); world.add(glow);
      // 起波器
      const bar = box(W - 0.6, 1.3, 0.7, M.black(), 0.15), dips = [-1, 1].map(() => grp(at(cyl(0.16, 4.4, M.steel(), 14), 0, 2.2, 0), ball(0.55, M.steel(), 24))), beam = box(1, 0.9, 0.9, M.iron(), 0.15), motor = grp(box(4, 2.6, 2.8, M.blue(), 0.4), at(cyl(0.9, 0.5, M.brass(), 24), 0, 1.4, 0)), props = [-1, 1].map(() => cyl(0.3, 5.6, M.steel(), 14)); world.add(bar, beam, motor, ...dips, ...props);
      // 擋板、狹縫板、玻璃板
      const wall = [0, 1].map(() => { const b = box(1, 3, 0.8, M.tint(0xe6eaee, 0.4, 0.5), 0); world.add(b); return b; });
      const shoal = new T.Mesh(new T.BufferGeometry(), new T.MeshPhysicalMaterial({ color: 0xd8f0ff, roughness: 0.05, transparent: true, opacity: 0.34, clearcoat: 1, side: T.DoubleSide, depthWrite: false })); shoal.userData.shadow = false; world.add(shoal);
      const rays = [P.arrow(0xffd23f, 0.2), P.arrow(0xffd23f, 0.2)], nrm = P.dash(16, 0.07, M.flat(0xffffff)); world.add(...rays, nrm);
      const nodes = []; for (let i = 0; i < 22; i++) { const p = P.path(26, 0.09, M.flat(0xffe08a, 0.95)); nodes.push(p); world.add(p); }
      const ps = P.power({ w: 11.5, h: 5.6, d: 7, chan: [{ name: "起振器の振動数", color: "#ffd27a", init: "10.0 Hz" }] }); ps.position.set(W / 2 + 10, 0, 9); ps.rotation.y = -0.25; world.add(ps);
      const l1 = label("", V(0, 0, 0), { cls: "is-text" }), l2 = label("", V(0, 0, 0), { cls: "is-text" });
      const lAl = label("", V(0, 0, 0), { cls: "is-text", axis: [2, (v, s) => { const a = v * DEG, r = s.high * 0.54; return [-Math.cos(a) * r, Y + 1.6, -s.high * 0.18 + Math.sin(a) * r]; }, 24] }).show(false);
      const lBe = label("", V(0, 0, 0), { cls: "is-text", axis: [3, (v, s) => { const a = v * DEG, r = s.high * 0.36; return [Math.cos(a) * r, Y + 1.2, -Math.sin(a) * r]; }, 24] }).show(false);
      const lRa = label("", V(0, 0, 0), { cls: "is-warn is-text", axis: [4, (v, s, [x, y, z], start) => [x + 16 * (v - start), y, z]] }).show(false);
      const lW = label("", V(0, 0, 0), { cls: "is-warn is-text", axis: [5, (v, s) => [v / 2, Y + 2, s.high * 0.05]] }).show(false);
      const lD = label("", V(0, 0, 0), { cls: "is-warn is-text", axis: [6, (v, s) => [v / 2, Y + 3.2, s.high / 2 - 3]] }).show(false);
      const pLamp = part("ストロボ", V(0, lampY, 0), { dy: -26 }), pWater = part("水面（波の高さは 5 倍に拡大）", V(-12, Y + 1, 4)), pPaper = part("白い紙に映った影", V(-12, 0, 8)); label("起振器", motor, { cls:"is-text",dy:-24,axis:[1,(v,s,[x,y,z],start)=>[x+1.1*(v-start),y,z]] });
      let D = 0, key = "", ctex = null, src = null;
      const a = V(0, 0, 0), b = V(0, 0, 0);
      // 直線（過 cx, cz，方向 tx, tz）在水槽範圍內的兩個端點
      function chord(cx, cz, tx, tz) {
        let lo = -1e3, hi = 1e3; const cut = (p, d, m) => { if (Math.abs(d) < 1e-6) return; const u = (-m - p) / d, v = (m - p) / d; lo = Math.max(lo, Math.min(u, v)); hi = Math.min(hi, Math.max(u, v)); };
        cut(cx, tx, W / 2); cut(cz, tz, D / 2); return [lo, hi];
      }
      const plank = (o, x0, z0, x1, z1) => { const L = Math.hypot(x1 - x0, z1 - z0); o.visible = L > 0.05; o.scale.x = Math.max(0.01, L); o.position.set((x0 + x1) / 2, Y + 0.2, (z0 + z1) / 2); o.rotation.y = -Math.atan2(z1 - z0, x1 - x0); };
      function layout(s) {
        D = s.high; frame.position.y = Y;
        barF.forEach((q, i) => q.position.set(0, -0.75, (i ? 1 : -1) * (D / 2 + 0.75))); barS.forEach((q, i) => { q.position.set((i ? 1 : -1) * (W / 2 + 0.95), -0.75, 0); q.scale.z = D + 0.2; });
        glass.position.y = -1.7; glass.scale.z = D + 0.4; legs.forEach((l, i) => l.position.set((i % 2 ? 1 : -1) * (W / 2 + 0.6), 0, (i < 2 ? -1 : 1) * (D / 2 + 0.4)));
        paper.scale.set(W * 1.08, D * 1.08, 1); board.scale.set(W * 1.08 + 2.4, 1, D * 1.08 + 2.4);
        water.scale.set(W, 1, D);
        pWater.move(V(-12, Y + 1, D * 0.2)); pPaper.move(V(-13, 0, D * 0.44));
      }
      function gear(s) {
        const m = s.mode, zs = D / 2 - (m === "double" ? 3 : 0.7), Z = y => y - D / 2, ref = m === "reflect", rfr = m === "refract", dbl = m === "double", slit = m === "slit";
        bar.visible = !dbl; dips.forEach((q, i) => { q.visible = dbl; q.position.x = (i ? 1 : -1) * s.d / 2; }); beam.visible = true; beam.scale.x = dbl ? s.d + 2 : 10; beam.position.set(0, Y + 5.2, zs); motor.position.set(0, Y + 7, zs);
        props.forEach((q, i) => { q.position.set((i ? 1 : -1) * (dbl ? 0 : 4), Y + 2.7, zs); q.visible = !dbl; });
        wall.forEach(q => { q.visible = false; }); shoal.visible = rfr; rays.forEach(q => { q.visible = false; }); nrm.visible = ref || rfr; nodes.forEach(q => { q.visible = false; });
        [l1, l2, lAl, lBe, lRa, lW, lD].forEach(q => q.show(false));
        const yy = Y + 1.3;
        if (ref || rfr) {
          const an = (ref ? s.al : s.be) * DEG, cz = Z(D * (ref ? 0.32 : 0.5)), tx = Math.cos(an), tz = -Math.sin(an), nx = Math.sin(an), nz = Math.cos(an), c = chord(0, cz, tx, tz), R = D * 0.4;
          if (ref) plank(wall[0], tx * c[0] - nx * 0.4, cz + tz * c[0] - nz * 0.4, tx * c[1] - nx * 0.4, cz + tz * c[1] - nz * 0.4);
          else {
            // 淺水區：邊界線以上（法線反方向）的那一塊，用半平面去切水槽的矩形
            const rect = [[-W / 2, -D / 2], [W / 2, -D / 2], [W / 2, D / 2], [-W / 2, D / 2]], side = p => (p[0]) * nx + (p[1] - cz) * nz, out = [];
            rect.forEach((p, i) => { const q = rect[(i + 1) % 4], u = side(p), v = side(q); if (u <= 0) out.push(p); if (u * v < 0) out.push([p[0] + (q[0] - p[0]) * u / (u - v), p[1] + (q[1] - p[1]) * u / (u - v)]); });
            if (out.length > 2) P.prism(shoal, out.reverse(), Y - 1.1, Y - 0.35);
          }
          rays[0].set(a.set(0, yy, cz + R * 0.95), b.set(0, yy, cz + 0.2));
          const t2 = s.t2 * DEG, dx = ref ? Math.sin(2 * an) : Math.sin(t2) * tx - Math.cos(t2) * nx, dz = ref ? Math.cos(2 * an) : Math.sin(t2) * tz - Math.cos(t2) * nz;
          rays[1].set(a.set(0, yy, cz), b.set(dx * R * 0.95, yy, cz + dz * R * 0.95));
          nrm.set(a.set(rfr ? -nx * R * 0.7 : 0, yy, cz - (rfr ? nz * R * 0.7 : 0)), b.set(nx * R * 0.8, yy, cz + nz * R * 0.8));
          l1.move(V(0, yy, cz + R * 0.95)).set(ref ? "入射角 " + fmt(s.al, 0) + "°" : "θ₁ = " + fmt(s.be, 0) + "°").show(true);
          l2.move(V(dx * R, yy, cz + dz * R)).set(ref ? "反射角 " + fmt(s.al, 0) + "°" : "θ₂ = " + fmt(s.t2, 1) + "°").show(true);
          if (ref) {
            const rb = D * 0.54;
            lAl.move(V(-tx * rb, Y + 1.6, cz - tz * rb)).set("傾角" + " " + fmt(s.al, 0) + "°").show(true);
          } else {
            const rb = D * 0.36;
            lBe.move(V(tx * rb, Y + 1.2, cz + tz * rb)).set("境界の傾き" + " " + fmt(s.be, 0) + "°").show(true);
            lRa.move(V(-nx * R * 0.62 - tx * W * 0.34, Y + 0.8, cz - nz * R * 0.62 - tz * W * 0.34)).set("v₂/v₁ = " + fmt(s.ra, 2)).show(true);
          }
        } else if (slit) {
          const z = Z(D * 0.55); plank(wall[0], -W / 2, z, -s.w / 2, z); plank(wall[1], s.w / 2, z, W / 2, z);
          lW.move(V(s.w / 2, Y + 2, z)).set(s.compareSlit ? "λ / w = " + (s.la / s.w).toFixed(2) : "すき間の幅 " + fmt(s.w, 1) + " cm").show(true);
        } else {
          const c = s.d / 2, nm = s.lines / 2; let q = 0;
          for (let n = 1; n <= nm; n++) for (const sg of [-1, 1]) {
            if (q >= nodes.length) break;
            const ah = (n - 0.5) * s.la / 2, bh = Math.sqrt(Math.max(0, c * c - ah * ah)), pts = [];
            for (let i = 0; i < 26; i++) { const u = i / 25 * Math.asinh((D - 3.2) / Math.max(0.05, bh)), x = sg * ah * Math.cosh(u); if (Math.abs(x) > W / 2) break; pts.push(V(x, Y + 0.75, zs - bh * Math.sinh(u))); }
            nodes[q++].set(pts);
          }
          lD.move(V(s.d / 2, Y + 3.2, zs)).set("間隔 d = " + fmt(s.d, 1) + " cm").show(true);
        }
      }
      return {
        update(s) {
          const F = s.F; if (!F || !F.re) return;
          if (Math.abs(s.high - D) > 0.05) { layout(s); key = ""; }
          const nk = [s.mode, s.la, s.al, s.be, s.ra, s.w, s.d, D, s.compareSlit].join();
          if (nk !== key) { key = nk; gear(s); }
          // 水面高度：和平面圖同一份複數振幅，只是轉相位
          const c = Math.cos(s.wt), n = Math.sin(s.wt), gw = F.gw, gh = F.gh, A = 0.34;
          for (let j = 0, i = 0; j < NZ; j++) {
            const gj = Math.min(gh - 1, Math.round(j / (NZ - 1) * (gh - 1))) * gw;
            for (let q = 0; q < NX; q++, i++) { const g = gj + Math.min(gw - 1, Math.round(q / (NX - 1) * (gw - 1))); mask[i] = F.m[g]; h[i] = F.m[g] ? A * clamp(F.re[g] * c + F.im[g] * n, -2.2, 2.2) : 0; }
          }
          const P0 = pos.array, N0 = nor.array, C0 = col.array, ix = (NX - 1) / W / 2, iz = (NZ - 1) / D / 2;
          for (let j = 0, i = 0; j < NZ; j++) for (let q = 0; q < NX; q++, i++) {
            const v = h[i], dx = (h[q < NX - 1 ? i + 1 : i] - h[q ? i - 1 : i]) * ix, dz = (h[j < NZ - 1 ? i + NX : i] - h[j ? i - NX : i]) * iz, L = 1 / Math.sqrt(1 + dx * dx + dz * dz), e = i * 3, u = 0.5 + v * 1.25;
            P0[e + 1] = v; N0[e] = -dx * L; N0[e + 1] = L; N0[e + 2] = -dz * L;
            C0[e] = 0.02 + 0.42 * u * u; C0[e + 1] = 0.16 + 0.5 * u; C0[e + 2] = 0.26 + 0.44 * u;
          }
          pos.needsUpdate = nor.needsUpdate = col.needsUpdate = true;
          if (F.c && F.c !== src) { src = F.c; if (ctex) ctex.dispose(); ctex = new T.CanvasTexture(src); ctex.colorSpace = T.SRGBColorSpace; paper.material.map = ctex; paper.material.needsUpdate = true; }
          if (ctex) ctex.needsUpdate = true;
          const bob = Math.sin(s.wt) * 0.3; bar.position.set(0, Y + 0.35 + bob, D / 2 - 0.7); dips.forEach(q => { q.position.y = Y + 0.35 + bob; q.position.z = D / 2 - 3; });
          ps.disp[0].set(fmt(s.f, 1) + " Hz"); ps.knob[0].set((s.f - 6) / 14);
        },
        hero: s => s.mode === "refract" ? { label: "浅い所の波長 λ₂", value: s.la * s.ra, unit: "cm" } : s.mode === "double" ? { label: "節線の本数", value: s.lines, unit: "本", digits: 0 } : { label: "波長 λ", value: s.la, unit: "cm" },
        caption: s => s.mode === "reflect" ? "波は板に当たってはね返り、入射角と反射角は等しくなります。水面の格子もようは、行く波と帰ってくる波が重なったものです。"
          : s.mode === "refract" ? "ガラス板の上は水が浅く、波は遅く、波長は短くなります。そのため進む向きが法線のほうへ曲がります。振動数は変わりません。"
            : s.mode === "slit" ? (s.la / s.w > 0.7 ? "すき間が波長と同じくらいだと、通りぬけた波は 1 つの点から出たように四方へ広がります。" : "すき間が波長よりずっと広いと、波はほとんどまっすぐ通りぬけ、両はしだけが少し曲がります。")
              : "黄色い線の上では水がほとんど動きません。2 つの波源から来る波の一方が山のとき、もう一方はちょうど谷で、打ち消し合うからです。"
      };
    }
  });

  /* ================= 透鏡成像（光具座） =================
   * 平面圖畫三條特殊光線；立體版再補上「整片透鏡收進來的光」：
   * 從燭焰尖端出發的光錐，穿過整片透鏡之後重新聚到同一點，那一點就是像。 */
  const LEN = { k: 0.5, y: 13, R: 7 };
  const LX = cm => (cm - 60) * LEN.k;
  scene("lens", {
    question: "レンズの上半分を手でかくすと、スクリーンの像は半分なくなりますか？",
    answer: "なくなりません。暗くなるだけです。像のどの点も、レンズ全体を通った光が集まってできています。半分かくしても、残りの半分が像をつくります。",
    radius: 34,
    views: [
      { id: "main", label: "全体", az: -33, el: 15, r: 100, at: [1, 10, 0] },
      { id: "side", label: "正面から光線を見る", say: "正面から見ると、試験によく出る光線の図になります。光軸に平行な光は焦点へ曲がり、中心を通る光はまっすぐ進みます。", az: 0, el: 2, r: 104, at: [0, 11.5, 0] },
      { id: "screen", label: "スクリーンの裏から見る", say: "スクリーンはすりガラスなので、裏からも像が見えます。上下も左右も逆になっています。", az: 56, el: 9, r: 52, at: s => [LX(s.screen == null ? 105 : s.screen) - 2, 11.5, 0] },
      { id: "top", label: "上から見た図", az: 0, el: 80, r: 104, at: [0, 6, 0] }
    ],
    build(k) {
      const { P, M, V, world, label, part } = k, { at, grp, box, cyl, lathe } = P, Y = LEN.y, K = LEN.k, HO = 12 * K, R = LEN.R;
      const rail = P.rail(64, { v0: -4, v1: 124, step: 2, major: 10, pitch: LEN.k }); world.add(rail); const RY = rail.y;
      // 物距分區：學生最容易背混的三段，直接貼在導軌上
      const zone = [0xd9594c, 0xe5a53a, 0x4a9d6b].map(c => { const b = box(1, 0.18, 1.2, M.tint(c, 0.6), 0); b.position.set(0, RY + 0.12, 2.9); world.add(b); return b; });
      const marks = ["2F", "F", "F′", "2F′"].map(n => { const g = grp(at(cyl(0.12, 2.4, M.steel(), 10), 0, 1.2, 0), at(P.ball(0.32, M.red(), 16), 0, 2.5, 0)); world.add(g); return { g, t: label(n, g, { cls: "is-text", dy: -2 }), k: { "2F": -2, F: -1, "F′": 1, "2F′": 2 }[n] }; }); marks.forEach(m => { m.g.userData.tag = V(0, 3.2, 0); });
      const axis = P.dash(60, 0.05, M.flat(0x7f8a94, 0.9)); axis.set(V(-31, Y, 0), V(31, Y, 0)); world.add(axis);
      // 蠟燭（底部在光軸上）
      const candle = () => { const g = new T.Group(); g.add(at(cyl(0.95, HO * 0.62, M.tint(0xf5efe0, 0.55), 30), 0, HO * 0.31, 0), at(cyl(0.07, 0.5, M.black(), 8), 0, HO * 0.66, 0)); const fl = lathe([[0, 0], [0.5, 0.42], [0.62, 0.9], [0.42, 1.5], [0.14, 2.0], [0, 2.3]], new T.MeshBasicMaterial({ color: 0xffb02e, toneMapped: false }), 28), co = lathe([[0, 0.1], [0.26, 0.4], [0.3, 0.8], [0.12, 1.3], [0, 1.5]], new T.MeshBasicMaterial({ color: 0xfff3c4, toneMapped: false }), 24); fl.scale.setScalar(HO * 0.36 / 2.3); co.scale.copy(fl.scale); fl.position.y = co.position.y = HO * 0.64; fl.userData.shadow = co.userData.shadow = false; co.renderOrder = 3; g.add(fl, co); return g; };
      const obj = new T.Group(), or = P.rider(Y - RY - 0.4); or.position.y = RY; obj.add(or, at(cyl(1.9, 0.4, M.brass(), 36), 0, Y - 0.2, 0), at(candle(), 0, Y, 0), at(P.glow(0xffb347, 8, 0.75), 0, Y + HO * 0.82, 0)); world.add(obj);
      // 透鏡：旋轉體，凸透鏡中間厚、凹透鏡中間薄
      const lg = new T.Group(), lr = P.rider(Y - RY - R - 1.2, { color: M.green() }); lr.position.y = RY; const ring = P.annulus(R, R + 0.9, 1.5, M.black(), 80); ring.rotation.z = Math.PI / 2; ring.position.y = Y; lg.add(lr, ring); lg.position.x = LX(45); world.add(lg);
      const glassOf = conv => { const pts = []; for (let i = 0; i <= 16; i++) { const r = R * i / 16, t = conv ? 1.35 * (1 - (r / R) ** 2) + 0.08 : 0.22 + 1.0 * (r / R) ** 2; pts.push([r, t]); } const back = pts.slice().reverse().map(p => [p[0], -p[1]]); const m = lathe(pts.concat(back), M.lensGlass(), 80); m.rotation.z = Math.PI / 2; m.position.y = Y; m.renderOrder = 5; m.userData.shadow = false; lg.add(m); return m; };
      const gc = glassOf(true), gd = glassOf(false);
      // 毛玻璃光屏：兩面都看得到像
      const SW = 15, SH = 17, sg = new T.Group(), sr = P.rider(Y - RY - SH / 2 - 0.4, { color: M.red() }); sr.position.y = RY;
      const drawImg = (x, WW, HH, key, a) => {
        x.fillStyle = "#f3f0e6"; x.fillRect(0, 0, WW, HH); x.strokeStyle = "rgba(60,70,80,0.18)"; x.lineWidth = 2; for (let i = 1; i < 8; i++) { x.beginPath(); x.moveTo(0, HH * i / 8); x.lineTo(WW, HH * i / 8); x.stroke(); }
        x.strokeStyle = "rgba(60,70,80,0.4)"; x.beginPath(); x.moveTo(0, HH / 2); x.lineTo(WW, HH / 2); x.stroke();
        if (!a) return; const u = HH / SH, h = a.h * u, cx = WW / 2, y0 = HH / 2; x.save(); if (a.blur && x.filter !== undefined) x.filter = "blur(" + Math.round(a.blur) + "px)";
        x.fillStyle = "rgba(196,176,132,0.75)"; x.fillRect(cx - h * 0.16, y0, h * 0.32, h * 0.62);
        const g = x.createRadialGradient(cx, y0 + h * 0.8, 0, cx, y0 + h * 0.8, h * 0.34); g.addColorStop(0, "rgba(255,246,196,1)"); g.addColorStop(0.35, "rgba(255,186,60,0.95)"); g.addColorStop(1, "rgba(255,140,30,0)"); x.fillStyle = g; x.fillRect(cx - h, y0 + h * 0.3, h * 2, h);
        x.fillStyle = "#ff9a1f"; x.beginPath(); x.moveTo(cx, y0 + h); x.quadraticCurveTo(cx + h * 0.15, y0 + h * 0.78, cx, y0 + h * 0.62); x.quadraticCurveTo(cx - h * 0.15, y0 + h * 0.78, cx, y0 + h); x.fill(); x.fillStyle = "#fff6d2"; x.beginPath(); x.ellipse(cx, y0 + h * 0.74, h * 0.045, h * 0.09, 0, 0, TAU); x.fill(); x.restore();
      };
      const f1 = P.face(SW, SH, drawImg, { px: 34, glow: true, init: "0" }), f2 = P.face(SW, SH, drawImg, { px: 34, glow: true, init: "0" }); f1.rotation.y = -Math.PI / 2; f1.position.set(-0.16, Y, 0); f2.rotation.y = Math.PI / 2; f2.position.set(0.16, Y, 0);
      sg.add(sr, at(box(0.26, SH + 0.8, SW + 0.8, M.dark(), 0.05), 0, Y, 0), f1, f2); world.add(sg);
      // 虛像：半透明的蠟燭
      const ghost = candle(); ghost.traverse(o => { if (o.isMesh) { o.material = o.material.clone(); delete o.material.userData.keep; o.material.transparent = true; o.material.opacity = 0.3; o.material.depthWrite = false; o.userData.shadow = false; } }); world.add(ghost);
      // 光錐與三條特殊光線
      const N = 40, coneM = () => new T.MeshBasicMaterial({ color: 0xffb52e, transparent: true, opacity: 0.13, side: T.DoubleSide, depthWrite: false, toneMapped: false });
      const cone = () => { const g = new T.BufferGeometry(); g.setAttribute("position", new T.BufferAttribute(new Float32Array(N * 6 * 3), 3)); const m = new T.Mesh(g, coneM()); m.frustumCulled = false; m.userData.shadow = false; m.userData.free = true; m.renderOrder = 2; world.add(m); m.set = (p, q) => { const a = g.attributes.position; let i = 0; for (let j = 0; j < N; j++) { const u = j / N * TAU, v = (j + 1) / N * TAU, A = p(u), B = p(v), C = q(u), D = q(v); [A, B, C, B, D, C].forEach(z => { a.setXYZ(i++, z[0], z[1], z[2]); }); } a.needsUpdate = true; }; return m; };
      const c1 = cone(), c2 = cone(), am = M.flat(0xe08a10), rays = Array.from({ length: 6 }, () => { const l = P.link(0.085, am, 8); l.userData.shadow = false; l.renderOrder = 4; world.add(l); return l; }), back = Array.from({ length: 3 }, () => { const l = P.dash(26, 0.055, M.flat(0xe08a10, 0.75)); world.add(l); return l; });
      const dots = Array.from({ length: 30 }, () => { const s = P.glow(0xffe9b0, 1.5, 0.95); s.renderOrder = 6; world.add(s); return s; });
      const tO = label("物体", obj, { cls: "is-text",axis:[2,(v,s,[x,y,z])=>[LX(45-v),y,z]] }), tI = label("像", V(0, 0, 0), { cls: "is-warn is-text" }); obj.userData.tag = V(0, Y + HO + 1.4, 0);
      part("レンズ", V(LX(45), Y + R + 1, 0),{axis:[1,(v,s,[x,y,z],start)=>[x+(v-start)*K*(s.conv?1:-1),y,z]]}); part("スクリーン（すりガラス）", sg).at.userData.tag = V(0, Y + SH / 2 + 1, 0); part("光学台", V(-22, RY, 3), { dy: 22 }); part("物体までの距離の区分：赤 p＜f、黄 f～2f、緑 p＞2f", V(LX(20), RY, 3), { dy: 46 });
      const a = V(0, 0, 0), b = V(0, 0, 0); let ways = [];
      return {
        update(s) {
          const xL = LX(45), xo = LX(45 - s.u), f = s.f * K * (s.conv ? 1 : -1), tip = [xo, Y + HO, 0], par = !isFinite(s.v), xi = par ? 0 : xL + s.v * K, yi = par ? 0 : Y + s.m * HO, xs = s.screen == null ? 30.5 : LX(s.screen);
          obj.position.x = xo; gc.visible = s.conv; gd.visible = !s.conv; sg.position.x = s.screen == null ? 28.5 : xs;
          const mag = isFinite(s.m) ? Math.abs(s.m) * HO : 0, key = s.real ? [mag.toFixed(2), s.off].join() : "none", arg = s.real ? { h: Math.min(mag, 40), blur: s.off ? 14 : 0 } : null; f1.set(key, arg); f2.set(key, arg);
          [[0, 1], [1, 2], [2, 45 / s.f]].forEach(([p, q], i) => { const x1 = Math.max(LX(1), xL - q * s.f * K), x0 = xL - p * s.f * K, L = Math.max(0.01, x0 - x1); zone[i].visible = s.conv && x0 > x1; zone[i].scale.x = L; zone[i].position.x = (x0 + x1) / 2; });
          marks.forEach(m => { const x = xL + m.k * s.f * K, on = x > -31 && x < 31; m.g.visible = on; m.t.show(on); m.g.position.set(x, RY, 2.9); });
          // 出射光一律穿過（或來自）像點；平行光時方向與通過光心的光相同
          const go = (p, x) => { if (par) { const t = (x - xL) / (xL - xo); return [x, p[1] + (Y - tip[1]) * t, p[2]]; } const t = (x - xL) / (xi - xL); return [x, p[1] + (yi - p[1]) * t, p[2] * (1 - t)]; };
          const rimAt = u => [xL, Y + Math.sin(u) * R * 0.94, Math.cos(u) * R * 0.94], xe = s.real && !s.off ? xs : s.off ? xs : 30.5;
          c1.set(() => tip, rimAt); c2.set(rimAt, u => go(rimAt(u), xe));
          const yc = Math.abs(xL - f - xo) > 0.05 ? tip[1] + (Y - tip[1]) * (xL - xo) / (xL - f - xo) : NaN, hit = [Y + HO, Y, yc]; ways = [];
          hit.forEach((y, i) => {
            const ok = isFinite(y) && Math.abs(y - Y) <= R * 0.98, e = ok ? go([xL, y, 0], xe) : null; rays[i * 2].visible = rays[i * 2 + 1].visible = ok; back[i].visible = ok && !s.real && !par;
            if (!ok) return; rays[i * 2].set(a.set(...tip), b.set(xL, y, 0)); rays[i * 2 + 1].set(a.set(xL, y, 0), b.set(...e)); ways.push([tip, [xL, y, 0], e]);
            if (back[i].visible) back[i].set(a.set(xL, y, 0), b.set(xi, yi, 0));
          });
          // 光點沿著光線走，速度處處相同
          const per = 9; dots.forEach((d, i) => { const w = ways[i % 3]; d.visible = !!w; if (!w) return; const l1 = Math.hypot(w[1][0] - w[0][0], w[1][1] - w[0][1]), l2 = Math.hypot(w[2][0] - w[1][0], w[2][1] - w[1][1]), q = (Math.floor(i / 3) * per + (s.t * 14) % per); d.visible = q < l1 + l2; if (!d.visible) return; const S = q < l1, u = S ? q / l1 : (q - l1) / l2, A = S ? w[0] : w[1], B = S ? w[1] : w[2]; d.position.set(A[0] + (B[0] - A[0]) * u, A[1] + (B[1] - A[1]) * u, 0.15); });
          ghost.visible = !s.real && !par; if (ghost.visible) { const q = Math.abs(s.m); ghost.scale.setScalar(Math.min(q, 5)); ghost.position.set(xi, Y, 0); }
          tI.show(!par && !(s.real && s.off)).set(s.real ? "実像" : "虚像").move(V(clamp(xi, -31, 31), s.real ? Math.max(Y + s.m * HO, Y - SH / 2) : Y + s.m * HO + 1, 0)); tI.dy = s.real ? 18 : -16;
        },
        hero: s => ({ label: "像までの距離 q", value: isFinite(s.v) ? s.v : "像はできない", unit: isFinite(s.v) ? "cm" : "", digits: 1 }),
        caption: s => !s.conv ? "凹レンズは光を広げます。広がった光を逆向きにのばすと 1 点に集まるので、いつも正立で縮小した虚像になり、スクリーンには映りません。"
          : !isFinite(s.v) ? "ろうそくがちょうど焦点にあると、出ていく光はたがいに平行で、どこにも集まりません。だから像はできません。"
            : s.off ? "光が 1 点に集まる前に光学台の端に来てしまい、スクリーンにはぼやけた光しか映りません。ろうそくを少し遠ざけてください。"
              : !s.real ? "ろうそくが焦点より内側にあると、レンズを通った光は広がったままです。スクリーンには映りませんが、右側からのぞくと、正立で拡大した虚像が見えます。"
                : "炎の先から出た光は、レンズ全体を通ってまた 1 点に集まります。レンズを半分かくしても像は欠けず、暗くなるだけです。"
      };
    }
  });

  /* ================= 雙狹縫：波怎麼疊、光子怎麼一顆一顆打出條紋 =================
   * 光屏上 1 mm 固定畫成 1.1 cm，不跟著參數縮放，所以拉波長、縫距、屏距時條紋真的會變寬變窄。
   * 狹縫到光屏之間那片「波」的波長是照光屏上的條紋間距反推的，兩邊的亮紋一定對得起來。 */
  const DS = { slit: -12, y: 12, mm: 1.1 }, dsX = L => -2 + (L - 0.5) / 2.5 * 27;
  scene("double-slit", {
    question: "光子を 1 個ずつ飛ばすと、何と干渉するのですか？",
    answer: "自分自身とです。どちらのスリットを通ったかを調べないとき、光子は波のように 2 つのスリットを同時に通り、自分自身と重なり合います。",
    radius: 32,
    views: [
      { id: "main", label: "全体", az: -40, el: 21, r: 88, at: [0, 9, 0] },
      { id: "top", label: "上から波の重なりを見る", say: "2 つのスリットの後ろの波を上から見ます。山と山がいつも重なる向きと、いつも打ち消し合う向きがあり、スクリーンに届くと明るいしまと暗いしまになります。", az: 0, el: 84, r: 78, at: s => [(DS.slit + dsX(s.L || 1.5)) / 2 + 1, 12, 0] },
      { id: "screen", label: "スクリーンを見る", say: "となり合う明るいしまの間隔が Δy です。スリットの間隔をせまくする、スクリーンを遠ざける、赤い光に変える、のどれでもしまは広がります。", az: -66, el: 14, r: 50, at: s => [dsX(s.L || 1.5), 12.5, 0] },
      { id: "slit", label: "スリット", az: -48, el: 12, r: 24, at: [DS.slit, 12, 0] }
    ],
    build(k) {
      const { P, M, V, world, label, part } = k, { at, grp, box, cyl } = P, Y = DS.y, XS = DS.slit;
      const rail = P.rail(62, { v0: 0, v1: 62, step: 1, major: 10 }); world.add(rail); const RY = rail.y;
      // 雷射
      const las = new T.Group(), body = cyl(1.9, 9, M.alu(), 40); body.rotation.z = Math.PI / 2; const fins = [0, 1, 2, 3].map(i => { const f = cyl(2.15, 0.35, M.dark(), 40); f.rotation.z = Math.PI / 2; f.position.x = -3 + i * 0.9; return f; }), nose = cyl(0.8, 0.8, M.black(), 28); nose.rotation.z = Math.PI / 2; nose.position.x = 4.8; const lr = P.rider(Y - RY - 1.9); lr.position.y = RY - Y; las.add(body, ...fins, nose, lr); las.position.set(-25, Y, 0); world.add(las);
      const lglow = at(P.glow(0xffffff, 3.4, 0.9), -19.6, Y, 0); world.add(lglow);
      // 狹縫板：黑色金屬片，縫寬與縫距放大畫
      const plate = new T.Group(), sr = P.rider(Y - RY - 5.4, { color: M.green() }); sr.position.y = RY - Y; const strips = Array.from({ length: 3 }, () => { const b = box(0.25, 9.6, 1, M.black(), 0); plate.add(b); return b; }); [-1, 1].forEach(s => plate.add(at(box(0.25, 2.4, 11, M.black(), 0), 0, s * 4.1, 0), at(box(0.8, 0.8, 12.2, M.alu(), 0.1), 0, s * 5.6, 0), at(box(0.8, 12, 0.8, M.alu(), 0.1), 0, 0, s * 5.8))); plate.add(sr); plate.position.set(XS, Y, 0); world.add(plate);
      const slits = [0, 1].map(() => { const b = box(0.3, 5.8, 1, new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9, toneMapped: false }), 0); b.userData.shadow = false; plate.add(b); return b; });
      const eyes = [-1, 1].map(() => { const g = grp(box(1.3, 1.5, 1.3, M.red(), 0.25), at(P.glow(0xff5a4a, 3, 0.8), 0.7, 0, 0)); plate.add(g); return g; });
      // 光屏：光子落點累積在 canvas 上，只補畫新的
      const SW = 28, SH = 14, PX = 34, scr = new T.Group(), rr = P.rider(Y - RY - SH / 2 - 0.4, { color: M.red() }); rr.position.y = RY - Y;
      const c = document.createElement("canvas"); c.width = SW * PX; c.height = SH * PX; const x = c.getContext("2d"), tex = new T.CanvasTexture(c); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 8;
      const face = new T.Mesh(new T.PlaneGeometry(SW, SH), new T.MeshBasicMaterial({ map: tex, toneMapped: false })); face.rotation.y = -Math.PI / 2; face.position.x = -0.24; face.userData.shadow = false; scr.add(rr, box(0.4, SH + 0.9, SW + 0.9, M.dark(), 0.08), face); scr.position.y = Y; world.add(scr);
      let drawn = 0, rgb = "", hitsRef = null, mm = DS.mm;
      function wipe(half) {
        mm = 13.2/half;
        x.fillStyle = "#0d1016"; x.fillRect(0, 0, c.width, c.height); x.fillStyle = "#e9e4d6"; x.fillRect(0, c.height - 46, c.width, 46); x.fillStyle = "#2a2d31"; x.strokeStyle = "#2a2d31"; x.font = "600 22px sans-serif"; x.textAlign = "center";
        const step = half<=4 ? .5 : half<=12 ? 1 : half<=30 ? 2.5 : 5;
        for(let n=-Math.floor(half/step);n<=Math.floor(half/step);n++){
          const m=n*step,px=c.width/2+m*mm*PX,big=n%4===0;
          x.lineWidth=big?3:1.6;x.beginPath();x.moveTo(px,c.height-46);
          x.lineTo(px,c.height-(big?30:36));x.stroke();
          if(big)x.fillText(m+(m?"":" mm"),px,c.height-8);
        }
        drawn = 0; tex.needsUpdate = true;
      }
      let showingPrediction = false;
      function dots(s) {
        const theory = !!s.prediction;
        if (s.hits !== hitsRef || s.hits.length < drawn || s.rgb !== rgb ||
            theory !== showingPrediction || mm !== 13.2/(s.half||12)) {
          hitsRef = s.hits; rgb = s.rgb; showingPrediction = theory;
          wipe(s.half||12);
          if (theory) {
            x.save();
            x.fillStyle = rgb;
            for (let i=0; i<c.width; i++) {
              const position = (i+.5-c.width/2)/(mm*PX);
              if (Math.abs(position)>s.half) continue;
              x.globalAlpha = Math.sqrt(s.at(position)/s.peak);
              x.fillRect(i,0,1,c.height-46);
            }
            x.globalAlpha=1; x.fillStyle="#0d1016"; x.fillRect(8,8,106,44);
            x.fillStyle="#fff"; x.font="700 28px sans-serif"; x.fillText("予測",61,39);
            x.restore();
          }
        }
        if (s.hits.length === drawn) return;
        x.fillStyle = rgb; const H = c.height - 46;
        for (let i = drawn; i < s.hits.length; i++) { const px = c.width / 2 + s.hits[i] * mm * PX; if (px < 0 || px > c.width) continue; x.globalAlpha = 0.85; x.beginPath(); x.arc(px, ((i * 7919 + 13) % 997) / 997 * (H - 16) + 8, 3.1, 0, TAU); x.fill(); }
        x.globalAlpha = 1; drawn = s.hits.length; tex.needsUpdate = true;
      }
      // 波：在狹縫與光屏之間的水平面上，用著色器即時疊兩個圓形波
      const U = { t: { value: 0 }, k: { value: 1 }, d: { value: 1 }, D: { value: 20 }, env: { value: 0.1 }, mode: { value: 0 }, col: { value: new T.Color(0x66ff88) }, amp: { value: 1 } };
      const wave = new T.Mesh(new T.PlaneGeometry(1, 1), new T.ShaderMaterial({
        uniforms: U, transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.NormalBlending,
        vertexShader: "varying vec2 p; uniform float D; void main(){ p = vec2((uv.x) * D, (uv.y - 0.5) * 28.0); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
        fragmentShader: "varying vec2 p; uniform float t,k,d,D,env,mode,amp; uniform vec3 col;" +
          "float sinc2(float b){ return abs(b) < 1e-3 ? 1.0 : pow(sin(b) / b, 2.0); }" +
          "void main(){ float r1 = length(p - vec2(0.0, d * 0.5)), r2 = length(p - vec2(0.0, -d * 0.5));" +
          " float e = sqrt(sinc2(env * p.y * D / max(p.x, 0.4)));" +
          " float w1 = cos(k * r1 - t), w2 = cos(k * r2 - t), w;" +
          " if (mode > 1.5) w = cos(k * length(p) - t); else if (mode > 0.5) w = max(w1, w2); else w = 0.5 * (w1 + w2);" +
          " float a = smoothstep(0.0, 0.9, w) * (0.25 + 0.75 * e) * amp;" +
          " a *= smoothstep(0.0, 1.0, p.x) * smoothstep(14.0, 11.5, abs(p.y)); a *= smoothstep(p.x * 1.25 + 1.8, p.x * 0.95 + 0.8, abs(p.y));" +
          " float edge = smoothstep(0.0, 0.25, p.x) * smoothstep(14.0, 13.7, abs(p.y));" +
          " gl_FragColor = vec4(mix(vec3(0.012, 0.02, 0.04), col, a), edge * (0.8 + 0.2 * a));\n#include <colorspace_fragment>\n }"
      })); wave.rotation.x = -Math.PI / 2; wave.userData.shadow = false; wave.userData.free = true; wave.renderOrder = 3; world.add(wave);
      const beam = cyl(0.34, 1, new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.5, depthWrite: false, toneMapped: false }), 16); beam.rotation.z = Math.PI / 2; beam.userData.shadow = false; beam.userData.free = true; beam.scale.y = XS + 19.8; beam.position.set((XS - 19.8) / 2, Y, 0); world.add(beam);
      const NP = 320, ph = new T.InstancedMesh(new T.SphereGeometry(0.34, 12, 8), new T.MeshBasicMaterial({ toneMapped: false }), NP); ph.frustumCulled = false; ph.userData.shadow = false; ph.userData.free = true; ph.renderOrder = 5; world.add(ph);
      const halo = Array.from({ length: 6 }, () => { const g = P.glow(0xffffff, 2.6, 0.9); g.renderOrder = 5; world.add(g); return g; });
      const tD = label("", V(0, 0, 0), { cls: "is-warn is-text", dy: 20 }), tE = label("検出器：光子がどちらのスリットを通ったか調べる", V(XS, Y + 7, 0), { cls: "is-red is-text" }), bl = P.link(0.12, M.flat(0xffc34d)), bt = [0, 1].map(() => P.link(0.12, M.flat(0xffc34d))); world.add(bl, ...bt);
      const tSlitD = label("", V(XS, Y + 4.4, 2), { cls: "is-text", axis: [1, (v, s, [x, y, z], start) => [x, y, z + 14 * (v - start)]] });
      const tSlitA = label("", V(XS, Y - 5, -2), { cls: "is-text", dy: 16, axis: [2, (v, s, [x, y, z], start) => [x, y, z + 45 * (v - start)]] });
      const tRate = label("", V(-21.5, Y - 2.4, 0), { cls: "is-text", dy: 16, axis: [5, (v, s, [x, y, z], start) => [x + (v - start) * 0.025, y, z]] });
      part("レーザー", V(-25, Y + 2.4, 0),{axis:[0,(v,s,[x,y,z],start)=>[x,y+(v-start)*.034,z]]}); part("スリットの板（すき間は拡大）", V(XS, Y + 6.2, 0)); label("スクリーンとミリ目盛り", scr, {cls:"is-text",axis:[3,(v,s,[x,y,z])=>[dsX(v),y,z]]}).at.userData.tag = V(0, SH / 2 + 1, 0); part("光学台", V(8, RY, 3), { dy: 22 });
      const m4 = new T.Matrix4(), a = V(0, 0, 0), b = V(0, 0, 0), col = new T.Color(); let last = 0, tt = 0;
      return {
        tick(now) { if (last) tt += Math.min(0.05, now - last) * (this.on ? 5.5 : 0); last = now; U.t.value = tt; return false; },
        on: false,
        update(s, dt) {
          this.on = dt > 0; tt += dt * 5.5; U.t.value = tt;
          const xs = dsX(s.L), D = xs - XS, single = s.mode === "single", dv = 1.7 + s.d * 7.6, wv = 0.25 + s.a * 4; col.set(s.rgb);
          scr.position.x = xs; dots(s);
          slits.forEach((q, i) => { q.visible = !single || i === 0; q.position.z = single ? 0 : (i ? 1 : -1) * dv / 2; q.scale.z = wv; q.material.color.copy(col); });
          const gap = single ? 0 : dv - wv, edge = (single ? wv : dv + wv) / 2, w = 5.5 - edge; strips[0].scale.z = strips[1].scale.z = w; strips[0].position.z = -(edge + w / 2); strips[1].position.z = edge + w / 2; strips[2].visible = !single; strips[2].scale.z = Math.max(0.02, gap); strips[2].position.z = 0;
          eyes.forEach((q, i) => { q.visible = s.detect && !single; q.position.set(-1.2, 3.6, (i ? 1 : -1) * (dv / 2 + 0.4)); }); tE.show(s.detect && !single);
          tSlitD.show(!single).move(V(XS, Y + 4.4, dv / 2)).set("d = " + fmt(s.d, 2) + " mm");
          tSlitA.move(V(XS, Y - 5, single ? 0 : -dv / 2)).set("a = " + fmt(s.a, 2) + " mm");
          tRate.set(fmt(s.rate, 0) + " " + "個/s");
          // 條紋間距 dz（畫面上的公分）＝ λ′D / d′ → 反推畫面上的波長 λ′
          const dz = s.dx * mm, lv = dz * dv / D; U.k.value = TAU / Math.max(0.28, lv); U.d.value = dv; U.D.value = D; U.env.value = Math.PI * s.a * 1e-3 / (s.lam * 1e-9 * s.L) * 1e-3 / mm; U.mode.value = single ? 2 : s.mode === "sum" || s.detect ? 1 : 0; U.col.value.copy(col); wave.scale.set(D, 28, 1); wave.position.set(XS + D / 2, Y, 0);
          U.amp.value = 0.95; beam.material.color.copy(col); beam.material.opacity = 0.12 + Math.min(0.6, s.rate / 400); lglow.material.color.copy(col); ph.material.color.copy(col);
          let n = 0; s.flying.forEach(q => { if (n >= NP) return; const X = -19.6 + q.progress * (xs + 19.6), z = X > XS ? q.y * mm * (X - XS) / D : 0; if (Math.abs(z) > 14) return; ph.setMatrixAt(n, m4.makeTranslation(X, Y + 0.25, z)); if (n < halo.length) { halo[n].position.set(X, Y + 0.25, z); halo[n].material.color.copy(col); halo[n].visible = true; } n++; }); ph.count = n; ph.instanceMatrix.needsUpdate = true; for (let i = n; i < halo.length; i++) halo[i].visible = false;
          const show = !single && !s.detect && s.mode === "double" && dz < 26; tD.show(show); bl.visible = show; bt.forEach(q => { q.visible = show; });
          if (show) { const yb = Y - SH / 2 + 2.3, X = xs - 0.5; bl.set(a.set(X, yb, 0), b.set(X, yb, dz)); bt.forEach((q, i) => q.set(a.set(X, yb - 0.6, i * dz), b.set(X, yb + 0.6, i * dz))); tD.move(V(X, yb, dz / 2)).set("Δy = " + fmt(s.dx, 2) + " mm"); }
        },
        hero: s => s.mode==="double"&&!s.detect ? { label: "しまの間隔 Δy", value: s.dx, unit: "mm" } : { label: "スクリーン", value: "しまがない" },
        caption: s => s.mode === "single" ? "スリットが 1 つだけだと、波は広がるだけで重なる相手がありません。だから細いしまはできません。"
          : s.detect ? "光子がどちらのスリットを通ったかを調べると、しまは消え、それぞれのスリットで広がった光だけが残ります。"
            : s.mode === "sum" ? "これは単スリット 2 本分の結果をそのまま足したもので、干渉はありません。二重スリットと比べると、明暗のしまがなくなっています。"
              : s.hits.length < 60 ? "光子が 1 個ずつ届きます。はじめの数十個はまったくばらばらに見えます。「500 個を一度に」を押して、もう一度見てください。"
                : "1 個ずつの届く場所は予想できませんが、たまっていくとしまもようになります。明るいしまの位置は、2 つの波の山と山が重なる所です。"
      };
    }
  });

  /* ================= 馬呂斯定律 =================
   * 平面圖把偏振方向畫在紙面上；立體版的振動真的在垂直於光線的平面裡，
   * 轉檢偏器時看得到「投影」：穿過去的只剩 E₁cosθ 那一段。 */
  scene("malus-law", {
    question: "2 枚の偏光板をたがいに垂直にするとまっ暗です。間にななめの偏光板をもう 1 枚入れると、もっと暗くなりますか？",
    answer: "いいえ、逆に明るくなります。光はななめの偏光板で振動の向きが変わり、最後の偏光板に垂直ではなくなるので、一部が通りぬけます。",
    radius: 32,
    views: [
      { id: "main", label: "全体", az: -30, el: 15, r: 90, at: [0, 10.5, 0] },
      { id: "axis", label: "光に向かって見る", say: "光に向かって見ると、2 枚の偏光板が前後に重なります。オレンジの線が透過軸で、2 本の角度が開くほど通る光は少なくなります。", az: 82, el: 4, r: 40, at: [4, 13.4, 0] },
      { id: "proj", label: "検光子", say: "検光子を正面から見ます。まっすぐな E₁ のうち、透過軸にそった成分 E₁cosθ だけが通ります。", az: -56, el: 10, r: 32, at: [7, 13.6, 0] },
      { id: "side", label: "正面から", az: 0, el: 3, r: 92, at: [0, 11, 0] }
    ],
    build(k) {
      const { P, M, V, world, label, part } = k, { at, grp, box, cyl } = P, Y = 14, X1 = -10, X2 = 7, XS = 24, R = 5;
      const rail = P.rail(62, { v0: 0, v1: 62, step: 1, major: 10 }); world.add(rail); const RY = rail.y;
      const lamp = new T.Group(), lb = P.rider(Y - RY - 3); lb.position.y = RY - Y; const hood = cyl(2.2, 3.6, M.dark(), 40, 2.8); hood.rotation.z = -Math.PI / 2; hood.position.x = 4.4; lamp.add(lb, box(6.4, 6.4, 6.4, M.enamel(), 0.7), hood); for (let i = 0; i < 4; i++) lamp.add(at(box(0.3, 0.3, 4.2, M.dark(), 0), -1.8 + i * 1.2, 3.3, 0)); lamp.position.set(-26, Y, 0); world.add(lamp);
      const lg = at(P.glow(0xfff0c4, 9, 0.8), -19.6, Y, 0); world.add(lg);
      // 偏振片：刻度環固定、內圈會轉；鏡片上的細線是透射軸方向
      const pol = (x0, col, knob) => {
        const g = new T.Group(), rd = P.rider(Y - RY - R - 1.6, { color: col }); rd.position.y = RY - Y;
        const scale = P.face(2 * R + 4.4, 2 * R + 4.4, (x, W) => { const c = W / 2; x.beginPath(); x.arc(c, c, c * 0.99, 0, TAU); x.arc(c, c, c * 0.76, 0, TAU, true); x.fillStyle = "#efe9d8"; x.fill(); x.fillStyle = x.strokeStyle = "#2a2d31"; x.textAlign = "center"; x.textBaseline = "middle"; x.font = "700 " + W * 0.05 + "px sans-serif"; for (let a = 0; a < 360; a += 5) { const q = (a - 90) * DEG, big = a % 30 === 0; x.lineWidth = big ? 4 : 2; x.beginPath(); x.moveTo(c + Math.cos(q) * c * 0.98, c + Math.sin(q) * c * 0.98); x.lineTo(c + Math.cos(q) * c * (big ? 0.92 : 0.95), c + Math.sin(q) * c * (big ? 0.92 : 0.95)); x.stroke(); if (big) { const v = a > 180 ? 360 - a : a; x.fillText(v, c + Math.cos(q) * c * 0.85, c + Math.sin(q) * c * 0.85); } } }, { alpha: true, px: 40, init: "d" });
        scale.rotation.y = -Math.PI / 2; scale.position.x = -0.62; const sb = scale.clone(); sb.rotation.y = Math.PI / 2; sb.position.x = 0.62; const hold = P.annulus(R + 0.2, R + 2.2, 1.2, M.black(), 80); hold.rotation.z = Math.PI / 2; g.add(rd, hold, scale, sb);
        const inner = new T.Group(), film = cyl(R, 0.12, new T.MeshPhysicalMaterial({ color: 0x46525e, transparent: true, opacity: 0.46, roughness: 0.15, clearcoat: 1, side: T.DoubleSide, depthWrite: false }), 72); film.rotation.z = Math.PI / 2; film.renderOrder = 5; film.userData.shadow = false; const rim = P.annulus(R - 0.1, R + 0.5, 1.7, knob ? M.brass() : M.alu(), 80); rim.rotation.z = Math.PI / 2; inner.add(film, rim);
        for (let i = -6; i <= 6; i++) { const z = i * 0.72, h = Math.sqrt(R * R - z * z) * 2 - 0.4; const l = box(0.05, h, 0.05, M.flat(0xdfe8f0, 0.55), 0); l.position.z = z; l.userData.shadow = false; l.renderOrder = 6; inner.add(l); }
        const ax = box(0.1, 2 * R + 2.6, 0.16, M.flat(0xff7a1a), 0); ax.userData.shadow = false; ax.renderOrder = 6; inner.add(ax); if (knob) { const kn = cyl(0.55, 1.6, M.red(), 20); kn.rotation.z = Math.PI / 2; kn.position.y = R + 1.3; inner.add(kn); }
        g.add(inner); g.position.set(x0, Y, 0); world.add(g); g.inner = inner; return g;
      };
      pol(X1, M.green(), false); const A = pol(X2, M.blue(), true);
      const det = new T.Group(), dr = P.rider(Y - RY - 3.2, { color: M.red() }); dr.position.y = RY - Y; const can = cyl(3.2, 4.2, M.dark(), 44); can.rotation.z = Math.PI / 2; const win = new T.Mesh(new T.CircleGeometry(2.5, 48), new T.MeshBasicMaterial({ color: 0x2a2618, toneMapped: false })); win.rotation.y = -Math.PI / 2; win.position.x = -2.14; win.userData.shadow = false; const wr = P.annulus(2.5, 3.1, 0.5, M.brass(), 60); wr.rotation.z = Math.PI / 2; wr.position.x = -2.05; det.add(dr, can, win, wr); det.position.set(XS, Y, 0); world.add(det); const dg = at(P.glow(0xffe08a, 8, 0), XS - 2.6, Y, 0); world.add(dg);
      const cnt = P.counter({ w: 11.5, h: 5.6, d: 6.6, name: "光度計　通りぬける光の強さ I", color: "#ffd27a", init: "0" }); cnt.position.set(17, 0, 11.5); cnt.rotation.y = -0.12; const wire = P.cable(V(18, 3.6, 8), V(XS + 1.6, Y - 1, 0.6), 0x2b2f36, { r: 0.18, da: V(0, 0, -1), db: V(0.6, -0.2, 0), out: 2.6 }); world.add(cnt, wire);
      // 光束與電場向量
      const seg = () => { const b = cyl(1.7, 1, new T.MeshBasicMaterial({ color: 0xffe9a8, transparent: true, opacity: 0.3, depthWrite: false, toneMapped: false, side: T.DoubleSide }), 36, null, true); b.rotation.z = Math.PI / 2; b.userData.shadow = false; b.userData.free = true; b.renderOrder = 2; world.add(b); b.set = (x0, x1, o) => { b.position.set((x0 + x1) / 2, Y, 0); b.scale.y = x1 - x0; b.material.opacity = o; b.visible = o > 0.005; }; return b; };
      const b0 = seg(), b1 = seg(), b2 = seg(), w0 = P.fieldWave(0xe0661a, 56, 0.07), w1 = P.fieldWave(0xe0661a, 70, 0.07), w2 = P.fieldWave(0xe0661a, 70, 0.07); world.add(w0, w1, w2);
      const e1 = P.arrow(0xe0661a, 0.17), e2 = P.arrow(0x1f9a5e, 0.2), drop = P.dash(9, 0.06, M.flat(0x1f9a5e, 0.9)); world.add(e1, e2, drop); [e1, e2].forEach(g => g.traverse(o => { o.renderOrder = 8; }));
      const t1 = label("E₁", e1.tip, { cls: "is-vec" }), t2 = label("E₁cosθ", e2.tip, { cls: "is-vec is-green", side: 1 }), tI0 = label("", V(-26, Y + 4.4, 0), { cls: "is-warn is-text", axis: [1, (v, s, [x, y, z], start) => [x, y + (v - start) * 0.1, z]] }); label("透過軸を θ 回した", A.inner, { cls: "is-warn is-text",axis:[0,(v,s,[x])=>[x,Y+(R+2.4)*Math.cos(v*DEG),(R+2.4)*Math.sin(v*DEG)],30] }).at.userData.tag = V(0, 0, 0); label("縦の振動だけが残る", V((X1 + X2) / 2, Y + 7.6, 0), { cls: "is-text" }); label("偏光していない光", V((-19.6 + X1) / 2, Y + 7.6, 0), { cls: "is-text" });
      part("光源", V(-26, Y + 4, 0)); part("偏光子", V(X1, Y - 7.6, 0), { dy: 16 }); part("検光子（回せる）", V(X2, Y - 7.6, 0), { dy: 16 }); part("光度計の受光部", V(XS, Y + 3.6, 0));
      const QS = [0, Math.PI / 3, -Math.PI / 6, -Math.PI / 3, Math.PI / 6, Math.PI / 2.4, -Math.PI / 2.4], a = V(0, 0, 0), b = V(0, 0, 0), kw = TAU / 5.2;
      return {
        // 迎著光看的時候，光度計會擋在前面，先拿開
        view(id) { [det, wire, cnt].forEach(o => { o.visible = id !== "axis"; }); },
        update(s) {
          const th = s.a * DEG, i0 = s.b / 100, E1 = 4.3 * Math.sqrt(i0), E2 = E1 * PL.cosd(s.a), ph = kw * 9 * s.t;
          tI0.set("I₀ = " + fmt(s.b, 0));
          A.inner.rotation.x = th; A.inner.userData.tag.set(0, Math.cos(th) * (R + 2.4), Math.sin(th) * (R + 2.4));
          b0.set(-19.6, X1, 0.16 + 0.3 * i0); b1.set(X1, X2, 0.05 + 0.26 * i0); b2.set(X2, XS - 2.2, 0.32 * s.v / 100);
          w0.set(-19, X1 - 1, Y, E1 * 1.1, x => { const n = Math.floor((x - 9 * s.t) / 4.2); return QS[((n * 5) % 7 + 7) % 7]; }, kw, ph, false); w1.set(X1 + 1, X2 - 1, Y, E1, () => 0, kw, ph); w2.set(X2 + 1, XS - 2.4, Y, Math.abs(E2), () => th, kw, ph);
          // 檢偏器正面：E₁ 投影到透射軸
          const x = X2 - 1.1; e1.set(a.set(x, Y, 0), b.set(x, Y + E1, 0)); e2.set(a.set(x, Y, 0), b.set(x, Y + Math.cos(th) * E2, Math.sin(th) * E2)); drop.set(a.set(x, Y + E1, 0), b.set(x, Y + Math.cos(th) * E2, Math.sin(th) * E2)); drop.visible = th > 0.05; t1.show(e1.visible); t2.show(e2.visible && th > 0.05);
          win.material.color.setRGB(0.12 + 0.88 * s.v / 100, 0.1 + 0.76 * s.v / 100, 0.06 + 0.4 * s.v / 100); dg.material.opacity = 0.9 * s.v / 100; cnt.set(fmt(s.v, 3));
        },
        hero: s => ({ label: "通りぬける光の強さ I", value: s.v, unit: "", digits: 3 }),
        caption: s => s.a === 90 ? "90° まで回すと、E₁ の透過軸方向の成分は 0 になり、光はすべてさえぎられます。"
          : s.a === 0 ? "2 枚の向きが同じだと E₁ はすべて通り、光はまったく減りません。"
            : "検光子は透過軸にそった成分 E₁cosθ だけを通します。光の強さは振幅の 2 乗に比例するので、I₀cos²θ になります。"
      };
    }
  });

  /* ================= 電磁波的偏振：微波與金屬柵網 ================= */
  scene("em-polarization", {
    question: "針金が電場と平行なとき、マイクロ波は通れますか？",
    answer: "通れません。電場が針金の中の電子を往復させ、エネルギーがさえぎられます。針金と電場が垂直のときに通ります。",
    radius: 32,
    views: [
      { id: "main", label: "全体", az: -28, el: 16, r: 90, at: [0, 10.5, 0] },
      { id: "eb", label: "電場と磁場", say: "オレンジが電場、青が磁場です。2 つはたがいに垂直で、どちらも進む向きに垂直です。しかも同時に大きくなり、同時に小さくなります。", az: -36, el: 20, r: 42, at: [-9.5, 13.6, 0] },
      { id: "grid", label: "金属の格子", say: "針金の向きとオレンジの透過軸は 90° ずれています。いちばん逆に覚えやすい所です。", az: -66, el: 9, r: 36, at: [0, 13.6, 0] },
      { id: "side", label: "正面から", az: 0, el: 3, r: 92, at: [0, 11, 0] }
    ],
    build(k) {
      const { P, M, V, world, label, part } = k, { at, grp, box, cyl } = P, Y = 14, R = 6.4, XT = -25, XR = 25;
      const horn = (x, d, col) => {
        const g = new T.Group(), h = new T.Mesh(new T.CylinderGeometry(4.6, 1.5, 6.5, 4, 1, true), new T.MeshStandardMaterial({ color: 0xcfd4da, metalness: 0.9, roughness: 0.3, side: T.DoubleSide })); h.rotation.y = Math.PI / 4; const hh = grp(h); hh.rotation.z = -d * Math.PI / 2; hh.position.x = d * 4.6;
        g.add(hh, box(4.4, 4.2, 4.2, col, 0.5), at(cyl(0.5, Y - 3, M.steel(), 20), 0, -(Y - 3) / 2 - 1.6, 0)); g.position.set(x, Y, 0); world.add(g, at(cyl(3.8, 0.9, M.dark(), 48), x, 0.45, 0)); return g;
      };
      horn(XT, 1, M.blue()); const receiver = horn(XR, -1, M.green());
      // 柵網：轉環上拉一排平行鐵絲；透射軸和鐵絲垂直
      const st = grp(at(cyl(0.5, Y - R - 1.4, M.steel(), 20), 0, (Y - R - 1.4) / 2, 0), at(cyl(4, 0.9, M.dark(), 48), 0, 0.45, 0)); world.add(st);
      const base = P.annulus(R + 0.7, R + 1.7, 1.6, M.black(), 90); base.rotation.z = Math.PI / 2; base.position.y = Y; world.add(base);
      const g = new T.Group(), rim = P.annulus(R, R + 0.8, 1, M.brass(), 90); rim.rotation.z = Math.PI / 2; g.add(rim); for (let i = -8; i <= 8; i++) { const y = i * 0.76, h = Math.sqrt(R * R - y * y) * 2; const w = cyl(0.11, h, M.steel(), 10); w.rotation.x = Math.PI / 2; w.position.y = y; g.add(w); } const ax = box(0.12, 2 * R + 4, 0.2, M.flat(0xff7a1a), 0); ax.userData.shadow = false; g.add(ax); const kn = cyl(0.6, 1.8, M.red(), 20); kn.rotation.z = Math.PI / 2; kn.position.y = R + 1.4; g.add(kn); g.position.set(0, Y, 0); world.add(g);
      const m = P.meter({ w: 10, h: 9.4, d: 4.4, max: 10, unit: "E", labels: 5 }); m.position.set(17.5, 0, 11); m.rotation.y = -0.14; world.add(m);
      const socket = red => {
        const post = P.post(red); post.rotation.x = Math.PI / 2; post.scale.setScalar(0.72);
        receiver.add(at(post, red ? 1 : -1, -0.8, 2.1)); return post.localToWorld(V(0, 1.28, 0));
      };
      world.add(P.tube([m.localToWorld(m.red.clone()), V(20.5, 0.99, 16), V(23, 0.49, 15.8), V(25.6, 0.72, 11),
        V(26, 2.6, 7.2), V(26, 7, 5.3), V(26, 12.2, 4), socket(true)], 0.17, M.tint(0xb3382e, 0.55), 64),
        P.tube([m.localToWorld(m.blk.clone()), V(14, 0.95, 16), V(17, 0.47, 18.4), V(23, 0.49, 18.1), V(28, 0.9, 13),
          V(28.5, 4, 8), V(24, 8.8, 5.9), V(24, 12.6, 4.5), socket(false)], 0.17, M.tint(0x2b2f36, 0.55), 64));
      const E1 = P.fieldWave(0xe0661a, 64, 0.075), B1 = P.fieldWave(0x2f78d6, 64, 0.055), E2 = P.fieldWave(0xe0661a, 64, 0.075), B2 = P.fieldWave(0x2f78d6, 64, 0.055); world.add(E1, B1, E2, B2);
      const go = P.arrow(0x7a8590, 0.2); go.set(V(-19, Y - 8, 0), V(-9, Y - 8, 0)); world.add(go); label("波の進む向き", V(-14, Y - 8, 0), { cls: "is-text", dy: 16 });
      const tE = label("電場 E", V(-15, Y + 5, 0), { cls: "is-warn is-text",axis:[1,v=>[-15,Y+1.2+.36*v,0]] }), tB = label("磁場 B", V(-12, Y, 4.6), { cls: "is-blue is-text" }); label("透過軸", g, { cls: "is-text",axis:[0,(v,s,[x])=>[x,Y+(R+3)*Math.cos(v*DEG),(R+3)*Math.sin(v*DEG)],30] }); g.userData.tag = V(0, 0, 0);
      part("送信ホーン", V(XT, Y + 5, 0)); part("受信ホーン", V(XR, Y + 5, 0)); part("金属の格子", V(0, Y - R - 1.4, 0), { dy: 20 }); part("電界強度計", V(17.5, 10, 11));
      const kw = TAU / 7.4;
      return {
        update(s) {
          const th = s.a * DEG, A = 0.6 + s.b * 0.36, Ao = A * (s.v / s.b), ph = s.t * 7;
          g.rotation.x = th; g.userData.tag.set(0, Math.cos(th) * (R + 3), Math.sin(th) * (R + 3));
          // 電場、磁場與前進方向三個互相垂直，而且同時到最大
          E1.set(XT + 8, -1.2, Y, A, () => 0, kw, ph); B1.set(XT + 8, -1.2, Y, A * 0.8, () => Math.PI / 2, kw, ph); E2.set(1.2, XR - 8, Y, Ao, () => th, kw, ph); B2.set(1.2, XR - 8, Y, Ao * 0.8, () => th + Math.PI / 2, kw, ph);
          tE.move(V(-15, Y + A + 0.6, 0)); tB.move(V(-11, Y, A * 0.8 + 0.8)); m.set(s.v / 10);
        },
        hero: s => ({ label: "通りぬける振幅 E", value: s.v, unit: "" }),
        caption: s => s.a === 90 ? "金属線が入射電場と平行です。理想的な格子では透過波の振幅も強度もゼロになります。"
          : s.a === 0 ? "金属線が入射電場に垂直なので、理想的な格子ではマイクロ波がすべて通過します。"
            : "通れるのは針金に垂直な電場の成分だけです。向きによってさえぎられるのは、電磁波が横波である証拠です。"
      };
    }
  });
})();
