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
  if (["spring", "pendulum", "shm-energy"].includes(id)) {
    const cv = ctx.canvases[0], grip = (cv.canvas.parentElement || cv.canvas.parentNode)._simDrag.list[0];
    jump(id === "shm-energy" ? 2 : 1);
    const p = { ...grip.pos }, half = loop.t * 2;
    grip._start(p); grip._move({ x: p.x - 50, y: p.y }); loop.stepOnce(0.2); grip._end();
    loop.stop(); api.rerender();
    R.ok(close(loop.t, half) && grip.pos.x < p.x, "從中點拖至左端再放手，計時對準半週期，扣除手持時間");
    root._labTransport.resetBtn.click();
  }
  test({ jump, set, read, loop, ctx, moments, root });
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
  set("加速度 a", 3);
  R.ok(close(read("3 秒後的速度"), -2), "改加速度不會改寫已經過去的第 3 秒速度");
  jump(1);
  R.ok(close(read("3 秒後的速度"), 13) && close(read("速度 v"), 13), "重新跳選後以新加速度重建全程");
  set("初速 v₀", -8); set("加速度 a", -6);
  const text = PL.draw.text, car = PL.apparatus.car;
  let origin, center;
  PL.draw.text = function (c, label, x) { if (label === "起點") origin = x; return text.apply(this, arguments); };
  PL.apparatus.car = function (c, x) { center = x; return car.apply(this, arguments); };
  try {
    jump(0); const start = center;
    loop.stepOnce(0.5);
    R.ok(close(start, origin) && center < start && read("位置 x") < 0, "向左行駛時起點仍是零，車沒有卡在邊界");
  } finally { PL.draw.text = text; PL.apparatus.car = car; }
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
  set("重力加速度 g", 2.5); jump(1); set("重力加速度 g", 20);
  R.ok(close(read("落下時間"), 2) && close(read("落地要花的時間"), 3) && close(read("落地時的速率"), 25),
    "空中改重力，保留已過時間與速度，依剩餘 15 m 預測落地");
  loop.stepOnce(1.1);
  R.ok(close(loop.t, 3) && read("剩餘高度") === 0 && close(read("速率 v"), 25), "跨過落點時刻也停在正確時間");
  jump(1);
  R.ok(close(loop.t, Math.SQRT1_2) && close(read("剩餘高度"), 15), "重新跳選時全程採用新重力");
  const orig = PL.apparatus.sportBall;
  let dots = [];
  PL.apparatus.sportBall = function (c, x, y, r) { if (r === 11) dots.push(y); return orig.apply(this, arguments); };
  try {
    jump(1); const expected = dots;
    dots = []; jump(0); loop.stepOnce(Math.SQRT1_2);
    R.ok(dots.length === 3 && dots.every((y, i) => close(y, expected[i])), "單步跨過多次閃光，殘影與直接跳選一致");
  } finally { PL.apparatus.sportBall = orig; }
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
  const {arrow,text} = PL.draw, vx = [], vy = [], labels = [];
  PL.draw.arrow = function (c, x, y, u, v, o) {
    // Text stays in the legend even when a velocity arrow touches an edge.
    if (v === y) vx.push(u - x);
    if (u === x) vy.push(v - y);
    return arrow.apply(this, arguments);
  };
  PL.draw.text = function (c, s) {
    if (typeof s === "string" && s.startsWith("vₓ = ")) labels.push(s);
    return text.apply(this, arguments);
  };
  try { jump(1); jump(2); jump(3); } finally { PL.draw.arrow = arrow; PL.draw.text = text; }
  R.ok(vx.length === 3 && vx.every(x => x > 0 && close(x, vx[0])), "真空中水平速度箭頭等長");
  R.ok(labels.length === 3 && labels.every(s => s === "vₓ = 17.32 m/s"), "水平分量標示實測速率和單位");
  R.ok(vy.length === 2 && vy[0] < 0 && vy[1] > 0, "鉛直分量先上後下，頂點不畫非零箭頭");
  ctx.states.find(c => c.options && c.options.includes("balloon")).set("balloon");
  ctx.states.find(c => c.mode && c.options.includes("1")).set("1");
  jump(2);
  R.ok(loop.t > 0 && loop.t < 10 / 9.8 && read("當前速率") < Math.sqrt(300), "有空氣阻力的氣球更早到達頂點，水平速率降低");
  set("初速 v₀", 45); set("發射角 θ", 10); set("砲台高度 h₀", 15);
  const graph = PL.graph;
  let dot, samples;
  PL.graph = function (...args) {
    const g = graph(...args), curve = g.curve, mark = g.dot;
    g.curve = (pts, o) => { samples = pts; curve(pts, o); };
    g.dot = (x, y, o) => { dot = [x, y]; mark(x, y, o); };
    return g;
  };
  try { jump(2); } finally { PL.graph = graph; }
  // 獨立用四階 Runge–Kutta、0.0001 s 步長積分同一平方阻力模型。
  R.ok(Math.abs(read("射程 R") - 7.00236814) < 0.002 && Math.abs(loop.t - 0.23058249) < 0.0001,
    "高速氣球頂點及射程符合高精度積分");
  R.ok(dot[0] === 10 && close(dot[1], read("射程 R")) && close(samples.find(p => p[0] === 10)[1], dot[1]) &&
    samples.reduce((a, b) => a[1] > b[1] ? a : b)[0] === 8, "圖線、圓點和射程一致，最遠的可選角度為 8°");
  set("初速 v₀", 5); set("發射角 θ", 5); set("砲台高度 h₀", 0); jump(2);
  R.ok(Number(ctx.readouts.find(r => r.label === "最大高度").value) > 0, "低角度小高度不會顯示成零");
});

