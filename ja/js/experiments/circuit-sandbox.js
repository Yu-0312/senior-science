/* 電路工坊：自由接線實驗室
 *
 * 對標「電路工坊」的核心體驗：器材擺在桌上，學生點兩個接線柱就把它們接起來，
 * 電路即時求解——電表真的會動、燈泡真的會亮、短路真的會出事。
 *
 * 電路求解用節點電壓法（MNA）：
 *   · 電池以諾頓等效（E/r 電流源 + 內阻 r）參與，避開理想電壓源的矩陣擴充
 *   · 開關閉合 = 0.001 Ω、安培計 = 0.05 Ω、伏特計 = 2 MΩ——
 *     把儀表與開關都當成「極端數值的電阻」，一套電阻性 MNA 就能解所有拓樸
 *   · 導線本身 0.02 Ω，讓「直接把電池兩極接起來」算出 13 A 的短路電流，
 *     畫面也會真的警告，而不是假裝沒事
 */
(function () {
  "use strict";
  const PL = window.PhysicsLab, D = PL.draw, TAU = PL.TAU;
  const AP = PL.apparatus;
  const MC = () => PL.col("m-color", "#4fc3f7");

  PL.register("circuit-sandbox", { build(root) {
    const L = PL.ui.layout(root, { chrome: "quiet" });
    const cv = PL.canvas.create(L.canvasWrap, 0.66, 900, { minH: 310 });
    const ctx = cv.ctx;                          // 供各繪圖輔助函式共用
    let view = "physical";          // physical | schematic
    let swClosed = true;
    let rheoR = 6;                  // 可變電阻 Ω
    // 預設接好示範電路：開頁就是一個會亮的迴路，學生再自由改接
    let wires = [
      { a: "bat+", b: "swL" }, { a: "swR", b: "A1" }, { a: "A2", b: "bulbL" },
      { a: "bulbR", b: "bat−" }, { a: "V1", b: "bulbL" }, { a: "V2", b: "bulbR" }
    ];
    let pending = null;             // 已點選、等待配對的接線柱
    let burnt = false;              // 燈泡燒毀
    const names = {
      "bat+": "電池 ＋", "bat−": "電池 −", swL: "スイッチ左", swR: "スイッチ右",
      A1: "電流計 ＋", A2: "電流計 −", bulbL: "ソケット左", bulbR: "ソケット右",
      V1: "電圧計 ＋", V2: "電圧計 −", rheoL: "巻線側", rheoR: "スライダー側"
    };

    /* ---------------- 元件與接線柱（座標隨畫布寬度按比例排列） ---------------- */
    let T = {};                     // termId -> { x, y, comp }
    let GEO = {};                   // 每次繪圖重算的元件幾何
    function layout(W, H) {
      const top = H * .405, bottom = H * .774, left = W * .155, middle = W * .427, right = W * .732;
      const bw = Math.min(74, W * .165), rw = Math.min(101, W * .205), r = 30;
      GEO.bat = { x: left - bw / 2, y: bottom - 23, w: bw, h: 46 };
      GEO.sw = { cx: left, baseY: top + 2, w: 64 };
      GEO.ammeter = { cx: middle, cy: top - r * 1.12 - 4, r };
      GEO.bulb = { cx: right, cy: top - 18, r: 21 };
      GEO.rheo = { cx: middle, baseY: bottom + 2, w: rw };
      GEO.voltmeter = { cx: right, cy: bottom - r * 1.12 - 4, r };
      const posts = (x, y, d, comp, a, b) => {
        T[a] = { x:x - d, y, comp };
        T[b] = { x:x + d, y, comp };
      };
      posts(left, bottom, bw / 2 + 1, "bat", "bat+", "bat−");
      posts(left, top, 25, "sw", "swL", "swR");
      posts(middle, top, r * .72, "ammeter", "A1", "A2");
      posts(right, top, 23, "bulb", "bulbL", "bulbR");
      posts(middle, bottom, rw / 2 - 8, "rheo", "rheoL", "rheoR");
      posts(right, bottom, r * .72, "volt", "V1", "V2");
    }

    /* ---------------- 控制項 ---------------- */
    PL.ui.section(L.controls, "表示");
    PL.ui.chipGroup(L.controls, {
      value: "physical", viewOnly: true,
      options: [{ value: "physical", label: "実体図" }, { value: "schematic", label: "回路図" }],
      onChange: v => { view = v; draw(); }
    });
    PL.ui.section(L.controls, "部品のパラメータ");
    const sRheo = PL.ui.slider(L.controls, { label: "可変抵抗", min: 0.5, max: 20, step: 0.5, value: 6, unit: "Ω", digits: 1, onInput: v => { rheoR = v; draw(); } });
    const sE = PL.ui.slider(L.controls, { label: "電池の起電力 ε", min: 1.5, max: 9, step: 0.5, value: 6, unit: "V", digits: 1, onInput: draw });
    /*
     * 實物圖上可變電阻的滑片可以直接推。用相對拖曳：接線柱就在滑片附近，
     * 點接線柱時會順帶抓起這個把手，相對拖曳在「只點不拖」時不改變阻值，接線照常。
     */
    let rst = null;
    const grip = PL.ui.handle(cv, { slider: sRheo, label: "可変抵抗器の接点（左右に動かして抵抗を変える）",
      onGrab: () => { rst = null; }, toValue: x => { if (!rst) rst = { x, v: sRheo.get() }; return rst.v + (x - rst.x) * 20 / (GEO.rheo.w - 12); } });
    PL.ui.note(L.controls, "端子を二つ選ぶと接続され、同じ組を再選択すると外れます。同じ端子をもう一度選ぶとキャンセルします。スイッチは中央を押して切り替えます。");
    const row = PL.ui.buttonRow(L.controls);
    PL.ui.button(row, "スイッチ S の開閉", () => { swClosed = !swClosed; draw(); });
    PL.ui.button(row, "お手本の配線", () => {
      wires = [
        { a: "bat+", b: "swL" }, { a: "swR", b: "A1" }, { a: "A2", b: "bulbL" },
        { a: "bulbR", b: "bat−" }, { a: "V1", b: "bulbL" }, { a: "V2", b: "bulbR" }
      ];
      pending = null; burnt = false;
      draw();
    }, { primary: true });
    PL.ui.button(row, "配線をすべて消す", () => { wires = []; pending = null; burnt = false; draw(); });

    PL.ui.button(row, "新しい豆電球", () => { burnt = false; draw(); });
    // 純按鈕提供等價接線方式，鍵盤、觸控或旋轉 3D 模型時都能使用。
    const panel = document.createElement("details"), title = document.createElement("summary");
    title.textContent = "端子の接続と取り外し";
    panel.appendChild(title); L.controls.appendChild(panel);
    const pads = {};
    const buttons = PL.ui.buttonRow(panel);
    for (const [id, name] of Object.entries(names)) {
      const b = PL.ui.button(buttons, name, () => select(id));
      pads[id] = b;
      b.addEventListener("focus", () => { focus = id; draw(); });
      b.addEventListener("blur", () => { focus = null; draw(); });
    }
    let focus = null, patchKey = "";
    const patch = PL.ui.note(panel, "");
    patch.setAttribute("aria-live", "polite");
    function describePatch() {
      const key = (pending || "") + "|" + wires.map(w => w.a + ":" + w.b).join("|");
      if (key === patchKey) return;
      patchKey = key;
      for (const [id,b] of Object.entries(pads)) b.setAttribute("aria-pressed", String(pending === id));
      patch.textContent = (pending ? "選択中 " + names[pending] + "　" : "") +
        (wires.map(w => names[w.a] + " ↔ " + names[w.b]).join("、") || "未接続");
    }

    const rBat = PL.ui.readout(L.readouts, { label: "電池の電流", unit: "A" });
    const rA = PL.ui.readout(L.readouts, { label: "電流計の読み", unit: "A" });
    const rV = PL.ui.readout(L.readouts, { label: "電圧計の読み", unit: "V" });
    const rP = PL.ui.readout(L.readouts, { label: "豆電球の電力", unit: "W" });

    /* ---------------- 電路求解（MNA） ---------------- */
    const BULB_R = 6, BULB_P_MAX = 9, E_R = 0.3, WIRE_R = 0.02, A_MAX = 1.5;
    function solve() {
      const E = sE.get();
      // 節點：只統計有接線的接線柱
      const idx = new Map(), ids = [];
      wires.forEach(w => [w.a, w.b].forEach(t => {
        if (!idx.has(t)) { idx.set(t, ids.length); ids.push(t); }
      }));
      const n = ids.length;
      const out = { currents: [], aI: 0, vV: 0, batI: 0, short: false, bulbP: 0 };
      const zero = () => { rBat.set(0, 2); rA.set(0, 2); rV.set(0, 2); rP.set(0, 2); };
      if (n < 2) { zero(); return out; }
      const gnd = idx.has("bat−") ? "bat−" : ids[0];
      const gi = idx.get(gnd);
      const mi = i => (i === gi ? -1 : (i < gi ? i : i - 1));   // 節點 → 矩陣索引
      // 電阻性元件（兩端都有接線才成立）
      const R = [];
      const addR = (a, b, r) => { if (idx.has(a) && idx.has(b) && r > 0) R.push([idx.get(a), idx.get(b), r]); };
      wires.forEach(w => addR(w.a, w.b, WIRE_R));
      addR("bat+", "bat−", E_R);                                   // 電池內阻
      if (swClosed) addR("swL", "swR", 0.001);
      addR("bulbL", "bulbR", burnt ? 1e9 : BULB_R);
      addR("rheoL", "rheoR", Math.max(0.05, rheoR));
      addR("A1", "A2", 0.05);
      addR("V1", "V2", 2e6);
      // MNA 矩陣（接地行/列移除）
      const m = n - 1;
      const G = Array.from({ length: m }, () => new Float64Array(m));
      const b = new Float64Array(m);
      R.forEach(([ia, ib, r]) => {
        const gv = 1 / r, ma = mi(ia), mb = mi(ib);
        if (ma >= 0) G[ma][ma] += gv;
        if (mb >= 0) G[mb][mb] += gv;
        if (ma >= 0 && mb >= 0) { G[ma][mb] -= gv; G[mb][ma] -= gv; }
      });
      // 電池（諾頓等效）：E/r 電流源由 bat− 流向 bat+
      if (idx.has("bat+") && idx.has("bat−")) {
        const mp = mi(idx.get("bat+")), mm = mi(idx.get("bat−"));
        const src = E / E_R;
        if (mp >= 0) b[mp] += src;
        if (mm >= 0) b[mm] -= src;
      }
      for (let i = 0; i < m; i++) G[i][i] += 1e-9;   // 對地微漏，保證矩陣非奇異
      // 高斯消去（帶部分樞軸）＋回代
      for (let col = 0; col < m; col++) {
        let piv = col;
        for (let r2 = col + 1; r2 < m; r2++) if (Math.abs(G[r2][col]) > Math.abs(G[piv][col])) piv = r2;
        if (Math.abs(G[piv][col]) < 1e-14) continue;
        if (piv !== col) {
          const tG = G[piv]; G[piv] = G[col]; G[col] = tG;
          const tb = b[piv]; b[piv] = b[col]; b[col] = tb;
        }
        for (let r2 = col + 1; r2 < m; r2++) {
          const f = G[r2][col] / G[col][col];
          if (!f) continue;
          for (let k = col; k < m; k++) G[r2][k] -= f * G[col][k];
          b[r2] -= f * b[col];
        }
      }
      const x = new Float64Array(m);
      for (let r2 = m - 1; r2 >= 0; r2--) {
        let s = b[r2];
        for (let k = r2 + 1; k < m; k++) s -= G[r2][k] * x[k];
        x[r2] = s / G[r2][r2];
      }
      // 節點電位
      const Vof = t => {
        if (!idx.has(t)) return 0;
        const i = idx.get(t);
        return i === gi ? 0 : x[mi(i)];
      };
      // 元件電流
      const cur = (a, b2, r) => (Vof(a) - Vof(b2)) / r;
      out.aI = (idx.has("A1") && idx.has("A2")) ? Math.abs(cur("A1", "A2", 0.05)) : 0;
      out.vV = (idx.has("V1") && idx.has("V2")) ? Math.abs(Vof("V1") - Vof("V2")) : 0;
      out.bulbP = (!burnt && idx.has("bulbL") && idx.has("bulbR")) ? Math.abs(cur("bulbL", "bulbR", BULB_R)) ** 2 * BULB_R : 0;
      out.batI = (idx.has("bat+") && idx.has("bat−")) ? Math.abs((E - (Vof("bat+") - Vof("bat−"))) / E_R) : 0;
      // 各導線流向按節點電位決定，不能讓微安級電壓表支路跑主電流。
      out.currents = wires.map(w => cur(w.a, w.b, WIRE_R));
      out.reverseA = idx.has("A1") && idx.has("A2") && Vof("A1") + 1e-5 < Vof("A2");
      out.reverseV = idx.has("V1") && idx.has("V2") && Vof("V1") + 1e-4 < Vof("V2");
      // 排除低電壓時未達 10 A 的漏報，以及只接正常變阻器時的誤報。
      out.short = out.batI > 1e-4 && E / out.batI - E_R < .25;
      rBat.set(out.batI, 2); rA.set(out.aI, 3); rV.set(out.vV, 2); rP.set(out.bulbP, 2);
      return out;
    }

    /* ---------------- 互動：點接線柱接線 ---------------- */
    const canvasPos = e => {
      const r = cv.canvas.getBoundingClientRect();
      return { x: (e.clientX - r.left) * (cv.W / r.width), y: (e.clientY - r.top) * (cv.H / r.height) };
    };
    function select(hit) {
      if (!hit || pending === hit) pending = null;
      else if (pending) {
        const i = wires.findIndex(w => (w.a === pending && w.b === hit) || (w.a === hit && w.b === pending));
        if (i < 0) wires.push({ a: pending, b: hit }); else wires.splice(i, 1);
        pending = null;
      } else pending = hit;
      draw();
    }
    L.canvasWrap.addEventListener("pointerdown", e => {
      if (e.target !== cv.canvas || e.button > 0) return;
      const { x, y } = canvasPos(e);
      layout(cv.W, cv.H);
      // 刀座下的接線柱也必須可以接線。只在沒有命中接點時切換開關。
      let hit = null, nearest = 16;
      for (const [id, p] of Object.entries(T)) {
        const d = Math.hypot(x - p.x, y - p.y);
        if (d < nearest) { nearest = d; hit = id; }
      }
      if (hit) select(hit);
      else if (Math.abs(x - GEO.sw.cx) < GEO.sw.w / 2 && Math.abs(y - (GEO.sw.baseY - 12)) < 22) {
        swClosed = !swClosed; draw();
      } else if (pending) select(null);
    });

    // 同一張佈線圖同時提供實物導線、電路圖與光點，分岔點只出現在端子。
    function patchPath(a, b, index) {
      if (T[a].y > T[b].y) return patchPath(b, a, index).reverse();
      if (T[a].y === T[b].y && T[a].x > T[b].x) return patchPath(b, a, index).reverse();
      const u = T[a], v = T[b], bottom = cv.H * .925, right = cv.W * .924;
      const path = mst => [u,...mst.map(([x,y]) => ({x,y})),v];
      if (a === "bulbR" && b === "bat−") return path([[right,u.y],[right,bottom],[v.x,bottom]]);
      if (a === "swL" && b === "bat+") return path([[v.x,u.y]]);
      if (a.startsWith("bulb") && b.startsWith("V")) {
        const lane = GEO.bulb.cx + (a === "bulbL" ? -1 : 1) * 51;
        return path([[u.x,u.y + 18],[lane,u.y + 18],[lane,v.y + 14],[v.x,v.y + 14]]);
      }
      const cross = u.y !== v.y, long = v.x - u.x > cv.W * .212;
      if (!cross && ((!long && u.comp !== v.comp) || (a === "A2" && b === "bulbL") || (a === "swR" && b === "A1"))) return [u,v];
      const lane = (index % 4) * 6 + 15;
      if (!cross) return path([[u.x,u.y + lane],[v.x,v.y + lane]]);
      // 連接兩列時沿電表兩側走，不橫越錶盤。
      const d = v.x < cv.W * .155 || b === "rheoL" || b === "V1" ? -1 : 1;
      const x = PL.clamp(v.x + d * (24 + 5 * (index % 3)), 15, cv.W - 15);
      return path([[u.x,u.y + lane],[x,u.y + lane],[x,v.y + 13],[v.x,v.y + 13]]);
    }
    const ink = "#25364a";
    function rheoLabel() {
      const wired = ["rheoL", "rheoR"].every(id => wires.some(w => w.a === id || w.b === id));
      return PL.fmt(rheoR, 1) + " Ω" + (wired ? "" : " · 未接続");
    }
    function drawWires(sol, schematic) {
      wires.forEach(({a,b},i) => {
        const path = patchPath(a,b,i), current = sol.currents[i] || 0;
        const wire = a === "bat−" || b === "bat−" || a === "V2" || b === "V2" ? "#394864" :
          a === "V1" || b === "V1" ? "#3670c9" : "#b73632";
        if (schematic) AP.symWire(ctx, path, ink);
        else AP.cable(ctx, path, wire, 3.1, 0);
        if (Math.abs(current) > .001) AP.flowDots(ctx, path, t, PL.clamp(current * 70, -180, 180), { gap:22, r:2.5, color:schematic ? "#d25e0f" : "#ffdc67" });
      });
    }
    function drawComponents(sol) {
      const tint = PL.col("text");
      // 電池組
      AP.battery(ctx, GEO.bat.x, GEO.bat.y, GEO.bat.w, GEO.bat.h);
      // 閘刀開關（斷路時閘刀翹起）
      AP.knifeSwitch(ctx, GEO.sw.cx, GEO.sw.baseY, GEO.sw.w, swClosed ? 0 : 1);
      // 電表：指針由解出的電流/電壓驅動
      AP.meter(ctx, GEO.ammeter.cx, GEO.ammeter.cy, GEO.ammeter.r, PL.clamp(sol.aI / A_MAX, 0, 1.04), "A", { max: A_MAX });
      AP.meter(ctx, GEO.voltmeter.cx, GEO.voltmeter.cy, GEO.voltmeter.r, PL.clamp(sol.vV / 10, 0, 1.04), "V", { max: 10 });      // 電池調得到 9 V，滿刻度要比它大
      // 燈泡
      const bright = burnt ? 0 : PL.clamp(sol.bulbP / BULB_P_MAX, 0, 1);
      D.rect(ctx, GEO.bulb.cx - 26, GEO.bulb.cy + 14, 52, 18, { fill: "#565d6b", stroke: "#293648", r: 4 });
      AP.bulb(ctx, GEO.bulb.cx, GEO.bulb.cy, GEO.bulb.r, bright);
      // 可變電阻
      const rheo = AP.rheostat(ctx, GEO.rheo.cx, GEO.rheo.baseY, GEO.rheo.w, PL.clamp(rheoR / 20, 0, 1));
      // 右端引出的接頭接在滑桿，不是瓷管的另一端。
      const jack = T.rheoR, rod = rheo.posts.rodR;
      AP.cable(ctx, [rod, { x:rod.x + 9,y:rod.y }, { x:rod.x + 9,y:jack.y }, jack], "#4476ae", 2, 0);
      const tx = (str, x, y) => D.text(ctx, str, x, y, { color:tint, size:11, weight:"700", align:"center" });
      tx(PL.fmt(sE.get(), 1) + " V", GEO.sw.cx, T["bat+"].y - 33);
      tx(swClosed ? "S オン" : "S オフ", GEO.sw.cx, T.swL.y - (swClosed ? 30 : 43));
      tx(rheoLabel(), GEO.rheo.cx, GEO.rheo.baseY - 67);
      tx(PL.fmt(sol.aI, 2) + " A", GEO.ammeter.cx, T.A1.y + 20);
      tx(PL.fmt(sol.vV, 2) + " V", GEO.voltmeter.cx, T.V1.y + 30);
      tx(PL.fmt(sol.bulbP, 2) + " W", GEO.bulb.cx, T.bulbL.y - 48);
      // 接線進行中（已選一個接線柱）先收起把手，免得蓋住「已選…」提示、也不會搶點擊
      if (pending) grip.hide(); else grip.place(GEO.rheo.cx - GEO.rheo.w / 2 + 6 + (GEO.rheo.w - 12) * PL.clamp(rheoR / 20, 0, 1), GEO.rheo.baseY - 40);
    }
    function drawPosts() {
      for (const [id, p] of Object.entries(T)) {
        const sel = pending === id, wired = wires.some(w => w.a === id || w.b === id);
        D.disc(ctx, p.x, p.y, sel ? 7.2 : 5.8, { fill: sel ? PL.col("warn") : "#ba8841", stroke: "#4f422e", width: 1.4 });
        D.disc(ctx, p.x, p.y, 2.6, { fill: wired ? "#fff6d2" : "#303940" });
        if (sel || focus === id) D.ring(ctx, p.x, p.y, sel ? 11 : 13, sel ? PL.col("warn") : MC(), 2);
      }
    }
    function drawSchematicSymbols(sol) {
      const x = GEO.sw.cx, y = T.swL.y, by = T["bat+"].y;
      AP.symBattery(ctx, x, by, false, ink);
      AP.symBulb(ctx, GEO.bulb.cx, y, sol.bulbP > .2 && !burnt, ink);
      AP.symRheostat(ctx, GEO.rheo.cx, by, false, ink, rheoLabel());
      AP.symMeter(ctx, GEO.ammeter.cx, y, "A", PL.fmt(sol.aI,2) + " A", ink, MC());
      AP.symMeter(ctx, GEO.voltmeter.cx, by, "V", PL.fmt(sol.vV,2) + " V", ink, PL.col("accent-2"));
      D.line(ctx, T.swL.x, y, T.swR.x - (swClosed ? 0 : 8), y - (swClosed ? 0 : 23), ink, 2.4);
      D.text(ctx, "S", x, y - 25, { color: ink, size: 12, align: "center" });
      D.text(ctx, "＋   " + PL.fmt(sE.get(), 1) + " V   −", x, by - 16, { color: ink, size: 11, align: "center" });
      for (const [a,b,r] of [["bat+","bat−",9],["A1","A2",15],["bulbL","bulbR",15],["rheoL","rheoR",17],["V1","V2",15]]) {
        const u = T[a], v = T[b], cx = (u.x + v.x) / 2;
        D.line(ctx, u.x, u.y, cx - r, u.y, ink, 1.8);
        D.line(ctx, v.x, v.y, cx + r, v.y, ink, 1.8);
      }
    }

    function draw() {
      const { W, H } = cv; cv.clear(); D.bg(cv);
      layout(W, H);
      const sol = solve();
      const schematic = view === "schematic";
      AP.circuitBoard(ctx, W, H, schematic);
      describePatch();
      drawWires(sol, schematic);
      if (schematic) {
        grip.hide();
        drawSchematicSymbols(sol);
      } else drawComponents(sol);
      drawPosts();

      let msg = "", tint = PL.col("danger");
      if (pending) { msg = "選択中 " + names[pending] + "。別の端子をクリック"; tint = schematic ? ink : PL.col("warn"); }
      else if (sol.short) msg = "短絡、電池の電流 " + PL.fmt(sol.batI, 2) + " A";
      else if (burnt) msg = "豆電球が切れました。「新しい豆電球」を押すと続けられます";
      else if (sol.bulbP > BULB_P_MAX) msg = "電球の消費電力が 9 W を超えています";
      else if (sol.aI > A_MAX) msg = "電流計の最大目盛 1.5 A を超えています";
      else if (sol.reverseA || sol.reverseV) msg = sol.reverseA ? "電流計が逆接続です。絶対値を表示中" : "電圧計が逆接続です。絶対値を表示中";
      else {
        tint = schematic ? ink : PL.col("text");
        msg = !wires.length ? "端子（銅色の小さな丸）を 2 つクリックすると配線できます" : sol.batI < 5e-4 ? "主回路に電流が流れていません" :
          "ε = " + PL.fmt(sE.get(),1) + " V    ·    I = " + PL.fmt(sol.batI,2) + " A";
      }
      D.text(ctx, msg, W / 2, 29, { color:tint, size:11.5, align:"center", weight:"700" });

      const clean = i => Math.abs(i) < 5e-4 ? 0 : i;             // 伏特計只分走幾微安，不要印成 4.57×10⁻⁶ A
      rBat.set(clean(sol.batI), 2); rA.set(clean(sol.aI), 3); rV.set(sol.vV, 2); rP.set(sol.bulbP, 2);
      cv.state = { wires, currents: sol.currents, swClosed, pending, burnt, short: sol.short, t };
    }

    /* 動畫：各支路依有號電流跑點 */
    let t = 0;
    const anim = PL.loop(dt => {
      if (dt) {
        t += dt;
        const sol = solve();
        if (sol.bulbP > BULB_P_MAX && !burnt) burnt = true;
      }
      draw();
    }, 45);
    cv.onResize(draw); draw(); anim.start();
    return { stop() { anim.stop(); cv.destroy(); }, rerender: draw };
  }});
})();
