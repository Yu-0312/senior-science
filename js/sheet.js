/* Interactive layer for printable worksheets. Measure on the real instrument,
   or enter observations from the classroom. No solution data is read here. */
(function () {
  "use strict";

  const number = value => {
    const s = String(value ?? "").trim().replace(/−/g, "-");
    if (!/^[+-]?(?:(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(s)) return null;
    const n = Number(s.replace(/,/g, ""));
    if (n === 0 && /[1-9]/.test(s.split(/[eE]/)[0])) return null;
    return isFinite(n) && Math.abs(n) <= 1e100 && (!n || Math.abs(n) >= 1e-100) ? n : null;
  };
  const fmt = n => n === 0 ? "0" : String(Number(n.toPrecision(5))).replace(/-/g, "−");
  function transform(n, rule) {
    if (n === null) return null;
    if (rule === "square") return n*n;
    if (rule === "root") return n >= 0 ? Math.sqrt(n) : null;
    if (rule === "inverse") return n === 0 ? null : 1/n;
    return n;
  }
  function secant(p,q) {
    if(!p||!q)return null;
    const dx=q.a-p.a,dy=q.b-p.b;
    return {dx,dy,slope:dx!==0&&Number.isFinite(dy/dx)?dy/dx:null};
  }
  // Center and scale in the same units as the data, including a single
  // observation, negative values and a flat response.
  function extent(values) {
    if (!values.length) return [-1,1];
    const low = Math.min(...values), high = Math.max(...values);
    if (low === high) {
      const gap = low ? Math.abs(low) * .25 : 1;
      return [low-gap, high+gap];
    }
    return [low,high];
  }
  const rowIndex = (xs,value) => xs.findIndex(x =>
    Number.isFinite(value) && Math.abs(x-value) <= 1e-8 * Math.max(Math.abs(x),Math.abs(value),1e-12));
  function observed(lab, sensor, targets) {
    if (!lab || sensor.x < 0 || sensor.y < 0) return null;
    const x=lab.slider(sensor.x), i=rowIndex(targets,x), raw=lab.displayed(sensor.y);
    const y=number(raw);
    const stable = !lab.pending() && lab.unchanged(sensor.x);
    return { x, i, raw, y, stable, ready: stable && i>=0 && y!==null };
  }

  if (typeof module !== "undefined" && module.exports) {
    module.exports = { number, fmt, transform, extent, rowIndex, observed, secant };
    return;
  }
  const root = document.querySelector(".sheet-bench");
  if (!root) return;
  const { experiment:id, x, y, xu, yu } = root.dataset;
  const title = document.querySelector(".worksheet h1").textContent;
  const fixed = !!(x && y);
  // In these open investigations the observation can be a timing event,
  // repeated sample or change of direction. Keep words as well as numbers.
  const open = {
    "measurement-error": ["量測次數", "不確定度 (mm)", "固定尺和零點偏移。每多量幾次，就記下合成不確定度。"],
    "vernier-micrometer": ["對齊格 k", "小數部分 (mm)", "固定量具，找出重合的刻線，記下主尺之外多出的長度。"],
    inertia: ["摩擦係數", "滑行距離 (m)", "保持推出初速相同，每次等車停下再讀距離。若車不停，寫下原因。"],
    "conveyor-friction": ["帶速 (m/s)", "同速時間 (s)", "改變輸送帶速度，記錄物體不再相對滑動所需的時間。"],
    "incline-friction-coefficient": ["質量 (kg)", "臨界角 (°)", "保持接觸面相同，慢慢升高斜面，記下剛開始滑動的角度。"],
    collision2d: ["瞄準參數 b", "球 1 散射角 (°)", "固定質量比，從不同位置撞擊。等兩球分開再讀角度。"],
    recoil: ["砲身質量 (kg)", "後座速度 (m/s)", "固定砲彈質量和速度，每次發射後記下砲身速度，保留正負號。"],
    "ballistic-pendulum": ["初速 (m/s)", "上升高度 (m)", "只改變子彈初速，等擺錘升到最高點再讀高度。"],
    "work-energy": ["淨功 (J)", "動能 (J)", "讓物體從靜止開始，在不同位置暫停，把同一刻的淨功和動能配成一組。"],
    "heat-engine-principle": ["塞子緊度", "塞子力學能", "固定水量和火力，改變塞子緊度，等塞子彈出再抄下力學能。"],
    "reflection-boundary": ["反射端", "相位差 (°)", "交替使用固定端和自由端，在反射後比對相位，再換不同振幅重試。"],
    "lens-displacement": ["屏距 D (cm)", "兩位置距離 (cm)", "找出兩個清楚成像的位置，記下兩者距離。換屏距再找一次。"],
    "thin-film": ["膜厚 (nm)", "反射波長 (nm)", "保持觀看角度不變，只改膜厚。若沒有可見光的亮峰，直接記下觀察。"],
    lenz: ["磁極與運動", "檢流計偏轉", "讓同一磁極靠近、停住和遠離，逐次記下指針偏轉方向，再把磁極對調。"],
    "em-spectrum": ["波長 (m)", "頻率 (Hz)", "在不同波段各取一個樣本，把波長和頻率成對記下。很小的量可用 1e-9 這樣的寫法。"],
    "geiger-statistics": ["測量次序", "本次計數", "固定計數率和時間窗，連續測量六次。比較每次結果和多次平均。"]
  };
  const prompt = open[id];
  const unit = (label,u) => label + (u ? " (" + u + ")" : "");
  const headings = fixed ? [unit(x,xu),unit(y,yu)] : prompt.slice(0,2);
  const q = selector => document.querySelector(selector);
  const make = (parent,tag,cls,text) => {
    const e=document.createElement(tag);
    if (cls) e.className=cls;
    if (text!==undefined) e.textContent=text;
    parent.append(e);
    return e;
  };
  const button = (parent,cls,label,action) => {
    const b=make(parent,"button",cls,label);
    b.type="button";
    b.addEventListener("click",action);
    return b;
  };
  const panel=q("#data"), chartBlock=q("#plot"), original=chartBlock.querySelector(".sheet-plot");
  const trs=Array.from(panel.querySelectorAll("tbody tr"));
  const xs = fixed ? trs.map(row=>number(row.cells[0].textContent)) : null;
  const inputs=[], answers=[], draftKey="pl-sheet-1:"+document.documentElement.lang+":"+id;
  const status=q(".sheet-storage"), sig=JSON.stringify([headings,xs]);
  const hint=make(panel,"div","sheet-writing");
  make(hint,"p",null,fixed?"輸入讀數，圖上會標出對應的測量點。":"文字也能記錄。兩欄都填數值時會標在圖上。");
  panel.insertBefore(hint,panel.querySelector(".worksheet-table-wrap"));
  if (!fixed) {
    q(".sheet-help").textContent=prompt[2];
    panel.querySelector("p").textContent=prompt[2];
    const th=panel.querySelectorAll("th");
    headings.forEach((h,i)=>th[i].textContent=h);
  }
  const privacy=make(root.querySelector(".sheet-resource"),"div","sheet-privacy","共用裝置請在離開前清除記錄。");
  const watch=make(panel,"div","sheet-watch");
  const saved=make(watch,"span");
  saved.setAttribute("role","status");
  const clear=button(watch,"sheet-quiet","清除記錄",()=>{
    if(!confirm("清除這張學習單的預測、讀數和作答？其他實驗會保留。"))return;
    for(const row of inputs)for(const field of row)if(field.editable)field.input.value="";
    answers.forEach(answer=>answer.set(""));
    compare.open=false;
    select.value="plain";
    update(true);
    const first=document.querySelector(".sheet-block input, .sheet-block textarea");
    if(first)first.focus();
  });
  const form=make(chartBlock,"div","sheet-analysis");
  chartBlock.insertBefore(form,original);
  const options=make(form,"label",null,"作圖方式");
  const select=make(options,"select");
  for(const [key,name] of [["plain","原始讀數"],["square","縱軸取平方"],["root","縱軸開根號"],["inverse","縱軸取倒數"]]){
    make(select,"option",null,name).value=key;
  }
  select.addEventListener("change",()=>update(true));
  const note=make(form,"span","sheet-graph-note");
  note.setAttribute("role","status");
  const drawing=make(chartBlock,"div","sheet-drawing");
  const svg=(parent,tag,attrs,text)=>{
    const obj=document.createElementNS("http://www.w3.org/2000/svg",tag);
    for(const [k,v] of Object.entries(attrs))obj.setAttribute(k,v);
    if(text!==undefined)obj.textContent=text;
    parent.append(obj);
    return obj;
  };
  const svgName=()=>{
    const label=headings[1];
    return {plain:label,square:"("+label+")²",root:"√("+label+")",inverse:"1 / ("+label+")"}[select.value];
  };
  const empty = () => inputs.every(row=>row.every(f=>!f.editable||!f.input.value.trim()))&&answers.every(f=>!f.value());
  let last=null, unavailable=false, conflict=false;
  function reportStorage(message, warning=false){
    if(status.textContent!==message)status.textContent=message;
    status.classList.toggle("is-warning",warning);
  }
  function unavailableStorage(){
    unavailable=true;
    if(last&&empty()){
      reportStorage("裝置上的記錄未能清除，請確認儲存權限後再試。",true);
      clear.disabled=false;
    }else reportStorage("記錄只留在本頁，關閉前請列印保留。",true);
  }
  function write() {
    // A quota failure can be temporary. Clearing must still be able to
    // remove the last saved version, especially on a shared device.
    try{
      if(localStorage.getItem(draftKey)!==last){
        conflict=true;
        reportStorage("另一分頁有更新。這裡的改動只留在本頁，請列印保留。",true);
        return;
      }
      const data=JSON.stringify({sig,values:inputs.map(r=>r.map(f=>f.value())),rule:select.value,
        answers:answers.map(f=>[f.key,f.value()])});
      if(empty()){localStorage.removeItem(draftKey);last=null;}
      else{localStorage.setItem(draftKey,data);last=data;}
      reportStorage(last?"已儲存在這台裝置":"");
      privacy.hidden=!last;
      conflict=unavailable=false;
    }catch{unavailableStorage();}
  }
  for(const [i,tr] of trs.entries()){
    const line=[];
    for(const [j,td] of Array.from(tr.cells).entries()){
      if(j===0 && fixed){
        line.push({value:()=>String(xs[i])});
        continue;
      }
      td.className="sheet-cell";
      const field=make(td,"input");
      const ink=make(td,"span","sheet-print");
      field.type="text";field.autocomplete="off";field.spellcheck=false;
      field.maxLength=32;
      field.setAttribute("aria-label",(headings[j]||"計算結果")+" · "+(i+1));
      field.addEventListener("input",()=>update(true));
      field.addEventListener("keydown",e=>{
        if(e.key==="Enter"&&!e.isComposing){
          e.preventDefault();
          const next=!fixed&&j===0?inputs[i][1]:inputs[i+1]?.[!fixed&&j===1?0:j];
          if(next)next.input.focus();else field.blur();
        }
      });
      line.push({editable:true,input:field,ink,value:()=>field.value.trim()});
    }
    inputs.push(line);
  }
  // Preserve the printable structure when scripting is off. On a device
  // every answer can be written here, with no student identifier collected.
  const blocks=Array.from(document.querySelectorAll(".sheet-block"));
  blocks.forEach((block,k)=>{
    const heading=block.querySelector("h2").innerText.trim();
    const question=block.querySelector("p")?.textContent.trim()||heading;
    const groups=Array.from(block.querySelectorAll(".sheet-pick,.sheet-options"));
    groups.forEach((group,i)=>{
      const choices=[];
      const items=Array.from(group.children);
      const name="response-"+k+"-"+i;
      group.setAttribute("role","radiogroup");
      group.setAttribute("aria-label",group.previousElementSibling?.textContent.trim()||heading);
      items.forEach((item,j)=>{
        if(item.tagName==="LI")item.setAttribute("role","none");
        const label=document.createElement("label");
        const choice=make(label,"input");
        choice.type="radio";choice.name=name;choice.value=String(j);
        choice.autocomplete="off";
        const copy=make(label,"span","sheet-copy");
        copy.append(...Array.from(item.childNodes));
        item.append(label);
        choices.push(choice);
        choice.addEventListener("change",()=>{clear.disabled=empty();write();});
      });
      answers.push({key:name+"-"+group.textContent, value:()=>choices.find(e=>e.checked)?.value||"",
        set:value=>choices.forEach(choice=>{choice.checked=choice.value===value;})});
    });
    let index=0;
    for(const space of block.querySelectorAll(".sheet-blank,.sheet-line,.sheet-space")){
      if(!space.isConnected)continue;
      const inline=space.matches(".sheet-blank");
      let lines=space.matches(".sheet-space")?3:1;
      if(space.matches(".sheet-line")){
        while(space.nextElementSibling?.matches(".sheet-line")){
          space.nextElementSibling.remove();
          lines++;
        }
      }
      const prompt=inline?space.parentNode.textContent:space.previousElementSibling?.textContent;
      space.classList.add("sheet-answer");
      const field=make(space,inline?"input":"textarea");
      field.autocomplete="off";
      field.maxLength=inline?14:32*lines;
      if(inline)field.type="text";
      else { field.rows=Math.max(lines,2);space.style.setProperty("--rows",String(lines)); }
      const label=heading+" · "+(prompt||question).trim()+(inline?" ("+(index+1)+")":"");
      field.setAttribute("aria-label",label);
      const ink=make(space,"span","sheet-print");
      const sync=()=>{ink.textContent=field.value;};
      const key=k+"."+index+++"-"+question+"-"+label;
      answers.push({key,value:()=>field.value,set:v=>{field.value=v.slice(0,field.maxLength);sync();}});
      field.addEventListener("input",()=>{sync();clear.disabled=empty();write();});
    }
  });
  const compare=make(chartBlock,"details","sheet-compare");
  make(compare,"summary",null,"選兩點，量斜率");
  const selectors=make(compare,"div","sheet-two");
  const selectPoint=letter=>{
    const label=make(selectors,"label",null,letter);
    const control=make(label,"select");
    control.addEventListener("change",()=>{plot();});
    return control;
  };
  const leftPoint=selectPoint("A"),rightPoint=selectPoint("B");
  const slopeText=make(compare,"div","sheet-slope");
  slopeText.setAttribute("role","status");
  make(compare,"p","sheet-small","斜率代表兩點之間的平均變化率。換另一對點，斜率也一樣嗎？");
  let lastPoints=[], hoverIndex=-1;
  const sampleAt=select=>lastPoints.find(p=>String(p.i)===select.value);
  const setOptions=(select,first)=>{
    const prior=select.value;
    select.replaceChildren();
    for(const point of lastPoints){
      make(select,"option",null,(point.i+1)+" · "+fmt(point.a)+", "+fmt(point.b)).value=String(point.i);
    }
    select.value=lastPoints.some(p=>String(p.i)===prior)?prior:
      String(lastPoints[first?0:lastPoints.length-1]?.i);
  };
  function measurement(){
    const a=sampleAt(leftPoint),b=sampleAt(rightPoint);
    const r=secant(a,b);
    slopeText.textContent=!r?"":a.i===b.i?"請選不同的兩筆記錄。":
      "Δx = "+fmt(r.dx)+"　Δy = "+fmt(r.dy)+"　"+(r.slope===null?"兩點的橫座標相同，斜率無法定義。":"Δy / Δx = "+fmt(r.slope));
    return r && a.i!==b.i ? [a,b] : null;
  }
  compare.addEventListener("toggle",plot);
  const count=q(".sheet-count");
  const labelTick = n => {
    const s=fmt(n);
    return s.length<=8?s:n.toExponential(2).replace(/-/g,"−");
  };
  function plot() {
    const points=lastPoints;
    drawing.replaceChildren();
    original.hidden=!!points.length;
    original.style.display=points.length?"none":"";
    drawing.hidden=!points.length;
    if(!points.length)return;
    const small=drawing.clientWidth<510;
    const width=small?Math.max(282,drawing.clientWidth):640;
    const height=small?251:300,left=small?72:91,right=width-(small?35:46),top=40,bottom=height-57;
    const [x0,x1]=extent(xs||points.map(p=>p.a));
    const [y0,y1]=extent(points.map(p=>p.b));
    const X=a=>left+(a-x0)/(x1-x0)*(right-left);
    const Y=b=>bottom-(b-y0)/(y1-y0)*(bottom-top);
    const scene=svg(drawing,"svg",{viewBox:"0 0 "+width+" "+height,role:"img","aria-label":
      svgName()+" / "+headings[0]+" · "+points.map(p=>fmt(p.a)+", "+fmt(p.b)).join("  /  ")});
    const rule=(x1,y1,x2,y2,axis)=>svg(scene,"line",{x1,y1,x2,y2,class:axis?"axis":"grid"});
    const caption=(x,y,z,anchor,cls)=>svg(scene,"text",{x,y,"text-anchor":anchor,class:cls||"tick"},z);
    const yLabel=caption(5,18,svgName(),"start","name");
    const xLabel=caption(width-5,height-9,headings[0],"end","name");
    for(const el of [yLabel,xLabel]) {
      if(el.getComputedTextLength()>width-10){
        el.setAttribute("textLength",width-10);el.setAttribute("lengthAdjust","spacingAndGlyphs");
      }
    }
    const nx=small?2:5;
    for(let j=0;j<=nx;j++){
      const a=j===nx?x1:x0+(x1-x0)*j/nx;
      rule(X(a),top,X(a),bottom,j===0);
      caption(X(a),bottom+21,labelTick(a),"middle");
    }
    for(let j=0;j<=4;j++){
      const b=j===4?y1:y0+(y1-y0)*j/4;
      rule(left,Y(b),right,Y(b),j===0);
      caption(left-9,Y(b)+4,labelTick(b),"end");
    }
    if(y0<0 && y1>0)rule(left,Y(0),right,Y(0),true);
    if(x0<0 && x1>0)rule(X(0),top,X(0),bottom,true);
    const pair=compare.open&&!compare.hidden?measurement():null;
    if(pair){
      const [a,b]=pair;
      svg(scene,"path",{d:"M"+X(a.a)+" "+Y(a.b)+"H"+X(b.a)+"V"+Y(b.b),class:"projection"});
      svg(scene,"line",{x1:X(a.a),y1:Y(a.b),x2:X(b.a),y2:Y(b.b),class:"chord"});
    }
    for(const {a,b,i} of points) {
      const g=svg(scene,"g",{"data-sample":i,class:"sample"+(hoverIndex===i?" chosen":"")});
      svg(g,"circle",{cx:X(a),cy:Y(b),r:5});
      if(pair){
        const rank=pair.findIndex(p=>p.i===i);
        if(rank>=0){
          svg(g,"circle",{cx:X(a),cy:Y(b),r:10,class:"rim"});
          svg(g,"text",{x:X(a),y:Y(b)+4,"text-anchor":"middle",class:"marker"},rank===0?"A":"B");
        }
      }
      svg(g,"circle",{cx:X(a),cy:Y(b),r:13,class:"hit"});
      svg(g,"title",{},(i+1)+" · "+fmt(a)+", "+fmt(b));
      g.addEventListener("pointerenter",()=>choose(i));
      g.addEventListener("pointerleave",()=>choose(-1));
      g.addEventListener("click",()=>inputs[i][1].input.focus());
    }
  }
  function choose(i) {
    hoverIndex=i;
    const p=lastPoints.find(point=>point.i===i);
    drawing.querySelectorAll("g[data-sample]").forEach(g=>g.classList.toggle("chosen",Number(g.dataset.sample)===i));
    trs.forEach((row,k)=>row.classList.toggle("highlight",i===k&&!!p));
    note.textContent=p?(i+1)+" · "+fmt(p.a)+" → "+fmt(p.b):note.dataset.base;
  }
  function update(store=false) {
    let complete=0, invalid=0, excluded=0;
    const points=[];
    for(const [i,row] of inputs.entries()){
      let valid=true;
      for(const [j,f] of row.entries()){
        if(!f.editable)continue;
        const value=f.value();
        const bad=fixed&&j===1&&value!==""&&number(value)===null;
        if(bad){invalid++;valid=false;}
        f.input.setAttribute("aria-invalid",bad?"true":"false");
        f.ink.textContent=value;
      }
      const a=number(row[0].value()),raw=number(row[1].value());
      const b=transform(raw,select.value);
      if(valid&&row[0].value()&&row[1].value())complete++;
      if(a!==null&&raw!==null){
        if(b===null)excluded++;
        else points.push({a,b,i});
      }
    }
    lastPoints=points;
    const hasPair=points.length>=2;
    const reset=compare.hidden||!compare.open;
    compare.hidden=!hasPair;
    if(hasPair){
      setOptions(leftPoint,true);
      setOptions(rightPoint,false);
      if(reset)rightPoint.selectedIndex=points.length-1;
    }
    count.textContent=complete+" / "+trs.length;
    count.setAttribute("aria-label","已記錄 "+count.textContent);
    saved.textContent=invalid?"請檢查標示的讀數，只填數字，不用寫單位。":"已記錄 "+count.textContent;
    clear.disabled=empty();
    note.dataset.base=excluded?excluded+" 筆無法換算，保留原始記錄。":points.length?"測量點 "+points.length:"填入數值後顯示";
    note.textContent=note.dataset.base;
    plot();
    if(store)write();
  }
  trs.forEach((tr,i)=>{
    tr.addEventListener("focusin",()=>choose(i));
    tr.addEventListener("focusout",()=>choose(-1));
  });
  try {
    last=localStorage.getItem(draftKey);
    const state=JSON.parse(last);
    if(state&&state.sig===sig&&Array.isArray(state.values)){
      for(const [i,line] of inputs.entries())for(const [j,f] of line.entries()){
        const value=state.values[i]?.[j];
        if(f.editable&&typeof value==="string")f.input.value=value.slice(0,32);
      }
      if(Array.from(select.options).some(o=>o.value===state.rule))select.value=state.rule;
      if(Array.isArray(state.answers))answers.forEach((answer,i)=>{
        const stored=state.answers[i];
        if(Array.isArray(stored)&&stored[0]===answer.key&&typeof stored[1]==="string")answer.set(stored[1]);
      });
      status.textContent="已載入這台裝置的記錄";
    }
  } catch { unavailableStorage(); }
  privacy.hidden=!last;
  update();
  let resize;
  window.addEventListener("resize",()=>{
    clearTimeout(resize);
    resize=setTimeout(plot,120);
  });
  window.addEventListener("beforeprint",plot);
  window.addEventListener("afterprint",plot);

  // The embedded frame is the same experiment that powers the challenge map.
  // It owns the clock and readouts. No approximation or key is substituted.
  const start=q(".sheet-primary");
  if(!["http:","https:"].includes(location.protocol)||!window.HTMLDialogElement)return;
  start.removeAttribute("target");
  start.setAttribute("aria-haspopup","dialog");
  start.addEventListener("click",e=>{
    if(e.metaKey||e.ctrlKey||e.altKey||e.shiftKey)return;
    e.preventDefault();
    launch();
  });
  function launch() {
    const dialog=make(document.body,"dialog","sheet-lab");
    const header=make(dialog,"div","sheet-bar");
    make(header,"strong",null,title).id="measure-title";
    dialog.setAttribute("aria-labelledby","measure-title");
    const back=button(header,"sheet-quiet","回學習單",()=>dialog.close());
    const body=make(dialog,"div","sheet-experiment");
    const frame=make(body,"iframe");
    frame.title=title+" · "+"實驗台";
    const rail=make(body,"section","sheet-capture");
    const railTop=make(rail,"div","sheet-label");
    make(railTop,"strong",null,fixed?"量測記錄":"觀察記錄");
    const total=make(railTop,"span",null,count.textContent);
    const readings=make(rail,"div","sheet-now");
    const tips=make(rail,"p","sheet-hint","實驗台準備中…");
    const progress=make(rail,"div","sheet-stops");
    const bar=make(rail,"div","sheet-nudge");
    const actions=make(rail,"div","sheet-lab-actions");
    const msg=make(rail,"div","sheet-cue");
    msg.setAttribute("role","status");
    const link=make(rail,"a","sheet-quiet","在新分頁開啟實驗");
    link.href=start.href;link.target="_blank";link.rel="noopener";link.hidden=true;
    let lab,sensor,timer,failTimer,locked=false;
    const fields=inputs.map(line=>line[1]);
    const rows=[];
    function refreshProgress() {
      total.textContent=count.textContent;
      for(const [i,b] of rows.entries()){
        const value=fields[i].value();
        const stored=number(value)!==null;
        b.classList.toggle("filled",stored);
        b.textContent=(stored?"✓ ":"")+xs[i];
        b.setAttribute("aria-label",headings[0]+" "+xs[i]+(stored?" · "+headings[1]+" "+value:""));
      }
    }
    function fail() {
      if(!dialog.open)return;
      tips.textContent="無法連到量測台。可以開啟實驗後，回記錄表手動填寫。";
      link.hidden=false;
    }
    function enterOpen() {
      tips.textContent=prompt[2];
      const pair=[0,1].map((_,j)=>{
        const wrap=make(readings,"label",null,headings[j]);
        const input=make(wrap,"input");
        input.type="text";input.maxLength=32;input.autocomplete="off";
        input.addEventListener("input",()=>{take.disabled=!pair.every(p=>p.value.trim());});
        return input;
      });
      const take=button(actions,"sheet-primary","記下這筆",()=>{
        const i=inputs.findIndex(line=>!line[0].value()&&!line[1].value());
        if(i<0){msg.textContent="表格已滿，回學習單可修改個別記錄。";return;}
        pair.forEach((p,j)=>{inputs[i][j].input.value=p.value.trim();p.value="";});
        update(true);
        refreshProgress();
        msg.textContent="已記錄 "+count.textContent;
        take.disabled=true;
      });
      take.disabled=true;
      button(actions,"sheet-quiet","看記錄",()=>dialog.close("table"));
    }
    function enterMeasured() {
      const find=(list,name,u)=>list.findIndex(field=>field.label===name && field.unit===u);
      sensor={x:find(lab.summary.sliders,x,xu),y:find(lab.summary.readouts,y,yu)};
      if(sensor.x<0||sensor.y<0){fail();return;}
      const current=headings.map(label=>{
        const meter=make(readings,"div");
        make(meter,"span",null,label);
        return make(meter,"strong",null,"—");
      });
      const target=i=>{
        if(locked)return;
        locked=true;
        lab.set(sensor.x,xs[i]);
        requestAnimationFrame(()=>{locked=false;refresh();});
      };
      for(const [i,a] of xs.entries())rows.push(button(progress,"",String(a),()=>target(i)));
      progress.setAttribute("aria-label",headings[0]);
      progress.setAttribute("role","group");
      button(bar,"sheet-quiet","找控制項",()=>lab.focus(sensor.x));
      button(bar,"sheet-quiet","還原器材",()=>{
        lab=null; clearInterval(timer);
        bar.replaceChildren();progress.replaceChildren();rows.length=0;
        actions.replaceChildren();readings.replaceChildren();
        tips.textContent="實驗台準備中…";msg.textContent="";
        frame.src=source;
        clearTimeout(failTimer);failTimer=setTimeout(fail,15000);
      });
      const take=button(actions,"sheet-primary","記下讀數",()=>{
        const r=observed(lab,sensor,xs);
        if(!r?.ready||locked)return;
        const f=fields[r.i];
        if(f.value() && f.value()!==r.raw && !confirm("這一列已有讀數，要用新的測量取代嗎？"))return;
        f.input.value=r.raw;
        update(true);
        refreshProgress();
        msg.textContent="已記錄 "+xs[r.i]+" → "+r.raw+" "+yu;
        if(unavailable||conflict)msg.textContent+=" · "+status.textContent;
        refresh();
      });
      const graph=button(actions,"sheet-quiet","看圖表",()=>dialog.close("graph"));
      const text=(el,str)=>{if(el.textContent!==str)el.textContent=str;};
      function refresh(){
        if(!dialog.open||!lab)return;
        const r=observed(lab,sensor,xs);
        if(!r)return;
        const same=r.i>=0 && fields[r.i].value()===r.raw;
        const next=fields.findIndex(f=>number(f.value())===null);
        text(current[0],Number.isFinite(r.x)?fmt(r.x):"—");
        text(current[1],r.raw||"—");
        rows.forEach((b,i)=>{
          if(b.getAttribute("aria-pressed")!==String(i===r.i))b.setAttribute("aria-pressed",String(i===r.i));
        });
        let cue;
        if(!r.stable)cue="只改變「"+x+"」。其他條件請回到初始值。";
        else if(next<0)cue="每列都有讀數了。哪些點最能支持你的預測？";
        else if(r.i<0||same)cue="拖曳或選下方刻度，試試 "+x+" = "+xs[next]+" "+xu;
        else if(r.y===null)cue="等實驗台出現數值，再記錄這一列。";
        else cue="核對 "+x+" 和 "+y+"，把這次的測量加到表格。";
        if(!lab.pending())text(tips,cue);
        take.disabled=!r.ready || locked || same;
        text(take,same?"已記錄":(r.i<0||!fields[r.i].value())?"記下讀數":"更新讀數");
        graph.disabled=!fields.some(f=>number(f.value())!==null);
      }
      refreshProgress();refresh();
      timer=setInterval(refresh,150);
    }
    function ready(event) {
      if(event.source!==frame.contentWindow||event.origin!==location.origin||
        event.data?.id!==id||!dialog.open)return;
      if(event.data.type==="lab-error"){fail();return;}
      if(event.data.type!=="lab-ready"||lab)return;
      lab=frame.contentWindow.DuoLab;
      if(!lab||lab.summary.id!==id)return;
      frame.contentWindow.addEventListener("keydown",e=>{
        if(e.key==="Escape"&&!e.defaultPrevented&&!e.isComposing)dialog.close();
      });
      clearTimeout(failTimer);
      link.hidden=true;
      if(fixed)enterMeasured();else enterOpen();
    }
    window.addEventListener("message",ready);
    dialog.addEventListener("close",()=>{
      clearInterval(timer);clearTimeout(failTimer);
      window.removeEventListener("message",ready);
      dialog.remove();document.documentElement.classList.remove("sheet-active");
      if (dialog.returnValue==="graph"||dialog.returnValue==="table") {
        const graph=dialog.returnValue==="graph";
        (graph ? chartBlock : panel).scrollIntoView({block:"start",behavior:"instant"});
        (graph ? select : inputs[0][0].input).focus({preventScroll:true});
      } else start.focus({preventScroll:true});
    },{once:true});
    document.documentElement.classList.add("sheet-active");
    dialog.showModal();back.focus();
    const params=new URLSearchParams({id,sheet:1,theme:document.documentElement.dataset.theme||"light",
      maxh:String(Math.round(Math.min(550,Math.max(205,frame.clientHeight-78))))});
    const source="../duo/embed.html?"+params;
    frame.src=source;
    failTimer=setTimeout(fail,15000);
  }
})();
