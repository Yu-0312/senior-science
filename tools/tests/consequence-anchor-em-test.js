// node tools/tests/consequence-anchor-em-test.js [site root] [instrument path]
// No fixtures or browser packages required. Rebuild each D/R calibration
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
const K=env.ProbeLab,B=K.inquiry,C=K.consequence,ids=[...K.cases.values()].filter(m=>["D","R"].includes(m.kind)).map(m=>m.id);
assert.equal(ids.length,21,"unexpected EM D/R coverage");
run(replacement||path.join(src,"anchor-em.js"));
assert.deepEqual([...C.jobs.keys()],ids,"one instrument per D/R experiment");
const stats={cases:ids.length,anchors:0,excluded:0,plans:0,states:0,accepted:0,frames:0,paths:0,restored:0,minGap:Infinity};

// Independent references compute physical decisions from the displayed
// calibration snapshot. None reads a proposed example or its feedback.
const angle=Math.PI/180,close=(x,y,d=0)=>Math.abs(x-y)<=d+1e-8;
const range=n=>Array.from({length:n},(_,i)=>i);
function reference(c){
 const {x,z,ys:[u,v]}=c.anchor,r=c.round;
 switch(c.id){
 case "wheatstone":{
   const thevenin=6*x/(6+x)+6*z/(6+z)+r,voltage=u+3;
   const requested=voltage*[.25,.125,.375][r];
   return ([i,j])=>{
     const load=1+i/8,terminal=voltage*load/(load+thevenin);
     return close(terminal,voltage/2)&&close(terminal*j/(i+8),requested);
   };
 }
 case "e-deflection":{
   const t=[1.8,2.25,3][r],sign=r===1?-1:1;
   // The input measurement gives the equivalent field in V/m.
   const E=sign*2*u/1000/(v*1e-9)**2/1.759e11;
   return ([i,j])=>{
     const speed=(20+i)*1e6,Bmicro=4*(j-50);
     return close(.09/speed*1e9,t)&&close(speed*Bmicro*1e-6,E,2e-6*speed);
   };
 }
 case "circuit-sandbox":{
   // Solve every internal node of the resistor chain, including crossing
   // taps. The lesson uses the lumped two-node representation.
   const lamp=u/v,target=[.5,1.125,1.5][r];
   return ([i,j])=>{
     const diag=[],rhs=[];
     for(let k=0;k<23;k++){
       diag[k]=2+((k===i+1)+(k===j+1))/lamp;
       rhs[k]=(k===0?9:0)+(k===i+1?9/lamp:0);
       if(k){rhs[k]+=rhs[k-1]/diag[k-1];diag[k]-=1/diag[k-1];}
     }
     const V=[...rhs];
     for(let k=22;k>=0;k--)V[k]=(rhs[k]+(k===22?0:V[k+1]))/diag[k];
     return close(9-V[i+1],V[j+1])&&close(9-V[0]+(9-V[i+1])/lamp,target,.01);
   };
 }
 case "diode-rectifier":{
   const t=[3.5,7,8.5][r],q=[20,55,35][r];
   const end=u+q/z,avg=(u+x)/2+q/z*(10-t)/10;
   return ([i,j])=>{
     const at=(i+1)*.5,before=x-10*at/z,after=before+5*j/z;
     const final=after-10*(10-at)/z;
     const area=(x+before)*at/2+(after+final)*(10-at)/2;
     return after<=x+1e-8&&close(final,end,.0004)&&close(area*.1,avg,.0004);
   };
 }
 case "semiconductor-led":{
   const energy=x,order=[1,1,2][r],pitch=[2000,1500,1800][r],target=[.8,1.5,2][r];
   // Convert photon energy to joules. Integrate one microsecond of measured
   // light power, then account for the 10% diffraction efficiency.
   const total=u*1e-3*1e-6/(energy*1.6e-19)*.1;
   const theta=Math.asin(order*1240/energy/pitch)/angle;
   return ([i,j])=>close(theta,1.5*i,.75)&&close(j/20,Math.sqrt(1e9*target/total),.025);
 }
 case "oscilloscope":{
   const delay=[.5,1.75,2.5][r],stride=[3,5.5,4.5][r];
   // A 250 Hz generator with a ±3 V sinusoid, independent of screen divisions.
   const signal=t=>3*Math.cos(Math.PI*(t-1)/2);
   return ([i,j])=>range(8).every(n=>close(signal(delay+n*stride),signal(i/8+n*(2+j/8)),.05));
 }
 case "household-circuit":{
   const times=[[6,24],[18,12],[24,6]][r],E=[30,40];
   for(const [i,device]of [x,z].entries())E[+(device<0)]+=Math.abs(device)*times[i]/600;
   return ([i,j])=>i===(65+E[0])%100&&j===(73+E[1])%100;
 }
 case "bode-low-pass":{
   const a=10**(u/20),b=10**(v/20),dry=[2.25,2,2.5][r],wet=[.6,1.1,1.6][r];
   const low=(wet*wet-b*b*dry*dry)/(a*a-b*b);
   return ([i,j])=>close(Math.sqrt(low),i/10,.05)&&close(Math.sqrt(dry*dry-low),j/10,.05);
 }
 case "parallel-plate-capacitor":{
   const U=[1,3,5][r],q=[20,30,20][r];
   // The second capacitor starts empty. With the specified voltage, deduce
   // each required capacitance directly from the two shares of 60 nC.
   return ([i,j])=>close(20*z/((i+1)/2),(60-q)/U)&&close(2*j,q/U);
 }
 case "induction":{
   const when=[.4,.6,.3][r],out=Math.sign(u)*[.3,.4,1.4][r];
   return ([i,j])=>{
     const L=25*(i+1),bias=(j-15)/10;
     return close(-50*x*when,-L*bias)&&close(-50*x,L*(out-bias));
   };
 }
 case "ac-generator":{
   const force=[6,2,1][r],speed=[.06,.12,.18][r]*Math.PI;
   // Compare shaft torques, using instantaneous emf integrated over one cycle.
   const emf=n=>v*Math.sin(n*Math.PI/4);
   const energy=range(8).reduce((e,n)=>e+emf(n)**2/8,0);
   return ([i,j])=>{
     const radius=(i+3)/1000,omega=2*Math.PI*u;
     const torque=energy/((2+2*j)*omega);
     return close(omega*radius,speed,.0001)&&close(torque,radius*force,.03*force*radius);
   };
 }
 case "transformer":{
   const watts=[9,18,9][r],quadrature=[9,-9,-18][r],ratio=z/x;
   return a=>{
     const active=a.slice(0,5).reduce((acc,x,k)=>acc+x*2**k,0)/4,reactive=(a[5]-24)/4;
     return close(12*ratio*active,watts)&&close(12*ratio*reactive,quadrature);
   };
 }
 case "motional-emf":{
   const F=[.125,-.25,.375][r],impulse=[.5,-2,4.5][r];
   const required=-2*F/z;
   return ([i,j])=>{
     const volts=i/4-6,cap=1.5+j/2;
     return close((.5*x*z-volts)/2,required)&&close(2*cap*F,impulse);
   };
 }
 case "rail-rods":{
   const t=[2,3,4][r],shift=(x+[.25,.75,-.25][r])*t;
   return ([i,j])=>close(i+1,4*t)&&close(j/4,shift);
 }
 case "antenna-resonance":{
   const A=[1.25,1.5,1.75][r]*(x+z)/25,B=[1.5,1.25,1.75][r]*(x+z)/25;
   const u=(A*A-B*B+2.4**2)/4.8;
   return ([i,j])=>close((i-5)/10,u,.05)&&close(j/10,Math.sqrt(A*A-u*u),.05);
 }
 case "electromagnet":{
   const gap=r+2,power=x*.01*z*z,gain=36*(x*z/300)**2;
   return ([i,j])=>{
     const k=i+1,stretch=j/20-.25*power;
     const net=d=>gain/(gap+d)**2-k*(stretch-d);
     return close(net(0),0)&&net(.0001)>0&&net(-.0001)<0;
   };
 }
 case "millikan":{
   const right=[.75,-.6,.4][r],down=[1,.8,.3][r];
   const goal=400*Math.hypot(right,down)/u,alpha=Math.atan2(-right,down)/angle;
   return ([i,j])=>close(-60+3*i,alpha,1.5)&&close(10*j,goal,5);
 }
 case "blackbody":{
   const d=r+2,heat=[6,3,2][r],thrust=[18,14,11][r],flux=v/(d*d);
   const fewest=range(49).find(total=>{
     const absorbers=Math.ceil(heat/flux-1e-8);
     const mirrors=Math.min(24,total-absorbers);
     return mirrors>=0&&total-mirrors<=24&&(total+mirrors)*flux+1e-8>=thrust;
   });
   return ([i,j])=>i+j===fewest&&i*flux+1e-8>=heat&&(i+2*j)*flux+1e-8>=thrust;
 }
 case "solar-cell":{
   const low=[5,8,10][r],base=[2,1,3][r];
   const energy=3600*u*.5;
   const best=Math.max(...range(31).map(j=>{
     if(j/2<low)return -1;
     const raise=10*(base+j/4);
     return Math.min(80,Math.floor(energy/raise/(j/4)+1e-8))*j/4;
   }));
   return ([i,j])=>j>=low*2&&close((i+1)*j/4,best)&&best*10*(base+j/4)<=energy+1e-6;
 }
 case "atom-structure":{
   const inner=x-[6,5,4][r];
   const target=[inner,inner+2];
   return s=>target.every((n,k)=>close((s[k]+4)/25,Math.cbrt(n/z),.02));
 }
 case "matter-wave":{
   const order=[2,4,5][r],distance=[.8,1.1,1.4][r];
   return ([i,j])=>close((20+5*i)*order,200)&&close(j*.05,(order-1)*v*distance*5,.025);
 }
 default:throw Error("reference "+c.id);
 }
}

