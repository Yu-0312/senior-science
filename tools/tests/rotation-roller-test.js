// Run from the repository root with Node. Also run --ja after localizing the site.
"use strict";
const fs=require("node:fs"),assert=require("node:assert/strict"),vm=require("node:vm"),path=require("node:path");
const root=process.env.PL_ROOT||process.cwd(),ja=process.argv.includes("--ja"),ctx=vm.createContext({window:{}});
for(const n of ["engine","catalog","scene","studio","spatial","mech-studio","mech-solids","instruments","part-notes"]){
 const name=path.join(root,ja?"ja":"","js/missions",n+".js");
 vm.runInContext(fs.readFileSync(name,"utf8"),ctx,{filename:n});
}
const {studio:S,spatial:B}=ctx.window.ProbeLab,m=S.labs.get("rotation"),id=m.id;
const same=(a,b)=>assert.deepEqual(JSON.parse(JSON.stringify(a)),JSON.parse(JSON.stringify(b)));
const close=(a,b)=>assert(Math.abs(a-b)<1e-7,a+" ≠ "+b);
function step(v,...actions){
 for(const a of actions){const state=S.act(v,a);assert(state,JSON.stringify(a));v=S.frame(m,state);}
 return v;
}
const start=S.frame(m,m.initial),demo=S.history(m,m.example),pathAt=k=>S.frame(m,demo[k].state);
assert.equal(m.example.length,8);assert(pathAt(8).won);
const model=B.build(id,start);
same(model.parts.map(p=>p.label),S.partNames.get(id));
for(const [j,key] of ["rightRoll","free","leftRoll","again"].entries())assert.equal(model.parts[j].key,key);
const roll=j=>j?[j>0?"rightRoll":"leftRoll",148+16*j,110]:["free"];
for(const d of [-1,1]){
 const key=roll(d)[0],c=start.controls.get(key),p=model.parts.find(p=>p.key===key);
 assert(p&&p.kind==="slide"&&p.points.length===7);
 same(p.points[0].slice(0,3),p.at);same(p.points[0].slice(3),[c.x,c.y]);
 for(let j=1;j<=6;j++){
  const q=p.points[7-j];same(q.slice(3),roll(j*d).slice(1));
  close(q[0],181+12.5*j*d);close(q[1],113);
  for(const dx of [-6,0,6])for(const dy of [-30,0,30])
   same(S.pointer(c,[q[3]+dx,q[4]+dy]),q.slice(3));
  for(const [x,y] of [[c.x,c.y],[c.x+d,c.y],[0,0],[480,240],[148,110],[q[3],45],[q[3],186],[296,110],[148-16*j*d,110]]){
    assert(S.same(start.state,step(start,[key,...S.pointer(c,[x,y])]).state));
  }
 }
}
const wins=[];
let combos=0;
for(let a=-6;a<=6;a++)for(let b=-6;b<=6;b++)for(let c=-6;c<=6;c++){
 const l=[a,b,c],q=step(start,...l.map(roll));
 // ΔL = ∫τdt. The total angle weights each torque by the
 // interval from the midpoint of its 1 s pulse to the observation.
 const omega=(a+b+c)/2,theta=(5*a+3*b+c)/4;
 same(q.state.base,[theta,omega,a,b,c]);
 assert.equal(q.met,theta===7&&omega===2);
 if(q.met)wins.push(l);
 assert(!q.won);
 assert(S.same(start.state,step(q,["again"]).state));
 combos++;
}
same(wins,[[3,6,-5],[4,4,-4],[5,2,-3],[6,0,-2]]);
same(demo[1].state.base,[1,2,4]);same(demo[2].state.base,[4,4,4,4]);
assert.equal(S.timeline(m).seek("chapter-1-step-1").index,1);
assert.equal(S.timeline(m).seek("chapter-1-step-2").index,2);
for(const i of [1,2]){
 const v=pathAt(i);assert(v.reading.includes("θ = "+i*i+" rad · ω = "+2*i+" rad/s"));
 assert(v.reading.includes("Δθ = "+(2*i-1)+" rad"));
}
assert(!S.act(start,["plus"])&&!S.act(start,["minus"]));
const old=[["plus"],["plus"],["minus"],["@next"]];
let restored=0;
for(const proof of [
 [...old,["sensor",54,103],["spin"]],
 [...old,["trigger",80,49],["trial"],["shoe",360,44],["trial"]],
 m.example
]){
 for(let n=0;n<=proof.length;n++){
   const route=proof.slice(0,n),db=S.load(m,JSON.stringify({actions:route,proof}));
   same(db.proof,proof);same(S.transcript(db.steps),route);
   const s=db.steps.at(-1).state;assert.equal(S.frame(m,s).won,n===proof.length);
   B.build(id,S.frame(m,s));restored++;
 }
}
const last=pathAt(4),brakes=[],setSensor=q=>["trigger",Math.round(156+103*Math.cos(q)),Math.round(119-103*Math.sin(q))];
for(const key of ["shoe","trigger"]){
 const view=pathAt(6),control=view.controls.get(key);
 for(const p of [[156,119],[0,0],[480,239],[10,215]]){
   const at=S.pointer(control,p);
   assert(S.same(step(view,[key,...at]).state,view.state),"off-scale drop changed "+key);
 }
}
for(let i=10;i<=50;i++)for(let cm=10;cm<=50;cm+=5){
 const a=i/10,torque=10*cm/100;
 const s=S.pointer(last.controls.get("shoe"),[260+4*cm,44]),b=S.pointer(last.controls.get("trigger"),setSensor(a).slice(1));
 same(s,[260+4*cm,44]);same(b,setSensor(a).slice(1));
 const q=step(last,["shoe",...s],["trigger",...b],["trial"]);
 const t=S.brakeRun(a,cm),theta=a+(.5*2*2**2)/torque;
 close(t.tip,theta);close(t.start,1+(a-1)/2);close(t.end-t.start,4/torque);
 assert.equal(q.won,Math.abs(theta-4)<1e-9);
 if(q.won)brakes.push([cm,a]);
 const review=step(q,["strobe",290,211]);
 assert.equal(review.won,q.won);assert(S.same(step(review,["strobe",456,211]).state,q.state));
 const alt=cm===50?10:cm+5,revised=i===50?2:5;
 const edited=step(review,["shoe",260+alt*4,44],setSensor(revised));
 same(edited.state.base,[revised,0,-1,alt,a,cm]);assert(!edited.won);
 const run=step(edited,["trial"]);
 const model=B.build(id,run),arc=model.forms.find(f=>f.kind==="path"&&f.mat==="uv"&&f.points.length===41);
 assert(arc);
 for(const i of [0,10,40]){
    const angle=a+(theta-a)*i/40;
    close(arc.points[i][0],181+34*Math.cos(angle));
    close(arc.points[i][1],113-34*Math.sin(angle));
 }
 same(step(run,setSensor(a)).state.base,[a,0,-1,alt,revised,alt]);
}
same(brakes,[[20,2],[25,2.4],[40,3],[50,3.2]]);
console.log(id,ja?"ja":"zh",combos,"sequences",wins.length,"solutions",369,"brake settings",brakes.length,"solutions",restored,"partial restores");
