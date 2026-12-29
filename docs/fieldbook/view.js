"use strict";
const $=id=>document.getElementById(id);
const K=window.ProbeLab,F=K.fieldwork;
const site=window.PhysicsLabSite.siteUrl+"missions.html";
const nodes=["start","near","change","pass"];
const labels=["先預測","初測","只改一項","再驗證"];
const short=matchMedia("(max-width:840px)");
const catalog=K.catalog.map(([id,title,unit,topic],i)=>{
  const lab=F.labs.get(id),number=String(i+1).padStart(3,"0");
  const words=[id,title,lab.title,number,unit,...lab.scenarios.map(s=>s.prompt+" "+s.gesture),
    review[id].decision].join(" ").normalize("NFKC").toLowerCase();
  return {id,title,unit,topic,lab,words,number,volume:F.hasSpace(id)};
});
const all=new Map(catalog.map(r=>[r.id,r]));
// Clone the empty document once, before inserting the first drawing. A
// saved lesson includes only the ordered IDs and selected scenario numbers.
const source=document.documentElement.cloneNode(true);
const lessonMeta='meta[name="lesson"]';
const queue=[];
try{
  const rows=JSON.parse(document.querySelector(lessonMeta).content||"[]");
  for(const [id,v] of rows){
    if(all.has(id)&&[0,1,2].includes(v)&&!queue.some(r=>r.id===id&&r.v===v))queue.push({id,v});
  }
}catch{queue.length=0;}
function nextLesson(){
  const i=queue.findIndex(active);
  return i<0?null:queue[i+1];
}
function labelNext(){set("next",index===3?nextLesson()?"接著講下一題 ›":"再講一次":"下一步 ›");}
const live={row:null,v:0,spec:null,g:null,ref:null,pick:null,sent:false};
let index=0,frame=0,filtered=[],activeMenu=null;
function el(type,parent,text,cls){
  const e=document.createElement(type);
  if(cls)e.className=cls;
  if(text!=null)e.textContent=text;
  parent.appendChild(e);
  return e;
}
function set(id,text){$(id).textContent=text;}
function button(parent,text,handler){
  const b=el("button",parent,text);
  b.onclick=handler;
  return b;
}
function selectButton(children,index){
  for(const [i,n] of Array.from(children).entries()){
    if(i===index)n.setAttribute("aria-current","true");
    else n.removeAttribute("aria-current");
  }
}
function student(id,v){return site+"#"+id+"/transfer/"+(v+1);}
function current(){return {id:live.row.id,v:live.v};}
function number(row,v){return row.number+" · "+(v+1);}
function active(item){return item.id===live.row.id&&item.v===live.v;}
function stop(){
  cancelAnimationFrame(frame);frame=0;
  set("play",+$("clock").value===1000?"重播":"播放");
}
/* CAMERA */
function links(){
  const {row,v}=live;
  $("teacher").href=site+($("solid").hidden?"":"?view=3d")+"#"+row.id+"/teach-field/"+(v+1)+"/"+nodes[index];
}
for(const id of ["flat","model"]){
  $(id).addEventListener("click",links);
}
function render(t){
  const {row,v,spec,pick,sent}=live;
  const q=K.inputs(spec,pick);
  const reading=F.label(spec,pick);
  const svg=$("scene");
  K.art.paint(svg,()=>spec.draw(K.art.tools,q,sent,t));
  svg.setAttribute("aria-label",row.lab.title+" · "+reading);
  if(row.volume){
    const controls=new Map(spec.axes.map((axis,i)=>["a"+i,{index:i,label:axis.label,kind:"drag",apply:true}]));
    projection.update("field-"+row.id,{state:{base:{v,q,sent,t},prior:[]},controls,reading});
  }
  $("clock").value=Math.round(t*1000);
  set("time",spec.motion.labels[t<.28?0:t<.78?1:2]);
}
function replay(){
  if(frame){stop();return;}
  const {ms}=live.spec.motion;
  const n=Number($("clock").value);
  const start=performance.now()-(n===1000?0:n*.001*ms);
  set("play","暫停");
  const tick=now=>{
    const t=Math.max(0,Math.min(1,(now-start)/ms));
    render(t);
    if(t<1)frame=requestAnimationFrame(tick);else stop();
  };
  frame=requestAnimationFrame(tick);
}
$("clock").oninput=()=>{stop();render(+$("clock").value/1000);};
$("play").onclick=replay;
function show(i){
  stop();
  projection.hideNotes();
  const {spec,g,ref}=live;
  index=i;
  live.pick=i===0?F.initial(spec):i===1?ref.near:ref.pass;
  live.sent=i===1||i===3;
  set("ask",g.ask[i]);
  const slots=F.label(spec,live.pick);
  const axis=spec.axes[ref.axis];
  const diff=axis.label+"　"+axis.steps[ref.near[ref.axis]].text+" → "+axis.steps[ref.pass[ref.axis]].text;
  const result=live.sent?K.testPlan(spec,live.pick).note:"";
  set("read",i===2?diff:slots+(result?"　"+result:""));
  set("place","0"+(i+1)+" / 04");
  $("strip").hidden=!live.sent;
  $("back").disabled=i===0;
  labelNext();
  selectButton($("nodes").children,i);
  render(1);
  stop();
  links();
}
$("back").onclick=()=>show(Math.max(0,index-1));
$("next").onclick=()=>{
  const item=index===3&&nextLesson();
  if(item)choose(all.get(item.id),item.v,true);
  else show((index+1)%4);
};
labels.forEach((txt,i)=>{
  const b=button($("nodes"),null,()=>show(i));
  el("small",b,"0"+(i+1));
  el("span",b,txt);
});
function compare(row,v){
  const r=review[row.id],other=all.get(r.neighbor);
  const box=$("contrast");
  box.replaceChildren();
  for(const item of [row,other]){
    const section=el("section",box);
    el("strong",section,item.number+"　"+item.title);
    el("b",section,item.lab.title);
    el("p",section,review[item.id].gesture);
    el("p",section,review[item.id].decision);
  }
  set("other","切到「"+other.title+"」 →");
  $("other").onclick=()=>choose(other,v,true);
  const data=audit[row.id][v];
  const metric=(kind,[n,c])=>kind+(c?"共 "+c+" 次變更，其中 "+n+" 次達標（"+(100*n/c).toFixed(2)+"%）。":"未改變設定。");
  set("sample",metric("點按",data.tap)+metric("拖曳",data.drag)+"已驗證一條使用 "+data.moves+" 次操作的可行路徑。");
}
function choose(row,v=0,scroll=false){
  if(!row)return;
  const {id,lab,volume}=row;
  const spec=lab.scenarios[v];
  const g=F.guides.get(id)(v);
  Object.assign(live,{row,v,spec,g,ref:F.pair(spec)});
  set("unit",row.number+"　/　"+row.unit+"　/　"+row.title);
  set("name",lab.title);set("goal",spec.prompt);set("data",g.data);
  set("gesture",spec.gesture);set("why",spec.why);set("risk",review[id].risk);
  set("qr-name",lab.title+" · 情境 "+(v+1));
  if(document.body.classList.contains("show-qr"))$("qr-toggle").click();
  $("facts").open=$("audit").open=false;
  $("right").scrollTop=0;
  if(!volume&&!$("solid").hidden)$("flat").click();
  $("model").hidden=!volume;
  $("student").href=student(id,v);
  $("code").innerHTML=window.PhysicsLabQR.svg($("student").href);
  compare(row,v);
  selectButton($("variants").children,v);
  if(activeMenu)activeMenu.removeAttribute("aria-current");
  activeMenu=$("menu").querySelector('[data-id="'+id+'"]');
  if(activeMenu)activeMenu.setAttribute("aria-current","true");
  updateQueue();
  show(0);
  if(scroll){
    browse(false);
    window.scrollTo({top:0,behavior:"instant"});
    $("name").tabIndex=-1;
    $("name").focus({preventScroll:true});
  }
}
for(let i=0;i<3;i++)button($("variants"),"情境 "+(i+1),()=>choose(live.row,i));

