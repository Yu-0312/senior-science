// Run at the published site root. --ja selects the Japanese instruments.
"use strict";
const fs=require("node:fs"),vm=require("node:vm"),path=require("node:path"),assert=require("node:assert/strict");
const root=process.env.PL_ROOT||process.cwd(),ja=process.argv.includes("--ja"),ctx=vm.createContext({window:{}});
const load=name=>{
  const f=path.join(root,ja?"ja/":"","js/missions",name+".js");
  vm.runInContext(fs.readFileSync(f,"utf8"),ctx,{filename:f});
};
["engine","catalog","scene","studio","spatial"].forEach(load);
const {studio:S,spatial:B,art}=ctx.window.ProbeLab;
let lines=null;
for(const name of ["P","L","W","C"]){
  const original=art.tools[name];
  art.tools[name]=(...a)=>{
    if(lines)lines.push([name,...a]);
    return original(...a);
  };
}
["mech-studio","wave-studio","em-studio","wave-solids","instruments","part-notes"].forEach(load);
const id="fiber-optics",m=S.labs.get(id),init=S.frame(m,m.initial);
const same=(a,b)=>assert.deepEqual(JSON.parse(JSON.stringify(a)),JSON.parse(JSON.stringify(b)));
const near=(a,b)=>assert(Math.abs(a-b)<1e-8,a+" != "+b);
const projected=(a,b)=>{
  assert.equal(a.length,b.length);
  b.forEach(([x,y],i)=>{near(a[i][0],x);near(a[i][1],y);if(a[i].length===3)assert.equal(a[i][2],0);});
};
const label=(zh,jp)=>ja?jp:zh;
function go(v,...actions){
  for(const a of actions){
    const state=S.act(v,a);
    assert(state,"unavailable control "+a+" at "+v.reading);
    v=S.frame(m,state);
    assert(!/undefined|NaN|Infinity/.test(v.reading));
  }
  return v;
}
function paint(v){
  lines=[];S.frame(m,v.state);const out=lines;lines=null;
  return out;
}
const index=[1.48,1.45,1.41,1.36],sample=j=>["standard",78+48*(j%2),186+34*(j>>1)];
const next=["@next"],flash=["flash"],rad=i=>i*Math.PI/180;
const eyes=[art.tools.mint,art.tools.gold],lights=["glow","sun"];
// Independent construction by axial momentum. In the meridional plane the
// tangent wave number at the cylindrical wall is beta in units of k_vacuum.
const beta=i=>Math.sqrt(2.25-Math.sin(rad(i))**2);
const first=i=>110+33*beta(i)/Math.sin(rad(i));
const control=(i,final=false)=>[final?"aim":"pair",Math.round(first(i)),final?154:46];
function photon(i,n,sign=-1){
  const b=beta(i),x=first(i),y=115+33*sign;
  const points=[[110,115],[x,y]],keep=b>n;
  let exit=null;
  if(keep){
    let x0=x,y0=y,slope=-sign*Math.sin(rad(i))/b;
    while(x0+66/Math.abs(slope)<410){
      x0+=66/Math.abs(slope);y0+=Math.sign(slope)*66;slope*=-1;
      points.push([x0,y0]);
    }
    y0+=(410-x0)*slope;
    points.push([410,y0],[460,y0+Math.sign(slope)*50*Math.tan(rad(i))]);
  }else{
    const out=Math.sqrt(n*n-b*b)/b;
    const full=x+17/out,end=Math.min(410,full);
    if(full<=410)exit=full;
    points.push([end,y+sign*out*(end-x)]);
  }
  return {keep,points,exit,end:points.at(-1)[1]};
}
const count=(a,n)=>+photon(a,n).keep + +photon(a+2,n).keep;
const name=c=>[label("兩束漏光","両方とも漏れる"),label("A 導光，B 漏光","A は導光、B は漏れる"),label("兩束導光","両方とも導光")][c];
const timeline=S.timeline(m),history=S.history(m,m.example);
assert.equal(m.stages.length,2);assert.equal(history.length,7);
for(const [i,token]of ["chapter-1","chapter-1-step-1","chapter-1-step-2","chapter-1-end","chapter-2","chapter-2-step-1","chapter-2-end"].entries()){
  assert.equal(timeline.token(i),token);
  assert.equal(timeline.seek(token).index,i);
  if(i)assert.equal(timeline.seek(String(i)).index,i);
  const v=S.frame(m,history[i].state);
  assert.equal(v.met,i===3);assert.equal(v.won,i===6);
  if(i!==6)assert(v.controls.get(m.example[i][0])?.apply);
}
assert.equal(m.evidence.first,timeline.token(4));assert.equal(m.evidence.second,timeline.token(5));
const atlas=B.build(id,{...init,atlas:true});
same(atlas.parts.map(p=>p.label),S.partNames.get(id));
assert.equal(atlas.parts.length,4);
const final=S.frame(m,history[4].state),leak=S.frame(m,history[5].state);
same(final.state.base,[22,1,22,24,350]);same(leak.state.base,[24,1,22,24,350]);
assert(final.reading.includes("75.5°")&&final.reading.includes("75.2°"));
assert(leak.reading.includes("74.3°")&&leak.reading.includes("75.2°"));
assert.equal(photon(24,1.45).exit,null);
assert(leak.reading.includes(label("未達包層外緣","外面には届かない")));
assert(!go(final,control(26,true)).reading.includes(label("未達包層外緣","外面には届かない")));
assert(!S.act(init,["beam",161,209]));assert(!S.act(init,["coat",330,209]));
assert(!init.met&&!init.won&&!S.act(init,next));
same(init.state.base.slice(2,4),[0,0]);
function rayCheck(v,i,j,final){
  const optics=B.build(id,v),trace=optics.forms.find(f=>f.kind==="path"&&f.mat===lights[j]);
  const n=final?index[v.state.base[1]]:1.45,model=photon(i,n,final||!j?-1:1);
  assert(trace,"missing "+i+" "+lights[j]);
  projected(trace.points.slice(final?0:1),model.points);
  const art2d=paint(v),col=eyes[j];
  const seg=art2d.find(f=>f[0]==="P"&&f[2]===col);
  if(final)projected(seg[1],model.points.map(([x,y])=>[x,y+18]));
  else{
    const beam=art2d.find(f=>f[0]==="L"&&f[1]===110&&f[2]===115&&f[5]===col);
    projected([beam.slice(1,3),beam.slice(3,5)],model.points.slice(0,2));
    if(model.keep)projected(seg[1],model.points.slice(1));
    else{
      const loss=art2d.find(f=>f[0]==="L"&&f[5]===col&&Math.abs(f[1]-first(i))<1e-7);
      projected([loss.slice(1,3),loss.slice(3,5)],model.points.slice(1));
    }
  }
}
const correct=[],snaps=[];
let compares=0;
for(const [j,n] of index.entries())for(let a=10;a<=28;a+=2){
  const posed=go(init,sample(j),control(a)),rig=B.build(id,posed);
  assert(!posed.met&&!S.act(posed,next));
  same(posed.state.base,[a,j,0,0,350,0,0]);
  assert(!rig.forms.some(f=>f.kind==="path"&&lights.includes(f.mat)));
  assert(!paint(posed).some(f=>f[0]==="P"&&eyes.includes(f[2])));
  const caption=paint(posed).filter(f=>f[0]==="W").map(f=>f[3]);
  const pred=count(a,n);
  assert(caption.includes(name(pred)));
  assert(caption.includes("—"));
  const accepted=+((Math.asin(Math.sqrt(2.25-n*n))*180/Math.PI).toFixed(1));
  assert(posed.reading.includes(accepted+"°"));
  const ref=110+33*n/Math.sqrt(2.25-n*n);
  const reference=rig.forms.find(f=>f.kind==="rod"&&f.a[1]===75&&f.b[1]===80&&f.mat==="ray");
  near(reference.a[0],ref);near(reference.a[2],0);
  const observed=go(posed,flash),real=count(a,1.45);
  const [lo,hi]=[real?a+2*(real-1):0,real===2?0:a+2*real];
  same(observed.state.base,[a,j,lo,hi,350,0,a]);
  assert(observed.reading.includes(label("實測 ","実測 ")+name(real)));
  assert.equal(observed.met,real===1&&real===pred);
  if(observed.met)correct.push([a,j]);
  for(let q=0;q<=1;q++){
    rayCheck(observed,a+2*q,q,false);compares++;
  }
  const different=go(observed,sample((j+1)%4));
  same(different.state.base.slice(2),observed.state.base.slice(2));
  const paths=v=>B.build(id,v).forms.filter(f=>f.kind==="path"&&lights.includes(f.mat));
  same(paths(different),paths(observed));
  const newAim=go(observed,control(a===28?10:a+2));
  same(newAim.state.base.slice(2),observed.state.base.slice(2));
  assert(!paths(newAim).length);
  for(const dx of [-2,0,2])for(const dy of [-20,0,20]){
    const anchor=posed.controls.get("pair"),act=["pair",...S.pointer(anchor,[first(a)+dx,46+dy])];
    assert.equal(go(init,act).state.base[0],a);snaps.push(a);
  }
}
same(correct,[[22,1]]);
// Finding the same two limits on separate shots is equally valid.
for(const [x,y]of [[20,24],[24,20]]){
  const firstRun=go(init,sample(1),control(x),flash);
  const both=go(firstRun,control(y),flash);
  assert(!firstRun.met&&both.met);
  same(go(both,next).state.base,final.state.base);
}
for(const v of [init,final]){
  const key=v===final?"aim":"pair",top=v===final?30:28;
  const part=B.build(id,v).parts.find(p=>p.key===key);
  assert.equal(part.points.length,(top-10)/2+1);
  const project=([x,y,z])=>{
    const w=1300+x*.26-y*.16-z;
    return [.5+(x-240)*2.7/w,.5+(y-120)*2.6/w,0,w];
  };
  const guide=B.guide(part,project,298,267);
  for(const [j,p]of part.points.entries()){
    const i=top-j*2;
    near(p[0],first(i));
    const [dx,dy]=guide.track[j];
    same(guide.read(dx-guide.start.x,dy-guide.start.y).value,control(i,v===final).slice(1));
  }
  for(const [x,y]of [[0,0],[480,240],[197,210],[0,46],[480,154]])assert(S.same(go(v,[key,x,y]).state,v.state));
}
let placements=0,hits=0;
const wins=new Set();
for(const [j,n] of index.entries())for(let a=10;a<=30;a+=2){
  const posed=go(final,control(a,true)),shoe=x=>["sleeve",x,14+20*j];
  const trial=go(posed,shoe(239));
  rayCheck(trial,a,0,true);rayCheck(trial,a+12,1,true);compares+=2;
  const signal=photon(a,n),noise=photon(a+12,n);
  for(let x=128;x<=391;x++){
    const v=go(posed,shoe(x));placements++;
    const ok=signal.keep&&Math.abs(signal.end-160)<=10&&noise.exit!==null&&Math.abs(noise.exit-x)<=14;
    assert.equal(v.won,ok,a+"/"+n+" @"+x);
    if(ok){hits++;wins.add(a+"/"+n);}
  }
}
same([...wins],["24/1.41","26/1.41"]);
const previous=[["beam",161,209],["beam",142,209],["coat",330,209],next,["beam",161,209]];
const old=[...previous,["sleeve",269,54]];
const ancient=[...previous,["coat",390,209],["loss",188,48]];
let prefixes=0;
for(const tape of [m.example,old,ancient]){
  for(let i=0;i<=tape.length;i++){
    const actions=tape.slice(0,i),run=S.load(m,JSON.stringify({actions,proof:actions}));
    assert.equal(run.steps.length,i+1);
    assert.equal(!!run.proof,i===tape.length);
    prefixes++;
  }
}
const oldPartial=S.history(m,old.slice(0,1))[1].state;
const resumed=S.frame(m,oldPartial);
assert(resumed.archive&&resumed.controls.has("beam")&&!resumed.controls.has("pair"));
assert.equal(resumed.goal.includes(label("左桿","左のレバー")),true);
same(go(resumed,...old.slice(1)).state.base,history.at(-1).state.base);
console.log(ja?"ja":"zh",correct.length,"/40 adjacent probe settings,",compares,"2D/3D ray pairs,",snaps.length,"touch checks,",placements,"catches,",hits,"wins,",prefixes,"history prefixes");
