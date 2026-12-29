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
  if (!C || !C.modules) { document.body.textContent = "課程資料載入失敗，請重新整理。"; return; }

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
    const warning = el("div", "save-warning", document.body, "無法寫入裝置。請先別關閉這個分頁，重新整理可能遺失進度。");
    warning.id = "save-warning"; warning.setAttribute("role", "alert");
    const close = el("button", "", warning, "知道了");
    close.addEventListener("click", () => warning.remove());
  }
  function save() {
    if (temporary) return false;
    if (store.set(KEY, state)) return true;
    storageIssue();
    return false;
  }
  function sync() { if (!temporary) Object.assign(state, loadState()); }
  // 只保存已量過的讀數。舊文字表格可獨立還原，圖表資訊永遠不用來判定成績。
  function readEvidence(data, answered) {
    const short = s => typeof s === "string" && s.length <= 256;
    if (!data || !Number.isSafeInteger(data.at) || data.at < 1 || data.at > answered ||
        !Array.isArray(data.head) || ![2, 3].includes(data.head.length) || !data.head.every(short) ||
        !Array.isArray(data.rows) || data.rows.length < 2 || data.rows.length > 6 ||
        !data.rows.every(r => Array.isArray(r) && r.length === data.head.length && r.every(short)) ||
        typeof data.forecast !== "string" || data.forecast.length > 1000) return null;
    const evidence = { at: data.at, head: data.head, rows: data.rows, forecast: data.forecast };
    const plot = data.plot;
    if (data.head.length === 3 && Array.isArray(plot?.points) && plot.points.length === data.rows.length &&
        plot.points.every(p => Array.isArray(p) && p.length === 2 && p.every(v => Number.isFinite(v) && Math.abs(v) <= 1e100)) &&
        Array.isArray(plot.units) && plot.units.length === 2 && plot.units.every(s => short(s) && s.length <= 48) &&
        plot.points.every(([x,y],i) => data.rows[i][1] === settingText(x,{unit:plot.units[0]}) &&
          data.rows[i][2] === withUnit(y,plot.units[1]))) evidence.plot = {points:plot.points, units:plot.units};
    return evidence;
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
    const t = el("div", "toast", document.body, "這關已在另一個分頁更新。請從最新進度繼續。");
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
  const instruments = window.PhysicsLabVolumes, workshop = window.PhysicsWorkspace;
  // Verify the student’s separate hands-on record only when one exists.
  // Badges never change stars or XP. A free retry keeps the verified proof.
  const benchProgress = $("#bench-progress"), inSession = new Set();
  let benchLog = new Map(), worker = null, syncTimer;
  function benchLabel(a) {
    const id = a.dataset.instrument, entry = benchLog.get(id);
    if (a.classList.contains("duo-mission")) {
      const label = entry?.complete ? "✓ 實作完成" : entry ? "續做實作" : "另做實作";
      a.textContent = label;
      a.setAttribute("aria-label", label + " · " + "立體實作進度另計" + " · " + byId[id].exp.title);
      a.classList.toggle("cleared", !!entry?.complete);
      return;
    }
    const text = entry?.complete ? "✓ 實作成功" : entry ? "繼續" + " " + entry.phase + "/" + entry.count : "實作挑戰";
    a.querySelector(".level-invite").textContent = text;
    a.classList.toggle("cleared", !!entry?.complete);
    a.classList.toggle("building", !!entry && !entry.complete);
    a.setAttribute("aria-label", text + " · " + byId[id].exp.title);
  }
  function paintWork(results) {
    benchLog = new Map(results);
    for (const id of inSession) benchLog.set(id, {complete:true});
    for (const a of document.querySelectorAll(".level-apparatus, .duo-mission[data-instrument]")) benchLabel(a);
    const passed = [...benchLog.values()].filter(p => p.complete).length;
    benchProgress.hidden = !benchLog.size;
    benchProgress.replaceChildren();
    if (benchLog.size) {
      el("strong", "", benchProgress, "立體實作");
      for (const [key, name, n] of [["building", "進行中", benchLog.size - passed], ["built", "已完成", passed]]) {
        const b = el("button", "", benchProgress, name + " " + n);
        b.type = "button";
        b.setAttribute("aria-pressed", String(key === filter.value));
        b.dataset.show = key;
        b.onclick = () => {
          finder.value = "";
          filter.value = filter.value === key ? "" : key;
          findLevels();
        };
      }
    }
    if (["building", "built"].includes(filter.value)) findLevels();
  }
  function restoreWork() {
    if (!window.Worker || location.protocol === "file:") return;
    worker?.terminate(); worker = null;
    const records = new Map();
    for (const key of store.keys("probe-studio-v")) {
      const m = key.match(/^probe-studio-v([23])-(.+)$/);
      if (!m || !byId[m[2]] || records.get(m[2])?.[1] === 3) continue;
      const id = m[2];
      records.set(id,[id, Number(m[1]), store.raw(key)]);
    }
    if (!records.size) return paintWork([]);
    try {
      const job = worker = new Worker("../js/missions/work-log.js?v=" + window.PhysicsLabSite.build);
      job.onmessage = e => {
        if (job !== worker) return;
        paintWork(e.data);
        job.terminate(); worker = null;
      };
      // The lab still works when the model isn't cached for the map.
      job.onerror = () => { job.terminate(); if (job === worker) worker = null; };
      job.postMessage([...records.values()]);
    } catch { /* Browser policy may disable workers. */ }
  }
  function scheduleWork() {
    clearTimeout(syncTimer);
    syncTimer = setTimeout(restoreWork, 300);
  }
  function bonus(parent,exp) {
    if(!instruments?.has(exp.id)||!workshop)return;
    const a=el("a","level-apparatus",parent);
    workshop.bind(a,exp.id,{root:"../",preview:true});
    el("span","level-invite",a);
    benchLabel(a);
  }
  window.addEventListener("instrument-finished",e=>{
    const id=e.detail.id;
    if (!byId[id]) return;
    if (!store.raw("probe-studio-v3-" + id)) inSession.add(id);
    benchLog.set(id, {complete:true});
    paintWork(benchLog);
    scheduleWork();
  });
  window.addEventListener("storage",e=>{
    if (e.key && !e.key.startsWith("probe-studio-v")) return;
    if (!e.key) inSession.clear();
    // The frame reports each stroke. Verify the result once on return.
    if (!$(".instrument-dialog")) scheduleWork();
  });
  window.addEventListener("instrument-closed",scheduleWork);
  window.addEventListener("pageshow",e=>{if (e.persisted) scheduleWork();});
  function findLevels() {
    const normalize = s => s.normalize("NFKC").toLowerCase().replace(/\s/g, "");
    const query = normalize(finder.value), mode = filter.value;
    const list = $("#matched");
    benchProgress.querySelectorAll("button").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.show===mode)));
    list.replaceChildren();
    list.hidden = !query && !mode;
    $("#units").hidden = $("#units-nav").hidden = !list.hidden;
    if (list.hidden) return;
    const exact = f => Number(f.exp.id === query || normalize(f.exp.title) === query);
    const results = FLAT.filter(({ exp, mod }) => {
      const rec = state.done[exp.id];
      if (mode === "building" && (!benchLog.has(exp.id) || benchLog.get(exp.id).complete) ||
          mode === "built" && !benchLog.get(exp.id)?.complete) return false;
      if (mode === "active" && !runs.has(exp.id) || mode === "done" && !rec || mode === "new" && rec ||
        mode === "improve" && (!rec || rec.stars === 3)) return false;
      return normalize(mod.title + exp.title + " " + exp.id + " " + (instruments?.get(exp.id)||"")).includes(query);
    }).sort((a, b) => exact(b) - exact(a));
    const info = el("div", "found-head", list);
    el("span", "", info, results.length ? results.length + " " + "個關卡" : "沒有符合的關卡").setAttribute("role", "status");
    el("button", "find-reset", info, "回到地圖").onclick = () => {
      filter.value = finder.value = ""; findLevels(); finder.focus();
    };
    results.forEach(({exp,mod}) => {
      const entry=el("div","found-row",list);
      const b = el("button", "found-level", entry);
      b.style.setProperty("--u", mod.color);
      const title = el("span", "", b);
      el("small", "", title, mod.title);
      el("strong", "", title, exp.title);
      const rec = state.done[exp.id], run = runs.get(exp.id);
      el("span", "found-state", b, run ? "繼續" + " · " + run.answered + "/" + run.total : rec ? "★".repeat(rec.stars) + " · " + "再練一次" : "開始" + " ›");
      b.onclick = () => openLesson(exp.id);
      bonus(entry,exp);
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
      if(workshop?.picture(ic,next.exp.id,"../"))ic.classList.add("pictured");
      else ic.innerHTML = ICONS.flask;
      const t = el("div", "continue-text", cont);
      el("p", null, t, (latest ? "接著上次的進度 · " : Object.keys(state.done).length ? "下一關" + " · " : "從第一關開始 · ") + next.mod.title);
      el("h2", null, t, next.exp.title);
      const totalDone = Object.keys(state.done).length;
      const meta = el("div", "continue-meta", t);
      const run = latest?.[1];
      const bar = el("div", "bar", meta); el("i", null, bar).style.width = Math.round((run ? run.answered / run.total : totalDone / FLAT.length) * 100) + "%";
      el("small", null, meta, run ? "已完成 " + run.answered + " / " + run.total + " 題" : "已通過 " + totalDone + " / " + FLAT.length + " 關");
      const go = el("button", "btn primary", cont, totalDone || run ? "繼續" : "開始");
      go.type = "button";
      go.addEventListener("click", () => openLesson(next.exp.id));
    } else {
      const t = el("div", "continue-text", cont);
      el("h2", null, t, "全部關卡都通過了！");
      const improve = FLAT.filter(f => state.done[f.exp.id].stars < 3);
      if (improve.length) el("button", "btn primary small", cont, "挑戰三星").onclick = () => {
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
      el("div", "unit-kicker", body, "第 " + (mi + 1) + " 單元 · " + m.track);
      el("h2", null, body, m.title);
      el("p", null, body, m.intro);
      const meter = el("div", "unit-meter", head);
      meter.style.setProperty("--p", Math.round(done / m.experiments.length * 100) + "%");
      el("span", null, meter, done + "/" + m.experiments.length);

      const path = el("div", "path", unit);
      m.experiments.forEach((exp, i) => {
        const wrap = el("div", "node-wrap", path);
        wrap.dataset.id = exp.id;
        const rec = state.done[exp.id];
        const isNext = next && next.exp.id === exp.id;
        const node = el("button", "node " + (rec ? "done" : isNext ? "next" : "fresh"), wrap);
        node.type = "button";
        node.setAttribute("aria-label",(rec?"":String(i+1).padStart(2,"0")+" · ")+exp.title+(rec?"（已通過，"+rec.stars+" 星）":""));
        node.id="start-level-"+exp.id;
        if(rec)node.innerHTML=ICONS.check;
        else node.textContent=String(i+1).padStart(2,"0");
        node.setAttribute("aria-haspopup", "dialog");
        node.addEventListener("click", e => { e.stopPropagation(); togglePop(wrap, exp, m, rec, isNext); });
        const info=el("div","level-info",wrap);
        if(isNext)wrap.classList.add("has-bubble");
        el("span","level-hint",info,isNext?(Object.keys(state.done).length?"下一關":"從這裡開始"):runs.has(exp.id)?"繼續作答":rec?"再練一次":"第 "+(i+1)+" 關");
        const label=el("label","node-label",info,exp.title);label.htmlFor=node.id;
        if(instruments?.get(exp.id))el("span","level-task",info,instruments.get(exp.id));
        if (rec) {
          const st = el("div", "node-stars", info);
          for (let s = 0; s < 3; s++) { st.insertAdjacentHTML("beforeend", STAR); if (s < rec.stars) st.lastChild.classList.add("on"); }
        }
        bonus(wrap,exp);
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
      el("p", null, pop, rec.stars < 3 ? "再練一次，拿到 3 星吧！" : "已經拿滿 3 星，可以再複習一次。");
    } else {
      el("p", null, pop, m.title + " · 第 " + (m.experiments.indexOf(exp) + 1) + " / " + m.experiments.length + " 關" + (isNext ? "" : "（可以跳著挑戰）"));
    }
    const go = el("button", "btn", pop, runs.has(exp.id) ? "繼續作答" : rec ? "再練一次" : "開始");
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
    el("b", null, tx, "「" + byId[info.id].exp.title + "」" + info.stars + " 星通過！");
    el("span", null, tx, nf ? (info.firstTime ? "解鎖下一關：" : "下一關：") + nf.exp.title : "+" + info.gained + " XP");
    if (nf) {
      const b = el("button", "btn primary small", t, "下一關");
      b.type = "button";
      b.addEventListener("click", () => { t.remove(); openLesson(nf.exp.id); });
    }
    toastTimer = setTimeout(() => { t.classList.add("out"); setTimeout(() => t.remove(), 320); }, 6000);
  }

  /* ------------------------------ 錯題本 ------------------------------ */
  function renderReview() {
    const list = $("#review-list"); list.innerHTML = "";
    const records = visibleMistakes();
    if (!records.length) { el("div", "review-empty", list, "目前沒有錯題。答錯的題目會自動收進這裡。"); return; }
    const groups = SAFE.dict();
    records.forEach(m => { (groups[m.id] = groups[m.id] || []).push(m); });
    const set = records.filter(m => m.item).reverse().slice(0, 5);
    if (set.length > 1) {
      const b = el("button", "btn primary review-set", list, "先練 " + set.length + " 題");
      b.onclick = () => openReview(set);
    }
    Object.keys(groups).forEach(id => {
      const f = byId[id]; if (!f) return;
      const g = el("article", "review-group", list);
      const h = el("div", "review-group-head", g);
      el("h2", null, h, f.exp.title);
      const redo = el("button", "btn blue small", h, "重練這關");
      redo.type = "button"; redo.addEventListener("click", () => openLesson(id));
      groups[id].forEach(m => {
        const it = el("div", "review-item", g);
        el("span", "review-kind", it, m.kind);
        if (m.item?.scenario) el("p", "review-x", it, m.item.scenario);
        el("p", "review-q", it, m.prompt);
        if (m.item?.table) renderTable(m.item.table, it);
        const controls = el("div", "review-controls", it);
        if (m.item) {
          const retry = el("button", "btn small", controls, "重答這一題");
          retry.onclick = () => openReview([m]);
        }
        const details = el("details", "", controls);
        el("summary", "", details, "看解答");
        if (m.tried) el("p", "review-x", details, "上次的答案" + " · " + m.tried);
        el("p", "review-a", details, "正解：" + m.answer);
        if (m.explain) el("p", "review-x", details, m.explain);
        if (!m.item) {
          const old = el("button", "btn small", details, "已複習，移出錯題本");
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
    predict: ["predict", "情境預測", '<svg viewBox="0 0 24 24"><path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z"/></svg>'],
    lab: ["lab", "調整實驗", ICONS.flask.replace("<svg ", '<svg ')],
    data: ["data", "數據判讀", ICONS.chart],
    scenario: ["scenario", "情境題", '<svg viewBox="0 0 24 24"><path d="M4 5h16v11H8l-4 4z"/></svg>'],
    calc: ["calc", "計算題", '<svg viewBox="0 0 24 24"><rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 7h8M8 12h2M12 12h2M8 16h2M12 16h2M16 12v4"/></svg>'],
    reason: ["concept", "推理題", '<svg viewBox="0 0 24 24"><path d="M4 12h6M14 12h6M7 9v6M17 9v6"/></svg>'],
    concept: ["concept", "觀念題", ICONS.book]
  };

  const NICE = [[1, "成正比"], [2, "與平方成正比"], [0.5, "與平方根成正比"], [-1, "成反比"], [-2, "與平方成反比"], [-0.5, "與平方根成反比"], [3, "與三次方成正比"]];
  function niceExponent(e) {
    if (e == null || !isFinite(e)) return null;
    const hit = NICE.find(([n]) => Math.abs(e - n) < 0.06);
    return hit ? hit[0] : null;
  }
  const relWord = (n, y, x) => {
    const hit = NICE.find(([k]) => k === n);
    if (n === 1) return "「" + y + "」與「" + x + "」成正比";
    if (n === -1) return "「" + y + "」與「" + x + "」成反比";
    if (n === 2) return "「" + y + "」與「" + x + "」的平方成正比";
    if (n === -2) return "「" + y + "」與「" + x + "」的平方成反比";
    if (n === 0.5) return "「" + y + "」與「" + x + "」的平方根成正比";
    if (n === -0.5) return "「" + y + "」與「" + x + "」的平方根成反比";
    if (n === 3) return "「" + y + "」與「" + x + "」的三次方成正比";
    return hit ? hit[1] : "";
  };
  const factorText = f => {
    if (Math.abs(f - 1) < 1e-9) return "不變";
    if (f > 1) return "變為 " + fmt(f) + " 倍";
    const inv = 1 / f;
    return Math.abs(inv - Math.round(inv)) < 1e-6 ? "變為原來的 1/" + Math.round(inv) : "變為 " + fmt(f) + " 倍";
  };
  const firstSentence = text => { const s = String(text || "").split(/[。；]/)[0]; return s ? s + "。" : ""; };

  function buildItems(f, S) {
    const { exp, mod } = f;
    const items = [];
    // 「模型判讀」「狀態」這類讀數是文字判定，不是可以拿來出題的物理量
    const qualitative = /判讀|狀態|判定|模式|提示|結論|是否/;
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
        prompt: "先猜猜看：把「" + x.label + "」從 " + settingText(rel.xs[0], x) + " 調到 " + settingText(rel.xs[rel.xs.length - 1], x) + "，這時「" + y.label + "」會怎麼變？",
        note: "猜錯不扣分，下一步會在實驗台上驗證。",
        options: ["變大", "變小", "幾乎不變"], fixedOrder: true, correct, prediction
      });
    }

    /* 量不到「一個量帶著一個量變」的實驗，問題是自己寫的（發射、記錄好幾筆、換磁極這一類） */
    if (ask) {
      prediction = { ask, correct: ask.ok };
      items.push({
        kind: "predict", noPenalty: true, title: exp.title,      // 不放 concept 的第一句：這幾個實驗那一句常常就是答案
        prompt: "先猜猜看：" + ask.q, note: "猜錯不扣分，下一步會在實驗台上驗證。",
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
        items.push({ kind: "lab", mode: "peak", rel: target, title: "把「" + y.label + "」調到最大",
          goal: "調整「" + x.label + "」，找出讓「" + y.label + "」最大的設定（最大約 " + withUnit(target.max, y.unit) + "）。",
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
        }).filter(o => (S.id !== "photoelectric" || o.g > 0) &&
          target.xs[o.k] !== x.initial && Math.abs(target.ys[o.k] - o.g) <= o.tol &&
          (!Number.isFinite(startY) || o.gap > o.tol * 1.5));
        candidates.sort((a, b) => a.edge - b.edge || a.plateau - b.plateau || b.gap - a.gap);
        const chosen = candidates[0];
        if (chosen) {
          const { g: goal, tol } = chosen;
          items.push({ kind: "lab", mode: "target", rel: target, title: "把「" + y.label + "」調到 " + withUnit(goal, y.unit),
            goal: "只調整「" + x.label + "」，讓「" + y.label + "」等於 <b>" + withUnit(goal, y.unit) + "</b>（誤差 ±" + withUnit(tol, y.unit) + " 內）。",
            test: v => Number.isFinite(v) && Math.abs(v - goal) <= tol + Number.EPSILON * Math.abs(goal),
            targetValue: goal, targetX: target.xs[chosen.k], tol, prediction });
        }
      }
    }
    if (S && !items.some(q => q.kind === "lab")) {
      const active = S.sliders.filter(s => !s.off);
      const need = Math.min(2, active.length);
      items.push({ kind: "lab", mode: "explore", title: "動手玩實驗台", prediction,
        ask: ask && ask.run ? ask : null, flat, need,
        goal: ask && ask.run ? ask.run : flat ? "改變「" + X(flat).label + "」，比較前後的「" + Y(flat).label + "」。"
          : need ? "至少調整 " + need + " 個參數，看看畫面怎麼變。" : "觀察實驗台，看清楚發生了什麼再繼續。" });
    }

    const quiz = [];

    /* ③ 數據判讀：表格數字由模型算出 */
    const dataRel = mono.find(r => verifiedPower(r) != null && r.xs.every(v => v > 0)) || pr;
    if (dataRel && dataRel.xs.length >= 5) {
      const x = X(dataRel), y = Y(dataRel);
      const n = verifiedPower(dataRel);
      if (n != null && dataRel.xs.every(v => v > 0)) {
        const options = shuffle([n, ...shuffle(NICE.map(a => a[0]).filter(k => k !== n && k !== 3)).slice(0, 3)]);
        quiz.push({ kind: "data", title: "看數據找關係",
          prompt: "實驗台記錄到下面這組數據（其他條件固定）。「" + y.label + "」和「" + x.label + "」的關係最接近？",
          table: { head: [x.label + (x.unit ? "（" + x.unit + "）" : ""), y.label + (y.unit ? "（" + y.unit + "）" : "")], rows: dataRel.xs.map((v, i) => [fmt(v), fmt(dataRel.ys[i])]) },
          options: options.map(k => relWord(k, y.label, x.label)), correct: options.indexOf(n),
          explain: "把「" + x.label + "」放大幾倍，看「" + y.label + "」放大幾倍：" + relWord(n, y.label, x.label) + "。" });
      } else {
        const k = 2;
        const ask = dataRel.xs[k], ans = dataRel.ys[k];
        const span = dataRel.ys[3] - dataRel.ys[1];
        const opts = [ans, dataRel.ys[1] - span, dataRel.ys[3] + span].map(Number);
        const uniq = opts.filter((v, i) => opts.findIndex(w => Math.abs(w - v) < Math.abs(span) * 0.05) === i);
        if (uniq.length === 3 && new Set(opts.map(fmt)).size === 3 &&
            (ans - dataRel.ys[1]) * (ans - dataRel.ys[3]) < 0) {
          const order = shuffle(uniq);
          quiz.push({ kind: "data", title: "從數據推估",
            prompt: "下表是實驗台記錄的數據。當「" + x.label + "」= " + withUnit(ask, x.unit) + " 時，「" + y.label + "」最可能是多少？",
            table: { head: [x.label + (x.unit ? "（" + x.unit + "）" : ""), y.label + (y.unit ? "（" + y.unit + "）" : "")],
              rows: [0, 1, 2, 3, 4].map(i => i === k ? [fmt(ask), "？"] : [fmt(dataRel.xs[i]), fmt(dataRel.ys[i])]), ask: k },
            options: order.map(v => withUnit(v, y.unit)), correct: order.indexOf(uniq[0]),
            explain: "數據是單調的：答案一定落在前後兩筆 " + withUnit(dataRel.ys[1], y.unit) + " 與 " + withUnit(dataRel.ys[3], y.unit) + " 之間。" });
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
      quiz.push({ kind: "reason", title: "比例推理",
        prompt: "其他條件都不變，只把「" + x.label + "」變為原來的 " + k + " 倍，「" + y.label + "」會？",
        options: order.map(factorText), correct: order.indexOf(ans),
        explain: relWord(n, y.label, x.label) + "。「" + x.label + "」變為 " + k + " 倍，「" + y.label + "」" + factorText(ans) + "。" });
    }

    /* ⑤ 控制變因：找出「不影響」的那個參數 */
    const inv = S ? S.invariants.map(i => S.relations[i]).find(r => rels.indexOf(r) >= 0) || null : null;
    if (inv && inv.r >= 0 && inv.s >= 0) {
      const y = Y(inv), comparison = { r: inv.r };
      // 干擾項必須確實改變同一個讀數，不能把第二個不變量也列為選項。
      // 局部才有意義的讀數（例如超過音速時的接近頻率）不能拿整個量程比較。
      const changing = mono.filter(r => r.r === inv.r && r.s !== inv.s &&
        r.xs[0] === X(r).min && r.xs[r.xs.length - 1] === X(r).max).map(r => r.s);
      if (changing.length >= 2) {
        const opts = shuffle([inv.s, ...shuffle(changing).slice(0, 3)]);
        quiz.push({ kind: "scenario", title: "控制變因",
          prompt: "每次從預設條件開始，只調整一個參數。改變哪一個參數時，「" + y.label + "」的讀數幾乎不變？",
          options: opts.map(i => S.sliders[i].label), correct: opts.indexOf(inv.s), canPeek: true, comparison,
          explain: "實驗台實測：「" + S.sliders[inv.s].label + "」從最小調到最大，「" + y.label + "」都維持在 " + withUnit(inv.first, y.unit) + " 左右。" });
      } else {
        quiz.push({ kind: "scenario", title: "控制變因",
          prompt: "從預設條件開始，只改變「" + S.sliders[inv.s].label + "」，其他條件固定。「" + y.label + "」會怎樣？",
          options: ["變大", "變小", "幾乎不變"], fixedOrder: true, correct: 2, canPeek: true, comparison,
          explain: "實驗台實測：「" + y.label + "」幾乎不受「" + S.sliders[inv.s].label + "」影響。" });
      }
    }

    /* ⑥ 情境應用：把量到的關係放進一個需要做決定的情境 */
    // 用中點和兩旁確實量過、顯示得出差異的刻度。另一根滑桿在預設狀態
    // 不影響讀數，未必在這個新起點也不影響，不能直接把它當成錯誤選項。
    const scRel = mono.find(r => r.xs.length >= 3 && r.ys.every((v, i) => !i ||
      (r.xs[i] > r.xs[i - 1] && fmt(v) !== fmt(r.ys[i - 1]) &&
       (r.direction === "up" ? v > r.ys[i - 1] : v < r.ys[i - 1]))));
    if (scRel) {
      const x = X(scRel), y = Y(scRel);
      const wantUp = Math.random() < 0.5;
      const mid = Math.floor(scRel.xs.length / 2), at = scRel.xs[mid];
      const to = mid + (wantUp === (scRel.direction === "up") ? 1 : -1);
      const move = i => "「" + x.label + "」→ " + settingText(scRel.xs[i], x);
      const others = [move(mid - 1), move(mid + 1), "維持原設定，多量幾次取平均"];
      const roles = ["在科展攤位示範", "在實驗課準備器材", "在社團寫實驗報告", "幫老師準備課堂演示"];
      const order = shuffle(others);
      quiz.push({ kind: "scenario", title: "情境題",
        prompt: "小安" + pick(roles) + "「" + exp.title + "」，起始設定為「" + x.label + "」= " + settingText(at, x) +
          "。他希望「" + y.label + "」比現在" + (wantUp ? "大" : "小") + "一些，而且一次只能改一個參數。哪個做法有效？",
        note: S.start ? "其他參數沿用實驗台預設值。比較時讓時間停在起點。" : "其他參數沿用實驗台預設值。",
        options: order, correct: order.indexOf(move(to)), canPeek: true, comparison: { r: scRel.r, s: scRel.s, x: at },
        explain: move(to) + "，「" + y.label + "」約為 " + withUnit(scRel.ys[mid], y.unit) + " → " + withUnit(scRel.ys[to], y.unit) +
          "。原設定不變，重複量測不會讓這個模型的讀數朝指定方向改變。" });
    }

    /* ⑦ 主站題庫：逐題撰寫的題目（情境、實驗設計、誤差判讀）與每次數值不同的計算題 */
    (BANK[exp.id] || []).slice(0, 2).forEach(q => {
      const order = shuffle(q.options.map((_, i) => i));
      const isCalc = /計算/.test(q.type || "");
      quiz.push({ kind: isCalc ? "calc" : "scenario", title: (q.type || "").split("·").pop().trim() || "情境題",
        prompt: q.prompt, formula: q.formula || "",
        options: order.map(i => q.options[i]), correct: order.indexOf(q.correct), hint: q.hint, explain: q.answer });
    });
    if (buildNumeric) {
      const nq = buildNumeric(exp.id, Math.floor(Math.random() * 1e9));
      if (nq) quiz.push({ kind: "calc", numeric: true, title: "計算題 · 每次數值不同", prompt: nq.prompt, unit: nq.unit,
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
      quiz.push({ kind: "concept", title: "觀念題",
        prompt: "下列哪一句是「" + exp.title + "」這個實驗的結論？",
        options: order.map(o => o.p), correct: order.findIndex(o => o.ok),
        explain: "「" + right + "」是本關的重點；其他敘述分別來自" + wrong.map(w => "「" + w.t + "」").join("、") + "。" });
      added++;
    }
    const formula = plainTex(exp.formula);
    if (quiz.length < 3 && formula && formula.length < 70) {
      const wrong = shuffle(far.filter(o => o.exp.formula)).map(o => ({ p: plainTex(o.exp.formula), t: o.exp.title }))
        .filter(o => o.p && o.p.length < 70 && o.p !== formula).slice(0, 3);
      if (wrong.length === 3) {
        const order = shuffle([{ p: formula, ok: true }, ...wrong]);
        quiz.push({ kind: "concept", title: "認公式",
          prompt: "做「" + exp.title + "」時，會用到下列哪一組關係式？",
          options: order.map(o => o.p), correct: order.findIndex(o => o.ok),
          explain: "其他三組分別屬於" + wrong.map(w => "「" + w.t + "」").join("、") + "。" });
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
      $("#combo-n").textContent = "連對 " + n;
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
    L.review = false; L.practiceOnly = false; L.onLabChange = null; L.evidence = L.labReport = L.attempt = null;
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
    main.innerHTML = '<div class="lab-loading"><div><div class="spinner"></div>正在準備「' + f.exp.title + '」的實驗台…</div></div>';
    labBox.hidden = true;
    $(".lab-dock, .peek-panel", labBox)?.remove();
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
    setFrame("embed.html?id=" + encodeURIComponent(id) + "&theme=light&duoGuide=1&maxh=" + maxh);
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
      el("h2", "q-title", main, "實驗台暫時無法開啟").id = "lesson-title";
      el("p", "q-prompt", main, "連線後可重試，或先做觀念題。暖身練習不計星星和經驗值，原進度會保留。");
      const retry = el("button", "btn primary", main, "重試實驗");
      retry.onclick = () => openLesson(L.f.exp.id);
      const practice = el("button", "btn", main, "先練觀念題");
      practice.onclick = () => { L.ready = false; labReady(true, true); };
      $("#lesson-step").textContent = "";
      retry.focus(); return;
    }
    L.practiceOnly = practiceOnly;
    // 拖動途中更新讀數，放手後才用最後的位置判定。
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
      el("h2", "q-title", main, "上次的作答結果").id = "lesson-title";
      el("p", "q-prompt", main, run.result.prompt);
      const hasBench = run.queue.some(q => q.canPeek && q.prompt === run.result.prompt);
      if (run.evidence?.at === run.answered || (run.result.tips && !hasBench)) renderEvidence(main, run.evidence?.at === run.answered);
      $("#lesson-step").textContent = run.answered + " / " + run.total;
      $("#lesson-bar").style.width = Math.round(run.answered / run.total * 100) + "%";
      setFoot(run.result.mode, run.result.title, run.result.text, run.result.tips);
      btnCheck.hidden = btnCheck.disabled = false;
      btnCheck.textContent = "繼續"; btnCheck.focus();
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
    el("h3", null, sh, "先休息一下嗎？").id = "sheet-title";
    el("p", null, sh, temporary ? "進度只在這個分頁內保留。" : "進度已存到這台裝置。下次可以從這裡繼續。");
    const stay = el("button", "btn primary", sh, "繼續作答"); stay.type = "button";
    const leave = el("button", "btn ghost", sh, "離開這一關"); leave.type = "button";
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
      const nextTip = el("button", "feedback-hint", feedback, "再一個提示");
      nextTip.type = "button";
      nextTip.onclick = () => {
        $("p", feedback).textContent = hint;
        nextTip.textContent = "看解答";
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

  // 舊進度只存題幹。須跟本次出題完全相同才能配圖，圖上也只帶入
  // 學生已知的控制量。不把探測到的讀數、圖線或答案交給繪圖程式。
  function predictionSettings(item, items, S) {
    if (item.kind !== "predict" || !S) return null;
    const prediction = items.find(q => q.kind === "predict" && q.prompt === item.prompt)?.prediction;
    // 這兩題問的是整段過程。核對手寫題中的固定值與起訖值，只畫三個
    // 可操作的設定。尤其拍頻題的中間點應是 f₂，不是範圍的算術平均。
    if (prediction?.ask) {
      const beats = S.id === "beats";
      if (!beats && S.id !== "polarization") return null;
      const [x, other] = S.sliders;
      if (!x || x.off || x.named || x.unit !== (beats ? "Hz" : "°")) return null;
      if (beats && (other?.unit !== "Hz" || !x.label.includes("f₁") || !other.label.includes("f₂"))) return null;
      const mid = beats ? other.initial : (x.min+x.max)/2;
      const step = (mid-x.from0)/x.step;
      if (!(x.min < mid && mid < x.max && Math.abs(step-Math.round(step)) < 1e-6)) return null;
      const known = beats ? [mid,x.min,x.max] : [x.min,x.max];
      const terms = prediction.ask.q.match(/\d+(?:\.\d+)?\s*(?:Hz|°)/g) || [];
      if (known.length !== terms.length || known.some((v,i)=>settingText(v,x) !== terms[i])) return null;
      const values = [x.min,mid,x.max];
      const text = values.map(v=>(beats ? "f₁ = " : "") + settingText(v,x));
      return {label:beats ? "f₂ = " + settingText(mid,other) + "\n" + "f₁ 波形（0.5 s）" : x.label,
        kind:S.id, values, text};
    }
    const rel = prediction?.rel;
    const x = rel && S.sliders[rel.s];
    if (!x || x.named || x.off || !rel.xs.length) return null;
    const values = [rel.xs[0], rel.xs[rel.xs.length - 1]];
    const text = values.map(v => Number.isFinite(v) ? settingText(v, x) : "");
    if (text[0] === text[1] || text.some(v => !v || !item.prompt.includes(v))) return null;
    const pair = { label: x.label, values, text, kind: "scale" };
    if ((S.id === "pendulum" || S.id === "pendulum-measure-g") && rel.s === 0 && x.unit === "m" &&
        rel.r === 0 && S.readouts[0].unit === "s" && values[0] > 0 && values[1] >= 8*values[0]) {
      // 測 g 的小角度固定為 8°。單擺則沿用模型的初始角。
      const angle = S.id === "pendulum" ? S.sliders[2]?.initial : 8;
      if (Number.isFinite(angle) && angle > 0 && angle <= 18) return { ...pair, kind: "pendulum", angle };
    }
    if (S.id === "reflection-boundary" && !x.unit && values[0] === 0 && values[1] === 1) pair.kind = "boundary";
    if (x.unit === "°") {
      if (["snell", "dispersion", "brewster-angle"].includes(S.id)) pair.kind = "incidence";
      if (["incline", "rolling-motion", "work-angle"].includes(S.id)) pair.kind = "angle";
    }
    return pair;
  }

  function predictionShape(parent, tag, attrs, label) {
    const node = document.createElementNS("http://www.w3.org/2000/svg", tag);
    for (const [name, value] of Object.entries(attrs)) node.setAttribute(name, value);
    if (label != null) node.textContent = label;
    parent.append(node);
    return node;
  }

  // 兩次釋放疊在同一張圖。先由懸點到球心按同比例畫出，再圈出短擺放大。
  // 窄螢幕改用橫式構圖，保留球心距、懸點和字級，不拉伸 SVG。
  function drawPendulum(parent, pair, tall) {
    const view = tall ? "portrait" : "landscape";
    const svg = predictionShape(parent, "svg", { class: "pendulum-" + view, "aria-hidden": true,
      viewBox: tall ? "0 0 380 350" : "0 0 328 152" });
    const draw = (tag, attrs, label) => predictionShape(svg, tag, attrs, label);
    const line = (x1,y1,x2,y2,stroke,w=1,dash="none") =>
      draw("line", { x1,y1,x2,y2,stroke,"stroke-width":w,"stroke-dasharray":dash });
    const dot = (cx,cy,r,fill,stroke="none",cls="") => draw("circle", { cx,cy,r,fill,stroke,class:cls });
    const text = (x,y,fill,size,label) => draw("text", { x,y,fill,"font-size":size,"text-anchor":"middle" }, label);
    const defs = draw("defs", {});
    function material(name, stops, metal = false) {
      const id = "duo-" + name + "-" + view;
      const paint = predictionShape(defs, metal ? "linearGradient" : "radialGradient",
        metal ? { id } : { id, cx: ".32", cy: ".25", r: ".75" });
      stops.forEach((color,i) => predictionShape(paint,"stop",{offset:i/(stops.length-1),"stop-color":color}));
      return "url(#" + id + ")";
    }
    const steel = material("steel",["#8da9c2","#ecfbff","#82a1bb","#415b78"],true);
    const copper = material("copper",["#fffef1","#ffd374","#e89932","#96500e"]);
    const jade = material("jade",["#fff","#92ffef","#2eddb8","#058677"]);
    const mint = "#94ffeb", gold = "#ffdc8f", pale = "#bfd4e6";
    const [px,py,len,stand,base] = tall ? [150,43,235,39,320] : [132,19,102,25,141];
    const angle = pair.angle*Math.PI/180, short = len*pair.values[0]/pair.values[1];
    const point = (x,y,d) => [x+d*Math.sin(angle), y+d*Math.cos(angle)];
    const [ax,ay] = point(px,py,short), [bx,by] = point(px,py,len);
    const pole = tall ? 10 : 6;
    draw("rect",{x:stand-pole/2,y:py-pole*2,width:pole,height:base-py+pole*2,rx:2,fill:steel});
    line(stand,py-pole,px+pole,py-pole,"#728faa",pole);
    line(stand,py-pole*1.25,px+pole,py-pole*1.25,"#ddf6ff",pole*.26);
    dot(stand,py-pole,pole,"#445b74",pale);
    dot(stand,py-pole,pole*.44,steel);
    draw("rect",{x:stand-2*pole,y:base-pole,width:px-stand+8*pole,height:pole,rx:3,fill:"#597690"});
    line(stand-pole*1.8,base-pole,px+5.8*pole,base-pole,pale,1.5);
    line(px,py,px,by+len*.03,"#9ab7cc",1,"3 4");
    line(px,py,bx,by,gold,tall?3:2,"6 4");
    line(px,py,ax,ay,mint,tall?4:2.6);
    line(px,py-pole,px,py,pale,pole*.65);
    dot(px,py,pole*.45,"#051b32",pale,"suspension");
    dot(ax,ay,pole*1.38/4,jade,mint,"short-bob");
    dot(bx,by,pole*1.38,copper,gold,"long-bob");
    const arc = len*.54, [hx,hy] = point(px,py,arc);
    draw("path",{d:"M"+px+" "+(py+arc)+"A"+arc+" "+arc+" 0 0 0 "+[hx,hy],fill:"none",stroke:pale,"stroke-width":1.6});
    text(hx+pole*3,hy+5,pale,tall?19:13,pair.angle+"°");
    const tx = (px+stand)/2;
    line(tx+pole*3,by,bx-pole*1.5,by,gold,1.5,"4 3");
    text(tx,by+pole,gold,tall?24:16,pair.text[1]);

    const [left,top,width,height] = tall ? [215,27,150,191] : [193,9,125,92];
    const [sx,sy] = [left+width*.19, top+(tall?43:25)];
    const [mx,my] = point(sx,sy,short*4);
    const cy = py+short*.5, radius = short*.88+pole*.65;
    dot(px,cy,radius,"none","#90e7d6");
    line(px+radius,cy,left,sy,mint);
    draw("rect",{x:left,y:top,width,height,rx:14,fill:"#092336",stroke:"#90e7d6"});
    line(sx-pole*1.5,sy-2,sx+pole*1.5,sy-2,pale,4);
    line(sx,sy,mx,my,mint,2.6);
    dot(sx,sy,pole*.54,"#061426",pale,"detail-pivot");
    dot(mx,my,pole*1.38,jade,mint,"detail-bob");
    const lx = left + width*.69;
    text(lx,sy+2,pale,tall?16:13,"放大 ×4");
    text(lx,my+5,mint,tall?21:16,pair.text[0]);
    const watch = py+len*.48;
    dot(tx,watch,pole*2.85,"#122d43",pale);
    line(tx-pole*.66,watch-pole*3.32,tx+pole*.66,watch-pole*3.32,pale,pole*.49);
    text(tx,watch+pole*.8,"#fff",tall?21:14,"T ?");
  }

  // 角度從參考線量起。固定端和自由端是兩種構造，不把代號當成量值。
  function drawSettingIcon(parent, pair, v) {
    const svg = predictionShape(parent,"svg",{viewBox:"0 0 56 38",fill:"none",stroke:"currentColor",
      "stroke-width":2.5,"stroke-linecap":"round"});
    const path = (d, stroke) => predictionShape(svg,"path",{d,stroke});
    if (pair.kind === "beats") {
      // 相同的半秒內只畫第一個音源，絕不合成或畫包絡線。
      const points = Array.from({length:121},(_,i)=>[2+i*52/120,19-11*Math.sin(Math.PI*v*i/120)]);
      path("M2 19H54","#688ca1");
      path("M"+points.join("L"),"currentColor");
    } else if (pair.kind === "polarization") {
      // 跟實驗台的旋鈕一樣沿右半圈走，刻線代表透光軸，不表示亮度。
      predictionShape(svg,"circle",{cx:28,cy:19,r:13,stroke:"#bfd6e5"});
      const dial = predictionShape(svg,"g",{transform:"rotate("+v+" 28 19)"});
      predictionShape(dial,"path",{d:"M28 9V29M23 11V27M33 11V27",stroke:"#dbefff","stroke-width":1.7});
      predictionShape(dial,"circle",{cx:28,cy:4,r:3,stroke:"none",fill:"currentColor"});
    } else if (pair.kind === "boundary") {
      path("M38 3V35","#afd0e6");
      if (v === 0) path("M38 10l8-7M38 18l8-7M38 26l8-7M38 34l8-7","#afd0e6");
      path("M6 19H33","currentColor");
      predictionShape(svg,"rect",{x:33,y:13,width:10,height:12,rx:v?5:0,fill:v?"#122d43":"currentColor"});
      if (v) path("M38 13V25","#afd0e6");
    } else {
      const incident = pair.kind === "incidence", angle = (incident ? v+90 : v)*Math.PI/180;
      const wide = pair.values.some(x => x > 90);
      const px = incident ? 46 : wide ? 28 : 10, r = wide ? 24 : 29;
      const point = d => [px+d*Math.cos(angle),33-d*Math.sin(angle)];
      path(incident?"M3 33H53M46 33V3":"M3 33H53","#a9c5d8");
      if (v) path("M"+(incident?[px,21]:[px+12,33])+"A12 12 0 0 0 "+point(12),"currentColor");
      path("M"+px+" 33L"+point(r),"currentColor");
      if (incident || wide) {
        const [x,y] = point(incident ? 8 : r);
        predictionShape(svg,"path",{d:"M0 0l-6 -3v6z",fill:"currentColor",stroke:"none",
          transform:"translate("+x+","+y+") rotate("+(incident ? 90-v : -v)+")"});
      }
      predictionShape(svg,"circle",{cx:px,cy:33,r:2,fill:"currentColor"});
    }
  }

  function renderPredictionModel(item) {
    const { id, title } = L.f.exp;
    if (!instruments?.has(id) || !workshop) return;
    // The instrument is a link. The numbers and scales explain the question
    // and belong in its description, outside the voice-control target.
    const image = el("div","prediction-model",main);
    image.dataset.instrument=id;
    workshop.picture(image,id,"../");
    const open = el("a","model-open",image,"認識器材");
    workshop.bind(open,id,{parts:true,root:"../"});
    open.title = open.textContent + " · " + title;
    open.setAttribute("aria-label",open.title);
    const pair = predictionSettings(item,L.items,L.lab?.summary);
    if (!pair) return;
    const desc = el("span",null,image,pair.label + " " + pair.text.join(" → "));
    desc.id = "prediction-settings";
    desc.hidden = true;
    open.setAttribute("aria-describedby",desc.id);
    if (pair.kind === "pendulum") {
      image.classList.add("pendulum-model");
      const art = $(".workspace-art",image);
      if (art) open.prepend(art);
      desc.textContent += "。兩次都從同一懸點釋放，初始角皆為 " + pair.angle + "°。小圖放大短擺。";
      drawPendulum(image,pair,true);
      drawPendulum(image,pair,false);
      return;
    }
    image.classList.add("settings-model");
    const boundary = pair.kind === "boundary";
    el("span","settings-label",image,boundary ? "反射端" : pair.label).setAttribute("aria-hidden",true);
    const row = el("span","settings-pair",image);
    if (pair.values.length === 3) row.classList.add("sweep");
    row.setAttribute("aria-hidden",true);
    const min = Math.min(0,...pair.values), max = Math.max(0,...pair.values);
    const pos = v => (v-min)/(max-min)*100 + "%";
    pair.values.forEach((v,i) => {
      const entry = el("span","setting-value",row);
      if (pair.kind === "scale") {
        // 同一零點和比例尺。負數往零的左邊畫，0 只留定位點。
        const scale = el("span","setting-scale",entry);
        scale.style.setProperty("--zero",pos(0));
        scale.style.setProperty("--value",pos(v));
      } else drawSettingIcon(entry,pair,v);
      el("strong","",entry,pair.text[i]+(boundary ? " "+(v ? "自由端" : "固定端") : ""));
    });
  }

  function next(selected = null) {
    clearInterval(L.poll);
    L.onLabChange = null;
    if (!L.restoring) L.attempt = null;
    if ($(".peek-panel", labBox)) {
      L.lab?.endReview();
      $(".peek-panel", labBox).remove();
    }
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
    btnCheck.textContent = "檢查"; btnCheck.disabled = true;
    lesson.classList.remove("answered-good");
    const [cls, label, icon] = KIND[item.kind] || KIND.concept;
    const kind = el("span", "q-kind " + cls, main);
    kind.innerHTML = icon; kind.appendChild(document.createTextNode((L.review ? L.f.exp.title + " · " : L.practiceOnly ? "暖身練習" + " · " : "") + (item.retry ? label + " · 再試一次" : label)));
    el("h2", "q-title", main, item.kind === "lab" ? L.f.exp.title : item.title);
    main.querySelector(".q-title").id = "lesson-title";
    main.querySelector(".q-title").tabIndex = -1;
    main.querySelector(".q-title").focus({ preventScroll: true });

    const withLab = item.kind === "lab";
    if (!withLab && L.lab?.aimAt) L.lab.aimAt(null);
    $(".lab-dock", labBox)?.remove();
    labBox.hidden = !withLab;
    $("#lesson-body").classList.toggle("with-lab", withLab);
    if (withLab) return renderLab(item);

    // 舊存檔的預測題可能帶有直接說出結論的概念句。
    if (item.kind === "predict") {
      renderPredictionModel(item);
      const route = el("ol", "trial-path", main);
      ["預測", "比較觀察", "達成目標", "歸納"].forEach(label => el("li", null, route, label));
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
      input.type = "text"; input.inputMode = "decimal"; input.autocomplete = "off"; input.placeholder = "輸入數值";
      input.setAttribute("aria-label", "你的答案");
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
    if (item.canPeek && L.lab?.beginReview) renderPeek(item);
  }

  // 讀舊存檔或補題時，保留原來的文字、答案及順序。只使用現行模型能
  // 重建、並且符合原題的起始條件。不要信任存檔提供的控制索引或讀數。
  function comparisonPlan(item, items, S) {
    const plan = items.find(q => q.comparison && q.title === item.title)?.comparison;
    if (!plan || !item.prompt.includes("「" + S.readouts[plan.r].label + "」")) return null;
    if (plan.s != null) {
      const x = S.sliders[plan.s];
      if (!item.prompt.includes("「" + x.label + "」= " + settingText(plan.x, x) + "。")) return null;
    }
    return plan;
  }
  function renderPeek(item) {
    const lab = L.lab, S = lab.summary, plan = comparisonPlan(item, L.items, S);
    if (!plan) return;
    const y = S.readouts[plan.r];
    const peek = el("button", "btn small peek", main, "回實驗台看看");
    peek.type = "button";
    peek.setAttribute("aria-controls", labBox.id);
    peek.setAttribute("aria-expanded", "false");
    const panel = el("section", "peek-panel");
    labBox.prepend(panel);
    const info = el("div", "peek-values", panel);
    const x = S.sliders[plan.s];
    el("strong", "", info, (x ? "起始設定" + " " + x.label + " = " + settingText(plan.x, x) + " · " : "") + y.label);
    const readings = el("div", "", info);
    readings.setAttribute("role", "status");
    const note = el("div", "peek-alert", info);
    const reset = el("button", "peek-reset", panel, "重設本題條件");
    const back = el("button", "peek-back", panel, "回題目");
    reset.type = back.type = "button";
    let origin, baseline;
    const same = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);
    function update() {
      if (!origin || labBox.hidden || L.current !== item || L.lab !== lab) return;
      const now = lab.settings();
      const advanced = lab.advanced();
      const changed = now.filter((v, i) => v !== origin[i]).length;
      const value = advanced ? "—" : lab.reviewReading(plan.r);
      const line = "起點" + " " + baseline + " → " + "目前" + " " + value;
      if (readings.textContent !== line) readings.textContent = line;
      note.textContent = advanced ? "時間已改變，請重設本題條件再比較。" :
        changed > 1 ? "多項設定已改變，請每次只改一項。" :
        x && !lab.fixed(plan.s) ? "其他條件已改變，請重設後再試。" : "";
      if (L.phase !== "answer" || lab.adjusting() || same(now, L.attempt || origin)) return;
      L.attempt = same(now, origin) ? null : now;
      remember();
    }
    function begin(resume) {
      lab.beginReview(plan);
      origin = lab.settings();
      baseline = lab.reviewReading(plan.r);
      if (resume && L.attempt && !lab.resumeReview(L.attempt)) lab.beginReview(plan);
      update();
    }
    function toggle() {
      const on = labBox.hidden;
      if (!on) { lab.pause(); update(); }
      labBox.hidden = !on;
      $("#lesson-body").classList.toggle("with-lab", on);
      peek.setAttribute("aria-expanded", String(on));
      peek.textContent = on ? "收起實驗台" : "回實驗台看看";
      if (on) {
        lab.aimAt(plan.s ?? null);
        if (!origin) begin(true);
        else update();
        L.onLabChange = update;
        labBox.scrollIntoView({ block: "start" });
        reset.focus({ preventScroll: true });
      } else {
        L.onLabChange = null;
        const choice = $(".choice[aria-checked=true]", main) || $(".choice", main);
        (L.phase === "answer" ? choice : peek).focus({ preventScroll: true });
        $("#lesson-body").scrollTop = 0;
      }
    }
    peek.onclick = back.onclick = toggle;
    reset.onclick = () => begin(false);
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
    "measurement-error": "先記下未校零的平均誤差。校零後用相同次數再量，哪一組更接近真值？",
    "inertia": "推力停止後記下速度。再等一下，速度還一樣嗎？換成有摩擦的地面再試。",
    "collision2d": "先記下等質量碰撞後的夾角。只改瞄準位置，夾角和兩球各自的方向有什麼不同？",
    "recoil": "第一次發射後記下後座速度。保持砲彈質量和速度不變，再換較重的砲。",
    "ballistic-pendulum": "記下合體後的上升高度。只改子彈質量再發射，哪一次擺得高？",
    "work-energy": "兩次都讓小車跑到底再比較速度。哪兩個設定必須保持一樣？",
    "heat-engine-principle": "在塞子噴出前記下內能。比較噴出前後的讀數，別把一開始的冷水當成基準。",
    "lens-displacement": "第一次成像清晰時，記下放大或縮小。繼續移動透鏡，還有哪些位置能看清楚？",
    "lenz": "記下 N 極接近時的現象。保持磁極不變，只改成遠離，檢流計怎麼偏轉？",
    "em-spectrum": "先記下可見光是否能游離原子。再比較波長更長和更短的電磁波。",
    "geiger-statistics": "先記下短時間窗的相對標準差。兩組使用相同的計數次數，比較波動所占的比例。",
    "incline-friction-coefficient": "先看原本的臨界角。只改木塊質量，比較滑動前的臨界角有沒有改變。",
    "reflection-boundary": "看波峰反射後朝哪邊。換一種繩端，再比較反射相位。"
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
        change = crossed ? "越過目標" : v === last.v ? "讀數不變" :
          delta(v) < delta(last.v) ? "更接近了" : "離目標更遠";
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
      if (level === 1) return "這題只要動「" + x.label + "」，其他參數先不要碰（控制變因）。";
      if (peak) return level === 2 ? "分別試試兩端和中間，比較哪裡的讀數最大。"
        : "改變方向後也要試另一側。從讀數較大的那一側逐格調，直到讀數不再增加。";
      if (below && above && below.pos !== above.pos) {
        const pair = [below.pos, above.pos].sort((a, b) => a - b);
        return "一筆偏高、一筆偏低。把「" + x.label + "」移到 " + settingText(pair[0], x) + " ～ " + settingText(pair[1], x) +
          (level === 2 ? " 之間再量一次。" : " 之間的中間刻度，再用新讀數縮小範圍。");
      }
      if (!last) return "先記下起點。每次只改一個條件，比較前後的變化。";
      const up = (last.v < item.targetValue) === (item.rel.direction === "up");
      return "「" + x.label + (up ? "」往大的方向調" : "」往小的方向調") +
        (level === 2 ? "，留意差距有沒有縮小。" : "。先大步找出目標兩側，再回頭逐格試。");
    }
    reset();
    return { record, reset, hint, get best() { return best; }, get change() { return change; } };
  }

  // Two real readings, including non-monotone and constant relations. No
  // inferred curve or unobserved model samples are drawn between points.
  function evidencePlot(card, data, body) {
    const {points, units} = data.plot;
    const open = el("button", "chart-open", card, "畫成圖，比較兩筆");
    open.type = "button";
    const area = el("section", "evidence-plot", card);
    area.hidden = true;
    open.setAttribute("aria-expanded","false");
    const pair = el("div", "plot-pair", area);
    function chooser(name, index) {
      const label = el("label", "", pair);
      el("strong", "", label, name);
      const select = el("select", "", label);
      data.rows.forEach((r,i)=>{ el("option","",select,r[0]).value=String(i); });
      select.value = String(index);
      select.onchange = draw;
      return select;
    }
    const a = chooser("①", 0), b = chooser("②", points.length-1);
    const heading = el("small", "plot-axis", area, "↑ " + data.head[2] + (units[1] ? " (" + units[1] + ")" : ""));
    const shape = (parent,tag,attrs,label) => {
      const svg = document.createElementNS("http://www.w3.org/2000/svg",tag);
      for(const [k,v] of Object.entries(attrs)) svg.setAttribute(k,v);
      if(label!=null) svg.textContent=label;
      parent.append(svg);
      return svg;
    };
    const plot = shape(area,"svg",{viewBox:"0 0 288 152",role:"img"});
    const axisX = el("small","plot-axis",area,data.head[1]+(units[0] ? " ("+units[0]+")" : "")+" →");
    const result = el("p","plot-result",area);
    result.setAttribute("role","status");
    el("small","plot-caption",area,"點圖選第 ② 筆。差值先用原始讀數計算，再四捨五入。");
    const limits = i => {
      const values=points.map(p=>p[i]);
      const lo=Math.min(...values), hi=Math.max(...values);
      return {lo,hi,f:v=>lo===hi ? 0.5 : (v-lo)/(hi-lo)};
    };
    const x=limits(0),y=limits(1);
    function draw() {
      const i=Number(a.value), j=Number(b.value), p=points[i], q=points[j];
      [...body.children].forEach((row,k)=>{
        row.classList.toggle("reading-a",!area.hidden&&k===i);
        row.classList.toggle("reading-b",!area.hidden&&k===j);
      });
      plot.replaceChildren();
      if(area.hidden)return;
      const line=(x1,y1,x2,y2,dash)=>shape(plot,"line",{x1,y1,x2,y2,stroke:dash?"#648096":"#ccdae6","stroke-dasharray":dash?"4 3":"none"});
      const tag=(x,y,t,anchor)=>{
        const s=shape(plot,"text",{x,y,"text-anchor":anchor,fill:"#344a60","font-size":12},t);
        if(t.length>8){s.setAttribute("textLength",54);s.setAttribute("lengthAdjust","spacingAndGlyphs");}
      };
      for(let k=0;k<=4;k++) {
        line(68+k*48,14,68+k*48,124);
        line(68,14+k*27.5,260,14+k*27.5);
      }
      function ends(v) {
        if (v.lo===v.hi) return [fmt(v.lo)];
        const values = [v.lo,v.hi].map(fmt);
        return values[0]===values[1] ? [v.lo,v.hi].map(n=>String(Number(n.toPrecision(12)))) : values;
      }
      ends(x).forEach((s,k,l)=>tag(l.length===1?164:k?260:68,145,s,"middle"));
      ends(y).forEach((s,k,l)=>tag(58,l.length===1?73:k?18:128,s,"end"));
      const pts=points.map(([u,v])=>[68+x.f(u)*192,124-y.f(v)*110]);
      for(const index of [i,j]) {
        const [cx,cy]=pts[index];
        line(68,cy,cx,cy,true);line(cx,cy,cx,124,true);
      }
      for(const [cx,cy] of pts) shape(plot,"circle",{cx,cy,r:3.75,fill:"#647889"});
      const [cx,cy]=pts[i], [u,v]=pts[j];
      shape(plot,"circle",{cx,cy,r:8.5,fill:"#fff",stroke:"#087962","stroke-width":3});
      shape(plot,"rect",{x:u-5,y:v-5,width:10,height:10,transform:"rotate(45 "+u+" "+v+")",fill:"#1563c1"});
      const signed=(n,unit)=>(n>0?"+":"")+window.PhysicsLabFormula.minus(withUnit(n,unit));
      result.textContent=i===j?"請選不同的兩筆記錄。":p[0]===q[0]&&p[1]===q[1]?"兩筆設定和讀數都相同。":
        "① → ②　"+data.head[1]+" "+signed(q[0]-p[0],units[0])+"　"+data.head[2]+" "+signed(q[1]-p[1],units[1]);
      plot.setAttribute("aria-label",axisX.textContent+" · "+heading.textContent+"　① "+data.rows[i].join(" ")+"　② "+data.rows[j].join(" "));
    }
    open.onclick=()=>{
      area.hidden=!area.hidden;
      open.setAttribute("aria-expanded",String(!area.hidden));
      draw();
      if(!area.hidden)area.scrollIntoView({block:"nearest"});
    };
    // Let a learner pick any measured dot directly after choosing a baseline.
    plot.addEventListener("click",event=>{
      const matrix=plot.getScreenCTM();
      if(!matrix)return;
      const p=new DOMPoint(event.clientX,event.clientY).matrixTransform(matrix.inverse());
      let best=23;
      points.forEach(([u,v],i)=>{
        const d=Math.hypot(p.x-68-x.f(u)*192,p.y-124+y.f(v)*110);
        if(d<best){best=d;b.value=String(i);}
      });
      draw();
    });
  }

  function renderEvidence(parent, open) {
    const data = L.evidence;
    if (!data) return;
    const card = el("details", "trial-evidence", parent);
    card.open = open;
    el("summary", null, card, "我的實驗證據");
    const table = el("table", "task-live", card);
    table.setAttribute("aria-label", "實驗記錄");
    const names = el("tr", null, el("thead", null, table));
    data.head.forEach(label => { el("th", null, names, label).scope = "col"; });
    const body = el("tbody", null, table);
    for (const [label, ...values] of data.rows) {
      const row = el("tr", label === "達標" ? "achieved" : null, body);
      el("th", null, row, label).scope = "row";
      values.forEach(v => el("td", null, row, v));
    }
    if (data.plot) evidencePlot(card,data,body);
    if (data.forecast) el("p", "trial-forecast", card, data.forecast);
  }

  function hasReading(value) {
    return !!value && !/^[\s—−?？…-]+$/.test(value);
  }
  // 發射、記錄類實驗達成條件後仍可繼續操作。固定第一次達標的讀數，
  // 不把之後換設定、再發射或等待動畫結束後的值當成達標證據。
  function observationLog(see) {
    let initial, earned, held, after, samples;
    function pin(value) { held = value; after = !!earned; }
    function record(now, got, trial) {
      // 多次發射或多個波段的紀錄要保留當時的條件，不能只看最後一格儀表。
      // 首次取齊後固定這一組，後續自由操作與手記都不會混入比較資料。
      if (!samples && got && trial?.rows?.length >= 2 && trial.rows.every(row => hasReading(row[1]))) {
        const rows = trial.rows;
        samples = (rows.length > 6 ? [rows[0], ...rows.slice(-5)] : rows).map(row => row.slice());
      }
      if (samples) return { observations: true, head: ["條件或階段", "觀察結果"], rows: samples,
        memo: held ? "我記下的" + " · " + see + " " + held : "" };
      if (!initial) initial = now;
      if (!earned && got) earned = now;
      if (!earned) return null;
      const rows = [["起點", initial]];
      if (held && !after) rows.push(["我記下的", held]);
      rows.push(["達標", earned]);
      if (held && after) rows.push(["我記下的", held]);
      if (hasReading(now) && now !== rows[rows.length - 1][1]) rows.push(["完成時", now]);
      return { head: ["階段", see], rows };
    }
    return { record, pin, get held() { return held || ""; } };
  }

  function trialGuide(item, task, tools, active) {
    const lab = L.lab, S = lab.summary, rel = item.rel || item.flat;
    const x = rel && S.sliders[rel.s], y = rel && S.readouts[rel.r];
    const values = trialValues(item, S);
    let log = item.ask && observationLog(item.ask.see);
    const coach = item.rel ? trialCoach(item, x, S.current[rel.r]) : null;
    const toggle = el("button", "btn small trial-toggle", tools, values.length ? "試讀刻度" : item.ask ? "記下觀察" : "對照預測");
    const mission = el("a", "btn small duo-mission", tools, "專題任務 ↗");
    mission.href = "../missions.html#" + L.f.exp.id + "/studio"; mission.target = "_blank"; mission.rel = "noopener";
    window.PhysicsWorkspace?.bind(mission,L.f.exp.id,{root:"../"});
    if (mission.dataset.instrument) benchLabel(mission);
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
    const opts = item.prediction?.ask?.a || ["變大", "變小", "幾乎不變"];
    if (item.prediction && opts[L.predictionPick]) {
      const scope = item.prediction.rel ? x.label + " ↑ · " + y.label + " " : "";
      el("p", "trial-guess", panel, "你的預測「" + scope + opts[L.predictionPick] + "」");
    }
    const prompt = observe[S.id] || (values.length
      ? "依序試試下方刻度，觀察讀數的變化。試完再自己調到目標。"
      : "先記下起點。每次只改一個條件，比較前後的變化。");
    const instruction = el("p", "trial-prompt", panel, prompt);
    const actions = el("div", "trial-actions", panel);
    const status = el("p", "trial-status", panel);
    status.setAttribute("role", "status");
    // 手機捲到控制區時，保留一行目標與讀數，避免整張任務卡擋住畫布。
    const dock = el("div", "lab-dock");
    labBox.prepend(dock);
    const reading = el("span", null, dock);
    const back = el("button", null, dock, item.rel ? "↑" : "↑ 回任務");
    back.type = "button";
    back.setAttribute("aria-label", "↑ 回任務");
    let goalCell, nowCell, gapCell;
    if (item.rel) {
      dock.classList.add("calibration");
      function valueCell(label) {
        const cell = el("span", "dock-cell", reading);
        el("small", "", cell, label);
        return el("strong", "", cell);
      }
      goalCell = valueCell("目標");
      goalCell.textContent = withUnit(item.targetValue, y.unit);
      nowCell = valueCell("目前");
      gapCell = valueCell("差距");
    }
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
      const find = el("button", "trial-find", panel, "換我調整「" + x.label + "」");
      find.type = "button";
      find.onclick = () => { if (active()) { open(false); lab.focus(rel.s); } };
    } else if (item.ask) {
      pin = el("button", "btn small", actions, "記下這筆");
      pinMobile = el("button", null, dock, "記下這筆");
      dock.insertBefore(pinMobile, back);
      pin.type = pinMobile.type = "button";
      pin.onclick = pinMobile.onclick = () => {
        if (!active() || lab.pending()) return;
        log.pin(lab.observation());
        status.textContent = "已記下 " + log.held;
        L.onLabChange?.();
      };
    }
    function report(v, got, trial) {
      if (rel) {
        const points = [];
        const row = (label, pos, value) => {
          points.push([pos,value]);
          return [label, settingText(pos, x), withUnit(value, y.unit)];
        };
        const rows = [row("起點", x.initial, S.current[rel.r])];
        samples.forEach((s, i) => {
          if (Number.isFinite(s.reading)) rows.push(row("試讀 " + String.fromCharCode(65 + i), s.v, s.reading));
        });
        const best = coach?.best;
        if (best && !samples.some(s => s.v === best.pos && Number.isFinite(s.reading))) {
          rows.push(row("試調最佳", best.pos, best.v));
        }
        rows.push(row("達標", lab.slider(rel.s), v));
        return { head: ["階段", x.label, y.label], rows, plot:{points,units:[x.unit,y.unit]} };
      }
      return log.record(v, got, trial);
    }
    function display(v, fixed = true, detail = "") {
      const now = rel ? withUnit(v, y.unit) : item.ask ? lab.observation() : "";
      const held = log?.held;
      if (pin) {
        pin.disabled = pinMobile.disabled = !hasReading(now);
        const label = held ? "改記這筆" : "記下這筆";
        if (pin.textContent !== label) pin.textContent = pinMobile.textContent = label;
      }
      if (item.rel) {
        const value = now || "—";
        if (nowCell.textContent !== value) nowCell.textContent = value;
        const delta = v - item.targetValue;
        const distance = !fixed ? "請重設其他條件" : !Number.isFinite(v) ? "—" :
          item.test(v) ? (lab.adjusting?.() ? "放開確認讀數" : "已達標") :
          (delta < 0 ? "−" : "+") + withUnit(Math.abs(delta), y.unit);
        if (gapCell.textContent !== distance) gapCell.textContent = distance;
        dock.classList.toggle("in-range", fixed && item.test(v));
        return held;
      }
      const goal = item.ask?.see || y?.label || "";
      const display = !fixed ? "請重設其他條件" : goal + "　" + (held ? held + " → " : "") + (now || "—") + detail;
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
          status.textContent = "讀數變化 " + changes.join(" → ") + "。接著要往哪邊調？";
        } else status.textContent = "再試另一個刻度，比較讀數。";
        pending = null;
      }
      const manual = demo == null;
      if (coach && fixed && !lab.adjusting?.() && !item.test(value)) coach.record(current, value, manual);
      const detail = coach && fixed && Number.isFinite(value) ? " · " + difference(value) : "";
      display(value, fixed, detail);
      return manual;
    }
    function difference(v) {
      const gap = (v > item.targetValue ? "比目標高 " : "比目標低 ") + withUnit(Math.abs(v - item.targetValue), y.unit);
      if (lab.adjusting?.()) return item.test(v) ? "放開確認讀數" : gap;
      return item.test(v) ? "請自己調整到目標" : (coach.change ? coach.change + " · " : "") + gap;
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
    const assigned = item.rel || item.flat;
    lab.aimAt?.(assigned ? assigned.s : null);
    const task = el("div", "task", main);
    if (item.rel) task.classList.add("calibrate");
    el("h3", null, task, item.mode === "explore" ? "任務" : "目標").insertAdjacentHTML("afterbegin", item.mode === "explore" ? ICONS.flask : '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3.5"/></svg>');
    const goal = el(item.ask ? "ol" : "p", "task-goal", task);
    if (item.ask) {
      // 操作題保留原實驗指定的順序與按鈕名稱。
      item.ask.run.split("。").filter(Boolean).forEach(s => el("li", null, goal, s + "。"));
    } else goal.innerHTML = item.goal;
    const hints = el("div", "task-hints");
    const tools = el("div", "task-tools");
    const resetBtn = el("button", "btn small ghost", null, item.rel ? "重設" : "重設實驗台");
    resetBtn.title = "重設實驗台";
    resetBtn.setAttribute("aria-label","重設實驗台");
    resetBtn.type = "button";
    const active = () => L.current === item && L.lab === lab && L.phase === "answer";
    const guide = trialGuide(item, task, tools, active);
    const panel = $(".trial-panel", task);
    const place = () => task.append(hints, tools, panel);
    const warning = el("p", "task-hint", hints, "其他條件也改變了。重設後，再只調整指定的參數。");
    warning.setAttribute("role", "status");
    warning.hidden = true;
    const advice = el("p", "task-hint", hints);
    advice.setAttribute("role", "status");
    advice.hidden = true;
    const exploring = item.mode === "explore";
    const hintName = exploring ? "遇到困難" : "提示";
    const hintBtn = el("button", "btn small task-help", tools, hintName);
    hintBtn.type = "button";
    let level = 0;
    function showHint() {
      if (!level) return;
      advice.hidden = !warning.hidden;
      if (advice.hidden) return;
      const message = exploring ? observe[S.id] || "先記下起點。每次只改一個條件，比較前後的變化。" : guide.coach.hint(level);
      if (advice.textContent !== message) advice.textContent = message;
    }
    hintBtn.onclick = () => {
      if (!active()) return;
      level++;
      showHint();
      if (level === (exploring ? 2 : 3)) {
        hintBtn.disabled = true;
        setFoot("info", "還沒看到結果嗎？", "可以重設實驗台再試，或先跳過，這題會記一次失誤。");
        btnSkip.hidden = false;
      } else hintBtn.textContent = "再提示";
    };
    tools.appendChild(resetBtn);
    L.labReport = null;
    let observed = false, startCount = lab.interactions();
    btnCheck.disabled = true;
    function clearTrial() {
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
      startCount = lab.interactions();
    }
    let resets = lab.resets?.();
    resetBtn.addEventListener("click", () => {
      if (!active()) return;
      lab.reset();
      resets = lab.resets?.();
      clearTrial();
    });
    // 點選控制項時立即讀數。播放中模型會自行前進，仍要定期檢查。
    function watch(read) {
      const tick = () => {
        if (!active() || lab.pending()) return;
        // 實驗台內的「全部重設」也要清掉這一輪保存的觀察值和手記。
        if (resets !== lab.resets?.()) { resets = lab.resets(); clearTrial(); }
        read();
      };
      L.onLabChange = tick;
      L.poll = setInterval(tick, 200);
      tick();
    }

    if (exploring) {
      const rel = item.flat;
      const list = el("ul", "task-checklist", task);
      list.setAttribute("aria-live", "polite");
      const step = el("li", null, list, item.ask ? "觀察指定的實驗結果" : rel ? "調整指定的參數" : item.need ? "調整 " + item.need + " 個不同的參數" : "觀察實驗台");
      const waiting = step.textContent;
      const see = item.ask ? item.ask.see : rel ? S.readouts[rel.r].label : "";
      const value = see ? el("p", "q-note", task) : null;
      const samples = item.ask && el("table", "task-live trial-observations", task);
      if (samples) samples.setAttribute("aria-label", "觀察結果");
      let shown;
      place();
      btnCheck.textContent = "完成";
      watch(() => {
        if (item.ask) {
          // 曾經觀察到即可，例如塞子噴出後又會掉回來。單純等待不能代替操作。
          const got = lab.got(), trial = lab.trial?.();
          const rows = trial?.rows || [];
          const measured = rows.filter(row => hasReading(row[1])).length;
          const detail = measured < rows.length ? " · " + measured + " / " + rows.length : "";
          const held = guide.display(null,true,detail), now = lab.observation() || "—";
          L.labReport = guide.report(now,got,trial);
          observed = !!L.labReport;
          const snapshot = L.labReport?.observations ? L.labReport.rows : rows;
          const key = JSON.stringify(snapshot);
          if (key !== shown) {
            shown = key;
            samples.hidden = !snapshot.length;
            samples.replaceChildren();
            const body = el("tbody", "", samples);
            for (const [name, reading] of snapshot.slice(0, 6)) {
              const row = el("tr", "", body);
              el("th", "", row, name).scope = "row";
              el("td", "", row, reading);
            }
          }
          const text = (!observed && trial?.note) || trial?.live?.join(" · ") || see + " · " + (held ? held + " → " : "") + now;
          if (value && value.textContent !== text) value.textContent = text;
        } else if (rel) {
          const x = S.sliders[rel.s], y = S.readouts[rel.r], v = lab.read(rel.r);
          warning.hidden = lab.fixed(rel.s);
          guide.update(v, warning.hidden);
          value.textContent = see + " · " + withUnit(S.current[rel.r], y.unit) + " → " + withUnit(v, y.unit);
          observed = warning.hidden && !lab.adjusting?.() && lab.slider(rel.s) !== x.initial && Number.isFinite(v) &&
            Math.abs(v - S.current[rel.r]) <= Math.max(1e-9, Math.abs(S.current[rel.r]) * 0.01);
          L.labReport = observed ? guide.report(v) : null;
        } else {
          const moved = S.sliders.filter((s, i) => !s.off && lab.slider(i) !== s.initial).length;
          guide.display();
          observed = item.need ? moved >= item.need : lab.interactions() > startCount;
        }
        showHint();
        step.classList.toggle("ok", observed);
        const stepText = observed ? "已達標，可以按「完成」" : waiting;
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
    el("th", null, base, "起點").scope = "row";
    el("td", null, base, settingText(x.initial, x));
    el("td", null, base, withUnit(S.current[rel.r], y.unit));
    const liveRow = el("tr", null, grid);
    el("th", null, liveRow, "目前").scope = "row";
    const setting = el("td", null, liveRow), now = el("strong", null, el("td", null, liveRow));
    const meter = el("div", "task-meter", task), fill = el("i", null, meter);
    meter.setAttribute("role", "meter");
    meter.setAttribute("aria-label", "接近目標的程度");
    meter.setAttribute("aria-valuemin", "0");
    meter.setAttribute("aria-valuemax", "100");
    const distance = el("p", "trial-distance", task);
    distance.setAttribute("role", "status");
    const gap = Math.abs(S.current[rel.r] - item.targetValue) || Math.abs(rel.max - rel.min) || 1;
    place();
    btnCheck.hidden = true;
    foot.hidden = true;
    el("p", "q-note task-auto", task, "放開滑桿後確認讀數，也可以用加減鍵微調。");
    watch(() => {
      const v = lab.read(rel.r), currentX = lab.slider(rel.s);
      now.textContent = window.PhysicsLabFormula.minus(withUnit(v, y.unit));
      setting.textContent = window.PhysicsLabFormula.minus(settingText(currentX, x));
      warning.hidden = lab.fixed(rel.s);
      const manual = guide.update(v, warning.hidden);
      const ok = warning.hidden && !lab.adjusting?.() && manual && currentX !== x.initial && item.test(v);
      distance.hidden = meter.hidden = !warning.hidden || !Number.isFinite(v);
      const message = distance.hidden ? "" : ok ? "已達標" : guide.difference(v);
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
        setFoot("info", "請確認數值格式", "只輸入數字，單位已列在旁邊。可用小數或科學記號，例如 0.25 或 2.5e-1。");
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
      const boundary = value > answer ? "算出的值偏高。" : "算出的值偏低。";
      const factor = Math.abs(value / answer);
      if (value && answer && Math.sign(value) !== Math.sign(answer)) {
        return ["正負號不符。題目問的是大小，還是有方向的量？", "先標出正方向，再檢查代入時每個量的符號。"];
      }
      if (value && answer && (factor >= 9 || factor <= 1 / 9)) {
        return [boundary + "差了約一個數量級以上，先檢查單位。", "把每個數寫成科學記號，分開核對係數和指數，再換成題目要的單位。"];
      }
      if (answer && Math.abs(value - answer) <= Math.abs(answer) * item.tolerance * 2) {
        return [boundary + "已經很接近了。", "先保留中間步驟的小數，算到最後再四捨五入。"];
      }
      return [boundary + "先估算合理的範圍。", item.hint || "先用符號整理出未知量，再代入數值，檢查單位是否相消。"];
    }
    if (item.table) {
      const { rows, ask, head } = item.table;
      if (rows[ask - 1] && rows[ask + 1]) return [
        "找出問號前後兩筆，第二欄的讀數往哪個方向變？",
        "把你的選項和 " + rows[ask - 1][1] + "、" + rows[ask + 1][1] + " 比較，是否落在兩者之間？"
      ];
      if (rows.length > 1) return [
        "先比方向。第一欄增加時，第二欄也增加嗎？",
        "比較前兩筆「" + head[0] + "」" + rows[0][0] + " → " + rows[1][0] + " 與「" + head[1] + "」" +
          rows[0][1] + " → " + rows[1][1] + "。兩欄各變成原來的幾倍？"
      ];
    }
    if (item.kind === "reason") return ["先判斷變大或變小，再比較倍數。", "把新舊兩式相除，消去不變的量。倍數需要平方、開根號或取倒數嗎？"];
    if (item.canPeek) return ["你的選項會改變哪一個條件？", "回實驗台只改這個條件，比較兩次讀數，是否符合題意？"];
    if (item.kind === "concept") return ["先圈出這關實際操作和量測的量。", "逐一檢查選項中的物理量，哪些屬於其他實驗？"];
    return [item.kind === "calc" ? "先找出已知量和未知量，確認單位一致。" : "把你的選項代回題目，哪個條件不符合？",
      item.hint || "逐項檢查推論所需的條件，題目都有給嗎？"];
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
    btnCheck.textContent = "繼續";

    if (item.kind === "predict") {
      L.predictionPick = L.selected;
      setFoot("info", "記下來了：「" + item.options[L.selected] + "」", "下一步到實驗台上驗證。");
      return;
    }
    if (item.kind === "lab") {
      L.onLabChange = null;
      $(".lab-dock", labBox)?.remove();
      let forecast = "";
      if (item.prediction && L.predictionPick != null) {
        const p = item.prediction, S = L.lab.summary;
        if (p.ask) forecast = " 剛才的預測：你選「" + p.ask.a[L.predictionPick] + "」。" + (L.predictionPick === p.correct ? "猜對了。" : "答案是「" + p.ask.a[p.correct] + "」。") + p.ask.why;
        else {
          // 學生可能把滑桿往小調才達標。回到預測的兩個端點，才不會把這次操作的方向當成答案。
          const r = p.rel, x = S.sliders[r.s], y = S.readouts[r.r];
          const choices = ["變大", "變小", "幾乎不變"];
          forecast = " 剛才的預測：你選「" + choices[L.predictionPick] + "」。" +
            "「" + x.label + "」" + settingText(r.xs[0], x) + " → " + settingText(r.xs[r.xs.length - 1], x) +
            "，「" + y.label + "」會" + choices[p.correct] + "（" + withUnit(r.first, y.unit) + " → " + withUnit(r.last, y.unit) + "）" +
            (L.predictionPick === p.correct ? "，和預測相符。" : "。對照這兩筆讀數，你會怎麼修正預測？");
        }
      }
      if (L.labReport?.memo) forecast += " " + L.labReport.memo;
      L.evidence = readEvidence({ ...L.labReport, at: L.answered, forecast: forecast.trim() }, L.answered);
      let text = forecast;
      if (L.evidence) {
        const { rows, head } = L.evidence;
        const col = head.length - 1, start = rows[1][0] === "我記下的" ? rows[1] : rows[0];
        text = L.labReport.observations ? rows.map(row => row.join(" ")).join(" → ") :
          head[col] + " · " + start[col] + " → " + rows[rows.length - 1][col];
        $(".task", main).remove();
        renderEvidence(main, true);
        main.scrollTop = $("#lesson-body").scrollTop = 0;
      } else main.querySelectorAll(".task button").forEach(b => { b.disabled = true; });
      setFoot("good", item.mode === "explore" ? "做得好！" : "達成目標！", text);
      btnCheck.focus({ preventScroll: true });
      return;
    }
    if (!item.retry) { L.firstSeen++; if (ok) L.firstRight++; }
    if (ok) {
      setCombo(L.combo + 1);
      lesson.classList.add("answered-good");
      setFoot("good", L.combo >= 3 ? "連續答對 " + L.combo + " 題！" : pick(["答對了！", "太好了！", "正確！"]), item.explain || "");
    } else {
      setCombo(0);
      L.mistakes++;
      const answerText = item.numeric ? withUnit(item.answer, item.unit) : item.options[item.correct];
      const [first, second] = quizHints(item, L.selected);
      setFoot("bad", "這題稍後再試", first, [second, "正確答案：" + answerText, item.explain || item.hint || ""]);
      // 有獨立起點的情境題由回看實驗台驗證，避免拿前一題不同條件的數字來解釋。
      if (!item.canPeek) renderEvidence(main, false);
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
      advice = "實驗台實測：「" + S.readouts[item.flat.r].label + "」幾乎不受「" + S.sliders[item.flat.s].label + "」影響。";
    } else if (item.rel) {
      const x = S.sliders[item.rel.s];
      advice = "重設實驗台後，試試「" + x.label + "」= " + settingText(item.targetX ?? estimateX(item.rel, item.targetValue), x) + "。下次再挑戰一次！";
    }
    setFoot("bad", "這題先跳過", advice);
    btnCheck.hidden = false; btnCheck.disabled = false; btnCheck.textContent = "繼續";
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
    $("#lesson-step").textContent = "完成";
    $("#lesson-body").scrollTop = 0;
    comboEl.hidden = true;
    labBox.hidden = true; $("#lesson-body").classList.remove("with-lab");
    lesson.classList.remove("answered-good");
    lesson.classList.add("finished");
    sync();
    if (L.review || L.practiceOnly) {
      main.replaceChildren();
      const result = el("div", "result", main);
      el("h2", "", result, L.review ? "錯題練習完成" : "暖身練習完成").id = "lesson-title";
      el("p", "result-sub", result, "第一次答對 " + L.firstRight + " / " + L.firstSeen + " 題");
      if (L.review) {
        el("p", "result-take", result, L.firstRight === L.firstSeen ? "這次獨立答對的題目已移出錯題本。" : "這次需要補答的題目會先留著，改天再試一次。");
      } else {
        takeaway(result);
        el("button", "btn primary", result, "重試實驗").onclick = () => openLesson(L.f.exp.id);
      }
      btnCheck.disabled = btnCheck.hidden = false; btnCheck.textContent = L.review ? "回到錯題本" : "回到地圖";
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
    st.setAttribute("aria-label", stars + " 星");
    for (let i = 0; i < 3; i++) { st.insertAdjacentHTML("beforeend", STAR); if (i < stars) st.lastChild.classList.add("on"); }
    el("h2", "", r, stars === 3 ? "完美通關！" : stars === 2 ? "過關！" : "過關了！").id = "lesson-title";
    el("p", "result-sub", r, stars === 3 ? "一題都沒錯，太強了。" : "再練一次，拿到 3 星吧！");
    const grid = el("div", "result-grid", r);
    const cells = [
      ["xp", "獲得 XP", gained, '<svg viewBox="0 0 24 24"><path d="M13 2 4 14h6l-1 8 9-12h-6z"/></svg>', ""],
      ["acc", "首次答對率", acc, '<svg viewBox="0 0 24 24"><path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm-1.2 14.2-4-4 1.4-1.4 2.6 2.6 5.6-5.6 1.4 1.4z"/></svg>', "%"],
      ["streak", "連續天數", state.streak.count, '<svg viewBox="0 0 24 24"><path d="M12 2c1 3.5 5 5.6 5 10.4A5 5 0 0 1 12 22a5 5 0 0 1-5-5c0-2.6 1.5-4.1 2.6-5.3.3 1.6 1 2.6 2 3.1C11 12 10.4 7 12 2z"/></svg>', ""]
    ];
    cells.forEach(([cls, label, v, icon, suffix]) => {
      const c = el("div", "result-cell " + cls, grid);
      el("span", null, c, label);
      const b = el("b", null, c); b.innerHTML = icon;
      const num = el("em", null, b, "0" + suffix); num.style.fontStyle = "normal";
      countUp(num, v, suffix, 700);
    });
    const links = el("div", "result-links", r);
    if (visibleMistakes().some(m => m.id === L.f.exp.id && m.item)) {
      const review = el("button", "result-link", links, "回到錯題本");
      review.onclick = () => { L.finishInfo = null; closeLesson(); $('.tab[data-view="review"]').click(); };
    }
    if (nx) {
      const go = el("button", "result-link", links, "直接挑戰下一關：" + nx.exp.title + " ›");
      go.type = "button";
      go.addEventListener("click", () => openLesson(nx.exp.id));
    }
    const link = el("a", "result-link", links, "回看原理與公式");
    link.href = "../#" + L.f.exp.id + "?step=why";
    takeaway(r);
    workshop?.offer?.(r,L.f.exp.id,"../");
    confetti(stars);

    setFoot("idle");
    btnAgain.hidden = false;
    btnCheck.hidden = false;
    btnCheck.disabled = false;
    btnCheck.textContent = "回到地圖";
    setTimeout(() => btnCheck.focus({ preventScroll: true }), 60);
  }

  function takeaway(parent) {
    const exp = L.f.exp, take = el("div", "result-take", parent);
    const core = window.PhysicsLab?.teacherQuestions?.[exp.id]?.[0];
    el("small", null, take, "本關歸納");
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
    if (e.isComposing || e.repeat || e.target.tagName === "SELECT" ||
        (e.target.tagName === "INPUT" && e.key !== "Enter" && e.key !== "Escape")) return;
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
  restoreWork();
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
  window.DuoDebug = { buildItems: (id, S) => buildItems(byId[id], S), predictionSettings, comparisonPlan, state, get current() { return L.current; }, get phase() { return L.phase; } };
})();
