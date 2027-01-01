// Additional EM checks for direct gestures, comparison readings and trajectories.
// node tools/tests/consequence-identity-em-test.js [site root or ja/]
"use strict";
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const src=path.resolve(process.argv[2]||process.env.PL_ROOT||path.join(__dirname,"../.."),"js/missions");
const env={},doc={createElementNS(_,kind){
  const attr={};return {localName:kind,kind,attr,textContent:"",getAttribute:k=>attr[k],setAttribute(k,v){attr[k]=v;}};
}};
for(const file of ["engine","catalog","em","scene","inquiry","inquiry-view","consequence",
  "consequence-em","pair-em","anchor-em","projection-em"]){
  new Function("window","document",fs.readFileSync(path.join(src,file+".js"),"utf8"))(env,doc);
}
const K=env.ProbeLab,B=K.inquiry,C=K.consequence,{abs,PI,sin,cos,hypot,atan2,sqrt}=Math;
const stats={demos:0,rim:0,holes:0,terminals:0,heaters:0,film:0,sails:0,rays:0,electrons:0,contours:0,scattering:0};
const radians=PI/180;
const close=(a,b,t=1e-7)=>assert(abs(a-b)<=t,JSON.stringify({a,b,t}));
const context=(id,r,sample)=>{const m=K.cases.get(id);return C.open(m,C.demo(m,r,sample));};
function draw(p,a){
  const children=[];K.art.paint({children,append:n=>children.push(n)},()=>p.draw(a.slice(),1));
  return children;
}
const traces=(p,a)=>draw(p,a).filter(v=>v.kind==="polyline").map(v=>v.attr.points.split(" ").map(q=>q.split(",").map(Number)));
function reading(p,a,re){
  const exact=s=>s.replace(/\s+/g,"").match(re);
  const label=draw(p,a).filter(v=>v.kind==="text").map(v=>exact(v.textContent)).find(Boolean);
  assert(label,"missing diagram reading "+re);return +label[1];
}
const updated=new Set(["closed-circuit-emf","meter-loading","rl-transient","bode-low-pass","solar-cell","nuclear-chain-reaction"]);
assert.equal(C.jobs.size,71);
for(const id of C.jobs.keys())for(let r=0;r<3;r++){
  const {plan:p}=context(id,r),s=B.start(p),gs=B.grips(p,s);
  assert(!p.judge(s).ok&&p.judge(p.example).ok,id);
  if(updated.has(id)){
    // Independent physical handles, neither singly able to solve a fresh attempt.
    assert.deepEqual(gs.map(g=>g.indices),[[0],[1]],id);
    for(const g of gs)for(const point of g.points)assert(!p.judge(B.apply(p,s,g,point)).ok,id);
  }
  if(id==="coil-torque"||id==="lenz")for(const g of gs){
    assert(Number.isFinite(g.reach)&&g.reach>=12);
    // A released pin or wire must have an actual hole close by.
    for(const miss of [[397,157],[450,33],[12,19]])assert.deepEqual(B.apply(p,s,g,miss),s,id);
    for(const [k,[x,y,i,j]] of g.points.entries()){
      const expect=s.slice();expect[g.indices[0]]=i??k;
      if(j!=null)expect[g.indices[1]]=j;
      for(const [u,v]of [[0,0],[12,5],[-12,4],[3,-12],[-4,12]]){
        const from=[g.x+u,g.y+v],to=[x+u,y+v];
        assert.equal(B.hit(gs,from,268/480)?.grip.index,g.index);
        assert.deepEqual(B.apply(p,s,g,to,from),expect,id);
        stats.rim++;
      }
      if(id==="coil-torque")stats.holes++;else stats.terminals++;
    }
  }
  stats.demos++;
}
assert.equal(stats.holes,3*17*17);
assert.equal(stats.terminals,3*3*5);
// Supply rails of a slide-wire bridge must not be separated by the
// battery in a vertical post. Both arms have the full source voltage.
{
  const {plan:p}=context("iv-measurement",0),lines=traces(p,B.start(p));
  const at=(a,x,y)=>a[0]===x&&a[1]===y;
  for(const [x,y] of [[18,167],[461,167]]){
    const lead=lines.find(t=>t.length===3&&at(t[1],x,221)&&(at(t[0],x,y)||at(t[2],x,y)));
    assert(lead&&lead.some(point=>at(point,x===18?209:223,221)), "open lower supply lead");
    assert(lines.some(t=>t.some(([a,b],i)=>i>0&&a===x&&b===y&&at(t[i-1],x,54))),"open bridge rail");
  }
}
// A lower winding tap lead must not go through the other terminal.
{
  const {plan:p}=context("lenz",0);
  for(const n of [1,3]){
    const trial=[n,n,n],gs=B.grips(p,trial),paths=traces(p,trial);
    for(const g of gs){
      const tip=paths.find(t=>t.at(-1)[0]===g.x&&t.at(-1)[1]===g.y);assert(tip);
      const [x,y]=g.points[n===1?0:4];
      for(let i=1;i<tip.length;i++){
        const [a,b]=tip[i-1],dx=tip[i][0]-a,dy=tip[i][1]-b;
        const u=Math.max(0,Math.min(1,((x-a)*dx+(y-b)*dy)/(dx*dx+dy*dy||1)));
        assert(hypot(a+u*dx-x,b+u*dy-y)>6,"shorted tap");
      }
    }
  }
}
for(let r=0;r<3;r++){
  const handles=id=>{const {plan:p}=context(id,r);return B.grips(p,B.start(p));};
  const current=handles("capacitor")[0].points;
  const x0=2*current[4][0]-current[0][0],y0=2*current[0][1]-current[4][1];
  const area=current.map(([x,y])=>(x-x0)*(y0-y));
  assert(area[0]>0);for(const a of area)close(a,area[0]);
  // The camera and the leading rod use one laboratory scale.
  const [bar,cam]=handles("rail-rods").map(g=>g.points);
  const unit=cam[4][0]-cam[0][0],{c}=context("rail-rods",r);
  for(const [k,[x]] of bar.entries())close((x-cam[0][0])/unit,c.anchor.ys[0]+c.anchor.z*(k+1)/4);
  // Switches change only the in-phase component. Keep the quadrature
  // scale attached to the sum and preserve a true right angle.
  const {plan:p}=context("transformer",r),origin=B.grips(p,B.start(p)).at(-1);
  const step=origin.points[0][1]-origin.points[1][1];
  for(let mask=0;mask<32;mask++){
    const a=[0,1,2,3,4].map(k=>mask>>k&1).concat(28);
    const q=B.grips(p,a).at(-1);
    close(q.x-origin.x,step*mask);close(q.y-origin.y,-4*step);
  }
  for(const {points:q}of handles("hall-effect")){
    const radius=q[4][0]-q[0][0];
    for(const [k,h]of [-1,-.5,-.4,-.2,0,.2,.4,.5,1].entries()){
      close(hypot(q[k][0]-q[0][0],q[k][1]-q[4][1]),radius);
      close((q[4][1]-q[k][1])/radius,h);
    }
  }
  for(const [x,y] of handles("solar-cell")[1].points)close(hypot(x-454,y-125.5),84);
}
function* tasks(id){
  const m=K.cases.get(id),dual=K.two(m),count=K.count(m);
  for(let v=0;v<(dual?K.variants(m):1);v++)for(let r=0;r<3;r++)for(let a=0;a<count;a++)for(let b=dual?(a?0:1):a+1;b<(dual?(a?1:2):count);b++){
    const s=C.begin(m,K.fresh(m,v),r);
    K.record(s,b);K.record(s,a);
    if(dual)s.cursor=a;
    if(!C.certify(m,s))continue;
    yield C.open(m,s);
  }
}
// Recalculate the four disputed comparison edges independently from pupil data.
for(const {plan:p,c}of tasks("resistors")){
  const R=c.rows.map(row=>row.ys[0]),goals=[[1,2],[2.5,1.5],[4,3]][c.round];
  for(let i=0;i<=70;i++)for(let j=0;j<=90;j++)for(const k of [0,1]){
    const q=(k?71-i:i+1)*j*j/(7200*R[k]),goal=goals[k];
    if(abs(abs(q-goal)-goal/20)>.000501)continue;
    const shown=reading(p,[i,j],k?/^B([.\d]+)J$/:/^A([.\d]+)J$/);
    const fits=v=>abs(v-goal)<=goal/20+1e-8;
    assert.equal(fits(shown),fits(q),"heater heat");
    assert(p.live([i,j]).replace(/\s/g,"").includes("Q("+(k?"B":"A")+")"+shown+"J"));
    stats.heaters++;
  }
}
for(const {plan:p,c}of tasks("wheatstone")){
  const {x,z}=c.anchor,series=6*x/(6+x)+6*z/(6+z)+c.round;
  const max=reading(p,[series*8-8,0],/^([.\d]+)mW$/);
  for(const k of [-1,1]){
    assert(reading(p,[series*8-8+k,0],/^([.\d]+)mW$/)<max,"film maximum");
    stats.film++;
  }
}
for(const {plan:p,c}of tasks("blackbody")){
  const threshold=[18,14,11][c.round];
  for(let i=0;i<=24;i++)for(let j=0;j<=24;j++){
    const force=(i+2*j)*c.anchor.ys[1]/(2+c.round)**2;
    if(abs(force-threshold)>.005001)continue;
    const shown=reading(p,[i,j],/^F([.\d]+)$/);
    assert.equal(shown>=threshold,force+1e-8>=threshold,"light pressure");
    stats.sails++;
  }
}
for(const {plan:p,c}of tasks("mass-energy")){
  const [lo,hi]=c.rows.map(row=>row.ys[0]),aim=[0,30,-35][c.round];
  const wrap=d=>abs(((d+540)%360)-180);
  // Invariant mass is graded by the best discrete angle. Rounding may
  // alter the absolute residual but must not reorder the winners.
  const massTarget=[24,44,68][c.round];
  const winners=values=>{
    const errors=values.map(v=>abs(v-massTarget)),best=Math.min(...errors);
    return errors.flatMap((d,j)=>d<best+1e-8?[j]:[]);
  };
  const mass=Array.from({length:37},(_,j)=>sqrt(2*lo*hi*(1-cos((10*j-180)*radians))));
  const shown=mass.map((_,j)=>reading(p,[0,j],/^M([.\d]+)pg$/));
  assert.deepEqual(winners(shown),winners(mass),"nearest mass");
  for(let i=0;i<72;i++)for(let j=0;j<=36;j++){
    const u=(i*5-180)*radians,v=(j*5-90)*radians;
    const heading=atan2(lo*sin(u-v)+hi*sin(u+v),lo*cos(u-v)+hi*cos(u+v))/radians;
    if(abs(wrap(heading-aim)-3)>.05001)continue;
    const shown=reading(p,[i,j],/^∠p([+\-.\d]+)°$/);
    assert.equal(wrap(shown-aim)<=3+1e-8,wrap(heading-aim)<=3+1e-8,"momentum bearing");
    stats.rays++;
  }
}
for(const key of ["heaters","film","sails","rays"])assert(stats[key]>0,key);
// Check the drawn normal position, including turnarounds. t along each
// trace is defined by its horizontal displacement in units of 34 px.
for(let r=0;r<3;r++)for(let v=0;v<K.variants(K.cases.get("photoelectric"));v++){
  const {plan:p,c}=context("photoelectric",r,v),U=[.3,.55,.8][r];
  for(let step=0;step<=28;step++){
    const flights=traces(p,[step,step]).filter(q=>q.length>50);
    assert.equal(flights.length,2);
    for(const [k,f]of flights.entries()){
      const K0=([5.2,5.8][k]-c.sample)*cos(step*3*radians)**2;
      assert.equal(f.at(-1)[1]<43-1e-8,K0>U+1e-9,"electron crossing");
      for(const [x,y] of f){
        const t=(x-f[0][0])/34;
        if(y>=43)close((177-y)/134,2*t*sqrt(K0/U)-t*t);
      }
      stats.electrons++;
    }
  }
}
const {plan:potential}=context("electric-potential",0);
for(let i=0;i<=24;i++){
  const V=900/hypot(4,i/5)+3600/hypot(8,i/5);
  const [curve]=traces(potential,[0,i,0]);
  assert(curve.length>10);
  for(const [u,v]of curve){
    const x=(u-34)/25,y=(198-v)/25;
    close(900/hypot(x,y)+3600/hypot(12-x,y),V,.16);
    stats.contours++;
  }
}
// A trial periapsis is admissible only at r >= 2a. The displayed orbit
// must be the trial conic, not the correct one taken from the observations.
const {plan:scatter}=context("rutherford",1);
for(const i of [0,8,10,11,15,22,30])for(const j of [0,3,20,37,45]){
  const orbit=traces(scatter,[i,j]).find(q=>q.length>50),e=i/10,d=(90+2*j)*radians;
  assert.equal(!!orbit,i>10);
  for(const [u,v]of orbit||[]){
    const x=(u-213)/39,y=(207-v)/39;
    close(e*(x*cos(d)+y*sin(d))-hypot(x,y),e*e-1);stats.scattering++;
  }
}
console.log("EM direct apparatus and visible boundaries",JSON.stringify(stats));
