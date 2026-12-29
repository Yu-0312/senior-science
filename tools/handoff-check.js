// node tools/handoff-check.js URL chromium [--phone]   (repeat with /ja/ for the Japanese build)
// Use a new disposable profile for each path. No storage is carried across tests.
"use strict";
const assert = require("node:assert/strict");
const playwright = require("playwright");
const site = new URL(process.argv[2] || "http://127.0.0.1:4173/");
if(!site.pathname.endsWith("/") && !site.pathname.endsWith(".html")) site.pathname+="/";
site.hash = "";
const engine=process.argv[3]||"chromium", phone=process.argv.includes("--phone");
const wide={width:1024,height:768}, mobile={width:390,height:844}, size=phone?mobile:wide;
const japanese=site.pathname.split("/").includes("ja");
const flags={serviceWorkers:"block",hasTouch:true,reducedMotion:"reduce",deviceScaleFactor:1};
if(engine!=="firefox")flags.isMobile=true;
const url=hash=>new URL(hash||site.href,site).href;
const short=m=>String(m).replace(/\s+/g," ").replace(/\x1b\[[0-9;]*m/g,"").slice(0,170);
const turn = p=>p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))));
const sim = id=>'#sim-root[data-sim-id="'+id+'"]';
const tap=async(p,selector,n=0)=>p.locator(selector).nth(n).tap();
const go=async(p,h,visible)=>{
  await p.goto(url(h),{waitUntil:"domcontentloaded"});
  if(visible)await p.locator(visible).first().waitFor();
  await turn(p);
};
const range='#sim-root .sim-controls input[type="range"]';
const jumpStudent=async(p,name="photoelectric",step="guess")=>{
  await go(p,"#"+name+(step==="guess"?"":"?step="+step),sim(name)+'[data-step="'+step+'"] .path-step');
};
const progress=p=>p.evaluate(()=>JSON.parse(localStorage.getItem("pl-progress")||"[]"));
const idle=async p=>assert(!(await progress(p)).includes("photoelectric"),"導覽被記成做過光電效應");
const selected='.moment-jump[aria-pressed="true"]';
const gotoTeacher=async p=>{
  await go(p,"#home","#hero-browse");
  await go(p,"#photoelectric?teach=2",sim("photoelectric")+" "+selected);
  await p.waitForFunction(()=>document.getElementById("sim-root")?._teacherMoments?.index===1);
};
let pass=0, fail=0;
async function group(b,label,check,viewport=size) {
  const ctx=await b.newContext({...flags,viewport});
  try {
    const p=await ctx.newPage(), issues=[];
    p.setDefaultTimeout(9500);p.setDefaultNavigationTimeout(17000);
    p.on("pageerror",err=>issues.push(err.message));
    await p.addInitScript(()=>{
      localStorage.setItem("pl-view3d","2d");
      localStorage.setItem("pl-theme",JSON.stringify("light"));
      window.PhysicsLabNoAutoplay=true;
    });
    const info=await check(p);
    assert(!issues.length,issues.join(" | "));
    console.log("✓",label,info||"");pass++;
  } catch(err) {
    console.log("✗",label,short(err.message));fail++;
  } finally { await ctx.close(); }
}
async function run(b) {
  console.log(engine,japanese?"ja":"zh",size.width+"×"+size.height,"touch");
  await group(b,"單擺帶入與題目設定",async p=>{
    await go(p,"#home",".specimen-link");
    await tap(p,".specimen-link");
    await p.waitForFunction(sel=>Number(document.querySelectorAll(sel)[2]?.value)===15,range);
    const angle=async()=>Number(await p.locator(range).nth(2).inputValue());
    await tap(p,".path-step",3);
    const live=p.locator(".sim-challenge-live:visible").first();
    await live.waitFor();
    await turn(p);
    const note=(await live.innerText()).normalize("NFKC");
    assert.equal(await angle(),15,"未確認就覆蓋了單擺角度");
    assert(/15\s*°.*→.*8\s*°/.test(note),"題目應交代 15° → 8°，實際為「"+note+"」");
    await tap(p,".sim-goal-reset:visible");
    await p.waitForFunction(sel=>Number(document.querySelectorAll(sel)[2]?.value)===8,range);
    await p.locator(".sim-goal-reset").first().waitFor({state:"hidden"});
    return note;
  });

  await group(b,"切換語言保留練習與參數",async p=>{
    await go(p,"#home",".specimen-link");
    await tap(p,".specimen-link");
    await p.locator(sim("pendulum")+'[data-step="try"]').waitFor();
    await tap(p,".path-step",3);
    await p.locator(sim("pendulum")+'[data-step="use"]').waitFor();
    const from=new URL(p.url()), dest=new URL(await p.locator(".lang-link").evaluate(a=>a.href));
    assert(/step=use\b/.test(from.hash),"練習分享網址沒有步驟");
    assert.equal(dest.hash,from.hash,"語言連結仍是 "+dest.hash);
    assert.notEqual(dest.pathname.split("/").includes("ja"),japanese,"未切換語言");
    await tap(p,".lang-link");
    await p.waitForURL(u=>u.pathname===dest.pathname);
    await p.locator(sim("pendulum")+'[data-step="use"] .path-step').first().waitFor();
    assert.equal(new URL(p.url()).hash,from.hash,"切換語言後遺失步驟或參數");
    return "use "+(japanese?"ja→zh":"zh→ja");
  });

  await group(b,"看器材與返回不記操作",async p=>{
    await jumpStudent(p);await idle(p);
    await tap(p,".path-parts");
    await p.locator(".instrument-dialog[open]").waitFor();
    await idle(p);
    await tap(p,".instrument-return");
    await p.locator(".instrument-dialog").waitFor({state:"detached"});
    await turn(p);await idle(p);
    await tap(p,".path-step",1);
    await p.locator(".path-end").first().waitFor();
    await idle(p);
    await tap(p,".path-end");
    await turn(p);
    assert((await progress(p)).includes("photoelectric"),"已調整頻率卻沒記錄操作");
    return "開啟→返回→動手→調整";
  });

  // A touch scroll on blank readout space is distinct from a click on a control.
  await group(b,"讀數區捲動不記操作",async p=>{
    await jumpStudent(p);await idle(p);
    const point=await p.evaluate(()=>{
      const box=document.querySelector("#sim-root .sim-readouts").getBoundingClientRect();
      for(let y=Math.ceil(box.top+2);y<Math.min(innerHeight-4,box.bottom-2);y+=4) {
        for(let x=Math.ceil(box.left+2);x<box.right-2;x+=8) {
          const el=document.elementFromPoint(x,y);
          if(el?.closest(".sim-readouts")&&!el.closest("a,button,summary,input,select,[role=slider]"))
            return {x,y};
        }
      }
    });
    assert(point,"手機畫面找不到讀數");
    if(engine==="chromium"){
      const session=await p.context().newCDPSession(p);
      const touch=(type,dy)=>session.send("Input.dispatchTouchEvent",{
        type,touchPoints:type==="touchEnd"?[]:[{x:point.x,y:point.y-dy}]
      });
      await touch("touchStart",0);
      for(const dy of [40,95,150,210]){await touch("touchMove",dy);await p.waitForTimeout(45);}
      await touch("touchEnd",210);await session.detach();
    } else {
      await p.touchscreen.tap(point.x,point.y);
      await p.mouse.move(point.x,point.y);
      if(engine==="webkit")await p.keyboard.press("PageDown");
      else await p.mouse.wheel(0,220);
    }
    await p.waitForFunction(()=>window.scrollY>30);
    await idle(p);
    return "390px "+(engine==="chromium"?"touch":engine==="webkit"?"tap+PageDown":"tap+wheel");
  },mobile);

  // Numeric indices are intentionally hidden at phone widths.
  await group(b,"投影節點編號不分行",async p=>{
    await gotoTeacher(p);
    const nodes=await p.locator(".moment-index").evaluateAll(async labels=>{
      await document.fonts.ready;
      return labels.map(el=>{
        const text=document.createRange();text.selectNodeContents(el);
        return [el.textContent,[...text.getClientRects()].filter(r=>r.width>0&&r.height>0).length];
      });
    });
    assert.deepEqual(nodes.map(row=>row[0]),["01","02","03","04"]);
    assert(nodes.every(row=>row[1]===1),"文字各占行數 "+JSON.stringify(nodes));
    return "1024px 01–04";
  },wide);

  await group(b,"目錄返回原實驗",async p=>{
    await go(p,"#home","#hero-browse");
    await tap(p,"#hero-browse");
    await tap(p,"#catalog-modules .catalog-tab",11);
    const tile='#catalog-panel .catalog-exp[href="#photoelectric"]', link=p.locator(tile);
    await link.waitFor();
    await link.evaluate(a=>a.scrollIntoView({behavior:"instant",block:"center"}));
    await turn(p);
    const where=()=>link.evaluate(a=>({y:Math.round(a.getBoundingClientRect().top),scroll:Math.round(window.scrollY),focus:document.activeElement.className}));
    const before=await where();
    assert(before.scroll>150,"測試未真正離開首頁頂端");
    await link.tap();await p.locator(sim("photoelectric")+" .path-step").first().waitFor();
    await p.goBack();
    await link.waitFor();await turn(p);await p.waitForTimeout(380);
    const after=await where();
    // The first experiment and the “start here” shortcut share a URL.
    // Restoring by hash alone scrolls to the wrong entry and loses focus.
    assert(after.scroll>100&&Math.abs(before.y-after.y)<=6&&await link.evaluate(a=>document.activeElement===a),
      "原題 y "+before.y+"→"+after.y+"，焦點 "+(after.focus||"無"));
    return "y "+before.y+"→"+after.y;
  });

  await group(b,"對照按返回保留教學節點",async p=>{
    await gotoTeacher(p);
    const state=()=>p.evaluate(()=>{
      const root=document.getElementById("sim-root");
      return [location.hash,root?.dataset.simId, root?._teacherMoments?.index,
        root?.querySelector(".sim-readouts")?.innerText,
        root?.querySelector(".moments-note")?.innerText];
    });
    const before=await state();
    await tap(p,"#stage-pair");
    const overlay=p.locator(".frame-lens[open].show-both");
    await overlay.waitFor({timeout:13000});
    await overlay.locator(".frame-wipe img").evaluateAll(async list=>Promise.all(list.map(im=>im.decode())));
    await p.goBack();
    await p.locator(".frame-lens[open], dialog.lesson[open]").first().waitFor({state:"hidden"});
    await turn(p);await p.waitForTimeout(160);
    const after=await state();
    assert.equal(after[0],before[0],"返回後變成 "+(after[0]||"首頁"));
    assert.deepEqual(after,before,"關閉對照後實驗、讀數或節點改變");
    return "#photoelectric?teach=2";
  });

  await group(b,"自學投影後回原步驟",async p=>{
    await jumpStudent(p,"photoelectric","try");
    const setup=()=>p.evaluate(()=>window.PhysicsLab.share.snapshot());
    const start=await setup();
    await tap(p,".path-end");
    await turn(p);
    const expected=await setup();
    assert.notEqual(expected,start,"進入投影前應先改動一次實驗");
    const original=new URL(p.url()).hash;
    await tap(p,"#exp-present");await p.locator(".moment-jump").first().waitFor();
    await tap(p,".moment-jump",1);
    await p.waitForFunction(()=>document.getElementById("sim-root")?._teacherMoments?.index===1);
    await tap(p,"#stage-exit");
    await p.waitForFunction(()=>!document.body.classList.contains("stage-only"));
    await turn(p);await p.waitForTimeout(220);
    const after=new URL(p.url()).hash;
    assert.equal(after,original,"離開落在 "+(after||"首頁")+"，原本 "+original);
    await p.locator(sim("photoelectric")+'[data-step="try"] .path-step').first().waitFor();
    await turn(p);
    assert.equal(await setup(),expected,"離開投影後學生的頻率遺失");
    return original+" 設定保留";
  });
}
(async()=>{
  const b=await playwright[engine].launch({args:engine==="chromium"?["--renderer-process-limit=1"]:[]});
  try {await run(b);} finally {await b.close();}
  console.log(pass+" passed, "+fail+" failed");
  if(fail)process.exitCode=1;
})().catch(e=>{console.error(e);process.exitCode=1;});
