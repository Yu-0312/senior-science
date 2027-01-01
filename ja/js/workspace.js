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
      const launch=recent.anchor.isConnected||recent.anchor.dataset.application?recent.anchor:
        Array.from(document.querySelectorAll("[data-instrument],[data-field-invite],[data-board-invite]")).find(a=>a.href===recent.path);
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
  function picture(parent,id,root="",preview){
    if(!catalog.has(id))return;
    const img=el("img","workspace-art",parent);
    img.alt="";img.decoding="async";img.width=640;img.height=320;
    img.addEventListener("error",()=>img.remove(),{once:true});
    const src=window.PhysicsLabSite.artwork(id,root);
    // The observer already schedules this image. A second lazy gate
    // can keep it blank as the student scrolls into view on WebKit.
    if(typeof preview==="function")preview(img,src);
    else {img.loading="lazy";img.src=src;}
    return img;
  }
  // The challenge names and photos are optional. Register a working link
  // immediately, even when the small title index is not cached yet.
  const indices=new Map();
  function titles(root,board=false){
    const key=board?"PhysicsInquiryIndex":"PhysicsFieldIndex";
    if(window[key])return Promise.resolve(window[key]);
    if(!indices.has(key))indices.set(key,new Promise(resolve=>{
      const script=document.createElement("script");
      script.src=root+"js/missions/"+(board?"inquiry":"field")+"-index.js?v="+window.PhysicsLabSite.build;
      script.onload=()=>resolve(window[key]);
      script.onerror=()=>{indices.delete(key);resolve(null);};
      document.head.append(script);
    }));
    return indices.get(key);
  }
  // Both languages and offline files use the same catalog order. A sheet
  // holds four rows of five drawings, indexed by the lesson's own id.
  function tile(a,id,data,root="",folder="applications"){
    const i=Array.from(data.keys()).indexOf(id);
    if(i<0)return;
    const image=el("span","board-invite-image",null);
    const img=el("img","",image);
    img.width=1600;img.height=640;img.alt="";img.decoding="async";
    img.style.left=-(i%5)*100+"%";img.style.top=-Math.floor(i%20/5)*100+"%";
    img.onerror=()=>image.remove();
    img.src=root+(document.documentElement.lang==="ja"?"../":"")+
      "icons/"+folder+"/set-"+Math.floor(i/20)+".webp?v="+window.PhysicsLabSite.build;
    a.prepend(image);
  }
  function inquiry(parent,id,root="",compact=false){
    if(!catalog.has(id))return;
    function link(label,title,application){
      const a=el("a",compact?"node-branch board-branch":"board-invite",parent);
      bind(a,id,{root,board:!application,application});
      const copy=compact?a:el("span","board-invite-copy",a);
      el(compact?"b":"span","",copy,label);
      const name=el(compact?"span":"strong","",copy,title);
      if(!compact)el("span","board-invite-arrow",a,"→").setAttribute("aria-hidden","true");
      return {a,name};
    }
    const {a,name}=link("図で解く","測定値を図で確かめよう");
    titles(root,true).then(data=>{
      const item=data?.get(id);
      if(!item)return;
      name.textContent=item[0];
      a.title=item[1];
      if(!compact)tile(a,id,data,root,"inquiry");
      const index=window.PhysicsApplicationIndex;
      const title=index?.get(id)?.[0];
      if(!title)return;
      const next=link("測定結果を使う",title,title).a;
      if(!compact)tile(next,id,index,root);
      a.after(next);
    });
    return a;
  }
  function stations(parent,id){
    if(!catalog.has(id))return;
    const group=el("div","guide-boards",parent);
    group.setAttribute("role","group");
    group.setAttribute("aria-label","図で解く");
    el("b","",group,"作図");
    ["1 回目","比較元","図で解く"].forEach((text,i)=>{
      const a=el("a","",group,text);
      bind(a,id,{board:true,demo:true,node:i+1});
      a.title="図で解く"+" · "+text;
    });
  }
  function offer(parent,id,root=""){
    if(!catalog.has(id))return;
    const set=el("div","workspace-invites",parent);
    inquiry(set,id,root);
    const a=el("a","field-invite",set);
    bind(a,id,{root,field:true});
    const lines=el("span","field-invite-copy",a);
    el("span","",lines,"応用実験");
    const name=el("strong","",lines,"発見を別の場面で試す");
    const arrow=el("span","field-invite-arrow",a,"→");
    arrow.setAttribute("aria-hidden","true");
    titles(root).then(data=>{
      const lab=data?.get(id);
      if(!lab)return;
      name.textContent=lab.title;
      a.title=lab.title;
      if(lab.solid){
        const photo=el("img","field-invite-art",null);
        photo.alt="";photo.width=144;photo.height=72;photo.decoding="async";
        photo.onerror=()=>photo.remove();
        photo.src=window.PhysicsLabSite.artwork(id,root,true);
        a.prepend(photo);
      }
    });
    return a;
  }
  function bind(a,id,opts={}){
    if(!catalog.has(id))return a;
    const part=opts.application?(opts.demo?"/teach/apply/"+opts.node:"/challenge"):opts.board?(opts.demo?"/teach/board/"+opts.node:"/challenge/board"):
      opts.field?(opts.demo?"/teach-field/1/start":"/transfer"):opts.meter?"/try":opts.parts?"/parts":opts.demo?"/demo":"/studio";
    const mode=opts.field&&opts.demo?"":"?view=3d";
    const path=(opts.root||"")+"missions.html"+mode+"#"+id+part;
    a.href=path;a.target="_blank";a.rel="noopener";
    if(opts.application)a.dataset.application=id;
    else if(opts.board)a.dataset.boardInvite=id;
    else if(opts.field)a.dataset.fieldInvite=id;
    else a.dataset.instrument=id;
    if(opts.label)a.textContent=opts.label;
    const summary=opts.application?opts.application:opts.board?(opts.demo?"授業用の図":"図で解く"):opts.field?(opts.demo?"授業の要点":"応用実験"):opts.parts?"装置ガイド":window.PhysicsLabVolumes.get(id)||catalog.get(id);
    a.title=summary;
    if(opts.preview)picture(a,id,opts.root,opts.preview);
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
      dlg.setAttribute("aria-label",opts.board||opts.application?summary+" · "+catalog.get(id):summary);
      const top=el("div","instrument-strip",dlg);
      const back=el("button","instrument-return",top,"← 戻る");
      back.type="button";
      const status=el("span","instrument-status",top,opts.field||opts.board||opts.application?summary:opts.parts?"装置ガイド":opts.demo?"立体演示":"立体実習");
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
        if(opts.application){
          const n=state.round+1;
          if(!state.application||state.teacher!==!!opts.demo||!Number.isInteger(n)||n<1||n>3)return;
          external.hash=id+(opts.demo?"/teach/apply/"+n:"/challenge");
          if(["2d","3d","chart"].includes(state.view))external.search="?view="+state.view;
          status.textContent=catalog.get(id)+" · "+(opts.demo?window.PhysicsApplicationIndex?.get(id)?.[n]||summary:"測定結果を使う")+(state.solved?" ✓":"");
          status.classList.toggle("verified",!!state.solved);
        }else if(opts.board){
          if(!state.board||state.teacher!==!!opts.demo)return;
          const n=state.node;
          if(opts.demo&&(!Number.isInteger(n)||n<1||n>3))return;
          external.hash=id+(opts.demo?"/teach/board/"+n:"/challenge/board");
          if(["2d","3d","chart"].includes(state.view))external.search="?view="+state.view;
          status.textContent=summary+(opts.demo?" · "+n+" / 3":"")+(state.solved?" ✓":"");
          status.classList.toggle("verified",!!state.solved);
        }else if(opts.field){
          if(!Number.isInteger(state.scenario)||state.scenario<1||state.scenario>3)return;
          const step=["start","near","change","pass"].includes(state.point)?"/"+state.point:"";
          const suffix=state.teacher?"/teach-field/"+state.scenario+step:"/transfer/"+state.scenario;
          external.search=state.solid?"?view=3d":"";
          external.hash=id+suffix;
          status.textContent=(state.teacher?"授業の要点":"応用実験")+" · "+state.scenario+" / 3"+(state.solved?" ✓":"");
          status.classList.toggle("verified",!!state.solved);
        }else if(opts.demo){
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
        if(!opts.demo&&!opts.parts&&!opts.field&&!opts.board&&!opts.application)window.dispatchEvent(new CustomEvent("instrument-closed",{detail:{id}}));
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
  // Launch the real activity for the selected instrument. Keep the original
  // lesson mounted behind the bench, including its selected teaching frame.
  const opticsNodes=Object.freeze({
    dark:"電流計はゼロ", trace:"同じ位置で", arrival:"どちらが先？",
    stop:"阻止電圧", sensor:"センサーを動かす", receiver:"八つのパルス",
    message:"光で絵を送る", fit:"三色目の光", guided:"光子と金属",
    mystery:"未知の金属", twins:"二枚の金属板"
  });
  function investigate(id, title, trigger) {
    if(!catalog.has(id))return;
    document.querySelector("dialog.investigate")?.close();
    const box=el("dialog","investigate",document.body);
    box.setAttribute("aria-labelledby","investigate-name");
    const head=el("div","investigate-head",box);
    el("strong","",head,title);
    const close=el("button","",head,"×");
    close.type="button";
    close.setAttribute("aria-label","閉じる");
    close.onclick=()=>box.close();
    box.addEventListener("click",e=>{
      if(e.target===box){
        const r=box.getBoundingClientRect();
        if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)box.close();
      }
      if(e.target.closest?.("a")&&!e.metaKey&&!e.ctrlKey&&!e.shiftKey&&!e.altKey)box.close();
    },true);
    box.addEventListener("keydown",e=>e.stopPropagation());
    box.addEventListener("close",()=>{
      box.remove();
      if(trigger?.isConnected&&!document.querySelector("dialog[open]"))trigger.focus({preventScroll:true});
    },{once:true});
    const presenting=document.body.classList.contains("stage-only");
    box.classList.toggle("is-teaching",presenting);
    const hero=el("div","investigate-preview",box);
    const img=picture(hero,id);
    if(img)img.loading="eager";
    const copy=el("div","",hero);
    const name=el("h2","",copy,title);name.id="investigate-name";
    const prompt=el("p","",copy,"条件を一つ変えて、二つの測定値から規則性を探そう。");
    titles("",true).then(data=>{
      const challenge=data?.get(id);
      if(challenge&&box.isConnected){
        const put=window.PhysicsLabSite?.typesetReading||((node,text)=>{node.textContent=text;});
        put(name,challenge[0]);put(prompt,challenge[1]);
        tile(menu.lastElementChild,id,data,"","inquiry");
        const moment=window.PhysicsBoardPreview?.(id);
        if(moment){
          const setup=el("small","board-setup",null,moment.axes);
          nav.before(setup);
          [...nav.querySelectorAll("a")].forEach((a,i)=>{
            window.PhysicsBoardLabel(a,id,i);
          });
        }
        const extra=window.PhysicsApplicationIndex?.get(id);
        if(!extra)return;
        const [application,...scenes]=extra;
        const strip=el("section","investigate-application",null);
        const go=el("a","",strip);
        bind(go,id,{application});
        tile(go,id,window.PhysicsApplicationIndex);
        el("b","",go,"測定結果を使う");
        el("strong","",go,application);
        el("span","",go,"→").setAttribute("aria-hidden","true");
        const options=el("details","",strip);
        el("summary","",options,"測定結果を使った実演");
        const nodes=el("div","",options);
        scenes.forEach((label,i)=>{
          const step=el("a","",nodes,label);
          bind(step,id,{application,demo:true,node:i+1});
        });
        options.open=presenting;
        row.after(strip);
      }
    });
    const menu=el("div","investigate-activities",box);
    function destination(label,question,options) {
      const a=el("a","",menu);bind(a,id,options);
      el("strong","",a,label);
      el("small","",a,question);
      el("span","",a,"→").setAttribute("aria-hidden","true");
    }
    destination("自由測定","装置を回し、測定値を一つ固定して比較する",{meter:true});
    destination("実験課題","この装置で課題を解く",{});
    destination("図で解く","予想し、測定してから図で解く",{board:true});
    const row=el("details","investigate-nodes",box);
    el("summary","",row,"図を使った実演");
    row.open=presenting;
    const nav=el("div","",row);
    ["1 回目","比較元","図で解く"].forEach((label,i)=>{
      const node=el("a","",nav);
      bind(node,id,{board:true,demo:true,node:i+1});
      el("span","",node,"0"+(i+1));
      el("strong","",node,label);
    });
    if(id==="photoelectric") {
      const next=el("a","investigate-dark",box,"Threshold · 電流計が両方ともゼロなら、電子はどちらからも出ていない？");
      next.href="#photoelectric?threshold=dark"+(presenting?"&teach=1":"");
      const nodes=el("details","investigate-optics",box);
      const heading=el("summary","",nodes,"光電効果の 11 場面を直接実演");
      const steps=el("div","",nodes);
      Object.entries(opticsNodes).forEach(([key,name],i)=>{
        const a=el("a","",steps);
        a.href="#photoelectric?threshold="+key+"&teach=1";
        el("span","",a,String(i+1).padStart(2,"0"));
        el("strong","",a,name);
      });
      nodes.open=presenting;
      heading.addEventListener("click",()=>{
        if(!nodes.open)requestAnimationFrame(()=>heading.scrollIntoView({block:"nearest"}));
      });
    }
    box.showModal();
  }
  window.PhysicsWorkspace={bind,picture,offer,inquiry,stations,investigate,opticsNodes};
})();
