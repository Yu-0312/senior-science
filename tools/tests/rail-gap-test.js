/*
 * rail-gap-test.js — #094 受限熱伸長與屈曲條件分開
 *
 * 鋼軌受熱自由伸長 ΔL = αL₀ΔT；伸長超過伸縮縫後，鋼軌受壓、不再伸長，
 * 軸向壓應力 σ = E(ΔL − 縫寬)/L₀。舊版把「縫用完」直接畫成擠壓挫曲（彎曲的軌道、
 * 「擠壓挫曲」字樣、3D 的翹起梁），等於把一個穩定問題說成必然結果。
 * 這裡釘住三件事：
 *   1. 模型判讀在三種情況下的說法（還夠用／剛好閉合／受壓 + 應力），且不宣稱挫曲
 *   2. 2D 主畫面的標籤：受壓時才出現「受壓 … MPa」，且不再有「擠壓挫曲」
 *   3. 3D 教具：軌道全程筆直、左右軌不互相穿過，紅色軸向箭頭只在受壓時出現
 */
// ledger-deps: js/experiments/advanced.js, js/lab3d/board-em.js, js/missions/spatial.js, js/missions/hardware.js, js/teacher-presets.js, js/advanced-curriculum.js, js/vendor/three-lab.min.js, js/sim-bench.js
require("./harness.js");
const fs = require("node:fs"), path = require("node:path"), vm = require("node:vm");
const { reporter } = require("./_lib.js");
const ROOT = process.env.PL_ROOT || path.resolve(__dirname, "../..");
const PL = window.PhysicsLab, R = reporter();
document.documentElement.getAttribute = () => "dark";

/* 主畫布上的字 */
let texts = [], stage = null;
const make = document.createElement.bind(document);
document.createElement = tag => {
  const el = make(tag);
  if (tag !== "canvas" || !el.getContext) return el;
  const get = el.getContext.bind(el);
  el.getContext = kind => {
    const ctx = get(kind);
    if (ctx && !ctx.__read) {
      ctx.__read = true; const fill = ctx.fillText;
      ctx.fillText = function (s) { if (!stage || this === stage) texts.push(String(s)); return fill && fill.apply(this, arguments); };
    }
    return ctx;
  };
  return el;
};

let LAST = null;
PL._hooks.onBuilt(c => { LAST = c; });
const root = document.createElement("div"); root.dataset = { simId: "thermal-expansion" };
const api = PL.get("thermal-expansion").build(root), c = LAST;
stage = c.canvases.find(q => q.isStage).ctx;
const S = c.sliders, read = label => c.readouts.find(r => r.label === label);
const status = () => read("模型判讀").value;
const set = (L, T) => { S[0].write(L); S[1].write(T); texts = []; api.rerender(); };
const ALPHA = 1.2e-5, GAP = 10, E = 200e9;
const freeOf = (L, T) => L * ALPHA * T * 1000;                       // mm
const stressOf = (L, T) => E * (freeOf(L, T) - GAP) / 1000 / L / 1e6; // MPa
const near = (a, b, tol) => Math.abs(a - b) <= tol;

R.section("模型判讀：伸長未達縫寬時鋼軌自由");
{
  set(2.4, 120);
  R.ok(near(read("伸長 ΔL").number, freeOf(2.4, 120), 0.01), "預設 2.4 m、120 K 的伸長是 3.46 mm", String(read("伸長 ΔL").number));
  R.ok(/伸縮縫還夠用/.test(status()) && !/受壓/.test(status()), "縫還夠用時不說受壓", status());
  R.ok(!texts.some(t => /受壓/.test(t)), "畫面上沒有受壓標籤");

  set(12, 60);
  R.ok(near(read("伸長 ΔL").number, freeOf(12, 60), 0.01), "12 m、60 K 的伸長是 8.64 mm", String(read("伸長 ΔL").number));
  R.ok(/伸縮縫還夠用/.test(status()) && !/受壓/.test(status()), "8.64 mm 仍未用完 10 mm 的縫", status());
}

