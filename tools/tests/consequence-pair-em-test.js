// Run from tools/tests or qa/pair. No browser or packages needed.
// node tools/tests/consequence-pair-em-test.js [site root] [instrument path] [--integrated]
// --integrated additionally checks the shared pair engine and restore path.
"use strict";
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const args=process.argv.slice(2),integrated=args.includes("--integrated");
const [root=process.env.PL_ROOT||path.join(__dirname,"../.."),replacement]=args.filter(x=>!x.startsWith("--"));
const src=path.resolve(root,"js/missions");
const env={},doc={createElementNS(_,tag){
  const attr={};
  return {localName:tag,attr,textContent:"",getAttribute:k=>attr[k],setAttribute(k,v){attr[k]=v;}};
}};
function run(f){new Function("window","document",fs.readFileSync(f,"utf8"))(env,doc);}
for(const f of ["engine","catalog","scene","em","inquiry"])run(path.join(src,f+".js"));
const K=env.ProbeLab,B=K.inquiry,ids=[...K.cases.values()].filter(m=>["P","T"].includes(m.kind)).map(m=>m.id);
assert.equal(ids.length,21,"unexpected EM P/T coverage");
if(integrated)run(path.join(src,"consequence.js"));
else{
  const jobs=new Map();
  K.consequence={jobs,add(id,title,make){assert(!jobs.has(id)&&ids.includes(id),id);jobs.set(id,{title,make});}};
}
const C=K.consequence;
run(replacement||path.join(src,"pair-em.js"));
assert.deepEqual([...C.jobs.keys()],ids,"one instrument per reading pair");
const stats={cases:ids.length,pairs:0,excluded:0,plans:0,states:0,accepted:0,frames:0,paths:0,restored:0,minGap:Infinity};

