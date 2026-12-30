/* Standalone: node tools/tests/mech-measure-test.js */
"use strict";
const fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const assert=require("node:assert/strict");
const dir=path.resolve(__dirname,"../../js/missions");
const count=72;
const ctx=vm.createContext({window:{}});
for(const file of ["engine","mech","spatial","measure-mech-kit",...Array.from({length:Math.ceil(count/24)},(_,i)=>"measure-mech-"+(i+1))])
  vm.runInContext(fs.readFileSync(path.join(dir,file+".js"),"utf8"),ctx,{filename:file+".js"});
const PL=ctx.window.ProbeLab,B=PL.spatial;
const {PI,sin,cos,tan,sqrt,abs,min,max,exp,log,hypot,atan2,round,floor}=Math;
const near=(a,b)=>assert.ok(abs(a-b)<1e-6,"expected "+b+", got "+a);
const same=(p,q)=>p&&q&&p.every((v,i)=>abs(v-q[i])<1e-6);
const rad=a=>a*PI/180;
function find(f,kind,mat,p){
  return f.find(g=>g.kind===kind&&g.mat===mat&&(!p||[g.at,g.a,g.b,...(g.points||[])].some(a=>same(a,p))));
}
function hit(f,kind,mat,p){
  const g=find(f,kind,mat,p);
  assert.ok(g,"missing "+mat+" "+kind+" at "+p);return g;
}
// Distances, signs, scaling and boundary conditions checked against
// rendered geometry, separately from the equation in the case file.
const calibration={
  "uniform-accel":(q,f)=>{
    const s=q.x*q.t,d=24-1.5*(s-4)**2;
    hit(f,"ball","glow",[76+12*d,115,0]);
    if(q.show&&s===4)hit(f,"hoop","glow",[364,103,11]);
  },
  "freefall":(q,f)=>{
    const r=q.show?min(q.t*2.65/q.ys[0],1):0;
    hit(f,"ball","sun",[181,196-39*q.x*(1-r*r),0]);
  },
  "projectile":(q,f)=>{
    const a=rad(q.x),time=28*sin(a)*q.t/9.8;
    hit(f,"ball","chalk",[68+16*14*cos(a)*time,183-16*(14*sin(a)*time-4.9*time*time),15]);
  },
  "relative-motion":(q,f)=>{
    const a=rad(q.z),s=60/(q.x*cos(a));
    if(q.show)near(s,q.ys[0]);
    hit(f,"box","ceramic",[247+3*q.t*s*(3-q.x*sin(a)),94,69-180*q.t]);
  },
  "ticker-tape":(q,f)=>{
    const dots=f.filter(g=>g.kind==="rod"&&g.mat==="red"&&g.r===2.1);
    assert.equal(dots.length,q.show?max(0,floor(5*q.t)-3):0);
    if(q.show&&q.t===1)near((dots[1].a[0]-dots[0].a[0])/2.65,q.ys[0]);
  },
  "measurement-error":(q,f)=>{
    hit(f,"box","glow",[52+3.42*q.x,165,33]);
    if(q.show)hit(f,"box","sun",[130+90*q.t*(q.ys[0]-q.x),60,-11]);
    else assert.ok(!find(f,"box","sun"));
  },
  "terminal-velocity":(q,f)=>{
    const b=[.6,.02,1,.2][q.i],v=sqrt(9.8*[1.2,.1,1,.6][q.i]/b);
    const p=hit(f,"hoop","chalk",[64+94*q.i,67+12*q.t*v,0]);near(p.r**2,37**2*b);
  },
  "motion-sensor":(q,f)=>{
    const x=82+34*(q.show?q.ys[0]*340/2000:2);
    hit(f,"box","steel",[x+5,124,0]);
    if(q.show)hit(f,"ball","chalk",[82+(x-82)*(1-abs(2*q.t-1)),q.t<.5?108:145,0]);
  },
  "reaction-time":(q,f)=>{
    const end=.8+q.x/5,u=end*q.t;
    const d=u<.8?u*q.x:.8*q.x+q.x**2/10-2.5*(end-u)**2;
    hit(f,"box","hot",[73+5.3*d,144,0]);
    if(q.show&&q.t===1)near(d,q.ys[0]);
  },
  "chase-and-meet":(q,f)=>{
    const t=q.x*q.t,p=hit(f,"box","mint",[50+3.16*(16+t*t),135,-25]),a=hit(f,"box","hot",[50+31.6*t,135,75]);
    if(q.show&&q.t===1)near((p.at[0]-a.at[0])/3.16,q.ys[0]);
  },
  "vernier-micrometer":(q,f)=>{
    const v=q.x+.02*q.z;
    hit(f,"box","glow",[47+6.4*v,112,13.3]);
    hit(f,"box","sun",[47+6.4*(v+.98*q.z),100,16]);
    if(q.show&&q.t>0)near(hit(f,"box","mint").w,6.4*q.t*q.ys[0]);
  },
  "inertia":(q,f)=>{
    const u=q.x*q.t,a=hit(f,"box","blue",[66+9.55*6*u,138,-49]),b=hit(f,"box","hot",[66+9.55*(6*u-u*u/2),138,48]);
    near((a.at[0]-b.at[0])/9.55,u*u/2);
    if(q.show&&u===6)hit(f,"hoop","sun",[66+9.55*18-12,114,48]);
  },
  "newton2":(q,f,p)=>{
    near(p.find(g=>g.key==="x").at[0]-291,8.5*q.x);
    if(q.show){
      if(q.x===2)hit(f,"hoop","sun",[205,67,5]);
      else hit(f,"rod","sun",[205+15*q.ys[0],67,5]);
    }
  },
  "incline":(q,f)=>{
    const a=rad(q.x),n=2*9.8*cos(a),b=9.8*sin(a)-q.z*n/2,s=.7*q.t,u=176-33*(s*1.2+b*s*s/2);
    hit(f,"box","wood",[53+u*cos(a)-17*sin(a),193-u*sin(a)-17*cos(a),0]);
    if(q.show){near(q.ys[1],n);near(q.ys[0],b);}
  },
  "incline-applied-force":(q,f)=>{
    const force=9.8-q.x;
    assert.ok(abs(force)<=.5*19.6*cos(PI/6));
    if(q.show&&force){
      const u=112+4*force;
      hit(f,"rod","laser",[52+u*cos(PI/6)-23,198-u*.5-46*cos(PI/6),0]);
    }else if(q.show)hit(f,"hoop","laser");
  },
  "table-hanger":(q,f)=>{
    const a=q.x<=1.6?0:(q.x*9.8-4*9.8*.3)/(4+q.x),d=26*a*q.t**2;
    hit(f,"box","mint",[122+d,46,0]);
    hit(f,"box","sun",[366,157+d-16*q.x,23]);
  },
  "rope-over-edge":(q,f,p)=>{
    const a=p.find(v=>v.key==="x").at,b=p.find(v=>v.key==="z").at;
    near(331-a[0]+b[1]-57,37*q.x);
    assert.equal(f.filter(v=>v.kind==="ball").length,q.x+1);
    if(q.show&&q.t>0)hit(f,"rod","glow",[361,57+17*9.8*q.z/q.x*q.t,12]);
  },
  "friction":(q,f)=>{
    const mu=q.x<=9.8?q.x:2*.3*9.8,d=17*(q.x-mu)/2*q.t**2;
    hit(f,"box","mint",[230+d,145,0]);
    if(q.show)hit(f,"rod","laser",[230+d-9*mu,166,31]);
  },
  "wall-friction":(q,f)=>{
    hit(f,"box","mint",[270,100+(q.x<49?42*q.t*q.t:0),0]);
    if(q.show&&q.t>0)near(hit(f,"box","red").h,5.8*.4*q.x*q.t);
  },
  "stacked-block-friction":(q,f)=>{
    assert.equal(f.filter(g=>g.kind==="box"&&g.mat==="wood").length,q.x);
    if(q.show&&q.t>0){
      const req=q.x*q.z/(q.x+3);
      hit(f,"rod",req<=.4*9.8*q.x?"glow":"laser",[233+7*req*q.t,147,34]);
    }
  },
  "two-rope-equilibrium":(q,f)=>{
    if(!q.show)return;
    const [a,b]=q.ys;
    near(a*cos(rad(q.x)),b*cos(rad(q.z)));
    near(a*sin(rad(q.x))+b*sin(rad(q.z)),39.2);
    if(q.t>0)hit(f,"rod","glow",[236-2*a*q.t*cos(rad(q.x)),155-2*a*q.t*sin(rad(q.x)),10]);
  },
  "conveyor-friction":(q,f)=>{
    const u=q.x-3,res=max(abs(u)-3*q.t,0);
    const heat=u*u-res*res;
    const d=(u<0?-1:1)*heat/6;
    hit(f,"box","wood",[96+60*(3*q.t+d),124,0]);
    if(q.show&&q.t===1)near(heat,q.ys[0]);
  },
  "atwood":(q,f)=>{
    const d=3.5*(2*q.x-10)*q.t**2;
    hit(f,"rod","dark",[148,164+d,0]);hit(f,"rod","dark",[256,164-d,0]);
    assert.equal(f.filter(g=>g.kind==="rod"&&g.r===20).length,10);
    if(q.show)near(q.ys[0],q.x*(9.8-.98*(2*q.x-10)));
  },
  "newton3":(q,f)=>{
    for(const g of f.filter(g=>g.kind==="rod"&&[4.3,4.4].includes(g.r)))near(hypot(...g.a.map((v,j)=>v-g.b[j])),27);
    const u=q.t/.45,d=9*(u<=1?u*u:2*u-1);
    const a=[90/60,100/80,80/40,60/75][q.i];
    hit(f,"ball","ceramic",[205-a*d,64,0]);
    if(q.show&&u>1)assert.ok(!find(f,"rod","sun",[232,33,0]));
  },
  "torque-equilibrium":(q,f)=>{
    hit(f,"box","hot",[178+184*q.x,108,0]);
    if(q.show){
      const a=-PI/2+q.ys[0]*q.t/40*1.32*PI;
      hit(f,"rod","glow",[271+44*.88*cos(a),50+44*.88*sin(a),4.5]);
    }
  },
  "force-table":(q,f)=>{
    if(q.show){
      const a=3+[-1,0,-.6][q.i]*q.z,b=-4+[0,1,.8][q.i]*q.z;
      near(hypot(a,b),q.ys[0]);
      if(!q.ys[0])hit(f,"hoop","glow",[237,78,0]);
      else if(q.t)hit(f,"rod","glow",[237+18*q.t*a,78,18*q.t*b]);
    }
  },
  "hookes-law":(q,f)=>{
    if(q.show&&q.t===1)hit(f,"rod","sun",[253,51+5*q.ys[0],10]);
    if(!q.show)assert.ok(!find(f,"rod","sun"));
    assert.equal(f.filter(g=>g.kind==="rod"&&g.mat==="brass"&&g.r===20).length,q.x);
  },
  "apparent-weight":(q,f)=>{
    if(!q.show)return;
    const s=.7*q.t,a=q.ys[0]/50-9.8;
    const y=146-9*([3,-3,-3,3,3][q.i]*s+a*s*s/2);
    hit(f,"box","mint",[177,y-8,0]);
    hit(f,"rod","glow",[220,y-11-.135*q.ys[0],12]);
  },
  "spring-series-parallel":(q,f)=>{
    const d=q.x===0?10+600/q.z:q.x===1?600/(60+q.z):600/q.z;
    const u=[168,273,387][q.i];
    hit(f,"box","steel",[u,90+q.t*d*2.05,0]);
    if(q.x===0)hit(f,"coil","mint",[168,59+20.5*q.t,0]);
  },
  "rolling-motion":(q,f)=>{
    const d=q.show?278*min(1,3.2*q.t/q.ys[0])**2:0,a=rad(q.x);
    const X=328+(d-278)*cos(a)+20*sin(a),Y=186+(d-278)*sin(a)-20*cos(a);
    hit(f,"rod","mint",[X+15*cos(d/20),Y+15*sin(d/20),20]);
    if(q.t===1)near(d,278);
  },
  "lever-machine":(q,f,p)=>{
    const a=p.find(v=>v.key==="x").at;
    near(hypot(326-a[0],91-a[1])/57,q.x);
    near(a[1]-91,1.5*q.t*q.x*q.z);
    if(q.show)near(q.ys[0]*q.ys[1],360*q.z);
  },
  "pulley-system":(q,f)=>{
    const n=[2,6,3,1,4][q.i];
    hit(f,"box","steel",[230,153-58*q.t/n,0]);
    const p=f.find(g=>g.kind==="path"&&g.mat==="ceramic").points;
    near(p[0][1],n%2?153-58*q.t/n:24);near(p.at(-1)[1],79+58*q.t);
    if(q.show)near(q.ys[0]*n*.82,[240,600,480,150,360][q.i]);
  },
  "contact-pressure":(q,f)=>{
    const b=hit(f,"box","brass");
    near(b.w*b.h*b.d,200*8**3);near(b.w*b.d,q.x*64);
    if(q.show&&q.t>=.25){
      assert.equal(f.filter(v=>v.kind==="box"&&v.w===6.8).length,q.x);
      hit(f,"box","glow",[142+q.z*10/q.x,176,121]);
    }
  },
  "truss-bridge":(q,f)=>{
    hit(f,"box","steel",[237,143,0]);
    near(hit(f,"box","steel",[237,143,0]).w/40,q.x/2);
    if(q.show)hit(f,"rod",q.x>12?"laser":"sun",[237,74-24*(1-q.t),35]);
  },
  "incline-friction-coefficient":(q,f)=>{
    const a=rad(q.x),l=175-108*q.t*q.t*(q.show?q.ys[0]:0);
    hit(f,"box","blue",[50+l*cos(a)-17*sin(a),189-l*sin(a)-17*cos(a),0]);
  },
  "collision":(q,f)=>{
    const gap=q.t<=.5?138*(1-2*q.t):138*(2*q.t-1)*q.x;
    hit(f,"box","mint",[206-gap,140,0]);hit(f,"box","hot",[264+gap,140,0]);
    if(q.show&&q.t===1)hit(f,"box","glow",[113+15*(4*q.x)**2,187,42]);
  },
  "momentum-cons":(q,f)=>{
    const m=2+q.x,u=m*q.z/(m+4);
    const p=q.t<.4?213-(.4-q.t)*65*q.z:213+(q.t-.4)*65*u;
    hit(f,"box","mint",[p,161,0]);hit(f,"box","hot",[max(213,p)+65,161,0]);
    assert.equal(f.filter(g=>g.kind==="box"&&g.mat==="wood").length,6);
    if(q.show)near(.5*m*q.z**2-.5*(4+m)*u*u,q.ys[1]);
  },
  "impulse":(q,f)=>{
    const T=q.z*q.t,j=q.t<=.5?q.x*T*T/q.z:q.x*q.z*.5-q.x*(q.z-T)**2/q.z;
    if(q.show)hit(f,"box","glow",[382+10*(5-j/2),62,8]);
    if(q.t===1){
      near(q.ys[0],5-j/2);
      hit(f,"box","mint",[94+27*q.z*(5+q.ys[0])/2,168,0]);
    }
  },
  "collision2d":(q,f)=>{
    const a=hit(f,"ball","red").at,b=hit(f,"ball","chalk").at;
    assert.ok(hypot(a[0]-b[0],a[2]-b[2])>=36-1e-7);
    if(q.t===1){
      const v=5*q.x,w=5*sqrt(1-q.x**2);
      near(v*v+w*w,25);near(abs(v-w),q.ys[0]);
    }
  },
  "recoil":(q,f)=>{
    const s=q.show?q.ys[0]*q.t:0;
    hit(f,"box","blue",[153-32*s,136,0]);
    hit(f,"ball","hot",[222+32*q.x*q.t,116,0]);
    if(q.show)hit(f,"box","ray",[221-6*32*s,184,43]);
  },
  "ballistic-pendulum":(q,f)=>{
    if(q.t===1){
      const m=q.x/1000,v=sqrt(.4/m)*m/(m+.2),h=100*v*v/19.6;
      near(h,q.ys[0]);
      hit(f,"box","sun",[377,190-48*h,16]);
      near(hit(f,"box","mint").at[1],180-145*h/20);
    }
  },
  "center-of-mass":(q,f)=>{
    const a=hit(f,"prism","hot").xy[1][0];
    if(q.show&&q.t===1)near(3*(a-61),q.x*(411-a));
  },
  "force-time-profile":(q,f)=>{
    if(!q.show)return;
    const a=hit(f,"path","mint").points;
    let area=0;
    for(let i=1;i<a.length;i++)area+=(a[i][0]-a[i-1][0])*(302-a[i][1]-a[i-1][1])/2;
    near(area/275,30);
  },
  "rocket-equation":(q,f)=>{
    const mass=1-q.t*q.x/100;
    if(q.show&&q.t>0){
      const u=hit(f,"rod","mint").a[0]-39;
      const dv=-2*log(mass);
      hit(f,"rod","ray",[u+34*dv,40,0]);
      near(u,156+78*(2*q.t-100*mass*dv/q.x));
    }
  },
  "multistage-rocket":(q,f)=>{
    if(q.t===1){
      const a=2*log(q.x),b=3*log(q.z);
      near(a+b,q.ys[0]);near(b-a,q.ys[1]);
      hit(f,"rod","sun",[59+58*(a+b),127,13]);
    }
  },
  "water-rocket":(q,f)=>{
    const s=q.show?q.ys[0]:0;
    hit(f,"rod","mint",[188,81-73*s*q.t*q.t,0]);
    if(q.show)assert.ok(s===0||s===1);
  },
  "crumple-zone":(q,f)=>{
    const time=q.z*q.t,d=14*time-.5*(14/q.z)*time*time;
    hit(f,"box","steel",[120+98*d,157,0]);
    if(q.show)hit(f,"rod","laser",[408-.86*.014*q.x/q.z,37,32]);
  },
  "skateboard-push":(q,f)=>{
    const t=q.x*q.t,d=38*75*t*t;
    hit(f,"box","mint",[206-d/60,164,0]);
    hit(f,"box","hot",[282+d/q.z,164,0]);
    if(q.show&&t>0)hit(f,"rod","ray",[202+22*(150*t/60+150*t/q.z),190,33]);
  },
  "work-power":(q,f)=>{
    const v=[1,1,1.5,2,2.5,3][q.i],a=rad([0,30,45,60,45,60][q.i]);
    hit(f,"box","mint",[118+59*v*q.t,147,0]);
    if(q.show){near(q.ys[0],20*v*cos(a));hit(f,"rod","laser",[85+59*v*q.t-72*cos(a),148,23]);}
  },
  "work-energy":(q,f)=>{
    const d=q.x*q.t;
    hit(f,"box","mint",[80+35*d,132,0]);
    if(q.show)hit(f,"box","glow",[80+10*(5+(10+10-2*d)*d/2),193,25]);
  },
  "energy-track":(q,f)=>{
    if(q.t===1){
      const v=min(1,(q.x-.5)/3),a=v===1?0:-atan2(96,127);
      hit(f,"box","blue",[247+127*v+18*sin(a),190-96*v-18*cos(a),0]);
      hit(f,"box","glow",[406,190-32*(q.x-.5),15]);
    }
  },
  "potential":(q,f)=>{
    const g=9.8,energy=q.x*q.z*q.z/2;
    assert.ok(energy>g*q.z);
    if(q.t===1){
      hit(f,"box","steel",[207,186-.8*118,0]);
      hit(f,"ball","glow",[344,190-17*energy/g,18]);
    }
  },
  "conservative":(q,f)=>{
    const seg=f.filter(g=>g.kind==="rod"&&g.mat==="brass"&&g.r===4);
    assert.equal(seg.length,2);
    for(const l of seg)near(hypot(...l.a.map((v,j)=>v-l.b[j])),46*q.x/2);
    near(hit(f,"box","mint").at[1],164-92*q.t);
  },
  "work-angle":(q,f)=>{
    if(q.show){
      const w=48*3*q.t*cos(rad(q.x));hit(f,"box","glow",[228+w,199,38]);
      if(q.x===90)hit(f,"hoop","glow");
    }
  },
  "power-lab":(q,f)=>{
    const n=[8,3,10,4,6][q.i],T=[4,2,5,2,8][q.i];
    assert.equal(f.filter(g=>g.kind==="box"&&g.mat==="wood").length,n);
    hit(f,"box","mint",[172,163-84*min(1,q.t*8/T),0]);
    if(q.show)near(q.ys[0]*T,n*[60,90,50,80,120][q.i]);
  },
  "friction-thermal":(q,f)=>{
    if(q.t<.8)assert.ok(!find(f,"box","sun"));
    if(q.t===1){
      hit(f,"box","sun",[105+25*q.ys[0],45,-15]);
      hit(f,"box","wood",[61+37*q.x,129,0]);
    }
  },
  "energy-forms":(q,f)=>{
    if(!q.show)return;
    const u=282+.128*q.x*q.z*q.t/100,v=282+.128*q.x*(1-q.z/100)*q.t;
    hit(f,"box","sun",[u,73,9]);hit(f,"box","laser",[v,139,9]);
    near(q.ys[0]+q.ys[1],q.x);
  },
  "simple-machine-efficiency":(q,f)=>{
    const h=(500-5*q.x)*q.t/147;
    hit(f,"box","glow",[248,157-31*h,11]);
    if(q.show&&q.t===1)near(q.ys[0],h);
  },
  "hydroelectric-power":(q,f)=>{
    const water=hit(f,"box","water");
    near(174-(water.at[1]-water.h/2),2.25*q.z);
    if(q.show)near(q.ys[0],.82*1000*9.8*q.x*q.z/1000);
  },
  "wind-turbine":(q,f)=>{
    const radius=[8,16,12,10,6][q.i],v=[12,6,10,8,14][q.i];
    near(hit(f,"hoop","steel",[256,93,14]).r,5.1*radius);
    if(q.show)near(q.ys[0],.38*1.2*PI*radius**2*v**3/2000);
  },
  "loop-track":(q,f)=>{
    if(q.t===1){
      const c=q.x<1?(2-5*q.x)/3:-1;
      hit(f,"ball","hot",[239+58*sqrt(max(0,1-c*c)),131+58*c,0]);
      near(q.ys[0],24.5*(q.x-1));
    }
  },
  "circular":(q,f,p)=>{
    const stops=p.find(g=>g.key==="x").points;
    assert.ok(!same(stops[0].slice(0,3),stops.at(-1)));
    if(q.t===1){
      const a=rad(q.x);
      near(4*hypot(cos(a)-1,sin(a)),q.ys[0]);
      hit(f,"rod","glow",[349+57*cos(a),100-57*sin(a),11]);
    }
  },
  "centripetal":(q,f)=>{
    const a=q.z*q.t*2;
    hit(f,"ball","mint",[185+151*q.x*cos(a),74,151*q.x*sin(a)]);
    if(q.show)near(q.ys[0]*.0098,.049*q.z*q.z*q.x);
  },
  "angular-momentum":(q,f,p)=>{
    const a=p.find(g=>g.key==="x").at;
    const ball=hit(f,"ball","hot").at;
    near(hypot(ball[0]-173,ball[2])+a[1]-123,114);
    if(q.show)near(q.ys[0]*q.x*q.x,18);
  },
  "rotation":(q,f)=>{
    const T=q.t*q.z,a=.25*q.x*T*T;
    hit(f,"rod","mint",[137+70*cos(a),110+70*sin(a),6]);
    if(q.show){
      hit(f,"ball","sun",[267+58*T,149-3*q.x*T,12]);
      assert.equal(f.filter(g=>g.kind==="path"&&g.mat==="glow").length,Math.ceil(a/(2*PI)));
    }
  },
  "vertical-circle":(q,f)=>{
    const R=[1,.5,1.5,.8,2][q.i],V=[8,6,9,8,10][q.i];
    const ball=hit(f,"ball","hot").at;
    near(hypot(ball[0]-181,ball[1]-113),43*R);
    if(q.show){near(q.ys[0],.2*(V*V/R+9.8));assert.ok(V*V>49*R);}
    if(q.t===.5)near(ball[1],113-43*R);
  },
  "banked-curve":(q,f)=>{
    const a=rad(q.x),b=-.44+.88*q.t,p=hit(f,"box","blue");
    near(p.roll,-a);near(p.yaw,-b);
    if(q.show)near(abs(9.8*sin(a)-14**2/40*cos(a)),q.ys[0]);
  },
  "rotation-dynamics":(q,f)=>{
    const a=q.show?2*PI*min(1,7.2*q.t/q.ys[0])**2:0;
    hit(f,"rod","mint",[155+49*sin(a),124-49*cos(a),32]);
    if(q.t===1)near(a,2*PI);
  },
  "cavendish-balance":(q,f)=>{
    const d=[.2,.3,.4,.4,.5,.6][q.i],u=showAngle(q);
    function showAngle(v){return v.show?v.ys[0]*1e-6*v.t:0;}
    const a=hit(f,"ball","brass",[252,90,-145*d]),b=hit(f,"ball","mint",[170+82*cos(u),90,-82*sin(u)]);
    assert.ok(abs(a.at[2]-b.at[2])>a.r+b.r);
    if(q.show)near(q.ys[0]*d*d,.8*[10,20,30,40,60,80][q.i]);
  },
  "kepler-orbits":(q,f)=>{
    if(!q.show)return;
    const a=q.x,e=q.z,b=a*sqrt(1-e*e),P=q.ys[0];
    near(P*P,a**3);near(q.ys[1],a*(1-e));
    const [u,,v]=hit(f,"ball","chalk").at;
    const E=atan2(-v/(64*b),(182-u)/(64*a)),mean=2*PI*min(1,2.9*q.t/P);
    near(sin(E-e*sin(E)),sin(mean));near(cos(E-e*sin(E)),cos(mean));
  },
  "satellite-orbit":(q,f)=>{
    const a=hit(f,"box","hot"),v=[10,7,8,4,3][q.i],r=(a.at[0]-85)/.0076;
    assert.ok(a.at[0]-a.w/2>85+.0076*6371);
    if(q.show)hit(f,"box","glow",[243+3.22*q.t*(.5*v*v-398600/r),187,16]);
  },
  "conical-pendulum":(q,f)=>{
    const p=hit(f,"ball","mint").at;
    near(hypot(p[0]-183,p[1]-46,p[2]),135);
    if(q.show)near((p[1]-46)*.8/135,min(.8,9.8/q.x**2));
  }
};
assert.deepEqual([...B.models.keys()],Array.from(PL.cases.keys()).slice(0,count).map(id=>"measure-"+id));
assert.deepEqual(Object.keys(calibration),Array.from(PL.cases.keys()).slice(0,count));
const controls=new Map(["x","z","xz"].map(key=>[key,{kind:"drag"}]));
function data(m,v,n){
  const {i,j,x,z,ys}=PL.read(m,v,n);
  return {i,j:PL.two(m)?j:0,x,z:PL.two(m)?z:null,ys};
}
const palette=new Set("steel chrome dark slate rubber ceramic copper brass wood mint hot blue red violet chalk glass water haze smoke glow laser sun ray uv".split(" "));
const xyz=p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite);
const signatures=new Set();
let total=0,readings=0;
function build(m,q){
  const model=B.build("measure-"+m.id,{state:{base:q,prior:[]},controls});
  const {parts,forms,camera}=model;
  assert.ok(forms.length>=8&&parts.length>=2&&parts.length<=6);
  assert.ok(xyz(camera.at)&&[camera.az,camera.el,camera.span].every(Number.isFinite));
  const keys=new Set();
  for(const p of parts){
    assert.ok(p.label&&xyz(p.at));
    if(p.key){assert.ok(!keys.has(p.key),"duplicate "+p.key);keys.add(p.key);}
    if(p.kind){
      assert.ok(["slide","pad"].includes(p.kind));assert.ok(p.points.length>=2);
      assert.ok(p.points.every(a=>a.length===5&&a.every(Number.isFinite)));
      // Project to phone size and invert every stop. The browser separately
      // fits the camera to the actual meshes at the chosen viewport size.
      const a=rad(camera.az),b=rad(camera.el);
      const project=([x,y,z])=>[.5+((x-240)*cos(a)-z*sin(a))/530,
        .5+((y-120)*cos(b)+((x-240)*sin(a)+z*cos(a))*sin(b))/310,0,1];
      const guide=B.guide(p,project,288,164);assert.ok(guide,"short axis "+p.key);
      if(p.kind==="slide"){
        assert.ok(p.key==="x"||p.key==="z");
        const values=q[p.key+"s"];assert.equal(p.points.length,values.length);
        p.points.forEach((a,i)=>{
          const [x,y]=guide.track[i];assert.equal(a[3],i);assert.equal(a[4],0);
          assert.equal(guide.read(x-guide.start.x,y-guide.start.y).value[0],i,"off stop "+p.key+i);
        });
        assert.ok(same(p.at,p.points[p.key==="x"?q.i:q.j]),"current stop "+p.key);
      }
    }
  }
  assert.ok(keys.has("read"));
  for(const a of PL.two(m)?["x","z"]:["x"]){
    assert.ok(keys.has(a)||keys.has("xz")||q[a+"s"].every((_,i)=>keys.has(a+i)),"missing axis "+a);
  }
  for(const g of forms){
    assert.ok(palette.has(g.mat),"unknown "+g.mat);
    for(const key of Object.keys(g))if(key!=="kind"&&key!=="mat"){
      const p=g[key];if(Array.isArray(p))assert.ok(p.flat().every(Number.isFinite),key);else assert.ok(Number.isFinite(p),key);
    }
  }
  calibration[m.id](q,forms,parts);
  total++;return model;
}
for(const id in calibration){
  const m=PL.cases.get(id),n=PL.count(m),samples=m.kind==="B"?PL.variants(m):1;
  const settings={xs:m.xs.map(a=>a.n),zs:PL.two(m)?m.zs.map(a=>a.n):[]};
  const blind=[];
  signatures.clear();
  for(let v=0;v<samples;v++)for(let a=0;a<n;a++){
    const cur=data(m,v,a),pin=data(m,v,(a+n-1)%n);
    const frame=(show,t=0,reference=null)=>build(m,{...settings,...cur,ys:show?cur.ys:null,show,t,reference});
    try{
      const pending=frame(false);
      if(v===0){
        const sig=JSON.stringify(pending.forms);assert.ok(!signatures.has(sig),"two setup poses are identical");signatures.add(sig);
        blind[a]=JSON.stringify(pending);
      }else assert.equal(JSON.stringify(pending),blind[a],"sealed sample leaked");
      frame(false,0,pin);
      const initial=frame(true,0);
      frame(true,.25);
      const mid=frame(true,.5);
      frame(true,.75,pin);
      const end=frame(true,1),pinned=frame(true,1,pin);
      assert.ok(JSON.stringify(mid.forms)!==JSON.stringify(end.forms)||JSON.stringify(initial.forms)!==JSON.stringify(end.forms),"no playback");
      assert.ok(JSON.stringify(end.forms)!==JSON.stringify(pending.forms),"empty result");
      assert.ok(JSON.stringify(pinned.forms)!==JSON.stringify(end.forms),"missing reference");
      readings++;
    }catch(e){throw new Error(id+" / sample "+v+" / "+a,{cause:e});}
  }
}
console.log("Mechanics measuring benches: "+count+" cases, "+readings+" readings, "+total+" builds");
