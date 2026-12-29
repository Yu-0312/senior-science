// 關卡進度可攜資料契約。完整的作答與重開流程由 tools/duo-check.js 驗收。
"use strict";
const { reporter } = require("./_lib");
const { question, identity, read, snapshot, parse, within } = require("../../js/duo-progress");
const R = reporter();
R.section("數值輸入");
for (const [s, n] of [["０．２５", .25], ["−.8", -.8], [" 1,200.3 ", 1200.3], ["+3.2E-3", .0032], ["0", 0]]) R.ok(parse(s) === n, s);
for (const s of ["", " ", "-", "1/2", "12mm", "1,2", "1.3.4", "1 2", "2e", "1e600", "0x12"]) R.ok(parse(s) === null, JSON.stringify(s) + " 不當成答案");
R.ok(within(20.6, 20, .03) && !within(20.600001, 20, .03) && !within(1e-12, 1e-14, .03), "誤差邊界與極小量");
R.section("補答、數據表與續玩");
const data = { kind: "data", title: "讀表", prompt: "比較", options: ["較大", "較小"], correct: 1,
  table: { head: ["x", "y"], rows: [["1", "3"], ["2", "？"]], ask: 1 } };
const calc = { kind: "calc", title: "計算", prompt: "代入", numeric: true, answer: 1.25, tolerance: .03, unit: "s", retry: true };
const lab = { kind: "lab", test() { throw Error("不執行存檔函式"); } };
const state = { phase: "answer", current: data, queue: [lab, calc], answered: 1, total: 4, mistakes: 1, combo: 0,
  firstSeen: 1, firstRight: 0, predictionPick: 1, selected: 0, token: "run" };
const run = snapshot(state, 1), key = q => identity("a", q);
R.ok(run && run.queue[0].table.ask === 1 && run.selected === 0, "首選與問號欄位都還在");
R.ok(run && JSON.stringify(run.queue[1]) === '{"kind":"lab"}', "實驗台只留位置，由當前模型重建");
R.ok(run && run.queue[2].retry && run.predictionPick === 1, "補題及預測不丟失");
R.ok(key(data) === key({...data, options: [...data.options].reverse(), correct: 0}), "選項重排後仍是同題");
R.ok(key(data) !== key({...data, table: {...data.table, rows: [["2","5"]]}}), "同題幹不同表格要分開記錄");
R.ok(key(calc) !== key({...calc, answer: 5}), "不同參數分開記錄");
R.ok(!question({...data, correct: -1}) && !question({...calc, tolerance: 0}) && !question({...calc, answer: Infinity}), "拒絕壞答案");
R.ok(!question({...data, table: {head:["x"], rows:[[]]}}), "拒絕破損的表格");
R.ok(!read({ ...run, firstRight: 2 }) && !read({ ...run, total: 7 }) && !read({ ...run, queue: [null, data, lab] }), "拒絕不一致的進度");
R.ok(read({ ...run, selected: 9 }).selected === null, "選項越界清成未選");
R.ok(snapshot({...state, current: calc, selected: "0.00"}, 1).selected === "0.00", "數字草稿不改寫");
const end = snapshot({...state, phase: "result", answered: 4, queue: [], feedback: {mode: "good", title: "正確", text: "說明", prompt: "代入"}}, 2);
R.ok(end && read(JSON.parse(JSON.stringify(end))).result.text === "說明", "最後一題回饋保留到確認後才結算");
R.ok(!read({...end, phase: "answer"}) && !read({...end, result: null}), "不接受空白畫面");
R.section("回實驗台的暫存與舊題");
const scenario = {kind:"scenario", title:"情境題", prompt:"調哪一格？", options:["高","低"], correct:0,
  canPeek:true, comparison:{s:1234, r:774, x:Infinity}};
const review = snapshot({...state, current:scenario, attempt:[3, 0, "model", 0.45]}, 2);
R.ok(read(JSON.parse(JSON.stringify(review))).attempt?.[3] === .45 &&
  !("comparison" in review.queue[0]), "恢復本題控制值，拒收存檔指定的模型起點");
R.ok(!read({...run, attempt:[1]})?.attempt && !read({...end, attempt:[1]})?.attempt,
  "一般題、已作答結果不攜帶試驗暫存");
R.ok([null, [], [1,Infinity], [NaN], [["x"]], ["a".repeat(257)], new Array(65).fill(1)].every(attempt => {
  const next = read({...review, attempt});
  return next?.queue[0].canPeek && !next.attempt;
}), "缺少或損壞的操作草稿仍可開啟原來題目");
R.done();
