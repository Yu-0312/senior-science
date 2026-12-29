/* Link the camera to the current lesson, including teacher jumps and Duo's
   embedded controls. The renderer never runs its own clock or sets a slider.
   Keep the calibrated diagram and its handles intact under the 3D layer. */
(function(PL){
  "use strict";
  if(!PL?._hooks||window.PhysicsLabNo3D)return;
  const sources=window.PhysicsLabBoards||{};
  const remembered=new Map();
  function el(tag,cls,parent,txt){
    const n=PL.el(tag,cls,parent);
    if(txt!==undefined)n.textContent=txt;
    return n;
  }
  function button(parent,cls,txt,fn,key){
    const n=el("button",cls,parent,txt);
    n.type="button";
    if(key)n.dataset.action=key;
    n.addEventListener("click",fn);
    return n;
  }

  function observation(ctx,cv) {
    return { p:ctx.states.map(s=>s.get()), r:ctx.readouts.map(r=>r.number),
      t:ctx.loops[0]?.t||0, s:cv.state||{} };
  }
  PL.boardObservation=observation;

  PL._hooks.onBuilt(ctx=>{
    const {id,root}=ctx,team=sources[id];
    if(!team)return;
    const cv=ctx.canvases.find(c=>c.isStage);
    const visual=root.querySelector(".sim-visual-panel"),wrap=visual?.querySelector(".sim-canvas-wrap");
    if(!wrap||!cv)return;
    const embedded=document.documentElement.hasAttribute("data-embed-lab");
    const bar=el("div","view3d-bar board-bar");
    visual.insertBefore(bar,wrap);
    const group=el("div","view3d-seg",bar);group.setAttribute("role","group");group.setAttribute("aria-label","表示");
    const b2=button(group,"","平面図",()=>switchTo(false,true),"flat");
    const b3=button(group,"","立体装置",()=>switchTo(true,true),"model");
    b2.title=b3.title="立体装置と平面図を切り替える（V）";
    const note=el("span","view3d-note",bar);note.setAttribute("role","status");
    const spec={id:"lesson:"+id,volume:team,title:PL.lesson(id)?.title||id};
    const live=()=>ctx.loops.some(loop=>loop.running);
    const controls=new Map();
    let viewer=null,enabled=false,want=false,loading=false,gone=false;
    let drawId=0,last=-Infinity,lastTick=-Infinity,fullQuality=0;
    function render(now){
      drawId=0;
      if(!enabled||gone||document.hidden||!viewer)return;
      const delay=viewer.panel.querySelector('[data-engine="cpu"]')?140:48;
      if(now-last<delay){schedule();return;}
      const base=observation(ctx,cv);
      viewer.update({state:{base,prior:[]},controls},true);
      last=now;
    }
    function schedule(){
      if(!drawId&&enabled&&!gone)drawId=requestAnimationFrame(render);
    }
    // Do not wake a stationary model. On pause the last frame is painted
    // again at full device resolution.
    function changed(){
      if(!enabled||gone)return;
      const now=performance.now();
      schedule();
      if(now-lastTick>130||!live()){
        clearTimeout(fullQuality);
        fullQuality=setTimeout(()=>{
          if(enabled&&!live())schedule();
        },192);
        lastTick=now;
      }
    }
    function visibility(active){
      enabled=active;
      b3.classList.toggle("is-on",active);
      b2.classList.toggle("is-on",!active);
      b3.setAttribute("aria-pressed",String(active));
      b2.setAttribute("aria-pressed",String(!active));
      root.classList.toggle("is-3d",active);
      wrap.classList.toggle("is-3d",active);
      if(viewer){
        viewer.views.hidden=!active;
        viewer.label.hidden=!active;
      }
      if(active){
        cv.onState=changed;
        last=-Infinity;schedule();
      }else{
        cv.onState=null;
        cancelAnimationFrame(drawId);drawId=0;
        clearTimeout(fullQuality);
      }
    }
    function failure(){
      if(gone)return;
      want=false;remembered.delete(id);
      if(viewer)viewer.toggle(false);
      note.textContent="立体装置を読みこめなかったので、平面図を使います";
    }
    function install(){
      const B=window.ProbeLab.spatial;
      viewer=B.mount({root,work:wrap,bench:null,bar,el,button,spec,custom:{
        module:"js/lab3d/board-"+team+".js",tab:b3,load:PL.view3d.load,
        moving:live,visibility,failure
      }});
      viewer.panel.classList.add("board-volume");
      viewer.views.classList.add("view3d-cams");
      viewer.label.classList.add("view3d-parts");
      viewer.views.setAttribute("role","group");
      viewer.views.setAttribute("aria-label","見る角度");
      bar.insertBefore(viewer.views,note);
      PL.view3d.cameraMenu(bar,viewer.views);
      bar.insertBefore(viewer.label,note);
      visibility(false);
    }
    async function switchTo(value,user=false){
      if(gone)return;
      want=value;
      if(user&&!embedded)remembered.set(id,value);
      note.textContent="";
      if(!value){
        if(viewer)await viewer.toggle(false);
        else visibility(false);
        b3.removeAttribute("aria-busy");
        return;
      }
      if(loading||enabled)return;
      loading=true;
      b3.setAttribute("aria-busy","true");
      try {
        if(!viewer){
          if(!PL.view3d?.load)throw Error("3D loader");
          await PL.view3d.load("js/missions/spatial.js");
          await PL.view3d.load("js/missions/volume.js");
          if(gone||!want)return;
          install();
        }
        if(want&&!gone)await viewer.toggle(true);
      }catch{failure();}
      finally{
        loading=false;b3.removeAttribute("aria-busy");
        if(!gone&&want&&!enabled)switchTo(true);
      }
    }
    visibility(false);
    const tick=ctx.onTick;
    ctx.onTick=(dt,t)=>{tick?.(dt,t);changed();};
    const opt=ctx.signal?{signal:ctx.signal}:false;
    for(const type of ["input","change","click","pointerup","keyup"])root.addEventListener(type,changed,opt);
    document.addEventListener("visibilitychange",changed,opt);
    document.addEventListener("keydown",e=>{
      if(e.key!=="v"&&e.key!=="V"||e.metaKey||e.ctrlKey||e.altKey||e.repeat)return;
      if(e.target?.closest?.("dialog,[contenteditable],textarea,select,input:not([type=range])"))return;
      if(!root.isConnected||bar.offsetHeight===0)return;
      switchTo(!want,true);
    },opt);
    ctx.dispose(()=>{
      gone=true;clearTimeout(fullQuality);cancelAnimationFrame(drawId);
      cv.onState=null;viewer?.dispose();viewer=null;
    });
    ctx.view3d={set:switchTo,get on(){return enabled;},get busy(){return loading;},get stage(){return null;}};
    root._lab3d=ctx.view3d;
    if(!embedded&&(remembered.get(id)??/[?&]model=3d(?:&|$)/.test(location.hash)))switchTo(true);
  });
})(window.PhysicsLab);
