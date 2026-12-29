/* The calibrated drawing and the solid share one state. Orbiting the
   camera never records a trial. Rails and pads edit a single setting
   or a pair of coordinates. A switch advances to its next position. */
(function(kit){
  "use strict";
  const F=kit.fieldwork,B=kit.spatial;
  const equipmentNotes=new Map([
    ["ohms","拖動兩組黃銅插座的接頭改變負載。橫向讀端電壓，縱向讀電流。量測時金框保持面積，從 A 移到 B。"],
    ["rlc-resonance","移動下方線圈和電容旁的滑桿。比較兩板向上和向下的分量，右板每格代表左板的兩倍電壓。"],
    ["bode-low-pass","轉動上方旋鈕選截止頻率，拖下方滑桿調延遲。上屏顯示高頻，下屏顯示 250 Hz，灰線是輸入，兩屏都顯示 4 ms。"],
    ["geiger-statistics","拖藍色滑塊同時移動五個脈衝。下方兩爪連動，調整金色符合窗。量測時看右側五盞燈，綠燈代表符合。"],
    ["nuclear-chain-reaction","沿圓盤轉動兩支把手，紅區沒有釘，藍區有兩根。中央亮點是起始數。三根管子依序顯示各代全空的機率。"]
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
    tab.title="立體器材";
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
            button.setAttribute("aria-label",button.textContent+" · "+"切換設定");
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
    const pair=button(volume.panel.querySelector(".camera-tools"),"chip","雙圖",()=>{
      if(!blocked()){both=!both;visibility();}
    },"field-both");
    pair.title="同時顯示立體器材與平面圖";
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
      tab.title=open?"平面圖":"立體器材";
      tab.setAttribute("aria-label",tab.textContent+" · "+tab.title);
      apparatus.classList.toggle("field-dual",displaying&&both);
      redraw();
      if(!only)gesture.textContent=spec.gesture;
      else if(equipmentNotes.has(lab.id))gesture.textContent=equipmentNotes.get(lab.id);
      else if(lab.id==="mass-spec")gesture.textContent="點離子源切換電荷，順著箭頭調整間距。拖曳背景旋轉，雙指縮放。";
      else if(["circuit-sandbox","wheatstone","resistance-vs-temperature"].includes(lab.id))
        gesture.textContent="點器材上的標示輪換元件。拖曳背景旋轉，雙指縮放。";
      else gesture.textContent="順著箭頭拖動標示，點一下可微調。拖曳背景旋轉，雙指縮放。";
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
