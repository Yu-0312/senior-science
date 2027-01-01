"use strict";
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const folder=path.resolve(process.argv[2]||process.env.PL_ROOT||path.join(__dirname,"../.."),"js/missions");
const w={};
for(const f of ["engine","catalog","mech","wave","em","scene","inquiry","consequence",
  "consequence-mech","consequence-wave","consequence-em","pair-mech","pair-wave","pair-em","anchor-mech","anchor-wave","anchor-em","inquiry-index"]){
  new Function("window",fs.readFileSync(path.join(folder,f+".js"),"utf8"))(w);
}
const K=w.ProbeLab,B=K.inquiry,C=K.consequence;
assert.equal(C.jobs.size,196);
assert.equal(w.PhysicsApplicationIndex.size,C.jobs.size);
assert.deepEqual([...w.PhysicsApplicationIndex.keys()],K.catalog.map(row=>row[0]).filter(id=>C.has(K.cases.get(id))));
let rounds=0,contacts=0,blinds=0;
for(const [id,m] of K.cases) {
  if(!C.has(m)){
    assert(!K.applicationKind(m),id+" missing application");
    continue;
  }
  const [title,...names]=w.PhysicsApplicationIndex.get(id);
  assert.equal(C.jobs.get(id).title,title,id);
  assert.equal(names.length,3,id);assert.equal(new Set(names).size,3,id);
  for(let v=0;v<K.variants(m);v++)for(let r=0;r<3;r++){
    const s=C.demo(m,r,v),{plan:p,c}=C.open(m,s);
    assert(B.valid(p,p.example),id+" "+JSON.stringify(p.example));
    assert(p.judge(p.example).ok,id);
    assert(!p.judge(s.answer.slice()).ok,id);
    assert.equal(K.grade(m,s),"apply");
    contacts+=B.grips(p,s.answer).length;
    const old={v,rows:s.rows.slice(),cursor:s.cursor,pick:s.pick.slice(),done:true};
    assert(K.restore(m,old).done,id);
    const applied=C.begin(m,K.restore(m,old),r);
    assert.equal(K.grade(m,applied),"apply",id);
    assert(C.certify(m,applied));
    assert(!applied.done);
    const recovered=K.restore(m,{...s,tried:s.answer,done:true});
    assert(!recovered.done&&recovered.certified,id);
    assert.deepEqual(recovered.tried,s.answer);
    s.answer=p.example.slice();
    assert.equal(K.grade(m,s),"won",id);
    s.done=true;
    const restored=K.restore(m,JSON.parse(JSON.stringify(s)));
    assert.deepEqual(restored,s,id);
    assert.equal(K.record(restored,0),false);
    const bad=[{rows:s.rows.slice(0,1)},{evidence:[]},{round:-1},{round:4},
      {answer:[]},{answer:p.axes.map(()=>-1)},{answer:B.start(p)},{certified:false},
      {v:K.variants(m)},{opened:false,answer:p.axes.map(()=>0.1)}];
    if(m.kind==="B"){
      assert.equal(c.sample,m.zs[v].n);assert.equal(c.anchor,null);
      bad.push({pick:[(s.v+1)%K.variants(m)]});blinds++;
    }else if(m.kind==="P"||m.kind==="T"){
      assert.equal(c.anchor,null);assert.equal(c.sample,null);
      assert.deepEqual(p.keys,s.pick.slice().sort((a,b)=>a-b));
      const back=K.restore(m,{...s,pick:s.pick.slice().reverse(),rows:s.rows.slice().reverse()});
      assert(back.done,id+" reverse measurement order");
      bad.push({pick:[s.pick[0]]},{pick:[s.pick[0],s.pick[0]]});
    }else{
      assert.equal(c.anchor.k,s.cursor);assert.equal(c.sample,null);
      if(K.two(m)){
        assert.equal(c.rows.length,2,id);
        assert.equal(c.rows[0].k,s.rows[0],id);
        assert.equal(c.target,m.kind==="R"?m.rule[v]:null,id);
        bad.push({cursor:s.rows[0]});
        const other=s.rows[0];
        const all=Array.from({length:K.count(m)},(_,i)=>i);
        const extra=all.find(k=>k!==other&&k!==s.cursor);
        if(extra!=null){
          const extended=K.restore(m,{...s,rows:s.rows.concat(extra)});
          assert(extended.done,id+" unrelated observation");
          bad.push({rows:[extra,s.cursor]});
        }
      }else bad.push({cursor:0});
    }
    for(const edit of bad)assert(!K.restore(m,{...s,...edit}).done,id+" "+JSON.stringify(edit));
    rounds++;
  }
}
console.log(C.jobs.size+" applications",rounds+" scenarios",blinds+" blind trials",contacts+" contacts");
