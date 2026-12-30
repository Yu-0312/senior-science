// node tools/audit-inquiry.js [path to missions folder] [actions per trial] [--aimed] [--only=id,id] [--seed=1123] [--trials=128] [--stages] > audit.json
// Difficulty indicators for manual review, not a model of real students.
"use strict";
const fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const dir=process.argv[2]||path.resolve(__dirname,"../js/missions");
const ctx=vm.createContext({window:{}});
for(const f of ["engine","catalog","scene","studio","mech-studio","wave-studio","em-studio"]){
  vm.runInContext(fs.readFileSync(path.join(dir,f+".js"),"utf8"),ctx);
}
const aimed=process.argv.includes("--aimed");
if(aimed){
  for(const f of ["spatial.js",...fs.readdirSync(dir).filter(p=>p.endsWith("-solids.js")&&!p.startsWith("field-")).sort()])
    vm.runInContext(fs.readFileSync(path.join(dir,f),"utf8"),ctx);
}
const {catalog,studio:S,spatial:B}=ctx.window.ProbeLab;
// Keep the original stream for comparisons. Use a separate seed to
// cross-check short runs before changing an experiment.
function numeric(name,fallback,min,max){
  const flag=process.argv.find(a=>a.startsWith("--"+name+"="));
  if(flag===undefined)return fallback;
  const raw=flag.slice(name.length+3);
  if(!/^\d+$/.test(raw)||Number(raw)<min||Number(raw)>max)throw Error("invalid "+name);
  return Number(raw);
}
const detail=process.argv.includes("--stages");
const salt=numeric("seed",1123,0,4294967295);
const trials=numeric("trials",128,1,4096),budget=Number(process.argv[3]||8);
if(!Number.isInteger(budget)||budget<1||budget>S.limit)throw Error("invalid action budget");
const only=process.argv.find(a=>a.startsWith("--only="))?.slice(7).split(",");
const rows=catalog.filter(([id])=>!only||only.includes(id)).map(([id,topic,unit])=>{
  const m=S.labs.get(id);
  let seed=salt;
  const passes=m.stages.map(()=>0);
  for(const c of id)seed=(Math.imul(31,seed)+c.charCodeAt(0))>>>0;
  const rand=n=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return Math.floor(seed*n/4294967296);};
  let actions=0,pattern=[],hits=0,shortest=null,steps=S.history(m,m.example);
  const tracks=new Map(),winAt=[];
  // A second probe assumes a student already knows how each part moves.
  // Sample the actual calibrated rail or pad, ignoring up to five unchanged
  // trials. Do not use demo positions, semantic hints or a progress gradient.
  function sample(c,part){
    if(c.kind!=="drag")return [c.key];
    if(!part?.kind){
      const a=[c.key,rand(481),rand(241)],turns=c.trace?rand(7):0;
      for(let i=0;i<turns;i++)a.push(rand(481),rand(241));
      return a;
    }
    const a=[c.key],N=c.trace?1+rand(7):1;
    for(let i=0;i<N;i++){
      const p=part.points;
      const x=rand(10001)/10000;
      if(part.kind==="slide"){
        const s=x*(p.length-1),j=Math.min(p.length-2,Math.floor(s));
        for(const coord of [3,4])a.push(Math.round(p[j][coord]+(s-j)*(p[j+1][coord]-p[j][coord])));
      }else{
        const y=rand(10001)/10000;
        for(const coord of [3,4])a.push(Math.round(p[0][coord]*(1-x)*(1-y)+p[1][coord]*x*(1-y)+
          p[2][coord]*x*y+p[3][coord]*(1-x)*y));
      }
      a[a.length-2]=Math.min(480,Math.max(0,a[a.length-2]));
      a[a.length-1]=Math.min(240,Math.max(0,a[a.length-1]));
    }
    return a;
  }
  function aim(view,choices){
    const state=JSON.stringify(view.state);
    let parts=tracks.get(state);
    if(!parts){
      parts=B.build(id,view).parts;
      tracks.set(state,parts);
    }
    for(let i=0;i<6;i++){
      const c=choices[rand(choices.length)],a=sample(c,parts.find(p=>p.key===c.key));
      const next=S.act(view,c.align?[c.key,...S.pointer(c,a.slice(1))]:a);
      if(!next)throw Error(id+" invalid "+a);
      if(i===5||JSON.stringify(next)!==state)return next;
    }
  }
  for(const [i,[key]] of m.example.entries()){
    if(key==="@next")continue;
    const c=S.frame(m,steps[i].state).controls.get(key);
    pattern.push(c.trace?"trace":c.kind);
    actions++;
  }
  for(let j=0;j<trials;j++){
    let view=S.frame(m,m.initial),stage=0;
    for(let n=1;n<=budget;n++){
      const choices=[...view.controls.values()].filter(c=>c.apply&&c.key!=="@next");
      if(!choices.length)break;
      const c=aimed?null:choices[rand(choices.length)];
      // A continuous path can cross several gates during one stroke. Count
      // one gesture even if it changes direction several times.
      const a=c?sample(c,null):null;
      const next=c?S.act(view,a):aim(view,choices);
      if(!next)throw Error(id+" invalid "+a);
      view=S.frame(m,next);
      // Never count pressing Continue as an achievement or a random choice.
      if(view.controls.get("@next")?.apply){
        passes[stage++]++;
        view=S.frame(m,S.act(view,["@next"]));
      }
      if(view.won){passes[stage]++;hits++;shortest=Math.min(shortest??n,n);winAt.push(n);break;}
    }
  }
  const row={id,topic,unit,title:m.title,actions,pattern:pattern.join(" "),hits,shortest};
  if(detail){
    if(passes.at(-1)!==hits||passes.some((k,i)=>k>(i?passes[i-1]:trials)))throw Error("invalid stages "+id);
    row.passes=passes;
  }
  if(aimed)row.withinEight=winAt.filter(n=>n<=8).length;
  return row;
});
console.log(JSON.stringify({trials,budget,...(salt!==1123||detail?{seed:salt}:{}),...(aimed?{aimed}:{}),rows},null,2));
