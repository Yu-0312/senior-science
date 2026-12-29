/*
 * worksheet-test.js — 學習單（p/worksheet-*.html）
 *
 *   1. tools/lab-data.json 是最新的：重新把每個實驗做一次，量到的要和檔案裡一樣。
 *      模型改了卻忘了重跑 build-lab-data，學生照學習單調，量到的就對不上老師看的答案。
 *   2. 寫出來的規律對：說「和平方根成正比」，表裡 4 倍的那兩列就真的差 2 倍。
 *   3. 每一張都印得出來：表格、題目、答案、QR code 都在，QR code 連到同一個實驗。
 */
"use strict";
const { ROOT } = require("./harness.js");
const fs = require("fs"), path = require("path");
const { reporter, allIds } = require("./_lib.js");
const { build } = require("../build-lab-data.js");
const PL = window.PhysicsLab, R = reporter(), ids = allIds(PL), list = a => a.slice(0, 6).join("；") + (a.length > 6 ? "…共 " + a.length + " 個" : "");
const DATA = JSON.parse(fs.readFileSync(path.join(ROOT, "tools/lab-data.json"), "utf8")), QR = window.PhysicsLabQR, SITE = window.PhysicsLabSite;

R.section("量測資料和模型一致");
const now = build(), stale = ids.filter(id => JSON.stringify(now[id]) !== JSON.stringify(DATA[id]));
R.ok(!stale.length, Object.keys(DATA).length + " 個實驗重新量都一樣", stale.length ? list(stale) + "（請重跑 node tools/build-lab-data.js）" : "");
R.ok(Object.keys(DATA).length >= 205, "大部分的實驗都有自己的表格，其餘 " + (ids.length - Object.keys(DATA).length) + " 個用空白表格");

R.section("表格和規律");
const odd = [], num = t => Number(String(t).replace(/,/g, "").replace("−", "-"));
Object.entries(DATA).forEach(([id, d]) => {
  const xs = d.rows.map(r => r[0]), ys = d.rows.map(r => num(r[1]));
  if (id === "bohr-hydrogen") {
    if (xs.join(",") !== "3,4,5,6" || d.keep[0][1] !== 2 ||
        ys.some((y,i) => Math.abs(y - 13.6*(1/4 - 1/(xs[i]*xs[i]))) > 0.00051))
      odd.push("Balmer transitions must hold the final state at n = 2");
  } else if (d.rows.length < 5 || d.rows.length > 7) odd.push(id + " 有 " + d.rows.length + " 列");
  if (new Set(xs).size !== xs.length || xs.some((x, i) => i && x <= xs[i - 1])) odd.push(id + " 的值沒有由小到大");
  if (ys.some(y => !isFinite(y))) odd.push(id + " 有一列不是數字");
  if (d.pair) { const [a, b] = d.pair.map(x => ys[xs.indexOf(x)]), want = Math.pow(d.pair[1] / d.pair[0], d.p), last = Math.pow(10, -Math.max(...d.rows.map(r => (String(r[1]).split(".")[1] || "").length))); if (Math.abs(b - a * want) > Math.max(Math.abs(b) * 0.03, last * (want + 1) * 0.55)) odd.push(id + "：" + d.pair.join("→") + " 應該差 " + want + " 倍，表裡是 " + (b / a).toFixed(3)); }
  if (d.way && Math.sign(ys[ys.length - 1] - ys[0]) !== d.way) odd.push(id + " 的走勢方向不對");
  if (d.turn && !(d.at > xs[0] && d.at < xs[xs.length - 1])) odd.push(id + " 的轉折不在表格範圍裡");
  if (/undefined|NaN/.test(JSON.stringify(d))) odd.push(id + " 有壞掉的值");
});
R.ok(!odd.length, "表格由小到大，規律和數字相符（巴耳末系四條可見譜線，其餘 5 至 7 列）", list(odd));

R.section("印出來的頁面");
const bad = [], bank = window.PhysicsLabQuestionBank;
ids.forEach(id => {
  const file = path.join(ROOT, "p/worksheet-" + id + ".html"); if (!fs.existsSync(file)) { bad.push(id + " 沒有頁面"); return; }
  const h = fs.readFileSync(file, "utf8"), d = DATA[id], qs = (bank[id] || []).slice(0, 2);
  if (/undefined|NaN|\[object|\$\{/.test(h)) bad.push(id + " 有沒填進去的內容");
  if (!h.includes(QR.svg(SITE.siteUrl + "#" + id))) bad.push(id + " 的 QR code 不是連到這個實驗");
  if (d && !d.rows.every(r => h.includes("<tr><td>" + r[0] + "</td><td></td><td></td></tr>"))) bad.push(id + " 的表格和資料不同");
  if ((h.match(/class="sheet-options"/g) || []).length !== qs.length) bad.push(id + " 的題數不對");
  qs.forEach((q, i) => { if (!h.includes("<p><b>第 " + (i + 6) + " 題</b>　" + "ABCD"[q.correct] + "。")) bad.push(id + " 第 " + (i + 6) + " 題的答案不對"); });
  const paper = h.slice(h.indexOf('<div class="worksheet">'), h.indexOf('<div class="worksheet-actions">'));
  if (qs.some(q => paper.includes(q.answer))) bad.push(id + " 把答案印在紙上");
});
R.ok(!bad.length, ids.length + " 張都有表格、題目、答案和對的 QR code，答案不會印出來", list(bad));
R.done();
