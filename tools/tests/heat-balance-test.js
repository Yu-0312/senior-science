// Run in a generated lab root. --ja targets its Japanese edition.
"use strict";
const fs=require("node:fs"),vm=require("node:vm"),path=require("node:path"),assert=require("node:assert/strict");
const root=process.env.PL_ROOT||process.cwd(),ja=process.argv.includes("--ja"),ctx=vm.createContext({window:{}});
for(const file of ["engine","catalog","scene","studio","spatial","mech-studio","wave-studio","em-studio","wave-solids","instruments","part-notes"]){
 const f=path.join(root,ja?"ja/":"","js/missions",file+".js");
 vm.runInContext(fs.readFileSync(f,"utf8"),ctx,{filename:f});
}
const {studio:S,spatial:B}=ctx.window.ProbeLab,id="heat",m=S.labs.get(id),init=S.frame(m,m.initial);
const next=["@next"],pack=n=>["pack",123+50*n,208],move=q=>["hingeQ",60+9*q,132];
const same=(a,b)=>assert.deepEqual(JSON.parse(JSON.stringify(a)),JSON.parse(JSON.stringify(b)));
const close=(a,b)=>assert(Math.abs(a-b)<1e-8,a+" ≠ "+b);
function step(v,...actions){
 for(const a of actions){
  const state=S.act(v,a);
  assert(state,JSON.stringify(a));v=S.frame(m,state);
  assert(!/undefined|NaN|Infinity/.test(v.reading));
 }
 return v;
}
const timeline=S.timeline(m),demo=S.history(m,m.example);
assert.equal(m.stages.length,3);assert.equal(demo.length,9);
for(const [i,token]of ["chapter-1","chapter-1-step-1","chapter-1-end","chapter-2","chapter-2-step-1","chapter-2-end","chapter-3","chapter-3-step-1","chapter-3-end"].entries()){
 assert.equal(timeline.token(i),token);
 assert.equal(timeline.seek(token).index,i);
 if(i)assert.equal(timeline.seek(String(i)).index,i);
}
assert.equal(m.evidence.first,timeline.token(1));assert.equal(m.evidence.second,timeline.token(2));
for(const [n,a,s] of [[1,60,20],[2,30,30]]){
 const v=S.frame(m,demo[n].state);
 assert.equal(v.reading,"Cₛ / C = 3 · A = "+a+"°C · S = "+s+"°C");
}
const atlas=B.build(id,{...init,atlas:true});same(atlas.parts.map(p=>p.label),S.partNames.get(id));
assert.equal(atlas.parts.length,2);
assert(!init.met&&!init.won);
const wins=[],target=[];
for(let r=1;r<=5;r++){
 const v=step(init,pack(r));
 assert(!v.met);assert.equal(S.act(v,next),null);
 const hinge=v.controls.get("hingeQ"),model=B.build(id,v),rail=model.parts.find(p=>p.key==="hingeQ");
 assert(hinge&&rail?.kind==="slide");same(rail.points,Array.from({length:41},(_,i)=>[80+8*i,146,48,60+9*i,132]));
 assert(!S.act(v,["contact0",240,73]));
 assert(!S.act(v,["stone0"]));
 for(const bad of [[0,0],[240,73],[480,240],[60,170],[420,104]]){
  const xy=S.pointer(hinge,bad);
  assert(S.same(step(v,["hingeQ",...xy]).state,v.state));
 }
 // Independent thermal energy equation: C*60 + rC*20 = (1+r)C*Te.
 const t=20+40/(1+r),ideal=60-t;
 for(let q=0;q<=40;q++){
  const s=step(v,move(q)),[count,A,B0,T,D,measured]=s.state.base;
  assert.equal(count,r);assert.equal(B0,100);assert.equal(D,20);
  const stable=Math.round(ideal)===q;
  assert.equal(Boolean(measured),stable);
  const rig=B.build(id,s);
  const joined=rig.forms.some(f=>f.kind==="path"&&f.mat==="copper"&&f.points.length===4);
  assert.equal(joined,stable);
  for(const [x,t] of [[138,A],[342,T]]){
   const fluid=rig.forms.find(f=>f.mat==="laser"&&f.kind==="rod"&&f.a[0]===x&&f.a[1]===96);
   close((96-fluid.b[1])/80,t/100);
  }
  const link=rig.forms.filter(f=>f.kind==="beam"&&f.h===9&&f.d===19);
  assert.equal(link.length,q===0||q===40?1:2);
  const left=link[0].a,right=link.at(-1).b;
  const share=(stable?ideal:q)/40;
  close(left[0]+share*(right[0]-left[0]),80+320*share);
  close(left[1]+share*(right[1]-left[1]),126);
  close(Math.hypot(left[0]-right[0],left[1]-right[1]),320);
  for(const dx of [-4,0,4])for(const dy of [-26,0,26]){
    const xy=S.pointer(hinge,[60+9*q+dx,132+dy]);
    same(xy,move(q).slice(1));assert(S.same(step(v,["hingeQ",...xy]).state,s.state));
  }
  if(stable){
    close(60-A,r*(T-20));close(t,T);close(A,T);close(right[1],left[1]);target.push([r,q]);
    assert(!s.controls.has("hingeQ"));
    same(step(s,["fresh"]).state.base,[r,60,100,20,20,0]);
  }else{
    assert.equal(A,60);assert.equal(T,20);
    const turns=Math.sign(ideal-q);
    assert.equal(Math.sign(right[1]-left[1]),turns);
    assert(s.reading.includes("Qₐ / C = "+q+" K")&&s.reading.includes("Qₛ / C = "+r*(40-q)+" K"));
    assert(s.reading.includes(turns>0?(ja?"S 側が下がる":"S 端下沉"):(ja?"A 側が下がる":"A 端下沉")));
    const retry=step(s,move(Math.round(ideal)));
    close(retry.state.base[3],t);
    const modelHinge=rig.parts.find(p=>p.key==="hingeQ");
    close(modelHinge.at[0],80+8*q);
    assert(!s.legacyControls.has("contact0"));
  }
  assert.equal(s.met,stable&&t>=28&&t<=30);
  if(s.met){
    wins.push([r,q]);
    const b=step(s,next);
    same(b.state.base,[1,60,100,20,20,0]);same(b.state.prior[0],s.state.base);
    const both=step(b,["both"]);assert.equal(both.state.base[3],60);assert(!both.met);
    const order=step(b,["contact0",240,73],["contact1",240,73]);assert(order.met);
    const last=step(order,next);
    assert.equal(last.state.base[0],r);
    const paths=[];
    (function all(v,a){
      const [k,A,B,T,D]=v.state.base;
      close(A+B+T+k*D,180+k*20);
      if(!a.length){
        const expected=T===70&&k*(D-20)>=45&&k*(D-20)<=50;
        assert.equal(v.won,expected);if(v.won)paths.push(v.state.base.slice(6));
        return;
      }
      for(const p of a)all(step(v,[p%2?"trayD":"trayS",...(p<2?[90,45]:[390,195])]),a.filter(i=>i!==p));
    })(last,[0,1,2,3]);
    same(paths,r===3?[[0,1,2,3],[0,2,1,3]]:[[0,2,3,1]]);
  }
 }
}
same(target,[[1,20],[2,27],[3,30],[4,32],[5,33]]);
same(wins,[[3,30],[4,32]]);
const oldStart=[pack(3),["contact0",240,73],next,["contact0",240,73],["contact1",240,73],next];
const oldFinal=[["deliver0",390,45],["deliver1",390,45],["deliver0",90,195],["deliver1",90,195]];
let prefixes=0;
for(const route of [m.example,[...oldStart,...m.example.slice(6)],[...oldStart,...oldFinal],[["capacity",249,208],["stone0"],next,["stone0"],["stone1"],next,...oldFinal]]){
 for(let i=0;i<=route.length;i++){
  const actions=route.slice(0,i),r=S.load(m,JSON.stringify({actions,proof:route}));
  same(S.transcript(r.steps),actions);same(r.proof,route);
  assert(!r.steps.some(s=>s.state.base.some(q=>!Number.isFinite(q))));
  prefixes++;
 }
 assert.equal(S.load(m,JSON.stringify({proof:route.slice(0,-1)})).proof,null);
}
console.log(id,ja?"ja":"zh","205 lever settings, 1845 near-stop samples, 25 off-scale samples, 5 thermal balances, 2 valid sample choices, 48 final orders,",prefixes,"historical prefixes");
