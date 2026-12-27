/* 教師備課。演示時只保留實驗網址，節點名稱與講解一律讀取本語系的教材。 */
(function () {
  "use strict";
  const PL = window.PhysicsLab, make = PL.el;
  const KEY = "pl-teacher-lesson-v1";
  const storage = window.PhysicsLabSafe.makeStore(() => window.localStorage);
  const modules = window.PhysicsLabCurriculum.modules;
  let load, closePicker, current, catalog, dialog, position = -1;
  let draft, personal, visiting = false, temporary = false, issue = "";
  const number = n => String(n).padStart(2, "0");
  const text = (tag, cls, parent, value) => {
    const node = make(tag, cls, parent);
    node.textContent = value;
    return node;
  };
  const button = (parent, cls, label, act, hint) => {
    const b = text("button", cls, parent, label);
    b.type = "button";
    if (hint) { b.title = hint; b.setAttribute("aria-label", hint); }
    b.addEventListener("click", act);
    return b;
  };
  function index() {
    const all = new Map();
    for (const mod of modules) for (const exp of mod.experiments) {
      const meta = PL.teacherIndex[exp.id];
      if (!meta) continue;
      const items = meta.kind === "scene" ? PL.teacherPresets?.[exp.id] :
        meta.steps.map(([label, note]) => ({ label, note: note || exp.points?.[0] || "" }));
      if (items?.length) all.set(exp.id, { exp, mod, title: meta.title || "条件の比較", items, questions: PL.teacherQuestions?.[exp.id] });
    }
    return all;
  }

  // 分享網址和本機資料都只能指定本站實驗。不能把不受信任的字串當成跳轉網址。
  function decode(hash) {
    if (typeof hash !== "string" || hash.length > 1500) return null;
    const match = /^#([a-z0-9-]+)\?((?:(?:s|v)=[a-zA-Z0-9._~%:+,-]+&)*)(?:guide=(start|step|end)&)?teach=([1-9]\d?)$/.exec(hash);
    if (!match) return null;
    const unit = catalog.get(match[1]), phase = match[3], i = Number(match[4]) - 1;
    if (!unit?.items[i]) return null;
    const old = match[2].includes("s=") && PL.teacherIndex[match[1]].legacy?.[i];
    if (phase && (old || !unit.questions || (phase === "start" && i !== 0) ||
        (phase === "end" && i !== unit.items.length - 1))) return null;
    const label = phase === "start" ? "発問" : phase === "end" ? "まとめ" :
      phase === "step" ? "順に解説" + " · " + unit.items[i].label : old || unit.items[i].label;
    return { unit, i, hash, custom: !!match[2], label };
  }
  function readList(value) {
    if (!Array.isArray(value) || value.length > 500) return null;
    const entries = value.map(decode);
    return entries.every(Boolean) ? entries : null;
  }
  const saved = () => readList(storage.get(KEY, [])) || [];
  // 同時在兩個分頁備課，後開的分頁也要接住剛加入的節點。預覽別人的課時只更新自己的副本。
  function refreshPersonal() {
    if (!catalog || temporary || !personal) return;
    const latest = saved();
    if (latest.length === personal.length && latest.every((v, i) => v.hash === personal[i].hash)) return;
    personal = latest;
    if (visiting) return;
    draft = personal;
    if (position >= 0) { position = -1; remember(); }
    if (active()) controls(current);
    if (dialog?.open) dialog.refreshQueue?.();
  }
  window.addEventListener("storage", e => { if (e.key === KEY || e.key === null) refreshPersonal(); });
  function prepare(hash) {
    if (!catalog) catalog = index();
    if (!draft) personal = draft = saved();
    else refreshPersonal();
    if (!hash.startsWith("#prepare")) return;
    const raw = new URLSearchParams(hash.split("?")[1] || "").get("list");
    if (raw == null) return;
    let entries;
    try { if (raw.length <= 50000) entries = readList(JSON.parse(raw)); } catch (e) {}
    if (!entries?.length) { issue = "リンクが不完全です。元のリストを残しました。"; return; }
    // 預覽別人傳來的清單時，不能蓋掉老師自己備好的課。
    visiting = true; position = -1; draft = entries;
  }
  const active = () => current?.ctx.root.isConnected ? current : null;
  // 每個瀏覽紀錄保存自己的頁碼，重複的節點也能分辨。分享預覽只跟著這個分頁。
  function remember() {
    const lesson = position < 0 ? null : { position, visiting, list: draft.map(item => item.hash) };
    try { history.replaceState({ ...history.state, lesson }, ""); } catch (e) {}
  }
  async function resume(c, state) {
    if (!state || !Number.isInteger(state.position) || !Array.isArray(state.list)) return;
    // 允許清單中途切到同一實驗的其他步驟，重整仍接回同一堂課。
    const entry = state.list[state.position];
    if (typeof entry !== "string" || entry.split("?")[0] !== location.hash.split("?")[0]) return;
    try {
      if (!catalog) await load();
      if (active() !== c || dialog?.open || !PL.teacherIndex || !PL.teacherPresets) return;
      prepare(location.hash);
      const entries = readList(state.list);
      if (!entries?.[state.position]) return;
      if (!state.visiting && JSON.stringify(state.list) !== JSON.stringify(personal.map(item => item.hash))) return;
      visiting = !!state.visiting;
      draft = visiting ? entries : personal;
      position = state.position;
      controls(c);
    } catch (e) { /* 單一節點仍然可以演示。 */ }
  }
  function go(i) {
    const item = draft?.[i];
    if (!item) return;
    position = i;
    jump(item.hash);
    remember();
  }
  function jump(hash) {
    if (dialog?.open) dialog.close();
    if (location.hash !== hash) location.hash = hash;
    else {
      const c = active();
      if (c) { c.api.select(decode(hash).i); controls(c); }
    }
  }
  function controls(c) {
    c.tools.replaceChildren();
    const playing = position >= 0 && draft?.[position];
    const label = playing ? (position + 1) + " / " + draft.length : "授業リスト";
    if (playing) button(c.tools, "lesson-go", "‹", () => go(position - 1), "リストの前の項目（Page Up）").disabled = position === 0;
    const open = button(c.tools, "lesson-plan", label, show, "授業リストを開く（P）");
    if (playing) {
      open.setAttribute("aria-label", "授業リスト" + " " + label);
      button(c.tools, "lesson-go", "›", () => go(position + 1), "リストの次の項目（Page Down）").disabled = position === draft.length - 1;
    }
  }
  function configure(fetchIndex, closeStageMenu) {
    load = fetchIndex; closePicker = closeStageMenu;
    const area = document.querySelector(".stage-menu-search");
    if (area && !document.getElementById("stage-prepare")) {
      const b = button(area, "lesson-plan", "授業リスト", show);
      b.id = "stage-prepare"; b.setAttribute("aria-haspopup", "dialog");
    }
  }
  function attach(ctx, api, row) {
    if (!load) return;
    const c = current = { ctx, api, tools: make("div", "lesson-tools", row) };
    if (position >= 0 && draft[position].hash !== location.hash) position = -1;
    controls(c);
    ctx.dispose(() => {
      if (current !== c) return;
      if (dialog) { dialog.close(); dialog.remove(); dialog = null; }
      current = null;
    });
    if (location.hash.split("?")[0] === "#prepare") show();
    else if (history.state?.lesson) resume(c, history.state.lesson);
  }
  function exit() {
    if (history.state?.lesson) { position = -1; remember(); }
    position = -1;
    if (visiting) { draft = personal; visiting = false; }
    if (!temporary) draft = null;
    if (dialog?.open) dialog.close();
  }
  // 講課中跨實驗翻頁，不搶輸入框、導覽、選單或其他對話框的按鍵。
  document.addEventListener("keydown", e => {
    if (!active() || e.defaultPrevented || e.isComposing || e.repeat || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey ||
        e.target.closest?.("input,select,textarea,[contenteditable=true]") || document.querySelector("dialog[open],.share-back,#stage-menu:not([hidden])") ||
        PL.tour?.open || PL.exam?.active) return;
    if (e.key.toLowerCase() === "p") { e.preventDefault(); show(); }
    if (position >= 0 && (e.key === "PageUp" || e.key === "PageDown")) {
      e.preventDefault(); go(position + (e.key === "PageUp" ? -1 : 1));
    }
  });

  // 沿用首頁下載器的狀態與重試機制。只有老師按下按鈕才下載其他實驗。
  function offline(header, d) {
    const source = document.getElementById("btn-cache-all");
    const status = document.getElementById("offline-status");
    const progress = document.getElementById("offline-progress");
    if (!source || !status || !progress || !navigator.serviceWorker || !location.protocol.startsWith("http")) return;
    let requested = false;
    const download = button(header, "lesson-offline", source.textContent, () => {
      requested = true;
      source.click();
      sync();
    });
    function sync() {
      download.disabled = source.disabled;
      download.textContent = !progress.hidden && source.disabled ? progress.textContent.trim() : source.textContent;
      download.title = status.textContent;
      const note = d.querySelector(".lesson-notice");
      if (requested && note && (!source.disabled || progress.hidden)) {
        note.textContent = status.textContent;
        if (source.disabled) requested = false;
      }
    }
    const observer = new MutationObserver(sync);
    for (const node of [source, status, progress]) observer.observe(node, { childList: true, subtree: true, attributes: true });
    d.addEventListener("close", () => observer.disconnect(), { once: true });
    sync();
  }

  async function show() {
    const c = active();
    if (!c || dialog?.open) return;
    closePicker();
    const running = c.ctx.loops.filter(l => l.running);
    running.forEach(l => l.stop());
    const before = location.hash;
    const d = dialog = make("dialog", "lesson", document.body);
    d.setAttribute("aria-labelledby", "lesson-title");
    const header = make("div", "lesson-header", d);
    text("h2", "", header, "授業リスト").id = "lesson-title";
    offline(header, d);
    button(header, "lesson-close", "×", () => d.close(), "授業リストを閉じる");
    d.addEventListener("keydown", e => e.stopPropagation());
    d.addEventListener("click", e => { if (e.target === d) d.close(); });
    d.addEventListener("close", () => {
      d.remove();
      if (dialog !== d) return;
      dialog = null;
      if (location.hash.split("?")[0] === "#prepare" && c === active()) {
        history.replaceState(history.state, "", "#" + c.ctx.id);
      }
      if (c === active()) {
        if (location.hash === before && c.api.index < 0) running.forEach(l => l.start());
        c.tools.querySelector(".lesson-plan")?.focus({ preventScroll: true });
      }
    });
    const pending = text("p", "lesson-pending", d, "解説ポイントを読み込んでいます…");
    d.showModal();
    try {
      const [, styled] = await load();
      if (!d.open || c !== active()) return;
      if (!styled || !PL.teacherIndex || !PL.teacherPresets) throw new Error("Lesson resources unavailable");
      prepare(location.hash);
      pending.remove();
      render(d, c);
    } catch (e) {
      if (!d.open) return;
      pending.textContent = "読み込めませんでした。接続を確認して再試行してください。";
      button(pending, "lesson-btn", "もう一度試す", () => { d.close(); show(); });
    }
  }

  function render(d, c) {
    const tabs = make("div", "lesson-tabs", d);
    const pick = button(tabs, "", "ポイントを探す", () => switchPane(false));
    const mine = button(tabs, "", "演示の順序", () => switchPane(true));
    const grid = make("div", "lesson-grid", d);
    const browse = make("div", "lesson-browse", grid);
    const filters = make("div", "lesson-filters", browse);
    const search = make("input", "", filters);
    search.type = "search"; search.placeholder = "実験・ポイント・解説を検索";
    search.setAttribute("aria-label", search.placeholder);
    const filter = make("select", "", filters);
    filter.setAttribute("aria-label", "単元を選ぶ");
    text("option", "", filter, "すべての単元").value = "";
    for (const mod of modules) text("option", "", filter, mod.title).value = mod.id;
    const hint = text("p", "lesson-hint", browse, "名前で演示、＋でリストに追加。");
    const results = make("div", "lesson-results", browse);
    const cart = make("div", "lesson-cart", grid);
    const top = make("div", "lesson-top", cart);
    const heading = text("h3", "", top, "演示の順序");
    const storageNote = make("p", "lesson-hint", cart);
    const queue = make("ol", "lesson-queue", cart);
    const footer = make("div", "lesson-footer", cart);
    const alert = make("p", "lesson-warning", d);
    alert.setAttribute("role", "status");
    const notice = make("div", "lesson-notice", d);
    notice.setAttribute("role", "status");
    const actions = make("div", "lesson-actions", footer);
    const share = button(actions, "lesson-btn", "リンクをコピー", copy);
    const start = button(actions, "lesson-btn primary", "演示を始める", () => go(0));
    const normalize = v => String(v || "").normalize("NFKC").replace(/−/g, "-").replace(/\s/g, "").toLowerCase();
    const status = text("span", "lesson-count", hint, "");
    status.setAttribute("role", "status");
    function switchPane(right) {
      d.classList.toggle("queue-view", right);
      pick.setAttribute("aria-pressed", String(!right)); mine.setAttribute("aria-pressed", String(right));
    }
    function update(message) {
      position = -1;
      remember();
      if (!visiting) temporary = !storage.set(KEY, draft.map(item => item.hash));
      controls(c);
      notice.textContent = message;
      paintQueue();
      mark();
    }
    function add(item) {
      if (!item || draft.length >= 500) { notice.textContent = "リストがいっぱいです。不要な項目を削除してください。"; return; }
      draft.push(item);
      update("追加しました" + " " + item.unit.exp.title + " · " + item.label);
      queue.scrollTop = queue.scrollHeight;
    }
    d.refreshQueue = () => {
      paintQueue(); mark();
      notice.textContent = "別のタブで授業リストが更新されました。";
    };
    const live = c.api.index >= 0 && decode(location.hash);
    if (!live && !visiting && document.documentElement.lang !== "ja") {
      const guide = text("a", "lesson-guide", top, "12 単元の授業例 ↗");
      guide.href = "lessons.html"; guide.target = "_blank"; guide.rel = "noopener";
    }
    if (live) button(top, "lesson-current", "＋ 現在の状態を追加", () => add(live), "現在のポイントと設定値を追加");
    if (visiting) button(top, "lesson-current", "自分のリストに戻る", () => {
      visiting = false; draft = personal; position = -1;
      remember(); controls(c); grid.remove(); tabs.remove(); alert.remove(); notice.remove(); render(d, c);
    });
    function mark() {
      const counts = new Map();
      for (const item of draft) counts.set(item.hash, (counts.get(item.hash) || 0) + 1);
      for (const b of results.querySelectorAll(".lesson-add")) {
        const n = counts.get(b.dataset.key) || 0;
        b.classList.toggle("added", n > 0);
        b.textContent = n ? (n > 1 ? "×" + n : "✓") : "＋";
        b.setAttribute("aria-label", (n ? "もう一度追加" : "リストに追加") + " " + b.title);
      }
    }
    function move(i, delta) {
      const to = i + delta;
      if (to < 0 || to >= draft.length) return;
      [draft[i], draft[to]] = [draft[to], draft[i]];
      update("移動先" + " " + (to + 1) + " " + "個");
      queue.children[to].querySelector(".lesson-skip").focus();
    }
    function paintQueue() {
      mine.textContent = heading.textContent = "演示の順序" + " · " + draft.length;
      alert.textContent = visiting ? "共有リストを表示中です。自分のリストは上書きされません。" :
        temporary ? "端末に保存できません。閉じる前にリンクをコピーしてください。" : "";
      storageNote.textContent = alert.textContent ? "" : "この端末に自動保存します。演示中は Page Up と Page Down で移動できます。";
      start.disabled = share.disabled = !draft.length;
      queue.replaceChildren();
      if (!draft.length) {
        const empty = text("li", "lesson-empty", queue, "解説ポイントを授業順に並べます。異なる実験を組み合わせたり、同じ項目を繰り返したりできます。");
        const samples = [
          ["自由落下から斜方投射へ", ["freefall:1", "freefall:2", "projectile:2", "projectile:3", "projectile:4"]],
          ["屈折と全反射", ["snell:1", "snell:2", "snell:3", "critical-angle:1", "critical-angle:2"]],
          ["振り子とばねのエネルギー変換", ["pendulum:1", "pendulum:2", "spring:1", "spring:2", "shm-energy:2"]]
        ];
        text("strong", "lesson-samples", empty, "授業例から始める");
        for (const [name, keys] of samples) {
          const sample = keys.map(key => decode("#" + key.replace(":", "?teach=")));
          if (!sample.every(Boolean)) continue;
          button(empty, "lesson-sample", name, () => {
            draft.push(...sample);
            update("追加しました" + " " + name);
            start.focus();
          });
        }
      }
      draft.forEach(({ unit, label, custom }, j) => {
        const li = make("li", "lesson-entry", queue);
        if (position === j) li.setAttribute("aria-current", "step");
        const skip = button(li, "lesson-skip", "", () => go(j));
        text("span", "lesson-num", skip, number(j + 1));
        const pair = make("span", "", skip);
        text("span", "lesson-exp", pair, unit.exp.title);
        text("strong", "", pair, label + (custom ? " · " + "自分で決める" : ""));
        const suffix = " " + number(j + 1) + " " + label;
        button(li, "lesson-shift", "↑", () => move(j, -1), "上に移動" + suffix).disabled = j === 0;
        button(li, "lesson-shift", "↓", () => move(j, 1), "下に移動" + suffix).disabled = j === draft.length - 1;
        button(li, "lesson-shift remove", "×", () => {
          draft.splice(j, 1);
          update("削除しました" + " " + label);
          const next = queue.children[Math.min(draft.length - 1, j)];
          (next?.querySelector(".remove") || search).focus();
        }, "削除" + suffix);
      });
    }
    async function copy() {
      const url = new URL(location.href);
      url.hash = "prepare?list=" + encodeURIComponent(JSON.stringify(draft.map(item => item.hash)));
      if (url.hash.length > 50000) { notice.textContent = "リストが長すぎます。短いリストに分けてください。"; return; }
      notice.replaceChildren();
      try { await navigator.clipboard.writeText(url.href); notice.textContent = "授業リストのリンクをコピーしました"; }
      catch (e) {
        const input = make("input", "", notice);
        input.readOnly = true; input.setAttribute("aria-label", "授業リストのリンク"); input.value = url.href;
        input.focus(); input.select();
      }
    }
    function paint() {
      const words = search.value.trim().split(/\s+/).map(normalize);
      const term = normalize(search.value);
      results.replaceChildren(); results.scrollTop = 0;
      const matches = [];
      let count = 0;
      for (const unit of catalog.values()) {
        const { exp, mod, title, items } = unit;
        if (filter.value && filter.value !== mod.id) continue;
        const prefix = normalize(exp.title + mod.title + title);
        const found = items.map((item, i) => ({ ...item, i })).filter(it => words.every(w =>
          prefix.includes(w) || normalize(it.label + it.note).includes(w)));
        if (found.length) {
          // 例如搜「最高點」，Enter 應開在最高點，而非講解中提到它的發射前。
          const best = found.findIndex(it => normalize(it.label) === term || normalize(exp.title + it.label) === term);
          if (best > 0) found.unshift(...found.splice(best, 1));
          const rank = !term ? 0 : best >= 0 ? 3 : normalize(exp.title).includes(term) ? 2 :
            found.some(it => normalize(it.label).includes(term)) ? 1 : 0;
          matches.push({ unit, found, rank }); count += found.length;
        }
      }
      matches.sort((a, b) => b.rank - a.rank);
      status.textContent = count + " " + "件";
      if (!matches.length) text("p", "lesson-empty", results, "該当するポイントがありません。キーワードや単元を変えてください。");
      let at = 0;
      function batch() {
        const chunk = matches.slice(at, at + 16);
        at += chunk.length;
        for (const { unit, found } of chunk) {
          const block = make("div", "lesson-unit", results);
          const line = make("div", "lesson-caption", block);
          text("h3", "", line, unit.exp.title);
          text("span", "", line, unit.title);
          if (unit.questions) {
            const startGuide = button(line, "lesson-guide-start", "順に解説", () => {
              position = -1; jump("#" + unit.exp.id + "?guide=start&teach=1"); remember();
            }, "順に解説" + " · " + unit.exp.title);
            startGuide.title = unit.questions[0];
          }
          const strip = make("div", "lesson-strip", block);
          const note = text("p", "lesson-preview", block, found[0].note);
          for (const { label, i, note: explanation } of found) {
            const key = "#" + unit.exp.id + "?teach=" + (i + 1);
            const item = make("div", "lesson-option", strip);
            const target = button(item, "lesson-jump", label, () => { position = -1; jump(key); remember(); });
            target.title = explanation; target.setAttribute("aria-label", unit.exp.title + " · " + label);
            const plus = button(item, "lesson-add", "＋", () => add(decode(key)));
            plus.title = unit.exp.title + " · " + label; plus.dataset.key = key;
            item.onmouseenter = item.onfocusin = () => { note.textContent = explanation; };
          }
        }
        if (at < matches.length) {
          const more = button(results, "lesson-btn more", "ほかの実験を表示", () => {
            const prev = more.previousElementSibling; more.remove(); batch();
            prev.nextElementSibling?.querySelector(".lesson-jump")?.focus();
          });
        }
        mark();
      }
      batch();
    }
    search.addEventListener("input", paint);
    search.addEventListener("keydown", e => {
      if (e.key === "Enter" && !e.isComposing && !e.repeat) results.querySelector(".lesson-jump")?.click();
    });
    filter.addEventListener("change", paint);
    paint(); paintQueue(); switchPane(visiting || position >= 0);
    if (issue) { notice.textContent = issue; issue = ""; }
    if (position >= 0) queue.querySelector("[aria-current] .lesson-skip")?.focus();
    else if (!visiting && !window.matchMedia("(pointer: coarse)").matches) search.focus();
  }
  PL.teacherLesson = { configure, attach, exit };
})();
