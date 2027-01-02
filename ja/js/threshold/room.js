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
    dark:"電流計はゼロ", trace:"同じ位置で", arrival:"どちらが先？",
    stop:"阻止電圧", sensor:"センサーを動かす",
    receiver:"八つのパルス",message:"光で絵を送る",fit:"三色目の光",
    guided:"光子と金属",mystery:"未知の金属",twins:"二枚の金属板"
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
    close.setAttribute("aria-label","閉じる");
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
    ["meters","dark","二つのゼロ","どちらもゼロなら、管の中でも同じことが起きたのだろうか？","460 nm・1倍・0.80 V。最初の記録を見て、二つの班で別々の説明を考えよう。","ゼロになる理由を二通り書こう。"],
    ["draw","dark","位置を描く","最初の光で、電子はどこまで進むだろう？","2回目の照射の前に、両方の管に印を付けよう。電子が金属を離れなければ出発点を選ぼう。","A、B の管にそれぞれ予想の印を付けよう。出発点が 0%、反対側が 100%。"],
    ["zero","dark","逆電圧ゼロ","逆電圧だけをゼロにすると、どの説明が成り立つだろう？","青色光の波長と毎秒の光子数は一定。両方のメーターの値を予想してから、もう一度光を当てよう。","0 V の A、B の値を記録し、最初と違うところに丸を付けよう。"],
    ["passes","trace","折り返し","同じ電子が印を二度通るとき、何が変わるだろう？","最初の照射を再生。時間軸を動かして復路で黄色い線を通る時刻を見つけ、往路と復路の速度の矢印と運動エネルギーをそれぞれ比べよう。","往路と復路の速度の矢印を描き、運動エネルギーを記録しよう。"],
    ["rate","arrival","光子数5倍","毎秒の光子数が5倍になったら、表示はどう変わる？","460 nm、0.80 V のまま光子数を5倍にして測ろう。元の記録に切り替えて比べよう。","1倍と5倍の表示を比べよう。メーターの表示から電子の個数はわかるだろうか？"],
    ["uv","arrival","波長変更","波長だけを変えたら、二つの管は同じ反応をする？","1倍、0.80 V に戻す。460 nm と 260 nm を比べてから共通の時計を巻き戻し、到着の順を調べよう。","260 nm の最終表示を記録し、時計を戻して見つけた証拠を図にしよう。"]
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
      if(limited)tell(banner,"一時保存のみです。閉じる前に記録を保存してください。");
      if(blocked){
        tell(banner,"端末の記録が更新されたか、読み取れません。新しい操作は未保存です。必要な記録を先に保存してください。");
        const choice=row(banner);
        btn(choice,"端末の記録を読む",()=>location.reload());
        btn(choice,"今回の記録で上書き",()=>confirmReset(true));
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
    link(top,"‹ 光電効果",teaching?"#photoelectric?teach=1":"#photoelectric","th-parent");
    const tag=el("strong",top,"th-mark","Threshold");
    tag.lang="en";
    const tabs=row(top,"th-nav");
    btn(tabs,teaching?"授業の要点":"探究一覧",()=>menu(teaching),"","library");
    btn(tabs,teaching?"自習する":"演示用の表示",()=>teaching?go("dark",false):menu(true),"","switch");
    btn(tabs,teaching?"実演の記録":"実験記録",report,"","report");
    if(teaching)btn(tabs,question?"6問シート":"授業の6問",handout,"th-class-open","class-sheet");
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
    const flat=btn(views,"断面",()=>{choice3D.set(mode,false);set3D(false);},"","flat");
    const solid=btn(views,"立体",()=>{choice3D.set(mode,true);set3D(true);},"","solid");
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
      nav.setAttribute("aria-label","授業の6問");
      for(const q of questions)questionLink(nav,q,"th-step");
      const actions=row(side,"th-class-actions");
      btn(actions,"最初の条件に戻す",()=>moveQuestion(question),"th-quiet","class-restart");
      const next=questions[question.index+1];
      btn(actions,(next?"次の問い":"最初の問いへ")+" →",()=>moveQuestion(next||questions[0]),"","class-next");
    }
    const extra=el("div",root,"th-extra");
    const footer=el("div",root,"th-footer");
    const footerNav=row(footer);
    btn(footerNav,"この実験をやり直す",()=>confirmReset(false),"th-quiet","reset");
    link(footerNav,"光電管の作図課題 →","missions.html?view=3d#photoelectric/challenge/board","th-parent");
    const badge=el("span",footer,"",teaching?"授業用の操作は自習記録に影響しません":"進捗はこの端末にのみ保存されます");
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
          reply("この端末では立体表示を利用できません。断面図で操作できます。");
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
      const box=overlay("授業の6問・ワークシート");
      box.classList.add("th-report","th-class-sheet");
      const sheet=el("article",box,"th-class-body");
      const head=el("header",sheet);
      el("strong",head,"","Threshold");
      el("b",head,"","二つの光電管・ゼロから考える");
      el("span",head,"th-print-name","氏名"+" __________________");
      tell(sheet,"問いを選ぶと、実演用の条件から始まります。印刷すると記入用のシートになります。","th-class-help");
      tell(sheet,"予想してから測ろう。考えが変わった理由を、数値や図で示そう。","th-print-name");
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
          for(const leg of ["往路","復路"])el("div",field,"",leg+"    ______     K = ______ eV");
        }else field.classList.add("th-lines");
        if(q.id==="uv"||q.id==="rate")el("div",card,"th-blank th-writing");
      }
      const end=el("footer",sheet,"th-print-name");
      el("strong",end,"","最初の説明は成り立つだろうか？ 一番の決め手になった記録は？");
      el("div",end,"th-blank th-lines");
      const buttons=row(box,"th-report-tools");
      btn(buttons,"ワークシートを印刷",()=>window.print(),"th-main","class-print");
      btn(buttons,"閉じる",()=>box.close(),"","class-done");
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
      kicker.textContent=(teaching?"演示用の表示":"光電効果の実験")+"   /   "+String(order).padStart(2,"0")+"    "+names[mode];
      if(question)kicker.textContent="クラスへの問い"+"   /   0"+(question.index+1)+"   ·   "+question.label;
      const ctx={...helpers,P,O,s,bag,mode,teaching,ask,ui,root,show,drawing,stage,pane,stamp,below,prompt,controls,status,extra,
        run,commit,paint,apply,save,reply,title,go,onDraw,report,menu,events};
      if(primary.includes(mode))window.ThresholdDark(ctx);
      else window.ThresholdExtensions.render(ctx);
      if(active)Array.from(root.querySelectorAll("[data-th]")).find(e=>e.dataset.th===active)?.focus({preventScroll:true});
    }
    function menu(teacher) {
      const box=overlay(teacher?"どの場面から実演しますか？":"探究を選ぶ");
      tell(box,teacher?"各場面には実演用のデータがあります。自習ノートは投影されません。":"最初のゼロから手がかりを探そう。金属の鑑定や受信機の課題にも直接進めます。");
      if(teacher)btn(box,"授業の6問を開く",()=>{box.close();handout();},"th-class-open","class-menu");
      const groups=[
        ["二本の光電管",primary],
        ["光の信号",["receiver","message","fit"]],
        ["材料実験室",["guided","mystery","twins"]]
      ];
      for(const [group,list] of groups) {
        el("h3",box,"",group);
        const buttons=el("div",box,"th-catalog");
        for(const key of list) {
          const n=String(Object.keys(names).indexOf(key)+1).padStart(2,"0");
          const waiting=!teacher&&!playable(key);
          const b=btn(buttons,n+"   "+names[key],()=>{box.close();go(key,teacher);},"", "go-"+key);
          b.disabled=waiting;
          if(waiting)el("small",b,"",key==="trace"?"放出側を特定":primary.includes(key)?"二つの時刻を比較":"受信機を校正");
          if(mode===key&&teaching===teacher)b.setAttribute("aria-current","step");
        }
      }
      box.showModal();
    }
    function confirmReset(replace) {
      const key=family();
      const box=overlay(replace?"端末の記録を上書きしますか？":"この実験を最初からやり直しますか？");
      tell(box,replace?"この端末にある別の Threshold の記録を上書きします。":
        key==="dark"?"二本の光電管の測定と再生を消去します。他の探究とノートは残ります。":
        key==="receiver"?"受信機の校正、光の絵、三色目の測定をリセットします。":
        "今の探究だけを消去します。他の記録は残ります。");
      const actions=row(box);
      btn(actions,"キャンセル",()=>box.close());
      btn(actions,"OK",()=>{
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
      const box=overlay(teaching?"実演の記録":"実験記録");
      box.classList.add("th-report");
      const paper=el("article",box,"th-paper");
      el("b",paper,"th-paper-title","Threshold · 光電効果");
      if(teaching)tell(paper,"授業用の実演データ");
      const d=bag.dark;
      function line(label,text) {
        const p=el("p",paper);
        el("b",p,"",label+"  ");el("span",p,"",text);
      }
      const reading=b=>b?"信号あり":"0";
      el("h3",paper,"","電流計の測定");
      const table=el("table",paper,"th-table");
      const h=el("tr",el("thead",table));
      for(const k of ["λ","光子数率","逆電圧","A","B"])el("th",h,"",k);
      const body=el("tbody",table);
      for(const {setting:c,a,b} of d.shots){
        const tr=el("tr",body);
        for(const k of [c.nm+" nm",c.rate+"×",P.volts(c.ticks),reading(a),reading(b)])el("td",tr,"",k);
      }
      if(d.sketch){
        el("h3",paper,"","2 回目の照射前の予想");
        line("最初の光","460 nm · 0.80 V");
        for(const r of P.turnMap(d,...d.sketch,0)){
          const limit=r.upper===0?"出発点のまま":r.lower===null?"0% ≤ x ≤ "+r.upper+"%":r.lower+"% < x ≤ "+r.upper+"%";
          const conflict=r.conflict===null?"今のところ一致":"第 "+(r.conflict+1)+" 回の測定と不一致";
          line(r.name,(r.mark?r.mark+"%":"出発点のまま")+" · "+conflict+" · "+limit);
        }
      }
      if(d.source)line("電子を放出した管",d.source+" · 460 nm");
      if(d.recordedPair)line("比較した記録",P.volts(d.recordedPair.reference.setting.ticks)+" / "+P.volts(d.recordedPair.test.setting.ticks));
      if(d.evidence){
        el("h3",paper,"","モデルの観察");
        const e=d.evidence;
        line("同じ位置",P.positionText(e.position)+" · "+e.out+"% →   "+e.back+"% ←");
        line("運動エネルギーは等しく、速度の向きは逆",P.energyText(e.kinetic));
        for(const test of d.leadTests){
          line("信号線の入れ替え"+" · "+P.volts(test.ticks),
            "460 nm · 1× · "+"光電管 B"+" → "+"電流計 A"+" "+(test.a?"信号あり":"0")+" · "+
            "光電管 A"+" → "+"電流計 B"+" "+(test.b?"信号あり":"0"));
        }
        if(d.arrivalNote)line("紫外光の時間軸",d.arrivalNote.percent+"% · "+d.arrivalNote.first+" ✓   "+d.arrivalNote.other+" "+P.positionText(d.arrivalNote.distance));
        if(d.pinned)line("飛行の比較",P.volts(d.pinned.pair.low)+" / "+P.volts(d.pinned.pair.high)+" · "+P.positionText(d.pinned.time));
        if(d.sensorNote)line("プローブの位置",P.positionText(d.sensorNote.position,true)+" · "+d.sensorNote.rows.map(r=>P.volts(r.ticks)+" × "+r.times.length).join(" / "));
      }
      if(d.stage==="complete")line("阻止電圧の範囲",P.volts(d.low)+" < Vₛ ≤ "+P.volts(d.high));
      if(d.prediction!==null)line("光子数率を5倍にしたときの予想",d.prediction?"阻止電圧が高くなる":"阻止電圧は同じ");
      window.ThresholdExtensions.evidence(bag,helpers,paper,line);
      const reflection=el("label",paper,"th-note");
      el("b",reflection,"","どの記録で考えが変わった？");
      const area=el("textarea",reflection);
      area.rows=3;area.value=note;area.maxLength=1800;
      const printNote=el("span",reflection,"th-print-note",note);
      area.oninput=()=>{if(!activeRoute()||!box.open)return;note=area.value;printNote.textContent=note;save();};
      const buttons=row(box,"th-report-tools");
      btn(buttons,"記録をダウンロード",()=>{
        const lines=Array.from(paper.children).map(node=>{
          if(node===table)return Array.from(table.rows).map(tr=>Array.from(tr.cells).map(cell=>cell.textContent).join("\t")).join("\n");
          if(node===reflection)return node.firstChild.textContent+"\n"+note;
          return node.textContent;
        });
        const file=URL.createObjectURL(new Blob([lines.join("\n")+"\n"],{type:"text/plain;charset=utf-8"}));
        const a=link(null,"",file);a.download="Threshold.txt";a.click();setTimeout(()=>URL.revokeObjectURL(file),1200);
      },"","export");
      btn(buttons,"印刷・PDF に保存",()=>window.print(),"th-main","print");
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
