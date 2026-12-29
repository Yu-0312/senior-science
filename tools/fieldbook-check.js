#!/usr/bin/env node
// node tools/fieldbook-check.js /path/to/備課簿.html [chromium|webkit|firefox]
// Open a single local file with networking disabled. Build a two-lesson
// sequence, reopen the downloaded page, project it and inspect its handout.
"use strict";
const fs=require("node:fs/promises"),os=require("node:os"),path=require("node:path");
const assert=require("node:assert/strict");
const {pathToFileURL}=require("node:url");
const [filename,engine="chromium"]=process.argv.slice(2);
if(!filename)throw Error("Pass an HTML file created by tools/build-fieldbook.js");
const url=file=>pathToFileURL(path.resolve(file)).href;

async function run(browser,tmp){
  const context=await browser.newContext({viewport:{width:1280,height:720},offline:true,reducedMotion:"reduce"});
  const errors=[];
  context.on("request",r=>{if(/^https?:/.test(r.url()))errors.push(r.url());});
  await context.addInitScript(()=>{window.print=()=>{};});
  const p=await context.newPage();
  p.setDefaultTimeout(15000);
  p.on("pageerror",e=>errors.push(e.message));
  const tap=id=>p.locator("#"+id).first().click();
  const href=id=>p.locator("#"+id).getAttribute("href");
  const suffix=async(id,ending)=>assert.ok((await href(id)).endsWith(ending),ending);
  await p.goto(url(filename));
  assert.equal(await p.locator("#menu button").count(),226);
  await p.locator("#q").fill("wheatstone");
  await p.locator("#q").press("Enter");
  await tap("variants button:nth-child(3)");
  await tap("add");
  await tap("clear");
  await tap('menu button[data-id="projectile"]');
  await tap("variants button:nth-child(2)");
  await tap("add");
  await tap("choose");
  await tap("order li:nth-child(2) .stepper button:first-child");
  const [download]=await Promise.all([p.waitForEvent("download"),tap("save-lesson")]);
  const copy=path.join(tmp,"saved.html");
  await download.saveAs(copy);
  await p.goto(url(copy));
  assert.equal(await p.locator("#choose").innerText(),"清單 2");
  assert.equal(await p.locator("#q").inputValue(),"");
  await suffix("student","#projectile/transfer/2");
  await tap("present");
  await p.keyboard.press("2");
  await p.keyboard.press("v");
  await p.locator('#solid[data-id="field-projectile"][data-node="1"] canvas').waitFor();
  await suffix("teacher","?view=3d#projectile/teach-field/2/near");
  await tap("reveal");
  assert(await p.locator("#prompts").isVisible());
  await p.keyboard.press("4");
  assert(await p.locator("#prompts").isHidden());
  await tap("next");
  await suffix("teacher","?view=3d#wheatstone/teach-field/3/start");
  await tap("qr-toggle");
  await p.locator("#qr svg").waitFor();
  await suffix("student","#wheatstone/transfer/3");
  await p.keyboard.press("Escape");
  await p.keyboard.press("Escape");
  await tap("print");
  await tap("chosen");
  await p.emulateMedia({media:"print"});
  assert(await p.locator("main").isHidden());
  assert.equal(await p.locator(".paper").count(),1);
  assert.deepEqual(await p.locator(".sheet").evaluateAll(items=>items.map(s=>[
    s.dataset.id,s.dataset.scenario,s.querySelector("a").hash,s.querySelectorAll("svg").length
  ])),[["projectile","2","#projectile/transfer/2",2],["wheatstone","3","#wheatstone/transfer/3",2]]);
  await p.evaluate(()=>window.dispatchEvent(new Event("afterprint")));
  // Measure the actual printed cards, including every non-default scenario.
  const {sizes,clipped}=await p.evaluate(()=>{
    const $=id=>document.getElementById(id),checks=[],clipped=[];
    for(const [v,b] of Array.from($("variants").children).entries()){
      b.click();$("print").click();$("filtered").click();
      checks.push($("pages").children.length,$("pages").querySelectorAll('.sheet[data-scenario="'+(v+1)+'"]').length);
      for(const sheet of $("pages").querySelectorAll(".sheet")){
        const rect=q=>sheet.querySelector(q).getBoundingClientRect();
        const room=rect(".write").top-rect(".sheet-grid").bottom;
        const lines=Array.from(sheet.querySelectorAll(".write div"),n=>n.getBoundingClientRect());
        const foot=sheet.getBoundingClientRect().bottom-lines.at(-1).bottom;
        if(room<5||foot<15||lines.some(r=>r.height<29)||sheet.scrollWidth>sheet.clientWidth+1)
          clipped.push([sheet.dataset.id,v+1,room,foot]);
      }
      dispatchEvent(new Event("afterprint"));
    }
    return {sizes:checks,clipped};
  });
  await p.emulateMedia({media:"screen"});
  assert.deepEqual(clipped,[]);
  assert.deepEqual(sizes,[113,226,113,226,113,226]);
  await p.setViewportSize({width:320,height:700});
  await tap("drawer");
  await p.locator("#q").fill("ohms");
  await p.locator("#q").press("Enter");
  assert(await p.locator("#model").isVisible());
  await tap("model");
  await p.locator('#solid[data-id="field-ohms"] canvas').waitFor();
  await tap("flat");
  assert(await p.locator("#scene").isVisible());
  await tap("qr-toggle");
  await tap("close-qr");
  assert.equal(await p.evaluate(()=>document.body.scrollWidth),320);
  assert.deepEqual(errors,[]);
  console.log("PASS",engine,"lesson export, projection, 678 print layouts, 320px reader, no network");
}

(async()=>{
  const browser=await require("playwright")[engine].launch();
  const tmp=await fs.mkdtemp(path.join(os.tmpdir(),"fieldbook-"));
  try{await run(browser,tmp);}
  finally{await browser.close();await fs.rm(tmp,{force:true,recursive:true});}
})().catch(e=>{console.error(e);process.exitCode=1;});
