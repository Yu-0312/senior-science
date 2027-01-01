// From a built tree: node tools/tests/lever-stop-test.js [--ja]
// The 240 N load rises 20 sin(angle) cm. Test the first actual obstruction,
// not a sample at the far side of the last integration interval.
"use strict";
const fs=require("node:fs"),path=require("node:path"),vm=require("node:vm"),assert=require("node:assert/strict");
const root=process.env.PL_ROOT||process.cwd(),dir=process.argv.includes("--ja")?"ja/":"";
const id="lever-machine",{sin,cos,atan2,PI,abs,hypot,round,min,max}=Math;
const close=(a,b,tol=3e-6)=>assert(abs(a-b)<tol,[a,b,tol].join(" / "));
function load(override){
 const ctx=vm.createContext({window:{}});
 for(const name of ["engine","catalog","scene","studio","mech","mech-studio"]){
   const f=name==="mech-studio"&&override?override:path.join(root,dir,"js/missions",name+".js");
   vm.runInContext(fs.readFileSync(f,"utf8"),ctx,{filename:f});
 }
 return ctx.window.ProbeLab.studio;
}
const S=load(process.env.LEVER_FILE),m=S.labs.get(id);
const old=process.env.LEVER_OLD&&load(process.env.LEVER_OLD);
const before=old&&old.labs.get(id);
const report={poses:0,full:[0,0,0,0],partial:[0,0,0,0],restored:0,continuations:0,oldDifferences:[0,0,0,0],over:0,blocked:0,partialFull:0,corrections:0};
const cover=new Set;
const frame=(K,lab,path)=>{
 const h=K.history(lab,path);
 assert.equal(h.length,path.length+1);
 return K.frame(lab,h.at(-1).state);
};
const same=(s,t)=>assert.equal(JSON.stringify(s),JSON.stringify(t));
const archives=path.join(root,"tools/tests/fixtures");
for(const sequence of [...fs.readdirSync(archives).filter(n=>/^studio-.*\.json$/.test(n))
 .map(n=>JSON.parse(fs.readFileSync(path.join(archives,n),"utf8"))[id]).filter(Boolean),m.example]){
 for(let j=0;j<=sequence.length;j++){
   const saved=S.load(m,JSON.stringify({actions:sequence.slice(0,j),proof:sequence}));
   assert(saved.proof);assert.equal(saved.steps.length,j+1);
   if(old){
     same(saved.steps.at(-1).state,old.history(before,sequence.slice(0,j)).at(-1).state);
     assert.equal(S.timeline(m).token(j),old.timeline(before).token(j));
   }
   report.restored++;
 }
}
// Independent reference via virtual work, using the speed of the moving attachment
// projected on the line to the winch and a finer scan than the visual simulation.
function reference(r,p,q){
 const stretch=t=>hypot(10*(p*cos(t)-q),65-10*p*sin(t));
 const wound=t=>stretch(0)-stretch(t);
 const F=t=>{
   const x=10*p*cos(t),y=10*p*sin(t),dx=10*q-x,dy=65-y;
   const v=(-y*dx+x*dy)/hypot(dx,dy);
   return 240*(20*cos(t))/v;
 };
 const top=PI/6,cap=7.5*r,limit=360/r;
 const steps=1024;
 let stop=top,reason=1;
 for(const [fault,excess] of [[2,t=>F(t)-limit],[3,t=>wound(t)-cap]]){
   for(let j=0;j<=steps;j++){
     let hi=j*top/steps;
     if(excess(hi)<=1e-7)continue;
     let lo=max(0,j-1)*top/steps;
     for(let n=0;n<36;n++){
       const m=(lo+hi)/2;
       if(excess(m)>1e-7)hi=m;else lo=m;
     }
     if(lo<stop){stop=lo;reason=fault;}
     break;
   }
 }
 return {F,wound,cap,limit,stop,reason};
}
const point=degrees=>[round(416+38*sin(PI*degrees/180)),round(120-38*cos(PI*degrees/180))];
const action=degree=>{
 const path=["wind"];
 for(let d=90;d<degree;d+=90)path.push(...point(d));
 path.push(...point(degree));
 return path;
};
const turn=action(360);
const rays=Array.from({length:359},(_,i)=>{
 const a=action(i+1),[x,y]=a.slice(-2),phase=atan2(x-416,120-y);
 return [a,(phase<0?phase+2*PI:phase)/(2*PI)];
});
for(const r of [5,6,7])for(let p=6;p<=12;p++)for(let q=2;q<=11;q++){
 const path=[["hatch"],["pivot",80,159],["hand",40*(r+2),63],["@next"],["clevis",100+22*p,67],["winch",100+22*q,210]];
 const f=frame(S,m,path),legacy=old&&frame(old,before,path);
 const {F,wound,cap,limit,stop,reason}=reference(r,p,q);
 const motor=S.act(f,["haul"]),base=motor.base;
 assert.equal(base[3],reason,"full "+[r,p,q,base[3],reason]);
 close(base[2],stop);close(base[5],wound(stop));
 same(base,S.act(f,turn).base);
 if(old)same(base,old.act(legacy,["haul"]).base);
 const full=S.frame(m,motor);
 assert.equal(full.won,reason===1);
 if(reason===2){
   assert(base[4]>=limit-1e-4);
   if(F(0)>limit)report.over++;else report.blocked++;
 }else if(reason===3)close(base[5],cap);
 else assert(wound(stop)<=cap+1e-8);
 report.poses++;report.full[reason]++;
 const stopAmount=wound(stop);
 for(const [cmd,fraction] of rays){
   const target=fraction*cap,state=S.act(f,cmd);
   assert(state);
   const [, ,a,flag,peak,taken]=state.base;
   const expected=target+1e-7<stopAmount?0:reason;
   assert.equal(flag,expected,"first event "+[r,p,q,cmd,flag,expected,target,stopAmount]);
   close(taken,min(target,stopAmount));close(wound(a),taken);
   assert(a<=stop+1e-7);
   if(flag===2)assert(peak>=limit-.0001);
   if(flag===3)close(taken,cap);
   if(flag===1)report.partialFull++;
   report.partial[flag]++;
   const was=old&&old.act(legacy,cmd);
   if(was){
     // Angle, wound length and sampled force stay bit-identical even
     // where the earlier code selected the wrong stop flag.
     same(was.base.filter((_,i)=>i!==3),state.base.filter((_,i)=>i!==3));
     if(flag!==was.base[3]){
       assert.equal(flag,0);
       assert([2,3].includes(was.base[3]));
       report.oldDifferences[was.base[3]]++;
     }
   }
   if(!flag&&(was&&was.base[3]!==flag||abs(target-stopAmount)<.25)){
     const v=S.frame(m,state);
     assert(!v.won&&v.controls.get("haul").apply);
     same(S.act(v,["haul"]).base,base);
     const saved=S.load(m,JSON.stringify({actions:[...path,cmd],proof:m.example}));
     assert(saved.proof);same(saved.steps.at(-1).state,state);
     // A return stroke to the uppermost stop may cross multiple quadrants.
     const rev=["wind"];
     for(let j=cmd.length-4;j>0;j-=2)rev.push(cmd[j],cmd[j+1]);
     rev.push(416,82);
     const back=S.act(v,rev).base;
     assert.equal(back[3],0);
     // The canonical integer handle at the start of each new drag
     // may differ by up to half a pixel on each axis. Include exactly
     // that archived angle instead of silently erasing real residuals.
     const start=2*PI*taken/cap;
     const grip=round(38*sin(start)),rise=round(38*cos(start));
     const signed=atan2(grip,rise);
     const angle=signed<0?signed+2*PI:signed;
     const residual=max(0,(start-angle)*cap/(2*PI));
     close(back[5],residual);
     close(wound(back[2]),back[5]);
     if(back[5]>3e-6)report.returnDrift=(report.returnDrift||0)+1;
     if(old){
       const prior=old.frame(before,was);
       same(old.act(prior,rev).base.filter((_,i)=>i!==3),back.filter((_,i)=>i!==3));
     }
     report.continuations++;
     if(was&&was.base[3]!==flag){
       report.corrections++;cover.add([r,p,q,cmd].join(","));
     }
   }
 }
}
// An archived hand trajectory that relies on a positive 0.00424 cm
// residual. A forced zero would incorrectly invalidate this proof.
const replay=[["hatch"],["pivot",80,159],["hand",280,63],["@next"],["clevis",254,67],["winch",210,210],
 ["wind",417,83],["wind",416,82],["wind",454,120,416,158,378,120,407,80]];
const v=frame(S,m,replay.slice(0,-1));
assert(v.state.base[5]>0&&v.state.base[5]<.005);
assert(v.reading.includes("Δℓ < 0.01 cm"),v.reading);
assert(S.load(m,JSON.stringify({proof:replay})).proof);
assert.deepEqual(report.full,[0,11,145,54]);
assert.equal(report.partial.reduce((a,b)=>a+b),75390);
if(old){
 assert.deepEqual(report.oldDifferences,[0,0,30,80]);
 assert.equal(report.corrections,110);report.distinctCorrections=cover.size;
}
console.log("Lever stops",dir||"zh",JSON.stringify(report));
