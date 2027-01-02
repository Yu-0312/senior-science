// node tools/tests/em-thermal-memory-test.js
// A bath is sampled on entry only. The temperature tape must display the
// relay as it actually was at each sample, even for one continuous stroke.
"use strict";
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const root=process.env.PL_ROOT||path.resolve(__dirname,"../.."),id="resistance-vs-temperature";
const read=f=>fs.readFileSync(path.join(root,f),"utf8");
const x=j=>89+j*151,current=j=>50/(9+j),near=(x,y)=>Math.abs(x-y)<1e-7;
const bath=j=>[x(j),160],lift=j=>[x(j),87];
function check(prefix){
 const page={},load=f=>Function("window",read(prefix+"js/missions/"+f+".js"))(page);
 for(const f of ["engine","catalog","scene","studio","spatial","mech-studio","wave-studio"])load(f);
 const {studio:S,spatial:B,art:{tools:T}}=page.ProbeLab;
 let g;
 for(const name of ["A","C","W","L"])T[name]=(...args)=>g?.[name].push(args);
 for(const f of ["em-studio","em-solids","instruments"])load(f);
 const spec=S.labs.get(id),frame=s=>S.frame(spec,s),begin=frame(spec.initial);
 const step=(v,a)=>{const s=S.act(v,a);assert(s,String(a));return frame(s)};
 const tally=new Set();
 let paths=0;
 function inspect(v,visits){
  let running=false,hasRun=false;
  const samples=visits.map(j=>{
    const i=current(j);
    if(i>=5.3)running=true;
    if(i<=4.7)running=false;
    if(j===1&&running)hasRun=true;
    return {j,i,on:running,state:running?"ON":"OFF"};
  }).slice(-3);
  const last=samples.at(-1),prev=samples.at(-2),expected=last.j===1&&last.on;
  const texts=samples.map(p=>25*p.j+"°C "+Number(p.i.toFixed(2))+" mA "+p.state);
  const ref=!texts.includes("25°C 5 mA OFF");
  assert.equal(v.reading,(ref?(prefix?"開始時 ":"起點 ")+"25°C 5 mA OFF · ":"")+texts.join(" → ")+" · ON ≥ 5.3 · OFF ≤ 4.7 mA");
  if(v.met){assert(v.reading.includes("25°C 5 mA ON"));assert(v.reading.includes("25°C 5 mA OFF"));}
  assert.equal(v.met,expected);assert.equal(v.controls.has("@next"),expected);
  assert.deepEqual(v.state.base.slice(0,5),[0,last.j,+last.on,+hasRun,25]);
  assert(!v.won);
  const stamp=texts.join("/");if(tally.has(stamp))return;tally.add(stamp);
  g={A:[],W:[],C:[],L:[]};frame(v.state);
  const {forms}=B.build(id,v);
  const has=(tag,fn)=>forms.some(o=>o.kind===tag&&fn(o));
  for(const cut of [4.7,5.3]){
   assert(g.L.some(([x1,y,x2])=>x1===111&&x2===341&&near(y,33-38*(cut-5))));
   assert(has("box",t=>t.at[0]===157&&near(t.at[1],49-39*(cut-5))&&t.w===111));
  }
  assert.equal(forms.filter(t=>t.kind==="ball"&&t.at[2]===-29).length,samples.length);
  for(const [n,{j,i,on,state}]of samples.entries()){
    const col=150+76*n,z=111+46*n;
    assert(g.W.some(([a,b,s])=>a===col&&b===69&&s===Number(i.toFixed(2))+" mA"));
    assert(g.W.some(([a,b,s])=>a===col&&b===91&&s===25*j+"°C "+state));
    assert(g.C.some(([a,b,,c])=>a===col&&near(b,33-38*(i-5))&&c===(on?T.mint:T.gold)));
    assert(has("ball",q=>q.at[0]===z&&near(q.at[1],49-39*(i-5))&&q.mat===(on?"glow":"sun")));
    assert(has(on?"box":"hoop",q=>q.at[0]===z&&q.at[1]===78));
  }
  const same=samples.length===3&&samples[0].j===last.j;
  assert.equal(g.L.some(([a,b,c,d,,w,dash])=>a===150&&c===302&&near(b,d)&&dash),same&&!ref);
  assert.equal(g.L.some(([a,b,c,d,,w,dash])=>a===111&&c===341&&near(b,33)&&near(d,33)&&dash),ref);
  assert.equal(has("hoop",q=>q.at[0]===100&&near(q.at[1],49)),ref);
  for(const d of [-1,1]){
   const seen=last.j===1&&prev?.j===d+1;
   assert.equal(g.W.some(([a,b,s])=>a===240+d*75&&b===184&&s===last.state),seen);
   assert.equal(has("rod",o=>o.end===0&&o.b[0]===240+10*d&&o.b[1]===204),seen);
   assert.equal(has(last.on?"box":"hoop",o=>o.at[0]===240+75*d&&o.at[1]===204&&o.at[2]===74),seen);
  }
  g=null;
 }
 // Every order up to five bath changes. Passing over the middle bath is
 // deliberately different from dipping into it on the way across.
 function walk(v,visits,points,depth){
   paths++;
   inspect(v,visits);
   if(points.length){
     const single=step(begin,["dip",...points]);assert.deepEqual(single.state,v.state);
     assert.equal(single.reading,v.reading);
   }
   if(!depth)return;
   const from=visits.at(-1);
   for(const to of [0,1,2])if(from!==to){
     const crosses=Math.abs(from-to)===2;
     for(const raised of crosses?[false,true]:[false]){
       const segment=raised?[...lift(from),...lift(to),...bath(to)]:bath(to);
       const route=crosses&&!raised?[...visits,1,to]:[...visits,to];
       walk(step(v,["dip",...segment]),route,points.concat(segment),depth-1);
     }
   }
 }
 walk(begin,[1],[],5);
 assert.equal(step(begin,["dip",...lift(0),...lift(2)]).reading,begin.reading);
 const model=B.build(id,begin),handle=model.parts.find(p=>p.key==="dip");
 assert.equal(handle.kind,"pad");
 const guide=B.guide(handle,p=>[p[0]/480,p[1]/240,0,1],288,144);
 for(const p of [bath(0),bath(1),bath(2),lift(0),lift(2)]){
   const result=guide.read((p[0]-240)*.6*guide.gain,(p[1]-160)*.6*guide.gain);
   assert.deepEqual(result.value,p);
 }
 const demo=S.history(spec,spec.example);
 assert.equal(demo.length,7);assert(frame(demo.at(-1).state).won);
 assert.equal(spec.stages[0].example.length,1);
 const first=spec.evidence,seek=t=>frame(demo[S.timeline(spec).seek(t).index].state);
 inspect(seek(first.first),[1]);inspect(seek(first.second),[1,0,1]);
 const final=frame(demo[2].state);
 assert.equal(B.build(id,final).parts.find(p=>p.key==="bathPath").kind,"slide");
 assert(!B.build(id,final).parts.some(p=>p.key==="dip"));
 const move=(name,n)=>[name,Math.round(130+5.5*(n-19)),name==="pullIn"?23:80];
 const setup=step(step(step(final,["plug"]),move("pullIn",55)),move("dropOut",28));
 const warm=step(setup,["bathPath",...bath(2)]);
 assert(!warm.state.base[2]);assert(warm.reading.startsWith("I = 5.496 mA"));
 // Probe A at 5 V: I = 50/(9+j) mA, so 4.545 / 5 / 5.556 mA at 50 / 25 / 0 C.
 // ON at 4.8 mA lies between hot and room, OFF at 5.2 mA between room and cold.
 // Both returns show the same 5 mA, but one run of the fan is ON and the other OFF.
 // One stroke that sweeps hot, room, cold, room is a single path; it proves only one return.
 const good=step(step(final,move("pullIn",48)),move("dropOut",52));
 const hotReturn=["bathPath",...bath(2),...bath(1)],coldReturn=["bathPath",...bath(0),...bath(1)];
 const sweepAll=[...bath(2),...bath(1),...bath(0),...bath(1)];
 const combined=step(good,["bathPath",...sweepAll]);
 // The retired path name replays an old recording with its old rule, but is never live input.
 assert.equal(S.act(good,["dip",...sweepAll]),null);
 const old=S.history(spec,[...spec.example.slice(0,4),["dip",...sweepAll]]);
 assert(frame(old.at(-1).state).won);
 assert(!combined.won);assert(combined.reading.includes("ON ✓")!==combined.reading.includes("OFF ✓"));
 assert(step(step(good,hotReturn),coldReturn).won);
 assert(step(step(good,coldReturn),hotReturn).won);
 assert(!step(step(good,hotReturn),hotReturn).won);
 // Changing a contact clears the earlier return, and the one-return stroke cannot be reused.
 assert(!step(step(step(good,hotReturn),move("dropOut",53)),coldReturn).won);
 for(const tag of ["","-0353","-1457","-1653"]){
   const proof=JSON.parse(read("tools/tests/fixtures/studio-20261230"+tag+".json"))[id];
   const saved=S.load(spec,JSON.stringify({actions:proof.slice(0,1),proof}));
   // Older proofs used one stroke for both returns. They still replay, but
   // a single path no longer counts as the completed proof.
   // Every earlier proof, including those that swept both baths in one
   // stroke, still replays and still wins through the retired "dip" path.
   const replay=S.history(spec,proof);
   assert.equal(replay.length,proof.length+1);
   assert(frame(replay.at(-1).state).won);
   assert.deepEqual(saved.proof,proof);   inspect(frame(saved.steps.at(-1).state),[1,0,1]);
 }
 console.log(prefix||"zh",paths,"bath paths,",tally.size,"distinct recorder states, relay boundary and four previous proofs");
}
check("");check("ja/");
