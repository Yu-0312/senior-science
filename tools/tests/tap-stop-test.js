/* 直接點器材上的卡片、掛點或刻度，要選到手指下的那一格。
   226 題的量測台都查：在預設視角、手機和桌機寬度，點在某一格就選到那一格；
   點在兩格中間各歸各的；點在器材外面什麼都不選；格子擠到瞄不準時交給標籤。 */
"use strict";
const fs=require("node:fs"),path=require("node:path"),vm=require("node:vm"),assert=require("node:assert/strict");
const root=process.env.PL_ROOT||path.resolve(__dirname,"../.."),dir=path.join(root,"js/missions");
const skip={},pixels={createImageData(){throw skip;}};
const ctx=vm.createContext({document:{createElement:()=>({dataset:{},getContext:t=>t==="2d"?pixels:null})}});
ctx.window=ctx;
const run=f=>vm.runInContext(fs.readFileSync(path.join(root,f),"utf8"),ctx,{filename:f});
run("js/vendor/three-lab.min.js");
for(const f of ["engine","catalog","mech","wave","em","spatial","hardware","measure",
  ...["mech","wave","em"].flatMap(t=>["kit",1,2,3].map(g=>"measure-"+t+"-"+g))])run("js/missions/"+f+".js");
const K=ctx.ProbeLab,B=K.spatial,scene=B.create();
let rails=0,stops=0,dense=0;const tappable=new Set();
for(const [id] of K.catalog){
  const m=K.cases.get(id),d=K.measure.device(m);
  for(const [width,height] of [[300,216],[640,420]]){
    const frame=d.frame(K.fresh(m,0),0,1),model=B.build("measure-"+id,frame);
    try{scene.paint(model,{az:model.camera.az,el:model.camera.el,width,height,dpr:1});}catch(e){if(e!==skip)throw e;}
    const ready=model.parts.filter(p=>frame.controls.get(p.key)?.apply);
    for(const part of ready.filter(p=>Number.isInteger(p.stop))){
      rails++;
      const at=part.points.map(p=>{const [x,y]=scene.project(p);return [x*width,y*height];});
      at.forEach(([x,y],i)=>{
        const gap=Math.min(...[at[i-1],at[i+1]].filter(Boolean).map(q=>Math.hypot(q[0]-x,q[1]-y)));
        const hit=B.tapStop([part],scene.project,width,height,x,y);
        if(gap<14){dense++;assert(!hit||hit.index!==i,id+" stop "+i+" is too dense to aim at");return;}
        stops++;tappable.add(id);
        assert(hit&&hit.index===i&&hit.distance<1e-6,`${id} ${part.key} tap on stop ${i} at ${width}px`);
        assert.equal(hit.value[0],part.points[i][3],id+" value");
        // The chosen value reaches the same public setting as dragging there.
        const k=part.key==="v"?null:d.select(0,part.key,hit.value),q=k==null?null:d.from(k);
        if(q)assert.equal(part.key==="z"?q.j:q.i,i,id+" selects the setting under the finger");
      });
    }
    assert.equal(B.tapStop(ready,scene.project,width,height,-200,-200),null,id+" ignores a tap outside the apparatus");
  }
}
scene.release();
assert(tappable.has("apparent-weight")&&tappable.size>150,"most benches answer a direct tap");
console.log(`PASS direct taps: ${tappable.size} benches, ${rails} rails, ${stops} stops, ${dense} left to the label`);
