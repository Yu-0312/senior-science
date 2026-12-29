/* Exercise the lesson models with the same observations as the live viewer.
   The 16 guided scenes use their own renderer and tests in scene3d-test.js. */
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const {window:win,document,ROOT}=require("./harness.js");
const {allIds}=require("./_lib.js");
const PL=win.PhysicsLab,partial=process.argv.includes("--partial");
const guided=win.PhysicsLabScenes,boards=win.PhysicsLabBoards;
const ids=allIds(PL).filter(id=>!guided[id]);
if(!partial)assert.deepEqual(Object.keys(boards).sort(),ids.slice().sort(),"incomplete lesson hardware index");
assert.equal(allIds(PL).length,226);
document.documentElement.getAttribute=()=>"light";
const source=file=>fs.readFileSync(path.join(ROOT,file),"utf8");
require(path.join(ROOT,"js/teacher-presets.js"));
require(path.join(ROOT,"js/teacher-moments.js"));
// Load the observer, without attaching a browser viewer in the DOM stub.
win.PhysicsLabBoards={};
require(path.join(ROOT,"js/sim-board.js"));
win.PhysicsLabBoards=boards;

function library(locale){
  const ctx=vm.createContext({window:{}});
  const run=file=>vm.runInContext(source(file),ctx,{filename:file});
  run("js/vendor/three-lab.min.js");
  vm.runInContext("window.THREE=THREE",ctx);
  run(locale+"js/missions/spatial.js");
  run(locale+"js/missions/hardware.js");
  for(const file of fs.readdirSync(path.join(ROOT,locale,"js/lab3d")).filter(f=>/^board-.*\.js$/.test(f))){
    run(locale+"js/lab3d/"+file);
  }
  return ctx.window.ProbeLab.spatial;
}
const B=library(""),ja=partial?null:library("ja/");
if(!partial)assert.deepEqual([...B.models.keys()].sort(),Object.keys(boards).map(k=>"lesson:"+k).sort());
const problems=[],quiet=[],same=[],counts={models:0,frames:0,nodes:0,parts:0,meshes:0,grips:0,switches:0,stops:0};
const finite=v=>Array.isArray(v)?v.every(finite):typeof v==="string"||Number.isFinite(v);
const point=p=>p.length===3&&p.every(v=>Number.isFinite(v)&&Math.abs(v)<10000);
// A finite mesh can still misrepresent the lesson. Check selected cause
// and effect pairs as well as the physical contacts in the initial view.
function checkDiagram(id,state,model){
  const {forms}=model;
  const scene=patch=>B.build(model.id,{state:{base:{...state,...patch},prior:[]},controls:new Map()});
  if(id==="solar-cell"){
    const panels=area=>scene({p:[780,area],r:[780*area*.21]}).forms
      .filter(f=>f.kind==="box"&&f.mat==="blue"&&f.pitch>0);
    const areaOf=items=>items.reduce((s,p)=>s+p.w*p.d,0);
    const unit=areaOf(panels(1));
    for(const a of [.05,1.8,5.5,20]){
      const items=panels(a);
      assert.equal(items.length,Math.ceil(a),"module count");
      assert(Math.abs(areaOf(items)/unit-a)<1e-6,"fractional panel area");
    }
  }else if(id==="mass-energy"){
    const az=model.camera.az*Math.PI/180,el=model.camera.el*Math.PI/180;
    const project=([x,y,z])=>[x*Math.cos(az)-z*Math.sin(az),
      y*Math.cos(el)+(x*Math.sin(az)+z*Math.cos(az))*Math.sin(el)];
    for(const sep of [0,.5,1]){
      const helium=scene({s:{...state.s,mode:"one",nuc:["","",2,4],sep}});
      for(const left of [true,false]){
        const balls=helium.forms.filter(o=>o.kind==="ball"&&["red","steel"].includes(o.mat)&&(o.at[0]<240)===left);
        assert.equal(balls.length,4,"He-4 nucleon count");
        assert.equal(balls.filter(o=>o.mat==="red").length,2,"He-4 proton count");
        for(const [i,a] of balls.entries())for(const b of balls.slice(i+1)){
          const [x,y]=project(a.at),[u,v]=project(b.at);
          assert(Math.hypot(x-u,y-v)>a.r,"a nucleon hides another in the initial camera");
        }
      }
    }
  }else if(id==="semiconductor-led"||id==="current-balance"){
    const body=forms.find(o=>o.kind==="box"&&(id==="semiconductor-led"
      ? o.mat==="ceramic"&&o.w>200 : o.mat==="dark"&&o.h>100));
    const leads=forms.filter(o=>o.kind==="path"&&["red","rubber","blue"].includes(o.mat));
    assert(body&&leads.length===2,"two leads and an enclosure");
    for(const {points} of leads)for(let i=1;i<points.length;i++){
      const a=points[i-1],b=points[i];
      for(let j=0;j<=8;j++){
        const inside=[body.w,body.h,body.d].every((size,axis)=>
          Math.abs(a[axis]+(b[axis]-a[axis])*j/8-body.at[axis])<size/2);
        assert(!inside,"a lead passes through the solid enclosure");
      }
    }
  }else if(id==="uniform-accel"){
    for(const v of [-6,0,6])for(const a of [-2,0,2]){
      const car=scene({p:[v,a],s:{...state.s,v}});
      const brake=car.forms.some(o=>o.kind==="box"&&o.mat==="laser");
      assert.equal(brake,a*v<-.01,"brake light when reversing");
    }
  }else if(id==="two-rope-equilibrium"){
    const support=frame=>frame.parts.some(p=>p.label==="托住重物的手");
    const slack={...state.s,dy:-12,tl:0,tr:0};
    assert(support(scene({s:slack,t:0})),"the mass is supported before release");
    assert(!support(scene({s:slack,t:.1})),"the hand leaves before the ropes tighten");
  }else if(id==="newton3"){
    const arrows=frame=>frame.forms.flatMap((o,i)=>{
      if(o.kind!=="rod"||o.end!==0)return [];
      const start=frame.forms[i-1].a[0];
      return [{start,length:o.b[0]-start,mat:o.mat}];
    });
    const contact=arrows(scene({s:{...state.s,phase:"push",x1:.1,x2:.3}}));
    assert.equal(contact.length,2);
    const [left,right]=contact;
    assert(Math.abs(left.length+right.length)<1e-6,"equal and opposite forces");
    assert(left.length<0&&left.start<right.start,"separate points of application");
    const glide=arrows(scene({s:{...state.s,phase:"glide",x1:2,x2:1,v1:4,v2:2}}));
    assert(glide.length===2&&glide.every(o=>o.mat==="glow"),"only velocity arrows after contact");
    assert(Math.abs(glide[0].length+2*glide[1].length)<1e-6,"one scale for both velocities");
  }else if(id==="refraction-slab"){
    const glass=forms.find(o=>o.kind==="box"&&o.mat==="glass");
    const ray=forms.find(o=>o.kind==="rod"&&o.mat==="sun"&&o.a[1]<glass.at[1]&&o.b[1]>glass.at[1]);
    for(const [x,y,z] of [ray.a,ray.b]){
      assert(Math.abs(Math.abs(y-glass.at[1])-glass.h/2)<1e-6);
      assert(forms.some(o=>o.kind==="rod"&&o.mat==="steel"&&o.a[0]===x&&o.b[0]===x&&o.a[2]===z),
        "each normal passes through its point of incidence");
    }
  }
}

