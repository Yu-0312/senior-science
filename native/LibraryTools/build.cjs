"use strict";
// Keep all physics, allowed settings, demonstration readings, manipulation
// rules and grading functions in sync with the classroom site. This tool
// runs only during development. The Xcode app ships its own local copy.
const fs=require("node:fs");
const path=require("node:path");
const assert=require("node:assert/strict");
const vm=require("node:vm");
const folder=path.join(__dirname,"../Threshold/Sources/Library");
const site=path.join(__dirname,"../../js/missions");
const read=file=>fs.readFileSync(file,"utf8");
const source=name=>read(path.join(site,name+".js"));
const teams=["mech","wave","em"];
const write=process.argv.includes("--write");

function loadCourse() {
  const browser={PhysicsLab:{}};
  const load=name=>new Function("window",source(name))(browser);
  for(const name of ["engine","catalog",...teams,"scene","measure","inquiry","inquiry-index"])load(name);
  for(const team of teams)for(const chunk of ["kit",1,2,3])load("inquiry-"+team+"-"+chunk);
  return browser.ProbeLab;
}

function install(file,expected) {
  assert(!/[\p{Script=Han}]/u.test(expected),"Untranslated text in "+file);
  const target=path.join(folder,file);
  if(fs.existsSync(target)&&read(target)===expected)return;
  if(!write)throw Error(file+" is stale. Run node native/LibraryTools/build.cjs --write");
  fs.writeFileSync(target,expected);
}

function excerpt(name,first,last) {
  const script=source(name);
  const begin=script.indexOf(first);
  const end=script.indexOf(last,begin+first.length);
  assert(begin>=0&&end>begin,"Check the "+name+" boundary for "+first);
  return script.slice(begin,end);
}

// All classroom phrases in the instrument and drawing definitions are
// JSON-compatible source literals. Replace a single complete literal at
// a time. New source words fail the build until they have a translation.
function localization(team) {
  const translations=JSON.parse(read(path.join(__dirname,team+".json")));
  function english(s) {
    if(typeof s!=="string"||!/\p{Script=Han}/u.test(s))return s;
    assert(Object.hasOwn(translations,s),"Missing "+team+" translation for "+s);
    const t=translations[s].replaceAll("␠"," ");
    return (s.startsWith(" ")&&!t.startsWith(" ")?" ":"")+t+(s.endsWith(" ")&&!t.endsWith(" ")?" ":"");
  }
  const translate=text=>text.replace(/"(?:\\.|[^"\\\r\n])*"/g,word=>
    /\p{Script=Han}/u.test(word)?JSON.stringify(english(JSON.parse(word))):word);
  return {english,translate};
}

const K=loadCourse();
const B=K.inquiry;
const geometry=excerpt("scene","  function A(","  function C(")+excerpt("scene","  function S(","  const draw=");
const kernel=read(path.join(__dirname,"kernel.js")).replace("/*@geometry*/",geometry.trimEnd());
const api=read(path.join(__dirname,"bridge.js"));
const spatial=source("spatial");
const measuring=source("measure").split("  // Registration order")[0]+
  "  kit.measure={device};\n})(window.ProbeLab);";
const inquiry=source("inquiry").split("  const key=m=>")[0]+
  excerpt("inquiry","  function example(","  function demo(")+
  "  kit.inquiry={jobs,register,revise,axis,choice,line,rail,pad,handle,open,start,valid,grips,apply,same,example};\n})(window.ProbeLab);";
const departments=["Motion","Forces","Momentum","Work & energy","Gravity & orbits","Oscillations",
  "Fluids & heat","Waves & sound","Optics","Fields & circuits","Magnetism","Modern physics"];
