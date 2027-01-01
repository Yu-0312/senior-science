// node tools/build-studio-guide.js <output.html>
// Single-file teacher's edition. Runs the exact same experiments and checkpoints offline.
"use strict";
const fs=require("node:fs"),path=require("node:path");
const out=process.argv[2];
if(!out||!out.endsWith(".html"))throw Error("Supply an output HTML path");
const get=f=>fs.readFileSync(path.resolve(__dirname,"..","js",f+".js"),"utf8");
const scripts=["site-config","qr","vendor/three-lab.min",...["engine","catalog","scene","studio","mech-studio","wave-studio","em-studio","instruments","part-notes",
  "spatial","hardware","focus-solids","mech-solids","wave-solids","em-solids"].map(s=>"missions/"+s)];
const renderer=fs.readFileSync(path.join(__dirname,"studio-guide-view.js"),"utf8");
const license=fs.readFileSync(path.join(__dirname,"../js/vendor/three.LICENSE.txt"),"utf8").replaceAll("&","&amp;").replaceAll("<","&lt;");
const sources=scripts.map(name=>get(name).replace(/<\/script/gi,"<\\/script")).join("\n;\n");
const doc=`<!doctype html>
<html lang="zh-Hant"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>動手實作｜備課索引</title>
<style>
*{box-sizing:border-box}
body{background:#edf2f6;color:#102134;margin:0;font:16px/1.56 system-ui,sans-serif}
.material-library{position:absolute;inset:0;pointer-events:none;overflow:hidden}
header{padding:18px max(4%,calc(50vw - 620px));background:#0d1b2c;color:white;display:flex;align-items:center;gap:18px;flex-wrap:wrap}
header span{font-weight:650;letter-spacing:.15em;color:#75efcf;font-size:.82rem}
h1,h2,h3,p{margin:.3em 0}
h1{font-size:1.25rem}
h2{font-size:clamp(1.42rem,3vw,1.95rem)}
h3{font-size:1.12rem}
main{width:min(94%,1240px);margin:24px auto;display:grid;gap:20px;grid-template-columns:minmax(244px,1fr) minmax(0,2.8fr);align-items:start}
section,aside{background:#fff;padding:20px;border:1px solid #d4e1eb;border-radius:18px}
aside{position:sticky;top:14px;max-height:calc(100dvh - 36px);display:flex;flex-direction:column;gap:10px}
article,aside,.grid>div{min-width:0}
input,select,button,a{font:inherit;color:inherit;padding:9px 12px;background:white;border:1px solid #9eafbf;border-radius:10px;min-height:44px}
input,select{width:100%}
:focus-visible{outline:3px solid #007588;outline-offset:2px}
button,a{cursor:pointer;text-align:left}
button:hover,a:hover{border-color:#087c7a}
button:disabled{opacity:.42;cursor:auto}
button[aria-current=true],.primary{background:#0c5362;color:white;border-color:#0c5362}
a{text-decoration:none;color:#0a5868;display:inline-flex;align-items:center;justify-content:center;font-weight:600}
small{display:block;opacity:.82}
#menu{overflow:auto;overscroll-behavior:contain;display:grid;grid-template-columns:minmax(0,1fr);gap:6px}
#menu button{border-color:transparent}
#menu button:not([aria-current=true]){background:#f0f5f8}
#menu button:hover{border-color:#318b91}
#count,#unit,.sub{color:#50657c;font-size:.92rem}
#unit{color:#126763;font-weight:650}
.grid{display:grid;gap:18px;grid-template-columns:minmax(0,1fr) 204px;align-items:start;margin-top:18px}
#scene{width:100%;display:block;border-radius:12px;stroke-linecap:round;stroke-linejoin:round;background:#0b1624;font-weight:600}
#read{font-weight:700;color:#006759;min-height:44px;padding:9px 0;overflow-wrap:anywhere}
.qr{border:1px solid #d4e1eb;border-radius:12px;padding:10px;text-align:center}
#code svg{display:block;width:100%;max-width:210px;margin:auto}
#student{font-size:.93rem;width:100%}
#nodes,.row{display:flex;align-items:center;flex-wrap:wrap;gap:8px;margin:8px 0}
#nodes button{font-size:.94rem}
.row{justify-content:space-between}
#take{background:#e9f6f3;border-left:4px solid #178074;padding:11px 15px;border-radius:6px;margin:16px 0}
summary{cursor:pointer;color:#0b5a69;font-weight:700}
details{margin:14px 0}
#steps li{margin-bottom:.33em}
[hidden]{display:none!important}
.switches,#chapters,#angles{display:flex;flex-wrap:wrap;gap:6px;align-items:center}
#chapters{margin:0}
#chapters button,.switches button,#angles button{font-size:.93rem;padding:7px 11px;min-height:40px}
#chapters button[aria-current=true]{background:#e3f8f4;border-color:#178377;color:#004c45;font-weight:700}
.switches{margin-bottom:9px}
.switches span{margin-left:auto;color:#416076;font-size:.88rem}
#solid{position:relative;aspect-ratio:2;background:radial-gradient(ellipse at 55% 40%,#2a435b,#0d1b2c 87%);border-radius:12px;cursor:grab;touch-action:none;overflow:hidden}
#solid:active{cursor:grabbing}
#solid canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
#angles{margin-top:8px}
#angles small{color:#455f78;opacity:1}
#evidence{font-size:1.08rem;color:#093f55;font-weight:650}
pre{font:13px/1.55 ui-monospace,monospace;white-space:pre-wrap;overflow-wrap:anywhere}
#unit{flex:1 1 8em}
#qr-toggle,#reveal,#present{display:none}
@media screen and (min-width:940px) and (min-height:595px){
 #present{display:block}
 body.projecting{background:#0b1624}
 .projecting :where(header,aside,.sub,details,.qr),.projecting #print{display:none}
 .projecting main{display:block;width:100%;margin:0}
 .projecting section{display:grid;grid-template-columns:minmax(0,1fr) clamp(280px,28vw,440px);grid-template-rows:auto auto auto minmax(0,1fr) auto;
   height:100dvh;gap:10px 22px;padding:2vh 2vw;background:#0b1624;color:white;border:none;border-radius:0}
 .projecting :is(.grid,#board){display:contents}
 .projecting #name{grid-column:1;grid-row:1;align-self:center;line-height:1.2;margin:0}
 .projecting .title{grid-column:2;grid-row:1;margin:0}
 .projecting #chapters{grid-column:1;grid-row:2;margin:0}
 .projecting #goal{grid-column:1;grid-row:3;font-size:clamp(16px,1.36vw,24px);line-height:1.5;margin:0}
 .projecting .apparatus{grid-column:1;grid-row:4/6;min-height:0;display:flex;flex-direction:column;justify-content:center}
 .projecting :is(#solid,#scene){flex:1;min-height:0;width:100%;border:1px solid #35465a}
 .projecting #scene{background:#102336}
 .projecting #read{color:#8bf9db;font-size:clamp(16px,1.45vw,24px);padding:5px 0;min-height:0}
 .projecting .control{grid-column:2;grid-row:2/5;display:flex;flex-direction:column;min-height:0}
 .projecting .control .row{margin:0;order:-1}
 .projecting #nodes{overflow:auto;overscroll-behavior:contain;align-content:flex-start}
 .projecting #teacher{order:-1;width:100%}
 .projecting #prompts{grid-column:2;grid-row:5;max-height:35dvh;overflow:auto;padding-top:10px;border-top:1px solid #46617a}
 .projecting :is(#qr-toggle,#reveal){display:inline-flex}
 .projecting #reveal[aria-expanded=false]+#take{display:none}
 .projecting #take{background:#143c42;color:#d8fff4}
 .projecting #evidence{color:#fff;font-size:clamp(16px,1.34vw,21px)}
 .projecting :is(#angles small,#unit,#place,h3){color:#aec4d6}
 .projecting :is(button,a){color:#fff;background:#192f45;border-color:#3d5e76}
 .projecting :is(button,a):hover{border-color:#68dfc8}
 .projecting :is(#chapters button[aria-current=true],button[aria-pressed=true],button[aria-current=true]){background:#80ebd4;color:#0b2431}
 .projecting :focus-visible{outline-color:#ffcc70}
 .projecting.show-qr .qr{display:block;position:absolute;left:3vw;bottom:12vh;background:white;z-index:1;width:min(36vw,61dvh);box-shadow:0 6px 40px #0008}
 .projecting #code svg{max-width:none}
 .projecting.show-qr #student{margin-top:8px}
}
.license{margin:20px 0 0;padding-top:13px;border-top:1px solid #d8dfe6}
button[aria-pressed=true]{color:#fff;background:#0c5362;border-color:#0c5362}
@media(max-width:550px){.switches span{width:100%}.row>*{font-size:.91rem}#menu button{min-width:146px}}
@media print{.switches,#angles,#chapters,.license{display:none}#solid{break-inside:avoid}}
@media(max-width:820px){main{grid-template-columns:1fr;gap:12px;margin:12px auto}aside{position:static;padding:12px;display:grid;grid-template-columns:1fr 1fr}#menu{grid-column:1/-1;display:flex}#menu button{min-width:165px}section{padding:14px}.grid{grid-template-columns:1fr}.qr{display:flex;align-items:center;gap:12px}#student{width:auto}#code{width:150px}header{padding:12px 4%;gap:8px}select,input{min-width:0}}
@media print{header,aside,.row,#nodes,#student,#print,.sub{display:none}*{print-color-adjust:exact;-webkit-print-color-adjust:exact}main{display:block;width:100%}body{background:white;font-size:12pt}section{border:none;padding:0}.grid{grid-template-columns:minmax(0,1fr) 160px}#take{break-inside:avoid}}
#playback,#pair-buttons{display:flex;align-items:center;flex-wrap:wrap;gap:8px}
#playback{margin:14px 0}
#pair-mode,#pair-buttons button,#chapters button{min-height:44px}
#pair-mode{color:#04605c;border-color:#27847d;font-weight:700}
#pair-mode[aria-pressed=true]{color:#fff;background:#0c5362}
.quantity{display:inline-block;max-inline-size:100%;overflow-wrap:anywhere}
#pair-buttons button{font-weight:650}
#pair-buttons button[aria-pressed=true]{color:white;background:#075559}
#pair-buttons #cue-b[aria-pressed=true]{color:white;background:#894000;border-color:#894000}
#pair-notes{overflow:auto;overflow-wrap:anywhere;overscroll-behavior:contain}
.dial-field{display:inline-block;max-inline-size:100%;overflow-wrap:anywhere}
.dial-field+.dial-field{margin-inline-start:.6em}
#pair-notes .dial-field{display:block;margin:0}
#predict{ text-wrap:pretty }
@media(max-width:600px){#read .dial-field{display:block;margin:0}}
#pair-notes>div{border-top:2px solid currentColor;margin:12px 0;padding-top:6px}
#pair-notes>div b{letter-spacing:.05em}
#pair-notes p{line-height:1.5;margin:.45em 0;font-variant-numeric:tabular-nums}
#first-card{color:#055e54}
#second-card{color:#843b01}
#predict{color:#42556a}
.in-pair #goal{font-size:clamp(1.1rem,1.55vw,1.55rem);line-height:1.5;font-weight:690;color:#093f55;overflow-wrap:anywhere}
.in-pair .control{display:flex;flex-direction:column;gap:4px}
.in-pair .control .row{order:2}
@media(max-width:820px){#pair-buttons{flex:1 1 16em}#pair-buttons button{flex:1;text-align:center}}
@media screen and (min-width:940px) and (min-height:595px){
 .projecting #playback{grid-column:1;grid-row:2;margin:0}
 .projecting #chapters{display:contents}
 .projecting.in-pair .control{grid-row:2/6}
 .projecting.in-pair .control .row{order:-1}
 .projecting.in-pair #pair-notes{min-height:0;font-size:clamp(1rem,1.4vw,1.45rem)}
 .projecting #first-card,.projecting #predict{color:#9aebdf}
 .projecting #second-card{color:#ffcc8e}
 .projecting.in-pair #goal{color:#fff}
 .projecting #pair-mode{color:#a5f1e1;border-color:#4da897}
 .projecting #pair-mode[aria-pressed=true]{color:#fff;background:#192f45}
 .projecting #pair-buttons #cue-a[aria-pressed=true]{background:#80ebd4;color:#0b2431}
 .projecting #pair-buttons #cue-b[aria-pressed=true]{background:#ffcb84;color:#271b10;border-color:#ffcb84}
}
@media print{#playback,#predict{display:none}.in-pair .control{break-inside:avoid}#pair-notes{overflow:visible}}
</style></head><body>
<header><span>PHYSICS LAB　／　教學</span><h1>動手實作備課索引</h1></header>
<main>
<aside>
<input id="q" type="search" placeholder="搜尋實驗、器材、提問或編號" aria-label="搜尋實驗">
<select id="filter" aria-label="選擇單元"><option value="">全部單元</option></select>
<div id="count" role="status"></div><div id="menu"></div>
</aside>
<article><section>
<div class="row title"><div id="unit"></div><button id="print">列印這題</button>
<button id="present" aria-pressed="false" title="切換投影顯示（F）">投影顯示</button></div>
<h2 id="name"></h2>
<div id="playback">
<button id="pair-mode" aria-pressed="false" aria-controls="pair-buttons pair-notes">兩幕示範</button>
<div id="chapters" role="group" aria-label="直接跳至本階段起點"></div>
<div id="pair-buttons" role="group" aria-label="切換兩次觀察" hidden>
<button id="cue-a" aria-pressed="false" aria-keyshortcuts="1">1　先預測</button>
<button id="cue-b" aria-pressed="false" aria-keyshortcuts="2">2　看對照</button>
</div></div>
<p id="goal"></p>
<div class="grid">
<div id="board"><div class="apparatus">
<div class="switches">
<button id="flat" aria-pressed="true">平面圖解</button>
<button id="model" aria-pressed="false">立體器材</button>
<span id="place"></span>
</div>
<svg id="scene" viewBox="0 0 480 240" role="img"></svg>
<div id="solid" hidden tabindex="0" role="img" aria-label="立體器材，方向鍵旋轉，Home 復位"></div>
<div id="angles" hidden>
<button id="home">斜視</button><button id="front">正視</button><button id="side">側視</button><button id="above">俯視</button>
<small>拖曳或用方向鍵旋轉</small>
</div>
<div id="read" role="status"></div>
</div>
<div class="control"><h3 id="node-heading">講解節點</h3>
<div id="pair-notes" role="region" tabindex="0" aria-label="兩幕讀數" hidden>
<div id="first-card"><b>第一幕</b><p id="first-value"></p></div>
<p id="predict">請指出圖上的線索，說出你的預測。</p>
<div id="second-card" hidden><b>第二幕</b><p id="second-value"></p></div>
</div><div id="nodes"></div>
<div class="row"><button id="back">‹ 上一步</button><button id="next">下一步 ›</button>
<button id="qr-toggle" aria-controls="student-qr" aria-expanded="false">學生碼</button>
<a id="teacher" class="primary" target="_blank" rel="noopener">在這一步接手 ↗</a></div>
</div>
</div>
<div class="qr" id="student-qr"><div id="code"></div><a id="student" target="_blank" rel="noopener">學生實作 ↗</a></div>
</div>
<div id="prompts">
<button id="reveal" aria-controls="take" aria-expanded="false">顯示講解</button>
<div id="take"></div>
<h3>提問</h3><p id="evidence"></p>
</div>
<details id="details"><summary>展開示範操作與結論</summary><ol id="steps"></ol><p id="why"></p></details>
<p class="sub">電腦按 F 投影，Esc 返回。按 Page Up、Page Down 翻閱講解節點，按 V 切換平面和立體。選「兩幕示範」後按 1、2 對照，或按「所有節點」回到原來的步驟。這份索引可離線使用。接手操作和學生掃碼需連網，學生頁面保留自己的紀錄。</p>
<details class="license"><summary>繪圖套件授權</summary><pre>${license}</pre></details>
</section></article>
</main><script>${sources}
;(() => {
"use strict";
const $=id=>document.getElementById(id),S=ProbeLab.studio;
const rows=ProbeLab.catalog.map(([id,topic,unit],i)=>({id,topic,unit,code:String(i+1).padStart(3,'0'),spec:S.labs.get(id)}));
for(const unit of new Set(rows.map(r=>r.unit)))$('filter').add(new Option(unit,unit));
let current,index,records;
${renderer}
const active=(el,on)=>el.setAttribute('aria-current',String(on));
function button(parent,label,action){
 const b=document.createElement('button');b.textContent=label;b.onclick=action;$(parent).append(b);return b;
}
// The classroom and this file share the same chapter-relative addresses.
let stamp;
function bookmark(){
 if(!current)return;
 const target=new URL($('student').href),solid=!$('solid').hidden;
 if(solid)target.searchParams.set('view','3d');
 target.hash=current.id+'/demo/'+S.timeline(current.spec).token(index);
 $('teacher').href=target.href;
 const hash=target.hash+(solid?'/3d':'')+(observation.active()?'/pair':'');
 // Keep the file bookmarkable. Coalesce rapid projector key repeats.
 clearTimeout(stamp);
 stamp=setTimeout(()=>{
   if(location.hash===hash)return;
   try{history.replaceState(null,'',hash)}catch{}
 },120);
}
// The paired demonstration uses the ordinary replay and the existing
// camera. Never include a solution, final dial or hint on the first card.
function reading(node,text){
  node.replaceChildren();
  const fields=node.id==="goal"?[text]:text.split(/( {3,})/);
  if(fields.length===1){ProbeLab.appendQuantities(node,text);return;}
  for(let k=0;k<fields.length;k+=2){
    const field=fields[k]+(fields[k+1]||'');
    const line=document.createElement("span");
    line.className="dial-field";
    ProbeLab.appendQuantities(line,field);
    node.append(line);
  }
}
const observation=(()=>{
  const toggle=$("pair-mode"),a=$("cue-a"),b=$("cue-b");
  let data=null,steps=[],saved=null;
  function draw(){
    const open=Boolean(data);
    document.body.classList.toggle("in-pair",open);
    toggle.setAttribute("aria-pressed",String(open));
    toggle.textContent=open?"所有節點":"兩幕示範";
    $("pair-buttons").hidden=$("pair-notes").hidden=!open;
    $("chapters").hidden=$("nodes").hidden=$("prompts").hidden=$("details").hidden=open;
    $("node-heading").hidden=$("next").hidden=$("back").hidden=open;
    $("details").open=false;
    if(!open){
      $("first-value").textContent=$("second-value").textContent="";
      return;
    }
    const isA=index===steps[0];
    a.setAttribute("aria-pressed",String(isA));
    b.setAttribute("aria-pressed",String(!isA));
    reading($("goal"),data.ask);
    $("place").textContent=(isA?"第一幕":"第二幕")+"　節點 "+index;
    reading($("read"),S.frame(current.spec,records[index].state).reading);
    reading($("first-value"),S.frame(current.spec,records[steps[0]].state).reading);
    reading($("second-value"),isA?"":$("read").textContent);
    $("second-card").hidden=isA;
    $("predict").hidden=!isA;
    $("pair-notes").scrollTop=0;
  }
  function reset(){data=null;saved=null;steps=[];draw();}
  function open(second=false){
    if(!current.spec.evidence)return;
    data=current.spec.evidence;
    const time=S.timeline(current.spec);
    steps=[data.first,data.second].map(k=>time.seek(k).index);
    saved=index;
    show(steps[second?1:0],true);
  }
  function pick(i){if(data)show(steps[i],true);}
  function leave(){
    const n=saved??index;
    reset();
    show(n);
  }
  toggle.onclick=()=>data?leave():open();
  a.onclick=()=>pick(0);
  b.onclick=()=>pick(1);
  return {draw,open,reset,leave,pick,active:()=>!!data};
})();
function show(n,comparing=false){
 if(!comparing&&observation.active())observation.reset();
 const spec=current.spec;
 projection.hideNotes();
 index=n;
 const svg=$('scene');
 svg.querySelectorAll('.hotspot').forEach(node=>node.remove());
 const v=S.frame(spec,records[n].state,svg);
 const indexOfStage=records[n].state.prior?.length||0;
 $('place').textContent='節點 '+n+' / '+(records.length-1)+'　'+(n?records[n].label:'起點');
 Array.from($('chapters').children).forEach((b,k)=>active(b,k===indexOfStage));
 projection.update(current.id,v);
 $('goal').textContent=(spec.stages?(indexOfStage+1)+' / '+spec.stages.length+'　':'')+(v.stage?.goal||spec.goal);
 for(const c of v.controls.values())if(c.kind!=='btn'){
  const tap=c.kind==='tap',mark=document.createElementNS('http://www.w3.org/2000/svg',tap?'rect':'circle');
  const attrs=tap?{x:c.x-8,y:c.y-8,width:16,height:16,rx:3}:{cx:c.x,cy:c.y,r:9};
  for(const [k,val] of Object.entries({...attrs,class:'hotspot',stroke:tap?'#ffd27b':'#75efcf',fill:'#0d1b2c77','stroke-width':2.5}))mark.setAttribute(k,val);
  svg.append(mark);
 }
 reading($('read'),(v.won?'✓ ':'')+v.reading);
 $('scene').setAttribute('aria-label',spec.title+' · '+v.reading);
 $('take').textContent=v.won?spec.why:v.met?
   (v.stage.carry?'保留這筆讀數，下一段將沿用實驗中的設定。':'保留這筆讀數，下一段器材會回到起點。'):v.hint;
 $('back').disabled=n===0;$('next').disabled=n===records.length-1;
 Array.from($('nodes').children).forEach((b,k)=>active(b,k===n));
 if(comparing)observation.draw();
 bookmark();
}
function select(r){
 current=r;records=S.history(r.spec,r.spec.example);
 $('unit').textContent=r.code+'　'+r.unit+'　／　'+r.topic;
 $('name').textContent=r.spec.title;$('goal').textContent=r.spec.goal;
 $('chapters').replaceChildren();
 r.spec.chapters.forEach((title,k)=>{
  const node=records.findIndex(x=>(x.state.prior?.length||0)===k);
  if(node<0)throw Error('Missing chapter '+r.id+' '+k);
  button('chapters',(k+1)+'　'+title,()=>show(node));
 });
 $('evidence').textContent=r.spec.question;
 $('why').textContent=r.spec.why;$('details').open=false;
 $('nodes').replaceChildren();$('steps').replaceChildren();
 records.forEach((step,i)=>{
   const label=i?i+' · '+step.label:'0 · 起點';
   button('nodes',label,()=>show(i));
   if(i){
    const li=document.createElement('li');li.textContent=step.label+'　'+S.frame(r.spec,step.state).reading;$('steps').append(li);
   }
 });
 for(const item of $('menu').children)active(item,item.dataset.id===r.id);
 const url=PhysicsLabSite.siteUrl+'missions.html#'+r.id+'/studio';
 $('student').href=url;$('code').innerHTML=PhysicsLabQR.svg(url);
 show(0);
}
function filter(){
 const fold=t=>t.normalize('NFKC').toLowerCase().trim();
 const unit=$('filter').value,words=fold($('q').value).split(/\\s+/).filter(Boolean);
 const clues=new Map();
 const found=rows.filter(r=>{
  if(unit&&r.unit!==unit)return false;
  if(!words.length)return true;
  const base=fold([r.id,r.code,r.topic,r.unit,r.spec.title,r.spec.goal,r.spec.question,r.spec.evidence?.ask,r.spec.method,...r.spec.chapters,...r.spec.stages.map(p=>p.goal)].join(' '));
  const names=S.partCaptions.get(r.id),notes=S.notes.get(r.id),hits=[];
  for(const word of words){
   if(base.includes(word))continue;
   const i=names.findIndex((name,i)=>fold(name+' '+notes[i]).includes(word));
   if(i<0)return false;
   if(!hits.includes(i))hits.push(i);
  }
  if(hits.length)clues.set(r.id,hits.map(i=>names[i]).join(' · '));
  return true;
 });
 $('count').textContent=found.length+' / '+rows.length;
 $('menu').replaceChildren();
 for(const r of found){
  const b=button('menu',r.spec.title,()=>select(r));b.dataset.id=r.id;
  const t=document.createElement('small');t.textContent=r.code+' · '+r.topic;b.append(t);
  if(clues.has(r.id)){
   const match=document.createElement('small');match.textContent=clues.get(r.id);b.append(match);
  }
  active(b,r===current);
 }
 document.querySelector('article').hidden=!found.length;
 if(!found.length)button('menu','清除篩選',()=>{$('q').value=$('filter').value='';filter()});
 else if(!found.includes(current))select(found[0]);
}
$('q').oninput=filter;$('filter').onchange=filter;
$('next').onclick=()=>show(index+1);$('back').onclick=()=>show(index-1);
$('print').onclick=()=>window.print();
document.addEventListener("keydown",e=>{
 if(e.target.closest("input,select,textarea")||e.altKey||e.ctrlKey||e.metaKey||document.querySelector("article").hidden)return;
 if(e.key.toLowerCase()==="f"&&$("present").offsetWidth){e.preventDefault();$("present").click();return;}
 if(e.key==="Escape"&&document.body.classList.contains("projecting")){
  (document.body.classList.contains("show-qr")?$("qr-toggle"):$("present")).click();return;
 }
 if(observation.active()){
  const k=e.key.toLowerCase();
  if(k==='escape'){e.preventDefault();observation.leave();$('pair-mode').focus();return}
  if(['pageup','pagedown','1','2'].includes(k)){
   e.preventDefault();if(!e.repeat)observation.pick(k==='1'||k==='pageup'?0:1);return;
  }
 }
 const command={PageDown:"next",PageUp:"back",v:"model",V:"model"}[e.key];
 if(!command)return;
 e.preventDefault();
 if(command==="model"&&!$('solid').hidden)$('flat').click();
 else $(command).click();
});
function openBookmark(){
 const [id,kind,token,view,last]=location.hash.slice(1).split('/');
 const row=kind==='demo'&&rows.find(r=>r.id===id);
 if(row)$('q').value=$('filter').value='';
 filter();
 if(!row)return;
 if(current!==row)select(row);
 show(S.timeline(row.spec).seek(token).index);
 if((view==='pair'||last==='pair')&&[row.spec.evidence?.first,row.spec.evidence?.second].includes(token)){
   observation.open(token===row.spec.evidence.second);
 }
 if((view==='3d')!==!$('solid').hidden)$(view==='3d'?'model':'flat').click();
}
window.addEventListener('hashchange',openBookmark);
openBookmark();
})();</script></body></html>`;
fs.writeFileSync(out,doc);
console.log(out,Buffer.byteLength(doc));
