// node tools/recorded-workshop-check.js URL chromium
// The same browser profile can contain a shorter old proof, a new trial,
// a partially completed original setup and a teacher preview. Only the
// displayed record should choose the wording. Never seed an actual class.
"use strict";
const a=require("node:assert/strict");
const records={
  "1457":require("./tests/fixtures/studio-20261230-1457.json"),
  "1653":require("./tests/fixtures/studio-20261230-1653.json")
};
const engine=process.argv[3]||"chromium";
const url=new URL("missions.html",process.argv[2]||"http://127.0.0.1:49455/");
async function run(browser){
  const ctx=await browser.newContext({viewport:{width:320,height:797},reducedMotion:"reduce",serviceWorkers:"block"});
  if(url.protocol==="file:")await ctx.setOffline(true);
  const p=await ctx.newPage(),errors=[];
  p.on("pageerror",e=>errors.push(e.message));
  p.setDefaultTimeout(13000);
  await p.goto(url.href,{waitUntil:"domcontentloaded"});
  await p.evaluate(()=>ProbeLab.prepareCatalogue());
  const jobs=await p.evaluate(records=>{
    const S=ProbeLab.studio,out=[];
    for(const [id,spec] of S.labs){
      for(const book of [spec.previousEdition,spec.recentEdition]){
      if(!book)continue;
      const old=records[book.revision][id],path=S.history(spec,old);
      const frames=path.map(step=>S.frame(spec,step.state));
      const last=frames.at(-1);
      if(!last.won||frames.length!==old.length+1)throw Error("unreadable "+id);
      if(S.history(spec,spec.example).some(({state})=>S.frame(spec,state).archive))throw Error("new state treated as archived "+id);
      if(!frames.some(v=>v.archive?.book===book))throw Error("unused archive "+book.revision+" "+id);
      // A completed older phase can hand off to a shared instrument. Its
      // controls use today's model, but the recording owns the prompt.
      const prompts=frames.map((v,k)=>{
        const phase=path[k].state.prior.length;
        return {goal:v.archive?.goal||book.goals[phase],hint:v.archive?.hint||book.hints[phase]||v.hint};
      });
      const partial=frames.findLastIndex((v,k)=>k&&(v.archive||path[k].earlier)&&!v.won&&!v.met);
      const i=partial<0?frames.length-1:partial;
      const key="probe-studio-v3-"+id;
      const trial=JSON.stringify({actions:old.slice(0,i),proof:old});
      out.push({id,key,trial,book,title:spec.title,first:spec.stages[0].goal,goal:prompts[i].goal,hint:prompts[i].hint,prompts,
        last:last.archive?.goal||book.goals.at(-1),why:last.archive?.why||book.why,count:old.length,partial:partial>=0});
      }
    }
    return out;
  },records);
  a(jobs.length>=3);
  const click=key=>p.locator('[data-action="'+key+'"]').click();
  const text=q=>p.locator(q).textContent();
  const record=key=>p.evaluate(key=>localStorage.getItem(key),key);
  for(const it of jobs){
    const {id,key,trial,book}=it;
    await p.evaluate(([k,s])=>localStorage.setItem(k,s),[key,trial]);
    await p.goto(url.href+"#"+id+"/studio");
    await p.locator(".maker .brief").waitFor();
    a.equal(await text(".maker h1"),book.title,id);
    a.equal(await text(".maker .brief"),it.goal,id+" partial");
    a.equal(await record(key),trial,id+" opening changed progress");
    if(it.partial){
      await click("hint");
      a.equal(await text("#studio-reason"),it.hint,id+" hint");
    }
    await click("proof");
    a.equal(await text(".brief"),it.last,id+" proof target");
    a.equal(await text("#studio-reason"),it.why,id+" explanation");
    a.equal(await text(".rethink p"),book.question,id+" reflection");
    const file=decodeURIComponent((await p.locator(".journal a[download$='-studio.txt']").getAttribute("href")).split(",").slice(1).join(","));
    a(file.includes(book.title)&&file.includes(it.last)&&file.includes(it.why),id+" export");
    for(let j=it.count-1;j>=0;j--){
      await click("previous-frame");
      a.equal(await text(".brief"),it.prompts[j].goal,id+" archived frame "+j);
    }
    a.equal(await text(".brief"),book.goals[0],id+" first recorded step");
    await click("leave");
    a.equal(await text(".brief"),it.goal,id+" close review");
    a.equal(await record(key),trial,id+" read-only replay");
    await click("restart");await click("confirm");
    a.equal(await text(".maker h1"),it.title,id+" new title");
    a.equal(await text(".brief"),it.first,id+" reset to today's challenge");
    const fresh=await record(key);
    a.deepEqual(JSON.parse(fresh).actions,[]);a.deepEqual(JSON.parse(fresh).proof,records[book.revision][id]);
    await click("proof");a.equal(await text(".brief"),it.last,id+" retained proof");await click("leave");
    a.equal(await text(".brief"),it.first,id+" continue new experiment");
    a.equal(await record(key),fresh);
    await p.goto(url.href+"#"+id+"/demo");
    await p.locator(".demo-mode .brief").waitFor();
    a.equal(await text(".brief"),it.first,id+" teacher opens new brief");
    a.equal(await record(key),fresh,id+" demonstration wrote progress");
  }
  a.deepEqual(errors,[]);await ctx.close();
  console.log(engine,url.pathname,jobs.length,"earlier trials, explanations, TXT, review, reset and independent demonstrations");
}
(async()=>{
  const b=await require("playwright")[engine].launch();
  try{await run(b);}finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
