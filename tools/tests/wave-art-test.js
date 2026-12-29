/* 以學生實際能改變的條件，核對畫面上的儀器狀態和量測紀錄。 */
"use strict";
require("./harness.js");
const PL = window.PhysicsLab, R = require("./_lib.js").reporter();
let context;
PL._hooks.onBuilt(c => { context = c; });
const near = (a, b, tolerance = 1e-8) => Number.isFinite(a) && Math.abs(a - b) <= tolerance;

function lab(id, check) {
  const root = document.createElement("div");
  root.dataset = { simId: id };
  const api = PL.get(id).build(root), c = context;
  const scene = () => c.canvases.find(x => x.isStage).state;
  const read = i => c.readouts[i].number;
  const set = (i, v) => { c.states[i].set(v); api.rerender(); };
  const step = dt => { c.loops[0].stepOnce(dt); return scene(); };
  const press = name => {
    const button = Array.from(root.querySelectorAll("button")).find(b => b.textContent.trim() === name);
    if (!button) throw new Error(id + " 找不到 " + name);
    button.dispatch("click", {});
    api.rerender();
  };
  try { check({ scene, read, set, step, press }); }
  finally { api.stop(); root._plAbort?.abort(); }
}

R.section("振動、流體及熱量測量");
for (const [m,p] of [[.1,2000],[1,800],[4,100],[1.79,1265]]) {
  lab("phase-change", ({ scene, set, step }) => {
    set(0,m); set(1,p);
    const tm=m*334000/p, end=tm+40*m*4186/p;
    const duration=4.6+1.6*Math.log10(1+tm/60);
    const start=scene(), ice=step(duration*.5*tm/end);
    const water=step(duration*.5), stop=step(2*duration);
    R.ok(start.f===0 && start.elapsed===0 && start.temp===0 &&
      near(ice.f,.5) && ice.temp===0 && near(ice.elapsed,tm/2) &&
      near(water.f,1) && near(water.temp,20) && near(water.elapsed*p,m*(334000+4186*20),1e-6) &&
      near(stop.elapsed,end) && near(stop.temp,40), m+" kg、"+p+" W 的加熱紀錄在熔化及升溫時共用時間軸並守恆");
    set(0,m===1?2:1);
    R.ok(scene().elapsed===0 && scene().temp===0 && scene().f===0, "換冰量後重新取樣");
  });
}
lab("pendulum-measure-g", ({ scene, set, step }) => {
  set(0, 0.4);
  const period = 2 * Math.PI * Math.sqrt(0.4 / 9.8);
  R.ok(step(0.8 * period).swings === 0 && step(0.2 * period).swings === 1, "擺球再回到起始相位才算一次全振動");
  set(1, 5);
  R.ok(scene().swings === 0 && step(6 * period).swings === 5 && near(scene().t, 5 * period), "換計數目標就歸零，碼錶停在指定次數");
});
lab("buoyancy", ({ scene, step, set }) => {
  R.ok(near(scene().sub, 0.6) && step(0.04).sub < 0.1 && near(step(7).sub, 0.6), "木塊從液面放手，回到密度比決定的吃水線");
  set(0, 1500);
  R.ok(scene().supported && near(scene().fb, 2 / 3), "沉底時浮力不足的部分由槽底支持");
});
lab("spring-scale-buoyancy", ({ scene, read, set }) => {
  set(0, 1200); set(2, 100); set(3, "1260");
  R.ok(scene().loose && scene().xr === 0 && read(1) === 0 && near(scene().effective, 1200 / 1260), "鹽水夠濃時吊繩鬆弛，彈簧秤不出現負拉力");
  set(0, 8000); set(1, 800); set(2, 0);
  R.ok(near(scene().xr, read(0)) && scene().capacity >= read(0), "最大砝碼的讀數仍在量程內");
});
lab("gas", ({ scene, read, set }) => {
  const square = k => scene().ps.reduce((sum, p) => sum + p[k] ** 2, 0);
  const x = square("vx"), v = read(2);
  R.ok(x > 0 && near(x, square("vy")) && near(x, square("vz")), "分子的三個速度分量均分初始動能");
  set(1, 600);
  R.ok(near(read(2), v * Math.sqrt(2)), "絕對溫度加倍，方均根速率放大根號二倍");
});
lab("heat", ({ scene, read, press, step }) => {
  press("接觸");
  const { T1, T2 } = step(0.5);
  R.ok(T1 < 80 && T2 > 20 && near(2 * T1 + T2, 180), "熱接觸途中兩杯總能量守恆");
  step(6);
  R.ok(near(scene().T1, 60) && near(scene().T2, read(0)), "兩杯最後停在同一個平衡溫度");
});
lab("thermo1", ({ scene, read, set }) => {
  for (const [q, w] of [[-50, 100], [100, -50]]) {
    set(0, q); set(1, w);
    R.ok(read(0) === q - w && scene().T === 300 + 1.2 * (q - w), "內能變化 " + (q - w) + " J 時溫度計未截斷");
  }
});
lab("surface-tension", ({ scene, step, read }) => {
  R.ok(scene().hs.every(x => x === 0), "剛插入的毛細管尚未到達理論高度");
  const h = step(0.1).hs[1];
  R.ok(h > 0 && h < read(0), "示範單步後水柱逐漸爬升");
});
lab("metal-specific-heat", ({ scene, step, read }) => {
  R.ok(scene().water === 18 && step(1.8).lift === 1 && scene().water === 18, "金屬未放入前，熱量計仍是水的初溫");
  R.ok(near(step(5).water, read(0), 0.02), "接觸後水溫才趨近平衡值");
});
lab("heat-conduction", ({ scene, step, set }) => {
  R.ok(scene().temps.every(v => v === 20) && scene().drops.every(v => !v), "銅棒從室溫開始，沒有先融化的封蠟");
  const { temps, drops } = step(10);
  R.ok(temps.every((v, i) => near(v, 90 - 70 * (i + 0.6) / 7.2, 0.01)), "到穩態時銅棒的溫度沿長度線性下降");
  R.ok(drops.every((v, i) => v === (i < 3 ? 1 : 0)), "剛好等於熔點的穩態上界不算提前脫落");
  set(0, 5);
  R.ok(scene().drops.every(v => !v), "兩端均低於熔點時全數留在棒上");
});
lab("newton-cooling", ({ step, read }) => {
  R.ok(near(step(read(2) / 12).T, 57.5), "經過一個減半時間，水與室溫的差剩一半");
  const { t, curve } = step(30);
  R.ok(t === 300 && curve[0][0] === 0 && curve.at(-1)[0] === 300, "冷卻記錄由初始點到五分鐘整");
});
lab("four-stroke-engine", ({ scene, step }) => {
  step((360 - scene().phi) / 480);
  const s = scene();
  const expected = 100 * 9 ** 1.4 + 0.4 * 900 * 1000 / 62.5;
  R.ok(s.stroke === 2 && near(s.volume, 62.5) && near(s.pressure, expected), "曲軸轉至點火死點時壓力符合等容加熱");
  R.ok(step(180 / 480).pressure === 100, "排氣開始，壓力回到大氣壓");
});
lab("brownian-diffusion", ({ step }) => {
  let s;
  for (let i = 0; i < 5; i++) s = step(0.05);
  const measured = s.ink.reduce((sum, p) => sum + (p.x - p.x0) ** 2, 0) / s.ink.length;
  R.ok(near(s.hist.at(-1)[1], measured), "逐粒由出發點量水平位移，再取平方平均");
});

