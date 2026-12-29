/* Test actual lesson pages, independently of the separate missions. Run from
   the repository root with Playwright installed. Examples:
     node tools/lesson-board-check.js http://127.0.0.1:8080/ chromium --teacher
     node tools/lesson-board-check.js http://127.0.0.1:8080/ja/ chromium --cpu --phone
   The dedicated 16 scenes have their own browser test, scene3d-check.js. */
"use strict";
const assert=require("node:assert/strict"),args=process.argv.slice(2);
const name=args[1]||"chromium",url=new URL(args[0]||"http://127.0.0.1:49455/");
const option=s=>args.includes("--"+s);
const teacher=option("teacher"),duo=option("duo"),cpu=option("cpu"),phone=option("phone");
const only=args.find(s=>s.startsWith("--only="))?.slice(7).split(",");
async function run(browser){
  const ctx=await browser.newContext({viewport:phone?{width:360,height:802}:{width:1280,height:720},
    hasTouch:phone,serviceWorkers:"block",deviceScaleFactor:1,reducedMotion:"reduce"});
  if(url.protocol==="file:")await ctx.setOffline(true);
  await ctx.addInitScript(disable=>{
    try{localStorage.setItem("pl-view3d","2d");}catch{}
    window.PhysicsLabNoAutoplay=true;
    if(disable){
      const get=HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext=function(type,...args){
        return type.startsWith("webgl")?null:get.call(this,type,...args);
      };
    }
  },cpu);
  const errors=[],issues=[],engines={};
  let index=0,checks=0,count=0,nodes=0,labels=0,id="";
  const fresh=async()=>{
    const p=await ctx.newPage();p.setDefaultTimeout(15000);
    p.on("pageerror",e=>errors.push([id,e.message]));
    p.on("console",m=>{if(m.type()==="error"||m.text().startsWith("3D "))errors.push([id,m.text().slice(0,140)]);});
    p.on("response",r=>{if(r.status()>=400&&r.url().startsWith(url.origin))errors.push([id,r.status(),r.url()]);});
    return p;
  };
  const dest=id=>new URL(duo?"duo/embed.html?id="+id:"index.html#"+id+"?"+(teacher?"teach=1":"step=try")+"&model=3d",url).href;
  let page=await fresh();
  await page.goto(new URL("index.html",url).href,{waitUntil:"domcontentloaded",timeout:45000});
  const ids=await page.evaluate(()=>Object.keys(window.PhysicsLabBoards));
  if(!option("partial"))assert.equal(ids.length,210);
  const settle=()=>page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
  async function check(){
    await settle();
    const result=await page.evaluate(({teacher,duo})=>{
      const q=s=>document.querySelector(s),problems=[],overflow=n=>n.scrollHeight-n.clientHeight;
      const frame=q(".board-volume .viewport"),r=frame.getBoundingClientRect(),c=frame.querySelector("canvas");
      if(r.width<145||r.height<77)problems.push(["collapsed",r.width,r.height]);
      if(!c||!c.getAttribute("aria-label"))problems.push("unnamed or missing");
      const b=document.createElement("canvas");b.width=120;b.height=90;
      const draw=b.getContext("2d",{willReadFrequently:true});
      draw.drawImage(c,0,0,120,90);
      const pixels=draw.getImageData(0,0,120,90).data;
      let painted=0,stamp=0;
      for(let i=3;i<pixels.length;i+=4){
        if(pixels[i]>4){painted++;stamp+=(pixels[i-2]+pixels[i])*(i%83+1);}
      }
      if(painted<12)problems.push("blank");
      const tags=Array.from(frame.querySelectorAll(".instrument-mark:not([hidden])"));
      const rects=tags.map(t=>t.getBoundingClientRect());
      if(!rects.length)problems.push("unlabelled");
      for(const [i,a] of rects.entries()){
        if(a.left<r.left-1||a.right>r.right+1||a.top<r.top-1||a.bottom>r.bottom+1)
          problems.push(["outside",tags[i].textContent]);
        for(const b of rects.slice(0,i))
          if(b.right>a.left+1&&a.right>b.left+1&&b.bottom>a.top+1&&a.bottom>b.top+1)
            problems.push(["overlap",tags[i].textContent]);
      }
      if(!q(".board-bar [data-action=model][aria-pressed=true]"))problems.push("mode");
      if(q(".path-grip-hint")?.getBoundingClientRect().width)problems.push("diagram tip");
      if(document.documentElement.scrollWidth-innerWidth>1)problems.push("page width");
      if(teacher){
        const v=q(".sim-visual-panel"),s=q(".stage-side");
        if(!q(".moments-note")?.getBoundingClientRect().height)problems.push("no teaching cue");
        if(!s||overflow(v)>3||overflow(s)>3||r.bottom>innerHeight+1)
          problems.push(["fit",Math.round(r.bottom),overflow(v),s?overflow(s):"no panel"]);
      }
      if(duo&&!window.DuoLab)problems.push("embed");
      return {problems,stamp,engine:c.dataset.engine,parts:tags.length};
    },{teacher,duo});
    if(result.problems.length)issues.push([id,result.problems]);
    if(cpu)assert.equal(result.engine,"cpu");
    checks++;labels+=result.parts;
    return result;
  }
  for(id of ids){
    if(only&&!only.includes(id))continue;
    try{
      if(index++%26===0){await page.close();page=await fresh();}
      await page.goto(dest(id),{waitUntil:"domcontentloaded",timeout:50000});
      const owner='#sim-root[data-sim-id="'+id+'"] ';
      await page.locator(owner+'.board-bar').waitFor({state:"attached"});
      if(duo)await page.locator(owner+'[data-action=model]').click();
      const ready=()=>page.locator(owner+'.board-volume[data-ready="true"]').waitFor();
      await ready();
      if(teacher)await page.locator(owner+".moment-jump").first().waitFor();
      const first=await check();
      engines[first.engine]=(engines[first.engine]||0)+1;
      if(teacher){
        const keys=page.locator(owner+".moment-jump"),n=await keys.count();
        for(let k=1;k<n;k++){
          await keys.nth(k).evaluate(b=>b.click());
          await page.waitForFunction(k=>document.querySelector("#sim-root")?._teacherMoments?.index===k,k);
          await ready();
          await page.waitForTimeout(cpu?170:81);
          await check();
        }
        nodes+=n;
      }
      if(count%15===0||only){
        const sel=page.locator(owner+".board-bar");
        const restore=async()=>page.evaluate(()=>Array.from(document.querySelectorAll("#sim-root input[type=range]"),n=>n.value));
        const orig=await restore();
        const views=sel.locator(".view3d-menu");
        if(await views.isVisible()){
          assert.equal(await views.getAttribute("aria-expanded"),"false");
          assert.equal(await sel.locator('[data-action=camera-side]').isVisible(),false);
          await views.press("Enter");
          await sel.locator('[data-action=camera-side]').waitFor();
        }
        await sel.locator('[data-action=camera-side]').press("Enter");
        await settle();
        if(await views.isVisible()){
          await sel.locator('[data-action=camera-side]').press("Escape");
          assert.equal(await views.getAttribute("aria-expanded"),"false");
          assert(await views.evaluate(e=>e===document.activeElement));
        }
        assert.deepEqual(await restore(),orig,"camera modified the values");
        await sel.locator('[data-action=flat]').press("Enter");
        await page.locator(owner+".board-volume .viewport canvas").waitFor({state:"detached"});
        await sel.locator('[data-action=model]').press("Enter");await ready();await settle();
        assert.deepEqual(await restore(),orig,"mode modified the values");
        assert.equal(await page.locator(".board-volume canvas").count(),1);
        await check();
      }
      count++;
    }catch(e){
      errors.push([id,e.message.slice(0,190)]);
      if(errors.length<5)console.error(id,errors.at(-1));
      if(errors.length>10)break;
    }
  }
  console.log(JSON.stringify({name,url:url.href,teacher,phone,duo,count,checks,nodes,labels,engines,issues:issues.length,errors:errors.length}));
  if(errors.length)console.error("errors",JSON.stringify(errors.slice(0,15)));
  if(issues.length)console.error("issues",JSON.stringify(issues.slice(0,40)));
  assert.equal(errors.length+issues.length,0);
  assert(count>0);
}
(async()=>{
  const engine=require("playwright")[name];
  const browser=await engine.launch({args:name==="chromium"?["--enable-unsafe-swiftshader"]:[]});
  try{await run(browser);}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
