/* Rebuild readings and verify a saved solution from the instrument settings.
   A previous test stores dial indices only, never a result or a verdict. */
(function (root) {
  "use strict";
  const cases = new Map();
  const kinds = ["B", "D", "P", "E", "T", "S", "R"];
  const applicationKind = m => !!m && kinds.includes(m.kind);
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
  function archive(id,title,xs,compute) {
    const m=cases.get(id);
    if(!m || m.archive) throw Error(id);
    m.archive={...m,title,xs:opts(xs),compute};
  }
  const storeKey=(m,free)=>"probe-v"+(m.archive?2:1)+(free?"-try-":"-run-")+m.id;
  // Calibration samples and a new, unmeasured situation use the same law.
  // Axes have independent ranges. Two equal slider indices are legitimate.
  function transfer(id, n, build) {
    const m=cases.get(id);
    if (m?.kind!=="S" || m.scenarios || !Number.isInteger(n) || n<2) throw Error(id);
    m.scenarios=Array.from({length:n},(_,i)=>{
      const spec=build(i);
      return {...spec,axes:spec.axes.map(a=>({...a,start:a.start??0,steps:opts(a.choices)}))};
    });
  }
  const accepts = (spec,settings) => Array.isArray(settings) && settings.length===spec.axes.length &&
    spec.axes.every((a,i)=>has(a.steps,settings[i]));
  const inputs = (spec,settings) => spec.axes.map((a,i)=>a.steps[settings[i]].n);
  function testPlan(spec,settings) {
    if (!accepts(spec,settings)) return null;
    const [ok,note]=spec.judge(inputs(spec,settings));
    return {ok,note};
  }
  function format(n) {
    if (!Number.isFinite(n)) throw Error("Invalid reading");
    return String(Number(n.toPrecision(4)));
  }
  const has = (list, i) => Number.isInteger(i) && i >= 0 && i < list.length;
  const variants = m => m.kind === "B" ? m.zs.length : m.kind === "R" ? m.rule.length : m.scenarios?.length ?? 1;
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
    const s={ v, cursor: 0, rows: [], pick: [], done: false };
    if (m.scenarios) s.settings=m.scenarios[v].axes.map(a=>a.start);
    return s;
  }
  function record(s, k) {
    if (s.done || s.certified || s.rows.includes(k)) return false;
    s.rows.push(k);
    return true;
  }
  function matches(m, s, candidate) {
    return s.rows.every(k => read(m, s.v, k).values[0] === read(m, candidate, k).values[0]);
  }
  // Compare what students can actually read off the meters, at the displayed
  // precision. A blind sample never becomes a labelled variable. A free-mode
  // preview may be compared, but only a recorded setting can be pinned.
  function compare(m,s,cursor,free=false) {
    if(!s.rows.includes(s.reference))return null;
    const base=read(m,s.v,s.reference),now=read(m,s.v,cursor),changes=[];
    if(base.i!==now.i)changes.push(m.x);
    if(two(m)&&base.j!==now.j)changes.push(m.z);
    const differences=free||s.rows.includes(cursor)?now.values.map((v,i)=>format(+v-Number(base.values[i]))):null;
    const {k,i,values}=base;
    return {base:{k,i,j:two(m)?base.j:0,values},changes,differences};
  }
  // This is the complete rubric for the original reading challenge. A
  // versioned application also needs evidence from the second instrument.
  function grade(m,s) {
    const first=calibration(m,s);
    if(first!=="won"||s.round===undefined)return first;
    return root.ProbeLab.consequence?.grade(m,s) || "apply";
  }
  function calibration(m, s) {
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
    if (m.scenarios) {
      if (rows.length<2) return "few";
      // The tactile application uses the measured range directly. Older
      // numerical predictions still use their original grading rubric.
      if(s.round!==undefined)return new Set(rows).size>=2?"won":"few";
      return testPlan(m.scenarios[v],s.settings)?.ok ? "won" : "revise";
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
    if(s.rows.includes(raw.reference))s.reference=raw.reference;
    if (m.scenarios) {
      const spec=m.scenarios[s.v];
      if (accepts(spec,raw.settings)) s.settings=raw.settings.slice();
      if (s.rows.length>=2 && accepts(spec,raw.last) && (raw.round!==undefined||!testPlan(spec,raw.last).ok))
        s.last=raw.last.slice();
      // Keep the student's completed ranking as a separate piece of evidence.
      // It cannot earn credit for the new physical prediction.
      const order=clean(raw.order ?? (raw.done && !raw.settings ? raw.pick : []),k=>s.rows.includes(k));
      if (order.length===count(m) && order.every((k,i)=>!i ||
        read(m,s.v,k).ys[0]>read(m,s.v,order[i-1]).ys[0])) s.order=order;
    } else s.pick = m.kind === "B" ? clean(raw.pick, i => has(m.zs, i)).slice(0,1)
      : clean(raw.pick, k => s.rows.includes(k)).slice(0, 2);
    if(raw.round!==undefined||raw.certified!==undefined){
      root.ProbeLab.consequence?.restore(m,s,raw);
      return s;
    }
    s.done = raw.done === true && grade(m,s) === "won";
    return s;
  }
  // A lesson may already have loaded the spatial viewer before opening a backup.
  Object.assign(root.ProbeLab ||= {}, { cases, kinds, register, two, variants, count, key, read, format, fresh, record, matches, grade, calibration, restore, compare, applicationKind,
    transfer, inputs, testPlan, archive, storeKey });
})(window);
