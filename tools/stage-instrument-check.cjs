#!/usr/bin/env node
// node tools/stage-instrument-check.cjs http://127.0.0.1:8080/ chromium
// Run after building ja/. Touch a visible target without locator auto-scroll.
"use strict";
const assert = require("node:assert/strict");
const { pathToFileURL } = require("node:url");
const { resolve } = require("node:path");

const frames = [
  [320,568,"incline-friction-coefficient","lorentz"],
  [390,844,"projectile","projectile"],
  [915,412,"photoelectric","gas"]
];
const settle = p => p.evaluate(() => document.fonts.ready.then(() => new Promise(done =>
  requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(() => done(true)))))));

// BoundingClientRect alone can span the whole screen while a scrolling
// parent hides most or all of the instrument.
async function visible(canvas) {
  return canvas.evaluate(cv => new Promise(resolve => {
    const observer = new IntersectionObserver(([{ intersectionRect: r, boundingClientRect: b }]) => {
      observer.disconnect();
      const top = Math.max(r.top, document.querySelector(".stage-bar").getBoundingClientRect().bottom);
      const wrap = cv.closest(".sim-canvas-wrap");
      let height = 0;
      for (let y = Math.ceil(top); y < Math.floor(r.bottom); ++y) {
        const hits = [.25,.5,.75].filter(f => wrap.contains(document.elementFromPoint(b.x + f*b.width, y)));
        if (hits.length >= 2) ++height;
      }
      resolve({ height, width: r.width, ratio: height/b.height });
    });
    observer.observe(cv);
  }));
}

async function check(page, root, id, interactions) {
  const q = sel => page.locator(sel).first(), keys = page.locator(".moment-stop");
  const canvas = q(".sim-visual-panel .sim-canvas-wrap > canvas.sim-canvas");
  async function hit(el, focused = false) {
    const point = await el.evaluate((b, focus) => {
      const r = b.getBoundingClientRect(), x = r.x + r.width/2, y = r.y + r.height/2;
      if (focus && document.activeElement !== b || !b.contains(document.elementFromPoint(x,y))) return null;
      return [x,y];
    }, focused);
    assert(point, "off-screen, covered or unfocused "+el);
    return point;
  }
  async function tap(el) {
    await page.touchscreen.tap(...await hit(el));
    await settle(page);
  }
  async function key(k) { await page.keyboard.press(k); await settle(page); }
  async function apparatus() {
    const data = await visible(canvas);
    assert(data.width >= 245 && data.height >= 180 && data.ratio >= .9, id+" "+JSON.stringify(data));
    return data;
  }
  await page.goto(new URL("index.html#"+id+"?teach=1",root).href,{ waitUntil:"domcontentloaded" });
  await q(".moment-open").waitFor();
  await q(".stage-side").waitFor();
  await settle(page);
  const initial = await apparatus();
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
  const labels = page.locator("#teacher-moments .moment-jump");
  const n = await keys.count();
  assert(n >= 2 && n === await labels.count());
  for (let i = 0; i < n; ++i) {
    const button = keys.nth(i);
    await hit(button);
    assert(await button.evaluate((el,j) => {
      const r = el.getBoundingClientRect();
      const label = document.querySelectorAll(".moment-jump")[j].lastElementChild.textContent;
      return r.height >= 44 && r.width >= 40 && el.getAttribute("aria-label").includes(label);
    }, i));
  }
  if (!interactions) return initial;
  const picker = q("#stage-picker"), title = q("#stage-picker-title");
  const clipped = await title.evaluate(el => el.scrollWidth > el.clientWidth + 1);
  if (clipped) {
    await tap(picker);
    await hit(q(".stage-menu-item.current"));
    await q("#stage-menu-input").fill("光"); await settle(page);
    await hit(q(".stage-menu-item"));
    await key("Escape"); await hit(picker,true);
  }

  const verify = async i => {
    assert.equal(await labels.nth(i).getAttribute("aria-pressed"),"true");
    assert.equal(await keys.nth(i).getAttribute("aria-pressed"),"true");
    assert.equal(await page.locator(".moment-stop[tabindex='0']").count(),1);
    const route = new URL(page.url()).hash.split("?")[1];
    assert.equal(new URLSearchParams(route).get("teach"),String(i+1));
  };
  for (let i=0;i<n;++i) { await tap(keys.nth(i)); await verify(i); }
  await keys.last().focus();
  await key("Home"); await verify(0);
  await key("ArrowRight"); await verify(1);
  await key("ArrowLeft"); await verify(0);
  await key("End"); await verify(n-1);
  if (await q("#stage-chart").isVisible()) {
    await key("g"); await hit(q(".stage-chart-back"));
    await key("Escape"); await hit(keys.last(),true);
  }
  await tap(q(".moment-open"));
  const back = q(".moment-back");
  await hit(back,true);
  if (clipped) {
    const heading = q(".moment-name");
    assert.equal(await heading.textContent(), await title.textContent());
    await hit(heading);
  }
  assert(await q(".moments-note").evaluate(el => el.getBoundingClientRect().top < innerHeight-35));
  await key("k");
  assert.equal(await q("#stage-moments").getAttribute("aria-expanded"),"false");
  assert(!await q(".moment-focus").isVisible());
  await apparatus();
  await key("k"); await hit(labels.last(),true);
  await q(".guide-toggle").tap();
  await settle(page);
  const next = q(".guide-main");
  await hit(next,true);
  await tap(next);
  assert(await q(".guide-answer").isVisible());
  await hit(next);
  assert(await q(".guide-question").evaluate(el => {
    const r=el.getBoundingClientRect();
    return r.bottom > document.querySelector(".stage-bar").getBoundingClientRect().bottom && r.top < innerHeight;
  }), "Revealing a long answer must keep the question in view");
  await tap(back);
  await hit(keys.last(),true);
  await tap(keys.first()); await verify(0);
  assert.equal(await q(".guide-answer").isVisible(),false);
  assert.equal(await q(".guide-tab[aria-current=step]").textContent(),"1");
  await tap(q(".moment-open"));
  await q(".guide-toggle").tap(); await settle(page);
  assert(await q(".moments-note").isVisible());
  await back.tap(); await settle(page);
  await hit(keys.first(),true); await apparatus();

  const phone = page.viewportSize();
  async function resize(viewport) {
    // Trusted viewport changes are debounced for 120ms by app.js.
    await page.setViewportSize(viewport);
    await page.waitForTimeout(160); await settle(page);
  }
  await resize({width:1280,height:720});
  assert.equal(await keys.count(),0);
  assert(await q(".sim-visual-panel > .moments:first-child").isVisible());
  assert(await labels.first().evaluate(el => el === document.activeElement));
  await resize(phone);
  await hit(keys.first(),true); await apparatus();

  if (id === "photoelectric" && phone.width > 900) {
    // Returning from portrait must preserve keyboard access to the last
    // metal chip, below the default scrollport of the parameter pane.
    const metal = page.locator(".sim-controls .chip").filter({hasText:"4.3"}).first();
    await metal.focus(); await settle(page);
    await hit(metal,true);
    await resize({width:phone.height,height:phone.width});
    await resize(phone);
    await hit(metal,true);
    await key("Space");
    assert.equal(await metal.getAttribute("aria-pressed"),"true");
  }
  return initial;
}

