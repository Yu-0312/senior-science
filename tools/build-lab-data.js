#!/usr/bin/env node
/*
 * build-lab-data.js — 把每個實驗「真的做一次」，量出學習單要用的資料
 *
 * 用法（在專案根目錄）：node tools/build-lab-data.js            寫入 tools/lab-data.json
 *                       node tools/build-lab-data.js --check    只比對，不寫（worksheet-test 用）
 *
 * 學習單以前是一張通用的空表格，226 個實驗印出來都一樣：「改變的量（　　）」「量測到的量（　　）」。
 * 量測台本來就知道這個實驗該動哪一根滑桿、看哪一個讀數（sim-insight.js 進場時量過），
 * 所以這裡把它拿出來：建議調哪幾個值、每個值量到多少、是什麼關係。模型改了，重跑這支就會跟著對。
 * 部署時不跑（要載入整個引擎），產生的 lab-data.json 跟著版控走。
 */
"use strict";
const fs = require("fs"), path = require("path");
const OUT = path.join(__dirname, "lab-data.json");
/* 看得出來的冪次：[冪次, X 變幾倍] */
const POWER = [[1, 2], [2, 2], [3, 2], [4, 2], [0.5, 4], [-1, 2], [-2, 2], [-3, 2], [-0.5, 4], [1.5, 4]];
const NICE = [1, 2, 2.5, 5], ANGLES = [1, 2, 5, 10, 15, 20, 30, 45];
/* 這幾個不是「一個量帶著另一個量變」：量具讀數、只有兩種的選項。學習單留空白表格 */
const SKIP = ["vernier-micrometer", "reflection-boundary"];
const clean = v => Number(v.toPrecision(6));

function build() {
  const log = console.log; console.log = () => {}; require("./tests/harness.js"); console.log = log;
  const PL = window.PhysicsLab, C = window.PhysicsLabCurriculum, out = {}; let ctx = null;
  document.documentElement.getAttribute = () => "light";
  PL._hooks.onBuilt(c => { ctx = c; });
  // 有隨機的模型（氣體分子、衰變）：固定種子，每次產生的檔案才會一樣
  const random = Math.random; let seed = 1; Math.random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  C.modules.flatMap(m => m.experiments).forEach(exp => {
    ctx = null; seed = 1; const root = document.createElement("div"), api = PL.get(exp.id).build(root), c = ctx, ins = c && c.insight, r = ins && ins.primary;
    if (r && !r.slider.named && !SKIP.includes(exp.id)) {
      // Sweeping n_f beyond n_i would silently change both levels. Instead
      // measure the four distinct visible Balmer transitions into n_f = 2.
      const plan = exp.id === "bohr-hydrogen"
        ? {slider:c.sliders[0], readout:c.readouts[0], from:3, to:6, levels:[3,4,5,6]}
        : r;
      const d = measure(c, api, plan);
      if (d) out[exp.id] = d;
    }
    try { (c.loops || []).forEach(l => l.stop()); if (api && api.stop) api.stop(); } catch (e) {}
  });
  Math.random = random;
  return out;
}

/* 建議調哪幾個值：好念、控制項停得到。放得下就用 1、2、3… 倍，學生一眼看得到「變成 2 倍」 */
function values(s, lo, hi, want) {
  const lands = v => Math.abs((v - s.from0) / s.step - Math.round((v - s.from0) / s.step)) < 1e-6, span = hi - lo;
  const pow = Math.pow(10, Math.floor(Math.log10(span / want)) - 1), units = s.unit === "°" ? ANGLES.slice() : [];
  if (!units.length) for (let e = 0; e < 4; e += 1) NICE.forEach(n => units.push(clean(n * pow * Math.pow(10, e))));
  units.sort((a, b) => b - a);
  for (const u of units) { const v = []; for (let i = 1; i <= want; i += 1) v.push(clean(u * i)); if (u >= lo - 1e-9 && v[want - 1] <= hi + 1e-9 && v[want - 1] > lo + span * 0.55 && v.every(lands)) return v; }
  // 起點不是 0 的範圍（例如 5 到 45）：找得到幾個整數間隔就用幾個，最多七個；0 不放，量不出倍數
  for (const u of units) { const a = clean((lo <= 0 && hi > 0 ? 1 : Math.ceil(lo / u - 1e-9)) * u), v = []; for (let i = 0; a + i * u <= hi + 1e-9 && i < 40; i += 1) v.push(clean(a + i * u)); if (v.length >= want - 1 && v.every(lands)) return v.slice(0, want + 1); }
  const v = []; for (let i = 0; i < want; i += 1) { const x = lo + span * i / (want - 1); v.push(clean(s.from0 + Math.round((x - s.from0) / s.step) * s.step)); }
  return v.filter((x, i) => v.indexOf(x) === i);
}

/*
 * 每個實驗一筆：
 *   x, xu, y, yu   要動的量、要看的量和單位        rows   [建議的值, 畫面上會讀到的字]
 *   keep           其他滑桿停在哪                  p      乾淨的冪次（0.5 是和平方根成正比），pair 是表裡剛好差那個倍數的兩個值
 *   way, pace      一直變大（1）或變小（-1）；每次變化一樣多 even、越來越多 more、越來越少 less
 *   turn, at       先大後小（1）或先小後大（-1），轉折在 x 等於多少
 */
