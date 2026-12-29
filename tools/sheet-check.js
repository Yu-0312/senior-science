/* Browser verification of worksheet readings and free observations.
 * Install Playwright outside the repo, then run from the repository root.
 * node tools/sheet-check.js http://localhost:8080/ chromium --phone --all */
"use strict";
const fs=require("node:fs"),assert=require("node:assert/strict"),args=process.argv.slice(2);
const base=args[0]||"http://127.0.0.1:8080/",engine=args[1]||"chromium";
const all=args.includes("--all"),phone=args.includes("--phone"),dark=args.includes("--dark");
const pics=args.find(t=>t.startsWith("--shots="))?.slice(8);
const want=args.find(t=>t.startsWith("--only="))?.slice(7).split(",");
const data=require("./lab-data.json");
const core=require("../js/sheet.js");
const files=JSON.parse(/window\.PhysicsLabExperimentFiles\s*=\s*(\{[\s\S]*?\});/.exec(fs.readFileSync("js/experiment-manifest.js","utf8"))[1]);
const subset=["pendulum","uniform-accel","double-slit","gas","photoelectric","electrostatic-shield","ohms","lenz","thin-film","geiger-statistics"];
const ids=want||(all?Object.keys(files):subset);
(async()=>{
  const browser=await require("playwright")[engine].launch({args:engine==="chromium"?["--disable-webgl"]:[]});
  const errors=[];
  if(pics)fs.mkdirSync(pics,{recursive:true});
  try{
    const context=await browser.newContext({viewport:phone?{width:375,height:783}:{width:1316,height:876},reducedMotion:"reduce",serviceWorkers:"block"});
    await context.addInitScript(theme=>{if(location.protocol.startsWith("http"))localStorage.setItem("pl-theme",JSON.stringify(theme));},dark?"dark":"light");
    let p,id,count=0,manual=0;
    const snap=async name=>{if(pics&&(!all||subset.includes(id)))await p.screenshot({path:pics+"/"+id+"-"+name+".png"})};
    for(const [i,key] of ids.entries()){
      id=key;
      if(i%32===0){
        if(p)await p.close();
        p=await context.newPage();
        p.setDefaultTimeout(9000);
        p.on("pageerror",e=>errors.push([id,e.message.slice(0,180)]));
        p.on("response",r=>{if(r.status()>=400)errors.push([id,r.url(),r.status()]);});
      }
      try{
        const d=data[id];
        const res=await p.goto(base+"p/worksheet-"+id+".html",{waitUntil:"load",timeout:35000});
        assert(res.ok());
        assert(await p.locator(".sheet-cell input").count()>0,"empty worksheet");
        assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),"horizontal page");
        await snap("front");
        await p.locator(".sheet-bench .sheet-primary").click();
        const sheet=p.locator(".sheet-lab[open]");
        await sheet.locator(".sheet-lab-actions button").first().waitFor();
        const frame=p.frames().find(f=>f.url().includes("embed.html"));
        assert(frame && await frame.evaluate(()=>window.DuoLab.summary.id)===id,"wrong lab");
        await snap("live");
        const fit=await sheet.evaluate(el=>[el.scrollWidth-el.clientWidth,el.querySelector("iframe").clientHeight,
          el.querySelector(".sheet-capture").scrollWidth-el.querySelector(".sheet-capture").clientWidth]);
        assert(fit[0]<=1&&fit[1]>138&&fit[2]<=2,"fit "+fit);
        if(d){
          const stops=sheet.locator(".sheet-stops button");
          assert.equal(await stops.count(),d.rows.length);
          for(const [j,[x,y]] of d.rows.entries()){
            await stops.nth(j).click();
            const capture=sheet.locator(".sheet-lab-actions .sheet-primary");
            await p.waitForFunction(j=>{
              const btn=document.querySelector(".sheet-lab-actions .sheet-primary");
              return !btn.disabled&&document.querySelectorAll(".sheet-stops button")[j].getAttribute("aria-pressed")==="true";
            },j,{timeout:1900}).catch(()=>{});
            if(!await capture.isEnabled())throw Error("blocked "+j+" "+await sheet.locator(".sheet-hint").innerText());
            const displayed=await sheet.locator(".sheet-now strong").nth(1).innerText();
            await capture.click();
            const actual=await p.locator("#data tbody tr").nth(j).locator("td").nth(1).locator("input").inputValue();
            assert.equal(actual,displayed,"record differs from live meter");
            const a=core.number(actual),expected=core.number(y);
            // Gas pressure is a live momentum count with randomly sampled
            // molecules. Compare against nRT (0.4% + the display step).
            const delta=id==="gas"?0.1+0.004*Math.abs(expected):1e-6*Math.max(Math.abs(expected),1e-30);
            if(a===null||expected===null||Math.abs(a-expected)>delta)
              errors.push([id,x,"measured",actual,"key",y]);
            count++;
          }
          assert.equal(await p.locator(".sheet-drawing .sample").count(),d.rows.length);
          await snap("filled");
          await sheet.locator(".sheet-lab-actions .sheet-quiet").click();
          await p.waitForFunction(()=>!document.querySelector(".sheet-lab") &&
            document.activeElement===document.querySelector(".sheet-analysis select"));
          await p.waitForFunction(()=>{
            const rect=document.querySelector(".sheet-drawing").getBoundingClientRect();
            return rect.top>=0&&rect.top<innerHeight;
          });
          await snap("plot");
          if(!all||id==="pendulum"){
            await p.locator(".sheet-analysis select").selectOption("square");
            await p.reload();
            await p.locator(".sheet-drawing .sample").first().waitFor();
            assert.equal(await p.locator(".sheet-analysis select").inputValue(),"square");
            assert.equal(await p.locator(".sheet-drawing .sample").count(),d.rows.length);
            await snap("squared");
          }
        } else {
          const pair=sheet.locator(".sheet-now input");
          await pair.nth(0).fill("A");await pair.nth(1).fill("←");
          await sheet.locator(".sheet-lab-actions .sheet-primary").click();
          await sheet.locator(".sheet-bar button").click();
          assert.equal(await p.locator(".sheet-cell input").first().inputValue(),"A");
          assert.equal(await p.locator(".sheet-drawing .sample").count(),0);
          manual++;
        }
        if(i%25===24)console.log(i+1,"pages",count,"readings",manual,"open",errors.length,"errors");
      }catch(e){
        errors.push([id,e.message.split("\n")[0]]);
        console.log(id,e.message.split("\n")[0].slice(0,125));
        await snap("error").catch(()=>{});
      }
    }
    console.log(JSON.stringify({base,engine,phone,total:ids.length,count,manual,errors}));
    if(errors.length)process.exitCode=1;
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
