/* node tools/tests/meter-angle-check.js [site-root] [candidate-spatial.js]
   Project real instrument meshes. No browser, screenshots or GPU required. */
"use strict";
const fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const assert=require("node:assert/strict");
const site=path.resolve(process.argv[2]||path.join(__dirname,"../.."));
const dir=path.join(site,"js/missions");
// CPU rasterization begins after the perspective camera has fitted the
// actual meshes. Stop at the first image allocation, before drawing pixels.
const skip={},pixels={createImageData(){throw skip;}};
const context=vm.createContext({document:{createElement:()=>({dataset:{},getContext:t=>t==="2d"?pixels:null})}});
context.window=context;
for(const file of ["engine","mech","wave","em","measure","spatial",
  ...["mech","wave","em"].flatMap(team=>["kit",1,2,3].map(g=>"measure-"+team+"-"+g)),
  "../vendor/three-lab.min","hardware"]){
  const source=file==="spatial"&&process.argv[3]||path.join(dir,file+".js");
  vm.runInContext(fs.readFileSync(source,"utf8"),context,{filename:file+".js"});
}
const K=context.ProbeLab,B=K.spatial,scene=B.create();
assert.equal(K.cases.size,226);
// Measured CSS canvas at 320 × 680, centered in the viewport.
const width=279,height=242;
let trials=0,stops=0,taps=0,unrolled=0,errors=0,minGap=Infinity;
const examples=[];
function verify(m,d,k,p,room){
  trials++;
  const g=B.guide(p,scene.project,width,height,room);
  if(!g)return "missing guide";
  if(g.precision)unrolled++;
  const select=(dx,dy)=>d.select(k,p.key,g.read(dx,dy).value);
  if(select(0,0)!==k)return "zero-motion drift";
  const {i,j}=d.from(k);
  const targets=g.track.map(([x,y],n)=>[x,y,K.key(m,p.key==="x"?n:i,p.key==="z"?n:j)]);
  if(!g.pad&&targets.length!==(p.key==="x"?m.xs:m.zs).length)return "missing stops";
  if(g.pad){
    // Probe each interior cell too, interpolating in *world* coordinates.
    const [a,b,,c]=p.points;
    targets.length=0;
    for(let j=0;j<=c[4];j++)for(let i=0;i<=b[3];i++){
      const xyz=a.slice(0,3).map((x,n)=>x+(b[n]-x)*i/b[3]+(c[n]-x)*j/c[4]);
      const [u,v]=scene.project(xyz);
      const [x,y]=g.ticks?.[targets.length]||[g.start.x+(u*width-g.start.x)*g.gain,g.start.y+(v*height-g.start.y)*g.gain];
      targets.push([x,y,K.key(m,i,j)]);
    }
  }
  for(const [i,[x,y,expected]] of targets.entries()){
    stops++;
    const dx=x-g.start.x,dy=y-g.start.y,u=Math.round(dx),v=Math.round(dy);
    if(![x,y].every(Number.isFinite)||Math.min(x,y,width-x,height-y)<8)return "clipped guide";
    if(room&&Math.min(room[0]+u,room[1]+v,room[2]-u,room[3]-v)<-.51)return "finger outside screen";
    for(let j=0;j<i;j++){
      const gap=Math.hypot(x-targets[j][0],y-targets[j][1]);
      minGap=Math.min(minGap,gap);
      if(gap<12)return "crowded stops "+j+" / "+i+" at "+gap.toFixed(2)+" px";
    }
    for(const [a,b] of [[dx,dy],[u,v],[u-4,v],[u+4,v],[u,v-4],[u,v+4]]){
      const actual=select(a,b);
      if(actual!==expected)return "target "+i+" selected "+actual+" instead of "+expected;
    }
  }
}
for(const [id,m] of K.cases){
  const d=K.measure.device(m),n=K.count(m);
  const mid=K.key(m,m.xs.length>>1,K.two(m)?m.zs.length>>1:0);
  for(const k of new Set([0,mid,n-1])){
    const model=B.build("measure-"+id,d.frame({v:0,rows:k===mid?[k]:[]},k,.5));
    const keys=new Set(model.parts.map(p=>p.key));
    assert(keys.has("read"),id+" missing read switch");
    for(const a of K.two(m)?["x","z"]:["x"])
      assert(keys.has(a)||keys.has("xz")||m[a+"s"].every((_,i)=>keys.has(a+i)),id+" missing "+a);
    for(const [name,az,el] of [["home",model.camera.az,model.camera.el],["front",0,0],["side",90,0],["top",0,89.9],["tilt",80,10]]){
      try{scene.paint(model,{az,el,width,height,dpr:2});}catch(e){if(e!==skip)throw e;}
      for(const p of model.parts)if(p.key){
        const [u,v,z]=scene.project(p.at),x=(320-width)/2+u*width,y=(680-height)/2+v*height;
        assert(u>=0&&u<=1&&v>=0&&v<=1&&Math.abs(z)<=1,id+" hidden "+p.key+" "+name);
        if(!p.kind){
          const c=d.controls.get(p.key),{i,j}=d.from(k);
          assert(c&&c.kind!=="drag",id+" no track for "+p.key);
          assert.equal(d.select(k,p.key),p.key==="read"?k:K.key(m,p.key[0]==="x"?c.i:i,p.key[0]==="z"?c.i:j));
          taps++;continue;
        }
        if(p.kind==="slide")assert.equal(p.stop,p.key==="z"?d.from(k).j:d.from(k).i);
        for(const room of [null,[x-8,y-8,320-x-8,680-y-8]]){
          const issue=verify(m,d,k,p,room);
          if(issue){
            errors++;
            if(examples.length<10)examples.push([id,k,p.key,name,room?"direct":"label",issue]);
          }
        }
      }
    }
  }
}
scene.release();
console.log({cases:K.cases.size,trials,stops,taps,unrolled,minGap:+minGap.toFixed(2),errors,examples});
assert.equal(errors,0);
