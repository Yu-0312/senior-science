/*
 * sim-path.js — 自學版：左邊實驗台，右邊一張卡，一次只做一件事
 *
 * 量到的問題（2026-12，226 個實驗的中位數，1366×768）：自學版一頁有 6 個畫面長，
 * 第一個畫面就有 54 個可以按的東西，同一段說明重複三次；猜答案的題目排在讀數後面，
 * 再往下捲就先看到答案。東西都有用，但是同時攤開，學生不知道從哪裡開始。
 *
 * 這裡沒有拿掉任何功能，只是換成四步，一次看一步：
 *   先猜   只有一個問題
 *   動手   只留要動的那個參數，拉過一段之後才公布猜得對不對
 *   看懂   結果圖、量到的規律、公式、重點
 *   練習   挑戰與題目，一次一題
 * 碼錶、單步、匯出這些收進「工具」；記錄表、課本銜接、學習單收進頁尾的「更多」。
 * 想一次看全部的人按「一次看全部」，就回到原本的版面（記在 pl-layout）。
 *
 * 只搬動和收合現有的區塊，不重做它們：預測、挑戰、題目、結果圖都還是原本的模組在管。
 * 教師演示版、關卡挑戰版、自訂實驗室都不套用。
 */
(function () {
  "use strict";
  const PL = window.PhysicsLab;
  if (!PL || !PL._hooks) return;
  const el = PL.el, STEPS = [["guess", "先猜"], ["try", "動手"], ["why", "看懂"], ["use", "練習"]];
  const glide = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
  const say = (tag, cls, parent, text) => { const n = el(tag, cls, parent); n.textContent = text; if (PL.subscripts) PL.subscripts(n); return n; };
  const button = (cls, parent, text, fn) => { const b = say("button", cls, parent, text); b.type = "button"; b.addEventListener("click", fn); return b; };
  const quote = t => "「" + t + "」";

  function wanted(root) {
    const view = document.getElementById("exp-view"), body = document.body.classList;
    return !!(view && view.contains(root) && view.classList.contains("is-path") && !body.contains("stage-only") && !body.contains("demo-mode"));
  }

  function build(context, api) {
    const root = context.root, view = document.getElementById("exp-view"), id = context.id;
    const q = s => root.querySelector(s), all = s => Array.from(root.querySelectorAll(s));
    const stage = q(".sim-stage"), visual = q(".sim-visual-panel"), deck = q(".sim-control-deck"), controls = q(".sim-controls");
    const transport = q(".sim-transport"), practice = document.getElementById("practice-list"), finish = document.getElementById("finish-card");
    const lesson = PL.lesson(id) || {}, ins = context.insight || null;
    const lead = i => (i && i.primary && !i.primary.slider.named && /^(up|down|flat|peak)$/.test(i.primary.direction) ? i.primary : null);
    const base = lead(ins); let rel = base;             // rel 會跟著選項換（凸透鏡 → 凹透鏡），見 pl-rule
    const own = PL.ask ? PL.ask(context) : null;       // 量不到規律的 13 個實驗：問題和做法是自己寫的（teaching-notes.js 的 ASK）
    const canGuess = !!(own || (rel && rel.direction !== "peak" && q(".sim-predict")));
    const steps = STEPS.filter(s => s[0] !== "guess" || canGuess);
    const guessKey = "pl-guess-" + id, WORD = { up: "變大", down: "變小", flat: "幾乎不變" };
    const X = () => quote(rel.slider.label), Y = () => quote(rel.readout.label);
    const num = (v, r) => PL.fmt(v, 2) + PL.unitText(r && r.unit).replace(" ", "\u00a0");

    /* ---------- 進度：每個實驗記住做到哪一步 ---------- */
    const store = window.PhysicsLabSafe.makeStore(() => localStorage);
    const saved = store.object("pl-path")[id] || {}, done = new Set(saved.d || []);
    const asked = (/[?&]step=(\w+)/.exec(location.hash) || [])[1];
    const useKey = "pl-path-use-" + id, numberKey = "pl-path-number-" + id, spanKey = "pl-path-try-" + id;
    const write = (key, data) => {
      if (!store.set(key, data)) warning.textContent = "無法儲存進度，重新整理前請先記下作答內容。";
    };
    let prediction = store.get(guessKey, null);
    let at = "", used = 0, lo = Infinity, hi = -Infinity, tried = done.has("try");      // tried：動手這一步夠了，可以看懂為什麼
    const keep = score => {
      // 另一個分頁可能剛交完作業。換步驟不能撤銷已做過的題目，也不能用舊成績蓋掉新成績。
      const m = store.object("pl-path"), latest = m[id] || {};
      (latest.d || []).forEach(k => done.add(k));
      // 複習和回頭補題不會降低已交的同一份成績。
      if (score && latest.n === score.n && latest.r > score.r) score.r = latest.r;
      m[id] = Object.assign(latest, { s: at, d: Array.from(done) }, score);
      write("pl-path", m);
    };

    root.classList.add("is-path"); root.classList.toggle("is-free", !rel); root.classList.toggle("has-ask", !!own);
    const charts = q(".sim-charts-reveal"); if (charts) charts.click();       // 結果圖到「看懂」才出現，不必再蓋一層
    const wrap = q(".sim-canvas-wrap");

    /* ---------- 上面一列：四個步驟＋工具 ---------- */
    const bar = el("div", "path-bar"); root.insertBefore(bar, root.firstChild);
    const nav = el("nav", "path-steps", bar); nav.setAttribute("aria-label", "學習步驟");
    const row = el("ol", null, nav), tabs = {};
    steps.forEach((s, i) => {
      const b = tabs[s[0]] = button("path-step", el("li", null, row), "", () => go(s[0], true));
      b.textContent = "";
      const n = el("span", "path-step-n", b); n.textContent = String(i + 1); n.setAttribute("aria-hidden", "true");
      const t = el("span", "path-step-name", b); t.textContent = s[1];
      el("span", "sr-only", b);                                      // 做過了：念給報讀器聽，畫面上是打勾
    });
    const tools = el("details", "path-tools", bar);
    say("summary", null, tools, "工具").setAttribute("aria-label", "工具：碼錶、慢動作、分享、匯出");
    const box = el("div", "path-tools-box", tools);
    const group = (title, nodes) => {
      nodes = nodes.filter(Boolean); if (!nodes.length) return;
      const g = el("div", "path-tools-group", box); say("p", null, g, title);
      const r = el("div", "path-tools-row", g); nodes.forEach(n => r.appendChild(n));
    };
    group("量一量", all(".sim-tool-btn"));
    if (transport && !transport.hidden) group("放慢看", [transport.querySelector(".sim-transport-btn"), transport.querySelector(".sim-speed")]);
    const recordBtn = PL.canRecord && PL.canRecord(context) && button("sim-command", null, "記錄表", () => { more(true); shut(); const r = q(".sim-record"); if (r) r.scrollIntoView({ block: "center", behavior: glide }); });
    group("記下來", [recordBtn].concat(all(".sim-command-tools .sim-command:not(.sim-command-tour):not(.sim-command-exam):not(.sim-command-demo)")));
    group("版面", [button("sim-command path-all", null, "一次看全部", () => { write("pl-layout", "all"); window.dispatchEvent(new CustomEvent("pl-layout")); })]);
    const shut = () => { tools.open = false; };
    const outside = e => { if (tools.open && !tools.contains(e.target)) shut(); };
    const esc = e => { if (e.key === "Escape" && tools.open) { shut(); tools.firstChild.focus(); e.stopPropagation(); } };
    document.addEventListener("click", outside); bar.addEventListener("keydown", esc);
    box.addEventListener("click", e => { if (e.target.closest(".sim-tool-btn, .sim-command")) shut(); });

    /* ---------- 右邊：一張卡＋這一步用得到的控制項 ---------- */
    const side = el("section", "path-side", stage), card = el("div", "path-card", side);
    const warning = el("p", "path-warning", side); warning.setAttribute("role", "status");
    side.setAttribute("aria-label", "現在這一步");
    if (transport) { side.appendChild(transport); transport.classList.toggle("is-extra", !!(own && own.run && !own.play)); }      // 做法裡沒提到播放：主要按鈕不是它
    if (deck) side.appendChild(deck);
    const kids = controls ? Array.from(controls.children) : [];
    const goBtn = q("[data-trigger]"), goRow = goBtn && kids.find(n => n.contains(goBtn));
    let keyBox = null, open = null;
    /* 標出現在要動的那一個參數、要盯的那一個讀數 */
    function point() {
      const next = (rel && kids.find(n => n.contains(rel.slider.el))) || null;
      if (keyBox && keyBox !== next) { keyBox.classList.remove("is-key"); if (open) keyBox.classList.add("is-rest"); }
      if (next) { next.classList.add("is-key"); next.classList.remove("is-rest"); }
      keyBox = next;
      const eye = rel ? rel.readout.label : own ? own.see : "";
      all(".readout").forEach(b => { const l = b.querySelector(".readout-label"); b.classList.toggle("is-key", !!(eye && l && l.textContent === eye)); });
      if (!next || !next.classList.contains("ctrl-stepper") || next.querySelector("input")) return;
      const s = rel.slider, bar = el("input", null, next); bar.type = "range"; bar.min = s.min; bar.max = s.max; bar.step = s.step; bar.value = s.read();      // 和加減鍵使用同一個刻度，滑桿讀值才會和實際設定相同
      bar.setAttribute("aria-label", s.label);
      bar.addEventListener("input", () => { s.write(Number(bar.value)); });
      next.addEventListener("input", e => { if (e.target !== bar) bar.value = s.read(); });
    }
    point();
    if (goRow) goRow.classList.add("is-go");
    const stay = n => !!own && !rel && own.show.some(t => n.textContent.indexOf(t) >= 0);
    const rest = kids.filter(n => n !== keyBox && n !== goRow && !n.hidden && !stay(n));
    const spare = rest.filter(n => !/ctrl-section|ctrl-note|sim-presets/.test(n.className)).length;
    const foot = deck && el("div", "path-foot", deck);
    if (deck && (rel || own ? spare : spare > 2)) {
      rest.forEach(n => n.classList.add("is-rest")); deck.classList.toggle("is-many", spare > 2);
      open = button("path-link path-rest", foot, "其他設定（" + spare + "）", () => {
        const on = deck.classList.toggle("show-rest"); open.setAttribute("aria-expanded", String(on));
        open.textContent = on ? "收起其他設定" : "其他設定（" + spare + "）";
      });
      open.setAttribute("aria-expanded", "false");
    }
    const reset = transport && transport.querySelector(".sim-transport-reset");
    if (reset && foot) { reset.classList.add("path-link"); foot.appendChild(reset); }
    const readouts = q(".sim-readout-panel"); if (readouts && visual && !visual.contains(readouts)) visual.appendChild(readouts);

    /* ---------- 頁尾：記錄表、課本銜接、學習單 ---------- */
    const moreBtn = button("path-more", root, "記錄表、課本銜接、學習單", () => more(!view.classList.contains("show-more")));
    function more(on) { view.classList.toggle("show-more", on); moreBtn.setAttribute("aria-expanded", String(on)); }
    more(false);

    /* ---------- 四張卡 ---------- */
    const head = text => { const h = say("h2", "path-title", card, text); h.tabIndex = -1; return h; };
    const para = (text, cls) => say("p", cls || "path-text", card, text);
    const acts = () => el("div", "path-acts", card);
    const law = () => (PL.tour && PL.tour.lawOf && rel ? PL.tour.lawOf(rel) : "");
    const choices = own ? own.a.map((t, i) => ["a" + i, t]) : Object.keys(WORD).map(k => [k, WORD[k]]);
    const guessed = () => choices.some(c => c[0] === prediction) ? prediction : null;
    function verdict() {
      if (own) {
        const g = guessed(), ok = !g || g === "a" + own.ok, box = el("div", "path-verdict" + (ok ? " is-ok" : ""), card);
        if (g) say("strong", null, box, ok ? "猜對了" : "和你猜的不一樣");
        say("span", null, box, (g && ok ? "" : "答案是" + quote(own.a[own.ok]) + "。") + own.why);
        return box;
      }
      const g = canGuess && rel === base && guessed(); if (!g) return null;            // 猜的是一打開的那個選項
      const ok = g === rel.direction, box = el("div", "path-verdict" + (ok ? " is-ok" : ""), card);
      say("strong", null, box, ok ? "猜對了" : "和你猜的不一樣");
      say("span", null, box, "你猜" + WORD[g] + "，量到的" + (ok ? "也是" : "是") + WORD[rel.direction] + "：" + num(rel.first, rel.readout) + " → " + num(rel.last, rel.readout) + "。");
      return box;
    }

    /* 手機上剛長出來的答案和按鈕常在畫面外面：row 是按鈕那一列，out 是它上面的答案 */
    const bring = (row, out) => {
      const r = row.getBoundingClientRect(), lack = Math.max(r.bottom - innerHeight, out ? out.getBoundingClientRect().bottom - r.top : 0);
      if (lack > 0) scrollBy({ top: lack + 10, behavior: glide });
    };

    const again = () => { if (rel && rel !== base) para(context.modes.say() + "，規律重新量過。", "path-text path-mode"); };
    const CARD = {
      guess() {
        head(own ? own.q : q(".sim-predict-question").textContent);
        const list = el("div", "path-choices", card), row = acts(); let picked = guessed();
        const paint = () => {
          list.querySelectorAll("button").forEach(b => { const on = b.dataset.key === picked; b.classList.toggle("is-on", on); b.setAttribute("aria-pressed", String(on)); });
          row.innerHTML = "";
          if (picked) button("btn btn-primary path-go", row, "動手看看對不對", () => { done.add("guess"); go("try", true); });
          else button("path-link", row, "先不猜，直接動手", () => go("try", true));
        };
        list.classList.toggle("is-long", choices.some(c => c[1].length > 5));
        choices.forEach(c => {
          const k = c[0], b = button("path-choice", list, c[1], () => {
            picked = prediction = k; write(guessKey, k); done.add("guess"); keep(); marks();
            const old = q('.sim-predict-choice[data-key="' + k + '"]'); if (old && !old.disabled) old.click();
            paint(); bring(row);
          });
          b.dataset.key = k;
        });
        paint();
      },
      try() {
        const go1 = goBtn ? goBtn.textContent.trim() : transport && !transport.hidden && !transport.querySelector(".sim-transport-play").hidden ? "播放" : "";
        if (rel) {
          head("把" + X() + "從 " + PL.fmt(rel.from, rel.slider.digits) + " 慢慢拉到 " + PL.fmt(rel.to, rel.slider.digits) + "，盯著" + Y()); again();
          // 手指不容易停在指定刻度時，也能直接點兩端做比較，讀數仍由原來的實驗台更新。
          const range = el("div", "path-range", card), s = rel.slider;
          const end = value => {
            const title = PL.fmt(value, s.digits) + PL.unitText(s.unit);
            const b = button("path-end", range, title, () => {
              if (s.el.classList.contains("stepper-box")) s.write(value);
              else {
                s.el.value = String(value);
                s.el.dispatchEvent(new Event("input", { bubbles: true }));
              }
              s.el.dispatchEvent(new Event("change", { bubbles: true }));
            });
            b.setAttribute("aria-label", s.label + " " + title);
            return b;
          };
          const low = end(rel.from), meter = el("div", "path-meter", range);
          const label = say("span", null, meter, "點兩端比較"), i = el("i", null, meter);
          const high = end(rel.to);
          meter.setAttribute("role", "progressbar"); meter.setAttribute("aria-label", "比較進度");
          const show = () => {
            const pct = tried ? 100 : Math.min(99, Math.floor(used / 0.6 * 100));
            meter.setAttribute("aria-valuenow", String(pct));
            i.style.width = pct + "%";
            label.textContent = tried ? "已比較" : pct ? pct + "%" : "點兩端比較";
            low.setAttribute("aria-pressed", String(Number(s.read()) === rel.from));
            high.setAttribute("aria-pressed", String(Number(s.read()) === rel.to));
          };
          show(); CARD.try.show = show;
        } else if (own) {
          head("動手做，盯著" + quote(own.see)); para(own.run);
        } else if (base) {                              // 這個選項底下沒有「一個量帶著一個量變」（變壓器接直流電、直接看核分裂）
          head("換了選項，看看哪裡不一樣"); para(context.modes.say() + "。對照畫面和讀數，再換回來比較。");
        } else {
          const b = root.querySelectorAll(".sim-learning-step dd");
          head("動手試試看"); para((go1 ? "按" + quote(go1) + "開始。" : "") + (b[0] ? b[0].textContent : "一次只改一個參數，看讀數和畫面怎麼變。"));
          if (b[1]) para("看這裡：" + b[1].textContent);
        }
        const out = el("div", "path-out", card), row = acts(); out.setAttribute("role", "status");
        const paint = () => {
          out.innerHTML = ""; row.innerHTML = ""; root.classList.toggle("is-tried", tried);
          if (tried) { const v = verdict(); if (v) out.appendChild(v); else if (law()) say("p", "path-verdict is-ok", out, law()); }
          button(tried ? "btn btn-primary path-go" : "path-link", row, tried ? "看懂為什麼" : "先跳過", () => go("why", true));
          const lead = root._labTourBtn; if (lead) { lead.classList.add("path-link"); row.appendChild(lead); }
        };
        CARD.try.paint = paint; paint();
      },
      why() {
        head(rel && law() ? "量到的規律" : "這個實驗在講什麼"); again();
        if (rel && law()) para(law(), "path-law");
        if (lesson.formula) window.dispatchEvent(new CustomEvent("pl-formula", { detail: { box: el("div", "path-formula", card), src: lesson.formula } }));
        if (lesson.concept) para(lesson.concept);
        if (Array.isArray(lesson.points) && lesson.points.length) { const ul = el("ul", "path-points", card); lesson.points.forEach(p => say("li", null, ul, p)); }
        if (lesson.exam && lesson.exam.how) { const d = el("details", "path-exam", card); say("summary", null, d, "考題怎麼問"); say("p", null, d, lesson.exam.how); }
        button("btn btn-primary path-go", acts(), "做幾題確認", () => { done.add("why"); go("use", true); });
        if (!tried) button("path-link", card.querySelector(".path-acts"), "回去動手試", () => go("try", true));
      },
      use() { useCard(); }
    };

    /* ---------- 練習：挑戰、題目、考題，一次一個 ---------- */
    const challenge = q(".sim-challenge") || q(".sim-puzzle");
    let item = -1;
    let updateQuestionAction = null;
    const solved = n => n.classList.contains("is-cleared") || n.classList.contains("is-solved") || n.dataset.solved === "true";
    const keyOf = n => !n ? "exam" : n === challenge ? "challenge" : n.dataset.practiceId;
    const flip = index => { item = index; useCard(); turn(); };
    // 只保留正在計算的數值。同一個實驗隔天或「換一題」的數字不同，不可沿用。
    const draftValue = window.PhysicsLabSafe.numericDraft;
    card.addEventListener("input", e => {
      const input = e.target;
      if (!input.classList.contains("numeric-input")) return;
      const seed = input.closest(".practice-numeric").dataset.practiceSeed;
      if (seed && draftValue(input.value)) write(numberKey, { seed, value: input.value });
      else store.remove(numberKey);
    });
    function useCard(submit) {
      updateQuestionAction = null;
      const quiz = practice ? Array.from(practice.querySelectorAll(".practice-item")) : [], list = (challenge ? [challenge] : []).concat(quiz);
      const pending = practice && practice.dataset.state !== "ready";
      const exam = q(".sim-command-exam"), total = list.length + (!pending && exam && !exam.hidden ? 1 : 0);
      if (item < 0 && quiz.length && !pending) {
        // 今日複習優先。按題號儲存會在增減量測題時指到別題，改用題庫的穩定代號。
        const due = list.findIndex(n => n.classList.contains("is-due"));
        const key = store.get(useKey, null);
        const last = key === "exam" && total > list.length ? list.length : list.findIndex(n => key && keyOf(n) === key);
        item = due >= 0 ? due : last >= 0 ? last : Math.max(0, list.findIndex(n => !solved(n)));
      }
      const now = Math.max(0, Math.min(item, total));
      card.innerHTML = "";
      // 只要讀的題目和最後的「做完了」：控制項先收起來，手機上實驗台也不必一直黏在上面；挑戰和量測題要用到實驗台，照舊
      root.classList.toggle("is-reading", !list[now] || (list[now] !== challenge && !list[now].querySelector(".practice-run")));
      // 挑戰和量測題可以先做，但不能用不完整的題庫計分。題目清單要留在 DOM 供重試時填入。
      if (!total || (pending && now >= list.length)) {
        if (practice && finish) finish.appendChild(practice);
        const retry = practice && practice.querySelector(".practice-empty button");
        head(retry ? "題目還沒下載好" : "題目下載中").setAttribute("role", "status");
        if (retry) {
          const row = acts();
          button("btn btn-primary path-go", row, "重試", () => { item = -1; retry.click(); });
          button("path-link", row, "回去看規律", () => go("why", true));
        }
        return;
      }
      const dots = [];
      const paintDot = i => {
        const b = dots[i], ok = list[i] && solved(list[i]);
        b.classList.toggle("is-done", !!ok);
        b.setAttribute("aria-label", !list[i] ? "延伸考題（不計分）" : "第 " + (i + 1) + " 題" + " · " + (ok ? "答對" : "待作答"));
      };
      function jumpButtons(parent, count) {
        const jumps = el("div", "path-dots", parent);
        jumps.setAttribute("role", "group"); jumps.setAttribute("aria-label", "跳到指定題目");
        for (let i = 0; i < count; i += 1) {
          const b = dots[i] = button("path-jump", jumps, list[i] ? String(i + 1) : "考題", () => flip(i));
          if (i === now) b.setAttribute("aria-current", "step");
          paintDot(i);
        }
        return jumps;
      }
      if (now < total) {
        const key = keyOf(list[now]);
        if (!pending && key && key !== store.get(useKey, null)) write(useKey, key);
        const top = el("div", "path-count", card);
        say("span", "path-index", top, list[now] ? "第 " + (now + 1) + " 題，共 " + list.length + " 題" : "延伸考題（不計分）");
        jumpButtons(top, total);
        if (list[now]?.classList.contains("practice-numeric")) {
          const input = list[now].querySelector(".numeric-input"), draft = store.object(numberKey);
          if (input && !input.value && !solved(list[now]) && draft.seed === list[now].dataset.practiceSeed && draft.seed && draftValue(draft.value)) input.value = draft.value;
        }
      }
      const host = el("div", "path-use", card);
      if (challenge) host.appendChild(challenge);
      if (practice) host.appendChild(practice);
      list.forEach((n, i) => n.classList.toggle("is-off", i !== now));
      if (list[now] === challenge && challenge && challenge._labUpdate && !solved(challenge)) challenge._labUpdate();      // 前面留下的位置剛好就在目標上，也算
      const row = acts();
      if (now < list.length) {
        const next = button("", row, "", () => flip(now + 1));
        updateQuestionAction = () => {
          const ok = solved(list[now]);
          next.className = ok ? "btn btn-primary path-go" : "path-link";
          next.textContent = pending || now + 1 < total ? (ok ? "下一題" : "先跳過這題") : "查看結果";
          paintDot(now);
        };
        updateQuestionAction();
        if (now) button("path-link", row, "上一題", () => flip(now - 1));
        return;
      }
      const right = list.filter(solved).length, full = right === list.length;
      const complete = () => {
        done.add("use"); marks(); keep({ r: right, n: list.length });
        store.remove(useKey);
      };
      if (now < total) {
        head("用考題再練一次"); card.insertBefore(card.lastChild, row);
        const p = para("考卷上的圖會立起來變成現在這組器材，一個選項一個選項試給你看。"); card.insertBefore(p, row);
        const b = button("btn btn-primary path-go", row, "打開考題", () => { if (full) complete(); exam.click(); });
        b.setAttribute("aria-label", "打開考題站起來");
        button("path-link", row, "先跳過", () => flip(now + 1));
        if (now) button("path-link", row, "上一題", () => flip(now - 1));
        return;
      }
      const next = document.getElementById("nav-next");
      // 略過不是作答。讓學生看見還缺哪幾題，回去補做，或明確選擇以已答的成績結束。
      const left = list.findIndex(n => !solved(n)), finished = full || (submit && right > 0);
      if (finished) complete(); else write(useKey, keyOf(list[left]));
      host.hidden = true;
      const h = head(finished ? "這個實驗做完了" : "還有題目可以補做"); card.insertBefore(h, row);
      if (list.length) card.insertBefore(para(full ? "題目全部答對。" : list.length + " 題答對 " + right + " 題，沒答對的可以回頭再試。"), row);
      if (!full) card.insertBefore(jumpButtons(card, list.length), row);
      if (!finished) {
        button("btn btn-primary path-go", row, "回去做沒答對的", () => flip(left));
        if (right) button("path-link", row, "以目前成績完成", () => { useCard(true); turn(); });
        if (!tried) button("path-link", row, "回去動手試", () => go("try", true));
      }
      if (next && next.getAttribute("href")) {
        const a = el("a", finished ? "btn btn-primary path-go" : "path-link", row); a.href = next.getAttribute("href");
        a.textContent = (next.classList.contains("is-back") ? "" : "下一個：") + next.querySelector(".nav-title").textContent;
      }
      if (finished && !full) button("path-link", row, "回去做沒答對的", () => flip(left));
      if (finished) {
        const duo = say("a", "path-link path-duo", row, "用這個實驗闖關");
        duo.href = "duo/#" + encodeURIComponent(id);
      }
      button("path-link", row, "寫一句結論、印學習單", () => { more(true); const o = document.getElementById("learning-output"); if (o) o.scrollIntoView({ block: "start", behavior: glide }); });
    }
    /* 換到下一題：題目要從頭看得到，不能停在上一題捲到的位置 */
    function turn() {
      // .path-card 是 display:contents，沒有可供聚焦、量位置的實體方框。
      const anchor = focusCard(), y = anchor.getBoundingClientRect().top;
      const top = document.querySelector(".topbar"), style = visual && getComputedStyle(visual);
      const header = top ? top.getBoundingClientRect().bottom : 0;
      const lid = style?.position === "sticky" ? parseFloat(style.top) + visual.offsetHeight :
        header + (root.classList.contains("no-stick") && at === "try" ? 80 : 0);
      if (y < lid + 6 || y > Math.max(lid + 30, innerHeight * 0.35)) scrollBy({ top: y - lid - 14, behavior: glide });
    }
    const home = () => { if (practice && finish && !finish.contains(practice)) finish.appendChild(practice); if (challenge) { challenge.classList.remove("is-off"); root.appendChild(challenge); } };

    /* ---------- 換步驟 ---------- */
    function marks() {
      steps.forEach((s, i) => {
        const b = tabs[s[0]], ok = done.has(s[0]) && s[0] !== at;
        b.classList.toggle("is-now", s[0] === at); b.classList.toggle("is-done", ok);
        if (s[0] === at) b.setAttribute("aria-current", "step"); else b.removeAttribute("aria-current");
        b.firstChild.textContent = ok ? "✓" : String(i + 1);
        b.lastChild.textContent = done.has(s[0]) ? "（做過了）" : "";
      });
    }
    function focusCard() {
      const h = card.querySelector(".path-index") || card.querySelector(".path-title") || side;
      h.tabIndex = -1; h.focus({ preventScroll: true });
      return h;
    }
    const quiet = () => {
      const on = at === "why" || (at === "try" && innerWidth > 760), v = context.view3d;
      root.classList.toggle("is-quiet", !on); if (v && v.captions && !root.classList.contains("is-touring")) v.captions(on);
    };
    // 探索用獨立的實驗台，避免套用預設值時誤判一般操作任務。
    const exploring = /[?&]explore=1(?:&|$)/.test(location.hash);
    const bookKey = "pl-path-explore-" + id, returnKey = "pl-explore-return-" + id;
    const session = window.PhysicsLabSafe.makeStore(() => sessionStorage);
    function enterExplore() {
      session.set(returnKey, PL.share?.encode(context).split("?")[1] || "");
      location.hash = id + "?step=try&explore=1";
    }
    function exitExplore(step) {
      const back = String(session.get(returnKey, "")).split("&").filter(p => /^[sv]=/.test(p));
      location.hash = id + "?step=" + step + (back.length ? "&" + back.join("&") : "");
    }
    let guided = false;
    function go(step, user) {
      if (guided) return exitExplore(step);
      if (at === "use" && step !== "use") home();
      if (step === "use" && context.modes && context.modes.away()) context.modes.home();      // 題目都是照一打開的選項量的
      at = step; root.dataset.step = step; root.classList.remove("is-reading"); card.innerHTML = ""; CARD[step]();
      if (step !== "use") {
        const book = store.object(bookKey);
        const label = book.solved ? "回顧探索" : book.rows?.length ? "繼續探索" : "分步探索";
        button("path-link path-explore-entry", card, label, enterExplore);
        const mission = document.createElement("a");
        mission.className = "path-link path-mission"; mission.textContent = "專題任務 ↗";
        mission.href = "missions.html#" + id + "/studio"; mission.target = "_blank"; mission.rel = "noopener";
        card.appendChild(mission);
      }
      keep(); marks(); quiet();
      if (!user) return;
      (context.canvases || []).forEach(cv => { if (cv.sync) cv.sync(); });
      // 從指定步驟的連結進來，改步驟後重整仍回到自己剛選的那一步。
      if (asked) history.replaceState(history.state, "", location.hash.replace(/([?&]step=)\w+/, "$1" + step));
      fit();
      if (innerWidth < 760 || step === "use") turn();
      else {
        focusCard();
        const y = bar.getBoundingClientRect().top;
        if (y < 0 || y > innerHeight * 0.5) bar.scrollIntoView({ block: "start", behavior: glide });
      }
      if (api && api.rerender) requestAnimationFrame(() => { try { api.rerender(); } catch (e) {} });
    }

    let timer = 0;
    if (exploring) {
      const spec = PL.teacherPresets && PL.teacherMoments?.plan(context);
      if (spec?.items.length && PL.teacherQuestions?.[id] && PL.exploreChecks?.[id] && PL.explore) {
        guided = true; at = "try"; root.dataset.step = at; marks();
        root.classList.add("is-exploring", "is-quiet");
        context.view3d?.captions?.(false);
        PL.path = { go: s => { if (tabs[s]) exitExplore(s); }, step: at, steps: steps.map(s => s[0]), more };
        PL.explore.mount(context, spec, { card, store, write, bookKey, exit: exitExplore, turn });
        fit();
        const resize = () => { clearTimeout(timer); timer = setTimeout(fit, 140); };
        addEventListener("resize", resize);
        context.dispose?.(() => {
          clearTimeout(timer); removeEventListener("resize", resize); document.removeEventListener("click", outside);
          view.classList.remove("show-more");
        });
        return;
      }
      warning.textContent = "探索教材尚未載入。可先自由操作，再重新整理。";
    }

    /* 拉過六成的範圍就算看過，這時才公布答案 */
    if (rel) {
      // 只記住主選項已比較過的區間；重新整理或收到參數連結時，不擅自改動實驗台。
      const span = store.object(spanKey);
      if (!tried && span.slider === base.slider.label && span.from === base.from && span.to === base.to &&
          Number.isFinite(span.lo) && Number.isFinite(span.hi) && span.lo >= base.slider.min && span.lo <= span.hi && span.hi <= base.slider.max) {
        lo = span.lo; hi = span.hi;
      }
      // 步進器附加的滑桿與 .stepper-box 是同層元素，放開時的 change 不會經過 .stepper-box。
      const mine = e => rel && !PL.probing && (keyBox || rel.slider.el).contains(e.target);
      const seen = () => {
        const v = rel ? Number(rel.slider.read()) : NaN; if (!isFinite(v)) return;
        lo = Math.min(lo, v); hi = Math.max(hi, v); used = (hi - lo) / (rel.to - rel.from || 1);
        if (at !== "try") return;
        if (used >= 0.6 && !tried) {
          tried = true; done.add("try"); keep(); store.remove(spanKey); CARD.try.paint();
        }
        if (CARD.try.show) CARD.try.show();
      };
      // 放手之後才捲過去，拖到一半畫面不動
      let shown = tried;
      const reveal = () => {
        if (at === "try" && !tried && rel === base && used > 0) {
          write(spanKey, { slider: base.slider.label, from: base.from, to: base.to, lo, hi });
        }
        const row = card.querySelector(".path-acts"), out = card.querySelector(".path-out"); if (at !== "try" || !tried || shown || !row || !out) return;
        shown = true; bring(row, out);
      };
      seen();
      side.addEventListener("input", e => { if (mine(e) && at === "try") seen(); });
      side.addEventListener("change", e => { if (mine(e)) reveal(); });
      side.addEventListener("click", e => { if (mine(e) && e.target.closest(".stepper-btn")) reveal(); });
      /* 換了會改變規律的選項：要動的參數、要看的讀數、量到的規律整組換過，重新拉一次 */
      root.addEventListener("pl-rule", () => {
        const now = context.insight, off = context.modes.away();
        const was = r => ins.relations.find(o => o.slider === r.slider && o.readout === r.readout), moves = r => /^(up|down|peak)$/.test(r.direction) && !r.slider.named;
        const twin = now.relations.find(r => r.slider === base.slider && r.readout === base.readout && moves(r)), main = lead(now);
        // 同一組還看得到變化就沿用；不然挑「換了選項才跟著變」的那一組（拔掉電池，板距才會帶動電壓）
        rel = !off ? base : twin || now.relations.find(r => moves(r) && (!was(r) || was(r).direction !== r.direction)) || (main && moves(main) ? main : null);
        point(); used = 0; lo = Infinity; hi = -Infinity; shown = tried = !rel || (!off && done.has("try"));
        if (at === "try" || at === "why") { card.innerHTML = ""; CARD[at](); }
        seen();
      }, context.signal ? { signal: context.signal } : false);
    } else if (own) {
      /* 自己寫的問題：做到看得出答案（兩門砲都發射過、兩個位置都記下來了）才公布。手還按著就先等，不打斷 */
      let held = false; const up = () => { held = false; };
      side.addEventListener("pointerdown", () => { held = true; }); addEventListener("pointerup", up); addEventListener("pointercancel", up);
      const look = () => {
        if (tried || at !== "try" || PL.probing || !own.got() || held) return;
        tried = true; done.add("try"); keep(); CARD.try.paint();
        const row = card.querySelector(".path-acts"), out = card.querySelector(".path-out"); if (row && out) bring(row, out);
      };
      const peek = setInterval(look, 300); side.addEventListener("click", () => setTimeout(look, 0));      // 按得很快的人也要記到每一次
      root.classList.toggle("is-tried", tried);
      if (context.dispose) context.dispose(() => { clearInterval(peek); removeEventListener("pointerup", up); removeEventListener("pointercancel", up); });
    } else {                                          // 沒有「一個量帶著一個量變」的實驗：動過任何一樣東西就算
      const any = e => { if (tried || at !== "try" || !e.isTrusted || e.target.closest(".path-card")) return; tried = true; done.add("try"); keep(); CARD.try.paint(); };
      root.classList.toggle("is-tried", tried); side.addEventListener("click", any); side.addEventListener("input", any); if (visual) visual.addEventListener("pointerdown", any);
    }

    /* 畫布不要高過一個畫面：題目、讀數、畫布要同時看得到 */
    function fit() {
      const cv = q(".sim-canvas"); if (!cv || !wrap || !visual) return;
      const ratio = cv.clientHeight / (cv.clientWidth || 1); if (!ratio) return;
      if (innerWidth < 1000) {                        // 直拿的手機：實驗台黏在上面，不能佔掉半個螢幕；縮了還是太高就不黏
        // 儀器的刻度與錶盤有固定間距。窄螢幕寧可取消置頂，也不把整台再壓縮到畫不下。
        const part = innerWidth < 600 ? 0.29 : 0.36;
        wrap.style.maxWidth = innerHeight > innerWidth ? Math.max(300, Math.round(innerHeight * part / ratio)) + "px" : "";
        root.classList.toggle("no-stick", visual.offsetHeight > Math.min(innerHeight * 0.55, innerHeight - 270)); return;
      }
      if (innerHeight < 560) { wrap.style.maxWidth = ""; return; }
      const cap = q(".sim-caption"), rd = q(".sim-readout-panel");
      const room = innerHeight - (visual.getBoundingClientRect().top + scrollY) - (cap ? cap.offsetHeight : 0) - (rd ? Math.min(150, rd.offsetHeight) : 0) - 34;
      wrap.style.maxWidth = Math.round(Math.max(460, room / ratio + 12)) + "px";
    }
    const resized = () => { clearTimeout(timer); timer = setTimeout(() => { fit(); quiet(); if (api && api.rerender) { try { api.rerender(); } catch (e) {} } }, 140); };
    addEventListener("resize", resized);

    /* 題庫比實驗台晚到；答對一題時主要按鈕要跟著換 */
    const watch = practice && new MutationObserver(() => { if (at === "use") useCard(); });
    if (watch) watch.observe(practice, { childList: true });
    const answered = e => {
      if (at !== "use" || !e.target.closest(".practice-option, .numeric-submit, .sim-puzzle-choice")) return;
      // 只改下一題按鈕。重建整張卡會讓手機的輸入框失焦，連點進欄位也會收起鍵盤。
      updateQuestionAction?.();
      const box = e.target.closest(".practice-item");
      if (!box) return;
      if (box.classList.contains("practice-numeric") && solved(box)) store.remove(numberKey);
      setTimeout(() => {
        if (at !== "use" || !box.isConnected || box.classList.contains("is-off")) return;
        /* 答完的解析（答錯是提示）要看得到，不能停在畫面外面；鍵盤和螢幕閱讀器也從解析接著往下 */
        const feedback = box.querySelector(".practice-feedback"), ok = feedback.classList.contains("is-correct");
        const out = ok ? box.querySelector(".practice-why, .numeric-steps") : feedback;
        if (ok) { out.tabIndex = -1; out.focus({ preventScroll: true }); }
        bring(ok ? card.querySelector(".path-acts") : out, ok ? out : null);
      }, 0);
    };
    card.addEventListener("click", answered);
    if (challenge) challenge.addEventListener("pl-cleared", () => { if (at === "use" && !challenge.classList.contains("is-off")) updateQuestionAction?.(); });

    if (context.dispose) context.dispose(() => {
      if (watch) watch.disconnect();
      home(); clearTimeout(timer); removeEventListener("resize", resized); document.removeEventListener("click", outside);
      view.classList.remove("show-more");
    });
    const resume = saved.s && tabs[saved.s] && (!done.has("use") || (saved.s === "use" && store.get(useKey, null)));
    const first = Object.prototype.hasOwnProperty.call(tabs, asked) ? asked : resume ? saved.s : done.has("use") ? "try" : steps[0][0];
    go(first, false); fit();
    PL.path = { go: s => { if (tabs[s]) go(s, true); }, get step() { return at; }, steps: steps.map(s => s[0]), more };
    if (api && api.rerender) { try { api.rerender(); } catch (e) {} }
  }

  PL._hooks.onBuilt((context, api) => {
    PL.path = null;
    if (!wanted(context.root)) return;
    try { build(context, api); }
    catch (e) {                                     // 排不出來就用原本的版面，不能讓學生看到一半的頁面
      console.warn("自學版排不出來，改用原本的版面", e);
      const v = document.getElementById("exp-view"); if (v) v.classList.remove("is-path");
      context.root.classList.remove("is-path");
    }
  });
})();
