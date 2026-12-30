// node tools/studio-next-check.js http://127.0.0.1:49455/
// Chromium touch input, including cancellation, and keyboard navigation.
// Use fresh profiles, never inject an answer or edit a saved transcript.
"use strict";
const assert=require("node:assert/strict"),{chromium}=require("playwright");
const root=new URL(process.argv[2]||"http://127.0.0.1:49455/");
const draw=scope=>scope.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))));
const tool=(frame,k)=>frame.locator('[data-tool="'+k+'"]');
const active=n=>n.evaluate(b=>b===document.activeElement);
const pos=n=>n.evaluate(b=>b.getBoundingClientRect().top+scrollY);
// Longer measurements may use another text line in translation. The
// checkpoint and comparison disclosure must add no gap to the tools.
const gap=n=>n.evaluate(b=>b.getBoundingClientRect().top-document.querySelector(".readings").getBoundingClientRect().bottom);

async function checkBox(page,node,tag,action=false){
  // Do not use click/tap here. Playwright would scroll a clipped button for us.
  const {ok,rect}=await node.evaluate((b,action)=>{
    const {x,y,width:w,height:h}=b.getBoundingClientRect();
    const hit=document.elementFromPoint(x+w/2,y+h/2);
    return {ok:x>=-1&&y>=-1&&x+w<=innerWidth+1&&y+h<=innerHeight+1&&h>0&&w>0&&
      document.documentElement.scrollWidth<=innerWidth+1&&
      (!action||(w>=44&&h>=44&&b.contains(hit)&&!b.disabled)),rect:[x,y,w,h,innerWidth,innerHeight]};
  },action);
  assert(ok,tag+" inside "+JSON.stringify(rect));
  const b=await node.boundingBox(),v=page.viewportSize();
  assert(b&&b.y>=0&&b.y+b.height<=v.height+1&&b.x>=-1&&b.x+b.width<=v.width+1,tag+" outside "+JSON.stringify(b));
  return [Math.round(b.y),Math.round(b.y+b.height)];
}
const info=frame=>frame.evaluate(()=>{
  const S=ProbeLab.studio,spec=S.labs.get(location.hash.slice(1).split("/")[0]);
  const {steps,proof}=S.load(spec),state=steps.at(-1).state,view=S.frame(spec,state);
  return {n:steps.length-1,phase:state.prior.length,won:view.won,met:view.met,proof:!!proof,
    reading:view.reading,why:spec.why,chapter:spec.chapters[state.prior.length+1]};
});
async function checkpoint(page,f,i){
  const s=await info(f),btn=tool(f,"@next");
  assert(s.met&&!s.proof&&!s.won&&s.phase===i,"premature advance "+JSON.stringify(s));
  assert.equal(await btn.count(),1);
  assert((await btn.innerText()).includes(s.chapter));
  assert.equal(await f.locator(".readings").textContent(),s.reading);
  const box=await checkBox(page,btn,"next "+i,true);
  await checkBox(page,f.locator(".readings"),"evidence");
  return box;
}
async function entered(page,f,i,before){
  const s=await info(f);
  assert(s.phase===i&&!s.won&&!s.proof&&!s.met);
  assert.equal(await tool(f,"@next").count(),0);
  assert.equal(await f.locator(".pair-reading").first().textContent(),before);
  assert(await active(f.locator(".brief")));
  await checkBox(page,f.locator(".brief"),"new task");
}
async function completed(page,f,embedded){
  const s=await info(f);
  assert(s.won&&s.proof);
  assert.equal(await f.locator("#studio-reason").textContent(),s.why);
  await checkBox(page,f.locator(".readings"),"final measurement");
  await checkBox(page,f.locator(".outcome"),"conclusion");
  const button=f.locator(".outcome .primary");
  if(embedded){
    await page.locator(".instrument-status.verified").waitFor();
    assert.equal(await button.getAttribute("data-action"),"return-to-lesson");
  }else assert.equal(await button.getAttribute("href"),"#ohms/challenge/board");
  return checkBox(page,button,"completed",true);
}
async function open(page,selector,touch){
  const start=page.locator(selector).first();
  if(touch)await start.tap();else await start.click();
  const f=await (await page.waitForSelector(".instrument-frame")).contentFrame();
  await f.locator(".maker .volume[data-ready=true]").waitFor();
  await draw(f);
  return f;
}
async function student(page,id,duo,touch){
  const target=duo?".duo-mission":".path-mission";
  await page.goto(new URL((duo?"duo/#":"#")+id+(duo?"":"?step=try"),root).href,{waitUntil:"domcontentloaded"});
  if(duo){
    await page.locator(".choice").first().tap();
    await page.locator("#btn-check").tap();
    await page.waitForFunction(()=>DuoDebug.phase==="result");
    await page.locator("#btn-check").tap();
    await page.locator(target).waitFor();
  }else await page.locator(".path-end").first().click();
  const context=()=>page.evaluate(duo=>duo
    ?[location.href,DuoDebug.phase,DuoDebug.current.kind,DuoDebug.current.prompt,DuoDebug.state.xp]
    :[location.href,document.querySelector("#sim-root .is-key input[type=range]").value],duo);
  const original=await context();
  await page.evaluate(()=>{
    const log=window.closedBenches=[];
    for(const name of ["instrument-finished","instrument-closed"]){
      addEventListener(name,e=>log.push([e.type,e.detail.id]));
    }
  });
  const f=await open(page,target,touch);
  return {f,async close(){
    const button=f.locator('[data-action="return-to-lesson"]');
    if(touch)await button.tap();
    else {
      assert(await active(f.locator(".outcome h2")));
      await page.keyboard.press("Tab");
      assert(await active(button));
      await page.keyboard.press("Enter");
    }
    await page.locator(".instrument-dialog").waitFor({state:"detached"});
    await page.waitForFunction(()=>!history.state?.plBench);
    assert.deepEqual(await context(),original);
    assert.deepEqual(await page.evaluate(()=>closedBenches),[["instrument-finished",id],["instrument-closed",id]]);
    assert(await active(page.locator(target).first()),"restore opener");
  }};
}
async function swing(page,duo){
  const {f,close}=await student(page,"pendulum",duo,true);
  const step=tool(f,"wind"),y=await pos(step),offset=await gap(step);
  await checkBox(page,step,"first control");
  const sequence=await f.evaluate(()=>ProbeLab.studio.labs.get("pendulum").example);
  const session=await page.context().newCDPSession(page),frame=page.locator(".instrument-frame");
  const {locate}=require("./instrument-check");
  const touch=(type,x,y)=>session.send("Input.dispatchTouchEvent",{
    type,touchPoints:x==null?[]:[{x,y,id:1,radiusX:6,radiusY:6}]
  });
  let evidence;
  for(const action of sequence){
    const [k]=action;
    if(k==="@next"){
      assert(Math.abs(await gap(step)-offset)<1,"the disclosure moved the step button");
      evidence=await checkpoint(page,f,0);
      const old=(await info(f)).reading;
      await tool(f,k).tap();
      await entered(page,f,1,old);
    }else{
      // Project the entire dial path. A full turn ends on the same
      // notch and must remain distinct from tapping the dial.
      await f.locator(".volume .viewport").evaluate(n=>n.scrollIntoView({block:"center",behavior:"instant"}));
      await draw(f);
      const {x,y,ds}=await f.evaluate(locate,["pendulum",action]);
      const box=await frame.boundingBox(),cx=box.x+x,cy=box.y+y;
      if(k==="stamp")await page.touchscreen.tap(cx,cy);
      else{
        assert(["wind","reader","gap"].includes(k),k);assert(ds.length);
        const saved=await info(f);
        await touch("touchStart",cx,cy);
        for(const [dx,dy] of ds)await touch("touchMove",cx+dx,cy+dy);
        assert.deepEqual(await info(f),saved,"a partial turn committed");
        await touch("touchEnd");
      }
    }
    await draw(f);
    if((await info(f)).n===1)assert(Math.abs(await pos(step)-y)<1,"first recording shifted controls");
  }
  await session.detach();
  const finish=await completed(page,f,true);
  await close();
  console.log("PASS",page.viewportSize().width,duo?"Duo":"lesson","3D sampling",evidence,finish);
}
async function trace(page){
  const {f,close}=await student(page,"uniform-accel",false,true);
  await f.locator('[data-action="pair-views"]').tap();
  const board=f.locator(".apparatus"),session=await page.context().newCDPSession(page);
  const center=async()=>{await board.evaluate(b=>b.scrollIntoView({block:"center"}));await draw(f);};
  const send=(type,x,y)=>session.send("Input.dispatchTouchEvent",{
    type,touchPoints:x==null?[]:[{x,y,id:1,radiusX:6,radiusY:6}]
  });
  async function stroke(points,cancel=false){
    const r=await board.boundingBox(),s=await info(f),top=await f.evaluate(()=>scrollY);
    for(const [i,[x,y]] of points.entries()){
      await send(i?"touchMove":"touchStart",r.x+r.width*x/480,r.y+r.height*y/240);
    }
    assert.deepEqual(await info(f),s,"preview committed");
    assert.equal(await f.evaluate(()=>scrollY),top,"viewport moved during gesture");
    if(s.met)assert(!(await tool(f,"@next").isVisible()),"offered an uncommitted reading");
    await send(cancel?"touchCancel":"touchEnd");
    await draw(f);
    if(cancel)assert.deepEqual(await info(f),s,"cancel committed");
  }
  await center();
  const mid=tool(f,"mid"),offset=await gap(mid);
  await stroke([[234,98],[234,115]]);
  await stroke([[404,166],[404,98]]);
  const scroll=await f.evaluate(()=>scrollY);
  await stroke([[342,222]]);
  assert(Math.abs(await gap(mid)-offset)<1,"measurement controls moved");
  const evidence=await checkpoint(page,f,0);
  assert.equal(await f.evaluate(()=>scrollY),scroll,"unneeded scrolling");
  await stroke([[234,115],[234,149]],true);
  assert.deepEqual(await checkpoint(page,f,0),evidence,"cancel did not restore the same checkpoint");
  const old=(await info(f)).reading;
  await tool(f,"@next").tap();
  await entered(page,f,1,old);
  await center();
  const line=[[64,200],[149,166],[234,132],[319,98],[404,64]];
  await stroke(line,true);
  await stroke(line);
  assert(!(await info(f)).proof,"a correct speed graph still needs the sampling gate");
  await stroke([[365,222],[285,222]],true);
  await stroke([[365,222],[285,222]]);
  const finish=await completed(page,f,true);
  await checkBox(page,board,"graph with conclusion");
  await session.detach();
  await close();
  console.log("PASS",page.viewportSize().width,"dual view touch, cancel and trace",evidence,finish);
}
async function keyboard(page){
  const {f,close}=await student(page,"uniform-accel",false,false);
  const press=k=>page.keyboard.press(k);
  await tool(f,"mid").focus();
  await press("Shift+ArrowDown");await press("Shift+ArrowDown");await press("Enter");
  await tool(f,"end").focus();
  for(let i=0;i<7;i++)await press("Shift+ArrowUp");
  await press("Enter");await tool(f,"t3").focus();
  await page.keyboard.down("Enter");await page.keyboard.down("Enter");await page.keyboard.up("Enter");
  const evidence=await checkpoint(page,f,0);
  assert(await active(tool(f,"@next")),"keyboard continuation");
  const old=(await info(f)).reading;
  await press("Enter");await entered(page,f,1,old);
  await tool(f,"record").focus();
  for(let i=0;i<34;i++)await press("Shift+ArrowRight");
  for(let i=0;i<14;i++)await press("Shift+ArrowUp");
  assert(!(await info(f)).proof);
  await press("Enter");await draw(f);
  assert(!(await info(f)).proof,"a correct graph alone cannot align the gate");
  await tool(f,"fork").focus();
  for(let i=0;i<8;i++)await press("Shift+ArrowLeft");
  await press("Enter");await draw(f);
  const finish=await completed(page,f,true);
  await checkBox(page,f.locator(".apparatus"),"projector graph");
  await close();
  console.log("PASS desktop keyboard, held Enter, Tab and lesson focus",evidence,finish);
}
async function classroom(page){
  await page.goto(new URL("#pendulum?teach=1",root).href);
  const f=await open(page,".lesson-model",false);
  const step=f.locator('[data-action="next-node"]');
  await f.locator('[data-action="phase-1"]').click();
  const y=await f.evaluate(()=>scrollY);
  const count=await f.locator("[data-node]").count();
  for(let i=0;i<count&&await step.isEnabled();i++)await step.click({timeout:3000});
  assert(await step.isDisabled());
  await f.locator(".demo-mode.solved").waitFor();
  assert.equal(await f.evaluate(()=>scrollY),y,"moved teaching nodes");
  assert.equal(await f.locator(".outcome .primary:visible").count(),0);
  assert.equal(await page.locator(".instrument-status.verified").count(),0);
  assert.equal(await f.evaluate(()=>ProbeLab.studio.raw("pendulum")),null);
  await page.locator(".instrument-return").click();
  await page.locator(".instrument-dialog").waitFor({state:"detached"});
  console.log("PASS classroom reveal, no student credit");
}
async function standalone(page){
  await page.goto(new URL("missions.html#ohms/studio",root).href);
  const f=page.mainFrame(),actions=await f.evaluate(()=>ProbeLab.studio.labs.get("ohms").example);
  let stage=0;
  for(const [k,x,y] of actions){
    if(k==="@next"){
      await checkpoint(page,f,stage);
      const old=(await info(f)).reading;
      await tool(f,k).click();
      await entered(page,f,++stage,old);
      if(stage===1){
        const compare=f.locator(".paired summary"),values=f.locator(".pair-reading");
        await compare.click();
        assert.equal(await f.locator(".paired[open] .pair-grid svg:visible").count(),2);
        const current=(await info(f)).reading;
        assert.deepEqual(await values.allTextContents(),[old,current]);
        const pick=f.locator('[data-action="compare-1"]');
        const first=await pick.locator("..").locator("p").textContent();
        await pick.click();
        assert(await active(compare));
        assert.deepEqual(await values.allTextContents(),[first,current]);
        await compare.click();
      }
    }else if(k==="regulate"||k==="tie"){
      const board=f.locator(".apparatus");
      await board.scrollIntoViewIfNeeded();
      const r=await board.boundingBox();
      const [a,b]=await f.evaluate(key=>{
        const S=ProbeLab.studio,spec=S.labs.get("ohms");
        const c=S.frame(spec,S.load(spec).steps.at(-1).state).controls.get(key);
        return [c.x,c.y];
      },k);
      await page.mouse.move(r.x+r.width*a/480,r.y+r.height*b/240);
      await page.mouse.down();
      await page.mouse.move(r.x+r.width*x/480,r.y+r.height*y/240,{steps:5});
      await page.mouse.up();
      await draw(f);
    }else await tool(f,k).click();
  }
  assert.equal(stage,3);
  await completed(page,f,false);
  await f.locator('[data-action="undo"]').click();
  assert(!(await info(f)).won&&(await info(f)).proof);
  await f.locator('[data-action="proof"]').click();
  await f.locator('[data-action="previous-frame"]').click();
  await f.locator('[data-action="leave"]').click();
  assert(!(await info(f)).won);
  console.log("PASS standalone four stages, comparison, undo and saved proof");
}
(async()=>{
  const browser=await chromium.launch({args:["--enable-unsafe-swiftshader"]});
  try{
    for(const [width,height] of [[320,640],[360,740],[1366,768]]){
      const phone=width<600,ctx=await browser.newContext({viewport:{width,height},serviceWorkers:"block",
        hasTouch:phone,isMobile:phone,reducedMotion:phone?"no-preference":"reduce"});
      try{
        const p=await ctx.newPage(),errors=[];
        p.setDefaultTimeout(14000);
        p.on("pageerror",e=>errors.push(e.message));
        if(phone){await swing(p,width===360);await trace(p);}
        else {await keyboard(p);await classroom(p);await standalone(p);}
        assert.deepEqual(errors,[]);
      }finally{await ctx.close();}
    }
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