R.section("模型判讀：縫閉合後受壓，應力依軸向壓縮計算");
{
  set(12, 120);
  const s = status(), p = stressOf(12, 120);
  R.ok(near(read("伸長 ΔL").number, 17.28, 0.01), "自由伸長仍是 17.28 mm（模型判讀說的是自由伸長量）", String(read("伸長 ΔL").number));
  R.ok(near(p, 121.3, 0.2), "12 m、120 K 的軸向壓應力約 121 MPa", p.toFixed(1));
  R.ok(/伸縮縫已閉合/.test(s) && /鋼軌受壓 121 MPa/.test(s), "判讀寫出已閉合與 121 MPa", s);
  R.ok(/不再伸長|已閉合/.test(s), "閉合後不再自由伸長");
  R.ok(/是否挫曲看側向約束/.test(s), "挫曲只寫成要看側向約束的條件", s);
  R.ok(!/擠壓挫曲|已經挫曲|必然挫曲|會挫曲/.test(s), "判讀不宣稱鋼軌已經挫曲");

  set(12, 300);
  const s3 = status(), p3 = stressOf(12, 300);
  R.ok(near(p3, 553.3, 0.5), "12 m、300 K 的軸向壓應力約 553 MPa", p3.toFixed(1));
  R.ok(/鋼軌受壓 553 MPa/.test(s3), "判讀跟著升溫寫出 553 MPa", s3);
  R.ok(p3 > p && /側向約束/.test(s3), "溫差加大只提高壓應力，挫曲條件不變");
  R.ok(texts.some(t => /^受壓 553 MPa$/.test(t)), "畫面上的受壓標籤跟著更新", texts.filter(t => /受壓/.test(t)).join("、"));
}

R.section("模型判讀：縫寬邊界");
{
  set(8.33, 100);
  R.ok(freeOf(8.33, 100) < GAP && /伸縮縫還夠用/.test(status()), "8.33 m、100 K（9.996 mm）還差一點", status());
  R.ok(!texts.some(t => /受壓/.test(t)), "差一點時畫面上沒有受壓標籤");
  set(8.4, 100);
  R.ok(freeOf(8.4, 100) > GAP && /伸縮縫已閉合/.test(status()), "8.4 m、100 K（10.08 mm）已越過縫寬", status());
  R.ok(/鋼軌受壓 2 MPa/.test(status()), "剛越過時應力很小（2 MPa）", status());
  R.ok(texts.some(t => /^受壓 \d+ MPa$/.test(t)), "剛越過時畫面出現受壓標籤");
}

R.section("2D 畫面：受壓標籤只在受壓時出現，且不再畫擠壓挫曲");
{
  set(2.4, 120);
  R.ok(!texts.some(t => /挫曲/.test(t)) && !texts.some(t => /受壓/.test(t)), "未閉合：沒有挫曲或受壓字樣");
  set(12, 120);
  R.ok(texts.some(t => /^受壓 121 MPa$/.test(t)), "閉合：畫出「受壓 121 MPa」");
  R.ok(!texts.some(t => /擠壓挫曲|挫曲/.test(t)), "閉合：畫面上不再有挫曲字樣");
  R.ok(texts.some(t => /剩餘縫寬 0 mm/.test(t)), "閉合：剩餘縫寬為 0");
}

