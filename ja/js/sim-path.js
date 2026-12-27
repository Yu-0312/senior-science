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
  const el = PL.el, STEPS = [["guess", "予想"], ["try", "操作"], ["why", "理解"], ["use", "練習"]];
  const read = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } };
  const glide = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
  const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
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
    const guessKey = "pl-guess-" + id, WORD = { up: "大きくなる", down: "小さくなる", flat: "ほとんど変わらない" };
    const X = () => quote(rel.slider.label), Y = () => quote(rel.readout.label);
    const num = (v, r) => PL.fmt(v, 2) + PL.unitText(r && r.unit).replace(" ", "\u00a0");

    /* ---------- 進度：每個實驗記住做到哪一步 ---------- */
    const store = window.PhysicsLabSafe.makeStore(() => localStorage);
    const saved = store.object("pl-path")[id] || {}, done = new Set(saved.d || []);
    let at = "", used = 0, lo = Infinity, hi = -Infinity, tried = done.has("try");      // tried：動手這一步夠了，可以看懂為什麼
    const keep = score => {
      // 另一個分頁可能剛交完作業。換步驟不能撤銷已做過的題目，也不能用舊成績蓋掉新成績。
      const m = store.object("pl-path"), latest = m[id] || {};
      (latest.d || []).forEach(k => done.add(k));
      m[id] = Object.assign(latest, { s: at, d: Array.from(done) }, score);
      write("pl-path", m);
    };

    root.classList.add("is-path"); root.classList.toggle("is-free", !rel); root.classList.toggle("has-ask", !!own);
    const charts = q(".sim-charts-reveal"); if (charts) charts.click();       // 結果圖到「看懂」才出現，不必再蓋一層
    const wrap = q(".sim-canvas-wrap");

    /* ---------- 上面一列：四個步驟＋工具 ---------- */
    const bar = el("div", "path-bar"); root.insertBefore(bar, root.firstChild);
    const nav = el("nav", "path-steps", bar); nav.setAttribute("aria-label", "学習の手順");
    const row = el("ol", null, nav), tabs = {};
    steps.forEach((s, i) => {
      const b = tabs[s[0]] = button("path-step", el("li", null, row), "", () => go(s[0], true));
      b.textContent = "";
      const n = el("span", "path-step-n", b); n.textContent = String(i + 1); n.setAttribute("aria-hidden", "true");
      const t = el("span", "path-step-name", b); t.textContent = s[1];
      el("span", "sr-only", b);                                      // 做過了：念給報讀器聽，畫面上是打勾
    });
    const tools = el("details", "path-tools", bar);
    say("summary", null, tools, "ツール").setAttribute("aria-label", "ツール：ストップウォッチ、スロー、共有、書き出し");
    const box = el("div", "path-tools-box", tools);
    const group = (title, nodes) => {
      nodes = nodes.filter(Boolean); if (!nodes.length) return;
      const g = el("div", "path-tools-group", box); say("p", null, g, title);
      const r = el("div", "path-tools-row", g); nodes.forEach(n => r.appendChild(n));
    };
    group("測る", all(".sim-tool-btn"));
    if (transport && !transport.hidden) group("ゆっくり見る", [transport.querySelector(".sim-transport-btn"), transport.querySelector(".sim-speed")]);
    const recordBtn = PL.canRecord && PL.canRecord(context) && button("sim-command", null, "記録表", () => { more(true); shut(); const r = q(".sim-record"); if (r) r.scrollIntoView({ block: "center", behavior: glide }); });
    group("記録する", [recordBtn].concat(all(".sim-command-tools .sim-command:not(.sim-command-tour):not(.sim-command-exam):not(.sim-command-demo)")));
    group("レイアウト", [button("sim-command path-all", null, "全部をまとめて見る", () => { write("pl-layout", "all"); window.dispatchEvent(new CustomEvent("pl-layout")); })]);
    const shut = () => { tools.open = false; };
    const outside = e => { if (tools.open && !tools.contains(e.target)) shut(); };
    const esc = e => { if (e.key === "Escape" && tools.open) { shut(); tools.firstChild.focus(); e.stopPropagation(); } };
    document.addEventListener("click", outside); bar.addEventListener("keydown", esc);
    box.addEventListener("click", e => { if (e.target.closest(".sim-tool-btn, .sim-command")) shut(); });

    /* ---------- 右邊：一張卡＋這一步用得到的控制項 ---------- */
    const side = el("section", "path-side", stage), card = el("div", "path-card", side);
    side.setAttribute("aria-label", "いまのステップ");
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
      const s = rel.slider, bar = el("input", null, next); bar.type = "range"; bar.min = s.min; bar.max = s.max; bar.step = (s.max - s.min) / 100; bar.value = s.read();      // 加減鍵一次跳一格，走完整段要按幾十下：多給一根滑桿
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
      open = button("path-link path-rest", foot, "ほかの設定（" + spare + "）", () => {
        const on = deck.classList.toggle("show-rest"); open.setAttribute("aria-expanded", String(on));
        open.textContent = on ? "ほかの設定を閉じる" : "ほかの設定（" + spare + "）";
      });
      open.setAttribute("aria-expanded", "false");
    }
    const reset = transport && transport.querySelector(".sim-transport-reset");
    if (reset && foot) { reset.classList.add("path-link"); foot.appendChild(reset); }
    const readouts = q(".sim-readout-panel"); if (readouts && visual && !visual.contains(readouts)) visual.appendChild(readouts);

    /* ---------- 頁尾：記錄表、課本銜接、學習單 ---------- */
    const moreBtn = button("path-more", root, "記録表・教科書とのつながり・ワークシート", () => more(!view.classList.contains("show-more")));
    function more(on) { view.classList.toggle("show-more", on); moreBtn.setAttribute("aria-expanded", String(on)); }
    more(false);

    /* ---------- 四張卡 ---------- */
    const head = text => { const h = say("h2", "path-title", card, text); h.tabIndex = -1; return h; };
    const para = (text, cls) => say("p", cls || "path-text", card, text);
    const acts = () => el("div", "path-acts", card);
    const law = () => (PL.tour && PL.tour.lawOf && rel ? PL.tour.lawOf(rel) : "");
    const after = s => steps[Math.min(steps.length - 1, steps.findIndex(x => x[0] === s) + 1)][0];
    const choices = own ? own.a.map((t, i) => ["a" + i, t]) : Object.keys(WORD).map(k => [k, WORD[k]]);
    const guessed = () => { const g = read(guessKey, null); return choices.some(c => c[0] === g) ? g : null; };
    function verdict() {
      if (own) {
        const g = guessed(), ok = !g || g === "a" + own.ok, box = el("div", "path-verdict" + (ok ? " is-ok" : ""), card);
        if (g) say("strong", null, box, ok ? "予想どおり" : "予想とちがいました");
        say("span", null, box, (g && ok ? "" : "答えは" + quote(own.a[own.ok]) + "。") + own.why);
        return box;
      }
      const g = canGuess && rel === base && guessed(); if (!g) return null;            // 猜的是一打開的那個選項
      const ok = g === rel.direction, box = el("div", "path-verdict" + (ok ? " is-ok" : ""), card);
      say("strong", null, box, ok ? "予想どおり" : "予想とちがいました");
      say("span", null, box, "あなたの予想は「" + WORD[g] + "」。測った結果" + (ok ? "も、" : "は、") + WORD[rel.direction] + "：" + num(rel.first, rel.readout) + " → " + num(rel.last, rel.readout) + "。");
      return box;
    }

    /* 手機上剛長出來的答案和按鈕常在畫面外面：row 是按鈕那一列，out 是它上面的答案 */
    const bring = (row, out) => {
      const r = row.getBoundingClientRect(), lack = Math.max(r.bottom - innerHeight, out ? out.getBoundingClientRect().bottom - r.top : 0);
      if (lack > 0) scrollBy({ top: lack + 10, behavior: glide });
    };

    const again = () => { if (rel && rel !== base) para(context.modes.say() + "です。関係を測り直しました。", "path-text path-mode"); };
    const CARD = {
      guess() {
        head(own ? own.q : q(".sim-predict-question").textContent);
        const list = el("div", "path-choices", card), row = acts(); let picked = guessed();
        const paint = () => {
          list.querySelectorAll("button").forEach(b => { const on = b.dataset.key === picked; b.classList.toggle("is-on", on); b.setAttribute("aria-pressed", String(on)); });
          row.innerHTML = "";
          if (picked) button("btn btn-primary path-go", row, "動かして確かめる", () => { done.add("guess"); go("try", true); });
          else button("path-link", row, "予想せずに動かす", () => go("try", true));
        };
        list.classList.toggle("is-long", choices.some(c => c[1].length > 5));
        choices.forEach(c => {
          const k = c[0], b = button("path-choice", list, c[1], () => {
            picked = k; write(guessKey, k); done.add("guess"); marks();
            const old = q('.sim-predict-choice[data-key="' + k + '"]'); if (old && !old.disabled) old.click();
            paint(); bring(row);
          });
          b.dataset.key = k;
        });
        paint();
      },
      try() {
        const go1 = goBtn ? goBtn.textContent.trim() : transport && !transport.hidden && !transport.querySelector(".sim-transport-play").hidden ? "再生" : "";
        if (rel) {
          head("" + X() + "：" + PL.fmt(rel.from, rel.slider.digits) + " から " + PL.fmt(rel.to, rel.slider.digits) + " までゆっくり動かして、見るのは" + Y()); again();
          const range = el("div", "path-range", card), m = (say("span", null, range, "動かした範囲"), el("div", "path-meter", range)), i = el("i", null, m); range.setAttribute("aria-hidden", "true");
          const show = () => { i.style.width = Math.round(Math.min(1, used / 0.6) * 100) + "%"; };
          show(); CARD.try.show = show;
        } else if (own) {
          head("動かしながら見るのは" + quote(own.see)); para(own.run);
        } else if (base) {                              // 這個選項底下沒有「一個量帶著一個量變」（變壓器接直流電、直接看核分裂）
          head("選択肢を変えました。どこがちがうか見てみよう"); para(context.modes.say() + "です。画面と値を見て、元にもどして比べます。");
        } else {
          const b = root.querySelectorAll(".sim-learning-step dd");
          head("動かしてみよう"); para((go1 ? "" + quote(go1) + "で始めます。" : "") + (b[0] ? b[0].textContent : "一度に変えるのは 1 つだけ。値と画面がどう変わるかを見ます。"));
          if (b[1]) para("ここを見る：" + b[1].textContent);
        }
        const out = el("div", "path-out", card), row = acts();
        const paint = () => {
          out.innerHTML = ""; row.innerHTML = ""; root.classList.toggle("is-tried", tried);
          if (tried) { const v = verdict(); if (v) out.appendChild(v); else if (law()) say("p", "path-verdict is-ok", out, law()); }
          button(tried ? "btn btn-primary path-go" : "path-link", row, tried ? "なぜかを理解する" : "あとにする", () => { done.add("try"); go("why", true); });
          const lead = root._labTourBtn; if (lead) { lead.classList.add("path-link"); row.appendChild(lead); }
        };
        CARD.try.paint = paint; paint();
      },
      why() {
        head(rel && law() ? "測ってわかったこと" : "この実験で扱うこと"); again();
        if (rel && law()) para(law(), "path-law");
        if (lesson.formula) window.dispatchEvent(new CustomEvent("pl-formula", { detail: { box: el("div", "path-formula", card), src: lesson.formula } }));
        if (lesson.concept) para(lesson.concept);
        if (Array.isArray(lesson.points) && lesson.points.length) { const ul = el("ul", "path-points", card); lesson.points.forEach(p => say("li", null, ul, p)); }
        if (lesson.exam && lesson.exam.how) { const d = el("details", "path-exam", card); say("summary", null, d, "テストでの問われ方"); say("p", null, d, lesson.exam.how); }
        button("btn btn-primary path-go", acts(), "問題で確かめる", () => { done.add("why"); go("use", true); });
      },
      use() { useCard(); }
    };

    /* ---------- 練習：挑戰、題目、考題，一次一個 ---------- */
    const challenge = q(".sim-challenge") || q(".sim-puzzle");
    let item = -1;                                   // -1：還沒翻過，先停在今天要複習的題目，沒有的話停在第一題沒做的
    let updateQuestionAction = null;
    const solved = n => n.classList.contains("is-cleared") || n.classList.contains("is-solved") || n.dataset.solved === "true";
    function useCard() {
      updateQuestionAction = null;
      const quiz = practice ? Array.from(practice.querySelectorAll(".practice-item")) : [], list = (challenge ? [challenge] : []).concat(quiz);
      const pending = practice && practice.dataset.state !== "ready";
      const exam = q(".sim-command-exam"), total = list.length + (!pending && exam && !exam.hidden ? 1 : 0);
      if (item < 0 && quiz.length) { const d = list.findIndex(n => n.classList.contains("is-due")); item = d >= 0 ? d : Math.max(0, list.findIndex(n => !solved(n))); }
      const now = Math.max(0, Math.min(item, total));
      card.innerHTML = "";
      // 只要讀的題目和最後的「做完了」：控制項先收起來，手機上實驗台也不必一直黏在上面；挑戰和量測題要用到實驗台，照舊
      root.classList.toggle("is-reading", !list[now] || (list[now] !== challenge && !list[now].querySelector(".practice-run")));
      // 挑戰和量測題可以先做，但不能用不完整的題庫計分。題目清單要留在 DOM 供重試時填入。
      if (!total || (pending && now >= list.length)) {
        if (practice && finish) finish.appendChild(practice);
        const retry = practice && practice.querySelector(".practice-empty button");
        head(retry ? "問題がまだ届いていません" : "問題を読み込んでいます").setAttribute("role", "status");
        if (retry) {
          const row = acts();
          button("btn btn-primary path-go", row, "もう一度試す", () => { item = -1; retry.click(); });
          button("path-link", row, "「理解」にもどる", () => go("why", true));
        }
        return;
      }
      const top = el("div", "path-count", card);
      if (now < total) {
        say("span", null, top, "第 " + (now + 1) + " 問目／全 " + total + " 問");
        const dots = el("span", "path-dots", top); dots.setAttribute("aria-hidden", "true");
        for (let i = 0; i < total; i += 1) el("i", i === now ? "is-now" : list[i] && solved(list[i]) ? "is-done" : "", dots);
      }
      const host = el("div", "path-use", card);
      if (challenge) host.appendChild(challenge);
      if (practice) host.appendChild(practice);
      list.forEach((n, i) => n.classList.toggle("is-off", i !== now));
      if (list[now] === challenge && challenge && challenge._labUpdate && !solved(challenge)) challenge._labUpdate();      // 前面留下的位置剛好就在目標上，也算
      const row = acts();
      if (now < list.length) {
        const next = button("", row, "", () => { item = now + 1; useCard(); turn(); });
        updateQuestionAction = () => {
          const ok = solved(list[now]);
          next.className = ok ? "btn btn-primary path-go" : "path-link";
          next.textContent = pending || now + 1 < total ? (ok ? "次の問題" : "この問題はあとで") : "終わり";
        };
        updateQuestionAction();
        if (now) button("path-link", row, "前の問題", () => { item = now - 1; useCard(); turn(); });
        return;
      }
      const right = list.filter(solved).length;
      const complete = () => {
        done.add("use"); marks(); keep({ r: right, n: list.length });
      };
      if (now < total) {
        head("テストの問題でもう一度"); card.insertBefore(card.lastChild, row);
        const p = para("問題の図が立ち上がって、いまの器具になります。選択肢を一つずつ確かめます。"); card.insertBefore(p, row);
        const b = button("btn btn-primary path-go", row, "問題を開く", () => { complete(); exam.click(); });
        b.setAttribute("aria-label", "立体で見る問題を開く");
        button("path-link", row, "あとにする", () => { item = now + 1; useCard(); turn(); });
        return;
      }
      const next = document.getElementById("nav-next");
      complete();
      host.remove();
      const h = head("この実験は終わりです"); card.insertBefore(h, row);
      if (list.length) card.insertBefore(para(right === list.length ? "すべて正解です。" : list.length + " 問中 " + right + " 問正解。まちがえた問題はもう一度できます。"), row);
      if (next && next.getAttribute("href")) {
        const a = el("a", "btn btn-primary path-go", row); a.href = next.getAttribute("href");
        a.textContent = (next.classList.contains("is-back") ? "" : "次：") + next.querySelector(".nav-title").textContent;
      }
      if (right < list.length) button("path-link", row, "まちがえた問題に戻る", () => { item = Math.max(0, list.findIndex(n => !solved(n))); useCard(); turn(); });
      button("path-link", row, "結論を書く・ワークシートを印刷", () => { more(true); const o = document.getElementById("learning-output"); if (o) o.scrollIntoView({ block: "start", behavior: glide }); });
    }
    /* 換到下一題：題目要從頭看得到，不能停在上一題捲到的位置 */
    function turn() {
      focusCard();
      const stuck = visual && getComputedStyle(visual).position === "sticky" ? visual.getBoundingClientRect().bottom : bar.getBoundingClientRect().bottom, top = document.querySelector(".topbar"), lid = Math.max(stuck, top ? top.getBoundingClientRect().bottom : 0);
      const y = card.getBoundingClientRect().top; if (y < lid || y > innerHeight * 0.6) scrollBy({ top: y - Math.min(lid, innerHeight * 0.5) - 14, behavior: glide });
    }
    const home = () => { if (practice && finish && !finish.contains(practice)) finish.appendChild(practice); if (challenge) { challenge.classList.remove("is-off"); root.appendChild(challenge); } };

    /* ---------- 換步驟 ---------- */
    function marks() {
      steps.forEach((s, i) => {
        const b = tabs[s[0]], ok = done.has(s[0]) && s[0] !== at;
        b.classList.toggle("is-now", s[0] === at); b.classList.toggle("is-done", ok);
        if (s[0] === at) b.setAttribute("aria-current", "step"); else b.removeAttribute("aria-current");
        b.firstChild.textContent = ok ? "✓" : String(i + 1);
        b.lastChild.textContent = done.has(s[0]) ? "（済み）" : "";
      });
    }
    function focusCard() { const h = card.querySelector(".path-title") || card; if (!h.hasAttribute("tabindex")) h.tabIndex = -1; try { h.focus({ preventScroll: true }); } catch (e) {} }
    const quiet = () => {
      const on = at === "why" || (at === "try" && innerWidth > 760), v = context.view3d;
      root.classList.toggle("is-quiet", !on); if (v && v.captions && !root.classList.contains("is-touring")) v.captions(on);
    };
    function go(step, user) {
      if (at === "use" && step !== "use") home();
      if (step === "use" && context.modes && context.modes.away()) context.modes.home();      // 題目都是照一打開的選項量的
      at = step; root.dataset.step = step; root.classList.remove("is-reading"); card.innerHTML = ""; CARD[step]();
      marks(); keep(); quiet();
      if (!user) return;
      (context.canvases || []).forEach(cv => { if (cv.sync) cv.sync(); });
      focusCard();
      const y = bar.getBoundingClientRect().top;
      if (y < 0 || y > innerHeight * 0.5) bar.scrollIntoView({ block: "start", behavior: glide });
      fit(); if (api && api.rerender) requestAnimationFrame(() => { try { api.rerender(); } catch (e) {} });
    }

    /* 拉過六成的範圍就算看過，這時才公布答案 */
    if (rel) {
      const mine = e => rel && !PL.probing && rel.slider.el.contains(e.target);
      const seen = () => {
        const v = rel ? Number(rel.slider.read()) : NaN; if (!isFinite(v)) return;
        lo = Math.min(lo, v); hi = Math.max(hi, v); used = (hi - lo) / (rel.to - rel.from || 1);
        if (at !== "try") return;
        if (CARD.try.show) CARD.try.show();
        if (used >= 0.6 && !tried) { tried = true; done.add("try"); keep(); CARD.try.paint(); }
      };
      // 放手之後才捲過去，拖到一半畫面不動
      let shown = tried;
      const reveal = () => {
        const row = card.querySelector(".path-acts"), out = card.querySelector(".path-out"); if (at !== "try" || !tried || shown || !row || !out) return;
        shown = true; bring(row, out);
      };
      seen(); side.addEventListener("input", e => { if (mine(e)) seen(); }); side.addEventListener("change", reveal);
      side.addEventListener("click", e => { if (mine(e) && rel.slider.el.classList.contains("ctrl-stepper")) setTimeout(() => { seen(); reveal(); }, 0); });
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
        wrap.style.maxWidth = innerHeight > innerWidth ? Math.round(innerHeight * (innerWidth < 600 ? 0.29 : 0.36) / ratio) + "px" : "";
        root.classList.toggle("no-stick", visual.offsetHeight > innerHeight * 0.55); return;
      }
      if (innerHeight < 560) { wrap.style.maxWidth = ""; return; }
      const cap = q(".sim-caption"), rd = q(".sim-readout-panel");
      const room = innerHeight - (visual.getBoundingClientRect().top + scrollY) - (cap ? cap.offsetHeight : 0) - (rd ? Math.min(150, rd.offsetHeight) : 0) - 34;
      wrap.style.maxWidth = Math.round(Math.max(460, room / ratio + 12)) + "px";
    }
    let timer = 0;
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
    const asked = (/[?&]step=(\w+)/.exec(location.hash) || [])[1];             // #pendulum?step=use：從複習清單、老師給的連結直接到那一步
    const first = Object.prototype.hasOwnProperty.call(tabs, asked) ? asked : saved.s && tabs[saved.s] && !done.has("use") ? saved.s : done.has("use") ? "try" : steps[0][0];
    go(first, false); fit();
    PL.path = { go: s => { if (tabs[s]) go(s, true); }, get step() { return at; }, steps: steps.map(s => s[0]), more };
    if (api && api.rerender) { try { api.rerender(); } catch (e) {} }
  }

  PL._hooks.onBuilt((context, api) => {
    PL.path = null;
    if (!wanted(context.root)) return;
    try { build(context, api); }
    catch (e) {                                     // 排不出來就用原本的版面，不能讓學生看到一半的頁面
      console.warn("自習のレイアウトを作れないので、元のレイアウトを使います", e);
      const v = document.getElementById("exp-view"); if (v) v.classList.remove("is-path");
      context.root.classList.remove("is-path");
    }
  });
})();
