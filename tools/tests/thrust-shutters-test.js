/* Every combination of open ports, both directions of motion, and the
   two historical drive systems. No student score or URL is trusted. */
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),w={};
const install=name=>new Function("window",fs.readFileSync("js/missions/"+name+".js","utf8"))(w);
for(const n of ["engine","scene","studio","spatial"])install(n);
const T=w.ProbeLab.art.tools;
let shapes;
for(const key of ["A","L","P"]){
  const draw=T[key];T[key]=(...args)=>{if(shapes)shapes[key].push(args);return draw(...args);};
}
for(const n of ["mech-studio","wave-studio","em-studio","instruments","mech-solids"])install(n);
const {studio:S,spatial:B}=w.ProbeLab,id="newton2",lab=S.labs.get(id),initial=lab.initial;
const frame=s=>S.frame(lab,s),take=(s,...commands)=>commands.reduce((p,a)=>{
  const q=S.act(frame(p),a);assert(q,a+" unavailable");return q;
},s);
const left=n=>["portsR",113,145-16*n],right=n=>["portsL",367,145-16*n],proceed=["@next"];
assert.equal(S.act(frame(initial),["east"]),null);
assert.equal(S.act(frame(initial),["west"]),null);
const winners=[];
for(let l=0;l<=6;l++)for(let r=0;r<=6;r++){
  const s=take(initial,left(l),right(r)),F=4*l-3*r;
  assert(S.same(s,take(initial,right(r),left(l))));
  shapes={A:[],L:[],P:[]};
  const v=frame(s),paint=shapes;shapes=null;
  const model=B.build(id,v);
  assert.equal(v.reading,"→ "+4*l+" N · ← "+3*r+" N · ΣF = "+F+" N · a = "+F/2+" m/s²");
  assert.deepEqual(paint.L.find(([,,x,y])=>x===240+8*F&&y===202).slice(0,4),[240+8*F,182,240+8*F,202]);
  const meter=model.forms.find(q=>q.kind==="rod"&&q.a[2]===-33&&q.a[1]===50&&q.b[1]===72);
  assert.equal(meter.a[0],240+6*F);
  for(const [side,n,cmd] of [[-1,l,left],[1,r,right]]){
    const [key,X,Y]=cmd(n);
    assert(S.same(s,take(s,cmd(n)))&&S.same(s,take(s,[key,240,49]))&&S.same(s,take(s,[key,X,228])));
    const p=model.parts.find(t=>t.key===key);
    assert.deepEqual(p.at,[240+88*side,154-12*n,24]);
    assert.deepEqual(p.points.map(t=>t.slice(3)),[cmd(0).slice(1),cmd(6).slice(1)]);
    assert.equal(paint.P.filter(([q])=>q.length===3&&q[0][0]===X+4*side&&side*(q[1][0]-q[0][0])>0).length,n);
    assert.equal(model.forms.filter(q=>q.kind==="rod"&&q.r===4.4&&q.a[0]===240+89*side&&side*(q.b[0]-q.a[0])>0).length,n);
    const arrow=paint.A.find(([,y])=>y===(side<0?68:99));
    if(n)assert.equal(arrow[2]-arrow[0],-side*(side<0?16:12)*n);
    else assert(!arrow);
  }
  assert.equal(v.met,l>0&&r>0&&F/2===1);
  if(!v.met){assert.equal(S.act(v,proceed),null);continue;}
  winners.push([l,r]);
  const empty=take(s,proceed),loaded=take(empty,["hoist",240,104]);
  for(const [state,m]of [[empty,2],[loaded,5]]){
    assert.equal(state.base[1]*8,4*l);assert.equal(state.base[2]*6,3*r);
    assert.equal(frame(state).reading,"ΣF = 2 N · a = "+F/m+" m/s² · 2 m · "+Number(Math.sqrt(4*m/F).toFixed(3))+" s");
    assert(!frame(state).met);
  }
  for(let j=0;j<=24;j++)assert.equal(frame(take(loaded,["timer",96+12*j,192])).met,j/10===F/5*2);
  const u=take(s,...lab.example.slice(2));assert(frame(u).won);
  assert(frame(u).reading.endsWith("x₂ = 3 m"));
}
assert.deepEqual(winners,[[2,2],[5,6]]);
for(const [edition,rev]of [["","1457"],["-0353","1457"],["-1457","1457"],["-1653","1629"]]){
  const commands=require("./fixtures/studio-20261230"+edition+".json")[id];
  const {steps,proof}=S.load(lab,JSON.stringify({actions:commands,proof:commands}));
  assert.deepEqual(proof,commands);
  const first=frame(steps[1].state),final=frame(steps.at(-1).state);
  assert(first.goal.includes("貨物 3 kg")&&first.controls.has("west")&&!first.controls.has("portsR"));
  assert(final.won&&final.archive.book.revision===rev);
  assert(frame(take(steps[1].state,["west"])).met);
  if(rev==="1457"){
    const hybrid=[...lab.example.slice(0,2),...commands.slice(2)];
    assert.equal(S.load(lab,JSON.stringify({actions:hybrid,proof:hybrid})).proof,null);
  }
}
const timeline=S.timeline(lab);
for(const [token,index]of [["chapter-1-end",2],["chapter-2",3],["chapter-2-step-1",4],["chapter-3-end",9]]){
  assert.equal(timeline.seek(token).index,index);assert.equal(timeline.seek(String(index)).index,index);
}
console.log("Newton: 49 port pairs, 2 solutions, both load experiments and 4 historical tapes");
