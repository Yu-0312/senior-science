// node tools/build-studio-guide.js <output.html>
// Single-file teacher's edition. Runs the exact same experiments and checkpoints offline.
"use strict";
const fs=require("node:fs"),path=require("node:path");
const out=process.argv[2];
if(!out||!out.endsWith(".html"))throw Error("Supply an output HTML path");
const get=f=>fs.readFileSync(path.resolve(__dirname,"..","js",f+".js"),"utf8");
const scripts=["site-config","qr",...["engine","catalog","scene","studio","mech-studio","wave-studio","em-studio"].map(s=>"missions/"+s)];
const sources=scripts.map(name=>get(name).replace(/<\/script/gi,"<\\/script")).join("\n;\n");
const doc=`<!doctype html>
<html lang="zh-Hant"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>動手實作｜備課索引</title>
<style>
*{box-sizing:border-box}
body{background:#edf2f6;color:#102134;margin:0;font:16px/1.56 system-ui,sans-serif}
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
@media(max-width:820px){main{grid-template-columns:1fr;gap:12px;margin:12px auto}aside{position:static;padding:12px;display:grid;grid-template-columns:1fr 1fr}#menu{grid-column:1/-1;display:flex}#menu button{min-width:165px}section{padding:14px}.grid{grid-template-columns:1fr}.qr{display:flex;align-items:center;gap:12px}#student{width:auto}#code{width:150px}header{padding:12px 4%;gap:8px}select,input{min-width:0}}
@media print{header,aside,.row,#nodes,#student,#print,.sub{display:none}*{print-color-adjust:exact;-webkit-print-color-adjust:exact}main{display:block;width:100%}body{background:white;font-size:12pt}section{border:none;padding:0}.grid{grid-template-columns:minmax(0,1fr) 160px}#take{break-inside:avoid}}
</style></head><body>
<header><span>PHYSICS LAB　／　教學</span><h1>動手實作備課索引</h1></header>
<main>
<aside>
<input id="q" type="search" placeholder="搜尋實驗、關鍵字、編號" aria-label="搜尋實驗">
<select id="filter" aria-label="選擇單元"><option value="">全部單元</option></select>
<div id="count" role="status"></div><div id="menu"></div>
</aside>
<article><section>
<div class="row"><div id="unit"></div><button id="print">列印這題</button></div>
<h2 id="name"></h2><p id="goal"></p>
<div class="grid">
<div>
<svg id="scene" viewBox="0 0 480 240" role="img"></svg>
<div id="read" role="status"></div>
<h3>講解節點</h3><div id="nodes"></div>
<div class="row"><button id="back">‹ 上一步</button><button id="next">下一步 ›</button><a id="teacher" class="primary" target="_blank" rel="noopener">在這一步接手 ↗</a></div>
</div>
<div class="qr"><div id="code"></div><a id="student" target="_blank" rel="noopener">學生實作 ↗</a></div>
</div>
<div id="take"></div>
<details id="details"><summary>展開示範操作與結論</summary><ol id="steps"></ol><p id="why"></p></details>
<p class="sub">本頁可離線選題和切換節點。按連結到正式站操作需要網路。學生掃碼會開啟同一題，不帶入教師解法。投影前可收起結論。</p>
</section></article>
</main><script>${sources}
;(() => {
"use strict";
const $=id=>document.getElementById(id),S=ProbeLab.studio;
const rows=ProbeLab.catalog.map(([id,topic,unit],i)=>({id,topic,unit,code:String(i+1).padStart(3,'0'),spec:S.labs.get(id)}));
for(const unit of new Set(rows.map(r=>r.unit)))$('filter').add(new Option(unit,unit));
let current,index,records;
const active=(el,on)=>el.setAttribute('aria-current',String(on));
function button(parent,label,action){
 const b=document.createElement('button');b.textContent=label;b.onclick=action;$(parent).append(b);return b;
}
function show(n){
 const spec=current.spec;
 index=n;
 const svg=$('scene');
 svg.querySelectorAll('.hotspot').forEach(node=>node.remove());
 const v=S.frame(spec,records[n].state,svg);
 const indexOfStage=records[n].state.prior?.length||0;
 $('goal').textContent=(spec.stages?(indexOfStage+1)+' / '+spec.stages.length+'　':'')+(v.stage?.goal||spec.goal);
 for(const c of v.controls.values())if(c.kind!=='btn'){
  const tap=c.kind==='tap',mark=document.createElementNS('http://www.w3.org/2000/svg',tap?'rect':'circle');
  const attrs=tap?{x:c.x-8,y:c.y-8,width:16,height:16,rx:3}:{cx:c.x,cy:c.y,r:9};
  for(const [k,val] of Object.entries({...attrs,class:'hotspot',stroke:tap?'#ffd27b':'#75efcf',fill:'#0d1b2c77','stroke-width':2.5}))mark.setAttribute(k,val);
  svg.append(mark);
 }
 $('read').textContent=(v.won?'✓ ':'')+v.reading;
 $('scene').setAttribute('aria-label',spec.title+' · '+v.reading);
 $('take').textContent=v.won?spec.why:v.met?'已取得對照。下一步會保留這筆讀數，器材回到起點。':v.hint;
 $('back').disabled=n===0;$('next').disabled=n===records.length-1;
 Array.from($('nodes').children).forEach((b,k)=>active(b,k===n));
 $('teacher').href=$('student').href.replace(/studio$/,'demo/'+n);
}
function select(r){
 current=r;records=S.history(r.spec,r.spec.example);
 $('unit').textContent=r.code+'　'+r.unit+'　／　'+r.topic;
 $('name').textContent=r.spec.title;$('goal').textContent=r.spec.goal;
 $('why').textContent=r.spec.why;$('details').open=false;
 $('nodes').replaceChildren();$('steps').replaceChildren();
 records.forEach((step,i)=>{
   const label=i?i+' · '+step.label:'起點';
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
 const unit=$('filter').value,q=$('q').value.trim().toLowerCase();
 const found=rows.filter(r=>(!unit||r.unit===unit)&&[r.id,r.code,r.topic,r.unit,r.spec.title,r.spec.goal,...(r.spec.stages||[]).map(p=>p.goal)].join(' ').toLowerCase().includes(q));
 $('count').textContent=found.length+' / '+rows.length;
 $('menu').replaceChildren();
 for(const r of found){
  const b=button('menu',r.spec.title,()=>select(r));b.dataset.id=r.id;
  const t=document.createElement('small');t.textContent=r.code+' · '+r.topic;b.append(t);
  active(b,r===current);
 }
 if(!found.length)button('menu','清除篩選',()=>{$('q').value=$('filter').value='';filter()});
 else if(!found.includes(current))select(found[0]);
}
$('q').oninput=filter;$('filter').onchange=filter;
$('next').onclick=()=>show(index+1);$('back').onclick=()=>show(index-1);
$('print').onclick=()=>window.print();
filter();
})();</script></body></html>`;
fs.writeFileSync(out,doc);
console.log(out,Buffer.byteLength(doc));
