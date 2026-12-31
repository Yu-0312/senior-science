// Independent physics and replay checks for the 19 EM follow-up instruments.
// node tools/tests/consequence-em-test.js [site root] [optional replacement instrument script]
// Pass the ja/ site directory to check the translated build as well.
"use strict";
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const src=path.resolve(process.argv[2]||process.env.PL_ROOT||path.join(__dirname,"../.."),"js/missions");
const instrument=process.argv[3]||path.join(src,"consequence-em.js");
const doc={createElementNS(_,tag){
  const attr={};
  return {localName:tag,attr,textContent:"",getAttribute:k=>attr[k],setAttribute(k,v){attr[k]=v;}};
}};
const browser={};
for(const file of [...["engine","catalog","scene","em","inquiry","consequence"].map(x=>path.join(src,x+".js")),instrument]){
  new Function("window","document",fs.readFileSync(file,"utf8"))(browser,doc);
}
const K=browser.ProbeLab,B=K.inquiry,C=K.consequence;
const ids=[
  "coulomb","ohms","closed-circuit-emf","kirchhoff","rl-transient","rlc-resonance",
  "voltage-divider","resistance-vs-temperature","electric-potential","current-field",
  "mass-spec","coil-torque","hall-effect","eddy-current","dc-motor","cyclotron-frequency",
  "biot-savart-axis","photoelectric","x-ray-tube"
];
const stats={cases:0,demos:0,pairs:0,unresolved:0,plans:0,proposals:0,solutions:0,frames:0};

