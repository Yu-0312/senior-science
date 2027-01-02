/* Timing, inertia, fluids and heat. Each bench measures only the
   recorded setting. Purple traces and stops belong to the pinned run. */
(function(kit){
  "use strict";
  const {solid}=kit.spatial;
  const {pi,tau,rad,range,sample,mix,blend,limit,polar,flat,pin,axle,foot,ruler,arc,dial,film,bath,jar,thermo}=kit.measureWaveTools;

  function cart(k,x,y,z,w,h,mat){
    k.box([x,y,z],w,h,43,mat);
    k.box([x,y+h/2,z],w+6,5,49,"slate");
    for(const d of [-1,1])for(const a of [-1,1]){
      const p=[x+a*w*.32,y+h/2+6,z+d*21];
      axle(k,p,8,6,"rubber");
      axle(k,p,4.6,7,"chrome");
      axle(k,p,2,8,"copper");
    }
  }
  function track(k,y){
    for(const z of [-21,21]){
      k.box([240,y+4,z],396,9,9,"steel");
      for(const x of [65,415])k.box([x,220-(220-y-8)/2,z],26,220-y-8,18,"slate");
    }
  }
  function cock(k,p,at,open){
    k.beam(p,at,7,11,"brass");
    axle(k,p,11,15,"slate");
    axle(k,[p[0],p[1],p[2]+8],5,3,"chrome");
    k.ball(at,10,open?"mint":"hot");
  }
  solid("measure-spring",(k,q)=>{
    k.view(12,14,[240,126,0],468);
    k.baseplate(240,222,430,118);
    track(k,193);
    // A sealed cart has the same shell at every unknown mass. The film
    // always advances 3.25 s, long enough for T of the heaviest run.
    const ref=q.reference,T=q.ys?.[0],time=3.25*q.t;
    const x=248+59*(q.show?Math.cos(tau*time/T):1),y=156;
    k.box([57,157,0],14,126,63,"slate");
    k.box([57,97,0],21,6,65,"steel");
    k.rod([60,y,0],[81,y,0],4,"brass");
    k.coil([79,y,0],[x-44,y,0],15,10,2.2,"chrome");
    k.rod([x-46,y,0],[x-30,y,0],4,"brass");
    cart(k,x,y,0,70,46,"blue");
    for(const s of [-1,1])k.box([x+s*24,y,22],6,44,3,"steel");
    k.box([x,y,23],20,19,5,"dark");
    axle(k,[x,y,27],4,5,"brass");
    k.rod([x,132,0],[x,81,0],3.4,"chrome");
    const at=mass=>[x,126-20*mass,0];
    for(let i=0;i<q.i;i++){
      k.rod([x,132-10*i,0],[x,123-10*i,0],23,"brass");
      k.hoop([x,126-10*i,0],23,1,"copper",[0,1,0]);
    }
    const top=at(q.x);
    k.rod([x,top[1]+6,0],[x,top[1]-4,0],12,"mint");
    k.ball(top,6,"glow");
    pin(k,q,"x","0.5 kgずつ積む",at);
    const handle=q.show?[409,133,5]:[395,110,5];
    k.box([372,182,0],15,78,18,"steel");
    cock(k,[372,153,5],handle,q.show);
    if(!q.show)k.box([357,151,5],28,10,10,"brass");
    k.mark("留め金を外す",handle,"read");
    for(const a of [88,341])foot(k,a,49,-45);
    film(k,[91,48,-37],247,47,13,q.show?u=>Math.cos(tau*u*3.25/T):null,
      ref&&((u)=>Math.cos(tau*u*3.25/ref.ys[0])),q.t);
  });

  solid("measure-pendulum",(k,q)=>{
    k.view(-9,12,[240,122,0],466);
    k.baseplate(240,222,418,128);
    const ref=q.reference,L=1.58*q.x,theta=.22;
    for(const x of [56,424])foot(k,x,21,-32);
    k.box([240,23,-32],378,12,16,"wood");
    // The index at the centre of the bob sets the true pivot distance.
    // Both clocks share the same 3 s exposure, not a normalised swing.
    function clock(x,len,T,prior){
      const p=[x,26,8],a=T?theta*Math.cos(tau*3*q.t/T):theta;
      const at=(h,b)=>polar(p,h,pi/2-b),b=at(len,a);
      k.box([x,23,-10],21,12,60,"slate");
      axle(k,p,7,22,"brass");
      k.rod(p,b,1.8,prior?"uv":"steel");
      k.ball(b,11,prior?"violet":"mint");
      axle(k,[b[0],b[1],b[2]+10],3,5,prior?"uv":"glow");
      if(T)k.path(sample(16,u=>at(len,theta*(2*u-1))),1,prior?"uv":"ray");
      return a;
    }
    const a=clock(111,L,q.ys?.[0],false);
    pin(k,q,"x","振り子を上下",cm=>polar([111,26,8],1.58*cm,pi/2-a));
    if(ref)clock(369,1.58*ref.x,ref.ys[0],true);
    else{
      k.box([369,23,-10],21,12,60,"slate");
      k.hoop([369,33,8],7,2.5,"steel");
    }
    ruler(k,[74,26,-13],158,10);
    const p=[240,27,18],handle=q.show?[274,48,18]:[269,9,18];
    k.box([240,22,-5],21,11,62,"steel");
    cock(k,p,handle,q.show);
    k.mark("同時に放す",handle,"read");
    // Two traces on a common film let a student count the actual cycles.
    foot(k,240,137,-28);
    for(const [i,T] of [q.ys?.[0],ref?.ys[0]].entries()){
      const c=u=>Math.cos(3*tau*u/T);
      film(k,[174,110+61*i,-11],132,39,6,!i&&T?c:null,i&&T?c:null,q.t);
    }
  });

  solid("measure-shm-energy",(k,q)=>{
    k.view(13,22,[240,128,0],465);
    k.baseplate(240,222,442,169);
    track(k,173);
    const A=q.x*18,frac=q.z/100,gate=225+A*frac;
    const x=225+A*Math.cos(q.t*Math.acos(frac));
    k.box([44,149,0],25,141,59,"slate");
    k.rod([53,143,0],[61,143,0],13,"steel");
    k.coil([57,143,0],[x-21,143,0],10,13,2.1,"brass");
    k.rod([x-23,143,0],[x-18,143,0],13,"steel");
    cart(k,x,143,0,40,32,"steel");
    k.box([x,114,0],6,30,13,"mint");
    k.box([x,140,23],6,29,3,"mint");
    k.box([225,157,-51],322,6,15,"steel");
    for(const u of [116,324])k.box([u,190,-51],17,62,13,"slate");
    for(const side of [-1,1]){
      const end=225+side*A;
      k.box([end,116,-50],9,88,14,"brass");
      k.rod([end,80,-50],[end,80,-21],4,"steel");
      k.ball([end,80,-21],9,side>0?"hot":"copper");
    }
    k.box([225,80,-50],2*A,4,4,"brass");
    k.box([225,114,-50],3,85,6,"chrome");
    pin(k,q,"x","振幅を広げる",v=>[225+v*18,80,-21]);
    // The gate moves over only the positive half. At 100% the exposure
    // and release coincide. At 0% the cart reaches its maximum speed.
    k.box([297,190,56],178,10,11,"steel");
    for(const u of [221,373])k.box([u,208,56],13,26,14,"slate");
    const at=v=>[225+A*v/100,145,56];
    k.box([gate,166,56],15,52,12,"blue");
    k.box(at(q.z),31,23,22,"slate");
    k.rod([gate,145,46],[gate,145,35],9,"chrome",12);
    k.rod([gate,145,35],[gate,145,32],8,q.show?"glow":"glass");
    k.ball([gate,145,66],6,"ray");
    pin(k,q,"z","撮影位置",at);
    const lens=[80,103,54];
    k.stand(80,111,54);
    k.box(lens,43,31,22,"dark");
    k.box([80,101,66],34,16,5,q.show&&q.t>=.93?"sun":"ceramic");
    k.mark("放して撮影",[80,101,66],"read");
    const ref=q.reference;
    k.box([238,42,-47],337,28,9,"dark");
    for(const u of [0,1,2,3,4])k.box([78+80*u,42,-41],2,24,2,"steel");
    if(ref)k.box([78+.5*ref.ys[0],42,-36],3,29,4,"uv");
    if(q.show){
      const total=5*q.x*q.x,K=q.t===1?.5*q.ys[0]:total*Math.sin(q.t*Math.acos(frac))**2;
      k.box([78+total/2,42,-40],total,14,3,"violet");
      k.box([78+K/2,42,-38],K,14,3,"sun");
      k.box([78+K,42,-35],3,20,3,"glow");
      if(q.t===1&&K>0)k.arrow([gate,107,13],[gate-84*Math.sqrt(K/320),107,13],2,"sun");
    }
    for(const x of [80,396])foot(k,x,43,-54);
  });

  solid("measure-damped-oscillation",(k,q)=>{
    k.view(-12,16,[240,123,0],462);
    k.baseplate(240,222,432,136);
    for(const x of [46,232])foot(k,x,35,-17);
    k.box([139,35,-3],198,13,43,"wood");
    const time=q.x*q.t,env=s=>8*.72**s;
    const dx=q.show?7.6*env(time)*Math.cos(tau*.6*time):60.8;
    const x=140+dx;
    k.box([49,64,0],16,45,12,"steel");
    k.coil([57,71,0],[x-10,71,0],7,5,1.1,"steel");
    k.box([x,58,0],21,28,24,"brass");
    k.box([x,58,14],17,5,7,"chrome");
    k.rod([235,44,3],[235,44,18],5,"steel");
    k.rod([x,71,0],[x,128,0],3,"slate");
    k.lathe([x,155,0],[[29,0],[27,5],[12,28],[4,29]],"brass");
    k.ball([x,155,0],14,"sun",17);
    const h=blend([217,64,18],[219,76,18],limit(q.t*4));
    cock(k,[235,44,18],h,q.show);
    k.mark("照明を放す",h,"read");
    for(const a of [-1,1]){
      if(q.show)k.box([140+a*7.6*q.ys[0],188,0],3.2,20,17,"glow");
      if(q.reference)k.box([140+a*7.6*q.reference.ys[0],188,-13],3.2,20,10,"uv");
    }
    k.box([140,198,0],155,9,24,"dark");
    k.box([140,211,0],62,20,22,"slate");
    ruler(k,[79.2,198,13],121.6,16,false,4,13);
    foot(k,342,110,-35);
    // The gate stores the envelope, not the instantaneous displacement.
    const at=v=>[264+16*v,185,-6];
    film(k,[264,106,-29],160,117,10,q.show?u=>.72**(10*u)*Math.cos(6*tau*u):null,null,time/10,132);
    if(q.show)for(const side of [-1,1])k.path(sample(42,u=>[264+16*u*time,106+side*7.3125*env(u*time),-21]),1.1,"ray");
    if(q.reference)k.ball([264+16*q.reference.x,106-7.3125*q.reference.ys[0],-17],5,"uv");
    if(q.show)k.ball([264+16*q.x,106-7.3125*q.ys[0],-15],4.6,"glow");
    k.box([344,185,-6],188,6,9,"steel");
    k.box([at(q.x)[0],110,-12],2.3,147,3,"brass");
    k.box(at(q.x),19,20,17,"hot");
    pin(k,q,"x","測定時刻",at);
  });

  solid("measure-resonance",(k,q)=>{
    k.view(10,14,[240,125,0],464);
    k.baseplate(240,222,433,135);
    // The oscillator drives a sounding board at fixed force amplitude.
    // A peak follower and its expanded vernier separate the close maxima.
    const ref=q.reference,G=q.ys?.[0],f=q.x/100,p=tau*3*q.t;
    const y=103-(q.show?16*G*Math.cos(p-Math.atan2(.4*f,1-f*f)):0);
    const c=[91,109,22],at=v=>polar(c,49,pi*(.81+1.38*(v-70)/50));
    k.box([91,126,-18],122,171,56,"slate");
    k.box([91,216,-18],116,10,66,"rubber");
    axle(k,[91,109,13],55,12,"rubber");
    k.hoop([91,109,19],54,2.7,"chrome");
    for(const v of q.xs)k.rod(blend(c,at(v),.69),at(v),1.3,"steel");
    k.rod(c,at(q.x),3.5,"brass");
    k.ball(at(q.x),10,"hot");
    axle(k,[91,109,22],19,10,"blue");
    const ecc=polar([91,109,29],11,-p);
    k.ball(ecc,4,"sun");
    pin(k,q,"x","周波数を調整",at);
    k.box([244,185,0],158,69,91,"wood");
    k.box([244,153,0],173,8,99,"brass");
    k.path([[318,149,0],[318,103,0],[338,103,0]],2.1,"slate");
    k.box([244,217,0],172,8,99,"dark");
    for(const x of [206,282]){
      axle(k,[x,184,46],16,3,"dark");
      k.hoop([x,184,48],16,2,"brass");
    }
    k.path([[152,140,-8],[181,140,-8],[181,110,-8],[235,110,-8]],3,"copper");
    k.coil([244,148,0],[244,y,0],21,6,2.5,"steel");
    k.rod([244,y+5,0],[244,y-3,0],47,"mint",50);
    k.rod([244,y,0],[244,y-6,0],17,"ceramic");
    k.box([244,y,0],114,5,9,"chrome");
    const trigger=[147,181,37];
    k.rod([146,181,10],trigger,11,"brass");
    k.box(trigger,7,29,9,q.show?"glow":"hot",q.show?.52:-.52);
    k.mark("加振器をつなぐ",trigger,"read");
    foot(k,381,92,-9);
    k.box([381,106,-3],90,163,14,"dark");
    ruler(k,[357,43,6],126,12,true,4);
    ruler(k,[407,43,6],126,13,true,5);
    const peak=(v,prior)=>{
      const mat=prior?"uv":"sun",x=prior?348:367,b=prior?398:417;
      k.box([x,169-42*v,13],17,3.8,7,mat);
      if(v>=2.3)k.box([b,169-126*(v-2.3)/.26,13],17,3.8,7,mat);
    };
    if(ref)peak(ref.ys[0],true);
    if(q.show){
      peak(G,false);
      k.box([309,103-16*G,0],23,3,11,"sun");
      k.box([318,103,0],4,96,4,"slate");
    }
  });

  solid("measure-coupled-oscillators",(k,q)=>{
    k.view(-8,14,[240,124,0],474);
    k.baseplate(240,222,442,128);
    track(k,187);
    // xA and xB are the sum and difference of the unit normal modes.
    // The first zero of the envelope doesn't in general put B at a peak.
    const ref=q.reference,time=q.t*(q.ys?.[0]||0),w1=Math.sqrt(40/q.z);
    const w2=tau*(q.ys?.[1]||0);
    const a=132+15*(Math.cos(w1*time)+Math.cos(w2*time));
    const b=344+15*(Math.cos(w1*time)-Math.cos(w2*time));
    for(const x of [42,438])k.box([x,177,0],12,87,61,"slate");
    k.coil([48,157,0],[a-25,157,0],9,7,1.7,"steel");
    k.coil([b+25,157,0],[432,157,0],9,7,1.7,"steel");
    for(const [x,mat] of [[a,"mint"],[b,"blue"]]){
      cart(k,x,157,0,49,32,mat);
      k.rod([x,140,0],[x,94,0],3,"steel");
      for(let i=0;i<q.j;i++)k.box([x,135-10*i,0],43,9,32,"brass");
      k.box([x,139-10*q.j,0],27,6,20,"ceramic");
    }
    const load=m=>[b,139-(m-.5)*20,9];
    pin(k,q,"z","両車に積む",load);
    // A guard locks inactive turns. k is inversely proportional to the
    // active count, and the active length breathes with both cars.
    const at=v=>[a+27+(b-a-54)*6/v,157,13],p=at(q.x);
    k.coil([a+24,157,0],[p[0],157,0],12,96/q.x,2.2,"brass");
    k.rod([p[0],157,0],[b-24,157,0],4.5,"chrome");
    k.box([p[0],157,0],9,32,32,"slate");
    k.ball(p,8,"hot");
    pin(k,q,"x","ばねの巻きを固定",at);
    const lever=q.show?[64,131,20]:[75,101,20];
    k.box([42,145,13],13,36,14,"chrome");
    cock(k,[42,131,20],lever,q.show);
    k.mark("左の台車を放す",lever,"read");
    for(const x of [102,377])foot(k,x,52,-48);
    // Left: amplitude at the first car over 6 s. Right: the antiphase
    // mode on its own 2 s window, as obtained from xA − xB.
    const left=t=>u=>Math.cos(pi*.5*t*u);
    const right=f=>u=>Math.cos(2*tau*f*u);
    const span=q.show?time/6:0;
    film(k,[79,49,-36],151,48,6,q.show?left(6/q.ys[0]):null,null,span);
    if(ref){
      const ratio=ref.ys[0]/6;
      k.path(sample(35,u=>[79+151*ratio*u,49-24*Math.cos(pi*u/2),-30]),1.45,"uv");
    }
    film(k,[253,49,-36],145,48,8,q.show?right(q.ys[1]):null,ref&&right(ref.ys[1]),q.t);
  });

  solid("measure-physical-pendulum",(k,q)=>{
    k.view(14,11,[240,119,0],450);
    k.baseplate(240,222,420,127);
    // A light carrier holds equal masses at ±0.40 m from the centre.
    // Their total central inertia is 1 kg × (0.40 m)². No scaling of the
    // body with d: the pin really moves to a different hole.
    const ref=q.reference,T=q.ys?.[0],d=q.x*141;
    const a=q.show?.155*Math.cos(tau*2.8*q.t/T):.155;
    const support=[153,172-d,5];
    const p=(u,h,z=5)=>[153+u*Math.cos(a)+h*Math.sin(a),172-d+h*Math.cos(a)-u*Math.sin(a),z];
    foot(k,153,18,-42);
    k.box([153,100,-31],20,165,13,"slate");
    k.rod([153,172-d,-30],support,6.5,"chrome");
    k.beam(p(0,d-148),p(0,d+7),16,9,"steel");
    k.rod(p(-56.4,d),p(56.4,d),4,"chrome");
    for(const side of [-1,1])k.ball(p(side*56.4,d),16,"brass");
    for(const v of q.xs)axle(k,p(0,d-141*v,10),4,3,"rubber");
    axle(k,p(0,d,12),8,10,"mint");
    axle(k,p(0,d,18),3,3,"glow");
    axle(k,p(0,0,14),7.3,13,"brass");
    pin(k,q,"x","支点を変える",v=>p(0,d-141*v,21));
    if(ref)k.hoop(p(0,d-141*ref.x,17),6,1.8,"uv");
    const gate=q.show?[71,137,10]:[86,159,10];
    foot(k,60,171,3);
    cock(k,[60,168,10],gate,q.show);
    k.mark("留め具を外す",gate,"read");
    foot(k,335,99,-9);
    const signal=v=>u=>Math.cos(tau*u*2.8/v);
    film(k,[258,75,5],159,78,7,q.show?signal(T):null,ref&&signal(ref.ys[0]),q.t);
    // Enlarged timing stop over the range 1.75–2.70 s.
    k.box([337,161,2],183,36,9,"slate");
    ruler(k,[258,161,9],158,19,false,5);
    const witness=v=>258+158*(v-1.75)/.95;
    if(ref)k.box([witness(ref.ys[0]),151,14],4,16,4,"uv");
    if(q.show)k.box([witness(T),171,14],4,16,4,"sun");
  });

  solid("measure-torsion-pendulum",(k,q)=>{
    k.view(-13,22,[240,119,0],482);
    k.baseplate(240,222,447,185);
    const ref=q.reference,T=q.ys?.[0],radii=[15,8,25,10],mass=[200,500,100,400];
    foot(k,49,18,-42);k.box([111,18,-28],143,12,33,"slate");
    const o=[174,114,-29],theta=.82*(q.show?Math.cos(tau*2*q.t/T):1);
    k.rod([174,21,-29],o,1.8,"steel");
    k.rod(o,[174,106,-29],7,"brass");
    k.hoop([174,209,-29],93,2,"steel",[0,1,0]);
    for(const r of [18,36,54,72])k.hoop([174,209,-29],r,1,"slate",[0,1,0]);
    for(const d of [-1,1])k.ball(flat([174,207,-29],d*radii[q.i]*3.6,0),3.5,"brass");
    k.rod([174,221,-29],[174,211,-29],94,"dark");
    // Arm lengths and bead volumes carry the two independent variables.
    function assembly(c,i,s,a,mat){
      const r=s*radii[i],size=12*Math.cbrt(mass[i]/200)*s/3.6;
      k.rod(flat(c,-r,a),flat(c,r,a),Math.max(1.6,s*.8),"chrome");
      for(const sign of [-1,1])k.ball(flat(c,r*sign,a),size,mat);
    }
    assembly(o,q.i,3.6,theta,"brass");
    if(ref)for(const sign of [-1,1])k.hoop(flat([174,209,-29],sign*radii[ref.i]*3.6,0),6,2,"uv",[0,1,0]);
    const names=["おもり A","おもり B","おもり C","おもり D"];
    for(let i=0;i<4;i++){
      const x=74+109*i,at=[x,196,63];
      k.box([x,214,63],102,14,36,i===q.i?"mint":"slate");
      k.box([x,202,63],15,12,20,"steel");
      assembly(at,i,1.68,0,i===q.i?"hot":"ceramic");
    }
    pin(k,q,"x",names[q.i],(_,i)=>[74+109*i,196,63]);
    const top=[174,31,-29],h=flat(top,25,q.show?0:.82);
    k.rod(top,h,4,"brass");k.ball(h,9,"hot");
    k.mark("ねじりを解放",h,"read");
    foot(k,368,87,-36);
    const trace=v=>u=>Math.cos(tau*2*u/v);
    film(k,[307,95,-21],121,78,8,T?trace(T):null,ref&&trace(ref.ys[0]),q.t);
  });

  solid("measure-resonance-phase-lag",(k,q)=>{
    k.view(-8,12,[238,118,0],467);
    k.baseplate(240,222,430,126);
    const ref=q.reference,phase=-tau*q.t,lag=rad*(q.ys?.[0]||0);
    const drive=[114,107,9],out=[343,107,17];
    k.box([113,119,-21],139,153,55,"slate");
    k.box([113,208,-21],132,25,65,"dark");
    axle(k,drive,65,15,"rubber");
    k.hoop([114,107,17],63,3,"chrome");
    const frequency=f=>polar([114,107,19],56,pi*(.78+.72*(f-1)));
    for(const v of q.xs)k.rod(frequency(v),blend(drive,frequency(v),.79),1.6,"ceramic");
    k.rod([114,107,18],frequency(q.x),4,"brass");
    k.ball(frequency(q.x),10,"hot");
    pin(k,q,"x","回転数を調整",frequency);
    axle(k,[114,107,24],29,11,"blue");
    k.ball(polar([114,107,31],20,phase),6,"sun");
    k.path([[180,109,-17],[210,109,-17],[210,157,-17],[260,157,-17],[265,108,-17]],4,"copper");
    const clutch=[213,150,-16];
    axle(k,clutch,18,28,"steel");
    k.box([213,150,0],30,12,9,q.show?"mint":"hot",q.show?0:.83);
    k.mark("クラッチを接続",[213,150,4],"read");
    foot(k,343,105,-24);
    axle(k,[343,107,-7],90,32,"slate");
    axle(k,[343,107,12],85,7,"rubber");
    k.hoop(out,84,2.1,"steel");
    for(let j=0;j<24;j++)k.rod(polar(out,j%6?73:65,j*pi/12),polar(out,81,j*pi/12),j%6?1:1.9,j%6?"steel":"chalk");
    if(q.show){
      arc(k,out,48,phase,phase+lag,32,"ray",2.5);
      k.arrow([343,107,23],polar([343,107,23],73,phase),2.6,"sun");
      k.arrow([343,107,27],polar([343,107,27],62,phase+lag),2.9,"glow");
      k.ball(polar([343,107,27],62,phase+lag),4.4,"glow");
    }
    if(ref)k.rod(polar(out,52,phase+rad*ref.ys[0]),polar(out,80,phase+rad*ref.ys[0]),2.6,"uv");
    axle(k,[343,107,25],8,15,"brass");
  });

  solid("measure-pendulum-measure-g",(k,q)=>{
    k.view(11,13,[240,123,0],473);
    k.baseplate(240,222,436,137);
    foot(k,55,24,-30);
    k.box([103,23,-14],117,13,47,"wood");
    const ref=q.reference,T=q.show?(q.ys[0]-.2)/q.x:1;
    const time=q.show?q.ys[0]*q.t:0;
    const pivot=[147,26,15],end=polar(pivot,126,pi/2-.18*Math.cos(tau*time/T));
    axle(k,pivot,8,24,"brass");
    k.rod(pivot,end,1.7,"steel");k.ball(end,15,"mint");
    k.path(sample(26,u=>polar(pivot,126,pi/2-.18*(2*u-1))),1.3,"ray");
    // A mechanical stop counts returns to the release side. The watch
    // keeps running during its fixed 0.2 s delay, even on the 20th cycle.
    const at=v=>[85+(v-1)*16,192,45];
    k.box([237,203,45],347,35,23,"dark");
    for(let i=1;i<=20;i++){
      const x=at(i)[0];
      k.box([x,205,58],9,i%5?12:20,3,q.show&&i<=time/T?"glow":"slate");
    }
    k.rod([68,189,45],[405,189,45],3,"chrome");
    k.box(at(q.x),14,21,28,"brass");
    pin(k,q,"x","往復数を選ぶ",at);
    const h=q.show?[61,91,13]:[87,75,13];
    k.box([55,113,-12],21,36,52,"slate");
    cock(k,[55,114,13],h,q.show);
    k.mark("振り子を放す",h,"read");
    foot(k,323,92,-40);
    const c=[322,95,-13];
    axle(k,[322,95,-27],76,29,"slate");
    axle(k,c,73,4,"rubber");
    k.hoop([322,95,-9],73,2.8,"chrome");
    const sec=(value,r)=>polar([322,95,-6],r,tau*value/60-pi/2);
    for(let i=0;i<60;i++)k.rod(sec(i,68),sec(i,i%5?63:56),i%5?.8:1.7,i%5?"steel":"chalk");
    const sub=(value,r)=>polar([322,122,-5],r,tau*value-pi/2);
    k.hoop([322,122,-6],22,1.6,"steel");
    if(ref){
      k.rod(sec(ref.ys[0],48),sec(ref.ys[0],69),2.3,"uv");
      k.ball(sub(ref.ys[0],21),2.5,"uv");
    }
    if(q.show){
      k.rod([322,122,-5],sub(time,21),1.65,"ray");
      k.arrow([322,95,1],[...sec(time,61).slice(0,2),1],2.2,"sun");
    }
    axle(k,[322,95,1],6,8,"brass");
  });

  solid("measure-spring-measure-k",(k,q)=>{
    k.view(-14,12,[233,122,0],447);
    k.baseplate(240,222,409,136);
    foot(k,139,19,-30);
    k.box([213,18,-20],171,14,57,"steel");
    const zero=45,scale=11,v=q.show?mix(1.3,q.ys[0],q.t):1.3;
    const y=zero+scale*v;
    // The unstretched zero is deliberately not the printed zero.
    k.rod([205,19,0],[205,33,0],4,"brass");
    k.rod([188,33,0],[222,33,0],3,"brass");
    k.coil([205,33,0],[205,y,0],16,8,1.5,"chrome");
    k.box([232,y,0],92,5,9,"brass");
    k.rod([205,y,0],[205,y+16,0],3,"steel");
    k.rod([205,y+13,0],[205,y+21+.09*q.x,0],26,"copper");
    k.hoop([205,y+16,0],26,1.3,"brass",[0,1,0]);
    ruler(k,[303,zero,0],143,13,true,5,37);
    if(q.show)k.rod([267,y,5],[292,y,5],6,"sun",0);
    else k.box([271,y,5],14,13,12,"slate");
    if(q.reference)k.rod([343,zero+scale*q.reference.ys[0],6],[314,zero+scale*q.reference.ys[0],6],6,"uv",0);
    k.box([336,210,2],138,22,28,"slate");
    k.box([303,111,-11],29,199,11,"dark");
    // The magazine sets the mass independently of the final reading.
    const at=m=>[83,193-.6*(m-25),31];
    k.box([83,124,12],40,193,29,"slate");
    for(const m of q.xs)k.box(at(m),37,2.5,7,"steel");
    k.box(at(q.x),48,15,21,"brass");
    k.rod([81,at(q.x)[1],30],[81,at(q.x)[1],48],7,"mint");
    pin(k,q,"x","重りを替える",at);
    const latch=q.show?[418,126,16]:[395,78,16];
    k.rod([383,202,1],[383,109,1],7,"steel");
    cock(k,[383,106,16],latch,q.show);
    k.mark("留めを外す",latch,"read");
  });

  solid("measure-buoyancy",(k,q)=>{
    k.view(11,19,[240,123,0],470);
    k.baseplate(240,222,441,162);
    const draft=q.ys?.[1]||0,waterline=119,scale=4.2;
    const bottom=mix(109,waterline+scale*draft,q.t),top=bottom-84;
    bath(k,[240,221,0],396,148,135,0);
    // Front cutaway keeps the submerged ballast and draft ruler legible.
    k.box([240,168,-12],391,98,106,"haze");
    k.box([240,waterline,59],391,2,12,"ray");
    for(const x of [68,414])k.box([x,168,53],47,98,21,"water");
    // The box is 20 cm high. It is held clear of the water until lowered.
    // Both cargo rows are balanced about the keel, independent of count.
    k.box([232,bottom-4,0],270,8,94,"slate");
    k.box([232,top+42,-46],270,84,5,"blue");
    k.box([232,top+42,46],270,84,4,"glass");
    for(const d of [-1,1]){
      k.box([232+d*133,top+42,0],5,84,91,"wood");
      k.box([232,top+2,d*46],278,5,5,"brass");
    }
    k.box([232,top+48,0],264,4,82,"steel");
    const inst=n=>[232+(n-1)*21,top+26,20];
    for(let i=0;i<q.x;i++){
      const x=232+42*(i-(q.x-1)/2);
      k.box([x,top+28,1],35,34,54,"blue");
      k.box([x,top+20,29],21,9,3,"dark");
      k.box([x,top+35,29],27,4,3,"steel");
      axle(k,[x,top+20,31],3,3,"glow");
    }
    for(let i=0;i<q.j;i++){
      const x=232+38*(i-(q.j-1)/2);
      k.box([x,top+64,0],35,21,67,"brass");
      k.box([x,top+64,34],15,4,3,"copper");
    }
    // A loading dog moves one station for every ballast block, including
    // its own empty detent before the first block has been loaded.
    const dog=n=>[127+n*38,top+64,41];
    k.box([222,top+65,41],221,5,3,"dark");
    k.box(dog(q.z),17,18,9,"hot");
    pin(k,q,"x","機器を積む",inst);
    pin(k,q,"z","重りを積む",dog);
    ruler(k,[376,top,43],84,10);
    if(q.reference)k.box([385,bottom-scale*q.reference.ys[1],49],29,3,4,"uv");
    if(q.show)k.box([375,waterline,50],23,3,4,"ray");
    foot(k,54,25,-47);
    k.box([77,25,-46],58,11,16,"steel");
    k.rod([101,26,-46],[101,top+3,-46],1.8,"steel");
    axle(k,[54,83,-25],22,27,"brass");
    const hook=[54,83,-7];
    k.rod(hook,[67,98,-6],4,"steel");
    k.ball([67,98,-6],9,"mint");
    k.mark("水に降ろす",[67,98,-6],"read");
  });

  solid("measure-spring-scale-buoyancy",(k,q)=>{
    k.view(-12,14,[236,121,0],443);
    k.baseplate(240,222,404,164);
    const surface=134,at=V=>[143,36+.24*V,-16],y=at(q.x)[1];
    bath(k,[214,221,0],208,101,132,83);
    // The overflow lip keeps the free surface fixed, so the submerged
    // length is proportional to displaced volume even after changing v.
    k.path([[318,surface,-18],[341,surface,-18],[341,166,-18]],4,"chrome");
    jar(k,[341,221,-18],15,41,0);
    foot(k,83,24,-24);
    k.box([113,y,-24],69,14,17,"slate");
    k.box([177,y,-14],93,12,37,"steel");
    axle(k,at(q.x),13,26,"brass");
    pin(k,q,"x","円柱を下げる",at);
    const lo=surface+.24*q.x;
    k.rod([214,y,0],[214,lo-66,0],2.4,"steel");
    k.rod([214,lo-66,0],[214,lo,0],24,"brass");
    for(let i=0;i<6;i++)k.hoop([214,lo-12*i,0],24,1.1,"copper",[0,1,0]);
    k.box([214,y+8,0],32,26,26,"blue");
    k.rod([214,y+22,0],[214,y+29,0],4,"slate");
    ruler(k,[264,surface,0],60,5,true,5,17);
    if(q.reference)k.box([264,surface+.24*q.reference.x,6],19,3,3,"uv");
    foot(k,362,76,-41);
    k.path([[224,y,-14],[290,y,-18],[290,75,-32],[362,75,-32]],2,"dark");
    dial(k,[362,79,-6],56,q.show?q.t*q.ys[0]/6:null,q.reference?q.reference.ys[0]/6:null,12);
    const latch=[388,169,5];
    k.box([388,192,0],30,57,32,"slate");
    axle(k,latch,13,28,"brass");
    k.box([388,169,23],34,10,9,q.show?"mint":"hot",q.show?0:-.78);
    k.mark("力を測る",[388,169,23],"read");
  });

  solid("measure-bernoulli",(k,q)=>{
    k.view(-7,11,[240,126,0],476);
    k.baseplate(240,222,439,145);
    const r=33,h=r/Math.sqrt(3),p=[51,151,1];
    const profile=[[r,0],[r,103],[h,153],[h,230],[r,280],[r,377]];
    k.lathe(p,profile,"glass",[1,0,0]);
    k.lathe(p,profile.map(([a,b])=>[a-1.6,b]),"haze",[1,0,0]);
    for(const [u,s] of [[0,r],[103,r],[153,h],[230,h],[280,r],[377,r]])k.hoop([51+u,151,1],s,2.7,"steel",[1,0,0]);
    for(const x of [83,397]){
      k.box([x,202,0],34,37,38,"slate");
      k.hoop([x,151,1],r+2,4.5,"brass",[1,0,0]);
    }
    // Time of flight is the integral of the area ratio. A constant flux
    // puts dye particles three times farther apart in the throat.
    if(q.show){
      const stations=[[0,0,1]];
      let volume=0,d=0;
      for(let j=1;j<profile.length;j++){
        const [A,u]=profile[j-1],[B,v]=profile[j];
        for(let i=1;i<=12;i++){
          const b=mix(u,v,i/12),ratio=mix(A,B,i/12)/r;
          volume+=(b-d)*(ratio**2+stations.at(-1)[2]**2)/2;
          d=b;stations.push([volume,d,ratio]);
        }
      }
      for(let j=0;j<17;j++){
        const s=(j/17*volume+q.x*q.t*56)%volume;
        const l=stations.findIndex(p=>p[0]>s),a=stations[l-1],b=stations[l];
        const u=(s-a[0])/(b[0]-a[0]),x=51+mix(a[1],b[1],u),v=mix(a[2],b[2],u);
        k.ball([x,151,0],2.6,"sun");
        for(const side of [-1,1])k.ball([x,151+side*v*14,0],1.9,"ray");
      }
    }
    const c=[99,67,17],at=v=>polar(c,35,pi*(.8+1.4*(v-1)/4));
    k.rod([99,118,0],[99,67,0],7,"chrome");
    axle(k,[99,67,3],44,25,"slate");
    k.hoop(c,37,3,"brass");
    for(let i=0;i<5;i++)k.rod(c,polar(c,37,.4*pi*i),2.5,"steel");
    k.rod(c,at(q.x),4.8,"hot");k.ball(at(q.x),8,"mint");
    pin(k,q,"x","給水弁を回す",at);
    k.path([[242,132,0],[242,63,0],[308,63,0]],4,"copper");
    dial(k,[310,63,17],54,q.show?(q.ys[0]+50)/100:null,q.reference?(q.reference.ys[0]+50)/100:null,10,.5);
    k.rod([161,141,0],[161,100,0],3,"steel");
    k.rod([161,115,0],[161,80,0],8,"glass");
    k.rod([161,105,0],[161,80,0],6,"sun");
    k.ball([161,77,0],10,"rubber");
    k.mark("染料を注ぐ",[161,77,0],"read");
  });

  solid("measure-gas",(k,q)=>{
    k.view(-12,14,[239,125,0],469);
    k.baseplate(240,222,440,128);
    const names=["ボンベ A","ボンベ B","ボンベ C","ボンベ D"];
    for(const [i,V] of [20,40,30,24].entries()){
      const x=67+i*78,top=197-V*3,T=[300,280,360,320][i],N=[12,24,12,18][i];
      k.rod([x,221,0],[x,205,0],34,"slate");
      k.rod([x,205,0],[x,197,0],30,["mint","blue","hot","copper"][i]);
      k.rod([x,197,0],[x,top,0],28,"glass");
      k.rod([x,top,0],[x,top-8,0],29,q.i===i?"brass":"steel",25);
      k.rod([x,top-8,0],[x,top-20,0],9,"slate");
      k.box([x,top-20,0],31,5,10,q.i===i?"glow":"chrome");
      for(let j=1;j<=N;j++){
        const a=j*2.4+tau*q.t*Math.sqrt(T/300),b=tau*q.t*Math.sqrt(T/300)+j*1.65;
        k.ball([x+20*Math.cos(a),mix(top+6,191,.5+.48*Math.sin(b)),18*Math.sin(a)],2.7,j%3?"ray":"sun");
      }
    }
    pin(k,q,"x",names[q.i],(_,i)=>[67+i*78,176-[20,40,30,24][i]*3,0]);
    foot(k,391,85,-30);
    dial(k,[391,90,-8],53,q.show?q.ys[0]/200:null,q.reference?q.reference.ys[0]/200:null,10);
    const X=67+q.i*78,Y=177-[20,40,30,24][q.i]*3;
    k.path([[X,Y,0],[X,33,-9],[382,33,-9],[382,42,-9]],2.8,"copper");
    k.box([391,196,0],48,49,41,"slate");
    k.rod([391,172,0],[391,154,0],7,"steel");
    k.path([[392,136,-10],[392,160,-10],[392,160,0]],3,"chrome");
    const port=[391,164,15];
    axle(k,port,13,18,"brass");
    k.box([391,164,27],38,9,9,q.show?"mint":"hot",q.show?0:.76);
    k.mark("開栓して測圧",[391,164,27],"read");
  });

  solid("measure-gas-laws",(k,q)=>{
    k.view(-10,16,[240,122,0],469);
    k.baseplate(240,222,439,140);
    const p=v=>[50+23*v,138,0],piston=p(q.x);
    k.rod([50,138,0],[292,138,0],49,"glass");
    for(const [x,r] of [[46,53],[299,53]]){
      k.rod([x-6,138,0],[x+6,138,0],r,"steel");
      k.box([x,196,0],21,50,48,"slate");
    }
    k.rod([50,138,0],piston,46,q.z>300?"glass":"haze");
    k.rod(piston,[piston[0]+10,138,0],47,"brass");
    k.rod([piston[0]+5,138,0],[343,138,0],8,"steel");
    for(const x of [3,4,5,6,8,10])k.hoop(p(x),50,1.4,"chrome",[1,0,0]);
    const grip=v=>[p(v)[0],82,0];
    k.rod(piston,grip(q.x),4,"steel");k.box(grip(q.x),19,14,39,"mint");
    pin(k,q,"x","押し引きするピストン",grip);
    for(let j=1;j<=20;j++){
      const phase=tau*q.t*Math.sqrt(q.z/300);
      const x=mix(58,piston[0]-7,.5+.49*Math.sin(4*j+phase));
      k.ball([x,138+34*Math.cos(1.49*j+phase),25*Math.sin(1.49*j+phase)],3.2,q.z>300?"sun":"ray");
    }
    k.box([169,204,0],214,18,58,q.z>300?"copper":"blue");
    k.path([[262,205,0],[410,205,0],[410,184,0]],4,"copper");
    const temp=v=>[411,181-(v-240)*.49,0];
    thermo(k,[412,181,0],102.9,(q.z-240)/210,q.reference?(q.reference.z-240)/210:null,q.z>300?"laser":"ray");
    k.box(temp(q.z),28,13,21,"brass");
    pin(k,q,"z","恒温槽を調整",temp);
    if(q.reference)k.hoop(p(q.reference.x),51,2,"uv",[1,0,0]);
    foot(k,348,66,-28);
    dial(k,[348,65,-6],46,q.show?q.ys[0]/300:null,q.reference?q.reference.ys[0]/300:null,15);
    k.path([[46,136,-12],[46,33,-12],[312,33,-12]],3,"copper");
    const valve=[72,46,1];
    k.rod([72,34,-12],valve,5,"steel");
    axle(k,valve,11,13,"brass");
    k.box([72,46,10],8,29,6,"hot",q.show?pi/2:0);
    k.mark("圧力計を接続",[72,46,10],"read");
  });

  solid("measure-heat",(k,q)=>{
    k.view(13,13,[239,125,0],452);
    k.baseplate(240,222,421,148);
    const v=q.x,s=limit(q.t/.74),flow=s*s*(3-2*s);
    const h=mass=>[108,145-.7*mass,35];
    foot(k,61,31,-39);
    k.box([86,154,-19],79,9,48,"steel");
    k.box([61,142,1],9,12,41,"slate");
    jar(k,[108,150,0],37,126,.7*v*(1-flow),"water");
    ruler(k,[61,40,21],105,6,true,2);
    const stop=h(v);
    k.hoop([108,stop[1],0],38,2.8,"brass",[0,1,0]);
    k.box(stop,29,9,15,"hot");
    pin(k,q,"x","湯を量る",h);
    k.path([[108,147,0],[108,168,0],[175,168,0],[175,99,0],[237,99,0]],5.5,"copper");
    // A metering pump pushes the measured charge over the rim.
    const pump=[175,134,0];
    axle(k,pump,21,25,"slate");
    axle(k,[175,134,16],15,10,"brass");
    const handle=polar([175,134,22],12,tau*flow-pi/2);
    k.ball(handle,6,"mint");k.mark("保温瓶へ送る",handle,"read");
    if(s>0&&s<1)k.rod([237,98,0],[237,216-.6*v*flow,0],3.2,"ray");
    // Cup size, lining and empty temperature stay identical for every
    // blinded heat capacity. Only the final equilibrium thermometer differs.
    jar(k,[276,221,0],61,113,.6*v*flow);
    k.hoop([276,110,0],62,4,"steel",[0,1,0]);
    k.hoop([276,215,0],62,4,"steel",[0,1,0]);
    k.path([[331,129,0],[368,129,0],[368,184,0],[331,184,0]],6,"ceramic");
    for(const sign of [-1,1])k.rod([276+sign*58,112,0],[276+sign*58,214,0],4,"ceramic");
    k.rod([297,58,0],[297,212,0],3,"steel");
    k.path([[297,57,0],[392,57,0],[392,84,0]],2.5,"dark");
    foot(k,398,55,-15);
    k.box([401,123,-10],57,159,9,"slate");
    const theta=q.show?flow/(flow+(60-q.ys[0])/(q.ys[0]-20)):null;
    thermo(k,[392,177,1],107,theta,q.reference?(q.reference.ys[0]-20)/40:null,"sun");
  });

  solid("measure-thermo1",(k,q)=>{
    k.view(10,15,[240,120,0],465);
    k.baseplate(240,222,430,156);
    const Q=[90,-20,10,-50,40],W=[30,20,70,-20,-10];
    // Signed strokes on each programme card encode heat and external
    // work independently. Their directions are fixed by the stated signs.
    const at=i=>[80+80*i,190,52];
    for(let i=0;i<5;i++){
      const [x,y,z]=at(i);
      k.box([x,y,z],63,58,22,i===q.i?"blue":"slate");
      k.box([x,197,65],52,2,3,"steel");
      const tip=v=>197-Math.sign(v)*(6+.27*Math.abs(v));
      k.arrow([x-11,197,68],[x-11,tip(Q[i]),68],2.1,"laser");
      k.arrow([x+11,197,68],[x+11,tip(W[i]),68],2.1,"sun");
    }
    pin(k,q,"x",["操作 A","操作 B","操作 C","操作 D","操作 E"][q.i],(_,i)=>at(i));
    const x=195+W[q.i]*q.t;
    foot(k,130,96,-32);foot(k,279,96,-32);
    k.rod([126,93,-12],[288,93,-12],56,"glass");
    k.rod([121,93,-12],[130,93,-12],58,"steel");
    k.rod([282,93,-12],[291,93,-12],58,"slate");
    k.rod([x,93,-12],[x+10,93,-12],54,"brass");
    k.rod([x+10,93,-12],[320,93,-12],6,"chrome");
    k.box([195,93,45],2,88,4,"steel");
    k.box([126,93,-13],10,67,78,"copper");
    if(q.show){
      const heat=Q[q.i],work=W[q.i];
      const l=[110-Math.abs(heat)*.85,108,2],r=[110,108,2];
      k.arrow(heat>0?l:r,heat>0?r:l,3.5,"laser");
      const a=[292,61,2],b=[292+Math.abs(work)*.89,61,2];k.arrow(work>0?a:b,work>0?b:a,3.3,"sun");
    }
    // A centre-zero register retains the signed ΔU of the preceding run.
    foot(k,407,66,-28);
    k.box([397,94,-12],56,155,18,"dark");
    ruler(k,[400,29,0],132,12,true,6,23);
    if(q.reference)k.box([409,95-1.1*q.reference.ys[0],5],26,4,5,"uv");
    if(q.show)k.box([385,95-1.1*q.ys[0],5],27,4,5,"glow");
    foot(k,66,59,-16);
    const lever=q.show?[90,72,10]:[82,30,10];
    k.box([66,63,-4],21,24,29,"slate");
    cock(k,[66,57,10],lever,q.show);
    k.mark("カードを送る",lever,"read");
  });

  solid("measure-hydrostatic-pressure",(k,q)=>{
    k.view(9,12,[240,121,0],463);
    k.baseplate(240,222,429,149);
    const ref=q.reference,h=v=>53+13.6*v,p=v=>[170,h(v),0];
    bath(k,[168,221,0],244,188,125,164,"haze");
    ruler(k,[78,53,44],136,10,true,5,22);
    foot(k,276,24,-23);
    k.box([225,22,-13],117,13,38,"steel");
    k.rod([170,22,0],p(q.x),2.7,"dark");
    axle(k,p(q.x),18,20,"brass");
    axle(k,[170,h(q.x),13],12,8,"slate");
    k.hoop([170,h(q.x),17],9,2,"chrome");
    axle(k,[170,h(q.x),20],6,3,"mint");
    pin(k,q,"x","深さを調整",p);
    if(ref)k.box([106,h(ref.x),40],51,3,4,"uv");
    k.path([[278,22,-22],[360,22,-22],[360,58,-22]],3,"dark");
    // Pressure and depth both advance downward. Subtracting a purple
    // reference removes the same offset anywhere on the scale.
    foot(k,369,41,-32);
    k.box([370,114,-5],92,163,26,"slate");
    const y=v=>47+v;
    ruler(k,[372,47,10],130,13,true,5,32);
    if(q.show){
      const pressure=q.ys[0]*q.t;
      k.box([338,47+pressure/2,12],10,pressure,5,"mint");
      k.rod([343,y(pressure),15],[366,y(pressure),15],5,"sun",0);
    }
    if(ref)k.rod([405,y(ref.ys[0]),15],[376,y(ref.ys[0]),15],5,"uv",0);
    const plug=[274,58,15];
    k.rod([274,20,-19],plug,6,"chrome");
    axle(k,plug,16,26,"dark");
    axle(k,[274,58,31],11,14,q.show?"mint":"brass");
    k.mark("センサー接続",[274,58,35],"read");
  });

  solid("measure-phase-change",(k,q)=>{
    k.view(-10,19,[240,125,0],468);
    k.baseplate(240,222,436,146);
    const ref=q.reference,E=q.show?q.t*q.ys[1]:0;
    const mass=Math.max(0,1-E/33.4);
    // Equivalent volume units. The dry cube rests on the floor, then
    // floats as the melt fills the gaps. Once afloat the level is fixed.
    const side=96,volume=side*side*79,rho=.917;
    const ice=Math.cbrt(volume*mass/rho),y=207;
    const water=Math.min(79,volume*(1-mass)/(side*side-ice*ice));
    const bottom=Math.min(y,y-water+rho*ice);
    k.box([234,216,0],121,10,119,"slate");
    k.rod([234,211,0],[234,207,0],54,q.show?"hot":"copper");
    bath(k,[234,211,0],100,122,100,water,"haze");
    if(ice>.001){
      k.box([234,bottom-ice/2,0],ice,ice,ice,"haze");
      for(const s of [-1,1]){
        k.box([234,bottom-ice/2,s*ice*.5],ice,ice,1.2,"glass");
        k.box([234+s*ice*.5,bottom-ice/2,0],1.5,ice,ice,"glass");
        for(const r of [-1,1])k.rod([234+s*ice/2,bottom-ice,r*ice/2],[234+s*ice/2,bottom,r*ice/2],1.1,"ray");
      }
      k.path([[-.5,-.5],[.5,-.5],[.5,.5],[-.5,.5],[-.5,-.5]].map(([x,z])=>[234+x*ice,bottom-ice,z*ice]),1.4,"chalk");
    }
    // Two different mechanisms: a tapped resistor and a timer stop.
    k.box([100,119,-7],91,159,59,"slate");
    k.box([100,208,-7],100,25,71,"dark");
    const tap=P=>[98,47+124*80*(1/P-1/200)/.6,27];
    k.coil([96,47,19],[96,172,19],24,11,2.8,"copper");
    k.box(tap(q.x),82,9,23,"brass");
    pin(k,q,"x","抵抗器の端子",tap);
    const timer=[369,111,10],at=t=>polar(timer,53,pi*(.82+1.36*(t-100)/140));
    foot(k,369,119,-30);
    axle(k,[369,111,-7],66,29,"slate");axle(k,[369,111,8],61,4,"rubber");
    for(const t of q.zs)k.rod(blend(timer,at(t),.72),at(t),1.6,"steel");
    k.hoop(timer,60,2.4,"chrome");
    k.rod(timer,at(q.z),3,"brass");k.ball(at(q.z),8,"hot");
    pin(k,q,"z","加熱時間",at);
    k.path([[138,184,-14],[178,184,-14],[178,211,-14],[213,211,-14]],3,"dark");
    const plug=[174,70,21];
    k.box([175,68,0],26,43,36,"slate");
    k.rod([141,68,0],[173,68,0],4,"copper");
    k.box(plug,16,26,10,q.show?"glow":"hot",0,0,q.show?.35:-.35);
    k.mark("通電する",plug,"read");
    k.box([247,43,-10],150,26,9,"dark");
    k.rod([179,44,-10],[179,71,-10],4,"steel");
    if(ref)k.box([181+2.75*ref.ys[1],43,-2],3,24,3,"uv");
    if(q.show){
      k.box([181+1.375*E,43,-3],2.75*E,10,3,"sun");
      k.box([181+2.75*E,43,0],3,16,3,"glow");
    }
  });

  solid("measure-heat-transfer",(k,q)=>{
    k.view(-16,18,[240,119,0],464);
    k.baseplate(240,222,440,142);
    const c=209,left=r=>c-64*r,right=r=>c+64*r;
    const a=left(q.x),b=right(q.z);
    // Constant conductivity within each sheet. The two faces slide
    // independently against one common interface and the same area.
    k.box([(a+c)/2,150,0],c-a,135,72,"wood");
    k.box([(b+c)/2,150,0],b-c,135,72,"ceramic");
    k.box([208,150,0],4,137,74,"steel");
    for(let i=0;i<q.z*2;i++){
      const x=c+i*32;
      for(let j=0;j<4;j++)k.rod([x+1,86+32*j,38],[x+27,109+32*j,38],1.5,"copper");
    }
    for(const [x,s,m] of [[a,-1,"red"],[b,1,"blue"]]){
      k.box([x+s*7,150,0],14,140,82,m);
      k.box([x+s*8,208,0],25,25,101,"slate");
      // Both grips project forward of the full-depth plates. Viewed
      // from the hot side the cold-side grip still clears the insulation.
      for(const [y,v] of [[111,125],[177,165]]){
        k.path([[x+s*8,y,40],[x+s*8,y,53],[x+s*29,y,53],[x+s*29,v,53]],5,"chrome");
      }
      k.rod([x+s*29,125,53],[x+s*29,165,53],6.5,"brass");
    }
    pin(k,q,"x","壁材を交換",v=>[left(v)-29,145,58]);
    pin(k,q,"z","断熱材を敷く",v=>[right(v)+29,145,58]);
    // All three arrows are through both sheets. Slope and interface
    // temperature use the same 20 K difference as Φ = 12·20 / ΣR.
    if(q.show){
      const t=q.z/(q.x+q.z);
      k.path([[a,104,44],[c,194-90*t,44],[b,194,44]],2.7,"laser");
      k.ball([c,194-90*t,44],5,"sun");
      for(let j=0;j<3;j++)k.arrow([a-10,96+51*j,42],[b+10,96+51*j,42],1+q.ys[0]/120,"sun");
    }
    foot(k,214,31,-47);
    k.box([230,36,-33],291,25,11,"dark");
    if(q.reference)k.box([98+1.1*q.reference.ys[0],36,-24],4,26,3,"uv");
    if(q.show)k.box([98+.55*q.ys[0],36,-24],1.1*q.ys[0],11,3,"sun");
    const y=q.show?mix(190,96,Math.sin(pi*q.t)):190,lens=[205,y,61];
    k.box([205,(y+212)/2,56],14,212-y,11,"steel");
    k.box([205,209,57],44,24,20,"dark");
    k.box(lens,49,29,19,"slate");
    axle(k,[205,y,49],12,8,"brass");
    axle(k,[205,y,74],11,8,q.show?"ray":"glass");
    k.mark("熱流を測る",[205,y,76],"read");
  });

  solid("measure-thermal-expansion",(k,q)=>{
    k.view(10,17,[240,125,0],469);
    k.baseplate(240,222,443,147);
    // Horizontal clearance is enlarged by 8 units/mm. The steel ends
    // stop at contact; the separate signed scale is the free allowance.
    const gap=q.show?mix(9,q.ys[0],q.t):9,g=Math.max(0,gap);
    for(const side of [-1,1]){
      const inner=240+side*g*4,outer=240+side*198,mid=(inner+outer)*.5;
      const w=Math.abs(outer-inner);
      k.box([outer-side*19,173,0],37,95,91,"slate");
      k.box([outer-side*19,134,0],47,12,92,"dark");
      for(const y of [100,124])k.box([mid,y,0],w,7,73,"steel");
      k.box([mid,112,0],w,23,12,"blue");
      k.box([inner+side*3,112,0],6,31,73,"chrome");
      k.box([outer,109,0],9,51,85,"brass");
      for(const z of [-25,25])k.rod([outer-side*19,98,z],[outer-side*19,88,z],6,"slate");
      k.box([mid,128,0],w-10,3,64,q.show?"hot":"copper");
      if(q.reference)k.box([240+side*Math.max(0,q.reference.ys[0])*4,112,42],3,39,6,"uv");
    }
    if(gap<=0){
      k.box([240,112,0],3.5,37,82,"laser");
      if(gap<0)for(const sign of [-1,1])k.arrow([240+sign*8,81,0],[240+sign*(8-17*gap),81,0],2.5,"sun");
    }
    const y=49,x=v=>194+17*v;
    k.box([236,y,-17],219,33,12,"slate");
    for(const u of [144,327])foot(k,u,y,-46);
    ruler(k,[x(-3),y,-8],204,12,false,3,16);
    k.box([x(0),y,-4],3,26,3,"laser");
    if(q.show)k.box([x(gap),y-12,3],4,20,5,"sun");
    if(q.reference)k.box([x(q.reference.ys[0]),y+12,3],4,20,5,"uv");
    const at=v=>[91+5.45*(v-10),177,46];
    k.box([199,189,33],269,60,21,"slate");
    k.box([199,177,44],240,19,3,"dark");
    for(const v of q.xs)k.box(at(v),2,11,3,"steel");
    k.box(at(q.x),13,34,14,"brass");
    k.box([at(q.x)[0],177,56],11,19,8,"hot");
    pin(k,q,"x","昇温幅を調整",at);
    k.path([[324,173,32],[376,173,32],[376,134,32]],4,"copper");
    const trigger=[371,176,48];
    axle(k,trigger,18,15,"dark");
    k.box([371,176,58],12,25,12,q.show?"glow":"hot",q.show?.8:-.8);
    k.mark("両端を加熱",[371,176,58],"read");
  });

  solid("measure-viscosity-reynolds",(k,q)=>{
    k.view(7,14,[240,124,0],469);
    k.baseplate(240,222,438,142);
    // Set the pump throw independently of the sample on the five-port
    // manifold. Radius is fixed. Dye and collection rate do not share a scale.
    const arm=v=>[60,177-v*35,8];
    k.rod([61,202,0],[61,56,0],21,"glass");
    k.rod([61,198,0],[61,arm(q.x)[1],0],19,"water");
    k.rod([61,arm(q.x)[1]+5,0],[61,arm(q.x)[1]-4,0],20,"rubber");
    k.rod([61,arm(q.x)[1],0],[61,arm(q.x)[1]-46,0],4,"steel");
    k.box([61,arm(q.x)[1]-46,0],45,8,28,"brass");
    pin(k,q,"x","押す長さ",v=>[61,arm(v)[1]-46,0]);
    k.box([189,85,-33],193,11,69,"steel");
    k.box([189,93,-33],201,8,74,"slate");
    foot(k,119,87,-48);foot(k,268,87,-48);
    const at=(_,i)=>[110+i*39,96,5];
    for(let i=0;i<5;i++){
      const x=110+39*i;
      jar(k,[x,79,-20],15,46,33,i===q.j?"water":"haze");
      k.rod([x,35,-20],[x,29,-20],16,"brass");
      k.rod([x,79,-20],[x,108,-20],3,"chrome");
    }
    k.box([188,106,-20],179,8,11,"slate");
    k.box(at(q.z,q.j),25,13,36,"mint");
    pin(k,q,"z","試料を替える",at);
    k.path([[61,193,0],[61,154,0],[101,154,0]],6,"steel");
    k.path([[107,107,-21],[107,154,-21],[107,154,0]],4.5,"chrome");
    k.rod([91,154,0],[331,154,0],27,"glass");
    for(const x of [97,324]){
      k.hoop([x,154,0],28,3.8,"brass",[1,0,0]);
      k.box([x,199,0],14,44,24,"slate");
    }
    // Route the dye trigger in front of the inlet, below the sample selector.
    k.path([[129,133,38],[112,133,38],[112,154,38],[112,154,0],[133,154,0]],3,"copper");
    k.rod([129,133,38],[129,133,45],9,"steel");
    k.ball([129,133,46],8,"hot");
    k.mark("染料を入れる",[129,133,50],"read");
    jar(k,[390,221,0],36,144,q.show?44*q.ys[0]*q.t:0);
    ruler(k,[432,106,0],110,10);
    if(q.reference)k.box([420,216-44*q.reference.ys[0],13],32,4,4,"uv");
    k.path([[331,154,0],[346,154,0],[346,59,0],[384,59,0],[384,74,0]],4.5,"chrome");
    if(q.show){
      const Re=q.ys[1],flow=q.ys[0];
      const wave=limit((Re-2000)/2100);
      k.path(sample(84,t=>[133+192*t,154+18*t*wave*Math.sin(35*t-tau*q.t),12*t*wave*Math.cos(25*t-tau*q.t)]),2.25,"sun");
      for(let j=0;j<8;j++){
        const a=(j/8+q.t*q.x/3.2)%1;
        k.ball([119+203*a,138+5*a*wave*Math.cos(15*a-tau*q.t),-6],2.6,"ray");
      }
      k.rod([384,74,0],[384,216-44*flow*q.t,0],2.8,"ray");
      // A continuous indicator still resolves Re below the onset of mixing.
      k.box([212,203,0],202,15,12,"dark");
      k.box([114+.018*Re,203,9],.036*Re,7,5,"mint");
      k.box([186,203,13],2.5,17,3,"steel");
      if(q.reference)k.box([114+.036*q.reference.ys[1],203,16],3,16,4,"uv");
    }
  });

  solid("measure-continuity-hydraulic",(k,q)=>{
    k.view(-11,14,[240,122,0],466);
    k.baseplate(240,222,441,150);
    // Keep the force test and the unloaded travel test distinct. A small
    // input may deliver the geometric travel, never lift a 1000 N mass.
    const r=22,R=v=>r*Math.sqrt(v),lift=8*(q.ys?.[1]||0)*q.t;
    const low=85+96*q.t,high=126-lift;
    k.rod([86,198,0],[352,198,0],17,"steel");
    for(const [x,w,y] of [[86,r,low],[352,R(q.x),high]]){
      k.rod([x,211,0],[x,72,0],w+3,"glass");
      k.rod([x,211,0],[x,y,0],w,"water");
      k.rod([x,y,0],[x,y-11,0],w+1,"brass");
      k.rod([x,y-10,0],[x,y-28,0],8,"chrome");
      k.rod([x,221,0],[x,210,0],w+6,"slate");
      k.hoop([x,72,0],w+3,2.8,"steel",[0,1,0]);
    }
    k.rod([352,high-28,0],[352,high-35,0],R(q.x)+8,"mint");
    const jaw=v=>[352-R(v)-7,89,19];
    k.box(jaw(q.x),12,38,16,"hot");
    k.rod([352,89,19],jaw(q.x),3,"steel");
    pin(k,q,"x","シリンダー径",jaw);
    k.rod([86,low-27,0],[86,low-34,0],21,"slate");
    for(let i=0;i<q.z/20;i++)k.rod([86,low-34-5.5*i,0],[86,low-39-5.5*i,0],19,i<4?"copper":"brass");
    const load=F=>[86,low-36-5.5*(F/20-1),15];
    pin(k,q,"z","荷重を替える",load);
    const trigger=q.show?[169,133,11]:[199,105,11];
    k.rod([179,198,0],[179,141,0],8,"chrome");
    cock(k,[179,143,11],trigger,q.show);
    k.mark("弁を開ける",trigger,"read");
    foot(k,194,52,-37);
    k.box([194,56,-30],38,114,10,"slate");
    ruler(k,[195,8,-20],96,12,true,3,21);
    // One major tick is 500 N, with 1000 N at the centre.
    k.box([195,56,-16],25,2.5,2,"ray");
    if(q.show)k.rod([167,104-.048*q.ys[0],-14],[195,104-.048*q.ys[0],-14],6,"sun",0);
    foot(k,437,66,34,7);
    ruler(k,[437,67,41],24,6,true,2);
    if(q.reference){
      k.rod([221,104-.048*q.reference.ys[0],-14],[198,104-.048*q.reference.ys[0],-14],6,"uv",0);
      k.box([437,91-8*q.reference.ys[1],45],19,3,3,"uv");
    }
    k.box([437,high-35,44],17,3,4,"glow");
    k.rod([352,high-32,0],[437,high-35,44],1.6,"chrome");
  });

  solid("measure-heat-engine-principle",(k,q)=>{
    k.view(8,14,[240,119,0],472);
    k.baseplate(240,222,440,138);
    const names=["ピストン A","ピストン B","ピストン C","ピストン D"];
    const x=i=>70+i*82;
    for(const [i,A] of [4,2,6,5].entries()){
      const u=x(i),r=13.2*Math.sqrt(A),load=[8,7,9,12][i],active=q.i===i;
      k.rod([u,202,0],[u,103,0],r+2,"glass");
      k.rod([u,221,0],[u,200,0],r+4,"slate");
      k.rod([u,200,0],[u,194,0],r+2,active&&q.show?"hot":"copper");
      k.rod([u,124,0],[u,114,0],r,"brass");
      k.rod([u,114,0],[u,89,0],6,"chrome");
      k.rod([u,89,0],[u,83,0],26,active?"mint":"slate");
      k.rod([u,83,0],[u,83-3.25*load,0],19,"steel");
      for(let j=1;j<load;j+=2)k.hoop([u,83-3.25*j,0],19,1.05,"dark",[0,1,0]);
      k.hoop([u,103,0],r+2,2,active?"glow":"steel",[0,1,0]);
      if(active&&q.show){
        // Limit from below: force first balances resistance. This is not
        // an expansion stroke, so the piston is still at its starting stop.
        k.arrow([u,124+3.25*load*q.t,0],[u,124,0],3.4,"sun");
        k.arrow([u,83-3.25*load,23],[u,83,23],2.4,"laser");
      }
    }
    pin(k,q,"x",names[q.i],(_,i)=>[x(i),85,19]);
    foot(k,405,94,-33);
    k.path([[x(q.i),160,0],[x(q.i),160,-46],[405,160,-46],[405,99,-46]],3.5,"copper");
    dial(k,[405,93,-10],49,q.show?q.ys[0]*q.t/50:null,q.reference?q.reference.ys[0]/50:null,10);
    k.box([406,198,0],52,45,50,"slate");
    k.rod([407,175,0],[407,150,0],10,"steel");
    k.box([407,155,0],36,9,22,q.show?"hot":"brass");
    k.mark("徐々に加圧",[407,155,8],"read");
  });

  solid("measure-density-lab",(k,q)=>{
    k.view(-12,14,[240,119,0],462);
    k.baseplate(240,222,443,146);
    const before=[40,35,30,56],after=[60,75,54,72];
    const m=before[q.i],v=after[q.i]-m,ref=q.reference;
    const r=i=>Math.cbrt((after[i]-before[i])/20);
    // The shelf holds small faceted copies. The cylinder uses a calibrated
    // axial profile whose frustum volumes equal the labelled displacement.
    function rock([x,y,z],s,c){
      k.prism([[-16,-8],[-5,-17],[14,-12],[18,0],[9,14],[-11,13],[-17,4]].map(([a,b])=>[x+a*s,y+b*s]),z,26*s,c);
      k.rod([x-12*s,y,z+13*s],[x+7*s,y-8*s,z+13*s],1.7,"brass");
    }
    for(let i=0;i<4;i++){
      const x=84+94*(i%2),y=86+100*Math.floor(i/2);
      k.box([x,y+26,2],81,12,66,i===q.i?"mint":"slate");
      k.box([x,y+11,2],64,18,51,"dark");
      k.box([x,y+41,-20],70,18,23,"slate");
      rock([x,y-8,4],r(i),i===q.i?"brass":"steel");
    }
    pin(k,q,"x",["岩石 A","岩石 B","岩石 C","岩石 D"][q.i],(_,i)=>[84+94*(i%2),78+100*Math.floor(i/2),15]);
    for(const x of [84,178])foot(k,x,78,-26);
    const y=ml=>216-1.9*ml;
    const R=37,shape=[[.8,0],[1,.12],[.91,.43],[1,.72],[.95,.87],[.63,1]];
    const area=u=>{
      let sum=0;
      for(let i=1;i<shape.length;i++){
        const [a,s]=shape[i-1],[b,t]=shape[i];
        if(u<=s)break;
        const end=Math.min(u,t),c=mix(a,b,(end-s)/(t-s));
        sum+=(end-s)*(a*a+a*c+c*c)/3;
      }
      return sum;
    };
    const H=v*1.9*(41.5/R)**2/area(1);
    const e=limit((q.t-.24)/.5),level=m+area(e)/area(1)*v;
    jar(k,[347,221,0],44,171,1.9*level);
    ruler(k,[408,y(80),9],152,16,true,4);
    k.box([384,215,5],87,11,23,"slate");
    k.rod([391,64,0],[411,64,6],2,"chrome");
    k.box([390,y(m),22],49,3.5,4,"sun");
    if(q.show)k.box([389,y(level),22],42,3.5,5,"ray");
    if(ref){
      const start=before[ref.i],end=after[ref.i];
      k.box([429,y((start+end)/2),22],5,1.9*(end-start),4,"uv");
    }
    // The submerged depth is eH. As dV/dh is smaller than the bore
    // area, the rock always descends while the meniscus rises.
    const bottom=q.t<.24?mix(24+H,y(m),q.t/.24):q.t<=.74?y(level)+e*H:mix(y(m+v)+H,211,(q.t-.74)/.26);
    foot(k,266,13,-20);
    k.box([304,15,-6],106,10,35,"steel");
    k.rod([347,16,0],[347,bottom-H,0],1.4,"steel");
        k.lathe([347,bottom,0],[[0,0],...shape.map(([s,t])=>[R*s,H*t]),[0,H]],"slate");
    for(const [d,a] of [[.44,.45],[.64,1.65]]){
      k.path(sample(23,u=>{
        const t=d+.09*Math.sin(tau*u+a)+.018*Math.cos(6*tau*u),j=shape.findIndex(p=>p[1]>t);
        const [lo,s]=shape[j-1],[hi,e]=shape[j];
        return flat([347,bottom-t*H,0],R*mix(lo,hi,(t-s)/(e-s))+.25,tau*u);
      }),1.5,"brass");
    }
    axle(k,[264,75,0],21,30,"slate");
    const h=polar([264,75,18],16,tau*q.t);
    k.rod([264,75,18],h,4,"brass");k.ball(h,8,"hot");
    k.mark("水に沈める",h,"read");
  });

  solid("measure-atmospheric-pressure",(k,q)=>{
    k.view(12,18,[240,122,0],468);
    k.baseplate(240,222,445,161);
    const ref=q.reference,r=v=>14*Math.sqrt(v),R=r(q.x),F=(q.ys?.[0]||0)*q.t;
    // A symmetric pair of hemispheres and a single load cell. Both
    // grips carry F, so one must not add their magnitudes.
    for(const s of [-1,1]){
      const profile=sample(15,u=>[R*Math.cos(pi*.5*u),R*Math.sin(pi*.5*u)]);
      k.lathe([240,121,0],profile,s===1?"copper":"brass",[s,0,0]);
      k.hoop([240+s*4,121,0],R,5,"steel",[1,0,0]);
      k.rod([240+s*(R-4),121,0],[240+s*99,121,0],9,"slate");
      k.hoop([240+s*105,121,0],15,4,"brass");
      k.box([240+s*187,167,0],22,106,73,"slate");
      if(q.show)for(const sy of [-1,1])k.arrow([240+s*(R+21),121+sy*.57*R,0],[240+s*R*.84,121+sy*.57*R,0],2.4,"ray");
    }
    k.hoop([240,121,0],R+1,2,"rubber",[1,0,0]);
    k.rod([51,121,0],[122,121,0],7,"steel");
    k.box([51,120,0],26,37,67,"slate");
    for(const side of [-1,1])k.box([240,121+side*(R+6),12],46,7,45,"chrome");
    const at=v=>[240,115-r(v),39];
    k.box([222,121,36],7,166,7,"steel");
    k.box(at(q.x),44,9,15,"mint");
    pin(k,q,"x","半球の口径",at);
    k.coil([357,121,0],[395+.11*F,121,0],13,6,2.1,"steel");
    k.rod([395+.11*F,121,0],[434,121,0],6,"copper");
    const handle=[428,98,24];
    axle(k,[428,121,12],27,19,"dark");
    k.rod([428,121,24],handle,4,"brass");k.ball(handle,10,"hot");
    k.mark("排気して引く",handle,"read");
    k.box([240,204,42],275,29,16,"dark");
    k.box([240,214,42],244,13,17,"slate");
    ruler(k,[115,204,53],250,10,false,2);
    if(ref)k.box([115+ref.ys[0],197,58],4,12,4,"uv");
    if(q.show)k.box([115+F,211,58],4,13,4,"sun");
  });

  solid("measure-surface-tension",(k,q)=>{
    k.view(10,11,[240,118,0],462);
    k.baseplate(240,222,435,141);
    const ref=q.reference,second=ref?.x??.6;
    const waterline=164,rise=limit((q.t-.25)/.75);
    bath(k,[245,221,0],323,83,105,10+43*limit(q.t/.25),"haze");
    for(const x of [105,375])foot(k,x,18,-37);
    k.rod([385,140,0],[385,206,0],7,"steel");
    k.box([240,21,-32],294,10,32,"steel");
    // Equal vertical scale on both tubes. Bore is enlarged separately
    // so that a 0.20 mm radius is visible on a phone.
    const at=r=>[165+53*r,64,11];
    for(const [i,x,r,h] of [[0,165,q.x,q.ys?.[0]],[1,315,second,ref?.ys[0]??(q.show?144/9.8/.6:null)]]){
      const bore=26*r,colour=i?"uv":"ray",level=waterline-1.79*(h||0)*rise;
      k.rod([x,20,0],[x,199,0],bore+2,"glass");
      k.hoop([x,20,0],bore+1,1.7,"steel",[0,1,0]);
      k.hoop([x,199,0],bore+1,1.7,"steel",[0,1,0]);
      k.rod([x,21,-32],[x,21,-bore],4.5,"brass");
      if(h!=null&&q.t>=.25){
        k.rod([x,198,0],[x,level,0],bore,"water");
        k.lathe([x,level,0],sample(12,u=>[bore*u,Math.min(6,bore*.57)*u*u]),"haze");
        k.hoop([x,level-Math.min(6,bore*.57),0],bore,1.35,colour,[0,1,0]);
        k.rod([x,level,bore+2],[i?251:229,level,bore+2],1.5,colour);
      }
    }
    foot(k,240,25,-21);
    ruler(k,[240,29.75,0],134.25,15,true,5,19);
    if(ref)k.box([250,164-1.79*ref.ys[0],5],16,3,3,"uv");
    // Opposed jaws move with the bore and a 2:1 lever doubles the reach.
    const r=26*q.x;
    k.box([165,61,-15],133,7,9,"slate");
    for(const side of [-1,1]){
      k.box([165+side*(r+4),64,0],6,32,29,"brass");
      k.rod([165+side*r,64,9],[165+side*53*q.x,64,11],3.4,"chrome");
    }
    k.ball(at(q.x),9,"hot");
    pin(k,q,"x","管径を替える",at);
    k.box([385,140,0],37,13,41,"slate");
    const latch=q.show?[417,114,0]:[393,99,0];
    cock(k,[385,135,0],latch,q.show);
    k.mark("水位を上げる",latch,"read");
  });
})(window.ProbeLab);
