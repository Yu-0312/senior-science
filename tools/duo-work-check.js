#!/usr/bin/env node
// node tools/duo-work-check.js http://127.0.0.1:8080/ chromium [--all]
// Read actual example transcripts from the current lab and check the Duo map
// in disposable storage. No answer key, score or metadata is trusted up front.
"use strict";
const assert = require("node:assert/strict");
const engine = process.argv[3] || "chromium", all = process.argv.includes("--all");
const site = new URL(process.argv[2] || "http://127.0.0.1:8080/");
const duo = new URL("duo/", site).href;
const dir = process.env.DUO_SHOTS;
async function check(browser) {
  const context = await browser.newContext({serviceWorkers: "block", reducedMotion: "reduce", viewport:{width:375,height:812}});
  const errors = [], workers = [];
  const page = await context.newPage();
  page.on("pageerror", e => errors.push(e.message));
  page.on("worker", w => workers.push(w.url()));
  page.setDefaultTimeout(12000);
  const navigate = async () => page.goto(duo, {waitUntil:"load",timeout:60000});
  await navigate();
  await page.locator(".level-apparatus").first().waitFor();
  assert.equal(workers.length, 0, "never load the worker on a fresh map");
  const lab = await context.newPage();
  await lab.goto(new URL("missions.html#freefall/studio",site).href, {timeout:60000});
  await lab.waitForFunction(() => window.ProbeLab?.studio?.labs.size === 226);
  const [modern, previous, incompatible, partial, bad] = await lab.evaluate(() => {
    const S = ProbeLab.studio, labs = [...S.labs.values()];
    const [a,b,c,d] = labs.filter(x => !x.compatible), earlier = labs.find(x => x.compatible);
    const set = (v, l, actions, proof) => localStorage.setItem("probe-studio-v"+v+"-"+l.id, JSON.stringify({actions,proof}));
    set(3,a,[],a.example);
    set(2,earlier,[],earlier.example);
    set(2,b,[],b.example);
    set(3,c,c.example.slice(0,c.example.findIndex(x=>x[0]==="@next")+1),null);
    set(3,d,[],[["unknown"]]);
    return [a.id, earlier.id, b.id, c.id, d.id];
  });
  const tile = id => page.locator("#units .level-apparatus[data-instrument='"+id+"']");
  const choose = mode => page.locator("#level-filter").selectOption({value:mode});
  const active = async () => {
    await page.locator("#bench-progress").waitFor();
    await page.waitForFunction(() => document.querySelectorAll("#units .level-apparatus.cleared").length === 2);
    assert.equal(await page.locator("#units .level-apparatus.building").count(), 1);
    for(const id of [modern,previous]) assert(await tile(id).evaluate(n=>n.classList.contains("cleared")));
    assert(await tile(partial).evaluate(n=>n.classList.contains("building")));
    for(const id of [bad,incompatible]) assert(await tile(id).evaluate(n=>!n.matches(".cleared,.building")));
    assert.equal(await page.evaluate(()=>DuoDebug.state.xp),0);
  };
  await active();
  await page.reload(); await active();
  if(dir) await page.screenshot({path:dir + "/duo-log.png"});
  await page.locator("#bench-progress [data-show=building]").click();
  assert.equal(await page.locator("#matched .level-apparatus").count(),1);
  assert.equal(await page.locator("#matched .level-apparatus").getAttribute("data-instrument"),partial);
  await page.locator("#bench-progress [data-show=built]").click();
  assert.equal(await page.locator("#matched .level-apparatus.cleared").count(),2);
  await choose("");
  await lab.evaluate(id=>localStorage.removeItem("probe-studio-v3-"+id), modern);
  await page.waitForFunction(()=>document.querySelectorAll("#units .cleared").length===1);
  if (all) {
    await lab.evaluate(() => {
      for(const s of ProbeLab.studio.labs.values())
        localStorage.setItem("probe-studio-v3-"+s.id,JSON.stringify({actions:s.example,proof:s.example}));
    });
    await page.waitForFunction(()=>document.querySelectorAll("#units .level-apparatus.cleared").length===226, null,{timeout:32000});
    await choose("built");
    assert.equal(await page.locator("#matched .level-apparatus.cleared").count(),226);
  }
  assert.equal(await page.evaluate(()=>Object.keys(DuoDebug.state.done).length),0);
  await lab.evaluate(()=>localStorage.clear());
  await page.locator("#bench-progress").waitFor({state:"hidden"});
  assert.equal(await page.locator(".level-apparatus.cleared,.level-apparatus.building").count(),0);
  assert.deepEqual(errors,[]);
  console.log("PASS",engine,duo,all ? "226" : "sample",workers.length,"workers");
  await context.close();
}
(async () => {
  const browser = await require("playwright")[engine].launch();
  try { await check(browser); } finally { await browser.close(); }
})().catch(e => {console.error(e); process.exitCode = 1;});
