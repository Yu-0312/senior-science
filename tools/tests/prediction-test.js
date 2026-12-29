/* Enumerate physical predictions in both languages, independently of the old
   order of calibration samples. Check the apparatus before and after testing. */
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const partial=process.argv.includes("--partial");
const testText=s=>typeof s==="string" && s.trim() && !/NaN|Infinity|undefined/.test(s);
function audit(dir){
  const ctx=vm.createContext({window:{}});
  for(const name of ["engine","mech","wave","em","scene"])
    vm.runInContext(fs.readFileSync(dir+"js/missions/"+name+".js","utf8"),ctx);
  const L=ctx.window.ProbeLab, cases=[...L.cases.values()].filter(m=>m.scenarios);
  if(!partial)assert.equal(cases.length,30);
  let configs=0, touch=0, tries=0;
  const signatures=[],questions=new Set();
  const paint={...L.art.tools};
  let drawing;
  for(const key of ["P","W","L","A","R","C","S","wave"])paint[key]=(...args)=>{
    const op=key+" "+args.join(" ");
    assert(!/NaN|Infinity|undefined/.test(op),op);
    if(key==="R")assert(args[2]>=0&&args[3]>=0,op);
    if(key==="C")assert(args[2]>=0,op);
    drawing.push(op);
  };
  for (const m of cases){
    const answers=new Set();
    assert.equal(m.kind,"S");
    assert.equal(L.variants(m),3);
    for(const [i,spec] of m.scenarios.entries()){
      const title=m.id+" "+i;
      assert(testText(spec.prompt)&&testText(spec.action)&&!questions.has(spec.prompt),title);
      questions.add(spec.prompt);
      const fresh=L.fresh(m,i),start=L.inputs(spec,fresh.settings);
      assert(!L.testPlan(spec,fresh.settings).ok,title+" default solves without a prediction");
      assert.deepEqual(fresh.settings,L.restore(m,{...fresh,settings:[-1]}).settings);
      let settings=[[]];
      for(const a of spec.axes){
        assert(testText(a.label)&&a.steps.length>1,title);
        assert(new Set(a.steps.map(v=>v.text)).size===a.steps.length,title);
        assert(a.steps.every(v=>Number.isFinite(v.n)&&testText(v.text)),title);
        settings=settings.flatMap(r=>a.steps.map((_,k)=>r.concat(k)));
      }
      const good=[],notes=new Set();
      for(const p of settings){
        const state=L.inputs(spec,p);
        const {ok,note}=L.testPlan(spec,p);
        assert.equal(typeof ok,"boolean",title);
        assert(testText(note),title+" "+note);
        notes.add(note);
        if(ok)good.push(p.join("."));
        for(const tested of [false,true]){
          drawing=[];spec.draw(paint,state,tested);
          assert(drawing.length>=3,title+" empty apparatus");
        }
        assert.deepEqual(state,L.inputs(spec,p),title+" renderer mutated dials");
        assert.equal(L.grade(m,{...fresh,rows:[0,1],settings:p})==="won",ok,title);
        configs++;
      }
      assert(good.length>0&&settings.length>=12&&good.length/settings.length<=.12,
        title+" "+good.length+" / "+settings.length+" passing");
      assert(notes.size>=2,title+" missing measured feedback");
      answers.add(good.join(","));
      if(spec.aim){
        assert(testText(spec.gesture),title);
        const hits=new Set();
        for(let x=0;x<=480;x+=8)for(let y=0;y<=200;y+=8){
          const p=spec.aim(x,y,start);
          if(!p)continue;
          for(const [axis,k] of Array.isArray(p[0])?p:[p]){
            assert(spec.axes[axis]&&Number.isInteger(k)&&spec.axes[axis].steps[k],title+" invalid hit "+axis+"/"+k);
            hits.add(axis+"."+k);
          }
        }
        assert(hits.size>1,title+" inert diagram");
        touch++;
      }
      tries++;
      signatures.push([m.id,i,...spec.axes.map(a=>a.steps.map(e=>e.n).join(",")),good.join(",")]);
    }
    assert(answers.size>1,m.id+" unchanged solution");
  }
  const tube=L.cases.get("air-column-resonance");
  if(tube.archive||!partial){
    assert.notEqual(L.storeKey(tube,true),L.storeKey(tube.archive,true));
    const old=L.restore(tube.archive,{v:0,rows:[3,10],cursor:3,pick:[3,10],done:true});
    assert(old.done&&!L.restore(tube,old).done);
    assert.equal(L.read(tube.archive,0,12).x,70);
    assert.equal(L.read(tube,0,12).x,75);
  }
  console.log(dir||"zh",cases.length,"experiments",tries,"predictions",configs,"settings",touch,"interactive diagrams");
  return signatures;
}
const original=audit("");
if(!partial)assert.deepEqual(audit("ja/"),original,"different attainable predictions");
