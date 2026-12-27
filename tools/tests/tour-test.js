/*
 * tour-test.js — 「帶我做一遍」（js/sim-tour.js）
 *
 * 導覽的每一步都是程式從探測結果排出來的，沒有人逐句看過，所以由這裡逐個實驗檢查：
 *   1. 226 個實驗都排得出導覽，長度合理，最後一步是「說出來」。
 *   2. 句子裡沒有 undefined、NaN、破折號，也沒有對不到畫面的讀數。
 *   3. 「成正比」「和平方成反比」這種話講得準：真的把滑桿拉到兩倍再量一次。
 *   4. 整套走完不會丟例外，結束時滑桿回到原位。
 *   5. 按 N 示範時，走有效的量測區間，保留峰谷，讀出當下條件的數值。
 */
require("./harness.js");
const { reporter, allIds } = require("./_lib.js");
const PL = window.PhysicsLab;
const R = reporter();
document.documentElement.getAttribute = () => "dark";

let ctx = null;
PL._hooks.onBuilt(c => { ctx = c; });
function build(id) {
  ctx = null;
  const root = document.createElement("div"); root.dataset = { simId: id };
  const api = PL.get(id).build(root);
  return { root, api, ctx, stop() { if (api && api.stop) api.stop(); if (root._plAbort) root._plAbort.abort(); } };
}
const list = a => a.slice(0, 5).join("、") + (a.length > 5 ? "…共 " + a.length + " 個" : "");
const sentence = /[。？！：」]$/;

R.section("每個實驗都排得出導覽");
const bad = { none: [], length: [], end: [], text: [], label: [], law: [], action: [] };
const ids = allIds(PL), claims = [];
ids.forEach(id => {
  const b = build(id), steps = PL.tour.plan(b.ctx);
  if (!steps.length) bad.none.push(id);
  if (steps.length < 3 || steps.length > 8) bad.length.push(id + "（" + steps.length + "）");
  const last = steps[steps.length - 1];
  if (!last || last.kind !== "say" || !(last.points || []).length) bad.end.push(id);
  if (!steps.some(s => s.kind === "move" || s.kind === "drag" || s.kind === "watch")) bad.action.push(id);
  steps.forEach(s => {
    const all = [s.text, s.answer || ""].concat(s.points || []);
    if (all.some(t => /undefined|NaN|null|——|「」/.test(t)) || !sentence.test(s.text)) bad.text.push(id + "：" + s.text);
    if (s.rel) {
      if (s.rel.slider.named) bad.label.push(id + "：" + s.rel.slider.label);
      const law = PL.tour.lawOf(s.rel);
      if (!law || /undefined|NaN|——/.test(law) || !sentence.test(law)) bad.law.push(id + "：" + law);
      const m = /(變幾倍|和平方成正比|和立方成正比|和平方根成正比|兩個成反比|和平方成反比|和平方根成反比)/.exec(law);
      if (m) claims.push({ id, label: s.rel.slider.label, readout: s.rel.readout.label, word: m[1] });
    }
  });
  b.stop();
});
R.ok(!bad.none.length, ids.length + " 個實驗都有導覽", list(bad.none));
R.ok(!bad.length.length, "每一套 3～8 步", list(bad.length));
R.ok(!bad.end.length, "最後一步是「說出來」，而且有內容", list(bad.end));
R.ok(!bad.action.length, "至少有一步要動手或看它動", list(bad.action));
R.ok(!bad.text.length, "句子完整，沒有 undefined、NaN、破折號或空的引號", list(bad.text));
R.ok(!bad.label.length, "不會要學生去拉「月份、城市」這種沒有大小的滑桿", list(bad.label));
R.ok(!bad.law.length, "每一步的結論都說得出來", list(bad.law));

/*
 * 「變 2 倍就變 4 倍」是對學生講的定論，不能只相信迴歸的指數。
 * 把滑桿放到 x 與 kx 各量一次讀數，比值要對得上（誤差 6% 以內，讀數本身有四捨五入）。
 */
