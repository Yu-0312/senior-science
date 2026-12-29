/* Linked spatial field instruments. Board units run right, down and toward the viewer. */
(function(kit){
  "use strict";
  const {solid}=kit.spatial,{PI,sin,cos,sqrt,hypot,abs,min,max,exp,atan,log}=Math,TAU=2*PI;
  const rad=n=>n*PI/180,clip=(n,a=0,b=1)=>max(a,min(n,b));
  const steps=(n,fn)=>Array.from({length:n+1},(_,j)=>fn(j/n,j));
  const lerp=(a,b,t)=>a.map((u,i)=>u+t*(b[i]-u));
  const axis=(k,name,index,n,point,at)=>k.slide(name,at,"a"+index,steps(n-1,(_,j)=>[...point(j),j,0]));
  const along=(x,y,r,a,z=0)=>[x+r*cos(a),y-r*sin(a),z];
  const cap=(k,x,y,z,r,d,c)=>k.rod([x,y,z-d/2],[x,y,z+d/2],r,c);
  const post=(k,x,z,top,bottom=206,r=3)=>{
    k.rod([x,bottom,z],[x,bottom-4,z],3.1*r,"dark",2.2*r);
    k.rod([x,bottom-4,z],[x,top,z],r,"chrome");
    k.rod([x,top+4,z],[x,top-3,z],r+2,"brass");
  };
  const cable=(k,a,b,c,bend=18,out=12,r=1.7)=>k.path(steps(18,t=>{
    const [x,y,z]=lerp(a,b,t),s=4*t*(1-t);
    return [x,y+bend*s,z+out*s];
  }),r,c);
  function thumb(k,x,y,z,angle,color="hot",radius=15){
    cap(k,x,y,z+1,radius+3,4,"rubber");
    cap(k,x,y,z+7,radius,11,"slate");
    cap(k,x,y,z+13,radius-2,2,"dark");
    const p=along(x,y,radius-3,angle,z+15);
    k.rod([x,y,z+15],p,1.7,color);
    return p;
  }
  function socket(k,x,y,z,c="brass"){
    cap(k,x,y,z+2,6,5,"rubber");
    cap(k,x,y,z+6,4.5,6,c);
    cap(k,x,y,z+9,2,1,"dark");
  }

  solid("field-e-deflection",(k,{v,q,sent,t})=>{
    const [V,D]=q,U=v===1?[600,300]:[200,400],X=68,Y=111,unit=15.1,reach=D+4,end=X+unit*reach;
    k.view(-27,15,[233,125,0],486);
    k.box([235,224,0],435,29,133,"dark");
    k.box([235,207,0],429,5,129,"slate");
    k.rod([113,203,0],[439,203,0],4,"chrome");
    k.box([46,154,0],27,101,34,"slate");
    for(const j of [-1,1]){
      const c=!V?"steel":V*j<0?"red":"blue";
      k.box([X+2*unit,Y+j*(unit+3),0],4*unit,6,63,c);
      k.rod([X+2*unit,Y+j*(unit+3),-31],[X+2*unit+11*j,Y+j*29,-44],3,"copper");
      k.box([X+2*unit+11*j,158+j*14.5,-43],8,94-j*29,8,"dark");
    }
    if(V)for(let j=0;j<3;j++){
      const x=X+unit*(j+1),d=Math.sign(V);
      k.arrow([x,Y+10*d,-19],[x,Y-10*d,-19],1.6,"glow");
    }
    k.box([end,Y,0],3,186,108,"haze");
    for(const z of [-54,54])k.box([end,Y,z],7,189,7,"steel");
    for(let j=-5;j<=5;j++)k.box([end-2,Y+unit*j,42],3,1.8,13,"chalk");
    k.box([end,201,0],15,9,116,"slate");
    // Equal x/y scale. Flight times follow the longitudinal speed ratio,
    // not the curved path length. The two sources lie in the same plane.
    for(let i=0;i<2;i++){
      const distance=sent?min(reach,reach*t*sqrt(U[i]/min(...U))):4;
      const pos=s=>[X+unit*s,Y-unit*((i?.4:-.4)+V/U[i]*(s<4?s*s/8:s-2)),0];
      const p=pos(0),c=i?"sun":"ray";
      k.rod([37,p[1],0],[X-4,p[1],0],5.5,"steel");
      k.rod([X-4,p[1],0],p,4,c);
      k.path(steps(20,f=>pos(min(4,distance)*f)),1.3,c);
      if(distance>4)k.rod(pos(4),pos(distance),1.35,c);
      if(sent&&distance>=reach){
        const y=pos(reach)[1];
        k.rod([end-1-1.2*i,y,0],[end-2.2-1.2*i,y,0],i?3.8:6.7,c);
      }else if(sent)k.ball(pos(distance),1.8,c);
    }
    // The differential readout uses the full signed range in millimetres.
    // A near miss smaller than a spot diameter is still visible at the base.
    const origin=268;
    k.box([228,191,73],316,22,7,"dark");
    k.box([228,191,78],308,12,4,"rubber");
    for(let i=-3;i<=1;i++)k.box([origin+55*i,191,81],1.6,i?10:17,2,i?"steel":"chalk");
    if(sent&&t===1){
      const delta=-8+10*V*(D+2)*(1/U[0]-1/U[1]);
      const w=abs(delta)<1e-9?0:5.5*delta;
      if(w)k.box([origin+w/2,191,83],abs(w),7,3,w>0?"ray":"sun");
      k.box([origin+w,191,85],3,15,3,w>0?"ray":w<0?"sun":"glow");
    }
    const voltage=j=>[67+14*j,224,74],screen=j=>[X+unit*(8+2*j),170,55];
    k.box([235,224,67],358,12,5,"rubber");
    for(let i=0;i<7;i++)cap(k,67+56*i,224,71,2.4,2,"steel");
    k.box(voltage(12+V/4),10,20,11,V<0?"blue":V>0?"red":"steel");
    k.box(screen(D/2-2),18,11,17,"hot");
    axis(k,"偏向板電圧",0,25,voltage,voltage(12+V/4));
    axis(k,"スクリーン位置",1,9,screen,screen(D/2-2));
  });

  solid("field-circuit-sandbox",(k,{v,q,sent,t})=>{
    const stage=4*t,test=min(3,Math.floor(stage)),target=["0110","0011","0111"][v];
    const lit=q.map((n,i)=>!!(n||q[i^1]&&q[i^3]===1&&q[i^2]));
    const route=q[test]?[test]:[test^1,test^3,test^2];
    k.view(20,17,[237,123,4],485);
    k.box([238,119,-17],419,177,52,"slate");
    k.box([238,119,10],412,170,6,"dark");
    for(const x of [70,406])k.box([x,213,-13],48,12,72,"rubber");
    const y=j=>j?173:65;
    for(const x of [89,291])for(const j of [0,1]){
      cap(k,x,y(j),33,6,42,"brass");
      k.ball([x,y(j),55],8,"steel");
    }
    // The crossed jumpers occupy separate depth levels. A bypass may
    // traverse a plain jumper backwards, never a diode.
    for(let i=0;i<4;i++){
      const z=[35,54,23,35][i],a=[89,y(i>>1),z],b=[291,y(i&1),z],p=s=>lerp(a,b,s);
      const c=q[i]===1?"mint":q[i]===2?"blue":"steel";
      const u=i===2?.67:.34;
      if(q[i])k.rod(a,b,2.8,c);
      else{
        k.rod(a,p(u-.07),1.8,"steel");
        k.rod(p(u+.07),b,1.8,"steel");
        k.rod(p(u-.07),p(u).map((n,j)=>j===2?n+14:n),2,"steel");
      }
      if(q[i]===2){
        k.rod(p(u-.065),p(u+.055),8.5,"blue");
        k.rod(p(u+.025),p(u+.045),9,"chalk");
      }else if(q[i])k.rod(p(u-.05),p(u+.05),6,c);
      k.mark(["A0–B0","A0–B1","A1–B0","A1–B1"][i],p(u),"a"+i);
      const j=route.indexOf(i);
      if(sent&&lit[test]&&j>=0){
        const s=clip((stage-test)*route.length-j),start=j===1?b:a,end=j===1?a:b;
        const point=lerp(start,end,s);
        if(s>0)k.rod(start,point,3.2,"sun");
        if(s<1&&s>0)k.ball(point,5.3,"sun");
      }
    }
    for(const i of [0,1]){
      const x=i?324:56,P=[x,119,43];
      cap(k,x,119,30,7,28,"brass");
      const j=i?test&1:test>>1;
      const end=sent?[i?291:89,y(j),43]:[i?294:86,119,43];
      k.rod(P,end,3.3,"brass");
      k.ball(P,5,"hot");
    }
    k.box([55,175,19],25,49,12,"slate");
    k.path([[56,119,43],[56,154,42],[56,154,24]],2.2,"red");
    k.path([[56,193,23],[56,193,-47],[325,193,-47],[325,42,-47],[325,42,22]],2,"blue");
    k.rod([324,119,43],[324,42,43],2.3,"copper");
    k.rod([325,48,32],[325,37,32],13,"brass");
    k.ball([325,23,32],18,"glass");
    k.ball([325,24,32],9,sent&&lit[test]?"sun":"dark");
    k.box([386,119,19],77,161,14,"slate");
    for(let i=0;i<4;i++){
      const y=65+36*i,done=sent&&stage>=i+1;
      cap(k,368,y,28,7,4,target[i]==="1"?"chalk":"dark");
      cap(k,403,y,30,9,7,done&&lit[i]?"sun":"dark");
      if(sent&&test===i)k.hoop([403,y,34],13,1.5,"brass");
    }
  });

  solid("field-diode-rectifier",(k,{v,q,sent,t})=>{
    const [n,E,R]=q,V=10*sin(TAU*t),cut=E+.5*n;
    const I=sent?max(0,(n===2?abs(V):V)-cut)/R:0;
    const alpha=Math.asin(cut/10)/PI;
    k.view(-18,14,[238,125,3],486);
    k.box([238,123,-16],424,182,62,"slate");
    k.box([238,123,16],416,176,6,"dark");
    for(const x of [69,416])k.box([x,218,-12],47,11,68,"rubber");
    const A=[121,115,37],B=[269,115,37],P=[195,58,37],M=[195,173,37];
    // A and B are the AC terminals. Both bridge paths deliver positive
    // current from P to M. A half-wave adaptor retains just one junction.
    function diode(a,b,on){
      const p=t=>lerp(a,b,t);
      k.rod(a,b,2.5,on?"glow":"steel");
      k.rod(p(.31),p(.68),8,"blue");
      k.rod(p(.57),p(.62),8.6,"chalk");
      if(on)k.arrow(p(.67),p(.94),2.2,"glow");
    }
    diode(A,P,I>0&&V>0);
    if(n===2){
      diode(B,P,I>0&&V<0);diode(M,A,I>0&&V<0);diode(M,B,I>0&&V>0);
    }else k.rod(M,B,2.5,I?"glow":"steel");
    for(const p of [A,B,P,M])k.ball(p,6.5,"brass");
    cap(k,73,105,30,30,17,"steel");
    cap(k,73,105,40,25,5,"rubber");
    k.path(steps(42,u=>[53+40*u,105-14*sin(TAU*u),45]),1.6,"ray");
    if(sent)k.ball([53+40*t,105-1.4*V,45],3.6,"sun");
    k.rod([98,105,36],A,2,"steel");
    k.path([[73,134,36],[73,195,30],[284,195,30],[284,115,32],B],2.2,"steel");
    k.path([P,[324,58,39],[324,135,39]],2.7,I?"glow":"steel");
    k.path([[324,148,39],[324,173,39],M],2.7,I?"glow":"steel");
    k.rod([324,73,39],[324,112,39],8.5,"ceramic");
    k.box([324,135,39],32,5,19,"red");
    k.box([324,148,39],17,5,19,"steel");
    if(I)k.arrow([220,58,39],[220+min(93,20+74*I),58,39],2.6,"glow");
    const mode=j=>[157+72*j,114,58];
    k.box([193,114,51],93,14,5,"slate");
    k.box(mode(n-1),14,19,10,"blue");
    axis(k,"整流方式",0,2,mode,mode(n-1));
    for(let i=0;i<2;i++){
      const len=i?4:7,j=i?[10,20,40,80].indexOf(R):E,y=i?158:80;
      const angle=j=>rad(225-270*j/(len-1)),pick=j=>along(393,y,20,angle(j),35);
      thumb(k,393,y,20,angle(j),i?"ray":"sun",23);
      for(let j=0;j<len;j++)cap(k,...along(393,y,31,angle(j),21),2,3,"steel");
      axis(k,i?"負荷抵抗":"逆電圧",i+1,len,pick,pick(j));
    }
    k.box([196,32,21],214,11,5,"rubber");
    k.box([196,207,21],214,10,5,"rubber");
    if(sent){
      let width=0;
      for(let j=0;j<n;j++)width+=104*max(0,min(1-alpha,2*t-j)-alpha);
      k.box([92+width/2,32,26],width,7,4,"glow");
      k.box([92+208*t,32,29],2,14,2,"chalk");
      // A 1 A peak-hold indicator below the AC supply stores the largest
      // current encountered, with a moving dot for the instantaneous value.
      const peak=208*max(0,10*sin(TAU*min(.25,t))-cut)/R;
      if(peak>1e-8)k.box([92+peak/2,207,26],peak,6,4,"ray");
      k.box([92+208*I,207,29],2,11,2,"chalk");
    }
  });

  solid("field-oscilloscope",(k,{v,q,sent,t})=>{
    const [n,phi]=q,phase=rad(phi),marks=[[.5,.87,-.5],[.5,-.97,.87],[-1,1,-1]][v];
    const X=152,Y=108,R=56,point=u=>[X+R*sin(u),Y-R*sin(n*u+phase),40];
    k.view(-23,12,[236,128,-12],499);
    k.box([236,221,-17],425,14,193,"dark");
    k.box([236,211,-17],422,5,190,"slate");
    // A cutaway XY tube. Rotate behind the phosphor to inspect the
    // deflection in each transverse direction and the live beam spot.
    cap(k,X,Y,-88,17,36,"slate");
    cap(k,X,Y,-63,15,21,"steel");
    k.rod([X,Y,-62],[X,Y,32],18,"glass",90);
    for(const j of [-1,1]){
      k.box([X+19*j,Y,-44],3,25,17,"copper");
      k.box([X,Y+23*j,-24],34,3,19,"steel");
    }
    k.box([X,164,-88],25,89,24,"dark");
    k.box([X,196,31],38,26,26,"slate");
    k.hoop([X,Y,34],91,6,"dark");
    cap(k,X,Y,34,90,5,"smoke");
    for(let j=-2;j<=2;j++){
      k.box([X+j*28,Y,37],1,112,1,j?"slate":"steel");
      k.box([X,Y+j*28,37],112,1,1,j?"slate":"steel");
    }
    k.path(steps(180,u=>point(TAU*u*(sent?t:1))),1.55,"glow");
    marks.forEach((m,j)=>{
      const u=j*PI/4;
      k.hoop([X+R*sin(u),Y-R*m,42],5.7,1.3,"chalk");
      if(sent&&8*t>=j)k.ball(point(u),4.1,"ray");
    });
    const start=point(0),slope=n*cos(phase),w=18/hypot(1,slope);
    k.arrow(start,[X+w,start[1]-w*slope,42],1.8,"sun");
    if(sent){
      const p=point(TAU*t);
      k.path([[X,Y,-78],[X,Y,-44],[X+(p[0]-X)*20/84,Y,-24],p],1.4,"glow");
      k.ball(p,4.6,"sun");
    }
    k.box([361,120,-10],137,177,107,"slate");
    k.box([361,78,44],124,73,6,"dark");
    const signal=u=>[307+108*u,78-27*sin(n*TAU*u+phase),49];
    k.path(steps(115,signal),1.5,"ray");
    if(sent)k.ball(signal(t),3.5,"sun");
    for(let i=0;i<2;i++){
      const x=i?393:329,count=i?12:5,index=i?phi/30:n-1;
      const angle=j=>rad(i?30*j:210-60*j),pick=j=>along(x,164,19,angle(j),59);
      thumb(k,x,164,44,angle(index),i?"hot":"blue",22);
      for(let j=0;j<count;j++)cap(k,...along(x,164,28,angle(j),45),1.5,3,"chalk");
      axis(k,i?"位相ダイヤル":"周波数比",i,count,pick,pick(index));
    }
  });

  solid("field-household-circuit",(k,{v,q,sent,t})=>{
    const bank=[100,200,300,500],loads=[[200,800],[300,1000],[440,860]][v],count=Math.floor(t*8);
    const run=count>4,step=count-(run?4:0),color=["steel","hot","mint"];
    k.view(18,32,[232,133,0],486);
    k.box([239,201,0],425,31,212,"dark");
    k.box([239,185,0],418,5,207,"slate");
    // The centre and front bus pairs are permanently and conditionally
    // connected respectively. The rear sockets are isolated parking bays.
    for(let i=1;i<=2;i++)for(const j of [-1,1])k.box([181,174,60*(i-1)+9*j],280,5,5,color[i]);
    q.forEach((mode,i)=>{
      const x=73+64*i,z=60*(mode-1),height=40+.097*bank[i],top=161-height;
      const pick=j=>[x,top,60*(j-1)];
      for(let j=0;j<3;j++)k.box([x,179,60*(j-1)],50,8,44,"dark");
      const active=sent&&mode&&i<step&&(mode===1||run);
      k.box([x,171,z],44,11,40,"rubber");
      k.rod([x,165,z],[x,top,z],19,mode?color[mode]:"steel");
      k.rod([x,top+3,z],[x,top-1,z],20,"dark");
      for(const j of [-1,1])k.rod([x,top,z+j*9],[x,top-8,z+j*9],4,"chrome");
      if(active)k.hoop([x,top+7,z],20,2.7,"chalk",[0,1,0]);
      axis(k,bank[i]+" var",i,3,pick,pick(mode));
    });
    k.box([377,116,-2],108,133,178,"dark");
    for(let j=0;j<8;j++)cap(k,59+32*j,202,107,4,6,sent&&j<count?j<4?"sun":"glow":"slate");
    for(let j=0;j<2;j++){
      const n=run&&!j?4:step,Q=q.reduce((s,m,i)=>i<n&&(m===1||m===2&&j)?s-bank[i]:s,loads[j]);
      const I=hypot(j?900:400,Q)/100,y=80+61*j;
      for(const h of [0,18])k.box([377,y+h,88],92,12,4,"rubber");
      k.box([377,y+18,93],2,16,2,"chalk");
      if(sent&&(!j||run)){
        k.box([334+3.1*I,y,91],6.2*I,8,3,"ray");
        k.box([377+.021*Q,y+18,91],abs(.042*Q),7,3,Q<0?"laser":"glow");
      }
      cap(k,377,y-15,89,4,6,sent&&Number(run)===j?"sun":"steel");
    }
  });

  solid("field-parallel-plate-capacitor",(k,{v,q,sent,t})=>{
    const [d,x]=q,extra=sent&&v===2&&d-x>1?clip(2*t-1):0;
    const u=x*(sent?clip(t*2):1)+extra,X=240+21*u;
    k.view(26,22,[240,126,0],478);
    k.box([240,209,0],431,47,162,"dark");
    k.box([240,183,0],427,6,159,"slate");
    for(const z of [-57,57])k.rod([46,168,z],[434,168,z],3,"chrome");
    for(let i=-8;i<=8;i++)k.box([240+21*i,180,67],2,2,i?8:15,i?"steel":"chalk");
    // Surface-to-surface spacings are exactly 21*(d ± u), including the
    // thin electrode edges. Never advance into a zero-gap singularity.
    k.box([X,102,0],4,124,108,"hot");
    k.box([X,170,0],12,12,125,"slate");
    for(const j of [-1,1]){
      const x0=240+21*d*j,gap=d-j*u,c=j<0?"blue":"mint";
      k.box([x0+6*j,102,0],8,124,108,c);
      k.box([x0+6*j,170,0],13,12,125,"dark");
      k.rod([x0+10*j,102,0],[240+196*j,102,0],3,"steel");
      k.box([240+198*j,140,0],7,82,22,"slate");
      for(const y of [60,101,142])for(const z of [-31,31])k.rod([X+2*j,y,z],[x0+2*j,y,z],1.05,"steel");
      if(sent&&t>.5)k.rod([x0+2*j,154,50],[x0+2*j+(X-x0)*(2*t-1),154,50],2.3,c);
      const width=154/gap;
      k.box([240+j*102,208,82],163,15,5,"rubber");
      if(sent)k.box([240+j*(24+width/2),208,86],width,10,4,c);
    }
    const spacing=j=>[240+21*(4+j)+6,102,57],slide=j=>[240+21*(j-3),31,0];
    k.box(spacing(d-4),12,24,13,"mint");
    k.rod(slide(0),slide(v===2?7:6),3,"steel");
    k.box(slide(x+3),12,17,22,"hot");
    // The stop holds the chosen offset. The collar follows the actual
    // plate, including the additional one-millimetre check.
    if(sent&&abs(u-x)>1e-8)k.box([X,31,0],7,11,13,"brass");
    k.rod([X,31,0],[X,40,0],2.7,"brass");
    if(sent&&v===2&&t>.5&&d-x===1)k.ball([X+12,40,0],5.1,"laser");
    axis(k,"片側の間隔",0,5,spacing,spacing(d-4));
    axis(k,"中央板位置",1,7,slide,slide(x+3));
  });

  solid("field-ac-generator",(k,{v,q,sent,t})=>{
    const phases=[0,...q].map(rad),rot=sent?t*TAU:0;
    const x=144,y=111,cols=["mint","blue","hot"];
    k.view(-31,18,[236,125,0],481);
    k.box([239,219,0],435,16,173,"dark");
    k.box([239,211,0],431,4,169,"slate");
    // Axially stagger the three stator pickups, allowing any two phases
    // to coincide. The flux seen by each is proportional to cos(θ−α).
    cap(k,x,y,0,7,154,"chrome");
    for(const z of [-72,72]){
      k.box([x,162,z],16,94,10,"slate");
      cap(k,x,y,z,13,15,"dark");
      cap(k,x,y,z+Math.sign(z)*9,7,5,"brass");
    }
    for(const d of [-1,1])k.box(along(x,y,23*d,rot),37,25,122,d>0?"red":"blue",-rot);
    k.arrow([x,y,82],along(x,y,46,rot,82),2.8,"chalk");
    k.box([355,127,-3],169,163,91,"slate");
    k.box([355,123,45],158,141,6,"dark");
    let sum=0;
    phases.forEach((a,i)=>{
      const z=46*(i-1),p=r=>along(x,y,r,a,z),c=cols[i];
      k.hoop([x,y,z],88,4.5,"steel");
      k.rod(p(59),p(87),8,"dark");
      k.coil(p(61),p(82),12,7,1.5,c);
      k.ball(p(88),8,c);
      if(i){
        const stop=j=>along(x,y,88,rad(30*j+30),z);
        axis(k,i===1?"B 相巻線":"C 相巻線",i-1,11,stop,p(88));
      }
      if(v!==2||i)sum+=6*sin(rot-a);
    });
    for(let i=0;i<4;i++){
      const Y=71+i*34,U=i===3?sum:6*sin(rot-phases[i]),w=U*(i===3?11/3:11);
      k.box([355,Y,49],142,19,4,"rubber");
      if(sent&&abs(w)>1e-8)k.box([355+w/2,Y,53],abs(w),12,4,cols[i]||"chalk");
      k.box([355,Y,57],2,24,3,"steel");
    }
  });

  solid("field-rail-rods",(k,{v,q,sent,t})=>{
    const [u,w]=q,[a,b]=[[1,1],[2,1],[1,2]][v],mu=a*b/(a+b);
    const f=!sent?1:v===2?2**(-t):t<1?2**(-t/(1-t)):0;
    const delta=w-u,cm=(a*u+b*w)/(a+b),gap=6+mu*delta*(1-f);
    const speeds=[cm-b*delta*f/(a+b),cm+a*delta*f/(a+b)];
    const heat=.5*mu*delta**2*(1-f*f);
    k.view(-14,30,[240,134,0],486);
    k.box([240,185,0],444,39,192,"dark");
    k.box([240,165,0],438,6,187,"slate");
    // As in the measuring view, the camera follows the centre of mass.
    // Velocities stay in the laboratory frame. A changing gap drives current.
    for(const d of [-1,1]){
      const z=d*12;
      k.box([240,112,z],427,9,10,"steel");
      for(const x of [36,444])k.box([x,137,z],17,49,16,"dark");
    }
    k.box([240,160,0],3,4,178,"chalk");
    for(const x of [59,240,421])k.arrow([x,153,0],[x,73,0],2.3,"glow");
    for(let i=0;i<2;i++){
      const c=i?"hot":"blue",mass=i?b:a,s=i?a:-b,d=i?1:-1;
      const x=240+s*24*gap/(a+b),speed=speeds[i];
      k.box([x,98,0],12*mass,18,57,c);
      for(const z of [-12,12])k.box([x,108,z],13*mass,5,14,"copper");
      // The stops retain each launch speed. The moving vectors show the current readings.
      const stop=j=>[x+20*(j-3),83,66*d];
      k.rod(stop(0),stop(6),2,"steel");
      k.rod([x,98,d*27],[x,83,66*d],1.5,c);
      for(let j=0;j<7;j++)k.ball(stop(j),j===3?4:2.5,"steel");
      k.ball(stop(q[i]+3),5.5,c);
      k.arrow([x,69,66*d],[x+20*speed,69,66*d],2.5,i?"sun":"ray");
      axis(k,i?"右の棒の初速":"左の棒の初速",i,7,stop,stop(q[i]+3));
      // With +B upward, increasing area gives clockwise conventional current.
      if(sent&&abs(delta*f)>1e-7){
        const z=Math.sign(delta)*d*16;
        k.arrow([x,86,-z],[x,86,z],2,"chalk");
      }
    }
    k.box([240,185,97],206,16,5,"rubber");
    if(sent)k.box([144+192*t,185,104],2.4,21,3,"chalk");
    if(sent&&heat>0)k.box([144+8*heat,185,101],16*heat,9,4,"laser");
  });

  solid("field-electromagnet",(k,{v,q,sent,t})=>{
    const initial=v===1?1:-1,state=Array(4).fill(initial),stage=3*t,X=235,Y=95;
    let pulse=0;
    q.forEach((I,j)=>{
      if(!sent)return;
      const u=clip(stage-j),peak=abs(I)*min(1,2*u);
      for(let m=0;m<4;m++)if(peak+1e-9>=m+1)state[m]=Math.sign(I);
      if(u>0&&u<1)pulse=I*(1-abs(2*u-1));
    });
    k.view(21,18,[236,127,0],476);
    k.box([X,195,0],410,68,137,"dark");
    k.box([X,160,0],401,5,134,"slate");
    // The coil is cut away to compare four equal-moment regions. A
    // falling pulse leaves every region pointing in its last written direction.
    k.rod([73,Y,0],[397,Y,0],32,"glass");
    k.path(steps(144,t=>[73+324*t,Y+40*cos(TAU*8*t),-40*sin(TAU*8*t)]),2.8,"copper");
    for(const x of [73,397]){
      k.hoop([x,Y,0],42,5,"steel",[1,0,0]);
      k.box([x,144,0],17,28,42,"slate");
      k.rod([x,135,0],[x,159,0],2.6,"copper");
    }
    for(let m=0;m<4;m++){
      const x=X+81*(m-1.5),n=state[m];
      k.arrow([x-27*n,Y,0],[x+27*n,Y,0],4,n>0?"laser":"ray");
      if(m)k.hoop([x-40.5,Y,0],31,1.3,"steel",[1,0,0]);
      for(let j=0;j<=m;j++)k.box([x+8*(j-m/2),155,41],4,3,12,"steel");
    }
    if(sent)k.arrow([X-31*pulse,35,0],[X+31*pulse,35,0],3,pulse>0?"laser":"ray");
    q.forEach((I,i)=>{
      const x=111+124*i,m=abs(I)-1,angle=j=>rad(45-90*j),pick=j=>along(x,195,18,angle(j),84);
      thumb(k,x,195,69,angle(m),I>0?"laser":"ray",21);
      for(let j=0;j<4;j++)cap(k,...along(x,195,26,angle(j),69),2,3,"steel");
      cap(k,x+39,195,72,5,5,sent&&stage>=i&&stage<i+1?"sun":"slate");
      axis(k,["第1パルス","第2パルス","第3パルス"][i],i,4,pick,pick(m));
    });
  });

  solid("field-blackbody",(k,{v,q,sent,t})=>{
    const [r,T]=q,temperatures=[3000,4500,6000,7500,9000],sizes=[.2,.4,.5,.6,.8,1];
    const colors=["copper","brass","ceramic","chalk","ray"],selected=temperatures.indexOf(T);
    const R=36,d=sent?(1+r)*(1-t):0,luminosity=r*r*(T/6000)**4;
    k.view(-25,17,[236,123,0],484);
    k.box([236,201,0],431,52,188,"dark");
    k.box([236,175,0],426,6,183,"slate");
    // Orthographic light loss at astronomical distance is independent of
    // the student's camera. The parallel sightlines point toward +z.
    let cover=1;
    if(d>=1+r)cover=0;
    else if(d>1-r){
      const a=Math.acos(clip((d*d+1-r*r)/(2*d),-1,1));
      const b=Math.acos(clip((d*d+r*r-1)/(2*d*r),-1,1));
      cover=clip((a+r*r*b-d*sin(a))/(PI*r*r));
    }
    for(let i=0;i<2;i++){
      const x=117+235*i,y=92,sign=i?-1:1,z=sign*43,u=x+sign*R*d;
      k.ball([x,y,-z],R,"ceramic");
      k.ball([u,y,z],R*r,colors[selected]);
      k.rod([x,y,-z],[u,y,z],1,"steel");
      for(const h of [-1,1]){
        k.rod([u,y+h*r*R,-86],[u,y+h*r*R,86],1.1,"brass");
        k.rod([x,y+h*R,-86],[x,y+h*R,86],.9,"steel");
      }
      k.arrow([x,153,-55],[x,153,74],2,"chalk");
      k.hoop([x,y,86],R,1,"steel");
      k.hoop([u,y,86],r*R,1.7,"hot");
      k.box([x,190,95],157,9,5,"rubber");
      const loss=cover*(i?luminosity:r*r)/(1+luminosity);
      if(sent)k.box([x-77+77*loss,190,99],154*loss,6,4,"glow");
    }
    const size=j=>[47+30*j,212,101],temp=j=>[285+34*j,212,101];
    k.box([122,212,95],170,10,5,"rubber");
    k.box(size(sizes.indexOf(r)),13,19,10,"hot");
    for(let j=0;j<5;j++)cap(k,...temp(j),7,8,colors[j]);
    k.hoop(temp(selected),10,2.2,"brass");
    axis(k,"伴星の大きさ",0,6,size,size(sizes.indexOf(r)));
    axis(k,"伴星の表面温度",1,5,temp,temp(selected));
  });

  solid("field-matter-wave",(k,{v,q,sent,t})=>{
    const [d,theta,beta]=q,a=rad(theta),b=rad(beta),gap=72*d;
    const path=2*d*sin(a)*sqrt([140.5,28.5,108.4][v])/1.227;
    const X=201,Y=139,center=[X,Y,0],g=(u,r,z=0)=>along(X,Y,r,u,z);
    const site=(n,s,z=0)=>[X-n*gap*sin(a)+s*cos(a),Y-n*gap*cos(a)-s*sin(a),z];
    k.view(-21,18,[232,127,0],476);
    k.box([233,223,0],418,19,145,"dark");
    k.box([233,212,0],414,5,141,"slate");
    cap(k,X,Y,-46,44,12,"slate");
    k.box([X,191,-46],34,36,13,"dark");
    k.path(steps(48,t=>g(rad(20+110*t),113,-45)),3.5,"steel");
    for(const h of [20,130]){const p=g(rad(h),113,-45);k.rod(p,[p[0],210,-45],3,"slate")}
    for(let i=0;i<12;i++)k.rod(g(rad(20+10*i),107,-45),g(rad(20+10*i),119,-45),1.3,"chalk");
    // Each adjacent plane is displaced along the crystal normal.
    for(const n of [-1,0,1]){
      k.box(site(n,7),93,1.8,62,"glass",-a);
      k.rod(site(n,-39,29),site(n,53,29),1.5,"brass");
      for(const s of [-32,-13,6,25,44])for(const z of [-24,24])k.ball(site(n,s,z),3.7,n?"steel":"brass");
    }
    k.box([58,182,0],27,54,29,"slate");
    k.rod([37,Y,0],[79,Y,0],17,"dark");
    k.rod([79,Y,0],[92,Y,0],11,"chrome",6);
    k.arrow([92,Y,0],center,2.1,"ray");
    const crystal=j=>g(rad(10+5*j),55,29),sensor=j=>g(rad(20+10*j),113,0);
    k.ball(crystal(theta/5-2),7,"hot");
    k.rod(g(b,113,-45),g(b,113),4,"slate");
    k.rod(g(b,119),g(b,105),10,"mint");
    k.rod(g(b,105),g(b,103),6,"dark");
    axis(k,"結晶面の角度",1,12,crystal,crystal(theta/5-2));
    axis(k,"回折検出器",2,12,sensor,sensor(beta/10-2));
    k.box([386,132,0],94,154,74,"slate");
    cap(k,386,109,38,40,7,"dark");
    k.hoop([386,109,43],33,2,"steel");
    k.box([386,76,44],3,12,4,"chalk");
    const spacing=j=>[358+j*28,184,46],index=[.2,.25,.3].indexOf(d);
    k.box([386,184,37],75,12,6,"rubber");
    k.box(spacing(index),14,22,12,"brass");
    axis(k,"結晶面間隔",0,3,spacing,spacing(index));
    if(!sent)return;
    const A=site(-1,0),start=[X,A[1],0],h=A[0]-X,f=clip(2*t),next=clip(2*t-1);
    k.rod([92,A[1],0],start,1,"steel");
    k.rod(center,start,1,"chalk");
    k.rod(start,lerp(start,A,f),2.7,"glow");
    if(next>0){
      const end=along(A[0],A[1],h*next,2*a);
      k.rod(A,end,2.7,"glow");
      k.rod(center,g(2*a,103*next),2.2,"ray");
      k.ball(g(2*a,103*next),4,"ray");
      if(t===1)k.rod(center,end,1.3,"chalk");
    }
    k.arrow([386,109,46],along(386,109,31,PI/2-TAU*path*t,46),2.2,"sun");
  });

  solid("field-wheatstone",(k,{v,q,sent,t})=>{
    const base=[100,110,100,90],warm=[100,106,106,106];
    const heat=t>=.6,amount=!sent?0:heat?(t-.6)/.4:t<=.4?t/.4:1-(t-.4)/.2;
    const R=(heat?warm:base).map(r=>100+(r-100)*amount);
    const out=10*(R[q[1]]/(R[q[0]]+R[q[1]])-R[q[3]]/(R[q[2]]+R[q[3]]));
    const colors=["steel","hot","violet","blue"];
    k.view(-17,17,[235,129,0],484);
    k.box([236,221,0],425,15,138,"dark");
    k.box([236,212,0],418,5,134,"slate");
    k.box([60,150,0],34,119,52,"slate");
    k.box([60,85,0],45,57,66,"dark");
    // The neutral fibre has fixed arc length. Under a downward bend the
    // upper strip lengthens while the lower one shortens. The calibrated
    // resistance changes are independent of the magnified curvature.
    const beta=heat?0:.85*amount;
    const fibre=(s,h,z=0)=>{
      const a=beta*s,R=beta?158/beta:0;
      return [77+(beta?R*sin(a):158*s)+h*sin(a),85+R*(1-cos(a))-h*cos(a),z];
    };
    const shape=steps(24,t=>fibre(t,18).slice(0,2)).concat(steps(24,t=>fibre(1-t,-18).slice(0,2)));
    k.prism(shape,0,35,"slate");
    for(let j=1;j<=3;j++)k.path(steps(24,t=>fibre(t,(2-j)*13,19)),2.3,colors[j]);
    if(sent&&heat){
      for(let i=0;i<3;i++)k.arrow([103+50*i,146,0],[103+50*i,146-29*amount,0],2.2,"laser");
    }else if(sent&&amount){
      const p=fibre(1,19);
      k.arrow([p[0],p[1]-29*amount,0],p,2.2,"sun");
    }
    k.rod([98,184,15],[175,184,15],2.3,"copper");
    k.rod([114,184,15],[159,184,15],7.5,"steel");
    for(const x of [98,175])k.rod([x,185,15],[x,210,15],4,"dark");
    k.box([355,125,-5],169,170,68,"dark");
    for(const y of [57,190])k.rod([298,y,35],[412,y,35],2.1,"brass");
    k.rod([298,123,35],[412,123,35],1.9,"steel");
    for(const x of [298,412]){
      k.rod([x,57,35],[x,190,35],2.2,"brass");
      for(const y of [57,123,190])k.ball([x,y,35],4,"steel");
    }
    for(let i=0;i<4;i++){
      const x=i<2?298:412,y=i%2?157:90,c=colors[q[i]];
      k.rod([x,y-19,35],[x,y+19,35],10,c);
      k.hoop([x,y,35],10,1.3,"chalk",[0,1,0]);
      k.mark(["左上抵抗","左下抵抗","右上抵抗","右下抵抗"][i],[x,y,45],"a"+i);
    }
    cap(k,355,123,40,34,15,"steel");
    cap(k,355,123,49,31,5,"rubber");
    const pt=u=>along(355,133,32,rad(90-64*u),54);
    k.path(steps(26,t=>pt(t*2-1)),1.2,"steel");
    k.rod([355,96,54],[355,103,54],1.5,"chalk");
    if(sent){
      k.rod([355,133,54],pt(out),2.3,heat?"sun":"glow");
      if(t>=.4){
        const [a,b,c,d]=q.map(index=>base[index]);
        k.ball(pt(10*(b/(a+b)-d/(c+d))),3.5,"glow");
      }
    }
    cap(k,355,133,54,4,5,"brass");
  });

  solid("field-semiconductor-led",(k,{v,q,sent,t})=>{
    const [r,g,total]=q,colors=["laser","glow","ray"],materials=["red","mint","blue"];
    const fractions=[r,(1-r)*g,(1-r)*(1-g)],energy=[2,2.4,3];
    k.view(-26,32,[236,137,0],481);
    k.box([235,195,0],409,65,215,"dark");
    k.box([235,161,0],401,5,210,"slate");
    const sensor=[278,99,0];
    let sum=0;
    for(let i=0;i<3;i++){
      const origin=[75,99,-66+66*i],level=sent?fractions[i]*clip(t*3-i):0,power=total*energy[i]*level;
      const dir=u=>lerp(origin,sensor,u);
      sum+=power;
      k.box([75,134,origin[2]],29,49,34,"dark");
      k.rod(dir(-.1),dir(.15),16,"steel");
      k.rod(dir(.09),dir(.15),17,materials[i]);
      k.ball(dir(.15),13,"glass");
      k.ball(dir(.16),7,level?colors[i]:"dark");
      // Cross-sectional area encodes optical power, not perceived colour.
      if(level)k.rod(dir(.19),sensor,1.6*sqrt(power),colors[i]);
    }
    k.rod([283,99,0],[306,99,0],29,"dark");
    k.rod([276,99,0],[283,99,0],23,"ceramic");
    k.box([368,100,0],125,118,126,"slate");
    k.box([368,100,63],112,102,4,"dark");
    for(let i=0;i<4;i++){
      const y=65+i*23,p=i===3?sum:total*fractions[i]*energy[i]*clip(3*t-i);
      k.box([368,y,67],102,11,4,"rubber");
      if(sent)k.box([318+.92*p,y,71],1.84*p,7,3,colors[i]||"chalk");
    }
    for(let i=0;i<2;i++){
      const values=i?[0,.25,1/3,.5,5/9,2/3,.75,1]:[0,.25,1/3,.4,.5,2/3,.75];
      const x=i?184:88,index=values.indexOf(q[i]),angle=j=>rad(218-j*256/(values.length-1));
      const pick=j=>along(x,194,19,angle(j),123);
      thumb(k,x,194,108,angle(index),i?"glow":"laser",22);
      for(let j=0;j<values.length;j++)cap(k,...along(x,194,27,angle(j),109),1.7,3,"steel");
      axis(k,i?"緑と青の比":"赤の比率",i,values.length,pick,pick(index));
    }
    const drive=j=>[257+29*j,195,115];
    k.box([329,195,108],172,12,5,"rubber");
    k.box(drive(total/3-1),16,22,11,"hot");
    axis(k,"駆動電流",2,6,drive,drive(total/3-1));
  });

  solid("field-induction",(k,{v,q,sent,t})=>{
    const B=[15,20,-30][v],angles=[0,30,45,60,90,120,135,150,180];
    const f=sent?t:1,field=10+(B-10)*f,Y=115;
    k.view(18,22,[240,124,0],491);
    k.box([240,219,0],433,34,196,"dark");
    k.box([240,202,0],428,5,192,"slate");
    let linked=0;
    // Equal turns. Scaling the radius by √2 doubles the right-hand area.
    // The normal follows the rotor, while the outer stops retain the requested final tilt.
    for(let i=0;i<2;i++){
      const x=132+216*i,R=46*sqrt(i+1),angle=rad(q[i]*f);
      const normal=[sin(angle),-cos(angle),0],at=(u,z=0)=>[x+u*normal[0],Y+u*normal[1],z];
      const stop=j=>along(x,Y,76,rad(90-angles[j]),77);
      for(const d of [-1,1]){
        k.box([x,163,73*d],12,77,13,"slate");
        cap(k,x,Y,73*d,12,13,"dark");
        cap(k,x,Y,81*d,7,6,"brass");
      }
      cap(k,x,Y,0,2.4,152,"chrome");
      for(let j=-2;j<=2;j++)k.hoop(at(2.5*j),R,1.3,j%2?"blue":"copper",normal);
      k.arrow(at(0),at(58),3.3,"sun");
      k.path(steps(32,s=>along(x,Y,76,PI/2-PI*s,77)),1.4,"steel");
      const choice=angles.indexOf(q[i]);
      k.ball(stop(choice),6.5,"hot");
      axis(k,i?"右枠の角度":"左枠の角度",i,9,stop,stop(choice));
      if(sent){
        const w=R*cos(angle),h=R*sin(angle);
        for(const d of [-1,1])k.rod([x+d*w,Y+d*h,0],[x+d*w,Y,0],1.3,"chalk");
        k.rod([x-w,Y,0],[x+w,Y,0],2.1,"chalk");
      }
      linked+=field*(i+1)*cos(angle);
    }
    cable(k,[132,Y,-84],[348,Y,-84],"copper",45,-8);
    for(const x of [132,348])k.rod([x,Y,84],[x,201,84],1.8,"copper");
    for(const x of [47,240,437])k.arrow([x,Y+2*field,0],[x,Y-2*field,0],2.4,"glow");
    k.box([240,219,99],215,16,6,"rubber");
    const charge=(30-linked)/10;
    if(sent&&t>0&&abs(charge)>1e-8)k.box([240+4*charge,219,103],8*abs(charge),8,4,"sun");
    k.box([240,219,106],2.5,22,3,"chalk");
  });

  solid("field-transformer",(k,{v,q,sent,t})=>{
    const [n,parallel,sign]=q,turns=[25,40,50,60,75,80,100,120,150,200];
    const RL=parallel?4:16,Z=RL*(100/n)**2,U=24*Z*n/(100*(Z+16)),P=U*U/RL;
    const wave=sent?sqrt(P)/3*sin(4*PI*t):0;
    k.view(-19,15,[237,123,0],492);
    k.box([236,223,0],441,26,135,"dark");
    k.box([236,208,0],437,6,132,"slate");
    for(const x of [101,169])k.box([x,116,0],16,153,20,"slate");
    for(const y of [42,192])k.box([135,y,0],87,18,24,"steel");
    // One visible winding turn represents five turns on both sides.
    // The secondary tap leaves the unused part of the winding open.
    k.coil([101,61,0],[101,169,0],18,20,1.7,"blue");
    const y=169-.54*n,tap=j=>[197,169-.54*turns[j],0];
    k.coil([169,169,0],[169,y,0],18,n/5,1.12,"brass");
    if(n<200)k.coil([169,y,0],[169,61,0],18,(200-n)/5,1.1,"steel");
    k.rod([197,61,-8],[197,169,-8],2.9,"slate");
    k.ball(tap(turns.indexOf(n)),7,"hot");
    axis(k,"二次タップ",0,turns.length,tap,tap(turns.indexOf(n)));
    cap(k,47,115,0,19,31,"slate");
    cap(k,47,115,17,15,5,"dark");
    k.path(steps(24,s=>[36+22*s,115-7*sin(TAU*s),20]),1.5,"ray");
    k.path([[47,96,0],[47,61,0],[83,61,0]],2.2,"copper");
    k.path([[47,134,0],[47,169,0],[83,169,0]],2.2,"copper");
    k.rod([47,68,0],[47,87,0],5,"ceramic");
    const flip=j=>[301,144+32*j,30],wire=j=>[217+47*j,223,75],input=flip((1-sign)/2),out=flip((1+sign)/2);
    const A=[301,50,30],B=[301,82,30];
    k.path([[187,y,0],[217,y,0],[217,50,26],A],2.3,"copper");
    k.path([[187,169,0],[207,193,10],[281,193,10],[281,out[1],10],out],2.3,"blue");
    if(parallel){
      k.path([[237,50,26],[237,input[1],36],input],2.4,"mint");
      k.path([B,[263,82,18],[263,193,10]],2.4,"blue");
    }else k.path([B,[259,82,36],[259,input[1],36],input],2.4,"mint");
    k.box([240,223,69],82,10,5,"rubber");
    k.box(wire(parallel),18,18,11,"hot");
    axis(k,"直列と並列",1,2,wire,wire(parallel));
    axis(k,"B の極性",2,2,flip,input);
    k.box([365,114,-4],145,181,49,"slate");
    for(const p of [A,B,input,out])k.ball(p,5,p===A||p===input?"hot":"blue");
    // Cone motion follows wiring. The second indicator includes the
    // listener's extra half wavelength only in the unequal-path case.
    for(let i=0;i<2;i++){
      const y=66+94*i,amp=wave*(i?sign:1),arrive=i&&v===1?-amp:amp;
      cap(k,351,y,26,42,13,"rubber");
      k.hoop([351,y,40],35,4,i?"mint":"blue");
      const z=36+5*amp;
      for(let j=0;j<5;j++)k.hoop([351,y,z+(41-z)*j/5],12+5*j,2.6,"dark");
      k.ball([351,y,z],12,"slate",12,7);
      k.box([414,y,21],11,72,4,"rubber");
      if(sent){
        k.box([414,y-33*arrive,26],17,5,5,i?"glow":"ray");
        // Hold one common sample even after both waves return to zero.
        if(t>=.125){
          const sample=sqrt(P)/3*(i&&v===1?-sign:i?sign:1);
          k.ball([426,y-33*sample,26],4,i?"glow":"ray");
        }
      }
    }
    const average=sent&&t>0?P*(1-sin(8*PI*t)/(8*PI*t)):0;
    k.box([371,223,69],140,12,4,"rubber");
    k.box([304+5.8*average,223,72],11.6*average,7,4,"sun");
  });

  solid("field-motional-emf",(k,{v,q,sent,t})=>{
    const X=144,Y=111,voltage=(r,flipped)=>1.2*min(r*r,400)+(flipped?.4:-.4)*max(0,r*r-400);
    k.view(19,15,[236,124,0],477);
    k.box([236,223,0],430,17,124,"dark");
    k.box([236,213,0],425,5,121,"slate");
    k.box([X,157,-33],32,107,21,"slate");
    cap(k,X,Y,-21,27,50,"dark");
    cap(k,X,Y,0,90,12,"copper");
    cap(k,X,Y,7,44,3,"mint");
    k.hoop([X,Y,8],88,2.3,"blue");
    for(let j=0;j<4;j++)k.hoop([X,Y,7],48+11*j,.9,"brass");
    cap(k,X,Y,15,4.3,22,"steel");
    for(const s of [-1,1]){
      k.arrow([X+18*s,Y-18*s,10],[X+18*s,Y-18*s,49],2.1,"glow");
      for(const d of [-1,1])k.arrow([X+31*d,Y+52*s,34],[X+31*d,Y+52*s,10],2,"ray");
    }
    k.path(steps(22,t=>along(X,Y,98,1.9+.85*t,0)),1.7,"steel");
    k.arrow(along(X,Y,98,2.75),along(X,Y,98,2.96),2.1,"chalk");
    // Both contacts ride on the same disk. At zero radius the shaft is
    // the common equipotential contact. The outer field reverses at 20 cm.
    for(let i=0;i<2;i++){
      const s=i?1:-1,c=i?"mint":"hot",stop=j=>[X+s*11*j,Y+s*79,36],r=q[i],p=stop(r/5);
      k.rod(stop(0),stop(8),2.7,"steel");
      const support=stop(8);
      k.rod(support,[support[0],support[1],-24],2.8,"steel");
      k.rod([support[0],support[1],-24],[support[0],211,-24],3.5,"dark");
      k.box(p,15,13,15,c);
      const contact=[p[0],Y,r?10:i?23:13];
      k.rod(p,[p[0],Y+17*s,36],3,c);
      k.rod([p[0],Y+17*s,36],contact,3.5,"chrome");
      k.ball(contact,4.5,c);
      axis(k,i?"B ブラシ位置":"A ブラシ位置",i,9,stop,p);
    }
    k.box([350,126,-4],160,169,76,"slate");
    k.box([350,120,34],147,134,7,"dark");
    if(sent&&t>0){
      const r=88*t;
      k.hoop([X,Y,10],r,1.3,"chalk");
      k.rod([X-r,Y,14],[X+r,Y,14],1.8,"chalk");
    }
    for(let i=0;i<2;i++){
      const y=75+33*i,c=i?"glow":"sun";
      k.box([350,y,38],132,16,4,"rubber");
      if(!sent||40*t<q[i])continue;
      const width=128*voltage(q[i],false)/(v===2?960:480);
      k.box([286+width/2,y,42],width,7,3,c);
      if(v===2){
        const alt=128*voltage(q[i],true)/960;
        k.box([286+alt/2,y+7,42],alt,4,3,"uv");
      }
    }
    for(let i=0;i<=(v===2?1:0);i++){
      const y=146+25*i,w=64*(voltage(q[0],i)-voltage(q[1],i))/(v===2?960:480);
      k.box([350,y,38],132,17,5,"rubber");
      if(sent&&40*t>=max(...q))k.box([350+w/2,y,43],abs(w),9,3,i?"uv":"chalk");
      k.box([350,y,45],2,20,2,"steel");
    }
  });

  solid("field-antenna-resonance",(k,{v,q,sent,t})=>{
    const [d,h]=q,station=[90,60,60][v],noise=[[0],[120],[0,180]][v];
    const theta=TAU*t,phase=u=>TAU*(d*cos(u)/100-h/8),power=u=>cos(phase(u)/2)**2;
    const X=49+1.25*d;
    k.view(-16,34,[234,125,0],478);
    k.box([237,192,0],435,66,199,"dark");
    k.box([237,158,0],431,6,194,"slate");
    k.box([142,149,-11],214,10,23,"rubber");
    // Horizontal scan through two vertical dipoles. The receive phase at
    // B leads by d cos θ, then the selected delay in the feed is subtracted.
    for(const [i,x] of [49,X].entries()){
      const c=i?"blue":"steel";
      k.rod([x,145,-11],[x,101,-11],4,"dark");
      for(const s of [-1,1])k.rod([x,86+s*3,-11],[x,86+s*31.25,-11],3.2,c);
      k.box([x,86,-11],13,8,13,c);
      k.box([x,146,-11],19,17,30,c);
      if(sent){
        const a=i?phase(theta):0;
        k.hoop([x,49,-11],11,1,"steel");
        k.arrow([x,49,-11],along(x,49,11,a,-11),1.3,i?"ray":"chalk");
      }
    }
    const pick=j=>[49+31.25*(j+1),146,-11];
    axis(k,"アンテナ B",0,6,pick,pick(d/25-1));
    const tap=j=>[64+49*(j<4?j:7-j),j<4?176:208,106];
    k.path(steps(7,(_,j)=>tap(j)),2,"slate");
    if(h)k.path(steps(h,(_,j)=>tap(j)),3,"blue");
    for(let j=0;j<8;j++)cap(k,...tap(j),8,9,h===j?"blue":"steel");
    k.ball(tap(h),10,"blue");
    axis(k,"遅延タップ",1,8,tap,tap(h));
    const center=[354,121,0],pt=(a,r)=>[354+r*cos(a),121,-r*sin(a)];
    k.rod([354,155,0],[354,123,0],87,"dark");
    for(const r of [39,78])k.hoop(center,r,1,"steel",[0,1,0]);
    for(const [j,a] of [station,...noise].entries()){
      const c=j?"laser":"sun";
      k.rod(center,pt(rad(a),84),1.2,c);
      if(sent&&theta>=rad(a))k.ball(pt(rad(a),78*power(rad(a))),4,c);
      else k.arrow(pt(rad(a),88),pt(rad(a),62),1.8,c);
    }
    if(sent){
      k.path(steps(183,u=>pt(theta*u,78*power(theta*u))),2.2,"glow");
      k.rod(center,pt(theta,85),1.4,"chalk");
      k.ball(pt(theta,78*power(theta)),4,"chalk");
    }
  });

  solid("field-millikan",(k,{v,q,sent,t})=>{
    const [a,b,k0]=q,field=[[1,1,1,1,1,1],[1,1,1,-1,-1,-1],[1,1,0,0,1,1]][v];
    const photos=[[0,-.25,-.5,.25,1,1.75,2.5],[0,.5,1,1.5,0,-1,-2],[0,.25,.5,0,-.5,-.75,-1]][v];
    const u=sent?6*t:0,j=min(5,Math.floor(u)),n=u<k0?a:b;
    const frac=z=>([4.5,2.25,2][v]-z)/[6,8.25,4][v];
    let height=0;
    const record=[0,...field.map((s,i)=>height+=s*(i<k0?a:b)/4-.5)];
    const x=132,y=48+125*frac(record[j]+(record[j+1]-record[j])*(u-j));
    k.view(-14,14,[234,126,0],484);
    k.box([234,221,0],433,17,136,"dark");
    k.box([234,212,0],427,4,131,"slate");
    // The drop moves vertically in one chamber. Horizontal distance on
    // the separate photographic strip denotes time, not transverse motion.
    for(const s of [-1,1]){
      const sign=s*field[j],c=!sign?"steel":sign<0?"red":"blue";
      k.box([x,112+s*82,0],173,9,106,c);
      k.box([x,112+s*88,0],174,4,108,"steel");
    }
    for(const X of [51,213])post(k,X,-47,23,210,3);
    k.box([x,112,0],143,153,91,"glass");
    for(let i=0;i<=10;i++)k.box([66,48+12.5*i,47],i===5?15:8,1.4,2,"steel");
    k.ball([x,y,0],10,"brass");
    for(let m=0;m<n;m++)k.ball(along(x,y,8.5,TAU*m/n,7.8),2.9,"ray");
    const speed=field[j]*n*.25-.5;
    if(sent&&u<6)k.arrow([174,y,0],[174,y-23*speed,0],2.4,"glow");
    k.box([338,125,-3],184,170,90,"slate");
    k.box([338,107,43],168,89,5,"dark");
    const X=j=>268+23*j,Y=z=>69+73*frac(z),switchAt=j=>[X(j+1),54,51];
    k.rod(switchAt(0),switchAt(4),2,"steel");
    k.box(switchAt(k0-1),11,13,12,"hot");
    axis(k,"電荷変化時刻",2,5,switchAt,switchAt(k0-1));
    for(let i=0;i<=6;i++){
      const p=[X(i),Y(photos[i]),48];
      k.hoop(p,4,1.5,"chalk");
      if(sent&&i<=u){
        const z=Y(record[i]);
        k.rod(p,[X(i),z,48],1.5,"laser");
        k.ball([X(i),z,48],3.1,record[i]===photos[i]?"glow":"laser");
      }
    }
    if(sent)k.box([X(u),107,51],1.6,82,2,"brass");
    for(let i=0;i<2;i++){
      const pick=j=>[286+26*j,169+27*i,48];
      k.box([338,169+27*i,44],129,11,5,"rubber");
      k.box(pick(q[i]-1),15,18,11,i?"blue":"mint");
      axis(k,i?"変化後":"変化前",i,5,pick,pick(q[i]-1));
    }
  });

  solid("field-solar-cell",(k,{v,q,sent,t})=>{
    const [beta,d,n]=q,angle=rad(beta),X=63,w=45,end=X+4*w;
    k.view(-22,24,[235,129,0],482);
    k.box([236,225,0],425,27,183,"dark");
    k.box([236,209,0],421,6,178,"slate");
    // The two strips are separate exposures of the same layout. A grazing
    // ray from the previous top edge locates the true shadow boundary.
    for(let j=0;j<2;j++){
      const altitude=rad(30+30*j),Y=107+72*j,z=j?47:-47;
      const span=sin(altitude+angle),gap=span-d*sin(altitude);
      const shadow=gap>1e-10?gap/span:0,s=sent?clip(2*t-j):0;
      k.box([137,218+12*j,93],156,8,4,"rubber");
      if(s===1){
        const output=38*sin(altitude+angle)*(1+(n-1)*(1-shadow));
        k.box([61+output/2,218+12*j,96],output,5,3,j?"ray":"glow");
      }
      const run=cos(angle)*w,rise=sin(angle)*w;
      k.box([X+2*w,Y+9,z],4*w,8,69,"steel");
      for(const x of [X+7,end-7])k.box([x,(Y+220)/2,z],13,193-Y,49,"slate");
      k.box([end,Y+5,z],3,6,69,"red");
      const sun=(x,y,r)=>[x-r*cos(altitude),y-r*sin(altitude),z];
      k.arrow(sun(59,Y-26,37),[59,Y-26,z],2.4,"sun");
      for(let i=0;i<n;i++){
        const x=X+i*w*d,over=x+run>end+.001,c=over?"red":i?"blue":"mint";
        const pos=(u,h=0)=>[x+run*u-h*sin(angle),Y-rise*u-h*cos(angle),z];
        const patch=(a,b,mat)=>{if(b-a>1e-10)k.box(pos((a+b)/2),w*(b-a),3.2,w,mat,-angle);};
        const f=i&&s>0?shadow:0,r=1-s*(1-f);
        if(f>0){
          patch(0,f,"dark");
          k.rod([x-w*d+run,Y-rise,z],pos(f),1.2,"sun");
        }
        patch(f,r,sent?"steel":c);
        if(s>0){
          patch(r,1,c);
          const [u,y]=pos(r);
          k.rod(sun(u,y,34),pos(r),1.2,"sun");
        }
        const [m,h]=pos(.5,2);
        k.rod([m,h,z-w/2],[m,h,z+w/2],.95,"steel");
        for(const dz of [-8,8])k.rod([x-2*sin(angle),Y-2*cos(angle),z+dz],[x+run-2*sin(angle),Y-rise-2*cos(angle),z+dz],.85,"steel");
        k.rod([x,Y,z-w/2],[x,Y,z+w/2],3,over?"red":"steel");
      }
    }
    const tilt=j=>[X+w*cos(rad(15*j)),107-w*sin(rad(15*j)),-25];
    const spacing=j=>[X+w*(1+j/4),179,70],count=j=>[288+54*j,224,99];
    k.ball(tilt(beta/15),5.6,"mint");
    k.ball(spacing(4*d-4),5.6,"hot");
    k.box([342,224,93],141,12,6,"rubber");
    k.box(count(n-2),19,19,12,"hot");
    axis(k,"先頭板の傾斜",0,7,tilt,tilt(beta/15));
    axis(k,"パネル間隔",1,6,spacing,spacing(4*d-4));
    axis(k,"パネル枚数",2,3,count,count(n-2));
  });

  solid("field-atom-structure",(k,{v,q,sent,t})=>{
    const [z,...occ]=q,X=146,Y=110,checked=sent?Math.floor(3*t):-1;
    const singles=occ.filter(v=>v===1||v===2).length,pairs=occ.filter(v=>v===3).length;
    const excess=pairs>max(0,2*pairs+singles-3);
    const colors=["mint","blue","violet"];
    k.view(32,24,[233,124,0],480);
    k.box([235,216,0],428,37,181,"dark");
    k.box([235,197,0],423,6,178,"slate");
    // Two lobes belong to ONE orbital. All three use the same hydrogenic
    // probability isosurface |u| exp(-r/2) = 2 exp(-1.2) at 23 units/a₀.
    // Spin is marked only in the occupancy slots, not as motion in space.
    const profile=[[22.689,0],[23.427,5.91],[25.602,11.931],[29.107,17.856],[33.765,23.215],[39.343,27.513],[45.56,30.376],[52.106,31.589],[58.652,31.078],[64.87,28.89],[70.448,25.162],[75.106,20.112],[78.61,14.014],[80.786,7.192],[81.523,0]];
    k.ball([X,Y,0],10,"brass");
    k.ball([X,Y,0],17,"haze");
    k.box([366,114,0],153,160,81,"dark");
    for(let i=0;i<3;i++){
      const at=(x,r=0,h=0)=>[[X+x,Y-r,h],[X+r,Y-x,h],[X+r,Y-h,x]][i];
      const n=occ[i],c=colors[i],normal=[[1,0,0],[0,1,0],[0,0,1]][i];
      for(const s of [-1,1]){
        if(!n){
          const curve=[...profile,...profile.slice(0,-1).reverse().map(([x,r])=>[x,-r])];
          for(const j of [0,1])k.path(curve.map(([x,r])=>j?at(s*x,r):at(s*x,0,r)),1.25,c);
        }else if(i===1){
          const band=profile.map(([x,r])=>[r,s*x]);
          k.lathe([X,Y,0],s>0?band:band.reverse(),c);
        }else for(let j=1;j<profile.length;j++){
          const [x,r]=profile[j-1],[u,R]=profile[j];
          k.rod(at(s*x),at(s*u),r,c,R);
        }
        if(i===checked)k.hoop(at(53*s),34,2.5,"sun",normal);
      }
      const y=65+50*i,pick=j=>[356+22*j,y,52];
      k.box([312,y,44],26,41,6,c);
      for(let j=0;j<2;j++){
        const x=306+12*j,s=j?1:-1;
        k.arrow([x,y-13*s,49],[x,y+13*s,49],n&(1<<j)?2.2:1,n&(1<<j)?"chalk":"slate");
      }
      if(i<checked&&n===3)k.box([312,y+17,51],20,3,3,excess?"laser":"glow");
      k.box([389,y,44],89,12,6,"slate");
      k.box(pick(n),14,28,11,i===checked?"hot":c);
      axis(k,["2p (x)","2p (y)","2p (z)"][i],i+1,4,pick,pick(n));
    }
    const element=j=>[75+36*j,215,98];
    k.box([147,215,91],168,12,5,"rubber");
    for(let i=0;i<5;i++)cap(k,75+36*i,215,94,3,4,"steel");
    k.box(element(z-6),19,19,11,"hot");
    axis(k,"原子番号",0,5,element,element(z-6));
    if(sent&&t===1){
      const charge=z-4-singles-2*pairs;
      k.box([363+7*charge,216,93],14*abs(charge),9,5,charge>0?"laser":"ray");
      k.box([363,216,97],2,18,3,"chalk");
    }
  });

})(window.ProbeLab);
