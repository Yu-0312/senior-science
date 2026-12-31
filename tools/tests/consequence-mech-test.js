/* node tools/tests/consequence-mech-test.js [--ja]
   Check all mechanics applications using registered measurements. The optional
   second pass compares the generated Japanese module without browser storage.
   This deliberately exercises the apparatus contract in isolation from the
   consequence controller's navigation and save/restore tests. */
"use strict";
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const root=path.resolve(__dirname,"../.."),w={PhysicsLab:{}};
function load(name,context=w,locale=""){
  const file=path.join(root,locale,"js/missions",name+".js");
  new Function("window",fs.readFileSync(file,"utf8"))(context);
}
for(const name of ["engine","catalog","mech","scene","inquiry","inquiry-mech-kit",
    "inquiry-mech-1","inquiry-mech-2","inquiry-mech-3"])load(name);
const K=w.ProbeLab,B=K.inquiry;
const ids=K.catalog.slice(0,72).map(([id])=>id).filter(id=>["B","E"].includes(K.cases.get(id).kind));
assert.equal(ids.length,20);
function modules(locale){
  const jobs=new Map();
  const add=(id,title,make)=>{
    assert(!jobs.has(id)&&ids.includes(id)&&title&&typeof make==="function",id);
    jobs.set(id,make);
  };
  // The application itself can only see the public geometry APIs.
  load("consequence-mech",{ProbeLab:{inquiry:B,art:K.art,consequence:{add}}},locale);
  assert.deepEqual([...jobs.keys()].sort(),ids.slice().sort());
  return jobs;
}
const jobs=modules(""),jp=process.argv.includes("--ja")?modules("ja"):null;
function* scenarios(){
  for(const id of ids){
    const m=K.cases.get(id);
    for(let v=0;v<K.variants(m);v++){
      const all=B.open(m,v,range(K.count(m))).c;
      const sign=m.rule==="max"?1:-1;
      const anchor=m.kind!=="E"?null:all.rows.reduce((a,b)=>sign*a.ys[0]>sign*b.ys[0]?a:b);
      const rows=anchor?all.rows.filter(q=>Math.abs(q.k-anchor.k)<=1):all.rows;
      const sample=anchor?null:m.zs[v].n;
      for(let round=0;round<3;round++){
        const c={...all,rows,round,sample,anchor};
        const plan=jobs.get(id)(c),translated=jp?.get(id)(c);
        yield {id,c,plan,v,translated,key:[id,v,round].join("/")};
      }
    }
  }
}
function grid(plan,visit){
  const state=[];
  function step(k){
    if(k===plan.axes.length){visit(state);return;}
    for(let j=0;j<=plan.axes[k].last;j++){state[k]=j;step(k+1);}
  }
  step(0);
}
function dragTo(g,goal){
  if(g.tap)return [g.x,g.y];
  if(g.type==="rail")return g.points[goal[g.indices[0]]];
  assert.equal(g.type,"pad");
  return g.points.find(p=>g.indices.every((i,j)=>goal[i]===p[2+j])).slice(0,2);
}
function reach(plan,goal,key){
  // Round the initial and final pointer locations independently at a 240 px
  // work surface, narrower than the one visible in a 320 px phone layout.
  for(const shift of [0,.25,.5,.75]){
    const pixel=p=>p.map(value=>2*(Math.round(value/2+shift)-shift));
    let a=B.start(plan);
    for(let k=0;k<B.grips(plan,a).length;k++){
      const g=B.grips(plan,a)[k];
      if(g.indices.every(i=>a[i]===goal[i]))continue;
      a=B.apply(plan,a,g,pixel(dragTo(g,goal)),pixel([g.x,g.y]));
    }
    assert.deepEqual(a,goal,key+" unreachable "+goal);
  }
}

