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
// A measured endpoint remains visible when playback is paused or reduced.
// Distances use a common scale within each diagram. The instrument-specific
// clocks below show elapsed physical time, independent of the page animation.
const {abs,min,max,hypot,sign,sin,cos,sqrt,PI}=Math;
const fmtM=n=>String(Number(n.toPrecision(4))).replace("-","−");
const signedM=n=>(n>0?"+":"")+fmtM(n);
function stopM(x,y,c=mint,w=7){
  P([[x-w,y-w],[x+w,y-w],[x,y]],c,1,c,true);
}
function clockM(cx,h,r,elapsed,total,cap,steps){
  const p=(s,a)=>[cx-a*cos(PI*s/cap),h-a*sin(PI*s/cap)];
  pathM(48,s=>p(s*cap,r),steel,6);
  for(let i=0;i<=steps;i++)L(...p(i*cap/steps,r-(i%2?4:8)),...p(i*cap/steps,r+2),dim,i%2?1:2);
  const index=p(total,r+5);
  C(...index,5,bg,gold,2.5);
  L(cx,h,...p(elapsed,r-6),mint,3);C(cx,h,4,ink);
  W(cx-r,h+16,"0",dim,18);W(cx+r,h+16,cap,dim,18);
  W(cx,h+33,fmtM(total)+" s",gold,20);
}

// At a constant angular increment dθ, elapsed time is r dθ / v(θ).
// Invert cumulative time so playback slows down near the top of a loop.
function arcTimeM(radius,limit,steps,speed){
  const dt=limit/steps,times=[0];
  for(let i=1;i<=steps;i++)times.push(times[i-1]+radius*dt/speed(dt*(i-.5)));
  const duration=times[steps];
  const angle=seconds=>{
    if(seconds<=0)return 0;
    if(seconds>=duration)return limit;
    let i=1;while(i<steps&&times[i]<seconds)i++;
    return dt*(i-1+(seconds-times[i-1])/(times[i]-times[i-1]));
  };
  return {duration,angle};
}

draw("uniform-accel",({x,y,t})=>{
  const X=s=>76+12*s,u=x*t,c=X(12*u-1.5*u*u),v=12-3*u;
  trackM(96,42,403);cartM(c,96,mint,40);
  A(c,21,c-45,21,gold);W(c+18,21,"a",gold,18);
  if(abs(v)>.001)A(c,53,c+5*v,53,mint);
  else C(c,53,6,"none",mint);
  W(c+(v>=0?-18:18),54,"v",mint,18);
  L(X(0),118,X(26),118,dim,2);
  for(let k=0;k<=26;k++){
    L(X(k),118,X(k),k%6?123:130,dim,k%6?1:2);
    if(k%6===0)W(X(k),144,k,ink,18);
  }
  W(418,143,"m",dim,18);
  L(X(y),68,X(y),114,blue,1.6,true);stopM(X(y),118,blue);
  W(446,100,x+" s",blue,18);
});

draw("freefall",({x,y,t})=>{
  const h=26*x,s=min(2.65*t,y),start=135-h;
  R(106,15,111,127,bg,dim,8);R(95,142,134,7,steel,dim,2);
  for(let i=0;i<=8;i++)L(i%2?96:89,135-13*i,104,135-13*i,dim,i%2?1:2);
  L(106,start,217,start,blue,1.5,true);W(51,start,x+" m",ink,18);
  for(let k=0;k<=4;k++)C(161,start+h*(k/4)**2,2.4,dim);
  C(161,135,7,"none",gold,1.6);C(161,start+h*(s/y)**2,7,mint);
  L(116,start,116,135,ink,1.5);L(111,135,121,135,ink);
  clockM(348,97,71,s,y,2.5,10);
});

draw("projectile",({x,y,t})=>{
  const a=degM(x),pt=s=>[32+11.6*y*s,132-464*sin(a)**2*s*(1-s)];
  L(19,132,286,132,dim,3);
  for(let k=0;k<=20;k++)L(32+11.6*k,132,32+11.6*k,k%5?137:143,dim,k%5?1:2);
  pathM(48,pt,mint,2.6);
  for(let i=1;i<=3;i++)C(...pt(i/4),3.3,bg,mint);
  C(...pt(t),6,ink);C(...pt(0),3.4,gold);C(...pt(1),5,bg,blue);
  const dx=91*cos(a),dy=91*sin(a);
  L(314,114,430,114,dim,2);L(314,114,314,13,dim,1,true);
  L(314+dx,114,314+dx,114-dy,blue,2,true);
  A(314,114,314+dx,114-dy,gold);
  W(439,28,x+"°",gold,21);W(437,55,"14 m/s",ink,18);
  W(369,139,fmtM(y)+" m",blue,20);
});

draw("relative-motion",({x,z,y,w,t})=>{
  const a=degM(z),origin=152,X=origin+1.75*w*t,Y=132-105*t;
  R(15,27,270,105,steel,"none",2);
  L(15,27,285,27,dim,4);L(15,132,285,132,dim,4);
  for(let j=0;j<3;j++)for(let k=0;k<4;k++){
    const p=23+(61*k+5.25*y*t+j*13)%238;
    A(p,49+30*j,p+15,49+30*j,dim,1.4);
  }
  L(origin,132,origin,27,ink,1.5,true);
  R(origin-2,20,4,13,gold,"none",1);
  L(origin,132,origin+1.75*w,27,mint,2.5);
  C(origin+1.75*w,27,5,bg,mint);
  const at=(u,v)=>[X-u*sin(a)+v*cos(a),Y-u*cos(a)-v*sin(a)];
  P([at(12,0),at(-8,6),at(-8,-6)],ink,2,gold,true);
  W(75,147,"3 m/s →",blue,18);W(222,147,"60 m",ink,18);
  const u=401-12*x*sin(a),v=114-12*x*cos(a);
  A(401,114,u,v,gold,2.8);A(u,v,u+36,v,blue,2.8);
  A(401,114,u+36,v,mint,2.8);C(401,114,3.7,ink);
  W(390,141,signedM(w)+" m",mint,20);
});

draw("ticker-tape",({x,z,y,t})=>{
  const head=416,d=n=>1.4*x*(n*z)**2/1000,point=n=>head-d(5*t)+d(n);
  R(34,52,416,27,ink,dim,3);
  for(let n=0;n<=25;n++){
    const p=head-n*14;
    L(p,80,p,n%5?86:91,dim,n%5?1:2);
  }
  A(131,32,52,32,blue);W(219,31,"T = "+z+" ms",ink,18);
  R(head-19,10,38,24,steel,blue);L(head,34,head,58+7*cos(5*tauM*t),gold,5);
  for(let n=0;n<=5*t;n++){
    const u=point(n);
    C(u,65,n<4?1.9:2.2,n<4?bg:steel);
    if(n>=4)L(u,66,u,77,bg,1.5);
  }
  // Always keep the moving tape on one scale. Enlarge only the measured 4–5 interval.
  const zoom=y<=5?16:y<=20?4:2,a=46,b=a+(d(5)-d(4))*zoom;
  L(a,116,b,116,gold,3);
  for(const [p,n] of [[a,4],[b,5]]){
    L(p,105,p,127,ink,2);C(p,116,4,bg,gold);W(p,142,n,ink,18);
  }
  W(386,111,"×"+zoom,blue,18);W(386,136,fmtM(y)+" mm",gold,20);
});

draw("measurement-error",({x,y,t})=>{
  const X=l=>42+3.73*l,d=y-x,scan=X(y*t),mark=113+113*d;
  R(31,9,413,31,steel,dim,3);
  for(let k=0;k<=105;k++){
    const p=X(k);
    L(p,40,p,k%10===0?18:k%5===0?25:31,k%5?dim:ink,k%5?1:1.6);
  }
  R(X(0),50,X(x)-X(0),20,steel,mint,2);
  L(X(x),16,X(x),78,mint,2,true);L(X(y),11,X(y),49,gold,2.5);
  stopM(scan,47,gold,5);
  W(55,112,"ΔL",gold,21);
  L(113,119,339,119,dim);
  for(let i=0;i<=8;i++){
    const p=113+28.25*i;
    L(p,119,p,i%4?125:130,dim,1.5);
    if(i%4===0)W(p,143,i/4,ink,18);
  }
  L(113,101,mark,101,gold,4);C(mark,101,4.5,ink,gold);
  L(mark,106,mark,119,gold,1.6);
  W(404,112,fmtM(d)+" mm",gold,19);
});

draw("terminal-velocity",({x,y,t})=>{
  const m=[1.2,.1,1,.6][x],b=[.6,.02,1,.2][x];
  const r=44*sqrt(b),h=40+8*y*t,w=28*Math.cbrt(m);
  const arc=(s,k=1)=>[128-k*r*cos(PI*s),h-.62*r*sin(PI*s)];
  P(Array.from({length:25},(_,i)=>arc(i/24)),blue,2,steel,true);
  pathM(14,s=>arc(s,.5),ink,1.5);
  for(const k of [-1,-.5,.5,1])L(128+r*k,h,128+k*w/3,h+25,dim,1.4);
  R(128-w/2,h+25,w,w*.68,steel,gold,2);
  L(54,40,54,40+8*y,dim,1.5,true);L(47,40,61,40,dim);L(47,40+8*y,61,40+8*y,dim);
  const zoom=m<.2?8:1,f=4.6*m*9.8*zoom;
  if(zoom!==1)W(220,78,"×"+zoom,dim,18);
  A(265,78,265,78-f,blue);A(265,78,265,78+f,gold);C(265,78,3,ink);
  W(310,36,"bv²",blue,18);W(310,116,"mg",gold,18);
  W(293,145,fmtM(9.8*m)+" N",gold,18);
  A(404,29,404,29+11*y,mint,3);W(429,29,"v",mint,19);
  W(399,135,fmtM(y)+" m/s",mint,19);
});

draw("motion-sensor",({x,y,t})=>{
  const face=52,range=29*.17*y,wall=face+range,go=t<.5,q=go?2*t:2*(1-t);
  R(20,42,32,73,steel,dim);R(43,48,9,61,blue);
  R(wall,32,10,95,steel,gold,2);L(wall-5,131,wall+16,131,gold,4);
  L(face,59,wall,59,steel,2);L(wall,96,face,96,steel,2);
  A(face+4,59,wall-4,59,mint,2);A(wall-4,96,face+4,96,blue,2);
  for(let i=3;i>=0;i--){
    const s=range*q-i*6*(go?1:-1);
    if(s>=0&&s<=range)C(face+s,go?59:96,5-i,ink);
  }
  L(face,132,318,132,dim,2);
  for(let n=0;n<=8;n++){
    const p=face+29*n;
    L(p,132,p,n%2?137:142,dim,1.5);
  }
  W(150,18,fmtM(.17*y)+" m",gold,18);
  W(399,43,x+" s",ink,21);W(399,84,"Δt",mint,18);
  W(399,112,fmtM(y)+" ms",mint,20);
});

