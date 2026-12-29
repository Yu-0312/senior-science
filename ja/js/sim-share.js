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
  const decimal = text => /^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(text) && Number.isFinite(+text);

  function validView(view) {
    if (/^(2d|3d|3d:[a-zA-Z][\w-]*)$/.test(view)) return true;
    if (!view.startsWith("3d:")) return false;
    const p = view.slice(3).split(",");
    // cameraAt 送出的方位角已在一圈內，讀入時也先檢查，避免鏡頭耗時逐圈回正。
    return p.length === 6 && p.every(decimal) && Math.abs(+p[0]) <= 180;
  }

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
        if (at < 1 || !/^\d+$/.test(item.slice(0, at)) || !Number.isSafeInteger(i)) return;
        try { out.values.push([i, decodeURIComponent(item.slice(at + 1))]); } catch (e) {}
      });
      else if (k === "v=" && validView(v)) out.view = v;
      else if (k === "x=") out.exam = v === "1";
    });
    return out;
  }
  function apply(context, data) {
    if (!data || data.id !== context.id) return false;
    const states = context.states || [], values = new Map();
    data.values.forEach(([i, text]) => {
      const s = states[i]; if (!s) return;
      if (s.kind === "number") { if (decimal(text)) values.set(s, Number(text)); }
      else values.set(s, text);
    });
    let applied;
    // Restoration dispatches real input events to redraw the equipment.
    // A shared setting is the starting point, not evidence of a comparison.
    context.applyingLink=true;
    try { applied = PL._hooks.restoreStates(states, values); }
    finally { context.applyingLink=false; }
    if(applied)context.onLinkedSettings?.();
    if (data.view && context.view3d) applyView(context.view3d, data.view, context.signal);
    return applied;
  }
  function applyView(v3, view, signal) {
    if (view === "2d") { v3.set(false); return; }
    if (view.slice(0, 2) !== "3d") return;
    v3.set(true);
    const want = view.slice(3); if (!want) return;
    let n = 0;
    const wait = setInterval(() => {
      const st = v3.stage; n++;
      if (n > 80 || (signal && signal.aborted)) { clearInterval(wait); return; }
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

  /* ==================== 分享面板 ==================== */
  let panel = null, current = null;
  // 實驗設定都在 # 後面。來源網頁附帶的查詢參數不應跟著分享，也可能長到放不進 QR code。
  function baseUrl(){
    if(location.protocol==="file:")return window.PhysicsLabSite.siteUrl;
    return location.origin + location.pathname;
  }
  const urlOf = context => baseUrl() + encode(context);
  function close() {
    if (!panel) return;
    panel.remove(); panel = null;
    document.removeEventListener("keydown", onKey, true);
    if (close.back && close.back.focus) close.back.focus();
    close.back = null;
  }
  function onKey(e) {
    // 面板開著時，方向鍵、R、空白鍵等不能操作後方的實驗。
    e.stopPropagation();
    if (e.key === "Escape") { e.preventDefault(); close(); return; }
    if (e.key !== "Tab") return;
    const items = panel.querySelectorAll("input, button");
    const first = items[0], last = items[items.length - 1], here = document.activeElement;
    if (here === (e.shiftKey ? first : last) || here === panel.querySelector(".share-box") || !panel.contains(here)) {
      e.preventDefault();
      (e.shiftKey ? last : first).focus();
    }
  }
  function open(mode) {
    if (!current) return;
    if (panel) { close(); return; }
    close.back = document.activeElement;
    const student = mode === "practice" || mode === "duo";
    const item = mode==="question" && current.practiceTarget;
    const heading = item ? "この問題を共有" : mode === "practice" ? "自主学習" : mode === "duo" ? "チャレンジ" : "実験の設定を共有";
    const url = item ? baseUrl()+item : student ? new URL((mode === "duo" ? "duo/#" : "./#") + current.id +
      (mode === "practice" ? "?step=use" : ""), baseUrl()).href : urlOf(current);
    const is3d = current.view3d && current.view3d.on;
    // 全螢幕時，全螢幕元素以外的東西看不到，所以掛進去
    panel = el("div", "share-back", document.fullscreenElement || document.body);
    panel.addEventListener("click", e => { if (e.target === panel) close(); });
    const box = el("section", "share-box", panel); box.setAttribute("role", "dialog"); box.setAttribute("aria-modal", "true"); box.setAttribute("aria-label", heading); box.tabIndex = -1;
    const code = el("div", "share-qr", box); code.innerHTML = window.PhysicsLabQR.svg(url);
    const side = el("div", "share-side", box);
    const h = el("h2", null, side); h.textContent = heading;
    const p = el("p", null, side);
    p.textContent = item ? PL.lesson(current.id).title+" · "+"コードを読み取るとこの問題が開きます。解答と進み具合はこの端末にだけ保存されます。" :
      student ? PL.lesson(current.id).title + " · " + "スマートフォンでコードを読み取ると、この実験を自分で練習できます。" : is3d ? "スマホで読み取ると、同じ実験が同じ設定、同じ角度で開きます。" : "スマホで読み取ると、同じ実験が同じ設定で開きます。";
    const link = el("input", "share-link", side); link.readOnly = true; link.value = url; link.setAttribute("aria-label", "共有リンク"); link.addEventListener("focus", () => link.select());
    const row = el("div", "share-row", side);
    const copy = el("button", "share-btn is-main", row); copy.type = "button"; copy.textContent = "リンクをコピー";
    copy.addEventListener("click", () => {
      const ok = () => { copy.textContent = "コピー済み"; setTimeout(() => { copy.textContent = "リンクをコピー"; }, 1800); };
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
    // Return to a student's live settings after showing a teacher frame.
    // They can differ from the original link, including when reset to defaults.
    const resume = context.root._studentSnapshot;
    const data = parse(resume || location.hash);
    if (!data || data.id !== context.id || (!data.values.length && !data.view && !data.exam)) return;
    // 等探測引擎把滑桿放回原位、建置收尾做完再套用
    setTimeout(() => {
      if (current !== context) return;
      const applied = apply(context, data);
      if (data.exam && PL.tour && PL.tour.openExam) PL.tour.openExam(context);
      if (resume || !applied || context.root._teacherMoments) return;
      const stage = context.root.querySelector(".sim-stage"), n = el("p", "share-note", null); n.setAttribute("role", "status");
      n.textContent = "リンクの設定を反映しました。もとの設定にもどすには「すべてリセット」を押してください。";
      if (stage && stage.parentNode) { stage.parentNode.insertBefore(n, stage); setTimeout(() => n.remove(), 9000); }
    }, 0);
  });

  PL.share = { encode, parse, apply, open, close, snapshot: () => current && encode(current), url: () => current ? urlOf(current) : "" };
})();
