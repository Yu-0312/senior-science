// #105 水浴是否定溫：冷卻接力賽的兩個水浴都用「樣本與水浴的溫差每段減半」
// 的模型，這只有在水浴溫度不變時才成立。冰水浴靠熔冰吸熱（潛熱）成立，
// 是物理事實；室溫浴槽沒有冰也沒有恆溫器，溫度固定只是「水量遠多於樣本」
// 的近似，說明文字不能把它寫成無條件的事實。不需要 DOM 或渲染器。
"use strict";
const fs = require("node:fs"), vm = require("node:vm"), path = require("node:path"), assert = require("node:assert/strict");
const { reporter } = require("./_lib.js");
const R = reporter();
const root = path.join(__dirname, "../..");

function load(prefix) {
  const studio = {};
  const ctx = vm.createContext({ window: { ProbeLab: { studio } } });
  const file = path.join(root, prefix, "js/missions/part-notes.js");
  vm.runInContext(fs.readFileSync(file, "utf8"), ctx, { filename: file });
  const names = studio.partNames.get("newton-cooling");
  const notes = studio.notes.get("newton-cooling");
  // Part order follows the initial 3D view and is shared by both languages,
  // but the labels themselves are translated in ja/.
  assert.equal(names.length, 4, prefix + " newton-cooling part count");
  return { ice: notes[0], room: notes[1] };
}

const zh = load("");
R.ok(zh.room && zh.ice, "newton-cooling 有冰水浴槽與室溫浴槽的說明");
R.ok(zh.ice.includes("熔冰") && zh.ice.includes("零度"),
  "冰水浴槽說明把 0°C 歸因於熔冰吸熱", zh.ice);
R.ok(zh.ice.includes("樣本放出的熱"),
  "冰水浴槽說明指出吸收的是樣本放出的熱（能量守恆）");
R.ok(zh.room.includes("近似"),
  "室溫浴槽說明把固定溫度講成近似，而不是無條件的事實", zh.room);
R.ok(zh.room.includes("樣本放出的熱") && zh.room.includes("遠多於樣本"),
  "室溫浴槽說明寫出近似的依據：槽內水量遠多於樣本，放熱對水溫影響可忽略");

// 舊版把「右槽維持在室溫」當事實寫，且沒有講近似——不能回來。
R.ok(!/右槽維持在室溫。/.test(zh.room) && !/冰水把左槽維持在零度。/.test(zh.ice),
  "舊的無條件說法已移除");

// 日文詞條：新句子必須有翻譯，舊句子不能留在詞條裡。
const ja = JSON.parse(fs.readFileSync(path.join(root, "i18n/ja.json"), "utf8"));
const oldIce = "冰水把左槽維持在零度。樣本進槽時和冰水相差幾度，會影響它降溫多快。";
const oldRoom = "右槽維持在室溫。樣本轉入前，先比對兩者的溫度，還有熱會傳遞嗎？";
R.ok(ja[zh.ice] !== undefined, "i18n/ja.json 有冰水浴槽新句的日文");
R.ok(ja[zh.room] !== undefined, "i18n/ja.json 有室溫浴槽新句的日文");
R.ok(ja[oldIce] === undefined && ja[oldRoom] === undefined, "i18n/ja.json 沒有殘留舊句");

// 生成後的日文版也要帶著近似說法。
const jn = load("ja");
R.ok(jn.room !== zh.room && jn.room.includes("近似"),
  "ja/ 的室溫浴槽說明也有近似說法", jn.room);
R.ok(jn.ice.includes("氷") || jn.ice.includes("溶ける"),
  "ja/ 的冰水浴槽說明歸因於熔冰", jn.ice);

R.done();
