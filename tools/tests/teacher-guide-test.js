/* 確認每個節點都有兩語的觀察問題，切換量具或情境再回課堂時仍能得到預定讀數。 */
"use strict";
const vm = require("node:vm"), fs = require("node:fs"), path = require("node:path");
require("./harness.js");
for (const file of ["teacher-index", "teacher-presets", "teacher-moments", "teacher-questions"]) require("../../js/" + file + ".js");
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
R.done();
