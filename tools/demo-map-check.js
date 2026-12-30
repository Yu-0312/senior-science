// node tools/demo-map-check.js URL chromium [--width=320] [--sample]
// Navigate from a teacher's old bookmarks as well as from the current
// picker. Use a private clipboard in the disposable test context.
"use strict";
const assert=require("node:assert/strict");
const [site="http://127.0.0.1:49455/",engine="chromium",...flags]=process.argv.slice(2);
const url=new URL("missions.html",site);
const width=+(flags.find(f=>f.startsWith("--width="))?.split("=")[1]||320);
const spot=flags.includes("--sample");
async function run(browser){
  const ctx=await browser.newContext({viewport:{width,height:790},reducedMotion:"reduce",serviceWorkers:"block"});
  if(url.protocol==="file:")await ctx.setOffline(true);
  await ctx.addInitScript(()=>{
    Object.defineProperty(navigator,"clipboard",{configurable:true,value:{
      writeText(text){if(window.noClipboard)throw Error("denied");window.copied=text;return Promise.resolve();}
    }});
  });
  const errors=[];
  const tab=async()=>{
    const p=await ctx.newPage();p.setDefaultTimeout(9000);
    p.on("pageerror",e=>errors.push(e.message));
    return p;
  };
  const p=await tab();
  const go=hash=>p.goto(url.href+"?view=3d#"+hash,{waitUntil:"domcontentloaded"});
  const click=action=>p.locator('[data-action="'+action+'"]').click();
  const get=()=>p.locator(".node-options [aria-pressed=true]").getAttribute("data-node");
  await go("seismic-waves/demo/chapter-2");
  await p.locator(".volume[data-ready=true]").waitFor();
  await p.locator("[data-action=choose-node]").focus();
  await p.keyboard.press("Enter");
  await p.locator(".demo-map[open]").waitFor();
  assert.equal(await p.evaluate(()=>document.activeElement.dataset.action),"jump-"+await get());
  await p.keyboard.press("Escape");await p.locator(".demo-map[open]").waitFor({state:"hidden"});
  await click("choose-node");
  await click("jump-3");
  assert.equal(await get(),"3");
  await click("copy-node");
  const expected=url.pathname.includes("/ja/")?"/ja/missions.html":"/missions.html";
  const link=new URL(await p.evaluate(()=>window.copied));
  assert.equal(link.pathname,expected);assert.equal(link.hash,"#seismic-waves/demo/chapter-2-step-1");
  assert.equal(link.search,"?view=3d");assert.equal(link.protocol,"https:");
  await p.reload({waitUntil:"domcontentloaded"});
  await p.locator(".volume[data-ready=true]").waitFor();
  assert.equal(await get(),"3");
  await p.evaluate(()=>window.noClipboard=true);
  await click("copy-node");await p.locator(".demo-map[open]").waitFor();
  const fallback=await p.locator("#demo-link").evaluate(n=>[n.value,n.selectionStart,n.selectionEnd,document.activeElement===n]);
  assert.deepEqual(fallback,[link.href,0,link.href.length,true]);
  await click("close-map");await click("share");
  const blank=new URL(await p.locator(".studio-share input").inputValue());
  assert.equal(blank.hash,"#seismic-waves/studio");assert.equal(blank.pathname,expected);
  assert.equal(blank.search,"");assert.equal(blank.origin,link.origin);await click("close-share");
  await click("undo");
  assert(await p.locator("[data-action=copy-node]").isDisabled());
  await click("choose-node");
  assert(!(await p.locator(".cue-link").isVisible()));
  assert.equal(await p.locator("#demo-link").inputValue(),"");
  await click("close-map");
  const ids=await p.evaluate(()=>[...ProbeLab.studio.labs.keys()]);
  await p.close();
  const all=spot?["projectile","seismic-waves","work-power","double-slit","mass-spec","geiger-statistics","lens","bohr-hydrogen","solenoid-field","freefall"]:ids;
  let total=0,chapters=0,aliases=0;
  for(let i=0;i<all.length;i+=5){
    const q=await tab();
    await q.goto(url.href,{waitUntil:"domcontentloaded"});
    const n=await q.evaluate(async ids=>{
      const S=ProbeLab.studio;
      const el=s=>document.querySelector(s);
      const hit=k=>el('[data-action="'+k+'"]').click();
      const visit=path=>new Promise((ok,fail)=>{
        const timer=setTimeout(()=>fail(Error(path)),7000);
        addEventListener("hashchange",()=>{clearTimeout(timer);ok();},{once:true});
        location.hash=path;
      });
      let nodes=0,chapters=0,aliases=0;
      for(const id of ids){
        const check=(ok,what)=>{if(!ok)throw Error(id+" "+what);};
        const spec=S.labs.get(id),plan=S.timeline(spec),key="probe-studio-v3-"+id;
        const saved=JSON.stringify({actions:spec.example.slice(0,1),proof:spec.example});
        localStorage.setItem(key,saved);
        const map=()=>el(".demo-map");
        const current=()=>Number(el(".nodes [aria-pressed=true]").dataset.node);
        const safe=()=>check(document.documentElement.scrollWidth<=innerWidth+1,"overflow");
        await visit(id+"/demo");
        safe();hit("choose-node");safe();
        const groups=map().querySelectorAll(".cue-chapter");
        chapters+=groups.length;
        check(groups.length===spec.stages.length,"number of chapters");
        for(const row of groups){
          check(row.querySelector(".cue-image svg").childElementCount>0,"empty preview");
          check(row.querySelectorAll(".cue-result").length===1,"missing reveal");
          check(row.scrollWidth<=row.clientWidth+1,"chapter overflow");
        }
        for(let j=0;j<=spec.example.length;j++){
          if(!map().open)hit("choose-node");
          check(map().scrollWidth<=map().clientWidth+1,"menu overflow");
          const jump=el('[data-action="jump-'+j+'"]');
          check(jump&&jump.offsetHeight>=38&&jump.offsetWidth>0,"missing jump "+j);
          hit("jump-"+j);
          const expected="#"+id+"/demo/"+plan.token(j);
          check(!map().open&&current()===j&&location.hash===expected,"jump "+j+" "+location.hash);
          check(el("#language").hash===expected,"language link "+j);
          check(!!el(".solved")===(j===spec.example.length),"revealed wrong node "+j);
          hit("choose-node");
          const share=new URL(el("#demo-link").value);
          check(share.hash===expected&&!share.search&&share.protocol==="https:","teacher link "+j);
          check(document.activeElement===jump,"keyboard focus "+j);
          nodes++;
        }
        hit("close-map");
        for(const [j,target]of (spec.previousNodes||[]).entries()){
          await visit(id+"/demo/"+(j+1+spec.example.length));
          check(current()===target&&el(".cue-redirect")&&!el(".cue-redirect").hidden,"old node "+j);
          check(location.hash.endsWith("/"+plan.token(target)),"old bookmark canonical target");
          aliases++;
        }
        if(spec.previousNodes){
          await visit(id+"/demo/9999");check(current()===0&&!el(".cue-redirect"),"invalid bookmark");
        }
        check(localStorage.getItem(key)===saved,"teacher view wrote to the student notebook");
      }
      return {nodes,chapters,aliases};
    },all.slice(i,i+5));
    total+=n.nodes;chapters+=n.chapters;aliases+=n.aliases;
    await q.close();
  }
  assert.deepEqual(errors,[]);
  console.log(engine,url.pathname,width,all.length,"instruments",chapters,"chapters",total,"nodes",aliases,"previous links, QR, keyboard, copy and manual fallback");
  await ctx.close();
}
(async()=>{
  const b=await require("playwright")[engine].launch();
  try{await run(b);}finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