R.section("「成正比」「和平方成反比」講得準");
{
  const POWER = { "變幾倍": 1, "和平方成正比": 2, "和立方成正比": 3, "和平方根成正比": 0.5, "兩個成反比": -1, "和平方成反比": -2, "和平方根成反比": -0.5 };
  const wrong = [], skipped = [];
  let checked = 0;
  claims.forEach(c => {
    const b = build(c.id), sl = b.ctx.sliders.find(s => s.label === c.label);
    const read = () => { const r = PL.tour.plan(b.ctx).map(s => s.rel).find(r => r && r.slider.label === c.label && r.readout.label === c.readout); return r ? Number(String(r.readout.value).replace(/[^\d.eE+−-]/g, "").replace("−", "-")) : NaN; };
    const put = v => {
      if (sl.el.tagName === "INPUT") { sl.el.value = String(v); sl.el.dispatch("input", { bubbles: true }); }
      else sl.write(v);
      window.flushFrames(1);
    };
    const lo = Math.max(sl.min, sl.max * 0.35), hi = sl.max;
    if (!(lo > 0) || hi / lo < 1.3) { skipped.push(c.id); b.stop(); return; }
    put(lo); const x1 = sl.read(), y1 = read(); put(hi); const x2 = sl.read(), y2 = read();
    if (isFinite(y1) && isFinite(y2) && Math.abs(y1) > 1e-9) {
      checked += 1;
      const want = Math.pow(x2 / x1, POWER[c.word]), got = y2 / y1;
      // 讀數只有兩三位有效數字的，四捨五入就可能差幾個百分點：容許「最後一位 ±1」換算出來的誤差
      const digits = y => { const s = String(Math.abs(y)); const d = s.includes(".") ? s.length - s.indexOf(".") - 1 : 0; return Math.pow(10, -d) / Math.abs(y); };
      if (Math.abs(got / want - 1) > 0.06 + digits(y1) + digits(y2)) wrong.push(c.id + "：" + c.label + "→" + c.readout + "（" + c.word + "，應該 " + want.toFixed(3) + " 倍，量到 " + got.toFixed(3) + "）");
    } else skipped.push(c.id);
    b.stop();
  });
  R.ok(!wrong.length, "逐條把滑桿拉大再量一次，倍數都對得上", wrong.length ? list(wrong) : checked + " 條（" + claims.length + " 條裡有 " + skipped.length + " 條範圍太窄或讀數不是數字，略過）");
  R.ok(checked > 60, "有足夠多條被實際驗證", String(checked));
}

R.section("避免把近似曲線說成正比");
{
  // 第一級角度的正弦才和波長成正比。小角度下，直接回歸角度也會得到接近 1 的指數。
  const b = build("grating");
  const r = PL.tour.plan(b.ctx).map(s => s.rel).find(r => r?.slider.label === "波長 λ" && r.direction === "up");
  R.ok(r && !/成正比|成反比/.test(PL.tour.lawOf(r)), "光柵的第一級角度不直接正比於波長");
  b.stop();
  const m = build("newton2");
  const force = PL.tour.plan(m.ctx).find(s => s.rel?.direction === "up").rel;
  R.ok(force.first === 0 && /成正比/.test(PL.tour.lawOf(force)), "施力從零開始，仍能驗出加速度與施力成正比");
  m.stop();
}

