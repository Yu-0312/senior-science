// node tools/studio-pair-check.js URL chromium [--width=320] [--count=226]
// Uses a private context. The page may be either site's missions.html.
"use strict";
const assert=require("node:assert/strict");
async function check(page,site,width,count=11,start=0){
  assert(Number.isInteger(count)&&count>0&&Number.isInteger(start)&&start>=0&&start+count<=226);
  const url=new URL("missions.html",site),errors=[];
  const onError=e=>errors.push(e.message);
  page.on("pageerror",onError);
  const action=k=>page.locator('[data-action="'+k+'"]');
  const first=action("predict-node"),second=action("compare-nodes");
  const goto=(id,view="2d")=>page.goto(url.href+"?view="+view+"#"+id,{waitUntil:"domcontentloaded"});
  await page.setViewportSize({width,height:width<500?695:840});
  await goto("uniform-accel/demo");
  await first.waitFor();
  await page.evaluate(()=>document.fonts.ready);
  const {n,last}=await page.evaluate(async ({start,count})=>{
    const S=ProbeLab.studio,el=q=>document.querySelector(q),all=q=>[...document.querySelectorAll(q)];
    const hit=k=>el('[data-action="'+k+'"]').click();
    const visit=hash=>new Promise(resolve=>{
      if(location.hash==="#"+hash)return resolve();
      addEventListener("hashchange",()=>resolve(),{once:true});location.hash=hash;
    });
    const rect=q=>{const b=el(q).getBoundingClientRect();return [b.x,b.y,b.width,b.height]};
    const surface=svg=>[...svg.children].map(n=>[n.localName,n.textContent,...n.getAttributeNames().sort().map(k=>k+"="+n.getAttribute(k))]);
    const ids=ProbeLab.catalog.slice(start,start+count).map(([id])=>id);
    if(ids.length!==count)throw Error('Missing experiments');
    for(const id of ids){
      const test=(value,what)=>{if(!value)throw Error(id+" "+what)};
      const spec=S.labs.get(id),data=spec.evidence,t=S.timeline(spec),steps=S.history(spec,spec.example);
      test(data?.ask&&data.first!==data.second,"missing pair");
      const ref=[data.first,data.second].map(token=>{
        const index=t.seek(token).index,svg=document.createElementNS("http://www.w3.org/2000/svg","svg");
        const {reading}=S.frame(spec,steps[index].state,svg);
        return {token,index,reading,picture:surface(svg)};
      });
      const key="probe-studio-v3-"+id,saved=JSON.stringify({actions:spec.example.slice(0,1),proof:spec.example});
      localStorage.setItem(key,saved);
      await visit(id+"/demo");
      test(el(".observation>p").textContent===data.ask,"wrong prompt");
      test(el(".observation>p").hidden&&!el(".brief").hidden,"mixed normal goal and prediction");
      const button=".observation-options button:last-child",before=rect(button);
      test(before[3]>=44&&rect(".observation-options button")[3]>=44,"undersized cue");
      for(const j of [0,1,0]){
        const {token,index,reading}=ref[j];
        hit(j?"compare-nodes":"predict-node");
        const expected="#"+id+"/demo/"+token,where=rect(button);
        test(location.hash===expected&&el("#language").hash===expected,"chapter link "+location.hash+" / "+expected);
        test(+el(".nodes [aria-pressed=true]").dataset.node===index,"program node");
        test(el("#studio-reading").textContent===reading,"wrong dial");
        test(before.every((v,i)=>Math.abs(v-where[i])<1),"moving target "+before+" / "+where);
        test(document.documentElement.scrollWidth<=innerWidth+1,"page overflow");
        test(el(".paired").open===!!j,"pair toggle");
        test(!el(".observation>p").hidden,"no prediction question");
        if(!j){
          test(!el(".observation .paired")&&!el(".solved"),"early solution");
          test(el(".brief").hidden&&el(".observation-reading").textContent===reading,"goal revealed the answer");
          test(el(".observation").scrollWidth<=el(".observation").clientWidth+1,"baseline overflow");
          test(!el("#live").textContent.includes(ref[1].reading)||reading.includes(ref[1].reading),"early live result");
          continue;
        }
        const cells=all(".observation .pair-grid>div");
        test(cells.length===2&&Math.abs(cells[0].getBoundingClientRect().top-cells[1].getBoundingClientRect().top)<1,"side by side");
        cells.forEach((cell,k)=>{
          test(cell.querySelector(".pair-reading").textContent===ref[k].reading,"wrong reading "+k);
          test(JSON.stringify(surface(cell.querySelector("svg")))===JSON.stringify(ref[k].picture),"wrong drawing "+k);
          test(cell.scrollWidth<=cell.clientWidth+1,"cell overflow");
          test(el("#live").textContent.includes(ref[k].reading),"missing announcement");
        });
        if(ref[0].index)test(el('[data-action="compare-'+ref[0].index+'"]').getAttribute("aria-pressed")==="true","not pinned");
      }
      hit("observation-goal");
      test(!el(".brief").hidden&&document.activeElement===el(".brief")&&el(".observation>p").hidden,"lost stage goal");
      test(+el(".nodes [aria-pressed=true]").dataset.node===ref[0].index,"goal moved sample");
      test(localStorage.getItem(key)===saved,"demonstration changed progress");
    }
    return {n:ids.length,last:ids.at(-1)};
  },{start,count});
  await first.focus();await page.keyboard.press("Enter");
  // macOS WebKit's default Tab stops at form fields. Option-Tab includes buttons.
  const tab=process.platform==="darwin"&&page.context().browser().browserType().name()==="webkit"?"Alt+Tab":"Tab";
  await page.keyboard.press(tab);
  assert(await second.evaluate(b=>document.activeElement===b));
  await page.keyboard.press("Space");
  assert(await page.locator(".observation .paired[open]").isVisible());
  await action("share").click();
  const link=new URL(await page.locator(".studio-share input").inputValue());
  assert.equal(link.hash,"#"+last+"/studio");assert.equal(link.search,"");
  await action("close-share").click();
  await action("choose-node").click();await action("jump-0").click();
  assert.equal(await page.locator(".paired[open]").count(),0);
  await action("next-node").click();
  assert.equal(await page.locator(".nodes [aria-pressed=true]").getAttribute("data-node"),"1");
  // The final action is a real exposure, not an injected score.
  const record=()=>page.evaluate(()=>ProbeLab.studio.raw("freefall"));
  await page.evaluate(()=>{
    const spec=ProbeLab.studio.labs.get("freefall"),actions=spec.example.slice(0,-1);
    localStorage.setItem("probe-studio-v3-freefall",JSON.stringify({actions,proof:actions}));
  });
  await goto("freefall/studio");
  const expose=page.locator('[data-tool="expose"]'),invite=page.locator(".observation-invite");
  await expose.waitFor();
  assert.equal(await invite.count(),0);assert.equal(await first.count(),0);
  await expose.click();
  const saved=await record();assert(JSON.parse(saved).proof);
  const href=await invite.getAttribute("href");
  assert.equal(href,await page.evaluate(()=>"#freefall/demo/"+ProbeLab.studio.labs.get("freefall").evidence.first));
  await invite.click();await first.waitFor();
  assert.equal(new URL(page.url()).hash,href);assert.equal(await page.locator(".paired[open]").count(),0);
  assert(await page.locator(".observation-baseline").isVisible());
  assert(!await page.locator(".brief").isVisible());
  await second.click();assert(await page.locator(".observation .paired[open]").isVisible());
  await action("undo").click();assert(await action("copy-node").isDisabled());
  assert.equal(await record(),saved);
  await goto("freefall/studio");await invite.waitFor();assert.equal(await record(),saved);
  await action("proof").click();assert(!await invite.isVisible());
  await action("leave").click();assert(await invite.isVisible());
  page.off("pageerror",onError);
  assert.deepEqual(errors,[]);
  return n;
}
module.exports=check;
if(require.main===module)(async()=>{
  const [site="http://127.0.0.1:49455/",engine="chromium",arg="--width=320",amount="--count=226"]=process.argv.slice(2);
  const browser=await require("playwright")[engine].launch();
  try{
    // A class of 24 uses 72 synchronous node jumps. A single tab with
    // all 678 would trigger WebKit's History API rate limit. Use fresh
    // contexts and still check every URL and both diagrams for every lab.
    const total=+amount.split("=")[1],batch=engine==="webkit"?24:total;
    assert(Number.isInteger(total)&&total>0&&total<=226);
    let n=0;
    for(let start=0;start<total;start+=batch){
      const p=await browser.newPage({serviceWorkers:"block",reducedMotion:"reduce"});
      p.setDefaultTimeout(20000);
      try{n+=await check(p,site,+arg.split("=")[1],Math.min(batch,total-start),start);}
      finally{await p.context().close();}
    }
    assert.equal(n,total);
    console.log("PASS",engine,site,arg,n,"pairs, QR, keyboard, validated student proof");
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
