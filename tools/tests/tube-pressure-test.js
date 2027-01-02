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
for(const primitive of ["P","W","L","A","C"]){
  const draw=art.tools[primitive];
  art.tools[primitive]=(...a)=>{
    if(ink)ink.push([primitive,...a]);
    return draw(...a);
  };
}
["mech-studio","wave-studio","em-studio","wave-solids","instruments","part-notes"].forEach(load);
const id="resonance-tube",spec=S.labs.get(id),init=S.frame(spec,spec.initial);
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
const cap=["cap"],fork=["forkTap"],gate=["gate"],strike=["strike"];
const at=j=>["sensor",40+j*30,184],socket=(a,b)=>["socket",40+30*b,a===2?20:151];
const bridge=p=>["bridge",405-38*p,p?201:218];
const tokens=["chapter-1","chapter-1-step-1","chapter-1-step-2","chapter-1-end","chapter-2","chapter-2-step-1","chapter-2-step-2","chapter-2-step-3","chapter-2-step-4","chapter-2-end"];
const live=S.history(spec,spec.example),timeline=S.timeline(spec);
assert.equal(live.length,10);assert.equal(spec.stages.length,2);
for(const [i,t] of tokens.entries()){
  assert.equal(timeline.token(i),t);
  assert.equal(timeline.seek(t).index,i);
  const v=S.frame(spec,live[i].state);
  assert.equal(v.met,i===3);assert.equal(v.won,i===9);
  assert(!v.archive&&!live[i].earlier);
  if(i<9)assert(v.controls.get(spec.example[i][0])?.apply);
}
assert.equal(spec.evidence.first,tokens[7]);assert.equal(spec.evidence.second,tokens[8]);
for(const i of [7,8]){
  const v=S.frame(spec,live[i].state);
  assert(v.reading.startsWith((i===7?"340 Hz · 共鳴":"510 Hz · "+read("失諧","共鳴なし"))+" · A 8.3 / B 41.7 cm"));
  assert(v.reading.includes("340 Hz +0.5 / +0.5 → +1"));
  assert(!v.reading.includes("510 Hz +0.71"));
}
const atlas=B.build(id,{...init,atlas:true});
same(atlas.parts.map(p=>p.label),S.partNames.get(id));
assert.equal(atlas.parts.length,3);
// Compute standing waves from the path of a travelling wave and its
// pressure-release reflection. Determine resonance by testing the far
// boundary condition instead of branching on the harmonic number.
const point=(frequency,t)=>{
  const waveNumber=2*Math.PI*frequency/340;
  const x=.5*t;
  const signed=(z)=>Math.cos(waveNumber*z);
  const dx=1e-6;
  return {xi:signed(x),p:-(signed(x+dx)-signed(x-dx))/(2*dx*waveNumber)};
};
const tuned=(frequency,closed)=>Math.abs(point(frequency,1)[closed?"xi":"p"])<1e-7;
const sign=v=>Math.abs(v)<1e-7?"0":(v>0?"+":"−")+(+Math.abs(v).toFixed(2));
let profiles=0,arrows=0,meters=0,history=0,contacts=0,nearby=0,animated=0;
function inspect(v){
  const [closed,n,m,i,hit,j,mode,wire]=v.state.base,hz=170*n;
  const ok=tuned(hz,closed),shown=hit&&ok;
  const flat=diagram(v),model=B.build(id,v),{forms}=model;
  const inPlane=flat.filter(q=>q[0]==="P"&&q[2]===art.tools.gold&&q[1].length>50);
  const solid=forms.filter(q=>q.kind==="path"&&q.mat==="sun");
  assert.equal(inPlane.length,shown?1:0);assert.equal(solid.length,shown?1:0);
  const row=flat.filter(q=>q[0]==="A"&&q[5]===art.tools.mint&&q[2]===56);
  const pairs=forms.filter(q=>q.kind==="rod"&&q.mat==="glow"&&q.a[1]===63&&q.b[1]===63);
  if(!ok)assert(!row.length&&!pairs.length);
  if(ok){
    for(let slot=0;slot<=12;slot++){
      const {xi,p}=point(hz,slot/12);
      near(xi*xi+p*p,1);
      const arrow=row.find(([,x1,,x2])=>Math.abs((x1+x2)/2-(40+30*slot))<1e-6);
      if(Math.abs(xi)<1e-7){
        assert(!arrow);
        near(Math.abs(p),1);
      }else{
        near((arrow[3]-arrow[1])/21,xi);
        const tail=55+27.5*slot-9*xi;
        const shaft=pairs.find(q=>Math.abs(q.a[0]-tail)<1e-6);
        const head=pairs.find(q=>q.end===0&&Math.abs(q.a[0]-shaft.b[0])<1e-6);
        near((head.b[0]-shaft.a[0])/18,xi);arrows+=2;
      }
    }
  }
  if(shown){
    for(const [pts,x0,len,y0,scale]of [[inPlane[0][1],40,360,101,22],[solid[0].points,55,330,107,20]]){
      assert(pts.length>=97);
      for(const [q,[x,y]]of pts.entries()){
        const t=q/(pts.length-1);
        near((x-x0)/len,t);near((y0-y)/scale,point(hz,t).p);profiles++;
      }
    }
  }
  if(mode===2){
    const txt=(x,y)=>flat.find(q=>q[0]==="W"&&q[1]===x&&q[2]===y)[3];
    for(const [freq,bit,y,z]of [[340,1,186,186],[510,2,220,216]]){
      const a=point(freq,i/12).p,b=point(freq,j/12).p;
      const out=wire?a+wire*b:0;
      const shown=!!(m&bit);
      const head=[...forms].filter(q=>q.kind==="rod"&&q.r===3.5&&q.a[1]===z&&q.b[2]===67.5);
      assert.equal(head.length,shown?(wire?3:2):0);
      for(const [x,s,expected,key]of [[105,128,a,"A"],[200,215,b,"B"],[294,302,out,"="]]){
        const recorded=shown&&(key!=="="||wire!==0);
        assert.equal(txt(s,y),key+" "+(recorded?sign(expected):"—"));
        if(recorded){
          const reading=x+(x===294?19:38)*expected;
          assert(head.some(h=>Math.abs(h.a[0]-reading)<1e-6),reading);
        }
        meters++;
      }
      if(shown)assert(v.reading.includes(freq+" Hz "+sign(a)+" / "+sign(b)+" → "+(wire?sign(out):"—")));
    }
  }
  return model;
}
for(const sealed of [false,true])for(let i=0;i<=12;i++){
  const parked=go(sealed?go(init,cap):init,at(i)),v=go(parked,strike);
  assert(parked.reading.endsWith("—"));assert(!parked.met);inspect(parked);
  const p=Math.abs(point(170,i/12).p);
  assert.equal(v.met,sealed&&Math.abs(p-1)<1e-7);
  assert.equal(v.reading.split(" = ").pop(),sealed?String(+p.toFixed(2)):"—");
  inspect(v);
}
const board=go(init,cap,at(12),strike,["@next"]);
const liveKeys=["socket","bridge","forkTap","gate"];
same([...board.controls.keys()],liveKeys);
assert(!board.won&&board.state.base[2]===0);
for(const action of [["socket",100,20],["socket",340,151],["socket",55,82],["socket",479,150],["socket",40,20],["bridge",100,170],["bridge",0,0]]){
  assert(S.same(board.state,go(board,action).state),String(action));
}
const targets=[];
for(const a of [2,10])for(let b=1;b<=11;b++)if(a!==b)targets.push([a,b]);
assert.equal(targets.length,20);
const setups=[];
for(const [A,Bslot] of targets){
  const insert=socket(A,Bslot),dry=go(board,insert);
  same(dry.state.base,[1,2,0,A,0,Bslot,2,0]);inspect(dry);
  for(const dx of [-14,-6,0,6,14])for(const dy of [-16,-5,0,5,16]){
    same(go(board,["socket",insert[1]+dx,insert[2]+dy]).state.base,dry.state.base);
    nearby++;
  }
  const a=point(340,A/12).p,b=point(340,Bslot/12).p;
  const c=point(510,A/12).p,d=point(510,Bslot/12).p;
  for(const phase of [-1,0,1]){
    const at=go(dry,bridge(phase));
    const low=go(at,gate),high=go(at,fork);
    const detuned=go(low,fork);
    const both=go(detuned,gate),inverse=go(high,fork,gate);
    for(const [v,bits]of [[low,1],[high,2],[detuned,1],[both,3],[inverse,3]]){
      inspect(v);assert.equal(v.state.base[2],bits);
      const solution=Math.abs(a-b)<1e-7&&a+phase*b>a+1e-7&&
        Math.abs(c)>1e-7&&Math.abs(d)>1e-7&&Math.abs(c+phase*d)<1e-7;
      assert.equal(v.won,solution&&bits===3);
    }
    if(both.won)setups.push([A,Bslot,phase]);
    if(phase<0&&A+Bslot===12){
      assert(low.hint.includes("340 Hz"));assert(high.hint.includes("510 Hz"));
      assert(both.hint.includes("340 Hz")&&both.hint.includes("510 Hz"));
      assert(both.reading.includes("1.41")&&both.reading.includes("→ 0"));
      const correct=go(both,bridge(1));
      assert.equal(correct.state.base[2],3);assert(correct.won);
      same(correct.state.base.slice(0,7),both.state.base.slice(0,7));
    }
    if(phase&&Bslot===8){
      assert(!both.won&&high.hint.includes("510 Hz"));
      assert(high.reading.includes(" / 0 →"));
    }
    for(const [i,j] of targets){
      const next=go(both,socket(i,j)),stored=i===A&&j===Bslot;
      assert.equal(next.state.base[2],stored?3:2);
      assert.equal(next.won,stored&&both.won);animated++;
    }
  }
}
// The two insertions are mirror images. Reversing the leads cannot
// erase the raw measurements or turn a pressure node into cancellation.
same(setups,[[2,10,1],[10,2,1]]);
const project=([x,y,z])=>{
 const w=1050+.18*x-.13*y-z;
 return [.5+(x-240)*2.1/w,.5+(y-120)*2.5/w,0,w];
};
for(const [a,b] of targets){
  const v=go(board,socket(a,b));
  const model=B.build(id,v),pad=model.parts.find(p=>p.key==="socket");
  const g=B.guide(pad,project,288,268);
  for(const [i,j]of targets){
    const [x,y]=project([55+27.5*j,i===2?18:149,75]);
    same(g.read((288*x-g.start.x)*g.gain,(268*y-g.start.y)*g.gain).value,socket(i,j).slice(1));
    contacts++;
  }
  for(const mode of [1,0,-1]){
    const lever=B.build(id,go(v,bridge(mode))).parts.find(p=>p.key==="bridge");
    const t=B.guide(lever,project,288,268);
    for(const [idx,[x,y]]of t.track.entries()){
      same(t.read(x-t.start.x,y-t.start.y).value,bridge(1-idx).slice(1));contacts++;
    }
  }
}
assert.equal(spec.recentEdition.revision,"1753");assert.equal(spec.previousEdition.revision,"1653");
const intro=[cap,at(12),strike,["@next"]];
const former=[...intro,["pick0",100,158],["pick1",340,22],["mouth"],["fork"],["mouth"]];
const original=[...intro,cap,at(6),strike,["pitch"],cap,at(4),strike];
for(const [version,tape]of [["1653",original],["1753",former],[null,spec.example]]){
 for(let i=0;i<=tape.length;i++){
   const actions=tape.slice(0,i),saved=S.load(spec,JSON.stringify({actions,proof:actions}));
   assert.equal(saved.steps.length,i+1);assert.equal(!!saved.proof,i===tape.length);
   if(version&&i>4)assert.equal(S.frame(spec,saved.steps.at(-1).state).archive.book.revision,version);
   if(version&&i===tape.length)assert.equal(saved.steps.at(-1).earlier.revision,version);
   history++;
 }
}
for(const a of [["sensor",200,184],cap,strike,["pitch"],["mouth"],["fork"],["pick0",70,158],["pick1",370,22]]){
 assert(!S.act(board,a));
 assert.equal(S.history(spec,[...intro,a]).length,6);
}
console.log(ja?"ja":"zh",profiles,"pressure samples",arrows,"displacement arrows",meters,"meter readings",nearby,"tap offsets",contacts,"drag mappings",animated,"probe moves",history,"prefixes");

