/* 教師演示的分步講解。沿用實驗本身的節點與讀數，切換步驟一律先收起解答。 */
(function () {
  "use strict";
  const PL = window.PhysicsLab;
  if (!PL) return;
  // 只保存當下的字串。後續套用節點時，模型會就地更新 readout 物件。
  function measure(c, spec, page) {
    const readings = [], item = spec.items[page - 1];
    const seconds = PL.teacherMoments.sampleTime(c, spec);
    const extra = c.api.exploreReadings?.();
    for (const [label, value] of extra || []) readings.push({ label, value });
    if (!extra || c.id !== "impulse") for (const r of c.readouts) {
      const v = String(r.value);
      if (!v || v === "—" || v.includes("…") || v.length > 24) continue;
      const numeric = /^[-−+≈~<>≤≥]?\s?\.?\d/.test(v);
      if (!numeric && r.unit) continue; // 尚未量測、資料累積中等提示
      readings.push({ label: PL.teacherMoments.teachingName(c,r), unit: r.unit, value: PL.minus(v) + (numeric ? PL.unitText(r.unit) : ""),
        primary: r === spec.readout, text: !numeric, clock: r.unit === "s" && r.number === seconds });
    }
    const settings = c.sliders.map(s => {
      const display = s.el?.parentNode?.querySelector(".ctrl-value")?.textContent;
      return s.off ? "" : s.label + " " + (display || PL.fmt(s.read(), s.digits) + PL.unitText(s.unit));
    });
    for (const s of c.states) {
      if (s.options && s.labels) settings.push(s.labels[s.options.indexOf(s.get())] || "");
    }
    const label = spec.kind === "compare" ? spec.title + " " + item.label : item.label;
    return { page, readings, settings, label, seconds };
  }

  function condition(snapshot, other, kind) {
    const { label, seconds, settings } = snapshot;
    let title = label;
    if (kind !== "time" && other) {
      // 情境名稱有時已包含答案。另有連動滑桿（例如氫原子能階），兩項都要交代。
      const changed = settings.filter((v, i) => v && other.settings[i] && v !== other.settings[i]);
      if (changed.length) title = changed.slice(0, 2).join(" · ") + (changed.length > 2 ? " …" : "");
    }
    return title + (Number.isFinite(seconds) ? " · " + PL.fmt(seconds, 3) + " s" : "");
  }

  function mount(c, spec, ui) {
    const questions = PL.teacherQuestions?.[c.id];
    const count = spec.items.length;
    if (!questions || questions.length !== count + 1) return null;
    const { box, row, select, current, note, relink, refit } = ui;
    const make = (tag, cls, parent, text) => {
      const node = PL.el(tag, cls, parent);
      if (text != null) node.textContent = text;
      return node;
    };
    const button = (cls, parent, label, click) => {
      const b = make("button", cls, parent, label);
      b.type = "button";
      b.addEventListener("click", click);
      return b;
    };
    // 0 是導入，1 到 count 是實驗節點，最後一格回到原先的問題。
    let page = -1, revealed = false, dirty = false, snapshot = null;
    let pinned = null, live = null, choice = "";
    const samples = new Map();
    const last = count + 1;
    const strip = make("div", "guide-steps", row);
    strip.setAttribute("role", "group");
    strip.style.setProperty("--guide-count", String(count));
    strip.setAttribute("aria-label", "解説の手順");
    const tabs = Array.from({ length: last + 1 }, (_, i) => {
      const title = i === 0 ? "発問" : i === last ? "まとめ" : String(i);
      const b = button("guide-tab", strip, title, () => go(i));
      const hint = (i === 0 || i === last ? title : i + " / " + count) + " · " + questions[i === last ? 0 : i];
      b.title = hint; b.setAttribute("aria-label", hint);
      return b;
    });
    const toggle = button("guide-toggle", row, "順に解説", () => {
      if (page >= 0) { close(); return; }
      go(current() < 0 ? 0 : current() + 1);
      advance.focus({ preventScroll: true });
    });
    toggle.setAttribute("aria-controls", "teacher-guide-card");
    toggle.setAttribute("aria-pressed", "false");
    const panel = make("div", "guide-card", box);
    panel.id = "teacher-guide-card";
    strip.hidden = panel.hidden = true;
    const body = make("div", "guide-body", panel);
    body.setAttribute("role", "status"); body.setAttribute("aria-atomic", "true");
    const prompt = make("div", "guide-question", body);
    const answer = make("div", "guide-answer", body);
    const bar = make("div", "guide-actions", panel);
    const pin = button("guide-pin", bar, "", () => {
      pinned = pinned ? null : live;
      choice = "";
      paint(); refit();
      advance.focus({ preventScroll: true });
    });
    pin.setAttribute("aria-controls", "guide-compare");
    const back = button("guide-back", bar, "‹", () => go(page - 1));
    back.setAttribute("aria-label", "前へ"); back.title = "前のステップ（←）";
    const advance = button("guide-main", bar, "", step);
    const next = button("guide-next", bar, "›", () => go(page + 1));
    next.setAttribute("aria-label", "次へ"); next.title = "次のステップ（→）";
    const handoff = make("div", "guide-handoff", body);
    button("guide-link", handoff, "自主学習 QR", () => PL.share?.open("practice"));
    button("guide-link", handoff, "チャレンジ QR", () => PL.share?.open("duo"));
    const mission = make("a", "guide-link", handoff, "探究ミッション ↗");
    mission.href = "missions.html#" + c.id + "/demo"; mission.target = "_blank"; mission.rel = "noopener";
    window.PhysicsWorkspace?.bind(mission,c.id,{label:"立体演示 ↗",demo:true});
    if(window.PhysicsWorkspace){
      const apply=make("a","guide-link",handoff,"応用の問い");
      window.PhysicsWorkspace.bind(apply,c.id,{field:true,demo:true});
      window.PhysicsWorkspace.stations?.(body,c.id);
    }
    // 暫借投影幕既有的讀數區，一次放大一個量。切回普通演示立即恢復原讀數。
    const dock = c.root.querySelector(".sim-readout-panel");
    const compare = make("div", "guide-compare", dock);
    compare.id = "guide-compare";
    compare.hidden = true;
    const pick = button("guide-quantity", compare, "", () => {
      choice = pairs[(pairs.indexOf(displayed) + 1) % pairs.length].label;
      showPair(); refit();
    });
    const name = make("span", "guide-measure", pick);
    const cycle = make("span", "guide-cycle", pick);
    const pair = make("div", "guide-pair", compare);
    pair.setAttribute("role", "status"); pair.setAttribute("aria-atomic", "true");
    const side = () => {
      const cell = make("div", "guide-cell", pair);
      return { title: make("span", "guide-condition", cell), value: make("strong", "guide-value", cell) };
    };
    const fixed = side(), arrow = make("span", "guide-arrow", pair, "→"), active = side();
    arrow.setAttribute("aria-hidden", "true");
    let pairs = [], displayed;
    function showPair() {
      const same = live.page === pinned.page;
      // 時間已在條件欄。先比較物理量，不要只讓學生看到時鐘走了幾秒。
      displayed = pairs.find(p => p.label === choice) || pairs.find(p => p.primary) ||
        pairs.find(p => !p.text && !p.clock && p.value !== p.now) || pairs.find(p => p.value !== p.now) || pairs[0];
      pick.disabled = pairs.length < 2;
      cycle.hidden = pick.disabled;
      cycle.textContent = "表示を切替" + " · " + (pairs.indexOf(displayed) + 1) + " / " + pairs.length;
      name.textContent = displayed?.label || "共通の測定値なし";
      fixed.title.textContent = "固定" + " " + pinned.page + " · " + condition(pinned, same ? null : live, spec.kind);
      fixed.value.textContent = displayed?.value || "—";
      active.title.textContent = same ? "" : live.page + " · " + condition(live, pinned, spec.kind);
      active.value.textContent = same ? "別のステップを選んで比較" : !revealed ? "？" : displayed?.now || "—";
      active.value.classList.toggle("is-hint", same);
      arrow.textContent = !same && revealed && displayed && displayed.value === displayed.now ? "=" : "→";
      PL.subscripts?.(compare);
    }
    function paintComparison() {
      pin.hidden = !live || dirty || !dock || (!pinned && (!revealed || !live.readings.length));
      pin.textContent = pinned ? "固定を解除" : "固定して比較";
      pin.setAttribute("aria-pressed", String(!!pinned));
      tabs.forEach((t, i) => t.classList.toggle("is-pinned", i === pinned?.page));
      compare.hidden = !pinned || !live || dirty;
      if (compare.hidden) return;
      pairs = [];
      for (const prior of pinned.readings) {
        const now = live.readings.find(r => r.label === prior.label && r.unit === prior.unit);
        if (now) pairs.push({ ...prior, now: now.value });
      }
      showPair();
    }
    const phase = () => page < 0 ? "" : page === 0 ? "start" : page === last ? "end" : "step";
    function paint() {
      const enabled = page >= 0;
      strip.hidden = panel.hidden = !enabled;
      box.classList.toggle("is-guided", enabled);
      toggle.textContent = enabled ? "場面に戻る" : "順に解説";
      toggle.setAttribute("aria-pressed", String(enabled));
      note.hidden = enabled || current() < 0 || !note.textContent;
      paintComparison();
      if (!enabled) return;
      tabs.forEach((b, i) => {
        if (i === page) b.setAttribute("aria-current", "step");
        else b.removeAttribute("aria-current");
      });
      const intro = page === 0, recap = page === last;
      prompt.textContent = questions[recap ? 0 : page];
      advance.title = dirty ? "自由に操作中です。「元に戻す」でこのステップの状態に戻ります。" : "";
      answer.replaceChildren();
      answer.hidden = !revealed || dirty;
      if (!answer.hidden) {
        if (recap) {
          make("span", "guide-point", answer, PL.teacherSummaries?.[c.id] || PL.lesson(c.id)?.points?.[0] || note.textContent);
        } else {
          const item = spec.items[page - 1];
          const read = note.querySelector(".moment-reading")?.textContent;
          const evidence = spec.kind === "compare" ? spec.title + " " + item.label : item.label;
          make("strong", "guide-evidence", answer, evidence + (read ? " → " + read : ""));
          if (item.note) make("span", "", answer, item.note);
        }
      }
      handoff.hidden = !recap || !PL.share || !window.PhysicsLabQR || dirty;
      back.disabled = intro;
      next.disabled = recap;
      advance.textContent = dirty ? "元に戻す" : intro ? "観察を始める" : !revealed ? (recap ? "要点を見る" : pinned && pinned.page !== page ? "比較する" : "解説を見る") :
        recap ? "最初に戻る" : page === count ? "まとめ" : "次へ";
      if (PL.subscripts) PL.subscripts(body);
    }
    function go(to) {
      if (to < 0 || to > last) return;
      const focused = document.activeElement;
      if (!to) { pinned = null; samples.clear(); }
      page = to;
      select(Math.max(0, Math.min(count - 1, to - 1)));
      if ((focused === back && back.disabled) || (focused === next && next.disabled)) advance.focus({ preventScroll: true });
    }
    function step() {
      if (dirty) go(page);
      else if (!page || revealed) go(page === last ? 0 : page + 1);
      else { revealed = true; paint(); refit(); }
    }
    function close() {
      page = -1; revealed = dirty = false; pinned = live = null; samples.clear();
      paint(); relink(); refit();
      toggle.focus({ preventScroll: true });
    }
    // 僅在分步區和沒有操作焦點時借用方向鍵。滑桿、輸入框、選單沿用各自的快捷鍵。
    function onKey(e) {
      if (!["Enter", "ArrowLeft", "ArrowRight"].includes(e.key) || page < 0 || box.hidden ||
          document.querySelector("dialog[open],.share-back,#stage-menu:not([hidden])") ||
          !panel.getClientRects().length || e.defaultPrevented || e.ctrlKey ||
          e.altKey || e.metaKey || e.shiftKey || e.isComposing || e.repeat) return;
      if (e.target !== document.body && e.target !== pick && !box.contains(e.target) || e.target.closest?.(".lesson-tools")) return;
      if (e.key === "Enter" && e.target === document.body) {
        e.preventDefault(); e.stopPropagation(); step(); advance.focus({ preventScroll: true }); return;
      }
      if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
      e.preventDefault(); e.stopPropagation();
      go(page + (e.key === "ArrowLeft" ? -1 : 1));
      advance.focus({ preventScroll: true });
    }
    document.addEventListener("keydown", onKey, true);
    c.dispose(() => document.removeEventListener("keydown", onKey, true));
    return {
      phase,
      open(start, i) { go(start === "start" ? 0 : start === "end" ? last : i + 1); },
      restore() {
        if (dirty && snapshot && spec.kind !== "scene") PL._hooks.restoreStates(c.states, snapshot);
      },
      selected() {
        dirty = revealed = false;
        live = null;
        if (phase() === "step") {
          const batch = PL.teacherMoments.sample(c, samples.get(page), true);
          if (batch) samples.set(page, batch);
          live = measure(c, spec, page);
        }
        if (page >= 0) snapshot = new Map(c.states.map(s => [s, s.get()]));
        paint();
      },
      changed() { if (page >= 0) { dirty = true; revealed = false; paint(); } },
      focus() { if (page < 0) return false; tabs[page].focus({ preventScroll: true }); return true; }
    };
  }
  PL.teacherGuide = { mount };
})();