// Independent black-box reference for all accepted answers.
// Receives the same public c object, never calls p.judge or p.example.
const rad=Math.PI/180, deg=x=>x/rad;
const steps=n=>Array.from({length:n},(_,i)=>i),within=(a,b,t)=>Math.abs(a-b)<=t+1e-8;
function reference(c){
 const {sample:q,round:r,anchor:a,id}=c;
 switch(id){
 case "coulomb":{
   const force=90*q/([6,5,8][r]**2),weight=[5,6,4][r];
   const angle=deg(Math.atan2(force,weight)),extension=Math.sqrt(weight**2+force**2);
   return ([i,j])=>within(5*i-70,angle,2.5)&&within(j,extension,.5);
 }
 case "ohms":{
   const target=a.x,load=[1.5,13.5,24][r];
   return ([i,j])=>load*(i+1)**2===target*(j+1)**2;
 }
 case "closed-circuit-emf":{
   const I=[2.7,4,6][r],V=[9.6,14.7,20][r];
   const pass=(s,p)=>I<=1.5*p&&6*s-I*(s*q/p)>=V-1e-8;
   const candidates=steps(8).flatMap(i=>steps(7).map(j=>pass(i+1,j+1)?(i+1)*(j+1):Infinity));
   const least=Math.min(...candidates);
   return ([i,j])=>pass(i+1,j+1)&&(i+1)*(j+1)===least;
 }
 case "kirchhoff":{
   const loads=[1,.15,12/[4,8,24][r],.25,12/q,[1.6,.9,1.9][r]];
   const diff=x=>Math.abs(loads.reduce((d,t,j)=>d+(x[j]?t:-t),0));
   const target=Math.min(...steps(64).map(i=>diff(steps(6).map(j=>(i>>j)&1))));
   return x=>within(diff(x),target,0);
 }
 case "rl-transient":{
   const cap=[100,225,400][r]*1e-6;
   const time=1000/(4*(1/(2*Math.PI*Math.sqrt(cap))));
   const E=.5*(1-Math.exp(-a.x/100))**2;
   const peak=Math.sqrt(2*E/cap)*(r===1?-1:1);
   return ([i,j])=>within(i,time,.5)&&within((j-20)*3,peak,1.5);
 }
 case "rlc-resonance":{
   const Xc=1/(2*Math.PI*a.x*1e-6);
   const ip=a.ys[0]*Math.SQRT2/1000;
   const x=10*ip*[35,45,55][r],y=Xc*ip*[6,4,5][r];
   return ([i,j,h])=>within(25+5*i,x,2.5)&&within(25+5*j,y,2.5)&&h===(r?1:0);
 }
 case "voltage-divider":{
   const lower=3*q/(3+q),ratio=lower/(lower+3),half=2*deg(Math.asin(Math.sqrt(ratio))),phi=[15,50,110][r];
   const arc=(p,b)=>within(((p-b+540)%360)-180,0,2.5);
   return ([i,j])=>arc(5*i,phi-half)&&arc(5*j,phi+half);
 }
 case "resistance-vs-temperature":{
   const T=[40,60,80][r],loss=(T-[0,10,20][r])*.1;
   const R=q===1?(T+225)/250:q===2?1:Math.exp(-3500*(T-25)/((T+273.15)*298.15));
   return ([i,j])=>within(i/10,Math.sqrt(loss/R),.05)&&within(j/10,Math.sqrt(loss*R),.05);
 }
 case "electric-potential":{
   const goal=a.ys[0]-[0,20,70][r],distance=(i,k)=>i/5+[1.2,0,1.3][k];
   return x=>x.every((n,k)=>{
     const t=distance(n,k);
     // The other charge lies 12 cm away at a 60 degree angle.
     const other=Math.sqrt(144+t*t-12*t);
     const left=k===0?t:k===2?other:Math.sqrt(16+t*t);
     const right=k===2?t:k===0?other:Math.sqrt(64+t*t);
     return within(9*(100/left+400/right),goal,5);
   });
 }
 case "current-field":{
   const [dx,dy]=[[4,8],[8,-4],[-6,2]][r];
   const scale=20*q/(dx*dx+dy*dy);
   return ([i,j])=>within(i-10,-dy*scale,0)&&within(j-10,dx*scale,0);
 }
 case "mass-spec":{
   const B=[.16,.25,.32][r],sec=Math.PI*q*1.0364e-8/B;
   const separation=2*q*1.0364e-8*Math.abs(c.rows[0].x-c.rows[1].x)*1e3/.2/B*100;
   // An observed 28.500 cm after rescaling is a tie even if the model yields 28.501.
   const diameters=c.rows.slice(0,2).map(r=>Number(r.values[0])*.2/B);
   const observed=Math.abs(diameters[1]-diameters[0]);
   return ([i,j])=>within(1+.05*i,sec*1e6,.025)&&(within(j,separation,.5)||within(j,observed,.5));
 }
 case "coil-torque":{
   const [Fx,Fy]=[[-3,5],[5,-3],[-5,-7]][r];
   return ([i,j])=>within(((i-8)*Fy-(j-8)*Fx)*.01,a.ys[0],.002);
 }
 case "hall-effect":{
   const signal=[[1,-2,-1],[-2,1,2],[2,1,-1]][r],levels=[-1,-.5,-.4,-.2,0,.2,.4,.5,1];
   return x=>x.every((n,k)=>within(levels[n],signal[k]/q,0));
 }
 case "eddy-current":{
   const sag=[.1,.2,.4][r],k=.45*10/sag,plates=Math.ceil(Math.sqrt(4*k*.45)/a.x-1e-8);
   return ([i,j])=>within(90/(i+1),k,0)&&j+1===plates;
 }
 case "dc-motor":{
   const omega=a.ys[0]/a.x,F=[10,6,5][r],radius=a.x/F;
   const distance=radius*omega*[.4,.3,.3][r];
   return ([i,j])=>within(.5+i*.25,100*radius,0)&&within(j,100*distance,0);
 }
 case "cyclotron-frequency":{
   const f=15.25*[.5,.4,.8][r]/q;
   const pitch=10*[.5,.75,1][r]/f,radius=10*[1,1.4,1.8][r]/(2*Math.PI*f);
   return ([i,j])=>within(.5+i/10,pitch,.05)&&within(.1+j*.05,radius,.025);
 }
 case "biot-savart-axis":{
   const z=[4,6,12][r];
   const B=(R,n)=>n*R>50*a.x?-1:n*R*R/Math.hypot(z,R)**3;
   const best=Math.max(...steps(15).map(i=>B(i+2,5*Math.floor(10*a.x/(i+2)))));
   return ([i,j])=>B(i+2,5*(j+1))>=.99*best-1e-10;
 }
 case "photoelectric":{
   const barrier=[.3,.55,.8][r];
   const edges=[5.2,5.8].map(E=>Math.ceil(deg(Math.acos(Math.sqrt(barrier/(E-q))))/3-1e-9)-1);
   return x=>x.every((n,k)=>n===edges[k]);
 }
 case "x-ray-tube":{
   const lam=[40,50,60][r]-q;
   return x=>x.every((n,k)=>within(n,deg(Math.asin(lam*(k+1)/(2*80))),.5));
 }
 default:throw Error(id);
 }
}

