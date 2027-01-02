/* Cabinet and plug geometry. em-geometry-evidence-test covers the physical plots. */
"use strict";
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const root=process.env.PL_ROOT||path.resolve(__dirname,"../.."),page={};
for(const name of ["engine","catalog","scene","studio","em-studio","spatial","em-solids"])
  Function("window",fs.readFileSync(path.join(root,"js/missions",name+".js"),"utf8"))(page);
const {studio:S,spatial:B}=page.ProbeLab;
function enter(id){
  const lab=S.labs.get(id),actions=lab.stages.flatMap(stage=>[...stage.example,["@next"]]);
  const start=S.history(lab,actions).at(-1).state;
  return (...ops)=>{
    let s=start;
    for(const op of ops){s=S.act(S.frame(lab,s),op);assert(s,id+" "+op)}
    return B.build(id,S.frame(lab,s));
  };
}
const magnet=enter("lorentz"),inductor=enter("mutual-induction");
for(const sign of [-1,1])for(let b=0;b<=13;b++){
  const {forms,parts}=magnet(["coil",323+10*b,sign>0?94:149],["launch"]);
  const x=319+9*b,y=sign>0?91:144,plug=parts.find(q=>q.key==="coil");
  assert.deepEqual(plug.at,[x,y,43]);
  const lead=forms.find(q=>q.kind==="path"&&q.points[0][0]===321&&q.points[0][1]===197);
  assert.equal(lead.mat,sign>0?"red":"blue");
  assert.deepEqual(lead.points.at(-1),plug.at);
  // Keep the lower lamp and firing button clear. A loose cable dipping
  // between the two must not cut across either face in the front view.
  for(let n=1;n<lead.points.length;n++){
    const [a,b]=lead.points[n-1],[u,v]=lead.points[n];
    for(let j=0;j<=10;j++)for(const [cx,cy,r] of [[364,199,14],[414,196,17]])
      assert(Math.hypot(a+(u-a)*j/10-cx,b+(v-b)*j/10-cy)>r+lead.r);
  }
  const sun=forms.filter(q=>q.mat==="sun");
  assert.equal(sun.filter(q=>q.kind==="rod"&&q.a[0]===364&&q.a[1]===199).length,b&&sign>0?1:0);
  assert.equal(sun.filter(q=>q.kind==="beam"&&q.a[0]===357).length,b&&sign<0?2:0);
  const bands=sun.filter(q=>q.kind==="prism");
  assert.equal(bands.length,b?1:0);
  if(b)assert.equal(Math.max(...bands[0].xy.map(p=>p[0])),x);
}
for(const M of [8,6,4,2])for(const I of [.5,2,4]){
  const h=Math.round(205-39*I),x=446-15*M;
  const {forms,parts}=inductor(["plateau",68,h,208,h],["link",x,47]);
  const slide=parts.find(q=>q.key==="link");
  assert.deepEqual(slide.points,[[326,86,40,326,47],[416,86,40,416,47]]);
  assert.deepEqual(slide.at,forms.find(q=>q.kind==="rod"&&q.mat==="chrome"&&q.r===5).b);
  assert.equal(slide.at[0],x);
  const teeth=forms.filter(q=>q.kind==="box"&&q.at[2]===25&&q.at[1]===96&&q.h>=9);
  assert.deepEqual(teeth.map(q=>q.at[0]),[326,356,386,416]);
  const wings=forms.filter(q=>q.kind==="prism"&&q.mat==="laser").map(q=>q.xy[0]);
  assert.deepEqual(wings,[[58,120],[154,120]]);
  // A 2 A horizontal flux pair may coincide with the red limit. It must
  // not be dropped or moved to make space for the warning.
  const link=forms.some(q=>q.kind==="rod"&&q.mat==="glow"&&q.a[1]===120&&q.b[1]===120);
  assert.equal(link,I>2);
  assert(forms.some(q=>q.kind==="box"&&q.mat==="hot"&&q.at[0]===262+6*M*I&&q.at[1]===30.1));
  // For a horizontal winding with a whole number of turns the two
  // terminal points are one radius below the winding axis.
  const wires=forms.filter(q=>q.kind==="path");
  for(const coil of forms.filter(q=>q.kind==="coil"))for(const p of [coil.a,coil.b]){
    const [a,b,c]=p;
    const attached=wires.filter(w=>[w.points[0],w.points.at(-1)].some(([u,v,z])=>u===a&&v===b+coil.r&&z===c));
    assert.equal(attached.length,1);
  }
  for(const u of [60,152]){
    const wire=wires.find(q=>q.points[0][0]===u&&q.points[0][1]===190);
    for(const [x,,z] of wire.points)if(x<=168.5)assert(z>=30,"lead embedded in generator");
  }
}
let proofs=0;
for(const file of ["studio-20261230.json","studio-20261230-0353.json","studio-20261230-1457.json","studio-20261230-1653.json"]){
  const log=JSON.parse(fs.readFileSync(path.join(root,"tools/tests/fixtures",file),"utf8"));
  for(const id of ["lorentz","mutual-induction"]){
    const actions=log[id],data=S.load(S.labs.get(id),JSON.stringify({actions,proof:actions}));
    assert.deepEqual(data.proof,actions);assert.equal(data.steps.length,actions.length+1);
    proofs++;
  }
}
console.log("Lorentz 28 settings, mutual induction 12 settings and",proofs,"archived proofs passed");
