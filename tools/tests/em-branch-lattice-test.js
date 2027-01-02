// node tools/tests/em-branch-lattice-test.js [--full]
// An abstract branching process. Enumerate the 8×8 sample space, compare
// the two independent survival events, then check actual student actions.
"use strict";
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const root=process.env.PL_ROOT||path.resolve(__dirname,"../.."),id="nuclear-chain-reaction";
const read=file=>fs.readFileSync(path.join(root,file),"utf8");
const full=process.argv.includes("--full"),near=(x,y)=>Math.abs(x-y)<1e-11;
const pairs=[];
for(let a=0;a<=8;a++)for(let b=0;b<=8;b++){
  const counts=[0,0,0];
  for(let x=1;x<=8;x++)for(let y=1;y<=8;y++)counts[Number(x<=a)+Number(y<=b)]++;
  const mean=(counts[1]+2*counts[2])/64;
  // Probability of a surviving descendant via A or B, by inclusion/exclusion.
  pairs.push({a,b,counts,mean,reach:t=>a*t/8+b*t/8-a*b*t*t/64});
}
function expect(s,count=3){
  const means=[4];
  let alive=1,sum=0;
  for(let j=0;j<count;j++){
    const n=means[j]*pairs[9*s[j]+s[j+3]].mean;
    means.push(n);sum+=n;
    const k=count-1-j;
    alive=pairs[9*s[k]+s[k+3]].reach(alive);
  }
  // Four independent initial events. Expand, rather than subtracting
  // nearly equal quantities, to detect tiny nonzero survival probabilities.
  alive=alive*(4+alive*(-6+alive*(4-alive)));
  return {means,sum,alive,won:count===3&&means[3]===3&&sum<=15&&alive>=.93};
}
function exhaustive(lab){
  let openings=0,solutions=0,equal=0,threshold=0;
  for(const g of pairs)for(const h of pairs){
    const s=[g.a,h.a,4,g.b,h.b,4],live=lab.grid(s,false);
    const ok=g.mean===.5&&g.mean*h.mean===1;
    assert.equal(lab.stages[0].test(s),ok);
    assert(!live.won);
    if(ok)openings++;
  }
  assert.equal(openings,5);
  for(const g of pairs)for(const h of pairs)for(const k of pairs){
    const s=[g.a,h.a,k.a,g.b,h.b,k.b];
    const live=lab.grid(s,true),expected=expect(s);
    if(!near(expected.alive,live.alive)||expected.sum!==live.sum||
       expected.means.some((v,i)=>v!==live.means[i]))assert.fail("branch mismatch "+s);
    const pct=parseFloat(live.rate.replace("≈",""));
    assert(Number.isFinite(pct)&&Math.abs(pct-expected.alive*100)<=.0050001);
    assert.equal(pct>=93,expected.alive>=.93);
    if(Math.abs(expected.alive-.93)<.00005){
      // Exact integer cross multiplication against 93/100.
      let a=0n,d=1n;
      for(const p of [k,h,g]){
        a=(BigInt(8-p.a)*d+BigInt(p.a)*a)*(BigInt(8-p.b)*d+BigInt(p.b)*a);
        d*=64n*d;
      }
      assert.equal(pct>=93,100n*a**4n<=7n*d**4n);
      threshold++;
    }
    assert.equal(live.won,expected.won);
    if(live.won){solutions++;if(g.a===g.b&&h.a===h.b&&k.a===k.b)equal++;}
  }
  assert.equal(solutions,2021);assert.equal(equal,1);assert(threshold);
  console.log("6561 openings,",openings,"accepted. 531441 final grids,",solutions,"solutions,",equal,"symmetric solution,",threshold,"rounding checks");
}
for(const prefix of ["","ja/"]){
  const w={},load=name=>Function("window",read(prefix+"js/missions/"+name+".js"))(w);
  for(const file of ["engine","catalog","scene","studio","spatial","mech-studio","wave-studio"])load(file);
  const {studio:S,spatial:B,art:{tools:T}}=w.ProbeLab;
  let draw;for(const k of ["C","R","W"])T[k]=(...a)=>draw?.[k].push(a);
  for(const file of ["em-studio","em-solids","instruments"])load(file);
  const lab=S.labs.get(id),show=s=>S.frame(lab,s),initial=show(lab.initial);
  const demo=S.history(lab,lab.example),next=["@next"];
  const tile=(j,a,b,final=false)=>["tile"+j,final?82+136*j+13*a:86+198*j+17*a,final?160-13*b:174-17*b];
  const run=(v,...cmds)=>{
    for(const cmd of cmds){
      const out=S.act(v,cmd);assert(out,"unavailable "+cmd);
      v=show(out);assert(!v.archive);
    }
    return v;
  };
  assert.equal(demo.length,6);
  assert(!demo.some(t=>t.earlier||show(t.state).archive));
  const paired=[lab.evidence.first,lab.evidence.second].map(t=>{
    const p=S.timeline(lab).seek(t);assert(!p.changed);
    return show(demo[p.index].state);
  });
  assert(paired[0].reading.includes("4 → 3 → 3.75"));
  assert(paired[1].reading.includes("4 → 2 → 2.5"));
  assert.deepEqual(paired.map(v=>v.state.base[1]),[5,5]);
  assert(!initial.met);assert.equal(S.act(initial,next),null);
  assert.deepEqual(lab.stages.map(t=>t.example.length),[2,2]);
  assert.equal(B.build(id,{...initial,atlas:true}).parts.length,4);
  let poses=0,jumps=0;
  function check(v,visual=false){
    const s=v.state.base,count=v.state.prior.length?3:2,result=expect(s,count);
    assert.equal(v.won,result.won);
    assert.equal(v.met,count===2&&result.means[1]===2&&result.means[2]===4);
    assert(v.reading.includes(result.means.join(" → ")));
    const pct=+v.reading.match(/([\d.]+)%$/)[1];
    assert(Math.abs(pct-100*result.alive)<.0050001);
    if(count===3)assert.equal(pct>=93,result.alive>=.93);
    if(!visual)return;
    draw={C:[],R:[],W:[]};show(v.state);
    const data=draw;draw=null;
    const k=lab.grid(s,count===3),p=k.pitch;
    const {forms,parts}=B.build(id,v);
    const qty=forms.filter(t=>t.kind==="hoop"&&t.mat==="sun").map(t=>(204-t.at[1])/4.8);
    assert.equal(qty.length,count+1);
    qty.forEach((x,i)=>assert(near(x,result.means[i])));
    let dots=0;
    for(const {j,counts,a,b,left,x,y} of k.plates){
      const pair=pairs[9*a+b];
      assert.deepEqual(counts,pair.counts);
      const c=v.controls.get("tile"+j),g=parts.find(t=>t.key===c.key);
      assert.deepEqual([c.x,c.y],[x,y]);assert.deepEqual(g.at.slice(0,2),[x,y]);
      assert.equal(c.value,"A "+a+"/8 · B "+b+"/8");assert(c.value.length<=15);
      assert(g.label.includes("A"+a)&&g.label.includes("B"+b));
      const cells=data.R.filter(t=>t[2]===p-2&&t[0]>=left&&t[0]<left+8*p);
      assert.equal(cells.length,64);
      for(const [n,colour] of [T.steel,T.blue,T.mint].entries())
        assert.equal(cells.filter(t=>t[4]===colour).length,counts[n]);
      dots+=pair.counts[1]+2*pair.counts[2];
      const solid=forms.filter(t=>t.kind==="box"&&t.mat==="rubber"&&near(t.w,p*.23)&&t.at[0]>=left&&t.at[0]<left+p*8);
      const plane=data.C.filter(t=>t[0]>=left&&t[0]<left+p*8);
      assert.equal(solid.length,plane.length);
      solid.forEach((t,i)=>assert(near(t.at[0],plane[i][0])&&near(t.at[1],plane[i][1])));
      assert.equal(g.kind,"pad");
    }
    assert.equal(data.C.length,dots);
    if(count===3){
      const bar=forms.find(t=>t.kind==="box"&&t.at[0]===51&&t.w===12);
      if(!result.alive)assert(!bar);
      else{assert(near(bar.h/100,result.alive));assert.equal(bar.mat==="glow",result.alive>=.93);}
    }
    poses++;
  }
  for(const t of demo)check(show(t.state),true);
  const references=[];
  for(let x=0;x<=4;x++){
    const first=tile(0,x,4-x),second=tile(1,8,8);
    for(const [k,l] of [[first,second],[second,first]]){
      const v=run(initial,k);check(v);
      assert.equal(S.act(v,next),null);
      const m=run(v,l);assert(m.met);check(m);
    }
    const m=run(initial,first,second);
    references.push(m);
    const start=run(m,next);assert(!start.won);check(start);
    assert.deepEqual(m.state.base,start.state.base);
    for(let j=0;j<3;j++){
      for(const {a,b} of pairs){
        const v=run(start,tile(j,a,b,true));
        assert(!v.won,"one drag cleared the challenge");check(v);
      }
      for(let target=0;target<3;target++)if(target!==j){
        const v=run(start,["tile"+j,134+136*target,108]);
        assert(!v.won);check(v);
        const back=run(v,["tile"+target,134+136*j,108]);
        assert.deepEqual(back.state,start.state);
        jumps++;
      }
    }
    const proof=[first,second,next,tile(1,6,6,true),["tile0",406,108]];
    const win=run(initial,...proof);assert(win.won);check(win,true);
    assert.deepEqual(S.load(lab,JSON.stringify({proof})).proof,proof);
    assert.deepEqual(win.state.base,[6,4,x,6,4,4-x]);
    assert.deepEqual(win.state.prior[0],m.state.base);
  }
  // Equal total coverage, different overlap. The first mean is two in
  // every case, but one parent leaves nothing with probability 32–36/64.
  assert.deepEqual(references.map(v=>lab.grid(v.state.base,false).plates[0].counts[0]),[32,35,36,35,32]);
  assert.deepEqual(references.map(v=>lab.grid(v.state.base,false).rate),["93.75%","91.06%","89.99%","91.06%","93.75%"]);
  // Conversely, equal areas of the nonempty region need not give the
  // same expectation. Equal overlap alone does not determine it either.
  const calc=(a,b)=>lab.grid(run(initial,tile(0,a,b)).state.base,false).plates[0];
  const [u,v,r]=[calc(4,5),calc(2,6),calc(3,4)];
  assert.equal(u.counts[0],v.counts[0]);assert.notEqual(u.mean,v.mean);
  assert.equal(v.counts[2],r.counts[2]);assert.notEqual(v.mean,r.mean);
  for(const {a,b} of pairs)check(run(initial,tile(0,a,b)),true);
  const brush=run(initial,["twin",154,140,352,38]);
  assert.deepEqual(brush.state.base,references[2].state.base);
  const start=run(brush,next);
  const critical=run(start,tile(0,0,6,true),tile(1,4,4,true),tile(2,2,6,true));
  check(critical,true);
  assert(critical.reading.endsWith("92.998%")&&!critical.won);
  for(const [i,j,k]of [[0,0,0],[8,8,8],[4,4,4],[6,4,2],[2,6,4],[8,7,6]]){
    const v=run(start,["twin",134,160-13*i,270,160-13*j,406,160-13*k]);
    assert.deepEqual(v.state.base,[i,j,k,i,j,k]);check(v,true);
  }
  // A physical drag survives a tilted 280 px viewport. The projection
  // is used to invert the input, never to set any saved state.
  for(const v of [initial,start]){
    const final=v===start;
    for(const g of B.build(id,v).parts.filter(p=>p.key?.startsWith("tile"))){
      const j=+g.key.slice(-1),project=([x,y,z])=>{
        const w=1+(x-240)*.0007;
        return [.5+(x-240-.13*z)/(620*w),.5+(y-120-.1*z)/(430*w),0,w];
      };
      const guide=B.guide(g,project,280,244);assert(guide.pad);
      for(const {a,b} of pairs){
        const [,x,y]=tile(j,a,b,final),[u,t]=project([x,y,g.at[2]]);
        const drag=guide.read((280*u-guide.start.x)*guide.gain,(244*t-guide.start.y)*guide.gain);
        assert.deepEqual(drag.value,[x,y]);
      }
    }
  }
  for(const a of [["gate0",164,152],["gate1",286,56],["sweep",164,152,286,56]])assert.equal(S.act(initial,a),null);
  assert.equal(S.act(start,["card0",408,152]),null);
  assert.equal(S.act(start,["sweep",164,88,286,120,408,152]),null);
  for(const tag of ["","-0353","-1457","-1653","-brush"]){
    const proof=tag==="-brush"?[["sweep",164,152,286,56],next,["sweep",164,88,286,120,408,152]]:
      JSON.parse(read("tools/tests/fixtures/studio-20261230"+tag+".json"))[id];
    const book=S.load(lab,JSON.stringify({proof,actions:proof.slice(0,-1)}));
    assert.deepEqual(book.proof,proof);assert.equal(book.steps.length,proof.length);
    assert.equal(show(book.steps.at(-1).state).archive?.book?.revision,"1753");
    const earlier=S.history(lab,proof);
    assert(show(earlier.at(-1).state).won);
    assert.equal(S.act(show(earlier[1].state),tile(1,8,8)),null);
    const partial=proof.slice(0,-1);
    assert.equal(S.load(lab,JSON.stringify({proof:partial})).proof,null);
  }
  if(full&&!prefix)exhaustive(lab);
  console.log(prefix||"zh/",id,poses,"board comparisons,",jumps,"reversible transfers, 5 starts and proofs, 405 grip checks");
}
