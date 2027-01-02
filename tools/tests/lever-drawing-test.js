// node tools/tests/lever-drawing-test.js [--ja]
// Check agreement of the two scales and their right-angle construction,
// including hand stops, motor stops and the exact-equality startup.
"use strict";
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict"),vm=require("node:vm");
const root=process.env.PL_ROOT||process.cwd(),tag=process.argv.includes("--ja")?"ja/":"";
const {hypot,sin,cos,min,max,abs,PI}=Math;
class Shape{
 constructor(name){this.localName=name;this.attrs={};this.children=[];}
 append(n){this.children.push(n);}
 getAttribute(k){return this.attrs[k];}
 setAttribute(k,v){assert(!/(?:NaN|undefined|Infinity)/.test(v));this.attrs[k]=String(v);}
}
function bundle(override){
 const c=vm.createContext({window:{},document:{createElementNS:(ns,n)=>new Shape(n)}});
for(const mod of ["engine","catalog","scene","studio","mech","spatial","mech-studio","mech-solids"]){
 const file=override&&mod==="mech-solids"?override:path.join(root,tag,"js/missions/"+mod+".js");
 vm.runInContext(fs.readFileSync(file,"utf8"),c,{filename:file});
}
 return c.window.ProbeLab;
}
const K=bundle(),S=K.studio,B=K.spatial,m=S.labs.get("lever-machine");
const note={frames:0,offboard:0,arcs:0,equal:0,overloaded:0,maxForms:0};
const old=process.env.LEVER_OLD_SOLID&&bundle(process.env.LEVER_OLD_SOLID).spatial;
if(old){
   const v=S.frame(m,S.history(m,m.example)[0].state);
   assert.equal(JSON.stringify(B.build(m.id,v)),JSON.stringify(old.build(m.id,v)),"opening model differs");
   note.markers=0;
}
const check=(a,b,eps=1e-7)=>assert(abs(a-b)<eps,a+" ≠ "+b);
const f2=n=>Number(n.toFixed(2));
function verify(state){
 const svg=new Shape("svg"),v=S.frame(m,state,svg),{forms,parts,camera}=B.build(m.id,v);
 if(old){
   const before=old.build(m.id,v);
   const stripNames=parts=>JSON.stringify(parts.map(({label,...part})=>part));
   assert.equal(JSON.stringify(camera),JSON.stringify(before.camera));
   assert.equal(stripNames(parts),stripNames(before.parts));
   note.markers+=parts.length;
 }
 const [p,q,a,flag,peak=0,take=0]=state.base,[i,j,h]=state.prior[0],r=(j-i)/i,limit=360/r,cap=h*r/2;
 const reach=10*p,dx=10*q-reach*cos(a),dy=65-reach*sin(a),length=hypot(dx,dy);
 const arm=abs(dx*reach*sin(a)-dy*reach*cos(a))/length,force=4800*cos(a)/arm;
 const wet=flag===3,high=flag===2||force>limit+1e-7,phase=2*PI*take/cap;
 note.frames++;note.maxForms=max(note.maxForms,forms.length);
 const labels=svg.children.filter(s=>s.localName==="text").map(s=>s.textContent);
 assert(labels.includes("⊥ "+Number(arm.toFixed(1))+" cm"));
 assert(labels.includes("F "+f2(force)+" N"));
 assert(labels.includes("≤ "+f2(limit)+" N"));
 assert(labels.includes("≤ "+f2(cap)+" cm"));
 assert.equal(parts.length,5);
 const hardware=forms.filter(f=>f.kind==="box");
 const bar=(y,h,val,bound,alarm)=>{
  const ratio=min(1.22,val/bound);
  const rec=svg.children.find(t=>t.localName==="rect"&&+t.attrs.x===378&&+t.attrs.y===y&&+t.attrs.width<88);
  if(ratio*72>.5){
   assert(rec);check(+rec.attrs.width,ratio*72);assert.equal(rec.attrs.fill===K.art.tools.red,alarm);
  }else assert(!rec);
  const strip=hardware.find(t=>t.at[1]===h&&t.at[2]===18.5);
  if(ratio*45>.1){
   assert(strip);check(strip.w,ratio*45);check(strip.at[0]-strip.w/2,405);assert.equal(strip.mat==="red",alarm);
  }else assert(!strip);
  assert(hardware.find(t=>t.at[0]===450&&t.at[1]===h));
 };
 bar(63,39,force,limit,high);
 bar(170,57,take,cap,wet);
 // Ray and extension are perpendicular to the support cable in local coordinates.
 const leg=forms.find(f=>f.kind==="rod"&&f.a[0]===110&&f.a[1]===67&&f.a[2]===29);
 const [x,y]=leg.b;check(hypot(x-110,y-67)/2.2,arm);
 check((x-110)*dx+(y-67)*dy,0);
 if(y<43||y>224)note.offboard++;
 const projected=svg.children.filter(s=>s.localName==="line").map(s=>s.attrs);
 for(const z of projected)for(const key of ["x1","x2","y1","y2"]){
   const d=+z[key];
   assert(d>=0&&d<=(key[0]==="x"?480:240),"clipped "+key+" "+d);
 }
 const floor=projected.find(s=>+s.x1===12&&+s.y1===209);
 assert(floor&&Number(floor.x2)<370,"the floor overlaps the take-up limit");
 const footprint=projected.find(s=>+s.x1===14&&+s.y1===52+.215*67&&s.stroke===K.art.tools.blue);
 assert(footprint);check(+footprint.x2,14+(x-110)*.215);check(+footprint.y2,52+y*.215);
 const cable=forms.find(z=>z.kind==="rod"&&z.r===1.8&&z.b[1]===210&&z.b[2]===24);
 assert(cable);assert.equal(cable.mat==="red",high);
 const wire=forms.find(z=>z.kind==="path"&&z.r===1.9&&z.points[0][2]===16);
 if(phase>.002){
   note.arcs++;assert(wire);
   const R=cap*2.2/(2*PI)+1,count=wire.points.length-1;
   for(const [i,[x,y]] of wire.points.entries()){
      check(x-(110+22*q),R*sin(i*phase/count));check(207-y,R*cos(i*phase/count));
   }
 }else assert(!wire);
 if(!flag&&!take&&abs(force-limit)<1e-7){assert(!high);note.equal++;}
 if(!flag&&!take&&force>limit+1e-7)note.overloaded++;
 assert(!/undefined|NaN|Infinity/.test(v.reading));
}
for(const r of [5,6,7])for(let p=6;p<=12;p++)for(let q=2;q<=11;q++){
 const state={base:[p,q,0,0,0,0],prior:[[1,r+1,15,1]]},v=S.frame(m,state);
 verify(state);
 for(const cmd of [["crank",454,120],["crank",454,120,416,158],["crank",454,120,416,158,378,120,416,82]])verify(S.act(v,cmd));
}
verify({base:[6,10,0,0,0,0],prior:[[2,10,10]]});
assert(note.equal>0&&note.offboard>0&&note.overloaded>0&&note.arcs>0);
console.log("Lever geometry",tag||"zh",JSON.stringify(note));
