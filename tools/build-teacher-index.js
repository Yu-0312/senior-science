#!/usr/bin/env node
/* 只在建置時執行實驗。備課時查表，不需下載每個實驗或建立 226 個畫布。 */
"use strict";
const fs = require("fs");
const path = require("path");

function entry(plan, legacy) {
  // 情境直接讀 teacher-presets，參數比較的共通講解直接讀課程。
  if (plan.kind === "scene") return { kind: plan.kind, legacy: legacy?.items.map(m => m.label) };
  return {
    kind: plan.kind, title: plan.title,
    steps: plan.items.map(m => plan.kind === "time" ? [m.label, m.note] : [m.label])
  };
}
module.exports = { entry };

if (require.main === module) {
  process.chdir(path.join(__dirname, ".."));
  require("./tests/harness.js");
  require("../js/teacher-presets.js");
  require("../js/teacher-moments.js");
  const PL = window.PhysicsLab;
  document.documentElement.getAttribute = () => "light";
  let ctx;
  PL._hooks.onBuilt(c => { ctx = c; });
  const ids = require("./tests/_lib.js").allIds(PL);
  const rows = ids.map(id => {
    const root = document.createElement("div");
    root.dataset = { simId: id };
    const api = PL.get(id).build(root);
    const data = entry(PL.teacherMoments.plan(ctx), PL.teacherPresetsFromComparison.includes(id) ? PL.teacherMoments.plan(ctx, true) : undefined);
    api.stop?.();
    return "  " + JSON.stringify(id) + ": " + JSON.stringify(data);
  });
  const js = "/* tools/build-teacher-index.js 產生。 */\nwindow.PhysicsLab.teacherIndex = {\n" + rows.join(",\n") + "\n};\n";
  fs.writeFileSync("js/teacher-index.js", js);
  console.log("已產生備課索引，共 " + rows.length + " 個實驗");
  process.exit(0);
}
