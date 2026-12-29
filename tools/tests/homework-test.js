/*
 * homework-test.js — 老師出作業（js/homework.js）
 *
 * 連結裡只有實驗的代號，沒有帳號也沒有伺服器，所以連結壞掉、被截斷、被亂改都要好好說清楚，不能停在空白頁。
 * 瀏覽器裡真的走一遍（挑實驗、開連結、做完、複製結果）在 tools/shell-check.js。
 */
"use strict";
const { ROOT } = require("./harness.js");
const fs = require("fs"), path = require("path");
const { reporter } = require("./_lib.js");
const PL = window.PhysicsLab, C = window.PhysicsLabCurriculum, R = reporter();
new Function("window", "document", "location", "navigator", "URLSearchParams", "setTimeout", fs.readFileSync(path.join(ROOT, "js/homework.js"), "utf8"))(window, document, { hash: "" }, {}, URLSearchParams, setTimeout);
const byId = Object.create(null); C.modules.forEach(m => m.experiments.forEach(exp => { byId[exp.id] = { exp, mod: m }; }));
const mem = {}, store = { get: (k, d) => (k in mem ? mem[k] : d), set: (k, v) => { mem[k] = v; }, remove: k => { delete mem[k]; }, object: k => Object.assign({}, mem[k] || {}) };
const H = window.PhysicsLabHomework({ $: () => null, el: PL.el, byId, store, base: () => "https://x.test/", minutes: n => n * 8, setCatalogView() {}, needQr: () => Promise.resolve() });
const text = n => (n._text || n.textContent || "") + (n.children || []).map(text).join(" ");
const page = (hw, linked) => { const root = document.createElement("div"); H.view(root, hw, linked); return root; };

R.section("連結");
const link = H.linkOf(["pendulum", "newton2", "ohms"], "第三章 練習"), back = H.parse(link.slice(link.indexOf("#")));
R.ok(back.ids.join() === "pendulum,newton2,ohms" && back.name === "第三章 練習", "做成連結再打開，實驗、順序、名稱都一樣", link);
R.ok(H.parse("#hw?l=pendulum.nope.pendulum.constructor.ohms").ids.join() === "pendulum,ohms", "不認得的、重複的代號略過");
R.ok(H.parse("#hw?l=") === null && H.parse("#hw?l=nope") === null && H.parse("#hw?x=1") === null && H.parse("#hw?l=%E0%A4%A") === null, "沒有一個認得的實驗就當成壞掉的連結");
R.ok(H.parse("#hw?l=" + Object.keys(byId).join(".")).ids.length === 30, "最多 30 個實驗");
R.ok(H.parse("#hw?l=ohms&n=" + encodeURIComponent("長".repeat(80))).name.length === 24, "名稱太長會截短");

R.section("學生看到的頁面");
R.ok(/連結不完整/.test(text(page(null, true))) && /沒有作業/.test(text(page(null, false))), "連結壞掉、還沒有作業，說的是不一樣的話");
const hw = { ids: ["pendulum", "newton2"], name: "" };
R.ok(/還有 2 個/.test(text(page(hw))) && !/把結果交給老師/.test(text(page(hw))), "剛打開：還有兩個，還不用交");
mem["pl-path"] = { pendulum: { s: "use", d: ["try", "why", "use"], r: 2, n: 3 } };
const half = page(hw), out = half.querySelectorAll(".hw-out")[0];
R.ok(/還有 1 個/.test(text(half)) && /接著做/.test(text(half)) && /題目答對 2 \/ 3/.test(text(half)), "做了一個：接著做下一個，答對幾題寫在後面");
R.ok(/單擺：做完，題目答對 2\/3/.test(out.value) && /還沒做/.test(out.value) && /^物理作業\n/.test(out.value), "交給老師的文字：做完的和沒做的都列出來", out.value.replace(/\n/g, " ⏎ "));
mem["pl-path"].newton2 = { s: "use", d: ["use"] };
const done = page(hw);
R.ok(/全部做完了/.test(text(done)) && !done.querySelectorAll(".hw-go").length && done.querySelectorAll(".hw-hand")[0].open, "全部做完：結果直接攤開");
R.section("部分有效的舊作業");
const mixed = H.parse("#hw?l=pendulum.unknown.newton2.unknown2&n=A");
const partial = page(mixed, true), warning = partial.querySelector(".hw-link-warning").textContent;
R.ok(mixed.ids.join() === "pendulum,newton2" && partial.querySelector("progress").max === 2 &&
  partial.querySelector("progress").value === 2 && !text(partial).includes("全部做完了") &&
  /原連結共 4 項/.test(warning) && /2 項無法辨識（序號 2、4）/.test(warning),
  "保留能做的兩項，告知另兩個序號失效，不能當成全部做完");
