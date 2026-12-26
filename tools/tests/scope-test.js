/*
 * scope-test.js — 考試範圍（js/exam-curriculum.js 的 SCOPES）
 *
 * 學測考必修，分科考必修加選修，這張表決定目錄、下一個實驗、每日計劃和標籤。
 * 新增實驗忘了歸類、同一個實驗歸了兩次，或首頁「國中到大學」把高中的內容放進國中，都會在這裡被擋下來。
 */
"use strict";
const { ROOT } = require("./harness.js");
const fs = require("fs"), path = require("path");
const { reporter } = require("./_lib.js");
const C = window.PhysicsLabCurriculum, R = reporter();
const ids = C.modules.flatMap(m => m.experiments.map(e => e.id)), read = f => fs.readFileSync(path.join(ROOT, f), "utf8");
const list = a => a.slice(0, 8).join("、") + (a.length > 8 ? "…共 " + a.length + " 個" : "");

R.section("每個實驗都歸到一個範圍");
const table = [...read("js/exam-curriculum.js").split("const SCOPES = {")[1].split("};")[0].matchAll(/"([^"]+)"/g)].flatMap(m => m[1].split(" "));
const missing = ids.filter(id => !C.scopeOf(id)), twice = table.filter((id, i) => table.indexOf(id) !== i), unknown = table.filter(id => !ids.includes(id));
R.ok(!missing.length, ids.length + " 個實驗都有範圍", missing.length ? list(missing) + "（在 js/exam-curriculum.js 的 SCOPES 補上）" : "");
R.ok(!twice.length && !unknown.length, "沒有重複，也沒有不存在的實驗", list(twice.concat(unknown)));

R.section("範圍之間的關係");
const of = kind => ids.filter(id => C.scopeOf(id).fits(kind)), gsat = of("gsat"), ast = of("ast"), junior = of("junior"), extra = of("extra");
R.ok(gsat.every(id => ast.includes(id)), "學測範圍的，分科也都考");
R.ok(!extra.some(id => ast.includes(id) || junior.includes(id)) && extra.every(id => !C.scopeOf(id).books.length), "課外延伸的不算在任何一份考試範圍裡");
R.ok(ids.every(id => ["gsat", "ast", "junior", "extra"].some(k => C.scopeOf(id).fits(k)) && C.scopeOf(id).fits("")), "每個實驗在「全部」和至少一種範圍裡找得到");
R.ok(gsat.length >= 35 && ast.length >= 140 && junior.length >= 60, "學測 " + gsat.length + "、分科 " + ast.length + "、國中 " + junior.length + "、延伸 " + extra.length);

R.section("首頁「國中到大學」和這張表說的一樣");
const off = [];
C.learningPaths.forEach(p => p.stages.forEach(s => {
  if (!s.ids.length) off.push(p.id + " 的「" + s.level + "」是空的");
  s.ids.forEach(id => {
    const k = C.scopeOf(id), want = { junior: k && k.fits("junior"), senior: k && k.fits("ast"), university: k && k.kind === "extra" }[s.kind];
    if (!want) off.push(id + " 不該放在「" + s.level + "」");
  });
}));
R.ok(!off.length, "每一站的實驗都符合學段", list(off));

R.section("模組寫的冊別");
const wrong = [];
C.modules.forEach(m => {
  const n = {}; m.experiments.forEach(e => C.scopeOf(e.id).books.forEach(b => { n[b] = (n[b] || 0) + 1; }));
  const said = m.track.replace(/、([ⅠⅡⅢⅣⅤ])/g, " · 選修物理$1").split(" · ");
  said.forEach(b => { if (!n[b]) wrong.push(m.title + " 沒有「" + b + "」的實驗"); });
  Object.keys(n).filter(b => b !== "國中自然" && !said.includes(b) && n[b] > m.experiments.length / 4).forEach(b => wrong.push(m.title + " 有 " + n[b] + " 個「" + b + "」卻沒寫"));
});
R.ok(!wrong.length, "12 個模組的冊別和裡面的實驗對得上", list(wrong));

R.section("選單");
const app = read("js/app.js"), html = read("index.html"), kinds = Object.keys(new Function("return " + app.match(/SCOPE_KINDS = (\{[^}]*\})/)[1])());
const menus = [...html.matchAll(/<select class="scope-select"[\s\S]*?<\/select>/g)].map(m => [...m[0].matchAll(/value="([^"]*)"/g)].map(x => x[1]));
R.ok(menus.length === 2 && menus.every(v => v.join() === [""].concat(kinds).join()), "兩個「範圍」選單和程式認得的一樣");
R.ok(!/FLAT\[[^\]]*(order|[-+] 1)/.test(app), "前後一個一律走 near()，不會跳到範圍外");
R.done();
