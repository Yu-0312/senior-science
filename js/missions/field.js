/* A field experiment is independent of a measurement task or a studio.
 * Save only dial positions and a short trail of observations. Reapply
 * the current physical model whenever a notebook is opened. */
(function(kit){
  "use strict";
  const labs=new Map(),guides=new Map(),limit=8;
  // Every registered experiment has a spatial instrument. The diagram
  // remains available alongside it for calibrated readings.
  const hasSpace=id=>kit.cases.has(id);
  function fieldGuide(id,create){
    if(!kit.cases.has(id)||guides.has(id))throw Error("Bad guide id "+id);
    guides.set(id,create);
  }
  function field(id,title,create){
    if(!kit.cases.has(id)||labs.has(id))throw Error("Bad field id "+id);
    const scenarios=Array.from({length:3},(_,v)=>{
      const spec=create(v);
      const axes=spec.axes.map(axis=>{
        const steps=axis.choices.map(value=>Array.isArray(value)?{n:value[0],text:value[1]}:{n:value,text:String(value)});
        return {...axis,start:axis.start??0,steps};
      });
      return {...spec,axes};
    });
    labs.set(id,{id,title,scenarios});
  }
  const same=(a,b)=>!!a&&!!b&&a.length===b.length&&a.every((n,i)=>n===b[i]);
  const initial=spec=>spec.axes.map(a=>a.start);
  const valid=(spec,row)=>Array.isArray(row)&&row.length===spec.axes.length&&
    spec.axes.every((a,i)=>Number.isInteger(row[i])&&row[i]>=0&&row[i]<a.steps.length);
  // Read settings under their original physical schema. These labs now ask
  // for different quantities, so a v1 index must never be used as v2 proof.
  const revised=new Set([
    "rotation","rocket-equation","truss-bridge","ticker-tape",
    "table-hanger","friction-thermal","inertia","collision",
    "banked-curve","multistage-rocket","two-rope-equilibrium","energy-forms",
    "closed-circuit-emf","dc-motor","equipotential-mapping","cathode-ray-em",
    "meter-loading","rutherford","circuit-sandbox","oscilloscope",
    "ac-generator","antenna-resonance","terminal-velocity","standing-wave",
    "reflection-boundary","apparent-weight","electrostatic-induction","rgb-color-mixing"
  ]);
  const previousKey=(id,v)=>"field-v1-"+id+"-"+v;
  const key=(id,v)=>revised.has(id)?"field-v2-"+id+"-"+v:previousKey(id,v);
  function previous(id,v){
    if(!revised.has(id))return null;
    try{
      const raw=JSON.parse(localStorage.getItem(previousKey(id,v)));
      if(Array.isArray(raw?.rows)&&(raw.rows.length||raw.pin||raw.proof))return raw;
    }catch{}
    return null;
  }
  function read(spec,raw){
    const s={pick:initial(spec),rows:[],pin:null,proof:null};
    if(raw==null||typeof raw!=="object")return s;
    if(valid(spec,raw.pick))s.pick=raw.pick.slice();
    if(Array.isArray(raw.rows))for(const row of raw.rows.slice(0,limit)){
      if(valid(spec,row)&&!s.rows.some(r=>same(r,row)))s.rows.push(row.slice());
    }
    if(valid(spec,raw.pin))s.pin=raw.pin.slice();
    s.proof=[...s.rows,s.pin,raw.proof].find(r=>valid(spec,r)&&kit.testPlan(spec,r).ok)?.slice()||null;
    return s;
  }
  function measure(spec,s){
    const pick=s.pick.slice(),result=kit.testPlan(spec,pick);
    if(!result)throw Error("Invalid observation");
    s.rows=[pick,...s.rows.filter(r=>!same(pick,r))].slice(0,limit);
    if(result.ok)s.proof=pick.slice();
    return result;
  }
  const tested=(s,pick=s.pick)=>[...s.rows,s.pin,s.proof].some(row=>same(row,pick));
  function adjust(spec,pick,changes){
    const next=pick.slice();
    if(!Array.isArray(changes))return next;
    for(const move of Array.isArray(changes[0])?changes:[changes]){
      if(!Array.isArray(move))continue;
      const [i,index]=move;
      if(!Number.isInteger(i)||!spec.axes[i]||!Number.isFinite(index))continue;
      next[i]=Math.max(0,Math.min(spec.axes[i].steps.length-1,Math.round(index)));
    }
    return next;
  }
  // Drafts live until pointerup. A cancelled touch, lost capture, or Escape
  // restores the whole pose, including axes linked by one physical gesture.
  function grip(spec,pick,x,y){
    const start=pick.slice(),grab={first:true,x,y,values:kit.inputs(spec,pick)};
    function move(u,v){
      const changes=spec.aim(u,v,kit.inputs(spec,pick),grab);
      grab.first=false;
      pick=adjust(spec,pick,changes);
      return {pick,hit:!!changes};
    }
    return {start,move};
  }
  const label=(spec,pick)=>spec.axes.map((a,i)=>a.label+" "+a.steps[pick[i]].text).join(" · ");
  // Find two neighboring photographs for the teacher. They differ on one
  // axis, across the pass boundary, so the class can isolate one cause.
  function pair(spec){
    const pick=initial(spec);
    let best,score=Infinity;
    function visit(axis){
      if(axis<spec.axes.length){
        for(let i=0;i<spec.axes[axis].steps.length;i++){
          pick[axis]=i;visit(axis+1);
        }
        return;
      }
      if(!kit.testPlan(spec,pick).ok)return;
      for(let i=0;i<pick.length;i++)for(const direction of [-1,1]){
        const near=pick.slice();
        near[i]+=direction;
        const other=kit.testPlan(spec,near);
        if(!other||other.ok)continue;
        const distance=spec.axes.reduce((sum,a,j)=>sum+Math.abs(a.start-near[j])/a.steps.length,0);
        // Prefer the variable named in the teacher's comparison prompt.
        // Some tasks have several valid neighbors, including a calibration
        // tick that would obscure the phenomenon under discussion.
        const prefer=spec.focus!=null&&spec.focus!==i ? 2*pick.length : 0;
        const cost=prefer+distance+(same(initial(spec),near)?pick.length:0);
        if(cost<score){score=cost;best={near,pass:pick.slice(),axis:i};}
      }
    }
    visit(0);
    return best;
  }
  // Keep the extra instruments off the critical path. A deep link needs
  // exactly one curriculum module. The gallery can reuse the same drawings.
  function path(m,topic){
    if(m.kind==="S")return "forecast";
    const family=topic<5?"mech":topic<9?"wave":"em";
    return family+"-"+({B:"signal",E:"signal",P:"limit",T:"limit",D:"control",R:"control"})[m.kind];
  }
  function prepare(m){
    const modules=new Map([["view",()=>kit.fieldwork.open]]);
    if(m)modules.set("space",()=>kit.fieldwork.instrument);
    else modules.set("shelf",()=>kit.fieldwork.library);
    for(const [id,,,topic] of kit.catalog){
      if(m&&id!==m.id)continue;
      const source=path(kit.cases.get(id),topic);
      modules.set(source,()=>labs.has(id));
      if(m)modules.set(source+"-guide",()=>guides.has(id));
    }
    return Promise.all(Array.from(modules,([unit,ready])=>
      kit.spatial.load("js/missions/field-"+unit+".js",ready)));
  }
  kit.field=field;
  kit.fieldGuide=fieldGuide;
  kit.fieldwork={labs,guides,hasSpace,initial,valid,key,previous,same,read,measure,tested,grip,adjust,label,pair,limit,path,prepare};
})(window.ProbeLab);
