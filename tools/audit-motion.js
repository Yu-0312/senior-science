#!/usr/bin/env node
/* Compare what the gestures actually control. Run
   node tools/audit-motion.js [js/missions] [--only=id,...] > motion.json
   The second measure checks sensitivity around a reference recording.
   It is a review aid, not a judgement about student performance. */
"use strict";
const fs=require("node:fs"),path=require("node:path"),vm=require("node:vm"),assert=require("node:assert/strict");
const folder=process.argv[2]||path.resolve(__dirname,"../js/missions");
const only=process.argv.find(a=>a.startsWith("--only="))?.slice(7).split(",");
const ctx=vm.createContext({window:{}});
for(const f of ["engine","catalog","scene","studio","mech-studio","wave-studio","em-studio","spatial",
    "focus-solids","mech-solids","wave-solids","em-solids"]){
  vm.runInContext(fs.readFileSync(path.join(folder,f+".js"),"utf8"),ctx,{filename:f});
}
const {studio:S,spatial:B,catalog}=ctx.window.ProbeLab;
const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
function motion(control,part){
  if(control.kind!=="drag")return control.kind;
  const prefix=control.trace?"trace-":"";
  if(!part?.kind)return prefix+"free";
  if(part.kind==="pad")return prefix+"pad";
  const pts=part.points,a=pts[0],b=pts.at(-1);
  let length=0;
  for(let i=1;i<pts.length;i++)length+=distance(pts[i-1],pts[i]);
  if(distance(a,b)<.985*length)return prefix+"curve";
  const spans=[0,1,2].map(i=>Math.abs(a[i]-b[i]));
  const high=Math.max(...spans);
  return prefix+(spans.filter(v=>v>high*.27).length>1?"slope":["across","lift","depth"][spans.indexOf(high)]);
}
const offsets=[];
for(let x=-2;x<=2;x++)for(let y=-2;y<=2;y++)if(x*x+y*y<=5)offsets.push([x,y]);
const rows=[];
for(const [id] of catalog){
  if(only&&!only.includes(id))continue;
  const spec=S.labs.get(id),example=spec.example,history=S.history(spec,example);
  assert.equal(history.length,example.length+1,id);
  const steps=[],chapters=[[]];
  for(const [j,act] of example.entries()){
    const [key]=act;
    if(key==="@next"){chapters.push([]);continue;}
    const view=S.frame(spec,history[j].state),control=view.controls.get(key);
    const part=B.build(id,view).parts.find(p=>p.key===key),type=motion(control,part);
    const item={j,key,type,part:part?.label||control.label};
    if(control.kind==="drag"){
      // Move only this gesture, keeping the rest of the experiment fixed.
      let hits=0,pointerHits=0;
      for(const [dx,dy] of offsets){
        const input=act.map((v,i)=>i===0?v:i%2?Math.min(480,Math.max(0,v+dx)):Math.min(240,Math.max(0,v+dy)));
        function replay(command){
          let next=S.act(view,command);
          for(let k=j+1;next&&k<example.length;k++)next=S.act(S.frame(spec,next),example[k]);
          return !!next&&S.frame(spec,next).won;
        }
        const exact=replay(input);
        if(exact)hits++;
        const pointer=control.align?replay([key,...S.pointer(control,input.slice(1))]):exact;
        if(pointer)pointerHits++;
      }
      assert(hits>=1,id+" "+key);
      item.hits=hits;
      item.pointerHits=pointerHits;
    }
    steps.push(item);
    chapters.at(-1).push(type);
  }
  const shape=chapters.map(row=>row.join(" ")).join(" / ");
  rows.push({id,shape,steps});
}
console.log(JSON.stringify({offsets,rows},null,2));
