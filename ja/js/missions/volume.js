/* Viewer next to the measuring surface. Changing the viewpoint is independent
   of replay, so a class can move backward in time without losing its camera. */
(function(kit){
  "use strict";
  const B=kit.spatial,resources=new Map(),ja=document.documentElement.lang==="ja";
  function script(path){
    if(!resources.has(path))resources.set(path,new Promise((ok,fail)=>{
      const s=document.createElement("script");
      s.src=path+"?v="+window.PhysicsLabSite.build;
      s.onload=ok;
      s.onerror=()=>{resources.delete(path);s.remove();fail(new Error("missing "+path));};
      document.head.append(s);
    }));
    return resources.get(path);
  }
  function mount({root,work,bench,bar,el,button,spec,interact,grab,custom}){
    if(!spec.volume)return null;
    let scene=null,model=null,frame=null,render=0,disposed=false,open=false,locked=false,show=true;
    let az=0,elevation=0,zoom=1,observer=null,gesture=null,reset=true,changed=true,total=0;
    let grip=null,range=null,lookAt=null;
    const tab=custom?.tab||button(bar,"chip model-switch","立体装置",()=>toggle(!open),"volume");
    const panel=el("section","volume",null);
    const top=el("div","volume-top",panel);
    const title=el("h2","",top,"立体装置");
    title.id="volume-title";
    panel.setAttribute("aria-labelledby",title.id);
    const tools=el("div","camera-tools",top);
    const label=button(tools,"chip","ラベル",()=>{show=!show;paintParts();},"labels");
    label.setAttribute("aria-pressed","true");
    const full=button(tools,"chip","拡大",()=>expand(!panel.classList.contains("expanded")),"volume-expand");
    if(custom)full.hidden=true;
    // On a small screen the calibrated projection can be added without
    // starting a new replay or discarding the camera position.
    const pair=custom?null:button(tools,"chip pair-views","2画面",()=>pairViews(!work.classList.contains("pair-views-on")),"pair-views");
    if(pair){
      pair.setAttribute("aria-pressed","false");
      pair.title="立体装置と平面図を同時に表示";
    }
    function pairViews(value){
      if(!pair||!open)return;
      work.classList.toggle("pair-views-on",value);
      pair.setAttribute("aria-pressed",String(value));
    }
    const close=button(tools,"chip",custom?"閉じる":"",()=>{toggle(false);tab.focus();},"volume-close");
    if(!custom){
      el("span","wide-volume",close,"閉じる");
      el("span","compact-volume",close,"平面図");
    }
    const windowBox=el("div","viewport",panel);
    const state=el("p","status-volume",windowBox);
    state.setAttribute("role","status");
    const markers=el("div","marks",windowBox);
    const views=el("div","camera-tools cameras",panel);
    const notes=grab?el("div","volume-notes",panel):panel;
    const feedback=el("span","camera-feedback",notes);
    feedback.setAttribute("aria-live","polite");
    const pointer=el("p","muted volume-instruction",notes,"ドラッグか矢印キーで回転し、2本指で拡大・縮小できます。「斜め」で元の視点に戻ります。実験に合わせて立体図も更新されます。");
    const meter=grab?el("div","model-reading",notes):null;
    meter?.setAttribute("aria-hidden","true");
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
    angle("home","斜め",()=>{if(model){az=model.camera.az;elevation=model.camera.el;lookAt=null;custom?.overview?.();}});
    angle("front","正面",()=>{az=0;elevation=0;});
    angle("side","側面",()=>{az=90;elevation=0;});
    angle("top","上面",()=>{az=0;elevation=89.9;});
    const closer=button(views,"chip","＋",()=>magnify(1.2),"zoom-in");
    const farther=button(views,"chip","−",()=>magnify(1/1.2),"zoom-out");
    closer.setAttribute("aria-label","ズームイン");farther.setAttribute("aria-label","ズームアウト");
    const tilt=(x,y)=>{choose(null);az=(x+540)%360-180;elevation=Math.min(89.9,Math.max(-86,y));schedule();};
    const describe=()=>"水平角 "+Math.round(az)+"° · "+"仰角 "+Math.round(elevation)+"° · "+Math.round(zoom*100)+"%";
    function announce(){feedback.textContent=describe();}
    function magnify(f){zoom=Math.max(.68,Math.min(2.1,zoom*f));schedule();if(!gesture)announce();}
    function expand(value){
      panel.classList.toggle("expanded",value);
      rail?.classList.toggle("full-stage",value);
      full.textContent=value?"縮小":"拡大";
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
      begin();
      scene.canvas.setPointerCapture(e.pointerId);
    }
    function move(e){
      if(!fingers.has(e.pointerId))return;
      fingers.set(e.pointerId,{x:e.clientX,y:e.clientY});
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
      overlay.append(line,cursor);windowBox.append(overlay);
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
      windowBox.addEventListener("pointerdown",e=>{
        if(grip){e.stopPropagation();return;}
        if(gesture||!model||!show||locked||!e.isPrimary||e.button!==0||!scene)return;
        const part=hit(e);
        if(!part?.kind)return;
        const guide=B.guide(part,scene.project,windowBox.clientWidth,windowBox.clientHeight);
        if(!guide)return;
        const op=grab(part);
        if(!op)return;
        e.stopPropagation();e.preventDefault();
        grip={id:e.pointerId,x:e.clientX,y:e.clientY,guide,op,moved:false,range,at:model.camera.at,tool:frame.controls.get(part.key)};
        windowBox.setPointerCapture(e.pointerId);
        line.setAttribute("d","M"+guide.track.map(p=>p.join(",")).join(" L")+(guide.pad?" Z":""));
        line.classList.toggle("pad",guide.pad);
        drawn([guide.start.x,guide.start.y]);
        windowBox.classList.add("holding-part");
        feedback.textContent="";
        meter.textContent=frame.reading||part.label;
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
        if(e.type==="pointerup")trace(e,true);
        const g=grip;grip=null;windowBox.classList.remove("holding-part");
        if(e.type!=="pointerup"||!g.moved)g.op.cancel();
        if(e.type==="pointerup"&&!g.moved)interact(g.tool);
        meter.textContent="";feedback.textContent="";schedule();
      }
      for(const type of ["pointerup","pointercancel","lostpointercapture"])windowBox.addEventListener(type,endGrab);
    }

    // Arrange callouts around the actual projected instrument, including
    // connectors and other targets. A leader ends at the same 3D anchor
    // through rotation, zoom, keyboard navigation and replay.
    let positions=[];
    function paintParts(){
      label.setAttribute("aria-pressed",String(show));
      markers.hidden=!show;
      if(!model||!show||!scene||!frame)return;
      const w=windowBox.clientWidth,h=windowBox.clientHeight,taken=[],samples=[],leaders=[];
      const side=(x,y,u,v,a,b)=>(u-x)*(b-y)-(v-y)*(a-x);
      const crosses=(x,y,u,v,a,b,c,d)=>side(x,y,u,v,a,b)*side(x,y,u,v,c,d)<0&&
        side(a,b,c,d,x,y)*side(a,b,c,d,u,v)<0;
      if(grab&&!grip){
        const hint=locked?"背景をドラッグして回転、2本指で拡大縮小。":
          model.parts.some(p=>p.kind&&frame.controls.get(p.key)?.apply)?
          "↔ をドラッグして調整、ラベルで微調整。背景をドラッグして回転、2本指で拡大縮小。":
          model.parts.some(p=>frame.controls.get(p.key)?.apply)?
          "緑のラベルで装置を操作。背景をドラッグして回転、2本指で拡大縮小。":"背景をドラッグして回転、2本指で拡大縮小。";
        if(pointer.textContent!==hint)pointer.textContent=hint;
      }
      const targets=model.parts.map((part,i)=>{
        const c=frame.controls.get(part.key),active=c?.apply&&!locked;
        const direct=!!(active&&part.kind&&grab);
        const text=custom?.marker?custom.marker(i,part,direct):part.label+(direct?" ↔":active&&c.kind!=="drag"?" ↗":"");
        let node=markers.children[i];
        if(!node)node=button(markers,"instrument-mark",text,()=>{
          const p=model.parts[i];if(!p)return;
          if(custom?.inspect){custom.inspect(i);return;}
          const tool=frame.controls.get(p.key);
          if(tool?.apply&&!locked)interact(tool,p);
        },"part-"+i);
        const [x,y,z]=scene.project(part.at);
        node.hidden=z>1||z< -1||x<0||x>1||y<0||y>1;
        node.disabled=!active&&!custom?.inspect;
        node.classList.toggle("adjustable",direct);
        if(direct)node.dataset.grip=part.key;else delete node.dataset.grip;
        if(part.grid?.second!=null)node.dataset.second=part.grid.second;
        else delete node.dataset.second;
        if(node.textContent!==text)node.textContent=text;
        node.title=custom?.marker?text:c?.label||part.label;
        custom?.decorate?.(node,i,part);
        // Leave room beyond the label for the entire stroke. This matters
        // for a tiny control near the edge of a phone screen.
        let limits;
        if(direct){
          const g=B.guide(part,scene.project,w,h);
          if(g){
            const dx=g.track.map(p=>p[0]-g.start.x),dy=g.track.map(p=>p[1]-g.start.y);
            limits=[12-Math.min(...dx),12-Math.min(...dy),w-12-Math.max(...dx),h-12-Math.max(...dy)];
          }
        }
        return {node,cx:x*w,cy:y*h,limits};
      });
      while(markers.children.length>targets.length)markers.lastChild.remove();
      function sample(p){
        const [x,y,z]=scene.project(p);
        if(z>=-1&&z<=1&&x>0&&x<1&&y>0&&y<1)samples.push([x*w,y*h]);
      }
      for(const f of model.forms){
        if(f.at)sample(f.at);
        if(f.a){sample(f.a);sample(f.b);sample(f.a.map((v,i)=>(v+f.b[i])/2));}
        if(f.points)for(let i=0;i<f.points.length;i+=Math.ceil(f.points.length/5))sample(f.points[i]);
        if(samples.length>430)break;
      }
      for(const t of targets){t.nw=t.node.offsetWidth;t.nh=t.node.offsetHeight;}
      const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
      for(const [i,{node,cx,cy,nw,nh,limits}] of targets.entries()){
        if(node.hidden)continue;
        let best=Infinity,left=0,top=0,index=0;
        const old=positions[i];
        let choice=0;
        function assess(x,y){
          const id=index++;
          const l=clamp(x-nw/2,4,w-nw-4),t=clamp(y-nh/2,4,h-nh-4),r=l+nw,b=t+nh;
          const contains=(px,py,p)=>px>=l-p&&px<=r+p&&py>=t-p&&py<=b+p;
          const length=Math.hypot(cx-clamp(cx,l,r),cy-clamp(cy,t,b));
          let cost=Math.abs(length-22)+(old===id?-10:0);
          for(const [x1,y1,x2,y2] of taken)
            if(l<x2+4&&r>x1-4&&t<y2+4&&b>y1-4)cost+=20000;
          if(limits){
            const x=l+nw/2,y=t+nh/2;
            const loss=Math.max(0,limits[0]-x,x-limits[2])+Math.max(0,limits[1]-y,y-limits[3]);
            if(loss>0)cost+=Math.min(1900,loss*12+100);
          }
          if(cost>=best)return;
          for(const p of targets)if(!p.node.hidden&&contains(p.cx,p.cy,10))cost+=4000;
          if(cost>=best)return;
          // Use the visible stems, from the edge of each label to its
          // 3D anchor. Avoid X-shaped callouts and occluded leaders.
          if(leaders.length){
            const ax=clamp(cx,l+3,r-3),ay=clamp(cy,t+3,b-3);
            for(const [a,b,c,d] of leaders){
              if(crosses(ax,ay,cx,cy,a,b,c,d))cost+=950;
              if(contains(a,b,2)||crosses(l,t,r,t,a,b,c,d)||
                crosses(l,t,l,t+nh,a,b,c,d)||crosses(l,t+nh,r,t+nh,a,b,c,d)||
                crosses(r,t,r,t+nh,a,b,c,d))cost+=310;
            }
            for(const [x1,y1,x2,y2] of taken)
              if(crosses(ax,ay,cx,cy,x1,y1,x1,y2)||crosses(ax,ay,cx,cy,x1,y1,x2,y1)||
                crosses(ax,ay,cx,cy,x2,y1,x2,y2)||crosses(ax,ay,cx,cy,x1,y2,x2,y2))cost+=310;
            if(cost>=best)return;
          }
          for(const pt of samples)if(contains(pt[0],pt[1],5))cost+=12;
          if(cost<best){best=cost;top=t;left=l;choice=id;}
        }
        const jump=w<390?15:24;
        for(const gap of [jump,jump+29,jump+60]){
          for(const dir of [-1,1]){
            for(const offset of [0,-.52,.52,-.97,.97])assess(cx+offset*nw,cy+dir*(nh/2+gap));
            for(const offset of [0,-1,1])assess(cx+dir*(nw/2+gap),cy+offset*nh);
          }
        }
        // A narrow portrait view can put multiple targets at the same pixel.
        // A free rectangle may touch any of the existing labels, especially
        // with longer translations. Always include both bottom corners.
        if(best>=(limits?110:300)){
          const xs=[4+nw/2,w/2,w-nw/2-4,cx],ys=[4+nh/2,h-nh/2-4,cy];
          for(const [x1,y1,x2,y2] of taken){
            xs.push(x1-5-nw/2,x2+5+nw/2);
            ys.push(y1-5-nh/2,y2+5+nh/2);
          }
          for(let y=nh/2+4;y<=h-nh/2;y+=nh+4)ys.push(y);
          for(const y of ys)for(const x of xs)assess(x,y);
        }
        positions[i]=choice;
        taken.push([left,top,left+nw,top+nh]);
        const mx=cx-left-1,my=cy-top-1;
        const sx=clamp(mx,2,nw-4),sy=clamp(my,2,nh-4);
        leaders.push([left+1+sx,top+1+sy,cx,cy]);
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
    function cancelGrip(){
      if(!grip)return;
      const g=grip;
      grip=null;
      windowBox.classList.remove("holding-part");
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
      state.textContent="立体装置を表示できません。平面図は操作できます。いったん閉じてから、もう一度お試しください。";
      state.hidden=false;console.warn("3D",spec.id,err);custom?.failure?.(err);
    }

    async function toggle(value){
      open=value;
      const round=++total;
      if(!custom&&location.protocol!=="file:" && (round>1||!new URLSearchParams(location.search).has("view"))){
        const address=new URL(location.href);
        if(open)address.searchParams.set("view","3d");else address.searchParams.delete("view");
        history.replaceState(null,"",address.href);
        const lang=document.getElementById("language");
        lang.href=(ja?"../":"ja/")+"missions.html"+(open?"?view=3d":"")+location.hash;
      }
      tab.setAttribute("aria-expanded",String(open));
      if(!custom?.tab)tab.textContent=open?"立体図を閉じる":"立体装置";
      work.classList.toggle("with-model",open);panel.hidden=!open;
      if(rail)rail.hidden=!open;
      if(custom&&open){reset=true;positions=[];feedback.textContent="";}
      custom?.visibility(open);
      if(!open){detach();return;}
      state.hidden=false;state.textContent="装置を準備中…";
      markers.replaceChildren();
      try{
        const folder="js/missions/",load=custom?.load||script;
        await Promise.all([
          B.create?null:load((ja?"../":"")+"js/vendor/three-lab.min.js").then(()=>load(folder+"hardware.js")),
          B.models.has(spec.id)?null:load(custom?.module||(folder+spec.volume+"-solids.js"))
        ]);
        if(disposed||round!==total||!open)return;
        if(!B.models.has(spec.id))throw Error("unregistered model");
        scene=B.create();
        const {canvas}=scene;
        canvas.tabIndex=0;canvas.setAttribute("role","img");canvas.setAttribute("aria-label",spec.title+" · "+"立体装置");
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
        if(grip&&v.reading)meter.textContent=v.reading;
        schedule();
      },
      dispose(){disposed=true;detach();}
    };
  }
  B.mount=mount;
  B.load=script;
})(window.ProbeLab);
