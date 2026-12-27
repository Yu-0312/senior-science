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
  const measurable = r => isNum(r.number) || (r.value === "—" && !!r.unit);
  PL.canRecord = context => (context.sliders || []).length > 0 && (context.readouts || []).some(measurable);

  function build(context) {
    const root = context.root;
    const sliders = context.sliders || [];
    const readouts = (context.readouts || []).filter(measurable);
    if (!sliders.length || !readouts.length || root.querySelector(":scope > .sim-record")) return;

    // 欄名會翻譯，中日文共用一個儲存鍵時，在另一種語言按「記一行」會蓋掉原來整張表。
    const oldKey = "pl-record-" + context.id;
    const key = oldKey + ":" + (document.documentElement.lang || "zh-Hant");
    const states = context.states || [], numbers = states.filter(s => s.kind === "number");
    const modes = states.filter(s => s.mode), choices = states.filter(s => s.kind === "text" && !s.mode);
    const word = (s, v) => (s.labels ? s.labels[s.options.indexOf(v)] : v === "1" ? "あり" : "なし");
    /* 選項（凸透鏡或凹透鏡）也記一欄，不然兩種混在一起就看不懂；同一個量已經有讀數的，不再重複記滑桿 */
    function columns(ss, rr) {
      return modes.map((s, i) => ({ label: s.mode, unit: "", cell: row => word(s, row.m[i]), param: true }))
        .concat(ss.map((s, i) => ({ label: s.label, unit: s.unit, cell: row => num(row.s[i], s.digits), raw: row => row.s[i], param: true })).filter(c => !rr.some(r => r.label === c.label)))
        .concat(rr.map((r, i) => {
          const raw = row => row.r[row.sig === sig ? i : oldReadouts.indexOf(r)];
          return { label: r.label, unit: r.unit, cell: row => num(raw(row), 3), raw };
        }));
    }
    const cols = columns(sliders, readouts);
    const sig = cols.map(c => c.label).join("|");
    // 舊版只存前三個參數與前三個讀數。缺的格子保持空白，套用時也不猜當時的值。
    const oldReadouts = readouts.filter(r => isNum(r.number)).slice(0, 3);
    const oldSig = columns(sliders.slice(0, 3), oldReadouts).map(c => c.label).join("|");
    function valid(row) {
      if (!row || !Array.isArray(row.s) || !Array.isArray(row.r)) return false;
      const matches = (a, b) => row.s.length === a && row.r.length === b;
      if (!(row.sig === sig && matches(sliders.length, readouts.length)) &&
          !(row.sig === oldSig && matches(Math.min(3, sliders.length), oldReadouts.length))) return false;
      if (modes.length && (!Array.isArray(row.m) || !modes.every((s, i) => s.options.includes(row.m[i])))) return false;
      return row.s.every(isNum) && row.r.every(v => v === null || isNum(v));
    }
    let migrating = false, unsaved = false;
    function readRows() {
      const saved = load(key);
      const data = (saved || load(oldKey) || []).filter(valid).slice(-MAX_ROWS);
      migrating = !saved && data.length > 0;
      return data;
    }
    let rows = readRows();

    const panel = el("section", "sim-record");
    panel.setAttribute("aria-label", "実験の記録表");
    const head = el("div", "sim-record-head", panel);
    const title = el("span", "sim-panel-title", head); title.textContent = "実験の記録";
    const count = el("span", "sim-panel-hint", head);
    count.setAttribute("role", "status");
    const acts = el("div", "sim-record-actions", panel);
    const btn = (text, cls, fn, title) => { const b = el("button", "sim-record-btn" + (cls ? " " + cls : ""), acts); b.type = "button"; b.textContent = text; if (title) b.title = title; b.addEventListener("click", fn); return b; };
    btn("1 行記録", "primary", add, "いまのパラメータと測定値を 1 行に保存します");
    const undoBtn = btn("最後の行を消す", "", () => { rows.pop(); commit(); });
    const clearBtn = btn("消す", "", () => { rows = []; commit(); });
    const csvBtn = btn("CSV", "", download, "CSV でダウンロードして、表計算ソフトでグラフを作れます");
    const hint = el("p", "sim-record-hint", panel);
    const instructions = "パラメータを決めたら「1 行記録」を押し、条件を変えてまた記録します。表の行をクリックすると、スライダーがそのときの設定に戻ります。";
    const wrap = el("div", "sim-record-table", panel);
    const table = el("table", null, wrap);
    const thead = el("thead", null, table), tr = el("tr", null, thead);
    el("th", null, tr).textContent = "#";
    cols.forEach(c => {
      const th = el("th", c.param ? "is-param" : null, tr);
      th.textContent = c.label + (c.unit ? "（" + c.unit + "）" : "");
      th.scope = "col";
    });
    if (PL.subscripts) PL.subscripts(tr);
    const tbody = el("tbody", null, table);

    function add() {
      const row = { sig, m: modes.map(s => s.get()), s: sliders.map(s => s.read()), r: readouts.map(r => r.number) };
      if (choices.length) row.choices = choices.map(s => s.get());
      rows.push(row);
      if (rows.length > MAX_ROWS) rows.shift();
      commit();
      const last = tbody.lastElementChild;
      if (last && last.scrollIntoView) last.scrollIntoView({ block: "nearest" });
    }
    function apply(row) {
      // 走和拉滑桿相同的 input 事件。探測用的 slider.write 不冒泡，暫停時電表不會重畫。
      const values = new Map();
      modes.forEach((s, i) => values.set(s, row.m[i]));
      if (Array.isArray(row.choices)) choices.forEach((s, i) => values.set(s, row.choices[i]));
      numbers.forEach((s, i) => values.set(s, row.s[i]));
      PL._hooks.restoreStates(states, values);
    }
    function commit() {
      try {
        localStorage.setItem(key, JSON.stringify(rows));
        unsaved = false;
        if (migrating) { localStorage.removeItem(oldKey); migrating = false; }
      } catch (e) { unsaved = true; }
      render();
    }
    function render() {
      tbody.innerHTML = "";
      rows.forEach((row, i) => {
        const r = el("tr", null, tbody);
        r.tabIndex = 0;
        r.title = "クリックでスライダーをこの行の設定に戻す";
        el("td", "idx", r).textContent = String(i + 1);
        cols.forEach(c => { el("td", c.param ? "is-param" : null, r).textContent = c.cell(row); });
        r.addEventListener("click", () => apply(row));
        r.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); apply(row); } });
      });
      count.textContent = rows.length ? rows.length + " 行" : "未記録";
      wrap.hidden = !rows.length;
      hint.hidden = rows.length > 0 && !unsaved;
      hint.textContent = unsaved ? (rows.length ? "ブラウザーに変更を保存できません。ページを離れる前に CSV をダウンロードしてください。" : "ブラウザーに変更を保存できません。") : instructions;
      undoBtn.disabled = clearBtn.disabled = csvBtn.disabled = !rows.length;
    }
    function download() {
      const q = v => '"' + String(v).replace(/"/g, '""') + '"';
      const lines = [["#"].concat(cols.map(c => c.label + (c.unit ? " (" + c.unit + ")" : ""))).map(q).join(",")];
      rows.forEach((row, i) => lines.push([i + 1].concat(cols.map(c => (c.raw || c.cell)(row))).map(v => q(v == null ? "" : v)).join(",")));
      const blob = new Blob(["﻿" + lines.join("\n")], { type: "text/csv;charset=utf-8" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob); a.download = "physics-lab-" + context.id + "-records.csv";
      document.body.appendChild(a); a.click();
      setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
    }
    render();
    // 同一個實驗開了兩個分頁，切回先前的分頁時也要看得到剛記的列。
    if (context.signal) window.addEventListener("storage", e => {
      if (unsaved || (e.key !== null && e.key !== key && e.key !== oldKey)) return;
      rows = readRows();
      render();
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
