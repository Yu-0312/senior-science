/* A physical measurement and its two projections share the same cursor.
   Previewing a rail is transient. Only the host may record a reading. */
(function(kit){
  "use strict";
  const B=kit.spatial;
  const M=kit.measure;
  // Five stage buttons share a narrow lower rail. Keep the full action in
  // the accessible name and the title even when the scenery is named alone.
  const compact=new Map([
    ["月をつるす","月"],["城をつるす","城"],["森をつるす","森"],["雲をつるす","雲"],["波をつるす","波"],
    ["ロープを下へ引く","下へ引く"],["試験車のバラストを調整する","おもり"],["緩衝時間を変える","緩衝時間"],["等減速試験を開始する","減速を開始"]
  ]);
  M.mount=function({root,stage,tab,el,button,m,free,select,selectVariant,read,announce,fail}){
    const d=M.device(m),files=M.source(m.id),id="measure-"+m.id;
    const still=matchMedia("(prefers-reduced-motion: reduce)");
    const dock=el("div","meter-dock",stage);
    const lower=el("div","meter-footer",stage);
    const current=el("p","meter-label",lower);
    const motion=el("div","meter-player",lower);
    const play=button(motion,"chip","再生",togglePlay,"meter-play");
    const scrub=el("input","",motion);
    Object.assign(scrub,{type:"range",min:0,max:100,step:1,value:100});
    scrub.setAttribute("aria-label","再生位置");
    const stamp=el("output","",motion,"100%");
    stamp.setAttribute("aria-live","off");
    let task=null,cursor=0,open=false,disposed=false,t=1,playing=false,af=0,dragging=false;
    const model=B.mount({
      root,work:stage,bench:dock,bar:null,el,button,
      spec:{id,title:m.title,volume:true},grab,interact,
      custom:{
        tab,keepCamera:true,readoutPriority:true,module:files.module,
        layoutKey:state=>JSON.stringify(state.base),
        load(path){
          // The parts kit defines shared physical primitives, not a model.
          return path===files.module?B.load(files.kit).then(()=>B.load(path)):B.load(path);
        },
        compact,marker:(i,part)=>part.label,
        decorate(node,i,part){
          const key=part.key;
          node.dataset.key=key||"";
          if(!key)return;
          if(key==="read"){
            node.dataset.tool="read";
            const action=task?.rows.includes(cursor)?"再生":"測定";
            const name=node.dataset.short?node.textContent+" · "+part.label:part.label;
            node.setAttribute("aria-label",name+" · "+action);
            node.title=part.label+" · "+action;
          }else if(key==="v"&&free&&selectVariant){
            node.dataset.tool="variant";
            node.setAttribute("aria-label",part.label);
            node.title=part.label;
            if(!node.dataset.vKeys){
              node.dataset.vKeys="1";
              node.addEventListener("keydown",e=>{
                if(e.altKey||e.ctrlKey||e.metaKey||!free||!selectVariant||!task||task.done||node.dataset.key!=="v")return;
                const n=m.zs.length;
                const next=e.key==="Home"?0:e.key==="End"?n-1:
                  /Arrow(Left|Up)/.test(e.key)?(task.v+n-1)%n:
                  /Arrow(Right|Down)/.test(e.key)?(task.v+1)%n:null;
                if(next==null)return;
                e.preventDefault();e.stopPropagation();
                chooseV(next);
              });
            }
          }else{
            delete node.dataset.tool;
            if(!node.dataset.short)node.setAttribute("aria-label",part.label);
          }
        },
        moving:()=>playing,
        visibility(value){open=value;},
        failure(){
          if(!disposed&&open)fail();
        }
      }
    });
    const top=model.panel.querySelector(".camera-tools");
    top.querySelector('[data-action="volume-close"]').hidden=true;
    const angles=button(top,"chip","視点",showTools,"meter-angles");
    angles.setAttribute("aria-expanded","false");
    angles.setAttribute("aria-controls",model.views.id="meter-camera");
    model.views.hidden=true;
    function showTools(){
      model.views.hidden=!model.views.hidden;
      angles.setAttribute("aria-expanded",String(!model.views.hidden));
    }
    const label=model.label;
    // Camera choices do not move the lab cursor or invalidate a reading.
    label.title="操作ラベルの表示を切り替える";
    function redraw(k=cursor,q=t,v=task?.v){
      if(disposed||!open||!task)return;
      const snap=free&&Number.isInteger(v)&&v!==task.v?{...task,v,rows:[],reference:undefined}:task;
      const frame=d.frame(snap,k,q,free),p=frame.state.base;
      model.update(frame,!!task.done);
      const wording=frame.reading+(p.show?"":" · 未測定");
      if(current.textContent!==wording)current.textContent=wording;
    }
    function choose(k){
      if(disposed||!open||task.done)return;
      stop();t=1;
      if(k!==cursor){const {i,j}=d.from(k);select(i,j);}
      else refresh();
    }
    function chooseV(v){
      if(disposed||!open||!free||!selectVariant||task.done)return;
      stop();t=1;
      if(v!==task.v)selectVariant(v);
      else refresh();
    }
    function interact(c,part){
      if(!open||!c||!part||disposed||task.done)return;
      if(c.key==="read"){
        if(task.rows.includes(cursor)){start(0);return;}
        stop();
        read();
      }else if(c.key[0]==="v"){
        if(free&&selectVariant)chooseV(d.selectVariant(task.v,c.key));
      }else choose(d.select(cursor,c.key));
    }
    function grab(part){
      if(!open||disposed||task.done)return;
      const old=cursor,oldV=task.v,state=task;
      const isV=part.key[0]==="v";
      if(isV&&(!free||!selectVariant))return;
      const at=p=>isV?d.selectVariant(oldV,part.key,p):d.select(old,part.key,p);
      const valid=()=>open&&!disposed&&old===cursor&&oldV===task.v&&state===task&&!state.done;
      stop();dragging=true;
      return {
        preview:p=>{
          if(valid()){
            if(isV)redraw(old,1,at(p));
            else redraw(at(p),1);
          }
        },
        commit(p){
          dragging=false;
          if(valid()){
            if(isV)chooseV(at(p));
            else choose(at(p));
          }else refresh();
        },
        cancel(){dragging=false;refresh();}
      };
    }
    function progress(){
      const percent=Math.round(t*100);
      if(+scrub.value!==percent)scrub.value=percent;
      const text=percent+"%";
      if(stamp.textContent!==text)stamp.textContent=text;
    }
    function stop(){
      cancelAnimationFrame(af);af=0;playing=false;
      play.textContent=t>0&&t<1?"続ける":"再生";
      stage.classList.remove("meter-playing");
    }
    function togglePlay(){
      if(playing){stop();redraw();return;}
      start(t===1?0:t);
    }
    function start(at){
      if(!open||disposed||dragging||motion.hidden)return;
      stop();
      let first=null,last=-Infinity;
      playing=true;play.textContent="一時停止";t=at;
      stage.classList.add("meter-playing");
      function tick(now){
        if(!playing||disposed||!open)return;
        if(first===null)first=now;
        t=Math.min(1,at+(now-first)/2600);
        if(t>=1){stop();progress();redraw();return;}
        if(now-last>=48){
          progress();redraw();last=now;
        }
        af=requestAnimationFrame(tick);
      }
      af=requestAnimationFrame(tick);
    }
    scrub.addEventListener("input",()=>{
      t=+scrub.value/100;stop();progress();redraw();
    });
    function refresh(){
      if(!task||!open||disposed)return;
      motion.hidden=!(free||task.rows.includes(cursor));
      progress();redraw();
    }
    function hide(){
      if(!open)return;
      stop();model.toggle(false);
    }
    function interrupt(){
      if(!playing)return;
      stop();redraw();
    }
    const visibility=()=>{if(document.hidden)interrupt();};
    document.addEventListener("visibilitychange",visibility);
    still.addEventListener("change",interrupt);
    return {
      update(s,k){
        const changed=task!==s||cursor!==k;
        if(dragging)model.cancelGrip();
        task=s;cursor=k;
        if(changed){t=1;stop();}
        if(!open)model.toggle(true);
        refresh();
      },
      afterRead(){
        if(!open)return;
        if(!still.matches)start(0);
        else{t=1;stop();refresh();}
      },
      hide,
      dispose(){
        disposed=true;stop();model.dispose();
        document.removeEventListener("visibilitychange",visibility);
        still.removeEventListener("change",interrupt);
      }
    };
  };
})(window.ProbeLab);
