// Node-only regression. Two equal moving masses, an ideal sheave and
// an independent passenger scale. Verify force balance before readings.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),w={};
const load=n=>new Function("window",fs.readFileSync("js/missions/"+n+".js","utf8"))(w);
for(const n of ["engine","scene","studio","spatial"])load(n);
let drawing;
for(const key of ["A","W","R","C"]){
  const art=w.ProbeLab.art.tools,paint=art[key];
  art[key]=(...args)=>{if(drawing)drawing[key].push(args);return paint(...args);};
}
for(const n of ["mech-studio","wave-studio","em-studio","instruments","mech-solids"])load(n);
const {studio:S,spatial:B}=w.ProbeLab,id="apparent-weight",m=S.labs.get(id);
const start=m.initial,view=s=>S.frame(m,s);
const step=(s,...commands)=>commands.reduce((state,action)=>{
  const t=S.act(view(state),action);assert(t,"missing "+action);return t;
},s);
const near=(a,b)=>assert(Math.abs(a-b)<1e-8,a+" vs "+b);
const options=[-32,-28,-24,-20,-16,-12,0,12,16,20,24,28,32];
const point=r=>r?[240+40*((Math.abs(r)-12)/4),117-2*r]:[191,178];
const pull=r=>["haul",...point(r)],next=["@next"],again=["restartLift"];
const photo=s=>{
  drawing={A:[],W:[],R:[],C:[]};
  const v=view(s),d=drawing;drawing=null;
  const {forms,parts}=B.build(id,v);
  if(!v.met){
    const tool=parts.find(p=>p.key==="haul");
    const project=([x,y,z])=>[(x-.1*z)/480,(y+.12*z)/240,0,1];
    const g=B.guide(tool,project,480,240);
    assert(g,"motor rope in projection");
    const [u,v]=g.read(0,0).value;
    assert(S.same(step(s,["haul",u,v]),s),"pickup drift");
    for(const r of options){
      const [x,y]=point(r),[a,b]=project([x,y,18]);
      const hit=g.read(480*a-g.start.x,240*b-g.start.y).value;
      assert.deepEqual(hit,[x,y],"3D "+r);
      assert(d.C.some(t=>t[0]===x&&t[1]===y));
    }
  }
  const [height,speed,k,n1,n2,,,first,second]=s.base;
  const r=k===2?second:first;
  const cabin=forms.find(o=>o.kind==="box"&&o.at[0]===69&&o.mat==="glass");
  const counter=forms.find(o=>o.kind==="box"&&o.at[0]===117&&o.mat==="slate");
  const carFloor=cabin.at[1]+cabin.h/2,weightTop=counter.at[1]-counter.h/2;
  near(carFloor+weightTop,297);
  near((210-carFloor)/12.5,height);
  assert(d.R.some(a=>a[0]===42&&a[1]===carFloor-45&&a[3]===45));
  assert(d.R.some(a=>a[0]===104&&a[1]===weightTop&&a[3]===28));
  assert(48+Math.max(24,Math.abs(r)*.96)+2<carFloor-45,"room above car");
  for(const i of [1,2])assert(d.W.some(a=>a[2]===i+" · "+(i>k?"—":(i===1?n1:n2)+" N")));
  if(r){
    const y=48-.96*r;
    assert(d.A.some(a=>a[0]===93&&a[1]===y&&a[2]===160&&a[3]===y));
    assert(forms.some(o=>o.kind==="rod"&&o.end===0&&o.b[0]===160&&o.b[1]===y));
    const [x,Y]=point(r);
    assert(forms.some(o=>o.kind==="rod"&&o.a[0]===x&&o.a[1]===Y&&o.b[2]===69));
  }
  if(speed)assert(d.A.some(a=>a[0]===149&&Math.sign(a[1]-a[3])===Math.sign(speed)));
  return v;
};
const fresh=photo(start);
assert(!fresh.met&&fresh.reading.startsWith("0 s / 2 s"));
for(const k of ["down","up","lighter","hold","retry"])assert.equal(S.act(fresh,[k]),null);
for(const [x,y]of [[0,117],[440,117],[191,230],[320,210],[320,117]])
  assert(S.same(start,step(start,["haul",x,y])));