// Independent perspective calculation for the default oblique view of each
// instrument at a phone-size viewport. Read every marked stop through the
// same inverse map as a real drag and compare in units of the slider step.
function checkGrips(parts,model,ctx,actual){
  const {az,el,at,span}=model.camera,rad=Math.PI/180;
  const ca=Math.cos(az*rad),sa=Math.sin(az*rad),ce=Math.cos(el*rad),se=Math.sin(el*rad);
  function project(p){
    const dx=p[0]-at[0],dy=at[1]-p[1],dz=p[2]-at[2];
    const x=ca*dx-sa*dz,z=sa*dx+ca*dz;
    const distance=span*1.8-dy*se-z*ce;
    return [.5+340*x/(274*distance),.5-340*(ce*dy-se*z)/(210*distance),0,distance];
  }
  const active=parts.filter(p=>p.lessonAxis!=null);
  assert(active.length,"no direct control");
  let count=0;
  for(const p of active){
    const s=ctx.states[p.lessonAxis];
    assert(s&&p.key==="p"+p.lessonAxis,p.label+" lost its variable");
    if(p.choice){
      assert(s.kind!=="number"&&s.options.length>1&&!s.multi,p.label+" is not a single choice");
      counts.switches++;count++;continue;
    }
    assert(s.kind==="number"&&p.kind==="slide",p.label+" is not numeric");
    const m=ctx.sliders[ctx.states.slice(0,p.lessonAxis).filter(s=>s.kind==="number").length];
    assert(m&&m.step>0);
    assert(p.points.length>=2&&p.points.every(point=>point.length===5&&point.every(Number.isFinite)),p.label+" lost its track");
    if(m.off)continue;
    count++;counts.grips++;
    const ruler=B.guide(p,project,274,210);
    assert(ruler,p.label+" is edge-on at the initial angle");
    const check=(v,expected)=>{
      const err=Math.abs(v-expected)/m.step;
      assert(err<.5,p.label+" expected "+expected+", got "+v+" ("+err+" steps)");
    };
    check(ruler.read(0,0).value[0],actual.p[p.lessonAxis]);
    for(const [j,q] of p.points.entries()){
      const [x,y]=ruler.track[j];
      check(ruler.read(x-ruler.start.x,y-ruler.start.y).value[0],q[3]);counts.stops++;
    }
  }
  assert(count,"all handles inactive");
}
let ctx;
PL._hooks.onBuilt(c=>ctx=c);
for(const id of ids) {
  if(partial&&!boards[id])continue;
  const key="lesson:"+id;
  const root=document.createElement("div");root.dataset={simId:id};
  let api,stage="initial";
  try{
    api=PL.get(id).build(root);
    const cv=ctx.canvases.find(c=>c.isStage),loop=ctx.loops[0];
    assert(cv&&ctx.id===id);
    const seen=new Set(),nodes=new Set();
    function check(mesh=false,node=false){
      const state=PL.boardObservation(ctx,cv);
      const view={state:{base:state,prior:[]},controls:new Map()};
      const model=B.build(key,view);
      const {forms,parts,camera}=model;
      if(stage==="initial"){
        checkDiagram(id,state,model);
        checkGrips(parts,model,ctx,state);
      }
      assert(forms.length>=3&&parts.length,"missing geometry");
      assert(point(camera.at)&&camera.span>0&&Number.isFinite(camera.el+camera.az),"invalid camera");
      for(const p of parts)assert(point(p.at)&&p.label&&!/NaN|undefined|Infinity/.test(p.label),"bad mark");
      for(const o of forms){
        assert(B.surface(o.mat)&&Object.values(o).every(finite),"bad "+JSON.stringify(o).slice(0,160));
        for(const p of ["a","b","at","normal"])if(o[p])assert(point(o[p]),"invalid "+p);
        if(o.points)assert(o.points.every(point));
      }
      const shape=JSON.stringify(forms);
      seen.add(shape);if(node){counts.nodes++;nodes.add(shape);}
      if(ja){
        const other=ja.build(key,view);
        assert(shape===JSON.stringify(other.forms),"translation changed geometry");
        const signature=({at,key,kind,choice,points,lessonAxis})=>[at,key,kind,choice,points,lessonAxis];
        assert(JSON.stringify(parts.map(signature))===JSON.stringify(other.parts.map(signature)),"translation changed a handle or its path");
      }
      if(mesh){
        const object=B.assemble(model);
        const {min,max}=object.bounds;
        assert(point(min.toArray())&&point(max.toArray())&&max.z-min.z>3,"invalid or flat model");
        for(const child of object.root.children){
          const attr=child.geometry.getAttribute("position");
          for(let i=0;i<attr.array.length;i+=17)assert(Number.isFinite(attr.array[i]),"bad surface");
        }
        counts.meshes++;
        object.dispose();
      }
      counts.frames++;counts.parts+=parts.length;
    }
    check(true);
    for(const m of PL.teacherMoments.plan(ctx).items.slice().reverse()){
      stage=m.label;
      PL.teacherMoments.apply(ctx,m);check(false,true);
    }
    if(nodes.size<2)same.push(id);
    if(loop){
      stage="clock";
      for(const t of [.03,.7,2.63,6.3]){
        loop.seek?.(t);loop.stepOnce?.(.04);check();
      }
    }
    for(const [i,state] of ctx.states.entries()){
      stage="input "+i;
      const initial=state.get();
      const values=state.options||[state.min,state.max];
      for(const value of values){
        if(value==null)continue;
        state.set(value);api.rerender?.();loop?.render?.();check();
      }
      state.set(initial);api.rerender?.();
    }
    stage="combined";
    for(const high of [true,false]){
      for(const s of ctx.states){
        const edge=s.options?s.options[high?s.options.length-1:0]:high?s.max:s.min;
        if(edge!=null)s.set(edge);
      }
      api.rerender?.();loop?.stepOnce?.(.25);check(true);
    }
    if(seen.size<2)quiet.push(id);
    counts.models++;
  }catch(e){problems.push(id+" ("+stage+") "+e.message+" "+e.stack.split("\n")[1]);}
  finally{api?.stop?.();}
}
console.log("Lessons",counts);
if(problems.length)console.error(problems.slice(0,28));
if(quiet.length)console.error("No response to controls or clock",quiet);
if(same.length)console.log("No change between teacher nodes",same);
assert.equal(problems.length,0);
assert.equal(quiet.length,0);
if(!partial)assert.equal(counts.models+Object.keys(guided).length,226);
console.log("✓ "+counts.frames+" live observations, "+counts.nodes+" teacher nodes, "+counts.meshes+" full meshes");
