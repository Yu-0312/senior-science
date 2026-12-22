/*
 * exam-test.js — 「考題站起來」（js/exam-cards.js、js/sim-exam.js）
 *
 * 題目是人（或 AI）寫的，會寫錯。這裡不看畫面，直接問模擬：
 *   1. 滑桿、讀數、鏡位的名字都對得到，數值在範圍裡，字數放得進考卷。
 *   2. 有寫 try 的選項真的把滑桿拉過去再量一次，倍數和「正確／錯誤」要對得上。
 *   3. 每一題從攤開考卷走到對答案不丟例外，收起來之後滑桿回到原位。
 *
 *   node tools/tests/exam-test.js            全部
 *   node tools/tests/exam-test.js lorentz    只驗一題（出題時用）
 */
"use strict";
const { ROOT } = require("./harness.js");
const fs = require("fs"), path = require("path"), vm = require("vm");
const { reporter, loadScenes } = require("./_lib.js");
const { readExams } = require("../build-manifest.js");
const PL = window.PhysicsLab, R = reporter();
document.documentElement.getAttribute = () => "light";
const { defs } = loadScenes();
["js/exam-cards.js", "js/sim-exam.js"].forEach(f => vm.runInThisContext(fs.readFileSync(path.join(ROOT, f), "utf8"), { filename: f }));
const CARDS = window.PhysicsLabExamCards, only = process.argv.slice(2), ids = only.length ? only : Object.keys(CARDS);
const list = a => a.slice(0, 6).join("；") + (a.length > 6 ? "…共 " + a.length + " 個" : "");

let ctx = null; PL._hooks.onBuilt(c => { ctx = c; });
function build(id) {
  ctx = null;
  const root = document.createElement("div"); root.dataset = { simId: id };
  const api = PL.get(id).build(root);
  return { root, ctx, stop() { if (api && api.stop) api.stop(); if (root._plAbort) root._plAbort.abort(); } };
}
const num = v => { const m = /-?[\d.]+(?:e-?\d+)?/.exec(String(v).replace(/,/g, "")); return m ? Number(m[0]) : NaN; };

