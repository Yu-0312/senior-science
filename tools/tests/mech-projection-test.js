/* Standalone: node tools/tests/mech-projection-test.js */
"use strict";
const fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const assert=require("node:assert/strict");
const dir=path.resolve(__dirname,"../../js/missions"),ctx=vm.createContext({window:{}});
function load(name){
  vm.runInContext(fs.readFileSync(path.join(dir,name+".js"),"utf8"),ctx,{filename:name+".js"});
}
for(const name of ["engine","mech","scene"])load(name);
const PL=ctx.window.ProbeLab,art=PL.art,{mint,gold,blue,red,violet,ink,dim,steel,bg}=art.tools;
const keys=["A","L","P","C","R","S","W","wave"];
let frame;
for(const key of keys)art.tools[key]=(...v)=>frame[key].push(v);
load("mech-scene");
const {PI,sin,cos,tan,abs,min,max,sign,sqrt,hypot,atan2,acos,log,exp}=Math;
const rad=a=>a*PI/180,turn=2*PI;
const same=(a,b)=>abs(a-b)<1e-6;
function near(a,b){assert.ok(same(a,b),"expected "+b+", got "+a);}
function get(list,expected){
  const row=list.find(r=>expected.every((v,i)=>v==null||r[i]===v||typeof v==="number"&&same(r[i],v)));
  assert.ok(row,"missing "+JSON.stringify(expected));
  return row;
}
const clock=(L,x,h,r,t,d)=>get(L,[x,h,x-(r-6)*cos(PI*t/d),h-(r-6)*sin(PI*t/d),mint]);
// Independent composite Simpson integral. Derive elapsed time from the
// observed angle and the bottom speed, without reading the renderer clock.
function arcSeconds(r,v2,a){
  let sum=0;
  for(let i=0;i<=120;i++){
    const current=sqrt(v2-19.6*r*(1-cos(i*a/120)));
    sum+=(i===0||i===120?1:i%2?4:2)/current;
  }
  return sum*r*a/360;
}
const checks={
  "uniform-accel":({x,y,t},{L,A,R})=>{
    const p=76+12*(12*x*t-1.5*(x*t)**2);
    get(R,[p-20,71,40]);get(A,[p,21,p-45,21,gold]);get(L,[76+12*y,68,76+12*y,114]);
    if(x*t!==4)get(A,[p,53,p+5*(12-3*x*t),53,mint]);
  },
  "freefall":({x,y,t},{C,L})=>{
    const s=min(t*2.65,y);
    get(C,[161,135-26*x*(1-(s/y)**2),7,mint]);clock(L,348,97,71,s,2.5);
    if(t===1)near(s,y);
  },
  "projectile":({x,y,t},{P,C,A})=>{
    const a=rad(x),[path]=get(P,[null,mint]);
    near(path.at(-1)[0]-32,y*11.6);near(132-path[24][1],116*sin(a)**2);
    get(C,[32+11.6*y*t,132-464*sin(a)**2*t*(1-t),6,ink]);
    get(A,[314,114,314+91*cos(a),114-91*sin(a),gold]);
    assert.equal(C.some(c=>c[3]===violet),false,"unmeasured complementary path");
  },
  "relative-motion":({x,z,y,w,t},{A,P,C})=>{
    const a=rad(z),end=152+1.75*(3-x*sin(a))*y;
    get(C,[end,27,5,bg,mint]);
    const [p]=get(P,[null,ink,2,gold]);
    near(p[0][0],152+1.75*w*t-12*sin(a));near(p[0][1],132-105*t-12*cos(a));
    get(A,[401,114,401+12*(3-x*sin(a)),114-12*x*cos(a),mint]);
  },
  "ticker-tape":({x,z,y,t},{C,L,W})=>{
    const pins=C.filter(c=>c[1]===65);
    assert.equal(pins.length,Math.floor(5*t)+1);
    pins.forEach(([p],i)=>near(p,416-2.8*.0005*x*z*z*((5*t)**2-i*i)));
    const zoom=Number(W.find(a=>a[0]===386&&a[1]===111)[2].slice(1));
    const bar=get(L,[46,116,null,116,gold]);
    near((bar[2]-46)/2.8/zoom,y);
    if(t===1)near((pins[5][0]-pins[4][0])/2.8,y);
  },
  "measurement-error":({x,y,t},{C,L,R})=>{
    get(R,[42,50,3.73*x,20]);get(L,[42+3.73*y,11,42+3.73*y,49]);
    get(C,[113+113*(y-x),101,4.5]);
  },
  "terminal-velocity":({x,y,t},{A,R,W})=>{
    const m=[1.2,.1,1,.6][x],b=[.6,.02,1,.2][x];
    const zoom=m===.1?8:1;
    if(zoom>1)get(W,[220,78,"×8"]);
    get(A,[265,78,265,78-4.6*b*y*y*zoom,blue]);get(A,[265,78,265,78+4.6*m*9.8*zoom,gold]);
    get(R,[null,65+8*y*t,28*Math.cbrt(m)]);get(A,[404,29,404,29+11*y,mint]);
  },
  "motion-sensor":({x,y,t},{R,C,A})=>{
    const d=2+1.7*min(x,8-x),s=1-abs(2*t-1);
    get(R,[52+29*d,32,10,95]);get(C,[52+29*d*s,t<.5?59:96,5,ink]);
    near(2000*d/340,y);get(A,[52+29*d-4,96,56,96,blue]);
  },
  "reaction-time":({x,y,t},{R,L})=>{
    const s=(x/5+.8)*t,front=72+5.3*(x*s-2.5*max(0,s-.8)**2);
    get(R,[72,53,5.3*.8*x,12]);get(R,[72+5.3*.8*x,53,5.3*x*x/10,12]);
    get(L,[front,74,front,108,mint]);get(L,[72+42*5.3,33,null,123,ink]);
    if(t===1)near((front-72)/5.3,y);
  },
  "chase-and-meet":({x,y,t},{R,A,C})=>{
    get(R,[56+3.16*(16+(x*t)**2)-19,29,38]);
    get(R,[56+31.6*x*t-19,106,38]);near(y,16+x*x-10*x);
    if(y)get(A,[56+31.6*x,81,56+3.16*(16+x*x),81]);else get(C,[56+31.6*x,81,7]);
  },
  "vernier-micrometer":({x,z,y},{L})=>{
    get(L,[37+6.55*y,54,37+6.55*y,89,mint]);
    for(let i=0;i<=50;i++)get(L,[37+6.55*(y+.98*i),56]);
    get(L,[37+6.55*(x+z),33,37+6.55*(y+z*.98),82,gold]);
    const marks=L.filter(p=>p[1]===133);
    assert.equal(marks.length,z===0?2:3);
    for(let i=max(0,z-1);i<=z+1;i++){
      const point=214+54*(i-z),delta=(y+.98*i)-(x+i);
      get(L,[point,118,point,133]);get(L,[point+655*delta,133,point+655*delta,148]);
    }
  },
  "inertia":({x,y,t},{A,R,C})=>{
    const u=x*t,a=64+9.55*6*u,b=a-9.55*u*u/2;
    get(R,[a-20,28,40]);get(R,[b-20,114,40]);get(A,[a,16,a+54,16,mint]);
    if(u<6)get(A,[b,103,b+9*(6-u),103,gold]);else get(C,[b,103,5]);
    if(y)get(A,[64+9.55*(6*x-y),76,64+9.55*6*x,76,ink]);
  },
  "newton2":({x,y,t},{A,C})=>{
    get(A,[162,85,140,85,red]);
    if(x)get(A,[246,85,246+11*x,85,mint]);else get(C,[246,85,4,bg,mint]);
    if(y)get(A,[204,28,204+16*y,28,gold]);else get(C,[204,28,5,bg,gold]);
    get(C,[31+(190+418-11*(3*t+.5*y*t*t))%418,135,3,dim]);
  },
  "incline":({x,z,y,w,t},{A,P,W})=>{
    const a=rad(x),s=.7*t,m=128-22*(1.2*s+.5*y*s*s),u=53+m*cos(a)-12*sin(a),v=144-m*sin(a)-12*cos(a);
    get(A,[u,v,u-1.9*w*sin(a),v-1.9*w*cos(a),blue]);get(A,[u,v,u,v+1.9*19.6,red]);
    const [ox,oy]=[u-27*cos(a),v+27*sin(a)];
    get(A,[ox,oy,ox-9*y*cos(a),oy+9*y*sin(a),mint]);
    const [p,q,h,k]=get(A,[null,null,null,null,gold]);
    near(h-p,1.9*z*w*cos(a));near(q-k,1.9*z*w*sin(a));
    near(19.6*sin(a)-z*w,2*y);
    assert.ok(get(W,[354,61])[2].startsWith(y<0?"↗":"↙"));
    near(get(P,[null,blue,1,blue])[0][2][0],256+(w-14)*32);
    assert.ok(1.2+s*y>0);
  },
  "incline-applied-force":({x,y,t},{A,C,L})=>{
    const arrows=A.map(([u,v,p,q])=>[(p-u)/cos(PI/6),v-q]);
    near(arrows[0][0],4.5*x);near(arrows[1][0],-4.5*9.8);
    near(arrows[0][0]+arrows[1][0]+(arrows[2]?.[0]||0),0);
    get(C,[362+10*(9.8-x),116,4]);near(abs(9.8-x),y);
  },
  "table-hanger":({x,y,t},{R,L})=>{
    const d=17*y*t*t;
    get(R,[109+d,26,76,36]);get(R,[278,86+d,44,27]);
    get(L,[288,56,288+10*cos(d/12),56+10*sin(d/12)]);
    assert.equal(y===0,x<=1.6);
  },
  "rope-over-edge":({x,z,y,t},{L,A,C})=>{
    const u=get(L,[null,25,321,25,mint]),v=get(L,[321,25,321,null,gold]);
    near(321-u[0]+v[3]-25,37.5*x);near(v[3]-25,37.5*z);
    get(A,[410,47,410,47+13*y*t,blue]);near(y,9.8*z/x);
  },
  "friction":({x,y,t},{A,L,R})=>{
    const p=171+8.5*(x-y)*t*t;
    get(A,[p-10*x,81,p,81,mint]);get(A,[p,105,p-10*y,105,red]);
    get(L,[48,32,48+20*y,32,red]);get(R,[p,65,66,47]);
    assert.equal(same(p,171),x<=9.8||t===0);
  },
  "wall-friction":({x,y,t},{R,L,A})=>{
    get(R,[156,30+(y<0?42*t*t:0),61,40]);
    const cap=get(R,[327,null,21,null,red]),weight=get(R,[294,null,21,null,gold]);
    near((cap[3]-weight[3])/4.75,y);get(L,[284,weight[1],363,weight[1]]);
    if(x===49)near(cap[1],weight[1]);
    const [[u,,v],[,a,,b]]=A;
    near((v-u)/x,(b-a)/19.6);
  },
  "stacked-block-friction":({x,z,y,w,t},{R,A,L})=>{
    const lim=x*.4*9.8;
    assert.equal(R.filter(r=>r[5]===gold).length,x);
    get(A,[283,51,283+21*y*t,51]);get(L,[283+10*lim,96,283+10*lim,122]);
    get(A,[283,109,283+10*x*z/(3+x),109,w>lim?red:mint]);
  },
  "two-rope-equilibrium":({x,z,y,w},{A})=>{
    const [[u,v,a,b],[p,q,c,d]]=A;
    near(hypot(a-u,b-v),1.5*y);near(hypot(c-p,d-q),1.5*w);
    near(a-u+c-p,0);near(v-b+q-d,39.2*1.5);
    near(atan2(v-b,u-a),rad(x));near(atan2(q-d,c-p),rad(z));
  },
  "conveyor-friction":({x,y,t},{R,A,L})=>{
    const s=min(t,abs(x-3)/3),a=3*sign(3-x),v=x+a*s;
    const d=x*s+.5*a*s*s+3*(t-s),heat=y-(v-3)**2;
    get(R,[68+60*d,57,56,37]);get(A,[69+60*d,115,108+60*d,115]);
    if(v)get(A,[69+60*d,46,69+60*d+13*v,46]);
    if(heat>1e-10)get(L,[140,18,140+20*heat,18,red]);else assert.ok(!L.some(l=>l[4]===red));
    if(t===1){near(v,3);near(heat,y);}
  },
  "atwood":({x,y,t},{L,R})=>{
    const d=3.5*(2*x-10)*t*t;
    get(L,[240,39,240+27*cos(d/32),39-27*sin(d/32),gold]);
    get(R,[185,117+d,46,6]);get(R,[249,117-d,46,6]);
    assert.equal(R.filter(r=>r[4]===mint).length,x);
    near(y,x*(9.8-.98*(2*x-10)));
  },
  "newton3":({x,y,t},{P,A,L})=>{
    const F=[90,100,80,60][x],u=t/.45;
    assert.equal(A.length,t<=.45?2:0);
    for(const [i,d] of [[0,-1],[1,1]]){
      const [p,elbow,hand]=P[i][0];
      near(hypot(elbow[0]-p[0],elbow[1]-p[1]),27);
      near(hypot(hand[0]-elbow[0],hand[1]-elbow[1]),27);
      const a=i?F/60:y;near(p[0],240+d*(34+9*a*(u<=1?u*u:2*u-1)));
      if(u<=1){near(hand[0],240+3*d);near((A[i][2]-A[i][0])*d,F);}
    }
  },
  "torque-equilibrium":({x,y,t},{L,C,R})=>{
    get(R,[151-107-23,105,46,30,steel,violet]);get(R,[151+214*x-23,105,46,30,steel,gold]);
    get(L,[298,57,298+37*sin(y*PI*t/40),57-37*cos(y*PI*t/40)]);
    get(C,[298+43*sin(y*PI/40),57-43*cos(y*PI/40),4]);
  },
  "force-table":({x,z,y,t},{A,C})=>{
    const [[u,v,p,q]]=A.slice(3).filter(a=>a[4]===violet);
    const [, ,endX,endY]=A[5];
    near(hypot(p-u,q-v),12*z);near(hypot(endX-330,endY-87),12*y);
    if(x===2){near(p-u,-7.2*z);near(q-v,9.6*z);}
    if(y)get(A,[330,87,endX,endY,mint]);else get(C,[330,87,7,bg,mint]);
  },
  "hookes-law":({x,y,t},{A,C,L,R})=>{
    const h=15+5.5*(3.4+(y-3.4)*t);
    get(A,[201,h,255,h,gold]);get(C,[258,15+5.5*y,4.5]);
    for(let i=0;i<=24;i++)get(L,[258,15+5.5*i,null,15+5.5*i]);
    assert.equal(R.filter(r=>r[4]===gold).length,x);
  },
  "apparent-weight":({x,y,t},{A,R})=>{
    const s=.7*t,v=3*[1,-1,-1,1,1][x],a=(y-490)/50;
    get(R,[119,30-7*(v*s+a*s*s*.5),112,94]);
    get(A,[66,79,66,79-11*(v+a*s),blue]);
    get(A,[372,79,372,79-.1*y,mint]);get(A,[372,79,372,128,red]);
  },
  "spring-series-parallel":({x,z,y,t},{S,R,C})=>{
    const h=60+1.56*y*t;
    get(R,[145,h+2,54,24]);get(C,[282,60+1.56*y,4]);
    if(x===0){
      near(S[0][3]-S[0][1]-25,1.56*10*t);near(S[1][3]-S[1][1]-25,1.56*600*t/z);
    }else{
      for(const s of S)near(s[3]-s[1]-25,1.56*600*t/(x===1?60+z:z));
    }
  },
  "rolling-motion":({x,y,t},{L,C})=>{
    const s=min(y,3.2*t),a=rad(x),d=180*(s/y)**2,r=180/13.9;
    const [p,q]=get(C,[273-(180-d)*cos(a)+r*sin(a),131-(180-d)*sin(a)-r*cos(a),r,steel]);
    get(L,[p,q,p+11*cos(13.9*d/180),q+11*sin(13.9*d/180),ink]);clock(L,384,97,62,s,3.5);
    if(t===1)near(d,180);
  },
  "lever-machine":({x,z,y,w,t},{L,A})=>{
    const [p,q,r,s]=get(L,[null,null,null,null,ink,5]);
    near(hypot(322-p,76-q),54*x);near(hypot(r-322,s-76),54);
    near(q-76,w*t);near(76-s,z*t);near(y*w,360*z);
    get(A,[p,q-9-.27*y,p,q-9,mint]);
  },
  "pulley-system":({x,y,t},{P,R,A})=>{
    const n=[2,6,3,1,4][x],f=[240,600,480,150,360][x],h=102-44*t/n;
    const [path]=get(P,[null,mint]);near(path[0][1],n%2?h+15:16);
    near((102-h)*n,path.at(-1)[1]-62);get(R,[170,h+19,80,27]);near(f/.82/n,y);
    const supports=path.filter((p,i)=>i&&p[0]<350&&same(path[i-1][0],p[0])&&abs(path[i-1][1]-p[1])>1);
    assert.equal(supports.length,n);
  },
  "contact-pressure":({x,z,y,t},{R,L})=>{
    const stamp=R.find(a=>a[5]===gold);
    near(stamp[3]*x/7,200);near(stamp[2]/7,x===20?5:10);
    const cells=R.filter(r=>r[2]===12&&r[3]===12);
    assert.equal(cells.length,x);near(y,10*z/cells.length);
    assert.equal(cells[0][4]===steel,t<.25);get(L,[211,128-.7*y,226,128-.7*y]);
  },
  "truss-bridge":({x,y},{A,L})=>{
    const [u,v,p]=get(L,[null,109,null,109,ink,4]);near((p-u)/20,x);near(v-69,40);
    get(L,[29,23,29+y/20,23,y>1800?red:gold]);get(L,[119,11,119,35,ink]);
    get(A,[232-y/30,52,232,52]);get(A,[248+y/30,52,248,52]);
    assert.equal(y>1800,x>12);
  },
  "incline-friction-coefficient":({x,y,t},{P,W})=>{
    const a=rad(x),u=130-80*y*t*t;
    const [p]=get(P,[null,blue]);near(p[0][0],50+(u-19)*cos(a));near(p[0][1],135-(u-19)*sin(a));
    get(W,[368,89,y]);assert.ok(y===0||y===1);
  },
  "collision":({x,y,t},{R,A,C})=>{
    const d=(t<.5?1-2*t:(2*t-1)*x)*138;
    get(R,[194-d,75,46,16]);get(R,[240+d,75,46,16]);
    near(y,(4*x)**2);get(C,[56+16*y,136,4.2]);
    if(t>=.5&&!x)assert.equal(A.length,0);
  },
  "momentum-cons":({x,z,y,w,t},{R,A,L})=>{
    const a=213+65*(t-.4)*(t<.4?z:y),b=max(a,213)+65;
    get(R,[a-30,76,60,16]);get(R,[b-30,76,60,16]);
    get(A,[a-18,15,a-18+16*(t<.4?z:y),15]);
    const k=(6+x)*y*y/2;get(L,[40,135,40+2.5*k,135,mint]);
    near(k+w,(2+x)*z*z/2);near((6+x)*y,(2+x)*z);
  },
  "impulse":({x,z,y,t},{R,A,C})=>{
    const s=t*z,u=z/2,area=s<=u?x*s*s/z:x*z/2-x*(z-s)**2/z;
    const v=5-area/2;
    const d=s<=u?5*s-x*s*s*s/(6*z):5*s-.5*(x*z/2*(s-z/2)+x*(z-s)**3/(3*z));
    get(R,[94+27*d-23.5,117,47]);get(C,[376+15*y,47,4]);
    if(abs(v)>1e-6)get(A,[94+27*d,112,94+27*d+12*v,112,blue]);
    if(t===1)near(v,y);
  },
  "collision2d":({x,y,t},{C,A})=>{
    const [p,q]=get(C,[null,null,14,ink]),[u,v]=get(C,[null,null,14,red]);
    const a=sqrt(1-x*x),s=14/18*(205*t-119+36*a);
    if(s<=0){near(q-v,28*x);near(p,162+(205*t-119)*14/18);}
    else{near(q,72+28*x+s*x*a);near(v,72-s*x*a);}
    assert.ok(hypot(p-u,q-v)>=28-1e-7);
    near(y,5*abs(a-x));near(A[0][2]-351,81*a*a);
    if(x)near((A[1][2]-351)*(A[0][2]-351)+(A[1][3]-78)*(A[0][3]-78),0);
  },
  "recoil":({x,y,t},{R,C,A})=>{
    const box=get(R,[null,78,106,23,steel,blue]),prop=get(C,[null,66,13,gold]);
    near(153-(box[0]+53),32*y*t);near(prop[0]-222,32*x*t);
    get(C,[220-192*y,131,4,bg,blue]);
    get(A,[153,111,box[0]+53,111]);
  },
  "ballistic-pendulum":({x,y,t},{C,L})=>{
    const [p,q]=C[1];
    const [u,v]=get(C,[null,null,2.8,ink]),a=atan2(u-200,v-18),r=14*Math.cbrt(x/600);
    const impact=.34*(127.5-r)/116*sqrt(x/600);
    near(hypot(u-200,v-18),145*.72);
    if(t>=impact)near(hypot(p-u,q-v),(19.5+r)*.72);
    else near(p,200-147*.72+t*116/.34*.72*sqrt(600/x));
    get(L,[322,132-37*20*(1-cos(a)),346]);if(t===1)near(20*(1-cos(a)),y);
  },
  "center-of-mass":({x,y,t},{P,L})=>{
    const [p]=get(P,[null,gold,2,steel]);
    near((p[0][0]-60)/36,5+(y-5)*t);
    const [flag]=get(P,[null,gold,1,gold]);
    near((flag[2][0]-60)/36,y);near(3*y,x*(10-y));
  },
  "force-time-profile":({x,y,t},{P,C})=>{
    const [shape]=get(P,[null,mint]),d=[.4,.6,.8,1,.25][x];
    let area=0;
    for(let k=1;k<4;k++){
      const [a,b]=shape[k-1],[c,f]=shape[k];
      area+=(c-a)/285*(246-b-f)/1.6;
    }
    near(area,30);near((123-shape[1][1])/.8,y);
    if(x===0||x===4)get(C,[56+285*d*t,123-.8*y,4.7,gold]);
  },
  "rocket-equation":({x,y,t},{R,A})=>{
    const p=x/100,m=1-p*t;
    const ship=get(R,[null,39,78,40]);
    const speed=-2*log(m),x0=ship[0]+39;
    if(t>0)get(A,[x0,21,x0+34*speed,21,blue]);
    near((x0-142)/78,2*t-m*speed/p);
    near(R.filter(r=>r[1]===106&&r[5]==="none").reduce((a,r)=>a+r[2],0)/320,m);
    if(t===1)near(speed,y);
  },
  "multistage-rocket":({x,z,y,w,t},{R,A})=>{
    const s=min(1,2*t),u=max(0,2*t-1),p=1-1/x,q=1-1/z;
    const a=-2*log(1-p*s),b=-3*log(1-q*u);
    const [a1,b1]=R;
    near(a1[0]+35,94+36*(2*s-(1-p*s)*a/p+a*u));
    near(b1[0]+36-(a1[0]+35),78+36*(3*u-(1-q*u)*b/q));
    if(u>0)get(A,[49+58*a,107,49+58*(a+b),107,gold]);
    if(t===1){near(y,a+b);near(w,b-a);}
  },
  "water-rocket":({x,y,t},{A,R,W})=>{
    const h=127-55*y*t*t;
    get(R,[195,h-42,44,42]);get(A,[278,h-41,278,h-41+1.3*9.8*x,gold]);
    get(W,[79,92,y]);assert.ok(y===0||y===1);
  },
  "crumple-zone":({x,z,y,w,t},{R,A,L,P})=>{
    const s=z*t,d=14*s-7*s*s/z,front=117+98*d;
    get(R,[front-74,90,74,16]);get(A,[414,28,414-1.2*y,28,red]);get(L,[117,135,117+98*w,135,mint]);
    const [cells]=get(P,[null,gold,2.5]);near(cells[0][0],front+4);near(cells.at(-1)[0],416);
    near(x*14,y*1000*z);near(w,7*z);
  },
  "skateboard-push":({x,z,y,t},{L,A})=>{
    const u=x*t,a=206-38*75*u*u/60,b=282+38*75*u*u/z;
    get(L,[a+32,64,(a+b)/2,64]);get(L,[(a+b)/2,64,b-32,64]);
    if(u){
      near((A[0][0]-A[0][2]+A[1][2]-A[1][0])/18,y*t);
      near((A[0][2]-A[0][0])*60+(A[1][2]-A[1][0])*z,0);
    }
  },
  "work-power":({x,y,t},{A,R})=>{
    const [pull,resist,speed]=A,v=(speed[2]-speed[0])/30;
    near(hypot(pull[2]-pull[0],pull[3]-pull[1]),72);
    near(pull[2]-pull[0],resist[0]-resist[2]);
    near(v*(pull[2]-pull[0])/3.6,y);get(R,[118+59*t*v-32,90,64,16]);
  },
  "work-energy":({x,y,t},{A,L,R})=>{
    const s=x*t,p=80+35*s;
    get(R,[p-23,90,46,16]);get(A,[p-23,57,p-59,57,red]);
    const f=16-2*s;if(f)get(A,[p+23,57,p+23+6*f,57,gold]);
    const K=5+s*((16+f)/2-6);
    get(L,[80,23,80+10*K,23,mint]);if(t===1)near(K,y);
  },
  "energy-track":({x,y,t},{C,L})=>{
    const [u,v]=get(C,[null,null,6.5,blue]),h=min(3,x-.5);
    get(C,[239+128*h/3,136-20*h,7,bg,mint]);get(L,[406,136-20*(x-.5),431]);
    near(y,19.6*x-9.8-3*19.6);
    if(t===1){near(u,239+128*h/3);near(v,136-20*h);}
    if(t<.36)near(v,136-20*x*(1-(t/.36)**2));
  },
  "potential":({x,z,y,t},{C,L})=>{
    const g=9.8,T=acos(-g/(x*z-g))/sqrt(x),v=sqrt(2*g*(y-z)),time=t*(T+v/g);
    const d=time<=T?(z-g/x)*(1-cos(sqrt(x)*time)):y-.5*g*(T+v/g-time)**2;
    get(C,[316,136-12.5*d,7,mint]);
    get(L,[118,137-110*(.8-z+min(z,d)),170]);
    assert.equal(C.length,time<=T?2:1);
    if(t===1)near(d,y);near(9.8*y,.5*x*z*z);
  },
  "conservative":({x,y,t},{P,C,L})=>{
    const [[a,b,c]]=get(P,[null,gold]);
    const depth=(b[0]-a[0])/23,run=(b[1]-a[1])/23;
    near(hypot(run,1,depth),x/2);near(c[1]-a[1],46);
    get(C,[220+84*t,128-84*t,6,mint]);get(L,[361,132-1.3*y,390]);
  },
  "work-angle":({x,y,t},{A,L})=>{
    const [u,v,p,q]=get(A,[null,null,null,null,gold]);
    near(u,153+141*t);near(hypot(p-u,q-v),91);near(y,(p-u)*144/91);
    get(A,[153,148,294,148,blue]);if(y)get(A,[u,116,p,116]);
  },
  "power-lab":({x,y,t},{R,L,P})=>{
    const n=[8,3,10,4,6][x],s=[4,2,5,2,8][x],u=min(s,8*t),h=134-74*u/s;
    assert.equal(R.length,n);get(L,[31,h,289,h,mint]);
    near(R.reduce((sum,a)=>sum+a[3]/.29,0)/s,y);
    near(get(P,[null,mint,1,mint])[0][2][0],309+18*u);
  },
  "friction-thermal":({x,y,t},{R,C,L})=>{
    get(R,[40+40*x*min(1,t/.8),72,38,28]);get(C,[65+25*y,22,4,bg,red]);
    assert.equal(L.some(a=>a[4]===red),t>.8&&y>0);
    if(t>=.8)get(L,[65+25*y*(t-.8)/.2,13,null,31,ink]);
  },
  "energy-forms":({x,z,y,w,t},{C,L,wave})=>{
    const supply=get(L,[null,80,190,80,blue]);
    const light=get(C,[null,53,4.7,bg,gold]),heat=get(C,[null,110,4.7,bg,red]);
    near(light[0]+heat[0]-580,190-supply[0]);near((light[0]-290)/.131,x*z/100);
    get(wave,[438,468,110,4,2,t*turn,red]);
    if(t)get(L,[290,110,290+.131*w*t,110,red]);
  },
  "simple-machine-efficiency":({x,y,t},{C,L})=>{
    get(C,[180,118-21*y*t,3.6]);get(C,[215,118-21*y,4.5]);
    const a=-y*t;get(L,[159,32,159+15*cos(a),32+15*sin(a)]);
    get(L,[188,55,250,55,gold]);near(147*y+5*x,500);
  },
  "hydroelectric-power":({x,z,y,t},{L,P,R})=>{
    get(L,[28,122-1.65*z,123,122-1.65*z,blue]);
    get(L,[192,122,272,122,blue,4.5*sqrt(x)]);
    const p=get(P,[null,gold,1,gold])[0][2];near((p[0]-338)*2000/116,.82*9.8*x*z);
  },
  "wind-turbine":({x,y,t},{C,A,P})=>{
    const r=[8,16,12,10,6][x],v=[12,6,10,8,14][x];
    get(C,[252,76,3.65*r,"none",steel]);near(A[0][2]-A[0][0],5.6*v);
    near(P[0][0][2][0],252+3.65*r*cos(turn*.6*t*v/r));
    near(y,.38*1.2*.5*PI*r*r*v**3/1000);
  },
  "loop-track":({x,y,t},{C,A})=>{
    const [u,v]=get(C,[null,null,5.7,gold]),r=.4,center=54+19200/145;
    const phi=y<0?acos(2/3*(1-x/r)):PI;
    if(t===1){
      near(u,center+40*sin(phi));near(v,97+40*cos(phi));
      const v2=19.6*(x-r*(1-cos(phi)));
      near(.5*(v2/r+9.8*cos(phi)),max(0,y));
    }
    const bottom2=19.6*x,speed=sqrt(bottom2),a=113/145,b=79/145;
    const descent=2*hypot(a,x)/speed,flat=b/speed;
    const total=descent+flat+arcSeconds(r,bottom2,phi);
    let elapsed;
    if(u<54+100*a){
      const fraction=(u-54)/(100*a);
      elapsed=sqrt(fraction)*descent;near(v,137-100*x*(1-fraction));
    }else if(u<center){
      elapsed=descent+(u-54-100*a)/100/speed;near(v,137);
    }else{
      const angle=atan2(u-center,v-97);
      elapsed=descent+flat+arcSeconds(r,bottom2,angle);
      near(hypot(u-center,v-97),40);
    }
    assert.ok(abs(elapsed/total-t)<.0002,"elapsed track time");
    if(t===0)near(v,137-100*x);
    if(y<=0)assert.equal(A.length,0,"track cannot pull");
  },
  "circular":({x,y,t},{A,C})=>{
    const a=rad(x)*t,[p,q,u,v]=A[1];
    near((p-107)*(u-p)+(q-80)*(v-q),0);near(hypot(u-p,v-q),34);
    const [,,,first,last]=A;
    const chord=hypot(first[2]-417,first[3]-80);
    near(chord,114*sin(a/2));if(t===1)near(chord/57*4,y);
    if(chord<1e-6)assert.ok(!last);else get(A,[417,80,first[2],first[3],red]);
  },
  "centripetal":({x,z,y,t},{C,R,L})=>{
    const a=2*z*t;
    get(C,[158+151*x*cos(a),48+.205*151*x*sin(a),7.5]);
    const weight=get(R,[139,null,38,null,gold]);
    near(weight[1]+weight[3],135);near(weight[3]/.145*.0098,.049*z*z*x);
    get(L,[158-151*x,15,158,15]);
  },
  "angular-momentum":({x,y,t},{L,C,P})=>{
    const horizontal=get(L,[214,51,214+20*x,51]),vertical=get(L,[214,51,214,85+20*(3-x)]);
    near(horizontal[2]-horizontal[0]+vertical[3]-vertical[1],94);
    near(y*x*x,18);const a=.85*y*t;get(C,[103+20*x*cos(a),72+20*x*sin(a),4.7]);
    const trail=C.filter(c=>c[3]===mint);
    assert.equal(trail.length,min(6,Math.floor(.85*t/.012)));
    trail.forEach(([u,v],i)=>{
      const phi=a-.012*(i+1)*y;
      near(u,103+20*x*cos(phi));near(v,72+20*x*sin(phi));
    });
    near(get(P,[null,mint,1,mint])[0][2][0],322+126*y/72);
  },
  "rotation":({x,z,y,w,t},{C,A,P})=>{
    const [p,q]=A[0];near(p-117,3.6*x);near(q,80);
    get(C,[238+77*z*t,118-5.25*y*t,4,ink]);
    const [tri]=get(P,[null,blue]);near((tri[2][0]-238)*(118-tri[1][1])/(2*77*5.25),w);
    const rings=P.filter(p=>p[1]===mint);
    assert.equal(rings.length,Math.ceil(w*t*t/turn));
  },
  "vertical-circle":({x,y,t},{C,A,R})=>{
    const r=[1,.5,1.5,.8,2][x],speed=[8,6,9,8,10][x];
    const [p,q]=get(C,[null,null,5,gold]),dx=(p-110)/(25*r),dy=(q-80)/(25*r);
    const [[u,v,m,n],[a,b,c,d],[e,f,g,h]]=A;
    near(dx*(m-u)+dy*(n-v),0);near(hypot(dx,dy),1);
    const speed2=((m-u)**2+(n-v)**2)/16;
    near(speed2+19.6*r*(1-dy),speed**2);
    near((c-a)*dy-(d-b)*dx,0);
    near(-((c-a)*dx+(d-b)*dy)/(h-f),(speed2/r+9.8*dy)/9.8);
    if(t===0||t===1)near((b-d)/4,y);
    if(t===.5)near(dy,-1);
    const alpha=t===1?turn:(atan2(dx,dy)+turn)%turn;
    const elapsed=arcSeconds(r,speed**2,alpha),duration=arcSeconds(r,speed**2,turn);
    assert.ok(abs(elapsed/duration-t)<.0002,"elapsed orbital time");
    const value=y-3*.2*9.8*(1-dy);
    assert.ok(value>0);get(R,[407,123-6*value,14,6*value,mint]);
    get(R,[444,123-6*1.96,14,6*1.96,gold]);
  },
  "banked-curve":({x,y,t},{A,C,W})=>{
    const a=rad(x),f=9.8*sin(a)-4.9*cos(a);
    const [[u,v,p,q],[b,d,j,k],[m,n,r,s]]=A;
    near(m,r);near((p-u)+(j-b),-5.5*4.9);
    near(s-n,5.5*9.8);near(q-v+k-d+s-n,0);
    assert.ok(get(W,[357,129])[2].startsWith(f<0?"↙":"↗"));
    near(y,abs(f));get(C,[357+18*f,79,4.7,bg,red]);
  },
  "rotation-dynamics":({x,y,t},{A,P,L})=>{
    const s=min(y,7.2*t),phi=turn*(s/y)**2;
    get(A,[158,84,158+44*sin(phi),84-44*cos(phi),mint]);
    get(A,[158,15,158+7*x,15,gold]);
    const [arc]=get(P,[null,mint,4]);near(arc[26][0],158+52*sin(phi/2));
    clock(L,356,97,68,s,8);if(t===1)near(phi,turn);
  },
  "cavendish-balance":({x,y,t},{C,L})=>{
    const masses=C.filter(c=>c[3]===steel),small=C.filter(c=>c[3]===mint);
    const m=[10,20,30,40,60,80][x],d=[.2,.3,.4,.4,.5,.6][x];
    for(let i=0;i<2;i++){
      const [u,v,r]=masses[i],[a,b,s]=small[i];
      near((r/3.8)**3,m);near(abs(80-v),88*d);
      near((80-b)/(a-159),tan(y*1e-6));assert.ok(hypot(u-a,v-b)>r+s);
    }
    get(L,[384,99,384-49*cos(y*t*PI/250),99-49*sin(y*t*PI/250),red]);
  },
  "kepler-orbits":({x,z,y,w,t},{C,L})=>{
    const [u,v]=get(C,[null,null,2.1,ink]),[f]=get(C,[null,80,2.8,gold]);
    const E=atan2((80-v)/sqrt(1-z*z),137-u),M=E-z*sin(E),time=min(1,2.9*t/y);
    near(sin(M),sin(turn*time));near(cos(M),cos(turn*time));
    near(f-(137-34*x),34*w);assert.ok(hypot(u-f,v-80)>4.9);
    get(L,[260,54,260+88*w,54,gold]);
  },
  "satellite-orbit":({x,y,t},{C,L,R,P})=>{
    const r=[7000,8000,10000,20000,42000][x],v=[10,7,8,4,3][x];
    const [a,b,r0]=C[0];near(r0/.00785,6371);
    for(const [u,h,w,k] of R)assert.ok(hypot(max(0,u-a,a-u-w),max(0,h-b,b-h-k))>r0+1);
    get(L,[233,124,233+3.18*t*.5*v*v,124,mint]);
    get(L,[233,146,233-3.18*t*398600/r,146,gold]);
    near(get(P,[null,ink,1,ink])[0][2][0],233+3.18*y);
  },
  "conical-pendulum":({x,y,t},{C,L})=>{
    const [p,q]=get(C,[null,null,7,mint]);
    near(hypot(p-247,q-25),101);
    near((q-25)*.8/101,min(.8,9.8/(x*x)));
    const a=rad(y),s=2*x*t;
    get(C,[99+.6*101*sin(a)*sin(s),86+.6*101*sin(a)*cos(s),6,mint]);
    assert.equal(y===0,x<=3.5);
  }
};
function picture(m,q){
  frame=Object.fromEntries(keys.map(k=>[k,[]]));
  art.scenes.get(m.id)(q);
  return frame;
}
function bounds(g){
  const point=(x,y)=>{
    assert.ok(Number.isFinite(x)&&Number.isFinite(y),"nonfinite coordinates");
    assert.ok(x>=-1e-6&&x<=480.000001&&y>=-1e-6&&y<=160.000001,"outside "+x+" x "+y);
  };
  for(const [x,y,r] of g.C){assert.ok(r>=0);point(x-r,y-r);point(x+r,y+r);}
  for(const [x,y,w,h] of g.R){assert.ok(w>=0&&h>=0);point(x,y);point(x+w,y+h);}
  for(const [x,y,u,v] of [...g.A,...g.L,...g.S]){point(x,y);point(u,v);}
  for(const [ps] of g.P)for(const p of ps)point(...p);
  for(const [x,u,y,amp] of g.wave){point(x,y-amp);point(u,y+amp);}
  for(const [x,y,s,,size=16] of g.W){
    point(x,y-size/2);point(x,y+size/2);
    assert.ok(size>=18&&!/NaN|Infinity|undefined|null/.test(String(s)),"label "+s);
  }
}
assert.equal(Object.keys(checks).length,72);
assert.deepEqual([...PL.cases.keys()],Object.keys(checks),"measurement coverage");
assert.deepEqual([...art.scenes.keys()],Object.keys(checks),"diagram coverage");
let samples=0,draws=0;
for(const [id,check] of Object.entries(checks)){
  const m=PL.cases.get(id),count=PL.count(m),sealed=m.kind==="B",variants=sealed?PL.variants(m):1;
  const noSecret=new Map(),visible=new Map();
  for(let v=0;v<variants;v++)for(let k=0;k<count;k++){
    const {x,z,i,j,ys:[y,w]}=PL.read(m,v,k);
    samples++;
    for(const t of [0,.1,.25,.37,.45,.5,.75,.98,1]){
      try{
        const q={x,z,i,j,y,w,t},g=picture(m,q);
        if(sealed){
          const alt=(v+1)%variants;
          assert.deepStrictEqual(picture(m,{...q,j:alt,z:m.zs[alt].n}),g,"sealed sample used directly");
          const token=[i,PL.format(y),t].join("/");
          if(noSecret.has(token))assert.deepStrictEqual(g,noSecret.get(token),"indistinguishable measurements differ");
          else noSecret.set(token,g);
        }
        if(t===0||t===.37||t===1){
          // Start, reduced-motion default and endpoint all need distinct
          // evidence for distinct visible setups and meter readings.
          const key=t+"/"+JSON.stringify(g),label=[i,sealed?null:j,PL.format(y),w];
          if(visible.has(key))assert.deepEqual(label,visible.get(key),"ambiguous diagram");
          else visible.set(key,label);
        }
        bounds(g);check(q,g);draws++;
      }catch(err){throw Error(id+" / sample "+v+" / reading "+k+" / t="+t,{cause:err});}
    }
  }
}
console.log("Mechanics diagrams: "+Object.keys(checks).length+" cases, "+samples+" readings, "+draws+" frames");
