/* The calibrated drawing and the solid share one state. Orbiting the
   camera never records a trial. Rails and pads edit a single setting
   or a pair of coordinates. A switch advances to its next position. */
(function(kit){
  "use strict";
  const F=kit.fieldwork,B=kit.spatial;
  const equipmentNotes=new Map([
    ["compass-field","金樁標電線位置。拉動藍樁，兩樁會對稱移動，金樁到藍樁的水平距離就是埋深。通電後，比較白色觀測刻記和紅針。"],
    ["density-lab","拖盒面上的支點，空格會沿相反方向移動。材料架改變十一顆的總質量，驗收時和右盤的密封盒比較。"],
    ["dispersion","拉紅、藍兩列的時間環，兩個捲盤會對應調整。小球記下實際脈衝，彩環是兩捲接完後的預測。觀察一捲如何同時改變兩個延遲。"],
    ["force-time-profile","移動上、下滑塊設定首尾。拖白色把手平移整段。軌道前緣的白框同時反向讀取推力，和車比較通過橙線的時機。"],
    ["gas","轉動錶下方的藍色校正輪，沿左側加熱器改變溫度。白針保留原始讀數，紅針在量測時扣除你選的偏差。綠線是壓力上限。"],
    ["heat-engine-principle","設定活塞限位和高壓，拖動下方飛輪把手決定轉向。比較同一圈活塞上升和下降時，金色箭頭表示的壓力差。"],
    ["lens-focal-measurement","滑動前方金針底座，拉動針尖。左側兩個小圓窗分別保留高眼位和目前眼位。驗收時，觀察金點相對十字的位移。"],
    ["lorentz","調整下板電位和磁場後，扳動右下的雙刀開關。即使兩個場都反向，原來直行的粒子仍會直行。實測比較另一束的受力。"],
    ["mass-energy","拉右側能量尺的末端，轉左邊的方位環。合成後看總能量如何分成水平的 pc 和垂直的 Mc²，兩者的平方和固定。"],
    ["mutual-induction","撥兩捲之間的白珠，在總匝數固定時重新分配匝數。拉各自的端頭則會改變總量。兩表都會跟著 B 的接線改變。"],
    ["power-lab","換捲筒後，在刻度軌道上拖動纜車。車程代表一秒捲入的纜索長度，兩條上限表分別檢查所需力矩和角速度。"],
    ["pulley-system","拉白色把手會一起移動輪軸和兩個鉤，綠色只改變輪軸的設定。拉藍鉤可以分配兩側繩長。"],
    ["resistors","沿導軌移動短接夾，再設定電源。兩檔使用相同刻度，白色橫條保留預熱功率，金線是單片的功率上限。"],
    ["satellite-orbit","沿前方藍軌調整半徑，繞地心轉動衛星設定方位。最前方長條上的兩個白框是預約時刻，追蹤後比對過頂記錄，也要注意中間是否多一趟。"],
    ["sound-vacuum","移動板上的撞點。兩條弧從前方兩角按量到的距離畫出，檢查哪一條通過撞點。直接拉起後方的探頭，隔開較晚抵達的一路。"],
    ["terminal-velocity","沿下方活塞調整推入量，藍色計時器決定秒數。圖板上出現白環時，可以沿斜線拖金球，在流量不變時比較位移。"],
    ["torsion-pendulum","轉動第一張的指針，拖相位輪上的金珠，同時記下第二張的角度和轉向。每條垂線連起同一角度的兩個時刻。"],
    ["vertical-circle","沿圓弧移動金色的鬆繩點。往左壓縮下方彈簧，儲存的能量決定最低點初速。球上的青色箭頭顯示離繩速度。"],
    ["wind-turbine","轉底座上的金色指針。右方功率柱從左到右是三陣風，最高柱出現金珠時，拖它可以換葉片，其他柱也會跟著改變。上限由白線標出。"],
    ["wire-resistivity","拖動出線端白環，留意滾輪間隙和截面。外環留下進線粗細，內圓跟著這段材料一起變化。溫度另由紅柱設定。"],
    ["ohms","拖動兩組黃銅插座的接頭改變負載。橫向讀端電壓，縱向讀電流。量測時金框保持面積，從 A 移到 B。"],
    ["rlc-resonance","移動下方線圈和電容旁的滑桿。比較兩板向上和向下的分量，右板每格代表左板的兩倍電壓。"],
    ["bode-low-pass","轉上方旋鈕選截止頻率，拖下方滑桿調延遲。上屏為高頻，下屏為 250 Hz。灰線只經低通，彩線多了延遲。每屏顯示 4 ms，游標走過其中的延遲量。"],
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
