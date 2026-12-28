/* Each instrument owns its model, spatial controls, experiment and verdict.
   Persist a transcript of actions, never a supplied score or arbitrary state. */
(function (kit) {
  "use strict";
  const labs = new Map();
  const limit=640;
  const valid = a => Array.isArray(a) && a.length <= 256 && a.every(Number.isFinite);
  const same = (a,b) => a.length===b.length && a.every((n,i)=>n===b[i]);
  function lab(id,title,goal,why,initial,example,experiment) {
    if(labs.has(id)||!valid(initial)||!example.length)throw Error(id);
    labs.set(id,{id,title,goal,why,initial:Object.freeze(initial),example,experiment});
  }
  function frame(spec,state,svg=null,t=0.37) {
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
    return valid(next)?Object.freeze(next):null;
  }
  function history(spec,actions) {
    const steps=[{state:spec.initial}];
    if(!Array.isArray(actions)||actions.length>limit)return steps;
    for(const action of actions) {
      const prev=steps.at(-1), view=frame(spec,prev.state);
      const state=act(view,action);
      if(!state)break;
      steps.push({action,state,label:view.controls.get(action[0]).label});
    }
    return steps;
  }
  // An earned result can be kept independently of subsequent free experiments.
  const memory=new Map();
  let blocked=false;
  const key=id=>"probe-studio-v1-"+id;
  function raw(id){
    if(!blocked)try{return localStorage.getItem(key(id));}catch{blocked=true;}
    return memory.get(id)??null;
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
  kit.studio={lab,labs,limit,frame,act,same,history,raw,load,save,transcript,unavailable:()=>blocked};
})(window.ProbeLab);
