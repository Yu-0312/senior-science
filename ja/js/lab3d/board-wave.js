/* The classic experiments pass the actual slider values, measurements and
   stage state. Bench animations use the stage's own clock, including a held
   frame at the end of a single-shot run. Measured quantities stay in 2D. */
(function(spatial){
  "use strict";
  const {solid}=spatial;
  const {PI,sin,cos,tan,asin,atan,atan2,sqrt,abs,hypot,min,max,exp,round,floor,log10}=Math;
  const tau=2*PI,rad=x=>PI*x/180,sides=[-1,1],X=[1,0,0],Y=[0,1,0];
  const clamp=(v,a=0,b=1)=>max(a,min(b,v)),mix=(a,b,f)=>a+(b-a)*f;
  const lerp=(a,b,f)=>a.map((x,j)=>mix(x,b[j],f));
  const sample=(n,fn)=>Array.from({length:n+1},(_,i)=>fn(i/n));
  const frac=v=>v-floor(v);
  // Positions are in the instrument's own coordinates. For curved and
  // nonuniform tracks include the exact current setting so a stationary
  // grip is neutral even when the parameter has very small increments.
  function calibrate(k,label,index,value,lo,hi,at,n=1,scale=t=>mix(lo,hi,t)){
    const point=v=>at(v,(v-lo)/(hi-lo));
    const stops=sample(n,scale);
    if(n>1&&stops.every(v=>abs(v-value)>1e-10))stops.push(value);
    stops.sort((a,b)=>a-b);
    k.adjust(label,point(value),index,stops.map(v=>[...point(v),v]));
  }
  function base(k,x=240,y=214,w=426,d=148,z=0){
    k.box([x,y+5,z],w,12,d,"slate");
    for(const j of sides)k.box([x+j*(w*.5-32),y+15,z],36,9,d-15,"rubber");
  }
  function rail(k,l=24,r=456){
    k.box([(l+r)/2,209,0],r-l,16,51,"slate");
    for(const j of sides)k.rod([l,200,j*16],[r,200,j*16],4,"chrome");
    for(const x of [l+21,r-21])k.box([x,223,0],33,14,121,"dark");
  }
  function post(k,x,h,z=0){
    k.box([x,197,z],20,14,47,"dark");
    k.rod([x,191,z],[x,h,z],4,"chrome");
    k.rod([x,179,z],[x,186,z],7,"brass");
  }
  function emitter(k,a,b,mat="sun"){
    k.rod(a,lerp(a,b,.7),12,"dark");
    k.rod(lerp(a,b,.7),b,10,"chrome",7);
    k.rod(lerp(a,b,.15),lerp(a,b,.25),13,"steel");
    k.rod(lerp(a,b,.96),lerp(a,b,1.04),4.5,mat);
  }
  function dial(k,x,y,z,r,ratio,mat="hot"){
    k.rod([x,y,z-9],[x,y,z],r,"dark");
    k.hoop([x,y,z],r-2,2,"steel");
    for(let i=0;i<=4;i++){
      const p=h=>[x-h*cos(i*PI/4),y-h*sin(i*PI/4),z+1];
      k.rod(p(r-5),p(r-9),.95,"chalk");
    }
    if(Number.isFinite(ratio)){
      const q=clamp(ratio)*PI;
      k.rod([x,y,z+3],[x-(r-6)*cos(q),y-(r-6)*sin(q),z+3],1.75,mat);
    }
    k.ball([x,y,z+3],3,"brass");
  }
  function tube(k,x,y,z,r,h,d,mat="water"){
    k.rod([x,y,z],[x,y-h,z],r,"glass");
    k.rod([x,y-2,z],[x,y-2-d,z],r-2,mat);
    k.hoop([x,y-h,z],r,1.65,"chrome",Y);
    for(let j=1;j<=5;j++)k.box([x,y-j*h/6,z+r],j%2?7:13,1.35,1,"ceramic");
  }
  function thermometer(k,x,y,z,h,q){
    k.rod([x,y,z],[x,y-h,z],4.7,"glass");
    k.ball([x,y,z],6,"red");
    k.rod([x,y,z],[x,y-3-(h-6)*clamp(q),z],2.6,"red");
    for(let j=0;j<5;j++)k.box([x+6,y-h+5+j*(h-8)/5,z],7,1.2,1.3,"steel");
  }
  function speaker(k,x,y,z,R,pulse,dir=1){
    const at=t=>[x+t*R*dir,y,z];
    k.box(at(-.21),R*.9,R*2.38,R*2.28,"dark");
    k.rod(at(.21),at(.31),R,"steel");
    k.rod(at(.31),at(.48),R,"rubber",R*.86);
    k.hoop(at(.47),R*.83,R*.09,"slate",X);
    k.rod(at(.48),at(.26+.12*pulse),R*.76,"slate",R*.33);
    k.ball(at(.29+.12*pulse),R*.28,"steel",R*.36,R*.36);
  }
  function mic(k,x,y,z,ground=212){
    k.rod([x,ground,z],[x,ground-6,z],17,"dark");
    k.rod([x,ground-6,z],[x,y+15,z],3.6,"chrome");
    k.rod([x,y+31,z],[x,y+4,z],10,"slate");
    k.ball([x,y,z],11,"steel",15,11);
    for(const a of [-6,0,6])k.hoop([x,y+a,z],10.5,1,"dark",Y);
  }
  function supplyTip(x,q,z=0){
    const a=clamp(q)*PI*1.48-.24*PI;
    return [x-17*cos(a),149-17*sin(a),z+55];
  }
  function supply(k,x,q,z=0){
    k.box([x,163,z],89,100,70,"dark");
    k.box([x,163,z+36],81,93,6,"slate");
    k.rod([x,149,z+38],[x,149,z+53],21,"steel");
    const tip=supplyTip(x,q,z);
    k.rod([x,149,z+54],tip,2.4,"dark");
    k.ball(tip,4,"brass");
    for(const j of sides)k.rod([x+j*21,190,z+39],[x+j*21,190,z+50],8,j<0?"red":"rubber");
    return [[x-21,190,z+50],[x+21,190,z+50]];
  }
  function compass(k,x,y,z,r,angle){
    k.rod([x,y+7,z],[x,y,z],r,"dark");
    k.hoop([x,y,z],r,1.9,"brass",Y);
    k.rod([x,y-2,z],[x,y-6,z],r-2,"glass");
    for(const j of sides)k.rod([x,y-2,z],[x+.9*r*j*sin(angle),y-2,z-.9*r*j*cos(angle)],.16*r,j>0?"laser":"ceramic",0);
    k.ball([x,y-2,z],.13*r,"steel");
  }
  function fieldLoop(k,x,y,R,speed,turns){
    for(const j of sides)k.hoop([x+12*j,y,0],R,3.4,"dark",X);
    k.coil([x-10,y,0],[x+10,y,0],R,turns,1.89,"copper");
    if(speed!=null)for(let j=0;j<6;j++){
      const a=speed/R+j*PI/3;
      k.ball([x+9,y+R*cos(a),-R*sin(a)],3.5,"sun");
    }
  }
  function tuningFork(k,x,y,z,h,phase){
    k.rod([x,y,z],[x,y-.3*h,z],5.2,"dark");
    k.path(sample(16,u=>[x-14*cos(u*PI),y-.41*h+14*sin(u*PI),z]),4.3,"steel");
    for(const j of sides){
      k.path(sample(12,u=>[x+j*(14+phase*4*u*u),y-h*(.41+.59*u),z]),4.2,"chrome");
      k.rod([x+j*(14+phase*4),y-h,z],[x+j*(14+phase*3),y-h+9,z],5.1,"brass");
    }
  }
  // Match the visible-light transfer used by PL.apparatus.nmColor.
  // Keep this module usable in the isolated hardware renderer as well.
  function waveColor(nm,light=1){
    const f=nm<420?.35+.65*(nm-380)/40:nm>700?.35+.65*(780-nm)/80:1;
    const r=nm<440?(440-nm)/60:clamp((nm-510)/70);
    const g=nm<490?clamp((nm-440)/50):clamp((645-nm)/65);
    const b=clamp((510-nm)/20);
    return "#"+[r,g,b].map(c=>round(255*clamp(c*f)**.8*light).toString(16).padStart(2,"0")).join("");
  }

  solid("lesson:calorimetry-mixing",(k,{p:[hot,cold],r:[eq],s})=>{
    const {box,rod,hoop,mark}=k;
    k.view(19,15,[231,124,0],424);
    base(k,232,213,418,161);
    const q=s.q,at=T=>eq+(T-eq)*exp(-q/.16);
    k.rod([98,211,0],[98,189,0],55,"dark");
    hoop([98,189,0],44,3,hot>48?"laser":"copper",Y);
    for(const [x,T,h,V] of [[98,hot,189,77],[218,cold,212,55]]){
      tube(k,x,h,0,41,103,V,T>30?"haze":"water");
      thermometer(k,x+19,h-15,0,146,T/100);
      // The brass clips set each bath. A fine stem keeps the target level
      // aligned with its thermometer without moving the immersion depth.
      const hotSide=x===98,lo=hotSide?35:0,hi=hotSide?98:30;
      const clip=v=>[x+20,h-18-1.4*v,41],p=clip(T);
      rod(clip(lo),clip(hi),2.2,"steel");
      rod([x+19,p[1],6],p,1.25,"brass");
      box(p,20,7,9,"brass");
      box([p[0],p[1],47],14,3,3,hotSide?"red":"blue");
      calibrate(k,hotSide?"湯温クリップ":"冷水温クリップ",hotSide?0:1,T,lo,hi,clip);
    }
    rod([364,212,0],[364,88,0],60,"ceramic",71);
    rod([364,84,0],[364,89,0],73,"steel");
    rod([364,78,0],[364,84,0],65,"dark");
    for(const j of sides){
      const x=364+j*23,reading=at(j<0?hot:cold);
      thermometer(k,x,81,0,63,reading/100);
      rod([x,68,0],[x,78,0],8,"brass");
    }
    mark("断熱杯の温度計",[364,78,0]);
  });

  solid("lesson:string-wave-speed",(k,{p:[T,mu],r:[speed],s})=>{
    const {box,ball,rod,path,hoop,mark}=k;
    k.view(-21,16,[239,125,0],448);
    base(k,197,185,354,109);
    const u=s.t/clamp(2.6-log10(speed/9),.4,2.6),wire=.9+1.6*sqrt(mu/12);
    const d=sample(110,q=>[62+333*q,86-(u<=1?22:0)*exp(-(((q-u)/.041)**2)),0]);
    k.stand(52,44,0,184);
    rod([51,d[0][1],0],d[0],5,"brass");
    path(d,wire,mu<1?"chalk":mu<5?"brass":"wood");
    k.stand(355,101,-13,184);
    rod([355,101,-13],[395,101,-13],5,"slate");
    rod([395,101,-18],[395,101,10],5,"chrome");
    rod([395,101,-6],[395,101,6],15,"slate");
    hoop([395,101,4],14,2,"brass");
    path([d.at(-1),...sample(9,p=>[395+15*sin(p*PI/2),101-15*cos(p*PI/2),0]),[410,166,0]],wire,"steel");
    const height=v=>5+55*(v-1)/249,stack=height(T);
    for(let h=0;h<stack;h+=5)rod([410,162+h,0],[410,162+min(stack,h+4.5),0],19,"steel");
    const shoe=v=>[410,164+height(v),21];
    rod([410,162+stack,0],[410,166+stack,0],22,"brass");
    box(shoe(T),22,8,8,"copper");
    for(const q of [.32,.78]){
      const x=62+333*q;
      box([x,119,-21],11,132,12,"steel");
      for(const y of [54,113])box([x,y,0],17,13,52,"slate");
      ball([x,54,26],5.3,u>=q?"glow":"laser");
      mark(q<.5?"光電ゲート A":"光電ゲート B",[x,48,1]);
    }
    if(u<=1)mark("パルスの位置",d[clamp(round(u*110),0,110)]);
    calibrate(k,"おもり皿",0,T,1,250,shoe);
  });

  solid("lesson:sound-properties",(k,{p:[hz,amplitude],s})=>{
    const {box,ball,rod,path,mark}=k;
    k.view(25,16,[236,121,0],427);
    base(k);
    const x=103,amount=amplitude/2,lambda=110*343/hz,ph=hz*s.t/500;
    speaker(k,x,126,0,43,-amount*sin(tau*ph));
    box([93,195,0],71,34,97,"slate");
    // A gain fader on the enclosure. The cone, air particles and trace
    // remain observations, so none of them is a moving drag target.
    const gain=v=>[92,166-41*(v-.05),58];
    box([92,126,50],32,100,5,"slate");
    box([92,126,53],5,84,3,"rubber");
    for(let j=0;j<=8;j++)box([102,166-10*j,54],j%2?5:9,1.4,1,"steel");
    box(gain(amplitude),23,9,11,"chrome");
    box([92,gain(amplitude)[1],64],17,2,1.8,"blue");
    calibrate(k,"ゲインレバー",1,amplitude,.05,2,gain);
    mic(k,358,126,0);
    for(let j=0;j<29;j++){
      const z=j%2?4:-4,w=8.5*j,phase=tau*(w/lambda-ph);
      ball([128+w+amount*min(3.4,lambda*.14)*sin(phase),126+z,z],2.8,"glow");
    }
    box([363,68,-33],144,77,32,"dark");
    box([363,68,-15],133,66,5,"rubber");
    rod([398,104,-35],[398,215,-35],5,"slate");
    path(sample(124,q=>[299+128*q,68-29*amount*sin(tau*(q*hz*.005-ph)),-10]),1.6,"ray");
    path([[358,172,2],[396,178,2],[408,105,-34]],2,"copper");
    mark("空気の縦振動",[225,126,0]);
    mark("マイクロホン",[358,126,9]);
  });

  solid("lesson:echo-ultrasound",(k,{p:[delay,speed],r:[distance],s})=>{
    const {box,ball,rod,path,hoop,mark}=k;
    k.view(15,21,[232,115,0],464);
    const t=s.t,u=clamp(t/(1+10*delay)),x=153+281*sqrt(distance/36),y=112+6*sin(t*1.3);
    for(const [u,h] of [[297,23],[359,41],[411,58],[448,82]]){
      rod([u,216,-89],[u,216-h,-89],5,"wood");
      ball([u,209-h,-89],21,"mint",40,22);
    }
    box([240,222,-81],461,11,61,"slate");
    ball([73,110,0],26,"slate",14,14);ball([91,106,0],14,"dark",16,15);
    for(const j of sides){
      rod([91,100,8*j],[89,77,16*j],7,"slate",1);
      ball([101,105,9*j],2.4,"brass");
      const wing=(v,b)=>[73+(1-v)*b-7*v,109-19*v*sin(t*14)-14*sin(PI*v),j*(9+80*v)];
      for(let l=0;l<9;l++){
        const r=(l+.5)/9,a=wing(r,22),b=wing(r,-29-6*cos(l*2.8));
        box(lerp(a,b,.5),a[0]-b[0],3.6,10,"slate",0,0,atan((wing((l+1)/9,0)[1]-wing(l/9,0)[1])/(j*8.9)));
      }
      path(sample(13,v=>wing(v,22)),2,"dark");
      const flap=.5+.5*abs(sin(t*22));
      rod([x,y,j*3],[x+7,y-16*flap,j*21],7,"ceramic",12);
      rod([x-7,y-3,j*3],[x-18,y-13,j*8],.8,"brass");
    }
    ball([x,y,0],13,"wood",5,6);
    for(let i=0;i<3;i++){
      const f=2*u-i*.06,back=f>1,d=(back?f-1:f)*(x-105);
      if(d<=0)continue;
      const p=back?x-d:105+d,h=back?y:112;
      hoop([p,h,0],min(80,.37*d),1.7,back?"ray":"sun",X);
      ball([p,h,0],2.6,back?"ray":"sun");
    }
    for(const j of sides)k.arrow([j>0?115:x-21,112-j*12,0],[j>0?x-21:115,112-j*12,0],1.3,j>0?"sun":"ray");
    mark("コウモリの耳介",[89,80,15]);
    // The displayed range is compressed. Use the same two-way time and
    // sound speed for the entire track, including the closest target.
    calibrate(k,"反射体のガ",0,delay,.001,.2,
      d=>[153+281*sqrt(speed*d/72),y,5],32,t=>mix(sqrt(.001),sqrt(.2),t)**2);
  });

  solid("lesson:seismic-waves",(k,{p:[f,period],r:[ratio],s})=>{
    const {box,rod,mark}=k;
    k.view(24,14,[240,126,0],399);
    const r=f*period, lag=atan2(.3*r,1-r*r)-atan(.3*r);
    const phase=tau*f*s.t/2,ground=8*sin(phase),roof=8*ratio*sin(phase-lag);
    const x=240+roof,seat=v=>204-(8+v*7.2),y=seat(period);
    box([240+ground,213,0],308,17,166,"slate");
    for(const dx of [-78,78])for(const z of [-42,42]){
      const b=[240+ground+dx,204,z],a=[x+dx,y,z];
      rod(b,a,12,"rubber");
      const layers=2+round(period);
      for(let j=0;j<=layers;j++){
        const c=lerp(a,b,j/layers);
        rod(c,[c[0],c[1]-1.3,z],14,j===0?"brass":"steel");
      }
    }
    box([x,y-3,0],205,6,126,"dark");
    const floorPoint=i=>[x,y-7-i*18,0];
    for(const dx of [-83,83])for(const z of [-50,50]){
      const pt=i=>[floorPoint(i)[0]+dx,floorPoint(i)[1],z];
      rod(pt(0),pt(8),4,"steel");
    }
    for(let i=0;i<8;i++){
      const [a,b]=floorPoint(i+.5);
      box([a,b,0],161,15,96,"glass");
      box(floorPoint(i+1),190,4,115,"ceramic");
      box([a,b,0],29,16,102,"slate");
    }
    rod([x,y-3,-8],[x,y-151,-8],5,"dark");
    // Grip the front bearing's upper shoe, not the measured roof motion.
    const shoe=v=>[318,seat(v)-3,72];
    rod([318,152,69],[318,204,69],2.2,"steel");
    rod([x+78,y-3,56],shoe(period),4.2,"chrome");
    box(shoe(period),27,9,16,"brass");
    box([318,y-3,81],20,3,3,"rubber");
    mark("地盤の振動台",[240+ground,215,77]);
    calibrate(k,"免震台の上板",1,period,.2,5,shoe);
    mark("屋上の測定点",floorPoint(8));
  });

  solid("lesson:shadow-pinhole",(k,{p:[object,screen],r:[m],s})=>{
    const {box,ball,rod,path,hoop,mark}=k;
    k.view(-12,16,[235,119,0],437);
    const a=46,b=431,x=a+(b-a)*object/(object+screen),h=min(41,61/m);
    rail(k,30,452);post(k,a,116+h);
    const portrait=(p,t)=>{
      const pos=(u,z)=>[p,116+u*t,z*t], H=abs(t);
      ball(pos(-.8,0),H*.19,"brass",H*.2,H*.18);
      rod(pos(-.55,0),pos(.13,0),H*.21,"red");
      for (const j of sides) {
        rod(pos(-.43,j*.12),pos(.04,j*.37),H*.08,"red");
        rod(pos(.06,j*.09),pos(.94,j*.24),H*.105,"blue");
      }
    };
    if(s.portrait) portrait(a,h);
    else {
      rod([a,116+h,0],[a,116-h*.47,0],8,"ceramic");
      rod([a,116-h*.47,0],[a,116-h*.68,0],1.3,"dark");
      ball([a,116-.8*h,0],4+.35*sin(9*s.t),"sun",.2*h,4);
    }
    for(const j of sides){
      box([x,116+40*j,0],1.3,76,110,"slate");
      box([x,116,28*j],1.3,4,52,"slate");
    }
    hoop([x,116,0],3.5,1.4,"brass",X);
    box([b,116,0],2,161,118,"haze");post(k,b,191);
    const hole=v=>a+(b-a)*v/(v+screen);
    rod([x,191,28],[x,200,28],4,"steel");
    box([x,198,31],16,13,10,"brass");
    box([x,198,37],2.2,13,2,"dark");
    // The picture normalizes p + q to the rail length; this carriage
    // controls p with q held, preserving the exact ratio on both rays.
    calibrate(k,"ピンホール台",0,object,.2,8,v=>[hole(v),198,37],46,t=>.2*40**t);
    for(const j of sides)path([[a,116+j*h,0],[x,116,0],[b,116-j*m*h,0]],1.2,"ray");
    if(s.portrait) {
      portrait(b-2,-m*h);
      mark("人物の頭部",[a,116-.8*h,0]);
      mark("倒立した人物像",[b-2,116+.8*m*h,0]);
      return;
    }
    box([b-1,116-.265*m*h,0],1.8,1.47*m*h,max(1.6,m*14),"ceramic");
    ball([b-1,116+.8*m*h,0],1.9,"sun",max(.85,.2*m*h),max(1.6,m*4));
    mark("ろうそくの芯",[a,116-h*.65,0]);
    mark("炎の倒立像",[b-1,116+.8*m*h,0]);
  });

  solid("lesson:rgb-color-mixing",(k,{p,r:[light],s})=>{
    const {box,ball,rod,hoop,mark}=k;
    k.view(13,10,[234,101,0],438);
    base(k,234,216,421,179);
    for(const x of [66,309])rod([x,-8,-50],[x,216,-50],5,"slate");
    rod([59,-8,57],[316,-8,57],5,"chrome");
    for(const x of [66,309])rod([x,-8,-50],[x,-8,57],4,"chrome");
    box([187,133,-42],232,162,12,"rubber");
    // Seven convex regions on the same matte screen. Each layer carries
    // the actual sum of the active RGB channels; lamp power changes colour
    // without changing the diameter of the illuminated area.
    const centers=[[161,112],[213,112],[187,155]],R=46;
    const disks=centers.map(([x,y])=>sample(48,u=>[x+R*cos(tau*u),y+R*sin(tau*u)]).slice(1));
    const clip=(poly,edge)=>{
      for(let i=0;i<edge.length;i++){
        const [x,y]=edge[i],[u,v]=edge[(i+1)%edge.length];
        const side=p=>(u-x)*(p[1]-y)-(v-y)*(p[0]-x);
        const out=[];
        for(let j=0;j<poly.length;j++){
          const a=poly[j],b=poly[(j+1)%poly.length],s=side(a),t=side(b);
          if(s>=0)out.push(a);
          if(s*t<0)out.push(lerp(a,b,s/(s-t)));
        }
        poly=out;
      }
      return poly;
    };
    for(const group of [[0],[1],[2],[0,1],[0,2],[1,2],[0,1,2]]){
      if(group.some(i=>!p[i]))continue;
      const spot=group.map(i=>disks[i]).reduce(clip);
      const color="#"+p.map((v,i)=>round(group.includes(i)?255*v/100:0).toString(16).padStart(2,"0")).join("");
      k.prism(spot,-35.4+.5*group.length,.24,color);
    }
    for(const [i,u] of p.entries()){
      const f=u/100,c=["additiveR","additiveG","additiveB"][i],j=[-1,1,0][i];
      const tip=[187+j*79,28,44],at=[187+j*26,j?112:155,-34];
      const top=[187+j*91,0,61];
      rod(top,tip,14,"dark",21);rod([top[0],-8,58],top,4,"brass");
      rod(lerp(top,tip,.9),tip,22,"steel");
      const color="#"+p.map((v,m)=>round(i===m?255*v/100:0).toString(16).padStart(2,"0")).join("");
      rod(lerp(top,tip,.97),lerp(top,tip,1.12),14*sqrt(f),color);
      // The student sees the backs of the lamp heads. A narrow
      // luminous rim signals their actual power even from this side.
      hoop(lerp(top,tip,.90),22,2.15,u?color:"slate",top.map((q,l)=>tip[l]-q));
      if(u>0){
        rod(tip,lerp(tip,at,.22),2+2*f,"haze",10);
        hoop(at,46,.75,c);
        for(let j=0;j<3;j++)ball(lerp(tip,at,.85*frac(s.t*1.17+j/3)),3*sqrt(f),c);
      }
      const cx=344+41*i,lever=v=>[cx,205-.6*v,31];
      box([cx,175,18],13,66,9,"slate");
      box([cx,205-30*f,24],10,60*f,5,c);
      box(lever(u),24,10,13,"steel");
      box([cx,lever(u)[1],39],19,4,3,i===2?"ray":c);
      for(let j=0;j<=4;j++)box([cx+12,205-15*j,20],6,1.3,2,"steel");
      calibrate(k,["赤のレバー","緑のレバー","青のレバー"][i],i,u,0,100,lever);
    }
    box([385,141,-11],126,148,56,"dark");
    dial(k,385,105,23,34,light/100,"sun");
    mark("投影が重なる部分",[187,132,-33]);
  });

  solid("lesson:fiber-optics",(k,{p:[km,radius],r:[pct],s})=>{
    const {box,ball,rod,path,coil,mark}=k;
    k.view(-25,15,[238,123,0],443);
    base(k);
    const turns=4+14*(km-1)/119,R=13+radius*.87;
    rod([172,154,-5],[172,154,51],46,"dark");
    coil([172,154,-5],[172,154,51],49,turns,1.65,"blue");
    for(const z of [-9,54])rod([172,154,z],[172,154,z+4],59,"slate");
    rod([172,154,58],[172,154,67],14,"brass");
    box([172,208,26],86,12,75,"rubber");
    box([74,170,0],66,86,65,"dark");
    rod([84,127,0],[84,100,0],9,"chrome");
    path([[84,100,0],[84,63,0],[131,63,0],[131,153,-6]],4,"blue");
    const elbow=sample(26,q=>[271+R*sin(q*PI/2),53+R*(1-cos(q*PI/2)),53]);
    const cable=[[173,106,54],[222,53,53],...elbow,[271+R,190,53],[394,190,53],[394,190,3]];
    path(cable,9,"glass");path(cable,2.55,"laser");
    for(let i=0;i<4;i++)ball(elbow[floor(frac(s.t*1.4+i*.25)*26)],3.6,"sun");
    const leaks=clamp(round(2.2*sqrt(30*exp(-radius/3))),0,8);
    for(let i=0;i<leaks;i++){
      const q=(i+.5)/leaks*PI/2,d=R+21+6*sin(s.t*3+i);
      rod([271+R*sin(q),53+R*(1-cos(q)),53],[271+d*sin(q),53+R-d*cos(q),53],1.45,"hot");
    }
    box([394,160,-20],95,106,51,"dark");
    dial(k,394,141,13,35,pct/100,"glow");
    rod([394,190,4],[394,190,17],7,"brass");
    mark("光ファイバーのリール",[171,154,62]);
    // The tangent point rides a slotted former. Keep the clamp on the
    // straight section so it never hides the light leaking from the bend.
    const slide=v=>[284+.87*v,151,65],S=slide(radius);
    rod([263,151,37],[365,151,37],3.4,"chrome");
    rod([263,151,37],[263,213,37],4.7,"slate");
    box([S[0],151,43],25,17,12,"steel");
    for(const j of sides)box([S[0]+j*11,151,56],5,19,21,"brass");
    box(S,26,6,4,"brass");
    calibrate(k,"曲げ半径ガイド",1,radius,1,80,slide);
    mark("透過光パワーメーター",[394,140,18]);
  });

  solid("lesson:human-eye",(k,{p:[distance,f],r:[image],s})=>{
    const {box,ball,rod,path,hoop,mark}=k;
    k.view(17,14,[222,116,0],427);
    base(k);
    const chart=v=>42+124*(1-log10(v/.1)/log10(80)),x=chart(distance),h=clamp(58*(.5/distance)**.35,16,80)*.49;
    const X0=245,retina=X0+150,focus=X0+75*image,y=103+h*image/(distance*100);
    k.stand(x,85,-6,213);
    box([x,103,-4],4,2.3*h,54,"ceramic");
    for(let i=-1;i<=1;i++)box([x+3,103+i*h*.64,-2],2,4,28,"dark");
    ball([315,103,0],93,"glass",86,86);
    box([315,197,0],78,34,57,"slate");
    hoop([233,103,0],29,6,"blue",X);
    ball([X0,103,0],26*clamp(1.9-f*65,.3,.9),"haze",35,34);
    for(let j=-1;j<=1;j++){
      const z=35*j,q=sqrt(1-(z/84)**2);
      path(sample(25,t=>[315+80*q*cos((t-.5)*2.12),103+76*q*sin((t-.5)*2.12),z]),2.2,"copper");
      const a=[x+4,103-h,0],b=[X0,103+15*j,0],c=[focus,y,0],d=[retina,103+15*j+(y-103-15*j)*2/image,0];
      path([a,b,d],1.5,"glow");
      if(image>2)rod(d,c,1.15,"uv");
      ball(d,2.2,"sun");
      const u=frac(s.t*.74+j/3);
      ball(u<.5?lerp(a,b,2*u):lerp(b,d,2*u-1),3,"ray");
    }
    ball([focus,y,0],4.5,abs(image-2)<.03?"glow":"uv");
    for(const z of [-17,7])rod([36,207,z],[173,207,z],2.8,"chrome");
    box([x,199,-5],29,13,37,"brass");
    // Closer spacing in metres at the near end bounds the error of
    // log-scale interpolation across all 791 object distances.
    calibrate(k,"視力表の移動台",0,distance,.1,8,v=>[chart(v),199,13],46,t=>mix(sqrt(.1),sqrt(8),t)**2);
    mark("調節する水晶体",[X0,103,32]);
    mark("網膜の受光部",[retina,104,0]);
  });

  solid("lesson:camera-exposure",(k,{p:[N,time],r:[exposure],s})=>{
    const {box,ball,rod,hoop,prism,path,mark}=k;
    k.view(14,12,[236,125,3],477);
    base(k,236,210,454,163);
    // Machined shoulders, leather grip, viewfinder, index on the time dial.
    box([119,142,-9],192,130,70,"dark");
    box([119,86,-9],192,21,72,"steel");
    box([119,202,-9],192,10,71,"chrome");
    box([43,148,25],37,102,27,"rubber");
    for(let i=0;i<5;i++)box([29+6*i,146,40],1.8,91,3,"slate");
    prism([[71,80],[92,53],[144,53],[165,80]],-4,58,"slate");
    box([118,52,-6],43,5,35,"steel");
    box([118,64,27],36,15,6,"dark");box([118,64,31],29,11,3,"blue");
    rod([47,76,-3],[47,65,-3],13,"slate");rod([47,65,-3],[47,62,-3],12,"chrome");
    // Tilt the top shutter dial toward the observer so that both ends
    // of its arc remain distinct even in a front view.
    const shutter=(v,r=19)=>{
      const a=4.36*(sqrt((v-.001)/1.999)-.5);
      return [188+r*sin(a),58-.8*r*cos(a),24-.6*r*cos(a)];
    };
    rod([188,75,1],[188,60,21],23,"dark");
    hoop([188,60,21],21,2,"chrome",[0,-.6,.8]);
    for(let j=0;j<=10;j++){
      const v=.001+1.999*(j/10)**2;
      rod(shutter(v,16),shutter(v,20),.95,"steel");
    }
    rod(shutter(time,0),shutter(time),2,"sun");
    ball(shutter(time),4,"brass");
    calibrate(k,"露光時間ダイヤル",1,time,.001,2,v=>shutter(v),46,t=>.001+1.999*t*t);
    ball([199,112,27],3.4,"red");ball([206,112,27],2,"mint");
    rod([120,141,21],[120,141,73],63,"slate");
    rod([120,141,38],[120,141,63],64,"rubber");
    for(const z of [33,41,60,72])hoop([120,141,z],63,1.7,z===72?"chrome":"steel");
    hoop([120,141,74],57,1.45,"brass");
    rod([120,141,73],[120,141,75],55,"rubber");
    const {r,blades,twist,angle,travel,mid,spans}=s;
    const at=(radius,a)=>[120+.835*radius*cos(a),141+.835*radius*sin(a)];
    for(let i=0;i<blades;i++){
      const a=tau*i/blades,b=a+tau/blades;
      prism([at(r,a),at(r,b),...sample(4,t=>at(63,b+twist+(a-b)*t))],76,1.4,i%2?"dark":"slate");
    }
    prism(Array.from({length:blades},(_,i)=>at(r,tau*i/blades)),75.6,.7,"blue");
    hoop([120,141,76],53.4,1.3,"steel");

    // Relief landscape behind the contact print, in the same 800 × 500
    // coordinates as the optical view. Depth separates the lake, rail and path.
    const X=u=>241+.265*u,H=v=>38+.265*v,Z=z=>z*.52;
    const print=(pts,z,c)=>prism(pts.map(([x,y])=>[X(x),H(y)]),Z(z),.68,c);
    const strip=(x,y,w,h,z,mat)=>box([X(x+w/2),H(y+h/2),Z(z)],.265*w,.265*h,.74,mat);
    const sun=(x,y,r,z,c)=>rod([X(x),H(y),Z(z)],[X(x),H(y),Z(z)+.5],.265*r,c);
    k.stand(347,147,-15,208);
    box([347,110,-11],228,163,13,"steel");box([347,104,-3],217,138,4,"dark");
    strip(0,0,800,500,0,exposure<.08?"dark":"blue");
    sun(546,119,42,1,"sun");
    print([[0,251],[0,115],[147,161],[263,131],[336,90],[433,161],[491,142],[539,171],[635,117],[800,159],[800,251]],3,"steel");
    print([[336,90],[391,125],[342,114],[305,125]],5,"ceramic");
    print([[0,125],[167,165],[256,155],[354,196],[506,219],[634,163],[716,167],[800,120],[800,257],[0,257]],6,"slate");
    print([[0,171],[165,211],[364,246],[522,244],[678,205],[800,179],[800,259],[0,259]],8,"mint");
    strip(0,246,800,112,10,"ray");
    for(let i=0;i<3;i++)strip(499+i*9,256+11*i,93-18*i,5,11,"sun");
    print([[625,245],[625,282],[600,282]],11.5,"chalk");
    print([[630,254],[649,282],[630,282]],11.5,"hot");
    strip(598,287,56,7,12,"dark");strip(0,355,800,145,10,"wood");
    for(let i=0;i<5;i++)strip(30+154*i,462,93,6,11,"ceramic");
    for(let i=0;i<8;i++)strip(65+97*i,306,11,59,12,"dark");
    for(const y of [311,342])strip(0,y,800,8,14,"copper");
    for(const dir of sides){
      const x=u=>dir<0?u:800-u*.67;
      print([[x(16),377],[x(39),213],[x(8),61],[x(44),58],[x(68),135],[x(216),34],[x(72),193],[x(58),323],[x(78),377]],16,"wood");
      print([[x(0),0],[x(269),0],[x(245),48],[x(151),68],[x(116),112],[x(74),116],[x(50),173],[x(0),185]],18,"copper");
      print([[x(0),0],[x(188),0],[x(149),47],[x(86),38],[x(64),87],[x(0),105]],20,"hot");
    }

    // One shutter interval. Clip the unwrapped path at the frame edges, so
    // crossing the boundary never draws a streak through the whole photograph.
    const x=mid,lo=-x,hi=800-x,pt=(p,z)=>[X(x+p[0]),H(438+p[1]),Z(z)];
    function stroke(points,r,c,z=28){
      let run=[];
      const end=()=>{if(run.length>1)path(run,r,c);run=[];};
      for(let i=1;i<points.length;i++){
        const a=points[i-1],b=points[i],dx=b[0]-a[0];
        if(max(a[0],b[0])<lo||min(a[0],b[0])>hi){end();continue;}
        const trim=p=>dx?lerp(a,b,(clamp(p[0],lo,hi)-a[0])/dx):p;
        if(!run.length)run.push(pt(trim(a),z));
        run.push(pt(trim(b),z));
        if(b[0]<lo||b[0]>hi)end();
      }
      end();
    }
    for(const [left,right] of spans){
      strip(left,482,right-left,5,18,"sun");
      if(travel>26){
        // A few fine exposure streaks leave the midpoint pose readable on
        // the relief. The photograph uses the full integrated colours.
        function streak(offset,y,r,mat){
          const l=clamp(left+offset,0,800),h=clamp(right+offset,0,800);
          if(h>l)rod([X(l),H(y),Z(22)],[X(h),H(y),Z(22)],.14,mat,r);
        }
        streak(25,241,.85,"haze");streak(21,251,.46,"smoke");
        streak(-7,278,.7,"haze");streak(-15,294,.42,"smoke");
        for(const i of sides){
          streak(i*64,356,.63,"smoke");
          streak(i*64,437,.86,"smoke");
        }
      }
    }
    const mat=travel>103?"smoke":"rubber";
    for(const u of [-64,64]){
      const wheel=a=>[u+41*cos(a),-41+41*sin(a)];
      if(u-41>lo&&u+41<hi)hoop(pt([u,-41],26),10.865,.92,mat);
      else stroke(sample(40,t=>wheel(t*tau)),.92,mat,26);
      if(travel<108){
        for(let j=0;j<2;j++)stroke([wheel(2*angle+j*PI/2),wheel(2*angle+j*PI/2+PI)],.36,"steel",25);
        const p=wheel(2*angle);
        if(p[0]>lo&&p[0]<hi)ball(pt(p,27),.9,"sun");
      }
    }
    const crank=[-4,-36],hip=[-23,-122];
    for(const [leg,z] of [[s.legB,27],[s.legA,30]]){
      stroke([hip,leg.knee],2.7,mat,z);
      stroke([leg.knee,leg.foot],1.5,travel>103?"haze":"ceramic",z);
      stroke([leg.foot,leg.pedal,crank],.94,mat,z);
    }
    stroke([[-64,-41],[-19,-91],[42,-98],[46,-85],crank,[-64,-41]],.88,travel>103?"haze":"sun");
    stroke([[-24,-113],crank],.85,mat);
    stroke([[64,-41],[38,-106],[64,-113]],.9,mat);
    stroke([hip,[12,-162]],4.5,travel>103?"smoke":"red",31);
    stroke([[12,-162],[32,-133],[63,-114]],1.8,travel>103?"haze":"ceramic",31);
    if(29>lo&&29<hi){
      ball(pt([29,-184],31),3.7,travel>103?"smoke":"brass",4.45,3.5);
      ball(pt([27,-196],31),5.5,travel>103?"haze":"ceramic",2.9,3.8);
      stroke([[11,-195],[28,-194],[45,-191]],.8,"red",34);
    }
    if(exposure<.08||exposure>1.4)strip(0,0,800,500,43,exposure<.08?"smoke":"haze");
    const ev=clamp(Math.log2(exposure/.65)/6+.5);
    rod([248,181,-2],[445,181,-2],1.45,"dark");ball([248+197*ev,181,0],4,"brass");
    // Equal angular increments on the lens correspond to equal stops.
    const iris=(v,R=61)=>{
      const a=1.03*PI*(Math.log(v/1.4)/Math.log(22/1.4)-.5);
      return [120+R*sin(a),141+R*cos(a),79];
    };
    for(const v of [1.4,2,2.8,4,5.6,8,11,16,22])rod(iris(v,56),iris(v,63),1.25,"steel");
    rod(iris(N,54),iris(N,67),3.5,"brass");
    ball(iris(N),5,"hot");
    calibrate(k,"絞りリング",0,N,1.4,22,v=>iris(v),36,t=>1.4*(22/1.4)**t);
    mark("動体の試し撮り",[438,49,7]);
  });

  solid("lesson:electrostatic-induction",(k,{p:[charge,d],s})=>{
    const {ball,beam,rod,hoop,mark}=k;
    k.view(-14,15,[223,123,0],404);
    base(k,226,217,379,135);
    const x=141,angle=max(.026,s.spr),tip=x+29+4.1*d;
    rod([x,217,0],[x,203,0],71,"dark");
    rod([x,205,0],[x,84,0],65,"glass");
    for(const y of [201,84])hoop([x,y,0],65,2.4,"chrome",Y);
    rod([x,81,0],[x,87,0],66,"steel");rod([x,73,0],[x,87,0],18,"rubber");
    rod([x,46,0],[x,118,0],5,"brass");ball([x,46,0],21,"brass");
    for(const j of sides)beam([x,118,0],[x+j*71*sin(angle),118+71*cos(angle),0],2.6,19,"brass");
    rod([tip,46,0],[tip+141,9,0],10,"slate");
    rod([tip+92,22,0],[tip+141,9,0],13,"rubber");
    for(let i=0;i<s.nq;i++)ball([tip+6+i*7,44-i*1.8,9],2.45,"ray");
    for(let i=0;i<s.nb;i++){
      const a=(i+1)*2.39;
      ball([x+14*sin(a),46+14*cos(a),15],3.1,"laser");
    }
    for(let j=0;j<16;j++){
      const q=(j+.5)/16,u=q+(1-q)*s.pe*.9,offset=(u-.55)*146,side=j%2?1:-1;
      const px=u<.22?x+10*cos(j*2.4):u<.55?x:x+offset*sin(angle*side);
      const py=u<.22?46+10*sin(j*2.4):u<.55?61+57*(u-.22)/.33:118+offset*cos(angle);
      ball([px+1.1*sin(s.t*7+j*1.7),py,u<.22?20:10],2.6,"ray");
    }
    for(let j=0;j<4;j++){
      const u=100+10*j,p=[tip+u,46-37*u/141,0];
      hoop(p,13,1.1,"slate",[141,-37,0]);
    }
    calibrate(k,"帯電棒の取っ手",1,d,1,30,v=>[x+144+4.1*v,16,12]);
    mark("誘導を受ける金属球",[x,46,20]);
    mark("検電器の金箔",[x+62*sin(angle),118+62*cos(angle),9]);
  });

  solid("lesson:electric-heating",(k,{p:[V,R],r:[power],s})=>{
    const {box,ball,rod,path,mark}=k;
    k.view(-18,16,[242,119,0],421);
    base(k);
    const T=s.T0,strength=clamp(log10(power)/log10(3000));
    box([104,147,0],126,132,95,"dark");
    dial(k,105,123,52,33,V/240,"sun");
    rod([82,178,44],[82,178,59],10,"red");rod([133,178,44],[133,178,59],10,"slate");
    tube(k,308,209,0,76,151,111);
    thermometer(k,362,183,0,162,T/100);
    // A sliding contact varies the active length of uniform resistance
    // wire. The supply dial reads the voltage rather than setting it.
    const brush=v=>[258+.44*v,37,20],tap=brush(R)[0];
    const winding=t=>[258+88*t,148+17*cos(14*tau*t),17*sin(14*tau*t)];
    path(sample(188,winding),2.4,"steel");
    path(sample(max(4,round(188*R/200)),u=>winding(u*R/200)),2.65,
      strength>.7?"laser":strength>.38?"hot":"copper");
    path([[258,165,0],[251,165,0],[251,25,-9],[184,25,-9],[168,184,61],[82,178,59]],2.7,"red");
    rod([251,37,20],[355,37,20],3,"steel");
    box(brush(R),17,13,15,"brass");
    path([[tap,37,20],[tap,93,20],[tap,119,0],winding(R/200)],2.1,"chrome");
    path([[251,37,20],[203,37,20],[189,168,77],[133,178,59]],2.7,"rubber");
    for(let i=0;T>=100&&i<round(2+16*strength);i++){
      const q=frac(i*.618+s.t*(.22+.57*strength)),a=2.4*i;
      ball([307+25*sin(a),146-47*q,23*cos(a)],1.4+q*2.5,T>97?"chalk":"haze");
    }
    calibrate(k,"電熱線の可動接点",1,R,1,200,brush);
    mark("水温計",[362,84,0]);
    mark("可変電圧源",[104,119,54]);
  });

  solid("lesson:household-circuit",(k,{p:[power,rating],r:[load],s})=>{
    const {box,ball,rod,mark}=k;
    k.view(-13,19,[235,117,0],433);
    base(k);
    const on=!s.tripped,over=load>100;
    box([96,120,0],89,183,73,"ceramic");
    box([96,85,38],64,74,6,"slate");
    const dy=on?-13:17;
    for(const x of [80,112])rod([x,85,40],[x,85+dy,63],5,"dark");
    rod([73,85+dy,63],[119,85+dy,63],7,on?"mint":"red");
    const ratingAt=(v,r=23)=>[96-r*cos(PI*v/40),161-r*sin(PI*v/40),53];
    dial(k,96,161,42,29,rating/40);
    rod([96,161,46],[96,161,51],9,"brass");
    rod(ratingAt(rating,6),ratingAt(rating),3,"hot");
    ball(ratingAt(rating),5,"brass");
    box([293,121,-19],283,179,24,"dark");
    rod([134,54,1],[422,54,1],3,over&&on?"laser":"red");
    rod([134,183,1],[422,183,1],3,"blue");
    for(let i=0;i<8;i++){
      const x=179+33*i,active=on&&s.nOn>i;
      rod([x,54,1],[x,181,1],1.65,"steel");
      box([x,118,7],26,56,17,"slate");
      rod([x,108,13],[x,108,20],8,"rubber");
      ball([x,108,20],5,active?"sun":"smoke");
      for(const j of sides)box([x+4*j,130,16],2.6,9,2,"rubber");
    }
    if(on)for(const side of [-1,1])for(let i=0;i<6;i++){
      const dx=side*sin(s.t*.6*tau)*min(19,power/230);
      ball([164+46*i+dx,side>0?54:183,3],3.1,"sun");
    }
    if(over&&s.t>1.2&&s.t<1.6)ball([96,85+dy,62],11,"sun");
    mark("ブレーカーのレバー",[96,85+dy,64]);
    calibrate(k,"定格電流のつまみ",1,rating,5,40,v=>ratingAt(v),35);
    mark("並列コンセント",[307,115,21]);
  });

  solid("lesson:rlc-resonance",(k,{p:[L,C],r:[f0],s})=>{
    const {box,ball,rod,path,coil,mark}=k;
    k.view(-19,21,[240,131,0],438);
    base(k,240,211,425,180);
    const sweep=clamp(s.t/7),q=10*2000**sweep/f0,response=1/hypot(1,4*(q-1/q));
    box([93,144,0],110,131,103,"slate");
    dial(k,93,125,54,40,sweep,"glow");
    for(const j of sides)rod([93+30*j,186,50],[93+30*j,186,62],9,j<0?"red":"rubber");
    // Move a ferrite core through a fixed winding. The rail is a
    // calibrated variable inductor, not a winding-count selector.
    const core=v=>[72+106*(v-1)/199,56,-3],end=core(L)[0];
    for(const x of [190,294])k.stand(x,74,-18,210);
    rod([end,56,-18],[end+117,56,-18],10.5,"rubber");
    rod([end-3,56,-18],[end+3,56,-18],14,"brass");
    rod([end,56,-8],core(L),5,"brass");ball(core(L),5.8,"sun");
    rod([71,79,-18],[71,69,-18],3.2,"chrome");
    rod([175,69,-18],[190,69,-18],2.5,"steel");
    rod([68,69,-18],[176,69,-18],2.4,"steel");
    for(let j=0;j<=5;j++)box([72+21.2*j,69,-13],1.5,3,8,"brass");
    for(const x of [190,294])k.hoop([x,56,-18],16,3,"steel",X);
    coil([189,56,-18],[295,56,-18],19,14,2.3,"copper");
    path([[63,186,62],[63,189,74],[160,189,74],[171,75,-18],[189,75,-18]],2.7,"red");
    // Expose the variable capacitor in section. The overlap of two
    // 76-unit plates, not the air gap, is proportional to capacitance.
    const grip=v=>[399,45+76*v/200,-2],upper=grip(C);
    box([399,156,-25],56,76,5,"copper");
    box([399,156,-18],55,76,6,"haze");
    box([399,upper[1]+35,-11],56,76,5,"blue");
    for(const x of [369,429])rod([x,35,-11],[x,199,-11],2.4,"slate");
    box(upper,63,10,14,"brass");
    for(let j=0;j<=5;j++)box([437,45+15.2*j,-11],10,2,3,"chrome");
    box([399,204,-17],64,14,72,"dark");
    path([[295,75,-18],[312,75,-18],[312,140,-18],[338,140,25]],2.5,"steel");
    path([[338,140,25],[366,140,25],[366,upper[1],25],[399,upper[1],25],upper],2.5,"steel");
    path([[399,194,-25],[399,207,41],[160,207,42],[123,186,62]],2.5,"rubber");
    rod([338,210,25],[338,161,25],18,"slate");
    rod([338,161,25],[338,135,25],16,"steel");
    ball([338,116,25],28,"glass",33,28);
    path([[332,139,25],[332,114,25],[344,114,25],[344,139,25]],1.2,"brass");
    ball([338,113,25],3+18*sqrt(response),"sun");
    calibrate(k,"可動鉄心",0,L,1,200,core);
    calibrate(k,"可動上極板",1,C,.1,200,grip);
    mark("共振の表示灯",[338,116,48]);
  });

  solid("lesson:compass-field",(k,{p:[B,angle],s})=>{
    const {box,ball,beam,rod,hoop,arrow,mark}=k;
    k.view(-4,53,[237,159,0],470);
    box([234,187,0],464,15,277,"wood");
    const dir=rad(angle),N=rad(s.nd),x=136;
    const P=(theta,r,y)=>[x+r*sin(theta),y,-r*cos(theta)];
    rod([x,179,0],[x,158,0],73,"dark");
    rod([x,158,0],[x,155,0],67,"ceramic");
    hoop([x,154,0],70,3,"brass",Y);
    for(let j=0;j<24;j++){
      const q=j*PI/12;
      rod(P(q,j%6?57:50,153),P(q,64,153),j%6?1:2,j?"slate":"red");
    }
    rod([x,150,0],P(N,53,150),6.5,"red",.65);
    rod([x,150,0],P(N,-53,150),6.5,"slate",.65);
    ball([x,150,0],6,"brass");rod([x,147,0],[x,137,0],68,"glass");
    const d=109-16*B/120,holder=v=>P(rad(v),-d,157);
    k.path(sample(40,t=>P((t-.5)*PI,-d,177)),2.2,"slate");
    for(let j=-6;j<=6;j++)rod(P(j*PI/12,2-d,177),P(j*PI/12,-7-d,177),1.4,"chrome");
    beam(P(dir,-d+19,169),P(dir,-d,169),19,19,B?"red":"slate");
    beam(P(dir,-d,169),P(dir,-d-19,169),19,19,B?"blue":"slate");
    beam(P(dir,-d-2,169),P(dir,-d+2,169),20,20,"chrome");
    ball(holder(angle),5,"brass");
    calibrate(k,"磁石の回転台",1,angle,-90,90,holder,36);
    // Keep the same scale for both applied fields. Centre the triangle
    // laterally so even a 120 µT east or west field stays on its panel.
    box([361,177,0],187,6,222,"dark");
    const q=1.17,dx=B*q*sin(dir),b=[361-dx/2,168,(36+B*cos(dir))*q/2],tip=[b[0],168,b[2]-36*q];
    for(let j=-4;j<=4;j++){
      const x=b[0]+j*30*q,z=b[2]+j*30*q;
      if(abs(x-361)<90)rod([x,173,-107],[x,173,107],.85,"slate");
      if(abs(z)<108)rod([271,173,z],[451,173,z],.85,"slate");
    }
    const end=[b[0]+dx,168,tip[2]-B*q*cos(dir)];
    arrow(b,tip,2.35,"glow");arrow(tip,end,2.35,"laser");
    arrow([b[0],161,b[2]],[end[0],161,end[2]],1.95,"sun");
    mark("方位磁針",P(N,47,150));
    mark("合成磁場の向き",[b[0]+dx*.54,161,mix(b[2],end[2],.54)]);
  });

  solid("lesson:electromagnet",(k,{p:[turns,current],r:[B],s})=>{
    const {box,ball,rod,path,hoop,mark}=k;
    k.view(19,15,[229,125,0],399);
    base(k,228,216,388,142);
    k.stand(75,33,0,215);
    rod([75,34,0],[183,34,0],4,"chrome");
    rod([183,19,0],[183,132,0],14,"steel");
    rod([183,19,0],[183,25,0],21,"slate");
    // The taps use a compressed winding diagram. The clip follows
    // the active length, while the number of turns is still read in full.
    const tapY=v=>45+68*v/800,grip=v=>[219,tapY(v),28];
    const helix=u=>[183+21*cos(16*tau*u),45+68*u,21*sin(16*tau*u)];
    path(sample(224,helix),1.84,"steel");
    path(sample(max(4,round(224*turns/800)),t=>helix(t*turns/800)),2.15,"copper");
    rod([219,39,28],[219,120,28],2.7,"steel");
    rod([183,tapY(turns),0],[219,tapY(turns),28],3.5,"brass");
    hoop([183,tapY(turns),0],24,2,"brass",Y);
    box(grip(turns),14,10,12,"brass");
    box([356,159,0],113,111,86,"slate");
    dial(k,356,145,48,35,current/5,"glow");
    for(const j of sides)rod([356+27*j,192,43],[356+27*j,192,55],7,j<0?"red":"rubber");
    const A=helix(0);
    path([A,[211,45,17],[247,45,17],[306,192,52],[329,192,52]],2.4,"red");
    path([[219,120,28],[244,120,28],[268,204,52],[383,204,52],[383,192,52]],2.4,"rubber");
    ball(lerp([306,192,52],[247,45,21],frac(s.t*(.34+.41*current))),3.5,"sun");
    const n=clamp(round(B/12.6),0,24);
    for(let i=0;i<24;i++){
      const hanging=i<n,j=i%3-1,l=floor(i/3);
      const u=hanging?183+10*j+1.15*sin(2*s.t+i):99+21*l,v=hanging?132+8.7*l:214;
      const at=(x,y)=>hanging?[u+x+.2*y*j,v+y,7*j]:[u+x,v,37+j*14+y];
      path([at(-3,10),at(-3,1),at(0,-1),at(3,1),at(3,10),at(0,12),at(-1,9),at(-1,3)],.95,"chrome");
    }
    calibrate(k,"巻き数調整タップ",0,turns,10,800,grip);
    mark("ゼムクリップ",n?[183,137,6]:[110,213,43]);
    mark("コイル電流計",[356,145,51]);
  });

  solid("lesson:cathode-ray-em",(k,{p:[voltage,B],r:[radius],s})=>{
    const {box,ball,rod,path,hoop,mark}=k;
    k.view(-19,12,[226,119,0],447);
    base(k,233,223,435,185);
    const x=176,y=116,R=69,r=radius*R/8.5,Y0=y+.86*R;
    for(const z of [-50,50]){
      hoop([x,y,z],100,6,"copper");
      for(const q of [-4,4])hoop([x,y,z+q],100,2.1,"brass");
      box([x,213,z],59,18,25,"slate");
    }
    ball([x,y,0],R,"glass");rod([x,y+R-4,0],[x,222,0],20,"dark");
    rod([x-26,Y0,0],[x,Y0,0],7,"steel");
    const at=a=>[x+sin(a)*r,Y0-r+r*cos(a),0],track=[];
    for(let i=0;i<=200;i++){
      const p=at(tau*i/200);
      if(radius>7.8 && hypot(p[0]-x,p[1]-y)>(2*7.8/8.5-.86)*R)break;
      track.push(p);
    }
    path(track,1.55,"glow");
    if(track.length>1){
      const phi=1.6*B*s.t,span=tau*(track.length-1)/200;
      for(let j=0;j<5;j++)ball(at((phi+j*span/5)%span),2.5,"glow");
      if(track.length<201&&phi>span)ball(track.at(-1),4,"sun");
    }
    box([374,129,0],139,179,96,"dark");
    dial(k,348,84,51,36,voltage/450,"sun");dial(k,348,174,51,36,B/5,"ray");
    const drive=(y,a)=>[414,y+29-58*a,63];
    for(const [j,y,a,c] of [[0,84,(voltage-20)/430,"sun"],[1,174,(B-.2)/4.8,"ray"]]){
      box([414,y,50],35,78,6,"slate");
      box([414,y,54],7,65,6,"rubber");
      for(let i=-3;i<=3;i++)box([401,y+i*9.66,56],7,1.2,2,"steel");
      box(drive(y,a),23,9,14,"chrome");
      box([414,y+29-58*a,71],20,3,2,c);
      const lo=j?.2:20,hi=j?5:450;
      calibrate(k,j?"磁場用電源レバー":"加速電圧レバー",j,j?B:voltage,lo,hi,(_,f)=>drive(y,f));
    }
    path([[x+9,213,49],[295,216,49],[366,208,40]],3,"red");
    mark("電子銃",[x-8,Y0,1]);
    mark("ヘルムホルツコイル",[x,y-99,50]);
  });

  solid("lesson:spectroscopy",(k,{p:[energy,intensity],r:[nm],s})=>{
    const {box,ball,rod,path,mark}=k;
    k.view(-24,13,[231,127,0],419);
    rail(k);
    const visible=nm>=380&&nm<=780,c=visible?waveColor(nm):"smoke",time=frac(s.t/2.4);
    post(k,71,157);rod([71,69,0],[71,153,0],11,"glass");
    for(const y of [58,151])rod([71,y,0],[71,y+15,0],13,"steel");
    rod([71,76,0],[71,147,0],8*sqrt(intensity),c);
    post(k,157,163);
    box([157,110,0],5,104,86,"glass");
    for(let z=-36;z<=36;z+=6)rod([157,63,z],[157,157,z],.82,"steel");
    post(k,396,154);box([395,109,0],9,107,175,"dark");
    const z=77*(nm-650)/450;
    if(visible){
      path([[71,109,0],[157,109,0],[391,109,z]],1.7*sqrt(intensity),c);
      rod([389,69,z],[389,151,z],3.1*sqrt(intensity),c);
    }
    const x=278,y=110-14*energy;
    k.stand(x,40,-57,199);
    for(const h of [y,110])rod([238,h,-54],[318,h,-54],2,"brass");
    const current=mix(y,110,clamp(4*(time-.5)));
    ball([x,current,-52],5,"ray");
    if(time>.6)path(sample(34,u=>[x+113*(time-.6)+36*u,(110+y)/2+5*sin(4*PI*u),-51]),1.25,c);
    mark("放電管光源",[71,110,8]);
    mark("回折格子",[157,97,36]);
    const level=v=>[314,110-14*v,-50];
    rod([314,29,-54],[314,104,-54],1.8,"steel");
    for(let j=1;j<=5;j++)box([321,110-14*j,-54],8,1.8,2,"slate");
    box(level(energy),15,8,10,"brass");
    calibrate(k,"上準位カーソル",0,energy,1.2,5.4,level);
  });

  solid("lesson:solar-cell",(k,{p:[sun,area],r:[watts],s})=>{
    const {box,ball,rod,arrow,mark}=k;
    k.view(-16,36,[228,115,0],440);
    box([240,219,0],455,12,223,"wood");
    box([269,168,0],285,91,159,"ceramic");
    box([221,176,82],43,77,7,"wood");
    for(const x of [159,281])box([x,166,82],42,48,7,"blue");
    const pitch=.59,C=cos(pitch),S=sin(pitch);
    for(const j of sides)box([269,91,48*j],310,9,117,"wood",0,0,j*pitch);
    rod([113,57,0],[425,57,0],5,"copper");
    // Each 1 m² strip has four cells along the slope. Retain the
    // fractional width of the final strip on the deployment rail.
    const roof=(x,u,n)=>[x,91+u*S-n*C,48+u*C+n*S];
    const areaEdge=v=>126+57*v/4,width=areaEdge(area)-126;
    for(let j=0;j<4;j++)box(roof(269,27*j-40.5,6),289,3,4,"slate",0,0,pitch);
    box(roof(126+width/2,0,9),width,3,106,"steel",0,0,pitch);
    for(let i=0;i<Math.ceil(area);i++){
      const part=min(1,area-i),x=areaEdge(i+part/2);
      box(roof(x,0,11),13*part,1.5,103,"blue",0,0,pitch);
    }
    const end=areaEdge(area),tab=v=>roof(areaEdge(v)+6,46,17);
    for(const u of [-26,0,26])rod(roof(126,u,12),roof(end,u,12),.76,"chrome");
    rod(roof(119,-54,12),roof(119,54,12),5.3,"slate");
    rod(roof(end+6,-54,12),roof(end+6,54,12),4.4,"brass");
    box(tab(area),11,10,22,"dark",0,0,pitch);
    rod(roof(end+6,38,22),roof(end+6,54,22),2.7,"sun");
    for(let j=0;j<=20;j++)box(roof(areaEdge(j),56,7),j%5?1:2,3,j%5?3:7,"ceramic",0,0,pitch);
    box([365,171,86],76,77,19,"slate");
    dial(k,365,166,101,32,watts/5040,"sun");
    ball([45,28,13],28,"sun");
    // Move the cloud bank across the sun. The highlighted edge remains
    // available even at full irradiance, when the sky is clear above it.
    const cloud=v=>[45,40+65*(v-100)/1100,43];
    const edge=cloud(sun);
    for(let i=-1;i<=1;i++){
      const r=19+(i===0?5:0);
      ball([45+20*i,edge[1]+abs(i)*5,43],r,"smoke",r*.82,14);
    }
    const lit=min(20,width*.5);
    for(const j of [-1,0,1])arrow([65,21+j*10,24+j*10],roof(126+lit,-13.5+27*j,14),1.8*sqrt(sun/1200),"sun");
    calibrate(k,"日差しを遮る雲",0,sun,100,1200,cloud);
    calibrate(k,"パネルを広げる",1,area,.05,20,tab);
    mark("発電電力計",[365,166,103]);
  });

  solid("lesson:satellite-orbit",(k,{p:[,speed,hA,hB],s:{mode,pos,trail,angA,angB}})=>{
    const {box,ball,rod,path,hoop,arrow,mark}=k;
    k.view(9,13,[235,127,0],392);
    const launch=mode==="cannon",R=6371,R0=7371,gm=398600;
    // One Earth-centred length scale spans both satellite tracks. If
    // the scale followed the outer orbit its handle would never move.
    const scale=launch?min(.013,103/max(abs(pos.y),1),205/max(abs(pos.x),1)):115/(R+36000);
    const center=[236,119,0],pt=(x,y,z=0)=>[236+x*scale,119-y*scale,z];
    ball(center,R*scale,"blue");
    const earth=R*scale;
    const globe=([lon,lat])=>{
      const a=rad(lon-37),b=rad(lat),r=earth*1.007;
      return [236+r*cos(b)*sin(a),119-r*sin(b),r*cos(b)*cos(a)];
    };
    for(const lat of [-60,-30,0,30,60]){
      const a=rad(lat);
      hoop([236,119-earth*sin(a),0],earth*cos(a),max(.11,earth*.006),"haze",Y);
    }
    for(let j=0;j<6;j++){
      const a=j*PI/6;
      hoop(center,earth*1.002,max(.12,earth*.005),"glass",[sin(a),0,cos(a)]);
    }
    const coasts=[
      [[-17,15],[-7,34],[9,37],[31,31],[44,11],[51,11],[42,-2],[39,-21],[31,-33],[18,-35],[12,-20],[9,2],[0,6],[-11,5],[-17,15]],
      [[-9,36],[-10,44],[1,47],[9,55],[5,60],[20,71],[42,66],[80,74],[129,71],[162,61],[145,47],[120,31],[106,9],[95,20],[86,20],[76,8],[67,24],[55,27],[49,15],[41,12],[34,33],[26,40],[15,45],[10,39],[-9,36]],
      [[-80,8],[-62,10],[-35,-6],[-47,-23],[-65,-51],[-72,-55],[-74,-21],[-81,-6],[-80,8]],
      [[-165,65],[-146,71],[-106,74],[-62,61],[-75,43],[-83,29],[-98,21],[-81,9],[-105,18],[-125,38],[-124,52],[-149,59],[-165,65]],
      [[114,-19],[134,-12],[145,-15],[154,-27],[141,-38],[131,-33],[115,-35],[114,-19]]
    ];
    for(const edge of coasts){
      const pts=[];
      for(let j=1;j<edge.length;j++)for(let i=0;i<4;i++)pts.push(globe(lerp(edge[j-1],edge[j],i/4)));
      pts.push(globe(edge[0]));
      path(pts,max(.36,earth*.02),"mint");
    }
    if(launch){
      const m=R0*speed**2/gm,track=[];
      for(let j=0;j<=144&&m>=.004;j++){
        const a=tau*j/144,r=R0*m/(1+(m-1)*cos(a));
        if(r<R||r*scale>230)break;
        const p=pt(r*sin(a),r*cos(a));
        if(p[1]<5||p[1]>237)break;
        track.push(p);
      }
      path(track,1.55,"haze");
      if(trail.length>1)path(sample(min(120,trail.length-1),u=>pt(...trail[round((trail.length-1)*u)])),1.6,"sun");
      const start=pt(0,R0),now=pt(pos.x,pos.y);
      rod(pt(0,R*.99),start,8,"slate",3);
      rod(lerp(start,[start[0]+15,start[1],0],.18),[start[0]+20,start[1],0],3.4,"steel");
      ball(now,5.6,pos.done?"hot":"sun");
      if(!pos.done)arrow(now,[now[0]+pos.vx*3.6,now[1]-pos.vy*3.6,0],1.4,"glow");
      const setting=v=>[start[0]+23+10*v,start[1]-10,5];
      rod(setting(0),setting(12),1.5,"steel");
      rod([start[0]+19,start[1],0],setting(0),2,"steel");
      for(let j=0;j<=12;j++){
        const p=setting(j);
        rod(p,[p[0],p[1]-(j%3?3:7),5],.95,"brass");
      }
      rod(setting(0),setting(speed),2.25,"hot");
      box(setting(speed),8,11,9,"brass");
      calibrate(k,"砲口初速目盛り",1,speed,0,12,setting);
      if(!pos.done&&hypot(now[0]-start[0],now[1]-start[1])>12)mark("飛翔体",now);
    }else{
      for(const [i,h,a] of [[0,hA,angA],[1,hB,angB]]){
        const z=R+h,p=pt(z*cos(a),z*sin(a)),c=i?"sun":"glow";
        hoop(center,z*scale,.88,c);
        box(p,6,6,10,"steel",-a);
        for(const j of sides){
          const b=[p[0],p[1],j*14];
          rod(p,b,.8,"brass");box(b,6,2,13,"slate",-a);
        }
        const v=4*sqrt(gm/z);
        arrow(p,[p[0]-v*sin(a),p[1]-v*cos(a),0],1.25,c);
        const rim=v=>[236+(i?-1:1)*(R+v)*scale,119,0];
        // Keep the two short radial tabs outside the Earth switch,
        // even when both orbits are only 200 km above the surface.
        const tab=v=>[rim(v)[0]+(i?-24:24),119,4];
        box(tab(h),8,13,8,c);
        rod(tab(h),rim(h),1.8,"steel");
        ball(rim(h),3,c);
        calibrate(k,i?"衛星 B の軌道":"衛星 A の軌道",i+2,h,200,36000,tab);
      }
    }
    k.choose("軌道切り替え",[236,119,R*scale],0);
  });

  solid("lesson:sound-interference",(k,{p:[,d,lateral,L],r:[lambda,,,,,db],s:{sgn,ph}})=>{
    const {box,rod,path,mark}=k;
    k.view(-17,38,[216,140,0],435);
    base(k,213,200,392,282);
    const unit=52,micX=91+unit*L,micZ=unit*lateral;
    rod([micX,194,-121],[micX,194,121],4,"chrome");
    rod([77,195,-82],[77,195,82],3.5,"chrome");
    for(let j=-5;j<=5;j++)box([micX+8,195,j*20.8],9,2,1.8,"brass");
    mic(k,micX,143,micZ,195);
    for(const j of sides){
      const z=.5*unit*d*j,phase=frac(ph+(j>0&&sgn<0?.5:0));
      box([77,174,z],17,53,17,"slate");
      speaker(k,85,143,z,8,cos(tau*phase));
      const source=[91,143,z],target=[micX,143,micZ],c=j<0?"sun":"ray";
      rod(source,target,.87,c);
      for(let l=0;l<12;l++){
        const v=(l+phase)*unit*lambda;
        if(v>L*unit+16)break;
        path(sample(24,t=>{
          const q=(t-.5)*min(1.5,2*asin(min(1,(119-abs(z))/max(1,v))));
          return [91+v*cos(q),143,z+v*sin(q)];
        }),.87,c);
      }
      if(j<0){
        box([77,186,z],26,10,17,"brass");
        calibrate(k,"スピーカー間隔",1,d,.4,2.4,v=>[77,186,-.5*unit*v]);
      }else{
        box([78,182,103],39,32,18,"slate");
        for(const i of sides){
          path([[77,174+i*6,z],[59+i*5,188,z],[59+i*5,188,84],[78+i*10,182,94]],2,i<0?"red":"rubber");
          rod([78+i*10,182,111],[78+i*10,182,120],5,i*sgn<0?"red":"rubber");
        }
        k.choose("B の逆接続",[78,182,113],4);
      }
    }
    box([391,148,-8],74,101,61,"slate");
    dial(k,391,138,26,32,(db-20)/60,"sun");
    path([[micX,180,micZ],[micX,190,micZ],[349,190,micZ],[360,177,-6]],2,"dark");
    calibrate(k,"レール上のマイク",2,lateral,-2.2,2.2,v=>[micX,143,unit*v]);
  });

  solid("lesson:sound-vacuum",(k,{p:[pressure,,distance],r:[,,v,I,db],t,s:{P,ring,hit,nMol,state}})=>{
    const {box,ball,rod,path,hoop,mark}=k;
    k.view(17,17,[232,127,0],435);
    base(k,247,214,455,180);
    const x=194,receiver=x+130*distance,p=P/120;
    rod([x,200,0],[x,213,0],83,"slate");
    k.lathe([x,200,0],[[67,0],...sample(16,u=>[67*cos(PI*u/2),100+67*sin(PI*u/2)])],"glass");
    rod([x,35,0],[x,27,0],7,"chrome");ball([x,26,0],9,"glass");
    hoop([x,197,0],68,3,"rubber",Y);
    rod([x,198,-22],[x,87,-22],5,"steel");
    rod([x-9,116,-29],[x-9,116,2],28,"brass");
    ball([x-9,116,2],26,"brass",26,15);
    ball([x-9,116,18],4,"slate");
    box([x+11,183,0],36,23,28,"dark");
    const hammer=[x+36-12*hit,117,3];
    rod([x+16,176,0],hammer,2.3,"steel");ball(hammer,7,"chrome");
    for(let i=0;i<round(nMol/7);i++){
      const a=2.4*i+.1*t;
      ball([x+53*cos(a),147+32*sin(i*1.15+t)+8*cos(t*2+i),52*sin(a)],2.6,"ray");
    }
    box([77,160,0],79,104,77,"slate");
    dial(k,77,139,44,28,p,"glow");
    path([[105,176,0],[121,176,0],[124,205,0],[162,205,0]],6,"chrome");
    box([122,176,4],8,29,13,state==="pump"?"mint":state==="vent"?"blue":"red",state==="pump"?PI/2:0);
    // A metering valve sets the equilibrium pressure; the gauge reports
    // the live pressure. During pump-down the original slider is moving.
    const vent=v=>[77,97-62*(v-.02)/101.28,26],cap=vent(pressure);
    rod([77,108,26],cap,3.6,"brass");
    rod([77,109,26],[77,97,26],8,"steel");
    for(const j of sides){
      rod([77+20*j,108,26],[77+20*j,31,26],2.1,"slate");
      rod([77+20*j,106,26],[77+20*j,102,26],5,"chrome");
    }
    for(let j=0;j<=5;j++)box([99,97-12.4*j,28],9,1.8,3,"ceramic");
    rod([55,cap[1],26],[99,cap[1],26],4.1,"brass");
    box(cap,27,13,14,"red");
    // The shortest spacing puts the microphone just outside the glass.
    // Support it on a slim rail above the bell's flange.
    rod([269,190,0],[464,190,0],3.4,"chrome");
    rod([463,190,0],[463,213,0],4,"slate");
    for(let j=0;j<=7;j++)box([x+78+26*j,187,4],2,4,7,"brass");
    box([receiver,190,0],16,12,21,"brass");
    rod([receiver,185,0],[receiver,130,0],3.6,"chrome");
    rod([receiver,146,0],[receiver,119,0],9,"slate");
    ball([receiver,115,0],10,"steel",15,10);
    for(const a of [-6,0,6])hoop([receiver,115+a,0],9,1,"dark",Y);
    if(ring&&I>.003)for(let j=0;j<4;j++){
      const d=74+(j+frac(70*t/(34*v/343)))*34*v/343;
      if(x+d<receiver)hoop([x+d,116,0],d*.24,2.1*sqrt(I),"ray",X);
    }
    mark("電鈴のハンマー",hammer);
    if(state==="pump"&&pressure>.02||state==="vent"&&pressure<101.3)mark("排気ポンプ",[77,142,37]);
    else calibrate(k,"吸気調整弁",0,pressure,.02,101.3,vent);
    calibrate(k,"容器外のマイク",2,distance,.6,2,v=>[x+130*v,115,0]);
  });

  solid("lesson:apparent-depth",(k,{p:[,depth,angle,n],t,s:{coin,a1,a2,tir}})=>{
    const {box,ball,rod,path,mark}=k;
    k.view(15,13,[221,120,0],434);
    base(k,229,220,411,162);
    box([229,168,0],397,103,121,"water");
    for(const j of sides){
      box([229+j*200,158,0],4,125,128,"glass");
      box([229,158,j*62],404,125,4,"glass");
      rod([26,97,62*j],[430,97,62*j],2.1,"steel");
    }
    // Keep the interface crossing fixed while changing the angle. Size
    // for the deepest target before placing the object so that every
    // height, even at grazing incidence, has a separate physical stop.
    const sign=coin?1:-1,slope=tir?2:tan(a1),unit=min(3,160/max(.1,30*slope));
    const P=[222,116,0],object=v=>[P[0]-v*unit*slope,116+sign*v*unit,0];
    const eye=a=>[P[0]+95*sin(a),116-sign*95*cos(a),0];
    const O=object(depth),ox=O[0],E=eye(a2);
    // Offset the brass tab from the optical axis. The eye still sits
    // on the measured ray. Seen exactly side-on, the perspective
    // projection of the original 0° end folded back over the first stops.
    const seat=v=>[...eye(rad(v)).slice(0,2),-16],handle=v=>seat(v+12.5);
    path(sample(31,t=>seat(77.5*t)),1.3,"steel");
    rod(E,seat(angle),2,"steel");
    path(sample(5,u=>seat(angle+12.5*u)),3.2,"brass");
    ball(handle(angle),5.6,"brass");
    if(coin)rod(O,[ox,218,0],2.1,"brass");
    else path([[ox,O[1]-19,0],[ox,O[1]-19,-48],[ox,216,-48]],2.5,"steel");
    if(coin)rod([ox,O[1]+3,0],O,16,"brass");
    else{
      ball(O,10,"sun");rod([ox,O[1]-20,0],[ox,O[1]-8,0],6,"slate");
    }
    ball(E,12,"ceramic");ball(lerp(E,P,.096),6,"dark");
    if(tir)path([[2*P[0]-E[0],E[1],0],P,E],1.6,"ray");
    else{
      path([O,P,E],1.7,"glow");
      const d=depth*unit*(coin?1/n:n)*(cos(a2)/cos(a1))**3;
      const v=min(d,101,(P[0]-29)/max(.001,tan(a2)));
      const I=[P[0]-v*tan(a2),116+sign*v,0];
      for(let j=0;j<10;j++)rod(lerp(P,I,j/10),lerp(P,I,(j+.65)/10),1.25,"sun");
      if(v===d){
        ball(I,coin?14:8,"haze",coin?3:9,coin?14:8);
        mark("逆延長で求めた虚像",I);
      }
      for(const [a,b,m] of [[O,P,coin?n:1],[P,E,coin?1:n]])ball(lerp(a,b,frac(t/m)),2.9,"sun");
    }
    calibrate(k,coin?"水中の硬貨":"水面上の光源",1,depth,4,30,object);
    calibrate(k,coin?"空気中の観察点":"水中の観察点",2,angle,0,65,handle,26);
  });

  solid("lesson:plane-mirror",(k,{p:[d,h,top,bot,theta],s:{imgs,Lm,curV,O,headOK,footOK}})=>{
    const {box,ball,beam,rod,path,hoop,mark}=k;
    k.view(26,24,[228,129,4],483);
    base(k,145,215,270,87);
    const x=142,y=215,H=.81*h,eye=y-.8985*H,yt=y-.81*top,yb=y-.81*bot;
    for(const j of sides){
      const u=x+j*.75*d,m=j<0?"brass":"haze",cloth=j<0?"mint":"haze";
      ball([u,eye,0],H*.079,m,.1015*H,H*.084);
      ball([u-j*.065*H,eye,.04*H],2.5,j<0?"dark":"haze");
      rod([u,y-.5*H,0],[u,y-.808*H,0],.07*H,cloth,.097*H);
      for(const i of sides){
        rod([u,y-.5*H,i*.047*H],[u,y-7,i*.077*H],H*.04,j<0?"slate":"haze");
        rod([u,y-.77*H,i*.1*H],[u-j*6,y-.47*H,i*.135*H],.03*H,m);
        ball([u-j*4,y-4,i*.077*H],.065*H,j<0?"dark":"haze",4,5);
      }
      rod([x,y,j*31],[x,min(yt,yb)-5,j*31],2,"steel");
      const edge=v=>[x+j*7,y-.81*v,-j*38];
      box([x,j<0?yt:yb,0],8,5,77,"brass");
      box(edge(j<0?top:bot),16,11,12,j<0?"mint":"blue");
      calibrate(k,j<0?"姿見の上端":"姿見の下端",j<0?2:3,j<0?top:bot,j<0?80:0,j<0?220:140,edge);
    }
    if(yt<yb)box([x,(yt+yb)/2,0],4,yb-yt,61,"haze");
    const u=x-.75*d;
    for(const [a,ok] of [[y-H,headOK],[y,footOK]]){
      const M=[x,(eye+a)/2,7],E=[u,eye,7];
      rod(E,M,1.12,ok?"sun":"laser");
      if(ok){
        rod([u,a,7],M,1.12,"sun");
        rod(M,[2*x-u,a,7],1,"smoke");
      }
    }
    const b=rad(theta/2),v=76/Lm;
    const A=({x,y},h=166)=>[365+v*(x*sin(b)-y*cos(b)),h,v*(x*cos(b)+y*sin(b))];
    rod([365,223,0],[365,209,0],90,"dark");
    hoop([365,208,0],81,1.5,"steel",Y);
    for(const a of [0,2*b]){
      const end={x:Lm*cos(a),y:Lm*sin(a)};
      beam([365,170,0],A(end,170),75,4,"haze");
      rod([365,132,0],A(end,132),2,"steel");
      rod(A(end,130),A(end,208),2,"chrome");
    }
    rod([365,208,0],[365,128,0],4,"brass");
    for(const [i,{p,M}] of [{p:O,M:[1,0,0,1]},...imgs].entries()){
      const P=A(p),arm=A({x:p.x+M[0]*13,y:p.y+M[2]*13},156);
      rod(A(p,207),A(p,149),2.2,i?"smoke":"brass");
      rod(A(p,156),arm,5,i?"haze":"hot");
      ball(P,4.4,i?"haze":"mint");
    }
    if(curV){
      const rays=curV.path.map(p=>A(p));
      path(rays,1.45,"glow");ball(rays[rays.length-1],6,"ceramic");
    }
    const grip=v=>[365+76*sin(rad(v)/2),132,76*cos(rad(v)/2)];
    ball(grip(theta),6.7,"brass");
    calibrate(k,"合わせ鏡の開閉部",4,theta,30,180,grip,30);
    mark("鏡の間の実物",A(O));
  });

  solid("lesson:brewster-angle",(k,{p:[theta,,axis],t,s:{R,Iout,tt}})=>{
    const {box,ball,rod,path,hoop,mark}=k;
    k.view(25,20,[232,121,0],432);
    const i=rad(theta),p=rad(axis),O=[227,151,0],D=l=>[227+l*sin(i),151-abs(l)*cos(i),0];
    const E=D(-145),F=D(-100),A=D(76),B=D(136),T=[227+64*tan(tt),215,0];
    base(k,227,216,382,130);
    box([227,184,0],352,66,105,"glass");
    for(const j of sides)rod([51,151,j*52],[403,151,j*52],1.3,"steel");
    rod(O,[227,48,0],.95,"smoke");
    emitter(k,E,F);
    const source=v=>[227-123*sin(rad(v)),151-123*cos(rad(v)),9];
    path(sample(25,t=>[...source(10+75*t).slice(0,2),-40]),1.45,"steel");
    for(let j=10;j<=85;j+=5){
      const a=rad(j),at=d=>[227-d*sin(a),151-d*cos(a),-40];
      rod(at(123),at(j%10?127:131),1.15,"brass");
    }
    k.ball(source(theta),5,"brass");
    const u=min(18,60*cos(i));
    hoop(A,u,2.2,"slate",[sin(i),-cos(i),0]);
    rod(D(75),D(77),u,"haze");
    const axisPt=j=>[A[0]+j*u*cos(i)*sin(p),A[1]+j*u*sin(i)*sin(p),j*u*cos(p)];
    rod(axisPt(-1),axisPt(1),1.7,"brass");
    // Extend the upper end of the transmission axis. This half turn
    // stays above the glass even for nearly grazing incidence.
    const arm=(v,r=34)=>[A[0]-r*cos(i)*sin(rad(v)),A[1]-r*sin(i)*sin(rad(v)),-r*cos(rad(v))];
    const bracket=v=>arm(v).map((x,j)=>x+4*[sin(i),-cos(i),0][j]);
    path(sample(32,q=>bracket(180*q)),1.4,"chrome");
    for(let v=0;v<=180;v+=30)rod(arm(v,31),arm(v,37),1.2,"steel");
    rod(axisPt(-1),arm(axis),2,"brass");
    ball(arm(axis),5.8,"sun");
    const detector=min(12,112*cos(i));
    rod(B,D(151),detector,"dark",min(15,124*cos(i)));
    rod(D(133),B,.84*detector,Iout>.00003?"sun":"steel");
    // The witness lamp follows transmitted power, including extinction.
    const lamp=D(146);lamp[2]=detector;
    ball(lamp,2.2+4*sqrt(Iout),Iout>.00003?"sun":"rubber");
    for(const [P,r] of [[D(-123),12],[D(80),u],[D(146),detector]]){
      path([[P[0],P[1],-r],[P[0],P[1],-57],[P[0],216,-57]],2.9,"chrome");
      box([P[0],210,-57],15,11,12,"brass");
      rod([P[0],P[1],-r],[P[0],P[1],-r-4],4,"steel");
    }
    for(const [a,b,q] of [[F,O,1],[O,T,1-R],[O,A,R],[A,D(133),Iout]]){
      if(q<.00003)continue;
      rod(a,b,1.02+2.2*sqrt(q),"ray");
      ball(lerp(a,b,frac(1.15*t)),1+3*sqrt(q),"sun");
    }
    calibrate(k,"入射光源の移動台",0,theta,10,85,source,30);
    calibrate(k,"検光子のレバー",2,axis,0,180,v=>arm(v),36);
    mark("反射光の受光器",B);
  });

  solid("lesson:four-stroke-engine",(k,{p:[rpm,ratio],s:{phi,liftI,liftE,therm,hot,nVis,stroke}})=>{
    const {box,ball,beam,rod,path,hoop,coil,arrow,mark}=k;
    k.view(23,10,[235,125,0],364);
    const a=rad(phi),x=232,R=24,L=R*3.2,h=190-R-L-13-48/(ratio-1);
    const pin=[x+R*sin(a),190-R*cos(a),0],py=pin[1]-sqrt(L*L-(pin[0]-x)**2);
    base(k,x,229,295,132);
    box([x+107,177,0],71,104,46,"slate");
    dial(k,x+107,156,29,31,rpm/6000,"ray");
    path([[x+107,191,20],[x+107,204,31],[x+76,204,31],[x+57,190,-33],[x+33,190,-33]],2,"rubber");
    for(const j of sides){
      box([x+j*68,(229+h)/2,-28],14,229-h,21,"slate");
      beam([x+j*68,h,-28],[x+j*43,h,-19],12,16,"slate");
      beam([x+j*65,213,-27],[x,190,-27],17,13,"slate");
    }
    hoop([x,190,-33],35,5,"steel");
    for(let j=0;j<6;j++)rod([x,190,-33],[x+35*sin(a+j*PI/3),190-35*cos(a+j*PI/3),-33],3,"steel");
    rod([x,190,-40],[x,190,-7],9,"slate");
    rod([x,190,-7],[pin[0],pin[1],-7],8,"brass");
    rod(pin,[x,py,0],5,"steel");
    rod([pin[0],pin[1],-13],[pin[0],pin[1],10],6.7,"copper");
    rod([x,h,0],[x,154,0],49,"glass");
    for(const j of [h,148,154])hoop([x,j,0],49,2.1,"steel",Y);
    rod([x,py-13,0],[x,py+6,0],47,"steel");
    for(const d of [-9,-4])hoop([x,py+d,0],46,1.4,"rubber",Y);
    rod([x,py,-49],[x,py,49],5,"brass");
    rod([x,h-9,0],[x,h-1,0],53,"smoke");
    rod([x,h,0],[x,py-13,0],46,stroke===3?"smoke":"haze");
    const tri=v=>1-abs(frac(v)*2-1);
    for(let j=0;j<nVis;j+=3){
      const d=42*sqrt(frac(.23+j*.692));
      const b=2.4*j+therm*(j%2?1:-1);
      const pt=[x+d*cos(b),mix(h+2,py-15,tri(.36*j+(.47+.14*sin(j))*therm)),d*sin(b)];
      ball(pt,1.95,stroke===3?"steel":stroke===2?(hot>.45?"sun":"hot"):"ray");
    }
    for(const j of sides){
      const vx=x+j*26,lift=j<0?liftI:liftE,vy=h+lift*10;
      const end=[x+j*121,h-26,0];
      path([[vx,h-7,0],[vx+10*j,h-26,0],end],10.5,"haze");
      rod([end[0]-j*8,end[1],0],end,12,j<0?"blue":"copper");
      rod([vx,vy-49,0],[vx,vy,0],2.7,"chrome");
      rod([vx,vy-3,0],[vx,vy+1,0],6,"steel",12);
      coil([vx,vy-44,0],[vx,h-13,0],6,5,1.55,"brass");
      if(lift>.04){
        const A=[vx+j*11,h-26,0],B=[vx,h+4,0];
        const pts=j<0?[end,A,B]:[B,A,end];
        path(pts,2.5*sqrt(lift),j<0?"ray":"hot");
        arrow(lerp(end,A,j<0?.28:.7),lerp(end,A,j<0?.7:.28),2.3,j<0?"ray":"hot");
      }
    }
    rod([x,h-48,0],[x,h-9,0],6,"ceramic");
    rod([x,h-22,0],[x,h+1,0],4,"steel");
    if(phi>=350&&phi<381)ball([x,h+3,0],11,"sun",2.4,11);
    // A throttle cable turns the intake butterfly. Its lever is separate
    // from the tachometer and remains usable at every crank angle.
    const pivot=[x-111,174,28],lever=v=>{
      const a=rad(-41+82*(v-800)/5200);
      return [pivot[0]+53*sin(a),pivot[1]-53*cos(a),28];
    };
    const butterfly=rad(81*(rpm-800)/5200),gate=[x-93,h-26,0];
    box([pivot[0],201,28],37,55,24,"slate");
    rod([pivot[0],174,11],pivot,9,"brass");
    path(sample(24,u=>lever(800+5200*u).map((v,i)=>i===2?15:v)),2,"slate");
    rod(pivot,lever(rpm),4.3,"chrome");
    ball(lever(rpm),8.8,"red");
    const valve=j=>[gate[0]+j*9*sin(butterfly),gate[1]+j*9*cos(butterfly),0];
    rod(valve(-1),valve(1),1.8,"brass");
    path([[pivot[0],174,12],[x-141,98,12],[x-141,gate[1],12],[gate[0],gate[1],12],gate],1.7,"rubber");
    calibrate(k,"スロットル",0,rpm,800,6000,lever,26);
    mark("回転速度計",[x+107,156,29]);
    mark("ピストンリング",[x,py-9,46]);
    mark("クランクピン",pin);
  });

  solid("lesson:brownian-diffusion",(k,{p:[T,radius],s:{grains,ink,mols}})=>{
    const {ball,rod,path,hoop,mark}=k;
    k.view(16,15,[234,123,0],461);
    base(k,231,213,437,174);
    rod([124,119,-26],[124,119,-14],94,"dark");
    hoop([124,119,0],88,5,"steel");
    rod([124,119,-13],[124,119,11],85,"glass");
    hoop([124,119,9],84,2.1,"brass");
    for(const j of sides)rod([124+66*j,179,-16],[124+66*j,212,-16],6,"slate");
    const point=(x,y,z)=>[124+4.14*x,119+4.14*y,z];
    for(let j=0;j<mols.length;j+=8){
      const m=mols[j];ball(point(m.x,m.y,-4),2.45,"ray");
    }
    for(const [i,g] of grains.entries()){
      const mat=["hot","mint","violet"][i];
      const tr=g.tr.slice(-72).map(([x,y])=>point(x,y,0));
      if(tr.length>1)path(tr,1.15,mat);
      const p=point(g.x,g.y,3);
      ball(p,4.14*radius,mat);if(!i)mark("顕微鏡で見る微粒子",p);
    }
    tube(k,347,211,0,78,138,105);
    thermometer(k,407,194,-26,163,T/100);
    for(let i=0;i<ink.length;i+=10){
      const m=ink[i];
      ball([347+1.35*m.x,156+1.35*m.y,8*sin(1.3*i)],3.35,i%20?"violet":"uv");
    }
    // A fixed enlarged sample under a brass caliper selects grain size.
    // The three live grains remain free to undergo random collisions.
    const jaw=v=>[244,132-11*v,60],p=jaw(radius);
    rod([227,213,60],[227,89,60],3.4,"steel");
    for(let j=1;j<=6;j++)k.box([222,132-5.5*j,60],8,1.25,2,"dark");
    rod([227,132,60],[261,132,60],2.5,"brass");
    rod([227,p[1],60],[261,p[1],60],2.5,"brass");
    k.box([227,p[1],60],10,8,10,"steel");
    ball([244,132-5.5*radius,60],5.5*radius,"hot");
    calibrate(k,"粒径ゲージ",1,radius,.5,3,jaw);
    mark("インクの拡散領域",[347,156,0]);
    mark("水温計",[407,49,-26]);
  });

  solid("lesson:em-spectrum",(k,{p:[lg],r:[lambda],t,s:{source,isVis}})=>{
    const {box,ball,rod,path,hoop,coil,arrow,mark}=k;
    k.view(23,21,[235,123,0],473);
    rail(k);post(k,60,115);post(k,421,119);
    const col=isVis?waveColor(lambda*1e9):"ray";
    if(source==="radio"){
      for(const j of sides)rod([60,111+j*5,0],[60,111+j*73,0],3.7,"copper");
      ball([60,111,0],6,"steel");
      for(const j of sides)rod([37,190,19*j],[60,111,0],2,"dark");
    }else if(source==="mw"){
      box([45,111,0],39,48,48,"steel");
      rod([55,111,0],[87,111,0],9,"brass",29);
      rod([87,111,0],[89,111,0],26,"dark");
    }else if(source==="ir"){
      box([52,111,0],30,105,43,"slate");
      coil([75,69,0],[75,152,0],12,10,2.7,"hot");
      for(const j of sides)box([69,111+46*j,0],28,11,41,"ceramic");
    }else if(source==="xray"){
      ball([58,110,0],39,"glass",54,34);
      rod([58,53,0],[58,80,0],13,"steel");
      box([58,118,0],37,6,26,"copper",-.78);
      rod([57,79,0],[57,114,0],2,"uv");
      rod([53,122,0],[53,169,0],9,"steel");
    }else if(source==="gamma"){
      rod([33,111,0],[73,111,0],34,"slate");
      rod([73,111,0],[85,111,0],15,"steel",9);
      ball([84,111,0],5,"brass");
    }else{
      rod([55,139,0],[55,168,0],15,"steel");
      ball([55,110,0],31,"glass",38,31);
      if(isVis)ball([55,111,0],14,col);
      else path([[45,143,0],[45,84,0],[65,84,0],[65,143,0]],5,"uv");
    }
    rod([403,111,0],[438,111,0],32,"slate");
    rod([401,111,0],[403,111,0],25,"steel");
    hoop([401,111,0],25,2.2,"brass",X);
    // The class logarithmic wavelength scale expands short waves. E × B points down the rail.
    const period=v=>9+190*(v+13)/16,lv=period(lg);
    const wave=x=>sin(tau*(x-96-80*t)/lv);
    const E=x=>[x,111-53*wave(x),0],B=x=>[x,111,48*wave(x)];
    for(const [f,m] of [[E,col],[B,"hot"]]){
      path(sample(clamp(round(3050/lv),55,340),v=>f(96+305*v)),1.7,m);
      for(let x=107;x<395;x+=28)if(abs(wave(x))>.11)rod([x,111,0],f(x),1.08,m);
    }
    arrow([96,111,0],[400,111,0],1.1,"smoke");
    ball([96+(80*t)%305,111,0],4.1,"chalk");
    mark("電場の振動",E(156));
    mark("磁場の振動",B(304));
    // This log ruler spans one *drawn* period, at any point in time.
    // Changing the emitter never turns a measured energy into an input.
    const jaw=v=>[96+period(v),184,27];
    rod([96,184,27],[299,184,27],2.8,"steel");
    for(let j=-13;j<=3;j++)box([jaw(j)[0],178,27],1.5,j%4?7:13,1.5,"slate");
    rod([96,157,27],[96,192,27],2.2,"brass");
    box(jaw(lg),10,15,10,"brass");
    rod(jaw(lg),[jaw(lg)[0],157,27],2.2,"brass");
    calibrate(k,"波長の対数目盛り",0,lg,-13,3,jaw);
  });

  solid("lesson:u-tube-manometer",(k,{p:[delta,rho],s:{hd,R}})=>{
    const {box,ball,rod,path,hoop,mark}=k;
    k.view(17,9,[235,121,0],398);
    base(k,248,218,310,107);
    const mid=109,d=clamp(57*hd/R,-69,69),L=194,U=306;
    const glassPath=[[L,37,0],[L,167,0],...sample(9,v=>[L+24*(1-cos(v*PI/2)),168+24*sin(v*PI/2),0]),
      ...sample(9,v=>[U-24+24*sin(v*PI/2),168+24*cos(v*PI/2),0]),[U,37,0]];
    const fluid=rho>10000?"steel":rho<950?"brass":rho>1100?"blue":"water";
    path(glassPath,13,"glass");
    path([[L,mid+d,0],...glassPath.slice(1,-1),[U,mid-d,0]],10,fluid);
    for(const [x,y] of [[L,mid+d],[U,mid-d]]){
      hoop([x,y,0],9,1.2,"chalk",Y);hoop([x,37,0],13,2,"steel",Y);
      rod([x,y,0],[250,y,0],1.05,"laser");
    }
    box([250,109,-4],31,133,7,"ceramic");
    for(let i=-5;i<=5;i++)box([250,mid+11.4*i,0],i%5?10:21,1.4,1.4,"dark");
    rod([356,218,-17],[356,28,-17],5,"chrome");
    rod([356,55,-17],[194,55,-17],4,"steel");
    for(const x of [L,U])hoop([x,55,0],14,2.6,"brass",Y);
    rod([L,29,0],[L,44,0],12,"rubber");
    // Clamp travel sets the target pressure. The manometer itself
    // retains the transient head and scale from the live experiment.
    const squeeze=v=>1-.32*(v-100)/17900,sq=squeeze(delta);
    const bulb=[38+43*sq,129,0],neck=38+83*sq;
    path([[neck,129,0],[132,123,0],[147,73,0],[153,30,0],[163,17,0],[185,17,0],[L,30,0]],4,"rubber");
    rod([neck-6,129,0],[neck+10,128,0],8,"brass");
    ball(bulb,43*sq,"red",31/sqrt(sq),31/sqrt(sq));
    const pad=v=>[38+86*squeeze(v),129,15];
    box([38,129,7],7,43,27,"slate");
    box(pad(delta),8,46,13,"brass");
    box([pad(delta)[0],129,25],9,31,9,"rubber");
    calibrate(k,"ゴム球の押し板",0,delta,100,18000,pad);
    mark("両管の液面差",[250,mid,0]);
    mark("大気開放口",[U,37,0]);
  });

  solid("lesson:metal-specific-heat",(k,{p:[Tm,Tw],s:{travel,lift,water}})=>{
    const {box,ball,rod,hoop,mark}=k;
    k.view(17,12,[234,124,0],439);
    base(k,240,218,423,154);
    const l=123,r=361,x=mix(l,r,travel),y=mix(mix(151,170,travel),49,lift);
    box([l,204,0],148,28,126,"dark");
    rod([l,191,0],[l,184,0],60,Tm>75?"hot":"copper");
    ball([l-48,203,64],5,"laser");
    tube(k,l,184,0,54,90,64,"haze");
    thermometer(k,l-37,160,1,119,Tm/200);
    tube(k,r,213,0,56,105,80);
    for(const h of [110,206])hoop([r,h,0],58,5,"steel",Y);
    for(const j of sides)box([r+56*j,158,0],9,92,43,"slate");
    rod([r,218,0],[r,211,0],61,"dark");
    thermometer(k,r+33,181,14,130,water/100);
    for(const bx of [60,421])rod([bx,218,-64],[bx,14,-64],5,"steel");
    rod([60,15,-64],[421,15,-64],6,"chrome");
    box([x,15,-64],26,19,22,"brass");
    rod([x,15,-61],[x,15,0],3.6,"chrome");
    rod([x,15,0],[x,y-16,0],1.5,"dark");
    hoop([x,y-16,0],5,1.75,"brass");
    box([x,y,0],32,27,27,"steel");
    mark("つり下げた金属片",[x,y,0]);
    // Independent starting set points. The thermometer in the receiving
    // cup continues to follow water, not the initial value on the clip.
    const heater=v=>[l-35+84*(v-40)/140,204,71],cold=v=>[r+35,178-1.24*v,45];
    rod(heater(40),heater(180),3.5,"slate");
    for(let j=0;j<=7;j++)box([l-35+12*j,196,65],1.45,6,3,"steel");
    box(heater(Tm),14,13,12,"hot");
    rod(cold(0),cold(40),2.4,"steel");
    box(cold(Tw),16,6,9,"blue");
    rod(cold(Tw),[r+33,cold(Tw)[1],20],1.5,"blue");
    calibrate(k,"加熱槽の初期温度",0,Tm,40,180,heater);
    calibrate(k,"水温クリップ",1,Tw,0,40,cold);
    mark("断熱熱量計",[r,160,0]);
  });

  solid("lesson:heat-conduction",(k,{p:[delta,L],s:{temps,drops}})=>{
    const {ball,rod,hoop,mark}=k;
    k.view(18,13,[230,124,0],462);
    base(k,233,213,428,128);
    const mid=233,l=mid-41*L-94,r=mid+41*L+94;
    rod([mid,212,-42],[mid,65,-42],5.4,"steel");
    rod([mid,79,-42],[mid,79,0],4.2,"brass");
    rod([l,89,0],[r,89,0],9,"copper");
    hoop([mid,89,0],10.4,2.8,"steel",X);
    for(const j of sides)thermometer(k,j<0?l+11:r-11,79,0,64,(j<0?delta+20:20)/200);
    const power=delta/180;
    ball([l,192,-10],28,"glass",21,27);
    ball([l,198,-10],23,"haze",14,23);
    rod([l,172,-10],[l,162,-10],10,"steel");
    rod([l,163,-10],[l,150,-10],3.6,"rubber");
    ball([l,146-14*power,-10],6+5*power,"hot",15+14*power,6+4*power);
    ball([l,149-8*power,-8],4+2*power,"sun",9+8*power,5);
    for(let j=0;j<7;j++){
      const q=(j+.6)/7.2,x=mix(l,r,q),d=drops[j],y=113+d*94;
      ball([x,89,9],3.4,temps[j]>=55?"hot":"blue");
      ball([x,99,6],4.6,"ceramic",d?1.5:4,4);
      rod([x,y-12,6],[x,y,6],1.6,"steel");
      ball([x,y,6],4.7,"red");
    }
    mark("アルコールランプの芯",[l,152,-10]);
    rod([r-5,89,0],[r+5,89,0],13,"steel");
    k.box([r,89,14],12,20,13,"blue");
    calibrate(k,"低温端リング",1,L,.1,2,v=>[mid+41*v+94,89,18]);
    mark("ろうで固定した箇所",[mix(l,r,3.6/7.2),99,6]);
  });

  solid("lesson:seismic-triangulation",(k,{p:[dt],s:{v:d,t,Tm,tP,Rk,now}})=>{
    const {box,ball,rod,path,hoop,coil,mark}=k;
    k.view(14,39,[230,139,0],462);
    const y=164,m=91,E=[143-m*d*cos(.55)/Rk,y-4,m*d*sin(.55)/Rk];
    box([141,y+14,0],244,28,218,"wood");
    box([141,y,0],244,5,218,"mint");
    box([43,y-3,0],46,4,218,"blue");
    for(let j=0;j<4;j++)rod([73,y-3,-81+39*j],[73,y-20-j*4,-81+39*j],17,"slate",3);
    for(const [x,z,c] of [[0,0,"red"],[.55,.75,"blue"],[.5,-.8,"brass"]]){
      const ax=143+x*m,az=z*m,r=hypot(E[0]-ax,E[2]-az);
      rod([ax,y,az],[ax,y-17,az],6,c,3);
      ball([ax,y-18,az],4,"ceramic");
      let pts=[];
      for(let i=0;i<=116;i++){
        const u=i*tau/116,xx=ax+r*cos(u),zz=az+r*sin(u);
        if(xx>20&&xx<262&&abs(zz)<107)pts.push([xx,y-6,zz]);
        if(i===116||xx<=20||xx>=262||abs(zz)>=107){
          if(pts.length>1)path(pts,1.4,c);
          pts=[];
        }
      }
    }
    ball(E,5,"laser");hoop(E,8+4*sin(4*t),1.4,"sun",Y);
    // A vertical seismograph draws the very same P/S record as the stage, wound around a drum.
    base(k,364,197,185,144);
    const spot=u=>{
      const p=u-tP,s=p-dt,b=(u-now)*tau/(1.1*Tm),wave=1.2*sin(37*u)
        +(p>0?10*sin(9*p)*exp(-p/12):0)+(s>0?30*sin(5*s)*exp(-s/18):0);
      return [365+53*sin(b),119+wave,53*cos(b)-12];
    };
    rod([365,196,-12],[365,37,-12],8,"steel");
    rod([365,172,-12],[365,66,-12],52,"ceramic");
    for(const h of [172,66])hoop([365,h,-12],52,3,"brass",Y);
    if(now>0)path(sample(168,i=>spot(now*i)),1.2,"dark");
    else if(!t)path(sample(246,i=>spot(Tm*i)),1.18,"haze");
    const P=spot(now);
    rod([444,198,47],[444,50,47],5,"slate");
    rod([444,50,47],[409,50,47],5,"steel");
    coil([409,51,47],[409,P[1]-12,47],7,6,1.85,"brass");
    rod([409,P[1]-12,47],[409,P[1]+12,47],11,"steel");
    rod([409,P[1],47],P,2,"dark");
    mark("三つの観測円の交点",E);
    // A differential caliper above the drum measures elapsed time.
    // Its scale is independent of the speed and phase of the paper.
    const pin=v=>[301+v,36,6];
    rod([291,36,6],[431,36,6],2.8,"steel");
    rod([365,37,-12],[365,36,6],4,"slate");
    for(let j=0;j<=12;j++)box([301+10*j,29,6],1.45,j%3?5:10,3,"slate");
    for(const [v,c] of [[0,"blue"],[dt,"red"]]){
      box(pin(v),8,13,13,c);
      rod(pin(v),[301+v,60,6],3,c,.45);
    }
    calibrate(k,"S波の到着時刻",0,dt,1,120,pin);
    mark("記録ペンの先",P);
  });

  solid("lesson:string-harmonic-spectrum",(k,{p:[L,T],s:{t,v:f}})=>{
    const {box,beam,rod,path,hoop,prism,mark}=k;
    k.view(14,21,[232,119,0],465);
    const a=58,b=58+134*L,sy=52,p=409,y=sy+17;
    box([213,120,0],366,61,96,"wood");
    for(const x of [49,374])box([x,191,0],25,81,83,"slate");
    rod([214,118,47],[214,118,49],21,"dark");
    hoop([214,118,50],21,1.9,"brass");
    for(let j=0;j<=25;j++)box([a+13.4*j,90,40],1,2,j%5?6:13,"dark");
    for(const x of [a,b]){
      prism([[x-8,90],[x,sy],[x+8,90]],0,39,"ceramic");
      rod([x,sy,-21],[x,sy,21],2.6,"brass");
    }
    rod([a,sy,0],[b,sy,0],.9,"haze");
    path(sample(100,u=>{
      let yy=sy;
      for(let n=1;n<=4;n++)yy+=18/n*sin(n*PI*u)*cos(tau*f*n*t/400+n);
      return [mix(a,b,u),yy,0];
    }),2.1,"sun");
    rod([b,sy,0],[p,sy,0],1.6,"brass");
    rod([p,y,-9],[p,y,9],16,"slate");
    hoop([p,y,0],16,2,"brass");
    beam([377,113,-10],[p,y,-10],9,9,"steel");
    rod([p,y,-16],[p,y,12],4,"steel");
    rod([p+17,y,0],[p+17,150,0],1.8,"dark");
    // A partial load cannot round up to a full 20 N plate.
    for(let i=0;i<Math.ceil(T/20);i++){
      const top=150+i*6,load=min(1,T/20-i);
      rod([p+17,top,0],[p+17,top+6*load,0],18,i%2?"steel":"slate");
    }
    k.box([b,80,23],13,14,14,"brass");
    k.box([b,80,31],3,13,2,"rubber");
    calibrate(k,"可動こま",0,L,.2,2.4,v=>[a+134*v,80,28]);
    mark("張力用のおもり",[p+17,150,0]);
    mark("木製の共鳴箱",[214,118,49]);
  });

  solid("lesson:noise-barrier",(k,{p:[r,loss],s:{v,t}})=>{
    const {box,rod,path,prism,mark}=k;
    k.view(16,23,[232,126,0],480);
    const house=v=>221+187*log10(v/5)/log10(32),cap=v=>[143,193-104*v/35,82];
    const z=130*frac(.31*t)-65,wall=143,top=cap(loss)[1],hx=house(r);
    box([235,211,0],442,20,220,"mint");
    box([72,199,0],111,5,220,"slate");
    for(let i=0;i<5;i++)box([42,196,-80+40*i],3,1,21,"chalk");
    box([86,177,z],42,16,82,"hot");
    box([86,151,z-14],42,38,51,"ceramic");
    box([86,161,z+25],39,18,28,"hot");
    box([86,149,z+29],37,10,20,"dark");
    for(const j of sides)for(const i of sides){
      const d=z+26*i;
      rod([86+16*j,185,d],[86+24*j,185,d],11,"rubber");
      rod([86+23*j,185,d],[86+25*j,185,d],5,"steel");
    }
    if(loss>.5){
      box([wall,(201+top)/2,0],9,201-top,192,"steel");
      for(const d of [-93,0,93])box([wall,(201+top)/2,d],13,205-top,8,"slate");
      for(let h=top;h<201;h+=17)box([wall,h,0],11,2,192,"slate");
    }
    box([wall,top,0],12,5,192,loss?"chrome":"slate");
    box(cap(loss),18,11,22,"brass");
    calibrate(k,"防音壁の上端",1,loss,0,35,cap);
    box([hx,168,0],69,66,73,"ceramic");
    prism([[hx-43,135],[hx,104],[hx+43,135]],0,82,"copper");
    for(const j of sides)box([hx+18*j,159,37],17,18,3,"ray");
    box([hx,186,37],14,29,4,"wood");
    const mx=hx-53;
    mic(k,mx,145,39,201);
    const scale=clamp((log10(max(1e-6,v))+4)/7);
    box([mx,174,52],16,42,9,"dark");
    rod([mx,193,58],[mx,193-39*scale,58],3,scale>.7?"laser":"glow");
    for(let i=0;i<6;i++){
      const D=(90*t+50*i)%300;
      const delta=hypot(wall-90,top-173);
      if(loss>.5&&D>wall-90&&D<=delta)continue;
      const block=loss>.5&&D>delta,R=block?D-delta:D,x=block?wall:90,y=block?top:173;
      if(R<1)continue;
      const a=min(.95,Math.asin(clamp((y-20)/R))),b=block?min(.85,asin(clamp((196-y)/R))):0;
      path(sample(16,j=>[x+R*cos(mix(-a,b,j)),y+R*sin(mix(-a,b,j)),0]),
        block?.72+1.8*10**(-loss/20):1.8,block?"blue":"hot");
    }
    mark("道路の騒音源",[86,152,z]);
    calibrate(k,"住宅と測定位置",0,r,5,160,v=>[house(v),105,32],40,t=>5*32**t);
  });

  solid("lesson:lens-combination",(k,{p:[f1,f2],s:{t,v:f}})=>{
    const {ball,rod,path,hoop,mark}=k;
    k.view(11,12,[229,117,0],478);
    rail(k);
    const l=207,y=105,unit=.95,F=l+unit*f,F1=l+unit*f1,F2=l+unit*f2;
    post(k,58,y+29);post(k,l-10,y+50);post(k,l+10,y+50);
    rod([34,y,0],[78,y,0],44,"slate");
    rod([78,y,0],[81,y,0],38,"haze");
    hoop([78,y,0],41,3.2,"brass",X);
    // Two thin lenses in contact. Curvature represents each selected
    // power while the paths meet at the common principal plane.
    for(const j of sides){
      const edge=j<0?1.6:1.35,bulge=j<0?160/f1:560/abs(f2);
      const curve=t=>edge+bulge*(j<0?1-t*t:t*t);
      const profile=[...sample(14,u=>[47*u,-curve(u)]),...sample(14,u=>[47*(1-u),curve(1-u)])];
      k.lathe([l+j*10,y,0],profile,"glass",X);
      hoop([l+j*10,y,0],48,3,j<0?"brass":"blue",X);
    }
    for(let j=0;j<7;j++){
      const a=tau*j/6,h=j===6?0:31;
      const Q=x=>[x,y+h*cos(a)*(1-max(0,x-l)/(F-l)),h*sin(a)*(1-max(0,x-l)/(F-l))];
      const stop=min(444,l+3.3*(F-l));
      path([Q(80),Q(l),Q(stop)],1.21,"sun");
      if(j<6)rod(Q(l),[F1,y,0],.85,"haze");
      ball(Q(mix(80,stop,frac(t*150/(stop-80)))),2.65,"chalk");
    }
    for(const [x,c] of [[F1,"ray"],[F,"hot"]]){
      for(let j=0;j<7;j++)rod([x,y+9+j*12,0],[x,y+16+j*12,0],1.3,c);
      ball([x,197,0],5,c);
    }
    ball([F,y,0],4.3,"hot");ball([F1,y,0],3.5,"ray");
    // The blue station is the virtual focus of the diverging lens
    // alone. Never bind the measured combined focus to either grip.
    for(const j of sides){
      const A=[F2,y,32],B=[l,y+31*j,32];
      for(let m=0;m<12;m++)rod(lerp(A,B,m/12),lerp(A,B,(m+.55)/12),1,"blue");
    }
    rod([33,195,38],[272,195,38],2.8,"chrome");
    for(const [i,value,lo,hi]of [[0,f1,20,60],[1,f2,-180,-80]]){
      const grip=v=>[l+unit*v,195,38],c=i?"blue":"brass";
      k.box(grip(value),13,13,13,c);
      rod(grip(value),[l+unit*value,y,38],1.3,c);
      calibrate(k,i?"凹レンズの指標":"凸レンズの指標",i,value,lo,hi,grip);
    }
    mark("合成レンズの焦点",[F,y,0]);
  });

  solid("lesson:photometry-inverse-square",(k,{p:[d,cd],s:{v,t}})=>{
    const {box,ball,rod,path,mark}=k;
    k.view(27,16,[233,119,0],478);
    rail(k);
    const x=53,y=103,pp=64,P=[x,y,0],X=m=>x+pp*min(m,4)+10.4*max(m-4,0),dx=X(d);
    post(k,x,y+14);
    ball(P,17,"glass",21,17);ball(P,5+9*sqrt(cd/2400),"sun");
    rod([x,y+16,0],[x,y+31,0],11,"brass");
    for(let m=1;m<=3;m++){
      const q=X(m),r=22*m;
      for(let i=0;i<=m;i++){
        const u=44*i-r,h=i===0||i===m?1.85:.9;
        rod([q,y+u,-r],[q,y+u,r],h,"brass");
        rod([q,y-r,u],[q,y+r,u],h,"brass");
      }
      box([q,y,0],.75,2*r,2*r,"glass");
      rod([q,y+r,0],[q,200,0],1.5,"steel");
    }
    for(const j of sides)for(const l of sides)
      rod(P,[X(3),y+66*j,66*l],.84,"sun");
    const phase=(n,k)=>frac(sin(n*12.9898+k*78.233)*43758.5453);
    const rate=12*cd/2400;
    for(let n=max(0,Math.ceil((t-3.5/1.3)*rate));n<=floor(t*rate);n++){
      const m=1.3*(t-n/rate);
      if(m>.05)ball([X(m),y+m*(phase(n,1)-.5)*44,m*(phase(n,2)-.5)*44],2.14,"sun");
    }
    post(k,dx,y+8);
    rod([dx,y,0],[dx+12,y,0],15,"dark");
    ball([dx,y,0],6,"ceramic",11,11);
    path([[dx+10,y,0],[dx+22,135,28],[dx+19,177,46],[dx-13,180,46]],2,"rubber");
    box([dx-12,187,32],29,28,18,"slate");
    dial(k,dx-12,177,49,21,log10(1+v)/4);
    mark("点光源",P);
    mark("面積の等しい方眼",[X(3),y-66,0]);
    // The scale changes slope at four metres. Preserve the breakpoint
    // exactly, including when dragged from the compressed end.
    for(const x0 of [X(4)-3,X(4)+3])rod([x0-3,203,27],[x0+3,214,27],1.3,"brass");
    k.adjust("照度計の受光部",[dx,y,0],0,[.5,4,16].map(v=>[X(v),y,0,v]));
  });

  solid("lesson:prism-spectrometer",(k,{p:[apex,deflection],s:{v:n,t}})=>{
    const {box,ball,beam,rod,path,hoop,prism,mark}=k;
    k.view(14,11,[240,117,0],445);
    base(k,240,214,300,135);
    const x=240,y=113,a=rad(apex/2),d=rad(deflection/2),u=109*sin(a),h=109*cos(a);
    const A=[x,y-.55*h],B=[x-u,y+.45*h],C=[x+u,y+.45*h];
    rod([x,y,-51],[x,y,-32],100,"dark");
    box([x,202,-42],68,24,57,"slate");
    hoop([x,y,-29],99,3.3,"steel");
    for(let i=0;i<24;i++){
      const P=r=>[x+r*cos(i*PI/12),y+r*sin(i*PI/12),-30];
      rod(P(96),P(i%3?90:83),1.4,i%3?"steel":"brass");
    }
    prism([A,B,C],0,61,"haze");
    path([A,B,C,A].map(([x,y])=>[x,y,32]),1.15,"steel");
    const arm=(j,r,b=d)=>[x+j*(u*.55+r*cos(b)),y+r*sin(b),0];
    for(const j of sides){
      const P=r=>arm(j,r);
      beam([x,y,-41],[...P(131).slice(0,2),-41],16,10,"slate");
      rod([...P(131).slice(0,2),-41],P(131),5,"chrome");
      rod(P(95),P(168),15,"steel");
      rod(P(90),P(99),19,"brass");
      rod(P(169),P(184),11,"slate",8);
      hoop(P(91),14,2.1,"dark",[j*cos(d),sin(d),0]);
      if(j<0)mark("コリメーター",P(137));
      else calibrate(k,"観測望遠鏡",1,deflection,10,65,v=>arm(1,137,rad(v/2)),28);
    }
    const l=arm(-1,0),r=arm(1,0),w=1.1*u;
    path([arm(-1,90),l,r,arm(1,90)],1.85,"sun");
    for(let j=0;j<8;j++){
      const s=frac(t*150/(180+n*w)+j/8)*(180+n*w);
      const Q=s<90?arm(-1,90-s):s<=90+n*w?lerp(l,r,(s-90)/(n*w)):arm(1,s-90-n*w);
      ball(Q,2.6,"sun");
    }
    const corner=v=>[x+109*sin(rad(v/2)),y+109*.45*cos(rad(v/2)),32];
    ball(corner(apex),5.5,"brass");
    calibrate(k,"頂角クリップ",0,apex,30,75,corner,23);
  });

  solid("lesson:voltage-divider",(k,{p:[V,q],s:{v,t}})=>{
    const {box,ball,rod,path,coil,mark}=k;
    k.view(-15,17,[232,118,0],453);
    base(k,238,213,443,164);
    const [plus,minus]=supply(k,74,(V-1)/23);
    const L=147,R=319,x=mix(L,R,q);
    rod([L,158,0],[R,158,0],17,"ceramic");
    coil([L,158,0],[R,158,0],18,26,1.7,"copper");
    rod([L,101,0],[R,101,0],5,"chrome");
    for(const a of [L,R]){
      box([a,156,0],10,114,41,"dark");
      rod([a,158,16],[a,158,31],6.7,a===R?"red":"rubber");
    }
    box([x,101,0],22,18,23,"brass");
    rod([x,102,0],[x,139,0],4,"brass");
    ball([x,86,0],10,"rubber");
    rod([x,139,-8],[x,139,8],4,"steel");
    for(const [P,a,z,c] of [[plus,R,59,"red"],[minus,L,70,"rubber"]])
      path([P,[P[0],207,z],[a,207,z],[a,158,31]],2.4,c);
    box([394,142,-35],88,140,40,"dark");
    dial(k,394,106,-8,38,v/24,"glow");
    rod([394,212,44],[394,186,44],13,"brass");
    ball([394,167,44],21,"glass",23,21);
    ball([394,167,44],2+14*clamp(v/12),v>1?"sun":"brass");
    // The voltmeter and lamp share two distinct terminals. Keep the
    // output lead above the common terminal, clear of the lamp glass.
    path([[R,101,0],[338,101,22],[356,128,28],[411,128,28],[411,148,18],[421,163,44],[405,193,44]],2.3,"red");
    path([[L,158,31],[L-9,182,43],[333,182,43],[350,148,16],[377,148,18],[366,163,44],[382,193,44]],2.3,"rubber");
    for(const j of sides)rod([394+j*17,148,-15],[394+j*17,148,18],6,j>0?"red":"rubber");
    for(let i=0;i<5;i++)ball([mix(R,L,frac(t*7*V/(R-L)+i/5)),158,20],2.6,"sun");
    ball([mix(x,R,frac(t*7*v/(R-x))),101,6],2.5,"glow");
    calibrate(k,"分圧スライダー",1,q,.05,.95,u=>[mix(L,R,u),86,0]);
    calibrate(k,"入力電圧つまみ",0,V,1,24,(_,u)=>supplyTip(74,u),32);
    mark("負荷の電球",[394,167,44]);
    mark("出力電圧計",[394,106,-8]);
  });

  solid("lesson:rc-timer",(k,{p:[time,rc],s:{v}})=>{
    const {box,ball,rod,path,mark}=k;
    k.view(17,18,[237,124,0],434);
    base(k);
    const on=v>=6,q=v/9;
    box([86,147,0],72,133,58,"dark");
    box([86,109,0],74,41,61,"brass");
    for(const j of sides)rod([86+18*j,81,0],[86+18*j,73,0],8,j<0?"rubber":"red");
    rod([134,57,0],[223,57,0],12,"ceramic");
    for(const [i,c] of ["red","dark","copper","brass"].entries()){
      const x=144+21*i;
      rod([x,57,0],[x+6,57,0],13,c);
    }
    path([[104,73,0],[104,57,0],[134,57,0]],3,"red");
    path([[223,57,0],[249,57,0],[249,112,0]],3,"red");
    path([[68,73,0],[68,66,-50],[125,192,-50],[217,192,-22],[217,154,-22]],3,"rubber");
    rod([249,212,0],[249,157,0],10,"ceramic");
    rod([249,102,0],[249,173,0],53,"glass");
    for(const j of sides){
      const h=j<0?112:154;
      rod([249,h-3,0],[249,h+3,0],49,"copper");
      for(let i=0;i<round(9*q);i++){
        const a=i*tau/9;
        ball([249+38*cos(a),h-j*6,38*sin(a)],3.2,j<0?"laser":"ray");
      }
    }
    for(let i=0;i<4;i++)ball([105+142*frac(40*v/142+i/4),57,14],2.4,"sun");
    box([375,138,0],94,149,56,"slate");
    dial(k,375,110,34,40,q,"ray");
    for(const j of sides){
      const h=j<0?112:154;
      path([[298,h,0],[315,h,0],[327,174+18*j,22],[349,174+18*j,28]],2.25,j<0?"red":"rubber");
      rod([349,174+j*18,28],[349,174+j*18,35],6,j<0?"red":"rubber");
    }
    rod([393,177,27],[393,177,38],14,"dark");
    ball([393,177,39],10,on?"laser":"smoke");
    box([168,201,36],72,24,38,"dark");
    const set=(v,r=21)=>{
      const a=mix(-2.3,2.3,(v-.2)/4.8);
      return [168+r*sin(a),167-.8*r*cos(a),52-.6*r*cos(a)];
    };
    rod([168,185,28],[168,168,50],27,"slate");
    k.hoop([168,168,50],25,1.85,"steel",[0,-.6,.8]);
    for(let j=0;j<=8;j++)rod(set(.2+j*.6,18),set(.2+j*.6,23),1.1,"steel");
    rod(set(rc,0),set(rc),2.5,"hot");
    ball(set(rc),4.5,"brass");
    rod([141,212,76],[310,212,76],2.1,"steel");
    box([141+16.9*time,210,76],9,8,12,"glow");
    mark("充電用の極板",[249,112,43]);
    calibrate(k,"時定数つまみ",1,rc,.2,5,v=>set(v),32);
    calibrate(k,"充電時間カーソル",0,time,0,10,v=>[141+16.9*v,210,76]);
    mark("しきい値表示灯",[393,177,39]);
  });

  solid("lesson:electrolysis",(k,{p:[I,time],s:{v,t}})=>{
    const {box,ball,rod,path,hoop,prism,mark}=k;
    k.view(22,10,[232,117,0],423);
    base(k,232,214,409,196);
    const [plus,minus]=supply(k,384,(I-.1)/7.9,5),q=clamp(sqrt(v/4700));
    tube(k,167,213,0,95,142,113);
    rod([51,55,0],[283,55,0],4.5,"ceramic");
    for(const x of [52,282])rod([x,212,0],[x,55,0],4,"steel");
    for(const [a,x,y,c] of [[plus,117,19,"red"],[minus,217,31,"rubber"]]){
      const side=c==="red"?319:447;
      path([a,[a[0],194,72],[side,194,72],[side,183,10],[side,y,10],[x,y,0],[x,55,0]],2.4,c);
      rod([x,48,0],[x,65,0],8,c);
    }
    box([117,123,0],22-11*q,124,42,"copper");
    hoop([217,127,0],17,4+3*q,q>.5?"copper":"steel");
    rod([217,61,0],[217,109,0],2.1,"brass");
    const teeth=[[209,143],[225,143],[225,157],[235,157],[235,165],[225,165],[225,175],[230,175],[230,183],[209,183]];
    prism(teeth,0,9,"steel");
    prism(teeth.map(([x,y])=>[x,183+(y-183)*q]),5,1+5*q,"copper");
    for(let j=0;j<2;j++)for(let i=0;i<5;i++){
      const a=frac((t+.4*j)*(10+10*I)/77+i/5);
      ball([131+75*a,126+43*j+3*sin(a*tau),10+4*cos(i*2)],3.3,"ray");
    }
    mark("銅陽極",[117,121,0]);
    mark("めっきする鍵",[217,152,0]);
    // A clockwork contact on top of the supply sets the interval.
    // A full setting still leaves a gap to the zero end of the scale.
    const clock=(v,r=25)=>{
      const a=rad(-140+280*(v-10)/1790);
      return [383+r*sin(a),70-r*cos(a),29];
    };
    box([383,107,2],36,23,26,"slate");
    rod([383,70,-1],[383,70,26],35,"dark");
    hoop([383,70,27],32,2.3,"steel");
    for(let j=0;j<=10;j++)rod(clock(10+179*j,23),clock(10+179*j,29),1.2,"steel");
    rod(clock(time,0),clock(time),2.5,"sun");
    ball(clock(time),4.5,"brass");
    calibrate(k,"通電タイマー",1,time,10,1800,v=>clock(v),36);
    calibrate(k,"めっき電流つまみ",0,I,.1,8,(_,u)=>supplyTip(384,u,5),32);
  });

  solid("lesson:tangent-galvanometer",(k,{p:[I,r],s:{t,v,rdN}})=>{
    const {box,rod,path,arrow,mark}=k;
    k.view(33,29,[233,119,0],401);
    base(k,236,213,357,179);
    const x=166,R=34+218*r,y=197-R;
    const [plus,minus]=supply(k,345,I/.5);
    fieldLoop(k,x,y,R,I>.004?t*160*I:null,5);
    box([x,204,0],84,17,51,"slate");
    for(const [p,j] of [[plus,-1],[minus,1]])
      path([p,[p[0],207,71+7*j],[x+37*j,207,68+7*j],[x+10*j,y+R,0]],2.5,j<0?"red":"rubber");
    rod([x,197,0],[x,y+6,0],4,"steel");
    compass(k,x,y,0,29,rdN);
    const B=36*tan(rad(v)),q=min(1.4,113/max(1,B)),O=[x,y-11,0];
    const tip=[x+q*B,y-11,-36*q];
    arrow(O,[x,y-11,-36*q],1.47,"glow");
    arrow(O,[x+B*q,y-11,0],1.47,"hot");
    arrow(O,tip,1.7,"laser");
    box([x,y-R,0],26,10,13,"brass");
    calibrate(k,"検流計コイル",1,r,.04,.25,v=>[x,197-2*(34+218*v),0]);
    mark("中心の磁針",[x,y-2,0]);
    calibrate(k,"電源つまみ",0,I,0,.5,(_,u)=>supplyTip(345,u),32);
  });

  solid("lesson:cyclotron-frequency",(k,{p:[B,m],s:{v,pos,kk,ph,polPlus,orbits}})=>{
    const {box,ball,rod,path,hoop,arrow,prism,mark}=k;
    k.view(27,16,[236,120,0],409);
    base(k,240,218,406,151);
    const x=176,y=116,R=94;
    rod([x,y,-75],[x,y,-35],100,"slate");
    box([x,201,-52],121,33,58,"dark");
    hoop([x,y,-34],R,4,"steel");
    for(const j of sides){
      const arc=sample(25,u=>[x+j*(4+R*sin(PI*u)),y+R*cos(PI*u)]);
      prism(arc,-23,9,"copper");prism(arc,14,5,"glass");
      path(arc.map(([x,y])=>[x,y,-5]),3,"brass");
      const positive=(j<0)===polPlus;
      const A=x+j*55;
      rod([A-7,y-26,21],[A+7,y-26,21],2.2,positive?"laser":"ray");
      if(positive)rod([A,y-33,21],[A,y-19,21],2.2,"laser");
    }
    // Looking along B, q>0 turns anticlockwise. Each gap crossing gives a fixed ΔK.
    const orbit=(n,a)=>{
      const q=orbits[n];
      return [x+R*q.d*q.r*sin(a),y+R*(q.y+q.d*q.r*cos(a)),0];
    };
    for(let j=0;j<8;j++){
      path(sample(31,u=>orbit(j,u*PI)),1,"haze");
      if(j<kk||j===kk&&ph>.002)path(sample(31,u=>orbit(j,u*(j<kk?PI:ph))),1.45,"glow");
    }
    const out=orbit(7,PI);
    if(pos<8*PI){
      const P=orbit(kk,ph),q=orbits[kk],v=q.d*q.r*29;
      ball(P,3+3*sqrt(m),"sun");
      arrow(P,[P[0]+v*cos(ph),P[1]-v*sin(ph),P[2]],2.2,"sun");
    }
    else arrow(out,[317,out[1],0],2.7,"glow");
    for(const j of sides)for(const i of sides){
      const X=x+70*j,Y=y+38*i;
      arrow([X,Y,26+12*B],[X,Y,-15],1.6,"ray");
    }
    // Slide the front magnet yoke toward the back pole to increase
    // the field. An open ring leaves the D-shaped electrodes visible.
    const front=u=>87-60*(u-.1)/2.9;
    const grip=u=>[x-105,y,front(u)],z=front(B);
    hoop([x,y,z],103,5.4,"slate");
    for(const dz of [-3,3])hoop([x,y,z+dz],108,2,"copper");
    for(const j of sides){
      const xx=x+j*105;
      rod([xx,y,-47],[xx,y,94],3.2,"chrome");
      box([xx,y,z],16,26,14,j<0?"brass":"steel");
    }
    const positive=[355,190,50],negative=[397,190,50];
    box([376,163,0],89,100,70,"dark");
    dial(k,376,148,39,31,v/230,"sun");
    for(const P of [positive,negative])rod([P[0],190,35],P,8,P===positive?"red":"rubber");
    for(const [j,P] of [[-1,positive],[1,negative]]){
      path([P,[P[0]+j*30,192,59],[P[0]+j*30,207,-71],[P[0]+j*30,14+8*j,-35],[x+j*41,14+8*j,-35],[x+41*j,47,-19]],2.25,j<0?"red":"rubber");
    }
    calibrate(k,"前側磁極の移動台",0,B,.1,3,grip);
    mark("加速ギャップ",[x,y,0]);
    mark("同期高周波計",[376,149,41]);
  });

  solid("lesson:mutual-induction",(k,{p:[rate,M],s:{ph,dir,nl}})=>{
    const {box,ball,rod,path,hoop,coil,mark}=k;
    k.view(15,15,[237,120,0],469);
    base(k,238,214,432,160);
    const X=135,Y=87,Z=-9,x=X+110+113*(.2-M)/.199;
    box([232,Y,Z],368,26,27,"slate");
    for(const j of [63,407])rod([j,214,Z],[j,Y,Z],5,"steel");
    for(const [a,b,n] of [[X-42,X+42,9],[x-32,x+32,7]]){
      rod([a-2,Y,Z],[b+2,Y,Z],24,"ceramic");
      coil([a,Y,Z],[b,Y,Z],29,n,3.5,"copper");
      for(const z of [a-3,b+3])hoop([z,Y,Z],27,3.4,"dark",[1,0,0]);
    }
    for(let i=1;i<=nl;i++){
      path(sample(52,u=>[mix(X,x,.5)+(30+(x-X)/2)*cos(tau*u),Y+(31+9*i)*sin(tau*u),Z]),1.15,"haze");
    }
    const [plus,minus]=supply(k,77,.5,37);
    path([plus,[27,183,82],[27,104,54],[X-42,Y+29,Z]],2.35,"red");
    rod([158,185,38],[282,185,38],12,"ceramic");
    coil([158,185,38],[282,185,38],13,17,2,"copper");
    rod([158,152,38],[282,152,38],3,"chrome");
    for(const u of [158,282])box([u,183,38],8,61,38,"dark");
    // The live contact sweeps a symmetric triangle. Drag its fixed
    // right stop; the moving tap and the meter are observations only.
    const limit=v=>[220+52*v/80,151,59],tap=220+52*ph*rate/80;
    rod([162,151,59],[278,151,59],1.7,"steel");
    box([220-52*rate/80,151,59],5,15,8,"blue");
    box(limit(rate),7,16,10,"hot");
    box([tap,152,38],18,15,21,"brass");
    rod([tap,151,38],[tap,171,38],3.1,"brass");
    path([[X+42,Y+29,Z],[X+42,129,21],[282,129,21],[282,152,38]],2.3,"red");
    path([minus,[118,208,76],[158,185,38]],2.35,"rubber");
    box([380,177,39],101,72,32,"slate");
    dial(k,380,161,59,43,.5+.5*(rate*M/16)*dir);
    for(const j of sides){
      path([[x+32*j,Y+29,Z],[x+32*j,128,6],[380+39*j,129,19],[380+39*j,193,56]],2.35,j<0?"rubber":"red");
      ball([380+39*j,193,56],5,j<0?"rubber":"red");
    }
    mark("一次コイル",[X,Y-29,Z]);
    calibrate(k,"可動二次コイル",1,M,.001,.2,v=>[X+110+113*(.2-v)/.199,Y-29,Z]);
    calibrate(k,"掃引ストッパー",0,rate,.1,80,limit);
    mark("誘導電圧計",[380,161,59]);
  });

  solid("lesson:fresnel-diffraction",(k,{p:[a,z],s:{t,tA,rings}})=>{
    const {box,ball,rod,path,hoop,mark}=k;
    k.view(32,11,[234,116,0],473);
    rail(k);
    const x=165,y=108,Xs=x+52+37*z,r=2+11*a;
    post(k,58,y+8);post(k,x,y+42);post(k,Xs,y+59);
    emitter(k,[31,y,0],[85,y,0],"glow");
    rod([85,y,0],[x,y,0],2.35,"glow");
    // One continuous circular stop prevents gaps between shutter
    // leaves. The thin outer seams remain visible in an oblique view.
    k.lathe([x,y,0],[[r,-2.5],[44,-2.5],[44,2.5],[r,2.5],[r,-2.5]],"slate",X);
    for(let j=0;j<12;j++){
      const a=j*PI/6;
      rod([x+2.6,y+r*cos(a),r*sin(a)],[x+2.6,y+44*cos(a+.32),44*sin(a+.32)],.68,"steel");
    }
    hoop([x+2,y,0],r,1.6,"brass",X);
    hoop([x,y,0],45,2.1,"steel",X);
    rod([Xs-3,y,0],[Xs+2,y,0],63,"dark");
    hoop([Xs+2,y,0],63,2.5,"steel",X);
    // Same computed radial light profile and sRGB transfer as the flat
    // detector, without thresholding dim rings into a different material.
    for(let i=0;i<48;i++){
      const q=rings[round(i*(rings.length-1)/47)];
      const color="#"+[80*q,8+246*q,4+130*q].map(v=>round(v).toString(16).padStart(2,"0")).join("");
      k.lathe([Xs+3,y,0],[[1.24*(i+1),0],[1.24*i,0]],color,X);
    }
    for(let i=0;i<5;i++)if(t>.1*i)ball([85+80*frac(t*1.75+i/5),y,0],2.6,"sun");
    for(let d=(tA*140)%22;d<=min(Xs-x,tA*140);d+=22){
      if(d<3)continue;
      const q=atan(43/(Xs-x));
      path(sample(10,i=>[x+d*cos(q*(2*i-1)),y+d*sin(q*(2*i-1)),0]),1.2,"glow");
    }
    box([x+4,y-r,0],8,5,9,"brass");
    calibrate(k,"円形開口絞り",0,a,.1,2.4,v=>[x+4,y-2-11*v,0]);
    calibrate(k,"可動スクリーン",1,z,.2,6,v=>[x+52+37*v,y-59,0]);
    mark("緑色レーザー",[48,y,0]);
  });

  solid("lesson:bode-low-pass",(k,{p:[f,fc],s:{t,v}})=>{
    const {box,rod,path,mark}=k;
    k.view(15,15,[233,129,0],471);
    base(k,235,213,443,148);
    const turn=u=>(sqrt(u/10)-1)/(sqrt(2000)-1);
    const [hot,ground]=supply(k,72,turn(f));
    box([197,150,-8],123,126,19,"mint");
    path([hot,[106,85,32],[149,115,8],[236,115,8]],2.3,"red");
    path([ground,[131,195,33],[149,188,8],[236,188,8]],2.3,"rubber");
    rod([156,115,8],[193,115,8],8,"ceramic");
    for(const [x,m] of [[162,"red"],[172,"slate"],[183,"brass"]])
      rod([x,115,8],[x+4,115,8],8.7,m);
    // For fixed R, dielectric and plate area, cutoff frequency is
    // proportional to the gap. Lift the lower plate to increase C.
    const plate=v=>[217,136+.004*v,27],gap=plate(fc)[1];
    rod([217,115,8],[217,131,8],2.8,"steel");
    rod([217,gap,8],[217,188,8],2.8,"steel");
    for(const y of [131,gap])box([217,y,8],36,5,36,"copper");
    box(plate(fc),18,7,9,"brass");
    box([362,134,-4],177,157,79,"slate");
    box([362,113,36],158,94,5,"rubber");
    for(let i=0;i<=4;i++){
      rod([290,77+18*i,39],[434,77+18*i,39],.65,"slate");
      rod([290+36*i,77,39],[290+36*i,149,39],.65,"slate");
    }
    for(const [x,c] of [[302,"brass"],[338,"blue"],[388,"steel"],[418,"steel"]])
      rod([x,184,34],[x,184,48],10,c);
    path([[147,115,8],[147,96,35],[268,96,38],[268,172,54],[302,184,48]],2,"brass");
    path([[236,115,8],[247,142,30],[247,208,55],[338,184,48]],2.2,"blue");
    path([[236,188,8],[274,188,8]],2,"rubber");
    for(const [q,p,c] of [[1,0,"sun"],[10**(v/20),atan(f/fc),"ray"]]){
      path(sample(115,u=>[290+144*u,113-34*q*sin(tau*(u*2.5-t*.3)-p),41]),1.5,c);
    }
    calibrate(k,"信号源のつまみ",0,f,10,20000,v=>supplyTip(72,turn(v)),46,t=>10*mix(1,sqrt(2000),t)**2);
    calibrate(k,"可動下極板",1,fc,100,10000,plate);
    mark("2入力オシロ",[362,113,39]);
  });

  solid("lesson:biot-savart-axis",(k,{p:[z,r],s:{t,thN,v}})=>{
    const {box,ball,rod,path,arrow,mark}=k;
    k.view(30,25,[230,118,0],471);
    base(k,239,215,422,177);
    const x=113,y=108,R=29+321*r,px=x+622*z;
    fieldLoop(k,x,y,R,14*t,5);
    box([x,209,0],61,10,68,"dark");
    rod([x,205,0],[x,y+R,0],5,"steel");
    rod([63,y,0],[366,y,0],.86,"smoke");
    rod([px,y,0],[373,y,0],5,"steel",6.7);
    ball([px,y,0],7,"hot");
    rod([364,y,0],[364,210,0],6,"slate");
    rod([x,183,66],[354,183,66],3.5,"steel");
    for(let j=0;j<=7;j++)box([x+31.1*j,181,66],2,6,12,"brass");
    box([px,182,66],16,14,17,"hot");
    for(const i of [x,354])rod([i,184,66],[i,214,66],4.5,"slate");
    compass(k,px,y+31,0,16,thN);
    rod([px,y+36,0],[px,y,0],2,"brass");
    box([411,153,0],73,123,56,"dark");
    dial(k,411,138,34,31,clamp(log10(1+v)/3));
    path([[373,y,0],[395,62,2],[418,94,0]],2.25,"rubber");
    arrow([px,y-19,0],[px+min(110,10*sqrt(v)),y-19,0],2.1,"glow");
    box([x,y-R,0],27,9,12,"brass");
    calibrate(k,"円形コイル",1,r,.03,.2,v=>[x,y-29-321*v,0]);
    calibrate(k,"ホール素子",0,z,0,.35,v=>[x+622*v,y,0]);
    mark("プローブ直下の磁針",[px,y+30,0]);
  });

  solid("lesson:geiger-statistics",(k,{p:[rate,win],s:{liveOn,elapsed,n,flying,ticks,flash,trials,fq,FLIGHT}})=>{
    const {box,ball,rod,path,hoop,mark}=k;
    k.view(17,18,[232,124,0],455);
    base(k,234,214,436,150);
    const x=273+139*(1-fq),y=95;
    box([100,161,-22],105,105,75,"slate");
    dial(k,100,153,20,36,win/60,"hot");
    rod([100,197,16],[100,197,23],7,"dark");
    ball([100,197,24],4+2*flash,flash?"laser":"red");
    path([[100,118,-36],[49,75,-36],[49,75,0],[98,y,0]],2.8,"rubber");
    rod([95,y,0],[126,y,0],21,"dark");
    rod([126,y,0],[233,y,0],23,"glass");
    for(const u of [126,229])hoop([u,y,0],23,3.3,"steel",X);
    rod([125,y,0],[231,y,0],1.7,flash?"sun":"copper");
    if(flash>0)rod([145,y,0],[218,y,0],3+8*flash,"haze");
    rod([225,213,0],[225,y+19,0],4.2,"steel");
    rod([249,201,0],[438,201,0],3.1,"steel");
    rod([x,203,0],[x,y+12,0],4.5,"steel");
    box([x,207,0],25,12,41,"slate");
    rod([x-8,y,0],[x+22,y,0],26,"slate");
    rod([x-12,y,0],[x-8,y,0],12,"brass");
    const shots=liveOn?flying.slice(-20):sample(clamp(round(rate/5),1,10),u=>({age:u*FLIGHT,dy:sin(u*18+trials.length)}));
    for(const {age,dy} of shots){
      const u=clamp(age/FLIGHT);
      ball([mix(x-12,233,u),y+dy*10*(1-u),0],2.5,"ray");
    }
    box([273,197,53],268,31,13,"dark");
    for(const T of ticks.slice(-24))box([148+250*T/win,196,61],1.8,17,1.8,"glow");
    if(liveOn)box([148+250*elapsed/win,196,62],2.1,24,1.6,"sun");
    const last=liveOn?n:trials[trials.length-1];
    if(last!=null)for(let j=0;j<12;j++)ball([138-7*j,113,17],2.7,last&(1<<j)?"glow":"dark");
    mark("ガイガー管",[182,y,0]);
    // The source position follows the live compressed scale. Keeping
    // it as a separate input preserves Poisson counts as observations.
    const slide=v=>[412-139*(sqrt(v)-sqrt(.5))/(sqrt(50)-sqrt(.5)),y,24];
    calibrate(k,"可動式の線源",0,rate,.5,50,slide,24,t=>mix(sqrt(.5),sqrt(50),t)**2);
    const windowPin=(v,r=29)=>[100-r*cos(PI*v/60),153-r*sin(PI*v/60),25];
    rod(windowPin(win,0),windowPin(win),2,"hot");
    ball(windowPin(win),4,"brass");
    calibrate(k,"計数時間",1,win,1,60,v=>windowPin(v),30);
    mark("計数パルスの記録",[272,196,62]);
  });

  solid("lesson:snell",(k,{p:[angle,n1,n2],t,s:{th1,th2,tir,Rf,tHit}})=>{
    const {box,ball,rod,path,prism,mark}=k;
    k.view(20,18,[240,119,0],338);
    const O=[240,115,0],P=(a,R=89)=>[240+R*sin(a),115-R*cos(a),0];
    base(k,240,218,252,108);
    rod([240,115,-41],[240,115,-32],99,"dark");
    box([240,205,-36],69,28,43,"slate");
    for(let j=0;j<24;j++){
      const p=r=>[...P(j*PI/12,r).slice(0,2),-30];
      rod(p(95),p(j%3?88:82),1.33,j%3?"steel":"brass");
    }
    for(const [i,n] of [[0,n1],[1,n2]])if(n>1.001){
      const outline=sample(38,u=>P((u+i-.5)*PI,85).slice(0,2));
      prism(outline,0,57,n<1.4?"glass":"haze");
      path(outline.map(xy=>[...xy,29]),1.25,"steel");
    }
    rod(P(0),P(PI),.7,"smoke");
    rod(P(-PI/2),P(PI/2),1.03,"steel");
    const A=P(-th1),B=P(th1),C=P(PI-th2);
    emitter(k,P(-th1,125),A);
    for(const [a,b,q,dt,delay,m] of [[A,O,1,tHit,0,"sun"],[O,B,Rf,tHit,tHit,"sun"],[O,C,tir?0:1-Rf,tHit*n2/n1,tHit,"ray"]]){
      if(q<.00001)continue;
      rod(a,b,.61+1.53*sqrt(q),m);
      const now=(t-delay)*6.5,frames=dt*6.5;
      for(let j=max(0,Math.ceil(now-frames));j<=now;j++)
        ball(lerp(a,b,(now-j)/frames),1.4+1.35*sqrt(q),"chalk");
    }
    path(sample(30,t=>[...P(-rad(89*t),108).slice(0,2),-34]),2.1,"slate");
    rod([A[0],A[1],-10],[A[0],A[1],-34],2.3,"chrome");
    calibrate(k,"入射レーザー",0,angle,0,89,v=>P(-rad(v),108),30);
    mark("媒質の境界面",O);
    mark("円盤の角度目盛り",[327,115,-30]);
  });

  solid("lesson:mirror",(k,{p:[kind,f,p],r:[q,m],t})=>{
    const {ball,beam,rod,path,hoop,arrow,mark}=k;
    k.view(-19,12,[230,121,0],450);
    rail(k);
    const c=kind==="concave"?1:-1,u=3.4,y=105,x=309,H=12*u,R=2*f*u,D=min(64,R*.82);
    const O=[x-u*p,y-H,0],A=[x,y-H,0],V=[x,y,0],F=[x-c*u*f,y,0];
    post(k,x,y+D);post(k,O[0],y+16);
    rod([O[0],y+17,0],[O[0],O[1]+12,0],8,"ceramic");
    ball(O,5.6,"sun",11,5);ball([O[0],O[1]+6,0],4,"hot");
    const arc=h=>x-c*(R-sqrt(R*R-h*h));
    for(let i=0;i<13;i++){
      const a=D*i/13,b=D*(i+1)/13;
      hoop([arc((a+b)/2),y,0],(a+b)/2,hypot(arc(a)-arc(b),a-b)*.54,"chrome",X);
    }
    hoop([arc(D),y,0],D,3.5,"slate",X);
    beam([x,y+D+2,0],[arc(D),y+D,0],8,9,"brass");
    rod([41,y,0],[433,y,0],.9,"smoke");ball(F,3.1,"ray");
    const has=Number.isFinite(q)&&Number.isFinite(m),img=has?[x-q*u,y-H*m,0]:null;
    const clip=(P,dx,dy)=>{
      const t=min(1,dx>0?(445-P[0])/dx:(25-P[0])/dx,dy>0?(193-P[1])/dy:dy<0?(16-P[1])/dy:1);
      return [P[0]+dx*t,P[1]+dy*t,0];
    };
    for(const P of [[arc(H),A[1],0],V]){
      const slope=has?(img[1]-P[1])/(P[0]-img[0]):H/(p*u);
      const B=clip(P,-380,380*slope);
      path([O,P,B],1.3,"sun");
      if(has&&q<0)rod(P,clip(P,img[0]-P[0],img[1]-P[1]),1.23,"haze");
      const d=frac(t*.6);
      ball(d<.45?lerp(O,P,d/.45):lerp(P,B,(d-.45)/.55),2.65,"chalk");
    }
    if(has&&img[0]>25&&img[0]<445&&img[1]>16&&img[1]<193)
      arrow([img[0],y,0],img,2.5,q>0?"glow":"haze");
    k.box([O[0],190,21],21,14,13,"brass");
    calibrate(k,"ろうそくの移動台",2,p,10,50,v=>[x-u*v,190,22]);
    k.choose(c>0?"凹面鏡":"凸面鏡",[arc(D),y-D,0],0);
    mark("主焦点",F);
  });

  solid("lesson:lens-displacement",(k,{p:[D,f,r],t,s:{clarityNow,recorded,span,ho}})=>{
    const {box,ball,rod,path,mark}=k;
    k.view(-24,13,[236,117,0],453);
    rail(k);
    const l=55,y=103,w=D*1.18,x=l+r*w,screen=l+w,scale=w/span,H=ho;
    // Narrow mounting feet keep the full x/D range usable even with
    // the shortest object–screen distance.
    for(const [cx,cy] of [[l,y+18],[x,y+49],[screen,y+73]]){
      box([cx,196,0],8,12,42,"slate");
      rod([cx,191,0],[cx,cy,0],2.8,"chrome");
    }
    rod([l,y+18,0],[l,y-H+9,0],4.4,"ceramic");
    ball([l,y-H,0],4.2,"sun",8,4);
    k.hoop([x,y,0],49,2.8,"slate",X);
    ball([x,y,0],4.2,"glass",48,48);
    box([x,179,19],11,16,15,"brass");
    rod([x,179,0],[x,179,19],2.6,"steel");
    box([screen+3,y,0],6,148,111,"slate");
    box([screen,y,0],1.7,139,105,"ceramic");
    for(let i=0;i<=D;i+=20)box([l+1.18*i,201,27],1.4,i%100?6:12,2,"steel");
    for(const m of recorded)box([l+1.18*m,197,27],6,16,5,"glow");
    {
      const u=D*r,mag=(D-u)/u;
      const O=[l,y-H,0],dots=[];
      for(const off of [-H,0,H]){
        const P=[x,y+off,0],dy=(D-u)*((off+H)/u-off/f);
        const stop=min(1,dy>0?(89-off)/dy:dy<0?(-89-off)/dy:1);
        const E=[mix(x,screen,stop),y+off+dy*stop,0];
        path([O,P,E],1.22,"sun");
        const first=hypot(x-l,off+H),last=hypot(E[0]-x,E[1]-P[1]),d=t*130*scale;
        if(d>0){
          const k=frac(d/(first+last))*(first+last);
          ball(k<first?lerp(O,P,k/first):lerp(P,E,(k-first)/last),2.5,"hot");
        }
        if(abs(E[1]-y)<69&&stop===1){dots.push(E[1]);ball([screen-2,E[1],0],2.8,"hot");}
      }
      if(dots.length){
        const lo=min(...dots),hi=max(...dots);
        if(hi-lo>1)rod([screen-2,lo,0],[screen-2,hi,0],4.8,"haze");
        if(clarityNow>.1&&mag*H<=68)ball([screen-2,clamp(y+mag*H,y-62,y+62),0],1.8,"hot",min(9,3+4*mag),3+8*(1-clarityNow));
      }
    }
    calibrate(k,"可動レンズ台",2,r,.05,.95,v=>[l+v*w,179,24]);
    calibrate(k,"スクリーン位置",0,D,160,320,v=>[l+v*1.18,40,0]);
    mark("物体・投影面距離",[l+.5*w,201,27]);
  });

  solid("lesson:diffraction",(k,{p:[a,nm],r:[h],t,s:{lit,Ldist,wlOrigin}})=>{
    const {box,rod,path,mark}=k;
    k.view(33,13,[233,117,0],468);
    rail(k);
    const y=106,x=161,d=255,g=5+.232*(a-20),c=waveColor(nm),wl=12+(nm-400)*.04;
    post(k,55,y+12);post(k,x,y+63);post(k,x+d,y+76);
    emitter(k,[26,y,0],[82,y,0],c);
    rod([82,y,0],[94,y,0],7,"glass",24);
    for(const j of sides){
      box([x,y+j*(68+g)/2,0],7,68-g,86,"slate");
      box([x,y+j*g,0],9,3,85,"chrome");
      rod([x,y-70,44*j],[x,y+70,44*j],3.1,"brass");
    }
    box([x+d,y,0],5,151,114,"dark");
    const reach=t?(t*170-wlOrigin)*d/max(Ldist,1):d;
    const half=71*h/96;
    // Dark fringes lie at integer multiples of the first minimum.
    // Draw the central ray and side-lobe maxima instead (tan β = β).
    for(const i of [0,-1.4303,1.4303,-2.459,2.459,-3.4709,3.4709]){
      const dh=half*i,cl=clamp(reach/d);
      if(abs(dh)>70)continue;
      if(cl>0)rod([x,y,0],[x+d*cl,y+dh*cl,0],i?.85:1.25,i?"haze":c);
    }
    for(let j=0;j<4;j++){
      const r=frac((170*t+j*wl)/(4*wl))*min(64,64*(t?clamp(170*t/max(1,wlOrigin)):1));
      rod([94+r,y-31,0],[94+r,y+31,0],1.5,c);
    }
    for(let r=frac(reach/wl)*wl;r<min(d,reach);r+=wl){
      if(r<3)continue;
      const b=atan(min(half*1.6,70)/d);
      path(sample(10,u=>[x+r*cos(b*(u*2-1)),y+r*sin(b*(u*2-1)),0]),1.5,c);
    }
    // Use the stage's ±96 mm display window. Reduce brightness away from the central maximum.
    if(lit>0)for(let i=-40;i<=40;i++){
      const q=i/40*PI*71/half,intensity=i?(sin(q)/q)**2:1;
      if(intensity<.001)continue;
      box([x+d+3,y+i*71/40,0],2.3,1.8,80,waveColor(nm,sqrt(lit*intensity)));
    }
    const edge=v=>[x,y-5-.232*(v-20),45];
    box(edge(a),13,8,14,"brass");
    calibrate(k,"スリットの上刃",0,a,20,120,edge);
    mark("回折像のスクリーン",[x+d,y,0]);
    mark("ビームエキスパンダー",[91,y,0]);
  });

  solid("lesson:polarization",(k,{p:[deg],t,s:{ratio,I}})=>{
    const {ball,rod,hoop,mark}=k;
    k.view(26,13,[236,116,0],458);
    rail(k);
    const a=rad(deg),y=106;
    post(k,48,y+9);post(k,407,y+40);
    emitter(k,[24,y,0],[77,y,0]);
    for(const [x,b] of [[157,0],[285,a]]){
      post(k,x,y+43);
      hoop([x,y,0],47,4,"slate",X);
      rod([x-2,y,0],[x+2,y,0],44,"haze");
      for(let l=-30;l<=30;l+=20){
        const h=sqrt(44*44-l*l);
        const p=j=>[x,y+l*sin(b)-j*h*cos(b),l*cos(b)+j*h*sin(b)];
        rod(p(-1),p(1),.9,"steel");
      }
      const P=f=>[x,y-f*cos(b),f*sin(b)];
      rod(P(-43),P(43),2,"brass");
      ball(P(48),5,x===157?"steel":"hot");
    }
    for(const [l,r,amp,m] of [[78,157,29,"sun"],[157,285,21,"ray"],[285,388,21*cos(a),"glow"]]){
      if(abs(amp)<1e-5)continue;
      rod([l,y,0],[r,y,0],1+abs(amp)/12,m);
      for(let x=l+7;x<r-6;x+=16){
        const index=floor((x-70*t)/32);
        const ang=l<100?PI*frac(sin(index*127.1+311.7)*43758.5453):l===157?0:a;
        const u=amp*cos(tau*(x-70*t)/64);
        rod([x,y,0],[x,y-u*cos(ang),u*sin(ang)],1.63,m);
      }
    }
    rod([386,y,0],[429,y,0],32,"dark");
    rod([383,y,0],[386,y,0],19,I<.001?"slate":"haze");
    if(I>.0001)ball([385,y,0],3,"glow",15*sqrt(I),15*sqrt(I));
    dial(k,411,y,38,32,ratio,"glow");
    mark("偏光子",[157,y-45,0]);
    const pin=v=>[285,y-48*cos(rad(v)),48*sin(rad(v))];
    for(let j=0;j<=6;j++)rod([285,y-52*cos(j*PI/6),52*sin(j*PI/6)],
      [285,y-57*cos(j*PI/6),57*sin(j*PI/6)],1.3,"brass");
    calibrate(k,"回転式の検光子",0,deg,0,180,pin,36);
    mark("相対光強度計",[411,y,38]);
  });

  solid("lesson:dispersion",(k,{p:[angle],t,s:{A,B,C,S,P,Sc,aim,half,rays}})=>{
    const {box,ball,rod,path,prism,mark}=k;
    k.view(17,13,[231,114,0],448);
    base(k,235,220,423,135);
    // Anchor the prism instead of sliding the whole bench with the
    // source. Its first-face inward normal is 30° below horizontal.
    const scale=84/(C.x-B.x);
    const map=p=>[171+scale*(p.x-P.x),64+scale*(p.y-P.y),0];
    const [a,b,c,s,p,scr]=[A,B,C,S,P,Sc].map(map);
    const corners=[a,b,c].map(o=>o.slice(0,2));
    prism(corners,0,69,"glass");
    for(const j of sides)path([...corners,corners[0]].map(([x,y])=>[x,y,j*34.5]),1.28,"steel");
    for(const x of [b[0]+9,c[0]-9]){
      rod([x,218,-35],[x,b[1],-35],4.2,"steel");
      box([x,b[1],-31],11,6,18,"brass");
    }
    const L=hypot(p[0]-s[0],p[1]-s[1]),D=(d)=>lerp(s,p,d/L);
    emitter(k,D(-33),s,"chalk");
    rod(D(-18),[D(-18)[0],218,0],4.2,"steel");
    rod(s,p,2.58,"chalk");
    const u=half*scale;
    box(scr,6,u*2,95,"ceramic",atan2(aim.y,aim.x));
    rod([scr[0]-u*aim.y,scr[1]+u*aim.x,0],[scr[0]-u*aim.y,218,0],3.5,"steel");
    for(const r of rays){
      const points=r.inner.map(map),m=waveColor(r.nm);
      path(points,1.12,m);
      let remain=(t*190*scale-L)/r.n;
      for(let j=1;j<points.length;j++){
        const a=points[j-1],b=points[j],d=hypot(a[0]-b[0],a[1]-b[1]);
        if(remain>=0&&remain<=d)ball(lerp(a,b,remain/d),2.71,m);
        remain-=d;
      }
      if(!r.end)continue;
      const O=map(r.Q),Q=map(r.end),dx=Q[0]-O[0],dy=Q[1]-O[1];
      const len=hypot(dx,dy),f=min(1,dx>0?(459-O[0])/dx:dx<0?(10-O[0])/dx:1,dy>0?(214-O[1])/dy:dy<0?(9-O[1])/dy:1);
      rod(O,lerp(O,Q,f),1.45,m);
      if(remain>0&&f>0)ball(lerp(O,Q,frac(remain*r.n/(len*f))*f),2.8,m);
      if(f===1&&abs(Q[0]-scr[0])*abs(aim.y)+abs(Q[1]-scr[1])*abs(aim.x)<u)
        rod([Q[0]-3,Q[1]-2,-18],[Q[0]-3,Q[1]-2,18],1.48,m);
    }
    if(t>0)ball(lerp(s,p,frac(t*190*scale/L)),3.1,"chalk");
    const source=v=>[p[0]-(L+18)*cos(rad(30-v)),p[1]-(L+18)*sin(rad(30-v)),0];
    path(sample(25,u=>[...source(20+50*u).slice(0,2),-23]),1.9,"chrome");
    calibrate(k,"白色光源箱",0,angle,20,70,source,25);
    mark("分散プリズム",a);
    mark("スペクトル投影面",scr);
  });

  solid("lesson:grating",(k,{p:[lines,nm],t,s:{half,scr,gx,wl,tIn,yTop,height,cy,visible}})=>{
    const {box,ball,rod,mark}=k;
    k.view(23,16,[233,115,0],466);
    rail(k);
    const x=155,y=107,col=waveColor(nm),scale=min(245/(scr-gx),79/half),d=scale*(scr-gx),r=x+d;
    post(k,62,y+6);post(k,x,y+47);post(k,r,y+scale*half);
    emitter(k,[32,y,0],[90,y,0],col);
    rod([90,y,0],[x,y,0],1.94,col);
    box([x,y,0],4,96,75,"glass");
    for(const j of sides)box([x,y,39*j],9,101,6,"slate");
    // A magnified ruled section uses d = 1 / line density. A four-pitch
    // gauge is longer and easier to grasp than a single close pair.
    const pitch=v=>1850/v,first=y-39;
    for(let h=first;h<=y+44;h+=pitch(lines))box([x,h,0],3,1.35,73,"steel");
    const jaw=v=>[x+6,first+4*pitch(v),43];
    rod([x+6,first,43],jaw(lines),1.8,"brass");
    box([x+6,first,43],13,5,10,"chrome");
    box(jaw(lines),16,7,13,"brass");
    box([r,y,0],5,scale*height,104,"dark");
    for(let m=-visible-1;m<=visible+1;m++){
      const s=m*nm*lines*1e-6;
      if(abs(s)>1)continue;
      const a=asin(s),dy=d*tan(a),h=scale*half;
      if(abs(a)>.9)continue;
      const hit=dy>=scale*(yTop-cy+4)&&dy<=scale*(yTop+height-cy-4);
      const H=hit?dy:Math.sign(m)*h,L=hit?d:H/tan(a),len=hypot(H,L);
      const start=[x,y,0],end=[x+L,y+H,0];
      rod(start,end,m===0?1.92:1.03,hit?col:"haze");
      const sAfter=(t-tIn)*260*scale,lit=t?clamp((sAfter-len)/(24*scale)):1;
      if(hit&&lit>0){
        ball([r+3,y+H,0],3,col,lit*(m?3.1:4.2),7*lit);
        ball([r-3,y+H,0],2.8,col,lit*2.9,6*lit);
      }
      if(t>tIn){
        const p=lerp(start,end,frac(sAfter/len));
        rod([p[0]-sin(a)*.31*wl,p[1]+cos(a)*.31*wl,0],[p[0]+sin(a)*.31*wl,p[1]-cos(a)*.31*wl,0],1.3,col);
      }
    }
    calibrate(k,"格子4周期の幅",0,lines,100,600,jaw,25);
    mark("回折光の投影面",[r,y-46,0]);
    mark("平行レーザー光源",[55,y,0]);
  });

  solid("lesson:buoyancy",(k,{p:[rho,fluid],s:{topY,surf,boxH,bottom,fb,sub,held,supported}})=>{
    const {box,ball,rod,path,hoop,arrow,mark}=k;
    k.view(-14,17,[212,130,0],404);
    base(k,214,219,375,170);
    const level=surf,bed=216,h=54,w=h*84/64;
    const y=level+h/2+(topY-surf)*(topY<surf?h/boxH:(bed-level-h)/max(1,bottom-surf-boxH));
    box([240,(bed+level)/2,0],267,bed-level,133,fluid<900?"haze":"water");
    for(const j of sides){
      box([240+136*j,138,0],5,156,141,"glass");
      box([240,138,j*69],276,156,4,"glass");
      rod([102,60,69*j],[378,60,69*j],2,"steel");
    }
    for(let i=0;i<6;i++)box([357,level+20*i,72],i%2?11:19,1.8,1.6,"steel");
    // The side cassette meters ballast for a fixed-volume test body. A
    // floating, neutrally suspended or grounded body keeps the same grip.
    const load=rho/2000,fill=40*load,stop=v=>[64,193-120*v/2000,37];
    box([240,y,0],w,h,w,rho>1100?"slate":rho>=790?"steel":"wood");
    box([240,y,w/2+.6],20,42,1.8,"dark");
    box([240,y+20-fill/2,w/2+2],16,fill,2.7,"brass");
    for(let i=1;i<=9;i++)box([222,y+h*(.5-i/10),w/2],i===5?14:7,1.28,2.6,"chalk");
    box([61,206,0],60,22,75,"dark");
    box([61,129,-20],42,138,16,"slate");
    box([61,193-60*load,2],30,120*load,26,"brass");
    for(const j of sides)rod([61+20*j,195,4],[61+20*j,61,4],2.7,"chrome");
    for(let i=1;i<=10;i++)box([61,193-12*i,18],i%5?24:36,1.7,2,"steel");
    box([61,stop(rho)[1],2],52,7,39,"dark");
    rod([64,stop(rho)[1],19],stop(rho),8,"brass");
    const f=32/max(1,fb),u=w*.36;
    arrow([240-u,y,w/2+6],[240-u,y+f,w/2+6],1.95,"hot");
    const centre=y+h*(1-sub)/2;
    if(fb>0)arrow([240+u,centre,w/2+6],[240+u,centre-f*fb,w/2+6],1.95,"glow");
    if(supported)arrow([240,bed,w/2+6],[240,bed-f*(1-fb),w/2+6],1.9,"ray");
    if(held&&abs(fb-1)>.005){
      const a=y+(fb>1?-1:1)*h/2;
      arrow([240,a,w/2+6],[240,a+f*(fb-1),w/2+6],1.85,"uv");
    }
    if(held){
      for(const j of sides)path([[240+j*w*.54,y,0],[240+j*w*.54,y-h*.64,0],[240,18,0]],3.1,"brass");
      ball([240,18,0],8,"dark");
    }
    if(sub>0&&sub<1)hoop([240,level,0],w*.84,1.2,"haze",Y);
    calibrate(k,"おもりカセット",0,rho,200,2000,stop);
    mark("物体の浸水目盛り",[240,y,w/2]);
    mark("水槽の液面",[304,level,0]);
  });

  solid("lesson:spring-scale-buoyancy",(k,{p:[rho,V,pct,fluid],r:[,T],s:{xr,bob,boxH,capacity,effective,loose}})=>{
    const {box,rod,path,hoop,coil,mark}=k;
    k.view(22,14,[224,122,0],355);
    base(k,219,217,303,165);
    const x=256,level=150,h=45*Math.cbrt(V/800),w=h*1.29,eq=level-(1-effective)*h;
    const stretch=clamp(xr/capacity),end=eq+bob*h/boxH,start=max(20,eq-54-22*clamp(T/capacity));
    tube(k,x,216,0,78,82,64,fluid==="800"?"haze":"water");
    rod([103,217,0],[103,9,0],5,"chrome");
    rod([103,217,0],[103,205,0],22,"dark");
    rod([103,13,0],[x+17,13,0],4,"steel");
    rod([103,8,0],[103,24,0],9,"brass");
    // Lower the suspension stop. The block is free to lift off the
    // requested position if the line goes slack in the denser liquid.
    const lift=f=>[133,28+.66*f,16],trolley=lift(pct);
    for(let i=0;i<=4;i++)box([115,lift(25*i)[1],8],i%2?10:17,1.7,4,"steel");
    rod([103,trolley[1]-7,0],[103,trolley[1]+7,0],10,"slate");
    rod([103,trolley[1],0],trolley,5,"steel");k.ball(trolley,10,"brass");
    rod([151,13,0],[151,95,0],3.4,"chrome");
    rod([130,trolley[1],0],[151,trolley[1],0],4,"dark");
    for(const a of [151,x])rod([a,13,-4],[a,13,4],8.5,"brass");
    // A rack winds the suspension drum; the two vertical runs are
    // not the loose ends of a single cord over a fixed pulley.
    for(let j=0;j<8;j++)box([150,25+9*j,4],8,2,4,"steel");
    rod([151,13,10],[x,13,10],2.3,"steel");
    rod([x,13,-9],[x,13,12],10,"dark");
    for(const z of sides)hoop([x,13,11*z],10.5,2,"brass");
    rod([x,13,0],[x,start,0],1.75,"dark");
    rod([x,start,0],[x,start+35,0],13,"glass");
    rod([x,start-4,0],[x,start,0],13,"slate");
    coil([x,start,0],[x,end-18,0],8,9,1.65,"brass");
    rod([x,end-18,0],[x,end-12,0],10,"steel");
    hoop([x,end-7,0],6.5,1.6,"dark");
    for(let i=0;i<=4;i++)box([x+17,start+i*8,0],9,1.4,5,"steel");
    rod([x+9,start+32*stretch,5],[x+23,start+32*stretch,5],1.8,"red");
    box([x,end+h/2,0],w,h,w,rho>5000?"slate":rho<2000?"ceramic":"steel");
    if(loose)path([[x,end-7,0],[x+7,end-3,0],[x,end,0]],1.2,"dark");
    dial(k,130,135,20,32,stretch,"hot");box([127,137,0],49,49,24,"slate");
    mark("ばねばかり",[x,start+18,0]);
    calibrate(k,"浸漬ストッパー",2,pct,0,100,lift);
    const tab=[x+58,166,58],marking=fluid==="800"?"brass":fluid==="1260"?"slate":"water";
    box(tab,29,22,7,"dark");
    box([tab[0],166,63],22,15,4,marking);
    const count=fluid==="800"?1:fluid==="1260"?3:2;
    for(let j=0;j<count;j++)box([tab[0]+(j-(count-1)/2)*6,166,66],2.6,10,1.5,"chalk");
    k.choose("液体槽の交換",[tab[0],166,66],3);
    mark("試料金属ブロック",[x,end+h/2,0]);
  });

  solid("lesson:bernoulli",(k,{p:[,ratio],r:[,dP],s:{parts}})=>{
    const {box,ball,rod,path,hoop,prism,mark}=k;
    k.view(18,14,[240,123,0],464);
    base(k,240,216,422,141);
    // The stage's area ratio applies to height. This is a rectangular channel of constant depth.
    const y=151,x=u=>44+392*u;
    const h=u=>abs(u-.5)>.16?33:33*(1-(1-1/ratio)*cos((u-.5)*PI/.32));
    const edge=(j,n)=>sample(56,u=>[x(u),y+j*(h(u)+n)]);
    prism([...edge(-1,0),...edge(1,0).reverse()],0,56,"water");
    for(const j of sides)prism([...edge(j,0),...edge(j,5).reverse()],0,63,"glass");
    for(const p of [.12,.5,.88]){
      const low=y-h(p)-8,top=mix(45,low,p===.5?dP/(dP+20000):0);
      rod([x(p),y-h(p),0],[x(p),26,0],9.5,"glass");
      rod([x(p),y-h(p),0],[x(p),top,0],7,"water");
      hoop([x(p),26,0],10,1.8,"steel",Y);
      hoop([x(p),top,0],7,1.55,"glow",Y);
      if(p!==.5)box([x(p),202,0],31,28,51,"slate");
    }
    for(const j of sides){
      const z=31*j;
      for(const s of sides)path(edge(s,4).map(([x,y])=>[x,y,z]),1.7,"steel");
      for(const u of [.05,.95])box([x(u),y,z],12,78,5,"dark");
    }
    for(let i=0;i<parts.length;i+=2){
      const p=parts[i];
      ball([x(p.x),y+p.y*max(1,h(p.x)-3),17*sin(i)],2.5,i%4?"ray":"chalk");
    }
    mark("入口の圧力測定管",[x(.12),45,0]);
    // A slotted lever magnifies jaw travel. The pin at x=240 rides
    // on the lower jaw, 30 units from the pivot in projection.
    const pin=v=>y+5+33/v,pivot=[210,170,43],handle=v=>{
      const a=atan2(pin(v)-170,30);
      return [210+105*cos(a),170+105*sin(a),43];
    };
    for(const j of sides){
      const yy=y+j*(pin(ratio)-y);
      box([240,yy,0],13,5,78,"steel");
      rod([240,yy,36],[240,yy,49],4.4,"brass");
    }
    box([210,193,49],9,46,8,"slate");
    rod(pivot,handle(ratio),3.4,"slate");
    rod(pivot,[210,170,53],5,"brass");ball(handle(ratio),9,"brass");
    calibrate(k,"絞りレバー",1,ratio,1.5,4,handle,25);
    mark("出口の圧力測定管",[x(.88),45,0]);
  });

  solid("lesson:gas-laws",(k,{p:[mode,V,setting],r:[P,,T],s:{Vs,mol,flashes}})=>{
    const {box,ball,rod,path,hoop,mark}=k;
    k.view(23,14,[231,119,0],354);
    base(k,238,217,305,172);
    const x=189,iso=mode==="iso",top=194-123*clamp(Vs/3.2,.1,1),n=max(1,round(P/110));
    box([x,206,0],166,22,147,"dark");
    rod([x,196,0],[x,191,0],69,iso?"steel":T>345?"hot":"brass");
    rod([x,192,0],[x,68,0],64,"glass");
    hoop([x,68,0],64,2.5,"steel",Y);
    rod([x,top,0],[x,top-10,0],61,"steel");
    hoop([x,top-5,0],61,2.25,"rubber",Y);
    rod([x,top-10,0],[x,top-23,0],6,"chrome");
    for(let i=0;i<n;i++)rod([x,top-23-i*6,0],[x,top-28-i*6,0],36,i%2?"slate":"brass");
    for(const [i,m] of mol.entries()){
      const a=m.x*2-1,z=54*sqrt(max(0,1-a*a))*sin(i*2.37);
      ball([x+56*a,mix(top+3,190,m.y),z],2.9,m.flash>0?"sun":T>360?"hot":"ray");
    }
    for(const hit of flashes.slice(-8))
      ball([x+54*(2*hit.x-1),top+1,0],4.5*hit.a,"sun");
    thermometer(k,285,189,0,152,(T-120)/360);
    rod([285,214,0],[285,188,0],10,"dark");
    box([343,155,-6],71,120,46,"slate");
    dial(k,343,129,23,32,P/800,"sun");
    path([[251,185,0],[260,185,36],[312,185,36],[323,185,16]],2.9,"steel");
    if(!iso)hoop([x,193,0],66,2.2,T>300?"laser":"ray",Y);
    // In running mode the massive piston can overshoot, so the grip
    // sits on its volume stop, not on the transient molecular boundary.
    const stop=v=>[x,189-123*v/3.2,74],heat=t=>[x-51+102*(t-120)/360,206,85];
    if(iso){
      rod([x-17,stop(3.2)[1],66],[x-17,stop(.8)[1],66],2.5,"chrome");
      for(let j=0;j<=6;j++)box([x-19,stop(.8+.4*j)[1],68],j%2?9:14,1.8,3,"slate");
      box([x-6,stop(V)[1],67],34,7,10,"slate");
      rod([x,stop(V)[1],65],stop(V),8.5,"brass");
      calibrate(k,"体積ストッパー",1,V,.8,3.2,stop);
    }else{
      rod([x-52,206,76],[x+52,206,76],3.8,"steel");
      for(let j=0;j<=8;j++)box([x-51+j*12.75,199,76],3.2,6,3,j<4?"ray":j===4?"chalk":"hot");
      box(heat(setting),15,17,15,"brass");
      calibrate(k,"加熱板の温度",2,setting,120,480,heat);
      mark("おもり付きピストン",[x,top-8,0]);
    }
    const toggle=[343+(iso?-11:11),181,32];
    box([343,181,20],47,18,7,"rubber");
    box(toggle,18,15,17,iso?"steel":"brass");
    k.choose("等温／定圧",toggle,0);
    mark("分子の衝突面",[x,top,45]);
    mark("気体圧力計",[343,129,23]);
  });

  solid("lesson:heat",(k,{p:[t1,m1,t2,m2],s:{running,tRun,T1,T2}})=>{
    const {box,ball,rod,hoop,arrow,mark}=k;
    k.view(18,15,[230,128,0],438);
    const d=T1-T2,x=230;
    base(k,x,215,418,152);
    const contact=running||tRun>0;
    if(contact)box([x,150,0],20,128,99,"copper");
    for(const [j,m,T] of [[-1,m1,T1],[1,m2,T2]]){
      const w=42*m,a=x+j*(10+w/2),probe=x+j*(13+w*.33);
      box([a,160,0],w,104,98,T<40?"water":"haze");
      box([a+j*(2+w/2),144,0],4,138,108,"glass");
      for(const i of sides){
        box([a,144,i*51],w+4,138,4,"glass");
        rod([a-j*w/2,75,i*53],[a+j*(w/2+3),75,i*53],2.25,"steel");
      }
      thermometer(k,probe,188,23,158,T/100);
      // The coloured back and meniscus share the 2D temperature scale.
      const shade="#"+[60+1.95*T,120-.6*T,220-2*T].map(q=>round(clamp(q,0,255)).toString(16).padStart(2,"0")).join("");
      box([a,160,-47],w*.92,100,2,shade);
      box([a,108,48],w,2.2,2,shade);
      // Vary volume at constant liquid depth and keep the thermometer's
      // initial-temperature collar separate from the live red column.
      const side=M=>[x+j*(36+42*M),119,58],slot=v=>[probe,185-1.52*v,34];
      const axis=j<0?0:2,initial=j<0?t1:t2;
      rod([a+j*w/2,119,47],side(m),3.8,"chrome");
      box(side(m),11,24,13,"brass");
      for(let n=1;n<=8;n++)box([x+j*(10+n*21),214,64],2.4,2,n%2?9:18,"chrome");
      hoop([probe,slot(initial)[1],23],8,2,"slate",Y);
      box(slot(initial),16,6,7,"brass");
      calibrate(k,j<0?"左の初温リング":"右の初温リング",axis,initial,0,100,slot);
      calibrate(k,j<0?"左の水量板":"右の水量板",axis+1,m,.5,4,side);
    }
    if(running&&abs(d)>.1){
      const j=Math.sign(d),u=min(47,min(m1,m2)*34);
      for(const y of [130,155,180]){
        arrow([x-j*u,y,31],[x+j*u,y,31],1+3*clamp(abs(d)/60),"hot");
        ball([x+j*u*(frac(tRun*1.5+y*.013)*2-1),y,31],3.2,"sun");
      }
    }
    if(contact)mark("熱を伝える銅板",[x,102,0]);
  });

  solid("lesson:thermo1",(k,{p:[Q,W],r:[energy],s:{tt,T,gasH,cylH}})=>{
    const {box,ball,rod,hoop,arrow,mark}=k;
    k.view(21,12,[238,120,0],358);
    base(k,239,217,310,171);
    const x=218,top=187-130*gasH/cylH,heater=Q>=0;
    box([x,203,0],176,29,151,"dark");
    rod([x,191,0],[x,186,0],69,heater?(Q?"hot":"steel"):"blue");
    if(!heater)for(let j=0;j<6;j++)box([x-62+24*j,186,57],18,12,17,"haze",j*.15);
    rod([x,187,0],[x,55,0],60,"glass");
    hoop([x,55,0],60,2.2,"brass",Y);
    rod([x,top,0],[x,top-11,0],57,"steel");
    hoop([x,top-4,0],57,2,"rubber",Y);
    rod([x,top-11,0],[x,top-33,0],6,"chrome");
    for(const i of [0,1])rod([x,top-33-10*i,0],[x,top-42-10*i,0],35,i?"dark":"slate");
    // Match the cylinder's reproducible 34-particle field and its temperature-dependent clock.
    let seed=7;
    const random=()=>((seed=(seed*1664525+1013904223)|0)>>>8)/0xffffff;
    for(let i=0;i<34;i++){
      const time=tt*sqrt(T/300)*1.6;
      const u=frac(random()+time*(20+random()*40)*(random()<.5?1:-1)/100);
      const v=frac(random()+time*30*random()/max(1,gasH-12));
      const z=sqrt(max(0,1-(2*u-1)**2))*sin(2.4*i);
      ball([x+100*u-50,mix(top+4,183,v),44*z],2.8,energy>0?"hot":energy<0?"ray":"chalk");
    }
    thermometer(k,337,195,0,151,(T-120)/360);
    rod([337,217,0],[337,194,0],12,"steel");
    // The two sides of the thermal contact strip have a common zero.
    const plate=v=>[209+.8*v,203,85],shaft=v=>[x,187-130*(.48+.0031*v)-36,43];
    for(const v of [-50,100])rod(plate(0),plate(v),3.2,v<0?"ray":"laser");
    box([209,203,82],3,22,6,"chalk");
    box(plate(Q),12,17,14,"brass");
    rod([x,top-36,22],shaft(W),7,"steel");
    box(shaft(W),34,10,14,"brass");
    for(const v of [-50,0,50,100])box([x+49,shaft(v)[1],0],v===0?20:9,1.65,6,"steel");
    if(Q)arrow([x-63,182+Math.sign(Q)*19,77],[x-63,182-Math.sign(Q)*19,77],1.2+abs(Q)/50,heater?"laser":"ray");
    if(W)arrow([x+72,top+12,0],[x+72,top+12-W*.52,0],2.7,"glow");
    calibrate(k,"加熱・冷却板",0,Q,-50,100,plate);
    calibrate(k,"仕事量の取っ手",1,W,-50,100,shaft);
    mark("気体温度計",[337,66,0]);
  });

  solid("lesson:heat-engine-principle",(k,{p:[heat,waterML],s:{stage,pRatio,bubble,elapsed,waterH,tubeH,corkW,cx0,cy0,fog,angle,tilt,th}})=>{
    const {ball,rod,path,hoop,mark}=k;
    k.view(20,14,[225,121,0],322);
    base(k,220,219,275,144);
    const x=213,y=167,h=111,v=h/tubeH;
    const P=(w,d,z=0)=>[x+w*cos(tilt)-d*sin(tilt),y+w*sin(tilt)+d*cos(tilt),z];
    const n=[-sin(tilt),cos(tilt),0];
    rod([127,219,0],[127,37,0],5,"steel");
    rod([127,219,0],[127,211,0],22,"slate");
    rod([127,78,0],P(0,-h+22),4,"brass");
    hoop(P(0,-h+22),22,3,"steel",n);
    rod(P(0,-h),P(0,-19),21,"glass");
    ball(P(0,-19),21,"glass");
    hoop(P(0,-h),21,2,"chrome",n);
    const water=waterH*v,level=ml=>water+(ml-waterML)*h*.4/40;
    const lip=ml=>P(-27,-level(ml),13);
    for(let i=5;i<=40;i+=5)rod(P(-20,-level(i),13),P(i%10?-26:-31,-level(i),13),1.1,"steel");
    hoop(P(0,-water),21,1.8,"ray",n);
    ball(lip(waterML),6.6,"brass");
    // Follow the rounded floor of the test tube, including small
    // amounts that do not reach the end of the hemispherical bottom.
    const profile=sample(10,u=>{
      const d=mix(1.5,min(20,water),u);
      return [sqrt(max(0,18.5**2-(20-d)**2)),d];
    });
    if(water>20)profile.push([18.5,water]);
    profile.push([0,water]);
    k.lathe(P(0,0),profile,"water",n.map(q=>-q));
    if(stage===1||stage===2)for(let i=0;i<round(3+heat/18);i++){
      const a=frac(bubble+i*.37);
      ball(P((i%2?1:-1)*(3+i*7%10),-water+(1-a)*max(2,water-13*v),7*sin(i*1.4)),1.6+i%3,"chalk");
    }
    const C=P(cx0*v,cy0*v),spin=angle+tilt;
    if(C[0]<386&&C[1]>5){
      const end=d=>[C[0]-d*sin(spin),C[1]+d*cos(spin),0];
      rod(end(7),end(-10),17+th*.03,"wood",21+th*.03);
      hoop(end(-6),21+th*.03,1.55,"brass",[-sin(spin),cos(spin),0]);
    }
    if(fog>.02)for(let i=0;i<16;i++){
      const a=i*PI/8+elapsed*.8,r=12+(i%5)*7+fog*30;
      ball(P(cos(a)*r*.53,-h-16+sin(a)*r*.31,sin(i*2.2)*22),2.5+i%3,"haze");
    }
    ball([x+4,202,0],24,"glass",17,23);
    ball([x+4,207,0],19,"haze",11,18);
    rod([x+4,188,0],[x+4,183,0],7,"steel");
    if(heat>5&&stage<3)ball([x+4,181-heat*.056,0],3+heat*.055,"hot",4+heat*.085,5);
    const lever=watts=>{
      const a=rad(-68+1.36*watts);
      return [x+34+27*sin(a),198-27*cos(a),28];
    };
    rod([x+4,186,0],[x+34,198,0],3.7,"steel");
    rod([x+34,198,0],[x+34,198,28],8,"slate");
    rod([x+34,198,28],lever(heat),3.4,"steel");ball(lever(heat),8,"brass");
    rod([345,219,0],[345,91,0],5,"slate");
    dial(k,345,96,12,33,clamp(pRatio),"laser");
    path([P(18,-h+33),[258,89,-3],[313,88,-3]],2.3,"steel");
    calibrate(k,"水量リング",1,waterML,5,40,lip);
    calibrate(k,"火力レバー",0,heat,0,100,lever,20);
    if(C[0]<386&&C[1]>5)mark("コルク栓",C);
    else mark("試験管の口",P(0,-h));
  });

  solid("lesson:wave-types",(k,{p:[mode,f,A],s:{t,W}})=>{
    const {box,ball,rod,path,arrow,mark}=k;
    k.view(20,16,[239,113,0],463);
    base(k,237,211,434,104);
    const a=54,b=422,y=113,kx=tau*f/(.3*(W-68));
    const phase=x=>kx*(x-34)-tau*f*t;
    if(mode==="trans"){
      const pt=x=>[mix(a,b,(x-30)/(W-64)),y+4.7*A*sin(phase(x))*min(1,(W-34-x)/30),0];
      path(sample(112,u=>pt(30+u*(W-64))),2.7,"wood");
      for(let j=0;j<14;j++){
        const P=pt(40+j*(W-80)/13);
        ball(P,j===4?6:3.9,j===4?"laser":"brass");
        if(j===4){
          rod([P[0],y-4.7*A,-7],[P[0],y+4.7*A,-7],1.1,"haze");
          mark("横波の目印",P);
        }
      }
      for(const x of [a,b])rod([x,211,-12],[x,55,-12],4.8,"steel");
      rod([b,y,-12],[b,y,0],6,"brass");
      const P=pt(30);
      box([a,P[1],-8],22,17,28,"mint");
      box([a,185,-11],45,52,42,"dark");
      rod([a,165,-10],[a,P[1],-10],4,"chrome");
      const limit=v=>[a-18,y-4.7*v,9];
      rod([a-18,y+44,9],[a-18,y-48,9],3.1,"steel");
      for(const j of sides)box([a-18,y+j*4.7*A,9],16,8,11,"brass");
      calibrate(k,"上下の振幅",2,A,2,9,limit);
      mark("ロープの固定柱",[b,y,0]);
    }else{
      const amp=A*(b-a)/300;
      const pos=u=>mix(a,b,u)+amp*sin(phase(34+u*(W-68)));
      const wire=u=>[pos(u),y+21*cos(59*tau*u),21*sin(59*tau*u)];
      path(sample(590,wire),1.62,"steel");
      path(sample(14,u=>wire((19.5+u)/59)),2.25,"laser");
      for(const [v,d] of [[0,-1],[1,1]]){
        const x=pos(v);
        box([x,166,-19],12,88,17,"slate");
        rod([x,y,0],[x+5*d,y,0],24,"brass");
        rod([x+5*d,y,0],[x+22*d,y,0],7,"dark");
      }
      rod([24,203,-19],[455,203,-19],5,"steel");
      mark("縦波の目印の輪",wire(20/59));
      // A reducing linkage gives the spring a smaller longitudinal
      // excursion while the stroke stop stays large enough to grip.
      const how=(v,j=1)=>[a+4*j*v*(b-a)/300,165,19];
      rod([a-48,165,19],[a+48,165,19],3,"steel");
      for(const j of sides)box(how(A,j),10,14,13,"brass");
      const drive=[a+4*amp*sin(phase(34)),165,19];
      rod([a,96,19],drive,2.4,"slate");
      rod([pos(0),y,0],[pos(0),y,19],4,"brass");
      ball([a,96,19],5,"chrome");ball(drive,5,"red");
      calibrate(k,"水平の振幅",2,A,2,9,v=>how(v));
    }
    const head=[a,194,22],trans=mode==="trans";
    box([a,194,1],40,34,29,"dark");
    rod([a,194,14],head,12,"steel");
    const h=trans?0:10,v=trans?10:0;
    rod([a-h,194-v,23],[a+h,194+v,23],3,"brass");
    k.choose("駆動方向",head,0);
    arrow([146,36,0],[326,36,0],2.1,"glow");
  });

  solid("lesson:superposition",(k,{p:[a,b,deg],s:{t,k:waveK,offset}})=>{
    const {box,rod,path,mark}=k;
    k.view(16,12,[235,126,0],450);
    base(k,235,215,421,150);
    const ph=rad(deg);
    box([95,126,0],102,174,73,"slate");
    for(const [i,v] of [a,b].entries()){
      const y=68+70*i,c=i?"ray":"sun";
      const tip=(amp,r=20)=>{
        const q=rad((amp-15)*7.8);
        return [83+r*cos(q),y+r*sin(q),54];
      };
      rod([83,y,34],[83,y,52],22,"dark");
      for(let j=5;j<=25;j+=5)rod(tip(j,23),tip(j,27),1.3,"chalk");
      rod([83,y,54],tip(v),2.6,c);k.ball(tip(v),4.7,c);
      rod([125,y,36],[125,y,48],8,c);
      path([[125,y,48],[152,y,52],[179-17*i,203,51],[282-43*i,196,54]],2.35,i?"blue":"brass");
      calibrate(k,i?"CH2 振幅":"CH1 振幅",i,v,5,25,a=>tip(a),20);
    }
    // A phase shifter advances CH2 to the left by one complete cycle.
    // A full-circle dial would give 0 and 360 the same hit location.
    const tap=v=>[134-63*v/360,187,47];
    rod(tap(0),tap(360),3.1,"dark");
    for(let j=0;j<=4;j++)box([tap(90*j)[0],198,44],2,j%2?6:10,3,"chalk");
    box(tap(deg),10,18,12,"brass");
    calibrate(k,"移相つまみ",2,deg,0,360,tap);
    box([315,119,0],248,187,91,"slate");
    box([315,103,47],226,135,5,"rubber");
    for(let i=1;i<=6;i++)rod([202+32*i,36,50],[202+32*i,169,50],.74,"slate");
    rod([290.8,39,51],[290.8,168,51],.82,"haze");
    for(const [i,m] of ["sun","ray","glow"].entries()){
      const y=[62,98,143][i];
      rod([203,y,50],[428,y,50],.74,"slate");
      const sampleAt=u=>{
        const p=waveK*offset+tau*u/.36-2.2*t;
        const x=a*sin(p),z=b*sin(p+ph);
        return [205+220*u,y-.51*(i===0?x:i===1?z:x+z),52];
      };
      path(sample(137,sampleAt),i===2?1.81:1.3,m);
      k.ball(sampleAt(.39),3.8,m);
    }
    for(const [x,c] of [[239,"blue"],[282,"brass"],[368,"steel"],[402,"steel"]])
      rod([x,193,45],[x,193,56],9.5,c);
    mark("合成波形",[320,143,52]);
  });

  solid("lesson:standing-wave",(k,{p:[n,v],s:{t,w}})=>{
    const {box,ball,beam,rod,path,hoop,mark}=k;
    k.view(18,13,[238,121,0],467);
    base(k,224,207,388,122);
    const x=85,y=99,L=307,A=59;
    const P=(u,f)=>[x+L*u,y-A*sin(n*PI*u)*f,0];
    box([57,155,0],55,103,75,"slate");
    const mode=(j,r=18)=>{
      const a=rad((j-3.5)*30);
      return [57+r*cos(a),158+r*sin(a),50];
    };
    rod([57,158,37],[57,158,47],21,"dark");
    for(let j=1;j<=6;j++)rod(mode(j,19),mode(j,25),1.5,"chalk");
    rod([57,158,50],mode(n),2.1,"steel");ball(mode(n),5,"brass");
    rod([57,104,0],[57,84,0],20,"dark");
    rod([57,84,0],[57,75+6*cos(w*t),0],10,"brass");
    rod([57,75+6*cos(w*t),0],[x,y,0],2.15,"steel");
    for(const j of sides)path(sample(114,u=>P(u,j)),.82,"haze");
    path(sample(114,u=>P(u,cos(w*t))),2.42,"glow");
    for(let j=0;j<=n;j++)ball(P(j/n,0),4.65,"laser");
    rod([x+L,y,0],[408,y,0],1.5,"brass");
    rod([408,115,-9],[408,115,9],16,"slate");
    hoop([408,115,0],16,1.8,"brass");
    beam([363,208,-13],[408,115,-13],11,8,"steel");
    rod([408,115,-15],[408,115,12],5,"brass");
    // A stack of constant area and density: T = μv² = mg. The
    // adjustable bottom ring moves quadratically in the wave speed.
    const weight=s=>[424,135+68*(s/200)**2,0];
    rod([424,115,0],[424,135,0],1.8,"dark");
    rod([424,135,0],weight(v),15,"steel");
    for(let j=1;j<=7;j++){
      const h=135+8.5*j;
      if(h<weight(v)[1]-1)hoop([424,h,0],15,1.2,"slate",Y);
    }
    hoop(weight(v),15.5,3,"brass",Y);
    calibrate(k,"高調波切替",0,n,1,6,v=>mode(v),20);
    calibrate(k,"おもり下端",1,v,40,200,weight,16);
    mark("最初の腹",P(.5/n,cos(w*t)));
  });

  solid("lesson:doppler",(k,{p:[vs,f,d,layers],r:[,,now],s:{t,blink,sourceX,wavefronts}})=>{
    const {box,ball,rod,path,mark}=k;
    k.view(9,44,[240,145,0],485);
    const m=.61,X=u=>240+m*u,x=X(sourceX),z=d*m,Y=149;
    box([240,182,0],460,18,209,"slate");
    for(const j of sides)box([240,171,64*j],460,5,78,"wood");
    box([240,172,0],460,7,49,"slate");
    for(let i=0;i<10;i++)box([30+46*i,168,-14],22,1,2,"chalk");
    box([x-5,152,0],43,22,23,"ceramic");
    box([x+18,157,0],15,12,22,"ceramic");
    box([x+14,148,0],10,9,20,"dark");
    for(const j of sides){
      box([x-10,151,12*j],15,3,1,"red");box([x-10,151,12*j],3,15,1,"red");
      for(const i of sides){
        rod([x+16*i,163,10*j],[x+16*i,163,14*j],5.4,"rubber");
        rod([x+16*i,163,14*j],[x+16*i,163,15*j],2.5,"steel");
      }
    }
    box([x,139,0],10,5,19,blink?"laser":"ray");
    rod([x-14,140,0],[x-14,136,0],4,"dark");
    rod([x-14,136,0],[x-14+6*sin(rad(f*.28)),136,6*cos(rad(f*.28))],1.2,"sun");
    if(layers.includes("fronts")){
      let last=-1;
      for(const wave of wavefronts){
        const age=t-wave.t,r=age*340*m,c=X(wave.x);
        if(age>1.71||wave.t===last||r<.5)continue;
        last=wave.t;
        // Intersect each line of equal arrival time with the table, keeping the true emission centre.
        const a=asin(min(1,98/r));
        for(const j of sides){
          let pts=[];
          for(let i=0;i<=40;i++){
            const b=a*(i/20-1),u=c+j*r*cos(b);
            if(u>=10&&u<=470)pts.push([u,Y,r*sin(b)]);
            if(i===40||u<10||u>470){
              if(pts.length>1)path(pts,age<.5?1.3:1,age<.75?"ray":"haze");
              pts=[];
            }
          }
        }
      }
    }
    if(layers.includes("mach")&&vs>340){
      const a=asin(340/vs),len=min(98/sin(a),(x-10)/cos(a));
      for(const j of sides)rod([x,Y,0],[x-len*cos(a),Y,j*len*sin(a)],2.1,"laser");
    }
    // The "obs" layer controls only the sight line. Always retain the
    // actual sensing point, offsetting the receiver body off the road.
    const receiver=d=>[240,137,20+d*m],rz=receiver(d)[2];
    rod([240,167,rz],[240,142,rz],6.1,"dark",7.4);
    ball(receiver(d),8,"brass");
    for(const j of sides)rod([240+6*j,137,rz],[240+10*j,137,rz],5,"slate");
    rod([240,Y,z],[240,Y,rz],1.75,"slate");
    ball([240,Y,z],4.4,"sun");
    if(layers.includes("obs"))rod([x,Y,0],[240,Y,z],.9,"smoke");
    rod([240,172,rz],[240,164,rz],10,"steel");
    dial(k,303,137,79,23,now==null?null:clamp(now/2000),"sun");
    rod([303,171,72],[303,157,72],3.2,"steel");
    // One second of car travel along the same scale as the roadway.
    // The fixed cyan stop is one second of sound propagation.
    const speed=v=>[46+m*v,162,-89];
    rod(speed(0),speed(400),3.1,"dark");
    for(let j=0;j<=10;j++)box(speed(40*j),2.25,8,j%2?9:15,"steel");
    box([speed(340)[0],159,-89],5,17,25,"ray");
    box(speed(vs),14,11,15,"brass");
    rod([speed(vs)[0],151,-89],[speed(vs)[0]+7,156,-89],3,"dark");
    calibrate(k,"1秒の走行距離",0,vs,0,400,speed);
    calibrate(k,"道路脇の観測者",2,d,0,120,receiver);
    mark("音速の基準",speed(340));
    mark("移動する音源",[x,139,0]);
  });

  solid("lesson:beats",(k,{p:[f1,f2],s:{t}})=>{
    const {box,rod,path,mark}=k;
    k.view(17,14,[237,131,0],468);
    base(k);
    for(const [f,x] of [[f1,76],[f2,156]]){
      const hAt=v=>132*sqrt(8/v),h=hAt(f),stop=v=>[x+14,205-hAt(v),9];
      rod([x,213,0],[x,200,0],25,"wood");
      tuningFork(k,x,200,0,h,sin(tau*f*t));
      // Target the resting tine, independent of the lateral vibration.
      // A guide on the far prong makes equal tuning easy to compare.
      for(let q=4;q<=12;q++)box([x-29,200-hAt(q),-7],q%2?7:13,1.5,3,"steel");
      rod([x-33,200-hAt(4),-7],[x-33,202,-7],1.6,"slate");
      rod([x-33,202,-7],[x,202,-7],2.4,"slate");
      calibrate(k,x===76?"第1の音さ":"第2の音さ",x===76?0:1,f,4,12,stop,32);
    }
    mic(k,213,125,0);
    box([348,131,-6],182,159,80,"slate");
    box([348,116,35],170,109,4,"rubber");
    rod([267,116,38],[431,116,38],1,"slate");
    for(const j of sides)path(sample(200,u=>[267+164*u,116+j*44*abs(cos(PI*(f1-f2)*(2*u+t))),39]),1.2,"haze");
    path(sample(292,u=>[267+164*u,116-22*(sin(tau*f1*(2*u+t))+sin(tau*f2*(2*u+t))),40]),1.38,"glow");
    rod([280,189,34],[280,189,47],8,"brass");
    path([[213,184,0],[225,210,28],[251,207,54],[280,189,47]],2.5,"rubber");
    for(const x of [374,407])rod([x,189,34],[x,189,47],11,"steel");
    mark("音波オシロ",[348,116,39]);
  });

  solid("lesson:resonance-tube",(k,{p:[kind,n,L],s:{ph,t}})=>{
    const {rod,path,hoop,mark}=k;
    k.view(22,16,[231,126,0],447);
    base(k);
    const closed=kind==="closed",x=56,y=112,len=325*(.25+.75*L),end=x+len;
    const shape=u=>closed?sin((2*n-1)*PI*u/2):cos(n*PI*u);
    rod([x,y,0],[end,y,0],36,"glass");
    for(const u of [.2,.8]){
      rod([x+u*len,213,0],[x+u*len,y+36,0],4,"steel");
      rod([x+u*len,212,0],[x+u*len,204,0],17,"dark");
      hoop([x+u*len,y,0],36,2.75,"brass",X);
    }
    hoop([x,y,0],36,2,"steel",X);hoop([end,y,0],36,2,"steel",X);
    if(closed)rod([x-11,y,0],[x+3,y,0],37,"slate");
    const m=clamp(round(len/8),20,36);
    for(let i=0;i<=m;i++){
      const u=(3+(len-6)*i/m)/len,a=shape(u),off=min(7,len/40)*a*ph;
      hoop([x+u*len+off,y,0],14,1.45,"ray",X);
    }
    for(let j=0;j<n;j++){
      const u=closed?2*j/(2*n-1):(j+.5)/n;
      hoop([x+u*len,y,0],28,1.6,"laser",X);
    }
    tuningFork(k,end+43,188,0,119,ph);
    rod([end+43,213,0],[end+43,185,0],9,"dark");
    for(let j=0;j<3;j++){
      const r=14+(t*36+j*15)%45;
      path(sample(13,u=>[end+43-r*cos(1.3*(u-.5)),y+r*sin(1.3*(u-.5)),0]),1,"haze");
    }
    const lip=v=>[x+325*(.25+.75*v),y-36,0];
    for(let i=0;i<=8;i++){
      const d=lip(.2+.1*i)[0];
      k.box([d,212,48],2,2,i%2?8:18,"chrome");
    }
    k.box(lip(L),12,9,19,"brass");
    if(!closed)hoop([x,y,0],36,3.5,"brass",X);
    k.choose(closed?"閉口端の栓":"左の開口端",[x,y-18,30],0);
    calibrate(k,"共鳴管の開口端",2,L,.2,1,lip);
    mark("励振用の音さ",[end+43,y,0]);
  });

  solid("lesson:reflection-boundary",(k,{p:[a,end],s:{tau:time,length,speed,sigma}})=>{
    const {box,ball,rod,path,hoop,mark}=k;
    k.view(17,13,[236,119,0],476);
    base(k,232,215,428,123);
    const fixed=end<.5,height=v=>11+38*(v-1)/11,A=height(a),x=58,r=407,y=124;
    const c=length+2*sigma-speed*time,G=v=>A*exp(-((v/sigma)**2));
    const rope=u=>[mix(x,r,u),y-G(u*length-c)-(fixed?-1:1)*G(u*length+c),0];
    if(fixed){
      box([42,119,0],27,189,92,"wood");
      rod([53,y,0],[62,y,0],6,"steel");
      hoop([62,y,0],7,2.2,"brass");
    }else{
      rod([x,215,0],[x,14,0],4.2,"chrome");
      rod([x,215,0],[x,209,0],24,"slate");
      hoop(rope(0),9,3.3,"brass",Y);
      rod(rope(0),[x+10,rope(0)[1],0],2.3,"brass");
    }
    rod([x,y,0],[r,y,0],.9,"smoke");
    path(sample(158,rope),2.7,"brass");
    if(time===0){
      const h=u=>[mix(x,r,u),y-G((u-1)*length+5*sigma),0];
      for(let i=0;i<10;i++)path(sample(3,v=>h(.71+.02*(i+.6*v))),1.4,"ray");
      k.arrow([304,y-.62*A,0],[251,y-.62*A,0],1.7,"ray");
    }
    const P=rope(1);
    rod([432,213,-22],[432,48,-22],5.6,"steel");
    box([432,191,-22],51,43,53,"slate");
    box([432,P[1],-22],21,15,26,"mint");
    rod(P,[432,P[1],-22],4.3,"brass");
    rod([432,y,-22],[445,y,-22],3.2,"steel");
    rod([445,y,-22],[445,y-A,-22],2.8,"steel");
    ball([445,y-A,-22],5.2,"hot");
    mark(fixed?"固定端のリング":"自由端の可動リング",rope(0));
    mark("パルス発生用クランプ",P);
    // The lock is anchored to the stand even while the ring moves.
    const lock=v=>[x+4+54*v,y+18,39];
    box([x+59,179,39],13,72,15,"slate");
    box([x+59,y+18,39],20,16,19,"steel");
    rod([x+73,y+18,39],lock(end),4.2,"chrome");
    if(fixed)rod(lock(end),[x+4,y,0],3.5,"steel");
    ball(lock(end),8,"brass");
    calibrate(k,"反射端の固定ピン",1,end,0,1,lock);
    calibrate(k,"パルスの高さ",0,a,1,12,v=>[445,y-height(v),-22]);
  });
})(window.ProbeLab.spatial);
