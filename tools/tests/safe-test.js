/*
 * safe-test.js — 外部輸入的防線（js/safe.js）
 *
 * 這支守的是「網站不會因為一個壞掉的網址或存檔就整個開不起來」。
 * 2026-11 code review 實測到的五種空白頁，每一種都在這裡留一項：
 *
 *   index.html#%E0%A4%A                 → URIError，首頁與實驗頁都不畫
 *   index.html#constructor              → 查到 Object.prototype 上的東西，當成實驗用就壞
 *   localStorage pl-progress = 5        → new Set(5) 丟 TypeError，初始化中斷
 *   localStorage pl-study-plan = {}     → plan.schedule.flatMap 丟 TypeError
 *   匯入一份值不對的存檔                → 以上幾種會被「永久」寫進這台裝置
 *
 * 應用外殼（app.js）本身沒有 Node 測試（它需要真的瀏覽器），所以把會壞的判斷
 * 抽成沒有相依的小函式放在 safe.js，在這裡直接驗；整條流程另由
 * tools/shell-check.js 在瀏覽器裡跑（需要 Playwright，不在 run-all 之列）。
 */
"use strict";
const { reporter } = require("./_lib.js");
const S = require("../../js/safe.js");
const R = reporter();

function fakeStorage(seed) {
  const m = new Map(Object.entries(seed || {}));
  return {
    getItem: k => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => { m.set(k, String(v)); },
    removeItem: k => { m.delete(k); },
    key: i => Array.from(m.keys())[i] || null,
    get length() { return m.size; }
  };
}

R.section("網址的 # 片段");
R.ok(S.hashId("#pendulum") === "pendulum", "一般 id");
R.ok(S.hashId("#%E5%96%AE%E6%93%BA") === "單擺", "百分比編碼照常解開");
R.ok(S.hashId("#pendulum?s=0~2.5_1~3&v=3d:side") === "pendulum", "分享連結的參數不會被當成 id 的一部分");
R.ok(S.hashId("#%E0%A4%A") === "", "格式壞掉的編碼回空字串，不丟例外");
R.ok(S.hashId("#%") === "" && S.hashId("") === "" && S.hashId(null) === "", "空的、只有 % 的都安全");

R.section("分鏡連結");
const pair = S.frameLink("#prepare?pair=photoelectric.3.1.both");
R.ok(!pair.focus,"一般對照保持原比例");
for (const mode of ["15","both"]) {
  const zoom = S.frameLink("#prepare?pair=freefall.2.3."+mode+".z5.0.1000")?.focus;
  R.ok(zoom?.zoom===5 && zoom.x===0 && zoom.y===1,"可還原放大位置 "+mode);
}
for (const v of ["z0.500.500","z6.500.500","z2.1001.0","z2.-1.500","z3.20","z2.0.1.0","z2.000.0"])
  R.ok(!S.frameLink("#prepare?pair=pendulum.1.2.both."+v),"忽略異常的放大位置 "+v);
R.ok(pair.id==="photoelectric" && pair.first===2 && pair.second===0 && pair.both, "保留順序與並排");
for (const v of [0, 32, 100]) R.ok(S.frameLink("#prepare?pair=work-energy.1.2."+v).split===v, "分界 "+v);
for (const v of ["x.1.1","x.1.0","x.0.3","x.1.2.000","x.1.2.1000","x.1.2.both&s=1","../x.1.2","%2fx.1.2","x.1.2.-1","toString.1.2"])
  R.ok(!S.frameLink("#prepare?pair="+v),"忽略不完整或超界的分鏡 "+v);

R.section("以 id 查表");
{
  const byId = S.dict();
  byId.pendulum = 1;
  const bad = ["constructor", "toString", "__proto__", "hasOwnProperty", "valueOf"].filter(k => byId[k] !== undefined);
  R.ok(bad.length === 0, "原型上的名字查不到東西", bad.join(", "));
  R.ok(byId.pendulum === 1, "自己放的查得到");
}

