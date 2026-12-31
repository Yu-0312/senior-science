// Independent models for the second examination of five EM diagrams.
// node tools/tests/inquiry-em-revisions-test.js [optional site root]
"use strict";
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const files=path.resolve(process.argv[2]||process.env.PL_ROOT||path.join(__dirname,"../.."),"js/missions"),w={};
for(const f of ["engine","catalog","scene","em","inquiry","inquiry-em-kit","inquiry-em-1","inquiry-em-2","inquiry-em-3"]){
  new Function("window",fs.readFileSync(path.join(files,f+".js"),"utf8"))(w);
}
const K=w.ProbeLab,B=K.inquiry;
const near=(a,b,e)=>Math.abs(a-b)<=e+1e-8;
const sequence=n=>Array.from({length:n},(_,i)=>i);
const stats={cases:0,pairs:0,eligible:0,unique:0,settings:0,valid:0,targets:0,old:0};
const ids=["iv-measurement","voltage-divider","induction","em-spectrum","millikan"];
const expectedTotals=[20,120,360,9,152];
function first(p,a=[],index=0){
  if(index===p.axes.length)return p.judge(a).ok?a:null;
  for(let i=0;i<=p.axes[index].last;i++){
    const result=first(p,a.concat(i),index+1);
    if(result)return result;
  }
}
function independent(id,v,rows,c){
  const [[a,b],[d,e]]=rows.map(q=>[q.x,q.z]);
  if(id==="iv-measurement"){
    // Two ideal cells in the original 100 ohm circuit. The reading is in mA.
    const meter=volts=>1000*volts/100+4;
    return (i,j)=>2*i-120===meter(a+d)&&2*j-120===meter(a-d);
  }
  if(id==="voltage-divider"){
    // Solve the loaded network with 1 V applied, using the physical sample
    // known only to this test. The board itself may not see its identity.
    assert.equal(c.variant,null);
    assert(c.rows.every(q=>q.z===null));
    const sensor=K.cases.get(id).zs[v].n;
    const shunt=(r,s)=>r*s/(r+s);
    const solutions=[];
    let biggest=0;
    for(let k=0;k<4;k++)for(let n=1;n<=24;n++){
      const trim=n/2;
      const top=k===0?3+trim:k===1?shunt(3,trim):3;
      const bottom=shunt(sensor,k===3?3+trim:k===2?shunt(3,trim):3);
      const total=top+bottom;
      if(near(bottom/total,.5,.002)){
        solutions.push({k,n,total});biggest=Math.max(biggest,total);
      }
    }
    if(sensor>3)assert(solutions.some(x=>x.total<biggest));
    return (i,j)=>solutions.some(x=>x.k===i&&x.n===j+1&&near(x.total,biggest,0));
  }
  if(id==="induction"){
    // Calculate the overlap directly from the recorded changes in mWb.
    // Do not reuse the board's reconstruction from the two measured voltages.
    const start=[18,20,24][v%3],area=start*20,unit=(v>=3?-1:1)*1e-3/.25*1e4;
    const width=(area+a*unit)/20,height=(area+(a+d)*unit)/width;
    assert.equal(b,e);
    return (i,j)=>near(start+i-10,width,.5)&&near(4+j,height,.5);
  }
  if(id==="em-spectrum"){
    const wavelengths=rows.map(q=>q.ys[0]).sort((p,q)=>q-p);
    const width=({210:205,10:6.7,3:1.9})[wavelengths[0]];
    const modes=wavelengths.map(lambda=>{
      let n=1;while((n+1)*lambda<2*width)n++;
      return n;
    });
    assert.equal(modes[0],1);assert([2,4,6].includes(modes[1]));
    const score=(i,j)=>{
      const angle=(j-30)*Math.PI/60;
      const [long,short]=modes.map(n=>{
        const fixed=Math.sin(Math.PI*n/8),sliding=Math.sin(Math.PI*n*(i+12)/48);
        // Polar projection of the response vector, including its sign.
        const turn=Math.atan2(sliding,fixed);
        return Math.abs(Math.hypot(fixed,sliding)*Math.cos(turn-angle));
      });
      if(v===0)return long<=.050000001?short:-1;
      if(v===1)return short<=.050000001?long:-1;
      return near(long,short,.05)?Math.min(short,long):-1;
    };
    let best=0;
    for(let i=0;i<=35;i++)for(let j=0;j<=60;j++)best=Math.max(best,score(i,j));
    return (i,j)=>score(i,j)>=best-.030000001;
  }
  assert.equal(id,"millikan");
  assert.equal(a,d);
  const N=c.target,G=3.2e-14,charge=N*1.6e-19;
  const velocity=V=>250*(charge*V/(a/1000)-G)/G;
  const depth=-velocity(Math.min(b,e)),time=1+depth/velocity(Math.max(b,e));
  // Calculate the whole physical solution and the one derived from the
  // rounded, displayed suspension counts. A tie must accept both ticks.
  const [slow,fast]=rows.map(q=>q.ys[0]).sort((x,y)=>y-x);
  const displayed=250*(1-N/slow),clock=1+displayed/(250*(N/fast-1));
  assert(depth>0&&depth<a*500&&time>1&&time<=4.1);
  return (i,j)=>{
    const z=i*5,t=1+j*.05;
    if(near(depth,z,2.5)&&near(time,t,.025)||near(displayed,z,2.5)&&near(clock,t,.025))return true;
    // Interval arithmetic for the printed four-significant-figure values.
    function err(n){return Number("5e"+(Number(n.toExponential().split("e")[1])-4));}
    const bounds=(x,y,h,q)=>q>=x-h-1e-8&&q<=y+h+1e-8;
    const low=250-250*N/(slow-err(slow)),high=250-250*N/(slow+err(slow));
    const first=1+low/(250*N/(fast-err(fast))-250),last=1+high/(250*N/(fast+err(fast))-250);
    return bounds(low,high,2.5,z)&&bounds(first,last,.025,t);
  };
}
function pointer(p,target){
  let a=B.start(p);
  for(const g of B.grips(p,a)){
    const tip=B.grips(p,target)[g.index];
    a=B.apply(p,a,g,[tip.x+.6,tip.y-.6],[g.x+.6,g.y-.6]);
  }
  assert.deepEqual(a,target);stats.targets++;
}
function archive(m,v,rows,p,version){
  const answer=first(p);
  assert(answer);
  const raw={v,rows,cursor:rows[0],evidence:p.keys,answer,done:true,reason:"why",opened:true,earlier:B.start(p)};
  for(const tag of version===1?[undefined,1]:[2]){
    const input={...raw,...(tag?{boardVersion:tag}:{})};
    const s=B.restore(m,input);
    assert(s.done&&s.opened);assert.equal(s.boardVersion,version);
    assert.deepEqual(s.earlier,B.start(p));assert.equal(s.reason,"why");
    const reloaded=B.open(m,v,rows,s).plan;
    assert(reloaded.judge(s.answer).ok);
    const trial=B.restore(m,{...input,answer:B.start(p),tried:B.start(p),before:answer});
    assert(!trial.done);assert.deepEqual(trial.tried,B.start(p));assert.deepEqual(trial.before,answer);
    assert(!B.restore(m,{...input,evidence:[]}).done);
    assert(!B.restore(m,{...input,boardVersion:3}).done);
    if(version===1)stats.old++;
  }
}
for(const [index,id] of ids.entries()){
  const m=K.cases.get(id);
  assert(B.jobs.get(id).previous);
  let distinct=0;
  for(let v=0;v<K.variants(m);v++){
    stats.cases++;
    const seen=new Set(),all=sequence(K.count(m));
    for(const i of all){
      assert(B.example(m,v,[i]),id+" blocked first point "+i);
      for(const j of all)if(i!==j){
        stats.pairs++;
        const rows=[i,j],{plan:p,c}=B.open(m,v,rows);
        const old=B.open(m,v,rows,{boardVersion:1}).plan;
        assert.equal(!!p.need,!!old.need);
        if(p.need)continue;
        stats.eligible++;
        const signature=p.keys.join();
        if(seen.has(signature))continue;
        seen.add(signature);distinct++;stats.unique++;
        assert.equal(p.boardVersion,2);assert.equal(old.boardVersion,1);
        const [x,y]=p.axes,start=B.start(p),predict=independent(id,v,c.rows,c);
        assert.equal(p.axes.length,2);
        assert.deepEqual(B.open(m,v,rows.concat(all.filter(h=>!rows.includes(h)))).plan.keys,p.keys);
        let wins=0;
        for(let h=0;h<=x.last;h++)for(let k=0;k<=y.last;k++){
          stats.settings++;
          const actual=p.judge([h,k]),ref=predict(h,k);
          if(actual.ok!==ref)assert.fail(JSON.stringify({id,v,rows,h,k,actual,ref}));
          if(!actual.ok)continue;
          assert(h!==start[0]&&k!==start[1],id+" correct by changing a single setting");
          pointer(p,[h,k]);wins++;stats.valid++;
        }
        assert(wins&&wins<.05*(x.last+1)*(y.last+1));
        archive(m,v,rows,p,2);archive(m,v,rows,old,1);
      }
    }
    assert(B.open(m,v,B.demo(m,v,1).rows).plan.need);
    assert(!B.open(m,v,B.demo(m,v,3).rows).plan.need);
  }
  assert.equal(distinct,expectedTotals[index],id);
}
console.log("EM revised diagrams",stats);
