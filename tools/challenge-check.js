// node tools/challenge-check.js URL chromium [--all] [--phone] [--hold]
// Exercise the instrument controls in an actual browser, including the
// browser's allowed stops for <input type="range">. Disposable profile.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs");
const base=new URL("index.html",process.argv[2]||"http://127.0.0.1:49455/"),engine=process.argv[3]||"chromium";
const flag=s=>process.argv.includes("--"+s),only=process.argv.find(x=>x.startsWith("--only="))?.slice(7).split(",");
const width=flag("tiny")?320:flag("phone")?360:1344,dir=process.env.GOAL_SHOTS;
const sample=["uniform-accel","pendulum","photoelectric","lens","bohr-hydrogen","plane-mirror","satellite-orbit","gas","polarization","em-spectrum","beats","double-slit"];
async function run(b) {
  const ctx=await b.newContext({viewport:{width,height:width>700?860:740},reducedMotion:"reduce",serviceWorkers:"block"});
  const p=await ctx.newPage(),q=s=>p.locator(s),issues=[],results=[],errors=[];
  p.setDefaultTimeout(7000);
  p.on("pageerror",e=>errors.push(e.message));
  await p.addInitScript(d=>{
    window.PhysicsLabNoAutoplay=true;
    localStorage.setItem("pl-theme",JSON.stringify(d?"dark":"light"));
    localStorage.setItem("pl-view3d","2d");
  },flag("dark"));
  if(dir)fs.mkdirSync(dir,{recursive:true});
  async function photo(id){
    if(dir&&sample.includes(id))await p.screenshot({path:dir+"/"+id+".png"});
  }
  const visit=async(id,step="use")=>{
    await p.goto(base.href+"#"+id+"?step="+step,{waitUntil:"domcontentloaded"});
    await p.waitForFunction(({id,step})=>window.lab?.id===id && lab.root.dataset.step===step &&
        (step!=="use"||lab.root.querySelector(".path-dots")), {id,step});
  };
  await p.goto(base.href+"#lenz?step=try");
  await q("#sim-root[data-step=try] .path-title").first().waitFor();
  const ids=await p.evaluate(()=>{
    PhysicsLab._hooks.onBuilt(c=>{window.lab=c;});
    return PhysicsLabCurriculum.modules.flatMap(m=>m.experiments.map(e=>e.id));
  });
  assert.equal(ids.length,226);
  for(const id of only||(flag("all")?ids:sample)) {
    try {
      await visit(id);
      if(!await q(".sim-challenge").count()) continue;
      if(dir&&sample.includes(id))await q(".sim-challenge").scrollIntoViewIfNeeded();
      await photo(id);
      const row=await p.evaluate(()=>{
        const c=lab, panel=c.root.querySelector(".sim-challenge"),r=c.insight.primary;
        const $=s=>panel.querySelector(s);
        const {task}=c.insight,s=r.slider;
        const issues=[],check=(test,name)=>{if(!test)issues.push(name);};
        const status=()=>$(".sim-challenge-live").textContent;
        const hit=()=>panel.classList.contains("is-hit");
        const update=()=>{c.api.rerender();panel._labUpdate();};
        const move=(scale,x)=>{
          if(scale.el.tagName==="INPUT"){
            scale.el.value=String(x);
            scale.el.dispatchEvent(new Event("input",{bubbles:true}));
          } else scale.write(x);
          update();
        };
        const start=s.read(),y0=task.read(),fixed=c.sliders.map(v=>v.read());
        check(!hit()&& !task.test(y0)&&!panel.classList.contains("is-cleared"),"pre-solved");
        check(!panel.classList.contains("is-off")&&$(".sim-goal-reset").hidden,"inactive "+status());
        const meter=$(".sim-goal-scale"),pin=$(".sim-goal-pin"),zone=$(".sim-goal-zone");
        if(Number.isFinite(y0)){
          check(!meter.hidden&&meter.getAttribute("aria-label")&&pin.clientWidth>0,"missing scale");
          check(meter.scrollWidth<=meter.clientWidth+1&&meter.clientWidth<=panel.clientWidth+1,"scale overflow");
          check([...meter.querySelectorAll(".sim-goal-labels span")].every(t=>t.scrollWidth<=t.clientWidth+1),
            "tick overflow");
        }
        const hint=$(".sim-hint-btn");
        hint.click(); hint.click(); hint.click();
        const notes=[...panel.querySelectorAll(".sim-hint-line")].map(e=>e.textContent);
        check(notes.length===3,"hints missing");
        // A diagram switch leaves the problem intact. Selecting a different
        // metal, circuit or substance changes the problem, even without a mode.
        const views=c.states.filter(q=>q.viewOnly);
        const select=choice=>{
          const before=choice.get();
          const next=choice.options.find(o=>o!==before);
          if(next===undefined)return;
          choice.set(next);
          update();
          if(choice.get()!==before){
            check(!hit()&&$(".sim-goal-reset").hidden===!!choice.viewOnly,
              "selection "+next+" ("+choice.options.join(",")+") "+status());
            check(meter.hidden===(!choice.viewOnly||!Number.isFinite(task.read())),"scale after selection "+next);
            if(!choice.viewOnly) {
              $(".sim-goal-reset").click();
              update();
              check(!hit()&&$(".sim-goal-reset").hidden&&choice.get()===before,"cannot restore "+before+" "+status());
            }
          }
        };
        views.forEach(select);
        const displayed=views.map(q=>q.get());
        c.states.filter(q=>q.kind==="text"&&!q.viewOnly&&!q.mode).forEach(select);
        const another=c.sliders.find(v=>v!==s&&!v.off&&v.max>v.min);
        if(another){
          const at=another.read(),v=at===another.max?another.min:another.max;
          move(another,v);
          if(another.read()!==at) {
            check(!hit()&&!$(".sim-goal-reset").hidden,"secondary input accepted "+status());
            check(meter.hidden&&!meter.hasAttribute("aria-label"),"incomparable scale exposed");
            $(".sim-goal-reset").click();
            update();
            check(!hit()&&$(".sim-goal-reset").hidden,"restore failed "+status());
          }
        }
        check(views.every((q,i)=>q.get()===displayed[i]),"changed display on restore");
        move(s,task.x);
        const actual=task.read(),x=s.read(),message=status();
        check(hit()&&x===task.x,"target missed "+message);
        check(Math.abs(actual-task.target)<=Math.abs(task.target)*.03,"outside tolerance");
        const labels=[...panel.querySelectorAll(".sim-goal-data b")].map(el=>el.textContent);
        check(labels.length===3&&labels[0]===labels[1]&&/^0(?![.\d])/.test(labels[2]),"printed stop: "+labels.join(" / "));
        const center=parseFloat(zone.style.left)+parseFloat(zone.style.width)/2;
        check(!meter.hidden&&Math.abs(parseFloat(pin.style.left)-center)<.001,"scale disagrees with printed stop");
        check(pin.hidden,"cursor follows a moving control");
        check(c.sliders.every((v,i)=>v===s||fixed[i]===v.read()),"coupled");
        check(document.documentElement.scrollWidth<=innerWidth+1,"overflow");
        return {id:c.id,label:s.label,measured:r.readout.label,start,y0,x,actual,named:s.named,goal:task.target,notes,issues};
      });
      results.push(row);
      if(row.issues.length)throw Error(row.issues.join(" / "));
      if(flag("hold")){
        await p.waitForFunction(()=>lab.root.querySelector(".sim-challenge.is-cleared")&&
          localStorage.getItem("pl-challenge-"+lab.id)==="true",null,{timeout:1700});
        assert.equal(await q(".sim-goal-pin").isVisible(),true,"settled reading missing");
      }
    }catch(e){issues.push([id,e.message.slice(0,180)]);console.error(id,e.message.slice(0,185));}
  }
  if(dir)fs.writeFileSync(dir+"/results.json",JSON.stringify(results,null,2));
  console.log(engine,width,"measured",results.length,"failures",issues.length,"errors",errors.length);
  assert.deepEqual(errors,[]);
  if(flag("all")&&!only)assert.equal(results.length,215);
  assert.deepEqual(issues,[]);
}
require("playwright")[engine].launch({headless:true}).then(async b=>{
  try{await run(b);}finally{await b.close();}
}).catch(e=>{console.error(e);process.exitCode=1;});
