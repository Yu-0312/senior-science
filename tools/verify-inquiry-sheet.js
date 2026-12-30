/* Run from the normal study, challenge and projection entry points. */
"use strict";
const assert=require("node:assert/strict");
module.exports=async function verify(p,id,teacher,source){
  const path=new URL(p.url());
  const selector=teacher?".guide-boards a":".board-invite";
  const list=p.locator(selector+'[data-board-invite="'+id+'"]'),link=teacher?list.last():list.first();
  await link.waitFor();
  if(teacher)assert.equal(await list.count(),3);
  const hash="#"+id+(teacher?"/teach/board/3":"/challenge/board");
  assert.equal(new URL(await link.getAttribute("href"),path).hash,hash);
  if(path.protocol==="file:")return;
  const data=()=>p.evaluate(()=>[...Object.keys(localStorage)].sort().filter(s=>
    /^(duo2-|probe-studio-v3-|pl-path-|pl-lesson)/.test(s)).map(k=>[k,localStorage.getItem(k)]));
  const prior=await data();
  const clip=async label=>{
    if(process.env.INVITE_SHOTS)await p.screenshot({path:process.env.INVITE_SHOTS+"/"+source+"-"+label+".png"});
  };
  await link.scrollIntoViewIfNeeded();
  if(!teacher){
    await p.waitForFunction(id=>document.querySelector('.board-invite[data-board-invite="'+id+'"] img')?.naturalWidth===1600,id);
    assert(await link.evaluate((a,id)=>a.querySelector("strong").textContent===window.PhysicsInquiryIndex.get(id)[0],id));
    const position=await link.evaluate(a=>a.getBoundingClientRect().width);
    assert(position>180);
  }
  await clip("choice");
  await link.click();
  const dlg=p.locator(".instrument-dialog"),f=p.frameLocator(".instrument-frame");
  const item=k=>f.locator('[data-action="'+k+'"]');
  await f.locator("html.inside-lesson .investigating").waitFor();
  await p.waitForFunction(h=>document.querySelector(".instrument-out")?.hash===h,hash);
  const block=f.locator(".investigating");
  const boardKey=await block.evaluate((e,id)=>ProbeLab.inquiry.key(ProbeLab.cases.get(id)),id);
  const stored=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),boardKey);
  const previous=await stored();
  if(teacher){
    await item("inquiry-screen").click();
    await f.locator(".inquiry-stage[open]").waitFor();
    await clip("projection");
    await item("inquiry-screen").click();
    for(const n of [1,2,3]){
      await f.locator('.inquiry-nodes a[href$="/'+n+'"]').click();
      await p.waitForFunction(h=>document.querySelector(".instrument-out")?.hash===h,"#"+id+"/teach/board/"+n);
      assert.equal(await f.locator(".records tbody tr").count(),n===1?1:2);
    }
  }else{
    await f.locator(".meter-space [data-ready=true]").waitFor({state:"attached"});
    await clip("instrument");
    await item("measure").click();
    const s=await stored();
    assert(s&&s.rows.length===1);
    const settings=await block.evaluate((e,{id,s})=>{
      const K=ProbeLab,m=K.cases.get(id);
      return K.inquiry.example(m,s.v,s.rows).slice(1).map(k=>{
        const r=K.read(m,s.v,k);return [r.i,K.two(m)?r.j:null];
      });
    },{id,s});
    for(const [i,j] of settings){
      await item("axis-x-"+i).click();
      if(j!=null)await item("axis-z-"+j).click();
      await item("measure").click();
    }
    await item("inquiry-open").click();
  }
  await item("inquiry-check").click();
  await f.locator(".inquiry-result.warning").waitFor();
  await clip("response");
  if(teacher)assert.deepEqual(await stored(),previous);
  else assert((await stored()).tried);
  assert(!new URL(await p.locator(".instrument-out").getAttribute("href"),path).searchParams.has("inside"));
  if(teacher)await p.goBack();else await p.locator(".instrument-return").click();
  await dlg.waitFor({state:"detached",timeout:8000});
  await p.waitForFunction(()=>!history.state?.plBench);
  assert.equal(p.url(),path.href);
  assert.deepEqual(await data(),prior);
  assert(await link.evaluate(a=>a===document.activeElement));
  console.log("✓",source,id,"inquiry, original lesson, score and notes");
};