function filter(){
  const query=$("q").value.trim().normalize("NFKC").toLowerCase().split(/\s+/);
  const unit=$("unit-filter").value;
  filtered=catalog.filter(r=>(!unit||unit===r.unit)&&query.every(w=>r.words.includes(w)));
  const box=$("menu");box.replaceChildren();activeMenu=null;
  for(const r of filtered){
    const b=button(box,null,()=>choose(r,0,true));
    b.dataset.id=r.id;
    el("small",b,r.number);el("b",b,r.lab.title);el("span",b,r.title);
    if(r.id===live.row?.id){activeMenu=b;b.setAttribute("aria-current","true");}
  }
  if(!filtered.length)el("p",box,"沒有符合的題目，請換個關鍵字或清除條件。");
  set("count",filtered.length+" / "+catalog.length+" 個實驗");
}
for(const unit of new Set(catalog.map(r=>r.unit)))el("option",$("unit-filter"),unit);
$("q").oninput=$("unit-filter").onchange=filter;
$("clear").onclick=()=>{$("q").value=$("unit-filter").value="";filter();$("q").focus();};
$("q").onkeydown=e=>{if(!e.isComposing&&e.key==="Enter"&&filtered.length)choose(filtered[0],0,true);};
function browse(on){
  document.body.classList.toggle("browse",on);
  $("drawer").setAttribute("aria-expanded",String(on));
  set("drawer",on?"回題目":"目錄");
  if(on&&activeMenu)activeMenu.scrollIntoView({block:"nearest"});
}
$("drawer").onclick=()=>browse(!document.body.classList.contains("browse"));
short.addEventListener("change",()=>browse(false));
function updateQueue(){
  const present=queue.some(active);
  $("add").setAttribute("aria-pressed",String(present));
  set("add",present?"移出清單":"加入清單");
  set("choose",queue.length?"清單 "+queue.length:"選題清單");
  $("save-lesson").disabled=$("paper-queue").disabled=!queue.length;
  $("choose").classList.toggle("has-lesson",queue.length>0);
  set("saved","");
  labelNext();
}
function arrange(next){
  const list=$("order");
  list.replaceChildren();
  if(!queue.length)el("p",list,"清單還是空的。從題目旁的「加入清單」開始。");
  for(const [i,item] of queue.entries()){
    const r=all.get(item.id);
    const li=el("li",list);
    const name=number(r,item.v)+"　"+r.lab.title;
    button(li,name,()=>{$("queue").close();choose(r,item.v,true);});
    const tools=el("div",li,null,"stepper");
    function move(by){
      const j=i+by;
      if(j<0||j>=queue.length)return;
      [queue[i],queue[j]]=[queue[j],queue[i]];arrange(j);
    }
    const up=button(tools,"↑",()=>move(-1)),down=button(tools,"↓",()=>move(1));
    up.setAttribute("aria-label","↑ 上移 "+name);down.setAttribute("aria-label","↓ 下移 "+name);
    up.disabled=i===0;down.disabled=i===queue.length-1;
    button(tools,"移除",()=>{queue.splice(i,1);arrange(Math.min(i,queue.length-1));})
      .setAttribute("aria-label","移除 "+name);
  }
  updateQueue();
  if(Number.isInteger(next))(list.children[next]?.firstChild||$("queue").querySelector(".cancel")).focus();
}
$("add").onclick=()=>{
  const i=queue.findIndex(active);
  if(i===-1)queue.push(current());else queue.splice(i,1);
  updateQueue();
};
$("choose").onclick=()=>{arrange();$("queue").showModal();};
$("save-lesson").onclick=()=>{
  if(!queue.length)return;
  source.querySelector(lessonMeta).content=JSON.stringify(queue.map(item=>[item.id,item.v]));
  const file=new Blob(["<!doctype html>\n",source.outerHTML],{type:"text/html;charset=utf-8"});
  const a=document.createElement("a");
  a.href=URL.createObjectURL(file);
  a.download="教師備課簿-"+all.get(queue[0].id).number+"起-"+queue.length+"題.html";
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(()=>URL.revokeObjectURL(a.href),30000);
  set("saved","已準備 "+queue.length+" 題。請在瀏覽器的下載項目確認檔案。");
};
for(const close of document.querySelectorAll(".cancel"))close.onclick=()=>close.closest("dialog").close();

