/* Initial apparatus only. A camera selection isn't an experiment action.
   Sharing, inspecting or identifying a component never reads a student's run. */
(function(kit){
  "use strict";
  const S=kit.studio,B=kit.spatial;
  // Search within one component at a time. A query such as "單擺 光束"
  // should land on the gate, not on every part of a pendulum.
  const normalize=v=>v.normalize("NFKC").toLowerCase().trim();
  const code=i=>String(i+1).padStart(2,"0");
  const pinRoute=(id,i)=>"#"+id+"/parts/"+(i+1);
  S.partsList=function({lists,units,catalog,unit,term,lesson,el,link,button,illustration,count,clear}){
    const terms=normalize(term).split(/\s+/).filter(Boolean);
    const results=new Map();
    let size=0;
    for(const [id] of catalog){
      const info=lesson.get(id);
      if(unit&&info.unit!==unit)continue;
      const base=normalize([String(info.no).padStart(3,"0"),id,info.title,info.unit].join(" "));
      const hits=[];
      S.partCaptions.get(id).forEach((name,i)=>{
        const text=S.notes.get(id)[i],brief=base+" "+normalize(name);
        const index=brief+" "+normalize(text);
        if(!terms.every(t=>index.includes(t)))return;
        hits.push({name,i,clue:terms.some(t=>!brief.includes(t))?text:""});
        size++;
      });
      if(!hits.length)continue;
      if(!results.has(info.unit))results.set(info.unit,[]);
      results.get(info.unit).push({id,info,hits});
    }
    lists.replaceChildren();
    count.textContent="符合條件"+"  ·  "+size+" "+"個部位";
    if(!size){
      button(lists,"primary","清除篩選",clear);
      return;
    }
    for(const [topic,group] of results){
      const section=el("section","unit",lists);
      const header=el("h2","",section);
      el("span","unit-no",header,code(units.indexOf(topic)));
      el("span","",header,topic);
      el("span","unit-size",header,group.length);
      const grid=el("div","deck",section);
      for(const {id,info,hits} of group){
        const card=el("article","specimen",grid);
        const photo=link(card,"atlas-image",null,hits.length===S.notes.get(id).length?"#"+id+"/parts":pinRoute(id,hits[0].i));
        const number=String(info.no).padStart(3,"0");
        illustration(el("div","preview render",photo),id);
        const tag=el("h3","",photo);
        el("span","serial",tag,number);
        el("span","",tag,info.title);
        const targets=el("div","atlas-pins",card);
        for(const {name,i,clue} of hits){
          const target=link(targets,"",null,pinRoute(id,i));
          el("b","",target,code(i)+" ");
          el("span","",target,name);
          if(clue)el("small","",target," "+clue);
          target.setAttribute("aria-label",code(i)+" "+name+(clue?" "+clue:"")+" · "+info.title);
        }
      }
    }
  };

  // A first look at the initial instrument. No current, unfinished or
  // completed attempt is read here. Teacher links use the real start of
  // each chapter, even when a demo has several actions in that chapter.
  S.firstLook=function({root,info,spec,origin,part,el,button,link,modelLink,illustration,save}){
    const {id}=spec,number=String(info.no).padStart(3,"0");
    const panel=el("dialog","look",root);
    panel.setAttribute("aria-labelledby","look-title");
    panel.setAttribute("aria-describedby","look-question");
    const head=el("div","look-top",panel);
    el("span","look-no",head,number);
    el("span","",head,info.unit+"  /  "+info.title);
    const close=button(head,"look-close","×",()=>panel.close());
    close.setAttribute("aria-label","關閉預覽");
    close.autofocus=true;
    const body=el("div","look-body",panel);
    const intro=el("div","look-intro",body);
    el("h2","",intro,spec.title).id="look-title";
    el("p","look-question",intro,spec.question).id="look-question";
    const plate=el("div","look-plate",body);
    const frame=el("div","look-frame",plate);
    const scene=el("div","look-scene",frame);
    illustration(scene,id,true);
    const img=scene.querySelector("img");
    const caption=el("div","look-minor",plate);
    const current=el("span","",caption,"載入器材說明…");
    const lens=button(caption,"look-lens","放大",()=>setZoom(!zoom));
    lens.hidden=true;
    const nearby=link(caption,"look-near","轉動查看 →","#"+id+"/parts");
    const options=el("div","look-options",plate);
    options.setAttribute("role","group");options.setAttribute("aria-label","選擇部位");
    const detail=el("p","look-detail",plate);
    detail.setAttribute("role","status");
    detail.setAttribute("aria-atomic","true");
    const path=el("div","look-path",body);
    el("h3","",path,"動手試試");
    el("p","",path,spec.method);
    el("h3","",path,"示範節點");
    const chapters=el("ol","look-chapters",path);
    spec.chapters.forEach((name,i)=>{
      const node=link(el("li","",chapters),"",null,"#"+id+"/demo/chapter-"+(i+1));
      el("span","look-step",node,code(i));
      el("span","",node,name);
      node.setAttribute("aria-label","示範節點"+" "+(i+1)+" · "+name);
    });
    const foot=el("div","look-foot",panel);
    link(foot,"look-practice","動手實作","#"+id+"/studio");
    modelLink(foot,id,"立體操作","open-model primary");
    panel.addEventListener("click",e=>{
      if(e.target.closest("a"))save();
      if(e.target!==panel)return;
      const r=panel.getBoundingClientRect();
      if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)panel.close();
    },true);
    panel.addEventListener("close",()=>{
      panel.remove();
      if(origin.isConnected)origin.focus({preventScroll:true});
    },{once:true});
    panel.showModal();

    let zoom=false,picked=part>=0?part:0,spots=null,marker=null,buttons=[];
    function setZoom(value){
      zoom=value;
      lens.textContent=zoom?"全圖":"放大";
      lens.setAttribute("aria-label",zoom?"顯示完整器材":"放大所選部位");
      scene.classList.toggle("magnified",zoom);
    }
    function point(){
      const coords=spots?.[picked];
      if(!coords||!img?.isConnected||!img.naturalWidth)return;
      const [x,y]=coords;
      if(!marker){
        marker=el("span","look-pin",scene);
        marker.setAttribute("aria-hidden","true");
        lens.hidden=false;
        setZoom(false);
      }
      // Allow an optional close look at each part. Keep the crop inside
      // the drawing, including the very ends of long rails and wires.
      const limit=v=>Math.max(0,Math.min(100,(v-250)/5));
      scene.style.transformOrigin=limit(x)+"% "+limit(y)+"%";
      marker.style.left=x/10+"%";marker.style.top=y/10+"%";
    }
    function pick(index){
      picked=index;
      buttons.forEach((b,i)=>b.setAttribute("aria-pressed",String(i===picked)));
      const name=S.partCaptions.get(id)[picked];
      current.textContent=code(index)+"  /  "+name;
      nearby.href=pinRoute(id,index);
      nearby.setAttribute("aria-label","轉動查看 →"+" "+name);
      detail.replaceChildren();
      const spoken=el("span","look-spoken",detail,name+"。");
      spoken.lang=document.documentElement.lang;
      el("span","",detail,S.notes.get(id)[index]);
      point();
    }
    const ready=()=>{if(panel.isConnected&&buttons.length)point();};
    img?.addEventListener("load",ready,{once:true});
    // Some browsers resolve decode() before firing load on a cached image.
    img?.decode?.().then(ready,()=>{});
    // The photograph is an extra way to pick a part. Every choice also has
    // a full-size text button, accessible when the image is unavailable.
    scene.addEventListener("click",e=>{
      if(!marker||!buttons.length)return;
      const rect=scene.getBoundingClientRect();
      const distance=([x,y])=>Math.hypot(rect.left+x*rect.width/1000-e.clientX,rect.top+y*rect.height/1000-e.clientY);
      const nearest=spots.map(distance);
      pick(nearest.indexOf(Math.min(...nearest)));
    });
    options.addEventListener("keydown",e=>{
      if(e.altKey||e.metaKey||e.ctrlKey||!buttons.length)return;
      const delta={ArrowRight:1,ArrowDown:1,ArrowLeft:-1,ArrowUp:-1}[e.key];
      if(!delta&&e.key!=="Home"&&e.key!=="End")return;
      e.preventDefault();
      const i=buttons.indexOf(e.target);
      pick(delta?(i+delta+buttons.length)%buttons.length:e.key==="Home"?0:buttons.length-1);
      buttons[picked].focus();
    });
    B.load("js/missions/part-notes.js").then(()=>{
      if(!panel.isConnected)return;
      const names=S.partCaptions.get(id);
      buttons=names.map((name,i)=>{
        const b=button(options,"",null,()=>pick(i));
        el("b","",b,code(i));
        el("span","",b,name);
        return b;
      });
      pick(picked<names.length?picked:0);
    }).catch(()=>{
      if(panel.isConnected)current.textContent="部位說明尚未下載。";
    });
    B.load("js/missions/bench-pins.js").then(()=>{
      if(!panel.isConnected)return;
      spots=S.photoPins?.get(id);
      if(buttons.length)point();
    }).catch(()=>{}); // Text and the link to the model are still usable.
  };

  S.inspect=function({root,info,spec,el,button,link}){
    const {id}=spec;
    const embedded=parent!==window&&location.protocol!=="file:"&&new URLSearchParams(location.search).get("inside")==="lesson";
    if(embedded)document.documentElement.classList.add("inside-lesson");
    document.title=info.title+" · "+"器材導覽";
    const panel=el("section","parts-view",root);
    panel.dataset.id=id;
    const top=el("div","parts-heading",panel);
    if(!embedded)link(top,"back atlas-back","‹  器材圖鑑","#parts");
    const title=el("h1","",top,info.title);
    title.id="parts-title";panel.setAttribute("aria-labelledby",title.id);
    const modes=el("div","modes",top);
    modes.setAttribute("role","group");
    modes.setAttribute("aria-label","器材導覽");
    const view=button(modes,"","認識器材",()=>mode(false),"study-parts");
    const quiz=button(modes,"","找位置",()=>mode(true),"locate-parts");
    view.setAttribute("aria-pressed","true");quiz.setAttribute("aria-pressed","false");
    quiz.disabled=true;
    const bench=el("div","parts-bench",panel);
    const tray=el("div","parts-tray",bench);
    const seen=new Set();
    let picked=0,closeUp=false,testing=false,disposed=false,parts=[],notes=[],sequence=[],at=0;
    let correct=false,miss=-1,list=[];
    const caption=i=>S.partCaptions?.get(id)?.[i]||parts[i]?.label||"";
    const selected=i=>testing?correct?sequence[at]===i:miss===i:picked===i;
    const scene=B.mount({
      root,work:bench,bench:tray,el,button,spec,
      custom:{
        tab:view,visibility(){},
        overview(){if(closeUp)toggleZoom(false);},
        marker:i=>code(i),
        inspect:select,
        decorate(n,i){
          n.classList.toggle("pin-picked",selected(i));
          n.classList.toggle("pin-miss",testing&&!correct&&miss===i);
          n.setAttribute("aria-pressed",String(selected(i)));
          n.setAttribute("aria-disabled",String(testing&&correct));
          const title=testing?code(i):code(i)+" · "+caption(i);
          n.setAttribute("aria-label",title);
          n.title=title;
        },
        failure(){
          if(disposed)return;
          status.textContent="目前無法旋轉，仍可使用器材圖和文字說明。";
          section.disabled=true;quiz.disabled=true;
          scene.panel.classList.add("no-device");
          const image=el("img","",scene.panel.querySelector(".viewport"));
          image.alt=info.title;image.src=window.PhysicsLabSite.artwork(id);
          if(B.models.has(id))setup(B.build(id,frame).parts,false);
        }
      }
    });
    scene.panel.querySelector('[data-action="volume-close"]').hidden=true;
    scene.panel.querySelector(".volume-instruction").textContent="拖曳或用方向鍵旋轉，雙指縮放。按編號看部位。";
    const section=button(scene.views,"chip","看細節",()=>toggleZoom(!closeUp),"part-detail");
    section.setAttribute("aria-pressed","false");section.disabled=true;
    const rail=el("div","parts-info",tray);
    const entry=el("div","parts-copy",rail);
    entry.setAttribute("role","status");entry.setAttribute("aria-atomic","true");
    const counter=el("p","kicker",entry,"3D");
    const name=el("h2","",entry,"器材導覽");
    const text=el("p","",entry,"選擇圖上的編號，從不同角度看這組器材。");
    const responses=el("p","parts-response",entry);responses.hidden=true;
    const share=window.PhysicsLabQR?button(rail,"link pin-qr","分享這個部位",sharePart,"share-part"):null;
    if(share)share.hidden=true;
    const keys=el("div","parts-index",rail);
    keys.setAttribute("role","group");keys.setAttribute("aria-label","選擇部位");
    const actions=el("div","parts-actions",rail);
    const next=button(actions,"primary","下一件",advance,"next-part");
    next.disabled=true;
    if(embedded)button(actions,"link","返回實驗",()=>{
      parent.postMessage({type:"bench-state",id,close:true},location.origin);
    },"close-parts");
    else link(actions,"link","動手實作 →","?view=3d#"+id+"/studio");
    const status=el("p","muted parts-status",tray);
    status.setAttribute("role","status");
    const frame={...S.frame(spec,spec.initial),atlas:true};
    scene.update(frame,true);
    function sharePart(){
      if(testing||!parts[picked])return;
      const box=el("dialog","studio-share",panel);
      const heading=el("h2","",box,info.title+" · "+caption(picked));
      heading.id="pin-qr-title";box.setAttribute("aria-labelledby",heading.id);
      const target=new URL("missions.html",window.PhysicsLabSite.siteUrl);
      target.hash=pinRoute(id,picked);
      el("p","muted",box,"掃碼開啟這個部位。轉動器材，觀察它和其他零件的位置。");
      el("div","studio-code",box).innerHTML=window.PhysicsLabQR.svg(target.href);
      const field=el("input","",box);field.readOnly=true;field.value=target.href;
      field.setAttribute("aria-label","分享連結");field.onfocus=()=>field.select();
      const tools=el("div","row",box);
      const copy=button(tools,"chip","複製連結",async()=>{
        try{await navigator.clipboard.writeText(target.href);copy.textContent="已複製";}
        catch{field.focus();field.select();copy.textContent="請複製上方連結";}
      });
      button(tools,"chip","關閉",()=>box.close(),"close-share");
      box.addEventListener("close",()=>{box.remove();share.focus({preventScroll:true});},{once:true});
      box.showModal();
    }
    function toggleZoom(on){
      closeUp=on;
      section.textContent=on?"看整組":"看細節";
      section.setAttribute("aria-pressed",String(on));
      scene.focusPart(on?picked:-1);
    }
    function mode(test){
      if(test===testing||!parts.length)return;
      testing=test;
      at=0;correct=false;miss=-1;
      toggleZoom(false);
      if(scene.label.getAttribute("aria-pressed")==="false")scene.label.click();
      if(test){
        // Ask in a different order from the printed list. The pins stay put.
        sequence=parts.map((_,i)=>i);
        for(let i=sequence.length-1;i>0;i--){
          const j=Math.floor(Math.random()*(i+1));
          [sequence[i],sequence[j]]=[sequence[j],sequence[i]];
        }
        if(sequence[0]===picked&&sequence.length>1)[sequence[0],sequence[1]]=[sequence[1],sequence[0]];
      }
      paint();
    }
    function select(i){
      if(!parts[i])return;
      if(testing){
        if(correct)return;
        correct=sequence[at]===i;
        if(correct)picked=i;
        miss=correct?-1:i;
      }else picked=i;
      if(!testing||correct)seen.add(i);
      if(closeUp)scene.focusPart(i);
      if(!embedded&&!testing&&location.protocol!=="file:"){
        const to=pinRoute(id,picked);
        try{history.replaceState(history.state,"",to);}catch{/* Restricted iframe or history update limit. */}
        document.getElementById("language").hash=to;
      }
      paint();
    }
    function advance(){
      if(testing){
        if(!correct)return;
        if(at===sequence.length-1){mode(false);view.focus();return;}
        at++;miss=-1;correct=false;
        toggleZoom(false);
        paint();
        list[0].focus({preventScroll:true});
      }else{
        const i=parts.findIndex((_,j)=>j>picked&&!seen.has(j));
        const left=i<0?parts.findIndex((_,j)=>!seen.has(j)):i;
        if(left<0){mode(true);quiz.focus({preventScroll:true});}
        else select(left);
      }
    }
    function paint(){
      if(!parts.length)return;
      const ask=testing&&!correct;
      const i=testing?sequence[at]:picked;
      const final=testing&&correct&&at===parts.length-1;
      view.setAttribute("aria-pressed",String(!testing));
      quiz.setAttribute("aria-pressed",String(testing));
      panel.classList.toggle("locating",testing);
      section.disabled=ask||quiz.disabled;
      if(share)share.hidden=testing;
      counter.textContent=testing?(correct?"✓ ":"")+(at+1)+" / "+parts.length:
        "NO. "+code(i)+"   ·   "+"已看過"+" "+seen.size+" / "+parts.length;
      name.textContent=ask?"找一找"+" · "+caption(i):caption(i);
      text.textContent=ask?(miss>=0&&notes[i]?notes[i]:"從圖上找出它的位置，點選對應編號。"):notes[i]||spec.method;
      responses.hidden=!testing||(!correct&&miss<0);
      responses.textContent=final?"全都找到了。":correct?"找對了！":miss>=0?
        code(miss)+" · "+caption(miss)+"。"+"換個角度再試一次。":"";
      entry.classList.toggle("missed",testing&&!correct&&miss>=0);
      list.forEach((b,j)=>{
        b.querySelector("span").textContent=testing?"":caption(j);
        b.classList.toggle("read",!testing&&seen.has(j));
        b.classList.toggle("incorrect",ask&&miss===j);
        b.setAttribute("aria-pressed",String(selected(j)));
        b.setAttribute("aria-disabled",String(testing&&correct));
        b.setAttribute("aria-label",testing?code(j):code(j)+" · "+caption(j));
      });
      next.disabled=ask;
      next.textContent=final?"再看整組器材":!testing&&!quiz.disabled&&seen.size===parts.length?"試著找位置":"下一件";
      if(quiz.disabled&&seen.size===parts.length)next.hidden=true;
      scene.refreshLabels();
    }
    function setup(entries,live){
      if(!entries.length||parts.length)return;
      parts=entries;
      list=parts.map((part,i)=>{
        const b=button(keys,"",null,()=>select(i),"select-"+i);
        el("b","",b,code(i));el("span","",b,part.label);
        return b;
      });
      quiz.disabled=!live||parts.length<2;
      const requested=Number(location.hash.split("/")[2]);
      if(Number.isInteger(requested)&&requested>=1&&requested<=parts.length)picked=requested-1;
      seen.add(picked);paint();
    }
    B.load("js/missions/part-notes.js").then(()=>{
      if(disposed)return;
      notes=S.notes.get(id)||[];paint();
    }).catch(()=>{if(!disposed)status.textContent="部位說明尚未下載。";});
    scene.toggle(true).then(()=>{if(!disposed)setup(scene.parts,true);});
    return ()=>{disposed=true;scene.dispose();if(embedded)document.documentElement.classList.remove("inside-lesson");};
  };
})(window.ProbeLab);
