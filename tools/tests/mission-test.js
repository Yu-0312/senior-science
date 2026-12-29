// Exhaust every setting and all possible hidden values, using only the displayed precision.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const partial=process.argv.includes("--partial");
function inspect(base) {
  const ctx=vm.createContext({window:{PhysicsLab:{}}});
  for(const file of ["engine","catalog","mech","wave","em"]) vm.runInContext(fs.readFileSync(base+"js/missions/"+file+".js","utf8"),ctx);
  const L=ctx.window.ProbeLab;
  if(!partial)vm.runInContext(fs.readFileSync(base+"js/teacher-index.js","utf8"),ctx);
  const {grade,record,restore,fresh,count,variants,read}=L;
  const counts={},titles=new Set(),proof={},summary=[];
  let trials=0,configs=0,fail=0;
  if(!partial){
    assert.equal(L.catalog.length,226);
    assert.equal(L.cases.size,226);
    assert.deepEqual(Array.from(L.catalog,a=>a[0]).sort(),Object.keys(ctx.window.PhysicsLab.teacherIndex).sort());
  }
  for(const [id] of L.catalog) {
    const m=L.cases.get(id);
    if(!m&&partial)continue;
    try {
      assert(m, "missing case");
      assert(!titles.has(m.title),"duplicate title");titles.add(m.title);
      for(const text of [m.title,m.story,m.hint,m.why,m.goal,m.x,...m.y])assert(typeof text==="string"&&!!text.trim()&&!text.includes("|"),String(text));
      const K=m.kind;
      counts[K]=(counts[K]||0)+1;
      const total=count(m);
      assert(m.xs.length>=3&&variants(m)>0);
      for (const axis of [m.xs,m.zs].filter(Boolean)){
        assert.equal(new Set(axis.map(x=>x.text)).size,axis.length);
        assert(axis.every(x=>Number.isFinite(x.n)));
      }
      for(let v=0;v<variants(m);v++){
        const s=fresh(m,v),won=()=>grade(m,s)==="won";trials++;
        assert(!won(),"empty proof");
        const rows=Array.from({length:total},(_,i)=>read(m,v,i));
        const check=fresh(m,v);
        check.reference=0;
        assert.equal(L.compare(m,check,0),null,"cannot pin an unmeasured setting");
        assert.equal(restore(m,check).reference,undefined);
        record(check,0);
        assert.equal(restore(m,check).reference,0);
        assert.equal(L.compare(m,check,1).differences,null,"unmeasured difference");
        if(K==="B"){
          assert(!("z" in L.compare(m,check,1).base));
          assert.equal(L.compare(m,check,1).base.j,0);
        }
        const y=rows.map(r=>r.ys[0]);
        for(const r of rows){
          configs++;
          assert.equal(r.ys.length,m.y.length);
          assert(r.ys.every(Number.isFinite));
          const preview=L.compare(m,check,r.k,true);
          assert.equal(preview.changes.length,(r.i!==0?1:0)+(L.two(m)&&r.j!==0?1:0));
          assert.deepEqual(preview.differences,r.values.map((n,i)=>L.format(+n-Number(rows[0].values[i]))));
          if(r.k)record(check,r.k);
          assert.deepEqual(L.compare(m,check,r.k),preview);
          assert(record(s,r.k));assert(!record(s,r.k));
          if (r.k===0)assert(!won(),"single reading");
        }
        const valid=[],proofs=[];
        if(K==="B"){
          m.zs.forEach((_,i)=>{s.pick=[i];if(won())valid.push(i);});
          assert.deepEqual(valid,[v],"indistinguishable samples");
          s.pick=[v];
        }else if(K==="S"){
          const plan=m.scenarios[v];
          const sorted=Array.from(s.rows).sort((a,b)=>y[a]-y[b]);
          const legacy=restore(m,{v,rows:s.rows,pick:sorted,done:true});
          assert(!legacy.done && !won(),"a sorted calibration list cannot solve the prediction");
          assert.deepEqual(Array.from(legacy.order),sorted);
          assert(!restore(m,{v,rows:s.rows,pick:sorted.slice().reverse(),done:true}).order);
          const find=(i,settings)=>{
            if(i===plan.axes.length){
              s.settings=settings;
              if(won())valid.push(settings);
            }else for(let k=0;k<plan.axes[i].steps.length;k++)find(i+1,settings.concat(k));
          };
          find(0,[]);
          assert(valid.length,"no attainable prediction");
          s.settings=valid[0];
          s.rows.splice(2);
          assert(won(),"two calibration measurements suffice");
          assert(!restore(m,{...s,rows:[s.rows[0]],done:true}).done,"one calibration");
          assert(!restore(m,{...s,settings:s.settings.concat(0),done:true}).done);
          assert(!restore(m,{...s,settings:s.settings.map(String),done:true}).done);
        }else if(K==="T"||K==="P"){
          for(let i=0;i<total;i++)for(let j=0;j<i;j++){
            s.pick=[i,j];if(won())proofs.push([i,j]);
          }
          if(K==="T")assert.equal(proofs.length,1,"one boundary");
          assert(proofs.length>0&&proofs.length<total*(total-1)/2,"no discrimination");
          s.pick=proofs[0];
        }else{
          for(let k=0;k<total;k++){s.cursor=k;if(won())valid.push(k);}
          if(K==="E"){
            assert.equal(valid.length,1,"extreme");
            assert.equal(rows.filter(r=>r.values[0]===rows[valid[0]].values[0]).length,1,"ambiguous displayed extreme");
          }
          assert(valid.length>0&&valid.length<total,"no possible target or all answers accepted");
          if(K==="R")assert.equal(L.format(m.rule[v]),rows[valid[0]].values[0]);
          s.cursor=valid[0];
        }
        assert(won(),"proof rejected");
        s.done=true;
        assert(restore(m,JSON.parse(JSON.stringify(s))).done,"cannot resume");
        assert(!restore(m,{v,done:true,rows:[-1,"3",NaN],pick:[null],cursor:Infinity}).done);
        assert(!record(s,0),"edits after verification");
        summary.push([id,K,v,...rows.map(r=>r.values.join("/")),s.cursor,s.pick.join(","),s.settings?.join(",")]);
        if(!v)proof[id]={cursor:s.cursor,pick:s.pick,valid,proofs:proofs.length};
      }
    }catch(e){console.error(id,e.message.slice(0,140));fail++;}
  }
  console.log(base||"zh",counts, "variants",trials, "readings",configs,"failed",fail);
  assert.equal(fail,0);
  return {summary,proof};
}
const zh=inspect("");
if(!partial)assert.deepEqual(inspect("ja/").summary,zh.summary,"language altered numerical rules");

