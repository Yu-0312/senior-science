/* The same scene can be operated directly, by selecting a tool and tapping,
   or with arrow keys. Drag previews never advance a multi-step experiment. */
(function(kit){
  "use strict";
  const S=kit.studio;
  const clamp=(n,max)=>Math.min(max,Math.max(0,Math.round(n)));
  const anchor=(x,y)=>[clamp(x,480),clamp(y,240)];
  const ns="http://www.w3.org/2000/svg";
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
  function mount({root,live,info,spec,teacher,el,button,link,route,modes,storageWarning}){
    const {id}=spec,origin="#"+id;
    let revision=teacher?null:S.raw(id);
    let {steps,proof}=S.load(spec,revision);
    let current=steps.at(-1),view,selected=null,drag=null,pending=null,paused=false;
    let time=.37,request=0,stale=false,help=false,demo=-1,review=false;
    const media=matchMedia("(prefers-reduced-motion: reduce)");
    const samples=teacher?S.history(spec,spec.example):[];
    document.title=spec.title+" · "+info.title;
    const crumbs=el("div","breadcrumb",root);
    link(crumbs,"back","‹  專題任務館","#list");
    el("span","topic",crumbs,String(info.no).padStart(3,"0")+"  /  "+info.unit+"  /  "+info.title);
    const wrap=el("article","mission maker",root);
    const heading=el("div","heading",wrap);
    const name=el("div","",heading);
    el("span","kicker",name,teacher?"LIVE DEMO":"INTERACTIVE LAB");
    el("h1","",name,spec.title);
    modes(heading,origin,teacher?"demo":"studio");
    const path=el("ol","study-path",wrap);
    const brief=el("p","story brief",wrap,spec.goal);
    brief.tabIndex=-1;
    const phases=spec.stages||[spec];
    const phaseLabel=i=>i===phases.length-1?"實作挑戰":"探究 "+(i+1);
    const markers=phases.map((part,i)=>{
      const item=el("li","",path);
      if(!teacher)return item;
      const node=samples.findIndex(step=>step.state.prior?.length===i);
      const jump=button(item,"phase-jump",phaseLabel(i),()=>replay(Math.max(0,node)),"phase-"+i);
      jump.title=part.goal;
      return jump;
    });
    const destination=el("details","target-brief",wrap);
    el("summary","",destination,"查看最後的實作目標");
    el("p","muted",destination,spec.goal);
    let lastPhase=-1,bookmark=null;
    const warning=el("div","warning conflict",wrap);warning.hidden=true;
    warning.setAttribute("role","alert");
    const message=el("span","",warning);
    const reload=button(warning,"chip","載入最新進度",route,"reload");
    const work=el("div","work",wrap), bench=el("section","bench",work);
    const bar=el("div","row",bench);
    const badge=el("span","tag",bar,teacher?"投影實作":"操作區");
    const pause=button(bar,"link","暫停動畫",()=>{paused=!paused;animate();},"motion");
    const board=el("div","apparatus",bench);
    board.setAttribute("role","group");board.setAttribute("aria-label",info.title);
    const svg=diagram(board);
    const pins=el("div","pins",board);pins.setAttribute("aria-hidden","true");
    const dial=el("div","readings",bench);
    // Compare against any recorded observation. Draw a still frame, never another timer.
    const paired=el("details","paired",bench);
    const compareLabel=el("summary","",paired);
    const compareBody=el("div","pair-grid",paired);
    const panels=["對照","目前"].map(text=>{
      const p=el("div","",compareBody);
      const label=el("strong","",p,text);
      const image=diagram(el("div","preview",p));
      const value=el("div","pair-reading",p);
      return {label,image,value};
    });
    const instruction=el("p","caption",bench);
    const controls=el("div","instrument-controls",bench);
    const precision=el("div","precision",bench);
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
    const side=el("section","side",work);
    const status=el("div","verdict",side);
    const stepCount=el("div","kicker",status);
    const result=el("h2","",status);
    const reason=el("p","muted",status);
    const tip=button(status,"chip","看一個線索",()=>{help=!help;feedback();},"hint");
    const next=link(status,"primary","再試量測挑戰 →",origin+"/challenge");
    const demoBox=el("div","demonstration",side);
    const journal=el("section","journal",side);
    const row=el("div","row",journal);
    el("h3","",row,"操作紀錄");
    const save=link(row,"link","下載紀錄","#");
    save.download=id+"-studio.txt";
    const log=el("ol","transcript",journal);
    if(!teacher){
      const old=S.previous(spec);
      if(old){
        const box=el("details","archive",journal);
        el("summary","",box,old.complete?"上一版已完成 · 查看紀錄":"上一版實作紀錄");
        el("p","muted",box,"這次新增了探究階段。舊紀錄已保留，可下載原操作。");
        const last=old.steps.at(-1);
        if(old.complete)el("p","",box,S.frame(old.task,last.state).reading);
        const down=link(box,"link","下載原操作","data:application/json;charset=utf-8,"+encodeURIComponent(JSON.stringify({id,actions:old.actions})));
        down.download=id+"-v1.json";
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
        if(stored===null)stale=true;else revision=stored;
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
    function apply(action){
      const c=view.controls.get(action[0]);
      const state=S.act(view,action);
      pending=null;
      if(!state||review||steps.length>S.limit)return;
      if(S.same(state,current.state)){
        select(selected);live.textContent=view.reading;return;
      }
      steps.push({state,action,label:action[0]==="@next"?"新階段起點":c.label});demo=-1;sync(true);
      if(action[0]==="@next"){
        brief.focus({preventScroll:true});
        if(brief.getBoundingClientRect().top<0)brief.scrollIntoView({block:"start"});
        live.textContent=brief.textContent;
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
      brief.textContent=phases[idx].goal;
      destination.hidden=idx===phases.length-1;
      markers.forEach((b,i)=>{
        b.setAttribute("aria-current",i===idx?"step":"false");
        const passed=i<idx||i===idx&&(view.met||view.won);
        b.classList.toggle("passed",passed);
        if(teacher)b.parentElement.setAttribute("aria-current",i===idx?"step":"false");
        b.textContent=(passed?"✓ ":"")+phaseLabel(i);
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
      panels[0].value.textContent=read;
      panels[1].value.textContent=S.frame(spec,current.state,panels[1].image).reading;
      compareLabel.textContent="並排比較 · "+name+" ↔ "+"目前";
    }
    function feedback(){
      const full=steps.length>S.limit;
      const done=view.won;
      wrap.classList.toggle("solved",done);
      stepCount.textContent=(teacher?"DEMO":"STEP")+"  /  "+String(steps.length-1).padStart(2,"0");
      result.textContent=done?"✓ 實作成功":review?"回看過關操作":full?"本次紀錄已滿":proof?"已過關，繼續探索":steps.length>1?"觀察變化":"從圖上開始";
      reason.textContent=done?spec.why:full?"可先下載紀錄，再重新操作。":help?view.hint:steps.length>1?current.label+" · "+view.reading:
        [...view.controls.values()].filter(c=>c.apply).map(c=>c.label).join("  ·  ");
      if(view.met&&!full){
        result.textContent="找到一組證據";
        reason.textContent="保留這筆讀數後，器材會回到起點。試著找出下一次有哪些變化。";
      }
      tip.hidden=done||full||view.met;tip.textContent=help?"收起線索":"看一個線索";
      tip.setAttribute("aria-pressed",String(help));
      next.hidden=!done||teacher;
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
    function replay(i) {
      if(i<0||i>=samples.length)return;
      steps=samples.slice(0,i+1);demo=i;sync();
    }
    function nodeURL(){
      // Explicit teaching nodes are safe to share. Never encode a student's
      // actions, a custom demonstration or the answer in the student QR.
      if(!teacher)return;
      const href=origin+"/demo"+(demo>0?"/"+demo:"");
      if(location.hash===href)return;
      try {window.history.replaceState(window.history.state,"",href);}catch{}
      const lang=document.getElementById("language");
      lang.hash=href;
    }
    if(teacher){
      el("h3","",demoBox,"示範節點");
      el("p","muted",demoBox,"跳到任一步，或直接在圖上接著操作。");
      const nodes=el("div","nodes",demoBox);
      samples.forEach((step,i)=>{
        const b=button(nodes,"chip",i?i+" · "+step.label:"起點",()=>replay(i),"demo-"+i);
        b.dataset.node=i;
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
        button(demoBox,"link share","學生實作 QR",()=>{
          copy.textContent="複製連結";panel.showModal();
        },"share");
      }
      const requested=Number(location.hash.split("/")[2]);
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
      if(view.won)lines.push(spec.why);
      save.hidden=steps.length===1;
      save.href="data:text/plain;charset=utf-8,"+encodeURIComponent(lines.join("\n"));
      if(teacher)demoBox.querySelectorAll("[data-node]").forEach(b=>b.setAttribute("aria-pressed",String(Number(b.dataset.node)===demo)));
    }
    function scene(state){
      const frame=S.frame(spec,state,svg,time);
      dial.textContent=frame.reading;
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
    function select(key){
      selected=key;pending=null;
      for(const btn of controls.children)if(btn.dataset.kind==="drag")
        btn.setAttribute("aria-pressed",String(btn.dataset.tool===key));
      const chosen=view.controls.get(selected);
      precision.hidden=!chosen||!ready();
      instruction.textContent=review?"回看過關操作":chosen?"拖動圓點，或選工具後點圖。方向鍵微調，Enter 放下。":"按圖上的方點或下方按鈕。";
      fine.textContent=chosen?.label||"";
      scene(current.state);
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
      controls.replaceChildren();
      let firstDrag=null;
      for(const c of view.controls.values()){
        const b=button(controls,"key tool "+c.kind,c.label,()=>{
          if(c.kind==="drag"){select(c.key);focusKey(c.key);}
          else apply([c.key]);
        });
        if(c.key==="@next")b.classList.add("advance");
        b.dataset.tool=c.key;b.dataset.kind=c.kind;
        b.disabled=!c.apply||!ready();
        if(c.kind==="drag"){
          if(c.apply&&!firstDrag)firstDrag=c.key;
          b.onkeydown=keys;
        }
      }
      select(view.controls.get(selected)?.kind==="drag"&&view.controls.get(selected).apply?selected:firstDrag);
      comparison();feedback();history();nodeURL();
      live.textContent=view.reading+(view.won?" · "+spec.why:"");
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
          if(!document.hidden&&!drag&&!pending){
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
    function preview(key,point){
      const state=S.act(view,[key,...point]);
      if(state)scene(state);
    }
    function nudge(dx,dy){
      const c=view.controls.get(selected);
      if(!ready()||!c||drag)return;
      const [x,y]=pending||[c.x,c.y];
      pending=anchor(x+dx,y+dy);preview(c.key,pending);
      fine.textContent=c.label+" · "+pending.join(", ");
      live.textContent=dial.textContent;
    }
    function drop(){
      if(pending){
        const point=pending;pending=null;
        apply([selected,...point]);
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
      const c=hit||view.controls.get(selected);
      if(!c)return;
      if(c.kind==="drag")select(c.key);
      drag={id:e.pointerId,c,point,hit:!!hit};
      board.setPointerCapture(e.pointerId);
    };
    board.onpointermove=e=>{
      if(e.pointerId!==drag?.id||drag.c.kind!=="drag")return;
      preview(drag.c.key,at(e));
    };
    board.onpointerup=e=>{
      if(e.pointerId!==drag?.id)return;
      const {c,point,hit}=drag, end=at(e);
      drag=null;
      if(c.kind==="tap"){
        if(near(end)?.key===c.key)apply([c.key]);else scene(current.state);
      }else if(hit&&Math.hypot(point[0]-end[0],point[1]-end[1])<1)select(c.key);
      else apply([c.key,...end]);
    };
    board.onlostpointercapture=board.onpointercancel=e=>{
      if(e.pointerId===drag?.id){drag=null;select(selected);}
    };
    media.addEventListener("change",animate);
    sync();animate();
    if(!teacher&&S.unavailable())persist();
    return ()=>{cancelAnimationFrame(request);media.removeEventListener("change",animate);};
  }
  Object.assign(S,{previews,mount});
})(window.ProbeLab);
