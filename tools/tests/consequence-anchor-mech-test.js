/* node tools/tests/consequence-anchor-mech-test.js [--ja [translated-module.js]]
   The real calibration decides which observations can be used. Independently compute
   all acceptable configurations without calling the application controller.
   A supplied path is useful for an untranslated working tree. */
"use strict";
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const root=path.resolve(__dirname,"../.."),w={PhysicsLab:{}};
const file=name=>path.join(root,"js/missions",name+".js");
function load(source,target=w){new Function("window",fs.readFileSync(source,"utf8"))(target);}
for(const name of ["engine","catalog","mech","scene","inquiry"])load(file(name));
const K=w.ProbeLab,B=K.inquiry;
const ids=K.catalog.slice(0,72).map(([id])=>id).filter(id=>["D","R"].includes(K.cases.get(id).kind));
assert.equal(ids.length,22);
function registry(source){
  const labs=new Map();
  function add(id,title,make){
    assert(!labs.has(id)&&ids.includes(id)&&title&&typeof make==="function",id);
    labs.set(id,make);
  }
  load(source,{ProbeLab:{art:K.art,inquiry:B,consequence:{add}}});
  assert.deepEqual([...labs.keys()].sort(),ids.slice().sort());
  return labs;
}
const jobs=registry(file("anchor-mech")),idx=process.argv.indexOf("--ja");
const ja=idx<0?null:registry(process.argv[idx+1]||path.join(root,"ja/js/missions/anchor-mech.js"));

