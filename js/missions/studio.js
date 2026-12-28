/* Each instrument owns its model, spatial controls, experiment and verdict.
   Persist a transcript of actions, never a supplied score or arbitrary state. */
(function (kit) {
  "use strict";
  const labs = new Map();
  const limit=640;
  const valid = a => Array.isArray(a) && a.length <= 256 && a.every(Number.isFinite);
  // Preserve raw instrument values separately from frozen, reproducible observations.
  const same = (a,b) => a===b || (Array.isArray(a) ? Array.isArray(b)&&a.length===b.length&&a.every((n,i)=>n===b[i]) :
    a.prior.length===b.prior.length&&same(a.base,b.base)&&a.prior.every((s,i)=>same(s,b.prior[i])));
  const stageState=(base,prior)=>Object.freeze({base,prior:Object.freeze(prior)});
  function lab(id,title,goal,why,initial,example,experiment) {
    if(labs.has(id)||!valid(initial)||!example.length)throw Error(id);
    labs.set(id,{id,title,goal,why,initial:Object.freeze(initial),example,experiment});
  }
  // Each checkpoint is a measurement predicate on the instrument, not a script.
  // Examples only drive the teacher replay. Any valid route can be used by a learner.
  function inquire(id,...parts){
    const spec=labs.get(id);
    if(!spec||spec.task||!parts.length)throw Error("inquiry "+id);
    const task=Object.freeze({...spec});
    const stages=parts.map(([goal,hint,example,test])=>{
      if(!goal||!hint||!example?.length||typeof test!=="function")throw Error(id);
      return {goal,hint,example,test};
    });
    stages.push({goal:task.goal,example:task.example});
    Object.assign(spec,{task,stages,initial:stageState(task.initial,[]),
      example:stages.flatMap((part,i)=>i?[["@next"],...part.example]:part.example)});
  }
  function frame(spec,state,svg=null,t=0.37) {
    if(!spec.task)return instrument(spec,state,svg,t);
    const {base,prior}=state,index=prior.length,part=spec.stages[index];
    const v=instrument(spec.task,base,svg,t);
    v.stage=part;
    v.state=state;
    v.spec=spec;
    v.met=part.test?!!part.test(base,prior):false;
    if(part.test){
      v.won=false;
      v.hint=part.hint;
      if(v.met){
        const key="@next",label=index+2===spec.stages.length?"保留讀數，進入挑戰":"保留讀數，繼續探究";
        v.controls.set(key,{key,label,kind:"btn",x:0,y:0,apply:()=>spec.task.initial});
      }
    }
    return v;
  }
  function instrument(spec,state,svg,t) {
    const controls=new Map();
    function add(kind,key,label,x,y,apply) {
      if(controls.has(key) || !Number.isFinite(x+y))throw Error(spec.id+" "+key);
      controls.set(key,{kind,key,label,x,y,apply});
    }
    const u={
      t,
      drag:(key,label,x,y,apply)=>add("drag",key,label,x,y,apply),
      tap:(key,label,x,y,apply)=>add("tap",key,label,x,y,apply),
      btn:(key,label,apply)=>add("btn",key,label,0,0,apply)
    };
    const [won,reading,hint]=kit.art.paint(svg,()=>spec.experiment(state,u));
    return {controls,won:!!won,reading,hint};
  }
  function act(view,action) {
    if(!Array.isArray(action))return null;
    const [key,x,y]=action;
    const ctrl=view.controls.get(key);
    if(!ctrl?.apply)return null;
    const drag=ctrl.kind==="drag";
    if(drag && (!Number.isInteger(x)||x<0||x>480||!Number.isInteger(y)||y<0||y>240))return null;
    if(action.length!==(drag?3:1))return null;
    const next=drag?ctrl.apply(x,y):ctrl.apply();
    if(!valid(next))return null;
    Object.freeze(next);
    if(!view.state)return next;
    const {prior,base}=view.state;
    return stageState(next,key==="@next"?[...prior,base]:prior);
  }
  function history(spec,actions) {
    const steps=[{state:spec.initial}];
    if(!Array.isArray(actions)||actions.length>limit)return steps;
    for(const action of actions) {
      const prev=steps.at(-1), view=frame(spec,prev.state);
      const state=act(view,action);
      if(!state)break;
      steps.push({action,state,label:action[0]==="@next"?"新階段起點":view.controls.get(action[0]).label});
    }
    return steps;
  }
  // An earned result can be kept independently of subsequent free experiments.
  const memory=new Map();
  let blocked=false;
  const key=id=>"probe-studio-v2-"+id;
  function raw(id){
    if(!blocked)try{return localStorage.getItem(key(id));}catch{blocked=true;}
    return memory.get(id)??null;
  }
  // v1 sessions remain readable and cannot satisfy a new checkpoint implicitly.
  function previous(spec){
    try{
      const text=localStorage.getItem("probe-studio-v1-"+spec.id);
      if(!text)return null;
      const data=JSON.parse(text);
      const actions=data?.proof?.length?data.proof:data?.actions;
      if(!Array.isArray(actions)||!actions.length)return null;
      const task=spec.task||spec,steps=history(task,actions);
      return {steps,actions,task,complete:steps.length===actions.length+1&&frame(task,steps.at(-1).state).won};
    }catch{return null;}
  }
  function load(spec,text=raw(spec.id)){
    let data;
    try{data=JSON.parse(text);}catch{}
    const steps=history(spec,data?.actions);
    let proof=null;
    if(data?.proof?.length) {
      const attempt=history(spec,data.proof);
      if(attempt.length===data.proof.length+1 && frame(spec,attempt.at(-1).state).won)proof=data.proof;
    }
    return {steps,proof};
  }
  const transcript=steps=>steps.slice(1).map(step=>step.action);
  function save(id,steps,proof,previous){
    if(raw(id)!==previous)return null;
    const data=JSON.stringify({actions:transcript(steps),proof});
    memory.set(id,data);
    if(!blocked)try{localStorage.setItem(key(id),data);}catch{blocked=true;}
    return data;
  }
  kit.studio={lab,inquire,previous,labs,limit,frame,act,same,history,raw,load,save,transcript,unavailable:()=>blocked};
})(window.ProbeLab);