const close=(a,b,d)=>Math.abs(a-b)<d+1e-9,rad=t=>t*Math.PI/180,range=n=>Array.from({length:n},(_,i)=>i);
const {hypot,abs,sqrt,sin,cos,tan,PI}=Math;
function independently(s){
  const {id,c,plan:p}=s,u=c.sample,r=c.round;
  const m=K.cases.get(id);
  if(m.kind==='E'){
    const vals=m.xs.map(q=>m.compute(q.n)),best=(m.rule==='min'?Math.min:Math.max)(...vals);
    assert.equal(m.compute(c.anchor.x),best);
    assert.ok(c.rows.includes(c.anchor));
  }else assert.equal(m.zs[s.v].n,u);
  switch(id){
  case 'uniform-accel':{
    const [a,b]=[[4,14],[7,16],[9,19]][r];
    const track=range(24).map(x=>Number(x>=a)+Number(x>=b));
    return ([i,j])=>{
      const result=Array(24).fill(0);let l=i,f=1;
      for(let t=0;t<j;t++){if(l===24)f=-1;if(l===0&&f<0)return false;result[f===1?l:l-1]++;l+=f;}
      return result.every((q,k)=>q===track[k]);
    };
  }
  case 'freefall':{
    const [time,v]=[[3.2,3],[4.1,3.5],[3.6,3.2]][r];
    return ([i,j])=>{
      const speed=sqrt(2*u*(.4+i*.1));
      return close(speed,v,.2)&&close(j*.1+speed/u,time,.12);
    };
  }
  case 'measurement-error':{
    const model=K.cases.get(id),observations=[...p.live(B.start(p)).matchAll(/[ABCD] 讀 ([\d.]+)、槽 ([\d.]+) mm/g)];
    assert.equal(observations.length,4);
    const fit=observations.map(([,raw,slot])=>{
      const code=Number(raw);
      return code>model.compute(+slot,u)+1e-8?2:code<model.compute(+slot-.3,u)-1e-8?0:1;
    });
    return a=>B.same(a,fit);
  }
  case 'newton2':{
    const [v,x,t]=[[3,5.25,2.25],[4,4.75,1.69],[5,6.75,2.35]][r];
    return ([i,j])=>{
      const brakeTime=u*v/(2+j/2),cruiseTime=.25*i/v;
      return close(cruiseTime+brakeTime,t,.08)&&close(v*(cruiseTime+.5*brakeTime),x,.16);
    };
  }
  case 'incline-applied-force':{
    const kg=2.5+.5*r,gravity=9.8*kg,cap=gravity*cos(PI/6)/2;
    return ([i,j])=>j+1>=9+2*r&&[-1,1].every(h=>close(.5*i+h*(1+j),gravity*sin(PI/6),cap));
  }
  case 'conveyor-friction':{
    // Belt does work v_belt · impulse. The rest of the energy decrease heats the surfaces.
    const cross=[1.2,-2.2,2.8][r];
    return ([i,j])=>{
      const angle=rad(-72+j*3),x=(i+2)/5*cos(angle),y=(i+2)/5*sin(angle)+cross;
      const impulse=2*(3-x),q=x*x+y*y-9+3*impulse;
      return q<=.04+1e-9;
    };
  }
  case 'torque-equilibrium':{
    const [x,y]=[[-25,12],[20,16],[-10,21]][r];
    return ([i,j])=>{
      const alpha=rad(4*j),weights=[[u,x,y],[2,50*cos(alpha),-50*sin(alpha)]];
      const edges=[[4*i-62.5,1,1],[4*i-57.5,1,-1],[-2.5,2,1],[2.5,2,-1]];
      return edges.every(([line,k,sgn])=>sgn*weights.reduce((t,p)=>t+9.8*p[0]*(p[k]-line),0)>=-1e-8);
    };
  }
  case 'hookes-law':{
    const [speed,F]=[[1.8,23.5],[1.95,27],[2.1,30]][r];
    return ([a,b,d,j])=>{
      const x=(2+j)/200,force=[a,b,b,d,d,d,d].reduce((sum,on)=>sum+on*u*x,0);
      return force<=F+1e-9&&close(sqrt(force*x),speed,.07);
    };
  }
  case 'rolling-motion':
    return ([i,j])=>{
      const F=(4+j)/10,f=F*((i-20)/20-u)/(1+u);
      return close(f,0,.09)&&close(F+f,[1.6,2.3,3.2][r],.08);
    };
  case 'incline-friction-coefficient':{
    const [weight,x]=[[7.84,-4],[9.8,6],[11.76,-5]][r],feasible=[];
    // A vertical-force and moment balance about the left jaw.
    for(let N=4;N<=90;N++){
      for(let i=0;i<=40;i++){
        const R=((10+x)*weight-N*(i/2-10))/20,L=weight-R;
        if(close(L,0,u*N)&&close(R,0,u*N))feasible.push([i,N-4]);
      }
      if(feasible.length)break;
    }
    return a=>feasible.some(b=>B.same(a,b));
  }
  case 'collision2d':{
    const phi=Math.asin(.7),unit=[cos(phi),sin(phi)],impulse=5*unit[0];
    const red=unit.map(t=>t*impulse),white=[5-red[0],-red[1]];
    return ([i,j])=>{
      const whiteTime=(2.5+i/2)/hypot(...white),redTime=(2.2+i/2+j*.02)/hypot(...red);
      return close(whiteTime,r+1,.02)&&close(redTime,r+1,.02)&&close(whiteTime,redTime,.01);
    };
  }
  case 'recoil':{
    const [pace,d,D]=[[2,1,5],[1.5,1.5,4.5],[4,2,10]][r];
    return ([i,j])=>{
      const load=(j+1)/2,p=.5*(1+i/2),after=(pace*load-p)/(load+u),dist=D*p/(p+u*pace);
      return close(dist,d,.04)&&close(after,0,.025);
    };
  }
  case 'ballistic-pendulum':{
    const [distance,speed]=[[5,.35],[8,.55],[10,.25]][r];
    // Equal masses of clay and bob give v_after = v_before/2.
    const speedAfterImpactSq=2*.2/.2/4;
    return ([i,j])=>{
      const angle=rad(2*j+2),x=(6+i)*sin(angle),h=2*(6+i)*sin(angle/2)**2;
      return close(x,distance,.4)&&close(sqrt(speedAfterImpactSq-.196*h),speed,.045);
    };
  }
  case 'water-rocket':{
    const [wind,v]=[[3,2.2],[-5,3.2],[7,1.2]][r];
    return ([i,j])=>{
      const m=.4+.1*i,t=rad(90+2.5*(j-22));
      return close(u*cos(t)+wind,0,m*.6)&&close(u*sin(t),(v+9.8)*m,m*.6);
    };
  }
  case 'work-energy':
    return a=>Math.abs(a[1]-a[0])>=8&&a.every(i=>close(sqrt(4*(.1+.05*i)*(1.9-.05*i)),[1.2,1.6,1.93][r],.05));
  case 'conservative':{
    const [,A,C]=p.ask.match(/甲 ([\d.]+) J、乙 ([\d.]+) J/);
    return ([i,j])=>{
      const x=i/5+.6,y=.5+.1*j;
      return [x,6-x].every((s,k)=>{
        const L=hypot(s,y),force=u+2*9.8*sin(Math.atan(y/s));
        return close(L*force,k?+C:+A,.55);
      });
    };
  }
  case 'friction-thermal':{
    const [budget,end,lo,hi]=[[9,16,6,9],[8,18,7,10],[11,17,9,12]][r],base=u*10;
    return ([i,j])=>{
      let stored=budget,stop;
      for(let z=base;z<base+20;z++){
        const slick=z>=i&&z<i+j+2;
        if(!slick&&z>=base+lo&&z<base+hi)return false;
        if(!slick&&--stored===0)stop=z+1-base;
      }
      return end===stop;
    };
  }
  case 'circular':{
    const [goal,change]=[[4.75,3.06],[3.75,5.66],[2.75,7.39]][r];
    return ([i,j])=>{
      const theta=rad(3.75*j),nx=-sin(theta),ny=cos(theta),dx=4-8*nx*nx,dy=-8*ny*nx;
      const dot=(goal-i/4)*dx+2*dy,area=Math.abs((goal-i/4)*dy-2*dx);
      return close(hypot(dx-4,dy),change,.12)&&dot>0&&area<=.84+1e-8;
    };
  }
  case 'banked-curve':{
    const speeds=[[10,16],[8,13],[12,19]][r],winners=[];
    for(let height=30;height>=12;height--){
      for(let j=0;j<=10;j++)if(speeds.every(v=>{
        const road=tan(rad(17+2*j)),fluid=v*v/392,dh=20*(fluid-road)/(1+fluid*road);
        assert(height>=Math.abs(dh)&&height+Math.abs(dh)<42,'dry bottom or overflow');
        return height+Math.abs(dh)<=30+1e-8;
      }))winners.push([j,height-12]);
      if(winners.length)break;
    }
    return a=>winners.some(b=>B.same(a,b));
  }
  case 'rotation-dynamics':{
    const [v,w]=[[4,8],[3.5,4.4],[4.4,4.9]][r];
    return ([i,j])=>{
      const m=(1+j)*.5,R=.2+.05*i,omega=sqrt(2*1.6*9.8*m/(u+m*R*R));
      return close(omega,w,.15)&&close(omega*R,v,.09);
    };
  }
  }
  throw Error(id);
}