draw("reaction-time",({x,y,t})=>{
  const X=s=>72+5.3*s,time=t*(.8+x/5),br=max(0,time-.8);
  const car=X(x*time-2.5*br*br),p=X(.8*x),end=X(y),line=X(42);
  trackM(108,28,454);
  L(23,42,23,107,dim,3);R(10,16,26,44,steel);
  C(23,28,7,red);C(23,47,6,bg);
  R(72,53,p-72,12,gold,"none",1);
  R(p,53,end-p,12,blue,"none",1);
  for(let u=p+6;u<end;u+=10)L(u-5,64,u,54,steel,1.5);
  L(line,33,line,123,ink,2.5,true);W(line,18,"42 m",ink,18);
  L(p,47,p,70,gold,2);stopM(end,52,blue);
  L(end,65,end,108,blue,1.5,true);
  cartM(car-20,108,mint,40);L(car,74,car,108,mint,2.6);
  W(110,140,"0.8 s",gold,19);W(368,140,"−5 m/s²",blue,19);
});

draw("chase-and-meet",({x,y,t})=>{
  const u=x*t,X=s=>56+3.16*s,a=X(16+x*x),b=X(10*x);
  trackM(54,33,455);trackM(131,33,455);
  cartM(X(16+u*u),54,mint,38);cartM(X(10*u),131,gold,38);
  W(19,38,"A",mint,19);W(19,115,"B",gold,19);
  for(let k=0;k<=x;k++){
    C(X(16+k*k),17,2.7,mint);
    R(X(10*k)-2.6,146,5.2,5.2,gold,"none",1);
  }
  L(a,20,a,91,mint,1.6,true);L(b,73,b,145,gold,1.6,true);
  if(y)A(b,81,a,81,ink,2.8);else C(a,81,7,bg,ink,2.5);
  W(25,81,x+" s",blue,18);
});

draw("vernier-micrometer",({x,z,y,t})=>{
  const X=s=>37+6.55*s,zero=X(y),align=X(x+z);
  R(20,8,440,45,steel,dim,3);
  for(let i=0;i<=62;i++){
    const u=X(i);
    L(u,53,u,i%5?44:34,i===x?mint:ink,i===x?2.5:1.2);
    if(i%10===0)W(u,21,i,ink,18);
  }
  R(zero-7,56,337,31,bg,blue,3);
  for(let i=0;i<=50;i++){
    const p=zero+6.55*.98*i;
    L(p,56,p,i%5?66:78,i===z?gold:blue,i===z?2.6:1.2);
  }
  L(zero,54,zero,89,mint,2.5);W(zero,101,"0",mint,18);
  L(align,33,align,82,gold,2);stopM(align,40,gold,5);
  C(X(x+t*z),54,3.5,bg,ink,1.5);
  // Each inset is centred on its own main-scale graduation. The moving
  // jaw's neighbouring ticks miss by ±0.02 mm. Only magnify that offset.
  for(const step of [-1,0,1]){
    const k=z+step,p=214+54*step;
    if(k<0||k>50)continue;
    const gap=(z-k)*6.55*100/50;
    R(p-21,116,42,34,bg,step?steel:gold,3);
    L(p,118,p,133,ink,2.7);L(p+gap,133,p+gap,148,step?blue:gold,2.7);
    W(p,103,k,step?dim:gold,18);
  }
  W(67,133,"×100",blue,18);
  W(383,108,"n = "+z,gold,18);W(383,136,fmtM(y)+" mm",mint,20);
});

draw("inertia",({x,y,t})=>{
  const u=x*t,X=s=>64+9.55*s,a=X(6*u),b=X(6*u-.5*u*u);
  trackM(53);trackM(139);
  for(let k=0;k<22;k++)L(28+19*k,133,34+19*k,138,red,2);
  cartM(a,53,mint,40);cartM(b,139,gold,40);
  A(a,16,a+54,16,mint,2.5);W(25,16,"v",mint,18);
  if(u<6)A(b,103,b+9*(6-u),103,gold,2.5);else C(b,103,5,bg,gold);
  W(25,103,"v",gold,18);
  const p=X(6*x),q=X(6*x-y);
  L(p,49,p,79,mint,1.5,true);L(q,74,q,139,gold,1.5,true);
  if(y)A(q,76,p,76,ink,2.5);else C(p,76,5,bg,ink);
  W(26,76,x+" s",blue,18);
});

draw("newton2",({x,y,t})=>{
  const u=204,shift=11*(3*t+.5*y*t*t);
  trackM(113);R(u-42,58,84,54,steel,blue);W(u,85,"?",ink,23);
  for(let k=0;k<11;k++){
    const p=31+(k*38+418-shift)%418;
    if(k===0)R(p-4,131,8,8,ink,"none",1);else C(p,135,3,dim);
  }
  A(u-42,85,u-64,85,red,4);W(u-93,85,"2 N",red,18);
  if(x)A(u+42,85,u+42+11*x,85,mint,4);else C(u+42,85,4,bg,mint);
  W(u+77+11*x,85,x+" N",mint,18);
  if(y)A(u,28,u+16*y,28,gold);else C(u,28,5,bg,gold);
  W(u-56,28,"a",gold,19);
});

draw("incline",({x,z,y,w,t})=>{
  // Positive acceleration points downhill. The parcel is already sliding.
  const a=degM(x),s=.7*t,u=128-22*(1.2*s+.5*y*s*s);
  const p=(d,h=0)=>[53+d*cos(a)-h*sin(a),144-d*sin(a)-h*cos(a)];
  P([p(0),p(185),[p(185)[0],144]],dim,2,steel,true);
  const spacing=19-25*z;
  for(let i=6;i<184;i+=spacing)L(...p(i),...p(i+3,-4),dim,1.4);
  P([p(u-20),p(u-20,24),p(u+20,24),p(u+20)],blue,2,bg,true);
  const [cx,cy]=p(u,12);
  A(cx,cy,cx,cy+1.9*19.6,red);
  A(cx,cy,...p(u,12+1.9*w),blue);
  A(...p(u+7,1),...p(u+7+1.9*z*w,1),gold,2.5);C(cx,cy,2.4,ink);
  // Draw acceleration ahead of the block, separate from the three forces.
  A(...p(u-27,12),...p(u-27-9*y,12),mint,2.8);W(...p(u-33,32),"a",mint,18);
  W(40,40,x+"°",ink,19);
  W(354,26,"μ = "+z,gold,18);
  W(354,61,(y<0?"↗ ":"↙ ")+"a = "+fmtM(y)+" m/s²",mint,19);
  const X=f=>256+32*(f-14);
  L(X(14),96,X(20),96,dim,2);
  for(let n=0;n<=12;n++)L(X(14+n/2),96,X(14+n/2),n%2?101:106,dim,1.5);
  stopM(X(w),96,blue);W(256,120,14,ink,18);W(448,120,20,ink,18);
  W(352,134,"N = "+fmtM(w)+" N",blue,19);
});

draw("incline-applied-force",({x,y,t})=>{
  const a=PI/6,f=9.8-x,at=(u,h=0)=>[42+u*cos(a)-h*sin(a),143-u*sin(a)-h*cos(a)];
  P([at(0),at(224),[at(224)[0],143]],dim,2,steel,true);
  P([at(67),at(67,28),at(117,28),at(117)],mint,2,bg,true);
  S(...at(117,8),...at(148+3.4*x,8),7,4,dim);
  L(...at(148+3.4*x,8),...at(222,8),dim,3);L(...at(222),...at(222,25),ink,4);
  A(...at(92,20),...at(92+4.5*x,20),mint);
  A(...at(92,20),...at(92-4.5*9.8,20),gold);C(...at(92,20),2.4,ink);
  if(f)A(...at(92,42),...at(92+4.5*f,42),red);else C(...at(92,42),5,bg,red);
  W(362,22,"F = "+x+" N",mint,18);
  W(362,52,"mg sin θ = 9.8 N",gold,18);
  W(362,86,"|f| = "+fmtM(y)+" N",ink,19);
  L(282,116,442,116,dim);L(362,105,362,126,dim);
  L(362,116,362+10*f*t,116,red,4);C(362+10*f,116,4,bg,red);
  W(282,139,"↙",gold,19);W(362,139,"0",ink,18);W(442,139,"↗",mint,19);
});

draw("table-hanger",({x,y,t})=>{
  const d=17*y*t*t,b=109+d,h=86+d,r=12;
  R(42,63,238,15,steel,dim);L(59,78,59,147,dim,6);L(258,78,258,147,dim,6);
  L(250,68,288,56,dim,6);C(288,56,r,steel,ink);
  L(288,56,288+10*cos(d/r),56+10*sin(d/r),gold);C(288,56,3,bg);
  R(b,26,76,36,steel,mint);W(b+38,44,"4 kg",ink,18);
  L(b+76,44,288,44,ink);L(300,56,300,h,ink);
  R(278,h,44,27,bg,gold,3);R(281,h+24-9*x,38,9*x,gold,"none",1);
  L(324,86,344,86,dim,1.4,true);L(326,h,342,h,gold,2.5);
  W(396,h+10,x+" kg",gold,19);
  L(109,78,109,97,dim,1.5,true);L(b,78,b,97,mint,2);
  if(y)A(128,114,128+36*y,114,mint);
  else C(128,114,5,bg,mint);
  W(157,139,"a = "+fmtM(y)+" m/s²",mint,18);
});

draw("rope-over-edge",({x,z,y,t})=>{
  const X=321,Y=25,r=37.5,u=X-r*(x-z),v=Y+r*z;
  R(18,30,298,19,steel,dim,2);L(313,47,313,149,dim,5);
  L(u,Y,X,Y,mint,5);L(X,Y,X,v,gold,5);
  for(let i=0;i<=2*x;i++){
    const gap=i/2-(x-z);
    C(X+r*min(0,gap),Y+r*max(0,gap),i%2?2.1:3.8,i%2?bg:ink);
  }
  C(X,Y,5,steel,ink);
  W(134,75,"L = "+x+" m",mint,19);W(411,28,"h = "+z+" m",gold,18);
  L(339,Y,339,v,dim);L(333,Y,345,Y,dim);L(333,v,345,v,dim);
  W(134,117,"a₀ = "+fmtM(y)+" m/s²",blue,19);
  A(410,47,410,47+13*y*t,blue);C(410,47+13*y,4,bg,blue);
});

draw("friction",({x,y,t})=>{
  const d=8.5*(x-y)*t*t,p=204+d;
  trackM(113,19,334);
  R(p-33,65,66,47,steel,mint);W(p,85,"2 kg",ink,18);
  A(p-33-10*x,81,p-33,81,mint,3.5);
  A(p-33,105,p-33-10*y,105,red,3.5);
  L(171,118,171,139,dim,1.6,true);L(p-33,118,p-33,139,mint,2.6);
  L(48,32,244,32,steel,8);L(48,32,48+20*y,32,red,5);
  L(244,19,244,45,ink,2.5);W(314,32,"fₛ max",ink,18);
  W(405,81,x+" N",mint,19);W(405,116,fmtM(y)+" N",red,19);
});

draw("wall-friction",({x,y,t})=>{
  const h=30+(y<0?42*t*t:0),Y=f=>136-4.75*f,k=1.9;
  R(218,12,31,136,steel,dim,2);
  for(let k=0;k<7;k++)L(221,34+17*k,242,16+17*k,dim,1.5);
  R(156,h,61,40,steel,mint);W(186,h+20,"2 kg",ink,18);
  A(156-k*x,h+20,156,h+20,blue,4);W(81,23,x+" N",blue,18);
  L(149,30,149,70,dim,1.5,true);
  A(186,h+40,186,h+40+k*19.6,gold);
  // Capacity and weight are compared separately. Static friction may be smaller.
  L(285,Y(0),354,Y(0),dim,2);
  R(294,Y(19.6),21,Y(0)-Y(19.6),gold,"none",1.5);
  R(327,Y(.4*x),21,Y(0)-Y(.4*x),red,"none",1.5);
  L(284,Y(19.6),363,Y(19.6),ink,1.7,true);
  W(419,30,"fₛ max",red,18);W(419,58,fmtM(.4*x)+" N",ink,18);
  W(419,101,"ΔF",blue,18);W(419,127,signedM(y)+" N",blue,18);
  W(304,149,"mg",gold,18);
});

