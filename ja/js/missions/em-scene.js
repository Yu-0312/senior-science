(function (art) {
  "use strict";
  const { mint, gold, blue, red, violet, ink, dim, steel, bg, L, A, C, R, P, W, S, wave, draw } = art;
// Schematic conventions: arrows on leads denote conventional current.
// The UI calls this renderer after exposing a reading. Sealed samples
// are never read from z or j. All comparisons use only measured values.
const turn=2*Math.PI, rad=a=>a*Math.PI/180;
const pathOf=(n,at)=>Array.from({length:n+1},(_,i)=>at(i/n));
const atAngle=(a,b,r,h)=>[a+r*Math.cos(h),b+r*Math.sin(h)];
function ticks(x,y,u,n,major=5,h=8,c=dim){
  for(let i=0;i<=n;i++){
    const a=x+(u-x)*i/n;
    L(a,y,a,y-h*(i%major?.55:1),c,i%major?1.3:2);
  }
}
function sign(x,y,positive,c,w=10){
  L(x-w/2,y,x+w/2,y,c,2);
  if(positive)L(x,y-w/2,x,y+w/2,c,2);
}
function dial(a,b,k,label,c=mint,r=43){
  // k in [-1,1]; zero at centre. Keep the same scale as settings change.
  const pos=(u,l)=>[a+l*Math.sin(u*1.28),b-l*Math.cos(u*1.28)];
  P(pathOf(24,u=>pos(u*2-1,r)),steel,6);
  for(let s=-5;s<=5;s++)L(...pos(s/5,r-6),...pos(s/5,r+3),s?dim:ink,s?1:2);
  L(a,b,...pos(k,r-3),c,3); C(a,b,4,c);
  W(a,b+18,label,ink,16);
}
function wireDot(x,y,u,v,phase,c=mint){
  const s=((phase%1)+1)%1;
  C(x+(u-x)*s,y+(v-y)*s,3,c);
}
function unit(a,b,text,c=gold,d=56) {
  R(a-d/2,b-12,d,24,bg,c,4); W(a,b,text,c,15);
}
function cell(a,b,txt) {
  L(a,b-20,a,b+20,bg,7);
  L(a-17,b-6,a+17,b-6,red,3);L(a-10,b+6,a+10,b+6,blue,5);
  L(a,b-20,a,b-7);L(a,b+8,a,b+20);
  sign(a+29,b-7,true,red);sign(a+29,b+8,false,blue);
  if(txt)W(a-39,b,txt,ink,15);
}
function lamp(a,b,r,lit){
  C(a,b,r,lit?gold:bg,gold,2);
  for(const q of [-1,1])L(a-r*.65,b+q*r*.65,a+r*.65,b-q*r*.65,lit?bg:gold,2);
}
function axes(a,b,u,h){
  L(a,b-h,a,b+4,dim,1);L(a,b,u,b,dim,1);
}
function field(a,b,dir=1,c=blue){
  C(a,b,8,bg,c,1.3);
  if(dir>0)C(a,b,2.8,c);
  else for(const v of [-1,1])L(a-4,b+v*4,a+4,b-v*4,c,1.4);
}
function magnet(a,b,flip=false){
  for(const d of [-1,1]) {
    const n=d===(flip?-1:1);
    R(a+d*24-24,b-13,48,26,n?red:blue);
    W(a+d*24,b,n?"N":"S",bg,15);
  }
}
function coil(a,b,w,h,n=7,c=gold){
  for(let i=0;i<n;i++){
    const x=a+i*(w-10)/(n-1);
    R(x,b-h/2,10,h,"none",c,5);
  }
}
function spectrum(u,v,h,lam){
  const shade=lam<380?violet:lam<450?"#9b93ff":lam<490?blue:lam<560?mint:lam<600?gold:lam<760?red:"#bf766e";
  const k=u+(v-u)*(Math.min(900,Math.max(200,lam))-200)/700;
  R(u,h-24,v-u,48,bg,steel);
  for(let i=1;i<7;i++)L(u+(v-u)*i/7,h+16,u+(v-u)*i/7,h+24,dim,1);
  for(const b of [380,760])L(u+(v-u)*(b-200)/700,h-21,u+(v-u)*(b-200)/700,h+21,steel,1.5);
  L(k,h-21,k,h+20,shade,4,lam<380||lam>=760);
  W(u+16,h+39,"UV",violet,14);W(v-16,h+39,"IR",red,14);
}

draw("coulomb",({x,y})=>{
  // Keep the vial fixed. The upper arrows are compressed equally for
  // either sign. Only the lower force cell is a quantitative scale.
  const a=390-30*x,b=390,d=Math.sign(y)*(7+19*Math.sqrt(Math.abs(y)/67.5));
  L(70,92,421,92,steel,6);
  for(const q of [a,b]){
    R(q-5,54,10,36,dim);R(q-16,83,32,12,steel,dim);
  }
  C(a,43,17,red,ink,1);sign(a,43,true,bg,12);
  C(b,43,22,bg,blue);C(b,43,16,steel);
  W(b,43,"?",ink,19);
  L(a,14,b,14,dim,1.5,true);
  for(let n=0;n<=x;n++)L(b-30*n,12,b-30*n,21,dim,1.5);
  W(a-36,16,x+" cm",gold,15);
  for(const [q,s]of [[a,-1],[b,1]]){
    A(q,73,q+s*d,73,mint,3.2);C(q,73,2.7,ink);
  }
  L(86,122,436,122,steel,6);
  ticks(86,122,436,28,4,10);
  const u=261+2.5*y;
  L(u,108,u,130,mint,3);C(u,108,3.5,mint);
  W(42,122,"F (N)",mint,17);
  W(86,143,"−70",dim,15);W(261,143,"0",ink,15);W(436,143,"+70",dim,15);
});

draw("ohms",({x,y,t})=>{
  // The stacked strip divides the 12 volts, not total watts. Current
  // travels from the upper (+) plate through the internal resistance.
  const I=12/(6+x),edge=130+138*6/(6+x);
  R(72,31,222,98,"none",dim);cell(72,80,"12 V");
  unit(150,31,"6 Ω",violet);
  L(294,47,294,112,bg,10);
  S(294,47,294,112,7,7,gold);W(330,80,x+" Ω",gold,15);
  A(204,31,204+34*I,31,mint);
  wireDot(270,129,92,129,2*t*I);
  W((130+edge)/2,63,"6 Ω",violet,14);W((268+edge)/2,63,"R",gold,14);
  R(130,79,138,15,gold);R(130,79,edge-130,15,violet,"none",0);
  L(edge,74,edge,99,ink,2);W(199,110,"12 V",ink,14);
  // A quarter-watt window makes neighbouring readings distinguishable.
  R(361,11,107,138,bg,steel,9);
  const h=w=>121-320*(w-5.75);
  W(410,19,"P (W)",mint,16);
  for(let j=0;j<=10;j++){
    const b=121-8*j;
    L(425,b,j%2?430:435,b,dim,1.6);
    if(j%5===0)W(392,b,5.75+.025*j,ink,14);
  }
  if(y>=5.75)A(456,h(y),427,h(y),mint);
  else A(446,117,446,141,mint);
});

draw("iv-measurement",({x,y,t})=>{
  // A single point gives the current reading, not the zero offset or slope.
  const X=281+23*x,H=131-1.25*y;
  R(69,34,142,96,"none",dim);cell(69,82,x+" V");unit(138,34,"R");
  C(211,82,21,bg,mint);W(211,82,"A",mint,18);
  wireDot(202,130,85,130,t*x/2);
  for(let j=0;j<=7;j++)L(281+23*j,31,281+23*j,131,steel,1.2);
  for(let j=0;j<=8;j++){
    const h=131-12.5*j;
    L(281,h,442,h,steel,1.2);
    if(j%2===0)W(261,h,10*j,dim,15);
  }
  axes(281,131,450,105);ticks(281,131,442,7,1,-5);
  W(298,14,"I (mA)",mint,16);W(458,146,"V",gold,15);for(const j of [1,3,5,7])W(281+23*j,146,j,gold,14);
  L(281,H,X,H,mint,2,true);L(X,131,X,H,gold,2,true);
  C(X,H,5,mint,ink,1.3);
});

draw("closed-circuit-emf",({x,y,t})=>{
  // The top reference is the known open-circuit voltage. All samples
  // look identical at zero current. The sink opens physically in that state.
  R(18,11,141,137,bg,steel,12);
  P([[47,132],[47,32],[201,32]],dim);
  P([[237,32],[259,32],[259,132],[47,132]],dim);
  cell(47,82);unit(113,32,"r ?",violet);W(112,83,"6 V",ink,19);
  L(201,32,237,x?32:14,gold,3.5);
  for(const p of [201,237])C(p,32,4,gold,bg,1.5);
  unit(259,82,x+" A",gold,65);
  if(x){
    A(185,58,185+57*x,58,gold,2.5);
    wireDot(249,132,66,132,4*t*x);
  }
  const h=30+40*(6-y);
  R(310,11,157,137,bg,steel,10);
  for(let j=0;j<=10;j++){
    const u=30+10*j;
    L(362,u,j%2?369:375,u,dim,1.6);
    if(j%2===0)W(339,u,(6-.25*j).toFixed(1),ink,15);
  }
  L(376,30,452,30,gold,2,true);
  if(y<6)R(389,30,21,h-30,blue,"none",0);
  L(376,h,439,h,mint,3.5);C(439,h,3.5,mint);
  W(449,78,"V",mint,18);
});

draw("resistors",({x,t})=>{
  // Each bus is in series with the next one. The fraction of the incoming
  // current entering a branch is its conductance divided by the total.
  const bus=(a,b,rows)=>{
    const weights=rows.map(([,...parts])=>1/parts.reduce((sum,r)=>sum+r,0));
    const total=weights.reduce((sum,g)=>sum+g,0);
    for(const q of [a,b])L(q,rows[0][0],q,rows.at(-1)[0],ink,2.5);
    rows.forEach(([h,...parts],i)=>{
      const ratio=weights[i]/total;
      L(a,h,b,h,ink,1.5+2*ratio);
      if(rows.length>1){
        for(const u of [a,b])C(u,h,3.4,ink);
        const span=(b-a)/(2*parts.length)-35;
        wireDot(a+3,h,a+span,h,3*t*ratio,mint);
      }
      parts.forEach((n,k)=>{
        const p=a+(b-a)*(k+.5)/parts.length,c=n===3?gold:n===6?blue:mint;
        R(p-30,h-14,60,28,bg,c,4);W(p,h,n+" Ω",c,16);
      });
      if(rows.length>1)W(b-27,h-(parts.length>1?23:16),Math.round(100*ratio)+"%",ink,15);
    });
  };
  L(32,80,92,80,ink,3);L(388,80,448,80,ink,3);
  if(x===1){bus(92,223,[[80,3]]);bus(223,388,[[50,6],[110,12]]);}
  if(x===2)bus(92,388,[[50,3,6],[110,12]]);
  if(x===3)bus(92,388,[[34,3],[80,6],[126,12]]);
  if(x===4){bus(92,253,[[50,3],[110,6]]);bus(253,388,[[80,12]]);}
  for(const q of [32,448]){
    C(q,80,6,bg,ink);
    const p=q===32?51:429;
    A(p-19,55,p+19,55,mint);W(p,32,"I",mint,18);W(p,108,"100%",dim,15);
  }
  wireDot(40,80,87,80,3*t);wireDot(393,80,440,80,3*t);
});

draw("capacitor",({y})=>{
  const f=Math.sqrt(y/72);
  R(66,28,152,104,"none",dim);cell(66,80,"12 V");unit(139,28,"600 Ω",gold,68);
  L(218,70,218,90,bg,8);
  W(151,80,"1000 μF",ink,15);
  for(const s of [-1,1]){
    L(190,80+s*10,246,80+s*10,s<0?red:blue,4.5);
    for(let n=0;n<Math.round(f*5);n++)C(196+11*n,80+s*21,3.6,s<0?red:blue);
  }
  lamp(437,28,16,y>=36);
  for(const [h,a,label,range,c]of [[59,f,"V","12 V",blue],[114,y/72,"U","72 mJ",mint]]){
    W(278,h,label,c,17);
    R(299,h-7,157,14,steel);if(a)R(299,h-7,157*a,14,c);
    L(299+157*a,h-11,299+157*a,h+10,ink,2.4);
    W(430,h+24,range,c,15);
  }
  L(377.5,99,377.5,127,gold,3);
  W(365,139,"36",gold,15);
  if(y>=36)for(const s of [-1,1])A(437+s*20,28,437+s*31,28,gold,2);
});

draw("wheatstone",({x,z,y})=>{
  const limbs=[[136,47,x],[331,47,z],[136,113,6],[331,113,6]];
  P([[233,14],[39,80],[233,146],[427,80]],dim,2,"none",true);
  limbs.forEach(([a,b,r])=>unit(a,b,r+" Ω",b<80?gold:violet));
  sign(250,14,true,red);sign(250,146,false,blue);
  for(const [a,b,u,r,c,d]of [[39,190,16,x,red,1],[427,276,451,z,blue,-1]]){
    L(a,80,b,80,c,2);
    C(a,80,4,c,ink,1);sign(b-d*19,65,d===1,c);
    const h=120-12*36/(r+6);
    L(u,120,u,48,steel,10);
    for(let j=0;j<=6;j++)L(u-6*d,120-12*j,u-9*d,120-12*j,dim,1.8);
    L(u,120,u,h,c,7);C(u,h,4,ink);
  }
  C(233,80,43,bg,mint);dial(233,84,y/2.5,"V",mint,33);
  W(16,31,"6",red,15);W(451,31,"6",blue,15);
  W(16,139,"0",dim,15);W(451,139,"0",dim,15);
  W(276,14,"6 V",ink,15);
});

draw("e-deflection",({y,w,t})=>{
  // Same scale on both axes of the flight chamber (2.4 units per mm).
  // The timing strip and moving spot use one absolute 2.25 ns window.
  const p=u=>[74+216*u,76-2.4*y*u*u],s=Math.min(1,2.25*t/w);
  R(11,56,42,40,steel,dim);W(32,76,"e⁻",ink,18);
  R(74,44,216,8,red);R(74,100,216,8,blue);
  L(74,23,290,23,dim,1.5);ticks(74,23,290,9,3,6);
  W(180,13,"9 cm",ink,15);
  for(let j=0;j<5;j++){
    const a=94+44*j;
    sign(a,35,true,red,8);sign(a,116,false,blue,9);
    A(a,57,a,95,steel,1.8);
  }
  L(74,76,290,76,dim,1.3,true);
  L(52,76,74,76,mint);P(pathOf(42,p),mint,2.4);
  C(...p(s),4.5,mint);C(290,76,12,"none",gold,2);C(...p(1),3,gold);
  L(301,70,317,37,gold,1,true);L(301,82,317,140,gold,1,true);
  W(36,137,"t (ns)",blue,16);
  L(74,134,290,134,steel,6);ticks(74,134,290,9,3,7);
  L(74,134,74+96*w,134,blue,4);
  L(74+96*1.6,125,74+96*1.6,141,gold,2.5);
  W(74+96*1.6,150,"1.6",gold,14);
  C(74+96*w,134,4.5,blue,ink,1);
  R(317,7,151,146,bg,steel,8);
  W(393,20,"Δy (mm) ×20",gold,16);
  R(328,141-48*1.1,65,48*.3,"#135662","none",1);
  L(393,33,393,141,dim,1.5);
  for(let i=0;i<=9;i++){
    const h=141-12*i;
    L(393,h,i%2?399:404,h,dim,1.5);
    if(i%2===0)W(432,h,i/4,ink,15);
  }
  L(328,141,393,141,dim,1,true);
  const h=141-48*y;
  A(336,h,390,h,gold,3);C(353,h,5,mint);
});

draw("circuit-sandbox",({x,z,y,w,t})=>{
  const a=199,b=289;
  R(69,25,130,104,"none",dim);cell(69,77,"9 V");unit(134,25,z+" Ω");
  // A nonzero voltage already lights a bulb. With six ohms per bulb
  // the area of its glowing filament is proportional to the power.
  const bulb=(p,h)=>{
    C(p,h,18,bg,gold,2);C(p,h,1.95*y,gold);
    for(const d of [-1,1])L(p-12,h+12*d,p+12,h-12*d,dim,1.6);
  };
  if(x===1)bulb(a,77);
  if(x===2){bulb(a,51);bulb(a,104);}
  if(x===3){
    R(a,25,b-a,104,"none",dim);
    for(const h of [25,129])C(a,h,4,ink);
    for(const p of [a,b]){bulb(p,77);wireDot(p,98,p,122,w*t);}
  }
  wireDot(183,129,84,129,t*2*w);
  A(183,147,183-41*w,147,mint,2.5);
  W(144,80,"6 Ω",gold,16);
  R(323,8,146,144,bg,steel,8);
  dial(394,69,w/1.25-1,"A",w<1?mint:red,43);
  const d=-.2*1.28;
  L(394+39*Math.sin(d),69-39*Math.cos(d),394+52*Math.sin(d),69-52*Math.cos(d),gold,2.5);
  W(394,110,"4.5 V",gold,15);
  L(340,132,448,132,steel,8);L(340,132,340+12*y,132,mint,6);
  L(394,122,394,142,gold,2.4);C(340+12*y,132,4,ink);
});

draw("kirchhoff",({x,y,t})=>{
  // The ammeter precedes the split. Subtract the two known portions
  // on the same scale. No animated speed is assigned to the sealed path.
  R(67,29,352,78,"none",dim);cell(67,68,"12 V");
  C(118,29,16,bg,mint);W(118,29,"A",mint,17);
  for(const [p,r,c] of [[191,"12 Ω",blue],[304,x+" Ω",gold],[419,"?",violet]]){
    L(p,29,p,107);C(p,29,4,c);C(p,107,4,c);
    unit(p,68,r,c);A(p,36,p,52,c,2.5);
  }
  wireDot(170,107,86,107,t*y,mint);
  W(50,134,"I (A)",mint,17);
  L(95,134,431,134,steel,9);
  ticks(95,127,431,24,4,7);
  R(95,129,56,10,blue,"none",0);
  R(151,129,56*12/x,10,gold,"none",0);
  const p=95+56*y;
  L(p,120,p,143,mint,3);C(p,120,3,mint);
  for(let i=0;i<=6;i++)W(95+56*i,149,i,dim,14);
});

draw("meter-loading",({x,y})=>{
  // The meter input resistance loads the lower arm in parallel.
  // The ideal readout V itself draws no current.
  R(44,26,97,105,"none",dim);cell(44,78);
  unit(141,51,"2 kΩ");unit(141,106,"2 kΩ");
  P([[141,79],[303,79],[303,131],[141,131]],blue);
  L(223,79,223,131,blue);unit(223,106,x+" kΩ",blue,70);
  for(const a of [141,223])for(const b of [79,131])C(a,b,3.5,ink);
  C(303,105,18,bg,blue);W(303,105,"V",blue,17);
  W(236,24,"V / V₀",mint,16);
  L(214,45,431,45,steel,9);
  L(214,45,431-2.17*y,45,mint,7);
  L(431,34,431,56,ink,2);W(444,25,"100%",dim,15);
  const u=347+10*y;
  R(332,65,132,82,bg,steel,6);W(396,82,"Δ (%)",mint,15);
  L(347,106,447,106,steel,6);ticks(347,111,447,10,5,11);
  L(397,96,397,117,gold,2);
  for(const n of [0,5,10])W(347+10*n,131,n,n===5?gold:dim,15);
  if(y<=10){
    L(u,99,u,114,mint,3.5);C(u,99,3.5,mint);
  }else A(421,106,457,106,mint);
});

draw("electrostatic-shield",({x,y})=>{
  // A nonconducting curtain hides the entire scan, including the real
  // outer surface. A single null reading must not reveal the next stop.
  const a=115,p=a+14*x;
  R(67,12,230,134,steel,dim,8);
  R(74,19,216,120,bg,"none",6);
  for(let i=0;i<13;i++)L(79+17*i,24,79+17*i,133,steel,1);
  for(const h of [43,82,121])A(12,h,52,h,blue,3);
  W(32,17,"E₀",blue,17);
  W(94,39,"?",dim,21);
  L(a,51,a,96,ink,2);
  L(a,75,a+140,75,dim,4);
  for(let j=0;j<=10;j++){
    const u=a+14*j;
    L(u,97,u,j%5?103:110,j%5?dim:ink,2);
    if(j%5===0)W(u,125,j,ink,15);
  }
  W(93,125,"r",gold,16);W(280,125,"cm",dim,14);
  R(p-6,64,12,23,gold,bg,3);C(p,75,3,bg);
  if(y>0)A(p,45,p+1.2*y,45,mint);
  else C(p,45,6,bg,mint,2.5);
  R(315,11,154,136,bg,steel,11);
  const u=v=>rad(210+2*v);
  P(pathOf(45,s=>atAngle(392,101,54,u(60*s))),steel,9);
  for(let j=0;j<=12;j++){
    const d=u(j*5);
    L(...atAngle(392,101,j%2?51:47,d),...atAngle(392,101,59,d),j%2?dim:ink,j%2?1.6:2);
    if(j%6===0)W(...atAngle(392,101,70,d),j*5,ink,15);
  }
  L(392,101,...atAngle(392,101,48,u(y)),mint,3.5);
  C(392,101,5,gold);W(392,127,"E (V/m)",mint,17);
});

draw("rl-transient",({x,y})=>{
  R(66,39,118,80,"none",dim);cell(66,79,"10 V");unit(128,39,"10 Ω",gold,65);
  R(82,103,89,35,bg);coil(82,119,89,32,7,blue);W(127,82,"1 H",blue);
  // Equal axis lengths map 10 volts and 1 ampere to the unit square.
  // Its shaded area, not a third unrelated bar, shows the product.
  const a=Math.exp(-x/100),b=1-a,p=222+106*a,h=130-106*b;
  R(222,24,106,106,bg,steel,0);
  for(let n=1;n<5;n++){
    L(222,24+21.2*n,328,24+21.2*n,steel,1);
    L(222+21.2*n,24,222+21.2*n,130,steel,1);
  }
  if(b)R(222,h,106*a,106*b,"#196757",mint,0);
  L(222,130,p,130,blue,4);L(222,130,222,h,gold,4);C(p,h,4,mint);
  W(277,145,"10 V",blue,15);W(212,16,"1 A",gold,15);
  R(345,9,122,142,bg,steel,9);W(406,23,"P (W)",mint,16);
  const H=w=>126-360*(w-2.3);
  for(let n=0;n<=10;n++){
    const r=H(2.3+.025*n);
    L(406,r,n%2?410:417,r,dim,1.5);
    if(!(n%4))W(380,r,(2.3+.025*n).toFixed(1),ink,15);
  }
  if(y>=2.3)A(456,H(y),415,H(y),mint);
  else A(441,114,441,139,mint);
});

draw("diode-rectifier",({x,y,w,t})=>{
  // Left: full-wave input and one complete recharge every ten ms.
  // Right: the same sawtooth expanded vertically, with a shared zero of time.
  const T=u=>46+84*u,H=v=>128-18*v,Z=v=>130-52*(v-3.6);
  axes(46,128,237,105);
  W(22,15,"V",dim,16);W(23,38,"5",ink,14);W(22,128,"0",ink,14);
  L(46,38,216,38,steel,1,true);
  P(pathOf(120,u=>[T(2*u),H(x*Math.abs(Math.cos(turn*u)))]),blue,2);
  const saw=(X,Y,n)=>pathOf(n*2,s=>{
    const i=Math.round(2*n*s);
    return [X(Math.ceil(i/2)),Y(i%2?y:x)];
  });
  P(saw(T,H,2),mint,2.5);
  for(let n=0;n<=2;n++)W(T(n),145,n*10,dim,15);
  W(240,145,"ms",dim,15);
  const X=u=>302+118*u;
  R(296,Z(5),134,Z(4.8)-Z(5),"#14525c","none",0);
  for(let j=0;j<=5;j++){
    const v=3.6+.4*j,h=Z(v);L(289,h,430,h,steel,1);
    W(268,h,v.toFixed(1),dim,15);
  }
  P(saw(X,Z,1),mint,2.7);
  C(X(t),Z(x-w*t),4.3,gold);
  for(const h of [Z(x),Z(y)])L(433,h,451,h,gold,2.4);
  L(442,Z(y),442,Z(x),gold,2.4);W(446,144,"ΔV",gold,15);
  W(360,145,"10 ms",ink,15);
});

draw("semiconductor-led",({x,z,y,t})=>{
  // Band separation encodes photon energy. Row count compares photon
  // flux over one common interval, and spatial period varies as 1/E.
  const c=x===2?red:x===2.4?mint:blue,h=74-15*x,d=74+15*x;
  R(22,h-7,120,14,steel,c);R(22,d-7,120,14,steel,c);
  A(122,h+10,122,d-10,c,2.5);
  C(97,h+(d-h)*t,6,c,ink,1);
  W(63,14,"e⁻",ink,17);W(51,74,x.toFixed(1)+" eV",c,16);
  for(let n=0;n<z;n++){
    const b=72+10*(n-(z-1)/2);
    wave(169,460,b,2.7,x*2.2,-turn*t,c,1.9);
  }
  W(312,12,z+" mA",ink,15);
  W(72,141,"P (mW)",ink,16);L(168,141,460,141,steel,9);
  ticks(168,135,460,14,2,7);L(168,141,168+292*y/28,141,c,6);
  C(168+292*y/28,141,4,ink);
});

draw("oscilloscope",({x,z,y,w,t})=>{
  // Trace only the portions inside the graticule. The intersections
  // are exact, so a clipped sine never acquires a false flat crest.
  R(46,13,318,134,bg,dim,8);
  for(let j=0;j<=10;j++)L(50+31*j,16,50+31*j,144,j===5?dim:steel,j===5?1.7:1);
  for(let n=0;n<=8;n++)L(50,16+n*16,360,16+n*16,n===4?dim:steel,n===4?1.7:1);
  const a=w*8,theta=turn*y,point=r=>[50+310*r/theta,80-a*Math.sin(r)];
  if(w<=8)P(pathOf(200,u=>point(theta*u)),mint,2.4);
  else{
    const half=Math.asin(8/w);
    for(let n=0;n*Math.PI-half<theta;n++){
      const l=Math.max(0,n*Math.PI-half),r=Math.min(theta,n*Math.PI+half);
      if(r>l)P(pathOf(20,s=>point(l+s*(r-l))),mint,2.5);
    }
    A(377,40,377,14,red);
    if(theta>Math.PI+half)A(377,120,377,146,red);
  }
  const p=point(theta*t);
  if(p[1]>=16&&p[1]<=144)C(...p,4,gold);
  for(const i of [-4,0,4])W(23,80-16*i,i>0?"+4":i<0?"−4":"0",dim,15);
  for(const [b,n,u,c]of [[31,x,"ms/div",blue],[99,z,"V/div",gold]]){
    W(429,b,n,c,19);W(429,b+23,u,c,15);
  }
});

draw("electrostatic-induction",({x,y})=>{
  const gap=[0,3,18,6,4][x],q=[0,3,6,2,5][x],p=288-gap*9;
  R(227,75,162,73,"none",dim,14);R(242,70,132,8,steel);
  R(300,47,16,40);C(308,40,20,gold);sign(300,40,false,bg,12);
  R(p-86,28,86,25,steel,red);
  for(let n=0;n<q;n++)sign(p-9-13*n,40,true,red,8);
  L(p,62,288,62,dim,1.5);ticks(p,62,288,gap,3,-7);
  R(29,77,169,66,bg,steel,9);
  W(113,96,"q = +"+q+" μC",red,17);
  W(113,124,"r = "+gap+" cm",ink,17);
  L(308,87,308,140,dim,1,true);
  P(pathOf(40,u=>atAngle(308,84,31,Math.PI/2+.26*y*(2*u-1))),mint,2.5);
  for(const s of [-1,1]){
    const end=[308+s*50*Math.sin(y*.26),84+50*Math.cos(y*.26)];
    L(308,84,...end,gold,5);C(...end,8,red);sign(...end,true,bg,9);
  }
  W(435,86,"q′",mint,17);W(435,113,y+" μC",mint,17);
});

draw("electric-heating",({x,y,t})=>{
  R(69,29,205,96,"none",dim);cell(69,77,x+" V");
  R(113,98,144,37,bg,steel,9);
  P([[107,125],[113,125],[113,120],[119,120]],dim);P([[251,120],[257,120],[257,125],[261,125]],dim);
  S(119,120,251,120,11,9,x>=9?red:gold);
  for(let k=0;k<4;k++){
    const a=130+k*37;
    P(pathOf(18,u=>[a+4*Math.sin(turn*(u-t)),94-u*(11+y*1.7)]),k%2?gold:red,2);
  }
  A(113,29,113+9*x,29,mint);wireDot(266,29,237,29,-t*x/4);
  W(185,148,"12 Ω",ink,16);
  // A two-second pulse occupies the same width at every voltage.
  // Height is instantaneous power, so area is deposited heat.
  R(321,35,127,92,bg,steel,0);
  const h=y*92/30;
  R(321,127-h,127,h,"#824830",gold,0);
  L(321+127*t,127-h,321+127*t,127,gold,2);
  W(383,18,"30 J",gold,16);W(383,144,"2 s",ink,16);
  for(let n=0;n<=6;n++)L(314,127-92*n/6,320,127-92*n/6,dim,2);
});

draw("household-circuit",({x,z,y,w})=>{
  // The negative setting codes choose circuit B. Every displayed watt
  // value and segment length is positive, even when both plugs move.
  const start=52,step=21;
  W(50,15,"100 V",ink,15);
  for(let i=2;i<=18;i+=2)W(start+step*i,15,i,dim,14);
  W(457,15,"A",dim,15);
  for(const [i,v,label]of [[0,y,"A"],[1,w,"B"]]){
    const h=52+i*51,base=6+2*i;
    W(24,h,label,ink,18);
    R(start,h-11,18*step,22,steel);
    R(start,h-11,step*base,22,dim,"none",0);
    W(start+step*base/2,h,100*base+" W",bg,15);
    let u=start+step*base;
    for(const [p,c]of [[x,gold],[z,red]])if((i===0)===(p>0)){
      const d=step*Math.abs(p)/100;
      R(u,h-11,d,22,c,"none",0);
      if(c===gold)lamp(u+d/2,h,8,true);
      else S(u+d/2-14,h,u+d/2+14,h,5,6,bg);
      u+=d;
    }
    ticks(start,h-14,start+18*step,18,2,9);
    const a=start+10*step,b=start+11*step;
    P([[a,h-11],[a,h-20],[b,h-20],[b,h-11]],mint,3);
    L(u,h-10,u,h+10,ink,2.2);
    const total=start+step*v;A(total,h+24,total,h+11,mint,2.5);
  }
  lamp(117,144,8,true);W(165,144,Math.abs(x)+" W",gold,16);
  S(284,144,313,144,5,5,red);W(360,144,Math.abs(z)+" W",red,16);
});

draw("rlc-resonance",({x,y,t})=>{
  // Reactance components and their signed difference use the same
  // ohm scale. The positive current crest lags the source for XL > XC.
  const XL=turn*x*.01,XC=1e6/(turn*x),phi=Math.atan2(XL-XC,10);
  R(43,26,380,89,"none",dim);
  C(43,69,20,bg,blue);wave(31,55,69,6,1,Math.PI,blue);
  unit(113,26,"10 Ω",ink);
  R(194,9,74,34,bg);coil(194,26,74,26,6,violet);
  L(339,26,355,26,bg,8);
  for(const d of [-1,1])L(347+7*d,12,347+7*d,40,gold,3);
  L(83,74,391,74,steel,1.3);
  const trace=(u,lag,a)=>[83+308*u,74-a*Math.sin(turn*x*u/600-lag)];
  P(pathOf(152,u=>trace(u,0,19)),blue,1.5);
  P(pathOf(152,u=>trace(u,phi,.28*y)),mint,2.6);
  C(...trace(t,phi,.28*y),4,mint,ink,1);
  W(447,56,"V",blue,16);W(447,85,"I",mint,16);
  const a=264,b=138;
  W(36,b,"XC",gold,16);W(449,b,"XL",violet,16);
  L(64,b,415,b,steel,6);
  L(a,b,a-.96*XC,b,gold,7);L(a,b,a+.96*XL,b,violet,7);
  L(a,b-11,a,b+11,ink,2);
  const v=a+.96*(XL-XC);
  A(v,118,v,134,mint,2.4);
});

draw("voltage-divider",({x,y})=>{
  // Both sensing branches terminate at the same two nodes. Comparing
  // to half the supply requires no access to the hidden resistance.
  R(69,25,92,111,"none",dim);cell(69,80,x+" V");
  unit(161,50,"3 kΩ");unit(161,108,"3 kΩ");
  P([[161,80],[307,80],[307,136],[161,136]],violet,2);
  L(230,80,230,136,violet);unit(230,108,"?",violet,42);
  for(const p of [161,230])for(const h of [80,136])C(p,h,3.5,ink);
  C(307,108,18,bg,mint);W(307,108,"V",mint,17);
  sign(323,80,true,red,8);sign(323,136,false,blue,8);
  W(265,28,"Vᵢₙ / 2",gold,16);A(229,49,300,49,gold,2.5);
  const top=130-14*x/2,h=130-14*y;
  R(342,10,125,139,bg,steel,9);
  for(let j=0;j<=15;j++){
    const a=130-7*j;
    L(376,a,j%2?381:386,a,dim,1.6);
    if(j%4===0)W(360,a,j/2,dim,15);
  }
  R(393,top,39,130-top,steel,"none",0);
  R(393,h,39,130-h,mint,"none",0);
  L(389,top,439,top,gold,2.5);L(389,h,439,h,ink,2.2);
  W(448,84,"V",mint,16);
});

draw("rc-timer",({y})=>{
  // Fixed-size door leaves translate on the rail; the status shows
  // even subpixel motion when the comparator has just changed state.
  const d=48*Math.min(y/3,1),h=134-12*y,open=y>=3;
  R(20,12,121,136,bg,steel,11);
  R(68,26,31,108,steel);R(68,h,31,134-h,mint);
  for(let i=0;i<=9;i++){
    L(56,134-12*i,i%3?61:65,134-12*i,dim,1.6);
    if(i%3===0)W(39,134-12*i,i===9?"9 V":i,i===3?gold:ink,15);
  }
  L(57,98,111,98,gold,2.3);
  A(128,h,104,h,mint,2.5);
  R(192,14,260,132,steel,dim,9);R(202,37,240,109,bg);
  L(207,44,436,44,dim);L(209,139,434,139,dim);
  for(const s of [-1,1]){
    const a=322+s*d;
    R(s<0?a-57:a,47,57,88,"#183854",blue,2);
    L(a+7*s,78,a+7*s,104,ink,3.4);
    L(a+s*18,65,a+s*45,54,steel,3);
    if(!open)A(322+s*94,26,322+s*52,26,gold,2.6);
  }
  C(322,26,7,open?mint:red,bg,1);
  W(166,62,open?"≥":"<",open?mint:gold,20);W(166,87,"3 V",gold,15);
});

draw("electrolysis",({x,y,t})=>{
  const deposit=.1*y,duration=x<4?300:600,I=[0,1,2,3,.8,1,1.5][x];
  P([[62,61],[62,24],[263,24],[263,61]],dim);
  unit(160,24,"DC",ink);sign(91,39,true,red);sign(234,39,false,blue);
  A(115,24,79,24,mint,2.6);A(247,24,214,24,mint,2.6);
  R(27,72,276,62,"#11365b",blue,6);
  R(45,49,35,23,"#ce8357","none",1);
  R(45,72,35-deposit,59,"#ce8357","none",0);
  R(251,49,24,82,dim);R(251-deposit,72,deposit,59,"#ce8357","none",0);
  L(80,74,80,132,dim,1,true);
  // Each ion carries two elementary charges; the moving symbols
  // describe migration direction. The copper strips track final mass.
  W(143,55,"Cu²⁺",blue,17);A(174,55,206,55,blue);
  for(let n=0;n<2;n++){
    const a=106+((t*I+n*.5)%1)*(124-deposit),b=89+25*n;
    C(a,b,11,bg,blue,1.5);
    for(const d of [-1,1])sign(a+4*d,b,true,blue,5);
  }
  W(95,148,I+" A",gold,15);W(215,148,duration+" s",ink,15);
  W(394,15,"m (mg)",mint,16);
  for(let j=0;j<=6;j++){
    const b=140-17*j;
    L(363,b,374,b,dim,1.6);if(j%2===0)W(341,b,50*j,dim,15);
  }
  R(383,38,58,102,steel);R(383,140-.34*y,58,.34*y,"#ce8357","none",0);
  R(378,72,68,3.4,gold,"none",0);
  A(466,140-.34*y,444,140-.34*y,mint,2.5);
});

draw("bode-low-pass",({x,z,y,w,t})=>{
  // Each pair of traces shares its own time scale and phase origin.
  // The shorter window resolves high-frequency cycles; the dB scale
  // keeps strongly attenuated outputs visible below one display pixel.
  for(let j=0;j<z;j++){
    const a=143+34*j;
    R(a,26,28,108,steel,dim);
    for(const h of [42,111])P([[a+5,h-5],[a+13,h-5],[a+23,h+7]],ink,2);
  }
  for(const [h,f,n,u,c,s,limit,label,span]of [
    [40,200,1.5,y,mint,5,-1,"200 Hz","7.5 ms"],[113,4000,12,w,gold,70,-30,"4 kHz","3 ms"]
  ]){
    const a=17*10**(u/20),phase=z*Math.atan(f/x);
    const point=(r,start,A,d)=>[start+108*r,h-A*Math.sin(turn*n*r-d)];
    for(const [start,amplitude,lag]of [[18,17,0],[252,a,phase]]){
      L(start,h,start+108,h,steel,1.2);
      P(pathOf(n===12?192:48,r=>point(r,start,amplitude,lag)),c,2.1);
      C(...point(t,start,amplitude,lag),3.3,ink);
    }
    W(71,h===40?13:144,label,c,15);W(306,h===40?13:144,span,dim,15);
    const X=db=>460+81*db/s;
    L(379,h,460,h,steel,5);ticks(379,h-4,460,h===40?10:14,2,7);
    L(X(limit),h-12,X(limit),h+9,red,2.6);
    L(X(u),h-5,X(u),h+11,c,3.4);C(X(u),h+11,3.2,c);
    W(418,h+24,limit+" dB",red,15);
  }
});

draw("wire-resistivity",({x,y})=>{
  // Different scales along and across the wire. The inspection window
  // uses the same area magnification for all four samples.
  const d=[0,.2,.5,.3,.8][x],l=[0,2,4,1,8][x],a=37,b=a+31*l;
  L(a,35,b,35,dim,1.6);ticks(a,35,b,l,1,-7);
  W((a+b)/2,18,l+" m",ink,16);
  R(a,62-d*22,b-a,d*44,"#c27a50",gold,2);
  C(b,62,d*22,"#d7956a",gold,1.5);
  for(const p of [a,b]){
    L(p,62+d*22,p,92,blue,2);C(p,62+d*22,3.2,ink);
  }
  L(a,92,b,92,blue);C((a+b)/2,92,12,bg,blue);W((a+b)/2,92,"Ω",blue,14);
  W(61,124,"mΩ",mint,16);
  L(94,124,298,124,steel,6);ticks(94,124,298,12,3,8);
  C(94+.17*y,124,5,mint,bg,1.5);
  for(const n of [0,600,1200])W(94+.17*n,144,n,dim,14);
  R(325,7,145,146,bg,steel,9);
  const r=51*d;
  C(397,74,r,"#c27a50",gold);L(397-r,74,397+r,74,ink);
  W(397,20,d+" mm",gold,16);
  W(397,135,Number((Math.PI*d*d/4).toPrecision(3))+" mm²",gold,16);
});

draw("resistance-vs-temperature",({x,y})=>{
  // All probes are sealed and identical, including at the common
  // 25 °C calibration point. Both scales read kilohms.
  R(24,42,184,96,"#12314a",blue,11);
  R(31,50,170,81,x>35?"#613531":"#124766");
  R(62,12,19,100,steel,ink,10);
  C(71.5,113,12,x>25?red:blue);
  L(71.5,111,71.5,102-x,x>25?red:blue,7);
  for(let i=0;i<=8;i++){
    L(55,102-10*i,61,102-10*i,dim,1.5);
    if(i%4===0)W(36,102-10*i,10*i,ink,15);
  }
  W(98,24,"°C",dim,15);
  P([[142,79],[142,16],[243,16],[243,46],[278,46]],dim);
  P([[161,79],[161,31],[226,31],[226,64],[278,64]],dim);
  R(131,72,41,45,steel,gold,7);W(151,94,"?",ink,21);
  R(265,9,202,142,bg,steel,10);
  for(const h of [46,64])C(265,h,4,ink);
  W(367,23,"kΩ",ink,16);
  const h=49,a=292,b=442,u=367+75*Math.log10(y);
  L(a,h,b,h,steel,6);ticks(a,h,b,10,5,8);
  for(const [p,label]of [[a,"0.1"],[367,"1"],[b,"10"]])W(p,68,label,dim,15);
  L(u,40,u,55,mint,3.5);C(u,40,3.5,mint);
  const p=367+300*(y-1);
  L(a,105,b,105,steel,6);ticks(a,105,b,10,5,9);
  if(p<a||p>b){
    const d=Math.sign(p-367);
    A(367+50*d,104,367+82*d,104,gold);
  }else{L(p,97,p,113,gold,3.4);C(p,97,3.5,gold);}
  for(const [m,n]of [[a,.75],[367,1],[b,1.25]])W(m,129,n,ink,15);
});

draw("equipotential-mapping",({x,y})=>{
  // One centimetre is the same length on each axis. A single contact
  // is not sufficient evidence for drawing an equipotential line.
  const p=(u,v)=>[49+23*u,132-23*v];
  R(34,7,168,138,"#132d45",steel,7);
  for(let k=0;k<=5;k++){
    L(...p(k,0),...p(k,5),k?steel:ink,k?1.3:1.8);
    L(...p(0,k),...p(5,k),k?steel:ink,k?1.3:1.8);
    if(k===0||k%2){
      W(49+23*k,149,k,dim,14);if(k)W(24,132-23*k,k,dim,14);
    }
  }
  const loc=[[1,1],[3,1],[2,3],[5,2],[1,2],[4,4]];
  const [u,v]=loc[x-1];
  for(const [k,pt]of loc.entries()){
    const [a,b]=p(...pt);
    C(a,b,5,k===x-1?mint:dim,bg);
    if(k===x-1)C(a,b,8,"none",mint,1.5);
    W(a+17,b-3,"ABCDEF"[k],ink,15);
  }
  W(260,27,"1 cm",dim,15);
  L(232,46,278,46,steel,1.5);
  L(232,46,255,46,gold,3);L(232,41,232,51,gold,2);L(255,41,255,51,gold,2);
  W(260,89,"x = "+u,gold,16);W(260,116,"y = "+v,blue,16);
  R(319,12,149,136,bg,steel,12);
  dial(393,91,y/6-1,"V",mint,53);
  W(337,98,"0",dim,15);W(449,98,"12",dim,15);W(393,23,"6",dim,15);
});

draw("electric-potential",({x,y})=>{
  // The fields have a common scale within this pair. The stacked
  // potential strip is absolute and the lower loupe uses 660–750 V.
  const p=42+33*x,f=1/x**2,g=4/(12-x)**2,s=122/(f+g);
  L(42,43,438,43,steel,3);
  for(let i=0;i<=12;i++)L(42+33*i,55,42+33*i,i%3?61:66,dim,1.7);
  for(const [a,n,c]of [[42,1,blue],[438,4,violet]]){
    C(a,43,n===1?13:18,red);W(a,43,"+",bg,19);
    W(a,14,"+"+n+" nC",c,15);
  }
  W(240,15,"|E₁| ∶ |E₂| = "+(12-x)**2+" ∶ "+4*x**2,ink,16);
  A(p,43,p+s*f,43,blue,4);A(p,43,p-s*g,43,violet,4);
  L(p,48,p,71,gold,2);
  C(p,60,4.5,gold,bg,1.5);
  const a=50,b=a+.09*900/x,end=a+.09*y;
  R(a,82,360,13,steel);
  R(a,82,b-a,13,blue,"none",0);
  R(b,82,end-b,13,violet,"none",0);
  L(end,76,end,101,mint,3.5);C(end,76,3,mint);
  W(25,88,"V",mint,17);W(444,88,"4 kV",dim,15);
  W(45,132,"660 V",dim,15);W(433,132,"750 V",dim,15);
  L(86,133,389,133,steel,7);
  for(let j=0;j<=9;j++)L(86+303*j/9,124,86+303*j/9,142,j%3?dim:ink,j%3?1:2);
  if(y<=750){
    const u=86+303*(y-660)/90;
    L(u,119,u,146,mint,3.5);C(u,119,3,mint);
  }else A(358,115,394,115,mint);
});

draw("parallel-plate-capacitor",({x,z,y,w})=>{
  // Inner faces determine the separation. The amount of free charge
  // is fixed. At fixed εr the electric field is independent of separation.
  const bottom=113,top=bottom-13*x;
  R(42,top,195,bottom-top,"#273e5a",violet,0);
  for(const [h,s,c]of [[top,-1,red],[bottom,1,blue]]){
    R(34,s<0?h-6:h,211,6,c,"none",1);
    for(let n=0;n<8;n++)sign(53+n*25,h+15*s,s<0,c,9);
  }
  for(let n=1;n<=6;n++)L(14,113-13*n,26,113-13*n,dim,1.7);
  L(20,top,20,bottom,gold,2);L(13,bottom,27,bottom,gold,2);
  W(73,146,x+" mm",gold,15);W(190,146,"εᵣ = "+z,violet,16);
  const height=bottom-top;
  for(const a of [74,136,198]){
    const h=top+height*.5;
    A(a,h-5,a,h+5,blue,2.2);
  }
  R(264,8,205,144,bg,steel,9);
  for(const [h,n,range,maxV,u,c]of [[37,y,50,18,"C (nF)",blue],[81,w,18,3,"V (V)",gold],[125,w/x,3,0,"E (V/mm)",mint]]){
    const a=340,b=456,p=a+(b-a)*n/range;
    W(299,h,u,c,14);
    L(a,h,b,h,steel,6);ticks(a,h-3,b,10,5,7);
    if(maxV)L(a+(b-a)*maxV/range,h-12,a+(b-a)*maxV/range,h+7,ink,2);
    if(h===81)L(a+(b-a)*4.4/range,h-12,a+(b-a)*4.4/range,h+7,ink,2);
    if(n<=range)C(p,h,4.5,c,bg,1.5);else A(b-22,h,b+8,h,c);
    W(442,h+17,range,dim,14);
  }
});

draw("triboelectric",({x,y,t})=>{
  // One stroke transfers electrons from fur to the ruler. The signs
  // indicate pre-existing charge; the marker at right reads the increment.
  const h=48+45*t,n=Math.round(10*(1-Math.exp(-x*.0375)));
  R(25,22,223,64,steel,dim,16);
  for(let i=0;i<12;i++){
    const a=39+17*i;
    P([[a,61],[a-5,71],[a+2,67],[a-3,77]],dim,1.4);
  }
  R(h,80,177,26,"#234d82",blue,6);
  ticks(h+7,105,h+170,20,5,6);
  for(let i=0;i<n;i++){
    sign(43+i*19,42,true,red,10);sign(h+16+i*18,91,false,blue,10);
  }
  W(216,41,"e⁻",blue,16);A(215,55,215,88,mint,2.5);
  C(215,53+34*t,4,blue,ink,1.3);
  const Q=12.8*(1-Math.exp(-.0375*x)),u=78+13*Q;
  W(40,136,"|Q|",dim,16);
  L(78,136,245,136,steel,9);L(78,136,u,136,blue,7);
  L(u,136,u+13*y,136,gold,7);L(u+13*y,129,u+13*y,143,ink,2);
  R(281,9,186,143,bg,steel,11);
  W(374,29,"ΔQ (nC)",mint,17);
  L(300,59,448,59,steel,6);ticks(300,58,448,10,2,9);
  C(300+296*y,59,4.6,mint);W(301,77,"0",dim,14);W(444,77,"0.5",dim,14);
  const p=374+1480*(y-.2);
  L(300,107,448,107,steel,6);ticks(300,107,448,10,5,8);
  L(374,95,374,116,gold,2);
  if(y>=.15&&y<=.25)C(p,107,4.6,mint,ink,1);
  else{
    const d=Math.sign(y-.2);
    A(374+56*d,107,374+81*d,107,mint,2.3);
  }
  for(const [a,u]of [[310,"0.15"],[374,"0.20"],[438,"0.25"]])W(a,132,u,a===374?gold:ink,14);
});

draw("current-field",({x,y})=>{
  // Measure only the signed total. Plot one point against 1/r, without
  // a line to the unknown zero-current reading or a marker at the bias.
  const a=64+16*x;
  for(const r of [23,37,50])C(64,79,r,"none",steel,1.4);
  C(64,79,11,steel,ink);W(64,79,"?",ink,16);
  L(76,79,a,79,dim,1.6,true);
  A(a,79,a,79-.74*y,mint,3.5);
  C(a,79,4.5,gold,bg);L(a,Math.max(87,87-.74*y),a,120,gold,1,true);
  L(64,129,224,129,dim,1.6);ticks(64,129,224,10,5,8);
  W(38,146,"cm",gold,14);
  for(const i of [0,5,10])W(64+16*i,146,i,dim,15);
  R(248,9,222,142,bg,steel,10);
  W(300,23,"B (μT)",mint,15);
  const X=303+140/x,H=96-.65*y;
  for(const B of [80,40,0,-40]){
    L(303,96-.65*B,449,96-.65*B,B?steel:ink,B?1.2:1.5);
    W(279,96-.65*B,B<0?"−40":B,dim,14);
  }
  L(303,35,303,126,dim,1.5);
  for(const r of [1,2,4,5,8,10])L(303+140/r,92,303+140/r,100,dim,1.5);
  L(X,96,X,H,gold,1.7,true);L(303,H,X,H,mint,1.3,true);
  C(X,H,5,mint,bg,1.5);
  W(392,136,"1/r (cm⁻¹)",gold,15);
});

draw("lorentz",({x,y,t})=>{
  // Keep the same scale and clock for every shot. At 1 km/s the ion
  // travels 1 mm in a microsecond. Freeze at the detector until reset.
  const speed=[0,80,100,120,45,90][x],charge=x===1?2:1,half=Math.PI*y/speed;
  const r=1.9*y,X=191,Y=135,elapsed=Math.min(half,1.5*t);
  const at=h=>[X+r*Math.sin(h),Y-r*(1-Math.cos(h))],angle=Math.PI*elapsed/half;
  R(9,9,127,142,bg,steel,9);
  W(72,31,[0,4,1,2,4,3][x]+" u",ink,18);
  W(72,62,charge===2?"+2e":"+e",red,19);
  W(72,94,speed+" km/s",blue,18);
  field(35,126,-1,dim);W(84,126,"0.1 T",dim,17);
  for(const a of [217,251,285])for(const b of [21,59,97,135])field(a,b,-1,steel);
  R(X-8,11,8,Y-19,dim,"none",2);R(X-8,Y+8,8,10,dim,"none",2);
  A(145,Y,X,Y,blue);
  P(pathOf(64,u=>at(Math.PI*u)),mint,2.5);
  L(X-11,Y-2*r,X+3,Y-2*r,gold,4);
  L(X,Y-r,X+r,Y-r,dim,2,true);
  // The right-hand ruler measures the diameter from the entrance slit.
  L(X+5,Y,309,Y,dim,1,true);L(X+4,Y-2*r,309,Y-2*r,gold,1,true);
  L(309,Y,309,Y-114,dim,1.5);
  for(let i=0;i<=12;i++)L(309,Y-9.5*i,i%2?314:319,Y-9.5*i,dim,1.6);
  W(312,148,"mm",ink,14);
  C(X,Y-r,3,ink);
  // Velocity is tangent and the magnetic force always points inward.
  const q=at(angle),v=speed*.38,f=charge*speed*.27;
  A(...q,q[0]+v*Math.cos(angle),q[1]-v*Math.sin(angle),blue);
  A(...q,q[0]-f*Math.sin(angle),q[1]-f*Math.cos(angle),gold);
  C(...q,7,red);W(...q,"+",bg,14);
  const hand=(s,l)=>[395+l*Math.sin(.8*Math.PI*s),61-l*Math.cos(.8*Math.PI*s)];
  C(395,61,49,"none",steel,4);
  for(let i=0;i<25;i++)L(...hand(i/10,44),...hand(i/10,i%5?41:36),dim,1.5);
  L(395,61,...hand(half,38),gold,5);
  L(395,61,...hand(elapsed,35),mint,2.5);
  C(...hand(half,38),3.6,gold);
  C(395,61,4,ink);
  W(395,136,Number(half.toPrecision(4))+" μs",gold,18);
});

draw("induction",({x,z,y,t})=>{
  // One fixed clock for the linear flux ramp and its opposite,
  // rectangular emf. The plotted ordinate is a CHANGE per turn.
  const X=u=>34+1.9*u,F=p=>57-9*p,H=v=>124-v;
  W(24,15,"ΔΦ",blue,16);W(20,107,"ε",mint,18);
  for(let j=0;j<=10;j++)L(X(10*j),21,X(10*j),144,steel,1);
  L(X(0),57,X(100),57,dim,1.4);L(X(0),124,X(100),124,dim,1.4);
  P([[X(0),57],[X(z),F(x)],[X(100),F(x)]],blue,2.7);
  P([[X(0),124],[X(0),H(y)],[X(z),H(y)],[X(z),124],[X(100),124]],mint,2.7);
  const cursor=X(100*t);
  L(cursor,21,cursor,144,ink,1,true);
  C(cursor,F(x*Math.min(1,100*t/z)),4,blue);
  C(cursor,H(100*t<z?y:0),4,mint);
  W(175,12,"100 ms",dim,15);
  L(X(z),F(x),X(z),124,gold,1.4,true);
  coil(250,77,84,61,8,gold);
  P([[255,108],[255,134],[402,134],[402,119]],dim);
  P([[329,46],[329,29],[402,29],[402,40]],dim);
  W(285,21,"N = 50",gold,15);
  C(403,79,40,bg,dim);dial(403,83,y/20,"V",mint,30);
  sign(456,71,true,mint);sign(350,71,false,mint);
  if(x)A(292-9*x,77,292+9*x,77,blue,3);
  else L(255,77,329,77,blue,1.4,true);
});

draw("lenz",({x,y,t})=>{
  const dir=1-(x-1)%3,N=x<=3,b=100+dir*26*(2*t-1);
  magnet(b,81,!N);
  if(dir)A(100-43*dir,48,100+43*dir,48,ink);
  else W(100,46,"v = 0",dim);
  for(const p of [74,126])L(p,110,p,118,dim,1.7);
  L(74,114,126,114,steel,3);C(b,114,4,ink);
  coil(201,81,96,67,8,gold);
  P([[205,115],[205,139],[400,139],[400,126]],dim);
  P([[292,47],[292,21],[400,21],[400,34]],dim);
  // The blue arrow is the magnet's flux through the coil, not dΦ/dt.
  W(243,23,"Φ",blue,17);
  const h=(N?1:-1)*(33+(b-74)*.38);
  A(248-h,81,248+h,81,blue,3.5);
  C(400,80,46,bg,dim);dial(400,88,y*.74,"I",mint,34);
  sign(340,75,false,mint);sign(459,75,true,mint);
  if(dir)W(100,23,"v",ink,16);
});

draw("ac-generator",({x,y,w,t})=>{
  // Positive flux points right. One half-second trace stays fixed
  // while the coil and the cursor advance through the same phase.
  const angle=Math.PI*y*t,s=51*Math.sin(angle);
  for(const e of [-1,1]){
    R(93+e*71,28,26,104,e<0?red:blue);
    W(106+e*71,80,e<0?"N":"S",bg);
  }
  A(53,80,159,80,blue,2.6);L(106,25,106,132,dim,1.5,true);
  for(const d of [-1,1])L(106-s,80+d*30,106+s,80+d*30,gold,2.5);
  for(const d of [-1,1]){
    const front=d*Math.cos(angle)>=0,p=106+d*s;
    L(p,50,p,110,front?gold:dim,front?4:2);
    C(p,50,front?4.2:3,front?gold:dim);
  }
  W(110,14,"N = "+x,gold,16);W(110,145,"B = 0.5 T",blue,15);
  L(220,80,456,80,dim,1.2);
  for(let j=0;j<=5;j++)L(222+46*j,28,222+46*j,132,steel,1.2);
  const trace=u=>[222+230*u,80-2*w*Math.sin(Math.PI*y*u)];
  P(pathOf(168,trace),mint,2.6);
  L(222+230*t,29,222+230*t,132,ink,1,true);C(...trace(t),4.5,gold);
  L(461,80,461,80-2*w,gold,3);
  W(338,14,"ε (V)",mint,16);W(337,145,"0.50 s",dim,15);
});

draw("transformer",({x,z,y,t})=>{
  // Co-oriented winding voltages, shown on a common scale. The core
  // flux reverses every half cycle. Tick spacings on the current ruler
  // represent successive doublings of rms current.
  R(141,13,188,92,steel,dim,8);R(169,36,132,46,bg,dim);
  for(const [p,n,c]of [[154,x,gold],[316,z,mint]]){
    const count=n/50;
    for(let i=0;i<count;i++)R(p-23,60-5*count+i*10,46,8,"none",c,4);
  }
  const trace=(a,u)=>[a+96*u,60-12*(a>200?z/x:1)*Math.sin(turn*(1.5*u+t))];
  for(const [a,c]of [[17,gold],[365,mint]]){
    L(a,60,a+96,60,steel,1.2);
    P(pathOf(70,u=>trace(a,u)),c,2.3);
  }
  W(65,23,"12 V",gold,17);W(410,12,"6 Ω",mint,16);
  const d=40*Math.cos(turn*t);
  if(Math.abs(d)>.1)A(235-d,24,235+d,24,blue,2.5);
  W(235,59,"Φ",blue,17);
  W(46,131,"I₁ (A)",gold,17);W(117,131,"×2",dim,16);
  const pos=v=>168+28*(Math.log2(v)+5);
  L(168,121,448,121,steel,6);ticks(168,121,448,10,1,7);
  for(const n of [.125,.5,2,8,32])W(pos(n),142,n,dim,14);
  C(pos(y),121,4.8,gold,ink,1.5);
});

draw("mass-spec",({x,y,t})=>{
  // E points down and both fields point into the page. The magnetic force
  // on the selected positive ion points up. Neither its velocity nor the
  // tangent changes abruptly as the electric force ceases at the slit.
  const X=256,Y=128,scale=2.4,r=scale*y/2,hit=Y-2*r;
  const arc=u=>[X+r*Math.sin(Math.PI*u),Y-r*(1-Math.cos(Math.PI*u))];
  R(261,7,203,145,"#10243a",steel,8);
  for(const a of [284,325,381,432])for(const b of [26,60,94,131])field(a,b,-1,steel);
  R(18,10,163,77,bg,steel,8);
  W(99,31,"E = "+x+" kV/m",gold,16);
  W(99,63,"B = 0.2 T",blue,16);
  R(15,122,22,12,steel,dim);
  R(44,100,137,6,red);R(44,150,137,6,blue);
  W(31,102,"+",red);W(31,147,"−",blue);
  for(const a of [63,114,165])field(a,128,-1,blue);
  A(89,128-x/2,89,128+x/2,gold,2);A(139,128+x/2,139,128-x/2,blue,2);
  // Film and ruler are vertical, with zero at the entrance.
  R(X-8,11,8,Y-18,dim,"none",1);R(X-8,Y+7,8,17,dim,"none",1);
  W(218,146,"cm",dim,14);
  for(let i=0;i<=45;i+=5){
    const h=Y-i*scale;
    L(X-8,h,i%10?241:235,h,ink,1.5);
    if(i&&i%10===0)W(218,h,i,ink,14);
  }
  L(37,Y,X,Y,mint,2.5);P(pathOf(64,arc),mint,2.5);
  A(184,Y,212,Y,mint,2);
  // At E/B the selected speed is 5E km/s. At this scale that is
  // 1.2E units per microsecond. Freeze each impact until 24 μs.
  const s=Math.min(24*t*1.2*x,X-37+Math.PI*r);
  const ion=s<X-37?[37+s,Y]:arc((s-X+37)/(Math.PI*r));
  C(...ion,5,mint);
  L(X-11,hit,X+3,hit,gold,4);
  for(const h of [hit,Y])L(X+6,h,364,h,dim,1,true);
  L(355,hit,355,Y,gold,2);
  for(const h of [hit,Y])L(349,h,361,h,gold,2);
  R(333,(Y+hit)/2-12,44,24,bg);
  W(355,(Y+hit)/2,"2r",gold,17);
  // The microscope samples only a five-centimetre strip of film.
  const start=5*Math.floor(y/5),H=d=>127-20*(d-start);
  R(385,8,74,144,bg,steel,8);
  L(424,27,424,127,dim,1.6);
  for(let i=0;i<=10;i++){
    const a=127-10*i;
    L(424,a,i%2?431:438,a,dim,1.6);
  }
  W(422,17,start+5,ink,15);W(422,141,start,ink,15);
  A(392,H(y),422,H(y),gold,3.4);C(395,H(y),3,gold);
});

draw("ampere-force",({x,y,t})=>{
  // A clockwise positive inclination gives +z (out of the page).
  // The vertical bracket is the perpendicular projection of the wire.
  const a=rad(x),p=atAngle(142,80,-58,a),q=atAngle(142,80,58,a);
  for(const h of [36,80,124])A(23,h,253,h,steel,2.7);
  W(45,16,"B",blue,17);
  if(x)P(pathOf(40,s=>atAngle(142,80,28,a*s)),violet,2.2);
  L(...p,...q,gold,6.5);A(142,80,...q,ink,3.1);wireDot(...p,...q,t,red);
  if(y)for(const [u,h]of [p,q])L(u,h,270,h,dim,1.3,true);
  L(270,p[1],270,q[1],gold,3.3);
  for(const h of [p[1],q[1]])L(264,h,276,h,gold,2);
  W(44,145,x+"°",gold,16);
  R(302,11,162,138,bg,steel,8);
  if(y){
    C(347,74,21,bg,mint,2.5);C(347,74,6,mint);
  }else W(347,74,"0",dim,21);
  W(349,120,"F (N)",mint,16);
  L(401,31,401,129,steel,8);
  for(let i=0;i<=6;i++){
    const h=129-98*i/6;
    L(409,h,i%2?414:420,h,dim,1.6);
    if(i%2===0)W(440,h,i/20,ink,14);
  }
  C(401,129-98*y/.3,5,mint,bg,1.5);
});

draw("motional-emf",({x,z,y,t})=>{
  const b=Math.abs(z);
  // Doubling field strength doubles the density of the same dot or
  // cross, without changing its sign. Only the moving rod separates charge.
  for(let i=0;i<6;i++)for(let n=0;n<4;n++){
    if(b===1||(i+n)%2===0)field(42+43*i,32+32*n,-Math.sign(z),blue);
  }
  const p=149+x*15*(2*t-1);
  R(p-10,18,20,122,steel,ink,5);
  if(x){
    A(p,80,p+17*x,80,gold,3.1);
    for(const d of [-1,1]){
      const pos=y*d<0;
      sign(p,80+d*48,pos,pos?red:blue,11);
    }
  }else W(148,80,"0",ink,16);
  W(51,147,b+" T",blue,15);
  R(301,12,165,136,bg,steel,11);
  dial(383,98,y/2,"V",mint,58);
  W(383,26,"0",dim,15);W(322,102,"−2",blue,15);W(445,102,"+2",red,15);
});

draw("rail-rods",({x,z,y,w,t})=>{
  // Hold the measured state at t = 2 s, including in reduced motion.
  // Only the conventional current moves. The faint pair marks t = 0.
  const px=35,start=45,front=start+3*px,a=start+2*x*px,b=front+2*z*px;
  const top=68,bottom=top+px,m=(a+b)/2;
  W((start+front)/2,13,"0 s  ·  3 m",dim,15);
  W(408,16,"t = 2 s",ink,17);
  // The current scale stays visible when motion is suppressed.
  W(181,17,"I (A)",ink,15);
  L(209,17,314,17,steel,6);ticks(209,17,314,15,5,8);
  L(251,7,251,27,gold,2.4);C(209+70*w,17,4.5,mint,ink,1.3);
  W(335,17,"1.5",dim,14);
  for(const p of [start,front]){
    L(p,22,p,118,dim,1,true);
    R(p-5,59,10,53,"none",steel);
  }
  L(start,22,front,22,dim,1.5);
  for(const [from,to,h,c] of [[start,a,34,gold],[front,b,48,mint]]){
    A(from,h,to,h,c,3);L(to,h,to,59,c,1.5,true);C(from,h,3,c);
  }
  R(a,top,b-a,px,"#14374a");
  for(let i=0;i<11;i++)field(start+px*(i+.5),85,-1,blue);
  for(const h of [top,bottom]){
    L(23,h,454,h,dim,6);
    for(const p of [23,454])C(p,h,4,steel,dim);
  }
  for(const [p,c] of [[a,gold],[b,mint]]){
    R(p-6,56,12,59,c);
    for(const h of [top,bottom])C(p,h,3,bg);
    L(p,119,p,148,c,1.5);
  }
  if(w){
    const s=Math.sign(z-x)*Math.min((b-a)*.29,23);
    A(m+s,top,m-s,top,ink,3);A(m-s,bottom,m+s,bottom,ink,3);
    const progress=(w*4*t)%1,u=z>x?progress:1-progress;
    C(a+(b-a)*u,bottom,3.5,mint);
    C(b-(b-a)*u,top,3.5,mint);
  }
  L(a,137,b,137,ink,1.5);
  const label=b-a<55?b+34:m;
  R(label-26,122,52,30,bg);
  W(label,137,y+" m",ink,17);
});

draw("coil-torque",({x,y})=>{
  // Clockwise is positive. The dot and cross set the current so the
  // driving torque opposes the spring. n is the chosen geometric normal.
  const a=rad(x),p=atAngle(121,79,57,a-Math.PI/2),q=atAngle(121,79,57,a+Math.PI/2);
  for(let j=0;j<3;j++)A(15,32+j*47,235,32+j*47,steel,3);
  W(32,15,"B",blue,16);W(40,143,x+"°",mint,16);
  L(...p,...q,gold,5);field(...p,-1,gold);field(...q,1,gold);
  P(pathOf(72,u=>atAngle(121,79,3+19*u,u*(turn*3+a))),violet,1.7);
  A(121,79,...atAngle(121,79,50,a),mint,3.1);C(121,79,4,ink);
  if(x)P(pathOf(40,u=>atAngle(121,79,35,u*a)),mint,1.6);
  R(253,9,213,141,bg,steel,10);
  const fieldEnd=290+510*.3*Math.sin(a),springEnd=290+510*.1*a;
  W(269,36,"B",blue,15);W(269,63,"k",violet,16);
  for(const [h,p,c]of [[36,fieldEnd,blue],[63,springEnd,violet]]){
    L(290,h,443,h,steel,7);L(290,h,p,h,c,6);C(p,h,3.4,ink);
  }
  for(const [p,h]of [[fieldEnd,36],[springEnd,63]])L(p,h+4,p,83,dim,1,true);
  A(springEnd,83,fieldEnd,83,mint,2.5);
  const u=290+153*(y-.15)/.01;
  L(290,112,443,112,steel,5);ticks(290,111,443,10,5,8);
  if(y>=.15)C(u,112,4.6,mint);
  else A(304,112,278,112,mint,2.5);
  W(291,135,"0.15",dim,14);W(443,135,"0.16",dim,14);W(367,135,"N·m",mint,15);
});

draw("hall-effect",({x,y,t})=>{
  // The moving bead denotes conventional current, not the sign or
  // drift direction of the unknown carriers. Keep both probe leads fixed.
  R(42,39,202,77,"#182e4d",dim);
  L(19,78,265,78,steel,4);A(14,78,68,78,gold,3.5);
  W(24,54,"I",gold,16);wireDot(74,78,245,78,t*2,gold);
  const count=Math.round(Math.abs(x)*10);
  for(let n=0;n<count;n++){
    const a=61+40*Math.floor(n/2),h=n%2?100:55;
    field(a,h,Math.sign(x),blue);
  }
  P([[147,39],[147,21],[358,21],[358,31]],red);
  P([[147,116],[147,143],[358,143],[358,121]],blue);
  for(const [h,c]of [[39,red],[116,blue]])C(147,h,4,c);
  W(68,136,x+" T",blue,16);
  R(291,28,169,103,bg,steel,10);
  dial(376,86,y/6,"mV",mint,43);
  L(310,119,442,119,steel,5);ticks(310,119,442,12,3,6);
  L(376,110,376,126,ink,1.5);
  C(376+11*y,119,4.5,mint,bg,1.3);
  W(311,85,"−6",dim,15);W(441,85,"+6",dim,15);
});

draw("current-balance",({x,y})=>{
  // The force arrows share a scale. Only the magnet block can lift.
  // At zero support the weight remains and the fixed lead does not rise.
  const F=.09*x,G=.03*9.8,h=121-185*Math.max(0,F-G),k=144;
  R(35,121,239,16,steel,dim);
  R(77,h-68,163,68,steel,dim,7);
  for(const a of [94,132,172,222])field(a,h-52,1,blue);
  for(const a of [48,262]){
    R(a-4,39,8,80,dim);C(a,39,6,bg,ink);
  }
  L(22,39,290,39,gold,4);
  A(71,18,71+x*37,18,ink,2.7);W(49,18,"I",gold,17);
  if(x){
    A(113,39,113,39+k*F,red,3.1);
    A(153,h-6,153,h-6-k*F,mint,3.1);
  }
  A(195,h-55,195,h-55+k*G,gold,3.1);
  if(y)A(230,121,230,121-k*y,blue,3.1);
  W(153,148,"30 g",gold,15);
  R(301,9,165,142,bg,steel,10);
  dial(384,76,y/.15-1,"N",blue,47);
  L(321,116,446,116,steel,6);ticks(321,116,446,9,3,8);
  if(y>.045)A(428,116,456,116,blue,2.5);
  else C(321+125*y/.045,116,5,blue,ink,1.3);
  W(321,136,"0",dim,14);W(433,136,"45 mN",dim,14);
});

draw("eddy-current",({x,y,t})=>{
  // The arrows belong to the moving cart. The power ruler retains
  // the final 0.25 s sample, never the larger instantaneous peak at t=0.
  const k=x*.25/.45,v=4*Math.exp(-k*t),a=82+165*(1-Math.exp(-k*t))/k;
  R(19,99,288,28,"#59382f",gold,5);
  L(23,96,303,96,dim,3);
  magnet(a,70);
  for(const s of [-1,1]){
    C(a+s*31,89,6,steel,dim);
    const p=a+s*26;
    C(p,113,10,"none",gold,1.6);A(p-6*s,104,p+6*s,104,gold,1.5);
  }
  A(a,22,a-6.2*x*v,22,red,3);
  A(a,40,a+18*v,40,mint,3);
  W(11,22,"F",red,16);W(23,44,"v",mint,16);
  L(80,144,248,144,steel,5);C(80+168*t,144,4,blue);
  W(34,144,"0 s",dim,14);W(283,144,"0.25 s",dim,14);
  R(326,11,143,139,bg,steel,9);
  W(397,28,"P (0.25 s)",gold,16);
  L(340,55,450,55,steel,7);ticks(340,54,450,6,2,8);
  C(340+110*y/6,55,4.5,gold);
  W(341,74,"0",dim,14);W(442,74,"6 W",dim,14);
  L(340,108,450,108,steel,7);ticks(340,107,450,10,5,8);
  if(y>=5.2)C(340+1100*(y-5.2),108,4.5,gold);
  else A(356,108,332,108,gold,2.5);
  W(353,130,"5.2",dim,15);W(439,130,"5.3 W",dim,15);
});

draw("em-polarization",({x,y,t})=>{
  // Project the INCIDENT PEAK field onto the receiver, then square
  // its normalized amplitude. Mean power is stationary during playback.
  const a=rad(x)-Math.PI/2,u=x===90?0:Math.cos(rad(x)),p=atAngle(220,76,52*u,a);
  L(14,76,132,76,steel,1.5);
  wave(14,134,76,36,2,-turn*t,blue,2.5);
  A(38,118,38,34,blue);W(38,17,"E",blue,17);
  C(220,76,62,bg,steel);
  L(220,24,220,128,dim,1.5,true);
  A(220,76,220,24,blue);
  L(...atAngle(220,76,-52,a),...atAngle(220,76,52,a),gold,5.5);
  L(220,24,...p,dim,1.8,true);
  A(220,76,...p,mint,3.5);C(220,76,3.8,ink);
  W(122,144,x+"°",gold,16);
  R(297,10,169,140,bg,steel,12);
  for(const [h,c,label,f]of [[32,blue,"E",u],[65,mint,"P",y/100]]){
    W(314,h,label,c,16);
    L(334,h,448,h,steel,8);if(f)L(334,h,334+114*f,h,c,6);
    C(334+114*f,h,4,ink);
  }
  L(319,108,443,108,steel,7);ticks(319,106,443,10,5,8);
  L(381,95,381,117,gold,2.7);
  if(y<=20)C(319+6.2*y,108,5,mint,bg,1.5);else A(419,108,454,108,mint);
  for(const [a,u]of [[319,0],[381,10],[439,"20%"]])W(a,131,u,a===381?gold:dim,15);
});

draw("antenna-resonance",({x,z,y,t})=>{
  const a=35,p=a+3.3*x,end=p+3.3*z;
  L(31,13,31,147,dim,6);
  for(let j=0;j<7;j++)L(28,19+j*19,16,30+j*19,dim,1.5);
  // The current envelope is maximum at the feed and zero at the open end.
  L(a,79,end,79,steel,1.5,true);
  P(pathOf(56,u=>[a+(end-a)*u,79-47*Math.cos(u*Math.PI/2)]),mint,2.5);
  W(59,16,"I",mint,16);
  R(a,79,p-a,14,dim,"none",2);
  if(z)R(p,82,end-p,8,gold,"none",2);
  L(p,76,p,96,ink,1.6);C(end,86,4.5,gold);
  P([[a,102],[a,112],[end,112],[end,102]],blue,1.8);
  ticks(a,112,end,(x+z)/5,2,6);
  W((a+end)/2,134,"λ / 4",blue,16);
  W(239,24,x+" + "+z+" cm",ink,16);
  R(317,20,147,119,bg,steel,10);
  L(329,76,452,76,dim,1.2);
  const signal=u=>[329+123*u,76-28*Math.sin(turn*y*.008*u)];
  P(pathOf(110,signal),violet,2.6);C(...signal(t),4,violet);
  W(390,120,"8 ns",dim,16);
});

draw("compass-field",({x,y})=>{
  const east=[0,15,10,20,30,10][x],north=[0,0,-25,30,0,-35][x];
  // One cell is 5 μT. Use the same head-to-tail construction and clockwise
  // bearings that the learner will need in the unknown-field trial.
  for(let i=0;i<=15;i++)L(66+10*i,14,66+10*i,144,steel,1);
  for(let i=0;i<=13;i++)L(66,14+10*i,216,14+10*i,steel,1);
  const X=96+2*east,Y=74-2*north;
  L(96,134,X,134,dim,1.3,true);L(X,134,X,Y,dim,1.3,true);
  A(96,134,96,74,blue,3.5);
  A(96,74,X,Y,gold,3.5);
  A(96,134,X,Y,mint,3.5);
  C(96,134,4,ink);C(X,Y,4,gold);
  L(175,100,185,100,ink,2);L(175,96,175,104,ink,2);L(185,96,185,104,ink,2);
  W(180,121,"5 μT",ink,15);
  W(33,87,"30",blue,17);W(33,108,"μT",blue,17);
  L(235,12,235,148,steel,2);
  const needle=(d,r)=>atAngle(356,80,r,rad(d)-Math.PI/2);
  C(356,80,54,bg,steel,3);
  for(let i=0;i<360;i+=10)L(...needle(i,54),...needle(i,i%30?49:44),i%30?steel:dim,2);
  P(pathOf(36,u=>needle(y*u,33)),mint,2);
  for(const [i,s] of ["N","E","S","W"].entries())W(...needle(90*i,66),s,ink,16);
  for(const k of [0,180])P([needle(y+k,43),needle(y+k-90,7),needle(y+k+90,7)],k?blue:red,1,k?blue:red,true);
  C(356,80,5,gold);
});

draw("electromagnet",({x,z,y,w,t})=>{
  // Each group stands for fifty turns. Gap lines show relative
  // excitation, not a numerical lifting force or a failure state.
  R(28,44,191,26,steel,dim,8);
  for(const a of [28,190])R(a,53,29,57,steel);
  const n=x/50;
  for(let j=0;j<n;j++)R(66+20*j,31,15,52,"none",gold,6);
  L(58,91,188,91,dim,1.7);A(61,91,61+28*z,91,gold,2.7);
  wireDot(61,91,61+28*z,91,t*2,ink);
  W(121,15,"N = "+x,gold,16);
  W(124,113,z+" A",ink,16);
  const count=1+Math.round(6*y/1200);
  for(let i=0;i<count;i++)for(const a of [43,205]){
    const p=a+4*(i-(count-1)/2);
    L(p,111,p,128,mint,1.9);
  }
  R(17,129,212,10,dim);
  R(249,9,220,143,bg,steel,9);
  W(280,29,"NI",mint,16);W(428,29,"1200 A",dim,15);
  L(270,50,450,50,steel,6);ticks(270,50,450,8,2,8);
  L(315,39,315,63,gold,2.4);C(270+.15*y,50,5,mint,bg,1.2);
  W(315,73,"300",gold,15);
  W(285,97,"P (W)",red,16);
  const scale=p=>270+180*Math.log1p(p)/Math.log(49);
  L(270,116,450,116,steel,6);
  for(const p of [0,1,2,4,8,16,32,48])L(scale(p),109,scale(p),121,dim,1.4);
  L(scale(4),104,scale(4),127,gold,2.4);
  C(scale(w),116,5,w>4?red:mint,bg,1.3);
  for(const n of [0,1,4,16,48])W(scale(n),138,n,n===4?gold:dim,15);
});

draw("dc-motor",({x,y,t})=>{
  // In the same 10 ms of steady motion, the rope rises by Rωt. A
  // stationary rotor can carry torque, while an unloaded rotor has none.
  const omega=Math.max(0,20*(6-20*x)),a=-.01*t*omega,n=Math.round(x*40);
  R(17,31,99,85,steel,dim,9);R(89,60,77,19,dim);
  C(149,68,34,bg,mint,3.5);
  for(let i=0;i<4;i++)L(149,68,...atAngle(149,68,31,a+i*turn/4),i?dim:gold,i?2.4:3.8);
  C(149,68,5,ink);W(53,60,"DC",ink,16);W(53,86,"6 V",ink,16);
  const y0=110+34*a;
  L(183,68,183,y0,gold,2.5);C(183,y0,4,bg,gold);
  for(let i=0;i<n;i++)R(166,y0+5+3.4*i,34,2.7,i%2?gold:"#d88e50","none",0);
  L(216,110,216,69,dim,1.2);L(211,y0,221,y0,mint,2.7);
  W(86,139,"10 ms",dim,15);
  const w=460*x,h=.8*omega;
  R(270,30,138,96,bg,steel,0);
  for(let i=1;i<=5;i++){
    L(270+23*i,30,270+23*i,126,steel,1);
    L(270,30+16*i,408,30+16*i,steel,1);
  }
  if(w&&h)R(270,126-h,w,h,"#18615b",mint,0);
  L(270,126,270+w,126,gold,4);L(270,126,270,126-h,blue,4);
  C(270+w,126-h,4,mint);
  W(248,32,"ω",blue,18);W(412,144,"τ",gold,18);
  W(448,14,"P",mint,17);
  L(448,26,448,126,steel,7);C(448,126-10*y,5,mint,bg,1.4);
});

draw("tangent-galvanometer",({x,y})=>{
  // Top view of a vertical coil in the north-south plane. Its axis
  // is east-west. Draw the field triangle on an independent grid.
  const u=118,a=rad(y)-Math.PI/2;
  C(u,80,53,bg,steel,3);
  for(let j=0;j<24;j++){
    const d=j*turn/24;
    L(...atAngle(u,80,j%3?47:42,d),...atAngle(u,80,52,d),j%3?steel:dim,2);
  }
  for(const v of [u-4,u+4])L(v,12,v,148,gold,2);
  for(const h of [15,145])R(u-9,h-4,18,8,steel,gold,3);
  W(91,16,"N",ink,16);W(90,145,"S",ink,16);
  W(189,80,"E",ink,16);W(45,80,"W",ink,16);
  P(pathOf(32,s=>atAngle(u,80,29,rad(y*s)-Math.PI/2)),mint,2);
  for(const d of [-1,1])A(u,80,...atAngle(u,80,d*46,a),d>0?red:blue,4);
  C(u,80,5,ink);
  L(226,14,226,146,steel,2);
  for(let i=0;i<=6;i++)L(278+27*i,40,278+27*i,119,steel,1);
  for(let j=0;j<=2;j++)L(278,49+27*j,440,49+27*j,steel,1);
  A(278,103,278,49,blue);A(278,49,278+.54*x,49,gold);
  A(278,103,278+.54*x,49,mint,3.5);
  W(278+.27*x,26,"Bᶜ",gold,16);W(253,76,"Bᴇ",blue,16);
  W(356,140,x+" mA",dim,16);
});

draw("cyclotron-frequency",({x,y,t})=>{
  // Only the receiver is visible. Do not imply a known orbital radius,
  // velocity, phase origin, or an integer number of revolutions.
  R(18,28,132,95,steel,dim,11);
  R(29,39,110,73,bg,steel,7);
  for(let i=0;i<4;i++)for(const h of [55,95])field(43+27*i,h,-1,blue);
  W(84,76,"?",ink,20);W(82,141,x+" T",blue,17);
  L(150,74,190,74,gold,3);C(165,74,6,steel,gold);
  R(182,10,286,141,bg,steel,9);
  const signal=u=>[201+248*u,63-32*Math.sin(turn*y*u/3)];
  for(let i=0;i<=6;i++)L(201+248*i/6,24,201+248*i/6,102,steel,1.2);
  for(let j=-2;j<=2;j++)L(201,63+19*j,449,63+19*j,j?steel:dim,1.2);
  P(pathOf(210,signal),mint,2.5);
  const [p,h]=signal(t);
  L(p,24,p,102,gold,1.7);C(p,h,4.3,gold);
  L(201,119,449,119,steel,5);ticks(201,119,449,24,4,9);
  C(201+248*y/24,119,4.5,mint);
  W(84,14,"⅓ μs",ink,15);W(201,137,"0",dim,15);W(418,137,"24 MHz",dim,15);
});

draw("mutual-induction",({x,y,t})=>{
  const delta=[0,-2,1,0,-1,3][x],ms=[0,40,10,20,10,60][x];
  const length=2.8*ms,h=85-10*y,end=85-16*delta;
  const signed=n=>(n>0?"+":"")+n;
  for(const from of [47,287]){
    for(let i=0;i<=6;i++)L(from+i*28,32,from+i*28,129,steel,1);
    L(from-18,85,from+184,85,dim,1,true);
    W(from-27,143,"ms",dim,14);
    for(let i=0;i<=3;i++)W(from+56*i,143,i*20,dim,15);
  }
  W(127,16,"ΔI₁ = "+signed(delta)+" A",gold,17);
  W(367,16,"ε₂ = "+signed(y)+" V",mint,17);
  P([[29,85],[47,85],[47+length,end],[231,end]],gold,3);
  L(47+length,85,47+length,end,dim,1,true);
  if(y)R(287,Math.min(h,85),length,Math.abs(h-85),"#1a625c","none",0);
  P([[269,85],[287,85],[287,h],[287+length,h],[287+length,85],[471,85]],mint,3);
  // Keep the sweep at 60 ms even for a 10 ms ramp.
  const now=60*t,u=Math.min(1,now/ms);
  for(const a of [47,287])L(a+2.8*now,33,a+2.8*now,128,dim,1.2,true);
  C(47+2.8*now,85-16*delta*u,4,ink);C(287+2.8*now,now<ms?h:85,4,ink);
});

draw("biot-savart-axis",({x,y})=>{
  // A side section uses one spatial scale for radius and axial
  // distance. Field out at the top and in at the bottom gives +x.
  const X=110,radius=3.8*x,p=X+3.8*5;
  L(60,80,244,80,dim,1.4,true);
  for(const s of [-1,1]){
    const h=80+s*radius;
    L(X,h,p,80,dim,1.5,true);
    C(X,h,5.8,bg,gold,1.6);
    if(s<0)C(X,h,2.5,gold);
    else for(const d of [-1,1])L(X-3,h+3*d,X+3,h-3*d,gold,1.6);
    L(61,h,X-8,h,steel,1.5);
  }
  L(66,80-radius,66,80,gold,2.4);L(60,80,72,80,gold,1.7);
  W(33,80-radius/2,"R",gold,17);
  L(X,80,X,152,dim,1.2,true);
  L(p,80,p,152,dim,1.2,true);
  P([[X,149],[X,154],[p,154],[p,149]],ink,1.8);
  W(168,143,"5 cm",ink,15);
  L(p,116,p,80,dim,2.6);C(p,80,5,ink);
  A(p,80,p+.57*y,80,mint,3.5);
  W(192,31,"0.8 A",gold,16);
  R(270,8,196,144,bg,steel,10);
  dial(366,74,y/100-1,"B (μT)",mint,48);
  L(294,115,444,115,steel,6);ticks(294,115,444,15,5,8);
  if(y>=180)C(294+10*(y-180),115,4.5,mint);
  else A(310,115,285,115,mint);
  W(297,135,"180",dim,15);W(440,135,"195",dim,15);
});

draw("solenoid-field",({x,y})=>{
  // A nonmagnetic casing masks BOTH windings and their end positions.
  // The visible rail origin belongs to the displaced ruler, not the coil.
  const X=u=>118+7*u,p=X(x);
  R(15,44,275,57,steel,dim,12);
  R(26,51,253,43,bg,steel,5);
  for(const a of [31,272])for(const h of [59,86])C(a,h,2.6,dim);
  L(13,73,278,73,steel,2.5);
  L(13,73,p,73,dim,3);C(p,73,6,mint,bg,1.5);
  L(p,39,p,67,gold,2);
  A(p,37,p+50*y,37,mint,3.3);
  L(p,80,p,112,gold,1.7);R(p-6,96,12,15,gold,bg,2);
  L(X(-12),122,X(16),122,dim,2);
  for(let n=-12;n<=16;n++)L(X(n),122,X(n),n%2?117:113,n===0?gold:dim,1.5);
  for(let n=-12;n<=16;n+=4)W(X(n),138,n<0?"−"+(-n):n,n===0?gold:ink,14);
  W(265,138,"cm",dim,15);W(58,16,"1 A",gold,16);
  R(304,11,162,136,bg,steel,10);
  dial(385,91,y/.65-1,"B (mT)",mint,53);
  W(329,94,"0",dim,15);W(442,94,"1.3",dim,15);
});

draw("em-spectrum",({y,t})=>{
  // Switch the ruler, never the wavelength law. The 200 mm and 210 mm
  // calibrations use exactly the same zoom, including the crests.
  const span=y>250?10000:y>=100?1000:y>=10?50:y>=1?10:3;
  const x0=40,x1=440,k=span/y,lambda=(x1-x0)/k,a=x0+lambda*(.75+t),b=a+lambda;
  R(22,40,18,71,steel);R(440,40,18,71,steel);
  L(x0,74,x1,74,steel,1,true);
  wave(x0,x1,74,30,k,-turn*t,mint,2.5);
  W(127,17,"λ = "+y+" mm",gold,17);
  W(349,17,(Number.isInteger(300000/y)?"":"≈ ")+Number((300000/y).toPrecision(6))+" MHz",ink,17);
  for(const p of [a,b]){
    C(p,44,4,gold);L(p,48,p,108,gold,1.5,true);
  }
  P([[a,109],[a,117],[b,117],[b,109]],gold,2.5);
  L(x0,126,x1,126,dim,1.5);
  for(let i=0;i<=20;i++)L(x0+20*i,126,x0+20*i,i%5?130:134,dim,1.4);
  for(let i=0;i<=4;i++)W(x0+100*i,145,i*span/4,ink,14);
  W(16,145,"mm",dim,14);
});

draw("photoelectric",({x,y,t})=>{
  // A dark detector is ambiguous. All metal surfaces and trajectories
  // BEFORE the retarding grid are hidden, even after the reading.
  const c=x===5?gold:x===6?mint:violet,pass=y===1;
  R(15,43,34,61,steel,dim,7);R(43,51,11,45,dim);
  R(54,55,10,37,bg,c,2);
  W(37,23,"光源",ink,15);
  for(let j=0;j<3;j++)wave(65,183,56+17*j,5,x/1.8,-turn*t,c,2);
  // Keep the ultraviolet region distinct even when hues look alike.
  for(let f=5;f<=12;f++){
    const a=24+18*(f-5);
    R(a,119,14,16,f===5?gold:f===6?mint:violet,"none",2);
    if(f>=8)L(a+2,123,a+12,123,bg,2);
    if(f===x)R(a-2,116,18,22,"none",ink,2);
  }
  W(57,148,"f",dim,15);W(124,148,"UV",violet,14);
  R(184,29,247,88,bg,dim,19);
  R(185,29,98,88,steel,dim,13);
  for(const u of [195,273])L(u,37,u,108,dim,2);
  W(232,17,"密封",ink,15);W(233,73,"?",ink,25);
  for(let j=0;j<7;j++)L(293,38+11.5*j,304,38+11.5*j,red,3.6);
  W(300,17,"阻止格子",red,15);W(298,138,"−0.50 V",red,16);
  W(413,17,"コレクター",ink,15);
  R(393,41,13,64,dim,gold);
  L(406,73,438,73,dim,3);
  C(445,73,16,bg,pass?mint:dim,2);
  if(pass){
    L(309,78,392,78,mint,2.4,true);
    C(309+82*t,78,5,mint,ink,1.3);
    W(350,57,"e⁻",mint,16);
    C(445,73,9,mint);
  }else C(445,73,7,bg,dim,2);
  W(407,138,pass?"検出":"未検出",pass?mint:ink,16);
});

draw("halflife",({y})=>{
  // Each full segment represents 2.5 counts per second, not one
  // nucleus or a random event. Preserve a fractional final segment.
  const net=y-20;
  W(31,24,"試料",mint,16);W(402,24,"バックグラウンド",gold,16);
  R(131,19,14,10,ink,"none",1);W(185,24,"= 2.5 s⁻¹",dim,15);
  for(let k=0;k<64;k++){
    const a=17+(k%16)*18,b=41+Math.floor(k/16)*14;
    const fraction=Math.max(0,Math.min(1,net/2.5-k));
    if(fraction<1)R(a,b,14,10,steel,"none",2);
    if(fraction>0)R(a,b,14*fraction,10,mint,"none",1);
  }
  for(let k=0;k<8;k++)R(369+(k%4)*18,56+14*Math.floor(k/4),14,10,gold,"none",1);
  W(334,67,"+",ink,20);W(402,99,"20 s⁻¹",gold,15);
  R(61,114,378,13,steel);R(61,114,42,13,gold,"none",0);
  R(103,114,2.1*net,13,mint,"none",0);
  L(61+2.1*y,109,61+2.1*y,134,ink,2.7);
  W(29,120,"s⁻¹",dim,15);
  for(let i=0;i<=9;i++)W(61+i*42,144,i*20,dim,14);
});

draw("millikan",({x,z,y})=>{
  // The meter reports a continuous requirement. A free charge must be
  // an integer multiple of e. Draw a balanced force pair only then.
  const top=119-18*x,h=(119+top)/2,integer=Math.abs(y-Math.round(y))<1e-8;
  for(const [u,d,c]of [[top,-1,red],[119,1,blue]]){
    R(43,u+(d<0?-7:0),182,7,c,"none",1);
    for(let j=0;j<6;j++)sign(59+30*j,u+14*d,d<0,c,8);
  }
  L(24,top,24,119,dim,2);
  for(let j=0;j<=x;j++)L(19,119-18*j,29,119-18*j,gold,1.8);
  for(const p of [74,194])A(p,top+3,p,116,blue,1.5+.005*z/x);
  L(107,h,160,h,dim,1,true);C(134,h,5.5,gold);sign(134,h,false,bg,6);
  if(integer)C(134,h,8.3,"none",mint,1.6);
  W(121,149,x+" mm  ·  "+z+" V",dim,15);
  R(243,9,225,142,bg,steel,10);
  W(264,25,"n",mint,18);W(386,25,integer?"整数":"非整数",integer?mint:gold,16);
  L(264,57,444,57,steel,6);ticks(264,57,444,20,5,10);
  C(264+9*y,57,4,mint);
  for(let i=0;i<=4;i++)W(264+45*i,74,i*5,dim,14);
  const low=Math.min(Math.floor(y),19);
  L(269,110,364,110,steel,6);ticks(269,109,364,10,5,7);
  W(269,132,low,dim,15);W(364,132,low+1,dim,15);
  C(269+95*(y-low),110,4.3,integer?mint:gold);
  if(integer){
    A(410,113,410,87,mint);A(434,113,434,139,ink);
  }else{
    L(408,112,433,112,gold,2.4);
    L(412,123,429,100,gold,2.4);
    L(408,119,433,119,gold,2.4);
  }
});

draw("rutherford",({x,y,t})=>{
  // Exact repulsive hyperbola, with +b the height of the incoming
  // asymptote. Hyperbolic anomaly H decreases along the trajectory.
  const a=1.44*79/5,b=x,d=Math.hypot(a,b),Rmax=202;
  const X=150,Y=125,k=.51,edge=Math.acosh((Rmax-a)/d);
  const pos=H=>{
    const u=d+a*Math.cosh(H),v=b*Math.sinh(H);
    return [X-k*(a*u+b*v)/d,Y-k*(b*u-a*v)/d];
  };
  // Flight time multiplied by the common far-field speed is
  // a H + d sinh(H). Hold early arrivals at the outer screen.
  const elapsed=h=>a*h+d*Math.sinh(h);
  const maxTime=a*Math.acosh((Rmax-a)/a)+Math.sqrt((Rmax-a)**2-a*a);
  const target=Math.max(-elapsed(edge),elapsed(edge)-2*t*maxTime);
  let left=-edge,right=edge;
  for(let n=0;n<26;n++){
    const mid=(left+right)/2;
    if(elapsed(mid)>target)right=mid;else left=mid;
  }
  const h=Y-k*b;
  L(16,h,271,h,dim,1.4,true);L(25,h,25,Y,blue,2.5);
  L(20,Y,150,Y,steel,1.2,true);W(68,145,"b = "+b+" fm",blue,15);
  C(X,Y,7,red);sign(X,Y,true,bg,8);
  P(pathOf(110,u=>pos(edge*(1-2*u))),mint,2.6);
  C(...pos((left+right)/2),4.6,gold);
  W(70,22,"α · 5 MeV",gold,16);
  R(295,10,173,140,bg,steel,10);
  // The outgoing vector follows the far-field asymptote, not the
  // tangent at the edge of this small window. Spread 85–95 degrees.
  const p=d=>atAngle(381,88,48,-rad(d));
  L(324,88,439,88,dim,1.5);
  L(381,33,381,98,dim,1.5,true);
  P(pathOf(60,u=>p(180*u)),steel,2);
  A(381,88,...p(y),mint,3.3);C(381,88,3.5,ink);
  W(381,23,"90°",ink,15);
  L(316,114,446,114,steel,6);ticks(316,114,446,10,5,8);
  const diff=90-y;
  if(Math.abs(diff)<=5)C(381+13*diff,114,4.5,gold);
  else{
    const s=Math.sign(diff);A(381+51*s,114,381+73*s,114,gold,2.5);
  }
  for(const a of [95,90,85])W(381+13*(90-a),135,a+"°",a===90?ink:dim,14);
});

draw("blackbody",({x,z,y,w})=>{
  // Normalize the spectrum to its own peak. Absolute luminosity has
  // a separate scale so a radius change cannot shift the peak.
  const tint=x<5500?"#ffe3bf":x>6500?"#d8e9ff":ink;
  C(71,74,20*z,tint,dim,1.4);L(71,74,71+20*z,74,steel,2);
  W(71,15,x+" K",ink,16);W(71,140,"R × "+z,dim,16);
  const law=l=>{
    const r=l/y,k=4.9651142317;
    return Math.expm1(k)/(r**5*Math.expm1(k/r));
  };
  const X=l=>155+.23*(l-180),H=l=>125-91*law(l);
  R(X(390),29,X(430)-X(390),96,"#184c4e","none",0);
  axes(155,125,X(980),99);
  W(246,14,"Bλ / Bₘₐₓ",dim,15);
  L(151,34,159,34,dim,1.6);
  W(141,34,"1",dim,14);W(141,125,"0",dim,14);
  P(pathOf(150,u=>[X(180+800*u),H(180+800*u)]),gold,2.5);
  L(X(y),34,X(y),125,dim,1.2,true);C(X(y),34,4,ink);
  for(const n of [200,400,600,800])W(X(n),142,n,dim,14);
  W(331,142,"nm",dim,15);
  R(353,8,116,144,bg,steel,10);W(411,23,"L / L₀",mint,16);
  L(381,42,381,132,steel,5);L(438,42,438,132,steel,5);
  for(const n of [0,10,20]){
    const h=132-4.5*n;W(364,h,n,dim,14);L(375,h,381,h,dim,1.5);
  }
  C(381,132-4.5*w,4.5,mint);
  for(const n of [4,5]){
    const h=132-45*(n-3.5);L(420,h,448,h,gold,2);W(456,h,n,gold,14);
  }
  if(w>=3.5&&w<=5.5)C(438,132-45*(w-3.5),4.5,mint);
  else if(w>5.5)A(438,54,438,36,mint);
  else A(438,120,438,139,mint);
});

draw("radiation-shielding",({x,y,t})=>{
  // Thickness is the horizontal chord of a sliding wedge at the beam
  // height. Only the beam term is attenuated. The detector adds its
  // own constant background downstream.
  const X=93,Y=76,h=Y-4.5*x,end=X+11*x,signal=y-5;
  R(16,50,32,53,steel,dim);R(45,66,20,20,dim);
  P([[X,h],[X,h+54],[X+132,h+54]],dim,1.6,steel,true);
  for(let i=1;i<6;i++)L(X+22*i,h+9*i,X+22*i,h+54,dim,1.1);
  L(65,Y,X,Y,violet,6);
  if(x)L(X,Y,end,Y,gold,3);
  L(end,Y,270,Y,violet,6*Math.sqrt(signal/160));
  for(const p of [X,end])L(p,Y-6,p,Y+6,bg,2.3);
  C(end+(269-end)*t,Y,2.8,violet);
  L(X,h,78,h,gold,2);C(78,h,4.2,gold);
  W(40,125,x+" cm",gold,15);
  R(269,50,14,58,dim);W(223,16,"BG +5",gold,15);
  A(244,27,275,49,gold,2.4);
  R(91,141,190,9,steel,"none",0);
  R(91,141,5,9,gold,"none",0);R(96,141,signal,9,violet,"none",0);
  L(91+y,137,91+y,153,ink,2.4);
  R(306,11,157,137,bg,steel,9);
  W(386,31,"s⁻¹",mint,17);
  for(let i=0;i<=8;i++){
    const x=324+15*i;
    L(x,72,x,i%2?82:90,dim,i%2?1.4:2);
    if(i%2===0)W(x,109,5+2.5*i,ink,15);
  }
  L(324,72,444,72,dim,1.8);L(384,50,384,93,gold,2.6);
  if(y<=25){
    const p=324+6*(y-5);
    A(p,47,p,72,mint);C(p,47,3.3,mint);
  }else A(423,57,452,57,mint);
});

draw("cathode-ray-em",({x,y,t})=>{
  // The magnetic field starts at the muzzle. A downward-moving
  // electron turns left. One common clock covers one period at 1 mT.
  const B=[0,1,1,2,2,3,2][x],r=16*y,X=315,Y=74,a=X-r;
  R(156,9,224,143,bg,steel,9);
  for(let i=0;i<4;i++)for(let j=0;j<3;j++)field(181+i*57,32+j*38,-1,steel);
  R(15,13,116,131,bg,steel,8);
  W(73,31,"e⁻",mint,18);
  W(73,65,50*x+" V",gold,17);W(73,105,B+" mT",blue,17);
  for(let n=0;n<6;n++)R(33+14*n,78,10,8,n<x?gold:steel,"none",1);
  for(let n=0;n<3;n++)R(38+24*n,121,18,7,n<B?blue:steel,"none",1);
  L(315,132,203,132,dim,1.5);ticks(203,132,X,28,4,-6);
  R(302,14,26,26,steel,dim,4);sign(X,27,false,ink);
  L(X,40,X,Y,steel,11);L(X,40,X,Y,mint,2.5);
  C(a,Y,r,"none",mint,2.6);C(a,Y,3,ink);
  const p=atAngle(a,Y,r,B*t*turn);
  L(a,Y,...p,ink,1.2,true);C(...p,6,mint);sign(...p,false,bg,6);
  L(X-2*r,Y,X-2*r,132,gold,1.4,true);
  L(X-2*r,128,X-2*r,140,gold,3);
  for(const d of [0,2,4,6])W(315-16*d,148,d,dim,14);
  A(424,104,397,104,gold,2.1);A(424,104,451,104,gold,2.1);
  W(424,82,"2r",gold,17);W(424,126,"cm",ink,15);
});

draw("spectroscopy",({x,y,t})=>{
  const a=[0,1,3,.5,1.2,2][x],b=[0,3,6.1,2,3.7,6][x];
  const pos=e=>18+20*e;
  W(120,13,"E (eV)",ink,15);
  for(const [e,c]of [[a,gold],[b,blue]]){
    L(70,pos(e),173,pos(e),c,3);W(43,pos(e),"−"+e,c,16);
  }
  A(107,pos(a),107,pos(b),mint);C(107,pos(a+(b-a)*t),5,gold);
  wave(124,219,pos((a+b)/2),6,1240/y,-turn*t,gold);
  spectrum(238,458,73,y);
  W(346,21,"ΔE = "+Number((b-a).toFixed(1))+" eV",gold,17);
  W(346,137,Number(y.toPrecision(4))+" nm",ink,17);
  const p=238+220*(y-200)/700;
  L(p,42,p,49,ink,2.5);
});

draw("solar-cell",({x,z,y,t})=>{
  // Time changes the duration of equivalent full sunlight, not the
  // illumination or the area of one module. Each square is 0.1 kWh.
  const u=66;
  C(u,59,22,gold);
  for(let k=0;k<12;k++)L(...atAngle(u,59,29,k*turn/12),...atAngle(u,59,37,k*turn/12),gold,2.2);
  for(let j=0;j<6;j++)R(21+16*j,111,12,11,j<z?gold:steel,"none",2);
  W(u,140,z+" h",gold,16);
  for(let k=0;k<10;k++){
    const a=135+(k<5?k:9-k)*30,b=27+44*Math.floor(k/5),on=k<x,c=on?blue:steel;
    R(a,b,25,35,on?"#164f78":bg,c,3);
    if(on){L(a+12.5,b,a+12.5,b+35,c,1);L(a,b+17.5,a+25,b+17.5,c,1);}
  }
  W(209,131,Number((x/10).toFixed(1))+" kW",blue,16);
  R(301,9,164,142,bg,steel,10);
  W(383,28,"E (kWh)",ink,16);
  for(let j=0;j<6;j++)for(let i=0;i<10;i++){
    R(317+22*j,112-7.5*i,19,5.8,i<x&&j<z?mint:steel,"none",1);
  }
  L(316+22*z*t,39,316+22*z*t,120,gold,2);
  W(383,135,y+" kWh",mint,15);
});

draw("geiger-statistics",({x,y})=>{
  // Integer Poisson masses relative to the mode, propagated both ways
  // to avoid underflow. All gates share one N/μ scale. Gold brackets
  // show the standard deviation, the two rails a fixed five percent.
  const mean=5*x,dx=360/mean,d=3.6*y,base=112;
  const p=[],bars=[];
  p[mean]=1;
  for(let n=mean;n>0;n--)p[n-1]=p[n]*n/mean;
  for(let n=mean+1;n<=1.55*mean;n++)p[n]=p[n-1]*mean/n;
  L(42,base,438,base,dim,1.5);
  for(let i=0;i<p.length;i++){
    const a=240+dx*(i-mean),height=64*p[i];
    if(a<45||a>435||height<.15)continue;
    const half=dx*.43;
    bars.push([a-half,base],[a-half,base-height],[a+half,base-height],[a+half,base]);
  }
  P(bars,mint,.4,"#279b87");
  L(240,45,240,base,ink,1,true);
  for(const a of [222,258])L(a,41,a,base,blue,2.1,true);
  W(74,19,"μ = "+mean,ink,16);
  W(394,19,"σ/μ = "+Number(y.toPrecision(4))+"%",gold,16);
  P([[240-d,41],[240-d,31],[240+d,31],[240+d,41]],gold,2.5);
  W(240,15,"±σ",gold,15);
  W(398,57,"±5%",blue,16);
  L(349,57,370,57,blue,2.1,true);
  for(const q of [.5,.75,1,1.25,1.5]){
    const a=240+(q-1)*360;
    L(a,base,a,base+6,dim,1.5);
    W(a,129,q,ink,14);
  }
  W(240,149,"N / μ",ink,14);
  W(87,57,"P / Pₘₐₓ",dim,14);
});

draw("atom-structure",({x,z,y,t})=>{
  const element={8:"O",11:"Na",12:"Mg"}[x],p=94;
  for(let n=0;n<3;n++)C(p,78,27+17*n,"none",steel,1.8);
  C(p,78,18,red);W(p,78,element,ink,15);
  for(let i=0;i<z;i++){
    const k=i<2?0:i<10?1:2,count=k===0?2:k===1?Math.min(z-2,8):z-10;
    const j=i-[0,2,10][k];
    C(...atAngle(p,78,27+17*k,(j/count+t)*turn),4.5,blue);
  }
  R(174,10,292,75,bg,steel,9);
  W(208,31,x+" p⁺",red,16);W(208,63,z+" e⁻",blue,16);
  // Matching slots cancel. Only unpaired charges have a bright rim.
  for(let i=0;i<13;i++){
    const u=247+16.4*i;
    if(i<Math.min(x,z))L(u,37,u,57,steel,2.6);
    for(const d of [1,-1]){
      const a=d>0?31:63,filled=i<(d>0?x:z);
      const extra=filled&&i>=Math.min(x,z),c=d>0?red:blue;
      C(u,a,6.4,filled?c:steel,extra?ink:"none",2);
      if(filled)sign(u,a,d>0,bg,7);
    }
  }
  W(196,113,"Q/e",ink,15);
  L(247,119,447,119,dim,1.5);ticks(247,119,447,10,5,-9);
  for(const d of [-5,0,5])W(347+20*d,141,d>0?"+5":d,ink,15);
  const a=347+y*20,c=y>0?red:y<0?blue:mint;
  A(a,94,a,117,c,3);C(a,94,3.8,c);
});

draw("bohr-hydrogen",({x,y,t})=>{
  // Each energy card has its own horizontal marker on a common
  // −13.6…0 eV scale. The wave window spans 1240 nm, so cycles = E/eV.
  const n=[0,3,6,2,4,5][x],m=[0,2,3,1,2,4][x];
  const level=k=>13.6/(k*k),at=k=>195-12*level(k);
  R(10,9,202,142,bg,steel,9);
  for(const [k,h,c] of [[n,29,gold],[m,130,mint]]){
    W(47,h,"n = "+k,c,16);
    W(143,h,"−"+Number(level(k).toPrecision(4))+" eV",ink,15);
  }
  for(const h of [50,110]){
    L(32,h,195,h,dim,1.4);
    for(let j=0;j<=13;j++)L(195-12*j,h-3,195-12*j,h+3,dim,1.2);
  }
  L(at(n),44,at(n),57,gold,3.7);
  L(at(m),103,at(m),116,mint,3.7);
  A(at(n),58,at(m),102,mint,2.6);
  C(at(n)+(at(m)-at(n))*t,58+44*t,4.5,gold);
  const lambda=1240/y,uv=lambda<380,ir=lambda>=760,c=uv?violet:ir?red:"#ff7567";
  const band=uv?"UV · ":ir?"IR · ":"λ = ";
  W(343,20,band+Number(lambda.toPrecision(4))+" nm",c,17);
  L(229,66,457,66,steel,1.3,true);
  wave(229,457,66,22,y,-turn*t,c,2.5);
  P([[229,94],[229,102],[457,102],[457,94]],dim,1.5);
  W(343,114,"1240 nm",dim,14);
  W(343,140,"ΔE = "+Number(y.toPrecision(4))+" eV",mint,17);
});

draw("matter-wave",({z,y,w,t})=>{
  // The wave pitch is enlarged on both sides of the slits. Distance
  // and screen fringe spacing have independent metre and millimetre scales.
  const X=129,Y=70,b=X+155*z,pitch=64*w,gap=29*y;
  W(65,16,"λ (nm)",blue,16);
  for(let j=0;j<=Math.ceil(104/pitch);j++){
    const x=18+(j+t)*pitch;
    if(x<123)L(x,37,x,103,blue,1.7);
  }
  const nm=u=>14+411*u;
  L(14,123,117,123,dim,1.8);
  L(nm(.13),114,nm(.13),131,gold,2.1);
  C(nm(w),123,4.5,blue,ink,1.3);
  W(nm(.13),143,"0.13",gold,15);
  for(const [a,h] of [[10,40],[57,26],[90,40]])R(X-4,a,8,h,dim);
  for(const a of [Y-16.5,Y+16.5])for(let j=0;j<4;j++){
    const r=4+(j+t)*pitch;
    P(pathOf(20,u=>atAngle(X+4,a,r,(u-.5)*1.24)),blue,1.5);
  }
  L(X+4,Y,b,Y,steel,1,true);
  R(b-3,8,21,124,steel);
  for(let k=-10;k<=10;k++)if(Math.abs(k*gap)<=59)L(b,Y+k*gap,b+15,Y+k*gap,mint,3.5);
  P([[b+22,Y],[b+30,Y],[b+30,Y+gap],[b+22,Y+gap]],mint,2.1);
  P([[X,131],[X,136],[b,136],[b,131]],gold,1.5);
  W((X+b)/2,148,z+" m",gold,16);
  const mm=d=>131-(d-.4)*233;
  W(433,17,"Δx (mm)",mint,16);
  L(425,38,425,131,dim,2.5);
  L(425,mm(.55),425,mm(.65),gold,6);
  for(const d of [.55,.65]){
    L(420,mm(d),432,mm(d),gold,1.8);
    W(453,mm(d),d,gold,15);
  }
  if(y<.4)A(410,109,410,134,mint);
  else if(y>.8)A(410,61,410,36,mint);
  else A(404,mm(y),423,mm(y),mint);
});

draw("x-ray-tube",({x,y,t})=>{
  // The spectral envelope is schematic. Both wavelength scales and
  // the scan trace originate solely at the observed cutoff.
  R(13,20,161,101,bg,steel,39);
  L(16,69,51,69,steel,10);R(44,47,11,45,dim);
  L(131,69,171,69,steel,11);
  L(115,38,147,100,gold,10);
  A(59,69,126,69,mint);W(86,44,"e⁻",mint,16);
  A(133,73,194,116,violet);W(92,140,x+" kV",ink,17);
  const at=w=>219+1.69*w,h=at(y),start=Math.floor(y/10)*10;
  const scan=u=>[h+(at(140)-h)*u,79-50*8*u*Math.exp(1-8*u)];
  axes(219,79,at(140),61);
  P(pathOf(80,scan),blue,2.3);C(...scan(t),3.3,ink);
  L(at(start),83,at(start+10),83,gold,4);
  L(h,71,h,87,gold,3.3);
  ticks(219,79,at(140),14,2,-7);
  W(219,101,"0",dim,14);W(455,101,"140",dim,14);
  W(337,101,"λ (pm)",ink,16);
  R(199,115,274,37,bg,steel,7);
  W(225,133,start,ink,15);W(448,133,start+10,ink,15);
  L(250,138,423,138,dim,1.5);ticks(250,138,423,10,5,12);
  L(250+17.3*(y-start),124,250+17.3*(y-start),143,gold,3.5);
});

draw("mass-energy",({x,y})=>{
  // The beam rotates about a fixed pivot, with the right pan lower
  // when it stores energy. Deflection is exaggerated, not a literal tilt.
  const input=["","2 Wh","4.5 kJ","3 W × 20 min","0.01 MJ","8 W × 10 min"][x];
  const X=240,Y=45,d=y*.145,w=Math.sqrt(150**2-d*d),e=Math.round(90*y);
  W(X,15,input+" = "+e+" J",gold,16);
  P([[X,Y],[214,108],[266,108]],dim,1.6,steel,true);
  R(203,108,74,8,steel);
  L(X-w,Y-d,X+w,Y+d,ink,3.8);C(X,Y,6.5,gold);
  for(const s of [-1,1]){
    const p=X+s*w,h=Y+s*d;
    C(p,h+4,4.2,"none",gold,1.6);
    for(const u of [-1,1])L(p,h+8,p+36*u,h+25,dim,1.7);
    R(p-45,h+25,90,36,steel,dim);R(p-39,h+30,78,26,bg);
    if(s>0)R(p-37,h+32,e*.0073,22,gold,"none",2);
    else W(p,h+43,"m₀",ink,16);
  }
  W(X,79,"Δm = ΔE / c²",ink,16);
  W(53,139,"Δm (pg)",mint,16);
  L(113,134,449,134,dim,1.5);ticks(113,134,449,12,3,8);
  for(let i=0;i<=120;i+=30)W(113+2.8*i,149,i,ink,14);
  L(113+2.8*y,125,113+2.8*y,139,mint,3.5);
});

draw("nuclear-chain-reaction",({x,y,t})=>{
  // Expected values need not be integers. Keep the five factors
  // visible at every animation phase and compare the final mean at 2×.
  const X=n=>67+51*n,Y=u=>132-.34*u;
  L(43,132,347,132,dim,1.5);
  for(const n of [1,2]){
    const a=Y(100*n),c=n===2?gold:dim;
    L(43,a,347,a,c,1.7,true);W(23,a,n+"×",c,15);
  }
  for(let n=0;n<=5;n++){
    const h=Y(100*x**n),a=X(n);
    R(a-14,26,28,106,"none",steel,4);
    R(a-12,h,24,132-h,n===5?mint:blue,"none",2);
    W(a,147,n,ink,15);
  }
  const n=Math.min(4,Math.floor(5*t)),s=5*t-n;
  const p=i=>[X(i),Y(100*x**i)];
  for(let i=0;i<5;i++)L(...p(i),...p(i+1),ink,1.6);
  C(X(n+s),Y(100*x**n*(1-s+s*x)),4.2,gold);
  W(96,15,"k = "+x,ink,16);
  R(357,9,113,143,bg,steel,8);
  W(410,22,"E[N₅]",mint,16);
  const fine=u=>86-4.2*(u-200);
  L(398,41,398,131,dim,1.7);
  for(let u=190;u<=210;u+=2){
    const a=fine(u),c=u===200?gold:dim;
    L(398,a,u%10?405:412,a,c,u===200?3:1.5);
    if(u%10===0)W(437,a,u,c,15);
  }
  if(y<190)A(380,110,380,134,mint);
  else if(y>210)A(380,62,380,38,mint);
  else A(370,fine(y),396,fine(y),mint);
});

})(window.ProbeLab.art.tools);
