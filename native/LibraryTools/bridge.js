/* One bridge per active native lab. Only discrete dial positions come from
   the UI. A sealed sample's index is excluded from the hardware and board. */
var laboratory=(function(K) {
  const B=K.inquiry;
  let m,device,plan,model,v,rows,guide;
  const figure=a=>plan.axes.map(({label},i)=>String(label(a[i])));
  const out=value=>JSON.stringify(value);
  function select(id,variant,evidence,revision=0,keys=[],answer=[]){
    m=K.cases.get(id);
    if(!m||!Number.isInteger(variant)||variant<0||variant>=K.variants(m))throw RangeError(id);
    v=variant;device=K.measure.device(m);rows=evidence;
    let choice=B.open(m,v,rows);
    if(B.jobs.get(id).previous && (revision===1 || revision===0 && answer.length)){
      const original=B.open(m,v,rows,{boardVersion:1});
      const before=original.plan;
      // A saved answer without a version came from the original publication.
      // Its indices have meaning only on its own axes and observations.
      if(revision===1 || !before.need && B.same(keys,before.keys) && B.valid(before,answer)){
        choice=original;
      }
    }
    plan=choice.plan;
    const next=plan.need?B.example(m,v,rows,plan)?.find(k=>!rows.includes(k)):null;
    const demo=B.example(m,v);
    const samples=rows.map(k=>K.read(m,v,k).values);
    const axes=plan.axes?.map(a=>({name:a.name,start:a.start,
        steps:Array.from({length:a.last+1},(_,i)=>String(a.label(i)))}));
    return out({samples,next,demo,keys:plan.keys,need:plan.need,ask:plan.ask,hint:plan.hint,axes,
      boardVersion:plan.boardVersion,previousTitle:plan.boardVersion===1?choice.title:undefined,
      previousLead:plan.boardVersion===1?choice.lead:undefined});
  }
  function instrument(k,ref,t,preview){
    if(!Number.isFinite(t)||!Number.isInteger(k)||k<0||k>=K.count(m))throw RangeError(m.id);
    const state={v,rows,reference:ref};
    const frame=device.frame(state,k,t,preview);
    model=K.spatial.build("measure-"+m.id,frame);
    return out({...model,display:frame.state.base.show?K.read(m,v,k).values:null});
  }
  function pick(k,key,points){return device.select(k,key,points);}
  function begin(index,projection,width,height,room){
    const part=model.parts[index];
    let i=0;
    guide=K.spatial.guide(part,p=>p===part.at?projection.at(-1):projection[i++],width,height,room?.length===4?room:undefined);
    if(!guide)return out(null);
    return out({track:guide.track.map(([x,y])=>[x,y]),pad:guide.pad,
      ticks:guide.ticks,start:[guide.start.x,guide.start.y],precision:!!guide.precision});
  }
  function move(k,key,dx,dy){
    if(!guide)return out(null);
    const hit=guide.read(dx,dy);
    if(!hit)return out(null);
    return out({cursor:pick(k,key,hit.value),point:hit.point.slice(0,2)});
  }
  function describe(a){
    if(!B.valid(plan,a))return out(null);
    const grips=B.grips(plan,a).map(({indices,x,y,radius,color,tap,mark,name,type,targets})=>
      ({indices,x,y,radius,color,tap:!!tap,mark:!!mark,name:name||"",type,port:!!targets}));
    return out({marks:K.art.paint(plan,a,1),grips,live:plan.live(a.slice()),values:figure(a)});
  }
  function locate(a,x,y){
    if(!B.valid(plan,a))return -1;
    const grips=B.grips(plan,a);
    let best=Infinity,id=-1;
    for(const g of grips){
      const d=Math.hypot(x-g.x,y-g.y);
      if(d<=Math.max(14,g.radius)&&d<best){best=d;id=g.index;}
    }
    if(id>=0)return id;
    for(const g of grips)if(g.points)for(const p of g.points){
      const d=Math.hypot(x-p[0],y-p[1]);
      if(d<=14&&d<best){best=d;id=g.index;}
    }
    return id;
  }
  function moveGrip(a,index,px,py,x,y){
    if(!B.valid(plan,a))return out(null);
    const g=B.grips(plan,a)[index];
    if(!g)return out(null);
    return out(B.apply(plan,a,g,[x,y],[px,py]));
  }
  function check(a){
    return out(B.valid(plan,a)?plan.judge(a.slice()):null);
  }
  return {select,instrument,pick,begin,move,describe,locate,moveGrip,check};
})(window.ProbeLab);
