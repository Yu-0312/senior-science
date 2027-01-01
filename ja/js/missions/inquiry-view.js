/* Turn a specific investigation into an accessible work surface.
   Draw from observations. A gesture previews an answer and commits it only
   on pointerup. No handler knows the solution or writes a measurement. */
(function(kit){
  "use strict";
  const B=kit.inquiry, svgNS="http://www.w3.org/2000/svg";
  const clamp=(x,l,h)=>Math.max(l,Math.min(x,h));
  const distance=(p,x,y)=>Math.hypot(p[0]-x,p[1]-y);
  const nameOf=(p,g)=>g.name||g.indices.map(i=>p.axes[i].name).join(" · ");
  // Keep the unit with its value (and its uncertainty, if present).
  // Group existing text, leaving the readings, copied text and grading intact.
  const measureToken=/[+−-]?\d+(?:\.\d+)?(?:\s*±\s*\d+(?:\.\d+)?)?[ \u00a0]+(?:[fpnµμmkMGTc]?(?:Hz|Pa|mol|cd|rad|lx|lm|eV|dB|Wb|Ω|Ohm|s|m|g|K|J|N|W|V|A|F|H|T|L|C)(?:[²³]|\^\d)?(?:[·/](?:[cmunµμk]?(?:s|m|g|L|K|A|C|V|rad))(?:[²³]|\^\d)?)*|[℃℉%]|°[CF]?|rpm|atm|bar|cal)(?![A-Za-z])[。，、！；？]?/gu;
  function typeset(target,text){
    target.textContent=text;
    if(!document.createTextNode||!text)return;
    let last=0;
    for(const match of String(text).matchAll(measureToken)){
      if(!last)target.replaceChildren();
      if(match.index>last)target.append(document.createTextNode(text.slice(last,match.index)));
      const unit=document.createElement("span");
      unit.className="inquiry-unit";unit.textContent=match[0];
      target.append(unit);
      last=match.index+match[0].length;
    }
    if(last&&last<text.length)target.append(document.createTextNode(text.slice(last)));
  }
  function node(tag,parent,props){
    const e=document.createElementNS(svgNS,tag);
    for(const [key,value] of Object.entries(props))e.setAttribute(key,value);
    parent.append(e);return e;
  }
  // Prefer the nearest physical grip. A track tap outside its thumb can
  // place it directly, including at an interior point of a 2D pad.
  function hit(grips,at,scale){
    let best=Infinity, grip,track=false;
    const finger=clamp(21/scale,16,34);
    for(const g of grips){
      const d=distance(at,g.x,g.y);
      if(d<=Math.max(g.radius,finger)&&d<best){best=d;grip=g;}
    }
    if(!grip)for(const g of grips){
      if(!g.points)continue;
      for(const [x,y] of g.points){
        const d=distance(at,x,y);
        if(d<=Math.max(15,finger*.8)&&d<best){best=d;grip=g;track=true;}
      }
    }
    return grip&&{grip,track};
  }
  B.hit=hit;
  // Use the opening pose of an explicit classroom example, never a pupil's
  // sample. Request diagram modules as their cards come into view.
  B.preview=function(list){
    let gone=false;
    async function show(cover){
      const m=kit.cases.get(cover.dataset.inquiry);
      if(!m)return;
      try{
        let p;
        if(cover.dataset.round!=null){
          const C=kit.consequence,s=C.demo(m,Number(cover.dataset.round));
          p=C.open(m,s).plan;
        }else{
          await B.prepare(m);
          if(gone||!cover.isConnected)return;
          const s=B.demo(m,0,3);
          p=B.open(m,s.v,s.rows).plan;
        }
        if(p.need)return;
        const svg=document.createElementNS(svgNS,"svg");
        svg.setAttribute("viewBox","0 0 480 240");svg.setAttribute("aria-hidden","true");
        const a=B.start(p);
        kit.art.paint(svg,()=>p.draw(a,1));
        for(const g of B.grips(p,a))if(g.mark){
          node("circle",svg,{cx:g.x,cy:g.y,r:9,stroke:"#0b1624",fill:g.color,"stroke-width":2});
          node("circle",svg,{cx:g.x,cy:g.y,r:4,fill:"#0b1624"});
        }
        if(gone||!cover.isConnected)return;
        cover.replaceChildren(svg);cover.dataset.ready="true";
      }catch{ /* The prepared photo is also a working route to this lesson. */ }
    }
    if(!window.IntersectionObserver)return ()=>{};
    const observer=new IntersectionObserver(entries=>{
      for(const {isIntersecting,target} of entries)if(isIntersecting){
        observer.unobserve(target);show(target);
      }
    },{rootMargin:"480px"});
    for(const frame of list.querySelectorAll("[data-inquiry]"))observer.observe(frame);
    return ()=>{gone=true;observer.disconnect();};
  };
  B.mount=function({sheet,s,plan,heading,share,paper,el,button,announce,commit,verify,back,hint,setHint,replay}){
    const reduce=matchMedia("(prefers-reduced-motion: reduce)");
    const title=el("div","inquiry-caption",sheet);
    const ask=el("h2","",title,plan.ask);
    ask.tabIndex=-1;ask.id="inquiry-task";typeset(ask,plan.ask);
    const frame=el("div","inquiry-frame",sheet);
    frame.setAttribute("role","img");frame.setAttribute("aria-labelledby",ask.id);
    const svg=node("svg",frame,{viewBox:"0 0 480 240","aria-hidden":true});
    const ink=node("g",svg,{id:"inquiry-ink"});
    const marks=node("g",svg,{class:"inquiry-marks"});
    let zoom=1,ox=0,oy=0,focus=0,mapping;
    const icons=el("div","inquiry-icons",title);
    title.prepend(icons);
    const zoomBtn=button(icons,"chip inquiry-zoom",null,()=>{
      cancel();
      zoom=zoom===1?3:1;
      const at=grips[focus]||grips[0]||{x:240,y:120};
      windowAt(at.x,at.y);
    },"inquiry-zoom");
    const icon=node("svg",zoomBtn,{viewBox:"0 0 24 24",width:21,height:21,fill:"none",stroke:"currentColor","stroke-width":2,"stroke-linecap":"round","aria-hidden":true});
    node("circle",icon,{cx:10,cy:10,r:7});
    const zoomLine=node("path",icon,{d:"M15 15L21 21M7 10H13M10 7V13"});
    // Keep the same instrument in the dialog. Transient edits, previous
    // attempts, and keyboard focus belong to this session, never a duplicate.
    let stage,order;
    const screen=button(icons,"chip inquiry-screen",null,()=>{
      if(stage)collapse();else expand();
    },"inquiry-screen");
    const corners=node("svg",screen,{viewBox:"0 0 24 24",width:22,height:22,fill:"none",stroke:"currentColor",
      "stroke-width":2,"stroke-linecap":"round","stroke-linejoin":"round","aria-hidden":true});
    const picture=node("path",corners,{});
    function stageLabel(){
      const text=stage?"元の表示に戻す":"作図スペースを広げる";
      screen.title=text;screen.setAttribute("aria-label",text);
      screen.setAttribute("aria-expanded",String(!!stage));
      if(stage)screen.removeAttribute("aria-haspopup");else screen.setAttribute("aria-haspopup","dialog");
      picture.setAttribute("d",stage?"M5 5L19 19M19 5L5 19":
        "M9 4H4V9M15 4H20V9M9 20H4V15M15 20H20V15");
    }
    // A row of beam holes or a bank of switches is a single target group.
    // Highlight all of its active cells without revealing which is correct.
    let selected="",locators,identity;
    const groupKey=g=>g.targets?"port-"+g.index:g.indices.slice().sort((a,b)=>a-b).join("-");
    function selectPart(key){
      cancel();
      const group=grips.filter(g=>groupKey(g)===key);
      selected=group.length&&key!==selected?key:"";
      for(const c of locators.querySelectorAll("[data-grip]"))
        c.setAttribute("aria-pressed",String(c.dataset.grip===selected));
      if(selected){
        const g=group[0],x=group.map(t=>t.x),y=group.map(t=>t.y);
        focus=g.index;hover=-1;
        const wide=Math.max(...x)-Math.min(...x)>140||Math.max(...y)-Math.min(...y)>62;
        if(wide)zoom=1;
        windowAt((Math.max(...x)+Math.min(...x))/2,(Math.max(...y)+Math.min(...y))/2);
      }else handles();
    }
    function legend(){
      identity=el("strong","inquiry-identity",null,heading);
      screen.before(identity);
      if(s.done)return;
      locators=el("div","inquiry-locators",null);
      fine.before(locators);
      const tip=el("p","",locators,"名前を押すと図の位置を確認できます。");
      tip.id="inquiry-locate";
      locators.setAttribute("role","group");
      locators.setAttribute("aria-labelledby",tip.id);
      const seen=new Set();
      for(const g of grips){
        const k=groupKey(g);
        if(seen.has(k))continue;
        seen.add(k);
        const target=button(locators,"chip",null,()=>selectPart(k),"locate-grip-"+k);
        target.dataset.grip=k;
        target.style.setProperty("--handle",g.color);
        target.setAttribute("aria-pressed","false");
        el("span","",target,g.tap?"タップ":"ドラッグ");
        el("strong","",target,nameOf(plan,g));
      }
    }
    function expand(){
      if(stage||!alive)return;
      cancel();
      order=[...sheet.children];
      stage=el("dialog","inquiry-stage",sheet);
      stage.setAttribute("aria-label","作図スペース");
      const main=el("div","inquiry-display",stage);
      const rail=el("div","inquiry-rail",stage);
      rail.setAttribute("role","region");
      rail.setAttribute("aria-labelledby",ask.id);
      rail.tabIndex=0;
      stage.prepend(title);
      main.append(frame,reading);
      rail.append(playback,nav,...order.filter(n=>![title,frame,reading,playback,nav].includes(n)));
      legend();
      paper?.(rail);
      if(share){
        const launch=button(rail,"link inquiry-code","生徒用 QR",()=>share(launch),"inquiry-present-qr");
        launch.setAttribute("aria-haspopup","dialog");
      }
      reading.setAttribute("aria-live","polite");
      stageLabel();
      stage.oncancel=e=>{e.preventDefault();if(drag)cancel();else if(splitting)switchLayer(false);else collapse();};
      stage.showModal();
      screen.focus({preventScroll:true});
    }
    function collapse(restore=true){
      if(!stage)return;
      cancel();
      if(stage.open)stage.close();
      identity.remove();selected="";locators=null;
      reading.removeAttribute("aria-live");
      handles();
      sheet.append(...order);
      stage.remove();stage=null;order=null;
      stageLabel();
      if(restore)screen.focus({preventScroll:true});
    }
    stageLabel();
    const playback=el("div","inquiry-watch",sheet);
    const nav=el("div","inquiry-map",sheet);
    nav.hidden=true;
    const map=node("svg",nav,{viewBox:"0 0 480 240","aria-hidden":true});
    node("use",map,{href:"#inquiry-ink"});
    const mask=node("path",map,{fill:"#081624",opacity:.63,"fill-rule":"evenodd"});
    const crop=node("rect",map,{width:160,height:80,rx:4,stroke:"#9affea","stroke-width":6,fill:"none"});
    const pan=el("div","",nav);
    el("strong","",pan,"3×");
    el("p","",pan,"小さな図をタップするか、枠を動かして表示位置を変えよう。");
    const grid=el("div","",pan);
    for(const [u,v,text,label] of [[-1,0,"←","左に移動"],[0,-1,"↑","上に移動"],[0,1,"↓","下に移動"],[1,0,"→","右に移動"]]){
      const b=button(grid,"chip",text,()=>{cancel();windowAt(ox+80+u*90,oy+40+v*50);},"inquiry-pan-"+text);
      b.setAttribute("aria-label",label);
    }
    function windowAt(x,y){
      ox=clamp(x-240/zoom,0,480-480/zoom);
      oy=clamp(y-120/zoom,0,240-240/zoom);
      svg.setAttribute("viewBox",[ox,oy,480/zoom,240/zoom].join(" "));
      if(splitting)oldSvg.setAttribute("viewBox",svg.getAttribute("viewBox"));
      // Only the upper view magnifies. The pupil can keep both the entire
      // setup and exact placement visible while jumping between instruments.
      nav.hidden=zoom===1;
      zoomBtn.setAttribute("aria-label",zoom===1?"図を拡大":"図全体を表示");
      zoomBtn.title=zoomBtn.getAttribute("aria-label");
      zoomBtn.setAttribute("aria-expanded",String(!nav.hidden));
      zoomLine.setAttribute("d","M15 15L21 21M7 10H13"+(zoom===1?"M10 7V13":""));
      crop.setAttribute("x",ox);crop.setAttribute("y",oy);
      mask.setAttribute("d","M0 0h480v240H0Z M"+ox+" "+oy+"h160v80h-160Z");
      handles();
    }
    function locate(e){
      const r=map.getBoundingClientRect();
      return [(e.clientX-r.left)*480/r.width,(e.clientY-r.top)*240/r.height];
    }
    map.onpointerdown=e=>{
      if(!e.isPrimary||e.button!==0||drag||mapping)return;
      e.preventDefault();map.setPointerCapture(e.pointerId);
      const [x,y]=locate(e),inside=x>=ox&&x<=ox+160&&y>=oy&&y<=oy+80;
      mapping={id:e.pointerId,x,y,ox,oy,inside};
      if(!inside)windowAt(x,y);
    };
    map.onpointermove=e=>{
      if(e.pointerId!==mapping?.id)return;
      const [x,y]=locate(e);
      if(mapping.inside)windowAt(mapping.ox+80+x-mapping.x,mapping.oy+40+y-mapping.y);
      else windowAt(x,y);
    };
    map.onpointerup=e=>{
      if(e.pointerId!==mapping?.id)return;
      map.onpointermove(e);
      mapping=null;
    };
    map.onpointercancel=map.onlostpointercapture=e=>{
      if(mapping?.id===e.pointerId){
        windowAt(mapping.ox+80,mapping.oy+40);mapping=null;
      }
    };
    const lens=el("div","inquiry-lens",frame);
    lens.hidden=true;lens.setAttribute("aria-hidden","true");
    const glass=node("svg",lens,{viewBox:"0 0 144 72"});
    node("use",glass,{href:"#inquiry-ink"});
    const reading=el("div","inquiry-note",sheet);
    const gripName=el("strong","",reading);
    const currentTag=el("span","inquiry-current-label",reading,"今回");
    currentTag.hidden=true;
    const now=el("p","",reading);
    now.id="inquiry-current";frame.setAttribute("aria-describedby",now.id);
    const fine=el("details","inquiry-fine",sheet);
    const fineHead=el("summary","",fine,"細かく調整");
    fineHead.dataset.action="inquiry-fine";
    const tools=el("div","inquiry-tools",sheet);
    const backButton=button(tools,"link","装置に戻る",back,"inquiry-back");
    const undo=button(tools,"link","一つ戻す",()=>{
      if(!history.length)return;
      move(history.pop(),true);
    },"inquiry-undo");
    const reset=button(tools,"link","図を初期化",()=>move(B.start(plan)),"inquiry-home");
    // Phase is a position in the illustration. It is not a physical
    // clock, and changing it never mutates the proposal or the notebook.
    const watch=el("div","inquiry-time",playback);
    watch.setAttribute("role","group");
    watch.setAttribute("aria-label","図をコマ送りで観察");
    const toggle=button(watch,"",null,()=>{
      if(raf)stop();else play(true);
    },"inquiry-play");
    const playIcon=node("svg",toggle,{viewBox:"0 0 24 24",width:20,height:20,"aria-hidden":true});
    const glyph=node("path",playIcon,{fill:"currentColor"});
    function named(b,text){b.title=text;b.setAttribute("aria-label",text);}
    function stepKey(label,key,delta){
      const b=button(watch,"",null,()=>seek(position+delta),"inquiry-step-"+key);
      named(b,label);
      const i=node("svg",b,{viewBox:"0 0 24 24",width:21,height:21,"aria-hidden":true});
      node("path",i,{d:"M5 5V19M18 5L9 12L18 19Z",stroke:"currentColor","stroke-width":1.9,
        "stroke-linecap":"round","stroke-linejoin":"round",fill:"none",
        transform:delta<0?"":"translate(24 0) scale(-1 1)"});
      return b;
    }
    const prevFrame=stepKey("1 コマ戻る","back",-0.05);
    function dial(parent,label,id,value){
      const bar=el("input","",parent);
      bar.type="range";bar.min=0;bar.max=100;bar.step=1;bar.value=value;
      bar.dataset.action=id;bar.setAttribute("aria-label",label);
      return bar;
    }
    const time=dial(watch,"図の再生位置","inquiry-time",100);
    time.oninput=()=>seek(time.valueAsNumber/100);
    const nextFrame=stepKey("1 コマ進む","next",0.05);
    const progress=el("span","",watch);
    progress.setAttribute("aria-hidden","true");
    let position=1,previousDraw=null,splitting=false,hasMotion=false,sliderPointer=null,dividerStart=50;
    function showAction(on){
      glyph.setAttribute("d",on?"M6 4H10V20H6ZM14 4H18V20H14Z":"M6 3L21 12L6 21Z");
      named(toggle,on?"一時停止":position>=1?"再生":"再生");
    }
    function report(t){
      const n=Math.round(t*100);
      if(progress.textContent!==n+"%"){
        progress.textContent=n+"%";time.value=n;
        time.setAttribute("aria-valuetext","図の再生位置"+" "+n+"%");
        time.style.setProperty("--played",n+"%");
      }
      prevFrame.setAttribute("aria-disabled",String(t<=0));
      nextFrame.setAttribute("aria-disabled",String(t>=1));
    }
    // The first drawing and the revised drawing share a viewBox. Clipping
    // one of them allows a comparison at a common zoom and phase.
    const maskLayer=el("div","inquiry-before",frame);
    maskLayer.hidden=true;
    maskLayer.setAttribute("aria-hidden","true");
    const oldSvg=node("svg",maskLayer,{viewBox:"0 0 480 240"});
    const oldInk=node("g",oldSvg,{});
    const oldDots=node("g",oldSvg,{});
    const split=el("div","inquiry-wipe",playback);
    split.hidden=true;
    const compare=button(tools,"link","重ねて比較",()=>{
      cancel();switchLayer(!splitting);
      if(splitting){
        divider.focus({preventScroll:true});
        frame.scrollIntoView({block:"nearest"});
        split.scrollIntoView({block:"nearest"});
      }
    },"inquiry-wipe");
    compare.hidden=true;
    const strip=el("div","inquiry-partition",split);
    el("span","",strip,"前回");
    const divider=dial(strip,"前の試行を表示する範囲","inquiry-divider",50);
    divider.oninput=()=>divide(divider.valueAsNumber);
    el("span","",strip,"今回");
    const leaveCompare=button(strip,"","×",()=>{
      switchLayer(false);compare.focus({preventScroll:true});
    },"inquiry-unwipe");
    named(leaveCompare,"比較を閉じる");
    const row=el("div","inquiry-prior-reading",split);
    el("span","",row,"前回");
    const oldReading=el("p","",row);
    const seam=el("div","inquiry-seam",frame);
    seam.setAttribute("aria-hidden","true");
    seam.hidden=true;
    function divide(value){
      const n=Math.round(clamp(value,0,100));
      frame.style.setProperty("--divide",n+"%");
      divider.value=n;
      divider.setAttribute("aria-valuetext","前回"+" "+n+"% · "+"今回"+" "+(100-n)+"%");
    }
    function showLayer(show){
      splitting=show;
      currentTag.hidden=!show;
      split.hidden=maskLayer.hidden=seam.hidden=!show;
      frame.classList.toggle("comparing",show);
      compare.setAttribute("aria-pressed",String(show));
      compare.textContent=show?"比較を閉じる":"重ねて比較";
      playback.hidden=watch.hidden&&!show;
      if(show){
        oldSvg.setAttribute("viewBox",svg.getAttribute("viewBox")||"0 0 480 240");
        divide(divider.valueAsNumber||0);
        oldDots.replaceChildren();
        for(const g of B.grips(plan,previousDraw))if(g.mark){
          node("circle",oldDots,{cx:g.x,cy:g.y,r:9,fill:"#0b1624",stroke:g.color,"stroke-width":3});
        }
        typeset(oldReading,plan.live(previousDraw));
      }else{
        sliderPointer=null;
        oldInk.replaceChildren();oldDots.replaceChildren();
      }
    }
    function switchLayer(show){
      if(!alive||(show&&!previousDraw))return;
      if(show){picked=null;hover=-1;}
      showLayer(show);
      refresh();
      if(show)announce("前回"+" · "+oldReading.textContent+" · "+"今回"+" · "+plan.live(s.answer));
    }
    function slideEdge(e){
      if(e.pointerId!==sliderPointer)return;
      const box=maskLayer.getBoundingClientRect();
      if(box.width>0)divide((e.clientX-box.left)*100/box.width);
    }
    maskLayer.onpointerdown=e=>{
      if(e.button!==0||sliderPointer!==null)return;
      e.preventDefault();
      dividerStart=divider.valueAsNumber;
      sliderPointer=e.pointerId;maskLayer.setPointerCapture(e.pointerId);
      slideEdge(e);
    };
    maskLayer.onpointermove=slideEdge;
    maskLayer.onpointerup=e=>{
      if(e.pointerId===sliderPointer){slideEdge(e);sliderPointer=null;}
    };
    function cancelSlide(e){
      if(sliderPointer===null||(e?.pointerId!=null&&e.pointerId!==sliderPointer))return;
      sliderPointer=null;
      divide(dividerStart);
    }
    maskLayer.onlostpointercapture=maskLayer.onpointercancel=cancelSlide;
    function inspectAttempt(a){
      const last=s.done?s.earlier:s.tried;
      const eligible=last&&!B.same(last,a)&&B.valid(plan,last);
      if(splitting&&(!eligible||!B.same(previousDraw,last)))showLayer(false);
      previousDraw=eligible?last:null;
      compare.hidden=!previousDraw;
    }
    const hintBtn=button(tools,"link","ヒントを見る",()=>{
      hint=!hint;setHint(hint);showHint();
      if(hint)announce(plan.hint);
    },"inquiry-hint");
    const clue=el("p","hint",sheet,plan.hint);
    typeset(clue,plan.hint);
    function showHint(){
      clue.hidden=!hint;
      hintBtn.setAttribute("aria-expanded",String(hint));
      hintBtn.textContent=hint?"ヒントを閉じる":"ヒントを見る";
    }
    showHint();
    // Keep a failed proposal available beside the next one. Only the
    // student's own positions are shown. No additional test is required.
    const prior=el("details","inquiry-history",sheet);
    const oldTitle=el("summary","",prior,"前の試行と比べる");
    oldTitle.dataset.action="inquiry-compare";
    const old=el("div","",prior);
    let previous=null,changes;
    function review(a){
      if(!drag)prior.hidden=!!s.done||!s.tried||B.same(s.tried,a);
      if(prior.hidden||!prior.open)return;
      if(previous!==s.tried){
        previous=s.tried;
        old.replaceChildren();
        const picture=node("svg",old,{viewBox:"0 0 480 240","aria-hidden":true});
        kit.art.paint(picture,()=>plan.draw(previous,1));
        for(const g of B.grips(plan,previous))if(g.mark){
          node("circle",picture,{cx:g.x,cy:g.y,r:9,fill:"#0b1624",stroke:g.color,"stroke-width":3});
        }
        const info=el("div","",old);
        el("strong","",info,"前回の試行");
        el("p","muted",info,plan.live(previous));
        el("p","",info,plan.judge(previous.slice()).note);
        changes=el("ul","",old);
        button(old,"chip","前の試行に戻す",()=>{
          if(prior.hidden)return;
          move(previous);
          fineHead.focus({preventScroll:true});
        },"inquiry-restore");
      }
      changes.replaceChildren();
      plan.axes.forEach(({name,label},i)=>{
        if(previous[i]===a[i])return;
        el("li","",changes,name+"  "+label(previous[i])+" → "+label(a[i]));
      });
    }
    prior.ontoggle=()=>{if(alive)review(s.answer);};
    const result=el("p","inquiry-result",sheet);
    result.id="inquiry-feedback";result.tabIndex=-1;
    const check=button(sheet,"primary inquiry-verify","この方法を確かめる",verify,"inquiry-check");
    const history=s.before?[s.before.slice()]:[];
    let grips=[],drag=null,raf=0,alive=true,hover=-1;
    const inputs=[];
    function move(a,undoing=false){
      cancel();picked=null;
      if(!alive||s.done||!B.valid(plan,a)||B.same(s.answer,a))return;
      if(!undoing){
        history.push(s.answer);
        if(history.length>60)history.shift();
      }
      if(history.length)s.before=history.at(-1);else delete s.before;
      s.answer=a.slice();
      refresh();commit();
      announce(plan.live(s.answer));
    }
    function adjust(i,n){
      const a=s.answer.slice();
      a[i]=clamp(n,0,plan.axes[i].last);move(a);
    }
    if(!s.done)plan.axes.forEach(({name,last},i)=>{
      const item=el("div","inquiry-axis",fine);
      const label=el("label","",item);
      const id="inquiry-axis-"+i;label.htmlFor=id;
      el("span","",label,name);
      const value=el("strong","",label);
      const minus=button(item,"chip","−",()=>adjust(i,s.answer[i]-1),id+"-less");
      minus.setAttribute("aria-label",name+" · "+"一目盛り下げる");
      const input=el("input","",item);
      input.type="range";input.min=0;input.max=last;input.step=1;
      input.id=id;input.dataset.action=id;input.setAttribute("aria-label",name);
      input.oninput=()=>adjust(i,input.valueAsNumber);
      const plus=button(item,"chip","＋",()=>adjust(i,s.answer[i]+1),id+"-more");
      plus.setAttribute("aria-label",name+" · "+"一目盛り上げる");
      inputs.push((a,active)=>{
        const text=String(plan.axes[i].label(a[i]));
        item.classList.toggle("moving",active?.indices.includes(i)===true);
        minus.setAttribute("aria-disabled",String(!a[i]));
        plus.setAttribute("aria-disabled",String(last===a[i]));
        value.textContent=text;input.value=a[i];input.setAttribute("aria-valuetext",text);
        const g=grips.find(g=>g.indices.includes(i));
        if(g)item.style.setProperty("--handle",g.color);
      });
    });
    for(const e of [fine,undo,reset,hintBtn,check])e.hidden=!!s.done;
    if(s.done)clue.hidden=true;
    function draw(a,t=position){
      position=clamp(t,0,1);
      kit.art.paint(ink,()=>plan.draw(a,position));
      if(splitting)kit.art.paint(oldInk,()=>plan.draw(previousDraw,position));
      report(position);
    }
    function checkMotion(a){
      // Some answers have no motion until a path is connected. Recheck on
      // commit, never while moving a handle and never on every video frame.
      const moving=(g,q)=>!!kit.art.differs&&[.23,.5,.83,0,1].some(t=>kit.art.differs(g,()=>plan.draw(q,t)));
      hasMotion=moving(ink,a)||(splitting&&moving(oldInk,previousDraw));
      watch.hidden=!hasMotion;
      playback.hidden=!hasMotion&&!splitting;
      if(!hasMotion&&position!==1)draw(a,1);
      showAction(false);
    }
    function stop(){
      if(raf)cancelAnimationFrame(raf);
      raf=0;showAction(false);
    }
    function seek(t){
      if(!alive||drag||!Number.isFinite(t)||!hasMotion)return;
      stop();draw(s.answer,Math.round(clamp(t,0,1)*100)/100);showAction(false);
    }
    function play(explicit=false){
      if(!alive||drag||!hasMotion||(!explicit&&reduce.matches))return;
      stop();
      const startFrom=explicit&&position<1?position:0;
      draw(s.answer,startFrom);
      showAction(true);
      let start;
      const run=ms=>{
        if(!alive)return;
        start??=ms;
        const t=Math.min(1,startFrom+(ms-start)/(explicit?3200:1600));
        draw(s.answer,t);
        if(t<1)raf=requestAnimationFrame(run);else stop();
      };
      raf=requestAnimationFrame(run);
    }
    // A transfer between fixed ports needs separate visual feedback. The
    // endpoints stay put and the path follows the carried object.
    let picked=null;
    function passage(source,target){
      return B.apply(plan,s.answer,source,target,[source.x,source.y]);
    }
    function ports(){
      const source=drag?.grip.targets?drag.grip:picked;
      if(!source)return;
      const at=drag?.tip;
      const layer=node("g",marks,{class:"inquiry-carry","pointer-events":"none"});
      const ring=(x,y,r,c,props={})=>node("circle",layer,{cx:x,cy:y,r,stroke:c,"stroke-width":2,fill:"none",...props});
      ring(source.x,source.y,20,source.color);
      for(const t of source.targets){
        const enabled=!B.same(passage(source,t),s.answer);
        const close=at&&distance(at,...t)<=39;
        ring(...t,close?26:22,enabled?"#effcff":"#8796ae",
          {"stroke-dasharray":close&&enabled?"none":"4 4",opacity:enabled?1:.55});
      }
      if(!at||distance(at,source.x,source.y)<6)return;
      const x=clamp(at[0],4,476),y=clamp(at[1],4,236);
      node("line",layer,{x1:source.x,y1:source.y,x2:x,y2:y,stroke:source.color,"stroke-width":3,"stroke-dasharray":"6 3"});
      ring(x,y,10,source.color,{fill:"#0b1624"});
      node("path",layer,{d:"M"+(x-5)+" "+y+"h10",stroke:source.color,"stroke-width":3});
    }
    function portLimit(text){
      refresh();gripName.hidden=false;gripName.textContent=text;
      announce(text);
    }
    function tapPort(g){
      const source=picked;
      picked=null;
      if(!source){
        if(g.targets.some(t=>!B.same(passage(g,t),s.answer))){
          picked=g;
          if(zoom!==1){zoom=1;windowAt(240,120);}
          refresh();
          announce(nameOf(plan,g)+" · "+"別の輪を選んでください");
        }else{
          portLimit("ここからはこれ以上移せません。");
        }
      }else if(g.index===source.index)refresh();
      else{
        const proposal=passage(source,[g.x,g.y]);
        if(B.same(proposal,s.answer)){
          portLimit("ここにはこれ以上移せません。");
        }else move(proposal);
      }
    }
    function handles(){
      marks.replaceChildren();
      if(s.done)return;
      for(const g of grips){
        const active=(drag?.grip.index??hover)===g.index||(!drag&&selected===groupKey(g));
        if(!g.mark&&!active)continue;
        const zone=node("g",marks,{transform:"translate("+g.x+" "+g.y+") scale("+(zoom===1?1:.56)+")"});
        if(active)node("circle",zone,{r:16,fill:"none",stroke:g.color,"stroke-width":1.7,"stroke-dasharray":"3 3"});
        if(!g.mark)continue;
        node("circle",zone,{r:9.3,fill:"#0b1624",stroke:"#0b1624","stroke-width":3});
        node("circle",zone,{r:8.9,fill:"none",stroke:g.color,"stroke-width":2.6});
        if(g.tap)node("path",zone,{d:"M -4 0 h 8 M 0 -4 v 8",stroke:g.color,"stroke-width":2.2});
        else node("circle",zone,{r:3.1,fill:g.color});
      }
      ports();
    }
    function refresh(a=s.answer){
      stop();
      if(!drag)inspectAttempt(a);
      draw(a);
      if(!drag)checkMotion(a);
      grips=B.grips(plan,a);handles();
      const active=drag?.grip||picked;
      gripName.hidden=!active;
      if(active)gripName.textContent=nameOf(plan,active)+(picked&&!drag?" · "+"別の輪を選んでください":"");
      const liveText=plan.live(a);
      if(now.textContent!==liveText)typeset(now,liveText);
      for(const update of inputs)update(a,active);
      undo.disabled=!history.length;
      reset.disabled=B.same(B.start(plan),s.answer);
      review(a);
      const failure=!s.done&&B.same(s.tried,a);
      result.hidden=!s.done&&!failure;
      if(result.hidden)check.removeAttribute("aria-describedby");
      else{
        result.textContent=plan.judge(a.slice()).note;
        result.classList.toggle("warning",failure);
        check.setAttribute("aria-describedby",result.id);
      }
    }
    function local(e){
      const rect=svg.getBoundingClientRect(),scale=rect.width*zoom/480;
      // An integer pointer represents a pixel cell. Use its centre for
      // absolute placement. Keep the sub-pixel data of a pen or touchscreen.
      const half=e.pointerType==="mouse"&&Number.isInteger(e.clientX)&&Number.isInteger(e.clientY)?.5:0;
      return {at:[ox+(e.clientX+half-rect.left)/scale,oy+(e.clientY+half-rect.top)/scale],scale};
    }
    function magnify(at){
      if(!drag||drag.grip.tap||drag.grip.targets||drag.pointer==="mouse"||zoom>1)return;
      const g=grips[drag.grip.index],x=g?.x??at[0],y=g?.y??at[1];
      lens.hidden=false;
      // Place the loupe against the opposite edge, clear of the fingertip.
      lens.classList.toggle("left",at[0]>240);
      glass.setAttribute("viewBox",[clamp(x-57,0,366),clamp(y-31,0,178),114,62].join(" "));
    }
    function pointerDown(e){
      if(drag||mapping||e.button!==0||!e.isPrimary||s.done)return;
      const {at,scale}=local(e),part=hit(grips,at,scale);
      if(!part){if(picked){picked=null;refresh();}return;}
      e.preventDefault();stop();
      const {grip,track}=part;
      svg.setPointerCapture(e.pointerId);
      if(selected&&selected!==groupKey(grip))selectPart("");
      focus=grip.index;
      const exact=distance(at,grip.x,grip.y)*scale<=.8;
      drag={id:e.pointerId,pointer:e.pointerType,grip,track,at,from:track||exact?[grip.x,grip.y]:at};
      hover=-1;svg.classList.add("turning");
      refresh(track?B.apply(plan,s.answer,grip,at):s.answer);
      magnify(at);
    }
    function pointerMove(e){
      const {at,scale}=local(e);
      if(!drag){
        if(e.pointerType!=="mouse")return;
        const g=hit(grips,at,scale)?.grip;
        if(hover===(g?.index??-1))return;
        hover=g?.index??-1;handles();
        svg.style.cursor=g?g.tap?"pointer":"grab":"default";
        svg.parentNode.title=g?nameOf(plan,g):"";
      }else if(e.pointerId===drag.id&&!drag.grip.tap){
        if(drag.grip.targets)drag.tip=[at[0]-drag.from[0]+drag.grip.x,at[1]-drag.from[1]+drag.grip.y];
        refresh(B.apply(plan,s.answer,drag.grip,at,drag.from));
        magnify(at);
      }
    }
    function end(){
      const id=drag.id;
      drag=null;hover=-1;lens.hidden=true;svg.classList.remove("turning");
      if(svg.hasPointerCapture(id))svg.releasePointerCapture(id);
    }
    function pointerUp(e){
      if(!drag||e.pointerId!==drag.id)return;
      const {at,scale}=local(e),{grip,from}=drag,travel=distance(at,...drag.at)*scale;
      const tap=travel<5;
      if(grip.targets&&tap){end();tapPort(grip);return;}
      picked=null;
      // A click on a neighbouring tick should be as useful as a drag.
      const a=grip.tap&&travel>16?s.answer:grip.type==="handle"&&travel<.5&&!grip.tap?s.answer:
        B.apply(plan,s.answer,grip,at,tap&&grip.points?[grip.x,grip.y]:from);
      end();
      if(B.same(a,s.answer))refresh();else move(a);
    }
    function cancel(e){
      if(!drag||e?.pointerId!=null&&drag.id!==e.pointerId)return;
      end();refresh();
    }
    function interrupted(){
      if(!document.hidden)return;
      cancelSlide();cancel();stop();draw(s.answer);
    }
    function motion(){
      stop();cancel();draw(s.answer);
    }
    function key(e){
      if(e.key!=="Escape"||e.target.closest?.(".inquiry-share"))return;
      if(sliderPointer!==null){e.preventDefault();cancelSlide();}
      else if(drag){e.preventDefault();cancel();}
      else if(splitting&&!stage){e.preventDefault();switchLayer(false);compare.focus({preventScroll:true});}
      else if(picked){e.preventDefault();picked=null;refresh();}
    }
    function leave(){
      if(drag)return;
      hover=-1;handles();
    }
    if(!s.done){
      svg.onpointerdown=pointerDown;svg.onpointermove=pointerMove;svg.onpointerup=pointerUp;
      svg.onpointercancel=svg.onlostpointercapture=cancel;
      svg.onpointerleave=leave;svg.classList.add("adjustable");
      window.addEventListener("blur",cancel);
    }
    window.addEventListener("blur",cancelSlide);
    window.addEventListener("keydown",key);
    document.addEventListener("visibilitychange",interrupted);
    reduce.addEventListener("change",motion);
    refresh();windowAt(240,120);if(replay)play();
    const dispose=()=>{
      collapse(false);stop();alive=false;
      if(drag)end();
      window.removeEventListener("blur",cancel);
      window.removeEventListener("blur",cancelSlide);
      window.removeEventListener("keydown",key);
      document.removeEventListener("visibilitychange",interrupted);
      reduce.removeEventListener("change",motion);
    };
    dispose.review=()=>{cancel();refresh();play();};
    dispose.expand=expand;
    dispose.collapse=collapse;
    return dispose;
  };
})(window.ProbeLab);
