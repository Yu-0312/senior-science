/* Mechanics inquiry equipment. Assembly follows the measurements, independent of the camera. */
(function(kit){
  "use strict";
  const {solid}=kit.spatial;
  const {sin,cos,sqrt,atan2,hypot,PI,max,min,abs,round}=Math;
  const turn=PI*2,rad=a=>a*PI/180;
  const run=(n,f)=>Array.from({length:n},(_,i)=>f(i));
  const arc=(n,f)=>run(n+1,i=>f(i/n));
  const clamp=t=>max(0,min(1,t));
  // Register the actual stop positions, including both ends of each scale.
  function rail(k,key,label,n,i,at){
    const pts=run(n,j=>[...at(j),j,0]);
    k.slide(label,pts[round(i)].slice(0,3),"a"+key,pts);
  }
  const disc=(k,x,y,z,r,d,mat)=>k.rod([x,y,z-d/2],[x,y,z+d/2],r,mat);
  const axle=(k,x,y,z,r,d,mat)=>k.rod([x-d/2,y,z],[x+d/2,y,z],r,mat);
  function glider(k,x,y,z,c){
    k.box([x,y-17,z],39,17,27,c);
    k.box([x,y-26,z],30,3,23,"steel");
    for(const d of [-13,13]){
      k.rod([x+d,y-7,z-18],[x+d,y-7,z+18],2.5,"steel");
      for(const w of [-14,14])disc(k,x+d,y-7,z+w,7,5,"rubber");
    }
  }
  function runway(k,x,u,y,z){
    k.box([(x+u)/2,y+13,z],u-x,15,53,"slate");
    for(const a of [-14,14])k.rod([x,y+3,z+a],[u,y+3,z+a],3.3,"chrome");
    for(const h of [x+11,u-11])k.box([h,y+26,z],17,12,59,"dark");
  }

  solid("field-freefall",(k,{v,q,sent,t})=>{
    k.view(23,15,[237,121,7],408);
    const [step,u,w]=[[.5,1,3],[1,2,3],[2,2,4]][v];
    const Y=i=>39+9.6*i,stamp=sent?4*t:0;
    k.box([239,222,0],317,15,127,"slate");
    k.rod([240,215,0],[240,16,0],30,"glass");
    for(const d of [17,208]){
      k.rod([240,d-5,0],[240,d+5,0],36,"steel");
      k.hoop([240,d,0],35,2.4,"brass",[0,1,0]);
    }
    k.rod([240,10,0],[240,30,0],10,"dark");
    k.ball([240,Y(stamp*stamp),0],8,"chrome");
    for(let j=1;j<=4;j++){
      const y=Y(j*j);
      if(j!==u&&j!==w)k.hoop([240,y,0],32,2.1,"glow",[0,1,0]);
      if(sent&&stamp>=j)k.ball([240,y,0],8.6,"haze");
    }
    k.box([240,116,-57],244,194,8,"dark");
    for(let i=0;i<=16;i++){
      const y=Y(i);
      k.box([240,y,-52],i%4?141:202,i%4?1.35:2,3,i%4?"steel":"chalk");
    }
    for(const [i,s,c,j]of [[0,-1,"blue",u],[1,1,"hot",w]]){
      const x=240+103*s,at=a=>[x,Y(a),6],y=Y(q[i]/step);
      k.rod([x,16,0],[x,215,0],4,"chrome");
      k.box([x,y,0],23,15,26,c);
      axle(k,x-23*s,y,0,6,27,"steel");
      k.rod([x-38*s,y,0],[240+31*s,y,0],1.85,c);
      if(sent&&stamp>=j)k.rod([x,Y(j*j),6],[240,Y(j*j),6],1.85,q[i]===j*j*step?"glow":"laser");
      rail(k,i,i?"金の撮影位置":"青の撮影位置",17,q[i]/step,at);
    }
  });

  solid("field-measurement-error",(k,{v,q,sent,t})=>{
    k.view(18,32,[235,124,6],475);
    const [a,b]=q,[z,end]=[[2,57],[6,51],[4,64]][v];
    const X=i=>40+6.15*i;
    k.box([237,154,0],443,32,162,"slate");
    k.box([237,135,-36],422,6,56,"ceramic");
    k.box([237,133,30],422,10,60,"copper");
    k.box([(X(a)+X(b))/2,127.5,30],X(b)-X(a),1.5,60,"brass");
    for(let i=0;i<=64;i++){
      const length=i%5?10:i%10?19:32;
      k.box([X(i),131.6,-11-length/2],i%5?1:1.8,.9,length,"dark");
    }
    for(const x of [30,454]){
      k.box([x,111,28],15,53,43,"dark");
      k.box([x,175,0],19,10,154,"rubber");
    }
    axle(k,242,83,27,6,429,"chrome");
    for(const i of [0,1]){
      const c=i?"hot":"blue",at=j=>[X((i?34:8)+j),71,27],x=X(q[i]);
      k.box([x,83,27],20,25,37,c);
      k.box([x,105,27],9,30,66,"steel");
      k.prism([[x-4.5,119],[x,128],[x+4.5,119]],27,66,"chrome");
      k.rod([x,127,-6],[x,127,63],1.15,c);
      rail(k,i,i?"金の刃":"青の刃",i?31:23,q[i]-(i?34:8),at);
    }
    // Sliding the bridge translates both tools one division at a time.
    const low=max(8-a,34-b),high=min(30-a,64-b);
    // A short remaining travel gets a magnifying lever. Its slot is
    // fixed for each knife spacing, including a single remaining detent.
    const middle=(low+high)/2,div=max(6.15,34/max(1,high-low));
    const center=d=>[X((a+b)/2+middle)+(d-middle)*div,42,27];
    k.rod(center(low),center(high),2.6,"dark");
    k.rod([X((a+b)/2),58,27],center(0),3.1,"steel");
    k.beam([X(a),58,27],[X(b),58,27],7,10,"steel");
    k.box(center(0),26,16,18,"brass");
    const stops=run(high-low+1,j=>[...center(low+j),a-8+low+j,b-34+low+j]);
    if(stops.length>=2)k.slide("間隔を保って移動",center(0),"a0",stops,{second:1});
    if(sent){
      const p=X(z+(end-z)*clamp(2*t)),s=X(a+(b-a)*clamp(2*t-1));
      k.rod([X(z),129,-45],[p,129,-45],1.8,"glow");
      k.box([p,128,-34],3,6,52,"mint");
      if(t>.5){
        k.rod([X(a),124,55],[s,124,55],2,"sun");
        k.box([s,126,30],2,3,62,"chalk");
      }
    }
  });

  solid("field-newton2",(k,{v,q,sent,t})=>{
    k.view(20,43,[230,157,13],451);
    const [fx,fy]=q,[m,u,w,gx,gy]=[[2,-1,1,-5,5],[4,1,0,4,-1.5],[2,2,-1,2,-1]][v];
    const at=(x,y,h=0)=>[152+x*14,156-h,-14*y];
    const pos=s=>at(u*s+fx*s*s/(2*m),w*s+fy*s*s/(2*m),3);
    k.box([226,173,13],409,29,317,"dark");
    k.box([152,160,0],257,8,215,"haze");
    for(let i=-7;i<=7;i++)k.rod(at(-9,i),at(9,i),.68,i?"slate":"steel");
    for(let i=-9;i<=9;i++)k.rod(at(i,-7),at(i,7),.68,i?"slate":"steel");
    k.hoop(at(gx,gy,1),8,2,"mint",[0,1,0]);
    const time=sent?2*t:0,[x,y,z]=pos(time);
    k.arrow(at(0,0,2),at(2*u,2*w,2),1.9,"ray");
    if(sent&&time>0){
      const [end,,far]=at(gx,gy);
      k.path(arc(36,f=>pos(f*time)),2.2,t<1?"sun":hypot(x-end,z-far)<1e-6?"glow":"laser");
      k.rod(at(u*time,w*time,2),[x,154,z],1.35,"chalk");
      k.hoop(at(u*time,w*time,2),9,1.8,"ray",[0,1,0]);
    }
    k.rod([x,156,z],[x,144,z],12,"steel");
    k.rod([x,144,z],[x,141,z],10,"hot");
    k.arrow([x,140,z],[x+9*fx,140,z-9*fy],1.95,"sun");
    const P=(a,b)=>[376+16*a,147,-16*b];
    k.box([376,163,0],146,20,151,"slate");
    for(let i=-4;i<=4;i++){
      k.rod(P(i,-4),P(i,4),i?.8:1.3,i?"dark":"steel");
      k.rod(P(-4,i),P(4,i),i?.8:1.3,i?"dark":"steel");
    }
    const O=P(-u*m/2,-w*m/2);
    k.arrow(O,P(0,0),2.25,"ray");k.arrow(P(0,0),P(fx,fy),2.1,"sun");
    if(fx||fy)k.arrow(O,P(fx,fy),1.65,"mint");
    k.hoop(P(0,0),8,1.9,"blue",[0,1,0]);
    k.ball(P(fx,fy),6,"hot");k.ball(O,3.7,"chalk");
    const pt=(i,j)=>[...P(i-4,j-4),i,j];
    k.pad("終速度ベクトル",P(fx,fy),"a0",[pt(0,0),pt(8,0),pt(8,8),pt(0,8)],{second:1});
  });

  solid("field-torque-equilibrium",(k,{v,q,sent,t})=>{
    k.view(19,15,[227,122,3],462);
    const [r,p]=q,X=d=>69+254*d,Y=191,top=Y-254*.6;
    const a=X(r),b=X(p),dy=Y-top,z=42;
    const tilt=x=>-atan2(a-x,dy);
    const pulley=x=>[x-11*cos(tilt(x)),top-11*sin(tilt(x)),z];
    const [cx,cy]=pulley(b),theta=tilt(b),line=h=>[a+(b-a)*h,Y-dy*h,z];
    // The guide setting fixes the tangent point of the rope, not the axle.
    k.box([224,226,0],422,10,121,"dark");
    for(const x of [37,248]){
      k.box([x,120,-51],14,200,14,"slate");
      k.beam([x,59,-51],[x+(x<100?33:-33),23,-51],6,10,"steel");
    }
    k.rod([32,24,-51],[260,24,-51],6,"chrome");
    k.box([b,24,-51],24,18,22,"blue");
    k.beam([b,24,-43],[cx,cy,28],11,10,"blue");
    k.rod([cx,cy,26],[cx,cy,52],3.8,"chrome");
    disc(k,cx,cy,z,9.2,10,"dark");
    for(const d of [-1,1])disc(k,cx,cy,z+d*5,12,1.5,"blue");
    k.path([line(0),...arc(18,h=>[cx+11*cos(theta-h*(PI+theta)),cy+11*sin(theta-h*(PI+theta)),z]),[cx-11,124,z]],1.9,"brass");
    const mass=v===1?32:27;
    k.rod([cx-11,124,z],[cx-11,124+mass,z],10,"copper");
    for(const i of [-1,1]){
      const s=i*31;
      k.prism([[48,221],[69,184],[90,221]],s,8,"slate");
      k.box([233,Y+8,s],339,14,9,"steel");
    }
    for(let i=0;i<13;i++)k.box([X(.05+.1*i),Y-3,0],24.5,8,56,"wood");
    k.rod([69,Y,-44],[69,Y,43],6,"brass");
    disc(k,a,Y,z,7,12,"hot");disc(k,a,Y,z+7,3,2,"steel");
    if(!sent){
      const foot=(a-b)*(a-69)/((a-b)**2+dy**2);
      const [px,py]=line(foot);
      const p=t=>[69+(px-69)*t,Y+(py-Y)*t,z+3];
      for(let i=0;i<12;i+=2)k.rod(p(i/12),p((i+1)/12),1.25,"mint");
      k.hoop(p(1),5,1.5,"mint");
    }
    if(sent){
      const foot=(a-b)*(a-69)/((a-b)**2+dy**2);
      const h=clamp(2*t);
      k.rod(line(0),line(max(1,foot)*h),2.05,"sun");
      if(t>=.5){
        const [px,py]=line(foot),g=2*t-1;
        k.rod([69,Y,z],[69+g*(px-69),Y+g*(py-Y),z],2,"glow");
        k.ball([px,py,z],4,"mint");
      }
    }
    const i=round(10*r)-6,j=round(20*p),lo=max(-i,-Math.floor(j/2)),hi=min(6-i,Math.floor((12-j)/2));
    const mid=d=>[(a+b)/2+25.4*d,(Y+top)/2,z+4];
    k.hoop(mid(0),7,2.7,"chalk");
    if(hi>lo)k.slide("索の平行移動リング",mid(0),"a0",
      run(hi-lo+1,n=>[...mid(lo+n),i+lo+n,j+2*(lo+n)]),{second:1});
    rail(k,0,"環の取付点",7,10*r-6,i=>[X(.6+.1*i),Y,z+8]);
    rail(k,1,"上部滑車",13,20*p,i=>pulley(X(.05*i)));
  });

  solid("field-hookes-law",(k,{v,q,sent,t})=>{
    k.view(23,22,[235,121,23],458);
    const [stiff,h]=q,stroke=[2,3,1][v],choice=2*stiff-2;
    const travel=sent?clamp((t-.35)/.65)*stroke:0;
    const start=89+20*h,end=327-20*travel;
    const x=(p,r,d,m)=>axle(k,p,94,-7,r,d,m);
    // Exposed chassis with a fixed shoulder, sliding crosshead and adjustable spring seat.
    k.box([214,170,-7],359,14,96,"dark");
    for(const p of [65,354]){
      k.box([p,138,-7],22,61,66,"slate");
      x(p,35,24,"steel");x(p,31,27,"dark");
      for(const z of [-34,20])k.rod([p,153,z],[p,161,z],5,"brass");
    }
    for(const z of [-37,23])k.rod([73,94,z],[352,94,z],3.2,"chrome");
    k.rod([26,94,-7],[start,94,-7],12,"steel");
    k.coil([28,94,-7],[start-4,94,-7],12.2,7+h*2,1.55,"dark");
    x(28,24,13,"brass");x(19,16,6,"dark");
    const a=h*PI*.375;
    k.rod([16,94,-7],[16,94-14*cos(a),-7+14*sin(a)],1.9,"sun");
    x(start-4,25,8,"brass");
    k.coil([start,94,-7],[end,94,-7],19,10/stiff,2.25,"mint");
    x(end+6,25,12,"steel");
    k.rod([end+12,94,-7],[end+102,94,-7],11,"chrome");
    x(end+107,31,10,"blue");x(end+113,25,3,"rubber");
    if(sent){
      const force=t<.35?stiff*h*t/.35:stiff*(h+travel);
      k.arrow([end+118+force*3,94,-7],[end+118,94,-7],2.7,"ray");
    }
    rail(k,1,"予圧リング",17,h*4,i=>[85+5*i,87,16]);
    k.box([215,161,71],361,11,59,"slate");
    for(let i=0;i<4;i++){
      const p=84+87*i,c=i===choice?"mint":"steel";
      k.box([p,155,71],78,3,42,i===choice?"blue":"rubber");
      for(const s of [-1,1])k.box([p+34*s,143,71],5,21,28,"dark");
      k.coil([p-31,141,71],[p+31,141,71],10,10/(1+.5*i),1.8,c);
    }
    rail(k,0,"交換ばね",4,choice,i=>[84+87*i,131,71]);
  });

  solid("field-rolling-motion",(k,{v,q,sent,t})=>{
    k.view(18,21,[239,145,19],472);
    const [b,h]=q,index=[.4,.5,1].indexOf(b),r=14;
    const scale=r/11,s=hypot(110,50),theta=-atan2(50,110);
    const pt=(d,u,z=0)=>[49+110*scale*d+u*sin(theta),210-50*scale*d-u*cos(theta),z];
    // Radius and linear distance share the same scale as the rolling study.
    const join=sqrt(36-20*h/(1+b)),top=h+join*join/20;
    const f=!sent?1:h?clamp(t*2):1,g=!sent?0:h?clamp(t*2-1):t;
    const rough=h*f*(12-(6-join)*f)/(6+join),d=rough+(top-h)*g*(2-g);
    const angle=s*(rough+2*(top-h)*g)/11;
    k.box([234,229,16],414,10,141,"dark");
    for(const a of [.3,1.5,2.73]){
      const [x,y]=pt(a,-13);
      k.box([x,(y+224)/2,0],15,224-y,48,"slate");
    }
    k.beam(pt(-.1,-9),pt(2.85,-9),10,61,"steel");
    k.beam(pt(-.1,-2),pt(h,-2),4,60,"brass");
    k.beam(pt(h,-2),pt(2.85,-2),4,60,"blue");
    for(let i=0;i<10*h;i++)k.box(pt((i+.5)/10,.4),2,.85,58,"wood",theta);
    k.rod(pt(h,0,-34),pt(h,0,34),2.2,"sun");
    k.ball(pt(h,0,38),6,"hot");
    const [tx,ty]=pt([2.2,2.3,2.1][v],r);
    for(let j=0;j<11;j++){
      const dx=(tx-49)/11;
      k.rod([tx-(j+.62)*dx,ty,0],[tx-j*dx,ty,0],1.25,"glow");
    }
    const body=([x,y,z],i,phi)=>{
      if(!i)k.ball([x,y,z],r,"steel");
      if(i===1)disc(k,x,y,z,r,27,"steel");
      if(i===2)k.hoop([x,y,z],r-1.8,1.8,"chrome");
      const face=z+(i===0?11:i===1?14:1);
      if(i!==2)k.rod([x,y,z],[x,y,face],2.1,"slate");
      else k.rod([x-12*sin(phi),y+12*cos(phi),face],[x+12*sin(phi),y-12*cos(phi),face],1.15,"steel");
      const a=i===2?12:8;
      k.ball([x+a*sin(phi),y-a*cos(phi),face],3.3,"sun");
    };
    k.hoop(pt(0,r,-16),r,1.25,"chrome");
    body(pt(d,r),index,angle);
    k.box([305,214,61],171,20,39,"slate");
    for(let j=0;j<3;j++){
      const x=252+53*j;
      k.box([x,203,61],42,4,37,index===j?"mint":"dark");body([x,187,61],j,0);
    }
    rail(k,0,"転がす物体",3,index,i=>[252+53*i,187,61]);
    rail(k,1,"氷まで転がす",19,h*10,i=>pt(i/10,r,14));
  });

  solid("field-incline-friction-coefficient",(k,{v,q,sent,t})=>{
    k.view(-24,16,[238,144,12],469);
    const mu=[.4,.3,.5][v],g=q[0]/100,d=q[1];
    const [drive,brake]=v===0?[d,2]:v===1?[1,d]:[d,d/2];
    const pt=(d,h,z=0,a=g)=>{
      const u=sqrt(1+a*a);
      return [187+(d-h*a)/u,108-(d*a+h)/u,z];
    };
    const angle=-atan2(g,1);
    k.box([226,184,0],384,18,89,"slate");
    k.box([390,144,0],77,65,87,"blue");
    k.box([381,101,0],59,27,82,"smoke");
    k.box([381,86,0],67,5,88,"steel");
    for(const x of [67,124,383]){
      k.rod([x,205,-52],[x,205,52],6,"dark");
      for(const z of [-45,45]){
        disc(k,x,205,z,25,18,"rubber");
        disc(k,x,205,z,15,20,"steel");
        disc(k,x,205,z,8,22,"dark");
      }
    }
    for(const z of [-39,39]){
      k.prism([[145,175],[187,107],[229,175]],z,8,"dark");
      k.rod([344,119,z],[344,170,z],3.5,"chrome");
      k.box([395,134,z*1.14],22,5,3,"steel");
    }
    k.box(pt(0,1),267,10,86,"blue",angle);
    k.box(pt(0,7),262,2,85,"wood",angle);
    disc(k,187,108,0,9,100,"steel");
    k.box(pt(0,34),85,52,65,"wood",angle);
    for(const x of [-28,28])k.box(pt(x,34),4,53,66,"brass",angle);
    for(const z of [-34,34])for(const s of [-1,1])k.beam(pt(-37,34-21*s,z),pt(37,34+21*s,z),3.5,3,"brass");
    for(let i=-6;i<6;i++)k.rod(pt(22*i,0,49,0),pt(22*i+12,0,49,0),1,"chalk");
    disc(k,...pt(127,1,45),8,10,"hot");
    // The roof selector moves towards the front for launch and
    // towards the back for braking, just like the two force diagrams.
    const slot=i=>[v===1?445-8*i:325+8*i,49,48],color=v===1?"hot":"blue";
    k.rod([385,86,31],[385,54,31],6,"steel");
    k.box([385,49,31],139,34,17,"slate");
    k.rod(slot(0),slot(15),2.8,"chrome");
    for(let j=0;j<16;j++)k.box([slot(j)[0],59,41],1.8,j%2?8:4,3,"steel");
    k.box(slot(2*d-1),13,21,13,color);
    k.ball([slot(2*d-1)[0],49,56],4.6,"chalk");
    rail(k,1,v===1?"制動設定レバー":"発進設定レバー",16,2*d-1,slot);
    // Compare the instantaneous demand with both static-friction stops.
    if(sent){
      const a=t<=.5?2*t*drive:drive-(drive+brake)*(2*t-1);
      const f=(10*g+a)/(10-g*a);
      k.rod(pt(-74*mu,30,39),pt(74*mu,30,39),2.1,"dark");
      for(const s of [-1,1])k.rod(pt(74*mu*s,23,39),pt(74*mu*s,37,39),1.5,"mint");
      k.arrow(pt(0,30,44),pt(74*f,30,44),2.4,abs(f)<=mu+1e-9?"glow":"laser");
      k.arrow([243,156,53],[243+13*a,156,53],2.8,a<0?"sun":"ray");
    }
    rail(k,0,"荷台の右端",21,20*g+10,i=>pt(127,1,45,(i-10)/20));
  });

  solid("field-recoil",(k,{v,q,sent,t})=>{
    k.view(16,35,[239,151,6],471);
    const [boat,m,n,berth]=[[40,30,50,-.5],[60,40,60,.75],[50,40,30,.25]][v];
    const ease=u=>u*u*(3-2*u);
    const [a,b]=sent?q.map((x,i)=>x*ease(clamp(2*t-i))):q;
    const drift=sent?-(m*a+n*b)/(boat+m+n):0;
    const X=x=>240+47*x;
    k.box([240,182,0],457,16,252,"water");
    k.box([240,134,-102],455,81,39,"slate");
    // In the boat frame, every fixed shore mark translates by minus the drift.
    for(let i=-13;i<=13;i++){
      const x=X(i/2-drift);
      if(x<18||x>462)continue;
      k.box([x,92,-94],i%2?1.6:3,3,i%2?12:23,"ceramic");
    }
    const target=X(berth-drift);
    k.box([target,105,-82],7,34,4,"mint");
    k.box([target,92,-102],8,5,40,"mint");
    k.rod([target,94,-108],[target,67,-108],3.8,"dark");
    k.box([target+9,74,-108],19,11,2,"mint");
    for(const z of [-33,33]){
      axle(k,240,165,z,19,349,"dark");
      for(const s of [-1,1])k.ball([240+174*s,165,z],27,"dark",19,19);
    }
    k.box([240,141,0],391,15,122,"wood");
    k.rod([240,139,-61],[240,78,-61],2.2,"chalk");
    k.ball([240,78,-61],4,"chalk");
    if(sent){
      const ref=abs(berth-drift)<1e-7?"glow":t===1?"laser":"sun";
      // Extend the shore datum to deck level so parallax cannot impersonate drift.
      k.rod([target,78,-108],[target,78,-61],1.9,"glow");
      k.rod([target,78,-61],[240,78,-61],1.9,ref);
      k.ball([target,78,-61],4.5,ref);
    }
    for(const s of [-1,1]){
      k.box([240+183*s,134,0],12,16,122,"brass");
      k.box([240,137,60*s],6,20,3,"chalk");
    }
    const options=run(13,i=>[i,6+2*q[1]-m*(i-6-2*q[0])/n])
      .filter(([,y])=>y>=-1e-8&&y<=12+1e-8&&abs(y-round(y))<1e-8);
    if(options.length>1){
      const p=i=>[X((i-6)/2),119,0];
      const stops=options.map(([i,j])=>[...p(i),i,round(j)]);
      k.rod(p(0),p(12),1.6,"steel");
      for(const [i] of options)k.ball(p(i),3.4,"brass");
      k.hoop(p(2*q[0]+6),7.4,2.7,"mint");
      k.slide("重心を保つ載せ替え",p(2*q[0]+6),"a0",stops,{second:1});
    }
    for(const i of [0,1]){
      const z=i?31:-31,c=i?"hot":"blue",x=X(i?b:a),h=23+.43*(i?n:m);
      for(const a of [-1,1])k.rod([73,130,z+a*14],[407,130,z+a*14],2.8,"chrome");
      k.box([x,126,z],48,6,41,"slate");k.box([x,123-h/2,z],42,h,38,c);
      for(const s of [-1,1])k.box([x+12*s,123-h/2,z],3,h+1,39,"steel");
      const at=j=>[X((j-6)*.5),i?126:73,i?55:-31];
      const stop=at(6+2*q[i]);
      if(!i){
        // The rear lock bends over the crate, leaving its handle in plain view.
        k.box([stop[0],103,-55],7,61,6,"steel");
        k.box([stop[0],73,-44],7,6,25,"steel");
      }
      k.box(stop,12,13,10,c);
      rail(k,i,i?"金箱の留め具":"青箱の留め具",13,6+2*q[i],at);
    }
  });

  solid("field-water-rocket",(k,{v,q,sent,t})=>{
    k.view(18,16,[235,115,17],458);
    const [F,f,G,l,lo,hi]=[[14,0,14,.5,2,5],[19,.75,12,.25,2,4],[12,.25,14,.75,1,4]][v];
    const j=sent?Math.floor(t*12):0,A=F-f*j,W=G-l*j;
    k.box([237,218,14],438,12,149,"dark");
    // Held by the clamp throughout. The two live channels are thrust and
    // weight; neither measures fuel volume, so the bottle has no fill scale.
    k.stand(102,38,-37,212);k.rod([102,61,-37],[102,61,0],4,"chrome");
    k.lathe([102,187,0],[[0,0],[9,0],[9,17],[21,28],[25,41],[25,117],[22,127],[15,133],[0,133]],"glass");
    k.rod([102,54,0],[102,14,0],24,"blue",2);
    k.rod([102,111,0],[102,105,0],26,"steel");
    for(const s of [-1,1]){
      k.prism([[102+22*s,129],[102+37*s,170],[102+37*s,183],[102+15*s,154]],0,3,"blue");
      k.box([102+22*s,178,0],27,11,25,"brass");
      k.rod([102+32*s,182,0],[102+32*s,211,0],5,"steel");
    }
    k.box([102,205,0],92,13,59,"slate");
    k.box([313,116.5,-14],239,192,12,"slate");
    const X=i=>211+17*i,R=i=>(F-f*i)/(G-l*i);
    const low=min(R(0),R(12)),span=abs(R(0)-R(12));
    // Two sampling times can be just one detent apart. Give the
    // start and end hands separate faces with identical ratio scales.
    const hub=i=>[257+112*i,63,7];
    const tip=(i,j,r,z=7)=>{
      const angle=rad(-225+270*(R(j)-low)/span);
      return [hub(i)[0]+r*cos(angle),63+r*sin(angle),z];
    };
    for(let i=0;i<=12;i++){
      k.box([X(i),143,-6],9,87,4,"dark");
      if(sent&&i>j)continue;
      for(const d of [0,1]){
        const load=d?G-l*i:F-f*i,h=4.25*load;
        k.box([X(i)+7*d-3.5,183-h/2,-1],5,h,7,d?"blue":"hot");
      }
      if(sent){
        const a=10*((F-f*i)/(G-l*i)-1);
        const selected=q[0]<=i&&i<=q[1];
        k.ball([X(i),195,1],selected?5:3,selected?(a>=lo-1e-8&&a<=hi+1e-8?"glow":"laser"):"steel");
      }
    }
    if(sent){
      k.arrow([58,157,16],[58,157-5*A,16],2.7,"sun");
      k.arrow([150,63,16],[150,63+5*W,16],2.7,"ray");
    }
    for(const i of [0,1]){
      const [x,y]=hub(i),p=h=>tip(i,h,34),c=i?"mint":"brass";
      disc(k,x,y,-5,42,4,"dark");
      disc(k,x,y,1,5,17,"chrome");
      for(let j=0;j<=12;j++){
        const active=q[0]<=j&&j<=q[1];
        k.rod(tip(i,j,34,1),tip(i,j,40,1),1.25,active?c:"steel");
      }
      k.rod(hub(i),p(q[i]),2.1,c);
      k.ball(p(q[i]),5.15,c);
      k.box([X(q[i]),189,6],10,6,8,c);
      rail(k,i,i?"末尾クリップ":"先頭クリップ",13,q[i],p);
    }
  });

  solid("field-conservative",(k,{v,q,sent,t})=>{
    k.view(24,38,[235,126,0],438);
    const [ab,bc,cd,diag,side]=[[3,-5,1,1,1],[-2,6,-7,-1,-1],[-5,2,7,1,-1]][v];
    // Energy relief: vertical separations encode work in joules. At each
    // station a consistent path meets the other route at the same height.
    const scale=7.8,A=[90,108,-82],B=[376,108+scale*ab,-82];
    const C=[376,B[1]+scale*bc,82];
    const tip=i=>[363,108+scale*diag*(i-5),101],end=i=>[106,108-scale*side*(i-5),101];
    const E=tip(q[0]+5),F=end(q[1]+5);
    // The lower route starts on the chosen diagonal, not the fixed A-B-C path.
    // Its D endpoint must meet the independently adjustable A-D endstop.
    const D=[90,E[1]+scale*cd,82];
    k.box([233,213,0],376,13,242,"dark");
    for(const p of [A,B,C,D]){
      const [x,y,z]=p;
      k.rod([x,206,z],p,5,"steel");k.ball(p,9,"ceramic");
      k.rod([x,205,z],[x,199,z],14,"slate");
    }
    for(const [i,p]of [tip,end].entries()){
      k.rod(p(0),p(10),2,"steel");
      const [u,h,z]=p(p(0)[1]>p(10)[1]?0:10);
      k.rod([u,206,z],[u,h,z],3,"slate");
      for(let j=0;j<=10;j++){
        const [x,y,z]=p(j);
        k.rod([x-4,y,z],[x+4,y,z],1.25,"chrome");
      }
      k.ball(p(q[i]+5),7,i?"hot":"blue");
      rail(k,i,i?"左辺の仕事":"対角の仕事",11,q[i]+5,p);
    }
    const edges=[[A,B],[B,C],[E,A],[A,E],[E,D],[F,A]];
    for(const j of [0,1,2,4,5])k.rod(...edges[j],3.5,j===2?"blue":j===5?"hot":"steel");
    if(sent){
      for(let i=0;i<6;i++){
        const f=clamp(6*t-i),[p,b]=edges[i];
        if(f<=0)break;
        const tip=p.map((x,j)=>x+f*(b[j]-x));
        k.rod(p,tip,4.2,i<3?"glow":"sun");
        if(f<1)k.ball(tip,6,"chalk");
      }
      for(const [i,a,b]of [[3,C,E],[6,D,F]])if(6*t>=i){
        const close=abs(a[1]-b[1])<.01;
        k.rod(a,b,2.5,close?"glow":"laser");
        k.hoop(a,12,1.8,close?"mint":"red",[0,1,0]);
      }
    }
  });

  solid("field-friction-thermal",(k,{v,q:[x,n],sent,t})=>{
    k.view(28,31,[232,109,4],464);
    const [u,w]=[[10,0],[10,20],[8,16]][v];
    const p=sent?t:0,step=v===1?1:2,slip=u*x-.1*w;
    const time=p*abs(slip)/(.25*n*(x*x/.08+1));
    const f=Math.sign(slip)*.25*n,disc=u-f*time*x/.08,wheel=w+f*time*.1/.01;
    const phi=time*(u+disc)/2,roll=time*(w+wheel)/2,heatRate=.25*n*abs(slip)*(1-p);
    // The disk is horizontal and the roller axle is radial. In the top
    // view, positive contact velocity is towards the front of the bench.
    const x0=163,X=x=>x0+225*x;
    k.box([222,219,0],418,14,237,"dark");
    k.rod([x0,212,0],[x0,180,0],54,"slate",29);
    k.rod([x0,180,0],[x0,163,0],11,"chrome");
    k.rod([x0,163,0],[x0,146,0],106,"steel");
    k.rod([x0,146,0],[x0,142,0],104,"slate");
    for(let i=1;i<=4;i++)k.hoop([x0,141.8,0],22.5*i,1.1,"chrome",[0,1,0]);
    for(let j=0;j<12;j++){
      const a=phi+j*turn/12;
      k.rod([x0+93*cos(a),141,93*sin(a)],[x0+103*cos(a),141,103*sin(a)],j?1.3:2.9,j?"chalk":"ray");
    }
    for(const u of [39,287]){
      k.rod([u,210,0],[u,33,0],5,"steel");
      k.rod([u,212,0],[u,202,0],14,"slate");
    }
    axle(k,x0,45,0,5.2,250,"chrome");axle(k,x0,119.5,0,3.6,250,"steel");
    const pos=i=>[X((i-8)*.05),45,12],a=X(x);
    for(let j=0;j<=16;j++)k.box([pos(j)[0],33,0],2,j===8?14:7,4,"ceramic");
    k.box([a,45,0],21,19,23,"mint");
    for(const d of [-15,15])k.rod([a+d,45,0],[a+d,119.5,0],2.6,"steel");
    axle(k,a,119.5,0,22.5,21,"rubber");
    for(const s of [-1,1]){
      axle(k,a+10*s,119.5,0,18,2,"hot");
      const point=r=>[a+11.5*s,119.5-r*cos(roll),-r*sin(roll)];
      k.rod(point(4),point(17),2.35,"chalk");
    }
    k.beam([a-16,45,0],[a+16,45,0],8,7,"chrome");
    k.box([a,45,12],18,15,7,"mint");
    if(sent&&heatRate>0)k.ball([a+11,141,5],min(7,1.5+.32*heatRate),"laser");
    for(const [b,speed,c]of [[a-24,x*disc,"ray"],[a+24,.1*wheel,"sun"]]){
      if(abs(speed)>1e-7)k.arrow([b,136,0],[b,136,24*speed],2.5,c);
    }
    k.box([380,116,-11],72,191,13,"slate");
    k.rod([380,207,15],[380,33,15],4,"chrome");
    const arm=i=>[380,56+5.1*step*i,19],lever=arm((n-4)/step);
    for(let i=0;i<=20/step;i++)k.box([405,arm(i)[1],0],i%5?7:13,1.9,4,"ceramic");
    k.box(lever,43,10,21,"mint");
    k.coil([380,lever[1]+5,15],[380,194,15],13,7,1.65,"copper");
    k.box([380,198,15],45,7,39,"steel");
    k.arrow([380,29,26],[380,lever[1]-7,26],2.45,"chalk");
    rail(k,0,"車輪の横送り台",17,8+20*x,pos);
    rail(k,1,"垂直抗力の押し棒",20/step+1,(n-4)/step,arm);
  });

  solid("field-rotation-dynamics",(k,{v,q,sent,t})=>{
    k.view(12,39,[232,130,5],465);
    const inertia=v===1?2:1,start=v===2?1:0,target=[3,2,5.5][v],limit=[2,1,2][v];
    const time=sent?4*t:0;
    let w=start,angle=0,safe=true;
    k.box([232,187,0],432,15,212,"dark");
    k.box([348,163,0],194,33,168,"slate");
    for(const [i,torque] of q.entries()){
      const f=clamp(time-i),x=277+47*i,at=j=>[x,126,29*(2-j)];
      const before=w;
      angle+=w*f+torque*f*f/(2*inertia);
      w+=torque*f/inertia;
      const fault=min(before,w)<0||max(before,w)>limit;
      if(fault)safe=false;
      k.box([x,145,0],15,7,137,"rubber");
      k.rod([x,136,-70],[x,136,70],2.5,"chrome");
      for(let j=0;j<5;j++)k.box([x+14,146,29*(2-j)],6,2,1.6,"chalk");
      k.box(at(torque+2),27,19,18,torque>0?"blue":torque<0?"hot":"steel");
      k.ball([x,136,-80],4,sent&&time>=i&&time<i+1?"glow":"dark");
      // An excursion during a beat still counts if it ends in bounds.
      k.box([x,146,78],25,7,13,"dark");
      if(f>0){
        if(fault)for(const sign of [-1,1])k.rod([x-8,141,78-6*sign],[x+8,141,78+6*sign],2.1,"laser");
        else k.rod([x-7,141,78],[x+7,141,78],2.4,"glow");
      }
      rail(k,i,["第1拍","第2拍","第3拍","第4拍"][i],5,torque+2,at);
    }
    const p=(a,d,h=0)=>[126+d*cos(a),120-h,-d*sin(a)];
    k.rod([126,178,0],[126,164,0],67,"steel");
    k.rod([126,164,0],[126,120,0],32,"brass");
    k.rod([126,120+inertia*12,0],[126,120,0],88,"slate");
    k.rod([126,120,0],[126,117,0],58,"ceramic");
    for(let i=0;i<=12;i++)k.rod(p(.5*i,69,1),p(.5*i,85,1),1.6,"steel");
    // The spindle can cover more than one full turn during a print.
    // Store the signed angle in concentric tracks under the pointer.
    for(let n=0;n*turn<abs(angle);n++){
      const span=Math.sign(angle)*min(turn,abs(angle)-n*turn);
      if(abs(span)>.001)k.path(arc(max(2,Math.ceil(abs(span)*8)),u=>p(span*u,50-10*n,4)),2.35,span<0?"laser":"glow");
    }
    const measured=sent&&t===1,ok=safe&&angle===target&&w===0;
    k.rod(p(0,0,7),p(angle,60,7),4,measured?(ok?"glow":"laser"):"blue");
    k.rod(p(0,0,0),p(0,0,12),13,"dark");
    k.rod(p(angle,60,0),p(angle,60,14),9,"blue");
    k.ball(p(angle,60,15),5,measured?(ok?"glow":"laser"):!safe?"laser":"ray");
    k.rod(p(target,96,-59),p(target,96,4),2.75,"steel");
    k.arrow(p(target,101,4),p(target,73,4),2.7,"hot");
  });

  solid("field-uniform-accel",(k,{v,q,sent,t})=>{
    k.view(17,21,[237,145,0],477);
    const [u,d]=q,a=v===2?4:2,elapsed=sent?2*u*t/a:0;
    const X=m=>131+17.4*m,gate=X(d),front=X(u*elapsed-a*elapsed**2/2);
    runway(k,14,464,170,0);
    glider(k,front-20,170,0,"blue");
    k.box([front-3,138,0],6,31,6,"steel");
    for(let i=0;i<=18;i++)k.box([X(i),175,28],2,i%3?6:11,6,"chalk");
    const grip=i=>[76-i*12,145,2];
    k.box(grip(u-4),12,44,46,"hot");
    k.box([10,147,2],7,48,46,"steel");
    k.coil([13,145,2],grip(u-4),8,4,1.3,"brass");
    k.rod(grip(u-4),[91,145,2],3.8,"chrome");
    for(const z of [-36,36])k.box([gate,144,z],18,83,15,"slate");
    k.box([gate,104,0],21,14,88,"blue");k.box([gate,184,0],22,13,86,"steel");
    k.rod([gate,128,-36],[gate,128,36],1.65,"ray");
    const h=u*u-2*a*d;
    for(const s of [-1,1]){
      const hit=sent&&h>0&&elapsed>=(u+s*sqrt(h))/a;
      const exact=h>0&&abs(u/a-[3,4,2][v])<1e-8&&abs(sqrt(h)/a-[2,2,1][v])<1e-8;
      k.ball([gate+6*s,95,34],5,hit?(exact?"glow":"laser"):sent&&h===0&&t>=.5?"sun":"dark");
    }
    rail(k,0,"発車目盛",5,u-4,grip);
    rail(k,1,"光ゲート",18,d-1,i=>[X(i+1),104,31]);
  });

  solid("field-incline-applied-force",(k,{v,q,sent,t})=>{
    k.view(20,18,[233,123,4],447);
    const [x,y]=q,cx=213,cy=115,angle=-atan2(3,4);
    const pt=(d,h,z=0)=>[cx+.8*d-.6*h,cy-.6*d-.8*h,z];
    k.box([225,227,0],415,12,128,"dark");
    k.beam(pt(-119,-37),pt(136,-37),8,95,"slate");
    for(const d of [-95,104]){
      const [x,y]=pt(d,-41);
      k.box([x,(y+221)/2,0],13,221-y,74,"steel");
    }
    const mass=[20,30,40][v],mu=[.15,.1,.2][v];
    const n=(4*(mass-y)+3*x)/5,f=(3*(mass-y)-4*x)/5;
    k.box(pt(0,-31.5),109,3,98,sent&&t>=.5?n===[16,20,28][v]?"mint":"red":"ceramic",angle);
    k.box(pt(0,0),84,60,70,"wood",angle);
    for(const d of [-34,34])k.box(pt(d,0),3,59.8,71,"brass",angle);
    // A cross-pin applies both loads through the same point on the block.
    disc(k,cx,cy,0,6,91,"chrome");
    for(const z of [-42,42]){
      k.rod([61,cy,z],[cx,cy,z],3,"chrome");
      k.rod([cx,cy,z],[cx,16,z],1.5,"brass");
      axle(k,73,cy,z,10,54,"blue");
    }
    k.box([46,167,0],20,108,84,"slate");
    k.box([50,106,0],23,31,103,"dark");
    k.stand(cx,12,-51,220);
    k.rod([cx,15,-51],[cx,15,47],5,"dark");
    const origin=[cx,cy,57];
    k.arrow(origin,[cx+5*x,cy,57],2.9,"ray");k.ball([cx+5*x,cy,57],5.5,"blue");
    k.arrow(origin,[cx,cy-5*y,57],2.9,"sun");k.ball([cx,cy-5*y,57],5.5,"hot");
    if(sent){
      const h=-30+1.8*n*clamp(2*t),d=1.8*f*clamp(2*t-1);
      k.arrow(pt(0,-30,49),pt(0,h,49),2.3,"glow");
      if(t>=.5){
        for(const s of [-1,1])k.rod(pt(s*mu*n*1.8,h-4,49),pt(s*mu*n*1.8,h+4,49),1.7,"chalk");
        k.arrow(pt(0,h,49),pt(d,h,49),2.1,abs(f)<=mu*n+1e-8?"glow":"laser");
      }
    }
    rail(k,0,"水平押し棒",11,(x-4)/2,i=>[cx+20+10*i,cy,57]);
    rail(k,1,"吊り索の張力",10,y/2-1,i=>[cx,cy-10-10*i,57]);
  });

  solid("field-conveyor-friction",(k,{v,q,sent,t})=>{
    k.view(16,16,[235,126,7],485);
    const [entry,exit]=[[0,6],[7,1],[2,9]][v],s=[entry,q[0]/10,q[1]/10,exit];
    let x=36;
    const changes=s.slice(1).map((u,i)=>u-s[i]),peak=max(9,...changes.map(d=>d*d));
    const good=v===2?changes[0]===1&&changes[1]===changes[2]:changes.every(d=>d===changes[0]);
    const rotation=sent?changes.reduce((a,d,j)=>a+16*clamp(3*t-j)/(s[j]+s[j+1]),0):0;
    k.box([240,206,0],456,13,118,"dark");
    for(let i=0;i<3;i++){
      const f=sent?clamp(3*t-i):0,u=s[i],w=s[i+1],D=w-u;
      x+=136*f*(2*u+D*f)/(u+w);
      const a=104+136*i,r=4.8*w,y=81+r,c=["blue","hot","slate"][i];
      // Wheel centre follows the radius so each top surface remains tangent.
      k.box([a,141,-37],26,118,13,"slate");
      disc(k,a,y,0,r,56,"steel");
      disc(k,a,y,28,r*.91,3,c);
      for(let j=0;j<6;j++){
        const h=j*PI/3+rotation;
        k.rod([a,y,31],[a+r*.78*cos(h),y+r*.78*sin(h),31],j?1.2:1.8,j?"chrome":"chalk");
      }
      disc(k,a,y,0,min(5,r*.5),82,"dark");
      for(const d of [-1,1]){
        const b=a+57*d;
        disc(k,b,90,0,9,53,"dark");
        k.beam([b,90,-31],[a,125,-31],11,9,"steel");
      }
      k.box([a,78,0],135,6,56,"rubber");
      k.box([a,80,29],133,3.5,2,c);
      const heat=D*D*f*(2-f);
      k.box([a,189,30],110,21,7,"slate");
      const width=106*heat/peak;
      if(heat>0)k.box([a-53+width/2,187,35],width,9,4,f===1&&good?"glow":i===0&&v===2&&heat>1?"laser":["ray","sun","chalk"][i]);
      if(i<2){
        const p=j=>[a+3.84*(j+1),81+7.68*(j+1),31];
        k.ball(p(w-1),5,c);
        for(let j=0;j<9;j++)k.ball(p(j),1.65,"chalk");
        rail(k,i,i?"第 2 輪の径を決める点":"第 1 輪の径を決める点",9,w-1,p);
      }
    }
    k.box([x,60,0],40,30,35,"wood");
    for(const d of [-11,11])k.box([x+d,60,0],3,30,36,"brass");
  });

  solid("field-collision2d",(k,{v,q,sent,t})=>{
    k.view(11,48,[240,139,0],455);
    const [a,b]=[[[8,7],[8,1]],[[10,6],[7,2]],[[3,8],[9,8]]][v];
    const [x,y]=q,F=sent?t:0;
    const pt=(u,w,h=0)=>[240+30*(u-5),150-h,30*(4-w)];
    k.box([240,166,0],386,28,329,"slate");
    k.box([240,152,0],338,5,281,"dark");
    for(let i=0;i<=10;i++)k.rod(pt(i,0),pt(i,8),.85,"slate");
    for(let i=0;i<=8;i++)k.rod(pt(0,i),pt(10,i),.85,"slate");
    const h=i=>pt(i+1,-.9,3),w=i=>pt(-.85,i+1,3);
    for(const [i,p,c] of [[0,h,"blue"],[1,w,"hot"]]){
      const n=i?7:9;
      k.rod(p(0),p(n-1),3,"chrome");
      k.box(p(q[i]-1),17,11,17,c);
      // Independent physical rulers are read from the movable cross.
    }
    k.rod(h(x-1),pt(x,8.5,3),1,"blue");
    k.rod(w(y-1),pt(10.5,y,3),1,"hot");
    k.hoop(pt(x,y,3),12,2.3,"chalk",[0,1,0]);
    const corner=(i,j)=>[...pt(i+1,j+1,4),i,j];
    k.pad("衝突点を逆算",pt(x,y,4),"a0",[corner(0,0),corner(8,0),corner(8,6),corner(0,6)],{second:1});
    const mx=(a[0]+b[0])/2,my=(a[1]+b[1])/2,Rp=hypot(a[0]-mx,a[1]-my);
    k.rod(pt(...a,2),pt(...b,2),1,"steel");
    k.hoop(pt(mx,my,3),5,1.6,"chalk",[0,1,0]);
    if(sent&&F>=.85){
      const arc=i=>[mx+Rp*cos(i*PI/45),my+Rp*sin(i*PI/45)];
      const inside=([x,y])=>x>=0&&x<=10&&y>=0&&y<=8;
      for(let j=0;j<90;j+=2){
        const p=arc(j),q=arc(j+1);
        if(inside(p)&&inside(q))k.rod(pt(...p,2),pt(...q,2),1.4,"mint");
      }
    }
    const up=v===2;
    k.arrow(pt(x-(up?0:1.6),y-(up?1.6:0),7),pt(x,y,7),2.3,"chalk");
    for(const [p,c]of [[a,"blue"],[b,"hot"]]){
      const [u,l]=p,pos=pt(u+F*(x-u),l+F*(y-l),8);
      k.hoop(pt(u,l,1),8,1.4,c,[0,1,0]);
      // Treat the reconstructed centres as light spots when the two
      // finite display spheres approach the same mathematical point.
      const d=15*(1-F)*hypot(a[0]-b[0],a[1]-b[1]);
      k.ball(pos,min(8,d),c);
      if(sent)k.arrow(pos,pt(u,l,8),2.4,c==="blue"?"ray":"sun");
      else k.rod(pt(x,y,6),pos,1.5,c);
    }
    if(sent){
      const px=a[0]+b[0]-2*x,py=a[1]+b[1]-2*y;
      const com=pt(x+px*(1-F)/2,y+py*(1-F)/2,8);
      const valid=(up?px===0&&py>0:py===0&&px>0)&&(a[0]-x)*(b[0]-x)+(a[1]-y)*(b[1]-y)===0;
      const color=F===1&&!valid?"laser":"glow";
      k.arrow(com,pt((a[0]+b[0])/2,(a[1]+b[1])/2,8),1.85,color);
      k.ball(com,4.5,color);
    }
  });

  solid("field-ballistic-pendulum",(k,{v,q,sent,t})=>{
    k.view(-19,17,[235,122,0],468);
    const [exit,m,n]=[[5,100,80],[10,100,80],[9,80,100]][v];
    const speed=[20*(15-exit)/m,20*exit/(n+20)];
    k.box([234,218,0],441,12,124,"dark");
    for(let i=0;i<2;i++){
      const x=68+217*i,c=i?"hot":"blue",h=5*speed[i]**2;
      const p=(a,z=0)=>[x+6*sqrt(max(0,a*(50-a))),179-6*a,z];
      const at=j=>p(j*1.25,35);
      k.stand(x,24,-46,212);k.rod([x,29,-46],[x,29,23],5,"steel");
      k.path(arc(48,u=>p(20*u,35)),1.7,"chrome");
      k.rod([x,212,35],at(0),2.8,"steel");
      k.rod([at(16)[0],212,35],at(16),2.8,"steel");
      for(let j=0;j<=16;j+=4)k.ball(at(j),2.75,"dark");
      k.hoop(p(q[i],35),9,2.5,c);
      const f=sent?clamp(t*2-i):0;
      let a=sent?h*f:q[i];
      if(f>0&&f<1){
        const times=[0];
        for(let j=0;j<64;j++)times.push(times[j]+1/sqrt(1-h/50*sin(PI*(j+.5)/128)**2));
        const elapsed=f*times[64],j=max(1,times.findIndex(w=>w>=elapsed));
        a=h*sin(PI*(j-1+(elapsed-times[j-1])/(times[j]-times[j-1]))/128)**2;
      }
      const [u,y]=p(a),w=(i?n:m)*.42;
      for(const z of [-15,15])k.rod([x,29,z],[u,y,z],1.3,"steel");
      for(const d of [-1,1]){
        k.box([u,y+d*11,0],w,10,32,"wood");
        k.box([u,y,12*d],w,12,8,c);
      }
      if(i&&(!sent||t>=.5))k.ball([u-w*.42,y,0],6,"steel");
      if(sent&&t*2-i>=1)k.ball(p(h,35),5,abs(h-q[i])<1e-7?"mint":"red");
      k.arrow([x-26-2.25*(i?exit:15),179,0],[x-26,179,0],2.25,i?"sun":"ray");
      const impulse=j=>[104+217*i+.5*(i?n+20:m)*sqrt(j/4),25,36];
      k.rod([104+217*i,25,36],[224+217*i,25,36],2.8,"steel");
      k.rod(impulse(0),impulse(q[i]/1.25),3.5,c);
      k.ball(impulse(q[i]/1.25),5,"chrome");
      rail(k,i,i?"埋まった直後の運動量":"通過直後の振り子の運動量",17,q[i]/1.25,impulse);
      rail(k,i,i?"捕捉側の目盛":"貫通側の目盛",17,q[i]/1.25,at);
    }
  });

  solid("field-work-energy",(k,{v,q,sent,t})=>{
    k.view(-18,18,[231,122,0],466);
    const [p,F]=q,drag=[3,2,4][v],s=sent?6*t:0;
    const X=x=>49+61*x,Y=f=>165-11*f;
    runway(k,22,437,177,38);
    k.box([231,212,5],429,7,143,"dark");
    glider(k,X(s),177,38,"mint");
    k.box([232,103,-54],406,175,8,"slate");
    for(let j=0;j<=6;j++)k.rod([X(j),Y(0),-48],[X(j),Y(12),-48],.9,"steel");
    for(let j=0;j<=6;j++)k.rod([X(0),Y(2*j),-48],[X(6),Y(2*j),-48],.85,"steel");
    k.box([232,200,-54],340,20,10,"slate");
    k.rod([X(0),Y(drag),-25],[X(6),Y(drag),-25],1.9,"laser");
    const h=i=>[X(1+.5*i),21,-34],w=i=>[X(p),Y(5+i),-25];
    k.rod(h(0),h(8),3,"chrome");k.box(h(p*2-2),22,17,16,"blue");
    k.rod(h(p*2-2),[X(p),Y(0),-34],2.5,"chrome");
    k.ball(w(F-5),8,"hot");
    const start=[X(0),Y(0),-25],end=[X(6),Y(0),-25];
    k.path([start,w(F-5),end],2.2,"sun");
    if(sent){
      const current=s<=p?F*s/p:F*(6-s)/(6-p),tip=[X(s),Y(current),-25];
      k.rod(start,s<=p?tip:w(F-5),2.7,"glow");
      if(s>p)k.rod(w(F-5),tip,2.7,"glow");
      k.rod(tip,[X(s),Y(0),-25],1.5,"chalk");
      k.rod([X(s),Y(0),-25],[X(s),Y(0),26],1.5,"chalk");
      k.arrow([X(s),138,38],[X(s)+current*4,138,38],2.15,"sun");
      k.arrow([X(s),138,38],[X(s)-drag*4,138,38],2.15,"laser");
      const switchAt=6-drag*(6-p)/F;
      if(s>=switchAt){
        k.rod([X(switchAt),Y(drag),-24],[X(switchAt),Y(0),-24],1.5,"glow");
        k.ball([X(switchAt),Y(drag),-24],5.3,abs(switchAt-[4.5,5.5,4.4][v])<1e-7?"glow":"laser");
      }
    }
    const crossing=i=>[X(6-drag*(5-i/2)/F),Y(drag),-24];
    const entered=[X(drag*p/F),Y(drag),-24];
    if(!sent){
      k.rod(entered,crossing(2*p-2),2.2,"mint");
      k.hoop(entered,6,1.7,"laser");
      k.hoop(crossing(2*p-2),6,1.7,"laser");
    }
    rail(k,0,"減速に切り替わる位置",9,p*2-2,crossing);
    rail(k,1,"最大力の棒",8,F-5,w);
  });

  solid("field-circular",(k,{v,q,sent,t})=>{
    k.view(-14,49,[236,136,8],445);
    const [a,b,dx,dy]=[[[6,4],[3,7],0,1],[[5,5],[3,3],-1,0],[[1,5],[7,5],0,-1]][v];
    const [x,y,r]=q,P=(i,j,h=0)=>[236+20*(i-4),157-h,20*(4-j)];
    k.box([236,165,0],339,17,335,"dark");
    k.box([236,157,0],289,3,289,"dark");
    for(let i=-3;i<=11;i++){
      k.rod(P(-3,i,2),P(11,i,2),i?.85:1.2,i?"slate":"steel");
      k.rod(P(i,-3,2),P(i,11,2),i?.85:1.2,i?"slate":"steel");
    }
    k.ball(P(...a,7),7.4,"ray");k.ball(P(...b,7),7.4,"sun");
    k.arrow(P(...a,8),P(a[0]+dx*2.2,a[1]+dy*2.2,8),3.2,"ray");
    const h=i=>P(i+1,-3.8,10),w=i=>P(-3.8,i+1,10),arm=i=>P(x+i+1,y,24);
    k.rod(h(0),h(6),3,"steel");k.rod(w(0),w(6),3,"steel");
    k.box(h(x-1),15,13,19,"blue");k.box(w(y-1),19,13,15,"hot");
    k.rod(P(x,y,2),P(x,y,30),3,"brass");k.rod(P(x,y,24),arm(3),2.5,"chrome");
    k.rod(arm(r-1),P(x+r,y,3),3,"mint");
    const fits=(a[0]-x)*dx+(a[1]-y)*dy===0&&[a,b].every(([u,w])=>hypot(x-u,y-w)===r);
    k.hoop(P(x,y,5),20*r,2.1,sent&&t===1?(fits?"glow":"laser"):"chalk",[0,1,0]);
    if(sent){
      const line=(p,u,g,c)=>{
        const reach=(s,d)=>d>0?(11-s)/d:d<0?(-3-s)/d:Infinity;
        const end=s=>{
          const d=s*g*min(reach(p[0],s*u[0]),reach(p[1],s*u[1]));
          return P(p[0]+d*u[0],p[1]+d*u[1],6);
        };
        k.rod(end(-1),end(1),1.5,c);
      };
      line(a,[-dy,dx],clamp(2*t),"ray");
      if(t>.5){
        k.rod(P(...a,4),P(...b,4),1.4,"chalk");
        line([(a[0]+b[0])/2,(a[1]+b[1])/2],[a[1]-b[1],b[0]-a[0]],clamp(2*t-1),"sun");
      }
    }
    rail(k,0,"中心の横軸",7,x-1,h);rail(k,1,"中心の縦軸",7,y-1,w);
    rail(k,2,"コンパスの開き",4,r-1,arm);
  });

  solid("field-banked-curve",(k,{v,q,sent,t})=>{
    k.view(-16,35,[234,149,4],505);
    const [r,s]=q,slope=-atan2(s,1),scale=1/sqrt(1+s*s);
    const offsets=[[0,0],[6,0],[0,6]][v],angle=1.25;
    k.baseplate(237,218,459,205);
    for(let j=0;j<2;j++){
      const x=19+224*j,u=j?12:6,radius=r+offsets[j],K=u*u/(10*radius);
      const need=(s-K)/(1+s*K),phase=sent?clamp(2*t-j):0;
      const arc0=-.68,alpha=arc0+phase*angle*u/radius;
      const point=(distance,y,theta=alpha,z=0)=>[x+distance*cos(theta)-z*sin(theta),y,distance*sin(theta)+z*cos(theta)];
      const location=(d,h=0,a=alpha,z=0)=>point(3.7*(r+d)-scale*s*h,144-3.7*s*d-scale*h,a,z);
      const car=(d,h,z=0)=>location(offsets[j]+scale*d/3.7,h,alpha,z);
      const c=j?"hot":"blue";
      const base=point(0,154,0);
      k.rod([x,216,0],base,5,"steel");
      k.rod([x,216,0],[x,208,0],13,"dark",9);k.ball(base,7,"brass");
      k.rod(base,location(0,-7,0),3,"chrome");
      for(const a of [-.67,0,.67]){
        const [X,y,Z]=location(3,-10,a);
        k.rod([X,215,Z],[X,y,Z],4.5,"steel");
        k.beam(location(-4,-8,a),location(10,-8,a),9,9,"dark");
      }
      // Short tangent panels and continuous guard strips form a conical road.
      for(let i=0;i<22;i++){
        const a=-.8+1.5*(i+.5)/22;
        k.box(location(3,-4,a),54/scale,8,(r+10.5)*3.7*.071,"slate",slope,-a);
      }
      for(const d of [-4,0,6,10]){
        const road=arc(31,w=>location(d,.8,-.8+1.5*w));
        k.path(road,d===offsets[j]?1.85:1.05,d===offsets[j]?c:d===0||d===6?"chrome":"chalk");
      }
      for(const z of [-8,8])for(const d of [-1,1])k.rod(car(5*d,4,z),car(9*d,4,z),4,"rubber");
      k.box(car(0,8),15,6,27,c,slope,-alpha);
      k.box(car(0,13),13,6,15,"smoke",slope,-alpha);
      k.box(car(0,17),12,3,14,c,slope,-alpha);
      if(sent&&phase>0){
        const color=abs(need)<=.2+1e-9?"glow":"laser";
        k.path(arc(16,w=>location(offsets[j],2,arc0+(alpha-arc0)*w)),2,color);
        k.arrow(car(0,27),car(37*Math.sign(need)*phase,27),2,color);
      }
      // Both stands share the same R. The right-hand section is a
      // separate grade gauge, with an actual vertical travel of 110 s.
      if(!j){
        const arm=i=>point(3.7*(12+2*i),149,.75);
        k.rod([x,149,0],arm(15),3.6,"chrome");
        k.rod([x,149,0],arm((r-12)/2),4.5,"blue");
        for(let n=0;n<16;n++)k.ball(arm(n),1.9,"brass");
        k.ball(arm((r-12)/2),9,"mint");
        rail(k,0,"内側の半径目盛",16,(r-12)/2,arm);
      }else{
        const dial=i=>[427,194-2.75*i,99];
        k.box([372,205,99],135,7,13,"dark");
        k.rod(dial(0),dial(20),3.4,"chrome");k.ball([317,194,99],5,"brass");
        k.beam([317,194,99],dial(round(40*s)),7,10,"blue");
        k.ball(dial(round(40*s)),7,"mint");
        rail(k,1,"外縁の高さ",21,40*s,dial);
      }
    }
  });

})(window.ProbeLab);
