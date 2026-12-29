/*
 * ask-test.js — 每個實驗的第一個問題（自學版的「先猜」）
 *
 * 大部分實驗的問題是探測出來的：「把 X 從 a 調到 b，Y 會怎麼變？」答案就是量到的方向。
 * 有 13 個量不到這種關係，問題和答案是人寫的（js/teaching-notes.js 的 ASK）。
 * 人寫的就可能寫錯，所以這裡：
 *   1. 226 個實驗都要有第一個問題，沒有人一進來只看到「先調整一個初始條件」。
 *   2. 做法裡用「」框起來的，畫面上真的要有那個按鈕、滑桿或選單。
 *   3. 照著做法在實驗台上做一遍：一開始不能就算做完，做完要看得出答案，而且答案要對。
 */
require("./harness.js");
const { reporter, allIds } = require("./_lib.js");
const PL = window.PhysicsLab, R = reporter();
document.documentElement.getAttribute = () => "light";
window.PhysicsLabNoAutoplay = true;
let LAST = null;
PL._hooks.onBuilt(c => { LAST = c; });
const list = a => a.slice(0, 5).join("、") + (a.length > 5 ? "…共 " + a.length + " 個" : "");

/* 一個實驗的遙控器：按按鈕、拉滑桿、換選單、讓時間往前走、讀讀數 */
let now = 1e6;
const clock = window.performance.now, date = Date.now;
function open(id, duo = false) {
  LAST = null;
  const root = document.createElement("div"); root.dataset = { simId: id };
  if (duo) root.dataset.duoGuide = "1";
  const api = PL.get(id).build(root), ctx = LAST;
  const every = (n, out) => { (n.children || []).forEach(c => { out.push(c); every(c, out); }); return out; };
  const nodes = () => every(root, []), text = n => String(n.textContent || "").trim();
  const lab = {
    root, ctx, ask: PL.ask(ctx),
    names: () => nodes().filter(n => n.tagName === "BUTTON" || n.tagName === "OPTION" || /ctrl-label/.test(n.className || "")).map(text).concat((ctx.sliders || []).map(s => s.label), "播放"),
    press(name) { const b = nodes().find(n => n.tagName === "BUTTON" && text(n) === name && !n.hidden); if (!b) throw new Error("找不到按鈕「" + name + "」"); b.dispatch("click", {}); lab.run(0.05); },
    set(name, v) { const s = ctx.sliders.find(x => x.label === name); if (!s) throw new Error("找不到滑桿「" + name + "」"); s.write(v); s.el.dispatch("input", { bubbles: true }); lab.run(0.05); },
    pick(name, v) { const box = nodes().find(n => n.tagName === "SELECT" && every(n, []).some(o => o.value === v)); if (!box) throw new Error("找不到選單「" + name + "」"); box.value = v; ["input", "change"].forEach(t => box.dispatch(t, { bubbles: true })); lab.run(0.05); },
    play() { (ctx.loops || []).forEach(l => l.start()); lab.run(0.05); },
    run(sec, each) { for (let t = 0; t < sec; t += 0.02) { now += 20; window.flushFrames(1); if (each) each(); } },
    num: name => { const r = ctx.readouts.find(x => x.label === name); if (!r) throw new Error("找不到讀數「" + name + "」"); return r.number; },
    str: name => String((ctx.readouts.find(x => x.label === name) || {}).value),
    stop() { (ctx.loops || []).forEach(l => l.stop()); if (api && api.stop) api.stop(); if (root._plAbort) root._plAbort.abort(); }
  };
  return lab;
}

R.section("每個實驗都有第一個問題");
{
  const none = [], both = [];
  allIds(PL).forEach(id => {
    const b = open(id), p = b.ctx && b.ctx.insight && b.ctx.insight.primary;
    const measured = !!(p && !p.slider.named && /^(up|down|flat)$/.test(p.direction));
    if (!measured && !b.ask) none.push(id);
    if (measured && b.ask) both.push(id);
    b.stop();
  });
  R.ok(!none.length, allIds(PL).length + " 個實驗都有", list(none));
  R.ok(!both.length, "量得到規律的就用量的，不另外寫", list(both));
}

