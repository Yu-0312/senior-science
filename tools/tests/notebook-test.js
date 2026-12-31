"use strict";
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const root=path.resolve(__dirname,"../..");
const ids=(()=>{const window={ProbeLab:{}};Function("window",fs.readFileSync(path.join(root,"js/missions/catalog.js"),"utf8"))(window);return window.ProbeLab.catalog.map(r=>r[0]);})();
const known=id=>ids.includes(id);
function open(){
  const spatial={version:"loaded before import"};
  const window={ProbeLab:{spatial}},seen=new Set();
  function load(file){
    assert(/^js\/[a-z0-9-/.]+\.js$/.test(file)&&!file.includes(".."));
    if(seen.has(file))return;
    seen.add(file);
    const src=fs.readFileSync(path.join(root,file),"utf8");
    Function("window","module",src)(window);
  }
  load("js/safe.js");load("js/learning-file.js");
  async function verify(input){
    const records=await window.PhysicsNotebooks.verify(input,load,known);
    assert.equal(window.ProbeLab.spatial,spatial);
    return new Map(records.map(([k,v])=>[k,JSON.parse(v)]));
  }
  return {window,verify,seen};
}
const json=entry=>[entry[0],JSON.stringify(entry[1])];
const measurements=()=>({v:0,rows:[0],cursor:0,pick:[],done:false});
(async()=>{
  const notebook=open();
  const stub=[];
  for(const id of ids)for(const key of ["probe-v1-run-"+id,"probe-v1-run-"+id+":board-v1",
    "probe-v2-run-"+id+":board-v1","field-v1-"+id+"-0","probe-studio-v3-"+id])stub.push([key,"{}"]);
  assert.equal((await notebook.verify(stub)).size,0);
  const K=notebook.window.ProbeLab, B=K.inquiry,F=K.fieldwork;
  for(const pool of [K.cases,K.studio.labs,B.jobs,F.labs])assert.equal(pool.size,226);
  const send=[],bad=[];
  const actions=JSON.parse(fs.readFileSync(path.join(__dirname,"fixtures/studio-20261230-1653.json"),"utf8"));
  for(const id of ids){
    const m=K.cases.get(id);
    const lesson=[["probe-studio-v3-"+id,{actions:actions[id],proof:actions[id]}]];
    const s=measurements();
    assert(B.write(m,s,id,"after","🌧️ 先換一個設定"));
    for(const free of [false,true])lesson.push([K.storeKey(m,free),s]);
    const board=B.demo(m,0,3), {plan}=B.open(m,0,board.rows);
    const answer=B.start(plan);
    assert.equal(plan.judge(answer).ok,false);
    B.reconcile(board,plan);
    board.answer=answer;board.evidence=plan.keys;
    lesson.push([B.key(m),board]);
    for(let v=0;v<3;v++){
      const spec=F.labs.get(id).scenarios[v], a=F.read(spec);
      F.measure(spec,a);a.pin=a.pick.slice();a.time=1767103634000;
      lesson.push([F.key(id,v),a]);
      bad.push([F.key(id,v),{...a,pick:[-1]}]);
    }
    bad.push([K.storeKey(m,true),{...s,rows:[-1]}],[K.storeKey(m,false),{...s,done:true}],
      [B.key(m),{...board,done:true}],["probe-studio-v3-"+id,{actions:[],proof:[["fake"]]}]);
    send.push(...lesson);
  }
  const run={token:"test1",at:10,phase:"answer",answered:0,total:1,combo:0,firstSeen:0,
    firstRight:0,mistakes:0,selected:0,queue:[{kind:"concept",title:"Title",prompt:"Question",
      options:["A","B","C"],correct:1}]};
  const map={xp:37,done:{freefall:{at:10,stars:2,token:"old"}},mistakes:[],streak:{count:1,last:"2026-12-29"}};
  send.push(["duo2-state",map],["duo-run-v1-ja-freefall",run],["duo-run-v1-zh-Hant-rotation",run]);
  bad.push(["duo2-state",{...map,xp:-5}],["duo-run-v1-zh-Hant-freefall",{...run,total:2}],
    ["duo-run-v1-zh-Hant-nothing",run],["duo-run-v1-ja-__proto__",run],
    ["probe-v1-try-freefall:board-v1",measurements()],["field-v2-freefall-3",{}],
    ["probe-v2-run-freefall",measurements()],["probe-recents-v1",[]],["not-a-lab",{}]);
  const next=open(),restored=await next.verify(send.map(json));
  const lost=send.filter(([key])=>!restored.has(key));
  assert.equal(lost.length,0,JSON.stringify(lost.slice(0,3)).slice(0,660));
  assert.equal(restored.size,send.length);
  for(const [key,value] of send){
    const current=restored.get(key);
    for(const prop of ["rows","v","done","proof","actions","thoughts","time","pick","answer","evidence","combo","xp"])
      if(value[prop]!==undefined)assert.deepEqual(current[prop],value[prop],key+" "+prop);
  }
  const leaked=await next.verify(bad.map(json));
  assert.equal(leaked.size,0,[...leaked.keys()].slice(0,8).join(", "));
  const applied=[],damaged=[];
  for(const m of K.cases.values())if(K.applicationKind(m)){
    const key=K.storeKey(m,false);
    const demo=K.consequence.demo(m,2);
    const p=K.consequence.open(m,demo).plan;
    const s={...demo,earlier:demo.answer,answer:p.example.slice(),done:true,reason:"用讀數校準第二個器材"};
    assert(B.write(m,s,m.id,"after","先排除其他可能"));
    applied.push([key,s]);
    for(const mutation of [{round:3},{certified:false},{rows:[]},{answer:demo.answer},{evidence:[]},
      {thoughts:[{source:m.id,before:42,after:["bad"]}]}])damaged.push([key,{...s,...mutation}]);
    damaged.push([K.storeKey(m,true),{...demo,done:false}]);
  }
  const other=open(),accepted=await other.verify(applied.map(json));
  assert(applied.length>0);
  for(const [key,s] of applied)assert.deepEqual(accepted.get(key),s,key);
  assert.equal((await other.verify(damaged.map(json))).size,0);
  console.log("PASS",applied.length,"calibrated drawings with notes,",damaged.length,"altered records skipped");
  const partial=open();
  assert.equal((await partial.verify([json(["duo2-state",map])])).size,1);
  assert(![...partial.seen].some(s=>s.includes("missions/")));
  console.log("PASS",restored.size,"valid notebooks restored,",bad.length,"invalid entries skipped, viewer and legacy evidence retained");
})().catch(e=>{console.error(e);process.exitCode=1;});
