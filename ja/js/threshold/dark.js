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
    const markText=x=>x===null?"未選択":x===0?"出発点のまま":x+"%";
    function limitText({lower,upper}) {
      if(upper===0)return markText(0);
      return lower===null?"0% ≤ x ≤ "+upper+"%":lower+"% < x ≤ "+upper+"%";
    }
    function sketchMap() {
      const draft=s.canSketch;
      const values=s.sketch?.slice()||[null,null];
      const tool=c.overlay(draft?"管の中を予想する":"どこまで進んだと考えられる？");
      tool.classList.add("th-turnmap");
      const explainMap=tell(tool,draft?
        "両方の電流計がゼロです。光点を動かして、最初の青い光で電子がどこまで進んだか予想してください。動いていないと思ったら「出発点」を選びます。":
        s.sketch?"金色の印が最初の予想です。光点を動かして別の位置も試せます。緑の範囲を押すと、その根拠となる 1× の青色光での測定値がわかります。":
        "最初の予想は未記入です。光点を動かして試せます。緑の範囲を押すと、1× の青色光での測定記録を確認できます。");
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
        el("span",header,"",name+" · "+"最初の照射での位置");
        el("span",header,"",span===100?"全体":100/span+"× "+"拡大");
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
        el("p",detail,"",upper===0?"0 V でも表示はゼロです。測定結果に合うのは、元の電極の位置だけです。":
          lower===null?"元の電極の位置も候補です。塗りつぶした点は範囲に含みます。":"信号があれば白抜きの点を超えた位置です。表示がゼロなら塗りつぶした点も含みます。");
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
        const left=btn(legend,"出発点",()=>place(0),"","plate-"+name);
        left.setAttribute("aria-label",name+" · "+"出発点のまま");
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
        knob.setAttribute("aria-label",name+" · "+"電子の到達位置");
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
          value.textContent=(draft||v===null?"":"予想"+" ")+markText(v);
          left.setAttribute("aria-pressed",String(v===0));
          knob.setAttribute("aria-valuetext",markText(v));
          slot.classList.toggle("unset",v===null);
          focus.style.width=(v??0)+"%";
          band.style.left=(result.lower??0)+"%";
          band.style.right=(100-result.upper)+"%";
          band.classList.toggle("open",result.lower!==null);
          if(!draft){
            range.textContent=limitText(result);
            range.setAttribute("aria-label",name+" · "+"測定結果からわかる範囲を開く"+" · "+limitText(result));
            indicate(v);
          }
          proof.hidden=draft||v===null;
          proof.classList.toggle("contradicted",result.conflict!==null);
          proof.replaceChildren();
          if(s.sketch)el("span",proof,"","最初の予想"+" "+markText(s.sketch[i]));
          el("span",proof,"",result.conflict===null?"測定と一致":"第 "+(result.conflict+1)+" 回の測定と不一致");
        };
      });
      const scale=row(scene,"th-split");
      el("span",scale,"","0%");el("span",scale,"","50%");el("span",scale,"","100%");
      const planner=el("div",tool,"th-sketch-plate th-plan-plate");
      planner.hidden=true;
      const heading=tool.querySelector("h2");
      const intro=explainMap.textContent,firstTitle=heading.textContent;
      let held=null,help=false;
      const toggle=btn(label,"電圧を選ぶ",()=>{
        const opening=planner.hidden;
        planner.hidden=!opening;scene.hidden=opening;
        heading.textContent=opening?"どの電圧なら区別できる？":firstTitle;
        toggle.textContent=opening?"位置の図に戻る":"電圧を選ぶ";
        toggle.setAttribute("aria-expanded",String(opening));
        explainMap.textContent=opening?
          "電圧を変えて、候補の位置を二つのグループに分けましょう。信号が出たときと出なかったとき、それぞれどの候補を除けますか？":intro;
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
          dark.textContent="ゼロ"+" "+off+" "+"か所";
          lit.textContent="信号あり"+" "+on+" "+"か所";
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
      const hint=btn(choices,"ヒント",()=>{help=!help;redraw();},"","guide-test");
      function plan(){
        const result=P.planVoltage(s,...values,ticks,held);
        groups.forEach((render,i)=>render(result.rows[i]));
        conclusion.textContent=result.resolved?"今の電圧目盛りではこれ以上絞れません":
          result.measured?"この電圧は測定済みです":result.optimal?"最も多くの図の組を区別できる電圧です":
          result.useful?"異なる予想を見分けられる電圧です":"どの予想でも同じ結果になります";
        conclusion.classList.toggle("level",result.optimal);
        lock.textContent=held===null?"この電圧を固定":"固定を解除"+" "+P.volts(held);
        lock.setAttribute("aria-pressed",String(held!==null));
        lock.hidden=result.resolved;
        hint.hidden=!result.direction;
        hint.setAttribute("aria-pressed",String(help));
        const change=result.compared;
        delta.textContent=result.resolved?(result.rows.some(r=>r.lo<r.hi)?
          "どの電圧でも同じ結果になる位置が複数残っています。":"両方とも目盛りは一つに絞れました。実際の位置は目盛りの間かもしれません。"):
          help && result.direction ? (result.direction>0?"電圧を上げて、両グループの候補の数を比べましょう。":"電圧を下げて、両グループの候補の数を比べましょう。"):
          held===null?"0% から 100% まで 1% 刻みで位置を数えます。":
          held===ticks?"固定しました。電圧を動かして比べましょう。":
          change===0?"どちらの電圧でも区別できる図の組の数は同じです。":
          change>0?"今の電圧のほうが多くの組を区別できます。":"固定した電圧のほうが多くの組を区別できます。";
      }
      const test=el("div",tool,"th-sketch-trial");
      let ticks=s.dial.lamp==="blue"&&s.dial.ticks!==80?s.dial.ticks:0;
      const glance=el("div",test,"th-result-line");
      const expected=el("output",glance);
      const actual=el("div",glance);
      const voltage=dial(test,"turn-volts","460 nm で電圧を変更",0,80,ticks,P.volts,set,set);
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
        expected.textContent="予想"+"　"+pair("signal");
        actual.textContent=map[0].seen===null?"未測定":"実測"+"　"+pair("seen");
        if(!planner.hidden)plan();
        const markFirst=draft&&values.includes(null);
        action.disabled=planner.hidden&&markFirst;
        action.textContent=markFirst?(planner.hidden?"まず A、B の両方に印を付ける":"戻って両方の位置を示す"):ask==="draw"?"クラスの予想を残す":draft?"予想を残し、青い光で "+P.volts(ticks):
          allowTest?"青い光で "+P.volts(ticks):"実験に戻る";
      }
      const math=el("details",tool,"th-sketch-math");
      el("summary",math,"","位置から電流計の反応が分かるのは？");
      tell(math,"一様な電場で電子が極板間の x% 進むと、運動エネルギーは 0.80 × x/100 eV 減ります。そこで折り返すなら、これが元の運動エネルギーです。反対の板でちょうどゼロになる場合も電流計は反応しません。");
      tell(math,"推定には 460 nm、1× の青い光だけを使います。電圧を決めてから、光を当てて測定してください。");
      tell(math,"A と B に一つずつ位置を選んだものを、一つの予想とします。二つの予想で少なくとも一方の管の結果が違えば、この電圧で区別できます。区別できる予想の組数を比較します。目盛りの数は確率を表しません。");
      redraw();tool.showModal();
    }
    function offerSketch(){
      const pinned=s.sketch;
      const open=btn(below,"",sketchMap,"th-sketch-invite","turn-map");
      const name=el("strong",open,"",s.canSketch&&!pinned?"電子はどこまで進んだ？":pinned?"最初の予想と比べる":"測定から除外できる位置は？");
      el("small",open);
      el("span",open,"","↗").setAttribute("aria-hidden","true");
      const text=name.nextElementSibling;
      if(!pinned) {
        text.textContent=s.canSketch?"予想を図に描き、次の光で確かめる":"最初の光での軌道を描く";
        return;
      }
      const map=P.turnMap(s,...pinned,0);
      const conflicts=map.filter(r=>r.conflict!==null);
      if(conflicts.length){
        text.textContent=conflicts.map(r=>r.name+" · "+"第 "+(r.conflict+1)+" 回の測定と不一致").join("　");
      }else{
        text.textContent=(s.canSketch?"予測":"今のところ一致")+"　A "+markText(pinned[0])+"　B "+markText(pinned[1]);
      }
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
        reading(fromSetting(state),ask?{}:{voltage:value=>run("slideBrake",Math.round(value*100))});
      };
      update(s);
      if(ask==="meters"){
        const reveal=main(controls,"表示からわかることは？","class-zero-fact",()=>{
          const hidden=reveal.getAttribute("aria-expanded")==="true";
          reveal.setAttribute("aria-expanded",String(!hidden));
          reveal.textContent=hidden?"表示からわかることは？":"説明を閉じる";
          reply(hidden?"予想を話してから説明を開こう。":"電子が反対側に届いたかどうかだけがわかる。二つのゼロだけでは、電子が金属を離れたかどうかは決められない。",hidden?"":"good");
        });
        reveal.setAttribute("aria-expanded","false");
        reply("予想を話してから説明を開こう。");
        return;
      }
      if((ask==="draw"||ask==="zero")&&s.sketch){
        const panel=el("div",controls,"th-chalk");
        el("strong",panel,"","最初の予想");
        for(const [i,mark] of s.sketch.entries()){
          const track=el("div",panel);
          el("b",track,"",i?"B":"A");
          const groove=el("span",track);
          groove.style.setProperty("--reach",mark+"%");
          el("em",track,"",markText(mark));
        }
      }
      if(ask==="draw"){
        main(controls,s.sketch?"クラスの予想を変える":"両方の予想を描く","class-pencil",sketchMap);
        reply(s.sketch?"次の問いで、この図を 0 V で確かめよう。":"班の考えを比べてから、一つ選んで画面に描こう。");
        return;
      }
      if(ask==="zero"&&!explain){
        main(controls,"0 V で光を当てる","pulse",()=>run("pulse"));
        reply("まだ照射していない。空欄はゼロとは限らない。");
        return;
      }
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
      const state=v=>v===undefined?"未測定":signal(v);
      const swap=()=>{
        ui.wireCross=!crossed;
        paint();
      };
      title("反対側の管からも信号を受け取れますか？","信号線の入れ替え",
        "波長 460 nm の青色光で毎秒の光子数を一定に保ちます。逆電圧を選び、電流計の信号線を入れ替えてからもう一度光を当ててください。");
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
        "aria-label":crossed?"交差。管 A は電流計 B、管 B は電流計 A につながります。":"直結。管 A は電流計 A、管 B は電流計 B につながります。"});
      const marker=(g,x,y,r,fill,stroke,width=2)=>svg("circle",g,{cx:x,cy:y,r,fill,stroke,"stroke-width":width});
      const text=(x,y,label,size=21,color="#f3f8ff")=>svg("text",board,{x,y,"text-anchor":"middle",
        "font-size":size,"font-weight":"650",fill:color},label);
      const colors=["#65ebd1","#ffbf70"],ink="#0e1a29",name=["A","B"],y=[92,206],end=316;
      text(65,34,"管の出力",19,"#c2d8eb");text(363,34,"電流計",19,"#c2d8eb");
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
          "data-th":"wire-plug-"+i,"aria-label":name[i]+" · "+(crossed?"同じ記号の電流計に戻す":"反対側の電流計につなぐ"),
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
      table.setAttribute("aria-label","信号線の入れ替え"+" · "+P.volts(ticks));
      const tr=el("tr",el("thead",table));
      for(const t of ["配線","電流計 A","電流計 B"])el("th",tr,"",t).scope="col";
      const body=el("tbody",table);
      for(const [kind,data,active] of [["直結",direct,!crossed],["交差",result,crossed]]){
        const row=el("tr",body,active?"th-wire-on":"");
        if(active)row.setAttribute("aria-current","true");
        el("th",row,"",kind).scope="row";
        for(const k of ["a","b"])el("td",row,"",state(data?.[k]));
      }
      const wires=bar(below);
      if(crossed)btn(wires,"元の電流計に戻す",swap,"","wire-swap");
      tell(wires,"プラグの片方を反対側の電流計にドラッグすると、両方の接続が入れ替わります。");
      if(crossed&&!result){
        main(controls,"両方の管に同時に光を当てる","wire-pulse",()=>run("crossLeads",ticks));
      }else if(!crossed){
        main(controls,"プラグを入れ替える","wire-pulse",swap);
      }else{
        btn(controls,hasOther?"もう一方の電圧と比較":"もう一方の電圧で試す",()=>{ui.wireTicks=other;paint();},"","wire-pulse");
      }
      if(result?.[quiet.toLowerCase()])reply("電流計 "+quiet+" が反対側の管で反応しました。最初のゼロは電流計がまったく反応しないためだと説明できますか？","good");
      else if(!crossed&&!result)reply("逆電圧を 0 V にしても電流計 "+quiet+" はゼロでした。この電流計を反対側の管で試してください。");
      else if(!result)reply("まだ測定していません。同じ電圧で今度はどの電流計が反応しますか？");
      else reply("どちらの接続でもゼロです。これだけでは故障の可能性が残ります。0 V での結果と比べてください。");
      btn(controls,"光源を替える実験に戻る",()=>switchTest(false),"th-quiet","wire-open");
    }
    function arrival(){
      if(ui.wires&&s.quietMeter&&!ask)return wiring();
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
      for(const key of ask==="rate"?["blue","bright"]:ask==="uv"?["blue","ultraviolet"]:["blue","bright","ultraviolet"]){
        const a=P.lampControl(s,key);
        const b=pill(group,bulb[key]+" · "+P.lamps[key].nm+" nm",key===lamp,()=>{
          if(!a)commit("checkMeters",key);
          ui.lamp=key;ui.progress=100;paint();
        },"flash-"+key);
        el("span",b,"",a?"A "+signal(a.a)+"　 B "+signal(a.b):"照射 →");
        b.disabled=key==="ultraviolet"&&!bright&&ask!=="uv";
      }
      if(!ask&&s.quietMeter){
        btn(extra,"光源を替えずに信号線を入れ替える",()=>switchTest(true),"","wire-open");
      }
      if(ask==="rate"){
        if(bright)reply("毎秒の光子数が異なる。この二組の表示だけでは、飛び出した電子の個数はわからない。","good");
        return;
      }
      if(ask==="uv"&&!uv)return;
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
      const deck=el("div",below,"th-pass-deck");
      const recorded=el("div",deck,"th-pass-record");
      const legend=el("div",recorded,"th-pass-legend");
      el("b",legend,"","検出時刻 · 共通の時計");
      el("span",legend,"","塗りつぶしは検出済み");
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
    if(!ask&&(mode==="dark"||mode==="trace"||mode==="stop"))offerSketch();
    tableNotes();
  }
  window.ThresholdDark=render;
})();