async function dragBoat(page,root) {
  await page.goto(new URL("index.html#relative-motion?teach=1",root).href);
  const active=page.locator('#sim-root[data-sim-id="relative-motion"] .moment-stop[aria-pressed=true]');
  await active.waitFor(); await settle(page);
  const cv = page.locator(".sim-canvas-wrap > canvas.sim-canvas").first();
  const before=await cv.boundingBox(), grip=page.locator(".sim-visual-panel .sim-handle").first();
  const point = await grip.evaluate(el=>{
    const r = el.getBoundingClientRect(), x = r.x+r.width/2, y = r.y+r.height/2;
    return el.contains(document.elementFromPoint(x,y)) ? {x,y} : null;
  });
  assert(point,"Boat speed handle is reachable");
  await page.mouse.move(point.x,point.y); await page.mouse.down();
  try {
    await page.mouse.move(point.x+16,point.y-24,{steps:3}); await settle(page);
    assert.equal(await active.count(),0,"Manual motion must release the displayed node");
    const now=await cv.boundingBox();
    assert(Math.abs(before.y-now.y)<1 && Math.abs(before.height-now.height)<1,
      "The canvas must not move or rescale while the teacher holds the boat");
  } finally {await page.mouse.up();}
}

module.exports = {check, frames, visible};
if (require.main === module) (async () => {
  const root = new URL(process.argv[2] || pathToFileURL(resolve(__dirname,"..")+"/"));
  const engine = process.argv[3] || "chromium";
  const browser = await require("playwright")[engine].launch(engine==="chromium"?
    {args:["--renderer-process-limit=1","--disable-webgl","--disable-background-networking"]}:{executablePath:process.env.WK});
  try {
    for (const [width,height,ja,zh] of frames) for (const lang of ["ja/",""]) for (const scale of [100,150]) {
      const ctx=await browser.newContext({viewport:{width,height},isMobile:true,hasTouch:true,
        serviceWorkers:"block",reducedMotion:"reduce",offline:root.protocol==="file:"});
      try {
        const page=await ctx.newPage(), errors=[];
        page.on("pageerror",e=>errors.push(e.message));
        page.setDefaultTimeout(10000);
        await page.addInitScript(({scale,dark})=>{
          localStorage.setItem("pl-view3d","2d");
          localStorage.setItem("pl-theme",JSON.stringify(dark?"dark":"light"));
          addEventListener("DOMContentLoaded",()=>document.documentElement.style.setProperty("-webkit-text-size-adjust",scale+"%","important"));
        },{scale,dark:!!lang});
        const location=new URL(lang,root);
        const metrics=await check(page,location,lang?ja:zh,scale===150);
        if (lang && scale===150 && width!==390) await dragBoat(page,location);
        assert.deepEqual(errors,[]);
        console.log("OK",engine,width,height,lang||"zh",scale+"%",metrics.height,"px");
      } finally { await ctx.close(); }
    }
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1});