function measure(c, api, r) {
  const s = r.slider, base = c.sliders.map(o => o.read()), num = () => { if (r.readout.number != null) return r.readout.number; const m = /^\s*[-−+]?\d[\d,.]*(?:[eE][-+]?\d+)?/.exec(String(r.readout.value)); return m ? Number(m[0].replace(/,/g, "").replace("−", "-")) : NaN; };
  const at = v => { s.write(v); api.rerender(); return num(); }, home = () => { for (let k = 0; k < 2; k += 1) c.sliders.forEach((o, i) => o.write(base[i])); api.rerender(); };
  const lo = Math.max(s.min, Math.min(r.from, r.to)), hi = Math.min(s.max, Math.max(r.from, r.to));
  let xs = values(s, lo, hi, 6), rows = [], ys = []; const fine = [], take = () => { rows = []; ys = xs.map(x => { const y = at(x); rows.push([x, String(r.readout.value).trim()]); return y; }); };
  if (r.levels) xs = r.levels;
  take();
  if (r.levels) xs.forEach((x, i) => fine.push([x, ys[i]]));
  else for (let i = 0; i <= 40; i += 1) { const y = at(lo + (hi - lo) * i / 40); fine.push([s.read(), y]); }
  const d = { x: s.label, xu: s.unit || "", y: r.readout.label, yu: r.readout.unit || "", rows }; home();
  // 讀數顯示到第幾位（尾巴的 0 會被省略，所以看位數最多的那一列）
  const digit = () => Math.min(...rows.map(q => { const m = /\.(\d+)/.exec(q[1]); return Math.pow(10, m ? -m[1].length : 0); }));
  if (ys.some(y => !isFinite(y)) || xs.length < (r.levels ? r.levels.length : 5)) return null;
  const others = c.sliders.filter(o => o !== s && !o.named).map(o => [o.label, clean(o.read()), o.unit || ""]).slice(0, 4); if (others.length) d.keep = others;
  // 冪次：每一列都要對得上（差 1.5% 以內，或在畫面顯示的位數以內），只在一小段像的不算
  const law = r.exponent != null && POWER.find(p => Math.abs(p[0] - r.exponent) < 0.03);
  if (law && ys.every((y, i) => { const want = ys[ys.length - 1] * Math.pow(xs[i] / xs[xs.length - 1], law[0]); return Math.abs(y - want) <= Math.max(Math.abs(want) * 0.015, digit()); })) {
    const pair = xs.find(x => xs.includes(clean(x * law[1]))); d.p = law[0]; if (pair) d.pair = [pair, clean(pair * law[1])]; return d;
  }
  const top = Math.max(...ys), low = Math.min(...ys); if (!(top - low > Math.max(Math.abs(top), Math.abs(low)) * 0.02)) return null;
  // 走勢用細的取樣看：只轉一次彎的才問轉折，轉好幾次的（薄膜、駐波）就不出這張表
  const f = fine.map(p => p[1]), eps = (Math.max(...f) - Math.min(...f)) * 0.012, turns = []; let dir = 0, from = f[0];
  f.forEach(y => { if (Math.abs(y - from) < eps) return; const k = Math.sign(y - from); if (k !== dir) { turns.push(k); dir = k; } from = y; });
  if (turns.length > 2) return null;
  if (turns.length === 2) { const k = f.indexOf(turns[0] > 0 ? Math.max(...f) : Math.min(...f)); const t = fine[k][0]; d.turn = turns[0]; d.at = clean(Number(t.toPrecision(3)));
    // 建議的值要跨過轉折的兩邊，學生才量得到它轉彎
    if (xs.filter(x => x < t * 0.98).length < 2 || xs.filter(x => x > t * 1.02).length < 2) {
      xs = [0.4, 0.7, 1, 1.3, 1.8, 2.5, 4].map(q => clean(s.from0 + Math.round((Number((t * q).toPrecision(2)) - s.from0) / s.step) * s.step)).filter((x, i, a) => x >= lo && x <= hi && a.indexOf(x) === i); take(); d.rows = rows; home();
    }
    return d;
  }
  d.way = turns[0];
  const mid = ys.slice(1).map((y, i) => Math.abs((y - ys[i]) / (xs[i + 1] - xs[i]))), m = Math.max(...mid), rough = digit() * 2.1 / (xs[1] - xs[0]), a = mid[0], b = mid[mid.length - 1], half = mid[Math.floor(mid.length / 2)];
  // 有一段完全不動的（還沒滑動、已經全部沒入）不問快慢
  if (m - Math.min(...mid) < Math.max(m * 0.05, rough)) d.pace = "even";
  else if (Math.min(...mid) < m * 0.01) return d;
  else if (mid.every((v, i) => !i || v >= mid[i - 1] - rough) && b > half * 1.04 && half > a * 1.04) d.pace = "more";
  else if (mid.every((v, i) => !i || v <= mid[i - 1] + rough) && b < half * 0.96 && half < a * 0.96) d.pace = "less";
  return d;
}

function main() {
  const text = "{\n" + Object.entries(build()).map(([id, d]) => JSON.stringify(id) + ": " + JSON.stringify(d)).join(",\n") + "\n}\n", check = process.argv.includes("--check");
  if (check) { const same = fs.existsSync(OUT) && fs.readFileSync(OUT, "utf8") === text; console.log(same ? "lab-data.json 是最新的" : "lab-data.json 和模型對不上，請重跑 node tools/build-lab-data.js"); process.exit(same ? 0 : 1); }
  fs.writeFileSync(OUT, text); console.log("已寫入 tools/lab-data.json：" + (text.split("\n").length - 3) + " 個實驗");
}
if (require.main === module) main();
module.exports = { build };
