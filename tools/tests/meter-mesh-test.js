// Build the actual tube meshes used for the live instruments, offline.
// A long, thin plateau can keep all its vertices yet disappear if its two
// end rings face the wrong way. Inspect thickness in the default camera.
"use strict";
const fs=require("node:fs"),vm=require("node:vm"),assert=require("node:assert/strict");
const c=vm.createContext({window:{}});
const run=name=>vm.runInContext(fs.readFileSync("js/"+name+".js","utf8"),c,{filename:name});
vm.runInContext("self=window",c);
run("vendor/three-lab.min");
vm.runInContext("window.THREE=THREE",c);
const teams=["mech","wave","em"];
for(const file of ["engine","catalog",...teams,"spatial","hardware","measure","measure-questions",
  ...teams.flatMap(team=>["kit",1,2,3].map(group=>"measure-"+team+"-"+group))])run("missions/"+file);
const {THREE:T,ProbeLab:P}=c.window,B=P.spatial;
const failures=[];
let meshes=0,spans=0,frames=0;
function inspect(model,id,low){
  const paths=model.forms.filter(o=>o.kind==="path");
  if(!paths.length)return;
  const {root,dispose}=B.assemble({...model,forms:paths},low);
  const az=model.camera.az*Math.PI/180,el=model.camera.el*Math.PI/180;
  const eye=new T.Vector3(Math.sin(az)*Math.cos(el),Math.sin(el),Math.cos(az)*Math.cos(el));
  try{
    for(const obj of root.children){
      const o=obj.userData.part;
      if(o?.kind!=="path")continue;
      const g=obj.geometry,attr=g.getAttribute("position");
      const {path:curve,radialSegments:n}=g.parameters,pts=curve.points;
      assert.equal(attr.count,pts.length*(n+1),id+" tube rings");
      // Extra rings at steep bends are allowed. Original samples are not
      // allowed to move, including the apex of a sharp turn.
      let at=0;
      for(const [x,y,z] of o.points){
        while(at<pts.length&&pts[at].distanceToSquared(new T.Vector3(x-240,120-y,z))>1e-8)at++;
        assert(at<pts.length,id+" missing sample "+[x,y,z]);
      }
      const p=new T.Vector3();
      function width(i,u){
        let lo=Infinity,hi=-Infinity;
        for(let j=0;j<n;j++){
          const v=p.fromBufferAttribute(attr,i*(n+1)+j).dot(u);
          lo=Math.min(lo,v);
          hi=Math.max(hi,v);
        }
        return (hi-lo)/(2*o.r);
      }
      for(let i=1;i<pts.length;i++){
        const edge=pts[i].clone().sub(pts[i-1]),u=eye.clone().cross(edge);
        if(u.length()<8)continue;
        spans++;
        u.normalize();
        const visible=Math.max(width(i-1,u),width(i,u));
        if(!(visible>.35))failures.push([id,o.mat,i,Number(visible.toFixed(2))]);
      }
      meshes++;
    }
  }finally{dispose();}
}
for(const [id] of P.catalog){
  const m=P.cases.get(id),d=P.measure.device(m),two=P.two(m);
  const stop=f=>P.key(m,Math.round((m.xs.length-1)*f),two?Math.round((m.zs.length-1)*f):0);
  const k=stop(.6),fresh=P.fresh(m,0);
  assert(P.measure.source(id),id);
  const before=d.frame(fresh,k,.75);
  assert.equal(before.state.base.ys,null,id);
  assert.equal(before.state.base.reference,null,id);
  assert.equal(before.state.base.t,0,id);
  const build=q=>B.build("measure-"+id,q);
  if(m.kind==="B"){
    // Before a reading, the entire scene must be independent of the
    // unknown sample, including its camera and the available controls.
    const scene=build(before);
    for(let v=1;v<P.variants(m);v++)assert.deepEqual(build(d.frame(P.fresh(m,v),k)),scene,id);
  }
  for(const [f,t] of [[0,0],[.6,.5],[.6,1],[1,1]]){
    const state=P.fresh(m,0),index=stop(f);
    if(t)P.record(state,index);
    const model=build(d.frame(state,index,t));
    inspect(model,id+"/"+index+"/"+t,t===.5);
    frames++;
  }
}
assert.equal(P.catalog.length,226);
assert(meshes>200&&spans>1000);
assert.deepEqual(failures,[],"flat wires or graphs "+JSON.stringify(failures.slice(0,10)));
console.log("live apparatus:",frames,"frames,",meshes,"wires and traces,",spans,"visible spans");
