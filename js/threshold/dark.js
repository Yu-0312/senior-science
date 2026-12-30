/* Dark meter. The current meters here are binary detectors. An empty reading
   is never treated as a negative observation, including during a drag. */
(function(){
  "use strict";
  const bulb={blue:"藍光",bright:"五倍藍光",ultraviolet:"紫外光"};
  const arrow={out:"往右 →",back:"← 往左",turn:"折返點",arrived:"抵達",plate:"回到原板",bound:"未逸出"};
  const signal=v=>v==null?"—":v?"有訊號":"0";
  const fraction=v=>(100*v).toFixed(1)+"%";
  function point(e,scope,min=0,max=1){
    const svg=scope.querySelector("svg");
    const matrix=svg?.getScreenCTM();
    if(matrix&&svg.viewBox.baseVal.width){
      const local=new DOMPoint(e.clientX,e.clientY).matrixTransform(matrix.inverse());
      const u=(local.x-svg.viewBox.baseVal.x)/svg.viewBox.baseVal.width;
      return Math.min(1,Math.max(0,(u-min)/(max-min)));
    }
    const r=scope.getBoundingClientRect();
    return Math.min(1,Math.max(0,((e.clientX-r.left)/r.width-min)/(max-min)));
  }
  function slide(scope,getValue,peek,done,cancel) {
    let held=null;
    scope.style.touchAction="pan-y";scope.style.cursor="ew-resize";
    scope.onpointerdown=e=>{
      if(held!==null||e.button!==0||e.isPrimary===false)return;
      held=e.pointerId;scope.setPointerCapture?.(held);peek(getValue(e));
    };
    scope.onpointermove=e=>{if(e.pointerId===held)peek(getValue(e));};
    scope.onpointerup=e=>{if(e.pointerId===held){held=null;done(getValue(e));}};
    scope.onpointercancel=e=>{if(e.pointerId===held){held=null;cancel?.();}};
  }

  function render(c){
    const {P,O,s,mode,ui,el,btn,row,pill,tell,stat,dial,show,title,go,run,commit,paint,reply,
      pane,below,stamp,prompt,controls,extra,report}=c;
    const bar=(p=controls)=>row(p,"th-wrap");
    const main=(parent,text,id,fn)=>btn(parent,text,fn,"th-main",id);
    function reading(frame,options={}) {
      const parts=[frame.nm+" nm",frame.rate+"×"];
      for(const t of frame.tubes)parts.push(t.name+" · "+P.volts(Math.round((t.volts??frame.volts)*100))+" · "+signal(t.signal));
      frame.label=parts.join(" · ");
      show(frame,options);
    }
    function fromSetting(state,progress){
      const settings=state.dial;
      return {nm:settings.nm,rate:settings.rate,volts:settings.volts,selected:state.source,light:state.current!==null,
        tubes:["A","B"].map(name=>{
          const t=P.tube(state,name,progress);
          return {name,signal:t.measured,metal:t.metal,electron:O.travel(t.flight)};
        })};
    }
    function tableNotes(){
      const details=el("details",extra,"th-log");
      const summary=el("summary",details);
      el("strong",summary,"","逐次閃光紀錄");
      el("span",summary,"",s.shots.length+"   ·   "+"選兩筆對照");
      details.open=ui.log===true;
      details.ontoggle=()=>{if(details.isConnected)ui.log=details.open;};
      const compare=el("div",details,"th-summary");
      const rows=el("div",details,"th-shot-list");
      const selected=ui.pulses||[];
      const rowsNow=s.shots.map((shot,i)=>{
        const r=shot.setting;
        const b=btn(rows,"",()=>{
          ui.log=true;
          ui.pulses=selected.includes(i)?selected.filter(n=>n!==i):[...selected.slice(-1),i];
          paint();
        },"th-shot","shot-"+i);
        b.setAttribute("aria-pressed",String(selected.includes(i)));
        el("span",b,"","#"+String(i+1).padStart(2,"0"));
        el("strong",b,"",r.nm+" nm · "+r.rate+"×");
        el("span",b,"",P.volts(r.ticks));
        el("span",b,"","A "+signal(shot.a));
        el("span",b,"","B "+signal(shot.b));
        return b;
      });
      if(!rowsNow.length)return;
      const pair=selected.length===2?P.comparePulses(s,...selected):null;
      if(pair){
        if(!pair.controlled)tell(compare,"這兩筆改了不只一項。請選一組只改光子率、波長或電壓的紀錄。");
        else{
          const term={rate:"光子率",wavelength:"波長",voltage:"反向電壓"};
          const changed=pair.gains.concat(pair.losses).join(" + ");
          tell(compare,"唯一改變的條件"+" · "+term[pair.changes[0]]+"　"+(changed?changed+" "+ "的電表改變了":"兩個電表都沒有變"));
          btn(compare,"保留這組對照",()=>{commit("pinPulses",...selected);reply("對照已收進證據。","good");},"","pin-pair");
        }
      }
    }
    function investigate(){
      const explain=s.stage==="explain";
      title(explain?"拿掉電壓，哪一管露出線索？":"電表都指零，兩支管都沒有電子逸出嗎？",
        "電表實測",
        explain?"兩次都是 460 nm 藍光，光子率相同。比較下方兩次讀數。":
          "管內有兩種金屬。電表只能知道有沒有電子抵達另一端。請找出第一束藍光照射時，哪一管有電子逸出。");
      const readback=row(below,"th-stats");
      const left=stat(readback,"入射光","");
      const volts=stat(readback,"反向電壓","");
      const titleA=stat(readback,"電表 A","");
      const titleB=stat(readback,"電表 B","");
      const update=state=>{
        const v=state.dial;
        left.textContent=v.nm+" nm · "+v.rate+"×";volts.textContent=P.volts(v.ticks);
        titleA.textContent=signal(state.a.measured);titleB.textContent=signal(state.b.measured);
        stamp.textContent=state.current?"電表實測":"未量測 · 調整中";
        reading(fromSetting(state),{voltage:value=>run("slideBrake",Math.round(value*100))});
      };
      update(s);
      if(!explain) {
        el("b",controls,"th-label","光源");
        const lamps=bar();
        for(const lamp of Object.keys(bulb)) {
          const b=pill(lamps,bulb[lamp],lamp===s.dial.lamp,()=>run("setLamp",lamp),"lamp-"+lamp);
          b.style.setProperty("--beam",O.lightColor(P.lamps[lamp].nm));
        }
        dial(controls,"brake","反向電壓",0,80,s.dial.ticks,P.volts,
          v=>update(P.step(s,"setVoltage",v)),v=>run("setVoltage",v));
        const presets=bar();
        btn(presets,"關閉電壓",()=>run("setVoltage",0),"","off");
        btn(presets,"回第一束光",()=>{
          commit("setLamp","blue");commit("setVoltage",80);paint();
        },"","original");
        const flash=main(controls,s.current?"這組已量測":"閃光並讀表","pulse",()=>run("pulse"));
        flash.disabled=!s.canMeasure;
        if(s.dial.lamp!=="blue")reply(s.current?
          "這次結果已記下。要追查第一束光，請用同一波長和光子率做對照。":
          "先測這束光，或回到原來的藍光只改變電壓。");
        else if(!s.current)reply("電表還沒讀值。先閃光一次。");
        else reply(s.shots.length===1?
          "已記下 0.80 V 的結果。保留藍光，只改變電壓試試看。":
          "讓反向電壓完全消失，看看電子能不能通過。");
      } else {
        const pairs=el("div",below,"th-samples");
        for(const sample of s.controlPair){
          const tick=sample.setting.ticks;
          const b=pill(pairs,P.volts(tick)+"　A "+signal(sample.a)+"　B "+signal(sample.b),
            s.dial.ticks===tick,()=>run("replay",tick),"replay-"+tick);
          b.classList.add("th-sample");
        }
        tell(controls,"回看最初的 0.80 V。哪一管曾經有電子飛出，卻沒抵達另一端？","th-question");
        const select=bar();
        for(const channel of ["A","B"])main(select,"選擇 "+channel,"diagnose-"+channel,()=>{
          const solved=commit("diagnose",channel);
          if(solved&&c.bag.dark.opened)go("trace");else paint();
        });
        if(s.corrected)reply("再看 0 V。這一管拿掉電壓後依然沒有訊號，另一管呢？","warn");
      }
    }
    function trace(){
      const evidence=s.evidence,pair=s.comparing||evidence,first=s.passAnchor;
      const t=s.scrub??0;
      const f=P.flight(P.beam(460,1,"sodium").maximumEnergy,.8,t/100);
      const at=progress=>P.at(f,progress);
      const isDecision=s.turnStep==="decide"||!!evidence;
      const viewing=s.dial.ticks!==80||s.dial.lamp!=="blue";
      title(evidence?"同一個位置，速度方向相反":"它會經過同一點兩次嗎？",
        "電子回放 · 模型",
        s.source+" "+ "管的電子離開金屬後，被 0.80 V 的反向電場推回。以下用最快的電子做模型回放。");
      const graph=el("div",below,"th-plot");
      const stats=row(below,"th-stats");
      const pos=stat(stats,"板間位置",""),speed=stat(stats,"速度方向",""),energy=stat(stats,"動能","");
      const anchor=first!==null?first:pair?.out;
      function update(p){
        const fly=at(p/100);
        pos.textContent=P.positionText(fly.position);
        speed.textContent=arrow[fly.direction];energy.textContent=P.energyText(fly.kinetic);
        O.curve(graph,f,p,anchor,pair);
        if(scrub&&scrub.valueAsNumber!==p) {
          scrub.value=p;scrub.style.setProperty("--percent",p+"%");
          scrub.setAttribute("aria-valuetext",p+"%");
          scrub.previousElementSibling.querySelector("output").textContent=p+"%";
        }
        reading({nm:460,rate:1,volts:.8,light:true,selected:s.source,tubes:["A","B"].map(name=>({
          name,signal:false,metal:s.source===name?"sodium":"magnesium",electron:s.source===name?O.travel(fly):null,
          mark:s.source===name&&Number.isFinite(anchor)?at(anchor/100).position:null
        }))});
      }
      function stop(p){
        if(viewing&&!evidence)commit("setVoltage",80);
        commit("inspect",p);
        paint();
      }
      const scrub=dial(controls,"clock","單次飛行時間",0,100,t,v=>v+"%",update,stop);
      update(t);
      slide(graph,e=>Math.round(point(e,graph,42/376,354/376)*100),update,stop,()=>update(t));
      slide(pane,e=>{
        const x=Math.min(f.reach,point(e,pane,219/800,571/800));
        const branch=first===null?(t>50?1:-1):(first<50?1:-1);
        return Math.round(50*(1+branch*Math.sqrt(Math.max(0,1-x/f.reach))));
      },update,stop,()=>update(t));
      if(isDecision){
        const times=bar();
        for(const instant of [pair.out,pair.back])pill(times,instant+"% "+(instant<50?"→":"←"),t===instant,()=>stop(instant),"instant-"+instant);
        if(evidence) {
          reply("電子回到同一位置時，動能相同，速度方向相反。電表讀零，無法單靠它推論沒有電子逸出。","good");
          main(controls,"換一束光，檢查另一管 →","next-arrival",()=>go("arrival"));
          btn(controls,"先看我的證據",report,"","evidence");
        }else{
          tell(controls,"兩次都在黃色記號上，改變的是哪一個量？","th-question");
          const answers=bar();
          btn(answers,"動能",()=>run("identifyChange","kineticEnergy"),"","energy");
          btn(answers,"速度方向",()=>run("identifyChange","direction"),"","direction");
          if(s.reconsider)reply("用上方兩個時刻切換。動能的數字變了嗎？","warn");
        }
      } else {
        const actions=bar();
        if(first===null) {
          btn(actions,"從去程開始",()=>stop(24),"","outward");
          reply("拖曳發光的電子，或在位置圖選一個時刻。先停在出發和折返之間。");
        }else{
          btn(actions,"回到記號",()=>stop(first),"","anchor");
          btn(actions,"清除記號",()=>run("inspect",null),"","unpin");
          reply("第一個停點在 "+first+"% · "+P.positionText(at(first/100).position)+"。「"+
            (first<50?"回程":"去程")+"」"+"何時會再碰到這個位置？拖曳時間軸，對齊黃色虛線。");
        }
      }
      tell(extra,"縱軸是兩板間的位置，橫軸是這次飛行經過的時間。50% 代表時間走到一半，不代表飛過一半距離。");
    }
    function arrival(){
      const bright=P.lampControl(s,"bright"), uv=P.lampControl(s,"ultraviolet");
      const lamp=ui.lamp||(uv?"ultraviolet":bright?"bright":"blue");
      const start=ui.progress??s.arrivalNote?.percent??100;
      const v=P.lamps[lamp];
      title(!uv?"把光調亮就夠了嗎？":"兩個電表都有訊號，電子同時到了嗎？",
        "共用時鐘 · 模型",
        !uv?"保持 0.80 V。先讓每秒入射的藍光光子變成五倍，再換成 260 nm 紫外光。":
        "兩顆電子從同一時刻出發。倒轉共用時鐘，找出只有一顆電子抵達的瞬間。");
      const stats=row(below,"th-stats");
      const progress=stat(stats,"共用時鐘","");
      const meters=["A","B"].map(name=>stat(stats,name,""));
      function update(p){
        ui.progress=p;
        const frame=P.lampPlayback(s,lamp,p);
        if(!frame)return;
        progress.textContent=p+"%";
        reading({nm:v.nm,rate:v.rate,volts:.8,light:true,tubes:[frame.a,frame.b].map((a,i)=>{
          meters[i].textContent=a.arrived?arrow.arrived:!a.flight?arrow.bound:P.positionText(a.position);
          return {name:i?"B":"A",signal:a.arrived,metal:a.metal,electron:O.travel(a.flight)};
        })});
      }
      update(start);
      el("b",controls,"th-label","最終電表讀數 · 實測");
      const group=el("div",controls,"th-samples");
      for(const key of ["blue","bright","ultraviolet"]){
        const a=P.lampControl(s,key);
        const b=pill(group,bulb[key]+" · "+P.lamps[key].nm+" nm",key===lamp,()=>{
          if(!a)commit("checkMeters",key);
          ui.lamp=key;ui.progress=100;paint();
        },"flash-"+key);
        el("span",b,"",a?"A "+signal(a.a)+"　 B "+signal(a.b):"閃光 →");
        b.disabled=key==="ultraviolet"&&!bright;
      }
      if(uv&&lamp==="ultraviolet"){
        dial(controls,"shared","共用時鐘",0,100,start,v=>v+"%",update,update);
        main(controls,"釘住這一刻","pin-arrival",()=>{
          if(commit("pinArrival",ui.progress))paint();
          else reply(ui.progress===100?"兩顆都到了。把時鐘往回拉。":
            "兩顆都還在飛。往後移一些，讓第一顆先抵達。","warn");
        });
      }
      if(s.arrivalNote){
        reply(s.arrivalNote.percent+"%　"+s.arrivalNote.first+" "+arrow.arrived+" · "+s.arrivalNote.other+" "+P.positionText(s.arrivalNote.distance)+"　"+
          "兩顆電子抵達的時間不同。","good");
        btn(controls,"找出截止電壓 →",()=>go("stop"),"","next-stop");
      }else if(bright&&!uv)reply("光子多了，每顆光子的能量仍然相同。改變波長會怎樣？");
      else if(uv&&lamp!=="ultraviolet")reply("選紫外光回放，比較兩支管。");
      tell(extra,"同一束光打在不同金屬上，功函數不同。兩顆電子出發時的最大動能不相同。");
    }
    function cutoff(){
      const done=s.stage==="complete";
      title(done?"亮五倍，截止電壓也變大嗎？":
        "多大的反向電壓剛好能攔下電子？",
        "找出電壓邊界",
        "用 460 nm 藍光。找出相鄰的兩個刻度，較低那格有訊號，較高那格剛好沒有。");
      const stats=row(below,"th-stats");
      stat(stats,"最高有訊號",P.volts(s.low));
      stat(stats,"最低無訊號",P.volts(s.high));
      stat(stats,"尚未量測的刻度",s.high-s.low-1);
      const graph=el("div",below,"th-bracket");
      graph.style.setProperty("--lo",s.low/80*100+"%");
      graph.style.setProperty("--hi",s.high/80*100+"%");
      const indicator=el("i",graph);
      for(const r of s.shots)if(r.setting.lamp==="blue"){
        const dot=el("b",graph,r.a||r.b?"hit":"miss");dot.style.left=(r.setting.ticks/80*100)+"%";
        dot.title=P.volts(r.setting.ticks)+" · "+signal(r.a||r.b);
      }
      function update(state) {
        const v=state.dial.ticks;
        indicator.style.left=v/80*100+"%";
        stamp.textContent=P.volts(v)+" · "+(state.current?"電表實測":"尚未閃光");
        const frame=fromSetting(state);
        for(const tube of frame.tubes)tube.electron=null;
        reading(frame,done?{}:{voltage:value=>run("prepareMeasurement",Math.round(value*100))});
      }
      update(s);
      if(done){
        tell(controls,P.volts(s.low)+" < Vₛ ≤ "+P.volts(s.high),"th-formula");
        if(s.prediction===null){
          tell(controls,c.bag.receiver?.blueProven?"根據接收器裡的量測，光子率變成五倍時，截止電壓怎麼變？":"保持波長相同，把光子率提高五倍。你預測截止電壓會怎樣？","th-question");
          const choices=bar();
          btn(choices,"變大",()=>run("predict",true),"","larger");
          btn(choices,"不變",()=>run("predict",false),"","same");
        }else{
          if(c.bag.receiver?.blueProven)reply((s.prediction?"光變亮後，抵達的電子可能更多。":"你的預測符合模型。")+
            "波長沒變，單個光子的能量不變，截止電壓也不變。","good");
          else reply("已記下預測。接下來比較 1× 和 5× 兩種藍光在哪一個電壓失去訊號。");
          main(controls,"挑戰八個脈衝 →","next-receiver",()=>go("receiver"));
        }
      }else{
        dial(controls,"brake","反向電壓",0,80,s.dial.ticks,P.volts,
          v=>update(P.step(s,"prepareMeasurement",v)),v=>run("prepareMeasurement",v));
        const actions=bar();
        main(actions,"閃光並讀表","pulse",()=>run("pulse")).disabled=!s.canMeasure;
        if(s.shots.length>=4)btn(actions,"取區間中點",()=>run("midpoint"),"","middle");
        reply(s.current?(s.current.a||s.current.b?"還有電子抵達。試著加大反向電壓。":"這個電壓已經擋住電子，往較低的一側找。"):
          s.useful?"在兩個端點之間。閃光就能縮小範圍。":"這一點不會縮小範圍，試試兩個端點之間。");
      }
      btn(controls,"移動感測器，對照兩次飛行",()=>go("sensor"),"","next-sensor");
    }
    function sensors(){
      const pair=s.sensorPair||s.pair;
      if(!pair){go("stop");return;}
      title("同一顆電子能觸發兩次感測器嗎？",
        "兩次飛行 · 共用時鐘",
        "兩次都用同一片金屬，只有電壓不同。移動同一位置的探頭，找出電子經過一次、兩次或剛好折返的地方。");
      const position=ui.probe??s.sensorNote?.position??.35;
      const pinned=s.pinned&&s.pinned.pair.low===pair.low&&s.pinned.pair.high===pair.high?s.pinned:null;
      const time=ui.pairTime??pinned?.time??.25;
      const stats=row(below,"th-stats");
      const cells=[0,1].map(i=>stat(stats,(i?"B　":"A　")+P.volts(i?pair.high:pair.low),""));
      const data=el("div",below,"th-readings"), tip=tell(below,"");
      const fly=P.compare(pair,time);
      const setProbe=v=>{ui.probe=Math.max(.01,Math.min(1,v));};
      function update(v,t){
        const a=P.compare(pair,t);
        const gate=P.gate(pair,v);
        if(!a||!gate)return;
        for(let i=0;i<2;i++) {
          const r=gate.rows[i];
          cells[i].textContent=r.times.length?r.times.map(z=>(z*100).toFixed(gate.places)+"%").join(" · "):"沒有通過";
        }
        tip.textContent="B 折返點"+" "+gate.sensor.turnText+"  ·  "+
          (gate.sensor.kind==="tangent"?"剛好接觸":
            (gate.sensor.kind==="beyond"?"探頭超出":"探頭在前")+" "+gate.sensor.offsetText)+
          (gate.deltaText!=null?"  ·  Δt = "+gate.deltaText:"");
        data.textContent="電子位置"+"   A / B   ·   "+P.positionText(a.firstPosition,true)+" / "+P.positionText(a.secondPosition,true);
        reading({nm:460,rate:1,volts:pair.high/100,probe:v,light:true,tubes:[
          {name:"A",volts:pair.low/100,metal:"sodium",signal:a.collected,electron:O.travel(a.first)},
          {name:"B",volts:pair.high/100,metal:"sodium",signal:false,electron:O.travel(a.second)}
        ]},{probe:n=>{setProbe(n);paint();}});
      }
      const moving=dial(controls,"probe","探頭位置",10,1000,Math.round(position*1000),
        n=>P.sensor(pair.returning,n/1000).positionText,n=>update(n/1000,time),n=>{setProbe(n/1000);paint();});
      moving.onkeydown=e=>{
        const sign={ArrowLeft:-1,ArrowDown:-1,ArrowRight:1,ArrowUp:1}[e.key];
        if(!sign)return;
        e.preventDefault();e.stopPropagation();
        const reading=P.sensor(pair.returning,position);
        setProbe(sign<0?reading.previous:reading.next);paint();
      };
      const rack=bar();
      btn(rack,"對準折返點",()=>{setProbe(pair.returning.reach);paint();},"","tangent");
      btn(rack,"移到電子目前位置",()=>{setProbe(fly.secondPosition);paint();},"","follow-electron");
      dial(controls,"flight-time","共用時鐘",0,1000,Math.round(time*1000),v=>fraction(v/1000),
        v=>update(position,v/1000),v=>{ui.pairTime=v/1000;paint();});
      update(position,time);
      if(Math.abs(moving.value/1000-position)>1e-8){
        moving.previousElementSibling.querySelector("output").textContent=P.sensor(pair.returning,position).positionText;
        moving.setAttribute("aria-valuetext",P.sensor(pair.returning,position).positionText);
      }
      const gate=P.gate(pair,position);
      slide(pane,e=>Math.max(.01,Math.round(point(e,pane,219/800,571/800)*1000)/1000),
        p=>update(p,time),p=>{setProbe(p);paint();},()=>update(position,time));
      const keys=bar();
      main(keys,"保留這次對照","pin-time",()=>{
        commit("pinFlights",time,s.sensorPair?s.dial.ticks:undefined);
        if(!s.sensorPair)commit("setVoltage",pair.high);
        commit("pinSensor",position);paint();
      });
      const tone=btn(keys,"聽通過次數",()=>listen(gate),"","sound");
      let audio=null,timer=0;
      function listen(result) {
        try{
          if(!window.AudioContext)throw Error();
          audio=new AudioContext();audio.resume().catch(()=>{});
          tone.disabled=true;
          const start=audio.currentTime+.12;
          for(let i=0;i<2;i++)for(const t of result.rows[i].times){
            const at=start+i*2.3+2*t;
            const voice=audio.createOscillator(),gain=audio.createGain();
            voice.type="sine";voice.frequency.value=i?830:500;
            gain.gain.setValueAtTime(0,at);gain.gain.linearRampToValueAtTime(.1,at+.004);
            gain.gain.exponentialRampToValueAtTime(.0001,at+.09);
            voice.connect(gain).connect(audio.destination);voice.start(at);voice.stop(at+.1);
          }
          timer=setTimeout(()=>{tone.disabled=false;audio.close().catch(()=>{});audio=null;},4700);
          reply("先聽 A，再聽 B。每次通過會發出一聲，折返點只響一聲。");
        }catch{reply("無法播放提示音，請看圖下方的通過時間。");}
      }
      c.onDraw(()=>{clearTimeout(timer);audio?.close().catch(()=>{});});
      btn(controls,"回截止電壓",()=>go("stop"),"","back-stop");
      const kept=pinned&&Math.abs(pinned.time-time)<1e-8&&s.sensorNote&&s.sensorNote.pair.low===pair.low&&s.sensorNote.pair.high===pair.high&&Math.abs(s.sensorNote.position-position)<1e-8;
      reply((kept?"已收入證據。":"")+
        (gate.rows[1].reading.kind==="tangent"?"恰好在這裡折返，B 只接觸一次。":
        "圖下方列出通過時刻，兩列時間共用同一把尺。"),kept?"good":"");
    }

    if(!s.opened)investigate();
    else if(mode==="arrival")arrival();
    else if(mode==="stop")cutoff();
    else if(mode==="sensor")sensors();
    else trace();
    tableNotes();
  }
  window.ThresholdDark=render;
})();