R.section("人寫的問題：文字");
{
  const bad = { shape: [], end: [], name: [], see: [], show: [], early: [] };
  PL.ask.ids.forEach(id => {
    const b = open(id), a = b.ask;
    if (a.a.length !== 3 || new Set(a.a).size !== 3 || !a.a[a.ok] || a.a.some(t => t.length > 14)) bad.shape.push(id);
    if (!/？$/.test(a.q) || !/。$/.test(a.why) || (a.run && !/。$/.test(a.run)) || /——|undefined/.test(a.q + a.why + (a.run || ""))) bad.end.push(id);
    if (a.run) {
      const has = b.names();
      (a.run.match(/「([^」]+)」/g) || []).map(t => t.slice(1, -1)).forEach(t => { if (!has.includes(t)) bad.name.push(id + "「" + t + "」"); });
      if (!b.ctx.readouts.some(r => r.label === a.see)) bad.see.push(id + "「" + a.see + "」");
      const all = String(b.root.textContent);
      a.show.forEach(t => { if (all.indexOf(t) < 0) bad.show.push(id + "「" + t + "」"); });
      if (a.got()) bad.early.push(id);
    }
    b.stop();
  });
  R.ok(!bad.shape.length, "三個不同的答案，都不超過 14 個字", list(bad.shape));
  R.ok(!bad.end.length, "問句用問號、說明用句號收尾，沒有破折號", list(bad.end));
  R.ok(!bad.name.length, "做法裡用「」框起來的，畫面上都找得到", list(bad.name));
  R.ok(!bad.see.length, "要盯著的讀數都在", list(bad.see));
  R.ok(!bad.show.length, "要留在畫面上的控制項都在", list(bad.show));
  R.ok(!bad.early.length, "什麼都還沒做，不會就算做完", list(bad.early));
}

