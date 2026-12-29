// node tools/field-teacher-check.js URL chromium [--phone|--tiny] [--all]
// Check the four teaching points without touching any real student's history.
"use strict";
const fs=require("node:fs"),assert=require("node:assert/strict");
const site=new URL("missions.html",process.argv[2]||"http://127.0.0.1:49455/");
const engine=process.argv[3]||"chromium",flag=k=>process.argv.includes("--"+k);
const width=flag("tiny")?320:flag("phone")?390:1280,height=width===320?700:width===390?816:720;
const sample=["freefall","spring","power-lab","pendulum","photoelectric","mirror","gas","lorentz"];
async function run(browser){
  const context=await browser.newContext({viewport:{width,height},serviceWorkers:"block",reducedMotion:"reduce"});
  if(site.protocol==="file:")await context.setOffline(true);
  const p=await context.newPage(),errors=[];
  p.setDefaultTimeout(11000);p.on("pageerror",e=>{console.log("page error",p.url(),e.message);errors.push(e.message);});
  await p.goto(site.href+"#field",{waitUntil:"domcontentloaded",timeout:40000});
  await p.locator(".field-collection").waitFor();
  const entries=await p.locator(".field-sample").evaluateAll(nodes=>nodes.map(n=>n.dataset.sample));
  if(!flag("partial"))assert.equal(entries.length,226);
  const selected=process.argv.find(a=>a.startsWith("--id="))?.slice(5).split(",");
  const ids=selected||(flag("all")?entries:sample.filter(id=>entries.includes(id)));
  const results=[],bad=[],mismatches=[];
  const states=["start","near","change","pass"];
  // Event listeners catch even a temporary write followed by a restoration.
  await p.evaluate(()=>{
    const orig=Storage.prototype.setItem;
    window.writes=[];
    Storage.prototype.setItem=function(k,v){
      if(k.startsWith("field-")||k.startsWith("probe-"))window.writes.push(k);
      return orig.call(this,k,v);
    };
  });
  for(const id of ids){
    for(let v=0;v<3;v++){
      const dest="#"+id+"/teach-field/"+(v+1);
      await p.goto(site.href+dest,{waitUntil:"domcontentloaded"});
      const wait='.field-room[data-field="'+id+'"][data-scenario="'+(v+1)+'"]';
      await p.locator(wait).waitFor();
      const check=await p.evaluate(({states,dest})=>{
        const q=s=>document.querySelector(".field-room "+s);
        const rows=[],mismatch=[];
        const choices=()=>Array.from(document.querySelectorAll(".field-values select"),n=>n.selectedIndex);
        for(const [i,stage] of states.entries()){
          const el=q('[data-point="'+stage+'"]');
          if(!el)throw Error(dest+" "+stage);
          el.click();
          if(el.getAttribute("aria-current")!=="step"||el.hash!==dest+"/"+stage||
             document.getElementById("language").hash!==el.hash)mismatch.push("point "+stage);
          const result=q(".field-result");
          const errors=[];
          for(const box of [document.documentElement,...document.querySelectorAll(".field-room,.field-bench,.field-task,.field-choices,.field-player,.field-result,.field-choices a,.field-room button")]){
            if(box.clientWidth&&box.scrollWidth>box.clientWidth+2)errors.push(box.className||box.nodeName);
          }
          const evidence=q(".field-note")||q(".field-result p");
          if(result.classList.contains("success")!==(i===3)||result.classList.contains("tested")!==(i%2===1))
            mismatch.push("reading "+stage);
          const player=q(".field-player");
          let movie=0;
          if(player&&!player.hidden){
            for(const [n,b] of Array.from(player.querySelectorAll(".film-stops button")).entries()){
              b.click();
              if(b.getAttribute("aria-pressed")!=="true")mismatch.push("playback "+n);
              movie++;
            }
          }
          rows.push({stage,errors,movie,settings:choices(),button:Math.ceil(q(".field-test").getBoundingClientRect().bottom),
            chart:Math.ceil(q(".field-chart").getBoundingClientRect().bottom),
            points:Math.ceil(el.getBoundingClientRect().bottom),
            evidence:result.hidden?0:Math.ceil(evidence.getBoundingClientRect().bottom)});
        }
        const a=rows[1].settings,b=rows[2].settings;
        if(a.filter((i,k)=>i!==b[k]).length!==1||b.some((i,k)=>i!==rows[3].settings[k]))mismatch.push("variable");
        q('[data-action="field-compare"]').click();
        if(!q(".field-comparison[open]")||q(".field-comparison").querySelectorAll(".field-chart svg").length!==2)
          mismatch.push("comparison");
        if(!q('[data-action="field-close"]'))throw Error(dest+" "+JSON.stringify({mismatch,rows,current:location.hash,body:document.body.innerText.slice(-160)}));
        q('[data-action="field-close"]').click();
        return {rows,mismatch};
      },{states,dest});
      for(const info of check.rows){
        results.push({id,v,...info});
        if(info.errors.length)bad.push([dest,info.stage,info.errors]);
      }
      if(check.mismatch.length)mismatches.push([dest,check.mismatch]);
      if(v===0){
        await p.waitForFunction(dest=>location.hash===dest+"/pass",dest);
        await p.waitForFunction(()=>!document.querySelector(".field-modal"));
        await p.locator('[data-action="field-share"]').click();
        const code=p.locator(".field-share[open]");
        const target=new URL(await code.locator("input").inputValue());
        assert.equal(target.hash,"#"+id+"/transfer/1");
        assert.equal(target.search,"");
        assert(target.pathname.endsWith(site.pathname.endsWith("/ja/missions.html")?"/ja/missions.html":"/missions.html"));
        assert.equal(await code.locator("svg").count(),1);
        await p.keyboard.press("Escape");
      }
    }
    if(results.length%360===0)console.log(results.length,"points");
  }
  if(process.env.FIELD_REPORT)fs.writeFileSync(process.env.FIELD_REPORT,JSON.stringify(results)+"\n");
  const writes=await p.evaluate(()=>window.writes);
  console.log(JSON.stringify({site:site.href,engine,width,count:ids.length,points:results.length,frames:results.reduce((n,r)=>n+r.movie,0),
    bad:bad.length,mismatches:mismatches.length,errors:errors.length,writes:writes.length,
    below:Object.fromEntries(["points","chart","evidence","button"].map(k=>[k,results.filter(r=>r[k]>height).length]))}));
  assert.deepEqual(writes,[]);assert.deepEqual(errors,[]);
  assert.deepEqual(bad.slice(0,4),[]);assert.deepEqual(mismatches.slice(0,4),[]);
  await context.close();
}
(async()=>{
  const b=await require("playwright")[engine].launch();
  try{await run(b);}finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
