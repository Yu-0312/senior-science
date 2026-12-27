/*
 * drag-test.js — 直接拖實驗台上的東西
 *
 * 2026-12 在手機寬度量過三百多個把手：按在把手旁邊，數值當場跳過去（只是想捲頁也會動到滑桿）；
 * 有 86 個的整根滑桿只有十幾到四十幾個像素，手指一動就從最小跳到最大。
 * 按下的那一刻要決定從哪裡算起、走多快，規則在 sim-apparatus.js 的 grabAt。
 */
require("./harness.js");
const { reporter, allIds } = require("./_lib.js");
const PL = window.PhysicsLab, R = reporter();
document.documentElement.getAttribute = () => "dark";
let LAST = null;
PL._hooks.onBuilt(c => { LAST = c; });

/* 走 12 px 的時候，最多可以改變整個範圍的幾分之幾 */
const MOST = 0.25;
const S = { n: 0, jump: [], slip: [], coarse: [], kept: [], dead: [] };
allIds(PL).forEach(id => {
  LAST = null; const root = document.createElement("div"); root.dataset = { simId: id };
  const api = PL.get(id).build(root), c = LAST, vals = () => c.sliders.map(s => s.read());
  const hosts = new Set(c.canvases.map(cv => cv.canvas.parentElement || cv.canvas.parentNode));
  hosts.forEach(host => ((host && host._simDrag && host._simDrag.list) || []).slice().forEach(hd => {
    if (!hd.pos) return;
    S.n += 1; const name = id + "「" + hd.el.getAttribute("aria-label") + "」", at = { x: hd.pos.x, y: hd.pos.y }, v0 = vals();
    const put = () => { c.sliders.forEach((s, i) => { if (s.read() !== v0[i]) s.write(v0[i]); }); if (api.rerender) api.rerender(); };
    const change = v => { const i = v.findIndex((q, j) => q !== v0[j]); if (i < 0) return 0; const r = Math.abs(v[i] - v0[i]) / (c.sliders[i].max - c.sliders[i].min); return r > 0.8 ? 1 - r : r; };      // 角度繞一圈回到 0 不算跳
    // 按在旁邊（右上方 23 px）：什麼都不該變
    const near = { x: at.x + 18, y: at.y - 15 };
    hd._start(near, 110, 1); hd._move(near);
    if (change(vals()) > 0.02) S.jump.push(name);
    else if (!hd.pos || Math.hypot(hd.pos.x - at.x, hd.pos.y - at.y) > 4) S.slip.push(name);
    hd._end();
    if (!hd.toValue || !hd.slider) return;
    // 四個方向各拖 12 px：數值會動，但不會一下子跑掉
    let most = 0; put(); if (!hd.pos) return;                      // 放手就釋放的，東西已經掉下去了
    [[12, 0], [-12, 0], [0, 12], [0, -12]].forEach(([dx, dy]) => {
      put(); const p = { x: hd.pos.x, y: hd.pos.y };
      hd._start(p, 110, 1); hd._move(p); hd._move({ x: p.x + dx, y: p.y + dy }); most = Math.max(most, change(vals()));
      hd._end(true); if (change(vals()) > 0.001) S.kept.push(name);      // 被瀏覽器收走（其實是要捲頁）：還原
    });
    if (!most) { put(); const p = { x: hd.pos.x, y: hd.pos.y }; [[60, 0], [-60, 0], [0, 60], [0, -60]].forEach(([dx, dy]) => { hd._start(p, 110, 1); hd._move(p); hd._move({ x: p.x + dx, y: p.y + dy }); most = Math.max(most, change(vals()) / 5); hd._end(true); }); }      // 一格一格的（能階）要拖遠一點
    put();
    if (!most) S.dead.push(name); else if (most > MOST) S.coarse.push(name + " " + Math.round(most * 100) + "%");
  }));
  if (api.stop) api.stop();
});
R.section(S.n + " 個把手");
R.ok(S.n > 300 && !S.jump.length, "按在把手旁邊，數值不會跳", S.jump.slice(0, 4).join("；"));
R.ok(!S.slip.length, "按下去，東西停在原地", S.slip.slice(0, 4).join("；"));
R.ok(!S.dead.length, "每一個都拖得動", S.dead.slice(0, 4).join("；"));
R.ok(!S.coarse.length, "手指走 12 px，最多改變整個範圍的 " + MOST * 100 + "%", S.coarse.slice(0, 8).join("；"));
R.ok(!S.kept.length, "手勢被瀏覽器收走時，數值還原", [...new Set(S.kept)].slice(0, 4).join("；"));
R.done();
