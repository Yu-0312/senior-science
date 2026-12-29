/* sim-tour.js — 帶我做一遍（點一下，講一步）
 *
 * 要解決的問題
 * ------------
 * 打開一個實驗，畫面上有兩三根滑桿、五六個讀數。學生不知道先動哪一個、該看哪裡；
 * 老師上台則是一手拉滑桿、一手指投影幕，還要記得接下來講什麼。
 *
 * 原本的「實驗流程」只有 8 種通用文字（設定條件、觀察、比較）服務兩百多個實驗，
 * 看完還是不知道要動哪一根。這一支換成照著「這個實驗自己」走：
 *   先猜 → 看它動 → 只拉最關鍵的那根滑桿、盯住一個讀數 → 換另一根 → 找出沒有影響的那一根 → 說出結論
 *
 * 內容從哪裡來
 * ------------
 * 哪根滑桿影響哪個讀數、變大還是變小、是不是成正比，全部取自 sim-insight 的實測結果，
 * 不是另外寫的文案，所以每一句都和學生拉出來的數字一致。結論用課程資料裡的重點；
 * 有立體器材的實驗再加上「換個方向看」和它自己的問題與解答。
 *
 * 每一步都可以自己動手，也可以按「示範一次」讓它拉給你看。
 * 老師只要一直按同一顆鍵（N）：第一下示範，第二下往下講。
 */
