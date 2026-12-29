(function (art) {
  "use strict";
  const { mint, gold, blue, red, violet, ink, dim, steel, bg, L, A, C, R, P, W, S, wave, draw } = art;
// Oscillators and thermal experiments
const tau=2*Math.PI, rad=a=>a*Math.PI/180;
const curve=(n,fn,c=mint,d=2)=>P(Array.from({length:n+1},(_,i)=>fn(i/n)),c,d);
function clockAt(cx,cy,r,t){
  C(cx,cy,r,steel,dim); C(cx,cy,r-4,bg);
  for(let k=0;k<12;k++)C(cx+(r-9)*Math.cos(k*tau/12),cy+(r-9)*Math.sin(k*tau/12),1.4,dim);
  A(cx,cy,cx+(r-10)*Math.sin(tau*t),cy-(r-10)*Math.cos(tau*t),gold,2);C(cx,cy,3,mint);
}
function bath(a,b,w,h,level,color=blue){
  R(a,b+h-level,w,level,steel,"none",1);L(a,b+h-level,a+w,b+h-level,color);
  P([[a,b],[a,b+h],[a+w,b+h],[a+w,b]],dim,3);
}
function thermometer(a,T,c=red){
  R(a-6,19,12,108,bg,dim,6);C(a,129,10,bg,dim);C(a,129,7,c);
  L(a,128,a,127-T,c,5);for(let i=0;i<=5;i++)L(a+8,124-i*20,a+16,124-i*20,dim,1);
}
draw("spring",({x,y,t})=>{
  const c=230+54*Math.cos(tau*t*2);
  L(28,26,28,121,dim,6);L(26,120,345,120,dim,3);
  S(30,86,c-35,86,10,10,blue);R(c-35,64,70,40,steel,mint);
  for(let h of [-20,20])C(c+h,112,8,bg,dim);
  W(c,84,"?",ink,20);
  for(let k=0;k<2*x;k++)R(c-22,57-7*k,44,6,gold,"none",1);
  clockAt(400,78,44,t*2);
  W(93,43,"20 N/m",blue,14);
  L(176,139,284,139,dim);L(176+108/(1+y),134,176+108/(1+y),144,ink);
});
draw("pendulum",({x,y,t})=>{
  const a=.31*Math.cos(tau*t),h=30+.8*x,b=123+h*Math.sin(a),v=19+h*Math.cos(a);
  L(40,16,205,16,steel,7);L(123,18,123,135,dim,1,true);
  curve(24,u=>[123+h*Math.sin(.62*u-.31),19+h*Math.cos(.62*u-.31)],steel);
  L(123,19,b,v,ink);C(b,v,10,mint);C(123,19,5,gold);
  L(222,80,450,80,dim,1,true);wave(222,450,80,28,3/y,Math.PI/2,blue);
  W(338,28,"3 s",blue,14);C(222+t*228,80+28*Math.cos(tau*t*3/y),5,gold);
});
draw("shm-energy",({x,z,y})=>{
  const b=216+x*20*z/100;
  L(26,20,26,86,dim,5);L(25,83,427,83,steel,3);L(216,18,216,86,dim,1,true);
  S(27,57,b-20,57,12,8,blue);R(b-20,36,40,42,mint);
  L(216-20*x,26,216+20*x,26,dim,1,true);
  C(216-20*x,26,4,gold);C(216+20*x,26,4,gold);A(b,16,b,34,ink);
  W(41,121,"E",ink);R(65,112,352,18,steel);R(65,112,352*x*x/64,18,violet);R(65,112,352*y/640,18,gold);
  W(444,108,"K",gold,14); W(444,133,"U",violet,14);
});
draw("damped-oscillation",({x,y,t})=>{
  const b=263+18*x;
  L(88,79,88,13,dim);S(88,13,88,77+6*y*Math.sin(tau*t),9,6,blue);
  R(70,76+6*y*Math.sin(tau*t),36,18,gold);
  L(263,79,443,79,dim,1,true);
  for(let k of [-1,1]){curve(50,u=>[263+180*u,79+k*52*.72**(10*u)],dim,1);L(263,79+k*6.5,443,79+k*6.5,gold,1,true)}
  curve(145,u=>[263+180*u,79-52*.72**(10*u)*Math.cos(tau*6*u)],mint);
  L(b,18,b,139,ink,1);C(b,79-y*6.5,4,ink);
  W(182,23,"A(t)",mint);
});
draw("resonance",({x,y,t})=>{
  const p=tau*t*3,q=235+24*y*Math.cos(p),a=40+9*Math.sin(p);
  L(25,108,322,108,steel,4);
  R(a-13,51,26,56,steel,blue);S(a+13,79,q-24,79,11,9,mint);
  R(q-24,57,48,48,gold);L(235-24*y,33,235+24*y,33,dim,2);C(q,33,4,gold);
  W(178,133,x+" Hz",blue);
  wave(341,455,78,17*y,1.6,-p,gold);
});
draw("coupled-oscillators",({x,z,y,w,t})=>{
  const s=t,a=125+44*Math.cos(Math.PI*s)*Math.cos(tau*4*s),b=355-44*Math.sin(Math.PI*s)*Math.sin(tau*4*s);
  L(20,117,460,117,dim,3);
  for(const u of [20,460])L(u,47,u,117,dim,5);
  S(20,83,a-24,83,6,6,blue);S(a+24,83,b-24,83,x,9,gold);S(b+24,83,460,83,6,6,blue);
  [a,b].forEach((u,i)=>{R(u-24,71-z*8,48,28+z*8,steel,mint);C(u-14,108,7,dim);C(u+14,108,7,dim);W(u,84-z*4,i?"B":"A",ink)});
  W(240,30,x+" N/m",gold);
});
draw("physical-pendulum",({x,t})=>{
  const a=0.24*Math.cos(tau*t),v=19+80*x,q=155+v*Math.sin(a),b=29+v*Math.cos(a);
  L(60,24,245,24,dim,6);L(155,26,155,146,dim,1,true);
  L(155,29,q,b,steel,16);L(155,29,q,b,blue,2);C(q,b,15,steel,mint);C(q,b,4,ink);C(155,29,7,gold);
  W(368,33,"d",gold);R(276,53,186,12,steel);R(276,53,186*x/1.5,12,gold);
  W(368,94,"I + md²",mint,15);R(276,112,186,12,steel);R(276,112,186*(.16+x*x)/2.41,12,mint);
});
draw("torsion-pendulum",({x,y,t})=>{
  const r=[30,16,50,20][x],m=[7,12,5,10][x],a=.8*Math.cos(2*tau*t/y);
  L(55,15,228,15,dim,4);L(142,16,142,98,ink,2);
  const b=r*Math.cos(a),h=r*Math.sin(a);
  L(142-b,100-h*.26,142+b,100+h*.26,blue,4); C(142,100,4,ink);
  C(142-b,100-h*.26,m,gold);C(142+b,100+h*.26,m,gold);
  C(350,72,r,"none",steel);L(350-b,72-h,350+b,72+h,blue,3);C(350,72,4,ink);
  C(350-b,72-h,m,gold);C(350+b,72+h,m,gold);
  W(142,138,"Σm = "+[200,500,100,400][x]+" g",gold,16);
  W(350,13,"r = "+r/2+" cm",ink,16);
  L(260,139,440,139,dim,1,true);
  wave(260,440,139,-10,2/y,Math.PI/2,mint,2);
  C(260+180*t,139-12.5*a,3.5,gold);W(457,139,"2s",dim,15);
});
draw("resonance-phase-lag",({y,t})=>{
  const a=rad(y),f=tau*t;
  C(85,80,56,"none",steel);A(85,80,85+53*Math.cos(f),80-53*Math.sin(f),gold);
  A(85,80,85+43*Math.cos(f-a),80-43*Math.sin(f-a),mint);
  W(190,33,"F",gold);W(242,33,"x",mint);
  wave(166,454,93,36,2,-f,gold);wave(166,454,93,36,2,-f+a,mint);L(166,93,454,93,dim,1,true);
});
draw("pendulum-measure-g",({x,t})=>{
  clockAt(89,78,53,t);
  W(310,28,"N = "+x,ink);
  for(let k=0;k<x;k++){
    let b=182+27*(k%10),d=66+50*Math.floor(k/10),a=.18*Math.sin(tau*t+k);
    C(b,d-16,2,dim);L(b,d-16,b+26*a,d+10,dim,1);C(b+26*a,d+10,5,gold);
  }
});
draw("spring-measure-k",({x,y})=>{
  R(112,11,179,7,steel);
  const e=26+y*8;
  S(169,18,169,e,8,10,mint);L(169,e,277,e,gold,2);R(150,e+4,38,13+x*.07,steel,blue);
  R(277,18,40,119,steel);
  for(let i=0;i<=13;i++)L(277,26+i*8,277+(i%5?10:19),26+i*8,ink,1);
  W(343,26,"0",dim);A(392,e,317,e,gold);
  W(69,83,x+" g",blue);
});
draw("buoyancy",({x,z,w,t})=>{
  const v=85+3.5*w;
  R(24,85,432,61,steel);wave(24,456,85,1,8,tau*t,blue);
  R(110,v-70,260,70,bg,gold,2);
  L(110,85,370,85,blue,1,true);
  for(let i=0;i<x;i++)R(118+41*i,v-64,35,22,blue);
  for(let i=0;i<z;i++)R(123+41*i,v-36,25,13,dim);
  A(393,85,393,v,mint);L(382,v,425,v,mint);W(426,71,"d",mint);
});
draw("spring-scale-buoyancy",({x,y})=>{
  const b=71+x*.20;
  bath(113,40,202,102,71);
  R(168,b-50,76,50,steel,gold);L(113,71,315,71,blue,1,true);
  L(206,12,206,b-50,ink);L(206,12,392,12,ink);
  R(358,17,68,100,bg,dim);
  S(392,19,392,32+y*11,8,8,gold);
  A(416,32+y*11,370,32+y*11,mint);W(392,133,"N",ink);
});
draw("bernoulli",({x,y,t})=>{
  for(let k of [-1,1])P([[20,80+k*51],[117,80+k*51],[187,80+k*17],[303,80+k*17],[372,80+k*51],[460,80+k*51]],dim,3);
  for(const j of [-1,0,1])for(let i=0;i<7;i++){
    let p=(i/7+t*x/5)%1*268;
    let a=p<110?20+p:p<150?130+3*(p-110):p<190?250+3*(p-150):370+(p-190);
    let h=Math.min(1,Math.max(0,(Math.abs(a-245)-58)/70));C(a,80+j*(9+21*h),2.4,blue);
  }
  A(38,79,38+x*13,79,ink);A(188,80,188+x*21,80,mint);
  W(244,27,"P₂",y<=0?red:mint);L(244,41,244,62,dim);
});
function pressureGauge(cx,cy,kpa,max){
  const pt=(v,r)=>[cx-r*Math.cos(Math.PI*v/max),cy-r*Math.sin(Math.PI*v/max)];
  C(cx,cy,53,steel,dim);C(cx,cy,48,bg);
  for(let j=0;j<=10;j++)L(...pt(max*j/10,45),...pt(max*j/10,j%5?39:36),dim,2);
  A(cx,cy,...pt(kpa,35),gold,2.5);C(cx,cy,4,ink);
  W(cx-35,cy+14,0,ink,14);W(cx+31,cy+14,max,ink,14);W(cx,cy+32,"kPa",dim,15);
}
draw("gas",({x,y,t})=>{
  const w=[152,304,228,182][x];
  bath(34,21,w,107,0);R(31,17,w+6,8,dim);
  for(let j=1;j<=[12,24,12,18][x];j++){
    const a=45+(w-22)*(.5+.47*Math.cos(j*2.4+t*tau)),b=76+45*Math.sin(j*1.65+t*tau);
    C(a,b,3,j%3?blue:gold);
  }
  L(34+w,78,350,78,dim,4);pressureGauge(403,78,y,200);
  W(34+w/2,145,[20,40,30,24][x]+" L · "+[300,280,360,320][x]+" K",ink,16);
});
draw("gas-laws",({x,z,t})=>{
  const p=61+27*x;
  R(52,31,p-52,94,steel);L(52,30,363,30,dim,4);L(52,125,363,125,dim,4);
  R(p,28,12,99,dim);L(p+12,78,361,78,dim,6);
  for(let j=0;j<20;j++)C(63+(p-74)*(.5+.48*Math.sin(4*j+tau*t)),78+37*Math.cos(j*1.49+tau*t),3,z>300?gold:blue);
  thermometer(413,(z-200)/2.5,z>300?red:blue);
});
draw("heat",({x,y,t})=>{
  const h=27+.44*x;
  bath(108,30,160,108,h,gold);P([[268,48],[310,48],[310,92],[268,92]],dim,5);
  for(let i=0;i<3;i++)S(146+i*41,125-h,146+i*41,108-h,3,1+Math.cos(tau*t),gold);
  thermometer(377,100*(y-20)/40,gold);W(57,80,x+" g",blue);
});
draw("thermo1",({x})=>{
  const q=[90,-20,10,-50,40][x],w=[30,20,70,-20,-10][x],b=258+w*.7;
  R(161,34,b-161,92,steel);R(b,34,12,92,dim);W(211,80,"U",ink);
  L(154,33,324,33,dim,4);L(154,128,324,128,dim,4);
  A(q>0?134-Math.abs(q):134,80,q>0?134:134-Math.abs(q),80,red,4);W(94,50,"Q",red);
  A(w>0?341:341+Math.abs(w),80,w>0?341+Math.abs(w):341,80,gold,4);W(375,50,"W",gold);
});
draw("hydrostatic-pressure",({x,y,t})=>{
  bath(31,15,295,130,113);
  const h=32+9*x;
  L(164,17,164,h,ink);C(164,h,13,bg,mint);C(164,h,6,blue);
  for(let i=0;i<11;i++)L(38,32+9*i,38+(i%5?9:20),32+9*i,blue,1);
  for(let j=0;j<5;j++)C(245+19*Math.sin(j),130-80*((t+j/5)%1),2,"none",blue,1);
  thermometer(396,y*.75,mint);W(447,78,"p",mint);
});
draw("phase-change",({x,z,y,t})=>{
  bath(145,30,190,89,66);
  const s=54*Math.sqrt(y/100);
  for(let i=0;i<3;i++)R(178+55*i-s/2,52-s*.14,s,s,blue,ink);
  wave(152,325,131,5,10,0,red,2+x/100);
  clockAt(71,74,39,z/240);
  for(let i=0;i<3;i++)A(381+26*i,128,381+26*i,128-x*.35,red,2);
});
draw("heat-transfer",({x,z,y,t})=>{
  const b=177+43*x,c=b+43*z;
  R(177,20,b-177,120,steel,red);R(b,20,c-b,120,bg,blue);
  for(let k=1;k<7;k++)L(b,18+17*k,c,26+17*k,steel);
  for(let i=0;i<3;i++)A(80,42+38*i,444,42+38*i,gold,1+y/70);
  W(46,80,"+20 K",red,13);
});
draw("thermal-expansion",({x,y})=>{
  const g=Math.max(0,y*5);
  for(const k of [-1,1]){
    const b=k===1?240+g:30;
    R(b,55,210-g,39,steel,dim);R(k===1?408:39,95,36,46,steel);
    A(240+k*119,34,240+k*(116-2*x),34,gold);
  }
  if(y<=0) L(240,48,240,101,red,5);
  W(240,123,"ΔL",y<=0?red:gold);
});
draw("viscosity-reynolds",({x,z,w,t})=>{
  R(20,37,440,86,steel,blue);
  for(let k=0;k<4;k++){
    const h=53+k*18;
    curve(60,s=>[26+428*s,h+Math.min(7,w/1300)*s*Math.sin(30*s+tau*t+k)],dim,1);
    A(50,h,50+x*(k===0||k===3?22:46),h,blue,2);
  }
  wave(198,451,80,Math.min(25,Math.max(0,(w-2000)/110)),6,-tau*t,gold,3);
  W(241,21,"Ø 1 mm",ink);
});
draw("continuity-hydraulic",({x,z,y,w})=>{
  const a=329-4*x,b=329+4*x,h=100-w*14;
  P([[82,32],[82,132],[b,132],[b,12],[a,12],[a,110],[132,110],[132,32]],dim,3);
  P([[83,87],[131,87],[131,111],[a+1,111],[a+1,h],[b-1,h],[b-1,131],[83,131]],steel,1,steel,true);
  R(80,79,54,9,blue);R(a-2,h-6,b-a+4,9,mint);A(107,79-z*.38,107,75,gold);
  A(329,h-9,329,Math.max(12,h-9-y*.03),mint); W(208,42,"p",blue);
});
draw("heat-engine-principle",({x,y})=>{
  const d=[4,2,6,5][x]*20,load=[8,7,9,12][x];
  bath(225-d/2,40,d,96,65);
  R(220-d/2,59,d+10,13,gold); L(225,59,225,28,dim,9);
  A(225,55-3.6*load,225,55,red);
  W(80,51,d/20+" cm²",ink,18);W(80,86,load+" N",red,18);
  for(let i=0;i<3;i++)A(225+(i-1)*d*.33,112,225+(i-1)*d*.33,74,mint);
  L(225+d/2,104,340,104,dim,4);pressureGauge(385,85,y,50);
});
draw("density-lab",({x})=>{
  const a=[40,35,30,56][x],b=[60,75,54,72][x];
  [a,b].forEach((q,i)=>{
    const u=99+191*i;
    bath(u,12,92,128,1.5*q);
    for(let j=0;j<=8;j++)L(u+1,140-j*15,u+12,140-j*15,dim,1);
    const edge=i?u+92:u;
    L(edge,140-1.5*q,edge+(i?17:-17),140-1.5*q,blue,2);
    W(edge+(i?48:-48),140-1.5*q,q+" mL",blue,16);
    if(i)C(u+50,113,Math.sqrt(b-a)*3.6,dim,gold);
  });
  A(216,80,270,80,ink);
});
draw("atmospheric-pressure",({x,y})=>{
  const r=11*Math.sqrt(x);
  C(240,80,r,steel,blue);L(240,80-r,240,80+r,ink,5);
  for(const k of [-1,1]){
    L(240+k*r,80,240+k*79,80,dim,7);
    A(240+k*79,80,240+k*(94+y*.5),80,gold);
    for(const d of [-1,1])A(240+k*(r+25),80+d*r*.5,240+k*r*.92,80+d*r*.5,mint,2);
  }
});
draw("surface-tension",({x,y})=>{
  bath(80,78,320,65,32);
  [x,.6].forEach((r,i)=>{
    const u=173+134*i,h=111-1.25*144/9.8/r;
    for(const k of [-1,1])L(u+18*r*k,14,u+18*r*k,129,ink);
    R(u-17*r,h,34*r,111-h,steel);
    curve(24,s=>[u+18*r*(2*s-1),h-4*(2*s-1)**2],mint);
    A(u+37,111,u+37,h,gold,2);
  });
  W(384,52,"0.6 mm",dim,13);
});
draw("calorimetry-mixing",({x,z,y})=>{
  bath(60,20,83,113,x/4,red);bath(180,20,83,113,(500-x)/4,blue);
  R(61,133-x/4,81,x/4,z>=60?red:gold);
  A(278,76,325,76,ink);bath(341,22,79,111,89,gold);
  thermometer(390,1.3*y,gold);W(161,54,"+",ink,18);
});
draw("u-tube-manometer",({x,y})=>{
  const h=Math.min(42,1.2*y);
  P([[140,38],[140,133],[340,133],[340,38]],steel,32);
  P([[140,80+h],[140,132],[340,132],[340,80-h]],blue,18);
  L(83,80,403,80,dim,1,true);A(140,16,140,62+h*.72,red);
  L(322,38,358,38,gold,3);
  if(y>=35)P([[340,38],[366,38],[379,58]],blue,5);
});
draw("metal-specific-heat",({x,y,t})=>{
  bath(124,20,180,115,40+x*.24);
  R(185,102,58,31,red,gold);W(214,117,"?",ink);
  for(let i=0;i<5;i++)C(168+22*i,100-28*((t+i/5)%1),2,gold);
  thermometer(374,y*1.5);
});
draw("heat-conduction",({x,z,y})=>{
  const a=111+5*x,b=a+5*z,h=29+95*x/(x+4*z);
  R(111,70,a-111,34,red);R(a,70,b-a,34,blue);
  P([[111,29],[a,h],[b,124]],gold,3);
  C(a,h,5,ink);L(a,18,a,144,dim,1,true); A(27,85,103,85,gold,2+y/3);
  W(62,46,"Δ80 K",red,15);
});
draw("newton-cooling",({x,y,t})=>{
  bath(92,44,118,83,64,y>45?red:gold);P([[211,53],[249,53],[249,98],[211,98]],dim,6);
  for(let i=0;i<3;i++)S(118+31*i,58,118+31*i,54-(y-22)*.6,4,2+Math.sin(tau*t),dim);
  thermometer(295,y); L(266,82,316,82,gold,2,true);
  clockAt(393,81,41,x/30);
});
draw("four-stroke-engine",({x,z,t})=>{
  const theta=tau*t*2,h=55-18*Math.cos(theta),q=91+20*Math.sin(theta);
  R(60,13,62,67,bg,dim);
  R(63,16,56,h-16,t<.25?gold:steel);
  R(59,h-5,65,10,blue);C(91,117,24,bg,dim);L(91,h,q,117-20*Math.cos(theta),ink,4);
  C(q,117-20*Math.cos(theta),4,gold);
  for(let j=0;j<4;j++)R(179+j*67,60,58,29,j===Math.floor(4*t)?mint:steel);
  W(310,31,x+" rpm",ink);A(178,118,178+1.4*z,118,gold);
});
draw("brownian-diffusion",({x,y,t})=>{
  const r=[1,.5,2,1.5][x],q=4*y;
  R(22,13,206,115,bg,dim);
  const path=i=>[98+q*(i*.33+Math.sin(i*1.9)),90+q*(Math.cos(i*2)+Math.cos(i*.52)-2)*.95];
  P(Array.from({length:15},(_,i)=>path(i)),blue,2);
  C(...path(0),4,gold);C(...path(14),6*r+2,mint);
  for(let i=0;i<22;i++)C(36+(i*77%176)+8*Math.cos(tau*t+i),32+(i*53%83)+7*Math.sin(tau*t*2+i),2,dim);
  W(125,144,r+" μm · "+[12,4,10,24][x]+" s",ink,16);
  // A single path is not an RMS measurement. Plot a symmetric sample of
  // projected displacements, normalized to the measured second moment.
  const offsets=[.08,.17,.26,.34,.42,.54,.61,.77,.91,1.05,1.21,1.42,1.64,1.87];
  const scale=16*y/Math.sqrt(offsets.reduce((a,b)=>a+b*b,0)/offsets.length);
  R(247,13,211,115,bg,dim);
  R(352-16*y,15,32*y,111,steel,"none",0);
  L(352,15,352,126,gold,1.5,true);
  for(const [i,d] of offsets.entries())for(const s of [-1,1]){
    C(352+s*scale*d,27+((17*i+21*s+25)%83),3.5,mint);
  }
  for(const s of [-1,1])L(352+s*16*y,130,352+s*16*y,146,mint,2);
  W(352,143,"±σ",mint,16);
});

// Acoustic and seismic fields
draw("wave-types",({x,y})=>{
  L(39,80,441,80,dim,1,true);wave(40,440,80,-49,1,0,blue,3);
  const b=40+100*x;
  L(b,80,b,80-y*49/3,gold,2);C(b,80-y*49/3,7,gold);
  A(344,21,422,21,mint);
});
draw("superposition",({x,z,y,t})=>{
  const p=tau*t,a=rad(z);
  wave(20,212,43,16,2,-p,blue); wave(20,212,109,3.2*x,2,-p+a,gold);
  W(236,78,"=",ink,20);
  wave(270,459,78,4*y,2,-p+Math.atan2(x*Math.sin(a),5+x*Math.cos(a)),mint,3);
});
function stringMode(l,n,t){
  L(36,80,36+l,80,dim,1,true);
  for(const s of [-1,1])wave(36,36+l,80,34*s,n/2,0,steel);
  wave(36,36+l,80,34*Math.cos(tau*t),n/2,0,mint,3);
  for(let i=0;i<=n;i++)C(36+i*l/n,80,4,gold);
}
draw("standing-wave",({x,t})=>{
  const d=[1.2,.8,1.5,1][x]*268,m=[3,1,5,2][x];
  stringMode(d,m,t);
  for(let a of [36,36+d])L(a,27,a,132,dim,5);
  W(36+d/2,18,(d/268).toFixed(1)+" m",ink,16);
  for(let j=0;j<m;j++){
    const a=36+d*j/m,b=36+d*(j+1)/m;
    L(a,126,b,126,blue,1.5);L(a,121,a,131,blue,2);L(b,121,b,131,blue,2);
    W((a+b)/2,144,"λ/2",blue,15);
  }
});
draw("doppler",({x,y,t})=>{
  const r=x/y;
  for(let k=1;k<=4;k++){
    const h=(k+t)*12;
    C(121-h*(1-r),80,h,"none",blue,1.5);
  }
  R(106,65,31,30,steel,dim);
  wave(214,410,80,20,y/125,-tau*t,mint,2);
  R(421,48,20,48,steel,gold,9);L(431,96,431,124,gold,3);
});
draw("beats",({x,y,t})=>{
  L(28,80,452,80,steel,1,true);
  for(let k of [-1,1])curve(100,s=>[28+s*424,80+46*k*Math.cos(y*Math.PI*s/2)],dim,1);
  curve(220,s=>[28+s*424,80+46*Math.cos(y*Math.PI*s/2)*Math.cos(24*tau*s-tau*t)],mint,1.5);
  W(240,20,x+" Hz",gold,13);
});
draw("resonance-tube",({x,t})=>{
  const b=81,l=4.3*[40,60,80,25,40,50][x];
  for(let i of [-1,1])L(b,80+i*44,b+l,80+i*44,dim,5);
  if(x>2)L(b,36,b,124,dim,7);
  for(let j of [1,-1])wave(b,b+l,80,j*31,x<3?.5:.25,x<3?Math.PI/2:0,steel,2);
  wave(b,b+l,80,31*Math.cos(tau*t),x<3?.5:.25,x<3?Math.PI/2:0,mint,3);
  C(x<3?b+l/2:b,80,4,gold);
});
draw("reflection-boundary",({x,y})=>{
  const sequence=["FF","OF","FOO","OO","FOF"][x],step=446/(sequence.length+1);
  let sign=1;
  for(let i=0;i<=sequence.length;i++){
    const a=240+step*(i-sequence.length/2)-42;
    L(a,80,a+84,80,steel);
    curve(28,s=>[a+84*s,80-Math.abs(y)*8*sign*Math.sin(Math.PI*s)**6],sign>0?mint:red);
    W(a+42,142,(sign>0?"+":"−")+Math.abs(y)+" cm",sign>0?mint:red,16);
    if(i<sequence.length){
      const cx=a+42+step/2;
      W(cx,29,sequence[i],gold,17);A(cx-10,80,cx+10,80,gold,2);
      if(sequence[i]==="F")sign*=-1;
    }
  }
});
function soundSource(x,y){
  P([[x-9,y-4],[x,y-4],[x+8,y-10],[x+8,y+10],[x,y+4],[x-9,y+4]],blue,2,steel,true);
}
draw("sound-intensity",({x,z,t})=>{
  for(let i=0;i<x;i++)soundSource(48,80+26*(i-(x-1)/2));
  for(let j=0;j<4;j++)curve(20,s=>[77+(j+t)*23*Math.cos(1.2*s-.6),80+(j+t)*23*Math.sin(1.2*s-.6)],mint,1.5);
  const b=90+22*z;
  C(b,73,11,steel,gold);L(b,84,b,117,dim,5);L(83,135,b,135,dim,1,true);
  W((b+83)/2,117,z+" m",ink,13);
});
draw("air-column-resonance",({x,y,t})=>{
  // The new fork has a wavelength of 100 cm. The sign at the open end
  // reverses across the second mode, so indicate the full displacement.
  const b=54+4.5*x;
  P([[54,39],[422,39],[422,121],[54,121]],dim,3);
  R(b,41,420-b,78,blue,"none",0);
  for(const sign of [-1,1])wave(54,b,80,33*sign,x/100,Math.PI-Math.PI*x/50,dim,1.2);
  wave(54,b,80,33*Math.cos(tau*t),x/100,Math.PI-Math.PI*x/50,mint,3);
  L(54,36,54,124,gold,1,true);
  for(const sign of [-1,1])C(54,80+sign*33*y,4,gold);
  L(54,139,b,139,dim);W(124,20,x+" cm",ink,16);W(353,20,"340 Hz",blue,16);
});
draw("string-wave-speed",({x,z,y,t})=>{
  L(31,34,31,126,dim,6);L(34,80,367,80,dim,1,true);
  wave(33,364,80,26,128/y,-tau*t,blue,1+Math.sqrt(x)*1.6);
  A(369,80,378+.82*z,80,gold);W(408,42,"T",gold);
  A(82,128,82+y*.56,128,mint);
});
draw("sound-properties",({x,y,t})=>{
  for(let k=1;k<=7;k++) {
    const a=42+k*47;
    R(a-13,26,26,94,steel);
    if(k===x)R(a-13,120-94*y,26,94*y,gold);
    else W(a,78,"?",dim,13);
    W(a,137,k+"",k===x?gold:dim,14);
  }
  W(38,137,"n",ink);
});
draw("echo-ultrasound",({x,y,t})=>{
  soundSource(51,80);
  const b=58+x*8.4;
  R(b,24,9,112,steel,ink,1);
  A(68,55,b-4,55,mint); A(b-4,105,68,105,y>=2?blue:red);
  const q=t<.5?2*t:2-2*t;
  C(68+(b-72)*q,t<.5?55:105,5,gold);
  L(67,135,b,135,dim);W((b+68)/2,26,x+" cm",ink,14);
});
draw("seismic-waves",({x,y,t})=>{
  const d=12*Math.sin(tau*t),r=d*y,b=240+d,h=240+r;
  R(b-89,128,178,14,dim);
  for(let k of [-1,1])L(b+k*38,128,h+k*38,30,blue,4);
  for(let k=0;k<5;k++){
    const a=h+(b-h)*k/5;
    R(a-43,25+20*k,86,7,steel,mint);
  }
  L(240,17,240,127,dim,1,true);
  wave(28,138,86,8,x,-tau*t,blue);wave(341,453,86,8*y,x,-tau*t,gold);
});
draw("seismic-triangulation",({x,z})=>{
  const b=246+(x-3)*13,q=134-z*13;
  [[207,134,"A",blue],[285,134,"B",gold],[207,30,"C",mint]].forEach(([a,d,n,c])=>{
    L(a,d,b,q,c,2,true);C(a,d,5,c);
    W(a+(n==="B"?18:-18),d,n,c,14);
  });
  C(b,q,5,red);C(b,q,10,"none",red,1);
});
draw("string-harmonic-spectrum",({x,t})=>{
  stringMode(395,x/100,t);
  L(36+395/3,20,36+395/3,139,blue,1,true);
  R(36+395/3-16,15,32,10,blue);
  W(36+395/3,141,"⅓",blue,15);
});
draw("noise-barrier",({x,z,t})=>{
  const a=85+8.6*x;
  soundSource(34,80);wave(49,115,80,34,1.7,-tau*t,blue);
  R(116-z*.45,18,z*.9,119,steel,dim);
  wave(128,a,80,34*10**(-z/20)*10/x,(a-128)/40,-tau*t,mint);
  C(a+12,74,10,gold);L(a+12,87,a+12,128,gold,4);
  W(119,145,z+" dB",ink,13);
});
draw("resonance-tube-sound-speed",({x,y,t})=>{
  const b=241,h=124-2.45*y;
  bath(210,20,62,115,135-h);
  P([[318,21],[318,48],[355,48],[355,21]],gold,4);L(336,48,336,88,gold,6);
  L(175,18,175,133,dim,2);for(let i=0;i<11;i++)L(175,25+10*i,185,25+10*i,ink,1);
  A(146,h,206,h,mint);
  curve(30,u=>[b+20*Math.cos(Math.PI*u/2)*Math.cos(tau*t),20+u*(h-20)],gold);
  W(83,77,x+" Hz",ink);
});
draw("ripple-tank",({x,y,t})=>{
  R(19,80,442,66,steel);L(19,80,461,80,dim,2);L(222,16,222,145,ink,1,true);
  const a=rad(x),q=222-55*Math.tan(a);
  A(q,25,222,80,blue);
  for(let i=0;i<3;i++){
    let d=(i+t)/3;
    const u=222+(q-222)*d,v=80-55*d;
    L(u-15*Math.cos(a),v-15*Math.sin(a),u+15*Math.cos(a),v+15*Math.sin(a),blue);
  }
  if(y<=1)A(222,80,222+60*y,80+60*Math.sqrt(1-y*y),mint);
  else A(222,80,444-q,25,gold);
});
draw("sound-interference",({x,y,t})=>{
  soundSource(40,45);soundSource(40,113);
  wave(60,242,45,20,2,-tau*t,blue);wave(60,242,113,20,2,-tau*t+tau*x/100,gold);
  W(265,80,"Σ",ink,20);
  wave(291,453,80,41*Math.cos(Math.PI*x/100),2,-tau*t+Math.PI*x/100,mint,3);
});
draw("sound-vacuum",({x,y,t})=>{
  const p=[20,5,0,12][x];
  R(39,15,190,113,bg,dim,44);R(20,123,228,14,steel,gold);
  L(92,76,92,123,dim,5);soundSource(92,74);
  for(let j=0;j<p;j++)C(116+(17*j%92)+4*Math.cos(j+tau*t),38+11*j%68,2.8,blue);
  if(p)wave(102,176,74,Math.sqrt(4*p),2,-tau*t,blue);
  wave(34,234,130,3.5,3,-tau*t,gold,1.8);
  // At zero pressure only the solid path remains. Add intensities on the bar.
  W(361,27,p+" kPa",blue,17);
  R(271,48,180,25,steel);
  R(271,48,7.2*p,25,blue,"none",0);
  R(271+7.2*p,48,7.2*(y-p),25,gold,"none",0);
  for(let j=0;j<=25;j++)L(271+7.2*j,74,271+7.2*j,j%5?79:85,dim,1.5);
  W(361,111,p+" + "+(y-p)+" = "+y,ink,19);
  L(244,130,449,130,gold,2,true);
});

// Optical axes, thin lenses and wave fronts
function interfaceAt(a,b,reflect=false){
  L(38,80,442,80,dim,2);L(240,14,240,146,dim,1,true);
  const h=60*Math.tan(rad(a));
  A(240-h,20,240,80,gold,3);
  if(reflect)A(240,80,240+h,20,mint);
  else{
    const d=Math.min(190,60/Math.cos(rad(b)));
    A(240,80,240+d*Math.sin(rad(b)),80+d*Math.cos(rad(b)),mint);
  }
  C(240,80,3,ink);
}
function convex(u,h=54){
  curve(40,s=>[u+8*Math.sin(tau*s),80+h*Math.cos(tau*s)],blue,3);
}
function filter(u,a,c){
  C(u,80,44,bg,dim);
  const dx=37*Math.cos(rad(a)),dy=37*Math.sin(rad(a));
  L(u-dx,80+dy,u+dx,80-dy,c,4);
}
draw("snell",({x,y})=>{
  R(38,x<3?80:13,404,67,steel);
  interfaceAt([30,45,60,10,19.47,25,30][x],y);
  W(78,40,x<3?"1":"1.5",ink);W(78,119,x<3?"1.5":"1",ink);
});
draw("mirror",({x,y})=>{
  const b=167-1.3*x,h=7,q=167+1.3*x*y;
  L(31,127,454,127,dim,1,true);
  curve(25,s=>[167-8*(s-1)**2,44+99*s],blue,4);
  C(147.5,127,3,gold);W(136,141,"F",gold,12);
  A(b,127,b,127-h,mint,2);A(q,127,q,127-h*y,gold);
  P([[b,120],[167,120],[115,138.67]],mint,1.5);
  L(167,120,q,127-h*y,gold,1,true);L(167,127,q,127-h*y,gold,1,true);
  W(82,51,"f = 15 cm",blue,14);
});
draw("lens",({x,z,y,w})=>{
  const k=Math.min(4.7,392/w),u=37+z*k,b=37+w*k,h=Math.min(21,52/y);
  L(19,80,457,80,dim,1,true);
  L(b,20,b,140,dim,4);convex(u);C(u+x*k,80,3,blue);C(u-x*k,80,3,blue);
  A(37,80,37,80-h,gold,2);A(b,80,b,80+y*h,mint);
  P([[37,80-h],[u,80-h],[b,80+y*h]],gold,1.5);L(37,80-h,b,80+y*h,mint,1.5);
});
draw("lens-displacement",({x,y})=>{
  const u=41+x*6,b=425+y*6,h=Math.min(25,56*(x-12)/12),d=u+72;
  const q=Math.min(b,453),k=80-h+h*(q-u)/72;
  L(25,80,450,80,dim,1,true);L(425,18,425,142,ink,4);
  A(41,80,41,80-h,gold);convex(u);C(d,80,4,mint);
  P([[41,80-h],[u,80-h],[q,k]],gold,2);L(41,80-h,q,80+h*(q-u)/(6*x),blue);
  if(b<=453)C(b,k,4,mint);
});
draw("double-slit",({x,z,y,t})=>{
  const v=x*65,b=144+94*z;
  L(76,13,76,147,dim,4);
  for(let k of [-1,1]){
    C(76,80+k*v,5,bg,blue);
    for(let j=0;j<3;j++)curve(24,s=>[76+17*(j+t)*Math.cos(s-.5),80+k*v+17*(j+t)*Math.sin(s-.5)],blue,1);
  }
  L(b,13,b,147,steel,12);
  for(let i=-18;i<=18;i++)if(Math.abs(i*4*y)<66)L(b-4,80+i*4*y,b+4,80+i*4*y,gold,2);
});
draw("diffraction",({x,z,y,t})=>{
  const h=x/10,b=132+111*z;
  L(70,18,70,80-h,dim,5);L(70,80+h,70,142,dim,5);
  A(22,80,65,80,mint,3);
  for(let i=0;i<3;i++)curve(22,u=>[70+32*(i+t)*Math.cos(u-.5),80+32*(i+t)*Math.sin(u-.5)],blue,1);
  const d=1.25*y;
  for(let k of [-1,1])L(70,80,b,80+d*k,dim,1,true);
  L(b,14,b,146,steel,8);L(b,80-d,b,80+d,mint,6);
  for(let k of [-1,1])if(d<37)L(b,80+k*d*1.2,b,80+k*d*1.7,blue,4);
});
draw("polarization",({x,y})=>{
  filter(82,0,gold);filter(240,x,mint);filter(398,90,blue);
  L(130,80,192,80,gold,5);
  if(x<90)L(288,80,350,80,mint,5*Math.cos(rad(x)));
  if(y>0)L(444,80,464,80,blue,6*y/25);
});
draw("dispersion",({x,y})=>{
  P([[116,80],[380,80],[251,146]],blue,2,steel,true);
  const c=[blue,red,mint,gold][x];
  L(230,12,230,140,dim,1,true);
  L(170,20,230,80,c,3);
  A(230,80,230+45*Math.tan(rad(y)),125,c);
  W(390,28,[450,650,550,600][x]+" nm",c,16);
  W(390,56,"B = "+[.004,.008,.008,.004][x],ink,16);
  W(128,48,"45°",ink,17);
  curve(16,t=>[230-36*Math.sin(t*Math.PI/4),80-36*Math.cos(t*Math.PI/4)],ink,1.4);
  curve(16,t=>[230+36*Math.sin(t*rad(y)),80+36*Math.cos(t*rad(y))],c,1.6);
});
draw("grating",({x,y})=>{
  const c=x<3?blue:x===3?mint:red;
  for(let j=0;j<13;j++)L(140,18+10*j,160,18+10*j,dim,3);
  A(26,80,133,80,c);
  for(const s of [-1,1]){
    const h=62/Math.tan(rad(y));
    L(163,80,163+h,80+62*s,c,2.5);C(163+h,80+62*s,4,c);
  }
  L(163,80,450,80,dim,1,true);W(420,58,"m = "+[1,2,3,2,1,2][x],ink,14);
});
draw("critical-angle",({x,y})=>{
  R(38,14,404,66,steel);
  interfaceAt(60,y<60?0:Math.asin(1.52*Math.sin(rad(60))/x)*180/Math.PI,y<60);
  if(y>60)L(240,80,240+60*Math.sqrt(3),20,dim,1,true);
  W(79,36,"1.52",ink);W(79,116,x.toFixed(2),blue);
});
draw("refraction-slab",({x,y})=>{
  const h=x*3.4,b=80-h/2,e=b+h,q=220+h-y*3.4*Math.SQRT2;
  R(52,b,376,h,steel,blue,0);L(220,14,220,146,dim,1,true);
  L(220,b,220+145-b,145,dim,1,true);
  P([[220+15-b,15],[220,b],[q,e],[q+145-e,145]],mint,3);
  L(72,b,72,e,gold,4);W(116,29,x+" mm",gold,14);
});
draw("optical-instruments",({x,z,w})=>{
  const a=59,b=a+w*.71,p=a+x*.71;
  L(27,80,451,80,dim,1,true);convex(a,58);convex(b,28);
  for(let s of [-1,1]){
    const u=80+42*s,h=80-42*s*z/x;
    P([[17,u],[a,u],[p,80],[b,h],[448,h]],gold,1.7);
  }
  C(p,80,3,mint);L(a,144,b,144,dim);
});
draw("malus-law",({x,y,t})=>{
  R(36,51,74,58,steel,dim);W(73,80,"?",ink,28);
  L(110,80,177,80,gold,3);filter(222,x,mint);
  wave(274,431,80,38*Math.sqrt(y/100),2.5,-tau*t,mint,2.5);
  L(438,25,438,135,steel,9);
  if(y>0)L(438,80-y*.52,438,80+y*.52,gold,6);
});
draw("thin-film",({x,y,t})=>{
  const h=10+x*.34,b=54;
  R(62,b,355,h,steel,blue,1);
  A(160,12,160,b,ink); A(170,b,170,14,mint);
  L(248,b,248,b+h,gold,2); A(256,b+h,256,14,gold,2);
  L(291,b,291,b+h,dim,1,true);
  W(365,28,x+" nm",ink,14);
  wave(100,380,139,10*Math.sqrt(y/100),5,tau*t,mint);
});
draw("fizeau-light-speed",({x,y,t})=>{
  const d=62*y,c=112;
  for(let i=-1;i<5;i++){
    const a=c+62*i+d;
    if(a>39&&a<425)R(a-15,57,30,73,steel,dim);
  }
  L(43,128,445,128,dim,6);
  L(143,15,143,49,gold,3);
  if(y<.25||y>.75)L(143,49,143,120,gold,3);
  else C(143,57,5,red);
  L(143,56,143,133,ink,1,true);A(196,31,196+d,31,mint);
  W(341,28,x+" rev/s",mint,14);
});
draw("shadow-pinhole",({x,z,y})=>{
  const p=307-4.4*x,q=307+4.4*z;
  L(26,80,447,80,dim,1,true);
  L(307,18,307,77,dim,5);L(307,83,307,142,dim,5);L(q,17,q,143,dim,4);
  A(p,80,p,27.2,gold);A(q,80,q,80+4.4*y,mint);
  L(p,27.2,q,80+4.4*y,gold,1.5);C(307,80,3,ink);
});
draw("rgb-color-mixing",({x,y})=>{
  const rgb=[[100,0,0],[0,40,0],[0,0,100],[60,0,60],[20,20,20]][x];
  const encode=v=>Math.round(255*(1.055*(v/100)**(1/2.4)-.055));
  const color=a=>"rgb("+a.map(v=>v===0?0:encode(v)).join(",")+")";
  rgb.forEach((v,i)=>{W(24,42+i*39,"RGB"[i],ink);R(42,36+i*39,100,12,steel);R(42,36+i*39,v,12,[red,mint,blue][i]);W(170,42+i*39,v,ink,16)});
  R(201,32,94,96,color(rgb),ink);A(311,80,339,80,dim);
  R(354,32,94,96,color([y,y,y]),ink);
  W(248,145,"RGB",ink,16);W(401,145,"Y",ink,16);
});
draw("fiber-optics",({x,y,t})=>{
  const b=191+x*7;
  R(40,47,103,66,steel,dim);W(91,80,"?",ink,25);
  L(143,80,b,80,steel,14);L(143,80,b,80,dim,1,true);
  C(148+(b-148)*t,80,4,mint);
  C(b+12,80,13,bg,dim);C(b+12,80,1+y*.105,gold);
  W((143+b)/2,49,x+" km",blue,14);
});
draw("human-eye",({x})=>{
  const q=480*x/(480-x),b=177+9*q;
  P(Array.from({length:48},(_,i)=>[261+96*Math.cos(i*tau/48),80+61*Math.sin(i*tau/48)]),blue,2,steel,true);
  curve(30,s=>[261+96*Math.cos(s*1.8-.9),80+61*Math.sin(s*1.8-.9)],gold,3);
  convex(177,38);L(19,80,451,80,dim,1,true);
  for(let k of [-1,1])P([[29,80+28*k],[177,80+29*k],[b,80]],mint,2);
  C(b,80,4,ink);
});
draw("camera-exposure",({x})=>{
  const n=[2,4,8,2,4,8][x],d=[2,8,16,4,4,8][x];
  C(104,80,58,steel,dim);C(104,80,86/n,bg,mint);
  W(104,80,"f/"+n,ink,14);
  for(let i=0;i<6;i++)C(244+11*d*i/5,80,4+i*.65,steel);
  L(244,80,244+11*d,80,blue,10);
  C(244+11*d,80,9,blue);
  W(311,42,d+" ms",gold);
});
draw("lens-combination",({y})=>{
  convex(186);
  for(const s of [-1,1])curve(25,u=>[216+s*(3+8*(2*u-1)**2),30+100*u],violet);
  L(205,30,227,30,violet);L(205,130,227,130,violet);
  L(29,80,452,80,dim,1,true);
  for(let i of [-1,1]){
    const q=80+26*i;
    P([[29,q],[202,q],[442,q-4*y*i]],mint,2);
  }
  W(180,17,"+",blue);W(217,17,"−",violet);
});
draw("photometry-inverse-square",({x,z})=>{
  const h=128-x*36;
  L(318,55,318,144,dim,9);L(130,128,308,128,dim,1,true);
  P([[130,h],[314,113],[314,142]],gold,1,steel,true);
  C(130,h,5+z/240,gold);A(130,h,314,128,gold,2);
  W(73,74,z+" cd",gold,14);
});
draw("prism-spectrometer",({x,y})=>{
  const h=116*Math.tan(rad(x/2)),b=240-h*.55,c=240+h*.55;
  P([[240,18],[240-h,134],[240+h,134]],blue,2,steel,true);
  const d=44/Math.tan(rad(y/2));
  const l=Math.min(148,d),v=82+Math.tan(rad(y/2))*l;
  P([[b-l,v],[b,82],[c,82],[c+l,v]],gold,2.5);
  W(240,110,x+"°",ink,15);
});
draw("fresnel-diffraction",({x})=>{
  const b=89+41*x;
  L(88,18,88,57,dim,4);L(88,103,88,142,dim,4);L(b,18,b,142,dim,5);
  for(let i=-1;i<=1;i++){
    A(18,80+15*i,81,80+15*i,blue);
    L(88,80+22*i,b,80,mint,2);
  }
  W((88+b)/2,132,x+" m",ink,14);
});
draw("lens-focal-measurement",({x,y})=>{
  const p=[24,30,36,60][x],q=[40,20,36,12][x],a=38+5.4*p,b=a+5.4*q;
  L(21,80,457,80,dim,1,true);convex(a);
  L(b,23,b,138,dim,5);
  A(38,80,38,53,gold);A(b,80,b,80+27*q/p,mint);
  P([[38,53],[a,53],[b,80+27*q/p]],gold);
  L(38,53,b,80+27*q/p,mint);C(a+5.4*y,80,4,blue);
  L(38,22,b,22,dim,1.5);
  for(const h of [38,a,b])L(h,17,h,27,dim,2);
  W((38+a)/2,11,"p = "+p,gold,15);W((a+b)/2,11,"q = "+q,mint,15);
  L(a+5.4*y,85,a+5.4*y,124,blue,1,true);W(a+5.4*y,137,"F",blue,16);
});
draw("apparent-depth",({x,y})=>{
  const v=38+x*5.7,h=38+y*5.7;
  bath(38,14,404,134,110);
  for(let k of [-1,1]){
    const b=240+k*x*1.6;
    P([[240,v],[b,38],[b+k*x*1.6*26/(h-38),12]],gold,2);
    L(b,38,240,h,ink,1,true);
  }
  C(240,v,5,gold);C(240,h,5,"none",ink);L(74,38,74,v,dim,2);
});
draw("plane-mirror",({x,z})=>{
  const at=h=>139-h*.65,b=at(168);
  L(28,139,455,139,dim,3);
  for(const a of [81,399]){
    C(a,30,8,a===81?ink:steel);L(a,40,a,93,dim,5);
    for(let k of [-1,1])L(a,93,a+k*12,138,dim,4);
  }
  L(240,at(x),240,at(x+z),blue,7);
  for(const h of [0,180]){
    const u=at((h+168)/2);
    P([[81,b],[240,u],[81,at(h)]],mint,1.5);
    L(240,u,399,at(h),dim,1,true);
  }
});
draw("brewster-angle",({x,y})=>{
  R(18,80,444,65,steel);
  L(240,15,240,145,dim,1,true);
  const d=Math.min(191,60/Math.cos(rad(x))),h=d*Math.sin(rad(x)),v=d*Math.cos(rad(x));
  A(240-h,80-v,240,80,gold);
  if(y>.0002)A(240,80,240+h,80-v,red,1+Math.sqrt(y));
  A(240,80,240+60*Math.tan(Math.asin(.75*Math.sin(rad(x)))),140,mint);
});

})(window.ProbeLab.art.tools);
