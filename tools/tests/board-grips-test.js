/*
 * board-grips-test.js — 自學頁的參數能不能直接在器材上調
 *
 * 每個數值參數都應該在立體器材上有一個可以拖的位置，不用去動旁邊的操作台。
 * 還沒做到的列在 board-grips.json，這份清單只能變短。16 個大場景已經全部做到，
 * 由 scenes-*.js 的 axis 負責，不在這裡檢查。
 *
 *   node tools/tests/board-grips-test.js          檢查
 *   node tools/tests/board-grips-test.js --list   列出還缺的參數
 *   node tools/tests/board-grips-test.js --write  補好器材後，把清單縮短
 */
"use strict";
const fs = require("node:fs"), path = require("node:path"), vm = require("node:vm");
const { window: win, document, ROOT } = require("./harness.js");
const { allIds, reporter } = require("./_lib.js");
const R = reporter(), PL = win.PhysicsLab;
const FILE = path.join(__dirname, "board-grips.json");
const read = file => fs.readFileSync(path.join(ROOT, file), "utf8");
document.documentElement.getAttribute = () => "light";

// The observer alone, without attaching a viewer to the DOM stub.
const boards = win.PhysicsLabBoards;
win.PhysicsLabBoards = {};
require(path.join(ROOT, "js/sim-board.js"));
win.PhysicsLabBoards = boards;

const sandbox = vm.createContext({ window: {} });
const models = ["js/missions/spatial.js", "js/missions/hardware.js"]
  .concat(fs.readdirSync(path.join(ROOT, "js/lab3d")).filter(f => /^board-.*\.js$/.test(f)).map(f => "js/lab3d/" + f));
vm.runInContext(read("js/vendor/three-lab.min.js"), sandbox);
vm.runInContext("window.THREE=THREE", sandbox);
models.forEach(f => vm.runInContext(read(f), sandbox, { filename: f }));
const spatial = sandbox.window.ProbeLab.spatial;

let ctx;
PL._hooks.onBuilt(c => { ctx = c; });
const all = allIds(PL), missing = {};
let total = 0, done = 0;
all.forEach((id, n) => {
  if (!boards[id]) return;
  const root = document.createElement("div"); root.dataset = { simId: id };
  const api = PL.get(id).build(root), cv = ctx.canvases.find(c => c.isStage);
  const onModel = new Set(), usable = new Set();
  const sliders = new Map(); let k = 0;
  ctx.states.forEach((s, i) => { if (s.kind === "number") sliders.set(i, ctx.sliders[k++]); });
  const look = () => {
    const view = { state: { base: PL.boardObservation(ctx, cv), prior: [] }, controls: new Map() };
    spatial.build("lesson:" + id, view).parts.forEach(p => { if (p.lessonAxis != null && !p.choice) onModel.add(p.lessonAxis); });
    sliders.forEach((m, i) => { if (m && !m.off) usable.add(i); });
  };
  look();
  // Some controls only exist in one mode of the lesson.
  ctx.states.forEach(s => {
    if (s.kind === "number" || !s.options) return;
    const first = s.get();
    s.options.forEach(v => { s.set(v); api.rerender?.(); look(); });
    s.set(first); api.rerender?.();
  });
  const left = [...usable].filter(i => !onModel.has(i)).map(i => sliders.get(i).label);
  total += usable.size; done += usable.size - left.length;
  if (left.length) missing[String(n + 1).padStart(3, "0") + " " + id] = left;
  api.stop?.();
});

const count = o => Object.values(o).reduce((s, a) => s + a.length, 0);
if (process.argv.includes("--list")) {
  Object.entries(missing).forEach(([id, l]) => console.log("#" + id + "：" + l.join("、")));
}
const before = fs.existsSync(FILE) ? JSON.parse(fs.readFileSync(FILE, "utf8")) : {};
if (process.argv.includes("--write")) {
  fs.writeFileSync(FILE, "{\n" + Object.entries(missing).map(([id, l]) => "  " + JSON.stringify(id) + ": " + JSON.stringify(l)).join(",\n") + "\n}\n");
  console.log("已更新 tools/tests/board-grips.json：還缺 " + count(missing) + " 個參數，" + Object.keys(missing).length + " 題");
  process.exit(0);
}
const fresh = [], gone = [];
Object.entries(missing).forEach(([id, l]) => l.forEach(x => { if (!(before[id] || []).includes(x)) fresh.push("#" + id + " " + x); }));
Object.entries(before).forEach(([id, l]) => l.forEach(x => { if (!(missing[id] || []).includes(x)) gone.push("#" + id + " " + x); }));
R.ok(total > 400, "數過 " + Object.keys(boards).length + " 個自學頁的 " + total + " 個參數，" + done + " 個能在器材上調，還缺 " + count(missing) + " 個");
R.ok(fresh.length === 0, "沒有參數從器材上消失", fresh.slice(0, 8).join(" / "));
R.ok(gone.length === 0, "清單和現況一致", gone.length ? "已經做好、請跑 --write 更新清單：" + gone.slice(0, 8).join(" / ") : "");
R.done();
