/* node tools/tests/inquiry-wave-test.js from the site root.
   No answer key, variant data, or fixture list is needed. */
"use strict";
const fs=require("node:fs"),assert=require("node:assert/strict"),win={};
const read=name=>fs.readFileSync("js/missions/"+name+".js","utf8");
for(const file of ["engine","catalog","wave","scene","inquiry"])new Function("window",read(file))(win);
const P=win.ProbeLab,I=P.inquiry;
let current="",frames=0,jobs=0,variants=0,states=0;
const ok=(test,note)=>assert(test,current+" "+note);
const text=value=>typeof value==="string"&&value.trim()!==""&&!/NaN|Infinity|undefined|\uFFFD/.test(value);
const finite=(x,y)=>Number.isFinite(x)&&Number.isFinite(y);
for(const name of ["L","A","C","R","P","S","W","wave"]){
  P.art.tools[name]=(...args)=>{
    ok(args.every(v=>typeof v!=="number"||Number.isFinite(v)),"invalid "+name);
    if(name==="C")ok(args[2]>=0,"negative radius");
    if(name==="R")ok(args[2]>=0&&args[3]>=0,"negative size");
    if(name==="W")ok(text(String(args[2])),"invalid label");
    if(name==="P")ok(args[0].length>1&&args[0].every(([x,y])=>finite(x,y)),"invalid polyline");
    frames++;
  };
}
for(const file of ["kit","1","2","3"])new Function("window",read("inquiry-wave-"+file))(win);
assert.equal(I.jobs.size,83);
let state=42719;
const pick=n=>Math.floor((state=(Math.imul(1664525,state)+1013904223)>>>0)/2**32*n);
function find(plan,a=[]){
  if(a.length===plan.axes.length){states++;return plan.judge(a).ok?a:null;}
  for(let i=0;i<=plan.axes[a.length].last;i++){
    const answer=find(plan,a.concat(i));
    if(answer)return answer;
  }
  return null;
}
function inspect(plan,a,t){
  ok(I.valid(plan,a),"invalid setting");
  const old=a.slice(),prev=frames;
  plan.draw(a,t);
  ok(frames>prev,"empty diagram");
  const result=plan.judge(a);
  ok(typeof result.ok==="boolean"&&text(result.note)&&text(plan.live(a)),"incomplete feedback");
  const grips=I.grips(plan,a);
  for(let i=0;i<a.length;i++)ok(grips.some(g=>g.indices.includes(i)),"axis absent "+i);
  for(const g of grips){
    ok(finite(g.x,g.y)&&g.x>=14&&g.x<=466&&g.y>=14&&g.y<=226,"offscreen grip");
    if(!g.tap){
      const still=I.apply(plan,a,g,[g.x+7,g.y-8],[g.x+7,g.y-8]);
      assert.deepEqual(still,a,current+" off-centre grab jumped");
    }
    if(g.points)ok(g.points.length>1&&g.points.every(([x,y])=>finite(x,y)),"nonfinite track");
    for(const p of [[g.x,g.y],[0,0],[480,240],[pick(480),pick(240)]]){
      ok(I.valid(plan,I.apply(plan,a,g,p)),"pointer returned invalid setting");
    }
  }
  assert.deepEqual(a,old,current+" state mutation");
}
function perform(plan,target){
  let a=I.start(plan);
  for(let pass=0;pass<4&&a.some((v,i)=>v!==target[i]);pass++){
    for(let j=0;j<I.grips(plan,a).length;j++){
      const g=I.grips(plan,a)[j], [i,k]=g.indices;
      if(g.indices.every(index=>a[index]===target[index]))continue;
      let pos;
      if(g.type==="rail")pos=g.points[target[i]];
      if(g.type==="pad")pos=g.points.find(p=>p[2]===target[i]&&p[3]===target[k]);
      if(g.type==="handle"){
        if(g.tap)pos=[g.x,g.y];
        else{
          const dest=I.grips(plan,target)[j];
          pos=[dest.x,dest.y];
        }
      }
      ok(pos,"missing destination");
      a=I.apply(plan,a,g,pos);
    }
  }
  ok(plan.judge(a).ok,"unreachable via grips "+JSON.stringify({target,a}));
}
function pitch(plan,start){
  for(const g of I.grips(plan,start))if(!g.tap){
    for(const i of g.indices){
      let old;
      for(let j=0;j<=plan.axes[i].last;j++){
        const a=start.slice();a[i]=j;
        const h=I.grips(plan,a)[g.index];
        if(old)ok(Math.hypot(h.x-old.x,h.y-old.y)>=3.7-1e-8,"subpixel increment "+i+" "+j);
        old=h;
      }
    }
  }
}
for(const [id] of P.catalog.slice(72,155)){
  const m=P.cases.get(id),rows=Array.from({length:P.count(m)},(_,i)=>i);
  jobs++;
  for(let v=0;v<P.variants(m);v++){
    current=id+" #"+v;
    variants++;
    for(const one of [[],[rows.at(-1)]])ok(text(I.open(m,v,one).plan.need),"missing evidence instruction");
    for(const keys of [rows,rows.slice().reverse()]){
      const {c,plan}=I.open(m,v,keys);
      if(m.kind==="B")ok(c.variant==null&&c.rows.every(r=>r.j===0&&r.z==null),"sample leak");
      ok(!plan.need&&plan.keys.length>=2,"complete notebook unavailable");
      const start=I.start(plan);
      ok(!plan.judge(start).ok,"initial state passes");
      for(const axis of plan.axes)for(let i=0;i<=axis.last;i++)ok(text(axis.label(i)),"bad axis label");
      const values=find(plan);
      ok(values,"no solution");
      ok(I.open(m,v,plan.keys).plan.judge(values).ok,"missing proof after reopen");
      inspect(plan,start,0);inspect(plan,values,1);
      inspect(plan,plan.axes.map(a=>0),.35);inspect(plan,plan.axes.map(a=>a.last),.78);
      for(let j=0;j<5;j++)inspect(plan,plan.axes.map(a=>pick(a.last+1)),.56);
      perform(plan,values);
      pitch(plan,start);
      const log={v,rows:keys,evidence:plan.keys,answer:values,done:true,opened:true,boardVersion:plan.boardVersion};
      ok(I.restore(m,log).done,"valid pupil record lost");
      ok(!I.restore(m,{...log,answer:start}).done,"unearned completion");
      for(const [j,k] of start.entries())for(const d of [-1,1]){
        const a=start.slice();a[j]=k+d;
        if(I.valid(plan,a))ok(!plan.judge(a).ok,"single tick wins "+a);
      }
    }
  }
}
// Targeted regression checks use the rounded readings in the notebook.
// They deliberately reconstruct acceptance independently of each renderer.
function verify(id,v,keys,correct,boardVersion){
  current=id+" #"+v+" rows "+keys;
  const {plan:p,c}=I.open(P.cases.get(id),v,keys,{boardVersion});
  ok(!p.need,"evidence unexpectedly rejected");
  let winners=[];
  function visit(a){
    if(a.length<p.axes.length){
      for(let i=0;i<=p.axes[a.length].last;i++)visit([...a,i]);
      return;
    }
    const pass=p.judge(a).ok;
    ok(pass===correct(a,c),"model mismatch at "+a);
    if(pass)winners.push(a);
  }
  visit([]);
  ok(winners.length>0,"no matching settings");
  return winners;
}
const near=(x,y,h)=>Math.abs(x-y)<=h+1e-9;
const sample=(id,v,keys)=>I.open(P.cases.get(id),v,keys).c.rows;
for(const rows of [[44,45],[46,44]]){
  const records=sample("lens",0,rows),z=records[0].z;
  const [s,l]=records.map(r=>r.ys[1]).sort((x,y)=>x-y);
  const limit=Math.floor(s-z-2),foot=i=>Math.max(z+1+i,l-z-1-i);
  const opt=Math.min(...Array.from({length:limit+1},(_,i)=>foot(i)));
  const answers=verify("lens",0,rows,([i,j])=>i+j===limit&&near(foot(i),opt,1e-8));
  assert.deepEqual(answers,rows[0]===44?[[1,27]]:[[6,22],[7,21]]);
}
for(const [v,h] of [1,2,3,4].entries()){
  for(const rows of [[0,1],[1,0],[4,0]]){
    const [a,b]=sample("string-wave-speed",v,rows).map(r=>r.ys[0]);
    verify("string-wave-speed",v,rows,([i,j])=>{
      const distance=5+i,amp=h*(.3+.05*j);
      const impedanceRatio=a/b;
      return near(distance,20/impedanceRatio,.5)&&near(amp,2*h/(1+impedanceRatio),.025*h);
    });
  }
}
for(let v=0;v<4;v++){
  const rows=sample("doppler",v,[0,1]);
  // Direct dot product with the unit ray from microphone to source.
  const diff=Array.from({length:72},(_,i)=>{
    const a=i*Math.PI/36,x=2+Math.cos(a),y=Math.sin(a);
    const radial=(-x*(-40*y)-y*(40*Math.cos(a)))/Math.hypot(x,y);
    return Math.max(...rows.map(r=>Math.abs(1+radial/340-r.ys[0]/r.x)));
  });
  verify("doppler",v,[0,1],([i])=>near(diff[i],Math.min(...diff),1e-11));
}
for(const [v,levels] of [[.04,.02],[.085,1/9+.02],[.04,1/9+.02]].entries()){
  // Prove that all original two-column answers are still available.
  verify("sound-properties",v,[1,2],a=>a.every((n,j)=>near(n*.005,levels[j],.0025)),1);
  // Same two readings in the revised phase-sensitive repair.
  const [order,correction]=[[5,-.15],[4,.275],[5,-.20]][v];
  verify("sound-properties",v,[1,2],([i,j])=>i+3===order&&near((j-20)/40,correction,1e-9));
}
for(const rows of [[0,2],[0,3],[1,2],[1,3]]){
  const [A,B]=sample("rgb-color-mixing",0,rows).map(r=>r.ys[0]);
  const wanted=63*(20-B)/(A-B);
  verify("rgb-color-mixing",0,rows,a=>near(parseInt(a.join(""),2),wanted,.5));
}
for(const rows of [[0,9],[1,4],[5,6]]){
  const [close,far]=sample("fresnel-diffraction",0,rows).map(r=>r.ys[0]);
  verify("fresnel-diffraction",0,rows,([i])=>near(.5**2-(.5*Math.sqrt(i/60))**2,.25*far/close,.25/120));
}
for(const rows of [[0,1],[0,3],[2,3],[3,1]]){
  const [top,bottom]=sample("gas",0,rows).map(r=>r.ys[0]);
  const holding=(x,y)=>Math.abs(top*x-bottom*y)<=60+1e-7?Math.min(top*x,bottom*y):0;
  let max=0;
  for(let x=0;x<=15;x++)for(let y=0;y<=15;y++)if(!(x&y))max=Math.max(max,holding(x,y));
  verify("gas",0,rows,a=>{
    const x=a.reduce((s,t,i)=>s+(t===0?1<<i:0),0);
    const y=a.reduce((s,t,i)=>s+(t===2?1<<i:0),0);
    return near(holding(x,y),max,1e-8);
  });
}
for(let v=0;v<4;v++){
  const {target,rows}=I.open(P.cases.get("heat-conduction"),v,[0,4]).c;
  const K=rows.map(r=>(r.x+4*r.z)*r.ys[0]).reduce((s,t)=>s+t)/2;
  const errs=Array.from({length:83},(_,i)=>{
    const L1=15+5*i,L2=440-L1;
    return Math.abs(K/(L1*L2/440)-target);
  });
  const answers=verify("heat-conduction",v,[0,4],([i])=>near(errs[i],Math.min(...errs),1e-8));
  ok(answers.length===2&&answers[0][0]+answers[1][0]===82,"mirrored frame rejected");
}
{
  const m=P.cases.get("brewster-angle"),{plan}=I.open(m,0,[7,3]);
  assert(plan.judge([1,0,0]).ok);
  assert(Math.abs(I.start(plan)[0]-1)>1);
}

console.log("PASS inquiry wave",{jobs,variants,states,primitives:frames});
