/* The calibrated drawing and the solid share one state. Orbiting the
   camera never records a trial. Rails and pads edit a single setting
   or a pair of coordinates. A switch advances to its next position. */
(function(kit){
  "use strict";
  const F=kit.fieldwork,B=kit.spatial;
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
          if(part.kind)return part.label+(direct?" ↔":"");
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
    // The mode switch above the drawing also closes the model. Keep the
    // other camera commands together in a single toolbar.
    volume.panel.querySelector("[data-action=volume-close]").hidden=true;
    function visibility(){
      const displaying=open&&!failed;
      const only=displaying&&!both;
      figure.hidden=only;
      magnify.hidden=only;
      pair.disabled=failed;
      pair.setAttribute("aria-pressed",String(both));
      tab.textContent=open?"2D":"3D";
      tab.title=open?"平面図":"立体装置";
      tab.setAttribute("aria-label",tab.textContent+" · "+tab.title);
      apparatus.classList.toggle("field-dual",displaying&&both);
      redraw();
      if(!only)gesture.textContent=spec.gesture;
      else if(lab.id==="mass-spec")gesture.textContent="イオン源を押して電荷を変え、↔ を動かして間隔を調整します。背景のドラッグで回転、ピンチで拡大縮小。";
      else if(["circuit-sandbox","wheatstone","resistance-vs-temperature"].includes(lab.id))
        gesture.textContent="装置のラベルを押して部品を切り替えます。背景のドラッグで回転、ピンチで拡大縮小。";
      else gesture.textContent="↔ をドラッグして調整、ラベルで微調整。背景をドラッグして回転、2本指で拡大縮小。";
    }
    return {
      cancel:volume.cancelGrip,dispose:volume.dispose,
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
