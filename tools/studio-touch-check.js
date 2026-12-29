// node tools/studio-touch-check.js https://senior-science.vercel.app/ [--tiny]
// Chromium touch input passes through hit testing, scrolling and pointer capture.
// All storage and interactions belong to a fresh, temporary mobile profile.
"use strict";
const {chromium}=require("playwright");
const assert=require("node:assert/strict");
const url=new URL("missions.html",process.argv[2]||"http://127.0.0.1:49318/").href;

async function run(browser){
  const ctx=await browser.newContext({
    viewport:process.argv.includes("--tiny")?{width:320,height:680}:{width:375,height:820},
    isMobile:true,hasTouch:true,deviceScaleFactor:3,
    reducedMotion:"reduce",serviceWorkers:"block"
  });
  if(url.startsWith("file:"))await ctx.setOffline(true);
  const page=await ctx.newPage(),errors=[];
  page.setDefaultTimeout(10000);
  page.on("pageerror",e=>errors.push(e.message));
  const cd=await ctx.newCDPSession(page);
  const touch=(type,pt)=>cd.send("Input.dispatchTouchEvent",{
    type,touchPoints:pt?[{...pt,radiusX:7,radiusY:7,id:1}]:[]
  });
  await page.goto(url,{waitUntil:"domcontentloaded",timeout:45000});
  const cases=await page.evaluate(()=>Array.from(ProbeLab.studio.labs.values(),m=>[m.id,m.example]));
  assert.equal(cases.length,226);
  let steps=0;
  for(const [id,example] of cases){
    await page.goto(url+"#"+id+"/studio");
    await page.locator(".apparatus").waitFor();
    let n=0;
    for(const action of example){
      const [key,x,y]=action;
      try{
        const d=await page.evaluate(([id,key])=>{
          const board=document.querySelector(".apparatus");
          board.scrollIntoView({block:"center",behavior:"instant"});
          const rect=board.getBoundingClientRect(),S=ProbeLab.studio,m=S.labs.get(id);
          const v=S.frame(m,S.load(m).steps.at(-1).state);
          const {kind,x,y,trace}=v.controls.get(key);
          return {kind,x,y,trace,left:rect.left,top:rect.top,w:rect.width,h:rect.height};
        },[id,key]);
        const at=(x,y)=>({x:d.left+x*d.w/480,y:d.top+y*d.h/240});
        if(d.kind==="btn")await page.locator('.tool[data-tool="'+key+'"]').tap();
        else{
          await touch("touchStart",at(d.x,d.y));
          if(d.kind==="drag"){
            // Gesture slop can hide the first move unless it covers a few pixels.
            if(!d.trace)await touch("touchMove",at((x+d.x)/2,(y+d.y)/2));
            for(let i=1;i<action.length;i+=2)await touch("touchMove",at(action[i],action[i+1]));
          }
          await touch("touchEnd");
        }
        const actual=await page.evaluate(id=>{
          const S=ProbeLab.studio,s=S.load(S.labs.get(id));
          return {count:s.steps.length-1,key:s.steps.at(-1).action?.[0],won:!!s.proof};
        },id);
        assert.deepEqual(actual,{count:++n,key,won:n===example.length});
        steps++;
      }catch(e){
        throw new Error("Touch input failed in "+id+" at "+key,{cause:e});
      }
    }
  }
  assert.deepEqual(errors,[]);
  console.log("PASS chromium touch",url,page.viewportSize().width,cases.length,"studios",steps,"actions");
  await ctx.close();
}

(async()=>{
  const browser=await chromium.launch({timeout:90000});
  try{await run(browser);}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
