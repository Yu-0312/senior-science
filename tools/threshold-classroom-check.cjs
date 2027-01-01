/* node tools/threshold-classroom-check.cjs [site] [chromium|webkit] [width] [output prefix] [height]
   Each lesson can be opened cold, before the teacher has walked the sequence. */
"use strict";
const assert=require("node:assert/strict");
const playwright=require("playwright");
const [base="http://127.0.0.1:49684/",engine="chromium",n="390",prefix,h]=process.argv.slice(2);
const site=new URL(base),width=+n;
const dark="#photoelectric?threshold=dark";
const ask=["meters","draw","zero","passes","rate","uv"];
const mode=["dark","dark","dark","trace","arrival","arrival"];
const link=i=>"#photoelectric?threshold="+mode[i]+"&teach=1&ask="+ask[i];
(async()=>{
  const browser=await playwright[engine].launch({timeout:90000});
  try{
    const page=await browser.newPage({viewport:{width,height:h?+h:width<500?830:880},hasTouch:true,
      colorScheme:engine==="webkit"?"dark":"light",reducedMotion:"reduce",serviceWorkers:"block"});
    page.setDefaultTimeout(25000);
    const errors=[];
    page.on("pageerror",e=>errors.push(e.message));
    page.on("console",m=>{if(m.type()==="warning"&&m.text().startsWith("Threshold"))errors.push(m.text());});
    await page.addInitScript(()=>{try{localStorage.setItem("pl-view3d","2d");}catch{}});
    const loc=s=>page.locator(s),th=id=>loc('[data-th="'+id+'"]');
    const secret="Learner-only-9ea85";
    const book=()=>page.evaluate(()=>localStorage.getItem("pl-threshold-v1"));
    const open=hash=>page.goto(new URL(hash,site).href,{waitUntil:"domcontentloaded"});
    const tap=id=>th(id).click();
    const shot=async name=>{
      const fits=await page.evaluate(()=>[document.documentElement,...document.querySelectorAll("dialog[open],.th-steps,.th-class-caption,.th-class-actions")].every(el=>el.scrollWidth<=el.clientWidth+1));
      assert(fits,name+" width");
      if(name==="before"||name==="after"){
        assert.equal(await loc(".th-stamp").getAttribute("data-reading"),name==="before"?"pending":"measured");
        const records=await loc(".th-stats .th-stat strong").allTextContents();
        assert.equal(records.at(-1),name==="before"?"—":"0","a blank meter is distinct from measured zero");
        if(width>=1200&&width<=1920&&page.viewportSize().height>=720){
          const boxes=await page.evaluate(()=>Array.from(document.querySelectorAll(".th-chalk,.th-stage .th-stats,.th-steps,.th-controls button:not([hidden])"),e=>{
            const {width,height,top,bottom}=e.getBoundingClientRect();
            return {what:e.className,top,bottom,width,height};
          }));
          assert(boxes.length>=4&&boxes.every(b=>b.top>=-1&&b.bottom<=page.viewportSize().height+1),"Keep the prediction and both readings on screen "+JSON.stringify(boxes));
        }
      }
      if(prefix)await page.screenshot({path:prefix+"-"+name+".png",animations:"disabled"});
    };
    // A real learner notebook coexists with these teacher demonstrations.
    await open(dark);
    await tap("report");
    await loc(".th-report textarea").fill(secret);
    await tap("close");
    const saved=await book();
    assert(saved?.includes(secret));
    await open(dark+"&ask=zero");
    await th("turn-map").waitFor();
    assert.equal(await loc(".th-steps").count(),0);
    assert.equal(await th("class-sheet").count(),0);
    await tap("switch");
    await tap("class-menu");
    await loc(".th-class-sheet[open]").waitFor();
    assert.equal(await loc(".th-card-link").count(),6);
    for(const [k,name] of ask.entries())assert.equal(await loc(".th-card-link").nth(k).getAttribute("href"),link(k),name);
    assert(!(await loc(".th-class-sheet").innerText()).includes(secret));
    await shot("worksheet");
    if(prefix&&engine==="chromium"){
      await page.emulateMedia({media:"print"});
      await page.pdf({path:prefix+".pdf",format:"A4",printBackground:true,margin:{top:"13mm",bottom:"13mm",left:"15mm",right:"15mm"}});
      await page.emulateMedia({media:"screen"});
    }
    const ready=async i=>{
      await loc('.th-steps [aria-current="step"][href="'+link(i)+'"]').waitFor();
      assert.equal(await loc(".th-step").count(),6);
      assert(await loc(".th-step .th-q-no").evaluateAll(nodes=>nodes.length===6&&nodes.every(n=>
        n.getBoundingClientRect().height<=parseFloat(getComputedStyle(n).lineHeight)+1)), "step numbers stay on one line");
      assert.equal(await book(),saved);
      assert(!(await loc("#threshold-view").innerText()).includes(secret));
    };
    await loc(".th-card-link").first().click();
    await ready(0);
    await tap("class-zero-fact");
    assert.equal(await th("class-zero-fact").getAttribute("aria-expanded"),"true");
    await tap("class-restart");
    assert.equal(await th("class-zero-fact").getAttribute("aria-expanded"),"false");
    await shot("meters");
    assert.equal(await th("pulse").count(),0);
    await tap("class-next");
    await ready(1);
    await tap("class-pencil");
    await th("turn-A").press("End");
    await tap("plate-B");
    await tap("test-turns");
    await loc(".th-chalk").waitFor();
    assert((await loc(".th-chalk").innerText()).includes("100%"));
    await shot("draw");
    await tap("class-next");
    await ready(2);
    assert((await loc(".th-chalk").innerText()).includes("100%"));
    assert.equal(await th("brake").count(),0);
    await shot("before");
    await page.goBack();
    await ready(1);
    assert((await loc(".th-chalk").innerText()).includes("100%"),"Back keeps teacher marks");
    await page.goForward();
    await ready(2);
    assert((await loc(".th-chalk").innerText()).includes("100%"),"Forward keeps teacher marks");
    await tap("pulse");
    await th("diagnose-A").waitFor();
    assert.equal(await loc(".th-prompt .th-instruction").count(),0,"remove the previous instruction once measured");
    await tap("replay-80");
    assert.equal(await th("replay-80").getAttribute("aria-pressed"),"true");
    assert.deepEqual((await loc(".th-stats .th-stat strong").allTextContents()).slice(-2),["0","0"]);
    assert((await loc(".th-chalk").innerText()).includes("100%"));
    await tap("replay-0");
    await tap("diagnose-B");
    assert(await loc(".th-status.warn").isVisible());
    await shot("after");
    await tap("diagnose-A");
    await ready(3);
    const time=th("clock");
    assert.equal(await time.inputValue(),"24");
    await time.evaluate(t=>{t.value=76;t.dispatchEvent(new Event("input"));t.dispatchEvent(new Event("change"));});
    await th("direction").waitFor();
    await shot("passes");
    await tap("direction");
    await tap("next-arrival");
    await ready(4);
    assert.equal(await th("flash-ultraviolet").count(),0);
    await tap("flash-bright");
    await tap("flash-blue");
    await shot("rate");
    await tap("class-next");
    await ready(5);
    assert.equal(await th("flash-bright").count(),0);
    assert.equal(await th("shared").count(),0);
    assert(await th("flash-ultraviolet").isEnabled());
    await tap("flash-ultraviolet");
    await th("shared").waitFor();
    await shot("uv");
    await tap("class-sheet");
    assert.equal(await loc('.th-card-link[aria-current="step"]').getAttribute("href"),link(5));
    await loc(".th-card-link").nth(5).click();
    assert.equal(await th("shared").count(),0,"reselect resets a live demo");
    await tap("class-next");
    await ready(0);
    await tap("switch");
    await th("turn-map").waitFor();
    await open(link(2));
    await ready(2);
    assert.equal(await loc(".th-chalk").count(),0,"leaving the classroom clears its drawing");
    for(const i of [5,1,3,2,4,0]){
      await open(link(i));
      await page.reload({waitUntil:"domcontentloaded"});
      await ready(i);
      assert.equal(await loc(".th-chalk").count(),0,"links carry no class drawing");
      assert.equal(await th("shared").count(),0);
      await tap("report");
      assert(!(await loc(".th-report").innerText()).includes(secret));
      await tap("close");
    }
    await open(dark+"&teach=1&ask=uv");
    await th("turn-map").waitFor();
    assert.equal(await loc(".th-step").count(),0,"mode and question must agree");
    await tap("switch");
    await th("turn-map").waitFor();
    await tap("report");
    assert.equal(await loc(".th-report textarea").inputValue(),secret);
    assert.equal(await book(),saved);
    assert.deepEqual(errors,[]);
    console.log("PASS",site.href,engine,width,"6 standalone teacher prompts, 1× comparisons, replay, drawing, empty sheet, reset, privacy");
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
