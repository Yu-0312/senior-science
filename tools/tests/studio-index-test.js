/*
 * studio-index-test.js — 立體專題館列表的輕量索引
 *
 * 列表頁只載入題名、提問、做法和章節（js/missions/studio-index.js），不載入器材。
 * 改了題目卻沒有重跑產生器，列表和題目就會對不起來。
 */
"use strict";
const fs = require("node:fs"), path = require("node:path"), vm = require("node:vm");
const { reporter } = require("./_lib.js");
const { outline, source, OUT } = require("../build-studio-index.js");
const R = reporter(), ROOT = path.join(__dirname, "../..");

const rows = outline();
R.ok(rows.length === 226, "226 題都在索引裡");
R.ok(fs.readFileSync(OUT, "utf8") === source(rows), "studio-index.js 是最新的", "改了題目要重跑 node tools/build-studio-index.js");
R.ok(rows.every(([, title, question, method, , chapters, goals]) => title && question && method && chapters.length && goals.every(Boolean)),
  "每題都有題名、提問、做法、章節和目標");

// The Japanese list is translated from the same file. Compare it with the
// Japanese instruments, so one string cannot be translated in two ways.
const box = { window: { ProbeLab: { studio: {} } } };
vm.runInNewContext(fs.readFileSync(path.join(ROOT, "ja/js/missions/studio-index.js"), "utf8"), box);
const ja = [...box.window.ProbeLab.studio.outline.values()]
  .map(s => [s.id, s.title, s.question, s.method, s.volume ? 1 : 0, [...s.chapters], Array.from(s.stages, p => p.goal)]);
const want = outline("ja"), off = want.filter((r, i) => JSON.stringify(r) !== JSON.stringify(ja[i])).map(r => r[0]);
R.ok(off.length === 0, "日文索引和日文題目一致", off.slice(0, 6).join("、"));

const page = fs.readFileSync(path.join(ROOT, "missions.html"), "utf8");
const list = page.match(/<template id="list-scripts">([\s\S]*?)<\/template>/)?.[1] || "";
R.ok(/studio-index\.js/.test(list) && !/-studio\.js|instruments\.js|-scene\.js/.test(list), "列表頁不載入器材");
R.done();
