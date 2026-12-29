// A previous dial index can describe a different physical quantity after a
// redesign. Test both language packs without touching browser storage.
"use strict";
const fs=require("node:fs"),vm=require("node:vm"),path=require("node:path");
const assert=require("node:assert/strict");
const changed=[
  "rotation",
  "rocket-equation",
  "truss-bridge",
  "ticker-tape",
  "table-hanger",
  "friction-thermal",
  "inertia",
  "collision",
  "banked-curve",
  "multistage-rocket",
  "two-rope-equilibrium",
  "energy-forms",
  "closed-circuit-emf",
  "dc-motor",
  "equipotential-mapping",
  "cathode-ray-em",
  "meter-loading",
  "rutherford",
  "circuit-sandbox",
  "oscilloscope",
  "ac-generator",
  "antenna-resonance",
  "terminal-velocity",
  "standing-wave",
  "reflection-boundary",
  "apparent-weight",
  "electrostatic-induction",
  "rgb-color-mixing"
];
const ids=Object.keys(require("../field-paths.json"));
const plain=x=>JSON.parse(JSON.stringify(x));
for(const prefix of ["","ja/"]){
  const rows=new Map(),window={ProbeLab:{}};
  const context=vm.createContext({window,localStorage:{getItem:k=>rows.get(k)??null}});
  for(const name of ["field","field-prior"]){
    const file=path.resolve(__dirname,"../..",prefix+"js/missions/"+name+".js");
    vm.runInContext(fs.readFileSync(file,"utf8"),context,{filename:file});
  }
  const F=window.ProbeLab.fieldwork;
  let count=0;
  for(const id of ids)for(let v=0;v<3;v++){
    const previous="field-v1-"+id+"-"+v,key=F.key(id,v);
    const countAxes={"banked-curve":3,"truss-bridge":3,"ticker-tape":4,"meter-loading":3,"circuit-sandbox":4};
    const row=id==="friction-thermal"&&v===2?[5,5]:Array(countAxes[id]||2).fill(0);
    const saved={pick:row,rows:[row,row,[-1,0],null,["0",0],[10000,1]],pin:row,proof:null};
    const value=JSON.stringify(saved);
    rows.set(previous,value);
    if(!changed.includes(id)){
      assert.equal(key,previous,id);
      assert.equal(F.previous(id,v),null);
      continue;
    }
    count++;
    assert.equal(key,"field-v2-"+id+"-"+v);
    assert(!rows.has(key));
    const old=F.previous(id,v);
    assert.deepEqual(plain(old),saved);
    const data=F.describePrevious(id,v,old);
    assert(data?.title,id);
    assert.equal(data.entries.length,1,id+" "+v);
    assert(data.entries[0].pinned&&!data.entries[0].solved);
    assert(!data.entries[0].text.includes("undefined"));
    if(id==="friction-thermal"&&v===2){
      assert.equal(data.entries[0].text,prefix
        ?"接触点の半径（m） 0.4 · 時計回りの回転角（°） 105"
        :"接觸半徑（m） 0.4 · 順時針轉角（°） 105");
    }
    assert(F.describePrevious(id,v,{rows:[],proof:row}).entries[0].solved);
    assert.equal(F.describePrevious(id,v,{rows:[row],proof:"00"}).entries[0].solved,false);
    assert.equal(rows.get(previous),value);
    rows.set(previous,"{");
    assert.equal(F.previous(id,v),null);
  }
  assert.equal(ids.length,226);
  assert.equal(count,84);
  console.log("✓",prefix||"zh",count,"read-only histories and",ids.length*3-count,"retained keys");
}
