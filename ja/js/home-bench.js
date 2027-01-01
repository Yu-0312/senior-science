/* First experiment on the cover. Small-angle pendulum with no damping.
   The arm, trace and time display share a single clock. Changing length
   releases the bob from rest so two runs start at the same amplitude. */
(function(){
  "use strict";
  const get=id=>document.getElementById(id);
  const figure=get("swing-bench");
  if(!figure)return;
  const reduce=matchMedia("(prefers-reduced-motion: reduce)");
  const play=get("swing-pause"),slider=get("swing-length");
  const trace=get("ss-trace"),dot=get("ss-tick"),arm=get("ss-arm"),length=get("swing-value");
  const amp=Math.PI/12,g=9.8;
  const bob=get("ss-ball"),link=figure.querySelector(".specimen-link");
  const pin=get("swing-pin"),ghost=get("ss-reference"),past=get("ss-reference-trace");
  const baseline=get("ss-baseline"),question=get("ss-question");
  const prompt=question.textContent;
  let drag=null,reference=null;
  let r=0,clock=0,omega=0,running=!reduce.matches,visible=false,request=0,stamp;
  function pose(){
    const angle=amp*Math.cos(clock);
    arm.setAttribute("transform","rotate("+(-angle*180/Math.PI)+" 304 38)");
    get("ss-shadow").setAttribute("cx",304+r*Math.sin(angle));
    // Use one timebase for the two traces. Both bobs start at rest.
    moveTrace(trace,clock,omega);
    dot.setAttribute("cy",68+18*Math.cos(clock));
    if(reference){
      ghost.setAttribute("transform","rotate("+(-15*Math.cos(reference.phase))+" 304 38)");
      moveTrace(past,reference.phase,reference.rate);
    }
  }
  // The scope shows three seconds at 35 px/s. Cache those three seconds
  // plus one period, then move the curve under the fixed clip on each tick.
  // This avoids building and parsing two SVG paths on every animation frame.
  function plot(path,rate){
    const end=116+Math.ceil(2*Math.PI*35/rate);
    let d="";
    for(let x=11;x<=end;x++){
      const y=68+18*Math.cos((x-116)*rate/35);
      d+=(x===11?"M":"L")+x+" "+y.toFixed(2);
    }
    path.setAttribute("d",d);
  }
  function moveTrace(path,phase,rate){
    path.setAttribute("transform","translate("+(-phase*35/rate)+" 0)");
  }
  function setLength(){
    clock=0;
    const L=Number(slider.value)/100;
    omega=Math.sqrt(g/L);r=132*L;
    plot(trace,omega);
    const dx=r*Math.sin(amp),y=38+r*Math.cos(amp);
    const period=(2*Math.PI/omega).toFixed(reference ? 3 : 2),sec=period+" s";
    length.textContent=L.toFixed(2)+" m";
    link.href="#pendulum?step=try&s=0~"+L+"_1~"+g+"_2~15";
    get("ss-period").textContent=sec;
    get("ss-period").setAttribute("font-size",reference ? 18 : 21);
    if(reference){
      reference.phase=0;
      question.textContent=reference.cm===+slider.value ? "長さを変えて 2 つの振り子を比べよう。" :
        (+slider.value>reference.cm ? "周期が延びた分 " : "周期が縮んだ分 ") + Math.abs(period-reference.period).toFixed(3)+" s";
    }
    slider.setAttribute("aria-valuetext",length.textContent+" · "+"周期は約 "+sec+(reference ? " · "+question.textContent : ""));
    slider.style.setProperty("--fill",100*(slider.value-25)/119+"%");
    get("ss-string").setAttribute("d","M304 38V"+(38+r));
    bob.setAttribute("transform","translate(304 "+(38+r)+")");
    get("ss-ll").setAttribute("y",44+r/2);
    get("ss-length").setAttribute("d","M343 38H431M"+(329+dx)+" "+(38+r)+"H431M423 38v"+r);
    get("ss-fan").setAttribute("d","M"+(304-dx)+" "+y+"L304 38L"+(304+dx)+" "+y);
    get("ss-arc").setAttribute("d","M"+(304-dx)+" "+y+"A"+r+" "+r+" 0 0 0 "+(304+dx)+" "+y);
    pose();
  }
  function frame(t){
    if(stamp!==undefined){
      const elapsed=(t-stamp)/1000;
      clock=(clock+omega*elapsed)%(2*Math.PI);
      if(reference)reference.phase=(reference.phase+reference.rate*elapsed)%(2*Math.PI);
    }
    stamp=t;pose();
    request=requestAnimationFrame(frame);
  }
  function sync(){
    play.textContent=running?"一時停止":"再生";
    play.classList.toggle("playing",running);
    cancelAnimationFrame(request);stamp=undefined;
    if(running&&!drag&&visible&&!document.hidden)request=requestAnimationFrame(frame);
  }
  // Invert height in the SVG's coordinates. Pointer capture lets a short
  // string be lengthened in one gesture, even when the bob moves sideways.
  bob.onpointerdown=e=>{
    if(drag||e.button!==0)return;
    const matrix=bob.ownerSVGElement.getScreenCTM();
    if(!matrix?.d)return;
    drag={id:e.pointerId,y:e.clientY,cm:+slider.value,scale:matrix.d*1.32*Math.cos(amp)};
    bob.setPointerCapture(e.pointerId);bob.classList.add("moving");sync();
  };
  bob.onpointermove=e=>{
    if(e.pointerId!==drag?.id)return;
    slider.value=drag.cm+Math.round((e.clientY-drag.y)/drag.scale);setLength();
  };
  bob.onlostpointercapture=bob.onpointercancel=bob.onpointerup=e=>{
    if(e.pointerId!==drag?.id)return;
    if(e.type==="pointercancel"){slider.value=drag.cm;setLength();}
    drag=null;bob.classList.remove("moving");sync();
  };
  slider.addEventListener("input",setLength);
  pin.addEventListener("click",()=>{
    if(reference){
      reference=null;
      past.removeAttribute("d");
      question.textContent=prompt;
      pin.textContent="比較に残す";
    }else{
      reference={cm:+slider.value,period:(2*Math.PI/omega).toFixed(3),rate:omega,phase:0};
      // Both runs start at phase zero.
      past.setAttribute("d",trace.getAttribute("d"));
      ghost.firstElementChild.setAttribute("d","M304 38V"+(38+r));
      ghost.lastElementChild.setAttribute("cy",38+r);
      baseline.textContent=length.textContent+" · "+reference.period+" s";
      pin.textContent="比較を解除";
    }
    ghost.setAttribute("visibility",reference?"visible":"hidden");
    pin.setAttribute("aria-pressed",String(!!reference));
    baseline.hidden=!reference;get("ss-law").hidden=!!reference;
    setLength();sync();
  });
  play.addEventListener("click",()=>{running=!running;sync();});
  reduce.addEventListener?.("change",e=>{if(e.matches){running=false;sync();}});
  document.addEventListener("visibilitychange",sync);
  if(window.IntersectionObserver){
    new IntersectionObserver(([e])=>{visible=e.isIntersecting;sync();}).observe(figure);
  }else visible=true;
  setLength();sync();
})();
