/* 關鍵時刻必須能任意跳選，數值和立體場景同步，單步能接著走。 */
"use strict";
require("./harness.js");
const { reporter, loadScenes } = require("./_lib.js");
const PL = window.PhysicsLab, R = reporter();
document.documentElement.getAttribute = () => "light";
const { defs } = loadScenes();
let built;
PL._hooks.onBuilt(ctx => { built = ctx; });
const close = (x, y) => Number.isFinite(x) && Math.abs(x - y) < 1e-8;

function check(id, test) {
  R.section(id);
  const root = document.createElement("div"); root.dataset = { simId: id };
  const api = PL.get(id).build(root), ctx = built, loop = ctx.loops[0], moments = api.moments;
  const read = label => ctx.readouts.find(x => x.label === label).number;
  const set = (label, v) => { ctx.sliders.find(x => x.label === label).write(v); api.rerender(); };
  const jump = i => moments[i].apply();
  const snapshot = () => JSON.stringify([loop.t, ctx.states.map(s => s.get()), ctx.readouts.map(r => [r.number, r.value])]);
  const first = snapshot();
  const ready = id === "collision2d" ? ctx.readouts.every(r => r.number === null && r.value === "—")
    : ctx.readouts.some(r => Number.isFinite(r.number));
  R.ok(loop.t === 0 && !loop.running && ready, "初次進入的讀數符合起點狀態");
  R.ok(moments.length >= 3 && moments.length <= 5 && new Set(moments.map(m => m.label)).size === moments.length &&
    moments.every(m => m.label && m.note && typeof m.apply === "function"), "每格都有名稱及講解");
  const frames = moments.map((m, i) => { jump(i); return snapshot(); });
  R.ok(frames[0] === first, "跳到起點與首次進入相同");
  const stable = moments.every((_, j) => {
    const i = moments.length - 1 - j;
    loop.start(); jump(i); api.rerender();
    return !loop.running && Number.isFinite(loop.t) && snapshot() === frames[i];
  });
  R.ok(stable, "播放時逆序跳選，停住後重畫仍與正序相同");
  test({ jump, set, read, loop, ctx, moments });
  root._labTransport.resetBtn.click();
  R.ok(!loop.running && snapshot() === first, "全部重設還原初始時間、設定和讀數");
  api.stop();
}

check("uniform-accel", ({ jump, set, read, loop }) => {
  set("初速 v₀", 4); set("加速度 a", -2);
  jump(3); jump(1);
  R.ok(close(loop.t, 3) && close(read("速度 v"), -2) && close(read("位置 x"), 3), "倒跳至折返後，位移帶正負號");
  loop.stepOnce(0.01);
  R.ok(close(read("位置 x"), 3 - 0.02 - 0.0001), "從該時刻接續積分");
});

check("freefall", ({ jump, set, read, loop }) => {
  set("初始高度 h", 20); set("重力加速度 g", 10);
  jump(3);
  R.ok(close(loop.t, 2) && close(read("速率 v"), 20) && close(read("剩餘高度"), 0), "落地瞬間");
  jump(2);
  R.ok(close(loop.t, Math.SQRT2) && close(read("剩餘高度"), 10), "高度過半");
  jump(1);
  R.ok(close(loop.t, 1) && close(read("剩餘高度"), 15) && close(read("速率 v"), 10), "時間過半只落下四分之一");
  loop.stepOnce(0.01);
  R.ok(close(read("落下時間"), 1.01) && close(read("速率 v"), 10.1), "落地後倒跳仍可接著落下");
});

check("projectile", ({ jump, set, read, loop, ctx }) => {
  set("初速 v₀", 20); set("發射角 θ", 30); set("砲台高度 h₀", 5);
  jump(2);
  R.ok(close(loop.t, 10 / 9.8) && close(read("當前速率"), Math.sqrt(300)) && close(read("最大高度"), 5 + 100 / 19.6),
    "高台拋射的頂點由鉛直速度歸零決定");
  loop.stepOnce(0.01);
  R.ok(close(read("當前速率"), Math.sqrt(300 + 0.098 ** 2)), "頂點後重新加速");
  jump(4);
  R.ok(close(loop.t, (10 + Math.sqrt(198)) / 9.8) && close(read("當前速率"), Math.sqrt(498)), "落地時間和能量守恆");
  ctx.states.find(c => c.options && c.options.includes("balloon")).set("balloon");
  ctx.states.find(c => c.mode && c.options.includes("1")).set("1");
  jump(2);
  R.ok(loop.t > 0 && loop.t < 10 / 9.8 && read("當前速率") < Math.sqrt(300), "有空氣阻力的氣球更早到達頂點，水平速率降低");
});

