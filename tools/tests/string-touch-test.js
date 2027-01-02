// From the published site root, add --ja to check the localized instruments.
"use strict";
const fs=require("node:fs"),vm=require("node:vm"),path=require("node:path"),assert=require("node:assert/strict");
const root=process.env.PL_ROOT||process.cwd(),ja=process.argv.includes("--ja");
const ctx=vm.createContext({window:{}});
const load=name=>{
  const f=path.join(root,ja?"ja/":"","js/missions",name+".js");
  vm.runInContext(fs.readFileSync(f,"utf8"),ctx,{filename:f});
};
["engine","catalog","scene","studio","spatial"].forEach(load);
const {studio:S,spatial:B,art}=ctx.window.ProbeLab;
let ink=null;
for(const primitive of ["P","W","L","A","C","R"]){
  const draw=art.tools[primitive];
  art.tools[primitive]=(...a)=>{
    if(ink)ink.push([primitive,...a]);
    return draw(...a);
  };
}
["mech-studio","wave-studio","em-studio","wave-solids","instruments","part-notes"].forEach(load);
const id="sound-properties",spec=S.labs.get(id),init=S.frame(spec,spec.initial);
const same=(a,b)=>assert.deepEqual(JSON.parse(JSON.stringify(a)),JSON.parse(JSON.stringify(b)));
const near=(a,b)=>assert(Math.abs(a-b)<1e-7,a+" != "+b);
const read=(s,t)=>ja?t:s;
function go(v,...commands){
  for(const c of commands){
    const p=S.act(v,c);
    assert(p,"inactive "+c+" at "+v.reading);
    v=S.frame(spec,p);
    assert(!/NaN|undefined|Infinity/.test(v.reading));
  }
  return v;
}
function diagram(v){
  ink=[];S.frame(spec,v.state);
  const items=ink;ink=null;
  return items;
}
const felt=i=>["felt",42+13*i,22],pluck=h=>["pluck",107,58+8*h],next=["@next"];
const tokens=["chapter-1","chapter-1-step-1","chapter-1-end","chapter-2","chapter-2-step-1","chapter-2-end"];
const steps=S.history(spec,spec.example),timeline=S.timeline(spec);
assert.equal(steps.length,6);
assert.equal(spec.stages.length,2);
assert.equal(spec.evidence.first,tokens[3]);assert.equal(spec.evidence.second,tokens[4]);
for(const [i,t]of tokens.entries()){
  assert.equal(timeline.token(i),t);assert.equal(timeline.seek(t).index,i);
  const v=S.frame(spec,steps[i].state);
  assert.equal(v.met,i===2);assert.equal(v.won,i===5);assert(!v.archive&&!steps[i].earlier);
  if(i)assert.equal(timeline.seek(String(i)).index,i);
  if(i<5)assert(v.controls.get(spec.example[i][0])?.apply);
}
const oldLink=timeline.seek("chapter-2-step-2");
assert(oldLink.chapter&&oldLink.changed&&oldLink.index===3);
const atlas=B.build(id,{...init,atlas:true});
same(atlas.parts.map(p=>p.label),S.partNames.get(id));
assert.equal(atlas.parts.length,4);
assert(!init.met&&!S.act(init,next));
same([...init.controls.keys()],["felt","pluck"]);
for(let i=0;i<3;i++)assert(!S.act(init,["mix"+i,340+i*48,56]));
// Integrate the actual triangular release shape, split at the 1/6 cusp.
// Do not reuse the analytic modal coefficient from the apparatus.
const pi=Math.PI,xc=1/6;
function coefficient(h,k){
  const triangle=x=>h*(x<xc?x/xc:(1-x)/(1-xc));
  const N=2400;
  let s=0;
  for(let j=0;j<=N;j++){
    const t=j/N,w=j===0||j===N?1:j%2?4:2;
    s+=w*triangle(t)*Math.sin(k*pi*t);
  }
  return 2*s/(3*N);
}
const modes=Array.from({length:9},(_,i)=>Array.from({length:9},(_,k)=>coefficient(i/2,k+1)));
const decay=(k,j)=>Math.exp(-5*(1-Math.cos(2*pi*k*j/30)));
near(modes[5][2],4/pi**2);near(modes[5][5],0);assert(Math.abs(modes[5][8])>.01);
for(const k of [3,6,9])for(const i of [10,20])near(decay(k,i),1);
near(decay(3,9),Math.exp(-10*Math.sin(.9*pi)**2));
const project=([x,y,z])=>{
 const w=1000+.24*x-.23*y-z;
 return [.5+(x-240)*2/w,.5+(y-120)*2/w,0,w];
};
let positions=0,touches=0,offsets=0,nodes=0,curves=0,probes=0,prefixes=0;
const starts=[];
for(let j=1;j<=29;j++)for(let h=0;h<=8;h++){
 const a=go(init,felt(j)),b=go(init,pluck(h)),v=go(a,pluck(h));
 assert(!a.met&&!b.met);
 same(v.state.base,[0,0,0,j,h]);same(v.state.base,go(b,felt(j)).state.base);
 const initial=modes[h].slice(0,4);
 const gain=initial.map((v,i)=>v*decay(i+1,j));
 const others=gain[0]+gain[1]+gain[3];
 const accepted=Math.abs(gain[2]-.4)<=.01&&others<.01;
 assert.equal(v.met,accepted);assert.equal(!!v.controls.get("@next"),accepted);
 if(accepted)starts.push([j,h]);
 if(j===9&&h===5){
   assert(v.reading.includes("0.156 mm")&&v.reading.includes("38.5%"));
   assert(!accepted);
 }
 if(j===12&&h===2)assert(v.reading.includes("0.0101 mm"));
 if(j===15&&h)assert(v.reading.includes("<0.001 mm")&&!v.reading.includes("3f 0 mm"));
 const flat=diagram(v),model=B.build(id,v);
 const diagramLines=flat.filter(q=>q[0]==="P"&&q[2]===art.tools.mint);
 const wires=model.forms.filter(f=>f.kind==="path"&&f.mat==="glow");
 assert.equal(diagramLines.length,2);assert.equal(wires.length,2);
 const sum=gain.reduce((total,d,i)=>total+Math.abs(d*Math.sin(pi*xc*(i+1))),0);
 const range=[.25,.5,1,2,4].find(z=>sum<=z)||8;
 assert(v.reading.endsWith(read("縱軸 ±","縦軸 ±")+range+" mm"));
 for(const [pts,x,length,y,scale,time]of [
   [diagramLines[0][1],42,390,58,16,false],[wires[0].points,42,390,58,16,false],
   [diagramLines[1][1],237,222,184,-24/range,true],[wires[1].points,238,188,176,-29/range,true]
 ]){
   assert(pts.length>=145);
   for(const [i,[u,v]]of pts.entries()){
     const t=i/(pts.length-1);
     let ideal=0;
     for(let k=1;k<=4;k++){
       ideal+=gain[k-1]*Math.sin(pi*k*(time?xc:t))*(time?Math.cos(2*pi*k*t):1);
     }
     near((u-x)/length,t);near((v-y)/scale,ideal);curves++;
     assert(time?v>=145&&v<=209:v>31&&v<127);
   }
 }
 for(let i=0;i<4;i++){
   const col=flat.find(q=>q[0]==="W"&&q[1]===35+51*i&&q[2]===149);
   const r=decay(i+1,j);
   if(!h)assert.equal(col[3],"—");
   else if(r<.01)assert.equal(col[3],"<1%");
   else near(parseFloat(col[3]),+(r*100).toFixed(1));
   const meter=model.forms.find(f=>f.kind==="box"&&f.at[0]===59+46*i&&f.at[2]===47&&f.w===15);
   near(meter?.h||0,h&&50*r>.25?r*50:0);nodes++;
 }
 for(const key of ["felt","pluck"]){
   const g=B.guide(model.parts.find(p=>p.key===key),project,288,268);
   assert.equal(g.track.length,key==="felt"?29:9);
   for(const [a,[x,y]]of g.track.entries()){
     same(g.read(x-g.start.x,y-g.start.y).value,(key==="felt"?felt(a+1):pluck(a)).slice(1));touches++;
   }
 }
 for(const dx of [-5,-2,2,5])for(const dy of [-3,0,3]){
    const r=go(init,["felt",42+13*j+dx,22+dy],["pluck",107+dx,58+8*h+dy]);
    same(r.state.base,v.state.base);offsets++;
 }
 positions++;
}
same(starts,[[10,5],[20,5]]);
for(const action of [["felt",0,0],["felt",172,190],["felt",480,240],["pluck",350,99],["pluck",107,0],["pluck",107,240]])
 assert(S.same(init.state,go(init,action).state));
