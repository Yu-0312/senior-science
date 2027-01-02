// Run at the project root. Predict crossings from the angular frequency,
// independently of the phase dial, and keep old one-diameter recordings playable.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),w={};
const load=n=>new Function("window",fs.readFileSync("js/missions/"+n+".js","utf8"))(w);
for(const n of ["engine","scene","studio","spatial"])load(n);
const art=w.ProbeLab.art.tools;
let ink;
for(const name of ["A","W","L","C","R"]){
  const fn=art[name];
  art[name]=(...a)=>{if(ink)ink[name].push(a);return fn(...a);};
}
for(const n of ["mech-studio","wave-studio","em-studio","instruments","wave-solids"])load(n);
const {studio:S,spatial:B}=w.ProbeLab,id="torsion-pendulum",m=S.labs.get(id);
const close=(a,b)=>assert(Math.abs(a-b)<1e-8,a+" vs "+b);
const view=s=>S.frame(m,s),go=(s,...actions)=>actions.reduce((acc,a)=>{
  const t=S.act(view(acc),a);assert(t,"unavailable "+a);return t;
},s);
const angle=d=>Math.PI*d/6,zero=2*Math.PI;
const seat=(i,r,d)=>[i?"seatB":"seatA",Math.round(119+(i?1:-1)*3.25*r*Math.cos(angle(d))),
  Math.round(111-(i?1:-1)*3.25*r*Math.sin(angle(d)))];
const clamp=L=>["clip",454,Math.round(207-4.5*L)];
const project=([x,y,z])=>[(x+.06*z)/480,(y*.74+z*.60)/240,0,1];
function scene(s){
  ink={A:[],W:[],L:[],C:[],R:[]};
  const v=view(s),p=ink;ink=null;
  const model=B.build(id,v);
  for(const t of v.controls.values())if(t.kind==="drag"){
    const part=model.parts.find(a=>a.key===t.key);
    const g=B.guide(part,project,480,240);
    assert(g,"missing guide "+t.key);
    const [x,y]=g.read(0,0).value;
    assert(Math.hypot(x-t.x,y-t.y)<1.1,"wrong pickup "+t.key);
    assert(S.same(go(s,[t.key,x,y]),s),"jumped on pickup "+t.key);
  }
  return {p,v,...model};
}
const steps=S.history(m,m.example),timeline=S.timeline(m);
assert.equal(steps.length,7);
assert.equal(timeline.seek(m.evidence.first).index,5);
assert.equal(timeline.seek(m.evidence.second).index,6);
for(let n=1;n<=6;n++){
  assert.equal(timeline.seek(String(n)).index,n);
  assert.equal(timeline.seek(timeline.token(n)).index,n);
}
assert.equal(timeline.seek("7").index,6);
assert(!view(m.initial).met);
const calibrated=steps[2].state,entry=steps[3].state;
assert(view(calibrated).met);
assert.deepEqual(entry.prior,[[5,10,0]]);
assert.deepEqual(entry.base,[5,10,0,36,0,0,1]);
assert(!scene(entry).v.won,"matching the previous period without spreading");
for(const a of [["r0",180,116],["r1",360,116],["wire"],["jaw",454,166]])assert.equal(S.act(view(entry),a),null);
for(const a of [["seatA",0,0],["seatB",0,239],["seatA",216,111],["seatB",22,111],["clip",0,166],["clip",454,239]]){
  assert(S.same(go(entry,a),entry),"off-apparatus "+a);
}

