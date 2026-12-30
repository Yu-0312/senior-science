/* A comparison must be possible with the actual controls in both languages.
   Exercise every sample, not just the one seen in a teacher demonstration. */
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const root=path.join(__dirname,"../.."),translations=require("../../i18n/ja.json");
function load(lang){
  const w={PhysicsLab:{}};
  for(const file of ["engine","catalog","mech","wave","em","scene","measure","inquiry","inquiry-index",
      "inquiry-paths","inquiry-ideas","inquiry-mech-kit","inquiry-mech-1"]){
    new Function("window",fs.readFileSync(path.join(root,lang,"js/missions",file+".js"),"utf8"))(w);
  }
  return w.ProbeLab;
}
const zh=load(""),ja=load("ja"),B=zh.inquiry,incoming=new Map(),comparisons=new Set();
for(const K of [zh,ja]){
  assert.deepEqual(Array.from(K.inquiry.paths.keys()),K.catalog.map(([id])=>id));
}
let settings=0,trials=0;
function conditions(K,id,source){
  const Q=K.inquiry,m=K.cases.get(id),q=Q.question(m,source);
  assert(q&&q.ask.endsWith("？")&&!/[<>]/.test(q.ask),id);
  const keys=q.settings.map(value=>{
    const [x,z]=Array.isArray(value)?value:[value];
    assert.equal(z!==undefined,K.two(m),id+" must have exactly the visible axes");
    const i=m.xs.findIndex(p=>p.n===x),j=K.two(m)?m.zs.findIndex(p=>p.n===z):0;
    assert(i>=0&&j>=0,id+" unmeasurable condition");
    return K.key(m,i,j);
  });
  assert(keys.length>=2&&new Set(keys).size===keys.length,id+" needs distinct conditions");
  if(K===zh){
    const signature=id+"/"+keys.slice().sort((a,b)=>a-b).join(",");
    assert(!comparisons.has(signature),id+" duplicates another set of observations");
    comparisons.add(signature);
    settings+=keys.length;
  }
  for(let v=0;v<K.variants(m);v++){
    if(K===zh)trials+=keys.length;
    const s=K.fresh(m,v),read=K.read,visits=[];
    K.read=(model,V,k)=>{visits.push(k);return read(model,V,k);};
    const empty=Q.examples(m,s,q);
    assert.deepEqual(visits,[],id+" queried before measuring");
    assert.equal(empty.length,keys.length);
    assert(empty.every(r=>!r.number&&r.values===null),id);
    assert(Q.write(m,s,source,"before","Prediction "+source));
    const plain=Q.restore(m,JSON.parse(JSON.stringify(s)));
    assert.deepEqual(plain,s,id+" lost a first impression");
    assert.equal(K.grade(m,s),"empty");
    assert(!Q.write(m,s,source,"after","premature"));
    for(const k of [...keys].reverse()){
      K.record(s,k);
      const shown=Q.examples(m,s,q);
      assert(visits.splice(0).every(key=>s.rows.includes(key)),id+" exposed another reading");
      shown.forEach((row,i)=>{
        const r=read(m,v,keys[i]),number=s.rows.indexOf(keys[i])+1;
        const condition=m.xs[r.i].text+(K.two(m)?" · "+m.zs[r.j].text:"");
        assert.deepEqual(row,{number,condition,values:number?r.values:null},id+" mismatch");
      });
      assert(!Q.write(m,s,source,"before","backdated"));
      assert(Q.write(m,s,source,"after","Reflection "+source));
    }
    K.read=read;
    const saved=Q.restore(m,{...s,done:true,reason:"fake proof",answer:[42],evidence:[-1]});
    assert(!saved.done&&!saved.reason,id+" note counted as proof");
    assert.deepEqual(saved.thoughts,[{source,before:"Prediction "+source,after:"Reflection "+source}]);
    const old={...s};delete old.thoughts;
    assert.equal(K.grade(m,s),K.grade(m,old));
    assert(!Q.restore(m,old).thoughts);
  }
  return keys;
}
for(const [id,row] of B.paths){
  assert(zh.cases.has(row.to)&&id!==row.to,id);
  const peers=incoming.get(row.to)||[];peers.push(id);incoming.set(row.to,peers);
  assert(peers.length<=2,row.to+" too many incoming activities");
  const local=ja.inquiry.paths.get(id);
  assert.deepEqual(local,{...row,predict:translations[row.predict],bridge:translations[row.bridge]},id);
  for(const target of [id,row.to])assert.deepEqual(conditions(zh,target,id),conditions(ja,target,id),id);
}
const [target,sources]=[...incoming].find(([,peers])=>peers.length===2),model=zh.cases.get(target),batch=zh.fresh(model,0);
for(const source of [target,...sources])assert(B.write(model,batch,source,"before",source));
assert.deepEqual(B.restore(model,batch).thoughts,batch.thoughts);
const unknown=zh.catalog.find(([id])=>id!==target&&!sources.includes(id))[0];
assert(!B.question(model,unknown));
assert(!B.write(model,batch,unknown,"before","unsafe"));
assert(!B.write(model,batch,undefined,"before","unsafe"));
assert(!B.write(model,batch,target,"done",true));
assert(!B.restore(model,{...batch,v:-1}).thoughts);
const hostile={source:target,before:"<script>\0α"+"\ud800".repeat(300),after:"later"};
const notes=B.restore(model,{v:0,rows:[-1],thoughts:[hostile,hostile,{source:unknown,before:"x"}]}).thoughts;
assert.equal(notes.length,1);
assert.equal(notes[0].after,"");
assert.equal(notes[0].before.length,180);
assert(!notes[0].before.includes("\0"));
assert.doesNotThrow(()=>encodeURIComponent(notes[0].before));
const m=zh.cases.get("uniform-accel"),s=B.demo(m,0,3),{plan}=B.open(m,s.v,s.rows),a=B.start(plan);
const n=plan.axes.reduce((total,t)=>total*(t.last+1),1);
for(let i=0;i<n;i++){
  let z=i;
  plan.axes.forEach(({last},j)=>{a[j]=z%(last+1);z=Math.floor(z/(last+1));});
  if(plan.judge(a).ok)break;
}
const old={...s,evidence:plan.keys,answer:a,reason:"prior journal",done:true};
const current={...old,thoughts:[{source:m.id,before:"A",after:"B"}]};
for(const K of [zh,ja]){
  const model=K.cases.get(m.id),legacy=K.inquiry.restore(model,old),fresh=K.inquiry.restore(model,current);
  assert(legacy.done&&fresh.done);
  assert.deepEqual(fresh,{...legacy,thoughts:current.thoughts});
  assert(!K.inquiry.restore(model,{...current,evidence:[]}).done);
}
console.log("PASS",B.paths.size,"questions and links,",settings,"settings,",trials,"readings per language, optional notes and legacy proof");
