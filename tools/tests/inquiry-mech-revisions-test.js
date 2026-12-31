/* Recheck the five revised investigations against independently computed
   forces, energies and orbits. Run with --sweep to include every combination
   of measurements, including equivalent rope trials at different overhangs. */
"use strict";
const fs=require("node:fs"),assert=require("node:assert/strict"),path=require("node:path");
const site=path.join(__dirname,"../.."),w={PhysicsLab:{}};
const load=name=>new Function("window",fs.readFileSync(path.join(site,"js/missions",name+".js"),"utf8"))(w);
for(const file of ["engine","catalog","mech","scene","inquiry","inquiry-index","inquiry-paths","inquiry-mech-kit",
  "inquiry-mech-1","inquiry-mech-2","inquiry-mech-3"])load(file);
const K=w.ProbeLab,B=K.inquiry,full=process.argv.includes("--sweep");
const previous={
  "rope-over-edge":[[0,1],[[5],[12],[20],[30]]],
  "truss-bridge":[[5,6],[[25]]],
  "rocket-equation":[[5,6],[[44]]],
  "energy-forms":[[44,28],[[58]]],
  "loop-track":[[3,4],[[8,1]]]
};
const within=(a,b)=>Math.abs(a)<=b+1e-9;
const rules={
  "rope-over-edge":([a,b],m,v)=>(i,j)=>{
    const x=(i+1)/40,y=(j+1)/40;
    // An independent free-body check using the hanging part, not the
    // horizontal part. Its weight minus the edge tension is its net force.
    const force=(length,h)=>.1*length*h*(9.8-9.8*h);
    return within(9.8*(y-x)-m.rule[v],.01)&&within(force(a.x,x)-force(b.x,y),.1);
  },
  "truss-bridge":([a,b])=>(i,j)=>{
    const total=(28+i)/10,A=(4+j)/10,B=total-A;
    // P L / 4 is the moment at midspan. Truss heights come in 0.1 m steps.
    const required=span=>Math.ceil(10*1200*span/(4*1800));
    return 4*1800*A>=1200*a.x-1e-9&&4*1800*B>=1200*b.x-1e-9&&
      required(a.x)+required(b.x)===28+i;
  },
  "rocket-equation":([a,b])=>(i,j)=>{
    // Integrate in the original inertial frame with both mass ratios,
    // rather than subtracting the rounded trial speeds in the moving frame.
    const dry=100-b.x,reserve=j/2,coastMass=dry+reserve;
    const u=2000*Math.log(100/(100-a.x)),v=2000*Math.log(100/coastMass);
    const end=v-2000*Math.log(coastMass/dry);
    return within(v-50*i-u,25)&&within(end-u,50);
  },
  "energy-forms":([a,b])=>(i,j)=>{
    const E=a.x,left=E*(20+i)/100,right=E-left,M=10+2*j;
    assert.equal(a.x,b.x);
    const lightA=left*a.z/100,lightB=right*b.z/100;
    return within(lightA-lightB,10)&&within((left-lightA)/(4.2*M)-(right-lightB)/(4.2*(100-M)),.05);
  },
  "loop-track":([a,b])=>(i,j)=>{
    const H=.35+.025*i,R=.075+.025*j;
    if(H>=a.x-1e-9)return false;
    const normal=r=>.5*(2*9.8*(r.x-H)/R-9.8);
    return normal(a)>=-1e-9&&normal(a)<=.25+1e-9&&within(normal(b)-4.9,.25);
  }
};
function replay(m,v,rows,answer,version,tagged){
  const {plan}=B.open(m,v,rows,{boardVersion:version}),start=B.start(plan);
  assert(!plan.need);assert.equal(plan.boardVersion,version);
  assert(plan.judge(answer).ok,m.id+" invalid example");
  const raw={v,rows,evidence:plan.keys,answer,done:true,opened:true,earlier:start,
    reason:"kept",thoughts:[{source:m.id,before:"guess",after:"reading"}]};
  if(tagged)raw.boardVersion=version;
  for(const rawState of [raw,{...raw,answer:start,done:false,tried:start}]){
    const s=B.restore(m,JSON.parse(JSON.stringify(rawState)));
    assert.equal(s.boardVersion,version);assert.deepEqual(s.thoughts,raw.thoughts);
    assert.deepEqual(s.answer,rawState.answer);
    assert.equal(s.done,rawState.done);assert(s.opened);
    if(s.done){assert.deepEqual(s.earlier,start);assert.equal(s.reason,raw.reason);}
    else assert.deepEqual(s.tried,start);
    const current=B.open(m,v,s.rows,s);
    B.reconcile(s,current.plan);
    assert.equal(s.boardVersion,version);assert.equal(s.done,rawState.done);
    assert.deepEqual(s.answer,rawState.answer);
    assert.equal(current.title,version===1?B.jobs.get(m.id).previous.title:B.index.get(m.id)[0]);
  }
  for(const change of [{evidence:[]},{rows:[rows[0]]},{answer:start},{answer:[999]},{boardVersion:9}])
    assert(!B.restore(m,{...raw,...change}).done,m.id+" forged "+JSON.stringify(change));
  const fresh=B.demo(m,v,3),p=B.open(m,v,fresh.rows,fresh).plan;
  B.reconcile(fresh,p);assert.equal(fresh.boardVersion,2);
  assert(!fresh.done&&!p.judge(fresh.answer).ok);
}
function physical(plan,solution){
  let s=B.start(plan);
  for(const [index,g] of B.grips(plan,s).entries()){
    assert.equal(g.type,"rail");
    const [i]=g.indices,to=g.points[solution[i]];
    // Either end of a rope and either water level must be a working handle.
    const shifted=B.apply(plan,s,g,[to[0]+3,to[1]-4],[g.x+3,g.y-4]);
    assert.equal(shifted[i],solution[i]);
    for(const [x,y] of g.points){
      assert(x>=14&&x<=466&&y>=14&&y<=226,"handle outside the work surface");
      const alt=s.slice();alt[i]=g.points.findIndex(p=>p[0]===x&&p[1]===y);
      assert(!plan.judge(alt).ok,"single motion passed");
    }
    for(let k=1;k<g.points.length;k++){
      const [x,y]=g.points[k],q=g.points[k-1];
      assert(Math.hypot(x-q[0],y-q[1])>=3.7,"dense pointer stops "+index);
    }
  }
  for(let i=0;i<solution.length;i++){
    const g=B.grips(plan,s).find(g=>g.indices[0]===i);
    s=B.apply(plan,s,g,g.points[solution[i]]);
  }
  assert.deepEqual(s,solution);
}
let total=0,tests=0;
for(const [id,[oldKeys,oldAnswers]] of Object.entries(previous)){
  const m=K.cases.get(id),max=K.count(m),cache=new Map();
  let pairs=0;
  for(let v=0;v<K.variants(m);v++){
    replay(m,v,oldKeys,oldAnswers[v],1,false);
    replay(m,v,oldKeys,oldAnswers[v],1,true);
    let checked=false;
    for(let first=0;first<max;first++)for(let second=first+1;second<max;second++){
      const keys=[first,second],p=B.open(m,v,keys).plan;
      if(p.need)continue;
      pairs++;
      const r=B.open(m,v,keys.slice().reverse()).plan;
      assert.deepEqual(r.keys,p.keys,id+" order");
      const data=p.keys.map(k=>K.read(m,v,k)),ref=rules[id](data,m,v);
      const signature=[v,...data.flatMap(d=>id==="rope-over-edge"?[d.x]:[d.k])].join();
      if(!full&&cache.has(signature)){
        // Each ratio is independently reconstructed from displayed readings.
        for(const sol of cache.get(signature))assert(p.judge(sol).ok,id+" different sample rounding");
        continue;
      }
      const good=[];
      for(let i=0;i<=p.axes[0].last;i++)for(let j=0;j<=p.axes[1].last;j++){
        const result=p.judge([i,j]);
        if(ref(i,j)!==result.ok)assert.fail(id+" "+keys+" "+i+","+j+" "+result.note);
        if(result.ok)good.push([i,j]);
        tests++;
      }
      assert(good.length,id+" unsolvable "+keys);
      cache.set(signature,good);
      for(const answer of good){
        assert(r.judge(answer).ok);
        assert(!/NaN|Infinity|undefined|@\d/.test(p.judge(answer).note+p.live(answer)));
      }
      physical(p,good[0]);
      if(!checked){replay(m,v,keys,good[0],2,true);checked=true;}
    }
    assert(checked);
  }
  assert.equal(pairs,{"rope-over-edge":864,"truss-bridge":24,"rocket-equation":24,"energy-forms":21,"loop-track":16}[id],id);
  total+=pairs;
}
console.log("PASS",Object.keys(previous).length,"revisions,",total,"evidence sets,",tests,"physical states, old and new notebooks");
