// Share one practice prompt between independent profiles. No clipboard access.
"use strict";
const assert=require("node:assert/strict");
const base=new URL(process.argv[2]||"http://127.0.0.1:49455/");
const engine=process.argv[3]||"chromium";
const dir=process.env.QUESTION_SHOTS;
async function test(browser){
  const errors=[];
  async function profile(second){
    const ctx=await browser.newContext({viewport:{width:second?320:1280,height:second?740:780},
      hasTouch:second,reducedMotion:"reduce",serviceWorkers:"block"});
    const p=await ctx.newPage();p.on("pageerror",err=>errors.push(err.message));p.setDefaultTimeout(12000);
    await p.addInitScript(second=>{
      if(localStorage.getItem("pl-seed"))return;
      localStorage.setItem("pl-seed",second?"739921":"534338");
      localStorage.setItem("pl-view3d","2d");
      if(!second)return;
      localStorage.setItem("pl-path-use-pendulum",JSON.stringify("pendulum-q2"));
      localStorage.setItem("pl-layout",JSON.stringify("all"));
    },second);
    return p;
  }
  const from=await profile(false),to=await profile(true);
  const current=".practice-item:not(.is-off)", nums=".practice-numeric:not(.is-off)";
  const active=p=>p.locator(".path-jump[aria-current=step]").textContent();
  const save=(p,name)=>dir?p.screenshot({path:dir+"/"+name+".png"}):null;
  const share=async p=>{
    await p.locator(".path-share-item").click();
    await p.locator(".share-qr svg").waitFor();
    const link=new URL(await p.locator(".share-link").inputValue());
    assert.equal(link.search,"");
    assert.equal(link.origin,base.origin);
    assert.match(link.hash,/^#pendulum\?step=use&q=(pendulum-(?:[qwm]\d+|num)|exam|challenge)(&seed=\d+)?$/);
    await p.keyboard.press("Escape");
    return link;
  };
  const expectItem=async(p,url,selector)=>{
    await p.goto(url.href);
    await p.locator(selector).first().waitFor();
    await p.locator(".path-share-item").waitFor();
    assert.equal(await p.locator("#sim-root").getAttribute("data-step"),"use");
    assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  };
  try{
    await from.goto(new URL("index.html#pendulum?step=use",base).href);
    await from.locator(".path-share-item").waitFor();
    const indices=await from.evaluate(()=>Array.from(document.querySelectorAll(".practice-item")).map(n=>n.dataset.practiceId));
    const offset=await from.locator(".path-use .sim-challenge,.path-use .sim-puzzle").count()?1:0;
    console.log("Practice items",indices,offset);
    const pick=async id=>from.locator(".path-jump").nth(indices.indexOf(id)+offset).click();
    const id=indices.find(x=>/-[qw]0$/.test(x));
    assert(id);
    await pick(id);
    const prompt=from.locator(current+" .practice-question");
    const question=await prompt.textContent();
    await from.locator(current+" .practice-option").first().click();
    const link=await share(from);
    await expectItem(to,link,current);
    assert.equal(await active(to),await active(from));
    assert.equal(await to.locator(current+" .practice-question").textContent(),question);
    assert.equal(await to.locator(current+" .practice-option:disabled").count(),0);
    assert.equal(await to.evaluate(()=>localStorage.getItem("pl-practice-answers")),null);
    await save(to,"written");
    if(offset){
      await from.locator(".path-jump").first().click();
      const challenge=await share(from);
      await expectItem(to,challenge,".path-use :is(.sim-challenge,.sim-puzzle):not(.is-off)");
      assert.equal(await active(to),"1");
    }
    await pick("pendulum-num");
    await from.locator(nums+" input").first().fill("867.301");
    const numeric=await share(from);
    const variant=await from.locator(nums).getAttribute("data-practice-seed");
    assert(numeric.hash.endsWith("&seed="+variant));
    await expectItem(to,numeric,nums);
    assert((await to.locator(nums+" .practice-question").boundingBox()).y<600);
    assert.equal(await to.locator(nums).getAttribute("data-practice-seed"),variant);
    assert.equal(await to.locator(nums+" .practice-question").textContent(),await prompt.textContent());
    assert.equal(await to.locator(nums+" .numeric-input").inputValue(),"");
    assert.equal(await to.evaluate(()=>localStorage.getItem("pl-seed")),"739921");
    await save(to,"numeric");
    await to.locator(nums+" .practice-btn").last().click();
    await to.waitForFunction(v=>document.querySelector(".practice-numeric").dataset.practiceSeed!==v,variant);
    const next=await share(to);
    assert.notEqual(next.hash,numeric.hash);
    assert.equal(new URL(to.url()).hash,next.hash);
    await to.reload();
    await to.locator(nums).waitFor();
    assert.equal((await share(to)).hash,next.hash);
    await to.locator(".path-step").nth(1).click();
    assert(!to.url().includes("seed=")&&!to.url().includes("q="));
    await expectItem(to,new URL("#pendulum?step=use&q=pendulum-q912",link),".path-share-item");
    assert(!to.url().includes("q912"));
    assert.deepEqual(errors,[]);
    console.log("OK",engine,link.hash,numeric.hash,next.hash);
  }catch(e){
    await save(from,"sender");await save(to,"receiver");
    console.error(from.url(),to.url(),errors.slice(0,3));throw e;
  }
}
(async()=>{const b=await require("playwright")[engine].launch();try{await test(b);}finally{await b.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
