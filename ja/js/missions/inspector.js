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
    count.textContent="条件を満たしました"+"  ·  "+size+" "+"か所";
    if(!size){
      button(lists,"primary","絞り込みを解除",clear);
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

  S.inspect=function({root,info,spec,el,button,link}){
    const {id}=spec;
    const embedded=parent!==window&&location.protocol!=="file:"&&new URLSearchParams(location.search).get("inside")==="lesson";
    if(embedded)document.documentElement.classList.add("inside-lesson");
    document.title=info.title+" · "+"装置ガイド";
    const panel=el("section","parts-view",root);
    panel.dataset.id=id;
    const top=el("div","parts-heading",panel);
    if(!embedded)link(top,"back atlas-back","‹  装置図鑑","#parts");
    const title=el("h1","",top,info.title);
    title.id="parts-title";panel.setAttribute("aria-labelledby",title.id);
    const modes=el("div","modes",top);
    modes.setAttribute("role","group");
    modes.setAttribute("aria-label","装置ガイド");
    const view=button(modes,"","装置を知る",()=>mode(false),"study-parts");
    const quiz=button(modes,"","位置を探す",()=>mode(true),"locate-parts");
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
          status.textContent="現在は回転できません。装置図と解説は引き続き使えます。";
          section.disabled=true;quiz.disabled=true;
          scene.panel.classList.add("no-device");
          const image=el("img","",scene.panel.querySelector(".viewport"));
          image.alt=info.title;image.src=window.PhysicsLabSite.artwork(id);
          if(B.models.has(id))setup(B.build(id,frame).parts,false);
        }
      }
    });
    scene.panel.querySelector('[data-action="volume-close"]').hidden=true;
    scene.panel.querySelector(".volume-instruction").textContent="ドラッグか矢印キーで回転、2 本指で拡大・縮小。番号を押すと各部を確認できます。";
    const section=button(scene.views,"chip","拡大",()=>toggleZoom(!closeUp),"part-detail");
    section.setAttribute("aria-pressed","false");section.disabled=true;
    const rail=el("div","parts-info",tray);
    const entry=el("div","parts-copy",rail);
    entry.setAttribute("role","status");entry.setAttribute("aria-atomic","true");
    const counter=el("p","kicker",entry,"3D");
    const name=el("h2","",entry,"装置ガイド");
    const text=el("p","",entry,"図の番号を選び、いろいろな角度から装置を見てみよう。");
    const responses=el("p","parts-response",entry);responses.hidden=true;
    const share=window.PhysicsLabQR?button(rail,"link pin-qr","この部位を共有",sharePart,"share-part"):null;
    if(share)share.hidden=true;
    const keys=el("div","parts-index",rail);
    keys.setAttribute("role","group");keys.setAttribute("aria-label","部位を選ぶ");
    const actions=el("div","parts-actions",rail);
    const next=button(actions,"primary","次へ",advance,"next-part");
    next.disabled=true;
    if(embedded)button(actions,"link","実験に戻る",()=>{
      parent.postMessage({type:"bench-state",id,close:true},location.origin);
    },"close-parts");
    else link(actions,"link","やってみる →","?view=3d#"+id+"/studio");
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
      el("p","muted",box,"コードを読み取ると、この部位が開く。装置を回してほかの部品との位置関係を見よう。");
      el("div","studio-code",box).innerHTML=window.PhysicsLabQR.svg(target.href);
      const field=el("input","",box);field.readOnly=true;field.value=target.href;
      field.setAttribute("aria-label","共有リンク");field.onfocus=()=>field.select();
      const tools=el("div","row",box);
      const copy=button(tools,"chip","リンクをコピー",async()=>{
        try{await navigator.clipboard.writeText(target.href);copy.textContent="コピー済み";}
        catch{field.focus();field.select();copy.textContent="上のリンクをコピーしてください";}
      });
      button(tools,"chip","閉じる",()=>box.close(),"close-share");
      box.addEventListener("close",()=>{box.remove();share.focus({preventScroll:true});},{once:true});
      box.showModal();
    }
    function toggleZoom(on){
      closeUp=on;
      section.textContent=on?"全体を見る":"拡大";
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
        "NO. "+code(i)+"   ·   "+"確認済み"+" "+seen.size+" / "+parts.length;
      name.textContent=ask?"探してみよう"+" · "+caption(i):caption(i);
      text.textContent=ask?(miss>=0&&notes[i]?notes[i]:"図の中で位置を探して、該当する番号を押そう。"):notes[i]||spec.method;
      responses.hidden=!testing||(!correct&&miss<0);
      responses.textContent=final?"すべて見つかった。":correct?"正解！":miss>=0?
        code(miss)+" · "+caption(miss)+"。"+"別の角度からもう一度見てみよう。":"";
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
      next.textContent=final?"もう一度全体を見る":!testing&&!quiz.disabled&&seen.size===parts.length?"位置を探してみる":"次へ";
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
    }).catch(()=>{if(!disposed)status.textContent="部位の解説はまだダウンロードされていません。";});
    scene.toggle(true).then(()=>{if(!disposed)setup(scene.parts,true);});
    return ()=>{disposed=true;scene.dispose();if(embedded)document.documentElement.classList.remove("inside-lesson");};
  };
})(window.ProbeLab);
