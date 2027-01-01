// node tools/tests/consequence-projection-em-test.js [site root] [instrument path]
// No fixtures or browser packages required. Rebuild each S reading range
// from the public measurement API and check all discrete outcomes.
"use strict";
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const [root=process.env.PL_ROOT||path.join(__dirname,"../.."),replacement]=process.argv.slice(2).filter(x=>!x.startsWith("--"));
const src=path.resolve(root,"js/missions");
const env={},doc={createElementNS(_,tag){
  const attr={};
  return {localName:tag,attr,textContent:"",getAttribute:k=>attr[k],setAttribute(k,v){attr[k]=v;}};
}};
function run(f){new Function("window","document",fs.readFileSync(f,"utf8"))(env,doc);}
for(const f of ["engine","catalog","scene","em","inquiry","consequence"])run(path.join(src,f+".js"));
const K=env.ProbeLab,B=K.inquiry,C=K.consequence,ids=[...K.cases.values()].filter(m=>m.kind==="S").map(m=>m.id);
assert.equal(ids.length,10,"unexpected EM S coverage");
run(replacement||path.join(src,"projection-em.js"));
assert.deepEqual([...C.jobs.keys()],ids,"one instrument per S experiment");
const stats={cases:ids.length,pairs:0,ranges:0,legacy:0,plans:0,states:0,accepted:0,frames:0,paths:0,restored:0,minGap:Infinity};

// Independent references compute physical decisions from the displayed
// measured range. None reads a proposed example or its feedback.
const angle=Math.PI/180,close=(x,y,d=0)=>Math.abs(x-y)<=d+1e-8;
const range=n=>Array.from({length:n},(_,i)=>i);
function reference(c){
 const [lo,hi]=c.rows.map(t=>Number(t.values[0])),r=c.round;
 switch(c.id){
 case "resistors":{
   const request=[[1,2],[2.5,1.5],[4,3]][r];
   return ([i,j])=>[lo,hi].every((R,k)=>{
     const I=j/(10*R),dt=(k?71-i:i+1)/72;
     return close(I*I*R*dt,request[k],request[k]*.05);
   });
 }
 case "electrostatic-induction":{
   const [x,y]=[[.8,-.6],[-.75,1],[1.2,.9]][r],a=Math.hypot(x,y);
   return ([i,j,k])=>{
     const b=9e9*lo*1e-6*hi*1e-6/((j+7)/100)**2;
     const dot=(x*Math.cos(i*10*angle)+y*Math.sin(i*10*angle))*(k?1:-1);
     return a*a+b*b+2*dot*b<=(.15*a)**2+1e-8;
   };
 }
 case "wire-resistivity":{
   const left=[170,160,320][r],right=hi+[-70,40,20][r];
   const a=(left+right-hi)/2,b=(left-right+hi)/2;
   return ([i,j])=>close(i/40,a/lo,.0125)&&close(j/40,b/hi,.0125);
 }
 case "lorentz":{
   // Vertical projection of the chord, independent of the drawing scale.
   const h=(r,k)=>2*r*Math.sin(2.5*k*angle)*Math.cos(2.5*k*angle);
   return ([i,j])=>i+j===[12,18,24][r]&&close(h(lo,i),h(hi,j),2.4);
 }
 case "compass-field":{
   const sin=x=>Math.sin(x*angle),cos=x=>Math.cos(x*angle);
   const choice=range(21).map(j=>{
     const e=(100-j*5)*sin(lo)+j*5*sin(hi),n=(100-j*5)*cos(lo)+j*5*cos(hi);
     const direction=Math.atan2(e,n)/angle+[0,-90,90][r];
     return [Math.abs(e*cos(lo)-n*sin(lo)-[4,8,12][r]),direction];
   });
   const best=Math.min(...choice.map(t=>t[0]));
   return ([i,j])=>close(choice[j][0],best)&&cos(5*i-choice[j][1])>=cos(2.5)-1e-9;
 }
 case "mutual-induction":{
   const T=[8,10,12][r],q=(lo+hi)*T/2+[6,-6,6][r];
   return ([i,j])=>{
     if(4+j/2!==T)return false;
     let charge=0;
     for(let t=i;t<i+4*T;t++)charge+=(t<40?lo:t<80?hi:0)/4;
     return close(charge,q);
   };
 }
 case "em-spectrum":{
   // Independently use the spectrum of measured wavelength channels.
   const hz=new Map([[.6,10000],[3,10000],[10,1000],[200,100],[210,100],[3000,10]]);
   const a=hz.get(lo)*[1,-1,.5][r]*lo*.001/2,b=hz.get(hi)*[.5,1,-1][r]*hi*.001/2;
   const rotation=[Math.atan2(3,4),Math.atan2(4,3),Math.PI/2][r];
   const x=Math.cos(rotation)*a-Math.sin(rotation)*b,y=Math.sin(rotation)*a+Math.cos(rotation)*b;
   return ([i,j])=>close(i-23,x,.5)&&close(j-20,y,.5);
 }
 case "spectroscopy":{
   const s=lo/500,t=hi/500,det=s/t-t/s,A=[.8,1.05,1.15][r],B=[.8,.95,1.25][r];
   const liquid=(A/t-B/s)/det,film=(s*B-t*A)/det;
   return ([i,j])=>close(i*.04,liquid,.02)&&close(j*.04,film,.02);
 }
 case "bohr-hydrogen":{
   const q=range(11).map(i=>13.6/(i+1)**2).findIndex(E=>lo>E&&lo-E>=lo*r/4);
   const stop=(lo*(3-r)+hi*(r+1))/4-13.6/(q+1)**2;
   return ([i,j])=>i===q&&close(j/10,stop,.05);
 }
 case "mass-energy":{
   // Construct the two four-momenta in the lab frame (units with c=1).
   const target=[24,44,68][r],direction=[0,30,-35][r]*angle;
   const calc=(i,j)=>{
     const u=(5*(i-j)-90)*angle,v=(5*(i+j)-270)*angle;
     const x=lo*Math.cos(u)+hi*Math.cos(v),y=lo*Math.sin(u)+hi*Math.sin(v);
     return [Math.sqrt(Math.max(0,(lo+hi)**2-x*x-y*y)),(x*Math.cos(direction)+y*Math.sin(direction))/Math.hypot(x,y)];
   };
   const best=Math.min(...range(37).map(j=>Math.abs(calc(0,j)[0]-target)));
   return ([i,j])=>{
     const [m,cosine]=calc(i,j);
     return Math.abs(m-target)<=best+1e-7&&cosine>=Math.cos(3*angle)-1e-9;
   };
 }
 default:throw Error("reference "+c.id);
 }
}

