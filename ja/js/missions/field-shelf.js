/* Choose a view before opening an experiment. Apparatus photographs use
   the initial geometry. The diagram shows the student's last reading. */
(function(kit){
  "use strict";
  const F=kit.fieldwork;
  const filters={query:"",topic:"",progress:""};
  let resume=null,solid=true;
  // A teacher can refresh a demonstration and still return to the same
  // class search. Only carry this bookmark until the next gallery visit.
  const bookmark="probe-shelf-v1-"+document.documentElement.lang;
  function restore(){
    try{
      const saved=JSON.parse(sessionStorage.getItem(bookmark));
      if(!saved)return;
      sessionStorage.removeItem(bookmark);
      if(resume||!F.labs.has(saved.resume?.id))return;
      for(const k of Object.keys(filters)){
        if(typeof saved.filters?.[k]==="string")filters[k]=saved.filters[k];
      }
      resume=saved.resume;
      if(typeof saved.solid==="boolean")solid=saved.solid;
    }catch{}
  }
  function library({root,el,link,button,lesson,switcher,live,route}){
    restore();
    document.title="応用実験"+" · "+"立体実験室";
    const items=[];
    for(const [id,info] of lesson){
      const lab=F.labs.get(id);
      if(!lab)continue;
      const data=F.overview(lab),v=data.last;
      const keywords=[info.title,lab.title,info.unit,info.no,String(info.no).padStart(3,"0"),id,
        ...lab.scenarios.map(s=>s.action+" "+s.prompt+" "+s.gesture)].join(" ");
      items.push({lab,info,data,v,words:keywords.normalize("NFKC").toLowerCase()});
    }
    const total=items.reduce((sum,a)=>sum+a.data.n,0);
    const latest=items.reduce((a,b)=>a.data.time>b.data.time?a:b);
    const focus=latest.data.time?latest:items.find(item=>item.lab.id==="photoelectric")||items[0];
    const collection=el("div","field-collection",root);
    const inSpace=item=>solid&&F.hasSpace(item.lab.id);
    const address=(item,teacher)=>(inSpace(item)?"?view=3d":location.search?"missions.html":"")+
      F.linkTo(item.lab.id,item.v,teacher);
    function go(parent,cls,name,item,teacher=false){
      const a=link(parent,cls,name,address(item,teacher));
      a.onclick=e=>{
        if(e.button!==0||e.ctrlKey||e.metaKey||e.altKey||e.shiftKey)return;
        resume={y:scrollY,id:item.lab.id,teacher,feature:a===feature};
        try{sessionStorage.setItem(bookmark,JSON.stringify({resume,filters,solid}));}catch{}
        if(a.search!==location.search&&location.protocol!=="file:"){
          e.preventDefault();
          history.pushState(null,"",a.href);
          route();
        }
      };
      return a;
    }
    const intro=el("section","intro field-hero",collection);
    const text=el("div","",intro);
    el("p","kicker",text,"PHYSICS  /  FIELDWORK");
    el("h1","",text,"応用実験");
    el("p","muted",text,"条件を変えても、同じ考え方で説明できるかな？");
    const tally=el("div","tally",text);
    el("strong","",tally,total+" / "+items.length*3);
    el("span","",tally,"解決した課題");
    const meter=el("progress","",tally);
    meter.max=items.length*3;meter.value=total;
    meter.setAttribute("aria-label","解決した課題");
    const feature=go(intro,"field-feature",null,focus);
    const pic=el("div","field-print",feature);
    const copy=el("div","featured-copy",feature);
    el("span","kicker",copy,latest.data.time?"前回の続き":"この実験から");
    el("strong","",copy,focus.lab.title);
    el("span","launch",copy,focus.lab.scenarios[focus.v].action+" →");
    const links=el("div","shelf",collection);
    switcher(links,"field");
    const tools=el("div","filters",links);
    const query=el("input","",tools);
    query.type="search";query.value=filters.query;
    query.placeholder="問題・操作・現象を検索";
    query.setAttribute("aria-label",query.placeholder);
    function filter(text,items,k){
      const select=el("select","",tools);
      select.setAttribute("aria-label",text);
      el("option","",select,text).value="";
      for(const [val,name] of items)el("option","",select,name).value=val;
      select.value=filters[k];
      if(select.selectedIndex===-1)select.value=filters[k]="";
      select.onchange=()=>{filters[k]=select.value;show();};
      return select;
    }
    const units=new Map();
    for(const {info} of items)units.set(String(info.topic),info.unit);
    const topic=filter("すべての単元",units,"topic");
    const progress=filter("進み具合",[["new","未着手"],["active","挑戦中"],["complete","全3問達成"]],"progress");
    const line=el("div","field-scope",collection);
    const count=el("p","muted",line);
    const views=el("div","field-views",line);
    views.setAttribute("role","group");
    views.setAttribute("aria-label","表示の選択");
    const modelView=button(views,"","3D 装置",()=>setView(true),"preview-model");
    const drawingView=button(views,"","2D 図解",()=>setView(false),"preview-drawing");
    const updateChoice=()=>{
      modelView.setAttribute("aria-pressed",String(solid));
      drawingView.setAttribute("aria-pressed",String(!solid));
      feature.href=address(focus,false);
      pic.replaceChildren();picture(pic,focus);
    };
    function setView(useSolid){
      if(solid===useSolid)return;
      solid=useSolid;updateChoice();show();
    }
    const clear=button(line,"link","絞り込みを解除",()=>{
      query.value=filters.query=topic.value=filters.topic=progress.value=filters.progress="";
      show();query.focus();
    },"field-clear");
    const grid=el("div","field-grid",collection);
    const matches=item=>{
      const {n,time}=item.data;
      if(filters.topic!==""&&String(item.info.topic)!==filters.topic)return false;
      const state=n===3?"complete":time?"active":"new";
      if(filters.progress&&filters.progress!==state)return false;
      return query.value.trim().normalize("NFKC").toLowerCase().split(/\s+/).every(word=>item.words.includes(word));
    };
    const pending=new Map();
    function picture(frame,item){
      function draw(){
        frame.classList.remove("field-still");
        frame.replaceChildren();
        const spec=item.lab.scenarios[item.v],state=item.data.views[item.v].state;
        F.scene(F.diagram(frame),spec,state.pick,F.tested(state));
      }
      if(!inSpace(item)){draw();return;}
      frame.classList.add("field-still");
      const img=el("img","",frame);
      img.alt="";img.width=640;img.height=320;img.decoding="async";
      img.onerror=()=>{if(img.isConnected)draw();};
      img.src=window.PhysicsLabSite.artwork(item.lab.id,"",true);
    }
    function paint(frame){
      const data=pending.get(frame);
      if(!data)return;
      picture(frame,data);
      pending.delete(frame);
    }
    const observer=typeof IntersectionObserver!=="function"?null:new IntersectionObserver(entries=>{
      for(const e of entries)if(e.isIntersecting){paint(e.target);observer.unobserve(e.target);}
    },{rootMargin:"480px 0px"});
    function show(){
      observer?.disconnect();pending.clear();
      const cards=items.filter(matches);
      count.textContent=cards.length+" / "+items.length+" · "+"実験ごとに3つの課題。どれからでも始められます。";
      live.textContent=(solid?modelView:drawingView).textContent+" · "+count.textContent;
      clear.hidden=!filters.topic&&!filters.progress&&!filters.query;
      const frag=document.createDocumentFragment();
      for(const item of cards){
        const {lab,info,data,v}=item;
        const article=el("article","field-sample",frag);
        article.dataset.sample=lab.id;
        const action=go(article,"field-open",null,item);
        const top=el("div","",action);
        el("strong","",top,info.title);
        const meta=el("span","",top);
        if(solid)el("b",inSpace(item)?"is-solid":"",meta,inSpace(item)?"3D":"2D");
        meta.append(String(info.no).padStart(3,"0"));
        const photo=el("div","field-print",action);
        pending.set(photo,item);
        if(observer)observer.observe(photo);else paint(photo);
        el("h2","",action,lab.title);
        const end=el("div","field-sample-links",article);
        const status=el("span","",end);
        for(const view of data.views){
          const dot=el("i",view.solved?"done":view.time?"active":"",status);
          dot.setAttribute("aria-hidden","true");
        }
        el("span","",status,data.n+" / 3");
        const teach=go(end,"demo-link","授業の要点",item,true);
        teach.setAttribute("aria-label",lab.title+" · "+"授業の要点");
      }
      if(!cards.length)el("p","",frag,"該当する実験がありません。別の言葉で検索してください。");
      grid.replaceChildren(frag);
    }
    query.oninput=()=>{filters.query=query.value;show();};
    updateChoice();
    show();
    if(resume){
      const pin=resume;resume=null;
      const card=Array.from(grid.children).find(a=>a.dataset.sample===pin.id);
      if(pin.feature){
        feature.focus({preventScroll:true});
      }else if(card){
        window.scrollTo(0,Number.isFinite(pin.y)?pin.y:0);
        const target=card.querySelector(pin.teacher?".demo-link":".field-open");
        target.focus({preventScroll:true});
        const pos=target.getBoundingClientRect();
        if(pos.bottom<=0||pos.top>=innerHeight)target.scrollIntoView({block:"center"});
      }
    }
    return ()=>observer?.disconnect();
  }
  F.library=library;
})(window.ProbeLab);
