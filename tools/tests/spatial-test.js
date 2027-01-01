// Geometry and instrument agreement, independent of a particular GPU.
// Run with --partial while adding an apparatus. Run without flags for release.
"use strict";
const path=require("node:path"),fs=require("node:fs"),vm=require("node:vm"),assert=require("node:assert/strict");
const root=process.env.PL_ROOT||process.cwd(),partial=process.argv.includes("--partial");
const list=process.argv.find(s=>s.startsWith("--files="))?.slice(8).split(",");
// A camera-facing drag must reach the same calibrated reading from either
// end of a rail, including on a tilted plane and when a slider is enlarged.
function checkGuide(B){
  const project=([x,y,z])=>[x/z,y/z,0,z];
  const read=(g,x,y)=>Array.from(g.read(x-g.start.x,y-g.start.y).value);
  const a=[0,0,1,0,0],b=[2,0,2,480,0],c=[2,1,2,480,240],d=[0,1,1,0,240];
  const guide=(kind,points,at=[0,0,1])=>B.guide({kind,points,at},project,480,240);
  const rail=guide("slide",[a,b]);
  assert.deepEqual(read(rail,320,80),[240,0],"perspective on a sliding part");
  assert.deepEqual(read(rail,-1000,99),[0,0]);
  const linked=B.guide({kind:"slide",grid:{second:1},at:a,
    points:[[0,0,1,49,0],[2,0,2,0,1]]},project,480,240);
  for(let x=0;x<=480;x++){
    const pair=read(linked,x,0);
    assert.deepEqual(pair,x<=320?[49,0]:[0,1],"coupled values must cross the midpoint together");
  }
  const pad=guide("pad",[a,b,c,d]);
  assert.deepEqual(read(pad,320,40),[240,60],"near triangle");
  assert.deepEqual(read(pad,320,120),[240,180],"far triangle");
  assert.deepEqual(read(pad,480,120),[480,240]);
  assert.equal(guide("slide",[a,a]),null);
  assert.equal(guide("pad",[a,b,b,a]),null);
  assert.equal(guide("slide",[a,[0,1,-1,0,240]]),null);
  const short=guide("slide",[a,[.03,0,1,480,0]],[.015,0,1]);
  assert(short.gain>1);
  assert.deepEqual(Array.from(short.read(0,0).value),[240,0]);
  assert.deepEqual(read(short,...short.track[1]),[480,0]);
}
function run(prefix){
  const context=vm.createContext({window:{}});
  const script=file=>vm.runInContext(fs.readFileSync(path.resolve(root,file),"utf8"),context,{filename:file});
  vm.runInContext("self=window",context);
  script("js/vendor/three-lab.min.js");
  vm.runInContext("window.THREE=THREE",context);
  const base=prefix+"js/missions/";
  for(const f of ["engine","catalog","scene","studio","mech-studio","wave-studio","em-studio","spatial","hardware"])
    script(base+f+".js");
  if(!partial)script(base+"instruments.js");
  for(const f of (list||fs.readdirSync(root+"/"+base).filter(f=>f.endsWith("-solids.js")&&!f.startsWith("field-")).sort()))script(base+f);
  const {studio:S,spatial:B}=context.window.ProbeLab;
  checkGuide(B);
  // Light sources and screens carry observed sRGB values. Any other
  // surface must match a known material, even in the CPU renderer.
  assert.equal(B.surface("steel"),B.palette.steel);
  assert.deepEqual(Array.from(B.surface("#43eB2C")),[0x43eb2c]);
  assert.deepEqual(Array.from(B.surface("#000000")),[0]);
  for(const invalid of ["#42c","#abcdef00","#h3eb2c","red ","constructor","toString","",null,42])
    assert.equal(B.surface(invalid),undefined);
  const hands=new Set(),drags=new Set(),taps=new Set(),bindings=new Set();
  const seen=new Set(),snapshot=[],problems=[],staticModels=[],counts=[];
  let frames=0,built=0,marks=0;
  const pt=a=>a.length===3&&a.every(x=>Number.isFinite(x)&&Math.abs(x)<1e4);
  if(!partial){
    assert.equal(S.labs.size,226);
    const names=[...S.labs.values()].filter(s=>s.volume).map(s=>s.id).sort();
    assert.deepEqual(names,[...B.models.keys()].sort(),"hardware index does not match");
    assert.equal(new Set(Array.from(S.labs.values(),s=>s.method)).size,226);
    assert.equal(new Set(Array.from(S.labs.values(),s=>s.question)).size,226);
  }
  for(const [id] of B.models)try{
    const spec=S.labs.get(id);
    assert(spec,"missing lab");
    if(!partial){
      assert.equal(spec.chapters.length,spec.stages.length,"one chapter title per stage");
      assert(spec.chapters.every(s=>typeof s==="string"&&s.trim().length>1),"blank chapter");
      assert.equal(new Set(spec.chapters).size,spec.chapters.length,"duplicate chapter");
    }
    const path=S.history(spec,spec.example);
    assert.equal(path.length,spec.example.length+1,"incomplete history");
    const states=new Set();
    function check(state,mesh=false,record=false){
      const v=S.frame(spec,state);
      const model=B.build(id,v);
      const {camera,forms,parts}=model;
      assert(forms.length>=3,"too few components");
      assert(parts.length,"unlabelled");
      assert(pt(camera.at)&&camera.span>0&&Number.isFinite(camera.el+camera.az),"invalid camera");
      for(const p of parts){
        assert(pt(p.at)&&p.label&&!/NaN|undefined|Infinity/.test(p.label),"bad label "+JSON.stringify(p));
        const tool=v.controls.get(p.key);
        if(p.kind){
          assert.equal(tool?.kind,"drag",p.key+" is not a drag");
          assert(p.kind==="pad"?p.points.length===4:p.kind==="slide"&&p.points.length>=2,"bad track "+p.key);
          for(const stop of p.points){
            assert(stop.length===5&&pt(stop.slice(0,3))&&stop.every(Number.isFinite),"bad stop "+p.key);
            assert(stop[3]>=-1e-6&&stop[4]>=-1e-6&&stop[3]<=480.000001&&stop[4]<=240.000001,
              "off-board calibration "+p.key+" "+stop.slice(3));
          }
        }
        if(record&&tool?.apply&&(p.kind||tool.kind!=="drag")){
          hands.add(id);(p.kind?drags:taps).add(id);
        }
        if(record)marks++;
      }
      const finite=x=>typeof x==="number"?Number.isFinite(x):Array.isArray(x)?x.every(finite):typeof x==="string";
      for(const o of forms){
        assert(B.surface(o.mat),"unknown material "+o.mat);
        assert(Object.values(o).every(finite),"bad geometry "+JSON.stringify(o).slice(0,100));
        for(const k of ["a","b","at","normal"])if(k in o)assert(pt(o[k]),"invalid "+k);
        if(o.points)assert(o.points.every(pt),"invalid path");
      }
      if(record){
        states.add(JSON.stringify(forms));
        snapshot.push(JSON.stringify([id,camera,forms,parts.map(p=>[p.at,p.key,p.kind,p.points])]));
        counts.push(forms.length);
      }
      if(mesh){
        const {root,bounds,dispose}=B.assemble(model);
        assert(pt(bounds.min.toArray())&&pt(bounds.max.toArray()),"non-finite mesh");
        assert(bounds.max.z-bounds.min.z>4,"flat scene");
        for(const m of root.children){
          const values=m.geometry.attributes.position.array;
          for(let i=0;i<values.length;i+=13)assert(Number.isFinite(values[i]),"non-finite vertex "+i);
        }
        // A student can move between devices with and without WebGL. The
        // camera must fit the same world coordinates on both renderers, even
        // if the CPU mesh simplifies a hoop, a wire or a large cylinder.
        const software=B.assemble(model,true);
        try{
          assert.equal(software.root.children.length,root.children.length);
          root.children.forEach((mesh,index)=>{
            const lo=software.root.children[index],fit=lo.userData.frame||lo.geometry.boundingBox;
            for(const end of ["min","max"]){
              const cpu=fit[end],gpu=mesh.geometry.boundingBox[end];
              assert(cpu.distanceTo(gpu)<.0001,id+" "+lo.userData.part.kind+" shifts camera "+end);
            }
          });
        }finally{software.dispose();}
        dispose();built++;
      }
      frames++;
    }
    for(const [i,{state}] of path.entries()){
      check(state,i===0||i===path.length-1,true);
      const v=S.frame(spec,state);
      for(const c of v.controls.values())if(c.apply){
        // A phase change is a lesson transition. All instrument actions with a
        // physical effect must be available on the model in the same phase.
        if(!partial&&c.key!=="@next"){
          const model=B.build(id,v);
          const available=model.parts.some(p=>p.key===c.key&&(c.kind!=="drag"||p.kind));
          if(available)bindings.add(id+"/"+c.key);
          else{
            const next=c.kind==="drag"?null:S.act(v,[c.key]);
            assert(next&&S.same(next,state),"missing physical control "+c.key+" at step "+i);
          }
        }
        for(const p of c.kind==="drag"?[[0,0],[480,240],[240,120]]:[[]]){
          const s=S.act(v,[c.key,...p]);if(s)check(s);
        }
      }
    }
    if(states.size<2)staticModels.push(id);
    seen.add(id);
  }catch(e){problems.push([id,e.message.slice(0,140),e.stack.split("\n")[1].slice(0,130)])}
  console.log(prefix||"zh",seen.size,"models",frames,"states",built,"assemblies",marks,"labels",Math.max(...counts),"max forms");
  console.log(hands.size,"interactive instruments,",drags.size,"with calibrated drags,",taps.size,"with tap actions,",bindings.size,"control bindings");
  if(staticModels.length)console.error("static:",staticModels);
  if(problems.length)console.error(problems.slice(0,30));
  assert.equal(problems.length,0);
  assert.equal(hands.size,seen.size,"Every lab must accept a physical control");
  assert.equal(staticModels.length,0,"Every model changes with the observation");
  return snapshot;
}
const zh=run("");
if(!partial){
  const ja=run("ja/");
  assert(zh.length===ja.length&&zh.every((s,i)=>s===ja[i]),"translated model has different geometry");
}
