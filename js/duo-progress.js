/* 關卡存檔只收題目資料。實驗的驗算函式與畫面必須由當次的模型提供。 */
(function (root) {
  "use strict";
  const count = n => Number.isSafeInteger(n) && n >= 0;
  const string = s => typeof s === "string" && s.length <= 4000;
  const row = v => Array.isArray(v) && v.length > 0 && v.length <= 12 && v.every(string);
  const kinds = ["concept", "data", "calc", "scenario", "reason", "predict"];
  function question(q) {
    if (!q || !kinds.includes(q.kind) || !string(q.title) || !string(q.prompt)) return null;
    const item = { kind: q.kind, title: q.title, prompt: q.prompt };
    for (const k of ["note", "unit", "scenario", "formula", "explain", "hint"]) if (string(q[k])) item[k] = q[k];
    for (const k of ["retry", "canPeek", "fixedOrder"]) if (q[k] === true) item[k] = true;
    if (q.numeric === true) {
      if (!Number.isFinite(q.answer) || !(q.tolerance > 0 && q.tolerance < 1) || !Number.isFinite(q.tolerance)) return null;
      Object.assign(item, { numeric: true, answer: q.answer, tolerance: q.tolerance });
    } else {
      if (!row(q.options) || q.options.length < 2 || !count(q.correct) || q.correct >= q.options.length) return null;
      Object.assign(item, { options: q.options, correct: q.correct });
    }
    if (q.table) {
      const { head, rows, ask } = q.table;
      if (!row(head) || !Array.isArray(rows) || rows.length > 40 || !rows.every(r => row(r) && r.length === head.length)) return null;
      item.table = { head, rows, ask: count(ask) ? ask : -1 };
    }
    return item;
  }

  // 同一段題幹可能配不同表格或數值。洗牌後答案位置改變，題目的身分不變。
  function identity(id, item) {
    return JSON.stringify([id, item.prompt, item.table?.rows, item.numeric ? item.answer : item.options[item.correct]]);
  }
  function parse(value) {
    const s = String(value).normalize("NFKC").trim().replace(/−/g, "-");
    if (!/^[+-]?(?:(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(s)) return null;
    const n = Number(s.replace(/,/g, ""));
    return Number.isFinite(n) ? n : null;
  }
  function within(value, answer, tolerance) {
    // 例如 20.6 − 20 的浮點結果略大於 0.6。只補運算精度，不擴大極小量的門檻。
    return Number.isFinite(value) && Math.abs(value - answer) <= Math.abs(answer) * (tolerance + Number.EPSILON * 4);
  }
  function read(raw) {
    if (!raw || !string(raw.token) || !raw.token || !count(raw.at) || !Array.isArray(raw.queue) ||
        raw.queue.length > 24 || !["answer", "result"].includes(raw.phase) ||
        !["answered","total","mistakes","combo","firstSeen","firstRight"].every(k => count(raw[k])) ||
        raw.firstRight > raw.firstSeen || raw.firstSeen > raw.answered || raw.mistakes > raw.answered ||
        raw.answered + raw.queue.length !== raw.total || !raw.total) return null;
    const queue = raw.queue.map(q => q?.kind === "lab" ? { kind: "lab" } : question(q));
    if (queue.some(q => !q)) return null;
    const first = queue[0], selected = raw.selected;
    if (raw.phase === "answer" && !first) return null;
    let result = null;
    if (raw.phase === "result") {
      const r = raw.result;
      if (!r || !["good", "bad", "info"].includes(r.mode) || !string(r.title) || !string(r.text) || !string(r.prompt)) return null;
      result = { mode: r.mode, title: r.title, text: r.text, prompt: r.prompt };
    }
    // 只存目前情境題試過的控制值。起點和讀數一律由這次載入的模型重建。
    const values = raw.attempt;
    const attempt = raw.phase === "answer" && first?.kind === "scenario" && first.canPeek &&
      Array.isArray(values) && values.length > 0 && values.length <= 64 &&
      values.every(v => Number.isFinite(v) || (typeof v === "string" && v.length <= 256)) ? values.slice() : null;
    return { token: raw.token, at: raw.at, phase: raw.phase, queue, result, answered: raw.answered, total: raw.total,
      ...(attempt ? { attempt } : {}),
      mistakes: raw.mistakes, combo: raw.combo, firstSeen: raw.firstSeen, firstRight: raw.firstRight,
      predictionPick: count(raw.predictionPick) && raw.predictionPick < 8 ? raw.predictionPick : null,
      selected: first?.numeric ? string(selected) ? selected : null : count(selected) && selected < first?.options?.length ? selected : null };
  }
  function snapshot(L, at) {
    const queue = L.phase === "answer" ? [L.current, ...L.queue] : L.queue;
    return read({ ...L, queue, at, result: L.feedback });
  }
  const api = { parse, within, question, identity, read, snapshot };
  if (root) root.DuoProgress = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : null);
