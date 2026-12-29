// node tools/observations-check.js URL chromium [--all] [--phone] [--dark]
// Compare two instrument readings with the lab notes in a disposable profile.
"use strict";
const assert=require("node:assert/strict"),fs=require("fs");
const base=new URL("index.html",process.argv[2]||"http://127.0.0.1:49455/");
const engine=process.argv[3]||"chromium",option=s=>process.argv.includes("--"+s);
const only=process.argv.find(a=>a.startsWith("--only="))?.slice(7).split(",");
const width=option("tiny")?320:option("phone")?360:1344;
const dir=process.env.OBS_SHOTS;
async function run(b) {
  const ctx=await b.newContext({viewport:{width,height:width>700?870:790},reducedMotion:"reduce",serviceWorkers:"block"});
  const p=await ctx.newPage();
  const q=s=>p.locator(s),errors=[],issues=[],manual=[],tested=[];
  p.setDefaultTimeout(8000);
  p.on("pageerror",e=>errors.push(e.message));
  if(base.protocol==="file:")await ctx.setOffline(true);
  await p.addInitScript(d=>{
    window.PhysicsLabNoAutoplay=true;
    localStorage.setItem("pl-theme",JSON.stringify(d?"dark":"light"));
    localStorage.setItem("pl-view3d","2d");
  },option("dark"));
  const sample=["photoelectric","freefall","double-slit","projectile","pendulum","mass-spec","ac-generator","impulse","string-wave-speed","human-eye","transformer"];
  if(dir)fs.mkdirSync(dir,{recursive:true});
  const photo=async name=>{if(dir)await p.screenshot({path:dir+"/"+name+".png"});};
  async function visit(id,step){
    const url=new URL("#"+id+"?step="+step,base);
    await p.goto(url.href,{waitUntil:"domcontentloaded"});
    await q('#sim-root[data-sim-id="'+id+'"][data-step="'+step+'"] .path-title').first().waitFor();
    await p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done(true)))));
  }
  await p.goto(base.href);
  const ids=await p.evaluate(()=>PhysicsLabCurriculum.modules.flatMap(m=>m.experiments.map(e=>e.id)));
  assert.equal(ids.length,226);
  for(const id of only || (option("all")?ids:sample.filter(k=>ids.includes(k)))){
    try{
      await visit(id,"try");
      const value=await p.evaluate(async id=>{
        const $=s=>document.querySelector("#sim-root "+s);
        const ends=[...document.querySelectorAll("#sim-root .path-end")];
        if(!ends.length)return null;
        const txt=x=>(x?.textContent||"").replace(/\s/g,"").replaceAll("−","-");
        const live=()=>txt($(".path-now b"));
        const meter=()=>txt($(".readout.is-key .readout-value"));
        const before=txt($(".path-title")), captured=[], current=[];
        const step=async button=>{
          button.click();
          await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(true))));
          return [meter(),live()];
        };
        if(ends.length===3){
          await step(ends[0]);await step(ends[2]);
          if($(".path-verdict"))throw Error("Endpoints alone cannot establish an interior minimum");
        }
        if(id==="bohr-hydrogen"){
          await step(ends[0]);await step(ends[1]);
          if($(".path-verdict"))throw Error("Initial energy must be held constant");
        }
        for(const button of ends){
          const [v,w]=await step(button);
          captured.push(v);current.push(w);
        }
        const expected=[...document.querySelectorAll("#sim-root .path-sample b")].map(txt);
        const level=$(".path-meter").getAttribute("aria-valuenow");
        const target=$(".path-pair");
        const issue=[...document.querySelectorAll(".path-side,.path-sample,.path-now,.path-verdict,.path-card .path-range")]
          .filter(n=>n.clientWidth>0&&n.clientWidth+2<n.scrollWidth).map(n=>n.className);
        return {before,captured,current,expected,level,issue,raw:txt($(".path-out")).slice(0,99),
          order:target?[...target.querySelectorAll(".path-sample span")].map(txt):[]};
      },id);
      if(!value){manual.push(id);continue;}
      tested.push(id);
      const {captured,current,expected,level,issue}=value;
      if(level!=="100" || issue.length || expected.length!==captured.length ||
        captured.some((v,i)=>!v || v!==expected[i] || v!==current[i])){
        issues.push([id,value]);
        if(issues.length<=10)console.error(id,JSON.stringify(value));
      }
      if(dir && (sample.includes(id)||issues.at(-1)?.[0]===id)){
        await q(".path-now").evaluate(el=>el.scrollIntoView({block:"center"}));await photo(id);
      }
    }catch(e){
      issues.push([id,e.message.slice(0,140)]);console.error(id,e.message.slice(0,140));
      if(issues.length>18)break;
    }
  }
  console.log(JSON.stringify({engine,url:base.href,width,compared:tested.length,manual,errors:errors.slice(0,5),issues:issues.length}));
  if(dir)fs.writeFileSync(dir+"/report.json",JSON.stringify({tested,manual,errors,issues},null,1));
  if(option("all")&&!only)assert.equal(tested.length+manual.length,226);
  assert.deepEqual(errors,[]);assert.equal(issues.length,0);
  await ctx.close();
}
(async()=>{const b=await require("playwright")[engine].launch();try{await run(b);}finally{await b.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