function text(v){
  assert(typeof v==="string"&&v.trim()&&!/NaN|Infinity|undefined|\[object/.test(v),String(v));
}
function draw(p,s,t){
  const svg={children:[],append(n){this.children.push(n);}};
  K.art.paint(svg,()=>p.draw(s.slice(),t));
  assert(svg.children.length>=6);
  for(const n of svg.children){
    if(n.localName==="text")text(n.textContent);
    assert(!/NaN|undefined|Infinity/.test(JSON.stringify(n.attr)));
    for(const key of ["r","width","height"])if(key in n.attr)assert(+n.attr[key]>=0);
  }
  stats.frames++;
  return svg.children;
}
// Move one control at a time. Use the track from the current setting because
// the sampling needles and RC trace have coupled mechanisms.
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
function examine(c,p,prior){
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
// Only a valid, calibrated D/R row can be named as the focus. Its arbitrary
// companion in the measurement log cannot change either the task or solution.
function replay(m,s){
  const {plan:p,c}=C.open(m,s),keys=[s.rows.find(k=>k!==s.cursor),s.cursor];
  assert.deepEqual(c.rows.map(r=>r.k),keys);
  assert.deepEqual(c.anchor,c.rows[1]);
  assert.deepEqual(c.anchor.values,K.read(m,s.v,s.cursor).values);
  assert.equal(c.sample,null);
  assert.equal(c.round,s.round);
  assert(s.certified&&!s.done&&B.same(s.answer,B.start(p)));
  assert.notEqual(K.grade(m,s),"won");
  const initial=s.answer.slice(),good={...s,done:true,answer:p.example.slice(),earlier:initial,reason:"anchor"};
  const back=K.restore(m,JSON.parse(JSON.stringify(good)));
  assert(back.done&&back.certified&&K.grade(m,back)==="won");
  assert(B.same(back.earlier,initial)&&back.reason==="anchor","lost comparison");
  for(const bad of [{answer:initial},{answer:[]},{rows:[]},{rows:[s.cursor]},
      {cursor:keys[0]},{evidence:[]},{certified:false},{round:(s.round+1)%3}]){
    const out=K.restore(m,{...good,...bad});
    assert(!out.done&&C.grade(m,out)!=="won","stale evidence");
  }
  const legacy=K.restore(m,{v:s.v,cursor:s.cursor,rows:keys.slice(),pick:[],done:true});
  assert(legacy.done&&!legacy.certified&&legacy.round===undefined);
  stats.restored++;
  return {p,c};
}
for(const id of ids){
  const m=K.cases.get(id),job=C.jobs.get(id);text(job.title);
  for(let v=0;v<K.variants(m);v++){
    const valid=[];
    for(let k=0;k<K.count(m);k++){
      const s=K.fresh(m,v);s.cursor=k;
      K.record(s,k);
      assert(!C.open(m,{...s,round:0}));
      K.record(s,k?0:1);
      if(K.calibration(m,s)!=="won"){
        assert(!C.open(m,{...s,round:0}));stats.excluded++;continue;
      }
      valid.push(k);stats.anchors++;
    }
    assert(valid.length>0,id);
    for(const [index,k]of valid.entries()){
      const tasks=[],prior=new Set();
      for(let round=0;round<3;round++){
        if(!index){
          const demo=C.demo(m,round,v);
          assert.equal(demo.cursor,k);replay(m,demo);
        }
        const s=C.begin(m,K.fresh(m,v),round);
        s.cursor=k;K.record(s,k);
        for(let z=K.count(m)-1;z>=0;z--)K.record(s,z);
        assert(C.certify(m,s));
        const {c,p}=replay(m,s);
        const other=C.open(m,{...s,rows:[k?0:1,k]});
        assert.deepEqual(other.c.anchor,c.anchor);
        assert.deepEqual(other.plan.example,p.example);
        assert.equal(other.plan.ask,p.ask);
        assert.equal(other.plan.live(p.example),p.live(p.example));
        examine(c,p,prior);
        tasks.push(p);
      }
      for(const [i,p]of tasks.entries())for(const q of tasks.slice(i+1)){
        assert.notEqual(p.ask,q.ask,id+" repeated conditions");
        assert(!B.valid(q,p.example)||!q.judge(p.example).ok,id+" interchangeable examples");
        assert(!B.valid(p,q.example)||!p.judge(q.example).ok,id+" interchangeable examples");
      }
    }
  }
}
assert.equal(stats.anchors,155);
assert.equal(stats.paths,stats.accepted);
assert.equal(stats.plans,3*stats.anchors);
console.log("EM anchors",JSON.stringify(stats));
