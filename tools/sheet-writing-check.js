/* Student writing and graph checks without an embedded simulation.
 * Install Playwright outside the repository. Use a freshly built static site.
 * node tools/sheet-writing-check.js http://localhost:8080/ chromium
 * node tools/sheet-writing-check.js http://localhost:8080/ja/ webkit
 * Both desktop/light and touch/dark are checked on every run. */
"use strict";
const assert=require("node:assert/strict");
const [address="http://127.0.0.1:8080/",engine="chromium"]=process.argv.slice(2);
const base=new URL(address);
if(!base.pathname.endsWith("/"))base.pathname+="/";
const ja=/\/ja\/$/.test(base.pathname);
const answers=".sheet-answer input, .sheet-answer textarea";
const clearButton=".sheet-watch button";
const prediction=p=>p.locator(".sheet-pick input").first();
const note=p=>p.locator(".sheet-answer textarea").first();
const cell=(p,i,j=1)=>p.locator("#data tbody tr").nth(i).locator("td").nth(j).locator("input");
const focused=loc=>loc.evaluate(el=>document.activeElement===el);
const saved=(p,id="pendulum")=>p.evaluate(id=>
  localStorage.getItem("pl-sheet-1:"+document.documentElement.lang+":"+id),id);
async function warning(p,pattern){
  const status=p.locator(".sheet-storage.is-warning");
  assert(await status.isVisible(),"storage warning missing");
  assert.match(await status.innerText(),pattern);
}
async function chart(p,n,complete=n){
  assert.equal(await p.locator(".sheet-drawing .sample").count(),n,"plotted points");
  assert.equal(await p.locator(".sheet-compare").isVisible(),n>=2,"comparison availability");
  assert.equal(await p.locator(".sheet-drawing").isVisible(),n>0,"graph availability");
  assert.equal(await p.locator(".sheet-plot").isVisible(),!n,"blank grid availability");
  assert.equal(Number((await p.locator(".sheet-count").innerText()).split("/")[0]),complete,"complete rows");
  if(n)assert(!/NaN|Infinity|undefined/.test(await p.locator(".sheet-drawing").innerHTML),"invalid plot geometry");
}
async function clear(p,confirmed){
  p.once("dialog",d=>confirmed?d.accept():d.dismiss());
  await p.locator(clearButton).click();
}
const results=[],errors=[];
let browser;
async function open(context,id="pendulum"){
  const p=await context.newPage();
  p.setDefaultTimeout(6000);
  p.on("pageerror",err=>errors.push([id,err.message]));
  p.on("response",r=>{if(r.status()>=400)errors.push([id,r.url(),r.status()]);});
  const url=new URL("p/worksheet-"+id+".html",base).href;
  const response=await p.goto(url,{waitUntil:"load",timeout:25000});
  assert(response?.ok(),url);
  assert.equal(await p.locator(".sheet-bench").getAttribute("data-experiment"),id);
  assert.equal((await p.locator("html").getAttribute("lang")).startsWith("ja"),ja,"wrong language");
  await note(p).waitFor();
  return p;
}
async function layout(p){
  const problems=await p.evaluate(()=>{
    const bad=[];
    if(document.documentElement.scrollWidth>innerWidth+1)bad.push("horizontal page");
    for(const el of document.querySelectorAll(".sheet-pick label,.sheet-options label,.sheet-answer input,.sheet-answer textarea,.sheet-compare select,.sheet-slope,.sheet-analysis select,.sheet-cell input")){
      const r=el.getBoundingClientRect();
      if(!r.width)continue;
      if(r.left < -1||r.right>innerWidth+1)bad.push("clipped "+el.outerHTML.slice(0,60));
      if(innerWidth<=390&&el.matches("input,textarea,select")&&parseFloat(getComputedStyle(el).fontSize)<16)
        bad.push("phone zoom "+el.outerHTML.slice(0,60));
    }
    return bad;
  });
  assert.deepEqual(problems,[],"layout "+problems.join(", "));
}
async function check(name,opts,run){
  const phone=!!opts.phone,context=await browser.newContext({
    viewport:phone?{width:320,height:734}:{width:1280,height:840},
    hasTouch:phone,colorScheme:phone?"dark":"light",reducedMotion:"reduce",serviceWorkers:"block"
  });
  try{
    await context.addInitScript(({phone,storage})=>{
      if(!location.protocol.startsWith("http"))return;
      localStorage.setItem("pl-theme",JSON.stringify(phone?"dark":"light"));
      if(storage==="denied"){
        Object.defineProperty(window,"localStorage",{get(){throw new DOMException("denied","SecurityError");}});
      }else if(storage==="quota"){
        window.quota=true;
        const set=Storage.prototype.setItem;
        Storage.prototype.setItem=function(k,v){
          if(window.quota&&String(k).startsWith("pl-sheet-"))throw new DOMException("full","QuotaExceededError");
          return set.call(this,k,v);
        };
      }
    },opts);
    await run(context);
    results.push(name);
  }catch(e){
    errors.push([name,e.message.slice(0,550),e.stack?.split("\n").find(s=>s.includes("sheet-writing-check.js"))?.trim()]);
  }finally{await context.close();}
}

