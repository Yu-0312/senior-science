/* node tools/tests/wave-measure-test.js
   Independent physical reconstructions, all instrument stops, private
   samples and replay. A single lazy bundle may also be checked by number. */
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const {PI:pi,sin,cos,sqrt,hypot,abs}=Math,tau=2*pi,rad=pi/180;
function near(x,y,tol=1e-7){assert(Number.isFinite(x)&&Number.isFinite(y)&&abs(x-y)<tol,x+" != "+y);}
let settings=0,frames=0,axes=0,checks=0,machines=0;
function enumerate(group){
  const c=vm.createContext({window:{}});
  for(const file of ["engine","wave","spatial","measure-wave-kit","measure-wave-"+group]){
    vm.runInContext(fs.readFileSync("js/missions/"+file+".js","utf8"),c,{filename:file});
  }
  const K=c.window.ProbeLab,B=K.spatial;
  const ids=[...K.cases.keys()].slice((group-1)*28,group*28);
  assert.equal(ids.length,group===3?27:28);
  assert.deepEqual([...B.models.keys()],ids.map(id=>"measure-"+id));
  const controls=new Map(["x","z","xz"].map(key=>[key,{kind:"drag"}]));
  for(const id of ids){
    const m=K.cases.get(id),dual=K.two(m);
    const xs=m.xs.map(a=>a.n),zs=dual?m.zs.map(a=>a.n):[];
    const rec=(v,key)=>{
      const {i,j,x,z,ys}=K.read(m,v,key);
      return {i,j:dual?j:0,x,z:dual?z:null,ys};
    };
    function render(v,key,show,t,ref=null){
      const q={...rec(v,key),xs,zs,t,show,reference:ref==null?null:rec(v,ref)};
      if(!show)q.ys=null;
      const digest=JSON.stringify(q);
      const {parts,forms,camera}=B.build("measure-"+id,{state:{base:q,prior:[]},controls});
      assert.equal(JSON.stringify(q),digest,"model mutated its snapshot");
      assert(forms.length>=8&&forms.length<350,id+" part budget "+forms.length);
      assert(parts.length>=2&&parts.length<=6);
      const byKey=Object.fromEntries(parts.map(a=>[a.key,a]));
      assert.equal(Object.keys(byKey).length,parts.length);
      assert(byKey.read&&!byKey.read.kind);
      function finite(x){
        if(x&&typeof x==="object")for(const v of Object.values(x))finite(v);
        else if(typeof x==="number")assert(Number.isFinite(x),id+" geometry");
      }
      finite({parts,forms,camera});
      const az=camera.az*rad,el=camera.el*rad;
      const project=([X,Y,Z])=>[(X*cos(az)-Z*sin(az))/500,(Y*cos(el)+(X*sin(az)+Z*cos(az))*sin(el))/320,0,1];
      for(const p of parts){
        assert(p.label&&p.at.length===3&&p.at.every(Number.isFinite)&&p.key);
        if(!p.kind)continue;
        const guide=B.guide(p,project,308,199);
        assert(guide,id+" "+p.key+" projected travel");
        const offset=p.key==="z"?q.j:q.i;
        if(p.kind==="slide"){
          const axis=p.key==="z"?zs:xs;
          assert.equal(axis.length,p.points.length);
          assert.deepEqual(p.points[offset].slice(0,3),p.at);
          for(const [index,a] of p.points.entries()){
            assert.equal(a.length,5);
            assert.equal(a[3],index);
            const u=guide.track[index];
            const r=guide.read(u[0]-guide.start.x,u[1]-guide.start.y);
            assert.equal(r.value[0],a[3],id+" stop "+index);
          }
        }else{
          assert.equal(p.kind,"pad");assert.equal(p.key,"xz");assert.equal(p.points.length,4);
          for(const [index,a] of p.points.entries()){
            const u=guide.track[index],v=guide.read(u[0]-guide.start.x,u[1]-guide.start.y).value;
            assert.equal(v[0],a[3]);assert.equal(v[1],a[4]);
          }
        }
        axes++;
      }
      for(const [name,data] of [["x",xs],["z",zs]])if(data.length){
        if(!byKey.xz&&!byKey[name])data.forEach((_,i)=>assert(byKey[name+i],id+" "+name+i));
      }
      frames++;
      return {q,forms,byKey,parts};
    }
    let previous;
    const hidden=new Map();
    for(let k=0;k<K.count(m);k++){
      const ref=(k+1)%K.count(m),variants=m.kind==="B"?K.variants(m):1;
      for(let v=0;v<variants;v++){
        const pre=render(v,k,false,0);
        const mask=JSON.stringify([pre.forms,pre.parts]);
        if(v)assert.equal(mask,hidden.get(k),id+" hidden sample");
        else{
          hidden.set(k,mask);
          if(k)assert(previous!==mask,id+" next setting indistinguishable");
          previous=mask;
        }
        const unmeasured=render(v,k,false,0,ref);
        assert(JSON.stringify([unmeasured.forms,unmeasured.parts])!==mask,id+" hidden reference");
        const start=render(v,k,true,0),mid=render(v,k,true,.5),end=render(v,k,true,1);
        const pinned=render(v,k,true,1,ref);
        assert(JSON.stringify(end.forms)!==JSON.stringify(pre.forms),id+" result not visible");
        assert(JSON.stringify(end.forms)!==JSON.stringify(pinned.forms),id+" comparison");
        assert(JSON.stringify(start.forms)!==JSON.stringify(mid.forms)||JSON.stringify(mid.forms)!==JSON.stringify(end.forms),id+" static replay");
        settings++;
        verify(id,end,mid,m.kind==="B"?m.zs[v].n:null);
      }
    }
    if(id==="air-column-resonance"){
      const old=m.archive;
      assert(old,"the 425 Hz legacy record must remain available");
      for(let k=0;k<old.xs.length;k++){
        const row=K.read(old,0,k),q={i:k,j:0,x:row.x,z:null,xs:old.xs.map(a=>a.n),zs:[],ys:row.ys,show:true,t:1,reference:null};
        const rig=B.build("measure-"+id,{state:{base:q,prior:[]},controls});
        const curve=rig.forms.find(f=>f.kind==="path"&&f.mat==="glow");
        near(curve.points[0][0]-225,33*sin(tau*row.x/80));
        near(abs((curve.points[0][0]-225)/33),row.ys[0]);
      }
    }
    machines++;
  }
}
function verify(id,end,mid,sample){
  const {forms,q,byKey:p}=end,{x,z,i,ys:[y,w]}=q;
  const all=(kind,mat)=>forms.filter(f=>f.kind===kind&&f.mat===mat);
  const one=(kind,mat,take=()=>true)=>{const f=all(kind,mat).find(take);assert(f,id+" "+kind+" "+mat);return f;};
  const box=(mat,test)=>one("box",mat,test),rod=(mat,test)=>one("rod",mat,test);
  function dial(cx,cy,frac){
    const a=pi*(.75+frac*1.5);
    const tip=rod("sun",s=>s.end===0&&hypot(s.b[0]-cx,s.b[1]-cy)<70).b;
    const d=hypot(tip[0]-cx,tip[1]-cy);
    near((tip[0]-cx)/d,cos(a));near((tip[1]-cy)/d,sin(a));
  }
  switch(id){
    case "spring":{
      const T=tau*sqrt((x+sample)/20);
      near(y,T);
      near(box("blue").at[0],248+59*cos(tau*3.25/T));
      near(all("hoop","copper").length,x*2);
      break;
    }
    case "pendulum":{
      near(hypot(p.x.at[0]-111,p.x.at[1]-26),x*1.58);
      near(p.x.at[0],111+x*1.58*sin(.22*cos(3*sqrt(980/x))));
      break;
    }
    case "shm-energy":{
      near(p.x.at[0]-225,18*x);near(p.z.at[0]-225,.18*x*z);
      const V=1000*200/2*(x*z/1e4)**2;
      near((all("box","sun").find(f=>f.h===14)?.w??0)*2,10*x*x-V);
      near(box("violet").w*2,y+V);
      break;
    }
    case "damped-oscillation":{
      const marks=all("box","glow");
      near(marks[1].at[0]-marks[0].at[0],15.2*8*.72**x);
      near(one("ball","sun").at[0],140+7.6*y*cos(tau*.6*x));break;
    }
    case "resonance":{
      const v=1/hypot(1-(x/100)**2,.004*x);
      near(box("sun",f=>f.at[0]===367).at[1],169-42*v);
      if(v>=2.3)near(box("sun",f=>f.at[0]===417).at[1],169-126*(v-2.3)/.26);
      break;
    }
    case "coupled-oscillators":{
      const omega=sqrt(40/z);
      near((tau*w-omega)*y,pi);near(one("coil","brass").n*x,96);
      near(box("mint").at[0],132);
      near(box("blue").at[0],344+30*cos(omega*y));break;
    }
    case "physical-pendulum":{
      const b=all("ball","brass");
      for(const s of b)near(hypot(s.at[0]-p.x.at[0],s.at[1]-p.x.at[1])/141,hypot(.4,x));
      near(box("sun").at[0],258+158*(tau*sqrt((x+.16/x)/9.8)-1.75)/.95);break;
    }
    case "torsion-pendulum":{
      const r=[15,8,25,10][i],m=[.2,.5,.1,.4][i];
      const b=one("ball","brass",f=>f.at[1]===114);
      near(hypot(b.at[0]-174,b.at[2]+29),3.6*r);
      near(b.at[0],174-3.6*r*cos(.82*cos(2*sqrt(.2/(m*(r/100)**2)))));break;
    }
    case "resonance-phase-lag":{
      const a=Math.atan2(.35*x,2.15**2-x*x),b=one("ball","glow");
      near(b.at[0]-343,62*cos(a));near(b.at[1]-107,62*sin(a));break;
    }
    case "pendulum-measure-g":{
      near(all("box","glow").length,x);
      const d=tau*(x*tau/sqrt(sample)+.2)/60,tip=rod("sun",f=>f.end===0).b;
      near(tip[0],322+61*sin(d));near(tip[1],95-61*cos(d));break;
    }
    case "spring-measure-k":{
      near(rod("sun",f=>f.end===0).b[1],45+11*(1.3+100*.001*x*9.8/24.5));break;
    }
    case "buoyancy":{
      near(all("box","brass").length,z+2);
      near(all("box","blue").length,x+1);
      near(box("slate",f=>f.w===270).at[1]+4,119+(8+x*5+z*2)/2.5*4.2);break;
    }
    case "spring-scale-buoyancy":{
      near(rod("brass",f=>f.r===24).b[1]-134,.24*x);dial(362,79,1-sample*x/600);break;
    }
    case "bernoulli":{
      const profile=one("lathe","glass").profile;
      near((profile[0][0]/profile[2][0])**2,3);dial(310,63,1-.04*x*x);break;
    }
    case "gas":{
      near(all("ball","ray").length+all("ball","sun").length,66);
      dial(391,90,[15,14,12,20][i]*8.314/200);break;
    }
    case "gas-laws":{
      near(p.x.at[0]-50,23*x);near(p.z.at[1],181-.49*(z-240));
      dial(348,65,z/x/150);break;
    }
    case "heat":{
      const sensor=rod("sun",f=>f.r===3.6);
      near((sensor.a[1]-sensor.b[1])/107,4.2*x/(sample+4.2*x));
      near(rod("water").a[1]-rod("water").b[1],.6*x);break;
    }
    case "thermo1":{
      const E=[60,-40,-60,-30,50][i];
      near(box("glow").at[1],95-1.1*E);break;
    }
    case "hydrostatic-pressure":{
      near(p.x.at[1],53+13.6*x);near(box("mint").h,4.6+9.8*sample*x/1e3);break;
    }
    case "phase-change":{
      const V=96*96*79;
      const cube=all("box","haze").find(s=>s.h===s.w);
      near((cube?.w??0)**3*.917/V,Math.max(0,1-x*z/33400));
      near(box("sun").w,2.75*x*z/1000);break;
    }
    case "heat-transfer":{
      near(box("wood").w,64*x);near(box("ceramic").w,64*z);
      near(one("ball","sun").at[1],104+90*x/(x+z));
      near(box("sun").w,1.1*240/(x+z));break;
    }
    case "thermal-expansion":{
      const allowance=9-2*10*1000*12e-6*x;
      near(box("sun").at[0],194+17*allowance);
      const beams=all("box","steel").filter(f=>f.h===7);
      near(396-2*beams[0].w,8*Math.max(0,allowance));break;
    }
    case "viscosity-reynolds":{
      near(rod("water",f=>f.r===33.5).b[1],216-44*pi*x/4);
      near(box("mint",f=>f.h===7).w,.036*1000*x/z);break;
    }
    case "continuity-hydraulic":{
      const [a,b]=all("rod","water");
      near((b.r/a.r)**2,x);near(a.b[1]-85,96);near(126-b.b[1],96/x);
      near(rod("sun",f=>f.end===0).b[1],104-.048*x*z);break;
    }
    case "heat-engine-principle":{
      const A=[4,2,6,5][i],F=[8,7,9,12][i];
      near((all("rod","brass")[i].r/13.2)**2,A);dial(405,93,F/A/5);break;
    }
    case "density-lab":{
      const rock=one("lathe","slate").profile;
      let V=0;for(let n=1;n<rock.length;n++){
        const [a,s]=rock[n-1],[b,t]=rock[n];
        V+=(t-s)*(a*a+a*b+b*b)/3;
      }
      near(V/(1.9*41.5**2),[54,92,72,40][i]/y);
      near(rod("water").b[1],216-1.9*[60,75,54,72][i]);break;
    }
    case "atmospheric-pressure":{
      near((one("lathe","brass").profile[0][0]/14)**2,x);
      near(box("sun").at[0],115+(100-sample)*x/10);break;
    }
    case "surface-tension":{
      const column=rod("water");
      near((164-column.b[1])*x/1.79,.144*100/9.8*10);near(column.r,26*x);break;
    }
    case "calorimetry-mixing":{
      near((p.x.at[0]-66)/.49,x);
      const f=rod("sun",r=>r.r===3.6);
      const T=20+(f.a[1]-f.b[1])/126*60;
      near((z-T)*x,(T-20)*(500-x));
      near(box("water").h,56);break;
    }
    case "u-tube-manometer":{
      const rings=all("hoop","ray").sort((a,b)=>a.at[0]-b.at[0]);
      const rise=(105-rings[1].at[1])/1.85,fall=(rings[0].at[1]-105)/1.85;
      near(9.8*(rise+fall),x);near(rise,Math.min(35,x/19.6));
      near(box("sun",f=>f.at[0]===321).at[1],105-1.85*x/19.6);break;
    }
    case "metal-specific-heat":{
      const f=rod("laser",r=>r.r===3.6);
      const T=20+(f.a[1]-f.b[1])/6;
      near(100*sample*(90-T),x*4.2*(T-20));
      near(clipLevel(box("haze")),217-.43*x-16*99*67/(165*96));
      function clipLevel(f){return f.at[1]-f.h/2;}
      break;
    }
    case "heat-conduction":{
      const link=one("path","glow").points;
      const gradient=(a,b)=>(b[1]-a[1])/(b[0]-a[0]);
      near(4*gradient(link[0],link[1]),gradient(link[1],link[2]));
      near(link[2][0]-link[0][0],5.4*(x+z));
      near(box("sun").w/26,80/(x/4+z));break;
    }
    case "newton-cooling":{
      const f=rod("laser",r=>r.r===3.6);
      near((f.a[1]-f.b[1])/124,.7**(x/5));
      assert.equal(box(y<=45?"mint":"hot").at[1],67);break;
    }
    case "four-stroke-engine":{
      const link=one("beam","steel");
      near(hypot(link.b[0]-link.a[0],link.b[1]-link.a[1]),80);
      near(box("glow").h/22,w*z/1000);
      near(120*w,x);
      const pulses=one("path","glow").points;
      near(pulses[0][1],53+23*(.72-1.62*z/180));
      break;
    }
    case "brownian-diffusion":{
      const dots=all("ball","glow");
      near(dots.length,28);near(dots.reduce((sum,f)=>sum+f.at[0]-317,0),0);
      const moment=dots.reduce((sum,f)=>sum+((f.at[0]-317)/18)**2,0)/dots.length;
      near(moment,.44*[12,8,5,16][i]);near(moment,y*y);
      break;
    }
    case "wave-types":{
      near(p.x.at[0],60+90*x);near(p.x.at[1],120-18*y);
      near(mid.byKey.x.at[0],p.x.at[0]);near(240-p.x.at[1],mid.byKey.x.at[1]);break;
    }
    case "superposition":{
      const tip=one("ball","glow").at;
      near(tip[0],337+6*(5+x*cos(z*rad)));
      near(tip[1],112-6*x*sin(z*rad));
      near(hypot(tip[0]-337,tip[1]-112),6*y);
      if(y===0)assert.equal(all("hoop","mint").length,0);
      break;
    }
    case "standing-wave":{
      const line=one("path","mint").points,L=(line.at(-1)[0]-line[0][0])/235;
      const count=1+all("ball","brass").length;
      near(2*L*y,count*120);near(box("sun").w,1.16*y);break;
    }
    case "doppler":{
      near(box("blue").at[0],124+280*sample/340);
      const rings=all("path","ray");assert(rings.length>=2);
      const first=rings[0].points[6][0],next=rings[1].points[6][0];
      near((next-first)*x,(340-sample)*47);near((next-first)*y,340*47);
      break;
    }
    case "beats":{
      near(all("box","sun").length,abs(x-438));
      const curve=one("path","glow").points;
      near(curve[0][1],44.5);near(curve.at(-1)[1],44.5);break;
    }
    case "resonance-tube":{
      const tube=one("lathe","glass"),L=tube.profile[1][1]/420;
      near(y*L*(i<3?2:4),340);
      near(one("ball","sun").at[0],i<3?72+210*L:72);break;
    }
    case "reflection-boundary":{
      const h=[3,5,2,6,4][i],clamps=all("box","brass").filter(f=>f.h===21);
      near(y,h*(-1)**clamps.length);
      near(one("ball","sun").at[1],94-8*y);break;
    }
    case "sound-intensity":{
      near(p.z.at[0]-99,20*z);near(all("box","blue").length,x);
      const L=box("sun").w/7+55;
      near(10**((L-80)/10)*z*z,w);break;
    }
    case "air-column-resonance":{
      const curve=one("path","glow").points;
      near(curve[0][0]-225,33*sin(tau*x/100));
      near(curve.at(-1)[0],225);near(p.x.at[1],46+2.02*x);
      near(rod("sun").b[1],173-120*y);break;
    }
    case "string-wave-speed":{
      near(all("rod","copper").length+all("rod","brass").filter(f=>f.r===19).length,z/5);
      const dx=box("sun").at[0]-65;
      near((dx/(.003*323))**2*x/1000,z);
      near(one("path","mint").r,.9+sqrt(x));break;
    }
    case "sound-properties":{
      const expected= x===1?1:sample===1||sample===2&&x%2?1/x:0;
      near(box("sun").at[1],174-129*expected);
      assert.equal(all("box","mint").length,expected?1:0);break;
    }
    case "echo-ultrasound":{
      near((p.x.at[0]-74)/7.67*2,34*y);
      const marker=box(x>=34?"glow":"laser");
      near(marker.at[0],107+107*x/17);break;
    }
    case "seismic-waves":{
      const lag=Math.atan2(.15*x,1-(x/2)**2)-Math.atan(.15*x);
      const roof=box("brass",f=>f.w===86);
      near(roof.at[0],206-12*y*sin(lag));
      const brackets=all("box","sun").filter(f=>f.at[1]===30);
      near(brackets[1].at[0]-brackets[0].at[0],24*y);
      near(one("hoop","brass").r,7.25*x);break;
    }
    case "seismic-triangulation":{
      near(p.xz.at[0],78+x*23);near(p.xz.at[1],210-23*z);
      const P=all("path","ray"),S=all("path","sun");
      const gaps=P.map((f,i)=>(S[i].points[0][0]-f.points[0][0])/48);
      near(gaps[0]-gaps[1],y);near(gaps[2],w);break;
    }
    case "string-harmonic-spectrum":{
      near(all("ball","ceramic").length,x/100-1);
      const gate=all("box","sun").filter(f=>f.at[0]===150);
      near(gate[1].at[1]-gate[0].at[1],90*y);break;
    }
    case "noise-barrier":{
      near((p.x.at[0]-67)/8.64,x);
      near(box("glow").at[0],199+7*(80-20*Math.log10(x/10)-z-45));
      near((all("box","blue").find(f=>f.h===10)?.w??0)+box("hot").w,2.72*w);break;
    }
    case "resonance-tube-sound-speed":{
      const cm=(box("sun").at[1]-51)/4.5;
      near((cm+1.2)*4*x/100,sample);
      near((186-p.x.at[1])**2*x,82**2*250);break;
    }
    case "ripple-tank":{
      const front=all("rod",y>1?"hot":"mint").find(f=>f.end===0);
      const dx=(front.b[0]-240)/117,dz=front.b[2]/117;
      near(dx,y>1?sin(x*rad):20*sin(x*rad)/12);near(dx*dx+dz*dz,1);
      assert.equal(Math.sign(dz),y>1?-1:1);break;
    }
    case "sound-interference":{
      const paths=all("path","glass");
      const len=f=>f.points.slice(1).reduce((sum,a,j)=>sum+hypot(a[0]-f.points[j][0],a[1]-f.points[j][1]),0);
      near(len(paths[1])-len(paths[0]),1.45*x);
      dial(390,88,(1+cos(tau*x/100))/2);break;
    }
    case "sound-vacuum":{
      const n=[20,5,0,12][i],throughBase=[2,12,9,3][i];
      near(all("ball","ray").length,n);near(box("glow").at[0],302+5*(n+throughBase));
      assert.equal(all("path","ray").length,n?1:0);
      for(const [x,_,z] of one("path","sun").points)assert(hypot(x-161,z+18)>98);
      break;
    }
    case "snell":{
      const u=one("ball","glow").at,v=p.x.at;
      near((v[0]-229)/102*(i<3?1:1.5),-(u[0]-229)/98*(i<3?1.5:1));
      assert((v[1]-114)*(u[1]-114)<0);near((u[0]-229)/98,(i<3?1:-1)*sin(y*rad));break;
    }
    case "mirror":{
      const v=x*y;
      near(1/x-1/v,1/15);
      near(rod("sun",s=>s.end===0&&s.b[0]===374).b[1],174-8*y);
      const [object,pole,last]=one("path","ray").points;
      near((pole[1]-object[1])/(pole[0]-object[0]),(last[1]-pole[1])/(pole[0]-last[0]));
      near(p.x.at[0],240-12*x);break;
    }
    case "lens":{
      const [object,glass,image]=one("path","sun").points;
      const p=(glass[0]-object[0])*w/372,d=(image[0]-glass[0])*w/372;
      near(p,z);near(1/p+1/d,1/x);
      near((image[1]-176)/(176-object[1]),d/p);
      near(box("sun").at[0],55+375*w/450);break;
    }
    case "lens-displacement":{
      const X=p.x.at[0],result=one("ball","glow").at;
      near((X-55)/3.8,x);near((result[0]-55)/3.8,64+y);
      near(1/x+3.8/(result[0]-X),1/12);
      assert.equal(abs(y)<1e-10,x===16||x===48);
      near((result[1]-102)/13,(result[0]-X)/(X-55));break;
    }
    case "double-slit":{
      const [a,b]=all("path","sun").map(f=>f.points[1]);
      near((b[1]-a[1])/146,x);near((p.z.at[0]-a[0])/89,z);
      near(y*x/z,600/1000);
      const s=one("lightStrip","#ffffff");
      near(s.w,s.pixels.length);assert.equal(s.pixels[175]>>16,255);
      const first=Math.round(175+12.5*y);
      assert(s.pixels[first]>>16>=253);break;
    }
    case "diffraction":{
      const plate=box("mint",a=>a.d===66),flux=box("sun"),scan=one("lightStrip","#ffffff");
      near(plate.h,2.3*y);
      near((415-p.z.at[0])/111,z);near(flux.w/1.88,w);
      near(x*y/(2*z),500);near(w,x);
      const first=Math.round(174+2*y);
      assert(((scan.pixels[first]>>8)&255)<14);break;
    }
    case "polarization":{
      const theta=Math.atan2(94-p.x.at[1],p.x.at[2]);
      near(theta,x*rad);near((box("sun").at[0]-79)/12.6,100*(cos(theta)*sin(theta))**2);
      assert.equal(all("path","ray").length,y>0?1:0);break;
    }
    case "dispersion":{
      const [a,b,c]=forms.find(f=>f.kind==="path"&&f.points.length===3).points;
      const n=1.48+[.004,.008,.008,.004][i]/[.45,.65,.55,.60][i]**2;
      near((b[0]-a[0])/hypot(b[0]-a[0],b[1]-a[1]),n*(c[0]-b[0])/81);
      near(147-300*(y-27.95),forms.find(s=>s.kind==="rod"&&s.end===0).b[1]);break;
    }
    case "grating":{
      const rays=all("path",i<3?"ray":i===3?"glow":"laser");
      const theta=(rays[1].points[2][1]-116)/137;
      near(theta*2000,[450,450,450,550,675,675][i]*[1,2,3,2,1,2][i]);
      near(rays[0].points[2][1]+rays[1].points[2][1],232);break;
    }
    case "critical-angle":{
      const reflected=y<60;
      const [source,O,target]=one("path",reflected?"sun":"glow").points;
      near(sin(y*rad)*1.52,x);
      near((O[0]-source[0])/122,sqrt(3)/2);
      near((target[0]-O[0])/(reflected?122:137),sqrt(3)/2*(reflected?1:1.52/x));
      assert.equal(target[1]<O[1],reflected);break;
    }
    case "refraction-slab":{
      const [a,b,c,d]=one("path","laser").points;
      near((c[1]-b[1])/5,x);
      near(sample*(c[0]-b[0])/hypot(c[0]-b[0],c[1]-b[1]),Math.SQRT1_2);
      near(d[0]-c[0],d[1]-c[1]);
      near(((d[1]-a[1])-(d[0]-a[0]))*Math.SQRT1_2/5,y);break;
    }
    case "optical-instruments":{
      const [a,b,c,d]=one("path","glow").points;
      const slope=(u,v)=>(u[1]-v[1])/(u[0]-v[0]);
      near(slope(c,d)/slope(a,b),-x/z);
      near((c[0]-b[0])/.59,w);near(y*z,x);
      const ray=one("path","sun").points;
      near((ray[2][0]-b[0])/.59,x);near(ray[3][1],ray[4][1]);break;
    }
    case "malus-law":{
      const angle=Math.atan2(114-p.x.at[1],p.x.at[0]-194)/rad;
      const power=100*(1+cos(2*rad*(angle-sample)))/2;
      near(angle,x);near((182-box("glow").at[1])/1.4,power);
      assert.equal(all("path","sun").length,abs(x-sample)===90?0:1);break;
    }
    case "thin-film":{
      const depth=box("haze").h/.456;
      const amplitude=one("ball","glow").at;
      near(depth,x);
      near(100*(hypot(amplitude[0]-354,amplitude[1]-100)/58)**2,y);
      near(y,50*(1-cos(tau*2*1.35*x/540)));break;
    }
    case "fizeau-light-speed":{
      const tick=box("glow").at[0];
      const advance=(tick-316)/74+.5;
      near(advance/x/720,2*8633/3e8);
      near(mid.forms.find(s=>s.mat==="glow"&&s.kind==="box").at[0],316+74*(advance/2-.5));
      const blocked=all("box","brass").some(s=>abs(s.at[0]-316)<=s.w/2);
      assert.equal(blocked,advance>=.25&&advance<=.75);
      near(one("ball",blocked?"laser":"sun").at[1],blocked?65:151);break;
    }
    case "shadow-pinhole":{
      const [a,b,c]=one("path","sun").points;
      near((c[1]-b[1])/(b[1]-a[1]),(c[0]-b[0])/(b[0]-a[0]));
      near((b[0]-a[0])/4.31,x);near((c[0]-b[0])/4.31,z);
      near((c[1]-b[1])/4.31,y);break;
    }
    case "rgb-color-mixing":{
      const g=box("glow").w/7.68;
      const [r,v,b]=["additiveR","additiveG","additiveB"].map(m=>(all("box",m)[0]?.w??0)/.96);
      near(g,.2126*r+.7152*v+.0722*b);
      const result=forms.find(s=>s.kind==="box"&&s.at[2]===13&&s.at[0]===366);
      const byte=Math.round(255*(1.055*(g/100)**(1/2.4)-.055));
      near(parseInt(result.mat.slice(1),16),byte*65793);break;
    }
    case "fiber-optics":{
      const length=(p.x.at[0]-165)/8;
      const percent=(box("glow").at[0]-196)/2.18;
      near(length,x);near((-10*Math.log10(percent/100)-.2*length)/1.5,sample);break;
    }
    case "human-eye":{
      const focus=one("ball","glow").at;
      const image=(focus[0]-134)/9.6;
      near(1/480+1/image,1/x);near(abs(20-image),y);
      near((106-rod("glow").b[1])/38,image-20);
      if(x===19.2)assert.equal(focus[0],326);break;
    }
    case "camera-exposure":{
      const aperture=one("hoop","brass").r;
      const trail=forms.find(f=>f.kind==="rod"&&f.r===6.3);
      const ms=(trail.b[1]-trail.a[1])/8;
      near(96/aperture,[2,4,8,2,4,8][i]);near(ms,[2,8,16,4,4,8][i]);
      near((aperture/24)**2*ms/8,(177-box("glow").at[1])/64);break;
    }
    case "lens-combination":{
      const [a,b,c]=one("path","sun").points;
      const slope=(c[1]-b[1])/(c[0]-b[0]);
      near(-slope*700/(a[1]-76),100/x+100/z);
      near((box("glow").at[0]-233)/16,y);
      if(x===-z)assert.equal(c[1],b[1]);break;
    }
    case "photometry-inverse-square":{
      const [a,b]=one("path","sun").points;
      const distance=hypot(b[0]-a[0],b[1]-a[1])/44;
      near((b[1]-a[1])/44,x);
      near(Math.atan2(b[1]-a[1],b[0]-a[0])/rad,w);
      near((180-rod("glow").b[1])/.36,z*cos(w*rad)/distance**2);break;
    }
    case "prism-spectrometer":{
      const [a,b,c,d]=one("path","sun").points;
      const left=Math.atan2(a[1]-b[1],b[0]-a[0]),right=Math.atan2(d[1]-c[1],d[0]-c[0]);
      near(b[1],c[1]);near(left,right);
      near((left+right)/rad,y);
      near(sin(left+x*rad/2)/sin(x*rad/2),sample);break;
    }
    case "fresnel-diffraction":{
      const length=(p.x.at[0]-127)/34;
      const number=(.5e-3)**2/(500e-9*length);
      near(length,x);near((box("glow").at[0]-196)/214,number);
      const pointer=rod("glow",s=>s.end===0&&s.b[1]>148);
      near((111-pointer.b[0])/50,cos(pi*number));break;
    }
    case "lens-focal-measurement":{
      const [a,b,c]=one("path","sun").points,F=one("ball","ray").at;
      const p=(b[0]-a[0])/5,d=(c[0]-b[0])/5;
      near((c[1]-85)/(85-a[1]),d/p);
      near((F[0]-b[0])/5,p*d/(p+d));
      near((F[1]-b[1])*(c[0]-b[0]),(F[0]-b[0])*(c[1]-b[1]));break;
    }
    case "apparent-depth":{
      const [a,b,c]=one("path","sun").points,V=one("hoop","glow").at;
      near((a[1]-b[1])/7,x);
      near((a[1]-b[1])/(V[1]-b[1]),sample);
      near((b[1]-V[1])*(c[0]-b[0]),(b[0]-V[0])*(c[1]-b[1]));
      near((rod("glow",s=>s.end===0).b[1]-48)/9.5,y);break;
    }
    case "plane-mirror":{
      const plate=box("glass"),bottom=216-plate.at[1]-plate.h/2;
      near(bottom,x);near(plate.h,z);
      for(const [i,colour] of ["glow","sun"].entries()){
        const h=i*180,hit=(168+h)/2,seen=hit>=bottom&&hit<=bottom+plate.h;
        assert.equal(all("path",colour).length,seen?1:0);
        if(seen){
          const [subject,point,eye]=one("path",colour).points;
          near(point[1],(eye[1]+subject[1])/2);
          near(point[0],233);
        }
      }
      near(y,84-bottom);near(w,bottom+plate.h-174);break;
    }
    case "brewster-angle":{
      const [a,b,c]=one("path","sun").points;
      const incident=Math.atan2(b[0]-a[0],b[1]-a[1]);
      const transmitted=Math.atan2(c[0]-b[0],c[1]-b[1]);
      near(incident/rad,x);near(sin(incident),4/3*sin(transmitted));
      const R=100*(Math.tan(incident-transmitted)/Math.tan(incident+transmitted))**2;
      near(10**(2-(box("glow").at[1]-39)/21),R);
      if(x===53)assert(R>0&&R<.00011);break;
    }
    default:throw Error(id+" missing physical audit");
  }
  checks++;
}
const groups=process.argv.length>2?process.argv.slice(2).map(Number):[1,2,3];
for(const group of groups)enumerate(group);
console.log("wave measurement OK",JSON.stringify({machines,settings,frames,axes,checks}));
