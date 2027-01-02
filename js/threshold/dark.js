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
    const ask=c.ask;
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
    const markText=x=>x===null?"尚未標記":x===0?"停在原板":x+"%";
    function limitText({lower,upper}) {
      if(upper===0)return markText(0);
      return lower===null?"0% ≤ x ≤ "+upper+"%":lower+"% < x ≤ "+upper+"%";
    }
    function sketchMap() {
      const draft=s.canSketch;
      const values=s.sketch?.slice()||[null,null];
      const tool=c.overlay(draft?"畫出管內的猜想":"哪些位置還有可能？");
      tool.classList.add("th-turnmap");
      const explainMap=tell(tool,draft?
        "兩支電表都指零。拖動光點，標出第一束藍光下電子可能到過的最遠位置。認為它沒動，就選原板。":
        s.sketch?"金色標記保留第一次的猜想。拖動光點試其他位置，點綠色範圍查看哪些 1× 藍光讀數限制了它。":
        "沒有最初的猜想。拖動光點試試看，點綠色範圍查看 1× 藍光的量測紀錄。");
      const label=row(tool,"th-split th-sketch-head");
      el("b",label,"","460 nm · 1× · 0.80 V");
      const scene=el("div",tool,"th-sketch-plate");
      // The model is read-only. Opening or closing an interval neither
      // fires a pulse nor revises the first prediction.
      function ruler(item,name,button) {
        const {lower,upper,start,span,readings}=P.positionRuler(s,name);
        const detail=el("div",item,"th-position-detail");
        detail.id="th-position-"+name;
        detail.hidden=true;
        button.setAttribute("aria-expanded","false");
        button.setAttribute("aria-controls",detail.id);
        const header=row(detail,"th-split");
        el("span",header,"",name+" · "+"第一束光的位置");
        el("span",header,"",span===100?"全尺":100/span+"× "+"局部放大");
        const scale=el("div",detail,"th-position-scale");
        scale.setAttribute("aria-hidden","true");
        const at=v=>100*(v-start)/span+"%";
        const bounds=el("div",scale,"th-position-band");
        bounds.style.left=at(lower??0);
        bounds.style.right=100-100*(upper-start)/span+"%";
        bounds.classList.toggle("open",lower!==null);
        const marker=el("span",scale,"th-position-guess");
        for(let i=0;i<=10;i++){
          const tick=el("span",scale,"th-position-tick");
          tick.style.left=i*10+"%";
          if(i%5===0)tick.textContent=(start+span*i/10)+"%";
        }
        for(const test of readings){
          const entry=row(detail,"th-measure-limit");
          el("span",entry,"","#"+test.number);
          el("span",entry,"",P.volts(test.ticks));
          el("span",entry,"",signal(test.signal));
          el("span",entry,"","x "+(test.signal?"> ":"≤ ")+test.bound+"%");
        }
        el("p",detail,"",upper===0?"在 0 V 時電表仍為零，能符合讀數的位置只剩原板。":
          lower===null?"原板仍有可能。實心點包含在範圍內。":"有訊號時要超過空心點。讀數為零時，實心點也符合。");
        return v=>{
          marker.hidden=v===null||v<start||v>start+span;
          if(!marker.hidden)marker.style.left=at(v);
        };
      }
      const plots=["A","B"].map((name,i)=>{
        const item=el("div",scene,"th-track");
        const legend=row(item,"th-wrap");
        el("b",legend,"",name);
        const value=el("strong",legend);
        const range=draft?null:btn(legend,"",()=>{
          const detail=item.querySelector(".th-position-detail");
          detail.hidden=!detail.hidden;
          range.setAttribute("aria-expanded",String(!detail.hidden));
        },"th-allowance","ruler-"+name);
        const left=btn(legend,"原板",()=>place(0),"","plate-"+name);
        left.setAttribute("aria-label",name+" · "+"停在原板");
        const slot=el("div",item,"th-guess-rail");
        const bore=el("div",slot,"th-bore");
        bore.setAttribute("aria-hidden","true");
        const band=el("span",bore,"th-maybe");
        band.hidden=draft;
        const focus=el("span",bore,"th-reach");
        const pin=el("span",bore,"th-prior");
        pin.hidden=draft||!s.sketch;
        if(s.sketch)pin.style.left=s.sketch[i]+"%";
        const knob=el("input",slot);
        Object.assign(knob,{type:"range",min:0,max:100,step:1,value:values[i]??0});
        knob.setAttribute("aria-label",name+" · "+"電子最遠位置");
        knob.dataset.th="turn-"+name;
        const proof=el("div",item,"th-check-point");
        const indicate=draft?null:ruler(item,name,range);
        function place(v){
          values[i]=v;knob.value=v;
          redraw();
        }
        knob.oninput=()=>place(knob.valueAsNumber);
        knob.onchange=knob.oninput;
        knob.onkeydown=e=>{
          if(e.key==="Home"||e.key==="Enter"||e.key===" "){
            e.preventDefault();place(e.key==="Home"?0:knob.valueAsNumber);
          }
        };
        return result=>{
          const v=values[i];
          value.textContent=(draft||v===null?"":"猜想位置"+" ")+markText(v);
          left.setAttribute("aria-pressed",String(v===0));
          knob.setAttribute("aria-valuetext",markText(v));
          slot.classList.toggle("unset",v===null);
          focus.style.width=(v??0)+"%";
          band.style.left=(result.lower??0)+"%";
          band.style.right=(100-result.upper)+"%";
          band.classList.toggle("open",result.lower!==null);
          if(!draft){
            range.textContent=limitText(result);
            range.setAttribute("aria-label",name+" · "+"查看量測範圍"+" · "+limitText(result));
            indicate(v);
          }
          proof.hidden=draft||v===null;
          proof.classList.toggle("contradicted",result.conflict!==null);
          proof.replaceChildren();
          if(s.sketch)el("span",proof,"","初稿"+" "+markText(s.sketch[i]));
          el("span",proof,"",result.conflict===null?"這個位置符合讀數":"第 "+(result.conflict+1)+" 筆排除這個位置");
        };
      });
      const scale=row(scene,"th-split");
      el("span",scale,"","0%");el("span",scale,"","50%");el("span",scale,"","100%");
      const planner=el("div",tool,"th-sketch-plate th-plan-plate");
      planner.hidden=true;
      const heading=tool.querySelector("h2");
      const intro=explainMap.textContent,firstTitle=heading.textContent;
      let held=null,help=false;
      const toggle=btn(label,"挑選測試電壓",()=>{
        const opening=planner.hidden;
        planner.hidden=!opening;scene.hidden=opening;
        heading.textContent=opening?"哪個電壓能區分猜想？":firstTitle;
        toggle.textContent=opening?"回到位置圖":"挑選測試電壓";
        toggle.setAttribute("aria-expanded",String(opening));
        explainMap.textContent=opening?
          "移動電壓，把還有可能的位置分成兩組。想想看，電表有沒有訊號，各會排除哪一組？":intro;
        redraw();
      },"th-plan-toggle","plan-turns");
      toggle.setAttribute("aria-expanded","false");
      const groups=["A","B"].map(name=>{
        const part=el("div",planner,"th-split-row");
        const legend=el("div",part,"th-split-key");
        const badge=el("b",legend,"",name);
        badge.setAttribute("aria-label",name);
        const dark=el("span",legend);
        const lit=el("span",legend);
        const line=el("div",part,"th-split-line");
        line.setAttribute("aria-hidden","true");
        const darkPart=el("i",line);
        const lightPart=el("i",line);
        return ({off,on})=>{
          dark.textContent="指零"+" "+off+" "+"個位置";
          lit.textContent="有訊號"+" "+on+" "+"個位置";
          darkPart.style.flexGrow=off;
          lightPart.style.flexGrow=on;
        };
      });
      const compare=el("div",planner,"th-plan-verdict");
      compare.setAttribute("role","status");
      compare.setAttribute("aria-atomic","true");
      const conclusion=el("strong",compare);
      const delta=el("span",compare);
      const choices=el("div",planner,"th-plan-btns");
      const lock=btn(choices,"",()=>{
        held=held===null?ticks:null;
        help=false;redraw();
      },"","hold-test");
      const hint=btn(choices,"找方向",()=>{help=!help;redraw();},"","guide-test");
      function plan(){
        const result=P.planVoltage(s,...values,ticks,held);
        groups.forEach((render,i)=>render(result.rows[i]));
        conclusion.textContent=result.resolved?"目前的電壓刻度已分不出更多位置":
          result.measured?"這個電壓已量過":result.optimal?"這一格能區分最多對畫法":
          result.useful?"這一格能區分不同畫法":"所有畫法都會給出相同的讀數";
        conclusion.classList.toggle("level",result.optimal);
        lock.textContent=held===null?"固定這格比較":"解除固定"+" "+P.volts(held);
        lock.setAttribute("aria-pressed",String(held!==null));
        lock.hidden=result.resolved;
        hint.hidden=!result.direction;
        hint.setAttribute("aria-pressed",String(help));
        const change=result.compared;
        delta.textContent=result.resolved?(result.rows.some(r=>r.lo<r.hi)?
          "不同的位置，在每格電壓下都會給出相同讀數。":"兩管各只剩一個刻度，真實位置仍可能在刻度之間。"):
          help && result.direction ? (result.direction>0?"試著調高電壓，再看兩組的位置數。":"試著調低電壓，再看兩組的位置數。"):
          held===null?"從 0% 到 100% 每隔 1% 算一個位置。":
          held===ticks?"已固定。移動電壓，和這一格比。":
          change===0?"兩種電壓能區分的圖對一樣多。":
          change>0?"現在能分辨更多對圖。":"剛才固定的電壓能分辨更多對圖。";
      }
      const test=el("div",tool,"th-sketch-trial");
      let ticks=s.dial.lamp==="blue"&&s.dial.ticks!==80?s.dial.ticks:0;
      const glance=el("div",test,"th-result-line");
      const expected=el("output",glance);
      const actual=el("div",glance);
      const voltage=dial(test,"turn-volts","460 nm · 改變電壓試推演",0,80,ticks,P.volts,set,set);
      test.prepend(voltage.parentElement);
      function set(t){ticks=t;redraw();}
      const allowTest=!ask&&(s.stage==="investigate"||mode==="stop"&&s.stage==="measure");
      const acts=row(tool,"th-wrap");
      const action=main(acts,"","test-turns",()=>{
        if(draft&&values.includes(null)){
          toggle.click();
          scene.querySelector(".th-guess-rail.unset input")?.focus();
          return;
        }
        if(draft)commit("sketchTurns",...values);
        if(allowTest){
          if(s.stage==="investigate")commit("setLamp","blue");
          commit(s.stage==="measure"?"prepareMeasurement":"setVoltage",ticks);
        }
        tool.close();paint();
        const next=c.root.querySelector('[data-th="pulse"]:not(:disabled)');
        if(allowTest&&next)next.focus();
        if(ask==="draw")c.root.querySelector('[data-th="class-pencil"]')?.focus();
      });
      function redraw(){
        const map=P.turnMap(s,values[0]??0,values[1]??0,ticks);
        plots.forEach((draw,i)=>draw(map[i]));
        const pair=key=>map.map((r,i)=>r.name+" "+signal(key==="seen"||values[i]!==null?r[key]:null)).join("   ");
        expected.textContent="推演"+"　"+pair("signal");
        actual.textContent=map[0].seen===null?"尚未量測":"實測"+"　"+pair("seen");
        if(!planner.hidden)plan();
        const markFirst=draft&&values.includes(null);
        action.disabled=planner.hidden&&markFirst;
        action.textContent=markFirst?(planner.hidden?"請先標記 A、B 兩管":"回去標記兩管的位置"):ask==="draw"?"保留全班的猜想":draft?"保留預測，設定藍光 "+P.volts(ticks):
          allowTest?"設定藍光 "+P.volts(ticks):"回到實驗";
      }
      const math=el("details",tool,"th-sketch-math");
      el("summary",math,"","為什麼能從位置推演電表？");
      tell(math,"均勻電場中，電子走完板距的 x%，會失去 0.80 × x/100 eV。若在該處折返，這就是它原來的動能。動能恰好用完時，電表仍指零。");
      tell(math,"推演只用 460 nm、1× 的藍光。設定好電壓後，再按閃光量一次。");
      tell(math,"每種畫法都各選 A、B 的一個刻度。若兩張圖在這個電壓下至少有一管預測不同，就能分辨。這裡只比較能分辨幾對圖，格數不代表機率。");
      redraw();tool.showModal();
    }
    function offerSketch(){
      const pinned=s.sketch;
      const open=btn(below,"",sketchMap,"th-sketch-invite","turn-map");
      const name=el("strong",open,"",s.canSketch&&!pinned?"先猜猜電子飛了多遠":pinned?"核對最初的預測":"讀數能排除哪些位置？");
      el("small",open);
      el("span",open,"","↗").setAttribute("aria-hidden","true");
      const text=name.nextElementSibling;
      if(!pinned) {
        text.textContent=s.canSketch?"畫出猜想，再用一次閃光檢驗":"畫出第一束光下的可能路徑";
        return;
      }
      const map=P.turnMap(s,...pinned,0);
      const conflicts=map.filter(r=>r.conflict!==null);
      if(conflicts.length){
        text.textContent=conflicts.map(r=>r.name+" · "+"第 "+(r.conflict+1)+" 筆排除這個位置").join("　");
      }else{
        text.textContent=(s.canSketch?"預測":"目前相符")+"　A "+markText(pinned[0])+"　B "+markText(pinned[1]);
      }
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
        reading(fromSetting(state),ask?{}:{voltage:value=>run("slideBrake",Math.round(value*100))});
      };
      update(s);
      if(ask==="meters"){
        const reveal=main(controls,"電表能確定什麼？","class-zero-fact",()=>{
          const hidden=reveal.getAttribute("aria-expanded")==="true";
          reveal.setAttribute("aria-expanded",String(!hidden));
          reveal.textContent=hidden?"電表能確定什麼？":"暫時收起說明";
          reply(hidden?"先說出預測，再開啟說明。":"它只記錄有沒有電子抵達另一端。單看這兩個零，還無法判定電子是否曾經離開金屬。",hidden?"":"good");
        });
        reveal.setAttribute("aria-expanded","false");
        reply("先說出預測，再開啟說明。");
        return;
      }
      if((ask==="draw"||ask==="zero")&&s.sketch){
        const panel=el("div",controls,"th-chalk");
        el("strong",panel,"","原來的猜想");
        for(const [i,mark] of s.sketch.entries()){
          const track=el("div",panel);
          el("b",track,"",i?"B":"A");
          const groove=el("span",track);
          groove.style.setProperty("--reach",mark+"%");
          el("em",track,"",markText(mark));
        }
      }
      if(ask==="draw"){
        main(controls,s.sketch?"修改全班的猜想":"畫出兩管的猜想","class-pencil",sketchMap);
        reply(s.sketch?"選下一問，用 0 V 檢驗這幅圖。":"先比較小組的想法，再選一組畫到投影上。");
        return;
      }
      if(ask==="zero"&&!explain){
        main(controls,"在 0 V 閃光一次","pulse",()=>run("pulse"));
        reply("尚未閃光。兩支電表的空格都不能當成零。");
        return;
      }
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
        // The next step is to compare two measured pulses. No more
        // prompting the class to take a measurement that is already done.
        const classroom=ask==="zero";
        if(classroom)prompt.replaceChildren();
        const pairs=el("div",classroom?prompt:below,"th-samples");
        for(const sample of s.controlPair){
          const tick=sample.setting.ticks;
          const b=pill(pairs,P.volts(tick)+"　A "+signal(sample.a)+"　B "+signal(sample.b),
            s.dial.ticks===tick,()=>run("replay",tick),"replay-"+tick);
          b.classList.add("th-sample");
          if(classroom){
            b.replaceChildren();
            el("strong",b,"",P.volts(tick));
            el("span",b,"","A "+signal(sample.a)+"　B "+signal(sample.b));
          }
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
    function switchTest(showWires){
      ui.wires=showWires;paint();
      const focus=showWires?pane.querySelector(".th-wire-plug"):controls.querySelector("[data-th]");
      focus?.focus({preventScroll:true});
      // A short display can leave the first jack under the sticky header
      // when a link below the tubes replaces a much taller lesson.
      if(c.stage.getBoundingClientRect().top<74)
        c.stage.scrollIntoView({block:"start",behavior:"instant"});
    }
    function wiring(){
      c.stage.classList.add("th-wires");
      const ticks=ui.wireTicks===0?0:80,crossed=!!ui.wireCross,quiet=s.quietMeter;
      const direct=s.controlPair.find(t=>t.setting.ticks===ticks);
      const result=s.leadTests.find(t=>t.ticks===ticks),current=crossed?result:direct;
      const other=ticks===0?80:0,hasOther=s.leadTests.some(t=>t.ticks===other);
      const state=v=>v===undefined?"未量測":signal(v);
      const swap=()=>{
        ui.wireCross=!crossed;
        paint();
      };
      title("電表能收到另一管的訊號嗎？","交換訊號線",
        "藍光維持 460 nm，光子率固定。選一個煞車電壓，交換電表的訊號線，再照一次。");
      const zone=c.drawing(true);
      const m=row(controls,"th-wrap");
      for(const value of [80,0]){
        pill(m,P.volts(value),ticks===value,()=>{ui.wireTicks=value;paint();},"wire-"+value);
      }
      const svg=(tag,parent,attrs={},text)=>{
        const v=document.createElementNS("http://www.w3.org/2000/svg",tag);
        for(const [k,t] of Object.entries(attrs))v.setAttribute(k,String(t));
        if(text!=null)v.textContent=text;
        parent.append(v);return v;
      };
      const board=svg("svg",zone,{"class":"th-wire-board",viewBox:"0 0 436 262",role:"group",
        "aria-label":crossed?"交叉接線，A 管接 B 表，B 管接 A 表。":"直接接線，A 管接 A 表，B 管接 B 表。"});
      const marker=(g,x,y,r,fill,stroke,width=2)=>svg("circle",g,{cx:x,cy:y,r,fill,stroke,"stroke-width":width});
      const text=(x,y,label,size=21,color="#f3f8ff")=>svg("text",board,{x,y,"text-anchor":"middle",
        "font-size":size,"font-weight":"650",fill:color},label);
      const colors=["#65ebd1","#ffbf70"],ink="#0e1a29",name=["A","B"],y=[92,206],end=316;
      text(65,34,"管端輸出",19,"#c2d8eb");text(363,34,"電表",19,"#c2d8eb");
      text(216,34,P.volts(ticks),21);
      const lenses=[],cords=[],plugs=[];
      for(let i=0;i<2;i++){
        const hue=colors[i],on=current?.[i?"b":"a"];
        svg("rect",board,{x:58,y:y[i]-25,width:47,height:50,rx:6,fill:"#263e53",stroke:"#95a8b7","stroke-width":1.75});
        svg("rect",board,{x:59,y:y[i]-18,width:44,height:36,rx:5,fill:"#0a1824"});
        for(const dy of [-20,20])for(const x of [64,99])marker(board,x,y[i]+dy,2,"#d1dee6","none");
        marker(board,end,y[i],19,ink,"#bad0df",3);
        marker(board,end,y[i],8,"#03070c","#57758a");
        text(31,y[i]+7,name[i],26);
        text(389,y[i]-34,name[i],20);
        const dial=marker(board,389,y[i],24,on?"#76f1da":ink,on?"white":"#ccdeed");
        if(!current)dial.setAttribute("stroke-dasharray","4 4");
        const value=text(389,y[i]+7,on==null?"…":on?"✓":"0",on?27:22,on?ink:"#effaff");
        lenses.push([dial,value]);
      }
      // A gap at the crossover keeps the two independent conductors legible.
      for(let i=0;i<2;i++){
        const q=crossed?1-i:i,hue=colors[i],p=svg("g",board,{"aria-hidden":"true"});
        const path=(width,color,extra={})=>svg("path",p,{fill:"none",stroke:color,"stroke-width":width,
          "stroke-linecap":"round",...extra});
        const lines=[path(21,ink),path(12,hue),path(4,i?"#794410":"#117568",i?{"stroke-dasharray":"8 9"}:{})];
        marker(p,80,y[i],12,"#243643",hue,3);
        svg("path",p,{d:"M75 "+(y[i]+5)+" l10 -10",stroke:"#c5d3db","stroke-width":3,"stroke-linecap":"round"});
        const reset=(x=end,b=y[q])=>{
          const k=Math.abs(b-y[i])<20?31:9,d=(x-80)*.43;
          for(const t of lines)t.setAttribute("d","M80 "+y[i]+" C"+(80+d)+" "+(y[i]+k)+" "+(x-d)+" "+(b+k)+" "+x+" "+b);
        };
        reset();cords.push({p,reset});
      }
      for(let i=0;i<2;i++){
        const q=crossed?1-i:i,hue=colors[i],plug=svg("g",board,{role:"button",tabindex:"0",
          "data-th":"wire-plug-"+i,"aria-label":name[i]+" · "+(crossed?"接回同名電表":"接到另一支電表"),
          "class":"th-wire-plug"});
        marker(plug,0,0,33,"transparent","none");
        svg("rect",plug,{x:-35,y:-10,width:36,height:20,rx:5,fill:hue,stroke:ink,"stroke-width":3});
        for(const x of [-30,-25,-20])svg("path",plug,{d:"M"+x+" -6v12",stroke:ink,"stroke-width":2});
        marker(plug,0,0,17,hue,"#0a1823",3);
        marker(plug,0,0,10,ink,hue,2);
        marker(plug,0,0,4,"white","none");
        const move=(x=end,b=y[q])=>{
          plug.setAttribute("transform","translate("+x+" "+b+")");
          cords[i].reset(x,b);
        };
        move();plugs.push(plug);
        let drag=null;
        const position=e=>{
          const m=board.getScreenCTM();
          return m?new DOMPoint(e.clientX,e.clientY).matrixTransform(m.inverse()):null;
        };
        const clear=()=>{
          drag=null;move();
          plugs[1-i].setAttribute("transform","translate("+end+" "+y[1-q]+")");cords[1-i].reset();
          for(const group of lenses)for(const v of group)v.removeAttribute("opacity");
          board.removeAttribute("data-dragging");
        };
        const stop=(e,drop=false)=>{
          if(drag!==e.pointerId)return;
          const to=drop&&position(e);
          clear();
          if(to&&Math.hypot(to.x-end,to.y-y[1-q])<=38)swap();
        };
        plug.onpointerdown=e=>{
          if(e.button!==0||!e.isPrimary||board.hasAttribute("data-dragging"))return;
          e.preventDefault();
          plug.focus({preventScroll:true});
          drag=e.pointerId;plug.setPointerCapture(drag);
          board.dataset.dragging=String(i);
          plugs[1-i].setAttribute("transform","translate("+(end-63)+" "+y[1-q]+")");
          cords[1-i].reset(end-63,y[1-q]);
          board.insertBefore(cords[i].p,plugs[0]);
          for(const group of lenses)for(const v of group)v.setAttribute("opacity",".33");
        };
        plug.onpointermove=e=>{
          if(drag!==e.pointerId)return;
          const t=position(e);
          if(t)move(Math.max(137,Math.min(end+8,t.x)),Math.max(55,Math.min(240,t.y)));
        };
        plug.onpointerup=e=>stop(e,true);
        plug.onpointercancel=plug.onlostpointercapture=e=>stop(e);
        plug.onblur=()=>{if(drag!==null)clear();};
        plug.onkeydown=e=>{
          if(e.key==="Escape"&&drag!==null){
            e.preventDefault();e.stopPropagation();
            const id=drag;clear();
            if(plug.hasPointerCapture(id))plug.releasePointerCapture(id);
            return;
          }
          if((e.key==="Enter"||e.key===" ")&&!e.repeat){e.preventDefault();swap();}
        };
        // Assistive technology may invoke a graphics button without a pointer.
        plug.onclick=e=>{if(e.detail===0&&!e.pointerType)swap();};
      }
      stamp.dataset.reading=current?"measured":"pending";
      const table=el("table",below,"th-wire-values");
      table.setAttribute("aria-label","交換訊號線"+" · "+P.volts(ticks));
      const tr=el("tr",el("thead",table));
      for(const t of ["接線","電表 A","電表 B"])el("th",tr,"",t).scope="col";
      const body=el("tbody",table);
      for(const [kind,data,active] of [["直接",direct,!crossed],["交叉",result,crossed]]){
        const row=el("tr",body,active?"th-wire-on":"");
        if(active)row.setAttribute("aria-current","true");
        el("th",row,"",kind).scope="row";
        for(const k of ["a","b"])el("td",row,"",state(data?.[k]));
      }
      const wires=bar(below);
      if(crossed)btn(wires,"接回原來的電表",swap,"","wire-swap");
      tell(wires,"拖曳任一插頭到另一支電表，兩條線會同時換位。");
      if(crossed&&!result){
        main(controls,"讓兩管同時受光","wire-pulse",()=>run("crossLeads",ticks));
      }else if(!crossed){
        main(controls,"交換兩個插頭","wire-pulse",swap);
      }else{
        btn(controls,hasOther?"比較另一個電壓":"試試另一個電壓",()=>{ui.wireTicks=other;paint();},"","wire-pulse");
      }
      if(result?.[quiet.toLowerCase()])reply("電表 "+quiet+" 接到另一管就亮了。原來的零讀數，還能用電表完全失靈來解釋嗎？","good");
      else if(!crossed&&!result)reply("把煞車調到 0 V 時，電表 "+quiet+" 仍是零。換另一管來測試這支電表。");
      else if(!result)reply("還沒有這組讀數。電壓不變，這次哪支電表會亮？");
      else reply("兩種接法都是零。只看這組讀數還不能排除電表故障，請對照 0 V 的結果。");
      btn(controls,"回到換光源的實驗",()=>switchTest(false),"th-quiet","wire-open");
    }
    function arrival(){
      if(ui.wires&&s.quietMeter&&!ask)return wiring();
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
      for(const key of ask==="rate"?["blue","bright"]:ask==="uv"?["blue","ultraviolet"]:["blue","bright","ultraviolet"]){
        const a=P.lampControl(s,key);
        const b=pill(group,bulb[key]+" · "+P.lamps[key].nm+" nm",key===lamp,()=>{
          if(!a)commit("checkMeters",key);
          ui.lamp=key;ui.progress=100;paint();
        },"flash-"+key);
        el("span",b,"",a?"A "+signal(a.a)+"　 B "+signal(a.b):"閃光 →");
        b.disabled=key==="ultraviolet"&&!bright&&ask!=="uv";
      }
      if(!ask&&s.quietMeter){
        btn(extra,"不換光源，試著交換訊號線",()=>switchTest(true),"","wire-open");
      }
      if(ask==="rate"){
        if(bright)reply("每秒的光子數不同。只憑這兩組電表讀數，無法算出逸出的電子數量。","good");
        return;
      }
      if(ask==="uv"&&!uv)return;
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
      const deck=el("div",below,"th-pass-deck");
      const recorded=el("div",deck,"th-pass-record");
      const legend=el("div",recorded,"th-pass-legend");
      el("b",legend,"","感測時刻 · 共用時鐘");
      el("span",legend,"","實心表示已觸發");
      const stats=row(recorded,"th-stats");
      // Lanes and hand share one box, so equal times line up exactly. The
      // stats beside it stay the readout for a screen reader.
      const clock=el("div",deck,"th-pass-clock");
      clock.setAttribute("aria-hidden","true");
      const axis=el("div",clock,"th-pass-axis");
      const lanes=["A","B"].map((name,i)=>{
        const lane=el("div",axis,"th-pass-lane");
        el("b",lane,"",name);
        // A passes once. B passes twice, touches once, or never arrives.
        return {lane,marks:Array.from({length:i+1},()=>el("i",lane,"th-pass-mark"))};
      });
      const hand=el("span",axis,"th-pass-hand");
      const ends=el("div",clock,"th-pass-ends");
      el("span",ends,"","0%");el("span",ends,"","100%");
      const cells=[0,1].map(i=>stat(stats,(i?"B　":"A　")+P.volts(i?pair.high:pair.low),""));
      const data=el("div",below,"th-readings"), tip=tell(below,"");
      const fly=P.compare(pair,time);
      const setProbe=v=>{ui.probe=Math.max(.01,Math.min(1,v));};
      function update(v,t){
        const a=P.compare(pair,t);
        const gate=P.gate(pair,v);
        if(!a||!gate)return;
        hand.style.setProperty("--pass",a.time*100+"%");
        for(let i=0;i<2;i++) {
          const r=gate.rows[i];
          const {lane,marks}=lanes[i];
          lane.classList.toggle("double-pass",r.times.length===2);
          marks.forEach((mark,n)=>{
            const at=r.times[n];
            mark.hidden=at===undefined;
            if(mark.hidden)return;
            // Keep close times on the same clock. The return path sits lower.
            mark.style.setProperty("--pass",at*100+"%");
            mark.classList.toggle("touch",r.reading.kind==="tangent");
            // The slack only absorbs rounding, far below one clock step.
            mark.classList.toggle("done",a.time>=at-1e-9);
          });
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
    if(!ask&&(mode==="dark"||mode==="trace"||mode==="stop"))offerSketch();
    tableNotes();
  }
  window.ThresholdDark=render;
})();
