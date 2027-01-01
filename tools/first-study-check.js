// node tools/first-study-check.js http://127.0.0.1:49455/ chromium
// Repeat with /ja/ or webkit. Add --catalog for the 226-item 320px sweep.
"use strict";
const {strict:assert}=require("node:assert");
const fs=require("node:fs"),path=require("node:path");
const [base="http://127.0.0.1:49455/",engine="chromium",...flags]=process.argv.slice(2);
const only=flags.find(s=>/^\d+(,\d+)*$/.test(s));
const shots=process.env.STUDY_SHOTS;
if(shots)fs.mkdirSync(shots,{recursive:true});
const id="uniform-accel";
const devices=[[320,568],[390,844],[820,1180],[1440,900]];
// mobile-task-check.js exercises direct links to the controls. Here a new
// student arrives one step earlier, through each actual catalog link.
async function catalog(browser){
  const devices={viewport:{width:320,height:568},reducedMotion:"reduce",hasTouch:true,isMobile:true,serviceWorkers:"block"};
  const ctx=await browser.newContext(devices);
  let count=0;
  try{
    const page=await ctx.newPage(),errors=[];
    page.on("pageerror",e=>errors.push(e.message));
    const directory=new URL("experiments.html",base).href;
    await page.goto(directory,{waitUntil:"domcontentloaded"});
    const entries=await page.locator('li[data-id] .entry-actions a[href$="?study=1"]').evaluateAll(links=>
      links.map(a=>[a.closest("li").dataset.id,a.href]));
    assert.equal(new Set(entries.map(([id])=>id)).size,226);
    for(const [id,href] of entries){
      await page.goto(href,{waitUntil:"domcontentloaded"});
      const root=page.locator('#sim-root[data-sim-id="'+id+'"][data-step="guess"]');
      await root.locator(".path-title").waitFor({timeout:14000});
      const result=await root.evaluate(async (lab,id)=>{
        const settle=()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve(true))));
        const all=s=>[...lab.querySelectorAll(s)];
        const fits=e=>{
          const {x,y,width,height,right,bottom}=e.getBoundingClientRect();
          const target=document.elementFromPoint(x+width/2,y+height/2);
          return x>=-1&&right<=innerWidth+1&&y>=0&&bottom<=innerHeight+1&&width&&height&&e.contains(target);
        };
        await settle();
        const boxes=all(".path-title,.path-choice,.path-acts .path-link");
        if(boxes.length<4||!boxes.every(fits))return {fault:"prediction"};
        boxes.at(-1).click();await settle();
        const inputs=all('.sim-controls .is-key input[type="range"],.path-first');
        if(lab.dataset.step!=="try"||!inputs.length||!inputs.every(fits))return {fault:"control"};
        const mark=lab.querySelector(".path-end");
        if(!mark)return {measured:false};
        mark.click();
        const read=key=>JSON.parse(localStorage.getItem(key));
        const point=read("pl-path-try-"+id);
        if(!point?.selected||point.lo!==point.hi||read("pl-path")?.[id]?.d.includes("try")||lab.querySelector(".path-verdict"))
          return {fault:"first measurement"};
        return {measured:true};
      },id);
      assert(!result.fault,id+" "+result.fault);
      if(result.measured)count++;
    }
    assert.equal(count,215);
    assert.deepEqual(errors,[]);
    console.log("320",engine,"226 catalog entries, 215 single measurements and 11 apparatus controls passed");
  }finally{await ctx.close();}
}
async function test(browser,[width,height]){
  const touch=width<1000;
  const ctx=await browser.newContext({viewport:{width,height},reducedMotion:"reduce",
    hasTouch:touch,isMobile:touch,serviceWorkers:"block"});
  const errors=[];
  try{
    const p=await ctx.newPage(),q=s=>p.locator(s);
    p.on("pageerror",e=>errors.push(e.message));
    p.setDefaultTimeout(20000);
    const act=el=>touch?el.tap():el.click();
    const idle=()=>p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve(true)))));
    const shot=async name=>{
      if(shots)await p.screenshot({path:path.join(shots,width+"-"+name+".png"),scale:"css"});
    };
    const card=step=>q('#sim-root[data-sim-id="'+id+'"][data-step="'+step+'"] '+(step==="use"?".path-count":".path-title")).first();
    const state=()=>p.evaluate(id=>{
      const read=k=>JSON.parse(localStorage.getItem(k));
      return {done:read("pl-path")?.[id]?.d||[],span:read("pl-path-try-"+id),pair:read("pl-path-pair-"+id)};
    },id);
    const visible=async el=>{
      const box=await el.evaluate(n=>{
        const {left,top,right,bottom,width,height}=n.getBoundingClientRect();
        return {left,top,right,bottom,hit:n.contains(document.elementFromPoint(left+width/2,top+height/2))};
      });
      assert(box.left>=-1&&box.top>=0&&box.bottom<=height+1&&box.right<=width+1&&box.hit,JSON.stringify({width,box}));
    };
    await p.goto(new URL("experiments.html",base).href,{waitUntil:"domcontentloaded"});
    await act(q('li[data-id="'+id+'"] .entry-actions a[href$="?study=1"]'));
    await card("guess").waitFor();await idle();
    await visible(card("guess"));
    const answers=q(".path-choice");
    assert.equal(await answers.count(),3);
    for(const choice of await answers.all())await visible(choice);
    await visible(q(".path-acts .path-link").first());
    assert.equal(await q(".path-shortcuts .path-link").count(),4);
    assert(await q(".path-shortcuts").evaluate(el=>[...el.children].every(n=>
      n.scrollWidth<=n.clientWidth+1&&n.getBoundingClientRect().width>=110)));
    await shot("guess");
    await act(q('.path-choice[data-key="up"]'));
    await act(q(".path-acts .path-go"));
    await card("try").waitFor();await idle();
    const slider=q(".sim-controls .is-key input[type=range]").first();
    await visible(slider);await shot("try");
    const select=async fraction=>{
      const {width,height}=await slider.boundingBox();
      await slider.tap({position:{x:Math.round(width*fraction),y:Math.round(height/2)}});
    };
    if(touch)await select(.18);
    else{
      const handle=q(".sim-handle[role=slider]").first();
      await handle.press("Home");
    }
    await q(".path-reference").waitFor();await idle();
    const first=await state();
    assert(!first.done.includes("try")&&!first.pair&&first.span.lo<0&&first.span.lo===first.span.hi);
    assert.equal(await q(".path-verdict").count(),0);
    await shot("first");
    // Neither a teacher node nor a separate practice board supplies the second sample.
    const url=p.url();
    await act(q("#exp-present"));
    await q(".moment-jump").first().waitFor();
    await act(q(".moment-jump").nth(1));
    await p.waitForFunction(()=>document.getElementById("sim-root")?._teacherMoments?.index===1);
    await act(q("#stage-exit"));await card("try").waitFor();await idle();
    assert.equal(p.url(),url);
    assert.deepEqual(await state(),first);
    assert.equal(Number(await slider.inputValue()),first.span.lo);
    if(width===390||width===1440){
      for(const which of ["parts","mission","inquiry"]){
        await act(q(".path-"+which));await q(".instrument-dialog[open]").waitFor();
        await q(".instrument-frame").waitFor();
        await act(q(".instrument-return"));await q(".instrument-dialog").waitFor({state:"detached"});
        await idle();assert.deepEqual(await state(),first,which);
      }
      await act(q(".path-explore-entry"));await q(".explore-panel .path-title").first().waitFor();
      await act(q("button.path-link.explore-exit"));await q(".path-explore-entry").waitFor();
      await idle();assert.deepEqual(await state(),first,"explore");
      assert.equal(Number(await slider.inputValue()),first.span.lo);
    }
    if(width===820){
      await act(q(".view3d-seg button").last());
      const axis=q('.board-volume [data-axis="p1"]').first();
      const dial=q("dialog.lesson-adjust");
      await act(axis);
      await dial.locator("input").press("End");
      await act(dial.locator('[data-action="cancel"]'));
      assert.deepEqual(await state(),first,"3D preview");
      await act(axis);await dial.locator("input").press("End");
      await act(dial.locator('[data-action="apply"]'));
    }else if(touch)await select(.79);
    else await slider.press("End");
    await q(".path-verdict").waitFor();await idle();
    const proof=await state();
    assert(proof.done.includes("try")&&!proof.span&&proof.pair.lo===first.span.lo&&proof.pair.hi>0);
    for(const pt of [proof.pair.left,proof.pair.right])assert(Math.abs(pt.y-6-3*pt.x)<1e-6,JSON.stringify(pt));
    assert.equal(await q(".path-sample").count(),2);
    if(width<480){
      await visible(slider);
      await visible(q(".path-verdict"));
      await visible(q(".path-acts .path-go"));
    }
    await shot("result");
    await p.reload({waitUntil:"domcontentloaded"});await q(".path-verdict").waitFor();
    assert.deepEqual(await state(),proof);
    await act(q(".path-acts .path-go"));await card("why").waitFor();
    await act(q(".path-acts .path-go"));await card("use").waitFor();
    assert(!(await state()).done.includes("use"),"entering practice cannot submit it");
    assert.deepEqual(errors,[]);
    console.log(width,engine,proof.pair.lo,proof.pair.hi,"catalog, evidence and handoff passed");
  }catch(error){
    const page=ctx.pages()[0];
    if(page){
      if(shots)await page.screenshot({path:path.join(shots,width+"-error.png"),scale:"css"});
      console.error(width,page.url(),await page.locator("#sim-root").getAttribute("class",{timeout:500}).catch(()=>"no lab"),errors);
    }
    throw error;
  }finally{await ctx.close();}
}
(async()=>{
  const options=engine==="chromium"?{args:["--renderer-process-limit=1","--disable-background-networking"],
    channel:process.env.CHROME_CHANNEL||undefined}:{};
  const b=await require("playwright")[engine].launch(options);
  try{
    for(const size of devices)if(!only||only.split(",").includes(String(size[0])))await test(b,size);
    if(flags.includes("--catalog"))await catalog(b);
  }
  finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