check("pendulum", ({ jump, set, read, loop, ctx }) => {
  const cv = ctx.canvases.find(c => c.isStage);
  R.ok(cv.state.th0 * 180 / Math.PI < 10, "預設角度符合小角度示範條件");
  const stage = PL.lab3d.createStage(document.createElement("div"), defs.pendulum, { title: "單擺", points: [], color: "#2f6f5b" });
  cv.onState = state => stage.push(state);
  set("擺長 L", 4); set("重力 g", 1.6); set("初始角 θ₀", 18);
  const T = 2 * Math.PI * Math.sqrt(4 / 1.6);
  const synced = [2, 4, 1, 3, 0].every(i => {
    jump(i); stage.still("front");
    const angle = [18, 0, -18, 0, 18][i];
    return close(loop.t, T * i / 4) && close(read("當前角度"), angle) && close(stage.state.th, angle * Math.PI / 180) &&
      (angle !== 0 || (read("當前角度") === 0 && stage.state.th === 0)) &&
      stage.state.L === 4 && close(stage.api.hero(stage.state).value, T);
  });
  R.ok(synced, "五個相位同步更新立體場景的角度、擺長及週期");
  jump(1); loop.stepOnce(0.01);
  R.ok(read("當前角度") < 0 && stage.state.th < 0, "向左過最低點，續播後角度為負");
  cv.onState = null; stage.destroy();
});

check("spring", ({ jump, set, read, loop }) => {
  set("質量 m", 3); set("彈性常數 k", 12); set("振幅 A", 2);
  jump(2);
  R.ok(close(loop.t, Math.PI / 2) && close(read("位移 x"), -2) && close(read("恢復力 F"), 24) && read("速度 v") === 0, "左端恢復力向右，速度歸零");
  jump(3);
  R.ok(close(read("速度 v"), 4) && read("加速度 a") === 0 && read("位移 x") === 0 && read("恢復力 F") === 0, "向右通過平衡位置");
  jump(1);
  R.ok(close(read("速度 v"), -4) && read("實測週期（過零量測）") == null, "向左通過平衡位置，跳選不算實測");
});

check("shm-energy", ({ jump, set, read, loop }) => {
  set("彈性常數 k", 25); set("振幅 A", 2); jump(1);
  R.ok(close(loop.t, Math.PI / 20) && close(read("動能 K"), 25) && close(read("位能 U"), 25), "八分之一週期時各半");
  jump(2);
  R.ok(close(read("動能 K"), 50) && read("位能 U") === 0, "平衡位置全為動能");
});

for (const id of ["collision", "momentum-cons"]) {
  check(id, ({ jump, set, read, loop }) => {
    const e = id === "collision" ? 0.5 : 0;
    if (e) set("恢復係數 e", e);
    set("質量 m₁", 2); set("質量 m₂", 2); set("初速 u₁", 4); set("初速 u₂", 0);
    const hit = (e ? 11 : 13) / 4, K = 8 * (1 + e * e);
    jump(2);
    R.ok(close(loop.t, hit) && close(read("總動量 p"), 8) && close(read("總動能 K"), K), "碰後總動量守恆，動能由恢復係數決定");
    jump(1);
    R.ok(close(loop.t, hit) && close(read("總動能 K"), 16), "同一接觸時刻的碰前速度");
    loop.stepOnce(0.01);
    R.ok(close(read("總動能 K"), K), "從碰前單步即達碰後");
    set("初速 u₁", 0); jump(2);
    R.ok(loop.t === 0 && read("總動能 K") === 0, "兩車靜止，無碰撞");
    if (e) {
      set("質量 m₁", 1); set("質量 m₂", 1.5); set("初速 u₁", 1.5); set("初速 u₂", -1); set("恢復係數 e", 0.05); jump(2);
      R.ok(read("總動量 p") === 0, "不等質量的動量恰好抵銷，讀數沒有浮點尾差");
    }
  });
}

