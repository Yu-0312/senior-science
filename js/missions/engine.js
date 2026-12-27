/* Evidence model shared by the seven kinds of instrument. A saved observation stores dial
   indices only. Rebuild readings and verify any saved solution against the current model. */
(function (root) {
  "use strict";
  const cases = new Map();
  const kinds = ["B", "D", "P", "E", "T", "S", "R"];
  const two = m => m.kind === "D" || m.kind === "R";
  const opts = a => a.map(item => Array.isArray(item) ? { n: item[0], text: item[1] } : { n: item, text: String(item) });
  function define(kind, id, title, story, goal, ...spec) {
    const why = spec.pop(), hint = spec.pop(), [x, xs] = spec;
    const m = { kind, id, title, story, goal, hint, why, x, xs: opts(xs) };
    const dual = two(m) || kind === "B", j = dual ? 4 : 2;
    if (dual) { m.z = spec[2]; m.zs = opts(spec[3]); }
    m.y = kind === "D" ? spec[j] : [spec[j]];
    m.compute = spec[j + 1];
    m.rule = spec[j + 2];
    if (cases.has(id)) throw Error(id);
    cases.set(id, m);
  }
  const register = Object.fromEntries(kinds.map(k => [k, (...args) => define(k, ...args)]));
  function format(n) {
    if (!Number.isFinite(n)) throw Error("Invalid reading");
    return String(Number(n.toPrecision(4)));
  }
  const has = (list, i) => Number.isInteger(i) && i >= 0 && i < list.length;
  const variants = m => m.kind === "B" ? m.zs.length : m.kind === "R" ? m.rule.length : 1;
  const count = m => m.xs.length * (two(m) ? m.zs.length : 1);
  const key = (m, i, j) => i + (two(m) ? j * m.xs.length : 0);
  function read(m, v, k) {
    if (!Number.isInteger(k) || k < 0 || k >= count(m)) throw RangeError(m.id);
    const i = k % m.xs.length, j = m.kind === "B" ? v : Math.floor(k / m.xs.length);
    const x = m.xs[i].n, z = m.zs?.[j].n;
    const out = m.compute(x, z);
    const ys = Array.isArray(out) ? out : [out];
    return { k, i, j, x, z, ys, values: ys.map(format) };
  }
  function fresh(m, v = Math.floor(Math.random() * variants(m))) {
    return { v, cursor: 0, rows: [], pick: [], done: false };
  }
  function record(s, k) {
    if (s.done || s.rows.includes(k)) return false;
    s.rows.push(k);
    return true;
  }
  function matches(m, s, candidate) {
    return s.rows.every(k => read(m, s.v, k).values[0] === read(m, candidate, k).values[0]);
  }
  function grade(m, s) {
    const { rows, pick, cursor, v } = s;
    const chosen = pick.map(k => rows.includes(k));
    if (!rows.length) return "empty";
    if (m.kind === "B") {
      if (rows.length < 2) return "few";
      if (pick.length !== 1 || !has(m.zs, pick[0])) return "guess";
      if (!matches(m, s, pick[0])) return "excluded";
      if (m.zs.some((_, i) => i !== pick[0] && matches(m, s, i))) return "ambiguous";
      return "won";
    }
    if (m.kind === "S") {
      if (rows.length !== m.xs.length) return "measureAll";
      if (pick.length !== rows.length || !chosen.every(Boolean)) return "sequence";
      const sorted = pick.map(k => read(m, v, k).ys[0]);
      return sorted.every((n, i) => !i || n > sorted[i - 1]) ? "won" : "inversion";
    }
    if (m.kind === "T" || m.kind === "P") {
      if (pick.length !== 2 || pick[0] === pick[1] || !chosen.every(Boolean)) return "pair";
      const [a,b] = pick.map(k => read(m, v, k)), p = a.ys[0], q = b.ys[0];
      if (m.kind === "T") {
        if (!!m.rule(p) === !!m.rule(q)) return "side";
        return Math.abs(a.i - b.i) === 1 ? "won" : "between";
      }
      return m.rule(a.x,b.x,p,q) || m.rule(b.x,a.x,q,p) ? "won" : "other";
    }
    if (!rows.includes(cursor)) return "unseen";
    const now = read(m, v, cursor), y = now.ys[0];
    if (m.kind === "E") {
      if (!cursor || cursor === m.xs.length-1) return "edge";
      if (!rows.includes(cursor-1) || !rows.includes(cursor+1)) return "adjacent";
      const ok = m.xs.every((_, i) => m.rule === "max" ? read(m,v,i).ys[0] <= y : read(m,v,i).ys[0] >= y);
      return ok ? "won" : "slope";
    }
    if (rows.length < 2) return "few";
    if (m.kind === "D") return m.rule(now.x, now.z, ...now.ys) ? "won" : "constraints";
    if (m.kind === "R") {
      return format(m.rule[v]) === now.values[0] ? "won" : y < m.rule[v] ? "low" : "high";
    }
    throw Error(m.id);
  }
  function restore(m, raw) {
    if (!raw || !Number.isInteger(raw.v) || raw.v < 0 || raw.v >= variants(m)) return fresh(m);
    const legal = k => Number.isInteger(k) && k >= 0 && k < count(m);
    const clean = (a, valid) => Array.isArray(a) ? [...new Set(a.slice(0, count(m)).filter(valid))] : [];
    const s = fresh(m, raw.v);
    s.cursor = legal(raw.cursor) ? raw.cursor : 0;
    s.rows = clean(raw.rows, legal);
    s.pick = m.kind === "B" ? clean(raw.pick, i => has(m.zs, i)).slice(0,1)
      : clean(raw.pick, k => s.rows.includes(k)).slice(0, m.kind === "S" ? count(m) : 2);
    s.done = raw.done === true && grade(m,s) === "won";
    return s;
  }
  root.ProbeLab = { cases, kinds, register, two, variants, count, key, read, format, fresh, record, matches, grade, restore };
})(window);
