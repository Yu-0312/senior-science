#!/usr/bin/env node
// node tools/transfer-check.js URL chromium --phone --all
// Test the measured law in a new situation, using ordinary student controls.
"use strict";
const assert=require("node:assert/strict"), fs=require("node:fs");
const base=new URL("missions.html",process.argv[2]||"http://127.0.0.1:49455/");
const engine=process.argv[3]||"chromium",flag=s=>process.argv.includes("--"+s);
const phone=flag("phone")||flag("tiny");
const viewport=flag("tiny")?{width:320,height:720}:phone?{width:390,height:844}:{width:1310,height:832};
const photos=process.env.TRIAL_SHOTS;
async function check(browser){
  const p=await browser.newPage({viewport,hasTouch:phone,reducedMotion:"reduce",serviceWorkers:"block"});
  const errors=[];
  p.on("pageerror",e=>errors.push(e.message));
  if(base.protocol==="file:")await p.context().setOffline(true);
  await p.addInitScript(theme=>localStorage.setItem("pl-theme",JSON.stringify(theme)),flag("dark")?"dark":"light");
  p.setDefaultTimeout(10000);
  await p.goto(base.href+"#measurements");
  const q=sel=>p.locator(sel),button=k=>q('[data-action="'+k+'"]');
  const act=async k=>phone?button(k).tap():button(k).click();
  const read=()=>p.evaluate(()=>{
    const m=ProbeLab.cases.get(location.hash.slice(1).split("/")[0]);
    return JSON.parse(localStorage.getItem(ProbeLab.storeKey(m,false)));
  });
  const shoot=async(name,target)=>{
    if(!photos)return;
    fs.mkdirSync(photos,{recursive:true});
    if (target)await target.screenshot({path:photos+"/"+name+".png"});
    else await p.screenshot({path:photos+"/"+name+".png"});
  };
  const fit=async id=>{
    const problems=await p.evaluate(()=>{
      const failures=[];
      for(const e of document.querySelectorAll("html,.trial-axis,.trial-operation,.trial-pads,.prediction,.side,.heading,.prediction-view,button,summary,.trial-prior p")){
        if(e.clientWidth&&e.scrollWidth>e.clientWidth+2)failures.push([e.className,e.textContent.slice(0,27),e.scrollWidth-e.clientWidth]);
      }
      for(const e of document.querySelectorAll(".prediction-view svg text")){
        if(!e.getClientRects().length)continue;
        const b=e.getBBox();
        if(b.x<-.5||b.y<-.5||b.x+b.width>480.5||b.y+b.height>200.5)
          failures.push([e.textContent,b.x,b.y,b.width]);
      }
      return failures;
    });
    assert.deepEqual(problems,[],id+" "+JSON.stringify(problems));
  };
  const demos=["gas","torsion-pendulum","heat-engine-principle","air-column-resonance","rgb-color-mixing","lorentz","satellite-orbit"];
  const ids=await p.evaluate(()=>Array.from(ProbeLab.cases.values()).filter(m=>m.scenarios).map(m=>m.id));
  if(flag("all"))assert.equal(ids.length,30);
  assert(ids.length);
  let count=0;
  for (const id of ids) {
    if(!flag("all")&&!demos.includes(id))continue;
    for(let v=0;v<(flag("all")?3:1);v++){
      const goal=await p.evaluate(([id,v])=>{
        const L=ProbeLab,m=L.cases.get(id),s=m.scenarios[v];
        localStorage.setItem(L.storeKey(m,false),JSON.stringify(L.fresh(m,v)));
        return s.axes.reduce((a,r)=>a.flatMap(p=>r.steps.map((_,i)=>p.concat(i))),[[]]).find(b=>L.testPlan(s,b).ok);
      },[id,v]);
      await p.goto(base.href+"#"+id+"/challenge");
      await button("measure").waitFor();
      assert.equal(await q(".prediction").count(),0);
      await act("measure");
      assert(await button("verify").isDisabled());
      await act("axis-x-1"); await act("measure");
      await button("predict").waitFor(); await act("predict");
      await fit(id);
      assert(await q(".trial-outcome").isHidden());
      if(!v&&demos.includes(id))await shoot(id+"-predict");
      await act("verify");
      await q(".trial-outcome").waitFor();
      assert(!(await read()).done);
      assert.deepEqual((await read()).last,(await read()).settings);
      if(!v&&demos.includes(id))await shoot(id+"-feedback",q(".side"));
      await fit(id);
      if(!v&&["gas","torsion-pendulum","rgb-color-mixing"].includes(id)){
        const svg=q(".prediction-view.aimable svg");
        await svg.scrollIntoViewIfNeeded();
        const r=await svg.boundingBox();
        const point=(x,y)=>({x:r.x+r.width*x/480,y:r.y+r.height*y/200});
        const rgb=id==="rgb-color-mixing";
        const a=rgb?point(43.5,137.5):point(id==="gas"?240:141,100);
        const b=rgb?point(148.5,62.5):point(id==="gas"?324:183,100);
        if(phone&&engine==="chromium"){
          const session=await p.context().newCDPSession(p);
          for(const [type,touchPoints]of [["touchStart",[a]],["touchMove",[b]],["touchEnd",[]]])
            await session.send("Input.dispatchTouchEvent",{type,touchPoints});
          await session.detach();
        }else if(phone) await p.touchscreen.tap(b.x,b.y);
        else{
          await p.mouse.move(a.x,a.y);await p.mouse.down();await p.mouse.move(b.x,b.y,{steps:6});await p.mouse.up();
        }
        const picked=(await read()).settings[0];
        if(rgb)assert((await read()).settings.every(v=>Math.abs(v-14)<=1),id+" both channels");
        else assert(Math.abs(picked-(id==="gas"?17:15))<=1,id+" pointer "+picked);
        await button("trial-0").press("ArrowLeft");
        assert.equal((await read()).settings[0],picked-1);
        const old=await read(); await p.reload(); await button("predict").waitFor(); assert.deepEqual(await read(),old);
      }
      for(const [i,choice] of goal.entries()){
        const key="trial-"+i;
        if(await button(key).count()){
          await button(key).evaluate((e,k)=>{e.value=k;e.dispatchEvent(new Event("input",{bubbles:true}));},choice);
        }else await act(key+"-"+choice);
      }
      assert.deepEqual((await read()).settings,goal);
      assert(await q(".trial-outcome").isHidden());
      const prior=q("details.trial-prior").first();
      await prior.locator("summary").click(); await fit(id+" review");
      assert(await prior.locator("svg").isVisible());
      await act("verify");
      await q(".proof").waitFor();
      assert((await read()).done);
      await fit(id+" success");
      if(!v&&demos.includes(id))await shoot(id+"-won",q(".side"));
      const result=await q(".trial-outcome p").textContent();
      assert(decodeURIComponent(await q(".log a[download]").getAttribute("href")).includes(result));
      if(!v){
        const saved=await read();
        await p.reload();
        await q(".proof").waitFor();assert.deepEqual(await read(),saved);
        await p.goto(base.href+"#"+id+"/teach");
        await act("measure");await act("axis-x-1");await act("measure");await act("verify");
        assert.deepEqual(await read(),saved);
        await p.goto(base.href+"#"+id+"/challenge");
        await act("reset");await act("confirm");
        const reset=await read();
        assert(!reset.done && !reset.rows.length && !reset.last && reset.v!==v);
      }
      await p.goto(base.href+"#measurements");
      await q(".ticket").first().waitFor();
      count++;
    }
  }
  const key="probe-v1-run-air-column-resonance";
  const saved=JSON.stringify({v:0,rows:[3,10],cursor:3,pick:[3,10],done:true});
  await p.evaluate(([k,s])=>localStorage.setItem(k,s),[key,saved]);
  await p.goto(base.href+"#air-column-resonance/challenge");
  await q(".archive").waitFor(); await q(".archive summary").click();
  assert((await q(".archive summary").textContent()).includes("425"));
  assert.deepEqual(await q(".archive li").allTextContents(),["20 → 1","60 → 1"]);
  assert(!(await read()).done && (await read()).rows.length===0);
  await act("axis-x-4");await act("measure");
  await act("axis-x-12");await act("measure");await act("verify");
  assert((await read()).done);
  assert.equal(await p.evaluate(k=>localStorage.getItem(k),key),saved);
  assert.deepEqual(errors,[]);
  console.log(engine,base.href,viewport.width,count,"new scenarios, gestures, persistence and old fork OK");
}
(async()=>{
  const b=await require("playwright")[engine].launch();
  try {await check(b);}finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
