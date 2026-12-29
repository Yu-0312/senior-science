// End-to-end field notebook, teacher and gallery checks.
// node tools/field-check.js https://senior-science.vercel.app/ chromium [--tiny] [--motion]
// Uses an isolated profile. No system clipboard, personal records or external requests.
"use strict";
const assert=require("node:assert/strict");
const [base,engine="chromium",...flags]=process.argv.slice(2);
const site=new URL("missions.html",base||"http://127.0.0.1:49455/");
const file=site.protocol==="file:",ja=site.pathname.endsWith("/ja/missions.html");
const small=flags.includes("--tiny"),motion=flags.includes("--motion");
const width=small?320:1280,height=small?700:720;
const root="#freefall/transfer/1",key="field-v1-freefall-0";
async function run(browser){
  const context=await browser.newContext({viewport:{width,height},hasTouch:small,serviceWorkers:"block",
    reducedMotion:motion?"no-preference":"reduce"});
  if(file)await context.setOffline(true);
  const errors=[];
  async function tab(){
    const p=await context.newPage();
    p.setDefaultTimeout(10000);p.setDefaultNavigationTimeout(45000);
    p.on("pageerror",e=>errors.push([p.url(),e.message]));
    await p.addInitScript(()=>{
      Object.defineProperty(navigator,"clipboard",{configurable:true,value:{
        async writeText(s){if(window.noCopy)throw Error("no permission");window.copied=s;}
      }});
    });
    return p;
  }
  const p=await tab(),at=s=>p.locator(s),action=(k,scope="")=>at(scope+'[data-action="'+k+'"]');
  const values=()=>at(".field-values select").evaluateAll(nodes=>nodes.map(n=>n.selectedIndex));
  const store=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)||"null"),key);
  const open=(hash=root)=>p.goto(site.href+hash);
  const field=(id="freefall",v=1)=>at('.field-room[data-field="'+id+'"][data-scenario="'+v+'"]').waitFor();
  const idle=()=>p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(true)))));
  const fit=async phase=>assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),"overflow "+phase);
  const select=async(i,value)=>at(".field-values select").nth(i).selectOption({index:value});
  const raw=()=>p.evaluate(k=>localStorage.getItem(k),key);
  async function record(){
    await action("field-test").click();
    await at(".field-result.tested").waitFor();
    const movie=at(".field-bench .field-player input");
    if(motion){
      await p.waitForFunction(()=>+document.querySelector(".field-bench .field-player input").value>0);
      const position=+await movie.inputValue();assert(position<1000);
      await action("motion-play").click();
      const paused=await movie.inputValue();await idle();
      assert.equal(await movie.inputValue(),paused);
      await action("motion-play").click();
      await p.waitForFunction(()=>document.querySelector(".field-bench .field-player input").value==="1000");
    }else assert.equal(await movie.inputValue(),"1000");
  }
  await open("#field");
  await at(".field-collection").waitFor();
  assert.equal(await at(".field-sample").count(),226);
  assert.equal(await at(".is-solid").count(),226);
  await fit("gallery");
  const search=at(".field-collection [type=search]");
  await search.fill("ohms");
  assert.equal(await at('[data-sample=ohms] .field-open').getAttribute("href"),"?view=3d#ohms/transfer/1");
  await search.fill("freefall");
  const card=at("[data-sample=freefall]");
  await card.locator("img").waitFor();
  await p.waitForFunction(()=>document.querySelector("[data-sample=freefall] img")?.naturalWidth===640);
  assert.equal(await card.locator(".field-open").getAttribute("href"),"?view=3d"+root);
  await action("preview-drawing").click();
  await card.locator("svg").waitFor();
  assert.equal(await card.locator(".field-open").getAttribute("href"),root);
  await card.locator(".field-open").click();
  await field();
  if(small){
    await action("field-menu").click();
    assert.equal(await at(".heading .modes a:visible").count(),6);await fit("mobile menu");
    await action("field-menu").click();
  }
  await action("field-read").click();
  await at(".field-data").waitFor();
  const given=await at(".field-data").textContent();
  assert(given.includes("m"));
  await action("field-read").click();
  await fit("student");
  const original=await values();
  await action("field-zoom").click();
  const zoom=at(".field-map input").first();
  await zoom.focus();await zoom.press("End");
  const diagram=at(".field-bench .field-chart svg");
  assert.equal(await diagram.getAttribute("viewBox"),"240 50 240 100");
  await action("field-zoom").focus();await p.keyboard.press("Escape");
  assert.equal(await diagram.getAttribute("viewBox"),"0 0 480 200");
  const point=require("./field-paths.json").freefall[0][0];
  await diagram.scrollIntoViewIfNeeded();
  const r=await diagram.boundingBox();
  await p.mouse.move(r.x+point[0]*r.width/480,r.y+point[1]*r.height/200);
  await p.mouse.down();await p.mouse.move(r.x+r.width*.23,r.y+r.height*.75);
  const preview=at(".field-preview");
  await preview.waitFor();
  assert((await preview.locator("strong").first().innerText()).trim());
  assert(Math.abs((await diagram.boundingBox()).y-r.y)<1,"the live value moved the drawing");
  await p.keyboard.press("Escape");await p.mouse.up();
  await preview.waitFor({state:"hidden"});
  assert.deepEqual(await values(),original);assert.equal(await raw(),null);
  await record();
  await action("field-pin").click();
  const trial=await store();
  assert.deepEqual(trial.pin,original);
  const tick=action("field-next-0");
  await tick.focus();await tick.press("Enter");
  assert.deepEqual(await values(),[original[0]+1,...original.slice(1)]);
  assert.equal(await at(".field-result.tested").count(),0);
  await action("field-prev-0").click();
  assert.deepEqual(await values(),original);
  assert.deepEqual((await store()).pin,original);
  await select(0,(original[0]+1)%await at(".field-values select").first().locator("option").count());
  const changed=await values();assert.notDeepEqual(changed,original);
  await action("field-undo").click();assert.deepEqual(await values(),original);
  await action("field-redo").click();assert.deepEqual(await values(),changed);
  await record();
  const before=await raw();
  await action("field-compare").click();
  const viewer=at(".field-comparison[open]");
  await viewer.waitFor();await fit("comparison");
  assert.equal(await viewer.locator(".field-chart svg").count(),2);
  const charts=()=>viewer.locator(".field-chart svg").evaluateAll(nodes=>nodes.map(n=>n.innerHTML));
  const end=await charts();
  await action("motion-0",".field-comparison ").click();
  const start=await charts();start.forEach((svg,i)=>assert.notEqual(svg,end[i]));
  await action("motion-2",".field-comparison ").click();assert.deepEqual(await charts(),end);
  const compareValues=()=>viewer.locator("select").evaluateAll(a=>a.map(v=>v.selectedIndex));
  const current=await compareValues();
  await viewer.locator("select").first().selectOption({index:current[1]});
  assert.deepEqual(await compareValues(),current.reverse());
  await p.keyboard.press("Escape");await viewer.waitFor({state:"detached"});
  assert.equal(await raw(),before);
  await at(".field-history summary").click();
  await action("field-copy").click();
  const copied=await p.evaluate(()=>window.copied);
  assert(copied.includes(given)&&copied.includes("1 · ")&&copied.includes("2 · "));
  await p.evaluate(()=>window.noCopy=true);
  await action("field-copy").click();
  assert.equal(await at(".field-history textarea").inputValue(),copied);
  await at(".field-role").click();
  await at(".field-teach").waitFor();
  const asks=new Set();
  for(const stage of ["near","change","pass","start","pass"]){
    const target=at('[data-point="'+stage+'"]');
    await target.click();
    // file:// uses native hash navigation. Wait for the newly mounted bench.
    if(file)await at('[data-point="'+stage+'"][aria-current="step"]').waitFor();
    assert.equal(await target.getAttribute("aria-current"),"step");
    asks.add(await at(".field-ask").textContent());
  }
  assert.equal(asks.size,4);
  const step="#freefall/teach-field/1/pass";
  await p.waitForFunction(s=>location.hash===s,step);
  await p.reload();await at(".field-teach .field-result.success").waitFor();
  assert.equal(await raw(),before);
  await action("field-share").click();
  const share=at(".field-share[open]");
  await share.waitFor();
  const url=new URL(await share.locator("input").inputValue());
  assert.equal(url.hash,root);assert.equal(url.search,"");assert.equal(url.pathname,ja?"/ja/missions.html":"/missions.html");
  assert.equal(await share.locator(".studio-code svg").count(),1);
  await action("field-copy-url").click();assert.equal(await p.evaluate(()=>window.copied),url.href);
  await action("field-close").click();
  await share.waitFor({state:"detached"});
  await at(".field-role").click();
  await at(".field-room:not(.field-teach)").waitFor();
  assert.deepEqual(await values(),changed);assert.equal(await raw(),before);
  await at(".back").first().click();await at(".field-collection").waitFor();
  if(!file)assert.equal(await search.inputValue(),"freefall");
  else await search.fill("freefall");
  await action("preview-model").click();
  assert.equal(new URL(await card.locator(".field-open").evaluate(a=>a.href)).search,"?view=3d");
  await card.locator(".field-open").click();await field();
  await at('.volume[data-ready="true"]').waitFor();
  await fit("3D");
  if(!small)assert(await at(".field-data").isVisible());
  await action("field-both").click();assert(await diagram.isVisible());
  assert.deepEqual(await values(),changed);
  await action("field-both").click();
  await at(".field-role").click();await at(".field-teach").waitFor();
  await at('[data-point=pass]').click();
  await at('.volume[data-ready="true"]').waitFor();
  assert.equal(await raw(),before);
  if(!file){
    await p.waitForFunction(s=>location.hash===s,step);
    await at("#language").click();
    await at(".field-teach .field-result.success").waitFor();
    assert.equal(new URL(p.url()).hash,step);
    assert.equal(new URL(p.url()).search,"?view=3d");
    await at('.volume[data-ready="true"]').waitFor();
    assert.equal(await raw(),before);
    await at("#language").click();await at(".field-teach").waitFor();
  }
  await open();await field();
  if(!file){
    const other=await tab();await other.goto(site.href+root);
    await other.locator(".field-room").waitFor();
    await other.locator(".field-values select").first().selectOption({index:original[0]});
    await action("field-reload").waitFor();
    const remote=await raw();
    await select(1,(original[1]+1)%await at(".field-values select").nth(1).locator("option").count());
    assert.equal(await raw(),remote,"conflict must not overwrite another tab");
    await action("field-reload").click();
    await field();assert.deepEqual(await values(),original);
    await other.close();
  }
  await p.evaluate(k=>localStorage.setItem(k,JSON.stringify({pick:[NaN,-1],proof:[100,1],pin:[-1,100],rows:[[2]],solved:true})),key);
  await p.reload();await field();
  assert.deepEqual(await values(),original);
  assert.equal(await at(".field-result:visible").count(),0);
  assert.equal(await at(".field-cases .done").count(),0);
  await p.addInitScript(()=>{
    const write=Storage.prototype.setItem;
    Storage.prototype.setItem=function(k,v){
      if(k.startsWith("field-"))throw Error("quota");
      write.call(this,k,v);
    };
  });
  await p.reload();await field();
  await action("field-test").click();
  await at(".field-warning").waitFor();
  await at(".field-cases a").nth(1).click();await field("freefall",2);
  assert.equal(await at(".field-result:visible").count(),0);
  await at(".field-cases a").first().click();await field();
  assert(await at(".field-result").isVisible(),"session fallback lost");
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify({site:site.href,engine,width,motion,asks:asks.size,records:2,conflict:!file,errors:errors.length}));
  await context.close();
}
(async()=>{
  const b=await require("playwright")[engine].launch({args:engine==="chromium"?["--enable-unsafe-swiftshader"]:[]});
  try{await run(b);}finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
