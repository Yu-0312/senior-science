/* node tools/threshold-rig-check.cjs [site] [width=1280] [theme=light]
   Measure the projected track from its two endpoints and a reference
   detent. Never use internal camera or picking functions as the oracle. */
"use strict";
const assert=require("node:assert/strict");
const {chromium}=require("playwright");
const [site="http://127.0.0.1:49686/",size="1280",theme="light"]=process.argv.slice(2);
const width=Number(size),mobile=width<620;
const mix=(a,b,t)=>({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t});
const distance=(a,b)=>Math.hypot(b.x-a.x,b.y-a.y);
async function check(browser,mode){
  const probe=mode==="sensor",id=probe?"probe":"voltage";
  const page=await browser.newPage({viewport:{width,height:mobile?810:780},
    colorScheme:theme,hasTouch:mobile,serviceWorkers:"block",reducedMotion:"reduce"});
  page.setDefaultTimeout(30000);
  const errors=[];
  page.on("pageerror",e=>errors.push(e.message));
  await page.addInitScript(t=>{
    window.PhysicsLabNoAutoplay=true;
    localStorage.setItem("pl-view3d","3d");
    localStorage.setItem("pl-theme",JSON.stringify(t));
  },theme);
  await page.goto(new URL("#photoelectric?threshold="+mode+"&teach=1",site).href,{waitUntil:"domcontentloaded"});
  const solid=page.locator("[data-th=solid]");
  await solid.waitFor();
  if(await solid.getAttribute("aria-pressed")!=="true")await solid.click();
  const canvas=page.locator(".thr-rig .tr-canvas"),handle=page.locator("input[data-handle="+id+"]");
  const scale=probe?1000:100,min=probe?10:0,max=probe?1000:80;
  const input=page.locator("input[data-th="+(probe?"probe":"brake")+"]");
  await handle.waitFor();
  const bounds=await handle.evaluate(h=>[+h.min,+h.max,+h.step]);
  assert.deepEqual(bounds,[min/scale,max/scale,1/scale],id+" bounds");
  const tick=async()=>page.evaluate(async()=>{
    await document.fonts.ready;
    await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
  });
  const point=async()=>{
    await tick();
    return handle.evaluate(el=>{
      const rect=el.parentElement.getBoundingClientRect();
      return {x:rect.left+rect.width/2,y:rect.top+rect.height/2};
    });
  };
  const read=async(desc,expected,tolerance=0)=>{
    const actual=Number(await input.inputValue());
    assert.equal(Math.round(Number(await handle.inputValue())*scale),actual,desc+" sync");
    assert.ok(await handle.getAttribute("aria-valuetext"),desc+" range text");
    assert.ok(Math.abs(actual-expected)<=tolerance,desc+" expected "+expected+" ±"+tolerance+" saw "+actual);
    return actual;
  };
  const set=async n=>{
    await handle.evaluate((el,v)=>{
      el.value=v;
      el.dispatchEvent(new Event("input",{bubbles:true}));
    },String(n/scale));
    await read(id+" set",n);
    return point();
  };
  if(!probe){
    await set(43);
    assert.equal(await page.locator(".th-stamp").getAttribute("data-reading"),"pending");
    await page.locator("[data-th=pulse]").click();
    assert.equal(await page.locator(".th-stamp").getAttribute("data-reading"),"measured");
    await set(46);
    assert.equal(await page.locator(".th-stamp").getAttribute("data-reading"),"pending");
  }else{
    const tangent=page.locator("[data-th=tangent]");
    await tangent.click();
    const value=Number(await input.inputValue());
    await handle.press("ArrowLeft");
    const left=await read("left of tangent",value,1);
    await tangent.click();
    await handle.press("ArrowRight");
    const right=await read("right of tangent",value,1);
    assert.ok(left<right&&left<=value&&right>=value,"straddle the exact tangent");
  }
  for(const [key,value] of [["Home",min],["ArrowRight",min+1],["End",max],["ArrowLeft",max-1]]){
    await handle.press(key);
    await read(id+" "+key,value);
  }
  const cdp=mobile?await page.context().newCDPSession(page):null;
  async function operate(p,q){
    if(!q){
      if(mobile)await page.touchscreen.tap(p.x,p.y);
      else await page.mouse.click(p.x,p.y);
    }else if(mobile){
      const touch=(type,point)=>cdp.send("Input.dispatchTouchEvent",{type,touchPoints:point?[point]:[]});
      await touch("touchStart",p);
      for(const f of [.3,.6,1])await touch("touchMove",mix(p,q,f));
      await touch("touchEnd");
    }else{
      await page.mouse.move(p.x,p.y);
      await page.mouse.down();
      await page.mouse.move(q.x,q.y,{steps:4});
      await page.mouse.up();
    }
    await tick();
  }
  const report=[];
  for(const [label,keys] of [["home",["0"]],["angle",["0",...Array(4).fill("ArrowRight")]],["side",["s"]]]){
    for(const key of keys)await canvas.press(key);
    await canvas.evaluate(e=>e.scrollIntoView({block:"center",behavior:"instant"}));
    await tick();
    const a=await set(min),b=await set(max),mid=await set((min+max)/2);
    const length=distance(a,b),m=distance(a,mid)/length;
    assert.ok(length>45&&m>.25&&m<.75,id+" "+label+" projection "+JSON.stringify({a,b,mid}));
    // Perspective division maps a 3D line to a fractional-linear 2D scale.
    const at=f=>mix(a,b,f*m/((1-f)*(1-m)+f*m));
    const expected=f=>Math.round(min+(max-min)*f);
    const tolerance=Math.ceil(2.6*(max-min)/length);
    const p=at(.22),q=at(.78);
    for(const pos of [p,q]){
      assert.ok(await page.evaluate(({x,y})=>document.elementFromPoint(x,y)?.matches("canvas.tr-canvas"),pos),
        id+" "+label+" covered at "+JSON.stringify(pos));
    }
    await operate(p);
    const tap=await read(id+" "+label+" tap",expected(.22),tolerance);
    const start=await point();
    await operate(start,q);
    const drag=await read(id+" "+label+" drag",expected(.78),tolerance);
    assert.ok(distance(q,await point())<3.6+length/(max-min),id+" handle follows drag");
    report.push({label,px:Math.round(length),tap,drag});
  }
  assert.deepEqual(errors,[]);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),"page overflow");
  console.log(mode,width,theme,JSON.stringify(report));
  await page.close();
}
(async()=>{
  const browser=await chromium.launch({args:["--enable-unsafe-swiftshader"],timeout:90000});
  try{for(const mode of ["dark","sensor"])await check(browser,mode);}
  finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