let plans=0,trials=0,wins=0;
for(const s of scenarios()){
  const {plan:p,translated:j,key}=s,initial=B.start(p),test=independently(s);
  assert(p.ask&&p.hint&&p.axes.length&&B.valid(p,p.example),key+" plan");
  assert(p.judge(p.example).ok&&!p.judge(initial).ok,key+" initial or example");
  if(j)assert.deepEqual(j.example,p.example,key+" translation changed the example");
  for(const g of B.grips(p,initial)){
    assert(g.x>=12&&g.x<=468&&g.y>=12&&g.y<=228,key+" control outside drawing");
    if(g.type==="rail")for(let i=1;i<g.points.length;i++){
      const [x,y]=g.points[i],[a,b]=g.points[i-1];
      assert(Math.hypot(a-x,b-y)>=3.7,key+" compressed scale");
    }
  }
  for(const a of [initial,p.example]){
    for(const t of [0,.4,1])p.draw(a,t);
    assert(!/undefined|null|Infinity|NaN|@\d/.test(p.live(a)+p.judge(a).note),key+" live");
  }
  let validCount=0;
  grid(p,a=>{
    const expected=test(a),answer=p.judge(a);
    assert.equal(answer.ok,expected,key+" physics "+a);
    if(j)assert.equal(j.judge(a).ok,expected,key+" translation "+a);
    if(expected){
      assert(a.reduce((d,x,i)=>d+Math.abs(x-initial[i]),0)>1,key+" adjacent solution");
      reach(p,a,key);
      validCount++;
    }
    trials++;
  });
  assert(validCount>0,key+" no valid configuration");
  wins+=validCount;plans++;
}
assert.equal(plans,168);
console.log("Mechanics applications •",ids.length,"instruments •",plans,"scenarios •",
  trials,"configurations •",wins,"physical solutions",jp?"• Japanese matches":"");
