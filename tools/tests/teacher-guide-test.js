/* 確認每個節點都有兩語的觀察問題，切換量具或情境再回課堂時仍能得到預定讀數。 */
"use strict";
const vm = require("node:vm"), fs = require("node:fs"), path = require("node:path");
require("./harness.js");
for (const file of ["teacher-index", "teacher-presets", "teacher-moments", "teacher-questions", "teacher-guide"]) require("../../js/" + file + ".js");
const { reporter, allIds } = require("./_lib.js");
const R = reporter(), PL = window.PhysicsLab, ja = {}, ids = allIds(PL);
const source = fs.readFileSync(path.join(__dirname, "../../ja/js/teacher-questions.js"), "utf8");
vm.runInNewContext(source, { window: { PhysicsLab: ja } });
for (const lang of [PL, ja]) {
  const seen = new Set();
  R.section(lang === PL ? "繁中" : "日文");
  const questions = lang.teacherQuestions;
  R.ok(Object.keys(questions).length === ids.length, "課程數量");
  for (const id of ids) {
    const meta = PL.teacherIndex[id], qs = questions[id];
    const steps = meta.kind === "scene" ? PL.teacherPresets[id] : meta.steps;
    const problems = [];
    const pair = lang.teacherPairs?.[id];
    if (pair) {
      const [a,b,q,fields] = pair;
      if (!Number.isInteger(a)||!Number.isInteger(b)||a<1||b<=a||b>steps.length) problems.push("對照節點超出範圍");
      if (!q || q.length<10 || !q.includes("？") || seen.has(q)) problems.push("對照提問不完整或重複");
      seen.add(q);
      if (fields.length<1 || fields.length>3 || fields.length!==new Set(fields).size ||
          fields.some(n=>!Number.isInteger(n)||n<0)) problems.push("對照讀值位置不完整");
      const base=PL.teacherPairs[id];
      if(lang===ja && (base[2]===q||base[0]!==a||base[1]!==b||base[3].join(",")!==fields.join(",")))
        problems.push("日文對照條件、翻譯或讀值與原版不符");
    } else problems.push("缺少建議對照");
    if (qs?.length !== steps.length + 1) problems.push("題數和節點不符");
    (qs || []).forEach((q, i) => {
      if (q.length < 6 || q.length > 50 || !q.endsWith("？") || seen.has(q)) problems.push("題目不完整或重複 " + i);
      if (lang === ja && PL.teacherQuestions[id]?.[i] === q) problems.push("未翻譯 " + i);
      seen.add(q);
    });
    const summary = lang.teacherSummaries?.[id];
    if (!summary || summary.length < 10 || summary.length > 100 || (lang === ja && PL.teacherSummaries?.[id] === summary)) problems.push("缺少歸納或歸納過長");
    R.ok(!problems.length, id, problems.join("、"));
  }
}
document.documentElement.getAttribute = () => "light";
let ctx;
PL._hooks.onBuilt(c => { ctx = c; });
for (const [id, before, after] of [
  ["gas-laws", ["isobar"], ["iso"]],
  ["vernier-micrometer", ["micrometer", "20", "practice"], ["vernier", "50", "learn"]],
  ["parallel-plate-capacitor", ["off"], ["on"]],
  ["mass-energy", ["fis"], ["one"]]
]) {
  const root = document.createElement("div");
  root.dataset = { simId: id };
  const api = PL.get(id).build(root);
  const plan = PL.teacherMoments.plan(ctx);
  const modes = ctx.states.filter(s => s.options);
  const results = new Set();
  for (const item of plan.items) {
    before.forEach((v, i) => modes[i].set(v));
    PL.teacherMoments.apply(ctx, item);
    R.ok(after.every((v, i) => modes[i].get() === v) && Math.abs(item.state.get() - item.value) < 1e-6, id + " " + item.label);
    results.add(plan.readout.value);
  }
  R.ok(results.size === plan.items.length, id + " 各比較點都會改變實際讀數", [...results].join(" / "));
  api.stop?.();
}
R.section("課堂比較的釘選與揭曉");
const checked = new Set();
function compare(id, check) {
  checked.add(id);
  const root = PL.el("div");
  root.dataset.simId = id;
  const query = root.querySelector.bind(root);
  root.querySelector = sel => sel === "[data-trigger]" ?
    root.querySelectorAll("button").find(b => b.dataset.trigger) || null : query(sel);
  const api = PL.get(id).build(root), c = ctx, spec = PL.teacherMoments.plan(c);
  try {
    const box = PL.el("section", "moments", root), row = PL.el("div", "moments-row", box), note = PL.el("div", "moments-note", box);
    let selected = -1;
    const guide = PL.teacherGuide.mount(c, spec, {
      box, row, note, current: () => selected, relink() {}, refit() {},
      select(i) {
        guide.restore();
        PL.teacherMoments.apply(c, spec.items[i]);
        selected = i;
        guide.selected();
      }
    });
    const pin = query(".guide-pin"), main = query(".guide-main"), board = query(".guide-compare");
    const jump = i => query(".guide-steps").children[i].click();
    const pair = () => board.querySelectorAll(".guide-value").map(n => n.textContent);
    const reveal = () => main.click();
    guide.open("step", 0);
    R.ok(pin.hidden && board.hidden && query(".guide-answer").hidden, id + " 先提問");
    reveal(); pin.click();
    R.ok(!board.hidden && pin.getAttribute("aria-pressed") === "true", id + " 能釘選實測資料");
    jump(2);
    R.ok(!board.hidden && pair()[1] === "？" && query(".guide-answer").hidden, id + " 揭曉前僅顯示釘選讀數");
    reveal();
    R.ok(pair().every(v => v && !/NaN|undefined|Infinity|—|？/.test(v)) && c.loops.every(l => !l.running), id + " 兩欄可讀並停在指定節點", pair().join(" → "));
    check?.({ jump, pair, reveal, query, guide, c });
    guide.changed();
    R.ok(board.hidden && pin.hidden, id + " 自由操作時不顯示過時比較");
    main.click();
    R.ok(!board.hidden && pair()[1] === "？", id + " 回到示範仍保留釘選並重新提問");
    pin.click();
    R.ok(board.hidden && pin.getAttribute("aria-pressed") === "false", id + " 取消後回到原有儀表");
    reveal(); pin.click(); jump(spec.items.length + 1);
    R.ok(board.hidden && pin.hidden, id + " 歸納時收起比較");
    jump(0); jump(1); reveal();
    R.ok(board.hidden && pin.getAttribute("aria-pressed") === "false", id + " 從頭講解時清空舊釘選");
    pin.click(); query(".guide-toggle").click();
    R.ok(board.hidden && guide.phase() === "", id + " 回普通節點不遮住儀表");
  } finally {
    api.stop?.(); root._plAbort?.abort();
  }
}
compare("gas-laws", ({ jump, pair, reveal, query }) => {
  R.ok(pair().join() === "750 kPa,300 kPa", "等溫比較顯示壓力與單位", pair().join());
  jump(3); reveal();
  R.ok(pair().join() === "750 kPa,188 kPa", "跨步仍保留最初壓力", pair().join());
  query(".guide-quantity").click();
  R.ok(pair().join() === "0.80 L,3.20 L", "改看同一組的體積", pair().join());
});
compare("pendulum", ({ jump, pair, reveal }) => {
  R.ok(pair().join() === "8°,0°", "優先顯示實際有變化的擺角", pair().join());
  jump(3); reveal();
  R.ok(pair().join() === "8°,−8°", "方向改變保留負號", pair().join());
});
compare("uniform-accel", ({ pair }) => R.ok(pair().join() === "0 m,27 m", "取樣時刻之外優先比較位置", pair().join()));
compare("collision2d", ({ pair }) => R.ok(pair()[1].startsWith("1 "), "尚無散射角時比較真實球心距"));
compare("impulse", ({ pair }) => R.ok(pair().join() === "0 N·s,4.800 N·s", "以當前累積衝量取代預定全程值", pair().join()));
compare("inertia", ({ pair }) => R.ok(pair().join() === "1.71 m/s,7.71 m/s", "發射後經過相同時間才比較", pair().join()));
compare("photoelectric", ({ query }) => {
  const titles = query(".guide-pair").querySelectorAll(".guide-condition").map(n => n.textContent);
  R.ok(titles[0].includes("5") && titles[1].includes("8"), "顯示兩組實驗條件", titles.join());
});
compare("bohr-hydrogen", ({ jump, query }) => {
  jump(3);
  const conditions = query(".guide-pair").querySelectorAll(".guide-condition");
  R.ok(conditions[1].textContent.includes("6") && conditions[1].textContent.includes("5"), "高能階自動連動時，條件欄需交代兩個能階");
});
compare("lenz", ({ pair }) => R.ok(pair()[0].startsWith("N") && pair()[1].startsWith("S"), "磁鐵移動時可比較磁極", pair().join()));
compare("geiger-statistics", ({ jump, pair, reveal }) => {
  const original = pair().join();
  jump(3); jump(2); reveal();
  R.ok(pair().join() === original, "回到同一步重用那一批抽樣");
});
if (process.argv.includes("--all")) for (const id of ids) if (!checked.has(id)) compare(id);
R.done();