const waves=[1,2,3,4],target=[1,-.3,.4,0];
const error=(q,t)=>waves.reduce((v,k)=>v+Math.sin(2*pi*k*t)*(target[k-1]-(k===1?1:q[k-2]/10)),0);
const rms=s=>Math.sqrt(Array.from({length:64},(_,j)=>error(s,j/64)**2).reduce((a,b)=>a+b,0)/64);
for(const [j,h]of starts){
 const f=go(init,felt(j),pluck(h),next);
 same(f.state.base,[0,0,0]);assert(f.reading.includes("RMS = 0.354"));
 const one=go(f,["probe1",132,154]);
 assert(!one.won&&one.reading.includes("e(t) = 0")&&one.reading.includes("RMS = 0.212"));
 near(error(one.state.base,1/4),0);near(rms(one.state.base),.3/Math.SQRT2);
 assert(go(one,["probe0",294,152]).won);
 const blind=go(f,["probe0",132,154]);
 same(blind.state.base.slice(0,3),[0,0,0]);assert(!blind.won);
 for(const start of [f,one,blind]){
   for(let i=0;i<3;i++)for(let k=1;k<16;k++){
     const q=start.state.base,t=k/16,phi=Math.sin(2*pi*(i+2)*t);
     const residual=error(q,t),step=go(start,["probe"+i,24+27*k,Math.round(147-17*residual)]);
     const gain=Math.abs(phi)<1e-8?q[i]:Math.min(6,Math.max(-6,Math.round(q[i]+10*residual/phi)));
     near(step.state.base[i],gain);probes++;
     assert.equal(step.won,rms(step.state.base)<1e-8);
     assert.equal(step.reading.includes("e(t) = 0 ·")||step.reading.endsWith("e(t) = 0"),Math.abs(error(step.state.base,t))<1e-9);
   }
 }
}
const old=[["mix2",436,56],next];
const mixers=[...old,["mix2",436,111],["mix0",340,145],["mix1",388,67]];
const previous=[...old,["probe1",132,154],["probe0",294,152],["probe2",375,156]];
assert.equal(spec.previousEdition.revision,"1457");assert.equal(spec.recentEdition.revision,"1753");
for(const [stamp,tape] of [["1457",mixers],["1753",previous],[null,spec.example]]){
  for(let i=0;i<=tape.length;i++){
   const actions=tape.slice(0,i),saved=S.load(spec,JSON.stringify({actions,proof:actions}));
   assert.equal(saved.steps.length,i+1);assert.equal(!!saved.proof,i===tape.length);
   const current=S.frame(spec,saved.steps.at(-1).state);
   if(stamp&&i>0)assert.equal(current.archive.book.revision,stamp==="1457"&&i>2?"1457":"1753");
   if(stamp&&i===tape.length)assert.equal(saved.steps.at(-1).earlier.revision,stamp);
   if(i===3&&stamp==="1457"){
     assert(current.controls.has("mix1")&&!current.controls.has("probe1"));
     assert(go(current,...tape.slice(i)).won);
   }
   if(i===3&&stamp==="1753"){
     assert(current.controls.has("probe1")&&!current.controls.has("mix1"));
     assert(go(current,...tape.slice(i)).won);
     assert(current.reading.includes("RMS = 0.412"));
   }
   const savedProof=S.load(spec,JSON.stringify({actions:[],proof:tape}));
   assert(savedProof.proof&&savedProof.steps.length===1);
   prefixes++;
  }
}
console.log(ja?"ja":"zh",positions,"settings",nodes,"mode indicators",curves,"waveform samples",touches,"grip positions",offsets,"contact offsets",probes,"probe checks",prefixes,"prefixes");

