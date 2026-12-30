/* Run the working journal in a clean local browser profile. */
"use strict";
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const [site,engine="chromium",...flags]=process.argv.slice(2);
const opt=(name,d="")=>flags.find(a=>a.startsWith("--"+name+"="))?.split("=")[1]||d;
const width=+opt("width",390),output=opt("shots"),id=opt("id","uniform-accel");
const address=new URL("missions.html?view=2d",site).href;
const note='A > B <img src=x onerror="alert(7)"> & test \u03b1';
async function main(){
  const browser=await require("playwright")[engine].launch();
  try{
    const ctx=await browser.newContext({reducedMotion:"reduce",viewport:{width,height:800},serviceWorkers:"block",acceptDownloads:true});
    if(site.startsWith("file:"))await ctx.setOffline(true);
    const p=await ctx.newPage(),errors=[];
    p.on("pageerror",e=>errors.push(e.message));
    const button=k=>p.locator('[data-action="'+k+'"]');
    const click=k=>button(k).click({timeout:6000});
    const paper=p.locator("dialog.inquiry-paper[open]");
    const wait=()=>paper.waitFor({state:"visible",timeout:7000});
    async function visit(path){
      await p.goto(address+"#"+path,{waitUntil:"domcontentloaded"});
    }
    if(output)fs.mkdirSync(output,{recursive:true});
    async function capture(name){
      if(output){
        const f=path.join(output,name);
        await p.screenshot({path:f+".png"});
        if(engine==="chromium")await p.pdf({path:f+".pdf",preferCSSPageSize:true,printBackground:true});
      }
      const dimensions=await paper.evaluate(node=>[node.scrollWidth,node.clientWidth]);
      assert(dimensions[0]<=dimensions[1]+1,"journal overflow "+dimensions);
    }
    async function save(teacher){
      const [d]=await Promise.all([p.waitForEvent("download",{timeout:8000}),paper.locator("[download]").click()]);
      assert.equal(d.suggestedFilename(),id+(teacher?"-worksheet.html":"-record.html"));
      const buffer=await (await d.createReadStream()).toArray();
      const h=Buffer.concat(buffer).toString();
      assert(h.includes("Content-Security-Policy")&&!/<script|<textarea|<img|<iframe|localStorage|:board-v1/i.test(h));
      assert(!h.includes("journal-print"));
      const doc=await ctx.newPage(),network=[];
      doc.on("request",r=>network.push(r.url()));
      await doc.setContent(h,{waitUntil:"load"});
      assert.equal(await doc.locator("figure svg").count(),teacher?1:2);
      assert.equal(await doc.locator(".pupil").textContent(),teacher?"":note);
      assert.equal(await doc.locator(".pupil-code").count(),teacher?1:0);
      assert.deepEqual(network,[]);
      if(output){
        const f=path.join(output,teacher?"blank":"record");
        fs.writeFileSync(f+".html",h);
        if(engine==="chromium")await doc.pdf({path:f+".pdf",preferCSSPageSize:true});
      }
      await doc.close();
    }
    await visit(id+"/challenge/board");
    await button("measure").waitFor({timeout:16000});
    assert.equal(await button("inquiry-paper").count(),0);
    const data=await p.evaluate(id=>{
      const K=ProbeLab,B=K.inquiry,m=K.cases.get(id),key=B.key(m);
      const v=JSON.parse(localStorage.getItem(key)||"{}").v||0;
      return {key,rows:B.example(m,v).map(k=>{
        const {i,j}=K.read(m,v,k);
        return [i,K.two(m)?j:null];
      })};
    },id);
    for(const [i,j] of data.rows){
      await click("axis-x-"+i);
      if(j!=null)await click("axis-z-"+j);
      await click("measure");
    }
    await click("inquiry-open");
    await click("inquiry-check");
    assert.equal(await button("inquiry-paper").count(),0);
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
      throw Error("no proposal");
    },{id,key:data.key});
    await click("inquiry-check");
    await click("inquiry-screen");await click("inquiry-paper-large");await wait();
    await paper.locator("textarea").fill(note);
    await capture("open");
    await save(false);
    await click("journal-close");await paper.waitFor({state:"detached"});
    assert.equal(await p.locator("dialog.inquiry-stage[open]").count(),1);
    await p.reload({waitUntil:"domcontentloaded"});
    await click("inquiry-paper");await wait();
    assert.equal(await paper.locator("textarea").inputValue(),note);
    assert.equal(await paper.locator("figure").count(),2);
    const current=()=>p.evaluate(k=>localStorage.getItem(k),data.key);
    const previous=await current();
    assert(decodeURIComponent(await p.locator(".log [download]").getAttribute("href")).includes(note));
    const remote=JSON.stringify({...JSON.parse(previous),reason:"Newer note"});
    await p.evaluate(([k,item])=>localStorage.setItem(k,item),[data.key,remote]);
    await paper.locator("textarea").fill("Local correction");
    assert.equal(await current(),remote);
    assert.equal(await p.locator(".conflict").isVisible(),true);
    assert.equal(await paper.locator(".pupil").textContent(),"Local correction");
    await p.keyboard.press("Escape");await paper.waitFor({state:"detached"});
    await visit(id+"/teach/board/3");
    await click("inquiry-paper");await wait();
    await capture("teacher");
    assert.equal(await paper.locator("textarea").count(),0);
    await save(true);
    assert.equal(await current(),remote);
    await visit(id+"/try");
    await button("measure").waitFor({timeout:12000});
    assert.equal(await p.locator(".inquiry-paper").count(),0);
    assert.deepEqual(errors,[]);
    console.log("PASS",id,width,engine,address,"student journal, stale input protection, offline HTML, blank teacher sheet");
  }finally{await browser.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
