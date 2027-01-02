/* Viewer next to the measuring surface. Changing the viewpoint is independent
   of replay, so a class can move backward in time without losing its camera. */
(function(kit){
  "use strict";
  const B=kit.spatial,resources=new Map(),ja=document.documentElement.lang==="ja";
  // A 200 response can still contain an older file, empty body or a syntax
  // error. Keep network requests shared, but validate each caller's own
  // registration before it can consume a lesson. Retry a bad body outside
  // the versioned cache; ordinary network failures keep the original URL.
  const invalid=new Set();
  function script(path,registered){
    if(!resources.has(path))resources.set(path,new Promise((ok,fail)=>{
      const s=document.createElement("script");
      s.src=path+(invalid.has(path)?"?retry=":"?v=")+window.PhysicsLabSite.build;
      s.onload=ok;
      s.onerror=()=>{resources.delete(path);s.remove();fail(new Error("missing "+path));};
      document.head.append(s);
    }));
    const pending=resources.get(path);
    if(typeof registered!=="function")return pending;
    return pending.then(event=>{
      try{
        if(registered())return event;
        throw Error("unregistered "+path);
      }catch(error){
        if(resources.get(path)===pending){
          resources.delete(path);
          invalid.add(path);
          event?.target?.remove();
        }
        throw error;
      }
    });
  }
  const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
  const side=(x,y,u,v,a,b)=>(u-x)*(b-y)-(v-y)*(a-x);
  const crosses=(x,y,u,v,a,b,c,d)=>side(x,y,u,v,a,b)*side(x,y,u,v,c,d)<0&&
    side(a,b,c,d,x,y)*side(a,b,c,d,u,v)<0;
  function obstructs({ax,ay,cx,cy},{l,r,t,b}){
    return (ax>=l&&ax<=r&&ay>=t&&ay<=b)||crosses(ax,ay,cx,cy,l,t,r,t)||
      crosses(ax,ay,cx,cy,l,t,l,b)||crosses(ax,ay,cx,cy,l,b,r,b)||crosses(ax,ay,cx,cy,r,t,r,b);
  }
  function conflict(a,b){
    if(a.l<b.r+4&&a.r>b.l-4&&a.t<b.b+4&&a.b>b.t-4)return 40000;
    let penalty=crosses(a.ax,a.ay,a.cx,a.cy,b.ax,b.ay,b.cx,b.cy)?2300:0;
    if(obstructs(a,b)||obstructs(b,a))penalty+=730;
    if(a.drag&&b.drag){
      // Two aligned moving parts are read as a pair. Prefer labels in the
      // same order even if the viewer could follow two uncrossed diagonals.
      const dx=b.cx-a.cx,dy=b.cy-a.cy;
      if(Math.abs(dy)<15&&Math.abs(dx)>18&&(b.l+b.r-a.l-a.r)*Math.sign(dx)<24)penalty+=450;
      if(Math.abs(dx)<15&&Math.abs(dy)>18&&(b.t+b.b-a.t-a.b)*Math.sign(dy)<24)penalty+=450;
    }
    return penalty;
  }
  // Score projected silhouettes, then solve the group together. Labels
  // with limited room for a drag get first choice. Trying another order
  // lets a neighbouring part yield its spot without changing keyboard order.
  function layout(targets,w,h,prior,cover,clearLeaders=false){
    const visible=targets.filter(p=>!p.node.hidden);
    if(!visible.length)return [];
    const gap=w<390?16:22;
    for(const p of visible){
      const {i,cx,cy,nw,nh,limits}=p,old=prior[i],choices=p.choices=[];
      // A one-tick turn must not trade places with a neighbouring dial.
      // Relax the tether on a new camera angle or a long displacement.
      const drift=old?Math.hypot(old.cx-cx,old.cy-cy):Infinity;
      const fixed=clearLeaders&&drift<2;
      const follow=old&&p.axis!=null&&old.axis===p.axis&&old.nw===nw&&old.nh===nh&&
        (fixed||drift<Math.min(w,h)*.09);
      const x0=4+nw/2,x1=w-x0,y0=4+nh/2,y1=h-y0;
      const known=new Set();
      function offer(u,v){
        const x=clamp(u,x0,x1),y=clamp(v,y0,y1);
        const key=Math.round(x)+Math.round(y)*8192;
        if(known.has(key))return;
        known.add(key);
        const l=x-nw/2,r=x+nw/2,t=y-nh/2,b=y+nh/2;
        const ax=clamp(cx,l+3,r-3),ay=clamp(cy,t+3,b-3);
        const length=Math.hypot(cx-ax,cy-ay);
        let cost=Math.abs(length-gap)+.012*Math.max(0,length-w*.17)**2;
        if(old&&old.nw===nw&&old.nh===nh){
          const jump=Math.hypot(old.l-l,old.t-t);
          cost+=follow?fixed?Math.min(1550,jump*15):Math.min(1150,jump*6):Math.min(35,.56*jump);
        }
        if(limits){
          const loss=Math.max(0,limits[0]-x,x-limits[2])+Math.max(0,limits[1]-y,y-limits[3]);
          if(loss>0)cost+=p.slide&&!follow?Math.min(3000,loss*39+175):
            follow?Math.min(1950,loss*12):Math.min(1950,loss*12+100);
        }
        for(const a of visible){
          if(a.cx>=l-9&&a.cx<=r+9&&a.cy>=t-9&&a.cy<=b+9)cost+=5200;
          // Two nearly parallel leaders may never cross mathematically,
          // yet one can terminate at the other control's diamond. Keep the
          // entire line clear of neighbouring pins, including collinear ones.
          if(p===a||length<10)continue;
          const dx=ax-cx,dy=ay-cy,rx=a.cx-cx,ry=a.cy-cy;
          const along=rx*dx+ry*dy;
          if(along>0&&along<length*length&&rx*rx+ry*ry>=100){
            const side=Math.abs(rx*dy-ry*dx)/length;
            if(side<12)cost+=Math.min(2700,(12-side)*420);
          }
        }
        if(cover){
          // A wide callout covers more of the apparatus for the same
          // fraction of ink. Penalize it proportionately on smaller views.
          const area=clamp(nw*nh/(w*h)*32,1,2.1);
          cost+=(w<460?120:71)*area*cover(l-2,t-2,r+2,b+2);
          // Long leaders can cut across a bright display even when
          // the label itself sits in a clear patch. Sample the stem
          // after it has cleared the handle it belongs to.
          if(clearLeaders&&length>20){
            for(let d=12;d<length-4;d+=6){
              const x=cx+(ax-cx)*d/length,y=cy+(ay-cy)*d/length;
              cost+=1.3*cover(x-2,y-2,x+2,y+2);
            }
          }
        }
        choices.push({i,l,r,t,b,cx,cy,ax,ay,cost,nw,nh,axis:p.axis,drag:!!limits});
      }
      if(old&&old.nw===nw&&old.nh===nh)offer(old.l+nw/2,old.t+nh/2);
      for(const d of [gap,gap+29,gap+60])for(const sign of [-1,1]){
        for(const offset of [0,-.5,.5,-1,1])offer(cx+offset*nw,cy+sign*(nh/2+d));
        for(const offset of [0,-1,1])offer(cx+sign*(nw/2+d),cy+offset*nh);
      }
      // Explicitly include flush edges and adjacent columns. Long translated
      // controls may only fit along the top and bottom of a phone.
      const xs=[x0,x1,w/2,cx],ys=[y0,y1,cy,cy-nh/2-gap,cy+nh/2+gap];
      for(let x=x0+nw+5;x<=x1;x+=nw+5)xs.push(x);
      for(let y=y0+nh+5;y<=y1;y+=nh+5)ys.push(y);
      if(limits){
        xs.push(limits[0]+1,limits[2]-1);ys.push(limits[1]+1,limits[3]-1);
      }
      for(const x of xs)for(const y of ys)offer(x,y);
      for(const a of visible){
        if(a===p)continue;
        for(const x of [x0+a.nw+5,x1-a.nw-5]){
          offer(x,y0);offer(x,y1);offer(x,cy);
        }
      }
      choices.sort((a,b)=>a.cost-b.cost);
    }
    visible.sort((a,b)=>b.choices[0].cost-a.choices[0].cost||b.nw-a.nw);
    const floor=visible.reduce((sum,p)=>sum+p.choices[0].cost,0);
    let best=Infinity,answer;
    const n=visible.length;
    for(let pass=0;pass<2*n;pass++){
      const taken=[];
      let score=0;
      for(let j=0;j<n;j++){
        const p=visible[(pass<n?pass+j:pass-j)%n];
        let chosen,low=Infinity;
        for(const c of p.choices){
          let value=c.cost;
          if(value>=low)break;
          for(const other of taken){
            value+=conflict(c,other);
            if(value>=low)break;
          }
          if(value<low){low=value;chosen=c;}
        }
        score+=low;
        if(score>=best)break;
        taken.push(chosen);
      }
      if(score<best){best=score;answer=taken;}
      if(best<=floor+1||n<=2&&pass===1)break;
    }
    // In a bank of stacked switches, either lead can be forced across
    // its neighbour. Exchange just that pair, keeping all others still.
    if(best>=floor+450)for(let u=0;u<n;u++)for(let v=u+1;v<n;v++){
      const a=answer[u],b=answer[v];
      if(!conflict(a,b))continue;
      const fixed=answer.filter(p=>p!==a&&p!==b);
      const cost=c=>c.cost+fixed.reduce((s,z)=>s+conflict(c,z),0);
      let score=cost(a)+cost(b)+conflict(a,b);
      const options=c=>visible.find(p=>p.i===c.i).choices
        .filter(t=>t.cost<score).map(t=>({point:t,price:cost(t)}))
        .filter(t=>t.price<score).sort((x,y)=>x.price-y.price);
      const right=options(b);
      for(const x of options(a)){
        if(x.price>=score)break;
        for(const y of right){
          const sum=x.price+y.price;
          if(sum>=score)break;
          const next=sum+conflict(x.point,y.point);
          if(next<score){
            answer[u]=x.point;answer[v]=y.point;score=next;
          }
        }
      }
    }
    const result=[];
    for(const c of answer)result[c.i]=c;
    return result;
  }
  // Small screens use short names on the instrument. Keep the long form
  // in the tooltip and the accessible name. A measured value is never cut.
  const compactNames=new Map([
    ["移動左索吊耳","左索吊耳"],["移動右索吊耳","右索吊耳"],
    ["A · 連開兩格","A"],["B · 開一格","B"],["C · 快熱三格","C"],
    ["ON · 啟動接點","ON"],["OFF · 停止接點","OFF"],
    ["水浴探頭","探頭"],["感測器接座","換探頭"],
    ["發報 ①","①"],["發報 ②","②"],["發報 ③","③"],["發報 ④","④"],["發報 ⑤","⑤"],
    ["入射高度微調","高度微調"],["入射動能","動能"],
    ["第二脈衝發射頭","脈衝二"],
    ["曝光定時器","曝光時間"],
    ["輕貨起運夾","輕貨起點"],
    ["重貨起運夾","重貨起點"],
    ["功率取樣指針","功率指針"],
    ["月台功率表","功率表"],
    ["功率上限旋鈕","功率限制"],
    ["派車開關","派車"],
    ["轉動飛輪試跑","試轉飛輪"],
    ["配重停靠扣","配重扣"],
    ["零點旋鈕","調零"],
    ["倍率旋鈕","倍率"],
    ["高電位站","高電位"],
    ["電荷分配器","配電荷"],
    ["黃銅套筒","銅套"],
    ["旋轉伸縮臂","伸縮臂"],
    ["彎曲半徑尺","半徑尺"],
    ["穿過線圈的磁通量","線圈磁通"],
    ["力峰調節銷","峰值銷"],
    ["彈簧從動輪","從動輪"],
    ["掃頻訊號源","掃頻"],
    ["班表旋鈕","調班"],
    ["金屬靶","靶材"],
    ["光譜取樣器","取光譜"],
    ["眼睛調節桿","調焦"],
    ["看近處書頁","看書"],
    ["看遠處黑板","看黑板"],
    ["增重","讀值升"],
    ["減重","讀值降"],
    ["加載與卸載","加卸載"],
    ["可回零的最大載重","回零上限"],
    ["伸長指針","伸長量"],
    ["掛上標準砝碼比對","比砝碼"],
    ["開啟 340 Hz 音源","開 340 Hz"],
    ["短迴管","短管"],
    ["中迴管","中管"],
    ["長迴管","長管"],
    ["管口端蓋","端蓋"],
    ["擺長標尺","擺長"],
    ["擋釘座","擋釘"],
    ["伸縮框角","框角"],
    ["橋接頭行程","接頭行程"],
    ["轉動磁場","場方向"],
    ["場強滑座","場強"],
    ["定心橫尺","中心 x"],
    ["定心縱尺","中心 y"],
    ["圓規開度","半徑"],
    ["藍閃光夾","藍夾"],
    ["金閃光夾","金夾"],
    ["吊籃配重盤","配重盤"],
    ["接簧高度扣","接簧高度"],
    ["沖頭橫座","沖頭 x"],
    ["沖頭縱座","沖頭 y"],
    ["左端縱標","左高"],
    ["右端縱標","右高"],
    ["橫向水流","橫流"],
    ["縱向水流","縱流"],
    ["左端繩頭","左繩端"],
    ["右端繩頭","右繩端"],
    ["觀測屏距","屏距"],
    ["螢幕滑座","屏位置"],
    ["正掛刀口","正刀口"],
    ["反掛刀口","反刀口"],
    ["擺尺質心","質心"],
    ["五週期計時鍵","測五週期"],
    ["薄環終點相機","薄環終點"],
    ["球道終點相機","球道終點"],
    ["圓柱終點相機","圓柱終點"],
    ["球閘延遲桿","球延遲"],
    ["圓柱閘延遲桿","圓柱延遲"],
    ["第二諧波推桿","第2諧波"],
    ["第三諧波推桿","第3諧波"],
    ["第四諧波推桿","第4諧波"],
    ["差波軌跡","差波"],
    ["齒輪選擇鍵 500","500齒"],
    ["齒輪選擇鍵 750","750齒"],
    ["齒輪選擇鍵 1000","1000齒"],
    ["遠端反射鏡","遠端鏡"],
    ["四分之一週期取樣","¼週期"],
    ["起點取樣","起點"],
    ["驅動力相位盤","驅動相位"],
    ["傾角調整軸","斜角"],
    ["起滑偵測器","起滑"],
    ["頂端測力計","頂端力"],
    ["側邊測力計","側邊力"],
    ["發射器調速","初速"],
    ["第二輪能量游標","第2輪能量"],
    ["第一輪制動","第1輪煞車"],
    ["第二輪制動","第2輪煞車"],
    ["第三輪制動","第3輪煞車"],
    ["第四輪制動","第4輪煞車"],
    ["水壓合力作用點","壓力中心"],
    ["預測拉索張力","張力預測"],
    ["淨作功方向燈","淨功方向"],
    ["補償場控制桿","補償場"],
    ["觀測距離滑座","觀測距離"],
    ["水平拉索掛點","掛點"],
    ["開閘水深預報","開閘水深"],
    ["入射束準直器","準直器"],
    ["靜摩擦預測盤","靜摩擦"],
    ["第一檔推力","推力一"],
    ["第二檔推力","推力二"],
    ["第三檔推力","推力三"],
    ["第四檔推力","推力四"],
    ["A 氣匣","氣匣A"],
    ["B 氣匣","氣匣B"],
    ["撞點橫尺","撞點x"],
    ["撞點縱尺","撞點y"],
    ["初速箭頭","速度方向"],
    ["線圈接頭","線圈"],
    ["伴星大小","伴星半徑比"],
    ["伴星表溫","伴星溫度"],
    ["一級分離環","第1級分離"],
    ["二級點火條","第2級點火"],
    ["首板傾角","板傾角"],
    ["排板間隔","板距"],
    ["板片數量","板數"],
    ["第一段極板","一段極板"],
    ["第二段極板","二段極板"],
    ["電梯體重計","體重計"],
    ["第一繩結","繩結一"],
    ["第二繩結","繩結二"],
    ["電壓倒數等距尺","電壓倒數"],
    ["活塞滑柄","活塞"],
    ["漂移預測旗","漂移預測"],
    ["相對出手速度","相對速度"],
    ["四分之一波調相板","¼波片"],
    ["移動光譜狹縫","光譜狹縫"],
    ["模型星半徑光圈","恆星半徑"],
    ["注水至脫扣","注水"],
    ["首次接線","接線一"],
    ["二次接線","接線二"],
    ["三次接線","接線三"],
    ["半秒讀針","0.5秒"],
    ["一秒半讀針","1.5秒"],
    ["兩秒半讀針","2.5秒"],
    ["焦距估值游標","焦距估值"],
    ["一拍力矩","力矩一"],
    ["二拍力矩","力矩二"],
    ["三拍力矩","力矩三"],
    ["四拍力矩","力矩四"],
    ["調半徑輪","半徑"],
    ["替換零件架","零件架"],
    ["載重調節夾","載重"],
    ["一次電流峰值","一次峰值"],
    ["感應電壓波形","感應電壓"],
    ["高溫熱庫切換桿","高溫熱庫"],
    ["低溫熱庫切換桿","低溫熱庫"],
    ["配光操縱桿","配光"],
    ["光量調節器","光量"],
    ["視標軌道","視標"],
    ["磁場交界","磁場邊界"],
    ["延遲接頭","延遲"],
    ["振幅保留","振幅比"],
    ["截管滑座","截管位置"],
    ["東西位置","東西"],
    ["反光屏距","屏距"],
    ["線圈磁場","線圈場"],
    ["東向偏磁","東偏磁"],
    ["藍色光閘","藍光閘"],
    ["金色光閘","金光閘"]
  ]);
  // Match the visible arrow to the part after projection. A curved rail
  // shows its local tangent at the handle. A planar pad can move in two axes.
  function showDirection(node,g){
    let icon=node.querySelector(".move-direction");
    if(!g){icon?.remove();return;}
    if(!icon){
      icon=document.createElementNS("http://www.w3.org/2000/svg","svg");
      icon.classList.add("move-direction");
      icon.setAttribute("viewBox","0 0 20 20");icon.setAttribute("aria-hidden","true");
      const path=document.createElementNS(icon.namespaceURI,"path");
      icon.append(path);
      node.append(icon);
    }
    const kind=g.pad?"pad":"rail";
    if(icon.dataset.kind!==kind){
      icon.dataset.kind=kind;
      const horizontal="M2 10H18M6 6L2 10L6 14M14 6L18 10L14 14";
      const vertical="M10 2V18M7 5L10 2L13 5M7 15L10 18L13 15";
      icon.firstChild.setAttribute("d",g.pad?horizontal+" "+vertical:horizontal);
    }
    let dist=Infinity,angle=0;
    const {track,start}=g;
    if(!g.pad)for(let i=1;i<track.length;i++){
      const [x,y]=track[i-1],dx=track[i][0]-x,dy=track[i][1]-y;
      const length=dx*dx+dy*dy;
      if(length<.01)continue;
      const u=clamp(((start.x-x)*dx+(start.y-y)*dy)/length,0,1);
      const d=(start.x-x-u*dx)**2+(start.y-y-u*dy)**2;
      if(d<dist){dist=d;angle=Math.atan2(dy,dx);}
    }
    icon.style.transform="rotate("+angle+"rad)";
  }
  function mount({root,work,bench,bar,el,button,spec,interact,grab,custom,appendQuantities}){
    if(!spec.volume)return null;
    let scene=null,model=null,frame=null,render=0,disposed=false,open=false,locked=false,show=true;
    let az=0,elevation=0,zoom=1,observer=null,gesture=null,reset=true,changed=true,total=0;
    let grip=null,range=null,lookAt=null,consumed=false;
    const tab=custom?.tab||button(bar,"chip model-switch","立體器材",()=>toggle(!open),"volume");
    const panel=el("section","volume",null);
    const top=el("div","volume-top",panel);
    const title=el("h2","",top,"立體器材");
    title.id="volume-title";
    panel.setAttribute("aria-labelledby",title.id);
    const tools=el("div","camera-tools",top);
    // Small portrait screens keep the meter close to the instrument.
    // Move camera presets into a disclosure. The model, markers and
    // student's current measurement stay visible and keep their state.
    const angles=grab&&!custom&&button(tools,"chip angle-toggle","視角",()=>{
      const active=panel.classList.toggle("angles-open");
      angles.setAttribute("aria-expanded",String(active));
      if(active)views.scrollIntoView({block:"nearest",behavior:"instant"});
    },"angles");
    const label=button(tools,"chip","標示",()=>{show=!show;paintParts();},"labels");
    label.setAttribute("aria-pressed","true");
    const full=button(tools,"chip","放大",()=>expand(!panel.classList.contains("expanded")),"volume-expand");
    if(custom)full.hidden=true;
    // On a small screen the calibrated projection can be added without
    // starting a new replay or discarding the camera position.
    const pair=custom?null:button(tools,"chip pair-views","雙圖",()=>pairViews(!work.classList.contains("pair-views-on")),"pair-views");
    if(pair){
      pair.setAttribute("aria-pressed","false");
      pair.title="同時顯示立體器材與平面圖";
    }
    function pairViews(value){
      if(!pair||!open)return;
      work.classList.toggle("pair-views-on",value);
      pair.setAttribute("aria-pressed",String(value));
    }
    const close=button(tools,"chip",custom?"收起":"",()=>{toggle(false);tab.focus();},"volume-close");
    if(!custom){
      el("span","wide-volume",close,"收起");
      el("span","compact-volume",close,"平面圖");
    }
    const windowBox=el("div","viewport",panel);
    const state=el("p","status-volume",windowBox);
    state.setAttribute("role","status");
    const markers=el("div","marks",windowBox);
    const views=el("div","camera-tools cameras",panel);
    if(angles){
      views.id="instrument-angles";
      angles.setAttribute("aria-controls",views.id);
      angles.setAttribute("aria-expanded","false");
    }
    const notes=grab?el("div","volume-notes",panel):panel;
    const feedback=el("span","camera-feedback",notes);
    feedback.setAttribute("aria-live","polite");
    const pointer=el("p","muted volume-instruction",notes,"拖曳或按方向鍵旋轉，雙指縮放。選「斜視」回到原位。立體圖會隨實驗更新。");
    const compactTip=angles&&el("p","muted compact-instruction",notes,"拖背景旋轉，雙指縮放。");
    const meter=grab?el("div","model-reading",notes):null;
    meter?.setAttribute("aria-hidden","true");
    // A live 3D reading and its recorded result use the same grouping.
    // Keep the literal spaces for selection and the original status text.
    function showReading(text){
      if(meter.textContent===text)return;
      if(!appendQuantities){meter.textContent=text;return;}
      meter.replaceChildren();
      appendQuantities(meter,text);
    }
    pointer.id="volume-instruction";
    panel.id="volume-panel";tab.setAttribute("aria-controls",panel.id);
    panel.hidden=true;tab.setAttribute("aria-expanded","false");
    // Sticky positioning is bounded by the scroll container, not by a
    // grid row. A dedicated rail ends at the first row so the scope
    // cannot cover feedback, records or their keyboard focus ring.
    const rail=custom?null:el("div","volume-rail",null);
    if(rail){rail.append(panel);rail.hidden=true;}
    work.insertBefore(rail||panel,bench);
    const angleBtns=[];
    function choose(active){
      for(const b of angleBtns)b.setAttribute("aria-pressed",String(b===active));
    }
    function angle(name,title,fn){
      const b=button(views,"chip",title,()=>{fn();choose(b);zoom=lookAt?2.05:1;schedule();announce();},"camera-"+name);
      angleBtns.push(b);return b;
    }
    angle("home","斜視",()=>{if(model){az=model.camera.az;elevation=model.camera.el;lookAt=null;custom?.overview?.();}});
    angle("front","正視",()=>{az=0;elevation=0;});
    angle("side","側視",()=>{az=90;elevation=0;});
    angle("top","俯視",()=>{az=0;elevation=89.9;});
    const closer=button(views,"chip","＋",()=>magnify(1.2),"zoom-in");
    const farther=button(views,"chip","−",()=>magnify(1/1.2),"zoom-out");
    closer.setAttribute("aria-label","拉近鏡頭");farther.setAttribute("aria-label","拉遠鏡頭");
    const tilt=(x,y)=>{choose(null);az=(x+540)%360-180;elevation=Math.min(89.9,Math.max(-86,y));schedule();};
    const describe=()=>"水平 "+Math.round(az)+"° · "+"仰角 "+Math.round(elevation)+"° · "+Math.round(zoom*100)+"%";
    function announce(){feedback.textContent=describe();}
    function magnify(f){zoom=Math.max(.68,Math.min(2.1,zoom*f));schedule();if(!gesture)announce();}
    function expand(value){
      panel.classList.toggle("expanded",value);
      rail?.classList.toggle("full-stage",value);
      full.textContent=value?"縮回":"放大";
      full.setAttribute("aria-pressed",String(value));
      if(value)panel.scrollIntoView({block:"nearest"});
      schedule();
    }
    function cameraKeys(e){
      if(e.metaKey||e.altKey||e.ctrlKey)return;
      const amount=e.shiftKey?20:6;
      switch(e.key){
        case "ArrowUp":tilt(az,elevation+amount);break;
        case "ArrowDown":tilt(az,elevation-amount);break;
        case "ArrowRight":tilt(az+amount,elevation);break;
        case "ArrowLeft":tilt(az-amount,elevation);break;
        case "+":case "=":magnify(1.2);break;
        case "-":magnify(1/1.2);break;
        case "Home":angleBtns[0].click();break;
        case "Escape":if(custom)return;expand(false);full.focus();break;
        default:return;
      }
      e.preventDefault();e.stopPropagation();announce();
    }
    const fingers=new Map();
    let tap=null;
    function distance(){
      const [a,b]=fingers.values();
      return Math.hypot(a.x-b.x,a.y-b.y);
    }
    // Start a fresh rotation at the current camera after lifting either
    // finger. This avoids jumping back to the start of a pinch.
    function begin(){
      const p=fingers.values().next().value;
      gesture=p?{...p,az,elev:elevation,pinch:fingers.size===2?distance():0}:null;
    }
    function start(e){
      if(e.button!==0||fingers.size>=2||!model)return;
      fingers.set(e.pointerId,{x:e.clientX,y:e.clientY});
      tap=fingers.size===1?{x:e.clientX,y:e.clientY}:null;
      begin();
      scene.canvas.setPointerCapture(e.pointerId);
    }
    function move(e){
      if(!fingers.has(e.pointerId))return;
      fingers.set(e.pointerId,{x:e.clientX,y:e.clientY});
      if(tap&&Math.hypot(e.clientX-tap.x,e.clientY-tap.y)>5)tap=null;
      if(fingers.size===2){
        const d=distance();
        if(gesture.pinch>1&&d>1)magnify(d/gesture.pinch);
        gesture.pinch=d;return;
      }
      tilt(gesture.az+180*(gesture.x-e.clientX)/windowBox.clientWidth,
        gesture.elev+140*(e.clientY-gesture.y)/windowBox.clientHeight);
    }
    function end(e){
      if(!fingers.delete(e.pointerId))return;
      begin();schedule();if(!gesture)announce();
      if(tap&&e.type==="pointerup"&&!gesture)touchPart(e);
      tap=null;
    }
    function touchPart(e){
      if(!grab||!show||locked||custom?.inspect||!model)return;
      const r=windowBox.getBoundingClientRect();
      const ready=model.parts.filter(p=>frame.controls.get(p.key)?.apply);
      const hit=B.tapStop(ready,scene.project,r.width,r.height,e.clientX-r.left,e.clientY-r.top);
      if(hit&&hit.index!==hit.part.stop)grab(hit.part)?.commit(hit.value);
    }

    // Capture on the viewport. The positions, keys and even number of labels
    // may change while simulating a drag, but the held tool stays the same.
    if(grab){
      const ns="http://www.w3.org/2000/svg";
      const overlay=document.createElementNS(ns,"svg");
      overlay.classList.add("grip-guide");
      overlay.setAttribute("aria-hidden","true");
      const line=document.createElementNS(ns,"path"),cursor=document.createElementNS(ns,"circle");
      cursor.setAttribute("r","7");
      const graduations=document.createElementNS(ns,"g");
      graduations.setAttribute("class","grip-stops");
      overlay.append(line,graduations,cursor);windowBox.append(overlay);
      const drawn=p=>{
        cursor.setAttribute("cx",p[0]);cursor.setAttribute("cy",p[1]);
      };
      function hit(e){
        const mark=e.target.closest?.(".instrument-mark");
        if(mark)return model.parts[Array.prototype.indexOf.call(markers.children,mark)];
        if(e.target!==scene.canvas)return;
        const r=windowBox.getBoundingClientRect();
        let d=e.pointerType==="touch"?21:13,nearest;
        for(const p of model.parts){
          if(!p.kind||!frame.controls.get(p.key)?.apply)continue;
          const [x,y]=scene.project(p.at);
          const dist=Math.hypot(r.left+x*r.width-e.clientX,r.top+y*r.height-e.clientY);
          if(dist<d){d=dist;nearest=p;}
        }
        return nearest;
      }
      // The captured pointer already acted in endGrab, or was cancelled.
      // A short touch can still synthesize a click on the original button
      // after release. Ignore only that pointer click, never Enter or Space.
      windowBox.addEventListener("click",e=>{
        if(consumed&&e.detail){consumed=false;e.preventDefault();e.stopImmediatePropagation();}
      },true);
      windowBox.addEventListener("pointerdown",e=>{
        if(grip){e.stopPropagation();return;}
        consumed=false;
        if(gesture||!model||!show||locked||!e.isPrimary||e.button!==0||!scene)return;
        const part=hit(e);
        if(!part?.kind)return;
        const room=[e.clientX,e.clientY,innerWidth-e.clientX,innerHeight-e.clientY].map(d=>Math.max(0,d-8));
        const guide=B.guide(part,scene.project,windowBox.clientWidth,windowBox.clientHeight,room);
        if(!guide)return;
        const op=grab(part);
        if(!op)return;
        e.stopPropagation();e.preventDefault();
        const anchor=markers.children[model.parts.indexOf(part)];
        grip={id:e.pointerId,part,anchor,x:e.clientX,y:e.clientY,guide,op,moved:false,range,at:model.camera.at,tool:frame.controls.get(part.key)};
        windowBox.setPointerCapture(e.pointerId);
        line.setAttribute("d","M"+guide.track.map(p=>p.join(",")).join(" L")+(guide.pad?" Z":""));
        line.classList.toggle("pad",guide.pad);
        line.classList.toggle("stepped",!!guide.stops);
        graduations.replaceChildren();
        if(guide.stops||guide.ticks){
          for(const [x,y] of guide.ticks||guide.track){
            const point=document.createElementNS(ns,"rect");
            for(const [a,v] of Object.entries({x:x-3.5,y:y-3.5,width:7,height:7,rx:3.5}))point.setAttribute(a,v);
            graduations.append(point);
          }
        }
        drawn([guide.start.x,guide.start.y]);
        windowBox.classList.add("holding-part");
        op.locate?.(overlay,guide,e.clientY-windowBox.getBoundingClientRect().top);
        document.addEventListener("keydown",escapeGrip,true);
        window.addEventListener("blur",cancelGrip);
        feedback.textContent="";
        if(!custom)showReading(frame.reading||part.label);
      },true);
      function trace(e,finish=false){
        if(!grip||e.pointerId!==grip.id)return;
        const g=grip,dx=e.clientX-g.x,dy=e.clientY-g.y;
        if(Math.hypot(dx,dy)>=2)g.moved=true;
        if(!g.moved)return;
        const p=g.guide.read(dx,dy);
        drawn(p.point);
        if(finish)g.op.commit(p.value);
        else g.op.preview(p.value);
      }
      windowBox.addEventListener("pointermove",e=>{
        if(!grip||e.pointerId!==grip.id)return;
        for(const event of e.getCoalescedEvents?.()||[])trace(event);
        trace(e);
      });
      function endGrab(e){
        if(!grip||e.pointerId!==grip.id)return;
        consumed=true;
        if(e.type==="pointerup")trace(e,true);
        const g=grip;grip=null;releaseGrip();
        if(e.type!=="pointerup"||!g.moved)g.op.cancel();
        if(e.type==="pointerup"&&!g.moved)interact(g.tool,g.part,g.anchor);
        meter.textContent="";feedback.textContent="";schedule();
      }
      for(const type of ["pointerup","pointercancel","lostpointercapture"])windowBox.addEventListener(type,endGrab);
    }

    // Arrange callouts around the actual projected instrument, including
    // connectors and other targets. A leader ends at the same 3D anchor
    // through rotation, zoom, keyboard navigation and replay.
    let positions=[],placed=null;
    function paintParts(){
      label.setAttribute("aria-pressed",String(show));
      markers.hidden=!show;
      if(!show&&compactTip)compactTip.textContent="拖背景旋轉，雙指縮放。";
      if(!model||!show||!scene||!frame)return;
      const w=windowBox.clientWidth,h=windowBox.clientHeight;
      if(grab&&!grip){
        const hint=locked?"拖曳背景或按方向鍵旋轉，雙指縮放。":
          model.parts.some(p=>Number.isInteger(p.stop)&&frame.controls.get(p.key)?.apply)?
          "直接點器材上的檔位，或順著箭頭拖動標示。拖曳背景或按方向鍵旋轉，雙指縮放。":
          model.parts.some(p=>p.kind&&frame.controls.get(p.key)?.apply)?
          "順著箭頭拖動標示，點一下可微調。拖曳背景或按方向鍵旋轉，雙指縮放。":
          model.parts.some(p=>frame.controls.get(p.key)?.apply)?
          "點選綠色標示操作器材。拖曳背景或按方向鍵旋轉，雙指縮放。":"拖曳背景或按方向鍵旋轉，雙指縮放。";
        if(pointer.textContent!==hint)pointer.textContent=hint;
        if(compactTip){
          const text=locked?"拖背景旋轉，雙指縮放。":
            model.parts.some(p=>Number.isInteger(p.stop)&&frame.controls.get(p.key)?.apply)?
            "點檔位或拖菱形標示，拖背景旋轉。":
            model.parts.some(p=>p.kind&&frame.controls.get(p.key)?.apply)?
            "拖動菱形標示操作，拖背景旋轉。":
            model.parts.some(p=>frame.controls.get(p.key)?.apply)?
            "點綠色標示操作，拖背景旋轉。":"拖背景旋轉，雙指縮放。";
          if(compactTip.textContent!==text)compactTip.textContent=text;
        }
      }
      const targets=model.parts.map((part,i)=>{
        const c=frame.controls.get(part.key),active=c?.apply&&!locked;
        const direct=!!(active&&part.kind&&grab);
        const fullText=custom?.marker?custom.marker(i,part,direct):part.label+(active&&c.kind!=="drag"?" ↗":"");
        const compact=w<420&&(part.shortLabel||custom?.compact?.get(part.label)||(!custom?.marker||part.kind)&&compactNames.get(part.label));
        const text=compact&&fullText.startsWith(part.label)?compact+fullText.slice(part.label.length):fullText;
        let node=markers.children[i];
        if(!node)node=button(markers,"instrument-mark",text,()=>{
          const p=model.parts[i];if(!p)return;
          if(custom?.inspect){custom.inspect(i);return;}
          const tool=frame.controls.get(p.key);
          if(tool?.apply&&!locked)interact(tool,p,node);
        },"part-"+i);
        const [x,y,z]=scene.project(part.at);
        node.hidden=z>1||z< -1||x<0||x>1||y<0||y>1;
        node.disabled=!active&&!custom?.inspect;
        node.classList.toggle("adjustable",direct);
        if(direct)node.dataset.grip=part.key;else delete node.dataset.grip;
        if(part.grid?.second!=null)node.dataset.second=part.grid.second;
        else delete node.dataset.second;
        if(node.textContent!==text)node.textContent=text;
        node.title=custom?.marker?fullText:c?.label||part.label;
        if(node.dataset.short){
          node.removeAttribute("aria-label");
          delete node.dataset.short;
        }
        if(text!==fullText){
          node.title=part.label;
          node.dataset.short="true";
          node.setAttribute("aria-label",part.label.startsWith(text+" · ")?part.label:text+" · "+part.label);
        }
        custom?.decorate?.(node,i,part);
        // Leave room beyond the label for the entire stroke. This matters
        // for a tiny control near the edge of a phone screen.
        let limits;
        if(direct){
          const g=B.guide(part,scene.project,w,h);
          showDirection(node,g);
          if(g){
            const dx=g.track.map(p=>p[0]-g.start.x),dy=g.track.map(p=>p[1]-g.start.y);
            // Touch stays captured when it leaves the canvas. A centered
            // phone can use some of the free space above and below it.
            // Do not force the callout onto the graph it operates.
            const travel=g.stops?Math.max(0,Math.min(126,(innerHeight-h)*.36)):0;
            limits=[12-Math.min(...dx),12-Math.min(...dy)-travel,w-12-Math.max(...dx),h-12-Math.max(...dy)+travel];
          }
        }
        if(!direct&&node.childElementCount)showDirection(node,null);
        return {i,node,cx:x*w,cy:y*h,limits,slide:part.kind==="slide",axis:part.lessonAxis??(custom?.readoutPriority?part.key:null)};
      });
      while(markers.children.length>targets.length)markers.lastChild.remove();
      for(const t of targets){t.nw=t.node.offsetWidth;t.nh=t.node.offsetHeight;}
      // Re-running the placement search with its own answer as a new
      // preference can swap two labels even if no part moved. A cancelled
      // preview restores the very same frozen observation. Keep its exact
      // layout unless the camera, projected targets or label sizes changed.
      const canReuse=!custom||custom.layoutKey;
      const layoutState=custom?.layoutKey?custom.layoutKey(frame.state):frame.state;
      const footprint=!canReuse?null:JSON.stringify([w,h,az,elevation,zoom,locked,
        targets.map(t=>[t.node.hidden,t.nw,t.nh,t.cx,t.cy,t.limits,t.axis])]);
      if(!canReuse||!positions.length||placed?.state!==layoutState||placed?.footprint!==footprint){
        const occupied=scene.coverage?.(w,h);
        const clear=custom?.readoutPriority;
        const cover=occupied&&clear?(l,t,r,b)=>2.4*occupied(l,t,r,b):occupied;
        positions=layout(targets,w,h,positions,cover,clear);
        placed=canReuse?{state:layoutState,footprint}:null;
      }
      for(const {i,node,cx,cy,nw,nh} of targets){
        if(node.hidden)continue;
        const {l:left,t:top}=positions[i];
        const mx=cx-left-1,my=cy-top-1;
        const sx=clamp(mx,2,nw-4),sy=clamp(my,2,nh-4);
        const style=node.style;
        style.left=left+"px";style.top=top+"px";
        style.setProperty("--mx",mx+"px");style.setProperty("--my",my+"px");
        style.setProperty("--sx",sx+"px");style.setProperty("--sy",sy+"px");
        style.setProperty("--stem",Math.hypot(my-sy,mx-sx)+"px");
        style.setProperty("--dir",Math.atan2(my-sy,mx-sx)+"rad");
      }
    }
    function draw(){
      render=0;
      if(!scene||disposed||!open||!frame||!windowBox.clientWidth)return;
      try{
        if(changed||!model){model=B.build(spec.id,frame);changed=false;}
        if(reset){az=model.camera.az;elevation=model.camera.el;reset=false;zoom=1;choose(angleBtns[0]);}
        const width=windowBox.clientWidth,height=windowBox.clientHeight;
        const budget=gesture||grip?590:custom?.moving?.()?(scene.canvas.dataset.engine==="cpu"?480:970):scene.canvas.dataset.engine==="cpu"?1050:1650;
        const dpr=Math.min(Math.max(window.devicePixelRatio,1.25),2,budget/width);
        range=scene.paint(model,{az,el:elevation,zoom,width,height,dpr,frameRange:grip?.range,at:grip?.at||lookAt});
        state.hidden=true;
        // The preview hides labels and temporarily makes the parts read-only.
        // Don't replace their last stable positions with that hidden layout.
        if(!grip)paintParts();
        if(!panel.dataset.ready)panel.dataset.ready="true";
      }catch(e){failure(e);}
    }
    function schedule(){
      if(!disposed&&open&&scene&&!render)render=requestAnimationFrame(draw);
    }
    function escapeGrip(e){
      if(grip&&e.key==="Escape"){
        e.preventDefault();e.stopImmediatePropagation();cancelGrip();
      }
    }
    function releaseGrip(){
      document.removeEventListener("keydown",escapeGrip,true);
      window.removeEventListener("blur",cancelGrip);
      windowBox.classList.remove("holding-part");
    }
    function cancelGrip(){
      if(!grip)return;
      const g=grip;
      grip=null;
      consumed=true;
      releaseGrip();
      if(windowBox.hasPointerCapture(g.id))windowBox.releasePointerCapture(g.id);
      meter.textContent="";feedback.textContent="";
      if(!disposed)g.op.cancel();
      schedule();
    }
    const canvasEvents={pointerdown:start,pointermove:move,pointerup:end,pointercancel:end,lostpointercapture:end,
      keydown:cameraKeys,dblclick:()=>angleBtns[0].click()};
    function detach(){
      cancelGrip();
      cancelAnimationFrame(render);render=0;gesture=null;fingers.clear();
      observer?.disconnect();observer=null;
      if(scene){
        for(const [name,fn] of Object.entries(canvasEvents))scene.canvas.removeEventListener(name,fn);
        scene.canvas.remove();scene.release();scene=null;
      }
      delete panel.dataset.ready;
    }
    function failure(err){
      detach();markers.replaceChildren();
      state.textContent="暫時無法顯示立體器材，仍可操作平面圖。收起後可再試一次。";
      state.hidden=false;console.warn("3D",spec.id,err);custom?.failure?.(err);
    }

    async function toggle(value){
      open=value;
      const round=++total;
      if(!custom){
        if(location.protocol!=="file:"&&(round>1||!new URLSearchParams(location.search).has("view"))){
          const address=new URL(location.href);
          if(open)address.searchParams.set("view","3d");else address.searchParams.delete("view");
          try{history.replaceState(history.state,"",address.href);}catch{ /* The model still opens when History is throttled. */ }
        }
        // The language link can carry the projection even in a file
        // reader that cannot replace this document's location.
        const lang=document.getElementById("language");
        lang.href=(ja?"../":"ja/")+"missions.html"+(open?"?view=3d":"")+location.hash;
      }
      tab.setAttribute("aria-expanded",String(open));
      if(!custom?.tab)tab.textContent=open?"收起立體":"立體器材";
      work.classList.toggle("with-model",open);panel.hidden=!open;
      if(rail)rail.hidden=!open;
      if(custom&&open){if(!custom.keepCamera)reset=true;positions=[];feedback.textContent="";}
      custom?.visibility(open);
      if(!open){detach();return;}
      state.hidden=false;state.textContent="正在準備器材…";
      markers.replaceChildren();
      try{
        const folder="js/missions/",load=custom?.load||script;
        await Promise.all([
          B.create?null:load((ja?"../":"")+"js/vendor/three-lab.min.js").then(()=>load(folder+"hardware.js")),
          B.create?null:load("js/lab3d/light-workbench.js").then(()=>window.PhysicsLabLights?.workbench?.ready).catch(()=>null),
          B.models.has(spec.id)?null:load(custom?.module||(folder+spec.volume+"-solids.js"))
        ]);
        if(disposed||round!==total||!open)return;
        if(!B.models.has(spec.id))throw Error("unregistered model");
        scene=B.create();
        const {canvas}=scene;
        canvas.tabIndex=0;canvas.setAttribute("role","img");canvas.setAttribute("aria-label",spec.title+" · "+"立體器材");
        canvas.setAttribute("aria-describedby",pointer.id);
        for(const [name,fn] of Object.entries(canvasEvents))canvas.addEventListener(name,fn);
        windowBox.prepend(canvas);
        if(window.ResizeObserver){
          observer=new ResizeObserver(schedule);observer.observe(windowBox);
        }
        changed=true;
        draw();
        if(!custom?.tab&&panel.getBoundingClientRect().top<0)panel.scrollIntoView({block:"start"});
      }catch(e){if(!disposed&&round===total)failure(e);}
    }
    if(!custom&&new URLSearchParams(location.search).get("view")==="3d")toggle(true);
    return {
      toggle,panel,views,label,feedback,pairViews,cancelGrip,
      get parts(){return model?.parts||[];},
      focusPart(index){
        if(!custom?.inspect)return;
        lookAt=model?.parts[index]?.at||null;
        zoom=lookAt?2.05:1;
        positions=[];
        schedule();
      },
      refreshLabels(){positions=[];schedule();},
      update(v,readOnly){
        frame=v;changed=true;locked=readOnly;
        if(grip&&v.reading)showReading(v.reading);
        schedule();
      },
      dispose(){disposed=true;detach();}
    };
  }
  B.mount=mount;
  B.load=script;
})(window.ProbeLab);
