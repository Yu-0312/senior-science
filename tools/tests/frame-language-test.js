// Titles and prompts may translate freely. The two classes must still be
// comparing the same instrument channels, in the same order.
"use strict";
const assert = require("node:assert/strict");
const path = require("node:path");
const {execFileSync} = require("node:child_process");

function capture() {
  const {window:app,document,ROOT}=require("./harness.js");
  for(const file of ["teacher-index","teacher-presets","teacher-questions","teacher-moments"])
    require(path.join(ROOT,"js",file+".js"));
  document.documentElement.getAttribute=()=>"light";
  const PL=app.PhysicsLab, result={};
  let c;
  PL._hooks.onBuilt(ctx=>{c=ctx;});
  for(const [id,[a,b,,selected]] of Object.entries(PL.teacherPairs)){
    const root=document.createElement("div");
    root.dataset={simId:id,preview:"true"};
    const api=PL.get(id).build(root);
    try {
      const rows=PL.teacherMoments.previews(c);
      const slots=new Map();
      c.sliders.forEach((s,i)=>slots.set(s.label,"in"+i));
      c.readouts.forEach((r,i)=>slots.set(PL.teacherMoments.teachingName(c,r),"out"+i));
      assert.equal(rows.length,PL.teacherMoments.plan(c).items.length,id);
      const channels=rows.map(row=>{
        for(const i of selected) assert.ok(row.metrics[i],id+" missing field "+i);
        return row.metrics.map(text=>{
          assert(text && text.length<180 && !/NaN|undefined|Infinity/.test(text),id+" "+text);
          return slots.get(text.split(" · ")[0]) || "extra";
        });
      });
      if(id==="terminal-velocity"){
        const controls=channels[a-1].filter(t=>t==="in1");
        assert.equal(controls.length,1,id);
        const col=channels[a-1].indexOf("in1");
        assert.equal(rows[a-1].metrics[col],rows[b-1].metrics[col]);
        assert.notEqual(rows[a-1].metrics[0],rows[b-1].metrics[0]);
      }
      result[id]=channels;
    } finally {
      api.destroy?.();
    }
  }
  return result;
}

if(process.argv.includes("--capture")){
  // A few of the demonstrations own long-lived timers in the DOM fixture.
  process.stdout.write("@frames@"+JSON.stringify(capture())+"\n",()=>process.exit(0));
} else {
  const load=locale=>{
    const PL_ROOT=path.resolve(__dirname,"../..",locale);
    const output=execFileSync(process.execPath,[__filename,"--capture"],{
      encoding:"utf8",env:{...process.env,PL_ROOT}
    });
    return JSON.parse(output.split("@frames@").pop().split("\n")[0]);
  };
  const zh=load("."), ja=load("ja");
  assert.equal(Object.keys(zh).length,226);
  for(const id of Object.keys(zh)) assert.deepEqual(ja[id],zh[id],id);
  console.log("✓ 檢查 "+Object.values(zh).flat().length+" 組中日文分鏡的比較量與排序");
}
