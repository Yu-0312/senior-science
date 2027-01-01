/* Optional filters and shortcuts. The self-study links still work with scripts off. */
(function(){
  "use strict";
  const controls=document.getElementById("catalog-filter");
  if(!controls)return;
  const search=controls.querySelector("input"),select=controls.querySelector("select");
  const count=controls.querySelector("[role=status]");
  const nav=document.getElementById("catalog-roles");
  const intro=document.querySelector(".all-experiments .license-lead");
  const initial=intro?.textContent;
  const back=document.createElement("a");
  back.className="catalog-back";
  back.href="#catalog-filter";
  back.textContent="絞り込みに戻る";
  back.hidden=true;
  back.onclick=e=>{
    e.preventDefault();search.focus({preventScroll:true});
    (nav&&!nav.hidden?nav:controls).scrollIntoView({block:"start"});
  };
  if(window.IntersectionObserver){
    document.body.append(back);
    new IntersectionObserver(([entry])=>{
      back.hidden=entry.isIntersecting||entry.boundingClientRect.bottom>0;
    },{rootMargin:"200px 0px 0px"}).observe(controls);
  }
  const boards=window.PhysicsInquiryIndex,apps=window.PhysicsApplicationIndex;
  const enhance=!!(nav&&boards?.size&&apps?.size);
  const normalize=s=>s.normalize("NFKC").toLowerCase().replace(/\s/g,"");
  const build=document.currentScript?.src?new URL(document.currentScript.src).search:"";
  const atlas=source=>new Map([...source?.keys()||[]].map((key,i)=>[key,i]));
  const indexes={inquiry:atlas(boards),applications:atlas(apps)};
  const scope=document.documentElement.lang==="ja"?"../":"";
  function artwork(parent,id,folder){
    const i=indexes[folder].get(id);
    if(i===undefined)return;
    const frame=document.createElement("span");
    frame.className="catalog-plot";
    const img=document.createElement("img");
    img.alt="";img.loading="lazy";img.decoding="async";
    img.width=1600;img.height=640;
    img.style.left=-(i%5)*100+"%";
    img.style.top=-Math.floor(i%20/5)*100+"%";
    img.onerror=()=>frame.remove();
    img.src=scope+"icons/"+folder+"/set-"+Math.floor(i/20)+".webp"+build;
    frame.append(img);
    parent.prepend(frame);
  }
  const groups=Array.from(document.querySelectorAll(".catalog-unit"),section=>{
    const title=section.querySelector("h2").firstChild.textContent;
    return {section,rows:Array.from(section.querySelectorAll("li"),item=>{
      const {id,no}=item.dataset;
      const label=item.querySelector(".experiment-entry strong")?.textContent||id;
      const board=boards?.get(id),app=apps?.get(id);
      const base=normalize(id+" "+no+" "+title+" "+item.textContent);
      const lesson=window.PhysicsBoardPreview?.(id);
      const extra=normalize([...(board||[]),...(app||[]),...(lesson?.full||[])].join(" "));
      return {item,id,label,base,extra,board,app};
    })};
  });
  const total=groups.reduce((n,g)=>n+g.rows.length,0);
  const action=(root,href,label,title,style="")=>{
    const a=document.createElement("a");
    a.href=href;a.textContent=label;
    if(style)a.className=style;
    if(title)a.setAttribute("aria-label",title+" · "+label);
    root.append(a);
    return a;
  };
  function branch(row,mode){
    const {id,label,item,board,app}=row;
    const original=item.querySelector(".entry-actions");
    if(!original||!board)return;
    const old=item.querySelector(".catalog-branch");
    const show=mode!=="study";
    original.hidden=show;
    if(!show){old?.remove();return;}
    if(old?.dataset.mode===mode)return;
    const panel=document.createElement("div");
    panel.className="catalog-branch";
    panel.dataset.mode=mode;
    const url="missions.html#"+id+"/";
    if(mode==="challenge"){
      for(const [name,task,slug] of [["図で解く",board[0],"challenge/board"],["測定結果を使う",app?.[0],"challenge"]]){
        if(!task)continue;
        const go=action(panel,url+slug,task,label+" · "+name,"catalog-direct");
        const b=document.createElement("b");b.textContent=name;go.prepend(b);
        artwork(go,id,slug==="challenge"?"applications":"inquiry");
      }
    }else{
      const group=(name,title,targets,lesson)=>{
        const section=document.createElement("div");
        const heading=document.createElement("strong");
        heading.textContent=title;
        const b=document.createElement("b");b.textContent=name;heading.prepend(b);
        section.append(heading);
        const links=document.createElement("div");
        links.className="catalog-jumps";
        links.classList.toggle("named",lesson==="apply");
        if(lesson==="board"&&window.PhysicsBoardPreview?.(id)){
          const axes=document.createElement("small");
          axes.className="board-setup";axes.textContent=PhysicsBoardPreview(id).axes;
          section.append(axes);
        }
        for(const [k,text] of targets.entries()){
          const link=action(links,url+"teach/"+lesson+"/"+(k+1),text,label+" · "+name);
          if(lesson==="board")window.PhysicsBoardLabel?.(link,id,k);
        }
        section.append(links);panel.append(section);
      };
      const shortcuts=document.createElement("div");
      shortcuts.className="catalog-shortcuts";
      action(shortcuts,"index.html#"+id+"?teach=1","授業で実演",label,"catalog-direct");
      const first=item.dataset.observation;
      if(first)action(shortcuts,"missions.html?view=2d#"+id+"/demo/"+first,"2つの場面で実演",label,"catalog-direct catalog-pair");
      panel.append(shortcuts);
      group("図で解く",board[0],["1 回目","比較元","図で解く"],"board");
      if(app)group("測定結果を使う",app[0],app.slice(1),"apply");
      if(id==="photoelectric")action(panel,"index.html#photoelectric?threshold=dark&teach=1","Threshold · 光電効果",label,"catalog-direct");
    }
    if(old)old.replaceWith(panel);else original.after(panel);
  }
  let mode="study";
  function filter(){
    const words=search.value.normalize("NFKC").trim().toLowerCase().split(/\s+/).filter(Boolean);
    let found=0;
    for(const {section,rows} of groups){
      const active=!select.value||section.dataset.unit===select.value;
      let n=0;
      for(const row of rows){
        const {item,base,extra}=row;
        item.hidden=!active||!words.every(t=>base.includes(t)||(mode!=="study"&&extra.includes(t)));
        if(!item.hidden){
          n++;
          if(enhance)branch(row,mode);
        }
      }
      section.hidden=!n;found+=n;
    }
    count.textContent=found+" / "+total;
    const empty=document.getElementById("catalog-no-match");
    if(empty)empty.hidden=!!found;
  }
  function role(){
    if(enhance){
      mode=location.hash==="#teach"?"teach":location.hash==="#challenge"?"challenge":"study";
      for(const a of nav.querySelectorAll("a")){
        if(a.hash==="#"+mode)a.setAttribute("aria-current","page");
        else a.removeAttribute("aria-current");
      }
      if(intro)intro.textContent=mode==="teach"?"演示する場面を選ぶと、指定の測定値や装置の設定から始められます。":
        mode==="challenge"?"「図で解く」では考えたことを図に表します。「測定結果を使う」では測定値を別の装置に使います。":initial;
      const prompt=mode==="study"?"名前・器具・番号で検索":"実験名・問題・演示条件を検索";
      search.placeholder=prompt;search.setAttribute("aria-label",prompt);
      nav.hidden=false;
    }
    filter();
  }
  controls.hidden=false;role();
  controls.querySelector("button").onclick=()=>{search.value=select.value="";filter();search.focus();};
  select.addEventListener("change",filter);
  search.addEventListener("input",filter);
  window.addEventListener("hashchange",role);
  window.addEventListener("pageshow",role);
})();
