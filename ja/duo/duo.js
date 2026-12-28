/*
 * duo.js — 物理 Duo（關卡挑戰版）
 *
 * 一關＝一個實驗。題目不是預先寫死的樣板，而是在關卡開始時，
 * 由嵌入的實驗台（embed.html → window.DuoLab）回報「這個模型實際量到的關係」，
 * 再據此出題：
 *
 *   ① 情境預測   先承諾答案（不扣分），做完實驗再揭曉
 *   ② 調整實驗   在實驗台上把讀數調到目標值，即時判定
 *   ③ 數據判讀   表格數字由模型算出，判斷關係或內插
 *   ④ 比例推理／控制變因
 *   ⑤ 情境應用   把量到的關係放進一個要做決定的情境
 *   ⑥ 主站題庫   逐題撰寫的題目，以及每次數值不同的計算題
 *
 * 答錯的題目會排到最後再出一次（多鄰國的作法）：要答對才能過關，
 * 而不是錯了扣愛心、錯太多就被擋在門外——這是給課堂用的，不該讓學生卡死。
 */
(function () {
  "use strict";

  const C = window.PhysicsLabCurriculum;
  const BANK = window.PhysicsLabQuestionBank || {};
  /* 題目依模組分檔（js/questions/），開關卡時和實驗台同時下載。載不到就少這兩題，其他題目照出 */
  const asked = {};
  function loadQuestions(modId) {
    if (!asked[modId]) asked[modId] = new Promise(resolve => {
      const tag = document.createElement("script"), build = (window.PhysicsLabSite || {}).build;
      tag.src = "../js/questions/" + modId + ".js" + (build ? "?v=" + build : "");
      tag.onload = resolve;
      tag.onerror = () => { delete asked[modId]; tag.remove(); resolve(); };
      document.head.appendChild(tag);
    });
    return asked[modId];
  }
  // 在關卡裡才載入各實驗的核心問題和歸納。載不到也能作答、結算。
  let loadingSummary = false;
  function loadSummaries() {
    if (loadingSummary || window.PhysicsLab?.teacherSummaries) return;
    loadingSummary = true;
    window.PhysicsLab ||= {};
    const tag = document.createElement("script"), build = window.PhysicsLabSite?.build;
    tag.src = "../js/teacher-questions.js" + (build ? "?v=" + build : "");
    tag.onload = tag.onerror = () => { loadingSummary = false; tag.remove(); };
    document.head.appendChild(tag);
  }
  const buildNumeric = window.PhysicsLabBuildNumericQuestion || null;
  const $ = (s, root) => (root || document).querySelector(s);
  const el = (tag, cls, parent, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) { if (/_|-\.?\d/.test(text) && window.PhysicsLabFormula) n.innerHTML = window.PhysicsLabFormula.inline(text); else n.textContent = text; }      // F_c 寫成真的下標；inline 會先跳脫
    if (parent) parent.appendChild(n);
    return n;
  };
  if (!C || !C.modules) { document.body.textContent = "単元データを読み込めませんでした。ページを再読み込みしてください。"; return; }

  /* ------------------------------ 小工具 ------------------------------ */
  // 網址與 localStorage 都經過 js/safe.js（和主站共用，理由見那支檔案開頭）
  const SAFE = window.PhysicsLabSafe;
  const store = SAFE.makeStore(() => window.localStorage);
  const shuffle = arr => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const pick = arr => arr[Math.floor(Math.random() * arr.length)];
  const today = () => { const d = new Date(); return d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate(); };
  function fmt(v) {
    if (v == null || !isFinite(v)) return "—";
    const a = Math.abs(v);
    if (a !== 0 && (a >= 1e5 || a < 1e-3)) return v.toExponential(2).replace(/e\+?(-?\d+)$/, (m, p) => "×10" + p.replace(/[-\d]/g, c => "⁻⁰¹²³⁴⁵⁶⁷⁸⁹"["-0123456789".indexOf(c)]));
    return String(Number(v.toPrecision(3)));
  }
  const withUnit = (v, unit) => fmt(v) + (!unit ? "" : /^[°%]$/.test(unit) ? unit : " " + unit);
  const shade = (hex, amt) => {
    const n = parseInt(String(hex).replace("#", ""), 16);
    if (isNaN(n)) return hex;
    const f = c => Math.max(0, Math.min(255, Math.round(c * (1 + amt))));
    return "#" + [n >> 16, (n >> 8) & 255, n & 255].map(f).map(c => c.toString(16).padStart(2, "0")).join("");
  };
  // 選項裡的公式用純文字，題目下面那一行排成真的分數和根號；和主站用同一支 js/formula.js
  const plainTex = src => window.PhysicsLabFormula.plain(src);

  /* ------------------------------ 進度 ------------------------------ */
  const KEY = "duo2-state";
  const progress = window.DuoProgress;
  const runPrefix = "duo-run-v1-" + document.documentElement.lang + "-";
  const runs = new Map();
  const FLAT = [];
  C.modules.forEach((m, mi) => m.experiments.forEach(exp => FLAT.push({ exp, mod: m, mi })));
  const byId = SAFE.dict();
  FLAT.forEach((f, i) => { f.order = i; byId[f.exp.id] = f; });
  /*
   * 讀進度時逐欄檢查形狀。以前直接 Object.assign(預設值, 存檔)：存檔裡只要有一欄不對
   * （streak 是 null、mistakes 不是陣列），renderStats 第一行就丟例外，整個關卡地圖畫不出來。
   */
  function loadState() {
    const raw = store.object(KEY);
    const num = v => (typeof v === "number" && isFinite(v) && v >= 0 ? v : 0);
    const text = v => (typeof v === "string" ? v : "");
    const done = SAFE.dict();
    if (SAFE.isPlain(raw.done)) Object.keys(raw.done).forEach(id => {
      const rec = raw.done[id];
      if (byId[id] && SAFE.isPlain(rec)) done[id] = { stars: Math.max(1, Math.min(3, Math.round(num(rec.stars)) || 1)), at: num(rec.at), token: text(rec.token) };
    });
    const streak = SAFE.isPlain(raw.streak) ? raw.streak : {};
    const mistakes = (Array.isArray(raw.mistakes) ? raw.mistakes : [])
      .filter(m => SAFE.isPlain(m) && typeof m.id === "string" && byId[m.id] && typeof m.prompt === "string")
      .map(m => ({ id: m.id, kind: text(m.kind), prompt: m.prompt, answer: text(m.answer), explain: text(m.explain),
        item: progress.question(m.item), tried: text(m.tried), lang: text(m.lang) }))
      .slice(0, 80);
    const yesterday = new Date(); yesterday.setDate(yesterday.getDate() - 1);
    const recent = [today(), [yesterday.getFullYear(), yesterday.getMonth() + 1, yesterday.getDate()].join("-")].includes(streak.last);
    return { xp: Math.round(num(raw.xp)), done, streak: { count: recent ? Math.round(num(streak.count)) : 0, last: text(streak.last) }, mistakes };
  }
  const state = loadState();
  let temporary = false;
  function storageIssue() {
    temporary = true;
    if ($("#save-warning")) return;
    const warning = el("div", "save-warning", document.body, "この端末に保存できません。このタブを閉じたり再読み込みしたりすると進み具合が失われることがあります。");
    warning.id = "save-warning"; warning.setAttribute("role", "alert");
    const close = el("button", "", warning, "閉じる");
    close.addEventListener("click", () => warning.remove());
  }
  function save() {
    if (temporary) return false;
    if (store.set(KEY, state)) return true;
    storageIssue();
    return false;
  }
  function sync() { if (!temporary) Object.assign(state, loadState()); }
  // 證據只記已完成的文字，不還原舊控制項、目標或驗算函式。附加資料損壞時仍可接著答題。
  function readEvidence(data, answered) {
    const short = s => typeof s === "string" && s.length <= 256;
    if (!data || !Number.isSafeInteger(data.at) || data.at < 1 || data.at > answered ||
        !Array.isArray(data.head) || ![2, 3].includes(data.head.length) || !data.head.every(short) ||
        !Array.isArray(data.rows) || data.rows.length < 2 || data.rows.length > 6 ||
        !data.rows.every(r => Array.isArray(r) && r.length === data.head.length && r.every(short)) ||
        typeof data.forecast !== "string" || data.forecast.length > 1000) return null;
    return { at: data.at, head: data.head, rows: data.rows, forecast: data.forecast };
  }
  function readRun(id) {
    if (!byId[id]) return;
    const raw = store.get(runPrefix + id, null);
    const run = progress.read(raw);
    if (!run || state.done[id]?.token === run.token) return runs.delete(id);
    run.evidence = readEvidence(raw.evidence, run.answered);
    const tips = raw.result?.tips;
    if (run.result?.mode === "bad" && Array.isArray(tips) && tips.length === 3 &&
        tips.every(s => typeof s === "string" && s.length <= 4000)) run.result.tips = tips;
    runs.set(id, run);
  }
  store.keys(runPrefix).forEach(key => readRun(key.slice(runPrefix.length)));
  // 另一個分頁可能已經答到下一題或結算過本輪。比較上次看見的實際存檔，
  // 即使同一毫秒有兩次寫入，也不會讓舊分頁把原本的題目寫回去。
  function isCurrent() {
    if (!L.f) return false;
    if (L.review || L.practiceOnly || temporary) return true;
    const id = L.f.exp.id;
    if (store.raw(runPrefix + id) === L.saved && store.object(KEY).done?.[id]?.token === L.previous) return true;
    sync(); readRun(id); renderStats(); closeLesson();
    const t = el("div", "toast", document.body, "このステージは別のタブで更新されました。最新の続きから再開してください。");
    t.setAttribute("role", "status");
    setTimeout(() => t.remove(), 6000);
    return false;
  }
  function remember() {
    if (!L.f || L.restoring || L.review || L.practiceOnly || !L.current || L.phase === "done" || (!L.answered && L.selected == null)) return;
    const id = L.f.exp.id, run = progress.snapshot(L, Date.now());
    if (!run || state.done[id]?.token === run.token || !isCurrent()) return;
    if (L.evidence) run.evidence = L.evidence;
    if (run.result && L.feedback?.tips) run.result.tips = L.feedback.tips;
    runs.set(id, run);
    if (temporary) return;
    const raw = JSON.stringify(run);
    if (store.setRaw(runPrefix + id, raw)) L.saved = raw;
    else storageIssue();
  }
  const visibleMistakes = () => state.mistakes.filter(m => !m.lang || m.lang === document.documentElement.lang);
  const nextUndone = () => FLAT.find(f => !state.done[f.exp.id]) || null;

  function renderStats() {
    $("#xp-n").textContent = state.xp;
    $("#streak-n").textContent = state.streak.count;
    $("#done-n").textContent = Object.keys(state.done).length;
    const n = visibleMistakes().length;
    const badge = $("#review-count");
    badge.hidden = !n; badge.textContent = n;
  }

  /* ------------------------------ 地圖 ------------------------------ */
  const ICONS = {
    book: '<svg viewBox="0 0 24 24"><path d="M4 5.5A1.5 1.5 0 0 1 5.5 4H11v15H5.5A1.5 1.5 0 0 0 4 20.5z"/><path d="M20 5.5A1.5 1.5 0 0 0 18.5 4H13v15h5.5a1.5 1.5 0 0 1 1.5 1.5z"/></svg>',
    flask: '<svg viewBox="0 0 24 24"><path d="M9 3h6M10 3v6L4.5 18.5A1.6 1.6 0 0 0 5.9 21h12.2a1.6 1.6 0 0 0 1.4-2.5L14 9V3"/><path d="M7 15h10"/></svg>',
    chart: '<svg viewBox="0 0 24 24"><path d="M4 20V4M4 20h16"/><path d="M7 15l4-4 3 3 5-6"/></svg>',
    star: '<svg viewBox="0 0 24 24"><path d="M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.4 6.7 19.4l1.2-6L3.4 9.3l6-.7z"/></svg>',
    check: '<svg viewBox="0 0 24 24"><path d="M5 12l5 5 9-10"/></svg>'
  };
  const STAR = '<svg viewBox="0 0 24 24"><path d="M12 2.5l2.9 6 6.6.8-4.9 4.6 1.3 6.5L12 17.2l-5.9 3.2 1.3-6.5L2.5 9.3l6.6-.8z"/></svg>';

  const finder = $("#find-level"), filter = $("#level-filter");
  function findLevels() {
    const normalize = s => s.normalize("NFKC").toLowerCase().replace(/\s/g, "");
    const query = normalize(finder.value), mode = filter.value;
    const list = $("#matched");
    list.replaceChildren();
    list.hidden = !query && !mode;
    $("#units").hidden = $("#units-nav").hidden = !list.hidden;
    if (list.hidden) return;
    const exact = f => Number(f.exp.id === query || normalize(f.exp.title) === query);
    const results = FLAT.filter(({ exp, mod }) => {
      const rec = state.done[exp.id];
      if (mode === "active" && !runs.has(exp.id) || mode === "done" && !rec || mode === "new" && rec ||
        mode === "improve" && (!rec || rec.stars === 3)) return false;
      return normalize(mod.title + exp.title + " " + exp.id).includes(query);
    }).sort((a, b) => exact(b) - exact(a));
    const info = el("div", "found-head", list);
    el("span", "", info, results.length ? results.length + " " + "ステージ" : "該当するステージはありません").setAttribute("role", "status");
    el("button", "find-reset", info, "マップに戻る").onclick = () => {
      filter.value = finder.value = ""; findLevels(); finder.focus();
    };
    results.forEach(({exp,mod}) => {
      const b = el("button", "found-level", list);
      b.style.setProperty("--u", mod.color);
      const title = el("span", "", b);
      el("small", "", title, mod.title);
      el("strong", "", title, exp.title);
      const rec = state.done[exp.id], run = runs.get(exp.id);
      el("span", "found-state", b, run ? "続ける" + " · " + run.answered + "/" + run.total : rec ? "★".repeat(rec.stars) + " · " + "もう一度" : "スタート" + " ›");
      b.onclick = () => openLesson(exp.id);
    });
  }
  finder.addEventListener("input", findLevels);
  filter.addEventListener("change", findLevels);
  finder.addEventListener("keydown", e => {
    if (e.key === "Enter" && !e.isComposing && !e.repeat) $("#matched .found-level")?.click();
  });

  function renderMap() {
    const nav = $("#units-nav"); nav.innerHTML = "";
    const units = $("#units"); units.innerHTML = "";
    const latest = [...runs].sort((a, b) => b[1].at - a[1].at)[0];
    const next = latest ? byId[latest[0]] : nextUndone();

    // 「繼續」卡：回來的人第一眼就知道下一關是什麼
    const cont = $("#continue-card"); cont.innerHTML = "";
    if (next) {
      const ic = el("div", "continue-icon", cont);
      ic.style.setProperty("--cu", next.mod.color);
      ic.innerHTML = ICONS.flask;
      const t = el("div", "continue-text", cont);
      el("p", null, t, (latest ? "前回の続き · " : Object.keys(state.done).length ? "次のステージ" + " · " : "最初のステージから · ") + next.mod.title);
      el("h2", null, t, next.exp.title);
      const totalDone = Object.keys(state.done).length;
      const meta = el("div", "continue-meta", t);
      const run = latest?.[1];
      const bar = el("div", "bar", meta); el("i", null, bar).style.width = Math.round((run ? run.answered / run.total : totalDone / FLAT.length) * 100) + "%";
      el("small", null, meta, run ? "完了 " + run.answered + " / " + run.total + " 問" : "クリア " + totalDone + " / " + FLAT.length + " ステージ");
      const go = el("button", "btn primary", cont, totalDone || run ? "続ける" : "スタート");
      go.type = "button";
      go.addEventListener("click", () => openLesson(next.exp.id));
    } else {
      const t = el("div", "continue-text", cont);
      el("h2", null, t, "全ステージクリア！");
      const improve = FLAT.filter(f => state.done[f.exp.id].stars < 3);
      if (improve.length) el("button", "btn primary small", cont, "星3つを目指す").onclick = () => {
        $("#level-filter").value = "improve"; findLevels();
      };
    }

    C.modules.forEach((m, mi) => {
      const ud = shade(m.color, -0.22);
      const done = m.experiments.filter(e => state.done[e.id]).length;
      const chip = el("button", "unit-chip" + (done === m.experiments.length ? " done" : ""), nav);
      chip.type = "button"; chip.style.setProperty("--u", m.color);
      el("i", null, chip);
      chip.appendChild(document.createTextNode(m.title));
      el("small", null, chip, done + "/" + m.experiments.length);
      chip.addEventListener("click", () => { const u = document.getElementById("unit-" + m.id); if (u) u.scrollIntoView({ behavior: "smooth", block: "start" }); });

      const unit = el("section", "unit", units);
      unit.id = "unit-" + m.id;
      unit.style.setProperty("--u", m.color); unit.style.setProperty("--ud", ud);
      unit.style.setProperty("--u-ink", shade(m.color, -0.45));
      unit.style.setProperty("--uh", shade(m.color, -0.3));
      const head = el("div", "unit-head", unit);
      const body = el("div", "unit-body", head);
      el("div", "unit-kicker", body, "第 " + (mi + 1) + " 単元 · " + m.track);
      el("h2", null, body, m.title);
      el("p", null, body, m.intro);
      const meter = el("div", "unit-meter", head);
      meter.style.setProperty("--p", Math.round(done / m.experiments.length * 100) + "%");
      el("span", null, meter, done + "/" + m.experiments.length);

      const path = el("div", "path", unit);
      m.experiments.forEach((exp, i) => {
        const wrap = el("div", "node-wrap", path);
        wrap.dataset.id = exp.id;
        wrap.style.setProperty("--dx", Math.round(Math.sin(i * 0.9) * 70) + "px");
        const rec = state.done[exp.id];
        const isNext = next && next.exp.id === exp.id;
        const node = el("button", "node " + (rec ? "done" : isNext ? "next" : "fresh"), wrap);
        node.type = "button";
        node.setAttribute("aria-label", exp.title + (rec ? "（クリア済み、" + rec.stars + " つ星）" : ""));
        node.innerHTML = rec ? ICONS.check : [ICONS.flask, ICONS.chart, ICONS.book][i % 3];
        node.setAttribute("aria-haspopup", "dialog");
        node.addEventListener("click", e => { e.stopPropagation(); togglePop(wrap, exp, m, rec, isNext); });
        if (isNext) { wrap.classList.add("has-bubble"); el("div", "node-bubble", wrap, Object.keys(state.done).length ? "次のステージ" : "スタート"); }
        el("div", "node-label", wrap, exp.title);
        if (rec) {
          const st = el("div", "node-stars", wrap);
          for (let s = 0; s < 3; s++) { st.insertAdjacentHTML("beforeend", STAR); if (s < rec.stars) st.lastChild.classList.add("on"); }
        }
      });
    });
    renderStats(); findLevels();
  }

  /*
   * 點節點先跳出說明卡，按卡上的「開始」才進關。
   * 以前一點就直接進關，在地圖上捲動、瀏覽時很容易誤觸，也沒有機會先看這一關是什麼。
   */
  function closePop() {
    document.querySelectorAll(".node-pop").forEach(n => n.remove());
    document.querySelectorAll(".node-wrap.open").forEach(n => n.classList.remove("open"));
  }
  function togglePop(wrap, exp, m, rec, isNext) {
    const wasOpen = wrap.classList.contains("open");
    closePop();
    if (wasOpen) return;
    wrap.classList.add("open");
    const pop = el("div", "node-pop" + (rec ? " done" : ""), wrap);
    pop.setAttribute("role", "dialog"); pop.setAttribute("aria-label", exp.title);
    pop.addEventListener("click", e => e.stopPropagation());
    el("h3", null, pop, exp.title);
    if (rec) {
      const st = el("div", "node-pop-stars", pop);
      for (let s = 0; s < 3; s++) { st.insertAdjacentHTML("beforeend", STAR); if (s < rec.stars) st.lastChild.classList.add("on"); }
      el("p", null, pop, rec.stars < 3 ? "もう一度やって、星 3 つを目指そう" : "星 3 つ取れています。復習にもう一度やってもかまいません。");
    } else {
      el("p", null, pop, m.title + " · 第 " + (m.experiments.indexOf(exp) + 1) + " / " + m.experiments.length + " ステージ" + (isNext ? "" : "（順番を飛ばして挑戦できます）"));
    }
    const go = el("button", "btn", pop, runs.has(exp.id) ? "続ける" : rec ? "もう一度" : "スタート");
    go.type = "button";
    go.addEventListener("click", () => { closePop(); openLesson(exp.id); });
    setTimeout(() => go.focus({ preventScroll: true }), 30);
    // 卡片在畫面外時捲進來
    requestAnimationFrame(() => {
      const r = pop.getBoundingClientRect();
      if (r.bottom > window.innerHeight - 12) window.scrollBy({ top: r.bottom - window.innerHeight + 24, behavior: "smooth" });
    });
  }
  document.addEventListener("click", closePop);
  document.addEventListener("keydown", e => { if (e.key === "Escape" && lesson.hidden) closePop(); });

  /* 回到地圖時：剛過的關卡跳一下、星星一顆顆亮起、下一關解鎖，底部提示可直接接著玩 */
  function celebrateOnMap(info) {
    const wrap = document.querySelector('.node-wrap[data-id="' + CSS.escape(info.id) + '"]');
    if (!wrap) return;
    wrap.scrollIntoView({ block: "center", behavior: "instant" in document.documentElement.style ? "instant" : "auto" });
    const node = wrap.querySelector(".node");
    wrap.classList.add("celebrate");
    if (node) node.classList.add("celebrate");
    const nx = info.nextId && document.querySelector('.node-wrap[data-id="' + CSS.escape(info.nextId) + '"]');
    if (nx && info.firstTime) nx.classList.add("unlock");
    setTimeout(() => { wrap.classList.remove("celebrate"); if (node) node.classList.remove("celebrate"); if (nx) nx.classList.remove("unlock"); }, 2600);
    showToast(info);
  }
  let toastTimer = 0;
  function showToast(info) {
    document.querySelectorAll(".toast").forEach(t => t.remove());
    clearTimeout(toastTimer);
    const nf = info.nextId && byId[info.nextId];
    const t = el("div", "toast", document.body);
    t.setAttribute("role", "status");
    const ic = el("span", "toast-ic", t); ic.innerHTML = STAR;
    const tx = el("div", "toast-txt", t);
    el("b", null, tx, "「" + byId[info.id].exp.title + "」" + info.stars + " つ星でクリア");
    el("span", null, tx, nf ? (info.firstTime ? "次のステージが開きました：" : "次のステージ：") + nf.exp.title : "+" + info.gained + " XP");
    if (nf) {
      const b = el("button", "btn primary small", t, "次のステージ");
      b.type = "button";
      b.addEventListener("click", () => { t.remove(); openLesson(nf.exp.id); });
    }
    toastTimer = setTimeout(() => { t.classList.add("out"); setTimeout(() => t.remove(), 320); }, 6000);
  }

  /* ------------------------------ 錯題本 ------------------------------ */
  function renderReview() {
    const list = $("#review-list"); list.innerHTML = "";
    const records = visibleMistakes();
    if (!records.length) { el("div", "review-empty", list, "まちがえた問題はまだありません。まちがえると自動でここに入ります。"); return; }
    const groups = SAFE.dict();
    records.forEach(m => { (groups[m.id] = groups[m.id] || []).push(m); });
    const set = records.filter(m => m.item).reverse().slice(0, 5);
    if (set.length > 1) {
      const b = el("button", "btn primary review-set", list, "まずは " + set.length + " 問");
      b.onclick = () => openReview(set);
    }
    Object.keys(groups).forEach(id => {
      const f = byId[id]; if (!f) return;
      const g = el("article", "review-group", list);
      const h = el("div", "review-group-head", g);
      el("h2", null, h, f.exp.title);
      const redo = el("button", "btn blue small", h, "このステージをやり直す");
      redo.type = "button"; redo.addEventListener("click", () => openLesson(id));
      groups[id].forEach(m => {
        const it = el("div", "review-item", g);
        el("span", "review-kind", it, m.kind);
        if (m.item?.scenario) el("p", "review-x", it, m.item.scenario);
        el("p", "review-q", it, m.prompt);
        if (m.item?.table) renderTable(m.item.table, it);
        const controls = el("div", "review-controls", it);
        if (m.item) {
          const retry = el("button", "btn small", controls, "この問題に再挑戦");
          retry.onclick = () => openReview([m]);
        }
        const details = el("details", "", controls);
        el("summary", "", details, "解答を見る");
        if (m.tried) el("p", "review-x", details, "前回の解答" + " · " + m.tried);
        el("p", "review-a", details, "正解：" + m.answer);
        if (m.explain) el("p", "review-x", details, m.explain);
        if (!m.item) {
          const old = el("button", "btn small", details, "復習を終えて一覧から削除");
          old.onclick = () => {
            sync();
            state.mistakes = state.mistakes.filter(r => r.item || r.id !== m.id || r.prompt !== m.prompt);
            save(); renderStats(); renderReview();
          };
        }
      });
    });
  }

  function showView(name) {
    document.querySelectorAll(".tab").forEach(t => {
      t.classList.toggle("active", t.dataset.view === name);
      t.setAttribute("aria-pressed", String(t.dataset.view === name));
    });
    $("#view-map").hidden = name !== "map";
    $("#view-review").hidden = name !== "review";
    if (name === "review") renderReview(); else renderMap();
    window.scrollTo(0, 0);
  }
  document.querySelectorAll(".tab").forEach(t => t.addEventListener("click", () => {
    const hash = t.dataset.view === "review" ? "#review" : "";
    if (hash !== location.hash) history.pushState(null, "", location.pathname + location.search + hash);
    showView(t.dataset.view);
  }));

  /* =======================================================================
     出題
     ======================================================================= */
  const KIND = {
    predict: ["predict", "場面の予想", '<svg viewBox="0 0 24 24"><path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z"/></svg>'],
    lab: ["lab", "実験の調整", ICONS.flask.replace("<svg ", '<svg ')],
    data: ["data", "データの読み取り", ICONS.chart],
    scenario: ["scenario", "場面の問題", '<svg viewBox="0 0 24 24"><path d="M4 5h16v11H8l-4 4z"/></svg>'],
    calc: ["calc", "計算問題", '<svg viewBox="0 0 24 24"><rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 7h8M8 12h2M12 12h2M8 16h2M12 16h2M16 12v4"/></svg>'],
    reason: ["concept", "推論の問題", '<svg viewBox="0 0 24 24"><path d="M4 12h6M14 12h6M7 9v6M17 9v6"/></svg>'],
    concept: ["concept", "考え方の問題", ICONS.book]
  };

  const NICE = [[1, "比例"], [2, "2 乗に比例"], [0.5, "平方根に比例"], [-1, "反比例"], [-2, "2 乗に反比例"], [-0.5, "平方根に反比例"], [3, "3 乗に比例"]];
  function niceExponent(e) {
    if (e == null || !isFinite(e)) return null;
    const hit = NICE.find(([n]) => Math.abs(e - n) < 0.06);
    return hit ? hit[0] : null;
  }
  const relWord = (n, y, x) => {
    const hit = NICE.find(([k]) => k === n);
    if (n === 1) return "「" + y + "」は「" + x + "」に比例";
    if (n === -1) return "「" + y + "」は「" + x + "」に反比例";
    if (n === 2) return "「" + y + "」は「" + x + "」の 2 乗に比例";
    if (n === -2) return "「" + y + "」は「" + x + "」の 2 乗に反比例";
    if (n === 0.5) return "「" + y + "」は「" + x + "」の平方根に比例";
    if (n === -0.5) return "「" + y + "」は「" + x + "」の平方根に反比例";
    if (n === 3) return "「" + y + "」は「" + x + "」の 3 乗に比例";
    return hit ? hit[1] : "";
  };
  const factorText = f => {
    if (Math.abs(f - 1) < 1e-9) return "変わらない";
    if (f > 1) return "" + fmt(f) + " 倍";
    const inv = 1 / f;
    return Math.abs(inv - Math.round(inv)) < 1e-6 ? "はじめの 1/" + Math.round(inv) : "" + fmt(f) + " 倍";
  };
  const firstSentence = text => { const s = String(text || "").split(/[。；]/)[0]; return s ? s + "。" : ""; };

  function buildItems(f, S) {
    const { exp, mod } = f;
    const items = [];
    // 「模型判讀」「狀態」這類讀數是文字判定，不是可以拿來出題的物理量
    const qualitative = /判讀|狀態|判定|模式|提示|結論|是否|^ を比べよう。二つの値の間にあるかな？$|^4 人がそれぞれ「シミュレーションを見てわかったこと」を 1 文で書きました。「$|^τ = Iα は運動方程式の回転版です。慣性モーメントが大きいほど、回転の状態を変えにくくなります。$|^いくつかのデータをとってから読み取る$|^うなりが最も遅い設定を探し、両隣では速くなるか確かめよう。$|^このまとめを消しました$|^つり合いの判断$|^つり合いは、力のモーメントの合計が 0 かどうかで判断する$|^ねじれ角が引力に比例するか各回の値でどう調べる？$|^ばね振り子がつり合いの位置を通る瞬間、エネルギーの状態はどうなっていますか？$|^ひとことでまとめると$|^まず 2 つの物体をひとまとめにして a を求め、f = m₁a で静止摩擦力が足りるか確かめます。$|^まず二つの力の水平成分の向きを確かめよう。$|^まず系が熱を吸収するのか放出するのかを区別し、状態量を 1 つ変えて温度・圧力・体積・エネルギーを見比べます。$|^まず系と基準面を決めます。摩擦や外力、弾性力があるときに、そのまま力学的エネルギー保存則を使えるかを判断します。$|^もう一方の枝にかかる電圧も変わったかを確かめて。$|^わからないときはヒント$|^エネルギーの大きさ、波長、量子数を変えて、測定値にしきい値があるか、とびとびになるか、確率的に散らばるかを見ます。$|^オフラインの状態を確認しています…$|^グラフの読み取り$|^コイルを近づけ、中央が山になるか見てみよう。$|^データから保存や状態の変化を読み解く$|^データの読み取り$|^パラメータを 1 つ動かし、変化を見てから公式に戻って読み解きます。$|^ヒント $|^ヒント$|^ヒントがほしい$|^ヒントはここまで$|^ヒントはこれで全部です$|^ヒントをもう一つ$|^ヒントを見る$|^ヒント：$|^フル表示$|^フル表示に戻す：課題、手順、読み取りのヒントなどを表示します$|^フル表示に戻す：課題や読み取りのヒントなどを表示します$|^メーターの測定範囲の状態$|^モデルの読み取り$|^モード$|^両方点灯したら左のランプを押そう。右も消えるだろうか。$|^二つの振動子を結ぶばねが硬いほど、同位相と逆位相の振動数の差が広がり、エネルギーの往復が速くなる。$|^二本の糸の鉛直成分からつり合いをどう確かめる？$|^二本の間隔が変わるかどうかを確かめ、回路の磁束を考えて。$|^位置は合った。速度がゼロか確かめよう。$|^低電圧で回転しているかどうかはどの値でわかる？$|^何度も振動してから自然に止まる状態$|^何度も測ると統計的なばらつきが読み取れる$|^作者が用意した最初の状態に戻します$|^使うときは名前、元のリンク、ライセンスのリンクを残し、内容を変えたかどうかも書いてください。$|^保存する$|^傾いたカーブでは、垂直抗力の水平成分が向心力になります。速さと傾きの角度を変えて、すべるかどうかを判断します。$|^元の波の山と紫の複製波の谷が重なるか確かめ、加算を有効にしよう。$|^元素と電子総数を選び、指定の正味電荷を再現する。安定性は問わず、電荷だけを数える。$|^先に文字式で未知量を求め、数値を代入して単位が正しく約分できるか確かめよう。$|^光源の明るさと距離は分けて考える$|^入熱は仕事と排熱に分かれる。内部エネルギーが戻っても他の状態まで戻るとは限らない。$|^公開モードです。検索エンジンがすべての内容をインデックスできます。$|^内部エネルギーは状態量$|^再生して、エネルギーの合計が保存されるか見てください。摩擦や非弾性衝突があると合計は減ります。$|^再生中にパラメータを変えると、いまの状態から続きます。「リセット」で最初に戻ります。$|^出典を書き、このページか元のサイトへのリンクを付け、改変したかどうかを書いてください。$|^分布とグラフから量子的な現象を読み解く$|^判断の結果$|^前の測定と同じ圧力で、水だけを 0\.1 L 減らそう。初期の合力は逆向きになるかな。$|^力の判断$|^動きの判断$|^区間ごとに制動で同じ比率を掛けるモデル。いつ入れるかで中間の条件が変わる。$|^単位質量当たりの力学的エネルギーから軌道が閉じるかわかる？$|^単元データが見つかりません。js\/curriculum\.js を確認してください。$|^厚さが同じで向きが反対でもずれるなら、屈折角が同じか確認しよう。$|^可視光で原子が電離するかを記録しよう。それより波長の長い電磁波と短い電磁波でも比べてみよう。$|^台との接続を保とう。引き戻すと高さも一緒に戻るだろうか。$|^同じ時刻の運動エネルギー、位置エネルギー、失われたエネルギーを追いかけて、合計が一定かどうかを比べます。$|^回路の状態を変えてメーターを読む$|^壁にはたらく静止摩擦力$|^外部磁場を反対側に回すと磁針も同じ角度だけ回る？$|^大学の熱力学：状態方程式、エントロピー、不可逆過程$|^失われるエネルギーの量が多いほど効率は低いと言える？$|^学習の状況$|^定規は距離を測るだけで光を平行にはしない。金色の破線が緑の線と重なるか見よう。$|^実験台に戻ってその条件だけを変えよう。二つの測定値を比べると、問題の条件に合うかな？$|^家電を同時に使うとき、模型の回路の過負荷をどう判断する？$|^対応する波長のほかに発光の有無を決めるのは何？$|^干渉の状態$|^平均、ばらつき、残差で読み解く$|^床板は替えない。共振時の値を比べ、高い振動数での値も変わったか確かめよう。$|^底辺の中央で下弦材を切り替えよう。スパンを固定し、頂点を上げると圧縮力と水平力はどうなる？$|^振り子が同じ状態に戻ったと、位置と向きからどう分かる？$|^推力の設定を保ち、全質量だけを変えよう。合力を前の測定と比べよう。$|^摩擦係数を 0 にします。物体は力がなくても等速のままで、もともとの運動の状態を続けます。$|^操作のヒント：$|^支点の力には腕の長さがない。左右のモーメントが打ち消し合えばつり合う。$|^方向の変化 Δθ は幾何で決まる。入射角が今の臨界角より大きいか確認しよう。$|^時間も確認し、加熱しすぎたら交換しよう。$|^最下点で右向きの短い力を 2 回続けて加え、速さが 2 m\/s に戻るか調べよう。$|^横に並んだ。矢印も同じ長さだろうか。$|^次のヒント$|^次のヒント（$|^正解です。次はヒントなしで試してみてください。$|^気体の状態$|^水面で二つの圧力計が何を示すかに注目。$|^法線から入射角を測る。曲がりが正しいとき界面の上に光が漏れるか見よう。$|^波長は約550 nm、光子1個のエネルギーは約2\.26 eVです。非電離放射線と表示されます。$|^流速が最も小さいときのレイノルズ数と流れの状態は？$|^減衰が小さい（減衰振動の）とき、振動子の振幅と周期は時間とともにどう変わりますか？$|^温度は状態を表し、熱量は温度差によって移るエネルギー$|^温度は系の状態を表す量で、熱量はエネルギーが系の境界をこえて移る形の 1 つです。$|^滑り出す直前に合力の有無をどの値から判断する？$|^演示モード$|^潜熱は状態を変えるのに使われる$|^物体はいまの状態を保とうとする$|^状態$|^目標に達すると自動でクリアになります。$|^直列の計器が電流を止めていないか調べよう。$|^空気中の光を水中へ延ばすと、交点は硬貨より浅いかな。$|^箔が開くとき全電荷も変わるか観察しよう。$|^系の状態と範囲を決める$|^系の範囲を決めてから、状態量を 1 つだけ変え、熱量と温度を追いかけます。$|^練習モード · そろう目盛りに印をつけません$|^自動車のサスペンション（ショックアブソーバー）の設計で、いちばん望ましい減衰の状態はどれですか？$|^色札を Y の小さい順に並べ、3成分の合計順と同じになるか確かめよう。$|^衝突の前と後で速度と向きを比べます。どこまでを系とするか決めてから、合計が変わるかどうかを見ます。$|^説明モード · そろう目盛りに印をつけています$|^課題の説明、グラフの読み方のヒント、一歩ずつのガイド付き$|^距離センサーは一定時間ごとに人や台車の位置を記録します。そのまま位置－時間グラフが得られ、傾きから速度を読み取れます。$|^速度の矢印と2枚の通過方向を確認しよう。$|^運動の様子$|^運動エネルギーの損失を調べるため衝突前に何を記録する？$|^選択問題 · エネルギーの状態$|^選択問題 · グラフの読み取り$|^選択問題 · スペクトルの読み取り$|^選択問題 · 保存則の判断$|^選択問題 · 実験の読み取り$|^選択問題 · 比べて判断$|^選択問題 · 端での状態$|^選択問題 · 考え方の判断$|^選択問題 · 記号の読み取り$|^選択問題 · 誤差の読み取り$|^選択肢を2つ除外しました。ヒントを使って残りの選択肢を説明してみてください。$|^間隔を変え、中の電荷の符号と大きさを特定する。$|^電圧の磁場依存性から符号付き感度を特定する。$|^電池を外した後の電気量を確かめてから、静電容量を比べて。$|^頂点の速さと限界値を比べると糸が張るか判断できる？$|^２種類以上のトルクで慣性モーメントを特定しよう。$/;
    // 只拿畫面上能操作的數值刻度出題。具名刻度（例如元素名）不能讓學生「調到 3」。
    const rels = S ? S.relations.filter(r => {
      const x = S.sliders[r.s], y = S.readouts[r.r];
      return x && y && !x.off && !x.named && !qualitative.test(y.label) && r.xs.length === r.ys.length &&
        r.xs.length >= 2 && r.xs.every(Number.isFinite) && r.ys.every(Number.isFinite);
    }) : [];
    const X = r => S.sliders[r.s], Y = r => S.readouts[r.r];
    const mono = rels.filter(r => (r.direction === "up" || r.direction === "down") && r.relative > 0.08)
      .sort((a, b) => b.relative - a.relative);
    const primary = S && S.relations[S.primary];
    // 曲線看似冪次不代表真的成比例，例如折射角與折射率並不成反比。
    // 再用每一筆原始數值檢查 y = Cxⁿ，不能只看對數回歸的斜率。
    function verifiedPower(r) {
      const n = niceExponent(r.exponent);
      if (n == null || r.xs.some(x => x < 0 || (!x && n < 0)) || new Set(r.xs).size < 3) return null;
      const i = r.xs.findIndex(x => x > 0);
      const c = r.ys[i] / Math.pow(r.xs[i], n);
      if (!(c > 0 && Number.isFinite(c))) return null;
      return r.xs.every((x, j) => Math.abs(c * Math.pow(x, n) - r.ys[j]) <= Math.abs(r.ys[j]) * 1e-5) ? n : null;
    }

    /* ① 情境預測：以探測引擎量到的主關係出題，先承諾、做完再揭曉 */
    // 只用「會變」的關係出預測題：暫停在 t=0 量到的「不變」常常只是還沒開始動（例如 v 還等於 v₀），
    // 拿來問「會怎麼變」會教錯觀念。
    const pr = mono.includes(primary) ? primary : mono[0];
    const ask = S && S.ask;
    const flat = !pr && !ask && rels.includes(primary) && primary.direction === "flat" ? primary : null;
    let prediction = null;
    if (!ask && (pr || flat)) {
      const rel = pr || flat, x = X(rel), y = Y(rel);
      const correct = rel.direction === "up" ? 0 : rel.direction === "down" ? 1 : 2;
      prediction = { rel, correct };
      items.push({
        kind: "predict", noPenalty: true,
        title: exp.title,
        prompt: "まず予想：「" + x.label + "」を " + settingText(rel.xs[0], x) + " から " + settingText(rel.xs[rel.xs.length - 1], x) + " にすると、「" + y.label + "」はどう変わりますか？",
        note: "外れても減点はありません。次に実験台で確かめます。",
        options: ["大きくなる", "小さくなる", "ほとんど変わらない"], fixedOrder: true, correct, prediction
      });
    }

    /* 量不到「一個量帶著一個量變」的實驗，問題是自己寫的（發射、記錄好幾筆、換磁極這一類） */
    if (ask) {
      prediction = { ask, correct: ask.ok };
      items.push({
        kind: "predict", noPenalty: true, title: exp.title,      // 不放 concept 的第一句：這幾個實驗那一句常常就是答案
        prompt: "まず予想：" + ask.q, note: "外れても減点はありません。次に実験台で確かめます。",
        options: ask.a, fixedOrder: true, correct: ask.ok, prediction
      });
    }

    /* ② 調整實驗題：把讀數調到目標值 */
    const target = ask && ask.run ? null : pr || rels.find(r => r.direction === "peak" && r.relative > 0.08);
    if (target) {
      const x = X(target), y = Y(target);
      // 「調到最大」題：若預設就已經在最大值（例如磁力的夾角預設 90°），改出指定值題，免得一進來就過關
      const startY = S.current ? S.current[target.r] : null;
      const range = target.max - target.min;
      const peakTol = range * 0.01;
      if (target.direction === "peak" && target.max > 0 && startY < target.max - peakTol) {
        items.push({ kind: "lab", mode: "peak", rel: target, title: "「" + y.label + "」を最大にする",
          goal: "「" + x.label + "」を調整して、「" + y.label + "」が最大になる設定を見つけます（最大およそ " + withUnit(target.max, y.unit) + "）。",
          test: v => Number.isFinite(v) && v >= target.max - peakTol, targetValue: target.max,
          targetX: target.xs[target.ys.indexOf(target.max)], tol: peakTol, prediction });
      } else {
        /*
         * 目標一定要「只動這一根就調得到」。
         *
         * 第一版取行程 30% / 70% 的內插值再四捨五入成好看的數字，自動逐關驗證後發現
         * 185 個調整題有 52 個調不到：步進器、整數滑桿（諧波 n、匝數）一格一格跳，
         * 內插出來的值剛好落在兩格之間。改成直接用探測時滑桿真的停過的取樣點——
         * 那個讀數是模型在可達的設定下實際算出來的，一定調得到。
         * 取樣點選離預設值最遠的內側點（不選端點，避免「拉到底」就過關）。
         */
        // 大跨度反比曲線不可用全量程下限當容差，否則 17 kPa 的題目會放行 49 kPa。
        const candidates = target.ys.map((v, k) => {
          const g = Number(v.toPrecision(3));
          const tol = Number(((g === 0 ? range * 0.001 : Math.min(Math.abs(g), range) * 0.025)).toPrecision(2));
          return { k, g, tol, edge: k === 0 || k === target.ys.length - 1,
            // 優先避開一整段都讀到同一數值的區間，例如還沒有光電子時的零動能。
            plateau: v === target.ys[k - 1] || v === target.ys[k + 1],
            gap: Number.isFinite(startY) ? Math.abs(g - startY) : Math.abs(x.initial - target.xs[k]) };
        }).filter(o => target.xs[o.k] !== x.initial && Math.abs(target.ys[o.k] - o.g) <= o.tol &&
          (!Number.isFinite(startY) || o.gap > o.tol * 1.5));
        candidates.sort((a, b) => a.edge - b.edge || a.plateau - b.plateau || b.gap - a.gap);
        const chosen = candidates[0];
        if (chosen) {
          const { g: goal, tol } = chosen;
          items.push({ kind: "lab", mode: "target", rel: target, title: "「" + y.label + "」の目標：" + withUnit(goal, y.unit),
            goal: "他の条件は変えずに「" + x.label + "」を調整して、「" + y.label + "」を <b>" + withUnit(goal, y.unit) + "</b> にします（誤差 ±" + withUnit(tol, y.unit) + " 以内）。",
            test: v => Number.isFinite(v) && Math.abs(v - goal) <= tol + Number.EPSILON * Math.abs(goal),
            targetValue: goal, targetX: target.xs[chosen.k], tol, prediction });
        }
      }
    }
    if (S && !items.some(q => q.kind === "lab")) {
      const active = S.sliders.filter(s => !s.off);
      const need = Math.min(2, active.length);
      items.push({ kind: "lab", mode: "explore", title: "実験台を自由に動かす", prediction,
        ask: ask && ask.run ? ask : null, flat, need,
        goal: ask && ask.run ? ask.run : flat ? "次の設定を変えてください。「" + X(flat).label + "」。変える前と後で比べる値は「" + Y(flat).label + "」。"
          : need ? "パラメータを " + need + " 個のパラメーターを動かして、画面の変化を観察してください。" : "実験台をよく見て、何が起きているかつかんでから進みます。" });
    }

    const quiz = [];

    /* ③ 數據判讀：表格數字由模型算出 */
    const dataRel = mono.find(r => verifiedPower(r) != null && r.xs.every(v => v > 0)) || pr;
    if (dataRel && dataRel.xs.length >= 5) {
      const x = X(dataRel), y = Y(dataRel);
      const n = verifiedPower(dataRel);
      if (n != null && dataRel.xs.every(v => v > 0)) {
        const options = shuffle([n, ...shuffle(NICE.map(a => a[0]).filter(k => k !== n && k !== 3)).slice(0, 3)]);
        quiz.push({ kind: "data", title: "データから関係を見つける",
          prompt: "実験台で次のデータを記録しました（ほかの条件は固定）。「" + y.label + "」と「" + x.label + "」の関係に最も近いのはどれですか？",
          table: { head: [x.label + (x.unit ? "（" + x.unit + "）" : ""), y.label + (y.unit ? "（" + y.unit + "）" : "")], rows: dataRel.xs.map((v, i) => [fmt(v), fmt(dataRel.ys[i])]) },
          options: options.map(k => relWord(k, y.label, x.label)), correct: options.indexOf(n),
          explain: "「" + x.label + "」を何倍かにしたとき、「" + y.label + "」が何倍になるかを見ます：" + relWord(n, y.label, x.label) + "。" });
      } else {
        const k = 2;
        const ask = dataRel.xs[k], ans = dataRel.ys[k];
        const span = dataRel.ys[3] - dataRel.ys[1];
        const opts = [ans, dataRel.ys[1] - span, dataRel.ys[3] + span].map(Number);
        const uniq = opts.filter((v, i) => opts.findIndex(w => Math.abs(w - v) < Math.abs(span) * 0.05) === i);
        if (uniq.length === 3 && new Set(opts.map(fmt)).size === 3 &&
            (ans - dataRel.ys[1]) * (ans - dataRel.ys[3]) < 0) {
          const order = shuffle(uniq);
          quiz.push({ kind: "data", title: "データから見積もる",
            prompt: "下の表は実験台で記録したデータです。「" + x.label + "」= " + withUnit(ask, x.unit) + " のとき、「" + y.label + "」はいくつくらいになりそうですか？",
            table: { head: [x.label + (x.unit ? "（" + x.unit + "）" : ""), y.label + (y.unit ? "（" + y.unit + "）" : "")],
              rows: [0, 1, 2, 3, 4].map(i => i === k ? [fmt(ask), "？"] : [fmt(dataRel.xs[i]), fmt(dataRel.ys[i])]), ask: k },
            options: order.map(v => withUnit(v, y.unit)), correct: order.indexOf(uniq[0]),
            explain: "データは単調なので、答えは前後の 2 つの値 " + withUnit(dataRel.ys[1], y.unit) + " と " + withUnit(dataRel.ys[3], y.unit) + " のあいだにあります。" });
        }
      }
    }

    /* ④ 比例推理（有乾淨冪次時） */
    const propRel = mono.find(r => verifiedPower(r) != null && r !== dataRel) || (dataRel && verifiedPower(dataRel) != null ? dataRel : null);
    if (propRel) {
      const n = verifiedPower(propRel);
      const k = Math.abs(n) === 0.5 ? 4 : pick([2, 3]);
      const x = X(propRel), y = Y(propRel);
      const ans = Math.pow(k, n);
      const cand = [ans, Math.pow(k, -n), Math.pow(k, 2 * n), Math.pow(k, n / 2), k, 1];
      const uniq = cand.filter((v, i) => cand.findIndex(w => Math.abs(w - v) < 1e-9) === i).slice(0, 4);
      const order = shuffle(uniq);
      quiz.push({ kind: "reason", title: "比で考える",
        prompt: "ほかの条件は変えずに、「" + x.label + "」だけをはじめの " + k + " 倍にすると、「" + y.label + "」はどうなる？",
        options: order.map(factorText), correct: order.indexOf(ans),
        explain: relWord(n, y.label, x.label) + "。「" + x.label + "」が " + k + " 倍にすると、「" + y.label + "」" + factorText(ans) + "。" });
    }

    /* ⑤ 控制變因：找出「不影響」的那個參數 */
    const inv = S ? S.invariants.map(i => S.relations[i]).find(r => rels.indexOf(r) >= 0) || null : null;
    if (inv && inv.r >= 0 && inv.s >= 0) {
      const y = Y(inv);
      // 干擾項必須確實改變同一個讀數，不能把第二個不變量也列為選項。
      const changing = mono.filter(r => r.r === inv.r && r.s !== inv.s).map(r => r.s);
      if (changing.length >= 2) {
        const opts = shuffle([inv.s, ...shuffle(changing).slice(0, 3)]);
        quiz.push({ kind: "scenario", title: "条件をそろえる",
          prompt: "クラスメートが言いました。「どのパラメータを変えても「" + y.label + "」は変わるよ。」でも、どう動かしても「" + y.label + "」がほとんど変わらないパラメータが 1 つあります。どれですか？",
          options: opts.map(i => S.sliders[i].label), correct: opts.indexOf(inv.s), canPeek: true,
          explain: "実験台で測った結果：「" + S.sliders[inv.s].label + "」を最小から最大まで動かしても、「" + y.label + "」はずっと " + withUnit(inv.first, y.unit) + " くらいのままでした。" });
      } else {
        quiz.push({ kind: "scenario", title: "条件をそろえる",
          prompt: "「" + S.sliders[inv.s].label + "」だけを変えて、ほかの条件は固定します。「" + y.label + "」はどうなりますか？",
          options: ["大きくなる", "小さくなる", "ほとんど変わらない"], fixedOrder: true, correct: 2, canPeek: true,
          explain: "実験台で測った結果：「" + y.label + "」はほとんど「" + S.sliders[inv.s].label + "」の影響を受けません。" });
      }
    }

    /* ⑥ 情境應用：把量到的關係放進一個需要做決定的情境 */
    const scRel = mono.find(r => r.xs.length >= 3 && r.ys.every((v, i) => !i || v !== r.ys[i - 1]));
    if (scRel) {
      const x = X(scRel), y = Y(scRel);
      const wantUp = Math.random() < 0.5;
      const up = scRel.direction === "up";
      const correctText = (wantUp === up ? "「" + x.label + "」を大きくする" : "「" + x.label + "」を小さくする");
      const wrongText = (wantUp === up ? "「" + x.label + "」を小さくする" : "「" + x.label + "」を大きくする");
      const others = [correctText, wrongText];
      const flatSlider = inv && inv.r === scRel.r && inv.s >= 0 ? S.sliders[inv.s] : null;
      if (flatSlider) others.push("「" + flatSlider.label + "」を大きくする");
      others.push("パラメータは何も動かさず、何回もやって平均をとれば" + (wantUp ? "大きくなる" : "小さくなる"));
      const roles = ["科学展のブースで実演している", "実験の授業の準備をしている", "部活動で実験レポートを書いている", "先生の授業の演示を手伝っている"];
      const order = shuffle(others);
      quiz.push({ kind: "scenario", title: "場面の問題",
        prompt: "アンさんは" + pick(roles) + "「" + exp.title + "」。初期設定は「" + x.label + "」= " + settingText(scRel.xs[Math.floor(scRel.xs.length / 2)], x) +
          "。「" + y.label + "」をいまより" + (wantUp ? "大きく" : "小さく") + "したいと思っています。ただし一度に変えられるパラメータは 1 つだけです。効果があるのはどれですか？",
        options: order, correct: order.indexOf(correctText), canPeek: true,
        explain: "実験台で測った結果：「" + x.label + "」を大きくすると「" + y.label + "」が" + (up ? "大きくなる" : "小さくなる") + "。正解は" + correctText + "。平均をとると測定が正確になるだけで、結果そのものは変わりません。" });
    }

    /* ⑦ 主站題庫：逐題撰寫的題目（情境、實驗設計、誤差判讀）與每次數值不同的計算題 */
    (BANK[exp.id] || []).slice(0, 2).forEach(q => {
      const order = shuffle(q.options.map((_, i) => i));
      const isCalc = /計算|^C から各点への横と縦の距離を二乗して足そう。C 自身は除く。$|^三角の支点から各おもりまでの腕の長さを数えよう。反時計回りを正とする。$|^右へ一目盛、上へ一目盛でそれぞれ電位がいくら変わるか調べよう。$|^合成抵抗を求めるとき、電流が通る部品はどれ？$|^最大静止摩擦を超えたら動摩擦で合力を求めよう。$|^膜が同じなら光路差は変わらないが、波長から求める位相差は変わる。$|^電気料金は kWh で数えた電力量で決まる$/.test(q.type || "");
      quiz.push({ kind: isCalc ? "calc" : "scenario", title: (q.type || "").split("·").pop().trim() || "場面の問題",
        prompt: q.prompt, formula: q.formula || "",
        options: order.map(i => q.options[i]), correct: order.indexOf(q.correct), hint: q.hint, explain: q.answer });
    });
    if (buildNumeric) {
      const nq = buildNumeric(exp.id, Math.floor(Math.random() * 1e9));
      if (nq) quiz.push({ kind: "calc", numeric: true, title: "計算問題 · 毎回数値が変わる", prompt: nq.prompt, unit: nq.unit,
        answer: nq.answer, tolerance: nq.tolerance || 0.03, hint: nq.hint, explain: (nq.steps || []).join(" → ") });
    }

    /* 補位：數據不夠出題的實驗，用重點句與公式出觀念題。
       誘答一律取「其他單元」的敘述——同單元的重點常常也適用於本關（例如打點計時器的
       「點距等差增加代表等加速」放在等加速度題裡其實也對），會變成兩個正解。 */
    const far = FLAT.filter(o => o.mod.id !== mod.id);
    const usable = exp.points.filter(p => p && p.length >= 4);
    let added = 0;
    while (quiz.length < 3 && added < 2 && usable.length) {
      const right = usable.splice(Math.floor(Math.random() * usable.length), 1)[0];
      const wrong = shuffle(far).slice(0, 3).map(o => ({ p: pick(o.exp.points), t: o.exp.title }));
      const order = shuffle([{ p: right, ok: true }, ...wrong]);
      if (new Set(order.map(o => o.p)).size < 4) continue;
      quiz.push({ kind: "concept", title: "考え方の問題",
        prompt: "「" + exp.title + "」の実験の結論はどれですか？",
        options: order.map(o => o.p), correct: order.findIndex(o => o.ok),
        explain: "「" + right + "」がこのステージのポイントです。ほかの文はそれぞれ次の実験のものです：" + wrong.map(w => "「" + w.t + "」").join("、") + "。" });
      added++;
    }
    const formula = plainTex(exp.formula);
    if (quiz.length < 3 && formula && formula.length < 70) {
      const wrong = shuffle(far.filter(o => o.exp.formula)).map(o => ({ p: plainTex(o.exp.formula), t: o.exp.title }))
        .filter(o => o.p && o.p.length < 70 && o.p !== formula).slice(0, 3);
      if (wrong.length === 3) {
        const order = shuffle([{ p: formula, ok: true }, ...wrong]);
        quiz.push({ kind: "concept", title: "公式を見分ける",
          prompt: "「" + exp.title + "」で使う関係式はどれですか？",
          options: order.map(o => o.p), correct: order.findIndex(o => o.ok),
          explain: "ほかの 3 つは、それぞれ次の実験のものです：" + wrong.map(w => "「" + w.t + "」").join("、") + "。" });
      }
    }

    // 最多 6 題：先保證每種題型至少一題（計算題常排在最後，不能被截掉），再補滿
    const chosen = [];
    ["data", "reason", "scenario", "calc", "concept"].forEach(k => { const q = (k === "calc" && quiz.find(x => x.numeric)) || quiz.find(x => x.kind === k); if (q) chosen.push(q); });
    quiz.forEach(q => { if (chosen.length < 6 && chosen.indexOf(q) < 0) chosen.push(q); });
    // 題型不要連續重複：把同類題拆開
    const ordered = [];
    const pool = chosen.slice();
    while (pool.length) {
      const last = ordered[ordered.length - 1];
      const idx = pool.findIndex(q => !last || q.kind !== last.kind);
      ordered.push(pool.splice(idx < 0 ? 0 : idx, 1)[0]);
    }
    return items.concat(ordered);
  }

  /* =======================================================================
     關卡執行
     ======================================================================= */
  const L = { f: null, items: [], queue: [], index: 0, total: 0, mistakes: 0, answered: 0, lab: null, ready: false, selected: null, phase: "answer", poll: 0, current: null, predictionPick: null, retried: null, combo: 0, firstSeen: 0, firstRight: 0 };
  const lesson = $("#lesson"), main = $("#lesson-main"), labBox = $("#lesson-lab"), frame = $("#lab-frame");
  const foot = $("#lesson-foot"), feedback = $("#feedback"), btnCheck = $("#btn-check"), btnSkip = $("#btn-skip"), btnAgain = $("#btn-again");
  const comboEl = $("#lesson-combo");
  function setCombo(n) {
    L.combo = n;
    comboEl.hidden = n < 2;
    if (n >= 2) {
      $("#combo-n").textContent = "連続正解 " + n;
      comboEl.classList.remove("bump"); void comboEl.offsetWidth; comboEl.classList.add("bump");
    }
  }

  window.addEventListener("message", e => {
    if (e.origin !== location.origin || e.source !== frame.contentWindow || !e.data || !L.f || L.review) return;
    if (e.data.type === "lab-height") frame.style.height = Math.max(380, Math.min(1400, e.data.height)) + "px";
    if (e.data.type === "lab-ready" && L.f && e.data.id === L.f.exp.id) labReady();
    if (e.data.type === "lab-error" && L.f && e.data.id === L.f.exp.id) labReady(true);
  });

  /*
   * 換 iframe 的網址要用 location.replace：直接改 src 會在瀏覽器歷史多塞一筆，
   * 學生按「上一頁」時退的是 iframe 而不是關卡，看起來像按了沒反應。
   */
  function setFrame(url) {
    try { frame.contentWindow.location.replace(url); } catch (e) { frame.src = url; }
  }

  function start(id) {
    const f = byId[id]; if (!f) return;
    if (lesson.hidden) L.returnTo = document.activeElement;
    sync();
    L.turn = (L.turn || 0) + 1;
    L.review = false; L.practiceOnly = false; L.onLabChange = null; L.evidence = L.labReport = null;
    L.token = Date.now().toString(36) + "-" + Math.random().toString(36).slice(2);
    clearTimeout(L.timeout);
    Object.assign(L, { f, items: [], queue: [], index: 0, total: 0, mistakes: 0, answered: 0, lab: null, ready: false, selected: null, phase: "answer", current: null, predictionPick: null, retried: null, firstSeen: 0, firstRight: 0, finishInfo: null });
    clearInterval(L.poll);
    closePop();
    document.querySelectorAll(".toast, .confetti").forEach(n => n.remove());
    lesson.classList.remove("finished", "answered-good");
    btnAgain.hidden = btnSkip.hidden = btnCheck.hidden = true;
    btnCheck.disabled = true;
    setCombo(0);
    document.body.classList.add("in-lesson");
    lesson.hidden = false;
    $("#app").inert = $(".top").inert = true;
    $("#lesson-close").focus({ preventScroll: true });
    lesson.style.setProperty("--u", f.mod.color);
    main.innerHTML = '<div class="lab-loading"><div><div class="spinner"></div>「' + f.exp.title + '」の実験台を準備しています…</div></div>';
    labBox.hidden = true;
    $(".lab-dock", labBox)?.remove();
    $("#lesson-body").classList.remove("with-lab");
    setFoot("idle");
    $("#lesson-step").textContent = "準備中";
    $("#lesson-bar").style.width = "4%";
    $("#lesson-body").scrollTop = 0;
  }

  function openReview(records) {
    start(records[0].id);
    L.review = true;
    L.items = records.map(m => ({ ...reshuffle(m.item), reviewId: m.id, retry: false, canPeek: false }));
    L.queue = L.items.slice();
    L.total = L.queue.length;
    if (location.hash !== "#review") history.pushState(null, "", "#review");
    next();
  }

  function openLesson(id) {
    const f = byId[id]; if (!f) return;
    start(id);
    L.saved = store.raw(runPrefix + id);
    L.previous = store.object(KEY).done?.[id]?.token;
    if (!temporary) readRun(id);
    frame.style.height = "520px";
    // 畫布高度上限：視窗高扣掉關卡頂欄與實驗台的播放列，整個實驗台一眼看得完
    const maxh = Math.max(240, Math.min(620, window.innerHeight - (window.innerWidth < 960 ? 330 : 240)));
    setFrame("embed.html?id=" + encodeURIComponent(id) + "&theme=light&maxh=" + maxh);
    L.questions = loadQuestions(f.mod.id);
    loadSummaries();
    clearTimeout(L.timeout);
    L.timeout = setTimeout(() => labReady(true), 12000);
    if (SAFE.hashId(location.hash) !== id) history.pushState(null, "", "#" + encodeURIComponent(id));
  }

  function labReady(failed, practiceOnly = false) {
    if (L.ready || !L.f || L.review) return;
    L.ready = true; clearTimeout(L.timeout);
    let S = null;
    try { L.lab = failed ? null : frame.contentWindow.DuoLab || null; S = L.lab ? L.lab.summary : null; } catch (e) { L.lab = null; }
    const run = runs.get(L.f.exp.id);
    const needsLab = !run || run.queue.some(q => q.kind === "lab");
    if (!S && needsLab && !practiceOnly) {
      main.replaceChildren();
      el("h2", "q-title", main, "実験台を開けません").id = "lesson-title";
      el("p", "q-prompt", main, "接続してから再試行するか、先に基礎問題を解きましょう。準備練習では星やXPは増えません。それまでの進み具合は保持されます。");
      const retry = el("button", "btn primary", main, "実験を再試行");
      retry.onclick = () => openLesson(L.f.exp.id);
      const practice = el("button", "btn", main, "先に基礎問題を解く");
      practice.onclick = () => { L.ready = false; labReady(true, true); };
      $("#lesson-step").textContent = "";
      retry.focus(); return;
    }
    L.practiceOnly = practiceOnly;
    // 每次滑桿變動都立刻判定（只靠輪詢的話，快速拖過目標值會被漏掉）
    if (L.lab) { try { L.lab.onChange(() => { if (typeof L.onLabChange === "function") L.onLabChange(); }); } catch (e) {} }
    // 題目檔很小，通常比實驗台早到；網路慢時最多多等 2 秒
    const f = L.f, turn = L.turn;
    Promise.race([L.questions, new Promise(r => setTimeout(r, 2000))]).then(() => {
      if (!L.f || L.turn !== turn) return;                 // 等的時候已經離開這一關
      L.items = buildItems(f, S);
      if (run && !practiceOnly && restore(run)) return;
      L.queue = L.items.slice();
      L.total = L.items.length;
      next();
    });
  }

  function restore(run) {
    // 實驗台用本次模型產生的可驗算目標，其他題保留原題目、數值及選項順序。
    const queue = run.queue.map(item => item.kind === "lab" ? L.items.find(q => q.kind === "lab") : item);
    if (queue.includes(undefined)) return false;
    Object.assign(L, { ...run, queue });
    setCombo(run.combo);
    if (run.phase === "result") {
      main.replaceChildren();
      el("h2", "q-title", main, "前回の解答結果").id = "lesson-title";
      el("p", "q-prompt", main, run.result.prompt);
      if (run.evidence?.at === run.answered || run.result.tips) renderEvidence(main, run.evidence?.at === run.answered);
      $("#lesson-step").textContent = run.answered + " / " + run.total;
      $("#lesson-bar").style.width = Math.round(run.answered / run.total * 100) + "%";
      setFoot(run.result.mode, run.result.title, run.result.text, run.result.tips);
      btnCheck.hidden = btnCheck.disabled = false;
      btnCheck.textContent = "続ける"; btnCheck.focus();
    } else {
      L.restoring = true;
      try { next(run.selected); } finally { L.restoring = false; }
    }
    return true;
  }

  function closeLesson(fromHistory = false) {
    if (L.dismiss) L.dismiss();
    clearInterval(L.poll); clearTimeout(L.timeout);
    L.onLabChange = null;
    lesson.hidden = true; document.body.classList.remove("in-lesson");
    $("#app").inert = $(".top").inert = false;
    setFrame("about:blank");
    const info = L.finishInfo;
    L.f = null; L.finishInfo = null;
    lesson.classList.remove("finished", "answered-good");
    document.querySelectorAll(".confetti").forEach(n => n.remove());
    const reviewing = !$("#view-review").hidden;
    if (!fromHistory) history.replaceState(null, "", location.pathname + location.search + (reviewing ? "#review" : ""));
    if (reviewing) renderReview(); else renderMap();
    if (info && !reviewing) requestAnimationFrame(() => celebrateOnMap(info));
    else (L.returnTo?.isConnected && L.returnTo !== document.body ? L.returnTo :
      reviewing ? $('.tab[data-view="review"]') : $("#continue-card button") || finder).focus({ preventScroll: true });
  }
  /* 離開確認：用自己的底部面板取代瀏覽器的 confirm（confirm 會凍結畫面，在手機上也很突兀） */
  function confirmLeave() {
    if (document.querySelector(".sheet-backdrop")) return;
    const back = el("div", "sheet-backdrop", document.body);
    const sh = el("div", "sheet", back);
    sh.setAttribute("role", "alertdialog"); sh.setAttribute("aria-modal", "true"); sh.setAttribute("aria-labelledby", "sheet-title");
    el("h3", null, sh, "ひと休みしますか？").id = "sheet-title";
    el("p", null, sh, temporary ? "進み具合はこのタブでのみ保持されます。" : "この端末に保存しました。次回はここから再開できます。");
    const stay = el("button", "btn primary", sh, "続ける"); stay.type = "button";
    const leave = el("button", "btn ghost", sh, "このステージを出る"); leave.type = "button";
    lesson.inert = true;
    const done = L.dismiss = () => { back.remove(); L.dismiss = null; lesson.inert = false; $("#lesson-close").focus(); document.removeEventListener("keydown", onKey, true); };
    const onKey = e => { if (e.key === "Escape") { e.stopPropagation(); e.preventDefault(); done(); } };
    document.addEventListener("keydown", onKey, true);
    stay.addEventListener("click", done);
    back.addEventListener("click", e => { if (e.target === back) done(); });
    leave.addEventListener("click", () => { done(); closeLesson(); });
    setTimeout(() => stay.focus(), 30);
  }
  $("#lesson-close").addEventListener("click", () => {
    if (L.review || L.practiceOnly || L.phase === "done" || L.answered === 0) closeLesson(); else confirmLeave();
  });

  function setFoot(mode, title, text, tips) {
    if (L.phase === "result" && L.current && mode !== "idle") {
      L.feedback = { mode, title: title || "", text: text || "", prompt: L.current.prompt || L.current.title, tips };
      // 答錯時必須等補題排進佇列後再存。
      queueMicrotask(remember);
    }
    foot.hidden = false;
    foot.className = "lesson-foot" + (mode === "good" ? " good" : mode === "bad" ? " bad" : mode === "info" ? " info" : "");
    feedback.innerHTML = "";
    feedback.scrollTop = 0;
    if (title) {
      const h = el("h4", null, feedback);
      h.innerHTML = mode === "good" ? '<svg viewBox="0 0 24 24"><path d="M5 12l5 5 9-10"/></svg>' : mode === "bad" ? '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg>' : '<svg viewBox="0 0 24 24"><path d="M12 8v5M12 16.5v.5"/></svg>';
      h.appendChild(document.createTextNode(title));
    }
    if (text) el("p", null, feedback, text);
    if (tips) {
      const [hint, answer, explain] = tips;
      const nextTip = el("button", "feedback-hint", feedback, "ヒントをもう一つ");
      nextTip.type = "button";
      nextTip.onclick = () => {
        $("p", feedback).textContent = hint;
        nextTip.textContent = "解答を見る";
        nextTip.onclick = () => {
          $(".choices", main)?.children[L.current?.correct]?.classList.add("right");
          setFoot("bad", answer, explain);
          btnCheck.focus({ preventScroll: true });
        };
      };
    }
  }
  function updateProgress() {
    const doneCount = L.total - L.queue.length;
    $("#lesson-bar").style.width = Math.max(4, Math.round(doneCount / Math.max(1, L.total) * 100)) + "%";
    $("#lesson-step").textContent = Math.min(L.total, doneCount + 1) + " / " + L.total;
  }

  function next(selected = null) {
    clearInterval(L.poll);
    L.onLabChange = null;
    updateProgress();
    const item = L.queue.shift();
    if (!item) return finish();
    L.current = item; L.selected = null; L.phase = "answer";
    if (L.review) L.f = byId[item.reviewId];
    $("#lesson-body").scrollTop = 0;
    remember();
    main.innerHTML = "";
    setFoot("idle");
    btnSkip.hidden = true;
    btnAgain.hidden = true;
    btnCheck.hidden = false;
    btnCheck.textContent = "答え合わせ"; btnCheck.disabled = true;
    lesson.classList.remove("answered-good");
    const [cls, label, icon] = KIND[item.kind] || KIND.concept;
    const kind = el("span", "q-kind " + cls, main);
    kind.innerHTML = icon; kind.appendChild(document.createTextNode((L.review ? L.f.exp.title + " · " : L.practiceOnly ? "準備練習" + " · " : "") + (item.retry ? label + " · もう一度" : label)));
    el("h2", "q-title", main, item.kind === "lab" ? L.f.exp.title : item.title);
    main.querySelector(".q-title").id = "lesson-title";
    main.querySelector(".q-title").tabIndex = -1;
    main.querySelector(".q-title").focus({ preventScroll: true });

    const withLab = item.kind === "lab";
    $(".lab-dock", labBox)?.remove();
    labBox.hidden = !withLab;
    $("#lesson-body").classList.toggle("with-lab", withLab);
    if (withLab) return renderLab(item);

    // 舊存檔的預測題可能帶有直接說出結論的概念句。
    if (item.kind === "predict") {
      const route = el("ol", "trial-path", main);
      ["予想", "比べて観察", "目標達成", "まとめ"].forEach(label => el("li", null, route, label));
    } else if (item.scenario) {
      const sc = el("div", "q-scenario", main);
      el("span", "q-scenario-mark", sc, String(L.f.mi + 1));
      el("div", null, sc, item.scenario);
    }
    el("p", "q-prompt", main, item.prompt);
    if (item.formula) el("div", "q-formula", main).innerHTML = window.PhysicsLabFormula.rich(item.formula);
    if (item.note) el("p", "q-note", main, item.note);
    if (item.table) renderTable(item.table);

    if (item.numeric) {
      const row = el("div", "num-row", main);
      const input = el("input", "num-input", row);
      input.type = "text"; input.inputMode = "decimal"; input.autocomplete = "off"; input.placeholder = "数値を入力";
      input.setAttribute("aria-label", "あなたの答え");
      el("span", "num-unit", row, item.unit || "");
      input.maxLength = 80;
      const read = () => {
        L.selected = input.value.trim(); btnCheck.disabled = !L.selected;
        if (input.hasAttribute("aria-invalid")) { input.removeAttribute("aria-invalid"); setFoot("idle"); }
        remember();
      };
      input.addEventListener("input", read);
      if (typeof selected === "string") { input.value = selected; read(); }
      if (!matchMedia("(pointer: coarse)").matches) input.focus({ preventScroll: true });
    } else {
      const box = el("div", "choices", main);
      box.setAttribute("role", "radiogroup");
      box.setAttribute("aria-label", item.prompt);
      item.options.forEach((opt, i) => {
        const b = el("button", "choice", box);
        b.type = "button"; b.setAttribute("role", "radio"); b.setAttribute("aria-checked", "false");
        el("span", "choice-key", b, String(i + 1));
        el("span", "choice-text", b, opt);
        b.addEventListener("click", () => selectChoice(i));
        b.addEventListener("keydown", e => {
          const dir = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
          if (!dir || L.phase !== "answer") return;
          e.preventDefault();
          const k = (i + dir + item.options.length) % item.options.length;
          selectChoice(k); box.children[k].focus();
        });
      });
      if (Number.isInteger(selected)) selectChoice(selected);
    }
    if (item.canPeek && L.lab) {
      const peek = el("button", "btn small peek", main, "実験台を見る");
      peek.type = "button";
      peek.addEventListener("click", () => {
        const on = labBox.hidden;
        labBox.hidden = !on; $("#lesson-body").classList.toggle("with-lab", on);
        peek.textContent = on ? "実験台をしまう" : "実験台を見る";
      });
    }
  }

  function renderTable(t, parent = main) {
    const table = el("table", "data", parent);
    const tr = el("tr", null, el("thead", null, table));
    t.head.forEach(h => el("th", null, tr, h));
    const tb = el("tbody", null, table);
    t.rows.forEach((r, i) => {
      const row = el("tr", null, tb);
      r.forEach(c => el("td", i === t.ask && c === "？" ? "ask" : null, row, c));
    });
  }

  function selectChoice(i) {
    if (L.phase !== "answer") return;
    L.selected = i;
    remember();
    main.querySelectorAll(".choice").forEach((b, k) => { b.classList.toggle("selected", k === i); b.setAttribute("aria-checked", String(k === i)); });
    btnCheck.disabled = false;
  }

  /* ---------------- 調整實驗題 ---------------- */
  // 這些關卡要發射、等待或記錄。提示引導學生挑選可比較的兩筆，
  // 完成條件仍交由各實驗判定，不能按提示就算完成。
  const observe = {
    "measurement-error": "ゼロ点を合わせる前に、平均値と真の値の差を記録しよう。ゼロ点を合わせて同じ回数だけ測ると、どちらが真の値に近い？",
    "inertia": "手を離した後の速度を記録しよう。しばらくたっても速度は同じ？ 摩擦のある床でも試してみよう。",
    "collision2d": "質量の等しい球が衝突した後の角度を記録しよう。狙う位置だけを変えると、二つの球が進む向きと、その間の角度はどう変わる？",
    "recoil": "一度発射して砲身の反動の速さを記録しよう。砲弾の質量と速さを変えずに、重い砲に替えるとどうなる？",
    "ballistic-pendulum": "一体になってから上がった高さを記録しよう。弾の質量だけを変えてもう一度発射すると、どちらが高く上がる？",
    "work-energy": "どちらも台車を最後まで走らせてから速度を比べよう。同じにしておく二つの条件は何だろう？",
    "heat-engine-principle": "栓が飛び出す直前の内部エネルギーを記録しよう。水が冷たかった最初の値ではなく、栓が飛ぶ直前と直後の値を比べよう。",
    "lens-displacement": "最初に像が鮮明になったら、拡大か縮小かを記録しよう。さらにレンズを動かすと、他の位置でも鮮明な像ができる？",
    "lenz": "N 極を近づけたときの様子を記録しよう。同じ極を今度は遠ざけると、検流計の針はどちらに振れる？",
    "em-spectrum": "可視光で原子が電離するかを記録しよう。それより波長の長い電磁波と短い電磁波でも比べてみよう。",
    "geiger-statistics": "測定時間が短いときの相対標準偏差を記録しよう。測定回数をそろえて、ばらつきの割合を比べよう。",
    "incline-friction-coefficient": "初めの臨界角を確認しよう。木片の質量だけを変えると、滑り出すときの角度は変わる？",
    "reflection-boundary": "波の山が反射した後の向きに注目しよう。ひもの端の条件を変えて、反射波の位相を比べよう。"
  };

  // 只試模型實測過、且不在達標範圍內的刻度。非單調關係要多看轉折處。
  function trialValues(item, S) {
    const rel = item.rel;
    if (!rel) return [];
    const safe = rel.xs.map((x, i) => ({ x, y: rel.ys[i] })).filter(p => {
      if (item.test(p.y)) return false;
      // 全身鏡上下緣至少相距 40 cm，越過界線會連帶改動另一個條件。
      if (S.id === "plane-mirror" && rel.s === 2) return p.x >= S.sliders[3].initial + 40;
      if (S.id === "plane-mirror" && rel.s === 3) return p.x <= S.sliders[2].initial - 40;
      return true;
    });
    if (safe.length < 2 || safe.every(p => p.y === safe[0].y)) return [];
    const lo = safe[0], hi = safe[safe.length - 1];
    if (item.mode === "peak") {
      const low = safe.reduce((a, b) => a.y < b.y ? a : b);
      return [...new Set([lo.x, low.x, hi.x])];
    }
    return [lo.x, hi.x];
  }

  // 只比較控制變因下量過的點。夾住目標的區間依滑桿排序，下降關係也適用。
  function trialCoach(item, x, start) {
    const peak = item.rel.direction === "peak";
    const delta = v => Math.abs(v - item.targetValue);
    let last, below, above, best, change;
    function record(pos, v, manual) {
      if (!Number.isFinite(v) || !Number.isFinite(pos) || last?.pos === pos) return;
      const point = { pos, v };
      if (last) {
        const crossed = (v - item.targetValue) * (last.v - item.targetValue) < 0;
        change = crossed ? "目標を通過" : v === last.v ? "測定値は変わらず" :
          delta(v) < delta(last.v) ? "目標に近づいた" : "目標から遠ざかった";
      }
      if (manual && pos !== x.initial && (!best || delta(v) < delta(best.v))) best = point;
      if (v < item.targetValue && (!below || v >= below.v)) below = point;
      if (v > item.targetValue && (!above || v <= above.v)) above = point;
      last = point;
    }
    function reset() {
      last = below = above = best = null;
      change = "";
      record(x.initial, start, false);
    }
    function hint(level) {
      if (level === 1) return "この問題で動かすのは「" + x.label + "」だけです。ほかのパラメータはさわりません（条件をそろえる）。";
      if (peak) return level === 2 ? "両端と中央で試し、どこで測定値が最も大きくなるか比べましょう。"
        : "反対側も試そう。測定値が大きい側で、一目盛りずつ動かすと、どこで値の増加が止まるかな？";
      if (below && above && below.pos !== above.pos) {
        const pair = [below.pos, above.pos].sort((a, b) => a - b);
        return "目標を上回る値と下回る値が出たね。「" + x.label + "」を " + settingText(pair[0], x) + " ～ " + settingText(pair[1], x) +
          (level === 2 ? " の間で動かして、もう一度測ろう。" : " の中間の目盛りに合わせ、新しい測定値から範囲を絞ろう。");
      }
      if (!last) return "最初の値を記録しよう。一度に一つだけ条件を変えて、前後の値を比べよう。";
      const up = (last.v < item.targetValue) === (item.rel.direction === "up");
      return "「" + x.label + (up ? "」を大きくしてみよう" : "」を小さくしてみよう") +
        (level === 2 ? "。目標との差は縮まるかな？" : "。まず大きく動かして目標の両側を見つけてから、一目盛りずつ戻してみよう。");
    }
    reset();
    return { record, reset, hint, get best() { return best; }, get change() { return change; } };
  }

  function renderEvidence(parent, open) {
    const data = L.evidence;
    if (!data) return;
    const card = el("details", "trial-evidence", parent);
    card.open = open;
    el("summary", null, card, "自分の実験記録");
    const table = el("table", "task-live", card);
    table.setAttribute("aria-label", "実験の記録");
    const names = el("tr", null, el("thead", null, table));
    data.head.forEach(label => { el("th", null, names, label).scope = "col"; });
    const body = el("tbody", null, table);
    for (const [label, ...values] of data.rows) {
      const row = el("tr", label === "目標達成" ? "achieved" : null, body);
      el("th", null, row, label).scope = "row";
      values.forEach(v => el("td", null, row, v));
    }
    if (data.forecast) el("p", "trial-forecast", card, data.forecast);
  }

  function hasReading(value) {
    return !!value && !/^[\s—−?？…-]+$/.test(value);
  }
  // 發射、記錄類實驗達成條件後仍可繼續操作。固定第一次達標的讀數，
  // 不把之後換設定、再發射或等待動畫結束後的值當成達標證據。
  function observationLog(see) {
    let initial, earned, held, after;
    function pin(value) { held = value; after = !!earned; }
    function record(now, got) {
      if (!initial) initial = now;
      if (!earned && got) earned = now;
      if (!earned) return null;
      const rows = [["始点", initial]];
      if (held && !after) rows.push(["記録した値", held]);
      rows.push(["目標達成", earned]);
      if (held && after) rows.push(["記録した値", held]);
      if (hasReading(now) && now !== rows[rows.length - 1][1]) rows.push(["完了時", now]);
      return { head: ["段階", see], rows };
    }
    return { record, pin, get held() { return held || ""; } };
  }

  function trialGuide(item, task, tools, active) {
    const lab = L.lab, S = lab.summary, rel = item.rel || item.flat;
    const x = rel && S.sliders[rel.s], y = rel && S.readouts[rel.r];
    const values = trialValues(item, S);
    let log = item.ask && observationLog(item.ask.see);
    const coach = item.rel ? trialCoach(item, x, S.current[rel.r]) : null;
    const toggle = el("button", "btn small trial-toggle", tools, "ステップ探究");
    const mission = el("a", "btn small duo-mission", tools, "探究ミッション ↗");
    mission.href = "../missions.html#" + L.f.exp.id + "/studio"; mission.target = "_blank"; mission.rel = "noopener";
    const panel = el("div", "trial-panel", task);
    panel.id = "trial-panel";
    toggle.type = "button";
    toggle.setAttribute("aria-controls", panel.id);
    const open = on => {
      panel.hidden = !on;
      toggle.setAttribute("aria-expanded", String(on));
    };
    open(false);
    toggle.onclick = () => {
      if (!active()) return;
      open(panel.hidden);
      if (!panel.hidden) panel.scrollIntoView({ block: "nearest" });
    };
    const opts = item.prediction?.ask?.a || ["大きくなる", "小さくなる", "ほとんど変わらない"];
    if (item.prediction && opts[L.predictionPick]) {
      const scope = item.prediction.rel ? x.label + " ↑ · " + y.label + " " : "";
      el("p", "trial-guess", panel, "予想「" + scope + opts[L.predictionPick] + "」");
    }
    const prompt = observe[S.id] || (values.length
      ? "下の目盛りを順に試して、値の変化を見よう。その後、自分で目標に合わせよう。"
      : "最初の値を記録しよう。一度に一つだけ条件を変えて、前後の値を比べよう。");
    const instruction = el("p", "trial-prompt", panel, prompt);
    const actions = el("div", "trial-actions", panel);
    const status = el("p", "trial-status", panel);
    status.setAttribute("role", "status");
    // 手機捲到控制區時，保留一行目標與讀數，避免整張任務卡擋住畫布。
    const dock = el("div", "lab-dock");
    labBox.prepend(dock);
    const reading = el("span", null, dock);
    const back = el("button", null, dock, "↑ 課題へ");
    back.type = "button";
    back.onclick = () => { $("#lesson-body").scrollTop = 0; $("#lesson-title").focus({ preventScroll: true }); };
    let demo = null, pending = null, pin, pinMobile;
    const samples = values.map((v, i) => {
      const b = el("button", "trial-sample", actions);
      b.type = "button";
      el("span", null, b, String.fromCharCode(65 + i) + " · " + settingText(v, x));
      const out = el("strong", null, b, "？");
      b.onclick = () => {
        if (!active() || lab.pending() || !lab.fixed(rel.s)) return;
        // 走實驗台的實際控制項；等模型的重繪完成才填入讀數。
        pending = b;
        lab.set(rel.s, v);
        demo = lab.slider(rel.s);
      };
      return { b, out, v };
    });
    if (rel) {
      const find = el("button", "trial-find", panel, "自分で調整「" + x.label + "」");
      find.type = "button";
      find.onclick = () => { if (active()) { open(false); lab.focus(rel.s); } };
    } else if (item.ask) {
      pin = el("button", "btn small", actions, "値を記録");
      pinMobile = el("button", null, dock, "値を記録");
      dock.insertBefore(pinMobile, back);
      pin.type = pinMobile.type = "button";
      pin.onclick = pinMobile.onclick = () => {
        if (!active() || lab.pending()) return;
        log.pin(lab.observation());
        status.textContent = "記録した値 " + log.held;
        display();
      };
    }
    function report(v) {
      if (rel) {
        const row = (label, pos, value) => [label, settingText(pos, x), withUnit(value, y.unit)];
        const rows = [row("始点", x.initial, S.current[rel.r])];
        samples.forEach((s, i) => {
          if (Number.isFinite(s.reading)) rows.push(row("試行 " + String.fromCharCode(65 + i), s.v, s.reading));
        });
        const best = coach?.best;
        if (best && !samples.some(s => s.v === best.pos && Number.isFinite(s.reading))) {
          rows.push(row("最も近い試行", best.pos, best.v));
        }
        rows.push(row("目標達成", lab.slider(rel.s), v));
        return { head: ["段階", x.label, y.label], rows };
      }
      return log.record(v, lab.got());
    }
    function display(v, fixed = true, detail = "") {
      const now = rel ? withUnit(v, y.unit) : item.ask ? lab.observation() : "";
      const held = log?.held;
      if (pin) {
        pin.disabled = pinMobile.disabled = !hasReading(now);
        const label = held ? "記録を更新" : "値を記録";
        if (pin.textContent !== label) pin.textContent = pinMobile.textContent = label;
      }
      const goal = item.rel ? "目標 " + withUnit(item.targetValue, y.unit) : item.ask?.see || y?.label || "";
      const display = !fixed ? "他の条件をリセットしよう" : goal + (item.rel ? "　現在 " : "　") + (held ? held + " → " : "") + (now || "—") + detail;
      if (reading.textContent !== display) reading.textContent = display;
      return held;
    }
    function update(value, fixed) {
      const current = lab.slider(rel.s);
      if (current !== demo) demo = null;
      for (const s of samples) {
        s.b.disabled = !fixed;
        if (pending === s.b && fixed && current === demo && Number.isFinite(value)) {
          // 若使用者在重繪前搶先拖到別的刻度，不把那個讀數誤標為示範值。
          if (Math.abs(s.v - current) <= Math.abs(x.step) * 1e-5) {
            s.reading = value;
            s.out.textContent = withUnit(value, y.unit);
            s.b.classList.add("measured");
          }
        }
      }
      if (pending) {
        instruction.hidden = true;
        if (samples.every(s => Number.isFinite(s.reading))) {
          const changes = samples.slice(1).map((s, i) => {
            const diff = s.reading - samples[i].reading;
            return (diff > 0 ? "+" : "") + withUnit(diff, y.unit);
          });
          status.textContent = "値の変化 " + changes.join(" → ") + "。次はどちらに動かす？";
        } else status.textContent = "もう一つの目盛りを試して、値を比べよう。";
        pending = null;
      }
      const manual = demo == null;
      if (coach && fixed && !item.test(value)) coach.record(current, value, manual);
      const detail = coach && fixed && Number.isFinite(value) ? " · " + difference(value) : "";
      display(value, fixed, detail);
      return manual;
    }
    function difference(v) {
      const gap = (v > item.targetValue ? "目標より高い分 " : "目標より低い分 ") + withUnit(Math.abs(v - item.targetValue), y.unit);
      return item.test(v) ? "自分で目標に合わせよう" : (coach.change ? coach.change + " · " : "") + gap;
    }
    return { display, update, report, difference, coach, reset() {
      coach?.reset();
      if (item.ask) log = observationLog(item.ask.see);
      pending = demo = null; status.textContent = "";
      instruction.hidden = false;
      for (const s of samples) { s.reading = null; s.out.textContent = "？"; s.b.classList.remove("measured"); }
    } };
  }

  function renderLab(item) {
    const lab = L.lab, S = lab.summary;
    const task = el("div", "task", main);
    el("h3", null, task, item.mode === "explore" ? "やること" : "目標").insertAdjacentHTML("afterbegin", item.mode === "explore" ? ICONS.flask : '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3.5"/></svg>');
    const goal = el(item.ask ? "ol" : "p", "task-goal", task);
    if (item.ask) {
      // 操作題保留原實驗指定的順序與按鈕名稱。
      item.ask.run.split("。").filter(Boolean).forEach(s => el("li", null, goal, s + "。"));
    } else goal.innerHTML = item.goal;
    const hints = el("div", "task-hints");
    const tools = el("div", "task-tools");
    const resetBtn = el("button", "btn small ghost", null, "実験台をリセット");
    resetBtn.type = "button";
    const active = () => L.current === item && L.lab === lab && L.phase === "answer";
    const guide = trialGuide(item, task, tools, active);
    const panel = $(".trial-panel", task);
    const place = () => task.append(hints, tools, panel);
    const warning = el("p", "task-hint", hints, "他の条件も変わっています。「実験台をリセット」を押して、指定されたパラメーターだけを動かしてください。");
    warning.setAttribute("role", "status");
    warning.hidden = true;
    const advice = el("p", "task-hint", hints);
    advice.setAttribute("role", "status");
    advice.hidden = true;
    const exploring = item.mode === "explore";
    const hintName = exploring ? "うまくいかないとき" : "ヒント";
    const hintBtn = el("button", "btn small task-help", tools, hintName);
    hintBtn.type = "button";
    let level = 0;
    function showHint() {
      if (!level) return;
      advice.hidden = !warning.hidden;
      if (advice.hidden) return;
      const message = exploring ? observe[S.id] || "最初の値を記録しよう。一度に一つだけ条件を変えて、前後の値を比べよう。" : guide.coach.hint(level);
      if (advice.textContent !== message) advice.textContent = message;
    }
    hintBtn.onclick = () => {
      if (!active()) return;
      level++;
      showHint();
      if (level === (exploring ? 2 : 3)) {
        hintBtn.disabled = true;
        setFoot("info", "結果がまだ見えませんか？", "実験台をリセットして、もう一度試せます。スキップすると、ミスが1回記録されます。");
        btnSkip.hidden = false;
      } else hintBtn.textContent = "次のヒント";
    };
    tools.appendChild(resetBtn);
    L.labReport = null;
    let observed = false, startCount = lab.interactions();
    btnCheck.disabled = true;
    resetBtn.addEventListener("click", () => {
      if (!active()) return;
      observed = false;
      L.labReport = null;
      guide.reset();
      level = 0;
      advice.hidden = btnSkip.hidden = true;
      hintBtn.disabled = false;
      hintBtn.textContent = hintName;
      setFoot("idle");
      foot.hidden = !exploring;
      btnCheck.disabled = true;
      warning.hidden = true;
      lab.reset();
      startCount = lab.interactions();
    });
    // 點選控制項時立即讀數。播放中模型會自行前進，仍要定期檢查。
    function watch(read) {
      const tick = () => { if (active() && !lab.pending()) read(); };
      L.onLabChange = tick;
      L.poll = setInterval(tick, 200);
      tick();
    }

    if (exploring) {
      const rel = item.flat;
      const list = el("ul", "task-checklist", task);
      list.setAttribute("aria-live", "polite");
      const step = el("li", null, list, item.ask ? "指定された実験結果を観察する" : rel ? "指定されたパラメーターを調整する" : item.need ? "ちがうパラメータを " + item.need + " 個調整する" : "実験台を観察する");
      const waiting = step.textContent;
      const see = item.ask ? item.ask.see : rel ? S.readouts[rel.r].label : "";
      const value = see ? el("p", "q-note", task) : null;
      place();
      btnCheck.textContent = "完了";
      watch(() => {
        if (item.ask) {
          // 曾經觀察到即可，例如塞子噴出後又會掉回來。單純等待不能代替操作。
          const held = guide.display(), now = lab.observation() || "—";
          L.labReport = guide.report(now);
          observed = !!L.labReport;
          const text = see + " · " + (held ? held + " → " : "") + now;
          if (value && value.textContent !== text) value.textContent = text;
        } else if (rel) {
          const x = S.sliders[rel.s], y = S.readouts[rel.r], v = lab.read(rel.r);
          warning.hidden = lab.fixed(rel.s);
          guide.update(v, warning.hidden);
          value.textContent = see + " · " + withUnit(S.current[rel.r], y.unit) + " → " + withUnit(v, y.unit);
          observed = warning.hidden && lab.slider(rel.s) !== x.initial && Number.isFinite(v) &&
            Math.abs(v - S.current[rel.r]) <= Math.max(1e-9, Math.abs(S.current[rel.r]) * 0.01);
          L.labReport = observed ? guide.report(v) : null;
        } else {
          const moved = S.sliders.filter((s, i) => !s.off && lab.slider(i) !== s.initial).length;
          guide.display();
          observed = item.need ? moved >= item.need : lab.interactions() > startCount;
        }
        showHint();
        step.classList.toggle("ok", observed);
        const stepText = observed ? "目標達成。「完了」を押せます" : waiting;
        if (step.textContent !== stepText) step.textContent = stepText;
        if (observed && !btnSkip.hidden) {
          btnSkip.hidden = true;
          setFoot("idle");
          hintBtn.disabled = false; level = 1;
        }
        btnCheck.disabled = !observed;
      });
      return;
    }

    const rel = item.rel;
    const y = S.readouts[rel.r], x = S.sliders[rel.s];
    const live = el("table", "task-live", task);
    const names = el("tr", null, el("thead", null, live));
    for (const label of ["", x.label, y.label]) el("th", null, names, label).scope = "col";
    const grid = el("tbody", null, live);
    const base = el("tr", null, grid);
    el("th", null, base, "始点").scope = "row";
    el("td", null, base, settingText(x.initial, x));
    el("td", null, base, withUnit(S.current[rel.r], y.unit));
    const liveRow = el("tr", null, grid);
    el("th", null, liveRow, "いま").scope = "row";
    const setting = el("td", null, liveRow), now = el("strong", null, el("td", null, liveRow));
    const meter = el("div", "task-meter", task), fill = el("i", null, meter);
    meter.setAttribute("role", "meter");
    meter.setAttribute("aria-label", "目標への近さ");
    meter.setAttribute("aria-valuemin", "0");
    meter.setAttribute("aria-valuemax", "100");
    const distance = el("p", "trial-distance", task);
    distance.setAttribute("role", "status");
    const gap = Math.abs(S.current[rel.r] - item.targetValue) || Math.abs(rel.max - rel.min) || 1;
    place();
    btnCheck.hidden = true;
    foot.hidden = true;
    el("p", "q-note task-auto", task, "目標に達すると自動でクリアになります。");
    watch(() => {
      const v = lab.read(rel.r), currentX = lab.slider(rel.s);
      now.textContent = window.PhysicsLabFormula.minus(withUnit(v, y.unit));
      setting.textContent = window.PhysicsLabFormula.minus(settingText(currentX, x));
      warning.hidden = lab.fixed(rel.s);
      const manual = guide.update(v, warning.hidden);
      const ok = warning.hidden && manual && currentX !== x.initial && item.test(v);
      distance.hidden = meter.hidden = !warning.hidden || !Number.isFinite(v);
      const message = distance.hidden ? "" : ok ? "目標達成" : guide.difference(v);
      if (distance.textContent !== message) distance.textContent = message;
      const ratio = warning.hidden && Number.isFinite(v) ? Math.max(0, 1 - Math.abs(v - item.targetValue) / gap) : 0;
      const percent = ok ? 100 : Math.min(99, Math.round(ratio * 100));
      fill.style.width = percent + "%";
      meter.setAttribute("aria-valuenow", String(percent));
      meter.setAttribute("aria-valuetext", message);
      task.classList.toggle("hit", ok);
      if (ok) {
        L.labReport = guide.report(v);
        resolve(true);
      } else showHint();
    });
  }
  function estimateX(rel, yTarget) {
    // 只建議真實刻度，內插得到的小數不一定能用步進器選到。
    const closest = rel.ys.reduce((k, v, i) => Math.abs(v - yTarget) < Math.abs(rel.ys[k] - yTarget) ? i : k, 0);
    return rel.xs[closest];
  }
  function settingText(value, slider) {
    // 讀數顯示三位有效數字，指定刻度則要能區分例如 1500 和 1503。
    const v = Number(value.toPrecision(12));
    return String(v) + (!slider.unit ? "" : /^[°%]$/.test(slider.unit) ? slider.unit : " " + slider.unit);
  }

  /* ---------------- 判定 ---------------- */
  function check() {
    if (!isCurrent()) return;
    if (L.phase === "result") { next(); return; }
    if (L.phase === "done" || !L.current) return;
    const item = L.current;
    if (item.kind === "lab") {
      if (item.mode === "explore" && !btnCheck.disabled && !L.lab.pending()) return resolve(true);
      return;   // 調整題由即時判定處理
    }
    if (L.selected == null) return;
    let ok;
    if (item.numeric) {
      const v = progress.parse(L.selected);
      if (v === null) {
        const input = $(".num-input", main);
        input.setAttribute("aria-invalid", "true"); input.focus();
        setFoot("info", "数値の書き方を確認してください", "単位は横に表示されています。数値だけを入力してください。小数や指数表記も使えます（例 0.25、2.5e-1）。");
        return;
      }
      ok = progress.within(v, item.answer, item.tolerance);
    } else {
      ok = L.selected === item.correct;
    }
    resolve(ok);
  }

  // 第一次回饋找出錯在哪個環節，下一層提供檢核方式。解答由學生自己展開。
  function quizHints(item, selected) {
    if (item.numeric) {
      const value = progress.parse(selected), answer = item.answer;
      const boundary = value > answer ? "計算結果が大きすぎるよ。" : "計算結果が小さすぎるよ。";
      const factor = Math.abs(value / answer);
      if (value && answer && Math.sign(value) !== Math.sign(answer)) {
        return ["符号が違うよ。求めるのは大きさかな、それとも向きのある量かな？", "正の向きを決めて、代入した各量の符号を確認しよう。"];
      }
      if (value && answer && (factor >= 9 || factor <= 1 / 9)) {
        return [boundary + "桁が一つ以上ずれているようだね。まずは単位を確認しよう。", "各数を指数表記にし、係数と指数を別々に確認してから、指定された単位に直そう。"];
      }
      if (answer && Math.abs(value - answer) <= Math.abs(answer) * item.tolerance * 2) {
        return [boundary + "あと少しだよ。", "途中で小数を丸めずに、最後に四捨五入してみよう。"];
      }
      return [boundary + "まずは妥当な範囲を見積もろう。", item.hint || "先に文字式で未知量を求め、数値を代入して単位が正しく約分できるか確かめよう。"];
    }
    if (item.table) {
      const { rows, ask, head } = item.table;
      if (rows[ask - 1] && rows[ask + 1]) return [
        "疑問符の前後にある二つの値を見よう。二列目の値はどちらに変化するかな？",
        "選んだ値と " + rows[ask - 1][1] + "、" + rows[ask + 1][1] + " を比べよう。二つの値の間にあるかな？"
      ];
      if (rows.length > 1) return [
        "まず変化の向きを見よう。一列目の値が増えると二列目の値も増えるかな？",
        "最初の二行を比べよう。「" + head[0] + "」" + rows[0][0] + " → " + rows[1][0] + " と「" + head[1] + "」" +
          rows[0][1] + " → " + rows[1][1] + "。それぞれ元の何倍になったかな？"
      ];
    }
    if (item.kind === "reason") return ["まず増えるか減るかを考えてから、倍率を比べよう。", "変化後の式を変化前の式で割り、変わらない量を消そう。倍率の二乗、平方根、逆数を使う必要はあるかな？"];
    if (item.canPeek) return ["選んだ方法ではどの条件が変わるかな？", "実験台に戻ってその条件だけを変えよう。二つの測定値を比べると、問題の条件に合うかな？"];
    if (item.kind === "concept") return ["このステージで実際に変えた量と測った量を探そう。", "選択肢の物理量を一つずつ見よう。どれが別の実験のものかな？"];
    return [item.kind === "calc" ? "まず既知の量と未知の量を確認し、単位をそろえよう。" : "選んだ答えを問題文に当てはめると、どの条件に合わないかな？",
      item.hint || "推論に必要な条件が、問題文にすべて示されているか確かめよう。"];
  }

  function resolve(ok) {
    if (L.phase !== "answer" || !isCurrent()) return;
    const item = L.current;
    clearInterval(L.poll);
    L.phase = "result";
    L.answered++;
    const numeric = $(".num-input", main);
    if (numeric) numeric.readOnly = true;
    btnSkip.hidden = true;
    main.querySelectorAll(".choice").forEach((b, k) => {
      b.disabled = true;
      if (ok && item.kind !== "predict" && k === item.correct) b.classList.add("right");
      if (k === L.selected && !ok && item.kind !== "predict") b.classList.add("wrong");
    });
    btnCheck.hidden = false;
    btnCheck.disabled = false;
    btnCheck.textContent = "続ける";

    if (item.kind === "predict") {
      L.predictionPick = L.selected;
      setFoot("info", "記録しました：「" + item.options[L.selected] + "」", "次は実験台で確かめます。");
      return;
    }
    if (item.kind === "lab") {
      L.onLabChange = null;
      $(".lab-dock", labBox)?.remove();
      let forecast = "";
      if (item.prediction && L.predictionPick != null) {
        const p = item.prediction, S = L.lab.summary;
        if (p.ask) forecast = " さっきの予想：あなたは「" + p.ask.a[L.predictionPick] + "」。" + (L.predictionPick === p.correct ? "予想どおりです。" : "答えは「" + p.ask.a[p.correct] + "」。") + p.ask.why;
        else {
          // 學生可能把滑桿往小調才達標。回到預測的兩個端點，才不會把這次操作的方向當成答案。
          const r = p.rel, x = S.sliders[r.s], y = S.readouts[r.r];
          const choices = ["大きくなる", "小さくなる", "ほとんど変わらない"];
          forecast = " さっきの予想：あなたは「" + choices[L.predictionPick] + "」。" +
            "「" + x.label + "」" + settingText(r.xs[0], x) + " → " + settingText(r.xs[r.xs.length - 1], x) +
            "、「" + y.label + "」が" + choices[p.correct] + "（" + withUnit(r.first, y.unit) + " → " + withUnit(r.last, y.unit) + "）" +
            (L.predictionPick === p.correct ? "、予想どおりだね。" : "。この二つの値を比べると、予想をどう見直せる？");
        }
      }
      L.evidence = readEvidence({ ...L.labReport, at: L.answered, forecast: forecast.trim() }, L.answered);
      let text = forecast;
      if (L.evidence) {
        const { rows, head } = L.evidence;
        const col = head.length - 1, start = rows[1][0] === "記録した値" ? rows[1] : rows[0];
        text = head[col] + " · " + start[col] + " → " + rows[rows.length - 1][col];
        $(".task", main).remove();
        renderEvidence(main, true);
        main.scrollTop = $("#lesson-body").scrollTop = 0;
      } else main.querySelectorAll(".task button").forEach(b => { b.disabled = true; });
      setFoot("good", item.mode === "explore" ? "よくできました" : "目標達成", text);
      btnCheck.focus({ preventScroll: true });
      return;
    }
    if (!item.retry) { L.firstSeen++; if (ok) L.firstRight++; }
    if (ok) {
      setCombo(L.combo + 1);
      lesson.classList.add("answered-good");
      setFoot("good", L.combo >= 3 ? "連続正解 " + L.combo + " 問" : pick(["正解", "その調子", "正解です"]), item.explain || "");
    } else {
      setCombo(0);
      L.mistakes++;
      const answerText = item.numeric ? withUnit(item.answer, item.unit) : item.options[item.correct];
      const [first, second] = quizHints(item, L.selected);
      setFoot("bad", "あとでもう一度挑戦", first, [second, "正しい答え：" + answerText, item.explain || item.hint || ""]);
      renderEvidence(main, false);
      if (!L.practiceOnly) recordMistake(item, answerText);
      // 答錯的題目排到最後再出一次，直到答對為止（選項順序每次重排，避免背位置）
      {
        const again = { ...reshuffle(item), retry: true };
        L.queue.push(again); L.total++;
      }
    }
    if (ok && L.review && !item.retry) clearMistake(item);
  }

  function reshuffle(item) {
    if (item.numeric || item.fixedOrder) return { ...item };
    const order = shuffle(item.options.map((_, i) => i));
    return { ...item, options: order.map(i => item.options[i]), correct: order.indexOf(item.correct) };
  }

  function skipLab() {
    // 提示用完仍做不到：給出參考做法再繼續，但這題算一次失誤
    const item = L.current;
    if (!item || item.kind !== "lab" || L.phase !== "answer" || btnSkip.hidden || !isCurrent()) return;
    $(".lab-dock", labBox)?.remove();
    clearInterval(L.poll);
    L.onLabChange = null;
    main.querySelectorAll(".task button").forEach(b => { b.disabled = true; });
    L.phase = "result"; L.answered++; L.mistakes++;
    setCombo(0);
    btnSkip.hidden = true;
    const S = L.lab.summary;
    let advice = item.ask ? item.ask.why : item.goal;
    if (item.flat) {
      advice = "実験台で測った結果：「" + S.readouts[item.flat.r].label + "」はほとんど「" + S.sliders[item.flat.s].label + "」の影響を受けません。";
    } else if (item.rel) {
      const x = S.sliders[item.rel.s];
      advice = "実験台をリセットし、次の設定を試してください。「" + x.label + "」= " + settingText(item.targetX ?? estimateX(item.rel, item.targetValue), x) + " にします。次にまた挑戦してください。";
    }
    setFoot("bad", "この問題はスキップ", advice);
    btnCheck.hidden = false; btnCheck.disabled = false; btnCheck.textContent = "続ける";
  }

  function recordMistake(item, answerText) {
    sync();
    const id = L.f.exp.id;
    removeMatching(id, item);
    state.mistakes.unshift({ id, kind: (KIND[item.kind] || KIND.concept)[1], prompt: item.prompt || item.title,
      answer: answerText, explain: item.explain || "", lang: document.documentElement.lang,
      tried: item.numeric ? String(L.selected) : item.options[L.selected], item: progress.question(item) });
    state.mistakes = state.mistakes.slice(0, 80);
    save(); renderStats();
  }
  function removeMatching(id, item) {
    const key = progress.identity(id, item);
    state.mistakes = state.mistakes.filter(m => m.id !== id || (m.lang && m.lang !== document.documentElement.lang) ||
      (m.item ? progress.identity(id, m.item) !== key : m.prompt !== item.prompt));
  }
  function clearMistake(item) {
    sync();
    removeMatching(L.f.exp.id, item);
    save(); renderStats();
  }

  function finish() {
    if (L.phase === "done" || !isCurrent()) return;
    L.phase = "done";
    $("#lesson-bar").style.width = "100%";
    $("#lesson-step").textContent = "完了";
    $("#lesson-body").scrollTop = 0;
    comboEl.hidden = true;
    labBox.hidden = true; $("#lesson-body").classList.remove("with-lab");
    lesson.classList.remove("answered-good");
    lesson.classList.add("finished");
    sync();
    if (L.review || L.practiceOnly) {
      main.replaceChildren();
      const result = el("div", "result", main);
      el("h2", "", result, L.review ? "まちがえた問題の練習が終わりました" : "準備練習が終わりました").id = "lesson-title";
      el("p", "result-sub", result, "初回正解 " + L.firstRight + " / " + L.firstSeen + " 問");
      if (L.review) {
        el("p", "result-take", result, L.firstRight === L.firstSeen ? "自分で正解できた問題を一覧から外しました。" : "解き直しが必要だった問題は残しておきます。別の日にもう一度挑戦できます。");
      } else {
        takeaway(result);
        el("button", "btn primary", result, "実験を再試行").onclick = () => openLesson(L.f.exp.id);
      }
      btnCheck.disabled = btnCheck.hidden = false; btnCheck.textContent = L.review ? "まちがえた問題に戻る" : "マップに戻る";
      setFoot("idle"); btnCheck.focus(); return;
    }
    if (state.done[L.f.exp.id]?.token === L.token) {
      renderStats(); closeLesson(); return;
    }
    const stars = L.mistakes === 0 ? 3 : L.mistakes <= 2 ? 2 : 1;
    const gained = 10 + stars * 5;
    const prev = state.done[L.f.exp.id];
    state.done[L.f.exp.id] = { stars: Math.max(stars, prev ? prev.stars : 0), at: Date.now(), token: L.token };
    state.xp += gained;
    const t = today();
    if (state.streak.last !== t) {
      const y = new Date(); y.setDate(y.getDate() - 1);
      const yt = y.getFullYear() + "-" + (y.getMonth() + 1) + "-" + y.getDate();
      state.streak.count = state.streak.last === yt ? state.streak.count + 1 : 1;
      state.streak.last = t;
    }
    const persisted = save(); renderStats();

    runs.delete(L.f.exp.id);
    if (persisted && store.object(runPrefix + L.f.exp.id).token === L.token) store.remove(runPrefix + L.f.exp.id);
    // 答對率只算「第一次作答」：重出的題目答對不會把比例灌水
    const acc = L.firstSeen ? Math.round(L.firstRight / L.firstSeen * 100) : 100;
    const nx = FLAT.slice(L.f.order + 1).find(f => !state.done[f.exp.id]) || nextUndone();
    L.finishInfo = { id: L.f.exp.id, stars, gained, firstTime: !prev, nextId: nx ? nx.exp.id : null };

    main.innerHTML = "";
    const r = el("div", "result", main);
    const badge = el("div", "result-badge", r);
    el("div", "medal", badge).innerHTML = stars === 3 ? '<svg viewBox="0 0 24 24"><path d="M3 7l4.5 4L12 4l4.5 7L21 7l-2 12H5z" fill="#fff" stroke="none"/></svg>' : ICONS.check;
    const st = el("div", "result-stars", r);
    st.setAttribute("aria-label", stars + " つ星");
    for (let i = 0; i < 3; i++) { st.insertAdjacentHTML("beforeend", STAR); if (i < stars) st.lastChild.classList.add("on"); }
    el("h2", "", r, stars === 3 ? "パーフェクト" : stars === 2 ? "クリア" : "クリア").id = "lesson-title";
    el("p", "result-sub", r, stars === 3 ? "1 問もまちがえませんでした。" : "もう一度やって、星 3 つを目指そう");
    const grid = el("div", "result-grid", r);
    const cells = [
      ["xp", "獲得 XP", gained, '<svg viewBox="0 0 24 24"><path d="M13 2 4 14h6l-1 8 9-12h-6z"/></svg>', ""],
      ["acc", "初回正答率", acc, '<svg viewBox="0 0 24 24"><path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm-1.2 14.2-4-4 1.4-1.4 2.6 2.6 5.6-5.6 1.4 1.4z"/></svg>', "%"],
      ["streak", "連続日数", state.streak.count, '<svg viewBox="0 0 24 24"><path d="M12 2c1 3.5 5 5.6 5 10.4A5 5 0 0 1 12 22a5 5 0 0 1-5-5c0-2.6 1.5-4.1 2.6-5.3.3 1.6 1 2.6 2 3.1C11 12 10.4 7 12 2z"/></svg>', ""]
    ];
    cells.forEach(([cls, label, v, icon, suffix]) => {
      const c = el("div", "result-cell " + cls, grid);
      el("span", null, c, label);
      const b = el("b", null, c); b.innerHTML = icon;
      const num = el("em", null, b, "0" + suffix); num.style.fontStyle = "normal";
      countUp(num, v, suffix, 700);
    });
    takeaway(r);
    const links = el("div", "result-links", r);
    if (visibleMistakes().some(m => m.id === L.f.exp.id && m.item)) {
      const review = el("button", "result-link", links, "まちがえた問題に戻る");
      review.onclick = () => { L.finishInfo = null; closeLesson(); $('.tab[data-view="review"]').click(); };
    }
    if (nx) {
      const go = el("button", "result-link", links, "次のステージへ：" + nx.exp.title + " ›");
      go.type = "button";
      go.addEventListener("click", () => openLesson(nx.exp.id));
    }
    const link = el("a", "result-link", links, "フル版を開く（考え方、公式、ワークシート）");
    link.href = "../#" + L.f.exp.id;
    confetti(stars);

    setFoot("idle");
    btnAgain.hidden = false;
    btnCheck.hidden = false;
    btnCheck.disabled = false;
    btnCheck.textContent = "続ける";
    setTimeout(() => btnCheck.focus({ preventScroll: true }), 60);
  }

  function takeaway(parent) {
    const exp = L.f.exp, take = el("div", "result-take", parent);
    const core = window.PhysicsLab?.teacherQuestions?.[exp.id]?.[0];
    el("small", null, take, "このステージのまとめ");
    if (core) el("strong", null, take, core);
    take.appendChild(document.createTextNode(window.PhysicsLab?.teacherSummaries?.[exp.id] || firstSentence(exp.concept) || exp.points[0]));
    renderEvidence(parent, false);
  }

  function countUp(node, to, suffix, ms) {
    if (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches) { node.textContent = to + suffix; return; }
    const t0 = performance.now() + 250;
    const tick = now => {
      const k = Math.max(0, Math.min(1, (now - t0) / ms));
      node.textContent = Math.round(to * (1 - Math.pow(1 - k, 3))) + suffix;
      if (k < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }
  function confetti(stars) {
    if (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const box = el("div", "confetti", document.body);
    box.setAttribute("aria-hidden", "true");
    const colors = ["#58cc02", "#1cb0f6", "#ffc800", "#ff4b4b", "#ce82ff", "#ff9600"];
    const n = 30 + stars * 15;
    for (let i = 0; i < n; i++) {
      const c = el("i", null, box);
      c.style.setProperty("--x", (Math.random() * 100) + "vw");
      c.style.setProperty("--w", (6 + Math.random() * 6) + "px");
      c.style.setProperty("--c", colors[i % colors.length]);
      c.style.setProperty("--d", (1.8 + Math.random() * 1.6) + "s");
      c.style.setProperty("--delay", (Math.random() * 0.5) + "s");
      c.style.setProperty("--dx", (Math.random() * 160 - 80) + "px");
      c.style.setProperty("--r", (Math.random() * 720 - 360) + "deg");
    }
    setTimeout(() => box.remove(), 4200);
  }

  btnCheck.addEventListener("click", () => {
    // 過關後回地圖看成果與解鎖動畫，不直接把學生丟進下一關
    if (L.phase === "done") { closeLesson(); return; }
    check();
  });
  btnSkip.addEventListener("click", skipLab);
  btnAgain.addEventListener("click", () => { if (L.f) openLesson(L.f.exp.id); });

  document.addEventListener("keydown", e => {
    if (lesson.hidden || document.querySelector(".sheet-backdrop")) return;
    if (e.isComposing || e.repeat || (e.target.tagName === "INPUT" && e.key !== "Enter" && e.key !== "Escape")) return;
    if (e.key === "Escape") { $("#lesson-close").click(); return; }
    // 焦點在按鈕上時 Enter 會由瀏覽器觸發那顆按鈕；再補一次 click 會把「檢查」和「繼續」連按兩下，
    // 學生就看不到對錯回饋。只有焦點不在按鈕上時才代按主按鈕。
    if (e.key === "Enter") {
      if (e.target && e.target.closest && e.target.closest("button, a, summary")) return;
      if (!btnCheck.disabled && !btnCheck.hidden) { e.preventDefault(); btnCheck.click(); }
      return;
    }
    // Ctrl／⌘＋數字是瀏覽器切分頁的快速鍵，不能被當成選第幾個選項
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const n = Number(e.key);
    if (n >= 1 && n <= 6 && L.phase === "answer" && L.current && L.current.options && n <= L.current.options.length) selectChoice(n - 1);
  });

  /* ------------------------------ 啟動 ------------------------------ */
  renderMap();
  const hash = SAFE.hashId(location.hash);
  if (hash && byId[hash]) openLesson(hash);
  else if (hash === "review") showView("review");
  /*
   * 瀏覽器「上一頁」：開關卡時網址會帶 #實驗 id。以前按上一頁網址變了但關卡畫面還開著，
   * 再按一次關卡的 ✕ 又會把網址改回去，兩邊對不上。這裡讓網址成為唯一的依據。
   */
  // pushState 建立的歷史紀錄來回切換只會觸發 popstate，手動改網址才會觸發 hashchange——兩個都要聽
  function syncFromUrl() {
    const id = SAFE.hashId(location.hash);
    if (id && byId[id]) { if (!L.f || L.f.exp.id !== id || L.review) openLesson(id); }
    else {
      if (L.f) closeLesson(true);
      if ((id === "review") !== !$("#view-review").hidden) showView(id === "review" ? "review" : "map");
    }
  }
  window.addEventListener("hashchange", syncFromUrl);
  window.addEventListener("popstate", syncFromUrl);
  window.addEventListener("storage", e => {
    if (temporary || (e.key && e.key !== KEY && !e.key.startsWith(runPrefix))) return;
    sync(); renderStats();
    if (!e.key) runs.clear();
    else if (e.key.startsWith(runPrefix)) readRun(e.key.slice(runPrefix.length));
    if (lesson.hidden) {
      if ($("#view-review").hidden) renderMap(); else renderReview();
    }
  });

  // 給自動測試用：不經過畫面直接檢查出題結果
  window.DuoDebug = { buildItems: (id, S) => buildItems(byId[id], S), state, get current() { return L.current; }, get phase() { return L.phase; } };
})();
