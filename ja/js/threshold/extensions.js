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

  const flags={noise:"青色光の混入",clear:"紫だけ",dark:"すべて遮断"};
  const nm=v=>v+" nm";
  const yes=b=>b?"放出あり":"放出なし";
  const outcome=["どちらもなし","B","A","A + B"];
  function receiver(c) {
    const {P,s,el,btn,row,tell,stat,dial,drawing,below,title,controls,extra,reply,run,go}=c;
    const done=s.finished, balance=s.step==="balance", forecasting=s.forecasting;
    const question={separate:"八つのパルスのうち、紫の二つは？",
      ceiling:"さらに電圧を上げると、紫の信号はどこで消える？",
      balance:"電圧が揺れても、信号は残る？",
      finished:"受信機の校正完了"};
    const instructions={separate:"青が六回、紫が二回。電圧を変えて測定し、青色光が混じる目盛りと紫だけになる隣の目盛りを探そう。",
      ceiling:"紫だけの目盛りと、すべて遮断される隣の目盛りを探そう。",
      balance:"電源が変動しても、最低・最高の両方で紫の二つの信号だけを通そう。",
      finished:"電圧が変動しても紫の二つの信号を保てます。絵を送るか、二本の直線を検証しよう。"};
    title(question[s.step],"パルス受信機"+"  ·  460 nm / "+nm(s.wavelength),instructions[s.step]);
    const pane=drawing();
    const display=el("div",pane,"th-scope");
    const legend=row(display,"th-split");
    el("span",legend,"","入射光子数");el("span",legend,"","一つ選んで記録を見る");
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
    el("span",legend2,"","到達した電子数");
    const mark=a=>read(a)?P.volts(read(a).ticks)+" · "+flags[read(a).signal]:"未測定";
    const hint=el("b",legend2,"",mark(s));
    if(s.stress){
      const both=row(below,"th-wrap");
      for(const upper of [false,true]){
        const a=upper?s.stress.upper:s.stress.lower;
        c.pill(both,(upper?"上限":"下限")+" "+P.volts(a.ticks),!!c.ui.upper===upper,
          ()=>{c.ui.upper=upper;c.paint();},upper?"scan-upper":"scan-lower");
      }
    }
    if(s.selectedPulse!==null) {
      const cell=s.pulses[s.selectedPulse];
      const color={unknown:"まだ不明",blue:"青",violet:"紫"};
      tell(below,"#"+(cell.id+1)+" · "+color[cell.source]+" · "+
        (cell.detectedThrough==null?"—":P.volts(cell.detectedThrough))+" ✓  /  "+
        (cell.silentFrom==null?"—":P.volts(cell.silentFrom))+" ×");
    }
    const stats=row(below,"th-stats");
    const interval=(a,b)=>(a==null?"—":P.volts(a))+" / "+(b==null?"—":P.volts(b));
    stat(stats,"青の境界",interval(s.lastNoise,s.firstClear));
    stat(stats,"紫の境界",interval(s.lastClear,s.firstDark));
    if(!done) {
      if(forecasting){
        const lower=s.draftLower??Math.min(79,s.lastNoise+1);
        const forecast=el("div",controls,"th-stat");
        el("span",forecast,"","光子のエネルギー差");
        el("strong",forecast,"",s.extraEnergy.toFixed(3)+" eV");
        let guess=lower;
        dial(controls,"forecast","紫の信号が残る最高電圧を予想",s.lastNoise,79,lower,P.volts,
          v=>{guess=v;},v=>run("draft",v-s.lastNoise));
        btn(controls,"予想を記録して測る",()=>{
          if(P.trial(s,guess)==null){reply("この予想は測定値と矛盾します。紫の範囲を見直そう。","warn");return;}
          run("predictViolet",guess);
        },"th-main","estimate");
        btn(controls,"測定に進む",()=>run("showForecast",false),"","skip-forecast");
      }else{
        const delta=s.drift||0;
        let bounds;
        dial(controls,"receiver-voltage",balance?"電源の中心値":"逆電圧",delta,80-delta,s.ticks,P.volts,v=>{
          const a=P.step(s,"move",v);paintScan(a);hint.textContent=mark(a);
          if(bounds)bounds.textContent=interval(v-delta,v+delta);
        },v=>run("move",v));
        if(balance) {
          bounds=stat(controls,"±"+P.volts(delta),interval(s.supply.low,s.supply.high));
          btn(controls,"両端を測定",()=>run("test"),"th-main","stress").disabled=!s.canTest;
          if(s.stress)reply(flags[s.stress.lower.signal]+" ／ "+flags[s.stress.upper.signal]+" · "+
            "両端が使える範囲に入るまで中心を動かそう。","warn");
        }else{
          btn(controls,"八つのパルスを測定",()=>run("scan"),"th-main","scan").disabled=!s.canScan;
          if(s.nextSetting!=null&&s.scans.length>2)btn(controls,"未測定区間の中央を試す",()=>run("move",s.nextSetting),"","suggest");
          if(s.canForecast)btn(controls,"予想する",()=>run("showForecast",true),"","forecast-mode");
        }
      }
    } else {
      stat(controls,"検証済みの電圧範囲",interval(s.stress.lower.ticks,s.stress.upper.ticks));
      btn(controls,"光で絵を送る →",()=>go("message"),"th-main","next-message");
      btn(controls,"三色目の光で検証 →",()=>go("fit"),"","next-fit");
    }
    if(s.blueProven) {
      const group=el("div",below,"th-evidence");
      el("b",group,"","460 nm   ·   光子数率が変わると阻止電圧は？");
      tell(group,compareBlue(s,c.bag.dark.prediction));
      tell(group,"明るさで電子数は変わります。両方とも同じ目盛りでゼロになりました。");
    }
    if(s.forecastDifference!=null)tell(controls,"測定値と予想の目盛り差"+" · "+s.forecastDifference);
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
    const note=prediction===true?"もっと高い電圧が必要と予想しました。明るさの異なる光の最後の目盛りを比べよう。":
      prediction===false?"二組の測定値はあなたの予想と一致します。":"";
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
    title("青い背景の中から絵を取り出すには？",
      "8 × 8   ·   "+nm(s.wavelength)+" / 460 nm",
      "一つのマスが一つの光パルス。紫の絵を描き、測定済みの四つの電圧から、受信側で元の絵が見えるものを選ぼう。");
    const pane=drawing(),scope=el("div",pane,"th-scope");
    const panels=el("div",scope,"th-panels");
    const sender=el("div",panels),receiver=el("div",panels);
    const input="紫の光を描く", output="受信した信号";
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
        left[i].setAttribute("aria-label",k.address+" · "+(k.violet?"紫":"青"));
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
    const size=btn(below,c.ui.large?"並べて比較":"マスを拡大",()=>{
      c.ui.large=!c.ui.large;paint();
      c.root.querySelector(".th-pen")?.scrollIntoView({block:"center"});
    },"th-zoom-toggle","zoom-ink");
    size.setAttribute("aria-pressed",String(!!c.ui.large));
    const tools=row(below,"th-wrap");
    for(const [key,name] of [["heart","ハート"],["wave","波形"],["empty","絵を消す"]]){
      btn(tools,name,()=>run("replace",key),"","draw-"+key);
    }
    btn(tools,"一筆戻す",()=>run("restore"),"","undo").disabled=!s.undoCount;
    tell(controls,"逆電圧","th-label");
    const settings=row(controls,"th-wrap");
    for(const [i,k] of ["blue","low","high","dark"].entries()){
      pill(settings,P.volts(s.calibration[i].ticks),s.stop===k,()=>run("stop",k),"filter-"+k);
    }
    const lights=row(controls,"th-wrap");
    for(const k of [false,true])pill(lights,"青い背景"+" ×"+(k?5:1),s.bright===k,()=>run("bright",k),k?"bright":"faint");
    const actions=row(controls,"th-wrap");
    const sweep=s.sweep;
    const reduced=motion.matches;
    if(!reduced||sweep.running)btn(actions,sweep.running?"一時停止":"順に再生",()=>run("sweep",false),"","sweep");
    btn(actions,"一行進む",()=>run("sweep",true),"","one-row");
    if(sweep.cursor!==null)btn(actions,"全体を見る",()=>run("showAll"),"","show-all");
    const result=stat(below,"読み取った電子の総数",sweep.electrons+" e⁻");
    btn(controls,s.saved?"保存済み":"絵と四つの測定値を残す",
      ()=>run("pinMessage"),"th-main","pin-message").disabled=!s.canPin;
    if(s.note)btn(controls,"三色目の光で検証 →",()=>go("fit"),"","next-fit");
    const info={
      empty:"今は青い光だけ。紫を描いてメッセージを送ろう。",
      full:"信号の分離を確かめるために、青の背景も残そう。",
      survives:"受信側に元の絵が残りました。背景を五倍に明るくして比べよう。",
      washed:"背景も光っています。青色光による電子を止める電圧を探そう。",
      lost:"どのマスも光りません。紫の光で出た電子も止められました。"
    };
    if(sweep.complete)reply(s.frame.contrast==="survives"&&s.bright?
      "青色光が強くなっても絵は鮮明です。電圧で運動エネルギーの大きな電子を選べます。":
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
    title("測定に合う二本の直線。どう見分ける？",
      "阻止電圧と振動数",
      s.finished?"緑の測定で二本とも除外されました。三つの測定範囲を通る傾きを調べよう。":
      "青と紫の測定範囲は A も B も通ります。500 nm の緑で予想が分かれる電圧を選んで測ろう。");
    const yes=b=>b?"到達あり":"到達なし";
    const panel=drawing();
    const plot=chart(panel,610,310,"横軸は振動数、縦軸は阻止電圧。破線 B と実線 A は二色の測定に一致。");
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
      verdict.textContent="500 nm  ·  "+P.volts(a.tick)+"  ·  "+(a.current?yes(a.current.hit):"未測定");
      reason.textContent=a.finished?"測定で範囲は狭まります。C、D はまだ可能な二例です。":
        a.current?"一目盛りずらし、電子が届く境目を探そう。":
        a.lines[0].predictsHit!==a.lines[1].predictsHit?
        "A と B の予想が違います。この測定で少なくとも一本を除外できます。":
        "二本の予想は同じです。二つの印の間に目盛りを動かしてみよう。";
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
      dial(controls,"fit-voltage","緑の試験電圧",12,24,s.tick,P.volts,
        n=>rerender(P.step(s,"move",n)),n=>run("move",n));
      btn(controls,"緑色光で測定",()=>run("test"),"th-main","fit-test").disabled=!s.canTest;
    }else{
      tell(controls,s.examples.map(l=>l.id+" · "+l.slope.toFixed(3)+" × 10⁻¹⁵ eV·s").join("\n"),"th-slope");
      btn(controls,"今回の証拠をまとめる",report,"th-main","fit-report");
      btn(controls,"金属を特定する →",()=>go("mystery"),"","next-mystery");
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
      if(s.finished)reply("緑の阻止電圧"+"  "+P.volts(s.hit)+" < Vₛ ≤ "+P.volts(s.miss),"good");
    }
    const math=el("div",extra,"th-scan-list th-calc");
    stat(math,"二色からの h の推定",rangeH(s.before));
    if(s.log.length)stat(math,"緑を加えた推定",rangeH(s.after));
    tell(math,"同じ金属では仕事関数は一定で eVₛ = hf − φ。二回の測定の差をとると仕事関数が消えます。電圧の分解能は 0.01 V です。");
  }


  const ev=v=>v.toFixed(2)+" eV";
  function guided(c) {
    const {P,O,s,el,row,tell,stat,btn,dial,drawing,below,title,controls,reply,run,go,extra,pill}=c;
    const spec={
      brightness:["赤い光を強くするとナトリウムから電子が飛び出す？",
        s.prediction===null?"まず予想。ナトリウム板に毎秒当たる赤い光の光子を五倍にすると、電子は出る？":
        "赤い光の波長を固定し、毎秒の光子数を五倍に。一つの光子が渡せるエネルギーを比べよう。"],
      color:["どの色にすれば電子が出る？",
        "毎秒五つの光子のまま波長を変えよう。光子一つで電子を出せる色は？"],
      flux:["青色光を強くすると電子は速くなる？",
        "460 nm に固定し光子数を一倍から五倍に。電子数と最大運動エネルギーのどちらが変わる？"],
      material:["同じ青色光でも亜鉛なら？",
        "前の測定と比べよう。亜鉛は仕事関数が大きい。波長を変えて亜鉛から電子が出る光を探そう。"],
      conclusion:["400 nm の光で使えるのはどの板？",
        "光電管で信号を得たい。先ほどの測定から電子を放出する金属を選ぼう。"]
    };
    const n=s.captures.length+1;
    title(spec[s.trial][0],n+" / 5   ·   E = hc / λ",spec[s.trial][1]);
    const pane=drawing();
    const scene=chart(pane,590,310,"一つの光子が一つの電子にエネルギーを渡す模型。下で光子エネルギーと仕事関数を比較。");
    const stats=row(below,"th-stats");
    const rate=stat(stats,"毎秒の放出電子数","");
    const energy=stat(stats,"最大運動エネルギー","");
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
      label(scene,563,32,b.emits?"放出":"放出なし",b.emits?"#7eedd6":"#ffd698",19,"end");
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
      debt.previousElementSibling.textContent=b.emits?"限界波長":"不足分";
      debt.textContent=b.emits?nm(b.cutoff.toFixed(1)):ev(b.shortfall);
    }
    display(s);
    tell(below,"波一本は光子一つ。この理想模型では一つの電子が一度に吸収する光子は一つ。紫外線は紫で表示します。");
    if(s.prediction===null) {
      const b=row(controls,"th-wrap");
      for(const guess of [true,false])btn(b,guess?"電子が出る":"出ないまま",()=>run("predict",guess),"","guide-guess-"+guess);
    }else if(s.trial==="conclusion"){
      const choices=row(controls,"th-wrap");
      for(const m of ["sodium","zinc"]){
        const b=pill(choices,O.material[m]+"   "+ev(P.metals[m]),s.answer===m,()=>run("choose",m),"guide-"+m);
        b.disabled=s.solved&&m!=="sodium";
      }
      if(s.solved){
        reply("400 nm の光子は 3.10 eV で、ナトリウムの仕事関数を超えます。明るさで電子数が、短波長で光子一つのエネルギーが増えます。","good");
        btn(controls,"未知の金属に挑む →",()=>go("mystery"),"th-main","next-mystery");
      }else if(s.answer)reply("この光子では亜鉛の仕事関数に届きません。E と φ を比べ、別の板を試そう。","warn");
      else stat(controls,"光子一つのエネルギー",ev(P.HC/400));
    }else {
      const rateMode=s.changingRate;
      const action=rateMode?"flux":"tune";
      dial(controls,rateMode?"flux":"guide-wavelength",rateMode?"光子数率":"波長",rateMode?1:240,rateMode?5:700,
        rateMode?s.beam.flux:s.beam.nm,rateMode?v=>v+"×":nm,
        v=>display(P.step(s,action,v)),v=>run(action,v),rateMode?1:5);
      btn(controls,"観察を記録する →",()=>run("record"),"th-main","record").disabled=!s.canRecord;
      if(s.trial==="brightness"&&s.canRecord)reply((s.prediction?"予想と異なりました。":"予想通りでした。")+
        "光子は増えても一つずつは 1.91 eV のままです。");
      if(s.trial==="flux")reply("電子数と最大運動エネルギーの変化を分けて見よう。");
    }
    if(s.captures.length){
      btn(controls,"一つ戻る",()=>run("back"),"th-quiet","guide-back");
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
    title(s.isSolved?"この金属は"+" "+O.material[s.revealed]:
      "金属を見なくても光で見分けられる？",
      "未知の試料"+"  ·  E = hc / λ",
      s.canIdentify?"エネルギーの範囲を四種類の仕事関数と比べよう。すべての観測を説明できるのは？":
      "一度に一つの波長を試します。電子が出た最長波長と出なかった最短波長の差を 15 nm 以内にして、仕事関数を絞ろう。");
    const pane=drawing(),chartBox=chart(pane,590,307,"波長と光子エネルギーは反比例。緑の丸は電子あり、橙のバツはなし。");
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
    stat(stats,"放出した最長波長",s.longestYes?nm(s.longestYes):"—");
    stat(stats,"放出しない最短波長",s.shortestNo?nm(s.shortestNo):"—");
    stat(stats,"差",s.span?nm(s.span):"—");
    if(s.energyBounds)stat(below,"仕事関数の範囲",span(s.energyBounds));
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
      reading.textContent=nm(v)+"   ·   "+(a.current?yes(a.current.emitted):"未測定");
      tip.textContent=a.current?(a.current.matches===false?"予想と違いました。次はどちらに動かす？":
        a.current.matches===true?"今回の予想は観測と一致しました。":
        "この波長は測定済みです。"):
        a.plan&&!a.plan.canUse?"この位置では範囲を狭められません。":
        "白線は同じ光子の波長とエネルギーを結びます。";
    }
    update(s);
    if(!s.canIdentify){
      dial(controls,"mystery-nm","波長",240,700,s.setting,nm,v=>update(P.step(s,"tune",v)),v=>run("tune",v),5);
      if(s.canMeasure){
        tell(controls,"今回の予想（任意）","th-label");
        const choose=row(controls,"th-wrap");
        for(const k of ["escape","stay"])pill(choose,yes(k==="escape"),s.prediction===k,()=>run("predict",k),"guess-"+k);
      }
      btn(controls,"一回照射",()=>run("measure"),"th-main","mystery-test").disabled=!s.canMeasure;
      if(s.readings.length&&s.nextSetting!==s.setting)btn(controls,"次の波長のヒント",()=>run("suggest"),"th-quiet","suggest");
      if(s.plan&&s.plan.bestLambda!==s.plan.bestEnergy&&s.hintUsed)
        reply("波長の中点とエネルギーの中点は違います。二つの位置を比べ、エネルギーが波長の逆数に比例することを確かめよう。"+
          "   "+nm(s.plan.bestLambda)+" / "+nm(s.plan.bestEnergy));
    }else if(!s.isSolved){
      choices(c,controls,"identify",s.guess,m=>run("identify",m));
      if(s.conflict)reply(nm(s.conflict.nm)+" · "+yes(s.conflict.emitted)+"   /   "+O.material[s.guess]+
        "の予想は"+" "+yes(!s.conflict.emitted)+"。","warn");
    }else{
      reply(O.material[s.revealed]+"    ·    φ = "+ev(P.metals[s.revealed])+
        "    ·    "+s.readings.length+" 回測定","good");
      btn(controls,"二枚を一度に特定 →",()=>go("twins"),"th-main","next-twins");
      btn(controls,"試料を交換",()=>run("another"),"","another");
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
      tell(below,"○ "+yes(true)+"  ·  × "+yes(false)+"   ·   ↘ "+"範囲が狭まった");
    }
  }


  function twins(c) {
    const {P,O,s,ui,el,row,tell,stat,btn,dial,show,below,title,controls,reply,run,paint,extra,pill,report}=c;
    title(s.solved?"本当に必要な測定はどれ？":
      "違う金属二枚。何回の測定でわかる？",
      "同じ波長で同時に照射"+"   ·   0.00 V",
      s.solved?"測定を一つ外してみよう。ほかの組合せでは説明できない最小限の証拠を探そう。":
      s.unique?"可能性は一通りだけ。各波長と電流計の記録から A と B の金属を推理しよう。":
      "四種類から二枚を選び、A と B の順番も区別します。各結果で残る組数を比べ、違いが出る波長を選ぼう。");
    const stats=row(below,"th-stats");
    const status=stat(stats,"残る組合せ",s.possible.length+" / 12");
    const energy=stat(stats,"光子一つのエネルギー",ev(P.HC/s.nm)), actual=stat(stats,"信号が出た管","");
    const compare=el("div",below);
    const forecast=el("div",compare,"th-future");
    const caption=tell(compare,"");
    function render(a) {
      const nmValue=a.nm,f=a.current;
      const signal=mask=>f?!!(f.outcome&mask):null;
      actual.textContent=f?outcome[f.outcome]:"未測定";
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
      caption.textContent=a.current?"照射後の組合せ数"+"  "+a.current.before+" → "+a.current.after:
        a.useful?"四つの結果で何組残る？ 残るのは最大"+" "+a.bestWorstCase+" "+
          "組です。":"全候補で反応が同じため、この照射では絞り込めません。";
    }
    render(s);
    if(!s.unique){
      dial(controls,"twins-nm","波長",240,700,s.nm,nm,v=>render(P.step(s,"tune",v)),v=>run("tune",v),5);
      btn(controls,"二本に同時照射",()=>run("fire"),"th-main","fire").disabled=!s.ready;
      tell(controls,"金属の仕事関数","th-label");
      const reference=el("div",controls,"th-alloys");
      for(const m of metals)el("span",reference,"th-token",O.material[m]+"  "+ev(P.metals[m]));
      if(s.shots.length)reply("十分なエネルギーの光子で電子が出ます。0 V なら正の運動エネルギーで到達できます。");
    }else if(!s.solved){
      for(const k of ["A","B"]){
        tell(controls,k+"  ·  "+(k==="A"?"上の管":"下の管"),"th-label");
        choices(c,controls,k,s[k.toLowerCase()],m=>run("choose",k,m));
      }
      btn(controls,"測定で組合せを検証",()=>run("identify"),"th-main","pair-test").disabled=!s.a||!s.b;
      if(s.wrong)reply(s.wrong.reason==="same"?"二枚は異なる金属です。":
        nm(s.wrong.shot.nm)+"   ·   "+"選んだ組合せの予想"+" "+outcome[s.wrong.expected]+
        "   /   "+"実測"+" "+outcome[s.wrong.shot.outcome],"warn");
    }else{
      const kept=ui.kept??s.shots.map(t=>t.nm);
      const map=P.flashMap(s,kept);
      status.textContent=map.remaining.length+" / 12";
      stat(controls,"特定済み","A  "+O.material[s.revealed.a]+"   /   B  "+O.material[s.revealed.b]);
      const samples=el("div",controls,"th-alloys");
      for(const shot of s.shots){
        const on=kept.includes(shot.nm);
        pill(samples,nm(shot.nm)+" · "+outcome[shot.outcome],on,()=>{
          ui.kept=on?kept.filter(v=>v!==shot.nm):[...kept,shot.nm];
          paint();
        },"keep-"+shot.nm);
      }
      if(map.irreducible)reply("これ以上一つでも外すと、別の組合せが成立します。必要十分な証拠が残りました。","good");
      else if(map.remaining.length===1)reply("この証拠で A と B は一意に決まります。さらに減らせます。");
      else {
        const other=map.remaining.find(v=>v.a!==s.a||v.b!==s.b);
        reply("これもまだ可能です"+"  A · "+O.material[other.a]+"   B · "+O.material[other.b],"warn");
      }
      btn(controls,"証拠を確認する",report,"th-main","pair-report");
      btn(controls,"二枚を引き直す",()=>{delete ui.kept;run("next");},"","next-twins");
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
      heading("八つのパルス");
      line("パルス順","1 → 8    ·    460 nm / "+nm(r.wavelength));
      for(const scan of r.scans.slice().sort((a,b)=>a.ticks-b.ticks))
        line(P.volts(scan.ticks),scan.counts.join("   ")+"    ·   "+flags[scan.signal]);
      if(r.blueProven)line("青色光の比較",compareBlue(r,bag.dark.prediction));
      if(r.estimate!==null)line("紫の予想",P.volts(r.estimate));
      if(r.stress)line("電源変動試験",P.volts(r.stress.lower.ticks)+" / "+P.volts(r.stress.upper.ticks)+
        "   ·   "+flags[r.stress.lower.signal]+"  /  "+flags[r.stress.upper.signal]);
    }
    const m=bag.message?.note;
    if(m){
      heading("光で絵を送る");
      el("pre",paper,"th-bitmap",m.pixels.join("\n"));
      line("◆ "+nm(m.wavelength),"  ·   460 nm ×"+(m.frames[0].bright?5:1));
      for(const b of m.frames)line(P.volts(b.row.ticks),b.lit+" / 64   ·   "+b.electrons+" e⁻");
    }
    const f=bag.fit;
    if(f?.log.length) {
      heading("三色目の光");
      for(const a of [f.blue,f.violet,f.green].filter(Boolean))
        line(nm(a.nm),P.volts(a.hit)+" < Vₛ ≤ "+P.volts(a.miss));
      line("500 nm",f.log.map(a=>P.volts(a.tick)+" "+(a.hit?"✓":"×")).join("   /   "));
      for(const l of f.lines)if(l.contradiction)
        line("測定との矛盾","  "+l.id+"  ·  "+P.volts(l.contradiction.tick));
      line("二色からの h の推定",rangeH(f.before));
      line("緑を加えた推定",rangeH(f.after));
    }
    const g=bag.guided;
    if(g&&g.prediction!==null){
      heading("光子と金属");
      line("赤色光の予想","650 nm ×5   ·   "+yes(g.prediction));
      for(const b of g.captures)line(O.material[b.metal],nm(b.nm)+"   × "+b.flux+
        "   ·   "+b.yield+" e⁻"+(b.emits?"   ·   Kₘₐₓ = "+ev(b.maximumEnergy):""));
      if(g.answer)line("400 nm",O.material[g.answer]+"   ·   "+yes(P.beam(400,5,g.answer).emits));
    }
    const a=bag.mystery;
    if(a?.readings.length){
      heading("未知の金属");
      for(const item of a.readings)line(nm(item.nm),item.prediction===null?yes(item.emitted):
        (item.matches?"✓  ":"×  ")+yes(item.prediction==="escape")+"   →   "+yes(item.emitted));
      if(a.energyBounds)line("仕事関数の範囲",span(a.energyBounds));
      if(a.isSolved)line("特定済み",O.material[a.revealed]+"  ·  "+ev(P.metals[a.revealed]));
    }
    const t=bag.twins;
    if(t?.shots.length) {
      heading("二枚の金属板");
      for(const shot of t.shots)line(nm(shot.nm),outcome[shot.outcome]+"   ·   "+shot.before+" → "+shot.after);
      if(t.solved){
        line("特定済み","A  "+O.material[t.a]+"   /   B  "+O.material[t.b]);
        line("最小限の証拠の一例",t.proof.map(row=>nm(row.nm)).join(", "));
      }
    }
  }


  window.ThresholdExtensions=Object.freeze({lesson,evidence,render(c){ ({receiver,message,fit,mystery,twins,guided})[c.mode](c); }});
})();