R.section("整套走一遍");
(async () => {
  const wait = ms => new Promise(r => setTimeout(r, ms));
  // 示範動畫用 performance.now()，測試裡把「減少動態」打開，示範會在一格內跑完
  const mm = window.matchMedia; window.matchMedia = () => ({ matches: true, addEventListener() {}, addListener() {} });
  // 使用實際的示範按鈕與模型。只取一個步驟，避免上一段播放干擾這次讀數。
  async function demo(id, step, verify, setup) {
    const b = build(id);
    let tour;
    try {
      if (setup) setup(b.ctx);
      const s = PL.tour.plan(b.ctx).filter(s => s.kind === "move" && s.rel)[step];
      tour = PL.tour.run(b.ctx, { steps: [s] });
      const start = s.rel.slider.read();
      PL.tour.next();
      window.flushFrames(3);
      await wait(300);
      const readings = tour.box.querySelector(".sim-tour-live").querySelectorAll("b").map(el => el.textContent);
      const conclusion = tour.box.querySelector(".sim-tour-text").textContent;
      verify({ start, end: s.rel.slider.read(), readings, conclusion, done: tour.done });
    } finally { tour?.close(); b.stop(); }
  }
  R.section("按 N 示範保留有效區間和中段讀數");
  await demo("doppler", 0, ({ done, start, end, readings }) => {
    R.ok(done && start === 0 && end === 300 && readings.join() === "600 Hz,5100 Hz",
      "都卜勒示範停在探測到的上限，不拉進超音速區間", readings.join(" → "));
  });
  await demo("e-deflection", 1, ({ done, start, end, readings }) => {
    R.ok(done && start === 5 && end === 8 && readings.join() === "8.5 mm,3.3 mm",
      "電子偏轉從不撞板的入射速度開始，保留兩端讀數", readings.join(" → "));
  });
  await demo("polarization", 0, ({ done, readings, conclusion }) => {
    R.ok(done && readings.join() === "1,0,1" && !/反而變小|幾乎不變/.test(conclusion),
      "偏振片轉過垂直位置，即使只有一格也能看到中段全暗", readings.join(" → "));
  });
  await demo("beats", 0, ({ done, readings }) => {
    R.ok(done && readings.join() === "7 Hz,0 Hz,1 Hz", "另一支音叉改到 11 Hz，示範仍量到零拍點", readings.join(" → "));
  }, c => c.sliders[1].write(11));
  await demo("newton2", 0, ({ done, readings, conclusion }) => {
    R.ok(done && readings.join() === "0 m/s²,6 m/s²" && conclusion.includes(readings.join(" → ")),
      "學生已調整質量，講解改用這次量到的加速度", readings.join(" → "));
  }, c => c.sliders[1].write(4));
  {
    const b = build("e-deflection");
    const s = PL.tour.plan(b.ctx).find(s => s.rel?.direction === "down");
    const tour = PL.tour.run(b.ctx, { steps: [s] });
    // 手動從 5 拉到 6.5。達到有效區間的一半，但只走完整滑桿的四分之一。
    const sl = s.rel.slider;
    sl.el.value = "6.5"; sl.el.dispatch("input", { bubbles: true });
    window.flushFrames(3); await wait(750);
    const result = tour.box.querySelector(".sim-tour-text").textContent;
    R.ok(tour.done && result.includes("8.5 mm → ") && !result.includes("成反比"),
      "到達步驟後立即拖動，也能以實際起點和有效區間判定", result);
    tour.close(); b.stop();
  }
  R.section("下一步與結束還原");
  const broken = [], moved = [];
  for (const id of ["pendulum", "lorentz", "ohms", "projectile", "lenz", "lens", "vernier-micrometer", "gas"]) {
    if (!PL.has(id)) continue;
    const b = build(id), before = b.ctx.sliders.map(s => s.read());
    try {
      const t = PL.tour.start();
      if (!t) { broken.push(id + "（開不起來）"); continue; }
      for (let k = 0; k < 40 && PL.tour.active; k++) { PL.tour.next(); for (let i = 0; i < 6; i++) { if (window.flushFrames) window.flushFrames(3); await wait(55); if (!PL.tour.active || t.done) break; } }
      if (PL.tour.active) broken.push(id + "（停在第 " + (t.at + 1) + " 步）");
      if (b.root.querySelectorAll(".sim-tour").length) broken.push(id + "（結束後面板還在）");
      if (b.root.querySelectorAll(".tour-target").length) broken.push(id + "（結束後還有元件亮著）");
    } catch (e) { broken.push(id + "：" + e.message); }
    b.ctx.sliders.forEach((s, i) => { if (Math.abs(s.read() - before[i]) > 1e-6) moved.push(id + "：" + s.label); });
    b.stop();
  }
  window.matchMedia = mm;
  R.ok(!broken.length, "一直按下一步會走到底並自己收起來", list(broken));
  R.ok(!moved.length, "結束後每根滑桿都回到開始前的位置", list(moved));

  R.section("離開實驗時導覽跟著收掉");
  {
    const b = build("pendulum");
    PL.tour.start();
    R.ok(!!PL.tour.active, "導覽開著");
    b.stop();
    R.ok(!PL.tour.active, "換到別的實驗後，上一個實驗的導覽不會留著");
  }
  R.done();
})();