function text(v){
  assert(typeof v==="string"&&v.trim()&&!/NaN|Infinity|undefined|\[object/.test(v),String(v));
}
function inFrame(x,y){
  assert(x>=0&&x<=480&&y>=0&&y<=240,"off diagram "+x+","+y);
}
function draw(p,s,t){
  const svg={children:[],append(n){this.children.push(n);}};
  K.art.paint(svg,()=>p.draw(s.slice(),t));
  assert(svg.children.length>=6);
  for(const n of svg.children){
    const v=n.attr;
    if(n.localName==="text")text(n.textContent);
    if("points"in v)for(const pt of v.points.split(" "))inFrame(...pt.split(",").map(Number));
    if("x1"in v){inFrame(+v.x1,+v.y1);inFrame(+v.x2,+v.y2);}
    if("cx"in v)for(const sign of [-1,1])inFrame(+v.cx+sign*v.r,+v.cy+sign*v.r);
    if("width"in v){inFrame(+v.x,+v.y);inFrame(+v.x+ +v.width,+v.y+ +v.height);}
    assert(!/NaN|undefined|Infinity/.test(JSON.stringify(n.attr)));
    for(const key of ["r","width","height"])if(key in n.attr)assert(+n.attr[key]>=0);
  }
  stats.frames++;
  return svg.children;
}
// Move one control at a time. Use the track from the current setting because
// the integration gate and beam splitter have coupled mechanisms.
function manipulate(p,goal){
  let s=B.start(p);
  for(let i=0;i<s.length;i++)if(s[i]!==goal[i]){
    const g=B.grips(p,s).find(h=>h.indices.includes(i)),[k,l]=g.indices;
    const tip=g.type==="rail"?g.points[goal[k]]:
      g.type==="pad"?g.points.find(t=>t[2]===goal[k]&&t[3]===goal[l]):[g.x,g.y];
    assert(tip,"unreachable setting");
    s=B.apply(p,s,g,tip.slice(0,2));
  }
  assert.deepEqual(s,goal);
  stats.paths++;
}
function geometry(p,s){
  const gs=B.grips(p,s);
  assert(p.axes.every((_,i)=>gs.some(g=>g.indices.includes(i))));
  for(const [idx,g]of gs.entries()){
    assert(g.x>=14&&g.x<=466&&g.y>=14&&g.y<=226,"control outside viewing area");
    assert(gs.slice(0,idx).every(h=>Math.hypot(h.x-g.x,h.y-g.y)>=32),"controls collide");
    if(!g.points)continue;
    const grid=new Map();
    for(const [j,[x,y,i=j,k=0]]of g.points.entries()){
      assert(x>=14&&x<=466&&y>=14&&y<=226,"track leaves the board");
      for(const key of [[i-1,k],[i,k-1]]){
        const prev=grid.get(String(key));if(!prev)continue;
        const d=Math.hypot(prev[0]-x,prev[1]-y);
        assert(d>=3.7-1e-7,"sub-pixel step "+d);
        stats.minGap=Math.min(d,stats.minGap);
      }
      grid.set(String([i,k]),[x,y]);
    }
  }
}
// Validate the things the pupil can actually see in addition to grading.
// The readings above use different derivations. Here the drawn vectors,
// instrument joints and observed outputs must agree with those readings.
function feedback(c,p){
  const [lo,hi]=c.rows.map(t=>Number(t.values[0])),[i,j]=p.example;
  const {gold,blue,red,mint}=K.art.tools;
  const paint=s=>draw(p,s,1),scene=paint(p.example),gs=B.grips(p,p.example);
  const points=n=>n.attr.points.split(" ").map(v=>v.split(",").map(Number));
  const labels=scene.filter(n=>n.localName==="text").map(n=>n.textContent);
  const arrows=(elements,col)=>elements.filter(n=>n.localName==="polygon"&&n.attr.fill===col).map(points);
  const dot=([x,y],[u,v])=>x*u+y*v;
  const offset=([x,y],a,b)=>[x-a,y-b];
  const roundTo=(v,n)=>Number(v.toFixed(n));
  switch(c.id){
    case "resistors":{
      const heat=labels.filter(t=>t.endsWith(" J")).map(t=>Number(t.split(/\s+/)[1]));
      assert.deepEqual(heat,[(i+1)/lo,(71-i)/hi].map(x=>roundTo(x*(j/10)**2/72,3)));
      break;
    }
    case "electrostatic-induction":{
      // At a strong reinforcement, three force arrows must still share a
      // single scale and stay within their chart rather than clip or wrap.
      const test=paint([(i+18)%36,j,0]);
      const [external,repulsion,sum]=[gold,red,mint].map(col=>offset(arrows(test,col)[0][0],357,92));
      assert(dot(external,repulsion)>0);
      assert(sum.every((v,k)=>close(v,external[k]+repulsion[k])));
      assert(Math.hypot(...sum)<=70+1e-8);
      break;
    }
    case "wire-resistivity":{
      const resistances=labels.filter(t=>t.endsWith(" mΩ")).map(parseFloat);
      assert.deepEqual(resistances,[j,40-j].map(k=>roundTo(lo*i/40+hi*k/40,2)));
      const bridge=scene.find(t=>t.localName==="polyline"&&t.attr.stroke===mint);
      const xy=points(bridge);assert.deepEqual([xy[0],xy.at(-1)],gs.map(g=>[g.x,g.y]));
      break;
    }
    case "lorentz":{
      for(const [k,g] of gs.entries()){
        const [x,y]=offset(arrows(scene,k?gold:blue)[0][0],g.x,g.y);
        const turn=5*[i,j][k]*angle;
        assert(close(x,24*(k?1:-1)*Math.sin(turn))&&close(y,-24*Math.cos(turn)));
      }
      break;
    }
    case "compass-field":{
      if(c.round){
        // Screen y increases downwards, so a clockwise arrow has positive cross product.
        const [a,b,d]=arrows(scene,mint)[0].map(q=>offset(q,108,116));
        const cross=(b[0]+d[0])*a[1]-(b[1]+d[1])*a[0];
        assert(c.round===1?cross>0:cross<0);
      }
      break;
    }
    case "mutual-induction":{
      const positions=points(scene.find(n=>n.localName==="polyline"&&n.attr.stroke===gold));
      const [a,h,b]=positions;
      assert(close(h[0],gs[1].x)&&close(h[1],gs[1].y)&&close(gs[0].x,a[0]));
      assert(close(b[0]-a[0],16*(8+2*c.round)));
      for(const q of [a,b])assert(close(Math.hypot(...offset(q,...h)),132));
      break;
    }
    case "em-spectrum":{
      const [a,b]=[blue,gold].map(col=>offset(arrows(scene,col)[0][0],120,119));
      assert(close(dot(a,b),0)&&a[0]*b[1]-a[1]*b[0]<0);
      const values=labels.filter(t=>t.endsWith(" Hz")).map(parseFloat);
      const v=[i-23,20-j];
      assert.deepEqual(values,[a,b].map((q,k)=>roundTo(2000*dot(q,v)/(Math.hypot(...q)*(k?hi:lo)),2)));
      break;
    }
    case "spectroscopy":{
      const transmission=labels.filter(t=>t.startsWith("T ")).map(t=>parseFloat(t.slice(1)));
      for(const [k,t]of [lo,hi].entries()){
        const layers=10**(-t*i/12500)*10**(-20*j/t);
        assert.equal(transmission[k],roundTo(layers*100,2));
      }
      break;
    }
    case "bohr-hydrogen":{
      assert.deepEqual(labels.filter(t=>["↩","→","—"].includes(t)),["↩","→"]);
      const initial=paint([0,0]).filter(n=>n.textContent==="—");
      assert.equal(initial.length,2);
      break;
    }
    case "mass-energy":{
      const incoming=[blue,gold].map(col=>offset(arrows(scene,col)[0][0],125,120).map(x=>-x/10));
      const total=offset(arrows(scene,mint)[0][0],125,120);
      assert(total.every((v,k)=>close(v,88*(lo*incoming[0][k]+hi*incoming[1][k])/(lo+hi))));
      break;
    }
    default:assert.fail(c.id);
  }
}

function examine(c,p,prior){
  feedback(c,p);
  const tag=c.id+"/"+c.round,ref=reference(c),start=B.start(p);
  assert(!p.judge(start).ok,tag+" opens solved");
  assert(B.valid(p,p.example)&&p.judge(p.example).ok&&ref(p.example),tag+" wrong example");
  text(p.ask);text(p.hint);
  for(const axis of p.axes){
    text(axis.name);
    for(let i=0;i<=axis.last;i++)text(axis.label(i));
  }
  const high=p.axes.map(axis=>axis.last);
  for(const s of [start,p.example,high,high.map(()=>0),high.map(v=>v>>1)]){
    for(const t of [0,.37,1])draw(p,s,t);
    text(p.live(s));text(p.judge(s).note);
    geometry(p,s);
  }
  let count=0,wins=0;
  const s=start.slice();
  function test(k){
    if(k<s.length){
      for(s[k]=0;s[k]<=high[k];s[k]++)test(k+1);
      return;
    }
    count++;
    const proposal=s.slice(),{ok,note}=p.judge(proposal);
    assert(B.same(proposal,s),"grading mutated proposal");
    assert.equal(ok,ref(s),tag+" "+s);
    text(note);
    if(!ok)return;
    assert(s.filter((v,i)=>start[i]!==v).length>=2,tag+" one variable suffices");
    assert(!prior.has(s.join()),tag+" repeated state across tasks");
    prior.add(s.join());
    manipulate(p,s);
    wins++;
  }
  test(0);
  assert(wins>0&&wins/count<.05,tag+" "+wins+"/"+count);
  stats.plans++;stats.states+=count;stats.accepted+=wins;
}
// Confirm that legacy numerical predictions and completed classroom records
// are separate. Saving a partial numerical exercise must not supply evidence.
function numeric(m,v){
  const scenario=m.scenarios[v],settings=scenario.axes.map(()=>0);
  function search(k,ok){
    if(k===settings.length)return K.testPlan(scenario,settings).ok===ok;
    for(let i=0;i<scenario.axes[k].steps.length;i++){
      settings[k]=i;
      if(search(k+1,ok))return true;
    }
    return false;
  }
  assert(search(0,true),m.id+" no numerical solution");
  const good=settings.slice();
  assert(search(0,false),m.id+" no numerical counterexample");
  const rows=range(K.count(m)),order=rows.slice().sort((a,b)=>K.read(m,v,a).ys[0]-K.read(m,v,b).ys[0]);
  const old={v,rows,settings:good,last:settings,order,done:true};
  const legacy=K.restore(m,old);
  assert(legacy.done&&K.grade(m,legacy)==="won"&&!legacy.certified&&legacy.round===undefined);
  assert.deepEqual(legacy.last,settings);
  assert.deepEqual(legacy.order,order);
  assert(!K.restore(m,{...old,settings}).done);
  const now=K.restore(m,{...old,round:v%3,certified:true});
  assert(!now.done&&!now.certified&&K.grade(m,now)!=="won","reading-only proof");
  stats.legacy++;
  return good;
}
function replay(m,s){
  const {plan:p,c}=C.open(m,s);
  assert(!s.done&&s.certified&&K.grade(m,s)==="apply"&&B.same(s.answer,B.start(p)));
  assert.equal(c.anchor,null);assert.equal(c.sample,null);assert.equal(c.rows.length,2);
  assert(c.rows[0].ys[0]<c.rows[1].ys[0]);
  assert.deepEqual(c.rows.map(r=>r.k),s.evidence);
  const initial=s.answer.slice();
  const complete={...s,done:true,earlier:initial,reason:"measure",answer:p.example.slice()};
  const back=K.restore(m,JSON.parse(JSON.stringify(complete)));
  assert(back.done&&back.certified&&K.grade(m,back)==="won");
  assert(B.same(back.earlier,initial)&&back.reason==="measure","lost notes");
  assert.deepEqual(back.settings,s.settings);
  for(const change of [{answer:initial},{answer:[]},{rows:[]},{rows:[s.rows[0]]},
      {evidence:[]},{evidence:s.evidence.slice().reverse()},{certified:false},{round:(s.round+1)%3}]){
    const out=K.restore(m,{...complete,...change});
    assert(!out.done&&C.grade(m,out)!=="won","stale evidence");
  }
  stats.restored++;
  return {p,c};
}
for(const id of ids){
  const m=K.cases.get(id),job=C.jobs.get(id),n=K.count(m);
  text(job.title);text(job.brief);assert(/[？?]$/.test(job.brief),id+" prediction");
  for(let v=0;v<K.variants(m);v++){
    const settings=numeric(m,v);
    for(let round=0;round<3;round++){
      const state=C.demo(m,round,v);
      state.settings=settings.slice();
      replay(m,state);
    }
  }
  // In every nonempty subset, use only the lowest and highest displayed y.
  for(let mask=0;mask<2**n;mask++){
    const s=C.begin(m,K.fresh(m,0),0);
    for(let k=n-1;k>=0;k--)if(mask&(1<<k))K.record(s,k);
    const task=C.open(m,s);
    if(s.rows.length<2){assert.equal(task,null);continue;}
    const ranked=s.rows.slice().sort((a,b)=>Number(K.read(m,0,a).values[0])-Number(K.read(m,0,b).values[0]));
    const pair=[ranked[0],ranked.at(-1)];
    assert.deepEqual(task.plan.keys,pair);
    assert.deepEqual(task.c.rows.map(t=>t.k),pair);
    stats.ranges++;
    if(s.rows.length!==2)continue;
    stats.pairs++;
    const prior=new Set(),plans=[];
    for(let round=0;round<3;round++){
      const w=C.begin(m,K.fresh(m,round%K.variants(m)),round);
      w.rows=pair.slice().reverse();w.cursor=w.rows[1];
      assert(C.certify(m,w));
      const {c,p}=replay(m,w);
      // If a job starts to use a numerical exercise variant as an answer
      // key, this getter aborts before the simulation can accidentally pass.
      const guarded={...c,get variant(){throw Error(id+" hidden variant");}};
      const alt=job.make(guarded);
      assert.equal(alt.ask,p.ask);assert.deepEqual(alt.example,p.example);
      assert.equal(alt.live(p.example),p.live(p.example));
      for(let v=0;v<K.variants(m);v++){
        const q=C.open(m,{...w,v,rows:pair,cursor:pair[1]}).plan;
        assert.equal(q.ask,p.ask);assert.deepEqual(q.example,p.example);
      }
      examine(guarded,alt,prior);
      plans.push(p);
    }
    for(const [i,p]of plans.entries())for(const q of plans.slice(i+1)){
      assert.notEqual(p.ask,q.ask);
      assert(!q.judge(p.example).ok&&!p.judge(q.example).ok,id+" interchangeable challenges");
    }
  }
}
assert.equal(stats.pairs,93);assert.equal(stats.plans,279);assert.equal(stats.paths,stats.accepted);
console.log("EM projections",JSON.stringify(stats));
