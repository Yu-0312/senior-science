/* node tools/inquiry-ideas-check.js http://127.0.0.1:8040/ja/ webkit --width=320
   Real controls only. A new context keeps the test separate from user notes. */
"use strict";
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const [site,engine="chromium",...flags]=process.argv.slice(2);
const opt=(name,fallback)=>flags.find(a=>a.startsWith("--"+name+"="))?.split("=")[1]||fallback;
const width=+opt("width",390),shots=opt("shots"),view=opt("view","2d");
const address=new URL("missions.html?view="+view,site).href;
const original='α <img src=x onerror="alert(1)"> & "</textarea>"';
const discovery="β <script>throw 1</script> & matching #3";
const id="uniform-accel",to="chase-and-meet",from="/from-"+id;
async function run(browser){
  const context=await browser.newContext({viewport:{width,height:width<=320?680:850},
    hasTouch:width<=500,isMobile:engine!=="firefox"&&width<=500,colorScheme:opt("theme","light"),
    serviceWorkers:"block",acceptDownloads:true,reducedMotion:"reduce"});
  if(site.startsWith("file:"))await context.setOffline(true);
  const p=await context.newPage(),errors=[];
  p.setDefaultTimeout(9000);
  p.on("pageerror",e=>errors.push(e.message));
  const q=s=>p.locator(s),action=k=>q('[data-action="'+k+'"]'),go=k=>action(k).click();
  const stored=key=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
  const text=async()=>decodeURIComponent(await q(".log [download]").getAttribute("href"));
  const form=q(".idea-panel"),field=form.locator("textarea");
  const verifyLayout=async name=>{
    const issues=await p.evaluate(()=>{
      const nodes=[document.documentElement,...document.querySelectorAll(".idea-box,.idea-body,.idea-samples,.idea-next,.inquiry-paper")];
      return nodes.filter(n=>n.clientWidth&&n.scrollWidth>n.clientWidth+1).map(n=>[n.className,n.clientWidth,n.scrollWidth]);
    });
    assert.deepEqual(issues,[],name+" overflows");
    if(shots){
      fs.mkdirSync(shots,{recursive:true});
      await p.screenshot({path:path.join(shots,name+".png")});
    }
  };
  async function visit(hash){
    await p.goto(address+"#"+hash,{waitUntil:"domcontentloaded"});
    await p.waitForFunction(h=>{
      const [id]=h.split("/"),K=window.ProbeLab;
      if(!K||!document.querySelector(".idea-panel"))return false;
      const source=h.includes("/from-")?h.split("/from-")[1]:id;
      return document.querySelector(".idea-question")?.textContent===K.inquiry.question(K.cases.get(id),source)?.ask;
    },hash);
  }
  const keys=id=>p.evaluate(id=>{
    const K=ProbeLab,m=K.cases.get(id);
    return {board:K.inquiry.key(m),classic:K.storeKey(m,false),free:K.storeKey(m,true),...K.inquiry.paths.get(id)};
  },id);
  async function journal(teacher){
    await go("inquiry-paper");
    const dialog=q("dialog.inquiry-paper[open]");
    await dialog.waitFor();
    assert.equal(await dialog.locator("textarea").count(),teacher?0:1);
    assert.equal(await dialog.locator(".thought").count(),1);
    const contrast=await dialog.locator(".inquiry-paper-bar .chip").evaluateAll(nodes=>{
      const luminance=s=>s.match(/[\d.]+/g).slice(0,3).reduce((sum,ch,i)=>{
        const c=Number(ch)/255;
        return sum+[.2126,.7152,.0722][i]*(c<=.04045?c/12.92:((c+.055)/1.055)**2.4);
      },0);
      return nodes.map(el=>{
        const style=getComputedStyle(el),fg=luminance(style.color),bg=luminance(style.backgroundColor);
        return (Math.max(fg,bg)+.05)/(Math.min(fg,bg)+.05);
      });
    });
    assert(contrast.length===3&&contrast.every(r=>r>=4.5),"journal toolbar contrast "+contrast);
    await verifyLayout(teacher?"worksheet":"journal");
    const [d]=await Promise.all([p.waitForEvent("download"),dialog.locator("a[download]").click()]);
    const html=Buffer.concat(await (await d.createReadStream()).toArray()).toString();
    assert(html.includes("Content-Security-Policy")&&!/<script|<textarea|<img|<iframe|:board-v1/i.test(html));
    const doc=await context.newPage(),requests=[];
    doc.on("request",r=>requests.push(r.url()));
    await doc.setContent(html,{waitUntil:"load"});
    assert.deepEqual(requests,[]);
    assert.equal(await doc.locator(".further").count(),1);
    assert.deepEqual(await doc.locator(".thought .copy").allTextContents(),teacher?[]:[original,discovery]);
    if(teacher){
      assert(!html.includes("α ")&&!html.includes("β ")&&!html.includes("matching #3"));
      if(engine==="chromium"){
        const pdf=await doc.pdf({preferCSSPageSize:true,printBackground:true});
        assert.equal(pdf.toString("latin1").match(/\/Type\s*\/Page\b/g)?.length,1,"teacher worksheet should fit A4");
      }
    }
    await doc.close();
    await go("journal-close");await dialog.waitFor({state:"detached"});
  }
  await visit(id+"/challenge/board");
  const here=await keys(id);
  if(view==="3d")await q(".meter-face .viewport canvas").waitFor({timeout:16000});
  await verifyLayout("before");
  assert(await q(".idea-file").isHidden());
  await action("idea-toggle").focus();
  await p.keyboard.press("Space");
  await field.fill(original);
  await p.keyboard.press("Escape");
  assert(!await form.evaluate(n=>n.open));
  assert((await text()).includes(original));
  assert.deepEqual((await stored(here.board)).rows,[]);
  await p.reload({waitUntil:"domcontentloaded"});
  await go("idea-toggle");assert.equal(await field.inputValue(),original);
  await go("axis-x-3");await go("measure");await go("idea-recall");
  assert.equal(await form.locator(".idea-original p").textContent(),original);
  assert.equal(await form.locator(".observed").count(),0);
  assert.equal(await action("idea-before").count(),0);
  await field.fill(discovery);
  for(const i of [0,2]){
    await go("axis-x-"+i);await go("measure");
  }
  await go("idea-recall");
  assert.deepEqual(await form.locator(".observed small").allTextContents(),["#2","#3"]);
  assert.equal(await field.inputValue(),discovery);
  assert.equal(await q(".idea-next").count(),0);
  assert((await text()).includes(discovery));
  await verifyLayout("compare");
  await go("inquiry-open");await go("inquiry-check");
  assert.equal(await q(".idea-next").count(),0);
  // Use the live grading model to find a valid drawing, then move its
  // keyboard controls. No answer, grade or reading is planted in storage.
  await p.evaluate(({id,key})=>{
    const K=ProbeLab,B=K.inquiry,m=K.cases.get(id),s=JSON.parse(localStorage.getItem(key));
    const {plan}=B.open(m,s.v,s.rows),a=B.start(plan);
    const n=plan.axes.reduce((u,t)=>u*(t.last+1),1);
    for(let i=0;i<n;i++){
      let z=i;
      plan.axes.forEach(({last},j)=>{a[j]=z%(last+1);z=Math.floor(z/(last+1));});
      if(!plan.judge(a).ok)continue;
      a.forEach((k,j)=>{
        const r=document.querySelector('[data-action=inquiry-axis-'+j+']');
        r.value=k;r.dispatchEvent(new Event("input",{bubbles:true}));
      });
      return;
    }
    throw Error("No valid drawing");
  },{id,key:here.board});
  await go("inquiry-check");
  const saved=await stored(here.board);
  assert(saved.done);assert.deepEqual(saved.thoughts,[{source:id,before:original,after:discovery}]);
  await journal(false);
  await go("inquiry-screen");
  assert.equal(await q(".inquiry-rail .idea-next").count(),1);
  await go("idea-toggle");await field.focus();
  await p.keyboard.press("Escape");
  assert.equal(await q(".inquiry-stage[open]").count(),1);
  assert(!await form.evaluate(n=>n.open));
  await p.keyboard.press("Escape");
  await q(".idea-next").scrollIntoViewIfNeeded();
  await verifyLayout("further");
  await q(".idea-next").click();
  await q(".idea-select").waitFor({state:"attached"});
  assert.equal(new URL(p.url()).hash,"#"+to+"/challenge/board"+from);
  assert.equal(await q(".idea-question").textContent(),here.bridge);
  const next=await keys(to);
  await go("idea-toggle");await field.fill("link answer");
  assert((await q(".idea-select").boundingBox()).height>=44,"native selector shrank below a touch target");
  await q(".idea-select").selectOption(to);
  assert.equal(await q(".idea-question").textContent(),next.predict);
  assert.equal(await field.inputValue(),"");
  await field.fill("own answer");
  await q(".idea-select").selectOption(id);
  assert.equal(await field.inputValue(),"link answer");
  const second=await context.newPage();
  await second.goto(p.url(),{waitUntil:"domcontentloaded"});
  await second.locator(".idea-line").click();
  const other=second.locator(".idea-write textarea");
  assert.equal(await other.inputValue(),"link answer");
  await other.fill("saved in second tab");
  await field.fill("stale local edit");
  assert(await q(".conflict").isVisible());
  assert(await q(".idea-status.unsaved").isVisible());
  assert((await text()).includes("stale local edit"));
  const peer=await stored(next.board);
  assert.equal(peer.thoughts.find(t=>t.source===id).before,"saved in second tab");
  assert.equal(peer.thoughts.find(t=>t.source===to).before,"own answer");
  await second.close();await go("reload");await go("idea-toggle");
  assert.equal(await field.inputValue(),"saved in second tab");
  await q("#language").click();
  await go("idea-toggle");assert.equal(await field.inputValue(),"saved in second tab");
  assert.notEqual(await q(".idea-question").textContent(),here.bridge);
  await visit(id+"/teach/board/3");
  assert.equal(await form.locator("textarea").count(),0);
  assert(!(await p.locator("body").textContent()).includes("matching #3"));
  await journal(true);assert.deepEqual(await stored(here.board),saved);
  await q(".idea-next").click();
  await q(".inquiry-nodes a").last().click();
  await q(".inquiry-verify").waitFor();
  assert.equal(new URL(p.url()).hash,"#"+to+"/teach/board/3"+from);
  assert.equal(await q(".idea-question").textContent(),here.bridge);
  assert(!(await p.locator("body").textContent()).includes("saved in second tab"));
  await go("inquiry-share");
  const urls=await q(".inquiry-copy input").evaluateAll(ns=>ns.map(n=>new URL(n.value).hash));
  assert.deepEqual(urls,["#"+to+"/challenge/board"+from,"#"+to+"/teach/board/3"+from]);
  await go("close-inquiry-share");assert.deepEqual(await stored(next.board),peer);
  await visit("freefall/try");
  const fall=await keys("freefall");
  await go("idea-toggle");await field.fill("free only");
  await go("axis-v-1");
  assert.equal((await stored(fall.free)).thoughts[0].before,"free only");
  await go("measure");await go("axis-v-0");
  await go("idea-toggle");await field.fill("new sample");
  await go("recover-variant");
  assert.equal((await stored(fall.free)).thoughts[0].before,"free only");
  await go("recover-variant");
  assert.equal((await stored(fall.free)).thoughts[0].before,"new sample");
  await go("recover-variant");
  assert.equal((await stored(fall.free)).rows.length,1);
  await go("axis-v-2");
  assert.equal((await stored(fall.free)).thoughts[0].before,"new sample");
  await go("recover-variant");
  await visit("freefall/challenge/board");
  assert.equal(await q(".meter.target .digit").textContent(),"?");
  assert.equal(await action("inquiry-reuse").count(),0);
  assert.equal((await stored(fall.board)).thoughts,undefined);
  await visit("pendulum/try");
  const swing=await keys("pendulum");
  const pair=await p.evaluate(()=>[40,90].map(length=>ProbeLab.cases.get("pendulum").xs.findIndex(item=>item.n===length)));
  await go("idea-toggle");await field.fill("travel with these readings");
  for(const i of pair){await go("axis-x-"+i);await go("measure");}
  await q(".proceed").click();await action("inquiry-back").waitFor();
  assert.equal((await stored(swing.board)).thoughts[0].before,"travel with these readings");
  await visit("pendulum/challenge");
  await go("idea-toggle");await field.fill("separate classic note");
  assert.equal((await stored(swing.classic)).thoughts[0].before,"separate classic note");
  assert.equal((await stored(swing.board)).thoughts[0].before,"travel with these readings");
  for(const i of pair){await go("axis-x-"+i);await go("measure");}
  await go("verify");await q(".idea-next").waitFor();
  assert((await stored(swing.classic)).done);
  assert.equal(await q(".idea-next").getAttribute("href"),"#spring/challenge/board/from-pendulum");
  // A read-only browser must preserve the student's work in this tab and
  // keep the download available, without pretending it saved to the disk.
  const limited=await context.newPage();
  await limited.addInitScript(()=>{Storage.prototype.setItem=()=>{throw new DOMException("Full","QuotaExceededError");};});
  const first=address+"#ticker-tape/challenge/board";
  await limited.goto(first,{waitUntil:"domcontentloaded"});
  await limited.locator(".idea-line").click();
  await limited.locator(".idea-write textarea").fill("temporary note");
  assert(await limited.locator(".idea-status.unsaved").isVisible());
  const draft=limited.locator(".idea-file");
  assert(decodeURIComponent(await draft.getAttribute("href")).includes("temporary note"));
  await limited.goto(address+"#pendulum/teach/board/1");
  await limited.locator(".inquiry-nodes").waitFor();
  await limited.goto(first);await limited.locator(".idea-line").click();
  assert.equal(await limited.locator(".idea-write textarea").inputValue(),"temporary note");
  await limited.close();
  assert.deepEqual(errors,[]);
  console.log("PASS",width,view,engine,address,"predictions, language, conflicts, guided handoff, exports, privacy and reuse");
  await context.close();
}
async function main(){
  const browser=await require("playwright")[engine].launch({channel:opt("channel")});
  try{await run(browser);}finally{await browser.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
