/* Replay the real measurement UI, including its keyboard handlers and
   proof projection. The headless DOM does not simulate scrolling or color. */
"use strict";
const assert=require("node:assert/strict"), fs=require("node:fs"), path=require("node:path"), vm=require("node:vm");
const {makeEl,ROOT,window:{localStorage}}=require("./harness.js");
function element(tag){
  const el=makeEl(tag), query=el.querySelector;
  Object.defineProperties(el,{
    lastElementChild:{get:()=>el.children.at(-1)||null},
    id:{get:()=>el.getAttribute("id")||"",set:v=>el.setAttribute("id",v)}
  });
  el.matches=selector=>selector===":focus-visible";
  el.focus=()=>{document.activeElement=el;};
  el.prepend=(...children)=>{for(const c of children)c.parentNode=el;el.children.unshift(...children);};
  el.after=(...children)=>{
    const p=el.parentNode;
    if(p){for(const c of children)c.parentNode=p;p.children.splice(p.children.indexOf(el)+1,0,...children);}
  };
  el.querySelector=selector=>{
    const byAction=selector.match(/^\[data-action="([^"]+)"\]/);
    if(byAction)return el.querySelectorAll("button").find(b=>b.dataset.action===byAction[1]&&!b.disabled);
    if(selector==='.spot[aria-pressed="true"]')return el.querySelectorAll(".spot").find(selected);
    return query.call(el,selector);
  };
  return el;
}
const selected=b=>b.getAttribute("aria-pressed")==="true";
const nodes=Object.fromEntries(["workspace","language","tone","live"].map(id=>[id,element("div")]));
const document={documentElement:element("html"),getElementById:id=>nodes[id],
  querySelector:()=>element("meta"),createElement:element,createElementNS:(ns,tag)=>element(tag),
  addEventListener(){},removeEventListener(){}};
let reload;
// This lightweight DOM has no canvas or projection host.
const location=new URL("https://example.test/missions.html?view=2d#projectile/challenge");
const history={replaceState(state,title,href){location.href=href;}};
const window={location,localStorage,removeEventListener(){},scrollTo(){},addEventListener(name,fn){if(name==="hashchange")reload=fn;},
  PhysicsLabSite:{artwork:id=>id}};
const ctx=vm.createContext({window,parent:window,location,history,document,URL,URLSearchParams,localStorage,innerHeight:640,
  cancelAnimationFrame(){},matchMedia:()=>({matches:true,addEventListener(){},removeEventListener(){}})});
function run(file){
  vm.runInContext(fs.readFileSync(path.join(ROOT,"js/missions",file+".js"),"utf8"),ctx,{filename:file});
}
["engine","catalog","mech","wave","em","plot","measure","measure-questions","scene","inquiry","inquiry-index",
  "inquiry-paths","inquiry-ideas","inquiry-view","consequence","consequence-mech","consequence-wave","consequence-em","pair-mech","pair-wave","pair-em","anchor-mech","anchor-wave","anchor-em","projection-mech","projection-wave","projection-em"].forEach(run);
const L=window.ProbeLab;
// Comparing a candidate frame must not mutate even a single displayed mark.
{
  const {differs,tools:{W,C}}=L.art;
  const attrs={x:"17",y:"31",fill:"#ecf7ff","font-size":"16","text-anchor":"middle","dominant-baseline":"central"};
  const mark=Object.freeze({localName:"text",textContent:"0",getAttribute:key=>attrs[key]});
  const frozen=Object.freeze({children:Object.freeze([mark])});
  const draw=()=>W(17,31,"0");
  assert(!differs(frozen,draw));
  assert(differs(frozen,()=>W(18,31,"0")));
  assert(differs(frozen,()=>W(17,31,"1")));
  assert(differs(frozen,()=>C(17,31,7)));
  assert(differs(frozen,()=>{}));
  assert(differs(frozen,()=>{draw();draw();}));
  assert.throws(()=>differs(frozen,()=>{throw Error("skip");}),/skip/);
  assert(!differs(frozen,draw));
}
L.art={scenes:new Set(L.cases.keys()),stop(){},show(){},paint(){}};
run("ui");
const $=selector=>nodes.workspace.querySelector(selector);
const btn=name=>nodes.workspace.querySelectorAll("button").find(b=>b.dataset.action===name);
function tap(...actions){
  for(const name of actions){
    const b=btn(name);assert(b&&!b.disabled,location.hash+" "+name);b.focus();b.click();
  }
}
function press(name,key){
  const b=btn(name);assert.equal(b.tabIndex,0,name);b.focus();b.dispatch("keydown",{key});
}
function open(id,v=0){
  localStorage.setItem("probe-v1-run-"+id,JSON.stringify(L.fresh(L.cases.get(id),v)));
  location.hash="#"+id+"/challenge";reload();
}
const active=()=>document.activeElement.dataset.action;
const store=id=>JSON.parse(localStorage.getItem("probe-v1-run-"+id));

