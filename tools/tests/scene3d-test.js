/*
 * scene3d-test.js — 立體器材（js/lab3d/、js/sim-3d.js）
 *
 * three.js 本身不需要瀏覽器，只有「畫到螢幕上」那一步需要 WebGL。這裡把那一步換成空殼，
 * 其餘照真的跑：16 個場景全部搭起來，每個鏡位擺一次，每根滑桿推到兩端、每個選項切一次，檢查
 *   1. 場景表和場景檔一致，問題、解答、鏡位說明都寫齊。
 *   2. 實驗有把狀態交出來，任何參數組合下器材的位置、大小、角度都是有限的數字。
 *   3. 說明文字與大讀數沒有 undefined、NaN。
 *   4. 收掉場景之後不留監聽器與觀察器。
 * 畫面好不好看驗不到，請另外用瀏覽器看：node tools/scene3d-check.js
 */
"use strict";
const { ROOT, makeEl } = require("./harness.js");
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const { reporter, loadScenes } = require("./_lib.js");
const { readScenes } = require("../build-manifest.js");
const PL = window.PhysicsLab;
const R = reporter();
document.documentElement.getAttribute = () => "light";
const list = a => a.slice(0, 6).join("、") + (a.length > 6 ? "…共 " + a.length + " 個" : "");

const { T, defs } = loadScenes();
const ids = Object.keys(window.PhysicsLabScenes || {});

/* ==================== 登記與文案 ==================== */
R.section("場景表與文案");
{
  const scan = readScenes();
  R.ok(JSON.stringify(scan) === JSON.stringify(window.PhysicsLabScenes), "experiment-manifest.js 的場景表是最新的", "改了 js/lab3d/scenes-*.js 要重跑 node tools/build-manifest.js");
  R.ok(ids.length >= 16 && ids.every(id => PL.has(id) && defs[id]), ids.length + " 個場景都對得到實驗");
  const bad = { q: [], a: [], v: [], say: [], id: [], word: [] };
  ids.forEach(id => {
    const d = defs[id];
    if (!/？$/.test(d.question || "")) bad.q.push(id);
    if (!/。$/.test(d.answer || "") || d.answer.length < 12) bad.a.push(id);
    if (!(d.views && d.views.length >= 3)) bad.v.push(id);
    if (new Set(d.views.map(v => v.id)).size !== d.views.length || d.views.some(v => !v.label || v.label.length > 9)) bad.id.push(id);
    if (d.views.filter(v => /。$/.test(v.say || "")).length < 2) bad.say.push(id);
    [d.question, d.answer].concat(d.views.map(v => v.say || "")).forEach(t => { if (/——|[,;:!?](?=[\u4e00-\u9fff])/.test(t)) bad.word.push(id + "：" + t); });
  });
  R.ok(!bad.q.length, "每個場景都有一個想一想的問題", list(bad.q));
  R.ok(!bad.a.length, "問題都有解答", list(bad.a));
  R.ok(!bad.v.length, "至少三個鏡位", list(bad.v));
  R.ok(!bad.id.length, "鏡位名稱不重複、放得進按鈕", list(bad.id));
  R.ok(!bad.say.length, "至少兩個鏡位有說明（導覽會用到）", list(bad.say));
  R.ok(!bad.word.length, "文案不用破折號與半形標點", list(bad.word));
}

