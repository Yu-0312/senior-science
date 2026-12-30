/* node tools/inquiry-check.js <base> chromium --all --width=320
   Exercise only a disposable browser profile. Compute an admissible proposal
   locally in this test, using the actual challenge variant and displayed rows. */
"use strict";
const assert=require("node:assert/strict");
const [site="http://127.0.0.1:49661/",engine="chromium",...flags]=process.argv.slice(2);
const opt=(name,d="")=>flags.find(a=>a.startsWith("--"+name+"="))?.split("=")[1]||d;
const width=+opt("width",375),all=flags.includes("--all"),teach=flags.includes("--teach");
const address=new URL("missions.html?view=2d",site).href;
async function test(){
  const b=await require("playwright")[engine].launch({timeout:90000});
  try{
    const c=await b.newContext({viewport:{width,height:812},hasTouch:width<720,reducedMotion:"reduce",serviceWorkers:"block"});
    if(site.startsWith("file:"))await c.setOffline(true);
    const p=await c.newPage(),errors=[];
    p.on("pageerror",e=>errors.push(e.stack||e.message));
    p.on("console",m=>{if(m.type()==="error")errors.push(m.text().slice(0,200));});
    await p.goto(address+"#freefall",{waitUntil:"domcontentloaded",timeout:90000});
    const total=await p.evaluate(()=>Array.from(ProbeLab.inquiry.index.keys()));
    if(!flags.includes("--partial"))assert.equal(total.length,226);
    const ids=opt("only")?opt("only").split(","):all?total:
      ["uniform-accel","freefall","projectile","incline-applied-force","spring","coulomb","photoelectric"].filter(id=>total.includes(id));
    assert(ids.length);
    const results=[];
    for(let i=0;i<ids.length;i+=12){
      const data=await p.evaluate(async({ids,teach,variants,delay})=>{
        const K=window.ProbeLab,B=K.inquiry;
        const ok=(v,msg)=>{if(!v)throw Error(location.hash+" "+msg);};
        const $=selector=>document.querySelector(selector),btn=key=>$('[data-action="'+key+'"]');
        const click=key=>{
          const b=btn(key);
          ok(b&&!b.disabled&&!b.hidden,"unavailable "+key);
          b.click();
        };
        const wait=ms=>new Promise(r=>setTimeout(r,ms));
        async function go(path){
          if(delay)await wait(delay);
          await new Promise((resolve,reject)=>{
            const timeout=setTimeout(()=>reject(Error("stalled "+path)),8000);
            window.addEventListener("hashchange",()=>{clearTimeout(timeout);resolve();},{once:true});
            location.hash=path;
          });
          ok($(".mission"),"no lesson");
        }
        function visible(){
          ok(document.documentElement.scrollWidth<=innerWidth+1,"overflow "+document.documentElement.scrollWidth);
          ok(!/NaN|Infinity|undefined|\[object Object\]|@\d/.test($("main").innerText),"invalid text");
        }
        function find(plan){
          const a=B.start(plan);
          ok(!plan.judge(a).ok,"already correct");
          const n=plan.axes.reduce((x,k)=>x*(k.last+1),1);
          ok(n<2500000,"proposal space "+n);
          for(let i=0;i<n;i++){
            let z=i;
            plan.axes.forEach(({last},j)=>{a[j]=z%(last+1);z=Math.floor(z/(last+1));});
            if(plan.judge(a).ok)return a;
          }
          throw Error(location.hash+" no valid proposal");
        }
        const counters={lessons:0,drawings:0,variants:0,readings:0,checks:0,demonstrations:0};
        for(const id of ids){
          const m=K.cases.get(id),storage=B.key(m);
          const read=()=>JSON.parse(localStorage.getItem(storage));
          const classic=K.storeKey(m,false),free=K.storeKey(m,true);
          await B.prepare(m);
          const previous=[classic,free].map(k=>localStorage.getItem(k));
          if(teach){
            const before=localStorage.getItem(storage);
            for(let n=1;n<=3;n++){
              await go(id+"/teach/board/"+n);
              ok($(".inquiry-nodes a[aria-current=step]"),"no node");
              const expected=B.demo(m,0,n);
              ok($(".records tbody").rows.length===expected.rows.length,"node rows");
              if(n===3){
                click("inquiry-paper");
                ok($(".inquiry-paper[open] .pupil-code svg")&&!$(".inquiry-paper textarea")&&$(".inq-sheet figure"),"worksheet");
                click("journal-close");
                ok(!$(".inquiry-board").hidden,"closed teacher board");
                click("inquiry-check");
                ok($(".inquiry-result.warning"),"demonstration leaked a solution");
              }
              visible();counters.demonstrations++;
            }
            ok(localStorage.getItem(storage)===before,"teacher wrote student data");
          }else{
            const n=variants?K.variants(m):1;
            for(let v=0;v<n;v++){
              counters.variants++;
              localStorage.setItem(storage,JSON.stringify(K.fresh(m,v)));
              await go(id+"/challenge/board");
              ok(!btn("inquiry-check")&&!btn("inquiry-open")&&btn("measure"),"unmeasured ability");
              const rows=B.example(m,v);
              ok(rows?.length>=2,"insufficient example");
              visible();
              for(const k of rows){
                const {i,j}=K.read(m,v,k);
                click("axis-x-"+i);
                if(K.two(m))click("axis-z-"+j);
                click("measure");counters.readings++;
              }
              ok(B.same(read().rows,rows),"bad rows");
              const {plan}=B.open(m,v,rows);
              const answer=find(plan);
              click("inquiry-open");counters.drawings++;
              ok($(".meter-face").hidden&&!$(".inquiry-board").hidden,"both stages");
              visible();
              ok($(".inquiry-frame svg").getBoundingClientRect().width>220,"tiny scene");
              ok($(".inquiry-sources").children.length===plan.keys.length,"wrong references");
              click("inquiry-hint");ok(!$(".inquiry-board .hint").hidden,"hint");
              click("inquiry-hint");click("inquiry-check");
              ok(!read().done&&B.same(read().tried,B.start(plan))&&$(".inquiry-result.warning"),"starting answer");
              const fine=$(".inquiry-fine");
              fine.open=true;
              const adjust=(j,k)=>{
                const range=btn("inquiry-axis-"+j);
                range.value=k;
                range.dispatchEvent(new Event("input",{bubbles:true}));
                ok(range.getAttribute("aria-valuetext")===String(plan.axes[j].label(k)),"announced label");
              };
              const start=B.start(plan),slot=start.findIndex((v,i)=>v!==answer[i]);
              adjust(slot,answer[slot]);click("inquiry-undo");
              ok(B.same(read().answer,start),"undo");
              adjust(slot,answer[slot]);
              click("inquiry-compare");
              const comparison=$(".inquiry-history");
              if(!comparison.querySelector("li"))await new Promise(resolve=>{
                comparison.addEventListener("toggle",resolve,{once:true});setTimeout(resolve,500);
              });
              ok(comparison.open&&!comparison.hidden&&comparison.querySelector("li"),"missing revision");
              ok(comparison.textContent.includes(plan.judge(start).note),"last attempt");
              visible();click("inquiry-restore");
              ok(B.same(read().answer,start)&&comparison.hidden,"restore last attempt");
              comparison.open=false;
              answer.forEach((k,j)=>adjust(j,k));
              ok(B.same(read().answer,answer)&&!read().done,"premature credit");
              visible();click("inquiry-back");
              ok(!$(".meter-face").hidden,"instrument missing");
              click("inquiry-open");ok(B.same(read().answer,answer),"lost drawing");
              click("inquiry-check");counters.checks+=2;
              ok(read().done&&B.restore(m,read()).done,"proposal not accepted");
              ok(B.same(B.restore(m,read()).earlier,start),"last attempt missing");
              click("inquiry-paper");
              const paper=$(".inquiry-paper[open]");
              ok(paper.querySelectorAll("figure").length===2&&paper.querySelector("textarea"),"evidence");
              ok(paper.scrollWidth<=paper.clientWidth+1,"wide sheet");
              click("journal-close");
              ok(!$(".inquiry-result").hidden&&$(".field-onward"),"verdict");
              const text=decodeURIComponent($(".log [download]").href.split(",").slice(1).join(","));
              ok(text.includes(plan.ask)&&text.includes(plan.judge(answer).note),"export");
              visible();
              await go(id+"/teach/board/1");
              await go(id+"/challenge/board");
              ok(read().done&&$(".field-onward")&&!$(".inquiry-board").hidden,"lost proof");
              click("reset");click("confirm");
              ok(!read().done&&!read().rows.length&&btn("measure"),"reset");
              await go(id+"/teach/board/2");
            }
          }
          ok([classic,free].every((k,i)=>localStorage.getItem(k)===previous[i]),"overwrote another mode");
          counters.lessons++;
        }
        return counters;
      },{ids:ids.slice(i,i+12),teach,variants:flags.includes("--variants"),delay:engine==="webkit"?335:0});
      results.push(data);assert.deepEqual(errors,[]);
      if(i%48===0)console.log(engine,Math.min(i+12,ids.length),ids.length);
    }
    const totals={};
    for(const r of results)for(const key in r)totals[key]=(totals[key]||0)+r[key];
    assert.equal(totals.lessons,ids.length);
    console.log("PASS",engine,width,address,JSON.stringify(totals));
  }finally{await b.close();}
}
test().catch(e=>{console.error(e);process.exitCode=1;});