const holes=[];
for(let r=5;r<=30;r+=5)for(let d=-2;d<=2;d++)if(r>5||!d)holes.push([r,d]);
assert.equal(holes.length,26);
// Address all holes and centimetres by projecting the physical contact
// surfaces onto a phone from four viewing angles. Include rounding to
// whole CSS pixels after the guide has enlarged a short stroke.
let reaches=0;
const board=B.build(id,view(entry));
for(const [yaw,tilt] of [[17,24],[4,42],[-28,28],[36,55]]){
  const ya=yaw*Math.PI/180,el=tilt*Math.PI/180;
  const project=([x,y,z])=>{
    const X=x-241,Y=y-115;
    const right=X*Math.cos(ya)-z*Math.sin(ya);
    const front=X*Math.sin(ya)+z*Math.cos(ya);
    const down=Y*Math.cos(el)+front*Math.sin(el);
    const depth=940-front*Math.cos(el)+Y*Math.sin(el);
    return [.5+470*right/(depth*288),.5+470*down/(depth*268),0,depth];
  };
  for(const t of board.parts.filter(p=>p.kind)){
    const guide=B.guide(t,project,288,268);assert(guide);
    const move=P=>{
      const [x,y]=project(P);
      const dx=(288*x-guide.start.x)*guide.gain,dy=(268*y-guide.start.y)*guide.gain;
      const [u,v]=guide.read(Math.round(dx),Math.round(dy)).value;
      reaches++;
      return go(entry,[t.key,u,v]).base;
    };
    if(t.key==="clip"){
      for(let l=4;l<=36;l++)assert.equal(move([258,120-3.25*l,16])[3],l);
    }else{
      const i=Number(t.key==="seatB");
      for(const [r,d] of holes){
        const radius=(i?1:-1)*r*3.25;
        const s=move([119+radius*Math.cos(angle(d)),i?135:124,-radius*Math.sin(angle(d))]);
        assert.deepEqual([s[i],s[4+i]],[r,d]);
      }
    }
  }
}
assert.equal(reaches,340);
let checked=0;
const accepted=[];
for(const [a,p] of holes)for(const [b,q] of holes){
  const pair=go(entry,seat(0,a,p),seat(1,b,q));
  assert.deepEqual(pair.base.slice(0,6),[a,b,0,36,p,q]);
  const x=(b*Math.cos(angle(q))-2*a*Math.cos(angle(p)))/3;
  const y=(b*Math.sin(angle(q))-2*a*Math.sin(angle(p)))/3;
  const J=2*(a/100)**2+(b/100)**2;
  const centered=Math.hypot(x,y)<1e-10;
  for(let L=4;L<=36;L++){
    const s=go(pair,clamp(L)),trial=S.torsionTrial(s.base,s.prior[0]);
    assert.equal(s.base[3],L);
    const stiffness=.015*36/L,omega=Math.sqrt(stiffness/J),duration=zero/omega;
    close(trial.T1,zero);close(trial.K,stiffness);close(trial.I,J);close(trial.T,duration);
    close(trial.x,x);close(trial.y,y);close(trial.cycles,4*omega);
    close(trial.delay,4*(duration-zero));
    assert.equal(trial.balanced,centered);
    assert.equal(trial.passes,Math.floor(4*omega+1e-10));
    close(Math.cos(trial.phase),Math.cos(4*zero*omega));
    close(Math.sin(trial.phase),Math.sin(4*zero*omega));
    const good=centered&&a>=10&&b>=20&&Math.abs(duration-zero)<=.01;
    assert.equal(view(s).won,good);
    if(good)accepted.push([a,b,L,p,q]);
    checked++;
  }
}
assert.equal(checked,22308);
assert.deepEqual(accepted,[10,15].flatMap(a=>[-2,-1,0,1,2].map(d=>[a,2*a,a===10?9:4,d,d])));

