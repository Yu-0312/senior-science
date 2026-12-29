// node tools/frame-link-check.js URL [chromium|webkit|firefox] [--phone|--projector] [--all]
// Isolated teacher profile. Reopen an edited comparison, step into a live
// apparatus and return. No clipboard or saved lesson on the host is touched.
"use strict";
const assert=require("node:assert/strict");
const base=new URL("index.html",process.argv[2]||"http://127.0.0.1:49455/");
const engine=process.argv[3]||"chromium",phone=process.argv.includes("--phone");
const projector=process.argv.includes("--projector");
const shot=process.env.LINK_SHOTS;
const key="pl-teacher-lesson-v1",personal=JSON.stringify(["#freefall?teach=3","#pendulum?teach=2"]);
async function run(browser) {
  const p=await browser.newPage({viewport:phone?{width:320,height:730}:projector?{width:1280,height:720}:{width:1380,height:850},hasTouch:phone,
    reducedMotion:"reduce",serviceWorkers:"block"});
  const errors=[];
  p.on("pageerror",e=>errors.push(e.message));
  if(base.protocol==="file:")await p.context().setOffline(true);
  await p.addInitScript(([key,personal])=>{
    if (window.top!==window) return;
    localStorage.setItem(key,personal);
    localStorage.setItem("pl-view3d","2d");
    Object.defineProperty(navigator,"clipboard",{value:{writeText:async u=>{window.copied=u;}}});
  },[key,personal]);
  p.setDefaultTimeout(11000);
  const q=s=>p.locator(s),panel=q("dialog.frame-lens[open]");
  const choose=()=>panel.locator("select"),range=panel.locator("input[type=range]");
  const act=e=>phone?e.tap():e.press("Enter");
  const verify=async (id,a,b,mode)=>{
    await panel.waitFor();
    await p.waitForFunction(id=>document.querySelector("#sim-root")?.dataset.simId===id,id);
    assert.deepEqual(await choose().evaluateAll(v=>v.map(el=>1+Number(el.value))),[a,b]);
    assert.equal(await range.isVisible(),mode!=="both");
    if(mode!=="both")assert.equal(await range.inputValue(),String(mode));
    const dims=await panel.evaluate(async d=>{
      const list=Array.from(d.querySelectorAll("img"));
      await Promise.all(list.map(im=>im.decode()));
      const checks=[d,...d.querySelectorAll(".lesson-header,.frame-picks,.frame-select,.frame-data>div,button")];
      return [list.length,checks.filter(el=>el.clientWidth>0&&el.scrollWidth>el.clientWidth+1).map(el=>el.className)];
    });
    assert.deepEqual(dims,[2,[]]);
    if(projector){
      const layout=await panel.evaluate(d=>{
        const img=d.querySelector(".frame-wipe img"),r=img.getBoundingClientRect();
        return {scroll:d.scrollHeight-d.clientHeight,photo:r.height,
          error:Math.abs(r.width/r.height-img.naturalWidth/img.naturalHeight)};
      });
      assert(layout.scroll<=2 && layout.photo>=160 && layout.error<.02,id+" "+mode+" "+JSON.stringify(layout));
    }
    assert.equal(await p.evaluate(k=>localStorage.getItem(k),key),personal);
    assert.equal(await q(".lesson-engine").count(),0);
  };
  const open=async(id,a,b,mode)=>{
    await p.goto(base.href+"#prepare?pair="+[id,a,b,mode].join("."),{waitUntil:"domcontentloaded"});
    await verify(id,a,b,mode);
  };
  await open("photoelectric",3,2,31);
  await act(panel.locator(".frame-copy"));
  const hash=async()=>new URL(await p.evaluate(()=>window.copied)).hash;
  assert.equal(await hash(),"#prepare?pair=photoelectric.3.2.31");
  await choose().last().selectOption("0");
  await act(panel.locator(".frame-side"));
  await act(panel.locator(".frame-copy"));
  assert.equal(await hash(),"#prepare?pair=photoelectric.3.1.both");
  const href=await p.evaluate(()=>window.copied);
  assert(!href.includes("file:")&&!href.includes("list=")&&!href.includes("localhost"));
  const deployed=await p.evaluate(()=>window.PhysicsLabSite.siteUrl);
  const local=base.protocol==="file:"||["localhost","127.0.0.1","[::1]"].includes(base.hostname);
  assert.equal(href,new URL(await hash(),local?deployed:new URL("./",base)).href);
  assert(!new URL(href).pathname.includes("/ja/ja/"));
  await p.goto(base.href+await hash(),{waitUntil:"domcontentloaded"});
  await verify("photoelectric",3,1,"both");
  if(shot)await p.screenshot({path:shot+"/compare.png"});
  await act(panel.locator(".frame-present").first());
  await p.waitForFunction(()=>location.hash==="#photoelectric?teach=3" && document.querySelector("#sim-root")?._teacherMoments?.index===2);
  assert.equal(await p.locator("dialog[open]").count(),0);
  await p.goBack();
  await verify("photoelectric",3,1,"both");
  await act(panel.locator(".lesson-close"));
  assert.equal(await q(".lesson-entry").count(),2);
  await p.goto(base.href+"#prepare?pair=photoelectric.2.99");
  await q(".lesson-notice:not(:empty)").waitFor({state:"attached"});
  assert.equal(await panel.count(),0);
  assert.equal(await q(".lesson-entry").count(),2);
  if(process.argv.includes("--all")){
    const pairs=await p.evaluate(()=>Object.entries(PhysicsLab.teacherPairs).map(([id,v])=>[id,v[0],v[1]]));
    assert.equal(pairs.length,226);
    for(const [id,a,b] of pairs) {
      try {
        await open(id,a,b,"both");
        await act(panel.locator(".lesson-close"));
        if(projector){
          await open(id,a,b,50);
          await act(panel.locator(".lesson-close"));
        }
      } catch(e) { console.error(id);throw e; }
    }
    console.log("all",pairs.length);
  }
  assert.deepEqual(errors,[]);
  console.log(engine,base.pathname.slice(-15),phone?"phone":"desktop","copy, split, pair, jump, return, invalid link and personal lesson OK");
}
(async()=>{
  const b=await require("playwright")[engine].launch({args:engine==="chromium"?["--enable-unsafe-swiftshader"]:[]});
  try{await run(b);}finally {await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
