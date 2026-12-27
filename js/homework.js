/*
 * homework.js — 老師出作業：從目錄挑幾個實驗，做成一個連結
 *
 * 沒有帳號，也沒有伺服器：要做哪幾個實驗全寫在網址裡（#hw?l=pendulum.newton2&n=名稱），
 * 學生的進度存在自己的裝置上，做完複製一段文字貼回給老師。
 * 平常用不到，所以按「出一份作業」、打開作業連結，或裝置上還有沒做完的作業時才下載。
 * app.js 用 PhysicsLabHomework(app) 取得這幾個函式，需要的工具由 app 傳進來。
 */
window.PhysicsLabHomework = function (app) {
  "use strict";
  const { $, el, byId, store, base, minutes, setCatalogView } = app;
  const MAX = 30, NAME_MAX = 24;
  const say = (tag, cls, parent, text) => { const n = el(tag, cls, parent); n.textContent = text; return n; };
  const button = (cls, parent, text, fn) => { const b = say("button", cls, parent, text); b.type = "button"; b.addEventListener("click", fn); return b; };

  /* ---------- 這份作業 ---------- */
  function parse(hash) {
    const q = new URLSearchParams(String(hash).split("?")[1] || ""), ids = (q.get("l") || "").split(".").filter((id, i, a) => byId[id] && a.indexOf(id) === i).slice(0, MAX);
    return ids.length ? { ids, name: (q.get("n") || "").trim().slice(0, NAME_MAX) } : null;
  }
  const linkOf = (ids, name) => base() + "#hw?l=" + ids.join(".") + (name ? "&n=" + encodeURIComponent(name) : "");
  const finished = p => !!p && Array.isArray(p.d) && p.d.includes("use");
  const started = p => (p.d || []).length > 0;
  const unfinished = p => started(p) ? "做到一半" : "還沒做";

  /* ---------- 學生打開連結看到的那一頁 ---------- */
  function view(root, hw, broken) {
    root.innerHTML = "";
    const box = el("section", "hw", root);
    if (!hw) {
      say("h1", "hw-title", box, broken ? "這個作業連結不完整" : "現在沒有作業");
      say("p", "hw-meta", box, broken ? "可能是複製的時候少了一段，請老師再傳一次。" : "打開老師給的連結，作業就會出現在這裡。");
      const a = say("a", "study-btn primary hw-link", el("div", "hw-acts", box), "回首頁"); a.href = "#home";
      return;
    }
    say("p", "hw-kicker", box, "老師出的作業");
    say("h1", "hw-title", box, hw.name || hw.ids.length + " 個實驗");
    const meta = el("p", "hw-meta", box);
    const actions = el("div", "hw-acts", box);
    const list = el("ol", "hw-list", box);
    const rows = hw.ids.map((id, i) => {
      const a = el("a", "catalog-exp", el("li", null, list)); a.href = "#" + id;
      const index = el("span", "catalog-exp-idx", a); index.setAttribute("aria-hidden", "true");
      say("span", "catalog-exp-name", a, byId[id].exp.title);
      const state = el("span", "hw-state", a);
      return p => {
        const ok = finished(p);
        a.classList.toggle("is-done", ok);
        index.textContent = ok ? "✓" : String(i + 1);
        state.textContent = ok ? score(p) || "做完" : unfinished(p);
      };
    });
    const out = el("div", "hw-foot", box);
    button("path-link hw-drop", out, "收起這份作業", () => { store.remove("pl-hw"); location.hash = "#home"; });

    // 在另一分頁做完也要能直接交作業。保留正在輸入的姓名與焦點，只更新進度及交件內容。
    let paths, hand;
    const path = id => paths[id] || {};
    function refresh() {
      const current = store.object("pl-path");
      if (paths && hw.ids.every(id => JSON.stringify(paths[id]) === JSON.stringify(current[id]))) return;
      paths = current;
      const left = hw.ids.filter(id => !finished(path(id))), next = left.find(id => started(path(id))) || left[0];
      meta.textContent = left.length ? "還有 " + left.length + " 個實驗，大約 " + minutes(left.length) + " 分鐘。進度存在這台裝置上，做到一半可以先關掉。" : "全部做完了。把下面的結果複製起來，交給老師。";
      if (next) {
        if (!actions.parentNode) box.insertBefore(actions, list);
        const a = actions.firstChild || el("a", "btn-hero hw-go", actions); a.href = "#" + next;
        a.textContent = (left.length === hw.ids.length && !started(path(next)) ? "開始：" : "接著做：") + byId[next].exp.title;
      } else actions.remove();
      rows.forEach((paint, i) => paint(path(hw.ids[i])));
      if (left.length === hw.ids.length) {
        if (hand) { hand.details.remove(); hand = null; }
      } else {
        if (!hand) hand = handIn(out, hw, path);
        if (!left.length) hand.details.open = true;
        hand.paint();
      }
    }
    refresh();
    const changed = e => { if (e.key === "pl-path" || e.key === null) refresh(); };
    window.addEventListener("storage", changed);
    window.addEventListener("hashchange", () => window.removeEventListener("storage", changed), { once: true });
  }
  const score = p => (p.n ? "題目答對 " + p.r + " / " + p.n : "");
  /* 交作業：一段純文字，貼到 Google Classroom、LINE 或信裡都不會跑版 */
  function handIn(footer, hw, path) {
    const d = el("details", "hw-hand"); footer.parentNode.insertBefore(d, footer);
    say("summary", null, d, "把結果交給老師");
    const lab = el("label", "hw-who", d); say("span", null, lab, "座號、姓名");
    const who = el("input", null, lab); who.type = "text"; who.maxLength = 40; who.autocomplete = "off"; who.value = store.get("pl-hw-who", "");
    const out = el("textarea", "hw-out", d); out.readOnly = true; out.rows = Math.min(12, hw.ids.length + 3); out.setAttribute("aria-label", "作業結果");
    const paint = () => {
      const t = new Date(), two = n => String(n).padStart(2, "0");
      out.value = ["物理作業" + (hw.name ? "：" + hw.name : "")].concat(who.value.trim() || [], hw.ids.map((id, i) => (i + 1) + ". " + byId[id].exp.title + "：" + (finished(path(id)) ? "做完" + (score(path(id)) ? "，" + score(path(id)).replace(" / ", "/") : "") : unfinished(path(id)))),
        t.getFullYear() + "/" + (t.getMonth() + 1) + "/" + t.getDate() + " " + two(t.getHours()) + ":" + two(t.getMinutes())).join("\n");
    };
    who.addEventListener("input", () => { store.set("pl-hw-who", who.value.trim()); paint(); });
    copyButton(el("div", "hw-acts", d), "study-btn primary", "複製結果", out);
    return { details: d, paint };
  }
  function copyButton(row, cls, text, field) {
    const b = button(cls, row, text, () => {
      const ok = () => { b.textContent = "已複製"; setTimeout(() => { b.textContent = text; }, 1800); };
      const old = () => { field.focus(); field.select(); try { if (document.execCommand("copy")) ok(); } catch (e) {} };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(field.value).then(ok, old); else old();
    });
    return b;
  }

  /* ---------- 老師挑實驗 ---------- */
  let bar = null, picks = [], watch = null;
  const idOf = a => a.getAttribute("href").replace(/^#/, "").split("?")[0];
  function mark() {
    document.querySelectorAll("#catalog .catalog-exp").forEach(a => {
      const on = picks.includes(idOf(a));
      a.classList.toggle("is-picked", on); a.setAttribute("role", "checkbox"); a.setAttribute("aria-checked", String(on));
    });
    if (!bar) return;
    const n = picks.length, link = bar.querySelector(".hw-url");
    bar.querySelector(".hw-count").textContent = n ? "選了 " + n + " 個，大約 " + minutes(n) + " 分鐘" : "點目錄裡的實驗，選起來";
    bar.querySelector(".hw-names").textContent = picks.map(id => byId[id].exp.title).join("、");
    link.value = n ? linkOf(picks, bar.querySelector(".hw-name").value.trim()) : "";
    bar.classList.toggle("is-empty", !n);            // 還沒選之前只留一句話，手機上不擋目錄
    const qr = bar.querySelector(".hw-qr"); if (!qr.hidden) drawQr();
  }
  function drawQr() {
    const qr = bar.querySelector(".hw-qr"), url = bar.querySelector(".hw-url").value;
    qr.innerHTML = (url && window.PhysicsLabQR && window.PhysicsLabQR.svg(url)) || "";
    if (url && !qr.firstChild) say("p", null, qr, "實驗太多，做不成 QR code。少選幾個，或直接傳連結。");
  }
  function toggle(e) {
    const a = e.target.closest && e.target.closest("#catalog .catalog-exp"); if (!a || e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault(); e.stopPropagation();
    const id = idOf(a), at = picks.indexOf(id);
    if (at >= 0) picks.splice(at, 1); else if (picks.length < MAX) picks.push(id);
    mark();
  }
  const key = e => { if (e.key === " " && e.target.closest && e.target.closest("#catalog .catalog-exp")) { e.preventDefault(); toggle(e); } };
  function stop() {
    if (!bar) return;
    bar.remove(); bar = null; picks = []; watch.disconnect(); watch = null;
    const sec = $("#catalog"); delete sec.dataset.picking; sec.removeEventListener("click", toggle, true); sec.removeEventListener("keydown", key, true);
    setCatalogView("module");
    document.querySelectorAll("#catalog .catalog-exp").forEach(a => { a.classList.remove("is-picked"); a.removeAttribute("role"); a.removeAttribute("aria-checked"); });
  }
  function pick() {
    const sec = $("#catalog");
    if (!bar) {
      setCatalogView("module"); sec.dataset.picking = "1";
      sec.addEventListener("click", toggle, true); sec.addEventListener("keydown", key, true);
      watch = new MutationObserver(mark); watch.observe($("#catalog-panel"), { childList: true });      // 換模組、換範圍時清單會重畫
      bar = el("section", "hw-bar", $("#home-view")); bar.setAttribute("aria-label", "出一份作業");
      const top = el("div", "hw-bar-text", bar); say("b", "hw-count", top, "").setAttribute("aria-live", "polite"); say("span", "hw-names", top, "");
      const row = el("div", "hw-bar-acts", bar), name = el("input", "hw-name", row); name.type = "text"; name.maxLength = NAME_MAX; name.placeholder = "作業名稱，可以不填"; name.setAttribute("aria-label", "作業名稱"); name.addEventListener("input", mark);
      const url = el("input", "hw-url", row); url.readOnly = true; url.tabIndex = -1; url.setAttribute("aria-hidden", "true");
      copyButton(row, "study-btn primary hw-need", "複製連結", url);
      const qr = el("div", "hw-qr", bar); qr.hidden = true;
      const q = button("study-btn hw-need", row, "QR code", () => { qr.hidden = !qr.hidden; q.setAttribute("aria-expanded", String(!qr.hidden)); if (!qr.hidden) app.needQr().then(() => { if (bar) drawQr(); }); });
      q.setAttribute("aria-expanded", "false");
      button("study-btn hw-need", row, "看學生的畫面", () => window.open(url.value, "_blank", "noopener"));
      button("study-btn", row, "不出了", stop);
    }
    mark(); sec.scrollIntoView({ block: "start" });
  }

  return { parse, linkOf, isDone: id => finished(store.object("pl-path")[id]), view, pick, stop };
};
