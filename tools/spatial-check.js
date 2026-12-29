// node tools/spatial-check.js https://senior-science.vercel.app/ chromium [--phone] [--cpu] [--demo]
// Render all physical instruments in disposable browser storage. Probe the
// actual framebuffer, marker bounds and a set of real camera interactions.
"use strict";
const assert=require("node:assert/strict");
const args=process.argv.slice(2);
const url=new URL("missions.html?view=3d",args[0]||"http://127.0.0.1:49455/");
const name=args[1]||"chromium",cpu=args.includes("--cpu"),phone=args.includes("--phone"),demo=args.includes("--demo");
const engine=require("playwright")[name];
async function run(browser){
  const ctx=await browser.newContext({viewport:phone?{width:360,height:800}:{width:1280,height:800},
    serviceWorkers:"block",reducedMotion:"reduce",hasTouch:phone,deviceScaleFactor:1});
  if(url.protocol==="file:")await ctx.setOffline(true);
  const page=await ctx.newPage(),errors=[],trouble=[],engines={};
  page.on("pageerror",e=>errors.push(e.message));
  page.on("console",m=>{if(m.type()==="error"||m.text().startsWith("3D "))errors.push(m.text().slice(0,240));});
  page.on("response",r=>{if(r.status()>=400&&r.url().startsWith(url.origin))errors.push(r.status()+" "+r.url());});
  if(cpu&&name!=="chromium")await page.addInitScript(()=>{
    const create=HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext=function(type,...args){
      return type.startsWith("webgl")?null:create.call(this,type,...args);
    };
  });
  page.setDefaultTimeout(18000);
  const route=id=>"#"+id+(demo?"/demo":"/studio");
  await page.goto(url.href+route("uniform-accel"),{waitUntil:"domcontentloaded",timeout:60000});
  const ids=await page.evaluate(()=>ProbeLab.catalog.map(row=>row[0]));
  assert.equal(ids.length,226);
  let count=0,labelCount=0,least=100,minimum,scans=0;
  for(const id of ids){
    if(count)await page.evaluate(async h=>{
      const changed=new Promise(resolve=>window.addEventListener("hashchange",()=>resolve(),{once:true}));
      location.hash=h;await changed;
    },route(id));
    try{
      await page.locator('.volume[data-ready="true"]').waitFor();
      const inspect=()=>page.evaluate(async()=>{
        await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
        const view=document.querySelector(".volume .viewport"),canvas=view.querySelector("canvas");
        const rect=view.getBoundingClientRect();
        const checks=[],marks=Array.from(view.querySelectorAll(".instrument-mark:not([hidden])"));
        const down=document.createElement("canvas");down.width=180;down.height=90;
        const draw=down.getContext("2d",{willReadFrequently:true});
        draw.drawImage(canvas,0,0,180,90);
        const pixels=draw.getImageData(0,0,180,90).data;let solid=0,checksum=0;
        for(let i=3;i<pixels.length;i+=4)if(pixels[i]>12){solid++;checksum+=pixels[i-2]*((i%113)+1);}
        const bounds=marks.map(b=>b.getBoundingClientRect());
        for(const [i,a] of bounds.entries()){
          if(a.left<rect.left-1||a.right>rect.right+1||a.top<rect.top-1||a.bottom>rect.bottom+1)
            checks.push("out of view "+marks[i].textContent);
          for(const [j,b] of bounds.slice(0,i).entries()){
            if(a.left<b.right&&b.left<a.right&&a.top<b.bottom&&b.top<a.bottom)
              checks.push("overlap "+marks[i].textContent+" & "+marks[j].textContent);
          }
        }
        if(document.documentElement.scrollWidth>innerWidth+1)checks.push("horizontal overflow");
        if(!canvas.getAttribute("aria-label"))checks.push("no name");
        return {engine:canvas.dataset.engine,n:marks.length,solid,checksum,checks};
      });
      const first=await inspect();scans++;
      if(first.solid<30||!first.n)trouble.push([id,"empty",first]);
      if(first.checks.length)trouble.push([id,"opening",first.checks]);
      if(first.solid/162<least){least=first.solid/162;minimum=id;}
      if(cpu)assert.equal(first.engine,"cpu");
      engines[first.engine]=(engines[first.engine]||0)+1;
      labelCount+=first.n;
      if(count%13===0||["photoelectric","pendulum","double-slit","projectile"].includes(id)){
        const surface=page.locator(".viewport canvas");
        await surface.press("ArrowRight");
        const turned=await inspect();scans++;
        assert.notEqual(turned.checksum,first.checksum,"camera did not turn "+id);
        if(turned.checks.length)trouble.push([id,"turned",turned.checks]);
        for(const view of ["side","top","front","home"]){
          await page.locator('[data-action="camera-'+view+'"]').press("Enter");
          const moved=await inspect();scans++;
          if(!moved.solid||moved.checks.length)trouble.push([id,view,moved]);
        }
        await page.locator('[data-action="labels"]').press("Enter");
        assert.equal(await page.locator(".marks:visible").count(),0);
        await page.locator('[data-action="labels"]').press("Enter");
        if(!demo)assert.equal(await page.locator(".transcript strong").count(),0);
      }
      count++;
    }catch(e){console.error(id,errors.slice(-5));throw e;}
  }
  console.log(JSON.stringify({site:url.href,name,phone,demo,engines,count,scans,labelCount,minPercent:least,minimum,errors:errors.length,trouble:trouble.length}));
  if(trouble.length)console.error(JSON.stringify(trouble.slice(0,24)));
  if(errors.length)console.error(errors.slice(0,5));
  assert.equal(errors.length+trouble.length,0);
}
(async()=>{
  const args=name==="chromium"?[cpu?"--disable-webgl":"--enable-unsafe-swiftshader"]:[];
  const browser=await engine.launch({args});
  try{await run(browser);}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
