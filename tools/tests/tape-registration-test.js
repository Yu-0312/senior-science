// Missing ticker-tape holes. Verify the cutter and light table against
// independently timed punches, then compare all settings with x(t).
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),w={};
const load=n=>new Function("window",fs.readFileSync("js/missions/"+n+".js","utf8"))(w);
for(const n of ["engine","scene","studio","spatial"])load(n);
let ink;
for(const key of ["C","R","L"]){
  const t=w.ProbeLab.art.tools,draw=t[key];
  t[key]=(...args)=>{if(ink)ink[key].push(args);return draw(...args);};
}
for(const n of ["mech-studio","wave-studio","em-studio","instruments","mech-solids"])load(n);
const {studio:S,spatial:B}=w.ProbeLab,id="ticker-tape",spec=S.labs.get(id);
const initial=spec.initial,frame=s=>S.frame(spec,s),action=(s,...changes)=>changes.reduce((v,a)=>{
  const next=S.act(frame(v),a);assert(next,"unavailable "+a);return next;
},s);
const near=(a,b)=>assert(Math.abs(a-b)<1e-6,a+" ≠ "+b);
const cut=x=>["snip",48+14*x,69],lay=(d,y=166)=>["overlay",232+14*d,y];
const next=["@next"],gate=x=>["advance",46+10*x,20];
const spin=i=>{
  const t=(130+10*i)*Math.PI/180;
  return ["feed",Math.round(68+48*Math.cos(t)),Math.round(172+48*Math.sin(t))];
};
function trace(s){
  ink={C:[],R:[],L:[]};
  const v=frame(s),{forms,parts}=B.build(id,v),draw=ink;ink=null;
  for(const c of v.controls.values())if(c.kind==="drag"){
    const p=parts.find(p=>p.key===c.key);
    assert(p&&p.kind,c.key);
    const project=([x,y,z])=>[(x+.04*z)/480,(y+.3*z)/240,0,1];
    const [x,y]=B.guide(p,project,480,240).read(0,0).value;
    assert(Math.hypot(x-c.x,y-c.y)<1.2,c.key);
    assert(S.same(s,action(s,[c.key,x,y])),"pickup moved "+c.key);
  }
  return {v,forms,parts,draw};
}
for(const key of ["creaseA","creaseB","foldA","foldB","overlay","guess"]){
  assert.equal(S.act(frame(initial),[key,96,149]),null,key);
}
for(const a of [cut(1),cut(25),["snip",174,240],["snip",480,78]])assert(S.same(initial,action(initial,a)));
const survived=[0,1,3,5].map(i=>i*i),answers=[],solutions=[];
let attempts=0;
for(let x=2;x<25;x++){
  const s=action(initial,cut(x)),k=trace(s);
  const A=x-1,B=25-x,valid=survived.includes(x)&&Math.sqrt(x)-1===5-Math.sqrt(x);
  assert(!k.v.met&&!k.v.reading.includes("cm/s"));
  assert.equal(k.v.reading.includes("切口沒有打點"),!valid);
  assert(k.v.reading.includes("A = "+A+" cm · B = "+B+" cm"));
  for(const [i,len] of [A,B].entries()){
    const y=i?210:132;
    const strip=k.forms.find(o=>o.kind==="box"&&o.at[1]===y&&o.h===20);
    near(strip.w,14*len+8);
    assert(k.draw.R.some(t=>t[1]===y-10&&t[2]===strip.w));
  }
  const part=k.parts.find(p=>p.key==="overlay");
  for(const y of [166,210])for(let q=part.points[0][3];q<=part.points[2][3];q+=14){
    const offset=(q-232)/14;
    const s1=action(s,lay(offset,y)),v=frame(s1);
    const left=q-7*B===232-7*A,right=q+7*B===232+7*A;
    const aligned=valid&&y===166&&(left||right);
    assert.equal(v.met,aligned);
    attempts++;
    if(!aligned){
      assert(!v.reading.includes("cm/s"));
      assert.equal(S.act(v,next),null);
      continue;
    }
    solutions.push([x,offset]);trace(s1);
    assert(v.reading.includes("B − A = 8 cm")&&v.reading.includes("A 40 cm/s")&&v.reading.includes("B 80 cm/s"));
    assert(v.reading.includes(left?"起點對齊":"終點對齊"));
    for(const move of [cut(13),lay(0),lay(offset,210)])assert(!frame(action(s1,move)).met);
    const fresh=trace(s1);
    assert(!fresh.forms.some(o=>o.kind==="hoop"&&o.mat==="violet"));
    for(let x=1;x<=25;x++){
      const marked=action(s1,["guess",48+14*x,216]);
      const predicted=action(marked,next);
      assert.equal(marked.base[3],x);
      assert(trace(predicted).draw.L.some(t=>t[0]===46+10*x&&t[2]===t[0]&&t[1]===73));
      assert(S.same(s1,action(marked,["guess",48,216])));
    }
    const run=action(s1,next);
    assert.equal(run.base[2],.8);
    for(let i=0;i<=28;i++){
      // Gaps represent displacements. The inferred launch speed can
      // be negative, but the surviving 1 cm mark is at t = 0.10 s.
      const a=i/10,u=(.01-.5*a*.1*.1)/.1;
      const positions=Array.from({length:7},(_,j)=>{
        const t=j/10;return Number((100*(u*t+.5*a*t*t)).toFixed(2));
      });
      const shot=action(run,spin(i)),{v,parts,draw,forms}=trace(shot);
      near(shot.base[2],a);near(shot.base[3],100*(u+a*.1));
      assert(v.reading.includes(positions.slice(0,6).join(", ")));
      const dial=parts.find(p=>p.key==="feed");
      assert.deepEqual(dial.at,dial.points[i].slice(0,3));
      const ruler=t=>left?149+13.5*t:440-13.5*t;
      const a1=positions[3]-positions[1],b1=positions[5]-positions[3];
      const excessLine=draw.L.find(t=>t[1]===191&&t[3]===191);
      near(excessLine[0],ruler(a1));near(excessLine[2],ruler(a1+8));
      for(const [j,d]of [a1,b1].entries()){
        const y=j?169:140;
        const ribbon=forms.find(o=>o.kind==="box"&&o.at[1]===y&&o.h===18);
        near(ribbon.w,d*13.5);near(ribbon.at[0],ruler(d/2));
        const rect=draw.R.find(t=>t[1]===y-9&&t[3]===18);
        near(rect[2],ribbon.w);near(rect[0],ribbon.at[0]-ribbon.w/2);
      }
      near(b1-a1,4*a);
      for(let j=26;j<=40;j++){
        const end=frame(action(shot,gate(j)));
        const match=[0,1,3,5].every(t=>positions[t]===t*t)&&positions[6]===j;
        assert.equal(end.won,match);
        if(end.won)answers.push([offset,i,j]);
      }
    }
    assert(frame(action(run,gate(36),spin(20))).won);
    assert.equal(S.act(frame(run),["spacing",280,212]),null);
    assert(S.same(run,action(run,["feed",68,172])));
  }
}
assert.deepEqual(solutions,[[9,-4],[9,4]]);
assert.deepEqual(answers,[[-4,20,36],[4,20,36]]);
for(const ext of ["","-0353","-1457","-1653"]){
  const proof=require("./fixtures/studio-20261230"+ext+".json")[id];
  for(let i=1;i<=proof.length;i++){
    const value=S.load(spec,JSON.stringify({actions:proof.slice(0,i),proof}));
    assert.equal(value.steps.length,i+1);assert.deepEqual(value.proof,proof);
    const old=value.steps.at(-1).state,v=frame(old);
    assert.equal(v.archive.book.revision,ext==="-1653"?"1629":"1457");
    B.build(id,v);
    assert.equal(v.won,i===proof.length);
    if(i===1)assert.equal(S.act(v,cut(9)),null);
  }
}
const mixed=[...spec.example.slice(0,3),["spacing",280,212],gate(36)];
assert.equal(S.load(spec,JSON.stringify({proof:mixed})).proof,null);
const log=S.history(spec,spec.example),nodes=S.timeline(spec);
assert.equal(log.length,6);
assert.equal(nodes.seek(spec.evidence.first).index,3);
assert.equal(nodes.seek(spec.evidence.second).index,4);
assert.equal(nodes.seek("5").index,5);
assert(frame(log[3].state).reading.startsWith("Δd = 0.8 cm · a = 0.8 m/s²"));
assert(frame(log[4].state).reading.startsWith("Δd = 2 cm · a = 2 m/s²"));
assert(frame(log[5].state).won);
console.log("Ticker tape:",attempts,"cut and registration settings, two edge choices, 870 feed/gate combinations, four prior records");
