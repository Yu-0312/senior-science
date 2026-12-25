/* sim-exam.js — 考題站起來
 *
 * 先看到一張考卷；按下去，題目裡的圖從紙上立起來，變成可以轉的器材；
 * 接著一個選項一個選項試給你看，黑板跟著寫，最後對答案。
 *
 * 為什麼一題只要二十行資料
 * ------------------------
 * 模擬、器材、讀數、一步一步的導覽都是現成的，這支只負責照題目的順序把它們叫出來：
 *   · 每個選項寫「把哪根滑桿從多少拉到多少、盯住哪個讀數」，播放器就真的拉給學生看。
 *   · 考卷上的圖不必另外畫：從指定的鏡位拍下器材，描成線條就是那張圖，所以它一定立得起來。
 *   · 對錯不靠人判斷：tools/tests/exam-test.js 把滑桿真的拉過去，量到的倍數要和答案一致。
 * 題目寫在 js/exam-cards.js，格式與出題方法見 docs/exam-cards.md。
 *
 * 全程不呼叫任何 AI 服務，離線也能用。這支和題目都是按下「考題站起來」才下載。
 */
(function () {
  "use strict";
  const PL = window.PhysicsLab;
  if (!PL || !PL.tour) return;
  const el = PL.el, KEYS = "ABCDE";
  const paren = ks => ks.map(k => "(" + k + ")").join("");

  /* ---------------- 照片描成線條圖 ----------------
   * 亮度變化大的地方描黑，暗的面留一點灰，看起來就像印在考卷上的圖。 */
  function lineArt(src, w, h) {
    const c = document.createElement("canvas"); c.width = w; c.height = h;
    const x = c.getContext("2d", { willReadFrequently: true });
    x.drawImage(src, 0, 0, w, h);
    let d = null; try { d = x.getImageData(0, 0, w, h); } catch (e) { return c; }
    const p = d && d.data; if (!p || !p.length) return c;
    const g = new Float32Array(w * h);
    for (let i = 0, o = 0; i < g.length; i++, o += 4) { const a = p[o + 3] / 255; g[i] = (p[o] * 0.3 + p[o + 1] * 0.59 + p[o + 2] * 0.11) * a + 255 * (1 - a); }
    for (let y = 0, i = 0; y < h; y++) for (let k = 0; k < w; k++, i++) {
      let v = 255;
      if (y && k && y < h - 1 && k < w - 1) {
        const gx = g[i - w + 1] + 2 * g[i + 1] + g[i + w + 1] - g[i - w - 1] - 2 * g[i - 1] - g[i + w - 1];
        const gy = g[i + w - 1] + 2 * g[i + w] + g[i + w + 1] - g[i - w - 1] - 2 * g[i - w] - g[i - w + 1];
        v = 255 - Math.max(Math.min(1, Math.max(0, (Math.hypot(gx, gy) - 46) / 150)) * 215, (255 - g[i]) * 0.12);
      }
      p[i * 4] = p[i * 4 + 1] = p[i * 4 + 2] = v; p[i * 4 + 3] = 255;
    }
    x.putImageData(d, 0, 0);
    return c;
  }

  /* 器材在照片裡常常只占一小塊：找出它的範圍，放大到剛好填滿圖框，標示的字跟著移動 */
  function fitShot(shot, w, h) {
    const src = shot.canvas, W = src.width, H = src.height, out = document.createElement("canvas"); out.width = w; out.height = h;
    let box = [0, 0, W, H];
    try {
      const p = src.getContext("2d").getImageData(0, 0, W, H).data; let x0 = W, y0 = H, x1 = 0, y1 = 0;
      for (let y = 0; y < H; y += 2) for (let x = 0; x < W; x += 2) if (p[(y * W + x) * 4 + 3] > 24) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
      if (x1 > x0 && y1 > y0) box = [x0 - 6, y0 - 6, x1 - x0 + 12, y1 - y0 + 12];
    } catch (e) {}
    const k = Math.min(w / box[2], h / box[3]), dx = (w - box[2] * k) / 2, dy = (h - box[3] * k) / 2;
    out.getContext("2d").drawImage(src, box[0], box[1], box[2], box[3], dx, dy, box[2] * k, box[3] * k);
    return { canvas: out, names: (shot.names || []).map(n => [n[0], (n[1] - box[0]) * k + dx, (n[2] - box[1]) * k + dy]).filter(n => n[1] > 0 && n[1] < w && n[2] > 0 && n[2] < h) };
  }

  /* ---------------- 一張考卷 ---------------- */
  const PW = 1400, PH = 990, FIG = { x: 806, y: 190, w: 540, h: 436 };
  const AT = [(FIG.x + FIG.w / 2) / PW - 0.5, (FIG.y + FIG.h / 2) / PH - 0.5];
  function paper(card, shot) {
    const c = document.createElement("canvas"); c.width = PW; c.height = PH;
    const x = c.getContext("2d"), ink = "#22262c", serif = "'Noto Serif TC','Songti TC','PMingLiU',serif";
    x.fillStyle = "#fbf9f3"; x.fillRect(0, 0, PW, PH);
    const write = (s, px, py, size, o) => { o = o || {}; x.font = (o.style || "") + " " + (o.weight || 400) + " " + size + "px " + serif; x.fillStyle = o.color || ink; x.textAlign = o.align || "left"; x.fillText(s, px, py); };
    // 逐字折行；標點不放在行首
    const wrap = (s, px, py, max, size, lh) => {
      x.font = "400 " + size + "px " + serif;
      let row = "", y = py;
      for (const ch of Array.from(s)) {
        if (x.measureText(row + ch).width > max && !/[，。、；：？！）」]/.test(ch)) { write(row, px, y, size); row = ch; y += lh; } else row += ch;
      }
      write(row, px, y, size);
      return y + lh;
    };
    write("物理考科　模擬試題", PW / 2, 86, 40, { align: "center", weight: 900 });
    write("先自己選，再讓圖站起來", PW / 2, 124, 22, { align: "center", color: "#6b727b" });
    x.fillStyle = ink; x.fillRect(70, 146, PW - 140, 2.5);
    write("1.", 66, 216, 34, { weight: 700 });
    let y = wrap(card.q, 112, 216, 640, 34, 54) + 8;
    card.opts.forEach((o, i) => { write("(" + KEYS[i] + ")", 112, y, 32); y = wrap(o.t, 170, y, 586, 32, 46) + 6; });
    if (shot) {
      shot = fitShot(shot, FIG.w, FIG.h);
      x.globalCompositeOperation = "multiply"; x.drawImage(lineArt(shot.canvas, FIG.w, FIG.h), FIG.x, FIG.y); x.globalCompositeOperation = "source-over";
      (shot.names || []).forEach(n => write(n[0], FIG.x + n[1], FIG.y + n[2] + 8, 24, { align: "center", style: "italic", weight: 600 }));
    }
    write("圖 1", FIG.x + FIG.w / 2, FIG.y + FIG.h + 40, 26, { align: "center" });
    // 紅筆寫的考點
    const t = "考點：" + card.point; x.save(); x.translate(FIG.x + FIG.w / 2, 800); x.rotate(-0.045);
    x.font = "700 34px " + serif; const tw = x.measureText(t).width || 300;
    x.strokeStyle = x.fillStyle = "#c22f2a"; x.lineWidth = 3; x.strokeRect(-tw / 2 - 22, -40, tw + 44, 60); x.textAlign = "center"; x.fillText(t, 0, 0); x.restore();
    return c;
  }

  let active = null;
  function start(context) {
    if (active) active.close();
    const card = (window.PhysicsLabExamCards || {})[context.id], root = context.root;
    if (!card) return Promise.resolve(null);
    const visual = root.querySelector(".sim-visual-panel"), wrap = root.querySelector(".sim-canvas-wrap");
    const path = root.classList.contains("is-path") && root.querySelector(".path-side");          // 一步一步的版面：題目排進右欄
    const side = document.body.classList.contains("stage-only") && root.querySelector(".stage-side");
    const v3 = context.view3d, stage = () => (v3 && v3.on && v3.stage) || null, flatBefore = v3 && !v3.on && !v3.busy;
    // 題目給的條件先擺好；收起考卷時全部放回原位
    const find = l => context.sliders.find(s => s.label === l), pairs = o => Object.keys(o || {}).map(l => [find(l), o[l]]).filter(p => p[0]);
    const before = context.sliders.map(s => s.read()); pairs(card.set).forEach(p => p[0].write(p[1]));
    const right = card.opts.map((o, i) => (o.ok ? KEYS[i] : "")).filter(Boolean), picked = new Set();
    let raised = false, sheet = null, gone = false, timer = 0;

    /* ---------------- 題目與黑板 ---------------- */
    const box = el("section", "exam"); if (side || path || !wrap.after) (side || path || visual).appendChild(box); else wrap.after(box);
    box.setAttribute("aria-label", "考題講解");
    const q = el("div", "exam-q", box);
    const kind = el("p", "exam-kind", q); kind.textContent = (right.length > 1 ? "多選題" : "單選題") + " · 考點：" + card.point;
    const text = el("p", "exam-text", q); text.textContent = card.q;
    const list = el("div", "exam-opts", q);
    const opts = card.opts.map((o, i) => {
      const b = el("button", "exam-opt", list); b.type = "button"; b.setAttribute("aria-pressed", "false");
      el("b", null, b).textContent = "(" + KEYS[i] + ")"; el("span", null, b).textContent = o.t; const m = el("i", "exam-mark", b);
      b.addEventListener("click", () => {
        if (raised) { const t = PL.tour.active; if (t && t.exam) t.show(stepOf[i]); return; }
        if (right.length < 2 && !picked.has(i)) { picked.clear(); opts.forEach(p => { p.b.setAttribute("aria-pressed", "false"); }); }
        if (picked.has(i)) picked.delete(i); else picked.add(i);
        b.setAttribute("aria-pressed", String(picked.has(i)));
      });
      return { b, m };
    });
    const act = el("div", "exam-act", q);
    // 主要的按鈕放在考卷上：放在題目下面的話，筆電和手機的第一個畫面都看不到它。直接點考卷也可以
    const up = el("button", "exam-btn is-main exam-lift", wrap); up.type = "button"; up.textContent = "讓圖站起來"; up.disabled = true;
    const tap = e => { if (!e.target.closest || !e.target.closest("button, a, input, [role=slider]")) rise(); };
    wrap.addEventListener("click", tap);
    const quit = el("button", "exam-btn", act); quit.type = "button"; quit.textContent = "收起考卷";
    const board = el("ol", "exam-board", box); board.hidden = true; board.setAttribute("aria-label", "黑板");

    // 粉筆從左寫到右；寫過的不擦，回頭看上一步時黑板還在
    const written = new Set();
    function chalk(key, line, ok) {
      if (!line || written.has(key)) return;
      written.add(key);
      const li = el("li", "exam-line", board), s = el("span", null, li), all = (typeof key === "number" ? "(" + KEYS[key] + ") " : "") + line;
      s.setAttribute("aria-hidden", "true"); el("span", "sr-only", li).textContent = all + (ok == null ? "" : ok ? "，正確" : "，錯誤");
      // 一個字一個字寫，換行也照順序；英數與式子不從中間斷開
      let n = 0;
      (all.match(/[A-Za-z0-9²³₀-₉()+−=/√°.πωθλΔ|½]+|./g) || []).forEach(w => {
        const g = el("em", null, s);
        for (const ch of w) { const c = el("i", null, g); c.textContent = ch; c.style.setProperty("--i", String(n++)); }
      });
      li.style.setProperty("--n", String(n));
      if (ok != null) li.dataset.ok = ok ? "1" : "0";
      if (board.scrollTo) board.scrollTo({ top: 1e5, behavior: "smooth" });
    }

    /* ---------------- 每個選項變成導覽的一步 ---------------- */
    const steps = [{ kind: "angle", text: v3 ? "圖站起來了。用手轉轉看，準備好就按下一步。" : "翻開考卷，下面就是同一組器材。準備好就按下一步。" }], stepOf = [];
    (card.lead || []).forEach(l => steps.push({ kind: "angle", view: l.view, text: l.say, eq: l.eq }));
    card.opts.forEach((o, i) => {
      stepOf[i] = steps.length;
      const t = o.try, sl = t && find(t[0]), rd = t && context.readouts.find(r => r.label === t[3]);
      const ask = "(" + KEYS[i] + ") " + o.t + "？";
      if (sl && rd) steps.push({ kind: "move", rel: { slider: sl, readout: rd }, from: t[1], to: t[2], set: pairs(o.set), view: o.view, opt: i, text: ask + "把「" + sl.label + "」從 " + t[1] + " 拉到 " + t[2] + (sl.unit ? " " + sl.unit : "") + "，看「" + rd.label + "」。", after: o.why });
      else steps.push({ kind: "angle", view: o.view, opt: i, text: ask + o.why });
    });
    const last = { kind: "say", text: "", answer: card.end, points: [] }; steps.push(last);

    function onDone(i) {
      const s = steps[i], o = s.opt != null && card.opts[s.opt];
      if (o) { const p = opts[s.opt]; p.m.textContent = o.ok ? "✓" : "✗"; p.b.dataset.ok = o.ok ? "1" : "0"; chalk(s.opt, o.eq, !!o.ok); }
      else if (s === last) chalk("end", "答案 " + paren(right));
      else chalk("lead" + i, s.eq);
    }
    const onStep = i => opts.forEach((p, k) => p.b.classList.toggle("is-now", steps[i].opt === k));

    function rise() {
      if (raised || gone || up.disabled) return;
      raised = true; box.classList.add("is-up"); root.classList.remove("is-exam-flat"); act.hidden = true; board.hidden = false;
      up.remove(); wrap.removeEventListener("click", tap);
      const mine = [...picked].sort().map(i => KEYS[i]);
      last.text = "答案是 " + paren(right) + "。" + (!mine.length ? "" : mine.join() === right.join() ? "你全部選對了！" : "你選的是 " + paren(mine) + "，回頭點一下不一樣的那幾項再看一次。");
      const st = stage();
      if (st) st.rise(); else if (sheet) { sheet.classList.add("is-down"); const old = sheet; sheet = null; setTimeout(() => old.remove(), 1000); }
      PL.tour.run(context, { name: "考題講解", steps, onStep, onDone, onClose: close });
      toTop();
    }
    // 自學版的實驗台上面還有標題和分頁：捲到畫布在最上面，考卷、器材、題目才會在同一個畫面裡
    const toTop = () => { if (!side && visual.scrollIntoView) visual.scrollIntoView({ block: "start", behavior: "smooth" }); };
    function close(leaving) {
      if (gone) return; gone = true; active = null; clearInterval(timer);
      // 自己收起考卷的話，網址裡的 x=1 也拿掉：不然切到教師版（實驗會重建）或重新整理時，考卷又攤開來
      if (leaving !== true) try { const h = location.hash, s = h.replace(/([?&])x=1(&|$)/, (m, a, b) => b ? a : ""); if (s !== h) history.replaceState(history.state, "", s); } catch (e) {}
      if (PL.tour.active && PL.tour.active.exam) PL.tour.close();
      const st = stage(); if (st) { st.setPaper(null); v3.captions(true); st.setView(st.views[0].id); }
      if (sheet) sheet.remove();
      up.remove(); wrap.removeEventListener("click", tap);
      context.sliders.forEach((s, i) => { if (Math.abs(s.read() - before[i]) > 1e-9) s.write(before[i]); });
      box.remove(); root.classList.remove("is-exam", "is-exam-flat");
      if (path && !leaving) path.parentNode.parentNode.querySelector(".path-bar").scrollIntoView({ block: "nearest" });      // 四步的標籤回來了，要看得到
      if (flatBefore && v3) v3.set(false);
      try { window.dispatchEvent(new Event("resize")); } catch (e) {}
    }
    up.addEventListener("click", rise); quit.addEventListener("click", close);
    if (context.dispose) context.dispose(() => close(true));
    root.classList.add("is-exam", "is-exam-flat");
    try { window.dispatchEvent(new Event("resize")); } catch (e) {}
    active = { close, rise, card, steps, opts, box, get raised() { return raised; } };
    toTop();

    /* ---------------- 攤開考卷 ----------------
     * 有立體器材就把考卷鋪在它的桌上；沒有的話蓋在平面圖上，按下去再翻開。 */
    if (flatBefore && PL.view3d.capable()) v3.set(true);
    return new Promise(done => {
      let n = 0;
      const lay = () => {
        if (gone) return done(null);
        if (v3 && v3.busy && ++n < 80) return;
        clearInterval(timer);
        const st = stage(), cv = (context.canvases || []).find(c => c.isStage);
        let shot = null;
        try { shot = st ? st.sketch(card.fig, FIG.w * 2, FIG.h * 2) : cv ? { canvas: cv.canvas } : null; } catch (e) { console.warn("考卷的圖描不出來", e); }
        const sheetCanvas = paper(card, shot);
        if (st) { v3.captions(false); st.setPaper(sheetCanvas, AT); }
        else { sheet = el("div", "exam-paper", wrap); sheet.appendChild(sheetCanvas); }
        up.disabled = false; done(active);
      };
      timer = setInterval(lay, 100); lay();
    });
  }

  PL.exam = { start, close() { if (active) active.close(); }, get active() { return active; }, paper, lineArt };
})();