draw("stacked-block-friction",({x,z,y,w,t})=>{
  trackM(125,17,264);
  R(122,94,126,30,steel,blue);W(185,109,"3 kg",ink,18);
  for(let i=0;i<x;i++)R(150,73-21*i,70,20,steel,gold,2);
  W(185,83-21*(x-1),x+" kg",ink,18);
  A(122-3.5*z,108,122,108,blue,3);W(69,85,z+" N",blue,18);
  // The upper force is what synchronous motion would require. No kinetic
  // coefficient is supplied, so there is no invented post-slip trajectory.
  const p=283,lim=3.92*x;
  W(370,24,"a = "+fmtM(y)+" m/s²",blue,18);
  L(p,51,p+21*y,51,steel,2);A(p,51,p+21*y*t,51,blue);
  W(369,84,"fₛ max = "+fmtM(lim)+" N",ink,18);
  L(p,109,p+160,109,steel,3);
  L(p+10*lim,96,p+10*lim,122,ink,2.3);
  A(p,109,p+10*w,109,w>lim?red:mint,3.5);
  W(371,139,"f = "+fmtM(w)+" N",w>lim?red:mint,19);
});

draw("two-rope-equilibrium",({x,z,y,w,t})=>{
  L(39,112,441,112,steel,1.5,true);
  for(const [a,q,d,c] of [[x,y,-1,mint],[z,w,1,gold]]){
    const p=s=>[240+d*s*cos(degM(a)),112-s*sin(degM(a))];
    const [X,Y]=p(1.5*q);
    L(240,112,...p(105),dim,2);C(...p(105),5,steel,ink);
    pathM(18,f=>[240+d*36*cos(degM(a)*f),112-36*sin(degM(a)*f)],c,1.5);
    L(X,Y,X,112,dim,1.4,true);L(X,112,240,112,c,1.8);
    A(240,112,X,Y,c,3.2);C(...p(t*q*1.5),3.2,ink);
    W(240+d*170,47,a+"°",c,21);
    W(240+d*170,78,fmtM(q)+" N",ink,18);
  }
  L(240,112,240,124,ink);C(240,112,4,ink);
  P([[227,124],[253,124],[265,144],[215,144]],gold,2,steel,true);L(220,148,260,148,gold,4);
});

draw("conveyor-friction",({x,y,t})=>{
  // One second of slip and entrainment. Constant |a| = 3 m/s² while slipping.
  const u=x-3,h=min(t,abs(u)/3),slip=u*h-sign(u)*1.5*h*h;
  const p=96+60*(3*t+slip),v=3+sign(u)*max(0,abs(u)-3*t),heat=max(0,y-(v-3)**2);
  R(29,94,424,32,steel,blue,16);
  for(const k of [46,436]){
    C(k,110,13,bg,dim);L(k,110,k+12*cos(180*t/16),110+12*sin(180*t/16),blue);
  }
  for(let i=0;i<17;i++){
    const a=48+(i*22+180*t)%374;L(a,97,a+12,97,mint,2.5);
  }
  R(p-28,57,56,37,steel,gold);
  for(const d of [-20,20])L(p+d,59,p+d,92,dim,3);
  L(96+180*t,92,96+180*t,107,ink,3);
  if(v)A(p-27,46,p-27+13*v,46,gold);else C(p-27,46,4,bg,gold);
  A(p-27,115,p+12,115,blue);
  W(421,144,"3 m/s",blue,18);
  L(140,18,320,18,steel,7);
  if(heat>1e-10)L(140,18,140+20*heat,18,red,5);
  L(140+20*y,10,140+20*y,26,ink,2);W(384,18,"Q = "+fmtM(y)+" J",red,18);
});

draw("atwood",({x,y,t})=>{
  const d=3.5*(2*x-10)*t*t;
  C(240,39,32,steel,ink);
  for(let k=0;k<4;k++){
    const a=k*PI/2-d/32;
    L(240,39,240+27*cos(a),39+27*sin(a),k?dim:gold,2.5);
  }
  C(240,39,6,bg,ink);
  for(const [s,m,c] of [[-1,x,mint],[1,10-x,gold]]){
    const p=240+32*s,h=117-d*s;
    L(p,39,p,h,ink);R(p-23,h,46,6,steel,ink,1);
    for(let k=0;k<m;k++)R(p-18,h-4.7*(k+1),36,4.2,c,"none",1);
    W(240+s*179,87,m+" kg",c,19);
    const z=p+42*s;
    if(m!==5)A(z,h-18,z,h-18+sign(m-5)*22,blue);else C(z,h-18,5,bg,blue);
    W(240+s*160,35,fmtM(y)+" N",ink,18);
  }
});

draw("newton3",({x,y,t})=>{
  const f=[90,100,80,60][x],c=[red,blue,gold,mint][x],m=[60,80,40,75][x];
  const u=t/.45,pushing=u<=1,travel=9*(pushing?u*u:2*u-1);
  trackM(129);
  for(const [d,a,kg,cc] of [[-1,y,m,c],[1,f/60,60,ink]]){
    const p=240+d*(34+a*travel),hand=pushing?240:p-d*(34+9*a),palm=hand+3*d;
    const dx=palm-p,r=hypot(dx,11),fwd=sqrt(max(0,27**2-r*r/4))/r;
    const elbow=[(p+palm)/2+11*d*fwd,65.5+abs(dx)*fwd];
    C(p,44,10,cc);L(p,55,p+d*9,93,cc,9);
    P([[p,60],elbow,[palm,71]],cc,5);C(palm,71,3.4,cc);
    for(const side of [-1,1]){
      const foot=p+d*9+side*18;
      L(p+d*9,93,foot,119,cc,5);L(foot-9,120,foot+9,120,cc,5);
      L(foot-10,126,foot+10,126,dim,2);
    }
    if(pushing){
      A(240+d*6,18,240+d*(6+f),18,cc);
      W(240+d*145,18,f+" N",cc,18);
    }
    W(240+d*178,67,kg+" kg",cc,18);
    L(240+d*34,146,p,146,cc,3);L(240+d*34,141,240+d*34,151,dim,2);
  }
});

draw("torque-equilibrium",({x,y,t})=>{
  const X=r=>151+214*r,theta=y*PI/40;
  const p=(a,r)=>[298+r*sin(a),57-r*cos(a)];
  pathM(42,s=>p(PI*(s-.5),43),steel,5);
  for(let i=-10;i<=10;i++)L(...p(PI*i/20,i%5?39:35),...p(PI*i/20,44),dim,1.5);
  L(...p(0,35),...p(0,48),ink);L(298,57,...p(theta*t,37),mint,3);
  C(...p(theta,43),4,bg,mint);C(298,57,4,ink);
  W(404,37,signedM(y)+" N·m",mint,18);
  W(78,42,"0.5 m",violet,18);W(180,42,x+" m",gold,18);
  L(X(-.5),79,X(1.32),79,ink,5);
  for(let i=-10;i<=25;i++)L(X(i/20),76,X(i/20),i%5?72:66,dim,1.5);
  P([[151,79],[134,97],[168,97]],dim,2,steel,true);C(151,79,5,bg,ink);
  for(const [u,s,c] of [[X(-.5),"?",violet],[X(x),"2 kg",gold]]){
    L(u,79,u,105,c);R(u-23,105,46,30,steel,c);W(u,120,s,c,18);
  }
});

draw("force-table",({x,z,y,t})=>{
  const dx=[-1,0,-.6][x]*z,dy=[0,1,.8][x]*z;
  C(109,80,67,bg,steel,4);
  for(let k=0;k<24;k++){
    const a=k*tauM/24;
    L(109+61*cos(a),80+61*sin(a),109+67*cos(a),80+67*sin(a),k%6?dim:ink,k%6?1.5:3);
  }
  A(109,80,136,80,gold);A(109,80,109,44,blue);
  A(109,80,109+9*dx,80+9*dy,violet);C(109,80,4,bg,ink);
  W(230,36,"4 N ↑",blue,18);W(230,78,"3 N →",gold,18);W(230,120,z+" N "+["←","↓","↙"][x],violet,18);
  // Translate the same vectors head to tail. The third direction is 3:4.
  const u=330+12*(3+dx),v=87+12*(-4+dy);
  const order=x===0?[0,1,2]:x===1?[1,0,2]:[1,2,0];
  let p=330,q=87;
  for(const i of order){
    const [a,b,c]=[[36,0,gold],[0,-48,blue],[12*dx,12*dy,violet]][i];
    A(p,q,p+a,q+b,c);p+=a;q+=b;
  }
  if(y)A(330,87,u,v,mint,2.5);else C(330,87,7,bg,mint,2.5);
  C(330+(u-330)*t,87+(v-87)*t,3.8,ink);
  W(365,143,"ΣF = "+fmtM(y)+" N",mint,19);
});

draw("hookes-law",({x,y,t})=>{
  const X=181,Y=s=>15+5.5*s,h=Y(3.4+t*(y-3.4));
  R(112,6,165,9,steel,dim);
  L(258,Y(0),258,Y(24),dim,3);
  for(let s=0;s<=24;s++){
    L(258,Y(s),s%4?269:279,Y(s),s%4?dim:ink,s%4?1.4:2);
    if(s%4===0)W(303,Y(s),s,ink,18);
  }
  W(375,19,"cm",dim,18);
  S(X,15,X,h-4,7,11,mint);
  R(X-19,h-4,38,8,steel,ink,2);A(X+20,h,255,h,gold);
  for(let k=0;k<x;k++)R(X-24,h+6+7*k,48,6,gold,"none",1);
  W(73,83,x+" N",gold,20);
  L(258,Y(y),203,Y(y),blue,1.6,true);C(258,Y(y),4.5,bg,blue,2);
  W(389,85,fmtM(y)+" cm",blue,20);
});

draw("apparent-weight",({x,y,t})=>{
  const a=[-1,2,-3,0,1][x],v0=3*[1,-1,-1,1,1][x],s=.7*t;
  const h=121-7*(v0*s+a*s*s/2),v=v0+a*s;
  L(175,6,175,h-91,dim,4);
  for(const u of [111,239])L(u,9,u,150,steel,5);
  R(119,h-91,112,94,steel,dim,4);R(126,h-85,98,80,bg);
  C(173,h-68,9,ink);L(173,h-56,173,h-34,blue,10);
  for(const d of [-1,1]){
    L(173+d*4,h-35,173+12*d,h-17,ink,5);
    L(173+8*d,h-54,173+17*d,h-38,blue,4);
  }
  R(144,h-15,58,9,mint);
  A(66,79,66,79-11*v,blue);W(42,79,"v",blue,19);
  if(a)A(285,79,285,79-18*a,gold);else C(285,79,5,bg,gold);
  W(267,79,"a",gold,19);
  A(372,79,372,79-.1*y,mint);A(372,79,372,128,red);C(372,79,3,ink);
  W(423,41,fmtM(y)+" N",mint,18);W(423,112,"490 N",red,18);
});

