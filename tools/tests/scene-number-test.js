/*
 * scene-number-test.js — 圖上寫的數字、錶面指的數字，和讀數是同一個
 *
 * 2026-12 把 226 個實驗的滑桿拉到兩端、每個選項都按過，逐張看圖，找到的錯都是同一類：
 * 讀數是對的，圖畫的是另一回事。六個實驗的圓形電表不論量程都印 0、1、2；壓力錶除以 420、
 * 錶面卻印到 400；兩條路徑旁邊寫著「作功與路徑無關」，算出來一個 −1.10、一個 −2.66。
 * 對帳的 truth-test 只看讀數，看不到這些。這裡從畫布上把字和指針讀回來比。
 */
require("./harness.js");
const { reporter, allIds } = require("./_lib.js");
const PL = window.PhysicsLab, AP = PL.apparatus, R = reporter();
document.documentElement.getAttribute = () => "dark";
let LAST = null;
PL._hooks.onBuilt(c => { LAST = c; });

/* 主畫布上寫了哪些字。圖表不算：那裡的「b = 2 kg/m」是另外兩條對照線的名字 */
let texts = [], stage = null;
const make = document.createElement.bind(document);
document.createElement = tag => {
  const el = make(tag);
  if (tag !== "canvas" || !el.getContext) return el;
  const get = el.getContext.bind(el);
  el.getContext = kind => {
    const ctx = get(kind);
    if (ctx && !ctx.__read) {
      ctx.__read = true; const fill = ctx.fillText;
      ctx.fillText = function (s) { if (!stage || this === stage) texts.push(String(s)); return fill && fill.apply(this, arguments); };
    }
    return ctx;
  };
  return el;
};
/* 每一支指針：指到滿刻度的幾分之幾、錶面印的是多少 */
let needles = [];
const { meter, dial } = AP;
AP.meter = function (ctx, x, y, r, f, name, o) { needles.push({ kind: "meter", f, name, o: o || {} }); return meter.apply(this, arguments); };
AP.dial = function (ctx, x, y, r, f, o) { needles.push({ kind: "dial", f, name: (o || {}).unit, o: o || {} }); return dial.apply(this, arguments); };