R.section("波動及光學的邊界條件");
lab("superposition", ({ read, set }) => {
  set(2, 180);
  R.ok(read(1) === 0, "等振幅的兩波反相時精確抵銷");
  set(1, 12);
  R.ok(read(1) === 4, "反相而振幅不同時留下振幅差");
});
lab("standing-wave", ({ scene, read, set }) => {
  set(0, 6); set(1, 200);
  R.ok(read(0) === 150 && read(1) === 7 && near(scene().w, 2 * Math.PI * 150 / 20), "4 m 弦的波速、節點與慢放週期一致");
});
lab("doppler", ({ step, read, set }) => {
  set(0, 340); set(2, 0);
  R.ok(!Number.isFinite(read(2)), "音源恰達音速，觀察者在前方時收不到波");
  step(1);
  R.ok(near(read(2), 300), "音源通過後可以收到向後傳來的半頻聲音");
});
lab("resonance-tube-sound-speed", ({ scene, set, press }) => {
  set(1, 0.5); press("記錄這個共鳴點");
  R.ok(!scene().records.length, "遠離第一共鳴點時不採計");
  set(1, 0.16); press("記錄這個共鳴點");
  R.ok(scene().records.length === 1 && near(scene().records[0][1], 0.16), "記錄學生實際調出的長度");
});
lab("lens-displacement", ({ scene, set, press }) => {
  set(0, 320); set(1, 20);
  press("定位近端像"); press("記錄清晰像位置"); press("記錄清晰像位置");
  const s = scene(), x = s.recorded[0];
  R.ok(s.recorded.length === 1 && s.ho * (320 - x) / x < 68, "大倍率倒像在屏內，重複近端量測只有一筆");
  press("定位遠端像"); press("記錄清晰像位置");
  R.ok(scene().recorded.length === 2, "移過中點後可取得第二個共軛位置");
});
lab("plane-mirror", ({ scene, read, set }) => {
  set(4, 120);
  R.ok(read(4) === 2, "120° 夾鏡，物體在角平分線上時兩像");
  set(5, 0.3);
  R.ok(read(4) === 3 && scene().imgs.length === 3, "物體偏離角平分線後，兩個不同二次反射位置中的一個形成第三像");
});
R.done();
