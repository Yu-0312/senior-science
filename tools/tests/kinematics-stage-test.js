// Exercise both ends of the controls, including a coarse step across the last frame.
"use strict";
const assert = require("node:assert/strict");
const { window: win, document: doc } = require("./harness.js");
const PL = win.PhysicsLab;
let ctx, count=0;
doc.documentElement.getAttribute = () => "light";
PL._hooks.onBuilt(built => { ctx=built; });
function run(id,settings,verify) {
  const root=doc.createElement("div");
  root.dataset={simId:id};
  const api=PL.get(id).build(root);
  try{
    settings.forEach((value,i)=>ctx.states[i].set(value));
    api.rerender();
    const stage=ctx.canvases.find(c=>c.isStage);
    verify(stage,ctx.loops[0],api.moments);
    count++;
  } finally { api.stop(); }
}
function near(a,b,tol=1e-7) {
  assert(Math.abs(a-b)<tol, String(a)+" ≠ "+b);
}
for(const v of [-8,0,20]) for(const a of [-6,0,6]){
  run("uniform-accel",[v,a],(stage,loop,moments)=>{
    for(const moment of moments){
      moment.apply();
      const {x,v:speed,viewMin,viewMax}=stage.state;
      near(x,v*loop.t+a*loop.t**2/2);
      near(speed,v+a*loop.t);
      assert(x>=viewMin && x<=viewMax);
    }
  });
}
for(const h of [5,45,80]) for(const g of [1.6,9.8,20]){
  run("freefall",[h,g],(stage,loop,moments)=>{
    const duration=Math.sqrt(2*h/g);
    moments[0].apply();
    loop.stepOnce(duration/2);
    near(stage.state.y,h/4);
    loop.stepOnce(duration/2+.08);
    near(stage.state.y,h);
    near(loop.t,duration);
    stage.state.strobe.forEach((y,i)=>near(y,g*((i+1)*.18)**2/2));
    near(ctx.readouts[1].number,g*duration,.051);
  });
}
for(const v of [5,45]) for(const deg of [5,45,85]) for(const h of [0,15]){
  run("projectile",[v,deg,h],(stage,loop,moments)=>{
    const a=deg*Math.PI/180,vx=v*Math.cos(a),vy=v*Math.sin(a);
    const t=(vy+Math.sqrt(vy*vy+19.6*h))/9.8;
    moments[2].apply();
    near(stage.state.now[1],h+vy*vy/19.6);
    near(stage.state.now[4],0);
    moments[4].apply();
    near(stage.state.now[0],vx*t);
    near(stage.state.range,vx*t);
    near(stage.state.now[1],0);
  });
}
for(const speed of [1,4,8]) for(const current of [0,3,6]) for(const angle of [-60,0,60]){
  run("relative-motion",[speed,current,angle],(stage,loop)=>{
    const a=angle*Math.PI/180,vy=speed*Math.cos(a),vx=current+speed*Math.sin(a),duration=60/vy;
    loop.stepOnce(.3*duration);
    near(stage.state.pos.y,18);
    loop.stepOnce(.7*duration+.33);
    const {pos,trail}=stage.state;
    near(pos.y,60);
    near(pos.x,vx*duration);
    near(trail.at(-1)[0],pos.x);
    near(trail.at(-1)[1],pos.y);
    near(ctx.readouts[2].number,pos.x,.051);
  });
}
console.log("✓",count,"kinematics stage settings, apexes, flashes and shoreline arrivals");
