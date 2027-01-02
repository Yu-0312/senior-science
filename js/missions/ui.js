(function (kit) {
  "use strict";
  const { cases, catalog, two, variants, count, key, read, format, fresh, record, grade, restore } = kit;
  const root = document.getElementById("workspace"), live = document.getElementById("live");
  const lang = document.getElementById("language"), ja = document.documentElement.lang === "ja";
  const tone = document.getElementById("tone"), html = document.documentElement;
  function theme(){
    const day=html.dataset.theme==="light";
    tone.textContent=day?"☾":"☀";
    tone.title=day?"切換為深色主題":"切換為淺色主題";
    tone.setAttribute("aria-label",tone.title);
    document.querySelector('meta[name="theme-color"]').content=day?"#f4f8fa":"#0c1826";
  }
  tone.onclick=()=>{
    html.dataset.theme=html.dataset.theme==="light"?"dark":"light";
    try{localStorage.setItem("pl-theme",JSON.stringify(html.dataset.theme));}catch{}
    theme();
  };
  theme();
  const labels = {
    B: "未知量鑑定", D: "雙條件設計", R: "讀數復原",
    E: "尋找極值", T: "臨界點", S: "換條件預測", P: "證據配對"
  };
  const tips = {
    B: "至少量兩次，再選出唯一符合所有讀數的候選。",
    D: "試兩組以上，選取同時符合條件的紀錄送驗。",
    R: "試兩組以上，再送出符合指定讀數的設定。",
    E: "測出極值和兩邊相鄰的讀數，點選極值送驗。",
    T: "選取門檻兩側相鄰的兩筆實測。",
    P: "從實測紀錄中點選符合任務的兩筆。",
    S: "先量兩組，找出規律，再用它預測新情境。"
  };
  const errors = {
    empty: "還沒有讀數，先選一個設定量測。",
    few: "多量一組不同設定，才能做對照。",
    guess: "從候選項目選一個推論。",
    ambiguous: "還有其他候選也說得通，換一個能分辨它們的條件。",
    excluded: "這個推論與實測不符。",
    pair: "從量測紀錄選出兩筆。",
    side: "這兩筆在門檻的同一側。換一筆結果不同的。",
    between: "中間還有未排除的刻度。試試更窄的區間。",
    other: "這一對還不符合任務，對照兩筆數值與條件。",
    unseen: "目前設定尚未量測。",
    edge: "端點缺少一側的證據。",
    adjacent: "還需要這個刻度左右兩側的相鄰讀數。",
    slope: "還有更合適的極值，沿著讀數變化繼續找。",
    constraints: "尚未同時滿足條件。保留一個設定，再改另一個。",
    low: "讀數偏低。", high: "讀數偏高。"
  };
  const lesson = new Map(catalog.map((row, i) => [row[0], { title:row[1], unit:row[2], topic:row[3], no:i+1 }]));
  function el(tag, cls, parent, text) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    if (parent) parent.append(n);
    return n;
  }
  function link(parent, cls, label, url) {
    const n = el("a", cls, parent, label);
    n.href = url;
    return n;
  }
  function button(parent, cls, label, fn, name) {
    const b = el("button", cls, parent, label);
    b.type = "button";
    if (name) b.dataset.action = name;
    b.addEventListener("click",fn);
    return b;
  }
  const pressed = (b,on) => b.setAttribute("aria-pressed",String(on));
  const pad = n => String(n).padStart(3,"0");
  const {storeKey}=kit;
  let volatile = false;
  const memory = new Map();
  function saved(m,free) {
    const k = storeKey(m,free);
    let value = memory.get(k);
    try { if (!volatile) value = JSON.parse(localStorage.getItem(k)); } catch { volatile = true; }
    return value;
  }
  function load(m,free) {
    const value=saved(m,free);
    const s = restore(m,value);
    B.restoreThoughts(m,s,value);
    if (free) s.done = false;
    return s;
  }
  function raw(k) {
    try { return volatile ? null : localStorage.getItem(k); }
    catch { volatile=true;return null; }
  }
  const B=kit.inquiry,C=kit.consequence;
  function priorBoard(m){
    const name=B.key(m),json=raw(name);
    if(!json)return volatile?memory.get(name):null;
    try{return JSON.parse(json);}catch{return null;}
  }
  function challenge(id){
    const m=cases.get(id);
    if(!m||!B.index.has(id))return "challenge";
    if(priorBoard(m)?.rows?.length)return "challenge/board";
    return load(m,false).rows.length?"challenge":"challenge/board";
  }
  const storageWarning = "本次紀錄只保留在這個分頁，關閉或重整前請複製。";
  let find = "", type = "", unit = "", paused = false, flat = false;
  let partFind = "",partUnit = "";
  let resume=null;
  let cleanup,unwrittenView;
  // Some browsers throttle History writes during rapid view changes.
  // The selected projection and all controls must stay usable in that case.
  function rememberView(value){
    unwrittenView=value;
    if(location.protocol==="file:")return;
    const url=new URL(location.href);
    if(value)url.searchParams.set("view",value);
    else url.searchParams.delete("view");
    try{
      if(url.href!==location.href)history.replaceState(history.state,"",url.href);
      unwrittenView=undefined;
    }catch{ /* Keep this tab's pending choice without changing its address. */ }
  }
  function illustration(parent,id,highlight=false) {
    const img=el("img","catalog-art",parent);
    img.alt="";img.width=640;img.height=320;
    img.decoding="async";img.loading=highlight?"eager":"lazy";
    if(highlight)img.fetchPriority="high";
    img.onerror=()=>{
      img.remove();
      if(!parent.isConnected)return;
      parent.classList.remove("render");
      const svg=document.createElementNS("http://www.w3.org/2000/svg","svg");
      svg.setAttribute("viewBox","0 0 480 240");
      svg.setAttribute("aria-hidden","true");
      const draw=()=>{
        const spec=kit.studio.labs.get(id);
        if(!spec||!parent.isConnected)return;
        kit.studio.frame(spec,spec.initial,svg);
        parent.append(svg);
      };
      if(kit.studio.labs.has(id))draw();
      else Promise.resolve(prepare(cases.get(id),"studio")).then(draw,()=>{});
    };
    img.src=window.PhysicsLabSite.artwork(id);
  }
  function modelLink(box,id,title,cls="open-model"){
    const a=link(box,cls,title,"?view=3d#"+id+"/studio");
    a.addEventListener("click",e=>{
      if(e.metaKey||e.shiftKey||e.ctrlKey||e.altKey||e.button)return;
      if(location.protocol==="file:")return;
      e.preventDefault();
      try{history.pushState(null,"",a.href);}catch{location.assign(a.href);return;}
      route();
    });
    return a;
  }
  // Keep the current view and language. A teacher can move from a
  // demonstration into a worked example without opening a pupil's record.
  function fieldOffer(box,id,teacher){
    const next=link(box,"field-onward",null,"#"+id+(teacher?"/teach-field/1/start":"/transfer"));
    const copy=el("span","",next);
    el("small","",copy,teacher?"教師節點":"情境應用");
    const label=el("strong","",copy,"把剛才的發現用在新情境");
    el("span","",next,"→").setAttribute("aria-hidden","true");
    const show=()=>{
      const item=window.PhysicsFieldIndex?.get(id);
      if(!item)return;
      label.textContent=item.title;
      if(!item.solid)return;
      const photo=el("img","",null);
      photo.alt="";photo.width=112;photo.height=56;photo.decoding="async";
      photo.src=window.PhysicsLabSite.artwork(id,"",true);
      photo.onerror=()=>photo.remove();
      next.prepend(photo);
    };
    if(window.PhysicsFieldIndex)show();
    else kit.spatial?.load("js/missions/field-index.js").then(show,()=>{});
    return next;
  }
  // Only course identifiers enter these links. A scan opens the learner's
  // independent investigation. A teacher may copy a fixed classroom scene.
  function shareInquiry(name,id,step,host,action,via,application=false){
    const to=new URL("missions.html",window.PhysicsLabSite.siteUrl);
    to.hash=id+(application?"/challenge":"/challenge/board")+via;
    const lesson=new URL(to);
    lesson.hash=id+(application?"/teach/apply/":"/teach/board/")+step+via;
    const panel=el("dialog","studio-share inquiry-share",host);
    const title=el("h2","",panel,name);
    title.id="inquiry-share-title";title.tabIndex=-1;
    panel.setAttribute("aria-labelledby",title.id);
    el("p","muted",panel,"掃碼進入學生版。教師的讀數、圖面和解答都不會帶過去。");
    if(window.PhysicsLabQR)el("div","studio-code",panel).innerHTML=window.PhysicsLabQR.svg(to.href);
    function offer(url,label,text,code){
      const row=el("div","inquiry-copy",panel);
      const input=el("input","",row);
      input.readOnly=true;input.value=url.href;input.setAttribute("aria-label",label);
      input.onfocus=()=>input.select();
      const copy=button(row,"chip",text,async()=>{
        try{await navigator.clipboard.writeText(url.href);copy.textContent="已複製";}
        catch{input.focus();input.select();copy.textContent="請複製上方連結";}
      },code);
      return input;
    }
    offer(to,application?"學生量測連結":"學生解圖連結","複製連結","inquiry-student-link");
    const where=application?window.PhysicsApplicationIndex?.get(id)?.[step]||name:["第一筆","對照","解圖"][step-1];
    el("h3","",panel,"備課連結"+" · "+where);
    el("p","muted",panel,"開啟此節點的範例，自訂的操作留在目前畫面。");
    offer(lesson,"備課連結","複製本節點","inquiry-node-link");
    button(panel,"primary","關閉",()=>panel.close(),"close-inquiry-share");
    panel.onclose=()=>{
      panel.remove();
      if(action.isConnected)action.focus({preventScroll:true});
    };
    panel.showModal();
    panel.scrollTop=0;
    title.focus({preventScroll:true});
  }
  function modes(heading,origin,mode,inquiry=false,trail="") {
    const routes=el("div","modes",heading);
    const compact={studio:"實作",try:"探索",challenge:"挑戰",transfer:"情境",teach:"演示",demo:"節點"};
    for(const [key,t] of [["studio","動手實作"],["try","自由探索"],["challenge","任務挑戰"],["transfer","情境應用"],["teach","課堂演示"],["demo","示範節點"]]){
      const teacher=mode==="teach"||mode==="demo"||mode==="teach-field";
      const part=key==="transfer"&&teacher?"teach-field/1/start":
        key==="challenge"&&mode!=="challenge"?challenge(origin.slice(1)):
        inquiry&&key===mode?key+"/board":key;
      const follow=trail&&["try","challenge","teach"].includes(key);
      const a=link(routes,"",null,origin+(key==="try"&&!follow?"":"/"+part)+(follow?trail:""));
      el("span","wide-mode",a,t);
      el("span","short-mode",a,compact[key]);
      a.title=t;
      if(mode===key||mode==="teach-field"&&key==="transfer")a.setAttribute("aria-current","page");
    }
  }
  function switcher(shelf,current){
    const tabs=el("div","modes switcher",shelf);
    for(const [key,label,short] of [["list","動手實作","實作"],["measurements","量測任務","量測"],
      ["field","情境應用","情境"],["parts","器材圖鑑","器材"]]){
      const a=link(tabs,"",null,"#"+key);
      el("span","full-tab",a,label);
      el("span","brief-tab",a,short);
      a.title=label;
      if(key===current)a.setAttribute("aria-current","page");
    }
  }
  // Recency only determines which shortcut to show. The transcript and
  // the measured rows are rechecked separately to establish actual progress.
  const recentKey="probe-recents-v1", filtersByLab={studio:"",data:""};
  let recentMemory=[];
  function recent() {
    try {
      const a=JSON.parse(localStorage.getItem(recentKey));
      if(!Array.isArray(a))return [];
      return a.slice(0,24).filter(p=>Array.isArray(p)&&cases.has(p[0])&&
        ["studio","model","try","challenge","challenge/board"].includes(p[1]));
    }catch{return recentMemory;}
  }
  function remember(id,mode) {
    const group=x=>x==="studio"||x==="model";
    const entries=recent().filter(([k,v])=>k!==id||group(v)!==group(mode));
    recentMemory=[[id,mode],...entries.slice(0,23)];
    try{localStorage.setItem(recentKey,JSON.stringify(recentMemory));}catch{}
  }
  function inventory(studio,applied=false) {
    const active=new Map(), solved=new Set(), trail=recent().filter(([,step])=>studio===(step==="studio"||step==="model"));
    const modes=new Map(trail);
    const rows=new Map();
    for(const [id,m] of cases){
      if(applied){
        if(!C?.has(m))continue;
        const run=load(m,false),f=load(m,true).rows.length,n=run.rows.length;
        rows.set(id,{free:f,run:n,step:"challenge"});
        // Old meters and the independent drawing share a lesson id, not
        // the application rubric. Show exactly where a student left off.
        if(run.certified&&run.done)solved.add(id);
        else if(n)active.set(id,{step:"challenge",label:run.certified?
          "讀數應用"+" · 2 / 2":run.done?"已完成舊版讀數驗證":"量測"+" · 1 / 2"});
      }else if(studio){
        const spec=kit.studio.labs.get(id);
        if(!spec)continue;
        const raw=kit.studio.raw(id);
        if(!raw)continue;
        const {steps,proof}=kit.studio.load(spec,raw);
        if(proof)solved.add(id);
        else if(steps.length>1){
          const stage=steps.at(-1).state.prior.length;
          active.set(id,{step:modes.get(id)==="model"?"model":"studio",
            label:(stage+1)+" / "+spec.stages.length+"   "+spec.chapters[stage],
            stage,total:spec.stages.length});
        }
      }else{
        const run=load(m,false), free=load(m,true);
        const rawBoard=priorBoard(m);
        const draft=rawBoard&&B.jobs.has(id)?B.restore(m,rawBoard):null;
        if(run.done||draft?.done)solved.add(id);
        const prefer=draft?.done||(!run.done&&draft?.rows.length&&(modes.get(id)!=="challenge"||!run.rows.length));
        const n=prefer?draft.rows.length:run.rows.length, f=free.rows.length;
        const step=prefer?"challenge/board":n?"challenge":challenge(id);
        if(n||f){
          rows.set(id,{free:f,run:n,step});
          const inTry=f&&(!n||modes.get(id)==="try");
          if(!solved.has(id))active.set(id,{step:inTry?"try":step,
            label:(inTry?"自由探索":prefer?"圖解挑戰":"任務挑戰")+"  ·  "+(inTry?f:n)+" "+"組讀數"});
        }
      }
    }
    const latest=trail.find(([id])=>active.has(id))?.[0]??active.keys().next().value;
    return {active,solved,latest,rows};
  }
  function destination(id,step) {
    if(step==="model")return "?view=3d#"+id+"/studio";
    return "#"+id+(step==="try"?"":"/"+step);
  }
  // A one-variable prediction. These readings never enter the student's
  // transcript. The lab opens at its original measured starting point.
  function lightCover(head){
    const feature=el("div","featured light-cover",head);
    const photo=el("div","featured-image light-photo",feature);
    const view=modelLink(photo,"photoelectric",null,"light-apparatus");
    view.setAttribute("aria-label","轉動光電管");
    illustration(view,"photoelectric",true);
    const half=el("img","half-art",view);
    half.alt="";half.width=640;half.height=320;
    half.onload=()=>photo.classList.add("ready");
    half.src=(ja?"../":"")+"icons/photoelectric-09.webp?v="+window.PhysicsLabSite.build;
    const tubes=["A","B","C"].map(id=>{
      const tube=el("span","tube-"+id,photo,id);
      tube.setAttribute("aria-hidden","true");
      return el("span","",tube);
    });
    const cap=el("div","featured-copy",feature);
    const live=el("div","light-report",cap);
    live.setAttribute("role","status");live.setAttribute("aria-atomic","true");
    const values=el("span","light-values",live),full=el("span","sr",live),title=el("strong","",live);
    values.setAttribute("aria-hidden","true");
    const keys=el("div","light-keys",cap);
    const more=button(keys,"","光量 ×5",()=>test("flux"),"more-light");
    const less=button(keys,"","反向電壓 ÷2",()=>test("half"),"half-bias");
    modelLink(cap,"photoelectric","做實驗 →","launch").setAttribute("aria-label","做實驗 →"+" "+lesson.get("photoelectric").title);
    function test(x){
      if(x===feature.dataset.test)x="initial";
      feature.dataset.test=x;
      const reduced=x==="half",bright=x==="flux",v=reduced?9:18;
      pressed(more,bright);pressed(less,reduced);
      const readings=tubes.map((meter,i)=>{
        const n=Math.round(kit.studio.photocurrent(i,v,bright?5:1));
        meter.textContent=n+" nA";
        return "ABC"[i]+" "+n;
      });
      full.textContent=(v/10).toFixed(1)+" V · "+readings.join(" nA · ")+" nA";
      values.textContent=(v/10).toFixed(1)+" V · "+(reduced?readings[2]:"0")+" nA";
      const question=reduced?"只有 C 有電流。A、B 呢？":bright?"三表仍指零。試試電壓？":"三表指零。怎麼讓指針動？";
      title.replaceChildren();
      for(const phrase of question.split(/(?<=。)/))el("span","",title,phrase);
    }
    test("initial");
  }
  const fold=text=>text.normalize("NFKC").trim().toLowerCase();
  // A list needs the names of a lab, not its instrument. The full
  // definition takes over as soon as its module has been downloaded.
  const outline=id=>kit.studio.labs.get(id)||kit.studio.outline?.get(id);
  // Find the piece of evidence behind a match instead of leaving a student
  // wondering why an unrelated looking card appeared. Terms need not be in
  // the same order or field. A part description can supply a missing term.
  function evidence(id,item,m,studio,terms,application){
    if(!terms.length)return {};
    const spec=outline(id);
    const title=[pad(item.no),item.title,studio?spec?.title:application?.[0]||m.title,studio?spec?.method:application&&C.jobs.get(id)?.brief||m.goal];
    const hidden=terms.filter(t=>!fold(title.join(" ")).includes(t));
    if(!hidden.length)return {};
    const names=kit.studio.partCaptions?.get(id)||[];
    const notes=kit.studio.notes?.get(id)||[];
    const fields=[
      ...names.map((name,i)=>({text:name,part:i})),
      ...[...(application||[]),id,item.unit,item.topic,spec?.question,...(spec?.chapters||[]),spec?.method,
          m.x,...m.y,m.title,m.story,m.goal,...(B.index.get(id)||[]),spec?.title,spec?.goal,spec?.volume?"3D 立體器材":"",
          ...(spec?.stages||[]).map(p=>p.goal)].filter(Boolean).map(text=>({text:String(text)})),
      ...notes.map((text,i)=>({text,part:i}))
    ];
    const remaining=new Set(hidden);
    const hits=[];
    for(const field of fields){
      const value=fold(field.text);
      const found=[...remaining].filter(t=>value.includes(t));
      if(!found.length)continue;
      found.forEach(t=>remaining.delete(t));hits.push(field);
      if(!remaining.size)break;
    }
    if(remaining.size)return null;
    return {clue:hits.map(h=>h.text).join(" · "),part:hits.find(h=>h.part!=null)?.part};
  }
  function library(studio,guide=false,classroom=false,applied=false) {
    const applications=window.PhysicsApplicationIndex;
    const total=applied?applications?.size||0:cases.size;
    document.title = guide?"器材圖鑑"+" · "+"立體專題館":"物理實驗室｜立體專題館";
    if(classroom)document.title="教師解圖"+" · "+"立體專題館";
    if(applied)document.title="讀數應用"+" · "+(classroom?"教師節點":"量測任務");
    const {active,solved,latest,rows:measurements}=guide||classroom?
      {active:new Map(),solved:new Set(),rows:new Map()}:inventory(studio,applied);
    const kind=(guide?"parts":classroom?"teach":studio?"studio":"data")+(applied?"-apply":"");
    const todo=()=>filtersByLab[kind]||"";
    const head = el("section","intro",root);
    const left = el("div","",head);
    el("p","kicker",left,guide?"PHYSICS  /  3D ATLAS":"PHYSICS  /  FIELD LAB");
    el("h1","",left,applied?"讀數應用":guide?"器材圖鑑":classroom?"教師解圖":"立體專題館");
    el("p","muted",left,applied?
      (classroom?"挑一組條件，直接用已驗證的讀數示範。操作只留在投影畫面。":
      "先用一台器材找出規律，再帶著你的數據，解決另一台器材的問題。"):guide?"選一個部位，轉動模型看看它在哪裡。":studio?"挑一件器材，用自己的方法找證據。":classroom?"從第一筆量測、兩組對照或解圖開始。投影示範不會改動學生紀錄。":"先試出規律，再用自己的量測紀錄過關。");
    const right = el("div","tally",left);
    if(classroom){
      el("strong","",right,(applied?total:B.index.size)+" × 3");
      el("span","",right,"每題三個課堂節點");
    }else if(!guide){
      el("strong","",right,solved.size+" / "+total);
      const totalLabel=applied?"已完成的讀數應用":studio?"本機完成的實作":"本機完成的量測挑戰";
      el("span","",right,totalLabel);
      const bar=el("progress","",right);bar.max=total;bar.value=solved.size;
      bar.setAttribute("aria-label",totalLabel);
    }
    if(guide){
      const feature=link(head,"featured",null,"#pendulum/parts/3");
      illustration(el("div","featured-image",feature),"pendulum",true);
      const caption=el("div","featured-copy",feature);
      el("span","kicker",caption,"03  /  "+lesson.get("pendulum").title);
      el("strong","",caption,"光電閘怎麼計時？");
      el("span","launch",caption,"近看光電閘 →");
    }else if(applied&&(classroom||!latest)&&applications?.has("photoelectric")){
      const id="photoelectric",title=applications.get(id);
      const feature=link(head,"featured",null,"#"+id+(classroom?"/teach/apply/2":"/challenge"));
      const panel=el("div","inquiry-preview featured-image",feature);
      panel.dataset.inquiry=id;panel.dataset.round="1";
      illustration(panel,id,true);
      const caption=el("div","featured-copy",feature);
      el("span","kicker",caption,"K⊥  /  "+lesson.get(id).title);
      el("strong","",caption,title[0]);
      el("span","launch",caption,(classroom?title[2]:"量測")+" →");
    }else if(classroom){
      const feature=link(head,"featured",null,"#freefall/teach/board/3");
      illustration(el("div","featured-image",feature),"freefall",true);
      const caption=el("div","featured-copy",feature);
      el("span","kicker",caption,"T²  /  "+lesson.get("freefall").title);
      el("strong","",caption,B.index.get("freefall")[0]);
      el("span","launch",caption,"校準落體碼表 →");
    }else if(latest){
      const item=active.get(latest),info=lesson.get(latest);
      const feature=item.step==="model"?modelLink(head,latest,null,"featured returning"):
        link(head,"featured returning",null,destination(latest,item.step));
      const picture=el("div","featured-image",feature);
      illustration(picture,latest,true);
      const caption=el("div","featured-copy",feature);
      el("span","kicker",caption,"RESUME  /  "+pad(info.no));
      el("strong","",caption,applied?applications.get(latest)[0]:info.title);
      el("span","last-stage",caption,item.label);
      el("span","launch",caption,"接著做 →");
    }else if(studio){
      lightCover(head);
    }else{
      const feature=link(head,"featured",null,"#pendulum");
      const picture=el("div","featured-image",feature);
      illustration(picture,"pendulum",true);
      const caption=el("div","featured-copy",feature);
      el("span","kicker",caption,"T  /  "+pad(lesson.get("pendulum").no));
      el("strong","",caption,"長擺兩次，短擺剛好三次？");
      el("span","launch",caption,"量一個週期 →");
    }
    const shelf=el("div","shelf",root);
    switcher(shelf,guide?"parts":studio?"list":"measurements");
    if (volatile&&!guide) el("p","warning",root,storageWarning);
    const tools = el("div","filters",shelf);
    const search = el("input","",tools);
    search.type = "search"; search.value = guide?partFind:find;
    search.placeholder = guide?"搜尋實驗、部位或用途":"搜尋實驗、器材、提問或物理量";
    search.setAttribute("aria-label",search.placeholder);
    function select(label, pairs, val, on) {
      const select = el("select","",tools);
      select.setAttribute("aria-label",label);
      for (const [v,t] of [["",label],...pairs]) el("option","",select,t).value = v;
      select.value = val;
      select.onchange = () => { on(select.value); results(); };
    }
    const units = [...new Set(catalog.map(a=>a[2]))];
    select("全部單元",units.map(t=>[t,t]),guide?partUnit:unit,t=>{if(guide)partUnit=t;else unit=t;});
    if(!studio&&!guide&&!classroom&&!applied)select("讀數驗證類型",Object.entries(labels),type,t=>type=t);
    if(!guide&&!classroom)select("全部進度",[["started","進行中"+" · "+active.size],
      ["solved","已完成"+" · "+solved.size],["todo","未完成"+" · "+(total-solved.size)]],
      todo(),v=>filtersByLab[kind]=v);
    const resultLine=el("div","row match-row",root);
    if(!studio&&applications?.size){
      const paths=el("div","inquiry-routes application-tabs",resultLine);
      const to=classroom?"#measurements/teach":"#measurements";
      const all=link(paths,"",classroom?"圖解挑戰":"全部量測",to);
      const extra=link(paths,"","讀數應用"+" · "+applications.size,to+"/apply");
      (applied?extra:all).setAttribute("aria-current","page");
    }
    const count = el("p","muted results",resultLine); count.setAttribute("role","status");
    const art=studio&&!guide?button(resultLine,"link preview-style","平面預覽",()=>{
      flat=!flat;
      // The flat drawings come from the instruments themselves.
      const wait=flat?prepare(null,"studio"):null;
      if(!wait){results();return;}
      art.setAttribute("aria-busy","true");
      wait.catch(()=>{flat=false;}).then(()=>{
        art.removeAttribute("aria-busy");
        if(lists.isConnected)results();
      });
    }):null;
    if(!guide){
      if(classroom)tools.classList.add("atlas-tools");
      const role=link(resultLine,"inquiry-role",classroom?"回學生量測":applied?"教師節點":"教師解圖",
        (classroom?"#measurements":"#measurements/teach")+(applied?"/apply":""));
      role.setAttribute("aria-label",role.textContent+" · "+(classroom?"量測任務":"每題三個課堂節點"));
    }
    const lists = el("div","topics",root);
    lists.classList.toggle("inquiry-catalog",classroom||applied);
    lists.addEventListener("click",e=>{
      const dest=e.target.closest("a");
      if(dest)resume={href:dest.getAttribute("href"),pin:!!dest.closest(".atlas-pins"),y:window.scrollY,kind};
    },true);
    if(guide){
      tools.classList.add("atlas-tools");
      lists.classList.add("atlas");
      count.textContent="載入器材說明…";
      kit.spatial.load("js/missions/part-notes.js").then(()=>{
        if(!lists.isConnected)return;
        const total=[...kit.studio.notes.values()].reduce((n,v)=>n+v.length,0);
        el("strong","",right,cases.size+" "+"組器材"+"   ·   "+total+" "+"個部位");
        results();
        restorePosition(kind);
      }).catch(()=>{
        if(!lists.isConnected)return;
        count.textContent="部位說明尚未下載。";
        button(resultLine,"chip","再試一次",route);
      });
    }
    let waiting=false;
    function preloadNotes(){
      if(guide||kit.studio.notes||waiting)return;
      waiting=true;
      kit.spatial.load("js/missions/part-notes.js").then(()=>{
        waiting=false;
        // Avoid replacing a focused result while a user is acting on it.
        if(!lists.isConnected||!find.trim()||root.querySelector("dialog[open]")||lists.contains(document.activeElement))return;
        results();
      }).catch(()=>{
        waiting=false;
        if(!lists.isConnected||!find.trim())return;
        count.textContent+=" · "+"部位說明尚未下載。";
      });
    }
    function results() {
      if(guide){
        if(!kit.studio.notes)return;
        kit.studio.partsList({lists,units,catalog,unit:partUnit,term:partFind,lesson,el,link,button,illustration,
          count,clear(){partFind=partUnit="";route();}});
        return;
      }
      if(art)art.textContent=flat?"切換立體預覽":"切換平面預覽";
      cleanup?.();lists.replaceChildren();
      const terms=fold(find).split(/\s+/).filter(Boolean);
      const clues=new Map();
      const rows = catalog.filter(([id])=>{
        const m=cases.get(id), item=lesson.get(id);
        const spec=studio?outline(id):null;
        const visible=todo()==="started"?active.has(id):todo()==="solved"?solved.has(id):todo()==="todo"?!solved.has(id):true;
        if(applied&&!applications?.has(id))return false;
        if(!m||studio&&!spec||unit&&item.unit!==unit||!studio&&!classroom&&!applied&&type&&m.kind!==type||!visible||classroom&&!B.index.has(id))return false;
        const match=evidence(id,item,m,studio,terms,applied?applications.get(id):null);
        if(match)clues.set(id,match);
        return !!match;
      });
      count.textContent = "找到"+"  ·  "+rows.length+(studio?" 項實作":" 項量測");
      if (!rows.length) {
        button(lists,"primary","清除篩選",()=>{find=type=unit=filtersByLab[kind]="";route();});
        return;
      }
      for (const topic of units) {
        const group=rows.filter(a=>a[2]===topic);
        if (!group.length) continue;
        const section=el("section","unit",lists);
        const h=el("h2","",section);
        el("span","unit-no",h,String(units.indexOf(topic)+1).padStart(2,"0"));
        el("span","",h,topic);
        el("span","unit-size",h,group.length);
        const grid=el("div","deck",section);
        for (const [id] of group) {
          const m=cases.get(id), info=lesson.get(id);
          const spec=studio?outline(id):null;
          const card=el("div","specimen",grid);
          const current=active.get(id),stats=measurements.get(id),complete=solved.has(id);
          const task=applied?(classroom?"teach/apply/1":"challenge"):studio?"studio":classroom?"teach/board/3":stats?.step||challenge(id);
          const feature=applied?[applications.get(id)[0],C.jobs.get(id)?.brief||m.goal]:classroom||task==="challenge/board"?B.index.get(id):null;
          const target=applied||studio||classroom||complete?task:current?.step||"try";
          card.classList.toggle("recorded",!!current);
          card.classList.toggle("finished",complete);
          const a=link(card,"ticket",null,destination(id,target));
          a.dataset.kind=m.kind;
          const tag=el("div","row",a);
          el("span","tag",tag,studio||feature?info.title:labels[m.kind]);
          el("span","serial",tag,complete?"✓ "+pad(info.no):pad(info.no));
          if(studio){
            const scene=el("div","preview",a);
            if(spec.volume&&!flat){
              scene.classList.add("render");
              illustration(scene,id);
            }else scene.dataset.preview=id;
          }else if(classroom||applied){
            const preview=el("div","inquiry-preview",a);
            if(applied)preview.dataset.round="0";
            preview.dataset.inquiry=id;
            illustration(preview,id);
          }else{
            // A drawing and dial labels can be shown before measurement.
            // Never draw the undisclosed challenge sample or a solution.
            const scene=el("div","measure-art",a);
            illustration(el("div","meter-mini",scene),id);
            const channels=el("div","meter-channels",scene);
            el("span","",channels,m.x);
            el("strong","",channels,"↓  "+m.y[0]);
          }
          el("h3","",a,studio?spec.title:feature?.[0]||m.title);
          if(!studio&&!feature)el("p","muted",a,info.title);
          el("p","question",a,studio?spec.method||spec.stages?.[0].goal||spec.goal:feature?.[1]||m.goal);
          const {clue,part}=clues.get(id);
          if(clue){
            const more=el("p","match-note",a);
            if(part!=null&&!clue.includes(kit.studio.partCaptions.get(id)[part]))el("b","",more,kit.studio.partCaptions.get(id)[part]+" · ");
            el("span","",more,clue);
          }
          if(current||complete){
            const status=el("div","card-status",a);
            if(current&&studio){
              const trail=el("div","card-progress",status);
              trail.setAttribute("aria-hidden","true");
              for(let i=0;i<current.total;i++)el("i",i<current.stage?"past":i===current.stage?"current":"",trail);
            }
            if(complete)el("span","",status,"✓ "+"已完成");
            else el("span","",status,"接著做"+" · "+current.label);
          }
          if(studio){
            const links=el("div","card-links",card);
            if(spec.volume){
              const model=modelLink(links,id,"立體操作");
              model.setAttribute("aria-label",model.textContent+" · "+info.title);
            }
            links.classList.add("with-look");
            const look=button(links,"first-look",part!=null?"看部位":"看任務",()=>{
              kit.studio.firstLook({root,info,spec,origin:look,part,el,button,link,modelLink,illustration,
                save:()=>{resume={kind,href:a.getAttribute("href"),look:true,y:window.scrollY};}});
            });
            look.setAttribute("aria-haspopup","dialog");
            look.setAttribute("aria-label",look.textContent+" · "+info.title+(part!=null?" · "+kit.studio.partCaptions.get(id)[part]:""));
            const demo=link(links,"demo-link","示範節點","#"+id+"/demo");
            demo.setAttribute("aria-label",demo.textContent+" · "+info.title);
          }else if(classroom){
            const links=el("div","card-links inquiry-entries",card);
            if(applied)links.classList.add("application-entries");
            (applied?applications.get(id).slice(1):["第一筆","對照","解圖"]).forEach((label,i)=>{
              const go=link(links,"",label,"#"+id+(applied?"/teach/apply/":"/teach/board/")+(i+1));
              go.setAttribute("aria-label",info.title+" · "+label);
              if(!applied)window.PhysicsBoardLabel?.(go,id,i);
            });
          }else{
            const links=el("div","card-links meter-links",card);
            for(const [step,label,n] of [["try","自由探索",stats?.free],[task,applied?"讀數應用":"任務挑戰",stats?.run]]){
              const go=link(links,step==="try"?"demo-link":"",label,destination(id,step));
              if(n)el("small","",go,n+" "+"組");
              go.setAttribute("aria-label",info.title+" · "+label+(n?" · "+n+" "+"組讀數":""));
            }
          }
        }
      }
      if(applied)cleanup=B.preview(root);
      else if(classroom)cleanup=B.preview(lists);
      else if(studio)cleanup=kit.studio.previews?.(lists);
    }
    search.onfocus=preloadNotes;
    search.oninput=()=>{if(guide)partFind=search.value;else find=search.value;preloadNotes();results();};
    if(!guide&&find.trim())preloadNotes();
    if(!guide)results();
  }
  function planLabel(spec,positions) {
    return spec.axes.map((a,i)=>a.label+" "+a.steps[positions[i]].text).join(" · ");
  }
  // Only a test reveals a result. Moving the equipment redraws the proposed
  // configuration in place, preserving pointer capture and keyboard focus.
  function prediction(parent,s,spec,save,announce) {
    const panel=el("div","prediction",parent);
    const view=el("div","prediction-view",panel);
    const svg=document.createElementNS("http://www.w3.org/2000/svg","svg");
    svg.setAttribute("viewBox","0 0 480 200");
    svg.setAttribute("aria-hidden","true");
    view.append(svg);
    const sets=s.settings;
    const prior=s.last && kit.testPlan(spec,s.last);
    const same=()=>prior && s.last.every((k,i)=>k===sets[i]);
    const result=s.done ? kit.testPlan(spec,sets) : null;
    const handle=el("div","trial-operation",panel);
    const status=el("span","trial-label",handle);
    const old=el("div","trial-outcome",panel);
    old.id="trial-result";
    const verdict=el("strong","",old);
    const note=el("p","",old);
    const rows=[];
    function refresh() {
      const tested=s.done || !!same();
      status.textContent=tested?"實測":"預測";
      status.classList.toggle("tested",tested);
      kit.art.paint(svg,()=>spec.draw(kit.art.tools,kit.inputs(spec,sets),tested));
      for (const sync of rows) sync();
      old.hidden=!tested;
      if(tested) {
        const evaluated=result||prior;
        verdict.textContent=evaluated.ok?"符合條件":"再試一次";
        note.textContent=evaluated.note;
        old.classList.toggle("passed",evaluated.ok);
      }
    }
    if(s.done) {
      el("p","trial-choice",panel,planLabel(spec,sets));
    } else {
      const change=points=>{
        let moved=false;
        for(const [axis,index] of points){
          if(!Number.isInteger(axis)||!spec.axes[axis]||!Number.isFinite(index))continue;
          const steps=spec.axes[axis].steps;
          const next=Math.max(0,Math.min(steps.length-1,Math.round(index)));
          if(sets[axis]===next)continue;
          sets[axis]=next;
          moved=true;
        }
        if(!moved)return;
        // A two-dimensional gesture (e.g. G/B balance) is one observation.
        save(); refresh();
      };
      const adjust=(axis,index)=>change([[axis,index]]);
      if(spec.aim){
        view.classList.add("aimable");
        el("p","trial-gesture",handle,spec.gesture);
        let pointer;
        const aim=e=>{
          const r=svg.getBoundingClientRect();
          const point=spec.aim(480*(e.clientX-r.left)/r.width,200*(e.clientY-r.top)/r.height,
            kit.inputs(spec,sets));
          if(!point)return false;
          change(Array.isArray(point[0])?point:[point]);
          return true;
        };
        svg.onpointerdown=e=>{
          if (pointer!=null||e.button!==0||!aim(e))return;
          pointer=e.pointerId;
          svg.setPointerCapture(pointer);
        };
        svg.onpointermove=e=>{if(pointer===e.pointerId)aim(e);};
        svg.onpointerup=e=>{
          if (pointer!==e.pointerId)return;
          pointer=null;
          announce(planLabel(spec,sets));
        };
        svg.onpointercancel=svg.onlostpointercapture=e=>{if(pointer===e.pointerId)pointer=null;};
      }
      spec.axes.forEach(({label,steps,rail},i)=>{
        const field=el("fieldset","trial-axis",panel);
        const legend=el("legend","",field);
        const name=el("span","",legend,label);
        name.id="trial-name-"+i;
        const line=el("div",rail?"trial-track":"trial-pads",field);
        const key="trial-"+i;
        if(rail){
          const value=el("strong","",legend);
          const less=button(line,"chip","−",()=>adjust(i,sets[i]-1),key+"-less");
          const slider=el("input","",line);
          slider.type="range"; slider.min=0; slider.max=steps.length-1; slider.step=1;
          slider.dataset.action=key;
          slider.setAttribute("aria-labelledby",name.id);
          slider.oninput=()=>adjust(i,Number(slider.value));
          const more=button(line,"chip","＋",()=>adjust(i,sets[i]+1),key+"-more");
          less.setAttribute("aria-label","減少"+" · "+label);
          more.setAttribute("aria-label","增加"+" · "+label);
          rows.push(()=>{
            slider.value=sets[i]; value.textContent=steps[sets[i]].text;
            slider.setAttribute("aria-valuetext",value.textContent);
            if((document.activeElement===less&&!sets[i]) ||
              (document.activeElement===more&&sets[i]===steps.length-1)) slider.focus({preventScroll:true});
            less.disabled=sets[i]===0;
            more.disabled=sets[i]===steps.length-1;
          });
        } else {
          const keys=steps.map((step,k)=>{
            const keycap=button(line,"chip",step.text,()=>adjust(i,k),key+"-"+k);
            keycap.onkeydown=e=>{
              if (e.altKey||e.metaKey||e.ctrlKey)return;
              const next={ArrowLeft:k-1,ArrowUp:k-1,ArrowDown:k+1,ArrowRight:k+1,
                Home:0,End:steps.length-1}[e.key];
              if (!Number.isInteger(next))return;
              e.preventDefault();
              adjust(i,next);
              keys[sets[i]].focus();
            };
            return keycap;
          });
          rows.push(()=>keys.forEach((b,k)=>{
            pressed(b,k===sets[i]); b.tabIndex=k===sets[i]?0:-1;
          }));
        }
      });
    }
    panel.append(old);
    if(prior){
      const log=el("details","trial-prior",panel);
      el("summary","",log,"回看上次試驗");
      const oldView=el("div","prediction-view",log);
      const last=document.createElementNS("http://www.w3.org/2000/svg","svg");
      last.setAttribute("viewBox","0 0 480 200");
      last.setAttribute("aria-hidden","true");
      oldView.append(last);
      kit.art.paint(last,()=>spec.draw(kit.art.tools,kit.inputs(spec,s.last),true));
      el("p","trial-choice",log,planLabel(spec,s.last));
      el("p","",log,prior.note);
      rows.push(()=>{log.hidden=!!same();});
    }
    refresh();
  }
  let carry;
  function start(m,mode,board=false,node=0,practice=null) {
    const free=mode==="try", teacher=mode==="teach", dual=two(m);
    const application=!free&&!board&&!!C?.has(m);
    const embedded=(board||application)&&window!==parent&&location.protocol!=="file:"&&new URLSearchParams(location.search).get("inside")==="lesson";
    if(embedded)html.classList.add("inside-lesson");
    const relay=fields=>parent.postMessage({type:"bench-state",id:m.id,board,application,teacher,...fields},location.origin);
    const info=lesson.get(m.id), blind=m.kind==="B", transfer=!board && !free && !!m.scenarios;
    const pair=m.kind==="P" || m.kind==="T";
    const selectRows=!board && !free && pair;
    const minimum=m.kind==="E"?3:2;
    let replayKey=null;
    const origin="#"+m.id;
    const from=location.hash.split("/").at(-1);
    const via=from.startsWith("from-")&&from.slice(5)!==m.id&&B.question(m,from.slice(5))?from.slice(5):null;
    const trail=via?"/from-"+via:"";
    let s=board?(teacher?B.demo(m,0,node):B.restore(m,priorBoard(m))):teacher?fresh(m):load(m,free);
    // A finished record from a previous edition stays available. Only a
    // new or unfinished student run adopts the additional instrument.
    if(application){
      if(teacher&&node)s=C.demo(m,node-1);
      else if(!s.done&&s.round===undefined)C.begin(m,s,teacher?0:undefined);
    }
    function reuse(source){
      // Never erase a prediction already made at this bench. Restore only
      // observations, with their voluntary notes, never a grade or solution.
      const thoughts=(s.thoughts||[]).slice();
      for(const item of source.thoughts||[])if(!thoughts.some(t=>t.source===item.source))thoughts.push(item);
      return B.restore(m,{v:source.v,cursor:source.cursor,rows:source.rows,reference:source.reference,thoughts});
    }
    const borrowed=board&&!teacher&&!blind&&practice?.id===m.id&&!s.rows.length;
    if(borrowed){
      s=reuse(practice);
      s.opened=!B.open(m,s.v,s.rows).plan.need;
    }
    let msg="",warn=false,hint=false,reset=false,exercise,replay=false,release;
    const storage=board?B.key(m):storeKey(m,free);
    let revision=teacher?null:raw(storage);
    if (free && !s.rows.length && !revision && !memory.has(storage)) s=fresh(m,0);
    const feature=B.index.get(m.id);
    let heading=board?feature[0]:m.title;
    document.title=heading+" · "+info.title;
    const top=el("div","breadcrumb",root);
    const toApplied=application&&(teacher||!resume||resume.kind?.endsWith("-apply"));
    link(top,"back",toApplied?"‹  "+"讀數應用":teacher&&board?"‹  回教師解圖":"‹  回量測任務",
      (teacher&&(board||toApplied)?"#measurements/teach":"#measurements")+(toApplied?"/apply":""));
    el("span","topic",top,pad(info.no)+"  /  "+info.unit+"  /  "+info.title);
    const wrap=el("article","mission",root);wrap.dataset.kind=m.kind;
    const header=el("div","heading",wrap);
    const name=el("div","",header);
    const activityTag=el("span","tag",name,board?m.title:labels[m.kind]);
    const boardTitle=el("h1","",name,heading);
    const infoBtn=button(header,"chip problem-info-toggle","說明",()=>{
      const open=wrap.classList.toggle("problem-info-open");
      infoBtn.setAttribute("aria-expanded",String(open));
    },"problem-info");
    infoBtn.setAttribute("aria-expanded","false");
    infoBtn.setAttribute("aria-controls","problem-story problem-goal");
    modes(header,origin,mode,board,trail);
    if(board)wrap.classList.add("investigating");
    const intro=!free&&feature?el("div","inquiry-intro",wrap):wrap;
    if(intro!==wrap&&!embedded){
      const nav=el("div","inquiry-routes",intro);
      for(const [path,title] of [["/board","圖解挑戰"],["",kit.applicationKind(m)?"讀數應用":"讀數驗證"]]){
        const a=link(nav,"",title,origin+"/"+mode+path+trail);
        if(!!path===board)a.setAttribute("aria-current","page");
      }
    }
    const stations=(board||application)&&teacher?el("div","inquiry-nodes",intro):null;
    const boardStory=el("p","story",intro,board?feature[1]:m.story);
    boardStory.id="problem-story";
    const prompt=el("p","mobile-goal",wrap,m.goal);
    prompt.id="problem-goal";
    function applicationNodes(){
      stations.replaceChildren();
      stations.setAttribute("role","group");
      stations.setAttribute("aria-label","直接示範三種應用");
      stations.classList.add("application-nodes");
      const labels=window.PhysicsApplicationIndex?.get(m.id);
      const row=el("div","",stations);
      for(let i=0;i<3;i++){
        const a=link(row,"",labels?.[i+1]||("應用"+" "+(i+1)),origin+"/teach/apply/"+(i+1)+trail);
        if(s.certified&&s.round===i)a.setAttribute("aria-current","step");
        a.onclick=e=>{
          if(e.ctrlKey||e.shiftKey||e.altKey||e.metaKey||e.button||!embedded&&a.hash!==location.hash)return;
          e.preventDefault();
          if(embedded)history.replaceState(history.state,"",a.hash);
          route();
        };
      }
    }
    const conflict=el("div","warning conflict",wrap);
    conflict.hidden=true; conflict.setAttribute("role","alert");
    el("span","",conflict,"另一分頁已更新進度。此頁暫停儲存，請先下載想保留的紀錄。");
    button(conflict,"chip","載入最新進度",route,"reload");
    const work=el("div","work",wrap),ideasBox=el("aside","idea-box",work);
    const bench=el("section","bench",work),side=el("section","side",work);
    const bottom=el("section","log",wrap);
    if (!teacher && !board && m.archive) {
      // Never relabel a saved air-column length when the fork is replaced.
      const past=m.archive, before=load(past,free);
      if(before.rows.length){
        const archive=el("details","trial-prior archive",wrap);
        el("summary","",archive,past.title+" · "+(before.done?"✓ 已驗證":"舊版讀數"));
        const title=past.x+" → "+past.y[0];
        el("strong","",archive,title);
        const list=el("ul","proof",archive);
        const lines=before.rows.map(k=>{
          const line=past.xs[k].text+" → "+read(past,before.v,k).values[0];
          el("li","",list,line);return line;
        });
        const file=[past.title,title,...lines].join("\n");
        const a=link(archive,"chip","下載舊版紀錄","data:text/plain;charset=utf-8,"+encodeURIComponent(file));
        a.download=m.id+"-"+mode+"-v1.txt";
      }
    }
    const foot=el("footer","",wrap);
    link(foot,"","回原實驗操作 ↗","index.html#"+m.id+"?step=try&explore=1");
    link(foot,"","課程關卡 ↗","duo/index.html#"+m.id);
    const nfo=el("span","muted",foot,teacher?"課堂演示不儲存紀錄。":"專題進度獨立儲存在此瀏覽器。");
    const data = k=>read(m,s.v,k);
    const names = r=>m.xs[r.i].text+(dual?" · "+m.zs[r.j].text:"");
    const values = r=>m.y.map((y,i)=>y+" "+r.values[i]).join("  ·  ");
    const labeled = r=>m.x+" "+m.xs[r.i].text+(dual?"  ·  "+m.z+" "+m.zs[r.j].text:"");
    const print = r=>labeled(r)+"  →  "+values(r);
    // Let speech input use the visible button text, including the sample
    // number. Supply the axes and units without repeating every value.
    const units=m.x+(dual?" · "+m.z:"")+" → "+m.y.join(" · ");
    function hold(k){
      if(!s.rows.includes(k))return;
      if(s.reference===k)delete s.reference;
      else s.reference=k;
      const note=s.reference==null?"已取消基準":"基準讀數 · "+print(data(k));
      paint();announce(note);
    }
    function comparison(bench,r,show){
      const pair=kit.compare(m,s,r.k,free);
      if(!pair)return;
      const {base,changes,differences}=pair;
      const panel=el("section","reference-reading",bench);
      const head=el("div","row",panel);
      el("strong","",head,"基準 #"+(s.rows.indexOf(base.k)+1)+" · "+names(base));
      button(head,"link","取消基準",()=>{
        hold(base.k);
        focus(s.done?"reference-"+base.k:s.rows.includes(s.cursor)?"pin":"axis-x-"+r.i);
      },"unpin");
      const home=changes.length===0;
      if(!home)el("span","muted",panel,(changes.length===1?"只改變 ":"同時改變 ")+changes.join("、"));
      m.y.forEach((name,i)=>{
        const row=el("div","compare-line",panel);
        el("span","muted",row,name);
        el("strong","",row,base.values[i]+(home?"":"  →  "+(show?r.values[i]:"?")));
        if(!home&&differences)el("span","delta",row,"Δ "+(+differences[i]>0?"+":"")+differences[i]);
      });
    }
    const choose = (i,j) => {
      if (s.done||s.certified) return;
      s.cursor=key(m,i,j);msg="";warn=false;paint();
      announce(free||s.rows.includes(s.cursor)?values(data(s.cursor)):errors.unseen);
    };
    const chooseVariant = i => {
      if (!blind||!free||s.done||s.certified||s.v===i) return;
      if (!Number.isInteger(i)||i<0||i>=m.zs.length) return;
      // Before recording anything the sample is still an adjustable
      // condition. Once measured, notes stay with the previous sample.
      const pending=s.rows.length?previousSample?.thoughts:s.thoughts;
      if(s.rows.length)previousSample=s;
      const cur=data(s.cursor).i;
      s=fresh(m,i);s.cursor=cur;msg="";warn=false;
      if(pending)s.thoughts=pending;
      paint();
      announce(values(data(s.cursor)));
    };
    function save() {
      if (teacher) return;
      const next=JSON.stringify(s);
      const other=raw(storage);
      if(!volatile && other!==revision) {
        release?.collapse?.();
        conflict.hidden=false;return;
      }
      if(!volatile && next===revision)return;
      memory.set(storage,s);
      if(!volatile) {
        try { localStorage.setItem(storage,next);revision=next; } catch { volatile=true; }
      }
      if(volatile) nfo.textContent=storageWarning;
    }
    function play(k) {
      if(s.certified){
        replayKey=k;
        turn(false);
        return;
      }
      if (s.done) return;
      if(board)s.opened=false;
      s.cursor=k;
      if (selectRows) {
        const at=s.pick.indexOf(k);
        if (at>=0) s.pick.splice(at,1);
        else { if(pair&&s.pick.length===2)s.pick.shift();s.pick.push(k); }
      }
      msg="";warn=false;paint();
      announce(print(data(k))+(selectRows?" · "+selectionStatus():""));
    }
    function focus(name,returnToSetup=false) {
      const target=wrap.querySelector('[data-action="'+name+'"]:not(:disabled)');
      if(!target||target.tabIndex<0)return;
      target.focus({preventScroll:true});
      if(returnToSetup){
        // Pointer activation need not match :focus-visible. Bring back the
        // question too, leaving space for the apparatus on tall screens.
        const intro=adjustments.querySelector(".meter-question")||target;
        if(intro.getBoundingClientRect().top<0||target.getBoundingClientRect().bottom>innerHeight)
          intro.scrollIntoView({block:"center"});
      }
      if(returnToSetup||target.matches(":focus-visible"))target.scrollIntoView({block:"nearest",inline:"nearest"});
    }
    function announce(text) { live.textContent=text; }
    function selectionStatus(){
      return s.pick.length?s.pick.map(k=>names(data(k))).join(" → ")+" · "+(missingEvidence()||"可驗證"):"已清除選取";
    }
    // A completed attempt can still have an unrelated (even unmeasured)
    // cursor. Display only the settings actually submitted, also on reload.
    function proofRows(){
      if(board||s.certified)return exercise.plan.keys;
      if(blind||transfer)return s.rows;
      if(selectRows)return s.pick;
      if(m.kind==="E")return [s.cursor-1,s.cursor,s.cursor+1];
      return [s.cursor];
    }
    // Keep structural requirements visible without evaluating the
    // student's hypothesis or reading an unmeasured setting.
    function missingEvidence(){
      if(board)return exercise.plan.need||"";
      if(s.rows.length<minimum)return "還需量測 "+(minimum-s.rows.length)+" 組不同設定";
      if(blind)return s.pick.length?"":errors.guess;
      if(transfer)return "";
      if(pair)return s.pick.length===2?"":errors.pair;
      if(!s.rows.includes(s.cursor))return errors.unseen;
      if(m.kind==="E"){
        if(s.cursor===0||s.cursor===m.xs.length-1)return errors.edge;
        const need=[s.cursor-1,s.cursor+1].filter(k=>!s.rows.includes(k));
        if(need.length)return errors.adjacent+" "+m.x+" "+need.map(k=>m.xs[k].text).join("、");
      }
      return "";
    }
    function recentReadings(parent){
      if(!s.rows.length||selectRows)return;
      const box=el("section","recent-readings",parent);
      const heading=el("div","row",box);
      const last=s.rows.slice(-2).reverse();
      const recalled=s.rows.includes(s.cursor)&&!last.includes(s.cursor);
      const recent=recalled?[s.cursor,last[0]]:last;
      el("h3","",heading,recalled?"目前與最近量測":"最近量測");
      el("span","muted",heading,m.y.join(" · "));
      for(const k of recent){
        const r=data(k),b=button(box,"recall-reading",null,()=>play(k),"recall-"+k);
        const number=s.rows.indexOf(k)+1;
        b.setAttribute("aria-description","回看"+" · "+units);
        pressed(b,s.cursor===k);
        el("span","",b,"#"+number);
        el("span","recall-setting",b,names(r));
        el("strong","",b,r.values.join(" · "));
      }
    }
    function take(fromDevice) {
      if (!record(s,s.cursor)) return;
      if(previousSample?.rows.length)previousSample=null;
      const r=data(s.cursor);warn=false;
      if(selectRows&&pair) { if(s.pick.length===2)s.pick.shift();s.pick.push(s.cursor); }
      msg=print(r);
      paint();
      if(!teacher&&conflict.hidden)remember(m.id,board?"challenge/board":free?"try":"challenge");
      if(view==="3d")device.afterRead();
      if(fromDevice!==true){
        focus("axis-x-"+r.i);
        const controls=bench.querySelector(".controls");
        if(controls.getBoundingClientRect().height+bench.querySelector(".readings").offsetHeight<innerHeight)
          controls.scrollIntoView({block:"nearest"});
      }
      const follow=board?"":guide&&(s.rows.length===1?guide.first:s.rows.length===2?guide.compare:"");
      announce(msg+(free?"":" · "+(missingEvidence()||(board||transfer&&s.round!==undefined?"用這些讀數解題":transfer?"可以預測新情境":"可驗證")))+(follow?" · "+follow:""));
    }
    function verify() {
      const result=grade(m,s);
      if(result==="apply"&&application&&C.certify(m,s)){
        warn=false;msg="";hint=false;reset=false;
        revisit();commit();return;
      }
      if (result==="won") {
        s.done=true;msg="";warn=false;hint=false;
        paint();
        side.querySelector("h2").focus({preventScroll:true});
        side.scrollIntoView({block:side.getBoundingClientRect().height>innerHeight?"start":"nearest"});
        announce((transfer?kit.testPlan(m.scenarios[s.v],s.settings).note+" · ":"")+m.why);
        return;
      }
      if(result==="revise"){
        s.last=s.settings.slice();msg="";warn=false;paint();
        const caption=side.querySelector(".trial-outcome");
        announce(caption.textContent);
        caption.scrollIntoView({block:"nearest"});
        return;
      }
      warn=true;msg=errors[result];
      if (result==="excluded") {
        const k=s.rows.find(k=>data(k).values[0]!==read(m,s.pick[0],k).values[0]);
        msg+=" "+print(data(k))+" · "+m.zs[s.pick[0]].text+" → "+values(read(m,s.pick[0],k));
      }
      paint();announce(msg);
      side.querySelector(".warning").scrollIntoView({block:"nearest"});
    }
    function dial(parent, label, arr, index, name, on) {
      const group=el("fieldset","dial",parent);
      const legend=el("legend","",group);
      el("span","",legend,label);
      el("span","key-help",legend,"方向鍵切換");
      const tray=el("div","keys",group);
      const current=data(s.cursor);
      arr.forEach((v,i)=>{
        const b=button(tray,"key",v.text,()=>on(i),"axis-"+name+"-"+i);
        pressed(b,index===i);
        b.tabIndex=(index??0)===i?0:-1;
        if(name==="x"||name==="z"){
          const k=name==="x"?key(m,i,current.j):key(m,current.i,i);
          if(s.rows.includes(k)){
            b.classList.add("recorded");
            b.setAttribute("aria-label",v.text+" · "+"已記錄"+" · "+values(data(k)));
          }
        }
        b.addEventListener("keydown",e=>{
          if(e.ctrlKey||e.metaKey||e.altKey||!["ArrowUp","ArrowLeft","ArrowDown","ArrowRight","Home","End"].includes(e.key)) return;
          e.preventDefault();
          const next=e.key==="Home"?0:e.key==="End"?arr.length-1:
            Math.min(arr.length-1,Math.max(0,i+(/Left|Up/.test(e.key)?-1:1)));
          on(next);focus("axis-"+name+"-"+next);
        });
      });
    }
    // Keep the controls for the projected device mounted while data,
    // evidence and hints are redrawn. The canvas owns its pointer capture.
    function revisit(){
      paint();
      const destination=s.opened?sheet.querySelector("h2"):s.done||s.certified?side.querySelector("h2"):adjustments.querySelector(".meter-question");
      destination?.focus({preventScroll:true});
      const place=s.opened?sheet:surface;
      if(place.getBoundingClientRect().top<0||place.getBoundingClientRect().bottom>innerHeight)
        place.scrollIntoView({block:"start"});
      announce(s.opened?exercise.plan.ask:exercise.plan.need||exercise.lead);
    }
    function turn(on){
      s.opened=on;reset=false;hint=false;
      revisit();
    }
    function commit(){
      save();
      if(!teacher&&conflict.hidden)remember(m.id,board?"challenge/board":"challenge");
    }
    function bring(source){
      if(s.rows.length||!source.rows.length||teacher)return;
      s=reuse(source);
      reset=false;hint=false;msg="";warn=false;
      revisit();commit();
    }
    function guidance(){
      const p=exercise.plan;
      const q=el("div","meter-question inquiry-guide",adjustments);
      q.id="measurement-question";q.tabIndex=-1;
      if(p.need){
        q.dataset.phase=s.rows.length?"first":"setup";
        el("strong","",q,s.rows.length?"下一筆怎麼量":"動手觀察");
        el("p","",q,p.need);
      }else{
        q.dataset.phase="compare";
        button(q,"primary","用這些讀數解題"+" →",()=>turn(true),"inquiry-open");
      }
    }
    let exportDraft,journal;
    const status=()=>!conflict.hidden?"stale":volatile?"temporary":"saved";
    const ideas=B.ideas?.({m,via,teacher,embedded,lesson,host:ideasBox,el,link,status,save:()=>{save();exportDraft?.();}});
    ideasBox.hidden=!ideas;
    function conclude(parent){
      if(!ideas)return;
      parent.append(ideasBox);
      if(s.done||teacher)ideas.bridge(parent);
    }
    function updateFile(a,lines){
      exportDraft=()=>{
        const p=exercise?.plan,out=lines.slice();
        if(p&&!p.need){
          const report=values=>p.axes.map(({name,label},i)=>name+" "+label(values[i])).join(" · ");
          out.push(p.ask,...p.keys.map(k=>"#"+(s.rows.indexOf(k)+1)+"  "+print(data(k))));
          const previous=s.tried||s.earlier;
          if(previous)out.push("上次試驗",report(previous),p.judge(previous).note);
          out.push(s.done?"✓ 已驗證":"我的方法",report(s.answer),p.live(s.answer));
          if(s.done)out.push(p.judge(s.answer).note);
          if(s.reason?.trim())out.push("我的解釋",s.reason);
        }
        ideas?.append(s,out);
        a.hidden=!s.rows.length&&!s.thoughts?.length;
        a.href="data:text/plain;charset=utf-8,"+encodeURIComponent(out.join("\n"));
      };
      exportDraft();
    }
    function testDrawing(){
      const result=exercise.plan.judge(s.answer.slice());
      if(result.ok&&(!application||grade(m,s)==="won")){
        if(!teacher&&s.tried)s.earlier=s.tried.slice();
        s.done=true;delete s.tried;delete s.before;hint=false;
      }else s.tried=s.answer.slice();
      reset=false;
      if(s.done){
        const expanded=!!sheet.querySelector(".inquiry-stage[open]");
        replay=true;paint();
        if(expanded)release.expand();
      }
      else{release.review();exportDraft?.();}
      commit();
      const note=sheet.querySelector(".inquiry-result");
      note.focus({preventScroll:true});
      if(note.getBoundingClientRect().bottom>innerHeight||note.getBoundingClientRect().top<0)
        note.scrollIntoView({block:"nearest"});
      announce((result.ok?"證據成立 · ":"")+result.note);
    }
    function exampleNodes(){
      stations.replaceChildren();
      stations.setAttribute("role","group");
      stations.setAttribute("aria-label","直接跳到示範");
      const stages=el("div","",stations);
      ["第一筆","對照","解圖"].forEach((name,i)=>{
        const a=link(stages,"",name,origin+"/teach/board/"+(i+1)+trail);
        window.PhysicsBoardLabel?.(a,m.id,i,false);
        const at=s.opened?3:s.rows.length>1?2:s.rows.length;
        if(at===i+1)a.setAttribute("aria-current","step");
        if(embedded){
          a.onclick=e=>{
            if(e.ctrlKey||e.shiftKey||e.altKey||e.metaKey||e.button)return;
            e.preventDefault();
            // A station switch stays in the existing lesson history entry.
            history.replaceState(history.state,"",a.hash);
            route();
          };
          return;
        }
        // The same hash can be selected again after changing the apparatus.
        a.onclick=e=>{
          if(e.ctrlKey||e.shiftKey||e.altKey||e.metaKey||e.button||!embedded&&a.hash!==location.hash)return;
          e.preventDefault();
          if(embedded)history.replaceState(history.state,"",a.hash);
          route();
        };
      });
    }
    function boardPanel(){
      const p=exercise.plan;
      const row=el("div","row",side);
      el("span","tag",row,s.done?"✓ 已驗證":teacher?"課堂演示":s.opened?"解圖":"量測");
      el("span","serial",row,"已測 "+s.rows.length+" 組");
      const share=teacher?button=>shareInquiry(exercise.title,m.id,
        application?s.round+1:s.opened?3:s.rows.length>1?2:1,wrap,button,trail,application):null;
      if(share){
        const launch=button(row,"link inquiry-code","學生 QR",()=>share(launch),"inquiry-share");
        launch.setAttribute("aria-haspopup","dialog");
      }
      const paper=p.need||(!teacher&&!s.done)?null:parent=>{
        const action=button(parent,"chip inquiry-page",teacher?"圖解活動單":"我的圖解紀錄",()=>{
          if(journal?.open)return;
          journal=B.journal({host:document.body,opener:action,id:m.id,unit:pad(info.no)+" · "+info.unit,
            activity:info.title,story:m.story,s,exercise,rows:p.keys.map(k=>[s.rows.indexOf(k)+1,print(data(k))]),
            ideas:ideas?.paper(s),trail,teacher,el,button,status,save:()=>{save();exportDraft?.();return status();}});
        },parent===row?"inquiry-paper":"inquiry-paper-large");
        action.setAttribute("aria-haspopup","dialog");
      };
      paper?.(row);
      const heading=el("h2","",side,s.done?"證據成立":s.opened?"作圖依據":p.need?"實驗條件":"可以開始解圖了");
      heading.tabIndex=-1;
      if(teacher&&board)exampleNodes();
      if(p.need)el("p","inquiry-story",side,m.story);
      if(!s.opened){
        if(application)button(side,"primary",s.done?"回看解圖":"回到應用題",()=>turn(true),"inquiry-open");
        else if(s.done)button(side,"primary","回看解圖",()=>turn(true),"inquiry-open");
        else if(p.need){
          if(teacher&&guide){
            const ask=el("aside","meter-ask",side);
            el("strong","",ask,"課堂提問");
            el("p","",ask,guide.teacher);
          }else if(!s.rows.length){
            const old=load(m,false),practice=blind?null:load(m,true);
            const choice=old.rows.length?old:practice?.rows.length?practice:null;
            if(choice)button(side,"chip inquiry-borrow",
              (choice===old?"沿用挑戰讀數":"沿用探索讀數")+" · "+choice.rows.length+" "+"組",()=>bring(choice),"inquiry-reuse");
          }
          if(!teacher){
            const next=B.example(m,s.v,s.rows,s)?.find(k=>!s.rows.includes(k));
            if(next!=null){
              const help=el("details","inquiry-help",side);
              el("summary","",help,"找不到合適的設定？");
              el("p","muted",help,"試著量這一組，再對照任務需要的條件。");
              button(help,"chip",labeled(data(next)),()=>{
                const {i,j}=data(next);choose(i,j);focus("measure",true);
              },"inquiry-suggest");
            }
          }
        }else el("p","",side,p.ask);
      }else{
        release=B.mount({sheet,s,plan:p,heading:exercise.title,share,paper,el,button,announce,hint,replay,setHint:on=>{hint=on;},
          commit:()=>{commit();exportDraft?.();},verify:testDrawing,back:()=>turn(false)});
        replay=false;
        const notes=el("details","inquiry-pocket",null);
        const summary=el("summary","",notes);
        el("span","",summary,units);
        if(application&&p.keys.length>3)el("span","inquiry-key",summary,"已測 "+p.keys.length+" 組");
        for(const k of p.keys){
          const r=data(k),row=el("span","inquiry-key",application&&p.keys.length>3?notes:summary);
          el("b","",row,"#"+(s.rows.indexOf(k)+1));
          el("span","",row,names(r)+"  →  "+r.values.join(" · "));
        }
        el("p","muted",notes,m.story);
        sheet.querySelector(".inquiry-caption").after(notes);
      }
      if(p.need)recentReadings(side);
      else{
        if(application){
          el("strong","application-result",side,exercise.lead);
          const why=el("details","application-why",side);
          el("summary","",why,"原量測怎麼判讀？");
          el("p","muted",why,m.story);
          el("p","muted",why,m.why);
        }
        const list=el("ol",application&&s.done?"inquiry-sources proof":"inquiry-sources",side);
        for(const k of p.keys){
          const entry=el("li","",list);
          el("span","",entry,"#"+(s.rows.indexOf(k)+1));
          const row=el("div","",entry);
          el("p","",row,labeled(data(k)));el("strong","",row,values(data(k)));
        }
        if(!application)el("p","muted inquiry-story",side,m.story);
      }
      if(s.done){
        if(blind)el("strong","solution",side,m.z+"  "+m.zs[s.v].text);
        if(!s.opened)conclude(side);
        if(embedded)button(side,"primary","回到本題",()=>relay({close:true}),"return-to-lesson");
        else fieldOffer(side,m.id,teacher);
      }
      if(embedded&&board)relay({node:s.opened?3:s.rows.length>1?2:1,solved:!!s.done,view});
    }
    const guide=kit.measure.questions.get(m.id);
    let previousSample=null;
    function question(){
      if(!guide)return;
      const phase=!s.rows.length?"setup":s.rows.length===1?"first":"compare";
      if(view!=="3d"&&phase==="setup")return;
      const block=el("div","meter-question",adjustments);
      block.dataset.phase=phase;block.id="measurement-question";
      const label=phase==="setup"?"動手觀察":phase==="first"?"下一筆怎麼量":"比較你的證據";
      el("strong","",block,label);
      el("p","",block,guide[phase]);
    }
    function undoChange(parent){
      if(!previousSample)return;
      const row=el("div","sample-back",parent);
      const back=button(row,"link",null,()=>{
        // Switching back must not silently erase a new prediction. Only
        // offer a return trip when there is work on both sides.
        const leaving=s;
        s=previousSample;previousSample=leaving.rows.length||leaving.thoughts?.length?leaving:null;
        warn=false;msg="";
        paint();focus("axis-v-"+s.v);
        announce(print(data(s.cursor)));
      },"recover-variant");
      el("span","",back,"還原剛才的紀錄");
      el("span","",back," · "+m.zs[previousSample.v].text);
    }
    const hasScene=kit.art.scenes.has(m.id);
    work.classList.add("measuring");
    const surface=el("div","meter-face",bench);
    const out=el("div","readings",surface);
    const nav=el("div","scene-modes",surface);
    const three=button(nav,"link","立體器材",()=>switchTo("3d"),"apparatus");
    const flatView=button(nav,"link","平面示意",()=>switchTo("2d"),"diagram");
    const chart=button(nav,"link","數據比較",()=>switchTo("chart"),"chart");
    const pause=button(nav,"link pause","暫停",()=>{paused=!paused;paint();},"pause");
    const stage=el("div","meter-space",surface);
    const notice=el("p","meter-offline",surface);
    const adjustments=el("div","meter-adjustments",bench);
    const sheet=board||application?el("section","inquiry-board",bench):null;
    notice.hidden=true;notice.setAttribute("role","status");
    stage.id="measurement-space";three.setAttribute("aria-controls",stage.id);
    const initial=unwrittenView??new URLSearchParams(location.search).get("view");
    let view=!hasScene?"chart":initial==="chart"||initial==="2d"?initial:"3d";
    let device,stopPlot,left=false;
    nav.hidden=!hasScene;
    function switchTo(value){
      if(left||value===view)return;
      view=value;notice.hidden=true;
      rememberView(value);
      lang.href=(ja?"../":"ja/")+"missions.html?view="+value+location.hash;
      paint();
    }
    function fallback(){
      if(left||view!=="3d")return;
      switchTo("2d");
      notice.hidden=false;
      notice.textContent="立體器材暫時無法載入。已切換到平面示意，原有讀數都保留了。";
    }
    const height=window.ResizeObserver&&new ResizeObserver(()=>{
      surface.style.setProperty("--space-height",surface.offsetHeight+"px");
    });
    height?.observe(surface);
    cleanup=()=>{left=true;journal?.close();journal?.remove();height?.disconnect();stopPlot?.();release?.();device?.dispose();};
    function instrument({r,cursor,measured,ready,show,oldChart}){
      m.y.forEach((name,i)=>{
        const meter=el("div","meter",out);
        el("span","muted",meter,name);
        el("strong","digit",meter,show?r.values[i]:"—");
      });
      if (!board&&m.kind==="R"&&!free) {
        const target=el("div","meter target",out);
        el("span","muted",target,"目標 · "+m.y[0]);
        el("strong","digit",target,format(m.rule[s.v]));
      }
      if (blind&&!free) {
        const hidden=el("div","meter target",out);
        el("span","muted",hidden,m.z);
        el("strong","digit",hidden,s.done||s.certified?m.zs[s.v].text:"?");
      }
      pressed(three,view==="3d");pressed(flatView,view==="2d");pressed(chart,view==="chart");
      pause.hidden=!(view==="2d"&&show&&!matchMedia("(prefers-reduced-motion: reduce)").matches);
      pause.textContent=paused?"播放":"暫停";
      stage.hidden=view!=="3d";
      bench.dataset.view=view;
      if(view==="3d"){
        if(!device)device=kit.measure.mount({root,stage,tab:three,el,button,m,free,
          select:choose,selectVariant:blind&&free?chooseVariant:null,read:()=>take(true),announce,fail:fallback});
        device.update(s.certified?{...s,done:true}:s,cursor);
      }else device?.hide();
      if(view==="2d"){
        const display=el("div","display",surface);
        if (show) {
          kit.art.show(display,m,r,paused);
          display.setAttribute("role","img");
          display.setAttribute("aria-label",m.title+" · "+print(r));
        } else {
          // This preview is independent of the hidden sample, target and meter.
          const overlay=el("div","covered",display);
          const pic=el("div","setup-instrument",overlay);
          const image=el("img","",pic);image.alt="";image.width=640;image.height=320;
          image.onerror=()=>pic.hidden=true;
          image.src=window.PhysicsLabSite.artwork(m.id);
          const labels=el("div","setup-labels",overlay);
          el("span","",labels,"器材示意 · 尚未量測");
          el("strong","",labels,m.x+"  "+m.xs[r.i].text);
          if(dual)el("strong","",labels,m.z+"  "+m.zs[r.j].text);
        }
        el("p","caption",surface,show?labeled(r):"選好條件後，按量測觀察結果。");
      }else if(view==="chart"){
        const chart=el("div","plot",surface);
        stopPlot=kit.plot(chart,m,{...s,cursor,done:s.done||!!s.certified},free,choose,oldChart);
      }
      comparison(surface,r,show);
      if (!s.done&&!s.certified) {
        if(board)guidance();else question();
        const controls=el("div","controls",adjustments);
        if (blind&&free) dial(controls,m.z,m.zs,s.v,"v",chooseVariant);
        if(blind&&free)undoChange(controls);
        dial(controls,m.x,m.xs,r.i,"x",i=>choose(i,r.j));
        if (dual) dial(controls,m.z,m.zs,r.j,"z",j=>choose(r.i,j));
        const bar=el("div","record-actions",controls);
        const action=button(bar,"primary fire",measured ? "已量過這組設定" : free?"記下這筆讀數":"量測這組設定",take,"measure");
        action.disabled=measured;
        if(adjustments.querySelector("#measurement-question"))action.setAttribute("aria-describedby","measurement-question");
        if(measured&&s.cursor!==s.reference){
          const pin=button(bar,"chip","設為基準",()=>{
            hold(s.cursor);focus("unpin");
            bench.querySelector(".reference-reading").scrollIntoView({block:"nearest"});
          },"pin");
          pin.title="固定這筆讀數，和其他設定比較";
        }
        if(ideas&&s.rows.length&&!teacher&&(via||s.thoughts?.some(t=>t.before))){
          const review=button(controls,"link idea-recall",(via?"延伸提問":"對照預測")+" ↑",ideas.recall,"idea-recall");
          review.setAttribute("aria-controls",ideasBox.id);
        }
        if (ready)button(controls,"link field-link","使用讀數預測新情境 →",()=>{
          side.querySelector("h2").focus({preventScroll:true});
          side.scrollIntoView({block:"start"});
        },"predict");
      }
    }
    // Keep the earlier numerical forecast as optional practice. The pupil
    // can take the readings straight to the apparatus without doing both.
    function extraPrediction(scenario,expanded){
      const practice=el("details","meter-forecast",side);
      practice.open=expanded;
      el("summary","",practice,"選做 · 用數值預測");
      el("p","",practice,scenario.prompt);
      prediction(practice,s,scenario,save,announce);
      const trial=button(practice,"chip",scenario.action,()=>{
        s.last=s.settings.slice();
        paint();
        const panel=side.querySelector(".meter-forecast");
        const caption=panel.querySelector(".trial-outcome");
        panel.open=true;
        panel.querySelector('[data-action="forecast"]').focus({preventScroll:true});
        announce(caption.textContent);
        caption.scrollIntoView({block:"nearest"});
      },"forecast");
      trial.setAttribute("aria-describedby","trial-result");
    }
    function classicPanel({r,cursor,measured,ready,scenario,proof,forecastOpen}){
      const projecting=scenario&&application&&s.round!==undefined;
      const line=el("div","row",side);
      el("span","tag",line,s.done?"✓ 已驗證":free?"自由探索":teacher?"課堂演示":ready?projecting?"讀數應用":"預測新情境":"任務挑戰");
      const meter=el("span","serial samples",line,"已測 "+s.rows.length+" 組");
      if(!free&&!s.done&&!ready)el("span","",meter,"至少 "+minimum+" 組");
      const header=el("h2","",side,application&&s.done?"已完成舊版讀數驗證":s.done?"證據成立":
        projecting?C.jobs.get(m.id).brief:ready?scenario.prompt:m.goal);
      if(application){
        const task=el("div","application-goal",side);
        el("span","",task,s.done?"這組讀數還能用在哪裡？":
          "驗證讀數後，換一台器材試試");
        const title=C.jobs.get(m.id).title;
        if(s.done)button(task,"link",title+" →",()=>{
          C.begin(m,s);
          if(C.certify(m,s)){msg="";warn=false;reset=false;hint=false;revisit();commit();}
        },"apply-record");
        else el("strong","",task,title);
      }
      header.tabIndex=-1;
      if(teacher&&guide){
        const ask=el("aside","meter-ask",side);
        el("strong","",ask,"課堂提問");
        el("p","",ask,guide.teacher);
      }
      const precision=m.kind==="P"&&s.rows.length>=2?"讀數最多顯示四位有效數字，配對以原始值計算。":"";
      if (s.done) {
        el("p","muted",side,scenario?scenario.prompt:m.goal);
        if(ready)prediction(side,s,scenario,save,announce);
        if(blind)el("strong","solution",side,m.z+"  "+m.zs[s.v].text);
        el("p","headline",side,m.why);
        const summary=el("ul","proof",side);
        proof.forEach(k=>el("li","",summary,print(data(k))));
        if(precision)el("p","muted",side,precision);
        conclude(side);
        fieldOffer(side,m.id,teacher);
        if(!teacher){
          // A legacy proof may lead past newer, already solved applications.
          // Check those with their own grader before suggesting the next task.
          const anchor=side.lastChild;
          const order=catalog.slice(info.no).concat(catalog.slice(0,info.no-1));
          const recommend=()=>{
            for(const [id] of order){
              const n=cases.get(id);
              if(!C.has(n)&&saved(n,false)?.certified===true){
                kit.measure.prepare(n).then(()=>{if(anchor.isConnected)recommend();},
                  ()=>{if(anchor.isConnected)link(side,"primary","量測任務","#measurements");});
                return;
              }
              if(!load(n,false).done){link(side,"primary",n.title+"  →","#"+id);return;}
            }
          };
          recommend();
        }
      } else {
        if(!ready)el("p","muted",side,free ?
          (blind?"調整已知參數，觀察讀數如何改變。換樣本後可還原上組紀錄，量新一筆前有效。挑戰時會隱藏參數。":
            "調整刻度，讀數會即時更新。記下幾組結果後試著挑戰，兩邊的紀錄分開保留。") : tips[m.kind]);
        if (free) {
          const step=challenge(m.id);
          if(step==="challenge/board"){
            const ahead=el("div","inquiry-next",side);
            el("strong","",ahead,feature[0]);
            el("p","muted",ahead,feature[1]);
          }
          const carryOver=!blind&&s.rows.length>=2&&step==="challenge/board"&&!priorBoard(m)?.rows?.length;
          const go=link(side,"primary proceed",carryOver?"用我的讀數解圖 →":"進入挑戰 →",origin+"/"+step+trail);
          if(carryOver)go.addEventListener("click",e=>{
            if(!e.ctrlKey&&!e.metaKey&&!e.altKey&&!e.shiftKey&&!e.button)
              carry={id:m.id,v:s.v,cursor:s.cursor,rows:s.rows.slice(),reference:s.reference,thoughts:s.thoughts};
          });
          recentReadings(side);
        } else {
          if(!ready)recentReadings(side);
          if (scenario) {
            if(ready){if(!projecting)prediction(side,s,scenario,save,announce);}
            else {
              const box=el("div","selection",side);
              el("p","muted",box,"待測項目");
              const slots=el("div","keys",box);
              m.xs.forEach((o,i)=>{
                if(!s.rows.includes(i))button(slots,"chip",o.text,()=>{
                  choose(i,0);
                  focus("measure");bench.querySelector(".fire").scrollIntoView({block:"nearest"});
                },"unread-"+i);
              });
            }
          } else if (blind) {
            dial(side,m.z,m.zs,s.pick[0],"candidate",i=>{
              s.pick=[i];msg="";warn=false;paint();announce(missingEvidence()||"可驗證");
            });
          } else if(selectRows){
            const box=el("div","selection",side);
            if(s.rows.length)el("p","muted",box,m.x+" → "+m.y[0]);
            const slots=el("div","keys",box);
            if(s.rows.length){
              for (const k of s.rows) {
                const d=data(k),pos=s.pick.indexOf(k);
                const b=button(slots,"chip evidence",null,()=>play(k),"pick-"+k);
                // Keep each target in place as order numbers appear/disappear.
                el("span","pick-index",b,pos<0?"+":String(pos+1));
                el("span","",b,names(d)+" → "+d.values[0]);
                b.setAttribute("aria-description",(pos<0?"選取":"清除選取")+" · "+units);
                pressed(b,pos>=0);
              }
              if(s.pick.length){
                button(box,"link","清除選取",()=>{
                  s.pick=[];msg="";warn=false;paint();focus("pick-"+s.rows[0]);announce(selectionStatus());
                },"clear");
              }
              if(precision)el("p","muted",box,precision);
            }
          }
          if(dual&&measured&&m.kind==="R") {
            const target=format(m.rule[s.v]);
            el("p","offset",side,m.y[0]+" · "+"實測 − 目標");
            el("strong","difference",side,r.values[0]+" − "+(+target<0?"("+target+")":target)+" = "+format(Number(r.values[0])-Number(target)));
          }
          const check=button(side,"primary verify",application?"驗證讀數，進入應用"+" →":scenario?scenario.action:selectRows?"驗證選取結果":blind?"驗證推論":"送出目前設定",verify,"verify");
          const missing=missingEvidence();
          check.disabled=!!missing;
          if(missing){
            el("p","missing-evidence",side,missing).id="missing-evidence";
            check.setAttribute("aria-describedby","missing-evidence");
          }
          if(projecting&&ready)extraPrediction(scenario,forecastOpen);
        }
        if(msg&&(warn||selectRows)){
          const note=el("p",warn?"warning":"last",side,msg);
          if(warn){
            note.id="measurement-error";
            side.querySelector(".verify").setAttribute("aria-describedby",note.id);
          }
        }
        if(hint) el("p","hint",side,m.hint);
        const note=button(side,"link",hint?"收起線索":"看一個線索",()=>{hint=!hint;paint();if(hint)announce(m.hint);},"hint");
        note.setAttribute("aria-expanded",String(hint));
        if(ready)recentReadings(side);
      }
    }
    function paint() {
      stopPlot?.();stopPlot=null;
      kit.art.stop();
      release?.();release=null;
      if(application){
        if(teacher)applicationNodes();
        activityTag.textContent=s.certified?"讀數應用"+" · 2 / 2":labels[m.kind]+(s.done?"":" · 1 / 2");
        wrap.classList.toggle("investigating",!!s.certified);
        wrap.classList.toggle("applying",!!s.certified);
        if(!s.certified){
          exercise=undefined;
          heading=m.title;boardTitle.textContent=heading;
          document.title=heading+" · "+info.title;
          boardStory.textContent=m.story;
          surface.hidden=false;sheet.hidden=true;sheet.replaceChildren();
          work.classList.remove("working");
        }
      }
      if(board||s.certified){
        sheet.replaceChildren();
        exercise=board?B.open(m,s.v,s.rows,s):C.open(m,s);
        if(heading!==exercise.title){
          heading=exercise.title;
          boardTitle.textContent=heading;
          document.title=heading+" · "+info.title;
        }
        boardStory.textContent=exercise.lead;
        B.reconcile(s,exercise.plan);
        surface.hidden=!!s.opened;sheet.hidden=!s.opened;
        work.classList.toggle("working",!!s.opened);
      }
      prompt.hidden=board||s.done||!!s.certified;
      if(!prompt.hidden)prompt.textContent=transfer&&s.round!==undefined?C.jobs.get(m.id).brief:m.goal;
      const previous=document.activeElement?.dataset.action;
      const chartScroll=bench.querySelector(".matrix-wrap,.chart");
      const oldChart={left:chartScroll?.scrollLeft||0,top:chartScroll?.scrollTop||0};
      const records=bottom.querySelector(".records");
      const scroll={left:records?.scrollLeft||0,top:records?.scrollTop||0};
      while(surface.lastElementChild!==notice)surface.lastElementChild.remove();
      adjustments.replaceChildren();adjustments.hidden=!!s.done||!!s.opened||!!s.certified;
      const forecastOpen=!!side.querySelector(".meter-forecast")?.open;
      out.replaceChildren();side.replaceChildren();bottom.replaceChildren();
      save();
      const proof=s.done||s.certified?proofRows():null;
      const scenario=transfer && m.scenarios[s.v];
      const ready=transfer && s.rows.length>=minimum;
      work.classList.toggle("field-test",!!ready);
      const cursor=s.certified&&s.rows.includes(replayKey)?replayKey:
        proof&&!proof.includes(s.cursor)?proof[0]:s.cursor;
      const r=data(cursor), measured=s.rows.includes(cursor);
      const show=free||measured;
      if(s.opened)device?.hide();
      else instrument({r,cursor,measured,ready,show,oldChart});
      if(ideas){
        ideas.paint(s);
        const active=!s.opened&&!s.done;
        work.classList.toggle("has-ideas",active);
        if(active&&ideasBox.parentNode!==work)work.insertBefore(ideasBox,bench);
      }
      if(board&&s.boardVersion===1)
        el("p","muted",side,"這是先前的題目。重新開始時會換成新版，請先下載要保留的紀錄。");
      if(board||s.certified)boardPanel();
      else classicPanel({r,cursor,measured,ready,scenario,proof,forecastOpen});
      if(s.opened)conclude(sheet);
      if (s.order){
        const previous=el("details","trial-prior",side);
        el("summary","",previous,"✓ 已完成舊版排序");
        el("p","",previous,s.order.map(k=>names(data(k))).join(" → "));
      }
      const actions=el("div","small-actions",side);
      if(reset){
        el("span","",actions,"清除此輪紀錄？");
        button(actions,"chip","取消",()=>{reset=false;paint();focus("reset");},"cancel");
        button(actions,"chip","確定重做",()=>{
          previousSample=null;
          const round=s.round==null?0:(s.round+1)%3;
          const n=variants(m);s=fresh(m,n>1?(s.v+1+Math.floor(Math.random()*(n-1)))%n:0);
          if(application){C.begin(m,s,round);replayKey=null;}
          reset=false;hint=false;msg="";warn=false;announce("");paint();focus("axis-x-0",true);
        },"confirm");
      } else button(actions,"link",(variants(m)>1&&!free)?"換一題":"重新開始",()=>{reset=true;paint();focus("cancel");},"reset");
      const head=el("div","row",bottom);
      el("h2","",head,"量測紀錄");
      el("span","muted",head,"可測設定共 "+count(m)+" 組");
      exportDraft=null;
      if(!s.rows.length) {
        if(ideas&&!teacher){
          const draft=link(head,"chip idea-file","下載筆記","#");
          draft.download=m.id+"-"+mode+(board?"-board":"")+"-notes.txt";
          updateFile(draft,[m.title]);
        }
        el("p","muted",bottom,"每組設定只記一次。");
      } else {
        const goal=transfer&&s.round!==undefined?C.jobs.get(m.id).brief:m.goal;
        const exportText=[...(board?[m.title,heading,exercise.lead]:[m.title,m.story,goal]),...s.rows.map(k=>print(data(k)))];
        if(s.reference!=null){
          exportText.push("基準讀數 · "+print(data(s.reference)));
          for(const k of s.rows)if(k!==s.reference){
            const {differences}=kit.compare(m,s,k);
            exportText.push(names(data(k))+"   "+m.y.map((name,i)=>name+" Δ "+differences[i]).join("  ·  "));
          }
        }
        if(blind&&(free||s.done||s.certified)) exportText.push(m.z+" "+m.zs[s.v].text);
        if(s.order) exportText.push("✓ 已完成舊版排序",s.order.map(k=>names(data(k))).join(" → "));
        if(scenario){
          if(s.round===undefined||s.last)exportText.push(scenario.prompt);
          if(s.last)exportText.push("上次試驗",planLabel(scenario,s.last),kit.testPlan(scenario,s.last).note);
          if(s.done&&s.round===undefined)exportText.push(planLabel(scenario,s.settings),kit.testPlan(scenario,s.settings).note);
        }
        if(s.certified)exportText.push(heading,exercise.lead);
        if((s.done||s.certified)&&!board) exportText.push(m.why);
        const saveLink=link(head,"chip","下載紀錄","data:text/plain;charset=utf-8,"+encodeURIComponent(exportText.join("\n")));
        saveLink.download=m.id+"-"+mode+(board?"-board":"")+".txt";
        if(board||ideas||s.certified)updateFile(saveLink,exportText);
        const list=el("div","records",bottom);
        const table=el("table","",list), th=el("tr","",el("thead","",table));
        table.setAttribute("aria-label","量測紀錄");
        for(const t of ["#",m.x,...(dual?[m.z]:[]),...m.y,"基準"]) el("th","",th,t).scope="col";
        const body=el("tbody","",table);
        s.rows.slice().reverse().forEach((k,i)=>{
          const d=data(k),line=el("tr","",body),cell=el("td","",line);
          const canPick=selectRows;
          const active=s.opened?s.evidence.includes(k):canPick?s.pick.includes(k):k===cursor;
          if(active)line.className="selected";
          if(!s.done||s.certified) {
            const pos=s.pick.indexOf(k);
            const b=button(cell,"chip",canPick?(pos>=0?"✓ "+(pos+1):"+"):"↶ "+(s.rows.length-i),()=>play(k),"row-"+k);
            const action=canPick?(pos<0?"選取":"清除選取"):"回看";
            b.setAttribute("aria-label",b.textContent+" · "+action+" · "+print(d));pressed(b,active);
          } else cell.textContent=String(s.rows.length-i);
          el("td","",line,m.xs[d.i].text);
          if(dual)el("td","",line,m.zs[d.j].text);
          d.values.forEach(v=>el("td","reading-value",line,v));
          const b=button(el("td","",line),"chip fix-reading",s.reference===k?"●":"○",()=>hold(k),"reference-"+k);
          b.setAttribute("aria-label","基準 #"+(s.rows.length-i)+" · "+names(d));pressed(b,s.reference===k);
        });
        list.scrollTop=scroll.top;list.scrollLeft=scroll.left;
      }
      if(embedded&&application)relay({round:s.round??0,solved:!!s.done&&!!s.certified,view});
      if(previous&&document.activeElement?.dataset.action!==previous)focus(previous);
    }
    paint();
    if(borrowed)commit();
  }
  // Only a catalogue needs all subjects at once. Keep grading synchronous:
  // never open a lesson, restore progress or save anything until its own
  // instrument has registered. All filenames come from our case table.
  const family={B:"consequence",E:"consequence",P:"pair",T:"pair",D:"anchor",R:"anchor",S:"projection"};
  // Hands-on progress is replayed by the instrument that produced it.
  // Without any saved record the list can open from the names alone.
  function hasStudioRecord(){
    try{
      for(let i=0;i<localStorage.length;i++)if(localStorage.key(i).startsWith("probe-studio-v"))return true;
    }catch{ /* Storage is blocked. This tab's own records are checked below. */ }
    return Array.from(cases.keys()).some(id=>kit.studio.raw(id)!=null);
  }
  function pendingModules(m,kind){
    const files=new Set(),S=kit.studio,M=kit.measure;
    if(kind==="list"&&hasStudioRecord())kind="studio";
    if(["list","parts","data"].includes(kind)){
      if(!S.outline&&S.labs.size!==cases.size)files.add("studio-index");
      if(!S.firstLook)files.add("inspector");
      if(kind!=="data")return files;
    }
    const all=kind==="catalogue";
    if(all||kind==="studio"){
      if(S.labs.size!==cases.size)for(const id of cases.keys()){
        if(!S.labs.has(id))files.add(M.source(id).team+"-studio");
      }
      if(!window.PhysicsLabVolumes||S.labs.size!==cases.size)files.add("instruments");
      if(!S.mount)files.add("studio-view");
      if(!S.inspect)files.add("inspector");
    }
    if(all||["meter","challenge","data"].includes(kind)){
      if(M.questions?.size!==cases.size)files.add("measure-questions");
      for(const row of m?[m]:cases.values()){
        const id=row.id;
        if(!kit.art.scenes.has(id))files.add(M.source(id).team+"-scene");
        if(kind!=="meter"&&C&&!C.has(row))files.add(family[row.kind]+"-"+M.source(id).team);
      }
    }
    return files;
  }
  // A host that needs the full synchronous API after a deep link can await
  // prepareCatalogue() once. Normally only prepare the selected experiment.
  function prepare(m,kind){
    const files=pendingModules(m,kind);
    if(!files.size)return null;
    const request=name=>kit.spatial.load("js/missions/"+name+".js",
      ()=>!pendingModules(m,kind).has(name));
    // Replay metadata decorates the models in all three studio scripts.
    // Always wait for them before evaluating instruments.js.
    const instruments=files.delete("instruments");
    return Promise.all(Array.from(files,request)).then(()=>{
      if(instruments)return request("instruments");
    }).then(()=>{
      const missing=pendingModules(m,kind);
      if(missing.size)throw Error("incomplete lesson modules "+[...missing]);
    }).catch(e=>{
      // Offline, a student may have stored the instruments of an earlier
      // lesson but never the names. The full definitions can replace them.
      if(!pendingModules(m,kind).has("studio-index"))throw e;
      return Promise.resolve(prepare(null,"studio")).then(()=>{
        if(pendingModules(m,kind).size)throw e;
      });
    });
  }
  kit.measure.prepare=(m,meterOnly)=>prepare(m,meterOnly===true?"meter":"challenge")||Promise.resolve();
  kit.prepareCatalogue=()=>prepare(null,"catalogue")||Promise.resolve();
  function route() {
    const practice=carry;carry=null;
    cleanup?.();cleanup=null;kit.art.stop();
    live.textContent="";
    const hash=location.hash;
    const [id,part,activity,station]=hash.slice(1).split("/");
    const m=cases.get(id);
    const mode=["challenge","teach"].includes(part)?part:"try";
    const view=unwrittenView??new URLSearchParams(location.search).get("view");
    if(!m&&location.protocol!=="file:"&&/^\?view=(3d|2d|chart)$/.test(location.search)){
      rememberView("");
    }
    lang.href=(ja?"../":"ja/")+"missions.html"+(m&&["3d","2d","chart"].includes(view)?"?view="+view:"")+(m||id==="measurements"||id==="parts"||id==="field"?location.hash:"#list");
    // Use the concise target language already in each localized header.
    // Keep the script name in the tooltip instead of wrapping the brand.
    lang.title=ja?"\u7e41\u9ad4\u4e2d\u6587":"\u65e5\u672c\u8a9e";
    lang.lang=ja?"zh-Hant":"ja";
    root.replaceChildren();
    const board=m&&mode!=="try"&&activity==="board"&&B.index.has(id);
    const field=id==="field"||m&&(part==="transfer"||part==="teach-field");
    const studio=m&&["studio","demo","parts"].includes(part);
    const dependencies=field?null:prepare(m,!m?(id==="measurements"?"data":id==="parts"?"parts":"list"):
      studio?"studio":board||mode==="try"?"meter":"challenge");
    const pending=[];
    if(board&&!B.jobs.has(id))pending.push(m);
    const classroom=id==="measurements"&&part==="teach";
    const applied=id==="measurements"&&(classroom?activity:part)==="apply";
    if(id==="measurements"&&!classroom&&!applied)for(const c of cases.values()){
      if(B.index.has(c.id)&&!B.jobs.has(c.id)&&priorBoard(c)?.rows?.length)pending.push(c);
    }
    function openBoard(){
      start(m,mode,true,teacherNode(),practice);
    }
    function teacherNode(){
      return mode==="teach"&&["1","2","3"].includes(station)?Number(station):0;
    }
    if(dependencies||pending.length){
      let disposed=false;
      cleanup=()=>{disposed=true;};
      el("p","field-wait",root,"正在準備器材…").setAttribute("role","status");
      const active=()=>!disposed&&hash===location.hash;
      const reopen=()=>{if(active()){carry=practice;route();}};
      Promise.all([dependencies,...pending.map(B.prepare)]).then(reopen,e=>{
        if(!active())return;
        console.error(e);
        root.replaceChildren();
        if(!board&&!dependencies)library(false);
        const error=el("div","warning",null);
        error.setAttribute("role","alert");
        el("p","",error,dependencies?"器材未能載入。請檢查網路或重新下載離線內容。":
          "解圖工具載入失敗，圖解紀錄仍保留在原處。");
        button(error,"chip","重新載入",reopen,"retry-lesson");
        if(board)link(error,"link","讀數驗證","#"+id+"/"+mode);
        else if(m)link(error,"link","回到實作","#list");
        root.prepend(error);
      });
    }else if(board)openBoard();
    else if(field){
      let disposed=false,leave;
      cleanup=()=>{disposed=true;leave?.();};
      const setup={root,live,el,button,link,lesson,modes,switcher,route,storageWarning};
      const state=el("p","field-wait",root,"正在準備器材…");
      state.setAttribute("role","status");
      kit.spatial.load("js/missions/field.js",()=>kit.fieldwork?.prepare).then(()=>{
        if(!disposed&&hash===location.hash)return kit.fieldwork.prepare(m);
      }).then(()=>{
        if(disposed||hash!==location.hash)return;
        root.replaceChildren();
        leave=m?kit.fieldwork.open(setup,id,part==="teach-field"):kit.fieldwork.library(setup);
      }).catch(e=>{
        if(disposed||hash!==location.hash)return;
        console.error(e);
        root.replaceChildren();
        el("p","warning",root,"器材未能載入。請檢查網路或重新下載離線內容。").setAttribute("role","alert");
        button(root,"chip","重新載入",route,"retry-lesson");
        link(root,"link","回到實作","#list");
      });
    }else if(m && part==="parts" && kit.studio.labs.has(id)){
      cleanup=kit.studio.inspect({root,live,info:lesson.get(id),spec:kit.studio.labs.get(id),el,button,link});
    }else if(m && (part==="studio"||part==="demo") && kit.studio.labs.has(id)){
      cleanup=kit.studio.mount({root,live,info:lesson.get(id),spec:kit.studio.labs.get(id),
        teacher:part==="demo",el,button,link,route,modes,challenge,storageWarning,remember,fieldOffer});
    }else if(m&&mode!=="try"&&kit.applicationKind(m)&&!C?.has(m)){
      // A failed script request must never open a weaker grader or overwrite
      // a newer two-stage record with a measurement-only attempt.
      el("p","warning",root,"應用器材未能載入。你的量測和解圖紀錄仍在原處。");
      button(root,"chip","重新載入",()=>location.reload(),"retry-application");
      link(root,"link","圖解挑戰","#"+m.id+"/"+mode+"/board");
    }else if(m)start(m,mode,false,activity==="apply"&&C?.has(m)?teacherNode():0);else library(id!=="measurements",id==="parts",classroom,applied);
    root.focus({preventScroll:true});window.scrollTo(0,0);
    if(!dependencies&&!pending.length&&!m&&id!=="parts"&&id!=="field")restorePosition((classroom?"teach":id==="measurements"?"data":"studio")+(applied?"-apply":""));
  }
  function restorePosition(kind){
    if(resume){
      const a=resume.kind===kind&&Array.from(root.querySelectorAll(resume.pin?".atlas-pins a":".specimen a")).find(x=>x.getAttribute("href")===resume.href);
      if(a){
        window.scrollTo(0,resume.y);
        const target=resume.look?a.closest(".specimen").querySelector(".first-look")||a:a;
        target.focus({preventScroll:true});
        if(target.getBoundingClientRect().bottom<0||target.getBoundingClientRect().top>innerHeight)target.scrollIntoView({block:"center"});
      }
      resume=null;
    }
  }
  window.addEventListener("hashchange",route);
  window.addEventListener("keydown",e=>{
    if(e.key==="Escape"&&!e.defaultPrevented&&html.classList.contains("inside-lesson")&&!document.querySelector("dialog[open]")){
      e.preventDefault();
      parent.postMessage({type:"bench-state",id:location.hash.slice(1).split("/")[0],close:true},location.origin);
    }
  });
  window.addEventListener("pagehide",()=>{cleanup?.();cleanup=null;kit.art.stop();});
  window.addEventListener("pageshow",e=>{if(e.persisted)route();});
  route();
})(window.ProbeLab);
