/* Measured projections. Units are local to each labelled scale on the
   480 × 160 board. A replay is a normalised observation window, never
   a wall clock. No view reads a hidden material or invokes the solver. */
(function (art) {
  "use strict";
  const {mint,gold,blue,red,violet,ink,dim,steel,bg,L,A,C,R,P,W:print,S,wave,draw:register}=art;
  const pi=Math.PI,tau=2*pi,rad=a=>a*pi/180;
  const {sin,cos,sqrt,abs,hypot}=Math;
  const W=(x,y,text,c=ink,size=19)=>print(x,y,text,c,size);
  const clamp=(v,lo=0,hi=1)=>Math.max(lo,Math.min(hi,v));
  const mix=(a,b,t)=>a+(b-a)*t;
  const pts=(n,f)=>Array.from({length:n+1},(_,i)=>f(i/n));
  const curve=(n,f,c=mint,w=2.6)=>P(pts(n,f),c,w);
  const polar=(x,y,r,a)=>[x+r*cos(a),y+r*sin(a)];
  const arc=(x,y,r,a,b,c,w=2)=>curve(28,u=>polar(x,y,r,mix(a,b,u)),c,w);
  const number=(v,n=2)=>String(+v.toFixed(n)).replace("-","−");
  const sign=(v,n=2)=>(v>0?"+":"")+number(v,n);
  function draw(id,paint){
    register(id,q=>{
      // The UI normally keeps this view covered. Also fail closed when
      // embedded directly without a reading, including a pinned preview.
      if(q?.show===false||!Number.isFinite(q?.y))return;
      paint(q);
    });
  }
  function tip(x,y,c,r=4){
    C(x,y,r+1,bg,ink,1);
    C(x,y,r,c);
  }
  function cross(x,y,c,r=5){
    for(const s of [-1,1])L(x-r,y-s*r,x+r,y+s*r,c,2.8);
  }
  function span(a,b,y,c=dim,h=5){
    L(a,y,b,y,c,1.8);
    for(const x of [a,b])L(x,y-h,x,y+h,c,2.2);
  }
  function ticks(x,y,len,n,stride,vertical=false,c=dim,h=8){
    for(let j=0;j<=n;j++){
      const d=j*len/n,l=j%stride&&j!==n?h*.52:h;
      if(vertical)L(x,y+d,x+l,y+d,c,j%stride?1.3:2);
      else L(x+d,y,x+d,y+l,c,j%stride?1.3:2);
    }
  }
  function plate(x,y,w,h){
    R(x,y,w,h,bg,steel,8);
    for(const d of [8,w-8])C(x+d,y+7,2,steel);
  }
  function bath(x,y,w,h,depth,c=blue){
    if(depth>0){
      R(x,y+h-depth,w,depth,steel,"none",0);
      L(x,y+h-depth,x+w,y+h-depth,c,2.5);
    }
    P([[x,y],[x,y+h],[x+w,y+h],[x+w,y]],dim,3);
    for(const a of [x,x+w])L(a-4,y,a+4,y,ink,2.7);
  }
  function thermometer(x,y,len,f,c=red){
    R(x-6,y-5,12,len+11,bg,dim,6);
    ticks(x+7,y,len,10,5,true,dim,11);
    C(x,y+len+5,10,bg,dim);
    L(x,y+len+5,x,y+len*(1-f),c,5);
    C(x,y+len+5,7,c);
    L(x-9,y+len*(1-f),x+4,y+len*(1-f),c,2.5);
  }
  function dial(x,y,r,f,c=gold,n=10,start=pi,end=tau){
    C(x,y,r,steel,dim);C(x,y,r-4,bg);
    for(let j=0;j<=n;j++){
      const a=mix(start,end,j/n);
      L(...polar(x,y,r-7,a),...polar(x,y,r-(j%5?12:17),a),j%5?dim:ink,j%5?1.5:2.5);
    }
    A(x,y,...polar(x,y,r-13,mix(start,end,f)),c,3);
    C(x,y,4.8,ink);
  }
  function trace(x,y,w,h,cycles,t,c=mint,n=6){
    plate(x-10,y-h-11,w+20,h*2+22);
    for(let j=1;j<n;j++)L(x+j*w/n,y-h-5,x+j*w/n,y+h+5,steel,1);
    L(x,y,x+w,y,dim,1,true);
    const at=u=>[x+w*u,y-h*cos(cycles*tau*u)];
    curve(Math.max(80,Math.ceil(30*cycles)),at,c);
    L(x+w*t,y-h-3,x+w*t,y+h+3,gold,1.4);
    tip(...at(t),gold);
  }

  // Oscillations. Position, time trace and pointer share the same phase.
  draw("spring",({x,y,t})=>{
    const time=3.25*t,b=125+44*cos(tau*time/y);
    R(19,36,10,86,steel,dim);
    L(27,120,215,120,ink,3.2);
    L(125,37,125,118,dim,1.4,true);
    S(29,87,b-26,87,6,8,blue);
    R(b-26,68,52,37,steel,mint,5);
    W(b,86,"?",ink,23);
    for(const a of [-14,14]){C(b+a,112,7,bg,dim);C(b+a,112,2.5,ink);}
    for(let j=0;j<2*x;j++)R(b-21,60-j*8,42,7,gold,"none",2);
    span(81,169,140,dim);C(b,140,4.5,mint);
    W(105,17,"20 N/m",blue);
    trace(250,77,202,39,3.25/y,t,mint,13);
    W(352,142,"3.25 s",gold);
  });

  draw("pendulum",({x,y,t})=>{
    const X=117,Y=23,r=1.15*x,theta=.22*cos(tau*3*t/y);
    const point=a=>polar(X,Y,r,pi/2-a);
    R(27,12,171,10,steel,dim);
    L(53,Y,53,Y+115,dim,1.6);
    ticks(53,Y,115,10,5,true);
    L(X,Y,X,Y+118,dim,1.2,true);
    L(62,Y+r,X,Y+r,dim,1.5,true);
    curve(24,u=>point(.44*u-.22),blue,2);
    L(X,Y,...point(theta),ink,2.3);C(X,Y,5.5,gold);
    C(...point(theta),9,mint,bg,1);C(...point(theta),2.5,bg);
    trace(226,78,225,41,3/y,t,blue,6);
    W(340,144,"3 s",gold);
  });

  draw("shm-energy",({x,z,y})=>{
    // A photograph at the gate, not a live oscillation after the flash.
    const X=219,b=X+x*20*z/100,total=10*x*x;
    L(24,25,24,82,dim,6);L(24,82,420,82,steel,4);
    L(219,17,219,87,dim,1.2,true);
    S(26,58,b-19,58,11,8,blue);R(b-19,41,38,38,mint);
    L(b,39,b,81,ink,2.4);
    span(X-20*x,X+20*x,21,dim);
    for(const s of [-1,1])C(X+s*20*x,21,4.8,gold);
    A(b,12,b,36,ink,2.5);
    if(y>0)A(b,93,b-68*sqrt(y/640),93,gold,2.3);
    // Preserve the total and distinguish K from U by both shape and hue.
    R(75,107,320,20,steel);
    R(75,107,total/2,20,violet,"none",0);
    R(75,107,y/2,20,gold,"none",0);
    L(75+y/2,102,75+y/2,132,ink,2.2);
    ticks(75,130,320,16,4);
    W(41,116,"K",gold,21);W(430,116,"U",violet,21);
    W(431,142,"mJ",dim,18);
  });

  draw("damped-oscillation",({x,y,t})=>{
    // The measured sample is the envelope at the selected second.
    // Stop the film there so no later measurements are drawn.
    const time=x*t,amp=s=>8*.72**s,dx=s=>amp(s)*cos(.6*tau*s);
    const b=108+6*dx(time);
    L(24,29,193,29,dim,5);L(26,29,26,62,steel,7);
    S(29,49,b-9,49,5,6,blue);
    R(b-10,29,20,28,steel,ink);L(b,57,b,88,ink,2.3);
    P([[b-10,85],[b+10,85],[b+21,110],[b-21,110]],gold,2,steel,true);
    arc(b,110,9,0,pi,gold,3.5);
    span(108-6*y,108+6*y,133,mint,6);
    plate(213,13,252,126);
    const X=s=>229+22*s,Y=a=>76-6.6*a;
    L(229,76,449,76,steel,2);ticks(229,124,220,10,5);
    for(const s of [-1,1]){
      L(229,Y(s),449,Y(s),gold,1.2,true);
      if(x>0)curve(54,u=>[X(u*x),Y(s*amp(u*x))],dim,1.6);
    }
    if(x>0)curve(15*x,u=>[X(u*x),Y(dx(u*x))],blue,2.2);
    L(X(x),19,X(x),126,ink,1.4);
    tip(X(x),Y(y),mint,4);
    C(X(time),Y(dx(time)),4.4,gold);
    for(const side of [-1,1])L(208,76,226,Y(side),gold,1.7);
    W(184,75,"1 cm",gold,17);
  });

  draw("resonance",({x,y,t})=>{
    const r=x/100,p=tau*3*t,lag=Math.atan2(.4*r,1-r*r);
    const Y=73-16*y*cos(p-lag);
    // The case responds with a frequency-dependent phase lag. Keep the
    // external force amplitude fixed while the peak follower magnifies.
    R(23,111,147,34,steel,dim);
    for(const a of [62,131])C(a,128,10,bg,gold);
    S(96,111,96,Y,5,12,blue);
    R(49,Y-4,94,8,mint,ink,3);
    L(151,73-16*y,151,73+16*y,dim,2);
    L(144,73-16*y,166,73-16*y,gold,3);
    L(197,39,197,104,dim,1.3,true);
    A(197,73,197,73-28*cos(p),gold,3.3);
    W(197,127,"F",gold,21);
    plate(229,12,233,136);
    const peak=125-41*(y-1);
    L(261,125,261,43,dim,2);ticks(261,43,82,8,4,true);
    A(248,peak,260,peak,mint,2.4);
    for(const [v,q] of [[43,3],[84,2],[125,1]])W(289,v,"×"+q,ink,17);
    L(316,27,316,134,steel,2);
    ticks(346,43,82,13,5,true,dim,11);
    L(346,43,346,125,dim);
    W(405,43,"2.56",ink);W(405,125,"2.30",ink);
    if(y>=2.30)A(328,125-82*(y-2.3)/.26,345,125-82*(y-2.3)/.26,gold);
    else W(402,84,"—",dim);
  });

  draw("coupled-oscillators",({x,z,y,w,t})=>{
    const time=y*t,A1=cos(sqrt(40/z)*time),A2=cos(tau*w*time);
    const a=113+13*(A1+A2),b=364+13*(A1-A2);
    L(27,83,453,83,dim,3);
    for(const p of [27,453])L(p,24,p,83,steel,7);
    S(29,51,a-24,51,5,6,blue);S(b+24,51,451,51,5,6,blue);
    const lock=a+24+(b-a-48)*6/x;
    S(a+24,51,lock,51,Math.round(96/x),9,gold);
    L(lock,51,b-24,51,ink,4);R(lock-3,39,6,24,steel,dim);
    for(const [u,label,c] of [[a,"A",mint],[b,"B",blue]]){
      R(u-23,39,46,29,steel,c);
      for(let j=0;j<2*z-1;j++)R(u-18,33-j*6,36,5,gold,"none",1);
      for(const s of [-12,12])C(u+s,75,6.5,dim);
      W(u,53,label,c,18);
    }
    // Separate observation windows: envelope of A to its first zero;
    // antiphase mode (A−B) on exactly two seconds of paper.
    L(29,140,193,140,dim,1.4);ticks(29,140,164,6,1);
    curve(48,u=>[29+164*y*u/6,140-39*cos(pi*u/2)],mint);
    C(29+164*time/6,140-39*cos(pi*t/2),4.5,gold);
    W(217,139,"6 s",dim,17);
    L(262,122,418,122,dim,1.4,true);
    curve(100,u=>[262+156*u,122-22*cos(2*tau*w*u)],blue);
    W(442,122,"2 s",dim,17);
  });

  draw("physical-pendulum",({x,y,t})=>{
    // Equal masses 0.40 m from the centre give I_cm=0.16 kg m².
    const d=105*x,a=.155*cos(tau*2.8*t/y);
    const p=(h,u=0)=>[114+h*sin(a)+u*cos(a),122-d+h*cos(a)-u*sin(a)];
    L(...p(d-111),...p(d+7),steel,12);
    for(const v of [.1,.2,.3,.4,.5,.6,.8,1])C(...p(d-105*v),2.4,dim);
    L(...p(d,-42),...p(d,42),ink,4);
    for(const s of [-1,1])C(...p(d,42*s),11,gold);
    C(...p(0),6.2,ink,bg);tip(...p(d),mint);
    span(47,181,146,dim);
    L(40,122-d,40,122,blue,2);
    for(const h of [122-d,122])L(35,h,46,h,blue,2);
    W(21,122-d/2,"d",blue,20);
    trace(229,62,218,31,2.8/y,t,mint,7);
    span(229,447,120,dim);
    ticks(229,120,218,19,5);
    const stop=229+218*(y-1.75)/.95;
    A(stop,102,stop,119,gold,2.8);
    W(230,145,"1.75 s",dim,17);W(445,145,"2.70 s",dim,17);
  });

  draw("torsion-pendulum",({x,y,t})=>{
    const radius=[15,8,25,10][x],mass=[200,500,100,400][x];
    const r=2.1*radius,size=8.5*Math.cbrt(mass/200),a=.82*cos(2*tau*t/y);
    for(const q of [16.8,21,31.5,52.5])C(79,79,q,"none",steel,1.2);
    const point=s=>polar(79,79,s*r,a);
    L(...point(-1),...point(1),ink,3.4);
    for(const s of [-1,1])C(...point(s),size,gold);
    C(79,79,4.2,blue);
    W(207,43,mass+" g",gold);
    W(207,81,radius+" cm",blue);
    W(207,119,"I = mr²",dim,18);
    trace(277,73,174,37,2/y,t,mint,8);
    W(364,139,"2 s",gold);
  });

  draw("resonance-phase-lag",({y,t})=>{
    const a=rad(y),p=tau*t;
    C(84,80,64,bg,steel);
    for(let i=0;i<24;i++){
      const q=i*pi/12;
      L(...polar(84,80,59,q),...polar(84,80,i%6?55:49,q),i%6?dim:ink,i%6?1.3:2);
    }
    arc(84,80,32,-p,-p+a,blue,3);
    A(84,80,...polar(84,80,51,-p),gold,3);
    A(84,80,...polar(84,80,43,-p+a),mint,3);
    C(...polar(84,80,43,-p+a),4.1,mint);
    const X=u=>208+233*u;
    for(const [b,lag,c,label] of [[45,0,gold,"F"],[116,a,mint,"x"]]){
      W(177,b,label,c,22);
      L(207,b,448,b,dim,1.6,true);
      curve(76,u=>[X(u),b-25*cos(tau*u-lag)],c);
      C(X(t),b-25*cos(p-lag),4.2,ink);
    }
    const s=X(a/tau);
    L(s,84,s,113,mint,1.2,true);
    span(X(0),s,78,blue,4);
    L(X(.25),72,X(.25),85,ink,2.2);
  });

  draw("pendulum-measure-g",({x,y,t})=>{
    const time=t*y,T=(y-.2)/x,fraction=time/T;
    const a=.155*cos(tau*fraction),bob=polar(77,22,100,pi/2-a);
    R(25,13,106,9,steel,dim);L(77,22,77,130,dim,1.4,true);
    L(77,22,...bob,ink,2.4);C(77,22,5,gold);C(...bob,10,mint);
    dial(222,79,63,time/60,gold,60,-pi/2,3*pi/2);
    C(222,105,20,"none",dim,1.7);
    L(222,105,...polar(222,105,18,tau*time-pi/2),blue,2.5);
    W(383,23,"N = "+x,ink);
    for(let j=0;j<x;j++){
      const p=319+26*(j%5),h=53+22*Math.floor(j/5);
      C(p,h,7,fraction>=j+1?mint:bg,dim,1.4);
      if(fraction>=j+1)L(p-3,h,p+3,h,bg,2);
    }
    W(386,141,"+0.20 s",gold);
  });

  draw("spring-measure-k",({x,y})=>{
    const h=23+9.7*y;
    R(88,9,223,9,steel,dim);
    S(162,18,162,h,7,11,mint);
    L(154,h,274,h,gold,3);
    C(162,h,4.5,ink);
    L(162,h,162,h+10,ink,2.3);
    R(139,h+7,46,8+.058*x,steel,blue);
    plate(271,11,89,139);
    L(285,23,285,139,ink,2);ticks(285,23,116.4,12,5,true,ink,17);
    for(let k=0;k<=10;k+=5)W(327,23+9.7*k,k,ink,18);
    A(247,h,283,h,gold,2.7);
    W(408,79,"cm",dim,21);
    W(73,84,x+" g",blue,20);
  });

  draw("buoyancy",({x,z,w})=>{
    const Y=67,s=3.8,bottom=Y+s*w,top=bottom-20*s;
    R(23,Y,435,86,steel,"none",4);
    R(62,top,273,76,bg,gold,2);
    L(64,top+44,333,top+44,dim,2);
    for(let i=0;i<x;i++){
      const p=199+42*(i-(x-1)/2);
      R(p-17,top+7,34,32,blue);
      R(p-11,top+12,22,10,bg);
      C(p,top+31,3.2,ink);
    }
    for(let i=0;i<z;i++){
      const p=199+39*(i-(z-1)/2);
      R(p-16,top+51,32,17,gold);
      L(p-7,top+59,p+7,top+59,bg,2);
    }
    L(23,Y,62,Y,blue,3);L(62,Y,335,Y,blue,2.1,true);L(335,Y,458,Y,blue,3);
    L(347,top,347,bottom,dim);ticks(347,top,76,10,5,true,ink,14);
    L(340,bottom,404,bottom,ink,2);
    A(387,Y,387,bottom,mint,2.8);
    W(427,Y+(bottom-Y)/2,"d",mint,21);
  });

  draw("spring-scale-buoyancy",({x,y})=>{
    const Y=82,b=Y+.21*x;
    bath(40,58,200,90,66);
    P([[240,82],[265,82],[265,106]],blue,3);
    bath(251,112,29,36,.128*x);
    L(125,12,125,b-58,dim,2);
    R(88,b-58,74,58,steel,gold);
    for(let i=1;i<=5;i++)L(89,b-10.5*i,102,b-10.5*i,gold,1.8);
    L(40,Y,240,Y,blue,2.3,true);
    L(173,Y,173,Y+52.5,dim,2);
    ticks(173,Y,52.5,5,5,true,ink,16);
    A(210,b,175,b,gold,2.5);
    L(125,12,373,12,dim,2);
    L(373,12,373,105,dim,2);
    dial(373,87,61,y/6,mint,12);
    W(336,106,"0",ink);W(410,106,"6",ink);
    W(373,124,"N",mint,20);
  });

  draw("bernoulli",({x,y,t})=>{
    // Circular pipe: throat area 1/3 means diameter 1/√3. Equal dye
    // masses are placed by integrated volume, not by projected distance.
    const profile=[[19,40],[83,40],[127,40/sqrt(3)],[198,40/sqrt(3)],[242,40],[299,40]];
    const table=[[0,19,1]];
    let v=0;
    for(let i=1;i<profile.length;i++){
      const [a,r1]=profile[i-1],[b,r2]=profile[i];
      for(let j=1;j<=10;j++){
        const q=mix(r1,r2,j/10)/40,last=table.at(-1)[2];
        v+=(b-a)*(q*q+q*last+last*last)/30;
        table.push([v,mix(a,b,j/10),q]);
      }
    }
    const sides=s=>profile.map(([p,h])=>[p,89+s*h]);
    P([...sides(-1),...sides(1).reverse()],steel,1,bg,true);
    for(const s of [-1,1])P(sides(s),dim,3);
    for(let j=0;j<16;j++){
      const u=(j*v/16+56*t*x)%v,k=table.findIndex(row=>row[0]>u),a=table[k-1],b=table[k];
      const f=(u-a[0])/(b[0]-a[0]),X=mix(a[1],b[1],f),H=21*mix(a[2],b[2],f);
      C(X,89,2.8,gold);
      for(const side of [-1,1])C(X,89+side*H,2.1,blue);
    }
    A(26,29,26+4.7*x,29,ink,2.5);A(127,29,127+14.1*x,29,mint,2.5);
    P([[162,65],[162,51],[303,51],[303,80],[334,80]],dim,3);
    dial(388,80,64,(y+50)/100,y>0?mint:red);
    W(347,100,"−50",ink,17);W(430,100,"+50",ink,17);
    W(388,121,"kPa",dim);
    W(388,13,"0",ink,17);
    W(270,23,"P₂",dim,19);
  });

  // Constant-speed molecules reflect from the walls. At equal particle
  // mass their RMS speed scales with √T. Count is proportional to moles.
  function particles(X,Y,w,h,n,T,t,c){
    const mirror=(u,d)=>d-abs(((u%(2*d)+2*d)%(2*d))-d);
    for(let j=0;j<n;j++){
      const f=2.4*j+.6,v=138*t*sqrt(T/300);
      C(X+5+mirror((w-10)*((.37+.453*j)%1)+v*cos(f),w-10),
        Y+5+mirror((h-10)*((.19+.318*j)%1)+v*sin(f),h-10),3,c);
    }
  }
  function pressureGauge(y,max){
    dial(393,77,63,y/max,gold,max===50?10:max/20);
    W(354,95,0,ink,18);W(428,95,max,ink,18);
    W(393,120,"kPa",gold,18);
  }
  draw("gas",({x,y,t})=>{
    const n=[1,2,1,1.5][x],T=[300,280,360,320][x],V=[20,40,30,24][x];
    const w=7*V;
    R(26,34,w,90,bg,dim,6);
    R(22,28,w+8,8,steel,dim);
    L(26+w,78,330,78,dim,4);
    particles(26,36,w,88,12*n,T,t,blue);
    pressureGauge(y,200);
    W(160,14,n+" mol",blue);
    W(161,143,V+" L · "+T+" K",ink);
  });

  draw("gas-laws",({x,z,y,t})=>{
    const w=x*24,p=33+w;
    L(28,36,300,36,dim,4);L(28,123,300,123,dim,4);
    R(33,37,w,85,bg,steel,0);
    L(33,36,33,122,dim,4);
    L(p+7,80,300,80,steel,9);
    R(p,34,11,91,steel,ink);
    particles(33,38,w,83,20,z,t,z>300?gold:blue);
    ticks(33,125,240,10,5);
    P([[33,93],[19,93],[19,144],[320,144],[320,77],[330,77]],dim,2);
    W(166,16,x+" L · "+z+" K",ink);
    pressureGauge(y,300);
  });

  draw("heat",({x,y})=>{
    // In the insulated pair the water cools while the cup warms. Use one
    // final temperature, and do not encode the unknown lining in the wall.
    bath(57,30,144,110,x*.62,gold);
    P([[202,47],[238,47],[238,94],[202,94]],dim,6);
    L(63,35,63,135,ink,2);L(195,35,195,135,ink,2);
    W(125,16,x+" g",ink);
    C(232,119,12,steel,dim);W(232,119,"?",ink,18);
    const pos=deg=>128-2.35*(deg-20);
    for(const [a,deg,c] of [[280,60,gold],[328,20,blue]]){
      L(a,pos(deg),a,pos(y),c,3);C(a,pos(deg),4,c);
      A(a,pos(deg),a,pos(y),c,2.8);
    }
    L(268,pos(y),395,pos(y),mint,1.6,true);
    thermometer(392,34,94,(y-20)/40,mint);
    W(443,34,"60°",gold);W(443,128,"20°",blue);
    W(303,15,"°C",dim);
  });

  draw("thermo1",({x,y})=>{
    const Q=[90,-20,10,-50,40][x],work=[30,20,70,-20,-10][x];
    const piston=244+work*.67;
    R(165,32,piston-165,72,steel);
    L(161,32,304,32,dim,4);L(161,104,304,104,dim,4);
    L(165,32,165,104,dim,3);
    L(244,31,244,107,dim,1.4,true);
    R(piston,33,10,70,blue,ink);
    W(199,68,"U",ink,22);
    const arrow=(x0,amount,d,c)=>{
      const a=x0,b=x0+abs(amount)*d;
      A(amount*d>0?a:b,68,amount*d>0?b:a,68,c,3.1);
    };
    arrow(151,Q,-1.35,red);
    arrow(320,work,1.35,gold);
    W(88,31,"Q "+sign(Q),red);W(375,31,"W "+sign(work),gold);
    W(84,135,"ΔU (J)",ink);
    span(159,429,133,dim,3);
    L(294,123,294,144,ink,2);
    A(294,133,294+2.15*y,133,mint,4);
  });

  draw("hydrostatic-pressure",({x,y})=>{
    const h=32+10*x;
    bath(49,16,213,128,112);
    ticks(58,32,100,10,5,true,ink,16);
    L(58,32,58,132,dim);
    W(25,32,"0",blue,18);W(25,132,"10",blue,18);
    W(25,81,"m",ink,18);
    P([[152,h],[152,14],[295,14],[295,77],[330,77]],dim,2.5);
    C(152,h,10,bg,mint,2.5);C(152,h,4,ink);
    L(77,h,139,h,ink,1.5,true);
    pressureGauge(y,140);
  });

  draw("phase-change",({x,z,y,w})=>{
    // A remaining mass is a volume, not a projected area. As melting
    // proceeds the cube first rests on the floor and then floats.
    const Y=127,l=96,V=l*l*79,rho=.917,f=y/100;
    const edge=Math.cbrt(V*f/rho),water=Math.min(79,V*(1-f)/(l*l-edge*edge));
    const bottom=Math.min(Y,Y-water+rho*edge);
    bath(159,17,96,110,water);
    if(y>0){
      R(207-edge/2,bottom-edge,edge,edge,blue,ink,2);
      L(207-edge/2,Y-water,207+edge/2,Y-water,ink,1.6,true);
    }
    R(154,132,106,9,red);
    A(82,126,82,126-.44*x,red,4);
    W(82,145,x+" W",red);
    W(353,23,z+" s",gold);
    R(292,57,155,19,steel);
    R(292,57,w*3.1,19,gold,"none",0);
    L(292+3.1*33.4,48,292+3.1*33.4,90,ink,2);
    W(380,109,"33.4 kJ",ink);
    W(380,138,y>0?"氷と水":"融解済み",y>0?blue:gold);
  });

  draw("heat-transfer",({x,z,y})=>{
    // Horizontal distances are area-specific thermal resistances.
    // On an R-axis a steady temperature profile is a straight line.
    const edge=190,a=edge-67*x,b=edge+67*z,h=30+75*x/(x+z);
    R(a,28,edge-a,80,steel,red,0);R(edge,28,b-edge,80,bg,blue,0);
    for(let j=0;j<2*z;j++){
      const u=edge+33.5*j;
      for(let m=0;m<3;m++)L(u+3,35+24*m,u+27,47+24*m,steel,2);
    }
    L(a,30,b,105,gold,3);
    L(edge,22,edge,111,dim,1.5,true);
    tip(edge,h,mint);
    L(36,30,36,105,red,2);ticks(36,30,75,4,2,true,dim,8);
    W(70,15,"20 K",ink,18);
    W(448,62,"R",blue,21);
    A(407,86,461,86,blue);
    // Width of the heat-flow bar, in watts for the full 12 m².
    R(120,127,288,15,steel);
    R(120,127,1.2*y,15,gold,"none",1);
    ticks(120,144,288,12,2);
    W(73,134,"Φ",gold,22);W(440,134,"W",dim);
  });

  draw("thermal-expansion",({x,y})=>{
    // Steel cannot interpenetrate. Once the gap closes, only the signed
    // free allowance continues below zero on the magnified comparator.
    const g=8*Math.max(0,y);
    for(const s of [-1,1]){
      const start=240+s*72,X=240+s*g,outer=240+s*204;
      const a=Math.min(X,outer),w=204-g;
      R(a,43,w,29,steel,dim,1);
      L(a+4,58,a+w-4,58,blue,4);
      L(outer,37,outer,79,gold,5);
      R(outer-s*14-14,76,28,24,steel);
      L(start,34,start,75,dim,1.6,true);
      A(start,24,240+s*Math.max(5,g),24,gold,2.6);
    }
    if(y<=0){L(240,40,240,77,red,4.5);cross(240,86,red);}
    const meter=v=>179+23*v;
    span(meter(-3),meter(9),116,dim);
    ticks(meter(-3),116,276,12,3);
    L(179,107,179,127,ink,2.1);
    tip(meter(y),116,y<0?red:mint,5.2);
    for(const k of [-3,0,9])W(meter(k),142,number(k),dim,18);
    W(60,132,"mm",ink);
  });

  draw("viscosity-reynolds",({x,z,y,w,t})=>{
    R(25,43,276,54,bg,dim,0);
    P([[25,70],[15,70]],mint,7);
    P([[301,70],[319,70],[319,23],[384,23],[384,42]],ink,4);
    P([[67,21],[67,69],[88,69]],gold,3);
    C(67,19,6,gold);
    const scatter=clamp((w-2000)/2100);
    curve(90,u=>[88+209*u,69+17*u*scatter*sin(35*u-tau*t)],gold,3);
    for(let j=0;j<9;j++){
      const a=(j/9+t*x/3.2)%1;
      C(32+259*a,54+5*a*scatter*cos(15*a-tau*t),2.5,blue);
    }
    W(189,20,"ν = "+z+" mm²/s",blue,18);
    // The ticks follow the continuous number rather than implying an
    // abrupt change of the flow field at the engineering criterion.
    R(34,116,252,14,steel);
    R(34,116,.045*w,14,mint,"none",0);
    L(124,107,124,134,ink,2);
    W(78,146,"Re",dim,18);W(124,146,"2000",ink,17);
    // Final one-second catch, distinct from the illustrative dye path.
    bath(350,45,69,81,28*y);
    ticks(420,56,70,10,2,true);
    W(392,144,"1 s",blue,18);
    W(447,27,"mL",dim,18);
  });

  draw("continuity-hydraulic",({x,z,y,w})=>{
    const a=72,r=18,b=250,R1=r*sqrt(x),Y=69-6*w;
    // Show the full unloaded stroke on the left. The separate right-hand
    // force indicator never implies a load has risen when y<1000 N.
    P([[a-r,24],[a-r,144],[b+R1,144],[b+R1,27]],dim,3);
    P([[a+r,24],[a+r,122],[b-R1,122],[b-R1,27]],dim,3);
    P([[a-r,100],[a+r,100],[a+r,122],[b-R1,122],[b-R1,Y],[b+R1,Y],[b+R1,144],[a-r,144]],blue,1,steel,true);
    R(a-r-1,92,2*r+2,8,blue);R(b-R1-1,Y-8,2*R1+2,8,mint);
    L(a-r,28,a+r,28,ink,1.6,true);L(b-R1,69,b+R1,69,ink,1.6,true);
    A(a,90-.32*z,a,90,gold,3);
    ticks(31,28,72,12,3,true);
    W(120,60,"12 cm",blue,17);
    W(238,17,"負荷なし",mint);
    L(325,51,325,69,dim);ticks(325,51,18,6,2,true);
    L(b+R1,Y,331,Y,mint,2);
    plate(350,11,111,137);
    const pos=force=>130-.049*force;
    ticks(378,32,98,8,2,true);
    L(373,pos(1000),399,pos(1000),blue,2);
    A(358,pos(y),377,pos(y),gold,2.4);
    W(426,81,"1000",ink,17);W(425,113,"N",gold,19);
  });

  draw("heat-engine-principle",({x,y})=>{
    const area=[4,2,6,5][x],load=[8,7,9,12][x],d=56*sqrt(area),a=192-d/2;
    // Circular pistons widen as √area. At the threshold the upward
    // resultant equals the static resistance, with no fictitious travel.
    bath(a,48,d,85,60);
    R(a-3,63,d+6,12,gold);
    L(192,58,192,36,dim,8);
    A(192,60-3.7*load,192,60,red,3.8);
    A(192,79+3.7*load,192,79,mint,3.8);
    W(67,40,area+" cm²",ink);
    W(67,97,load+" N",red);
    L(a+d,106,308,106,dim,4);L(308,106,308,80,dim,4);L(308,80,331,80,dim,4);
    pressureGauge(y,50);
  });

  draw("density-lab",({x})=>{
    const low=[40,35,30,56][x],high=[60,75,54,72][x];
    const Y=v=>142-1.5*v;
    for(const [i,v] of [low,high].entries()){
      const a=95+i*186;
      bath(a,15,99,127,1.5*v);
      ticks(a+3,22,120,16,4,true);
      L(i?a+99:a-20,Y(v),i?a+119:a,Y(v),blue,2.5);
      W(i?430:46,Y(v),v+" mL",blue,18);
      R(a+10,145,79,5,dim);
    }
    W(238,29,[54,92,72,40][x]+" g",gold,19);
    A(212,81,262,81,ink);
    // The same frusta as the volumetric view. Their integrated volume
    // equals the change in level, using the bore radius as the scale.
    const shape=[[.8,0],[1,.12],[.91,.43],[1,.72],[.95,.87],[.63,1]];
    let factor=0;
    for(let i=1;i<shape.length;i++){
      const [a,h]=shape[i-1],[b,g]=shape[i];
      factor+=(g-h)*(a*a+a*b+b*b)/3;
    }
    const r=49.5*37/41.5,h=1.5*(high-low)*(49.5/r)**2/factor;
    const edge=sign=>shape.map(([s,t])=>[330.5+sign*r*s,139-h*t]);
    P([...edge(-1),...edge(1).reverse()],gold,2,steel,true);
    L(310,139-.4*h,346,139-.62*h,gold,2.5);
  });

  draw("atmospheric-pressure",({x,y})=>{
    const r=10*sqrt(x),Y=67;
    C(240,Y,r,steel,blue,2.5);
    L(240,Y-r,240,Y+r,ink,4);
    // One load cell records a single grip's tension. The other grip
    // balances it. They do not add to 2F.
    for(const s of [-1,1]){
      L(240+s*r,Y,240+s*81,Y,dim,6);
      C(240+s*82,Y,7,bg,dim);
      A(240+s*92,Y,240+s*(92+.51*y),Y,gold,3.8);
      for(const j of [-1,1]){
        const a=(s>0?0:pi)+j*pi/4;
        A(...polar(240,Y,r+22,a),...polar(240,Y,r,a),mint,2.7);
      }
    }
    W(81,24,"100 kPa",mint);
    W(384,24,x+" cm²",ink);
    R(101,127,263,14,steel);R(101,127,1.05*y,14,gold,"none",0);
    ticks(101,143,262.5,10,2);
    W(51,134,"F",gold,21);W(398,134,"N",dim);
  });

  draw("surface-tension",({x,y})=>{
    const Y=116,s=1.22;
    bath(49,98,382,49,31);
    for(const [u,r,rise,c] of [[140,x,y,mint],[341,.6,144/9.8/.6,violet]]){
      const h=Y-s*rise,w=22*r,cap=Math.min(5,w*.55);
      R(u-w,h,2*w,Y-h,steel,"none",0);
      for(const d of [-1,1])L(u+w*d,15,u+w*d,135,ink,2.3);
      curve(22,v=>[u+w*(2*v-1),h-cap*(2*v-1)**2],c);
      L(u,h,u<240?223:260,h,c,1.7,true);
    }
    L(239,24.5,239,Y,dim,2);
    ticks(239,24.5,s*75,15,5,true);
    W(66,59,x+" mm",mint,17);
    W(411,59,"0.6 mm",violet,17);
    W(237,132,"mm",ink,18);
  });

  draw("calorimetry-mixing",({x,z,y})=>{
    // A 500 g charge: equal bores for both feed vessels and the receiver.
    const left=x*.20,right=(500-x)*.20;
    for(const [a,h,c] of [[34,left,red],[153,right,blue],[314,100,mint]]){
      bath(a,32,77,109,h,c);
      ticks(a+6,41,100,10,5,true);
      if(a<200)R(a+18,141-h,58,h,c,"none",0);
    }
    W(73,16,z+"°C",red);
    W(191,16,"20°C",blue);
    W(352,16,"500 g",mint);
    W(133,81,"+",ink,23);A(244,81,300,81,ink,3);
    thermometer(421,34,98,(y-20)/60,mint);
    for(const [u,c] of [[z,red],[20,blue]])C(452,132-98*(u-20)/60,4.7,c);
  });

  draw("u-tube-manometer",({x,y})=>{
    // At overflow the right level stops at the lip. The added head is
    // then on the left, keeping ρgΔh equal to the applied pressure.
    const Y=70,s=1.08,rise=Math.min(35,y),fall=2*y-rise;
    const lip=Y-35*s,a=Y+s*fall,b=Y-s*rise;
    const uTube=(u,v)=>[[82,u],[82,129],[97,142],[285,142],[300,129],[300,v]];
    P(uTube(lip,lip),steel,22);
    P(uTube(a+6,b+6),blue,12);
    for(const X of [82,300])L(X-14,lip,X+14,lip,dim,3);
    L(45,Y,325,Y,ink,1.5,true);
    L(74,a,90,a,mint,3);L(292,b,308,b,mint,3);
    A(82,11,82,a-6,red,3);
    W(156,25,x+" Pa",red);
    ticks(109,Y,s*50,10,2,true);
    ticks(263,Y-s*45,s*45,9,2,true);
    L(96,a,132,a,mint,2.4);
    // Gold witness shows the required free rise even beyond the lip.
    L(246,Y-s*y,280,Y-s*y,gold,3);
    L(229,lip,286,lip,dim,1.5,true);
    W(190,50,"35 mm",ink,18);
    bath(368,85,59,60,2*(y-rise)*s);
    if(y>35){
      P([[309,lip],[346,lip],[394,52],[394,140-2*s*(y-rise)]],blue,3.4);
      W(428,24,"あふれ",gold);
    }else W(399,56,"あふれなし",dim);
  });

  draw("metal-specific-heat",({x,y})=>{
    // A constant exterior rules out identifying the sample by shape.
    // The water mass varies. Both final readings share the same scale.
    const Y=138,h=.8*(.43*x+16*(99*67)/(165*96));
    bath(81,22,147,116,h,blue);
    L(154,11,154,116,ink,1.9);C(154,12,5.5,dim);
    R(111,118,86,14,steel,gold);
    L(117,122,190,122,dim,1.4);
    span(66,81,Y-.344*x,mint,2);
    ticks(60,52,86,10,2,true);
    W(34,18,x+" g",blue,17);
    W(278,45,"100 g",gold);
    W(278,81,"90°C",gold);
    W(279,116,"?",dim,23);
    thermometer(370,24,106,(y-20)/22,mint);
    W(428,24,"42°C",ink);W(428,130,"20°C",ink);
    L(344,130-106*(y-20)/22,361,130-106*(y-20)/22,mint,3);
  });

  draw("heat-conduction",({x,z,y})=>{
    // Same cross section, four times the temperature gradient on the
    // second rod. Resistance is not proportional to combined length.
    const X=99,a=X+5*x,b=a+5*z,h=26+74*x/(x+4*z);
    R(X,87,5*x,18,red);R(a,87,5*z,18,blue);
    L(X,26,X,107,red,3);L(b,26,b,107,blue,3);
    L(a,21,a,111,dim,1.6,true);
    P([[X,26],[a,h],[b,100]],gold,3);
    tip(a,h,mint);
    W(47,25,"80 K",gold);
    A(23,90,84,90,gold,1.6+y/3.2);
    ticks(X,109,5*(x+z),(x+z)/5,2, false,dim,8);
    R(100,134,300,10,steel);R(100,134,y*25,10,gold,"none",1);
    W(64,139,"Φ",gold,22);W(432,139,"W",dim);
  });

  draw("newton-cooling",({x,y})=>{
    // Only the interval up to the last inspection is shown. The gate is
    // separate from the full-range thermometer above its 45 °C limit.
    bath(28,43,97,92,72,y>45?gold:mint);
    P([[128,52],[150,52],[150,99],[128,99]],dim,5);
    L(77,28,77,122,ink,3.8);
    C(77,123,6.3,y>45?gold:mint);
    const X=min=>196+8.65*min,Y=deg=>127-1.6*(deg-22);
    L(196,24,196,127,dim,1.5);L(196,127,412,127,dim,1.5);
    ticks(196,127,216.25,5,1);
    L(196,Y(45),412,Y(45),gold,1.8,true);
    W(446,Y(45),"45°C",gold,18);
    W(446,Y(22),"22°C",dim,18);
    W(446,Y(82),"82°C",dim,18);
    if(x>0)curve(64,u=>[X(u*x),Y(22+60*.7**(u*x/5))],blue,2.8);
    L(X(x),Y(y),X(x),127,dim,1.5,true);
    if(y>45)cross(X(x),Y(y),red,5.3);else tip(X(x),Y(y),mint);
    W(288,145,x+" min",ink,17);
    W(78,16,y>45?"範囲外":"測定可",y>45?gold:mint,18);
  });

  draw("four-stroke-engine",({x,z,y,w,t})=>{
    // One cycle takes two complete crank revolutions. A rigid connecting
    // rod keeps the pin and piston in step at both dead centres.
    const a=2*tau*t,stage=Math.min(3,Math.floor(4*t));
    const Cx=76,Y=122,r=19,pin=polar(Cx,Y,r,a-pi/2);
    const wrist=pin[1]-sqrt(54**2-(pin[0]-Cx)**2);
    const color=[blue,gold,red,dim][stage];
    R(43,26,66,73,bg,dim,1);
    R(45,28,62,wrist-34,color,"none",0);
    L(39,24,113,24,dim,5);
    for(const side of [-1,1]){
      const open=side<0?stage===0:stage===3;
      const u=Cx+side*18,h=27+(open?9*abs(sin(a)):0);
      P([[u,23],[u+side*27,23],[u+side*33,33]],steel,6);
      L(u,h-20,u,h,ink,3);
      L(u-7,h,u+7,h,side<0?blue:gold,4);
      if(open)A(u+side*(side<0?34:10),47,u+side*(side<0?10:34),47,color,2.6);
    }
    R(44,wrist-6,64,12,dim,ink,2);
    C(Cx,Y,26,bg,dim);
    L(Cx,Y,...pin,blue,7);
    L(Cx,wrist,...pin,ink,4);
    C(...pin,5.5,gold);C(Cx,Y,4,ink);C(Cx,wrist,4,bg);
    // Film length fixed at 0.20 s. Its peak height is energy per cycle.
    const start=177,len=260;
    for(const [i,stroke] of ["吸気","圧縮","膨張","排気"].entries()){
      R(159+i*75,9,66,29,i===stage?color:bg,i===stage?ink:steel,5);
      W(192+i*75,23,stroke,i===stage?bg:ink,17);
    }
    L(start,107,start+len,107,dim,1.6);
    ticks(start,107,len,10,5);
    curve(175,u=>[start+len*u,107-.3*z*Math.max(0,cos(tau*.2*w*u))**4],gold,2.6);
    W(157,71,"J",gold);W(431,134,"0.20 s",dim,17);
    R(166,127,189,13,steel);R(166,127,42*y,13,mint,"none",1);
    W(136,133,"kW",mint,18);
  });

  draw("brownian-diffusion",({x,y,t})=>{
    const r=[1,.5,2,1.5][x],sec=[12,4,10,24][x];
    const steps=[[0,0],[-5,3],[-6,8],[-3,12],[3,8],[1,1],[7,-3],[8,-11],[17,-8],[23,-14],[18,-18],[26,-15],[33,-20],[29,-24]];
    const route=steps.map(([a,b])=>[77+1.2*y*a,87+1.1*y*b]);
    plate(23,13,207,114);
    P(route,blue,2.5);
    C(...route[0],4,gold);
    const p=t*(steps.length-1),n=Math.min(steps.length-2,Math.floor(p));
    const a=route[n],b=route[n+1];
    C(mix(a[0],b[0],p-n),mix(a[1],b[1],p-n),5*r,mint);
    W(124,143,r+" μm · "+sec+" s",ink,18);
    // One path cannot provide an ensemble RMS. This centred, paired
    // sample has exactly the stated second moment in its x projections.
    const offsets=[.08,.17,.26,.34,.42,.54,.61,.77,.91,1.05,1.21,1.42,1.64,1.87];
    const scale=17*y/sqrt(offsets.reduce((a,b)=>a+b*b,0)/offsets.length);
    plate(248,13,211,114);
    R(353-17*y,21,34*y,100,steel,"none",0);
    L(353,18,353,122,gold,1.5,true);
    for(const [i,d] of offsets.entries())for(const s of [-1,1]){
      C(353+s*scale*d,27+((17*i+21*s+25)%83),3.5,mint);
    }
    span(353-17*y,353+17*y,136,mint,5);
    W(354,148,"±σ",mint,17);
  });

  // Acoustics and waves. Distinct time bases are labelled on the paper.
  function speaker(x,y,c=blue){
    P([[x-12,y-4],[x-4,y-4],[x+7,y-10],[x+7,y+10],[x-4,y+4],[x-12,y+4]],c,2,steel,true);
  }
  function mic(x,y){
    R(x-8,y-18,16,32,steel,gold,7);
    for(const h of [-9,-3,3])L(x-4,y+h,x+4,y+h,ink,1.6);
    L(x,y+14,x,y+34,dim,4);L(x-12,y+35,x+12,y+35,ink,3);
  }
  function stringMode(x,y,width,h,n,t){
    // Fixed ends and all internal nodes stay at zero, also at high n.
    L(x,y,x+width,y,dim,1.5,true);
    for(const q of [-1,1])curve(16*n,u=>[x+width*u,y-h*q*sin(n*pi*u)],steel,1.9);
    curve(16*n,u=>[x+width*u,y-h*cos(tau*t)*sin(n*pi*u)],mint,3);
    for(const a of [x,x+width])L(a,y-h-9,a,y+h+9,dim,4);
    for(let j=0;j<=n;j++)C(x+width*j/n,y,4.3,gold);
  }

  draw("wave-types",({x,y})=>{
    // The requested photograph freezes a single instant. Arrows distinguish
    // the rightward wave from the vertical displacement of a material knot.
    const X=42+96*x,Y=76-15*y;
    L(28,76,448,76,dim,1.2,true);
    curve(88,u=>[42+384*u,76-45*sin(tau*u)],blue,3.1);
    for(let j=0;j<=8;j++)C(42+48*j,76-45*sin(pi*j/4),3.2,ink);
    L(X,76,X,Y,gold,2.5);
    L(X-7,76,X+7,76,gold,2.5);
    tip(X,Y,gold,6);
    span(42,426,132,dim,3);ticks(42,132,384,8,2,false,dim,4);
    for(let j=0;j<=4;j++)W(42+96*j,147,j,ink,17);
    W(457,138,"m",dim,17);A(320,24,425,24,mint,3);
    W(237,23,"静止画",ink,18);
  });

  draw("superposition",({x,z,y,t})=>{
    // All three channels share five board units per mm. Evaluate the
    // signed sum directly; exact cancellation has no residual phase.
    const a=rad(z),wave1=u=>5*cos(tau*(u+t)),wave2=u=>x*cos(tau*(u+t)-a);
    for(const [v,f,c] of [[39,wave1,blue],[117,wave2,gold]]){
      L(26,v,202,v,dim,1.3,true);
      curve(52,u=>[26+176*u,v-5*f(u)],c);
      C(114,v-5*f(.5),4.4,c);
    }
    W(230,80,"=",ink,24);
    L(259,80,452,80,dim,1.3,true);
    for(const s of [-1,1])L(259,80+s*5*y,452,80+s*5*y,steel,1.7,true);
    const sum=u=>y===0?0:wave1(u)+wave2(u);
    curve(52,u=>[259+193*u,80-5*sum(u)],mint,3);
    C(355.5,80-5*sum(.5),5,mint);
    span(259,452,149,dim,3);
  });

  draw("standing-wave",({x,t})=>{
    const l=[1.2,.8,1.5,1][x],n=[3,1,5,2][x],w=l*266,a=(480-w)/2;
    stringMode(a,72,w,34,n,t);
    W(240,17,l.toFixed(1)+" m",ink,19);
    for(let j=0;j<n;j++){
      const left=a+w*j/n,right=left+w/n;
      span(left,right,121,blue);
      W((left+right)/2,143,"λ/2",blue,18);
    }
  });

  draw("doppler",({x,y,t})=>{
    // The source path and earlier emission centres are reconstructed
    // solely from the measured ratio. The mic stays on the right.
    const ratio=1-x/y,source=82+ratio*280*t,spacing=47*340/x;
    L(19,103,280,103,dim,2);
    R(source-32,54,37,36,steel,dim);
    speaker(source-1,72);
    for(const a of [source-25,source-3])C(a,96,6.3,bg,ink);
    for(let n=0;n<15;n++){
      const r=spacing*n+(.4*spacing+280*t)%spacing;
      if(r*(1-ratio)>252-source-6)break;
      arc(source+6-r*ratio,72,r,-.25,.25,blue,2.3);
    }
    mic(265,69);
    W(155,138,x+" Hz",gold);
    plate(300,23,164,104);
    L(306,74,455,74,dim,1.2,true);
    const at=u=>[311+142*u,74-32*sin(tau*.008*u*y)];
    curve(163,at,mint,2.2);tip(...at(t),gold,3.5);
    W(380,143,"8 ms",ink,18);
  });

  draw("beats",({x,y,t})=>{
    // The upper strip resolves ten milliseconds of the real two tones.
    // The lower one shows one second of the magnitude envelope, with
    // adjacent maxima one beat apart. No fictitious low carrier frequency.
    const strip=(u,f)=>cos(tau*.01*f*u);
    L(44,42,335,42,dim,1.4,true);
    curve(136,u=>[44+291*u,42-14*(strip(u,x)+strip(u,438))],blue);
    W(402,43,"10 ms",blue);
    const profile=u=>abs(cos(pi*y*u));
    L(44,132,335,132,dim,1.5);
    ticks(44,132,291,10,5);
    curve(200,u=>[44+291*u,132-45*profile(u)],mint,3);
    tip(44+291*t,132-45*profile(t),gold);
    W(402,115,"1 s",mint);
  });

  draw("resonance-tube",({x,t})=>{
    const cm=[40,60,80,25,40,50][x],closed=x>=3,L0=cm*4.3;
    const a=(480-L0)/2,b=a+L0;
    for(const h of [35,115])L(a,h,b,h,dim,5);
    if(closed)L(a,35,a,115,ink,7);
    L(a,75,b,75,dim,1.3,true);
    const sample=(u,w)=>[a+L0*u,75-31*w*(closed?sin(pi*u/2):cos(pi*u))];
    for(const w of [-1,1])curve(56,u=>sample(u,w),steel,1.8);
    curve(56,u=>sample(u,cos(tau*t)),mint,3.5);
    C(closed?a:240,75,5,gold);
    for(const u of closed?[1]:[0,1])C(...sample(u,cos(tau*t)),5.2,bg,mint,2.4);
    W(240,15,closed?"λ/4":"λ/2",ink);
    W(240,141,cm+" cm",blue);
  });

  draw("reflection-boundary",({x,y})=>{
    const route=["FF","OF","FOO","OO","FOF"][x],step=441/(route.length+1);
    let s=1;
    for(let j=0;j<=route.length;j++){
      const a=19.5+step*(j+.5),amp=abs(y)*s;
      L(a-43,78,a+43,78,dim,1.6);
      curve(40,u=>[a-42+84*u,78-7.4*amp*sin(pi*u)**6],s>0?mint:red,3);
      W(a,142,sign(amp)+" cm",s>0?mint:red,18);
      if(j===route.length)break;
      const b=a+step/2;
      L(b,45,b,107,dim,2);W(b,22,route[j],gold,20);
      if(route[j]==="F"){
        R(b-6,69,12,18,gold,bg,1);s*=-1;
      }else C(b,78-4.8*amp,6,bg,blue,3);
    }
  });

  draw("sound-intensity",({x,z,y,t})=>{
    // Incoherent sources: a single radial front and separate count.
    const X=79+22*z;
    R(21,14,44,130,steel,dim);
    for(let j=0;j<5;j++){
      const v=131-25.5*j;
      C(43,v,10,bg,j<x?gold:dim,1.6);
      if(j<x)C(43,v,5.4,blue);
    }
    // Moving the listener changes the number of shells on the way,
    // never their spacing. Independent sources do not add as phases.
    for(let r=44*t;r<X-90;r+=44)if(r>1)arc(79,84,r,-.105,.105,blue,2.1);
    mic(X,81);
    span(79,X,124,dim,4);ticks(79,124,22*z,z,5);
    W((79+X)/2,146,z+" m",ink,18);
    R(111,22,261,12,steel);R(111,22,10.44*(y-55),12,gold,"none",1);
    ticks(111,37,261,25,5);
    W(436,29,"dB",gold,18);
    W(88,29,"55",dim,17);W(394,29,"80",dim,17);
  });

  draw("air-column-resonance",({x,y,t,xs})=>{
    // A 425 Hz archived trial used 80 cm waves. Older renderers provided
    // only the reading; the two calibrations differ at every common stop.
    const archived=xs?xs.some(u=>(u.n??u)===70):
      abs(abs(sin(pi*x/40))-y)<abs(abs(sin(pi*x/50))-y);
    const half=archived?40:50,X=47,b=X+4.8*x;
    P([[X,38],[437,38],[437,119],[X,119]],dim,3.6);
    R(b,40,435-b,77,steel,"none",0);
    L(b,40,b,117,blue,3);
    L(X,78,X+360,78,dim,1.4,true);
    const profile=(u,g)=>[X+4.8*x*u,78-31*g*sin(pi*x*(1-u)/half)];
    for(const g of [-1,1])curve(64,u=>profile(u,g),steel,1.8);
    curve(64,u=>profile(u,cos(tau*t)),mint,3);
    tip(b,78,gold);
    for(const s of [-1,1])C(X,78+s*31*y,4.4,gold);
    span(X,b,134,dim);
    W(122,17,x+" cm",ink);
    W(366,17,(archived?425:340)+" Hz",blue);
  });

  draw("string-wave-speed",({x,z,y,t})=>{
    // A travelling pulse on the first metre, sampled after 3 ms.
    const a=37,b=380,width=b-a,u=.003*y*t,c=a+width*u;
    const displacement=v=>31*sin(pi/2*clamp(1-abs(v-u)/.046))**2;
    L(a,29,a,98,dim,6);
    C(b,89,17,steel,dim);
    arc(b,89,17,-pi/2,0,mint,1.2+sqrt(x));
    L(397,89,397,101,mint,1.2+sqrt(x));
    curve(200,v=>[a+width*v,72-displacement(v)],mint,1.2+sqrt(x));
    for(let j=0;j<z/5;j++)R(380,101+2.35*j,34,2.2,j%2?gold:dim,"none",.3);
    L(c,75,c,111,gold,2.7);
    ticks(a,107,width,20,5);span(a,b,107,dim,2);
    W(220,138,"1 m",ink,18);
    W(113,19,x+" g/m",mint);
    W(297,19,"3 ms",gold);
    W(431,67,z+" N",gold,17);
  });

  draw("sound-properties",({x,y})=>{
    // Other bins stay covered. The calibrated baseline remains visible
    // when the selected component was measured to be exactly absent.
    for(let n=1;n<=7;n++){
      const a=76+56*(n-1);
      R(a-15,23,30,94,bg,n===x?mint:steel);
      if(n===x){
        R(a-10,117-94*y,20,94*y,gold,"none",1);
        L(a-18,117-94*y,a+18,117-94*y,ink,3);
      }else W(a,70,"?",dim,18);
      W(a,140,n,n===x?gold:dim,18);
    }
    W(452,140,"n",ink,20);W(30,24,"1",ink,18);W(30,117,"0",ink,18);
  });

  draw("echo-ultrasound",({x,y,t})=>{
    const X=61,b=X+8.35*x,received=y>=2;
    R(23,17,34,62,steel,dim,3);
    for(const [a,c] of [[32,gold],[65,received?mint:red]])R(48,a-10,13,20,c);
    R(b,13,8,71,dim,ink,1);
    A(X,32,b,32,gold,2.5);
    A(b,65,X,65,received?mint:red,2.5);
    tip(mix(X,b,t<.5?2*t:2-2*t),t<.5?32:65,ink,5);
    // The dead time ends at precisely 2 ms. The second strip uses one
    // clock for both passes. A missing echo is not a zero distance.
    const at=ms=>61+134*ms,c=at(y);
    R(X,99,268,16,steel,"none",0);
    ticks(X,115,375.2,14,5);
    L(at(2),92,at(2),124,blue,3);
    if(received)tip(c,107,mint,5);else cross(c,107,red,5);
    W(X,140,"0",dim,18);W(329,140,"2 ms",blue);
    W(206,140,received?"受信":"不感帯",received?mint:red);
  });

  draw("seismic-waves",({x,y,t})=>{
    const phase=Math.atan2(.15*x,1-(x/2)**2)-Math.atan(.15*x);
    const base=112+12*sin(tau*t),roof=112+12*y*sin(tau*t-phase);
    span(112-12*y,112+12*y,18,gold);
    L(112,25,112,136,dim,1.4,true);
    R(base-68,131,136,12,blue,ink);
    for(const s of [-1,1])L(base+s*34,131,roof+s*34,37,dim,4);
    for(let j=1;j<=5;j++){
      const u=mix(base,roof,j/5);
      R(u-39,131-94*j/5-4,78,8,j===5?gold:steel,dim);
    }
    // Film compares absolute roof and table displacements over 1 s.
    // The left mechanism is one slow-motion driving cycle.
    plate(216,11,247,99);
    L(226,60,453,60,dim,1.3,true);
    curve(118,u=>[226+227*u,60-11*sin(tau*x*u)],blue,1.9);
    curve(118,u=>[226+227*u,60-11*y*sin(tau*x*u-phase)],gold,2.6);
    W(187,16,"1 s",dim,18);
    span(255,421,130,dim);ticks(255,130,166,10,5);
    W(225,130,"3.38",ink,17);W(450,130,"3.58",ink,17);
    if(y>=3.38)A(255+830*(y-3.38),113,255+830*(y-3.38),130,gold,2.5);
  });

  draw("seismic-triangulation",({x,z,t})=>{
    const point=(u,v)=>[51+15*u,140-15*v],epicentre=point(x,z);
    for(let i=0;i<=6;i++)L(...point(i,0),...point(i,8),steel,1.2);
    for(let j=0;j<=8;j++)L(...point(0,j),...point(6,j),steel,1.2);
    for(const [i,[a,b]] of [[0,0],[6,0],[0,8]].entries()){
      const p=point(a,b),d=hypot(x-a,z-b),c=[blue,gold,mint][i],Y=27+45*i;
      L(...p,...epicentre,c,2,true);
      C(...p,5.3,c);
      W(p[0]+(i===1?17:-17),p[1],"ABC"[i],c);
      W(197,Y,"ABC"[i],c);
      plate(216,Y-17,241,34);
      L(228,Y,444,Y,steel,1);
      for(let j=0;j<=6;j++)L(228+j*36,Y+10,228+j*36,Y+14,dim,1.4);
      // Vertical onset at r/6, triangular onset at r/3. Marker height
      // and shape distinguish P and S without requiring a colour key.
      const start=228+12*d,end=228+24*d;
      L(start,Y-12,start,Y+12,blue,2.8);
      P([[end-5,Y],[end,Y-12],[end+5,Y]],gold,2.8);
      L(start,Y+6,end,Y+6,c,2);
      for(const speed of [6,3]){
        const u=clamp(3*t*speed/d);
        if(u<1)C(mix(epicentre[0],p[0],u),mix(epicentre[1],p[1],u),3.3,speed===6?blue:gold);
      }
    }
    tip(...epicentre,red,5.3);
    W(247,147,"P",blue,17);W(290,147,"S",gold,17);
    W(416,147,"3 s",ink,17);
  });

  draw("string-harmonic-spectrum",({x,y,t})=>{
    const a=37,w=324,sensor=a+w/3;
    stringMode(a,77,w,39,x/100,t);
    L(sensor,29,sensor,124,blue,1.7,true);
    R(sensor-14,15,28,12,blue);
    L(sensor-7,77-y*39,sensor+7,77-y*39,ink,2.5);
    L(sensor-7,77+y*39,sensor+7,77+y*39,ink,2.5);
    W(sensor,144,"L / 3",blue);
    R(399,26,25,102,bg,dim);
    R(401,128-102*y,21,102*y,gold,"none",0);
    L(394,128-102*y,428,128-102*y,mint,3);
    W(448,26,"1",dim,17);W(448,128,"0",dim,17);
  });

  draw("noise-barrier",({x,z,y,w,t})=>{
    const a=53+9.7*x,loss=10**((y-80)/20);
    speaker(38,77);
    // Same transverse scale and phase spacing. The short reference
    // trace stands for the 80 dB calibration, not a second loudspeaker.
    wave(49,91,77,19,1,-tau*t,blue);
    for(let j=0;j<z/2;j++)R(91,86-6*j,15,5,j%2?dim:steel,"none",.8);
    curve(132,u=>[107+(a-121)*u,77+19*loss*sin(tau*((58+(a-121)*u)/42-t))],mint);
    R(a-14,65,28,27,steel,dim);P([[a-19,65],[a,49],[a+19,65]],gold,2.4);
    span(53,a,99,dim,3);
    // dB errors and cost contributions use separate scales. The outlined
    // first segment still shows zero retreat when all cost is material.
    W(42,18,"dB",mint,18);
    span(82,342,18,dim,3);ticks(82,18,260,15,5);
    const meter=dB=>82+(dB-45)*260/30;
    tip(meter(y),18,mint);
    L(meter(58),8,meter(58),28,gold,2);
    W(416,18,z+" dB",blue,17);
    R(81,122,348,16,bg,dim,0);
    R(81,122,4.64*(x-10),16,blue,"none",0);
    R(81+4.64*(x-10),122,4.64*(w-x+10),16,gold,"none",0);
    L(81+4.64*(x-10),121,81+4.64*(x-10),139,ink,2);
    L(81+4.64*45,111,81+4.64*45,147,ink,2.5);
    W(43,130,"費用",ink,17);
  });

  draw("resonance-tube-sound-speed",({x,y,t})=>{
    // A fixed scale with a worn top. Larger resonant length means a
    // lower water surface. Its unknown offset stays hidden.
    const origin=29,h=origin+2.94*y,tipX=249;
    bath(205,21,88,126,147-h);
    L(320,origin,320,136,dim,2);
    ticks(320,origin,2.94*35,14,2,true);
    R(308,15,31,11,steel,dim,2);
    L(287,h,349,h,gold,2.6);
    for(const v of [10,20,30])W(363,origin+2.94*v,v,dim,17);
    W(408,83,"cm",ink);
    for(const a of [1,-1])curve(40,u=>[tipX+a*28*cos(pi*u/2),mix(21,h,u)],steel,2);
    curve(44,u=>[tipX+28*cos(pi*u/2)*cos(tau*t),mix(21,h,u)],mint,3);
    tip(tipX,h,mint);
    const l=83*sqrt(250/x),d=3.5*cos(tau*t);
    P([[93+l,45-d],[93,45],[93,64],[93+l,64+d]],gold,4.4);
    L(40,55,93,55,dim,6);
    W(104,103,x+" Hz",gold);
  });

  draw("ripple-tank",({x,y,t})=>{
    const a=rad(x),X=221,Y=80,dx=sin(a),dy=cos(a),pass=y<=1;
    const tx=pass?y:dx,ty=pass?sqrt(1-y*y):-dy;
    R(34,Y,374,64,bg,steel,2);
    // Clip phase contours to a fixed tank. Each crest advances normal
    // to itself. Tangential phase agrees along the common boundary.
    function fronts(s,c,spacing,lo,hi,color){
      for(let j=-14;j<=14;j++){
        const f=(j+t)*spacing;
        let u=-500,v=500;
        for(const [p,d,l,h] of [[s*f,c,-182,182],[c*f,-s,lo,hi]]){
          if(abs(d)<1e-9){if(p<l||p>h)v=u-1;continue;}
          const m=(l-p)/d,n=(h-p)/d;
          u=Math.max(u,Math.min(m,n));v=Math.min(v,Math.max(m,n));
        }
        const at=p=>[X+s*f+p*c,Y+c*f-p*s];
        if(v-u>.1)L(...at(u),...at(v),color,1.5);
      }
    }
    fronts(dx,dy,15,-64,0,blue);
    fronts(tx,ty,pass?25:15,pass?0:-64,pass?64:0,pass?mint:gold);
    L(32,Y,412,Y,dim,2.2);L(X,11,X,148,ink,1.8,true);
    const dist=Math.min(139,58/abs(ty));
    const src=[X-58*Math.tan(a),Y-58];
    L(...src,X,Y,bg,7.3);A(...src,X,Y,ink,3);
    L(X,Y,X+tx*dist,Y+ty*dist,bg,7.3);
    A(X,Y,X+tx*dist,Y+ty*dist,pass?mint:gold,3);
    W(445,37,"12",blue);W(445,120,"20",mint);W(445,79,"cm/s",ink,17);
  });

  draw("sound-interference",({x,y,t})=>{
    // Moving a U-shaped tube changes the route twice as fast as the
    // motion of its turn. Both wavefronts leave in the same phase.
    const s=.79;
    for(const d of [-1,1]){
      const h=68+d*21,turn=d<0?24:112+x*s/2,c=d<0?blue:gold;
      const p=[[51,h],[89,h],[89,turn],[198,turn],[198,h],[222,h],[250,68]];
      speaker(43,h,c);P(p,steel,8);
      let length=0;
      for(let i=1;i<p.length;i++){
        const [a,b]=p[i-1],[u,v]=p[i],segment=hypot(u-a,v-b);
        for(let k=-1;k<6;k++){
          const l=(k+t)*100*s-length;
          if(l>=0&&l<segment)C(mix(a,u,l/segment),mix(b,v,l/segment),4,c);
        }
        length+=segment;
      }
    }
    C(250,68,6.4,ink);
    plate(274,19,184,92);
    L(283,65,449,65,dim,1.3,true);
    const peak=x===50?0:cos(pi*x/100);
    curve(86,u=>[286+160*u,65-33*peak*sin(tau*(2*u-t)+pi*x/100)],mint,2.7);
    R(292,130,142,10,steel);
    R(292,130,1.42*y,10,mint,"none",0);
    L(292+1.42*y,126,292+1.42*y,144,ink,2.2);W(457,135,"%",ink,18);
  });

  draw("sound-vacuum",({x,y,t})=>{
    const p=[20,5,0,12][x],base=y-p;
    R(31,13,190,114,bg,dim,39);R(22,122,208,16,steel,gold,1);
    L(69,74,69,122,dim,5);speaker(68,74);
    mic(193,75);L(193,110,193,121,dim,3.5);
    for(let j=0;j<p;j++)C(94+17*j%79+3*cos(j+tau*t),36+11*j%70,2.6,blue);
    if(p)wave(80,177,74,3*sqrt(p),2,-tau*t,blue,2.5);
    wave(34,218,130,1.4*sqrt(base),3,-tau*t,gold,2.3);
    W(353,26,p+" kPa",blue);
    R(263,53,185,20,steel);
    R(263,53,7.4*p,20,blue,"none",0);
    R(263+7.4*p,53,7.4*base,20,gold,"none",0);
    L(263+7.4*p,50,263+7.4*p,76,ink,1.8);
    ticks(263,79,185,25,5);
    W(355,116,p+" + "+base+" = "+y,ink,20);
  });

  // Ray optics. Glass stays in the lower half on reversal; all marked
  // angles are measured from the normal, not from the horizontal.
  draw("snell",({x,y})=>{
    const forward=x<3,incident=[30,45,60,10,19.47,25,30][x];
    const air=rad(forward?incident:y),glass=rad(forward?y:incident);
    const X=217,Y=80;
    R(81,Y,253,64,steel,"none",0);
    L(81,Y,334,Y,dim,2.1);L(X,12,X,147,ink,1.5,true);
    const top=[X-59*Math.tan(air),21],bottom=[X+59*Math.tan(glass),139];
    const a=forward?top:bottom,b=forward?bottom:top;
    A(...a,X,Y,gold,3);A(X,Y,...b,mint,3);
    C(...a,6,gold,bg);C(...b,5,bg,mint,2.4);
    arc(X,Y,35,-pi/2-air,-pi/2,forward?gold:mint,2.4);
    arc(X,Y,34,pi/2-glass,pi/2,forward?mint:gold,2.4);
    W(46,43,"1.0",dim);W(46,118,"1.5",blue);
    W(404,43,number(air*180/pi,2)+"°",forward?gold:mint);
    W(404,118,number(glass*180/pi,2)+"°",forward?mint:gold);
  });

  function lens(x,y,r,sag=8,c=blue){
    // Lens outlines show the sign of the power. The ray construction
    // uses the principal plane, irrespective of the drawn edge.
    const edge=(s,u)=>[x+s*(1.5+abs(sag)*(sag>0?1-u*u:u*u)),y+r*u];
    P([...pts(20,u=>edge(-1,2*u-1)),...pts(20,u=>edge(1,1-2*u))],c,1.8,steel,true);
    L(x,y-r-1,x,y+r+1,c,1.4,true);
  }
  function lamp(a,b,r=3,c=gold){
    L(...a,...b,c,r);
    C(...a,1.6*r,c);
  }

  draw("mirror",({x,y})=>{
    // Concave mirror, p < f. The dashed rays are BOTH virtual. The full
    // image height is on a separate comparator, up to the 15× reading.
    const X=181,Y=96,s=10,p=s*x,h=18,cut=Math.min(109,p*y),F=X-15*s;
    const object=[X-p,Y-h],limit=Math.min(150,p*2.25);
    L(18,Y,302,Y,dim,1.5,true);
    curve(40,u=>[X-(u-.5)**2*18,Y+100*(u-.5)],blue,5);
    L(X,Y-53,X,Y+53,dim,1.4,true);
    P([object,[X,Y-h],[F,Y]],gold,2.1);
    P([object,[X,Y],[X-limit,Y+h*limit/p]],mint,2.1);
    C(F,Y,4.2,blue);
    L(X,Y-h,X+cut,Y-h-cut*h/(15*s),gold,1.9,true);
    L(X,Y,X+cut,Y-h*cut/p,mint,1.9,true);
    if(cut===p*y)A(X+cut,Y,X+cut,Y-h*y,violet,3.2);
    A(X-p,Y,...object,ink,3.4);
    W(88,18,"f = 15 cm",blue);W(22,73,"F",blue);
    plate(316,9,151,142);
    L(327,140,418,140,dim,1.6);
    A(345,140,345,132,ink,3);
    A(385,140,385,140-8*y,violet,4.6);
    ticks(406,20,120,15,5,true);
    L(395,108,421,108,gold,2.8);
    W(441,108,"4×",gold,17);W(441,20,"15×",dim,17);
  });

  draw("lens",({x,z,y,w})=>{
    // One horizontal scale for p and q, even at the 441 cm extreme.
    // A separate fixed scale compares the entire bench to the 80 cm limit.
    const Y=70,X=35,b=444,s=(b-X)/w,a=X+s*z,h=Math.min(28,44/y);
    const start=[X,Y-h],image=[b,Y+h*y];
    L(17,Y,459,Y,dim,1.3,true);L(b,28,b,118,steel,7);
    lens(a,Y,37,90/x);
    P([start,[a,Y-h],image],gold,2.1);
    L(...start,...image,mint,2.1);
    for(const u of [-1,1])C(a+u*s*x,Y,3.4,blue);
    A(X,Y,...start,ink,3);A(b,Y,...image,ink,3);
    C(...start,2.6,gold);C(...image,3.6,mint);
    W(93,16,"p = "+z+" cm",gold,18);
    W(254,16,"f = "+x+" cm",blue,18);
    W(397,16,number(y,2)+"×",mint,18);
    span(44,397,128,dim,4);ticks(44,128,353,18,2);
    const at=l=>44+353*l/450;
    L(at(80),114,at(80),133,gold,2.5);
    A(at(w),111,at(w),128,mint,2.9);
    W(22,128,"0",dim,17);W(438,128,"450 cm",dim,17);W(at(80),147,"80",gold,17);
  });

  draw("lens-displacement",({x,y})=>{
    // Unlike the zoomable conjugate strip above, both ends are fixed.
    // Continue the incident construction BEYOND the translucent card
    // whenever the real crossing lies beyond it. Positive is to the right.
    const X=29,Y=70,h=7.9,s=4.15,a=X+s*x,b=X+64*s,c=b+s*y;
    const end=Math.max(c,b),image=[c,Y+h*(c-a)/(a-X)];
    const level1=u=>Y-h+h*(u-a)/(12*s),level2=u=>Y+h*(u-a)/(a-X);
    L(X-10,Y,457,Y,dim,1.5,true);
    L(b,25,b,123,steel,8);
    lens(a,Y,40,7);
    P([[X,Y-h],[a,Y-h],[end,level1(end)]],gold,2.3);
    L(X,Y-h,end,level2(end),blue,2.3);
    A(X,Y,X,Y-h,ink,3);
    L(b,level1(b),b,level2(b),ink,4.4);
    L(c,31,c,122,mint,1.6,true);
    tip(...image,mint,4.6);
    span(X,b,18,dim,5);
    W(382,16,"64 cm",ink,18);
    const mark=180+6*y;
    span(60,390,136,dim,3);ticks(60,136,330,22,2);
    L(180,121,180,150,blue,2.7);
    A(mark,119,mark,136,mint,2.3);
    W(29,135,"−20",dim,17);W(431,135,"+35 cm",dim,17);
  });

  draw("double-slit",({x,z,y})=>{
    // Apertures and screen have different transverse magnifications.
    // The right strip reads the pattern on a fixed ±10 mm ruler.
    const X=85,d=69*x,b=X+49*z,s=5.8,step=s*y,Y=80;
    L(X,26,X,134,dim,5);L(b,17,b,143,steel,10);
    for(const j of [-1,1]){
      const h=Y+j*d;
      A(19,h,X-4,h,gold,2.6);
      C(X,h,5,bg,ink,2);
      L(X+4,h,b,Y,gold,2.1);
      L(X+4,h,b,Y-step,dim,1.8,true);
    }
    const n=Math.floor(10/y+1e-10);
    for(let i=-n;i<=n;i++){
      const h=Y+i*step;
      L(b-4,h,b+4,h,gold,Math.min(4,step*.4));
      L(305,h,331,h,gold,Math.min(5,step*.44));
    }
    L(346,22,346,138,dim,1.3);
    curve(360,u=>[346+103*cos(pi*10*(2*u-1)/y)**2,22+116*u],gold,2.1);
    ticks(284,22,116,20,5,true);
    for(const h of [Y,Y-step])L(277,h,340,h,mint,2);
    W(57,14,x+" mm",ink,18);
    W((X+b)/2,146,z+" m",ink,17);
    W(253,80,"mm",dim,17);
  });

  draw("diffraction",({x,z,y,w})=>{
    // Keep the screen fixed; displace the slit as on the 3D rail.
    // Brightness profile normalised by the central peak. Total transmitted
    // flux goes to a different detector under the rail.
    const b=237,X=b-60*z,d=.15*x,Y=74,h=1.28*y;
    for(const side of [-1,1]){
      L(X,Y+side*d,X,Y+side*44,dim,5);
      L(X,Y,b,Y+side*h,dim,1.6,true);
    }
    A(X-39,Y,X-3,Y,mint,3.5);
    L(b,18,b,130,steel,10);L(b,Y-h,b,Y+h,mint,5.5);
    W(74,16,x+" μm",ink,18);W(178,16,z+" m",ink,18);
    R(45,136,183,11,steel);R(45,136,w,11,gold,"none",1);
    L(145,130,145,151,ink,2.2);W(20,140,"Φ",gold);W(252,141,"%",gold,17);
    const a=321;
    L(a,Y-60,a,Y+60,dim,1.4);
    curve(320,u=>{
      const theta=pi*60*(2*u-1)/h;
      return [a+126*(theta===0?1:sin(theta)/theta)**2,Y-60+120*u];
    },mint,2.5);
    for(const v of [Y-h,Y+h])L(290,v,348,v,gold,2.1);
    L(296,Y-h,296,Y+h,gold,2.1);
    W(381,144,number(y,2)+" mm",gold,18);
  });

  function filter(x,y,r,angle,c){
    C(x,y,r,bg,dim,2.8);
    const a=-rad(angle);
    for(let j=0;j<24;j++){
      const w=j*pi/12;
      L(...polar(x,y,r,w),...polar(x,y,r-(j%3?4:8),w),dim,1.5);
    }
    L(...polar(x,y,r*.78,a),...polar(x,y,r*.78,a+pi),c,4);
    C(...polar(x,y,r,a),4,c);
  }

  draw("polarization",({x,y})=>{
    const mid=x===90?0:100*cos(rad(x))**2;
    for(const [i,[angle,c,value]] of [[0,gold,100],[x,mint,mid],[90,blue,y]].entries()){
      const a=60+148*i;
      filter(a,59,41,angle,c);
      R(a-39,110,78,8,steel);
      R(a-39,110,.78*value,8,c,"none",0);
      W(a,139,number(value,2)+"%",c,18);
      if(i<2&&value>0)A(a+50,59,a+98,59,c,5*sqrt(value/100));
    }
    // The output is normalised to the intensity AFTER the first sheet.
    // Quarter-scale enlargement makes the near-maximum readings separable.
    R(425,28,15,100,bg,dim,0);
    R(425,128-4*y,15,4*y,blue,"none",0);
    L(418,128-4*y,448,128-4*y,ink,2.7);
    W(435,14,"25%",dim,17);W(435,143,"0",dim,17);
  });

  draw("dispersion",({x,y})=>{
    // The angular spread is too small to resolve in the prism. Preserve
    // the correct angles and expand a separate interval by 0.025° per tick.
    const c=[blue,red,mint,gold][x],beam=[450,650,550,600][x];
    const X=159,Y=74;
    P([[27,Y],[299,Y],[182,146]],blue,2.3,steel,true);
    L(X,11,X,130,dim,1.6,true);
    A(X-54,Y-54,X,Y,c,3);A(X,Y,...polar(X,Y,47,pi/2-rad(y)),c,3);
    arc(X,Y,27,-pi*.75,-pi*.5,ink);
    arc(X,Y,31,pi/2-rad(y),pi/2,ink);
    W(52,19,beam+" nm",c,18);
    W(75,53,"45°",ink,17);
    W(240,27,"B = "+[.004,.008,.008,.004][x],ink,18);
    const h=140-300*(y-27.95);
    L(366,20,366,140,dim,2);
    ticks(366,20,120,16,4,true,dim,12);
    A(311,h,365,h,c,3.4);
    for(const v of [27.95,28.15,28.35])W(422,140-(v-27.95)*300,number(v,2)+"°",ink,18);
  });

  draw("grating",({x,y})=>{
    const c=x<3?blue:x===3?mint:red,col=x<3?450:x===3?550:675;
    const X=166,Y=80,r=84,n=[1,2,3,2,1,2][x];
    for(let j=-6;j<=6;j++)L(X-7,Y+9*j,X+7,Y+9*j,dim,3.6);
    A(26,Y,X-8,Y,c,3.3);L(X,Y,X+r+9,Y,dim,1.5,true);
    arc(X,Y,r,-pi*.26,pi*.26,dim,2.6);
    for(let j=-9;j<=9;j++){
      const a=j*pi/36;
      L(...polar(X,Y,r,a),...polar(X,Y,r+(j%3?6:12),a),dim,1.6);
    }
    for(const s of [-1,1]){
      const p=polar(X,Y,r,s*rad(y));
      L(X,Y,...p,c,2.5);tip(...p,c,5.4);
    }
    W(81,30,col+" nm",c);
    W(75,128,"m = "+n,ink);
    W(331,26,"+m",ink);
    W(331,132,"−m",ink);
    W(331,80,"0",dim,18);
    plate(365,15,92,131);
    for(let j=0;j<n;j++){
      const h=80+(j-(n-1)/2)*31;
      span(379,379+64*col/675,h,c,7);
    }
  });

  draw("critical-angle",({x,y})=>{
    const X=165,Y=79,a=pi/3,f=1.52*sin(a)/x;
    R(33,14,263,65,steel,"none",0);
    L(X,10,X,145,dim,1.5,true);L(29,Y,302,Y,ink,2.2);
    A(...polar(X,Y,101,-pi/2-a),X,Y,gold,3.3);
    const reflection=polar(X,Y,101,-pi/2+a);
    if(f>1)A(X,Y,...reflection,gold,3.3);
    else{
      L(X,Y,...reflection,dim,2,true);
      A(X,Y,X+123*f,Y+123*sqrt(1-f*f),mint,3.3);
    }
    // The blue arc measures θc, not the transmitted direction.
    arc(X,Y,38,-pi/2-rad(y),-pi/2,blue,2.7);
    W(62,59,"1.52",ink,17);
    W(62,107,number(x,2),blue,17);
    W(218,140,f>1?"全反射":"屈折",f>1?gold:mint,18);
    L(366,18,366,142,dim,2);ticks(366,18,124,14,2,true);
    const h=v=>142-124*(v-54)/14;
    L(339,h(60),382,h(60),gold,3);
    A(315,h(y),365,h(y),blue,3.4);
    for(const v of [54,60,68])W(418,h(v),v+"°",v===60?gold:dim);
    W(283,140,"θc",blue,17);
  });

  draw("refraction-slab",({x,y})=>{
    const X=142,Y=45,s=3.45,h=s*x,dx=Math.SQRT2*s*y;
    const exit=[X+h-dx,Y+h],point=v=>[X+v-Y-dx,v];
    R(40,Y,256,h,steel,blue,0);
    L(X,11,X,Y+36,dim,1.6,true);
    L(X,Y,X+149-Y,149,ink,1.7,true);
    P([[X-31,Y-31],[X,Y],exit,point(149)],mint,3);
    L(59,Y,59,Y+h,gold,3.5);
    for(const v of [Y,Y+h])L(51,v,67,v,gold,2.2);
    W(58,21,x+" mm",gold,17);W(205,20,"45°",ink);
    // Normal projection onto the unshifted 45° ray.
    const [a,b]=point(137);
    A(a,b,a+dx/2,b-dx/2,gold,2.4);
    const v=u=>141-13.5*u;
    L(362,v(9),362,v(0),dim,2);
    ticks(362,v(9),121.5,18,6,true);
    A(317,v(y),360,v(y),gold,3.4);
    for(const n of [0,3,6,9])W(390,v(n),n,dim,18);
    W(438,80,"mm",ink,18);
  });

  draw("optical-instruments",({x,z,y,w})=>{
    // The two principal faces share the same distance scale. A green
    // off-axis ray changes its signed slope by −fo / fe at the exit.
    const Y=72,X=78,s=.598,F=X+s*x,b=X+s*w;
    L(15,Y,461,Y,dim,1.3,true);
    lens(X,Y,47,1600/x);lens(b,Y,26,140/z);
    for(const v of [36,-36]){
      const out=Y-v*z/x;
      P([[24,Y+v],[X,Y+v],[F,Y],[b,out],[451,out]],gold,2);
    }
    C(F,Y,3.8,blue);
    const m=.021,q=Y+(b-X)*m;
    P([[24,Y-(X-24)*m],[X,Y],[b,q],[451,q-(451-b)*m*y]],mint,2.5);
    span(X,b,132,dim,5);
    L(X,121,X,132,dim,2);L(b,102,b,133,dim,1.6,true);
    ticks(X,132,s*550,22,4);
    L(X+400*s,118,X+400*s,146,blue,3);
    A(b,112,b,132,mint,2.8);
    W(31,133,"mm",dim,18);
    W(446,134,"550",dim,18);
  });

  draw("malus-law",({x,y,t})=>{
    // No arrow on the source and no hidden phase recovered from the
    // sample. Only measured power sets the output field amplitude.
    plate(18,38,66,73);
    W(50,76,"?",ink,26);A(84,75,107,75,gold,3);
    filter(170,75,54,x,mint);W(170,145,x+"°",mint);
    L(237,75,379,75,dim,1.6,true);
    L(241+132*t,30,241+132*t,120,steel,2.2);
    if(y>0)wave(241,373,75,35*sqrt(y/100),2,-tau*t,gold,2.7);
    W(308,137,"E",gold,19);
    R(400,28,23,100,bg,dim);
    R(401,128-y,21,y,blue,"none",0);
    L(392,128-y,431,128-y,ink,2.5);
    W(413,14,"100%",dim,17);W(413,143,"0",dim,17);
  });

  draw("thin-film",({x,y,t})=>{
    // Separate nearby tracks to distinguish the two coincident returns.
    // The top surface reverses phase. The far reflection accumulates 2nt.
    const Y=47,h=.41*x,a=-tau*t;
    R(24,Y,177,h,steel,blue,0);
    for(const [j,b] of [Y,Y+h].entries()){
      const X=61+j*80,c=j?gold:blue;
      A(X,15,X,b,ink,2.1);
      L(X,b,X+11,b,c,2.3);
      A(X+11,b,X+11,15,c,3);
    }
    W(107,140,x+" nm",ink);
    const X=295,u=72,r=27,v=polar(X,u,r,a+pi),end=polar(...v,r,a+4*pi*1.35*x/540);
    C(X,u,2*r,bg,dim,1.9);
    L(X-55,u,X+55,u,steel,1);
    A(X,u,...end,mint,2.6);
    A(X,u,...v,blue,2.6);A(...v,...end,gold,2.6);
    tip(...end,mint,4.6);
    // Full-scale readout and a separate 90–100 % enlargement.
    R(383,14,18,103,bg,dim,0);
    R(383,117-1.03*y,18,1.03*y,mint,"none",0);
    L(383,117-1.03*y,410,117-1.03*y,ink,2.4);
    W(439,21,"%",dim);
    const b=230+18*(y-90);
    span(230,410,142,dim,2);ticks(230,142,180,10,5);
    if(y>=90)A(b,126,b,142,mint,2.7);
    W(200,141,"90",dim,17);W(444,142,"100",dim,17);
  });

  draw("fizeau-light-speed",({x,y,t})=>{
    // The left microscope follows one normalised round trip. Tooth and
    // gap are each half a pitch. On the right, the readout records the
    // full trip even when playback is paused halfway through it.
    const X=119,s=68,d=y*t;
    plate(12,11,213,138);
    L(X-39,23,X+39,23,dim,7);
    L(21,111,216,111,steel,8);
    for(let j=-2;j<=2;j++){
      const middle=X+s*(j-.5+d);
      const a=Math.max(23,middle-s*.25),b=Math.min(214,middle+s*.25);
      if(b>a)R(a,72,b-a,36,steel,dim,0);
    }
    L(X,26,X,133,ink,1.6,true);
    const c=X+s*(d-.5),covered=d>=.25&&d<=.75,hit=t===1&&covered;
    L(c,63,c,78,mint,3.3);
    const pos=t===1&&!hit?133:23+46*abs(1-2*t);
    // The travelling pulse occupies one point; a tooth may cross its
    // line of sight long before the ray has returned to the wheel.
    L(X,t>.5?23:133,X,pos,gold,2.4);
    tip(X,pos,hit?red:gold,4.9);
    W(347,20,x+" rev/s",ink);
    const a=261,n=181;
    span(a,a+n,69,dim,4);ticks(a,69,n,20,5);
    L(a+n*.5,49,a+n*.5,81,blue,2.8);
    A(a+n*y,41,a+n*y,69,mint,2.7);
    W(246,69,"0",dim,17);W(459,69,"1",dim,17);
    const centre=a+n/2;
    L(centre,94,centre,130,blue,2.8);
    span(a,a+n,119,dim,4);ticks(a,119,n,16,4);
    if(y>=.48&&y<=.52)A(a+n*(y-.48)/.04,95,a+n*(y-.48)/.04,119,mint,2.7);
    W(267,143,"0.48",dim,17);W(352,142,"0.5",blue,18);W(438,143,"0.52",dim,17);
  });

  draw("shadow-pinhole",({x,z,y})=>{
    const X=306,Y=78,s=4.42,a=X-s*x,b=X+s*z;
    L(22,Y,453,Y,dim,1.6,true);
    for(const u of [-1,1])L(X,Y+u*4,X,Y+u*60,dim,5);
    L(b,32,b,138,steel,8);
    A(a,Y,a,Y-12*s,gold,3.7);A(b,Y,b,Y+s*y,mint,3.7);
    L(a,Y-12*s,b,Y+s*y,gold,2.1);
    L(a,Y,b,Y,blue,1.9);
    C(X,Y,3.4,ink);
    span(a,X,116,gold,5);
    W((X+a)/2,137,x+" cm",gold,18);
    span(X,b,41,mint,4);
    W(369,16,z+" cm",mint,18);
    L(a-15,Y-12*s,a-15,Y,dim,1.9);
    for(const v of [Y-12*s,Y])L(a-20,v,a-10,v,dim,2);
    W(a+39,15,"12 cm",gold,17);
  });

  function displayRGB(levels){
    const encode=v=>{
      const f=clamp(v/100);
      return Math.round(255*(f<=.0031308?12.92*f:1.055*f**(1/2.4)-.055));
    };
    return "rgb("+levels.map(encode).join(",")+")";
  }
  draw("rgb-color-mixing",({x,y})=>{
    // Both swatches are encoded for the display AFTER adding the linear
    // luminance contributions. Bar lengths are independent of hue.
    const rgb=[[100,0,0],[0,40,0],[0,0,100],[60,0,60],[20,20,20]][x];
    let h=225;
    for(const [j,v] of rgb.entries()){
      const c=[red,mint,blue][j],p=37+j*43;
      W(26,p,"RGB"[j],c);
      R(45,p-6,97,12,steel);R(45,p-6,.97*v,12,c,"none",0);
      W(173,p,v+"%",ink,17);
      const width=7.5*v*[.2126,.7152,.0722][j];
      R(h,120,width,12,c,"none",0);
      h+=width;
    }
    R(224,16,85,75,displayRGB(rgb),ink,3);
    R(368,16,85,75,displayRGB([y,y,y]),ink,3);
    A(316,54,359,54,ink,2.6);
    span(225,450,113,dim,2);ticks(225,113,225,15,5);
    L(h,110,h,134,ink,2.3);
    W(257,144,"Y",ink,18);W(434,144,"30%",dim,17);
  });

  draw("fiber-optics",({x,y,t})=>{
    const X=107,Y=81,end=X+x*10.1;
    // Identical sealed path for every hidden sample. No hint of how
    // many bends are inside. Only the straight section is on the km ruler.
    R(22,52,85,57,steel,dim);
    W(64,80,"?",ink,25);
    L(X,Y,end,Y,blue,11);L(X,Y,end,Y,bg,6.5);
    R(end,65,31,32,steel,dim);
    C(end+15,Y,10,bg,dim);
    C(end+15,Y,9*sqrt(y/100),gold);
    C(mix(X,end,t),Y,3.6,mint);
    span(X,410,117,dim,3);ticks(X,117,303,30,5);
    L(end,102,end,124,mint,2.6);
    W(70,128,"km",dim,18);
    for(const n of [0,10,20,30])W(X+n*10.1,142,n,dim,17);
    R(83,22,323,14,steel);
    R(83,22,3.23*y,14,gold,"none",1);
    L(83+3.23*y,16,83+3.23*y,42,ink,2.4);
    W(48,29,"0",dim,17);W(438,29,"100%",dim,17);
  });

  draw("human-eye",({x,y})=>{
    // The thin lens sees a point 480 mm away. Both marginal rays begin
    // slightly divergent. Continue them to the pole OR through it to
    // the real image. The signed comparator uses a separate scale.
    const X=118,Y=79,s=9.1,Rt=X+20*s;
    const delta=(500*x-9600)/(480-x);
    const image=Rt+s*delta,last=Math.max(Rt,image);
    P(pts(72,u=>[200+100*cos(tau*u),Y+60*sin(tau*u)]),blue,2.2,steel,true);
    curve(42,u=>[200+100*cos(1.9*(u-.5)),Y+60*sin(1.9*(u-.5))],gold,4);
    lens(X,Y,43,179/x);
    L(23,Y,333,Y,dim,1.6,true);
    for(const side of [-1,1]){
      const h=side*33;
      P([[21,Y+h*(1-(X-21)/(480*s))],[X,Y+h],[last,Y+h*(image-last)/(image-X)]],ink,2.3);
    }
    L(Rt,Y-16,Rt,Y+16,gold,3);
    tip(image,Y,mint,4.4);
    const v=Y-30*Math.sign(delta)*y;
    L(380,19,380,139,dim,1.8);
    ticks(380,19,120,20,5,true);
    L(348,Y,400,Y,gold,2.6);
    A(342,v,380,v,mint,3.3);
    W(428,18,"+2",dim);W(428,Y,"0",gold);W(428,138,"−2",dim);
    W(435,48,"mm",dim,17);
  });

  draw("camera-exposure",({x,y})=>{
    // The iris AREA, not its diameter, sets irradiance. The rectangular
    // exposure integral and the streak have the same time origin.
    const f=[2,4,8,2,4,8][x],d=[2,8,16,4,4,8][x],r=90/f;
    C(86,68,59,steel,dim,2);
    for(let j=0;j<9;j++){
      const a=j*tau/9;
      L(...polar(86,68,r,a),...polar(86,68,59,a+.45),dim,1.6);
    }
    C(86,68,r,bg,mint,2.5);W(87,144,"f/"+f,ink);
    const X=210,h=240/f**2,w=14.3*d;
    L(X,17,X,84,dim,1.7);L(X,84,443,84,dim,1.7);
    R(X,84-h,w,h,blue,"none",0);
    ticks(X,84,228.8,16,4);
    const tint=displayRGB([20*y,36*y,50*y]);
    L(X,115,X+w,115,tint,13);
    span(X,X+w,103,dim,3);
    C(X,115,7,bg,dim);C(X+w,115,9,tint,ink);
    W(183,51,"I",blue,20);
    W(326,142,d+" ms",ink);
  });

  draw("lens-combination",({x,z,y})=>{
    // Two distinct pieces meet at a single paraxial plane. The signed
    // angular change is evaluated there; no fictitious air gap.
    const X=188,Y=65,b=439;
    lens(X-10,Y,46,78/x,blue);lens(X+10,Y,46,78/z,violet);
    L(31,Y,454,Y,dim,1.3,true);
    for(const s of [-1,1]){
      const h=14*s;
      P([[31,Y+h],[X,Y+h],[b,Y+h*(1-y*(b-X)/900)]],mint,2.8);
    }
    W(83,19,"+"+x+" cm",blue,18);W(83,105,number(z)+" cm",violet,18);
    span(78,402,137,dim,3);ticks(78,137,324,18,3);
    L(240,121,240,148,ink,2.2);
    A(240+18*y,117,240+18*y,137,gold,3.2);
    W(42,137,"−9 D",dim,17);W(441,137,"+9 D",dim,17);
  });

  draw("photometry-inverse-square",({x,z,y,w})=>{
    const X=63,Y=110,unit=30,H=Y-x*unit,B=X+2*unit;
    L(32,20,32,Y,dim,2);ticks(32,20,90,6,2,true);
    L(B,69,B,151,steel,9);L(X,Y,B,Y,dim,1.5,true);
    A(X,H,B,Y,gold,1.7+z/1000);
    C(X,H,7,gold);C(B,Y,4.7,ink);
    arc(B,Y,28,pi,pi+rad(w),mint,2.5);
    span(X,B,128,dim,4);W(92,145,"2 m",dim,17);
    W(134,26,z+" cd",gold,18);
    // Independent scales for illuminance and incidence from the normal.
    for(const [k,value,bound,r,c] of [[0,y,400,[90,110],gold],[1,w,60,[30],mint]]){
      const a=66+58*k;
      span(230,435,a,dim,4);ticks(230,a,205,20,5);
      const at=v=>230+205*v/bound;
      for(const v of r)L(at(v),a-11,at(v),a+13,ink,2.1);
      A(at(value),a-23,at(value),a,c,3);
      W(194,a,k?"θ":"lx",c,19);
      if(k)W(453,a,"°",dim,17);
    }
    W(334,16,"0 … 400 lx",dim,17);W(393,145,"0 … 60°",dim,17);
  });

  draw("prism-spectrometer",({x,y})=>{
    // At minimum deviation the two faces are symmetric. The ray inside
    // is parallel to the base. Each outer arm turns through δ/2.
    const X=172,Y=77,top=14,bottom=141,theta=rad(x/2),delta=rad(y/2);
    const h=(bottom-top)*Math.tan(theta),w=(Y-top)*Math.tan(theta);
    P([[X,top],[X-h,bottom],[X+h,bottom]],blue,2,steel,true);
    arc(X,top,39,pi/2-theta,pi/2+theta,ink,1.9);
    const ray=[];
    for(const side of [-1,1]){
      const c=X+side*w,outer=[c+side*104*cos(delta),Y+104*sin(delta)];
      L(c-27*cos(theta),Y+side*27*sin(theta),c+27*cos(theta),Y-side*27*sin(theta),dim,1.7,true);
      if(side<0)ray.push(outer,[c,Y]);else ray.push([c,Y],outer);
    }
    P(ray,gold,3);C(...ray[0],5,gold);C(...ray[3],5,bg,ink,2);
    W(X,117,x+"°",ink,18);
    L(371,19,371,139,dim,2);
    ticks(371,19,120,30,5,true);
    const v=a=>139-2*(a-10);
    A(329,v(y),369,v(y),gold,3.3);
    for(const d of [10,30,50,70])W(421,v(d),d+"°",dim,18);
  });

  draw("fresnel-diffraction",({x,y})=>{
    // The transverse aperture is magnified. The path-length correction
    // is computed with physical dimensions, not graphic path lengths.
    const X=90,Y=60,b=X+25*x;
    for(const side of [-1,1])L(X,Y+side*16,X,Y+side*44,dim,5);
    L(b,16,b,107,steel,8);
    for(const s of [-1,0,1]){
      const h=Y+s*16;
      A(23,h,X-5,h,mint,2.8);
      L(X,h,b,Y,s?mint:gold,2);
    }
    tip(b,Y,gold);
    W(356,17,x+" m",ink,18);W(47,105,"r=0.5 mm",dim,17);
    const a=386,v=89;
    arc(a,v,53,pi,tau,dim,2.7);
    for(let j=0;j<=10;j++){
      const d=pi*(1+j/10);
      L(...polar(a,v,53,d),...polar(a,v,46,d),dim,1.6);
    }
    A(a,v,...polar(a,v,42,pi*(1+y)),gold,3);
    W(329,104,"0",dim,17);W(446,104,"π",dim,18);
    span(68,428,131,dim,4);ticks(68,131,360,20,4);
    L(104,117,104,146,blue,3);
    A(68+360*y,114,68+360*y,131,mint,3);
    W(34,131,"N",mint);W(450,131,"1",dim,17);
  });

  draw("lens-focal-measurement",({x,y})=>{
    const p=[24,30,36,60][x],q=[40,20,36,12][x];
    const X=34,Y=77,s=5.5,a=X+s*p,b=a+s*q,h=25;
    L(21,Y,453,Y,dim,1.4,true);L(b,29,b,126,steel,7);
    lens(a,Y,40,7);
    const start=[X,Y-h],image=[b,Y+h*q/p];
    A(X,Y,...start,gold,3.5);A(b,Y,...image,mint,3.6);
    P([start,[a,Y-h],image],gold,2.1);L(...start,...image,mint,1.8);
    span(X,a,29,gold,3);span(a,b,29,mint,3);
    W((X+a)/2,14,p+" cm",gold,18);W((a+b)/2,14,q+" cm",mint,18);
    const focus=a+s*y;
    C(focus,Y,4,blue);
    L(focus,Y,focus,121,blue,1.6,true);
    span(a,focus,124,blue,4);
    W((a+focus)/2,143,"f",blue,19);
  });

  draw("apparent-depth",({x,y})=>{
    const X=143,Y=43,s=5.36,actual=Y+s*x,seen=Y+s*y;
    bath(32,19,225,129,105);
    // The same narrow paraxial pupil on both sides. Extrapolate the AIR
    // segment only. Its intersection is exactly the measured virtual depth.
    for(const sign of [-1,1]){
      const dx=.077*s*x*sign,a=X+dx;
      P([[X,actual],[a,Y],[a+dx*29/(s*y),Y-29]],gold,2.1);
      L(a,Y,X,seen,mint,1.8,true);
    }
    C(X,actual,3.3,gold);
    if(actual-seen>=9)C(X,seen,4.2,"none",mint,1.8);
    else P([[X-5,seen-5],[X,seen],[X+5,seen-5]],mint,2.1);
    L(59,seen,100,seen,mint,1.8,true);
    L(59,Y,59,actual,gold,2.2);L(50,actual,124,actual,gold,2.5);
    L(166,seen,249,seen,mint,2.3,true);L(237,Y,237,seen,mint,1.8);
    const at=d=>17+9*d;
    L(360,17,360,143,dim,2);
    ticks(360,17,126,14,2,true);
    A(307,at(y),359,at(y),mint,3.4);
    for(const n of [0,7,14])W(388,at(n),n,dim,18);
    W(437,80,"cm",ink,18);
  });

  draw("plane-mirror",({x,z,y,w})=>{
    // Only a hit on the actual mirror returns to the eye. The construction
    // behind the mirror is dashed. A ray just touching an edge is valid.
    const at=v=>142-.66*v,X=50,M=152,V=2*M-X;
    L(22,142,279,142,dim,3);
    for(const a of [X,V]){
      const c=a===X?blue:steel;
      C(a,at(166),14*.66,c);L(a,at(152),a,at(81),c,15);
      for(const s of [-1,1])L(a,at(86),a+10*s,140,c,6);
    }
    const eye=[X,at(168)];
    R(M,at(x+z),7,.66*z,steel,dim,1);
    L(M,at(x),M,at(x+z),ink,2.6);
    for(const [h,margin,c] of [[0,y,mint],[180,w,gold]]){
      const H=at((h+168)/2);
      if(margin>=0){
        P([[X,at(h)],[M,H],eye],c,2.2);
        L(M,H,V,at(h),c,1.8,true);
        C(M,H,4,bg,c,2);
      }else{
        L(X,at(h),M,H,dim,1.5,true);
        cross(M,H,red,4.1);
      }
    }
    C(...eye,3.4,ink);
    W(379,18,"cm",dim,17);
    for(const [a,text,v,c] of [[60,"上",w,gold],[117,"下",y,mint]]){
      W(299,a,text,c,18);
      span(317,449,a,dim,3);ticks(317,a,132,12,3);
      L(383,a-13,383,a+11,ink,2.3);
      A(383+2.75*v,a-19,383+2.75*v,a,v>=0?c:red,3.1);
      W(460,a,"+",dim,18);
    }
    W(383,141,"0",dim,17);
  });

  draw("brewster-angle",({x,y})=>{
    // R is a percentage. A logarithmic scale retains the non-zero signal
    // at 53°. A very weak reflection is dashed; it is not a missing ray.
    const X=151,Y=78,i=rad(x),r=Math.asin(.75*sin(i));
    R(18,Y,267,66,steel,"none",0);
    L(17,Y,286,Y,blue,2);L(X,12,X,146,ink,1.5,true);
    const d=Math.min(121,58/cos(i)),src=polar(X,Y,d,-pi/2-i),end=polar(X,Y,d,-pi/2+i);
    lamp(src,[X,Y],2.9,gold);
    if(y>0){
      if(y<.1)L(X,Y,...end,red,2.1,true);else L(X,Y,...end,red,1.4+.4*sqrt(y));
    }
    C(...end,5,bg,red,2.3);
    A(X,Y,X+59*Math.tan(r),Y+59,mint,3.1);
    arc(X,Y,31,-pi/2-i,-pi/2,gold,2);
    arc(X,Y,28,pi/2-r,pi/2,mint,1.9);
    W(70,121,"4/3",blue,18);
    const at=n=>19+17.5*(2-n);
    L(359,at(2),359,at(-5),dim,2);ticks(359,at(2),122.5,14,2,true);
    if(y>0)A(313,at(Math.log10(y)),358,at(Math.log10(y)),red,3.4);
    else W(327,137,"0",red,17);
    for(const [n,text] of [[2,"10²"],[0,"1"],[-2,"10⁻²"],[-4,"10⁻⁴"]])W(406,at(n),text,dim,18);
    W(451,78,"%",red);
  });

})(window.ProbeLab.art.tools);
