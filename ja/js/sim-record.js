/*
 * sim-record.js — 實驗記錄表
 *
 * 做實驗的基本動作是「改一個條件、記一行數據、再改、再記」，最後從表格裡找規律。
 * 原本只有「匯出讀數」一次存一個瞬間，學生得自己抄在紙上。這裡在讀數下方加一張表：
 *   記一行   把目前的滑桿值與數值讀數存成一列
 *   套用     點某一列，滑桿回到當時的設定（等於「保存參數」）
 *   清空／下載 CSV
 * 紀錄存在學生自己的瀏覽器（localStorage，每個實驗一份），換頁回來還在。
 * 教師演示版與演示模式不顯示（CSS 已把非實驗台區塊收起），不改動那兩種版面。
 */
(function () {
  "use strict";
  const PL = window.PhysicsLab;
  if (!PL || !PL._hooks) return;
  const el = PL.el;
  const MAX_ROWS = 60;

  const load = key => { try { const v = JSON.parse(localStorage.getItem(key)); return Array.isArray(v) ? v : null; } catch (e) { return null; } };
  /*
   * 讀數算不出來時 number 是 null（畫面顯示「—」）。isFinite(null) 會是 true（null 轉成 0），
   * 以前因此把 null 交給 fmt 而整頁報錯；一律先確認是數字。
   */
  const isNum = v => typeof v === "number" && isFinite(v);
  const num = (v, d) => (isNum(v) ? PL.fmt(v, d) : "—");
  // 碰撞後的散射角、做完計數才有的標準差等，進場時還沒有數字，也要先留欄位。
  const measurable = r => isNum(r.number) || r.allowMissing || (r.value === "—" && !!r.unit);
  PL.canRecord = context => (context.sliders || []).length > 0 && (context.readouts || []).some(measurable);

  function build(context) {
    const root = context.root;
    // 單擺作圖和記錄表共用一組原始數據。嵌入的分鏡、教師演示及挑戰
    // 不提供此介面，連讀取瀏覽器裡的個人數據也跳過。
    const log = context.pendulumLog;
    if (context.id === "pendulum-measure-g" && !log) return;
    const editable = () => !log || log.allowed();
    const sliders = context.sliders || [];
    const readouts = (context.readouts || []).filter(measurable);
    if (!sliders.length || !readouts.length || root.querySelector(":scope > .sim-record")) return;

    // 欄名會翻譯，中日文共用一個儲存鍵時，在另一種語言按「記一行」會蓋掉原來整張表。
    const oldKey = "pl-record-" + context.id;
    const key = oldKey + ":" + (document.documentElement.lang || "zh-Hant");
    const states = context.states || [], numbers = states.filter(s => s.kind === "number");
    const modes = states.filter(s => s.mode), choices = states.filter(s => s.kind === "text" && !s.mode);
    const word = (s, v) => (s.labels ? s.labels[s.options.indexOf(v)] : v === "1" ? "あり" : "なし");
    // Names shown in the table and CSV can clarify an unchanged measurement.
    // Keep the original storage names only for these exact quantities.
    function recordName(r) {
      switch (context.id) {
        case "solar-cell":
          if (r===sliders[0] && r.unit==="W/m²") return "照度";
          break;
        case "newton3":
          if (r.label === "左の台車 |a₁|") return "左の台車 a₁";
          if (r.label === "右の台車 |a₂|") return "右の台車 a₂";
          break;
        case "force-time-profile":
          if (r.label === "0.5 kg の台車の衝突前後の |Δv|") return "0.5 kg のボールの速度の変化";
          break;
        case "friction-thermal":
          if (r.label === "停止までの発熱量 Q") return "変わった熱量 Q";
          break;
        case "electrostatic-induction":
          if (r.label === "平衡時の箔の開き角") return "箔の開く角";
          break;
        case "reaction-time":
          // The Japanese chart now uses the shorter term for reaction distance.
          if (r === readouts[0] && r.unit === "m") return "反応するまでに進む距離";
      }
      return r.label;
    }
    const signature = list => list.map(c => c.recordName || c.label).join("|");
    /* 選項（凸透鏡或凹透鏡）也記一欄，不然兩種混在一起就看不懂；同一個量已經有讀數的，不再重複記滑桿 */
    function columns(ss, rr) {
      return modes.map((s, i) => {
        const raw = row => {
          const value = modeValue(row,i);
          return value == null ? null : word(s, value);
        };
        return { label: s.mode, unit: "", cell: row => raw(row) ?? "—", raw, param: true };
      })
        .concat(ss.map((s, i) => ({ label: s.label, recordName: recordName(s), unit: s.unit, cell: row => num(row.s[i], s.digits), raw: row => row.s[i], param: true })).filter(c => !rr.some(r => r.label === c.label)))
        .concat(rr.map((r, i) => {
          const raw = row => row.r[row.sig === oldSig && row.sig !== sig ? oldReadouts.indexOf(r) : i];
          // 水火箭 0.9996 與 1.0004 分別在起飛門檻兩側，三位小數都會顯示成 1。
          const digits = context.id === "water-rocket" && r === readouts[1] ? 4 : 3;
          return { label: r.label, recordName: recordName(r), unit: r.unit, cell: row => num(raw(row), digits), raw };
        }));
    }
    const cols = columns(sliders, readouts);
    const sig = signature(cols);
    // 舊版只存前三個參數與前三個讀數。缺的格子保持空白，套用時也不猜當時的值。
    const oldReadouts = readouts.filter(r => r.allowMissing || isNum(r.number)).slice(0, 3);
    const oldSig = signature(columns(sliders.slice(0, 3), oldReadouts));
    // The tube used to store the selected metal as an ordinary choice.
    // Decode those rows in place, keeping the original record intact on
    // edit and export. Never recompute an unmeasured current or energy.
    const tubeRows = new Map();
    if (context.id === "photoelectric" && modes.length === 1) {
      for (const count of [3, 4, 6]) {
        tubeRows.set(signature(columns(sliders,readouts.slice(0,count)).slice(1)), count);
      }
    }
    function modeValue(row, i) {
      if (!tubeRows.has(row.sig)) return row.m?.[i];
      const metal = modes[i];
      const choice = Array.isArray(row.choices) && row.choices[0];
      const known = isNum(row.r[3]) ? String(row.r[3]) : choice;
      return metal.options.includes(known) ? known : null;
    }
    function valid(row) {
      if (!row || !Array.isArray(row.s) || !Array.isArray(row.r)) return false;
      const matches = (a, b) => row.s.length === a && row.r.length === b;
      const tube = tubeRows.get(row.sig);
      if (!(row.sig === sig && matches(sliders.length, readouts.length)) &&
          !(tube && matches(sliders.length, tube)) &&
          !(row.sig === oldSig && matches(Math.min(3, sliders.length), oldReadouts.length))) return false;
      if (!tube && modes.length && (!Array.isArray(row.m) || !modes.every((s, i) => s.options.includes(row.m[i])))) return false;
      return row.s.every(isNum) && row.r.every(v => v === null || isNum(v)) && (!log || log.valid(row));
    }
    let migrating = false, unsaved = false;
    function readRows() {
      const saved = load(key);
      const data = (saved || load(oldKey) || []).filter(valid).slice(-MAX_ROWS);
      migrating = !saved && data.length > 0;
      return data;
    }
    let rows = [], cleared = null;

    // 只換顯示順序，保留 sig 和 s、r、m 的原始順序，舊版的完整紀錄和前三欄都可接續。
    // 手機最先看到作圖需要的 L、T 和 T²。平方與總秒數從未取整的原始 T 換算。
    const numberColumn = (label, unit, raw, digits, param) =>
      ({ label, unit, raw, param, cell: sample => num(raw(sample), digits) });
    const visible = log ? [
      numberColumn("L", "m", sample => sample.s[0], 2, true),
      numberColumn("T", "s", sample => sample.r[0], 3),
      numberColumn("T²", "s²", sample => sample.r[0] ** 2, 3),
      numberColumn("n", "", sample => sample.s[1], 0, true),
      numberColumn("合計時間", "s", sample => sample.s[1] * sample.r[0], 2),
      { label: "計時誤差", cell: sample => word(modes[0], sample.m[0]) },
      { label: "作図", cell: sample => log.used(sample) ? "採用" : "旧データ" }
    ] : cols;
    const exported = log ? visible.concat([
      numberColumn("記録時の傾き", "s²/m", sample => sample.r[1]),
      numberColumn("記録時の g", "m/s²", sample => sample.r[1] > 0 ? 4 * Math.PI ** 2 / sample.r[1] : null),
      numberColumn("記録時の相対誤差", "%", sample => sample.r[2])
    ]) : cols;

    const panel = el("section", "sim-record");
    panel.setAttribute("aria-label", "実験の記録表");
    const head = el("div", "sim-record-head", panel);
    const title = el("span", "sim-panel-title", head); title.textContent = "実験の記録";
    const count = el("span", "sim-panel-hint", head);
    count.setAttribute("role", "status");
    const acts = el("div", "sim-record-actions", panel);
    const btn = (text, cls, fn, title) => { const b = el("button", "sim-record-btn" + (cls ? " " + cls : ""), acts); b.type = "button"; b.textContent = text; if (title) b.title = title; b.addEventListener("click", fn); return b; };
    const addBtn = btn("1 行記録", "primary", () => add(false), "いまのパラメータと測定値を 1 行に保存します");
    const undoBtn = btn("最後の行を消す", "", () => { if (editable()) { rows.pop(); commit(); } });
    const clearBtn = btn("消す", "", () => {
      if (!editable()) return;
      if (log) cleared = rows;
      rows = []; commit();
    });
    const csvBtn = btn("CSV", "", download, "CSV でダウンロードして、表計算ソフトでグラフを作れます");
    const recover = log && btn("全消去を取り消す", "", () => {
      if (cleared && editable()) { rows = cleared; cleared = null; commit(); }
    });
    const back = log && btn("作図に戻る", "pendulum-return", () => log.returnToPlot());
    const result = log && el("p", "pendulum-result", panel);
    const hint = el("p", "sim-record-hint", panel);
    const instructions = "パラメータを決めたら「1 行記録」を押し、条件を変えてまた記録します。表の行をクリックすると、スライダーがそのときの設定に戻ります。";
    const wrap = el("div", "sim-record-table", panel);
    const table = el("table", null, wrap);
    const thead = el("thead", null, table), tr = el("tr", null, thead);
    el("th", null, tr).textContent = "#";
    visible.forEach(c => {
      const th = el("th", c.param ? "is-param" : null, tr);
      th.textContent = c.label + (c.unit ? "（" + c.unit + "）" : "");
      th.scope = "col";
    });
    if (PL.subscripts) PL.subscripts(tr);
    const tbody = el("tbody", null, table);

    function add(inline) {
      if (!editable() || (log && (PL.probing || context.applyingLink))) return;
      const row = { sig, m: modes.map(s => s.get()), s: sliders.map(s => s.read()), r: readouts.map(r => r.number) };
      if (log && (!valid(row) || log.same(row))) return;
      if (choices.length) row.choices = choices.map(s => s.get());
      cleared = null;
      rows.push(row);
      if (rows.length > MAX_ROWS) rows.shift();
      commit(row);
      const last = tbody.lastElementChild;
      if (!inline && last && last.scrollIntoView) last.scrollIntoView({ block: "nearest" });
    }
    function apply(row) {
      if (!editable()) return;
      // 走和拉滑桿相同的 input 事件。探測用的 slider.write 不冒泡，暫停時電表不會重畫。
      const values = new Map();
      modes.forEach((s, i) => {
        const value = modeValue(row,i);
        if (value != null) values.set(s, value);
      });
      if (Array.isArray(row.choices)) choices.forEach((s, i) => values.set(s, row.choices[i]));
      numbers.forEach((s, i) => values.set(s, row.s[i]));
      // 讀表是回看量測，不能把程式寫回的滑桿當成學生已親自比較過兩端。
      const previous = context.applyingLink;
      context.applyingLink = true;
      try { PL._hooks.restoreStates(states, values); }
      finally { context.applyingLink = previous; }
    }
    function commit(added) {
      if (log) {
        log.replace(rows, added);
        // 此列的斜率和誤差必須包括剛加入的那一點。
        if (added) added.r = readouts.map(r => r.number);
        if (log.temporary) return render();
      }
      try {
        localStorage.setItem(key, JSON.stringify(rows));
        unsaved = false;
        if (migrating) { localStorage.removeItem(oldKey); migrating = false; }
      } catch (e) { unsaved = true; }
      render();
    }
    function render() {
      tbody.innerHTML = "";
      if (log) {
        log.storage(unsaved);
        recover.hidden = !cleared;
        panel.classList.toggle("is-paused", !editable());
        result.hidden = !editable() || !rows.length;
        result.textContent = result.hidden ? "" : log.summary();
        if (!editable()) {
          count.textContent = "";
          back.textContent = log.covered() ? "測定と作図を始める" : "「操作」で作図する";
          return;
        }
        back.textContent = "作図に戻る";
      }
      rows.forEach((row, i) => {
        const r = el("tr", null, tbody);
        r.tabIndex = 0;
        r.title = "クリックでスライダーをこの行の設定に戻す";
        el("td", "idx", r).textContent = String(i + 1);
        if (log && !log.used(row)) r.classList.add("pendulum-replaced");
        visible.forEach((c, j) => {
          const td = el("td", c.param ? "is-param" : null, r);
          td.textContent = c.cell(row);
          if (log && j > 3) td.dataset.label = c.label;
        });
        r.addEventListener("click", () => apply(row));
        r.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); apply(row); } });
      });
      count.textContent = rows.length ? rows.length + " 行" : "未記録";
      wrap.hidden = !rows.length;
      hint.hidden = rows.length > 0 && !unsaved;
      hint.textContent = unsaved ? (rows.length ? "ブラウザーに変更を保存できません。ページを離れる前に CSV をダウンロードしてください。" : "ブラウザーに変更を保存できません。") : instructions;
      if (log && !unsaved) {
        hint.hidden = false;
        hint.textContent = (log.temporary ? "課題のデータはこのページを離れると消えます。CSV で保存できます。" : rows.length ? "記録はこのブラウザに保存されます。" : "") +
          "長さごとに最新の値を使って作図します。行を選ぶとそのときの設定に戻せます。" +
          (rows.length ? "T² は丸める前の T から計算します。" : "");
      }
      undoBtn.disabled = clearBtn.disabled = csvBtn.disabled = !rows.length;
    }
    function download() {
      if (!editable()) return;
      const q = v => '"' + String(v).replace(/"/g, '""') + '"';
      const lines = [["#"].concat(exported.map(c => c.label + (c.unit ? " (" + c.unit + ")" : ""))).map(q).join(",")];
      rows.forEach((row, i) => lines.push([i + 1].concat(exported.map(c => (c.raw || c.cell)(row))).map(v => q(v == null ? "" : v)).join(",")));
      const blob = new Blob(["﻿" + lines.join("\n")], { type: "text/csv;charset=utf-8" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob); a.download = "physics-lab-" + context.id + "-records.csv";
      document.body.appendChild(a); a.click();
      setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
    }
    function restore() {
      if (editable() && !log?.temporary && !unsaved) rows = readRows();
      if (log) log.replace(rows);
      render();
    }
    if (log) {
      panel.classList.add("pendulum-ledger");
      head.appendChild(back);
      title.textContent = "単振り子の測定記録";
      title.tabIndex = -1;
      addBtn.title = "計時の終了まで早送りし、今回の測定値を記録表とグラフに追加します";
      log.connect(() => add(true), () => {
        if (!editable()) return;
        if (root.classList.contains("is-path")) PL.path?.more(true);
        title.focus({ preventScroll: true });
        panel.scrollIntoView({ block: "center" });
      }, addBtn);
      // 預測、練習與自動導覽使用自己的儀器條件，不拿學生的斜率當成預設讀數。
      let active = editable();
      const observer = new MutationObserver(() => {
        if (active === editable()) return log.place();
        active = editable();
        restore();
      });
      observer.observe(root, { attributes: true, attributeFilter: ["data-step", "class"] });
      observer.observe(document.body, { attributes: true, attributeFilter: ["class"] });
      const veil = root.querySelector(".sim-charts.is-veiled");
      if (veil) observer.observe(veil, { attributes: true, attributeFilter: ["class"] });
      context.dispose(() => observer.disconnect());
    }
    restore();
    // 同一個實驗開了兩個分頁，切回先前的分頁時也要看得到剛記的列。
    if (context.signal) window.addEventListener("storage", e => {
      if (unsaved || log?.temporary || !editable() || (e.key !== null && e.key !== key && e.key !== oldKey)) return;
      cleared = null;
      restore();
    }, { signal: context.signal });

    // 排在結果圖後面（CSS 用 order 定位）：有了幾列數據，往上看一眼曲線就能對照
    root.appendChild(panel);
  }

  PL._hooks.onBuilt(context => {
    // 讀數在建置當下還是「—」，第一幀畫完才有數字；等一下再決定哪些欄位是數值
    let tries = 0;
    const attempt = () => {
      // root 還連著不代表還是同一個實驗；以這次建置的 signal 為準，過期就不再把記錄表塞進別人的畫面
      if (context.signal && context.signal.aborted) return;
      if (!context.root.isConnected && tries > 0) return;
      if (!(context.sliders || []).length) return;
      if (!PL.canRecord(context) && ++tries < 6) { setTimeout(attempt, 400); return; }
      try { build(context); } catch (e) { console.warn("実験の記録表の作成に失敗", e); }
    };
    setTimeout(attempt, 0);
  });
})();
