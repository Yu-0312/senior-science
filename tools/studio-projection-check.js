// node tools/studio-projection-check.js http://127.0.0.1:49455/ [both|chromium|webkit] [--all]
// Real lessons in fresh profiles. No mock readings, replay data or injected scripts.
// The regular check uses touch and keyboard. --all also checks every published
// pair in both languages, in small classes to stay below WebKit's history limit.
"use strict";
const assert=require("node:assert/strict");

// This function runs in the lesson's own document. Compare the exact drawing
// with a fresh replay and the visible thumbnail, including labels and units.
async function verify({mode,ids}){
  const S=window.ProbeLab.studio;
  const q=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)];
  const hit=key=>q('[data-action="'+key+'"]').click();
  const rect=n=>n.getBoundingClientRect(),fits=n=>n.scrollWidth<=n.clientWidth+1;
  const test=(ok,issue)=>{if(!ok)throw Error(location.href+" "+issue)};
  function inspect(active){
    const dialog=q(".pair-projector[open]");
    test(dialog&&!dialog.querySelector("img,canvas,iframe,input"),"expected original vector views");
    const body=dialog.querySelector(".projection-body"),toolbar=dialog.querySelector(".projection-bar");
    const id=location.hash.slice(1).split("/")[0],spec=S.labs.get(id),data=spec.evidence;
    const timeline=S.timeline(spec),steps=S.history(spec,spec.example);
    const panels=all(".projection-grid>section"),thumbs=all(".observation .pair-grid>div");
    const choice=dialog.querySelector('[aria-pressed="true"]');
    test(choice?.dataset.action==="project-"+active&&document.activeElement===choice,"mode or focus");
    test(panels.length===2&&thumbs.length===2&&body.querySelector("p").textContent===data.ask,"missing pair or prompt");
    test(fits(dialog)&&fits(toolbar)&&fits(body)&&body.scrollTop===0,"overflow or stale scroll");
    for(const b of toolbar.querySelectorAll("button:not([hidden])")){
      const r=rect(b);
      test(r.width>=44&&r.height>=44&&r.left>=-1&&r.top>=-1&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1,"control bounds");
    }
    const frames=[];
    for(const [i,token] of [data.first,data.second].entries()){
      const {index,chapter,changed}=timeline.seek(token);
      test(chapter&&!changed&&timeline.token(index)===token,"redirected chapter");
      const svg=document.createElementNS("http://www.w3.org/2000/svg","svg");
      const expected=S.frame(spec,steps[index].state,svg);
      const card=panels[i],source=thumbs[i],image=card.querySelector("svg"),value=card.querySelector(".projection-reading");
      test(!expected.archive&&value.textContent===expected.reading&&value.textContent===source.querySelector(".pair-reading").textContent,"reading "+i);
      test(image.innerHTML===svg.innerHTML&&image.outerHTML===source.querySelector("svg").outerHTML,"drawing "+i);
      test(card.querySelector("h3").textContent===String(i+1)+source.querySelector("strong").textContent,"caption "+i);
      test(card.hidden===(active!==2&&active!==i),"unexpected visible pane");
      if(card.hidden)continue;
      const r=rect(image);
      test(Math.abs(r.width-2*r.height)<1&&r.y>=rect(body).y&&r.bottom<=innerHeight+1,"cropped drawing");
      test(r.width>=Math.min(240,innerWidth*.4)&&fits(card)&&fits(value),"small frame or overflowing text");
      if(innerWidth<=390)test(r.width>=innerWidth*.89,"not using phone width");
      frames.push([r.x,r.y,r.width,r.height].map(Math.round));
    }
    if(active===2)test(frames[0][1]===frames[1][1]&&frames[0][0]<frames[1][0],"misaligned comparison");
    return {frames,overflow:body.scrollHeight-body.clientHeight};
  }
  if(!ids)return inspect(mode);
  for(const id of ids){
    const path="#"+id+"/demo",data=S.labs.get(id).evidence;
    if(location.hash!==path)await new Promise(done=>{
      addEventListener("hashchange",()=>done(),{once:true});location.hash=path;
    });
    const saved=S.raw(id),cue=()=>all(".observation-options button").flatMap(b=>{
      const r=rect(b);return [r.x,r.y+scrollY,r.width,r.height];
    }),before=cue();
    for(const [key,token] of [["predict-node",data.first],["compare-nodes",data.second]]){
      hit(key);
      const after=cue();
      test(before.every((v,i)=>Math.abs(v-after[i])<=1),"moving controls");
      test(location.hash===path+"/"+token&&q("#language").hash===location.hash,"stale URL");
      if(key==="predict-node")test(!q(".pair-open,.pair-expand,.pair-projector"),"early comparison");
    }
    const [a,b]=all(".pair-open").map(rect);
    test(fits(q(".observation"))&&Math.abs(a.y-b.y)<1,"thumbnail alignment");
    test(rect(q(".paired summary")).right<=rect(q(".pair-expand")).x+1,"overlapping targets");
    hit("enlarge-2");const first=inspect(0);
    hit("project-1");const second=inspect(1);
    test(first.frames.join()===second.frames.join(),"numbered scenes moved");
    hit("close-projection");
    test(!q(".pair-projector")&&document.activeElement===q(".pair-expand"),"return focus");
    test(S.raw(id)===saved&&location.hash===path+"/"+data.second,"progress or URL changed");
  }
}

