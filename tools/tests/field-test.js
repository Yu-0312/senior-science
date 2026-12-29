// Every task must work with a keyboard, with pointer gestures, and in a
// teacher's one-variable comparison. Run the same checks on the actual
// Japanese build to catch a translation changing a value or a branch.
"use strict";
const assert=require("node:assert/strict");
const fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const root=process.env.PL_ROOT||process.cwd(),paths=require("../field-paths.json");
const partial=process.argv.includes("--partial");
const ordered=a=>Array.from(a).sort();
const keysIn=a=>ordered(a.keys());
const text=t=>typeof t==="string"&&t.trim()!==""&&!/(?:undefined|NaN|Infinity|\[object Object\])/.test(t);
const plain=x=>JSON.parse(JSON.stringify(x));

function replay(F,s,route){
  let pick=F.initial(s);
  for(const step of route){
    const [x,y,u,v]=step;
    assert(step.length===2||step.length===4);
    const grip=F.grip(s,pick,x,y);
    let out=grip.move(x,y);
    assert(out.hit);
    if(u!=null)for(let t=1;t<=4;t++)out=grip.move(x+(u-x)*t/4,y+(v-y)*t/4);
    assert(F.valid(s,out.pick));
    pick=out.pick;
  }
  return pick;
}

// At fractional chart offsets the pointer and the end of a drag can be
// rounded in opposite directions. Exercise the same physical gesture under
// those conditions, before launching the real browser integration checks.
function roundedRoutes(K,s,route){
  const full=process.argv.includes("--rounding");
  const widths=full?[272,282,286.796875,310,320,350,358,382,402,456,509,521,560,600,628]:[272,286.796875,358];
  const offsets=full?[0,.17,.33,.5,.67,.83]:[0,.33,.67];
  let checked=0;
  for(const w of widths)for(const dx of offsets)for(const dy of offsets){
    const scaled=route.map(step=>step.map((p,i)=>{
      const d=i%2?dy:dx;
      return (Math.round(d+w*p/480)-d)*480/w;
    }));
    const pick=replay(K.fieldwork,s,scaled);
    assert.equal(K.testPlan(s,pick).ok,true,"gesture at width "+w+" and offsets "+dx+", "+dy);
    checked++;
  }
  return checked;
}

function inspect(K,s,tools,pick,v,id,sent,t){
  const q=K.inputs(s,pick);
  s.draw(tools,q,sent,t);
  if(!K.fieldwork.hasSpace(id))return;
  const controls=new Map(s.axes.map((a,i)=>["a"+i,{kind:"drag",apply:true,index:i,label:a.label}]));
  const model=K.spatial.build("field-"+id,{state:{base:{v,q,sent,t},prior:[]},controls});
  assert(model.forms.length>0);
  assert(model.camera.span>0);
  const exposed=new Set();
  for(const part of model.parts){
    const index=+part.key.slice(1);
    assert(text(part.label)&&part.at.length===3&&part.at.every(Number.isFinite));
    assert(s.axes[index]);
    exposed.add(index);
    if(part.grid?.second!=null)exposed.add(part.grid.second);
    if(part.kind){
      assert(part.points.length>=2);
      assert(part.points.every(point=>point.length===5&&point.every(Number.isFinite)));
      assert(["slide","pad"].includes(part.kind));
    }
  }
  assert.equal(exposed.size,s.axes.length,id+" hides a control");
  assert(!JSON.stringify(model).includes("null"),id+" invalid 3D number");
}

