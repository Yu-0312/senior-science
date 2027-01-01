/* node tools/mission-check.js https://senior-science.vercel.app/ chromium [--all]
   New private context. Verify visible controls and persistence, never the user's notes. */
"use strict";
const assert = require("node:assert/strict");
const url = new URL("missions.html", process.argv[2] || "http://127.0.0.1:49317/").href;
const engine=process.argv[3]||"chromium";
const all=process.argv.includes("--all");
async function test(browser, base=url) {
  const ctx=await browser.newContext({viewport:{width:375,height:812},reducedMotion:"reduce",serviceWorkers:"block"});
  const page=await ctx.newPage(), errors=[];
  page.on("pageerror", e=>errors.push(e.message));
  if(base.startsWith("file:"))await ctx.setOffline(true);
  page.setDefaultTimeout(60000);
  await page.goto(base,{waitUntil:"domcontentloaded"});
  const ids=await page.evaluate(()=>Array.from(window.ProbeLab.cases.keys()));
  assert.equal(ids.length,226);
  assert.equal(await page.locator(".ticket").count(),226);
  await page.locator("input[type=search]").fill("photoelectric");
  assert.equal(await page.locator(".ticket").count(),1);
  const sample=await page.evaluate(()=>[...new Set(["photoelectric","projectile","pendulum","lorentz","relative-motion","spring","freefall",...ProbeLab.kinds.map(k=>[...ProbeLab.cases.values()].find(m=>m.kind===k).id)])]);
  // Enter the flat projection explicitly. meter-check.js exercises
  // the default apparatus, gesture controls and changes of view.
  base+="?view=2d";
  await page.goto(base+"#"+sample[0]+"/try",{waitUntil:"domcontentloaded"});
  const suite=all?ids:sample;
  for(let step=0;step<suite.length;step+=10){
    const done=await page.evaluate(async({group,gap})=>{
      const kit=window.ProbeLab;
      const run=async id=>{
        // Leave room for a real navigation. WebKit otherwise drops the
        // 101st consecutive hash change in a tight automated loop.
        if(gap)await new Promise(resolve=>setTimeout(resolve,gap));
        await new Promise((resolve,reject)=>{
          const timer=setTimeout(()=>reject(Error("navigation stalled at "+id)),4000);
          addEventListener("hashchange",()=>{clearTimeout(timer);resolve();},{once:true});
          location.hash=id;
        });
        // Leaving a subject can require a different set of grading scripts.
        const until=performance.now()+10000;
        while(document.querySelector("#workspace > .field-wait")&&performance.now()<until)
          await new Promise(done=>setTimeout(done,16));
      };
      const ok=(v,msg)=>{if(!v)throw Error(location.hash+" "+msg);};
      const dom=action=>document.querySelector('[data-action="'+action+'"]');
      function click(action){const btn=dom(action);ok(btn&&!btn.disabled,"control unavailable "+action);btn.click();}
      const within=()=>ok(document.documentElement.scrollWidth<=innerWidth+2,"overflow "+document.documentElement.scrollWidth);
      for(const id of group){
        const m=kit.cases.get(id), K=m.kind;
        await run(id);
        ok(dom("measure"),"exploration");
        within();
        if(kit.art.scenes.has(id)){
          ok(document.querySelector(".display svg")?.childElementCount>0,"diagram");
          click("chart");ok(document.querySelector(".plot"),"comparison");click("diagram");
        }
        click("measure");
        await run(id+"/challenge");
        within();
        const state=()=>JSON.parse(localStorage.getItem(kit.storeKey(m,false)));
        const initial=state();
        ok(initial&&!initial.rows.length&&!initial.done,"free mode leaked");
        ok(!document.querySelector(".display svg"),"unmeasured outcome leaked");
        ok(document.querySelector(".covered img")&& !document.querySelector(".reference-reading"),"apparatus preview");
        ok(dom("verify").disabled,"empty verdict");
        const v=initial.v;
        const rows=Array.from({length:kit.count(m)},(_,k)=>kit.read(m,v,k));
        const ys=rows.map(r=>r.ys[0]);
        let proof=[];
        if(K==="B") {
          proof=rows.map(r=>r.k);
        }else if(K==="S"){
          proof=[0,rows.length-1];
        }else if(K==="E"){
          const i=ys.indexOf((m.rule==="max"?Math.max:Math.min)(...ys));
          proof=[i-1,i+1,i];
        }else if(K==="P"||K==="T"){
          outer:for(const a of rows)for(const b of rows){
            if(a.i===b.i)continue;
            if(K==="P"?m.rule(a.x,b.x,ys[a.i],ys[b.i]):Math.abs(a.i-b.i)===1&&!!m.rule(ys[a.i])!==!!m.rule(ys[b.i])){
              proof=[a.i,b.i];break outer;
            }
          }
        }else{
          const win=rows.find(r=>K==="R"?r.values[0]===kit.format(m.rule[v]):m.rule(r.x,r.z,...r.ys));
          proof=[win.k===0?1:0,win.k];
        }
        for(const k of proof){
          const r=rows[k];
          click("axis-x-"+r.i);
          if(kit.two(m)) click("axis-z-"+r.j);
          if(k!==proof[0]){
            ok(!document.querySelector(".delta"),"unmeasured comparison");
            ok(!document.querySelector(".display svg"),"unmeasured diagram");
          }
          click("measure");
          if(k===proof[0]){
            click("pin");
            ok(state().reference===k,"reference did not persist");
          }else{
            ok(document.querySelectorAll(".compare-line .delta").length===m.y.length,"missing measured difference");
          }
          within();
          ok(dom("measure").disabled,"duplicate");
          if(k===proof[0]){
            ok(dom("verify").disabled&&!state().done,"first sample should never be enough");
            ok(document.querySelector(".missing-evidence")?.textContent,"evidence requirements");
            if(!["P","T","S"].includes(K))ok(dom("recall-"+k),"missing recent measurement");
            click("hint");ok(document.querySelector(".hint"),"hint");click("hint");
          }
        }
        if(K==="B"){
          click("axis-candidate-"+((v+1)%m.zs.length));click("verify");
          ok(!state().done&&document.querySelector(".warning"),"wrong candidate");
          click("axis-candidate-"+v);
        }
        if(K==="S"){
          const spec=m.scenarios[v];
          const goal=spec.axes.reduce((p,a)=>p.flatMap(w=>a.steps.map((_,k)=>w.concat(k))),[[]])
            .find(set=>kit.testPlan(spec,set).ok);
          ok(goal && dom("predict") && !dom("pick-0"),"missing physical task");
          const projection=kit.consequence?.has(m);
          if(projection){
            const folded=document.querySelector(".meter-forecast");
            ok(folded&&!folded.open&&dom("forecast")&&!dom("verify").disabled,"forecast is optional");
            folded.querySelector("summary").click();
          }
          click(projection?"forecast":"verify");
          ok(!state().done && !document.querySelector(".trial-outcome").hidden,"initial trial");
          goal.forEach((k,i)=>{
            const control=dom("trial-"+i);
            if(control){
              control.value=k;control.dispatchEvent(new Event("input",{bubbles:true}));
            }else click("trial-"+i+"-"+k);
          });
          ok(state().last && !document.querySelector(".trial-prior").hidden,"previous trial");
          ok(document.querySelector(".trial-outcome").hidden,"untried prediction leaked");
          if(projection){
            click("forecast");
            ok(!state().done&&!state().certified&&document.querySelector(".trial-outcome.passed"),"forecast bypassed second instrument");
            ok(kit.testPlan(spec,state().last).ok,"forecast not retained");
          }
        }
        if(!["P","T","S"].includes(K)){
          const saved=state().cursor;
          const recent=document.querySelectorAll(".recall-reading");
          ok(recent.length===2,"missing pair of recent readings");
          const rows=state().rows;
          click("recall-"+rows.at(-2));
          ok(state().cursor===rows.at(-2)&&state().rows.length===rows.length,"recall changed measurements");
          if(state().cursor!==saved)click("row-"+saved);
        }
        within(); click("verify");
        if(kit.consequence?.has(m)){
          const s=state();
          ok(s.certified&&!s.done&&s.opened,"meter alone may not complete the task");
          const plan=kit.consequence.open(m,s).plan;
          ok(document.querySelector(".inquiry-board svg")&&dom("inquiry-check"),"second instrument");
          within();
          click("inquiry-check");
          ok(!state().done&&state().tried,"an unchanged drawing passed");
          click("inquiry-back");
          ok(!state().opened&&state().certified&&!dom("measure"),"unlocked evidence after verification");
          click("inquiry-open");
          ok(state().opened&&state().tried,"opening the log lost the proposal");
          click("inquiry-fine");
          plan.example.forEach((value,i)=>{
            const x=dom("inquiry-axis-"+i);
            ok(x&&x.valueAsNumber>=0&&x.valueAsNumber<=x.max,"axis missing");
            x.value=String(value);
            x.dispatchEvent(new Event("input",{bubbles:true}));
          });
          click("inquiry-check");
          ok(kit.grade(m,state())==="won"&&state().earlier,"second apparatus requires both proofs");
          const proof=JSON.stringify(state());
          ok(dom("inquiry-wipe")&&!dom("inquiry-wipe").hidden,"comparison lost after solution");
          click("inquiry-wipe");
          const slider=dom("inquiry-divider");
          slider.value=0;
          slider.dispatchEvent(new Event("input",{bubbles:true}));
          ok(document.querySelector(".inquiry-frame").style.getPropertyValue("--divide")==="0%","edge");
          const time=dom("inquiry-time");
          if(!time.closest("[hidden]")){
            time.value=31;
            time.dispatchEvent(new Event("input",{bubbles:true}));
            click("inquiry-step-next");
            ok(time.valueAsNumber===36,"advance after solution");
          }
          within();click("inquiry-unwipe");
          ok(JSON.stringify(state())===proof,"replay changed solution");
        }
        ok(state().done&&document.querySelector(".proof"),"no proof");
        ok(document.querySelector(".field-onward")?.hash==="#"+id+"/transfer","next application");
        ok(document.querySelector(".log [download]"),"export");
        within();
      }
      return group.length;
    },{group:suite.slice(step,step+10),gap:engine==="webkit"&&all?130:0});
    if(step%50===0)console.log(engine,base,step+done);
  }
  await page.reload({waitUntil:"domcontentloaded"});
  await page.locator(".proof").waitFor();
  assert(await page.locator(".proof").isVisible(),"missing proof after reload");
  await page.locator(".field-onward").click();
  await page.locator('.field-room:not(.field-teach)[data-field="'+suite.at(-1)+'"]').waitFor();
  await page.goBack();
  await page.locator(".proof").waitFor();
  await page.getByRole("button",{name:/重新開始|換一題|やり直す|別の問題|最初から/}).first().click();
  await page.locator('[data-action="confirm"]').click();
  assert(await page.locator(".fire").isEnabled());
  const id=suite.at(-1);
  const record=()=>page.evaluate(id=>localStorage.getItem(ProbeLab.storeKey(ProbeLab.cases.get(id),false)),id);
  const student=await record();
  assert.equal(JSON.parse(student).rows.length,0);
  const teach=page.locator('.modes a[href="#'+id+'/teach"]');
  await teach.click();
  await page.locator('.modes a[aria-current="page"][href="#'+id+'/teach"]').waitFor();
  await page.locator(".fire").click();
  await page.locator(".display svg").waitFor();
  await page.locator('.modes a[href$="/teach-field/1/start"]').click();
  await page.locator('.field-teach [data-point=start][aria-current=step]').waitFor();
  await page.locator('.field-teach [data-point=pass]').click();
  await page.locator('.field-teach .field-result.success').waitFor();
  assert.equal(await record(),student,"teacher changed the student record");
  if(!base.startsWith("file:")){
    // Older tabs must not replace a newer log, even when the stale tab measures.
    const duplicate=await ctx.newPage(),id="projectile";
    const link=base+"#"+id+"/challenge";
    await page.goto(link);await page.locator(".mission").waitFor();
    await duplicate.goto(link);
    const saved=async()=>page.evaluate(()=>localStorage.getItem("probe-v1-run-projectile"));
    if(await page.locator(".proof").count()){
      await page.locator('[data-action="reset"]').click();
      await page.locator('[data-action="confirm"]').click();
    }else{
      await page.locator('[data-action="axis-x-1"]').click();
      await page.locator(".fire").click();
    }
    const newest=await saved();
    const stale=duplicate.locator('[data-action="reset"]');
    await stale.click();
    await duplicate.locator('[data-action="confirm"]').click();
    assert(await duplicate.locator(".conflict").isVisible());
    assert.equal(await saved(),newest);
    await duplicate.locator('[data-action="reload"]').click();
    assert(await duplicate.locator(".conflict").isHidden());
    await duplicate.close();
    await page.emulateMedia({reducedMotion:"no-preference"});
    await page.goto(base+"#collision");
    const pause=page.locator('[data-action="pause"]');
    await pause.waitFor();
    await page.waitForTimeout(370);
    const exact=await page.evaluate(()=>{
      const before=document.querySelector(".display svg").innerHTML;
      document.querySelector('[data-action="pause"]').click();
      return document.querySelector(".display svg").innerHTML===before;
    });
    assert(exact,"pause must hold the visible frame");
    const get=()=>page.locator(".display svg").innerHTML();
    const frozen=await get();
    await page.waitForTimeout(280);assert.equal(await get(),frozen);
    await pause.click();
    await page.waitForFunction(old=>document.querySelector(".display svg").innerHTML!==old,frozen);
  }
  assert.deepEqual(errors,[]);
  console.log("PASS",engine,base,suite.length,"missions");
  await ctx.close();
}
if(require.main===module)(async()=>{
  const b=await require("playwright")[engine].launch({timeout:90000});
  try{await test(b);}finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
module.exports=test;
