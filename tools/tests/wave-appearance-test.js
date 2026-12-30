/* Physical calibration of the moving 3D rigs. Run from the site root:
   node tools/tests/wave-appearance-test.js
   Values below come from the lesson units and the engraved scales.
   No screenshots, catalog assets, storage or renderer are required. */
"use strict";
const a=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const ctx=vm.createContext({window:{}});
for(const f of ["engine","scene","studio","spatial","wave-studio","wave-solids"]){
  vm.runInContext(fs.readFileSync("js/missions/"+f+".js","utf8"),ctx,{filename:f});
}
const {studio:S,spatial:B}=ctx.window.ProbeLab;
const {abs,sin,cos,sqrt,PI,hypot}=Math,rad=d=>PI*d/180;
function eq(x,y,tol=1e-8){
  a(Number.isFinite(x)&&Number.isFinite(y)&&abs(x-y)<tol,x+" ≠ "+y);
}
const sum=(forms,pick)=>forms.reduce((s,f)=>s+pick(f),0);
const sides=[-1,1];
const inspected=new Set();
let examples=0,probes=0;
// Use actual stage frames to supply the switches, locks and prior readings.
// Only the variables under test are changed, in an independent state.
function lab(id,stage=0){
  inspected.add(id);
  const spec=S.labs.get(id),history=S.history(spec,spec.example);
  const start=history.find(q=>q.state.prior.length===(stage<0?spec.stages.length-1:stage)).state;
  return base=>{
    probes++;
    const state={base,prior:start.prior};
    return B.build(id,S.frame(spec,state)).forms;
  };
}
for(const [id] of B.models){
  const spec=S.labs.get(id),path=S.history(spec,spec.example);
  a.equal(path.length,spec.example.length+1,id+" incomplete history");
  a(S.frame(spec,path.at(-1).state).won,id+" example");
  for(const {state} of path){
    const frame=S.frame(spec,state),m=B.build(id,frame);
    a(m.forms.length&&m.parts.length,id);
    for(const part of m.parts)if(part.kind){
      a.equal(frame.controls.get(part.key)?.kind,"drag",id+" "+part.key);
      a(part.points.every(p=>p.length===5&&p.every(Number.isFinite)));
    }
    // Coincident rods (for example, zero-amplitude brackets) should
    // resolve to a single physical mark at a node.
    if(["gas","standing-wave","brownian-diffusion"].includes(id)){
      const rods=m.forms.filter(f=>f.kind==="rod").map(f=>JSON.stringify(f));
      a.equal(new Set(rods).size,rods.length,id+" duplicate rod");
    }
    examples++;
  }
}

