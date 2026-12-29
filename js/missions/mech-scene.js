(function (art) {
  "use strict";
  const { mint, gold, blue, red, violet, ink, dim, steel, bg, L, A, C, R, P, W, S, wave, draw } = art;
// Small mechanical parts shared by the individual rigs.
const degM = a=>a*Math.PI/180, tauM = 2*Math.PI;
const pathM = (n,point,color=mint,width=2)=>P(Array.from({length:n+1},(_,k)=>point(k/n)),color,width);
function trackM(y,a=25,b=455){
  L(a,y,b,y,dim,3);
  for(let u=a+8;u<b;u+=18)L(u,y+5,u-4,y+10,steel,2);
}
function cartM(x,y,c=mint,w=46){
  R(x-w/2,y-25,w,16,steel,c,4);
  for(const d of [-1,1])C(x+d*w*.29,y-6,5,bg,c);
}
function rampM(a,s,c=mint){
  const h=180*Math.sin(degM(a)),ct=Math.cos(degM(a)),st=h/180;
  const base=105+1.8*ct*s,yy=131-s*h/100;
  P([[105,131],[105+180*ct,131-h],[105+180*ct,131]],dim,2,steel,true);
  const at=(d,k)=>[base+1.8*d*ct-1.8*k*st,yy-1.8*d*st-1.8*k*ct];
  P([at(-11,0),at(-11,11),at(11,11),at(11,0)],c,2,bg,true);
  W(270,144,a+"°",ink,13);
  return at;
}
function dialM(cx,cy,r,ratio,c=mint){
  const p=(f,d)=>[cx-d*Math.cos(Math.PI*f),cy-d*Math.sin(Math.PI*f)];
  pathM(32,f=>p(f,r),steel,4);
  for(let i=0;i<=10;i++)L(...p(i/10,r-6),...p(i/10,r),dim,2);
  L(cx,cy,...p(Math.max(0,Math.min(1,ratio)),r-7),c,3);C(cx,cy,4,c);
}

draw("uniform-accel",({x,y,t})=>{
  trackM(103);const cx=82+12*y,v=12-3*x;
  for(let k=0;k<=8;k++)C(82+12*(12*k-1.5*k*k),120,4,k===x?mint:dim);
  W(82,139,"0",dim,13);W(370,139,"x max",dim,13);
  cartM(cx,103);if(v)A(cx,59,cx+6*v,59,mint);
  else C(cx,59,8+3*Math.sin(t*tauM),"none",mint);
  A(cx,30,cx-44,30,gold);W(cx+16,30,"a",gold);
});

draw("freefall",({x,y,t})=>{
  const h=26*x,origin=135-h,q=Math.min(1,t*2.65/y);
  R(167,14,108,121,bg,dim,9);L(149,135,300,135,steel,6);
  for(let i=0;i<=8;i++)L(153,135-13*i,163,135-13*i,dim);
  L(168,origin,274,origin,dim,1,true);
  for(let k=0;k<=4;k++)C(221,origin+h*(k/4)**2,2.5,dim);
  C(221,origin+h*q*q,7,mint);W(116,origin,x+" m",ink);
  dialM(365,100,48,q,gold);W(365,120,"t",gold);
});

draw("projectile",({x,y,t})=>{
  const a=degM(x),start=56,base=126,pt=q=>[start+10*y*q,base-400*Math.sin(a)**2*q*(1-q)];
  trackM(base,25,450);pathM(40,pt,mint);C(...pt(t),6,ink);
  A(start,base,start+52*Math.cos(a),base-52*Math.sin(a),gold);
  L(start+10*y,base,start+10*y,base-20,red,2);C(start+10*y,base-20,4,red);
  const alt=q=>[start+10*y*q,base-400*Math.cos(a)**2*q*(1-q)];
  for(let k=1;k<20;k++)C(...alt(k/20),1.8,violet);
  W(370,56,x+"°",gold,20);W(370,87,90-x+"°",violet);
});

draw("relative-motion",({x,z,w,t})=>{
  R(17,27,446,102,steel,"none",5);L(19,26,461,26,dim,4);L(19,130,461,130,dim,4);
  const cx=221+1.6*w*t,cy=130-104*t,a=degM(z);
  for(let row=0;row<3;row++)for(let k=0;k<5;k++){
    const u=26+((k*80+150*t+row*31)%398);A(u,45+30*row,u+21,45+30*row,dim,1.6);
  }
  L(221,130,221,26,ink,1,true);L(221,130,221+1.6*w,26,mint,2);
  C(221,26,6,gold);C(cx,cy,6,ink);
  const length=Math.min(3*x,cy-12);A(cx,cy,cx-length*Math.sin(a),cy-length*Math.cos(a),gold);
  W(84,142,"3 m/s →",blue,14);
});

draw("ticker-tape",({x,z,t})=>{
  R(32,54,412,58,ink,"none",3);
  const pt=n=>56+(95+2.2*12.5*x*z*z/1000)*(n/5)**2;
  for(let i=0;i<=5;i++){C(pt(i),83,i>3?4:1.8,i>3?red:bg);if(i===0||i===5)W(pt(i),126,i,dim,13)}
  const k=Math.min(5,Math.floor(t*6));
  R(pt(k)-6,19,12,31,steel,dim);L(pt(k),50,pt(k),70,gold,3);
  L(pt(4),100,pt(5),100,red,2);for(let n of [4,5])L(pt(n),94,pt(n),106,red,2);
  W(395,32,z+" ms",gold,14);
});

draw("measurement-error",({x,y})=>{
  R(43,40,3.55*x,29,steel,mint,3);
  W(227,22,"L",mint);R(36,83,405,42,steel,dim);
  for(let k=0;k<=105;k++)L(43+3.55*k,84,43+3.55*k,84+(k%10===0?24:k%5===0?16:9),dim,1);
  L(43+3.55*x,35,43+3.55*x,127,mint,1,true);
  L(43+3.55*y,78,43+3.55*y,127,gold,3);
  const end=231+53*(y-x);W(165,143,"Δ",gold);L(231,134,231,149,ink);if(Math.abs(y-x)>0.01)A(231,141,end,141,gold);
  else C(231,141,3,gold);
});

draw("terminal-velocity",({x,y,t})=>{
  const m=[1.2,.1,1,.6][x],b=[.6,.02,1,.2][x],r=18+38*Math.sqrt(b),cy=57+5*Math.sin(t*tauM);
  pathM(22,u=>[215-r*Math.cos(Math.PI*u),cy-r*.61*Math.sin(Math.PI*u)],blue,5);
  for(const k of [-1,-.5,.5,1])L(215+r*k,cy,215+7*k,cy+35,dim,1.4);
  const w=11+24*Math.sqrt(m);R(215-w/2,cy+35,w,21,steel,gold);
  for(let i=0;i<8;i++){const x0=i<4?95+i*17:278+i*13,v=25+((29*i+32*t*y)%101);L(x0,v,x0,v+11,dim,2)}
  A(378,39,378,39+12*y,mint);W(397,40,"v",mint);
});

draw("motion-sensor",({x,y,t})=>{
  const r=85+1.7*y,q=t<.5?2*t:2*(1-t);
  R(35,54,29,49,steel,blue);C(60,78,7,blue);
  R(r,31,9,96,steel,gold);A(67,61,r-3,61,dim,1.5);A(r-3,96,67,96,dim,1.5);
  for(let i=0;i<4;i++)C(70+(r-76)*q+(t<.5?-1:1)*i*7,t<.5?61:96,3-i*.5,mint);
  L(60,135,207,135,steel,3);dialM(336,112,65,y/55);W(336,133,"Δt",mint);
});

draw("reaction-time",({x,y})=>{
  const p=48+3.6*0.8*x,end=48+3.6*y,line=48+3.6*42;
  trackM(108);R(48,65,p-48,12,gold);R(p,65,end-p,12,blue);
  cartM(end,108,end>line?red:mint);
  L(line,34,line,124,red,3,true);W(line,20,"42 m",red);
  L(31,46,31,107,dim,3);R(19,23,24,40,steel);C(31,35,7,red);C(31,51,6,bg);
  W(94,138,"0.8 s",gold);W(335,138,"−5 m/s²",blue);
});

draw("chase-and-meet",({x,y})=>{
  const a=46+3.28*(16+x*x),b=46+32.8*x;
  trackM(58);trackM(130);cartM(a,58,mint);cartM(b,130,gold);
  L(a,56,a,88,mint,1,true);L(b,102,b,76,gold,1,true);
  if(y)A(b,84,a,84,blue,2);else C(a,84,7,"none",blue);
  W(20,39,"A",mint);W(20,112,"B",gold);
  for(let k=0;k<=x;k++){C(46+3.28*(16+k*k),21,2,mint);C(46+32.8*k,146,2,gold)}
});

draw("vernier-micrometer",({x,z})=>{
  R(20,20,440,52,steel,dim);const base=47+x*6.5,zero=base+z*6.5/50;
  for(let k=0;k<=57;k++){const a=47+6.5*k;L(a,71,a,k%5===0?48:60,x===k?gold:ink,1.4);if(k%10===0)W(a,36,k,ink,12)}
  const n=Math.floor((456-zero)/6.37);R(zero-6,74,Math.min(460-zero+6,355),43,bg,blue);
  for(let k=0;k<=Math.min(50,n);k++){const a=zero+k*6.37;L(a,74,a,k%5===0?97:87,k===z?gold:blue,k===z?3:1.3)}
  L(zero,67,zero,122,mint,2);W(zero,134,"0",mint,12);
  L(zero+z*6.37,53,zero+z*6.37,96,gold,2);W(zero+z*6.37,107,z,gold,12);
});

draw("inertia",({x})=>{
  const a=55+10*6*x,b=a-5*x*x;
  trackM(54);trackM(129);
  for(let k=0;k<22;k++)L(30+19*k,122,36+19*k,128,red,2);
  cartM(a,54,mint);cartM(b,129,gold);
  L(a,55,a,95,mint,1,true);L(b,81,b,99,gold,1,true);
  if(a>b)A(b,82,a,82,ink,2);
  A(a-19,18,a+36,18,mint,2);if(x<6)A(b-19,94,b-19+(6-x)*9,94,gold,2);
});

draw("newton2",({x,y,t})=>{
  trackM(113);R(177,58,86,54,steel,blue);W(220,85,"?",ink,23);
  if(x)A(263,85,263+11*x,85,mint,4);A(177,85,155,85,red,4);
  W(135,83,"2 N",red);W(286+10*x,65,x+" N",mint);
  if(y)A(220,31,220+18*y,31,gold);else C(220,31,3,gold);
  W(161,28,"a",gold);for(let k=0;k<8;k++)C(115+k*33-27*t,137,3,dim);
});

draw("incline",({x,z,y,t})=>{
  const at=rampM(x,68);W(398,46,"μ = "+z,gold);
  const n=40*Math.cos(degM(x)),p=at(0,5.5);
  A(...p,p[0],p[1]+45,red);
  A(...p,p[0]-n*Math.sin(degM(x)),p[1]-n*Math.cos(degM(x)),blue);
  A(...p,...at(-y*7,5.5),mint);dialM(394,123,50,y/6,mint);
});

draw("incline-applied-force",({x})=>{
  const at=rampM(30,50),p=at(0,6);
  A(...p,...at(x*3,6),mint);
  A(...p,...at(-29.4,6),gold);
  if(x!==9.8)A(...at(0,24),...at((9.8-x)*4,24),red);
  else C(...at(0,24),4,red);
  W(377,42,"F",mint);W(377,75,"mg sin θ",gold);W(377,108,"f",red);
});

draw("table-hanger",({x,y,t})=>{
  const d=20*y*t*t;
  R(55,57,243,16,steel,dim);L(72,73,72,143,dim,6);C(303,50,11,steel,ink);
  R(105+d,22,71,34,steel,mint);W(140+d,39,"4 kg");
  L(176+d,39,303,39,ink,2);L(314,50,314,85+d,ink,2);
  R(295,85+d,38,24,steel,gold);R(299,105+d-8*x,30,8*x,gold);
  W(377,96+d,x+" kg",gold);if(y>0)A(196+d,24,196+d+19*y,24,mint);
});

draw("rope-over-edge",({x,z})=>{
  const start=303-33*(x-z),end=33+33*z;
  R(25,42,286,23,steel);L(310,43,310,144,dim,3);
  L(start,33,314,33,mint,5);L(314,33,314,end,gold,5);C(314,33,4,ink);
  for(let i=0;i<=x-z;i++)C(start+33*i,33,3,ink);
  for(let i=1;i<=z;i++)C(314,33+33*i,3,ink);
  A(342,33,342,end,gold);W(385,(end+33)/2,z+" m",gold);W(142,98,"L = "+x+" m",mint);
});

draw("friction",({x,y,t})=>{
  trackM(109);const p=174+(x>9.8?75*t*t:0);
  R(p-31,61,62,47,steel,mint);W(p,84,"2 kg");A(p+32,81,p+32+x*9,81,mint);
  A(p-30,103,p-30-y*10,103,red);
  L(55,35,55+9.8*22,35,dim,8);L(55,35,55+22*y,35,red,5);W(325,35,"fₛ max",dim,14);
});

draw("wall-friction",({x,y,t})=>{
  R(300,15,42,129,steel,dim);
  for(let k=0;k<7;k++)L(302,35+17*k,321,17+17*k,dim);
  const h=y<0?42+45*t*t:42;R(248,h,51,45,steel,mint);W(273,h+22,"2 kg",ink,14);
  A(245-x*3,h+22,245,h+22,blue,4);A(276,h+22,276,h+55,gold);
  A(364,98,364,98-1.65*(y+19.6),red,3);W(411,96,"fₛ max",red,14);
  L(352,66,379,66,dim,2,true);
});

draw("stacked-block-friction",({x,z,y,w})=>{
  trackM(117);R(144,91,149,25,steel,blue);W(219,103,"3 kg");
  const h=13+7*x;R(184,90-h,70,h,steel,gold);W(219,90-h/2,x+" kg",ink,14);
  A(295,103,295+5*z,103,blue);
  A(220,86,220+5*w,86,w>3.92*x?red:mint);
  L(220+19.6*x,74,220+19.6*x,95,ink,2,true);W(357,48,"fₛ max",ink);
  L(334,51,220+19.6*x,73,dim,1);
});

draw("two-rope-equilibrium",({x,z,y,w})=>{
  const clip=a=>Math.min(195,79/Math.sin(degM(a)));
  for(const [a,q,s,c] of [[x,y,-1,mint],[z,w,1,gold]]){
    const v=t=>[240+s*t*Math.cos(degM(a)),98-t*Math.sin(degM(a))];
    L(240,98,...v(clip(a)),dim);C(...v(clip(a)),5,steel,ink);
    A(240,98,...v(q*1.78),c,3);W(240+s*162,110,a+"°",c);
  }
  L(240,98,240,120,ink);C(240,98,4,ink);P([[227,118],[253,118],[265,141],[215,141]],gold,2,steel,true);
  L(48,98,432,98,steel,1,true);
});

draw("conveyor-friction",({x,y,t})=>{
  R(31,94,418,29,steel,blue,15);
  for(const k of [46,434]){C(k,108,10,bg,dim);L(k,108,k+9*Math.cos(t*tauM*3),108+9*Math.sin(t*tauM*3),blue)}
  for(let i=0;i<15;i++){let a=57+(i*24+96*t)%358;L(a,99,a+11,99,mint,3)}
  const p=89+68*(x+3)*t/2;
  R(p-23,57,46,37,steel,gold);
  if(x)A(p-14,43,p-14+x*9,43,gold);A(190,138,250,138,blue);
  if(y)for(let i=0;i<Math.sqrt(y)*2;i++)C(p-21+i*8,91-Math.sin(i+9*t)**2*5,2.3,red);
});

draw("atwood",({x,t})=>{
  const d=3.5*(2*x-10)*t*t;
  C(240,46,31,steel,ink);C(240,46,5,bg,ink);
  L(240,46,240+27*Math.cos(d/31),46+27*Math.sin(d/31),dim);
  for(const [s,m,c] of [[-1,x,mint],[1,10-x,gold]]){
    const xx=240+s*31,yy=99-d*s;
    L(xx,46,xx,yy,ink);R(xx-23,yy-7,46,25,steel,c);
    W(xx,yy+6,m+" kg",c,13);if(m!==5)A(xx+39*s,yy+5,xx+39*s,yy+5+Math.sign(m-5)*20,c);
  }
});

draw("newton3",({x,y,t})=>{
  const f=[90,100,80,60][x],c=[red,blue,gold,mint][x],m=[60,80,40,75][x];
  // Accelerate only while the palms touch. At separation velocity is
  // continuous, and each skater coasts at that velocity on the ice.
  const u=t/.45,pushing=u<=1,travel=9*(pushing?u*u:2*u-1);
  trackM(127);
  for(const [d,a,kg,cc] of [[-1,y,m,c],[1,f/60,60,ink]]){
    const p=240+d*(34+a*travel),hand=pushing?240:p-d*(34+9*a);
    C(p,45,10,cc);L(p,55,p+d*9,91,cc,8);
    P([[p,62],[(p+hand)/2,70+13*Math.max(0,1-u*u)],[hand,72]],cc,5);
    for(const side of [-1,1]){
      const foot=p+d*9+side*18;
      L(p+d*9,91,foot,117,cc,5);L(foot-9,118,foot+9,118,cc,5);
      L(foot-10,124,foot+10,124,dim,2);
    }
    if(pushing){
      A(240+d*6,20,240+d*(6+f),20,cc);
      W(240+d*145,20,f+" N",cc,15);
    }
    W(240+d*178,67,kg+" kg",cc);
  }
  if(pushing)C(240,72,4,gold);
});

draw("torque-equilibrium",({x,y})=>{
  P([[215,78],[196,124],[234,124]],dim,2,steel,true);L(64,78,438,78,ink,5);
  C(215,78,6,bg,gold);
  for(const [p,s,c] of [[135,"?",violet],[215+160*x,"2 kg",gold]]){
    L(p,78,p,108,c);R(p-23,105,46,27,steel,c);W(p,118,s,c,14);
  }
  const a=Math.atan(y/7);
  pathM(16,f=>[215+45*Math.sin(a*f),73-45*Math.cos(a*f)],mint,4);
  L(215,18,215,65,dim,1,true);C(215+45*Math.sin(a),73-45*Math.cos(a),5,mint);
});

draw("force-table",({x,z})=>{
  const a=[-1,0,-.6][x],b=[0,1,.8][x];
  C(240,80,67,"none",steel);L(140,80,338,80,steel,1,true);L(240,11,240,149,steel,1,true);
  A(240,80,267.75,80,gold);A(240,80,240,43,blue);
  A(240,80,240+9.25*z*a,80+9.25*z*b,violet);
  C(240,80,6,bg,ink);
  const p=[267.75+9.25*z*a,43+9.25*z*b];
  if(Math.hypot(p[0]-240,p[1]-80)>.1)A(240,80,...p,mint);
  W(376,43,"4 N ↑",blue);W(376,79,"3 N →",gold);W(376,116,z+" N",violet);
});

draw("hookes-law",({x,y})=>{
  R(144,12,179,10,steel,dim);const d=37+y*4;
  S(200,22,200,d,8,11,mint);R(184,d,32,9,steel,ink);
  A(217,d+4,283,d+4,gold);L(286,27,286,135,dim,3);
  for(let i=0;i<=25;i++)L(286,31+4*i,286+(i%5===0?16:8),31+4*i,dim,1);
  for(let k=0;k<x;k++)R(176,d+10+7*k,48,6,gold,"none",1);
  W(116,d+12,x+" N",gold);
});

draw("apparent-weight",({x,y})=>{
  const a=[-1,2,-3,0,1][x],v=[1,-1,-1,1,1][x];
  R(157,14,151,128,steel,dim,3);R(166,22,132,112,bg);
  C(219,42,10,ink);P([[219,55],[220,88],[239,116]],ink,6);L(220,88,201,116,ink,6);
  R(186,118,66,10,mint);A(112,80,112,80-49*v,blue);W(90,80,"v",blue);
  if(a)A(352,80,352,80-17*a,gold);W(374,80,"a",gold);
  A(264,116,264,116-y*.116,mint);
});

draw("spring-series-parallel",({x,z,y})=>{
  R(95,16,287,8,steel,dim);const h=62+y*1.4;
  if(x===0){
    const split=24+(h-24)*z/(z+60);
    S(230,24,230,split,6,10,mint);S(230,split,230,h,6,10,gold);C(230,split,4,ink);
  }else if(x===1){
    S(199,24,199,h,7,10,mint);S(261,24,261,h,7,10,gold);L(188,h,272,h,ink,4);
  }else S(230,24,230,h,7,10,gold);
  R(208,h,44,24,steel,ink);W(230,h+12,"6 N",ink,14);
  W(350,75,z+" N/m",gold,15);if(x!==2)W(115,48,"60 N/m",mint,15);
});

draw("rolling-motion",({x,y,t})=>{
  const a=degM(x),d=185*Math.min(1,(1.6*t/y)**2),p=307-(185-d)*Math.cos(a),v=134-(185-d)*Math.sin(a);
  L(307,134,307-185*Math.cos(a),134-185*Math.sin(a),dim,4);
  const u=p+13*Math.sin(a),h=v-13*Math.cos(a);
  C(u,h,12,steel,mint);L(u,h,u+10*Math.cos(d/12),h+10*Math.sin(d/12),ink,2);
  W(191,143,x+"°",gold);dialM(389,108,53,Math.min(1,y/3),gold);W(389,128,"t",gold);
});

draw("lever-machine",({x,z,y,w})=>{
  const q=349,h=84,d=52;
  P([[q,h],[q-18,143],[q+18,143]],dim,2,steel,true);
  L(q-x*d,h,q+d,h,dim,2,true);
  L(q-x*d,h+w*.75,q+d,h-z*.75,ink,5);C(q,h,6,gold,bg);
  R(q+d-23,h-z*.75-29,46,28,steel,gold);W(q+d,h-z*.75-15,"360 N",gold,12);
  A(q-x*d,h+w*.75-53,q-x*d,h+w*.75-4,mint);
  L(q-x*d-13,h,q-x*d-13,h+w*.75,blue,3);
  W(86,35,"F",mint);W(397,122,"h",gold);
});

draw("pulley-system",({x,t})=>{
  const n=[2,6,3,1,4][x],mass=[240,600,480,150,360][x],v=110-44*t/n;
  R(111,14,229,10,steel,dim);
  for(let k=0;k<n;k++){
    const p=223+31*(k-(n-1)/2);
    L(p,24,p,v,mint,3);C(p,26,4,dim);C(p,v,4,ink);
  }
  L(131,v,315,v,ink,5);R(223-mass/9,v+4,2*mass/9,28,steel,gold);
  W(223,v+18,mass+" N",ink,14);A(387,37,387,37+60*t,blue);
});

draw("contact-pressure",({x,z,y})=>{
  const [a,b]=x===20?[4,5]:x===40?[4,10]:[5,10],h=118;
  R(71,h,340,11,dim);R(240-b*12,h-a*13,b*24,a*13,steel,ink);
  for(let k=0;k<b;k++)R(242-b*12+k*24,h,19,11,y>=60?red:gold);
  A(240,h-a*13-z/9-5,240,h-a*13-1,mint);
  W(240,h-27,a+" × "+b+" cm",ink);W(240,143,"p",gold);
  for(let k=0;k<3;k++)L(95+5*k,h,95+5*k,h+y/6,red,2);
});

draw("truss-bridge",({x,y,t})=>{
  const n=8,span=20*x,u=240-span/2,v=240+span/2,h=95;
  for(let k=0;k<=n;k++)L(u+span*k/n,h,u+span*k/n,h-40,dim);
  for(let k=0;k<n;k++)L(u+span*k/n,k%2?h:h-40,u+span*(k+1)/n,k%2?h-40:h,blue,2);
  L(u,h,v,h,ink,4);L(u,h-40,v,h-40,blue,3);
  L(240-span/8,h-40,240+span/8,h-40,y>1800?red:gold,6);
  for(let a of [u,v])P([[a,h],[a-12,h+22],[a+12,h+22]],dim,2,steel,true);
  A(240,15,240,51,gold,4);W(294,26,"1200 N",gold);W(240,135,x+" m");
});

draw("incline-friction-coefficient",({x,y,t})=>{
  rampM(x,75-y*56*t*t,y?gold:mint);
  W(378,45,"μₛ = ?",ink,19);
  R(342,76,70,35,steel,dim);C(377,93,9,y?gold:dim);W(378,133,"0 / 1",dim);
});

draw("collision",({x,t})=>{
  const d=t<.45?155*(.45-t)/.45:155*(t-.45)*x/.55;
  trackM(106);
  for(const [s,c] of [[-1,mint],[1,gold]]){
    const u=240+s*(23+d);cartM(u,106,c);W(u,124,"1 kg",c,13);
    if(t<.45||x>0)A(u,58,u+s*(t<.45?-41:41*x),58,c);
  }
  W(240,28,"e = "+x);
});

draw("momentum-cons",({x,z,y,t})=>{
  const p=t<.4?228-(.4-t)*65*z:228+(t-.4)*65*y;
  trackM(116);cartM(p,116,mint,56);cartM(Math.max(228,p)+56,116,gold,56);
  if(x)R(p-22,91-7*x,44,7*x,steel,mint);
  W(p,79-7*x,"+"+x+" kg",mint,13);W(Math.max(228,p)+56,71,"4 kg",gold);
  A(p-12,24,p-12+14*(t<.4?z:y),24,blue);
});

draw("impulse",({x,z,y,t})=>{
  const base=102;
  L(38,22,38,base,dim);L(38,base,224,base,dim);
  P([[38,base],[38+40*z,base-3.7*x],[38+80*z,base]],gold,2,steel,true);
  W(118,129,z+" s",gold);
  trackM(102,258,452);cartM(355,102);
  A(355,33,420,33,dim);if(y!==0)A(355,61,355+13*y,61,mint);
  else C(355,61,4,mint);
  W(276,33,"v₀",dim);W(276,61,"v",mint);
});

draw("collision2d",({x,t})=>{
  const a=Math.sqrt(1-x*x),d=118*(t-.4),x0=228,y0=79;
  R(37,11,406,138,"none",steel,5);
  L(49,y0,424,y0,dim,1,true);
  const p=t<.4?[x0+d,y0]:[x0+d*x*x,y0+d*x*a];
  const q=[x0+(26+Math.max(0,d)*a)*a,y0-(26+Math.max(0,d)*a)*x];
  C(...p,12,ink);C(...q,12,red);
  A(x0,y0,x0+99*a*a,y0-99*x*a,red,2);
  if(x)A(x0,y0,x0+99*x*x,y0+99*x*a,blue,2);
  L(204,79,204,79-26*x,gold,3);
});

draw("recoil",({x,y,t})=>{
  const p=182-114*y*t,u=240+34*x*t;
  L(36,111,442,111,dim,2,true);
  R(p-53,83,106,27,steel,blue);R(p-23,45,46,38,steel,violet);W(p,64,"?");
  C(u,65,13,gold);A(u-14,40,u-14+x*4,40,gold,2);
  A(p,128,p-y*74,128,blue);W(332,131,"0.5 kg",gold);
});

draw("ballistic-pendulum",({x,y,t})=>{
  const max=Math.acos(1-y/20),q=Math.sin(.5*Math.PI*Math.max(0,(t-.28)/.72)),pt=a=>[227+106*Math.sin(a),18+106*Math.cos(a)],p=pt(q*max);
  L(181,18,270,18,steel,7);L(227,18,227,125,dim,1,true);
  pathM(16,k=>pt(max*k),dim,1);L(227,18,...p,ink);C(227,18,4,ink);
  R(p[0]-17,p[1]-13,34,26,steel,mint);
  C(t<.28?62+148*t/.28:p[0]-17,p[1],4+.32*Math.sqrt(x),gold);
  const end=pt(max);L(end[0]+15,end[1],408,end[1],dim,1,true);A(398,124,398,end[1],mint,2);W(428,117,"h",mint);
  W(94,74,x+" g",gold);
});

draw("center-of-mass",({x,y})=>{
  const p=60+36*y;
  L(48,86,432,86,ink,5);
  for(let n=0;n<=10;n++)L(60+36*n,82,60+36*n,91,ink,2);
  P([[p,87],[p-18,121],[p+18,121]],gold,2,steel,true);
  for(const [u,m,c] of [[60,3,blue],[420,x,mint]]){
    R(u-26,68-4*m,52,16+4*m,steel,c);W(u,75-2*m,m+" kg",ink,13);
  }
  L(240,36,240,112,dim,1,true);W(240,138,"5 m",dim);
});

draw("force-time-profile",({x,y,t})=>{
  const d=350*[.4,.6,.8,1,.25][x],h=.75*y,v=[0,.5,.25,.5,0][x];
  L(58,22,58,128,dim);L(58,128,442,128,dim);
  P([[58,128],[58+d*v,128-h],[58+d*(1-v),128-h],[58+d,128]],mint,3,steel,true);
  L(58,128-h,434,128-h,dim,1,true);
  const q=Math.min(1,t/(v||1e-6),(1-t)/(v||1e-6));C(58+d*t,128-h*q,5,gold);
  W(35,25,"F");W(447,139,"t");W(271,144,"J = 30 N·s",mint,13);
});

draw("rocket-equation",({x,y,t})=>{
  R(50,46,119,58,bg,dim);R(53,49,113*(1-x/100),52,steel);
  R(166-113*x/100,49,113*x/100,52,gold);
  W(110,126,x+" %",gold);
  const u=227+19*y*t;R(u,58,53,36,steel,mint);P([[u+53,58],[u+80,76],[u+53,94]],mint,2,steel,true);
  for(let k=0;k<6;k++){const r=(t*2+k/6)%1;C(u-47*r,76+13*r*Math.sin(k*7),4-2*r,gold)}
  A(u,38,u+y*17,38,mint);W(375,124,"vₑ = 2 km/s",ink,14);
});

draw("multistage-rocket",({x,z,y,w,t})=>{
  const a=2*Math.log(x),b=3*Math.log(z),p=34+57*a,q=p+57*b;
  A(34,126,p,126,blue,5);A(p,126,q,126,gold,5);
  R(48,58,61,39,steel,blue);W(78,77,"I",blue);
  const u=109+130*t;R(u,58,61,39,steel,gold);W(u+30,77,"II",gold);
  P([[u+61,58],[u+92,77],[u+61,97]],gold,2,steel,true);
  L(34,107,34,137,dim);L(p,103,p,138,dim,1,true);
  W(77,30,x+"×",blue);W(u+33,30,z+"×",gold);
});

draw("water-rocket",({x,y,t})=>{
  const h=116-53*y*t*t;
  trackM(130,129,343);
  R(218,h-34,44,41,steel,mint);
  P([[218,h-34],[240,h-50],[262,h-34]],mint,2,steel,true);
  R(225,h-1-8*x,30,8*x,blue);
  for(let k=0;k<7;k++){const f=(k/7+2*t)%1;C(240+11*f*Math.cos(k),h+10+Math.min(127-h,44)*f,1.5,blue)}
  A(304,h-16,304,h-16+14*x,gold);W(358,h-10,x+" kg",gold);
  W(152,52,"F = ?",ink,17);C(146,86,9,y?mint:dim);
});

draw("crumple-zone",({x,z,y,w,t})=>{
  const d=w*115,front=408-d*(1-t)**2;
  trackM(107);R(409,25,23,83,steel,red);
  L(408-d,24,408-d,120,dim,1,true);
  R(front-15,78,15+d*(1-t)**2,22,steel,gold);
  cartM(front-49,107,blue,69);
  R(front-64,72-(x-900)/65,40,10+(x-900)/65,steel,blue);
  W(231,140,x+" kg",ink);W(361,139,z+" s",gold);
  A(408,38,408-Math.min(175,y*1.05),38,red);
});

draw("skateboard-push",({x,z,t})=>{
  trackM(120);const l=214-51*x*t,r=266+51*x*60/z*t;
  for(const [p,d,c,m] of [[l,-1,mint,60],[r,1,gold,z]]){
    cartM(p,120,c);C(p,52,9,c);L(p,64,p,94,c,6);
    L(p,71,p-21*d,68,c,5);
    A(p,29,p+d*38*x*60/m,29,c);
    W(p,139,m+" kg",c,13);
  }
  L(240,42,240,110,dim,1,true);
});

draw("work-power",({x,t})=>{
  const v=[1,1,1.5,2,2.5,3][x],a=degM([0,30,45,60,45,60][x]),p=111+72*v*t;
  trackM(115);cartM(p,115,mint,64);R(p-30,69,58,25,steel,mint);
  L(p+25,82,p+25+72*Math.cos(a),82,dim,2,true);
  if(a)L(p+25+72*Math.cos(a),82,p+25+72*Math.cos(a),82-72*Math.sin(a),dim,1.5,true);
  A(p+25,82,p+25+72*Math.cos(a),82-72*Math.sin(a),gold);
  // Both force vectors use 3.6 board units per newton. At constant
  // velocity the resistance cancels exactly the horizontal projection.
  A(p-30,88,p-30-72*Math.cos(a),88,red);
  W(p-30-36*Math.cos(a),70,"f",red,16);
  W(p+52+72*Math.cos(a),82-72*Math.sin(a),"20 N",gold,14);
  A(p,137,p+32*v,137,blue);W(46,137,v+" m/s",blue,14);
});

draw("work-energy",({x,y})=>{
  trackM(112);
  const a=87+37*x,f=16-2*x;cartM(a,112);
  for(let u=0;u<=8;u++)C(87+37*u,130,3,u===x?mint:dim);
  if(f)A(a+24,95,a+24+7*f,95,gold);A(a-24,95,a-66,95,red);
  R(87,30,300,18,steel);R(87,30,10*y,18,mint);
  W(53,39,"K",mint);W(239,65,"← 6 N",red,14);
});

draw("energy-track",({x,y,t})=>{
  const start=133-x*22,peak=67,limit=133-22*(x-.5);
  P([[46,start],[184,133],[249,133],[373,peak],[430,peak]],ink,3);
  L(185,134,249,134,red,7);
  const q=Math.min(1,(133-limit)/66);C(249+124*q,127-66*q,7,y<0?red:mint);
  C(46,start-6,7,blue);
  L(37,133,37,start,gold,2);W(101,start-6,x+" m",gold,14);
  W(414,46,"3 m",ink,14);W(216,113,"−9.8 J",red,13);
  if(y>0)A(376,59,376+y*2,59,mint);
});

draw("potential",({x,z,y,t})=>{
  const top=130-(.8-z)*87,h=122-9*y;
  R(112,130,256,12,steel);
  S(164,129,164,top,4+x/98,15,blue);
  C(164,top-9,9,mint);
  L(114,top,216,top,dim,1,true);W(88,top,"x",ink);
  const k=4*t*(1-t);
  C(310,122-9*y*k,8,mint);
  L(252,h-9,372,h-9,gold,2,true);A(367,122,367,h-8,gold,2);W(396,82,"h",gold);
  W(180,25,x+" N/m",blue,14);
});

draw("conservative",({x,y,t})=>{
  const d=23*Math.sqrt(x*x/8-1),p=[185-d,92-d];
  L(162,115,208,69,steel,2,true);
  P([[162,115],p,[208,69]],gold,3);
  C(162,115,7,ink);C(208,69,7,ink);C(...p,5,mint);
  W(103,137,x+" m",gold);W(297,92,"2 m");
  L(260,69,260,115,dim);L(211,69,265,69,dim,1,true);L(162,115,265,115,dim,1,true);
  dialM(399,110,47,y/82,mint);W(399,133,"W",mint);
});

draw("work-angle",({x,y,t})=>{
  const u=215+40*t,a=degM(x);
  trackM(127);R(u-25,88,50,38,steel,ink);
  A(u,105,u+91*Math.cos(a),105-91*Math.sin(a),gold);
  L(u+91*Math.cos(a),105-91*Math.sin(a),u+91*Math.cos(a),105,dim,1,true);
  if(y)A(u,113,u+91*Math.cos(a),113,y>0?mint:red);
  A(102,145,368,145,blue,2);
  W(79,45,x+"°",gold);W(382,84,"d = 3 m",blue,14);
});

draw("power-lab",({x,t})=>{
  const e=[60,90,50,80,120][x],n=[8,3,10,4,6][x],s=[4,2,5,2,8][x],k=Math.max(0,1-8*t/s),v=118-85*(1-k);
  L(57,17,57,139,dim,4);L(259,17,259,139,dim,4);
  L(53,v,263,v,mint,5);
  for(let c=0;c<n;c++)R(67+18*c,v-e*.18-2,16,e*.18,steel,gold,2);
  dialM(369,103,63,1-k,blue);W(369,127,"T = "+s+" s",blue);
});

draw("friction-thermal",({x,y,t})=>{
  const p=61+38*x;
  trackM(108);cartM(p,108,gold);
  for(let k=0;k<=9;k++){C(61+38*k,126,3,k===x?gold:dim);W(61+38*k,142,k,dim,12)}
  R(62,32,338,15,steel);if(y>0)R(62,32,338*y/9.8,15,red);
  W(33,40,"Q",red);
  L(p,72,p,54,gold,2,true);
});

draw("energy-forms",({x,z,y,w,t})=>{
  const power=x/100,loss=w/75,out=y/75;
  L(39,79,197,79,gold,power);
  P([[215,78],[300,42],[419,42]],mint,out);
  P([[215,83],[300,117],[419,117]],red,loss);
  R(174,48,70,63,steel,ink);
  C(209,73,14,gold);L(202,96,216,96,dim,4);
  W(102,49,x+" J",gold);W(209,131,z+" %");
  for(let k=0;k<4;k++)C(307+((k*28+112*t)%112),42,2.6,ink);
  for(let k=0;k<4;k++){const u=317+k*28;wave(u,u+17,129,4,1,t*tauM,red,2)}
});

draw("simple-machine-efficiency",({x,y})=>{
  const top=120-21*y;
  R(98,16,172,12,steel);C(190,47,18,steel,ink);
  L(172,47,172,116,mint);L(208,47,208,top+13,gold);
  R(188,top+13,40,18,steel,gold);
  L(229,70,319,70,dim,2,true);W(352,70,"3 m",ink);
  L(289,18,289,129,dim);for(let k=0;k<=4;k++)L(289,133-21*k,301,133-21*k,ink);
  R(395,33,16,101,steel);if(x)R(395,134-4*x,16,4*x,red);W(398,19,x+" %",red,13);
});

draw("hydroelectric-power",({x,z,t})=>{
  const top=112-1.5*z;
  R(37,top,116,128-top,steel);L(37,top,153,top,blue,4);R(150,top+6,14,128-top,dim);
  P([[121,top+4],[189,top+4],[269,116],[359,116]],blue,2+2*x);
  const q=3*x*t;
  C(295,103,29,bg,mint);
  for(let i=0;i<6;i++){const a=i*Math.PI/3+q*tauM;L(295,103,295+26*Math.cos(a),103+26*Math.sin(a),mint,3)}
  W(94,top-11,z+" m",ink,14);W(310,39,x+" m³/s",blue);A(346,100,411,100,gold);
});

draw("wind-turbine",({x,t})=>{
  const r=3.6*[8,16,12,10,6][x],v=[12,6,10,8,14][x];
  L(295,75,295,144,dim,8);C(295,75,r,"none",steel);
  for(let i=0;i<3;i++){
    const a=tauM*(i/3+t*v*.25);
    A(295,75,295+r*Math.cos(a),75+r*Math.sin(a),mint,6);
  }
  C(295,75,9,ink);
  for(let i=0;i<4;i++){const u=34+(29*i+40*t*v)%94;A(u,31+i*27,u+6*v,31+i*27,blue,2)}
  W(105,141,v+" m/s",blue,14);
});

draw("loop-track",({x,y,t})=>{
  const cx=270,r=39,base=134,h=base-x*r/.4;
  P([[58,h],[153,base],[439,base]],dim,4);
  C(cx,base-r,r,"none",dim,4);C(58,h-5,6,blue);
  const limit=y<0?Math.acos((2-2*x/.4)/3):Math.PI,pt=a=>[cx+33*Math.sin(a),base-r+33*Math.cos(a)];
  pathM(30,q=>pt(limit*q),y<0?red:mint,2);
  C(...pt(limit),6,y<0?red:mint);
  if(y>0)A(cx,base-2*r+15,cx,base-2*r+15+8*y,mint);
  W(120,30,x+" m",blue);W(368,65,"R = 0.4 m",ink,14);
});

draw("circular",({x})=>{
  const a=degM(x),dx=Math.cos(a),dy=Math.sin(a);
  C(128,80,46,"none",steel,3);
  pathM(32,q=>[128+46*Math.sin(q*a),80+46*Math.cos(q*a)],blue,2);
  C(128+46*dy,80+46*dx,6,ink);
  A(128,126,162,126,gold);A(128+46*dy,80+46*dx,128+46*dy+34*dx,80+46*dx-34*dy,mint);
  A(344,80,400,80,gold);A(344,80,344+56*dx,80-56*dy,mint);
  if(x!==0&&x!==360)A(400,80,344+56*dx,80-56*dy,red,2);
  W(227,77,x+"°",ink);
});

draw("centripetal",({x,z,t})=>{
  const a=2*t*z,r=175*x,u=212+r*Math.cos(a),v=51+.21*r*Math.sin(a);
  pathM(42,q=>[212+r*Math.cos(q*tauM),51+.21*r*Math.sin(q*tauM)],steel,2);
  R(204,52,16,41,steel,dim);L(u,v,212,51,ink);L(212,93,212,109,ink);
  C(u,v,8,mint);
  const weight=18+4*x*z*z;R(212-weight/2,109,weight,27,steel,gold);
  W(398,66,z+" rad/s",mint,14);W(385,118,"mg",gold,14);
});

draw("angular-momentum",({x,y,t})=>{
  const r=19*x,a=.85*t*y;
  C(210,80,58,"none",steel);C(210,80,r,"none",dim);C(210,80,4,gold);
  L(210,80,210+r*Math.cos(a),80+r*Math.sin(a),ink);
  for(let i=0;i<=5;i++){const q=a-i*y*.003;C(210+r*Math.cos(q),80+r*Math.sin(q),5-i*.65,mint)}
  W(88,77,x+" m",gold);W(376,111,"ω",blue);
  dialM(376,88,48,Math.sqrt(y/72),blue);
});

draw("rotation",({x,z,y,w,t})=>{
  const a=t*t*w;
  C(145,80,53,steel,dim);C(145,80,8,bg,ink);
  for(let k=0;k<6;k++){let q=a+k*Math.PI/3;L(145+13*Math.cos(q),80+13*Math.sin(q),145+48*Math.cos(q),80+48*Math.sin(q),k===0?mint:dim,5)}
  A(198,27,198,27+7*x,gold,3);
  W(327,33,x+" N·m",gold);
  L(249,124,442,124,dim);L(249,124,249,53,dim);
  P([[249,124],[249+72*z,124-4.5*y],[249+72*z,124]],blue,2,steel,true);
  W(354,140,z+" s",blue,14);
});

draw("vertical-circle",({x,y})=>{
  const r=[1,.5,1.5,.8,2][x],v=[8,6,9,8,10][x],d=30*r;
  C(176,79,d,"none",steel);C(176,79,5,dim);L(176,79,176,79+d,ink);
  C(176,79+d,8,gold);A(186,79+d,186+8*v,79+d,blue);
  // Use one scale for the two forces in the free-body diagram.
  const k=6.1;
  A(353,128,353,128-k*y,mint,3);A(353,128,353,128+k*.2*9.8,gold,3);
  C(353,128,4,ink);W(328,66,"T",mint);W(386,137,"mg",gold);
  W(68,67,r+" m");W(68,95,v+" m/s",blue);
});

draw("banked-curve",({x,y})=>{
  const a=degM(x),pt=(s,n)=>[208+s*Math.cos(a)-n*Math.sin(a),104-s*Math.sin(a)-n*Math.cos(a)];
  P([[62,131],pt(-30,0),pt(138,0),[378,131]],dim,2,steel,true);
  P([pt(-27,6),pt(-18,26),pt(17,26),pt(27,6)],blue,2,bg,true);
  for(const k of [-17,17])C(...pt(k,6),5,bg,ink);
  A(...pt(0,17),...pt(0,87),mint);const s=Math.sign(Math.tan(a)-.5);
  A(...pt(0,4),...pt(22*s*y,4),red);
  W(414,70,x+"°",ink);W(90,43,"N",mint);W(408,106,"f",red);
});

draw("rotation-dynamics",({x,y,t})=>{
  const a=tauM*Math.min(1,(2.65*t/y)**2);
  C(163,81,56,steel,dim);C(163,81,46,bg,ink);
  pathM(42,f=>[163+50*Math.sin(f*a),81-50*Math.cos(f*a)],mint,3);
  A(163,81,163+43*Math.sin(a),81-43*Math.cos(a),mint);
  C(163,81,6,dim);A(163,22,163+7*x,22,gold);
  dialM(350,102,58,Math.min(1,t*2.65/y),blue);W(350,125,"t",blue);
});

draw("cavendish-balance",({x,y})=>{
  // The torsion arm moves by microradians. Only the optical readout
  // magnifies the turn. Magnifying the arm would push it into the masses.
  const d=[.2,.3,.4,.4,.5,.6][x]*88,r=3+Math.sqrt([10,20,30,40,60,80][x])*1.95,a=y*1e-6;
  for(const s of [-1,1]){
    const p=159+102*s;
    L(p,80,p,80-s*d,dim,1.5,true);
    C(p,80-s*d,r,steel,dim);
    C(p-r*.26,80-s*d-r*.28,r*.18,dim);
    L(159,80,159+s*102*Math.cos(a),80-s*102*Math.sin(a),mint,3);
    C(159+s*102*Math.cos(a),80-s*102*Math.sin(a),6,mint);
  }
  C(159,80,7,ink);R(148,74,22,5,blue,ink,1);
  R(304,12,163,136,bg,steel,10);
  W(386,32,"θ · μrad",ink,17);
  const sx=322+126*y/270;
  for(let j=0;j<=9;j++)L(322+j*14,55,322+j*14,55+(j%3?6:11),dim,1.6);
  L(321,69,449,69,steel,4);L(385,119,322,70,dim,1,true);
  L(385,119,sx,70,red,2);C(sx,69,5,red);C(sx,69,2,ink);
  R(370,118,30,6,blue,dim,1);L(317,123,369,123,red,2);
  W(387,138,"放大讀值",dim,14);
});

draw("kepler-orbits",({x,z,t})=>{
  const a=32*x,b=a*Math.sqrt(1-z*z),cx=203,focus=cx-a*z;
  let e=t*tauM;
  for(let j=0;j<9;j++)e-=(e-z*Math.sin(e)-tauM*t)/(1-z*Math.cos(e));
  const pt=q=>[cx-a*Math.cos(q),80-b*Math.sin(q)];
  pathM(64,k=>pt(tauM*k),dim,2);L(cx-a,80,cx+a,80,steel,1,true);
  C(focus,80,6,gold);C(...pt(e),5,mint);
  L(346,35,346+32*x,35,blue,4);W(375,56,"a = "+x+" AU",blue,14);
  W(375,103,"e = "+z,ink);
});

draw("satellite-orbit",({x})=>{
  const r=[7000,8000,10000,20000,42000][x],v=[10,7,8,4,3][x],p=80+r*.0078;
  C(80,92,6371*.0078-1,steel,blue);
  for(const a of [20,38])pathM(30,f=>[80+a*Math.sin(f*tauM),92+48*Math.cos(f*tauM)],blue,1);
  pathM(32,f=>[80+48*Math.sin(f*tauM),92+14*Math.cos(f*tauM)],blue,1);
  // Keep the solar wings tangent to the limb. Even the lowest sample
  // leaves a visible gap between the bus and Earth's surface.
  L(80,92,p,92,dim,1.6,true);C(80,92,3,ink);
  for(const sign of [-1,1]){
    L(p,92,p,92+sign*15,ink);
    R(p-4,86+sign*16,8,12,steel,blue,1);
    L(p-3,92+sign*16,p+3,92+sign*16,blue,1);
  }
  R(p-3,86,6,12,gold,"none",1);
  A(p+12,92,p+12,92-6*v,mint,3);
  W(301,137,r+" km",ink);W(301,27,v+" km/s",mint);
});

draw("conical-pendulum",({x,y,t})=>{
  const a=degM(y),r=103*Math.sin(a),h=103*Math.cos(a),v=t*2*x;
  R(177,17,126,9,steel,dim);L(240,25,240,129,dim,1,true);
  if(r>0)pathM(40,f=>[240+r*Math.sin(tauM*f),25+h+.16*r*Math.cos(tauM*f)],steel,2);
  const p=[240+r*Math.sin(v),25+h+.16*r*Math.cos(v)];
  L(240,25,...p,ink);C(...p,8,mint);C(240,25,4,gold);
  W(88,65,"L = 0.8 m",dim,14);W(389,120,x+" rad/s",gold,14);
});

})(window.ProbeLab.art.tools);
