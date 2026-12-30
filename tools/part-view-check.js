// node tools/part-view-check.js URL chromium [--all] [--cpu] [--phone] [--tiny]
// Real projected pins, quiz feedback and camera. Does not write run history.
"use strict";
const assert=require("node:assert/strict");
const fs=require("node:fs");
const base=new URL("missions.html?view=3d",process.argv[2]||"http://127.0.0.1:49455/");
const engine=process.argv[3]||"chromium";
const option=s=>process.argv.includes("--"+s),dir=process.env.PART_SHOTS;
const sample=["pendulum","projectile","photoelectric","double-slit","uniform-accel","gas-laws","solar-cell","doppler","collision","pendulum-measure-g","parallel-plate-capacitor","bohr-hydrogen","x-ray-tube"];
const width=option("tiny")?320:option("phone")?390:1280;
async function check(b){
  const ctx=await b.newContext({viewport:{width,height:width===320?700:width<600?840:720},serviceWorkers:"block",
    reducedMotion:"reduce",hasTouch:width<600,isMobile:width<600&&engine!=="firefox"});
  if(base.protocol==="file:")await ctx.setOffline(true);
  if(option("cpu")&&engine!=="chromium")await ctx.addInitScript(()=>{
    const get=HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext=function(kind,...args){
      return kind.startsWith("webgl")?null:get.call(this,kind,...args);
    };
  });
  const p=await ctx.newPage(),errs=[],bad=[];
  p.on("pageerror",e=>errs.push(e.message));p.setDefaultTimeout(12000);
  if(dir)fs.mkdirSync(dir,{recursive:true});
  const q=s=>p.locator(s),shot=async n=>{if(dir)await p.screenshot({path:dir+"/"+n+".png"});};
  await p.addInitScript(d=>localStorage.setItem("pl-theme",JSON.stringify(d?"dark":"light")),option("dark"));
  let pins=0,correct=0,links=0;
  try{
    await p.goto(base.href+"#pendulum/parts");
    await q(".parts-view .volume[data-ready=true]").waitFor();
    const ids=await p.evaluate(()=>Array.from(ProbeLab.studio.labs.keys()));
    assert.equal(ids.length,226);
    for(const id of option("all")?ids:sample.filter(id=>ids.includes(id))){
      await p.goto(base.href+"#"+id+"/parts");
      await q('.parts-view[data-id="'+id+'"] .volume[data-ready=true]').waitFor();
      const data=await p.evaluate(async draft=>{
        const settle=()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(true))));
        await settle();
        const $=s=>document.querySelector(s),all=s=>Array.from(document.querySelectorAll(s));
        const root=$(".parts-view"),id=root.dataset.id;
        const issues=[],lines=[],boxes=[],cross=[];
        const complain=msg=>issues.push(msg);
        const keys=all(".parts-index button"),pins=all(".marks .instrument-mark");
        const spec=ProbeLab.studio.labs.get(id),S=ProbeLab.studio;
        const model=ProbeLab.spatial.build(id,{...S.frame(spec,spec.initial),atlas:true});
        const n=keys.length;
        if(n<2||n!==model.parts.length||n!==pins.length)complain("wrong part count "+n);
        if(!draft&&n!==S.notes?.get(id)?.length)complain("missing notes");
        if(document.documentElement.scrollWidth>innerWidth+1)complain("horizontal overflow");
        const v=$(".viewport").getBoundingClientRect(),xy=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
        for(const [i,node] of pins.entries()){
          const a=node.getBoundingClientRect();
          if(node.hidden||a.width<35||a.height<35||a.left<v.left||a.right>v.right+1||a.top<v.top||a.bottom>v.bottom+1)complain("pin "+i+" offscreen");
          for(const b of boxes)if(a.right>b.left&&a.bottom>b.top&&a.top<b.bottom&&a.left<b.right)complain("overlap");
          boxes.push(a);
          const coord=key=>parseFloat(node.style.getPropertyValue("--"+key));
          const x=a.x+1,y=a.y+1,A=[x+coord("sx"),y+coord("sy")],B=[x+coord("mx"),y+coord("my")];
          for(const [j,[C,D]] of lines.entries()){
            if(xy(A,B,C)*xy(A,B,D)<-.01&&xy(C,D,A)*xy(C,D,B)<-.01)cross.push([j,i]);
          }
          lines.push([A,B]);
          if(node.disabled)complain("disabled pin");
          const cx=a.x+a.width/2,cy=a.y+a.height/2;
          if(cy>=0&&cy<innerHeight&&!node.contains(document.elementFromPoint(cx,cy)))complain("pin obscured "+i);
          node.click();
          if($(".parts-copy h2").textContent!==(S.partCaptions?.get(id)?.[i]||model.parts[i].label))complain("wrong label "+i);
          if(!draft&&$(".parts-copy p:nth-of-type(2)").textContent!==S.notes?.get(id)?.[i])complain("wrong note "+i);
        }
        const quiz=$("[data-action=locate-parts]"),next=$("[data-action=next-part]");
        const solved=new Set();
        quiz.click();
        if(!root.classList.contains("locating"))complain("not testing");
        for(let i=0;i<n;i++){
          const label=$(".parts-copy h2").textContent.split(" · ").slice(1).join(" · ");
          const at=model.parts.findIndex((p,j)=>(S.partCaptions?.get(id)?.[j]||p.label)===label);
          if(at<0){complain("unknown prompt");break;}
          if(!next.disabled)complain("no evidence");
          keys[(at+1)%n].click();
          if(!next.disabled||!$(".parts-copy").classList.contains("missed"))complain("wrong progressed");
          if(!draft&&$(".parts-copy p:nth-of-type(2)").textContent!==S.notes?.get(id)?.[at])complain("wrong clue "+at);
          pins[at].click();
          if(next.disabled||$(".parts-copy").classList.contains("missed"))complain("correct not accepted");
          solved.add(at);
          next.click();
        }
        if(solved.size!==n||root.classList.contains("locating"))complain("incomplete");
        if(localStorage.getItem("probe-studio-v3-"+id))complain("wrote history");
        return {n,cross,issues,solved:solved.size,engine:$(".viewport canvas").dataset.engine};
      },option("draft"));
      pins+=data.n;correct+=data.solved;links+=data.cross.length;
      if(data.cross.length||data.issues.length)console.log(id,JSON.stringify(data));
      if(data.issues.length||option("strict")&&data.cross.length)bad.push([id,data]);
      if(option("cpu"))assert.equal(data.engine,"cpu");
      if(data.issues.length||data.cross.length||sample.includes(id))await shot(id);
      if(id==="pendulum"||id==="photoelectric"){
        const first=q('[data-action="part-0"]');
        await first.focus();await first.press("Enter");
        await q('[data-action="part-detail"]').click();
        await p.waitForFunction(()=>document.querySelector('[data-action="part-detail"]').getAttribute("aria-pressed")==="true");
        const canvas=q(".volume canvas");
        await canvas.press("ArrowRight");
        await canvas.press("Home");
        await p.waitForFunction(()=>document.querySelector('[data-action="part-detail"]').getAttribute("aria-pressed")==="false");
        await q('[data-action="locate-parts"]').click();
        await q('[data-action="select-0"]').first().click();
        await shot(id+"-check");
        await q('[data-action="study-parts"]').click();
      }
    }
    if(option("all"))assert.equal(pins,820);
    assert.equal(pins,correct);
    console.log(JSON.stringify({engine,site:base.href,width,pins,correct,links,bad:bad.length,errs:errs.slice(0,3)}));
    assert.deepEqual(errs,[]);assert.equal(bad.length,0);
  }catch(e){await shot("error");console.error(p.url(),errs.slice(0,4));throw e;}
  finally{await ctx.close();}
}
(async()=>{
  const b=await require("playwright")[engine].launch(engine==="chromium"?{args:[option("cpu")?"--disable-webgl":"--enable-unsafe-swiftshader"]}:{});
  try{await check(b);}finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
