/*
 * probe-pollution-test.js — 自動探測不可以改掉實驗的初始狀態
 *
 * 由來（2026-11）：生物版「影響酵素活性的因素」一打開就是「0 %、變性」。
 * 建置時的探測引擎把溫度滑桿掃到 60 °C，實驗用一個旗標記住「已變性」，
 * 探測結束把滑桿放回 37 °C，旗標卻沒有回來——學生什麼都還沒碰，酵素就已經死了。
 *
 * 這支測試每個實驗建置兩次：一次關掉探測（window.PhysicsLabNoProbe），一次照常探測，
 * 比較兩次的初始讀數。先用兩次「不探測」的建置排除本來就會變動的讀數（亂數、計時）。
 * 有差異就代表探測把某個狀態留在了實驗裡；修法是在記住之前檢查 PL.probing。
 */
require("./harness.js");
const { reporter, allIds } = require("./_lib.js");
const PL = window.PhysicsLab;
const R = reporter();
document.documentElement.getAttribute = () => "dark";

let LAST = null;
PL._hooks.onBuilt(c => { LAST = c; });

function snapshot(id, noProbe) {
  window.PhysicsLabNoProbe = !!noProbe;
  LAST = null;
  const root = document.createElement("div");
  root.dataset = { simId: id };
  let api = null;
  const random = Math.random;
  // 比較同一群分子。原先兩個不同初速樣本很可能恰好都顯示 373 J，第三次卻變 372 J。
  let seed = 1;
  if (id === "gas") Math.random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
  try {
    api = PL.get(id).build(root);
    window.flushFrames(2);
    if (api && api.rerender) api.rerender();
    const out = LAST.readouts.map(r => r.label + "=" + r.value);
    if (id === "gas") {
      const cv = LAST.canvases[0];
      out.push("P × V（未取整）=" + (cv.state.P * cv.state.V).toFixed(8));
      const volume = LAST.sliders.find(s => s.label === "體積 V");
      volume.write(volume.min); api.rerender();
      const outside = cv.state.ps.filter(p => p.x < 0 || p.x > cv.state.x).length;
      if (outside) throw new Error("壓縮後仍有 " + outside + " 顆分子在汽缸外");
    }
    return out;
  } finally {
    Math.random = random;
    window.PhysicsLabNoProbe = false;
    if (api && api.stop) api.stop();
  }
}

R.section("探測前後的初始讀數一致");
const polluted = [];
allIds(PL).forEach(id => {
  const a = snapshot(id, true), b = snapshot(id, true), c = snapshot(id, false);
  if (c.length !== a.length) polluted.push(id + "：讀數數量不同");
  const diffs = [];
  a.forEach((v, i) => {
    if (v !== b[i]) return;                // 本來就會變（亂數、時間）的讀數不比
    if (c[i] !== undefined && c[i] !== v) diffs.push([i, v + " → " + c[i]]);
  });
  // 氣體已固定抽樣。其他隨機或計時讀數仍保留兩邊多次實測，排除偶爾剛好顯示同一個整數的情況。
  const many = (n, noProbe) => Array.from({ length: n }, () => snapshot(id, noProbe));
  const clean = diffs.length ? many(8, true) : [], probed = diffs.length ? many(6, false) : [];
  const real = diffs.filter(([i]) => clean.every(q => q && q[i] === a[i]) && probed.every(q => q && q[i] !== a[i])).map(d => d[1]);
  if (real.length) polluted.push(id + "：" + real.slice(0, 2).join("；"));
});
R.ok(polluted.length === 0, "探測沒有在任何實驗留下狀態", polluted.slice(0, 12).join("\n      "));
R.done();
