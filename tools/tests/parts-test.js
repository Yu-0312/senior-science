// The cutaway labels change with the initial scene. A reordered part must
// keep its explanation attached in both languages. No DOM or renderer needed.
"use strict";
const fs=require("node:fs"),vm=require("node:vm"),assert=require("node:assert/strict"),path=require("node:path");
const root=process.env.PL_ROOT||path.join(__dirname,"../..");
function inspect(prefix,reference){
  const ctx=vm.createContext({window:{}});
  const files=["engine","catalog","scene","studio","spatial","mech-studio","wave-studio","em-studio","instruments",
    "focus-solids","mech-solids","wave-solids","em-solids","part-notes"];
  const source=path.join(root,prefix,"js/missions");
  for(const file of files) {
    const name=path.join(source,file+".js");
    vm.runInContext(fs.readFileSync(name,"utf8"),ctx,{filename:name});
  }
  const {studio:S,spatial:B}=ctx.window.ProbeLab;
  assert.equal(S.notes.size,S.labs.size);
  const all=new Set();
  for(const [id,spec] of S.labs){
    const model=B.build(id,S.frame(spec,spec.initial));
    const labels=Array.from(model.parts,p=>p.label),notes=S.notes.get(id);
    assert.equal(labels.length,notes?.length,id);
    assert.ok(labels.length>1,id+" needs two distinct targets");
    assert.equal(new Set(labels).size,labels.length,id+" duplicate label");
    assert.deepEqual(labels,Array.from(S.partNames.get(id)),prefix+" "+id+" check note order");
    for(const [i,description] of notes.entries()){
      const key=id+" "+labels[i];
      assert.ok(description.trim().length>10,key);
      assert.ok(!all.has(description),key+" repeated explanation");
      if(reference)assert.notEqual(description,reference.get(id)[i],key+" not translated");
      all.add(description);
    }
    assert.equal(spec.stages.length,spec.chapters.length,id+" chapters");
    assert.ok(spec.method && spec.question && spec.volume,id+" missing activity");
  }
  console.log(prefix || "zh",S.notes.size,"models,",all.size,"named parts");
  return S.notes;
}
const notes=inspect("");
inspect("ja",notes);
