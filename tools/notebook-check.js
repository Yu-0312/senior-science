/* node tools/notebook-check.js URL chromium|webkit|firefox [--width=320]
 * Two isolated profiles and an actual file download. No browser data from
 * the machine running the tests is read or changed.
 */
"use strict";
const fs=require("node:fs"),assert=require("node:assert/strict");
const [site,engine="chromium",...flags]=process.argv.slice(2);
const width=Number(flags.find(k=>k.startsWith("--width="))?.split("=")[1]||375);
const name=flags.find(k=>k.startsWith("--shot="))?.slice(7);
const url=path=>new URL(path,site).href;
const lesson="uniform-accel",note="一枚のメモ · 小球上升時，動能會增加嗎？";
const boardKey="probe-v1-run-"+lesson+":board-v1";
const actions=require("./tests/fixtures/studio-20261230-1653.json")[lesson];
const studio="probe-studio-v3-"+lesson,measure="probe-v1-try-"+lesson;
const state={xp:14,done:{freefall:{stars:3,token:"done",at:10000}},streak:{count:2,last:"2026-01-01"},mistakes:[]};
const runKey="duo-run-v1-ja-freefall";
const run={token:"continue",at:12345,phase:"answer",answered:0,combo:0,total:1,mistakes:0,firstSeen:0,firstRight:0,
  selected:0,queue:[{kind:"concept",title:"Question",prompt:"Try it",options:["a","b","c"],correct:0}]};
