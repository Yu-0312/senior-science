/* Students can change an instrument without taking a reading. Teachers
   have a blank bench and can call up a one-variable comparison at any time. */
(function(kit){
  "use strict";
  const F=kit.fieldwork;
  const {key,initial,read,measure,tested,label,same}=F;
  const memory=new Map();
  const pad=n=>String(n).padStart(3,"0");
  const file=location.protocol==="file:";
  const ns="http://www.w3.org/2000/svg";
  const reduced=matchMedia("(prefers-reduced-motion: reduce)");
  let lastLocation=-Infinity;
  const linkTo=(id,v,teacher=false)=>"#"+id+(teacher?"/teach-field/":"/transfer/")+(v+1);
  function diagram(parent){
    const svg=document.createElementNS(ns,"svg");
    svg.setAttribute("viewBox","0 0 480 200");
    svg.setAttribute("aria-hidden","true");
    parent.append(svg);return svg;
  }
  function scene(svg,spec,pick,sent,t=1){
    kit.art.paint(svg,()=>spec.draw(kit.art.tools,kit.inputs(spec,pick),sent,t));
  }
  function load(id,v){
    const name=key(id,v);
    let source=memory.get(name)??null,raw=null;
    const temporary=memory.has(name);
    if(!temporary)try{source=localStorage.getItem(name);}catch{return {temporary:true,source:null,raw:null,time:0};}
    if(source)try{raw=JSON.parse(source);}catch{}
    const time=Number.isSafeInteger(raw?.time)&&raw.time>0?raw.time:0;
    return {temporary,source,raw,time};
  }
  function overview(lab){
    const views=lab.scenarios.map((spec,v)=>{
      const saved=load(lab.id,v);
      const state=read(spec,saved.raw);
      return {state,time:saved.time,solved:!!state.proof};
    });
    const n=views.filter(z=>z.solved).length;
    const last=views.reduce((a,z,i)=>z.time>views[a].time?i:a,0);
    return {views,n,last,time:views[last].time};
  }
  Object.assign(F,{overview,diagram,scene,linkTo});
  // A slider with a physical time history or a staged explanation. The
  // experiment defines what happens between the three landmark frames.
  function playback({el,button},parent,motion,paint){
    let running=0,progress=1,start;
    const box=el("div","field-player",parent);
    const track=el("div","film-controls",box);
    const play=button(track,"chip",null,()=>{
      if(running)stop();
      else run(progress===1?0:progress);
    },"motion-play");
    const slider=el("input","",track);
    slider.type="range";slider.min="0";slider.max="1000";
    slider.setAttribute("aria-label","回放進度");
    const stops=el("div","film-stops",box);
    const times=[0,motion.mid??.5,1];
    const keys=motion.labels.map((text,i)=>button(stops,"",text,()=>{
      stop();seek(times[i]);name();
    },"motion-"+i));
    function seek(v){
      progress=v;slider.value=String(Math.round(v*1000));
      keys.forEach((b,i)=>b.setAttribute("aria-pressed",String(Math.abs(v-times[i])<.0005)));
      const k=times.findIndex(t=>Math.abs(v-t)<.0005);
      slider.setAttribute("aria-valuetext",k>=0?motion.labels[k]:Math.round(v*100)+"%");
      if(!box.hidden)paint(v);
    }
    function name(){
      play.textContent=running?"暫停":progress===1?"重播":"播放";
    }
    function stop(){
      cancelAnimationFrame(running);running=0;name();
    }
    function run(from){
      stop();start=performance.now()-motion.ms*from;
      function tick(time){
        if(!box.isConnected||box.hidden||document.hidden){stop();return;}
        seek(Math.max(0,Math.min(1,(time-start)/motion.ms)));
        if(progress>=1)stop();
        else running=requestAnimationFrame(tick);
      }
      seek(from);running=requestAnimationFrame(tick);name();
    }
    slider.addEventListener("input",()=>{stop();seek(+slider.value/1000);name();});
    return {
      stop,box,refresh:()=>paint(progress),
      get playing(){return !!running;},
      show(visible,animate=false){
        stop();box.hidden=!visible;
        if(!visible)return;
        if(animate&&!reduced.matches)run(0);else {seek(1);name();}
      }
    };
  }
  function open(ui,id,teacher){
    const {root,live,el,button,link,lesson,modes,route,storageWarning}=ui;
    const embedded=parent!==window&&!file&&new URLSearchParams(location.search).get("inside")==="lesson";
    if(embedded)document.documentElement.classList.add("inside-lesson");
    const relay=data=>{if(embedded)parent.postMessage({type:"bench-state",id,...data},location.origin);};
    const lab=F.labs.get(id),info=lesson.get(id);
    if(!lab)throw Error("Missing fieldwork for "+id);
    const stats=teacher?null:overview(lab);
    const [, ,which,step]=location.hash.slice(1).split("/");
    const v=/^[123]$/.test(which)?Number(which)-1:stats?.last||0;
    const spec=lab.scenarios[v],guide=F.guides.get(id)?.(v);
    const saved=teacher?null:load(id,v),storage=key(id,v);
    const s=read(spec,saved?.raw);
    let draft=null,drag=null,conflict=false,node=null,viewer=null,pendingURL;
    const back=[],forward=[],current=()=>draft||s.pick;
    const announce=text=>{live.textContent=text;};
    const condition=n=>"情境 "+(n+1);
    const title=lab.title+" · "+condition(v);
    document.title=title+" · "+info.title;
    const bread=el("div","breadcrumb field-crumb",root);
    link(bread,"back","‹  情境應用","#field");
    const topic=el("span","topic",bread,pad(info.no)+"  /  ");
    el("span","field-unit",topic,info.unit+"  /  ");
    topic.append(info.title);
    const wrap=el("article","field-room",root);
    wrap.classList.toggle("field-teach",teacher);
    wrap.dataset.field=id;wrap.dataset.scenario=v+1;
    const head=el("div","heading",wrap);
    el("h1","",head,lab.title);
    const infoBtn=button(head,"chip problem-info-toggle",document.documentElement.lang==="ja"?"\u8aac\u660e":"說明",()=>{
      const open=wrap.classList.toggle("problem-info-open");
      infoBtn.setAttribute("aria-expanded",String(open));
    },"problem-info");
    infoBtn.setAttribute("aria-expanded","false");
    infoBtn.setAttribute("aria-controls","field-question field-action");
    modes(head,"#"+id,teacher?"teach-field":"transfer");
    const links=head.querySelector(".modes");
    links.id="field-modes";
    const menu=button(bread,"link field-menu","模式",()=>{
      const show=menu.getAttribute("aria-expanded")!=="true";
      menu.setAttribute("aria-expanded",String(show));
      links.classList.toggle("show",show);
    },"field-menu");
    menu.setAttribute("aria-expanded","false");
    menu.setAttribute("aria-controls",links.id);
    const shelf=el("div","field-stops",wrap);
    const cases=el("div","field-cases",shelf);
    const variants=lab.scenarios.map((item,i)=>{
      const a=link(cases,"",condition(i),linkTo(id,i,teacher));
      if(i===v)a.setAttribute("aria-current","page");
      return a;
    });
    const switchRole=link(shelf,"field-role",teacher?"回學生版":"教師節點",linkTo(id,v,!teacher));
    // Replacing the location *inside* the sheet keeps the browser Back
    // action available for returning to the original lesson in one step.
    function switchCase(e){
      if(!embedded||e.metaKey||e.shiftKey||e.ctrlKey||e.altKey||e.button)return;
      e.preventDefault();
      history.replaceState(history.state,"",e.currentTarget.hash);
      route();
    }
    if(embedded)for(const a of [...variants,switchRole])a.onclick=switchCase;
    if(teacher)switchRole.setAttribute("aria-description","離開示範，回到學生紀錄");
    button(shelf,"link pin-qr","分享題目",shareTask,"field-share");
    const prompt=el("p","field-prompt",null,spec.prompt);
    prompt.id="field-question";
    const warning=el("div","warning field-warning",wrap);
    warning.setAttribute("role","alert");
    const board=el("div","field-board",wrap);
    const instructions=el("section","field-task",board);
    const question=el("div","field-question",instructions);
    const rubric=el("div","field-rubric",question);
    el("h2","",rubric,condition(v));
    question.append(prompt);
    let detailsExplicit=false;
    let showData=()=>{};
    if(guide){
      const data=el("p","field-data",question,guide.data);
      data.id="field-data";data.hidden=true;
      const readout=button(rubric,"link field-read","讀圖資料",()=>{
        detailsExplicit=true;
        showData(data.hidden);
        if(!data.hidden)announce(data.textContent);
      },"field-read");
      showData=visible=>{
        data.hidden=!visible;
        readout.setAttribute("aria-expanded",String(visible));
      };
      showData(false);
      readout.setAttribute("aria-controls",data.id);
    }
    const bench=el("section","field-bench",board);
    const control=el("div","field-bar",bench);
    const phase=el("strong","phase-read",control);
    const moving=el("div","field-preview",control);
    moving.setAttribute("aria-hidden","true");
    const reset=button(control,"link","回起點",()=>change(initial(spec)),"field-initial");
    const undo=button(control,"link","復原",()=>jump(back,forward),"field-undo");
    const redo=button(control,"link","重做",()=>jump(forward,back),"field-redo");
    const magnify=button(control,"chip","放大",()=>magnification(!zoom),"field-zoom");
    magnify.setAttribute("aria-pressed","false");
    const apparatus=el("div","field-instrument",bench);
    const figure=el("div","field-chart",apparatus);
    const svg=diagram(figure);
    svg.style.touchAction="none";
    const lens=el("div","field-map",bench);
    const overviewFigure=el("div","field-overview",lens);
    const map=diagram(overviewFigure);
    const spot=el("div","field-window",overviewFigure);
    const mapTools=el("div","field-focus",lens);
    const gesture=el("p","field-gesture",instructions,spec.gesture);
    gesture.id="field-action";
    const measurement=el("div","field-measure",bench);
    const values=el("div","field-values",measurement);
    values.setAttribute("role","group");
    values.setAttribute("aria-label","精確調整");
    if(guide)values.setAttribute("aria-describedby","field-data");
    const fine=[];
    const fields=spec.axes.map((a,i)=>{
      const f=el("div","field-dial",values);
      const label=el("label","",f,a.label);
      label.htmlFor="field-value-"+i;
      const select=el("select","",f);
      select.id=label.htmlFor;
      a.steps.forEach((n,j)=>{el("option","",select,n.text).value=j;});
      select.dataset.axis=i;
      select.setAttribute("aria-describedby","field-action");
      select.onchange=()=>change(F.adjust(spec,s.pick,[i,+select.value]));
      if(a.steps.length>=9){
        // At phone scale even a one-pixel change can move a lens by a
        // whole division. Leave the native picker available between arrows.
        f.classList.add("graduated");
        if(a.steps.some(n=>Array.from(n.text).length>4))f.classList.add("wide-number");
        const step=by=>{
          const down=by<0;
          const b=button(f,"field-nudge",down?"‹":"›",()=>{
            if(drag||b.getAttribute("aria-disabled")==="true")return;
            change(F.adjust(spec,s.pick,[i,s.pick[i]+by]));
          },(down?"field-prev-":"field-next-")+i);
          b.setAttribute("aria-label",a.label+" · "+(down?"前一格":"後一格"));
          b.setAttribute("aria-controls",select.id);
          if(down)select.before(b);
          return b;
        };
        fine[i]=[step(-1),step(1)];
      }
      return select;
    });
    const test=button(measurement,"primary field-test",spec.action,run,"field-test");
    test.setAttribute("aria-describedby","field-question");
    const side=el("section","field-labbook",board);
    const cues=teacher?el("div","field-cues",instructions):null;
    const nodes=teacher?el("div","field-choices",cues):null;
    const ask=teacher?el("p","field-ask",cues):null;
    if(nodes){
      nodes.setAttribute("role","group");
      nodes.setAttribute("aria-label","教師節點");
      switchRole.title="示範不會改寫學生的實測。";
    }
    const result=el("div","field-result",side);
    const verdict=el("h2","",result);
    verdict.tabIndex=-1;
    const note=el("p","field-note",result);
    const decisions=el("div","field-actions",result);
    const pin=button(decisions,"chip","保留對照",hold,"field-pin");
    const pair=button(decisions,"chip","兩次並看",()=>compare(),"field-compare");
    const reference=el("div","field-reference",side);
    const hints=el("details","field-hint",side);
    const summary=el("summary","",hints);
    const guidance=el("p","",hints);
    const material=el("div","field-links",hints);
    link(material,"","回原實驗","index.html#"+id+(teacher?"?teach=1":"?step=try"));
    link(material,"","轉動器材","missions.html?view=3d#"+id+(teacher?"/demo":"/studio"));
    if(embedded)for(const a of material.querySelectorAll("a")){
      a.target="_blank";a.rel="noopener";
    }
    const continuation=el("div","field-continue",side);
    const log=el("details","field-history",side);
    const journal=el("summary","",log);
    const rows=el("div","field-observations",log);
    const old=teacher?null:F.previous(id,v);
    if(old){
      const archive=el("details","field-history field-prior",side);
      el("summary","",archive,"舊版實測條件");
      const snapshots=el("div","field-observations",archive);
      let loaded=false;
      archive.ontoggle=async()=>{
        if(!archive.open||loaded)return;
        loaded=true;
        snapshots.textContent="讀取中…";
        try{
          await kit.spatial.load("js/missions/field-prior.js");
          if(!archive.isConnected)return;
          const previous=F.describePrevious(id,v,old);
          snapshots.replaceChildren();
          if(!previous?.entries.length){
            snapshots.textContent="找不到可讀取的舊版實測。";
            return;
          }
          el("strong","",snapshots,previous.title);
          el("p","",snapshots,"題目已更新。以下是舊版條件，進度分開計算。");
          for(const item of previous.entries){
            const entry=el("p","field-row",snapshots);
            if(item.solved)el("strong","",entry,"舊版達標"+" · ");
            if(item.pinned)el("strong","",entry,"保留對照"+" · ");
            entry.append(item.text);
          }
        }catch{
          loaded=false;
          snapshots.textContent="舊版紀錄仍在這部裝置。請重新展開再試。";
        }
      };
    }
    const exportLink=button(log,"link","複製實驗紀錄",copyLog,"field-copy");
    const fallback=el("textarea","",log);
    fallback.hidden=true;fallback.readOnly=true;fallback.rows=6;
    fallback.setAttribute("aria-label","實驗紀錄");
    const demo=teacher?F.pair(spec):null;
    const player=spec.motion?playback(ui,bench,spec.motion,t=>draw(s.pick,true,t)):null;
    if(player)apparatus.after(player.box);
    // On a phone the replay, camera and dials together can fill a screen.
    // Keep the test action and its reading next to either instrument.
    const small=matchMedia("(max-width:810px)");
    function actionLabel(measured){
      // Share the heading line with a short repeat action on phones.
      // Its full experimental meaning stays in the accessible name.
      const compact=measured&&small.matches;
      const title=measured?(compact?"重測":"再試一次")+" · "+spec.action:spec.action;
      test.textContent=compact?"重測":title;
      test.classList.toggle("field-retest",compact);
      if(compact)test.setAttribute("aria-label",title);
      else test.removeAttribute("aria-label");
    }
    function dock(){
      actionLabel(tested(s));
      if(!detailsExplicit)showData(figure.hidden&&!small.matches&&!teacher);
      if(small.matches){
        if(test.parentElement!==bench)apparatus.after(test,result);
      }else if(test.parentElement!==measurement){
        measurement.append(test);
        side.prepend(result);
      }
    }
    small.addEventListener("change",dock);
    const space=F.instrument({ui,lab,info,v,spec,apparatus,control,figure,fields,magnify,
      gesture,player,grab,blocked:()=>!!drag||!!viewer,redraw,commitURL,cycle(i){
        const next=(s.pick[i]+1)%spec.axes[i].steps.length;
        change(F.adjust(spec,s.pick,[i,next]));
      }});
    function relayPoint(){
      relay({teacher,scenario:v+1,point:node,solved:!teacher&&!!s.proof,solid:apparatus.classList.contains("with-model")});
    }
    function redraw(){
      dock();
      relayPoint();
      lens.hidden=!zoom||figure.hidden;
      if(player&&!player.box.hidden)player.refresh();
      else draw(current(),tested(s));
    }
    function commitURL(model){
      const url=new URL(location.href);
      if(model)url.searchParams.set("view","3d");else url.searchParams.delete("view");
      if(node&&teacher)url.hash=linkTo(id,v,true)+"/"+node;
      // File readers leave the current URL untouched. Even if it already
      // matches, the translation may still have the last projection.
      if(!file&&url.href===location.href)return;
      rememberPoint(url);
    }

    function status(){
      warning.replaceChildren();
      warning.hidden=teacher||!(saved.temporary||conflict);
      if(!warning.hidden){
        if(conflict){
          el("span","",warning,"另一分頁已更新。這裡的操作暫時不會存入，請先複製紀錄。");
          button(warning,"chip","載入最新進度",route,"field-reload");
        }else warning.textContent=storageWarning;
      }
    }
    function save(){
      if(teacher||conflict)return;
      const text=JSON.stringify({...s,time:Date.now()});
      if(!saved.temporary)try{
        if(localStorage.getItem(storage)!==saved.source){conflict=true;status();return;}
        localStorage.setItem(storage,text);saved.source=text;
      }catch{saved.temporary=true;status();}
      if(saved.temporary)memory.set(storage,text);
    }
    function storageChanged(e){
      if(!teacher&&!saved.temporary&&(e.key===null||e.key===storage)&&e.newValue!==saved.source){
        conflict=true;status();
      }
    }
    function choose(values,animate=false){
      s.pick=values.slice();
      save();
      refresh(animate);
      announce(label(spec,s.pick));
    }
    function add(list,pick){
      if(list.length>=64)list.shift();
      list.push(pick.slice());
    }
    function change(pick){
      if(drag||!F.valid(spec,pick))return;
      if(same(pick,s.pick)){refresh();return;}
      add(back,s.pick);forward.length=0;node=null;
      choose(pick);
    }
    function jump(from,to){
      if(drag||!from.length)return;
      add(to,s.pick);node=null;
      choose(from.pop());
    }
    // The movie and its evidence should be visible together. Leave the
    // starting question in place until a teacher requests a specific node.
    function frameObservation(){
      if(!small.matches)return;
      const top=apparatus.getBoundingClientRect().top;
      const bottom=(result.hidden?test:note).getBoundingClientRect().bottom;
      const lid=cues&&getComputedStyle(cues).position==="sticky"?cues.offsetHeight+6:6;
      const cap=top-lid;
      const dy=Math.min(cap,Math.max(0,bottom-innerHeight+9));
      if(Math.abs(dy)>1)window.scrollBy({top:dy,behavior:"instant"});
    }
    function run(e){
      if(drag)return;
      const reading=measure(spec,s);
      if(teacher)node=null;
      save();refresh(true);
      announce(verdict.textContent+" · "+reading.note);
      if(small.matches&&result.parentElement===bench){
        if(e?.detail===0)verdict.focus({preventScroll:true});
        frameObservation();
        return;
      }
      const box=result.getBoundingClientRect();
      if(box.bottom>innerHeight||box.top<(cues?.offsetHeight||0)){
        result.scrollIntoView({block:"nearest",behavior:"instant"});
      }
    }
    function hold(){
      if(drag||!tested(s))return;
      s.pin=same(s.pick,s.pin)?null:s.pick.slice();
      save();refresh();
      announce(s.pin?"已保留對照。改變一項設定，再做一次。":"已移除對照。");
    }

    // Magnification uses a second live view, leaving the pointer coordinates
    // and the underlying reading in the diagram's native units.
    let zoom=false,cx=240,cy=100;
    const axes=[
      ["x","左右移動放大範圍",120,360,cx],
      ["y","上下移動放大範圍",50,150,cy]
    ].map(([axis,text,low,high,value])=>{
      const lane=el("label","",mapTools);
      el("span","",lane,axis==="x"?"↔":"↕");
      const slider=el("input","",lane);
      slider.type="range";slider.min=low;slider.max=high;slider.value=value;
      slider.setAttribute("aria-label",text);slider.oninput=()=>pan(+axes[0].value,+axes[1].value);
      return slider;
    });
    function pan(x,y){
      if(!zoom)return;
      cx=Math.min(360,Math.max(120,Math.round(x)));
      cy=Math.min(150,Math.max(50,Math.round(y)));
      svg.setAttribute("viewBox",[cx-120,cy-50,240,100].join(" "));
      spot.style.left=(cx-120)/4.8+"%";spot.style.top=(cy-50)/2+"%";
      axes[0].value=cx;axes[1].value=cy;
    }
    let mapPointer=null;
    function focusMap(e){
      const r=map.getBoundingClientRect();
      pan((e.clientX-r.left)*480/r.width,(e.clientY-r.top)*200/r.height);
    }
    overviewFigure.onpointerdown=e=>{
      if(e.button!==0||mapPointer!==null||drag)return;
      mapPointer=e.pointerId;
      overviewFigure.setPointerCapture(e.pointerId);focusMap(e);
    };
    overviewFigure.onpointermove=e=>{if(e.pointerId===mapPointer)focusMap(e);};
    overviewFigure.onpointerup=overviewFigure.onpointercancel=overviewFigure.onlostpointercapture=e=>{
      if(e.pointerId===mapPointer)mapPointer=null;
    };
    function magnification(on){
      if(drag)return;
      zoom=on;lens.hidden=!zoom;
      magnify.setAttribute("aria-pressed",String(zoom));
      magnify.textContent=zoom?"全圖":"放大";
      if(zoom)pan(cx,cy);
      else svg.setAttribute("viewBox","0 0 480 200");
      if(player&&!player.box.hidden)player.refresh();
      else draw(current(),tested(s));
    }
    function draw(values,visible,t=1){
      if(!figure.hidden){
        scene(svg,spec,values,visible,t);
        if(zoom)scene(map,spec,values,visible,t);
      }else lens.hidden=true;
      space?.render(values,visible,t);
    }
    function configure(positions){
      fields.forEach((b,i)=>{
        b.value=String(positions[i]);
        if(fine[i]){
          fine[i][0].setAttribute("aria-disabled",String(!positions[i]));
          fine[i][1].setAttribute("aria-disabled",String(positions[i]===b.options.length-1));
        }
        b.parentElement.classList.toggle("moved",!same(s.pin,positions)&&!!s.pin&&positions[i]!==s.pin[i]);
      });
    }
    function coords(e){
      const r=svg.getBoundingClientRect();
      const x=(e.clientX-r.left)*480/r.width,y=(e.clientY-r.top)*200/r.height;
      return zoom?[cx-120+x/2,cy-50+y/2]:[x,y];
    }
    function preview(pick){
      if(same(pick,draft))return;
      // Reuse the toolbar while dragging. The live value stays clear of
      // the finger, and switching it on cannot shift the coordinate system.
      const active=spec.axes.map((a,i)=>i).filter(i=>pick[i]!==s.pick[i]);
      moving.classList.toggle("has-values",active.length>0);
      moving.replaceChildren();
      for(const i of active){
        const a=spec.axes[i],item=el("div","",moving);
        el("span","",item,a.label);
        el("strong","",item,a.steps[pick[i]].text);
      }
      draft=pick;
      draw(pick,false);configure(pick);
      phase.textContent="調整中";
      phase.classList.remove("sent");
    }
    function release(cancel=false){
      if(!drag)return;
      const last=draft,pointer=drag.pointer;
      draft=null;drag=null;
      if(pointer!=null&&svg.hasPointerCapture(pointer))svg.releasePointerCapture(pointer);
      wrap.classList.remove("moving");
      moving.classList.remove("has-values");
      moving.replaceChildren();
      if(!cancel&&last&&!same(last,s.pick))change(last);
      else refresh();
    }
    function grab(part){
      if(drag||mapPointer!==null||viewer)return null;
      const index=Number(part.key.slice(1));
      if(!spec.axes[index])return null;
      const pose=([x,y])=>{
        if(part.grid?.columns)return F.adjust(spec,s.pick,[index,x+part.grid.columns*y]);
        if(part.grid?.second!=null)return F.adjust(spec,s.pick,[[index,x],[part.grid.second,y]]);
        return F.adjust(spec,s.pick,[index,x]);
      };
      const token=drag={model:true};
      player?.stop();
      wrap.classList.add("moving");
      return {
        preview(point){if(drag===token)preview(pose(point));},
        commit(point){if(drag===token){preview(pose(point));release();}},
        cancel(){if(drag===token)release(true);}
      };
    }
    function cancelEdit(){
      if(drag?.model)space.cancel();
      else release(true);
    }
    svg.onpointerdown=e=>{
      if(e.button!==0||drag||mapPointer!==null)return;
      const at=coords(e),gesture=F.grip(spec,s.pick,...at);
      const {pick,hit}=gesture.move(...at);
      if(!hit)return;
      svg.setPointerCapture(e.pointerId);
      wrap.classList.add("moving");
      player?.stop();
      drag={gesture,pointer:e.pointerId,x:e.clientX,y:e.clientY};
      preview(pick);
    };
    svg.onpointermove=e=>{
      if(drag?.pointer!==e.pointerId)return;
      const {pick}=drag.gesture.move(...coords(e));
      drag.x=e.clientX;drag.y=e.clientY;
      preview(pick);
    };
    svg.onpointerup=e=>{
      if(drag?.pointer!==e.pointerId)return;
      if(drag.x!==e.clientX||drag.y!==e.clientY)svg.onpointermove(e);
      release();
    };
    svg.onpointercancel=svg.onlostpointercapture=e=>{if(drag?.pointer===e.pointerId)release(true);};
    svg.oncontextmenu=e=>{if(drag)e.preventDefault();};
    function onKey(e){
      if(e.defaultPrevented||viewer)return;
      if(e.key==="Escape"&&drag){e.preventDefault();cancelEdit();}
      else if(e.target.closest?.("textarea,select,input"))return;
      else if(e.key==="Escape"&&zoom){e.preventDefault();magnification(false);}
      else if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==="z"){
        e.preventDefault();
        if(e.shiftKey)jump(forward,back);else jump(back,forward);
      }
    }
    function cancel(){cancelEdit();player?.stop();}

    function dialog(name){
      if(viewer)return null;
      player?.stop();
      const panel=viewer=el("dialog","field-modal",wrap);
      const bar=el("div","field-modal-bar",panel);
      const heading=el("h2","",bar,name);
      heading.id="field-modal-title";
      panel.setAttribute("aria-labelledby",heading.id);
      button(bar,"chip","關閉",()=>panel.close(),"field-close");
      panel.onclose=()=>{if(viewer===panel)viewer=null;panel.remove();};
      return panel;
    }
    function shareTask(){
      const panel=dialog(title);
      if(!panel)return;
      el("p","muted",panel,"掃碼打開學生題目。連結只帶入情境，不含設定或答案。");
      const url=new URL("missions.html",window.PhysicsLabSite.siteUrl);
      url.hash=linkTo(id,v);
      panel.classList.add("field-share");
      if(window.PhysicsLabQR)el("div","studio-code",panel).innerHTML=window.PhysicsLabQR.svg(url.href);
      const field=el("input","",panel);
      field.readOnly=true;field.value=url.href;
      field.setAttribute("aria-label","分享連結");
      field.onfocus=()=>field.select();
      const copy=button(panel,"primary","複製連結",async()=>{
        try{await navigator.clipboard.writeText(url.href);copy.textContent="已複製";}
        catch{field.focus();field.select();copy.textContent="請複製上方連結";}
      },"field-copy-url");
      panel.showModal();
    }
    function records(){
      return [...s.rows,s.pin,s.proof].filter((r,i,all)=>r&&all.findIndex(a=>same(a,r))===i);
    }
    function changes(a,b){
      return spec.axes.flatMap((axis,i)=>a[i]===b[i]?[]:[
        axis.label+"  "+axis.steps[a[i]].text+" → "+axis.steps[b[i]].text
      ]);
    }
    function compare(){
      const saved=records(),a=s.pin&&!same(s.pin,s.pick)?s.pin:saved.find(r=>!same(s.pick,r));
      if(!a||!tested(s))return;
      const panel=dialog("比對實測");
      if(!panel)return;
      panel.classList.add("field-comparison");
      el("p","",panel,spec.prompt);
      const diff=el("p","field-diff",panel);
      const grid=el("div","field-columns",panel);
      const selected=[a,s.pick],charts=[],notes=[],selectors=[];
      let film;
      selected.forEach((pick,i)=>{
        const col=el("section","",grid);
        const f=el("label","field-dial",col);
        el("span","",f,i?"B":"A");
        const select=el("select","",f);selectors.push(select);
        saved.forEach((row,j)=>{
          el("option","",select,(j+1)+" · "+label(spec,row)).value=String(j);
        });
        select.onchange=()=>{
          const old=selected[i];
          selected[i]=saved[select.selectedIndex];
          if(same(selected[0],selected[1]))selected[1-i]=old;
          update();
        };
        charts.push(diagram(el("div","field-chart",col)));
        notes.push(el("div","field-receipt",col));
        button(col,"chip","帶回操作區",()=>{
          panel.close();
          change(selected[i]);
        },"bring-"+i);
      });
      function render(t){charts.forEach((svg,i)=>scene(svg,spec,selected[i],true,t));}
      if(spec.motion)film=playback(ui,panel,spec.motion,render);
      function update(){
        const delta=changes(...selected);
        diff.textContent=(delta.length>1?"同時變動多項，先找一組只差一項的讀數。":"只改變一項。")+" "+delta.join("  ·  ");
        for(let i=0;i<2;i++){
          const pick=selected[i],result=kit.testPlan(spec,pick);
          selectors[i].selectedIndex=saved.findIndex(r=>same(r,pick));
          notes[i].replaceChildren();
          el("strong","",notes[i],label(spec,pick));
          el("p","",notes[i],result.note);
        }
        if(film)film.show(true);else render(1);
      }
      if(film)panel.addEventListener("close",film.stop);
      panel.showModal();update();
    }
    async function copyLog(){
      const head=[title,info.title,spec.prompt];
      if(guide)head.push(guide.data);
      const text=[...head,...records().reverse().flatMap((r,i)=>{
        const result=kit.testPlan(spec,r);
        return ["",(i+1)+" · "+label(spec,r),result.note];
      })].join("\n");
      try{
        await navigator.clipboard.writeText(text);
        exportLink.textContent="已複製";announce("已複製");
      }catch{
        fallback.hidden=false;fallback.value=text;fallback.focus();fallback.select();
        exportLink.textContent="請複製下方紀錄";
      }
    }
    function historyList(){
      const all=records();
      log.hidden=all.length===0;
      journal.textContent="實測紀錄"+" · "+all.length;
      rows.replaceChildren();fallback.hidden=true;
      exportLink.textContent="複製實驗紀錄";
      all.forEach((pick,i)=>{
        const result=kit.testPlan(spec,pick);
        const b=button(rows,"field-row","",()=>{
          change(pick);
          apparatus.scrollIntoView({block:"nearest"});
          test.focus({preventScroll:true});
        },"reading-"+i);
        const line=el("span","",b);
        el("b","",line,result.ok?"達標":"試驗");
        if(same(s.pin,pick))el("span","",line,"已保留");
        if(same(s.pick,pick))b.setAttribute("aria-current","true");
        el("strong","",b,label(spec,pick));
        el("span","",b,result.note);
      });
    }
    function stepTo(place){
      if(!demo||drag)return;
      if(place==="near"||place==="change"||place==="pass"){
        s.pick=demo.near.slice();
        s.rows=[];s.proof=null;
        measure(spec,s);s.pin=demo.near.slice();
        if(place!=="near")s.pick=demo.pass.slice();
        if(place==="pass")measure(spec,s);
      }else{
        place="start";Object.assign(s,read(spec));
      }
      node=place;back.length=0;forward.length=0;
      refresh();
      announce([ask.textContent,verdict.textContent,note.textContent].filter(Boolean).join(" · "));
    }
    function rememberPoint(anchor){
      clearTimeout(pendingURL);
      const translation=document.getElementById("language");
      const next=new URL(anchor.href);
      if(anchor.tagName==="A")next.search=translation.search;
      if(embedded)next.searchParams.set("inside","lesson");
      translation.hash=anchor.hash;
      translation.search=next.search;
      const destination=next.href,original=location.href;
      if(file||destination===original)return;
      function update(){
        if(!wrap.isConnected||location.href!==original)return;
        lastLocation=performance.now();
        try{history.replaceState(history.state,"",destination);}catch{
          // A browser may limit URL writes during rapid stepping. The bench
          // remains usable even if a host forbids history modifications.
        }
      }
      const gap=performance.now()-lastLocation;
      if(gap>=160)update();
      else pendingURL=setTimeout(update,160-gap);
    }
    const stops=teacher?[
      ["start","先預測"],["near","初測"],["change","只改一項"],["pass","再驗證"]
    ].map(([place,txt],i)=>{
      const a=link(nodes,"",null,linkTo(id,v,true)+"/"+place);
      el("small","",a,String(i+1));el("span","",a,txt);
      a.dataset.point=place;
      // In-session steps stay on the instrument. The same URL works on a
      // projector after a refresh, without storing teacher readings.
      a.onclick=e=>{
        if(e.metaKey||e.shiftKey||e.ctrlKey||e.altKey||e.button!==0)return;
        if(file&&location.hash!==a.hash)return;
        e.preventDefault();
        stepTo(place);
        rememberPoint(a);
        frameObservation();
      };
      return a;
    }):[];

    function refresh(animate=false){
      const was=tested(s),outcome=was?kit.testPlan(spec,s.pick):null,success=outcome?.ok===true;
      const next=s.pin&&!same(s.pin,s.pick)?s.pin:s.rows.find(row=>!same(row,s.pick));
      if(player)player.show(was,animate);
      if(!player||!was)draw(s.pick,was);
      configure(s.pick);
      if(!teacher)stats.views[v].solved=!!s.proof;
      variants.forEach((item,i)=>{
        const solved=!!stats?.views[i].solved;
        item.classList.toggle("done",solved);
        item.setAttribute("aria-label",condition(i)+(solved?" · "+"達標":""));
      });
      if(ask){
        const i=stops.findIndex(stop=>stop.dataset.point===node);
        ask.textContent=guide?.ask[i]||"示範不會改寫學生的實測。";
        ask.classList.toggle("aside",i<0);
      }
      for(const stop of stops){
        if(stop.dataset.point===node)stop.setAttribute("aria-current","step");
        else stop.removeAttribute("aria-current");
      }
      phase.textContent=was?"實測":teacher&&node==="change"?"預測":"操作區";
      phase.classList.toggle("sent",was);
      undo.disabled=!back.length;redo.disabled=!forward.length;
      reset.disabled=same(s.pick,initial(spec));
      result.classList.toggle("success",success);
      result.classList.toggle("tested",was);
      const changed=s.pin?changes(s.pin,s.pick):[];
      result.hidden=!was&&!s.pin;
      verdict.textContent=success?"符合條件":was?"這次讀到什麼？":s.pin?"接下來會怎樣？":"";
      note.textContent=was?outcome.note:s.pin?
        (changed.length?changed.join("  ·  "):"保留這組條件，再做一次試驗。"):spec.gesture;
      actionLabel(was);
      decisions.hidden=!was;
      pin.textContent=same(s.pin,s.pick)?"取消保留":"保留對照";
      pin.setAttribute("aria-pressed",String(same(s.pin,s.pick)));
      pair.hidden=!was||!next;
      reference.replaceChildren();
      reference.hidden=!(next||s.pin);
      if(!reference.hidden){
        const pick=s.pin||next;
        el("strong","",reference,s.pin?"保留的實測":"上一次實測");
        el("p","",reference,label(spec,pick));
        if(!same(pick,s.pick)){
          el("p","",reference,kit.testPlan(spec,pick).note);
          button(reference,"link","帶回操作區",()=>change(pick),"field-return");
        }else if(!next)el("p","",reference,"先保留讀數，試著改動一個條件。");
      }
      summary.textContent=success?"為什麼？":"找一個線索";
      if(guidance.dataset.proven!==String(success)){
        hints.open=success;
        guidance.dataset.proven=String(success);
      }
      guidance.textContent=success?spec.why:spec.hint;
      continuation.replaceChildren();
      continuation.hidden=teacher||!s.proof;
      if(!continuation.hidden){
        const unfinished=[(v+1)%3,(v+2)%3].find(i=>!stats.views[i].solved);
        if(!success)button(continuation,"link","回看達標設定",()=>change(s.proof),"show-proof");
        if(unfinished!=null){
          const a=link(continuation,"chip",condition(unfinished)+" →",linkTo(id,unfinished));
          if(embedded)a.onclick=switchCase;
        }else if(!embedded)link(continuation,"chip","三個情境已完成 · 換題","#field");
        if(embedded)button(continuation,"chip","回到本題",()=>relay({close:true}),"field-dismiss");
      }
      historyList();
      relayPoint();
    }
    lens.hidden=true;
    dock();
    status();
    if(teacher)stepTo(step);else refresh();
    space?.start();
    if(teacher&&node!=="start")frameObservation();
    window.addEventListener("storage",storageChanged);
    window.addEventListener("blur",cancel);
    window.addEventListener("keydown",onKey);
    return ()=>{
      clearTimeout(pendingURL);
      player?.stop();
      space?.dispose();
      small.removeEventListener("change",dock);
      if(viewer?.open)viewer.close();
      window.removeEventListener("storage",storageChanged);
      window.removeEventListener("blur",cancel);
      window.removeEventListener("keydown",onKey);
    };
  }
  F.open=open;
})(window.ProbeLab);
