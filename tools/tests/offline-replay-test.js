/* Run the same saved observations through the hosted worker and the
   offline lesson replay. Neither path should consult WebGL or storage. */
"use strict";
const fs=require("node:fs"),vm=require("node:vm"),path=require("node:path"),assert=require("node:assert/strict");
const current=require("./fixtures/studio-20261230-1653.json"),old=require("./fixtures/studio-v2.json");
const win=(id,version,proof)=>[id,version,JSON.stringify({actions:proof.slice(0,1),proof})];
const steps=current.pendulum.slice(0,current.pendulum.findIndex(a=>a[0]==="@next")+1);
const sample=[
  win("photoelectric",3,current.photoelectric),
  ["ohms",3,'{"won":true,"done":true,"proof":[["bad"]]}'],
  ["ohms",3,"broken"],
  ["pendulum",3,JSON.stringify({actions:steps})],
  win("diode-rectifier",2,old["diode-rectifier"]),
  win("freefall",2,old.freefall)
];
const expected=[
  ["photoelectric",{complete:true}],["pendulum",{phase:2,count:2}],["freefall",{complete:true}]
];
function check(locale,worker){
  const folder=path.resolve(__dirname,"../..",locale,"js/missions");
  const base="file:///Offline%20Class/"+locale+"js/missions/";
  const root=vm.createContext({URL,location:{search:"?v=1"}});
  root.self=root;
  const run=file=>vm.runInContext(fs.readFileSync(path.join(folder,file),"utf8"),root,{filename:file});
  function load(url){
    const absolute=new URL(url,base).href;
    assert(absolute.startsWith(base)&&absolute.endsWith("?v=1"));
    run(absolute.slice(base.length,-4));
  }
  const assertRows=rows=>assert.deepEqual(JSON.parse(JSON.stringify(rows)),expected);
  if(worker){
    let called=false;
    root.importScripts=(...scripts)=>scripts.forEach(load);
    root.postMessage=rows=>{called=true;assertRows(rows);};
    run("work-log.js");
    root.onmessage({data:sample});
    assert(called);
    return;
  }
  root.window=root;
  root.document={
    currentScript:{src:base+"work-log.js?v=1"},
    createElement(kind){assert.equal(kind,"script");return {};},
    head:{append(tag){assert.equal(tag.async,false);load(tag.src);tag.onload();}}
  };
  run("work-log.js");
  return root.replayReady.then(verifier=>assertRows(sample.map(verifier).filter(Boolean)));
}
(async()=>{
  for(const prefix of ["","ja/"])for(const worker of [true,false])await check(prefix,worker);
  console.log("✓ zh/ja worker and file replay preserve proof, partial progress, retirement and rejection");
})().catch(error=>{console.error(error);process.exitCode=1;});
