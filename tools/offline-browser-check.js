/* Install from a clean profile, use the real download control, then open fresh
 * pages while disconnected. Use an HTTPS origin or a local HTTP server.
 * node tools/offline-browser-check.js http://127.0.0.1:8080/
 */
"use strict";
const assert = require("node:assert/strict");
const { chromium } = require("playwright");
const unknown = "p/worksheet-offline-check-unknown.html";

(async()=>{
  const base=new URL(process.argv[2]||"http://127.0.0.1:8080/");
  const browser=await chromium.launch({args:["--enable-unsafe-swiftshader"]});
  try {
    const ctx=await browser.newContext({reducedMotion:"reduce",viewport:{width:1280,height:780}});
    const errors=[];
    let offline=false;
    ctx.on("requestfailed",r=>{
      // Network-first HTML deliberately fails inside the worker. What matters
      // is whether the worker supplies the real page to the client.
      if(offline && !r.serviceWorker() && r.url().startsWith(base.origin+"/") && !/ABORTED/.test(r.failure().errorText))
        errors.push(["offline resource",r.url(),r.failure().errorText]);
    });
    ctx.on("response",r=>{
      if(r.status()===503 && new URL(r.url()).pathname.endsWith("/"+unknown))return;
      if(offline && !r.request().serviceWorker() && r.url().startsWith(base.origin+"/") && r.status()>=400)
        errors.push(["offline response",r.url(),r.status()]);
    });
    ctx.on("page",page=>page.on("pageerror",error=>errors.push([page.url(),error.message])));
    await ctx.addInitScript(()=>{
      if(location.protocol.startsWith("http"))localStorage.setItem("pl-view3d","3d");
    });
    for(const lang of ["","ja/"]){
      const page=await ctx.newPage();
      await page.goto(new URL(lang,base).href);
      const stats=await page.evaluate(async()=>{
        return new Promise((resolve,reject)=>{
          let last=0;
          const timeout=setTimeout(()=>reject(Error("Download stalled "+document.querySelector("#offline-status")?.textContent)),130000);
          navigator.serviceWorker.addEventListener("message",e=>{
            if(e.source.scriptURL!==new URL("sw.js",location).href)return;
            if(e.data.type==="cache-progress"){
              if(e.data.done<=last||e.data.done>e.data.total)reject(Error("Invalid download progress"));
              last=e.data.done;
              return;
            }
            if(!["cache-complete","cache-error"].includes(e.data.type))return;
            clearTimeout(timeout);
            resolve({...e.data,last});
          });
          document.querySelector("#btn-cache-all").click();
        });
      });
      console.log(lang||"zh/",stats);
      assert.equal(stats.failed,0);
      assert.equal(stats.done,stats.total);
      assert(stats.total>300);
      assert(stats.last>0);
      assert(await page.locator("#btn-cache-all").isDisabled());
      assert(await page.locator("#offline-progress").isHidden());
      const missing=await page.evaluate(async build=>{
        const cache=await caches.open("physics-lab-"+(document.documentElement.lang==="ja"?"ja-":"")+build);
        const saved=new Set((await cache.keys()).map(req=>req.url));
        return ["js/sheet.js",...Array.from({length:15},(_,i)=>"p/reading-"+i+".json")]
          .filter(path=>!saved.has(new URL(path+"?v="+build,location).href));
      },stats.build);
      assert.deepEqual(missing,[],"Missing versioned reading assets");
      await page.close();
    }
    await ctx.setOffline(true);
    offline=true;
    for(const lang of ["","ja/"]){
      const root=new URL(lang,base),p=await ctx.newPage();
      p.setDefaultTimeout(13000);
      async function visit(path,ready) {
        // Each deep link must work from a fresh document, including hash routes.
        await p.goto("about:blank");
        const res=await p.goto(new URL(path,root).href,{waitUntil:"domcontentloaded"});
        assert(res.ok() && res.fromServiceWorker(),path+" was not served offline");
        if(ready)await p.locator(ready).first().waitFor();
        console.log("✓",lang+path);
      }
      // No prior visit to either page. Open the real iframe, measure two
      // different lengths, verify the graph and the saved worksheet on reload.
      await visit("p/pendulum.html?from=offline",".experiment-intro h1");
      const expectedLang=lang?"ja":"zh-Hant";
      assert.equal(await p.locator("html").getAttribute("lang"),expectedLang);
      assert.equal(await p.locator('a[href="worksheet-pendulum.html"]').count(),1);
      await visit("p/worksheet-pendulum.html",'[data-experiment="pendulum"] .sheet-primary[aria-haspopup="dialog"]');
      assert.equal(await p.locator("html").getAttribute("lang"),expectedLang);
      assert.equal(await p.locator(".sheet-drawing .sample").count(),0,"A different language must not supply a draft");
      await p.locator(".sheet-bench .sheet-primary").click();
      const lab=p.locator(".sheet-lab[open]");
      const measured=[];
      const input=i=>p.locator("#data tbody tr").nth(i).locator("td").nth(1).locator("input");
      for(const i of [0,1]){
        await lab.locator(".sheet-stops button").nth(i).click();
        await p.waitForFunction(i=>document.querySelectorAll(".sheet-stops button")[i]?.getAttribute("aria-pressed")==="true" &&
          !document.querySelector(".sheet-lab-actions .sheet-primary").disabled,i);
        const value=await p.evaluate(()=>{
          const lab=document.querySelector(".sheet-lab iframe").contentWindow.DuoLab;
          const {y,yu}=document.querySelector(".sheet-bench").dataset;
          const index=lab.summary.readouts.findIndex(r=>r.label===y&&r.unit===yu);
          return {id:lab.summary.id,raw:lab.displayed(index)};
        });
        assert.equal(value.id,"pendulum");
        await lab.locator(".sheet-lab-actions .sheet-primary").click();
        assert.equal(await input(i).inputValue(),value.raw);
        measured.push(value.raw);
      }
      assert(Number(measured[1])>Number(measured[0]) && Number(measured[0])>0,"Period must increase with length");
      await lab.locator(".sheet-lab-actions .sheet-quiet").click();
      assert.equal(await p.locator(".sheet-drawing .sample").count(),2);
      const again=await p.reload({waitUntil:"domcontentloaded"});
      assert(again.ok()&&again.fromServiceWorker());
      await p.locator(".sheet-drawing .sample").first().waitFor();
      assert.deepEqual(await Promise.all([0,1].map(i=>input(i).inputValue())),measured);
      console.log("✓",expectedLang,"offline measurements",measured);
      const miss=await p.goto(new URL(unknown,root).href,{waitUntil:"domcontentloaded"});
      assert(miss.fromServiceWorker()&&miss.status()===503);
      assert.equal(await p.locator("main a").getAttribute("href"),root.href);
      assert.equal(await p.locator("html").getAttribute("lang"),expectedLang);
      await visit("experiments.html",".experiment-entry");
      const art=await p.evaluate(async()=>{
        const list=Array.from(document.querySelectorAll('img[src*="icons/benches/"]'));
        for(let offset=0;offset<list.length;offset+=16)await Promise.all(list.slice(offset,offset+16).map(async img=>{
          img.loading="eager";
          await img.decode();
          if(img.naturalWidth!==960||img.naturalHeight!==480)throw Error("Lost image "+img.src);
        }));
        return new Set(list.map(i=>i.src)).size;
      });
      assert.equal(art,226);
      // A fresh offline document must not contact a font host, even if
      // navigator.onLine is true after a worker-controlled navigation.
      const fonts=[];
      const watch=r=>{ if (/^https:\/\/fonts\.(?:googleapis|gstatic)\.com\//.test(r.url())) fonts.push(r.url()); };
      p.on("request",watch);
      await visit("index.html#photoelectric","#exp-title");
      await p.waitForFunction(()=>document.readyState==="complete" && document.querySelector("#sim-root .sim-canvas"));
      await visit("index.html#freefall","#exp-title");
      await p.waitForFunction(()=>document.readyState==="complete" && document.querySelector("#sim-root .sim-causality"));
      assert.deepEqual(fonts,[],"Optional fonts should be skipped offline");
      p.off("request",watch);
      await visit("index.html#double-slit?step=try",".lab3d-canvas");
      await visit("index.html#coil-torque?teach=2&model=3d",'.board-volume[data-ready="true"]');
      await p.locator(".moment-jump").last().click();
      await visit("missions.html#list",".light-photo.ready");
      await p.locator("[data-action=half-bias]").click();
      assert.match(await p.locator(".light-report .sr").textContent(),/C 40 nA/);
      assert.equal(await p.locator(".half-art").evaluate(img=>img.naturalWidth),640);
      await visit("missions.html?view=3d#photoelectric/studio",'.volume[data-ready="true"]');
      await visit("missions.html?view=3d#geiger-statistics/transfer/2",'.volume[data-ready="true"]');
      await visit("missions.html?view=3d#projectile/demo/1",'.volume[data-ready="true"]');
      await visit("duo/#pendulum",'img[src*="pendulum.webp"]');
      await visit("duo/embed.html?id=air-column-resonance&maxh=680",".board-bar");
      await p.locator('.board-bar [data-action="model"]').click();
      await p.locator('.board-volume[data-ready="true"]').waitFor();
      await visit("lab.html");
      await p.waitForFunction(()=>window.PhysicsLabLabApp);
      await p.evaluate(()=>PhysicsLabLabApp.loadPreset(0));
      await p.locator('[data-action="volume"]').click();
      await p.locator('.volume[data-ready="true"]').waitFor();
      if(!lang)await visit("lessons.html",'img[src*="icons/benches/"]');
      await p.close();
    }
    assert.deepEqual(errors,[]);
    console.log("✓ Both languages, 452 decoded instrument pictures and disconnected simulations");
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
