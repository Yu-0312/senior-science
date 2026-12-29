// The screen, the numbers and the separate 3D viewer must observe one experiment.
"use strict";
const assert = require("node:assert/strict");
const {window:win, document:doc} = require("./harness.js");
const PL = win.PhysicsLab;
doc.documentElement.getAttribute = () => "light";
let ctx, count=0;
PL._hooks.onBuilt(built => { ctx=built; });
function run(id,verify) {
  const root=doc.createElement("div");
  root.dataset={simId:id};
  const api=PL.get(id).build(root);
  const cv=ctx.canvases.find(c=>c.isStage);
  try{
    verify((...values)=>{
      values.forEach((value,i)=>ctx.states[i].set(value));
      api.rerender();
      count++;
      return cv.state;
    },cv,ctx.loops[0]);
  } finally { api.stop(); }
}
function near(actual,expected,tol=1e-7){
  assert(Math.abs(actual-expected)<tol,actual+" ≠ "+expected);
}
run("double-slit",(set,cv,loop)=>{
  for(const [d,L,dx] of [[.2,1,3],[.4,1,1.5],[.2,2,6]]){
    const state=set(600,d,.04,L);
    near(state.dx,dx);
    near(state.half,12);
    near(ctx.readouts[0].number,dx);
    near(state.at(0),4);
    near(state.at(dx/2),0,1e-8);
    near(state.vis,1,.0001);
  }
  for (const [mode,detect,peak] of [["single","0",1],["sum","0",2],["double","1",2]]){
    const s=set(600,.2,.04,1,mode,1,detect);
    near(s.peak,peak);
    near(s.at(0),s.peak);
    assert(s.at(s.dx/2)>.9*s.peak);
    near(s.vis,0);
    assert.equal(ctx.readouts[0].number,null);
  }
  set(400,.6,.14,.5,"double",400,"0");
  near(cv.state.half,4);
  loop.stepOnce(1);
  assert.equal(cv.state.flying.length,286);
  assert.equal(cv.state.hits.length,114);
  near(cv.state.flying.at(-1).progress,0);
  assert(cv.state.hits.every(y=>Math.abs(y)<=4));
  loop.stepOnce(51);
  assert.equal(cv.state.hits.length,20000);
  assert.equal(ctx.readouts[1].number+cv.state.flying.length,52*400);
  for (const d of [.1,.12,.14]){
    const shrunk=set(700,d);
    assert(shrunk.a<shrunk.d);
    const expanded=set(700,d,.14);
    assert(expanded.a<expanded.d);
    assert.equal(ctx.readouts[1].number,0);
    assert.equal(expanded.flying.length,0);
    assert.equal(expanded.hits.length,0);
  }
});
run("air-column-resonance",(set,cv,loop)=>{
  const grip=cv.canvas.parentNode._simDrag.list[0];
  for (const f of [100,440,800]){
    let prev=0;
    for(const L of [5,19.5,39,58.5,120]) {
      const s=set(L,f);
      near(s.kL,2*Math.PI*f*L/34300);
      assert(grip.pos.y>prev);
      prev=grip.pos.y;
      if(f===440 && L===39) assert(s.v<13);
      if(f===440 && (L===19.5 || L===58.5)) assert(s.v>99);
      loop.stepOnce(.071);
      near(cv.state.osc,Math.cos(cv.state.t*2*Math.PI*f/343));
    }
  }
});
console.log("✓",count,"slit and resonance settings, screen scale, flight times and waterline");