R.section("題目資料");
if (!only.length) R.ok(JSON.stringify(readExams()) === JSON.stringify(window.PhysicsLabExams || {}), "experiment-manifest.js 的題目表是最新的", "改了 js/exam-cards.js 要重跑 node tools/build-manifest.js");
const wrong = { names: [], range: [], shape: [], text: [], view: [], truth: [] };
let measured = 0, opts = 0;
ids.forEach(id => {
  const c = CARDS[id];
  if (!c || !PL.get(id)) { wrong.names.push("沒有這一題或這個實驗：" + id); return; }
  const b = build(id), S = l => b.ctx.sliders.find(s => s.label === l), Q = l => b.ctx.readouts.find(r => r.label === l), views = defs[id] ? defs[id].views.map(v => v.id) : [];
  const slot = (l, v, at) => { const s = S(l); if (!s) wrong.names.push(id + " " + at + " 沒有滑桿「" + l + "」"); else if (v < s.min - 1e-9 || v > s.max + 1e-9) wrong.range.push(id + "「" + l + "」" + v + " 不在 " + s.min + "～" + s.max); else if (s.el.step && Math.abs((v - s.min) / s.el.step - Math.round((v - s.min) / s.el.step)) > 1e-6) wrong.range.push(id + "「" + l + "」停不在 " + v + "（一格 " + s.el.step + "）"); return s; };
  if (!c.point || !c.q || !c.end || !(c.lead || []).length || (c.opts || []).length < 3 || c.opts.length > 5 || !c.opts.some(o => o.ok)) wrong.shape.push(id);
  Object.keys(c.set || {}).forEach(l => slot(l, c.set[l], "題目條件"));
  // 考卷左欄只放得下這麼多字：題目和選項每行 18 字，總共 13 行
  const lines = Math.ceil(c.q.length / 18) + c.opts.reduce((n, o) => n + Math.ceil(o.t.length / 18), 0);
  if (lines > 13) wrong.text.push(id + " 題目加選項太長，考卷印不下（" + lines + " 行）");
  const words = [c.point, c.q, c.end].concat(c.lead.flatMap(l => [l.say, l.eq || ""]), c.opts.flatMap(o => [o.t, o.why, o.eq || ""]));
  words.forEach(w => { if (!w && w !== "" || /undefined|——|[\u{1F300}-\u{1FAFF}]/u.test(w || "")) wrong.text.push(id + "：" + w); });
  c.opts.forEach((o, i) => { if (!/^[對錯]。/.test(o.why) || (o.why[0] === "對") !== !!o.ok) wrong.text.push(id + " (" + "ABCDE"[i] + ") 說明開頭的對錯和答案不一致"); });
  c.lead.map(l => l.eq || "").concat(c.opts.map(o => o.eq || "")).forEach(e => { if (Array.from(e).reduce((n, ch) => n + (/[\u2e80-\uffff]/.test(ch) ? 1 : 0.55), 0) > 19) wrong.text.push(id + " 黑板這行太長：" + e); });
  if (views.length) [c.fig].concat(c.lead.map(l => l.view), c.opts.map(o => o.view)).filter(Boolean).forEach(v => { if (!views.includes(v)) wrong.view.push(id + " 沒有鏡位 " + v); });

  c.opts.forEach((o, i) => {
    opts += 1;
    if (!o.try) return;
    const [l, from, to, r, claim] = o.try, at = "(" + "ABCDE"[i] + ")", s = slot(l, from, at), rd = Q(r); slot(l, to, at);
    if (!rd) wrong.names.push(id + " " + at + " 沒有讀數「" + r + "」");
    Object.keys(o.set || {}).forEach(k => slot(k, o.set[k], at));
    if (!s || !rd) return;
    // 和學生拉滑桿走同一條路，再讓畫面走一格，讀數才會更新
    const set = (k, v) => { const q = S(k); if (!q) return; if (q.el.tagName === "INPUT") { q.el.value = String(v); q.el.dispatch("input", { bubbles: true }); } else q.write(v); if (window.flushFrames) window.flushFrames(1); };
    const prep = () => { b.ctx.sliders.forEach(q => set(q.label, q.initial)); Object.entries(c.set || {}).forEach(([k, v]) => set(k, v)); Object.entries(o.set || {}).forEach(([k, v]) => set(k, v)); };
    prep(); set(l, from);
    const a = rd.value; set(l, to); const z = rd.value, x = Math.abs(num(a)), y = Math.abs(num(z));
    const holds = typeof claim === "number" ? (claim ? Math.abs(y / x / claim - 1) < 0.04 : y < x * 1e-3) : claim === ">" ? y > x * 1.02 : claim === "<" ? y < x * 0.98 : String(z) === claim;
    measured += 1;
    if (holds !== !!o.ok) wrong.truth.push(id + " " + at + " 答案寫「" + (o.ok ? "正確" : "錯誤") + "」，但「" + r + "」量到 " + a + " → " + z);
  });
  b.stop();
});
R.ok(!wrong.shape.length, "每一題都有考點、題目、引導、3～5 個選項、收尾，而且至少一個選項正確", list(wrong.shape));
R.ok(!wrong.names.length, "滑桿和讀數的名字都對得到實驗", list(wrong.names));
R.ok(!wrong.range.length, "數值都在滑桿的範圍裡，而且滑桿停得到", list(wrong.range));
R.ok(!wrong.view.length, "鏡位都存在", list(wrong.view));
R.ok(!wrong.text.length, "字數放得進考卷與黑板，對錯的說法前後一致", list(wrong.text));
R.ok(!wrong.truth.length, "答案和模擬量到的一致", list(wrong.truth) || ids.length + " 題、" + opts + " 個選項，其中 " + measured + " 個真的拉滑桿量過");

R.section("從攤開考卷走到對答案");
(async () => {
  const bad = [], left = [];
  let raf = []; window.requestAnimationFrame = globalThis.requestAnimationFrame = f => { raf.push(f); return raf.length; };
  window.PhysicsLabNo3D = true;                        // 這裡驗流程；立體場景另有 scene3d-test
  for (const id of ids.filter(i => CARDS[i] && PL.get(i))) {
    const b = build(id), was = b.ctx.sliders.map(s => s.read());
    try {
      const e = await PL.exam.start(b.ctx); if (!e) throw new Error("打不開");
      e.rise(); const t = PL.tour.active; if (!t || !t.exam) throw new Error("導覽沒有開始");
      if (t.steps.length !== CARDS[id].lead.length + CARDS[id].opts.length + 2) bad.push(id + " 步驟數不對");
      for (let i = 0; i < t.steps.length; i++) { t.show(i); const s = t.steps[i]; if (/undefined|NaN/.test(s.text + (s.after || ""))) bad.push(id + "：" + s.text); }
      PL.exam.close();
      if (PL.exam.active || PL.tour.active) bad.push(id + " 收不起來");
      if (b.ctx.sliders.some((s, i) => Math.abs(s.read() - was[i]) > 1e-6)) left.push(id);
    } catch (err) { bad.push(id + "：" + err.message); }
    b.stop();
  }
  R.ok(!bad.length, ids.length + " 題都能從頭走到尾", list(bad));
  R.ok(!left.length, "收起考卷之後，滑桿回到打開之前的位置", list(left));
  R.done();
})();
