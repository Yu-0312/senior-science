/* node tools/meter-check.js <site root> [chromium|webkit|firefox]
   [--all|--only=id,id] [--cpu] [--width=320] [--teach|--try]
   Use a fresh context and operate the instrument, then inspect every view. */
"use strict";
const assert=require("node:assert/strict");
const [home="http://127.0.0.1:49317/",engine="chromium",...options]=process.argv.slice(2);
const arg=name=>options.find(x=>x.startsWith("--"+name+"="))?.split("=")[1];
const width=+(arg("width")||390),cpu=options.includes("--cpu");
const mode=options.includes("--teach")?"teach":options.includes("--try")?"try":"challenge";
const url=new URL("missions.html",home);
async function measure(browser){
  const ctx=await browser.newContext({viewport:{width,height:834},reducedMotion:"reduce",serviceWorkers:"block",
    hasTouch:width<=500,...engine!=="firefox"?{isMobile:width<=500}:{}});
  if(cpu&&engine!=="chromium")await ctx.addInitScript(()=>{
    const get=HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext=function(k,...a){return k.startsWith("webgl")?null:get.call(this,k,...a);};
  });
  if(url.protocol==="file:")await ctx.setOffline(true);
  const p=await ctx.newPage(),errors=[],failed=[],totals={};
  p.setDefaultTimeout(9500);
  p.on("pageerror",e=>errors.push(e.message));
  await p.goto(url.href,{waitUntil:"domcontentloaded",timeout:45000});
  const ids=await p.evaluate(()=>Array.from(ProbeLab.catalog,([id])=>id));
  assert.equal(ids.length,226);
  const chosen=arg("only")?.split(",")||(options.includes("--all")?ids:
    ["freefall","uniform-accel","wind-turbine","incline","spring","sound-interference","gas-laws",
      "fizeau-light-speed","shm-energy","photoelectric","parallel-plate-capacitor","halflife"]);
  const mark=".meter-space [data-tool=read]";
  for(const id of chosen){
    try{
      assert(ids.includes(id),id);
      await p.evaluate(path=>new Promise(resolve=>{
        addEventListener("hashchange",()=>resolve(),{once:true});
        location.hash=path;
      }),id+"/"+mode);
      await p.locator(".meter-space [data-ready=true]").waitFor({state:"attached"});
      const details=await p.evaluate(async({id,mode})=>{
        const $=s=>document.querySelector(s),all=s=>Array.from(document.querySelectorAll(s));
        const button=name=>$('[data-action="'+name+'"]');
        const click=name=>{const node=button(name);ok(node&&!node.disabled,"missing "+name);node.click();};
        const ok=(v,message)=>{if(!v)throw Error(message);};
        const sync=()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r())));
        const m=ProbeLab.cases.get(id),device=ProbeLab.measure.device(m);
        const free=mode==="try",key=ProbeLab.storeKey(m,free);
        const saved=()=>JSON.parse(localStorage.getItem(key));
        const values=()=>all(".readings .meter:not(.target) .digit").map(n=>n.textContent);
        const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
        const face=$(".viewport");
        const canvas=face.querySelector("canvas");
        const action='[data-tool=read]';
        const check=()=>{
          ok(document.documentElement.scrollWidth<=innerWidth+2,"overflow "+document.documentElement.scrollWidth);
          face.scrollIntoView({block:"center",behavior:"instant"});
          const rect=face.getBoundingClientRect();
          const nodes=all(".marks button:not(:disabled)");
          ok(nodes.some(n=>n===face.querySelector(action)),"no trigger");
          const boxes=[];
          for(const n of nodes){
            const r=n.getBoundingClientRect();
            const x=r.left+r.width/2,y=r.top+r.height/2,hit=document.elementFromPoint(x,y);
            ok(!n.hidden&&n.contains(hit),"cannot hit "+n.textContent+" under "+hit?.className);
            ok(r.left>=rect.left-1&&r.right<=rect.right+1&&r.top>=rect.top-1&&r.bottom<=rect.bottom+1,
              "cut off "+n.textContent);
            for(const [q,name] of boxes){
              ok(Math.min(q.right,r.right)-Math.max(q.left,r.left)<1||Math.min(q.bottom,r.bottom)-Math.max(q.top,r.top)<1,
                "overlap "+name+" / "+n.textContent);
            }
            boxes.push([r,n.textContent]);
          }
          return boxes.length;
        };
        const before=check(),n=face.querySelector(action);
        const none=()=>values().every(x=>x==="—");
        if(!free){
          ok(none()&&$(".meter-player").hidden,"outcome visible before taking a reading");
        }
        ok(!button("measure").disabled,"settings already recorded");
        const selectors=all(".marks button:not(:disabled)").filter(x=>x!==n);
        const at=()=>[$(".meter-label").textContent,values()];
        const initial=at();
        for(const s of selectors){
          s.click();await sync();
          if(!same(initial,at()))break;
        }
        ok(!same(initial,at()),"dial did not change");
        const after=check(),recorded=at();
        if(!free)ok(none(),"outcome visible after a dial change");
        ok(canvas===face.querySelector("canvas"),"dial replaced the canvas");
        ok(mode==="teach"?!saved():saved()?.rows.length===0,"unexpected stored readings");
        return {engine:canvas.dataset.engine,before,after,label:recorded[0]};
      },{id,mode});
      await p.locator(mark).click();
      await p.evaluate(async({id,mode})=>{
        const $=s=>document.querySelector(s),all=s=>Array.from(document.querySelectorAll(s));
        const ok=(v,message)=>{if(!v)throw Error(message);};
        const button=name=>$('[data-action="'+name+'"]');
        const click=name=>{const b=button(name);ok(b&&!b.disabled,"no "+name);b.click();};
        const untilPaint=()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r())));
        const m=ProbeLab.cases.get(id);
        const values=()=>all(".readings .meter:not(.target) .digit").map(n=>n.textContent);
        const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
        const result=values();
        ok(button("measure").disabled&&result.every(x=>x!=="—"),"not recorded");
        const storage=()=>JSON.parse(localStorage.getItem(ProbeLab.storeKey(m,mode==="try")));
        if(mode==="teach")ok(!storage(),"teacher saved student data");
        else{
          const s=storage();
          ok(s?.rows.length===1&&s.rows[0]===s.cursor,"wrong sample");
          ok(same(result,ProbeLab.read(m,s.v,s.cursor).values),"different from pure reading");
        }
        const input=$(".meter-player input");
        ok(!$(".meter-player").hidden&&+input.value===100,"reduced motion");
        input.value="37";input.dispatchEvent(new Event("input"));await untilPaint();
        ok($(".meter-player output").textContent==="37%"&&same(values(),result),"scrubbing changed reading");
        click("pin");
        ok($(".reference-reading"),"no pinned comparison");
        click("diagram");await untilPaint();
        ok($(".display svg")&&same(result,values()),"diagram disagrees");
        click("chart");await untilPaint();
        ok($(".plot")&&same(result,values())&&$(".reference-reading"),"chart disagrees");
        click("apparatus");
      },{id,mode});
      await p.locator(".meter-space [data-ready=true]").waitFor({state:"attached"});
      assert.equal(await p.locator(".meter-player input").inputValue(),"37",id+" lost player position");
      assert(await p.locator(".reference-reading").isVisible(),id+" lost comparison");
      if(cpu)assert.equal(details.engine,"cpu");
      totals[details.engine]=(totals[details.engine]||0)+1;
    }catch(e){failed.push([id,e.message.slice(0,190)]);console.log(failed.at(-1));}
  }
  await ctx.close();
  console.log(engine,mode,width,totals,"failed",failed.length,"errors",errors.slice(0,4));
  assert(!errors.length&&!failed.length,"measurement checks failed");
}
(async()=>{
  const b=await require("playwright")[engine].launch(cpu&&engine==="chromium"?{args:["--disable-webgl"]}:{});
  try{await measure(b);}finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
