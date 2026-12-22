/* sim-share.js — 分享「現在這個畫面」（連結與 QR code）
 *
 * 老師上課調好一組參數，學生回家打開看到的卻是預設值；學生做出有趣的結果，也只能截圖給人看。
 * 這一支把目前的參數（和立體器材的視角）寫進網址 # 後面：
 *     …/#lorentz?s=0~6_1~3&v=3d:side
 * 打開就是同一個實驗、同一組參數、同一個角度。教師版按一下就在投影幕上放大 QR code，全班用手機掃。
 *
 * 網址格式
 *   s = 只寫和預設不同的控制項，「第幾個~值」用底線隔開；少寫的就是預設值，網址才短、QR 才好掃
 *   v = 2d、3d、3d:鏡位名稱，或 3d:方位角,仰角,距離,x,y,z（自己轉過的角度）
 * 收到的值一律夾在控制項自己的範圍內，選項不存在就忽略：網址是別人給的，不能當真。
 *
 * QR code 在瀏覽器裡自己算（ISO/IEC 18004，位元組模式），網址不會傳到任何網站。
 */
(function () {
  "use strict";
  const PL = window.PhysicsLab;
  if (!PL || !PL._hooks) return;
  const el = PL.el;

  /* ==================== 網址 ==================== */
  const esc = v => encodeURIComponent(v).replace(/[_~.!*'()]/g, c => "%" + c.charCodeAt(0).toString(16).toUpperCase());
  const num = v => String(+(+v).toFixed(6));

  function encode(context) {
    const out = [];
    (context.states || []).forEach((s, i) => {
      const v = s.get();
      if (v === s.initial) return;
      if (s.kind === "number") { if (Math.abs(v - s.initial) > 1e-9) out.push(i + "~" + num(v)); }
      else out.push(i + "~" + esc(v));
    });
    const q = [];
    if (out.length) q.push("s=" + out.join("_"));
    const v3 = context.view3d, st = v3 && v3.on && v3.stage;
    if (st) {
      if (st.viewId) { if (st.viewId !== st.views[0].id) q.push("v=3d:" + st.viewId); else q.push("v=3d"); }
      else q.push("v=3d:" + st.cameraAt().map(n => +n.toFixed(1)).join(","));
    } else if (v3) q.push("v=2d");
    if (PL.exam && PL.exam.active) q.length = 0, q.push("x=1");      // 正在看考題：掃了就從考卷開始，學生先自己選
    return "#" + context.id + (q.length ? "?" + q.join("&") : "");
  }
  function parse(hash) {
    const m = /^#([^?]+)\?(.*)$/.exec(hash || "");
    if (!m || m[2].length > 1500) return null;
    let id = ""; try { id = decodeURIComponent(m[1]); } catch (e) { return null; }
    const out = { id, values: [], view: null };
    m[2].split("&").forEach(pair => {
      const k = pair.slice(0, 2), v = pair.slice(2);
      if (k === "s=") v.split("_").forEach(item => {
        const at = item.indexOf("~"), i = Number(item.slice(0, at));
        if (at < 1 || !Number.isInteger(i) || i < 0) return;
        try { out.values.push([i, decodeURIComponent(item.slice(at + 1))]); } catch (e) {}
      });
      else if (k === "v=") out.view = v;
      else if (k === "x=") out.exam = v === "1";
    });
    return out;
  }
  function apply(context, data) {
    const states = context.states || [];
    // 跑兩輪：有些控制項會重設別的控制項（換情境時把滑桿歸位），第二輪才會停在正確的值
    for (let pass = 0; pass < 2; pass++) data.values.forEach(([i, text]) => {
      const s = states[i]; if (!s) return;
      try {
        if (s.kind === "number") { const v = Number(text); if (isFinite(v)) s.set(Math.max(s.min, Math.min(s.max, v))); }
        else s.set(text);
      } catch (e) {}
    });
    if (data.view && context.view3d) applyView(context.view3d, data.view);
  }
  function applyView(v3, view) {
    if (view === "2d") { v3.set(false); return; }
    if (view.slice(0, 2) !== "3d") return;
    v3.set(true);
    const want = view.slice(3); if (!want) return;
    let n = 0;
    const wait = setInterval(() => {
      const st = v3.stage; n++;
      if (n > 80) { clearInterval(wait); return; }
      if (!st) return;
      clearInterval(wait);
      setTimeout(() => {
        if (v3.stage !== st) return;
        const p = want.split(",").map(Number);
        if (p.length === 6 && p.every(isFinite)) st.cameraAt(p);
        else if (st.views.some(q => q.id === want)) st.setView(want);
      }, 1900);                                              // 等器材長好、開場的鏡頭走完
    }, 150);
  }

  /* ==================== QR code ==================== */
  // 每個版本（邊長）在容錯 L、M 之下：每區塊的糾錯碼數、區塊數。網址不長，做到第 15 版就很夠
  const EC = { L: [[7, 1], [10, 1], [15, 1], [20, 1], [26, 1], [18, 2], [20, 2], [24, 2], [30, 2], [18, 4], [20, 4], [24, 4], [26, 4], [30, 4], [22, 6]],
    M: [[10, 1], [16, 1], [26, 1], [18, 2], [24, 2], [16, 4], [18, 4], [22, 4], [22, 5], [26, 5], [30, 5], [22, 8], [22, 9], [24, 9], [24, 10]] };
  const rawBits = v => { let r = (16 * v + 128) * v + 64; if (v > 1) { const a = Math.floor(v / 7) + 2; r -= (25 * a - 10) * a - 55; if (v > 6) r -= 36; } return r; };
  const gmul = (x, y) => { let z = 0; for (let i = 7; i >= 0; i--) { z = (z << 1) ^ ((z >>> 7) * 0x11d); z ^= ((y >>> i) & 1) * x; } return z; };
  function rsDivisor(n) {
    const r = new Array(n - 1).fill(0).concat(1); let root = 1;
    for (let i = 0; i < n; i++) { for (let j = 0; j < n; j++) { r[j] = gmul(r[j], root); if (j + 1 < n) r[j] ^= r[j + 1]; } root = gmul(root, 2); }
    return r;
  }
  function rsRemainder(data, div) {
    const r = new Array(div.length).fill(0);
    data.forEach(b => { const f = b ^ r.shift(); r.push(0); div.forEach((c, i) => { r[i] ^= gmul(c, f); }); });
    return r;
  }
  function qr(text) {
    const bytes = Array.from(new TextEncoder().encode(text));
    let ver = 0, level = "M", cap = 0;
    // 先試容錯較高的 M；放不下（或會變得太密）才用 L
    outer: for (const lv of ["M", "L"]) for (let v = 1; v <= (lv === "M" ? 8 : 15); v++) {
      const [e, b] = EC[lv][v - 1], c = Math.floor(rawBits(v) / 8) - e * b, head = 4 + (v < 10 ? 8 : 16);
      if (bytes.length * 8 + head <= c * 8) { ver = v; level = lv; cap = c; break outer; }
    }
    if (!ver) return null;
    const bits = [], put = (v, n) => { for (let i = n - 1; i >= 0; i--) bits.push((v >>> i) & 1); };
    put(4, 4); put(bytes.length, ver < 10 ? 8 : 16); bytes.forEach(b => put(b, 8));
    put(0, Math.min(4, cap * 8 - bits.length)); while (bits.length % 8) bits.push(0);
    const data = []; for (let i = 0; i < bits.length; i += 8) data.push(parseInt(bits.slice(i, i + 8).join(""), 2));
    for (let p = 0xec; data.length < cap; p ^= 0xec ^ 0x11) data.push(p);
    // 分區塊、各自算糾錯碼、交錯排列
    const [ecLen, nb] = EC[level][ver - 1], total = Math.floor(rawBits(ver) / 8), short = nb - total % nb, len = Math.floor(total / nb), div = rsDivisor(ecLen), blocks = [];
    for (let i = 0, k = 0; i < nb; i++) { const d = data.slice(k, k += len - ecLen + (i < short ? 0 : 1)), ec = rsRemainder(d, div); if (i < short) d.push(0); blocks.push(d.concat(ec)); }
    const code = []; for (let i = 0; i < blocks[0].length; i++) blocks.forEach((b, j) => { if (i !== len - ecLen || j >= short) code.push(b[i]); });
    // 畫固定圖形
    const n = ver * 4 + 17, M = Array.from({ length: n }, () => new Array(n).fill(false)), F = Array.from({ length: n }, () => new Array(n).fill(false));
    const set = (x, y, on) => { M[y][x] = !!on; F[y][x] = true; };
    for (let i = 0; i < n; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
    [[3, 3], [n - 4, 3], [3, n - 4]].forEach(([cx, cy]) => { for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) { const d = Math.max(Math.abs(dx), Math.abs(dy)), x = cx + dx, y = cy + dy; if (x >= 0 && x < n && y >= 0 && y < n) set(x, y, d !== 2 && d !== 4); } });
    const al = []; if (ver > 1) { const a = Math.floor(ver / 7) + 2, step = Math.ceil((ver * 4 + 4) / (a * 2 - 2)) * 2; al.push(6); for (let p = n - 7; al.length < a; p -= step) al.splice(1, 0, p); }
    al.forEach((y, i) => al.forEach((x, j) => { if ((i === 0 && j === 0) || (i === 0 && j === al.length - 1) || (i === al.length - 1 && j === 0)) return; for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) set(x + dx, y + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1); }));
    const format = mask => {
      const d = (level === "L" ? 1 : 0) << 3 | mask; let r = d; for (let i = 0; i < 10; i++) r = (r << 1) ^ ((r >>> 9) * 0x537);
      const f = (d << 10 | r) ^ 0x5412, b = i => (f >>> i) & 1;
      for (let i = 0; i <= 5; i++) set(8, i, b(i)); set(8, 7, b(6)); set(8, 8, b(7)); set(7, 8, b(8)); for (let i = 9; i < 15; i++) set(14 - i, 8, b(i));
      for (let i = 0; i < 8; i++) set(n - 1 - i, 8, b(i)); for (let i = 8; i < 15; i++) set(8, n - 15 + i, b(i)); set(8, n - 8, true);
    };
    format(0);
    if (ver > 6) { let r = ver; for (let i = 0; i < 12; i++) r = (r << 1) ^ ((r >>> 11) * 0x1f25); const v = ver << 12 | r; for (let i = 0; i < 18; i++) { const a = n - 11 + i % 3, b = Math.floor(i / 3), on = (v >>> i) & 1; set(a, b, on); set(b, a, on); } }
    // 之字形填資料
    let i = 0;
    for (let right = n - 1; right >= 1; right -= 2) { if (right === 6) right = 5; for (let v = 0; v < n; v++) for (let j = 0; j < 2; j++) { const x = right - j, y = ((right + 1) & 2) === 0 ? n - 1 - v : v; if (!F[y][x] && i < code.length * 8) { M[y][x] = ((code[i >>> 3] >>> (7 - (i & 7))) & 1) === 1; i++; } } }
    // 八種遮罩挑最好讀的
    const rule = [(x, y) => (x + y) % 2 === 0, (x, y) => y % 2 === 0, x => x % 3 === 0, (x, y) => (x + y) % 3 === 0, (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0, (x, y) => x * y % 2 + x * y % 3 === 0, (x, y) => (x * y % 2 + x * y % 3) % 2 === 0, (x, y) => ((x + y) % 2 + x * y % 3) % 2 === 0];
    const flip = k => { for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (!F[y][x] && rule[k](x, y)) M[y][x] = !M[y][x]; };
    const score = () => {
      let s = 0, dark = 0; const line = g => { let run = 0, last = null, str = ""; for (let a = 0; a < n; a++) { const v = g(a); str += v ? "1" : "0"; if (v === last) { run++; if (run === 5) s += 3; else if (run > 5) s++; } else { last = v; run = 1; } } for (const p of ["10111010000", "00001011101"]) for (let k = str.indexOf(p); k >= 0; k = str.indexOf(p, k + 1)) s += 40; };
      for (let y = 0; y < n; y++) { line(x => M[y][x]); line(x => M[x][y]); for (let x = 0; x < n; x++) { if (M[y][x]) dark++; if (x < n - 1 && y < n - 1 && M[y][x] === M[y][x + 1] && M[y][x] === M[y + 1][x] && M[y][x] === M[y + 1][x + 1]) s += 3; } }
      return s + Math.floor(Math.abs(dark / (n * n) - 0.5) * 20) * 10;
    };
    let bestK = 0, bestS = Infinity;
    for (let k = 0; k < 8; k++) { format(k); flip(k); const s = score(); if (s < bestS) { bestS = s; bestK = k; } flip(k); }
    format(bestK); flip(bestK);
    return M;
  }
  /* 向量圖：放多大都清楚，四周留四格白邊（規格要求，少了掃不到） */
  function qrSvg(text) {
    const M = qr(text); if (!M) return "";
    const n = M.length; let d = "";
    M.forEach((row, y) => { for (let x = 0; x < n; x++) if (row[x]) { let w = 1; while (x + w < n && row[x + w]) w++; d += "M" + (x + 4) + " " + (y + 4) + "h" + w + "v1h-" + w + "z"; x += w - 1; } });
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + (n + 8) + " " + (n + 8) + '" shape-rendering="crispEdges" role="img" aria-label="QR code"><path fill="#fff" d="M0 0h' + (n + 8) + "v" + (n + 8) + 'H0z"/><path fill="#111" d="' + d + '"/></svg>';
  }

  /* ==================== 分享面板 ==================== */
  let panel = null, current = null;
  const urlOf = context => location.origin + location.pathname + location.search + encode(context);
  function close() { if (!panel) return; panel.remove(); panel = null; document.removeEventListener("keydown", onKey, true); if (close.back && close.back.focus) close.back.focus(); }
  function onKey(e) { if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); close(); } }
  function open() {
    if (!current) return;
    if (panel) { close(); return; }
    close.back = document.activeElement;
    const url = urlOf(current), is3d = current.view3d && current.view3d.on;
    // 全螢幕時，全螢幕元素以外的東西看不到，所以掛進去
    panel = el("div", "share-back", document.fullscreenElement || document.body);
    panel.addEventListener("click", e => { if (e.target === panel) close(); });
    const box = el("section", "share-box", panel); box.setAttribute("role", "dialog"); box.setAttribute("aria-modal", "true"); box.setAttribute("aria-label", "今の画面を共有"); box.tabIndex = -1;
    const code = el("div", "share-qr", box); code.innerHTML = qrSvg(url);
    const side = el("div", "share-side", box);
    const h = el("h2", null, side); h.textContent = "今の画面を共有";
    const p = el("p", null, side); p.textContent = is3d ? "スマホで読み取ると、同じ実験が同じ設定、同じ角度で開きます。" : "スマホで読み取ると、同じ実験が同じ設定で開きます。";
    const link = el("input", "share-link", side); link.readOnly = true; link.value = url; link.setAttribute("aria-label", "共有リンク"); link.addEventListener("focus", () => link.select());
    const row = el("div", "share-row", side);
    const copy = el("button", "share-btn is-main", row); copy.type = "button"; copy.textContent = "リンクをコピー";
    copy.addEventListener("click", () => {
      const ok = () => { copy.textContent = "コピーしました"; setTimeout(() => { copy.textContent = "リンクをコピー"; }, 1800); };
      const old = () => { link.focus(); link.select(); try { if (document.execCommand("copy")) ok(); } catch (e) {} };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url).then(ok, old); else old();
    });
    if (navigator.share) { const s = el("button", "share-btn", row); s.type = "button"; s.textContent = "ほかの人に送る"; s.addEventListener("click", () => navigator.share({ title: document.title, url }).catch(() => {})); }
    const x = el("button", "share-btn", row); x.type = "button"; x.textContent = "閉じる"; x.addEventListener("click", close);
    document.addEventListener("keydown", onKey, true);
    box.focus();
  }

  PL._hooks.onBuilt(context => {
    current = context;
    const btn = context.root._labShareBtn;
    if (btn) { btn.hidden = false; btn.addEventListener("click", open); }
    context.dispose(() => { if (current === context) { current = null; close(); } });
    const data = parse(location.hash);
    if (!data || data.id !== context.id || (!data.values.length && !data.view && !data.exam)) return;
    // 等探測引擎把滑桿放回原位、建置收尾做完再套用
    setTimeout(() => {
      if (current !== context) return;
      apply(context, data);
      if (data.exam && PL.tour && PL.tour.openExam) PL.tour.openExam(context);
      if (!data.values.length) return;
      const stage = context.root.querySelector(".sim-stage"), n = el("p", "share-note", null); n.setAttribute("role", "status");
      n.textContent = "リンクの設定を反映しました。もとの設定にもどすには「すべてリセット」を押してください。";
      if (stage && stage.parentNode) { stage.parentNode.insertBefore(n, stage); setTimeout(() => n.remove(), 9000); }
    }, 0);
  });

  PL.share = { encode, parse, apply, qr, qrSvg, open, close, url: () => current ? urlOf(current) : "" };
})();
