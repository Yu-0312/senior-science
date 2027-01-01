// Run after generating ja/. A teacher link must name an exact observation
// in today's experiment, not a numeric URL, a redirected step or an archive.
// No browser, site-specific QA files or environment flags are required.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const root=process.env.PL_ROOT||path.resolve(__dirname,"../..");
const count=226,failures=[],plain=x=>JSON.stringify(x);
const canonical=s=>s.normalize("NFKC").toLowerCase().replace(/[\s\p{P}]/gu,"");
const reading=s=>s.normalize("NFKC").replace(/\s+/g,"");
// Read the numbers as printed. A superscript in the unit s⁻¹ is not a sample.
// Equal numbers can still be a meaningful pair (e.g. ON / OFF at 25 °C).
const quantities=s=>s.replace(/−/g,"-").match(/[+-]?\d+(?:\.\d+)?/g);

function inspect(prefix){
  const files=new Map(),questions=new Map(),results=new Map();
  let writes=0;
  const localStorage={
    getItem:key=>files.get(key)??null,
    setItem(key,value){writes++;files.set(key,String(value));},
    removeItem(key){writes++;files.delete(key);},
    clear(){writes++;files.clear();}
  };
  const ctx=vm.createContext({window:{},localStorage});
  for(const name of ["engine","catalog","scene","studio","mech-studio","wave-studio","em-studio","instruments"]){
    const file=path.join(root,prefix,"js/missions/"+name+".js");
    vm.runInContext(fs.readFileSync(file,"utf8"),ctx,{filename:file});
  }
  const {catalog,studio:S}=ctx.window.ProbeLab;
  const html=fs.readFileSync(path.join(root,prefix,"experiments.html"),"utf8");
  const links=Array.from(html.matchAll(/<li data-id="([^"]+)" data-no="\d+" data-observation="([^"]+)"/g),m=>[m[1],m[2]]);
  const targets=new Map(links);
  assert.equal(links.length,count);assert.equal(targets.size,count);
  assert.equal(catalog.length,count);assert.equal(S.labs.size,count);
  assert.deepEqual([...S.labs.keys()].sort(),Array.from(catalog,row=>row[0]).sort());
  for(const [id] of catalog)try{
    const spec=S.labs.get(id),e=spec.evidence;
    assert(e,"missing evidence");
    assert.equal(targets.get(id),e.first,"catalogue link points to a different observation");
    assert.equal(typeof e.ask,"string","missing question");
    const key=canonical(e.ask);
    assert(key&&/[?？]/.test(e.ask)&&!/undefined|NaN|Infinity|\[object Object\]/.test(e.ask),"invalid question");
    assert(!questions.has(key),"same question as "+questions.get(key));
    assert(![spec.question,spec.goal,...spec.stages.map(x=>x.goal)].some(s=>s&&canonical(s)===key),
      "question repeats an existing task or reflection");
    questions.set(key,id);

    // Start with a genuine unfinished student experiment. Keep an earned
    // certificate on a second visit, independently of that partial route.
    const partial=S.history(spec,spec.example.slice(0,1));
    assert.equal(partial.length,2);assert(!S.frame(spec,partial.at(-1).state).won);
    const draft=S.save(id,partial,null,null);
    assert(draft);assert.equal(S.load(spec).proof,null);
    let savedWrites=writes;
    const demo=S.history(spec,spec.example),timeline=S.timeline(spec);
    assert.equal(demo.length,spec.example.length+1,"truncated replay");
    assert.equal(plain(S.transcript(demo)),plain(spec.example),"unexpected action");
    assert(!demo.some(step=>step.earlier),"archived demonstration");
    assert(S.frame(spec,demo.at(-1).state).won,"demonstration no longer completes the lesson");
    // A legacy action can be valid on restore even when there is no live
    // control for it. Recheck every action through the current student API.
    for(let i=0;i<spec.example.length;i++){
      const view=S.frame(spec,demo[i].state),next=S.act(view,spec.example[i]);
      assert(!view.archive&&next&&S.same(next,demo[i+1].state),"retired action at step "+(i+1));
    }
    function resolve(token){
      assert.equal(typeof token,"string","missing observation token");
      const {chapter,index,changed}=timeline.seek(token);
      assert(chapter&&!changed&&Number.isInteger(index)&&index>=0&&index<demo.length,"redirected observation "+token);
      assert.equal(timeline.token(index),token,"noncanonical observation");
      const stage=demo[index].state.prior.length;
      assert.equal(token.split("-")[1],String(stage+1),"wrong chapter at "+token);
      const replay=S.history(spec,spec.example.slice(0,index));
      assert.equal(replay.length,index+1);assert(!replay.at(-1).earlier);
      const state=replay.at(-1).state;
      assert(S.same(state,demo[index].state),"different state at "+token);
      const v=S.frame(spec,state);
      assert(!v.archive,"archived reading at "+token);
      const text=v.reading;
      assert(typeof text==="string"&&quantities(text)&&!/NaN|undefined|Infinity|\[object Object\]/.test(text),
        "invalid reading at "+token+" "+text);
      return {token,index,state,text};
    }
    const a=resolve(e.first),b=resolve(e.second);
    assert(a.index<b.index,"out of order "+a.token+" / "+b.token);
    assert(!S.same(a.state,b.state),"same state twice");
    assert.notEqual(reading(a.text),reading(b.text),"identical readings "+a.text);
    function revisit(order,saved,proof){
      for(const stop of order){
        const address=timeline.seek(stop.token);
        assert.equal(address.index,stop.index);
        const visit=demo[address.index],v=S.frame(spec,visit.state);
        assert(!visit.earlier&&!v.archive&&S.same(visit.state,stop.state));
        assert.equal(v.reading,stop.text,"changed reading on return to "+stop.token);
      }
      assert.equal(S.raw(id),saved,"student work overwritten");
      const s=S.load(spec);
      assert.equal(plain(S.transcript(s.steps)),plain(S.transcript(partial)));
      assert.equal(plain(s.proof),plain(proof),"student award changed");
      assert(!S.unavailable());assert.equal(writes,savedWrites,"replay attempted a storage write");
    }
    revisit([a,b,a],draft,null);
    const proof=S.transcript(demo),earned=S.save(id,partial,proof,draft);
    assert(earned);savedWrites=writes;
    revisit([b,a,b],earned,proof);
    results.set(id,{key,signature:plain([a,b].map(o=>[o.token,o.index,o.state,quantities(o.text)]))});
  }catch(e){
    failures.push([prefix?"ja":"zh",id,e.message.split("\n")[0].slice(0,180)]);
  }
  return results;
}

const zh=inspect(""),ja=inspect("ja");
for(const [id,a]of zh){
  const b=ja.get(id);if(!b)continue;
  if(a.key===b.key)failures.push(["ja",id,"untranslated observation question"]);
  if(a.signature!==b.signature)failures.push(["ja",id,"different steps, settings or quantities between languages"]);
}
for(const row of failures)console.error(...row);
assert.equal(failures.length,0,"studio observations");
assert.equal(zh.size,count);assert.equal(ja.size,count);
console.log("Teacher observations:",count,"studios in two languages,",count*4,"readings and saved progress checks");