check("collision2d", ({ jump, set, read, loop, ctx, moments }) => {
  // 直接量畫出的球心與半徑，驗證時間、速度、碰後的實際位置，不依賴內部狀態。
  function frame(action) {
    const balls = [], orig = PL.apparatus.poolBall;
    PL.apparatus.poolBall = function (c, x, y, r) {
      balls.push({ x, y, r });
      return orig.apply(this, arguments);
    };
    try { action(); } finally { PL.apparatus.poolBall = orig; }
    return balls.slice(0, 2); // 紅、白兩球，略去起點的淡色殘影
  }
  const contact = (a, b) => close(Math.hypot(a.x - b.x, a.y - b.y), a.r + b.r);
  const offset = () => ctx.sliders.find(s => s.label === "瞄準參數 b").read();
  set("瞄準參數 b", -0.6); set("質量比 m₂/m₁", 2);
  const hit = (200 - Math.sqrt((22 * (1 + Math.cbrt(2))) ** 2 - (44 * 0.6) ** 2)) / 130;
  const before = frame(() => jump(1));
  R.ok(close(loop.t, hit) && contact(...before) && read("夾角") === null, "兩球恰好接觸，交換衝量前沒有散射角");
  const oneStep = frame(() => loop.stepOnce(0.01));
  const impact = frame(() => jump(2));
  const normal = Math.asin(-1.2 / (1 + Math.cbrt(2))) * 180 / Math.PI;
  R.ok(close(loop.t, hit) && JSON.stringify(impact) === JSON.stringify(before) &&
    close(read("球2 散射角"), normal) && read("夾角") > 90, "同一位置交換衝量，較重的紅球沿球心連線飛出");
  const next = frame(() => loop.stepOnce(0.01));
  R.ok(JSON.stringify(next) === JSON.stringify(oneStep), "從碰撞前或碰撞瞬間接續單步，兩球都只受一次衝量");
  const scale = impact[1].r / 22;
  const [red, white] = next.map((p, i) => ({
    x: (p.x - impact[i].x) / (scale * 0.01), y: (p.y - impact[i].y) / (scale * 0.01)
  }));
  R.ok(close(white.x + 2 * red.x, 130) && close(white.y + 2 * red.y, 0) &&
    close(white.x ** 2 + white.y ** 2 + 2 * (red.x ** 2 + red.y ** 2), 130 ** 2), "畫面上量得的兩方向動量、總動能守恆");
  const after = frame(() => jump(3));
  const later = frame(() => loop.stepOnce(0.01));
  R.ok(loop.t > hit && !contact(...after) && later[0].x > after[0].x && close(read("球2 散射角"), normal),
    "碰後已分離，續播時紅球繼續前進");
  set("質量比 m₂/m₁", 1); set("瞄準參數 b", 0); jump(2);
  R.ok(offset() === 0 && read("球1 散射角") === null && read("球2 散射角") === 0 && read("夾角") === null,
    "等質量正碰保留原設定，停住的白球沒有方向");
  for (const [b, ratio, expected] of [[1, 1, 0.95], [-1, 0.3, -0.8], [1, 2, 1]]) {
    set("質量比 m₂/m₁", ratio);
    const ok = moments.every((m, i) => {
      set("瞄準參數 b", b); jump(i);
      if (offset() !== expected || m.note.includes("移近中線") !== (b !== expected)) return false;
      if (i < 2) loop.stepOnce(1.6);
      return close(read("球2 散射角"), Math.asin(2 * expected / (1 + Math.cbrt(ratio))) * 180 / Math.PI) &&
        (ratio !== 1 || close(read("夾角"), 90));
    });
    R.ok(ok, "四格都依半徑調整，質量比 " + ratio + "、原始 b=" + b + "、示範 b=" + expected);
  }
  set("質量比 m₂/m₁", 1); set("瞄準參數 b", 1); loop.stepOnce(2);
  R.ok(offset() === 1 && read("球2 散射角") === null && read("夾角") === null, "一般發射仍可觀察擦邊無衝量");
});

check("impulse", ({ jump, set, read, loop }) => {
  set("作用力 F", 20); set("作用時間 Δt", 3); set("質量 m", 0.5); jump(1);
  R.ok(close(loop.t, 1.5) && close(read("當前速度"), 60), "施力一半時達到一半末速");
  jump(2);
  R.ok(close(loop.t, 3) && close(read("當前速度"), 120) && close(read("衝量 J=FΔt"), 60), "力停止時衝量等於動量變化");
  jump(3);
  R.ok(loop.t > 3 && close(read("當前速度"), 120), "滑行時速度不再增加");
});
R.done();
