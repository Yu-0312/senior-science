// node tools/field-archive-check.js URL chromium [--all]
// Replay pre-update notebook rows in a disposable, returning student profile.
// Only the old keys are seeded. Each new measurement uses the public controls.
"use strict";
const assert=require("node:assert/strict");
const url=new URL("missions.html",process.argv[2]||"http://127.0.0.1:49455/");
const engine=process.argv[3]||"chromium",all=process.argv.includes("--all");
// Recorded proofs from the last version using the original axes for these labs.
const oldRows={
  "rotation":[[1,1],[2,2],[1,2]],
  "rocket-equation":[[1,3],[3,1],[2,2]],
  "truss-bridge":[[2,3,2],[1,3,2],[2,3,1]],
  "ticker-tape":[[1,2,2,1],[1,2,1,0],[2,0,2,1]],
  "table-hanger":[[5,11],[5,8],[2,12]],
  "friction-thermal":[[1,16],[0,18],[1,18]],
  "inertia":[[3,2],[1,2],[4,3]],
  "collision":[[3,1],[2,1],[4,3]],
  "banked-curve":[[2,0,2],[1,0,3],[2,2,4]],
  "multistage-rocket":[[2,1],[0,3],[4,0]],
  "two-rope-equilibrium":[[3,1],[1,4],[4,3]],
  "energy-forms":[[3,3],[4,2],[2,4]],
  "closed-circuit-emf":[[2,1],[3,2],[1,3]],
  "dc-motor":[[2,3],[3,3],[4,4]],
  "equipotential-mapping":[[2,3],[10,2],[4,5]],
  "cathode-ray-em":[[3,2],[1,3],[2,2]],
  "meter-loading":[[1,0,1],[0,1,0],[1,0,2]],
  "rutherford":[[2,1],[4,1],[3,3]],
  "circuit-sandbox":[[0,1,1,0],[0,0,1,1],[0,1,1,2]],
  "oscilloscope":[[1,1],[2,5],[3,9]],
  "ac-generator":[[3,7],[7,3],[2,8]],
  "antenna-resonance":[[1,0],[1,2],[3,4]],
  "terminal-velocity":[[1,2],[0,1],[2,3]],
  "standing-wave":[[2,1],[5,0],[5,1]],
  "reflection-boundary":[[2,0],[4,1],[2,0]],
  "apparent-weight":[[6,14],[7,22],[6,19]],
  "electrostatic-induction":[[2,4],[1,3],[3,4]],
  "rgb-color-mixing":[[2,0],[3,1],[1,0]]
};
const sample=["friction-thermal","circuit-sandbox","electrostatic-induction","apparent-weight"];
async function check(browser){
  const ctx=await browser.newContext({viewport:{width:320,height:700},
    serviceWorkers:"block",reducedMotion:"reduce"});
  if(url.protocol==="file:")await ctx.setOffline(true);
  const page=await ctx.newPage(),errors=[];
  page.setDefaultTimeout(9000);
  page.on("pageerror",e=>errors.push(e.message));
  const view=async(id,v,teacher=false)=>{
    const route=id+(teacher?"/teach-field/":"/transfer/")+(v+1)+(teacher?"/pass":"");
    await page.goto(url+"#"+route,{waitUntil:"domcontentloaded",timeout:50000});
    await page.locator('.field-room'+(teacher?'.field-teach':':not(.field-teach)')+
      '[data-field="'+id+'"][data-scenario="'+(v+1)+'"]').waitFor();
  };
  const history=page.locator(".field-prior"),test=page.locator(".field-test");
  const get=k=>page.evaluate(a=>localStorage.getItem(a),k);
  await view("friction-thermal",2);
  assert.equal(await history.count(),0);
  assert.equal(await page.evaluate(()=>typeof ProbeLab.fieldwork.describePrevious),"undefined");
  const seeded={};
  for(const [id,scenarios] of Object.entries(oldRows))for(const [i,proof] of scenarios.entries()){
    // [5,5] was a miss on the old disk, but it is a valid new solution.
    const pin=id==="friction-thermal"&&i===2?[5,5]:proof;
    seeded["field-v1-"+id+"-"+i]=JSON.stringify({pick:pin,rows:[pin,proof],pin,proof,time:1712016000000});
  }
  await page.evaluate(records=>{
    for(const [k,s] of Object.entries(records))localStorage.setItem(k,s);
  },seeded);
  let cases=0;
  for(const id of all?Object.keys(oldRows):sample)for(let v=2;v>=0;v--){
    const k="field-v1-"+id+"-"+v,next="field-v2-"+id+"-"+v;
    await view(id,v,true);
    assert.equal(await history.count(),0);
    assert.equal(await get(next),null);
    await view(id,v);
    assert.equal(await page.locator(".field-result:visible,.field-cases [aria-current].done").count(),0);
    await history.locator("summary").click();
    const rows=history.locator(".field-row");
    await rows.first().waitFor();
    const items=await rows.allTextContents();
    assert.equal(items.length,id==="friction-thermal"&&v===2?2:1,k);
    assert.equal(await rows.locator("strong").count(),2,k);
    assert(!/undefined|null|\[object/.test(items.join("")));
    assert.equal(await get(next),null);
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false,k);
    await test.click();
    await page.locator(".field-result.tested").waitFor();
    const saved=JSON.parse(await get(next));
    assert.equal(saved.rows.length,1);
    assert.equal(saved.proof,null);
    assert.equal(await get(k),seeded[k]);
    await view(id,v,true);
    assert.equal(await history.count(),0);
    assert.deepEqual(JSON.parse(await get(next)),saved);
    await view(id,v);
    await page.locator(".field-result.tested").waitFor();
    await history.locator("summary").click();
    await rows.first().waitFor();
    assert.deepEqual(await rows.allTextContents(),items);
    assert.equal(await get(k),seeded[k]);
    cases++;
  }
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify({site:url.href,engine,cases,errors:errors.length}));
}
(async()=>{
  const browser=await require("playwright")[engine].launch();
  try{await check(browser);}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
