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
    const head=X(.34*ms);
    k.rod(H(ms-5),[head,176,48],2,"mint");
    k.rod([head,176,48],[head,112,48],2,"chrome");
    k.hoop([head,112,48],12,2.4,"mint",[1,0,0]);
    k.rod([head,112,48],[head,112,23],1.2,"mint");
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
    if(!sent){
      for(const [n,r,c]of [[u*end,83,"mint"],[lead+w*end,107,"blue"]])
        k.hoop(pt(n,r,2),7,1.8,c,[0,1,0]);
      k.rod(pt(z,73,1),pt(z,119,1),1.3,"brass");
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
    k.view(12,38,[233,151,3],488);
    const [a,b,c,d]=[[2,2,3,2],[4,2,2,1],[1,2,4,1]][v];
    const bands=[[[0,.5],[0,.25]],[[.5,.6],[.3,.55]],[[.25,.35],[.25,.35]]][v];
    const [l,r]=q,u=r/5,R=3.5*r;
    const steps=[[a,b,l],[c,d,1.4-l]].map(([h,f,g])=>{
      const D=u*u-2*h*g,off=D>1e-8,T=off?2*g/(u+sqrt(D)):u/h;
      return {T,h,f,off,end:T+(off?h*T/f:0)};
    });
    const now=sent?t*max(...steps.map(z=>z.end)):0;
    const X=s=>154+90*s,arm=j=>[154-9*(j+1),121,-89];
    const drum=j=>[388+3.5*(j+5),122+3.5*(j+5),103];
    k.box([173,134,0],306,18,183,"wood");
    for(const x of [37,306])for(const z of [-77,77])k.box([x,185,z],15,84,15,"dark");
    const start=p=>X(u*now-l+(2*l-1.4)*p);
    // Thin strips give the top sheet a real oblique edge.
    for(let i=0;i<40;i++){
      const x=start((i+.5)/40),z=-63.375+3.25*i;
      k.box([(388+x)/2,123,z],388-x,3,3.3,"slate");
    }
    if(min(start(0),start(1))<388){
      const f=l===.7?0:clamp((388-start(0))/(start(1)-start(0)));
      const A=start(0)<388?0:f,B=start(1)<388?1:f;
      k.rod([start(A),121,130*A-65],[start(B),121,130*B-65],2,"ceramic");
    }
    for(const [j,{T,h,f,off,end}]of steps.entries()){
      const [minX,maxX]=bands[j],z=j?65:-65,c=j?"hot":"blue";
      const time=min(now,T),coast=off?max(0,min(now-T,end-T)):0;
      const s=h*time*time/2+(off?h*T*coast-f*coast*coast/2:u*(now-time));
      const ok=off&&s>=minX-1e-8&&s<=maxX+1e-8,x=X(s);
      const mark=sent&&now>=end-1e-8?(ok?"glow":"laser"):"chalk";
      k.box([X((minX+maxX)/2),121,z+(j?21:-21)],90*(maxX-minX),5,7,mark);
      if(start(j)<388)k.rod([start(j),120,z],[388,120,z],2.3,c);
      if(x<311){
        const y=off&&now>T?124:117;
        k.lathe([x,y,z],[[0,0],[13,0],[14,4],[22,9],[23,12],[20,10],[11,5],[0,5]],"ceramic");
        k.hoop([x,y-11,z],22,1.65,c,[0,1,0]);
        k.ball([x,y-7,z],7,c,2);
      }else k.arrow([277,100,z],[324,100,z],2.7,"laser");
    }
    for(let j=0;j<13;j++)k.box(arm(j),1.6,7,5,"brass");
    k.box(arm(round(10*l)-1),11,12,16,"blue");
    for(const z of [-92,92]){
      k.box([361,225,z],119,9,10,"dark");
      k.rod([388,225,z],[388,122+R,z],4,"chrome");
    }
    disc(k,388,122+R,0,R,170,"steel");disc(k,388,122+R,0,6,210,"chrome");
    for(let j=0;j<4;j++){
      const angle=20*now+j*PI/2;
      const x=388+R*cos(angle),y=122+R+R*sin(angle);
      k.rod([388,122+R,87],[x,y,87],2.2,j?"slate":"hot");
      k.rod([x,y,-85],[x,y,85],1.4,j?"chrome":"brass");
    }
    k.hoop([388,122+R,87],R,2,"mint");
    k.rod(drum(0),drum(12),2.2,"chrome");k.ball(drum(r-5),7,"mint");
    rail(k,0,"青の布の角",13,10*l-1,arm);
    rail(k,1,"巻き筒の外周",13,r-5,drum);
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
    const knob=i=>[386+32*cos(rad(30*i-225)),83+32*sin(rad(30*i-225)),52];
    const hand=knob(10*h-3);
    disc(k,386,83,30,34,10,"slate");disc(k,386,83,37,30,6,"steel");
    for(let j=0;j<10;j++){const [x,y]=knob(j);disc(k,x,y,38,1.8,5,"chalk");}
    k.rod([386,83,45],hand,3.8,"blue");disc(k,hand[0],hand[1],53,7,16,"blue");
    k.rod([386,83,45],[386,83,0],4,"brass");k.rod([375,84,18],[375,level[1],18],2,"blue");
    k.rod([98,182-h*57,-12],[191,182-h*57,-12],1.3,"ray");
    rail(k,0,"荷受けハンドル",10,10*h-3,knob);rail(k,1,"左のセンサー",19,10*d-4,mark);
  });

  solid("field-collision",(k,{v,q,sent,t})=>{
    k.view(13,20,[231,129,1],485);
    const [h,l]=q,m=v+1,e=sqrt(h/100);
    const b=6*m*(1+e)/(m+1),a=6-b/m,wall=l/b,end=2*l/(a+b);
    const kick=(1+e)*(a+b)/(m+1);
    const p=sent?t:0,T=p<=.5?2*p*wall:wall+(2*p-1)*(end-wall);
    const ca=178+64*a*T-19.5,cb=217+64*(p<=.5?b*T:l-b*(T-wall))-19.5;
    const ua=p===0?6:p===1?a-kick:a,ub=p===0?0:p===1?(m===1?0:-b+m*kick):p<.5?b:-b;
    k.baseplate(240,217,454,145);
    const stop=i=>[249+16*i,178,44];
    const pivot=[112,49,0],bob=i=>[112-98*sqrt(1-(1-(i+1)/25)**2),49+98*(1-(i+1)/25),0];
    k.box([72,204,0],123,19,66,"slate");
    k.box([112,120,-24],10,154,14,"steel");
    k.rod([112,49,-24],pivot,4,"chrome");k.ball(pivot,5,"brass");
    k.box([125,165,0],11,65,40,"steel");k.box([121,147,0],4,29,37,"rubber");
    const q0=bob(h/4-1);
    for(let i=-1;i<=24;i++){
      const [x,y]=bob(i);
      if(i<24)k.rod([x,y,-11],[...bob(i+1).slice(0,2),-11],1.7,"chrome");
      k.rod([x,y,-11],[x,y,(i+1)%5?-7:-2],1.25,"brass");
    }
    k.rod([11,49,-4],[11,147,-4],1.4,"steel");
    k.rod([11,147,-4],[11,q0[1],-4],2.1,"mint");
    k.rod([11,q0[1],-4],[q0[0],q0[1],-4],1.2,"mint");
    k.rod(pivot,q0,1.8,"chrome");k.ball(q0,7,"glow");
    k.hoop(bob(24),7,1.35,"chalk");k.hoop(bob(-1),7,1.35,"chalk");
    runway(k,126,465,158,0);
    for(const x of [139,459])k.box([x,200,0],16,28,57,"dark");
    for(const [x,n,c,u]of [[ca,m,"blue",ua],[cb,1,"hot",ub]]){
      glider(k,x,158,0,c);
      for(let i=0;i<n;i++)k.box([x-5*(n-1)+10*i,125,0],9,10,19,c);
      if(abs(u)>.005)k.arrow([x,108,0],[x+4.7*u,108,0],2.2,c);
    }
    k.box([ca+18.5,141,0],2,16,26,"rubber");
    const x=217+64*l;
    k.box([x+7,135,0],14,73,58,"steel");k.box([x+1,137,0],2,39,46,"chrome");
    k.beam([x+7,170,0],stop(4*l-2),11,8,"mint");
    k.rod(stop(0),stop(12),3,"chrome");
    for(let i=0;i<=12;i++)k.box([249+16*i,185,45],2,9,3,"brass");
    k.ball(stop(4*l-2),8,"mint");
    if(sent){
      k.rod([178,154,33],[ca+19.5,154,33],2,"blue");
      k.rod([217,155,-33],[217+64*b*min(T,wall),155,-33],2,"hot");
      if(p>=.5){
        k.rod([x,148,-33],[cb+19.5,148,-33],2,"chalk");
        k.ball([x+7,95,0],5,"glow");
      }
      if(p===1)k.ball([ca+19.5,139,17],5,"glow");
    }
    rail(k,0,"振り子の跳ね返り高さ",25,h/4-1,bob);
    rail(k,1,"反射壁の位置",13,4*l-2,stop);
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
      // The punch positions both measurement carriages.
    }
    const corner=(i,j)=>[X(i-4),Y(j-2),9,i,j];
    k.pad("打ち抜き位置",[X(x),Y(y),9],"a0",[corner(0,0),corner(8,0),corner(8,4),corner(0,4)],{second:1});
    if(!sent){
      k.rod([X(x),Y(y),6],[X(x),115,6],1.5,"mint");
      k.rod([X(x),Y(y),6],[199,Y(y),6],1.5,"mint");
    }
    if(!punched){
      const d=sent&&!blocked?13*(1-clamp(t/.75)):13;
      k.hoop([X(x),Y(y),6+d],r(m),2.3,"brass");
      for(const i of [-1,1])k.rod([X(x)+i*r(m),Y(y),6],[X(x)+i*r(m),Y(y),6+d],1.45,"brass");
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
      const eye=j=>[240+51*(j-4)/hypot(3,j-4),111,s*153/hypot(3,j-4)];
      for(let j=0;j<=8;j++)k.ball(eye(j),1.8,"steel");
      k.hoop(eye(q[i]+4),6,1.55,c,[0,1,0]);
      if(sent&&2*t>i){
        // Draw each tension vector at a common scale, then project onto velocity.
        const f=clamp(2*t-i),L=77/hypot(3,q[i]),x=240+L*q[i],stroke=i?"glow":"sun";
        k.arrow([240,105,0],[x,105,3*s*L],2.35,"chalk");
        k.rod([240,105,0],[240,105,3*s*L],1.4,"steel");
        if(x===240)k.ball([240,105,3*s*L],4,stroke);
        else k.arrow([240,105,3*s*L],[240+(x-240)*f,105,3*s*L],2.3,stroke);
      }
      rail(k,i,i?"手前側のロープの向き":"対岸側のロープの向き",9,q[i]+4,eye);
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
    const mid=(l+r)/2;
    const couple=(name,minStep,maxStep,pt)=>{
      if(minStep===maxStep)return;
      const points=run(maxStep-minStep+1,i=>pt(minStep+i));
      k.slide(name,pt(0).slice(0,3),"a0",points,{second:1});
    };
    k.hoop(P(0,mid,14),11,2.1,"brass",[0,1,0]);
    for(const s of [-1,1])k.box(P(2*s,mid+s*(r-l)/4,12),12,12,12,"mint");
    couple("傾きを保って平行移動",-4-min(l,r),4-max(l,r),j=>[...P(0,mid+j,14),l+j+4,r+j+4]);
    couple("中点を固定して回転",max(l-4,-4-r),min(l+4,4-r),j=>[...P(2,mid+(r-l+2*j)/4,12),l-j+4,r+j+4]);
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
    k.view(30,40,[238,130,15],484);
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
        const h=turn*i/6-PI/2-(sent?1.6*angle:.5*u);
        k.rod(p(18,h),p(64,h),4.5,i?"steel":"chalk");
        if(!i)k.ball(p(59,h),6.8,"chalk");
      }
      axle(k,237+s*(sent?7:13),112,-16,39,14,"copper");
      axle(k,237+s*20,112,-16,29,5,"steel");
      // A stationary arc on standoffs reads the angle without hiding
      // the negative stops behind a moving wheel or its axle.
      const scale=(r,h,offset=19)=>[x+offset,112+r*sin(h),-16-r*cos(h)];
      for(const h of [-PI/2-2,-PI/2+2]){
        const top=scale(79,h,15);
        k.rod(top,[top[0],204,top[2]],2.2,"steel");
      }
      k.path(arc(40,t=>scale(79,-PI/2+2-4*t,15)),3.1,"slate");
      const stop=i=>scale(79,-PI/2-.5*(i-4));
      for(let i=0;i<9;i++){
        const h=-PI/2-.5*(i-4);
        k.rod(scale(73,h),scale(i===4?88:82,h),i===4?2.3:1.6,"chalk");
      }
      if(!sent&&u)k.path(arc(19,t=>scale(79,-PI/2-.5*u*t)),2.3,c);
      k.ball(stop(u+4),6.7,c);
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
    const stop=(i,j)=>[...at(i-5,j+1),i,j];
    k.pad("引力を及ぼす球の中心",at(x,y),"a0",[stop(0,0),stop(10,0),stop(10,4),stop(0,4)],{second:1});
    const others=[];
    for(let a=-5;a<=5;a++)for(let b=1;b<=5;b++){
      if(a*a+b*b===x*x+y*y){
        const p=at(a,b,-40);
        k.hoop(p,9,1.85,"brass",[0,1,0]);
        others.push([...p,a+5,b-1]);
      }
    }
    if(others.length>1)k.slide("同じ距離で向きを変更",at(x,y,-40),"a0",others,{second:1});
    if(!sent){
      const d=hypot(x,y);
      const xy=i=>[d*cos(PI*i/80),d*sin(PI*i/80)];
      const visible=([x,y])=>abs(x)<=5.3&&y<=5.3&&y>.1;
      for(let i=0;i<80;i+=2){
        const a=xy(i),b=xy(i+1);
        if(visible(a)&&visible(b))k.rod(at(...a,-41),at(...b,-41),1.5,"brass");
      }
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
    let now=sent?5*t:when;
    if(gain(min(now,nearest))>=d){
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
    if(!sent){
      const x=start(2*d-2)[0];
      k.rod([x,88,-66],[x,149,-66],2,"mint");
      k.rod([x,148,-66],[x,148,35],1.6,"mint");
      k.rod([x,149,37],[rear,149,37],2.4,"ray");
    }
    if(sent)k.ball([time(now*2)[0],138,75],5.4,gap<1e-6?"laser":"glow");
  });

  solid("field-table-hanger",(k,{v,q:[m,h],sent,t})=>{
    k.view(10,12,[233,119,10],473);
    const [F,K,goal,lo,hi]=[[10,400,1.4,0,.14],[5,300,2.25,.45,1],[8,250,1.35,.30,.33]][v];
    const cart=4-m,w=sqrt(K/m),speed=sqrt(5*m*h),e=m*10/K;
    const maxC=cart*speed/F,maxB=(PI-atan2(speed,e*w))/w;
    const phase=sent?t:0,clock=max(maxB,maxC)*clamp(2*phase-1),u=min(clock,maxC),a=w*min(clock,maxB);
    const both=h*clamp(2*phase)**2;
    const d=both+speed*u-F*u*u/(2*cart),z=e*(1-cos(a))+speed*sin(a)/w;
    const X=x=>49+86*x,Y=y=>70+86*y;
    const pos=X(d),base=Y(h),basket=Y(both+z),end=sent&&t===1;
    k.box([230,237,2],443,11,145,"dark");
    runway(k,19,347,39,0);
    for(const x of [56,300])k.box([x,150,-19],16,163,16,"slate");
    k.box([X(goal),27,-18],3,46,6,"glow");
    k.box([X(goal),37,17],4,4,13,"mint");
    glider(k,pos,39,0,"blue");
    k.rod([332,49,-8],[369,33,-8],4,"steel");
    pulley(k,369,33,0,11,86*both/11);
    const rope=clamp(1-9*(phase-.5));
    k.rod([369-(369-pos-20)*rope,22,0],[369,22,0],1.4,"chalk");
    k.rod([380,33,0],[380,33+(basket-54)*rope,0],1.4,"chalk");
    k.box([380,basket-10,0],36,20,24,"hot");
    for(let i=0;i<12;i++){
      const take=i<(m-.5)*4,j=take?i:i-(m-.5)*4;
      k.box([(take?380:pos)+5*(j%6-2.5),(take?basket-14:17)+7*Math.floor(j/6),16],3.6,4,3,"dark");
    }
    k.box([380,basket+2,0],44,4,36,end&&(z<lo-1e-8||z>hi+1e-8)?"laser":"slate");
    k.coil([380,basket+4,0],[380,base+72,0],11,6,1.65,"copper");
    k.box([380,base+76,0],53,8,47,"steel");
    k.box([380,(base+80+231)/2,0],20,231-(base+80),22,"slate");
    k.ball([pos,23,16],4.5,end?(abs(d-goal)<=.01000001?"glow":"laser"):"chalk");
    k.box([173,154,-5],203,128,13,"slate");
    const tray=j=>[224,199-8*j,23],slot=j=>[429,Y(.2+.1*j),18];
    for(const [x,amount,c]of [[121,(cart-.5)*4,"blue"],[224,(m-.5)*4,"hot"]]){
      k.box([x,151,5],47,112,10,"dark");
      for(let i=0;i<12;i++)k.box([x,195-8*i,13],36,6,10,i<amount?c:"steel");
      k.box([x,199-8*amount,22],48,5,8,c);
    }
    k.rod([429,68,16],[429,228,16],3,"chrome");
    for(let j=0;j<9;j++)k.box([440,slot(j)[1],18],10,1.9,6,"ceramic");
    k.box([429,base,16],16,12,15,"mint");
    k.rod([429,base,16],[429,base+76,16],1.5,"mint");
    k.rod([406,base+76,16],[429,base+76,16],2.2,"mint");
    if(v===2){
      k.box([413,base+86*(lo+hi)/2,24],14,86*(hi-lo),5,"sun");
      k.box([173,218,18],134,9,10,"slate");
      k.box([173,218,25],36,4,5,"sun");
      if(end)k.box([173+12*max(-5,min(5,100*z-31.5)),218,28],5,11,5,z>=lo&&z<=hi?"glow":"laser");
    }else k.box([413,base+86*(v?lo:hi),24],12,2,5,"brass");
    rail(k,0,"かごの重り皿",13,(m-.5)*4,tray);
    rail(k,1,"ばね台の高さ調節具",9,(h-.2)*10,slot);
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
    // A signed load diagram, not a second set of controls. Only the
    // point(s) currently under test leave a trace during playback.
    const chart=(F,f)=>[70+2.1*F,73-1.94*f,-38];
    const pt=F=>chart(F,w-.6*F);
    k.rod([67,86,-47],[67,216,-47],3,"steel");
    k.box([132,73,-45],150,123,9,"slate");
    k.rod(chart(0,28),chart(0,-27),1.15,"chrome");
    k.rod(chart(0,0),chart(60,0),1.15,"steel");
    for(const s of [-1,1])k.rod(chart(0,0),chart(60,48*s*mu),1.65,"blue");
    const first=sent?a*clamp(2*t):a,last=sent?(t<.5?first:a+(b-a)*(2*t-1)):b;
    k.rod(pt(sent?0:first),pt(last),1.6,"chalk");
    for(const i of [0,1]){
      const h=i?15:-15,c=i?"hot":"mint",p=j=>pin(5+5*j,h,14),j=q[i]/5-1;
      k.rod(p(0),p(11),2.1,"slate");
      k.box(p(j),12,19,16,c,-atan2(3,4));
      k.rod(pin(q[i],h,17),pin(q[i],h,25),5.4,c);
      rail(k,i,i?"上限の止め輪":"下限の止め輪",12,j,n=>pin(5+5*n,h,25));
      const x=i?443:412;
      k.box([x,114,3],23,204,14,"slate");
      for(let row=0;row<12;row++){
        const y=113-3*(w-3*(row+1));
        k.rod([x-9,y,11],[x-5,y,11],.86,"chrome");
      }
      if(sent&&i&&t<.5)continue;
      const effort=i?last:first,f=w-.6*effort,n=.8*effort*mu;
      k.ball(pt(effort),4.3,i?"hot":"glow");
      k.rod([x,113-3*n,12],[x,113+3*n,12],3.2,"steel");
      for(const s of [-1,0,1])k.rod([x-9,113+3*n*s,14],[x+9,113+3*n*s,14],1.35,"chalk");
      if(!sent)k.ball([x,113-3*f,18],5,c);
      else{
        k.arrow([x,113,18],[x,113-3*max(-n,min(n,f)),18],2.5,i?"sun":"glow");
        if(abs(f)>n+1e-7){
          const y=113-3*f;
          for(const s of [-1,1])k.rod([x-6,y-6*s,20],[x+6,y+6*s,20],1.8,"laser");
        }
        k.ball(pin(effort,0,13),4,c);
      }
    }
    k.arrow([339,76,4],[339,76+w*4,4],2.6,"brass");
  });

  solid("field-truss-bridge",(k,{q:[s,d],v,sent,t})=>{
    k.view(10,16,[236,124,12],479);
    const caps=[[14,21,19,19,12],[11,16,21,20,11],[11.5,16,18,16,10]][v];
    const X=x=>104+22*x;
    const moment=(x,y)=>y<0||y>12?0:x*(12-y)/12-max(x-y,0);
    const force=(x,p)=>6*moment(x,p)+3*moment(x,p+d);
    const pivot=force(s,s)>=force(s,s-d)?s:s-d;
    const start=min(0,-d),end=max(12,12-d);
    const p=t<=.5?start+(pivot-start)*2*t:pivot+(end-pivot)*(2*t-1);
    k.box([236,219,0],436,12,167,"dark");
    k.box([236,94,0],440,9,58,"slate");
    for(const x of [104,368]){
      k.box([x,161,0],13,105,47,"steel");
      k.box([x,209,0],37,8,62,"slate");
      axle(k,x,103,0,5,11,"brass");
      k.box([x,107,0],22,5,52,"slate");
    }
    for(const z of [-24,24]){
      const pt=(j,y)=>[X(2*j),y,z];
      k.beam(pt(0,89),pt(6,89),5,5,"steel");
      k.beam(pt(1,45),pt(5,45),6,6,"chrome");
      for(let j=0;j<6;j++){
        k.rod(pt(j,j<3?89:45),pt(j+1,j<3?45:89),2.4,"steel");
        if(j){
          k.rod(pt(j,45),pt(j,89),1.9,"chrome");
          disc(k,...pt(j,45),4.4,9,"brass");
        }
      }
    }
    k.box([236,150,-10],226,90,14,"slate");
    for(let j=0;j<5;j++){
      const x=2+2*j,a=X(x),strong=x===s,limit=caps[j]+(strong?4:0);
      const peak=sent?max(force(x,min(p,x)),force(x,min(p,x-d))):0;
      k.box([a,152,0],26,74,6,"dark");
      if(peak>1e-8)k.box([a,188-1.4*peak,5],12,2.8*peak,5,peak>limit+1e-8?"laser":"ray");
      k.box([a,188-2.8*limit,10],26,3,4,strong?"glow":"ceramic");
    }
    const clip=j=>[X(2+2*j),43,36];
    for(const z of [-24,24])k.box([X(s),45,z],19,16,17,"mint");
    k.box([X(s),37,0],17,5,60,"mint");disc(k,...clip(s/2-1),6,10,"chalk");
    const truck=(x,y,z,c)=>{
      if(x<26||x>446)return;
      k.box([x-4,y-12,z],15,10,15,c);
      k.box([x+7,y-10,z],7,7,15,c);
      for(const u of [-6,6])for(const a of [-7,7])disc(k,x+u,y-4,z+a,4,4,"rubber");
    };
    const setup=sent?p:s;
    truck(X(setup),89,0,"blue");truck(X(setup+d),89,0,"hot");
    if(!sent&&X(s+d)>=26&&X(s+d)<=446){
      const point=h=>[X(s+h),74,11];
      const adjusted=run(16,i=>[i<8?i-9:i-6,i]).filter(([d])=>X(s+d)>=26&&X(s+d)<=446);
      k.slide("橋面上の黄色い車",point(d),"a1",adjusted.map(([h,i])=>[...point(h),i,0]));
    }
    k.box([236,209,62],353,7,37,"slate");
    const slot=i=>[236+18*(i<8?i-9:i-6),194,72];
    for(let j=0;j<16;j++)k.box([slot(j)[0],205,76],2,2,8,"ceramic");
    truck(236,205,62,"blue");truck(236+d*18,205,62,"hot");
    rail(k,0,"上弦材の補強具",5,s/2-1,clip);
    rail(k,1,"黄色い車の配置レール",16,d<0?d+9:d+6,slot);
  });

  solid("field-rocket-equation",(k,{v,q:[fuel,x],sent,t})=>{
    k.view(16,14,[238,122,8],466);
    const [M,w,m,K,target,budget]=[[20,100,4,40,65,750],[20,100,9,14.4,44.5,750],[16,80,4,10,62.5,2]][v];
    const f=sent?clamp(2*t):0,r=sent?clamp(2*t-1):0,used=f*fuel+r*(10-fuel);
    const u=x/100*sqrt(1000*K/m)*sin(PI*f/2),a=w*Math.log(M/(M-fuel*f));
    const b=a+(u-a)*m/(M-fuel+m),speed=b+w*Math.log((M-fuel+m)/(M-used+m));
    const loss=.5*m*(M-fuel)/(m+M-fuel)*(u-a)**2;
    k.box([232,230,0],434,12,148,"dark");
    for(const xx of [55,260])k.box([xx,126,-36],13,196,13,"steel");
    k.box([157,37,-21],245,41,19,"slate");
    const split=i=>[65+23*i,38,13];
    for(let j=0;j<10;j++){
      const h=27*clamp(1+j-used),u=53.5+23*j;
      k.box([u,37,-10],19,31,4,"dark");
      if(h>1e-6)k.box([u,50.5-h/2,-5],17,h,9,j<fuel?"blue":"hot");
    }
    k.rod([45,38,8],[267,38,8],2,"chrome");
    k.box(split(fuel-1),10,41,15,"mint");
    k.box([157,107,-28],150,11,11,"slate");
    axle(k,156,107,0,24,118,"ceramic");
    axle(k,121,107,0,25,34,"blue");
    k.rod([215,107,0],[255,107,0],24,"blue",1.5);
    k.rod([98,107,0],[73,107,0],10,"steel",18);
    k.hoop([97,107,0],23,2,"chrome",[1,0,0]);
    k.hoop([214,107,0],24,2,"chrome",[1,0,0]);
    if(sent&&t>0&&t<1&&t!==.5)k.rod([72,107,0],[35,107,0],12,"sun",1);
    k.box([172,107,24],32,25,4,"slate");
    for(const z of [-17,17])k.rod([42,194,z],[269,194,z],3.7,"chrome");
    k.box([39,180,0],10,43,53,"steel");
    const pos=240-2.35*x*cos(PI*f/2);
    k.coil([44,174,0],[pos-13,174,0],10,9,1.75,"copper");
    k.box([pos-13,174,0],5,32,40,"steel");
    k.box(r>0?[172,107,30]:[pos,174,0],22,22,29,"hot");
    const handle=i=>[240-11.75*i,201,43];
    k.rod(handle(0),handle(14),3.2,"steel");
    for(let i=0;i<=14;i++)k.box([handle(i)[0],212,44],2,7,3,"ceramic");
    k.box(handle(x/5),12,19,19,"mint");
    k.box([365,120,-17],131,206,17,"slate");
    const speeds=[a,u,r>0?b:0,r>0?speed:0];
    for(let j=0;j<4;j++){
      const xx=321+29*j,h=speeds[j]*1.95;
      k.box([xx,117,-6],20,166,5,"dark");
      if(h>1e-8)k.box([xx,200-h/2,0],13,h,9,["blue","hot","mint","ray"][j]);
      if(j>1)disc(k,xx,25,3,5,7,(j===2?r>0:sent&&t===1)?((j===2?loss<=budget:abs(speed-target)<=.25)?"glow":"laser"):"steel");
    }
    k.box([408,200-1.95*target,8],25,2,5,"chalk");
    rail(k,0,"燃料の仕切り弁",9,fuel-1,split);
    rail(k,1,"試料のばね押さえ",15,x/5,handle);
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
      const low=max(1,q[i]+q[i+1]-5),high=min(5,q[i]+q[i+1]-1);
      if(high>low){
        const pos=j=>[170+140*i+20*((low+high)/2-j),168,34];
        const stops=run(high-low+1,z=>[...pos(low+z),low+z-1,q[i]+q[i+1]-low-z-1]);
        k.rod(pos(low),pos(high),2.05,"steel");
        k.box(pos(q[i]),10,12,12,"brass");
        k.slide(i?"中央と右の間で移動":"左と中央の間で移動",pos(q[i]),"a"+i,stops,{second:i+1});
      }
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
