/* Apply a measurement to a different instrument. The second model cannot
 * receive an unknown sample or an unverified turning point. An old completed
 * meter record remains readable but carries no claim about this task. */
(function(kit){
  "use strict";
  const B=kit.inquiry,jobs=new Map();
  function add(id,title,make,brief){
    const m=kit.cases.get(id);
    if(!kit.applicationKind(m)||!title||jobs.has(id)||typeof make!=="function")
      throw Error("application "+id);
    jobs.set(id,{title,make,brief});
  }
  const has=m=>!!m&&kit.cases.get(m.id)===m&&jobs.has(m.id);
  const valid=r=>Number.isInteger(r)&&r>=0&&r<3;
  function begin(m,s,round=Math.floor(Math.random()*3)){
    if(!has(m)||!valid(round))return s;
    for(const k of ["evidence","answer","before","tried","earlier","reason","opened"])delete s[k];
    s.round=round;s.certified=false;s.done=false;
    return s;
  }
  function measuredRange(m,v,rows){
    // Use only reported values. All S tasks have distinct displayed
    // readings. The first and last entries bound the observed range.
    const ordered=rows.map(k=>[k,+kit.read(m,v,k).values[0]]).sort((a,b)=>a[1]-b[1]||a[0]-b[0]);
    return [ordered[0][0],ordered.at(-1)[0]];
  }
  function open(m,s){
    if(!has(m)||!valid(s.round)||kit.calibration(m,s)!=="won")return null;
    const blind=m.kind==="B",job=jobs.get(m.id);
    const pair=m.kind==="T"||m.kind==="P",dual=kit.two(m);
    const range=m.kind==="S";
    const keys=range?measuredRange(m,s.v,s.rows):blind?s.rows.slice():pair?s.pick.slice().sort((a,b)=>a-b):
      dual?[s.rows.find(k=>k!==s.cursor),s.cursor]:[s.cursor-1,s.cursor,s.cursor+1];
    const c=B.context(m,s.v,keys);
    if(!c)return null;
    c.round=s.round;
    c.sample=blind?m.zs[s.pick[0]].n:null;
    c.anchor=blind||pair||range?null:c.rows[1];
    const plan=job.make(c);
    if(!plan||!plan.ask||!plan.hint||!plan.axes?.length||plan.axes.length>6||
      !["draw","grips","live","judge"].every(k=>typeof plan[k]==="function"))
      throw Error("invalid application "+m.id);
    plan.keys=keys;
    const finding=blind?m.z+" · "+m.zs[s.pick[0]].text:
      pair||range?m.x+" "+keys.map(k=>m.xs[k].text).join(" / ")+"  →  "+m.y[0]+" "+c.rows.map(row=>row.values[0]).join(" / "):
      (dual?m.x+" "+m.xs[c.anchor.i].text+" · "+m.z+" "+m.zs[c.anchor.j].text:m.x+" "+m.xs[s.cursor].text)+
      "  →  "+m.y.map((name,i)=>name+" "+c.anchor.values[i]).join(" · ");
    const lead="量測結果"+" · "+finding;
    return {title:job.title,lead,plan,c};
  }
  function certify(m,s){
    const task=open(m,s);
    if(!task)return false;
    B.reconcile(s,task.plan);
    s.opened=true;s.certified=true;
    return true;
  }
  function grade(m,s){
    if(s.certified!==true)return "apply";
    const plan=open(m,s)?.plan;
    return plan&&B.same(s.evidence,plan.keys)&&B.valid(plan,s.answer)&&
      plan.judge(s.answer.slice()).ok===true?"won":"apply";
  }
  function restore(m,s,raw){
    if(!has(m))return s;
    if(!valid(raw.round))return begin(m,s,0);
    begin(m,s,raw.round);
    if(raw.certified!==true)return s;
    const task=open(m,s);
    if(!task||!B.same(raw.evidence,task.plan.keys)||!B.valid(task.plan,raw.answer))return s;
    s.certified=true;
    return B.restoreDrawing(s,raw,task.plan);
  }
  // For a class, construct real evidence and check it against the same
  // rule as a student. Never preload the second instrument's solution.
  function demo(m,round,sample){
    if(!has(m)||!valid(round))return null;
    const v=sample??round%kit.variants(m);
    const s=begin(m,kit.fresh(m,v),round);
    if(m.kind==="S"){
      const x=m.xs.map((_,k)=>k);
      const [lo,hi]=measuredRange(m,v,x);
      const mid=x.find(k=>k!==lo&&k!==hi);
      s.rows=[[lo,hi],[mid,lo],[hi,mid]][round];s.cursor=s.rows[1];
      if(certify(m,s))return s;
    }else if(m.kind==="P"||m.kind==="T"){
      for(let i=0;i<m.xs.length;i++)for(let j=i+1;j<m.xs.length;j++){
        s.cursor=j;s.pick=[i,j];s.rows=s.pick.slice();
        if(certify(m,s))return s;
      }
    }else if(kit.two(m)){
      for(let k=0;k<kit.count(m);k++){
        s.cursor=k;s.rows=[k?0:1,k];
        if(certify(m,s))return s;
      }
    }else if(m.kind==="E"){
      for(let k=1;k+1<m.xs.length;k++){
        s.cursor=k;s.rows=[k-1,k,k+1];
        if(certify(m,s))return s;
      }
    }else{
      s.pick=[v];
      // Prefer the shortest conclusive comparison that changes the meter.
      // Flat pairs are sometimes the observation that rules out all rivals.
      let flat;
      for(let d=1;d<m.xs.length;d++)for(let k=0;k+d<m.xs.length;k++){
        s.cursor=k+d;s.rows=[k,k+d];
        if(kit.calibration(m,s)!=="won")continue;
        if(kit.read(m,v,k).values[0]!==kit.read(m,v,k+d).values[0]){
          if(certify(m,s))return s;
        }else flat??=s.rows;
      }
      if(flat){
        s.rows=flat;s.cursor=flat[1];
        if(certify(m,s))return s;
      }
      s.rows=[];
      for(let k=0;k<m.xs.length;k++){
        s.cursor=k;s.rows.push(k);
        if(certify(m,s))return s;
      }
    }
    throw Error("missing calibration "+m.id);
  }
  kit.consequence={jobs,add,has,begin,open,certify,grade,restore,demo};
})(window.ProbeLab);
// Load subject modules after this registry and before the mission UI.