function evidence(s,pulses,won){
  const {v,p,parts,forms}=scene(s);
  assert.equal(v.won,won);
  const [a,b,,L,d,f]=s.base;
  const events=rate=>Array.from({length:Math.floor(rate)},(_,i)=>(i+1)/rate);
  assert(v.reading.includes(pulses+" 次同向過零"));
  assert.equal(p.W.find(t=>t[2].startsWith("N₂ = "))[2],"N₂ = "+pulses);
  const dots=p.C.filter(c=>c[1]===91&&c[2]===3.5&&c[3]===art.gold);
  const refs=p.R.filter(r=>r[2]===7.6&&r[4]===art.mint);
  assert.equal(dots.length,pulses);assert.equal(refs.length,4);
  events(4).forEach((t,i)=>close(refs[i][0]+3.8,255+154*t));
  events(pulses).forEach((t,i)=>close(dots[i][0],255+154*t));
  const hand=p.A.find(a=>a[0]===273&&a[1]===187);
  close(hand[2],273);close(hand[3],155);
  const gold=forms.filter(o=>o.kind==="rod"&&o.mat==="sun"&&o.r===1.85);
  const green=forms.filter(o=>o.kind==="rod"&&o.mat==="mint"&&o.r===1.85);
  assert.equal(gold.length,pulses);assert.equal(green.length,4);
  events(4).forEach((t,i)=>close(green[i].a[0],287+167*t));
  events(pulses).forEach((t,i)=>close(gold[i].a[0],287+167*t));
  const needle=forms.find(o=>o.kind==="rod"&&o.mat==="sun"&&o.end===0&&o.b[0]===320);
  assert(needle&&needle.b[1]<needle.a[1]);
  const active=forms.find(o=>o.kind==="rod"&&o.mat==="copper");
  close(active.b[1]-active.a[1],3.25*L);
  close(active.a[1],parts.find(o=>o.key==="clip").at[1]);
  for(const [i,r] of [a,b].entries()){
    const t=parts.find(o=>o.key===(i?"seatB":"seatA"));
    assert.equal(t.kind,"pad");
    const angleR=angle(i?f:d);
    close(t.at[0],119+(i?1:-1)*3.25*r*Math.cos(angleR));
    close(t.at[2],(i?-1:1)*3.25*r*Math.sin(angleR));
  }
  return v;
}
// Same endpoint on the dial, three different measured counts.
const slow=steps[5].state,lock=steps[6].state,fast=go(slow,clamp(4));
assert.deepEqual(slow.base,[10,20,0,36,1,1,2]);
assert.deepEqual(lock.base,[10,20,0,9,1,1,2]);
assert.equal(evidence(slow,2,false).hint,evidence(fast,6,false).hint);
evidence(lock,4,true);
evidence(go(fast,seat(0,15,-2),seat(1,30,-2)),4,true);
const tilted=go(lock,seat(1,20,-1));
assert(!scene(tilted).v.won,"correct clock but off-centre");
const off=S.torsionTrial(tilted.base,tilted.prior[0]);
close(off.x,0);close(off.y,-20/3);close(off.delay,0);
for(const L of [8,10]){
  const s=go(slow,clamp(L)),{p,v}=scene(s);
  assert(!v.won);
  const hand=p.A.find(a=>a[0]===273&&a[1]===187);
  assert.equal(hand[2]>273,L===8);
}

for(const suffix of ["","-0353","-1457","-1653"]){
  const proof=require("./fixtures/studio-20261230"+suffix+".json")[id];
  for(let i=1;i<=proof.length;i++){
    const save=S.load(m,JSON.stringify({actions:proof.slice(0,i),proof}));
    assert.deepEqual(save.proof,proof);assert.equal(save.steps.length,i+1);
    const s=save.steps.at(-1).state,v=view(s);
    assert.equal(v.won,i===proof.length);
    if(i>3){
      assert.equal(v.archive.book.revision,"1629");assert(v.goal.includes("0.01 s"));
      assert.equal(S.act(v,clamp(9)),null);
    }
    B.build(id,v);
  }
}
for(const first of [["r0",180,116],["r1",360,116],["jaw",454,166],["wire"]]){
  const s=S.history(m,[...m.example.slice(0,3),first]).at(-1).state;
  assert.deepEqual(s.base,({r0:[10,15,0],r1:[15,20,0],jaw:[15,15,0,9],wire:[15,15,1]})[first[0]]);
}
for(const old of [["r0",180,116],["r1",360,116],["wire"],["jaw",454,166]]){
  const mixed=[...m.example.slice(0,4),old,...m.example.slice(4)];
  assert.equal(S.load(m,JSON.stringify({proof:mixed})).proof,null);
}
assert.deepEqual(S.load(m,JSON.stringify({proof:m.example})).proof,m.example);
console.log("Torsion clock",reaches,"projected contacts,",checked,"layouts, 10 accepted, 2/4/6 pulse traces, 4 older recordings");
