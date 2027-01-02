/* Standalone: node tools/tests/free-explore-v-test.js
   Verify that all 38 identification ("B") labs expose an interactive 3D "v"
   control in free exploration (free === true), and strictly hide every trace
   of "v" and s.v in challenge mode (free === false). */
"use strict";
const fs=require("node:fs"),path=require("node:path"),vm=require("node:vm"),assert=require("node:assert/strict");
const root=process.env.PL_ROOT||path.resolve(__dirname,"../..");
const dir=path.join(root,"js/missions");
const skip={},pixels={createImageData(){throw skip;}};
const ctx=vm.createContext({document:{createElement:()=>({dataset:{},getContext:t=>t==="2d"?pixels:null})}});
ctx.window=ctx;
const run=f=>vm.runInContext(fs.readFileSync(path.join(root,f),"utf8"),ctx,{filename:f});
run("js/vendor/three-lab.min.js");
for(const f of ["engine","catalog","mech","wave","em","spatial","hardware","measure",
  ...["mech","wave","em"].flatMap(t=>["kit",1,2,3].map(g=>"measure-"+t+"-"+g))]){
  vm.runInContext(fs.readFileSync(path.join(dir,f+".js"),"utf8"),ctx,{filename:f+".js"});
}
const K=ctx.ProbeLab,B=K.spatial,scene=B.create();

const expected38=[
  "freefall","measurement-error","newton2","torque-equilibrium","hookes-law",
  "rolling-motion","incline-friction-coefficient","recoil","water-rocket","conservative",
  "friction-thermal","rotation-dynamics","spring","pendulum-measure-g","spring-scale-buoyancy",
  "heat","hydrostatic-pressure","atmospheric-pressure","metal-specific-heat","doppler",
  "sound-properties","resonance-tube-sound-speed","refraction-slab","malus-law","fiber-optics",
  "prism-spectrometer","apparent-depth","coulomb","closed-circuit-emf","kirchhoff",
  "voltage-divider","resistance-vs-temperature","current-field","mass-spec","hall-effect",
  "cyclotron-frequency","photoelectric","x-ray-tube"
];

const blindIds=Array.from(K.catalog,r=>r[0]).filter(id=>K.cases.get(id).kind==="B");
assert.deepEqual(blindIds,expected38,"expected exact 38 kind==='B' missions");

const width=279,height=242;
let checkedVariants=0,checkedGuides=0,checkedNonBlind=0;