draw("spring-series-parallel",({x,z,y,t})=>{
  // Both springs have the same free length. The lower tie starts at
  // the same zero for all three connections.
  const h=60+1.56*y*t,top=x?35:10;
  R(99,top-5,146,6,steel,dim,2);
  L(101,60,308,60,dim,1.5,true);
  if(x===0){
    const split=35+15.6*t;
    S(172,10,172,split,6,9,mint);S(172,split,172,h,6,10,gold);
    C(172,split,3.5,ink);
  }else if(x===1){
    S(142,35,142,h,6,9,mint);S(202,35,202,h,6,10,gold);
    L(136,h,208,h,ink,4);
  }else S(172,35,172,h,6,10,gold);
  R(145,h+2,54,24,steel,ink);W(172,h+14,"6 N",ink,18);
  if(x!==2)W(60,57,"60 N/m",mint,18);
  W(362,28,z+" N/m",gold,19);
  L(282,60,282,122.4,dim);
  for(let i=0;i<=8;i++)L(282,60+7.8*i,i%2?289:296,60+7.8*i,dim,1.5);
  A(236,h,279,h,blue);C(282,60+1.56*y,4,bg,blue);
  W(395,93,fmtM(y)+" cm",blue,21);
});

draw("rolling-motion",({x,y,t})=>{
  const a=degM(x),travel=min(3.2*t,y),d=180*(travel/y)**2;
  // Match the rolling drum on the 278-unit three-dimensional rail.
  const radius=180*20/278;
  const at=(s,r=0)=>[273+(s-180)*cos(a)+r*sin(a),131+(s-180)*sin(a)-r*cos(a)];
  P([at(0),at(180),[at(0)[0],131]],dim,2,steel,true);
  P([at(0),at(180),at(180,-8),at(0,-8)],dim,1,steel,true);
  for(let i=0;i<=8;i++)L(...at(i*22.5),...at(i*22.5,i%4?-4:-8),ink,1.5);
  const [u,h]=at(d,radius),phi=d/radius;
  C(...at(180,radius),radius,"none",blue,1.6);C(u,h,radius,steel,mint);
  L(u,h,u+11*cos(phi),h+11*sin(phi),ink,3);C(u,h,2.6,gold);
  W(53,46,x+"°",gold,21);W(195,147,"2 m",ink,18);
  clockM(384,97,62,travel,y,3.5,14);
});

draw("lever-machine",({x,z,y,w,t})=>{
  const H=76,CX=322,r=54,h=z*t,b=sqrt(r*r-h*h);
  const u=CX-b*x,v=H+x*h,tip=CX+b;
  P([[CX,H],[CX-19,148],[CX+19,148]],dim,2,steel,true);
  L(CX-x*r,H,CX+r,H,dim,1.5,true);
  L(u,v,tip,H-h,ink,5);C(CX,H,6,gold,bg);
  for(let k=1;k<x;k++)C(CX-b*k,H+h*k,3,bg,dim);
  R(u-9,v-4,18,8,mint);A(u,v-9-.27*y,u,v-9,mint);
  C(tip,H-h,4.5,steel,gold);R(tip-34,H-h-34,68,30,steel,gold);W(tip,H-h-19,"360 N",gold,18);
  L(420,H,420,H-z,gold,2.5);L(411,H-z,431,H-z,gold);
  W(439,95,z+" cm",gold,18);
  const ruler=CX-r*x-17;
  L(ruler,H,ruler,H+w,blue,2.6);L(ruler-7,H+w,ruler+7,H+w,blue);
  L(ruler-9,H+42,ruler+9,H+42,ink,2,true);
  W(125,16,"F = "+fmtM(y)+" N",mint,19);W(278,16,fmtM(w)+" cm",blue,18);
});

draw("pulley-system",({x,y,t})=>{
  const n=[2,6,3,1,4][x],force=[240,600,480,150,360][x],r=11;
  const H=34,h=102-44*t/n,X=i=>210-r*(n-1)+2*r*i;
  R(115,8,271,8,steel,dim);
  const wheel=(u,v,a)=>{
    L(u,v,u,v===H?16:h+15,dim,4);
    C(u,v,r,steel,dim);L(u,v,u+8*cos(a),v+8*sin(a),ink,2);C(u,v,2.3,dim);
  };
  const path=[[X(0),n%2?h+15:16]];
  for(let i=0;i<n;i++){
    const fixed=(n-i)%2===1,p=X(i)+r,v=fixed?H:h;
    wheel(p,v,(fixed?1:-1)*(i+1)*44*t/(r*n));
    for(let k=0;k<=12;k++){
      const a=PI+(fixed?1:-1)*k*PI/(i===n-1?24:12);
      path.push([p+r*cos(a),v+r*sin(a)]);
    }
  }
  wheel(357,H,44*t/r);
  for(let j=0;j<=8;j++)path.push([357+r*sin(j*PI/16),H-r*cos(j*PI/16)]);
  const end=62+44*t;
  path.push([357+r,end]);P(path,mint,2.3);
  R(210-max(43,n*r),h+12,2*max(43,n*r),7,steel,ink,2);
  R(170,h+19,80,27,steel,gold);W(210,h+32,force+" N",gold,18);
  R(355,end-4,26,8,blue);A(368,end+6,368,end+6+.19*y,blue);
  W(73,54,"n = "+n,mint,19);W(73,89,"η = 82%",dim,18);
  W(71,124,fmtM(y)+" N",blue,19);
});

draw("contact-pressure",({x,z,y,t})=>{
  const a=x===50?5:4,b=x===20?5:10,h=200/x;
  const press=min(1,4*t)*min(1,max(0,(.85-t)*3)),Y=116+14*press,top=Y-7*h;
  R(45,130,136,10,steel,dim,2);R(113-b*3.5,top,7*b,7*h,steel,gold,2);
  L(108-b*3.5,top-4,118+b*3.5,top-4,dim,5);
  A(113,top-8-.09*z,113,top-8,mint,3.5);
  W(50,22,z+" N",mint,18);
  // Orthographic plan view of the imprint, one cell per square centimetre.
  const u=344-7*b,v=77-7*a,c=y>90?red:y>50?gold:blue;
  R(u-5,v-5,14*b+10,14*a+10,bg,dim,2);
  for(let i=0;i<b;i++)for(let j=0;j<a;j++)R(u+i*14+1,v+j*14+1,12,12,t<.25?steel:c,"none",1);
  W(344,20,a+" × "+b+" cm",ink,19);
  W(343,139,fmtM(y)+" kPa",ink,20);
  L(218,128,218,16,dim,2);L(211,128-.7*y,226,128-.7*y,c,4);
  for(let i=0;i<=4;i++){
    L(218,128-28*i,228,128-28*i,dim,1.3);
    if(i%2===0)W(191,128-28*i,40*i,dim,18);
  }
});

draw("truss-bridge",({x,y,t})=>{
  const X=k=>240+20*x*(k/8-.5),h=109,v=h-40;
  for(let k=0;k<8;k++){
    L(X(k),k%2?h:v,X(k+1),k%2?v:h,blue,2.3);
    L(X(k),v,X(k+1),v,k===3||k===4?(y>1800?red:gold):dim,k===3||k===4?6:3);
  }
  for(let k=0;k<=8;k++)L(X(k),h,X(k),v,dim,1.8);
  L(X(0),h,X(8),h,ink,4);
  for(const u of [X(0),X(8)]){
    P([[u,h],[u-14,h+23],[u+14,h+23]],dim,2,steel,true);C(u,h,4.5,gold);
  }
  const b=19+11*t;
  A(240,b-12,240,b+33,gold,3.5);W(302,21,"1200 N",gold,18);
  for(const d of [-1,1])A(240+d*(8+y/30),52,240+d*8,52,mint);
  L(29,23,164,23,steel,6);L(29,23,29+y/20,23,y>1800?red:gold,4);
  L(119,11,119,35,ink,2);
  W(93,49,"1800 N",ink,18);W(240,143,x+" m",ink,18);
  W(420,28,fmtM(y)+" N",mint,18);
});

draw("incline-friction-coefficient",({x,y,t})=>{
  const a=degM(x),u=130-80*y*t*t;
  const p=(s,h=0)=>[50+s*cos(a)-h*sin(a),135-s*sin(a)-h*cos(a)];
  P([p(0),p(187),[p(187)[0],135]],dim,2,steel,true);
  L(...p(130),...p(130,32),ink,1.4,true);
  P([p(u-19),p(u-19,24),p(u+19,24),p(u+19)],blue,2.5,bg,true);
  L(...p(u-10,7),...p(u+10,7),ink,3.5);
  L(...p(109,-7),...p(109,18-23*min(1,8*t)),red,3);
  W(57,42,x+"°",gold,21);
  W(368,31,"μₛ = ?",dim,20);
  R(324,57,88,65,steel,dim,4);R(331,64,74,51,bg);
  W(368,89,y,y?gold:mint,34);
});

draw("collision",({x,y,t})=>{
  const d=138*abs(1-2*t)*(t<.5?1:x),v=t<.5?-1:x;
  trackM(100);
  for(const [s,c] of [[-1,mint],[1,gold]]){
    const u=240+s*(23+d);cartM(u,100,c);
    W(u,62,"1 kg",c,18);
    if(v)A(u,44,u+s*v*40,44,c);else C(u,44,5,bg,c);
    L(240+23*s,102,240+23*s,116,dim,1.4,true);
  }
  W(240,17,"e = "+x,ink,18);
  L(56,136,312,136,steel,7);if(y)L(56,136,56+16*y,136,mint,5);
  C(56+16*y,136,4.2,bg,mint);W(395,136,fmtM(y)+" J",mint,19);
});

draw("momentum-cons",({x,z,y,w,t})=>{
  const a=t<.4?213-(.4-t)*65*z:213+(t-.4)*65*y,b=max(213,a)+65;
  trackM(101,33,449);cartM(a,101,mint,60);cartM(b,101,gold,60);
  for(let n=0;n<x;n++)R(a+(n%3-1)*17-8,63-13*Math.floor(n/3),16,12,steel,mint,2);
  R(b-21,60,42,15,steel,gold,2);
  L(a+29,85,a+32.5,85,dim,5);L(b-29,85,b-32.5,85,dim,5);
  if(t>=.4)R(a+26,78,13,14,mint,"none",2);
  W(a,37,(2+x)+" kg",mint,18);W(b,46,"4 kg",gold,18);
  A(a-18,15,a-18+16*(t<.4?z:y),15,blue);
  const initial=(2+x)*z*z/2,k=initial-w;
  L(40,135,40+2.5*initial,135,red,9);L(40,135,40+2.5*k,135,mint,9);
  L(40+2.5*k,124,40+2.5*k,146,ink,2);
  W(382,135,"損失"+" "+fmtM(w)+" J",red,18);
});