R.section("照著做法做一遍，答案和實驗台一致");
{
  window.performance.now = () => now; Date.now = () => now;
  /* 每個實驗：照 run 做，邊做邊檢查 got()；回傳實驗台顯示的答案是第幾個，外加一句量到什麼 */
  const DO = {
    "measurement-error": b => {
      b.press("未校零 +2mm"); b.press("一次補滿到建議次數"); b.press("揭曉真值"); const few = b.num("平均值與真值差");
      b.set("建議至少量幾次", 20); b.press("一次補滿到建議次數"); const many = b.num("平均值與真值差");
      return [few > 0.6 && few < 3.4 && Math.abs(many - 2) < 0.9 ? 1 : -1, "8 次差 " + few.toFixed(2) + " mm，20 次差 " + many.toFixed(2) + " mm"];
    },
    "inertia": b => {
      b.set("摩擦係數 μ", 0); b.press("推一下"); const v = b.num("速度 v"); b.run(2.5); const w = b.num("速度 v");
      return [w === v && v > 0 ? 1 : -1, "速度一直是 " + v + " m/s"];
    },
    "collision2d": b => {
      const seen = [0.4, -0.6, 0.15].map(x => { b.set("瞄準參數 b", x); b.press("發射"); b.run(3); return b.num("夾角"); });
      b.set("質量比 m₂/m₁", 2); b.press("發射"); b.run(3); const other = b.num("夾角");
      return [seen.every(a => Math.abs(a - 90) < 0.3) && Math.abs(other - 90) > 3 ? 1 : -1, "一樣重 " + seen.map(x => x.toFixed(1)).join("、") + "°；質量比 2 時 " + other.toFixed(1) + "°"];
    },
    "recoil": b => {
      b.press("發射"); b.run(0.4); const a = b.num("砲身後座 V"); const half = b.ask.got();
      b.set("砲身質量 M", 30); b.run(0.4); const still = b.ask.got(); b.press("發射"); b.run(0.4); const c = b.num("砲身後座 V");
      return [!half && !still && c < a && Math.abs(c * 30 - a * 16) < 0.2 ? 1 : -1, "16 kg：" + a + "，30 kg：" + c + " m/s"];
    },
    "ballistic-pendulum": b => {
      const part = (m, M, v) => { b.set("子彈質量 m", m); b.set("木塊質量 M", M); b.set("子彈初速 v", v); b.press("發射"); let h = 0; b.run(4, () => { h = Math.max(h, b.num("上升高度 h") || 0); }); return (m + M) * 9.8 * h / (0.5 * m * v * v); };
      const first = part(0.01, 2, 300), most = part(0.1, 1, 200);
      return [first > 0 && first < 0.1 && most < 0.1 ? 2 : -1, "一開始的設定剩 " + (first * 100).toFixed(2) + "%，最多的設定也只剩 " + (most * 100).toFixed(1) + "%"];
    },
    "work-energy": b => {
      b.press("阻力設為 0"); b.set("施力 F", 5); b.press("施力"); b.run(6); const a = b.num("速度 v"), half = b.ask.got();
      b.set("施力 F", 20); b.run(0.4); const still = b.ask.got(); b.press("施力"); b.run(6); const c = b.num("速度 v");
      return [!half && !still && Math.abs(c / a - 2) < 0.06 ? 0 : -1, "5 N：" + a + "，20 N：" + c + " m/s（" + (c / a).toFixed(2) + " 倍）"];
    },
    "heat-engine-principle": b => {
      b.play(); let top = 0, after = null;
      b.run(8, () => { if (/射出/.test(b.str("目前階段"))) { if (after == null) after = b.num("管氣內能（相對）"); } else if (after == null) top = b.num("管氣內能（相對）"); });
      return [after != null && after < top * 0.8 ? 1 : -1, "噴之前 " + top + "，噴之後 " + after];
    },
    "beats": b => {
      const ys = [4, 6, 8, 9, 10, 12].map(f => { b.set("頻率 f₁", f); return b.num("拍頻 |f₁−f₂|"); });
      return [ys[0] > ys[1] && ys[1] > ys[2] && ys[3] === 0 && ys[4] < ys[5] ? 1 : -1, ys.join("、") + " Hz"];
    },
    "lens-displacement": b => {
      let n = 0, was = false;
      for (let x = 0.05; x <= 0.95; x += 0.005) { b.set("透鏡位置 x/D", x); const on = b.str("光屏成像") === "清晰"; if (on && !was) { n += 1; b.press("記錄清晰像位置"); } was = on; }
      return [n === 2 ? 1 : -1, "清晰 " + n + " 次"];
    },
    "polarization": b => {
      const ys = [0, 45, 90, 135, 180].map(t => { b.set("兩偏振片夾角 θ", t); return b.num("穿透強度 I/I₀"); });
      return [ys[0] === 1 && ys[2] < 0.001 && ys[4] === 1 && ys[1] < 1 && ys[3] > 0.3 ? 1 : -1, ys.join("、")];
    },
    "lenz": b => {
      const see = () => { let s = ""; b.play(); b.run(3, () => { const f = b.str("磁鐵與線圈"); if (/排斥|吸引/.test(f)) s = f; }); return s; };
      const got = [see()]; const half = b.ask.got();
      b.pick("磁鐵動作", "leave"); got.push(see()); b.pick("朝向線圈的磁極", "S"); got.push(see()); b.pick("磁鐵動作", "approach"); got.push(see());
      return [!half && got.join() === "互相排斥,互相吸引,互相吸引,互相排斥" ? 0 : -1, "N 接近、N 遠離、S 遠離、S 接近：" + got.join("、")];
    },
    "em-spectrum": b => {
      const s = ["FM 廣播 100 MHz", "綠光 550 nm", "X 光 0.05 nm"].map(n => { b.press(n); return b.str("游離輻射？"); });
      return [s.join() === "否,否,是" ? 2 : -1, s.join("、")];
    },
    "geiger-statistics": b => {
      const spread = win => { b.set("每次量測時間窗", win); b.press("連續計數 8 次"); b.run(0.7); return b.num("相對標準差 s/N̄"); };
      const a = spread(10), c = spread(60); let x = 0, y = 0;
      for (let i = 0; i < 40; i++) { x += spread(10) / 40; y += spread(60) / 40; }
      return [c < a && Math.abs(x - 8) < 1 && Math.abs(y - 3.2) < 0.5 ? 1 : -1, "10 秒平均 " + x.toFixed(1) + "%，60 秒平均 " + y.toFixed(1) + "%"];
    }
  };
  function verify(id, duo) {
    const b = open(id, duo), got = b.ask.got;
    // 做的過程中每 0.3 秒問一次「做完了沒」，和自學版的輪詢一樣
    const run = b.run; let k = 0; b.run = (sec, each) => run(sec, () => { if (b.ask.run && ++k % 15 === 0) got(); if (each) each(); });
    let r; try { r = DO[id](b); } catch (e) { r = [-1, e.message]; }
    b.run(0.7);
    const done = !b.ask.run || got();
    if (duo) {
      const rows = b.ask.trial().rows;
      const complete = rows?.length >= 2 && rows.every(row => row.length === 2 && row[0] && row[1] && row[1] !== "—");
      if (complete) rows[0][1] = "changed";
      R.ok(done && complete && b.ask.trial().rows[0][1] !== "changed", id + " 取得獨立的實驗紀錄");
    } else R.ok(r[0] === b.ask.ok && done, id + "：" + b.ask.a[b.ask.ok] + (done ? "" : "（照著做完沒有公布答案）"), r[1]);
    b.stop();
    return !!b.ask.run;
  }
  const trials = PL.ask.ids.filter(id => verify(id, false));
  R.section("Duo 自訂操作題使用本次實測的比較資料");
  trials.forEach(id => verify(id, true));
  window.performance.now = clock; Date.now = date;
}

R.done();