for(const [id] of K.catalog){
  const m=K.cases.get(id),d=K.measure.device(m);
  if(m.kind!=="B"){
    // Non-blind missions must never expose a "v" control in either mode.
    for(const free of [false,true]){
      const f=d.frame(K.fresh(m,0),0,1,free);
      assert(!f.controls.has("v"),id+" non-blind should not have v control");
      assert(!("v" in f.state.base),id+" non-blind base should not have v");
      const model=B.build("measure-"+id,f);
      assert(!model.parts.some(p=>p.key==="v"),id+" non-blind should not have v part");
    }
    checkedNonBlind++;
    continue;
  }

  const n=m.zs.length;
  assert(n>=3,id+" should have at least 3 variants");

  // 1. Challenge mode (free === false / omitted): strict anti-leakage before AND after measuring.
  const hiddenRef=JSON.stringify(B.build("measure-"+id,d.frame(K.fresh(m,0),0,0,false)));
  for(let v=0;v<n;v++){
    const unmeasured=K.fresh(m,v);
    for(const f of [d.frame(unmeasured,0,0),d.frame(unmeasured,0,0,false)]){
      assert(!f.controls.has("v"),id+" challenge must not expose v control");
      assert(!("v" in f.state.base)&&!("vs" in f.state.base)&&!("vLabel" in f.state.base),id+" challenge must not expose v in base");
      assert(!f.reading.includes(m.z),id+" challenge reading must not include m.z");
      const model=B.build("measure-"+id,f);
      assert(!model.parts.some(p=>p.key&&p.key[0]==="v"),id+" challenge must not render v part");
      assert.equal(JSON.stringify(model),hiddenRef,id+" unmeasured challenge scene must be identical across all v");
    }
    const measured=K.fresh(m,v);
    K.record(measured,0);
    const mf=d.frame(measured,0,1,false);
    assert(!mf.controls.has("v"),id+" measured challenge must not expose v control");
    assert(!("v" in mf.state.base)&&!("vs" in mf.state.base),id+" measured challenge must not expose v in base");
    const mModel=B.build("measure-"+id,mf);
    assert(!mModel.parts.some(p=>p.key&&p.key[0]==="v"),id+" measured challenge must not render v part");
  }

  // 2. Free exploration (free === true): every variant selectable by tap/drag/step and visible at all angles.
  let cycle=0;
  for(let step=0;step<n;step++){
    assert.equal(cycle,step,id+" tap cycle order");
    cycle=d.selectVariant(cycle,"v");
  }
  assert.equal(cycle,0,id+" tap cycle wrap-around");
  assert.equal(d.selectVariant(0,"v",[-3]),0,id+" clamp low");
  assert.equal(d.selectVariant(0,"v",[99]),n-1,id+" clamp high");

  let refRail=null;
  for(let v=0;v<n;v++){
    checkedVariants++;
    assert.equal(d.selectVariant(0,"v",[v]),v,id+" drag stop "+v);
    assert.equal(d.selectVariant(0,"v"+v),v,id+" step stop "+v);
    const f=d.frame(K.fresh(m,v),0,1,true);
    assert.equal(f.controls.get("v")?.kind,"drag",id+" free mode must have v drag control");
    assert.equal(f.controls.get("v")?.stops,true,id+" v control must be stepped");
    assert.equal(f.state.base.v,v,id+" base.v");
    assert.equal(f.state.base.vs.length,n,id+" base.vs");
    assert.equal(f.state.base.vLabel,m.z+" · "+m.zs[v].text,id+" base.vLabel");
    assert(f.reading.includes(m.zs[v].text),id+" reading includes current v text");

    const model=B.build("measure-"+id,f);
    const vp=model.parts.find(p=>p.key==="v");
    assert(vp,id+" missing v part in free mode");
    assert.equal(vp.kind,"slide",id+" v part must be slide");
    assert.equal(vp.stop,v,id+" v part stop index");
    assert.equal(vp.points.length,n,id+" v part stop count");
    assert.deepEqual(vp.at,vp.points[v].slice(0,3),id+" v part anchor matches stop");
    const railKey=JSON.stringify(vp.points);
    if(refRail===null)refRail=railKey;
    else assert.equal(railKey,refRail,id+" v rail must not jump between variants");

    // Verify rail stability across x and t too.
    if(v===0){
      const fLast=d.frame(K.fresh(m,0),m.xs.length-1,0.5,true);
      const vpLast=B.build("measure-"+id,fLast).parts.find(p=>p.key==="v");
      assert.equal(JSON.stringify(vpLast.points),refRail,id+" v rail must stay stable across x and t");
    }

    // Verify visibility and stopGuide across all 5 camera presets at 320px canvas width.
    for(const [name,az,el] of [["home",model.camera.az,model.camera.el],["front",0,0],["side",90,0],["top",0,89.9],["tilt",80,10]]){
      try{scene.paint(model,{az,el,width,height,dpr:2});}catch(e){if(e!==skip)throw e;}
      const [u,pv,pz]=scene.project(vp.at);
      assert(u>=0&&u<=1&&pv>=0&&pv<=1&&Math.abs(pz)<=1,`${id} v=${v} hidden in ${name}`);
      const sx=(320-width)/2+u*width,sy=(680-height)/2+pv*height;
      for(const room of [null,[sx-8,sy-8,320-sx-8,680-sy-8]]){
        const g=B.guide(vp,scene.project,width,height,room);
        assert(g,`${id} v=${v} missing guide in ${name}`);
        assert.equal(g.track.length,n,`${id} guide stops`);
        for(let t=0;t<n;t++){
          const [tx,ty]=g.track[t];
          assert(Math.min(tx,ty,width-tx,height-ty)>=8,`${id} v=${v} clipped stop ${t} in ${name}`);
          for(let j=0;j<t;j++){
            assert(Math.hypot(tx-g.track[j][0],ty-g.track[j][1])>=12,`${id} crowded stops ${j}/${t}`);
          }
          assert.equal(d.selectVariant(v,"v",g.read(tx-g.start.x,ty-g.start.y).value),t,`${id} guide selects wrong stop`);
        }
        checkedGuides++;
      }
    }
  }
}
scene.release();
console.log(`PASS free-explore v control: ${blindIds.length} blind labs, ${checkedVariants} variants, ${checkedGuides} guides, ${checkedNonBlind} non-blind labs clean`);
