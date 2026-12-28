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
  const suite=all?ids:sample;
  for(let step=0;step<suite.length;step+=10){
    const done=await page.evaluate(async group=>{
      const kit=window.ProbeLab;
      const run=id=>new Promise(resolve=>{
        addEventListener("hashchange",()=>resolve(),{once:true}); location.hash=id;
      });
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
        const state=()=>JSON.parse(localStorage.getItem("probe-v1-run-"+id));
        const initial=state();
        ok(initial&&!initial.rows.length&&!initial.done,"free mode leaked");
        ok(!document.querySelector(".display svg"),"unmeasured outcome leaked");
        ok(dom("verify").disabled,"empty verdict");
        const v=initial.v;
        const rows=Array.from({length:kit.count(m)},(_,k)=>kit.read(m,v,k));
        const ys=rows.map(r=>r.ys[0]);
        let proof=[],pick=[];
        if(K==="B"||K==="S") {
          proof=rows.map(r=>r.k);
          if(K==="S")pick=[...proof].sort((a,b)=>ys[a]-ys[b]);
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
          click("measure");
          ok(dom("measure").disabled,"duplicate");
          if(k===proof[0]){
            click("verify");ok(!state().done,"too early");
            click("hint");ok(document.querySelector(".hint"),"hint");click("hint");
          }
        }
        if(K==="B"){
          click("axis-candidate-"+((v+1)%m.zs.length));click("verify");
          ok(!state().done&&document.querySelector(".warning"),"wrong candidate");
          click("axis-candidate-"+v);
        }
        if(K==="S"){
          pick.slice().reverse().forEach(k=>click("pick-"+k));click("verify");
          ok(!state().done&&document.querySelector(".warning"),"reversed sort");
          click("clear");pick.forEach(k=>click("pick-"+k));
        }
        within(); click("verify");
        ok(state().done&&document.querySelector(".proof"),"no proof");
        ok(document.querySelector(".log [download]"),"export");
        within();
      }
      return group.length;
    },suite.slice(step,step+10));
    if(step%50===0)console.log(engine,base,step+done);
  }
  await page.reload({waitUntil:"domcontentloaded"});
  assert(await page.locator(".proof").isVisible(),"missing proof after reload");
  await page.getByRole("button",{name:/重新開始|換一題|やり直す|別の問題|最初から/}).first().click();
  await page.locator('[data-action="confirm"]').click();
  assert(await page.locator(".fire").isEnabled());
  const id=suite.at(-1);
  const record=()=>page.evaluate(id=>localStorage.getItem("probe-v1-run-"+id),id);
  const student=await record();
  assert.equal(JSON.parse(student).rows.length,0);
  const teach=page.locator('.modes a[href="#'+id+'/teach"]');
  await teach.click();
  await page.locator('.modes a[aria-current="page"][href="#'+id+'/teach"]').waitFor();
  await page.locator(".fire").click();
  await page.locator(".display svg").waitFor();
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
