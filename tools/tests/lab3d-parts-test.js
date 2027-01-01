/* Focused checks for the shared instrument factories and their actual disposal path.
 * Run from the project root with node tools/tests/lab3d-parts-test.js. */
"use strict";
const assert = require("node:assert/strict");
require("./harness.js");
const PL = window.PhysicsLab;
window.PhysicsLabNoProbe = true;
document.documentElement.getAttribute = () => "light";
const { T, defs } = require("./_lib.js").loadScenes();
const { P, M } = PL.lab3d.kit;
const near = (a,b) => assert(Math.abs(a-b) < 1e-5, a + " ≠ " + b);
const arm = P.clampArm(16), carrier = P.rider(10);
for (const [body, screw, axis] of [[arm,arm.children[2],"z"],[arm,arm.children[3],"y"],[carrier,carrier.children[3],"z"]]) {
  body.updateMatrixWorld(true);
  const [shaft,grip,washer] = screw.children, base = body.children[0];
  const bounds = o => {
    o.geometry.computeBoundingBox();
    return o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld);
  };
  const b=bounds(base), w=bounds(washer), h=bounds(grip), s=bounds(shaft);
  assert(h.min[axis] > b.max[axis] && s.min[axis] > b.min[axis] && s.min[axis] < b.max[axis]);
  near(w.min[axis], b.max[axis]); near(w.max[axis], h.min[axis]);
  assert(h.max[axis] > s.max[axis] && s.max[axis] >= h.min[axis]);
  const g=grip.geometry;
  assert(g.index===null && g.attributes.normal.array.every(Number.isFinite));
}
const reusable=[M.glass,M.pane,M.lensGlass,M.wood,M.dark,M.black,M.enamel,M.brass,M.steel,M.red,
  ()=>M.tint(0xc8352b,.4),()=>M.flat(0xe0661a,.75)];
const keep=reusable.map(make=>make());
assert.equal(new Set(keep).size,keep.length);
assert.notEqual(M.tint(0xc8352b,.4),M.tint(0xc8352b,.5));
for(const g of [M.glass(),M.pane(),M.lensGlass()]) {
  assert(g.isMeshPhysicalMaterial && g.transparent && !g.depthWrite && g.side===T.DoubleSide);
}
assert(M.pane().opacity < M.glass().opacity);
const shader={fragmentShader:"#include <tonemapping_fragment>"};
M.glass().onBeforeCompile(shader);
assert(shader.fragmentShader.includes("glassRim") && shader.fragmentShader.includes("#include <tonemapping_fragment>"));
assert.notEqual(M.glass().customProgramCacheKey(),M.pane().customProgramCacheKey());
const original=keep.map(m=>[m.color.getHex(),m.opacity,m.transparent,m.depthWrite]);
const totals={shared:0,disposals:0,instances:0,shadows:0};
function audit(st,id){
  const events = new Map(), listeners = new Map();
  function watch(o) {
    if(!o||events.has(o))return;
    const count=()=>events.set(o,events.get(o)+1);
    events.set(o,0); listeners.set(o,count); o.addEventListener("dispose",count);
  }
  let ghosts=0;
  st.scene.traverse(o=>{
    watch(o.geometry);
    if(o.isLight && o.shadow && o.castShadow) {
      // The test renderer doesn't allocate targets; make the real r188 dispose()
      // observable with a disposable texture in each slot.
      o.shadow.map=new T.CanvasTexture(document.createElement("canvas"));
      o.shadow.mapPass=new T.CanvasTexture(document.createElement("canvas"));
      watch(o.shadow.map); watch(o.shadow.mapPass); totals.shadows++;
    }
    if(o.isInstancedMesh) {
      watch(o);watch(o.instanceMatrix);watch(o.instanceColor);totals.instances++;
    }
    for(const m of [o.material].flat().filter(Boolean)) {
      if(id==="lens" && m.transparent && m.opacity===.3 && !m.depthWrite) {
        assert(!m.userData.keep,"translucent candle clone inherits the cache flag");ghosts++;
      }
      watch(m);watch(m.map);
    }
  });
  if(id==="lens")assert(ghosts>=4,"virtual candle present");
  st.destroy(); st.destroy();
  events.forEach((n,o)=>{
    if(o.userData?.keep)totals.shared++;else totals.disposals++;
    assert.equal(n,o.userData?.keep ? 0 : 1,id+" "+(o.type||o.constructor.name)+" dispose count");
    o.removeEventListener("dispose",listeners.get(o));
  });
  keep.forEach((m,i)=>{
    assert(m.userData.keep);assert.equal(reusable[i](),m);
    assert.deepEqual([m.color.getHex(),m.opacity,m.transparent,m.depthWrite],original[i]);
  });
}
for (let i=0;i<2;i++) {
  for(const [id,s] of [
    ["ac-generator",{th:Math.PI/2,w:3,B:.5,R:10,E0:1.5,e:1.5,i:.15}],
    ["em-polarization",{a:60,b:10,v:5,t:0}],
    ["lens",{conv:true,f:15,u:10,v:-30,m:3,real:false,hObj:12,lens:45,bench:120,screen:null,off:0,t:0}],
    ["solenoid-field",{L:30,R:2,N:300,I:2,x:0,dir:1,B:2.49,B0:2.513,lines:[],key:"alloc",at:()=>[-1,0]}]
  ]) {
    const st=PL.lab3d.createStage(document.createElement("div"),defs[id],{title:id,points:[],color:"#2f6f5b"});
    st.push(s);st.still("main");
    if(id==="solenoid-field"){
      let disposed=0;
      st.world.traverse(o=>{if(o.material===M.glass())o.geometry.addEventListener("dispose",()=>disposed++);});
      st.push({...s,N:600});st.still("main");assert.equal(disposed,1,"old former released on coil change");
    }
    audit(st,id);
  }
}
assert(totals.shadows>=8 && totals.instances>=10 && totals.shared>0);
console.log("lab3d parts OK",totals);
