/* Open a dedicated bench inside a lesson. The parent never reconstructs
   measurements or assigns a score. A new tab always uses a standalone URL. */
(function(){
  "use strict";
  // Avoid fetching every investigation's question on the home screen.
  // The curriculum already has an entry for every available instrument.
  if(!window.PhysicsLabVolumes){
    const rows=window.PhysicsLabCurriculum.modules.flatMap(m=>m.experiments.map(x=>[x.id,x.title]));
    window.PhysicsLabVolumes=new Map(rows);
  }
  const catalog=window.PhysicsLabVolumes;
  // A browser swipe should dismiss the bench before leaving the lesson.
  // Keep the URL (including teacher parameters) and history state intact.
  let active=null, recent=null, serial=0;
  window.addEventListener("popstate",event=>{
    const key=event.state?.plBench;
    if(active && key!==active.key)active.close();
    if(!active && key && key===recent?.key && recent.url===location.href){
      const launch=recent.anchor.isConnected?recent.anchor:
        Array.from(document.querySelectorAll("[data-instrument]")).find(a=>a.href===recent.path);
      launch?.click();
    }
  });
  function el(tag,cls,parent,text){
    const n=document.createElement(tag);
    n.className=cls;
    if(text!=null)n.textContent=text;
    if(parent)parent.append(n);
    return n;
  }
  function picture(parent,id,root=""){
    if(!catalog.has(id))return;
    const img=el("img","workspace-art",parent);
    img.alt="";img.loading="lazy";img.decoding="async";img.width=640;img.height=320;
    img.addEventListener("error",()=>img.remove(),{once:true});
    img.src=window.PhysicsLabSite.artwork(id,root);
    return img;
  }
  function bind(a,id,opts={}){
    if(!catalog.has(id))return a;
    const path=(opts.root||"")+"missions.html?view=3d#"+id+(opts.parts?"/parts":opts.demo?"/demo":"/studio");
    a.href=path;a.target="_blank";a.rel="noopener";
    a.dataset.instrument=id;
    if(opts.label)a.textContent=opts.label;
    const summary=opts.parts?"装置ガイド":window.PhysicsLabVolumes.get(id)||catalog.get(id);
    a.title=summary;
    if(opts.preview)picture(a,id,opts.root);
    // Local archives open a sibling file directly. Some browsers give each
    // file an opaque origin and cannot keep two windows in sync.
    if(location.protocol==="file:"||!window.HTMLDialogElement?.prototype.showModal)return a;
    a.setAttribute("aria-haspopup","dialog");
    a.addEventListener("click",event=>{
      if(event.metaKey||event.ctrlKey||event.shiftKey||event.altKey||event.button)return;
      event.preventDefault();
      event.stopPropagation();
      if(active)return;
      const url=location.href;
      let key;
      if(history.state?.plBench && history.state.plBench===recent?.key && recent.path===a.href){
        key=recent.key;
      }else{
        try{
          key=Date.now()+"-"+(++serial);
          history.pushState({...history.state,plBench:key},"",url);
        }catch{key=null;}
      }
      if(key)recent={anchor:a,key,url,path:a.href};
      const dlg=el("dialog","instrument-dialog",document.body);
      dlg.setAttribute("aria-label",summary);
      const top=el("div","instrument-strip",dlg);
      const back=el("button","instrument-return",top,"← 戻る");
      back.type="button";
      const status=el("span","instrument-status",top,opts.parts?"装置ガイド":opts.demo?"立体演示":"立体実習");
      status.setAttribute("role","status");
      const external=el("a","instrument-out",top,"別タブで開く ↗");
      external.rel="noopener";external.target="_blank";external.href=path;
      const frame=el("iframe","instrument-frame");
      frame.title=summary;frame.allowFullscreen=true;
      const address=new URL(path,location.href);
      address.searchParams.set("inside","lesson");
      let completed=false;
      function message(e){
        if(e.source!==frame.contentWindow||e.origin!==location.origin||e.data?.type!=="bench-state"||e.data.id!==id)return;
        const state=e.data;
        if(state.close){dismiss();return;}
        if(opts.demo){
          external.hash=id+"/demo"+(Number.isSafeInteger(state.node)&&state.node>0?"/"+state.node:"");
        }else if(state.complete){
          status.textContent="✓ 実習成功";status.classList.add("verified");
          completed=true;
        }
      }
      window.addEventListener("message",message);
      function close(){
        if(active?.dialog!==dlg)return;
        active=null;
        window.removeEventListener("message",message);
        dlg.close();
        dlg.remove();
        if(a.isConnected && location.href===url)a.focus({preventScroll:true});
        if(completed)window.dispatchEvent(new CustomEvent("instrument-finished",{detail:{id}}));
        if(!opts.demo&&!opts.parts)window.dispatchEvent(new CustomEvent("instrument-closed",{detail:{id}}));
      }
      function dismiss(){
        if(active?.dialog!==dlg)return;
        close();
        if(key && history.state?.plBench===key)history.back();
      }
      active={key,dialog:dlg,close};
      back.onclick=dismiss;
      // Do not fire the enclosing lesson's shortcuts from the dialog bar.
      dlg.addEventListener("keydown",event=>event.stopPropagation());
      dlg.addEventListener("cancel",event=>{event.preventDefault();dismiss();});
      dlg.addEventListener("close",dismiss,{once:true});
      frame.src=address.href;
      dlg.appendChild(frame);
      dlg.showModal();
    });
    return a;
  }
  window.PhysicsWorkspace={bind,picture};
})();