const advanced="field-v1-photoelectric-0";
const seed={
  [measure]:{v:0,cursor:0,pick:[],done:false,reference:0,rows:[0,3]},
  [studio]:{actions,proof:actions},
  [boardKey]:{v:0,cursor:0,pick:[],done:false,rows:[0],thoughts:[{source:lesson,before:note,after:"看過讀數。"}]},
  "duo2-state":state,[runKey]:run,"pl-progress":[lesson],
  "probe-recents-v1":["ignored"],"field-v2-none-0":{},"device-id":"ignored"
};
async function test(browser){
  const errors=[];
  const profile=async()=>{
    const ctx=await browser.newContext({viewport:{width,height:774},hasTouch:width<640,
      acceptDownloads:true,serviceWorkers:"block",reducedMotion:"reduce",colorScheme:width<390?"light":"dark"});
    const p=await ctx.newPage();
    await p.addInitScript(()=>{localStorage.setItem("pl-view3d","2d");window.PhysicsLabNoAutoplay=true;});
    p.setDefaultTimeout(55000);
    p.on("pageerror",e=>errors.push(e.message));
    p.on("console",m=>{if(m.type()==="warning"&&!/deprecated|Service Worker registration blocked by Playwright|GPU stall due to ReadPixels/i.test(m.text()))console.log("warning:",m.text().slice(0,137));});
    return p;
  };
  const home=async(p,route="")=>{
    await p.goto(url("index.html"+route),{waitUntil:"domcontentloaded"});
    await p.locator("#home-import-save").waitFor({state:"attached"});
    if(!route)await p.locator("details:has(#home-import-save)").evaluate(n=>n.open=true);
  };
  const source=await profile();
  await home(source,"#photoelectric?threshold=dark");
  await source.locator("[data-th=off]").click();
  await source.locator("[data-th=pulse]").click();
  await source.locator("[data-th=report]").click();
  await source.locator(".th-note textarea").fill(note);
  await source.keyboard.press("Escape");
  await source.goto(url("missions.html?view=2d#photoelectric/transfer/1"));
  await source.locator(".field-test").click();
  const sample=await source.evaluate(key=>JSON.parse(localStorage.getItem(key)),advanced);
  assert.equal(sample.rows.length,1);
  await home(source);
  await source.evaluate(seed=>{for(const [key,v] of Object.entries(seed))localStorage.setItem(key,JSON.stringify(v));},seed);
  const [download]=await Promise.all([source.waitForEvent("download"),source.locator("#home-export-save").click()]);
  const save=JSON.parse(fs.readFileSync(await download.path(),"utf8"));
  assert(download.suggestedFilename().endsWith(".json"));
  assert.equal(save.version,2);
  for(const key of ["probe-recents-v1","field-v2-none-0","device-id"])assert(!Object.hasOwn(save.data,key),key);
  for(const key of [measure,studio,boardKey,runKey,advanced,"pl-threshold-v1","duo2-state"])
    assert.equal(typeof save.data[key],"string",key);
  await source.context().close();
  const p=await profile();
  await home(p);
  const q=s=>p.locator(s);
  const read=key=>p.evaluate(key=>JSON.parse(localStorage.getItem(key)),key);
  const importSave=async data=>{
    await q("#import-save-file").setInputFiles({
      name:"lab.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(data))
    });
  };
  const waitDone=async()=>{
    await p.waitForFunction(()=>!document.querySelector("#home-import-save").disabled);
  };
  const dialog=q("dialog.notebook-preview[open]");
  const prepare=async data=>{
    await importSave(data);
    await p.waitForFunction(()=>!!document.querySelector("dialog.notebook-preview[open],#save-status.warn,#save-status.ok"));
    assert(await dialog.isVisible(),await q("#save-status").innerText());
    assert(await dialog.evaluate(n=>n.scrollWidth<=n.clientWidth+1));
  };
  const confirm=async()=>{
    await q("#confirm-notebooks").click();
    await waitDone();
  };
  const one=(key,v)=>({app:"senior-science",version:2,data:{[key]:JSON.stringify(v)}});
  const original={...state,xp:42};
  await p.evaluate(o=>localStorage.setItem("duo2-state",JSON.stringify(o)),original);
  await prepare(save);
  assert(await q("#notebook-keep").isChecked());
  if(name)await dialog.screenshot({path:name});
  await p.keyboard.press("Escape");await waitDone();
  assert.equal(await read(boardKey),null);
  assert.deepEqual(await read("duo2-state"),original);
  await prepare(save);await confirm();
  assert.equal(await q("#save-status").evaluate(n=>n.classList.contains("warn")),false,await q("#save-status").innerText());
  assert.deepEqual(await read("duo2-state"),original);
  assert.deepEqual(await read(studio),seed[studio]);
  assert.equal((await read(runKey)).token,run.token);
  assert.equal((await read("pl-threshold-v1")).note,note);
  assert.equal((await read(boardKey)).thoughts[0].before,note);
  assert.deepEqual((await read(measure)).rows,[0,3]);
  assert.deepEqual((await read(advanced)).rows,sample.rows);
  assert.equal(await read("device-id"),null);
  await prepare(one("duo2-state",state));
  assert(await q("#confirm-notebooks").isDisabled());
  await q("#notebook-use-file").check();
  await confirm();
  assert.deepEqual(await read("duo2-state"),state);
  await prepare(one("duo2-state",original));
  await q("#notebook-use-file").check();
  await p.evaluate(o=>localStorage.setItem("duo2-state",JSON.stringify({...o,xp:71})),state);
  await confirm();
  assert.equal((await read("duo2-state")).xp,71);
  assert(await q("#save-status.warn").count());
  const selected=one("duo2-state",original);
  selected.data["pl-progress"]=JSON.stringify(["iv"]);
  await prepare(selected);
  await q("#notebook-custom").check();
  const books=q(".notebook-items label");
  assert.equal(await books.count(),2);
  assert(await q("#confirm-notebooks").isDisabled());
  const map=books.filter({hasText:/地圖|マップ/});
  assert.equal(await map.count(),1);
  await map.locator("input").check();
  await q("#notebook-keep").check();
  assert(await q(".notebook-items").isHidden());
  assert(await q("#confirm-notebooks").isDisabled());
  await q("#notebook-custom").check();
  assert(await map.locator("input").isChecked());
  assert(await dialog.evaluate(n=>n.scrollWidth<=n.clientWidth+1));
  if(name)await dialog.screenshot({path:name.replace(/\.png$/,"-selected.png")});
  await confirm();
  assert.deepEqual(await read("duo2-state"),original);
  assert.deepEqual(await read("pl-progress"),[lesson]);
  const broken=one(studio,{actions:[],proof:[["retired"] ]});
  broken.data[boardKey]=JSON.stringify({...seed[boardKey],done:true});
  broken.data["probe-v1-run-nowhere"]=JSON.stringify(seed[measure]);
  broken.data["pl-threshold-v1"]='{}';
  const preserved=await read(boardKey);
  await importSave(broken);await waitDone();
  assert.deepEqual(await read(studio),seed[studio]);
  assert.deepEqual(await read(boardKey),preserved);
  assert.equal((await read("pl-threshold-v1")).note,note);
  assert.equal(await read("probe-v1-run-nowhere"),null);
  const failed=one("pl-reflection-gas","example");
  failed.data["pl-progress"]=JSON.stringify([]);
  await prepare(failed);
  await q("#notebook-use-file").check();
  const old=await read("pl-progress");
  await p.evaluate(()=>{
    const set=Storage.prototype.setItem;
    Storage.prototype.setItem=function(k,v){
      if(k==="pl-reflection-gas")throw new DOMException("full","QuotaExceededError");
      return set.call(this,k,v);
    };
  });
  await confirm();
  assert.deepEqual(await read("pl-progress"),old);
  assert.equal(await read("pl-reflection-gas"),null);
  await p.goto(url("missions.html?view=2d#uniform-accel/studio"));
  await q(".maker.solved").waitFor();
  await p.goto(url("index.html#photoelectric?threshold=dark"));
  await q("[data-th=diagnose-A]").waitFor();
  await q("[data-th=report]").click();
  assert.equal(await q(".th-note textarea").inputValue(),note);
  assert.deepEqual(errors,[]);
  console.log("PASS",engine,site,width,"download, import, opt-in replacement, conflicts, quota rollback, verified proof and notes");
  await p.context().close();
}
(async()=>{
  const b=await require("playwright")[engine].launch({timeout:90000});
  try{await test(b);}finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
