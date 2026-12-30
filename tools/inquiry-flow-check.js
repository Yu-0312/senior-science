/* node tools/inquiry-flow-check.js <site> chromium --width=320
   Verify materials used in class stay separate from pupil measurements.
   Each run owns both of its temporary tabs. */
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const [base="http://127.0.0.1:49661/",engine="chromium",...args]=process.argv.slice(2);
const option=k=>args.find(s=>s.startsWith("--"+k+"="))?.split("=")[1];
const site=new URL("missions.html?view=2d",base),width=+(option("width")||390);
const shots=option("shots");
async function run(b){
  const ctx=await b.newContext({viewport:{width,height:830},serviceWorkers:"block",reducedMotion:"reduce"});
  if(site.protocol==="file:")await ctx.setOffline(true);
  const p=await ctx.newPage(),q=s=>p.locator(s),action=a=>q('[data-action="'+a+'"]');
  const errors=[];
  ctx.on("page",tab=>tab.on("pageerror",e=>errors.push(e.message)));
  p.on("pageerror",e=>errors.push(e.message));
  p.setDefaultTimeout(12000);
  const store=()=>p.evaluate(()=>Object.fromEntries(Object.keys(localStorage)
    .filter(k=>k.startsWith("probe-")).map(k=>[k,localStorage.getItem(k)])));
  const rows=()=>q(".records tbody tr").count();
  const save=async label=>{
    if(shots){
      fs.mkdirSync(shots,{recursive:true});
      await p.screenshot({path:path.join(shots,width+"-"+label+".png"),fullPage:!await q(".deck").count()});
    }
  };
  async function visible(){
    const over=await p.evaluate(()=>[document.documentElement,...document.querySelectorAll(
      ".inquiry-stage,.inquiry-rail,.inquiry-display,.inquiry-intro,.inquiry-board,.inquiry-pocket,.inquiry-pocket summary,.inquiry-caption,.inquiry-map,.inquiry-tools,.inquiry-sources,.inquiry-axis,.inquiry-nodes,.inquiry-next,.inquiry-entries,.inquiry-preview,.match-row,.filters,.ticket")]
      .filter(s=>s.clientWidth&&s.scrollWidth>s.clientWidth+2).slice(0,4).map(s=>[s.className,s.clientWidth,s.scrollWidth]));
    assert.deepEqual(over,[]);
  }
  async function visit(route,selector=".mission"){
    await p.goto(site.href+"#"+route,{waitUntil:"domcontentloaded",timeout:75000});
    await q(selector).first().waitFor();
  }
  await visit("measurements/teach",".inquiry-entries");
  const boards=await p.evaluate(()=>ProbeLab.inquiry.index.size);
  if(!args.includes("--partial"))assert.equal(boards,226);
  assert.equal(await q(".inquiry-entries a").count(),3*boards);
  await visible();
  const old=await store();
  const target="coulomb",last=q('[href="#coulomb/teach/board/2"]');
  const term=await p.evaluate(id=>ProbeLab.inquiry.index.get(id)[0],target);
  await q("input[type=search]").fill(term);
  await q('[data-inquiry="coulomb"][data-ready] svg').waitFor();
  assert.equal(await q(".inquiry-entries a").count(),3);
  await last.click();
  await action("inquiry-open").waitFor();
  assert.equal(await rows(),2);
  await q('.inquiry-nodes a[href$="/1"]').click();
  await q('.inquiry-nodes a[href$="/1"][aria-current]').waitFor();
  assert.equal(await rows(),1);
  await q('.inquiry-nodes a[href$="/3"]').click();
  await q(".inquiry-verify").waitFor();
  await visible();
  const handoff=async key=>{
    await action(key).click();
    const panel=q("dialog.inquiry-share[open]");
    await panel.locator(".studio-code svg").waitFor();
    const links=await panel.locator("input").evaluateAll(v=>v.map(e=>e.value));
    const home=await p.evaluate(()=>new URL("missions.html",PhysicsLabSite.siteUrl).href);
    assert.deepEqual(links,[home+"#coulomb/challenge/board",home+"#coulomb/teach/board/3"]);
    assert(await panel.evaluate(d=>d.scrollWidth<=d.clientWidth+1));
    await save("share");
    await p.keyboard.press("Escape");await panel.waitFor({state:"detached"});
    assert(await action(key).evaluate(a=>a===document.activeElement));
  };
  await handoff("inquiry-share");
  await action("inquiry-screen").click();
  const stage=q(".inquiry-stage[open]");
  await stage.waitFor();await visible();await save("project");
  assert.equal(await stage.locator(".inquiry-identity").textContent(),term);
  await handoff("inquiry-present-qr");
  assert(await stage.isVisible());
  const locate=stage.locator("[data-grip]").first();
  const live=()=>q(".inquiry-note p").textContent();
  const unchanged=await live();
  await locate.click();
  assert.equal(await locate.getAttribute("aria-pressed"),"true");
  assert((await q(".inquiry-marks circle[stroke-dasharray]").count())>0);
  await locate.click();
  assert.equal(await locate.getAttribute("aria-pressed"),"false");
  assert.equal(await live(),unchanged);
  assert.deepEqual(old,await store());
  await action("inquiry-check").click();
  await stage.locator(".inquiry-result.warning").waitFor();
  await p.keyboard.press("Escape");await stage.waitFor({state:"detached"});
  assert(await action("inquiry-screen").evaluate(t=>t===document.activeElement));
  await q(".back").click();await last.waitFor();
  assert.equal(await q("input[type=search]").inputValue(),term);
  assert.equal(await q(".inquiry-entries a").count(),3);
  assert.deepEqual(await store(),old);
  await q("input[type=search]").fill("");
  await q(".inquiry-role").click();
  await q(".meter-links").first().waitFor();
  assert.equal(await q('.meter-links a[href="#uniform-accel/challenge/board"]').count(),1);
  const student="uniform-accel";
  await visit(student);
  await action("measure").click();
  await action("axis-x-2").click();await action("measure").click();
  await visible();
  const practice=await store();
  await q(".proceed").click();
  await q(".inquiry-verify").waitFor();
  assert.equal(await rows(),2);
  const names=await p.evaluate(id=>{
    const m=ProbeLab.cases.get(id);
    return [ProbeLab.storeKey(m,true),ProbeLab.storeKey(m,false),ProbeLab.inquiry.key(m)];
  },student);
  const [free,classic,sketch]=names,own=async()=>JSON.parse((await store())[sketch]);
  assert.equal(practice[free],(await store())[free]);
  assert.deepEqual((await own()).rows,[0,2]);
  assert(!(await store())[classic]);
  const before=await own();
  await visible();await save("board");
  await action("inquiry-zoom").click();
  const svg=q(".inquiry-frame>svg");
  const box=async()=>svg.getAttribute("viewBox");
  assert((await box()).endsWith("160 80"));
  const b0=await box();
  await action("inquiry-screen").click();
  await stage.waitFor();
  assert.equal(await box(),b0);
  await q(".inquiry-map .chip").nth(3).click();
  assert.notEqual(await box(),b0);
  await q(".inquiry-map>svg").click({position:{x:8,y:8}});
  assert.equal(await box(),"0 0 160 80");
  await visible();
  await action("inquiry-screen").click();
  assert.equal(await box(),"0 0 160 80");
  await visible();await save("detail");
  await action("inquiry-check").click();
  assert.equal(await box(),"0 0 160 80","preserve detail after incorrect attempt");
  await action("inquiry-zoom").click();
  assert.equal(await box(),"0 0 480 240");
  await action("inquiry-fine").click();
  const range=action("inquiry-axis-0");
  await range.focus();await range.press("ArrowRight");
  assert.equal((await own()).answer[0],before.answer[0]+1);
  await range.press("ArrowRight");
  await action("inquiry-check").click();
  assert(await range.isVisible());
  await action("inquiry-undo").click();await action("inquiry-undo").click();
  assert.deepEqual((await own()).answer,before.answer);
  await action("inquiry-axis-1-more").click();
  const saved=await own();
  await visible();await save("error");
  await p.reload({waitUntil:"domcontentloaded"});
  await q(".inquiry-verify").waitFor();
  assert.deepEqual(await own(),saved,"reload kept answer");
  await q(".back").click();
  await q(".featured.returning").waitFor();
  assert.equal(await q(".featured.returning").getAttribute("href"),"#"+student+"/challenge/board");
  await q(".featured.returning").click();await q(".inquiry-verify").waitFor();
  assert.deepEqual(await own(),saved,"resume kept answer");
  // Only a separate browser page writes this change.
  if(site.protocol!=="file:"){
    const next=await ctx.newPage();
    await next.goto(p.url(),{waitUntil:"domcontentloaded",timeout:60000});
    await next.locator(".inquiry-fine summary").click();
    await next.locator('[data-action="inquiry-axis-0-more"]').click();
    const second=await own();
    await action("inquiry-screen").click();
    await action("inquiry-fine").click();
    await action("inquiry-axis-1-more").click();
    await q(".conflict").waitFor();
    assert.equal(await stage.count(),0,"stale window should expose the conflict");
    assert.notDeepEqual(second.answer,saved.answer);
    assert.deepEqual(second,await own(),"stale tab cannot overwrite work");
    await action("reload").click();
    await q(".inquiry-verify").waitFor();
    assert.deepEqual(await own(),second);
    await next.close();
  }
  const prior=await own();
  await q('.inquiry-routes a[href$="/challenge"]').click();
  await action("measure").waitFor();
  assert.equal(await rows(),0);
  await action("measure").click();
  assert.equal(await rows(),1);
  await q('.inquiry-routes a[href$="/board"]').click();
  await q(".inquiry-verify").waitFor();
  assert.deepEqual(await own(),prior);
  assert.equal((await store())[free],practice[free]);
  if(site.protocol!=="file:"){
    const lang=await q("#language").getAttribute("href");
    assert(lang.endsWith("#"+student+"/challenge/board"));
    await q("#language").click();await q(".inquiry-verify").waitFor();
    assert.deepEqual(await own(),prior,"proof travels across languages");
    await visible();
  }
  await visit("freefall");
  await action("measure").click();
  await action("axis-x-1").click();await action("measure").click();
  await q(".proceed").click();await q(".inquiry-guide").waitFor();
  assert.equal(await rows(),0,"a practice identity must stay private");
  assert.equal(await action("inquiry-reuse").count(),0);
  assert.equal(await q(".readings .target .digit").textContent(),"?");
  await action("axis-x-2").click();await action("measure").click();
  await action("axis-x-1").click();await action("measure").click();
  await action("inquiry-open").click();await visible();
  assert.equal(await q(".inquiry-sources li").count(),2);
  assert.deepEqual(errors,[]);
  console.log("PASS",site.href,engine,width,boards,"teacher previews and jumps, privacy, reuse, keyboard, magnifier, revision, reload and language switch");
}
(async()=>{
  const b=await require("playwright")[engine].launch({timeout:95000});
  try{await run(b);}finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
