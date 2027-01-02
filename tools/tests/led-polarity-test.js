// Run from the site root. --ja uses a localized copy after the language build.
// The voltage/current oracle works in mV, independently of the tap index model.
"use strict";
const fs=require("node:fs"),path=require("node:path"),vm=require("node:vm"),assert=require("node:assert/strict");
const root=process.env.PL_ROOT||process.cwd(),ja=process.argv.includes("--ja"),ctx=vm.createContext({window:{}});
for(const name of ["engine","catalog","scene","studio","spatial","mech-studio","wave-studio","em-studio","em-solids","instruments","part-notes"]){
 const file=path.join(root,ja?"ja/":"","js/missions",name+".js");
 vm.runInContext(fs.readFileSync(file,"utf8"),ctx,{filename:file});
}
const {studio:S,spatial:B}=ctx.window.ProbeLab,id="semiconductor-led",m=S.labs.get(id);
const same=(a,b,why)=>assert.deepEqual(JSON.parse(JSON.stringify(a)),JSON.parse(JSON.stringify(b)),why);
function state(base){return S.frame(m,base);}
const init=state(m.initial),next=["@next"],sweep=(...points)=>["sweepLED",...points.flatMap(n=>[240+7*n,190])];
function step(v,...actions){
 for(const a of actions){
  const s=S.act(v,a);assert(s,JSON.stringify(a));v=state(s);
  assert(!/NaN|undefined|Infinity/.test(v.reading));
 }
 return v;
}
assert(!init.met&&!init.won);assert.equal(S.act(init,next),null);
assert.equal(m.stages.length,3);
assert.equal(init.controls.size,1);assert(init.controls.get("sweepLED").trace);
const rail=B.build(id,init).parts.find(p=>p.key==="sweepLED");
assert.equal(rail.kind,"slide");same(rail.points[1].slice(0,3),rail.at);
same(rail.points.map(p=>p.slice(3)),[[30,190],[240,190],[450,190]]);
const atlas=B.build(id,{...init,atlas:true}).parts;
same(atlas.map(p=>p.label),S.partNames.get(id));
assert(atlas[2].at[0]>atlas[0].at[0] && atlas[3].at[0]<atlas[1].at[0]);
const demo=S.history(m,m.example);
assert.equal(demo.length,7);
const moments=S.timeline(m),tokens=["chapter-1","chapter-1-end","chapter-2","chapter-2-step-1","chapter-2-end","chapter-3","chapter-3-end"];
for(let i=0;i<7;i++){
 assert.equal(moments.token(i),tokens[i]);assert.equal(moments.seek(tokens[i]).index,i);
 if(i)assert.equal(moments.seek(String(i)).index,i);
 const v=state(demo[i].state);
 assert.equal(v.met,i===1||i===4);assert.equal(v.won,i===6);
}
same(m.evidence.first,tokens[5]);same(m.evidence.second,tokens[6]);
same(demo[5].state.base,[3,75,50]);same(demo[6].state.base,[3,65,50,1]);
assert(state(demo[5].state).reading.includes("20°C  8 mA    60°C  10.13 mA"));
assert(state(demo[6].state).reading.includes("20°C  9.23 mA    60°C  10.08 mA"));
assert(!S.act(init,["flat0",228,114])&&!S.act(init,["led0"]));
let restored=0;
for(const route of [
 [["led0"],next,["led1"],["limit",295,201],next,["supply",40,141],["limit",235,201]],
 [["flat0",228,114],next,["flat1",368,114],["limit",295,201],next,["supply",40,141],["limit",235,201]],
 [["flat0",228,114],next,["flat1",368,114],["limit",295,201],next,["wire",265,218]],
 [["flat1",368,114],["flat1",302,114],["flat0",228,114],next,["limit",295,201],["flat1",368,114],next,["wire",265,218]],
 m.example
]){
 for(let i=0;i<=route.length;i++){
  const actions=route.slice(0,i),r=S.load(m,JSON.stringify({actions,proof:route}));
  same(S.transcript(r.steps),actions);same(r.proof,route);restored++;
  if(i===1&&route!==m.example){
   const v=state(r.steps[1].state);
   assert(v.archive);assert.notEqual(v.goal,init.goal);
   assert(v.controls.has("flat0")&&!v.controls.has("sweepLED"));
  }
 }
 assert.equal(S.load(m,JSON.stringify({proof:route.slice(0,-1)})).proof,null);
}
const mixed=[sweep(11),["flat0",228,114],...m.example.slice(1)];
assert.equal(S.load(m,JSON.stringify({proof:mixed})).proof,null,"Do not splice a legacy lamp into a probe test");
function currents(a,b){
 const forward=(p,k)=>Math.max(0,200*p-k)/200;
 return [forward(a,2000),forward(b,2400)];
}
function sample(v,a,b,side){
 same(v.state.base,[1,200,50,0,a,b,side]);
 const [r,g]=currents(a,b);
 const expected=r===g&&r>=4&&r<=8;
 assert.equal(v.met,expected);assert(!v.won);
 const prefix=(n,i,s)=>n?s+n/5+" V  "+i+" mA":s+" —";
 if(!side){assert(!v.reading.includes("mA"));return;}
 assert(v.reading.startsWith(prefix(a,r,"+")+"    "+prefix(b,g,"−")),v.reading);
 assert(v.reading.endsWith("|Uᵣ| = "+(side>0?r:g)/5+" V"),v.reading);
 const model=B.build(id,v);
 const glow=model.forms.filter(f=>f.kind==="rod"&&f.b[1]<52&&["glow","laser"].includes(f.mat));
 const live=side>0?r:g;
 if(live){
  assert.equal(glow.length,6);
  assert(glow.every(f=>f.mat===(side>0?"laser":"glow")));
 }else assert(!glow.length);
 const meters=model.forms.filter(f=>f.kind==="box"&&f.at[2]===24&&f.w===22);
 same(meters.map(f=>f.at),[a&&[401,152-4*r,24],b&&[79,152-4*g,24]].filter(Boolean));
}
const accepted=[];
for(let a=0;a<=30;a++)for(let b=0;b<=30;b++){
 const v=step(init,sweep(a,-b));
 sample(v,a,b,b?-1:a?1:0);
 const flipped=step(init,sweep(-b,a));
 sample(flipped,a,b,a?1:b?-1:0);
 same(step(init,sweep(a),sweep(-b)).state,v.state);
 same(step(init,sweep(-b),sweep(a)).state,flipped.state);
 if(v.met){
  accepted.push([a,b]);same(step(v,next).state.base,[1,100,50]);
  assert(step(v,...m.example.slice(1)).won);
 }else assert.equal(S.act(v,next),null);
}
same(accepted,[[14,16],[15,17],[16,18],[17,19],[18,20]]);
// Same magnitude with opposite polarity. Off in the forward direction
// below threshold is not reverse bias. Crossing zero must not overwrite
// the opposite record, but repeating an excursion on one side must.
const red=step(init,sweep(11)),bothOff=step(red,sweep(-11));
sample(red,11,0,1);sample(bothOff,11,11,-1);
assert(red.reading.includes(ja?"赤は点灯":"紅燈亮"));
assert(bothOff.reading.includes(ja?"緑は順方向":"綠燈順向"));
assert(bothOff.reading.includes(ja?"赤は逆方向":"紅燈逆向"));
const previous=step(init,sweep(24,12,-21,-18));
sample(previous,24,21,-1);
sample(step(previous,sweep(14,2)),14,21,1);
sample(step(previous,sweep(-17,-3)),24,17,-1);
for(let i=1;i<=30;i++)for(const s of [1,-1]){
 for(const dx of [-3,0,3])for(const dy of [-28,0,28]){
  const q=step(init,["sweepLED",240+7*i*s+dx,190+dy]);
  same(q.state.base,[1,200,50,0,s>0?i:0,s<0?i:0,s]);assert(!q.met);
 }
 const miss=step(previous,["sweepLED",240+7*i*s,120]);
 assert(S.same(miss.state,previous.state));
}
for(const corner of [[0,0],[480,240],[480,0],[0,240]]){
 assert(S.same(step(init,["sweepLED",...corner]).state,init.state));
}
const high=step(init,["sweepLED",480,190,0,190]);sample(high,30,30,-1);
console.log(id,ja?"ja":"zh","961 tap pairs × 2 polarities",accepted.length,"solutions",restored,"saved prefixes; 540 near-stop and 64 off-scale checks");