(function () {
  "use strict";
  const PL = window.PhysicsLab;
  if (!PL || !PL._hooks) return;
  const el = PL.el;
  const steady = () => { try { return !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches); } catch (e) { return false; } };
  const val = (v, digits) => PL.fmt(v, digits == null ? 2 : digits);
  const plain = s => String(s).replace(/_\(?|\)$/g, "");            // 標籤裡的下標（v_y）在畫面上是 <sub>，比對時去掉底線
  const withUnit = (v, unit) => v + PL.unitText(unit);

  /* ---------------- 把實測關係說成一句話 ---------------- */
  function lawOf(r, sample) {
    const X = "「" + r.slider.label + "」", Y = "「" + r.readout.label + "」", n = r.exponent;
    // 「成正比」這種話要講得準，差一點的就只說變大變小。
    const near = v => {
      if (!Number.isFinite(n) || Math.abs(n - v) >= 0.025 || !r.xs?.length || r.xs.length !== r.ys?.length) return false;
      // 正弦、近軸近似等在短區間也會擬合得很好。逐點驗算比例常數才能斷言冪次。
      // 牛頓第二定律等實驗的起點是原點，比例常數從非零的取樣點求。
      const i = r.xs.findIndex(x => x > 0);
      if (i < 0) return false;
      const k = r.ys[i] / Math.pow(r.xs[i], v);
      return Number.isFinite(k) && k !== 0 && r.xs.every((x, i) =>
        Math.abs(k * Math.pow(x, v) - r.ys[i]) <= Math.abs(r.ys[i]) * 1e-6);
    };
    if (r.direction === "peak") return "両端の値だけで判断せず、" + X + "をゆっくり変えて、" + Y + "の変化の向きがどこで変わるか確かめよう。";
    const range = sample ? sample.from + " → " + sample.to + "。" :
      withUnit(val(r.first), r.readout.unit) + " から " + withUnit(val(r.last), r.readout.unit) + "。";
    if (sample && !sample.standard) return "今回、" + X + "を変えたときの" + Y + "の変化は " + range;
    if (r.direction === "flat") return "この範囲では、" + X + "を変えても、" + Y + "はほとんど変わらない。";
    if (near(1)) return X + "を何倍かにすると、" + Y + "も同じ倍率で変わります。比例の関係です。";
    if (near(2)) return X + "を 2 倍にすると、" + Y + "は 4 倍になります。2 乗に比例します。";
    if (near(3)) return X + "を 2 倍にすると、" + Y + "は 8 倍になります。3 乗に比例します。";
    if (near(0.5)) return X + "を 4 倍にすると、" + Y + "は 2 倍にしかなりません。平方根に比例します。";
    if (near(-1)) return X + "を 2 倍にすると、" + Y + "は半分になります。反比例の関係です。";
    if (near(-2)) return X + "を 2 倍にすると、" + Y + "は 4 分の 1 になります。2 乗に反比例します。";
    if (near(-0.5)) return X + "を 4 倍にすると、" + Y + "は半分になります。平方根に反比例します。";
    if (r.direction === "up") return X + "が大きくなると、" + Y + "も大きくなります：" + range;
    return X + "が大きくなると、" + Y + "は逆に小さくなります：" + range;
  }

  /* ---------------- 排出這個實驗的步驟 ---------------- */
  function plan(context) {
    const root = context.root, ins = context.insight, lesson = PL.lesson(context.id) || {};
    const ui = root._labTransport || {}, scene = context.view3d && context.view3d.on && context.view3d.stage ? context.view3d.stage.def : null;
    const steps = [], moving = r => r.direction === "up" || r.direction === "down";
    const best = list => list.slice().sort((a, b) => b.relative - a.relative)[0] || null;
    const rel = (ins ? ins.relations : []).filter(r => !r.slider.named);

    const main = ins && ins.primary && /^(up|down|peak)$/.test(ins.primary.direction) && !ins.primary.slider.named ? ins.primary : best(rel.filter(moving));

    // 1. 先猜
    if (scene && scene.question) steps.push({ kind: "ask", text: scene.question });
    else if (main && moving(main)) steps.push({ kind: "ask", choices: true, text: "まず予想してください：「" + main.slider.label + "」を大きくすると、「" + main.readout.label + "」はどう変わりますか？" });

    // 2. 看它動一次
    const trigger = context.hasTrigger && context.triggerLabel;
    const play = ui.playBtn && !ui.playBtn.hidden ? ui.playBtn : null;
    if (play || trigger) {
      const btn = play || Array.from(root.querySelectorAll(".sim-controls button")).find(b => b.textContent.trim() === trigger);
      if (btn) steps.push({ kind: "watch", target: btn, text: play ? "まず「再生」を押して、何も変えずに最初から最後まで見てください。" : "まず「" + trigger + "」を押して、何も変えずに最初から最後まで見てください。" });
    }

    // 3. 有立體器材：換兩個方向看
    if (scene) scene.views.filter(v => v.say).slice(0, 2).forEach(v => steps.push({ kind: "angle", view: v.id, text: v.say }));

    // 4. 一次只動一根滑桿
    const used = [];
    const move = (r, lead) => {
      used.push(r.slider);
      steps.push({ kind: "move", rel: r, text: lead + "「" + r.slider.label + "」だけ。" + val(r.from, r.slider.digits) + " から " + withUnit(val(r.to, r.slider.digits), r.slider.unit) + " まで。見るのは「" + r.readout.label + "」。" });
    };
    if (main) {
      move(main, "動かすのは");
      const second = best(rel.filter(r => moving(r) && r.readout === main.readout && !used.includes(r.slider))) || best(rel.filter(r => moving(r) && !used.includes(r.slider)));
      if (second) move(second, "もとにもどして、次に動かすのは");
      const still = (ins.invariants || []).filter(r => !r.slider.named), flat = still.find(r => r.readout === main.readout) || still[0];
      if (flat) steps.push({ kind: "move", rel: flat, text: "次は「" + flat.slider.label + "」をはしまで動かします。「" + flat.readout.label + "」もいっしょに変わりますか？" });
    } else {
      const own = (context.sliders || []).slice(0, 2);
      own.forEach(s => steps.push({ kind: "move", slider: s, text: "動かすのは「" + s.label + "」だけ。画面のどこが変わるか、どの測定値が動くかを見てください。" }));
      // 沒有滑桿、要用手操作的實驗（拿磁鐵靠近線圈）
      const grip = !own.length && Array.from(root.querySelectorAll(".sim-handle")).find(h => !h.hidden);
      if (grip) steps.push({ kind: "drag", target: grip, text: "画面の点線でかこまれた所をつかんで、ゆっくり動かしたり、すばやく動かしたりして、ちがいを比べてください。" });
    }

    // 5. 說出來
    const points = (lesson.points || []).slice(0, 4);
    if (scene && scene.answer) steps.push({ kind: "say", text: "はじめの問いにもどります：" + scene.question, answer: scene.answer, points });
    else if (points.length) steps.push({ kind: "say", text: "ここまで見たら、こう説明できるはずです：", points });
    return steps;
  }

  /* ---------------- 介面 ---------------- */
  let active = null;
  /* opts（考題講解用）：steps 自己的步驟；onStep(i)、onDone(i)、onClose() 讓外面跟著寫黑板 */
  function start(context, opts) {
    if (active) active.close();
    opts = opts || {};
    if (!opts.steps && PL.exam && PL.exam.active) PL.exam.close();
    const root = context.root, visual = root.querySelector(".sim-visual-panel");
    if (!visual) return null;
    // 一步一步的版面：右欄本來就是「現在這一步」，導覽排在那裡；猜答案在第一步已經做過，不再問一次
    const lane = !opts.steps && root.classList.contains("is-path") && root.querySelector(".path-side");
    const steps = opts.steps || plan(context).filter(s => !(lane && s.choices));
    if (!steps.length) return null;

    // 緊跟在畫布下面：有些實驗的畫布下方還有步驟卡、放大窗，接在最後面就看不到了
    const box = el("section", "sim-tour"), under = visual.querySelector(".sim-canvas-wrap");
    if (lane) lane.insertBefore(box, lane.firstChild); else if (under && under.after) under.after(box); else visual.appendChild(box);
    box.setAttribute("aria-label", opts.name || "ステップごとの案内");
    const count = el("p", "sim-tour-count", box);
    const body = el("div", "sim-tour-body", box); body.setAttribute("aria-live", "polite");
    const text = el("p", "sim-tour-text", body), live = el("p", "sim-tour-live", body), extra = el("div", "sim-tour-extra", body);
    const act = el("div", "sim-tour-act", box);
    const mk = (cls, label) => { const b = el("button", cls, act); b.type = "button"; b.textContent = label; return b; };
    const back = mk("sim-tour-btn", "前へ"), next = mk("sim-tour-btn is-main", "次へ"), quit = mk("sim-tour-btn is-quit", "終わる");
    next.title = "次へ（N）";

    const sliders = context.sliders || [], base = sliders.map(s => s.read());
    let at = -1, done = false, targets = [], raf = 0, seen = null, startText = "", timer = 0, moved3d = false;

    const field = s => (s.el.closest && s.el.closest(".ctrl-slider, .ctrl-stepper")) || s.el;
    const card = r => Array.from(root.querySelectorAll(".readout")).find(n => { const l = n.querySelector(".readout-label"); return l && plain(l.textContent) === plain(r.label); });
    function put(s, v) {
      const was = context.tourInput;
      context.tourInput = true;
      try {
        if (s.el.tagName === "INPUT") { s.el.value = String(v); s.el.dispatchEvent(new Event("input", { bubbles: true })); } else s.write(v);
      } finally { context.tourInput = was; }
    }
    const restore = () => { for (let k = 0; k < 2; k++) sliders.forEach((s, i) => { if (Math.abs(s.read() - base[i]) > 1e-9) put(s, base[i]); }); };

    function light(list) {
      targets.forEach(n => n.classList.remove("tour-target"));
      targets = list.filter(Boolean);
      targets.forEach(n => {
        n.classList.add("tour-target");
        // 教師版的右欄可能收在另一個分頁裡：先切過去，才看得到要動的東西
        const pane = n.closest && n.closest(".stage-pane"), side = pane && pane.closest(".stage-side");
        if (pane && pane.hidden && side) {
          const g = (side._stageGroups || []).find(q => q.includes(pane.dataset.pane)), tab = g && side.querySelector('.stage-tab[data-pane="' + g[0] + '"]');
          if (tab) tab.click();
        }
      });
      const first = targets[0];
      // 考題講解要一直看著器材和黑板，不捲去找滑桿
      if (first && !opts.steps && !document.body.classList.contains("stage-only") && first.scrollIntoView) {
        const b = first.getBoundingClientRect();
        if (b.top < 70 || b.bottom > window.innerHeight - 150) first.scrollIntoView({ block: "center", behavior: steady() ? "auto" : "smooth" });
      }
    }

    const reading = r => /^[-−+≈~<>≤≥]?\s*\.?\d/.test(String(r.value)) ? withUnit(r.value, r.unit) : String(r.value || "—");
    const number = r => r.number ?? window.PhysicsLabInsight?.numeric?.(r.value);
    let span = null, settingUp = false;
    // input 觸發的重畫可能合併到下一格。取樣時讓模型先用當下的設定重畫，不推進時間。
    function refresh() {
      if (context.loops?.length) context.loops.forEach(l => l.render());
      else context.api?.rerender?.();
    }
    function beginSample(rel) {
      refresh();
      startText = reading(rel.readout);
      span = { x: rel.slider.read(), y: number(rel.readout) };
    }
    function trackTurn(rel) {
      const y = number(rel.readout);
      if (!span || !Number.isFinite(y)) return;
      const point = { y, text: reading(rel.readout) };
      if (!span.low || y < span.low.y) span.low = point;
      if (!span.high || y > span.high.y) span.high = point;
    }
    function sampleNow(rel) {
      const from = startText || reading(rel.readout), to = reading(rel.readout);
      const matches = (value, expected) => Number.isFinite(value) &&
        Math.abs(value - expected) <= 1e-6 * Math.max(Math.abs(value), Math.abs(expected));
      return { from, to, standard: !!span && matches(span.x, rel.from) && matches(span.y, rel.first) &&
        matches(rel.slider.read(), rel.to) && matches(number(rel.readout), rel.last) };
    }
    function paintLive() {
      const s = steps[at];
      if (!s || s.kind !== "move" || !s.rel) { live.hidden = true; return; }
      live.hidden = false;
      const now = reading(s.rel.readout), y = number(s.rel.readout);
      const turn = span && (span.low?.y < Math.min(span.y, y) ? span.low :
        span.high?.y > Math.max(span.y, y) ? span.high : null);
      live.textContent = "";
      const k = el("span", null, live); k.textContent = s.rel.readout.label + "　";
      const a = el("b", null, live); a.textContent = startText || now;
      const append = value => {
        el("span", "sim-tour-to", live).textContent = " → ";
        el("b", null, live).textContent = value;
      };
      // 例如偏振片從平行轉一圈的一半，兩端同樣亮，途中卻會全暗。
      const showTurn = turn && turn.text !== startText && turn.text !== now;
      if (showTurn) append(turn.text);
      if (startText && (startText !== now || showTurn)) append(now);
    }
    function finish() {
      if (done) return;
      done = true;
      const s = steps[at];
      if (s.kind === "move" && s.rel) { text.textContent = s.after || lawOf(s.rel, sampleNow(s.rel)); if (PL.subscripts) PL.subscripts(text); box.classList.add("is-done"); }
      next.textContent = at === steps.length - 1 ? "完了" : "次へ";
      paintLive();
      if (opts.onDone) opts.onDone(at);
    }

    /* 跑探測時的有效範圍。有些模型在滑桿盡頭已超音速、成不了像或超過量程。 */
    function demo() {
      const s = steps[at], sl = s.rel ? s.rel.slider : s.slider;
      if (raf) return;
      box.classList.add("is-demo"); next.disabled = true;
      clearTimeout(timer);
      const v0 = sl.read(), a = s.from ?? s.rel?.from ?? sl.min, b = s.to ?? s.rel?.to ?? sl.max, quick = steady(), t0 = performance.now(), T1 = quick ? 1 : 550, T2 = quick ? 2 : 3000;
      startText = ""; span = null;
      // 兩支音叉頻率相同才是零拍點，未必在滑桿正中間。用當下的另一支音叉作準。
      const pivot = context.id === "beats" ? sliders.find(other => other !== sl)?.read() : (a + b) / 2;
      let pendingTurn = s.rel?.direction === "peak" && pivot > Math.min(a, b) && pivot < Math.max(a, b);
      const ease = u => u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
      let sampled = false;
      const tick = now => {
        raf = 0;
        if (!active || active.box !== box) return;
        const t = now - t0;
        if (t < T1) put(sl, v0 + (a - v0) * ease(t / T1));
        else {
          if (!sampled && s.rel) {
            sampled = true;
            put(sl, a);
            beginSample(s.rel);
          }
          const x = a + (b - a) * ease(Math.min(1, (t - T1) / T2));
          // 減少動態或掉格時，一個影格就可能跨過整段。仍要真正操作並讀取中間那一點。
          if (pendingTurn && (b > a ? x >= pivot : x <= pivot)) {
            pendingTurn = false;
            put(sl, pivot);
            refresh();
            trackTurn(s.rel);
          }
          put(sl, x);
        }
        if (t < T1 + T2) { paintLive(); raf = requestAnimationFrame(tick); return; }
        if (s.rel) refresh();
        paintLive();
        timer = setTimeout(() => { box.classList.remove("is-demo"); next.disabled = false; finish(); }, 250);
      };
      raf = requestAnimationFrame(tick);
    }

    function show(i) {
      if (raf) { cancelAnimationFrame(raf); raf = 0; }
      clearTimeout(timer);
      at = i; done = false; seen = null; startText = ""; span = null;
      box.classList.remove("is-done", "is-demo"); next.disabled = false;
      const s = steps[at];
      settingUp = true;
      restore();
      count.textContent = (at + 1) + " / " + steps.length;
      text.textContent = s.text; extra.textContent = ""; back.disabled = at === 0;
      light([]);
      const st = context.view3d && context.view3d.stage;
      if (st && moved3d && s.kind !== "angle" && !s.view) { st.setView(st.views[0].id); moved3d = false; }
      if (s.kind === "ask") {
        done = true; next.textContent = "次へ";
        if (s.choices) [["up", "大きくなる"], ["down", "小さくなる"], ["flat", "変わらない"]].forEach(([k, t]) => {
          const b = el("button", "sim-tour-choice", extra); b.type = "button"; b.textContent = t;
          b.addEventListener("click", () => { extra.querySelectorAll("button").forEach(q => q.classList.toggle("is-on", q === b)); });
        });
      } else if (s.kind === "watch") {
        if (!lane) light([s.target]);          // 排在右欄時，這一步的主要按鈕就是它，不必同一顆鍵出現兩次
        if ((context.loops || []).some(l => l.running)) { text.textContent = "もう動いています。まずは何も変えずに、最初から最後まで見てください。"; done = true; next.textContent = "次へ"; }
        else next.textContent = s.target.textContent.trim();
      } else if (s.kind === "drag") {
        light([s.target]); done = true; next.textContent = "次へ";
      } else if (s.kind === "angle") {
        if (st && s.view) { st.setView(s.view); moved3d = true; }
        done = true; next.textContent = "次へ";
      } else if (s.kind === "move") {
        const sl = s.rel ? s.rel.slider : s.slider;
        if (st && s.view) { st.setView(s.view); moved3d = true; }
        (s.set || []).forEach(q => put(q[0], q[1]));
        if ((s.from ?? s.rel?.from) != null) put(sl, s.from ?? s.rel.from);
        light([field(sl), s.rel && card(s.rel.readout)]);
        next.textContent = "お手本を見る";
        // 學生可能在到達這一步後立即拖動。不能等幾格才記起點。
        if (s.rel) beginSample(s.rel);
        seen = [sl.read(), sl.read()];
      } else {
        done = true; next.textContent = "完了";
        if (s.answer) { const a = el("p", "sim-tour-answer", extra); a.textContent = s.answer; }
        const ol = el("ol", "sim-tour-points", extra);
        s.points.forEach(p => { const li = el("li", null, ol); li.textContent = p; });
      }
      settingUp = false;
      paintLive();
      if (PL.subscripts) PL.subscripts(body);
      refit();
      if (opts.onStep) opts.onStep(at);
      if (done && opts.onDone) opts.onDone(at);
    }
    function go() {
      const s = steps[at];
      if (next.disabled) return;
      if (!done) {
        if (s.kind === "watch") { s.target.click(); done = true; next.textContent = "次へ"; return; }
        if (s.kind === "move") { demo(); return; }
      }
      if (at < steps.length - 1) show(at + 1); else close();
    }
    const prev = () => { if (at > 0) show(at - 1); };

    // 自己拉也算：走過四成以上的範圍就算看過了
    function onInput(e) {
      const s = steps[at];
      if (settingUp || !s || s.kind !== "move" || done || raf || box.classList.contains("is-demo")) return;
      const sl = s.rel ? s.rel.slider : s.slider;
      if (e.target !== sl.el && !(sl.el.contains && sl.el.contains(e.target))) return;
      const v = sl.read(); seen = seen ? [Math.min(seen[0], v), Math.max(seen[1], v)] : [v, v];
      if (s.rel?.direction === "peak") { refresh(); trackTurn(s.rel); paintLive(); }
      else setTimeout(() => { if (active?.box === box && steps[at] === s) paintLive(); }, 30);
      const range = (s.to ?? s.rel?.to ?? sl.max) - (s.from ?? s.rel?.from ?? sl.min);
      if (seen[1] - seen[0] >= Math.abs(range) * (s.to == null ? 0.4 : 0.9)) { clearTimeout(timer); timer = setTimeout(finish, 700); }
    }
    root.addEventListener("input", onInput);
    const poll = setInterval(() => { if (!done || (steps[at] && steps[at].kind === "move")) paintLive(); }, 200);

    function refit() { try { window.dispatchEvent(new Event("resize")); } catch (e) {} }
    function close(leaving) {
      if (!active || active.box !== box) return;
      active = null;
      if (raf) cancelAnimationFrame(raf); clearTimeout(timer); clearInterval(poll);
      root.removeEventListener("input", onInput);
      light([]); restore(); root.classList.remove("is-touring"); box.remove();
      const st = context.view3d && context.view3d.stage; if (st && moved3d) st.setView(st.views[0].id);
      mark(context, false);
      if (context.view3d && context.view3d.captions) context.view3d.captions(true);
      refit();
      if (opts.onClose) opts.onClose(leaving);
    }
    next.addEventListener("click", go); back.addEventListener("click", prev); quit.addEventListener("click", () => close());

    if (root._teacherMoments) root._teacherMoments.clear();
    root.classList.add("is-touring");
    active = { box, context, go, prev, close, steps, show, exam: !!opts.steps, get at() { return at; }, get done() { return done; } };
    mark(context, true);
    if (context.view3d && context.view3d.captions) context.view3d.captions(false);
    show(0);
    return active;
  }

  // 自學版的按鈕在實驗台上方的指令列，教師版的在頁首
  const mark = (context, on) => [context.root._labTourBtn, document.getElementById("stage-tour")].forEach(b => { if (b) b.setAttribute("aria-pressed", String(on)); });
  const toggle = context => { if (active && active.context === context) { active.close(); return null; } return start(context); };

  /*
   * 考題站起來：有題目的實驗才有這顆按鈕。題目與播放器很小，但只有按下去的人才需要，所以那時候才下載。
   * 題目表 PhysicsLabExams 由 tools/build-manifest.js 掃描 js/exam-cards.js 產生。
   */
  const EXAMS = window.PhysicsLabExams || {};
  function openExam(context) {
    if (PL.exam && PL.exam.active) { PL.exam.close(); return Promise.resolve(); }
    const load = PL.view3d && PL.view3d.load;
    if (!load || !EXAMS[context.id]) return Promise.resolve();
    return Promise.all(["js/exam-cards.js", "js/sim-exam.js"].map(load)).then(() => { if (current === context) PL.exam.start(context); }).catch(e => console.warn(e));
  }

  let current = null;
  PL._hooks.onBuilt(context => {
    current = context;
    const has = !!EXAMS[context.id], top = document.getElementById("stage-exam");
    if (top) { top.hidden = !has; top.onclick = () => { openExam(context); top.blur(); }; }
    if (has && context.root._labTourBtn) {
      const b = el("button", "sim-command sim-command-exam"); b.type = "button"; b.textContent = "問題の図が立ち上がる"; b.title = "問題の図が紙から立ち上がり、選択肢を一つずつ確かめます";
      const t = context.root._labTourBtn; if (t.after) t.after(b); else t.parentNode.appendChild(b);
      b.addEventListener("click", () => openExam(context));
    }
    const btn = context.root._labTourBtn;
    if (btn) {
      btn.hidden = false;
      btn.addEventListener("click", () => toggle(context));
    }
    context.dispose(() => { if (active && active.context === context) active.close(true); if (current === context) current = null; });
  });

  const sheet = () => (PL.exam && PL.exam.active) || null;
  PL.tour = {
    plan, lawOf, openExam,
    start: () => current && start(current), run: start,
    toggle: () => current && toggle(current),
    /* 一顆鍵走到底：還沒開始就開始，開始之後就是「示範／下一步」 */
    next: () => { if (active) active.go(); else if (sheet()) sheet().rise(); else if (current) start(current); },
    prev: () => { if (active) active.prev(); },
    close: () => { if (active) active.close(); else if (sheet()) sheet().close(); },
    get active() { return active; },
    get open() { return !!(active || sheet()); }           // 導覽中，或考卷還攤在桌上（按 N 讓圖站起來、Esc 收起來）
  };
})();
