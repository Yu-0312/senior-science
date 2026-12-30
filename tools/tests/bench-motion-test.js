// Use active controls without history() when checking a new route. Old
// transcripts are replayable, but retired controls may not start a new trial.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const ctx=vm.createContext({window:{}});
for(const f of ["engine","scene","studio","mech-studio","wave-studio","em-studio",
    "spatial","focus-solids","mech-solids","wave-solids","em-solids"]){
  vm.runInContext(fs.readFileSync("js/missions/"+f+".js","utf8"),ctx,{filename:f});
}
const {studio:S,spatial:B}=ctx.window.ProbeLab;
const near=(a,b,e=1e-6)=>assert(Math.abs(a-b)<e,a+" ≈ "+b);
function play(id,actions){
  const m=S.labs.get(id);
  let v=S.frame(m,m.initial);
  for(const action of actions){
    const s=S.act(v,action);
    assert(s,id+" missing "+action[0]);
    v=S.frame(m,s);
  }
  return v;
}
const part=(v,key)=>B.build(v.spec.id,v).parts.find(p=>p.key===key);
function replayOnly(id,past){
  const m=S.labs.get(id),steps=S.history(m,past);
  assert.equal(steps.length,past.length+1,id);
  const last=S.frame(m,steps.at(-1).state);
  assert(last.met||last.won,id);
  const before=S.frame(m,steps.at(-2).state);
  assert.equal(S.act(before,past.at(-1)),null,id);
}
// Moving the wave one cell in either direction moves the first bead down.
// The second bead and the half-cell snapshot distinguish the two waves.
{
  const id="wave-types",v=play(id,[]),right=S.labs.get(id).example;
  const start=[["shutter",274,20]],left=start.concat([["bead1",193,205],["@next"]]);
  const trace=["draw",107,142,193,184,279,184,365,163,451,163];
  assert.equal(part(v,"shutter").kind,"slide");
  assert.equal(part(v,"bead1").kind,"slide");
  assert(!play(id,start.concat([right[1]])).met);
  assert(!play(id,[["shutter",296,20],left[1]]).met);
  assert(play(id,[...left,trace]).won);
  assert(play(id,right).won);
  assert(!play(id,[...left,right.at(-1)]).won);
  assert(!play(id,[...right.slice(0,3),trace]).won);
  replayOnly(id,[["k0",107,163],["k1",193,121]]);
}
// Angular dial readings are independent of how far from the pivot a hand
// touches. The second reflection has a shorter normal distance on return.
{
  const id="plane-mirror",v=play(id,[]),first=240;
  const arm=part(v,"turn");
  assert(arm.points.length>12);
  for(let i=-9;i<=3;i++){
    const theta=Math.atan2(174,112)+i*4*Math.PI/180;
    for(const r of [68,100,136]){
      const [x,y]=[Math.round(66+r*Math.sin(theta)),Math.round(191-r*Math.cos(theta))];
      const after=play(id,[["turn",x,y]]);
      near(after.state.base[1],66+112*Math.tan(theta));
      assert.equal(after.met,i===0);
    }
  }
  assert(!play(id,[["turn",66,191]]).met);
  replayOnly(id,[["aim",first,79]]);
  const next=S.labs.get(id).example.slice(0,2);
  const second=Math.round(66+(414-66)*112/(112+68));
  const trace=x=>["bounce",x,79,414,147];
  assert(!play(id,[...next,trace(first)]).won);
  assert(!play(id,[...next,trace(second)]).won);
  assert(!play(id,[...next,["glass",second,25],["bounce",second,79,375,210,414,147]]).won);
  assert(play(id,[...next,["glass",second,25],trace(second)]).won);
}
// The free first launch and the constrained follow-up have different
// mechanisms. Moving the post keeps range fixed. Moving the velocity
// carriage changes range along the previous direction.
{
  const id="projectile",m=S.labs.get(id),prefix=m.example.slice(0,3);
  assert.equal(part(play(id,[]),"aim").kind,"pad");
  const slide=part(play(id,prefix),"aim");
  for(const [x,y,z,u,v] of slide.points){
    near(x,u);near(y,v);
    near((x-39)/(203-y),9/12);
  }
  const change=m.example.slice(0,4),v=play(id,change),[ax,ay]=v.state.base;
  near(ax/ay,9/12);
  const lift=part(v,"apex");
  for(const [x,y,z,u,v] of lift.points){
    near(x,lift.points[0][0]);near(y,v);
    assert(z>0);
  }
  for(const y of [39,80,118,145]){
    const [bx,by]=play(id,[...change,["apex",209,y]]).state.base;
    near(ax*ay,bx*by);
  }
  assert(play(id,m.example).won);
}
// Change one physical release, leave the rest of the original recording
// unchanged and check both the stored measurement and the final decision.
let points=0;
for(const [id,j,axis] of [
  ["friction-thermal",2,1],["resonance-phase-lag",0,1],
  ["spring-scale-buoyancy",0,2],["rutherford",2,2],["rutherford",4,2]
]){
  const m=S.labs.get(id),before=m.example.slice(0,j),after=m.example.slice(j+1);
  const v=play(id,before),[key,x,y]=m.example[j],c=v.controls.get(key);
  const expected=S.act(v,[key,x,y]);
  assert.equal(typeof c.align,"function");
  let changed=false;
  for(let dx=-2;dx<=2;dx++)for(let dy=-2;dy<=2;dy++){
    if(dx*dx+dy*dy>5)continue;
    const raw=[x+dx,y+dy],fixed=[key,...S.pointer(c,raw)];
    assert.equal(fixed[axis],m.example[j][axis]);
    assert.deepEqual(S.act(v,fixed),expected,id);
    assert(play(id,[...before,fixed,...after]).won,id);
    const exact=[key,...raw];
    const byKey=S.act(v,exact),record=S.history(m,[...before,exact]).at(-1).state;
    assert.deepEqual(record,byKey);
    if(JSON.stringify(byKey)!==JSON.stringify(expected))changed=true;
    points++;
  }
  assert(changed,id+" fine adjustments should still be available");
  // TouchEvent positions travel through Float32 on a 320 px display.
  // Retain a true two-unit release on both sides of each division.
  for(const d of [-2,2]){
    const pt=[x,y];pt[axis-1]+=d;
    const float=pt.map((n,i)=>{
      const start=i?268.109375:15.59375,scale=i?144.390625/240:288.796875/480;
      return (Math.fround(start+n*scale)-start)/scale;
    });
    assert.deepEqual(S.act(v,[key,...S.pointer(c,float)]),expected,id+" Float32 "+d);
  }
  if(id==="friction-thermal"){
    assert.equal(S.pointer(c,[242.01,69])[0],242,"retain fine measurements outside the 2-unit detent");
  }
  const adjacent=[x,y];
  adjacent[axis-1]+=id==="friction-thermal"?14:id==="resonance-phase-lag"?20:id==="rutherford"?5:10;
  assert.notDeepEqual(S.act(v,[key,...S.pointer(c,adjacent)]),expected,id);
}
console.log("✓ opposite waves, angular reflection, projectile constraints and "+points+" nearby releases");