R.section("localStorage 的形狀不對時");
{
  const store = S.makeStore(() => fakeStorage({
    "pl-progress": "5", "pl-practice-done": "{\"a\":1}", "pl-ok": "[\"a\",\"b\",3]",
    "pl-answers": "[1,2]", "pl-broken": "{not json", "pl-null": "null"
  }));
  R.ok(Array.isArray(store.strings("pl-progress")) && store.strings("pl-progress").length === 0, "數字當成空陣列（new Set 不會丟例外）");
  R.ok(store.strings("pl-practice-done").length === 0, "物件當成空陣列");
  R.ok(store.strings("pl-ok").join() === "a,b", "陣列裡不是字串的項目濾掉");
  R.ok(Object.keys(store.object("pl-answers")).length === 0, "陣列不當成物件");
  R.ok(store.get("pl-broken", "d") === "d" && store.get("pl-null", "d") === "d" && store.get("pl-none", "d") === "d", "壞掉的 JSON、null、不存在都回預設值");
  let threw = false;
  try { new Set(store.strings("pl-progress")); } catch (e) { threw = true; }
  R.ok(!threw, "new Set(store.strings(…)) 一定成功");
}
{
  // Safari 封鎖儲存空間時，連讀取 localStorage 這個屬性都會丟例外
  const store = S.makeStore(() => { throw new Error("SecurityError"); });
  let threw = false, v;
  try { v = [store.get("k", 1), store.set("k", 2), store.strings("k").length, store.keys("pl-").length]; store.remove("k"); } catch (e) { threw = true; }
  R.ok(!threw && v[0] === 1 && v[1] === false && v[2] === 0 && v[3] === 0, "儲存空間不能用時全部安靜地退回預設值");
}
{
  const store = S.makeStore(() => fakeStorage({ "pl-a": "1", "other": "2", "pl-b": "3" }));
  R.ok(store.keys("pl-").sort().join() === "pl-a,pl-b", "keys(prefix) 只列出自己的鍵");
}

R.section("學習計劃");
{
  const known = id => id !== "gone";
  R.ok(!S.cleanPlan({ startDate: "2026-02-29", schedule: [{}] }) && !S.cleanPlan({ startDate: "2026-13-01", schedule: [{}] }),
    "不合法的日曆日期不能變成隔月或第 NaN 天");
  R.ok(S.cleanPlan({ days: 3 }, known) === null, "沒有 schedule 的當成沒有計劃");
  R.ok(S.cleanPlan("x", known) === null && S.cleanPlan(null, known) === null && S.cleanPlan([], known) === null, "不是物件的當成沒有計劃");
  R.ok(S.cleanPlan({ startDate: "昨天", schedule: [{ ids: ["a"] }] }, known) === null, "日期格式不對的當成沒有計劃");
  const p = S.cleanPlan({
    startDate: "2026-11-13", days: 9999, minutes: "30",
    schedule: [{ day: 1, ids: ["a", "gone", 7] }, null, { ids: "abc" }]
  }, known);
  R.ok(!!p && p.schedule.length === 3, "壞掉的那幾天留著位置（天數不能位移）");
  R.ok(p.schedule[0].ids.join() === "a" && p.schedule[1].ids.length === 0 && p.schedule[2].ids.length === 0, "已下架或不是字串的 id 濾掉");
  R.ok(p.days === 366 && p.minutes === 35 && p.totalTasks === 1, "天數、分鐘、總數都夾回合理範圍", p.days + " / " + p.minutes + " / " + p.totalTasks);
  let threw = false;
  try { p.schedule.flatMap(d => d.ids); } catch (e) { threw = true; }
  R.ok(!threw, "清過的計劃可以直接 flatMap");
}