/* ==================== 真的搭起來 ==================== */
R.section("每個場景搭得起來，參數推到底也不會壞");
let ctx = null;
PL._hooks.onBuilt(c => { ctx = c; });
const finite = v => typeof v === "number" && isFinite(v);
function broken(scene) {
  let bad = null;
  scene.traverse(o => {
    if (bad) return;
    const p = o.position, s = o.scale, q = o.quaternion;
    if (![p.x, p.y, p.z, s.x, s.y, s.z, q.x, q.y, q.z, q.w].every(finite)) bad = (o.type || "") + " 的位置或角度不是數字";
    const g = o.geometry && o.geometry.attributes && o.geometry.attributes.position;
    if (!bad && g && g.array && o.visible) for (let i = 0; i < g.array.length; i += 1 + Math.floor(g.array.length / 300)) if (!isFinite(g.array[i])) { bad = (o.type || "") + " 的頂點不是數字"; break; }
  });
  return bad;
}
const listeners = n => Object.keys(n._listeners || {}).reduce((k, t) => k + n._listeners[t].length, 0);
const NO = /undefined|NaN|null|Infinity|\[object/;
const errs = [], text = [], nostate = [], leak = [], heroes = [];
let combos = 0, frames = 0;
ids.forEach(id => {
  ctx = null;
  const root = document.createElement("div"); root.dataset = { simId: id };
  const api = PL.get(id).build(root), c = ctx, cv = (c.canvases || []).find(q => q.isStage);
  if (window.flushFrames) window.flushFrames(2);
  if (!cv || !cv.state) { nostate.push(id); if (api && api.stop) api.stop(); return; }
  const host = document.createElement("div");
  let st;
  try { st = PL.lab3d.createStage(host, defs[id], { title: id, points: [], color: "#2f6f5b" }); }
  catch (e) { errs.push(id + " 搭不起來：" + e.message); if (api && api.stop) api.stop(); return; }
  cv.onState = s => st.push(s);
  const look = (view, how) => {
    combos += 1;
    try {
      st.push(cv.state); st.still(view); frames += 1;
      const b = broken(st.scene); if (b) { errs.push(id + "（" + how + "）：" + b); return; }
      if (![st.camera.position.x, st.camera.position.y, st.camera.position.z].every(finite)) errs.push(id + "（" + how + "）：鏡頭位置不是數字");
      const cap = st.api.caption && st.api.caption(cv.state);
      if (st.api.caption && (!cap || NO.test(cap) || !/[。？]$/.test(cap))) text.push(id + "（" + how + "）：" + cap);
      const h = st.api.hero && st.api.hero(cv.state);
      if (h && (!h.label || NO.test(String(h.label) + String(h.unit || "")) || (typeof h.value === "number" ? !isFinite(h.value) : h.value == null || NO.test(String(h.value))))) text.push(id + "（" + how + "）大讀數：" + JSON.stringify(h));
      if (h) heroes.push(id);
    } catch (e) { errs.push(id + "（" + how + "）：" + e.message); }
  };
  defs[id].views.forEach(v => look(v.id, "鏡位「" + v.label + "」"));
  const states = c.states || [], put = (s, v) => { try { s.set(v); } catch (e) {} if (window.flushFrames) window.flushFrames(2); };
  states.forEach((s, i) => {
    const home = s.get(), tries = s.kind === "number" ? [s.min, (s.min + s.max) / 2, s.max] : s.options || [];
    tries.forEach(v => { put(s, v); look(null, "第 " + (i + 1) + " 個控制項 " + v); });
    // 每個模式底下，所有滑桿同時推到最小與最大
    if (s.kind !== "number") tries.forEach(v => { put(s, v); ["min", "max"].forEach(k => { states.forEach(q => { if (q.kind === "number") put(q, q[k]); }); look(null, v + "，全部推到" + (k === "min" ? "最小" : "最大")); }); states.forEach(q => { if (q.kind === "number") put(q, q.initial); }); });
    put(s, home);
  });
  ["min", "max"].forEach(k => { states.forEach(q => { if (q.kind === "number") put(q, q[k]); }); look(null, "全部推到" + (k === "min" ? "最小" : "最大")); });
  if (window.flushFrames) window.flushFrames(30);          // 讓動畫跑一段（按過播放的實驗）
  look(null, "動畫跑一段之後");
  const canvas = st.canvas, had = listeners(canvas);
  st.destroy(); cv.onState = null;
  if (listeners(canvas) > 1) leak.push(id + "（" + had + "→" + listeners(canvas) + "）");      // 留下的那一個是共用的 webglcontextlost
  if (host.children.length) leak.push(id + "（容器裡還有東西）");
  if (api && api.stop) api.stop();
});
R.ok(!nostate.length, "實驗都有把狀態寫進 cv.state", list(nostate));
R.ok(!errs.length, "位置、大小、角度都是有限的數字，也沒有丟例外", errs.length ? list(errs) : combos + " 種狀態，畫了 " + frames + " 格");
R.ok(!text.length, "說明與大讀數沒有 undefined、NaN，句子完整", list(text));
R.ok(new Set(heroes).size >= 14, "大多數場景有一個放大的讀數", String(new Set(heroes).size));
R.ok(!leak.length, "收掉場景後不留監聽器", list(leak));

/* ==================== 沒有 WebGL 的裝置 ==================== */
R.section("沒有 WebGL 的裝置");
{
  const root = document.createElement("div"); root.dataset = { simId: "lorentz" };
  const api = PL.get("lorentz").build(root);
  R.ok(!PL.view3d.capable() && !root.querySelectorAll(".view3d-bar").length && !root.classList.contains("is-3d"), "不出現切換鈕，畫面和平面圖版完全一樣");
  if (api && api.stop) api.stop();
}
R.done();
