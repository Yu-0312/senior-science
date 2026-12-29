/* node tools/field-input-check.js URL chromium [--all] [--touch] [--tiny]
   Follow recorded gestures, including the beginning and release of a drag.
   No answer, verdict or saved position is written by the test. */
"use strict";
const fs=require("node:fs"),assert=require("node:assert/strict");
const url=new URL("missions.html",process.argv[2]||"http://127.0.0.1:49455/");
const engine=process.argv[3]||"chromium",flag=k=>process.argv.includes("--"+k);
const tiny=flag("tiny"),touch=flag("touch"),width=tiny?320:flag("phone")||touch?390:1280;
const height=tiny?698:width===390?844:720;
const paths=JSON.parse(fs.readFileSync(process.env.FIELD_PATHS||__dirname+"/field-paths.json","utf8"));
const only=process.argv.find(a=>a.startsWith("--id="))?.slice(5).split(",");
const sample=["freefall","projectile","terminal-velocity","power-lab","spring","refraction-slab","circuit-sandbox","photoelectric"];
const ids=only||(flag("all")?Object.keys(paths):sample);

async function run(browser){
  const context=await browser.newContext({viewport:{width,height},hasTouch:touch,isMobile:touch,
    reducedMotion:"reduce",serviceWorkers:"block",deviceScaleFactor:touch?2:1});
  if(url.protocol==="file:")await context.setOffline(true);
  const page=await context.newPage(),issues=[];
  page.on("pageerror",e=>issues.push(["script",page.url(),e.message]));
  page.setDefaultTimeout(12000);
  const cd=touch?await context.newCDPSession(page):null;
  const touchAt=(type,x,y)=>cd.send("Input.dispatchTouchEvent",{type,touchPoints:x==null?[]:[{x,y}]});
  // Chromium may adjust the hit target on touch screens even when
  // elementFromPoint reports an SVG. Observe the events at all four edges.
  async function checkRim(svg){
    await svg.evaluate(e=>e.scrollIntoView({block:"center"}));
    const r=await svg.boundingBox();
    const points=await page.locator(".field-bar button:visible").evaluateAll(buttons=>buttons.map(b=>{
      const bcr=b.getBoundingClientRect();
      return bcr.x+bcr.width/2;
    }));
    const taps=points.flatMap(x=>[[x,r.y+2],[x,r.y+r.height-2]]);
    taps.push([r.x+2,r.y+r.height/2],[r.x+r.width-2,r.y+r.height/2]);
    await page.evaluate(()=>{
      const events=[],abort=new AbortController();
      for(const type of ["pointerdown","click"])document.addEventListener(type,e=>{
        if(type==="pointerdown")events.push(e.target.closest(".field-chart")?"chart":e.target.dataset.action||e.target.tagName);
        e.stopImmediatePropagation();
        if(e.cancelable)e.preventDefault();
      },{capture:true,signal:abort.signal});
      window.finishRim=()=>{abort.abort();delete window.finishRim;return events;};
    });
    let events;
    try{
      for(const tap of taps){await touchAt("touchStart",...tap);await touchAt("touchEnd");}
    }finally{events=await page.evaluate(()=>window.finishRim());}
    assert.deepEqual(events,taps.map(()=>"chart"),"a touch inside the chart hit a different control");
  }
  let cases=0,actions=0,down=0;
  async function draw(route,board){
    const [x,y,...rest]=route;
    // Some engines expose integral mouse positions. Aim for the nearest display
    // pixel rather than truncating every x and y towards the upper left.
    const at=(x,y)=>{
      const point=[board.x+x*board.width/480,board.y+y*board.height/200];
      return touch?point:point.map(Math.round);
    };
    if(cd)await touchAt("touchStart",...at(x,y));
    else {await page.mouse.move(...at(x,y));await page.mouse.down();}
    if(rest.length){
      for(let i=1;i<=4;i++){
        const point=at(x+(rest[0]-x)*i/4,y+(rest[1]-y)*i/4);
        if(cd)await touchAt("touchMove",...point);else await page.mouse.move(...point);
      }
      down++;
    }
    if(cd)await touchAt("touchEnd");else await page.mouse.up();
    actions++;
  }
  const target=page.locator(".field-bench .field-chart svg");
  for(const id of ids){
    for(const [v,moves] of paths[id].entries()){
      const hash="#"+id+"/transfer/"+(v+1);
      try{
        await page.goto(url.href+hash,{waitUntil:"domcontentloaded",timeout:45000});
        await page.locator('.field-room[data-field="'+id+'"][data-scenario="'+(v+1)+'"]').waitFor();
        const failed=await page.evaluate(()=>{
          const box=document.querySelector(".field-room");
          const els=[document.documentElement,box,...box.querySelectorAll(".field-task,.field-board,.field-bar,.field-bench,.field-choices,button,.field-cases,.modes,.field-labbook")];
          return els.filter(e=>e.clientWidth&&e.scrollWidth-e.clientWidth>2).map(e=>e.className||e.nodeName);
        });
        if(failed.length)issues.push([hash,"overflow",failed]);
        assert.equal(await page.locator(".field-result:visible").count(),0);
        if(touch&&id==="projectile"&&v===0)await checkRim(target);
        await target.scrollIntoViewIfNeeded();
        const rect=await target.boundingBox();
        for(const move of moves)await draw(move,rect);
        const check=await page.evaluate(([id,v])=>{
          const K=ProbeLab,F=K.fieldwork,s=F.labs.get(id).scenarios[v];
          const pick=[...document.querySelectorAll(".field-dial select")].map(n=>n.selectedIndex);
          return {pick,ok:K.testPlan(s,pick).ok,tested:!!document.querySelector(".field-result.tested")};
        },[id,v]);
        assert.equal(check.tested,false,"The draft was measured without testing");
        assert(check.ok,JSON.stringify({moves,check,rect}));
        const test=page.locator(".field-test");
        if(touch)await test.tap();else await test.click();
        const proof=await page.evaluate(([id,v])=>{
          const F=ProbeLab.fieldwork;
          const state=F.read(F.labs.get(id).scenarios[v],JSON.parse(localStorage.getItem(F.key(id,v))));
          return [!!document.querySelector(".field-result.success:not([hidden])"),
            !!document.querySelector(".field-cases [aria-current].done"),state.rows.length,state.proof];
        },[id,v]);
        assert.deepEqual(proof,[true,true,1,check.pick]);
        cases++;
      }catch(e){
        issues.push([hash,e.message.slice(0,250)]);console.log("FAIL",hash,e.message.slice(0,280));
        if(issues.length>30)throw e;
      }
    }
    if(cases%75===0)console.log(cases,"of",3*ids.length);
  }
  console.log(JSON.stringify({site:url.href,engine,width,touch,cases,actions,drags:down,errors:issues.length}));
  assert.deepEqual(issues,[]);
  if(flag("all")&&!process.env.FIELD_PATHS&&!only)assert.equal(cases,678);
  await context.close();
}
(async()=>{
  if(touch&&engine!=="chromium")throw Error("Use Chromium for CDP touch input.");
  const browser=await require("playwright")[engine].launch();
  try{await run(browser);}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
