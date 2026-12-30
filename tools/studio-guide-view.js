// Inlined in the single-file guide by build-studio-guide.js. Reuse the exact
// recorded state and geometry of the classroom demo. No storage or network.
const projection=(()=>{
  const scene=$("scene"),box=$("solid"),B=ProbeLab.spatial;
  let id,frame,model,display,az,el,source,drag,request;
  function render(){
    if(box.hidden||!box.clientWidth||!frame)return;
    model ||= B.build(id,frame);
    if(!display){
      display=B.create();
      box.replaceChildren(display.canvas);
      display.canvas.addEventListener("webglcontextrestored",schedule);
    }
    const view=source?{az,el}:model.camera;
    display.paint(model,{az:view.az,el:view.el,width:box.clientWidth,height:box.clientHeight,dpr:Math.min(2,devicePixelRatio||1)});
    box.setAttribute("aria-label","立體器材，"+$("name").textContent+"。"+frame.reading+"。方向鍵旋轉，Home 復位。");
    box.dataset.node=String(index);
    box.dataset.id=id;
  }
  function schedule(){
    if(!request)request=requestAnimationFrame(()=>{request=0;render();});
  }
  function angle(name,h,v){
    source=name;
    az=h;
    el=Math.min(89,Math.max(-75,v||0));
    for(const b of $("angles").querySelectorAll("button"))
      b.setAttribute("aria-pressed",String(b.id===(source||"home")));
    schedule();
  }
  function showModel(on){
    scene.toggleAttribute("hidden",on);
    box.hidden=$("angles").hidden=!on;
    $("flat").setAttribute("aria-pressed",String(!on));
    $("model").setAttribute("aria-pressed",String(on));
    drag=null;
    if(on)render();
    bookmark();
  }
  $("flat").onclick=()=>showModel(false);
  $("model").onclick=()=>showModel(true);
  $("front").onclick=()=>angle("front",0,0);
  $("side").onclick=()=>angle("side",90,0);
  $("above").onclick=()=>angle("above",0,89);
  $("home").onclick=()=>angle(null);
  box.onpointerdown=e=>{
    if(e.button!==0||drag||!model)return;
    box.focus({preventScroll:true});
    drag={x:e.clientX,y:e.clientY,id:e.pointerId,az:source?az:model.camera.az,el:source?el:model.camera.el};
    box.setPointerCapture(e.pointerId);
  };
  box.onpointermove=e=>{
    if(drag?.id===e.pointerId)angle("orbit",drag.az+(e.clientX-drag.x)*0.55,drag.el-(e.clientY-drag.y)*0.42);
  };
  box.onpointerup=box.onpointercancel=box.onlostpointercapture=e=>{
    if(drag?.id===e.pointerId)drag=null;
  };
  box.onkeydown=e=>{
    if(!model||e.altKey||e.ctrlKey||e.metaKey)return;
    const a=source?az:model.camera.az,b=source?el:model.camera.el;
    switch(e.key){
      case "ArrowRight":angle("orbit",a+12,b);break;
      case "ArrowLeft":angle("orbit",a-12,b);break;
      case "ArrowUp":angle("orbit",a,b+8);break;
      case "ArrowDown":angle("orbit",a,b-8);break;
      case "Home":angle(null);break;
      default:return;
    }
    e.preventDefault();
  };
  new ResizeObserver(schedule).observe(box);
  window.addEventListener("beforeprint",render);
  window.addEventListener("afterprint",schedule);
  function notes(show){
    $("reveal").setAttribute("aria-expanded",String(show));
    $("reveal").textContent=show?"收起講解":"顯示講解";
    $("prompts").scrollTop=0;
  }
  function qr(show){
    document.body.classList.toggle("show-qr",show);
    $("qr-toggle").setAttribute("aria-expanded",String(show));
    $("qr-toggle").textContent=show?"關閉學生碼":"學生碼";
  }
  const projecting=()=>document.body.classList.contains("projecting");
  function present(on){
    document.body.classList.toggle("projecting",on);
    $("present").setAttribute("aria-pressed",String(on));
    $("present").textContent=on?"離開投影":"投影顯示";
    notes(false);qr(false);
    if(on)window.scrollTo(0,0);
    schedule();
    requestAnimationFrame(track);
  }
  function track(){
    if(!projecting())return;
    const row=$("nodes").querySelector("[aria-current=true]");
    if(row)row.scrollIntoView({block:"nearest"});
  }
  $("reveal").onclick=()=>notes($("reveal").getAttribute("aria-expanded")!=="true");
  $("qr-toggle").onclick=()=>qr(!document.body.classList.contains("show-qr"));
  $("present").onclick=()=>present(!projecting());
  matchMedia("(min-width:940px) and (min-height:595px)").addEventListener("change",e=>{
    if(!e.matches&&projecting())present(false);
  });
  return {hideNotes:()=>{notes(false);requestAnimationFrame(track);},update(next,observation){
    if(next!==id)angle(null);
    id=next;
    frame=observation;
    model=null;
    drag=null;
    if(!box.hidden)render();
  }};
})();