draw("impulse",({x,z,y,t})=>{
  const area=t<.5?t*t:.5-(1-t)**2;
  const integral=t<.5?t**3/3:t*.5-.25+(1-t)**3/3;
  const v=5-.5*x*z*area,p=94+27*(5*z*t-.5*x*z*z*integral);
  const peak=[65+49*z,82-3.25*x],u=65+98*z*t,h=82-3.25*x*(1-abs(1-2*t));
  L(65,11,65,82,dim);L(65,82,269,82,dim);
  P([[65,82],peak,[65+98*z,82]],gold,2,steel,true);
  L(u,h,u,82,mint,2);C(u,h,3.8,mint);
  W(35,26,"|F|",gold,18);W(293,91,z+" s",gold,18);
  L(301,47,451,47,dim);
  for(let k=-5;k<=5;k++)L(376+15*k,47,376+15*k,k?54:59,dim,1.6);
  W(301,25,"−5",ink,18);W(451,25,"+5",ink,18);
  stopM(376+15*v,47,blue);C(376+15*y,47,4,bg,mint);
  W(377,82,signedM(y)+" m/s",mint,19);
  trackM(142,36,441);cartM(p,142,mint,47);L(94,143,94,155,ink,2.5);
  if(abs(v)>1e-6)A(p,112,p+12*v,112,blue);else C(p,112,4,bg,blue);
});

draw("collision2d",({x,y,t})=>{
  const r=14,a=sqrt(1-x*x),scale=r/18,X=162,H=72;
  const contact=X-2*r*a,Y=H+2*r*x,dr=(205*t-119)*scale+2*r*a,s=max(0,dr);
  const white=[contact+min(0,dr)+s*x*x,Y+s*x*a],target=[X+s*a*a,H-s*x*a];
  R(14,8,268,145,bg,steel,6);
  L(30,H,271,H,dim,1.4,true);L(33,Y,contact,Y,ink,1.5);
  L(40,H,40,Y,gold,3);C(40,Y,3,gold);
  L(contact,Y,X,H,dim,1.5,true);
  C(...white,r,ink,blue,2);C(...target,r,red);
  // Read velocities at a common origin without obscuring the contact geometry.
  const o=351,h=78,u=o+81*x*x,v=h+81*x*a;
  L(o,h,o+81,h,dim,2,true);
  A(o,h,o+81*a*a,h-81*x*a,red,2.8);
  if(x)A(o,h,u,v,blue,2.8);else C(o,h,4,bg,blue);
  L(u,v,o+81,h,dim,1.4,true);C(o,h,2.5,ink);
  W(387,17,"v₀ = 5 m/s",ink,18);W(380,141,"速さの差"+" "+fmtM(y)+" m/s",mint,18);
});

draw("recoil",({x,y,t})=>{
  const p=153-32*y*t,u=222+32*x*t;
  L(30,102,445,102,dim,2,true);
  R(p-53,78,106,23,steel,blue);R(p-43,45,61,33,steel,violet);
  W(p-13,62,"?",ink,22);R(p+18,51,21,20,steel,dim,2);
  C(u,66,13,gold);L(222,49,222,103,dim,1.4,true);
  A(222,111,u,111,gold,2.6);A(153,111,p,111,blue,2.6);
  W(332,28,"0.5 kg  ·  "+x+" m/s",gold,18);
  W(111,20,fmtM(y)+" m/s",blue,19);
  L(65,131,220,131,dim);
  for(let k=0;k<=15;k++)L(220-9.6*k,131,220-9.6*k,k%5?138:143,dim,1.4);
  stopM(220-192*y*t,131,blue);C(220-192*y,131,4,bg,blue);
  W(259,132,"×6",blue,18);
});

draw("ballistic-pendulum",({x,y,t})=>{
  const scale=.72,H=18,length=145*scale,X=200,clayRadius=14*Math.cbrt(x/600),r=clayRadius*scale;
  const impact=.34*(210-19.5-clayRadius-63)/116*sqrt(x/600);
  const s=max(0,(t-impact)/(1-impact)),peak=Math.acos(1-y/20),a=peak*sin(s*PI/2);
  const bob=b=>[X+length*sin(b),H+length*cos(b)],[u,v]=bob(a);
  const body=(d,h)=>[u+d*cos(a)+h*sin(a),v-d*sin(a)+h*cos(a)];
  const left=X-(210-63)*scale,stop=X-(19.5+clayRadius)*scale;
  L(X-48,H,X+48,H,steel,7);L(X,H,X,H+length,dim,1.5,true);
  pathM(20,q=>bob(peak*q),dim,1.6);L(X,H,u,v,ink,2.5);C(X,H,4,ink);
  const b=19.5*scale;
  P([body(-b,-13),body(b,-13),body(b,13),body(-b,13)],mint,2,steel,true);
  const clay=t<impact?[left+(stop-left)*t/impact,H+length]:body(-b-r,0);
  C(...clay,r,gold);C(u,v,2.8,ink);
  W(88,51,x+" g",gold,20);W(88,79,"0.2 J",ink,18);
  const Y=d=>132-37*d;
  L(348,Y(0),348,Y(3),dim);
  for(let i=0;i<=15;i++){
    L(348,Y(i/5),i%5?357:364,Y(i/5),dim,1.5);
    if(i%5===0)W(305,Y(i/5),i/5,dim,18);
  }
  const rise=20*(1-cos(a));
  L(322,Y(rise),346,Y(rise),gold,3);C(348,Y(y),4,bg,mint);
  W(417,67,"h",mint,19);W(417,96,fmtM(y)+" cm",mint,18);
});

draw("center-of-mass",({x,y,t})=>{
  const X=s=>60+36*s,u=X(5+(y-5)*t),h=89+10*(1-t);
  L(X(0),86,X(10),86,ink,5);
  for(let n=0;n<=10;n++)L(X(n),82,X(n),n%5?91:98,ink,2);
  L(240,24,240,114,dim,1.5,true);
  for(const [p,m,c] of [[60,3,blue],[420,x,mint]]){
    R(p-33,60-3.6*m,66,24+3.6*m,steel,c);
    W(p,72-1.8*m,m+" kg",ink,18);
  }
  P([[u,h],[u-15,h+24],[u+15,h+24]],gold,2,steel,true);
  stopM(X(y),83,gold,6);
  W(60,126,"0 m",dim,18);W(420,126,"10 m",dim,18);
  W(240,140,"5 m",ink,18);
});

draw("force-time-profile",({x,y,t})=>{
  const duration=[.4,.6,.8,1,.25][x],v=[0,.5,.25,.5,0][x];
  const d=285*duration,h=.8*y,H=123,origin=56;
  const shape=[[origin,H],[origin+d*v,H-h],[origin+d*(1-v),H-h],[origin+d,H]];
  L(origin,16,origin,H,dim);L(origin,H,351,H,dim);
  for(let i=1;i<=3;i++){
    L(origin,H-32*i,341,H-32*i,steel,1.2,true);W(29,H-32*i,40*i,dim,18);
  }
  for(let i=0;i<=10;i++)L(origin+28.5*i,H,origin+28.5*i,H+(i%5?5:10),dim,1.5);
  const u=origin+d*t,k=v?min(1,t/v,(1-t)/v):1,c=H-h*k;
  const reached=shape.filter(([p])=>p<u);
  if(t)P([...reached,[u,c],[u,H]],steel,1,steel,true);
  P(shape,mint,2.8);L(u,H,u,c,gold,1.6);C(u,c,4.7,gold);
  W(198,143,duration+" s",gold,18);
  W(412,46,fmtM(y)+" N",mint,19);W(412,86,"30 N·s",ink,19);
});

draw("rocket-equation",({x,y,t})=>{
  const p=x/100,m=1-p*t,v=-2*Math.log(m);
  const u=142+78*2*(p*t+m*Math.log(m))/p;
  R(u-39,39,78,40,steel,mint,4);
  P([[u+39,39],[u+71,59],[u+39,79]],mint,2,steel,true);
  P([[u-39,50],[u-56,44],[u-56,74],[u-39,68]],dim,2,bg,true);
  C(u+15,59,10,bg,blue);L(u-25,40,u-25,78,gold,5);
  if(t<1)for(let i=0;i<10;i++){
    const a=(i/10+3*t)%1;
    C(u-60-58*a,59+12*(1+a)*sin(i*tauM/10),3-a,gold);
  }
  if(v)A(u,21,u+34*v,21,blue);else C(u,21,4,bg,blue);
  W(382,66,"vₑ = 2 km/s",ink,18);
  const split=46+320*(1-p);
  R(46,106,320,20,bg,dim,2);R(46,106,320*(1-p),20,steel,"none",1);
  if(t<1)R(split,106,320*p*(1-t),20,gold,"none",1);
  L(split,99,split,131,mint,2.5);
  for(let k=0;k<=10;k++)L(46+32*k,128,46+32*k,135,dim,1.4);
  W(417,116,x+" %",gold,19);
});

draw("multistage-rocket",({x,z,y,w,t})=>{
  // The booster coasts after separation. The upper stage retains its
  // inherited velocity and acquires an additional logarithmic increment.
  const stage=(ratio,s,c)=>{
    const a=1-1/ratio,m=1-s*a;
    return [-c*Math.log(m),c*(a*s+m*Math.log(m))/a];
  };
  const a=min(1,t*2),b=max(0,t*2-1),[v1,d1]=stage(x,a,2),[v2,d2]=stage(z,b,3);
  const p=94+36*(d1+v1*b),q=p+78+36*d2;
  R(p-35,38,70,34,steel,blue);R(q-36,39,72,32,steel,gold);
  P([[q+36,39],[q+62,55],[q+36,71]],gold,2,steel,true);
  P([[p-35,48],[p-46,43],[p-46,67],[p-35,62]],dim,1.7,bg,true);
  P([[q-36,49],[q-43,45],[q-43,65],[q-36,61]],dim,1.7,bg,true);
  if(a>0&&a<1)P([[p-47,48],[p-76,55],[p-47,62]],blue,1.5,blue,true);
  if(b>0&&b<1&&q-p>80)P([[q-43,49],[max(q-71,p+36),55],[q-43,61]],gold,1.5,gold,true);
  W(p,55,"I",blue,18);W(q,55,"II",gold,18);
  W(p,19,x+"×",blue,18);W(q,19,z+"×",gold,18);
  const u=49+58*v1;
  L(49,107,49+58*y,107,steel,4);L(49+58*y,99,49+58*y,115,ink,2);
  if(v1)A(49,107,u,107,blue,4);
  if(v2)A(u,107,u+58*v2,107,gold,4);
  W(132,137,"vₑ₁ = 2 km/s",blue,18);W(339,137,"vₑ₂ = 3 km/s",gold,18);
});

draw("water-rocket",({x,y,t})=>{
  const h=127-55*y*t*t,fill=11*(x-.5);
  trackM(130,113,338);
  R(195,h-42,44,42,steel,mint);
  P([[195,h-42],[217,h-60],[239,h-42]],mint,2,steel,true);
  if(fill>0)R(200,h-fill-4,34,fill,blue,"none",2);
  for(const d of [-1,1])P([[217+22*d,h-21],[217+32*d,h-3],[217+22*d,h-3]],mint,2,steel,true);
  if(y)for(let k=0;k<7;k++){
    const a=(k/7+2*t)%1;
    C(217+12*a*cos(k),h+min(128-h,44)*a,1.9,blue);
  }
  A(278,h-41,278,h-41+1.3*9.8*x,gold);
  W(347,h-26,x+" kg",gold,19);W(79,42,"F = ?",ink,19);
  R(54,69,50,47,bg,dim,4);W(79,92,y,y?mint:ink,30);
});

