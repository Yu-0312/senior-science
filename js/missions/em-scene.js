(function (art) {
  "use strict";
  const { mint, gold, blue, red, violet, ink, dim, steel, bg, L, A, C, R, P, W, S, wave, draw } = art;
// Schematic conventions: arrows on leads denote conventional current.
// Question marks denote sealed components. Hidden values only affect instrument output.
const turn=2*Math.PI, rad=a=>a*Math.PI/180;
const pathOf=(n,at)=>Array.from({length:n+1},(_,i)=>at(i/n));
const atAngle=(a,b,r,h)=>[a+r*Math.cos(h),b+r*Math.sin(h)];
function dial(a,b,k,label,c=mint,r=43){
  // k in [-1,1]; zero at centre. Keep the same scale as settings change.
  const pos=(u,l)=>[a+l*Math.sin(u*1.28),b-l*Math.cos(u*1.28)];
  P(pathOf(24,u=>pos(u*2-1,r)),steel,6);
  for(let s=-5;s<=5;s++)L(...pos(s/5,r-6),...pos(s/5,r+3),s?dim:ink,s?1:2);
  L(a,b,...pos(k,r-3),c,3); C(a,b,4,c);
  W(a,b+18,label,ink,14);
}
function wireDot(x,y,u,v,phase,c=mint){
  const s=((phase%1)+1)%1;
  C(x+(u-x)*s,y+(v-y)*s,3,c);
}
function unit(a,b,text,c=gold,d=56) {
  R(a-d/2,b-11,d,22,bg,c,4); W(a,b,text,c,13);
}
function cell(a,b,txt) {
  L(a,b-20,a,b+20,bg,7);
  L(a-17,b-6,a+17,b-6,red,3);L(a-10,b+6,a+10,b+6,blue,5);
  L(a,b-20,a,b-7);L(a,b+8,a,b+20);
  W(a+28,b-7,"+",red);W(a+28,b+8,"−",blue);
  if(txt)W(a-29,b,txt,ink,13);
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
function spectrum(u,v,h,lam,c){
  const shade=lam<380?violet:lam<450?"#9b93ff":lam<490?blue:lam<560?mint:lam<600?gold:lam<760?red:"#bf766e";
  const k=u+(v-u)*(Math.min(900,Math.max(200,lam))-200)/700;
  R(u,h-24,v-u,48,bg,steel);
  for(let i=1;i<7;i++)L(u+(v-u)*i/7,h+16,u+(v-u)*i/7,h+24,dim,1);
  L(k,h-21,k,h+20,c||shade,4);
  W(u+16,h+39,"UV",violet,12);W(v-16,h+39,"IR",red,12);
}

draw("coulomb",({x,y})=>{
  const a=240-13*x,b=240+13*x,d=Math.sign(y)*(y<0?Math.min(13*x-3,9*Math.sqrt(Math.abs(y))):9*Math.sqrt(Math.abs(y)));
  L(60,122,420,122,steel,4);
  for(const q of [a,b]){
    R(q-6,82,12,38,dim);R(q-17,114,34,8,steel);
    C(q,64,20,q===a?red:steel,ink,1);
    W(q,64,q===a?"+":"?",q===a?bg:ink,22);
  }
  L(a,29,b,29,dim,1,true); W(240,18,"r");
  A(a,95,a-d,95,mint);A(b,95,b+d,95,mint);
});

draw("ohms",({x,y,t})=>{
  R(77,32,320,93,"none",dim); cell(77,78,"12 V");
  unit(170,32,"6 Ω",violet);unit(397,78,x+" Ω");
  wireDot(100,125,365,125,-t);
  R(194,58,136,36,bg,steel);
  const ratio=x/(6+x);
  R(200,64,124*(1-ratio),24,violet);R(200+124*(1-ratio),64,124*ratio,24,gold);
  W(230,108,"6 Ω",violet,13);W(296,108,"R",gold,13);
  for(let n=0;n<3;n++)wave(432,432+5*y,62+14*n,3,1,t*turn,red);
});

draw("iv-measurement",({x,y,t})=>{
  R(68,40,182,83,"none",dim);cell(68,81,x+" V");unit(160,40,"R");
  C(250,81,19,bg,mint);W(250,81,"A",mint);
  wireDot(230,123,88,123,t*(1+Math.floor(y/15)));
  axes(310,123,448,104);W(320,18,"I");W(458,124,"V");
  L(310,118,310+18*x,123-y*1.25,mint,2,true);
  C(310,118,3,gold);C(310+18*x,123-y*1.25,5,mint);
});

draw("closed-circuit-emf",({x,y,t})=>{
  R(46,32,201,98,"none",dim);
  R(26,21,140,117,"none",steel);cell(46,80);unit(114,32,"r ?",violet);
  W(115,81,"6 V",ink,18);unit(247,83,"I",gold,42);
  if(x){A(177,32,229,32,gold);wireDot(232,130,59,130,t*(1+Math.round(x*3)));}
  R(306,29,132,103,steel);
  L(324,110,415,110,dim);
  R(328,110-11*y,83,11*y,mint);
  L(319,44,421,44,ink,2,true);W(369,19,"V",mint);
});

draw("resistors",({x,t})=>{
  const bus=(a,b,rows)=>{
    for(const q of [a,b])L(q,rows[0][0],q,rows[rows.length-1][0]);
    for(const [h,...parts] of rows){
      L(a,h,b,h);parts.forEach((n,k)=>unit(a+(b-a)*(k+.5)/parts.length,h,n+" Ω",n===3?gold:n===6?blue:mint));
    }
  };
  L(32,80,92,80);L(388,80,448,80);
  if(x===1){bus(92,223,[[80,3]]);bus(223,388,[[50,6],[110,12]]);}
  if(x===2)bus(92,388,[[50,3,6],[110,12]]);
  if(x===3)bus(92,388,[[34,3],[80,6],[126,12]]);
  if(x===4){bus(92,253,[[50,3],[110,6]]);bus(253,388,[[80,12]]);}
  for(const q of [32,448])C(q,80,6,bg,ink);wireDot(38,80,87,80,t);
});

draw("capacitor",({x,y})=>{
  R(69,36,180,88,"none",dim);cell(69,80,"12 V");unit(146,36,"600 Ω");
  L(249,70,249,90,bg,8);
  const v=Math.sqrt(y/72);
  for(const s of [-1,1]){
    L(221,80+s*10,277,80+s*10,s<0?red:blue,4);
    for(let n=0;n<Math.round(v*5);n++)C(226+11*n,80+s*20,3,s<0?red:blue);
  }
  R(304,98,136,13,steel);R(305,99,134*y/72,11,mint);
  L(372,94,372,115,gold);lamp(372,53,21,y>=36);W(372,131,"U",ink,14);
});

draw("wheatstone",({x,z,y,t})=>{
  const limbs=[[127,46,x],[313,46,z],[127,112,6],[313,112,6]];
  P([[220,14],[34,79],[220,144],[406,79]],dim,2,"none",true);
  limbs.forEach(([a,b,r])=>unit(a,b,r+" Ω",b<79?gold:violet));
  L(34,79,188,79,dim,1,true);L(252,79,406,79,dim,1,true);
  C(220,79,32,bg,mint);dial(220,85,y/2.5,"V",mint,25);
  C(34,79,4,ink);C(406,79,4,ink);W(241,15,"+",red);W(241,143,"−",blue);
});

draw("e-deflection",({x,z,y,w,t})=>{
  R(30,66,47,40);W(54,86,"e⁻",ink);
  R(106,23,290,8,red);R(106,138,290,8,blue);
  for(let j=0;j<6;j++) {
    W(122+50*j,13,"+",red);W(122+50*j,128,"−",blue);
  }
  L(76,86,446,86,dim,1,true);
  const p=u=>[106+290*u,86-24*y*u*u];
  L(76,86,106,86,mint);P(pathOf(32,p));
  for(let n=0;n<3;n++)C(...p((t*2+n/3)%1),4,mint);
  R(415,35,7,21);R(415,65,7,60);
  const fy=86-24*y*(1+2*19/290);
  L(396,86-24*y,415,fy,mint);
});

draw("circuit-sandbox",({x,z,y,w,t})=>{
  R(72,30,157,98,"none",dim);cell(72,78,"9 V");unit(151,30,z+" Ω");
  const bulb=(a,b)=>lamp(a,b,16,y>=4.5);
  if(x===1)bulb(229,80);
  if(x===2){bulb(229,55);bulb(229,103);}
  if(x===3){R(229,30,103,98,"none",dim);bulb(229,80);bulb(332,80);}
  wireDot(208,128,84,128,t*Math.ceil(2*w));
  dial(407,89,Math.min(1,w/1.25-1),"A",w<1?mint:red,39);
});

draw("kirchhoff",({x,y,t})=>{
  R(65,32,350,96,"none",dim);cell(65,80,"12 V");
  for(const [p,r,c] of [[177,"12 Ω",blue],[294,x+" Ω",gold],[415,"?",violet]]){
    L(p,32,p,128); C(p,32,4,c);C(p,128,4,c);
    unit(p,80,r,c);A(p,40,p,63,c);wireDot(p,96,p,123,t*2,c);
  }
  A(85,32,136,32,mint,1+y); W(108,16,"I",mint);
});

draw("meter-loading",({x,y})=>{
  R(64,25,150,110,"none",dim);cell(64,80);
  unit(214,51,"2 kΩ");unit(214,108,"2 kΩ");
  P([[214,80],[357,80],[357,135],[214,135]],blue);
  C(214,80,4,ink);C(214,135,4,ink);C(357,108,19,bg,blue);W(357,108,"V",blue);
  unit(288,80,x+" kΩ",blue,70);
  L(265,46,433,46,steel,10);L(265,46,433-1.68*y,46,mint,9);
  W(350,24,"V / V₀",mint,14); L(425,35,425,57,gold);
});

draw("electrostatic-shield",({x,y,t})=>{
  const a=121,q=a+11*x;
  for(const r of [36,80,124]){A(28,r,51,r,blue);A(248,r,279,r,blue);}
  C(a,80,60.5,steel,ink,1); C(a,80,54,bg);
  for(let j=-2;j<=2;j++)for(const d of [-1,1]){
    W(a+d*Math.sqrt(57**2-17**2*j*j),80+17*j,d<0?"−":"+",d<0?blue:red,13);
  }
  L(a,80,q,80,dim,1,true);C(a,80,3,dim);C(q,80,6,gold,bg);
  dial(374,98,Math.min(1,y/28-1),"E",gold,46);
});

draw("rl-transient",({x,y})=>{
  R(70,42,142,78,"none",dim);cell(70,81,"10 V");unit(147,42,"10 Ω");
  R(94,107,98,26,bg);coil(97,120,90,32,7,blue);W(144,85,"1 H",blue);
  const eta=Math.exp(-x/100);
  for(const [i,h,s,c] of [[0,eta,"V",blue],[1,1-eta,"I",gold],[2,y/2.5,"P",mint]]){
    const a=291+66*i;
    R(a,30,32,84,steel);R(a,114-h*84,32,h*84,c);W(a+16,133,s,c);
  }
});

draw("diode-rectifier",({x,z,y,w})=>{
  L(33,132,449,132,dim,1);L(33,16,33,132,dim,1);
  const h=v=>132-19*v;
  const sine=u=>[33+415*u,h(x*Math.abs(Math.cos(turn*2*u)))];
  P(pathOf(100,sine),dim,1.6);
  L(33,h(4.8),448,h(4.8),steel,1,true);
  // Constant-load linear discharge approximation between consecutive peaks.
  const points=[];
  for(let n=0;n<4;n++){
    const p=33+104*n;
    points.push([p,h(x)],[p+100,h(y)],[p+104,h(x)]);
  }
  P(points,mint,2.5);
  W(405,111,"ΔV",mint);
});

draw("semiconductor-led",({x,z,y,t})=>{
  const c=x===2?red:x===2.4?mint:blue,h=80-x*16,d=80+x*16;
  R(44,h-10,116,16,steel,c); R(44,d-6,116,16,steel,c);
  C(99,h+(d-h)*t,6,c); A(135,h+10,135,d-10,c,2);
  W(69,80,"E",ink);W(99,h-24,"e⁻",c);
  for(let n=0;n<z;n++)wave(184,443,30+100*(n+1)/(z+1),3,x*3,-turn*t,c,1.8);
});

draw("oscilloscope",({x,z,y,w,t})=>{
  R(65,15,350,130,bg,dim,8);
  for(let j=0;j<=10;j++)L(68+34.4*j,18,68+34.4*j,142,j===5?dim:steel,1);
  for(let n=0;n<=8;n++)L(68,18+n*15.5,412,18+n*15.5,n===4?dim:steel,1);
  const a=w*7.75;
  P(pathOf(180,u=>[68+344*u,80-Math.max(-62,Math.min(62,a*Math.sin(turn*y*u)))]),mint,2);
  if(a>62){W(438,27,"↑",red,22);W(438,134,"↓",red,22);}
  W(30,80,"0",dim);
});

draw("electrostatic-induction",({x,y})=>{
  const height=[0,3,18,6,4][x],q=[0,3,6,2,5][x],p=241-height*7;
  R(186,74,166,68,"none",dim,17);
  R(261,47,16,40);C(269,41,20,gold);W(269,40,"−",bg,22);
  R(p-86,29,86,25,steel,red);
  for(let n=0;n<q;n++)W(p-8-13*n,41,"+",red,15);
  L(p+2,60,248,60,dim,1,true);
  for(const s of [-1,1]){
    const end=[269+s*50*Math.sin(y*.26),84+50*Math.cos(y*.26)];
    L(269,84,...end,gold,5);C(...end,6,red);W(...end,"+",bg,12);
  }
});

draw("electric-heating",({x,y,t})=>{
  R(71,29,316,65,"none",dim);cell(71,60,x+" V");
  R(146,72,174,42,bg,steel,10);S(150,94,316,94,13,11,x>=9?red:gold);
  for(let k=0;k<4;k++){
    const a=162+k*42;
    P(pathOf(16,u=>[a+4*Math.sin(turn*(u-t)),66-u*(9+y*1.4)]),k%2?gold:red,1.7);
  }
  W(232,136,"12 Ω  ·  2 s",dim);
  wireDot(375,29,94,29,-2*t);
});

draw("household-circuit",({x,z,y,w})=>{
  for(const [i,v,label] of [[0,y,"A"],[1,w,"B"]]){
    const h=49+i*67;
    W(34,h,label);R(58,h-12,344,24,steel);
    const base=6+2*i;
    R(58,h-12,24*base,24,dim);
    let a=58+24*base;
    for(const [p,tag,c] of [[x,"L",gold],[z,"H",red]]){
      if((i===0)===(p>0)){
        const width=24*Math.abs(p)/100;
        R(a,h-12,width,24,c);W(a+width/2,h,tag,bg,14);a+=width;
      }
    }
    for(const u of [10,11])L(58+24*u,h-20,58+24*u,h+20,mint);
    W(440,h,"100 V",ink,13);
  }
});

draw("rlc-resonance",({x,y,t})=>{
  R(60,33,360,93,"none",dim);
  C(60,80,21,bg,blue);wave(47,73,80,6,1,-turn*t,blue);
  unit(149,33,"10 Ω",ink);R(211,17,74,32,bg);coil(213,33,70,26,6,violet);
  L(345,33,361,33,bg,6);
  for(const d of [-1,1])L(353+7*d,19,353+7*d,47,gold,3);
  L(116,84,390,84,steel,1);wave(116,390,84,0.27*y,x/600,-t*turn,mint,2.5);
  W(448,84,"I",mint);
});

draw("voltage-divider",({x,y})=>{
  R(72,23,142,114,"none",dim);cell(72,80,x+" V");
  unit(214,48,"3 kΩ");unit(214,111,"3 kΩ");
  P([[214,80],[334,80],[334,137],[214,137]],violet);
  unit(334,111,"?",violet,43); C(214,80,4,ink);
  L(214,80,410,80,mint);A(410,80,410,137,gold);
  dial(334,49,y/3.5-1,"V",mint,33);
});

draw("rc-timer",({x,y})=>{
  const d=72*Math.max(0,Math.min(y/3,1));
  R(206,22,200,121,steel,dim);R(218,34,176,109,bg);
  for(const s of [-1,1]){
    const a=306+s*(44+d/2);
    R(a-(44-d/2),35,88-d,108,steel,blue);
    L(306+s*(d+4),76,306+s*(d+4),100,ink,3);
  }
  R(66,23,52,110,bg,dim);R(71,128-y*11,42,y*11,mint);
  L(54,95,130,95,gold,2,true);W(152,95,"3 V",gold);
  C(306,28,4,y>=3?mint:red);
});

draw("electrolysis",({x,y,t})=>{
  const thick=y*.1;
  P([[96,74],[96,21],[362,21],[362,74]],dim);
  unit(229,21,"DC",ink);W(166,36,"+",red);W(293,36,"−",blue);
  R(52,72,356,63,"#11365b",blue);
  R(78,49,36,83,"#cd7455");R(351,49,22,83,dim);
  R(351-thick,72,thick,60,"#d59162");
  for(let i=0;i<3;i++){
    const p=134+((t+i/3)%1)*(187-thick);
    C(p,87+i*13,9,steel,blue);W(p,87+i*13,"+",ink,12);
  }
  W(207,58,"Cu²⁺",blue);A(239,58,280,58,blue);
});

draw("bode-low-pass",({x,z,y,w,t})=>{
  const ph=-turn*t;
  wave(18,152,44,23,1.5,ph,mint);wave(18,152,113,23,12,ph,gold);
  for(let k=0;k<z;k++){
    R(170+42*k,24,36,113,steel,dim);
    for(const h of [44,113])P([[177+42*k,h-6],[187+42*k,h-6],[198+42*k,h+8]],ink);
  }
  wave(309,462,44,23*10**(y/20),1.5,ph-z*Math.atan(200/x),mint);
  wave(309,462,113,23*10**(w/20),12,ph-z*Math.atan(4000/x),gold);
  W(87,80,"200 Hz",mint,14);W(85,148,"4 kHz",gold,14);
});

draw("wire-resistivity",({x,y})=>{
  const d=[0,.2,.5,.3,.8][x],l=[0,2,4,1,8][x];
  const a=57,b=57+30*l;
  L(a,28,b,28,dim,1,true);W((a+b)/2,16,"ℓ",ink);
  R(a,72-d*22,b-a,d*44,"#c27a50",gold,2);
  C(b,72,d*22,"#d7956a",gold);C(394,72,58*d,"#c27a50",gold);
  L(394-d*58,72,394+d*58,72,ink);W(394,132,"d");
  L(57,72+d*22,57,130,blue);L(b,72+d*22,b,130,blue);
  L(57,130,b,130,blue);unit((57+b)/2,130,"Ω",blue,29);
});

draw("resistance-vs-temperature",({x,y})=>{
  R(48,39,131,98,"#163858",blue,10);R(55,48,117,80,x>35?"#753f36":"#124766");
  R(100,21,23,91,steel,ink,10);C(111,112,13,x>25?red:blue);
  L(111,111,111,105-x*.91,x>25?red:blue,7);
  P([[152,92],[152,24],[291,24],[291,82]],dim);
  unit(152,95,"?",gold,29); C(289,82,4,ink);
  dial(379,97,Math.max(-1,Math.log(y)/2),"Ω",gold,57);
});

draw("equipotential-mapping",({x,y})=>{
  const p=(u,v)=>[64+48*u,131-22*v];
  R(44,16,279,122,"#132d45",steel);
  for(let k=0;k<=5;k++){L(...p(k,0),...p(k,5),steel,1);L(...p(0,k),...p(5,k),steel,1);}
  const points=[[1,1],[3,1],[2,3],[5,2],[1,2],[4,4]];
  const q=p(...points[x-1]);
  for(let k=0;k<6;k++){
    const [a,b]=p(...points[k]); C(a,b,6,k===x-1?mint:dim,bg);W(a+13,b-7,"ABCDEF"[k],ink,13);
  }
  L(...q,350,79,mint,1,true);dial(403,92,y/6-1,"V",mint,42);
});

draw("electric-potential",({x,y})=>{
  const a=42+32*x;
  L(42,53,426,53,dim,1,true);
  for(const [p,n] of [[42,1],[426,4]]){C(p,53,n===1?13:20,red);W(p,53,"+",bg,22);W(p,85,"+"+n+" nC",red,13);}
  C(a,53,6,mint);A(a,53,a+60/x,53,blue);A(a,53,a-120/(12-x),53,violet);
  L(a,69,a,105,dim,1,true);
  R(42,116,384,13,steel);R(42,116,384*y/3800,13,mint);
  W(235,144,"V",mint,13);
});

draw("parallel-plate-capacitor",({x,z,y,w})=>{
  const top=81-x*8,bot=81+x*8;
  R(89,top,172,bot-top,"#344766",violet);
  for(let k=0;k<z;k++)L(89+172*(k+.5)/z,top+4,89+172*(k+.5)/z,bot-4,violet);
  for(const s of [-1,1]){
    const b=s===-1?top:bot;
    R(64,b-3,222,6,s<0?red:blue);
    for(let k=0;k<8;k++)W(89+k*25,b+14*s,s<0?"+":"−",s<0?red:blue,15);
  }
  dial(388,95,w/9-1,"V",gold,48);
});

draw("triboelectric",({x,y,t})=>{
  const h=87+17*Math.sin(turn*t),n=Math.round(10*(1-Math.exp(-x*.0375)));
  R(57,22,181,92,steel,dim,16);
  R(h,86,225,24,"#234d82",blue,10);
  for(let i=0;i<n;i++){
    W(74+i*20,63,"+",red);W(h+14+i*19,98,"−",blue);
  }
  A(150,76,150,91,mint,1+8*y);
  dial(400,91,y*4-1,"ΔQ",mint,44);
});

draw("current-field",({x,y,t})=>{
  const a=83+20*x;
  for(const r of [22,41,58])C(83,80,r,"none",steel,1);
  C(83,80,12,dim,ink);W(83,80,"?",bg);
  L(83,80,a,80,dim,1,true);
  A(a,80,a,80-53*Math.tanh(y/39),mint);
  C(a,80,5,gold,bg);W(a,137,"r",gold);
  dial(388,94,y/85,"B",mint,49);
});

draw("lorentz",({x,y,t})=>{
  const r=y*1.85,a=239-r;
  for(let i=0;i<5;i++)for(let j=0;j<3;j++)field(58+i*91,39+j*41,-1,steel);
  const q=atAngle(a,80,r,-turn*t),th=-turn*t;
  C(a,80,r,"none",mint);
  A(...q,q[0]+Math.sin(th)*28,q[1]-Math.cos(th)*28,blue);
  A(...q,a,80,gold);C(...q,8,red);W(...q,"+",bg,14);
  W(408,136,"B",dim);
});

draw("induction",({x,z,y,t})=>{
  coil(140,82,117,76,9,gold);
  for(let k=-1;k<=1;k++)A(192-21*x,82+k*22,192+21*x,82+k*22,mint,2);
  if(x===0)L(102,82,276,82,dim,1,true);
  W(191,24,"ΔΦ",mint);
  P([[142,121],[142,137],[361,137],[361,114]],dim);
  P([[253,44],[253,28],[361,28],[361,37]],dim);
  C(361,76,39,bg,dim);dial(361,86,y/20,"V",gold,29);
});

draw("lenz",({x,y,t})=>{
  const sign=x%3===1?1:x%3===0?-1:0;
  const a=99+sign*23*(2*t-1);
  magnet(a,80,x>3);
  if(sign)A(101-35*sign,47,101+35*sign,47,ink);
  else W(100,44,"v = 0",dim);
  coil(193,81,105,73,8,gold);dial(398,90,y*.74,"I",mint,46);
  L(193,118,398,118,steel);W(244,25,"Φ",blue);
});

draw("ac-generator",({x,z,y,w,t})=>{
  const p=turn*t,s=52*Math.sin(p);
  for(const e of [-1,1]){R(93+e*71,30,26,98,e<0?red:blue);W(106+e*71,80,e<0?"N":"S",bg);}
  A(53,80,156,80,dim);
  R(106-Math.abs(s),49,Math.abs(2*s),62,"none",gold);
  L(106,25,106,135,dim,1,true);
  C(106+s,49,4,gold);C(106-s,111,4,gold);
  L(228,80,452,80,steel);wave(228,452,80,2.15*w,y/2,-p,mint);
  W(338,17,"ε",mint);W(337,140,"0.50 s",dim,13);
});

draw("transformer",({x,z,y,t})=>{
  R(139,25,182,105,steel,dim,8);R(162,48,136,59,bg,dim);
  for(const [p,n,c] of [[148,x,gold],[309,z,mint]]){
    const k=n/50;
    for(let i=0;i<k;i++)R(p-22,77-5*k+i*10,44,8,"none",c,4);
    W(p,146,p===148?"N₁":"N₂",c,14);
  }
  wave(22,108,77,12,1.5,-turn*t,gold);
  wave(354,453,77,12*z/x,1.5,-turn*t,mint);unit(405,26,"6 Ω",mint);
  A(182,36,278,36,blue,2);
});

draw("mass-spec",({x,y,t})=>{
  const diam=1.9*y;
  for(let a=0;a<4;a++)for(let j=0;j<3;j++)field(207+72*a,35+43*j,-1,steel);
  R(37,77,130,6,red);R(37,124,130,6,blue);
  A(64,84,64,123,gold,2);L(36,104,187,104,mint);
  const curve=u=>[187+diam*(1-Math.cos(u*Math.PI))/2,104-diam*Math.sin(Math.PI*u)/2];
  P(pathOf(32,curve));C(...curve(t),6,mint);L(188,107,452,107,dim,3);
  L(187+diam,100,187+diam,117,gold,4);W(112,57,"E × B",gold,14);
});

draw("ampere-force",({x,y,t})=>{
  const a=rad(x);
  for(let i=0;i<3;i++)A(43,34+46*i,337,34+46*i,steel);
  const s=atAngle(166,80,59,a+Math.PI),e=atAngle(166,80,59,a);
  L(...s,...e,gold,7);A(166,80,...e,ink);wireDot(...s,...e,t,red);
  W(318,16,"B",blue);
  if(y){C(408,79,10+100*y,"none",mint,3);C(408,79,5,mint);}
  else W(408,79,"0",dim);
  W(408,136,"F",mint);
});

draw("motional-emf",({x,z,y,t})=>{
  for(let i=0;i<4;i++)for(let n=0;n<3;n++)field(48+68*i,39+n*41,Math.sign(-z),Math.abs(z)<1?steel:blue);
  const p=156+x*16*(2*t-1);
  R(p-9,24,18,111,steel,ink,5);
  if(x){
    A(p,80,p+17*x,80,gold);
    W(p,38,y>0?"+":"−",y>0?red:blue);
    W(p,121,y>0?"−":"+",y>0?blue:red);
  }
  dial(389,94,y/2,"V",mint,48);
});

draw("rail-rods",({x,z,y,w,t})=>{
  const a=53+39*x*t,b=170+39*z*t;
  R(a,38,b-a,84,"#14374a");
  for(let i=0;i<6;i++){field(72+i*68,77,-1,blue);}
  for(const h of [38,122])L(27,h,454,h,dim,5);
  for(const [p,v,c] of [[a,x,gold],[b,z,mint]]){
    R(p-7,30,14,99,c);
    A(p,18,p+v*22,18,c);
  }
  if(w){const m=(a+b)/2,s=Math.sign(z-x)*Math.min((b-a)*.25,20*w);A(m+s,38,m-s,38,ink);A(m-s,122,m+s,122,ink);}
});

draw("coil-torque",({x,y})=>{
  const a=rad(x),p=atAngle(160,80,54,a-Math.PI/2),q=atAngle(160,80,54,a+Math.PI/2);
  for(let j=0;j<3;j++)A(38,35+j*45,279,35+j*45,steel);
  L(...p,...q,gold,5);field(...p,-1,gold);field(...q,1,gold);
  A(160,80,...atAngle(160,80,48,a),mint);
  P(pathOf(56,u=>atAngle(160,80,4+19*u,u*(turn*3+a))),violet,1.4);
  C(160,80,4,ink);dial(388,91,y/0.17,"τ",mint,44);
});

draw("hall-effect",({x,y,t})=>{
  R(59,41,231,79,"#182e4d",dim);
  L(25,80,323,80,steel,4);A(22,80,77,80,gold);
  wireDot(78,80,289,80,t*2,gold);
  if(x)for(let k=0;k<4;k++)for(const h of [59,103])field(97+k*48,h,Math.sign(x),Math.abs(x)===1?blue:dim);
  P([[189,41],[189,21],[391,21],[391,37]],red);
  P([[189,120],[189,141],[391,141],[391,124]],blue);
  C(391,80,45,bg,dim);dial(391,91,y/5.6,"V",mint,32);
});

draw("current-balance",({x,y})=>{
  R(48,121,227,15,steel,dim);R(81,70,160,50,steel);
  for(let j=0;j<4;j++)field(101+j*40,82,1,blue);
  W(104,106,"B",blue,14);
  L(31,53,292,53,gold,4);A(65,53,65+x*30,53,ink);W(42,32,"I",gold);
  A(161,106,161,106-22*x,mint);A(128,80,128,114,red);
  if(y)A(223,121,223,121-y*160,blue);
  dial(378,91,y/0.15-1,"N",blue,51);
});

draw("eddy-current",({x,y,t})=>{
  const v=Math.exp(-x*0.25/0.45),a=74+161*(1-v)/(x*0.25/0.45);
  R(35,97,314,34,"#263d57",steel);
  magnet(a,71);
  for(const s of [-1,1]){
    C(a+s*30,114,12,"none",gold,2);A(a+s*30-s*7,104,a+s*30+s*7,104,gold,2);
  }
  A(a,40,a+98*v,40,mint);A(a,31,a-x*v*77,31,red);
  R(399,24,24,107,steel);R(399,131-18*y,24,18*y,gold);W(411,145,"P",gold,13);
});

draw("em-polarization",({x,y,t})=>{
  const a=rad(x)-Math.PI/2;
  wave(16,236,80,37,2.5,-turn*t,mint);
  A(54,113,54,47,blue);W(54,29,"E",blue);
  C(348,80,63,"none",steel);L(348,21,348,140,dim,1,true);
  L(...atAngle(348,80,54,a),...atAngle(348,80,-54,a),gold,5);
  const q=atAngle(348,80,54*Math.cos(rad(x)),a);
  L(348,26,...q,dim,2,true);A(348,80,...q,mint);
  C(348,80,5,ink);R(440,30,14,100,steel);R(440,130-y,14,y,mint);
});

draw("antenna-resonance",({x,z,y,t})=>{
  const end=37+4*(x+z),m=37+4*x;
  L(29,20,29,142,dim,7);
  for(let k=0;k<6;k++)L(29,27+k*22,18,36+k*22,dim,1);
  P(pathOf(48,u=>[37+4*(x+z)*u,80-47*Math.cos(u*Math.PI/2)]),mint);
  R(33,73,m-33,14,dim);R(m,76,4*z,8,gold);
  P([[37,99],[37,109],[end,109],[end,99]],blue);
  W(37+2*(x+z),127,"λ / 4",blue);
  W(66,28,"I",mint);
  wave(373,458,80,28,y/180,-turn*t,violet);
});

draw("compass-field",({x,y})=>{
  const east=[0,15,10,20,30,10][x],north=[0,0,-25,30,0,-35][x];
  C(332,80,58,"none",steel,3);
  for(let n=0;n<24;n++)L(...atAngle(332,80,52,n*turn/24),...atAngle(332,80,58,n*turn/24),dim);
  const a=rad(y)-Math.PI/2;
  for(const d of [-1,1])A(332,80,...atAngle(332,80,47*d,a),d>0?red:blue,5);
  W(332,13,"N",ink,14);W(403,80,"E",ink,14);
  A(75,125,75,77,blue);A(75,77,75+1.6*east,77-1.6*north,gold);
  A(75,125,75+1.6*east,77-1.6*north,mint);
});

draw("electromagnet",({x,z,y,w,t})=>{
  R(90,40,183,28,steel,dim);R(90,52,30,61,steel);R(243,52,30,61,steel);
  coil(123,54,117,49,1+x/25,gold);
  for(let k=0;k<Math.min(7,Math.round(y/78));k++)L(95+3*k,113,95+3*k,128,mint);
  for(let k=0;k<Math.min(7,Math.round(y/78));k++)L(248+3*k,113,248+3*k,128,mint);
  R(76,128,210,9,dim);
  dial(384,93,Math.log1p(w)*.5-1,"P",w>4?red:mint,47);
});

draw("dc-motor",({x,y,t})=>{
  const f=1+Math.round(3*(1-x/.3)),p=turn*t*f;
  R(36,30,105,89,steel,dim);R(115,60,77,23,dim);
  C(192,72,38,bg,mint,4);
  if(x<.3)for(let i=0;i<4;i++)L(192,72,...atAngle(192,72,36,p+i*turn/4),mint,3);
  else L(192,35,192,110,red,3);
  L(229,72,229,109,gold);R(211,109,36,4+102*x,gold);
  C(192,72,7,ink);W(87,75,"DC");
  dial(365,89,2*y/9-1,"P",gold,49);
});

draw("tangent-galvanometer",({x,y})=>{
  const a=rad(y)-Math.PI/2;
  R(51,24,16,111,"none",gold,7);R(253,24,16,111,"none",gold,7);
  C(160,80,57,"none",dim);
  for(const d of [-1,1])A(160,80,...atAngle(160,80,d*51,a),d>0?red:blue,4);
  C(160,80,5,gold);W(160,13,"N",ink,14);
  A(318,107,318,67,blue);
  A(318,67,318+.4*x,67,gold);A(318,107,318+.4*x,67,mint);
  W(319+.2*x,48,"Bᶜ",gold);W(324,124,"Bᴇ",blue);
});

draw("cyclotron-frequency",({x,y,t})=>{
  const k=y/3,a=turn*t*Math.max(1,Math.round(k));
  C(104,80,55,"none",steel,3);C(104,80,4,ink);L(104,80,...atAngle(104,80,55,-a),blue);
  C(...atAngle(104,80,55,-a),7,red);
  for(let j=0;j<8;j++)field(...atAngle(104,80,33,j*turn/8),-1,steel);
  R(207,31,240,98,"#15253a",dim,7);
  L(212,80,442,80,steel);
  wave(213,441,80,30,k,-turn*t,mint);
});

draw("mutual-induction",({x,y,t})=>{
  const i=[0,-2,1,0,-1,3][x],ms=[0,40,10,20,10,60][x];
  L(38,80,223,80,steel,1);W(45,22,"I₁",gold);
  P([[33,80],[68,80],[68+ms*2.2,80-i*20],[220,80-i*20]],gold);
  L(250,80,453,80,steel,1);W(266,21,"ε₂",mint);
  const h=80-y*12;
  P([[252,80],[290,80],[290,h],[290+ms*2.2,h],[290+ms*2.2,80],[452,80]],mint);
  C(68+t*ms*2.2,80-i*20*t,4,ink);C(290+t*ms*2.2,h,4,ink);
});

draw("biot-savart-axis",({x,y,t})=>{

  L(49,81,306,81,dim,1,true);
  for(const d of [-1,1]){
    const h=81+d*(6+x*3);
    field(133,h,d>0?-1:1,gold);L(133,h,241,81,steel,1,true);
  }
  L(133,81,133,81-6-x*3,gold,1);W(109,61,"R",gold);
  C(241,81,6,dim);A(241,81,241+y*.36,81,mint,4);
  W(186,134,"5 cm",ink,14);L(133,119,241,119,dim,1,true);
  dial(395,94,y/100-1,"B",mint,48);
});

draw("solenoid-field",({x,y})=>{
  const p=179+8*x;
  coil(115,79,160,68,14,gold);
  L(53,79,329,79,dim,1,true);
  L(p,33,p,75,blue,3);C(p,79,6,bg,mint);A(p,79,p+31*y,79,mint);
  for(let k=-12;k<=16;k+=2)L(179+8*k,131,179+8*k,k===0?118:125,k===0?gold:dim);
  L(80,131,310,131);W(179,144,"0",gold,13);
  dial(400,95,y/0.65-1,"B",mint,41);
});

draw("em-spectrum",({x,y,t})=>{
  const k=2+Math.log10(3000/y)*2.8;
  R(29,37,18,81,steel);R(433,37,18,81,steel);
  wave(47,433,78,35,k,-turn*t*Math.max(1,Math.round(k*.6)),mint);
  L(47,78,433,78,steel,1,true);
  const a=118,b=a+386/k;
  P([[a,123],[a,132],[b,132],[b,123]],gold);
  W((a+b)/2,145,"λ",gold,14);W(240,21,"c",ink);A(189,21,221,21,dim);
});

draw("photoelectric",({x,y,t})=>{
  R(43,42,32,68,steel,dim);R(244,29,13,100,steel,ink);W(250,15,"?",dim,15);
  for(let k=0;k<3;k++)wave(78,241,58+k*22,6,x/1.8,-t*turn,violet);
  for(let i=0;i<8;i++)L(333,30+i*14,342,30+i*14,red,4);
  W(336,143,"−0.50 V",red,13);
  R(423,48,10,63,dim);C(427,32,7,y?mint:steel,dim);
  if(y)for(let k=0;k<3;k++){
    const p=(t+k/3)%1;
    C(262+159*p,60+k*20,5,mint);
  }
});

draw("halflife",({x,y})=>{
  const count=Math.round((y-20)/2.5);
  for(let k=0;k<64;k++){
    const a=59+(k%16)*16,b=48+Math.floor(k/16)*18;
    C(a,b,5,((k*23)%64)<count?mint:steel);
  }
  for(let j=0;j<8;j++)C(358+(j%4)*19,66+18*Math.floor(j/4),5,gold);
  W(181,130,"N",mint);W(386,130,"+ BG",gold);
  L(328,37,328,118,dim,1,true);
});

draw("millikan",({x,z,y,t})=>{
  const d=x*8+18;
  for(const s of [-1,1]) {
    R(52,76+s*d,244,8,s<0?red:blue);
    for(let i=0;i<6;i++)W(74+i*40,80+s*(d-13),s<0?"+":"−",s<0?red:blue,13);
  }
  C(174,80,10,gold);W(174,80,"−",bg);
  for(const s of [-1,1])A(174+s*15,80,174+s*15,80+s*24,s<0?mint:ink);
  W(401,48,"V / d",blue,15);
  for(let j=0;j<5;j++)A(367+17*j,69,367+17*j,81+z/(8*x),blue);
});

draw("rutherford",({x,y,t})=>{
  // Repulsive Coulomb hyperbola. u measures distance from the polar bisector.
  const a=1.44*79/5,b=x,e=Math.hypot(a,b)/a;
  const axis=(Math.PI+rad(y))/2,cut=Math.acos((1+b*b/(a*260))/e);
  const pos=u=>{
    const theta=cut*(1-2*u),r=.4*b*b/(a*(e*Math.cos(theta)-1));
    return atAngle(247,118,r,-axis-theta);
  };
  C(247,118,10,steel,red);W(247,118,"+",red);
  const h=118-.4*b;
  L(63,h,426,h,steel,1,true);L(104,h,104,118,blue);W(104,133,"b",blue);
  L(63,h,...pos(0),mint);P(pathOf(80,pos));
  A(...pos(.998),...pos(1),mint);C(...pos(t),4,gold);
});

draw("blackbody",({x,z,y,w,t})=>{

  C(115,77,z*22,x<5500?gold:x>6500?blue:ink,dim,1);
  axes(209,131,455,105);
  const law=u=>{const r=u/y;return (Math.exp(4.965)-1)/(r**5*(Math.exp(4.965/r)-1));};
  const pos=u=>[212+233*u,131-94*law(180+800*u)];
  P(pathOf(70,pos),gold,2);const p=pos((y-180)/800);
  L(...p,p[0],131,dim,1,true);C(...p,4,ink);
  W(329,145,"λ",dim,14);
});

draw("radiation-shielding",({x,y,t})=>{
  const v=175+10*x;
  R(42,40,22,80,steel,dim);
  for(let i=0;i<Math.ceil(x/2);i++)R(175+20*i,19,Math.min(18,v-175-20*i),122,steel,dim);
  for(let j=0;j<16;j++){
    const h=44+j*5;
    L(70,h,174,h,violet,1);
    if((j*7)%16<(y-5)/10)L(v,h,381,h,violet,1);
  }
  R(382,19,13,122,dim);
  wireDot(459,56,397,82,t,gold);
  W(427,33,"BG",gold,13);
});

draw("cathode-ray-em",({x,y,t})=>{
  const r=y*15,a=280-r;
  for(let i=0;i<4;i++)for(let j=0;j<3;j++)field(126+i*97,36+j*42,-1,steel);
  C(a,80,r,"none",mint,2.4);C(a,80,3,ink);
  R(268,15,24,28,dim);W(280,30,"−",bg);
  L(280,42,280,80,mint);
  const p=atAngle(a,80,r,t*turn);
  C(...p,6,mint);L(a,80,...p,ink,1,true);
  W(68,49,"e⁻",mint);W(68,78,"B",blue);
});

draw("spectroscopy",({x,y,t})=>{
  const a=[0,1,3,.5,1.2,2][x],b=[0,3,6.1,2,3.7,6][x];
  L(32,24+17*a,159,24+17*a,blue,3);
  L(32,24+17*b,159,24+17*b,blue,3);
  A(96,24+17*a,96,24+17*b,mint);C(96,24+17*(a+(b-a)*t),5,gold);
  wave(121,230,22+8.5*(a+b),6,1250/y,-turn*t,gold);
  spectrum(241,451,76,y);
});

draw("solar-cell",({x,z,y,t})=>{
  C(77,69,22,gold);
  for(let k=0;k<12;k++)L(...atAngle(77,69,29,k*turn/12),...atAngle(77,69,38,k*turn/12),gold,2);
  for(let k=0;k<x;k++){
    const a=154+(k%5)*53,b=36+Math.floor(k/5)*41;
    R(a,b,47,36,"#164f78",blue);
    L(a+23,b,a+23,b+36,blue,1);L(a,b+18,a+47,b+18,blue,1);
  }
  for(let j=0;j<6;j++)R(29+17*j,124,12,10,j<z?gold:steel);
  W(304,134,"E = P × t",mint);
});

draw("geiger-statistics",({x,y,t})=>{
  const d=4.5*y;
  L(44,111,436,111,dim);
  for(let i=-4;i<=4;i++)L(240+46*i,108,240+46*i,117,dim);
  P(pathOf(90,u=>[48+384*u,110-77*Math.exp(-.5*((u-.5)*384/d)**2)]),mint);
  L(240,33,240,111,ink,1,true);
  P([[240-d,91],[240-d,80],[240+d,80],[240+d,91]],gold,2);
  W(240,132,"N / μ",mint,14);
});

draw("atom-structure",({x,z,t})=>{
  for(let n=0;n<3;n++)C(237,80,27+17*n,"none",steel,1.4);
  C(237,80,18,red);W(237,80,"+"+x,bg,14);
  for(let i=0;i<z;i++){
    const k=i<2?0:i<10?1:2,count=k===0?2:k===1?Math.min(z-2,8):z-10;
    C(...atAngle(237,80,27+17*k,(i/count+t)*turn),4,blue);
  }
  W(93,73,"p⁺",red,21);W(373,73,"e⁻",blue,21);
});

draw("bohr-hydrogen",({x,y,t})=>{
  const n=[0,3,6,2,4,5][x],m=[0,2,3,1,2,4][x];
  for(let k=1;k<=6;k++){
    C(132,80,10*k,"none",k===n?gold:k===m?mint:steel,1.5);
  }
  C(132,80,5,red);
  A(132+10*n,80,132+10*m,80,mint);C(132+10*n,80,4,gold);
  wave(225,443,80,21,1+y,-turn*t,violet);
  W(329,138,"hν",violet);
});

draw("matter-wave",({x,z,y,w,t})=>{
  const b=186+z*161;
  for(let k=0;k<8;k++){
    const p=46+((k+t)%8)*11;
    L(p,44,p,117,steel);
  }
  for(const [a,h] of [[18,42],[67,26],[100,42]])R(147,a,8,h,dim);
  for(const h of [63.5,96.5])for(let j=0;j<4;j++){
    const r=(j+t)*8+8;
    P(pathOf(18,u=>atAngle(154,h,r,(u-.5)*Math.PI)),blue,1.3);
  }
  R(b-3,14,22,132,steel);
  for(let k=-8;k<=8;k++)if(Math.abs(k*y*26)<63)L(b,80+k*y*26,b+16,80+k*y*26,mint,4);
  P([[154,138],[154,145],[b,145],[b,138]],gold,1);
});

draw("x-ray-tube",({x,y})=>{
  R(24,25,149,111,bg,steel,26);
  R(50,57,11,45,dim);L(118,58,148,108,gold,10);
  A(67,77,119,77,mint);
  W(99,43,"e⁻",mint,14);A(134,82,205,128,violet);
  const h=224+y*1.56;
  axes(221,126,458,103);
  P(pathOf(69,u=>[h+(456-h)*u,123-90*8*u*Math.exp(-8*u+1)]),blue);
  C(h,123,4,gold);W(346,141,"λ",dim);
});

draw("mass-energy",({x,y})=>{
  R(209,112,54,19,steel);P([[236,42],[208,112],[263,112]],dim,2,steel,true);
  const d=y*0.15;
  L(86,48-d,386,48+d,ink,4);C(236,48,6,gold);
  for(const s of [-1,1]){
    const p=236+s*150,h=48+s*d;
    L(p,h,p,h+21,dim);R(p-46,h+21,92,47,steel,dim);
    R(p-40,h+28,80,32,bg);if(s>0)R(p-40,h+28,Math.min(80,y*.68),32,gold);
    else W(p,h+43,"m₀",ink);
  }
  W(236,145,"ΔE / c²",gold,14);
});

draw("nuclear-chain-reaction",({x,y,t})=>{
  L(38,135,445,135,dim);
  L(38,135-61,445,135-61,gold,1,true);
  W(24,74,"2×",gold,13);
  for(let n=0;n<=5;n++){
    const h=30.5*x**n,p=62+n*68;
    R(p,135-h,38,h,n===5?mint:steel,blue,3);
    W(p+19,146,n,ink,12);
    if(n<5)A(p+44,125,p+64,125,dim,2);
  }
});

})(window.ProbeLab.art.tools);
