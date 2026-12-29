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
    "measurement-error": ["測定の回数", "不確かさ (mm)", "物差しとゼロ点のずれは一定にして、測定回数を増やすたびに合成標準不確かさを記録しよう。"],
    "vernier-micrometer": ["そろう目盛り k", "小数部分 (mm)", "測定器はそのままに、目盛が重なる位置を探そう。主尺の読みを超えた長さを記録しよう。"],
    inertia: ["摩擦係数", "滑走距離 (m)", "初速度をそろえ、台車が止まるのを待って距離を読もう。止まらない場合は理由を書こう。"],
    "conveyor-friction": ["ベルトの速さ (m/s)", "同じ速さになるまで (s)", "ベルトの速さを変え、物体がベルトに対して滑らなくなるまでの時間を記録しよう。"],
    "incline-friction-coefficient": ["質量 (kg)", "滑り出す角度 (°)", "接触面を変えずに斜面をゆっくり持ち上げ、滑り出した角度を記録しよう。"],
    collision2d: ["衝突パラメータ b", "球 1 の散乱角 (°)", "質量比を一定にし、衝突する位置を変えよう。球が離れたところで角度を読もう。"],
    recoil: ["砲身の質量 (kg)", "反動の速度 (m/s)", "砲弾の質量と速度を固定して発射し、砲身の速度を符号も含めて毎回記録しよう。"],
    "ballistic-pendulum": ["初速度 (m/s)", "上昇した高さ (m)", "弾の初速度だけを変え、おもりが最も高くなったところで高さを読もう。"],
    "work-energy": ["合力の仕事 (J)", "運動エネルギー (J)", "静止から出発し、いくつかの位置で一時停止しよう。その瞬間の合力の仕事と運動エネルギーを対にして記録しよう。"],
    "heat-engine-principle": ["栓の固さ", "栓の力学的エネルギー", "水量と火力は一定にして栓の固さを変え、栓が飛び出したときの力学的エネルギーを記録しよう。"],
    "reflection-boundary": ["反射端", "位相差 (°)", "固定端と自由端で反射後の位相を比較しよう。振幅を変えてもう一度試そう。"],
    "lens-displacement": ["スクリーンまでの距離 D (cm)", "2 点間の距離 (cm)", "鮮明に像ができる位置を 2 か所探し、両者の距離を記録しよう。スクリーンを動かしてもう一度探そう。"],
    "thin-film": ["膜厚 (nm)", "反射光の波長 (nm)", "見る角度はそのままに、膜の厚さだけを変えよう。可視域に明るいピークがなければ、その様子をそのまま記録しよう。"],
    lenz: ["磁極と動き", "検流計の振れ", "同じ磁極を近づけ、止め、遠ざけよう。針の振れる向きを毎回記録し、磁極を入れ替えよう。"],
    "em-spectrum": ["波長 (m)", "周波数 (Hz)", "異なる波長帯でそれぞれ 1 点を選び、波長と周波数を対にして記録しよう。小さい値には 1e-9 のような表記も使える。"],
    "geiger-statistics": ["測定順", "今回の計数", "計数率と測定時間を固定し、続けて 6 回測ろう。各回の結果と全体の平均を比べよう。"]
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
  make(hint,"p",null,fixed?"測定値を入力するとグラフに点が表示されます。":"文字でも記録できます。両方に数値を入力するとグラフに点が表示されます。");
  panel.insertBefore(hint,panel.querySelector(".worksheet-table-wrap"));
  if (!fixed) {
    q(".sheet-help").textContent=prompt[2];
    panel.querySelector("p").textContent=prompt[2];
    const th=panel.querySelectorAll("th");
    headings.forEach((h,i)=>th[i].textContent=h);
  }
  const privacy=make(root.querySelector(".sheet-resource"),"div","sheet-privacy","共用端末では、終了前に記録を消去してください。");
  const watch=make(panel,"div","sheet-watch");
  const saved=make(watch,"span");
  saved.setAttribute("role","status");
  const clear=button(watch,"sheet-quiet","記録を消去",()=>{
    if(!confirm("このシートの予想、測定値、回答を消去しますか？他の実験の記録は残ります。"))return;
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
  const options=make(form,"label",null,"グラフの種類");
  const select=make(options,"select");
  for(const [key,name] of [["plain","測定値"],["square","縦軸の 2 乗"],["root","縦軸の平方根"],["inverse","縦軸の逆数"]]){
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
      reportStorage("端末の記録を削除できませんでした。保存の権限を確認して、もう一度お試しください。",true);
      clear.disabled=false;
    }else reportStorage("記録はこのページにのみ残ります。閉じる前に印刷して保存してください。",true);
  }
  function write() {
    // A quota failure can be temporary. Clearing must still be able to
    // remove the last saved version, especially on a shared device.
    try{
      if(localStorage.getItem(draftKey)!==last){
        conflict=true;
        reportStorage("別のタブで更新されました。ここでの変更はこのページにのみ残ります。印刷して保存してください。",true);
        return;
      }
      const data=JSON.stringify({sig,values:inputs.map(r=>r.map(f=>f.value())),rule:select.value,
        answers:answers.map(f=>[f.key,f.value()])});
      if(empty()){localStorage.removeItem(draftKey);last=null;}
      else{localStorage.setItem(draftKey,data);last=data;}
      reportStorage(last?"この端末に保存しました":"");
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
  make(compare,"summary",null,"2 点を選んで傾きを測る");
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
  make(compare,"p","sheet-small","傾きは 2 点間の平均変化率を表します。他の 2 点を選んでも同じですか？");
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
    slopeText.textContent=!r?"":a.i===b.i?"異なる 2 つの記録を選んでください。":
      "Δx = "+fmt(r.dx)+"　Δy = "+fmt(r.dy)+"　"+(r.slope===null?"2 点の横座標が同じなので、傾きは定義できません。":"Δy / Δx = "+fmt(r.slope));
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
    count.setAttribute("aria-label","記録 "+count.textContent);
    saved.textContent=invalid?"印のある測定値を確認してください。単位を省き、数字だけ入力してください。":"記録 "+count.textContent;
    clear.disabled=empty();
    note.dataset.base=excluded?excluded+" 件は変換できません。元の記録は残ります。":points.length?"測定点 "+points.length:"数値を入力すると表示されます";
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
      status.textContent="この端末の記録を読み込みました";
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
    const back=button(header,"sheet-quiet","シートに戻る",()=>dialog.close());
    const body=make(dialog,"div","sheet-experiment");
    const frame=make(body,"iframe");
    frame.title=title+" · "+"実験台";
    const rail=make(body,"section","sheet-capture");
    const railTop=make(rail,"div","sheet-label");
    make(railTop,"strong",null,fixed?"測定記録":"観察記録");
    const total=make(railTop,"span",null,count.textContent);
    const readings=make(rail,"div","sheet-now");
    const tips=make(rail,"p","sheet-hint","実験台を準備中…");
    const progress=make(rail,"div","sheet-stops");
    const bar=make(rail,"div","sheet-nudge");
    const actions=make(rail,"div","sheet-lab-actions");
    const msg=make(rail,"div","sheet-cue");
    msg.setAttribute("role","status");
    const link=make(rail,"a","sheet-quiet","新しいタブで実験を開く");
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
      tips.textContent="実験台に接続できません。実験を開き、記録表に戻って手入力できます。";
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
      const take=button(actions,"sheet-primary","値を記録",()=>{
        const i=inputs.findIndex(line=>!line[0].value()&&!line[1].value());
        if(i<0){msg.textContent="記録表がいっぱいです。シートに戻ると各行を編集できます。";return;}
        pair.forEach((p,j)=>{inputs[i][j].input.value=p.value.trim();p.value="";});
        update(true);
        refreshProgress();
        msg.textContent="記録 "+count.textContent;
        take.disabled=true;
      });
      take.disabled=true;
      button(actions,"sheet-quiet","記録を見る",()=>dialog.close("table"));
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
      button(bar,"sheet-quiet","操作部を探す",()=>lab.focus(sensor.x));
      button(bar,"sheet-quiet","器具を元に戻す",()=>{
        lab=null; clearInterval(timer);
        bar.replaceChildren();progress.replaceChildren();rows.length=0;
        actions.replaceChildren();readings.replaceChildren();
        tips.textContent="実験台を準備中…";msg.textContent="";
        frame.src=source;
        clearTimeout(failTimer);failTimer=setTimeout(fail,15000);
      });
      const take=button(actions,"sheet-primary","測定値を記録",()=>{
        const r=observed(lab,sensor,xs);
        if(!r?.ready||locked)return;
        const f=fields[r.i];
        if(f.value() && f.value()!==r.raw && !confirm("この行にはすでに値があります。今回の測定値で置き換えますか？"))return;
        f.input.value=r.raw;
        update(true);
        refreshProgress();
        msg.textContent="記録 "+xs[r.i]+" → "+r.raw+" "+yu;
        if(unavailable||conflict)msg.textContent+=" · "+status.textContent;
        refresh();
      });
      const graph=button(actions,"sheet-quiet","グラフを見る",()=>dialog.close("graph"));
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
        if(!r.stable)cue="「"+x+"」だけを変え、他の条件は初期値に戻してください。";
        else if(next<0)cue="すべての行に値が入りました。予想を最もよく裏付けるのはどの点でしょうか。";
        else if(r.i<0||same)cue="ドラッグするか下の目盛を選んで、次の値を試そう "+x+" = "+xs[next]+" "+xu;
        else if(r.y===null)cue="値が表示されてから、この行を記録してください。";
        else cue="確認しよう "+x+" と "+y+" を確認して、今回の測定を表に追加しよう。";
        if(!lab.pending())text(tips,cue);
        take.disabled=!r.ready || locked || same;
        text(take,same?"記録済み":(r.i<0||!fields[r.i].value())?"測定値を記録":"値を更新");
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