draw("crumple-zone",({x,z,y,w,t})=>{
  const front=117+98*w*(2*t-t*t),limit=117+98*2.1,load=8+.035*(x-900);
  trackM(115,26,449);R(416,46,23,69,steel,dim);
  for(let k=0;k<4;k++)L(418,64+k*15,436,55+k*15,gold,3);
  const cells=Array.from({length:19},(_,i)=>[front+4+(412-front)*i/18,91+(i%2?10:-10)]);
  P(cells,gold,2.5);cartM(front-37,115,blue,74);
  R(front-64,89-load,52,load,steel,gold,2);L(front,71,front,115,ink,4);
  L(117,121,117,145,dim,2);L(limit,58,limit,130,ink,2,true);
  L(117,135,117+98*w,135,mint,3.5);stopM(117+98*w,135,mint,6);
  W(57,138,"0 m",dim,18);W(limit,149,"2.1 m",ink,18);
  A(414,28,414-1.2*y,28,red);L(342,13,342,35,ink,2);W(342,46,"60 kN",ink,18);
  W(67,25,x+" kg",gold,18);W(165,25,z+" s",dim,18);
});

draw("skateboard-push",({x,z,y,t})=>{
  const u=x*t,left=206-38*75*u*u/60,right=282+38*75*u*u/z;
  trackM(120);const mid=(left+right)/2;
  for(const [p,d,c,m] of [[left,-1,mint,60],[right,1,gold,z]]){
    R(p-33,104,66,6,c,"none",3);
    for(const j of [-1,1]){
      C(p+21*j,115,5,bg,dim);
      P([[p+17*j,104],[p+14*j-8*d,91],[p,81]],dim,4.8);
    }
    L(p,81,p-8*d,51,c,9);C(p-11*d,41,9,c);
    P([[p-8*d,58],[p-19*d,71],[p-32*d,64]],c,4.5);
    const pack=14+.18*(m-30);R(p+10*d-6,71-pack/2,12,pack,steel,c,2);
    if(u)A(p,18,p+d*18*150*u/m,18,c);else C(p,18,4,bg,c);
    W(p,143,m+" kg",c,18);
  }
  L(left+32,64,mid,64,dim,8);L(mid,64,right-32,64,gold,5);C(mid,64,5,bg,ink);
  W(68,46,x+" s",ink,18);W(72,80,fmtM(y)+" m/s",blue,18);
});

draw("work-power",({x,y,t})=>{
  const v=[1,1,1.5,2,2.5,3][x],angle=[0,30,45,60,45,60][x],a=degM(angle);
  const p=118+59*v*t,u=p+27+72*cos(a),h=81-72*sin(a);
  trackM(115);cartM(p,115,mint,64);R(p-30,66,59,32,steel,mint);
  for(const d of [-16,16])L(p+d,67,p+d,98,dim,3.5);
  L(p-9,61,p+9,61,dim,5);
  L(p+27,81,u,81,ink,1.6,true);
  if(a)L(u,81,u,h,dim,1.6,true);
  // Constant speed: the horizontal components cancel, on one force scale.
  A(p+27,81,u,h,gold);A(p-30,88,p-30-72*cos(a),88,red);
  W(p-30-36*cos(a),70,"f",red,18);
  W(423,31,"20 N",gold,19);W(423,63,angle+"°",gold,19);
  A(p,140,p+30*v,140,blue);W(69,140,v+" m/s",blue,18);
});

draw("work-energy",({x,y,t})=>{
  const s=x*t,p=80+35*s,F=16-2*s,E=5+10*s-s*s,gate=80+35*x;
  L(80,23,380,23,steel,10);L(80,23,80+10*E,23,mint,8);
  C(80+10*y,23,5,bg,mint);W(43,23,"K",mint,18);
  W(430,23,fmtM(y)+" J",mint,18);
  trackM(115,29,435);R(411,68,17,47,steel,dim,2);
  S(p+23,95,411,95,7,6,dim);cartM(p,115,mint,46);
  for(let u=0;u<=8;u++){
    const X=80+35*u;
    L(X,122,X,131,dim,1.5);
    if(u%2===0)W(X,145,u,dim,18);
  }
  W(402,145,"m",dim,18);stopM(gate,131,blue,7);
  A(p-23,57,p-59,57,red,3);L(p,60,p,87,blue,1.5,true);
  if(F)A(p+23,57,p+23+6*F,57,gold);else C(p+23,57,4,bg,gold);
});

draw("energy-track",({x,y,t})=>{
  const Y=h=>136-20*h,reach=(x-.5)/3,r=1-sqrt(max(0,1-1/reach));
  const u=max(0,(t-.55)/.45),up=t===1?min(1,reach):reach*(1-(1-r*u)**2);
  const end=min(1,reach),d=(t/.36)**2;
  const p=t<.36?[47+115*d,Y(x*(1-d))]:t<.55?[162+77*(t-.36)/.19,Y(0)]:
    [239+128*up,Y(3*up)];
  P([[47,Y(x)],[162,Y(0)],[239,Y(0)],[367,Y(3)],[388,Y(3)]],ink,3);
  L(162,139,239,139,red,6);
  for(let j=0;j<6;j++)L(166+13*j,137,171+13*j,142,steel,2.5);
  L(30,Y(0),30,Y(x),gold,2);L(25,Y(x),47,Y(x),gold,2);
  C(239+128*end,Y(3*end),7,bg,mint,1.8);
  C(...p,6.5,blue);C(...p,2,ink);
  W(72,17,x+" m",gold,18);W(202,103,"−9.8 J",red,18);
  W(347,50,"3 m",ink,18);
  const h=Y(3+y/19.6);
  L(417,Y(1),417,Y(5),dim,2);
  for(let i=2;i<=10;i++)L(417,Y(i/2),i===6?440:427,Y(i/2),i===6?ink:dim,1.5);
  L(406,h,431,h,mint,3);
  if(y)A(398,Y(3),398,h,y>0?mint:red);else C(398,h,4,bg,mint);
  W(366,17,"ΔE = "+signedM(y)+" J",mint,18);
});

draw("potential",({x,z,y,t})=>{
  const g=9.8,omega=sqrt(x),apart=Math.acos(-g/(x*z-g))/omega;
  const out=sqrt(x*z*z-2*g*z),time=t*(apart+out/g);
  const d=time<=apart?(z-g/x)*(1-cos(omega*time)):z+out*(time-apart)-g*(time-apart)**2/2;
  const seat=c=>137-110*(.8-c),h=seat(z-min(d,z)),D=v=>136-12.5*v;
  R(87,137,115,11,steel,dim);S(144,136,144,h,7,13,blue);
  L(118,h,170,h,ink,4);L(108,seat(z),182,seat(z),dim,1.4,true);
  if(time<=apart)C(144,h-11,9,mint);
  L(184,seat(0),184,seat(z),gold,2);L(179,seat(0),189,seat(0),gold,2);
  W(75,21,x+" N/m",blue,18);W(207,21,"ばね拡大図",dim,18);
  L(278,13,278,146,steel,1.6);W(232,78,z+" m",gold,18);
  L(335,D(0),335,D(9),dim,2);
  for(let i=0;i<=18;i++){
    L(335,D(i/2),i%2?342:349,D(i/2),dim,1.5);
    if(i%6===0)W(364,D(i/2),i/2,dim,18);
  }
  L(305,D(y),334,D(y),gold,2);C(316,D(d),7,mint);
  W(423,59,"上昇量",mint,18);W(423,91,fmtM(y)+" m",mint,19);
});

draw("conservative",({x,y,t})=>{
  // Split plan and elevation: both legs rise one metre. Only the depth changes.
  const depth=sqrt(x*x/4-2),s=1-abs(2*t-1);
  const top=(n,b)=>[41+23*b,53+23*n],side=n=>[220+42*n,128-42*n];
  P([top(0,0),top(1,depth),top(2,0)],gold,3);
  L(...top(0,0),...top(2,0),dim,1.4,true);
  C(...top(1,depth),4,gold);C(...top(2*t,s*depth),6,mint);
  W(98,20,"上から見た図",ink,18);W(98,136,x+" m",gold,18);
  L(...side(0),...side(2),gold,3);L(...side(0),304,128,dim,1.4,true);
  L(304,44,304,128,dim,1.4,true);
  C(...side(1),4,gold);C(...side(2*t),6,mint);
  W(251,20,"側面",ink,18);W(279,111,"2 m",ink,18);
  const u=132-1.3*y;
  L(376,132,376,28,steel,9);L(376,132,376,132-1.3*y*t,mint,7);
  L(361,u,390,u,ink,2.3);
  W(434,82,fmtM(y)+" J",mint,18);
});

draw("work-angle",({x,y,t})=>{
  const u=153+141*t,a=degM(x),p=u+91*cos(a),q=104-91*sin(a);
  trackM(128,50,319);R(u-25,88,50,39,steel,ink);
  L(u,104,u+94,104,dim,1.5,true);
  pathM(22,f=>[u+37*cos(a*f),104-37*sin(a*f)],gold,1.7);
  A(u,104,p,q,gold);L(p,q,p,116,dim,1.5,true);
  if(y)A(u,116,p,116,y>0?mint:red);else C(u,116,4,bg,ink);
  C(u,104,3,ink);
  A(153,148,294,148,blue,2.5);L(153,139,153,153,dim,2);L(294,139,294,153,dim,2);
  W(348,146,"3 m",blue,18);
  W(45,24,x+"°",gold,21);W(45,55,"48 N",gold,18);
  W(410,35,signedM(y)+" J",y<0?red:mint,18);
});

draw("power-lab",({x,y,t})=>{
  const e=[60,90,50,80,120][x],n=[8,3,10,4,6][x],s=[4,2,5,2,8][x];
  const time=min(8*t,s),h=134-74*time/s;
  L(26,11,274,11,steel,5);
  for(const u of [26,274]){
    L(u,18,u,148,steel,5);C(u,21,10,bg,dim);
    const a=(h-134)/10;L(u,21,u+8*cos(a),21+8*sin(a),ink,1.8);
    L(u+10,21,u+10,h,ink,1.5);
  }
  L(31,h,289,h,mint,5);
  for(let i=0;i<n;i++){
    const p=157+20*(i-(n-1)/2);
    R(p-9,h-.29*e-3,18,.29*e,steel,gold,2);
    L(p,h-.29*e-3,p,h-3,dim,2.2);
  }
  W(384,28,e+" J × "+n,gold,18);W(384,68,fmtM(y)+" W",mint,21);
  L(309,105,453,105,dim,2);
  for(let i=0;i<=8;i++)L(309+18*i,105,309+18*i,i%2?110:115,dim,1.6);
  stopM(309+18*time,105,mint);C(309+18*s,105,4,bg,gold);
  W(384,135,"T = "+s+" s",ink,18);
});

draw("friction-thermal",({x,y,t})=>{
  const X=s=>59+40*s,p=X(x*min(1,t/.8));
  R(30,100,419,12,steel,dim,2);R(p-19,72,38,28,steel,gold,3);
  L(p,75,p,97,dim,6);
  L(44,52,433,52,dim,2);R(X(x)-10,43,20,18,blue,ink,2);L(X(x),61,X(x),68,blue,3.5);
  for(let k=0;k<=18;k++){
    const u=X(k/2);
    L(u,113,u,k%2?119:125,dim,1.5);if(k%2===0)W(u,140,k/2,ink,18);
  }
  W(452,140,"m",dim,18);
  // Never infer a strip location, heating history, or an earlier sample from y.
  W(35,22,"Q",red,19);L(65,22,310,22,steel,9);
  if(t>=.8){
    const h=25*y*(t-.8)/.2;
    if(h>0)L(65,22,65+h,22,red,7);L(65+h,13,65+h,31,ink,2.5);
  }
  C(65+25*y,22,4,bg,red);W(399,22,fmtM(y)+" J",red,19);
});

