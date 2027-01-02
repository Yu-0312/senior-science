/*
 * build-studio-index.js — 立體專題館列表用的輕量索引
 *
 * 列表只需要題名、提問、做法和章節，不需要 226 台器材。這支從實驗台檔和
 * instruments.js 讀出這些文字，寫成 js/missions/studio-index.js（約 45 KB）。
 * 第一次打開列表的人因此不用先下載三個實驗台檔（約 600 KB）。
 *
 * 改了題目後重跑：node tools/build-studio-index.js（build-manifest.js 會一起跑）
 */
"use strict";
const fs = require("node:fs"), path = require("node:path"), vm = require("node:vm");
const ROOT = path.join(__dirname, ".."), OUT = path.join(ROOT, "js/missions/studio-index.js");

function outline(prefix = "") {
  const ctx = vm.createContext({ window: {}, localStorage: { getItem: () => null, setItem() {} } });
  for (const f of ["engine", "catalog", "scene", "studio", "mech-studio", "wave-studio", "em-studio", "instruments"]) {
    vm.runInContext(fs.readFileSync(path.join(ROOT, prefix, "js/missions", f + ".js"), "utf8"), ctx, { filename: f });
  }
  const { catalog, studio } = ctx.window.ProbeLab;
  return Array.from(catalog, ([id]) => {
    const s = studio.labs.get(id), goals = s.stages ? Array.from(s.stages, p => p.goal) : [s.goal];
    if (goals.at(-1) !== s.goal) throw Error(id + " 最後一段的目標和題目的目標不同");
    return [id, s.title, s.question, s.method, s.volume ? 1 : 0, Array.from(s.chapters), goals];
  });
}

function source(rows) {
  return `/* 自動產生，請勿手動編輯：node tools/build-studio-index.js
   Names only, so the hands-on list opens without downloading every instrument. */
(function(S){
  "use strict";
  if(!S)return;
  S.outline=new Map([
${rows.map(r => "    " + JSON.stringify(r)).join(",\n")}
  ].map(([id,title,question,method,volume,chapters,goals])=>[id,{id,title,question,method,
    volume:!!volume,chapters,goal:goals.at(-1),stages:goals.map(goal=>({goal}))}]));
})(window.ProbeLab?.studio);
`;
}

function build() {
  const body = source(outline());
  if (!fs.existsSync(OUT) || fs.readFileSync(OUT, "utf8") !== body) fs.writeFileSync(OUT, body);
  return body;
}
if (require.main === module) console.log("已產生 js/missions/studio-index.js（" + Math.round(Buffer.byteLength(build()) / 1024) + " KB）");
module.exports = { outline, source, build, OUT };
