/* Sweep five controlled frequencies, pin the observed maximum, then
   compare both retrofits against the exact same baseline. No browser. */
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),host={};
for(const name of ["engine","scene","studio","spatial","mech-studio","wave-studio","em-studio","instruments","wave-solids"])
  new Function("window",fs.readFileSync("js/missions/"+name+".js","utf8"))(host);
const {studio:S,spatial:B}=host.ProbeLab,id="seismic-waves",lab=S.labs.get(id);
const start=lab.initial,view=s=>S.frame(lab,s),run=(s,...actions)=>actions.reduce((v,a)=>{
  const next=S.act(view(v),a);
  assert(next,"unavailable "+a);return next;
},s);
const sweep=(...path)=>["seismograph",...path],measure=(s,...path)=>run(s,sweep(...path));
const bands=[1,1.25,1.5,1.75,2],x=v=>243+200*(v-1);
const response=(v,z)=>1/Math.hypot(1/(v*v)-1,2*z/v);
const Y=v=>133-111*Math.log1p(response(v,.04))/Math.log(14);
const peak=bands.reduce((a,b)=>Y(a)<Y(b)?a:b),at=[x(peak),Math.round(Y(peak))];
const next=["@next"],model=s=>B.build(id,view(s));
const readings=s=>model(s).forms.filter(o=>o.kind==="ball"&&o.at[2]===58);
const pin=s=>model(s).forms.find(o=>o.kind==="path"&&o.mat==="sun");
const close=(x,y)=>assert(Math.abs(x-y)<1e-7,x+" != "+y);
const mount=point=>[286+.6*(point[0]-243),142+105*(point[1]-133)/111,66];
assert(!view(start).met&&view(start).reading.includes("—")&&readings(start).length===0);
assert(!view(measure(start,...at)).met,"a peak alone is not a comparison");
assert(!view(measure(start,x(1.75),150,...at)).met,"missing the fifth station");
assert.equal(S.act(view(start),["sweep",341,153]),null,"current controls cannot use archived scoring");
const all=measure(start,443,153);
assert.equal(S.act(view(all),next),null);
assert(!view(all).met&&!pin(all));
assert.equal(readings(all).length,5);
for(const [j,r] of readings(all).entries()){
  const point=mount([x(bands[j]),Y(bands[j])]);
  close(r.at[0],point[0]);close(r.at[1],point[1]);
}
for(const v of bands){
  const point=[x(v),Math.round(Y(v))];
  const marked=measure(all,...point);
  assert.equal(view(marked).met,v===peak);
  assert.equal(!!pin(marked),v===peak);
  const part=model(marked).parts.find(p=>p.key==="seismograph");
  assert.deepEqual(part.at,mount(point));assert.equal(part.kind,"pad");
  for(const y of [0,93,153,240])assert(!view(measure(all,x(v),y)).met);
}
for(const edge of [0,480])assert(!view(measure(all,edge,at[1])).met);
const ink=measure(start,443,153,...at),split=measure(measure(all,343,83),...at);
assert(S.same(ink,split)&&view(ink).met);
assert(view(measure(start,430,142,at[0]+17,at[1]+10)).met,"finger need not hit a single coordinate");
assert(!view(measure(split,344,80)).met,"moving off the peak releases the pin");
const joined=run(split,next,["brace",51,58]);
const loss=v=>response(v,.04)-response(v,.26);
for(const v of bands){
  const state=run(joined,["loss",x(v),153]);
  assert.equal(view(state).met,bands.every(w=>loss(w)<=loss(v)));
}
const tested=run(joined,["loss",x(peak),153],next);
const upgraded=run(tested,["braceHeight",51,137]);
const nodes=S.timeline(lab),path=S.history(lab,lab.example);
for(const [k,state] of [["chapter-3",tested],["chapter-3-step-1",upgraded]]){
  const route=nodes.seek(k).index,pose=path[route].state;
  assert(S.same(pose,state));assert.equal(nodes.seek(String(route)).index,route);
  assert.deepEqual([state.base[3]/4,state.base[5]/20],[1,1]);
  const [px,py]=pin(state).points[0],ref=mount([x(peak),Y(peak)]);
  close(px,ref[0]);close(py+9,ref[1]);
}
assert(view(tested).reading.includes("△ 1 Hz ○ 12.5× → 1.029×"));
assert(view(upgraded).reading.includes("△ 1 Hz ○ 12.5× → 0.472×"));
assert(view(tested).reading.includes("max ○ 1.387×")&&view(upgraded).reading.includes("max ○ 1.606×"));
for(const k of [29,30,31]){
  const tuned=run(upgraded,["snub",Math.round(156-116/(k/20)**2),19]);
  assert(!view(tuned).won&&!view(run(tuned,["inspect",...at])).won,"old peak is not the new answer");
  assert(view(run(tuned,["inspect",343,62])).won);
}
for(const f of ["studio-20261230","studio-20261230-0353","studio-20261230-1457","studio-20261230-1653"]){
  const actions=require("./fixtures/"+f+".json")[id],old=S.load(lab,JSON.stringify({actions,proof:actions}));
  assert.equal(old.steps.length,actions.length+1);
  assert.deepEqual(old.proof,actions);
  const end=view(old.steps.at(-1).state);
  assert(end.won&&!end.reading.includes("△"));
  assert.equal(end.archive.book.revision,f.endsWith("1653")?"1629":"1457");
}
const partial=S.history(lab,[["sweep",275,153]]).at(-1).state;
assert(view(partial).controls.has("sweep")&&!view(partial).controls.has("seismograph"));
assert(view(run(partial,["sweep",341,153])).met);
assert.equal(S.load(lab,JSON.stringify({proof:[sweep(443,153),...lab.example.slice(1)]})).proof,null);
console.log("seismic: five gains, free and segmented strokes, two teacher poses, three tuned solutions and four archives");
