#!/usr/bin/env node
// node tools/build-fieldbook.js /path/to/備課簿.html
// Offline projector and printable student work. The notebook contains no
// saved student state. Reuse the same drawings, physics, renderer and QR code.
"use strict";
const fs=require("node:fs"),path=require("node:path"),vm=require("node:vm"),assert=require("node:assert/strict");
const root=path.resolve(__dirname,"..");
const read=rel=>fs.readFileSync(path.join(root,rel),"utf8");
const book=file=>read("docs/fieldbook/"+file);
const out=process.argv[2];
if(!out||!out.endsWith(".html"))throw Error("Supply the output HTML path");
const modules=["engine","catalog","mech","wave","em","field"];
const mod=name=>read("js/missions/"+name+".js");
const window={},context=vm.createContext({window});
function install(name){vm.runInContext(mod(name),context,{filename:name+".js"});}
for(const f of modules)install(f);
const K=window.ProbeLab,F=K.fieldwork;
const courses=new Set(K.catalog.map(([id,,,topic])=>"field-"+F.path(K.cases.get(id),topic)));
for(const f of courses)install(f);
const details=JSON.parse(book("review.json"));
assert.equal(Object.keys(details).length,226);
const paths=JSON.parse(read("tools/field-paths.json"));
const unique=new Set();
const metrics={};
for(const [id] of K.catalog){
  const r=details[id];
  assert(r&&r.neighbor!==id&&F.labs.has(r.neighbor),id+" neighbor");
  for(const text of [r.gesture,r.risk,r.decision]){
    assert(text.length>=9&&!unique.has(text),id+" repeated or missing review");
    unique.add(text);
  }
  metrics[id]=F.labs.get(id).scenarios.map((s,v)=>{
    const attempts=sample(s);
    const moves=paths[id][v];
    assert(moves.length>0&&F.pair(s),id+" no contrast");
    return {...attempts,moves:moves.length};
  });
}
const scripts=[
  read("js/site-config.js"),read("js/qr.js"),read("js/vendor/three-lab.min.js"),
  ...modules.map(mod),...["scene","spatial","hardware"].map(mod),
  ...Array.from(courses).flatMap(f=>[mod(f),mod(f+"-guide"),mod(f+"-solids")])
].join("\n;\n");
const style=book("class.css");
const content=book("view.js").replace("/* CAMERA */",()=>read("tools/studio-guide-view.js"));
const code=scripts+"\n;\n(function(){\nconst review="+JSON.stringify(details)+", audit="+JSON.stringify(metrics)+";\n"+content+"\n})();\n";
new vm.Script(code);
const html=book("main.html")
  .replace("/* STYLE */",()=>style)
  .replace("/* SCRIPTS */",()=>code.replace(/<\/script/gi,"<\\/script"))
  .replace("<!-- LICENSE -->",()=>read("js/vendor/three.LICENSE.txt").replaceAll("&","&amp;").replaceAll("<","&lt;"));
fs.writeFileSync(out,html);
console.log(Object.keys(metrics).length,"experiments",Object.values(metrics).flat().length,"problems",Buffer.byteLength(html),"bytes");

// Count random placements from the untouched scene, only where a setting
// actually changed. This does not measure learning or multiple attempts.
function sample(spec){
  const initial=F.initial(spec),tap=[0,0],drag=[0,0],seen=new Map();
  let seed=8880;
  const rnd=()=>{
    seed=(Math.imul(1664525,seed)+1013904223)>>>0;
    return seed/4294967296;
  };
  const count=(pair,pick)=>{
    if(F.same(initial,pick))return;
    const key=pick.join(",");
    if(!seen.has(key))seen.set(key,K.testPlan(spec,pick).ok);
    pair[1]++;
    if(seen.get(key))pair[0]++;
  };
  for(let j=0;j<3200;j++){
    const x=rnd()*480,y=rnd()*200,u=rnd()*480,w=rnd()*200;
    const touch=F.grip(spec,initial,x,y);
    let move=touch.move(x,y);
    if(!move.hit)continue;
    count(tap,move.pick);
    for(let f=1;f<=4;f++)move=touch.move(x+(u-x)*f/4,y+(w-y)*f/4);
    count(drag,move.pick);
  }
  return {tap,drag};
}