R.ok(partial.querySelectorAll(".catalog-exp-idx").map(n => n.textContent).join() === "1,3" &&
  partial.querySelector(".hw-out").value.includes(warning) && /\n3\. /.test(partial.querySelector(".hw-out").value),
  "畫面和交件文字都沿用原始順序，附上無法辨識的項次");
mem["pl-hw"] = JSON.parse(JSON.stringify(mixed));
const fromLab = { ids: mixed.ids, name: "A", left: 0 };
R.ok(page(fromLab).querySelector(".hw-link-warning").textContent === warning &&
  !page(hw).querySelector(".hw-link-warning") && !page({ ...fromLab, ids: ["pendulum"] }).querySelector(".hw-link-warning"),
  "從實驗回到 #hw 仍顯示缺項，換成另一份作業就不沿用");
mem["pl-hw"].linkInfo.positions = [1, "<input>"];
R.ok(!page(fromLab).querySelector(".hw-link-warning"), "損壞的序號不寫入畫面或交件文字");
delete mem["pl-hw"];
const dup = H.parse("#hw?l=pendulum.pendulum.newton2");
R.ok(!page(dup, true).querySelector(".hw-link-warning") && dup.ids.length === 2,
  "重複代號單獨處理，不誤報失效");
const giant = H.parse("#hw?l=" + Object.keys(byId).join(".") + "." + "x.".repeat(50));
R.ok(giant.ids.length === 30 && giant.linkInfo.missing.length === 5 &&
  /超過上限/.test(page(giant, true).querySelector(".hw-link-warning").textContent),
  "過長連結仍可開啟前 30 項，缺項提示只保存有限的序號");
R.section("在另一個分頁做作業");
const events = document.createElement("div");
window.addEventListener = events.addEventListener.bind(events);
window.removeEventListener = events.removeEventListener.bind(events);
mem["pl-path"] = { newton2: { s: "why", d: ["try"] } };
const current = page(hw);
R.ok(current.querySelector(".hw-go").href === "#newton2" && /接著做/.test(text(current)),
  "還沒做完第一個實驗時，也能接著上次的進度");
mem["pl-path"].pendulum = { s: "use", d: ["use"], r: 2, n: 3 };
events.dispatch("storage", { key: "pl-path" });
const output = current.querySelector(".hw-out"), who = current.querySelector("input");
R.ok(output && /答對 2\/3/.test(output.value) && /做到一半/.test(output.value), "別頁完成一題就能交作業，結果也標出做到一半的實驗");
who.value = "02 王同學";
mem["pl-path"].newton2 = { s: "use", d: ["try", "use"], r: 3, n: 3 };
events.dispatch("storage", { key: "pl-path" });
R.ok(current.querySelector("input") === who && /02 王同學/.test(output.value) && /答對 3\/3/.test(output.value) &&
  !current.querySelector(".hw-go") && current.querySelector(".hw-hand").open, "全部做完，交件內容同步更新且不換掉輸入框");
events.dispatch("hashchange");
mem["pl-path"] = {};
events.dispatch("storage", { key: "pl-path" });
R.ok(!current.querySelector(".hw-go"), "離開作業頁就停止監聽");
R.done();