function* observations(){
  for(const id of ids){
    const m=K.cases.get(id);
    for(let v=0;v<K.variants(m);v++)for(let k=0;k<K.count(m);k++){
      const keys=[k?0:1,k],s={...K.fresh(m,v),rows:keys,cursor:k};
      if(K.calibration(m,s)!=="won")continue;
      const c=B.context(m,v,keys);
      yield {...c,anchor:c.rows[1],sample:null};
    }
  }
}
function grid(p,test){
  const answer=[];
  function inspect(i){
    if(i===p.axes.length){test(answer);return;}
    for(let j=0;j<=p.axes[i].last;j++){answer[i]=j;inspect(i+1);}
  }
  inspect(0);
}
function reach(p,target,key){
  // Recompute the subsequent grip if a first movement took its mount
  // along with it. The 240 px plot is narrower than on a 320 px phone.
  for(const phase of [0,.25,.5,.75]){
    const pt=([x,y])=>[x,y].map(t=>2*(Math.round(t/2+phase)-phase));
    let a=B.start(p);
    for(let i=0;i<B.grips(p,a).length;i++){
      const g=B.grips(p,a)[i];
      if(g.indices.every(k=>a[k]===target[k]))continue;
      const from=pt([g.x,g.y]);
      const end=g.tap?from:g.type==="rail"?pt(g.points[target[g.indices[0]]]):
        pt(g.points.find(q=>g.indices.every((k,j)=>q[2+j]===target[k])));
      a=B.apply(p,a,g,end,from);
    }
    assert.deepEqual(a,target,key+" pointer "+target);
  }
}
const {hypot,abs,sqrt,sin,cos,PI}=Math;
const near=(a,b,e)=>abs(a-b)<=e+1e-9,rad=x=>x*PI/180;
function reference(c){
  const {id,round:r,anchor:{x,z,ys:[v,y]}}=c;
  switch(id){
  case "relative-motion":{
    const up=[9,15,23][r];
    return ([i,j])=>{
      const t=j/5;
      return near(x*sin(rad(z))*t,up,.35)&&near(x*cos(rad(z))*t,2*i,1.2);
    };
  }
  case "ticker-tape":{
    const dx=[.25,.5,1.25,2.5][c.variant];
    return ([i,j])=>[1+r,5+r].every(n=>{
      const t=n*z/1000;
      return near(500*x*t*t-20*i*t,-j*dx,.55*dx);
    });
  }
  case "vernier-micrometer":{
    const spare=[29.56,40.76,49.96][r]-(2+r)*(x+z/50);
    return ([i,j])=>near(50*(spare-5-i)-j,3,1);
  }
  case "incline":{
    const a=rad(x);
    return ([i,j])=>{
      const b=rad(2.5*i),T=j/4,N=19.6*cos(a)-T*sin(b);
      const net=19.6*sin(a)-z*N-T*cos(b);
      return near(N,19.6*cos(a)-[1,2.5,4][r],.23)&&near(net,0,.2);
    };
  }
  case "rope-over-edge":{
    const goal=[.4,.65,.9][r];
    return ([i,j])=>{
      const b=i/50,k=Math.round(15*1.063**j);
      const energy=d=>9.8*d*(z+d/2)-k*Math.max(0,d-b)**2/2;
      if(energy(goal-.02)<-1e-9||energy(goal+.02)>1e-9)return false;
      let lo=goal-.02,hi=goal+.02;
      for(let step=0;step<40;step++){
        const mid=(lo+hi)/2;
        if(energy(mid)>0)lo=mid;else hi=mid;
      }
      const F=k*(hi-b)-9.8*(z+hi);
      return near(F/x-9.8*z/x,2.8,1);
    };
  }
  case "stacked-block-friction":{
    const a=z/(x+3);
    return ([i,j,k])=>{
      const radius=.6+j/10,forward=a*(1-k)/20,travel=radius*PI;
      const u=sqrt(2*a*(i+1)/10),w=sqrt(u*u+2*forward*travel);
      if(!Number.isFinite(w)||w===0)return false;
      const t=forward?(w-u)/forward:travel/u;
      const lateral=Math.max(u,w)**2/radius;
      return near(t,[1.8,2.5,3.1][r],.08)&&radius>=([.9,1.7,2.7][r]-1e-9)&&
        lateral*lateral+forward*forward<=3.92**2+1e-9;
    };
  }
  case "two-rope-equilibrium":{
    const l=39.2*cos(rad(z))/sin(rad(x+z)),u=39.2*cos(rad(x))/sin(rad(x+z));
    return ([i,j,k])=>[l,u].every((F,t)=>{
      const length=.04*(7+(t?j:i)),wave=2*length/(t?k+1:1);
      return near(sqrt(F/.01)/wave,[[30,30],[36,54],[42,28]][r][t],2);
    });
  }
  case "force-table":{
    const [t,X,Y]=[[1,3,2],[1.5,-4,4],[2,1,-4]][r];
    const u=(3-z*[1,0,.6][x])*t/4,w=(4-z*[0,1,.8][x])*t/4;
    return ([i,j])=>hypot(u-X/t+.35*j*cos(rad(4*i)),w-Y/t+.35*j*sin(rad(4*i)))<=.2+1e-9;
  }
  case "spring-series-parallel":{
    const K=x===0?60*z/(60+z):x===1?60+z:z;
    return ([i,j,h])=>{
      const mass=.025*(1<<i)*(j+1),potential=K*((h-22)/100)**2/2;
      return near(PI*sqrt(mass/K)/2,[.18,.25,.3][r],.008)&&
        near(sqrt(2*potential/mass),[.8,1.2,.65][r],.04);
    };
  }
  case "lever-machine":{
    const ratio=[1/3,.75,.4][r];
    return ([i,j,k])=>{
      const output=3*(i+j+2),master=(k+2)/5;
      return near(360*ratio,360*(j+1)/(i+j+2),1e-10)&&
        output>=x*master-1e-9&&near(x*z*master/output,[6,7.5,9][r],.25);
    };
  }
  case "contact-pressure":{
    const P=10*z/x;
    return ([i,j])=>[.75,1].every((f,n)=>{
      const slope=sin(rad(2*i+2)),mark=[[7,43],[16,52],[35,67]][r][n];
      return near(f*P-j*1.15,mark*slope,2.5*slope);
    });
  }
  case "momentum-cons":{
    const m=2+x,u=m*z/(m+4),goal=[1.2,.5,-.2][r];
    return ([i,j,k])=>{
      const energy=100*(1+k)*(.02*j)**2;
      const dv=sqrt(2*energy*(m+4)/(4*m));
      return near(u-4*dv/(m+4),goal,.06)&&near((4-.2*i/u)*dv,[3,9,17][r],.34);
    };
  }
  case "impulse":{
    const V=[4.9-.14*(5-v),4.85-.45*(5-v),5.1-.82*(5-v)][r];
    return ([i,j])=>{
      // Integrate each piece with constant jerk.
      const h=z*(i+1)/50,t=z-h,atPeak=5-x*h/4;
      const dist=5*h-x*h*h/12+atPeak*t-x*t*t/6;
      return near(atPeak,V,.1)&&near(j*.25+dist,11+3*r,.14);
    };
  }
  case "multistage-rocket":{
    const dry=1.2+.4*r;
    return ([i,j,k])=>{
      const fueled=dry+(10+k)/10,start=dry+.9+6+(7*j+i)/5;
      return near(2*Math.log(start/(fueled+.9)),2*Math.log(x),.032)&&
        near(3*Math.log(fueled/dry),3*Math.log(z),.04);
    };
  }
  case "crumple-zone":{
    const body=x*(4+r)/100;
    return ([i,j])=>{
      const free=sqrt((i+1)*z/1400),F=120/(.02+.001*j),slow=14*body/F;
      if(free+slow<z-1e-9||free+slow>z+.010000001)return false;
      return near(14*free+7*slow-7*z,[.35,.52,.63][r],.022);
    };
  }
  case "skateboard-push":{
    const a=2.5*x,b=150*x/z;
    return ([i,j,k])=>{
      const t=(j+5)/10,d=k/10+t;
      const ball=-a*(x/2+d)+.5*(i+1)*t,other=b*(x/2+d);
      return near(d,1.5+.5*r,.01)&&near(ball,other,.12);
    };
  }
  case "potential":{
    const G=x*z*z/19.6-z,step=Math.ceil(G*5-1e-8)/100;
    const goal=Math.round(50*[.45*G+.15,.62*G+.17,1.22*G+.15][r])/50;
    return ([i,j])=>{
      const height=(i+1)*step,theta=rad(18+4*j),speed=sqrt(19.6*(G-height));
      // Reflect the velocity by subtracting twice the normal component.
      const u=2*speed*cos(theta)*sin(theta),v=speed-2*speed*cos(theta)**2;
      const final=sqrt(19.6*G),time=(v+sqrt(final*final-u*u))/9.8;
      return near(u*time,goal,.082*G)&&near(Math.acos(u/final)*180/PI,[51,30,49][r],3.5);
    };
  }
  case "energy-forms":{
    const target=[105,170,220][r];
    return ([i,a,b,d,e])=>{
      const generated=x*(z/100)*(i/100);
      const air=generated+x*(100-z)/100*(15-a-b*2-d*4-e*8)/15;
      return near(generated,target,6)&&near(x-air-generated,890-2*target,10);
    };
  }
  case "hydroelectric-power":{
    const total=9.8*x*z*.82;
    return ([i,j])=>{
      const area=PI*((16+i)/400)**2,P=total*Math.round(40*1.045**j)/1000;
      const q=Math.cbrt(1.6*P*area*area),target=x*[.2,.3,.35][r];
      return near(q,target,.05*target)&&near(.8*P/(9.8*q),[10,14,16][r],.58);
    };
  }
  case "centripetal":{
    const [m,p]=[[20,130],[35,35],[30,295]][r];
    const x0=49*x+.2*m*cos(rad(p)),y0=.2*m*sin(rad(p));
    return ([i,j])=>{
      const X=x0+.625*32*cos(rad(i*5))+.4*50*cos(rad(j*5));
      const Y=y0+.625*32*sin(rad(i*5))+.4*50*sin(rad(j*5));
      return hypot(X,Y)*z*z<=40+1e-9;
    };
  }
  case "rotation":{
    const w=x*z/2,theta=w*z/2;
    return ([i,j])=>{
      const wait=rad(15*i)/w,rate=2*w/(2+4*(.04*(j+2))**2);
      const error=theta+w*wait+(4-wait)*rate-rad([60,210,335][r]);
      return near(rate,[2.6,3.2,3.8][r],.12)&&cos(error)>=cos(rad(5))-1e-10;
    };
  }
  case "kepler-orbits":{
    const phi=rad([20,138,247][r])+PI*x**1.5;
    const u=-x*(1+z)-cos(phi),w=-sin(phi),d=hypot(u,w);
    return ([i,j])=>near(1000*d,800+40*j,25)&&(u*cos(rad(4.5*i))+w*sin(rad(4.5*i)))/d>=cos(rad(3))-1e-10;
  }
  }
  throw Error(id);
}
const textOK=text=>typeof text==="string"&&text&&!/undefined|null|Infinity|NaN|@\d/.test(text);
let count=0,groups=0,plans=0,wins=0;
const registered=new Set();
for(const entry of observations()){
  const {id}=entry;
  registered.add(id);
  groups++;
  const history=new Set();
  for(let round=0;round<3;round++){
    const key=[id,entry.rows.map(a=>a.k).join("-"),round].join("/");
    const c={...entry,round},p=jobs.get(id)(c),jp=ja?.get(id)(c);
    const expected=reference(c),initial=B.start(p),controls=B.grips(p,initial);
    assert(textOK(p.ask)&&textOK(p.hint)&&B.valid(p,p.example),key+" shape");
    assert(p.judge(p.example).ok&&!p.judge(initial).ok,key+" example or start");
    if(jp){
      assert.deepEqual(jp.example,p.example,key+" translation changed the example");
      assert(textOK(jp.ask)&&textOK(jp.hint),key+" Japanese prompt");
      assert.equal(jp.axes.length,p.axes.length,key+" Japanese controls");
      for(const [i,axis] of jp.axes.entries()){
        assert(textOK(axis.name),key+" axis "+i);
        for(let index=0;index<=axis.last;index++){
          const original=p.axes[i].label(index),translated=axis.label(index);
          assert(textOK(translated),key+" Japanese label");
          if(!/[\u3400-\u9fff]/.test(original))assert.equal(translated,original,key+" units");
        }
      }
      if(id==="energy-forms")for(let k=1;k<=4;k++){
        assert.match(jp.axes[k].label(0),/空気/);
        assert.match(jp.axes[k].label(1),/水槽/);
        assert(jp.axes[k].name.includes(String(1<<(k-1))));
      }
      if(id==="stacked-block-friction"){
        assert.match(jp.axes[2].label(0),/押す/);
        assert.match(jp.axes[2].label(1),/惰性/);
        assert.match(jp.axes[2].label(2),/制動/);
      }
    }
    // A different comparison reading may not change the continuation.
    const m=K.cases.get(id),other=(c.anchor.k+2)%K.count(m);
    const v=c.variant??0,alt=B.context(m,v,[other,c.anchor.k]);
    const next=jobs.get(id)({...alt,round,anchor:alt.rows[1],sample:null});
    assert.deepEqual(next.example,p.example,key+" comparison independent");
    assert.equal(next.ask,p.ask);assert.equal(next.hint,p.hint);
    assert.equal(next.live(initial),p.live(initial));
    assert.deepEqual(next.judge(initial),p.judge(initial));
    assert.deepEqual(next.judge(p.example),p.judge(p.example));
    for(const g of controls){
      assert(g.x>=12&&g.x<=468&&g.y>=12&&g.y<=228,key+" grip bounds");
      if(g.type==="rail")for(let k=1;k<g.points.length;k++){
        const [x,y]=g.points[k],[u,v]=g.points[k-1];
        assert(hypot(x-u,y-v)>=3.7-1e-9,key+" compressed grip scale");
      }
    }
    for(const t of [initial,p.example])for(const time of [0,.5,1]){
      p.draw(t,time);jp?.draw(t,time);
    }
    const accepted=[];
    grid(p,a=>{
      const yes=expected(a),result=p.judge(a);
      assert.equal(result.ok,yes,key+" physics "+a);
      assert(textOK(result.note)&&textOK(p.live(a)),key+" feedback "+a);
      if(jp){
        const translated=jp.judge(a);
        assert.equal(translated.ok,yes,key+" Japanese physics "+a);
        assert(textOK(translated.note)&&textOK(jp.live(a)),key+" Japanese feedback "+a);
      }
      if(yes){
        assert(!controls.some(g=>a.every((x,i)=>x===initial[i]||g.indices.includes(i))),key+" one-action pass");
        reach(p,a,key);
        if(jp)reach(jp,a,key);
        const label=a.join(",");
        assert(!history.has(label),key+" same answer as another round "+label);
        history.add(label);accepted.push(label);
      }
      count++;
    });
    assert(accepted.length,key+" unsolvable");
    wins+=accepted.length;plans++;
  }
}
assert.deepEqual([...registered].sort(),[...ids].sort());
assert.equal(groups,129);assert.equal(plans,387);
console.log("Mechanics D + R •",ids.length,"instruments •",groups,"observations •",plans,"scenarios •",
  count,"configurations •",wins,"physical solutions",ja?"• Japanese matches":"");
