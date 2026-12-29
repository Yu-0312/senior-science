/* Read-only camera over the editor's live simulation. No duplicated clock,
   solver or saved scene. Editing resumes on the board when the dialog closes. */
(function(LAB,B) {
  "use strict";
  function el(tag,cls,parent,text){
    const n=document.createElement(tag);if(cls)n.className=cls;
    if(text!==undefined)n.textContent=text;
    parent?.append(n);return n;
  }
  function button(parent,cls,text,fn,key){
    const b=el("button",cls,parent,text);b.type="button";
    b.dataset.action=key;b.addEventListener("click",fn);return b;
  }
  LAB.makeSpace=function({state,sim,ui,world,endsOf,terms,termPos,getRays,contentBounds,readoutsFor,play,stepOnce,reset}){
    const stage=document.getElementById("lab-stage");
    const bar=el("div","lab-space-trigger",stage);
    const work=el("dialog","lab-space-dialog",document.body);
    work.setAttribute("aria-labelledby","volume-title");
    const bench=el("div","lab-space-controls",work);
    const time=el("span","lab-space-time",bench);
    const run=button(bench,"chip","播放",()=>{play();refresh();},"lab-space-play");
    button(bench,"chip","單步",()=>{stepOnce();refresh();},"lab-space-step");
    const restart=button(bench,"chip","重設",()=>{reset();bounds=contentBounds();refresh();},"lab-space-reset");
    const instrument=el("select","",bench);
    instrument.setAttribute("aria-label","選擇要觀察的器材");
    instrument.addEventListener("change",()=>refresh());
    const read=el("div","lab-space-read",work);
    read.setAttribute("aria-label","讀數");
    const spec={id:"lab-board",title:"自訂實驗室",volume:"lab-board"};
    let bounds=null,last=-Infinity,open=false,dirty=false;
    const viewer=B.mount({root:stage,work,bench,bar,el,button,spec,custom:{
      visibility(value){
        open=value;
        if(!open){
          if(sim.status==="running")play();
          work.close();
          return;
        }
        if(sim.status==="running")play();
        bounds=contentBounds();
        instrument.replaceChildren();
        const counts={};
        for(const it of state.items){
          const name=LAB.types[it.type].name;
          counts[name]=(counts[name]||0)+1;
          el("option","",instrument,name+" "+counts[name]).value=it.id;
        }
        const choice=state.items.find(it=>it.id===ui.sel)||state.items.find(it=>readoutsFor(it).length);
        if(choice)instrument.value=choice.id;
        work.showModal();refresh();run.focus({preventScroll:true});
        work.scrollTop=0;
      }
    }});
    const note=work.querySelector(".volume-instruction");
    note.textContent="拖曳或用方向鍵轉動鏡頭。運動與光路沿原平面計算，回到實驗台可移動器材。";
    work.querySelector('[data-action="volume-close"]').textContent="回實驗台";
    work.addEventListener("cancel",e=>{e.preventDefault();viewer.toggle(false);});
    work.addEventListener("close",()=>{if(open&&!work.open)viewer.toggle(false);});
    function refresh(){
      dirty=true;restart.disabled=sim.status==="edit";
      run.textContent=sim.status==="running"?"暫停":"播放";
      time.textContent="t = "+sim.t.toFixed(2)+" s";
    }
    function tick(now){
      if(!open||!bounds)return;
      const cpu=work.querySelector('canvas[data-engine="cpu"]');
      if(!dirty&&(sim.status!=="running"||now-last<(cpu?155:45)))return;
      last=now;
      const inspect=instrument.value;
      const base={state,rays:getRays(),bounds,world,endsOf,terms,termPos,inspect};
      viewer.update({state:{base,prior:[]},controls:new Map()},true);
      time.textContent="t = "+sim.t.toFixed(2)+" s";
      const selected=state.items.find(it=>it.id===inspect);
      const rows=selected?readoutsFor(selected):[];
      read.hidden=!rows.length;
      for(let j=0;j<rows.length;j++){
        const [label,value]=rows[j];
        const box=read.children[j]||el("div","",read);
        if(!box.firstChild){el("span","",box);el("b","",box);}
        if(box.firstChild.textContent!==label)box.firstChild.textContent=label;
        if(box.lastChild.textContent!==value)box.lastChild.textContent=value;
      }
      while(read.children.length>rows.length)read.lastChild.remove();
      dirty=false;
    }
    return {tick,get open(){return open;}};
  };
})(window.PhysicsLabLab,window.ProbeLab.spatial);
