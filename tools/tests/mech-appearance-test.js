// Node-only geometric checks for the mechanics workbench. Run from the
// repository root with node tools/tests/mech-appearance-test.js.
"use strict";
const fs=require("node:fs"),vm=require("node:vm"),path=require("node:path"),assert=require("node:assert/strict");
const root=process.env.PL_ROOT||process.cwd(),ctx=vm.createContext({window:{}});
for(const n of ["engine","catalog","scene","studio","spatial","mech-studio","mech-solids"]){
  const f=path.join(root,"js/missions",n+".js");
  vm.runInContext(fs.readFileSync(f,"utf8"),ctx,{filename:f});
}
const {studio:S,spatial:B}=ctx.window.ProbeLab;
const {hypot,sin,cos,PI,abs}=Math;
const history=new Map();
let frames=0,guides=0;
for(const id of B.models.keys()){
  const lab=S.labs.get(id),steps=S.history(lab,lab.example);
  const check=steps.map(({state})=>{
    const view=S.frame(lab,state),model=B.build(id,view);
    for(const p of model.parts){
      if(!p.kind)continue;
      const {az,el,at}=model.camera,a=az*PI/180,b=el*PI/180;
      // Orthographic view at a narrow-screen scale. This catches inverted
      // rails and controls accidentally moved to an edge-on plane.
      const project=([x,y,z])=>{
        x-=at[0];y-=at[1];z-=at[2];
        return [.5+(x*cos(a)-z*sin(a))/550,.5+(y*cos(b)+(z*cos(a)+x*sin(a))*sin(b))/360];
      };
      const guide=B.guide(p,project,320,210);
      assert(guide,id+" "+p.key+" inaccessible in default pose");
      for(const [j,[x,y]]of guide.track.entries()){
        const read=guide.read(x-guide.start.x,y-guide.start.y);
        assert(read.value.every(Number.isFinite),id+" "+p.key);
        assert(read.point.every(Number.isFinite),id+" "+p.key+" point "+j);
      }
      guides++;
    }
    frames++;return {state,view,model};
  });
  assert(check.at(-1).view.won,id+" example");
  history.set(id,check);
}
function sample(id,base,phase=0){
  const {view,state}=history.get(id).find(v=>v.state.prior.length===phase);
  if(!base)return history.get(id).find(v=>v.state.prior.length===phase).model;
  return B.build(id,S.frame(view.spec,{base,prior:state.prior}));
}
function one(m,fn,label="part"){
  const o=m.forms.find(fn);
  assert(o,m.id+": missing "+label);
  return o;
}
function close(a,b){assert(abs(a-b)<1e-7,a+" ≠ "+b)}
function part(m,key){
  const p=m.parts.find(p=>p.key===key);
  assert(p,m.id+": missing "+key);
  return p;
}
{
  const id="friction-thermal";
  const positions=[...Array.from({length:31},(_,i)=>10*i),1,39,111,150,167,213,275,299];
  for(const t of positions)for(const final of [0,1]){
    const counts=final?[1,1,2]:[0,3,1];
    const m=sample(id,final?[...counts,t]:[...counts,t,1],final);
    const probe=part(m,final?"locate":"scan");
    const ticks=m.forms.filter(o=>o.kind==="box"&&o.at[2]===16&&o.at[1]+o.h/2===28);
    assert.equal(ticks.length,31);
    for(let j=0;j<=30;j++)close(ticks[j].at[0],48+j*12.8);
    const px=48+1.28*t,zone=Math.min(2,Math.floor(t/100));
    close(probe.at[0],px);
    const index=one(m,o=>o.kind==="prism"&&o.mat==="hot");
    close(index.xy[0][0],px);
    const needle=one(m,o=>o.kind==="rod"&&o.mat==="laser"&&o.a[1]===69);
    const angle=PI*(t-100*zone)*counts[zone]/300;
    close(needle.b[0],px-17*cos(angle));close(needle.b[1],69-17*sin(angle));
    const g=B.guide(probe,([x,y])=>[x/480,y/240],480,240);
    assert.equal(g.read(0,0).value[0],Math.round(30+t*1.4));
  }
  for(let j=0;j<3;j++)close(part(sample(id,[0,3,1,j]),"locate").at[0],112+128*j);
}
{
  const id="friction";
  for(const [f,mode] of [[6,0],[6,1],[4,1],[7,2]]){
    const m=sample(id,[f,mode,0]),live=m.forms.find(o=>o.kind==="ball"&&o.mat==="glow");
    if(mode===2)assert.equal(live,undefined);
    else{
      close(live.at[0],293+11*f);
      close(live.at[1],92-10*(mode===1?4:f));
    }
  }
}
{
  const id="stacked-block-friction";
  const travel=pulses=>{
    const [f,g]=pulses,m=sample(id,[2,5,+(g>15.68),3,Math.max(f,g)/4,...pulses]);
    const lower=one(m,o=>o.kind==="box"&&o.mat==="blue"&&o.w===137);
    const upper=one(m,o=>o.kind==="box"&&o.mat==="wood"&&o.w===58);
    return (3*lower.at[0]+upper.at[0])/4;
  };
  for(const a of [4,8,12])close(travel([a,20-a]),134+15*((a/4)/2+a/4+(20-a)/8));
}
{
  const id="rope-over-edge";
  for(const n of [1,6,12,15]){
    const m=sample(id,[n,0]),p=part(m,"end");
    close(p.at[1],46+10*n);
    const links=m.forms.filter(o=>o.kind==="ball"&&o.r===4.85);
    assert.equal(links.length,17);
    close(links.at(-1).at[1],p.at[1]);
    close(links[0].at[0],262-10*(16-n));
  }
}
{
  const id="force-time-profile";
  for(const a of [.25,1,2,2.5]){
    const F=6,d=4,m=sample(id,[a,F,d]);
    const p=part(m,"peak"),q=m.parts.find(p=>p.label==="彈簧從動輪");
    assert(hypot(...q.at.map((x,i)=>x-p.at[i]))>60);
    const marker=one(m,o=>o.kind==="ball"&&o.mat==="sun"&&o.at[2]===-46);
    // Numerical quadrature, deliberately independent of the plotted integral.
    let J=0;
    for(let i=0;i<800;i++){
      const t=(i+.5)/400;
      J+=F*Math.min(t/a,(d-t)/(d-a))/400;
    }
    close(marker.at[1],150-4*J);
  }
}
{
  const id="loop-track";
  for(const r of [.5,.7,1,1.4]){
    const m=sample(id,[2,r,1]);
    close(part(m,"radius").at[0]-part(m,"side").at[0],34);
    close(part(m,"top").at[1],209-120*r);
  }
  for(const h of [1,2.5,3]){
    const m=sample(id,[h,1,6],1);
    for(let i=0;i<7;i++){
      const x=400+8*i,ratio=2*h-2+3*cos(PI*i/6);
      const bar=m.forms.find(o=>o.kind==="box"&&o.at[0]===x&&o.at[2]===-12);
      if(ratio>1e-8)close(bar.h,11*ratio);else assert.equal(bar,undefined);
    }
  }
}
{
  const id="inertia",m=sample(id);
  const centers=m.parts.map(p=>p.at);
  for(const [j,a] of centers.entries())for(const b of centers.slice(0,j)){
    const v=a.map((x,i)=>x-b[i]);
    assert(hypot(...v)>80,"separate cart, origin, and opposite impulses");
  }
  for(const x of [0,2,4,8,10]){
    const moved=sample(id,[x,2,1]);
    close(part(moved,"glide").at[0],66+27*x);
    close(part(moved,"return").at[0],66);
  }
}
{
  const id="force-table";
  for(const [angle,x,y] of [[20,1,1],[60,2.5,3],[75,2,4]]){
    const m=sample(id,[angle,x,y]),a=part(m,"guide"),b=part(m,"lower");
    close(a.at[0],232+98*cos(angle*PI/180));
    close(a.at[2],-98*sin(angle*PI/180));
    close(b.at[0],232+10.5*x);close(b.at[2],10.5*y);
    const weight=one(m,o=>o.kind==="rod"&&o.mat==="hot"&&o.r===10);
    close(weight.b[1]-weight.a[1],5*hypot(x,y));
    close((weight.a[0]-232)*y,weight.a[2]*x);
  }
}
{
  const id="spring-series-parallel";
  for(const [mask,k]of [[0,Infinity],[5,2],[7,1.5],[15,1]])for(const f of [1,3,6,9]){
    const m=sample(id,[mask,f,1],2);
    const live=one(m,o=>o.kind==="ball"&&o.mat==="hot");
    const kept=one(m,o=>o.kind==="hoop"&&o.mat==="ray");
    close(live.at[1],153-6*f/k);close(kept.at[1],153-18/k);
  }
}
{
  // At the other lanes' finish gates the ring is still rolling.
  const id="rolling-motion";
  for(const j of [0,1,2]){
    const m=sample(id,[0,0,j]),r=part(m,"gate0");
    const rim=one(m,o=>o.kind==="hoop"&&o.mat==="violet");
    const index=one(m,o=>o.kind==="ball"&&o.mat==="ceramic");
    const travel=6*[1,.7,.75][j]*61.5;
    close(index.at[0]-rim.at[0],16*sin(travel/16));
    close(index.at[1]-rim.at[1],-16*cos(travel/16));
    assert(r.at[0]>rim.at[0]);
  }
}
{
  const id="truss-bridge";
  for(const h of [3,3.4,3.6,4])for(const wind of [-1,1]){
    const m=sample(id,[h,5,0,6,wind,3],1);
    const p=part(m,"joint");
    close(p.at[0]-50,38*6);
    close(180-p.at[1],38*h);
    const reactions=[50,430].map(x=>{
      const end=one(m,o=>o.kind==="rod"&&o.end===0&&o.b[0]===x&&o.b[2]===52);
      return (181-end.b[1])/12;
    });
    close(reactions[0]+reactions[1],6);
    close(10*reactions[1],6*6+1.5*wind*h);
  }
}
{
  const id="collision2d";
  for(const d of [-24,-18,-9,6,21]){
    const m=sample(id,[d,3]);
    const velocity=color=>{
      const r=one(m,o=>o.kind==="rod"&&o.mat===color&&o.r===1.65&&o.a[1]===124);
      const tip=one(m,o=>o.kind==="rod"&&o.mat===color&&o.end===0&&o.a[0]===r.b[0]&&o.a[2]===r.b[2]);
      return [0,2].map(i=>(tip.b[i]-r.a[i])/(.91*26));
    };
    const [u,v]=velocity("glow"),[a,b]=velocity("sun");
    close(u+a,3);close(v+b,0);close(u*a+v*b,0);
    close(u*u+v*v+a*a+b*b,9);
  }
}
{
  const id="rocket-equation",cutoff=history.get(id)[3];
  const cells=cutoff.model.forms.filter(o=>o.kind==="box"&&o.mat==="mint"&&o.at[2]===39);
  const filled=cells.reduce((s,o)=>s+o.w/30,0);
  close(filled,8*Math.exp(-250/2000)-5);
  assert(filled>2&&filled<3,"a fractional tank must remain visible");
}
{
  const id="water-rocket";
  for(let n=1;n<=9;n++){
    const tank=one(sample(id,[n,100,1,0,0],1),o=>o.kind==="box"&&o.mat==="blue"&&o.w===142);
    close(tank.w*tank.h*tank.d,PI*35**2*12*n);
  }
}
{
  const id="crumple-zone";
  for(const [a,b,r]of [[15,50,0],[20,40,1],[5,55,1],[10,50,0]]){
    const m=sample(id,[a,b,r],2);
    const index=m.forms.find(o=>o.kind==="prism"&&o.z===79);
    const force=i=>i<a?r?15:10:i<b?20:r?10:15;
    // Sum each centimetre of work and interpolate the last stroke.
    let joules=0,halt;
    for(let i=0;i<60&&halt==null;i++){
      if(joules+10*force(i)>=10000)halt=i+(10000-joules)/(10*force(i));
      joules+=10*force(i);
    }
    if(halt==null)assert.equal(index,undefined);
    else close(index.xy[0][0],69+6*halt);
  }
}
{
  const id="work-power";
  for(const [force,seconds] of [[60,1],[120,3],[180,2],[240,4]]){
    const limited=4*force/seconds>240;
    const m=sample(id,[1,3,limited?2:1,force,seconds]),tip=part(m,"schedule");
    const run=one(m,o=>o.kind==="hoop"&&o.r===9);
    close(tip.at[0],97+276*(force-60)/180);
    close(tip.at[1],24+23*(4-seconds));
    close(run.at[1],24+23*(4-Math.max(seconds,force/60)));
    assert.equal(run.mat,limited?"laser":"glow");
  }
  for(const [a,b] of [[60,180],[120,120],[120,180]]){
    const stopped=sample(id,[2,6,1,a,b],1);
    const lamp=one(stopped,o=>o.kind==="ball"&&o.at[1]===101);
    close(lamp.at[0],68+108*(a<120?0:b<180?1:2));
  }
}
{
  const id="work-energy";
  // Stop at the gate and just upstream. A zero measurement and a
  // missing sample are different outcomes on the instrument.
  for(const [a,b,d,first,second] of [[0,5,0,true,false],[0,5,1,false,false],[3,8,0,true,true],[4,6,1,true,true]]){
    const m=sample(id,[a,b,d]);
    for(const [x,measured] of [[240,first],[354,second]]){
      const led=one(m,o=>o.kind==="rod"&&o.a[1]===96&&o.a[0]===x);
      assert.equal(led.mat,measured?"mint":"red");
    }
  }
}
{
  const id="energy-track";
  for(const f of [0,1])for(const [i,u]of [.2,.3,.4,.6,.7,.8].entries()){
    const m=sample(id,[2.5,3,i,4.9,f,-1,-1],1);
    const height=(u<.5?2.5:3)*cos(PI*u)**2;
    const v=Math.sqrt(5.6**2+2*9.8*(2.5-height));
    const engaged=f&&v>=7&&v<=8;
    const weight=one(m,o=>o.kind==="rod"&&o.r===10.5);
    close((weight.a[1]+weight.b[1])/2,engaged?161:201);
    close(part(m,"hoist").at[1],161);
  }
}
{
  const id="potential";
  for(const d of [16,20])for(const n of [6,8,10,16])for(const gate of [10,30,70])for(const fired of [0,1]){
    const m=sample(id,[d,0,n,fired,gate],1),ratio=m.forms.find(o=>o.kind==="box"&&o.mat==="glow"&&o.at[1]===169);
    const E=.5*(1960/n)*(d/100)**2,K=E-.5*9.8*(d+gate)/100;
    if(fired&&K>1e-8)close(ratio.w,78*K/E);
    else assert.equal(ratio?.w||0,0);
  }
}
{
  const id="energy-forms";
  for(const fraction of [10,30,50,75,95])for(const bulb of [0,1]){
    const m=sample(id,[fraction,bulb]);
    const joules=m.forms.filter(o=>o.kind==="box"&&o.w===36&&o.at[2]===35);
    close(joules.reduce((s,o)=>s+o.h,0),70);
  }
  for(const h of [1,2,3,4])for(const t of [5,10,15])for(const bulb of [0,1]){
    const m=sample(id,[h,t,bulb],1);
    const cost=25*h+(bulb?5:10)*t,ok=cost<=100&&cost-20*h-2*t<=40;
    const crate=one(m,o=>o.kind==="box"&&o.w===39&&o.mat==="wood");
    close(crate.at[1],ok?192-34*h:192);
    close(part(m,"hook").at[1],192-34*h);
  }
}
{
  const id="table-hanger";
  for(const n of [1,5,6,8,10,15])for(const released of [0,1]){
    const m=sample(id,[n,released]);
    const mass=n/5,net=9.8*(mass-.25*(5-mass));
    const distance=mass>.3*(5-mass)&&released?.5*(net/5)*.8**2:0;
    close(part(m,"go").at[0]-38-79,48*distance);
    close(part(m,"down").at[1]-29-94,48*distance);
  }
}
{
  const id="angular-momentum";
  for(const r of [1,1.5,2])for(let i=0;i<8;i++){
    const m=sample(id,[r,i,1]);
    const [x,,z]=part(m,"azimuth").at;
    const mark=m.forms.find(o=>o.kind==="ball"&&o.mat==="hot"&&o.r===8);
    const X=x+4*z/(r*r),Z=z-4*(x-275)/(r*r);
    if(X<30||X>431||Z< -99||Z>99)assert(!mark,"off-table position cannot be a hit");
    else{
      close(mark.at[0],X);close(mark.at[2],Z);
      close((X-x)*(x-275)+(Z-z)*z,0);
    }
    close(hypot(X-x,Z-z)*r,160);
  }
}
{
  const id="vertical-circle";
  for(const r of [.64,.7,.81,1,1.2])for(const v of [5,5.6,6.3,7,8]){
    const m=sample(id,[r,v,2]),R=r*73;
    const loose=m.forms.find(o=>o.kind==="ball"&&o.mat==="red"&&o.r===5);
    if(v*v/r<49-1e-8){
      assert(loose);
      const [x,y]=loose.at;
      close(hypot(x-193,y-112),R);
      const projectedG=9.8*(y-112)/R;
      const speed2=v*v-2*r*(9.8-projectedG);
      close(Math.min(speed2,speed2+r*projectedG),0);
    }else assert.equal(loose,undefined);
  }
  for(const [hi,ok]of [[7.22,true],[7.225,false]]){
    const m=sample(id,[1,7.15,1,hi],1);
    const led=one(m,o=>o.kind==="ball"&&o.at[0]===359&&o.at[1]===143);
    assert.equal(led.mat,ok?"glow":"laser");
  }
}
{
  const id="rotation-dynamics";
  for(const mask of [0,6,17,33]){
    const m=sample(id,[mask]),rings=m.forms.filter(o=>o.kind==="hoop"&&o.mat==="glow");
    assert.equal(rings.length,mask?2:0);
    for(const [i,p]of m.parts.entries()){
      close(hypot(p.at[0]-236,p.at[2]),i===1||i===2?39:78);
      close(p.at[1],mask&1<<i?92:109);
    }
  }
  for(const [r,s,a]of [[1,2,0],[1.5,1.25,45],[2.5,.75,-90]]){
    const m=sample(id,[33,r,s,a,1],2);
    const [u,,v]=part(m,"arm").at;
    close(hypot(u-174,v),36*s);close(hypot(part(m,"sleeve").at[0]-174),36*r);
    const d=one(m,o=>o.kind==="rod"&&o.a[0]===371&&o.a[1]===99);
    const angle=Math.atan2(d.b[0]-371,-29-d.b[2]);
    const speed=7*(angle+2.25)/4.5;
    close((1+2*r*r+s*s)*speed,9*2);
  }
}
{
  const id="cavendish-balance";
  for(const d of [-1,1]){
    const m=sample(id,[d,0,0]);
    const [,mirror,sensor]=one(m,o=>o.kind==="path"&&o.mat==="laser").points;
    const turn=Math.atan2(mirror[0]-sensor[0],sensor[2]-mirror[2]);
    close(turn*1e6,14*d);
    close((part(m,"log").at[0]-236)/11,2+turn*5e5);
  }
}
{
  const id="kepler-orbits";
  for(const [p,q] of [[1,4],[1.5,3.5],[3,5],[1,8]]){
    const m=sample(id,[p,q,90,90]);
    const path=one(m,o=>o.kind==="path"&&o.mat==="blue");
    for(const [x,y,z]of path.points){
      close(hypot(x-173,y-123,z)+hypot(x-173-19*(q-p),y-123,z),19*(p+q));
    }
    const marks=m.forms.filter(o=>o.kind==="rod"&&o.mat==="chalk"&&o.r===2);
    assert.equal(marks.length,22);
    for(const [j,{a,b}] of marks.entries()){
      const [x,y]=a.map((v,i)=>(v+b[i])/2);
      const t=(j<11?j+1:j+2)*PI/12,e=(q-p)/(p+q);
      let E=Math.atan2((y-123)/(9*Math.sqrt(p*q)),(173+19*(q-p)/2-x)/(19*(p+q)/2));
      if(E<0)E+=2*PI;
      close(E-e*sin(E),t);
    }
  }
}
{
  const id="satellite-orbit";
  for(const [p,q]of [[.6,.6],[.95,.83],[1.2,1.2]]){
    const m=sample(id,[p,q,1]);
    const earth=one(m,o=>o.kind==="ball"&&o.mat==="blue");
    close(earth.r,6371*.006);
    const fire=part(m,"kick"),coast=part(m,"round");
    close(fire.at[0],224-7000*.006);
    close(fire.at[1],123-40*p);close(fire.at[2],-30*p);
    const mu=398600,v0=Math.sqrt(mu/7000)+p;
    const R=(coast.at[0]-224)/.006;
    close((v0*v0/2-mu/7000),((v0*7000/R)**2/2-mu/R));
    close(coast.at[1],123+40*q);close(coast.at[2],30*q);
  }
}
{
  const id="conical-pendulum";
  for(const d of [-.18,.19,.35])for(const l of [.7,.86,1.2]){
    const m=sample(id,[l,4,d],1),s=part(m,"seat"),p=part(m,"anchor");
    close(p.at[1],48+86*d);
    close(hypot(s.at[0]-p.at[0],s.at[1]-p.at[1]),86*l);
    close((s.at[1]-p.at[1])*16/86,9.8);
  }
}
console.log("mechanics appearance:",history.size,"models",frames,"frames",guides,"projected controls");
