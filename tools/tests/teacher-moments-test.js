/* 每個實驗的教師節點都能獨立點選，包含依實測關係自動選出的比較點。 */
"use strict";
require("./harness.js");
require("../../js/teacher-presets.js");
require("../../js/teacher-moments.js");
require("../../js/teacher-index.js");
const { entry } = require("../build-teacher-index.js");
const { allIds, reporter } = require("./_lib.js");
const PL = window.PhysicsLab, R = reporter();
document.documentElement.getAttribute = () => "light";
let ctx;
PL._hooks.onBuilt(c => { ctx = c; });
const count = { time: 0, scene: 0, compare: 0 };
const labels = new Map();
let total = 0;
for (const id of allIds(PL)) {
  const root = document.createElement("div");
  root.dataset = { simId: id };
  const api = PL.get(id).build(root);
  const plan = PL.teacherMoments.plan(ctx), issues = [];
  if (!plan || plan.items.length < 2) issues.push("缺少可比較的節點");
  else {
    const { kind, items } = plan;
    items.forEach((m, i) => labels.set("#" + id + "?teach=" + (i + 1), m.label));
    const legacy = PL.teacherPresetsFromComparison.includes(id) ? PL.teacherMoments.plan(ctx, true) : undefined;
    if (JSON.stringify(PL.teacherIndex[id]) !== JSON.stringify(entry(plan, legacy))) issues.push("備課索引過期，請執行 node tools/build-teacher-index.js");
    count[kind]++;
    total += items.length;
    if (new Set(items.map(m => m.label)).size !== items.length) issues.push("名稱重複");
    for (const m of items.slice().reverse()) {
      if (!m.label || !m.note) issues.push("缺少名稱或說明");
      PL.teacherMoments.apply(ctx, m);
      if (ctx.loops.some(l => l.running)) issues.push("跳選後仍播放");
      if (kind !== "compare") continue;
      const v = m.state.get();
      if (m.state.kind === "number" ? !(Math.abs(v - m.value) < 1e-7) : v !== m.value) {
        issues.push(m.label + " 實際值 " + v + "，預期 " + m.value);
      }
    }
  }
  R.ok(!issues.length, id, issues.join("、"));
  api.stop?.();
}
// 示範課的單幕標籤、連結和整堂課的播放順序必須一致，保留有意安排的重複節點。
const html = require("fs").readFileSync(require("path").join(__dirname, "../../lessons.html"), "utf8");
const articles = Array.from(html.matchAll(/<article\b[^>]*>([\s\S]*?)<\/article>/g), m => m[1]);
R.ok(articles.length === window.PhysicsLabCurriculum.modules.length, "每個單元有一堂示範課");
articles.forEach((body, i) => {
  const links = Array.from(body.matchAll(/<li><a [^>]*href="\.\/(#[^"]+)"[^>]*><b>\d+<\/b>\s*([^<]+)<\/a>/g));
  const sequence = body.match(/href="\.\/#prepare\?list=([^"]+)"/);
  const ordered = JSON.stringify(links.map(m => m[1]));
  R.ok(links.length >= 2 && sequence && decodeURIComponent(sequence[1]) === ordered &&
    links.every(m => labels.get(m[1]) === m[2]) && body.includes(window.PhysicsLabCurriculum.modules[i]?.title),
    "示範課 " + (i + 1) + " 的節點、名稱與順序", ordered);
});
console.log("關鍵時刻 " + count.time + "、情境 " + count.scene + "、參數比較 " + count.compare + "，共 " + total + " 個節點");
R.done();
