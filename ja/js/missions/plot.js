(function (kit) {
  "use strict";
  // Use categorical slots for nonuniform settings. Do not draw an interpolated
  // curve through unmeasured locations, or use unknown results to choose a scale.
  function node(tag,parent,cls,text) {
    const n=document.createElement(tag);
    if(cls)n.className=cls;if(text!=null)n.textContent=text;
    parent.append(n);return n;
  }
  function plot(parent,m,s,free,choose,scroll={top:0,left:0}) {
    const dual=kit.two(m), rank=m.kind==="S";
    const read=k=>kit.read(m,s.v,k);
    const slots=s.rows.map(read), active=read(s.cursor);
    if (free&&!s.rows.includes(s.cursor))slots.push(active);
    const axis=node("div",parent,"axis");
    node("span",axis,"",dual?m.z+" ↓  ·  "+m.x+" →":m.x+" →");
    node("span",axis,"",dual?"測定マップ":rank?"項目の比較":"目盛りの比較");
    const value=k=>s.rows.includes(k)||free&&k===s.cursor;
    let selected;
    function spot(p,r,txt) {
      const known=value(r.k);
      const b=node("button",p,"spot",txt);
      b.type="button";
      b.classList.toggle("recorded",s.rows.includes(r.k));
      b.classList.toggle("preview-value",known&&!s.rows.includes(r.k));
      b.classList.toggle("picked",!free&&["P","S","T"].includes(m.kind)&&s.pick.includes(r.k));
      b.setAttribute("aria-pressed",String(r.k===s.cursor));
      const caption=m.x+" "+m.xs[r.i].text+(dual?" · "+m.z+" "+m.zs[r.j].text:"");
      b.title=caption+(known?" → "+m.y.map((y,i)=>y+" "+r.values[i]).join(" · "):"");
      const status=s.rows.includes(r.k)?"記録済み":known?"測定前のプレビュー":"未測定";
      b.setAttribute("aria-label",b.title+" · "+status);
      b.dataset.action="slot-"+r.k;
      b.disabled=s.done;
      b.tabIndex=r.k===s.cursor?0:-1;
      if(r.k===s.cursor)selected=b;
      b.onclick=()=>choose(r.i,r.j);
      b.addEventListener("keydown",e=>{
        if(e.ctrlKey||e.altKey||e.metaKey||!["ArrowRight","ArrowLeft","ArrowUp","ArrowDown","Home","End"].includes(e.key))return;
        e.preventDefault();
        let i=r.i,j=r.j;
        if(e.key==="Home")i=0;
        else if(e.key==="End")i=m.xs.length-1;
        else if(dual&&/Up|Down/.test(e.key))j+=e.key==="ArrowUp"?-1:1;
        else i+=/Left|Up/.test(e.key)?-1:1;
        if(!m.xs[i]||(dual&&!m.zs[j]))return;
        // The view is rebuilt on every change. Find the new, selected cell.
        const bench=parent.parentNode;
        choose(i,j);
        bench.querySelector('.spot[aria-pressed="true"]')?.focus({preventScroll:true});
      });
      return b;
    }
    if(dual){
      const viewport=node("div",parent,"matrix-wrap");
      const grid=node("div",viewport,"matrix");
      grid.style.setProperty("--cols",m.xs.length);
      node("span",grid,"tick corner");
      for(const x of m.xs)node("span",grid,"tick x-tick",x.text);
      m.zs.forEach((z,j)=>{
        node("span",grid,"tick z-tick",z.text);
        m.xs.forEach((x,i)=>{
          const k=kit.key(m,i,j),d=read(k), measured=value(k);
          spot(grid,d,measured?d.values[0]:s.cursor===k?"⊕":"·");
        });
      });
    }else{
      const view=node("div",parent,"chart");
      const ys=slots.map(r=>r.ys[0]), low=Math.min(0,...ys), high=Math.max(0,...ys);
      const pct=y=>low===high?50:8+84*(y-low)/(high-low);
      const zero=pct(0);
      const ticks=node("div",view,"yticks");
      for (const v of new Set([high,0,low])) {
        const label=node("span",ticks,"",kit.format(v));
        label.style.bottom=pct(v)+"%";
      }
      const data=node("div",view,"points");
      data.style.setProperty("--n",m.xs.length);
      data.style.setProperty("--base",zero+"%");
      const longest=Math.max(...m.xs.map(x=>x.text.length));
      data.style.setProperty("--step",Math.max(3,Math.min(10,longest*.36))+"rem");
      m.xs.forEach((x,i)=>{
        const r=read(i), b=spot(data,r,"");
        if (value(i)) {
          const y=pct(r.ys[0]);
          b.style.setProperty("--y",y+"%");
          const band=node("i",b,"bar");
          band.style.bottom=Math.min(zero,y)+"%";
          band.style.height=Math.abs(zero-y)+"%";
          node("i",b,"dot");
        }else node("i",b,"unknown","·");
        const label=node("span",b,"axis-name",x.text);
        if (x.text.length>8)label.classList.add("long");
      });
    }
    const note=node("p",parent,"legend");
    if(!dual)node("span",note,"", "○ 記録済み");
    if(!dual&&parent.querySelector(".picked"))node("span",note,"","◆ 選択済み");
    if(free&&!s.rows.includes(s.cursor))node("span",note,"","測定前のプレビュー");
    node("span",note,"", "▣ 現在の設定");
    if(dual&&m.kind==="D")node("span",note,"",m.y[0]);
    else if(!dual)node("span",note,"", "横軸は選択肢の順");
    // Scroll only the data pane. Keep the full selected cell in view, past
    // both sticky scales, even after a re-render in the lower-right corner.
    const viewport=parent.querySelector(".matrix-wrap,.chart");
    viewport.scrollLeft=scroll.left;viewport.scrollTop=scroll.top;
    const corner=viewport.querySelector(".corner");
    function reveal(){
      const scale=corner?.getBoundingClientRect(),pane=viewport.getBoundingClientRect(),cell=selected.getBoundingClientRect();
      const left=(scale?.right??pane.left)+3,top=(scale?.bottom??pane.top)+3;
      if(cell.left<left)viewport.scrollLeft-=left-cell.left;
      else if(cell.right>pane.left+viewport.clientWidth-3)viewport.scrollLeft+=cell.right-pane.left-viewport.clientWidth+3;
      if(dual){
        if(cell.top<top)viewport.scrollTop-=top-cell.top;
        else if(cell.bottom>pane.top+viewport.clientHeight-3)viewport.scrollTop+=cell.bottom-pane.top-viewport.clientHeight+3;
      }
    }
    selected.addEventListener("focus",reveal);
    reveal();
    // Never show half a number (e.g. 1.4 looking like 4 behind a sticky
    // header). Read bounds as a batch before updating any classes.
    const marks=viewport.querySelectorAll(".spot,.x-tick,.z-tick");
    function trim(){
      const edge=corner?.getBoundingClientRect(),pane=viewport.getBoundingClientRect();
      const right=pane.left+viewport.clientWidth,bottom=pane.top+viewport.clientHeight;
      const clipped=Array.from(marks,n=>{
        const r=n.getBoundingClientRect();
        return (!n.classList.contains("z-tick")&&(r.left<(edge?.right??pane.left)-1||r.right>right+1))
          || (dual&&!n.classList.contains("x-tick")&&(r.top<edge.bottom-1||r.bottom>bottom+1));
      });
      marks.forEach((n,i)=>n.classList.toggle("clipped",clipped[i]));
    }
    viewport.addEventListener("scroll",trim,{passive:true});
    trim();
    if(typeof ResizeObserver!=="undefined"){
      const observer=new ResizeObserver(()=>{reveal();trim();});
      observer.observe(viewport);
      return ()=>observer.disconnect();
    }
  }
  kit.plot=plot;
})(window.ProbeLab);
