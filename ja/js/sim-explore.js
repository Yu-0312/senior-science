/* 自學探索。以同一台儀器做條件比較，寫下當時顯示的讀數，最後換一個情境檢驗想法。 */
(function () {
  "use strict";
  const PL = window.PhysicsLab, el = PL.el;
  const say = (tag, cls, parent, text) => {
    const n = el(tag, cls, parent); n.textContent = text; return n;
  };
  const btn = (parent, cls, text, fn) => {
    const b = say("button", cls, parent, text); b.type = "button"; b.addEventListener("click", fn); return b;
  };
  // 每次都從同樣的初始狀態取樣。動態實驗要先讓時間經過，不能把發射前的零當成結果。
  const duration = { inertia: 0.3, recoil: 0.2, "ballistic-pendulum": 0.5, "work-energy": 0.5, "heat-engine-principle": 1, lenz: 1 };
  function apply(c, item, samples) {
    PL._hooks.restoreStates(c.states, new Map(c.states.map(s => [s, s.initial])));
    PL.teacherMoments.apply(c, item);
    const batch = c.api?.sampleBatch?.(samples);
    if (duration[c.id]) {
      c.resetButtons.forEach(b => b.click());
      c.loops[0].reset();
      c.root.querySelector("[data-trigger]")?.click();
      const loop = c.loops[0]; loop.stop();
      for (let i = 0; i < duration[c.id] * 30; i++) loop.stepOnce(1 / 30);
    }
    c.loops.forEach(l => l.stop());
    return batch;
  }

  function snapshot(c, spec) {
    const cells = c.readouts.map(r => {
      const value = String(r.value);
      const unit = r.unit && /^[-−+≈~<>≤≥]?\s?\.?\d/.test(value) ? PL.unitText(r.unit) : "";
      return [String(r.label).slice(0, 240), (PL.minus(value) + unit).slice(0, 240)];
    });
    const extra = c.api?.exploreReadings?.();
    if (extra) cells.splice(0, c.id === "impulse" ? cells.length : 0, ...extra);
    if (spec.kind === "time" && c.loops.length) cells.unshift(["測定時刻", PL.fmt(c.loops[0].t, 3) + " s"]);
    return cells;
  }

  function mount(c, spec, ui) {
    const { card, store, bookKey, exit } = ui, { items, kind } = spec;
    const questions = PL.teacherQuestions[c.id], check = PL.exploreChecks[c.id], total = items.length;
    const saved = store.object(bookKey), empty = () => ({ rev: 1, at: 0, solved: false, rows: [] });
    let book = window.PhysicsLabSafe.saveEntryOk(bookKey, JSON.stringify(saved)) && saved.rows.length <= total &&
      (!saved.solved || saved.rows.length === total) ? saved : empty();
    let version = store.raw(bookKey);
    function save() {
      // 舊分頁繼續做時保留本頁內容，但不可覆蓋另一頁剛寫入的觀察。
      if (store.raw(bookKey) !== version) {
        const warning = card.parentNode.querySelector(".path-warning");
        if (!warning.querySelector(".explore-conflict")) {
          warning.textContent = "別のタブでノートが更新されました。このページの保存を停止しました。残したい内容を先にコピーしてください。";
          btn(warning, "path-link explore-conflict", "最新のノートを読み込む", () => location.reload());
        }
        return;
      }
      ui.write(bookKey, book);
      version = store.raw(bookKey);
    }
    const go = at => { book.at = at; save(); render(true); };
    const pick = i => {
      const samples = apply(c, items[i], book.rows[i]?.samples);
      return { cells: snapshot(c, spec), samples, note: "" };
    };
    const comparing = kind === "compare";
    const reading = (parent, a, b) => {
      const table = el("table", "explore-table", parent), head = el("tr", null, el("thead", null, table));
      const pair = !!a;
      for (const label of pair ? ["観察する量", "前回", "今回"] : ["観察する量", "今回"]) say("th", null, head, label).scope = "col";
      const tbody = el("tbody", null, table);
      b.forEach(([label, value], i) => {
        const tr = el("tr", null, tbody);
        say("th", null, tr, label).scope = "row";
        const before = a?.[i]?.[1] ?? "—";
        if (pair) say("td", null, tr, before);
        say("td", pair && before !== value ? "is-changed" : null, tr, value);
      });
      PL.subscripts?.(table);
    };
    function notes(parent) {
      if (!book.rows.length) return;
      const panel = el("details", "explore-notes", parent);
      say("summary", null, panel, "探究ノート" + " · " + book.rows.length + " / " + total);
      book.rows.forEach((row, i) => {
        const section = el("div", null, panel);
        btn(section, "path-link explore-nav", (i + 1) + " · " + items[i].label, () => go(i));
        if (row.note) say("p", null, section, row.note);
        reading(section, null, row.cells);
      });
    }
    // 課堂情境的名稱有時正是答案。操作前只給條件，用控制項單位和選單文字呈現。
    function conditions(item) {
      let n = 0;
      return c.states.map((state, k) => {
        const value = item.values[k];
        if (state.kind !== "number") return state.labels?.[state.options?.indexOf(String(value))] || "";
        const control = c.sliders[n++];
        if (!control || control.named) return "";
        return control.label + " " + PL.fmt(value, control.digits) + PL.unitText(control.unit);
      }).filter(Boolean).join(" · ");
    }
    function investigate(panel, i) {
      const item = items[i], row = book.rows[i];
      say("h3", "path-title", panel, questions[i + 1]);
      const area = el("div", "explore-conditions", panel);
      const target = comparing ? spec.title + " → " + item.label :
        kind === "scene" && !row ? conditions(item) : item.label;
      if (target) PL.subscripts?.(say("p", "explore-target", area, target));
      if (row) {
        pick(i);
        reading(area, book.rows[i - 1]?.cells, row.cells);
        if (kind !== "compare" && item.note) say("p", "explore-note", panel, item.note);
        const label = el("label", "explore-thought", panel);
        say("span", null, label, "気づいたこと（任意）");
        const note = el("input", null, label); note.type = "text"; note.maxLength = 180; note.value = row.note;
        note.addEventListener("input", () => { row.note = note.value; save(); });
        btn(panel, "btn btn-primary explore-next explore-nav", i + 1 === total ? "別の条件で考える" : "次へ", () => go(i + 1));
        return;
      }
      const buttons = el("div", "explore-actions", area);
      const status = el("p", "explore-status", area); status.setAttribute("role", "status");
      const preview = el("div", null, area);
      let trial;
      const record = btn(panel, "btn btn-primary explore-record", "測定値を記録", () => {
        if (!trial || book.rows.length !== i) return;
        book.rows.push(trial); go(i);
      });
      record.disabled = true;
      function choose(j, b) {
        for (const option of buttons.children) option.setAttribute("aria-pressed", String(option === b));
        const measured = pick(j);
        preview.replaceChildren();
        reading(preview, book.rows[i - 1]?.cells, measured.cells);
        trial = j === i ? measured : null;
        record.disabled = !trial;
        status.textContent = !trial ? "次はこのステップで指定された条件を試そう。" :
          i ? "前回と比べて、どの値が変わった？" : "計器の目盛りを確かめてから記録しよう。";
      }
      if (comparing) items.forEach((m, j) => {
        const b = btn(buttons, "explore-pick", m.label, () => choose(j, b));
      });
      else {
        const b = btn(buttons, "explore-pick", kind === "time" ? "この時刻に移動" : "実験条件を適用", () => choose(i, b));
      }
    }

    function transfer(panel) {
      const [question, answer, distractor, hint] = check;
      say("h3", "path-title", panel, question);
      if (book.solved) {
        say("p", "explore-success", panel, "正解" + answer);
        say("p", "explore-note", panel, PL.teacherSummaries[c.id]);
        btn(panel, "btn btn-primary explore-exit", "練習へ進む", () => exit("use"));
        say("a", "path-link explore-exit", panel, "この実験のステージに挑戦").href = "duo/#" + encodeURIComponent(c.id);
        const restart = el("details", "explore-restart", panel);
        say("summary", null, restart, "もう一度探究する");
        btn(restart, "path-link explore-nav", "このノートを消してやり直す", () => { book = empty(); go(0); });
        return;
      }
      const choices = el("div", "explore-check", panel);
      const help = el("p", "explore-status", panel); help.setAttribute("role", "status");
      for (const text of Math.random() < 0.5 ? [answer, distractor] : [distractor, answer]) {
        btn(choices, "explore-pick", text, () => {
          if (text !== answer) { help.textContent = hint; return; }
          book.solved = true; go(total);
        });
      }
    }
    function render(user) {
      const i = book.at;
      c.loops.forEach(l => l.stop());
      card.replaceChildren();
      const panel = el("div", "explore-panel", card);
      const tag = say("div", "path-index", panel, i < total ? "ステップ探究" + " · " + (i + 1) + " / " + total : "別の条件で考える");
      tag.setAttribute("aria-live", "polite");
      const track = el("div", "explore-track", panel);
      items.forEach((m, j) => {
        const b = btn(track, "explore-nav", j < book.rows.length ? "✓ " + (j + 1) : String(j + 1), () => go(j));
        b.disabled = j > book.rows.length; b.setAttribute("aria-label", (j + 1) + " · " + (kind === "scene" && !book.rows[j] ? questions[j + 1] : m.label));
        if (j === i) b.setAttribute("aria-current", "step");
      });
      if (i < total) investigate(panel, i);
      else { pick(total - 1); transfer(panel); }
      notes(panel);
      btn(panel, "path-link explore-exit", "自由操作に戻る", () => exit("try"));
      if (user) ui.turn();
    }
    render(false);
  }
  PL.explore = { mount };
})();
