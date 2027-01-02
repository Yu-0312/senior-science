/* node tools/mission-load-check.js <site root> chromium [--all] [--offline]
 * Also accepts a file:///.../ root and webkit. One disposable page at a time.
 * --offline installs a real service worker; only enable it on localhost. */
"use strict";
const assert=require("node:assert/strict");
const [base="http://127.0.0.1:49317/",engine="chromium",...flags]=process.argv.slice(2);
const root=new URL(base),file=root.protocol==="file:",all=flags.includes("--all");
const site=(hash,view="2d")=>new URL("missions.html?view="+view+"#"+hash,root).href;
const full=[226,226,226,226,226];
const inventories=p=>p.evaluate(()=>{
  const k=ProbeLab;
  return [k.cases,k.studio.labs,k.consequence.jobs,k.art.scenes,k.inquiry.index].map(a=>a.size);
});
const records=p=>p.evaluate(()=>Object.keys(localStorage).filter(k=>k.startsWith("probe-"))
  .sort().map(k=>[k,localStorage.getItem(k)]));
async function open(p,route,selector,view){
  await p.goto(site(route,view),{waitUntil:"domcontentloaded"});
  if(selector)await p.locator(selector).first().waitFor({state:"attached"});
}
async function move(p,route,selector){
  await p.evaluate(s=>new Promise(resolve=>{
    if(location.hash.slice(1)===s)return resolve();
    addEventListener("hashchange",()=>resolve(),{once:true});
    location.hash=s;
  }),route);
  await p.locator(selector).first().waitFor({state:"attached"});
  assert.equal(new URL(p.url()).hash.slice(1),route);
}
async function run(browser){
  const errors=[];
  async function page(task,offline=false){
    const ctx=await browser.newContext({serviceWorkers:offline?"allow":"block",
      viewport:{width:320,height:812},hasTouch:true,reducedMotion:"reduce"});
    if(file)await ctx.setOffline(true);
    const p=await ctx.newPage(),js=[];
    p.setDefaultTimeout(15000);
    p.on("pageerror",e=>errors.push(e.stack||e.message));
    p.on("request",r=>{if(r.resourceType()==="script")js.push(new URL(r.url()).pathname.split("/").at(-1));});
    try{await task(p,js,ctx);assert.deepEqual(errors,[]);}
    finally{await ctx.close();}
  }
  // Names and pictures only. No instrument, scene or grader is downloaded
  // until a lesson needs it, or a saved record has to be replayed.
  const heavy=x=>/-(studio|scene|mech|wave|em)\.js$|^instruments\.js$/.test(x);
  await page(async(p,js)=>{
    await open(p,"");
    assert.equal(await p.locator(".ticket").count(),226,"incomplete list at DOMContentLoaded");
    assert.deepEqual(js.filter(heavy),[],"the list downloaded instruments");
    assert.deepEqual(await inventories(p),[226,0,0,0,226]);
    assert.equal(await p.evaluate(()=>ProbeLab.studio.outline.size),226);
    await move(p,"parts",".atlas-pins");
    assert.deepEqual(js.filter(heavy),[],"the atlas downloaded instruments");
    await move(p,"measurements",".ticket");
    assert.deepEqual(await inventories(p),[226,0,226,226,226],"graders for the measurement list");
    assert(!js.some(x=>/-studio\.js$|^instruments\.js$/.test(x)),"measurement list downloaded instruments");
    await move(p,"list",".ticket");
    await p.locator(".preview-style").click();
    await p.locator("[data-preview] svg").first().waitFor({state:"attached"});
    assert.equal(await p.evaluate(()=>ProbeLab.studio.labs.size),226,"flat drawings");
    assert.equal(new Set(js).size,js.length,"script requested twice");
  });
  await page(async(p,js)=>{
    await open(p,"pendulum/studio",".apparatus");
    await p.evaluate(()=>{
      const spec=ProbeLab.studio.labs.get("pendulum");
      localStorage.setItem("probe-studio-v3-pendulum",JSON.stringify({actions:spec.example.slice(0,-1)}));
    });
    js.length=0;
    await p.goto("about:blank");await open(p,"list",".ticket");
    assert.equal(await p.locator(".card-status").count(),1,"saved progress");
    assert(js.includes("mech-studio.js")&&!js.some(x=>/-scene\.js$|^(pair|anchor|consequence|projection)-/.test(x)),"returning student modules");
  });
  for(const [path,selector,extra,absent] of [
    ["freefall","[data-action=measure]","mech-scene","consequence-mech"],
    ["spring/challenge",".application-goal","consequence-wave","mech-scene"],
    ["photoelectric/teach/apply/3",".applying .inquiry-frame","consequence-em","wave-scene"],
    ["pendulum/teach/board/3",".investigating .inquiry-frame","inquiry-wave-1","pair-wave"],
    ["projectile/transfer",".field-room","field-view","mech-scene"]
  ])await page(async(p,js)=>{
    await open(p,path,selector);
    assert(js.includes(extra+".js"),path+" missing "+extra);
    assert(!js.includes(absent+".js")&&!js.some(x=>/-studio\.js$|^instruments\.js$/.test(x)),path+" redundant modules");
    assert.equal(await p.evaluate(()=>ProbeLab.cases.size),226);
    if(path.includes("/teach/"))assert.deepEqual(await records(p),[],path+" changed student data");
    console.log(engine,path,js.length,"scripts");
  });
  // Switching subjects across an existing document must not register the
  // same grading module twice. Check all teams and every kind of problem.
  await page(async(p,js)=>{
    await open(p,"spring/teach/apply/2",".inquiry-frame");
    const before=await records(p);
    const count=await p.evaluate(async ({sweep,throttle})=>{
      const K=ProbeLab,assert=(yes,key)=>{if(!yes)throw Error(location.hash+" "+key);};
      const seen=new Set();
      let n=0;
      for(const [id] of K.catalog){
        const m=K.cases.get(id);
        const kind=K.measure.source(id).team+"-"+m.kind;
        if(!sweep&&seen.has(kind))continue;
        seen.add(kind);
        const board=n%2;
        const hash=id+"/teach/"+(board?"board/3":"apply/2");
        if(sweep&&throttle)
          await new Promise(done=>setTimeout(done,340));
        if(board)await K.inquiry.prepare(m);
        else await K.measure.prepare(m);
        if(location.hash!=="#"+hash)await new Promise(done=>{
          addEventListener("hashchange",()=>done(),{once:true});location.hash=hash;
        });
        const current=document.querySelector(".inquiry-nodes [aria-current=step]");
        assert(current?.hash==="#"+hash,"station");
        assert(document.querySelector(".inquiry-frame svg"),"drawing");
        assert(document.documentElement.scrollWidth<=innerWidth+2,"width");
        n++;
      }
      await Promise.all(Array.from(K.cases.values(),m=>K.measure.prepare(m)));
      assert(!K.studio.labs.size&&K.consequence.jobs.size===226&&K.art.scenes.size===226,"module sets");
      for(const m of K.cases.values())for(let r=0;r<3;r++)
        assert(K.consequence.open(m,K.consequence.demo(m,r)).plan.axes.length,"teacher "+m.id);
      return n;
    },{sweep:all,throttle:engine==="webkit"});
    assert.equal(count,all?226:21);
    assert.deepEqual(await records(p),before);
    await move(p,"pendulum/demo/1",".apparatus");
    await move(p,"list",".ticket");
    assert.deepEqual(await inventories(p),full);
    assert.equal(new Set(js).size,js.length,"script requested twice");
    console.log(engine,count,"teacher routes, 678 application demos");
  });
  await page(async p=>{
    await open(p,"pendulum/teach-field/2/start",".field-room");
    await move(p,"field",".field-sample");
    assert.equal(await p.evaluate(()=>ProbeLab.fieldwork.labs.size),226);
    assert.equal(await p.evaluate(()=>ProbeLab.studio.labs.size),0);
    await p.evaluate(()=>ProbeLab.prepareCatalogue());
    assert.deepEqual(await inventories(p),full);
    await move(p,"parts",".atlas-pins");
    await move(p,"measurements/teach/apply",".ticket");
  });
  // A previous one-stage proof remains a proof only for the meter. A
  // following, completed two-stage lesson needs its own grader to be skipped.
  await page(async p=>{
    await open(p,"list",".ticket");
    await p.evaluate(()=>ProbeLab.prepareCatalogue());
    const key=await p.evaluate(()=>{
      const K=ProbeLab,C=K.consequence;
      const f=K.cases.get("freefall"),a=C.demo(f,0),k=K.storeKey(f,false);
      const legacy={v:a.v,cursor:a.cursor,pick:a.pick,rows:a.rows,done:true};
      const next=K.cases.get("projectile"),b=C.demo(next,0);
      b.answer=C.open(next,b).plan.example.slice();
      b.done=true;
      if(!K.restore(f,legacy).done||!K.restore(next,b).done)throw Error("invalid sample proof");
      localStorage.setItem(k,JSON.stringify(legacy));
      localStorage.setItem(K.storeKey(next,false),JSON.stringify(b));
      return k;
    });
    await open(p,"freefall/challenge","[data-action=apply-record]","chart");
    await p.locator('a.primary[href="#relative-motion"]').waitFor();
    await p.locator("[data-action=apply-record]").click();
    await p.locator(".inquiry-frame").waitFor();
    const prior=await records(p),record=JSON.parse(prior.find(r=>r[0]===key)[1]);
    assert(record.certified&&!record.done);
    await move(p,"photoelectric/teach/apply/1",".inquiry-frame");
    await p.goBack();await p.locator(".applying .inquiry-frame").waitFor();
    assert.equal(new URL(p.url()).hash,"#freefall/challenge");
    await p.goForward();await p.locator(".inquiry-nodes a[aria-current=step]").waitFor();
    assert.equal(new URL(p.url()).hash,"#photoelectric/teach/apply/1");
    assert.deepEqual(await records(p),prior);
    await p.reload({waitUntil:"domcontentloaded"});await p.locator(".inquiry-frame").waitFor();
    assert.deepEqual(await records(p),prior);
  });
  if(!file){
    // Hold the first route's scene, visit two other subjects, and finish
    // the stale download. It may populate the cache but may not resume.
    await page(async(p,js)=>{
      let unlock;
      const gate=new Promise(done=>unlock=done);
      await p.route("**/wave-scene.js?*",async r=>{await gate;await r.continue();});
      try{
        await Promise.all([p.waitForRequest("**/wave-scene.js?*"),
          open(p,"spring/challenge",".field-wait[role=status]")]);
        await p.evaluate(()=>{
          window.concurrent=Promise.all(["spring","pendulum","spring"].map(id=>
            ProbeLab.measure.prepare(ProbeLab.cases.get(id))));
        });
        await move(p,"projectile/teach/apply/2",".inquiry-frame");
        await move(p,"photoelectric/teach/apply/1",".inquiry-frame");
      }finally{unlock();}
      await p.evaluate(()=>window.concurrent);
      assert(await p.evaluate(()=>ProbeLab.art.scenes.has("spring")));
      assert.equal(await p.locator(".inquiry-nodes a[aria-current=step]").getAttribute("href"),"#photoelectric/teach/apply/1");
      assert.deepEqual(await records(p),[]);
      await move(p,"spring/challenge",".application-goal");
      assert.equal(js.filter(name=>name==="wave-scene.js").length,1);
    });
    await page(async p=>{
      let unlock;
      const gate=new Promise(done=>unlock=done);
      const path="**/pair-wave.js?*";
      await p.route(path,async r=>{await gate;await r.abort();},{times:1});
      try{
        await Promise.all([p.waitForRequest(path),open(p,"pendulum/challenge",".field-wait")]);
        await move(p,"projectile/teach/board/3",".inquiry-frame");
      }finally{unlock();}
      await p.waitForFunction(()=>!document.querySelector('script[src*="pair-wave.js?"]'));
      assert.equal(await p.locator("[data-action=retry-lesson]").count(),0);
      assert.equal(await p.locator(".inquiry-nodes a[aria-current=step]").getAttribute("href"),"#projectile/teach/board/3");
      assert.deepEqual(await records(p),[]);
      await move(p,"pendulum/challenge",".application-goal");
    });
    // An uninstalled script must not open a weaker grader or discard
    // existing work. A retry should fetch just the missing file.
    for(const [target,asset,selector,problem] of [
      ["pendulum/challenge","pair-wave",".application-goal","missing"],
      ["list","inspector",".ticket","missing"],
      ["spring/challenge","consequence-wave",".application-goal","syntax"],
      ["projectile/teach/board/3","inquiry-mech-1",".investigating .inquiry-frame","empty"],
      ["projectile/transfer","field-mech-limit",".field-room","empty"]
    ])await page(async(p,js)=>{
      let missing=true;
      await p.route("**/"+asset+".js?*",r=>{
        if(!missing)return r.continue();
        if(problem==="missing")return r.fulfill({status:404,body:"missing"});
        return r.fulfill({contentType:"text/javascript",body:problem==="syntax"?"const invalid = ;":"/* old response */"});
      });
      if(target!=="list")await open(p,"freefall/challenge",".application-goal");
      const before=target==="list"?[]:await records(p);
      const fault=problem==="syntax"?p.waitForEvent("pageerror",e=>e.name==="SyntaxError"):null;
      if(target==="list")await open(p,target,"[data-action=retry-lesson]");
      else await move(p,target,"[data-action=retry-lesson]");
      if(fault){
        const syntax=await fault;
        assert.deepEqual(errors.splice(0),[syntax.stack||syntax.message],"unexpected exception");
      }
      assert.deepEqual(await records(p),before,target+" changed records while loading");
      assert.equal(await p.locator(".mission").count(),0);
      missing=false;
      await p.locator("[data-action=retry-lesson]").click();
      await p.locator(selector).first().waitFor({state:"attached"});
      if(target==="list")assert.equal(await p.locator(".ticket").count(),226);
      assert(js.filter(s=>s===asset+".js").length>=2);
    });
    // Without the names, a stored set of instruments can still open the list.
    await page(async(p,js)=>{
      await p.route("**/studio-index.js?*",r=>r.abort());
      await open(p,"list",".ticket");
      assert.equal(await p.locator(".ticket").count(),226);
      assert(js.includes("wave-studio.js"),"fall back to the instruments");
    });
    // Take two real readings. A lost drawing kit and an in-place retry
    // must not consume the one-time hand-off from free practice.
    await page(async p=>{
      let missing=true;
      await p.route("**/inquiry-mech-kit.js?*",r=>missing?r.abort():r.continue());
      await open(p,"projectile","[data-action=measure]");
      for(const action of ["measure","axis-x-1","measure"])await p.locator('[data-action="'+action+'"]').click();
      const rows=await p.evaluate(()=>JSON.parse(localStorage.getItem(ProbeLab.storeKey(ProbeLab.cases.get("projectile"),true))).rows);
      assert.equal(rows.length,2);
      await p.locator("a.proceed").click();
      await p.locator("[data-action=retry-lesson]").waitFor();
      missing=false;
      await p.locator("[data-action=retry-lesson]").click();
      await p.locator(".investigating").waitFor();
      const borrowed=await p.evaluate(()=>JSON.parse(localStorage.getItem(ProbeLab.inquiry.key(ProbeLab.cases.get("projectile")))).rows);
      assert.deepEqual(borrowed,rows);
    });
  }
  if(flags.includes("--offline")&&!file){
    assert(["localhost","127.0.0.1","[::1]"].includes(root.hostname),"offline check requires localhost");
    await page(async(p,js,ctx)=>{
      await open(p,"spring/challenge",".application-goal");
      await p.evaluate(async()=>{
        await navigator.serviceWorker.register("sw.js");
      });
      await p.waitForFunction(()=>navigator.serviceWorker.controller!==null);
      await p.reload({waitUntil:"domcontentloaded"});await p.locator(".application-goal").waitFor();
      await move(p,"freefall/teach/board/3",".inquiry-frame");
      await move(p,"pendulum/teach/apply/3",".inquiry-frame");
      await move(p,"pendulum/demo/2",".apparatus");
      await move(p,"list",".ticket");
      await p.waitForLoadState("networkidle");
      await ctx.setOffline(true);
      await open(p,"spring/challenge",".application-goal","chart");
      await move(p,"freefall/teach/board/3",".inquiry-frame");
      await move(p,"pendulum/teach/apply/3",".inquiry-frame");
      await move(p,"pendulum/demo/2",".apparatus");
      await move(p,"list",".ticket");
      assert.equal(await p.locator(".ticket").count(),226);
      await open(p,"list",".ticket");
      assert.equal(await p.evaluate(()=>navigator.onLine),false);
    },true);
    console.log("PASS offline re-open using the service worker");
  }
  console.log("PASS",engine,root.href,"mission loading");
}
if(require.main===module)(async()=>{
  const b=await require("playwright")[engine].launch({timeout:60000,...(engine==="chromium"?{args:["--disable-webgl"]}:{})});
  try{await run(b);}finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
module.exports=run;