// A correct pair remains valid even when the last cursor was only a preview.
assert.equal(btn("verify").getAttribute("aria-describedby"),$(".missing-evidence").id);
assert(!$(".meter-question")&&!btn("measure").hasAttribute("aria-describedby"));
tap("measure");
const guide=L.measure.questions.get("projectile");
assert.equal($(".meter-question p").textContent,guide.first);
assert.equal(btn("measure").getAttribute("aria-describedby"),$(".meter-question").id);
assert(nodes.live.textContent.endsWith(guide.first));
tap("axis-x-10","measure");
assert.equal($(".meter-question p").textContent,guide.compare);
assert(nodes.live.textContent.endsWith(guide.compare));
assert.equal(btn("pick-0").getAttribute("aria-label"),null);
assert(btn("pick-0").getAttribute("aria-description").includes(L.cases.get("projectile").y[0]));
tap("clear");
assert.equal(active(),"pick-0");
tap("pick-0","pick-10","axis-x-8");
assert($(".covered"));assert.equal($(".digit").textContent,"—");
tap("verify");
function finishApplication(id){
  const meter=store(id);
  assert(meter.certified&&!meter.done);
  const plan=L.consequence.open(L.cases.get(id),meter).plan;
  tap("inquiry-check");
  assert(!store(id).done&&store(id).tried);
  plan.example.forEach((value,i)=>{
    const at=store(id).answer[i];
    for(let j=0;j<Math.abs(at-value);j++)tap("inquiry-axis-"+i+(value>at?"-more":"-less"));
  });
  tap("inquiry-check");
  assert(store(id).done&&store(id).earlier);
}
finishApplication("projectile");
tap("inquiry-back");
const proof=store("projectile");
assert(proof.done);assert.deepEqual(proof.pick,[0,10]);
for(let i=0;i<2;i++){
  assert(!$(".covered"));
  assert.equal($(".digit").textContent,L.read(L.cases.get("projectile"),0,0).values[0]);
  assert.equal($(".application-why").children.at(-1).textContent,L.cases.get("projectile").why);
  assert.equal($(".proof").children.length,2);
  reload();assert.deepEqual(store("projectile"),proof,"review changed saved proof");
}
tap("chart");assert(selected(btn("slot-0")));assert(btn("slot-0").disabled);

// The map has one tab stop. Arrow navigation must follow it without
// exposing an unmeasured value, including each axis of a two-dial setup.
open("kepler-orbits");
tap("chart");
assert.equal(nodes.workspace.querySelectorAll(".spot").filter(b=>b.tabIndex===0).length,1);
press("slot-0","End");assert.equal(active(),"slot-7");
press("slot-7","ArrowDown");assert.equal(active(),"slot-15");
assert(!btn("slot-15").title.includes("→"));assert.equal(store("kepler-orbits").rows.length,0);
tap("measure","pin","unpin");assert.equal(active(),"pin");
assert(btn("axis-x-7").classList.contains("recorded"));
assert(btn("axis-z-1").classList.contains("recorded"));
press("axis-x-7","Home");assert.equal(active(),"axis-x-0");
assert(!btn("axis-z-1").classList.contains("recorded"));
tap("measure","axis-x-1","measure","row-15");
assert(selected(btn("recall-15")),"earlier setting must be identifiable before submission");
assert.equal(btn("recall-15").getAttribute("aria-label"),null);
assert(btn("recall-15").getAttribute("aria-description").includes(L.cases.get("kepler-orbits").z));
assert(btn("row-15").getAttribute("aria-label").startsWith(btn("row-15").textContent));
assert.equal(nodes.workspace.querySelectorAll(".recall-reading").length,2);

tap("reset","confirm");
assert.equal(active(),"axis-x-0");
assert.equal(nodes.live.textContent,"");
assert(!$(".meter-question"));

open("freefall",1);
tap("measure","axis-x-1","measure","axis-candidate-0","verify");
const wrong=$(".side .warning");
assert.equal(btn("verify").getAttribute("aria-describedby"),wrong.id);
assert(wrong.textContent.includes(L.cases.get("freefall").zs[0].text));
assert(!wrong.textContent.includes(L.cases.get("freefall").zs[1].text));
press("axis-candidate-0","ArrowRight");
assert(!$(".side .warning"));tap("verify");
finishApplication("freefall");
assert.equal($(".field-onward").href,"#freefall/transfer");

