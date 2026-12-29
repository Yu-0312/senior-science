#!/usr/bin/env node
/* Check the unzipped site without a localhost server. */
"use strict";
const path=require("node:path"),{pathToFileURL}=require("node:url"),assert=require("node:assert/strict");
const folder=process.argv[2];
assert(folder,"node tools/offline-entry-check.js <folder>");
(async()=>{
  const b=await require("playwright").chromium.launch({args:["--enable-unsafe-swiftshader"]});
  try{
    const context=await b.newContext({offline:true,serviceWorkers:"block",hasTouch:true,
      viewport:{width:390,height:844},reducedMotion:"reduce"});
    const issues=[],requests=[];
    context.on("request",r=>{if(!/^(file|data|blob):/.test(r.url()))requests.push(r.url());});
    for(const prefix of ["","ja/"])for(const name of ["index.html","missions.html","duo/index.html","licensing.html",...(prefix?[]:["lessons.html"]),"experiments.html","lab.html"]){
      const page=await context.newPage(),url=pathToFileURL(path.resolve(folder,prefix+name));
      page.on("pageerror",e=>issues.push([prefix+name,e.message.slice(0,135)]));
      page.on("requestfailed",r=>issues.push([prefix+name,r.url().slice(-100),r.failure()?.errorText]));
      await page.goto(url.href,{waitUntil:"networkidle",timeout:60000});
      const [lang,length,overflow]=await page.evaluate(()=>[document.documentElement.lang,document.body.innerText.trim().length,
        document.documentElement.scrollWidth-innerWidth]);
      assert(prefix?lang==="ja":lang.startsWith("zh"));
      if(length<30||overflow>1)issues.push([prefix+name,length,overflow]);
      if(name==="missions.html")assert.equal(await page.locator(".ticket").count(),226);
      console.log(prefix+name,lang,length,overflow);
      await page.close();
    }
    console.log("External requests",requests.length,"errors",issues.length);
    if(requests.length||issues.length)console.error(requests.slice(0,5),issues.slice(0,8));
    assert(!issues.length&&!requests.length);
  }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