function rng(seed) { let s = seed; return () => { s = (Math.imul(s, 1664525) + 1013904223) | 0; return (s >>> 8) / 16777216; }; }
const seedOf = t => { let h = 7; for (const c of t) h = (Math.imul(h, 31) + c.charCodeAt(0)) | 0; return h; };
const num = s => Number(String(s).replace(/−/g, "-")), SYM = "[A-Za-zα-ωΑ-ΩΔ][₀-₉ₐ-ₜ]*(?:_[A-Za-z0-9\\u4e00-\\u9fff]+)?";
/* 標籤裡的符號：「端電壓 V」是 V，「總電流 I₁ = I₂ + I₃」只算等號前面那個 */
const symbolOf = label => { const m = new RegExp("(?:^|[^A-Za-zα-ωΑ-ΩΔ])(" + SYM + ")$").exec(String(label).replace(/<[^>]+>/g, "").split(/[（(=]/)[0].trim()); return m && m[1]; };
const WRITTEN = new RegExp("^(?:[\\u4e00-\\u9fff（）\\s]*)(" + SYM + ")\\s*=\\s*([−-]?\\d+(?:\\.\\d+)?)\\s*([^\\s\\d，、；)）]*)$");
/* 圖上本來就有好幾個同名的量：氫原子的每一條能階、水面上方的空氣 */
const OTHER = { "bohr-hydrogen": /^n=/, "apparent-depth": /^空氣/ };

/* 每一張座標圖印了哪些刻度 */
const axes = []; let frameTexts = null, now = "";
{
  const text = PL.draw.text, graph = PL.graph;
  PL.draw.text = function (ctx, s, x, y, o) { if (frameTexts && o && o.axisTick === true) frameTexts.push([String(s), o.align]); return text.apply(this, arguments); };
  PL.graph = function (cv, box, dom) {
    const g = graph(cv, box, dom), frame = g.frame;
    g.frame = o => {
      frameTexts = []; const r = frame(o), L = frameTexts; frameTexts = null;
      if (!o || o.ticks !== false) ["center", "right"].forEach(k => axes.push({ id: now, name: (o && (k === "center" ? o.xlabel : o.ylabel)) || k, t: L.filter(q => q[1] === k).map(q => q[0]) }));
      return r;
    };
    return g;
  };
}

const S = { needles: 0, pegged: 0, written: 0, labels: new Set(), labs: new Set(), blank: [], off: [], differ: [] };
const paths = [];
let signedNeedles=0, forecasts=0;
// Before release the running readout is zero. Derive the displayed
// prediction independently from the initial conditions and physical limits.
function prediction(id,symbol,[a,b,v]){
  if(id==="recoil")return {V:-b*v/a,v}[symbol];
  if(id==="ballistic-pendulum"){
    const V=a*v/(a+b),g=9.8,L=2;
    const turn=V*V/(2*g),slack=(L+V*V/g)/3;
    return {V,h:Math.min(turn,slack,2*L)}[symbol];
  }
}
allIds(PL).forEach(id => {
  LAST = null; stage = null; now = id;
  const root = document.createElement("div"); root.dataset = { simId: id };
  const api = PL.get(id).build(root), c = LAST, sl = c.sliders, st = c.canvases.find(q => q.isStage), rnd = rng(seedOf(id));
  stage = st && st.ctx;
  const src = sl.map(s => ({ label: s.label, unit: s.unit || "", get: () => s.read() })).concat(c.readouts.map(r => ({ label: r.label, unit: r.unit || "", get: () => r.number })));
  const spots = [sl.map(q => q.read()), sl.map(q => q.min), sl.map(q => q.max)];
  for (let k = 0; k < 7; k++) spots.push(sl.map(q => q.min + (q.max - q.min) * rnd()));
  spots.forEach(vals => {
    sl.forEach((s, i) => { const step = Number(s.el && s.el.step) || 0; s.write(step ? Number((s.min + Math.round((vals[i] - s.min) / step) * step).toPrecision(10)) : vals[i]); });
    if (api.rerender) api.rerender();
    const tick = () => (c.loops || []).forEach(l => l && l.stepOnce && l.stepOnce(1 / 60));
    for (let i = 0; i < 20; i++) tick();                       // 有的指針會慢慢擺過去
    texts = []; needles = []; if (api.rerender) api.rerender(); if (!texts.length) tick();
    const at = "〔" + sl.map(s => s.label + "=" + PL.fmt(s.read(), 3)).join("、") + "〕";
    needles.forEach(n => {
      S.needles += 1;
      if (n.o.max == null) { if (!n.o.marks && !n.o.unit) S.blank.push(id + " 的 " + n.name); return; }
      const lo = n.o.min || 0, span = n.o.max - lo, v = lo + span * n.f, is = x => x != null && [1, 1000, 1e-3, 100, 0.01].some(k => Math.abs(x * k - v) <= span * 0.015);
      if (id==="mutual-induction"&&n.name==="V") {
        signedNeedles++;
        // The positive readout is |ε|. The plotted sawtooth changes
        // direction every half period, so check the needle's sign too.
        const sign=texts.includes("一次電流減小")?1:texts.includes("一次電流增大")?-1:0;
        const mag=sl[0].read()*sl[1].read();
        if(!sign||lo!==-16||n.o.max!==16||Math.abs(v-sign*mag)>1e-9||
           Math.abs(c.readouts[0].number-mag)>1e-9||st.state.dir!==sign)
          S.off.push(id+" signed gauge "+v+at);
        return;
      }
      if (src.some(x => is(x.get()))) return;
      if (n.f >= 1 && src.some(x => x.get() != null && x.unit === n.name && Math.abs(x.get()) >= n.o.max)) { S.pegged += 1; return; }        // 超過量程，指針打到底
      S.off.push(id + " 的 " + n.name + " 指 " + PL.fmt(v, 3) + at);
    });
    new Set(texts).forEach(t => {
      if (OTHER[id] && OTHER[id].test(t)) return;
      const m = WRITTEN.exec(t); if (!m) return;
      const same = src.filter(x => x.unit === m[3] && symbolOf(x.label) === m[1]); if (same.length !== 1) return;
      const y = same[0].get(), digits = (m[2].split(".")[1] || "").length; if (y == null || !isFinite(y)) return;
      S.written += 1; S.labels.add(id + m[1] + m[3]); S.labs.add(id);
      if(t.startsWith("預測 ")&&(id==="recoil"||id==="ballistic-pendulum")){
        const expected=prediction(id,m[1],sl.map(s=>s.read()));
        forecasts++;
        if(!Number.isFinite(expected)||y!==0||Math.abs(expected-num(m[2]))>0.51*Math.pow(10,-digits)+1e-9)
          S.differ.push(id+" "+t+" expected "+expected+" before release "+y+at);
        return;
      }
      if (Math.abs(Math.abs(y) - Math.abs(num(m[2]))) > 0.51 * Math.pow(10, -digits) + 1e-9) S.differ.push(id + " 圖上「" + t + "」，「" + same[0].label + "」是 " + PL.fmt(y, 4) + at);
    });
    if (id === "electric-potential") texts.forEach(t => { const m = /路徑①\s*W = (−?[\d.]+).*路徑②\s*W = (−?[\d.]+)/.exec(t); if (m) paths.push([num(m[1]), num(m[2]), at]); });
  });
  if (api.stop) api.stop();
});

R.section("指針指的數字");
R.ok(signedNeedles===10&&forecasts===40,"互感電表的正負方向與碰撞前的預測值都納入檢查",signedNeedles+" / "+forecasts);
R.ok(!S.blank.length, "每個圓形電表都有自己的刻度", S.blank.slice(0, 3).join("；"));
R.ok(S.needles > 250 && !S.off.length, S.needles + " 次指針，照錶面讀出來的和讀數一樣（其中 " + S.pegged + " 次超過量程、打到底）", [...new Set(S.off)].slice(0, 3).join("；"));

R.section("圖上寫的數字");
R.ok(S.labs.size >= 70 && !S.differ.length, S.labs.size + " 個實驗、" + S.labels.size + " 種標籤，共 " + S.written + " 次，和同一個符號的讀數或滑桿一樣", S.differ.slice(0, 3).join("；"));
{
  const bad = paths.filter(p => Math.abs(p[0] - p[1]) > 0.011);
  R.ok(paths.length >= 8 && !bad.length, "電位：兩條路徑寫的功一樣（" + paths.length + " 組）", bad.slice(0, 2).map(p => p.join(" ")).join("；"));
}

R.section("座標軸的刻度");
{
  /* 以前把範圍切成四等分，印成 0、5.3、10.6、15.9、21.2，沒辦法從圖上讀數；1/f 的圖印了五個 0 */
  const value = v => { const m = /^([−-]?[\d.]+)(?:×10([⁻⁰¹²³⁴⁵⁶⁷⁸⁹]+))?$/.exec(v); return m ? num(m[1]) * Math.pow(10, m[2] ? Number(m[2].replace(/./g, c => c === "⁻" ? "-" : "⁰¹²³⁴⁵⁶⁷⁸⁹".indexOf(c))) : 0) : NaN; };
  const bad = [];
  axes.forEach(q => {
    const v = q.t.map(value), step = v[1] - v[0], m = step / Math.pow(10, Math.floor(Math.log10(step) + 1e-9));
    const even = v.every((x, i) => !i || Math.abs(x - v[i - 1] - step) < step * 1e-6), round = [1, 2, 2.5, 5].some(k => Math.abs(m - k) < 1e-6) || [15, 30, 45, 90].includes(step);
    if (v.length < 2 || v.length > 8 || v.some(isNaN) || !even || !round) bad.push(q.id + "「" + q.name + "」" + q.t.join(" "));
  });
  R.ok(axes.length > 800 && !bad.length, new Set(axes.map(q => q.id)).size + " 個實驗的圖，刻度都是整齊的數字（" + axes.length + " 次）", [...new Set(bad)].slice(0, 4).join("；"));
}

R.section("很短的箭頭");
{
  /* 桿子以前一路畫到尖端，把尖端撐成方的；只有幾個像素長的箭頭，看起來就整支反過來（浮力像往下、重力像往上） */
  const ctx = document.createElement("canvas").getContext("2d"), pts = [], line = [], head = []; let blunt = 0, away = 0, n = 0;
  ["moveTo", "lineTo"].forEach(op => { const old = ctx[op]; ctx[op] = function (x, y) { pts.push([x, y]); return old && old.apply(this, arguments); }; });
  [["beginPath", null], ["stroke", line], ["fill", head]].forEach(([op, to]) => { const old = ctx[op]; ctx[op] = function () { if (to) to.push(...pts); pts.length = 0; return old && old.apply(this, arguments); }; });
  for (let len = 1; len <= 40; len += 1.5) for (let k = 0; k < 8; k++) {
    const a = k * Math.PI / 4, ux = Math.cos(a), uy = Math.sin(a), along = L => L.map(([x, y]) => (x - 100) * ux + (y - 100) * uy);
    line.length = head.length = 0; PL.draw.arrow(ctx, 100, 100, 100 + ux * len, 100 + uy * len, { width: 2.4, head: 9 }); n += 1;
    if (!head.length || Math.abs(Math.max(...along(head)) - len) > 0.01) away += 1;
    if (line.length && Math.max(...along(line)) > len - 0.7 * Math.min(9, len)) blunt += 1;
  }
  R.ok(!away && !blunt, n + " 支長 1 到 40 像素的箭頭，尖端都在終點，而且是尖的", away || blunt ? away + " 支不在終點、" + blunt + " 支被桿子撐成方的" : "");
}
R.done();
