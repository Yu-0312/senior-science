/* Run from senior-science with node tools/tests/mech-art-test.js.
 * Separate from the visual tests. Compare the unrounded apparatus coordinates
 * shared by both renderers to independently derived analytic predictions.
 */
"use strict";
require("./harness.js");
const { reporter } = require("./_lib.js");
const R = reporter(), PL = window.PhysicsLab;
let last;
PL._hooks.onBuilt(c => { last = c; });
function lab(id, test) {
  const root = document.createElement("div");
  root.dataset = { simId: id };
  const api = PL.get(id).build(root), c = last, cv = c.canvases.find(v => v.isStage);
  const set = (...params) => {
    params.forEach((v, i) => { if (v != null) c.sliders[i].write(v); });
    api.rerender();
  };
  const press = title => {
    const button = root.querySelectorAll("button").find(b => b.textContent === title);
    if (!button) throw new Error(id + " button " + title);
    button.click();
  };
  const frames = (n, dt = .05) => {
    for (let i = 0; i < n; ++i) c.loops[0].stepOnce(dt);
    return cv.state;
  };
  R.section(id);
  try { test({api, set, press, frames, state: () => cv.state, read: name => c.readouts.find(q => q.label === name).number}); }
  finally { api.stop(); }
}
function check(name, value, expected, tolerance = 1e-8) {
  R.ok(Number.isFinite(value) && Math.abs(value - expected) < tolerance, name, value + " ≈ " + expected);
}
lab("ticker-tape", ({set,frames}) => {
  set(.5,.15,.05);
  const s = frames(13);
  check("每五個間隔取點", s.sample, .25);
  check("包含原點", s.dots, Math.floor(s.time / .05 + 1e-9) + 1);
  check("紙帶末點", s.total, .5 * 9.8 * .15 / .65 * Math.pow(13 * .05, 2));
});
lab("measurement-error", ({api, state, read, press}) => {
  const row = "平均值與真值差";
  api.sampleBatch([99, 101, 103]);
  R.ok(!state().revealed && read(row) == null, "真值未揭曉，讀值差保持隱藏");
  press("揭曉真值");
  check("揭曉後重算平均值差", read(row), 1);
});
lab("chase-and-meet", ({set,state}) => {
  set(12,0,20,-4,30);
  check("前車煞停後相遇", state().first, 80 / 12);
  set(3,0,0,4.5,1);
  check("非固定時間格上的唯一相遇", state().first, 2/3);
  check("間距相切時速度相等", state().equal, 2/3);
  set(2,0,1,0,40);
  check("觀測窗以外的相遇", state().first, 40);
  set(3,-4,7,-2,10);
  R.ok(state().first == null, "兩車都停下而未追上");
});
lab("inertia", ({set,press,frames}) => {
  set(3,.4); press("推一下");
  const s = frames(17);
  check("煞停位置不超過理論值", s.x, 9 / (2 * .4 * 9.8));
  check("停止後不倒退", s.v, 0);
});
lab("newton2", ({frames}) => {
  const s = frames(13);
  R.ok(s.dots.length === 7 && s.dots.every((x,i) => Math.abs(x - 2.5 * (i/10)**2) < 1e-9), "跨幀打點仍在每個 0.1 s 的正確位置");
});
lab("rope-over-edge", ({press,frames}) => {
  press("釋放繩子");
  check("x″ = gx/L 的雙曲餘弦解", frames(13).portion, .25 * Math.cosh(.65 * Math.sqrt(9.8/5)));
});
lab("newton3", ({press,frames}) => {
  press("互推");
  const s = frames(12,.043);
  check("左車動量大小", 2 * s.v1, 12 * .35);
  check("右車動量大小", 4 * s.v2, 12 * .35);
});
lab("incline-friction-coefficient", ({press,state,frames}) => {
  const record = () => press("記錄這次臨界角");
  record();
  R.ok(state().records.length === 0, "水平時不得憑空記錄起滑角");
  press("緩慢抬升到滑動");
  frames(70);
  record();
  check("記錄 0.1° 量角器讀值", state().records[0]?.[1], Math.tan(22.8*Math.PI/180));
});
lab("collision2d", ({state,frames,set}) => {
  const p = state();
  check("初次接觸時的球心距", Math.hypot(p.impactX,p.startY), p.p1.r + p.p2.r);
  const s = frames(30);
  R.ok(s.done && s.p2.vx > 0, "斜碰產生衝量");
  check("水平方向動量守恆", s.p1.vx + s.p2.vx, 130);
  check("垂直方向動量守恆", s.p1.vy + s.p2.vy, 0);
  set(1,1);
  R.ok(state().impactX == null && !frames(35).done, "擦邊無法向衝量");
});
lab("ballistic-pendulum", ({set,state}) => {
  set(.1,5,400);
  const q = ((.1 * 400 / 5.1)**2) / (9.8 * 2);
  check("繩鬆弛位置張力為零", q - 2 + 3 * Math.cos(state().limit), 0);
  set(.1,1,500);
  check("足以繞行時，首個峰值為 2L", state().rise, 2);
});
lab("force-time-profile", ({frames}) => {
  const s = frames(32);
  R.ok(s.inC && s.tc > 0 && s.tc < s.b, "部分接觸時間");
  check("半正弦力積分", s.Jnow, s.a * (1 - Math.cos(Math.PI * s.tc / s.b)) / 2);
});
lab("work-energy", ({frames}) => {
  const s = frames(54);
  check("尺端截停", s.x, 16);
  check("淨功和動能變化", s.Wnet, s.v*s.v);
});
lab("potential", ({set,state}) => {
  set(.1,100,4);
  check("無法抬起負載", state().peak, 0);
  set(.25,100,2);
  check("不離開彈簧托板", state().peak, 2 * (.25 - 19.6 / 100));
  set(.4,400,1);
  check("離開托板後到最高點", state().peak, .5 * 400 * .4 * .4 / 9.8);
});
lab("friction-thermal", ({frames}) => {
  const s = frames(13);
  check("滑行途中摩擦生熱", s.heat, s.a * 9.8 * s.dist);
  check("總能量守恆", s.heat + .5 * s.speed**2, s.a * 9.8 * s.b);
});
lab("loop-track", ({set,state,frames}) => {
  for (const [h,kind] of [[0,"rest"],[.3,"turn"],[1,"pass"],[.8,"leave"]]) {
    set(.5,.4,9.8,h);
    R.ok(state().event === kind, h + " m → " + kind);
  }
  const s = frames(80), phi = s.mark.phi;
  check("離軌時正向力為零", 2*(.8/.4 - 1) + 3*Math.cos(phi), 0);
  const xC = s.mark.x - .4*Math.sin(phi);
  R.ok(s.flying && s.flightT > 0, "確實離軌");
  check("拋物線首次回碰軌道", Math.hypot(s.bx - xC, s.by - .4), .4);
  check("回碰前能量守恆", .5*s.v*s.v + 9.8*s.by, 9.8*.8);
});
lab("banked-curve", ({frames}) => {
  const s = frames(13);
  check("俯視角位移", s.ph, -s.t*Math.sqrt(9.8*Math.tan(s.b*Math.PI/180)/s.a));
});
lab("rotation-dynamics", ({frames}) => {
  const s = frames(13);
  check("飛輪角位置", s.ang, s.w*s.tc/2);
  check("角動量增加量", s.b*s.w, s.a*s.tc);
});
lab("kepler-orbits", ({state}) => {
  const s = state();
  check("近日和遠日的比角動量", s.rp*s.v1, s.ra*s.v2);
  check("兩軌道的克卜勒常數", s.TA**2/s.a**3, s.TB**2/s.aB**3);
});
lab("satellite-orbit", ({set,frames}) => {
  set(7.354);
  const {pos} = frames(20), r = Math.hypot(pos.x,pos.y);
  check("衛星比力學能", (pos.vx**2+pos.vy**2)/2 - 398600/r, .5*7.354**2 - 398600/7371, 1e-6);
  check("衛星比角動量", pos.x*pos.vy - pos.y*pos.vx, -7371*7.354, 1e-6);
});
lab("conical-pendulum", ({state,set}) => {
  const p = state();
  check("垂直分量", p.T * Math.cos(p.th), p.mg);
  check("向心分量", p.T * Math.sin(p.th), p.m * p.r * p.w**2);
  set(1);
  check("低轉速不張開", state().r, 0);
});
R.done();
