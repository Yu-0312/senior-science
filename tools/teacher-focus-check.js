#!/usr/bin/env node
// node tools/teacher-focus-check.js URL chromium [--phone] [--dark]
// Share the same point on two instruments without cropping the printout.
"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const base = new URL("index.html",process.argv[2] || "http://127.0.0.1:49455/");
const engine = process.argv[3] || "chromium";
const phone = process.argv.includes("--phone");
const dark = process.argv.includes("--dark");
const shots=process.env.FRAME_SHOTS;
const viewport = phone ? {width:320,height:736} : {width:1280,height:780};

async function check(browser) {
  const page=await browser.newPage({viewport,hasTouch:phone,serviceWorkers:"block",reducedMotion:"reduce"});
  if (base.protocol==="file:") await page.context().setOffline(true);
  const issues=[];
  page.on("pageerror",e=>issues.push(e.message));
  await page.addInitScript(dark=>{
    if (self!==top) return;
    localStorage.setItem("pl-view3d","2d");
    localStorage.setItem("pl-theme",JSON.stringify(dark ? "dark" : "light"));
    Object.defineProperty(navigator,"clipboard",{value:{writeText:async url=>{window.copy=url;}}});
  },dark);
  page.setDefaultTimeout(15000);
  const lens=page.locator(".frame-lens[open]");
  const q=s=>lens.locator(s);
  const map=q(".frame-map"),toggle=q(".frame-magnify"),plus=q(".frame-scale button").last();
  const act=e=>phone ? e.tap() : e.press("Enter");
  const shoot=async name=>{
    if (!shots) return;
    fs.mkdirSync(shots,{recursive:true});
    await page.screenshot({path:shots+"/"+name+".png"});
  };
  async function open(hash) {
    await page.goto(base.href+hash,{waitUntil:"domcontentloaded"});
    await lens.waitFor();
    await lens.evaluate(d=>Promise.all([...d.querySelectorAll("img")].map(im=>im.decode())));
  }
  async function verify(zoom,fx,fy) {
    const snapshot=await lens.evaluate(d=>{
      const frames=[...d.querySelectorAll(".frame-photo")].map(w=>{
        const im=w.querySelector("img"),r=w.getBoundingClientRect(),t=im.getBoundingClientRect();
        const x=(r.left-t.left)/(t.width-r.width),y=(r.top-t.top)/(t.height-r.height);
        return [t.width/r.width,t.height/r.height,x,y,im.naturalWidth];
      });
      const over=[d,...d.querySelectorAll(".frame-pane,.frame-optics,.lesson-header,button,.frame-data>div")]
        .filter(el=>el.clientWidth>0 && el.scrollWidth>el.clientWidth+1).map(el=>el.className);
      return {frames,over,active:d.querySelector(".frame-magnify").getAttribute("aria-pressed")};
    });
    assert.equal(snapshot.active,String(zoom>1));
    assert.equal(await map.isVisible(),zoom>1);
    assert.equal(snapshot.frames.length,2);
    assert.deepEqual(snapshot.over,[]);
    for (const [width,height,x,y,pixels] of snapshot.frames) {
      assert(pixels>=1000,"1x displays should receive sharp frames ("+pixels+")");
      assert(Math.abs(width-zoom)<.003 && Math.abs(height-zoom)<.003,JSON.stringify(snapshot));
      if (zoom>1) {
        assert(Math.abs(x-fx)<.005 && Math.abs(y-fy)<.005,JSON.stringify(snapshot));
      }
    }
  }
  const copy=async()=>{
    await act(q(".frame-copy"));
    return new URL(await page.evaluate(()=>window.copy)).hash;
  };
  const save=async()=>{
    const [download]=await Promise.all([page.waitForEvent("download"),act(q(".frame-save"))]);
    const data=fs.readFileSync(await download.path());
    await download.delete();
    assert.equal(data.toString("ascii",1,4),"PNG");
    return data;
  };
  await open("#prepare?pair=freefall.2.3.35");
  await verify(1);
  const original = await save();
  await act(toggle);
  await verify(2,.5,.5);
  await act(plus);
  await verify(3,.5,.5);
  await map.press("ArrowLeft"); await map.press("ArrowDown");
  await verify(3,.44,.56);
  await map.press("Home");
  await verify(3,.5,.5);
  const area=await map.boundingBox();
  const from=[area.x+area.width*.5,area.y+area.height*.5];
  const to=[area.x+area.width-2,area.y+2];
  if (phone) await page.touchscreen.tap(...to);
  else {
    await page.mouse.move(...from); await page.mouse.down();
    await page.mouse.move(...to,{steps:6}); await page.mouse.up();
  }
  await verify(3,1,0);
  await q(".frame-handle").press("ArrowRight");
  assert.equal(await copy(),"#prepare?pair=freefall.2.3.36.z3.1000.0");
  await act(q(".frame-side"));
  await verify(3,1,0);
  assert((await save()).equals(original),"file output stays full size and unchanged");
  const shared=await copy();
  assert.equal(shared,"#prepare?pair=freefall.2.3.both.z3.1000.0");
  await page.reload();
  await open(shared);
  await verify(3,1,0);
  await q(".frame-select select").first().selectOption("2");
  await verify(3,1,0);
  assert.equal(await copy(),"#prepare?pair=freefall.3.2.both.z3.1000.0");
  await map.press("Home");
  await act(plus); await act(plus);
  assert(await plus.isDisabled());
  await verify(5,.5,.5);
  await act(toggle); await verify(1);
  assert.equal(await copy(),"#prepare?pair=freefall.3.2.both");
  await open("#prepare?pair=vernier-micrometer.1.3.both.z2.450.500");
  await verify(2,.45,.5); await shoot("measure");
  await act(q(".frame-side")); await verify(2,.45,.5); await shoot("wipe");
  await open("#prepare?pair=oscilloscope.1.2.60.z2.300.455");
  await verify(2,.3,.455); await shoot("scope");
  await act(q(".lesson-close"));
  await lens.waitFor({state:"detached"});
  assert.deepEqual(issues,[]);
  console.log(engine,base.pathname,viewport.width,"aligned crops, pointer, keys, limits, swaps, sharing and unchanged full PNG passed");
}
(async()=>{
  const browser=await require("playwright")[engine].launch();
  try { await check(browser); } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1;});