// Two 1k end springs, one 1.5k coupling. Even a displaced cart can
// initially be pulled away from its equilibrium by the other cart.
{
  const rig=lab("coupled-oscillators",-1);
  for(const [x,y] of [[1,4],[-4,-1],[-5,5],[5,5],[0,0]]){
    const arrows=rig([x,0,1,y]).filter(f=>f.kind==="rod"&&f.end===0&&f.a[1]===122);
    const expected=[[-x+1.5*(y-x),150+10*x],[-y-1.5*(y-x),330+10*y]].filter(([v])=>v);
    a.equal(arrows.length,expected.length);
    expected.forEach(([v,z],j)=>eq(arrows[j].b[0],z+4*v));
  }
}
{
  const rig=lab("physical-pendulum",-1);
  for(const d of [10,20,30,40,65,80]){
    const pointer=rig([d,40,0,3]).find(f=>f.kind==="rod"&&f.mat==="glow"&&f.a[2]===9.5);
    const seconds=5*2*PI*sqrt((40**2+d**2)/(980*d));
    eq(Math.atan2(116-pointer.b[1],123-pointer.b[0])*15/PI,seconds);
  }
}
{
  const rig=lab("resonance-phase-lag");
  for(let p=0;p<=180;p+=15){
    const forms=rig([p,3]),x=119+69*cos(rad(p)),y=110-69*sin(rad(p));
    a(forms.some(f=>f.mat==="chalk"&&f.a&&hypot(f.a[0]-x,f.a[1]-y)<1e-6));
    for(const [j,force] of [cos(rad(p)),-sin(rad(p))].entries()){
      const bar=forms.find(f=>f.kind==="box"&&f.at[1]===179+14*j&&f.h===6);
      eq(bar?.w||0,abs(force)*56);
      if(bar)eq(bar.at[0],361+28*force);
    }
  }
}
{
  const rig=lab("spring-scale-buoyancy",-1);
  for(let i=0;i<=4;i++){
    const forms=rig([20+i*10,8,i*10,1]),y=93+i*10;
    const block=forms.find(f=>f.kind==="box"&&f.mat==="brass"&&f.w===66);
    eq(block.at[1]+block.h/2,y);
    a(forms.some(f=>f.kind==="box"&&f.at[0]===184&&f.at[1]===y&&f.mat==="chalk"));
    const liquid=forms.find(f=>f.kind==="rod"&&f.a[0]===342&&f.mat==="water");
    const volume=liquid?PI*liquid.r**2*abs(liquid.b[1]-liquid.a[1]):0;
    eq(volume,block.w*block.d*(y-93),1e-6);
  }
}
{
  const rig=lab("gas",-1);
  for(const N of [1,4,6,11])for(const T of [300,600,900])for(const U of [300,900]){
    const forms=rig([N,T,0,U]);
    const meters=forms.filter(o=>o.kind==="box"&&o.h===6&&o.at[2]===60);
    const expect=[N*T/300,N*U/300,12-N,12-N];
    a.equal(meters.length,4);
    meters.forEach((f,j)=>eq(f.w,expect[j]*2.45));
  }
}
{
  const cold=lab("gas-laws"),hot=lab("gas-laws",-1);
  for(let n=3;n<=16;n++){
    const v=n/4,p=400/v,x=56+72*v;
    const pointer=forms=>forms.find(f=>f.kind==="ball"&&f.r===5&&f.at[0]===x&&f.at[2]===91);
    for(const guess of [100,270,550]){
      const m=cold([v,300,4,0,0,guess]);
      eq(pointer(m).at[1],220-.145*p);
      eq(m.find(o=>o.kind==="hoop"&&o.at[2]===98).at[1],220-.145*guess);
    }
    const cartridge=hot([v,450,v,p,2,270,1]),legacy=hot([v,450,v,p]);
    eq(pointer(cartridge).at[1],220-.145*Math.min(550,1.5*p));
    eq(pointer(legacy).at[1],220-.1*1.5*p);
    a.equal(cartridge.some(o=>o.mat==="laser"&&o.kind==="rod"&&o.end===0),1.5*p>550);
  }
}
{
  const rig=lab("heat");
  for(let n=1;n<=5;n++){
    const T=(60+20*n)/(n+1),forms=rig([n,T,100,T,20,1]);
    const slices=forms.filter(f=>f.kind==="rod"&&f.a[0]===240&&f.r>=24&&["mint","blue"].includes(f.mat));
    a.equal(slices.length,n);
    for(const f of slices)eq((f.a[1]-f.b[1])*f.r**2,44*24**2);
    for(const x of [107,240]){
      const mercury=forms.find(f=>f.mat==="laser"&&f.kind==="rod"&&f.a[0]===x&&f.a[1]===147);
      eq((147-mercury.b[1])*100/103,T);
    }
  }
  const final=lab("heat",-1)([1,30,50,70,50,15,0,2,1,3]);
  const read=final.filter(f=>f.mat==="laser"&&f.kind==="rod"&&f.a[1]===143);
  a.equal(read.length,4);
  read.forEach((m,i)=>eq((143-m.b[1])*100/95,[30,50,70,50][i]));
}
{
  const rig=lab("thermo1");
  for(const [steps,expected] of [
    [[0,3,6,7,4,1,0],2],[[0,1,4,3,0],-1],[[0,3,4,1],0],
    [[0,3,4,1,0,1,4,3,0],0],[[0,3,4,1,0,3,4,1,0],2]
  ]){
    const cells=rig([expected*100,0,...steps]).filter(f=>f.kind==="box"&&f.at[2]===-12&&f.h===39);
    a.equal(sum(cells,f=>f.mat==="brass"?1:-1),expected);
  }
}
{
  const scan=lab("heat-transfer");
  for(const mask of [0,1,2,16,64,80,128,255]){
    const forms=scan([mask,-1,0,0,0,20]);
    for(let id=0;id<8;id++){
      const x=74+228*Math.floor(id/4)+96*(id%2);
      const y=69+84*(Math.floor(id/2)%2);
      const seen=!!(mask&(1<<id));
      const pane=forms.find(f=>f.kind==="box"&&f.at[0]===x&&f.at[1]===y&&f.w===90);
      a.equal(pane.mat,seen?"smoke":"glass");
      const bar=forms.find(f=>f.kind==="box"&&f.at[0]===x&&f.w===53&&abs(f.at[1]-y)<29);
      eq(bar?.h||0,seen?2.6*(id<4?14:id===6?0:8):0);
      const zero=forms.some(f=>f.kind==="rod"&&f.a[0]===x-27&&f.a[1]===y+26);
      a.equal(zero,seen);
    }
  }
  const rig=lab("heat-transfer",-1);
  for(const t of [16,17,18,19,20,21,22,23,24])for(const settings of [[0,0,0],[1,2,1],[6,7,8],[1,1,4]]){
    const forms=rig([255,6,...settings,t]);
    let wet=0;
    for(let i=0;i<2;i++)for(let row=0;row<4;row++){
      let R=i?1:2;
      settings.forEach((n,j)=>{
        if(n&&(n-1)%2===i&&row<4-Math.floor((n-1)/2))R+=j+1;
      });
      const Q=(t-(i?2:-16))/(4*R);
      if(t-2*Q<17)wet++;
      const bar=forms.find(f=>f.kind==="box"&&f.mat==="sun"&&f.at[1]===52+39*row&&f.at[0]>228*i&&f.at[0]<228*i+220);
      eq(bar.w,12*Q);
    }
    a.equal(forms.filter(f=>f.kind==="ball"&&f.mat==="ray").length,wet);
  }
}
{
  const rig=lab("heat-engine-principle",-1);
  for(const hot of [340,360,500])for(const cold of [240,270,320])for(let n=0;n<=8;n++){
    const h=n/2,forms=rig([h,hot,1,cold]),work=20*(h-2);
    // At either endpoint the cable touches both circular tracks and
    // leaves the pulley vertically without crossing the lifted load.
    const route=forms.find(f=>f.kind==="path"&&f.points.at(-1)[0]===396).points;
    const [A,B]=route,V=[B[0]-A[0],B[1]-A[1]];
    eq(hypot(A[0]-185,A[1]-72)*2*PI*.21,36);
    eq((A[0]-185)*V[0]+(A[1]-72)*V[1],0);
    eq((B[0]-382)*V[0]+(B[1]-17)*V[1],0);
    for(const [x,y] of route.slice(1,-1))eq(hypot(x-382,y-17),14);
    eq(route.at(-2)[0],route.at(-1)[0]);
    const mass=forms.find(f=>f.kind==="rod"&&f.a[0]===396&&f.r===21);
    eq(route.at(-1)[1],mass.a[1]);eq((mass.a[1]+mass.b[1])/2,191-36*h);
    a(mass.a[1]>17+14);
    const heat=c=>sum(forms,f=>f.kind==="box"&&f.mat===c&&f.w===15&&f.at[2]===46?f.h*680/80:0);
    eq(heat("laser")-heat("ray"),abs(work));
    eq(heat("ray")*hot,heat("laser")*cold);
  }
}
{
  const rig=lab("newton-cooling",-1);
  for(const first of [0,20])for(const t0 of [.5,1,1.5,2,2.5])for(const t1 of [.5,1,2]){
    const T0=first+(80-first)/2**t0,T1=20-first+(T0-20+first)/2**t1;
    const forms=rig([T1,3,T0,t1,t0+t1]),x0=14+248*(first/20),x1=14+248*(1-first/20);
    const stops=forms.filter(f=>f.kind==="box"&&f.at[1]===93&&f.mat==="mint");
    a.equal(stops.length,2);
    for(const x of [x0+68*t0,x1+68*t1])a(stops.some(p=>p.at[0]===x));
    const temp=forms.find(f=>f.kind==="rod"&&f.a[0]===x1+68*t1+9&&f.mat==="laser");
    eq((143-temp.b[1])*80/48,T1);
  }
}
{
  const rig=lab("brownian-diffusion");
  for(const [i,[x,y]] of [[3,3],[2,0],[4,0],[5,3],[3,1]].entries()){
    const forms=rig([x,y,i,1.5]);
    const R=forms.find(o=>o.kind==="hoop"&&o.at[0]===157&&o.at[2]===63);
    const dots=forms.filter(o=>o.kind==="rod"&&o.a[2]===63.35);
    const distance=d=>hypot(d.a[0]-157,d.a[1]-165);
    a.equal(dots.length,i===4?1:8);
    eq(distance(dots.at(-1)),0);
    a.equal(!!R,i!==4);
    if(R)eq(R.r,Math.max(...dots.map(distance)));
  }
}
{
  const rig=lab("superposition",-1);
  const path=base=>rig(base).find(f=>f.kind==="path"&&f.mat==="glow");
  a(!path([3.5,-2,0,1.2]),"missing observation reveals the sum");
  const zero=path([3.5,-2,1,1.2]).points;
  for(const p of zero)eq(p[1],115);
  const peak=path([3.5,-2,1,0]).points;
  a(peak.some(([x,y])=>x===272&&abs(y-129.4)<1e-8),"missing side lobe");
}
{
  const rig=lab("standing-wave");
  for(const m of [3,4])for(let p=1;p<24;p++){
    const forms=rig([m,p,p,-1,-1,-1,-1]);
    for(const side of sides){
      const y=forms.filter(f=>f.kind==="rod"&&f.a[2]===side*3&&f.r===1.35).map(f=>f.a[1]);
      a.equal(y.length,m*p%24?2:1);
      eq(Math.max(...y)-Math.min(...y),88*abs(sin(PI*m*p/24)));
    }
  }
}
{
  const rig=lab("beats",-1);
  for(let hz=436;hz<=441;hz++){
    const forms=rig([2,6,1,hz]),delta=abs(440-hz);
    const traces=forms.filter(f=>f.kind==="path"&&f.mat==="glow");
    a.equal(traces.length,2);
    for(const line of traces){
      const zeros=[];
      for(const [x,y]of line.points){
        const second=(x-244)/180;
        eq(abs(135-y),39*abs(cos(PI*delta*(second-.125))));
        if(second<1&&abs(135-y)<1e-8)zeros.push(second);
      }
      a.equal(zeros.length,delta);
      for(let j=1;j<zeros.length;j++)eq(zeros[j]-zeros[j-1],1/delta);
    }
  }
}
{
  const rig=lab("resonance-tube",-1);
  for(const closed of [0,1])for(const n of [1,2,3])for(let x=0;x<=12;x++){
    for(const hit of [0,1]){
      const forms=rig([closed,n,0,x,hit]);
      const width=forms.find(f=>f.kind==="box"&&f.at[1]===161&&f.mat==="sun")?.w||0;
      const accepted=n%2===closed;
      eq(width,accepted&&hit?28*abs(sin(PI*n*x/24)):0);
    }
  }
}
{
  const rig=lab("string-wave-speed",-1);
  for(let mass=1;mass<=12;mass++)for(const shot of [0,1]){
    const forms=rig([mass,shot,6,50]);
    for(let i=0;i<2;i++){
      const trace=forms.find(f=>f.kind==="box"&&f.at[1]===180+17*i&&f.at[2]===80);
      const seconds=(i?1.5:1)/(10*sqrt(i?13-mass:mass));
      eq(trace?.w||0,shot ? .6*1000*seconds : 0);
    }
  }
}
{
  const rig=lab("echo-ultrasound");
  for(const c of [1400,1500,1600]){
    const forms=rig([20,160,c]);
    const gate=forms.find(f=>f.kind==="rod"&&f.a[0]===203&&f.mat==="glow");
    eq((gate.b[1]-gate.a[1])/9,100*(c*140e-6)/2);
    const peaks=forms.filter(f=>f.kind==="path"&&f.mat==="glow");
    a.equal(peaks.length,6);
    peaks.forEach((p,i)=>eq((p.points[15][0]-245)/.935,[20,60,80,100,120,160][i]));
  }
}
{
  const rig=lab("seismic-waves",-1);
  for(const f of [1,1.5,2,3])for(const damper of [0,1])for(const drive of [1,2]){
    const j=4*drive,w=drive/f,mask=1<<(j-2);
    const forms=rig([f,damper,mask===4?1:2,j,mask]);
    const shift=2.5*w*w/hypot(1-w*w,(damper?.52:.08)*w);
    eq(forms.find(o=>o.kind==="box"&&o.w===181).at[0],145+shift);
    const notch=forms.find(o=>o.mat==="sun"&&o.kind==="rod"&&o.a[1]===201&&o.a[0]===266+10*j);
    const slider=forms.find(o=>o.mat==="mint"&&o.kind==="box"&&o.at[1]===172);
    eq(notch.a[0],slider.at[0]);
  }
}
{
  const rig=lab("ripple-tank",-1);
  for(let r=2;r<=7;r++){
    const legs=rig([10,r,0,0]).filter(f=>f.kind==="rod"&&f.mat==="brass"&&f.r===3.6);
    a.equal(legs.length,2);
    eq(abs(legs[1].a[0]-legs[0].a[0]),13*r);
    for(const f of legs)eq(hypot(...f.a.map((v,i)=>v-f.b[i])),52);
  }
}
{
  const rig=lab("snell");
  for(const glass of [0,1])for(let x=30;x<=230;x+=5){
    const beam=rig([x,310,glass,0]).find(f=>f.kind==="path"&&f.mat==="glow");
    const distance=beam.points.at(-1)[0]-240;
    eq((240-x)/hypot(240-x,80),(glass?1.5:1.33)*distance/hypot(90,distance));
  }
}
{
  const rig=lab("lens");
  for(let p=12;p<=34;p++)for(let q=10;q<=45;q++){
    const forms=rig([p,q,0]),ray=forms.find(f=>f.mat==="uv"&&f.kind==="rod");
    const end=forms.find(f=>f.mat==="glow"&&f.kind==="path"&&f.points[0][0]<205).points.at(-1);
    eq(ray.b[0],205+5*q);eq(end[0],ray.b[0]);
    eq((ray.b[1]-94)*p/(p+q),16);
    eq(end[1],94+16*q/10);
    const letter=forms.some(f=>f.kind==="path"&&f.points[0][0]===ray.b[0]-2);
    a.equal(letter,abs(160*(p+q)-16*p*q)<=2*p);
  }
}
{
  const rig=lab("lens-displacement");
  for(let p=8;p<=67;p++){
    const forms=rig([p,0,0,0]),end=forms.find(f=>f.kind==="path"&&f.mat==="glow").points.at(-1);
    const ray=forms.find(f=>f.mat==="uv"&&f.kind==="rod"&&f.a[0]===45);
    eq(ray.b[0],420);eq(end[0],420);
    eq(91+(ray.b[1]-91)*p/75,103);
    eq((end[1]-91)/(75-p),12/12);
    a.equal(abs(ray.b[1]-end[1])<1e-7,p===15||p===60);
    // The differential display saturates at ±38. Each bar goes to
    // the same side as its own image ray, including at both foci.
    const bars=forms.filter(o=>o.kind==="box"&&o.w===25.5);
    a.equal(bars.length,2);a.equal(bars[0].mat,"glow");a.equal(bars[1].mat,"uv");
    const gap=bars[0].at[1]-bars[1].at[1],q=75-p;
    eq(gap,Math.max(-38,Math.min(38,12*(q-12-12*q/p))));
    if(p!==15&&p!==60)a(abs(gap)>8);
  }
}
{
  const rig=lab("polarization",-1);
  for(let p=0;p<=90;p+=15)for(let q=0;q<=90;q+=15)for(const inserted of [0,1]){
    const forms=rig([p,q,inserted]),c=cos(rad(p))**2;
    const values=inserted?[1,c,c*cos(rad(q-p))**2,c*cos(rad(q-p))**2*sin(rad(q))**2]:
      [1,c,c,c*sin(rad(p))**2];
    for(const [j,V] of values.entries()){
      const bar=forms.find(f=>f.kind==="box"&&f.at[1]===182&&f.mat==="glow"&&abs(f.at[0]-79-106*j)<=33);
      eq(bar?.w||0,66*V);
    }
    const dot=forms.find(f=>f.kind==="ball"&&f.mat==="glow");
    eq(dot?.ry||0,16*sqrt(values[3]));
  }
}
{
  const rig=lab("dispersion",-1);
  for(let mid=38;mid<=55.5;mid+=.5)for(let theta=-90;theta<=90;theta+=5){
    const x=3.5*cos(rad(theta));
    const expected=[48,50,55,57].filter(v=>abs(abs(v-mid)-x)<=9/16);
    const visible=rig([39,43,0,mid,theta]).filter(f=>f.kind==="box"&&f.at[0]===405);
    // At a vertical alignment both holes may pass the same line.
    for(const v of expected)a(visible.some(f=>abs((f.at[1]-108)/5.7+46-v)<1e-7));
    for(const f of visible)a(expected.includes(Math.round((f.at[1]-108)/5.7+46)));
  }
}
{
  const rig=lab("critical-angle",-1);
  for(const n of [100,133])for(let angle=15;angle<=75;angle+=5){
    const forms=rig([n,angle,55,-1,-1]);
    const ratio=150*sin(rad(angle))/n;
    const ray=forms.find(f=>f.kind==="rod"&&f.mat==="ray"&&f.end===0);
    if(ratio>1)a(!ray);
    else eq((ray.b[0]-240)/86,ratio);
  }
}
{
  const rig=lab("refraction-slab",-1);
  const offset=(d,v,n)=>{
    const angle=rad(v),r=Math.asin(sin(angle)/n);
    return d*sin(angle-r)/cos(r);
  };
  for(let d=6;d<=18;d++)for(let v=15;v<=40;v+=.5){
    const forms=rig([-1,d,0,v]);
    const spot=forms.find(f=>f.kind==="ball"&&f.at[0]===443&&f.mat==="glow");
    eq((spot.at[1]-112)/5,offset(12,30,1.5)-offset(d,v,1.33));
  }
}
{
  const rig=lab("thin-film");
  for(let d=0;d<=360;d+=5){
    const forms=rig([d,0,0,6,4,0]),h=178-.18*d;
    for(const [z,lambda]of [[-16,500],[16,600]]){
      const signal=forms.find(f=>f.kind==="rod"&&f.a[1]===h&&f.a[2]===z&&f.b[1]===87);
      eq((signal?.r||0)**2/3.4**2,(1+cos(5*PI*d/lambda))/2);
    }
  }
}
{
  const rig=lab("fizeau-light-speed",-1);
  for(const N of [500,750,1000])for(let L=1;L<=15;L+=.5){
    const forms=rig([L,N]),pitch=20*N*(2000*L/3e8);
    const visible=2*abs(pitch%1-.5);
    const receiver=forms.find(f=>f.kind==="rod"&&f.a[0]===155&&f.b[0]===37);
    eq((receiver?.r||0)**2/2.7**2,visible);
    const strip=forms.find(f=>f.kind==="box"&&f.mat==="glow");
    eq(strip?.w||0,visible*60);
  }
}
{
  for(const stage of [0,-1]){
    const rig=lab("shadow-pinhole",stage);
    for(let pin=99;pin<=141;pin+=3)for(let depth=70;depth<=180;depth+=5){
      const forms=rig([pin,depth,364,180,1]);
      const lines=forms.filter(f=>f.kind==="rod"&&f.mat==="glow"&&f.a[0]===64);
      a.equal(lines.length,2);
      for(const f of lines){
        eq(f.b[0],214+depth);
        eq(f.a[1]+(f.b[1]-f.a[1])*150/(150+depth),pin);
      }
      eq(lines[1].b[1]-lines[0].b[1],(stage?90:60)*depth/150);
    }
    if(stage)a.equal(rig([120,150,0,0,0]).filter(f=>f.kind==="rod"&&f.mat==="glow"&&f.a[0]===64).length,1);
  }
}
{
  const rig=lab("rgb-color-mixing",-1);
  for(let r=0;r<=12;r++)for(let g=0;g<=12-r;g++)for(let t=2;t<=8;t+=2){
    for(let f=0;f<=2;f++)for(const off of [0,1]){
      const forms=rig([r,g,t,f,off]),ambient=[[1,3,0],[.5,1.5,0],[1,1,0]][f];
      const output=[r,g,12-r-g].map((v,i)=>ambient[i]+(off?0:t*v/12));
      const lamps=forms.filter(o=>o.mat.startsWith("#"));
      a.equal(lamps.length,3);
      a.equal(lamps[0].mat,lamps[1].mat);
      a(new Set(lamps.map(o=>o.mat)).size<=2);
      // Invert the display transfer on the actual emitted channels.
      for(const [i,v] of [output,[4,2,2]].entries()){
        const hex=lamps[i+1].mat;
        a.match(hex,/^#[a-f0-9]{6}$/);
        v.forEach((power,j)=>{
          const code=parseInt(hex.slice(1+2*j,3+2*j),16);
          const inverse=n=>n<=.04045?n/12.92:((n+.055)/1.055)**2.4;
          a(inverse((code-.5)/255)<=power/12&&inverse((code+.5)/255)>=power/12);
        });
      }
      a.equal(output.every((v,j)=>v===[4,2,2][j]),lamps[1].mat===lamps[2].mat);
    }
  }
}
{
  const rig=lab("fiber-optics",-1);
  for(const [j,n]of [1.48,1.45,1.41,1.36].entries())for(let i=10;i<=30;i+=2){
    const forms=rig([i,j,22,24,269,1]);
    for(const [v,c]of [[i,"glow"],[i+12,"sun"]]){
      const path=forms.find(f=>f.kind==="path"&&f.mat===c);
      const end=path.points.at(-1),x=sin(rad(v));
      if(x*x<2.25-n*n)eq(end[0],460);
      else{
        const contact=path.points.at(-2);
        eq(contact[0],110+33*sqrt(2.25-x*x)/x);eq(contact[1],82);
        const rise=contact[1]-end[1],run=end[0]-contact[0];
        eq(run/hypot(rise,run),sqrt(2.25-x*x)/n);
        a(end[0]<=410+1e-8&&end[1]>=65-1e-8);
      }
    }
  }
}
{
  const rig=lab("human-eye",-1);
  for(let D=51;D<=53;D+=.5)for(const h of [1,8])for(const lens of [-2,-1.5,0,1.5,2]){
    const forms=rig([D,h,0,h===1?lens:0,h===8?lens:0]);
    const q=1000/(D+lens-h/2);
    const dot=forms.find(f=>f.kind==="ball"&&f.at[2]===-7);
    eq((dot.at[0]-303)/24,q-20);
    a.equal(dot.mat==="glow",D+lens===50+h/2);
  }
}
{
  const rig=lab("camera-exposure",-1);
  for(const f of [2.5,2.8,4,5.6,8,11])for(let t=.5;t<=8;t+=.5){
    const forms=rig([f,t,1,0]);
    const pointer=forms.find(o=>o.kind==="prism"&&o.z===11);
    eq(2**((pointer.xy[2][0]-353)/11),8*t/(f*f));
  }
}
{
  const rig=lab("photometry-inverse-square");
  let overrun;
  for(const h of [.3,.4,.5,1.1,2,3.5])for(let u=-2.5;u<=2.5;u+=.5){
    const forms=rig([u,h,2,2]);
    for(const j of sides){
      const f=forms.find(f=>f.kind==="rod"&&f.b[0]===229+75*j&&f.b[1]===200);
      const radius=hypot(f.b[0]-f.a[0],f.b[1]-f.a[1])/50;
      const E=500*(f.b[1]-f.a[1])/(50*radius**3);
      const x=j<0?78:381;
      const needle=forms.find(f=>f.kind==="rod"&&f.a[2]===-36.5&&f.b[2]===-36.5&&abs(f.a[0]-x)<7);
      eq(Math.atan2(147-needle.b[1],x-needle.b[0])*100/PI,Math.min(100,E));
      if(E>100)overrun=needle.mat;
    }
  }
  a.equal(overrun,"red");
}
{
  const rig=lab("fresnel-diffraction",-1);
  for(let size=2;size<=6;size++){
    const zones=rig([10,10,20,10,20,size,0,2,0,2,0])
      .filter(f=>f.kind==="lathe"&&f.at[0]===157);
    a.equal(zones.length,5);
    for(const zone of zones)eq(zone.profile[1][0]**2-zone.profile[0][0]**2,21**2*size/4);
  }
}
{
  const rig=lab("lens-focal-measurement",-1);
  for(let p=9;p<=27;p++)for(let d=6;d<=22;d++)for(let h=31;h<=37;h++){
    const forms=rig([p,d,d,d,h,1]),rays=forms.filter(f=>f.kind==="path"&&f.mat==="glow");
    a.equal(rays.length,2);
    for(const ray of rays){
      const [source,lens,mirror]=ray.points;
      eq(lens[0]-source[0],p*8);eq(mirror[0]-lens[0],d*8);
      eq((mirror[1]-lens[1])/(d*8),(lens[1]-107)*(1/(8*p)-1/120));
    }
    const returned=abs(h*(1+2*d*(1/p-1/15)));
    const spots=forms.filter(f=>f.kind==="ball"&&f.mat==="sun");
    a.equal(spots.length,returned<=75?2:0);
    for(const dot of spots)eq(abs(dot.at[1]-107),returned);
  }
}
{
  // Independent Fresnel amplitudes in the incident and exit media.
  const bare=lab("brewster-angle"),filtered=lab("brewster-angle",-1);
  const power=(forms,j)=>forms.find(o=>o.kind==="box"&&o.at[1]===177+25*j&&o.at[2]===76)?.w/104||0;
  for(let a=15;a<=78;a++){
    const A=cos(rad(a)),C=sqrt(1-(sin(rad(a))/1.5)**2);
    const p=((1.5*A-C)/(1.5*A+C))**2,s=((A-1.5*C)/(A+1.5*C))**2;
    const before=bare([a,90,0,0]);
    eq(power(before,0),Math.min(1,2*p));eq(power(before,1),Math.min(1,2*s));
    if(a!==56)continue;
    for(const input of [30,60,150])for(let q=0;q<180;q+=10)for(let b=0;b<180;b+=15){
      const m=cos(rad(q)),h=sin(rad(q)),phi=rad(2*b-input);
      const forms=filtered([a,q,0,b,input]),glare=(p*m*m+s*h*h)/2;
      const display=(sqrt(1-p)*cos(phi)*m+sqrt(1-s)*sin(phi)*h)**2;
      eq(power(forms,0),Math.min(1,glare/.08));eq(power(forms,1),display);
      const marker=forms.find(o=>o.kind==="rod"&&o.r===2.1&&o.mat==="sun");
      eq(marker.b[2]-marker.a[2],36*sin(phi));
    }
  }
}
console.log("3D wave apparatus",B.models.size,"workshops,",examples,"example frames,",inspected.size,"calibrations,",probes,"configurations");
