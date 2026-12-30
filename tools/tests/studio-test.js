// Replay the same actions on both sites. Include misuse, boundary drags and SVG reuse.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
class Shape{
  constructor(localName){this.localName=localName;this.children=[];this.attrs={};}
  setAttribute(k,v){
    assert(!/(NaN|undefined|Infinity)/.test(v),k+" "+v.slice(0,80));
    if(["r","width","height"].includes(k))assert(Number(v)>=0,k+" "+v);
    this.attrs[k]=v;
  }
  getAttribute(k){return this.attrs[k];}
  append(n){n.parent=this;this.children.push(n);}
  replaceWith(n){const p=this.parent;p.children[p.children.indexOf(this)]=n;n.parent=p;}
  get lastChild(){return this.children.at(-1);}
  remove(){this.parent.children.pop();}
}
const partial=process.argv.includes("--partial");
function tests(prefix){
  const old=require("./fixtures/studio-v2.json"),files=new Map();
  const archives=[require("./fixtures/studio-20261230.json"),require("./fixtures/studio-20261230-0353.json"),
    require("./fixtures/studio-20261230-1457.json"),require("./fixtures/studio-20261230-1653.json")];
  const localStorage={getItem:k=>files.get(k)??null,setItem:(k,v)=>files.set(k,v)};
  const ctx=vm.createContext({window:{},localStorage,document:{createElementNS:(_,tag)=>new Shape(tag)}});
  for(const f of ["engine","catalog","scene","studio","mech-studio","wave-studio","em-studio","instruments"]){
    vm.runInContext(fs.readFileSync(prefix+"js/missions/"+f+".js","utf8"),ctx,{filename:f});
  }
  const {catalog,studio:S}=ctx.window.ProbeLab;
  const ids=catalog.map(a=>a[0]),svg=new Shape("svg"),goals=new Set(),titles=new Set(),results=[];
  if(!partial){
    assert.equal(S.labs.size,226);
    assert.deepEqual([...S.labs.keys()].sort(),Array.from(ids).sort());
  }
  let errors=0,frames=0,actions=0,phases=0;
  for(const spec of S.labs.values()){
    const {id,initial,example}=spec;
    try{
      assert(ids.includes(id));assert(!titles.has(spec.title),"duplicate title");titles.add(spec.title);
      const map=S.timeline(spec);
      const names=new Set();
      let i=0;
      spec.stages.forEach((stage,k)=>{
        const start=i;
        assert.equal(map.starts[k],start);
        assert.equal(map.seek("chapter-"+(k+1)+"-step-"+stage.example.length).index,start,"an old observation cannot show the answer");
        for(let j=0;j<=stage.example.length;j++,i++){
          const entry=map.token(i);
          assert.equal(entry,"chapter-"+(k+1)+(j===0?"":j===stage.example.length?"-end":"-step-"+j));
          assert(!names.has(entry));names.add(entry);
          const link=map.seek(entry);
          assert.equal(link.index,i);assert(link.chapter);assert(!link.changed);
          assert.equal(map.seek(String(i)).index,i);
        }
      });
      assert.equal(i,example.length+1);
      for(const key of ["chapter-0","chapter-99","chapter-01","chapter-x","chapter-1-end-2","-1","+1","1.0","1e0","0x1","Infinity","__proto__","99999"]){
        assert.equal(map.seek(key).index,0,"malformed demo URL");
      }
      for(const old of archives.map(a=>a[id])){
        for(let n=example.length+1;n<=old.length;n++){
          const newest=archives.slice().reverse().map(a=>a[id]).find(a=>a.length>=n);
          const k=newest.slice(0,n).filter(a=>a[0]==="@next").length;
          const end=n===newest.length||newest[n][0]==="@next";
          const recovered=map.seek(String(n));
          assert(recovered.changed&&recovered.chapter,"lost published link");
          const link=map.token(recovered.index);
          assert.equal(Number(link.split("-")[1]),k+1);
          assert.equal(link.endsWith("-end"),end,"old observation became a reveal");
        }
      }
      assert(!map.seek(String(Math.max(example.length,...archives.map(a=>a[id].length))+1)).chapter);
      assert(!goals.has(spec.goal),"duplicate goal");goals.add(spec.goal);
      const render=(s,t)=>{
        frames++;
        const v=S.frame(spec,s,svg,t);
        assert(svg.children.length>0);
        assert(typeof v.reading==="string"&&v.reading.trim().length>0&&!/NaN|Infinity|undefined/.test(v.reading),v.reading);
        assert(v.won||v.hint,"hint");
        for(const c of v.controls.values()){
          assert(c.label && typeof c.key==="string" && c.key.length);
          assert(c.x>=0&&c.x<=480&&c.y>=0&&c.y<=240,"out of bounds "+c.key);
          if(c.value!=null){
            assert.equal(c.kind,"drag");
            assert(typeof c.value==="string"&&!/(NaN|Infinity|undefined|\[object)/.test(c.value),"bad calibration "+id+" "+c.key);
          }
        }
        return v;
      };
      let state=initial,view=render(state,0);
      assert(!view.won,"starts solved");
      assert.equal(S.act(view,["!missing"]),null);
      const path=[initial];
      if(!partial)assert(spec.stages?.length>=2,"missing inquiry");
      if(spec.task){
        assert.equal(S.act(view,["@next"]),null,"phase skip");
        assert.equal(S.load(spec,JSON.stringify({proof:spec.task.example})).proof,null,"old solution accepted");
        assert(!view.met,"starts at checkpoint");
        assert.equal(new Set(spec.stages.map(p=>p.goal)).size,spec.stages.length,"same goal twice");
        phases+=spec.stages.length;
      }
      let spatial=false;
      if(!partial)assert(example.length>=2,"one action is insufficient");
      for(const action of example){
        actions++;
        assert(!view.won,"redundant step after success");
        assert.equal(!!view.met,action[0]==="@next","early or missing checkpoint");
        const control=view.controls.get(action[0]);
        assert(control?.apply,"unavailable "+action[0]);
        if(control.kind!=="btn")spatial=true;
        if(control.kind==="drag"){
          assert.equal(S.act(view,[control.key,-1,1]),null);
          assert.equal(S.act(view,[control.key,NaN,1]),null);
        }
        const next=S.act(view,action);
        assert(next,"bad action "+JSON.stringify(action));
        assert(!S.same(state,next),"no-op step "+action[0]);
        state=next;path.push(next);
        const v=render(state,.97);
        view=render(state,.37);
        assert.equal(v.won,view.won,"timing affects outcome");
        assert.equal(v.met,view.met,"timing affects checkpoint");
        if(action[0]==="@next"){
          assert(!view.met&&!view.won,"starts at checkpoint");
          const from=path.at(-2),carry=spec.stages[from.prior.length].carry;
          const expected=carry?carry(from.base,from.prior):spec.task.initial;
          assert(S.same(state.base,expected),"instruments not restored");
          assert(S.same(state.prior.at(-1),path.at(-2).base),"lost evidence");
          assert.equal(S.act(view,["@next"]),null,"multiple jumps");
          const restored=S.load(spec,JSON.stringify({actions:example.slice(0,path.length-1)}));
          assert(S.same(state,restored.steps.at(-1).state),"checkpoint not restored");
        }
      }
      if(spec.task){
        assert.equal(state.prior.length,spec.stages.length-1,"skipped inquiry");
        assert(example.length-state.prior.length>=spec.stages.length,"stage without a decision");
      }
      assert(spatial,"example never uses the apparatus");
      assert(view.won,"proof failed "+view.reading);
      const data=JSON.stringify({actions:example,proof:example});
      const loaded=S.load(spec,data);
      assert.equal(loaded.steps.length,path.length);assert(loaded.proof);
      assert(S.same(loaded.steps.at(-1).state,state));
      assert.equal(S.load(spec,'{"won":true,"proof":[["!missing"]],"actions":[null]}').proof,null);
      assert.equal(S.load(spec,'broken').steps.length,1);
      assert.equal(S.load(spec,JSON.stringify({proof:Array(S.limit+1).fill(example[0])})).proof,null);
      // The same notebook keys are used after the new instruments ship.
      // Old saved actions are only available to history(), never to live
      // input. Decode every former demonstration and verify it again.
      for(const recorded of archives)if(!partial||recorded[id]){
        const former=recorded[id];
        assert(Array.isArray(former),"missing previous demonstration");
        const archived=S.load(spec,JSON.stringify({actions:former,proof:former}));
        assert.equal(JSON.stringify(archived.proof),JSON.stringify(former),"previous solution lost");
        assert.equal(archived.steps.length,former.length+1);
        assert.equal(JSON.stringify(S.transcript(archived.steps)),JSON.stringify(former));
        const incomplete=former.slice(0,-1);
        assert.equal(S.load(spec,JSON.stringify({proof:incomplete})).proof,null);
        for(const [j,action] of former.entries()){
          const prior=S.frame(spec,archived.steps[j].state);
          const key=action[0],stored=prior.legacyControls.get(key);
          assert(archived.steps[j+1].label,"missing operation name");
          if(!stored)continue;
          assert(!prior.controls.has(key));
          assert.equal(S.act(prior,action),null,"retired control still active");
          const invalid=former.slice(0,j).concat([[key,-1,241]]);
          assert.equal(S.history(spec,invalid).length,j+1);
        }
      }
      // v2 transcripts from b0f5f6d. Every saved victory is checked again,
      // including those where only the appearance of the apparatus changed.
      // Keep proof fixtures for the four newly redesigned instruments too.
      // Their old answers remain readable but cannot solve the new task.
      const retired=["standing-wave","rl-transient","diode-rectifier","electrolysis"];
      const compatible=Object.hasOwn(old,id)&&!retired.includes(id),v2="probe-studio-v2-"+id;
      assert.equal(spec.compatible,compatible);
      const legacy=JSON.stringify({actions:(old[id]||example).slice(0,1),proof:old[id]||example});
      files.set(v2,legacy);
      assert.equal(S.raw(id),compatible?legacy:null);
      assert.equal(!!S.load(spec).proof,compatible);
      assert.equal(S.load(spec).steps.length,compatible?2:1);
      const next=S.save(id,loaded.steps,loaded.proof,S.raw(id));
      assert.equal(S.raw(id),data);
      assert.equal(S.save(id,loaded.steps,null,null),null);
      assert.equal(S.raw(id),next);
      assert.equal(files.get(v2),legacy);
      assert.equal(S.previous(spec)[0].version,2);
      const shapes=[];
      for(const s of path){
        for(const c of S.frame(spec,s).controls.values()){
          if(!c.apply)continue;
          shapes.push([c.key,c.kind,c.x,c.y]);
          const points=c.kind==="drag"?[[0,0],[480,240],[0,240],[480,0],[240,120]]:[[]];
          for(const point of points){
            const next=S.act(S.frame(spec,s),[c.key,...point]);
            assert(next,c.key);
            render(next,0.55);
          }
        }
      }
      results.push(JSON.stringify([id,path,shapes]));
    }catch(e){errors++;console.error(id,e.message.slice(0,142),e.stack.split("\n")[1]);}
  }
  console.log(prefix||"zh",S.labs.size,"studios",phases,"phases",actions,"steps",frames,"frames",errors,"errors");
  assert.equal(errors,0);
  return results;
}
const zh=tests("");
if(!partial)assert(tests("ja/").every((s,i)=>s===zh[i]),"translation changed actions or outcomes");