R.section("3D 教具：軌道筆直、不互相穿過，受壓才有軸向箭頭");
{
  const source = file => fs.readFileSync(path.join(ROOT, file), "utf8");
  const ctx = vm.createContext({ window: {} });
  const run = file => vm.runInContext(source(file), ctx, { filename: file });
  run("js/vendor/three-lab.min.js");
  vm.runInContext("window.THREE=THREE", ctx);
  run("js/missions/spatial.js"); run("js/missions/hardware.js");
  for (const file of fs.readdirSync(path.join(ROOT, "js/lab3d")).filter(f => /^board-.*\.js$/.test(f))) run("js/lab3d/" + file);
  const B = ctx.window.ProbeLab.spatial, id = "lesson:thermal-expansion";
  R.ok(B.models.has(id), "3D 模型已註冊");
  const scene = (L, T, mm) => B.build(id, { state: { base: { p: [L, T], r: [mm] }, prior: [] }, controls: new Map() }).forms;
  const rails = forms => forms.filter(f => f.kind === "box" && ["steel", "chrome"].includes(f.mat) && [177, 165, 152].includes(f.at[1]) && Math.abs(f.at[2]) === 44);
  for (const [L, T, mm, label] of [[2.4, 120, 3.456, "未閉合"], [12, 120, 17.28, "閉合"], [12, 300, 43.2, "大幅越界"]]) {
    const forms = scene(L, T, mm), gap = 2.1 * Math.max(0, 10 - mm);
    const rs = rails(forms);
    R.ok(rs.length === 12, label + "：左右各三層、兩側共 12 段軌道", String(rs.length));
    R.ok(!forms.some(f => f.kind === "beam" || f.kind === "path"), label + "：沒有彎起或變形的梁");
    const left = rs.filter(f => f.at[0] < 254), right = rs.filter(f => f.at[0] > 254);
    const leftEnd = Math.max(...left.map(f => f.at[0] + f.w / 2)), rightStart = Math.min(...right.map(f => f.at[0] - f.w / 2));
    R.ok(leftEnd <= rightStart + 1e-9, label + "：左右軌不互相穿過", leftEnd.toFixed(2) + " ≤ " + rightStart.toFixed(2));
    R.ok(near(rightStart - leftEnd, gap, 0.02), label + "：軌端距離等於放大後的縫寬", (rightStart - leftEnd).toFixed(2) + " / " + gap.toFixed(2));
    const arrows = forms.filter(f => f.kind === "rod" && f.mat === "red" && near(f.r, 2.6, 1e-6));
    if (mm > 10 + 1e-9) {
      R.ok(arrows.length === 2, label + "：受壓時出現兩支軸向箭頭", String(arrows.length));
      const L0 = arrows.find(a => a.a[0] < a.b[0]), R0 = arrows.find(a => a.a[0] > a.b[0]);
      R.ok(!!L0 && !!R0 && L0.a[0] > 254 - 60 && L0.b[0] < 254, label + "：左軌箭頭指向接縫（向內受壓）");
      R.ok(!!R0 && R0.b[0] > 254 && R0.b[0] < 254 + 60, label + "：右軌箭頭指向接縫（向內受壓）");
    } else {
      R.ok(arrows.length === 0, label + "：未受壓時沒有軸向箭頭", String(arrows.length));
    }
  }
}

R.section("老師示範設定與課程地圖的說法一致");
{
  require(path.join(ROOT, "js/teacher-presets.js"));
  const preset = (PL.teacherPresets["thermal-expansion"] || []).find(p => p.label === "伸縮縫不夠寬");
  R.ok(!!preset, "有「伸縮縫不夠寬」示範設定");
  if (preset) {
    R.ok(/121 MPa/.test(preset.note) && /側向約束/.test(preset.note), "示範說明寫出 121 MPa 與側向約束", preset.note);
    R.ok(!/擠壓挫曲|已經挫曲|必然挫曲|就會挫曲/.test(preset.note), "示範說明不宣稱挫曲");
  }
  let entry = null;
  (window.PhysicsLabCurriculum.modules || []).forEach(m => (m.experiments || []).forEach(e => { if (e.id === "thermal-expansion") entry = e; }));
  R.ok(!!entry, "課程地圖有 thermal-expansion");
  if (entry) {
    const p = (entry.points || []).find(t => /伸縮縫/.test(t)) || "";
    R.ok(/受壓/.test(p) && /挫曲.*側向約束/.test(p), "課程重點把受壓與挫曲條件分開", p);
  }
}

if (api.stop) api.stop();
R.done();