function text(s){
  assert(typeof s==="string"&&s.trim()&&!/NaN|undefined|Infinity|\[object/.test(s),String(s));
}
function draw(c,p,a,t){
  const svg={children:[],append(n){this.children.push(n);}};
  K.art.paint(svg,()=>p.draw(a.slice(),t));
  assert(svg.children.length>=6);
  for(const node of svg.children){
    if(node.localName==="text")text(node.textContent);
    assert(!/NaN|undefined|Infinity/.test(JSON.stringify(node.attr)));
    for(const name of ["r","width","height"])if(name in node.attr)assert(+node.attr[name]>=0);
  }
  stats.frames++;
  return svg.children;
}
// Reach every valid setting via the instrument, including the mirrored,
// minimum-cell and nearest-observation ties. A second grip may depend on the first.
function manipulate(p,goal){
  let answer=B.start(p);
  for(const [i,v] of goal.entries())if(answer[i]!==v){
    const g=B.grips(p,answer).find(t=>t.indices.includes(i));
    assert(g,"no grip for axis "+i);
    const [x,y]=g.indices;
    const tip=g.type==="rail"?g.points[v]:
      g.type==="pad"?g.points.find(t=>t[2]===goal[x]&&t[3]===goal[y]):[g.x,g.y];
    assert(tip,"unreachable setting");
    answer=B.apply(p,answer,g,tip.slice(0,2));
  }
  assert.deepEqual(answer,goal);
}
// Check the lamp against the threshold rather than the pupil's proposed arc,
// the limits of the sensor trace, and the stalled motor's belt independently.
function visual(c,p){
  const {gold,mint}=K.art.tools;
  if(c.id==="voltage-divider"){
    const phase=[15,50,110][c.round]/360;
    for(const a of [[0,0],[0,71],[36,0],p.example])for(const u of [0,.5]){
      const lamp=draw(c,p,a,phase+u).find(e=>e.localName==="circle"&&+e.attr.r===34);
      assert.equal(lamp.attr.fill===gold,u===0,"lamp must follow the real comparator");
    }
  }
  if(c.id==="hall-effect"){
    for(const a of [[0,0,0],[8,8,8]]){
      const lines=draw(c,p,a,.5).filter(e=>e.localName==="line"&&e.attr.stroke===mint);
      assert.equal(lines.length,3);
      for(const e of lines)assert(+e.attr.y1>29&&+e.attr.y2<77,"trace hidden by magnetic strip");
    }
  }
  if(c.id==="dc-motor"&&c.round===0){
    const stall=draw(c,p,[18,0],.75);
    assert(stall.some(e=>e.textContent==="0 cm/s"));
    assert(!stall.some(e=>e.localName==="polygon"&&e.attr.stroke===mint),"stalled belt motion");
  }
}
function examine(c,p){
  const tag=[c.id,c.sample,c.round,c.rows.map(q=>q.k).join("-")].join(" ");
  const start=B.start(p),ref=reference(c);
  assert(!p.judge(start).ok&&ref(p.example)&&p.judge(p.example).ok,tag);
  text(p.ask);text(p.hint);text(p.live(start));text(p.judge(start).note);text(p.judge(p.example).note);
  for(const {name,last,label} of p.axes){
    text(name);for(let j=0;j<=last;j++)text(label(j));
  }
  const last=p.axes.map(q=>q.last);
  for(const a of [start,p.example,last,last.map(()=>0),last.map(n=>n>>1)]){
    for(const t of [0,.38,1])draw(c,p,a,t);
    const grips=B.grips(p,a);
    for(const [i,g] of grips.entries()){
      assert(g.x>=14&&g.x<=466&&g.y>=14&&g.y<=226,tag+" edge");
      assert(grips.slice(0,i).every(h=>Math.hypot(h.x-g.x,h.y-g.y)>=32),tag+" grip collision");
    }
  }
  visual(c,p);
  const a=start.slice();
  let count=0,accepted=0;
  function check(k){
    if(k<a.length){
      for(a[k]=0;a[k]<=last[k];a[k]++)check(k+1);
      return;
    }
    count++;
    const result=p.judge(a.slice());
    if(result.ok!==ref(a))assert.fail(tag+" ["+a+"] "+JSON.stringify(result));
    if(!result.ok)return;
    accepted++;
    assert(a.filter((n,i)=>n!==start[i]).length>=2,tag+" initial or one-axis pass");
    manipulate(p,a);
  }
  check(0);
  assert(accepted>0&&accepted/count<.05,tag+" "+accepted+"/"+count);
  stats.plans++;stats.proposals+=count;stats.solutions+=accepted;
}
function proof(m,s){
  const {plan:p,c}=C.open(m,s),initial=B.start(p);
  assert.equal(K.calibration(m,s),"won");
  assert(B.same(s.answer,initial)&&s.certified&&!s.done&&K.grade(m,s)==="apply");
  assert(c.sample===(m.kind==="B"?m.zs[s.v].n:null));
  assert(m.kind==="E"?c.anchor.k===s.cursor:c.anchor===null);
  const value={...s,done:true,answer:p.example.slice(),earlier:initial,reason:"probe"};
  const out=K.restore(m,JSON.parse(JSON.stringify(value)));
  assert(out.done&&out.certified&&B.same(out.earlier,initial)&&out.reason==="probe");
  assert.equal(K.grade(m,out),"won");
  for(const patch of [{answer:initial},{rows:[]},{certified:false},{evidence:[]}]){
    const stale=K.restore(m,{...value,...patch});
    assert(!stale.done&&C.grade(m,stale)!=="won");
  }
  const old=K.restore(m,{v:s.v,cursor:s.cursor,rows:s.rows,pick:s.pick,done:true});
  assert(old.done&&old.round===undefined&&!old.certified,"legacy calibration");
}
for(const id of ids){
  const m=K.cases.get(id);
  assert(m&&C.has(m),id);stats.cases++;
  for(let v=0;v<K.variants(m);v++)for(let round=0;round<3;round++){
    const demo=C.demo(m,round,v);
    proof(m,demo);stats.demos++;
    const task=C.open(m,demo);
    if(id!=="mass-spec")examine(task.c,task.plan);
    if(m.kind!=="B")continue;
    const gaps=new Set();
    for(let i=0;i<K.count(m);i++)for(let j=0;j<K.count(m);j++){
      if(i===j)continue;
      const s=C.begin(m,K.fresh(m,v),round);s.pick=[v];s.cursor=j;
      K.record(s,i);assert(!C.open(m,s));K.record(s,j);
      if(K.calibration(m,s)!=="won"){
        assert(!C.open(m,s));stats.unresolved++;continue;
      }
      assert(!C.open(m,{...s,pick:[(v+1)%K.variants(m)]}));
      const {c,plan:p}=C.open(m,s),ref=reference(c);stats.pairs++;
      assert(B.valid(p,p.example)&&ref(p.example)&&p.judge(p.example).ok,id);
      assert(!p.judge(B.start(p)).ok,id);
      if(id!=="mass-spec")continue;
      // The foil depends on field spacing, including rounding of measured spots.
      const delta=Math.abs(c.rows[0].x-c.rows[1].x);
      const observed=.2*Math.abs(c.rows[0].ys[0]-c.rows[1].ys[0])/[.16,.25,.32][round];
      const key=[delta,Math.ceil(observed-.50000001),Math.floor(observed+.50000001)].join("/");
      if(!gaps.has(key)){gaps.add(key);examine(c,p);}
    }
  }
}
assert.equal(stats.cases,19);
assert.equal(stats.demos,150);
assert.equal(stats.pairs,4386);
console.log("EM measurement applications",JSON.stringify(stats));
