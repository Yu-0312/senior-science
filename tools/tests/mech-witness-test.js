// node tools/tests/mech-witness-test.js [--ja]
// Numerically verify the signed friction margins, beat traces, tare
// witnesses, impulse pins and Kepler sectors against the physical laws.
"use strict";
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict"),vm=require("node:vm");
const root=process.env.PL_ROOT||process.cwd(),ja=process.argv.includes("--ja");
const ctx=vm.createContext({window:{}});
for(const key of ["engine","catalog","scene","studio","mech","field","spatial","mech-studio","mech-solids",
 "field-mech-limit","field-mech-signal","field-mech-limit-solids","field-mech-signal-solids"]){
  const f=path.join(root,ja?"ja/":"","js/missions/"+key+".js");
  vm.runInContext(fs.readFileSync(f,"utf8"),ctx,{filename:f});
}
const K=ctx.window.ProbeLab,{studio:S,spatial:B,fieldwork:F}=K;
const {sin,cos,PI,abs,max,min,hypot,round,sqrt}=Math,close=(a,b,eps=1e-7)=>assert(abs(a-b)<eps,a+" ≠ "+b);
const count={},same=(a,b)=>assert.deepEqual(Array.from(a),Array.from(b));
const clock=(s,p,v,t)=>{
 const controls=new Map(s.axes.map((a,i)=>["a"+i,{kind:"drag",apply:true,index:i,label:a.label}]));
 return B.build("field-rotation-dynamics",{state:{base:{v,q:p,sent:true,t},prior:[]},controls});
};
function motion(s,q,t=1){
 const calls=[];
 const tools=Object.fromEntries(Object.entries(K.art.tools).map(([key,v])=>[key,typeof v==="function"?(...args)=>calls.push([key,...args]):v]));
 s.draw(tools,q,true,t);
 return calls;
}
function slide(s,pick,path){
 const g=F.grip(s,pick,...path[0]);for(const p of path)pick=g.move(...p).pick;
 return Array.from(pick);
}
function read(id){
 const m=S.labs.get(id),path=S.history(m,m.example);
 assert.equal(path.length,m.example.length+1);
 assert(S.load(m,JSON.stringify({proof:m.example})).proof);
 assert(!S.load(m,JSON.stringify({proof:m.task.example})).proof);
 for(let i=0;i<m.example.length;i++){
  const view=S.frame(m,path[i].state),[key,...args]=m.example[i];
  const c=view.controls.get(key);
  if(c.kind!=="drag"||c.trace)continue;
  const p=S.pointer(c,args);
  assert(S.same(S.act(view,[key,...p]),path[i+1].state),id+" teacher "+key);
 }
 const prior=path.at(-1).state.prior;
 const result=base=>{
   const v=S.frame(m,{base,prior});
   assert(!/(?:NaN|Infinity|undefined)/.test(v.reading));return v;
 };
 return {m,result};
}
{
 let checks=0;
 for(const [v,s] of F.labs.get("wall-friction").scenarios.entries()){
   const [w,m]=[[12,.25],[18,.375],[10,.5]][v],out=[];
   const low=w/(.6+.8*m),high=w/(.6-.8*m);
   for(let a=5;a<=60;a+=5)for(let b=5;b<=60;b+=5){
     const [pass,note]=s.judge([a,b]);
     assert.equal(pass,abs(a-low)<1e-7&&abs(b-high)<1e-7);
     if(pass)out.push([a,b]);
     const q=[a/5-1,b/5-1],signals=[a,b].map(n=>w-.6*n);
     for(const [j,n] of [a,b].entries()){
       const d=signals[j],mark=(d>0?"↑":d<0?"↓":"")+K.format(abs(d))+"/"+K.format(.8*n*m);
       assert(note.includes(mark+" N"),note);
       const h=100-2.8*d,x=j?460:410,dir=n===60?-1:1;
       const shift=q.slice();shift[j]+=dir;
       same(slide(s,q,[[x,h],[x,h+8.4*dir]]),shift);
       const off=j?10:-10,u=335-2.88*n+.6*off,z=38+2.16*n+.8*off;
       same(slide(s,q,[[u,z],[u-14.4*dir,z+10.8*dir]]),shift);
     }
     same(slide(s,q,[[435,111]]),q);
     checks++;
   }
   assert.equal(out.length,1);
   const note=s.judge([...out[0]].reverse())[1];
   assert(note.indexOf("↓")>=0&&note.indexOf("↓")<note.indexOf("↑"));
 }
 count.wall=checks;
}
{
 let checks=0,frames=0,passes=0;
 for(const [v,s] of F.labs.get("rotation-dynamics").scenarios.entries()){
   const [I,w,target,limit]=[[1,0,3,2],[2,0,2,1],[1,1,5.5,2]][v];
   for(let n=0;n<625;n++){
     const q=[0,1,2,3].map(i=>Math.floor(n/5**i)%5-2);
     const speed=t=>q.reduce((z,tau,i)=>z+tau*max(0,min(1,t-i))/I,w);
     const angle=t=>q.reduce((z,tau,i)=>{const d=max(0,min(1,t-i));return z+d*speed(i+d/2);},0);
     const fault=[0,1,2,3,4].find(k=>speed(k)<0||speed(k)>limit);
     const [pass,note]=s.judge(q);
     assert.equal(pass,fault==null&&angle(4)===target&&speed(4)===0);
     assert(note.includes(K.format(angle(4))+" rad"));
     if(fault!=null)assert(note.includes(" "+fault+" "),note);
     if(pass)passes++;
     checks++;
     if(n%13&&n!==24&&n!==600&&!pass)continue;
     for(const t of [0,.125,.33,.5,.79,1]){
       const theta=angle(4*t),trace=motion(s,q,t),m=clock(s,q,v,t);
       const needle=trace.find(([tag,x,y,a,b,c,w])=>tag==="L"&&x===100&&y===94&&w===5);
       close(needle[3],100+57*cos(theta));close(needle[4],94-57*sin(theta));
       const rings=trace.filter(a=>a[0]==="P"&&a[3]===4);
       assert.equal(rings.length,Math.ceil(abs(theta)/(2*PI)));
       const dot=m.forms.find(o=>o.kind==="ball"&&o.r===5&&o.at[1]===105);
       close(dot.at[0],126+60*cos(theta));close(dot.at[2],-60*sin(theta));
       assert.equal(m.forms.filter(o=>o.kind==="path").length,rings.length);
       frames++;
     }
   }
   const begin=F.initial(s);
   for(const [a,b] of [[2,-1],[-2,1],[1,-1],[-1,2],[0,0]]){
     for(const steps of [1,2,3,6,11,120]){
       const xy=Array.from({length:steps+1},(_,k)=>[235+174*k/steps,103-28*(a+(b-a)*k/steps)]);
       const expected=[0,1,2,3].map(k=>round(a+(b-a)*k/3)+2);
       same(slide(s,begin,xy),expected);
       same(slide(s,begin,xy.reverse()),expected);
     }
   }
 }
 Object.assign(count,{rotor:checks,rotorFrames:frames,rotorPasses:passes});
}
{
 const id="hookes-law",{result}=read(id);let checks=0;
 for(const [mass,masks] of [[0,[0,1,2,3]],[100,[1,3]],[200,[2,3]],[275,[0,1,2,3]]]){
  for(const mask of masks)for(let t=0;t<=100;t+=25)for(let g=0;g<=400;g+=25){
   const v=result([mass,mask,g,-1,t]);
   assert.equal(v.won,mass===275&&g===mass&&t===50);
   assert(v.reading.includes("Δx = "+(mass+50-t)/50+" cm"));
   if(g===200){
    const scale=B.build(id,v),pins=scale.forms.filter(o=>o.kind==="ball"&&o.r===3.6&&o.at[0]===114);
    const masses=[0,100,200].filter((_,i)=>!i||mask&1<<(i-1));
    same(pins.map(o=>o.at[1]),masses.map(m=>86+28*m/100));
    const teeth=scale.forms.filter(o=>o.kind==="rod"&&o.a[0]===103&&o.b[0]===114);
    for(const [i,o] of teeth.entries())close(pins[i].at[1]-o.b[1],14*(1-t/50));
    assert.equal(teeth.length,masses.length);
   }
   checks++;
  }
 }
 count.tare=checks;
}
{
 const id="force-time-profile",{result}=read(id),wins=[];
 let checks=0;
 for(let a=0;a<=6;a++)for(let b=0;b<=6;b++)for(let c=0;c<=6;c++){
   if(a+b+c!==12)continue;
   const v=result([a,b,c]),expected=a+b/2;
   assert(v.reading.includes("F₂ = "+b+" N"));
   assert(v.reading.includes("J₂ = "+expected+" N·s"));
   assert(v.reading.includes("v₂ = "+expected/2+" m/s"));
   assert(v.reading.includes("v₄ = 6 m/s"));
   const m=B.build(id,v);
   const dot=m.forms.find(o=>o.kind==="ball"&&o.r===3.5&&o.at[0]===234);
   close(dot.at[1],206-3.3*expected);
   if(v.won)wins.push([a,b,c]);
   const pins=[..."abc"].map((_,i)=>v.controls.get(["early","shear","late"][i]));
   for(const donor of pins){
     for(const recipient of pins){
       const q=[recipient.x,recipient.y];
       same(S.pointer(donor,q),q);
       same(S.pointer(donor,[recipient.x,199]),[donor.x,donor.y]);
     }
   }
   checks++;
 }
 assert.deepEqual(wins,[[5,4,3],[5,5,2]]);
 count.cams=checks;
}
{
 const id="kepler-orbits",{m}=read(id);
 let orbits=0,spokes=0,passes=0;
 for(const [p0,q0] of [[3,5],[3.5,4.5]])for(let p=1;p<=4;p+=.25){
  const q=8-p,b=sqrt(p*q),e=(q-p)/8;
  for(let d=12;d<=144;d+=3){
   const state={base:[p,q,d],prior:[[p0,q0,90,90]]},v=S.frame(m,state);
   const a=d*PI/180,dt=(a+e*sin(a))/(PI/2-e);
   assert.equal(v.won,abs(dt-1)<=.08&&e===(q0-p0)/4);
   if(v.won)passes++;
   const shutter=v.controls.get("shutter");
   const end=[232+100*cos(a),120-25*b*sin(a)];
   assert(shutter.trace&&shutter.x===332&&shutter.y===120);
   const exp=(from,...points)=>S.act(S.frame(m,from),["shutter",...points.flat().map(round)]);
   const inside=deg=>[232+100*cos(deg*PI/180),120-25*b*sin(deg*PI/180)];
   const shorter=inside(max(12,d-12)),full=inside(144);
   // A shot can extend but not erase itself. A fresh stroke may be shorter.
   const retained=exp(state,end,shorter);
   same(retained.base.slice(0,3),state.base);
   if(d>12)assert.equal(retained.base[3],max(12,d-12));
   const long=exp(state,end,full,shorter);
   same(long.base,[p,q,144,max(12,d-12)]);
   const fresh=exp(long,shorter,end);
   assert(S.same(fresh,state));
   assert(S.same(exp(state,[231,228],[130,210]),state));
   // A single saved endpoint still uses the exact legacy polar mapping.
   for(const [x,y] of [[332,120],[0,0],[120,7],[212,30],[231,230]]){
     const E=Math.atan2(max(0,120-y)/(25*b),(x-232)/100);
     const deg=3*max(4,min(48,round(E*60/PI)));
     same(exp(state,[x,y]).base,[p,q,deg]);
   }
   const projected=S.pointer(shutter,end);
   assert(S.same(S.act(v,["shutter",...projected]),state));
   const scale=B.build(id,v);
   const arcs=scale.forms.filter(o=>o.kind==="rod"&&[.74,1.25].includes(o.r)&&o.a[0]===240+19*(p-4)&&o.a[1]===123);
   const expected=[0,PI].reduce((n,start)=>n+Array.from({length:12},(_,i)=>(i+1)*PI/12)
    .filter(t=>t<(start===0?PI/2-e:a+e*sin(a))-1e-8).length,0);
   assert.equal(arcs.length,expected);
   for(const {b:[x,y,z]} of arcs){
     let E=Math.atan2((y-123)/(9*b),(240-x)/76);if(E<0)E+=2*PI;
     const ticks=(E-e*sin(E))*12/PI;
     close(ticks,round(ticks));
     // A point on the projected ellipse remains in the tilted orbital plane.
     close(z,sqrt(19**2-9**2)*(y-123)/9);
     spokes++;
   }
   orbits++;
  }
 }
 Object.assign(count,{orbits,spokes,orbitPasses:passes});
}
console.log("Physics",ja?"ja":"zh",JSON.stringify(count));