function check(s,r,previous){
  const [h0,v0]=previous.base,[h,v,count,n1,n2,,,first,second]=s.base;
  const q=S.liftPull(count,first,second),a=v-v0;
  // Independent free-body equations and work done at the shaft. A
  // floor reaction holds the empty trip at the lower mechanical stop.
  near(1960-q.counter,200*a);
  near(q.car+q.support-1960,200*a);
  near((q.car-q.counter)*.25,1000*(r/100));
  near(q.car-q.counter,q.delta);near(q.a,a);
  near(q.torque,1000*(r/100));near(q.torque*(h-h0)/.25,200*(v*v-v0*v0));
  near(count===1?n1:n2,490+50*a);near(h-h0,(v0+v)/2);
  assert(q.car>0&&q.counter>0&&q.support>=0);
  const result=photo(s),t=result.reading;
  assert(t.startsWith(count+" s / 2 s")&&t.includes("Tₗ / Tᵣ = "+q.car+" / "+q.counter+" N"));
  assert(t.includes("ΔT = "+q.delta+" N")&&t.includes("τ = "+q.torque+" N·m"));
  assert.equal(result.met,count===2&&h===2&&v===0);
  return result;
}
const winners=[];let trips=0,sensors=0;
for(const r of options){
  const s=step(start,pull(r)),v=check(s,r,start);
  assert(!v.met);assert.equal(S.act(v,next),null);
  assert(S.same(step(s,again),start));
  if(r<=0){
    assert.equal(s.base[3],490);assert.equal(s.base[0],0);
    assert(v.reading.includes(r?"底擋":"脫開"));
    assert(S.same(step(s,pull(20)),step(start,pull(20))));
    continue;
  }
  for(const t of options){
    const last=step(s,pull(t)),out=check(last,t,s);trips++;
    assert(last.base[0]>0);
    if(!out.met){
      assert.equal(S.act(out,next),null);
      assert(S.same(step(last,again),start));
      assert(S.same(step(last,pull(-20)),step(s,pull(-20))));
      continue;
    }
    winners.push([r,t]);
    assert.deepEqual([...out.controls.keys()],["@next"]);
    for(const a of [pull(-12),pull(32),again,["up"],["hold"]])assert.equal(S.act(out,a),null);
    const ready=step(last,next);
    assert.deepEqual(ready.base.slice(3,5),[590,390]);
    let ok=0;
    for(let i=2;i<=38;i++)for(let j=i;j<=38;j++){
      const a=["coastMark",23,186-3*i],b=["stopMark",128,186-3*j];
      const end=i>25?step(ready,b,a):step(ready,a,b);
      const [x,y]=end.base,vmax=2*Math.sqrt(i/10);
      near(x,i);near(y,j);
      const duration=vmax+(y-x)/(10*vmax),height=(x+y)/10;
      const target=Math.abs(duration-3)<=.001&&Math.abs(height-4)<=.001;
      assert.equal(view(end).won,target);sensors++;
      if(target)ok++;
    }
    assert.equal(ok,1);
  }
}
assert.equal(trips,78);assert.equal(sensors,703);assert.deepEqual(winners,[[20,-20]]);
const path=S.history(m,m.example),nodes=S.timeline(m);
assert.equal(path.length,6);assert.equal(nodes.seek(m.evidence.first).index,1);
assert.equal(nodes.seek(m.evidence.second).index,2);
assert.deepEqual(path[1].state.base.slice(0,4),[1,2,1,590]);
assert.deepEqual(path[2].state.base.slice(0,5),[2,0,2,590,390]);
assert(view(path[5].state).won);
for(const ext of ["","-0353","-1457","-1653"]){
  const proof=require("./fixtures/studio-20261230"+ext+".json")[id];
  for(let i=1;i<=proof.length;i++){
    const data=S.load(m,JSON.stringify({actions:proof.slice(0,i),proof}));
    assert.equal(data.steps.length,i+1);assert.deepEqual(data.proof,proof);
    const v=view(data.steps.at(-1).state);
    assert.equal(v.archive.book.revision,"1629");
    if(i===2)assert.deepEqual([...v.controls.keys()],["@next"]);
    assert.equal(v.won,i===proof.length);
    assert.equal(S.act(v,pull(20)),null);
    B.build(id,v);
  }
}
// A third press in a historical log still replays, and an old reset
// continues. Newly recorded trials never allow a third second here.
const legacy=[["up"],["lighter"],["up"],["retry"],["up"],["lighter"],...m.example.slice(2)];
assert.deepEqual(S.load(m,JSON.stringify({proof:legacy})).proof,legacy);
assert.equal(S.load(m,JSON.stringify({proof:[pull(20),["lighter"],...m.example.slice(2)]})).proof,null);
console.log("Lift dynamics, 13 starts, 78 winding pairs, 703 stopping programs, four generations of records");
