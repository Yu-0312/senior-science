/* node tools/application-check.js http://localhost:8000/ chromium [--all] [--width=375]
   Classroom walkthrough with a disposable profile. Use a previously completed
   meter record, open each teacher example, then finish as the student. */
"use strict";
const assert=require("node:assert/strict");
const [base,engine="chromium",...opts]=process.argv.slice(2);
const width=Number(opts.find(s=>s.startsWith("--width="))?.slice(8))||375;
const all=opts.includes("--all");
const getPage=(file,hash)=>new URL(file+"#"+hash,base).href;
(async()=>{
  const browser=await require("playwright")[engine].launch({timeout:90000,
    args:engine==="chromium"?["--enable-unsafe-swiftshader"]:[]});
  try{
    const c=await browser.newContext({viewport:{width,height:850},reducedMotion:"reduce",
      colorScheme:width<500?"dark":"light",serviceWorkers:"block",hasTouch:width<600});
    const p=await c.newPage(),errors=[];
    p.on("pageerror",e=>errors.push(e.message));
    p.setDefaultTimeout(45000);
    await p.addInitScript(()=>{window.PhysicsLabNoAutoplay=true;localStorage.setItem("pl-view3d","2d");});
    await p.goto(getPage("missions.html?view=2d","list"),{waitUntil:"domcontentloaded"});
    const items=await p.evaluate(()=>{
      const K=ProbeLab,C=K.consequence;
      return Array.from(PhysicsApplicationIndex,([id,names])=>{
        const m=K.cases.get(id),s=C.demo(m,0),key=K.storeKey(m,false);
        const legacy={v:s.v,cursor:s.cursor,rows:s.rows,pick:s.pick,done:true};
        if(m.scenarios){
          const spec=m.scenarios[s.v];
          legacy.settings=spec.axes.reduce((list,a)=>list.flatMap(q=>a.steps.map((_,k)=>q.concat(k))),[[]])
            .find(q=>K.testPlan(spec,q).ok);
        }
        K.inquiry.write(m,legacy,id,"after","Student only "+id);
        if(!K.restore(m,legacy).done)throw Error(id+" legacy");
        const snapshot=JSON.stringify(legacy);
        localStorage.setItem(key,snapshot);
        return {id,names,key,snapshot,kind:m.kind};
      });
    });
    assert.equal(items.length,226);
    const cases=all?items:items.filter((s,i)=>s.id==="photoelectric"||s.id==="freefall"||
      items.findIndex(r=>r.kind===s.kind)===i||i===items.length-1);
    const expected=items.reduce((o,s)=>(o[s.key]=s.snapshot,o),{});
    const intro=".investigate-application";
    const checkWidth=async(parent,label)=>{
      const x=await parent.locator("body").evaluate(el=>[el.ownerDocument.documentElement.scrollWidth,el.ownerDocument.documentElement.clientWidth]);
      assert(x[0]<=x[1]+1,label+" overflow "+x);
    };
    let visits=0,legacy=0;
    const migrated=new Set();
    for(const {id,names,key,snapshot,kind} of cases){
      const pageUrl=getPage("index.html",id+"?teach=1");
      await p.goto(pageUrl,{waitUntil:"domcontentloaded"});
      await p.locator('#sim-root[data-sim-id="'+id+'"] .lesson-investigate').first().waitFor();
      await p.locator(".lesson-investigate").first().click();
      const group=p.locator(intro);
      await group.locator("a").first().waitFor();
      const data=await group.evaluate(async root=>{
        const img=root.querySelector("img");img.loading="eager";await img.decode();
        return {w:img.naturalWidth,h:img.naturalHeight,links:[...root.querySelectorAll("a")].map(a=>[a.hash,a.textContent]),
          fit:root.scrollWidth<=root.clientWidth+1};
      });
      assert(data.fit&&data.w===1600&&data.h===640,id+" art or width");
      assert.deepEqual(data.links.map(a=>a[0]),["/challenge","/teach/apply/1","/teach/apply/2","/teach/apply/3"].map(x=>"#"+id+x));
      assert(data.links.every((a,i)=>a[1].includes(names[i])),id+" labels");
      if(!await group.locator("details").evaluate(d=>d.open))await group.locator("summary").click();
      const first=visits/3%3;
      await group.locator("details a").nth(first).click();
      const frame=p.frameLocator(".instrument-frame");
      const action=a=>frame.locator('[data-action="'+a+'"]').first();
      const prompts=new Set();
      for(let n=0;n<3;n++){
        const r=(first+n)%3,hash="#"+id+"/teach/apply/"+(r+1);
        if(n)await frame.locator(".application-nodes a").nth(r).click();
        await frame.locator('.application-nodes [aria-current="step"][href*="'+hash+'"]').waitFor();
        await p.waitForFunction(hash=>document.querySelector(".instrument-out")?.hash===hash,hash);
        assert.equal(await frame.locator("h1").first().textContent(),names[0]);
        assert((await p.locator(".instrument-status").textContent()).includes(names[1+r]),id+" selected scene");
        await checkWidth(frame,id+" "+r);
        assert(await frame.locator(".inquiry-sources li").count()>=2,id+" evidence");
        assert((await frame.locator(".inquiry-board svg").count())>0,id+" second instrument");
        // Some experiments deliberately keep the brief and change the
        // instrument itself, e.g. four different measured pins.
        prompts.add(await frame.locator(".inquiry-board").evaluate(box=>
          [".inquiry-caption","#inquiry-ink","#inquiry-current"].map(s=>box.querySelector(s)?.textContent).join("|")));
        assert(!await action("inquiry-check").isDisabled(),id+" teacher was handed a solution");
        await action("inquiry-share").evaluate(a=>a.click());
        const share=frame.locator("dialog.inquiry-share[open]");
        await share.locator(".studio-code svg").waitFor();
        const links=await share.locator("input").evaluateAll(list=>list.map(t=>new URL(t.value).hash));
        assert.deepEqual(links,["#"+id+"/challenge",hash],id+" sharing");
        assert((await share.locator("h3").innerText()).includes(names[1+r]),id+" teacher caption");
        await action("close-inquiry-share").click();
        if(!n){
          await action("inquiry-paper").evaluate(a=>a.click());
          const sheet=frame.locator("dialog.inquiry-paper[open]");
          await sheet.locator(".pupil-code svg").waitFor();
          assert.equal(await sheet.locator("figure").count(),1,id+" worksheet");
          assert.equal(await sheet.locator("textarea").count(),0);
          assert(!(await sheet.innerText()).includes("Student only"),id+" leaked notes");
          await action("journal-close").click();
          await action("inquiry-check").click();
          assert(await frame.locator(".inquiry-result.warning").count(),id+" unchanged proposal passed");
        }
        assert.equal(await p.evaluate(k=>localStorage.getItem(k),key),snapshot,id+" changed in teacher mode");
        visits++;
      }
      assert.equal(prompts.size,3,id+" repeated prompt");
      await p.locator(".instrument-return").click();
      await p.waitForFunction(()=>!document.querySelector(".instrument-dialog[open]"));
      const [lesson,settings]=new URL(p.url()).hash.slice(1).split("?");
      assert.equal(lesson,id,id+" lost lesson");
      assert.equal(new URLSearchParams(settings).get("teach"),"1",id+" lost role");
      if(!all||legacy<3||!migrated.has(kind)){
        migrated.add(kind);
        await p.goto(getPage("index.html","home"),{waitUntil:"domcontentloaded"});
        await p.waitForFunction(()=>!document.body.classList.contains("stage-only"));
        await p.goto(getPage("index.html",id+"?step=try"),{waitUntil:"domcontentloaded"});
        await p.locator("#exp-investigate").click();
        await p.locator(intro+">a").click();
        await action("apply-record").click();
        await action("inquiry-check").waitFor();
        const s=await p.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
        assert(s.certified&&s.opened&&!s.done&&s.thoughts[0].after==="Student only "+id,id+" migration");
        assert.deepEqual(s.rows,JSON.parse(snapshot).rows,id+" lost observations");
        await p.locator(".instrument-return").click();
        await p.waitForFunction(()=>!document.querySelector(".instrument-dialog[open]"));
        expected[key]=JSON.stringify(s);legacy++;
      }
      if(visits%30===0)console.log("checked",visits,"nodes through",id);
      assert.deepEqual(errors,[]);
    }
    const actual=await p.evaluate(keys=>Object.fromEntries(keys.map(k=>[k,localStorage.getItem(k)])),Object.keys(expected));
    assert.deepEqual(Object.keys(expected).filter(k=>actual[k]!==expected[k]),[]);
    console.log("PASS",engine,base,width,cases.length,"applications",visits,"teacher links",legacy,"legacy notebooks");
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
