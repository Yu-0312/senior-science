/* The calibrated drawing and the solid share one state. Orbiting the
   camera never records a trial. Rails and pads edit a single setting
   or a pair of coordinates. A switch advances to its next position. */
(function(kit){
  "use strict";
  const F=kit.fieldwork,B=kit.spatial;
  const equipmentNotes=new Map([
    ["ohms","左右の端子をドラッグして負荷を変えます。横は端子電圧、縦は電流です。測定時、金色の枠は面積を保って A から B へ移動します。"],
    ["rlc-resonance","コイルとコンデンサーのつまみを動かし、上下の成分を見比べます。右の目盛りは左の 2 倍の電圧を表します。"],
    ["bode-low-pass","上のダイヤルで遮断周波数、下のつまみで遅延を変えます。上段が高周波、下段が 250 Hz です。灰色が入力で、横幅はどちらも 4 ms です。"],
    ["geiger-statistics","青いつまみで 5 個のパルスを一緒に動かします。下の連動するつまみで金色の窓幅を変えます。測定時、右の 5 個のランプのうち緑が同時計数です。"],
    ["nuclear-chain-reaction","円盤の 2 本のレバーを回します。赤い区画のピンは 0 本、青い区画は 2 本です。中央の光点は初期数、3 本の筒は各世代で全て途絶える確率を表します。"]
  ]);
  F.instrument=function({ui,lab,info,v,spec,apparatus,control,figure,fields,magnify,
                         gesture,player,grab,blocked,redraw,commitURL,cycle}){
    const module=F.path(kit.cases.get(lab.id),info.topic);
    if(!F.hasSpace(lab.id))return null;
    const {el,button,root}=ui;
    const id="field-"+lab.id;
    let open=false,both=false,failed=false;
    const tab=button(control,"chip field-model","3D",()=>{
      if(!blocked())volume.toggle(!open);
    },"field-model");
    tab.title="立体装置";
    tab.setAttribute("aria-label",tab.textContent+" · "+tab.title);
    magnify.before(tab);
    const controls=new Map(spec.axes.map((axis,i)=>[
      "a"+i,{label:axis.label,kind:"drag",apply:true,index:i}
    ]));
    let current=F.initial(spec);
    function interact(c,part){
      if(blocked()||c.index==null)return;
      if(part&&!part.kind){
        cycle(c.index);
        return;
      }
      const input=fields[c.index];
      input.focus({preventScroll:true});
      input.scrollIntoView({block:"nearest",inline:"nearest"});
    }
    const volume=B.mount({
      root,work:apparatus,bench:figure,bar:control,el,button,grab,interact,
      spec:{id,title:lab.title,volume:true},
      custom:{
        tab,module:"js/missions/field-"+module+"-solids.js",
        marker(i,part,direct){
          if(part.kind)return part.label;
          const j=controls.get(part.key).index;
          // Long localized switch names should take a second line, leaving
          // room beside the part for the other half of a bridge or circuit.
          return part.label+"\n"+spec.axes[j].steps[current[j]].text;
        },
        decorate(button,i,part){
          if(part.kind){
            delete button.dataset.switch;
            button.removeAttribute("aria-label");
          }else{
            button.dataset.switch=part.key;
            button.setAttribute("aria-label",button.textContent+" · "+"設定を切り替え");
          }
        },
        moving:()=>player?.playing,
        failure(){failed=true;visibility();},
        visibility(value){
          open=value;failed=false;
          visibility();
          commitURL(value);
        }
      }
    });
    const pair=button(volume.panel.querySelector(".camera-tools"),"chip","2画面",()=>{
      if(!blocked()){both=!both;visibility();}
    },"field-both");
    pair.title="立体装置と平面図を同時に表示";
    volume.views.prepend(volume.label,pair);
    // The controls stay in keyboard order. Reuse the same nodes when a
    // phone turns, so a paired diagram and the user's camera stay in sync.
    const narrow=matchMedia("(max-width:505px)");
    const icons=[
      ["field-initial","M5 7V2 M5 7H10 M5 7a8 8 0 1 1-1 9"],
      ["field-undo","M8 4 3 9l5 5 M3 9h11a6 6 0 0 1 0 12h-2"],
      ["field-redo","M16 4l5 5-5 5 M21 9H10a6 6 0 0 0 0 12h2"]
    ];
    for(const [action,d] of icons){
      const b=control.querySelector('[data-action="'+action+'"]');
      const text=b.textContent;
      b.title=text;
      const icon=document.createElementNS("http://www.w3.org/2000/svg","svg");
      icon.setAttribute("viewBox","0 0 24 24");
      icon.setAttribute("aria-hidden","true");
      icon.classList.add("field-history");
      const path=document.createElementNS(icon.namespaceURI,"path");
      path.setAttribute("d",d);
      icon.append(path);b.append(icon);
    }
    function toolbar(){
      const compact=open&&!failed&&narrow.matches;
      control.classList.toggle("field-short",compact);
      const group=compact?control:volume.views;
      if(pair.parentNode===group)return;
      const old=document.activeElement;
      if(compact)tab.after(volume.label,pair);
      else volume.views.prepend(volume.label,pair);
      if(open&&(old===pair||old===volume.label))old.focus({preventScroll:true});
    }
    narrow.addEventListener("change",toolbar);
    // The mode switch above the drawing also closes the model. Keep the
    // other camera commands together in a single toolbar.
    volume.panel.querySelector("[data-action=volume-close]").hidden=true;
    function visibility(){
      const displaying=open&&!failed;
      const only=displaying&&!both;
      figure.hidden=only;
      magnify.hidden=only;
      pair.disabled=failed;
      toolbar();
      pair.setAttribute("aria-pressed",String(both));
      tab.textContent=open?"2D":"3D";
      tab.title=open?"平面図":"立体装置";
      tab.setAttribute("aria-label",tab.textContent+" · "+tab.title);
      apparatus.classList.toggle("field-dual",displaying&&both);
      redraw();
      if(!only)gesture.textContent=spec.gesture;
      else if(equipmentNotes.has(lab.id))gesture.textContent=equipmentNotes.get(lab.id);
      else if(lab.id==="mass-spec")gesture.textContent="イオン源をタップして電荷を切り替え、矢印の方向に間隔を調整。背景をドラッグして回転、ピンチで拡大縮小。";
      else if(["circuit-sandbox","wheatstone","resistance-vs-temperature"].includes(lab.id))
        gesture.textContent="装置のラベルを押して部品を切り替えます。背景のドラッグで回転、ピンチで拡大縮小。";
      else gesture.textContent="矢印の方向にラベルをドラッグし、タップで微調整。背景をドラッグして回転、ピンチで拡大縮小。";
    }
    return {
      cancel:volume.cancelGrip,
      dispose(){narrow.removeEventListener("change",toolbar);volume.dispose();},
      start(){if(new URLSearchParams(location.search).get("view")==="3d")volume.toggle(true);},
      render(pick,sent,t){
        if(!open||failed)return;
        current=pick;
        const base={v,q:kit.inputs(spec,pick),sent,t};
        volume.update({state:{base,prior:[]},controls,reading:F.label(spec,pick)},false);
      }
    };
  };
})(window.ProbeLab);
