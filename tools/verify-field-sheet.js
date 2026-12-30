// Shared by the learner, level and teacher walks, each of which arrives
// at a field invitation through its own UI. Always run in a test profile.
"use strict";
const assert=require("node:assert/strict");
module.exports=async function verify(p,id,teacher=false,source="student"){
  await require("./verify-inquiry-sheet.js")(p,id,teacher,source);
  const before=new URL(p.url());
  const link=p.locator('[data-field-invite="'+id+'"]').first();
  await link.waitFor();
  if(!teacher){
    await p.waitForFunction(id=>document.querySelector('.field-invite[data-field-invite="'+id+'"] img')?.naturalWidth===640,id);
    assert(await link.locator("strong").textContent());
  }
  const href=new URL(await link.getAttribute("href"),before);
  assert.equal(href.hash,"#"+id+(teacher?"/teach-field/1/start":"/transfer"));
  if(before.protocol==="file:")return;
  const records=()=>p.evaluate(id=>{
    const get=k=>localStorage.getItem(k);
    return [get("pl-path-explore-"+id),get("probe-studio-v3-"+id),get("duo2-state")];
  },id);
  const prior=await records(),dlg=p.locator(".instrument-dialog");
  await link.focus();
  await p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))));
  const clear=async()=>link.evaluate(a=>{
    const panel=document.querySelector(".is-path .sim-visual-panel"),r=a.getBoundingClientRect();
    if(!panel||getComputedStyle(panel).position!=="sticky")return true;
    return r.top+1>=panel.getBoundingClientRect().bottom&&r.bottom<=innerHeight+1;
  });
  if(process.env.INVITE_SHOTS)await p.screenshot({path:process.env.INVITE_SHOTS+"/"+source+".png"});
  assert(await clear(),"student invitation is hidden by a sticky bench");
  await link.click();
  const frame=p.frameLocator(".instrument-frame");
  const active=v=>frame.locator('.field-room[data-field="'+id+'"][data-scenario="'+v+'"]');
  await active(1).waitFor();
  const external=()=>p.locator(".instrument-out").evaluate(a=>a.href);
  const key=await frame.locator(".field-room").evaluate(n=>window.ProbeLab.fieldwork.key(n.dataset.field,1));
  const remembered=()=>p.evaluate(k=>localStorage.getItem(k),key);
  const untouched=await remembered();
  if(!teacher)await frame.locator('.volume[data-ready="true"]').waitFor();
  await frame.locator(".field-cases a").nth(1).click();
  await active(2).waitFor();
  if(teacher){
    await frame.locator('[data-point=pass]').click();
    await frame.locator(".field-result.success").waitFor();
    assert.equal(await remembered(),untouched);
  }else{
    await frame.locator('.volume[data-ready="true"]').waitFor();
    await frame.locator(".field-test").click();
    await frame.locator(".field-result.tested").waitFor();
    assert(JSON.parse(await remembered()).rows.length>0);
    await frame.locator("[data-action=field-model]").click();
  }
  const hash="#"+id+(teacher?"/teach-field/2/pass":"/transfer/2");
  await p.waitForFunction(hash=>{
    const a=document.querySelector(".instrument-out");
    return a.hash===hash&&!a.search;
  },hash);
  assert(!new URL(await external()).searchParams.has("inside"));
  const widths=await frame.locator("html").evaluate(n=>[n.clientWidth,n.scrollWidth]);
  assert(widths[1]<=widths[0]+1,"clipped embedded lab");
  if(process.env.INVITE_SHOTS)await p.screenshot({path:process.env.INVITE_SHOTS+"/"+source+"-lab.png"});
  if(teacher)await p.goBack();else await p.locator(".instrument-return").click();
  await dlg.waitFor({state:"detached"});
  await p.waitForFunction(()=>!history.state?.plBench);
  assert.equal(p.url(),before.href);
  assert.deepEqual(await records(),prior);
  assert(await link.evaluate(a=>document.activeElement===a));
  assert(await clear(),"focus after closing hidden behind a sticky bench");
  console.log("✓",source,id,"returns to original lesson with its readings and score intact");
};
