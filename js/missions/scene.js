/* Vector diagrams use real dial values. Diagram lengths and playback speed are illustrative.
   Keep one scene active. Reuse SVG elements across frames, even for a complex waveform. */
(function (lab) {
  "use strict";
  const scenes=new Map(), palette={
    mint:"#73eccb",gold:"#ffd27b",blue:"#79caff",red:"#ff887a",violet:"#c1a1ff",
    ink:"#ecf7ff",dim:"#90a8c2",steel:"#334d68",bg:"#0b1624"
  };
  const {mint,dim,steel,ink}=palette;
  let target, slot=0, frame=0;
  const namespace="http://www.w3.org/2000/svg";
  function add(tag,attrs,text){
    if(!target)return;
    let e=target.children[slot++];
    if(e?.localName!==tag){
      const replacement=document.createElementNS(namespace,tag);
      if(e)e.replaceWith(replacement);else target.append(replacement);
      e=replacement;
    }
    for(const key in attrs) {
      const value=String(attrs[key]);
      if(e.getAttribute(key)!==value)e.setAttribute(key,value);
    }
    if(text!=null && e.textContent!==String(text))e.textContent=String(text);
  }
  function L(x1,y1,x2,y2,c=dim,width=2,dash=false){
    add("line",{x1,y1,x2,y2,stroke:c,"stroke-width":width,"stroke-dasharray":dash?"5 5":"none"});
  }
  function P(points,stroke=mint,width=2,fill="none",closed=false){
    add(closed?"polygon":"polyline",{points:points.map(p=>p.join(",")).join(" "),stroke,"stroke-width":width,fill});
  }
  function A(x1,y1,x2,y2,c=mint,width=3){
    const d=Math.hypot(x2-x1,y2-y1); if(d<0.1)return;
    const u=(x2-x1)/d,v=(y2-y1)/d,h=Math.min(d*.65,7+width),x=x2-u*h,y=y2-v*h;
    L(x1,y1,x,y,c,width);P([[x2,y2],[x-v*h*.52,y+u*h*.52],[x+v*h*.52,y-u*h*.52]],c,1,c,true);
  }
  function C(cx,cy,r,fill=mint,stroke="none",width=2){add("circle",{cx,cy,r,fill,stroke,"stroke-width":width});}
  function R(x,y,w,h,fill=steel,stroke="none",radius=4){add("rect",{x,y,width:w,height:h,fill,stroke,rx:radius,"stroke-width":1.6});}
  function W(x,y,text,c=ink,size=16){add("text",{x,y,fill:c,"font-size":size,"text-anchor":"middle","dominant-baseline":"central"},text);}
  function S(x1,y1,x2,y2,n=9,amp=7,c=dim){
    const dx=x2-x1,dy=y2-y1,d=Math.hypot(dx,dy)||1,points=[[x1,y1]];
    for(let i=1;i<=2*n;i++){
      const a=(i-.5)/(2*n), z=(i%2?1:-1)*amp;
      points.push([x1+a*dx+z*dy/d,y1+a*dy-z*dx/d]);
    }
    P([...points,[x2,y2]],c);
  }
  function wave(x1,x2,y,amp,cycles,phase=0,c=mint,width=2){
    const n=Math.min(360,Math.max(48,Math.ceil(22*Math.abs(cycles))));
    P(Array.from({length:n+1},(_,i)=>[x1+i*(x2-x1)/n,y+amp*Math.sin(phase+i/n*2*Math.PI*cycles)]),c,width);
  }
  const draw=(id,fn)=>{if(scenes.has(id))throw Error(id);scenes.set(id,fn);};
  // Share the SVG primitives with the interactive instruments. During a history
  // replay there is no SVG target, so no DOM elements need to be allocated.
  function paint(svg, renderFrame) {
    target=svg;slot=0;
    try { return renderFrame(); }
    finally {
      if(target)while(target.children.length>slot)target.lastChild.remove();
      target=null;
    }
  }
  function render(svg,m,r,t){
    paint(svg,()=>scenes.get(m.id)({x:r.x,z:r.z,y:r.ys[0],w:r.ys[1],i:r.i,j:r.j,t}));
  }
  let phase=0.37, activeID;
  const stop=()=>{cancelAnimationFrame(frame);frame=0;};
  function show(parent,m,r,paused) {
    stop();
    const svg=document.createElementNS(namespace,"svg");
    svg.setAttribute("viewBox","0 0 480 160");svg.setAttribute("aria-hidden","true");
    parent.append(svg);
    if(activeID!==m.id) { phase=0.37;activeID=m.id; }
    render(svg,m,r,phase);
    const reduce=matchMedia("(prefers-reduced-motion: reduce)");
    if(paused||reduce.matches)return;
    let then=performance.now();
    function tick(now){
      if(!svg.isConnected||reduce.matches)return;
      if(now-then>=50){
        const elapsed=Math.min(100,now-then);then=now;
        const box=svg.getBoundingClientRect();
        if(!document.hidden&&box.bottom>0&&box.top<innerHeight){
          phase=(phase+elapsed/4000)%1;
          render(svg,m,r,phase);
        }
      }
      frame=requestAnimationFrame(tick);
    }
    frame=requestAnimationFrame(tick);
  }
  lab.art={paint,tools:{...palette,L,A,C,R,P,W,S,wave,draw},scenes,render,show,stop};
})(window.ProbeLab);