draw("energy-forms",({x,z,y,w,t})=>{
  // The supply and both meters share one absolute scale.
  const k=.131;
  L(190-k*x,80,190,80,blue,10);C(190-k*x,80,4.5,bg,ink);
  R(190,46,64,68,steel,dim);C(222,71,15,gold,ink);
  for(let n=0;n<6;n++)L(204+7*n,94,204+7*n,107,red,2.8);
  W(106,51,x+" J",blue,19);W(222,137,z+" %",ink,18);
  for(const [v,h,c] of [[y,53,gold],[w,110,red]]){
    P([[254,80],[276,h],[290,h]],dim,2);
    L(290,h,290+1040*k,h,steel,8);if(t)L(290,h,290+v*t*k,h,c,7);
    C(290+v*k,h,4.7,bg,c);W(361,h-24,fmtM(v)+" J",c,18);
  }
  for(let i=0;i<6;i++){
    const a=tauM*i/6;L(453+6*cos(a),53+6*sin(a),453+12*cos(a),53+12*sin(a),gold,2);
  }
  C(453,53,4,gold);wave(438,468,110,4,2,t*tauM,red,2.4);
});

draw("simple-machine-efficiency",({x,y,t})=>{
  const Y=h=>118-21*h,tip=Y(y*t),a=-y*t;
  R(119,17,76,15,steel,dim,2);C(159,32,21,steel,ink);
  L(159,32,159+15*cos(a),32+15*sin(a),dim,4);C(159+15*cos(a),32+15*sin(a),4,red);
  L(180,32,180,tip,ink);C(180,tip,3.6,ink);
  for(const d of [-1,1])L(180,tip,180+19*d,tip+13,ink,1.7);
  R(160,tip+13,40,21,steel,dim,3);L(162,tip+16,198,tip+16,blue,3);
  L(215,Y(0),215,Y(4),dim,2);
  for(let k=0;k<=20;k++)L(215,Y(k/5),k%5?222:229,Y(k/5),dim,1.4);
  L(188,Y(3),250,Y(3),gold,2.4,true);W(281,Y(3),"3 m",gold,18);
  L(184,tip,215,tip,mint,2.5);C(215,Y(y),4.5,bg,mint);
  W(261,119,"0",dim,18);W(370,111,fmtM(y)+" m",mint,20);
  W(67,48,"500 J",ink,18);W(67,89,"15 kg",ink,18);
  L(326,39,446,39,steel,9);if(x)L(326,39,326+4.8*x,39,red,7);
  W(386,67,x+" %",red,18);
});

draw("hydroelectric-power",({x,z,y,t})=>{
  const Y=122,top=Y-1.65*z,phi=-t*x*1.22*PI;
  R(26,10,99,134,bg,dim,3);R(29,top,93,141-top,steel,"none",1);
  L(28,top,123,top,blue,3.5);
  L(39,top,39,Y,ink,1.6);L(34,Y,44,Y,ink,2);
  W(82,(top+141)/2,z+" m",ink,18);
  L(123,Y,194,Y,steel,15);R(152,49,17,81,steel,dim,2);
  const gate=114-13*x;
  L(160,gate,160,121,blue,5);R(145,gate-4,31,8,mint,"none",2);
  L(192,Y,272,Y,blue,4.5*sqrt(x));
  C(268,94,27,bg,dim,3);
  for(let i=0;i<10;i++){
    const a=phi+i*tauM/10;
    L(268+7*cos(a),94+7*sin(a),268+29*cos(a+.34),94+29*sin(a+.34),mint,3);
    const f=(t*2+i/10)%1;
    C(265+51*f,Y+21*f*f,1.5*sqrt(x),blue);
  }
  C(268,94,8,gold);W(213,26,x+" m³/s",blue,19);
  W(396,40,"η = 82%",dim,18);W(396,88,fmtM(y)+" kW",gold,19);
  L(338,118,454,118,steel,6);stopM(338+116*y/2000,118,gold);
});

draw("wind-turbine",({x,y,t})=>{
  // Side view shows wind parallel to the shaft. Front view shows swept area.
  const radius=[8,16,12,10,6][x],v=[12,6,10,8,14][x],r=3.65*radius;
  L(138,77,138,144,dim,6);L(128,77,152,77,ink,7);
  L(128,77-r,128,77+r,mint,4);C(128,77,5,gold);
  for(let i=0;i<3;i++){
    const p=14+((t*v/5+i/3)%1)*23;
    A(p,44+31*i,p+5.6*v,44+31*i,blue,2.3);
  }
  W(65,138,v+" m/s",blue,18);
  L(252,76,252,144,dim,6);C(252,76,r,"none",steel);
  for(let i=0;i<3;i++){
    const a=tauM*(i/3+.6*t*v/radius);
    const tip=(s,d)=>[252+r*s*cos(a)-d*sin(a),76+r*s*sin(a)+d*cos(a)];
    P([tip(.07,-2),tip(.32,-5),tip(1,0),tip(.94,2),tip(.21,4)],ink,1.5,mint,true);
    L(...tip(.83,-1.5),...tip(.83,2),red,3);
  }
  C(252,76,6,gold);
  W(391,43,"r = "+radius+" m",ink,19);
  W(391,84,fmtM(y)+" kW",gold,20);W(391,121,"η = 38%",dim,18);
});

draw("loop-track",({x,y,t})=>{
  const r=40,H=137-r,X=54+19200/145,start=137-100*x,foot=54+11300/145;
  const lost=y<0,limit=lost?Math.acos((2-2*x/.4)/3):PI;
  const loop=angle=>[X+r*sin(angle),H+r*cos(angle)];
  const v=sqrt(19.6*x),drop=2*hypot(113/145,x)/v,flat=79/145/v;
  const arc=arcTimeM(.4,limit,64,a=>sqrt(19.6*(x-.4*(1-cos(a)))));
  const clock=(drop+flat+arc.duration)*t;
  P([[54,start],[foot,137],[245,137]],dim,3.5);
  L(34,start,34,137,dim,1.5);L(28,start,54,start,blue,2);
  C(X,H,r,"none",steel,4);C(...loop(limit),8,bg,lost?red:mint);
  let ball;
  if(clock<drop){
    const d=(clock/drop)**2;
    ball=[54+(foot-54)*d,start+(137-start)*d];
  }else if(clock<drop+flat)ball=[foot+(X-foot)*(clock-drop)/flat,137];
  else{
    const a=t===1?limit:arc.angle(clock-drop-flat);
    pathM(36,s=>loop(a*s),mint,2);ball=loop(a);
  }
  C(...ball,5.7,gold);
  // Negative values describe the impossible top requirement, not a pull.
  if(y>0)A(X,H-r+8,X,H-r+8+8*y,mint);
  W(135,22,x+" m",blue,19);W(357,32,"R = 0.4 m",ink,18);
  L(279,85,439,85,dim,2);L(359,71,359,99,ink,2.5);
  stopM(359+16*y,85,lost?red:mint);
  W(357,116,"頂点で必要な垂直抗力",dim,18);W(357,141,signedM(y)+" N",lost?red:mint,20);
});

draw("circular",({x,y,t})=>{
  const a=degM(x)*t,loc=b=>[107+48*sin(b),80+48*cos(b)];
  C(107,80,48,"none",steel,3);
  pathM(42,s=>loc(s*a),blue,2.5);
  const [u,v]=loc(a);
  C(...loc(degM(x)),7,bg,mint,1.5);L(107,80,u,v,dim,1.5);
  A(107,128,141,128,gold);A(u,v,u+34*cos(a),v-34*sin(a),mint);C(u,v,4,ink);
  const tip=s=>[360+57*cos(s),80-57*sin(s)];
  C(360,80,57,"none",steel,1.5);
  L(...tip(0),...tip(degM(x)),ink,1.6,true);
  A(360,80,...tip(0),gold);A(360,80,...tip(a),mint);
  if(abs(sin(a/2))>1e-6)A(...tip(0),...tip(a),red,2.7);
  else C(...tip(0),6,"none",red);
  C(...tip(degM(x)),4,bg,ink,1.4);
  W(230,52,x+"°",ink,20);W(230,85,"|Δv|",red,18);
  W(230,112,fmtM(y)+" m/s",red,18);
});

draw("centripetal",({x,z,y,t})=>{
  const a=2*t*z,r=151*x,at=q=>[158+r*cos(q),48+.205*r*sin(q)];
  pathM(60,q=>at(q*tauM),steel,2);
  R(150,48,16,40,steel,dim);L(158,88,158,135,ink,1.8);
  const h=.145*y;
  R(139,135-h,38,h,gold,"none",1);R(134,135,48,5,steel,ink,1);
  L(158,48,...at(a),ink);pathM(18,s=>at(a-.08*s*z),mint,2.5);
  C(...at(a),7.5,mint);C(158,48,4,dim);
  L(158-r,15,158,15,dim,1.5);L(158-r,10,158-r,20,gold,2);
  L(158,10,158,20,gold,2);
  W(367,26,"r = "+x+" m",ink,19);
  W(367,58,z+" rad/s",mint,19);
  W(367,106,fmtM(y)+" g",gold,21);
  L(303,130,431,130,steel,5);stopM(303+.5*y,130,gold);
});

draw("angular-momentum",({x,y,t})=>{
  const r=20*x,a=.85*t*y,p=q=>[103+r*cos(q),72+r*sin(q)];
  C(103,72,60,"none",steel,3);C(103,72,r,"none",dim,1.8);
  L(103,72,...p(a),ink,1.8);C(103,72,3,dim);
  // Show every third 4 ms exposure on this smaller projection.
  for(let j=1;j<=6;j++)if(.012*j<=.85*t)C(...p(a-.012*j*y),2.6-.19*j,mint);
  W(103,148,"Δt = 12 ms",dim,18);
  C(...p(a),4.7,gold);
  // Elevation shows that each shortening of the radius adds exactly the
  // same length to the hanging part of the cord.
  L(191,58,305,58,steel,6);L(214,51,214+r,51,ink);
  L(214,51,214,85+20*(3-x),ink);
  C(214+r,51,5,gold);R(199,83+20*(3-x),30,5,steel,gold,1);
  W(251,25,x+" m",gold,18);
  W(379,45,"ω",mint,23);L(322,79,448,79,dim,2);
  for(let i=0;i<=9;i++)L(322+14*i,79,322+14*i,i%3?83:88,dim,1.5);
  stopM(322+126*y/72,79,mint);
  W(383,115,fmtM(y)+" rad/s",mint,18);
});