async function check(browser,site,all=false){
  const action=(p,k)=>p.locator('[data-action="'+k+'"]');
  for(const lang of ["zh","ja"]){
    const context=await browser.newContext({hasTouch:true,serviceWorkers:"block",reducedMotion:"reduce"});
    const errors=[],url=new URL((lang==="ja"?"ja/":"")+"missions.html?view=2d",site);
    const newPage=async()=>{
      const p=await context.newPage();
      p.on("pageerror",e=>errors.push(e.message));
      p.setDefaultTimeout(10000);
      return p;
    };
    try{
      const p=await newPage(),button=k=>action(p,k),tap=k=>button(k).tap();
      const load=async hash=>p.goto(url.href+"#"+hash,{waitUntil:"domcontentloaded"});
      const absent=async()=>assert.equal(await p.locator(".pair-projector,.pair-open,.pair-expand").count(),0);
      const saved=id=>p.evaluate(key=>ProbeLab.studio.raw(key),id);
      const panel=mode=>p.evaluate(verify,{mode});
      const closed=async key=>{
        await p.locator(".pair-projector").waitFor({state:"detached"});
        assert(await button(key).evaluate(b=>b===document.activeElement&&getComputedStyle(document.documentElement).overflowY!=="hidden"),key+" did not regain focus");
      };
      await p.setViewportSize({width:390,height:750});
      await load("uniform-accel/studio");
      await p.locator('[data-tool="t1"]').tap();
      const draft=await saved("uniform-accel");
      assert(draft&&!JSON.parse(draft).proof,"a genuine unfinished measurement");
      await absent();
      const ids=await p.evaluate(()=>ProbeLab.catalog.map(row=>row[0]));
      assert.equal(new Set(ids).size,226);
      assert.equal(await p.locator("html").getAttribute("lang"),lang==="ja"?"ja":"zh-Hant");
      const cases=[
        ["uniform-accel",390,750,100],
        [lang==="ja"?"sound-intensity":"wire-resistivity",320,640,150],
        [lang==="ja"?"lens-focal-measurement":"atwood",320,560,150],
        ["mutual-induction",568,320,150],
        [lang==="ja"?"geiger-statistics":"closed-circuit-emf",1180,760,lang==="ja"?150:100]
      ];
      for(const [id,width,height,font] of cases){
        await p.setViewportSize({width,height});
        await load(id+"/demo");
        await button("predict-node").waitFor();
        // A display preference only. All content, history and scripts are live.
        await p.evaluate(size=>{document.documentElement.style.fontSize=size+"%"},font);
        await absent();
        const top=()=>button("compare-nodes").evaluate(b=>b.getBoundingClientRect().top+scrollY);
        const y=await top(),progress=await saved(id);
        await tap("predict-node");await absent();assert(Math.abs(y-await top())<=1,id+" prediction moved");
        await tap("compare-nodes");assert(Math.abs(y-await top())<=1,id+" reveal moved");
        const here=p.url(),wide=width>=560;
        await tap("enlarge-2");const start=await panel(wide?2:0);
        if(start.overflow>15){
          await p.locator(".projection-body").focus();await p.keyboard.press("End");
          await p.waitForFunction(()=>{const b=document.querySelector(".projection-body");return b.scrollHeight-b.clientHeight-b.scrollTop<1});
        }
        await p.keyboard.press("ArrowRight");const b=await panel(1);
        await p.keyboard.press("ArrowLeft");const a=await panel(0);
        assert.deepEqual(a.frames,b.frames,id+" A/B geometry");
        if(wide){await tap("project-2");await panel(2)}
        await p.keyboard.press("Escape");await closed("enlarge-2");
        await tap("enlarge-1");await panel(1);await tap("project-0");await panel(0);
        await tap("close-projection");await closed("enlarge-1");
        assert.equal(p.url(),here);assert.equal(await saved(id),progress);
        await button("enlarge-0").focus();await p.keyboard.press("Enter");await panel(0);
        if(width===320){
          await p.setViewportSize({width:740,height:390});
          await button("project-2").waitFor();await tap("project-2");await panel(2);
          await p.setViewportSize({width,height});
          await button("project-2").waitFor({state:"hidden"});await panel(0);
        }
        await load(id+"/studio");
        await p.locator(".maker:not(.demo-mode)").waitFor();await absent();
        assert.equal(await saved(id),progress);
        assert(await p.evaluate(()=>getComputedStyle(document.documentElement).overflowY!=="hidden"),"route left scroll locked");
        await load(id+"/demo");await tap("compare-nodes");await tap("undo");await absent();
      }
      assert.equal(await saved("uniform-accel"),draft);
      await p.close();
      // A fresh document per class, one page at a time. Do not override
      // replaceState or retry writes silently when the browser throttles them.
      if(all)for(let i=0;i<ids.length;i+=16){
        const batch=ids.slice(i,i+16),page=await newPage();
        try{
          await page.setViewportSize({width:320,height:640});
          await page.goto(url.href+"#"+batch[0]+"/demo",{waitUntil:"domcontentloaded"});
          await action(page,"predict-node").waitFor();
          await page.evaluate(()=>{document.documentElement.style.fontSize="150%"});
          await page.evaluate(verify,{ids:batch});
        }finally{await page.close()}
      }
      assert.deepEqual(errors,[]);
      console.log("PASS",browser.browserType().name(),lang,cases.length,"touch and keyboard cases"+(all?", "+ids.length+" pairs at 320px / 150%":""));
    }finally{await context.close()}
  }
}
module.exports=check;
if(require.main===module)(async()=>{
  const flags=process.argv.slice(2),[site="http://127.0.0.1:49455/",choice="both"]=flags.filter(s=>!s.startsWith("--"));
  assert(["both","chromium","webkit"].includes(choice),"choose both, chromium or webkit");
  for(const name of choice==="both"?["chromium","webkit"]:[choice]){
    const browser=await require("playwright")[name].launch();
    try{await check(browser,site,flags.includes("--all"))}finally{await browser.close()}
  }
})().catch(e=>{console.error(e);process.exitCode=1});
