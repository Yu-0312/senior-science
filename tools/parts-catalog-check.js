// Usage node tools/parts-catalog-check.js [site] [chromium|webkit|firefox] [--tiny]
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs");
const site=new URL("missions.html",process.argv[2]||"http://127.0.0.1:49455/");
const engine=process.argv[3]||"chromium",dir=process.env.ATLAS_SHOTS;
const tiny=process.argv.includes("--tiny");
async function check(b){
  const ctx=await b.newContext({viewport:{width:tiny?320:1280,height:tiny?716:804},hasTouch:tiny,isMobile:tiny&&engine!=="firefox",
    serviceWorkers:"block",reducedMotion:"reduce"});
  if(site.protocol==="file:")await ctx.setOffline(true);
  const p=await ctx.newPage(),errors=[];
  if(dir)fs.mkdirSync(dir,{recursive:true});
  const q=s=>p.locator(s),click=async s=>q(s)[tiny?"tap":"click"](),shot=async n=>{if(dir)await p.screenshot({path:dir+"/"+n+".png"});};
  p.setDefaultTimeout(12000);p.on("pageerror",e=>errors.push(e.message));
  try{
    await p.goto(site.href+"#list");
    await click('.switcher a[href="#parts"]');
    await q(".atlas-pins").first().waitFor();
    const ja=await p.evaluate(()=>document.documentElement.lang==="ja");
    const target="#pendulum/parts/3",pin='.atlas-pins a[href="'+target+'"]';
    const totals=await p.evaluate(()=>{
      const S=ProbeLab.studio;
      const pins=[...document.querySelectorAll(".atlas-pins a")];
      const mismatched=pins.filter(e=>{
        const [id,,i]=e.hash.slice(1).split("/");
        return e.querySelector("span").textContent!==S.partCaptions.get(id)?.[Number(i)-1];
      });
      return [document.querySelectorAll(".atlas .specimen").length,pins.length,new Set(pins.map(e=>e.hash)).size,mismatched.length];
    });
    assert.deepEqual(totals,[226,797,797,0]);
    const widths=tiny?[320,360,390,412]:[768,901,960,1024,1121,1180,1241,1280,1440];
    for(const width of widths){
      await p.setViewportSize({width,height:tiny?716:804});
      const errors=await p.evaluate(()=>{
        const nodes=document.querySelectorAll(".shelf,.intro,.atlas .specimen,.atlas-pins a");
        return [document.documentElement.scrollWidth-innerWidth,...Array.from(nodes,n=>n.scrollWidth-n.clientWidth)].filter(d=>d>1);
      });
      assert.equal(errors.length,0,"overflow at "+width);
    }
    await shot("list");
    const search=q(".atlas-tools input");
    await search.fill("not-a-valid-part");
    assert.equal(await q(".atlas-pins a").count(),0);
    await search.fill(ja?"振り子 光を遮る":"單擺 光束");
    await q(pin).waitFor();
    await shot("hit");
    await click(pin);
    await q('.parts-view[data-id="pendulum"] .volume[data-ready=true]').waitFor();
    const selected=()=>q(".parts-copy h2").innerText();
    const label=await p.evaluate(()=>ProbeLab.studio.partCaptions.get("pendulum")[2]);
    assert.equal(await selected(),label);
    await click('[data-action="share-part"]');
    await q("dialog[open] svg").waitFor();
    const share=await q("dialog input").inputValue();
    assert.equal(share,"https://senior-science.vercel.app/"+(ja?"ja/":"")+"missions.html"+target);
    if(dir)await q(".studio-code").screenshot({path:dir+"/qr.png"});
    await shot("share");
    await p.keyboard.press("Escape");
    await q("dialog").waitFor({state:"detached"});
    assert.ok(await q('[data-action="share-part"]').evaluate(e=>e===document.activeElement));
    await click('[data-action="select-1"]');
    if(site.protocol!=="file:"){
      assert.equal(new URL(p.url()).hash,"#pendulum/parts/2");
      assert.equal(await q("#language").evaluate(a=>a.hash),"#pendulum/parts/2");
    }
    await click('[data-action="locate-parts"]');
    assert.ok(await q('[data-action="share-part"]').isHidden());
    await p.goBack();
    await q(pin).waitFor();
    await p.waitForFunction(s=>document.activeElement===document.querySelector(s),pin);
    await p.goto(site.href+"#pendulum/parts/-200");
    await q(".volume[data-ready=true]").waitFor();
    assert.equal(await selected(),await p.evaluate(()=>ProbeLab.studio.partCaptions.get("pendulum")[0]));
    assert.deepEqual(errors,[]);
    console.log(JSON.stringify({site:site.href,engine,totals,widths,share}));
  }catch(e){await shot("error");console.error(p.url(),errors.slice(0,4));throw e;}
  finally{await ctx.close();}
}
(async()=>{
  const b=await require("playwright")[engine].launch(engine==="chromium"?{args:["--disable-webgl"]}:{});
  try{await check(b);}finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
