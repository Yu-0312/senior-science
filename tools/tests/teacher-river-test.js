// A low landscape viewport used to give the river a negative map scale.
// Check the water before the first tick so a regression fails without hanging.
"use strict";
const assert = require("node:assert/strict");
const {window: win, document: doc} = require("./harness.js");
const PL = win.PhysicsLab;
doc.documentElement.getAttribute = () => "light";

let lesson, river, boat;
const originalWater = PL.apparatus.water, originalBoat = PL.apparatus.boatTop;
const originalLine = PL.draw.line, originalArrow = PL.draw.arrow;
PL._hooks.onBuilt(c => { lesson = c; });
PL.apparatus.water = (ctx,x,y,w,h,...rest) => {
  assert(Number.isFinite(h) && h > 0, "river scale must stay positive before drawing shore graduations");
  river = {y,w,h,ticks:[],vectors:[]};
  return originalWater(ctx,x,y,w,h,...rest);
};
PL.apparatus.boatTop = (ctx,x,y,...rest) => {
  boat = {x,y};
  return originalBoat(ctx,x,y,...rest);
};
PL.draw.line = (ctx,x,y,b,d,...rest) => {
  if (river && x === b && y === river.y - 5 && d === river.y + 4) {
    river.ticks.push(x);
    assert(river.ticks.length <= Math.ceil(river.w / 54), "bounded number of ticks");
  }
  return originalLine(ctx,x,y,b,d,...rest);
};
PL.draw.arrow = (ctx,x,y,b,d,...rest) => {
  if (river && y > river.y + river.h + 20) river.vectors.push({x,y,dx:b-x,dy:d-y});
  return originalArrow(ctx,x,y,b,d,...rest);
};
const near = (a,b) => assert(Math.abs(a-b) < 1e-6, a+" ≠ "+b);
const root = doc.createElement("div");
root.dataset = {simId:"relative-motion"};
const api = PL.get("relative-motion").build(root);
const cv = lesson.canvases.find(c=>c.isStage);
const frames = [
  [272,290,false,200], [568,294,false,200], [568,320,false,218], [640,324,false,220],
  [915,324,true,220], [915,326,true,222], [915,412,true,308],
  [320,568,false,379]
];
for (const [width,height,stage,cssHeight] of frames) {
  win.innerWidth = width; win.innerHeight = height;
  cv.canvas.parentNode.getBoundingClientRect = () => ({width:stage ? 433 : width-32});
  doc.body.classList.toggle("stage-only",stage);
  cv.fit(); api.rerender();
  assert.equal(cv.cssH,cssHeight);
  assert(river.h >= 45, "water remains visible at "+cssHeight+"px");
  assert(river.ticks.length > 2 && river.ticks.every((x,i,t) => i === 0 || x-t[i-1] >= 54-1e-6));
  for (const [speed,current,angle] of [[1,3,0],[8,1,-60],[4,6,60]]) {
    lesson.states[0].set(speed);
    lesson.states[1].set(current);
    lesson.states[2].set(angle);
    api.teacherFrame();
    const rad=angle*Math.PI/180;
    const vy=speed*Math.cos(rad), vx=speed*Math.sin(rad)+current;
    near(cv.state.pos.x,60*vx/vy); near(cv.state.pos.y,60);
    near(lesson.loops[0].t,60/vy);
    near(boat.y,river.y);
    assert(boat.x > 0 && boat.x < river.w);
    const [flow,ground,relative]=river.vectors;
    near(relative.dx+flow.dx,ground.dx); near(relative.dy+flow.dy,ground.dy);
    near(Math.hypot(relative.dx,relative.dy)/speed,flow.dx/current);
    near(-relative.dy/vy,flow.dx/current);
  }
}
api.stop();
console.log("OK",frames.length,"river heights including 218px / 220px,",frames.length*3,"crossings and velocity triangles");