// Keep the student handout separate from the teacher's answers and the
// currently displayed stage. The QR code always opens the selected scenario.
function card(parent,{id,v}){
  const r=all.get(id),spec=r.lab.scenarios[v],guide=F.guides.get(id)(v);
  const box=el("section",parent,null,"sheet");
  box.dataset.id=id;box.dataset.scenario=v+1;
  const label=el("div",box,null,"sheet-label");
  el("b",label,"物理實驗室　/　"+r.number+"　"+r.title);
  el("span",label,"情境 "+(v+1)+"　  姓名 __________________");
  const grid=el("div",box,null,"sheet-grid");
  const left=el("div",grid);
  el("h2",left,r.lab.title);
  el("p",left,spec.prompt);
  const read=el("p",left);
  el("strong",read,"讀圖　");read.append(guide.data);
  const start=el("p",left);
  el("strong",start,"動手　");start.append(spec.gesture);
  const right=el("div",grid);
  const svg=document.createElementNS("http://www.w3.org/2000/svg","svg");
  svg.setAttribute("viewBox","0 0 480 200");svg.setAttribute("class","paper-scene");
  svg.setAttribute("aria-label",r.lab.title);svg.setAttribute("role","img");
  right.append(svg);
  K.art.paint(svg,()=>spec.draw(K.art.tools,K.inputs(spec,F.initial(spec)),false,0));
  const enter=el("a",right);
  enter.href=student(id,v);enter.target="_blank";enter.rel="noopener";
  const mark=el("div",enter);
  mark.innerHTML=window.PhysicsLabQR.svg(enter.href);
  const info=el("span",enter);
  el("b",info,"開啟學生實驗 ↗");el("small",info,"掃碼或點按進入情境 "+(v+1));
  const write=el("div",box,null,"write");
  el("p",write,guide.ask[0]);
  el("div",write,"我預測");
  el("div",write,"我的理由是");
  el("div",write,"試一次後，我觀察到");
  el("div",write,"再改一個條件，我發現");
}
let selection=null;
function renderSheets(rows){
  const pages=$("pages");pages.replaceChildren();
  let page;
  rows.forEach((r,i)=>{
    if(i%2===0)page=el("div",pages,null,"paper");
    card(page,r);
  });
}
function print(rows){
  if(!rows.length)return;
  for(const dialog of document.querySelectorAll("dialog[open]"))dialog.close();
  selection=rows;
  renderSheets(rows);
  window.print();
}
$("print").onclick=()=>{
  set("chosen","列印清單（"+queue.length+" 題）");
  $("chosen").disabled=!queue.length;
  set("filtered","列印篩選結果（"+filtered.length+" 題 · 情境 "+(live.v+1)+"）");
  $("filtered").disabled=!filtered.length;
  $("print-options").showModal();
};
$("one").onclick=()=>print([current()]);
$("chosen").onclick=$("paper-queue").onclick=()=>print(queue.slice());
$("filtered").onclick=()=>print(filtered.map(r=>({id:r.id,v:live.v})));
window.addEventListener("beforeprint",()=>{if(!selection)renderSheets([current()]);});
window.addEventListener("afterprint",()=>{selection=null;$("pages").replaceChildren();});
window.addEventListener("keydown",e=>{
  if(e.isComposing||e.ctrlKey||e.metaKey||e.altKey||e.defaultPrevented||document.querySelector("dialog[open]")||
    e.target.closest("input,select,textarea,[contenteditable]"))return;
  if(e.key==="Escape"){
    if(document.body.classList.contains("show-qr"))$("qr-toggle").click();
    else if(document.body.classList.contains("projecting"))$("present").click();
    else browse(false);
    return;
  }
  if(document.body.classList.contains("browse"))return;
  let target={f:"present",F:"present",PageUp:"back",PageDown:"next",v:"model",V:"model"}[e.key];
  if(target==="model"&&!$("solid").hidden)target="flat";
  if(target&&!$(target).hidden){e.preventDefault();$(target).click();}
  else if(/^[1-4]$/.test(e.key)){e.preventDefault();show(+e.key-1);}
});
$("qr-toggle").addEventListener("click",()=>{
  if(!document.body.classList.contains("show-qr"))return;
  $("right").scrollTop=0;
  $("qr").scrollIntoView({block:"nearest"});
  if(matchMedia("(max-width:939px)").matches)$("close-qr").focus({preventScroll:true});
});
$("close-qr").onclick=()=>{
  $("qr-toggle").click();
  $("qr-toggle").focus();
};
$("present").addEventListener("click",()=>browse(false));
filter();
if(queue.length)choose(all.get(queue[0].id),queue[0].v);
else choose(catalog[0]);
browse(false);
