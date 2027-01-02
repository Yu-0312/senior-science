// node tools/placement-check.js URL chromium [--width=320] [--only=id,...] [--drag]
// Play the published demonstrations through the 2D student UI. Use actual tap
// locations (or direct dragging) including crowded regions and path corners.
"use strict";
const assert=require("node:assert/strict");
const [address="http://127.0.0.1:49455/",engine="chromium",...flags]=process.argv.slice(2);
const option=k=>flags.find(f=>f.startsWith("--"+k+"="))?.split("=")[1];
const url=new URL("missions.html",address),width=+(option("width")||320);
const only=option("only")?.split(","),drag=flags.includes("--drag");
async function run(b){
  const touch=engine!=="firefox"&&width<=800;
  const ctx=await b.newContext({serviceWorkers:"block",viewport:{width,height:812},
    hasTouch:touch,isMobile:touch,deviceScaleFactor:1,reducedMotion:"reduce"});
  if(url.protocol==="file:")await ctx.setOffline(true);
  const p=await ctx.newPage(),errors=[];
  p.setDefaultTimeout(5000);
  p.on("pageerror",e=>errors.push(e.message));
  await p.goto(url.href,{waitUntil:"domcontentloaded"});
  await p.evaluate(()=>ProbeLab.prepareCatalogue());
  const demos=await p.evaluate(()=>Object.fromEntries([...ProbeLab.studio.labs].map(([id,s])=>[id,s.example])));
  const ids=only||Object.keys(demos);
  const cd=touch&&engine==="chromium"&&drag?await ctx.newCDPSession(p):null;
  if(drag&&touch)assert(cd,"continuous touch requires Chromium");
  const hit=loc=>touch?loc.tap():loc.click();
  const single=(x,y)=>touch?p.touchscreen.tap(x,y):p.mouse.click(x,y);
  const finger=(type,x,y)=>cd.send("Input.dispatchTouchEvent",{type,
    touchPoints:type==="touchEnd"?[]:[{x,y}]});
  let attempts=0,count=0,points=0,traces=0,overlap=0;
  for(const id of ids){
    assert(demos[id],"Unknown instrument "+id);
    await p.goto(url.href+"#"+id+"/studio",{waitUntil:"domcontentloaded"});
    const board=p.locator(".apparatus");
    await board.waitFor();
    for(const [i,[key,...args]] of demos[id].entries()){
      const tool=p.locator('.tool[data-tool="'+key+'"]');
      try{
        attempts++;
        if(!args.length)await hit(tool);
        else{
          const trace=await p.evaluate(({id,key})=>{
            const S=ProbeLab.studio,old=S.load(S.labs.get(id));
            const v=S.frame(S.labs.get(id),old.steps.at(-1).state);
            const c=v.controls.get(key);
            return c?{path:!!c.trace,x:c.x,y:c.y,active:[...v.controls.values()].filter(u=>u.apply&&u.kind!=="btn").map(u=>[u.x,u.y])}:null;
          },{id,key});
          assert(trace,key);
          if(trace.path)traces++;
          if(!drag){
            await hit(tool);
            if(trace.path)await hit(p.locator('[data-action="draw-points"]'));
          }
          await board.evaluate(n=>n.scrollIntoView({block:"center",behavior:"instant"}));
          const rect=await board.boundingBox();
          const at=(x,y)=>[rect.x+rect.width*x/480,rect.y+rect.height*y/240];
          let [x,y]=at(trace.x,trace.y);
          if(drag){
            if(cd)await finger("touchStart",x,y);
            else{await p.mouse.move(x,y);await p.mouse.down();}
          }
          for(let j=0;j<args.length;j+=2){
            const [a,b]=at(args[j],args[j+1]);
            if(trace.active.some(([u,v])=>Math.hypot(u-args[j],v-args[j+1])<Math.max(14,Math.min(30,9600/rect.width))))overlap++;
            if(drag){
              const n=Math.ceil(Math.hypot(a-x,b-y)/19)||1;
              if(cd)for(let m=1;m<=n;m++)await finger("touchMove",x+(a-x)*m/n,y+(b-y)*m/n);
              else await p.mouse.move(a,b,{steps:n});
              x=a;y=b;
            }else await single(a,b);
            points++;
          }
          if(drag){
            if(cd)await finger("touchEnd");
            else await p.mouse.up();
          }else if(trace.path)await hit(p.locator('[data-action="finish-path"]'));
        }
        const result=await p.evaluate(id=>{
          const S=ProbeLab.studio,s=S.labs.get(id),journal=S.load(s),last=journal.steps.at(-1);
          const v=S.frame(s,last.state);
          return {actions:journal.steps.length-1,action:last.action,won:!!journal.proof,
            met:v.met,read:v.reading.slice(0,85),spill:document.documentElement.scrollWidth-innerWidth};
        },id);
        if(result.actions!==i+1||result.action?.[0]!==key||result.won!==(i===demos[id].length-1)||result.met!==(demos[id][i+1]?.[0]==="@next")||result.spill>1)
          throw Error(JSON.stringify(result));
        count++;
      }catch(e){
        const text=[id,i,[key,...args].join(","),e.message.slice(0,278)].join(" ");
        errors.push(text);console.error("FAIL",text);
        break;
      }
    }
    if(ids.length>24&&ids.indexOf(id)%20===19)console.log(ids.indexOf(id)+1+"/"+ids.length,count,"actions",errors.length,"errors");
  }
  console.log(engine,width,drag?"drag":"point",ids.length,"instruments",attempts,"attempts",count,"actions",points,"targets",overlap,"near controls",traces,"traces",errors.length,"errors");
  await ctx.close();
  assert.equal(errors.length,0);
  assert.equal(count,ids.reduce((sum,id)=>sum+demos[id].length,0));
}
(async()=>{
  const browser=await require("playwright")[engine].launch();
  try{await run(browser);}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
