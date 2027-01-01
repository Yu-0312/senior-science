/* node tools/tests/consequence-projection-mech-test.js [--ja [translated-module.js]]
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
const ids=K.catalog.slice(0,72).map(([id])=>id).filter(id=>K.cases.get(id).kind==="S");
assert.equal(ids.length,9);
function registry(source){
  const labs=new Map();
  function add(id,title,make,brief){
    assert(brief?.endsWith("？"),id+" guiding question");
    assert(!labs.has(id)&&ids.includes(id)&&title&&typeof make==="function",id);
    labs.set(id,make);
  }
  load(source,{ProbeLab:{art:K.art,inquiry:B,consequence:{add}}});
  assert.deepEqual([...labs.keys()].sort(),ids.slice().sort());
  return labs;
}
const jobs=registry(file("projection-mech")),idx=process.argv.indexOf("--ja");
const ja=idx<0?null:registry(process.argv[idx+1]||path.join(root,"ja/js/missions/projection-mech.js"));

function* observations(){
  for(const id of ids){
    const m=K.cases.get(id);
    for(let i=0;i<K.count(m);i++)for(let j=0;j<i;j++){
      const keys=[i,j].sort((a,b)=>+K.read(m,0,a).values[0]-Number(K.read(m,0,b).values[0]));
      assert.equal(K.calibration(m,{...K.fresh(m,0),round:0,rows:keys,cursor:i}),"won");
      const c=B.context(m,0,keys);
      delete c.variant;
      yield {...c,anchor:null,sample:null};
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
  const {id,round:r,rows:[left,right]}=c;
  const lo=Number(left.values[0]),hi=Number(right.values[0]);
  assert(lo<hi,id+" must use the observed y bounds");
  switch(id){
    case "terminal-velocity":{
      const [a,b]=[[1.2,-.6],[-1.4,.6],[.5,1.6]][r];
      // Required absolute air speeds. Both outlets have a 1 m² cross section.
      return ([i,j])=>{
        const q=(16+i)/4,l=q*(15+2*j)/100;
        return near(l,lo+a,.25)&&near(q-l,hi+b,.25);
      };
    }
    case "newton3":{
      const force=q=>[60,80,40,75][q.x]*Number(q.values[0]);
      const [N,M]=[[27,0],[-38,18],[57,-14]][r];
      return ([i,j])=>{
        const up=force(right)*sin(rad(4*j-72));
        return near(up,N,5)&&near(force(left)*(140-7*i)/100+up,M,5);
      };
    }
    case "apparent-weight":{
      const travel=[13,19,25][r];
      return ([i,b,j])=>{
        const support=120+10*j,k=80*(1+b)/(3+i);
        // The target bands are strictly above the unloaded position.
        const fits=(F,x)=>near(F,support+x*k,1.2*k);
        return fits(lo,5)&&fits(hi,travel);
      };
    }
    case "pulley-system":{
      const [target,v]=[[177,.09],[194,.14],[212,.24]][r];
      const n=[2,6,3,1,4][r===2?right.x:left.x];
      return ([i,j,k])=>{
        const cm=168+i*10,drop=36+j*16;
        const a=Math.atan2(drop,cm),b=Math.atan2(drop,400-cm);
        const lineSpeed=(k+1)/10*sin(r===2?b:a);
        return near(lo*sin(a)+hi*sin(b),target,7)
          &&near(lo*cos(a),hi*cos(b),8)&&near(lineSpeed,n*v,n*.02);
      };
    }
    case "force-time-profile":{
      // Integrate the actual piecewise linear force records. The application
      // uses symmetry and the measured peak, not the integrals computed here.
      const trace=q=>{
        const T=[.4,.6,.8,1,.25][q.x],F=+q.values[0],ramp=[0,.5,.25,.5,0][q.x]*T;
        const vertices=[[0,0],[ramp,F],[T-ramp,F],[T,0]];
        let J=0,first=0;
        for(let i=1;i<4;i++){
          const [a,u]=vertices[i-1],[b,v]=vertices[i];
          J+=(b-a)*(u+v)/2;
          first+=(b-a)*(u*(2*a+b)+v*(a+2*b))/6;
        }
        assert(near(J,30,1e-10));return {T,J,first};
      };
      const L=trace(left),H=trace(right),duration=L.T+H.T;
      const [speed,theta]=[[0,120],[1.7,180],[-2,60]][r];
      return ([i,j])=>{
        const arm1=(1+i)/50,arm2=.5*cos(rad(90-3*(1+j)));
        const spin=arm1*L.J-arm2*H.J;
        const position=duration*spin-arm1*L.first+arm2*(L.T*H.J+H.first);
        return near(spin,1.5*speed,.75)&&near(position,1.5*rad(theta),1.5*rad(8));
      };
    }
    case "power-lab":{
      const [h,x]=[[2.5,2.2],[2,3],[1.2,4]][r];
      return ([i,j])=>{
        // The triangular tank has width and depth of water j cm and
        // a transverse span of 20 cm. One litre of water adds one kg.
        const mass=5+20*j*j/2/1000,t=(1+i)*.1,E=lo*t,U=hi*(4-t);
        return near(U,mass*9.8*h,.1*mass*9.8)
          &&near(2*sqrt(U*E),mass*9.8*x,.15*mass*9.8);
      };
    }
    case "wind-turbine":{
      const [power,percent]=[[60,20],[75,45],[60,75]][r];
      const density=q=>+q.values[0]/[8,16,12,10,6][q.x]**2;
      return ([i,j])=>{
        const radius=5+j,offset=110*sin(rad(3*i-45))/4.6;
        const z=Math.max(-1,Math.min(1,offset/radius));
        // Integral of the chord length from the left edge up to the boundary.
        const fraction=.5-(Math.asin(z)+z*sqrt(1-z*z))/PI;
        const u=fraction*density(left)*radius**2,v=(1-fraction)*density(right)*radius**2;
        return near(u+v,power,8)&&near(100*u/(u+v),percent,10);
      };
    }
    case "vertical-circle":{
      const [x,y]=[[0,3],[5,5],[-6,3]][r];
      const reaction=q=>{
        const R=[1,.5,1.5,.8,2][q.x],V=[8,6,9,8,10][q.x];
        assert(near(.2*(9.8+V*V/R),+q.values[0],1e-10));
        return Array.from({length:90},(_,i)=>{
          const a=rad(4*i),v2=V*V-19.6*R*(1-cos(a)),T=.2*(v2/R+9.8*cos(a));
          assert(T>0);return [T*sin(a),T*cos(a)];
        });
      };
      const u=reaction(left),v=reaction(right);
      return ([i,j])=>near(hypot(u[i][0]+v[j][0]-x,u[i][1]+v[j][1]-y),0,.8);
    }
    case "satellite-orbit":{
      const a=398600/(-2*lo),b=398600/(-2*hi),mid=(a+b)/2;
      const [p,t]=[[a,b],[a,mid],[mid,b]][r];
      return ([i,k,j])=>{
        const A=9000+500*j,e=1000*(1+i)/A;
        return e<1&&k===r&&A*(1-e)>6371&&near(A*(1-e),p,1000)&&near(A*(1+e),t,1000);
      };
    }
  }
  throw Error("unknown instrument "+id);
}
// Reconstruct the decision again using just the visible measurements.
// In particular, a pulley speed of 0.06999594 must not read as 0.07 m/s.
function visible(c,state,live){
  const [a,b,d,f]=(live.match(/-?\d+(?:\.\d+)?/g)||[]).map(Number),r=c.round;
  switch(c.id){
    case "terminal-velocity":return near(a,[1.2,-1.4,.5][r],.25)&&near(b,[-.6,.6,1.6][r],.25);
    case "newton3":return near(a,[.27,-.38,.57][r],.05)&&near(b,[0,18,-14][r],5);
    case "apparent-weight":return near(a,5,1.2)&&near(b,[13,19,25][r],1.2);
    case "pulley-system":return near(a,[177,194,212][r],7)&&near(b,0,8)&&near(d,[.09,.14,.24][r],.02);
    case "force-time-profile":return near(a,[120,180,60][r],8)&&near(b,[0,1.7,-2][r],.5);
    case "power-lab":return near(a,[2.5,2,1.2][r],.1)&&near(d,[2.2,3,4][r],.15);
    case "wind-turbine":return near(d,[60,75,60][r],8)&&near(f,[20,45,75][r],10);
    case "vertical-circle":return near(d,0,.8);
    case "satellite-orbit":{
      const [x,y]=c.rows.map(q=>-199300/Number(q.values[0])),mid=(x+y)/2;
      return state[1]===r&&near(a,[x,x,mid][r],1000)&&near(b,[y,mid,y][r],1000);
    }
  }
  throw Error(c.id);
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
      if(id==="apparent-weight"){
        assert.match(jp.axes[1].label(0),/1 本/);
        assert.match(jp.axes[1].label(1),/2 本/);
      }
      if(id==="satellite-orbit"){
        ["右","上","左"].forEach((s,i)=>assert(jp.axes[1].label(i).includes(s)));
      }
    }
    // An optional numerical exercise must have no influence on this instrument.
    for(let v=0;v<K.variants(K.cases.get(id));v++){
      const next=jobs.get(id)({...c,variant:v});
      assert.deepEqual(next.example,p.example,key+" optional exercise");
      assert.deepEqual(next.judge(initial),p.judge(initial),key+" unrelated exercise");
      assert.equal(next.ask,p.ask);assert.equal(next.hint,p.hint);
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
      const live=p.live(a);
      assert(textOK(result.note)&&textOK(live),key+" feedback "+a);
      assert.equal(visible(c,a,live),yes,key+" readout "+a);
      if(jp){
        const translated=jp.judge(a);
        assert.equal(translated.ok,yes,key+" Japanese physics "+a);
        const readout=jp.live(a);
        assert(textOK(translated.note)&&textOK(readout),key+" Japanese feedback "+a);
        assert.equal(visible(c,a,readout),yes,key+" Japanese readout "+a);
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
assert.equal(groups,82);assert.equal(plans,246);
console.log("Mechanics S •",ids.length,"instruments •",groups,"observed ranges •",plans,"scenarios •",
  count,"configurations •",wins,"physical solutions",ja?"• Japanese matches":"");