open("uniform-accel");
tap("axis-x-1","measure","axis-x-2","measure","axis-x-4","measure","axis-x-2");
assert(btn("verify").disabled);assert($(".missing-evidence").textContent.endsWith("3"));
open("em-spectrum");tap("measure","unread-2");assert.equal(active(),"measure");
open("impulse",0);tap("measure");assert($(".difference").textContent.includes("(-5)"));

// Eliminate roundoff only at the two physical zeroes, preserving the
// opposite signs on both sides of a compensated current.
const ferry=L.cases.get("relative-motion");
const drift=i=>L.read(ferry,0,L.key(ferry,2,i)).ys[1];
assert(drift(3)>0);assert.equal(drift(4),0);assert(drift(5)<0);
const motor=L.cases.get("dc-motor");
assert.equal(L.read(motor,0,8).values[0],"0");assert(L.read(motor,0,7).ys[0]>0);
// Initial theme boot follows index.html: default light even under OS dark mode,
// and switch to dark (with dark theme-color) only when pl-theme is saved as "dark".
{
  const htmlSource=fs.readFileSync(path.join(ROOT,"missions.html"),"utf8");
  const metaMatch=htmlSource.match(/<meta\s+name="theme-color"\s+content="([^"]+)">/);
  assert(metaMatch,"missions.html must declare theme-color meta");
  assert.equal(metaMatch[1],"#f4f8fa","default theme-color should be light");
  const bootMatch=htmlSource.match(/<meta\s+name="theme-color"[^>]*>\s*<script>([\s\S]*?)<\/script>/);
  assert(bootMatch,"missions.html must include initial theme boot script");
  assert(!bootMatch[1].includes("prefers-color-scheme"),"boot script must not follow prefers-color-scheme");
  function runBoot(stored,throwStorage=false){
    const tc=element("meta");
    tc.setAttribute("content",metaMatch[1]);
    const doc={documentElement:element("html"),querySelector:s=>s==='meta[name="theme-color"]'?tc:null};
    const storage={getItem(){if(throwStorage)throw new Error("denied");return stored;}};
    vm.runInContext(bootMatch[1],vm.createContext({
      document:doc,localStorage:storage,
      matchMedia:()=>({matches:true})
    }),{filename:"missions.html#theme-boot"});
    return {theme:doc.documentElement.dataset.theme,themeColor:tc.getAttribute("content")};
  }
  assert.deepEqual(runBoot(null),{theme:"light",themeColor:"#f4f8fa"});
  assert.deepEqual(runBoot('"light"'),{theme:"light",themeColor:"#f4f8fa"});
  assert.deepEqual(runBoot('"pink"'),{theme:"light",themeColor:"#f4f8fa"});
  assert.deepEqual(runBoot("{bad"),{theme:"light",themeColor:"#f4f8fa"});
  assert.deepEqual(runBoot(null,true),{theme:"light",themeColor:"#f4f8fa"});
  assert.deepEqual(runBoot('"dark"'),{theme:"dark",themeColor:"#0c1826"});
}
// Manual toggle in ui.js remembers pl-theme and keeps theme-color synced.
{
  const meta=element("meta");
  const origQuery=document.querySelector;
  document.querySelector=s=>s==='meta[name="theme-color"]'?meta:origQuery(s);
  document.documentElement.dataset.theme="light";
  nodes.tone.onclick();
  assert.equal(document.documentElement.dataset.theme,"dark");
  assert.equal(JSON.parse(localStorage.getItem("pl-theme")),"dark");
  assert.equal(meta.content,"#0c1826");
  nodes.tone.onclick();
  assert.equal(document.documentElement.dataset.theme,"light");
  assert.equal(JSON.parse(localStorage.getItem("pl-theme")),"light");
  assert.equal(meta.content,"#f4f8fa");
  document.querySelector=origQuery;
}


// All 38 identification labs expose "v" in free exploration only, never in challenge mode.
{
  const blind=L.catalog.map(r=>L.cases.get(r[0])).filter(m=>m.kind==="B");
  assert.equal(blind.length,38);
  for(const m of blind){
    const d=L.measure.device(m),s=L.fresh(m,0);
    const hidden=d.frame(s,0,1,false);
    assert(!hidden.controls.has("v")&&!("v" in hidden.state.base),m.id+" challenge v leak");
    const freeFrame=d.frame(s,0,1,true);
    assert.equal(freeFrame.controls.get("v")?.kind,"drag",m.id+" free v control");
    assert.equal(freeFrame.state.base.v,0);
    assert.equal(d.selectVariant(0,"v"),1);
  }
}
console.log("PASS measurement controls, accessible verdicts, saved proof and physical zeroes");
