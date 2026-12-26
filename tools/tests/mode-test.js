/*
 * mode-test.js — 選項一換規律就變的實驗，畫面上寫的規律也要跟著換
 *
 * 由來（2026-12）：探測引擎只在一打開時量一次。學生把凸透鏡換成凹透鏡，旁邊還是寫「焦距變大，像距跟著變大」，
 * 猜的答案也拿凸透鏡的結果來對。盤點有二十幾個實驗的規律會跟著選項變。
 * 現在這種選項要標 mode（sim-core.js 的 select／chipGroup／checkbox），標了才會重新量。
 *
 * 這支把每個實驗的每個選項逐一換過、重新量一次：
 *   規律變了卻沒標 mode → 失敗
 *   標了 mode → 換過去要真的換成新的規律，換回來要跟一打開一模一樣
 * 只是把滑桿擺到某個位置的「情境」按鈕不算選項（規律沒變，只是工作點不同）。
 */
"use strict";
require("./harness.js");
const { reporter, allIds } = require("./_lib.js");
const PL = window.PhysicsLab, probe = window.PhysicsLabInsight.probe, R = reporter();
document.documentElement.getAttribute = () => "dark";
let LAST = null;
PL._hooks.onBuilt(c => { LAST = c; });

const NICE = [1, 2, 3, 4, 1.5, 0.5, -1, -2, -3, -0.5];
/* 學生讀到的規律：方向＋是不是乾淨的幾次方。「夾住」與「沒有變化」都是沒有話要說 */
const law = r => { const n = r.exponent == null ? null : NICE.find(k => Math.abs(r.exponent - k) < 0.04); return r.direction === "clamped" ? "" : r.direction + (n ? "^" + n : ""); };
const laws = ins => new Map((ins ? ins.relations : []).map(r => [r.slider.label + " ⇒ " + r.readout.label, law(r)]));
/* 「沒有關係」變成量不到（低於底限頻率時沒有光電子）不算：原本那句話還是對的 */
const differ = (a, b) => {
  const out = [];
  new Set([...a.keys(), ...b.keys()]).forEach(k => { const x = a.get(k), y = b.get(k); if (x !== y && x !== "" && y !== "" && !(x === "flat" && !y)) out.push(k + "：" + (x || "沒有") + " → " + (y || "沒有")); });
  return out;
};
const missing = [], stale = [], stuck = []; let marked = 0, labs = 0;
allIds(PL).forEach(id => {
  LAST = null;
  const root = document.createElement("div"); root.dataset = { simId: id };
  let api; try { api = PL.get(id).build(root); } catch (e) { return; }
  const ctx = LAST; if (!ctx || !ctx.insight) return;
  const redraw = () => { try { api.rerender && api.rerender(); } catch (e) {} };
  const states = (ctx.states || []).filter(s => s.kind === "text" && s.options && s.options.length > 1);
  if (states.some(s => s.mode)) labs += 1;
  const base = laws(ctx.insight), opened = ctx.insight, start = ctx.sliders.map(s => s.read()), before = () => ctx.sliders.map(s => s.read()).join();
  states.forEach(s => {
    const home = s.get();
    if (s.mode) marked += 1;
    s.options.filter(o => String(o) !== String(home)).forEach(o => {
      const at = before(); s.set(String(o));
      const preset = before() !== at; redraw();
      if (!s.mode) {
        if (!preset) {
          PL.probing = true; const d = differ(base, laws(probe(ctx, api))); PL.probing = false;
          if (d.length) missing.push(id + "「" + (s.labels ? s.labels[s.options.indexOf(o)] : "核取方塊 " + o) + "」 " + d.slice(0, 2).join("；"));
        }
      } else {
        root.dispatchEvent({ type: "input", target: root });
        const now = laws(ctx.insight); PL.probing = true; const real = laws(probe(ctx, api)); PL.probing = false;
        if (differ(now, real).length) stale.push(id + "「" + o + "」 " + differ(now, real)[0]);
      }
      s.set(String(home)); ctx.sliders.forEach((x, i) => x.write(start[i])); redraw();      // 換材料會把摩擦次數歸零：滑桿也要放回去，下一個選項才是從同一個起點比
      if (s.mode) { root.dispatchEvent({ type: "input", target: root }); if (ctx.insight.relations !== opened.relations) stuck.push(id + "「" + o + "」"); }
    });
  });
  try { api.stop && api.stop(); } catch (e) {}
});
R.section("會改變規律的選項");
R.ok(!missing.length, "規律會跟著變的選項都標了 mode", missing.length ? "\n      " + missing.join("\n      ") : marked + " 個選項，" + labs + " 個實驗");
R.ok(!stale.length, "換了選項，寫出來的規律就是那個選項量到的", stale.slice(0, 6).join("；"));
R.ok(!stuck.length, "換回來之後和一打開時一樣", stuck.slice(0, 6).join("；"));
R.done();
