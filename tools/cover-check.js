/* Round trip: preview -> actual pendulum, then a teacher's chapter jump.
   node tools/cover-check.js http://127.0.0.1:49455/ chromium [screenshots]
   Use a new storage context; do not read or mutate classroom records. */
"use strict";
const fs=require("node:fs"),assert=require("node:assert/strict");
const url=new URL(process.argv[2]||"http://127.0.0.1:49455/");
const engine=process.argv[3]||"chromium",out=process.argv[4];

async function visit(browser,width) {
  const ctx=await browser.newContext({serviceWorkers:"block",reducedMotion:"reduce",
    viewport:{width,height:width>900?819:844}});
  const p=await ctx.newPage(),errors=[];
  p.setDefaultTimeout(9000);
  p.on("pageerror",e=>errors.push(e.message));
  await p.addInitScript(()=>{localStorage.setItem("pl-view3d","2d");window.PhysicsLabNoAutoplay=true;});
  const locate=s=>p.locator(s).first();
  const snap=async name=>{
    assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),name+" overflow");
    if(out){
      fs.mkdirSync(out,{recursive:true});
      await p.screenshot({path:out+"/"+width+"-"+name+".png"});
    }
  };
  await p.goto(new URL("index.html",url).href);
  const range=locate("#swing-length"),link=locate(".specimen-link");
  await p.waitForFunction(()=>document.querySelector("#hero-start").hash!=="#home");
  assert.equal(await locate("#hero-start").evaluate(a=>a.hash),"#uniform-accel");
  assert((await locate("#hero-start").innerText()).includes("等加速度直線運動"));
  await snap("start");
  await range.press("Home");
  assert.equal(await locate("#ss-period").textContent(),"1.00 s");
  const pin=locate("#swing-pin"),ref=locate("#ss-reference");
  assert((await range.boundingBox()).y+38<844,"length slider should be usable before scrolling");
  await pin.click();
  assert.equal(await pin.getAttribute("aria-pressed"),"true");
  assert.equal(await ref.getAttribute("visibility"),"visible");
  const readPeriod=async()=>parseFloat(await locate("#ss-period").textContent());
  const short=await readPeriod();
  const baseline=await locate("#ss-baseline").textContent();
  assert(baseline.includes("0.25 m") && baseline.includes(short.toFixed(3)+" s"));
  await range.press("End");
  const long=await readPeriod();
  assert.equal((long-short).toFixed(3)+" s",(await locate("#ss-question").textContent()).match(/[0-9.]+ s/)[0]);
  assert.equal(await locate("#ss-baseline").textContent(),baseline);
  assert.notEqual(await locate("#ss-reference-trace").getAttribute("d"),await locate("#ss-trace").getAttribute("d"));
  await snap("pinned");
  await pin.click();
  assert.equal(await ref.getAttribute("visibility"),"hidden");
  assert.equal(await locate("#ss-reference-trace").getAttribute("d"),null);
  await range.press("Home");
  const bob=locate("#ss-ball");await bob.scrollIntoViewIfNeeded();
  const r=await bob.boundingBox();
  await p.mouse.move(r.x+r.width*.5,r.y+r.height*.5);
  await p.mouse.down();await p.mouse.move(r.x+r.width*.5,r.y+r.height*.5+50,{steps:5});await p.mouse.up();
  const cm=Number(await range.inputValue());
  assert(cm>25&&cm<144,"no slider change from the bob "+cm);
  await range.press("End");
  assert.equal(await locate("#ss-period").textContent(),"2.41 s");
  // Capture the public built-hook result, leaving restoration to the app.
  await p.evaluate(()=>sessionStorage.setItem("pl-teacher-stage","1"));
  for (const n of [144,25,79]){
    if(n!==144){await p.goto(new URL("index.html#home",url).href);await range.waitFor();}
    await range.evaluate((e,n)=>{e.value=n;e.dispatchEvent(new Event("input",{bubbles:true}));},n);
    const period=await locate("#ss-period").textContent();
    assert((await link.getAttribute("href")).includes("0~"+(n/100)));
    await link.click();
    await locate('#sim-root[data-sim-id="pendulum"] .sim-canvas').waitFor();
    await p.waitForFunction(expected=>{
      const controls=Array.from(document.querySelectorAll('#sim-root .sim-controls input[type="range"]'));
      return controls[0]&&Number(controls[0].value)===expected/100&&Number(controls[2].value)===15;
    },n);
    assert.equal(await p.evaluate(()=>document.body.classList.contains("stage-only")),false);
    // The readouts repaint on the next simulation frame in WebKit.
    await p.waitForFunction(period=>{
      const t=document.querySelector("#sim-root .sim-readouts")?.innerText||"";
      return t.includes(period.slice(0,-2))||t.includes(String(parseFloat(period)));
    },period);
    const displayed=await locate("#sim-root .sim-readouts").innerText();
    assert(displayed.includes(period.slice(0,-2))||displayed.includes(String(parseFloat(period))),displayed+" "+period);
    assert.equal(await locate(".path-meter").getAttribute("aria-valuenow"),"0");
    await snap("transfer-"+n);
    const detail=p.locator("#sim-root .sim-handle[role=slider]").last();
    assert.equal(await detail.isVisible(),n<=100);
    if(n===25){
      const entries=p.locator(".gate-stamps button");
      await locate(".gate-log-head button").click();
      await p.waitForFunction(()=>document.querySelectorAll(".gate-stamps button:enabled").length===3);
      const times=(await entries.locator("b").allTextContents()).map(parseFloat);
      const T=2*Math.PI*Math.sqrt(.25/9.8);
      assert(Math.abs(times[1]-times[0]-T/2)<.001&&Math.abs(times[2]-times[0]-T)<.001);
      const status=locate(".gate-log [role=status]");
      await entries.nth(0).click();
      await entries.nth(1).press("Enter");
      assert((await status.innerText()).includes((times[1]-times[0]).toFixed(3)));
      await entries.nth(1).click();await entries.nth(2).press("Space");
      assert((await status.innerText()).includes((times[2]-times[0]).toFixed(3)));
      await snap("elapsed");
      await p.locator('#sim-root .sim-controls input[type="range"]').nth(1).evaluate(e=>e.dispatchEvent(new Event("input",{bubbles:true})));
      assert(await locate(".gate-stamps").isVisible(),"unchanged settings lost measurements");
      await p.locator('#sim-root .sim-controls input[type="range"]').nth(1).evaluate(e=>{
        e.stepUp();e.dispatchEvent(new Event("input",{bubbles:true}));e.dispatchEvent(new Event("change",{bubbles:true}));
      });
      await locate(".gate-stamps").waitFor({state:"hidden"});
    }
    if(n===79){
      const angle=()=>p.locator('#sim-root .sim-controls input[type="range"]').nth(2).inputValue();
      await detail.press("ArrowRight");
      assert.equal(await angle(),"16");
      await detail.scrollIntoViewIfNeeded();
      const box=await detail.boundingBox(),x=box.x+box.width/2,y=box.y+box.height/2;
      await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(x-7,y,{steps:4});await p.mouse.up();
      assert((Number(await angle()))<16,"no change from magnified bob");
      assert.equal(await locate(".path-meter").getAttribute("aria-valuenow"),"0");
      // Restore the 15° used by the cover. Observations at different
      // release angles are not interchangeable when revisiting a pair.
      const changeAngle=value=>p.locator('#sim-root .sim-controls input[type="range"]').nth(2).evaluate((e,v)=>{
        e.value=v;
        for(const name of ["input","change"])e.dispatchEvent(new Event(name,{bubbles:true}));
      },value);
      await changeAngle(15);
      // A single user edit selects one of two points. Neither the cover
      // nor a later shared setting may supply a second sample.
      const length=p.locator('#sim-root .sim-controls input[type="range"]').first();
      await length.press("PageUp");
      const amount=Number(await locate(".path-meter").getAttribute("aria-valuenow"));
      const draft=()=>p.evaluate(()=>JSON.parse(localStorage.getItem("pl-path-try-pendulum")));
      const first=await draft();
      assert.equal(amount,50);
      assert.equal(first.lo,Number(await length.inputValue()));
      assert.equal(first.hi,first.lo);
      assert.deepEqual(first.left,first.right);
      assert.equal(await locate(".path-verdict").count(),0);
      await p.goto(new URL("index.html#home",url).href);
      await range.waitFor();await range.press("End");await link.click();
      await p.waitForFunction(()=>document.querySelector('#sim-root .sim-controls input[type="range"]')?.value==="1.44");
      assert.equal(await locate(".path-meter").getAttribute("aria-valuenow"),String(amount));
      assert.deepEqual(await draft(),first,"the cover must not overwrite the measured point");
      await changeAngle(16);
      assert.equal(await locate(".path-meter").getAttribute("aria-valuenow"),"0");
      assert.equal(await p.evaluate(()=>localStorage.getItem("pl-path-try-pendulum")),null);
    }
  }

  await p.goto(new URL("missions.html#photoelectric/demo/2",url).href);
  await locate(".demo-stepper").waitFor();
  const active=()=>locate(".node-options [aria-pressed=true]").getAttribute("data-node");
  assert.equal(await active(),"2");
  const info=await p.evaluate(()=>{
    const s=ProbeLab.studio,lab=s.labs.get("photoelectric");
    return {chapters:lab.chapters,labels:s.history(lab,lab.example).map(k=>k.label)};
  });
  assert.equal(info.chapters.length,3);
  assert(!(await locate(".nodes").innerText()).includes(info.labels[3]),"future answer printed on projector");
  await snap("teach");
  await locate('[data-action="next-node"]').click();
  assert.equal(await active(),"3");
  assert(p.url().endsWith("#photoelectric/demo/3"));
  await locate('[data-action="previous-node"]').click();
  assert.equal(await active(),"2");
  await locate('[data-action="phase-1"]').click();
  assert.equal(await active(),"4");
  await locate('[data-action="volume"]').click();
  await locate('.volume[data-ready="true"]').waitFor();
  if (width<900){
    assert(!await locate(".apparatus").isVisible());
    await locate('[data-action="pair-views"]').click();
    assert(await locate(".apparatus").isVisible());
    assert.equal(await active(),"4");
    await locate('[data-action="pair-views"]').click();
  }
  await locate('[data-action="volume-close"]').click();
  assert(await locate(".apparatus").isVisible());
  assert.equal(await active(),"4");
  await p.reload();
  assert.equal(await active(),"4");
  assert.deepEqual(errors,[]);
  console.log(engine,width,url.pathname,"pendulum, 3 handoffs, chapter jumps and view switch passed");
  await ctx.close();
}

(async()=>{
  const browser=await require("playwright")[engine].launch(engine==="chromium"?{args:["--enable-unsafe-swiftshader"]}:{});
  try{for(const width of [1280,390])await visit(browser,width);}
  finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
