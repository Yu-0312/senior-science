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
  const MAX = 30, NAME_MAX = 24, SHOW_MISSING = 5;
  const say = (tag, cls, parent, text) => { const n = el(tag, cls, parent); n.textContent = text; return n; };
  const button = (cls, parent, text, fn) => { const b = say("button", cls, parent, text); b.type = "button"; b.addEventListener("click", fn); return b; };

  /* ---------- 這份作業 ---------- */
  function parse(hash) {
    const q = new URLSearchParams(String(hash).split("?")[1] || ""), parts = (q.get("l") || "").split(".");
    const ids = [], positions = [], missing = [], seen = new Set();
    let unknown = 0, extra = 0;
    parts.forEach((id, i) => {
      if (!Object.hasOwn(byId, id)) {
        unknown++;
        if (missing.length < SHOW_MISSING) missing.push(i + 1);
      } else if (!seen.has(id)) {
        seen.add(id);
        if (ids.length === MAX) extra++;
        else { ids.push(id); positions.push(i + 1); }
      }
    });
    if (!ids.length) return null;
    const hw = { ids, name: (q.get("n") || "").trim().slice(0, NAME_MAX) };
    // 不保留陌生字串。作業進度只算能打開的實驗，交件時則要能和老師手上的原序號核對。
    if (unknown || extra) hw.linkInfo = { total: parts.length, positions, missing, unknown, extra };
    return hw;
  }
  function linkInfo(hw, linked) {
    // 從實驗回到 #hw 時，導覽只傳回有效清單。確認是同一份作業才沿用缺項資訊。
    const saved = linked || hw.linkInfo ? hw : store.object("pl-hw");
    const info = saved.linkInfo;
    if (!info || saved.name !== hw.name || !Array.isArray(saved.ids) ||
        saved.ids.length !== hw.ids.length || saved.ids.some((id, i) => id !== hw.ids[i])) return null;
    const { total, positions, missing, unknown, extra } = info;
    const valid = (list, size) => Array.isArray(list) && list.length === size && list.every((n, i) =>
      Number.isSafeInteger(n) && n > (list[i - 1] || 0) && n <= total);
    if (![total, unknown, extra].every(n => Number.isSafeInteger(n) && n >= 0) || !(unknown || extra) ||
        total < unknown + extra + hw.ids.length || !valid(positions, hw.ids.length) ||
        !valid(missing, Math.min(unknown, SHOW_MISSING)) || missing.some(n => positions.includes(n))) return null;
    let text = "元のリンクは全 " + total + " 件" + (unknown ? " で、うち " + unknown + " 件を認識できません（番号 " +
      missing.join("、") + (unknown > SHOW_MISSING ? "…" : "") + "）。" : "。");
    if (extra) text += "上限を超えたため、先頭から " + MAX + " 種類の実験だけを表示しています。";
    if (total > unknown + extra + hw.ids.length) text += "重複する実験は1つにまとめました。";
    return { positions, text: text + "先生にリンクの確認をお願いします。" };
  }
  // Keep the teacher's own preview local. A classmate's QR code needs
  // the public site in this language, never the teacher's file path.
  const linkOf = (ids, name) => (location.protocol === "file:" ? window.PhysicsLabSite.siteUrl : base()) +
    "#hw?l=" + ids.join(".") + (name ? "&n=" + encodeURIComponent(name) : "");
  const finished = p => !!p && Array.isArray(p.d) && p.d.includes("use");
  const started = p => (p.d || []).length > 0;
  const unfinished = p => started(p) ? "途中" : "まだ";
  function apparatus(parent, id) {
    const picture = el("img", "hw-picture", parent);
    picture.alt = "";
    picture.width = 640;
    picture.height = 320;
    picture.loading = "lazy";
    picture.decoding = "async";
    picture.addEventListener("error", () => picture.remove(), { once: true });
    picture.src = window.PhysicsLabSite.artwork(id);
  }

  /* ---------- 學生打開連結看到的那一頁 ---------- */
  function view(root, hw, linked) {
    root.innerHTML = "";
    const box = el("section", "hw", root);
    if (!hw) {
      box.classList.add("hw-empty");
      const copy = el("div", "hw-message", box);
      say("p", "hw-kicker", copy, "授業の課題");
      say("h1", "hw-title", copy, linked ? "課題のリンクが途中で切れています" : "いまは課題がありません");
      say("p", "hw-meta", copy, linked ? "コピーのときに一部が抜けたのかもしれません。先生にもう一度送ってもらってください。" : "先生からもらったリンクを開くと、ここに課題が表示されます。");
      const links = el("div", "hw-acts", copy);
      say("a", "study-btn primary hw-link", links, "実験を探す").href = "experiments.html";
      say("a", "study-btn hw-link", links, "トップへ戻る").href = "#home";
      apparatus(box, linked ? "circuit-sandbox" : "pendulum");
      return;
    }
    const issue = linkInfo(hw, linked);
    say("p", "hw-kicker", box, "先生の課題");
    say("h1", "hw-title", box, hw.name || hw.ids.length + " 個の実験");
    const meta = el("p", "hw-meta", box);
    const track = el("div", "hw-progress", box);
    const progress = el("progress", null, track);
    progress.max = hw.ids.length;
    progress.setAttribute("aria-label", issue ? "開ける実験の進み具合" : "完了した実験");
    const tally = el("span", null, track);
    tally.setAttribute("aria-hidden", "true");
    if (issue) {
      const warning = say("p", "hw-link-warning", box, issue.text);
      warning.id = "hw-link-warning";
      progress.setAttribute("aria-describedby", warning.id);
    }
    const actions = el("div", "hw-acts", box);
    const list = el("ol", "hw-list", box);
    const rows = hw.ids.map((id, i) => {
      const li = el("li", null, list), number = issue ? issue.positions[i] : i + 1;
      li.value = number;
      const a = el("a", "catalog-exp", li); a.href = "#" + id;
      const index = el("span", "catalog-exp-idx", a); index.setAttribute("aria-hidden", "true");
      if (issue) say("span", "sr-only", a, number + ". ");
      apparatus(a, id);
      say("span", "catalog-exp-name", a, byId[id].exp.title);
      const state = el("span", "hw-state", a);
      return p => {
        const ok = finished(p);
        a.classList.toggle("is-done", ok);
        index.textContent = ok && !issue ? "✓" : String(number);
        state.textContent = ok ? score(p) || "完了" : unfinished(p);
      };
    });
    const out = el("div", "hw-foot", box);
    button("path-link hw-drop", out, "この課題を片づける", () => { store.remove("pl-hw"); location.hash = "#home"; });

    // 在另一分頁做完也要能直接交作業。保留正在輸入的姓名與焦點，只更新進度及交件內容。
    let paths, hand;
    const path = id => paths[id] || {};
    function refresh() {
      const current = store.object("pl-path");
      if (paths && hw.ids.every(id => JSON.stringify(paths[id]) === JSON.stringify(current[id]))) return;
      paths = current;
      const left = hw.ids.filter(id => !finished(path(id))), next = left.find(id => started(path(id))) || left[0];
      progress.value = progress.max - left.length;
      tally.textContent = progress.value + " / " + progress.max;
      meta.textContent = left.length ? "あと " + left.length + " 個、およそ " + minutes(left.length) + " 分です。進み具合はこの端末に保存されるので、途中で閉じてもかまいません。" :
        issue ? "開ける実験はすべて終わりました。結果と一緒にリンクの問題も先生に伝えてください。" : "すべて終わりました。下の結果をコピーして、先生に送ってください。";
      if (next) {
        if (!actions.parentNode) box.insertBefore(actions, list);
        const a = actions.firstChild || el("a", "btn-hero hw-go", actions); a.href = "#" + next;
        a.textContent = (left.length === hw.ids.length && !started(path(next)) ? "始める：" : "続き：") + byId[next].exp.title;
      } else actions.remove();
      rows.forEach((paint, i) => paint(path(hw.ids[i])));
      if (left.length === hw.ids.length) {
        if (hand) { hand.details.remove(); hand = null; }
      } else {
        if (!hand) hand = handIn(out, hw, path, issue);
        if (!left.length) hand.details.open = true;
        hand.paint();
      }
    }
    refresh();
    const changed = e => { if (e.key === "pl-path" || e.key === null) refresh(); };
    window.addEventListener("storage", changed);
    window.addEventListener("hashchange", () => window.removeEventListener("storage", changed), { once: true });
  }
  const score = p => (p.n ? "正解 " + p.r + " / " + p.n : "");
  /* 交作業：一段純文字，貼到 Google Classroom、LINE 或信裡都不會跑版 */
  function handIn(footer, hw, path, issue) {
    const d = el("details", "hw-hand"); footer.parentNode.insertBefore(d, footer);
    say("summary", null, d, "結果を先生に送る");
    const lab = el("label", "hw-who", d); say("span", null, lab, "番号と名前");
    const who = el("input", null, lab); who.type = "text"; who.maxLength = 40; who.autocomplete = "off"; who.value = store.get("pl-hw-who", "");
    const out = el("textarea", "hw-out", d); out.readOnly = true; out.rows = Math.min(12, hw.ids.length + 3); out.setAttribute("aria-label", "課題の結果");
    const paint = () => {
      const t = new Date(), two = n => String(n).padStart(2, "0");
      out.value = ["物理の課題" + (hw.name ? "：" + hw.name : "")].concat(who.value.trim() || [], issue ? [issue.text] : [],
        hw.ids.map((id, i) => (issue ? issue.positions[i] : i + 1) + ". " + byId[id].exp.title + "：" + (finished(path(id)) ? "完了" + (score(path(id)) ? "、" + score(path(id)).replace(" / ", "/") : "") : unfinished(path(id)))),
        t.getFullYear() + "/" + (t.getMonth() + 1) + "/" + t.getDate() + " " + two(t.getHours()) + ":" + two(t.getMinutes())).join("\n");
    };
    who.addEventListener("input", () => { store.set("pl-hw-who", who.value.trim()); paint(); });
    copyButton(el("div", "hw-acts", d), "study-btn primary", "結果をコピー", out);
    return { details: d, paint };
  }
  function copyButton(row, cls, text, field) {
    const b = button(cls, row, text, () => {
      const ok = () => { b.textContent = "コピー済み"; setTimeout(() => { b.textContent = text; }, 1800); };
      const old = () => {
        field.focus(); field.select();
        try { if (document.execCommand("copy")) return ok(); } catch (e) {}
        // Embedded readers can deny both clipboard APIs. Expose the same
        // read-only field for manual copying even without an address bar.
        if (field.classList.contains("hw-url")) {
          field.classList.add("hw-need");
          field.removeAttribute("aria-hidden"); field.removeAttribute("tabindex");
          field.setAttribute("aria-label", "共有リンク");
          field.style.cssText = "position:static;opacity:1;pointer-events:auto;width:min(80vw,22rem);padding-inline:12px";
          field.focus(); field.select();
        }
      };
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
    bar.querySelector(".hw-count").textContent = n ? "選んだ実験 " + n + " 個、およそ " + minutes(n) + " 分" : "一覧の実験をクリックして選びます";
    bar.querySelector(".hw-names").textContent = picks.map(id => byId[id].exp.title).join("、");
    link.value = n ? linkOf(picks, bar.querySelector(".hw-name").value.trim()) : "";
    bar.classList.toggle("is-empty", !n);            // 還沒選之前只留一句話，手機上不擋目錄
    const qr = bar.querySelector(".hw-qr"); if (!qr.hidden) drawQr();
  }
  function drawQr() {
    const qr = bar.querySelector(".hw-qr"), url = bar.querySelector(".hw-url").value;
    qr.innerHTML = (url && window.PhysicsLabQR && window.PhysicsLabQR.svg(url)) || "";
    if (url && !qr.firstChild) say("p", null, qr, "実験が多すぎて QR コードにできません。数を減らすか、リンクをそのまま送ってください。");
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
      bar = el("section", "hw-bar", $("#home-view")); bar.setAttribute("aria-label", "課題を作る");
      const top = el("div", "hw-bar-text", bar); say("b", "hw-count", top, "").setAttribute("aria-live", "polite"); say("span", "hw-names", top, "");
      const row = el("div", "hw-bar-acts", bar), name = el("input", "hw-name", row); name.type = "text"; name.maxLength = NAME_MAX; name.placeholder = "課題の名前（なくてもよい）"; name.setAttribute("aria-label", "課題の名前"); name.addEventListener("input", mark);
      const url = el("input", "hw-url", row); url.readOnly = true; url.tabIndex = -1; url.setAttribute("aria-hidden", "true");
      copyButton(row, "study-btn primary hw-need", "リンクをコピー", url);
      const qr = el("div", "hw-qr", bar); qr.hidden = true;
      const q = button("study-btn hw-need", row, "QR code", () => { qr.hidden = !qr.hidden; q.setAttribute("aria-expanded", String(!qr.hidden)); if (!qr.hidden) app.needQr().then(() => { if (bar) drawQr(); }); });
      q.setAttribute("aria-expanded", "false");
      button("study-btn hw-need", row, "生徒の画面を見る", () => {
        if (!url.value) return;
        const preview = location.protocol === "file:" ? new URL(new URL(url.value).hash, location.href).href : url.value;
        window.open(preview, "_blank", "noopener");
      });
      button("study-btn", row, "やめる", stop);
    }
    mark(); sec.scrollIntoView({ block: "start" });
  }

  return { parse, linkOf, isDone: id => finished(store.object("pl-path")[id]), view, pick, stop };
};
