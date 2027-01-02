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
  const {appendQuantities}=kit;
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
  // A shared URL may follow a moved chapter. An observation must identify
  // the exact, still reproducible reading, never the fallback chapter start.
  function observationPair(spec,timeline,samples){
    const data=spec.evidence;
    if(!data||typeof data.ask!=="string"||!data.ask.trim())return null;
    timeline??=S.timeline(spec);
    function resolve(token){
      if(typeof token!=="string")return -1;
      const {chapter,index,changed}=timeline.seek(token);
      return chapter&&!changed&&Number.isInteger(index)&&index>=0&&index<=spec.example.length&&
        timeline.token(index)===token?index:-1;
    }
    const first=resolve(data.first),second=resolve(data.second);
    if(first<0||second<=first)return null;
    samples??=S.history(spec,spec.example);
    if(samples.length!==spec.example.length+1||samples.at(-1).earlier)return null;
    for(const i of [first,second]){
      const frame=S.frame(spec,samples[i].state);
      if(frame.archive||typeof frame.reading!=="string"||!frame.reading.trim())return null;
    }
    return {first,second,ask:data.ask.trim()};
  }
  // Enlarge just the two published observations. Reuse the still SVG and
  // its reading, never the live apparatus, student work or a raster image.
  function projectPair({host,panels,title,ask,trigger,start,el,button,onClose}){
    const dialog=el("dialog","pair-projector",host);
    dialog.setAttribute("aria-label","比較を拡大"+" · "+title);
    const bar=el("div","projection-bar",dialog);
    el("h2","",bar,title);
    const choices=el("div","projection-options",bar);
    choices.setAttribute("role","group");
    choices.setAttribute("aria-label","比較を拡大");
    const choicesText=["1","2","並べる"];
    const buttons=choicesText.map((text,i)=>button(choices,"chip",text,()=>select(i),"project-"+i));
    button(bar,"chip","閉じる",()=>close(),"close-projection");
    const body=el("div","projection-body",dialog);
    // A keyboard user can scroll long readings independently of the toolbar.
    body.tabIndex=0;
    body.setAttribute("role","region");
    body.setAttribute("aria-label",title);
    const grid=el("div","projection-grid",body);
    grid.setAttribute("aria-live","polite");
    const views=panels.map(({image,value,label},i)=>{
      const card=el("section","",grid);
      const head=el("h3","",card);
      el("span","",head,choicesText[i]);
      head.append(label.textContent);
      buttons[i].setAttribute("aria-label",choicesText[i]+" · "+label.textContent);
      el("div","preview",card).append(image.cloneNode(true));
      measurements(el("div","projection-reading",card),value.textContent);
      return card;
    });
    appendQuantities(el("p","",body),ask);
    const wide=matchMedia("(min-width:720px), (min-width:560px) and (orientation:landscape)");
    let mode=start,closed=false;
    function layout(){
      const active=mode===2&&!wide.matches?0:mode;
      buttons[2].hidden=!wide.matches;
      buttons.forEach((b,i)=>b.setAttribute("aria-pressed",String(i===active)));
      views.forEach((v,i)=>v.hidden=active!==2&&active!==i);
      grid.classList.toggle("split",active===2);
      body.scrollTop=0;
      return buttons[active];
    }
    function select(i){
      mode=i;
      layout().focus({preventScroll:true});
    }
    function close(restore=true){
      if(closed)return;
      closed=true;
      wide.removeEventListener("change",resize);
      if(dialog.open)dialog.close();
      dialog.remove();
      onClose();
      if(restore&&trigger.isConnected)trigger.focus({preventScroll:true});
    }
    function resize(){
      const focused=choices.contains(document.activeElement);
      const active=layout();
      if(focused)active.focus({preventScroll:true});
    }
    dialog.addEventListener("keydown",e=>{
      if(e.altKey||e.ctrlKey||e.metaKey||e.shiftKey)return;
      if(e.key!=="ArrowLeft"&&e.key!=="ArrowRight")return;
      e.preventDefault();
      select(e.key==="ArrowLeft"?0:1);
    });
    dialog.addEventListener("cancel",e=>{e.preventDefault();close();});
    dialog.addEventListener("close",()=>close());
    wide.addEventListener("change",resize);
    layout().autofocus=true;
    dialog.showModal();
    return close;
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
  function mount({root,live,info,spec,teacher,el,button,link,route,modes,challenge,storageWarning,remember,fieldOffer}){
    const {id}=spec,origin="#"+id;
    const embedded=parent!==window&&location.protocol!=="file:"&&new URLSearchParams(location.search).get("inside")==="lesson";
    const relay=data=>{if(embedded)window.parent.postMessage({type:"bench-state",id,...data},location.origin);};
    if(embedded)document.documentElement.classList.add("inside-lesson");
    let revision=teacher?null:S.raw(id);
    let {steps,proof}=S.load(spec,revision);
    let current=steps.at(-1),view,selected=null,drag=null,pending=null,paused=false;
    let ink=[],drawing=false,placement=null;
    let time=.37,request=0,stale=false,help=false,demo=-1,review=false;
    const media=matchMedia("(prefers-reduced-motion: reduce)");
    const samples=teacher?S.history(spec,spec.example):[];
    const timeline=teacher?S.timeline(spec):null;
    let pair=teacher?observationPair(spec,timeline,samples):undefined;
    let observation,question,predict,compare,baseline,initialReading,invitation,closeProjection;
    let chapterLink=false,menu,copyNode,changedLesson,addressNote;
    document.title=spec.title+" · "+info.title;
    const crumbs=el("div","breadcrumb",root);
    link(crumbs,"back","‹  実習一覧へ","#list");
    el("span","topic",crumbs,String(info.no).padStart(3,"0")+"  /  "+info.unit+"  /  "+info.title);
    if(!embedded)link(crumbs,"parts-link","装置を知る",origin+"/parts");
    const wrap=el("article","mission maker",root);
    wrap.classList.toggle("demo-mode",teacher);
    const heading=el("div","heading",wrap);
    const name=el("div","",heading);
    if(teacher)el("span","kicker",name,"LIVE DEMO");
    const archived=el("span","kicker",name,"以前の実験記録");
    archived.hidden=true;
    const experimentTitle=el("h1","",name,spec.title);
    const infoBtn=button(heading,"chip problem-info-toggle","説明",()=>{
      setInfoOpen(!wrap.classList.contains("problem-info-open"));
    },"problem-info");
    function setInfoOpen(open){
      wrap.classList.toggle("problem-info-open",open);
      infoBtn.setAttribute("aria-expanded",String(open));
    }
    infoBtn.setAttribute("aria-expanded","false");
    infoBtn.setAttribute("aria-controls","problem-brief");
    modes(heading,origin,teacher?"demo":"studio");
    const line=el("div","milestones",wrap);
    const path=el("ol","study-path",line);
    const brief=el("p","story brief",wrap,spec.goal);
    brief.id="problem-brief";
    brief.tabIndex=-1;
    const phases=spec.stages||[spec];
    let edition=null,lastEdition=null,lastGoal="";
    const phaseLabel=i=>edition?.chapters?.[i]||spec.chapters?.[i]||(i===phases.length-1?"実践課題":"探究 "+(i+1));
    const phaseStart=i=>timeline.starts[i];
    const markers=phases.map((part,i)=>{
      const item=el("li","",path);
      if(!teacher)return item;
      const jump=button(item,"phase-jump",phaseLabel(i),()=>replay(phaseStart(i),true),"phase-"+i);
      jump.title=phaseLabel(i);
      return jump;
    });
    const destination=el("details","target-brief",line);
    el("summary","",destination,"最終目標");
    const finalGoal=el("p","muted",destination);
    appendQuantities(finalGoal,spec.goal);
    const explanation=()=>view.archive?.why||edition?.why||view.why||spec.why;
    let previousNode,nextNode,nodePosition;
    if(teacher){
      const transport=el("div","demo-stepper",line);
      previousNode=button(transport,"chip","‹",()=>replay(demo-1),"previous-node");
      previousNode.setAttribute("aria-label","前の実演手順");
      nodePosition=button(transport,"chip node-switch","",()=>menu(),"choose-node");
      nodePosition.setAttribute("aria-haspopup","dialog");
      nodePosition.setAttribute("aria-controls","demo-map");
      nodePosition.title="ステップを開く";
      nodePosition.setAttribute("aria-live","polite");
      nextNode=button(transport,"chip","次へ ›",()=>{
        replay(demo<0?phaseStart(current.state.prior.length):demo+1);
      },"next-node");
    }
    let lastPhase=-1,bookmark=null;
    const warning=el("div","warning conflict",wrap);warning.hidden=true;
    warning.setAttribute("role","alert");
    const message=el("span","",warning);
    const reload=button(warning,"chip","最新の進捗を読み込む",route,"reload");
    const work=el("div","work",wrap), bench=el("section","bench",work);
    const bar=el("div","row",bench);
    const badge=el("span","tag",bar,teacher?"投影用の実験":"操作パネル");
    const pause=button(bar,"link","動画を一時停止",()=>{paused=!paused;animate();},"motion");
    const volume=kit.spatial?.mount({root,work,bench,bar,el,button,spec,grab,appendQuantities,interact:c=>{
      if(!ready()||!view.controls.get(c.key)?.apply)return;
      if(c.kind==="drag"){
        volume?.pairViews(true);
        select(c.key,true);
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
    const panels=["比較元","いま"].map(text=>{
      const p=el("div","",compareBody);
      const label=el("strong","",p,text);
      const image=diagram(el("div","preview",p));
      const value=el("div","pair-reading",p);
      return {label,image,value};
    });
    const enlarge=[];
    function projectionControls(visible){
      if(visible===!!enlarge.length)return;
      if(!visible){
        for(const b of enlarge.splice(0))b.remove();
        return;
      }
      function launch(parent,cls,text,index){
        const b=button(parent,cls,text,()=>{
          if(!paired.open||paired.parentElement!==observation||demo!==pair.second||closeProjection)return;
          closeProjection=projectPair({host:wrap,panels,title:spec.title,ask:pair.ask,trigger:b,start:index,
            el,button,onClose:()=>{closeProjection=null;}});
        },"enlarge-"+index);
        b.setAttribute("aria-haspopup","dialog");
        enlarge.push(b);
        return b;
      }
      paired.insertBefore(launch(null,"link pair-expand","比較を拡大",2),compareBody);
      panels.forEach(({image,label},i)=>{
        const b=launch(image.parentElement,"pair-open","",i);
        b.setAttribute("aria-label","比較を拡大"+" · "+label.textContent);
      });
    }
    if(pair){
      observation=el("section","observation");
      line.after(observation);
      const source=el("div","observation-source",observation);
      el("strong","",source,"2つの場面で実演");
      el("span","",source,"手順 "+pair.first+" ↔ "+pair.second);
      question=el("p","",observation);
      question.id="observation-ask";
      observation.setAttribute("aria-label","2つの場面で実演");
      appendQuantities(question,pair.ask);
      const options=el("div","observation-options",observation);
      predict=button(options,"chip","まず予想",()=>replay(pair.first,true,true),"predict-node");
      compare=button(options,"chip","見比べる",()=>replay(pair.second,true,true),"compare-nodes");
      baseline=el("div","observation-baseline",observation);
      baseline.id="observation-before";
      el("strong","",baseline,"場面1"+" · "+"手順 "+pair.first);
      initialReading=el("div","observation-reading",baseline);
      button(baseline,"link","この段階の目標を見る",()=>{
        replay(pair.first,true);
        setInfoOpen(true);
        brief.focus({preventScroll:true});
      },"observation-goal");
      predict.setAttribute("aria-controls",question.id+" "+baseline.id);
      paired.id="observation-pair";
      compare.setAttribute("aria-controls",question.id+" "+paired.id);
      paired.addEventListener("toggle",markObservation);
    }
    const tools=el("div","bench-tools",bench);
    const checkpoint=el("div","checkpoint",tools);
    const instruction=el("p","caption",checkpoint);
    let advance=null;
    const controls=el("div","instrument-controls",tools);
    const sketch=el("div","sketch",tools);
    const dots=button(sketch,"chip","点を結ぶ",()=>{
      if(drawing){select(selected);return;}
      volume?.pairViews(true);
      disarm();drawing=true;updateSketch();
    },"draw-points");
    const attach=button(sketch,"chip","折れ点を追加",mark,"bend");
    const erase=button(sketch,"chip","最後の点を削除",()=>{
      pending=null;ink.splice(-2);
      if(ink.length)preview(selected,ink);
      else {scene(current.state);drawStroke();}
      updateSketch();
    },"erase-point");
    const finish=button(sketch,"chip","確定",drop,"finish-path");
    const precision=el("div","precision",tools);
    const fine=el("span","muted",precision);
    const arrows=el("div","arrows",precision);
    const edits=el("div","small-actions edits",bench);
    const undo=button(edits,"link","↶ 一つ戻す",()=>back(steps.length-2),"undo");
    const retry=button(edits,"link","この段階をやり直す",()=>{
      const cut=steps.findLastIndex(step=>step.action?.[0]==="@next");
      if(cut>0)back(cut);
    },"retry-stage");
    const restart=button(edits,"link","やり直す",()=>{ask.hidden=false;cancel.focus({preventScroll:true});},"restart");
    const ask=el("div","small-actions",bench);ask.hidden=true;
    el("span","",ask,"今回の操作を消去しますか？");
    const cancel=button(ask,"chip","キャンセル",()=>{ask.hidden=true;restart.focus();},"cancel");
    button(ask,"chip","OK",()=>{ask.hidden=true;back(0);},"confirm");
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
    const tip=button(outcome,"chip","ヒントを見る",()=>{help=!help;feedback();},"hint");
    const next=embedded
      ?button(outcome,"primary","元の問題に戻る",()=>relay({close:true}),"return-to-lesson")
      :link(outcome,"primary","次は測定に挑戦 →",origin+"/"+challenge(id));
    const think=el("div","rethink",status);
    let onward;
    el("strong","",think,teacher?"生徒への問い":"条件を変えて考えよう");
    const reflection=el("p","",think,spec.question);
    const demoBox=el("div","demonstration",side);
    if(teacher)side.prepend(demoBox);
    const journal=el("section","journal",side);
    const row=el("div","row",journal);
    el("h3","",row,"操作の記録");
    const save=link(row,"link","記録を保存","#");
    save.download=id+"-studio.txt";
    const log=el("ol","transcript",journal);
    if(!teacher){
      const old=S.previous(spec);
      if(old.length){
        const box=el("details","archive",journal);
        el("summary","",box,"旧バージョンの実習記録");
        el("p","muted",box,spec.compatible && old.some(r=>r.version===2)
          ?"この実験は前の版と操作のルールが同じです。前回の続きから取り組めます。元の記録も残っています。"
          :"以前の記録は保存されています。装置が変わった場合は、新しい方法で測り直してください。");
        for(const record of old){
          const down=link(box,"link","元の操作をダウンロード"+" · v"+record.version,
            "data:application/json;charset=utf-8,"+encodeURIComponent(JSON.stringify({id,...record})));
          down.download=id+"-v"+record.version+".json";
        }
      }
    }
    let playback=null;
    const restore=button(journal,"chip","成功時の操作を確認",()=>{
      review=true;playback=S.history(spec,proof);steps=playback;sync();
    },"proof");
    const replayBar=el("div","playback",journal);
    const prevFrame=button(replayBar,"chip","‹ 前の操作",()=>{steps=playback.slice(0,steps.length-1);sync();},"previous-frame");
    const position=el("span","muted",replayBar);
    const nextFrame=button(replayBar,"chip","次へ ›",()=>{steps=playback.slice(0,steps.length+1);sync();},"next-frame");
    const leave=button(journal,"chip","実験に戻る",()=>{
      review=false;playback=null;steps=S.load(spec,revision).steps;sync();
    },"leave");
    const foot=el("footer","",wrap);
    link(foot,"","元の実験を開く ↗","index.html#"+id+"?step=try&explore=1");
    link(foot,"",teacher?"生徒用の実験":"教師の実演",origin+(teacher?"/studio":"/demo"));
    el("span","muted",foot,teacher?"授業での実演記録は保存されない。":"探究の進捗はこのブラウザ内に保存される。");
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
        message.textContent=stale?"別のタブで進捗が更新されたため保存を停止しました。必要な記録を先にダウンロードしてください。":storageWarning;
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
      const step={state,action,label:action[0]==="@next"?"次の段階の開始":c.label};
      if(view.archive||current.earlier)step.earlier=view.archive?.book||current.earlier||true;
      steps.push(step);demo=-1;sync(true);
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
    function markObservation(){
      predict.setAttribute("aria-pressed",String(!baseline.hidden));
      compare.setAttribute("aria-pressed",String(demo===pair.second&&paired.open&&paired.parentElement===observation));
    }
    function comparison(observe=false){
      closeProjection?.(false);
      const idx=current.state.prior?.length||0;
      const entered=idx!==lastPhase;
      if(entered||observe){
        help=false;bookmark=null;
        paired.open=false;
        lastPhase=idx;
      }
      // Bookmark the same history object, after clearing the old chapter.
      // Editing can then keep this reference like any other pinned reading.
      if(observe&&demo===pair.second){
        bookmark=samples[pair.first];
        observation.append(paired);
        paired.open=true;
      }
      const goal=view.archive?.goal||edition?.goals?.[idx]||view.goal||phases[idx].goal;
      if(entered||goal!==lastGoal){
        brief.replaceChildren();appendQuantities(brief,goal);lastGoal=goal;
      }
      if(edition!==lastEdition){
        lastEdition=edition;
        archived.hidden=!edition;
        experimentTitle.textContent=edition?.title||spec.title;
        document.title=experimentTitle.textContent+" · "+info.title;
        finalGoal.replaceChildren();appendQuantities(finalGoal,edition?.goals?.at(-1)||spec.goal);
        reflection.textContent=edition?.question||spec.question||"";
      }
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
      if(observation){
        // A normal stage goal may describe the outcome being predicted.
        // Show the measured baseline in its place for this cue only.
        brief.hidden=observe&&demo===pair.first;
        baseline.hidden=!brief.hidden;
        if(!baseline.hidden)measurements(initialReading,view.reading);
        if(paired.parentElement===observation&&bookmark!==samples[pair.first]){
          bench.append(paired);
          paired.open=false;
        }
        question.hidden=baseline.hidden&&paired.parentElement!==observation;
        markObservation();
      }
      const ref=bookmark||steps[start>0?start-1:0];
      paired.hidden=steps.length===1;
      if(paired.hidden){
        if(observation)projectionControls(false);
        if(observation)for(const {image,value} of panels){image.replaceChildren();value.replaceChildren();}
        return;
      }
      const number=steps.indexOf(ref);
      const name=bookmark?"記録 "+number:idx?"前の段階":"始点";
      const read=S.frame(spec,ref.state,panels[0].image).reading;
      const showing=paired.parentElement===observation;
      panels[0].label.textContent=showing?"場面1"+" · "+"手順 "+number:name;
      panels[1].label.textContent=showing&&demo===pair.second?"場面2"+" · "+"手順 "+demo:"いま";
      measurements(panels[0].value,read);
      measurements(panels[1].value,S.frame(spec,current.state,panels[1].image).reading);
      if(observation)projectionControls(showing&&demo===pair.second);
      compareLabel.textContent=showing?"並べて比較":"並べて比較 · "+name+" ↔ "+"いま";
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
      result.textContent=done?(embedded&&!teacher?"今回わかったこと":"✓ 実習成功"):review?"成功時の操作を確認":full?"記録が上限に達しました":proof?"達成済み・さらに探究":steps.length>1?"変化を観察しよう":"図を操作しよう";
      const prompt=view.archive?.hint||edition?.hints?.[current.state.prior.length]||view.hint;
      reason.textContent=done?explanation():full?"記録をダウンロードしてから、もう一度試せます。":help?prompt:steps.length>1?current.label+" · "+view.reading:
        [...view.controls.values()].filter(c=>c.apply).map(c=>c.label).join("  ·  ");
      if(view.met&&!full){
        result.textContent="手がかりを発見";
        reason.textContent=view.stage.carry?"この測定値を記録し、設定を次の段階に引き継ぎます。":"この値を記録すると器具が初期状態に戻ります。次の実験で何が変わるか調べましょう。";
      }
      if(done||help){const text=reason.textContent;reason.replaceChildren();appendQuantities(reason,text);}
      think.hidden=!reflection.textContent||(!done&&(!teacher||!help&&(!view.met||brief.hidden)));
      tip.hidden=done||full||view.met;tip.textContent=help?"ヒントを閉じる":"ヒントを見る";
      tip.setAttribute("aria-pressed",String(help));
      next.hidden=!done||teacher;
      // Only a completed, verified student run pays for the example replay.
      // Follow an ordinary first-node link, without copying or editing proof.
      const earned=!teacher&&!review&&!edition&&!view.archive&&!current.earlier&&!stale&&done&&!!proof;
      if(earned&&pair===undefined)pair=observationPair(spec);
      if(earned&&pair&&!invitation){
        const hash=origin+"/demo/"+spec.evidence.first;
        invitation=link(status,"observation-invite","最初の場面から予想する",hash);
        if(embedded){
          invitation.href="missions.html?view=3d"+hash;
          invitation.target="_blank";invitation.rel="noopener";
          invitation.append(" · ","別タブで開く ↗");
        }
      }
      if(invitation)invitation.hidden=!earned;
      if(done&&!embedded&&!onward)onward=fieldOffer(status,id,teacher);
      if(onward)onward.hidden=!done;
      badge.textContent=view.met?"✓ 手がかりを発見":done?"✓ 実習成功":review?"成功時の操作を確認":teacher?"投影用の実験":"操作パネル";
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
    function replay(i,byChapter=false,observe=false) {
      if(i<0||i>=samples.length)return;
      // A normal jump ends a guided comparison. A free adjustment keeps
      // the pinned reference and updates only the current observation.
      if(!observe&&paired.parentElement===observation)bookmark=null;
      chapterLink=byChapter;
      if(changedLesson)changedLesson.hidden=true;
      steps=samples.slice(0,i+1);demo=i;sync(false,observe);
    }
    function nodeURL(write=true){
      // Explicit teaching nodes are safe to share. Never encode a student's
      // actions, a custom demonstration or the answer in the student QR.
      if(!teacher)return;
      // Chapter links follow the start of a lesson even if its sample
      // demonstration takes a different number of gestures after an update.
      const href=origin+"/demo"+(chapterLink&&demo>=0?"/"+timeline.token(demo):demo>0?"/"+demo:"");
      // When WebKit throttles history writes the address may lag behind the
      // visible node. Even when we go back to that address, update the link.
      const lang=document.getElementById("language");
      if(lang&&lang.hash!==href)lang.hash=href;
      const target=new URL(location.href);
      target.hash=href;
      if(volume&&location.protocol!=="file:"){
        const visible=!volume.panel.hidden;
        if(visible&&target.searchParams.get("view")!=="3d")target.searchParams.set("view","3d");
        if(!visible&&target.searchParams.get("view")==="3d")target.searchParams.delete("view");
      }
      if(write&&target.href!==location.href){
        const to=target.search===location.search?href:target.href;
        try{window.history.replaceState(window.history.state,"",to);}
        catch{ /* Keep the current frame and the independently generated share link. */ }
      }
      addressNote.hidden=target.href===location.href||location.protocol==="file:"||window!==parent;
      if(!addressNote.hidden){
        const note=copyNode.disabled?"自由操作はリンクに含まれません。実演ステップを選んでください。":"アドレスバーが未更新です。共有には「この手順をコピー」を使ってください。";
        if(addressNote.textContent!==note)addressNote.textContent=note;
      }
    }
    if(teacher){
      const demoHead=el("div","row",demoBox);
      el("h3","",demoHead,"実演ステップ");
      const nodes=el("div","nodes",demoBox),index=[];
      addressNote=el("p","muted",demoBox);
      addressNote.hidden=true;
      addressNote.setAttribute("role","status");
      // The 3D toggle handles its own history writes. Keep its view
      // query but use the displayed chapter, not the possibly stale hash.
      if(volume)for(const b of work.querySelectorAll('[data-action="volume"],[data-action="volume-close"]')){
        b.addEventListener("click",()=>nodeURL(false));
      }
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
        const kind=start?"始点":last?"結果":control.trace?"描く":control.kind==="drag"?"調節":"操作";
        const b=button(groups[phase],"chip",i+" "+kind,()=>replay(i),"demo-"+i);
        b.dataset.node=i;
        index.push({phase,start,last,kind,control});
        b.classList.toggle("answer-step",last);
      });
      if(window.PhysicsLabQR){
        const panel=el("dialog","studio-share",wrap);
        const title=el("h2","",panel,spec.title);title.id="student-qr";
        panel.setAttribute("aria-labelledby",title.id);
        el("p","muted",panel,"読み取ると生徒用の実験が開きます。実演した操作は引き継がれません。");
        const to=new URL("missions.html",window.PhysicsLabSite.siteUrl);
        to.hash=id+"/studio";
        const code=el("div","studio-code",panel);
        code.innerHTML=window.PhysicsLabQR.svg(to.href);
        const url=el("input","",panel);url.readOnly=true;url.value=to.href;
        url.setAttribute("aria-label","共有リンク");url.onfocus=()=>url.select();
        const actions=el("div","row",panel);
        const copy=button(actions,"chip","リンクをコピー",async()=>{
          try{await navigator.clipboard.writeText(to.href);copy.textContent="コピー済み";}
          catch{url.focus();url.select();copy.textContent="上のリンクをコピーしてください";}
        });
        button(actions,"chip","閉じる",()=>panel.close(),"close-share");
        button(demoHead,"link share","生徒用 QR",()=>{
          copy.textContent="リンクをコピー";panel.showModal();
        },"share");
      }
      // A thumb is the first frame of a chapter, never a later solution.
      // Render on demand so ordinary lessons don't pay for another SVG tree.
      const map=el("dialog","demo-map",wrap);
      map.id="demo-map";
      const head=el("div","row cue-head",map);
      const title=el("div","",head);
      el("span","kicker",title,"実演ステップを選ぶ");
      const caption=el("h2","",title,spec.title);caption.id="demo-map-title";
      map.setAttribute("aria-labelledby",caption.id);
      const close=button(head,"chip","閉じる",()=>map.close(),"close-map");
      const body=el("div","cue-body",map),jumps=[];
      const footer=el("div","cue-foot",map);
      const shareBar=el("div","row cue-link",footer);
      const name=el("label","",shareBar,"授業用リンク");
      const url=el("input","",shareBar);url.type="text";url.id="demo-link";url.readOnly=true;
      url.onfocus=()=>url.select();name.htmlFor=url.id;
      const message=el("p","muted",footer);message.setAttribute("role","status");
      const address=()=>{
        const target=new URL("missions.html",window.PhysicsLabSite.siteUrl);
        if(volume?.panel&&!volume.panel.hidden)target.searchParams.set("view","3d");
        target.hash=id+"/demo/"+timeline.token(demo);
        return target.href;
      };
      async function copy(source){
        if(demo<0)return;
        const value=address();
        try{
          await navigator.clipboard.writeText(value);
          if(demo<0||address()!==value||!map.isConnected)return;
          source.textContent="コピー済み";
          if(map.open)message.textContent="この手順のリンクをコピーしました";
        }catch{
          if(demo<0||address()!==value||!map.isConnected)return;
          if(!map.open)menu();
          url.focus();url.select();
          message.textContent="選択したリンクをコピーしてください";
        }
      }
      const inMenu=button(shareBar,"chip","この手順をコピー",()=>copy(inMenu),"copy-lesson");
      copyNode=button(demoHead,"link share","この手順をコピー",()=>copy(copyNode),"copy-node");
      copyNode.setAttribute("aria-live","polite");
      const drawMenu=()=>{
        const strips=phases.map((_,i)=>{
          const block=el("section","cue-chapter",body);
          const photo=el("div","cue-image",block);
          S.frame(spec,samples[phaseStart(i)].state,diagram(photo));
          const info=el("div","cue-text",block);
          const title=el("h3","",info,(i+1)+" · "+phaseLabel(i));
          title.id="cue-heading-"+i;
          block.setAttribute("aria-labelledby",title.id);
          return el("div","cue-steps",info);
        });
        index.forEach(({phase,start,last,control,kind},i)=>{
          // A multiple-choice button may itself name the winning answer.
          const label=!last&&control?.kind==="drag"?control.label:kind;
          const jump=button(strips[phase],"chip","",()=>{
            map.close();
            replay(i,true);
            nodePosition.focus({preventScroll:true});
          },"jump-"+i);
          el("span","cue-number",jump,String(i));
          el("span","",jump,label);
          jump.classList.toggle("cue-result",last);
          jumps.push(jump);
        });
      };
      menu=()=>{
        if(!body.childElementCount)drawMenu();
        jumps.forEach((b,i)=>b.setAttribute("aria-current",i===demo?"step":"false"));
        const selected=jumps[demo];
        shareBar.hidden=!selected;
        url.value=selected?address():"";
        inMenu.textContent="この手順をコピー";
        message.textContent=selected?"":"自由操作はリンクに含まれません。実演ステップを選んでください。";
        map.showModal();
        const target=selected||jumps[phaseStart(current.state.prior.length)]||close;
        target.focus({preventScroll:true});
        const row=target.closest(".cue-chapter");
        if(row){
          const offset=row.getBoundingClientRect().top-body.getBoundingClientRect().top;
          body.scrollTop+=offset-Math.max(0,(body.clientHeight-row.offsetHeight)/2);
          if(target.getBoundingClientRect().bottom>body.getBoundingClientRect().bottom)
            body.scrollTop+=target.getBoundingClientRect().bottom-body.getBoundingClientRect().bottom+12;
        }
      };
      const route=timeline.seek(location.hash.split("/")[2]||"");
      chapterLink=route.chapter;
      demo=route.index;
      if(route.changed){
        changedLesson=el("p","muted cue-redirect",line,"実演手順が更新されました。新しい教材の対応する段階を開きました。");
        changedLesson.setAttribute("role","status");
      }
      if(demo)steps=samples.slice(0,demo+1);
    }else demoBox.hidden=true;
    function history(){
      log.replaceChildren();log.scrollTop=0;
      const lines=[edition?.title||spec.title,edition?.goals?.[0]||phases[0].goal];
      let goalRow=1;
      const ordered=[];
      steps.forEach((step,i)=>{
        if(i===0)return;
        const entry=S.frame(spec,step.state),read=entry.reading;
        if(step.action[0]==="@next"){
          const i=step.state.prior.length;
          lines.push("",edition?.goals?.[i]||entry.goal||phases[i].goal);
          goalRow=lines.length-1;
        }
        if(entry.archive?.goal)lines[goalRow]=entry.archive.goal;
        lines.push(i+" · "+step.label+"  "+read);
        if(i<steps.length-24)return;
        const item=el("li","",null);
        el("strong","",item,i+" · "+step.label);
        el("p","muted",item,read);
        if(step!==current){
          const b=button(item,"link pair-choice",bookmark===step?"比較を解除":"この記録と比較",()=>{
            bookmark=bookmark===step?null:step;
            comparison();history();
            paired.open=true;compareLabel.focus();
          },"compare-"+i);
          b.setAttribute("aria-pressed",String(bookmark===step));
        }
        ordered.push(item);
      });
      if(steps.length===1)el("li","muted",log,"操作ごとに測定値を記録します。ドラッグは指を離すまでが１回です。");
      else log.append(...ordered.reverse());
      if(view.won)lines.push(explanation(),reflection.textContent||"");
      save.hidden=steps.length===1;
      save.href="data:text/plain;charset=utf-8,"+encodeURIComponent(lines.join("\n"));
      if(teacher){
        demoBox.querySelectorAll("[data-node]").forEach(b=>b.setAttribute("aria-pressed",String(Number(b.dataset.node)===demo)));
        demoBox.querySelectorAll(".node-group").forEach((g,i)=>g.classList.toggle("active",i===current.state.prior.length));
        previousNode.disabled=demo<=0;
        nextNode.disabled=demo===samples.length-1;
        const reveal=demo>=0&&demoBox.querySelector('[data-node="'+(demo+1)+'"]')?.classList.contains("answer-step");
        nextNode.textContent=demo<0?"この節の最初へ":reveal?"結果を見る ›":"次へ ›";
        nodePosition.textContent=demo<0?"自由に実演":"手順 "+demo+" / "+(samples.length-1);
        nodePosition.setAttribute("aria-label","実演ステップを選ぶ"+" · "+nodePosition.textContent);
        copyNode.disabled=demo<0;
        copyNode.textContent="この手順をコピー";
        if(demo<0&&changedLesson)changedLesson.hidden=true;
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
      instruction.textContent=drawing?"図を順にタップして「確定」。矢印キーで移動し、スペースで点を追加、Enterで確定できます。":
        "丸い点から線を描き、離して確定。点を結ぶ方法や、矢印キーで移動しスペースで点を追加する方法も使えます。";
      dots.textContent=drawing?"描画を取り消す":"点を結ぶ";
      dots.setAttribute("aria-pressed",String(drawing));
      attach.hidden=!pending;erase.hidden=!ink.length;
      finish.hidden=!drawing&&!pending;
      finish.disabled=!ink.length&&!pending;
      fine.textContent=c.label+(ink.length?" · "+ink.length/2+" 点":"")+(pending?" · "+pending.join(", "):"");
    }
    const dragHelp="丸をドラッグするか、道具を選んで図をタップ。矢印キーで微調整し、Enter で確定。";
    function disarm(){
      if(!placement)return;
      placement=null;board.classList.remove("placing");
      instruction.textContent=dragHelp;
    }
    function select(key,place=false){
      disarm();
      selected=key;pending=null;ink=[];drawing=false;
      for(const btn of controls.children)if(btn.dataset.kind==="drag")
        btn.setAttribute("aria-pressed",String(btn.dataset.tool===key));
      const chosen=view.controls.get(selected);
      bench.classList.toggle("tracing",!!chosen?.trace);
      precision.hidden=!chosen||!ready();
      instruction.textContent=review?"成功時の操作を確認":chosen?dragHelp:"図の四角か下のボタンを押そう。";
      if(place&&chosen?.apply&&ready()){
        placement=chosen;board.classList.add("placing");
        instruction.textContent="図をタップして選んだ道具を置く。他の丸を直接ドラッグしても動かせます。";
      }
      fine.textContent=chosen?.label||"";
      scene(current.state);
      const last=current.action&&S.frame(spec,steps.at(-2).state).controls.get(current.action[0]);
      drawStroke(last,current.action?.slice(1),true);
      updateSketch();
    }
    function sync(changed=false,observe=false){
      const focus=document.activeElement?.dataset.tool;
      hideScope();drag=null;pending=null;ask.hidden=true;
      current=steps.at(-1);
      view=S.frame(spec,current.state);
      // A replay can start on a shared first pose. Use its last, verified
      // state to choose the headings even when stepping all the way back.
      const end=review&&playback?.at(-1);
      const saved=end&&S.frame(spec,end.state).archive;
      const source=view.archive?.book||current.earlier||saved?.book||end?.earlier;
      edition=source&&source!==true?source:
        view.archive||source||saved?spec.previousEdition||view.archive||saved:null;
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
            if(!c.trace||!drawing||selected!==c.key)select(c.key,true);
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
      comparison(observe);feedback();history();nodeURL();
      live.textContent=observe?demo===pair.first?view.reading+" · "+pair.ask:
        panels.map(p=>p.label.textContent+" · "+p.value.textContent).join(" · "):
        view.reading+(view.won?" · "+explanation():advance?" · "+advance.textContent:"");
      if(focus&&focus!=="@next")focusKey(focus);
    }
    function animate(){
      cancelAnimationFrame(request);
      pause.hidden=media.matches;
      pause.textContent=paused?"動画を再生":"動画を一時停止";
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
        const next=scene(state);
        drawStroke(view.controls.get(key),points);
        return next.controls.get(key)?.value;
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
      disarm();
      const [x,y]=pending||(ink.length?ink.slice(-2):[c.x,c.y]);
      pending=anchor(x+dx,y+dy);
      if(c.trace){
        const points=ink.slice();extend(points,pending);preview(c.key,points);
        updateSketch();
      }else{
        const value=preview(c.key,pending);
        fine.textContent=c.label+" · "+(value??pending.join(", "));
      }
      live.textContent=dial.textContent;
    }
    function drop(){
      disarm();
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
    for(const [dx,dy,t,label] of [[-1,0,"←","左へ"],[0,-1,"↑","上へ"],[0,1,"↓","下へ"],[1,0,"→","右へ"]]){
      const b=button(arrows,"chip",t,()=>nudge(dx,dy));b.setAttribute("aria-label",label);
    }
    button(arrows,"chip","確定",drop,"drop");
    // The drawing under a finger can be narrower than a millimeter.
    // Magnify the active board only while dragging. Reuse the rendered
    // instrument so the preview, the lens and the retained value agree.
    svg.id="studio-plane";
    let scope=null;
    function hideScope(){
      scope?.pane.remove();scope=null;
    }
    function magnify(e,x,y,value){
      if(e.pointerType!=="touch"&&e.pointerType!=="pen")return;
      const boardRect=board.getBoundingClientRect();
      if(!boardRect.width||boardRect.width>675)return;
      if(!scope){
        const pane=el("div","pointer-scope",wrap);
        pane.setAttribute("aria-hidden","true");
        const lens=diagram(pane);
        const ref=document.createElementNS(ns,"use");
        ref.setAttribute("href","#"+svg.id);
        ref.setAttribute("width",480);ref.setAttribute("height",240);
        const reticle=document.createElementNS(ns,"path");
        reticle.setAttribute("d","M-13 0H-5M5 0H13M0-13V-5M0 5V13");
        lens.append(ref,reticle);
        scope={pane,lens,reticle,reading:el("span","",pane)};
      }
      const {pane,lens,reticle,reading}=scope;
      const label=value!=null&&String(value).length<=20;
      reading.textContent=label?value:"";
      const w=Math.min(194,Math.round(Math.max(155,boardRect.width*.42)));
      const ideal=Math.round(.56*w)+(label?25:0);
      const above=boardRect.top>=(label?79:62);
      const h=above?Math.min(ideal,Math.floor(boardRect.top)-16):ideal;
      const image=h-(label?25:0);
      lens.style.height=image+"px";
      const scale=2.4*boardRect.width/480;
      const x0=Math.max(0,Math.min(480-w/scale,x-w/(2*scale)));
      const y0=Math.max(0,Math.min(240-image/scale,y-image/(2*scale)));
      lens.setAttribute("viewBox",[x0,y0,w/scale,image/scale].join(" "));
      reticle.setAttribute("transform","translate("+x+" "+y+") scale("+1/scale+")");
      // Prefer the space just outside the graph. In a shallow window
      // keep the lens on the other side of the finger.
      const left=above?e.clientX-w/2:x>240?boardRect.left:boardRect.right-w;
      const top=above?boardRect.top-h-9:Math.max(6,Math.min(boardRect.top,innerHeight-h-6));
      Object.assign(pane.style,{width:w+"px",height:h+"px",
        left:Math.max(6,Math.min(innerWidth-w-6,left))+"px",top:top+"px"});
    }
    function at(event,control){
      const rect=board.getBoundingClientRect();
      // Some browsers expose the containing CSS pixel. Target its centre
      // so a fractional notch does not systematically miss above or to the left.
      const {clientX:x,clientY:y}=event;
      const offset=Number.isInteger(x)&&Number.isInteger(y) ? .5 : 0;
      const a=(x+offset-rect.x)*480/rect.width,b=(y+offset-rect.y)*240/rect.height;
      // Snap sub-pixel input once, directly to the instrument's scale.
      return control?.align?S.pointer(control,[Math.min(480,Math.max(0,a)),Math.min(240,Math.max(0,b))]):anchor(a,b);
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
    // An explicit tool choice reserves one tap, even on top of a different
    // handle. If the gesture becomes a drag, grab the handle under the finger.
    // The threshold is in CSS pixels, independent of the 480 × 240 diagram.
    const smallMove=e=>Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<=5;
    board.onpointerdown=e=>{
      if(!ready()||drag||e.button!==0||!e.isPrimary)return;
      const point=at(e),hit=near(point);
      const place=drawing?null:placement;
      const c=drawing?view.controls.get(selected):hit||view.controls.get(selected);
      if(!c)return;
      if(!place&&c.kind==="drag"&&!drawing)select(c.key);
      drag={id:e.pointerId,c,point,hit:!!hit,path:[],place,x:e.clientX,y:e.clientY};
      board.setPointerCapture(e.pointerId);
    };
    board.onpointermove=e=>{
      if(e.pointerId!==drag?.id)return;
      if(drag.place){
        if(smallMove(e))return;
        drag.place=null;
        if(drag.c.kind==="drag")select(drag.c.key);
        else disarm();
      }
      if(drag.c.kind!=="drag")return;
      if(!drag.c.trace){
        const p=at(e,drag.c);
        const value=preview(drag.c.key,p);
        magnify(e,...p,value);return;
      }
      if(drawing){const pendingPath=ink.slice();extend(pendingPath,at(e));preview(drag.c.key,pendingPath);return;}
      for(const p of e.getCoalescedEvents?.()||[])extend(drag.path,at(p));
      extend(drag.path,at(e));preview(drag.c.key,drag.path);
    };
    board.onpointerup=e=>{
      if(e.pointerId!==drag?.id)return;
      const {c,point,hit,path,place}=drag,end=at(e,drag.place||drag.c);
      const put=place&&smallMove(e);
      hideScope();drag=null;
      disarm();
      if(put)apply([place.key,...end]);
      else if(c.kind==="tap"){
        if(near(end)?.key===c.key)apply([c.key]);else scene(current.state);
      }else if(c.trace&&drawing){
        pending=end;mark();
      }else if(hit&&!path.length&&Math.hypot(point[0]-end[0],point[1]-end[1])<1)select(c.key);
      else if(c.trace){extend(path,end);apply([c.key,...path]);}
      else apply([c.key,...end]);
    };
    board.onlostpointercapture=board.onpointercancel=e=>{
      if(e.pointerId===drag?.id){
        hideScope();drag=null;
        if(drawing&&ink.length)preview(selected,ink);
        else select(selected);
      }
    };
    media.addEventListener("change",animate);
    sync(false,!!observation&&chapterLink&&!changedLesson&&demo===pair.first);animate();
    if(!teacher&&S.unavailable())persist();
    return ()=>{closeProjection?.(false);volume?.dispose();cancelAnimationFrame(request);media.removeEventListener("change",animate);};
  }
  Object.assign(S,{previews,mount});
})(window.ProbeLab);
