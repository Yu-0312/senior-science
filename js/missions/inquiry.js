/* A problem-specific investigation can use the pupil's observations,
   but cannot see the answer to an identification task. Store only indices.
   The drawing, feedback and assessment are always rebuilt from the log. */
(function(kit){
  "use strict";
  const jobs=new Map(),mint=kit.art.tools.mint;
  const coordinate=([x,y])=>Number.isFinite(x)&&Number.isFinite(y);
  function register(id,title,lead,make){
    if(jobs.has(id)||!kit.cases.has(id)||!title||!lead||typeof make!=="function")throw Error("inquiry "+id);
    jobs.set(id,{title,lead,make});
  }
  // Revised investigations keep their own physics and grades. A pupil who
  // previously recorded an answer must be able to inspect it, including a
  // failed attempt. The next fresh run always uses the current problem.
  function revise(id,title,lead,make){
    const previous=jobs.get(id);
    if(!previous||previous.previous||!title||!lead||typeof make!=="function")throw Error("revision "+id);
    jobs.set(id,{title,lead,make,previous});
  }
  function axis(name,last,start=0,label=String){
    if(!name||!Number.isSafeInteger(last)||last<1||!Number.isInteger(start)||start<0||start>last||typeof label!=="function")
      throw RangeError("axis "+name);
    return {name,last,start,label};
  }
  const choice=(name,labels,start=0)=>axis(name,labels.length-1,start,i=>String(labels[i]));
  const line=(last,x1,y1,x2,y2)=>Array.from({length:last+1},(_,i)=>[x1+(x2-x1)*i/last,y1+(y2-y1)*i/last]);
  function rail(i,points,color=mint){
    return {type:"rail",indices:[i],points,color};
  }
  function pad(i,j,points,color=mint){
    return {type:"pad",indices:[i,j],points,color};
  }
  function handle(indices,x,y,change,color=mint,{tap=false,radius=24,name="",mark=true}={}){
    return {type:"handle",indices,x,y,change,color,tap,radius,name,mark};
  }
  function context(m,v,keys){
    if(!Number.isInteger(v)||v<0||v>=kit.variants(m)||!Array.isArray(keys)||
        keys.length>kit.count(m)||new Set(keys).size!==keys.length||
        keys.some(k=>!Number.isInteger(k)||k<0||k>=kit.count(m)))return null;
    const twin=kit.two(m),dual=twin||m.kind==="B";
    const c={id:m.id,kind:m.kind,x:m.x,z:dual?m.z:"",y:m.y.slice(),
      xs:m.xs.map(t=>t.n),zs:dual?m.zs.map(t=>t.n):[],
      xt:m.xs.map(t=>t.text),zt:dual?m.zs.map(t=>t.text):[],
      target:m.kind==="R"?m.rule[v]:null,variant:["R","S"].includes(m.kind)?v:null,
      rows:keys.map((k,index)=>{
        const d=kit.read(m,v,k);
        return {n:index+1,k,i:d.i,j:twin?d.j:0,x:d.x,z:twin?d.z:null,values:d.values,ys:d.values.map(Number)};
      })};
    return c;
  }
  function open(m,v,keys,state){
    const current=jobs.get(m.id);
    const job=state?.boardVersion===1&&current?.previous?current.previous:current;
    const c=context(m,v,keys);
    if(!job||!c)return null;
    const plan=job.make(c);
    if(current.previous&&plan)plan.boardVersion=job===current?2:1;
    if(!plan?.need){
      if(!Array.isArray(plan?.keys)||new Set(plan.keys).size<2||!plan.keys.every(k=>keys.includes(k))||
          !Array.isArray(plan.axes)||plan.axes.length<1||plan.axes.length>6||!plan.ask||!plan.hint||
          !["draw","grips","live","judge"].every(k=>typeof plan[k]==="function"))throw Error("invalid inquiry "+m.id);
    }
    return {title:job.title,lead:job.lead,c,plan};
  }
  const start=plan=>plan.axes.map(t=>t.start);
  function valid(plan,a){
    return Array.isArray(a)&&!!plan?.axes&&plan.axes.length===a.length&&
      plan.axes.every(({last},i)=>Number.isInteger(a[i])&&a[i]>=0&&a[i]<=last);
  }
  function grips(plan,a){
    if(!valid(plan,a))return [];
    return plan.grips(a.slice()).map((g,index)=>{
      const [i,j]=g.indices;
      if(g.indices.some(k=>!Number.isInteger(k)||!plan.axes[k]))throw RangeError("grip axis");
      const p=g.type==="rail"?g.points[a[i]]:g.type==="pad"?g.points.find(([, ,x,y])=>x===a[i]&&y===a[j]):[g.x,g.y];
      if(!p||!coordinate(p))throw RangeError("grip point "+index);
      return {radius:24,mark:true,...g,x:p[0],y:p[1],index};
    });
  }
  // from and point use the same local coordinates. Dragging from the
  // edge of a handle must not snap it to the centre of the fingertip.
  function apply(plan,a,g,point,from=[g.x,g.y]){
    if(!valid(plan,a)||!coordinate(point)||!coordinate(from))return a;
    if(g.type==="handle"){
      const changed=g.change(a.slice(),point.slice(),from.slice());
      return valid(plan,changed)?changed:a;
    }
    const x=point[0]-from[0]+g.x,y=point[1]-from[1]+g.y;
    let distance=Infinity,index=0;
    g.points.forEach(([px,py],i)=>{
      const d=(x-px)**2+(y-py)**2;
      if(d<distance){distance=d;index=i;}
    });
    // A peg or a probe can miss the plate. Keep ordinary tracks unbounded.
    // Distances are in diagram units, relative to the original grip point.
    if(Number.isFinite(g.reach)&&(x<0||x>480||y<0||y>240||distance>g.reach*g.reach))return a;
    const result=a.slice();
    if(g.type==="rail")result[g.indices[0]]=index;
    else{
      result[g.indices[0]]=g.points[index][2];
      result[g.indices[1]]=g.points[index][3];
    }
    return valid(plan,result)?result:a;
  }
  const same=(a,b)=>Array.isArray(a)&&Array.isArray(b)&&a.length===b.length&&a.every((k,i)=>b[i]===k);
  const key=m=>kit.storeKey(m,false)+":board-v1";
  function prepare(m){
    const meter=kit.measure?.prepare?.(m,true);
    if(jobs.has(m.id))return meter||Promise.resolve();
    const files=kit.measure.source(m.id);
    const helpers={mech:"inquiryMech",wave:"inquiryWave",em:"inquiryEM"};
    const fetch=(path,ready)=>kit.spatial.load(path.replace("measure-","inquiry-"),ready);
    const drawing=fetch(files.kit,()=>kit[helpers[files.team]])
      .then(()=>fetch(files.module,()=>jobs.has(m.id)));
    return Promise.all([meter,drawing]).then(()=>{
      if(!jobs.has(m.id))throw Error("missing inquiry "+m.id);
    });
  }
  // An answer belongs to the readings it used. Changing the focus, adding a
  // reading not in the model, and switching projection all preserve the work.
  function reconcile(s,plan){
    if(plan.boardVersion)s.boardVersion=plan.boardVersion;
    if(plan.need||!same(s.evidence,plan.keys)||!valid(plan,s.answer)){
      delete s.tried;delete s.answer;delete s.evidence;delete s.before;
      delete s.earlier;delete s.reason;
      s.done=false;
      if(plan.need)s.opened=false;
      else{s.evidence=plan.keys.slice();s.answer=start(plan);}
    }
    return s;
  }
  // Pupil writing is optional, plain text, and never an input to grading.
  const writing=value=>typeof value==="string"?value.slice(0,180).replace(/[\u0000-\u001f\u007f]/g," ").replace(/[\ud800-\udfff]/gu,"�"):"";
  // A student can come back to the same instrument with a question from
  // another lesson. Keep the questions distinct, even across languages.
  function question(m,source=m.id){
    const item=kit.inquiry.paths?.get(source);
    if(!item)return null;
    if(source===m.id)return {source,ask:item.predict,settings:item.settings};
    if(item.to===m.id)return {source,ask:item.bridge,settings:item.compare};
    return null;
  }
  // Only look up the meter for conditions that have actually been recorded.
  // In particular a sealed sample has no public second control.
  function examples(m,s,q){
    const dual=kit.two(m);
    return q.settings.map(value=>{
      const [x,z]=Array.isArray(value)?value:[value];
      const i=m.xs.findIndex(item=>item.n===x),j=dual?m.zs.findIndex(item=>item.n===z):0;
      if(i<0||j<0||dual!==(z!==undefined))return null;
      const k=kit.key(m,i,j),number=s.rows.indexOf(k)+1;
      const condition=m.xs[i].text+(dual?" · "+m.zs[j].text:"");
      return {condition,number,values:number?kit.read(m,s.v,k).values:null};
    }).filter(Boolean);
  }
  // Notes are optional, scoped to this attempt and never used as proof.
  // At most three prompts can address an instrument (its own and two links).
  function restoreThoughts(m,s,raw){
    if(!Array.isArray(raw?.thoughts)||raw.v!==s.v)return;
    const notes=[];
    for(const entry of raw.thoughts.slice(0,3)){
      const source=entry?.source;
      if(typeof source!=="string"||!question(m,source)||notes.some(note=>note.source===source))continue;
      const before=writing(entry.before),after=s.rows.length?writing(entry.after):"";
      if(before.trim()||after.trim())notes.push({source,before,after});
    }
    if(notes.length)s.thoughts=notes;
  }
  function write(m,s,source,phase,value){
    if(typeof source!=="string"||phase!==(s.rows.length?"after":"before")||!question(m,source))return false;
    const notes=s.thoughts||[];
    let item=notes.find(note=>note.source===source);
    if(!item){item={source,before:"",after:""};notes.push(item);}
    item[phase]=writing(value);
    if(!item.before.trim()&&!item.after.trim())notes.splice(notes.indexOf(item),1);
    if(notes.length)s.thoughts=notes;
    else delete s.thoughts;
    return true;
  }
  // Ignore stored explanations, marks and any data from the other grader.
  // The case, display precision and rubric are authoritative on every load.
  function restore(m,raw){
    const s=kit.restore(m,raw&&{v:raw.v,rows:raw.rows,cursor:raw.cursor,reference:raw.reference});
    restoreThoughts(m,s,raw);
    if(!s.rows.length||!jobs.has(m.id))return s;
    const revised=jobs.get(m.id).previous;
    if(revised&&raw.boardVersion!==undefined&&raw.boardVersion!==1&&raw.boardVersion!==2)return s;
    const fits=p=>!p.need&&same(raw.evidence,p.keys)&&valid(p,raw.answer);
    let plan;
    if(revised&&raw.boardVersion!==2&&Array.isArray(raw.answer)){
      const past=open(m,s.v,s.rows,{boardVersion:1}).plan;
      // Untagged web notebooks predate per-problem revisions. Preserve the
      // previous geometry only when the actual observations still support it.
      if(fits(past))plan=past;
      else if(raw.boardVersion===1)return s;
    }
    if(!plan)plan=open(m,s.v,s.rows).plan;
    return restoreDrawing(s,raw,plan);
  }
  function restoreDrawing(s,raw,plan){
    if(!plan||plan.need||!same(raw.evidence,plan.keys)||!valid(plan,raw.answer))return s;
    if(plan.boardVersion)s.boardVersion=plan.boardVersion;
    s.evidence=plan.keys.slice();s.answer=raw.answer.slice();
    if(valid(plan,raw.before)&&!same(raw.before,s.answer))s.before=raw.before.slice();
    if(valid(plan,raw.tried)&&!plan.judge(raw.tried.slice()).ok)s.tried=raw.tried.slice();
    s.done=raw.done===true&&plan.judge(s.answer.slice()).ok===true;
    if(s.done){
      delete s.before;delete s.tried;
      if(valid(plan,raw.earlier)&&!plan.judge(raw.earlier.slice()).ok)s.earlier=raw.earlier.slice();
      const text=writing(raw.reason);
      if(text)s.reason=text;
    }
    s.opened=raw.opened===true;
    return s;
  }
  // Get a small, sufficient demonstration set without knowing any solution.
  // Try the student's existing observations first when suggesting a setting.
  function example(m,v,rows=[],state){
    const keys=Array.from({length:kit.count(m)},(_,i)=>i).filter(i=>!rows.includes(i));
    let all=rows.slice(),p=open(m,v,all,state).plan;
    for(const k of keys){
      if(!p.need)break;
      all.push(k);p=open(m,v,all,state).plan;
    }
    if(p.need)return null;
    const keep=all.filter(k=>rows.includes(k)||p.keys.includes(k));
    return open(m,v,keep,state).plan.need?all:keep;
  }
  function demo(m,v,step){
    const s=kit.fresh(m,v);
    if(!step)return s;
    const rows=example(m,v);
    if(!rows)return s;
    s.rows=step===1?rows.slice(0,1):rows;
    s.cursor=s.rows.at(-1);s.opened=step===3;
    return s;
  }
  kit.inquiry={register,revise,jobs,axis,choice,line,rail,pad,handle,open,start,valid,grips,apply,
    context,same,key,prepare,restore,restoreDrawing,reconcile,example,demo,writing,question,examples,restoreThoughts,write};
})(window.ProbeLab);
