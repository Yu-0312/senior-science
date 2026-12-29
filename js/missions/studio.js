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
    const stages=parts.map(([goal,hint,example,test,carry])=>{
      if(!goal||!hint||!example?.length||typeof test!=="function"||(carry&&typeof carry!=="function"))throw Error(id);
      return {goal,hint,example,test,carry};
    });
    stages.push({goal:task.goal,example:task.example});
    Object.assign(spec,{task,stages,initial:stageState(task.initial,[]),
      example:stages.flatMap((part,i)=>i?[["@next"],...part.example]:part.example)});
  }
  function frame(spec,state,svg=null,t=0.37) {
    if(!spec.task)return instrument(spec,state,svg,t);
    const {base,prior}=state,index=prior.length,part=spec.stages[index];
    const v=instrument(spec.task,base,svg,t,prior,!part.test);
    v.stage=part;
    v.state=state;
    v.spec=spec;
    v.met=part.test?!!part.test(base,prior):false;
    if(part.test){
      v.won=false;
      v.hint=part.hint;
      if(v.met){
        const key="@next",label=index+2===spec.stages.length?"保留讀數，進入挑戰":"保留讀數，繼續探究";
        v.controls.set(key,{key,label,kind:"btn",x:0,y:0,
          apply:()=>part.carry?part.carry(base,prior):spec.task.initial});
      }
    }
    return v;
  }
  // Test whole segments, including their endpoints. A sparse keyboard path
  // and a pointer moving quickly across a gate have the same meaning.
  const maxTrace=96;
  function trail(points,x,y,r) {
    for(let i=1;i<points.length;i++){
      const [a,b]=points[i-1],dx=points[i][0]-a,dy=points[i][1]-b;
      const t=Math.min(1,Math.max(0,((x-a)*dx+(y-b)*dy)/(dx*dx+dy*dy||1)));
      if((a+dx*t-x)**2+(b+dy*t-y)**2<=r*r)return true;
    }
    return false;
  }
  function instrument(spec,state,svg,t,prior=[],final=true) {
    const controls=new Map(),legacyControls=new Map();
    function add(kind,key,label,x,y,apply) {
      if(controls.has(key)||legacyControls.has(key)||!Number.isFinite(x+y))throw Error(spec.id+" "+key);
      controls.set(key,{kind,key,label,x,y,apply});
    }
    const u={
      t,phase:prior.length,prior,final,trail,
      // Replay an old instrument command without exposing it as a gesture,
      // keyboard control or a part on the current instrument. The same
      // bounds, state checks and stage tests apply to either generation.
      legacy(key,label,apply,kind="drag"){
        if(typeof key!=="string"||!key||key==="@next"||controls.has(key)||legacyControls.has(key)||
           !["drag","tap","btn"].includes(kind))throw Error(spec.id+" "+key);
        legacyControls.set(key,{kind,key,label,apply});
      },
      legacyTrace(key,label,x,y,apply){
        if(!Number.isFinite(x+y))throw Error(spec.id+" "+key);
        u.legacy(key,label,apply);
        Object.assign(legacyControls.get(key),{trace:true,x,y});
      },
      trace:(key,label,x,y,apply)=>{
        add("drag",key,label,x,y,apply);
        controls.get(key).trace=true;
      },
      drag:(key,label,x,y,apply)=>add("drag",key,label,x,y,apply),
      // Only a pointer on the physical scale feels its regular detents.
      // Keyboard nudges and saved transcripts keep their exact coordinates.
      detents(key,align){
        const c=controls.get(key);
        if(!c||c.kind!=="drag"||c.trace||typeof align!=="function")throw Error(spec.id+" "+key);
        c.align=align;
      },
      tap:(key,label,x,y,apply)=>add("tap",key,label,x,y,apply),
      btn:(key,label,apply)=>add("btn",key,label,0,0,apply)
    };
    const [won,reading,hint]=kit.art.paint(svg,()=>spec.experiment(state,u));
    return {controls,legacyControls,won:!!won,reading,hint};
  }
  function pointer(control,point){
    if(!control?.align)return point;
    const [x,y]=control.align(...point);
    return [Number.isInteger(x)&&x>=0&&x<=480?x:point[0],
      Number.isInteger(y)&&y>=0&&y<=240?y:point[1]];
  }
  function replayControl(view,key){
    return view.controls.get(key)??view.legacyControls?.get(key);
  }
  function act(view,action) {
    return advance(view,action,false);
  }
  function advance(view,action,replaying) {
    if(!Array.isArray(action))return null;
    const [key,x,y]=action;
    const ctrl=replaying?replayControl(view,key):view.controls.get(key);
    if(!ctrl?.apply)return null;
    const drag=ctrl.kind==="drag";
    if(ctrl.trace){
      if(action.length<3||action.length>2*maxTrace+1||action.length%2!==1)return null;
    }else if(action.length!==(drag?3:1))return null;
    const path=ctrl.trace?[[Math.round(ctrl.x),Math.round(ctrl.y)]]:null;
    for(let i=1;i<action.length;i+=2){
      const a=action[i],b=action[i+1];
      if(!Number.isInteger(a)||a<0||a>480||!Number.isInteger(b)||b<0||b>240)return null;
      if(path)path.push([a,b]);
    }
    const next=path?ctrl.apply(path):drag?ctrl.apply(x,y):ctrl.apply();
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
      const state=advance(view,action,true);
      if(!state)break;
      steps.push({action,state,label:action[0]==="@next"?"新階段起點":replayControl(view,action[0]).label});
    }
    return steps;
  }
  // An earned result can be kept independently of subsequent free experiments.
  const memory=new Map();
  let blocked=false;
  const key=(id,version=3)=>"probe-studio-v"+version+"-"+id;
  function raw(id){
    if(!blocked)try{
      const text=localStorage.getItem(key(id));
      if(text!=null||!labs.get(id)?.compatible)return text;
      // Only compatible instruments keep the same controls and decisions.
      // Even for these, load() replays the actions and checks the current goal.
      return localStorage.getItem(key(id,2));
    }catch{blocked=true;}
    return memory.get(id)??null;
  }
  // Never claim a retired control measured something on a new instrument.
  function previous(spec){
    const rows=[];
    for(const version of [2,1])try{
      const data=JSON.parse(localStorage.getItem(key(spec.id,version)));
      const actions=Array.isArray(data?.actions)?data.actions:[];
      const proof=Array.isArray(data?.proof)?data.proof:[];
      if(actions.length||proof.length)rows.push({version,actions,proof});
    }catch{}
    return rows;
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
  kit.studio={lab,inquire,previous,labs,limit,maxTrace,trail,frame,act,pointer,same,history,raw,load,save,transcript,unavailable:()=>blocked};
})(window.ProbeLab);
