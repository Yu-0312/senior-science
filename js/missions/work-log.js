/* Optional badges use the actual lab predicates. Never infer completion
   from a flag, or write a score or transcript from the map. */
"use strict";
(function(){
  function check([id,version,raw]){
    const studio=self.ProbeLab.studio;
    const spec=studio.labs.get(id);
    if(!spec||typeof raw!=="string"||(version!==3&&!(version===2&&spec.compatible)))return;
    try{
      const {steps,proof}=studio.load(spec,raw);
      if(proof)return [id,{complete:true}];
      if(steps.length>1){
        const {state}=steps.at(-1);
        return [id,{phase:state.prior.length+1,count:spec.stages.length}];
      }
    }catch{ /* An unreadable record must not hide the rest of the map. */ }
  }
  const modules=["engine","catalog","scene","studio","mech-studio","wave-studio","em-studio","instruments"];
  if(typeof importScripts==="function"){
    self.window=self;
    importScripts(...modules.map(name=>name+".js"+self.location.search));
    self.onmessage=event=>self.postMessage(event.data.map(check).filter(Boolean));
    return;
  }
  // A blank frame in an offline lesson has a different document base.
  // Resolve the same localized model files next to this script and
  // execute in dependency order, without loading the UI or WebGL.
  const src=new URL(document.currentScript.src);
  self.replayReady=Promise.all(modules.map(name=>new Promise((resolve,reject)=>{
    const script=document.createElement("script");
    script.async=false;
    script.src=new URL(name+".js"+src.search,src).href;
    script.onload=resolve;script.onerror=reject;
    document.head.append(script);
  }))).then(()=>check);
})();
