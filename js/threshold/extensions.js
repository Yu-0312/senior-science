/* The class can jump to an apparatus with known inputs. Build every example
   with the same public controls as a student; never mark a notebook complete. */
(function(){
  "use strict";
  function lesson(P,bag,mode,ask){
    const doIt=(key,actions)=>{for(const a of actions)bag[key]=P.step(bag[key],...a);};
    if(ask==="zero"&&mode==="dark")doIt("dark",[["setVoltage",0]]);
    if(["trace","arrival","stop","sensor"].includes(mode)){
      doIt("dark",[["setVoltage",0],["pulse"],["diagnose","A"],["inspect",24]]);
      if(mode!=="trace")doIt("dark",[["inspect",76],["identifyChange","direction"]]);
      if(mode==="arrival"&&!ask)doIt("dark",[["checkMeters","bright"],["checkMeters","ultraviolet"]]);
      if(mode==="stop")doIt("dark",[["extendStudy"],["prepareMeasurement",40],["pulse"],["prepareMeasurement",35],["pulse"]]);
    }
    if(mode==="receiver"||mode==="message"||mode==="fit"){
      bag.receiver=P.create("receiver",{wavelength:420,slots:[0,2]});
      doIt("receiver",[["scan"]]);
      if(mode!=="receiver"){
        for(const tick of [39,40,65,66])doIt("receiver",[["move",tick],["scan"]]);
        doIt("receiver",[["move",52],["test"]]);
      }
    }
    if(mode==="twins")bag.twins=P.create("twins",{sample:{a:"zinc",b:"copper"}});
    if(mode==="mystery")bag.mystery=P.create("mystery",{seed:138});
  }

  const flags={noise:"藍光干擾",clear:"只剩紫光",dark:"全部被擋"};
  const nm=v=>v+" nm";
  const yes=b=>b?"有電子":"無電子";
  const outcome=["都沒有","B","A","A + B"];
  function receiver(c) {
    const {P,s,el,btn,row,tell,stat,dial,drawing,below,title,controls,extra,reply,run,go}=c;
    const done=s.finished, balance=s.step==="balance", forecasting=s.forecasting;
    const question={separate:"八個脈衝中，哪兩個是紫光？",
      ceiling:"再提高電壓，紫光在哪裡消失？",
      balance:"電源不穩，訊號還能留下來嗎？",
      finished:"接收器已經校準"};
    const instructions={separate:"有六次藍光和兩次紫光。移動電壓逐次掃描，找出從「混有藍光」到「只剩紫光」的相鄰兩格。",
      ceiling:"用同樣的方法找出從「只剩紫光」到「全部被擋」的相鄰兩格。",
      balance:"讓電源上下波動時，最低電壓與最高電壓都能準確保留兩個紫光訊號。",
      finished:"電壓在測試範圍內波動，兩個紫光脈衝都能保留。現在可以送出一幅畫，或檢驗兩條直線。"};
    title(question[s.step],"脈衝接收器"+"  ·  460 nm / "+nm(s.wavelength),instructions[s.step]);
    const pane=drawing();
    const display=el("div",pane,"th-scope");
    const legend=row(display,"th-split");
    el("span",legend,"","入射光子數");el("span",legend,"","點一格看證據");
    const bars=el("div",display,"th-pulses");
    const read=a=>a.stress?(c.ui.upper?a.stress.upper:a.stress.lower):a.current;
    function paintScan(a) {
      bars.replaceChildren();
      for(const cell of a.pulses) {
        const value=read(a)?.counts[cell.id];
        const b=btn(bars,"",()=>run("inspect",cell.id),"th-pulse "+cell.source,"pulse-"+cell.id);
        b.setAttribute("aria-pressed",String(a.selectedPulse===cell.id));
        el("b",b,"",cell.photons);
        const zone=el("span",b,"th-bars");
        const incoming=el("i",zone,"th-in"),received=el("i",zone,"th-out");
        incoming.style.height=cell.photons*17+"%";received.style.height=(value||0)*17+"%";
        el("strong",b,"",value??"—");el("small",b,"","#"+(cell.id+1));
        b.setAttribute("aria-label","#"+(cell.id+1)+" · "+cell.photons+" → "+(value??"—"));
      }
    }
    paintScan(s);
    const legend2=row(display,"th-split");
    el("span",legend2,"","抵達電子數");
    const mark=a=>read(a)?P.volts(read(a).ticks)+" · "+flags[read(a).signal]:"未量測";
    const hint=el("b",legend2,"",mark(s));
    if(s.stress){
      const both=row(below,"th-wrap");
      for(const upper of [false,true]){
        const a=upper?s.stress.upper:s.stress.lower;
        c.pill(both,(upper?"高端":"低端")+" "+P.volts(a.ticks),!!c.ui.upper===upper,
          ()=>{c.ui.upper=upper;c.paint();},upper?"scan-upper":"scan-lower");
      }
    }
    if(s.selectedPulse!==null) {
      const cell=s.pulses[s.selectedPulse];
      const color={unknown:"還不能確定",blue:"藍光",violet:"紫光"};
      tell(below,"#"+(cell.id+1)+" · "+color[cell.source]+" · "+
        (cell.detectedThrough==null?"—":P.volts(cell.detectedThrough))+" ✓  /  "+
        (cell.silentFrom==null?"—":P.volts(cell.silentFrom))+" ×");
    }
    const stats=row(below,"th-stats");
    const interval=(a,b)=>(a==null?"—":P.volts(a))+" / "+(b==null?"—":P.volts(b));
    stat(stats,"藍光邊界",interval(s.lastNoise,s.firstClear));
    stat(stats,"紫光邊界",interval(s.lastClear,s.firstDark));
    if(!done) {
      if(forecasting){
        const lower=s.draftLower??Math.min(79,s.lastNoise+1);
        const forecast=el("div",controls,"th-stat");
        el("span",forecast,"","兩種光的光子能量差");
        el("strong",forecast,"",s.extraEnergy.toFixed(3)+" eV");
        let guess=lower;
        dial(controls,"forecast","預測紫光最後有訊號的電壓",s.lastNoise,79,lower,P.volts,
          v=>{guess=v;},v=>run("draft",v-s.lastNoise));
        btn(controls,"保留預測並試測",()=>{
          if(P.trial(s,guess)==null){reply("這個預測和已有讀數矛盾，請再看紫光的已知範圍。","warn");return;}
          run("predictViolet",guess);
        },"th-main","estimate");
        btn(controls,"直接量測",()=>run("showForecast",false),"","skip-forecast");
      }else{
        const delta=s.drift||0;
        let bounds;
        dial(controls,"receiver-voltage",balance?"電源中心值":"反向電壓",delta,80-delta,s.ticks,P.volts,v=>{
          const a=P.step(s,"move",v);paintScan(a);hint.textContent=mark(a);
          if(bounds)bounds.textContent=interval(v-delta,v+delta);
        },v=>run("move",v));
        if(balance) {
          bounds=stat(controls,"±"+P.volts(delta),interval(s.supply.low,s.supply.high));
          btn(controls,"量測電源兩端",()=>run("test"),"th-main","stress").disabled=!s.canTest;
          if(s.stress)reply(flags[s.stress.lower.signal]+" ／ "+flags[s.stress.upper.signal]+" · "+
            "移動中心值，讓兩端都在可用區間。","warn");
        }else{
          btn(controls,"掃描八個脈衝",()=>run("scan"),"th-main","scan").disabled=!s.canScan;
          if(s.nextSetting!=null&&s.scans.length>2)btn(controls,"試試未測區間的中點",()=>run("move",s.nextSetting),"","suggest");
          if(s.canForecast)btn(controls,"換成預測尺",()=>run("showForecast",true),"","forecast-mode");
        }
      }
    } else {
      stat(controls,"通過測試的電源範圍",interval(s.stress.lower.ticks,s.stress.upper.ticks));
      btn(controls,"用光傳一幅畫 →",()=>go("message"),"th-main","next-message");
      btn(controls,"用第三種顏色驗證 →",()=>go("fit"),"","next-fit");
    }
    if(s.blueProven) {
      const group=el("div",below,"th-evidence");
      el("b",group,"","460 nm   ·   光子率變了，截止電壓呢？");
      tell(group,compareBlue(s,c.bag.dark.prediction));
      tell(group,"亮度改變了讀到的電子數。兩種亮度都在相同的一格歸零。");
    }
    if(s.forecastDifference!=null)tell(controls,"實測與預測的刻度差"+" · "+s.forecastDifference);
    if(s.scans.length){
      const scans=el("div",extra,"th-scan-list");
      for(const a of s.scans.slice().sort((a,b)=>a.ticks-b.ticks)){
        const b=btn(scans,P.volts(a.ticks)+" · "+flags[a.signal],()=>run("move",a.ticks),"", "read-"+a.ticks);
        b.disabled=done||balance;
        b.setAttribute("aria-pressed",String(s.ticks===a.ticks));
      }
    }
  }

  function compareBlue(r,prediction) {
    const [on,off]=r.blueEvidence;
    const note=prediction===true?"你預測要升高電壓。比較兩種亮度的最後一格。":
      prediction===false?"你的預測與兩組讀數相符。":"";
    return note+Pvolts(on.ticks)+" · 1× → "+on.faint+" e⁻  /  5× → "+on.bright+" e⁻  ·  "+
      Pvolts(off.ticks)+" · 1× → "+off.faint+" e⁻  /  5× → "+off.bright+" e⁻";
  }
  const Pvolts=v=>window.ThresholdPhysics.volts(v);
  function message(c) {
    const {P,s,el,btn,row,tell,stat,pill,drawing,below,title,controls,reply,run,apply,save,paint,bag,go,onDraw}=c;
    const motion=matchMedia("(prefers-reduced-motion: reduce)");
    if(motion.matches&&s.sweep.running){
      if(c.commit("sweep",false))paint();
      return;
    }
    title("怎樣讓圖案穿過藍光背景？",
      "8 × 8   ·   "+nm(s.wavelength)+" / 460 nm",
      "畫面上的每一格都是一個光脈衝。畫出紫色圖案，再從剛才量過的四個電壓中選一個，讓接收端看見原圖。");
    const pane=drawing(),scope=el("div",pane,"th-scope");
    const panels=el("div",scope,"th-panels");
    const sender=el("div",panels),receiver=el("div",panels);
    const input="畫出紫光", output="接收的訊號";
    const h1=row(sender,"th-split"), h2=row(receiver,"th-split");
    el("b",h1,"",input);el("b",h2,"",output);
    const total=el("span",h2);
    const pen=el("div",sender,"th-cells th-pen"), lamp=el("div",receiver,"th-cells th-lamp");
    const cursor=el("div",scope,"th-probe-text");
    const keys={ArrowRight:[1,0],ArrowLeft:[-1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};
    function matrix(parent,label,edit) {
      parent.setAttribute("role","group");parent.setAttribute("aria-label",label);
      const cells=[];
      for(let i=0;i<64;i++){
        const b=btn(parent,"",e=>{
          if(edit&&e.detail>0&&typeof PointerEvent==="function")return;
          run(edit?"toggle":"inspect",i);
        },"th-cell",(edit?"ink-":"see-")+i);
        b.onkeydown=e=>{
          if(!Object.hasOwn(keys,e.key))return;
          e.preventDefault();
          const [dx,dy]=keys[e.key];
          const next=P.step(P.step(bag.message,"select",i),"move",dx,dy).cursor;
          if(next!==i){
            if(edit)apply("message","showAll");
            apply("message",edit?"select":"inspect",next);
            cells[next].focus({preventScroll:true});save();paint();
          }
        };
        cells.push(b);
      }
      return cells;
    }
    const left=matrix(pen,input,true), right=matrix(lamp,output,false);
    function paintCells(a) {
      const focus=a.sweep.cursor??a.cursor;
      for(let i=0;i<64;i++){
        const k=P.probe(a,i),seen=i<a.sweep.shown;
        const hot=i===focus;
        const selection=i===a.cursor;
        left[i].tabIndex=selection?0:-1;right[i].tabIndex=hot?0:-1;
        left[i].setAttribute("aria-label",k.address+" · "+(k.violet?"紫光":"藍光"));
        left[i].setAttribute("aria-pressed",String(k.violet));
        right[i].setAttribute("aria-label",k.address+" · "+(seen?k.electrons+" e⁻":"—"));
        right[i].dataset.power=seen?k.electrons:"off";
        right[i].classList.toggle("hot",hot);
        left[i].classList.toggle("hot",hot);
      }
      const k=P.probe(a,focus);
      cursor.textContent=k.address+"   ·   "+nm(k.violet?a.wavelength:460)+"    × "+k.photons+"    →    "+k.electrons+" e⁻";
      total.textContent=a.sweep.lit+" / "+a.sweep.shown;
    }
    paintCells(s);
    let id=null,timer=null;
    function at(e){
      const r=pen.getBoundingClientRect();return P.cell(e.clientX-r.left,e.clientY-r.top,r.width);
    }
    function stroke(e){
      if(id!==e.pointerId)return;
      const i=at(e);
      if(i!==null&&apply("message","drag",i))paintCells(bag.message);
    }
    function finish(e){
      if(e.pointerId!==id)return;
      if(e.type==="pointerup")stroke(e);
      id=null;apply("message","end");save();paint();
    }
    pen.onpointerdown=e=>{
      const i=at(e);
      if(id!==null||e.button!==0||i===null)return;
      e.preventDefault();clearTimeout(timer);
      id=e.pointerId;pen.setPointerCapture(id);
      apply("message","begin",i);paintCells(bag.message);
    };
    pen.onpointermove=stroke;
    pen.onpointerup=pen.onpointercancel=pen.onlostpointercapture=finish;
    panels.classList.toggle("zoom",!!c.ui.large);
    const size=btn(below,c.ui.large?"並排比較":"放大畫布",()=>{
      c.ui.large=!c.ui.large;paint();
      c.root.querySelector(".th-pen")?.scrollIntoView({block:"center"});
    },"th-zoom-toggle","zoom-ink");
    size.setAttribute("aria-pressed",String(!!c.ui.large));
    const tools=row(below,"th-wrap");
    for(const [key,name] of [["heart","愛心"],["wave","波形"],["empty","清空畫布"]]){
      btn(tools,name,()=>run("replace",key),"","draw-"+key);
    }
    btn(tools,"復原一筆",()=>run("restore"),"","undo").disabled=!s.undoCount;
    tell(controls,"反向電壓","th-label");
    const settings=row(controls,"th-wrap");
    for(const [i,k] of ["blue","low","high","dark"].entries()){
      pill(settings,P.volts(s.calibration[i].ticks),s.stop===k,()=>run("stop",k),"filter-"+k);
    }
    const lights=row(controls,"th-wrap");
    for(const k of [false,true])pill(lights,"藍光背景"+" ×"+(k?5:1),s.bright===k,()=>run("bright",k),k?"bright":"faint");
    const actions=row(controls,"th-wrap");
    const sweep=s.sweep;
    const reduced=motion.matches;
    if(!reduced||sweep.running)btn(actions,sweep.running?"暫停":"逐格播放",()=>run("sweep",false),"","sweep");
    btn(actions,"讀一列",()=>run("sweep",true),"","one-row");
    if(sweep.cursor!==null)btn(actions,"顯示全部",()=>run("showAll"),"","show-all");
    const result=stat(below,"已讀取的電子總數",sweep.electrons+" e⁻");
    btn(controls,s.saved?"已保留這幅畫":"保留圖案與四組讀數",
      ()=>run("pinMessage"),"th-main","pin-message").disabled=!s.canPin;
    if(s.note)btn(controls,"用第三種顏色驗證 →",()=>go("fit"),"","next-fit");
    const info={
      empty:"現在只有藍光。畫幾格紫光來傳遞訊息。",
      full:"留一些藍色背景，才能判斷訊號是否分離。",
      survives:"接收端保留了原圖。把藍光加亮五倍再比較。",
      washed:"背景也亮了。找出能擋住藍光電子的電壓。",
      lost:"一格都沒亮。連紫光釋放的電子也被擋住了。"
    };
    if(sweep.complete)reply(s.frame.contrast==="survives"&&s.bright?
      "藍光變亮了，紫色圖案仍清晰。電壓能篩選出動能較大的電子。":
      info[s.frame.contrast],s.frame.contrast==="survives"?"good":"");
    function tick(){
      if(!apply("message","advance"))return;
      const a=bag.message;
      if(!a.sweep.running){save();paint();return;}
      paintCells(a);result.textContent=a.sweep.electrons+" e⁻";
      timer=setTimeout(tick,78);
    }
    if(sweep.running)timer=setTimeout(tick,78);
    const adjustMotion=()=>{
      if(motion.matches&&bag.message.sweep.running)run("sweep",false);
      else if(id===null)paint();
    };
    motion.addEventListener("change",adjustMotion);
    onDraw(()=>{
      motion.removeEventListener("change",adjustMotion);
      clearTimeout(timer);if(id!==null)apply("message","end");
    });
  }


  const rangeH=a=>a.roundedLow.toFixed(3)+" – "+a.roundedHigh.toFixed(3)+"  × 10⁻¹⁵ eV·s";
  function svg(parent,tag,attrs,text) {
    const e=document.createElementNS("http://www.w3.org/2000/svg",tag);
    for(const [k,v] of Object.entries(attrs))e.setAttribute(k,v);
    if(text!==undefined)e.textContent=text;
    parent.append(e);return e;
  }
  const label=(p,x,y,str,ink="#cee1ee",size=16,anchor="middle")=>
    svg(p,"text",{x,y,fill:ink,"font-size":size,"font-weight":600,"text-anchor":anchor},str);
  const line=(p,x,y,x2,y2,stroke,w=1,dash="")=>
    svg(p,"line",{x1:x,y1:y,x2,y2,stroke,"stroke-width":w,"stroke-dasharray":dash});
  function chart(parent,width,height,title) {
    return svg(parent,"svg",{viewBox:"0 0 "+width+" "+height,class:"th-chart",role:"img","aria-label":title});
  }
  function fit(c) {
    const {P,s,el,row,tell,stat,btn,dial,drawing,below,title,controls,reply,run,extra,report,go}=c;
    title("兩條線都符合實測，怎樣分出高下？",
      "截止電壓與頻率",
      s.finished?"綠光的新讀數排除了兩條線。看看還有哪些斜率能穿過三個測量區間。":
      "A、B 都穿過藍光和紫光的測量區間。用 500 nm 綠光，先找到兩條線預測不同的電壓，再實測。");
    const yes=b=>b?"有抵達":"未抵達";
    const panel=drawing();
    const plot=chart(panel,610,310,"橫軸為頻率，縱軸為截止電壓。虛線 B 與實線 A 都符合前兩種光的讀數。");
    const color={A:"#ffd083",B:"#c0a7ff",C:"#66e2c5",D:"#81cfff"};
    const green=P.frequency(500);
    const x=f=>88+(f-green)*3.18, y=v=>263-(v-.1)*298;
    label(plot,23,30,"V","#c8dde7",17);
    label(plot,577,280,"THz","#c8dde7",16);
    for(let n=1;n<=8;n++){
      line(plot,54,y(n/10),555,y(n/10),"#28465a");
      label(plot,46,y(n/10)+6,(n/10).toFixed(1),"#b9d0e0",16,"end");
    }
    for(const [point,ink] of [[{f:green,nm:500,...s.green},"#70edbe"],[s.blue,"#85d7ff"],[s.violet,"#d2b4ff"]]){
      const u=x(point.f);
      line(plot,u,39,u,264,"#3a5a70",1,"4 4");
      label(plot,u,26,nm(point.nm),ink,17);
      label(plot,u,289,point.f.toFixed(1),ink,16);
      if(point.hit!==undefined){
        svg(plot,"rect",{x:u-9,y:y(point.miss/100)-3,width:18,
          height:y(point.hit/100)-y(point.miss/100)+6,fill:ink,rx:3});
      }
    }
    for(const a of [...s.lines,...s.examples]){
      const group=svg(plot,"g",{opacity:a.contradiction ? .36 : 1});
      const right=s.violet.f+7;
      line(group,x(green),y(a.green),x(right),y(P.voltage(a,right)),color[a.id],3,a.id==="B"||a.id==="D"?"8 5":"");
      svg(group,"circle",{cx:x(green),cy:y(a.green),r:4,fill:color[a.id]});
    }
    const active=svg(plot,"g",{});
    const enlarged=el("div",below,"th-zoom");
    const prediction=el("div",below,"th-prediction");
    const result=el("div",controls,"th-evidence");
    const verdict=el("strong",result);
    const reason=tell(result,"");
    function rerender(a) {
      active.replaceChildren();
      const v=a.tick/100;
      line(active,54,y(v),x(green)+25,y(v),"#fff",2,"2 2");
      svg(active,"circle",{r:5,cx:x(green),cy:y(v),fill:"#163548",stroke:"#ffffff","stroke-width":2});
      enlarged.replaceChildren();prediction.replaceChildren();
      const pos=u=>9+(u-.12)*82/.12+"%";
      for(const num of [12,15,18,21,24]){
        const mark=el("span",enlarged,"th-mark-voltage",(num/100).toFixed(2));
        mark.style.left=pos(num/100);
      }
      const needle=el("span",enlarged,"th-needle");
      needle.style.left=pos(v);
      for(const b of a.lines) {
        const m=el("b",enlarged,"th-guess",b.id);
        m.style.left=pos(b.green);m.dataset.name=b.id;
        const card=el("div",prediction,"th-line-note");
        card.dataset.name=b.id;
        const status=b.contradiction?("× "+P.volts(b.contradiction.tick)+" "+yes(b.contradiction.hit)):yes(b.predictsHit);
        el("strong",card,"",b.id+" · "+b.green.toFixed(3)+" V");
        el("span",card,"",status);
      }
      verdict.textContent="500 nm  ·  "+P.volts(a.tick)+"  ·  "+(a.current?yes(a.current.hit):"未量測");
      reason.textContent=a.finished?"測量只能縮小範圍。C、D 是兩個仍然可能的例子。":
        a.current?"再移動一格，找有電子與無電子的交界。":
        a.lines[0].predictsHit!==a.lines[1].predictsHit?
        "A、B 的預測不同。這次測量可以排除至少一條線。":
        "兩條線的預測相同。試著把刻度移到兩個標記之間。";
    }
    function view(tick){
      const current=s.log.find(r=>r.tick===tick);
      if(!s.finished||!current)return s;
      const lines=s.lines.map(l=>({...l,predictsHit:P.predictsHit(l,tick)}));
      return {...s,tick,current,lines};
    }
    const selected=view(c.ui.lastFit);
    rerender(selected);
    if(!s.finished){
      dial(controls,"fit-voltage","綠光測試電壓",12,24,s.tick,P.volts,
        n=>rerender(P.step(s,"move",n)),n=>run("move",n));
      btn(controls,"照射綠光並測量",()=>run("test"),"th-main","fit-test").disabled=!s.canTest;
    }else{
      tell(controls,s.examples.map(l=>l.id+" · "+l.slope.toFixed(3)+" × 10⁻¹⁵ eV·s").join("\n"),"th-slope");
      btn(controls,"整理這次的證據",report,"th-main","fit-report");
      btn(controls,"再鑑定一片金屬 →",()=>go("mystery"),"","next-mystery");
    }
    if(s.log.length) {
      const readings=row(controls,"th-wrap");
      for(const a of s.log.slice().sort((a,b)=>a.tick-b.tick)){
        const hit=btn(readings,P.volts(a.tick)+"  "+(a.hit?"✓":"×"),()=>{
          if(!s.finished)run("move",a.tick);
          else{c.ui.lastFit=a.tick;c.paint();}
        },"","fit-"+a.tick);
        hit.setAttribute("aria-pressed",String(a.tick===selected.tick));
      }
      if(s.finished)reply("綠光的截止電壓"+"  "+P.volts(s.hit)+" < Vₛ ≤ "+P.volts(s.miss),"good");
    }
    const math=el("div",extra,"th-scan-list th-calc");
    stat(math,"只用兩色估計 h",rangeH(s.before));
    if(s.log.length)stat(math,"加入綠光後",rangeH(s.after));
    tell(math,"同一塊金屬的逸出功固定，eVₛ = hf − φ。把兩次測量相減，逸出功就會消去。每筆讀數都只精確到 0.01 V。");
  }


  const ev=v=>v.toFixed(2)+" eV";
  function guided(c) {
    const {P,O,s,el,row,tell,stat,btn,dial,drawing,below,title,controls,reply,run,go,extra,pill}=c;
    const spec={
      brightness:["紅光變亮，電子就能離開鈉嗎？",
        s.prediction===null?"先預測。把每秒照到鈉板上的紅光光子數提高到五倍，會看到電子嗎？":
        "保持紅光的波長不變，把光子率調到五倍。比較每一個光子能給出的能量。"],
      color:["換哪一種光，電子才會離開？",
        "保持每秒五個光子，改變波長。找到單顆光子能量足以讓電子離開的顏色。"],
      flux:["藍光加亮後，每顆電子跑得更快嗎？",
        "固定 460 nm，把光子率從一倍調到五倍。留意電子數和最大動能，哪一項跟著改變？"],
      material:["相同的藍光，換成鋅板會怎樣？",
        "先和上一步比較。鋅的逸出功較大，調整波長，找出能讓鋅放出電子的光。"],
      conclusion:["只有 400 nm 的光，該選哪塊板？",
        "讓光電管產生訊號。用剛才量到的數據，選出能放出電子的金屬。"]
    };
    const n=s.captures.length+1;
    title(spec[s.trial][0],n+" / 5   ·   E = hc / λ",spec[s.trial][1]);
    const pane=drawing();
    const scene=chart(pane,590,310,"每個光子單獨把能量交給一個電子。下方比較光子能量和金屬的逸出功。");
    const stats=row(below,"th-stats");
    const rate=stat(stats,"放出電子數／秒","");
    const energy=stat(stats,"最大動能","");
    const debt=stat(stats,"","");
    function display(a){
      const b=a.beam,tint=O.lightColor(b.nm);
      scene.replaceChildren();
      const stop=svg(scene,"defs",{});
      const bar=svg(stop,"linearGradient",{id:"th-strip",x1:0,x2:1,y1:0,y2:0});
      const cols=b.metal==="sodium"?["#9a6038","#f5d7a0","#a57242"]:["#6e8298","#d3e9ef","#6494aa"];
      for(const [i,color] of cols.entries())svg(bar,"stop",{offset:i*.5,"stop-color":color});
      label(scene,24,32,nm(b.nm)+"  × "+b.flux,tint,20,"start");
      label(scene,285,32,O.material[b.metal],"#fbdf9e",21);
      label(scene,563,32,b.emits?"已逸出":"未逸出",b.emits?"#7eedd6":"#ffd698",19,"end");
      svg(scene,"rect",{x:260,y:46,width:50,height:125,fill:"url(#th-strip)",rx:10,stroke:"#fff9"});
      for(let i=0;i<b.flux;i++) {
        const h=108+(i-(b.flux-1)/2)*22;
        const wave=Array.from({length:161},(_,j)=>[37+j*1.36,h+7*Math.sin(2*Math.PI*j*16/b.nm)]).map(p=>p.join(",")).join(" ");
        svg(scene,"polyline",{points:wave,stroke:tint,"stroke-width":2.7,fill:"none"});
        svg(scene,"path",{d:"M244 "+(h-5)+"l10 5-10 5Z",fill:tint});
        const x=b.emits?351+Math.sqrt(b.maximumEnergy)*104:285;
        if(b.emits)line(scene,313,h,x-8,h,"#58e6cf",1.6,"3 4");
        svg(scene,"circle",{cx:x,cy:h,r:8,fill:b.emits?"#7afbe1":"#304759",stroke:"#cef2ff","stroke-width":1.3});
        line(scene,x-3.5,h,x+3.5,h,b.emits?"#0a3e40":"#ebf5ff",2);
      }
      const origin=26,scale=100;
      const right=origin+b.energy*scale, barrier=origin+b.workFunction*scale;
      line(scene,25,189,565,189,"#335365");
      label(scene,26,218,"E  "+ev(b.energy),tint,20,"start");
      label(scene,564,218,"φ  "+ev(b.workFunction),"#ffda91",20,"end");
      line(scene,origin,243,564,243,"#314f65",14);
      line(scene,origin,243,Math.min(right,barrier),243,tint,14);
      if(b.emits)line(scene,barrier,243,right,243,"#7df5d0",14);
      else line(scene,right,243,barrier,243,"#ffd48c",3,"4 5");
      line(scene,barrier,224,barrier,259,"#ffe29c",4);
      for(let i=0;i<=5;i++)label(scene,origin+scale*i,284,String(i),"#bed4e5");
      label(scene,564,284,"eV","#bed4e5",16,"end");
      rate.textContent=b.yield+" e⁻";
      energy.textContent=b.emits?ev(b.maximumEnergy):"—";
      debt.previousElementSibling.textContent=b.emits?"臨界波長":"還差多少";
      debt.textContent=b.emits?nm(b.cutoff.toFixed(1)):ev(b.shortfall);
    }
    display(s);
    tell(below,"一條波代表一個光子。這個理想模型中，每個電子一次只吸收一個光子的能量。紫外光以紫色代示。");
    if(s.prediction===null) {
      const b=row(controls,"th-wrap");
      for(const guess of [true,false])btn(b,guess?"會看到電子":"仍然沒有",()=>run("predict",guess),"","guide-guess-"+guess);
    }else if(s.trial==="conclusion"){
      const choices=row(controls,"th-wrap");
      for(const m of ["sodium","zinc"]){
        const b=pill(choices,O.material[m]+"   "+ev(P.metals[m]),s.answer===m,()=>run("choose",m),"guide-"+m);
        b.disabled=s.solved&&m!=="sodium";
      }
      if(s.solved){
        reply("400 nm 的光子有 3.10 eV，足以克服鈉的逸出功。加亮主要增加電子數，縮短波長才會增加單顆光子的能量。","good");
        btn(controls,"試試未知金屬 →",()=>go("mystery"),"th-main","next-mystery");
      }else if(s.answer)reply("這個光子仍低於鋅的逸出功。比較 E 和 φ，換一塊板試試。","warn");
      else stat(controls,"單顆光子能量",ev(P.HC/400));
    }else {
      const rateMode=s.changingRate;
      const action=rateMode?"flux":"tune";
      dial(controls,rateMode?"flux":"guide-wavelength",rateMode?"光子率":"波長",rateMode?1:240,rateMode?5:700,
        rateMode?s.beam.flux:s.beam.nm,rateMode?v=>v+"×":nm,
        v=>display(P.step(s,action,v)),v=>run(action,v),rateMode?1:5);
      btn(controls,"記下這次觀察 →",()=>run("record"),"th-main","record").disabled=!s.canRecord;
      if(s.trial==="brightness"&&s.canRecord)reply((s.prediction?"結果跟預測不同。":"你的預測符合觀察。")+
        "光子多了，每一顆仍只有 1.91 eV。");
      if(s.trial==="flux")reply("把電子數和最大動能分開看，兩者改變的方式不同。");
    }
    if(s.captures.length){
      btn(controls,"回到上一步",()=>run("back"),"th-quiet","guide-back");
      const record=el("div",extra,"th-scan-list");
      for(const [i,b] of s.captures.entries()){
        const text=(i+1)+"  ·  "+O.material[b.metal]+" "+nm(b.nm)+" × "+b.flux+" → "+b.yield+" e⁻";
        if(s.solved)pill(record,text,s.selected===i,()=>run("revisit",i),"revisit-"+i);
        else el("span",record,"th-token",text);
      }
    }
  }


  const metals=["sodium","magnesium","zinc","copper"];
  const span=a=>a.low.toFixed(2)+" – "+a.high.toFixed(2)+" eV";
  function choices(c,parent,key,active,action) {
    const box=c.el("div",parent,"th-alloys");
    for(const m of metals)c.pill(box,c.O.material[m]+"  "+ev(c.P.metals[m]),m===active,()=>action(m),key+"-"+m);
  }
  function mystery(c){
    const {P,O,s,el,row,tell,stat,btn,dial,drawing,below,title,controls,reply,run,go,extra,pill}=c;
    title(s.isSolved?"這塊金屬是"+" "+O.material[s.revealed]:
      "不看金屬，能從光認出它嗎？",
      "盲測樣品"+"  ·  E = hc / λ",
      s.canIdentify?"把能量區間和四種金屬的逸出功比較。哪一種能解釋所有測量？":
      "每次只照一種光。讓「有電子的最長波長」和「沒有電子的最短波長」相差不超過 15 nm，找出逸出功的範圍。");
    const pane=drawing(),chartBox=chart(pane,590,307,"波長與光子能量呈反比，綠圈是有電子，橙叉是沒有電子。");
    const color=svg(svg(chartBox,"defs",{}),"linearGradient",{id:"th-spectrum",x1:0,x2:1,y1:0,y2:0});
    for(const [l,col] of [[240,"#574481"],[379,"#9270ce"],[400,"#9957f2"],[457,"#4f98ec"],[496,"#2cd1b6"],
      [538,"#6dda63"],[581,"#ffd66a"],[617,"#f49746"],[675,"#eb6c60"],[700,"#bf554e"]])
      svg(color,"stop",{offset:(l-240)/460,"stop-color":col});
    const wave=l=>40+510*(l-240)/460;
    const en=l=>40+510*(1/240-1/l)/(1/240-1/700);
    const fg="#6cffda", neg="#ffd784";
    label(chartBox,39,31,"λ  /  nm","#dbe9f5",19,"start");
    label(chartBox,551,31,"E  /  eV","#dbe9f5",19,"end");
    svg(chartBox,"rect",{x:40,y:89,width:510,height:20,rx:7,fill:"url(#th-spectrum)"});
    label(chartBox,wave(307),82,"紫外光","#e8d6ff",16);
    line(chartBox,wave(380),68,wave(380),113,"#b9d2ea",1.3,"3 3");
    for(const wl of [240,350,450,550,650,700]){
      const u=wave(wl);
      label(chartBox,u,138,wl,"#d6e4f4",16);
      line(chartBox,u,110,u,118,"#b2c8da",1.3);
    }
    const lo=s.longestYes??240,hi=s.shortestNo??700;
    svg(chartBox,"path",{d:"M"+wave(lo)+" 149 L"+wave(hi)+" 149 L"+en(hi)+" 221 L"+en(lo)+" 221Z",fill:"#699ebc",opacity:.23});
    for(const a of [lo,hi])line(chartBox,wave(a),149,en(a),221,"#80a7bc",1.5,"4 5");
    line(chartBox,40,221,550,221,"#4b6980",6);
    line(chartBox,en(lo),221,en(hi),221,"#eff3fc",5);
    for(const wl of [240,P.HC/4,P.HC/3,P.HC/2.5,700]){
      const u=en(wl);
      label(chartBox,u,253,(P.HC/wl).toFixed(2),"#d6e4f4",16);
      line(chartBox,u,225,u,232,"#b2c8da",1.3);
    }
    for(const r of s.readings){
      const u=wave(r.nm);
      if(r.emitted)svg(chartBox,"circle",{cx:u,cy:60,r:6,stroke:fg,"stroke-width":3,fill:"none"});
      else for(const d of [-1,1])line(chartBox,u-5,60-d*5,u+5,60+d*5,neg,3.3);
    }
    const cursor=svg(chartBox,"g",{});
    const stats=row(below,"th-stats");
    stat(stats,"有電子的最長波長",s.longestYes?nm(s.longestYes):"—");
    stat(stats,"無電子的最短波長",s.shortestNo?nm(s.shortestNo):"—");
    stat(stats,"相差",s.span?nm(s.span):"—");
    if(s.energyBounds)stat(below,"逸出功的可能範圍",span(s.energyBounds));
    const data=el("div",controls,"th-evidence");
    const reading=el("strong",data);
    const tip=tell(data,"");
    function update(a){
      const v=a.setting, u=wave(v), e=en(v);
      cursor.replaceChildren();
      line(cursor,u,77,u,111,"#fff",3);
      line(cursor,u,149,e,221,"#e8f7ff",2);
      svg(cursor,"circle",{cx:e,cy:221,r:6,stroke:"#fff","stroke-width":2,fill:"#17774f"});
      label(cursor,295,290,nm(v)+"    →    "+ev(P.HC/v),"#f1fbff",20);
      reading.textContent=nm(v)+"   ·   "+(a.current?yes(a.current.emitted):"未量測");
      tip.textContent=a.current?(a.current.matches===false?"結果和預測不同，下一次會換哪個方向？":
        a.current.matches===true?"這次預測與讀數相符。":
        "這個波長已經量過。"):
        a.plan&&!a.plan.canUse?"這個位置不會縮小已知區間。":
        "白線連著同一個光子的波長和能量。";
    }
    update(s);
    if(!s.canIdentify){
      dial(controls,"mystery-nm","波長",240,700,s.setting,nm,v=>update(P.step(s,"tune",v)),v=>run("tune",v),5);
      if(s.canMeasure){
        tell(controls,"預測這次結果（可略過）","th-label");
        const choose=row(controls,"th-wrap");
        for(const k of ["escape","stay"])pill(choose,yes(k==="escape"),s.prediction===k,()=>run("predict",k),"guess-"+k);
      }
      btn(controls,"照射一次",()=>run("measure"),"th-main","mystery-test").disabled=!s.canMeasure;
      if(s.readings.length&&s.nextSetting!==s.setting)btn(controls,"需要下一個波長的提示",()=>run("suggest"),"th-quiet","suggest");
      if(s.plan&&s.plan.bestLambda!==s.plan.bestEnergy&&s.hintUsed)
        reply("波長的中點與能量的中點不同。比較這兩個位置，可以發現光子能量與波長的倒數成正比。"+
          "   "+nm(s.plan.bestLambda)+" / "+nm(s.plan.bestEnergy));
    }else if(!s.isSolved){
      choices(c,controls,"identify",s.guess,m=>run("identify",m));
      if(s.conflict)reply(nm(s.conflict.nm)+" · "+yes(s.conflict.emitted)+"   /   "+O.material[s.guess]+
        "的預期結果為"+" "+yes(!s.conflict.emitted)+"。","warn");
    }else{
      reply(O.material[s.revealed]+"    ·    φ = "+ev(P.metals[s.revealed])+
        "    ·    "+s.readings.length+" 次量測","good");
      btn(controls,"一次鑑定兩塊板 →",()=>go("twins"),"th-main","next-twins");
      btn(controls,"換一個樣品",()=>run("another"),"","another");
    }
    if(s.readings.length){
      const log=el("div",extra,"th-scan-list");
      for(const a of s.snapshots){
        const r=a.reading;
        const b=btn(log,"#"+a.index+"   "+nm(r.nm)+"   "+(r.emitted?"○":"×")+
          (a.moved?"  ↘":""),()=>run("tune",r.nm),"","shot-"+r.nm);
        b.setAttribute("aria-pressed",String(s.setting===r.nm));
        b.setAttribute("aria-label",nm(r.nm)+" · "+yes(r.emitted));
      }
      tell(below,"○ "+yes(true)+"  ·  × "+yes(false)+"   ·   ↘ "+"縮小了範圍");
    }
  }


  function twins(c) {
    const {P,O,s,ui,el,row,tell,stat,btn,dial,show,below,title,controls,reply,run,paint,extra,pill,report}=c;
    title(s.solved?"哪些量測真的不可少？":
      "兩塊不同的金屬，最少幾次能分辨？",
      "同一波長，同時照射"+"   ·   0.00 V",
      s.solved?"試著拿掉一筆量測。用最少的證據，讓其他組合都無法解釋你看到的結果。":
      s.unique?"只剩一種可能。根據每次照射的波長和電表讀數，判斷 A、B 是哪一種金屬。":
      "四種金屬任選兩種，A、B 的次序也算。先看各種結果還會剩幾組，再挑一次能分出差別的照射。");
    const stats=row(below,"th-stats");
    const status=stat(stats,"未排除的組合",s.possible.length+" / 12");
    const energy=stat(stats,"單顆光子能量",ev(P.HC/s.nm)), actual=stat(stats,"有訊號的管","");
    const compare=el("div",below);
    const forecast=el("div",compare,"th-future");
    const caption=tell(compare,"");
    function render(a) {
      const nmValue=a.nm,f=a.current;
      const signal=mask=>f?!!(f.outcome&mask):null;
      actual.textContent=f?outcome[f.outcome]:"未量測";
      energy.textContent=ev(P.HC/nmValue);
      show({nm:nmValue,rate:1,light:!!f,volts:0,
        label:nm(nmValue)+" · "+actual.textContent,
        tubes:["A","B"].map((name,i)=>({name,metal:a.revealed?.[i?"b":"a"]||null,
          signal:signal(i?1:2),electron:signal(i?1:2)&&a.solved?{x:1,dir:0}:null}))});
      forecast.replaceChildren();
      if(s.unique){compare.hidden=true;return;}
      for(const [i,count] of a.forecast.entries()){
        const slot=el("span",forecast,count?"likely":"",outcome[i]);
        el("b",slot,"",count);
      }
      caption.textContent=a.current?"這次照射後的組合數"+"  "+a.current.before+" → "+a.current.after:
        a.useful?"四種結果分別會留下幾組？最多還會剩"+" "+a.bestWorstCase+" "+
          "組。":"所有候選的反應都相同，這次照射無法排除任何一組。";
    }
    render(s);
    if(!s.unique){
      dial(controls,"twins-nm","波長",240,700,s.nm,nm,v=>render(P.step(s,"tune",v)),v=>run("tune",v),5);
      btn(controls,"同時照射兩管",()=>run("fire"),"th-main","fire").disabled=!s.ready;
      tell(controls,"金屬的逸出功","th-label");
      const reference=el("div",controls,"th-alloys");
      for(const m of metals)el("span",reference,"th-token",O.material[m]+"  "+ev(P.metals[m]));
      if(s.shots.length)reply("能量足夠的光子才會釋出電子。在 0 V，只要電子帶有正動能就能抵達。");
    }else if(!s.solved){
      for(const k of ["A","B"]){
        tell(controls,k+"  ·  "+(k==="A"?"上管":"下管"),"th-label");
        choices(c,controls,k,s[k.toLowerCase()],m=>run("choose",k,m));
      }
      btn(controls,"用量測驗證配對",()=>run("identify"),"th-main","pair-test").disabled=!s.a||!s.b;
      if(s.wrong)reply(s.wrong.reason==="same"?"兩塊板取自不同金屬。":
        nm(s.wrong.shot.nm)+"   ·   "+"你的配對預期"+" "+outcome[s.wrong.expected]+
        "   /   "+"實測"+" "+outcome[s.wrong.shot.outcome],"warn");
    }else{
      const kept=ui.kept??s.shots.map(t=>t.nm);
      const map=P.flashMap(s,kept);
      status.textContent=map.remaining.length+" / 12";
      stat(controls,"已鑑定","A  "+O.material[s.revealed.a]+"   /   B  "+O.material[s.revealed.b]);
      const samples=el("div",controls,"th-alloys");
      for(const shot of s.shots){
        const on=kept.includes(shot.nm);
        pill(samples,nm(shot.nm)+" · "+outcome[shot.outcome],on,()=>{
          ui.kept=on?kept.filter(v=>v!==shot.nm):[...kept,shot.nm];
          paint();
        },"keep-"+shot.nm);
      }
      if(map.irreducible)reply("任何一筆拿掉，都會有別的組合成立。你已找到一組不可再刪的證據。","good");
      else if(map.remaining.length===1)reply("這幾筆可以唯一識別 A 和 B，還能再刪減。");
      else {
        const other=map.remaining.find(v=>v.a!==s.a||v.b!==s.b);
        reply("仍然可能是"+"  A · "+O.material[other.a]+"   B · "+O.material[other.b],"warn");
      }
      btn(controls,"查看這組證據",report,"th-main","pair-report");
      btn(controls,"再抽兩塊板",()=>{delete ui.kept;run("next");},"","next-twins");
    }
    if(s.shots.length) {
      const box=el("div",extra,"th-scan-list");
      for(const a of s.shots){
        const b=btn(box,nm(a.nm)+"   ·   "+outcome[a.outcome]+"    "+a.before+" → "+a.after,
          ()=>run("tune",a.nm),"","twins-"+a.nm);
        b.setAttribute("aria-pressed",String(a.nm===s.nm));
      }
    }
  }


  function evidence(bag,{el},paper,line) {
    const P=window.ThresholdPhysics, O=window.ThresholdOptics;
    const heading=t=>el("h3",paper,"",t);
    const r=bag.receiver;
    if(r?.scans.length){
      heading("八個脈衝");
      line("脈衝順序","1 → 8    ·    460 nm / "+nm(r.wavelength));
      for(const scan of r.scans.slice().sort((a,b)=>a.ticks-b.ticks))
        line(P.volts(scan.ticks),scan.counts.join("   ")+"    ·   "+flags[scan.signal]);
      if(r.blueProven)line("藍光對照",compareBlue(r,bag.dark.prediction));
      if(r.estimate!==null)line("紫光預測",P.volts(r.estimate));
      if(r.stress)line("電源波動測試",P.volts(r.stress.lower.ticks)+" / "+P.volts(r.stress.upper.ticks)+
        "   ·   "+flags[r.stress.lower.signal]+"  /  "+flags[r.stress.upper.signal]);
    }
    const m=bag.message?.note;
    if(m){
      heading("用光傳畫");
      el("pre",paper,"th-bitmap",m.pixels.join("\n"));
      line("◆ "+nm(m.wavelength),"  ·   460 nm ×"+(m.frames[0].bright?5:1));
      for(const b of m.frames)line(P.volts(b.row.ticks),b.lit+" / 64   ·   "+b.electrons+" e⁻");
    }
    const f=bag.fit;
    if(f?.log.length) {
      heading("第三種顏色");
      for(const a of [f.blue,f.violet,f.green].filter(Boolean))
        line(nm(a.nm),P.volts(a.hit)+" < Vₛ ≤ "+P.volts(a.miss));
      line("500 nm",f.log.map(a=>P.volts(a.tick)+" "+(a.hit?"✓":"×")).join("   /   "));
      for(const l of f.lines)if(l.contradiction)
        line("與實測矛盾","  "+l.id+"  ·  "+P.volts(l.contradiction.tick));
      line("只用兩色估計 h",rangeH(f.before));
      line("加入綠光後",rangeH(f.after));
    }
    const g=bag.guided;
    if(g&&g.prediction!==null){
      heading("光子與金屬");
      line("紅光預測","650 nm ×5   ·   "+yes(g.prediction));
      for(const b of g.captures)line(O.material[b.metal],nm(b.nm)+"   × "+b.flux+
        "   ·   "+b.yield+" e⁻"+(b.emits?"   ·   Kₘₐₓ = "+ev(b.maximumEnergy):""));
      if(g.answer)line("400 nm",O.material[g.answer]+"   ·   "+yes(P.beam(400,5,g.answer).emits));
    }
    const a=bag.mystery;
    if(a?.readings.length){
      heading("未知金屬");
      for(const item of a.readings)line(nm(item.nm),item.prediction===null?yes(item.emitted):
        (item.matches?"✓  ":"×  ")+yes(item.prediction==="escape")+"   →   "+yes(item.emitted));
      if(a.energyBounds)line("逸出功的可能範圍",span(a.energyBounds));
      if(a.isSolved)line("已鑑定",O.material[a.revealed]+"  ·  "+ev(P.metals[a.revealed]));
    }
    const t=bag.twins;
    if(t?.shots.length) {
      heading("雙板鑑定");
      for(const shot of t.shots)line(nm(shot.nm),outcome[shot.outcome]+"   ·   "+shot.before+" → "+shot.after);
      if(t.solved){
        line("已鑑定","A  "+O.material[t.a]+"   /   B  "+O.material[t.b]);
        line("一組不可再刪的證據",t.proof.map(row=>nm(row.nm)).join(", "));
      }
    }
  }


  window.ThresholdExtensions=Object.freeze({lesson,evidence,render(c){ ({receiver,message,fit,mystery,twins,guided})[c.mode](c); }});
})();
