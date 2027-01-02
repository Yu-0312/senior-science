/* lab3d/scenes-mech.js — 力學、天體與熱學的立體場景 */
(function () {
  "use strict";
  const PL = window.PhysicsLab;
  if (!PL || !PL.lab3d) return;
  const T = window.THREE, TAU = Math.PI * 2, DEG = Math.PI / 180, scene = PL.lab3d.scene, fmt = PL.fmt;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  /* ================= 單擺 =================
   * 鐵架、量角器、光電閘。1 m 的擺長在台上縮成 8 cm，比例固定，拉滑桿看得到擺錘真的往下移。 */
  const PEN = { y: 38, k: 8 };
  scene("pendulum", {
    question: "振り子の長さを 4 倍にすると、周期は何倍になりますか？",
    answer: "2 倍です。周期は振り子の長さの平方根に比例し、√4 は 2 です。",
    radius: 25,
    views: [
      { id: "main", label: "全体", az: 30, el: 11, r: 90, at: [0, 19.5, 0] },
      { id: "front", label: "正面から", say: "正面から左右の折り返し点を見つけます。振れの端と最下点の近くで、同じ距離を進む時間を比べます。", az: 0, el: 2, r: 88, at: [0, 20.5, 0] },
      { id: "side", label: "横から", say: "横から見ると、おもりはずっと同じ面の中で往復しています。斜めに押して円を描きはじめると、もう単振り子ではありません。", az: 86, el: 4, r: 82, at: [0, 20.5, 0] },
      { id: "gate", label: "フォトゲート", say: "おもりの中心が最下点を通るたびに光ゲートが点灯します。連続する2回の点灯で、おもりの進む向きは同じですか？", az: 32, el: 15, r: s=>clamp(17+(s.L||2)*9.5,19,48), at: s => [0, PEN.y - (s.L || 2) * PEN.k + 1, 0] }
    ],
    build(k) {
      const { P, M, V, world, label, part } = k, { at, grp, box, cyl, ball } = P, PY = PEN.y;
      const st = P.stand(PY + 3, { w: 15, d: 11, bx: 1.5 }); st.position.set(-17, 0, 0); world.add(st);
      const arm = P.clampArm(17, { tip: false }); arm.position.set(-17, PY + 0.9, 0); world.add(arm);
      const chuck = grp(cyl(0.62, 1.6, M.brass(), 24), at(cyl(0.3, 0.7, M.steel(), 18), 0, -1.05, 0)); chuck.position.set(0, PY + 0.75, 0); world.add(chuck);
      // 量角器：每 2° 一格，懸點就是圓心
      const dial = P.face(15.6, 14.4, (x, W, H) => {
        const cx = W / 2, cy = H * 0.055, R = H * 0.9; x.translate(cx, cy);
        x.fillStyle = "#f3efe2"; x.beginPath(); x.moveTo(0, 0); x.arc(0, 0, R, 60 * DEG, 120 * DEG); x.closePath(); x.fill(); x.strokeStyle = "#30353b"; x.lineWidth = 3; x.stroke();
        x.fillStyle = "#30353b"; x.textAlign = "center"; x.textBaseline = "middle"; x.font = "700 " + H * 0.05 + "px sans-serif";
        for (let a = -30; a <= 30; a += 2) {
          const q = (90 - a) * DEG, big = a % 10 === 0, L = big ? 0.1 : 0.05; x.lineWidth = big ? 4 : 2;
          x.beginPath(); x.moveTo(Math.cos(q) * R, Math.sin(q) * R); x.lineTo(Math.cos(q) * R * (1 - L), Math.sin(q) * R * (1 - L)); x.stroke();
          if (big) x.fillText(Math.abs(a) + "°", Math.cos(q) * R * 0.84, Math.sin(q) * R * 0.84);
        }
        x.setTransform(1, 0, 0, 1, 0, 0);
      }, { alpha: true, px: 56, init: "d", rough: 0.55 });
      dial.position.set(0, PY - 14.4 / 2 + 14.4 * 0.055, -1.3); dial.castShadow = false; world.add(dial);
      const cord = P.link(0.075, M.tint(0xe9e2d0, 0.8)), bob = grp(ball(1.55, M.steel(), 40), at(cyl(0.22, 0.6, M.brass(), 14), 0, 1.65, 0)); world.add(cord, bob);
      const ghostM = new T.MeshStandardMaterial({ color: 0xc4cad2, transparent: true, opacity: 0.26, roughness: 0.4, metalness: 0.6, depthWrite: false });
      const gh = [-1, 1].map(() => { const g = ball(1.55, ghostM, 28); g.userData.shadow = false; world.add(g); return g; });
      const gc = [-1, 1].map(() => { const c = P.link(0.04, M.flat(0x8d969f, 0.5)); c.userData.shadow = false; world.add(c); return c; });
      const arc = P.path(48, 0.06, M.flat(0x8d969f, 0.75)); world.add(arc);
      const plumb = P.dash(26, 0.04, M.flat(0x8d969f, 0.8)); world.add(plumb);
      // 光電閘：夾在自己的小支架上，跟著擺長升降
      const gate = new T.Group(), gm = M.tint(0x23292f, 0.5);
      gate.add(at(box(1.5, 0.9, 7.4, gm, 0.2), 0, -3.1, 0), at(box(1.5, 5.2, 0.9, gm, 0.2), 0, -0.9, 3.25), at(box(1.5, 5.2, 0.9, gm, 0.2), 0, -0.9, -3.25));
      const beam = P.link(0.07, new T.MeshBasicMaterial({ color: 0xff4a3a, transparent: true, opacity: 0.55, toneMapped: false })); beam.set(V(0, 0, -2.8), V(0, 0, 2.8)); beam.userData.shadow = false; gate.add(beam);
      const led = P.glow(0x5dff7a, 3.1, 0); led.position.set(0, 1.9, 3.3); gate.add(led); world.add(gate);
      const diode=at(ball(.27,M.flat(0x61ff9f),16),0,1.74,3.3);gate.add(diode);
      const gpole = P.link(0.4, M.steel(), 20), gfoot = at(cyl(3.2, 0.9, M.dark(), 40), 0, 0.45, -5.4); world.add(gpole, gfoot);
      const cnt = P.counter({ w: 11, h: 5.6, d: 6.5, name: "フォトゲートタイマー　周期", color: "#8dffb0", init: "2.84 s" }); cnt.position.set(14.5, 0, 7.5); cnt.rotation.y = -0.16; world.add(cnt);
      world.add(P.cable(V(14.5, 3.6, 4.2), V(0.6, 3.4, -5.2), 0x2b2f36, { r: 0.17, da: V(0, 0, -1), db: V(0, 0, -1), out: 3 }));
      const mg = P.arrow(0xe0483a, 0.17); world.add(mg);
      const tL = label("L", V(0, 0, 0), { cls: "is-text", side: 1,
        axis:[0,(v,s)=>[.62*Math.sin(s.th)*PEN.k*v,PY-.3*.38-.62*Math.cos(s.th)*PEN.k*v,0]] }), tG = label("mg", mg.tip, { cls: "is-text is-red", dy: 18,
        axis:[1,(v,s,[x,y,z],start)=>[x,y-(v-start)*.36,z]] }), tA = label("θ₀", V(0, 0, 0), { cls: "is-text", dy: -22,
        axis:[2,(v,s)=>[PEN.k*s.L*Math.sin(v*DEG),PY-PEN.k*s.L*Math.cos(v*DEG),0]] });
      part("分度器", V(6.2, PY - 10, -1.3)); part("おもり", bob, { dy: -30 }); part("フォトゲート", gate.children[1], { side:-1 }); part("クランプとつるした点", V(0, PY + 1.4, 0)); part("スタンド", V(-17, 26, 0)); part("フォトゲートタイマー", V(14.5, 3.2, 10.8));
      const a = V(0, PY - 0.3, 0), b = V(0, 0, 0), c = V(0, 0, 0), mid = V(0, 0, 0), q = V(0, 0, 0); let key = "";
      return {
        update(s) {
          const R = s.L * PEN.k, pos = (o, th) => o.set(Math.sin(th) * R, PY - Math.cos(th) * R, 0);
          const size = Math.min(1, R / 4);
          pos(b, s.th); bob.position.copy(b); bob.rotation.z = s.th; bob.scale.setScalar(size);
          cord.set(a, c.copy(b).addScaledVector(q.copy(a).sub(b).normalize(), 1.7 * size));
          mg.set(c.copy(b).add(q.set(0, -1.6 * size, 0)), mid.copy(b).add(q.set(0, -1.6 * size - s.g * 0.36, 0)));
          tL.move(mid.copy(a).lerp(b, 0.62).clone()).set("L = " + fmt(s.L, 2) + " m");
          const nk = [s.L, s.th0].join();
          if (nk !== key) {
            key = nk;
            [-1, 1].forEach((d, i) => { pos(c, d * s.th0); gh[i].position.copy(c); gh[i].scale.setScalar(size); gc[i].set(a, c); });
            arc.set(Array.from({ length: 48 }, (_, i) => pos(V(0, 0, 0), s.th0 * (i / 23.5 - 1))));
            plumb.set(a, c.set(0, PY - R + 1.8, 0)); gate.position.y = PY - R; gpole.set(V(0, 0.6, -5.4), V(0, PY - R - 2.4, -5.4)); gate.children[0].position.z = -1; gate.children[0].scale.z = 1.28;
            tA.move(pos(V(0, 0, 0), s.th0)).set("θ₀ = " + fmt(s.th0 / DEG, 0) + "°");
          }
          // Display the centre crossing. A wide bob can keep a narrow
          // light beam occluded for the entire swing at small amplitudes.
          diode.visible=!!s.gatePulse;
          led.material.opacity=diode.visible?1:0;
          beam.material.opacity=diode.visible ? .98 : .38;
          cnt.set(fmt(s.T, 2) + " s"); tG.set("mg · g = " + fmt(s.g, 1) + " m/s²").show(mg.visible);
        },
        hero: s => ({ label: "周期 T", value: s.T, unit: "s" }),
        caption: s => s.g < 2.6 ? "月の上のようです。重力が小さいと、おもりはゆっくりゆれて周期が長くなります。おもりをどんな重さに変えても同じです。"
          : s.L > 3.4 ? "振り子をこれだけ長くしても、周期は少ししか長くなりません。T は √L に比例し、長さが 4 倍でも時間は 2 倍だからです。"
            : "周期は振り子の長さと重力だけで決まります。θ₀ を大きくしてもう一度はなしても、フォトゲートタイマーの示す時間はほとんど同じです。"
      };
    }
  });

  /* ================= 錐動擺 =================
   * 平面圖只能用斜視硬畫；這裡可以從正上方看圓、從側面看受力三角形，
   * 還可以跟著擺錘一起轉——在那個視角裡擺錘不動，三支力箭頭剛好拼成三角形。 */
  const CON = { y: 40, k: 24 };
  scene("conical-pendulum", {
    question: "おもりを 2 倍の重さに変えると、開く角は大きくなりますか？",
    answer: "なりません。張力も重力も 2 倍になりますが、向きは変わりません。開く角は回転の速さと糸の長さだけで決まります。",
    radius: 27,
    views: [
      { id: "main", label: "全体", az: 24, el: 15, r: 104, at: [0, 22.5, 0] },
      { id: "spin", label: "おもりといっしょに回る", say: "おもりといっしょに回ると、おもりは止まって見えます。張力と重力を合わせると、ちょうど水平で軸を向く力になります。", az: 0, el: 3, r: 84, at: [2, 24, 0], follow: s => ({ az: -s.phi / DEG }) },
      { id: "top", label: "上から円を見る", say: "真上から見ると、本当の円に見えます。合力はいつも円の中心を向いています。これが向心力です。", az: 0, el: 87, r: 92, at: [0, 18, 0] }
    ],
    build(k) {
      const { P, M, V, world, label, part } = k, { at, grp, box, cyl, ball } = P, PY = CON.y, K = CON.k;
      const legs = [-1, 1].map(s => { const st = P.stand(PY + 5, { w: 8, d: 14, r: 0.7, base: M.iron() }); st.position.set(s * 27, 0, -4); world.add(st); return st; });
      const beam = at(box(58, 1.5, 2.2, M.alu(), 0.25), 0, PY + 5.2, -4); world.add(beam, at(box(2.6, 1.4, 6.6, M.alu(), 0.2), 0, PY + 5.2, -1.2));
      const motor = grp(at(cyl(2.7, 4.6, M.dark(), 44), 0, 0, 0), at(cyl(2.78, 0.6, M.brass(), 44), 0, 1.4, 0), at(cyl(2.2, 0.5, M.steel(), 40), 0, -2.5, 0)); motor.position.set(0, PY + 3.1, 0); world.add(motor);
      const spin = grp(cyl(0.34, 1.6, M.steel(), 20), at(box(2.4, 0.4, 0.5, M.red(), 0.1), 0.9, 0.5, 0)); spin.position.set(0, PY, 0); world.add(spin);
      const axis = P.dash(30, 0.05, M.flat(0x8d969f, 0.9)); world.add(axis);
      const mk = (hex, bobM) => {
        const cone = new T.Mesh(new T.ConeGeometry(1, 1, 72, 1, true), new T.MeshBasicMaterial({ color: hex, transparent: true, opacity: 0.1, side: T.DoubleSide, depthWrite: false, toneMapped: false })); cone.userData.shadow = false; cone.renderOrder = 2;
        const ring = P.path(90, 0.09, M.flat(hex, 0.95)), cord = P.link(0.09, M.tint(0xe9e2d0, 0.8)), bob = ball(1, bobM, 40);
        world.add(cone, ring, cord, bob);
        return { cone, ring, cord, bob, key: "", show(v) { [cone, ring, cord, bob].forEach(o => { o.visible = v; }); } };
      };
      const A = mk(0x2f78d6, M.steel()), B = mk(0x9a5bd0, M.brass());
      const ar = P.arrow(0x2f78d6, 0.2), ag = P.arrow(0xe0483a, 0.2), af = P.arrow(0x1f9a5e, 0.24), rad = P.dash(14, 0.05, M.flat(0x1f9a5e, 0.8)); world.add(ar, ag, af, rad);
      const ps = P.power({ w: 13, h: 6.4, d: 8.6, chan: [{ name: "回転の速さ", color: "#ffd27a", init: "43 rpm" }] }); ps.position.set(20, 0, 11); ps.rotation.y = -0.18; world.add(ps);
      const wire = P.cable(V(20.6, 7, 7.6), V(27, 43, -4.7), 0x2b2f36, { r: 0.2, out: 1.6, da: V(0, 0, -1), db: V(0, 0, -1), y: 0.3, bow: 0.4 }); world.add(wire);
      const tT = label("T", ar.tip, { cls: "is-vec is-blue", side: 1 }), tG = label("mg", ag.tip, { cls: "is-text is-red", dy: 18,
        axis:[2,(v,s,[x,y,z],start)=>{
          const e=k.stage.camera.matrixWorld.elements;
          if(Math.abs(e[9])>.85){const d=8*(v-start);return [x+e[0]*d,y+e[1]*d,z+e[2]*d];}
          const base=Math.min(9.5,s.l*Math.cos(s.th)*K*.92)*.65;
          return [x,y-base*(Math.sqrt(v)-Math.sqrt(start)),z];
        }] }), tF = label("合力", af.tip, { cls: "is-green", dy: -18 }), tH = label("θ", V(0, PY - 5, 0), { cls: "is-warn", side: -1, dx: -6 }), t2 = label("L₂ = 1.3 L", B.bob, { cls: "is-text", dy: -34 });
      part("モーターと軸", V(0, PY + 5.4, 0)); label("おもり", A.bob, { cls:"is-text",dy:34,axis:[1,(v,s)=>[v*K*Math.sin(s.th)*Math.cos(s.phi),PY-v*K*Math.cos(s.th),v*K*Math.sin(s.th)*Math.sin(s.phi)]] }); part("門形の支え", V(-27, 30, -4)); part("回転の速さの調節器", V(20, 8, 11),{axis:[0,(v,s,[x,y,z],start)=>[x+1.4*(v-start),y,z]]});
      const o = V(0, PY - 0.8, 0), p = V(0, 0, 0), a = V(0, 0, 0), b = V(0, 0, 0), c = V(0, 0, 0);
      function put(S, l, th, ph, br) {
        const r = l * Math.sin(th) * K, h = l * Math.cos(th) * K;
        p.set(r * Math.cos(ph), PY - h, r * Math.sin(ph)); S.bob.position.copy(p); S.bob.scale.setScalar(br); S.cord.set(o, p);
        const ky = [r.toFixed(2), h.toFixed(2)].join();
        if (ky !== S.key) { S.key = ky; const on = r > 0.4; S.cone.visible = on; if (on) { S.cone.scale.set(r, h, r); S.cone.position.set(0, PY - h / 2, 0); } S.ring.set(on ? Array.from({ length: 90 }, (_, i) => V(r * Math.cos(i / 89 * TAU), PY - h, r * Math.sin(i / 89 * TAU))) : []); }
        return { r, h };
      }
      return {
        // 跟著擺錘轉的時候，龍門架會一直從鏡頭前面掃過去，先收起來
        view(id) { legs.concat(beam, wire).forEach(o => { o.visible = id !== "spin"; }); },
        update(s) {
          spin.rotation.y = -s.phi;
          B.show(!!s.two); t2.show(!!s.two); if (s.two) { B.key = ""; put(B, s.two.l, s.two.th, s.phi + Math.PI, 1.5); }
          const br = 0.95 + 1.25 * Math.sqrt(s.m), q = put(A, s.l, s.th, s.phi, br), y = PY - q.h;
          axis.set(o, c.set(0, Math.min(y, PY - 8) - 3, 0));
          // 力箭頭隨質量縮放，三支箭頭同比例，三角形永遠閉合
          const u = Math.min(9.5, q.h * 0.92) * (0.35 + 0.65 * Math.sqrt(s.m));
          ag.set(a.copy(p), b.set(p.x, y - u, p.z));
          ar.set(a.copy(p), b.copy(p).addScaledVector(c.copy(o).sub(p).normalize(), u / Math.cos(s.th)));
          const f = u * Math.tan(s.th); af.visible = false;
          if (f > 0.5 && q.r > 0.5) { af.set(a.copy(p), b.set(p.x * (1 - f / q.r), y, p.z * (1 - f / q.r))); rad.set(a.set(0, y, 0), p); }
          rad.visible = q.r > 0.5; tF.show(af.visible); tG.set("mg · m = " + fmt(s.m, 2) + " kg"); tH.set("θ = " + fmt(s.th / DEG, 1) + "°").show(s.th > 0.03);
          ps.disp[0].set(fmt(s.w * 60 / TAU, 0) + " rpm"); ps.knob[0].set((s.w - 1) / 8);
        },
        hero: s => ({ label: "開く角 θ", value: s.th / DEG, unit: "°", digits: 1 }),
        caption: s => s.th === 0 ? "回り方が遅すぎて糸が開かず、おもりはつるした点の真下で回っているだけです。角速度が √(g/L) をこえると開きはじめます。"
          : s.two ? "2 つの振り子は長さがちがいますが、角速度が同じなので、つるした点から円の中心までの高さ h は同じです。周期は h だけで決まります。"
            : "張力と重力を合わせると、ちょうど水平で円の中心を向く力になります。「おもりといっしょに回る」を押すと、3 本の矢印が止まって見えます。"
      };
    }
  });

  /* ================= 阿特午機 ================= */
  scene("atwood", {
    question: "両側のおもりを 1 kg ずつ増やすと、加速度は大きくなりますか、小さくなりますか？",
    answer: "小さくなります。両側の重さの差は変わらないのに、いっしょに動かす全体の質量が大きくなるからです。",
    radius: 24,
    views: [
      { id: "main", label: "全体", az: 28, el: 12, r: 84, at: [-1, 19, 0] },
      { id: "front", label: "正面から", say: "正面から見ると、一方が下がった分だけ、もう一方が上がります。糸はのびないので、両側の加速度の大きさは必ず同じです。", az: 0, el: 2, r: 78, at: [0, 19.5, 0] },
      { id: "wheel", label: "滑車", say: "糸は滑車で向きを変えるだけです。滑車が軽くて摩擦がなければ、両側の張力は同じ大きさです。", az: 34, el: 14, r: 34, at: [0, 33.5, 0] }
    ],
    build(k) {
      const { P, M, V, world, label, part } = k, { at, grp, box, cyl, lathe } = P, PY = 34, R = 3.4;
      const st = P.stand(PY + 3.5, { w: 17, d: 12, bx: 3 }); st.position.set(-16, 0, -4); world.add(st);
      const arm = P.clampArm(16, { tip: false }); arm.position.set(-16, PY, -4); world.add(arm);
      world.add(at(box(2.4, 2.4, 2.4, M.blue(), 0.3), 0, PY, -4)); const axle = P.rod(V(0, PY, -3), V(0, PY, 1.5), 0.36, M.steel()); world.add(axle);
      // 滑輪：有溝槽與輪輻
      const wheel = new T.Group(), rim = lathe([[R - 0.75, -0.75], [R + 0.5, -0.75], [R + 0.5, -0.5], [R, 0], [R + 0.5, 0.5], [R + 0.5, 0.75], [R - 0.75, 0.75], [R - 0.75, -0.75]], M.alu(), 80); rim.rotation.x = Math.PI / 2; wheel.add(rim);
      for (let i = 0; i < 6; i++) { const s = box(R * 0.86, 0.5, 0.5, M.alu(), 0.1); s.position.set(Math.cos(i * TAU / 6) * R * 0.44, Math.sin(i * TAU / 6) * R * 0.44, 0); s.rotation.z = i * TAU / 6; wheel.add(s); }
      const hub = cyl(0.9, 1.7, M.brass(), 28); hub.rotation.x = Math.PI / 2; const mark = at(cyl(0.24, 0.2, M.red(), 14), 0, R + 0.1, 0.72); mark.rotation.x = Math.PI / 2; wheel.add(hub, mark); wheel.position.set(0, PY, 0); world.add(wheel);
      // 槽碼：0.5 kg 一片，加質量就是多疊幾片
      const mk = sx => {
        const g = new T.Group(), discs = [], slotM = M.tint(0x4a3517, 0.7);
        g.add(at(cyl(0.13, 9, M.steel(), 12), 0, -4.5, 0), at(P.torus(0.42, 0.11, M.steel(), 24), 0, 0.35, 0));
        for (let i = 0; i < 16; i++) { const d = grp(cyl(2.7, 0.4, M.brass(), 44), at(box(2.7, 0.42, 0.5, slotM, 0), 1.36, 0, 0)); d.rotation.y = i % 2 ? 0.5 : 2.4; d.position.y = -8.8 + i * 0.43; g.add(d); discs.push(d); }
        g.position.x = sx * R; world.add(g);
        const cord = P.link(0.075, M.tint(0xe9e2d0, 0.8)); world.add(cord);
        const up = P.arrow(0x2f78d6, 0.18), dn = P.arrow(0xe0483a, 0.18); world.add(up, dn);
        return { g, discs, cord, up, dn, sx, t: label("", V(0, 0, 0), { cls: "is-text", side: sx,
          axis:[sx<0?0:1,(v,s,[x,y,z],start)=>[x,y+.86*(v-start),z]] }), tu: label("T", up.tip, { cls: "is-vec is-blue", side: sx, dy: -4 }), td: label("mg", dn.tip, { cls: "is-vec is-red", dy: 14 }) };
      };
      const A = mk(-1), B = mk(1), over = P.torus(R + 0.02, 0.075, M.tint(0xe9e2d0, 0.8), 40, Math.PI); over.position.set(0, PY, 0); world.add(over);
      const ru = P.scaleFace(34, 2.2, 0, 100, 2, 10, { fs: 0.4 }), rb = grp(box(35, 2.6, 0.5, M.wood(), 0.1), at(ru, 0, 0, 0.27)); rb.rotation.z = Math.PI / 2; rb.position.set(12.5, 18, -3.4); world.add(rb, at(box(5, 1, 5, M.dark(), 0.3), 12.5, 0.5, -3.4));
      part("滑車（質量はとても小さい）", V(0, PY + 4.2, 0)); part("糸", V(R, PY - 5, 0), { dx: 44, dy: 0 }); part("おもり m₁", A.g, { dy: 30 }); part("おもり m₂", B.g, { dy: 30 }); part("ものさし", V(12.5, 33, -3.4)); part("スタンド", V(-16, 24, -4));
      const a = V(0, 0, 0), b = V(0, 0, 0);
      return {
        update(s) {
          const dy = s.u * 7.4;
          wheel.rotation.z = dy / R;
          [[A, s.m1, 20.2 - dy], [B, s.m2, 20.2 + dy]].forEach(([S, m, y]) => {
            const n = Math.round(m * 2), top = -8.8 + (n - 1) * 0.43;
            S.g.position.y = y; S.discs.forEach((d, i) => { d.visible = i < n; });
            S.cord.set(a.set(S.sx * R, y + 0.7, 0), b.set(S.sx * R, PY, 0));
            const ox = S.sx * 0.9;
            S.up.set(a.set(S.sx * R + ox, y - 1, 1.2), b.set(S.sx * R + ox, y - 1 + s.T * 0.135, 1.2));
            S.dn.set(a.set(S.sx * R, y - 9.1, 0), b.set(S.sx * R, y - 9.1 - m * 9.8 * 0.1, 0));
            S.t.move(V(S.sx * (R + 2.7), y + top + 1, 0)).set(fmt(m, 1) + " kg"); S.td.show(S.dn.visible);
          });
        },
        hero: s => ({ label: "加速度 a", value: Math.abs(s.a), unit: "m/s²" }),
        caption: s => Math.abs(s.a) < 0.01 ? "両側の重さが同じで、合力は 0 です。手をはなしても加速せず、止めた所にとどまります。"
          : "1 本の糸なので、両端の張力は同じ大きさです。" + (s.m1 > s.m2 ? "左" : "右") + "側のほうが重くて下がり、その重力は張力より大きくなっています。反対側はちょうど逆です。"
      };
    }
  });

  /* ================= 克卜勒三定律 =================
   * 等時間掃過的扇形做成 12 塊一樣厚的蛋糕：面積一樣，切下來秤就一樣重。 */
  const KEP = { s: 8.2, x: 6, y: 2.2 };
  const kepE = (Mm, e) => { let E = Mm + e * Math.sin(Mm); for (let i = 0; i < 8; i++) E -= (E - e * Math.sin(E) - Mm) / (1 - e * Math.cos(E)); return E; };
  const planetTexture = (base, dark, ice) => {
    const c = document.createElement("canvas"); c.width = 256; c.height = 128; const x = c.getContext("2d"); x.fillStyle = base; x.fillRect(0, 0, 256, 128);
    let s = 11; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    for (let i = 0; i < 90; i++) { x.fillStyle = dark; x.globalAlpha = 0.12 + r() * 0.3; x.beginPath(); x.ellipse(r() * 256, 18 + r() * 92, 6 + r() * 26, 2 + r() * 8, r(), 0, TAU); x.fill(); }
    x.globalAlpha = 1; if (ice) { x.fillStyle = ice; x.fillRect(0, 0, 256, 9); x.fillRect(0, 119, 256, 9); }
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t;
  };
  scene("kepler-orbits", {
    question: "太陽に近い扇形と遠い扇形では、どちらが大きいですか？",
    answer: "同じ大きさです。惑星と太陽を結ぶ線が同じ時間に通る面積は、いつも等しくなります。",
    radius: 29, sheet: false,
    views: [
      { id: "main", label: "全体", az: 16, el: 36, r: s => 40 + 15 * Math.max(s.ra || 2.1, s.aB || 0.8), at: s => [KEP.x - 0.42 * ((s.ra || 2.1) - (s.rp || 0.7)) * KEP.s, 1, 1] },
      { id: "top", label: "上から見た図", say: "上から見ると教科書の図になります。太陽はだ円の中央ではなく、焦点の 1 つにあります。", az: 0, el: 88, r: s => 52 + 15 * Math.max(s.ra || 2.1, s.aB || 0.8), at: s => [KEP.x - 0.42 * ((s.ra || 2.1) - (s.rp || 0.7)) * KEP.s, 1, 0] },
      { id: "near", label: "近日点", az: 62, el: 22, r: 46, at: s => [KEP.x + (s.rp || 0.7) * KEP.s * 0.6, 3, 0] },
      { id: "ride", label: "惑星 A といっしょに", say: "惑星といっしょに 1 周します。右上の速さに注目してください。太陽に近づくほど速く、離れると遅くなります。", az: 0, el: 24, r: 34, at: [0, 4, 0], follow: s => { const E = kepE(s.M, s.e), b = s.a * Math.sqrt(1 - s.e * s.e), x = KEP.x + s.a * (Math.cos(E) - s.e) * KEP.s, z = -b * Math.sin(E) * KEP.s; return { x, y: 4.4, z, az: Math.atan2(x - KEP.x, z) / DEG }; } }
    ],
    build(k) {
      const { P, M, V, world, label, part } = k, { at, grp, box, cyl, ball } = P, S = KEP.s, X0 = KEP.x, Y = KEP.y;
      // 天象儀底座：深藍星圖盤、銅邊
      const RD = 27.5, disc = P.face(RD * 2, RD * 2, (x, W) => {
        const g = x.createRadialGradient(W * 0.61, W / 2, 0, W * 0.61, W / 2, W * 0.62); g.addColorStop(0, "#31466c"); g.addColorStop(0.5, "#172440"); g.addColorStop(1, "#0c1426");
        x.fillStyle = g; x.beginPath(); x.arc(W / 2, W / 2, W / 2, 0, TAU); x.fill();
        let q = 5; const r = () => { q = (q * 16807) % 2147483647; return q / 2147483647; };
        for (let i = 0; i < 420; i++) { x.globalAlpha = 0.2 + r() * 0.7; x.fillStyle = "#e8efff"; x.beginPath(); x.arc(r() * W, r() * W, 0.6 + r() * 1.7, 0, TAU); x.fill(); }
        x.globalAlpha = 0.28; x.strokeStyle = "#9db4e4"; x.lineWidth = 1.6; const cx = W / 2 + X0 / (RD * 2) * W, u = S / (RD * 2) * W;
        for (let i = 1; i <= 4; i++) { x.beginPath(); x.arc(cx, W / 2, u * i, 0, TAU); x.stroke(); } x.font = "600 20px sans-serif"; x.fillStyle = "#c9d8ff"; x.globalAlpha = 0.75; for (let i = 1; i <= 3; i++) x.fillText(i + " AU", cx + 6, W / 2 - u * i - 6);
      }, { alpha: true, px: 28, init: "d", rough: 0.55 });
      disc.rotation.x = -Math.PI / 2; disc.position.y = Y + 0.02; disc.receiveShadow = true;
      world.add(grp(at(cyl(RD, 1.2, M.dark(), 96), 0, Y - 0.62, 0), disc, at(P.annulus(RD - 0.2, RD + 0.9, 1.5, M.brass(), 128), 0, Y - 0.5, 0)));
      for (let i = 0; i < 3; i++) world.add(at(ball(1.2, M.brass(), 24), Math.cos(i * TAU / 3 + 0.5) * 22, 0.3, Math.sin(i * TAU / 3 + 0.5) * 22));
      const sun = P.mesh(new T.SphereGeometry(1.7, 40, 28), new T.MeshBasicMaterial({ color: 0xffd76a, toneMapped: false })); sun.position.set(X0, Y + 3.2, 0); sun.userData.shadow = false; const sg = at(P.glow(0xffb347, 13, 0.85), X0, Y + 3.2, 0);
      world.add(sun, sg, at(cyl(0.22, 3.2, M.brass(), 14), X0, Y + 1.6, 0));
      const lamp = new T.PointLight(0xffe2ac, 900, 90, 2); lamp.position.set(X0, Y + 4.4, 0); world.add(lamp);
      // 12 塊蛋糕
      const cols = [0xe59b3c, 0x4b86d8], hot = 0xffe08a, wedge = [];
      for (let i = 0; i < 12; i++) { const m = new T.MeshStandardMaterial({ color: cols[i % 2], roughness: 0.55, transparent: true, opacity: i === 0 || i === 6 ? 0.95 : 0.62 }), o = new T.Mesh(new T.BufferGeometry(), m); wedge.push(o); world.add(o); }
      const TH = 1.5;
      const oa = P.path(140, 0.13, M.flat(0xffb978)), ob = P.path(140, 0.09, M.flat(0x8fb8ff, 0.85)); world.add(oa, ob);
      const pin = () => cyl(0.09, 1, M.brass(), 10);
      const A = grp(P.mesh(new T.SphereGeometry(1.15, 36, 24), new T.MeshStandardMaterial({ map: planetTexture("#c8693f", "#6d2f18", "#f1e2d6"), roughness: 0.8 }))), B = grp(P.mesh(new T.SphereGeometry(1.05, 36, 24), new T.MeshStandardMaterial({ map: planetTexture("#3d7fd0", "#3f8a55", "#f4f8ff"), roughness: 0.65 }))), pa = pin(), pb = pin(); world.add(A, B, pa, pb);
      const va = P.arrow(0x54e0c4, 0.2), rl = P.link(0.07, M.flat(0xffd9a0, 0.9)); world.add(va, rl);
      const PH = Y + 3.2;
      const tA = label("A", A, { cls: "is-text", dy: -26 }), tB = label("B", B, { cls: "is-text", dy: -24,
        axis:[2,(v,s)=>[X0+v*S*Math.cos(s.thB),PH,-v*S*Math.sin(s.thB)]] }), tP = label("近日点", V(0, 0, 0), { cls: "is-warn is-text", dy: 22,axis:[0,(v,s)=>[X0+(1-v)*s.a*S,Y+TH,0]] }), tQ = label("遠日点", V(0, 0, 0), { cls: "is-warn is-text", dy: 22,axis:[1,(v,s)=>[X0-(1+s.e)*v*S,Y+TH,0]] });
      part("太陽（焦点の上）", V(X0, Y + 5, 0)); part("同じ時間の扇形（厚さは同じ）", V(X0 - 9, Y + 1.6, 7)); part("惑星 B の円軌道", V(X0, Y, 8));
      const a = V(0, 0, 0), b = V(0, 0, 0); let key = "", kb = "";
      return {
        update(s) {
          const bb = s.a * Math.sqrt(1 - s.e * s.e), pt = E => [X0 + s.a * (Math.cos(E) - s.e) * S, -bb * Math.sin(E) * S], nk = s.e + "|" + s.a;
          if (nk !== key) {
            key = nk;
            for (let i = 0; i < 12; i++) { const m0 = (i - 0.5) * TAU / 12, m1 = (i + 0.5) * TAU / 12, ps = [[X0, 0]]; for (let q = 0; q <= 14; q++) ps.push(pt(kepE(m0 + (m1 - m0) * q / 14, s.e))); P.prism(wedge[i], ps, 0, TH); wedge[i].userData.dir = pt(kepE(i * TAU / 12, s.e)); }
            oa.set(Array.from({ length: 140 }, (_, i) => { const p = pt(i / 139 * TAU); return V(p[0], Y + TH + 0.06, p[1]); }));
            tP.move(V(X0 + s.rp * S, Y + TH, 0)); tQ.move(V(X0 - s.ra * S, Y + TH, 0));
          }
          if (s.aB !== kb) { kb = s.aB; ob.set(Array.from({ length: 140 }, (_, i) => V(X0 + s.aB * S * Math.cos(i / 139 * TAU), Y + 0.12, s.aB * S * Math.sin(i / 139 * TAU)))); }
          const now = Math.round(s.M / (TAU / 12)) % 12;
          wedge.forEach((w, i) => { const on = i === now, d = w.userData.dir, L = Math.hypot(d[0] - X0, d[1]) || 1, ex = 0.35; w.position.set((d[0] - X0) / L * ex, Y + 0.05 + (on ? 0.9 : 0), d[1] / L * ex); w.material.color.setHex(on ? hot : cols[i % 2]); });
          const E = kepE(s.M, s.e), p = pt(E), dx = -s.a * Math.sin(E), dz = -bb * Math.cos(E), dl = Math.hypot(dx, dz) || 1, vl = s.v * 0.13;
          A.position.set(p[0], PH, p[1]); A.children[0].rotation.y += 0.02; pa.position.set(p[0], (PH + Y) / 2, p[1]); pa.scale.y = PH - Y;
          va.set(a.set(p[0], PH, p[1]), b.set(p[0] + dx / dl * vl, PH, p[1] + dz / dl * vl)); rl.set(a.set(X0, PH, 0), b.set(p[0], PH, p[1]));
          const bx = X0 + s.aB * S * Math.cos(s.thB), bz = -s.aB * S * Math.sin(s.thB); B.position.set(bx, PH, bz); pb.position.set(bx, (PH + Y) / 2, bz); pb.scale.y = PH - Y;
          tA.set("A　" + fmt(s.v, 1) + " km/s"); tB.set("B　" + fmt(s.aB, 2) + " AU");
        },
        hero: s => ({ label: "惑星 A の速さ v", value: s.v, unit: "km/s", digits: 1 }),
        caption: s => s.e < 0.03 ? "軌道はほぼ円で、12 個の扇形はどれも同じ形です。惑星もずっと同じ速さで回ります。"
          : Math.abs(s.a - s.aB) < 0.02 ? "2 つの惑星は半長軸が同じです。軌道の形は大きくちがうのに、同時に 1 周します。周期は半長軸だけで決まります。"
            : "どの扇形も同じ時間に通った部分で、厚さも重さも同じです。太陽に近い扇形は短くて幅が広く、惑星はそこでいちばん速く動きます。"
      };
    }
  });

  /* ================= 理想氣體：看得見分子的活塞 =================
   * 平面圖的模型就是二維的，立體版做成一個很扁的玻璃槽：
   * 第三個方向只用來把分子前後錯開，不參與計算，讀數和平面圖完全一樣。 */
  scene("gas", {
    question: "温度を変えずに体積を半分にすると、圧力は何倍になりますか？",
    answer: "およそ 2 倍です。分子の速さは変わりませんが、空間が半分になるので、1 秒間にピストンにぶつかる回数が 2 倍になります。",
    radius: 30,
    views: [
      { id: "main", label: "全体", az: 24, el: 13, r: 100, at: [2, 15, 0] },
      { id: "front", label: "正面から", say: "正面から見ると、分子はあらゆる向きにばらばらに飛んでいて、特に多い向きはありません。ピストンにぶつかった瞬間に光ります。", az: 0, el: 2, r: 88, at: [2, 16, 0] },
      { id: "piston", label: "ピストン", say: "ピストンに近づいて見ます。圧力は、このたくさんの衝突が積み重なったものです。衝突が多いほど、速いほど、圧力は大きくなります。", az: 46, el: 12, r: 50, at: s => [-17 + (s.x || 0.78) * 34, 16, 0] }
    ],
    build(k) {
      const { P, M, V, world, label, part } = k, { at, grp, box, cyl, ball } = P, W = 34, H = W * 0.62, D = 5.6, X0 = -17, Y0 = 6.2;
      // 槽：前後玻璃、上下鋁板、左端鋼板
      const pane = at(box(W + 1.6, H + 0.4, 0.34, M.pane(), 0.05), X0 + W / 2, Y0 + H / 2, D / 2 + 0.2); pane.renderOrder = 6; pane.userData.shadow = false;
      const back = at(box(W + 1.6, H + 0.4, 0.4, M.tint(0x1d2733, 0.6), 0.05), X0 + W / 2, Y0 + H / 2, -D / 2 - 0.25);
      world.add(back, at(box(W + 2.6, 0.9, D + 1.4, M.alu(), 0.15), X0 + W / 2 + 0.2, Y0 - 0.5, 0), at(box(W + 2.6, 0.9, D + 1.4, M.alu(), 0.15), X0 + W / 2 + 0.2, Y0 + H + 0.5, 0), at(box(1.1, H + 1.8, D + 1.4, M.steel(), 0.15), X0 - 0.6, Y0 + H / 2, 0), pane);
      [-1, 1].forEach(s => world.add(at(box(2, Y0 - 0.9, D + 3, M.iron(), 0.25), X0 + W / 2 + s * (W / 2 - 3), (Y0 - 0.9) / 2, 0)));
      // 電熱板：越熱越紅
      const hot = new T.MeshStandardMaterial({ color: 0x33373d, roughness: 0.5, metalness: 0.4, emissive: 0xff4a12, emissiveIntensity: 0 });
      const coil = new T.Group(); for (let i = 0; i < 3; i++) { const t = P.torus(1.5 + i * 1.3, 0.34, hot, 60); t.rotation.x = Math.PI / 2; coil.add(t); } coil.position.set(X0 + W * 0.45, 4.2, 0); coil.scale.x = 1.7;
      const glow = at(P.glow(0xff6a2a, 20, 0), X0 + W * 0.45, 4.6, 0); world.add(at(box(17, 3.2, D + 4, M.enamel(), 0.4), X0 + W * 0.45, 1.8, 0), at(box(16, 0.4, D + 3, M.dark(), 0.1), X0 + W * 0.45, 3.5, 0), coil, glow);
      const td = at(P.display(4.6, 1.5, { color: "#ffb27a", init: "300 K" }), X0 + W * 0.45 - 4, 1.8, D / 2 + 2.08); world.add(td);
      // 活塞
      const pis = new T.Group(); pis.add(at(box(1.3, H - 0.3, D - 0.2, M.brass(), 0.12), 0.65, 0, 0), at(box(0.5, H - 0.1, D, M.rubber(), 0.1), 0.65, 0, 0)); const rodp = cyl(0.6, 20, M.steel(), 24); rodp.rotation.z = Math.PI / 2; rodp.position.x = 11; pis.add(rodp, at(ball(1.7, M.red(), 30), 21.6, 0, 0)); pis.position.y = Y0 + H / 2; world.add(pis);
      const flash = P.glow(0xffe27a, 14, 0); flash.position.set(-0.2, 0, 1.2); flash.scale.set(5, H * 1.25, 1); pis.add(flash);
      // 壓力計與溫度計
      const cnt = P.counter({ w: 11, h: 5.6, d: 6.5, name: "ピストンが受ける圧力", color: "#8dffb0", init: "0" }); cnt.position.set(19.5, 0, 9.5); cnt.rotation.y = -0.2; world.add(cnt);
      const th = grp(at(cyl(0.62, H, M.glass(), 24), 0, H / 2, 0), at(ball(1.05, M.tint(0xd83a2c, 0.35), 24), 0, 0, 0)), mer = cyl(0.3, 1, M.tint(0xd83a2c, 0.35), 18); th.add(mer); th.position.set(X0 - 3.6, Y0 + 0.4, 1.6); world.add(th, at(box(1.6, 0.6, 1.6, M.iron(), 0.1), X0 - 2.2, Y0 + H - 2, 1.2));
      // 分子：顏色看快慢
      const NM = 260, inst = new T.InstancedMesh(new T.SphereGeometry(0.46, 18, 12), new T.MeshStandardMaterial({ roughness: 0.35, metalness: 0.05 }), NM); inst.frustumCulled = false; inst.userData.shadow = false; inst.castShadow = true; world.add(inst);
      const m4 = new T.Matrix4(), q0 = new T.Quaternion(), p = V(0, 0, 0), sc = V(1, 1, 1), c = new T.Color(), ramp = [0x2f7dff, 0x35c6b4, 0xffd23f, 0xff5a24].map(h => new T.Color(h)), cold = ramp[0], hit = new T.Color(0xffffff);
      const tone = u => { u = clamp(u, 0, 2.999); const i = Math.floor(u); return c.copy(ramp[i]).lerp(ramp[i + 1], u - i); };
      for (let i = 0; i < NM; i++) inst.setColorAt(i, cold);
      pis.userData.tag = V(1, H / 2 + 1, 0); label("ピストン", pis, { cls: "is-text",axis:[2,(v,s,[x,y,z])=>[X0+v*W/5+1,y,z]] }); const tN = label("N", V(X0 + 3, Y0 + H * 0.48, D / 2 + 0.2), { cls: "is-text", side: -1,
        axis:[0,(v,s,[x,y,z],start)=>[x,y+(v-start)*.055,z]] }); part("ガラスの容器", V(X0 + 6, Y0 + H + 1, D / 2)); part("ホットプレート", V(X0 + W * 0.45, 3.6, D / 2 + 2), { dy: 24 }); part("温度計", V(X0 - 3.6, Y0 + H, 1.6),{axis:[1,(v,s,[x,y,z],start)=>[x,y+(v-start)*H/800,z]]}); part("圧力計", V(19.5, 6.6, 9.5));
      let glowP = 0, smooth = 0;
      return {
        update(s, dt) {
          const n = Math.min(NM, s.ps.length), vr = 0.6;
          let f = 0;
          for (let i = 0; i < n; i++) {
            const g = s.ps[i], sp = Math.hypot(g.vx, g.vy, g.vz || 0) / vr, z = (((i * 0.618034) % 1) - 0.5) * (D - 1.4), h = Math.max(0, g.flash); f += h;
            p.set(X0 + 0.45 + g.x * (W - 0.9), Y0 + 0.45 + (s.high - g.y) / s.high * (H - 0.9), z); sc.setScalar(1 + h * 0.35); inst.setMatrixAt(i, m4.compose(p, q0, sc));
            tone(sp * 1.35); if (h > 0) c.lerp(hit, h * 0.8); inst.setColorAt(i, c);
          }
          inst.count = n; inst.instanceMatrix.needsUpdate = true; inst.instanceColor.needsUpdate = true;
          pis.position.x = X0 + s.x * W; glowP += (Math.min(1, f / 5) - glowP) * 0.3; flash.material.opacity = glowP * 0.5;
          const u = (s.T - 100) / 800; hot.emissiveIntensity = u * u * 3.2 + u * 0.3; glow.material.opacity = u * 0.55; td.set(s.T + " K"); const L = 1.5 + u * (H - 4); mer.scale.y = L; mer.position.y = L / 2;
          smooth = s.P; cnt.set(smooth ? fmt(smooth, 0) + " kPa" : "測定中"); tN.set("N = " + s.ps.length);
        },
        hero: s => ({ label: "圧力（衝突を数えて測定）", value: s.P ? fmt(s.P, 0) : "再生を押す", unit: s.P ? "kPa" : "" }),
        caption: s => s.x < 0.4 ? "ピストンを押しこんでも分子は速くなりません。でも 1 秒間にピストンにぶつかる回数が増えるので、圧力が大きくなります。"
          : s.T > 560 ? "温度が高いと分子は速く動き（オレンジ色）、何度も強くぶつかります。体積が同じでも圧力は上がります。"
            : "この圧力は式で計算したものではなく、ピストンにぶつかる分子を 1 個ずつ数えたものです。青は遅い分子、オレンジは速い分子です。"
      };
    }
  });
})();
