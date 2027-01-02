// The physical readouts must agree with the active 2D experiment.
// No rendered image or demo is accepted as an expected answer.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const ctx=vm.createContext({window:{}});
for(const f of ["engine","scene","studio","mech-studio","wave-studio","em-studio",
    "spatial","focus-solids","wave-solids"]){
  vm.runInContext(fs.readFileSync("js/missions/"+f+".js","utf8"),ctx,{filename:f});
}
const {studio:S,spatial:B}=ctx.window.ProbeLab;
function model(id,base,prior=[]){
  const frame=S.frame(S.labs.get(id),{base,prior});
  return [frame,B.build(id,frame)];
}
// A quarter turn and a three-quarter turn both put the mass in the gate.
// Printed tickets retain the direction of passage even after it moves on.
{
  const id="pendulum";
  for(let n=0;n<=12;n++){
    const [frame,{forms,parts}]=model(id,[n,-1,-1]);
    assert.equal(!!frame.controls.get("stamp").apply,n%2===1);
    const bob=parts.find(p=>!p.key);
    assert.equal(Math.abs(bob.at[0]-240)<1e-6,n%2===1);
    assert.equal(forms.some(f=>f.kind==="ball"&&f.at[1]===184&&f.mat==="glow"),n%2===1);
    const beams=forms.filter(f=>f.kind==="rod"&&f.mat==="laser"&&f.r<2);
    assert.equal(beams.length,2);
    if(n%2)assert(beams.every(f=>Math.abs(f.b[2])>=14));
    else assert(beams.every(f=>!f.b[2]));
  }
  const keyList=d=>Array.from(d.parts.filter(p=>p.key),p=>p.key).sort();
  const [blank,device0]=model(id,[3,-1,-1,1,1,-1],[[3,1,3]]);
  assert(!blank.controls.has("exposure"));
  assert.deepEqual(keyList(device0),["gap","reader"]);
  for(const [a,b] of [[1,3],[3,5],[3,7],[5,9],[1,9]]){
    // Historic stamp recordings have no exposure dial. A live contact
    // sheet includes its spacing and both slots relative to the prior gate.
    const [f,{forms}]=model(id,[b,a,b,1,-1],[[3,1,3]]);
    const heads=forms.filter(o=>o.kind==="rod"&&!o.end&&o.mat==="rubber");
    assert.equal(heads.length,2);
    for(const [i,n] of [a,b].entries())assert.equal(Math.sign(heads[i].b[0]-heads[i].a[0]),n%4===1?1:-1);
    assert.equal(f.won,a%4===1&&b-a===4);
    const [fresh,device]=model(id,[b+4,a+4,b+4,b-a,1,a+1,1],[[3,1,3]]);
    assert.equal(fresh.won,a%4===1&&b-a===4);
    assert.equal(model(id,[b+4,a+4,b+4,b-a,1,a+1],[[3,1,3]])[0].won,false,"one period alone does not win");
    assert.deepEqual(keyList(device),["exposure","gap","reader"]);
    // The second probe is available only after placing the first.
    for(const [key,slot,y] of [["reader",a+1,202],["exposure",b+1,240]]){
      assert(fresh.controls.get(key).apply);
      const head=device.parts.find(p=>p.key===key);
      assert.deepEqual(Array.from(head.at),[40+25*slot,y,93]);
    }
  }
}
// Locations in millimetres. Recover relative irradiance from the emitted
// pixels in linear light, independently of the drawing implementation.
{
  const id="double-slit",prior=[[6,0,0,0],[6,2,1,0]];
  const film=(forms,y)=>forms.filter(o=>o.kind==="lightStrip"&&o.at[1]===y);
  const channel=mat=>{
    const b=(mat>>16)/255;
    return b<.04045?b/12.92:((b+.055)/1.055)**2.4;
  };
  const sealed=model(id,[3,1,1,0],prior);
  assert.equal(film(sealed[1].forms,130).length,0);
  const [frame,{forms}]=model(id,[3,1,1,1],prior);
  assert(frame.won);
  for(const [y,w,p] of [[48,3,0],[89,6,2],[130,3,1]]){
    const [light]=film(forms,y),data=light.pixels;
    assert(data.length>=160);
    const values=data.map(channel),min=Math.min(...values),max=Math.max(...values);
    assert(max>min+.04);
    for(const j of data.keys()){
      const centre=light.at[0]+((j+.5)/data.length-.5)*light.w;
      const x=(centre-138)/20,expected=Math.cos(Math.PI*(x-p)/w)**2;
      const actual=(values[j]-min)/(max-min);
      assert(Math.abs(actual-expected)<.017,"film at "+x+" mm");
    }
  }
}
// Five sample electrons illustrate return distances. They are not an
// estimator of the current, which integrates the full energy distribution.
{
  const id="photoelectric",s0=[0,1|(1<<18),0,28],s1=[9,s0[1]|(1<<9),-1,28];
  const electrons=o=>o.kind==="rod"&&o.a[0]===119&&o.r===.86;
  const needle=o=>o.kind==="rod"&&o.a[2]===44&&o.mat==="red";
  const shutters=o=>o.kind==="rod"&&o.r===21.5;
  const rail=o=>(o.kind==="ball"||o.kind==="hoop")&&o.at[2]===16&&[73.5,130.5].includes(o.at[1]);
  const close=(a,b)=>assert(Math.abs(a-b)<1e-8,a+" versus "+b);
  for(let v=0;v<=18;v++){
    const bit=1<<v;
    for(const [current,prior] of [[[v,bit,-1,28],[]],[[v,0,-1,28],[s0]],[[v,0,-1,28],[s0,s1]]]){
      const {forms}=model(id,current,prior)[1];
      assert.equal(forms.filter(shutters).length,3);
      assert.equal(forms.filter(electrons).length,0);
      assert.equal(forms.filter(needle).length,prior.length===0?3:0);
      assert.equal(forms.filter(rail).length,0);
    }
    const {forms}=model(id,[v,bit,-1,28],[s0])[1];
    const rays=forms.filter(electrons),pointers=forms.filter(needle);
    assert.equal(forms.filter(shutters).length,0);
    assert.equal(rays.length,10);
    assert.equal(pointers.length,3);
    for(const [j,E] of [1.8,3.0,3.6].entries()){
      const V=v/10,Kmax=Math.max(0,E-2.1),centre=45+57*j;
      const {a,b}=pointers[j],frac=(Math.atan2(b[0]-a[0],a[1]-b[1])+.8)/1.6;
      close(frac,Kmax>V?1-V/Kmax:0);
      const samples=rays.filter(o=>Math.abs(o.a[1]-centre)<16);
      if(!j){assert.equal(samples.length,0);continue;}
      assert.equal(samples.length,5);
      for(let i=0;i<5;i++){
        const energy=Kmax*(1-i/5),turn=V>=energy-1e-10;
        const o=samples[i];
        close(o.a[1],centre-12+6*i);
        close((o.b[0]-o.a[0])/137,Math.min(1,energy/V));
        assert.equal(o.mat,turn?"brass":"glow");
        const arrow=forms.find(z=>z.kind==="rod"&&z.mat==="sun"&&z.end===0&&z.b[1]===o.a[1]);
        if(turn)assert(arrow&&arrow.b[0]<o.b[0]);
        else assert(!arrow);
      }
    }
    // Moving the work-function cursor must not create samples.
    const mask=s1[1]|bit;
    for(const guess of [13,21,31]){
      const [,last]=model(id,[v,mask,-1,guess],[s0,s1]);
      const beads=last.forms.filter(rail);
      let total=0;
      for(let q=0;q<=18;q++)if(mask&(1<<q)){
        for(const [i,stop] of [9,15].entries()){
          const mark=beads.find(o=>o.at[0]===119+7.5*q&&o.at[1]===73.5+57*i);
          assert.equal(mark.kind,q<stop?"ball":"hoop");
          total++;
        }
      }
      assert.equal(beads.length,total);
    }
  }
}
// Track the centre of the projectile, with 1 m = 17 scene units and
// g = 10 m/s². A missed wall must not acquire an impact mark.
{
  const id="projectile";
  const trail=o=>o.kind==="path"&&o.mat==="glow";
  const strike=o=>o.kind==="ball"&&o.mat==="laser";
  const close=(a,b)=>assert(Math.abs(a-b)<1e-7,a+" versus "+b);
  for(let vx=5;vx<=14;vx++)for(let vy=4;vy<=14;vy++){
    const before=model(id,[vx,vy,0])[1];
    assert(!before.forms.some(trail)&&!before.forms.some(strike));
    const pointer=before.forms.find(o=>o.mat==="hot"&&o.kind==="rod"&&o.a[2]===-12);
    close((203-pointer.b[1])/(pointer.b[0]-39),vy/vx);
    const [frame,m]=model(id,[vx,vy,1]);
    const T=2*vy/10,arrival=10/vx,h=vy*arrival-5*arrival**2;
    const hit=arrival<=T&&Math.abs(h-5)>.5;
    const end=Math.min(T,24/vx,hit?arrival:Infinity);
    const trace=m.forms.find(trail);
    assert.equal(!!m.forms.find(strike),hit);
    assert.equal(frame.met,T*vx>=20&&T*vx<=22&&h>5.5);
    for(const [x,y] of trace.points){
      const t=(x-39)/(17*vx);
      close((203-y)/17,vy*t-5*t*t);
    }
    close(trace.points.at(-1)[0],39+17*vx*end);
    if(hit)close(m.forms.find(strike).at[1],203-17*h);
  }
  for(const edge of [4.5,5.5])for(const dy of [-1e-6,0,1e-6]){
    const vy=Math.sqrt(20*(edge+dy)),vx=100/vy;
    const [frame,m]=model(id,[vx,vy,1,1],[[9,12,1]]);
    const inside=edge+dy>=4.5&&edge+dy<=5.5;
    assert.equal(frame.won,inside);
    assert.equal(m.forms.some(strike),!inside);
    close(m.parts.find(o=>o.key==="apex").at[1],203-17*(edge+dy));
  }
}
// Compare with the actual ray separation instead of the rearranged
// integer condition used by both views at the 0.2-unit resolution limit.
{
  for(let p=12;p<=34;p++)for(let q=10;q<=45;q++){
    const [frame,{forms}]=model("lens",[p,q,180],[[30,15,0]]);
    const gap=16*Math.abs(q/p-(q-10)/10);
    const sharp=gap<=.2+1e-10;
    assert.equal(frame.won,sharp&&q===2*p);
    const projected=forms.some(o=>o.kind==="path"&&o.points.every(v=>v[0]>205));
    assert.equal(projected,sharp,p+" cm, "+q+" cm");
    assert.equal(forms.some(o=>o.kind==="ball"&&o.mat==="water"),!sharp);
  }
}
console.log("✓ pendulum, phototubes, film, projectile and 828 lens settings");
