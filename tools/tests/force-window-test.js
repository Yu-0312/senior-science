// Node verification for the split impulse ruler on the two kilogram cart.
"use strict";
const fs=require("node:fs"),assert=require("node:assert/strict"),vm=require("node:vm"),path=require("node:path");
const root=process.env.PL_ROOT||process.cwd(),ja=process.argv.includes("--ja"),ctx=vm.createContext({window:{}});
for(const f of ["engine","catalog","scene","studio","spatial","mech-studio","mech-solids","instruments","part-notes"]){
 vm.runInContext(fs.readFileSync(path.join(root,ja?"ja/":"","js/missions/"+f+".js"),"utf8"),ctx,{filename:f});
}
const {studio:S,spatial:B}=ctx.window.ProbeLab,id="force-time-profile",m=S.labs.get(id);
const same=(a,b)=>assert.deepEqual(JSON.parse(JSON.stringify(a)),JSON.parse(JSON.stringify(b)));
const close=(a,b)=>assert(Math.abs(a-b)<1e-7,a+" ≠ "+b);
function next(v,act){const a=S.act(v,act);assert(a);return S.frame(m,a)}
const demo=S.history(m,m.example),initial=S.frame(m,m.initial),at=i=>S.frame(m,demo[i].state);
same(B.build(id,initial).parts.map(p=>p.label),S.partNames.get(id));
assert.equal(S.timeline(m).seek("chapter-2").index,2);
assert.equal(S.timeline(m).seek("chapter-2-step-1").index,3);
const proof=[["end",348,195],["peak",204,99],["@next"],["shear",149,77],["late",149,66]];
for(const moves of [proof,m.example])for(let i=0;i<=moves.length;i++){
 const partial=moves.slice(0,i),db=S.load(m,JSON.stringify({actions:partial,proof:moves}));
 same(db.proof,moves);same(S.transcript(db.steps),partial);
}
assert(at(2).reading.includes("J₂ = 6 N·s · v₂ = 3 m/s · Fmax = 6 N"));
assert(at(3).reading.includes("J₂ = 6.5 N·s · v₂ = 3.25 m/s · Fmax = 5 N"));
const chain=new Map([["3,6,3",at(2)]]),wins=[];
let edits=0;
for(const [tag,v]of chain){
 const row=Array.from(v.state.base),F=[0,...row,0],half=[0,0];
 for(let i=0;i<4;i++){
   // Midpoint quadrature is exact on each linear segment. Keep halves
   // separate to catch a transposed pin or a faulty time boundary.
   for(let j=0;j<8;j++)half[i>>1]+=(F[i]+(F[i+1]-F[i])*(j+.5)/8)/8;
 }
 const [left,right]=half;close(left+right,12);
 const delta=left/2-3;
 for(const s of ["J₂ = "+left+" N·s","v₂ = "+left/2+" m/s","J₄ = 12 N·s","v₄ = 6 m/s","Δv₂ = "+(delta>0?"+":"")+delta+" m/s"])assert(v.reading.includes(s),s);
 assert.equal(v.won,Math.max(...row)<=5&&left>=7&&left<=7.5);
 if(v.won)wins.push(tag);
 const model=B.build(id,v),boxes=model.forms.filter(q=>q.kind==="box"&&q.at[1]===225&&q.at[2]===35);
 assert.equal(boxes.length,2);same(boxes.map(q=>q.mat),["sun","ray"]);
 close(boxes[0].w/left,356/12);close(boxes[1].w/right,356/12);
 close(boxes[0].at[0]-boxes[0].w/2,56);close(boxes[1].at[0]+boxes[1].w/2,412);
 const spring=model.forms.find(q=>q.kind==="coil");
 assert(spring.b[1]-spring.a[1]>=2*spring.t*spring.n);
 const stop=model.forms.find(q=>q.kind==="box"&&q.mat==="rubber"&&q.at[1]===225&&q.at[2]===40);
 const prior=model.forms.find(q=>q.kind==="box"&&q.mat==="chalk"&&q.at[1]===225&&q.at[2]===43);
 close(stop.at[0],56+356*left/12);close(prior.at[0],234);
 const keys=["early","shear","late"],pin=keys.map(k=>v.controls.get(k));
 for(let i=0;i<3;i++){
  const source=pin[i],part=model.parts.find(p=>p.key===source.key);
  assert.equal(part.points.length,3);assert(source.value.includes("v₂ "+left/2+" m/s"));
  for(let j=0;j<3;j++){
    same(part.points[j].slice(3),[pin[j].x,pin[j].y]);
    const xy=S.pointer(source,[pin[j].x,pin[j].y]),
      q=next(v,[source.key,...xy]),expected=row.slice();
    if(i!==j&&row[i]>0&&row[j]<6){ expected[i]--;expected[j]++; }
    same(q.state.base,expected);
    if(!chain.has(expected.join()))chain.set(expected.join(),q);
    for(const y of [174,201,219,233]){
       const miss=S.pointer(source,[pin[j].x,y]);
       assert(S.same(next(v,[source.key,...miss]).state,v.state));
    }
    edits++;
  }
 }
}
assert.equal(chain.size,28);same(wins.sort(),["5,4,3","5,5,2"]);
const fail=["3,6,3","4,6,2","4,5,3","3,5,4"].map(key=>chain.get(key));
assert(fail.every(v=>!v.won));assert.equal(new Set(fail.map(v=>v.hint)).size,4);
console.log(id,ja?"ja":"zh",chain.size,"settings",wins.length,"solutions",edits,"pin trades",4*edits,"off-target touches",fail.length,"distinct diagnoses");