// Black-box reference. The module under test contributes no formulas or solutions.
const rad=Math.PI/180,seq=n=>Array.from({length:n},(_,i)=>i),sq=x=>x*x;
const near=(a,b,d=1e-8)=>Math.abs(a-b)<=d+1e-8;
function reference(c){
 const {round:r,rows:[a,b],id}=c,X=a.x,Y=b.x,u=a.ys[0],v=b.ys[0];
 switch(id){
 case "iv-measurement":{
   const I=[84,54,44][r]-(u*Y-v*X)/(Y-X);
   const R=1000*(Y-X)/(v-u);
   return s=>near(12000/I,R+s.slice(0,5).reduce((x,t,k)=>x+10*t*2**k,0))&&near(s[5]/60,R*I/12000);
 }
 case "capacitor":{
   const delta=Math.sqrt(2*.001*v/1000)-Math.sqrt(2*.001*u/1000);
   const speed=[.4,1,-1.5][r],blur=[6,12,15][r];
   const track=i=>1e6*speed*delta/(20+5*i);
   const min=seq(19).find(i=>Math.abs(track(i))<=blur+1e-8);
   return ([i,j])=>i===min&&near(j-12,-track(i)/2,.5);
 }
 case "meter-loading":{
   const ratio=[1,2,.5][r],Rs=(u*X/(100-u)+v*Y/(100-v))/2;
   const allowed=(i,j)=>near(Y+j,(X+i)*ratio)&&Rs/(Rs+1/(1/(i+X)+1/(j+Y)))<=.05+1e-8;
   const least=Math.min(...seq(43).flatMap(i=>seq(43).map(j=>allowed(i,j)?i+j:Infinity)));
   return ([i,j])=>allowed(i,j)&&i+j===least;
 }
 case "electrostatic-shield":{
   const [x,y,h]=[[-4,-2,4],[-3.5,-3,3],[-4,1,2]][r];
   const R2=(Y**3*(v-20)/40)**(2/3);
   const inside=(i,j)=>{
     const t=(j-8)*5*rad;
     // Transform the shell centre to the rotating frame of the board.
     const xu=-(x*Math.cos(t)+y*Math.sin(t)),yu=x*Math.sin(t)-y*Math.cos(t);
     return Math.max(sq(xu),sq(xu-2-.5*i))+Math.max(sq(yu),sq(yu-h))<R2;
   };
   const widest=Math.max(...seq(17).filter(i=>seq(17).some(j=>inside(i,j))));
   return ([i,j])=>i===widest&&inside(i,j);
 }
 case "electric-heating":{
   const cap1=u/(24-[20,18,22][r]),cap2=v/(24-[20,21,16][r]);
   const blocks=[.5,1,1.5,2,3,4];
   return a=>{
     const sum=k=>blocks.reduce((s,c,i)=>s+(a[i]===k?c:0),.5);
     return near(cap1,sum(1))&&near(cap2,sum(2));
   };
 }
 case "rc-timer":{
   const T=[3.8,4.3,5.1][r],U=[u*2,v*1.5,u*1.25][r];
   // The hold's initial sample is whichever 0.1 s mark brackets U
   // symmetrically in log(V). Active time at the end must be Y.
   return ([i,j])=>near(Math.log(U/9),-i/20,.025)&&near(T-(2+j/10-i/10),Y);
 }
 case "electrolysis":{
   const cu=u,other=v*[40,72,96][r]/[1,3,2][r]/(63.5/2);
   return ([i,j])=>near(cu*i/2,other*(24-i/2),(cu+other)*.25)&&near(.2*j,(cu+other)*.01,.1);
 }
 case "equipotential-mapping":{
   const initial=[.5,1,2][r],peak=r===1?1.5:2;
   return a=>{
     let x=3,y=1;
     for(const turn of a){
       if(turn===2){x-=r===1?.25:.75;y+=r===1?.25:-.25;}else if(turn)y+=.5;else x-=.5;
       const K=initial+u-(x+2*y);
       if(K<.5||K>peak)return false;
     }
     return x===1&&y===2&&near(x+2*y,v);
   };
 }
 case "triboelectric":{
   const signal=[1,-1,1][r]*1e3*(u-v)+(r===2?2:0);
   const min=Math.ceil(4*Math.abs(signal)/[5,3,2.5][r]-1e-7);
   return ([i,j])=>i+1===min&&near((j-50)/10,-4*signal/min,.05);
 }
 case "lenz":{
   const [ab,bc,ca]=[[1,0,3],[-1,3,0],[3,0,-1]][r];
   // Inverting the triangle gives each winding's signed contribution.
   return ([i,j,k])=>near(2*u*(i-2),ab+ca-bc)&&near(2*v*(j-2),ab+bc-ca)&&near(2*u*(k-2),bc+ca-ab);
 }
 case "ampere-force":{
   const [a,b]=[[0,-.26],[.21,-.21],[-.34,0]][r];
   return ([i,j])=>{
     const B=.2+.05*i,x=B*Math.cos(15*j*rad),y=B*Math.sin(15*j*rad);
     const F=(theta,F0)=>2*F0*(y/Math.tan(theta*rad)-x);
     return near(F(X,u),a,.01)&&near(F(Y,v),b,.01);
   };
 }
 case "current-balance":{
   const h=[12,27,48][r]/1000,g1=.09*X/.03-9.8,g2=.09*Y/.03-9.8;
   return ([i,j])=>near(i*g2+j*g1,0)&&near(.5*g2*i*(i+j)/2500,h,.0003);
 }
 case "em-polarization":{
   const alpha=[15,35,65][r];
   return ([i,j])=>{
     const p=u*j/60,q=v*[1,2,.5][r]*(60-j)/60;
     // Fourier coefficients for the doubled angle.
     const x=p*Math.cos(2*rad*alpha)+q*Math.cos(10*i*rad),y=p*Math.sin(2*rad*alpha)+q*Math.sin(10*i*rad);
     return Math.hypot(x,y)<=.025*(p+q)+1e-8;
   };
 }
 case "tangent-galvanometer":{
   const theta=[14.04,-7.13,47.73][r];
   const gain=(Math.tan(u*rad)/X+Math.tan(v*rad)/Y)/2;
   const cost=(i,j,n)=>{
     const I=((2*i-1)*X*n+(2*j-1)*Y*(60-n))/60;
     return near(Math.tan(theta*rad),I*gain,.02)&&near(theta,Math.atan(I*gain)/rad,.2)?X*X*n+Y*Y*(60-n):Infinity;
   };
   const best=Math.min(...seq(4).flatMap(k=>seq(61).map(n=>cost(k%2,k>>1,n))));
   return a=>cost(...a)===best;
 }
 case "solenoid-field":{
   const aim=[-18,27,-36][r];
   return ([i,j,p,q])=>{
     const a=(p?1:-1)*120*i*1e-5,b=(q?1:-1)*180*j*1e-5;
     return near(a+b,0)&&near(1e6*(a*u-b*v)*.001,aim,.03);
   };
 }
 case "halflife":{
   const lambda=Math.log((u-20)/(v-20))/(Y-X),total=1-Math.exp(-lambda*(3*r+3));
   return a=>a.every((t,k)=>near(-Math.log(1-total*(k+1)/3)/lambda,t/10,.05));
 }
 case "rutherford":{
   const scale=(X*Math.tan(rad*u/2)+Y*Math.tan(rad*v/2))/2;
   const b=(X+Y)/2*[.5,1.5,2][r]/scale;
   return ([i,j])=>near(1+i/10,1+Math.hypot(1,b),.05)&&near(90+j*2,180-Math.atan(b)/rad,1);
 }
 case "radiation-shielding":{
   const a=(u-5)/160,b=(v-5)/160;
   // True display readings include only the added lights in this new thought experiment.
   const mid=[28,21,44][r],end=[12,39,36][r];
   const targets=[a,b].map(t=>Math.round(100*(160*a*b+mid*t+end))/100);
   return ([i,j])=>[a,b].every((t,n)=>near(160*a*b+i/4*(20-j+t*j),targets[n],.02));
 }
 case "cathode-ray-em":{
   const T=2*Math.PI*(u+v)*.005/Math.sqrt(2*50*1.759e11)*1e9;
   const delay=[4,8,6][r],t=r===1?(T+2*delay)/3:2*delay;
   return ([i,j])=>near(i/2,t,.25)&&near(j*3,360*t/T,1.5);
 }
 case "geiger-statistics":{
   const rate=5,total=rate*(X+Y);
   const sigma=i=>Math.sqrt(rate*(Y-X+5*i)+4*rate*(X-2.5*i));
   const earliest=seq(31).find(i=>100*sigma(i)/total<=[4.8,4.5,4][r]);
   return ([i,j])=>i===earliest&&near(20+.5*j,sigma(i),.25);
 }
 case "nuclear-chain-reaction":{
   let A=[118,158,194][r],B=100,n=0;
   for(;B<=A&&n<21;n++){A*=u/100;B*=v/100;}
   return ([i,j])=>i===n&&near(j/10,100*(B/A-1),.05);
 }
 default:throw Error(id);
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
// the two time stops and the two pivoted arms have coupled mechanisms.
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
// A correct pre-extension record still justifies its old calibration. A
// modern completed task needs a valid pair and a physically valid proposal.
function replay(m,s,expected){
  const {plan:p,c}=C.open(m,s),key=expected.rows.map(r=>r.k);
  assert.equal(c.anchor,null);assert.equal(c.sample,null);
  assert.deepEqual(c.rows.map(r=>r.k),key);
  assert.deepEqual(c.rows.map(r=>r.values),expected.rows.map(r=>r.values));
  assert.equal(c.round,expected.round);
  assert(s.certified&&!s.done&&B.same(s.answer,B.start(p)));
  assert.notEqual(K.grade(m,s),"won");
  const initial=s.answer.slice(),good={...s,done:true,answer:p.example.slice(),earlier:initial,reason:"pair"};
  const back=K.restore(m,JSON.parse(JSON.stringify(good)));
  assert(back.done&&back.certified&&K.grade(m,back)==="won");
  assert(B.same(back.earlier,initial)&&back.reason==="pair","missing prior work");
  for(const bad of [{answer:initial},{answer:[]},{rows:[]},{pick:[]},{evidence:[]},{certified:false}]){
    const out=K.restore(m,{...good,...bad});
    assert(!out.done&&C.grade(m,out)!=="won","stale evidence");
  }
  const legacy=K.restore(m,{v:s.v,cursor:s.cursor,rows:key.slice(),pick:key.slice(),done:true});
  assert(legacy.done&&!legacy.certified&&legacy.round===undefined);
  stats.restored++;
}
for(const id of ids){
  const m=K.cases.get(id),job=C.jobs.get(id);
  text(job.title);
  for(let v=0;v<K.variants(m);v++){
    const valid=[];
    for(let i=0;i<K.count(m);i++)for(let j=i+1;j<K.count(m);j++){
      const s=K.fresh(m,v);
      K.record(s,j);K.record(s,i);
      s.pick=[j,i];const result=K.calibration(m,s);
      s.pick=[i,j];assert.equal(K.calibration(m,s),result);
      if(result!=="won"){
        if(integrated)assert(!C.open(m,{...s,round:0}));
        stats.excluded++;continue;
      }
      valid.push([i,j]);stats.pairs++;
    }
    assert(valid.length>0,id);
    for(const [ix,keys]of valid.entries()){
      const tasks=[],prior=new Set();
      for(let round=0;round<3;round++){
        const c={...B.context(m,v,keys),round,anchor:null,sample:null};
        assert.equal(c.rows.length,2);
        const p=job.make(c);
        examine(c,p,prior);
        tasks.push(p);
        if(!integrated)continue;
        if(ix===0)replay(m,C.demo(m,round,v),c);
        const s=C.begin(m,K.fresh(m,v),round);
        for(let k=K.count(m)-1;k>=0;k--)K.record(s,k);
        s.pick=keys.slice().reverse();
        assert(C.certify(m,s),id+" reversed selection");
        replay(m,s,c);
      }
      for(const [i,p]of tasks.entries())for(const q of tasks.slice(i+1)){
        assert.notEqual(p.ask,q.ask,id+" repeated conditions");
        assert(!B.valid(q,p.example)||!q.judge(p.example).ok,id+" interchangeable examples");
        assert(!B.valid(p,q.example)||!p.judge(q.example).ok,id+" interchangeable examples");
      }
    }
  }
}
assert.equal(stats.paths,stats.accepted);
assert.equal(stats.plans,3*stats.pairs);
console.log("EM pairs",JSON.stringify(stats));
