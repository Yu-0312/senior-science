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
  function pulley(k,x,y,z,r,turn=0){
    for(const d of [-1,1])disc(k,x,y,z+5*d,r+2,2,"brass");
    disc(k,x,y,z,r-1.3,8,"slate");
    disc(k,x,y,z,r*.21,17,"chrome");
    for(let i=0;i<4;i++){
      const a=turn+i*PI/2;
      disc(k,x+r*.63*cos(a),y+r*.63*sin(a),z+6,2,1,"dark");
    }
  }

  solid("field-projectile",(k,{v,q,sent,t})=>{
    k.view(-11,10,[194,119,2],388);
    const [h,u]=q,[start,w,hole]=[[8,2,18],[15,-2,10],[4.5,.5,2]][v];
    const L=10.7,X=x=>99+L*x,Y=y=>218-L*y;
    const flight=sqrt(h/5),through=abs(h-5*(4/u)**2-hole)<=.50000001;
    const now=sent?t*(through?flight:min(flight,4/u)):0;
    const pt=s=>[X(u*s),Y(h-5*s*s),0];
    k.box([198,248,0],320,11,97,"dark");
    for(const z of [-19,19]){
      k.rod([71,240,z],[71,-8,z],3.6,"chrome");
      k.box([71,Y(h),z],21,26,12,"slate");
    }
    axle(k,73,Y(h),0,10,43,"blue");
    const caught=through&&abs((u-w)*flight-start)<=.25+1e-8;
    const color=sent&&t===1&&!caught?"laser":"glow";
    k.ball(pt(now),3.2,sent?color:"hot");
    if(sent&&now>0)k.path(arc(36,f=>pt(f*now)),1.65,color);
    const x=X(4),b=Y(hole);
    for(const z of [-30,30])k.box([x,115,z],7,210,13,"slate");
    for(const v of [-1,1]){
      const edge=b+v*L*.5,limit=v<0?10:218;
      k.box([x,(edge+limit)/2,0],1.5,abs(limit-edge),48,"steel");
      k.box([x,edge+v,0],2,2,48,"brass");
      // The aperture is measured at its centre plane. Project both limits
      // forward of the side rails so they stay visible at grazing angles.
      k.rod([x-5,edge,37],[x+5,edge,37],1.15,"sun");
    }
    for(const z of [-30,30])k.box([x,231,z],10,23,16,"slate");
    for(let i=0;i<13;i+=2)k.box([71,Y(5+1.25*i),23],8,1.7,2,"brass");
    k.rod([71,242,0],[71,238,0],21,"slate");
    const c=X(start+w*now);
    k.box([c,226.5,0],9,13,27,sent?"hot":"blue");
    k.box([c,219,0],.5*L,2,27,"glow");
    for(const d of [-3.65,3.65])k.box([c+d,219,0],1.9,4,26,"slate");
    for(const z of [-12,12])disc(k,c,237,z,5.5,5,"rubber");
    if(!sent)k.arrow([c,204,19],[c+16*w,204,19],1.65,"ray");
    const speed=i=>[55-8*i,Y(h),0];
    axle(k,34,Y(h),0,3,46,"steel");
    k.box(speed(u-3),7,19,22,"brass");
    rail(k,0,"投入口の高さ",13,(h-5)/1.25,i=>[71,Y(5+1.25*i),24]);
    rail(k,1,"初速のつまみ",6,u-3,speed);
  });

  solid("field-motion-sensor",(k,{v,q,sent,t})=>{
    k.view(21,22,[238,146,7],471);
    const [ms,d]=q,speed=[-34,68,-68][v]/1000,now=sent?20*t:0;
    const X=x=>150+55*x,H=h=>[165+20*h,176,72];
    k.box([232,194,14],442,18,168,"dark");
    runway(k,24,443,154,-8);
    const sensor=X(now*speed);
    k.box([sensor-20,133,-8],34,35,54,"blue");
    axle(k,sensor-10,112,-8,19,20,"steel");
    axle(k,sensor,112,-8,14,2,"dark");
    for(const r of [6,11])k.hoop([sensor+1,112,-8],r,1,"chrome",[1,0,0]);
    const wall=i=>[X(1.7+i*.34),72,24],b=X(d);
    k.box([b+6,108,-8],12,112,71,"slate");
    k.box([b,108,-8],3,101,65,"brass");k.box([b,164,-8],29,23,83,"slate");
    k.rod(H(0),H(10),3.5,"chrome");
    for(let i=0;i<=10;i++)k.box([165+20*i,184,85],1.6,2,i%5?6:13,"ceramic");
    k.box(H(ms-5),13,16,26,"hot");
    if(sent){
      const bounce=d/.34,arrival=2*d/(.34+speed),stop=min(arrival,now);
      const p=X(stop<=bounce ? .34*stop : 2*d-.34*stop),c=stop<bounce?"glow":"chalk";
      if(stop<=bounce)k.rod([150,112,-8],[p,112,-8],1.8,"glow");
      else k.rod([b,112,-8],[p,112,-8],1.8,"chalk");
      if(now<=arrival)k.hoop([p,112,-8],14,1.8,c,[1,0,0]);
      if(now>=arrival-1e-8)k.ball([sensor-23,101,-8],5,abs(arrival-20)<1e-8?"glow":"laser");
      k.rod([165,177,45],[165+20*clamp((now-5)/10)*10,177,45],2.05,"ray");
      if(now>=bounce-1e-8)k.ball([165+20*(bounce-5),174,56],4.5,abs(ms-bounce)<1e-8?"glow":"laser");
    }
    rail(k,0,"反射時刻",11,ms-5,H);
    rail(k,1,"反射板の位置",11,(d-1.7)/.34,wall);
  });

  solid("field-chase-and-meet",(k,{v,q,sent,t})=>{
    k.view(-12,45,[229,135,13],482);
    const [u,w,lead]=[[5,-5,40],[10,5,20],[-5,10,15]][v],[z,end]=q;
    const now=sent?end*t:0,first=(u>w?lead:60-lead)/abs(u-w),step=60/abs(u-w);
    const pt=(n,r,h=0)=>[151+r*sin(PI*n/30),152-h,-r*cos(PI*n/30)];
    k.rod([151,179,0],[151,152,0],139,"slate");
    k.rod([151,152,0],[151,150,0],69,"dark");
    for(const r of [72,95,119])k.hoop([151,152,0],r,1.6,"steel",[0,1,0]);
    const station=i=>pt(5*i,130,19);
    for(let i=0;i<12;i++)k.rod(pt(5*i,121,1),pt(5*i,134,1),1.8,"chalk");
    for(const [n,r,c,s]of [[u*now,83,"mint",u],[lead+w*now,107,"blue",w]]){
      const a=PI*n/30,dir=Math.sign(s),f=sin(2*PI*now*abs(s)/3);
      const P=(d,h,v=0)=>{
        const [x,y,z]=pt(n,r+v,h);
        return [x+d*dir*cos(a),y,z+d*dir*sin(a)];
      };
      k.arrow(P(7,3),P(24,3),1.7,c==="blue"?"ray":"glow");
      k.rod(P(0,12),P(1.5,22),4,c,5);k.ball(P(2.5,27),4.8,"ceramic");
      for(const j of [-1,1]){
        const kx=7*j*f;
        k.rod(P(0,12,j*2),P(kx,2,j*2),2.1,"dark");
        k.rod(P(1,20,j*3),P(-kx*.9,14,j*5),1.65,c);
        k.ball(P(kx+1,2,j*2),3,"chalk",1.6,2);
      }
    }
    for(let d=first;d<now+1e-7;d+=step)k.rod(pt(u*d,73,2),pt(u*d,119,2),2,"sun");
    k.rod(pt(z,130),station(z/5),2.5,"steel");
    k.box(station(z/5),16,12,13,"hot",0,-z*PI/30);
    k.rod(station(z/5),pt(z,118,19),3,"dark");
    const hand=i=>[382+49*sin(PI*(i+1)/9),133-49*cos(PI*(i+1)/9),19];
    k.box([382,185,0],95,29,64,"slate");disc(k,382,133,0,67,23,"dark");
    for(let i=0;i<18;i++)k.ball(hand(i),(i+1)%3?2.4:3.7,"steel");
    k.rod([382,133,18],hand(sent?now-1:end-1),2.2,"ray");
    k.ball(hand(end-1),5.8,"hot");disc(k,382,133,16,6,12,"steel");
    rail(k,0,"撮影位置",12,z/5,station);rail(k,1,"シャッター時刻",18,end-1,hand);
  });

  solid("field-inertia",(k,{v,q,sent,t})=>{
    k.view(20,19,[235,130,3],482);
    const [l,u]=q,[a,b,goal]=[[2,2,.5],[4,2,.375],[3,1,1.5]][v];
    const D=u*u-2*a*l,off=D>1e-8,h=off?2*l/(u+sqrt(D)):u/a;
    const time=sent?t*(h+(off?a*h/b:.15/u)):0,f=min(h,time),g=max(0,time-h);
    const x=177+104*(a*f*(f/2+g)-(off?b*g*g/2:0));
    const edge=min(349,177+104*(u*time-l));
    k.box([186,148,0],328,22,137,"wood");
    for(const x of [37,324])for(const z of [-54,54])k.box([x,184,z],17,52,17,"dark");
    if(edge<349){
      k.box([(edge+349)/2,134,0],349-edge,6,104,"blue");
      k.rod([edge,132,-52],[edge,132,52],1.7,"chrome");
    }
    const mark=i=>[177-13*(i+1),136,65],dial=i=>[411+32*cos((i+3)*PI/4),145+32*sin((i+3)*PI/4),63];
    k.box(mark(8*l-1),9,14,10,"blue");
    k.box([177+104*goal,148,68],7,26,4,"hot");
    for(const z of [-58,58]){
      k.beam([337,151,z],[411,151,z],13,7,"dark");
      k.box([409,178,z],14,64,8,"slate");
    }
    k.box([363,134,0],30,5,95,"blue");
    for(let j=0;j<10;j++)k.box([177-13*(j+1),145,69],1.4,8,2,"brass");
    disc(k,411,145,0,43,113,"slate");disc(k,411,145,58,41,5,"dark");
    if(sent)for(let i=0;i<4;i++){
      const a=u*time*104/43+i*PI/2;
      k.rod([411+43*cos(a),145+43*sin(a),-52],[411+43*cos(a),145+43*sin(a),52],1.35,i?"steel":"glow");
    }
    for(let i=0;i<6;i++)k.ball(dial(i),3,"chrome");
    k.rod([411,145,63],dial(2*u-1),2.7,"hot");k.ball(dial(2*u-1),6,"hot");
    if(x<338){
      const y=off&&g>0?137:131;
      k.lathe([x,y,0],[[0,0],[13,0],[14,4],[25,8],[30,13],[29,15],[23,10],[12,6],[0,6]],"ceramic");
      k.hoop([x,y-13,0],29,1.2,"brass",[0,1,0]);
      if(sent)k.arrow([x,y-22,0],[x+22*(a*f-(off?b*g:0)),y-22,0],2.1,!off&&time>=h?"laser":"glow");
    }else k.arrow([294,105,0],[348,105,0],3,"red");
    rail(k,0,"布の開始端",10,8*l-1,mark);rail(k,1,"巻き取り速度",6,2*u-1,dial);
  });

  solid("field-friction",(k,{v,q,sent,t})=>{
    k.view(19,14,[237,112,0],468);
    k.box([235,202,0],419,17,142,"dark");
    k.box([235,173,29],398,40,66,"wood");
    const pushes=[[4,6,2],[6,1,-2],[-7,2,5]][v];
    let velocity=0,distance=0;
    for(let i=0;i<3;i++){
      const p=pushes[i],x=106+130*i;
      const friction=u=>abs(u)<1e-7&&abs(p)<=5?-p:-3*Math.sign(u||p);
      const a=p+friction(velocity),b=p+friction(0);
      const stop=velocity*a<0?-velocity/a:Infinity;
      const f=sent?clamp(3*t-i):0,u=min(f,stop),g=f-u;
      const at=h=>h<stop?velocity+a*h:b*(h-stop);
      // Integrate only to rest if static friction can hold the next push.
      distance+=velocity*u+.5*a*u*u+.5*b*g*g;
      const mark=j=>[x-17,65-9*(j-5),-6];
      k.box([x,95,-29],99,197,16,"slate");
      k.box([x,65,-19],74,118,5,"dark");
      k.rod(mark(0),mark(10),2.7,"chrome");
      for(let j=0;j<11;j++)k.box([x+2,65-9*(j-5),-14],j===5?21:10,1.5,4,"steel");
      k.box(mark(q[i]+5),26,11,9,"mint");
      if(f>=.5){
        const value=friction(at(.5)),y=65-9*value;
        k.rod([x-4,y,-8],[x+21,y,-8],1.5,"ray");
        k.ball([x+21,y,-8],5.6,"chalk");
      }
      if(sent&&t*3>=i&&t*3<i+1){
        const x=224+38*distance,force=friction(at(f));
        k.arrow([x,114,32],[x+10*p,114,32],2.4,"sun");
        k.arrow([x,148,58],[x+10*force,148,58],2.4,"ray");
      }
      velocity=at(1);
      rail(k,i,["0.5秒の針","1.5秒の針","2.5秒の針"][i],11,q[i]+5,mark);
    }
    const x=224+38*distance;
    k.box([x,137,29],47,32,38,"steel");
    k.box([x,137,29],36,33,39,"wood");
  });

  solid("field-atwood",(k,{v,q,sent,t})=>{
    k.view(21,12,[239,117,0],394);
    const [l,r,p]=[[3,1,5],[2,1,2],[3,2,2]][v],[h,d]=q;
    const a=10*(r+p-l)/(l+r+p),b=10*(l-r)/(l+r);
    const f=sent?clamp(2*t):0,g=sent?clamp(2*t-1):0;
    const travel=57*h*(f*f+a*g*(2-g)/b),left=182-travel,right=67+travel,pack=67+57*h*f*f;
    k.box([240,222,0],341,14,112,"dark");
    k.stand(220,35,-28,215);k.rod([220,35,-28],[220,35,0],5,"steel");
    pulley(k,220,35,0,29,travel/29);
    k.path([[191,left,0],...arc(30,u=>[220-29*cos(u*PI),35-29*sin(u*PI),0]),[249,right-9,0]],1.9,"ceramic");
    for(const [x,y,n] of [[191,left,l],[249,right-9,r]]){
      for(let j=0;j<n;j++)k.rod([x,y+j*9,0],[x,y+j*9+8,0],14,"steel");
      k.rod([x,y-1,0],[x,y+9*n,0],4,"brass");
    }
    k.box([305,pack,0],45,27,38,"hot");
    for(const x of [291,319])k.box([x,pack,0],4,28,39,"brass");
    if(g===0)k.rod([249,right,0],[285,pack,0],2.9,"steel");
    const mark=i=>[99,182-57*(.4+.1*i),0],fork=i=>[375,81+57*(.3+.1*i),0];
    for(const x of [99,375])k.stand(x,47,0,215);
    const at=mark(10*d-4),level=fork(10*h-3);
    k.box(at,22,16,19,"mint");k.rod(at,[173,at[1],0],2.4,"mint");
    k.rod([173,at[1],0],[191,at[1],0],1.55,"glow");
    k.box(level,19,16,44,"blue");
    for(const z of [-13,13])k.box([324,level[1]+1,z],99,3,10,"blue");
    rail(k,0,"荷下ろし台",10,10*h-3,i=>[375,fork(i)[1],22]);rail(k,1,"左のセンサー",19,10*d-4,mark);
  });

  solid("field-collision",(k,{v,q,sent,t})=>{
    k.view(-18,23,[229,138,11],475);
    const [a,b]=q,mid=5*(1+a),v2=5+50/mid;
    const time=sent?t*(v2+3):0,after=max(0,time-v2);
    const speed=[10-mid,mid*(1-b)/2,mid*(1+b)/2];
    const positions=sent?[64+10*min(5,time)+speed[0]*max(0,time-5),200+mid*max(0,min(time,v2)-5)+speed[1]*after,336+speed[2]*after]:[80,240,400];
    const pad=(x,y,z,e)=>{
      k.box([x,y,z],26,25,33,"dark");
      for(let j=0;j<round(5*e);j++)k.box([x+4.5*j-9,y,z],2,23,34,"brass");
    };
    runway(k,26,447,133,-11);
    k.box([236,169,17],424,10,152,"dark");
    for(let i=0;i<3;i++){
      const x=positions[i],s=i?i===2?time>=v2?speed[2]:0:time<5?0:time<v2?mid:speed[1]:time<5?10:speed[0];
      k.box([x,111,-11],60,25,36,i?"blue":"mint");
      for(const d of [-18,18])disc(k,x+d,125,-11,8,45,"dark");
      if(i){
        const u=sent?x-43:x-80;
        pad(u,111,-11,q[i-1]);
        if(!sent){
          k.rod([u,164,-42],[u,111,-42],3,"steel");
          k.rod([u,111,-42],[u,111,-25],3,"chrome");
        }
      }
      if(s)k.arrow([x-25,84,-11],[x-25+5*s,84,-11],2.4,"sun");
    }
    for(let i=0;i<2;i++){
      const p=j=>[62+193*i+35*j,151,63];
      for(let j=0;j<5;j++)pad(...p(j),(j+1)/5);
      const j=5*q[i]-1;
      k.box([p(j)[0],152,82],25,6,4,i?"ray":"glow");
      rail(k,i,i?"乙丙の緩衝材":"甲乙の緩衝材",5,j,m=>[p(m)[0],152,84]);
    }
  });

  solid("field-center-of-mass",(k,{v,q,sent,t})=>{
    k.view(26,12,[225,117,21],456);
    const [x,y,m]=q,holes=[[[-3,2,1],[-1,0,1]],[[2,2,2],[-1,2,1]],[[2,-1,2],[-1,1,1]]][v];
    const X=i=>199+29*i,Y=i=>115-29*i,r=a=>7*sqrt(a);
    const blocked=holes.some(([u,w])=>u===x&&w===y),punched=sent&&!blocked&&t>=.75;
    const cut=punched?[...holes,q]:holes;
    k.box([240,229,16],420,15,153,"dark");
    // The cut-outs are actual through holes. Build each affected column
    // between successive semicircular arcs, including two holes at one x.
    const rect=(l,u,h,d)=>k.prism([[l,h],[u,h],[u,d],[l,d]],0,8,"steel");
    const curve=([a,b,c],s)=>arc(18,t=>[X(a)-r(c)*cos(t*PI),Y(b)+s*r(c)*sin(t*PI)]);
    for(let i=-4;i<=4;i++){
      const L=X(i)-14.5,R=X(i)+14.5;
      const rows=cut.filter(z=>z[0]===i).sort((a,b)=>b[1]-a[1]);
      if(!rows.length){rect(L,R,28,202);continue;}
      let edge=[[L,28],[R,28]];
      for(const row of rows){
        const y=Y(row[1]);
        k.prism([...edge,[R,y],...curve(row,-1).reverse(),[L,y]],0,8,"steel");
        edge=[[L,y],...curve(row,1),[R,y]];
      }
      k.prism([...edge,[R,202],[L,202]],0,8,"steel");
    }
    for(const a of [-1,1]){
      rect(X(4.75*a)-7.25,X(4.75*a)+7.25,28,202);
      k.box([X(5*a),124,0],10,196,19,"slate");
    }
    // Interrupt the measurement grid at the actual holes, not at the
    // candidate punch. Axes pass through the centre of the intact plate.
    for(const vertical of [true,false]){
      const maxIndex=vertical?4:2;
      for(let j=-maxIndex;j<=maxIndex;j++){
        const p=a=>vertical?[X(j),a,4.3]:[a,Y(j),4.3];
        const gaps=cut.filter(q=>q[vertical?0:1]===j).map(([x,y,m])=>[vertical?Y(y):X(x),r(m)+1]).sort((a,b)=>a[0]-b[0]);
        let start=vertical?28:X(-5);
        for(const [c,d]of [...gaps,[vertical?202:X(5),0]]){
          if(c-d>start)k.rod(p(start),p(c-d),j?.73:1.25,j?"slate":"dark");
          start=c+d;
        }
      }
    }
    for(const [a,b,c] of cut)k.hoop([X(a),Y(b),4],r(c)+1,1.2,"dark");
    const px=i=>[X(i-4),18,24],py=i=>[44,Y(i-2),24],head=i=>[394,57+56*i,14];
    for(const i of [-1,1]){
      k.rod([X(4*i),18,24],[X(4.9*i),33,0],2.6,"slate");
      k.rod([44,Y(2*i),24],[54,Y(2*i),0],2.6,"slate");
    }
    for(let i=-4;i<=4;i++)k.rod([X(i),28,5],[X(i),37,5],1,"dark");
    for(let i=-2;i<=2;i++)k.rod([54,Y(i),5],[63,Y(i),5],1,"dark");
    for(const [j,p,n]of [[0,px,9],[1,py,5]]){
      k.rod(p(0),p(n-1),3,"chrome");
      k.box(p(q[j]+(j?2:4)),17,16,11,"blue");
      rail(k,j,j?"パンチの縦位置":"パンチの横位置",n,q[j]+(j?2:4),p);
    }
    k.box([394,132,-6],54,179,13,"slate");
    for(let j=0;j<3;j++){
      disc(k,394,57+56*j,7,r(j+1)+5,15,"dark");
      k.hoop(head(j),r(j+1),2.7,j===m-1?"mint":"steel");
    }
    rail(k,2,"円形の抜き型",3,m-1,head);
    k.hoop([X(x),Y(y),6],r(m),2.15,blocked?"laser":"glow");
    if(punched)disc(k,X(x),Y(y),-8-129*(t-.75),r(m)-.1,8,"steel");
    if(sent){
      let h=199,u=115;
      for(const [j,[x,y,m]]of (blocked?holes:[...holes,q]).entries()){
        const f=clamp(j<2?4*t-j:2*t-1),a=h-7*x*m*f,b=u+7*y*m*f;
        k.arrow([h,u,17],[a,b,17],2,j===2?"glow":"ray");
        h=a;u=b;
      }
      k.ball([h,u,17],5,"sun");
    }
  });

  solid("field-work-power",(k,{v,q,sent,t})=>{
    k.view(13,46,[239,149,2],450);
    const u=[2,-3,1][v];
    k.box([240,169,0],420,46,243,"water");
    k.box([240,187,0],420,16,311,"dark");
    for(const d of [-1,1])axle(k,240,147,14*d,9,69,"dark");
    k.box([240,133,0],70,14,47,"wood");
    k.rod([240,126,0],[240,109,0],6,"brass");
    k.arrow([240,96,0],[240+30*u,96,0],2.8,"ray");
    for(const i of [0,1]){
      const s=i?1:-1,c=i?"mint":"hot",post=j=>[240+37*(j-4),111,111*s];
      k.box([240,155,133*s],420,58,50,"slate");
      k.rod(post(0),post(8),2.5,"chrome");
      for(let j=0;j<9;j++)k.rod([post(j)[0],126,111*s],post(j),2,"steel");
      const b=post(q[i]+4);
      k.rod([b[0],127,b[2]],b,8,c);
      k.rod(b,[240,111,0],2.25,c);
      if(sent&&2*t>i){
        // Draw each tension vector at a common scale, then project onto velocity.
        const f=clamp(2*t-i),L=77/hypot(3,q[i]),x=240+L*q[i],stroke=i?"glow":"sun";
        k.arrow([240,105,0],[x,105,3*s*L],2.35,"chalk");
        k.rod([240,105,0],[240,105,3*s*L],1.4,"steel");
        if(x===240)k.ball([240,105,3*s*L],4,stroke);
        else k.arrow([240,105,3*s*L],[240+(x-240)*f,105,3*s*L],2.3,stroke);
      }
      rail(k,i,i?"手前のもやい柱":"対岸のもやい柱",9,q[i]+4,post);
    }
  });

  solid("field-work-angle",(k,{v,q,sent,t})=>{
    k.view(-16,51,[230,134,2],389);
    const [l,r]=q,[a,b]=[[1,2],[-1,2],[-1,-1]][v];
    const P=(x,y,h=0)=>[230+30*x,150-h,-30*y];
    k.box([230,166,0],348,31,344,"dark");
    for(let i=-4;i<=4;i++){
      k.rod(P(-4,i),P(4,i),i ? .9 : 1.8,i?"slate":"steel");
      k.rod(P(i,-4),P(i,4),i ? .9 : 1.8,i?"slate":"steel");
    }
    for(const i of [0,1]){
      const x=i?4:-4,p=j=>P(x,j-4,9);
      k.rod(p(0),p(8),3,"blue");k.box(p(q[i]+4),18,17,15,"mint");
      rail(k,i,i?"右端の縦位置":"左端の縦位置",9,q[i]+4,p);
    }
    k.rod(P(-4,l,10),P(4,r,10),2.6,"mint");
    k.ball(P(0,0,5),6,"ceramic");k.arrow(P(0,0,13),P(a,b,13),2.8,"hot");
    if(sent){
      const x=8*t-4,y=l+(r-l)*t;
      const u=(a*x+b*y)/(a*a+b*b),point=P(x,y,13),foot=P(a*u,b*u,13);
      k.rod(P(0,0,13),point,1.6,"chalk");k.ball(point,6,"brass");
      k.rod(point,foot,1.55,"sun");
      k.rod(P(0,0,9),P(a*u,b*u,9),2.6,"ray");
      k.ball(foot,4,"sun");
    }
  });

  solid("field-angular-momentum",(k,{v,q,sent,t})=>{
    k.view(33,22,[238,130,15],484);
    const [a,b]=q,w=(2*a+b)/3,f=sent?clamp(t/.75):0;
    k.box([237,211,21],407,14,233,"dark");
    for(const x of [66,407]){
      k.box([x,158,-16],22,92,59,"slate");
      axle(k,x,112,-16,30,24,"steel");axle(k,x,112,-16,19,29,"dark");
    }
    for(let j=0;j<2;j++){
      const u=q[j],s=j?1:-1,c=j?"hot":"mint",x=237+92*s;
      // Driven halves rotate independently until the coaxial clutch locks.
      const angle=.75*f*(u+.5*(w-u)*f)+(sent?max(0,t-.75)*w:0);
      const p=(r,h)=>[x,112+r*sin(h),-16-r*cos(h)];
      axle(k,237+s*99,112,-16,10,190,"chrome");
      axle(k,x,112,-16,20,j?20:40,c);
      for(const d of j?[0]:[-6,6])k.hoop([x+d,112,-16],67,7,c,[1,0,0]);
      for(let i=0;i<6;i++){
        const h=turn*i/6-.28*u-1.6*angle;
        k.rod(p(18,h),p(64,h),4.5,i?"steel":"chalk");
        if(!i)k.ball(p(59,h),6.8,"chalk");
      }
      axle(k,237+s*(sent?7:13),112,-16,39,14,"copper");
      axle(k,237+s*20,112,-16,29,5,"steel");
      const stop=i=>[x-17*(i-4),186,98];
      k.box([x,198,98],163,12,43,"slate");
      k.rod(stop(0),stop(8),3,"steel");
      for(let i=0;i<9;i++)k.box([x-17*(i-4),191,111],1.8,2,i===4?12:6,"chalk");
      k.box(stop(u+4),15,13,23,c);
      rail(k,j,j?"薄い輪の初速":"厚い輪の初速",9,u+4,stop);
    }
  });

  solid("field-cavendish-balance",(k,{v,q,sent,t})=>{
    k.view(22,36,[230,147,-5],443);
    const [x,y]=q,[m,n]=[[25,15],[25,20],[16,25]][v],r=25*m*y/(n*hypot(x,y)**3);
    const at=(i,j,h=0)=>[264+24*i,142-h,-24*j];
    k.box([230,193,-5],401,16,327,"dark");
    for(let i=-5;i<=5;i++)k.rod(at(i,0,-42),at(i,5,-42),.8,"slate");
    for(let i=0;i<=5;i++)k.rod(at(-5,i,-42),at(5,i,-42),.8,"slate");
    k.stand(82,31,-74,185);
    k.rod([82,32,-74],[82,32,0],4,"chrome");
    k.rod([82,33,0],[82,142,0],1.45,"brass");
    k.rod([82,142,0],at(0,0),3,"steel");
    k.ball([82,142,0],11,"dark");k.ball(at(0,0),6,"ceramic");
    for(const [i,j,a,c]of [[x,y,m,"hot"],[0,-5,n,"blue"]]){
      k.rod(at(i,j,-43),at(i,j),3.4,"chrome");
      k.rod(at(i,j,-43),at(i,j,-38),13,"slate");
      k.ball(at(i,j),14*Math.cbrt(a/25),c);
      k.rod(at(0,0),at(i,j),1.65,c);
    }
    const h=j=>at(j-5,6,30),w=j=>at(6,j+1,-39);
    for(const i of [0,10])k.rod(h(i),at(i-5,6,-43),3,"slate");
    for(const [i,p,n] of [[0,h,11],[1,w,5]]){
      k.rod(p(0),p(n-1),3.1,"chrome");k.box(p(i?y-1:x+5),19,13,16,"hot");
      rail(k,i,i?"球の縦位置":"球の横位置",n,i?y-1:x+5,p);
    }
    if(sent){
      const f=clamp(2*t),d=65*clamp(2*t-1)/max(1,r);
      k.rod(at(x,y),at(x*(1-f),y),1.4,"chalk");
      k.rod(at(0,0),at(0,y*f),1.7,"glow");
      k.arrow(at(0,0,14),at(0,d*r/24,14),2.6,"sun");
      k.arrow(at(0,0,14),at(0,-d/24,14),2.6,"ray");
    }
  });

  solid("field-reaction-time",(k,{v,q,sent,t})=>{
    k.view(12,29,[226,127,0],478);
    const [when,d]=q,[a,b,lag]=[[2,4,1],[3,4,1.5],[4,6,.5]][v];
    const nearest=min(lag+12/b,lag*b/(b-a));
    const run=(t,r,h)=>{
      const s=max(0,min(t-h,12/r));
      return 12*min(t,h)+12*s-r*s*s/2;
    };
    const gain=t=>run(t,b,lag)-run(t,a,0);
    let now=sent?5*t:0;
    if(sent&&gain(min(now,nearest))>=d){
      let lo=0,hi=nearest;
      for(let i=0;i<28;i++){
        const m=(lo+hi)/2;
        if(gain(m)<d)lo=m;else hi=m;
      }
      now=hi;
    }
    const gap=max(0,d-gain(now)),rear=334-14*gap;
    k.box([232,167,0],443,24,174,"dark");
    k.box([232,153,0],443,5,73,"slate");
    for(let j=-1;j<=12;j++){
      const x=18+j*42-(14*run(now,a,0))%42;
      if(x>=23&&x<=438)k.box([x,150,-29],22,1.5,3,"chalk");
    }
    for(const [x,c,r,h]of [[rear,"mint",b,lag],[392,"hot",a,0]]){
      k.box([x,129,0],58,20,37,c);k.box([x-3,111,0],31,16,32,"smoke");
      k.box([x-4,102,0],28,4,33,c);
      for(const s of [-18,18])disc(k,x+s,141,0,9,43,"rubber");
      for(const z of [-11,11])k.box([x-29,128,z],2,6,7,sent&&now>=h?"laser":"red");
      if(sent)k.arrow([x-20,91,0],[x-20+4*max(0,12-r*max(0,now-h)),91,0],2.3,c==="mint"?"glow":"sun");
    }
    k.rod([rear+29,126,0],[363,126,0],1.65,"ray");
    const time=i=>[51+36*i,144,63],start=i=>[334-14*(1+.5*i),88,-67];
    for(const i of [0,1]){
      const p=i?start:time,j=i?2*d-2:2*when;
      k.rod(p(0),p(i?26:10),3.8,"steel");
      for(const h of [0,i?26:10]){
        const [x,y,z]=p(h);
        k.rod([x,155,z],[x,y,z],3.5,"steel");
      }
      for(let h=0;h<=(i?26:10);h++){
        const [x,y,z]=p(h);
        k.rod([x,y-3,z],[x,y-(h%2?6:10),z],1.15,h%2?"steel":"chalk");
      }
      k.box(p(j),15,16,25,i?"mint":"brass");
      rail(k,i,i?"初めの間隔":"最接近の時刻",i?27:11,j,p);
    }
    if(sent)k.ball([time(now*2)[0],138,75],5.4,gap<1e-6?"laser":"glow");
  });

  solid("field-table-hanger",(k,{v,q,sent,t})=>{
    k.view(-22,22,[226,135,0],425);
    const h=[.9,.6,1.2][v],[x,y]=q;
    const motion=(x,y,f)=>{
      const pieces=[];
      let s=0,u=0,t=0;
      const span=(z,a)=>{
        if(z<=s)return;
        const w=sqrt(max(0,u*u+2*a*(z-s))),dt=2*(z-s)/(w+u);
        pieces.push({s,u,a,t,dt});
        t+=dt;s=z;u=w;
      };
      const valid=x<y;
      if(valid){span(min(h,x),10/3);span(min(h,y),0);}
      span(h,10/3);
      const release=t;
      if(valid&&y>h){
        span(x,0);
        span(min(y,max(x,h)+u*u/10),-5);
      }
      if(u>1e-6)span(1.8,0);
      const now=f<.5?2*f*release:release+(2*f-1)*(t-release);
      const seg=pieces.find(z=>now<=z.t+z.dt+1e-8)||pieces.at(-1);
      const dt=max(0,min(now-seg.t,seg.dt));
      return seg.s+seg.u*dt+.5*seg.a*dt*dt;
    };
    const s=sent?motion(x,y,t):0,X=z=>72+123*z;
    const cart=X(s),drop=123*min(h,s),z=0;
    k.box([225,279,0],393,13,125,"dark");
    for(const p of [66,314]){
      k.box([p,169,0],19,183,78,"slate");
      k.box([p,266,0],29,14,86,"steel");
    }
    k.box([183,76,0],302,15,98,"steel");
    if(x<y)k.box([(X(x)+X(y))/2,68,0],X(y)-X(x),2,84,"mint");
    const mark=i=>[X((i+1)/10),75,51],tail=i=>[X((i+2)/10),36,-47];
    for(let i=0;i<18;i++){
      const [p]=mark(i);
      k.box([p,75,49],1.6,8,2,"slate");
    }
    for(const j of [0,16])k.rod(tail(j),[tail(j)[0],70,-47],2.9,"slate");
    k.rod(tail(0),tail(16),2.5,"chrome");
    const stop=tail(10*y-2);
    k.rod(stop,[stop[0],69,-47],1.95,"glow");
    k.box(mark(10*x-1),11,16,8,"mint");k.box(stop,12,12,11,"mint");
    glider(k,cart,67,z,"blue");
    k.rod([317,73,-23],[347,66,-23],6,"slate");k.rod([347,66,-23],[347,66,z],5,"chrome");
    pulley(k,347,66,z,16,123*min(h,s)/16);
    const seat=114+123*h;
    k.box([364,seat+3,0],42,6,51,"brass");k.rod([364,seat+6,0],[364,272,0],6,"slate");
    if(!sent||t<=.5)k.path([[cart+19,50,z],...arc(15,u=>[347+16*sin(u*PI/2),66-16*cos(u*PI/2),z]),[363,86+drop,z]],1.85,"ceramic");
    k.box([X(h),75,51],3,11,4,"sun");
    k.rod([363,86+drop,z],[363,114+drop,z],15,"hot");
    rail(k,0,"帯の始点",15,x*10-1,mark);rail(k,1,"帯の終点",17,y*10-2,tail);
  });

  solid("field-wall-friction",(k,{v,q,sent,t})=>{
    k.view(16,14,[249,121,3],429);
    const [w,mu]=[[12,.25],[18,.375],[10,.5]][v],[a,b]=q;
    const pin=(f,d=0,z=0)=>[316-3.2*f+.6*d,50+2.4*f+.8*d,z];
    k.box([245,223,0],399,14,111,"dark");
    k.box([374,116,0],20,200,99,"slate");
    k.box([340,50,0],48,47,48,"blue");
    k.box([364,50,0],2,46,48,"ceramic");
    k.rod(pin(0),pin(63),9,"chrome");disc(k,316,50,0,9,54,"brass");
    k.box([112,211,0],51,13,65,"steel");
    for(let j=0;j<12;j++)k.rod(pin(5+5*j,-7,9),pin(5+5*j,7,9),1.3,"dark");
    for(const i of [0,1]){
      const h=i?13:-13,c=i?"hot":"mint",p=j=>pin(5+j*5,h,11);
      k.rod(p(0),p(11),2.1,"slate");
      k.box(p(q[i]/5-1),11,16,20,c,-atan2(3,4));
      rail(k,i,i?"上限リング":"下限リング",12,q[i]/5-1,p);
      const x=i?443:412;
      k.box([x,114,3],23,204,14,"slate");
      if(!sent||t<i/2)continue;
      const effort=i?a+(b-a)*(2*t-1):a*clamp(2*t),f=w-.6*effort,n=.8*effort*mu;
      k.rod([x,113-3*n,12],[x,113+3*n,12],4,"steel");
      for(const p of [-1,0,1])k.rod([x-9,113+3*n*p,14],[x+9,113+3*n*p,14],1.3,"chalk");
      k.arrow([x,113,18],[x,113-3*f,18],2.5,i?"sun":"glow");
      k.ball(pin(effort,0,13),4,c);
    }
    k.arrow([339,76,4],[339,76+w*4,4],2.6,"brass");
  });

  solid("field-truss-bridge",(k,{v,q,sent,t})=>{
    k.view(-26,23,[235,122,0],484);
    const cases=[[[2,4],[4,6]],[[2,6],[4,6]],[[2,4],[2,6]]][v];
    const X=x=>44+48*x,f=sent?clamp(2*t):0,positions=cases[0].map((x,i)=>x+f*(cases[1][i]-x));
    const force=([a,b],x)=>((16-a-b)*x*.5-4*max(x-a,0)-4*max(x-b,0))/2;
    const envelope=sent&&t>=.85;
    for(const x of [44,428]){
      k.box([x,210,0],52,16,145,"dark");
      k.prism([[x-22,202],[x,172],[x+22,202]],0,120,"steel");
    }
    k.box([236,177,0],403,12,88,"slate");
    for(const z of [-50,50]){
      k.beam([44,177,z],[428,177,z],12,11,"steel");
      k.beam([126,81,z],[346,81,z],12,11,"chrome");
      for(let i=0;i<3;i++){
        const x=140+96*i;
        k.beam([x,81,z],[x,177,z],9,7,"slate");
        for(const s of [-1,1])k.beam([x,81,z+4*s],[x+s*96,177,z+4*s],7,6,"steel");
        disc(k,x,81,z,10,19,"slate");
      }
    }
    for(let i=0;i<3;i++){
      const x=140+96*i,load=2+2*i;
      const pressure=envelope?max(...cases.map(p=>force(p,load))):force(positions,load);
      const c=sent?(pressure>3+q[i]+1e-9?"laser":envelope?"sun":f===1?"ray":"glow"):"chrome";
      const at=j=>[x-24+16*j,80,60];
      k.beam([x,81,-48],[x,81,48],8,10,"slate");
      k.rod([x-25,80,60],[x+25,80,60],5,c);
      for(let j=0;j<q[i];j++)for(const z of [-50,50])k.box([x-14+16*j,81,z],9,25,29,"brass");
      k.ball(at(q[i]),5.8,c);
      rail(k,i,["左の補強環","中央の補強環","右の補強環"][i],4,q[i],at);
    }
    for(const a of positions){
      const x=X(a);
      glider(k,x,171,0,"blue");
      k.box([x,137,0],28,14,23,"wood");
    }
    if(sent)for(const [i,loads] of (envelope?cases:[positions]).entries())for(const p of loads){
      const x=X(p),z=envelope?i*55-28:0;
      k.arrow([x,93,z],[x,128,z],2.75,i||f===1&&!envelope?"ray":"glow");
    }
  });

  solid("field-rocket-equation",(k,{v,q,sent,t})=>{
    k.view(-20,22,[234,125,0],465);
    const [a,b]=q,take=v!==1,handover=sent&&t>=.5;
    const used=sent?clamp(2*t)*a:0,second=sent?clamp(2*t-1):0;
    // Sample rack and ship share a velocity at handover. Only changes
    // of propellant appear in the velocity gain, never the cargo exchange.
    const before=10-used,mid=10-a+(take?b:-b),mass=handover?mid-second:before;
    const dv=2*Math.log(10/before)+(handover?2*Math.log(mid/mass):0);
    k.box([236,218,0],436,12,140,"dark");
    k.box([237,158,-38],18,109,19,"slate");
    axle(k,222,108,-17,34,119,"steel");
    k.rod([162,108,-17],[134,108,-17],14,"dark",27);
    k.rod([282,108,-17],[307,108,-17],31,"blue",13);
    axle(k,308,108,-17,11,8,"brass");
    for(const x of [183,257])k.hoop([x,108,-17],34,2.5,"brass",[1,0,0]);
    k.box([220,93,16],65,19,8,"slate");
    if(second<1)k.box([189+31*(1-second),93,21],62*(1-second),14,3,"hot");
    if(sent)k.arrow([182,48,-9],[182+66*dv,48,-9],2.6,"ray");
    for(const i of [0,1]){
      const x=i?376:82,c=i?"mint":"hot",count=q[i];
      const slot=j=>[x,181-39*j,34];
      k.box([x,120,-9],79,184,17,"slate");
      for(let j=0;j<4;j++){
        const y=slot(j)[1];
        k.box([x,y,8],68,32,31,"dark");
        if(j>=count)continue;
        if(i){
          if(take===handover)k.box([184+23*j,124,23],19,19,20,c);
          else k.box([x,y,14],44,22,36,c);
        }else{
          const fuel=clamp(j+1-used);
          if(fuel>0)k.box([x-27*(1-fuel),y,26],54*fuel,21,12,c);
        }
      }
      const j=count-1;k.rod([x-36,slot(j)[1],34],[x+36,slot(j)[1],34],2.7,i?"glow":"sun");
      rail(k,i,i?"試料枠":"前半の燃料枠",4,j,slot);
    }
    k.arrow(take?[343,60,0]:[310,60,0],take?[310,60,0]:[343,60,0],2.35,"glow");
  });

  solid("field-energy-track",(k,{v,q,sent,t})=>{
    k.view(-21,16,[239,143,1],489);
    const E=[60,v===2?60:50,40],stopIndex=q.findIndex((d,i)=>10*d>=E[i]);
    const stop=stopIndex<0?2.5:stopIndex+Math.acos(1-2*E[stopIndex]/(10*q[stopIndex]))/turn;
    const position=sent?min(stop,2.5*t):0;
    const point=(s,z=0)=>{
      const i=min(2,Math.floor(s));
      return [30+140*s,191-12.5*q[i]*(1-cos(turn*(s-i))),z];
    };
    k.box([240,209,0],442,16,92,"dark");
    // q gives centre-of-mass height. Offset the two rails along the
    // downward normal so a 7.65-radius marker sits tangent to both.
    const track=(s,z)=>{
      const [x,y]=point(s),i=min(2,Math.floor(s));
      const slope=-12.5*q[i]*turn*sin(turn*(s-i))/140;
      const dz=6/hypot(1,slope);
      return [x-dz*slope,y+dz,z];
    };
    for(const z of [-8,8])k.path(arc(168,u=>track(3*u,z)),2.35,"chrome");
    for(let i=0;i<3;i++){
      const x=100+140*i,at=j=>[x,166-25*j,18];
      for(let j=0;j<q[i];j++){
        k.box([x,188.5-25*j,0],20,24.8,29,"slate");
        k.box([x,187-25*j,15],11,11,2,"steel");
      }
      k.box([x,201.5-25*q[i],0],17,4.8,22,"steel");
      k.rod([x,at(q[i]-1)[1],8],at(q[i]-1),4,"blue");
      k.ball(at(q[i]-1),6,"blue");
      rail(k,i,["左の山","中央の山","右の山"][i],5,q[i]-1,at);
    }
    for(let i=0;i<2;i++){
      const x=170+i*140;
      k.box([x,198,0],20,7,35,"slate");
      const count=(E[i]-E[i+1])/10;
      for(let j=0;j<count;j++)k.box([x+8*j-4,193,15],6,12,7,position>=i+1?"hot":"steel");
    }
    for(const x of [30,450]){
      k.box([x,197,0],15,8,22,"slate");
      k.rod([x,197,-8],[x,197,8],2.2,"steel");
    }
    if(sent&&position>0)k.path(arc(95,f=>point(position*f,11)),1.45,"glow");
    k.ball(point(position),7.65,"hot");
  });

  solid("field-simple-machine-efficiency",(k,{v,q,sent,t})=>{
    k.view(18,15,[224,108,0],418);
    const [a,d]=q,[eta,cap]=[[.75,55],[.8,40],[.6,40]][v];
    const load=240/(eta*a),f=sent&&load<=cap?clamp((t-.3)/.7):0;
    // Matching tube volumes require radii proportional to sqrt(area).
    const input=62+4.6*d*f,output=155-4.6*(2*d/a)*f,R=22*sqrt(a/2);
    k.box([225,223,0],397,13,152,"slate");
    axle(k,211,203,0,10,235,"glass");axle(k,211,203,0,7,235,"water");
    for(const [x,r,h,end]of [[94,22,input,49],[329,R,output,92]]){
      k.lathe([x,209,0],[[r+4,0],[r+4,209-end],[r,209-end],[r,0],[r+4,0]],"glass");
      k.rod([x,209,0],[x,h+5,0],r,"water");
      k.rod([x,h+5,0],[x,h-5,0],r-.25,"steel");
      k.hoop([x,h,0],r-1.3,1.5,"rubber",[0,1,0]);
      k.hoop([x,end,0],r+2,2.7,"steel",[0,1,0]);
      k.rod([x,216,0],[x,209,0],r+6,"dark");
    }
    k.rod([94,input,0],[94,input-24,0],6,"chrome");
    k.rod([94,input-24,0],[94,input-31,0],17,"mint");
    k.rod([329,output,0],[329,output-75,0],10,"chrome");
    k.box([329,output-72,0],116,8,111,"brass");
    k.box([329,output-91,0],69,30,64,"dark");
    for(const s of [-1,1])k.box([329+21*s,output-91,0],4,31,65,"steel");
    const stop=i=>[140,62+4.6*(i+1),0],side=i=>[329+22*sqrt(2+i),121,69];
    k.rod([140,216,0],[140,62,0],3.8,"chrome");
    k.box(stop(d-1),26,8,16,"mint");
    k.rod(stop(d-1),[94,stop(d-1)[1],29],1.6,"glow");
    // Calipers read a radius from the centerline, not the full diameter.
    k.rod([329,216,69],[329,117,69],2.5,"slate");
    k.rod([326,121,69],[391,121,69],2.7,"steel");
    for(let j=0;j<5;j++)k.rod(side(j),[side(j)[0],115,69],1.1,"dark");
    k.rod([329+R,121,0],side(a/2-2),2,"hot");
    k.ball(side(a/2-2),7,"hot");
    if(sent){
      const force=min(load,cap)*clamp(t/.3);
      k.arrow([170,input-force,5],[170,input,5],2.65,"glow");
      k.arrow([233,159,13],[233,159-.65*force*eta*a/2,13],2.65,"sun");
    }
    rail(k,0,"大筒の半径",5,a/2-2,side);rail(k,1,"押し止め",25,d-1,stop);
  });

  solid("field-loop-track",(k,{v,q,sent,t})=>{
    const [a,u]=q,h=[1.75,2.2,1.3][v];
    const theta=Math.acos(2*(1-h)/3),speed=sqrt(-10*cos(theta));
    const R=82,point=(w,z=0,r=R)=>[263+r*sin(w),115+r*cos(w),z];
    const at=i=>point(rad(90+5*i),31),angle=rad(a);
    const tip=(j,grip=13)=>{
      const [x,y]=point(angle),length=grip+R*.24*.2*j;
      return [x+length*cos(angle),y-length*sin(angle),31];
    };
    k.view(-14,16,[210,122,-4],429);
    k.box([211,227,-14],394,13,126,"dark");
    k.box([263,215,0],93,13,36,"slate");
    // The entry bends from a rear channel into the hoop's tangent;
    // the ball's centre follows a circle of radius R in a single plane.
    const approach=(f,z)=>{
      const g=clamp((f-.64)/.36),a=f*f*(3-2*f);
      return [52+211*f,115+R*(1-h*(1-a))+5,z-42*(1-g*g*(3-2*g))];
    };
    for(const z of [-8.3,8.3]){
      k.hoop([263,115,z],R+5,2.7,"chrome");
      k.path(arc(42,f=>approach(f,z)),2.7,"steel");
      for(const f of [0,.33,.65]){
        const p=approach(f,z);
        k.rod(p,[p[0],220,p[2]],3.1,"slate");
      }
    }
    for(let i=0;i<18;i+=2){
      const h=rad(90+5*i);
      k.rod(point(h,8.3,R+5),point(h,8.3,R+12),1.65,"brass");
    }
    k.rod([263,115,31],at(a/5-18),1.8,"brass");
    k.ball([263,115,31],4,"brass");
    k.ball(at(a/5-18),5,"hot");
    // The round grip is beyond the arrow. Zero speed gives no vector.
    const end=tip(u*5,0),knob=tip(u*5);
    k.rod(end,knob,1.3,"steel");
    if(u)k.arrow(point(angle,31),end,2.15,"sun");
    k.ball(knob,5,"hot");
    rail(k,0,"離れる角度",18,a/5-18,at);
    rail(k,1,"接線速度",17,u*5,tip);
    if(!sent){k.ball([52,115+R*(1-h),-42],7,"blue");return;}
    const times=[0];
    for(let i=0;i<96;i++)times.push(times[i]+theta/(96*sqrt(20*(h-1+cos(theta*(i+.5)/96)))));
    const elapsed=times[96]*clamp(2*t),i=max(1,times.findIndex(z=>z>=elapsed));
    const f=theta*(i-1+(elapsed-times[i-1])/(times[i]-times[i-1]))/96;
    if(f>0)k.path(arc(48,u=>point(f*u)),1.4,"glow");
    if(t<=.5){
      k.ball(point(f),7,"mint");
      k.arrow(point(f),point(f,0,R-max(0,20*(h-1)+30*cos(f))),2.4,"ray");
    }else{
      const duration=.4*speed*sin(theta)*(2*t-1),[x,y]=point(theta);
      const flight=b=>[x+R*b*speed*cos(theta),y+R*b*(5*b-speed*sin(theta)),0];
      k.path(arc(40,u=>flight(duration*u)),1.85,"glow");
      k.ball(point(theta),3.6,"glow");
      k.ball(flight(duration),7,"mint");
    }
  });

  solid("field-conical-pendulum",(k,{v,q,sent,t})=>{
    k.view(-33,20,[224,122,3],418);
    const [r,h]=q,[l,dt,target,g]=[[1,.2,.8,9.6],[.75,.1,.5,11.25],[1,.2,.6,7.2]][v];
    const R=177*r,y=30+177*h,angle=sent?sqrt(g/h)*dt*t:0;
    const ring=(a,u=y)=>[227+R*cos(a),u,-R*sin(a)];
    k.box([228,221,0],413,12,340,"dark");
    k.stand(47,22,-22,215);
    k.rod([47,23,-22],[227,23,-22],5,"steel");
    k.rod([227,23,-22],[227,23,0],5,"steel");
    k.ball([227,30,0],6,"brass");
    const drop=i=>[47,30+177*(.2+.05*i),-22],span=i=>[227+177*(.2+.05*i),213,0];
    k.rod([227,30,0],[227,213,0],1.35,"chalk");
    k.rod([47,30,-15],[47,30+177*l,-15],1.6,"brass");
    for(let i=0;i<15;i+=2){
      const [x,y,z]=drop(i),[p]=span(i);
      k.rod([x,y,z+2],[x+11,y,z+2],.9,"steel");
      k.rod([p,213,-4],[p,213,4],.9,"steel");
    }
    k.box(drop(h*20-4),16,10,20,"mint");
    k.rod(drop(h*20-4),[227,y,-22],1.25,"haze");
    k.rod([227,213,0],[394,213,0],2,"steel");
    k.box(span(20*r-4),11,6,17,"hot");
    k.hoop([227,211,0],R,1.7,"steel",[0,1,0]);
    for(const a of [0,target]){
      k.rod([227,209,0],ring(a,209),1.6,"hot");k.ball(ring(a,209),4,"sun");
    }
    k.hoop([227,y,0],R,1.9,"haze",[0,1,0]);
    k.rod([227,30,0],ring(angle),1.9,"chalk");k.ball(ring(angle),10,"mint");
    if(sent){
      k.rod(ring(angle),ring(angle,209),1.65,"glow");
      if(t>0)k.path(arc(30,f=>ring(f*angle,209)),2.2,"glow");
    }
    rail(k,0,"上からの半径",15,r*20-4,span);
    rail(k,1,"鉛直の落差",15,h*20-4,drop);
  });

})(window.ProbeLab);