const course=K.catalog.map(([id,title,subject,unit],n)=>({id,title,unit,topic:departments[unit],number:n+1}));
const groups=[];
for(const team of teams) {
  const {english,translate}=localization(team);
  for(const chunk of ["kit",1,2,3]) {
    for(const kind of ["measure","inquiry"])groups.push(translate(source(kind+"-"+team+"-"+chunk)));
  }
  const values=a=>a?.map(({n,text})=>({n,text:english(text)}));
  for(const r of course){
    if(K.measure.source(r.id).team!==team)continue;
    const m=K.cases.get(r.id),challenge=B.jobs.get(r.id);
    r.title=english(r.title);
    Object.assign(r,{story:english(m.story),principle:english(m.why),task:english(challenge.title),lead:english(challenge.lead),
      x:english(m.x),xs:values(m.xs),y:m.y.map(english),z:english(m.z),zs:values(m.zs),kind:m.kind,variants:K.variants(m),
      rule:m.kind==="R"?m.rule:undefined});
  }
}
const equations="(function(K){\n  const radM=d=>d*Math.PI/180;\n  const equations={\n"+
 course.map(({id})=>"    "+JSON.stringify(id)+": "+K.cases.get(id).compute.toString()).join(",\n")+
 "\n  };\n  for(const m of inventory){m.compute=equations[m.id];K.cases.set(m.id,m);}\n})(window.ProbeLab);";
const scripts=[kernel,equations,spatial,measuring,inquiry,...groups,api];
const joined=scripts.map(t=>t.trimEnd()).join("\n\n").replaceAll("。",".").replaceAll("，",", ").replaceAll(" ～ "," – ")+"\n";
const catalog=JSON.stringify(course,null,2)+"\n";
const connections=JSON.parse(read(path.join(folder,"Connections.json")));
assert.deepEqual(connections.map(q=>q.id),course.map(q=>q.id));
for(const [number,row] of connections.entries()){
  assert(row.id!==row.to&&K.cases.has(row.to),row.id);
  assert(row.predict.endsWith("?")&&row.bridge.endsWith("?"),row.id);
  const image=readImageHeader(path.join(folder,"Previews/rig-"+String(number+1).padStart(3,"0")+".png"));
  assert.deepEqual(image,[544,288],row.id);
}
function readImageHeader(filename) {
  const png=fs.readFileSync(filename);
  assert.equal(png.readUInt32BE(0),0x89504e47,filename);
  return [png.readUInt32BE(16),png.readUInt32BE(20)];
}
const tests=vm.createContext({inventory:JSON.parse(catalog)});
vm.runInContext(joined,tests);
const app=tests.laboratory,models=tests.window.ProbeLab;
const stats={readings:0,scenes:0,states:0,grips:0,variants:0,labels:0};
for(const c of course){
 const m=K.cases.get(c.id),r=models.cases.get(c.id);
 assert.equal(r.variants,K.variants(m));
 for(let v=0;v<c.variants;v++){
   stats.variants++;
   for(let k=0;k<K.count(m);k++){
     assert.equal(JSON.stringify(K.read(m,v,k)),JSON.stringify(models.read(r,v,k)),c.id+" "+v+" "+k);
     stats.readings++;
   }
   const rows=B.example(m,v);
   const parsed=JSON.parse(app.select(c.id,v,rows));
   const canonical=B.open(m,v,rows).plan;
   const initial=B.start(canonical);
   assert(!parsed.need&&parsed.ask);
   for(const [k,t,preview] of [[0,0,false],[rows[0],1,true],[rows.at(-1),.42,true]]){
     const frame=JSON.parse(app.instrument(k,rows[0],t,preview));
     assert(frame.forms.length&&frame.parts.length,c.id);stats.scenes++;
     assert(frame.parts.some(part=>part.key==="read"),c.id);
   }
   for(const a of [initial,canonical.axes.map(({last})=>last),canonical.axes.map(({last})=>Math.floor(last/2))]){
     const drawing=JSON.parse(app.describe(a)),result=JSON.parse(app.check(a));
     assert.equal(result.ok,canonical.judge(a).ok);
     assert(drawing.marks.length>0);
     stats.grips+=drawing.grips.length;stats.states++;
     for(const shape of drawing.marks){
       assert(shape.p.every(Number.isFinite),c.id+" "+shape.p);
       if(shape.text)stats.labels++;
     }
     for(const [i,g] of drawing.grips.entries()){
       const pt=[g.x+4,g.y-8],from=[g.x,g.y];
       const original=B.apply(canonical,a,B.grips(canonical,a)[i],pt,from);
       assert.equal(app.moveGrip(a,i,...from,...pt),JSON.stringify(original),c.id+" "+v+" "+a+" "+i);
     }
   }
 }
}
install("Inventory.json",catalog);
install("Observatory.js",joined);
console.log("Threshold",course.length,"experiments",JSON.stringify(stats));
