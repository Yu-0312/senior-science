/* node tools/tests/inquiry-mech-test.js from the site root.
   Exercise legal measurement records, SVG geometry and pointer trajectories.
   The paths below are private test fixtures, not answers in lesson code. */
"use strict";
const fs=require("node:fs"),assert=require("node:assert/strict");
const win={},load=file=>new Function("window",fs.readFileSync("js/missions/"+file+".js","utf8"))(win);
for(const file of ["engine","catalog","mech","scene","inquiry"])load(file);
const K=win.ProbeLab,I=K.inquiry;
let focus="",drawn=0;
for(const k of ["L","A","C","R","P","W","S","wave"]){
  K.art.tools[k]=(...args)=>{
    drawn++;
    for(const a of args.flat(2))assert(typeof a!=="number"||Number.isFinite(a),focus+" "+k);
    if(k==="W")assert(!/NaN|undefined|Infinity|@\d/.test(String(args[2])),focus+" label");
    if(k==="P")assert(args[0].every(p=>p.length===2&&p.every(Number.isFinite)),focus+" non-coordinate SVG vertex");
    if(k==="R")assert(args[2]>=0&&args[3]>=0,focus+" negative rectangle");
    if(k==="C")assert(args[2]>=0,focus+" radius");
  };
}
for(const suffix of ["kit",1,2,3])load("inquiry-mech-"+suffix);
const routes={
  "uniform-accel":[[[3,5],[4,48,1]]],
  "freefall":[[[0,5],[3,63]],[[0,5],[14,33]],[[0,5],[44,11]]],
  "projectile":[[[0,10],[1,82]]],
  "relative-motion":[[[2,39],[15,27]]],
  "ticker-tape":[[[0,4],[18]],[[0,4],[32]],[[0,4],[59]],[[0,4],[90]]],
  "measurement-error":[[[0,1],[10,10]],[[0,1],[0,14]],[[0,1],[20,6]]],
  "terminal-velocity":[[[2,1],[18]],[[2,1],[22]],[[2,1],[17]]],
  "motion-sensor":[[[1,7],[37,88]]],
  "reaction-time":[[[5,6],[14,13]]],
  "chase-and-meet":[[[2,8],[1,0,18]]],
  "vernier-micrometer":[[[0,28],[9,9]],[[0,28],[24,23]],[[0,28],[48,46]],[[0,28],[20,17]]],
  "inertia":[[[2,4],[16,1]]],
  "newton2":[[[1,6],[0,17]],[[1,6],[1,23]],[[1,6],[2,29]],[[1,6],[3,35]]],
  "incline":[[[0,6],[13,17]]],
  "incline-applied-force":[[[3,4,5],[22,17]]],
  "table-hanger":[[[5,6],[26]]],
  "rope-over-edge":[[[0,1],[24,29]],[[0,1],[16,28]],[[0,1],[11,31]],[[0,1],[5,35]]],
  "friction":[[[2,6],[1,26]]],
  "wall-friction":[[[4,5],[49,5,8]]],
  "stacked-block-friction":[[[9,13],[1,40]]],
  "two-rope-equilibrium":[[[0,17],[12,12]]],
  "conveyor-friction":[[[2,6],[48]]],
  "atwood":[[[0,8],[36,0]]],
  "newton3":[[[0,1],[32,13]],[[0,1],[32,22]],[[0,1],[32,31]]],
  "torque-equilibrium":[[[0,5],[12,38]],[[0,5],[7,29]],[[0,5],[4,23]],[[0,5],[2,19]]],
  "force-table":[[[14,0],[49,18]],[[8,0],[50,10]],[[10,0],[57,16]],[[6,1],[32,13]],[[15,1],[34,24]]],
  "hookes-law":[[[0,4],[30,30]],[[0,4],[20,40]],[[0,4],[5,55]],[[0,4],[0,60]]],
  "apparent-weight":[[[0,1],[20,1]],[[0,1],[20,1]],[[0,1],[20,1]]],
  "spring-series-parallel":[[[7,6],[1,5,5]],[[4,3],[1,6,6]],[[1,0],[1,7,7]],[[5,4],[2,0,11]],[[6,7],[0,9,9]],[[3,4],[0,9,11]],[[0,1],[0,9,16]]],
  "rolling-motion":[[[0,3],[1,5,1,5]],[[0,3],[3,5,3,5]],[[0,3],[7,7,7,7]]],
  "lever-machine":[[[10,13],[16,6]]],
  "pulley-system":[[[1,2],[5,2,13]],[[1,2],[11,5,26]],[[1,2],[17,8,40]]],
  "contact-pressure":[[[0,1],[1,0,1,1,0,0]],[[0,1],[1,0,1,1,1,0]],[[0,1],[0,1,0,0,0,1]],[[0,1],[0,0,1,1,0,1]],[[0,1],[1,1,1,0,1,0]],[[0,1],[0,1,0,1,1,0]],[[0,1],[0,1,1,1,0,1]]],
  "truss-bridge":[[[5,6],[14,16]]],
  "incline-friction-coefficient":[[[0,1],[2,1,5,0]],[[2,3],[9,1,13,0]],[[4,5],[18,1,23,0]],[[7,8],[35,1,42,0]]],
  "collision":[[[2,6],[24,2]]],
  "momentum-cons":[[[0,41],[6,0]]],
  "impulse":[[[0,19],[54]],[[0,19],[41]],[[0,19],[34]],[[0,19],[30]],[[0,19],[23]],[[0,19],[18]],[[0,19],[10]]],
  "collision2d":[[[4,8],[15]]],
  "recoil":[[[1,4],[6,5,11]],[[1,4],[11,7,8]],[[1,4],[12,8,7]],[[1,4],[15,9,7]]],
  "ballistic-pendulum":[[[2,7],[2,4]]],
  "center-of-mass":[[[0,8],[48,22]]],
  "force-time-profile":[[[1,2],[9]],[[1,2],[8]],[[1,2],[6]]],
  "rocket-equation":[[[5,6],[1,2]]],
  "multistage-rocket":[[[0,32],[38]]],
  "water-rocket":[[[1,2],[0,1,0,1]],[[3,4],[1,2,2,0]],[[5,6],[2,0,2,0]],[[7,8],[0,2,1,0]],[[9,10],[1,0,1,0]]],
  "crumple-zone":[[[20,26],[15,11,0]]],
  "skateboard-push":[[[15,0],[17,7]],[[0,25],[12,4]],[[6,1],[17,14]],[[12,2],[20,19]],[[23,3],[25,24]],[[18,3],[23,24]],[[3,28],[4,13]]],
  "work-power":[[[0,3],[50,29]]],
  "work-energy":[[[3,7],[20,16]]],
  "energy-track":[[[3,4],[26,20]]],
  "potential":[[[8,0],[17]],[[5,9],[26]],[[2,6],[25]],[[9,5],[14]],[[6,2],[15]],[[13,9],[12]],[[17,13],[10]],[[14,10],[3]]],
  "conservative":[[[0,5],[0,0]],[[0,5],[0,13]],[[0,5],[0,26]],[[0,5],[0,39]],[[0,5],[1,52]]],
  "work-angle":[[[1,9],[1,1,0,1,0,0]]],
  "power-lab":[[[0,1],[19,12]],[[0,1],[19,18]],[[0,1],[19,24]]],
  "friction-thermal":[[[1,2],[4,1]],[[3,4],[12,1]],[[5,6],[20,1]],[[7,8],[28,1]]],
  "energy-forms":[[[44,28],[26,13]]],
  "simple-machine-efficiency":[[[4,5],[16]]],
  "hydroelectric-power":[[[1,6],[2,1]],[[3,7],[4,2]],[[4,8],[6,3]],[[10,15],[6,4]],[[17,22],[8,6]]],
  "wind-turbine":[[[2,3],[19,16]],[[2,3],[11,23]],[[2,3],[28,25]]],
  "loop-track":[[[3,4],[22,1]]],
  "circular":[[[1,7],[56]]],
  "centripetal":[[[6,8],[0,11]],[[8,6],[0,11]],[[14,12],[0,11]],[[21,22],[0,21]],[[22,21],[0,21]],[[32,34],[0,19]],[[34,32],[0,19]]],
  "angular-momentum":[[[0,4],[58,2]]],
  "rotation":[[[19,37],[72]]],
  "vertical-circle":[[[1,2],[23]],[[1,2],[28]],[[1,2],[33]]],
  "banked-curve":[[[5,6],[1,0,57]]],
  "rotation-dynamics":[[[3,5],[13,13]],[[3,5],[18,18]],[[3,5],[26,26]],[[3,5],[31,31]],[[3,5],[36,36]]],
  "cavendish-balance":[[[0,3],[40,9]]],
  "kepler-orbits":[[[0,3],[19,17]]],
  "satellite-orbit":[[[0,2],[11,9]],[[0,2],[7,10]],[[0,2],[23,3]]],
  "conical-pendulum":[[[6,9],[4,0,0,1,1,0]]]
};
assert.equal(I.jobs.size,Object.keys(routes).length);
let variants=0,tries=0;
function drag(plan,values){
  const queue=[I.start(plan)],seen=new Set([queue[0].join(",")]);
  // Coupled tools may have to displace a previously correct joint.
  // Regrip after every stroke and look for a complete sequence of strokes.
  for(let step=0;step<queue.length&&step<192;step++){
    const a=queue[step];
    if(I.same(a,values))return;
    const goal=I.grips(plan,values);
    for(const g of I.grips(plan,a)){
      const [i,j]=g.indices;
      const p=g.type==="pad"?g.points.find(([, ,u,v])=>u===values[i]&&v===values[j]):
        g.type==="rail"?g.points[values[i]]:null;
      const dest=goal[g.index]||g;
      const dests=p?[p]:[[dest.x,dest.y],[g.x,g.y]];
      for(const point of dests){
        const b=I.apply(plan,a,g,point);
        assert(I.valid(plan,b),focus+" gesture");
        const key=b.join(",");
        if(!seen.has(key)){seen.add(key);queue.push(b);}
      }
    }
  }
  assert.fail(focus+" unreachable by pointer: "+values);
}
function view(plan,a){
  assert(I.valid(plan,a),focus+" invalid settings");
  const text=plan.live(a),verdict=plan.judge(a);
  assert(typeof text==="string"&&text&&typeof verdict.ok==="boolean"&&verdict.note,focus+" feedback");
  assert(!/NaN|undefined|Infinity|@\d/.test(text+verdict.note),focus+" placeholder");
  const grips=I.grips(plan,a),covered=new Set();
  for(const g of grips){
    g.indices.forEach(i=>covered.add(i));
    assert(g.x>=14&&g.x<=466&&g.y>=14&&g.y<=226,focus+" cut off grip");
    if(g.points)assert(g.points.every(p=>p.every(Number.isFinite)),focus+" track");
    for(const h of grips.slice(0,g.index))assert(Math.hypot(h.x-g.x,h.y-g.y)>=32,focus+" grips overlap");
  }
  assert.equal(covered.size,plan.axes.length,focus+" missing input");
  const count=drawn;
  for(const t of [0,.37,1])plan.draw(a,t);
  assert(drawn>count,focus+" blank");
}
for(const [id,proofs] of Object.entries(routes)){
  const m=K.cases.get(id),all=Array.from({length:K.count(m)},(_,i)=>i);
  assert.equal(proofs.length,K.variants(m),id);
  for(const [v,[rows,values]] of proofs.entries()){
    variants++;focus=id+" v"+v;
    for(const keys of [[],[rows[0]]])assert(I.open(m,v,keys).plan.need,focus+" premature");
    const {c,plan}=I.open(m,v,rows);
    if(m.kind==="B")assert(c.variant==null&&c.rows.every(r=>r.z===null&&r.j===0),focus+" private sample");
    assert(!plan.need,focus+" "+plan.need);
    const initial=I.start(plan);view(plan,initial);view(plan,values);
    assert(!plan.judge(initial).ok,focus+" defaults pass");
    assert(plan.judge(values).ok,focus+" "+plan.judge(values).note);
    drag(plan,values);
    for(const rest of [all,all.slice().reverse()]){
      const full=I.open(m,v,rest).plan;
      assert(!full.need,focus+" stranded with all records");
      assert(!full.judge(I.start(full)).ok,focus+" full defaults pass");
      view(full,I.start(full));
    }
    let state=42719,wins=0;
    for(let k=0;k<1024;k++){
      const a=plan.axes.map(x=>Math.floor(((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296)*(x.last+1)));
      if(k<12)view(plan,a);
      if(plan.judge(a).ok)wins++;
      tries++;
    }
    if(wins>51)console.log(focus,wins,"/1024 blind successes");
  }
}
console.log({inquiries:I.jobs.size,variants,tries,drawn});
