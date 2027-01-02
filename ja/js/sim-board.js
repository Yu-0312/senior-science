/* Link the camera to the current lesson, including teacher jumps and Duo's
   embedded controls. The renderer reads the same clock and controls as the diagram.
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

  // The diagram, 3D grip and fine adjustment dialog all commit through the
  // original lesson input. Previewing never advances the clock, logs a
  // sample, resets a run or changes the learner's prediction.
  function lessonParts(ctx,refresh){
    const {root}=ctx,controls=new Map();
    let n=0,dialog=null;
    const locked=()=>!root.isConnected||document.documentElement.hasAttribute("data-embed-lab")||
      root.matches(".is-exploring,.is-exam,.is-touring,.is-path:not([data-step='try'])")||
      !!(PL.probing||ctx.applyingLink||ctx.tourInput);
    for(const [i,s] of ctx.states.entries()){
      const numeric=s.kind==="number",m=numeric?ctx.sliders[n++]:null;
      if(numeric?!m:!s.options?.length||s.multi)continue;
      const key="p"+i,source=m?.el||s.el;
      const usable=()=>!m?.off&&!source?.disabled&&!source?.closest("[hidden],[inert]")&&
        (numeric?m.max>m.min&&m.step>0:s.options.length>1);
      const snap=x=>{
        const low=m.from0,step=m.step;
        const v=low+Math.round((x-low)/step)*step;
        return Math.min(m.max,Math.max(m.min,Number(v.toPrecision(13))));
      };
      const label=m?.label||s.mode||source?.getAttribute("aria-label")||"";
      const names=s.labels||["オフ","オン"];
      const show=v=>numeric?m.display(v):names[s.options.indexOf(v)]||String(v);
      function commit(v,original){
        if(locked()||!usable()||original!==s.get())return;
        if(numeric?!Number.isFinite(v):!s.options.includes(v))return;
        const next=numeric?snap(v):v;
        if(next===original||numeric&&Math.abs(next-original)<1e-8*m.step)return;
        s.set(next);
        if(numeric&&s.get()!==original)m.el.dispatchEvent(new Event("lesson-adjusted"));
        refresh();
      }
      controls.set(key,{key,kind:numeric?"drag":"tap",label,s,m,show,snap,commit,
        get apply(){return usable();}});
    }
    function close(){
      if(!dialog)return;
      const old=dialog;
      dialog=null;
      old.close();
      old.remove();
    }
    function open(c,part,anchor){
      if(!c?.apply||locked()||dialog)return;
      const {s,m,show,snap,commit}=c;
      const original=s.get();
      let draft=original;
      const d=dialog=el("dialog","lesson-adjust",document.body);
      const title=part?.label||c.label;
      d.setAttribute("aria-label",title);
      const row=el("header","",d);
      el("strong","",row,title);
      const out=el("output","",row,show(draft));
      if(c.label&&!c.label.startsWith(title)&&!title.startsWith(c.label))el("p","axis-name",d,c.label);
      function finish(save=false){
        if(dialog!==d)return;
        close();
        if(save)commit(draft,original);
        if(anchor?.isConnected)anchor.focus({preventScroll:true});
      }
      d.addEventListener("cancel",e=>{e.preventDefault();finish();});
      // A touch release on a model can synthesize a click on the new
      // dialog or even one of its controls. Accept a pointer click only
      // after a new press inside this dialog. Keyboard and assistive
      // activation have detail 0 and need no pointer event.
      let pressed=false;
      d.addEventListener("click",e=>{
        if(e.detail&&!pressed){e.preventDefault();e.stopImmediatePropagation();}
        pressed=false;
      },true);
      d.addEventListener("pointercancel",()=>{pressed=false;},true);
      d.addEventListener("pointerdown",e=>{
        pressed=true;
        if(e.target!==d||!e.isPrimary||e.button!==0)return;
        const r=d.getBoundingClientRect();
        if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom){e.preventDefault();finish();}
      });
      d.addEventListener("keydown",e=>{
        e.stopPropagation();
        if(e.key==="Enter"&&e.target.tagName==="INPUT"){e.preventDefault();finish(true);}
      });
      let first;
      if(m){
        const group=el("div","axis-controls",d);
        const dec=button(group,"","−",()=>put(draft-m.step),"less");
        dec.setAttribute("aria-label","減らす");
        const r=first=el("input","",group);
        r.type="range";r.min=m.min;r.max=m.max;r.step=m.step;
        r.setAttribute("aria-label",c.label||title);
        const inc=button(group,"","+",()=>put(draft+m.step),"more");
        inc.setAttribute("aria-label","増やす");
        const ends=el("div","axis-ends",d);
        el("span","",ends,show(m.min));el("span","",ends,show(m.max));
        function put(v){
          draft=snap(v);r.value=draft;
          out.textContent=show(draft);
          r.setAttribute("aria-valuetext",out.textContent);
          inc.disabled=draft>=m.max;dec.disabled=draft<=m.min;
        }
        r.oninput=()=>put(r.valueAsNumber);
        put(original);
      }else{
        const group=el("div","axis-options",d);
        const choices=s.options.map((v,i)=>{
          const b=button(group,"",show(v),()=>{
            draft=v;out.textContent=show(v);
            choices.forEach(t=>t.setAttribute("aria-pressed",String(t===b)));
          },"option-"+i);
          b.setAttribute("aria-pressed",String(original===v));
          if(original===v)first=b;
          return b;
        });
      }
      const actions=el("footer","",d);
      button(actions,"","キャンセル",()=>finish(),"cancel");
      button(actions,"","適用",()=>finish(true),"apply");
      d.showModal();
      first?.focus({preventScroll:true});
    }
    function describe(node,part){
      const c=controls.get(part.key);
      if(!c?.apply||node.disabled){
        delete node.dataset.axis;
        node.removeAttribute("aria-haspopup");
        node.removeAttribute("aria-label");
        return;
      }
      node.dataset.axis=part.key;
      // Keep the text printed on the model in the accessible name, even
      // when a compact label exposes a more detailed parameter in the dialog.
      const visible=node.textContent.trim(),value=c.show(c.s.get());
      const name=visible&&!part.label.startsWith(visible)&&!visible.startsWith(part.label)?
        visible+" · "+part.label:visible.length>part.label.length?visible:part.label;
      const desc=name.includes(value)?name:name+" · "+value;
      if(node.getAttribute("aria-label")!==desc)node.setAttribute("aria-label",desc);
      node.setAttribute("aria-haspopup","dialog");
      node.title=desc+" · "+(c.m?"ドラッグで調整、タップで微調整":"タップして選択");
    }
    // The setting as printed on the apparatus. `full` follows the part name,
    // `brief` stands alone on a phone, where the leader shows which part it is.
    function reading(c,name){
      const value=c.show(c.s.get());
      const symbol=(c.label.match(/\s\|?([A-Za-zΑ-Ωα-ω][₀-₉ₐ-ₜ]?)\|?$/)||[])[1];
      if(!symbol)return {full:value,brief:/[^\d\s.,+−-]/.test(value)?value:""};
      const brief=symbol+" = "+value,last=name.trim().split(/\s+/).pop();
      return {full:last[0]===symbol[0]?"= "+value:brief,brief};
    }
    // The viewer owns the button's text, so the setting lives in an
    // attribute of its own element and is drawn by the stylesheet.
    function print(node,part){
      const c=controls.get(part.key),on=c?.apply&&c.m&&!node.disabled;
      const {full="",brief=""}=on?reading(c,part.label):{};
      let out=node.querySelector(".mark-value");
      node.classList.toggle("is-brief",!!brief);
      if(!full){out?.remove();return;}
      if(!out){
        out=document.createElement("b");out.className="mark-value";
        node.insertBefore(out,node.querySelector(".move-direction"));
      }
      if(out.dataset.full!==full)out.dataset.full=full;
      if(out.dataset.brief!==brief)out.dataset.brief=brief;
    }
    function grab(part,meter){
      const c=controls.get(part.key);
      if(!c?.apply||!c.m||locked())return;
      const original=c.s.get();
      el("span","grip-label",meter,part.label);
      el("span","grip-origin",meter,c.show(original));
      const draft=el("span","grip-next",meter);
      let shown=original,decoration;
      // The starting stop stays on the rail when dragging. Its diamond
      // and the two end ticks stay distinct on both light and dark rigs.
      function locate(svg,guide,y){
        const ns="http://www.w3.org/2000/svg";
        decoration=document.createElementNS(ns,"g");
        decoration.setAttribute("class","rail-marks");
        svg.prepend(decoration);
        function shape(tag,cls,pts){
          const q=document.createElementNS(ns,tag);
          q.setAttribute("class",cls);
          q.setAttribute("points",pts.map(p=>p.join(",")).join(" "));
          decoration.append(q);
        }
        const {track,start}=guide;
        shape("polyline","rail-shadow",track);
        for(const i of [0,track.length-1]){
          const [x,y]=track[i],point=track[i?i-1:1];
          if(!point)continue;
          const a=Math.atan2(point[1]-y,point[0]-x),u=Math.sin(a)*5,v=Math.cos(a)*5;
          shape("polyline","rail-stop",[[x-u,y+v],[x+u,y-v]]);
        }
        const {x,y:cy}=start;
        shape("polygon","rail-first",[[x-6,cy],[x,cy-6],[x+6,cy],[x,cy+6]]);
        const h=svg.clientHeight||svg.parentNode.clientHeight;
        const yy=track.map(p=>p[1]);
        // Put the reading on the side with the most space, including
        // the finger as well as the projected position of the instrument.
        meter.classList.toggle("rail-below",Math.min(y,...yy)+Math.max(y,...yy)<h);
      }
      const clear=()=>{
        decoration?.remove();
        meter.replaceChildren();
        meter.classList.remove("rail-below");
      };
      function preview([v]){
        if(!Number.isFinite(v))return;
        const next=c.snap(v);
        if(shown===next)return;
        shown=next;
        draft.textContent=shown===original?"":"→ "+c.show(shown);
      }
      return {locate,preview,commit:([v])=>{clear();c.commit(v,original);},cancel:clear};
    }
    function nudge(e){
      const node=e.target.closest?.("[data-axis]");
      if(!node||e.altKey||e.ctrlKey||e.metaKey||locked())return;
      const c=controls.get(node.dataset.axis);
      if(!c?.m||!c.apply)return;
      const {m,s}=c,v=s.get(),by=m.step*(e.shiftKey?10:1);
      const next={ArrowLeft:v-by,ArrowRight:v+by,ArrowUp:v+by,ArrowDown:v-by,Home:m.min,End:m.max}[e.key];
      if(next!==undefined){
        e.stopPropagation();e.preventDefault();c.commit(next,v);
      }
    }
    root.addEventListener("keydown",nudge);
    ctx.dispose(()=>{close();root.removeEventListener("keydown",nudge);});
    return {locked,controls,open,close,describe,reading,print,grab};
  }
  PL.lessonParts=lessonParts;

  function observation(ctx,cv) {
    return { p:ctx.states.map(s=>s.get()), r:ctx.readouts.map(r=>r.number),
      t:ctx.loops[0]?.t||0, s:cv.state||{}, guided:!!PL.ask?.guided?.(ctx.root) };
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
    const axes=lessonParts(ctx,invalidateInput),controls=axes.controls;
    let viewer=null,enabled=false,want=false,loading=false,gone=false;
    let drawId=0,last=-Infinity,lastTick=-Infinity,fullQuality=0;
    function render(now){
      drawId=0;
      if(!enabled||gone||document.hidden||!viewer)return;
      const delay=viewer.panel.querySelector('[data-engine="cpu"]')?140:48;
      if(now-last<delay){schedule();return;}
      const base=observation(ctx,cv);
      const locked=axes.locked();
      if(locked){viewer.cancelGrip();axes.close();}
      viewer.update({state:{base,prior:[]},controls},locked);
      last=now;
    }
    function schedule(){
      if(!drawId&&enabled&&!gone)drawId=requestAnimationFrame(render);
    }
    // Frame-rate limits apply to an animation, not to a new setting.
    // Otherwise a fast keyboard reversal can leave a CPU-rendered pin
    // on the opposite end of the rail when the learner picks it up.
    function invalidateInput(){
      last=-Infinity;
      schedule();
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
        axes.close();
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
      viewer=B.mount({root,work:wrap,bench:null,bar,el,button,spec,
        grab:part=>axes.grab(part,viewer.panel.querySelector(".model-reading")),
        interact:(tool,part,anchor)=>axes.open(tool,part,anchor),custom:{
        decorate:(node,i,part)=>{axes.describe(node,part);axes.print(node,part);},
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
    for(const type of ["input","change"])root.addEventListener(type,invalidateInput,opt);
    for(const type of ["click","pointerup","keyup"])root.addEventListener(type,changed,opt);
    const watch=new MutationObserver(changed);
    watch.observe(root,{attributes:true,attributeFilter:["class","data-step"]});
    document.addEventListener("visibilitychange",changed,opt);
    document.addEventListener("keydown",e=>{
      if(e.key!=="v"&&e.key!=="V"||e.metaKey||e.ctrlKey||e.altKey||e.repeat)return;
      if(e.target?.closest?.("dialog,[contenteditable],textarea,select,input:not([type=range])"))return;
      if(!root.isConnected||bar.offsetHeight===0)return;
      switchTo(!want,true);
    },opt);
    ctx.dispose(()=>{
      gone=true;watch.disconnect();clearTimeout(fullQuality);cancelAnimationFrame(drawId);
      cv.onState=null;viewer?.dispose();viewer=null;
    });
    ctx.view3d={set:switchTo,get on(){return enabled;},get busy(){return loading;},get stage(){return null;}};
    root._lab3d=ctx.view3d;
    if(!embedded&&(remembered.get(id)??/[?&]model=3d(?:&|$)/.test(location.hash)))switchTo(true);
  });
})(window.PhysicsLab);
