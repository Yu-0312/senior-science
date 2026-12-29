// 用實際的提示與記錄函式測試純資料邏輯。操作與續玩流程另見 tools/duo-explore-check.js。
"use strict";
const fs = require("node:fs"), path = require("node:path"), vm = require("node:vm");
const { reporter } = require("./_lib");
const progress = require("../../js/duo-progress");
const R = reporter(), file = path.join(__dirname, "../../duo/duo.js");
const source = fs.readFileSync(file, "utf8");
const api = vm.createContext({ progress });
for (const name of ["readEvidence", "settingText", "trialCoach", "hasReading", "observationLog", "quizHints"]) {
  const start = source.indexOf("  function " + name + "(");
  if (start === -1) throw Error(name);
  vm.runInContext(source.slice(start, source.indexOf("\n  }", start) + 4), api, { filename: file });
}
R.section("由實測結果縮小區間");
const coach = (direction, initial) => api.trialCoach({ targetValue: 10, rel: { direction } }, { label: "x", initial: 1 }, initial);
const inverse = coach("down", 20);
R.ok(inverse.hint(2).includes("往大的方向") && coach("up", 20).hint(2).includes("往小的方向"), "反向與正向不同");
inverse.record(8, 6, false);
R.ok(inverse.change === "越過目標" && !inverse.best, "試讀可找區間，不算自己嘗試");
inverse.record(3, 11, true);
inverse.record(6, 8, true);
R.ok(inverse.best.pos === 3 && inverse.hint(3).includes("3 ～ 6"), "保留最接近的手動點，同時縮小上下界");
inverse.record(5, NaN, true);
R.ok(inverse.best.pos === 3 && inverse.change === "越過目標", "忽略無效讀數");
inverse.reset();
R.ok(!inverse.best && !inverse.change && !inverse.hint(3).includes("～"), "重設清除舊趨勢與舊區間");
R.ok(coach("peak", 2).hint(2).includes("兩端"), "非單調模型避免單向建議");

R.section("動手實驗與證據存檔");
const log = api.observationLog("速度");
R.ok(!log.record("—", false) && !api.hasReading("—"), "尚未達標不產生結論");
log.pin("3 m/s");
log.record("6 m/s", true);
const evidence = { ...log.record("8 m/s", true), at: 2, forecast: "預測" };
R.ok(evidence.rows.map(r => r[1]).join() === "—,3 m/s,6 m/s,8 m/s", "達標後再操作，保留起點、手記、首筆達標與新讀數");
R.ok(log.record("—", false).rows.at(-1)[1] === "6 m/s", "後續未發射或未量測不覆寫已達標的資料");
log.pin("4 m/s");
R.ok(log.record("4 m/s", false).rows.map(r => r[0]).join() === "起點,達標,我記下的", "達標後手動記錄按順序列出");
R.ok(api.readEvidence(evidence, 3)?.rows.length === 4 && !api.readEvidence(evidence, 1), "有效證據可續看，未達步數不能提前揭示");
R.ok(!api.readEvidence(null, 2) && !api.readEvidence({ ...evidence, rows: [["a"], ["b"]] }, 2) &&
  !api.readEvidence({ ...evidence, forecast: {} }, 2), "沒有或破損的選用欄位獨立略過");
const trial = api.observationLog("光子能量");
const sample = {rows:[["FM","4.11×10⁻⁷"],["綠光","2.26"],["X 光","24738.06"]]};
R.ok(!trial.record("否",false,sample), "只看得到表格，仍須由模型確認實際取樣");
trial.pin("否");
const capture = trial.record("是",true,sample);
sample.rows[0][1] = "已重設";
R.ok(capture.rows.length === 3 && trial.record("否",false).rows[0][1] === "4.11×10⁻⁷" &&
  capture.memo.endsWith("否"), "首次達成時的三筆取樣和自選手記分開保存");
R.ok(!api.observationLog("光子能量").record("否",false), "新一輪沒有上次的證據");

R.section("錯題分層提示");
const num = value => api.quizHints({ numeric: true, answer: 100, tolerance: .03 }, value);
R.ok(num("−100")[0].includes("正負") && num("1e4")[0].includes("數量級"), "辨別方向與量級");
R.ok(num("95")[0].includes("偏低") && num("104")[1].includes("四捨五入"), "接近容差時提醒保留小數");
const table = { head: ["x", "y"], rows: [["1", "40"], ["2", "？"], ["3", "12"]], ask: 1 };
const hints = api.quizHints({ table });
R.ok(hints[1].includes("40") && hints[1].includes("12"), "插值以問號兩側的實測結果作提示");
R.done();