check("pendulum", ({ jump, set, read, loop, ctx, root }) => {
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
  const record=root.querySelector(".gate-log-head").querySelector("button");
  const row=root.querySelector(".gate-stamps"),buttons=row.querySelectorAll("button");
  const stamp=i=>parseFloat(buttons[i].querySelector("b").textContent);
  const message=()=>root.querySelector(".gate-log").querySelector("p").textContent;
  jump(0);record.onclick();loop.stepOnce(.02);jump(1);
  R.ok(row.hidden&&cv.state.gatePulse,"直接跳過線節點會點亮感測器，不會偽造時間戳");
  set("擺長 L",.25);set("重力 g",20);set("初始角 θ₀",2);
  jump(0);loop.stepOnce(.027);record.onclick();
  const fast=2*Math.PI*Math.sqrt(.25/20);
  for(let i=0;i<8;i++)loop.stepOnce(.2);
  R.ok(!row.hidden&&buttons.length===3&&Array.from(buttons).every((b,i)=>!b.disabled&&
    Math.abs(stamp(i)-(fast*(.25+.5*i)-.027))<=.00051),"快速短擺跨幀過線，以按鍵為時間原點記錄三次毫秒讀數");
  buttons[2].onclick();buttons[1].onclick();
  R.ok(message().includes((stamp(2)-stamp(1)).toFixed(3))&&message().includes("反向"),"反序選相鄰兩個時間戳，呈現反向與半週期");
  buttons[1].onclick();buttons[0].onclick();
  R.ok(message().includes((stamp(2)-stamp(0)).toFixed(3))&&message().includes("同向"),"第一筆與第三筆相減，以顯示精度計算整週期");
  set("重力 g",9.8);
  R.ok(row.hidden,"改變重力會清除前一組的感測資料");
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
  set("質量 m", 0.5); set("彈性常數 k", 60); jump(1);
  for (let i = 0; i < 12; i++) loop.stepOnce(0.2);
  R.ok(Math.abs(read("實測週期（過零量測）") - 2 * Math.PI / Math.sqrt(120)) < 0.0001, "最快振子以四倍速越過零點，量測週期仍準確");
});

check("shm-energy", ({ jump, set, read, loop }) => {
  set("彈性常數 k", 25); set("振幅 A", 2); jump(1);
  R.ok(close(loop.t, Math.PI / 20) && close(read("動能 K"), 25) && close(read("位能 U"), 25), "八分之一週期時各半");
  jump(2);
  R.ok(close(read("動能 K"), 50) && read("位能 U") === 0, "平衡位置全為動能");
});

for (const id of ["collision", "momentum-cons"]) {
  check(id, ({ jump, set, read, loop, ctx, moments }) => {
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
    set("初速 u₁", 0); jump(0);
    R.ok(loop.t === 0 && read("總動能 K") === 0, "起點保留兩車靜止的設定");
    jump(2);
    const u = e ? 5 : 4;
    R.ok(close(loop.t, (e ? 11 : 13) / u) && close(read("總動量 p"), 2 * u) &&
      ctx.sliders[2].read() === u && moments[2].note.includes("恢復左車"), "直接跳到碰後，補回左車初速且明確提示");
    set("初速 u₁", 0); set("初速 u₂", -3); jump(1); jump(2);
    R.ok(close(read("總動量 p"), -6) && ctx.sliders[2].read() === 0 && !moments[2].note.includes("恢復左車"),
      "只有右車向左也能碰撞，不更動初速");
    if (e) {
      set("恢復係數 e", 1); jump(2);
      R.ok(moments[2].note.includes("彈性碰撞") && close(read("總動能 K"), 9), "係數為 1 時講解和總動能都符合彈性碰撞");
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
