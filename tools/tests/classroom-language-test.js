// Both generated and source languages should classify the same lessons and
// show the same teacher verdict when presented with matching measurements.
"use strict";
const fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const assert=require("node:assert/strict");
const root=path.resolve(__dirname,"../..");
const dict=require("../../i18n/ja.json");
const data=[
  ["friction","狀態",{},[["靜止","ok"],["滑動","bad"]]],
  ["wall-friction","判讀結果",{"實際摩擦力 f":1,"最大靜摩擦":2},[["靜止","ok"],["向下滑動","bad"]]],
  ["incline-applied-force","受力判讀",{"實際摩擦力":1,"最大靜摩擦":2},[["靜止","ok"],["向下滑動","warn"],["向上滑動","warn"]]],
  ["lens-displacement","光屏成像",{"物體到光屏距離 D":160,"實際焦距 f":40},[["清晰","ok"],["尚未清晰","warn"],["D ≤ 4f","warn"]]]
];
function run(locale){
  const course={extendCatalog(){}};
  let install,verdict;
  const window={
    PhysicsLabCurriculum:course,
    PhysicsLab:{
      fmt:n=>String(n),
      _hooks:{onBuilt:x=>{install=x;}},
      ui:{verdict:()=>({set:(label,type)=>{verdict={label,type};}})}
    }
  };
  const box=vm.createContext({window,console,setInterval:()=>1});
  for(const script of ["exam-curriculum","teaching-notes"]){
    const filename=path.join(root,locale,"js",script+".js");
    vm.runInContext(fs.readFileSync(filename,"utf8"),box,{filename});
  }
  const tr=s=>locale?(dict[s]||s):s;
  for(const [id,label,numbers,states] of data){
    for(const [state,kind] of states){
      const readouts=Object.entries(numbers).map(([key,number])=>({label:tr(key),value:number,number}));
      readouts.push({label:tr(label),value:tr(state)});
      verdict=null;
      const root={dataset:{},querySelector:sel=>sel===".sim-verdict"?null:{}};
      install({id,root,readouts});
      assert.equal(verdict?.type,kind,locale+id+" "+tr(state)+" "+JSON.stringify(verdict));
    }
  }
  const ids=Object.keys(require("../field-paths.json"));
  assert.equal(ids.length,226);
  return ids.map(id=>{
    const scope=course.scopeOf(id);
    assert(scope,id);
    return [id,scope.kind,scope.books.length,...["junior","gsat","ast","extra"].map(k=>scope.fits(k))];
  });
}
assert.deepEqual(run("ja"),run(""));
console.log("PASS 226 curriculum mappings and 10 teacher states in each language");
