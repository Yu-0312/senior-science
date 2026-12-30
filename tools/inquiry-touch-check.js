/* node tools/inquiry-touch-check.js <site> chromium --all --width=320
   New, unsaved classroom demonstration. Drive the displayed diagram with
   actual pointer events. This test never writes the requested answer. */
"use strict";
const assert=require("node:assert/strict");
const [base="http://127.0.0.1:49661/",engine="chromium",...args]=process.argv.slice(2);
const option=name=>args.find(s=>s.startsWith("--"+name+"="))?.split("=")[1];
const width=+(option("width")||320),touch=engine==="chromium"&&width<720&&!args.includes("--mouse");
const site=new URL("missions.html?view=2d",base);

async function run(browser){
  const ctx=await browser.newContext({
    viewport:{width,height:+(option("height")||816)},deviceScaleFactor:touch?2:1,
    ...(engine==="firefox"?{}:{isMobile:touch}),hasTouch:touch,reducedMotion:"reduce",serviceWorkers:"block"
  });
  if(site.protocol==="file:")await ctx.setOffline(true);
  const page=await ctx.newPage();
  const session=touch?await ctx.newCDPSession(page):null;
  const send=(type,x,y)=>session.send("Input.dispatchTouchEvent",{type,touchPoints:x==null?[]:[{x,y,id:1,radiusX:6,radiusY:6}]});
  const down=async(x,y)=>{
    if(touch)return send("touchStart",x,y);
    await page.mouse.move(x,y);await page.mouse.down();
  };
  const move=(x,y)=>touch?send("touchMove",x,y):page.mouse.move(x,y);
  const up=()=>touch?send("touchEnd"):page.mouse.up();
  const cancel=async()=>{
    if(touch)return send("touchCancel");
    await page.keyboard.press("Escape");await up();
  };
  const errors=[],fails=[];
  page.on("pageerror",e=>errors.push(e.message));
  page.setDefaultTimeout(8000);
  await page.goto(site.href+"#freefall",{waitUntil:"domcontentloaded",timeout:60000});
  const available=await page.evaluate(()=>Array.from(ProbeLab.inquiry.index.keys()));
  if(!args.includes("--partial"))assert.equal(available.length,226);
  const ids=option("only")?.split(",")||(args.includes("--all")?available:
    ["uniform-accel","freefall","chase-and-meet","spring","coulomb","wheatstone","photoelectric"].filter(id=>available.includes(id)));
  const totals={checked:0,drag:0,tap:0,rollback:0,grips:0};
  for(const id of ids){
    try{
      if(engine==="webkit")await page.waitForTimeout(335);
      const start=await page.evaluate(async id=>{
        const K=ProbeLab,B=K.inquiry,m=K.cases.get(id);
        await B.prepare(m);
        await new Promise(resolve=>{
          window.addEventListener("hashchange",()=>resolve(),{once:true});
          location.hash=id+"/teach/board/3";
        });
        const s=B.demo(m,0,3),{plan}=B.open(m,0,s.rows);
        if(!document.querySelector(".inquiry-frame"))throw Error("missing board");
        const initial=B.start(plan),a=initial.slice();
        const n=plan.axes.reduce((x,k)=>x*(k.last+1),1);
        if(n>2500000)throw Error("test search size "+n);
        for(let i=0;i<n;i++){
          let z=i;
          plan.axes.forEach(({last},j)=>{a[j]=z%(last+1);z=Math.floor(z/(last+1));});
          if(plan.judge(a).ok)break;
        }
        if(!plan.judge(a).ok||plan.judge(initial).ok)throw Error("unavailable solution");
        return {id,answer:a,initial,rows:s.rows};
      },id);
      const expanded=args.includes("--expanded");
      if(expanded){
        const open=page.locator(".inquiry-screen");
        if(touch)await open.tap();else await open.click();
        await page.locator(".inquiry-stage[open]").waitFor();
      }
      let cancelled=false,done=false;
      for(let k=0;k<28;k++){
        const task=await page.evaluate(({id,rows,answer})=>{
          const K=ProbeLab,B=K.inquiry,m=K.cases.get(id);
          const {plan}=B.open(m,0,rows);
          const a=Array.from(document.querySelectorAll(".inquiry-axis input"),e=>e.valueAsNumber);
          if(!B.valid(plan,a))throw Error("invalid state");
          if(plan.judge(a).ok)return {done:true};
          const svg=document.querySelector(".inquiry-frame>svg");
          svg.scrollIntoView({block:"center",behavior:"instant"});
          const box=svg.getBoundingClientRect(),factor=box.width/480;
          const p=(x,y)=>[box.left+x*factor,box.top+y*factor];
          const grips=B.grips(plan,a),goal=B.grips(plan,answer);
          let first,best,score=Infinity;
          const cost=v=>v.reduce((d,x,i)=>d+(x===answer[i]?0:1+Math.abs(x-answer[i])/(plan.axes[i].last+1)),0);
          for(const g of grips){
            if(g.indices.every(i=>a[i]===answer[i]))continue;
            const [i,j]=g.indices,t=goal[g.index]||g;
            const point=g.tap?[g.x,g.y]:g.type==="rail"?g.points[answer[i]]:
              g.type==="pad"?g.points.find(u=>u[2]===answer[i]&&u[3]===answer[j]):[t.x,t.y];
            // An exchange between two fixed terminals changes the reading
            // without moving either port. Enumerate legal destinations only.
            if(B.hit(grips,[g.x,g.y],factor)?.grip.index!==g.index)continue;
            for(const dest of g.targets||[point]){
              const candidate=B.apply(plan,a,g,dest),mark=cost(candidate);
              if(B.same(candidate,a))continue;
              const move={a,next:candidate,from:p(g.x,g.y),to:p(dest[0],dest[1]),tap:!!g.tap,index:g.index,ports:!!g.targets};
              if(!first)first=move;
              if(mark<score){best=move;score=mark;}
            }
          }
          if(!best&&!first)throw Error("blocked controls "+a+" to "+answer);
          return best||first;
        },start);
        if(task.done){done=true;break;}
        const current=()=>page.evaluate(()=>Array.from(document.querySelectorAll(".inquiry-axis input"),e=>e.valueAsNumber));
        const travel=async()=>{
          await down(...task.from);
          if(task.tap)return;
          await move(...task.to);
        };
        if(!cancelled){
          await travel();
          if(task.ports){
            await page.locator(".inquiry-carry line").waitFor({state:"attached"});
            assert.equal(await page.locator(".inquiry-lens:visible").count(),0);
          }
          await cancel();
          assert.deepEqual(await current(),task.a,"cancel failed");
          totals.rollback++;cancelled=true;
        }
        if(task.ports&&args.includes("--taps")){
          await down(...task.from);await up();
          assert.deepEqual(await current(),task.a,"choosing a source consumed an electron");
          await page.locator(".inquiry-carry").waitFor({state:"attached"});
          await down(...task.to);await up();
          totals.tap+=2;
        }else{
          await travel();await up();
          if(task.tap)totals.tap++;else totals.drag++;
        }
        const now=await current();
        if(task.a.every((n,i)=>n===now[i]))throw Error("no change "+JSON.stringify(task));
        if(!task.next.every((n,i)=>n===now[i]))throw Error("got "+now+" "+JSON.stringify(task));
        totals.grips++;
      }
      if(!done)throw Error("too many gestures");
      const check=page.locator(".inquiry-verify");
      if(touch)await check.tap();else await check.click();
      assert.equal(await page.locator(".field-onward").count(),1,"no solved state");
      assert.equal(await page.locator(".inquiry-frame .turning").count(),0,"uncleared pointer");
      assert.equal(await page.locator(".inquiry-lens:visible").count(),0,"uncleared loupe");
      if(expanded){
        await page.locator(".inquiry-stage[open] .inquiry-result").waitFor();
        await page.keyboard.press("Escape");
        await page.locator(".inquiry-stage").waitFor({state:"detached"});
        assert(await page.locator(".inquiry-screen").evaluate(t=>document.activeElement===t));
      }
      totals.checked++;
      if(totals.checked%32===0)console.log(engine,totals.checked,ids.length);
    }catch(e){console.error("FAIL",id,e.message.slice(0,380));fails.push(id);}
  }
  console.log(engine,site.href,{width,touch,...totals,errors:errors.slice(0,5),fails});
  assert(!errors.length);assert.deepEqual(fails,[]);assert.equal(totals.checked,ids.length);
}
(async()=>{
  const b=await require("playwright")[engine].launch({timeout:90000});
  try{await run(b);}finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