// Use the production SVG renderer, including element reuse and reduced-motion frames.
function inspectDiagrams(base) {
  class Mark {
    constructor(tag){this.localName=tag;this.children=[];this.attrs={};}
    getAttribute(key){return this.attrs[key];}
    setAttribute(key,value){
      if(/NaN|Infinity|undefined/.test(value))throw Error(key+"="+value.slice(0,80));
      if(["width","height","r"].includes(key)&&Number(value)<0)throw Error(key+"="+value);
      this.attrs[key]=value;
    }
    append(other){other.parent=this;this.children.push(other);}
    replaceWith(other){const p=this.parent;p.children[p.children.indexOf(this)]=other;other.parent=p;}
    remove(){this.parent.children.pop();}
    get lastChild(){return this.children.at(-1);}
  }
  const ctx=vm.createContext({window:{},document:{createElementNS:(_,tag)=>new Mark(tag)}});
  for(const file of ["engine","catalog","mech","wave","em","scene","mech-scene","wave-scene","em-scene"]){
    vm.runInContext(fs.readFileSync(base+"js/missions/"+file+".js","utf8"),ctx);
  }
  const L=ctx.window.ProbeLab,svg=new Mark("svg");
  let frames=0;
  if(!partial)assert.equal(L.art.scenes.size,L.cases.size);
  for (const m of L.cases.values()) {
    if(partial&&!L.art.scenes.has(m.id))continue;
    try{
      for(let v=0;v<(m.kind==="B"?L.variants(m):1);v++){
        for (let k=0;k<L.count(m);k++){
          const d=L.read(m,v,k);
          for(const t of k===0 || k===L.count(m)-1?[0,0.37,0.98]:[0.37]){
            L.art.render(svg,m,d,t);
            assert(svg.children.length>1);
            frames++;
          }
        }
      }
    }catch(e){throw Error(m.id+" "+e.message);}
  }
  console.log(base||"zh",L.art.scenes.size,"diagrams",frames,"frames");
}
inspectDiagrams("");
if(!partial)inspectDiagrams("ja/");
