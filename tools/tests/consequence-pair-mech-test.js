/* node tools/tests/consequence-pair-mech-test.js [--ja [translated-module.js]]
   The real calibration decides which pairs can be used. Independently compute
   all acceptable configurations without calling the application controller.
   A supplied path is useful for an untranslated working tree. */
"use strict";
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const root=path.resolve(__dirname,"../.."),w={PhysicsLab:{}};
const file=name=>path.join(root,"js/missions",name+".js");
function load(source,target=w){new Function("window",fs.readFileSync(source,"utf8"))(target);}
for(const name of ["engine","catalog","mech","scene","inquiry"])load(file(name));
const K=w.ProbeLab,B=K.inquiry;
const ids=K.catalog.slice(0,72).map(([id])=>id).filter(id=>["P","T"].includes(K.cases.get(id).kind));
assert.equal(ids.length,21);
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
const jobs=registry(file("pair-mech")),idx=process.argv.indexOf("--ja");
const ja=idx<0?null:registry(process.argv[idx+1]||path.join(root,"ja/js/missions/pair-mech.js"));

function* pairs(){
  for(const id of ids){
    const m=K.cases.get(id);
    for(let v=0;v<K.variants(m);v++)for(let a=0;a<K.count(m);a++){
      for(let b=a+1;b<K.count(m);b++){
        const keys=[a,b],s={...K.fresh(m,v),rows:[b,a],pick:[b,a],cursor:b};
        if(K.calibration(m,s)!=="won")continue;
        assert.equal(K.calibration(m,{...s,pick:keys}),"won",id+" order");
        yield {...B.context(m,v,keys),anchor:null,sample:null};
      }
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
  const {id,round:r,rows:[lo,hi]}=c;
  switch(id){
  case "projectile":{
    const goal=[[.65,-.8],[-.55,1],[.68,1.05]][r];
    return ([i,j])=>[lo,hi].every((p,k)=>{
      const t=28*sin(rad(p.x))/9.8;
      return near((i-20)*t/10+(j-16)*t*t/20,goal[k],k?.15:.08);
    });
  }
  case "motion-sensor":{
    const dt=[7,10,15][r],first=2000*(2+1.7*lo.x)/340;
    return ([i,j])=>{
      const far=first+(i+1),period=25+j;
      return far-first>=dt-1e-9&&period-far>=dt-1e-9&&period<=[37,43,53][r];
    };
  }
  case "reaction-time":{
    const goal=[[43.3,51.5],[40,45.9],[42.5,49.3]][r];
    return ([i,j])=>[lo.x,hi.x].every((v,k)=>{
      const x=30+i/4,w2=v*v-10*(x-.8*v);
      return near(w2<=0?.8*v+v*v/10:x+w2/(10-.2*j),goal[k],.25);
    });
  }
  case "chase-and-meet":{
    const L=[31.5,39.6,46.5][r],t=[4.25,5.3,5][r];
    const span=hi.x**2-lo.x**2;
    return ([i,j])=>{
      const second=sqrt(L*L+span*span-2*L*span*cos(rad(2.5*i)));
      return near(L/(8+j/2),t-lo.x,.08)&&near((L+second)/(8+j/2),hi.x-lo.x,.08);
    };
  }
  case "inertia":{
    const [gap,v]=[[5.59,2.6],[3.36,1.4],[3.19,1.85]][r];
    return ([i,j])=>{
      const t1=(4+i)/20,t2=(44+j)/20;
      const dx=(t2-t1)*(.5*(t2-t1)+4-t2);
      return near(dx,gap,.08)&&near(t2-t1,v,.05);
    };
  }
  case "table-hanger":{
    const [u,v]=[[.97,1.34],[1.47,1.63],[1.55,1.64]][r];
    return ([i,a,b,d])=>{
      const assist=3*a+6*b+12*d,L=.2+i/40;
      if(.4*(4*9.8-assist)>=1.6*9.8-1e-9)return false;
      const out=1.6*9.8*L-.3*(4*9.8-assist)*L,done=out+9.8*.4*(1-L);
      return near(sqrt(out/2.8),u,.035)&&near(sqrt(done/2.8),v,.025);
    };
  }
  case "friction":{
    const target=rad([40,52,25][r]);
    return ([i,j])=>{
      const x=hi.x-i/2,y=j/2,f=hypot(x,y),d=(f-5.88)/4;
      return hypot(lo.x-i/2,y)<=9.8&&f>9.8&&d>=1.18&&
        (x*cos(target)+y*sin(target))/f>=cos(rad(1.5))-1e-12;
    };
  }
  case "wall-friction":{
    const T=[.95,1.22,1.47][r];
    return ([i,j])=>{
      const period=180/(96+4*j),radius=.5+.1*i,speed=2*PI*radius/period;
      const N=2*speed**2/radius;
      return .4*N>=19.6&&N<=55&&near(period,T,.04);
    };
  }
  case "atwood":{
    const run=4*lo.x*hi.x*9.8/(lo.x+hi.x),held=98;
    const y=[[159,185],[213,245],[265,305]][r];
    return ([i,j])=>[run,held].every((F,k)=>near((i+1)*F/10,y[k]-j*15,7));
  }
  case "truss-bridge":{
    const cap=[200,300,400][r];
    return ([i,j])=>{
      const x=(i+2)/4,u=10*j;
      const left=(1200*6.5-u*(13-x))/13;
      const M=left*6.5+u*(6.5-x);
      return u<=cap&&left<=665-cap+1e-9&&M<=3600+1e-8;
    };
  }
  case "collision":{
    const [t,k]=[[2,1],[2.25,.5],[2.25,2]][r];
    return ([i,j])=>{
      const d=(j+2)/5,u=.08*i;
      return near(t*(u-4*lo.x),d,.18)&&near(t*(u-4*hi.x),-k*d,.18);
    };
  }
  case "center-of-mass":{
    const targets=[[3,6],[4.5,8.5],[4.25,5.75]][r];
    return ([i,j])=>[lo.x,hi.x].every((m,k)=>{
      const initialMoment=(3+m)*(i/4)+10*m;
      const finalMoment=targets[k]*(3+m)+(10-.3*(j+1))*m;
      return near(initialMoment,finalMoment,.15*(m+3));
    });
  }
  case "rocket-equation":{
    const [gx,gy]=[[3.68,.79],[3.36,-1.29],[3.77,0]][r];
    const a=2*Math.log(100/30),b=2*Math.log(100/28);
    return ([i,j])=>hypot(a*cos(rad(i*3))+b*cos(rad(j*3))-gx,
      a*sin(rad(i*3))-b*sin(rad(j*3))-gy)<=.13;
  }
  case "work-power":{
    const [D,E]=[[11,122],[19,302],[27.5,374]][r];
    return ([i,j])=>{
      const v=(i-9)/10,t=(2+j)/4;
      return near(20-t+10*v,D,.3)&&near(200+10*v*(10+t),E,5);
    };
  }
  case "energy-track":{
    const angles=[[37,80],[45,70],[72,98]][r];
    return ([i,j])=>[lo.x,hi.x].every((h,k)=>{
      const energy=19.6*(h-3)-9.8+200*((16+i)/200)**2;
      const E=t=>19.6*(.2+j*.04)*(1-cos(rad(t)));
      return E(angles[k]-2)<=energy+1e-9&&energy<=E(angles[k]+2)+1e-9;
    });
  }
  case "work-angle":{
    const [x,w]=[[3.6,40],[3.7,95],[5,185]][r];
    return ([i,j])=>{
      const d=(5+i)/10,work=48*d*cos(rad(lo.x))+96*cos(rad(hi.x-2.5*j));
      return near(d+2*cos(rad(2.5*j)),x,.1)&&near(work,w,4.5);
    };
  }
  case "simple-machine-efficiency":{
    const N=r+4;
    return ([i,j])=>{
      const height=2*PI*N*(.06+i/200),distance=2*PI*N*(.14+j/50);
      return near(height,3,.1)&&distance<=8.5&&147*height<=67*distance*.88;
    };
  }
  case "loop-track":{
    const loss=[0,.02,.045][r],cap=[3.2,3.7,4.1][r];
    return ([i,j])=>{
      const F=17/(2+j/8)**2;
      const normal=(height,angle,field)=>{
        const slope=cos(rad(angle));
        const v2=19.6*(height-loss-.4*(1+slope));
        return .5*v2/.4-4.9*slope+field;
      };
      const edge=5+2.5*i;
      return normal(lo.x,edge,0)>=0&&normal(lo.x,0,F)>=0&&normal(hi.x,edge,F)<=cap;
    };
  }
  case "angular-momentum":{
    const [energy,F,length]=({
      .5:[[28,74,1],[15,58,2.25],[6,40,5]],
      .75:[[17,51,.5],[8,22,2.5],[4,14,5.25]],
      1:[[8,13,1.25],[6,7,2.75],[4,6,5]]
    })[lo.x][r];
    return ([i,j])=>{
      const end=lo.x,hand=end*(22+i)/20,work=16.2*(hand**(-2)-hi.x**(-2));
      const tension=.1*end*lo.ys[0]**2;
      return work<=energy&&tension<=F*(j+1)&&(hand-end)*(j+1)<=length+1e-9;
    };
  }
  case "cavendish-balance":{
    const amplitude=[22,37,52][r],M=lo.x===0?10:20,d=M===10?.2:.3;
    const reading=(m,R)=>.8*m/R**2;
    return ([i,j])=>[1,-1].every(sign=>{
      const move=sign*i/500;
      const delta=reading(M,d-move)-reading(4*M,2*d-move);
      return near(delta-j,sign*amplitude,2.4);
    });
  }
  case "conical-pendulum":{
    const [x,y]=[[.32,.18],[-.41,.26],[.18,-.55]][r],w=hi.x;
    const R=sqrt(.8**2-(9.8/w**2)**2);
    return ([i,j])=>{
      const angle=rad(i*9),length=w*R*sqrt(2*(.2+j*.05)/9.8);
      return hypot(x*cos(angle)+y*sin(angle)-R,y*cos(angle)-x*sin(angle)-length)<=.03;
    };
  }
  }
  throw Error(id);
}
const textOK=text=>typeof text==="string"&&text&&!/undefined|null|Infinity|NaN|@\d/.test(text);
let count=0,groups=0,plans=0,wins=0;
const seen=new Set(),registered=new Set();
for(const pair of pairs()){
  const {id}=pair;
  registered.add(id);
  groups++;
  const history=new Set();
  for(let round=0;round<3;round++){
    const key=[id,pair.rows.map(a=>a.k).join("-"),round].join("/");
    const c={...pair,round},p=jobs.get(id)(c),jp=ja?.get(id)(c);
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
      // Check the control, not just the translation dictionary. A shifted
      // switch label leaves all of the indices and grades unchanged.
      if(id==="table-hanger"){
        assert.match(jp.axes[0].name,/磁気レール.*長/);
        for(const [i,F] of [3,6,12].entries()){
          const a=jp.axes[i+1];
          assert(a.name.includes(F+" N")&&a.name.includes("電磁石"));
          assert.match(a.label(0),/オフ/);assert.match(a.label(1),/オン/);
        }
      }
    }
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
    const signature=id+"/"+accepted.join("|");
    assert(!seen.has(signature),key+" insensitive to evidence");
    seen.add(signature);wins+=accepted.length;plans++;
  }
}
assert.deepEqual([...registered].sort(),[...ids].sort());
assert.equal(groups,34);assert.equal(plans,102);
console.log("Mechanics pairs •",ids.length,"instruments •",groups,"pairs •",plans,"scenarios •",
  count,"configurations •",wins,"physical solutions",ja?"• Japanese matches":"");
