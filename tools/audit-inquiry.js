// node tools/audit-inquiry.js [path to missions folder] [actions per trial] > audit.json
// Difficulty indicators for manual review, not a model of real students.
"use strict";
const fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const dir=process.argv[2]||path.resolve(__dirname,"../js/missions");
const ctx=vm.createContext({window:{}});
for(const f of ["engine","catalog","scene","studio","mech-studio","wave-studio","em-studio"]){
  vm.runInContext(fs.readFileSync(path.join(dir,f+".js"),"utf8"),ctx);
}
const {catalog,studio:S}=ctx.window.ProbeLab;
const trials=128,budget=Number(process.argv[3]||8);
if(!Number.isInteger(budget)||budget<1||budget>S.limit)throw Error("invalid action budget");
const rows=catalog.map(([id,topic,unit])=>{
  const m=S.labs.get(id);
  let seed=1123;
  for(const c of id)seed=(Math.imul(31,seed)+c.charCodeAt(0))>>>0;
  const rand=n=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return Math.floor(seed*n/4294967296);};
  let actions=0,pattern=[],hits=0,shortest=null,steps=S.history(m,m.example);
  for(const [i,[key]] of m.example.entries()){
    if(key==="@next")continue;
    const c=S.frame(m,steps[i].state).controls.get(key);
    pattern.push(c.kind);
    actions++;
  }
  for(let j=0;j<trials;j++){
    let view=S.frame(m,m.initial);
    for(let n=1;n<=budget;n++){
      const choices=[...view.controls.values()].filter(c=>c.apply&&c.key!=="@next");
      if(!choices.length)break;
      const c=choices[rand(choices.length)];
      const a=c.kind==="drag"?[c.key,rand(481),rand(241)]:[c.key];
      const next=S.act(view,a);
      if(!next)throw Error(id+" invalid "+a);
      view=S.frame(m,next);
      // Never count pressing Continue as an achievement or a random choice.
      if(view.controls.get("@next")?.apply)view=S.frame(m,S.act(view,["@next"]));
      if(view.won){hits++;shortest=Math.min(shortest??n,n);break;}
    }
  }
  return {id,topic,unit,title:m.title,actions,pattern:pattern.join(" "),hits,shortest};
});
console.log(JSON.stringify({trials,budget,rows},null,2));
