/*
 * still-test.js — 「沒有關係」這句話，要跑起來也成立才能說
 *
 * 由來（2026-12）：學習鷹架是在實驗停在 t = 0 時掃滑桿的。碰撞前的總動能當然和回復係數無關、
 * 還沒開始跑的速度當然和加速度無關，網站就在畫面上寫了「總動能 K 幾乎不受回復係數 e 影響」、
 * 等加速度的預測題答案是「幾乎不變」，正好和要教的相反。
 *
 * 這裡把每一條「沒有關係」拿去真的跑：滑桿放最小、放最大各跑 6 秒，同一時刻的讀數差超過 2%，
 * 就不能說沒有關係，一定要登記在 sim-insight.js 的 TIMED。
 * 亂數固定成同一串，兩次跑的差別只會來自滑桿。
 *
 *   node tools/tests/still-test.js           檢查
 *   node tools/tests/still-test.js --list    印出量到的表，貼進 TIMED
 */
"use strict";
require("./harness.js");
const { reporter, allIds } = require("./_lib.js");
const PL = window.PhysicsLab, R = reporter(), LIST = process.argv.includes("--list");
document.documentElement.getAttribute = () => "light";
let seed = 1;
Math.random = () => { seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff; return seed / 0x7fffffff; };

let ctx = null;
PL._hooks.onBuilt(c => { ctx = c; });
const AT = [8, 30, 90, 200], DT = 1 / 30;
const num = r => (r.number != null ? r.number : parseFloat(r.value));
const found = {}; let flats = 0;

allIds(PL).forEach(id => {
  ctx = null;
  const root = document.createElement("div"), api = PL.get(id).build(root), c = ctx;
  if (!c || !c.insight) return;
  const loops = c.loops || [], rels = (c.insight.relations || []).filter(r => r.direction === "flat" || r.timed);
  if (loops.length && rels.length) {
    flats += rels.length;
    const orig = c.sliders.map(s => s.read()), go = c.hasTrigger && Array.from(root.querySelectorAll("button")).find(b => String(b.textContent).trim() === c.triggerLabel);
    const bySlider = new Map(); rels.forEach(r => bySlider.set(r.slider, (bySlider.get(r.slider) || []).concat(r)));
    bySlider.forEach((rs, s) => {
      const run = v => {
        seed = 7;
        loops.forEach(l => { try { l.stop(); l.reset(); } catch (e) {} });
        c.sliders.forEach((q, i) => q.write(orig[i])); s.write(v);
        if (go) go.click();
        const out = [];
        for (let k = 1; k <= AT[AT.length - 1]; k += 1) {
          loops.forEach(l => { try { l.stepOnce(DT); } catch (e) {} });
          if (AT.includes(k)) out.push(rs.map(r => num(r.readout)));
        }
        return out;
      };
      const a = run(s.min), b = run(s.max);
      rs.forEach((r, i) => {
        const d = Math.max(...AT.map((q, k) => { const x = a[k][i], y = b[k][i]; return isFinite(x) && isFinite(y) ? Math.abs(x - y) / Math.max(Math.abs(x), Math.abs(y), 1e-9) : 0; }));
        if (d > 0.02) (found[id] = found[id] || []).push(s.label + ">" + r.readout.label);
      });
    });
  }
  try { if (api && api.stop) api.stop(); } catch (e) {}
});

if (LIST) { Object.keys(found).forEach(id => console.log("    " + JSON.stringify(id) + ": " + JSON.stringify(found[id]) + ",")); process.exit(0); }
const table = PL._timed || {}, miss = [];
Object.keys(found).forEach(id => found[id].forEach(p => { if (!(table[id] || []).includes(p)) miss.push(id + "：" + p); }));
R.section("停在起點時掃出來的「沒有關係」，跑起來也要成立");
R.ok(flats > 200, "逐條跑過 " + flats + " 條「沒有關係」");
R.ok(!miss.length, "跑起來其實有差的，都登記在 TIMED，不會說成「沒有關係」", miss.slice(0, 6).join("；"));
R.done();