draw("rotation",({x,z,y,w,t})=>{
  const a=w*t*t,X=117,H=80;
  C(X,H,49,steel,dim);C(X,H,8,bg,ink);
  for(let k=0;k<6;k++){
    const b=a+k*tauM/6;
    L(X+11*cos(b),H+11*sin(b),X+44*cos(b),H+44*sin(b),k?dim:mint,4.7);
  }
  for(let n=0;n*tauM<a;n++){
    const d=min(tauM,a-n*tauM),r=55+n*6;
    pathM(48,f=>[X+r*cos(d*f),H+r*sin(d*f)],mint,2.5);
  }
  const push=X+3.6*x;
  L(X,H,push,H,dim,2);A(push,H,push,H+31,gold,3);C(push,H,4,gold);
  const u=238+77*z*t,v=118-5.25*y*t;
  L(238,22,238,118,dim);L(238,118,451,118,dim);
  P([[238,118],[238+77*z,118-5.25*y],[238+77*z,118]],blue,2,steel,true);
  L(u,118,u,v,mint,2);C(u,v,4,ink);
  W(258,138,"t = "+z+" s",blue,18);W(375,138,fmtM(w)+" rad",mint,18);
  W(273,21,x+" N·m",gold,18);W(398,21,fmtM(y)+" rad/s",ink,18);
});

draw("vertical-circle",({x,y,t})=>{
  const radius=[1,.5,1.5,.8,2][x],v0=[8,6,9,8,10][x],r=25*radius;
  const speed=a=>sqrt(v0*v0-19.6*radius*(1-cos(a)));
  const arc=arcTimeM(radius,tauM,96,speed),a=arc.angle(t*arc.duration);
  const point=b=>[110+r*sin(b),80+r*cos(b)];
  const [u,v]=point(a),vel=speed(a),tension=.2*(vel**2/radius+9.8*cos(a));
  C(110,80,r,"none",steel);pathM(54,f=>point(a*f),dim,1.7);
  L(110,80,u,v,ink);C(110,80,3,dim);
  C(...point(0),6,bg,blue);
  A(u,v,u+4*vel*cos(a),v-4*vel*sin(a),blue,2.6);C(u,v,5,gold);
  // Both forces have one common scale. Offset gravity slightly so that
  // it remains visible even when it is parallel to the inward tension.
  const k=4;
  C(321,79,k*y,"none",steel,1.4);
  L(321,79,321-k*y*sin(a),79-k*y*cos(a),dim,1.3,true);
  C(321,79,2,ink);
  A(321,79,321-k*tension*sin(a),79-k*tension*cos(a),mint,3);
  A(332,79,332,79+k*.2*9.8,gold,2.5);
  W(219,19,radius+" m",ink,18);W(215,47,v0+" m/s",blue,18);
  W(212,141,"T₀ = "+fmtM(y)+" N",mint,18);
  // Compare magnitudes independently of direction. Even 0.2 N at the top
  // of the 2 m orbit must remain distinguishable from a slack string.
  const weight=.2*9.8,Y=f=>123-6*f;
  L(397,Y(0),464,Y(0),dim,1.8);L(397,Y(weight),464,Y(weight),gold,1.4,true);
  R(407,Y(y),14,6*y,steel,"none",1);R(407,Y(tension),14,6*tension,mint,"none",1);
  L(402,Y(tension),426,Y(tension),mint,2.4);L(402,Y(y),426,Y(y),ink,1.5);
  R(444,Y(weight),14,6*weight,gold,"none",1);
  W(414,141,"T",mint,19);W(451,141,"mg",gold,18);
});

draw("banked-curve",({x,y,t})=>{
  const a=degM(x),normal=9.8*cos(a)+4.9*sin(a),f=9.8*sin(a)-4.9*cos(a);
  const pt=(s,n)=>[139+s*cos(a)-n*sin(a),94-s*sin(a)-n*cos(a)];
  P([pt(-77,0),pt(94,0),pt(94,-9),pt(-77,-9)],dim,2,steel,true);
  P([pt(-26,8),pt(-17,27),pt(17,27),pt(26,8)],blue,2,bg,true);
  for(const k of [-17,17])C(...pt(k,6),5.5,bg,ink);
  const [u,v]=pt(0,18);
  A(u,v,...pt(0,18+5.5*normal),mint,3.2);
  // The horizontal centripetal acceleration is the result of the three
  // physical forces, not an extra applied force. Offset the contact arrow
  // along its line of action to keep it clear of the weight vector.
  const offset=14*sign(f);
  A(...pt(offset,-5),...pt(offset+5.5*f,-5),red,2.5);
  A(u,v,u,v+5.5*9.8,gold,2.8);W(u+18,v+49,"g",gold,18);
  C(u,v,2.5,ink);W(44,28,x+"°",ink,19);
  W(357,27,"Fₙ/m = "+fmtM(normal)+" N/kg",mint,18);
  // Enlarge the signed road friction on a separate zero-centred scale.
  L(272,79,442,79,dim);L(357,68,357,89,ink,2);
  L(357,79,357+18*f*t,79,red,3.2);C(357+18*f,79,4.7,bg,red);
  W(272,100,"↙",ink,18);W(442,100,"↗",ink,18);
  W(357,129,(f<0?"↙ ":"↗ ")+"|f|/m = "+fmtM(y)+" N/kg",red,18);
});

draw("rotation-dynamics",({x,y,t})=>{
  const elapsed=min(7.2*t,y),a=tauM*(elapsed/y)**2;
  const at=(u,r)=>[158+r*sin(u),84-r*cos(u)];
  C(158,84,64,steel,dim);C(158,84,49,bg,ink);
  for(let k=0;k<12;k++)L(...at(k*tauM/12,56),...at(k*tauM/12,61),k%3?dim:ink,k%3?1.4:2.5);
  pathM(52,f=>at(f*a,52),mint,4);
  A(158,84,...at(a,44),mint);C(158,84,6,dim);
  L(158,20,158,31,gold,3);A(158,15,158+7*x,15,gold);
  W(57,79,x,ink,21);W(57,103,"N·m",dim,18);
  clockM(356,97,68,elapsed,y,8,16);
});

draw("cavendish-balance",({x,y,t})=>{
  // The locked arm shows the actual equilibrium angle. Only the optical
  // readout expands the signal; never magnify rotation of the physical arm.
  const m=[10,20,30,40,60,80][x],d=[.2,.3,.4,.4,.5,.6][x],r=3.8*Math.cbrt(m);
  const a=y*1e-6;
  for(const s of [-1,1]){
    const p=159+102*s;
    L(p,80,p,80-s*88*d,dim,1.5,true);
    C(p,80-s*88*d,r,steel,dim);
    L(159,80,159+s*102*cos(a),80-s*102*sin(a),mint,3);
    C(159+s*102*cos(a),80-s*102*sin(a),6,mint);
  }
  C(159,80,7,ink);R(148,74,22,5,blue,ink,1);
  W(137,30,m+" kg",ink,18);W(166,126,d+" m",ink,18);
  const meter=(value,r)=>[384-r*cos(PI*value/250),99-r*sin(PI*value/250)];
  pathM(42,s=>meter(250*s,58),steel,6);
  for(let i=0;i<=25;i++)L(...meter(10*i,i%5?54:49),...meter(10*i,60),dim,1.5);
  L(384,99,...meter(y*t,49),red,3);C(384,99,4,ink);
  C(...meter(y,58),4.5,bg,red);
  W(326,114,"0",dim,18);W(442,114,"250",dim,18);
  W(384,138,fmtM(y)+" μrad",ink,19);
  W(384,18,"拡大表示",dim,18);
});

draw("kepler-orbits",({x,z,y,w,t})=>{
  const a=34*x,b=a*sqrt(1-z*z),cx=137,focus=cx-a*z;
  const pt=e=>[cx-a*cos(e),80-b*sin(e)];
  const solve=s=>{
    const mean=tauM*s;let e=mean;
    for(let j=0;j<9;j++)e-=(e-z*sin(e)-mean)/(1-z*cos(e));
    return e;
  };
  const f=min(1,2.9*t/y),now=solve(f);
  L(cx-a,80,cx+a,80,steel,1.5,true);
  pathM(84,q=>pt(q*tauM),dim,2);
  pathM(56,q=>pt(q*now),mint,2);
  for(let n=0;n<=12*f;n++)C(...pt(solve(n/12)),1.8,blue);
  C(focus,80,2.8,gold);C(...pt(now),2.1,ink);
  L(focus,80,cx-a,80,gold,1.3);
  const scale=88;
  L(260,28,260+scale*x,28,blue,4);
  L(260,54,260+scale*w,54,gold,4);
  for(const h of [28,54])L(260,h-5,260,h+5,ink,1.6);
  W(242,28,"a",blue,18);W(242,54,"q",gold,18);
  W(342,86,"q = "+fmtM(w)+" AU",gold,18);
  W(342,113,"e = "+z,ink,18);W(342,138,"T = "+fmtM(y)+" yr",mint,18);
});

draw("satellite-orbit",({x,y,t})=>{
  const r=[7000,8000,10000,20000,42000][x],v=[10,7,8,4,3][x],s=.00785;
  const X=68,Y=63,R0=6371*s,p=X+s*r;
  C(X,Y,R0,steel,blue,1.5);
  for(const a of [19,37])pathM(36,f=>[X+a*sin(f*tauM),Y+(R0-1)*cos(f*tauM)],blue,1.2);
  pathM(36,f=>[X+(R0-1)*sin(f*tauM),Y+14*cos(f*tauM)],blue,1.2);
  L(X,Y,p,Y,dim,1.5,true);C(X,Y,3,ink);
  for(const d of [-1,1]){
    L(p,Y,p,Y+d*17,ink);
    R(p-3,Y-6+d*17,6,12,steel,blue,1);
    L(p-3,Y+d*17,p+3,Y+d*17,blue,1);
  }
  R(p-2.5,Y-6,5,12,gold,"none",1);
  A(p+12,Y,p+12,Y-5*v,mint,3);
  W(258,19,r+" km",ink,18);W(310,47,v+" km/s",mint,18);
  W(314,93,signedM(y)+" MJ/kg",ink,18);
  const K=v*v/2,U=y-K,at=e=>233+3.18*e;
  L(45,135,406,135,steel,1.5);L(233,118,233,153,ink,2);
  L(233,124,at(K*t),124,mint,6);L(233,146,at(U*t),146,gold,6);
  stopM(at(y),135,ink,5);
  W(431,124,"K/m",mint,18);W(431,146,"U/m",gold,18);
});

draw("conical-pendulum",({x,y,t})=>{
  const a=degM(y),h=101*cos(a),r=101*sin(a),s=2*x*t;
  const top=b=>[99+.6*r*sin(b),86+.6*r*cos(b)];
  W(99,14,"上から見た図",dim,18);
  L(42,86,156,86,steel,1.2,true);L(99,30,99,142,steel,1.2,true);
  if(r>0){
    C(99,86,.6*r,"none",steel,2.5);
    pathM(22,k=>top(s-k*.13*x*t),mint,2.3);
  }
  L(99,86,...top(s),dim,1.5);C(99,86,3,gold);C(...top(s),6,mint);
  // A section containing the string shows its true angle and fixed length.
  R(207,14,80,9,steel,dim);C(247,25,4,gold);
  L(247,25,247,126,dim,1.6,true);L(247,25,247+r,25+h,ink,2.5);
  L(247,25+h,247+r,25+h,dim,1.5,true);
  if(r)pathM(18,k=>[247+31*sin(a*k),25+31*cos(a*k)],gold,2);
  C(247+r,25+h,7,mint);
  W(420,31,x+" rad/s",gold,18);W(415,83,fmtM(y)+"°",mint,20);
  W(330,139,"L = 0.8 m",ink,18);
});

})(window.ProbeLab.art.tools);