async function writing(context){
  const p=await open(context);
  const guess=p.locator(".sheet-pick").first().locator("input");
  const choice=p.locator(".sheet-options").first().locator("input");
  const fields=p.locator(answers);
  assert(await p.locator(clearButton).isDisabled());
  assert.equal(await p.locator("html").getAttribute("data-theme"),"light");
  assert(await p.locator(".sheet-who").isHidden(),"unexpected identity prompt");
  assert(await p.locator(".sheet-cell input, "+answers).evaluateAll(list=>
    list.every(f=>f.autocomplete==="off"&&f.getAttribute("aria-label")?.trim())));
  assert(await p.locator("[role=radiogroup]").evaluateAll(groups=>
    groups.length>=3&&groups.every(g=>g.getAttribute("aria-label")?.trim()&&g.querySelectorAll("label input[type=radio]").length>=2)));
  await guess.first().press("Space");
  assert(await guess.first().isChecked());
  assert(await p.locator(clearButton).isEnabled());
  await note(p).fill("1 / 2");
  await choice.nth(2).check();
  assert(await p.locator(".sheet-privacy").isVisible(),"shared-device warning");
  assert(await saved(p),"answers alone must save");
  await p.reload();
  assert(await guess.first().isChecked()&&await choice.nth(2).isChecked());
  assert.equal(await note(p).inputValue(),"1 / 2");
  await guess.first().press("ArrowRight");
  assert(await guess.nth(1).isChecked(),"keyboard radio navigation");
  await choice.first().check();
  const values=[];
  for(const [i,f] of (await fields.all()).entries()){
    const val=await f.evaluate(el=>el.tagName)==="INPUT"?"2."+i:"x < 3 & y > 1\n"+(ja?"観察":"觀察")+i;
    await f.fill(val);
    values.push(val);
  }
  assert(values.length>=6,"inline answers and multiline notes");
  await cell(p,0).fill("1.5");
  await cell(p,0).press("Enter");
  assert(await focused(cell(p,1)),"Enter should follow the fixed Y column");
  await cell(p,1).fill("2");
  await cell(p,0,2).fill("2.25");
  await cell(p,0,2).press("Enter");
  assert(await focused(cell(p,1,2)),"Enter should retain the calculation column");
  await p.locator(".sheet-analysis select").selectOption("square");
  await p.reload();
  assert(await guess.nth(1).isChecked()&&await choice.first().isChecked(),"lost radio change");
  assert.deepEqual(await fields.evaluateAll(list=>list.map(f=>f.value)),values);
  assert.equal(await cell(p,0,2).inputValue(),"2.25");
  assert.equal(await p.locator(".sheet-analysis select").inputValue(),"square");
  await chart(p,2);
  await p.emulateMedia({media:"print"});
  assert.deepEqual(await p.locator(".sheet-answer .sheet-print").allTextContents(),values);
  assert.equal(await p.locator(".sheet-answer .sheet-print:visible").count(),values.length);
  assert.equal(await p.locator(".sheet-answer input:visible,.sheet-answer textarea:visible,.sheet-key:visible").count(),0);
  assert(await p.locator(".sheet-copy:visible").count()>0);
  await p.emulateMedia({media:"screen"});
  const other=await open(context,"lenz");
  await note(other).fill("A");
  const unrelated=await saved(other,"lenz");
  assert(unrelated);
  await clear(p,false);
  assert.equal(await note(p).inputValue(),values[0],"cancel should not discard work");
  await clear(p,true);
  assert(await p.locator(clearButton).isDisabled()&&await focused(guess.first()),"clear should return to first input");
  assert.equal(await saved(p),null);
  assert.equal(await saved(other,"lenz"),unrelated,"erased another worksheet");
  await p.reload();
  assert.equal(await p.locator(".worksheet input:checked").count(),0);
  assert(await p.locator(".worksheet input:not([type=radio]),.worksheet textarea").evaluateAll(list=>list.every(f=>!f.value)));
  assert.equal(await p.locator(".sheet-analysis select").inputValue(),"plain");
  await chart(p,0);
}

