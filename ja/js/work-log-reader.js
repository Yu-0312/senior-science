/* Replay a saved studio transcript only in the learner's path or map. */
(function(){
  "use strict";
  if(!window.PhysicsWorkspace||window.PhysicsWorkspace.workLog)return;
  // A file origin cannot reliably start a Worker. Only a page with a
  // saved transcript needs this replay engine. An empty child document
  // keeps the instrument models separate from the lesson's live 3D API.
  let replay;
  function localReplay(src){
    if(replay)return replay;
    const frame=document.createElement("iframe");
    frame.hidden=true;frame.inert=true;frame.tabIndex=-1;
    document.body.append(frame);
    replay=new Promise((resolve,reject)=>{
      const doc=frame.contentDocument;
      const script=doc.createElement("script");
      script.src=new URL(src,location.href).href;
      script.onload=()=>{
        const ready=frame.contentWindow?.replayReady;
        if(ready)resolve(ready);else reject(new Error("work-log"));
      };
      script.onerror=reject;
      doc.head.append(script);
    }).catch(error=>{
      frame.remove();replay=null;
      throw error;
    });
    return replay;
  }
  function workLog(src){
    if(location.protocol!=="file:")return new Worker(src);
    let closed=false;
    return {
      terminate(){closed=true;},
      async postMessage(rows){
        try{
          const check=await localReplay(src),out=[];
          let start=performance.now();
          for(const row of rows){
            if(closed)return;
            const result=check(row);
            if(result)out.push(result);
            // Let scrolling, changing level and cancelling a stale job
            // proceed between small groups of replayed observations.
            if(performance.now()-start>6){
              await new Promise(next=>setTimeout(next,0));
              start=performance.now();
            }
          }
          if(!closed)this.onmessage({data:out});
        }catch(error){if(!closed)this.onerror(error);}
      }
    };
  }
  window.PhysicsWorkspace.workLog=workLog;
})();
