/* Dark meter. The current meters here are binary detectors. An empty reading
   is never treated as a negative observation, including during a drag. */
(function(){
  "use strict";
  const bulb={blue:"青",bright:"5倍の青色光",ultraviolet:"紫外光"};
  const arrow={out:"右へ →",back:"← 左へ",turn:"折返し点",arrived:"到達位置の目標は",plate:"元の板に戻る",bound:"放出なし"};
  const signal=v=>v==null?"—":v?"信号あり":"0";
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
      el("strong",summary,"","各照射の記録");
      el("span",summary,"",s.shots.length+"   ·   "+"二つ選んで比較");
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
        if(!pair.controlled)tell(compare,"二つ以上の条件が変わっています。光子数率、波長、電圧のいずれか一つだけが異なる記録を選ぼう。");
        else{
          const term={rate:"光子数率",wavelength:"波長",voltage:"逆電圧"};
          const changed=pair.gains.concat(pair.losses).join(" + ");
          tell(compare,"変えた条件"+" · "+term[pair.changes[0]]+"　"+(changed?changed+" "+ "の電流計が変化":"両方の電流計に変化なし"));
          btn(compare,"比較した記録を残す",()=>{commit("pinPulses",...selected);reply("比較を記録に追加しました。","good");},"","pin-pair");
        }
      }
    }
    function investigate(){
      const explain=s.stage==="explain";
      title(explain?"電圧を外すと、どちらの管に変化が出る？":"電流計は両方ゼロ。どちらからも電子は出ていない？",
        "電流計の測定",
        explain?"どちらも 460 nm の青色光で、光子数率は同じ。二つの測定を比べよう。":
          "管の金属は二種類。電流計で分かるのは、電子が反対側に届いたかどうかだけ。最初の青色光で電子を放出した管を探そう。");
      const readback=row(below,"th-stats");
      const left=stat(readback,"入射光","");
      const volts=stat(readback,"逆電圧","");
      const titleA=stat(readback,"電流計 A","");
      const titleB=stat(readback,"電流計 B","");
      const update=state=>{
        const v=state.dial;
        left.textContent=v.nm+" nm · "+v.rate+"×";volts.textContent=P.volts(v.ticks);
        titleA.textContent=signal(state.a.measured);titleB.textContent=signal(state.b.measured);
        stamp.textContent=state.current?"電流計の測定":"未測定 · 調整中";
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
        dial(controls,"brake","逆電圧",0,80,s.dial.ticks,P.volts,
          v=>update(P.step(s,"setVoltage",v)),v=>run("setVoltage",v));
        const presets=bar();
        btn(presets,"電圧を切る",()=>run("setVoltage",0),"","off");
        btn(presets,"最初の光に戻す",()=>{
          commit("setLamp","blue");commit("setVoltage",80);paint();
        },"","original");
        const flash=main(controls,s.current?"測定済み":"照射して測定","pulse",()=>run("pulse"));
        flash.disabled=!s.canMeasure;
        if(s.dial.lamp!=="blue")reply(s.current?
          "結果を記録しました。最初の光と同じ波長、同じ光子数率で比較しよう。":
          "この光を調べるか、最初の青色光で電圧だけを変えてみよう。");
        else if(!s.current)reply("測定はまだです。一度照射しよう。");
        else reply(s.shots.length===1?
          "0.80 V の結果を記録済み。青色光のままで電圧だけを変えよう。":
          "逆電圧をゼロにして、電子が届くか調べよう。");
      } else {
        const pairs=el("div",below,"th-samples");
        for(const sample of s.controlPair){
          const tick=sample.setting.ticks;
          const b=pill(pairs,P.volts(tick)+"　A "+signal(sample.a)+"　B "+signal(sample.b),
            s.dial.ticks===tick,()=>run("replay",tick),"replay-"+tick);
          b.classList.add("th-sample");
        }
        tell(controls,"最初の 0.80 V で、電子が飛び出しても反対側に届かなかったのはどちら？","th-question");
        const select=bar();
        for(const channel of ["A","B"])main(select,"選択 "+channel,"diagnose-"+channel,()=>{
          const solved=commit("diagnose",channel);
          if(solved&&c.bag.dark.opened)go("trace");else paint();
        });
        if(s.corrected)reply("0 V で確認しよう。この管は電圧を外しても信号がなかった。もう一方は？","warn");
      }
    }
    function trace(){
      const evidence=s.evidence,pair=s.comparing||evidence,first=s.passAnchor;
      const t=s.scrub??0;
      const f=P.flight(P.beam(460,1,"sodium").maximumEnergy,.8,t/100);
      const at=progress=>P.at(f,progress);
      const isDecision=s.turnStep==="decide"||!!evidence;
      const viewing=s.dial.ticks!==80||s.dial.lamp!=="blue";
      title(evidence?"同じ位置で速度の向きは逆":"同じ場所を二度通るだろうか？",
        "電子の再生 · モデル",
        s.source+" "+ "管の電子は 0.80 V の逆電場で押し戻された。最も速い電子をモデルで再生しよう。");
      const graph=el("div",below,"th-plot");
      const stats=row(below,"th-stats");
      const pos=stat(stats,"極板間の位置",""),speed=stat(stats,"速度の向き",""),energy=stat(stats,"運動エネルギー","");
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
      const scrub=dial(controls,"clock","飛行時間",0,100,t,v=>v+"%",update,stop);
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
          reply("同じ位置では運動エネルギーが等しく、速度の向きが逆。電流計がゼロでも、電子が出なかったとは限らない。","good");
          main(controls,"光を変えてもう一方を調べる →","next-arrival",()=>go("arrival"));
          btn(controls,"実験記録を見る",report,"","evidence");
        }else{
          tell(controls,"二度とも黄色い印にいる。変化したのはどの量？","th-question");
          const answers=bar();
          btn(answers,"運動エネルギー",()=>run("identifyChange","kineticEnergy"),"","energy");
          btn(answers,"速度の向き",()=>run("identifyChange","direction"),"","direction");
          if(s.reconsider)reply("二つの時刻を切り替えよう。運動エネルギーの数値は変わった？","warn");
        }
      } else {
        const actions=bar();
        if(first===null) {
          btn(actions,"往路から始める",()=>stop(24),"","outward");
          reply("光る電子をドラッグするか、位置のグラフで時刻を選ぼう。まずは出発と折返しの間で止める。");
        }else{
          btn(actions,"印に戻る",()=>stop(first),"","anchor");
          btn(actions,"印を消す",()=>run("inspect",null),"","unpin");
          reply("最初に止めた位置は "+first+"% · "+P.positionText(at(first/100).position)+"。「"+
            (first<50?"復路":"往路")+"」"+"で同じ位置になるのはいつ？時間軸を動かし、黄色の点線に合わせよう。");
        }
      }
      tell(extra,"縦軸は極板間の位置、横軸は飛行の経過時間。50% は時間の半分で、距離の半分ではない。");
    }
    function arrival(){
      const bright=P.lampControl(s,"bright"), uv=P.lampControl(s,"ultraviolet");
      const lamp=ui.lamp||(uv?"ultraviolet":bright?"bright":"blue");
      const start=ui.progress??s.arrivalNote?.percent??100;
      const v=P.lamps[lamp];
      title(!uv?"光を強くするだけで十分？":"両方とも信号がある。電子は同時に届いた？",
        "共通の時計 · モデル",
        !uv?"0.80 V のまま青色光の光子数率を5倍にした後、260 nm の紫外光に変えよう。":
        "二つの電子は同時に出発した。共通の時計を戻し、片方だけが届いた瞬間を探そう。");
      const stats=row(below,"th-stats");
      const progress=stat(stats,"共通の時計","");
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
      el("b",controls,"th-label","最終的な電流計の測定値");
      const group=el("div",controls,"th-samples");
      for(const key of ["blue","bright","ultraviolet"]){
        const a=P.lampControl(s,key);
        const b=pill(group,bulb[key]+" · "+P.lamps[key].nm+" nm",key===lamp,()=>{
          if(!a)commit("checkMeters",key);
          ui.lamp=key;ui.progress=100;paint();
        },"flash-"+key);
        el("span",b,"",a?"A "+signal(a.a)+"　 B "+signal(a.b):"照射 →");
        b.disabled=key==="ultraviolet"&&!bright;
      }
      if(uv&&lamp==="ultraviolet"){
        dial(controls,"shared","共通の時計",0,100,start,v=>v+"%",update,update);
        main(controls,"この瞬間を記録","pin-arrival",()=>{
          if(commit("pinArrival",ui.progress))paint();
          else reply(ui.progress===100?"両方とも到着済み。時間を戻そう。":
            "二つともまだ移動中。最初の電子が届くまで時間を進めよう。","warn");
        });
      }
      if(s.arrivalNote){
        reply(s.arrivalNote.percent+"%　"+s.arrivalNote.first+" "+arrow.arrived+" · "+s.arrivalNote.other+" "+P.positionText(s.arrivalNote.distance)+"　"+
          "二つの電子が届く時刻は異なる。","good");
        btn(controls,"阻止電圧を求める →",()=>go("stop"),"","next-stop");
      }else if(bright&&!uv)reply("光子の数が増えても、一個のエネルギーは同じ。波長を変えると？");
      else if(uv&&lamp!=="ultraviolet")reply("紫外光の再生を選んで二本を比べよう。");
      tell(extra,"同じ光でも、金属ごとに仕事関数が異なるため、放出される電子の最大運動エネルギーは異なります。");
    }
    function cutoff(){
      const done=s.stage==="complete";
      title(done?"明るさを5倍にすると阻止電圧も大きくなる？":
        "電子を止めるのに必要な逆電圧は？",
        "電圧の境界を探す",
        "460 nm の青色光で、信号がある目盛りと、その一つ上で信号が消える目盛りを探そう。");
      const stats=row(below,"th-stats");
      stat(stats,"信号ありの最高値",P.volts(s.low));
      stat(stats,"信号なしの最低値",P.volts(s.high));
      stat(stats,"未測定の目盛り",s.high-s.low-1);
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
        stamp.textContent=P.volts(v)+" · "+(state.current?"電流計の測定":"まだ照射していません");
        const frame=fromSetting(state);
        for(const tube of frame.tubes)tube.electron=null;
        reading(frame,done?{}:{voltage:value=>run("prepareMeasurement",Math.round(value*100))});
      }
      update(s);
      if(done){
        tell(controls,P.volts(s.low)+" < Vₛ ≤ "+P.volts(s.high),"th-formula");
        if(s.prediction===null){
          tell(controls,c.bag.receiver?.blueProven?"受信機の記録によると、光子数率を5倍にしたとき阻止電圧はどうなりましたか？":"波長を変えずに光子数率を5倍にすると、阻止電圧はどうなる？","th-question");
          const choices=bar();
          btn(choices,"大きくなる",()=>run("predict",true),"","larger");
          btn(choices,"変わらない",()=>run("predict",false),"","same");
        }else{
          if(c.bag.receiver?.blueProven)reply((s.prediction?"強い光で届く電子は増えるかもしれません。":"予想はモデルと一致します。")+
            "波長が変わらないので、光子一個のエネルギーも阻止電圧も同じです。","good");
          else reply("予想を記録しました。1倍と5倍の青色光の信号が消える電圧を比較しよう。");
          main(controls,"八つのパルスに挑戦 →","next-receiver",()=>go("receiver"));
        }
      }else{
        dial(controls,"brake","逆電圧",0,80,s.dial.ticks,P.volts,
          v=>update(P.step(s,"prepareMeasurement",v)),v=>run("prepareMeasurement",v));
        const actions=bar();
        main(actions,"照射して測定","pulse",()=>run("pulse")).disabled=!s.canMeasure;
        if(s.shots.length>=4)btn(actions,"区間の中央へ",()=>run("midpoint"),"","middle");
        reply(s.current?(s.current.a||s.current.b?"まだ電子が届く。逆電圧を強めよう。":"この電圧では届かない。低い側を調べよう。"):
          s.useful?"二つの端点の間です。測定して範囲を絞ろう。":"この点では範囲が狭まらない。端点の間を試そう。");
      }
      btn(controls,"センサーを動かし、二回の飛行を比較",()=>go("sensor"),"","next-sensor");
    }
    function sensors(){
      const pair=s.sensorPair||s.pair;
      if(!pair){go("stop");return;}
      title("一個の電子でセンサーが二回反応する？",
        "二回の飛行 · 共通の時計",
        "同じ金属で電圧だけを変えた二回の実験。プローブを動かし、電子が一回、二回通る位置や折返し点を探そう。");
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
          cells[i].textContent=r.times.length?r.times.map(z=>(z*100).toFixed(gate.places)+"%").join(" · "):"通過なし";
        }
        tip.textContent="B の折り返し点"+" "+gate.sensor.turnText+"  ·  "+
          (gate.sensor.kind==="tangent"?"一点で接触":
            (gate.sensor.kind==="beyond"?"センサーが先":"センサーが手前")+" "+gate.sensor.offsetText)+
          (gate.deltaText!=null?"  ·  Δt = "+gate.deltaText:"");
        data.textContent="電子の位置"+"   A / B   ·   "+P.positionText(a.firstPosition,true)+" / "+P.positionText(a.secondPosition,true);
        reading({nm:460,rate:1,volts:pair.high/100,probe:v,light:true,tubes:[
          {name:"A",volts:pair.low/100,metal:"sodium",signal:a.collected,electron:O.travel(a.first)},
          {name:"B",volts:pair.high/100,metal:"sodium",signal:false,electron:O.travel(a.second)}
        ]},{probe:n=>{setProbe(n);paint();}});
      }
      const moving=dial(controls,"probe","プローブの位置",10,1000,Math.round(position*1000),
        n=>P.sensor(pair.returning,n/1000).positionText,n=>update(n/1000,time),n=>{setProbe(n/1000);paint();});
      moving.onkeydown=e=>{
        const sign={ArrowLeft:-1,ArrowDown:-1,ArrowRight:1,ArrowUp:1}[e.key];
        if(!sign)return;
        e.preventDefault();e.stopPropagation();
        const reading=P.sensor(pair.returning,position);
        setProbe(sign<0?reading.previous:reading.next);paint();
      };
      const rack=bar();
      btn(rack,"折返し点に合わせる",()=>{setProbe(pair.returning.reach);paint();},"","tangent");
      btn(rack,"今の電子の位置へ",()=>{setProbe(fly.secondPosition);paint();},"","follow-electron");
      dial(controls,"flight-time","共通の時計",0,1000,Math.round(time*1000),v=>fraction(v/1000),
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
      main(keys,"この比較を記録","pin-time",()=>{
        commit("pinFlights",time,s.sensorPair?s.dial.ticks:undefined);
        if(!s.sensorPair)commit("setVoltage",pair.high);
        commit("pinSensor",position);paint();
      });
      const tone=btn(keys,"通過回数を聴く",()=>listen(gate),"","sound");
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
          reply("A、B の順に再生。通過ごとに一音、折返し点は一音だけ。");
        }catch{reply("音が出ません。図の下で通過時刻を確認してください。");}
      }
      c.onDraw(()=>{clearTimeout(timer);audio?.close().catch(()=>{});});
      btn(controls,"阻止電圧に戻る",()=>go("stop"),"","back-stop");
      const kept=pinned&&Math.abs(pinned.time-time)<1e-8&&s.sensorNote&&s.sensorNote.pair.low===pair.low&&s.sensorNote.pair.high===pair.high&&Math.abs(s.sensorNote.position-position)<1e-8;
      reply((kept?"記録に追加しました。":"")+
        (gate.rows[1].reading.kind==="tangent"?"ここが折返し点で、B は一度だけ接触します。":
        "図の下に、共通の時間軸での通過時刻を示します。"),kept?"good":"");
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
