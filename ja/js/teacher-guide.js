/* 教師演示的分步講解。沿用實驗本身的節點與讀數，切換步驟一律先收起解答。 */
(function () {
  "use strict";
  const PL = window.PhysicsLab;
  if (!PL) return;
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
    const back = button("guide-back", bar, "‹", () => go(page - 1));
    back.setAttribute("aria-label", "前へ"); back.title = "前のステップ（←）";
    const advance = button("guide-main", bar, "", step);
    const next = button("guide-next", bar, "›", () => go(page + 1));
    next.setAttribute("aria-label", "次へ"); next.title = "次のステップ（→）";
    const handoff = make("div", "guide-handoff", body);
    button("guide-link", handoff, "自主学習 QR", () => PL.share?.open("practice"));
    button("guide-link", handoff, "チャレンジ QR", () => PL.share?.open("duo"));
    const phase = () => page < 0 ? "" : page === 0 ? "start" : page === last ? "end" : "step";
    function paint() {
      const enabled = page >= 0;
      strip.hidden = panel.hidden = !enabled;
      box.classList.toggle("is-guided", enabled);
      toggle.textContent = enabled ? "場面に戻る" : "順に解説";
      toggle.setAttribute("aria-pressed", String(enabled));
      note.hidden = enabled || current() < 0 || !note.textContent;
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
      advance.textContent = dirty ? "元に戻す" : intro ? "観察を始める" : !revealed ? (recap ? "要点を見る" : "解説を見る") :
        recap ? "最初に戻る" : page === count ? "まとめ" : "次へ";
      if (PL.subscripts) PL.subscripts(body);
    }
    function go(to) {
      if (to < 0 || to > last) return;
      const focused = document.activeElement;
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
      page = -1; revealed = dirty = false;
      paint(); relink(); refit();
      toggle.focus({ preventScroll: true });
    }
    // 僅在分步區和沒有操作焦點時借用方向鍵。滑桿、輸入框、選單沿用各自的快捷鍵。
    function onKey(e) {
      if (!["Enter", "ArrowLeft", "ArrowRight"].includes(e.key) || page < 0 || box.hidden ||
          document.querySelector("dialog[open],.share-back,#stage-menu:not([hidden])") ||
          !panel.getClientRects().length || e.defaultPrevented || e.ctrlKey ||
          e.altKey || e.metaKey || e.shiftKey || e.isComposing || e.repeat) return;
      if (e.target !== document.body && !box.contains(e.target) || e.target.closest?.(".lesson-tools")) return;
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
        if (page >= 0) snapshot = new Map(c.states.map(s => [s, s.get()]));
        paint();
      },
      changed() { if (page >= 0) { dirty = true; revealed = false; paint(); } },
      focus() { if (page < 0) return false; tabs[page].focus({ preventScroll: true }); return true; }
    };
  }
  PL.teacherGuide = { mount };
})();