R.section("各實驗的步驟與成績");
{
  const raw = JSON.stringify({ pendulum: { s: "use", d: ["why", "use", "unknown"], r: 2, n: 3 },
    gas: { s: "constructor", d: 1 }, impulse: { s: "try", d: "use", r: 9, n: 2 }, ohms: null });
  const paths = S.makeStore(() => fakeStorage({ "pl-path": raw })).object("pl-path");
  R.ok(paths.pendulum.d.join() === "why,use" && paths.pendulum.r === 2 && paths.pendulum.n === 3,
    "同一份存檔中正常的作業結果不受影響");
  R.ok(!paths.gas && !paths.ohms && !paths.impulse.d.length && !paths.impulse.n, "錯誤的欄位不能算做已交作業");
  R.ok(!S.saveEntryOk("pl-path", '{"pendulum":{"d":5}}') && S.saveEntryOk("pl-path", raw),
    "全部無效的步驟不匯入，部分損壞時仍可讀取其他實驗");
}
R.section("匯入存檔逐筆檢查");
{
  const good = [
    ["pl-path-use-pendulum", '"pendulum-q2"'], ["pl-path-use-gas", '"gas-num"'],
    ["pl-path-use-pendulum", '"challenge"'], ["pl-path-use-gas", '"exam"'],
    ["pl-path-try-pendulum", '{"slider":"擺長","from":0.1,"to":2,"lo":0.2,"hi":0.5}'],
    ["pl-path-number-pendulum", '{"seed":"4294967295","value":"１.５×10⁻²"}'],
    ["pl-path-number-gas", '{"seed":"0","value":"−1.5e-"}'],
    ["pl-review", '{"pendulum-q0":{"d":"2028-02-29","n":1}}'],
    ["pl-checkpoint-shm", '{"score":2,"total":3,"firstScore":1,"missed":[2]}'],
    ["pl-checkpoint-shm", '{"score":null,"skipped":true}'],
    ["pl-lab-v1", '{"v":1,"items":[{"id":"i1","type":"ball"}],"wires":[]}'],
    ["pl-record-pendulum:zh-Hant", '[{"sig":"擺長|週期","s":[1],"r":[2.007]}]'],
    ["pl-numeric-pendulum", "2"],
    ["pl-view3d", "2d"], ["pl-view3d", "3d"],
    ["pl-progress", "[\"pendulum\"]"], ["pl-practice-done", "[]"], ["pl-practice-answers", "{\"pendulum-q0\":1}"],
    ["pl-theme", "\"dark\""], ["pl-seed", "12345"], ["pl-demo-mode", "1"], ["pl-reflection-pendulum", "\"擺長越長週期越長\""],
    ["pl-checkpoint-shm", "{\"score\":2,\"total\":3}"], ["pl-record-pendulum", "[]"], ["pl-last-viewed", "\"pendulum\""],
    ["pl-study-plan", JSON.stringify({ startDate: "2026-11-13", days: 1, minutes: 30, schedule: [{ day: 1, ids: ["pendulum"] }] })]
  ];
  const rejected = good.filter(([k, v]) => !S.saveEntryOk(k, v)).map(x => x[0]);
  R.ok(rejected.length === 0, "正常的存檔 " + good.length + " 筆全部放行", rejected.join(", "));

  const bad = [
    ["pl-path-use-pendulum", '"spring-q2"'], ["pl-path-use-gas", '"gas-unknown"'],
    ["pl-path-try-pendulum", '{"slider":"擺長","from":0.1,"to":2,"lo":1,"hi":0.5}'],
    ["pl-path-number-pendulum", '{"seed":"4294967296","value":"0.3"}'],
    ["pl-path-number-pendulum", '{"seed":"0","value":"字串"}'], ["pl-path-number-gas", "1"],
    ["pl-review", '{"pendulum-q0":{"d":"2027-02-29","n":1}}'], ["pl-review", '{"pendulum-q1":7}'],
    ["pl-checkpoint-shm", '{"score":1,"total":3,"missed":[1,1]}'],
    ["pl-checkpoint-shm", '{"score":2,"total":3,"missed":[3]}'],
    ["pl-checkpoint-shm", '{"score":2,"total":3,"firstScore":4,"missed":[]}'],
    ["pl-lab-v1", '{"items":5}'], ["pl-lab-v1", '{"items":[null]}'],
    ["pl-record-pendulum:ja", "[{}]"], ["pl-numeric-pendulum", '"test"'],
    ["pl-view3d", "42"],
    ["pl-progress", "5"], ["pl-progress", "[1,2]"], ["pl-practice-done", "\"x\""], ["pl-practice-answers", "[]"],
    ["pl-study-plan", "{\"days\":3}"], ["pl-theme", "\"pink\""], ["pl-seed", "\"abc\""], ["pl-demo-mode", "yes"],
    ["pl-reflection-x", "{}"], ["pl-anything", "{oops"], ["other-key", "1"], ["pl-", "1"],
    ["pl-<img src=x>", "1"], ["pl-big", "\"" + "x".repeat(600 * 1024) + "\""], ["pl-progress", 5]
  ];
  const leaked = bad.filter(([k, v]) => S.saveEntryOk(k, v)).map(x => x[0] + "=" + String(x[1]).slice(0, 12));
  R.ok(leaked.length === 0, "會讓網站開不起來的 " + bad.length + " 筆全部擋下", leaked.join(" | "));
}

{
  const read=extra=>S.questionLink("#pendulum?step=use&"+extra,"pendulum");
  R.ok(read("q=pendulum-w0")?.key==="pendulum-w0"&&read("q=exam")?.key==="exam","題目連結保留穩定代號");
  R.ok(read("q=pendulum-num&seed=0")?.seed===0&&read("q=pendulum-num&seed=4294967295")?.seed===4294967295,"計算題變體含端點");
  R.ok(["q=pendulum-num","q=pendulum-num&seed=1.5","q=projectile-w0","q=pendulum-num&seed=-2","q=pendulum-num&seed=4294967296",
    "q=pendulum-num&seed=42&seed=0","q=exam&q=challenge"].every(x=>read(x)===null),"拒絕重複或跨題的參數");
  const p={slider:"m",readout:"T",conditions:"[]",from:0,to:4,lo:1,hi:3,
    left:{x:1,y:1,text:"1",unit:"s"},right:{x:3,y:2,text:"2",unit:"s"}};
  const accept=pair=>S.saveEntryOk("pl-path-pair-pendulum",JSON.stringify(pair));
  R.ok(accept(p)&&!accept({...p,lo:3})&&!accept({...p,right:null})&&!accept({...p,middle:{...p.left,x:5}}),
    "驗證兩筆量測的輸入、讀數和轉折範圍");
}

R.done();
