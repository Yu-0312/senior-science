(function (kit) {
  "use strict";
  // Use categorical slots for nonuniform settings. Do not draw an interpolated
  // curve through unmeasured locations, or use unknown results to choose a scale.
  function node(tag,parent,cls,text) {
    const n=document.createElement(tag);
    if(cls)n.className=cls;if(text!=null)n.textContent=text;
    parent.append(n);return n;
  }
  function plot(parent,m,s,free,choose) {
    const dual=kit.two(m), rank=m.kind==="S";
    const read=k=>kit.read(m,s.v,k);
    const slots=s.rows.map(read), active=read(s.cursor);
    if (free&&!s.rows.includes(s.cursor))slots.push(active);
    const axis=node("div",parent,"axis");
    node("span",axis,"",dual?m.z+" ↓  ·  "+m.x+" →":m.x+" →");
    node("span",axis,"",dual?"測定マップ":rank?"項目の比較":"目盛りの比較");
    const value=k=>s.rows.includes(k)||free&&k===s.cursor;
    function spot(p,r,txt) {
      const known=value(r.k);
      const b=node("button",p,"spot",txt);
      b.type="button";
      b.classList.toggle("recorded",s.rows.includes(r.k));
      b.classList.toggle("picked",!free&&["P","S","T"].includes(m.kind)&&s.pick.includes(r.k));
      b.setAttribute("aria-pressed",String(r.k===s.cursor));
      const caption=m.x+" "+m.xs[r.i].text+(dual?" · "+m.z+" "+m.zs[r.j].text:"");
      b.title=caption+(known?" → "+m.y.map((y,i)=>y+" "+r.values[i]).join(" · "):"");
      b.setAttribute("aria-label",b.title);
      b.dataset.action="slot-"+r.k;
      b.disabled=s.done;
      b.onclick=()=>choose(r.i,r.j);
      return b;
    }
    if(dual){
      const viewport=node("div",parent,"matrix-wrap");
      const grid=node("div",viewport,"matrix");
      grid.style.setProperty("--cols",m.xs.length);
      node("span",grid);
      for(const x of m.xs)node("span",grid,"tick",x.text);
      m.zs.forEach((z,j)=>{
        node("span",grid,"tick",z.text);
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
    node("span",note,"", "○ 記録済み");
    node("span",note,"", "▣ 現在の設定");
    if(dual&&m.kind==="D")node("span",note,"",m.y[0]);
    else if(!dual)node("span",note,"", "横軸は選択肢の順");
  }
  kit.plot=plot;
})(window.ProbeLab);
