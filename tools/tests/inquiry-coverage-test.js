// Regenerate every two-observation case and every triplet when required.
// The demonstration and a pupil with an arbitrary first reading must remain
// solvable. The untouched illustration may never receive credit.
"use strict";
const fs=require("node:fs"),assert=require("node:assert/strict");
const root=require("node:path").join(__dirname,"../../js/missions");
const w={PhysicsLab:{}},load=f=>new Function("window",fs.readFileSync(root+"/"+f+".js","utf8"))(w);
const teams=["mech","wave","em"];
for(const file of ["engine","catalog",...teams,"scene","measure","inquiry","inquiry-index"])load(file);
const K=w.ProbeLab,B=K.inquiry;
// Projected controls may carry extra step indices in coordinates 3 and 4.
// SVG expects a list of pairs. Fail here if an index becomes a stray line.
let inspecting="";
for(const method of ["L","A","C","R","W","S","wave"])K.art.tools[method]=()=>{};
K.art.tools.P=points=>{
  for(const point of points)assert(point.length===2&&point.every(Number.isFinite),"bad path "+inspecting);
};
for(const team of teams)for(const n of ["kit",1,2,3]){
  const file="inquiry-"+team+"-"+n,from=B.jobs.size;
  load(file);
  for(const id of Array.from(B.jobs.keys()).slice(from)){
    assert.equal(K.measure.source(id).module.replace("measure-","inquiry-"),"js/missions/"+file+".js",id);
  }
}
if(!process.argv.includes("--partial"))assert.equal(B.jobs.size,226);
assert.equal(B.index.size,B.jobs.size);
let total=0,candidates=0,choices=0,trials=0,variations=0;
const bugs=[];
function check(ok,id,v,keys,msg){
  if(ok)return;
  if(bugs.length<30)console.warn(id,v,keys.join("/"),msg);
  bugs.push(id);
}
for(const [id,{title,lead}] of B.jobs){
  assert.deepEqual(B.index.get(id),[title,lead],id);
  const m=K.cases.get(id),n=K.count(m);
  const order=Array.from({length:n},(_,i)=>i);
  assert.equal(B.open(m,0,[0,0]),null);
  assert.equal(B.open(m,0,[0,n]),null);
  assert.equal(B.open(m,K.variants(m),[0,1]),null);
  for(let v=0;v<K.variants(m);v++){
    variations++;
    const demo=B.demo(m,v,3),{plan}=B.open(m,v,demo.rows);
    assert(!plan.need,id);
    assert(!B.valid(plan,[]));
    const state=B.start(plan);
    inspecting=id+" "+v;
    plan.draw(state.slice(),0);
    plan.draw(plan.axes.map(a=>a.last),1);
    plan.draw(plan.axes.map(a=>Math.floor(a.last/2)),.5);
    const invalid=state.slice();invalid[0]=plan.axes[0].last+1;
    const rows=demo.rows,evidence=plan.keys;
    const forged={boardVersion:plan.boardVersion,v,rows,evidence,answer:state,done:true,opened:true};
    assert(!B.restore(m,forged).done,id);
    assert(!B.restore(m,{...forged,answer:invalid}).done,id);
    assert(!B.restore(m,{...forged,rows:rows.slice(0,1)}).done,id);
    const x=B.open(m,v,order);
    assert(!x.plan.need,id+" missing all");
    if(m.kind==="B"){
      assert.equal(x.c.variant,null);assert.equal(x.c.target,null);
      assert(x.c.rows.every(r=>!r.j&&r.z===null),id);
    }
    function test(keys){
      choices++;
      const p=B.open(m,v,keys).plan;
      if(p.need)return;
      candidates++;
      const start=B.start(p);
      check(!p.judge(start).ok,id,v,keys,"already correct");
      for(let i=0;i<start.length;i++)for(const dir of [-1,1]){
        const a=start.slice();a[i]+=dir;
        if(B.valid(p,a))check(!p.judge(a).ok,id,v,keys,"one tick away");
      }
      check(B.same(B.open(m,v,keys).plan.keys,p.keys),id,v,keys,"unstable evidence");
      assert(B.valid(p,start));
    }
    test(order);test(order.slice().reverse());
    for(const u of order){
      assert(B.example(m,v,[u]),id+" dead end at "+u);
      assert(B.open(m,v,[u]).plan.need,id);
      for(const t of order)if(t!==u){
        test([u,t]);
        if(rows.length>2)for(const r of order)if(r!==u&&r!==t)test([u,t,r]);
      }
    }
    // Check all discrete proposals for the example, without shipping keys
    // or sample answers to the application. Preserve the physics tolerance.
    const a=state.slice(),count=plan.axes.reduce((s,u)=>s*(u.last+1),1);
    let hits=0;
    for(let j=0;j<count;j++){
      let k=j;
      for(let i=0;i<a.length;i++){
        const last=plan.axes[i].last+1;a[i]=k%last;k=Math.floor(k/last);
      }
      const result=plan.judge(a);
      if(!result.ok)continue;
      if(!hits){
        assert(!/NaN|undefined|Infinity|@\d/.test(result.note),id);
        plan.draw(a.slice(),1);
        const won={boardVersion:plan.boardVersion,v,rows,evidence,answer:a,done:true,opened:true};
        assert(B.restore(m,won).done,id);
        assert(!B.restore(m,{...won,evidence:[]}).done,id);
        assert(!B.restore(m,{...won,done:false}).done,id);
      }
      hits++;
    }
    trials+=count;
    check(hits>0,id,v,rows,"no solution");
    check(hits/count<.05,id,v,rows,"easy guess "+hits+"/"+count);
  }
  total++;
}
console.log({total,variations,choices,candidates,trials,fail:bugs.length});
assert.deepEqual([...new Set(bugs)],[]);
