// Verify the visible I–V curve, emitted particles and power readings together.
// Running this file in its own process avoids retaining the captured plot.
"use strict";
const assert=require("node:assert/strict");
const {window:win,document}=require("./harness.js");
const PL=win.PhysicsLab, original=PL.graph;
document.documentElement.getAttribute=()=>"light";
let ctx,current,potential;
PL._hooks.onBuilt(built=>ctx=built);
PL.graph=function(cv,box,domain){
  const g=original(cv,box,domain),plot=g.fn;
  if(domain.x0===-3&&domain.x1===3)g.fn=function(f,...rest){
    current=f;return plot.call(g,f,...rest);
  };
  return g;
};
const root=document.createElement("div");root.dataset={simId:"photoelectric"};
const api=PL.get("photoelectric").build(root);
const [frequency,intensity,metal]=ctx.states;
const scene=ctx.canvases.find(c=>c.isStage);
let cases=0;
try{
  for(const work of [2.3,2.9,4.3]){
    metal.set(String(work));
    for(const f of [3,5.5,6,7,8,10,10.5,12])for(const percent of [0,10,60,100]){
      intensity.set(percent);frequency.set(f);current=null;api.rerender();
      const state=scene.state;
      assert.equal(+state.Wf,work);
      const k=0.414*f-work,active=k>0&&percent>0;
      assert.equal(typeof current,"function");
      potential=Math.max(k,0);
      assert.equal(state.electrons.length,active?percent/10:0);
      assert(state.electrons.every(p=>p.x>state.cath&&p.x<state.anode&&Number.isFinite(p.y)));
      assert.equal(current(-3),0);
      assert.equal(current(-potential),0);
      assert.equal(current(0),active?percent/100:0);
      assert.equal(current(3),active?percent/100:0);
      if(active)assert(Math.abs(current(-potential/2)-percent/200)<1e-9);
      assert.equal(ctx.readouts[0].number,active?k:null);
      assert.equal(ctx.readouts[2].number,active?k:null);
      assert.equal(ctx.readouts[4].number,k);
      assert.equal(ctx.readouts[5].number,active?percent:0);
      assert.equal(state.saturation,active?percent/100:0);
      if(!active){
        assert.equal(ctx.readouts[0].value,percent?"無光電子":"光源關閉");
        assert.equal(ctx.readouts[2].value,"不適用");
      }
      cases++;
    }
  }
}finally{
  api.stop(); PL.graph=original;
}
console.log("✓",cases,"metal, frequency and flux combinations agree across the tube and I–V graph");
