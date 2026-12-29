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
  function apply(c, item, samples) {
    PL._hooks.restoreStates(c.states, new Map(c.states.map(s => [s, s.initial])));
    PL.teacherMoments.apply(c, item);
    return PL.teacherMoments.sample(c, samples);
  }

  function snapshot(c, spec) {
    const cells = c.readouts.map(r => {
      const value = String(r.value);
      const unit = r.unit && /^[-−+≈~<>≤≥]?\s?\.?\d/.test(value) ? PL.unitText(r.unit) : "";
      return [String(r.label).slice(0, 240), (PL.minus(value) + unit).slice(0, 240)];
    });
    const extra = c.api?.exploreReadings?.();
    if (extra) cells.splice(0, c.id === "impulse" ? cells.length : 0, ...extra);
    if (spec.kind === "time" && c.loops.length) cells.unshift(["測定時刻", PL.fmt(PL.teacherMoments.sampleTime(c, spec), 3) + " s"]);
    return cells;
  }

  // 雙縫用儀器自己的強度函式和小角近似刻度。四次都固定顯示光屏中央 ±6 mm，
  // 改變屏距或縫距時不跟著縮放。亮紋中心跟主圖右側的藍色刻度對齊。
  function fringeRuler(state, parent, first, onMeasure) {
    const { dx, at, peak, detect, mode } = state;
    const interference = mode === "double" && !detect;
    const x = mm => 150 + 20 * mm, y = mm => 72 - 48 * at(mm) / peak;
    const fmt = mm => PL.minus(String(+mm.toFixed(3)));
    const ruler = el("div", "explore-ruler", parent);
    const label = "スクリーン上の位置（mm）";
    say("p", "explore-axis-title", ruler, label);
    const plot = el("div", "explore-profile", ruler);
    plot.setAttribute("role", interference ? "group" : "img");
    plot.setAttribute("aria-label", interference ? "光の強さのピークを2つ選んで距離を測ります。左右の矢印キーで移動できます。" : "光の強さは中央から両側に向かってなめらかに下がります。");
    function svgNode(tag, host, attributes) {
      const n = document.createElementNS("http://www.w3.org/2000/svg", tag);
      for (const [k, v] of Object.entries(attributes)) n.setAttribute(k, v);
      return host.appendChild(n);
    }
    const svg = svgNode("svg", plot, { viewBox: "0 0 300 80", preserveAspectRatio: "none", "aria-hidden": "true" });
    const axis = el("div", "explore-axis", ruler);
    axis.setAttribute("aria-hidden", "true");
    for (let mm = -6; mm <= 6; mm += 3) {
      say("span", null, axis, fmt(mm));
      svgNode("path", svg, { d: "M" + x(mm) + " 16V78", class: "explore-tick" });
    }
    const points = Array.from({ length: 241 }, (_, i) => (30 + i) + "," + y((i - 120) / 20).toFixed(2));
    svgNode("polyline", svg, { points: points.join(" "), class: "explore-curve" });
    const spanLabel = "グラフ上の間隔（mm）";
    if (!interference) {
      onMeasure([spanLabel, "—"]);  // 開啟路徑偵測後沒有干涉條紋，不能留下上次的游標。
      return;
    }
    const bracket = svgNode("path", svg, { class: "explore-bracket" });
    const hint = el("p", "explore-span", ruler);
    hint.setAttribute("role", "status"); hint.setAttribute("aria-atomic", "true");
    const limit = Math.floor(6 / dx + 1e-8), peaks = [];
    // 第一次自己找兩點，換條件後先框出中央到右鄰的間距，仍可自由改量多個間距。
    let chosen = first ? [] : [0, 1];
    function draw() {
      peaks.forEach((b, j) => b.setAttribute("aria-pressed", String(chosen.includes(j - limit))));
      if (chosen.length < 2) {
        bracket.removeAttribute("d");
        hint.textContent = chosen.length ? "別のピークをもう1つ選んでください。" : "ピークを2つ選び、距離を測ります。";
        onMeasure(null);
        return;
      }
      const [lo, hi] = chosen.slice().sort((a, b) => a - b);
      const gaps = hi - lo, span = fmt(gaps * dx);
      let d = "M" + x(lo * dx) + " 18V8H" + x(hi * dx) + "V18";
      for (let n = lo + 1; n < hi; n++) d += "M" + x(n * dx) + " 8v5";
      bracket.setAttribute("d", d);
      hint.textContent = fmt(lo * dx) + " → " + fmt(hi * dx) + " mm · " + span + " mm" +
        (gaps > 1 ? " は " + gaps + " 区間分" : "（隣り合うピーク）");
      onMeasure([spanLabel, span + " ÷ " + gaps + " = " + fmt(dx)]);
    }
    function activate(index) {
      peaks.forEach((b, j) => { b.tabIndex = j === index ? 0 : -1; });
    }
    for (let n = -limit; n <= limit; n++) {
      const mm = n * dx;
      const b = btn(plot, "explore-peak", "", () => {
        chosen = chosen.includes(n) ? chosen.filter(k => k !== n) : chosen.slice(-1).concat(n);
        activate(n + limit); draw();
      });
      b.setAttribute("aria-label", "ピーク " + fmt(mm) + " mm");
      b.style.left = x(mm) / 3 + "%";
      b.style.width = Math.min(20, 20 * dx / 3) + "%";
      b.style.setProperty("--peak-y", y(mm) / 0.8 + "%");
      b.addEventListener("keydown", e => {
        if (e.altKey || e.ctrlKey || e.metaKey) return;
        const positions = { ArrowLeft: n - 1, ArrowRight: n + 1, Home: -limit, End: limit };
        if (!Object.hasOwn(positions, e.key)) return;
        e.preventDefault(); e.stopPropagation();
        const j = Math.max(-limit, Math.min(limit, positions[e.key])) + limit;
        activate(j); peaks[j].focus();
      });
      peaks.push(b);
    }
    activate(limit); draw();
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
    let current, pair;
    const pick = i => {
      const samples = apply(c, items[i], book.rows[i]?.samples);
      current = { i, samples };
      return { cells: snapshot(c, spec), samples, note: "" };
    };
    const comparing = kind === "compare";
    function reading(parent, a, b, headings) {
      const table = el("table", "explore-table", parent), head = el("tr", null, el("thead", null, table));
      const titles = headings || (a ? ["前回", "今回"] : ["今回"]);
      for (const label of ["観察する量", ...titles]) say("th", null, head, label).scope = "col";
      const tbody = el("tbody", null, table);
      // 舊筆記可能少了後來新增的觀察量，或在另一個語系寫入。找不到同名欄位就不判定變化。
      const rest = a ? a.slice() : [], same = [];
      let different = 0;
      function line(label, before, value) {
        const tr = el("tr", null, tbody);
        say("th", null, tr, label).scope = "row";
        if (a) say("td", null, tr, before ?? "—");
        const comparable = before != null && value != null;
        const changed = comparable && before !== value;
        if (changed) different++;
        else if (comparable) same.push(tr);
        say("td", changed ? "is-changed" : null, tr, value ?? "—");
      }
      b.forEach(([label, value]) => {
        const index = rest.findIndex(cell => cell[0] === label);
        line(label, index < 0 ? null : rest.splice(index, 1)[0][1], value);
      });
      if (headings) for (const [label, value] of rest) line(label, value, null);
      PL.subscripts?.(table);
      return { same, different };
    }

    // 回看用自己的選取位置。book.at、未記錄的試選、挑戰選項與提示全部留在原處。
    function notes(panel, task, track, tag) {
      const count = book.rows.length;
      if (!count) return;
      const two = count > 1;
      // Compare the student's own records. Never insert a teacher example
      // in place of a measurement the student has not made yet.
      const focus = count===total && PL.teacherPairs?.[c.id];
      const recommended = focus && [focus[0]-1,focus[1]-1];
      if (pair?.count !== count) pair = { count, indices: recommended ? recommended.slice() : two ? [0, count - 1] : [0] };
      const ids = pair.indices;
      const details = el("details", "explore-notes explore-nav");
      panel.insertBefore(details, task);
      const summary = el("summary", null, details);
      say("span", null, summary, "探究ノート" + " · " + count + " / " + total);
      const action = say("span", "explore-summary-action", summary, two ? "測定値を比較" : "測定値を見る");
      const body = el("div", "explore-evidence", details);
      const lead = focus && el("div","explore-focus",body);
      const question = focus && say("p", null, lead, focus[2]);
      const suggest = focus && btn(lead,"explore-nav","おすすめの 2 件に戻す",()=>{
        ids.splice(0,2,...recommended);
        onlyChanges = false;
        refresh();
        if (replay >= 0) show(slots[replay].button.disabled ? -1 : replay);
        slots[0].select.focus({preventScroll:true});
      });
      const controls = el("div", "explore-pair", body);
      const slots = [], model = ["A", "B"];
      const title = tag.textContent, back = book.at === total ? "挑戦に戻る" : "この手順に戻る";
      const prompt = panel.querySelector(".path-title"), original = prompt.textContent;
      let replay = -1, onlyChanges = false;
      const label = i => (i + 1) + " · " + items[i].label;
      // 手機的置頂儀器會遮掉近半個畫面。展開時讓選單緊接儀器，收合再回原題。
      function bring(target) {
        const visual = c.root.querySelector(".sim-visual-panel"), style = visual && getComputedStyle(visual);
        if (details.open && style?.position === "sticky") {
          const top = parseFloat(style.top) + visual.offsetHeight + 8;
          window.scrollBy({ top: summary.getBoundingClientRect().top - top, behavior: "instant" });
        } else ui.turn();
        target.focus({ preventScroll: true });
      }
      function show(side) {
        const i = ids[side];
        replay = side;
        // 重現時沿用當時的樣本。離開回看時，連尚未寫入筆記的抽樣也必須還原。
        if (side >= 0) apply(c, items[i], book.rows[i].samples);
        else if (current) apply(c, items[current.i], current.samples);
        slots.forEach((s, k) => s.button.setAttribute("aria-pressed", String(k === side)));
        Array.from(track.children).forEach((b, j) => {
          if (j === (side < 0 ? book.at : i)) b.setAttribute("aria-current", "step");
          else b.removeAttribute("aria-current");
        });
        tag.textContent = side < 0 ? title : "モデルの再現" + " · " + model[side] + " · " + label(i);
        if (book.at !== total) prompt.textContent = side < 0 ? original : questions[i + 1];
        task.hidden = side >= 0 || (two && details.open);
      }
      ids.forEach((_, side) => {
        const group = el("div", "explore-slot", controls);
        const field = el("label", "explore-field", group);
        say("b", null, field, model[side]);
        const name = el("span", null, field);
        let select;
        if (two) {
          select = el("select", "explore-select", field);
          select.setAttribute("aria-label", "観察記録を選択" + " " + model[side]);
          book.rows.forEach((row, i) => { say("option", null, select, label(i)).value = String(i); });
          select.addEventListener("change", () => {
            const i = Number(select.value), other = 1 - side;
            if (i === ids[other]) ids[other] = ids[side];
            ids[side] = i;
            refresh();
            if (replay >= 0) show(slots[replay].button.disabled ? -1 : replay);
          });
        }
        const button = btn(group, "explore-replay", "モデルを見る" + " " + model[side], () => {
          show(side);
          bring(button);
        });
        button.setAttribute("aria-pressed", "false");
        slots.push({ name, select, button });
      });
      const status = el("div", "explore-differences", body);
      const result = el("span", null, status); result.setAttribute("role", "status");
      const filter = el("label", "explore-filter", status);
      const check = el("input", null, filter); check.type = "checkbox";
      say("span", null, filter, "違いだけ表示");
      const data = el("div", "explore-evidence-data", body);
      let same = [];
      function refresh() {
        data.replaceChildren();
        if (focus) {
          suggest.hidden = recommended.every(i=>ids.includes(i));
          question.hidden = !suggest.hidden;
        }
        const rows = ids.map(i => book.rows[i]);
        slots.forEach(({ name, select, button }, side) => {
          name.textContent = label(ids[side]);
          if (select) select.value = String(ids[side]);
          button.setAttribute("aria-label", "モデルを見る" + " " + model[side] + " · " + name.textContent);
          button.disabled = !!c.api?.sampleBatch && !rows[side].samples?.length;
        });
        if (slots.some(s => s.button.disabled)) say("div", "explore-sample-warning", data, "以前のノートには元の標本がないため、記録した測定値だけを表示します。");
        if (kind === "compare") PL.subscripts?.(say("div", "explore-variable", data, spec.title));
        if (kind === "scene") ids.forEach((i, k) => {
          const text = conditions(items[i]);
          if (text) PL.subscripts?.(say("div", "explore-setting", data, model[k] + " · " + text));
        });
        const headers = ids.map((i, k) => model[k] + " · " + (i + 1));
        const table = reading(data, two ? rows[0].cells : null, rows[two ? 1 : 0].cells, headers);
        same = table.same;
        status.hidden = !two;
        result.textContent = table.different + same.length ?
          "値が違う項目" + " · " + table.different + " / " + (table.different + same.length) : "共通の測定項目がありません";
        filter.hidden = !same.length || !table.different;
        check.checked = onlyChanges && !filter.hidden;
        same.forEach(tr => { tr.hidden = check.checked; });
        rows.forEach((row, k) => {
          if (!row.note) return;
          const block = el("div", "explore-memo", data);
          say("b", null, block, headers[k]);
          say("p", null, block, row.note);
        });
      }
      check.addEventListener("change", () => {
        onlyChanges = check.checked;
        same.forEach(tr => { tr.hidden = onlyChanges; });
      });
      btn(body, "explore-return", back, () => { details.open = false; });
      details.addEventListener("keydown", e => {
        if (e.key === "Escape" && details.open && !e.isComposing) {
          e.preventDefault(); details.open = false;
        }
      });
      details.addEventListener("toggle", () => {
        if (card.querySelector(".explore-notes") !== details) return;
        action.textContent = details.open ? back : two ? "測定値を比較" : "測定値を見る";
        if (details.open) refresh();
        else if (replay >= 0) show(-1);
        task.hidden = two && details.open;
        bring(summary);
      });
    }
    // 情境名稱有時正是答案。只列儀器設定，不列「穩定靜止」等整套預設的名稱。
    function settings(item) {
      let n = 0;
      const rows = [];
      c.states.forEach((state, k) => {
        let label, format;
        if (state.kind === "number") {
          const control = c.sliders[n++];
          if (!control || (control.named && c.id !== "em-spectrum")) return;
          label = control.label;
          format = v => PL.minus(PL.fmt(v, control.digits)) + PL.unitText(control.unit);
        } else if (state.labels) {
          if (state.multi || c.id === "conveyor-friction" || c.id === "wall-friction") return;
          label = state.mode || "";
          format = v => state.labels[state.options.indexOf(String(v))];
        } else {
          label = c.id === "double-slit" ? "経路の検出器" : c.id === "ohms" ? "ヒューズ" : state.mode;
          if (!label) return;
          format = v => String(v) === "1" ? "あり" : "なし";
        }
        const before = format(state.get()), after = format(item.values[k]);
        if (before && after) rows.push({ label, before, after });
      });
      return rows;
    }
    function conditions(item) {
      return settings(item).map(r => (r.label ? r.label + " " : "") + r.after).join(" · ");
    }
    function proposal(area, item) {
      const changes = settings(item).filter(r => r.before !== r.after);
      const plan = el("div", "explore-plan", area);
      let from, to;
      if (changes.length) {
        const table = el("table", "explore-settings", plan);
        const head = el("tr", null, el("thead", null, table));
        say("th", null, head, "条件").scope = "col";
        from = say("th", null, head, "いま"); from.scope = "col";
        to = say("th", null, head, "変更後"); to.scope = "col";
        const body = el("tbody", null, table);
        for (const { label, before, after } of changes) {
          const tr = el("tr", null, body);
          say("th", null, tr, label || "設定").scope = "row";
          say("td", null, tr, before);
          say("td", null, tr, after);
        }
        PL.subscripts?.(table);
      } else {
        say("p", "explore-same", plan, "いまの条件を使います");
        PL.subscripts?.(say("p", null, plan, conditions(item)));
      }
      return {
        action: changes.length ? "この条件に変更する" : "いまの条件で測る",
        applied() {
          const details = el("details", "explore-applied");
          const summary = say("summary", null, details, changes.length ? "変更した条件を確認" : "今回の測定条件");
          if (from) { from.textContent = "変更前"; to.textContent = "いま"; }
          area.insertBefore(details, plan);
          plan.remove();
          details.appendChild(plan);
          return summary;
        }
      };
    }
    function investigate(panel, i) {
      const item = items[i], row = book.rows[i];
      const area = el("div", "explore-conditions", panel);
      const target = comparing ? spec.title + " → " + item.label :
        kind === "scene" && !row ? "" : item.label;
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
      if (i && current?.i !== i - 1) pick(i - 1);
      const plan = kind === "scene" && proposal(area, item);
      const buttons = el("div", "explore-actions", area);
      const status = el("p", "explore-status", area); status.setAttribute("role", "status");
      const gauge = el("div", null, area);
      const preview = el("div", null, area);
      let trial;
      const record = btn(panel, "btn btn-primary explore-record", "測定値を記録", () => {
        if (!trial || book.rows.length !== i) return;
        book.rows.push(trial); go(i);
      });
      record.hidden = record.disabled = true;
      function choose(j, b) {
        if (buttons.hidden) return;
        for (const option of buttons.children) option.setAttribute("aria-pressed", String(option === b));
        const measured = pick(j);
        function show(row) {
          preview.replaceChildren();
          if (row) reading(preview, book.rows[i - 1]?.cells, row.cells);
          trial = j === i ? row : null;
          record.hidden = record.disabled = !trial;
        }
        if (plan) {
          buttons.hidden = true;
          const summary = plan.applied();
          ui.turn();
          summary.focus({ preventScroll: true });
        } else if (!comparing) b.classList.remove("btn", "btn-primary");
        const state = c.id === "double-slit" && c.canvases?.find(cv => typeof cv.state?.at === "function")?.state;
        if (state && state.dx >= 1.5 && state.dx <= 6) {
          fringeRuler(state, gauge, i === 0, cell => show(cell && { ...measured, cells: [...measured.cells, cell] }));
        } else {
          show(measured);
          status.textContent = !trial ? "次はこのステップで指定された条件を試そう。" :
            i ? "前回と比べて、どの値が変わった？" : "計器の目盛りを確かめてから記録しよう。";
        }
      }
      if (comparing) items.forEach((m, j) => {
        const b = btn(buttons, "explore-pick", m.label, () => choose(j, b));
      });
      else {
        const b = btn(buttons, "btn btn-primary explore-pick", kind === "time" ? "この時刻に移動" : plan.action, () => choose(i, b));
      }
    }

    function transfer(panel, help) {
      const [, answer, distractor, hint] = check;
      if (book.solved) {
        say("p", "explore-success", panel, "正解" + answer);
        say("p", "explore-note", panel, PL.teacherSummaries[c.id]);
        btn(panel, "btn btn-primary explore-exit", "練習へ進む", () => exit("use"));
        say("a", "path-link explore-exit", panel, "この実験のステージに挑戦").href = "duo/#" + encodeURIComponent(c.id);
        window.PhysicsWorkspace?.offer?.(panel,c.id);
        const restart = el("details", "explore-restart", panel);
        say("summary", null, restart, "もう一度探究する");
        btn(restart, "path-link explore-nav", "このノートを消してやり直す", () => { book = empty(); pair = current = null; go(0); });
        return;
      }
      const choices = el("div", "explore-check", panel);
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
      say("h3", "path-title", panel, i < total ? questions[i + 1] : check[0]);
      const help = i === total && !book.solved && el("p", "explore-status", panel);
      if (help) help.setAttribute("role", "status");
      const task = el("div", "explore-task", panel);
      if (i < total) investigate(task, i);
      else { pick(total - 1); transfer(task, help); }
      notes(panel, task, track, tag);
      const mission = say("a", "path-link path-mission", panel, "探究ミッション ↗");
      mission.href = "missions.html#" + c.id + "/studio"; mission.target = "_blank"; mission.rel = "noopener";
      window.PhysicsWorkspace?.bind(mission,c.id,{label:"立体実習 ↗"});
      btn(panel, "path-link explore-exit", "自由操作に戻る", () => exit("try"));
      if (user) ui.turn();
    }
    render(false);
  }
  PL.explore = { mount };
})();
