#!/usr/bin/env node
// node tools/offline-navigation-check.js <extracted directory> [chromium|webkit|firefox] [--all]
// File origins use sibling pages, without relying on directory indexes,
// service workers or a cross-window result message.
"use strict";
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const {pathToFileURL,fileURLToPath}=require("node:url");
const [folder,engine="chromium"]=process.argv.slice(2);
assert(folder,"Point at an extracted classroom archive");
const root=path.resolve(folder);
const site=f=>pathToFileURL(path.join(root,f));
const documentLink=url=>{
  const file=fileURLToPath(url);
  assert(file.startsWith(root+path.sep)&&fs.statSync(file,{throwIfNoEntry:false})?.isFile(),url.href);
};
const pages=fs.readdirSync(root,{recursive:true}).filter(p=>p.endsWith(".html"));
let routes=0;
for(const file of pages){
  const html=fs.readFileSync(path.join(root,file),"utf8");
  for(const match of html.matchAll(/<a\b[^>]*?\s+href\s*=\s*["']([^"']*)["']/gi)){
    const url=new URL(match[1],site(file));
    if(url.protocol!=="file:")continue;
    documentLink(url);routes++;
  }
}
console.log(pages.length,"pages,",routes,"local links");
(async()=>{
  const b=await require("playwright")[engine].launch();
  try{
    const c=await b.newContext({offline:true,serviceWorkers:"block",hasTouch:true,
      viewport:{width:390,height:844},reducedMotion:"reduce"});
    c.setDefaultTimeout(16000);
    const issues=[];
    c.on("request",r=>{if(!/^(file|data|blob|about):/.test(r.url()))issues.push(r.url());});
    c.on("page",p=>p.on("pageerror",e=>issues.push(e.message)));
    const p=await c.newPage();
    async function local(selector,tail){
      const a=p.locator(selector).first();
      await a.waitFor();
      const href=await a.evaluate(n=>n.href);
      documentLink(new URL(href));
      assert.equal(href,site(tail.split("#")[0]).href+(tail.includes("#")?"#"+tail.split("#")[1]:""));
      return a;
    }
    async function beside(a,target){
      const [child]=await Promise.all([c.waitForEvent("page"),a.click()]);
      await child.locator(target).first().waitFor();
      documentLink(new URL(child.url()));
      await child.close();
    }
    for(const lang of ["","ja/"]){
      const index=lang+"index.html";
      await p.goto(site(index).href);
      await (await local(".lang-link",lang?"index.html":"ja/index.html")).click();
      await p.locator("#enter-duo").waitFor();
      assert.equal(await p.evaluate(()=>document.documentElement.lang==="ja"),!lang);
      await (await local(".lang-link",index)).click();
      await (await local("#enter-duo",lang+"duo/index.html")).click();
      await (await local(".top-back",index)).click();
      await p.locator("#enter-duo").waitFor();
      await p.goto(site(index).href+"#pendulum?step=try");
      await p.locator(".path-end").first().click();
      await beside(p.locator(".path-mission").first(),".maker .volume[data-ready=true]");
      await p.goto(site(lang+"duo/index.html").href+"#pendulum");
      await p.locator(".choice").first().click();
      await p.locator("#btn-check").click();
      await p.waitForFunction(()=>DuoDebug.phase==="result");
      await p.locator("#btn-check").click();
      await beside(p.locator(".duo-mission").first(),".maker .volume[data-ready=true]");
      if(process.argv.includes("--all")){
        // Keep one map open. Each new hash must replace the previous
        // document, including when two experiments use the same module.
        const map=site(lang+"duo/index.html");
        await p.goto(map.href);
        const ids=await p.evaluate(()=>PhysicsLabCurriculum.modules.flatMap(m=>m.experiments.map(e=>e.id)));
        assert.equal(new Set(ids).size,226);
        let checked=0;
        for(const id of [...ids,ids[0]]){
          await p.evaluate(id=>{location.hash=id},id);
          const current=await p.waitForFunction(id=>{
            const frame=document.getElementById("lab-frame"),doc=frame.contentDocument;
            const lab=frame.contentWindow.DuoLab;
            if(lab?.summary.id!==id||doc.querySelector("#sim-root")?.dataset.simId!==id||
              !DuoDebug.current||!document.querySelector("#lesson-title")||DuoDebug.phase!=="answer")return null;
            return {id:lab.summary.id,controls:lab.summary.sliders.length,readings:lab.summary.readouts.length};
          },id).catch(async e=>{
            console.error("Stalled at",lang,id,await p.evaluate(()=>{
              const frame=document.getElementById("lab-frame");
              return [location.hash,frame.contentWindow.DuoLab?.summary.id,
                frame.contentDocument?.querySelector("#sim-root")?.dataset.simId,
                DuoDebug.phase,DuoDebug.current?.kind,document.querySelector("#lesson-body")?.textContent.slice(0,160)];
            }),issues.slice(0,3));throw e;
          });
          const seen=await current.jsonValue();await current.dispose();
          assert.equal(seen.id,id);
          if(++checked%50===0)console.log(lang||"zh/",checked,id);
        }
        console.log(engine,lang||"zh/","226 challenge simulations and first lesson reopened");
      }
      await p.goto(site(index).href+"#pendulum?teach=1");
      await beside(p.locator(".lesson-model").first(),"[data-node]");
      console.log(engine,lang||"zh/","language, map, self-study, challenge, teacher");
    }
    await p.goto(site("lessons.html").href);
    await beside(await local('a[href*="#freefall?teach=2"]',"index.html#freefall?teach=2"),".lesson-model");
    assert.deepEqual(issues,[]);
    console.log("PASS file navigation, teacher chapter and 3D instruments");
  }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
