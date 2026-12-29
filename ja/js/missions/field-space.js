/* The calibrated drawing and the solid share one state. Orbiting the
   camera never records a trial. Rails and pads edit a single setting
   or a pair of coordinates. A switch advances to its next position. */
(function(kit){
  "use strict";
  const F=kit.fieldwork,B=kit.spatial;
  const equipmentNotes=new Map([
    ["compass-field","金の杭は導線の位置。青い杭を引くと左右対称に動き、中央からの水平距離が深さを表します。通電して白い観測点と赤い針を比べましょう。"],
    ["density-lab","箱の上の支点を動かすと空きマスが逆方向に動きます。材料棚で11個の総質量を変え、検証して右皿の密閉した箱と比べましょう。"],
    ["dispersion","赤と青の列の輪を引くと対応するリールが変わります。球は実際のパルス、輪は両方を接続した後の予想です。一つのリールが二つの遅れに与える影響を見ましょう。"],
    ["force-time-profile","上下のスライダーで始点と終点を指定。白い取っ手で区間を平行移動できます。手前の白枠は逆順で力を加えた場合の位置です。橙の線を通る時刻を比べましょう。"],
    ["gas","圧力計下の青い補正ダイヤルを回し、左のヒーターで温度を調節。白針は元の値、赤針は測定時に選んだずれを差し引いた値です。緑線は圧力の上限です。"],
    ["heat-engine-principle","ピストンの上限と高圧を設定し、下のはずみ車の取っ手で回転方向を選びます。金色の矢印に注目し、ピストンの上昇時と下降時の圧力を比べましょう。"],
    ["lens-focal-measurement","手前の針台と針先を動かします。左側の2つの丸窓は高い視点と今の視点を表します。検証して金の点が十字からどの方向にずれるかを確かめます。"],
    ["lorentz","下板の電位と磁場を決めたら、右下の連動スイッチを動かします。両方の場を逆にしても直進する粒子は変わりません。もう一方の力を調べます。"],
    ["mass-energy","右側のエネルギー尺を伸ばし、左の方位環を回します。合成後は水平のpcと鉛直のMc²を見比べます。二乗和は全エネルギーの二乗です。"],
    ["mutual-induction","白い玉で二つの巻き数の合計を保ったまま配分を変えます。個別の端を引くと合計も変化します。Bの接続は両方の計器に影響します。"],
    ["power-lab","ドラムを替え、目盛りのあるレールで車両を動かします。距離は1秒間に巻き取る長さ。二つの計器で必要なトルクと角速度を確かめよう。"],
    ["pulley-system","白い取っ手は軸と二つのフックを一緒に動かし、緑の取っ手は軸の設定だけを変えます。青いフックは左右のロープの配分を変えます。"],
    ["resistors","レールでクリップを動かし、電圧を決めましょう。目盛りは共通で、白い横棒は予熱時の電力、金の線は1枚あたりの上限です。"],
    ["satellite-orbit","手前の青いレールで半径を決め、地球の周りで衛星を動かして方位を設定。最前列の白枠は予約時刻です。通過の記録を見て、途中に余分な通過がないかも確かめましょう。"],
    ["sound-vacuum","板の上で衝突点を動かします。手前の両端で測った距離を示す弧が、どちらも点を通るか確かめましょう。奥のセンサーを直接引き上げ、遅い方を切り離します。"],
    ["terminal-velocity","下のピストンで体積、青いタイマーで時間を調節。白い輪が出たら金色の球を斜線に沿って動かし、流量を保って変位を比べましょう。"],
    ["torsion-pendulum","1枚目の針を回し、位相円の金の玉で2枚目の角度と向きを一緒に記録。縦の線は同じ角度を通る2つの時刻を結びます。"],
    ["vertical-circle","円弧上の金色の点を動かし、糸を切る位置を選びます。下のばねを左に押すと、蓄えたエネルギーで最下点の初速が決まります。水色の矢印は糸を切るときの速度です。"],
    ["wind-turbine","台の金色の針を回します。右側の棒は左から順に三つの風の出力。最も高い棒に金の玉が出たら、動かすと羽根が変わり、他の棒も連動します。白線が上限です。"],
    ["wire-resistivity","出口の白い輪を引き、ローラー間隔と断面を見ましょう。外周は加工前の太さ、内側の円は伸ばした後の太さです。温度は赤い柱で設定します。"],
    ["ohms","左右の端子をドラッグして負荷を変えます。横は端子電圧、縦は電流です。測定時、金色の枠は面積を保って A から B へ移動します。"],
    ["rlc-resonance","コイルとコンデンサーのつまみを動かし、上下の成分を見比べます。右の目盛りは左の 2 倍の電圧を表します。"],
    ["bode-low-pass","上のつまみで遮断周波数、下のスライダーで遅延を調整。上は高周波、下は 250 Hz。灰色はフィルターのみ、色線はさらに遅延を加えた波形です。各画面は 4 ms、カーソルは遅延時間だけ進みます。"],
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
