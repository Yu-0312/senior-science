// node tools/catalog-progress-check.js [origin] [engine] [--dark]
// Private context. No test writes outside its disposable browser profile.
"use strict";
const assert=require("node:assert/strict"),fs=require("fs");
const site=new URL("missions.html",process.argv[2]||"http://127.0.0.1:49455/");
const engine=process.argv[3]||"chromium", dir=process.env.CATALOG_SHOTS;
const dark=process.argv.includes("--dark");
async function check(browser) {
  const errors=[],issues=[];
  if (dir) fs.mkdirSync(dir,{recursive:true});
  const ctx=await browser.newContext({viewport:{width:1280,height:825},serviceWorkers:"block",reducedMotion:"reduce"});
  const p=await ctx.newPage();
  if(site.protocol==="file:")await ctx.setOffline(true);
  p.on("pageerror",e=>errors.push(e.message));
  p.setDefaultTimeout(12000);
  await p.addInitScript(d=>localStorage.setItem("pl-theme",JSON.stringify(d?"dark":"light")),dark);
  const q=s=>p.locator(s);
  async function go(hash){
    await p.goto(site.href+"#"+hash);
    await p.waitForFunction(h=>location.hash==="#"+h && document.getElementById("workspace")?.firstElementChild,hash);
    if(["list","measurements"].includes(hash)){
      await q(".match-row").waitFor();
    }else if(hash.endsWith("/studio")||hash.endsWith("/demo"))await q(".maker").waitFor();
    else await q(".mission:not(.maker)").waitFor();
  }
  async function board(name){
    for(const width of [1280,1125,1024,905,800,630,600,390,320]){
      await p.setViewportSize({width,height:width>=630?825:795});
      if(dir&&[1280,905,390,320].includes(width)){
        await p.evaluate(()=>Promise.all([...document.querySelectorAll("img")].slice(0,4).map(i=>i.decode().catch(()=>null))));
        await p.screenshot({path:dir+"/"+name+"-"+width+".png"});
      }
      const out=await p.evaluate(()=>{
        const targets=document.querySelectorAll(".intro,.featured-copy,.shelf,.filters,.specimen,.ticket,.card-links,.card-status,.meter-channels");
        const short=[...document.querySelectorAll(".filters input,.filters select")].filter(n=>n.offsetHeight<44);
        return short.map(n=>["small",n.tagName,n.offsetHeight]).concat([document.documentElement,...targets].filter(n=>n.scrollWidth>n.clientWidth+2)
          .map(n=>[n.className,n.scrollWidth,n.clientWidth,n.textContent.slice(0,45)]).slice(0,4));
      });
      if(out.length)issues.push([name,width,out]);
    }
  }
  const status=q(".filters select").last(), resume=q(".featured.returning");
  const storage=()=>p.evaluate(()=>Object.fromEntries(Object.keys(localStorage).filter(k=>k.startsWith("probe-")).sort().map(k=>[k,localStorage.getItem(k)])));
  await go("list");
  assert.equal(await q(".ticket").count(),226);
  await board("studio");
  const pristine=await storage(),cover=q(".light-cover"),report=q(".light-report .sr");
  await q(".light-photo.ready").waitFor();
  assert.match(await report.textContent(),/1\.8 V · A 0 nA · B 0 nA · C 0 nA/);
  const flux=q("[data-action=more-light]"),bias=q("[data-action=half-bias]");
  for(const width of [320,390,513,802,1024,1280]){
    await p.setViewportSize({width,height:815});
    const top=await cover.boundingBox();
    for(const [b,active] of [[flux,"flux"],[bias,"half"],[bias,"initial"]]){
      assert.ok((await b.boundingBox()).height>=44);
      await b.click();
      assert.equal(await cover.getAttribute("data-test"),active);
      assert.equal(await flux.getAttribute("aria-pressed"),String(active==="flux"));
      assert.equal(await bias.getAttribute("aria-pressed"),String(active==="half"));
      assert.equal(await report.textContent(),active==="half"?
        "0.9 V · A 0 nA · B 0 nA · C 40 nA":"1.8 V · A 0 nA · B 0 nA · C 0 nA");
      assert.equal(await q(".half-art").evaluate(i=>getComputedStyle(i).opacity),active==="half"?"1":"0");
      const current=await cover.boundingBox();
      if(Math.abs(current.height-top.height)>2)issues.push(["cover height",width,active,current.height,top.height]);
    }
  }
  assert.deepEqual(await storage(),pristine);
  assert.equal(await q(".light-cover .launch").getAttribute("href"),"?view=3d#photoelectric/studio");
  await go("measurements");
  assert.equal(await q(".meter-mini").count(),226);
  assert.equal(await resume.count(),0);
  await board("measurements");
  const original=await storage();
  await go("pendulum/teach");
  await q("[data-action=measure]").click();
  await go("projectile/demo");
  await q("[data-action=next-node]").click();
  assert.deepEqual(await storage(),original);
  await go("pendulum");
  await q("[data-action=measure]").click();
  await go("measurements");
  assert.equal(await resume.getAttribute("href"),"#pendulum");
  await resume.click();
  await q(".records td").first().waitFor();
  await go("pendulum/challenge");
  await q("[data-action=axis-x-2]").click();
  await q("[data-action=measure]").click();
  await go("measurements");
  await p.reload();
  await resume.waitFor();
  assert.equal(await resume.getAttribute("href"),"#pendulum/challenge");
  assert.equal(await q(".specimen.recorded .meter-links small").count(),2);
  assert.equal(await q(".specimen.recorded .ticket").getAttribute("href"),"#pendulum/challenge");
  await status.selectOption("started");
  assert.equal(await q(".ticket").count(),1);
  await board("resumed");
  await resume.click();
  await q(".records td").first().waitFor();
  assert.equal(await q(".records tbody tr").count(),1);
  await go("list");
  assert.equal(await q(".ticket").count(),226);
  // Seed control transcripts, including forged/corrupt and incompatible identifiers.
  await p.evaluate(()=>ProbeLab.prepareCatalogue());
  await p.evaluate(()=>{
    const S=ProbeLab.studio;
    for(const [id,full] of [["pendulum",true],["projectile",false]]){
      if(!S.labs.has(id))continue;
      const a=S.labs.get(id).example;
      const actions=full?a:a.slice(0,a.findIndex(i=>i[0]==="@next")+1);
      localStorage.setItem("probe-studio-v3-"+id,JSON.stringify({actions,proof:full?a:null}));
    }
    localStorage.setItem("probe-studio-v3-gas","bad");
    localStorage.setItem("probe-studio-v3-photoelectric",'{"proof":[["not-here"]],"won":true}');
    localStorage.setItem("probe-recents-v1",JSON.stringify([["unknown","studio"],false,null,["gas","model"],["projectile","studio"]]));
  });
  const seeded=await storage();
  await p.reload();
  await resume.waitFor();
  assert.equal(await resume.getAttribute("href"),"#projectile/studio");
  assert.equal(await q(".specimen.finished").count(),1);
  assert.equal(await q(".specimen.recorded").count(),1);
  await board("returning");
  await status.selectOption("solved");
  assert.equal(await q(".ticket").count(),1);
  await status.selectOption("todo");
  assert.equal(await q(".ticket").count(),225);
  await status.selectOption("started");
  assert.equal(await q(".ticket").count(),1);
  await board("started");
  await resume.click();
  await q(".maker").waitFor();
  assert.deepEqual(await storage(),seeded);
  const title=await q(".study-path [aria-current=step] .phase-name").textContent();
  assert.ok(title);
  await go("list");
  assert.ok((await q(".featured .last-stage").textContent()).includes(title.replace(/^\d+\s*/,"").trim()));
  await q(".ticket").click();
  await q(".maker").waitFor();
  await q("[data-action=undo]").click();
  const saved=await storage();
  assert.notEqual(saved["probe-studio-v3-projectile"],seeded["probe-studio-v3-projectile"]);
  await go("list");
  await p.evaluate(()=>localStorage.clear());
  await p.reload();
  await q(".match-row").waitFor();
  assert.equal(await resume.count(),0);
  assert.equal(await q(".recorded,.finished").count(),0);
  await q("[data-action=half-bias]").press("Enter");
  await q(".light-cover .launch").click();
  await q(".maker").waitFor();
  assert.equal(new URL(p.url()).hash,"#photoelectric/studio");
  assert.ok((await q(".maker").innerText()).includes("1.8 V"));
  assert.equal(await p.evaluate(()=>localStorage.getItem("probe-studio-v3-photoelectric")),null);
  console.log(JSON.stringify({site:site.href,engine,issues:issues.slice(0,4),errors:errors.slice(0,3)}));
  assert.equal(issues.length+errors.length,0);
  await ctx.close();
}
(async()=>{const browser=await require("playwright")[engine].launch();
  try{await check(browser);}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
