// node tools/studio-keyboard-check.js <site root> [chromium|firefox|webkit]
// Operate the same focusable tools as a student. Compare every committed
// action, including the intermediate points of a multi-segment recording.
"use strict";
const assert=require("node:assert/strict");
const url=new URL("missions.html",process.argv[2]||"http://127.0.0.1:49455/").href;
const engine=process.argv[3]||"chromium";

async function run(browser){
  const ctx=await browser.newContext({
    viewport:{width:1280,height:734},reducedMotion:"reduce",serviceWorkers:"block"
  });
  if(url.startsWith("file:"))await ctx.setOffline(true);
  const page=await ctx.newPage(),errors=[];
  page.setDefaultTimeout(12000);
  page.on("pageerror",e=>errors.push(e.message));
  await page.goto(url,{waitUntil:"domcontentloaded",timeout:45000});
  await page.evaluate(()=>ProbeLab.prepareCatalogue());
  const cases=await page.evaluate(()=>Array.from(ProbeLab.studio.labs.values(),m=>[m.id,m.example]));
  assert.equal(cases.length,226);
  let actions=0,arrows=0,marks=0;
  async function shift(delta,plus,minus){
    const key="Arrow"+(delta>0?plus:minus);
    let n=Math.abs(delta);
    while(n>=10){await page.keyboard.press("Shift+"+key);n-=10;arrows++;}
    while(n>0){await page.keyboard.press(key);--n;arrows++;}
  }
  for(const [id,plan] of cases){
    await page.goto(url+"#"+id+"/studio");
    for(const [index,action] of plan.entries()){
      const [key,x,y]=action;
      try{
        await page.locator('.tool[data-tool="'+key+'"]').focus();
        if(x!==undefined){
          let [fx,fy]=await page.evaluate(([id,key])=>{
            const S=ProbeLab.studio,m=S.labs.get(id),s=S.load(m);
            const c=S.frame(m,s.steps.at(-1).state).controls.get(key);
            return [Math.round(c.x),Math.round(c.y)];
          },[id,key]);
          if(x===fx&&y===fy){
            // A deliberate drop at the original position still needs a draft.
            await shift(x>0?-1:1,"Right","Left");
            fx+=x>0?-1:1;
          }
          for(let j=1;j<action.length;j+=2){
            if(j!==1){await page.keyboard.press("Space");marks++;}
            await shift(action[j]-fx,"Right","Left");
            await shift(action[j+1]-fy,"Down","Up");
            fx=action[j];fy=action[j+1];
          }
        }
        await page.keyboard.press("Enter");
        const actual=await page.evaluate(id=>{
          const S=ProbeLab.studio,s=S.load(S.labs.get(id));
          return {action:s.steps.at(-1).action,count:s.steps.length-1,won:!!s.proof};
        },id);
        assert.deepEqual(actual,{action,count:index+1,won:index+1===plan.length});
        actions++;
      }catch(e){throw new Error(id+" #"+(index+1)+" "+key,{cause:e});}
    }
  }
  assert.deepEqual(errors,[]);
  assert(marks>0);
  console.log("PASS",engine,url,cases.length,"studios",actions,"commits",arrows,"moves",marks,"vertices");
  await ctx.close();
}
(async()=>{
  const browser=await require("playwright")[engine].launch({timeout:90000});
  try{await run(browser);}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