async function slope(p,a,b,expected){
  const selectors=p.locator(".sheet-two select");
  await selectors.nth(0).selectOption(String(a));
  await selectors.nth(1).selectOption(String(b));
  const text=(await p.locator(".sheet-slope").innerText()).normalize("NFKC").replace(/−/g,"-");
  assert(text.length,"empty slope result");
  // Japanese warnings use a numeral for "two points". Only the values after
  // equals signs belong to the measured differences and the slope.
  const numbers=Array.from(text.matchAll(/=\s*([-+]?\d*\.?\d+(?:e[-+]?\d+)?)/ig),m=>Number(m[1]));
  assert.deepEqual(numbers,expected,"slope "+text);
  if(a===b)assert.match(text,ja?/異なる/:/不同/);
  else if(expected.length===2)assert.match(text,/定義/);
  assert.equal(await p.locator(".sheet-drawing .chord").count(),a===b?0:1);
  assert.equal(await p.locator(".sheet-drawing .marker").count(),a===b?0:2);
  if(a!==b)for(const [i,letter] of [[a,"A"],[b,"B"]]){
    assert.equal(await p.locator('.sample[data-sample="'+i+'"] .marker').textContent(),letter);
  }
}
async function graph(context){
  const p=await open(context);
  const summary=p.locator(".sheet-compare summary"),rule=p.locator(".sheet-analysis select");
  for(const [i,y] of ["1","3","5","7"].entries())await cell(p,i).fill(y);
  await chart(p,4);
  await summary.press("Enter");
  await p.locator(".sheet-drawing .chord").waitFor();
  await slope(p,1,3,[1,4,4]);
  await slope(p,3,1,[-1,-4,4]);
  await slope(p,1,1,[]);
  await slope(p,0,2,[1,4,4]);
  await rule.selectOption("square");
  await slope(p,0,2,[1,24,24]);
  await cell(p,2).fill("4");
  assert.match(await p.locator(".sheet-slope").textContent(),/15/,"chord must reflect edits");
  await rule.selectOption("plain");
  for(const bad of ["3 s","1,2","∞","1e101","1e-101","NaN","1e-400"]){
    await cell(p,3).fill(bad);
    assert.equal(await cell(p,3).getAttribute("aria-invalid"),"true",bad);
    await chart(p,3);
  }
  await cell(p,3).fill("−2.5e−3");
  assert.equal(await cell(p,3).getAttribute("aria-invalid"),"false");
  await chart(p,4);
  await rule.selectOption("root");
  await chart(p,3,4);
  await cell(p,2).fill("0");
  await rule.selectOption("inverse");
  await chart(p,3,4);
  assert.equal(await cell(p,2).inputValue(),"0");
  assert.match(await p.locator(".sheet-graph-note").getAttribute("data-base"),/1/);
  await rule.selectOption("plain");
  await chart(p,4);
  await cell(p,0).fill("1,200.5");
  await chart(p,4);
  await cell(p,0).focus();
  assert(await p.locator('.sample[data-sample="0"]').evaluate(g=>g.classList.contains("chosen")));
  await p.locator('.sample[data-sample="1"] .hit').click();
  assert(await focused(cell(p,1)),"graph point should focus the source measurement");
}