function run(prefix){
  const dir=path.resolve(root,prefix+"js/missions");
  const window={},context=vm.createContext({window});
  function script(name){
    const file=path.resolve(dir,name+".js");
    vm.runInContext(fs.readFileSync(file,"utf8"),context,{filename:file});
  }
  for(const f of ["engine","catalog","mech","wave","em","scene","spatial","field"])script(f);
  const K=window.ProbeLab,F=K.fieldwork,files=new Set(),gallery=[];
  for(const [id,,,topic] of K.catalog)files.add("field-"+F.path(K.cases.get(id),topic));
  // The scripts are requested in parallel. Either registration order works.
  for(const f of files){
    const before=new Set(F.labs.keys());
    for(const suffix of prefix?["","-guide","-solids"]:["-guide","-solids",""])script(f+suffix);
    for(const id of F.labs.keys())if(!before.has(id)){
      const topic=K.catalog.find(row=>row[0]===id)[3];
      assert.equal("field-"+F.path(K.cases.get(id),topic),f,id);
    }
  }
  const ids=keysIn(F.labs);
  script("field-index");
  assert.deepEqual(ids,keysIn(window.PhysicsFieldIndex));
  for(const [id,{title,solid}] of window.PhysicsFieldIndex){
    assert.equal(title,F.labs.get(id).title,id+" invitation title");
    assert.equal(solid,F.hasSpace(id),id+" invitation preview");
  }
  assert.equal(ids.length,226);
  assert.deepEqual(ids,keysIn(K.cases));
  assert.deepEqual(ids,Object.keys(paths).sort());
  if(!partial)assert.deepEqual(ids,keysIn(F.guides));
  assert.deepEqual(ids.filter(F.hasSpace).map(id=>"field-"+id),keysIn(K.spatial.models));
  const photos=fs.readdirSync(path.resolve(root,"icons/field")).filter(f=>f.endsWith(".webp"));
  assert.deepEqual(ids.filter(F.hasSpace).map(id=>id+".webp").sort(),photos.sort());
  const sw=fs.readFileSync(path.resolve(root,prefix+"sw.js"),"utf8");
  assert.deepEqual(ids.filter(id=>!F.hasSpace(id)),JSON.parse(/const FIELD_PLANES = (\[[^\n]*\]);/.exec(sw)[1]));
  for(const file of fs.readdirSync(dir).filter(f=>/^field[-.].*js$/.test(f)))
    assert(sw.includes('"js/missions/'+file+'"'),file+" missing from offline list");

  const titles=new Set(),questions=new Map();
  let settings=0,scenarios=0,frames=0,axes=0,samples=0,rounded=0;
  const verify=(...values)=>{
    for(const val of values.flat(2)){
      if(typeof val==="number")assert(Number.isFinite(val));
      else if(typeof val==="string")assert(text(val)||!val);
    }
    samples++;
  };
  const tools=Object.fromEntries(Object.entries(K.art.tools).map(([k,v])=>[k,typeof v==="function"?verify:v]));
  for(const id of ids){
    const lab=F.labs.get(id);
    assert(text(lab.title)&&!titles.has(lab.title),id);
    titles.add(lab.title);
    assert.equal(lab.scenarios.length,3);
    assert.equal(paths[id].length,lab.scenarios.length);
    const signature=[];
    for(const [v,s] of lab.scenarios.entries()){
      const name=id+"/"+(v+1);
      try{
        scenarios++;axes+=s.axes.length;
        assert([s.prompt,s.gesture,s.why,s.hint,s.action].every(text));
        assert.equal(s.motion.labels.length,3);
        assert(s.motion.labels.every(text)&&s.motion.ms>0);
        const guide=F.guides.get(id)?.(v);
        if(!partial||guide){
          assert(text(guide.data)&&guide.ask.length===4&&guide.ask.every(text),"guide");
          assert.equal(new Set(guide.ask).size,4);
          const words=guide.ask.join("|");
          if(questions.has(words))assert.equal(questions.get(words),id,"duplicate classroom prompts");
          questions.set(words,id);
        }
        for(const a of s.axes){
          assert(text(a.label)&&a.steps.length>=2);
          assert(a.steps.every(x=>text(x.text)));
          assert.equal(new Set(a.steps.map(x=>x.text)).size,a.steps.length);
        }
        const start=F.initial(s),pair=F.pair(s),solution=replay(F,s,paths[id][v]);
        assert.equal(K.testPlan(s,start).ok,false,"solved at rest");
        assert.equal(K.testPlan(s,solution).ok,true,"gesture path");
        rounded+=roundedRoutes(K,s,paths[id][v]);
        assert.equal(K.testPlan(s,pair.near).ok,false,"first observation");
        assert.equal(K.testPlan(s,pair.pass).ok,true,"second observation");
        assert.equal(pair.near.filter((n,i)=>n!==pair.pass[i]).length,1);
        assert.equal(Math.abs(pair.near[pair.axis]-pair.pass[pair.axis]),1);
        assert.equal(K.testPlan(s,[...start,0]),null);
        const raw={pick:[-1],rows:[pair.near,pair.near,null],proof:pair.near,pin:[NaN]};
        const state=F.read(s,raw);
        assert(F.same(state.pick,start));
        assert(state.proof===null&&state.pin===null&&state.rows.length===1);
        state.pick=solution.slice();
        assert(!F.tested(state));
        assert(F.measure(s,state).ok&&F.tested(state));
        assert(F.same(F.read(s,plain(state)).proof,solution));
        const responses=[],row=[];
        function enumerate(i){
          if(i<s.axes.length){
            for(let k=0;k<s.axes[i].steps.length;k++){row[i]=k;enumerate(i+1);}
            return;
          }
          const {ok,note}=K.testPlan(s,row);
          assert.equal(typeof ok,"boolean");
          assert(text(note),row+" "+note);
          // A linked manipulation can legitimately change two readings.
          // Changing just one default must not solve a transfer problem.
          if(ok)assert(row.filter((n,j)=>start[j]!==n).length>=2,
            "one setting from the initial pose: "+start+" -> "+row);
          settings++;responses.push(ok?1:0);
        }
        enumerate(0);
        const n=responses.reduce((a,b)=>a+b,0);
        assert(n>0&&n<responses.length);
        signature.push({start,steps:s.axes.map(a=>a.steps.map(x=>x.n)),responses,pair});
        for(const [pick,sent,t] of [
          [start,false,0],[start,true,1],[pair.near,true,1],[pair.pass,false,0],
          [solution,true,0],[solution,true,s.motion.mid??.5],[solution,true,1]
        ]){
          const count=samples;
          inspect(K,s,tools,pick,v,id,sent,t);
          assert(samples>count,"empty diagram");
          frames++;
        }
      }catch(e){console.error(name);throw e;}
    }
    gallery.push(signature);
  }
  console.log("✓",prefix||"zh",scenarios,"cases,",axes,"settings axes,",settings,"combinations,",frames,"frames,",photos.length,"models,",rounded,"rounded gestures");
  return plain(gallery);
}
const zh=run("");
if(!partial)assert.deepEqual(run("ja/"),zh,"translated settings must agree");
