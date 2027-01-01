// node tools/build-studio-guide.js guide.html && node tools/studio-guide-check.js guide.html chromium --all --cpu
// Inspect the actual distributed file with networking disabled.
"use strict";
const assert=require("node:assert/strict"),path=require("node:path"),{pathToFileURL}=require("node:url");
const args=process.argv.slice(2),engine=args[1]||"chromium",phone=args.includes("--phone");
const src=pathToFileURL(path.resolve(args[0])).href;
async function check(browser){
  const p=await browser.newPage({offline:true,viewport:phone?{width:320,height:700}:{width:1280,height:832},hasTouch:phone,reducedMotion:"reduce"});
  const errors=[];
  p.on("pageerror",e=>errors.push(e.message));
  p.on("request",r=>{if(!r.url().startsWith("file:")&&!r.url().startsWith("data:"))errors.push(r.url())});
  p.setDefaultTimeout(7500);
  if(args.includes("--cpu"))await p.addInitScript(()=>{
    const original=HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext=function(kind,...args){return kind.startsWith("webgl")?null:original.call(this,kind,...args)};
  });
  const bookmark="#projectile/demo/chapter-1-step-1";
  await p.goto(src+bookmark+"/3d");
  const chosen=p.locator("#teacher");
  await p.locator("#solid canvas").waitFor();
  assert((await chosen.getAttribute("href")).endsWith("?view=3d"+bookmark));
  assert.match(await p.locator("#place").innerText(),/^節點 1/);
  await p.locator("#flat").click();
  assert(!(await chosen.getAttribute("href")).includes("?view=3d"));
  await p.waitForFunction(hash=>location.hash===hash,bookmark);
  await p.reload();
  assert((await chosen.getAttribute("href")).endsWith(bookmark));
  assert(await p.locator("#scene").isVisible());
  assert.deepEqual(errors,[]);
  const q=s=>p.locator(s);
  const ids=await q("#menu button").evaluateAll(bs=>bs.map(b=>b.dataset.id));
  assert.equal(ids.length,226);
  await q("#q").fill("no experiment here");
  assert.equal(await q("article").isVisible(),false);
  await q("#menu button").first().click();
  await q("#q").fill("光電閘　ＰＥＮＤＵＬＵＭ");
  assert.equal(await q('#menu [data-id="pendulum"]').count(),1);
  await q("#q").fill("projectile");
  await q("#menu button").first().click();
  await q("#q").fill("");
  await q("#model").click();
  await q("#solid canvas").waitFor();
  const backend=await q("#solid canvas").getAttribute("data-engine");
  if(args.includes("--cpu"))assert.equal(backend,"cpu");
  await q("#solid").press("ArrowUp");
  assert.equal(await q('#angles button[aria-pressed=true]').count(),0);
  await q("#solid").press("Home");
  assert.equal(await q("#home").getAttribute("aria-pressed"),"true");
  await q("#solid").press("PageDown");
  await q("#solid").press("v");
  assert(await q("#scene").isVisible());
  assert.match(await q("#teacher").getAttribute("href"),/#projectile\/demo\/chapter-1-step-1$/);
  await q("#flat").press("v");
  if(!phone){
    await p.keyboard.press("f");
    assert.equal(await q("#present").getAttribute("aria-pressed"),"true");
    assert(!await q("#take").isVisible());
    await q("#reveal").click();
    assert(await q("#take").isVisible());
    await p.keyboard.press("PageUp");
    assert(!await q("#take").isVisible());
    await q("#qr-toggle").click();
    assert(await q("#student").isVisible());
    await p.keyboard.press("Escape");
    assert(!await q("#student").isVisible());
    await q("#next").click();
    await p.setViewportSize({width:1280,height:720});
  }
  if(process.env.GUIDE_SHOT)await p.screenshot({path:process.env.GUIDE_SHOT,fullPage:true});
  let labs=0,chapters=0,nodes=0;

  for(const id of ids){
    if(!args.includes("--all")&&!["pendulum","projectile","double-slit","energy-forms","photoelectric","geiger-statistics"].includes(id))continue;
    const result=await p.evaluate(({id,chaptersOnly})=>{
      const $=s=>document.querySelector(s);
      const S=ProbeLab.studio,s=S.labs.get(id);
      const history=S.history(s,s.example);
      $('#menu button[data-id="'+id+'"]').click();
      function verify(k,slug=S.timeline(s).token(k)){
        const box=$("#solid"),canvas=$("#solid canvas"),state=history[k].state;
        if(!canvas?.width||box.dataset.id!==id||box.dataset.node!==String(k))throw Error(id+" empty model "+k);
        if(!$("#teacher").href.endsWith("?view=3d#"+id+"/demo/"+slug)||!$("#student").href.endsWith(".html#"+id+"/studio"))throw Error(id+" wrong link "+k);
        if(!$("#place").textContent.startsWith("節點 "+k+" / "+(history.length-1)+"　"))throw Error(id+" wrong number "+k);
        const v=S.frame(s,state);
        if(v.met&&!v.won&&!$("#take").textContent.includes(v.stage.carry?"沿用":"回到起點"))throw Error(id+" wrong hand-off "+k);
        if(!$("#read").textContent.endsWith(S.frame(s,state).reading))throw Error(id+" wrong record "+k);
        if($("#evidence").textContent!==s.question)throw Error(id+" question");
        if(document.documentElement.scrollWidth>innerWidth+2)throw Error(id+" exceeds viewport "+k);
        if(document.body.classList.contains("projecting")){
          if(document.documentElement.scrollHeight>innerHeight+2||box.clientHeight<190)
            throw Error(id+" presentation height "+k+" "+document.documentElement.scrollHeight+" / "+box.clientHeight);
        }
      }
      if($("#nodes").children.length!==history.length)throw Error("node count");
      if($("#chapters").children.length!==s.chapters.length)throw Error("chapter count");
      for(const [i,b] of [...$("#chapters").children].entries()){
        b.click();
        verify(history.findIndex(row=>(row.state.prior?.length||0)===i),"chapter-"+(i+1));
        if(b.getAttribute("aria-current")!=="true")throw Error(id+" stage "+i);
      }
      if(!chaptersOnly)for(const [i,b] of [...$("#nodes").children].entries()){
        b.click();verify(i);
      }
      const previous=$("#teacher").href,canvas=$("#solid canvas");
      const verifyScene=(b)=>{
        const data=s.evidence,token=b?data.second:data.first,seq=S.timeline(s).seek(token).index;
        const lesson=S.frame(s,history[seq].state);
        if($("#goal").textContent!==data.ask||$("#read").textContent!==lesson.reading||
           $("#solid").dataset.node!==String(seq)||canvas!==$("#solid canvas")||
           !$("#teacher").href.endsWith("?view=3d#"+id+"/demo/"+token))throw Error(id+" mismatched observation "+token);
        if(!$("#nodes").hidden||!$("#details").hidden||!$("#prompts").hidden||
            $("#second-card").hidden===b||$("#second-value").textContent!==(b?lesson.reading:""))throw Error(id+" premature result");
        if($(b?"#cue-b":"#cue-a").getAttribute("aria-pressed")!=="true")throw Error(id+" wrong cue");
        if(document.documentElement.scrollWidth>innerWidth+2)throw Error(id+" comparison width");
        if(document.body.classList.contains("projecting")&&
           (document.documentElement.scrollHeight>innerHeight+2||$("#solid").clientHeight<190))throw Error(id+" comparison height");
      };
      $("#pair-mode").click();
      verifyScene(false);
      const first=$("#first-value").textContent;
      if(first!==$("#read").textContent)throw Error(id+" missing reference");
      $("#cue-b").click();verifyScene(true);
      if(first!==$("#first-value").textContent)throw Error(id+" moved reference");
      $("#cue-a").click();verifyScene(false);
      $("#pair-mode").click();
      if($("#teacher").href!==previous||$("#nodes").hidden||!$("#pair-buttons").hidden||!$("#pair-notes").hidden)throw Error(id+" lost original step");
      return [s.chapters.length,chaptersOnly?0:history.length];
    },{id,chaptersOnly:args.includes("--chapters")});
    chapters+=result[0];nodes+=result[1];labs++;
    if(labs%50===0)console.log(labs,chapters,nodes);
  }
  if(!phone){
    await p.keyboard.press("Escape");
    assert(await q("#menu").isVisible());
  }
  assert.deepEqual(errors,[]);
  console.log({engine,backend,phone,labs,chapters,nodes});
}
(async()=>{
  const b=await require("playwright")[engine].launch(engine==="chromium"?{args:["--enable-unsafe-swiftshader"]}:{});
  try{await check(b);}finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