async function mobile(context){
  const p=await open(context,"lenz");
  assert.equal(await p.locator("html").getAttribute("data-theme"),"dark");
  await layout(p);
  await note(p).tap();await note(p).fill(ja?"右へ振れる":"向右偏轉");
  await cell(p,0,0).fill("N →");await cell(p,0,0).press("Enter");
  assert(await focused(cell(p,0,1)));
  await cell(p,0,1).fill("←");await cell(p,0,1).press("Enter");
  assert(await focused(cell(p,1,0)));
  await chart(p,0,1);
  for(const [row,x,y] of [[1,"2","1"],[2,"2","3"],[3,"5","7"]]){
    await cell(p,row,0).fill(x);await cell(p,row,1).fill(y);
  }
  await chart(p,3,4);
  await p.locator(".sheet-compare summary").tap();
  await p.locator(".sheet-drawing .chord").waitFor();
  await slope(p,1,2,[0,2]);
  await slope(p,2,3,[3,4,1.3333]);
  await layout(p);
  await p.reload();
  assert.equal(await cell(p,0,1).inputValue(),"←");
  assert.equal(await note(p).inputValue(),ja?"右へ振れる":"向右偏轉");
  await chart(p,3,4);
  await p.setViewportSize({width:375,height:735});
  await p.goto(new URL("p/worksheet-pendulum.html",base).href);
  await p.locator(".sheet-pick label").first().tap();
  assert(await prediction(p).isChecked());
  await cell(p,0).fill("2");await cell(p,1).fill("4");
  await p.locator(".sheet-compare summary").tap();
  await p.locator(".sheet-drawing .chord").waitFor();
  await layout(p);
}

async function unavailable(context){
  const p=await open(context);
  const failure=ja?/印刷|保存でき/:/列印|無法儲存/;
  await prediction(p).check();
  await warning(p,failure);
  await note(p).fill("page only");
  await warning(p,failure);
  await cell(p,0).fill("1");await cell(p,1).fill("2");
  await chart(p,2);
  assert.equal(await note(p).inputValue(),"page only");
  await p.reload();
  assert.equal(await note(p).inputValue(),"");
  assert.equal(await p.locator(".sheet-pick input:checked").count(),0);
  await note(p).fill("note first");
  await warning(p,failure);
  if(await p.evaluate(()=>window.quota)){
    await p.evaluate(()=>{window.quota=false;});
    await note(p).fill("can save");
    const latest=await saved(p);
    assert(latest?.includes("can save"),"retry after a temporary quota failure");
    assert.equal(await p.locator(".sheet-storage.is-warning").count(),0);
    await p.evaluate(()=>{window.quota=true;});
    await note(p).fill("too large");
    await warning(p,failure);
    assert.equal(await saved(p),latest);
    await clear(p,true);
    assert.equal(await saved(p),null,"clear should work even at quota");
  }
}
async function tabs(context){
  const a=await open(context),b=await open(context);
  const conflict=ja?/タブ/:/分頁/;
  await note(a).fill("first version");
  const fresh=await saved(a);
  assert(fresh);
  await note(b).fill("second version");
  await warning(b,conflict);
  assert.equal(await note(b).inputValue(),"second version");
  assert.equal(await saved(b),fresh,"stale tab overwrote newer work");
  await clear(b,true);
  assert.equal(await saved(a),fresh,"stale tab erased newer work");
  await b.reload();
  assert.equal(await note(b).inputValue(),"first version");
  await cell(b,0).fill("1.25");
  await note(a).fill("third version");
  await warning(a,conflict);
  await a.reload();
  assert.equal(await cell(a,0).inputValue(),"1.25");
  assert.equal(await note(a).inputValue(),"first version");
}

(async()=>{
  assert(["chromium","webkit","firefox"].includes(engine),"choose chromium, webkit or firefox");
  browser=await require("playwright")[engine].launch({args:engine==="chromium"?["--disable-webgl"]:[]});
  try{
    await check("writing + print + clear",{},writing);
    await check("numeric validation + secants",{},graph);
    await check("dark touch + free observations",{phone:true},mobile);
    await check("denied storage",{storage:"denied"},unavailable);
    await check("full storage",{storage:"quota"},unavailable);
    await check("concurrent tabs",{},tabs);
    console.log(JSON.stringify({base:base.href,engine,results,errors},null,2));
    if(errors.length)process.exitCode=1;
  }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
