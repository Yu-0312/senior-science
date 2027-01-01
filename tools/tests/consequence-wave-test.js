/* Run with node tools/tests/consequence-wave-test.js [--sweep] [--table] [--source=path].
   Independently certify every setting, including the alternatives. No DOM,
   storage or wave-kit. Exercise the same axis and drag functions as the UI. */
"use strict";
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const jobs=new Map(),w={};
const root=path.resolve(__dirname,"../.."),sweep=process.argv.includes("--sweep");
const drawing=process.argv.find(v=>v.startsWith("--source="))?.slice(9);
const load=name=>new Function("window",fs.readFileSync(name==="consequence-wave"&&drawing?
  drawing:path.join(root,"js/missions/"+name+".js"),"utf8"))(w);
["engine","catalog","wave","scene","inquiry"].forEach(load);
const K=w.ProbeLab,B=K.inquiry;
K.consequence={add(id,title,make){
  assert(K.cases.has(id)&&!jobs.has(id));
  jobs.set(id,{id,title,make});
}};
let graphs=0,marks=0,checked=0,scenarios=0,moves=0,pitch=Infinity;
const widths=new Set();
const labels=s=>assert(typeof s==="string"&&s.trim()&&!/undefined|Infinity|NaN|\uFFFD/.test(s),String(s));
const checkPoint=([x,y])=>assert(Number.isFinite(x)&&Number.isFinite(y)&&x>=0&&y>=0&&x<=480&&y<=240,"offscreen "+[x,y]);
for(const id of ["L","A","C","R","P","W","S","wave"]){
 K.art.tools[id]=(...a)=>{
  assert(a.every(n=>typeof n!=="number"||Number.isFinite(n)));
  if(id==="W"){labels(String(a[2]));checkPoint(a);widths.add(a[4]||16)}
  if(id==="C"){
    const [x,y,r]=a;
    assert(r>=0);checkPoint([x-r,y-r]);checkPoint([x+r,y+r]);
  }
  if(id==="R"){assert(a[2]>=0&&a[3]>=0);checkPoint(a);checkPoint([a[0]+a[2],a[1]+a[3]])}
  if(id==="P"){assert(a[0].length>1);a[0].forEach(p=>{assert.equal(p.length,2);checkPoint(p)})}
  if(["L","A","S"].includes(id)){checkPoint(a);checkPoint(a.slice(2))}
  if(id==="wave"){checkPoint([a[0],a[2]+a[3]]);checkPoint([a[1],a[2]-a[3]])}
  marks++;
 };
}
load("consequence-wave");
for(const id of jobs.keys())B.register(id,"test","test",()=>({need:"only build c"}));
const near=(v,x,e=1e-8)=>Math.abs(v-x)<=e+1e-9,D=Math.PI/180;
const range=n=>Array.from({length:n},(_,k)=>k);
function states(p,fn,a=[]){
 if(a.length===p.axes.length){fn(a);return}
 for(let i=0;i<=p.axes[a.length].last;i++)states(p,fn,a.concat(i));
}
// Read the printed measurements, including on the generated Japanese
// page. A translated literal is accepted only for an explicit --source.
function readPrompt(p,zh,ja){
  const found=p.ask.match(zh)||(drawing&&p.ask.match(ja));
  assert(found,"unrecognised measurements in "+p.ask);
  return found;
}
const independent={
 spring(c,p){
   const m=c.sample,[period,dock]=readPrompt(p,/週期 ([\d.]+) s 及最大壓縮 ([\d.]+)/,/周期 ([\d.]+) s、最大の縮み ([\d.]+)/).slice(1).map(Number);
   return ([i,k])=>{
    const inertia=m+k/2;
    const energy=2.5*(1-Math.cos(D*3*i)); // release: (0.5 kg)*g*h
    const fraction=k?.5/inertia:2*m/(m+.5)**2;
    const hit=1000*Math.sqrt(energy*fraction/10);
    return near(hit,dock,5)&&near(2*Math.PI*Math.sqrt(inertia/20),period,.001);
   };
 },
 resonance(c){
   const f=c.anchor.x,r=c.round,A=[1,1.5,2][r]*c.anchor.ys[0],span=[2.8,4.6,5.9][r];
   const maxDt=Math.asin(span/(2*A))/(Math.PI*f);
   return ([i,j])=>6*(4+2*i)===(r+1)*f&&j+1===Math.floor(maxDt*(4+2*i)*120);
 },
 "physical-pendulum"(c,p){
   const [l,r]=[[.25,.5],[.3,.2],[.2,.25]][c.round];
   const f=+readPrompt(p,/轉速為 ([\d.]+)/,/軸上に保って毎秒 ([\d.]+)/)[1];
   return ([i,j])=>{
    const x=.1+i*.025,y=.1+j*.025;
    const moment=.16+l*x*x+r*y*y;
    return near(l*x,r*y)&&near(f,.48/moment,.02);
   };
 },
 "pendulum-measure-g"(c){
   const t=[30,45,60][c.round]*D,rate2=[10,10.4,10.8][c.round];
   const theta=Math.acos(c.sample/rate2),x=100*Math.sin(theta);
   return ([i,j])=>Math.hypot(i-x*Math.cos(t),j-x*Math.sin(t))<=1;
 },
 "spring-scale-buoyancy"(c){
  const lever=[6,10,15][c.round];
  return ([i,j])=>near(c.sample*(150+j*5),240,2)&&near(c.sample*j*5*i/2,40*lever,30);
 },
 heat(c,p){
   const T=Number(readPrompt(p,/終溫 ([\d.]+)/,/最終温度は ([\d.]+)/)[1]);
   return ([i,j])=>{
    const M=80+i+j,t=(20*(4.2*(80+i)+c.sample)+j*(420+2260))/(4.2*M+c.sample);
    return M===[100,120,140][c.round]&&near(t,T,.5);
   };
 },
 "hydrostatic-pressure"(c){
   const P=[120,150,180][c.round];
   return ([i,j])=>{
    const l=(8+j)/20,internal=180/l,external=100+9.8*c.sample*(l+i/5)/1000;
    return near(P,internal,1.2)&&near(internal,external,1.2);
   };
 },
 "atmospheric-pressure"(c,p){
   const limit=Number(readPrompt(p,/承受 ([\d.]+)/,/ふたが ([\d.]+) N/)[1]);
   const sizes=p.axes.map(k=>parseFloat(k.name));
   const cut=100*(2*(100-c.sample)/limit-1);
   const volume=a=>a.reduce((q,on,k)=>q+on*sizes[k],0);
   let best=0;
   states(p,a=>{const v=volume(a);if(v<=cut+1e-8)best=Math.max(best,v)});
   return a=>volume(a)===best;
 },
 "metal-specific-heat"(c,p){
   const heat=+readPrompt(p,/要放熱 ([\d.]+)/,/放熱は ([\d.]+)/)[1],balance=+readPrompt(p,/水平 ([\d.]+)/,/水平に ([\d.]+)/)[1];
   return ([i,j])=>{
      const x=4*(12+i),y=4*(12+j),area=x*y*.4/2,m=200*area/8000;
      return near(m*c.sample*50,heat,20)&&near((x+y)/3,balance,1);
   };
 },
 doppler(c){
   const v=c.sample,dist=[65,137,216][c.round],f=[500,600,700][c.round];
   const measured=f*(1+v/340)/(1-v/340),reflect=dist/(340+v);
   return ([i,j])=>near(380+10*i,measured,5)&&near((3+j)/20,reflect+(dist-v*reflect)/340,.025);
 },
 beats(c){
  const offset=[2,3,5][c.round],n=[1,2,4][c.round],when=(2*n-1)/(2*offset);
  const value=t=>.5+.5*Math.cos(Math.PI*2*offset*t);
  return ([i,j])=>near(.08+i*.01,when)&&value(when+(j+1)/100)<=.25+1e-8&&value(when+(j+2)/100)>.25;
 },
 "sound-properties"(c,p){
   const L=[40,56,84][c.round],cap=[4,6,6][c.round],kind=c.sample;
   const separate=([i,j])=>{
     const v=(j+12)*4.4,f=v/(.02*(10+i)),g=v/(.02*(L-10-i));
     if(Math.abs(f-220)>2.5)return 0;
     for(let n=1;n<=cap;n++)if(near(g,220*n,2.5)&&(n===1||kind===1||kind===2&&n%2))return n;
     return 0;
   };
   let high=0;states(p,a=>high=Math.max(high,separate(a)));
   return a=>separate(a)===high;
 },
 "seismic-waves"(c,p){
   const f=1.95,G=Math.hypot(1,.15*f)/Math.hypot(1-(f/2)**2,.15*f);
   const a=(2*Math.PI*f)**2*G*[.006,.009,.011][c.round];
   const tryLine=([i,j])=>{
     const d=(15+5*i)/100,h=(20+5*j)/100,ell=Math.hypot(d,h);
     const horizontal=28*d/ell,vertical=28*h/ell;
     return (8*9.8+vertical)*.10+horizontal*h>=8*a*.60?ell:Infinity;
   };
   let best=Infinity;states(p,a=>best=Math.min(best,tryLine(a)));
   assert(Number.isFinite(best));
   return a=>tryLine(a)<=best+.01+1e-8;
 },
 "resonance-tube-sound-speed"(c){
   const tau=[.010,.015,.020][c.round];
   return ([i,j])=>near(2*(.6+.05*i)/c.sample,tau,.0002)&&j===[1,0,1][c.round];
 },
 "sound-interference"(c){
   return ([i,j])=>[near(5*i,100,2)&&near(5*j,50,2),near(4*i+3*j,100,2)&&near(5*i,50,2),near(5*i,200,2)&&near(3*i+4*j,150,2)][c.round];
 },
 polarization(c){
   const w=[480,560,640][c.round],a=[15,40,75][c.round];
   const first=Math.ceil(Math.asin(Math.sqrt(.99))*w/(8*Math.PI));
   // Jones vector, retain the component along the crossed analyzer.
   return ([i,j])=>{
      const x=D*(5*i-a),delta=2*Math.PI*8*(20+j)/w;
      const t=2*(Math.cos(x)*Math.sin(x))**2*(1-Math.cos(delta));
      return t>=.99&&j+20===first;
   };
 },
"refraction-slab"(c){
    const g=c.sample,L=[1.5,2.4,3][c.round];
    return ([i,j])=>near(2*i/10+L,g*L,.2)&&near(.4*j+L,3*g*L,.2);
 },
 "malus-law"(c,p){
    const red=Number(readPrompt(p,/紅光通過 ([\d.]+)°/,/赤は ([\d.]+)°/)[1]),blue=Number(readPrompt(p,/藍光通過 ([\d.]+)°/,/青は ([\d.]+)°/)[1]);
    return ([i,j])=>Math.cos((c.sample+3*i-4*j-red)*D)**2>=.999&&Math.cos((c.sample+6*i-5*j-blue)*D)**2<=.001;
 },
 "thin-film"(c,p){
    const [d1,d2]=readPrompt(p,/亮環直徑為 ([\d.]+)、([\d.]+)/,/明るい輪の直径を ([\d.]+)、([\d.]+)/).slice(1).map(Number);
    return ([i,j])=>{
       const radius=(i+4)/10,min=j*5e-9;
       const diameter=order=>2000*Math.sqrt(2*radius*(order*540e-9/(4*1.35)-min));
       return near(diameter(1),d1,.01)&&near(diameter(3),d2,.01);
    };
 },
 "fiber-optics"(c,p){
    const A=[10,15,22][c.round],B=[25,18,9][c.round];
    const minA=10**((.2*A+1.5*c.sample)/10),minB=10**(.02*B);
    const powerIndex=j=>Math.ceil(2*(Math.max(20*minA/(j+1),20*minB/(19-j))-1)-1e-8);
    const low=Math.min(...range(19).map(powerIndex));
    return ([i,j])=>i===low&&i>=powerIndex(j);
 },
 "human-eye"(c,p){
   const [object,y,width]=[[140,80,120],[180,-60,115],[240,45,102]][c.round];
   const q=1/(1/19.2-1/object);
   const projected=h=>1000*(h+(0-h)*20/q);
   const valid=([i,j])=>[-1,1].every(z=>near(projected(.2*(i-8+z*(j+1))),y,width));
   let largest=-1;states(p,a=>{if(valid(a))largest=Math.max(largest,a[1])});
   return a=>valid(a)&&a[1]===largest;
 },
 "prism-spectrometer"(c){
   const low=Math.asin(1/c.sample)/D;
   const high=Math.asin([1.18,1.3,1.36][c.round]/c.sample)/D;
   return ([i,j])=>2*i>low&&2*i-2<=low&&2*j<high&&2*j+2>=high;
 },
 "apparent-depth"(c){
   const [x,y]=[[17,6],[22,10],[14,17]][c.round];
   return ([i,j])=>{
    const a=D*(24+2*i),d=16+j/2;
    return Math.hypot(d*Math.sin(a)-x,d*Math.cos(a)-y*c.sample)<=.6+1e-8;
   };
 },
 "brewster-angle"(c){
   const [depth,goal]=[[18,25],[24,10],[30,21]][c.round];
   // Cartesian ray/segment intersection and mirror-normal reflection.
   const dx=Math.sin(53*D)*.75,dy=Math.sqrt(1-dx*dx);
   return ([i,j])=>{
     const phi=D*(3*j-15),nx=Math.sin(phi),ny=Math.cos(phi);
     const t=((6+i)*nx+depth*ny)/(nx*dx+ny*dy),x=t*dx,y=t*dy;
     const along=Math.hypot(x-(6+i),y-depth);
     const vx=dx-2*(dx*nx+dy*ny)*nx,vy=dy-2*(dx*nx+dy*ny)*ny;
     return along<=.85&&vy<0&&Math.abs(vx)<.75&&near(x-y*vx/vy,goal,2);
   };
 }
};
const expected=[...K.cases].filter(([,m])=>m.kind==="B"||m.kind==="E").map(([id])=>id);
assert.equal(expected.length,24);
assert.deepEqual([...jobs.keys()].sort(),expected.sort());
assert.deepEqual(Object.keys(independent).sort(),expected);
function frame(p,a,t){
 const before=marks,copy=a.slice();
 p.draw(copy,t);graphs++;
 assert(marks>before+6);assert.deepEqual(copy,a);
}
function operate(p,goal){
 const moving=B.grips(p,B.start(p)),center=g=>[g.x,g.y];
 moving.forEach(g=>{
  if(!g.points)return;
  for(let i=0;i<g.points.length;i++){
   const [x,y]=g.points[i];assert(x>=14&&x<=466&&y>=14&&y<=226,"grip "+[x,y]);
   if(i){
     const [x0,y0]=g.points[i-1];
     pitch=Math.min(pitch,Math.hypot(x-x0,y-y0));
   }
  }
 });
 for(const scale of [1,256/480]){
   let a=B.start(p);
   for(let k=0;k<2*moving.length;k++){
     if(B.same(a,goal))break;
     const active=B.grips(p,a),to=B.grips(p,goal);
     const g=active.find(g=>g.indices.some(i=>a[i]!==goal[i]));
     assert(g,"no available grip");
     const hand=([x,y])=>[Math.round((x+5)*scale)/scale,Math.round((y-4)*scale)/scale];
     const destination=g.tap?center(g):center(to[g.index]);
     const prev=a;
     a=B.apply(p,a,g,hand(destination),hand(center(g)));
     assert(!B.same(a,prev),"grip stalled "+a+" → "+goal);
     moves++;
   }
   assert.deepEqual(a,goal);
 }
}
function eight(p){
 const order=[0,.5,1,.25,.75,.125,.625,.375];let a=B.start(p);
 for(let k=0;k<8;k++){
   const grips=B.grips(p,a),g=grips[k%grips.length];
   const i=Math.floor(k/grips.length),u=order[i],v=order[(3*i+1)%8];
   const [x,y]=g.indices;
   const dest=g.type==="rail"?g.points[Math.round(u*p.axes[x].last)]:
     g.type==="pad"?g.points.find(t=>t[2]===Math.round(u*p.axes[x].last)&&t[3]===Math.round(v*p.axes[y].last)):
     [g.x,g.y];
   if(!dest)continue;
   a=B.apply(p,a,g,dest);
   if(p.judge(a).ok)return 1;
 }
 return 0;
}
function observations(m,v){
 const n=K.count(m);
 if(m.kind==="E"){
   const i=range(n).find(i=>K.grade(m,{v,rows:[i-1,i,i+1],cursor:i,pick:[]})==="won");
   assert.notEqual(i,undefined);
   return [[i-1,i,i+1],[i+1,i-1,i],range(n).reverse()];
 }
 const out=[];
 for(let i=0;i<n;i++)for(let j=0;j<n;j++)if(i!==j&&K.grade(m,{v,rows:[i,j],cursor:i,pick:[v]})==="won")out.push([i,j]);
 out.push(range(n).reverse());
 return out;
}
const report={};
for(const [id,{title,make}] of jobs){
 labels(title);
 const m=K.cases.get(id),summary={trials:0,conditions:0,answers:new Set(),fewest:Infinity,most:0,hit:0,nearest:Infinity};
 for(let v=0;v<K.variants(m);v++){
  const options=observations(m,v);
  for(const round of [0,1,2]){
   for(const [index,rows] of options.entries()){
    try{
      const {c}=B.open(m,v,rows);
      const sample=m.kind==="B"?m.zs[v].n:null;
      const anchor=m.kind==="E"?c.rows.find(q=>q.k===options[0][1]):null;
      Object.assign(c,{sample,anchor,round});
      // A sample is a public result of the completed challenge. No code
      // in this module is allowed to alter the original observations.
      const saved=JSON.stringify(c);
      const p=make(c),a=B.start(p),ex=p.example;
      assert.equal(JSON.stringify(c),saved);
      assert(Array.isArray(p.axes)&&p.axes.length>=1&&p.axes.length<=6);
      assert(B.valid(p,a));
      labels(p.ask);labels(p.hint);
      assert(B.valid(p,ex),"invalid example "+ex);
      assert(p.judge(ex).ok,"example "+ex+" "+p.judge(ex).note);
      assert(!p.judge(a).ok);
      for(const [k,n] of a.entries())for(const d of [-1,1]){
        const b=a.slice();b[k]=n+d;
        if(B.valid(p,b))assert(!p.judge(b).ok,"one step "+b);
      }
      summary.conditions++;
      if(index)continue;
      const covered=new Set(B.grips(p,a).flatMap(g=>g.indices));
      assert.deepEqual([...covered].sort(),p.axes.map((_,i)=>i));
      assert(!B.valid(p,[...a,0]));
      for(let k=0;k<a.length;k++){
        const invalid=a.slice();
        for(const bad of [-1,.5,p.axes[k].last+1,NaN]){
           invalid[k]=bad;
           assert(!B.valid(p,invalid));
        }
      }
      for(const spec of p.axes){
        labels(spec.name);
        for(let j=0;j<=spec.last;j++)labels(String(spec.label(j)));
      }
      const oracle=independent[id](c,p);summary.trials++;scenarios++;
      let count=0;
      states(p,a=>{
        const hold=a.slice(),verdict=p.judge(a),truth=oracle(a);checked++;
        assert.deepEqual(a,hold);
        if(sweep)frame(p,a,.64);
        labels(verdict.note);labels(p.live(a));assert.equal(verdict.ok,truth,id+" "+a+" "+verdict.note);
        if(verdict.ok){
          count++;summary.answers.add(a.join("/"));
          const b=B.start(p);summary.nearest=Math.min(summary.nearest,a.reduce((sum,x,k)=>sum+Math.abs(x-b[k]),0));
        }
      });
      assert(count>0);
      const dims=p.axes.map(k=>k.last+1);
      assert(count<dims.reduce((n,k)=>n*k,1)/5,"too many equivalent settings");
      assert.equal(JSON.stringify(c),saved);
      summary.fewest=Math.min(summary.fewest,count);summary.most=Math.max(summary.most,count);
      summary.hit+=eight(p);
      for(const [s,t] of [[a,0],[a,1],[p.axes.map(k=>k.last),1],[p.axes.map(()=>0),.61],[ex,1]])frame(p,s,t);
      operate(p,ex);
    }catch(e){console.error(id,v,round,rows.join(","));throw e}
   }
  }
 }
 report[id]={...summary,answers:summary.answers.size};
}
const all=Object.values(report),total=k=>all.reduce((n,s)=>n+s[k],0);
assert.equal(scenarios,198);
assert.equal(checked,182325);
assert(Math.min(...all.map(s=>s.nearest))>=2);
assert(pitch>=3.7,"pitch "+pitch);
assert(Math.min(...widths)>=16);
console.log("Wave applications passed",{
  jobs:jobs.size,scenarios,conditions:total("conditions"),checked,graphs,marks,moves,
  minPitch:+pitch.toFixed(3),minFont:Math.min(...widths),eightPointHits:total("hit")
});
if(process.argv.includes("--table"))console.table(report);
