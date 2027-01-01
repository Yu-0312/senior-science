/* node tools/catalog-check.js http://localhost:8000/ chromium 390 [path prefix]
   Test in a disposable context. The static list must stay usable without scripts. */
"use strict";
const assert=require("node:assert/strict");
const [base,engine="chromium",wide="390",name=""]=process.argv.slice(2);
const url=new URL("experiments.html",base).href;
const width=Number(wide);
(async()=>{
 const browser=await require("playwright")[engine].launch({timeout:75000});
 try{
  const settings={viewport:{width,height:844},serviceWorkers:"block",hasTouch:width<720,reducedMotion:"reduce",
    colorScheme:process.argv.includes("--dark")?"dark":"light"};
  const off=await browser.newPage({...settings,javaScriptEnabled:false});
  await off.goto(url,{waitUntil:"domcontentloaded"});
  assert.equal(await off.locator(".entry-actions a").count(),452);
  assert.equal(await off.locator("#catalog-roles").isVisible(),false);
  await off.close();
  const p=await browser.newPage(settings),errors=[];
  p.on("pageerror",e=>errors.push(e.message));
  await p.goto(url,{waitUntil:"domcontentloaded"});
  if(process.argv.includes("--dark"))await p.evaluate(()=>document.documentElement.dataset.theme="dark");
  const nav=p.locator("#catalog-roles");
  const input=p.locator("#catalog-filter input");
  const stats=p.locator("#catalog-filter [role=status]");
  const snap=async mode=>{if(name)await p.screenshot({path:name+"-"+mode+".png"})};
  const select=async mode=>{
   await nav.locator('[href="#'+mode+'"]').click();
   await nav.locator('[href="#'+mode+'"][aria-current]').waitFor();
  };
  const layout=async()=>await p.evaluate(()=>{
    if(document.documentElement.scrollWidth>innerWidth)return "page";
    for(const el of document.querySelectorAll("#catalog-filter, #catalog-roles, .catalog-unit:not([hidden]) li:not([hidden]), .catalog-branch a, .catalog-branch strong, #catalog-roles a")){
      if(el.clientWidth&&el.scrollWidth>el.clientWidth+1)return el.outerHTML.slice(0,145);
    }
    return "";
  });
  await nav.waitFor();
  const original=await p.evaluate(()=>JSON.stringify(localStorage));
  const applications=await p.evaluate(()=>PhysicsApplicationIndex.size);
  for(const mode of ["study","challenge","teach"]){
    await select(mode);
    assert.equal(await layout(),"",mode+" overflow "+await layout());
    assert.equal(await stats.innerText(),"226 / 226");
    const issues=await p.evaluate(mode=>{
      const problems=[];
      for(const li of document.querySelectorAll(".catalog-unit li")){
        const {id}=li.dataset;
        const hashes=[...li.querySelectorAll("a")].filter(a=>a.getClientRects().length).map(a=>a.hash);
        const expect=mode==="study"?[id+"?study=1",id+"/studio"]:mode==="teach"?[id+"?teach=1",...[1,2,3].map(k=>id+"/teach/board/"+k)]:[id+"/challenge/board"];
        if(PhysicsApplicationIndex.has(id)&&mode!=="study"){
          const [title,...steps]=PhysicsApplicationIndex.get(id);
          if(!li.textContent.includes(title))problems.push(id+" title");
          if(mode==="teach"){
            const labels=Array.from(li.querySelectorAll(".named a"),a=>a.textContent);
            if(labels.join("|")!==steps.join("|"))problems.push(id+" labels");
            expect.push(...[1,2,3].map(k=>id+"/teach/apply/"+k));
          }else expect.push(id+"/challenge");
        }
        if(mode==="teach"){
          const pair=li.querySelector(".catalog-pair"),token=li.dataset.observation;
          expect.push(id+"/demo/"+token);
          if(!token||pair?.getAttribute("href")!=="missions.html?view=2d#"+id+"/demo/"+token||
            pair.getBoundingClientRect().height<44||!pair.textContent.trim()||!pair.getAttribute("aria-label")?.includes(pair.textContent))problems.push(id+" demo");
        }else if(li.querySelector(".catalog-pair"))problems.push(id+" stale demo");
        if(!expect.every(h=>hashes.includes("#"+h)))problems.push(id);
      }
      return problems;
    },mode);
    assert.deepEqual(issues,[]);
    await snap(mode);
  }
  const first=p.locator('[data-id=freefall]');
  const [title,condition]=await p.evaluate(()=>PhysicsApplicationIndex.get("freefall"));
  await input.fill("００２ "+condition);
  assert.equal(await first.isVisible(),true);
  assert.equal(await stats.innerText(),"1 / 226");
  assert.equal(await layout(),"");
  await input.fill(title);
  assert.equal(await first.isVisible(),true);
  await input.fill("zero-match--none");
  assert.equal(await stats.innerText(),"0 / 226");
  assert(await p.locator("#catalog-no-match").isVisible());
  await p.locator("#catalog-filter button").click();
  await input.fill("freefall");
  assert(await first.isVisible());
  await first.locator(".named a").last().click();
  await p.locator('.application-nodes a[aria-current=step]').waitFor();
  assert.equal(new URL(p.url()).hash,"#freefall/teach/apply/3");
  await p.goBack({waitUntil:"domcontentloaded"});
  await nav.locator('[href="#teach"][aria-current]').waitFor();
  await p.locator("#catalog-filter button").click();
  await select("challenge");
  await p.reload({waitUntil:"domcontentloaded"});
  await nav.locator('[href="#challenge"][aria-current]').waitFor();
  await select("study");
  assert.equal(await p.locator(".catalog-branch").count(),0);
  assert.deepEqual(await p.evaluate(()=>JSON.stringify(localStorage)),original);
  // A teacher changing experiments keeps the projection, but choosing
  // self-study explicitly must exit it in this same tab.
  await select("teach");
  const token=await first.getAttribute("data-observation");
  await first.locator(".catalog-pair").click();
  await p.locator(".observation #observation-ask").waitFor();
  assert.equal(new URL(p.url()).hash,"#freefall/demo/"+token);
  assert.equal(new URL(p.url()).searchParams.get("view"),"2d");
  assert.equal(await p.locator(".observation .paired[open]").count(),0);
  await p.goBack({waitUntil:"domcontentloaded"});
  await nav.locator('[href="#teach"][aria-current]').waitFor();
  await first.locator(".catalog-direct").first().click();
  await p.locator("#sim-root[data-sim-id=freefall] .lesson-investigate").first().waitFor();
  await p.goto(new URL("#projectile",base).href,{waitUntil:"domcontentloaded"});
  await p.locator("#sim-root[data-sim-id=projectile] .lesson-investigate").first().waitFor();
  await p.goto(url+"#study",{waitUntil:"domcontentloaded"});
  await first.locator(".entry-actions a").first().click();
  await p.locator("#sim-root[data-sim-id=freefall] canvas").first().waitFor({state:"attached"});
  await p.locator("#exp-investigate").waitFor();
  assert.equal(await p.evaluate(()=>document.body.classList.contains("stage-only")),false);
  assert.deepEqual(errors,[]);
  console.log("PASS",url,engine,width,"226 lab cards,",applications,"applied challenges and",applications*3,"named demos");
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
