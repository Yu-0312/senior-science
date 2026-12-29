/* 從空白實驗台開始。用實際的器材、點擊流程和存檔格式驗證預覽不改動實驗。 */
"use strict";
const fs = require("fs"), path = require("path"), vm = require("vm");
const { ROOT, makeEl, document, window } = require("./harness.js");
const R = require("./_lib.js").reporter();
const read = name => fs.readFileSync(path.join(ROOT, name), "utf8");
const $ = sel => document.querySelector(sel);
const events = makeEl("window");
window.addEventListener = events.addEventListener.bind(events);
window.removeEventListener = events.removeEventListener.bind(events);

// 只補 lab.html 的控制項。harness 不解析 innerHTML，須另外補分類標籤與播放圖示。
for (const [, tag, id] of read("lab.html").matchAll(/<(\w+)[^>]*\sid="(lab-[^"]+)"/g)) {
  const node = makeEl(tag);
  node.id = id; node.setAttribute("id", id);
  document.body.appendChild(node);
}
$("#lab-play").append(makeEl("svg"), makeEl("span"));
document.createElement = tag => {
  const el = makeEl(tag);
  if (tag === "button") {
    const query = el.querySelector;
    el.querySelector = sel => sel === "span" && el.innerHTML.includes("<span></span>")
      ? el.appendChild(makeEl("span")) : query.call(el, sel);
  }
  return el;
};
const frames = [];
let time = 0;
const render = () => { time += 500; frames.splice(0).forEach(cb => cb(time)); };
const context = vm.createContext({
  window, document, localStorage, location, performance, innerHeight: 800, console,
  setTimeout() {}, clearTimeout() {}, requestAnimationFrame: cb => frames.push(cb)
});
const run = name => vm.runInContext(read("js/lab/" + name + ".js"), context, { filename: name });
["lab-engine", "lab-circuit", "lab-optics", "lab-items"].forEach(run);
window.PhysicsLabLab.makeSpace = () => null;
run("lab-app");
render();
const app = window.PhysicsLabLabApp, welcome = $("#lab-empty");
const tile = type => $("#lab-tiles").children.find(b => b.textContent === window.PhysicsLabLab.types[type].name);
function choose(type) {
  const point = { button: 0, clientX: 32, clientY: 60 };
  tile(type).dispatch("pointerdown", point);
  events.dispatch("pointerup", { type: "pointerup", ...point });
  render();
}
function tap(x, y) {
  const point = { button: 0, clientX: x, clientY: y };
  $("#lab-canvas").dispatch("pointerdown", point);
  $("#lab-canvas").dispatch("pointerup", point);
  render();
}

R.section("自訂實驗室首次組裝");
R.ok(!welcome.hidden && $("#lab-empty-actions").children.length === 5, "空白時顯示五個精選範例");
R.ok($("#lab-examples").querySelectorAll("button").length === app.presets.length, "工具列保有全部範例");
tile("block").dispatch("focus");
R.ok($(".lab-preview h2").textContent === window.PhysicsLabLab.types.block.name && !$(".lab-insp .list"), "聚焦器材更新預覽，不重列範例");
const savedElsewhere = JSON.stringify({ items: [{ type: "ball", x: 50, y: 20 }] });
localStorage.setItem("pl-lab-v1", savedElsewhere);
choose("rope");
R.ok(welcome.hidden && app.ui.draw, "選繩後立即露出整張實驗台");
$("#lab-cancel").click();
render();
R.ok(!welcome.hidden && !app.ui.draw, "取消畫線後可回到起步選單");
$("#lab-start-blank").click();
events.dispatch("pagehide");
R.ok(welcome.hidden && $("#lab-undo").disabled && localStorage.getItem("pl-lab-v1") === savedElsewhere, "預覽與從空白開始都不寫檔、也不產生復原步驟");
choose("rope"); tap(120, 125);
R.ok(app.ui.place?.drawing, "只落下起點時仍是未完成的繩子");
choose("ball");
events.dispatch("pagehide");
const saved = JSON.parse(localStorage.getItem("pl-lab-v1"));
R.ok(!app.ui.place && saved.items.length === 1 && saved.items[0].type === "ball", "改放小球，存檔不夾帶零長度細繩");
R.ok($(".lab-insp-actions") && !$(".lab-preview"), "放下器材即改顯示器材設定");
$("#lab-undo").click();
R.ok(welcome.hidden && !app.state.items.length, "復原至空白頁，不重現未完成的物件或起步選單");
choose("spring"); tap(170, 120); tap(170, 245);
events.dispatch("pagehide");
const spring = JSON.parse(localStorage.getItem("pl-lab-v1")).items[0];
R.ok(spring.type === "spring" && spring.ends[1].y > spring.ends[0].y && !app.ui.place, "兩端皆已放下的彈簧會正常存檔");
R.done();
