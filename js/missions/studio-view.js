/* The same scene can be operated directly, by selecting a tool and tapping,
   or with arrow keys. Drag previews never advance a multi-step experiment. */
(function(kit){
  "use strict";
  const S=kit.studio;
  const clamp=(n,max)=>Math.min(max,Math.max(0,Math.round(n)));
  const anchor=(x,y)=>[clamp(x,480),clamp(y,240)];
  const ns="http://www.w3.org/2000/svg";
  // Preserve corners when compressing long strokes from a high-rate pointer.
  function extend(flat,[x,y]){
    if(x===flat.at(-2)&&y===flat.at(-1))return;
    flat.push(x,y);
    if(flat.length<=S.maxTrace*2)return;
    let least=Infinity,cut=2;
    for(let i=2;i<flat.length-2;i+=2){
      const ax=flat[i-2]-flat[i],ay=flat[i-1]-flat[i+1];
      const bx=flat[i+2]-flat[i],by=flat[i+3]-flat[i+1];
      const cost=Math.hypot(ax,ay)+Math.hypot(bx,by)-Math.hypot(ax-bx,ay-by);
      if(cost<least){least=cost;cut=i;}
    }
    flat.splice(cut,2);
  }
  // Keep quantities, units and their symbols together at ordinary line
  // breaks. Preserve the original spaces and separators for comparison,
  // copying and transcripts. Only a long field may wrap within itself.
  // Preserve both source text and copy/paste. Never split a short
  // measured value from its unit, even on a narrow projection.
  function appendQuantities(node,text){
    const numbers=/[+−-]?\d+(?:\.\d+)?(?:[–±]\d+(?:\.\d+)?)? [a-zA-ZμλΩ°℃%‰][a-zA-ZμλΩ°℃%‰²³⁰¹⁻⁴-⁹₀-₉]*(?:[·/][a-zA-ZμλΩ°℃²³⁰¹⁻⁴-⁹₀-₉]+)*/g;
    let pos=0;
    for(const match of text.matchAll(numbers)){
      const item=document.createElement("span");
      item.className="quantity";
      item.textContent=match[0];
      node.append(text.slice(pos,match.index),item);
      pos=match.index+match[0].length;
    }
    node.append(text.slice(pos));
  }
  function measurements(node,reading){
    if(node.textContent===reading)return;
    const fields=reading.split(/( +· +| {3,})/);
    const row=document.createDocumentFragment();
    for(let i=0;i<fields.length;i+=2){
      const group=document.createElement("span");
      group.className="measure-field";
      if(i){
        const sep=document.createElement("span");
        sep.className="measure-space";
        sep.textContent=fields[i-1];
        group.append(sep);
      }
      appendQuantities(group,fields[i]);
      row.append(group);
    }
    node.replaceChildren(row);
  }
  function diagram(parent) {
    const svg=document.createElementNS(ns,"svg");
    svg.setAttribute("viewBox","0 0 480 240");
    svg.setAttribute("aria-hidden","true");
    parent.append(svg);
    return svg;
  }
  // One static, lazy preview per visible card. No per-card animation loops.
  function previews(list){
    const render=box=>{
      if(!box.isConnected||box.firstChild)return;
      const spec=S.labs.get(box.dataset.preview);
      S.frame(spec,spec.initial,diagram(box));
    };
    const nodes=list.querySelectorAll("[data-preview]");
    if(!("IntersectionObserver" in window)){nodes.forEach(render);return;}
    const watcher=new IntersectionObserver(entries=>{
      for(const e of entries)if(e.isIntersecting){watcher.unobserve(e.target);render(e.target);}
    },{rootMargin:"240px"});
    nodes.forEach(box=>watcher.observe(box));
    return ()=>watcher.disconnect();
  }
  function mount({root,live,info,spec,teacher,el,button,link,route,modes,storageWarning,remember,fieldOffer}){
    const {id}=spec,origin="#"+id;
    const embedded=parent!==window&&location.protocol!=="file:"&&new URLSearchParams(location.search).get("inside")==="lesson";
    const relay=data=>{if(embedded)window.parent.postMessage({type:"bench-state",id,...data},location.origin);};
    if(embedded)document.documentElement.classList.add("inside-lesson");
    let revision=teacher?null:S.raw(id);
    let {steps,proof}=S.load(spec,revision);
    let current=steps.at(-1),view,selected=null,drag=null,pending=null,paused=false;
    let ink=[],drawing=false;
    let time=.37,request=0,stale=false,help=false,demo=-1,review=false;
    const media=matchMedia("(prefers-reduced-motion: reduce)");
    const samples=teacher?S.history(spec,spec.example):[];
    let chapterLink=false;
    document.title=spec.title+" · "+info.title;
    const crumbs=el("div","breadcrumb",root);
    link(crumbs,"back","‹  回動手實作","#list");
    el("span","topic",crumbs,String(info.no).padStart(3,"0")+"  /  "+info.unit+"  /  "+info.title);
    if(!embedded)link(crumbs,"parts-link","認識器材",origin+"/parts");
    const wrap=el("article","mission maker",root);
    wrap.classList.toggle("demo-mode",teacher);
    const heading=el("div","heading",wrap);
    const name=el("div","",heading);
    if(teacher)el("span","kicker",name,"LIVE DEMO");
    el("h1","",name,spec.title);
    modes(heading,origin,teacher?"demo":"studio");
    const line=el("div","milestones",wrap);
    const path=el("ol","study-path",line);
    const brief=el("p","story brief",wrap,spec.goal);
    brief.tabIndex=-1;
    const phases=spec.stages||[spec];
    const phaseLabel=i=>spec.chapters?.[i]||(i===phases.length-1?"實作挑戰":"探究 "+(i+1));
    const phaseStart=i=>Math.max(0,samples.findIndex(step=>step.state.prior?.length===i));
    const markers=phases.map((part,i)=>{
      const item=el("li","",path);
      if(!teacher)return item;
      const jump=button(item,"phase-jump",phaseLabel(i),()=>replay(phaseStart(i),true),"phase-"+i);
      jump.title=phaseLabel(i);
      return jump;
    });
    const destination=el("details","target-brief",line);
    el("summary","",destination,"最後目標");
    appendQuantities(el("p","muted",destination),spec.goal);
    let previousNode,nextNode,nodePosition;
    if(teacher){
      const transport=el("div","demo-stepper",line);
      previousNode=button(transport,"chip","‹",()=>replay(demo-1),"previous-node");
      previousNode.setAttribute("aria-label","上一個示範節點");
      nodePosition=el("span","",transport);
      nodePosition.setAttribute("aria-live","polite");
      nextNode=button(transport,"chip","下一步 ›",()=>{
        replay(demo<0?phaseStart(current.state.prior.length):demo+1);
      },"next-node");
    }
    let lastPhase=-1,bookmark=null;
    const warning=el("div","warning conflict",wrap);warning.hidden=true;
    warning.setAttribute("role","alert");
    const message=el("span","",warning);
    const reload=button(warning,"chip","載入最新進度",route,"reload");
    const work=el("div","work",wrap), bench=el("section","bench",work);
    const bar=el("div","row",bench);
    const badge=el("span","tag",bar,teacher?"投影實作":"操作區");
    const pause=button(bar,"link","暫停動畫",()=>{paused=!paused;animate();},"motion");
    const volume=kit.spatial?.mount({root,work,bench,bar,el,button,spec,grab,interact:c=>{
      if(!ready()||!view.controls.get(c.key)?.apply)return;
      if(c.kind==="drag"){
        volume?.pairViews(true);
        select(c.key);
        focusKey(c.key);board.scrollIntoView({block:"nearest"});
      }else apply([c.key]);
    }});
    const board=el("div","apparatus",bench);
    board.setAttribute("role","group");board.setAttribute("aria-label",info.title);
    const svg=diagram(board);
    const overlay=diagram(board);
    overlay.classList.add("stroke-layer");
    const stroke=document.createElementNS(ns,"polyline");
    const nib=document.createElementNS(ns,"circle");
    nib.setAttribute("r","4");
    overlay.append(stroke,nib);
    function drawStroke(c,points,committed=false){
      const show=!!c?.trace&&!!points?.length;
      overlay.style.visibility=show?"visible":"hidden";
      if(!show)return;
      overlay.classList.toggle("recorded",committed);
      stroke.setAttribute("points",[c.x,c.y,...points].join(" "));
      nib.setAttribute("cx",points.at(-2));nib.setAttribute("cy",points.at(-1));
    }
    const pins=el("div","pins",board);pins.setAttribute("aria-hidden","true");
    const dial=el("div","readings",bench);
    dial.id="studio-reading";
    // Compare against any recorded observation. Draw a still frame, never another timer.
    const paired=el("details","paired");
    const compareLabel=el("summary","",paired);
    const compareBody=el("div","pair-grid",paired);
    const panels=["對照","目前"].map(text=>{
      const p=el("div","",compareBody);
      const label=el("strong","",p,text);
      const image=diagram(el("div","preview",p));
      const value=el("div","pair-reading",p);
      return {label,image,value};
    });
    const tools=el("div","bench-tools",bench);
    const checkpoint=el("div","checkpoint",tools);
    const instruction=el("p","caption",checkpoint);
    let advance=null;
    const controls=el("div","instrument-controls",tools);
    const sketch=el("div","sketch",tools);
    const dots=button(sketch,"chip","分點描線",()=>{
      if(drawing){select(selected);return;}
      volume?.pairViews(true);
      drawing=true;updateSketch();
    },"draw-points");
    const attach=button(sketch,"chip","加入轉折點",mark,"bend");
    const erase=button(sketch,"chip","移除末點",()=>{
      pending=null;ink.splice(-2);
      if(ink.length)preview(selected,ink);
      else {scene(current.state);drawStroke();}
      updateSketch();
    },"erase-point");
    const finish=button(sketch,"chip","畫完",drop,"finish-path");
    const precision=el("div","precision",tools);
    const fine=el("span","muted",precision);
    const arrows=el("div","arrows",precision);
    const edits=el("div","small-actions edits",bench);
    const undo=button(edits,"link","↶ 上一步",()=>back(steps.length-2),"undo");
    const retry=button(edits,"link","重試本階段",()=>{
      const cut=steps.findLastIndex(step=>step.action?.[0]==="@next");
      if(cut>0)back(cut);
    },"retry-stage");
    const restart=button(edits,"link","重新操作",()=>{ask.hidden=false;cancel.focus({preventScroll:true});},"restart");
    const ask=el("div","small-actions",bench);ask.hidden=true;
    el("span","",ask,"清除這次操作？");
    const cancel=button(ask,"chip","取消",()=>{ask.hidden=true;restart.focus();},"cancel");
    button(ask,"chip","確定",()=>{ask.hidden=true;back(0);},"confirm");
    // New evidence must not insert a disclosure under the student's finger.
    bench.append(paired);
    const side=el("section","side",work);
    const status=el("div","verdict",side);
    const outcome=el("div","outcome",status);
    const stepCount=el("div","kicker",outcome);
    const result=el("h2","",outcome);
    result.tabIndex=-1;
    const reason=el("p","muted",outcome);
    reason.id="studio-reason";
    const tip=button(outcome,"chip","看一個線索",()=>{help=!help;feedback();},"hint");
    const next=embedded
      ?button(outcome,"primary","回到本題",()=>relay({close:true}),"return-to-lesson")
      :link(outcome,"primary","再試量測挑戰 →",origin+"/challenge");
    const think=el("div","rethink",status);
    let onward;
    el("strong","",think,teacher?"給學生的問題":"換個條件想一想");
    el("p","",think,spec.question);
    const demoBox=el("div","demonstration",side);
    if(teacher)side.prepend(demoBox);
    const journal=el("section","journal",side);
    const row=el("div","row",journal);
    el("h3","",row,"操作紀錄");
    const save=link(row,"link","下載紀錄","#");
    save.download=id+"-studio.txt";
    const log=el("ol","transcript",journal);
    if(!teacher){
      const old=S.previous(spec);
      if(old.length){
        const box=el("details","archive",journal);
        el("summary","",box,"歷次版本的實作紀錄");
        el("p","muted",box,spec.compatible && old.some(r=>r.version===2)
          ?"這項實驗沿用上一版的操作規則，可以接著上次的進度做。原始紀錄也有保留。"
          :"舊紀錄保留在原處。器材改版後，請用新方法實測。");
        for(const record of old){
          const down=link(box,"link","下載原操作"+" · v"+record.version,
            "data:application/json;charset=utf-8,"+encodeURIComponent(JSON.stringify({id,...record})));
          down.download=id+"-v"+record.version+".json";
        }
      }
    }
    let playback=null;
    const restore=button(journal,"chip","回看過關操作",()=>{
      review=true;playback=S.history(spec,proof);steps=playback;sync();
    },"proof");
    const replayBar=el("div","playback",journal);
    const prevFrame=button(replayBar,"chip","‹ 上一步",()=>{steps=playback.slice(0,steps.length-1);sync();},"previous-frame");
    const position=el("span","muted",replayBar);
    const nextFrame=button(replayBar,"chip","下一步 ›",()=>{steps=playback.slice(0,steps.length+1);sync();},"next-frame");
    const leave=button(journal,"chip","回到目前進度",()=>{
      review=false;playback=null;steps=S.load(spec,revision).steps;sync();
    },"leave");
    const foot=el("footer","",wrap);
    link(foot,"","回原實驗操作 ↗","index.html#"+id+"?step=try&explore=1");
    link(foot,"",teacher?"學生實作":"教師示範",origin+(teacher?"/studio":"/demo"));
    el("span","muted",foot,teacher?"課堂演示不儲存紀錄。":"專題進度獨立儲存在此瀏覽器。");
    function persist(){
      if(teacher||review)return;
      if(!stale){
        const stored=S.save(id,steps,proof,revision);
        if(stored===null)stale=true;
        else {
          revision=stored;
          if(steps.length>1)remember(id,work.classList.contains("with-model")?"model":"studio");
        }
      }
      if(stale||S.unavailable()){
        warning.hidden=false;reload.hidden=!stale;
        message.textContent=stale?"另一分頁已更新進度。此頁暫停儲存，請先下載想保留的紀錄。":storageWarning;
      }
    }
    function back(i) {
      if(i<0||review)return;
      steps=steps.slice(0,i+1);demo=-1;sync(true);
    }
    // Only a newly committed result may move the viewport. Keep the evidence
    // in sight, leave the camera alone and let the learner choose to continue.
    function reveal(box,focus){
      if(focus)focus.focus({preventScroll:true});
      const r=box.getBoundingClientRect();
      if(r.top>=0&&r.bottom<=innerHeight)return;
      if(r.top<0&&r.bottom-dial.getBoundingClientRect().top<=innerHeight){
        dial.scrollIntoView({block:"start",inline:"nearest"});
      }else box.scrollIntoView({block:r.height>innerHeight?"start":"nearest",inline:"nearest"});
    }
    function apply(action){
      const c=view.controls.get(action[0]);
      const state=S.act(view,action);
      pending=null;
      if(!state||review||steps.length>S.limit)return;
      if(S.same(state,current.state)){
        select(selected);live.textContent=view.reading;return;
      }
      const previous=view,keyboard=wrap.contains(document.activeElement)&&document.activeElement.matches(":focus-visible");
      steps.push({state,action,label:action[0]==="@next"?"新階段起點":c.label});demo=-1;sync(true);
      if(action[0]==="@next"){
        brief.focus({preventScroll:true});
        if(brief.getBoundingClientRect().top<0)brief.scrollIntoView({block:"start"});
        live.textContent=brief.textContent;
      }else if(!teacher&&view.met&&!previous.met&&advance&&!advance.disabled){
        reveal(advance,keyboard&&advance);
      }else if(!teacher&&view.won&&!previous.won){
        reveal(outcome,keyboard&&result);
      }
    }
    function comparison(){
      const idx=current.state.prior?.length||0;
      const entered=idx!==lastPhase;
      if(entered){
        help=false;bookmark=null;
        paired.open=false;
        lastPhase=idx;
      }
      if(entered){brief.replaceChildren();appendQuantities(brief,phases[idx].goal);}
      destination.hidden=idx===phases.length-1;
      markers.forEach((b,i)=>{
        b.setAttribute("aria-current",i===idx?"step":"false");
        const passed=i<idx||i===idx&&(view.met||view.won);
        b.classList.toggle("passed",passed);
        if(teacher)b.parentElement.setAttribute("aria-current",i===idx?"step":"false");
        b.replaceChildren();
        el("span","phase-number",b,passed?"✓":String(i+1));
        el("span","phase-name",b,phaseLabel(i));
        b.setAttribute("aria-label",(passed?"✓ ":"")+(i+1)+" · "+phaseLabel(i));
      });
      const start=steps.findLastIndex(step=>step.action?.[0]==="@next");
      retry.hidden=review||start<=0||start===steps.length-1;
      if(!steps.includes(bookmark)||bookmark===current)bookmark=null;
      const ref=bookmark||steps[start>0?start-1:0];
      paired.hidden=steps.length===1;
      if(paired.hidden)return;
      const number=steps.indexOf(ref);
      const name=bookmark?"紀錄 "+number:idx?"上一階段":"起點";
      const read=S.frame(spec,ref.state,panels[0].image).reading;
      panels[0].label.textContent=name;
      measurements(panels[0].value,read);
      measurements(panels[1].value,S.frame(spec,current.state,panels[1].image).reading);
      compareLabel.textContent="並排比較 · "+name+" ↔ "+"目前";
    }
    function feedback(){
      const full=steps.length>S.limit;
      const done=view.won;
      wrap.classList.toggle("solved",done);
      // Compare the conclusion with the trace or model that established it.
      // Leave the teacher's controls and the replay timeline where they are.
      if(done&&!teacher&&!review)bench.insertBefore(status,tools);
      else if(status.parentElement===bench)side.prepend(status);
      stepCount.textContent=(teacher?"DEMO":"STEP")+"  /  "+String(steps.length-1).padStart(2,"0");
      result.textContent=done?(embedded&&!teacher?"這次的發現":"✓ 實作成功"):review?"回看過關操作":full?"本次紀錄已滿":proof?"已過關，繼續探索":steps.length>1?"觀察變化":"從圖上開始";
      reason.textContent=done?spec.why:full?"可先下載紀錄，再重新操作。":help?view.hint:steps.length>1?current.label+" · "+view.reading:
        [...view.controls.values()].filter(c=>c.apply).map(c=>c.label).join("  ·  ");
      if(view.met&&!full){
        result.textContent="找到一組證據";
        reason.textContent=view.stage.carry?"保留這筆讀數，下一段將沿用實驗中的設定。":"保留這筆讀數後，器材會回到起點。試著找出下一次有哪些變化。";
      }
      if(done||help){const text=reason.textContent;reason.replaceChildren();appendQuantities(reason,text);}
      think.hidden=!spec.question||(!done&&(!teacher||!help&&!view.met));
      tip.hidden=done||full||view.met;tip.textContent=help?"收起線索":"看一個線索";
      tip.setAttribute("aria-pressed",String(help));
      next.hidden=!done||teacher;
      if(done&&!embedded&&!onward)onward=fieldOffer(status,id,teacher);
      if(onward)onward.hidden=!done;
      badge.textContent=view.met?"✓ 找到一組證據":done?"✓ 實作成功":review?"回看過關操作":teacher?"投影實作":"操作區";
      undo.disabled=restart.disabled=review||steps.length<2;
      restore.hidden=teacher||review||!proof;
      replayBar.hidden=!review;
      if(review){
        position.textContent=(steps.length-1)+" / "+(playback.length-1);
        prevFrame.disabled=steps.length<2;
        nextFrame.disabled=steps.length>=playback.length;
      }
      leave.hidden=!review;
    }
    function replay(i,byChapter=false) {
      if(i<0||i>=samples.length)return;
      chapterLink=byChapter;
      steps=samples.slice(0,i+1);demo=i;sync();
    }
    function nodeURL(){
      // Explicit teaching nodes are safe to share. Never encode a student's
      // actions, a custom demonstration or the answer in the student QR.
      if(!teacher)return;
      // Chapter links follow the start of a lesson even if its sample
      // demonstration takes a different number of gestures after an update.
      const href=origin+"/demo"+(chapterLink&&demo>=0?"/chapter-"+(current.state.prior.length+1):demo>0?"/"+demo:"");
      if(location.hash===href)return;
      try {window.history.replaceState(window.history.state,"",href);}catch{}
      const lang=document.getElementById("language");
      lang.hash=href;
    }
    if(teacher){
      const demoHead=el("div","row",demoBox);
      el("h3","",demoHead,"示範節點");
      const nodes=el("div","nodes",demoBox);
      const groups=phases.map((_,i)=>{
        const group=el("div","node-group",nodes);
        const header=el("span","node-title",group,(i+1)+" · "+phaseLabel(i));
        header.id="phase-title-"+i;
        group.setAttribute("role","group");group.setAttribute("aria-labelledby",header.id);
        return el("div","node-options",group);
      });
      // Do not print the winning option on the projected screen. Exact
      // actions belong to the transcript after the teacher has played them.
      samples.forEach((step,i)=>{
        const phase=step.state.prior.length;
        const start=i===0||step.action[0]==="@next";
        const last=i===samples.length-1||samples[i+1].action[0]==="@next";
        const control=start?null:S.frame(spec,samples[i-1].state).controls.get(step.action[0]);
        const kind=start?"起點":last?"揭曉":control.trace?"描線":control.kind==="drag"?"調整":"操作";
        const b=button(groups[phase],"chip",i+" "+kind,()=>replay(i),"demo-"+i);
        b.dataset.node=i;
        b.classList.toggle("answer-step",last);
      });
      if(window.PhysicsLabQR){
        const panel=el("dialog","studio-share",wrap);
        const title=el("h2","",panel,spec.title);title.id="student-qr";
        panel.setAttribute("aria-labelledby",title.id);
        el("p","muted",panel,"掃碼進入學生實作，示範步驟不會帶過去。");
        const to=new URL("missions.html",window.PhysicsLabSite.siteUrl);
        to.hash=id+"/studio";
        const code=el("div","studio-code",panel);
        code.innerHTML=window.PhysicsLabQR.svg(to.href);
        const url=el("input","",panel);url.readOnly=true;url.value=to.href;
        url.setAttribute("aria-label","分享連結");url.onfocus=()=>url.select();
        const actions=el("div","row",panel);
        const copy=button(actions,"chip","複製連結",async()=>{
          try{await navigator.clipboard.writeText(to.href);copy.textContent="已複製";}
          catch{url.focus();url.select();copy.textContent="請複製上方連結";}
        });
        button(actions,"chip","關閉",()=>panel.close(),"close-share");
        button(demoHead,"link share","學生實作 QR",()=>{
          copy.textContent="複製連結";panel.showModal();
        },"share");
      }
      const token=location.hash.split("/")[2]||"";
      const n=Number(/^chapter-([1-9]\d*)$/.exec(token)?.[1]);
      chapterLink=Number.isInteger(n)&&n<=phases.length;
      const requested=chapterLink?phaseStart(n-1):Number(token);
      demo=Number.isInteger(requested)&&requested>0&&requested<samples.length?requested:0;
      if(demo)steps=samples.slice(0,demo+1);
    }else demoBox.hidden=true;
    function history(){
      log.replaceChildren();log.scrollTop=0;
      const lines=[spec.title,phases[0].goal];
      const ordered=[];
      steps.forEach((step,i)=>{
        if(i===0)return;
        const read=S.frame(spec,step.state).reading;
        if(step.action[0]==="@next")lines.push("",phases[step.state.prior.length].goal);
        lines.push(i+" · "+step.label+"  "+read);
        if(i<steps.length-24)return;
        const item=el("li","",null);
        el("strong","",item,i+" · "+step.label);
        el("p","muted",item,read);
        if(step!==current){
          const b=button(item,"link pair-choice",bookmark===step?"取消對照":"拿來比較",()=>{
            bookmark=bookmark===step?null:step;
            comparison();history();
            paired.open=true;compareLabel.focus();
          },"compare-"+i);
          b.setAttribute("aria-pressed",String(bookmark===step));
        }
        ordered.push(item);
      });
      if(steps.length===1)el("li","muted",log,"每次操作都會留下讀數，拖曳到放手算一次。");
      else log.append(...ordered.reverse());
      if(view.won)lines.push(spec.why,spec.question||"");
      save.hidden=steps.length===1;
      save.href="data:text/plain;charset=utf-8,"+encodeURIComponent(lines.join("\n"));
      if(teacher){
        demoBox.querySelectorAll("[data-node]").forEach(b=>b.setAttribute("aria-pressed",String(Number(b.dataset.node)===demo)));
        demoBox.querySelectorAll(".node-group").forEach((g,i)=>g.classList.toggle("active",i===current.state.prior.length));
        previousNode.disabled=demo<=0;
        nextNode.disabled=demo===samples.length-1;
        const reveal=demo>=0&&demoBox.querySelector('[data-node="'+(demo+1)+'"]')?.classList.contains("answer-step");
        nextNode.textContent=demo<0?"回本段起點":reveal?"揭曉 ›":"下一步 ›";
        nodePosition.textContent=demo<0?"自由示範":demo+" / "+(samples.length-1);
      }
    }
    function scene(state){
      const frame=S.frame(spec,state,svg,time);
      measurements(dial,frame.reading);
      // A preview is not the recorded measurement offered by @next.
      if(advance)advance.hidden=state!==current.state;
      volume?.update(frame,!ready()||state!==current.state);
      pins.replaceChildren();
      for(const c of frame.controls.values())if(c.kind!=="btn"){
        const mark=el("span","pin "+c.kind,pins);
        mark.style.left=c.x/4.8+"%";mark.style.top=c.y/2.4+"%";
        mark.classList.toggle("selected",c.key===selected);
        mark.title=c.label;
        if(!c.apply)mark.classList.add("locked");
      }
      return frame;
    }
    function ready(){
      return !review&&steps.length<=S.limit;
    }
    const focusKey=k=>[...controls.children].find(b=>b.dataset.tool===k)?.focus({preventScroll:true});
    function updateSketch(){
      const c=view.controls.get(selected);
      sketch.hidden=!ready()||!c?.trace;
      if(sketch.hidden)return;
      instruction.textContent=drawing?"逐點按圖，按「畫完」送出。方向鍵移動，空白鍵加點，Enter 畫完。":
        "從圓點沿路描線，放開送出。也能分點描線，或用方向鍵移動、空白鍵加點。";
      dots.textContent=drawing?"取消描線":"分點描線";
      dots.setAttribute("aria-pressed",String(drawing));
      attach.hidden=!pending;erase.hidden=!ink.length;
      finish.hidden=!drawing&&!pending;
      finish.disabled=!ink.length&&!pending;
      fine.textContent=c.label+(ink.length?" · "+ink.length/2+" 點":"")+(pending?" · "+pending.join(", "):"");
    }
    function select(key){
      selected=key;pending=null;ink=[];drawing=false;
      for(const btn of controls.children)if(btn.dataset.kind==="drag")
        btn.setAttribute("aria-pressed",String(btn.dataset.tool===key));
      const chosen=view.controls.get(selected);
      bench.classList.toggle("tracing",!!chosen?.trace);
      precision.hidden=!chosen||!ready();
      instruction.textContent=review?"回看過關操作":chosen?"拖動圓點，或選工具後點圖。方向鍵微調，Enter 放下。":"按圖上的方點或下方按鈕。";
      fine.textContent=chosen?.label||"";
      scene(current.state);
      const last=current.action&&S.frame(spec,steps.at(-2).state).controls.get(current.action[0]);
      drawStroke(last,current.action?.slice(1),true);
      updateSketch();
    }
    function sync(changed=false){
      const focus=document.activeElement?.dataset.tool;
      drag=null;pending=null;ask.hidden=true;
      current=steps.at(-1);
      view=S.frame(spec,current.state);
      if(changed){
        if(view.won&&(!proof||steps.length-1<proof.length))proof=S.transcript(steps);
        persist();
      }
      relay({node:demo,complete:!teacher&&!!proof});
      controls.replaceChildren();
      advance?.remove();advance=null;
      let firstDrag=null;
      for(const c of view.controls.values()){
        const onward=c.key==="@next"&&!teacher&&ready();
        const b=button(onward?checkpoint:controls,"key tool "+c.kind,c.label,()=>{
          if(c.kind==="drag"){
            volume?.pairViews(true);
            if(!c.trace||!drawing||selected!==c.key)select(c.key);
            focusKey(c.key);
          }
          else apply([c.key]);
        });
        if(c.key==="@next")b.classList.add("advance");
        if(onward){
          advance=b;
          b.setAttribute("aria-describedby","studio-reading studio-reason");
          el("span","",b,"→ "+phaseLabel(current.state.prior.length+1));
          b.onkeydown=e=>{if(e.repeat&&e.key==="Enter")e.preventDefault();};
        }
        b.dataset.tool=c.key;b.dataset.kind=c.kind;
        b.disabled=!c.apply||!ready();
        if(c.kind==="drag"){
          if(c.apply&&!firstDrag)firstDrag=c.key;
          b.onkeydown=keys;
        }
      }
      select(view.controls.get(selected)?.kind==="drag"&&view.controls.get(selected).apply?selected:firstDrag);
      comparison();feedback();history();nodeURL();
      live.textContent=view.reading+(view.won?" · "+spec.why:advance?" · "+advance.textContent:"");
      if(focus&&focus!=="@next")focusKey(focus);
    }
    function animate(){
      cancelAnimationFrame(request);
      pause.hidden=media.matches;
      pause.textContent=paused?"繼續動畫":"暫停動畫";
      if(media.matches||paused)return;
      let then=performance.now();
      const tick=now=>{
        if(!wrap.isConnected)return;
        if(now-then>=50){
          const elapsed=Math.min(100,now-then);then=now;
          if(!document.hidden&&!drag&&!pending&&!ink.length){
            const rect=board.getBoundingClientRect();
            if(rect.bottom>0&&rect.top<innerHeight){
              time=(time+elapsed/4200)%1;
              S.frame(spec,current.state,svg,time);
            }
          }
        }
        request=requestAnimationFrame(tick);
      };
      request=requestAnimationFrame(tick);
    }
    function preview(key,points){
      const state=S.act(view,[key,...points]);
      if(state){
        scene(state);
        drawStroke(view.controls.get(key),points);
      }
    }
    // Freeze the original observation while its hardware is being moved.
    // A view change, cancellation or an unfinished preview cannot add a row.
    function grab(part){
      const original=view,c=view.controls.get(part.key);
      if(!c?.apply||!ready()||drag||drawing)return null;
      const path=[];
      select(c.key);
      return {
        preview(p){
          if(view!==original)return;
          if(c.trace)extend(path,p);
          preview(c.key,c.trace?path:S.pointer(c,p));
        },
        commit(p){
          if(view!==original)return;
          if(c.trace)extend(path,p);
          apply([c.key,...(c.trace?path:S.pointer(c,p))]);
        },
        cancel(){if(view===original)select(c.key);}
      };
    }
    function mark(){
      if(!pending||!view.controls.get(selected)?.trace)return;
      extend(ink,pending);
      pending=null;drawing=true;
      preview(selected,ink);updateSketch();
      live.textContent=fine.textContent;
    }
    function nudge(dx,dy){
      const c=view.controls.get(selected);
      if(!ready()||!c||drag)return;
      const [x,y]=pending||(ink.length?ink.slice(-2):[c.x,c.y]);
      pending=anchor(x+dx,y+dy);
      if(c.trace){
        const points=ink.slice();extend(points,pending);preview(c.key,points);
        updateSketch();
      }else{
        preview(c.key,pending);
        fine.textContent=c.label+" · "+pending.join(", ");
      }
      live.textContent=dial.textContent;
    }
    function drop(){
      if(pending||ink.length){
        if(pending)extend(ink,pending);
        apply([selected,...ink]);
        fine.textContent=view.controls.get(selected)?.label||"";
      }
    }
    const moves={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};
    function keys(e){
      if(e.altKey||e.metaKey||e.ctrlKey)return;
      const move=moves[e.key];
      if(!move&&!["Escape","Enter"," "].includes(e.key))return;
      e.preventDefault();
      if(e.currentTarget.dataset.tool!==selected)select(e.currentTarget.dataset.tool);
      if(move){const by=e.shiftKey?10:1;nudge(move[0]*by,move[1]*by);}
      else if(e.key==="Escape")select(selected);
      else if(e.key===" "&&view.controls.get(selected)?.trace)mark();
      else drop();
    }
    for(const [dx,dy,t,label] of [[-1,0,"←","向左"],[0,-1,"↑","向上"],[0,1,"↓","向下"],[1,0,"→","向右"]]){
      const b=button(arrows,"chip",t,()=>nudge(dx,dy));b.setAttribute("aria-label",label);
    }
    button(arrows,"chip","放下",drop,"drop");
    function at(event){
      const rect=board.getBoundingClientRect();
      return anchor((event.clientX-rect.x)*480/rect.width,(event.clientY-rect.y)*240/rect.height);
    }
    function near(point){
      const radius=Math.max(14,Math.min(30,20*480/board.getBoundingClientRect().width));
      let distance=radius,hit;
      for(const c of view.controls.values())if(c.kind!=="btn"&&c.apply){
        const d=Math.hypot(point[0]-c.x,point[1]-c.y);
        if(d<distance){distance=d;hit=c;}
      }
      return hit;
    }
    board.onpointerdown=e=>{
      if(!ready()||drag||e.button!==0||!e.isPrimary)return;
      const point=at(e),hit=near(point);
      const c=drawing?view.controls.get(selected):hit||view.controls.get(selected);
      if(!c)return;
      if(c.kind==="drag"&&!drawing)select(c.key);
      drag={id:e.pointerId,c,point,hit:!!hit,path:[]};
      board.setPointerCapture(e.pointerId);
    };
    board.onpointermove=e=>{
      if(e.pointerId!==drag?.id||drag.c.kind!=="drag")return;
      if(!drag.c.trace){preview(drag.c.key,S.pointer(drag.c,at(e)));return;}
      if(drawing){const pendingPath=ink.slice();extend(pendingPath,at(e));preview(drag.c.key,pendingPath);return;}
      for(const p of e.getCoalescedEvents?.()||[])extend(drag.path,at(p));
      extend(drag.path,at(e));preview(drag.c.key,drag.path);
    };
    board.onpointerup=e=>{
      if(e.pointerId!==drag?.id)return;
      const {c,point,hit,path}=drag, end=at(e);
      drag=null;
      if(c.kind==="tap"){
        if(near(end)?.key===c.key)apply([c.key]);else scene(current.state);
      }else if(c.trace&&drawing){
        pending=end;mark();
      }else if(hit&&!path.length&&Math.hypot(point[0]-end[0],point[1]-end[1])<1)select(c.key);
      else if(c.trace){extend(path,end);apply([c.key,...path]);}
      else apply([c.key,...S.pointer(c,end)]);
    };
    board.onlostpointercapture=board.onpointercancel=e=>{
      if(e.pointerId===drag?.id){
        drag=null;
        if(drawing&&ink.length)preview(selected,ink);
        else select(selected);
      }
    };
    media.addEventListener("change",animate);
    sync();animate();
    if(!teacher&&S.unavailable())persist();
    return ()=>{volume?.dispose();cancelAnimationFrame(request);media.removeEventListener("change",animate);};
  }
  Object.assign(S,{previews,mount});
})(window.ProbeLab);
