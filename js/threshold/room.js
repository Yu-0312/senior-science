/* Threshold runs inside the photoelectric-effect lesson. There is no
   service or answer key: restore() has to replay every saved observation. */
(function(){
  "use strict";
  // Keep a restricted-storage session alive when hash navigation remounts the lab.
  // Demo instances always start with an independent bag.
  let volatileDraft=null;
  const choice3D=new Map();
  function prefers3D(mode) {
    if(!window.WebGL2RenderingContext||window.PhysicsLabNo3D)return false;
    if(choice3D.has(mode))return choice3D.get(mode);
    if(!["dark","arrival","twins"].includes(mode))return false;
    try{
      if(localStorage.getItem("pl-view3d")==="2d"||localStorage.getItem("pl-view3d-slow"))return false;
    }catch{}
    return !navigator.connection?.saveData&&!/2g/.test(navigator.connection?.effectiveType||"")&&
      !(navigator.deviceMemory&&navigator.deviceMemory<3);
  }
  const storageKey="pl-threshold-v1";
  const names=window.PhysicsWorkspace?.opticsNodes||{
    dark:"零讀數", trace:"同一個位置", arrival:"哪顆先到",
    stop:"截止電壓", sensor:"移動感測器",
    receiver:"八個脈衝",message:"用光傳畫",fit:"第三種顏色",
    guided:"光子與金屬",mystery:"未知金屬",twins:"雙板鑑定"
  };
  const modes=["dark","receiver","message","fit","guided","mystery","twins"];
  const primary=["dark","trace","arrival","stop","sensor"];
  function read(raw) {
    if (typeof raw!=="string"||raw.length>2000000)return null;
    try {
      const {v,records,note}=JSON.parse(raw);
      if(v!==1||typeof note!=="string"||note.length>1800||!records||!Object.hasOwn(records,"dark"))return null;
      const bag=Object.create(null);
      for(const key of Object.keys(records)) {
        if(!modes.includes(key))return null;
        const resumed=window.ThresholdPhysics.restore(records[key]);
        if(!resumed||resumed.mode!==key)return null;
        bag[key]=resumed;
      }
      if((bag.fit||bag.message)&&!bag.receiver?.finished)return null;
      for(const child of [bag.fit,bag.message])if(child&&!window.ThresholdPhysics.matchesReceiver(child,bag.receiver))return null;
      return {bag,note};
    }catch{return null;}
  }

  function el(tag,parent,cls,text) {
    const e=document.createElement(tag);
    if(cls)e.className=cls;
    if(text!=null)e.textContent=String(text);
    parent?.append(e);return e;
  }
  function btn(parent,text,fn,cls="",id="") {
    const b=el("button",parent,"th-btn "+cls,text);
    b.type="button";
    if(id)b.dataset.th=id;
    b.addEventListener("click",fn);return b;
  }
  function link(parent,text,href,cls="") {
    const a=el("a",parent,cls,text);a.href=href;return a;
  }
  function row(parent,cls="") {return el("div",parent,"th-row "+cls);}
  function tell(parent,text,cls="") {return el("p",parent,"th-tip "+cls,text);}
  function pill(parent,label,active,fn,id) {
    const b=btn(parent,label,fn,"th-choice",id);
    b.setAttribute("aria-pressed",String(active));return b;
  }
  function stat(parent,label,value) {
    const item=el("div",parent,"th-stat");
    el("span",item,"",label);
    return el("strong",item,"",value);
  }
  function dial(parent,id,label,min,max,value,format,preview,commit,step=1) {
    const box=el("label",parent,"th-range"), caption=el("span",box);
    el("b",caption,"",label);const out=el("output",caption);
    const slider=el("input",box);
    Object.assign(slider,{type:"range",min,max,value,step});
    slider.setAttribute("aria-label",label);slider.dataset.th=id;
    function reflect() {
      const v=slider.valueAsNumber;
      out.textContent=format(v);slider.setAttribute("aria-valuetext",out.textContent);
      slider.style.setProperty("--percent",100*(v-min)/(max-min)+"%");
      return v;
    }
    slider.oninput=()=>preview(reflect());
    slider.onchange=()=>commit(reflect());
    reflect();return slider;
  }
  function overlay(label,onClose) {
    const box=el("dialog",document.body,"th-pop th-theme");
    const title=row(box,"th-split");
    const h=el("h2",title,"",label);h.id="th-dialog-title";
    box.setAttribute("aria-labelledby",h.id);
    const close=btn(title,"×",()=>box.close(),"th-close","close");
    close.setAttribute("aria-label","關閉");
    box.addEventListener("keydown",e=>e.stopPropagation());
    box.onclose=()=>{box.remove();onClose?.();};
    box.addEventListener("click",e=>{
      if(e.target!==box)return;
      const r=box.getBoundingClientRect();
      if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)box.close();
    });
    return box;
  }
  const helpers={el,btn,link,row,tell,pill,stat,dial,overlay};
  const path=(key,teach)=>"#photoelectric?threshold="+key+(teach?"&teach=1":"");
  // A teacher can start at any question. Keep the instrument presets
  // independent of the student's private notebook, even on a shared Mac.
  const questions=[
    ["meters","dark","兩個零","兩支電表都讀零，管內發生的事一定相同嗎？","460 nm · 1× · 0.80 V。先看第一筆讀數，請兩組同學各想一種解釋。","寫出兩種可能使電表讀零的情況。"],
    ["draw","dark","畫位置","第一束光照下去，電子最遠能到哪裡？","第二次閃光前，先在兩管各標一點。認為沒有電子離開金屬，就選原板。","在 A、B 標出你的猜想。原板為 0%，另一端為 100%。"],
    ["zero","dark","關電壓","只關掉反向電壓，哪一種解釋還說得通？","保持藍光和光子率。先預測兩支電表的讀數，再閃光一次。","記錄 0 V 時 A、B 的讀值，圈出和第一筆不同之處。"],
    ["passes","trace","找回程","同一顆電子兩度經過記號，哪些量變了？","回放第一束光。沿時間軸找到回程經過黃線的時刻，比較速度箭頭與動能。","畫去程與回程的速度箭頭，分別記下動能。"],
    ["rate","arrival","加亮","每秒打進五倍的光子，電表會怎麼變？","保持 460 nm 和 0.80 V。用五倍藍光測一次，再切回原來的記錄比較。","比較 1× 與 5× 的讀值。電表能告訴你電子有幾顆嗎？"],
    ["uv","arrival","換波長","只改變波長，兩支管的反應會一樣嗎？","回到 1×、0.80 V。比較 460 nm 和 260 nm，再倒轉共用時鐘，看看抵達的順序。","記錄 260 nm 的最終讀數，再畫出時鐘倒轉時看到的證據。"]
  ].map(([id,mode,label,title,act,write],index)=>({id,mode,label,title,act,write,index}));
  const classroom=q=>path(q.mode,true)+"&ask="+q.id;
  // The six-question activity keeps two marks in memory. Browser Back and
  // Forward can revisit them. Leaving this activity clears the class drawing.
  let classDrawing=null;
  function questionAt(params){
    if(params.get("teach")!=="1")return null;
    return questions.find(q=>q.mode===params.get("threshold")&&q.id===params.get("ask"));
  }
  function open(root,params,{loadRig}) {
    const P=window.ThresholdPhysics, O=window.ThresholdOptics;
    const teaching=params.get("teach")==="1";
    const selected=params.get("threshold");
    const question=questionAt(params);
    const ask=question?.id;
    if(!question)classDrawing=null;
    // A WebKit fragment update can become visible to the host before the
    // hashchange handler has detached the previous experiment.
    const activeRoute=()=>{
      const [id,query]=location.hash.split("?");
      const q=new URLSearchParams(query||"");
      return !closed&&id==="#photoelectric"&&q.has("threshold")&&(q.get("teach")==="1")===teaching;
    };
    let mode=Object.hasOwn(names,selected)?selected:"dark";
    let saved=null,blocked=false,limited=false,closed=false,chosen3D=false,rig=null;
    let themeObserver=null,serial=0,dispose=null;
    const ui={};
    const events=new AbortController();
    if(!teaching)try{saved=localStorage.getItem(storageKey);}catch{limited=true;}
    const draft=!teaching&&volatileDraft;
    const previous=draft||(saved?read(saved):null);
    if(draft){
      blocked=draft.blocked||saved!==draft.saved;
      limited=draft.limited||limited;
      saved=draft.saved;
      volatileDraft=null;
    }
    if(saved&&!previous)blocked=true;
    const bag=previous?.bag||Object.create(null);
    let note=previous?.note||"";
    if(!bag.dark)bag.dark=P.create("dark",teaching?{emitter:"A"}:{});

    function playable(key) {
      if(teaching)return true;
      if(key==="trace")return bag.dark.opened;
      if(key==="arrival"||key==="stop"||key==="sensor")return !!bag.dark.evidence;
      if(key==="message"||key==="fit")return !!bag.receiver?.finished;
      return true;
    }
    function family(){return primary.includes(mode)?"dark":mode;}
    function save(force=false) {
      if(teaching||!activeRoute()||blocked&&!force)return;
      try {
        if(!force&&localStorage.getItem(storageKey)!==saved){blocked=true;notice();return;}
        const records=Object.fromEntries(Object.entries(bag).map(([key,state])=>[key,P.save(state)]));
        const data=JSON.stringify({v:1,note,records});
        if(data.length>2000000)throw Error("Full");
        localStorage.setItem(storageKey,data);saved=data;
        blocked=false;limited=false;volatileDraft=null;
      }catch{limited=true;}
      notice();
    }
    function notice(){
      banner.hidden=!(blocked||limited);
      if(banner.hidden)return;
      banner.replaceChildren();
      if(limited)tell(banner,"目前只能暫存。離開前請下載證據。");
      if(blocked){
        tell(banner,"裝置上的紀錄已變更或無法讀取。你的新操作還沒寫入，請先保留需要的證據。");
        const choice=row(banner);
        btn(choice,"讀取裝置紀錄",()=>location.reload());
        btn(choice,"用本次的紀錄取代",()=>confirmReset(true));
      }
    }
    function apply(key,action,...args) {
      const v=P.step(bag[key],action,...args);
      if(!v||v===bag[key])return false;
      bag[key]=v;return true;
    }
    function prepare(key) {
      const m=primary.includes(key)?"dark":key;
      if(m==="dark"&&key==="stop"&&bag.dark.turnStep==="found")apply("dark","extendStudy");
      if(!bag[m]) {
        let options={};
        if(m==="receiver"&&bag.dark.prediction!==null)options={dark:bag.dark};
        if(m==="fit"||m==="message")options={receiver:bag.receiver};
        bag[m]=P.create(m,options);
      }
      if(!bag[m])return "receiver";
      return key;
    }
    if(teaching){
      window.ThresholdExtensions.lesson(P,bag,mode,ask);
      if(ask==="uv")ui.lamp="blue";
      if((ask==="draw"||ask==="zero")&&classDrawing)apply("dark","sketchTurns",...classDrawing);
    }
    if(!playable(mode))mode=mode==="message"||mode==="fit"?"receiver":"dark";
    mode=prepare(mode);
    if(!teaching&&mode==="dark"&&bag.dark.opened) {
      if(!bag.dark.evidence) mode="trace";
      else if(bag.dark.exploring)mode="stop";
      else if(bag.dark.checkedBoth&&!bag.dark.arrivalNote)mode="arrival";
      else mode="trace";
    }

    chosen3D=prefers3D(mode);
    root.replaceChildren();root.className="th-theme";root.dataset.teaching=String(teaching);
    const top=el("div",root,"th-top");
    link(top,"‹ 光電效應",teaching?"#photoelectric?teach=1":"#photoelectric","th-parent");
    const tag=el("strong",top,"th-mark","Threshold");
    tag.lang="en";
    const tabs=row(top,"th-nav");
    btn(tabs,teaching?"教師節點":"所有探究",()=>menu(teaching),"","library");
    btn(tabs,teaching?"學生自學":"教師演示",()=>teaching?go("dark",false):menu(true),"","switch");
    btn(tabs,teaching?"示範證據":"我的證據",report,"","report");
    if(teaching)btn(tabs,question?"六問學習單":"課堂六問",handout,"th-class-open","class-sheet");
    const banner=el("aside",root,"th-notice");
    banner.setAttribute("role","status");notice();
    const intro=el("div",root,"th-intro");
    const kicker=el("div",intro,"th-kicker");
    const heading=el("h1",intro);heading.tabIndex=-1;
    const board=el("div",root,"th-grid");
    const stage=el("section",board,"th-stage");
    const stageHead=row(stage,"th-split th-stage-head");
    const stamp=el("b",stageHead,"th-stamp");
    const views=row(stageHead,"th-views");
    const flat=btn(views,"剖面",()=>{choice3D.set(mode,false);set3D(false);},"","flat");
    const solid=btn(views,"立體",()=>{choice3D.set(mode,true);set3D(true);},"","solid");
    const display=el("div",stage,"th-display");
    const pane=el("div",display,"th-pane");
    const space=el("div",display,"th-space");
    space.hidden=true;
    const below=el("div",stage,"th-below");
    const side=el("section",board,"th-side");
    const prompt=el("div",side,"th-prompt");
    const controls=el("div",side,"th-controls");
    const status=el("div",side,"th-status");
    status.setAttribute("role","status");
    status.setAttribute("aria-live","polite");
    if(question){
      const nav=el("nav",intro,"th-steps");
      nav.setAttribute("aria-label","課堂六問");
      for(const q of questions)questionLink(nav,q,"th-step");
      const actions=row(side,"th-class-actions");
      btn(actions,"顯示這題的起始條件",()=>moveQuestion(question),"th-quiet","class-restart");
      const next=questions[question.index+1];
      btn(actions,(next?"下一問":"回到第一問")+" →",()=>moveQuestion(next||questions[0]),"","class-next");
    }
    const extra=el("div",root,"th-extra");
    const footer=el("div",root,"th-footer");
    const footerNav=row(footer);
    btn(footerNav,"重做這組實驗",()=>confirmReset(false),"th-quiet","reset");
    link(footerNav,"光電管圖解挑戰 →","missions.html?view=3d#photoelectric/challenge/board","th-parent");
    const badge=el("span",footer,"",teaching?"教師演示不更動學生紀錄":"進度只保留在這台裝置");
    let frame=null,callbacks={},requesting=false;

    function set3D(on) {
      if(!frame)return;
      chosen3D=on;
      if(!on){
        ++serial;requesting=false;solid.disabled=false;
        rig?.destroy();rig=null;space.replaceChildren();space.hidden=true;pane.hidden=false;
        O.paint(pane,frame);
      }else if(!rig&&!requesting){
        const token=++serial;
        requesting=true;solid.disabled=true;
        loadRig().then(lib=>{
          if(token!==serial||closed||!chosen3D)return;
          pane.hidden=true;space.hidden=false;
          rig=lib?.mount(space,{
            onSelect:callbacks.select?(name=>callbacks.select?.(name)):undefined,
            onProbe:callbacks.probe?(v=>callbacks.probe?.(v)):undefined,
            onVoltage:callbacks.voltage?(v=>callbacks.voltage?.(v)):undefined,
            onUnavailable:()=>{if(!closed)set3D(false);}
          });
          if(!rig)throw Error("WebGL unavailable");
          rig.update(frame,callbacks);
        }).catch(()=>{
          if(token!==serial||closed)return;
          set3D(false);
          reply("這台裝置無法使用立體顯示，剖面圖仍可操作。");
        }).finally(()=>{if(token===serial){solid.disabled=false;requesting=false;}});
      }
      solid.setAttribute("aria-pressed",String(chosen3D));flat.setAttribute("aria-pressed",String(!chosen3D));
    }
    function show(next,options={}) {
      frame=next;callbacks=options;views.hidden=false;
      if(next.tubes?.length)stamp.dataset.reading=next.tubes.some(t=>typeof t.signal==="boolean")?"measured":"pending";
      else delete stamp.dataset.reading;
      if(chosen3D&&rig)rig.update(frame,callbacks);
      else if(chosen3D){O.paint(pane,frame);set3D(true);}
      else{flat.setAttribute("aria-pressed","true");solid.setAttribute("aria-pressed","false");O.paint(pane,frame);}
    }
    function drawing(remember=false) {
      const prefer3D=chosen3D;
      if(frame)set3D(false);
      if(remember)chosen3D=prefer3D;
      frame=null;views.hidden=true;pane.replaceChildren();return pane;
    }
    function moveQuestion(q) {
      if(!q)return;
      const url=classroom(q);
      if(location.hash!==url){location.hash=url;return;}
      // Reselecting a question restores the starting demonstration.
      for(const k in ui)delete ui[k];
      bag.dark=P.create("dark",{emitter:"A"});
      window.ThresholdExtensions.lesson(P,bag,mode,ask);
      if(ask==="uv")ui.lamp="blue";
      if(ask==="draw")classDrawing=null;
      if(ask==="zero"&&classDrawing)apply("dark","sketchTurns",...classDrawing);
      paint();
      heading.focus();
    }
    function questionLink(parent,q,cls) {
      const a=link(parent,"",classroom(q),cls);
      el("span",a,"th-q-no",String(q.index+1).padStart(2,"0"));
      el("b",a,"",q.label);
      if(q===question)a.setAttribute("aria-current","step");
      a.addEventListener("click",e=>{
        if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||e.button)return;
        e.preventDefault();
        a.closest("dialog")?.close();
        moveQuestion(q);
      });
      return a;
    }
    function handout(){
      const box=overlay("課堂六問 · 學習單");
      box.classList.add("th-report","th-class-sheet");
      const sheet=el("article",box,"th-class-body");
      const head=el("header",sheet);
      el("strong",head,"","Threshold");
      el("b",head,"","雙光電管 · 從兩個零開始");
      el("span",head,"th-print-name","姓名"+" __________________");
      tell(sheet,"選一題就能開始投影。每題有獨立的示範條件，列印可取得空白學習單。","th-class-help");
      tell(sheet,"先猜，再量。用讀數或圖指出你改變想法的原因。","th-print-name");
      for(const q of questions){
        const card=el("section",sheet,"th-class-card");
        const jump=questionLink(card,q,"th-card-link");
        const text=el("div",jump,"th-class-caption");
        el("strong",text,"",q.title);
        el("span",text,"",q.write);
        const field=el("div",card,"th-blank th-"+q.id);
        if(q.id==="draw"){
          for(const ch of ["A","B"]){
            const tube=el("div",field,"th-empty-track");
            el("b",tube,"",ch);
            el("span",tube,"","0%");
            el("i",tube);
            el("span",tube,"","100%");
          }
        }else if(q.id==="zero"||q.id==="rate"||q.id==="uv"){
          for(const label of q.id==="zero"?["0.80 V","0 V"]:q.id==="rate"?["1×","5×"]:["460 nm","260 nm"]){
            el("div",field,"",label+"     A ______    B ______");
          }
        }else if(q.id==="passes"){
          for(const leg of ["去程","回程"])el("div",field,"",leg+"    ______     K = ______ eV");
        }else field.classList.add("th-lines");
        if(q.id==="uv"||q.id==="rate")el("div",card,"th-blank th-writing");
      }
      const end=el("footer",sheet,"th-print-name");
      el("strong",end,"","最初的解釋還站得住腳嗎？哪一筆證據最有說服力？");
      el("div",end,"th-blank th-lines");
      const buttons=row(box,"th-report-tools");
      btn(buttons,"列印空白學習單",()=>window.print(),"th-main","class-print");
      btn(buttons,"關閉",()=>box.close(),"","class-done");
      box.showModal();
    }
    function go(next,teacher=teaching) {
      if(teacher&&question&&((ask==="zero"&&next==="trace")||(ask==="passes"&&next==="arrival"))){
        moveQuestion(questions[question.index+1]);return;
      }
      const hash=path(next,teacher);
      if(location.hash!==hash){location.hash=hash;return;}
      if(teaching){
        for(const key of Object.keys(bag))delete bag[key];
        bag.dark=P.create("dark",{emitter:"A"});
        window.ThresholdExtensions.lesson(P,bag,next);
      }
      mode=prepare(next);paint();
    }
    function reply(text,cls="") {status.textContent=text;status.className="th-status "+cls;}
    function commit(action,...args) {
      const changed=apply(family(),action,...args);
      if(changed&&ask==="draw"&&action==="sketchTurns"&&activeRoute())classDrawing=bag.dark.sketch.slice();
      if(changed)save();
      return changed;
    }
    function run(action,...args){if(commit(action,...args))paint();}
    function title(text,tag,tip){
      heading.textContent=question?.title||text;stamp.textContent=tag;
      if(question)tip=question.act;
      if(tip)tell(prompt,tip,"th-instruction");
    }
    function onDraw(fn){dispose=fn;}
    function paint() {
      const active=root.contains(document.activeElement)?document.activeElement.dataset.th:null;
      dispose?.();dispose=null;
      for(const slot of [below,prompt,controls,extra])slot.replaceChildren();
      reply("");
      stage.className="th-stage";delete stamp.dataset.reading;
      board.className="th-grid";
      pane.onpointerdown=pane.onpointermove=pane.onpointerup=pane.onpointercancel=null;
      pane.style.touchAction="";pane.style.cursor="";
      views.hidden=true;
      const s=bag[family()];
      const order=Object.keys(names).indexOf(mode)+1;
      kicker.textContent=(teaching?"教師演示":"光電實驗")+"   /   "+String(order).padStart(2,"0")+"    "+names[mode];
      if(question)kicker.textContent="課堂提問"+"   /   0"+(question.index+1)+"   ·   "+question.label;
      const ctx={...helpers,P,O,s,bag,mode,teaching,ask,ui,root,show,drawing,stage,pane,stamp,below,prompt,controls,status,extra,
        run,commit,paint,apply,save,reply,title,go,onDraw,report,menu,events};
      if(primary.includes(mode))window.ThresholdDark(ctx);
      else window.ThresholdExtensions.render(ctx);
      if(active)Array.from(root.querySelectorAll("[data-th]")).find(e=>e.dataset.th===active)?.focus({preventScroll:true});
    }
    function menu(teacher) {
      const box=overlay(teacher?"從哪裡開始講解？":"選擇探究");
      tell(box,teacher?"每個節點都備好示範資料。學生的筆記不會出現在投影上。":"從第一筆零讀數找線索。也可以單獨鑑定金屬，或挑戰接收器。");
      if(teacher)btn(box,"開啟課堂六問",()=>{box.close();handout();},"th-class-open","class-menu");
      const groups=[
        ["雙光電管",primary],
        ["光訊號",["receiver","message","fit"]],
        ["材料實驗室",["guided","mystery","twins"]]
      ];
      for(const [group,list] of groups) {
        el("h3",box,"",group);
        const buttons=el("div",box,"th-catalog");
        for(const key of list) {
          const n=String(Object.keys(names).indexOf(key)+1).padStart(2,"0");
          const waiting=!teacher&&!playable(key);
          const b=btn(buttons,n+"   "+names[key],()=>{box.close();go(key,teacher);},"", "go-"+key);
          b.disabled=waiting;
          if(waiting)el("small",b,"",key==="trace"?"先辨識出射管":primary.includes(key)?"先比較兩個時刻":"先校準接收器");
          if(mode===key&&teaching===teacher)b.setAttribute("aria-current","step");
        }
      }
      box.showModal();
    }
    function confirmReset(replace) {
      const key=family();
      const box=overlay(replace?"取代裝置上的紀錄？":"重新開始這組實驗？");
      tell(box,replace?"這會取代本機另一份 Threshold 紀錄。":
        key==="dark"?"這會清除雙光電管的量測與回放。其他探究和筆記會保留。":
        key==="receiver"?"接收器的校準、光畫和第三色測量會一起重設。":
        "只清除目前的探究，其他紀錄會保留。");
      const actions=row(box);
      btn(actions,"取消",()=>box.close());
      btn(actions,"確定",()=>{
        box.close();
        if(replace){save(true);return;}
        if(teaching){
          for(const k in ui)delete ui[k];
          note="";if(question)moveQuestion(question);else go(mode,true);return;
        }
        if(key==="receiver"){delete bag.message;delete bag.fit;}
        delete bag[key];
        if(key==="dark"){
          mode="dark";
          if(location.hash!==path(mode,teaching))try{history.replaceState(history.state,"",path(mode,teaching));}catch{}
        }
        prepare(mode);for(const k in ui)delete ui[k];save();paint();
      },"th-main","reset-ok");
      box.showModal();
    }
    function report() {
      if(!activeRoute())return;
      const box=overlay(teaching?"示範證據":"我的證據");
      box.classList.add("th-report");
      const paper=el("article",box,"th-paper");
      el("b",paper,"th-paper-title","Threshold · 光電效應");
      if(teaching)tell(paper,"教師示範資料");
      const d=bag.dark;
      function line(label,text) {
        const p=el("p",paper);
        el("b",p,"",label+"  ");el("span",p,"",text);
      }
      const reading=b=>b?"有訊號":"0";
      el("h3",paper,"","電表實測");
      const table=el("table",paper,"th-table");
      const h=el("tr",el("thead",table));
      for(const k of ["λ","光子率","反向電壓","A","B"])el("th",h,"",k);
      const body=el("tbody",table);
      for(const {setting:c,a,b} of d.shots){
        const tr=el("tr",body);
        for(const k of [c.nm+" nm",c.rate+"×",P.volts(c.ticks),reading(a),reading(b)])el("td",tr,"",k);
      }
      if(d.sketch){
        el("h3",paper,"","第二次閃光前的預測");
        line("第一束光","460 nm · 0.80 V");
        for(const r of P.turnMap(d,...d.sketch,0)){
          const limit=r.upper===0?"停在原板":r.lower===null?"0% ≤ x ≤ "+r.upper+"%":r.lower+"% < x ≤ "+r.upper+"%";
          const conflict=r.conflict===null?"目前相符":"第 "+(r.conflict+1)+" 筆排除這個位置";
          line(r.name,(r.mark?r.mark+"%":"停在原板")+" · "+conflict+" · "+limit);
        }
      }
      if(d.source)line("釋放電子的管",d.source+" · 460 nm");
      if(d.recordedPair)line("已配對",P.volts(d.recordedPair.reference.setting.ticks)+" / "+P.volts(d.recordedPair.test.setting.ticks));
      if(d.evidence){
        el("h3",paper,"","模型觀察");
        const e=d.evidence;
        line("同一位置",P.positionText(e.position)+" · "+e.out+"% →   "+e.back+"% ←");
        line("動能相同，速度方向相反",P.energyText(e.kinetic));
        for(const test of d.leadTests){
          line("交換訊號線"+" · "+P.volts(test.ticks),
            "460 nm · 1× · "+"B 光管"+" → "+"電表 A"+" "+(test.a?"有訊號":"0")+" · "+
            "A 光管"+" → "+"電表 B"+" "+(test.b?"有訊號":"0"));
        }
        if(d.arrivalNote)line("紫外光時間軸",d.arrivalNote.percent+"% · "+d.arrivalNote.first+" ✓   "+d.arrivalNote.other+" "+P.positionText(d.arrivalNote.distance));
        if(d.pinned)line("飛行對照",P.volts(d.pinned.pair.low)+" / "+P.volts(d.pinned.pair.high)+" · "+P.positionText(d.pinned.time));
        if(d.sensorNote)line("探頭位置",P.positionText(d.sensorNote.position,true)+" · "+d.sensorNote.rows.map(r=>P.volts(r.ticks)+" × "+r.times.length).join(" / "));
      }
      if(d.stage==="complete")line("截止電壓範圍",P.volts(d.low)+" < Vₛ ≤ "+P.volts(d.high));
      if(d.prediction!==null)line("五倍光子率的預測",d.prediction?"截止電壓變大":"截止電壓不變");
      window.ThresholdExtensions.evidence(bag,helpers,paper,line);
      const reflection=el("label",paper,"th-note");
      el("b",reflection,"","哪一筆證據讓我改變想法？");
      const area=el("textarea",reflection);
      area.rows=3;area.value=note;area.maxLength=1800;
      const printNote=el("span",reflection,"th-print-note",note);
      area.oninput=()=>{if(!activeRoute()||!box.open)return;note=area.value;printNote.textContent=note;save();};
      const buttons=row(box,"th-report-tools");
      btn(buttons,"下載文字紀錄",()=>{
        const lines=Array.from(paper.children).map(node=>{
          if(node===table)return Array.from(table.rows).map(tr=>Array.from(tr.cells).map(cell=>cell.textContent).join("\t")).join("\n");
          if(node===reflection)return node.firstChild.textContent+"\n"+note;
          return node.textContent;
        });
        const file=URL.createObjectURL(new Blob([lines.join("\n")+"\n"],{type:"text/plain;charset=utf-8"}));
        const a=link(null,"",file);a.download="Threshold.txt";a.click();setTimeout(()=>URL.revokeObjectURL(file),1200);
      },"","export");
      btn(buttons,"列印或存成 PDF",()=>window.print(),"th-main","print");
      box.showModal();
    }
    const react=e=>{
      if(teaching||e.key&&e.key!==storageKey)return;
      try{if(localStorage.getItem(storageKey)!==saved){blocked=true;notice();}}catch{limited=true;notice();}
    };
    window.addEventListener("storage",react,{signal:events.signal});
    root.addEventListener("keydown",e=>{
      if(e.key==="Escape"&&!document.querySelector("dialog[open]")) {
        e.preventDefault();location.hash=teaching?"#photoelectric?teach=1":"#photoelectric";
      }
    },{signal:events.signal});
    themeObserver=new MutationObserver(()=>{
      if(rig&&frame)rig.update(frame,callbacks);
    });
    themeObserver.observe(document.documentElement,{attributes:true,attributeFilter:["data-theme"]});
    paint();
    heading.focus({preventScroll:true});
    return ()=>{
      if(!teaching&&(limited||blocked))volatileDraft={bag,note,saved,limited,blocked};
      if(question){
        const [target,params]=location.hash.split("?");
        if(target!=="#photoelectric"||!questionAt(new URLSearchParams(params||"")))classDrawing=null;
      }
      closed=true;serial++;events.abort();themeObserver?.disconnect();
      rig?.destroy();dispose?.();
      for(const d of document.querySelectorAll("dialog.th-pop")){
        d.close();d.remove();
      }
      root.replaceChildren();delete root.dataset.teaching;
    };
  }
  window.ThresholdLab=Object.freeze({open,validBackup:raw=>!!read(raw)});
})();
