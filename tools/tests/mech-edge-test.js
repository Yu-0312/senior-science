// Run from the project root with node tools/tests/mech-edge-test.js.
// Compare reachable designs against independent physical checks, including
// non-demonstration solutions and mistakes that match only the end reading.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const root=process.env.PL_ROOT||process.cwd(),ctx=vm.createContext({window:{}});
for(const f of ["engine","catalog","scene","studio","mech-studio","spatial","mech-solids"]){
  const file=path.join(root,"js/missions",f+".js");
  vm.runInContext(fs.readFileSync(file,"utf8"),ctx,{filename:file});
}
const {studio:S,spatial:B}=ctx.window.ProbeLab;
const final=new Map();
const project=([x,y,z])=>[(x+.02*z)/480,(y+.5*z)/240,0,1];
function change(v,...a){
  const next=S.act(v,a);
  assert(next,v.spec.id+" missing "+a[0]);
  const result=S.frame(v.spec,next);
  assert(!/undefined|NaN|Infinity/.test(result.reading));
  return result;
}
for(const id of ["force-time-profile","work-angle","truss-bridge"]){
  const m=S.labs.get(id),history=S.history(m,m.example);
  assert.equal(history.length,m.example.length+1);
  assert.equal(m.stages.length,2);
  for(const [j,{state}] of history.entries()){
    const v=S.frame(m,state),model=B.build(id,v);
    if(j)assert(!S.same(state,history[j-1].state),id+" unchanged example");
    assert.equal(v.won,j===m.example.length);
    assert.equal(v.met,m.example[j]?.[0]==="@next");
    if(m.example[j-1]?.[0]==="@next")final.set(id,v);
    for(const c of v.controls.values()){
      if(c.key==="@next"||!c.apply)continue;
      const p=model.parts.find(p=>p.key===c.key);
      assert(p,id+" missing 3D control "+c.key);
      if(c.kind!=="drag")continue;
      const g=B.guide(p,project,480,240);
      assert(g,id+" missing projected guide "+c.key);
      const [x,y]=g.read(0,0).value;
      assert(Math.hypot(x-c.x,y-c.y)<1.1,c.key+" jumps when picked up");
      assert(S.same(S.act(v,[c.key,x,y]),state),c.key+" changes on pickup");
    }
  }
  assert(S.load(m,JSON.stringify({proof:m.example})).proof);
  assert.equal(S.load(m,JSON.stringify({proof:m.task.example})).proof,null);
}

{
  // The trapezoid integrals of all reachable cam settings. Integrate each
  // ramp by its midpoint and check both the intermediate and final speeds.
  const start=final.get("force-time-profile");
  const key=v=>v.state.base.join(","),queue=new Map([[key(start),start]]),solutions=[];
  for(const [label,v] of queue){
    const values=Array.from(v.state.base),F=[0,...values,0];
    const speeds=[0];
    for(let t=0;t<4;t++)speeds.push(speeds[t]+(F[t]+F[t+1])/4);
    assert.equal(speeds[4],6,"moving a pin changed the final velocity");
    assert.equal(v.won,Math.max(...F)<=5&&speeds[2]>=3.5&&speeds[2]<=3.75);
    assert(v.reading.includes("v₂ = "+speeds[2]+" m/s"));
    if(v.won)solutions.push(label);
    const keys=["early","shear","late"];
    for(let i=0;i<3;i++)for(let j=0;j<3;j++){
      const dest=v.controls.get(keys[j]);
      const w=change(v,keys[i],dest.x,dest.y),after=values.slice();
      if(i!==j&&after[i]>0&&after[j]<6){after[i]--;after[j]++}
      assert.deepEqual(Array.from(w.state.base),after);
      if(!queue.has(key(w)))queue.set(key(w),w);
    }
  }
  assert.equal(queue.size,28);
  assert.deepEqual(solutions.sort(),["5,4,3","5,5,2"]);
  assert(!queue.get("4,6,2").won,"midpoint speed correct but peak excessive");
  assert(!queue.get("4,5,3").won,"peak reduced but insufficient early impulse");
}

{
  // Enumerate every shortest route over the track. Evaluate F·r directly
  // at the vertices, independently of how the links are folded.
  // A recorded two-arrow experiment still leads to the 10 N dial.
  // Its 20 routes and all 24 force directions remain replayable.
  const spec=S.labs.get("work-angle");
  const archived=S.history(spec,[["east",130,84],["north",405,120],["@next"]]);
  assert.equal(archived.length,4);
  const start=S.frame(spec,archived.at(-1).state),key=v=>v.state.base.slice(2).join("");
  assert(start.controls.has("linked"));
  assert(final.get("work-angle").controls.has("resultant"));
  const queue=new Map([[key(start),start]]);
  let passes=0;
  for(const [route,v] of queue){
    assert.equal(route.length,6);
    assert.equal(route.split("1").length,4);
    for(let j=1;j<6;j++){
      assert.equal(v.controls.has("bend"+j),route[j]!==route[j-1]);
      if(route[j]===route[j-1])continue;
      const w=change(v,"bend"+j);
      assert.equal(key(w),route.slice(0,j-1)+route[j]+route[j-1]+route.slice(j+1));
      assert.equal(key(change(w,"bend"+j)),route);
      if(!queue.has(key(w)))queue.set(key(w),w);
    }
    for(let k=0;k<24;k++){
      const a=k*Math.PI/12,c=Math.cos(a),s=Math.sin(a);
      const test=change(v,"linked",Math.round(104+70*c),Math.round(100-70*s));
      const work=[];
      let x=0,y=0;
      for(const t of route){
        if(t==="1")y++;else x++;
        work.push(10*(c*x+s*y));
      }
      const fit=work.every(w=>Math.abs(w)<=9)&&Math.abs(work.at(-1))<1e-8;
      assert.equal(test.won,fit,route+" at "+15*k+" degrees");
      if(test.won)passes++;
    }
  }
  assert.equal(queue.size,20);
  assert.equal(passes,16,"both force directions and alternate routes");
  const unmodified=change(start,"linked",153,149);
  assert(!unmodified.won&&unmodified.reading.includes("Σ = 0 J"),"total alone is insufficient");
}

{
  // Two wind tests must concern the very same joint location. Predict
  // reactions by moments about the RIGHT support, then resolve tension by
  // horizontal equilibrium at the left foot, including the pin reaction.
  const start=final.get("truss-bridge");
  let designs=0;
  for(let a=20;a<=80;a++)for(let b=15;b<=45;b++){
    const x=a/10,h=b/10;
    const v=change(start,"joint",Math.round(50+38*x),Math.round(194-32*h));
    const safe=wind=>{
      const left=(6*(10-x)-wind*h)/10,right=6-left;
      const T=left*x/h+wind;
      return left<=3+1e-8&&right<=4.2+1e-8&&T<=4.8+1e-8;
    };
    const ok=safe(-1.5)&&safe(1.5);
    const west=change(v,"west"),east=change(v,"east");
    assert(!west.won&&!east.won);
    assert.equal(change(west,"east").won,ok);
    assert.equal(change(east,"west").won,ok);
    if(ok)designs++;
  }
  assert(designs>1);
  const approved=change(change(change(start,"joint",278,79),"west"),"east");
  assert(approved.won);
  const moved=change(approved,"joint",278,66);
  assert(!moved.won&&change(moved,"west").won,"earlier wind test cannot transfer");
  assert(!change(change(change(start,"joint",278,50),"east"),"west").won,
    "an overly high crown amplifies the wind moment");
}
console.log("Verified 28 pulse settings, 480 track/force combinations, 1891 bridge designs in both wind orders.");
