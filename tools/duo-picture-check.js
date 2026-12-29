#!/usr/bin/env node
// node tools/duo-picture-check.js http://localhost:8000/ chromium [--all]
// Also accepts /ja/ and webkit. Set DUO_SHOTS to save the key views.
"use strict";
const assert = require("node:assert/strict");
const engine = process.argv[3] || "chromium";
const base = new URL("duo/", process.argv[2] || "http://localhost:8000/").href;
const near = (v,w) => Math.abs(v-w) < 1e-4;

async function test(browser, phone) {
  const viewport = phone ? {width:360,height:740} : {width:1366,height:768};
  const ctx = await browser.newContext({viewport,serviceWorkers:"block",hasTouch:phone,reducedMotion:"reduce"});
  const page = await ctx.newPage();
  page.setDefaultTimeout(14000);
  const errors = [];
  page.on("pageerror", e => errors.push(e.message));
  const model = page.locator(".prediction-model");
  const guide = model.locator("a.model-open");
  const shot = async name => {
    if (process.env.DUO_SHOTS) await page.screenshot({path: process.env.DUO_SHOTS + "/" + engine+"-"+page.viewportSize().width+"-"+name+".png"});
  };
  const visit = async id => {
    await page.evaluate(id => { location.hash=id; },id);
    const art = page.locator('.prediction-model[data-instrument="'+id+'"] .workspace-art');
    await art.waitFor();
    await art.evaluate(img=>img.decode());
    const row = await model.evaluate(a => {
      const id = a.dataset.instrument, S = document.querySelector("#lab-frame").contentWindow.DuoLab.summary;
      const items = DuoDebug.buildItems(id,S);
      const pair = DuoDebug.predictionSettings(DuoDebug.current,items,S);
      const box = a.getBoundingClientRect(), open = a.querySelector(".model-open");
      const desc = document.getElementById(open.getAttribute("aria-describedby"))?.textContent;
      // The artwork, angle labels and settings scale are not part of the
      // voice command. Clicking the drawing still activates the same link.
      const middle=document.elementFromPoint(box.x+box.width/2,box.y+box.height/2);
      if(box.y>0 && box.bottom<innerHeight && !open.contains(middle))throw Error("unlinked artwork "+id);
      const inside = b => b.left >= box.left-1 && b.right <= box.right+1 && b.top >= box.top-1 && b.bottom <= box.bottom+1;
      const overflows = [...a.querySelectorAll(".model-open, .setting-value, .settings-label, .setting-value strong")]
        .some(el=>!inside(el.getBoundingClientRect()) || el.scrollWidth > el.clientWidth+1);
      const clean = t => t.replace(/−/g,"-").replace(/\s/g,"");
      const labels = [...a.querySelectorAll(".setting-value strong")].map(t=>clean(t.textContent));
      const numbers = pair?.text.map(clean);
      return { kind:pair?.kind || "art", label:open.textContent+" · "+document.getElementById("lesson-title").textContent,
        overflows:overflows || a.scrollWidth > a.clientWidth+1 || a.scrollHeight > a.clientHeight+1 ||
          document.getElementById("lesson-body").scrollWidth > document.getElementById("lesson-body").clientWidth+1,
        match:pair ? numbers.every(t=>clean(desc||"").includes(t)) &&
          (pair.kind === "pendulum" || (labels.length===numbers.length && numbers.every((v,i)=>labels[i].startsWith(v)))) :
          !!items[0].prediction.ask && !labels.length && !desc, labels, numbers, desc };
    });
    assert(row.match && !row.overflows,id+" "+JSON.stringify(row));
    assert.equal(await guide.getAttribute("aria-label"),row.label,id);
    assert.equal(await guide.getAttribute("title"),row.label,id);
    assert((await guide.getAttribute("href")).endsWith("#"+id+"/parts"),id);
    return row;
  };
  async function pendulum(id, ratio) {
    const row = await visit(id);
    assert.equal(row.kind,"pendulum");
    const sketch = model.locator("svg:visible");
    const shape = await sketch.evaluate(svg=>{
      const pos = sel => {
        const o = svg.querySelector(sel);
        const point = new DOMPoint(o.cx.baseVal.value,o.cy.baseVal.value).matrixTransform(o.getScreenCTM());
        return [point.x,point.y];
      };
      const [x,y] = pos(".suspension"), [a,b]=pos(".short-bob"), [c,d]=pos(".long-bob");
      const [u,v]=pos(".detail-pivot"),[i,j]=pos(".detail-bob");
      const n = Math.hypot(a-x,b-y);
      const label = svg.closest(".prediction-model").querySelector(".model-open").getBoundingClientRect();
      const texts = [...svg.querySelectorAll("text")];
      const clash = [...texts,svg.querySelector(".long-bob")].some(el=>{
        const box=el.getBoundingClientRect();
        return box.bottom>label.top && box.right>label.left && box.left<label.right;
      });
      return {ratio:Math.hypot(c-x,d-y)/n, zoom:Math.hypot(i-u,j-v)/n,
        angles:[Math.atan2(a-x,b-y),Math.atan2(c-x,d-y),Math.atan2(i-u,j-v)].map(q=>q*180/Math.PI),
        labels:texts.map(t=>t.textContent),clash};
    });
    assert(near(shape.ratio,ratio) && near(shape.zoom,4) && shape.angles.every(t=>near(t,8)),JSON.stringify(shape));
    assert(!shape.clash && row.desc.includes("8°") && shape.labels.length===5 &&
      shape.labels.includes("8°") && shape.labels.includes("T ?") && shape.labels.some(t=>t.includes("×4")) &&
      row.numbers.every(n=>shape.labels.some(t=>t.replace(/\s/g,"")===n)),JSON.stringify(shape));
  }

  await page.goto(base+"#pendulum");
  await pendulum("pendulum",16);
  await shot("pendulum");
  assert(await page.locator("#btn-check").isDisabled());
  const choice = page.locator(".choice").nth(1);
  if (phone) await choice.tap(); else await choice.press("Space");
  assert.equal(await choice.getAttribute("aria-checked"),"true");
  await page.reload();
  await pendulum("pendulum",16);
  assert.equal(await choice.getAttribute("aria-checked"),"true");
  if (phone) await model.tap(); else await guide.press("Enter");
  const frame = page.frameLocator(".instrument-frame");
  await frame.locator(".parts-view .volume[data-ready=true]").waitFor();
  await shot("parts");
  if (phone) await page.locator(".instrument-return").tap();
  else await page.locator(".instrument-return").press("Escape");
  await page.waitForFunction(()=>!document.querySelector(".instrument-dialog") && !history.state?.plBench);
  assert(await guide.evaluate(a=>a===document.activeElement));
  assert.equal(await choice.getAttribute("aria-checked"),"true");
  assert.equal(await page.evaluate(()=>DuoDebug.phase),"answer");
  await page.locator("#btn-check").click();
  assert.equal(await page.locator(".choice.right, .choice.wrong").count(),0);
  assert.equal(await page.evaluate(()=>DuoDebug.state.xp),0);
  await page.locator("#btn-check").click();
  await page.waitForFunction(()=>DuoDebug.current?.kind==="lab");
  assert.equal(await model.count(),0);

  if (phone) await page.setViewportSize({width:320,height:680});
  await pendulum("pendulum-measure-g",8);
  await shot("measure-g");
  const examples = { "reflection-boundary":"boundary", "snell":"incidence", "incline":"angle", "work-angle":"angle",
    "beats":"beats", "polarization":"polarization", "ohms":"scale", "uniform-accel":"scale",
    "photoelectric":"scale", "heat-transfer":"scale", "lenz":"art" };
  for (const [id,kind] of Object.entries(examples)) {
    if (id === "ohms") await page.setViewportSize(viewport);
    const row = await visit(id);
    assert.equal(row.kind,kind,id);
    if (kind === "beats" || kind === "polarization") {
      assert.equal(await model.locator(".sweep svg").count(),3);
      assert.deepEqual(row.labels, kind === "beats"?["f₁=4Hz","f₁=9Hz","f₁=12Hz"]:["0°","90°","180°"]);
      if (kind === "beats") assert(row.desc.includes("f₂ = 9 Hz"));
    }
    if (id === "uniform-accel" || id === "ohms") {
      const scale = await model.locator(".setting-scale").evaluateAll(scales=>scales.map(el=>
        ["--zero","--value"].map(key=>parseFloat(el.style.getPropertyValue(key)))));
      if (id === "uniform-accel") assert.deepEqual(scale,[[50,0],[50,100]]);
      else assert(near(scale[0][1],100/24) && scale[1][1]===100);
    }
    await shot(id);
  }
  if (phone) {
    await page.setViewportSize({width:740,height:360});
    await pendulum("pendulum-measure-g",8);
    assert(await model.evaluate(a=>a.getBoundingClientRect().bottom <= document.querySelector("#lesson-foot").getBoundingClientRect().top));
    await shot("rotated");
    await page.setViewportSize({width:320,height:680});
    const zoom = await page.addStyleTag({content:"html{font-size:200%!important}"});
    await pendulum("pendulum-measure-g",8);
    await shot("large-text");
    await visit("beats");
    await zoom.evaluate(el=>el.remove());
  }
  if (process.argv.includes("--all")) {
    const ids = await page.evaluate(()=>[...PhysicsLabVolumes.keys()]);
    const counts = {};
    for (const id of ids) {
      if (id === "pendulum") continue; // already reached the next question
      const {kind} = await visit(id);
      counts[kind] = (counts[kind]||0)+1;
    }
    assert.equal(ids.length,226);
    console.log(page.viewportSize().width, "additional picture checks", counts);
  }
  assert.deepEqual(errors,[]);
  await ctx.close();
  console.log(engine,viewport.width,"prediction diagrams, guide, saved choice and hand-off passed");
}

(async()=>{
  const browser=await require("playwright")[engine].launch(engine==="chromium"?{args:["--enable-unsafe-swiftshader"]}:{});
  try {
    await test(browser,false);
    await test(browser,true);
  } finally { await browser.close(); }
})().catch(e=>{ console.error(e); process.exitCode=1; });
