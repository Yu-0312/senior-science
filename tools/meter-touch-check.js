// node tools/meter-touch-check.js <site> chromium [--width=320] [--all] [--steps] [--cpu]
// Real device events on a temporary profile. The SVG touch guide is the
// reference for finger displacement, the experiment engine checks the result.
"use strict";
const assert=require("node:assert/strict");
const [base="http://127.0.0.1:49317/",engine="chromium",...options]=process.argv.slice(2);
const arg=name=>options.find(x=>x.startsWith("--"+name+"="))?.split("=")[1];
const width=+(arg("width")||320),steps=options.includes("--steps"),cpu=options.includes("--cpu");
const site=new URL("missions.html",base);
async function run(browser){
  const touch=engine==="chromium"&&width<=600;
  const ctx=await browser.newContext({viewport:{width,height:810},reducedMotion:"reduce",serviceWorkers:"block",
    hasTouch:touch,deviceScaleFactor:touch?2:1,...engine!=="firefox"?{isMobile:touch}:{}});
  if(cpu&&engine!=="chromium")await ctx.addInitScript(()=>{
    const get=HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext=function(t,...a){return t.startsWith("webgl")?null:get.call(this,t,...a);};
  });
  if(site.protocol==="file:")await ctx.setOffline(true);
  const page=await ctx.newPage(),errors=[],fails=[];
  const session=touch?await ctx.newCDPSession(page):null;
  const send=(type,x,y)=>session.send("Input.dispatchTouchEvent",{type,touchPoints:x==null?[]:[{x,y,id:1,radiusX:6,radiusY:6}]});
  const down=async(x,y)=>{
    if(touch)return send("touchStart",x,y);
    await page.mouse.move(x,y);await page.mouse.down();
  };
  const move=(x,y)=>touch?send("touchMove",x,y):page.mouse.move(x,y);
  const up=()=>touch?send("touchEnd"):page.mouse.up();
  const cancel=async()=>{
    if(touch)return send("touchCancel");
    await page.keyboard.press("Escape");await up();
  };
  const paint=()=>page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))));
  page.setDefaultTimeout(9500);
  page.on("pageerror",e=>errors.push(e.message));
  await page.goto(site.href,{waitUntil:"domcontentloaded",timeout:45000});
  const all=await page.evaluate(()=>Array.from(ProbeLab.catalog,([id])=>id));
  const ids=arg("only")?.split(",")||(options.includes("--all")?all:
    ["freefall","two-rope-equilibrium","wind-turbine","gas-laws","seismic-triangulation","fizeau-light-speed","photoelectric","halflife"]);
  let drag=0,tap=0,rollback=0,pad=0,verified=0,min=Infinity,small=0;
  for(const id of ids){
    let held=false,attempt="";
    try{
      assert(all.includes(id),id);
      await page.evaluate(id=>new Promise(resolve=>{
        addEventListener("hashchange",()=>resolve(),{once:true});location.hash=id+"/challenge";
      }),id);
      await page.locator(".meter-space [data-ready=true]").waitFor({state:"attached"});
      const controls=await page.evaluate(id=>{
        const m=ProbeLab.cases.get(id);
        return {x:m.xs.length,z:ProbeLab.two(m)?m.zs.length:0,
          pad:!!document.querySelector('.marks [data-key="xz"]'),
          steps:!!document.querySelector('.marks [data-key="x0"]')};
      },id);
      const state=()=>page.evaluate(id=>{
        const K=ProbeLab,m=K.cases.get(id),s=JSON.parse(localStorage.getItem(K.storeKey(m,false)));
        if(s.rows.length||!Array.from(document.querySelectorAll(".readings .meter:not(.target) .digit")).every(n=>n.textContent==="—"))throw Error("reading taken by a drag");
        const {i,j}=K.measure.device(m).from(s.cursor);
        return {x:i,z:j};
      },id);
      for(const axis of controls.pad?["xz"]:controls.z?["x","z"]:["x"]){
        const discrete=controls.steps&&axis==="x";
        const n=controls[axis],before=await state();
        const planned=axis==="xz"?[0,2,1,3]:
          steps?Array.from({length:n},(_,i)=>(before[axis]+1+i)%n):[before[axis]?0:n-1];
        let first=true;
        for(const index of planned){
          const old=await state();
          const expect=axis==="xz"?{x:index===1||index===2?controls.x-1:0,z:index>=2?controls.z-1:0}:{...old,[axis]:index};
          if(expect.x===old.x&&expect.z===old.z)continue;
          attempt=axis+" "+JSON.stringify(old)+" → "+JSON.stringify(expect);
          const key=discrete?axis+index:axis;
          const target=async()=>page.evaluate(key=>{
            const vp=document.querySelector(".meter-space .viewport");
            vp.scrollIntoView({block:"center",behavior:"instant"});
            const node=vp.querySelector('[data-key="'+key+'"]');
            if(!node||node.hidden||node.disabled)throw Error("inactive "+key);
            const r=node.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;
            if(!node.contains(document.elementFromPoint(x,y)))throw Error("occluded "+key);
            return [x,y];
          },key);
          const [x,y]=await target();
          if(discrete){
            if(touch)await page.touchscreen.tap(x,y);
            else await page.mouse.click(x,y);
            tap++;
          }else{
            async function start(){
              await down(x,y);held=true;
              const ds=await page.evaluate(index=>{
                const box=document.querySelector(".holding-part");
                if(!box)return null;
                const path=box.querySelector(".grip-guide path"),dot=box.querySelector(".grip-guide circle");
                const points=path.getAttribute("d").slice(1).replace(/ Z$/,"").split(" L").map(p=>p.split(",").map(Number));
                const pt=points[index];
                if(!pt)return null;
                return [pt[0]-+dot.getAttribute("cx"),pt[1]-+dot.getAttribute("cy")];
              },index);
              assert(ds,"missing handle or path");
              const [dx,dy]=ds,len=Math.hypot(dx,dy);
              if(x+dx<0||x+dx>=width||y+dy<0||y+dy>=810)throw Error("finger would leave the screen "+[x+dx,y+dy]);
              await move(x+dx,y+dy);
              return len;
            }
            if(first){
              await start();await cancel();held=false;await paint();
              assert.deepEqual(await state(),old,"cancel moved a setting");
              const [X,Y]=await target();
              assert(Math.hypot(x-X,y-Y)<2,"cancel moved the label");
              rollback++;first=false;
            }
            const len=await start();await up();held=false;
            if(len<9)small++;
            min=Math.min(min,len);drag++;
            if(axis==="xz")pad++;
          }
          await paint();
          const result=await state();
          if(result.x!==expect.x||result.z!==expect.z)throw Error("got "+JSON.stringify(result));
        }
      }
      const read=page.locator('.meter-space [data-key="read"]');
      if(touch)await read.tap();else await read.click();
      const proof=await page.evaluate(id=>{
        const K=ProbeLab,m=K.cases.get(id),s=JSON.parse(localStorage.getItem(K.storeKey(m,false)));
        const shown=Array.from(document.querySelectorAll(".readings .meter:not(.target) .digit"),el=>el.textContent);
        return s.rows.length===1&&s.rows[0]===s.cursor&&JSON.stringify(shown)===JSON.stringify(K.read(m,s.v,s.cursor).values);
      },id);
      assert(proof,"the read switch recorded the wrong condition");
      verified++;
    }catch(e){
      if(held)await cancel().catch(()=>{});
      fails.push([id,attempt,e.message.slice(0,158)]);
      console.log(fails.at(-1).join(" "));
    }
  }
  await ctx.close();
  console.log({engine,width,cpu,steps,verified,drag,rollback,tap,pad,small,min,errors:errors.slice(0,4),failed:fails.length});
  assert(!fails.length&&!errors.length,"touch checks failed");
}
(async()=>{
  const b=await require("playwright")[engine].launch(cpu&&engine==="chromium"?{args:["--disable-webgl"]}:{});
  try{await run(b);}finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
