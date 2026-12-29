/* Optional filtering, with complete links still usable without JavaScript. */
(function(){
  "use strict";
  const controls=document.getElementById("catalog-filter");
  if(!controls)return;
  const search=controls.querySelector("input"),select=controls.querySelector("select");
  const count=controls.querySelector("[role=status]");
  const normalize=s=>s.normalize("NFKC").toLowerCase().replace(/\s/g,"");
  const groups=Array.from(document.querySelectorAll(".catalog-unit"),section=>{
    const title=section.querySelector("h2").firstChild.textContent;
    return {section,rows:Array.from(section.querySelectorAll("li"),item=>({
      item,index:normalize(item.dataset.id+item.dataset.no+title+item.textContent)
    }))};
  });
  const total=groups.reduce((n,g)=>n+g.rows.length,0);
  function filter(){
    const term=normalize(search.value);let found=0;
    for(const {section,rows} of groups){
      const active=!select.value||section.dataset.unit===select.value;
      let n=0;
      for(const {item,index} of rows){
        item.hidden=!active||!index.includes(term);
        if(!item.hidden)n++;
      }
      section.hidden=!n;
      found+=n;
    }
    count.textContent=found+" / "+total;
  }
  controls.hidden=false;filter();
  controls.querySelector("button").onclick=()=>{search.value=select.value="";filter();search.focus();};
  select.addEventListener("change",filter);
  search.addEventListener("input",filter);
  window.addEventListener("pageshow",filter);
})();
