/* Mechanics measuring benches · 1–24 */
(function(kit){
  "use strict";
  const {solid}=kit.spatial;
  const {PI,sin,cos,sqrt,hypot,min,max,abs,floor,sign}=Math;
  const {turn,rad,curve,polar,bind,disc,axle,pulley,track,cart,weight,scale,dial,crank,windowDigits}=kit.measureMechTools;

  solid("measure-uniform-accel",(k,q)=>{
    k.view(9,14,[236,119,0],465);
    const {show,x,t,reference:r}=q,u=x*t,X=s=>76+12*s,at=X(12*u-1.5*u*u);
    track(k,31,439,161,0);scale(k,X(0),171,28,12,24,4);
    k.box([244,135,-42],406,12,9,"dark");
    for(const a of [58,421])k.box([a,153,-40],10,48,14,"slate");
    cart(k,[at,161,0],53,"mint");
    k.box([at,125,0],7,16,23,"dark");k.ball([at,115,0],4,"glow");
    k.prism([[at-6,159],[at+6,159],[at,168]],30,3,"sun");
    k.stand(187,62,-33,146);
    crank(k,q,"x","タイマーの止めピンを回す",187,62,-8,43,v=>rad(-210+30*v));
    // The start gate remains at x=0 even when the carriage returns.
    for(const z of [-23,23])k.box([76,144,z],8,34,6,"slate");
    k.box([47,148,25],52,14,10,"slate");
    disc(k,38,148,31,9,14,show?"glow":"red");k.mark("計時ゲートを開く",[38,148,38],"read");
    if(show)k.box([76,136,27],6,5+12*t,2,"ray");
    if(r)k.box([X(r.ys[0]),171,31],4,15,2,"uv");
    if(show){
      for(let v=0;v<=u;v++)k.ball([X(12*v-1.5*v*v),134,-35],3.5,"ray");
      const vel=12-3*u;
      if(abs(vel)>.01)k.arrow([at,102,11],[at+5*vel,102,11],2.4,"glow");
      else k.hoop([at,103,11],8,2,"glow");
      k.arrow([at,92,11],[at-33,92,11],2,"sun");
      windowDigits(k,324,46,-21,u.toFixed(1),1.1);
    }else windowDigits(k,324,46,-21,"-.-",1.1);
    k.stand(324,50,-30,137);
  });

  solid("measure-freefall",(k,q)=>{
    k.view(14,9,[237,121,0],417);
    const {show,x,t,ys,reference:r}=q,top=h=>196-39*h;
    const frac=show?min(1,t*2.65/ys[0]):0,elapsed=show?min(t*2.65,ys[0]):0;
    k.baseplate(232,213,320,111);
    for(const y of [23,209]){
      k.rod([181,y-6,0],[181,y+5,0],54,"slate");k.hoop([181,y,0],53,3,"steel",[0,1,0]);
    }
    k.rod([181,29,0],[181,203,0],48,"glass");
    for(const d of [-1,1])k.rod([181+d*52,26,0],[181+d*52,205,0],2.8,"steel");
    k.box([101,119,0],20,173,12,"dark");
    for(let n=0;n<=16;n++)k.box([n%2?106:101,top(n/4),7],n%2?8:17,n%2?1.2:2.3,1,"chalk");
    k.box([144,top(x)-12,4],82,7,11,"steel");k.box([108,top(x),10],21,9,11,"hot");
    k.rod([181,top(x)-15,0],[181,top(x)-8,0],14,"dark");
    k.ball([181,top(x)+39*x*frac**2,0],8,"sun");
    bind(k,q,"x","吸着台の高さを変える",h=>[108,top(h),16]);
    if(r)k.box([101,top(r.x),20],25,3,4,"uv");
    k.stand(314,91,-13,212);
    k.path([[235,209,-18],[307,209,-18],[307,159,-18]],3,"rubber");
    k.box([314,163,1],45,38,36,"dark");
    for(const i of [-1,1])k.box([314+i*12,161,22],13,26,8,"steel");
    const latch=[314,show?171:153,36];
    k.rod([314,161,16],latch,6,"copper");k.ball(latch,9,"hot");k.mark("電源を切って球を落とす",latch,"read");
    dial(k,314,88,4,47,show?elapsed:null,0,2.5,25,"sun",r?.ys[0]);
    if(show)for(let n=0;n<=frac*4;n++)k.ball([161,top(x)+39*x*(n/4)**2,20],2.6,"glow");
    windowDigits(k,314,107,7,show?elapsed.toFixed(2):"-.--",.77);
  });

  solid("measure-projectile",(k,q)=>{
    k.view(8,9,[237,117,2],466);
    const {x,t,show,reference:r}=q,at=(a,l,z)=>polar(68,183,z,l,-rad(a));
    const shot=(a,d,s,z)=>[68+16*d*s,183-640*sin(rad(a))**2*s*(1-s),z];
    track(k,30,435,198,0);scale(k,68,209,27,16,20,5);
    k.box([68,192,0],51,12,36,"dark");
    // The safety screen carries height and range fiducials at 5 m.
    for(const v of [45,415])k.stand(v,21,-33,198);
    k.rod([45,23,-33],[415,23,-33],3,"steel");
    for(let i=0;i<=4;i++)k.rod([68+i*80,23,-33],[68+i*80,183,-33],.74,"slate");
    for(let i=0;i<3;i++)k.rod([45,183-80*i,-33],[415,183-80*i,-33],.8,"slate");
    k.prism([[46,191],[68,156],[90,191]],-9,8,"slate");
    k.path(curve(28,s=>at(10+70*s,65,-19)),2,"steel");
    for(const a of q.xs)k.rod(at(a,61,-19),at(a,69,-19),1.4,"chalk");
    k.beam([68,183,-14],at(x,65,-14),9,9,"copper");
    disc(k,...at(x,65,-6),8,18,"hot");
    bind(k,q,"x","発射アームを傾ける",a=>at(a,65,3));
    disc(k,68,183,-4,13,20,"brass");
    k.box([40,181,22],16,34,18,"dark");
    k.rod([40,171,22],[32,show?174:151,29],3.5,"steel");
    k.ball([32,show?174:151,29],7,"red");k.mark("発射の留め金を外す",[32,show?174:151,29],"read");
    if(r)k.path(curve(36,s=>shot(r.x,r.ys[0],s,-6)),1.6,"uv");
    if(show){
      k.path(curve(36,s=>shot(x,q.ys[0],s*t,15)),1.8,"glow");
      const d=68+16*q.ys[0];
      if(t===1)k.box([d,197,27],4,33,3,"sun");
    }
    k.ball(show?shot(x,q.ys[0],t,15):[68,183,15],7.8,"chalk");
  });

  solid("measure-relative-motion",(k,q)=>{
    k.view(5,48,[239,110,4],477);
    const {x,z,t,ys,show,reference:r}=q,a=rad(z),X=247,Z=69;
    const boat=[X+(show?3*ys[1]*t:0),94,Z-180*t];
    k.box([245,123,-21],344,22,247,"dark");k.box([245,108,-21],344,14,243,"water");
    for(const j of [Z+42,Z-222]){
      k.box([245,115,j],345,36,23,"slate");
      k.rod([73,100,j+(j>0?-42:42)],[415,100,j+(j>0?-42:42)],1,"chalk");
      for(let n=-5;n<=5;n++)k.box([X+n*30,96,j],n?2:6,2,15,n?"steel":"sun");
    }
    for(let j=0;j<5;j++)k.box([X,100,42-j*32],1.8,1,17,"chalk");
    for(const j of [-73,-27,18])for(const b of [105,318])k.arrow([b,99,j],[b+37,99,j],1.8,"ray");
    // A telegraph lever and a local heading vane set different components.
    k.box([60,125,7],62,28,104,"steel");
    k.box([60,104,7],46,16,84,"dark");
    for(const v of q.xs)k.box([76,95,9-16*(v-6)],12,2,2,"chalk");
    const throttle=v=>[54,78,9-16*(v-6)];
    k.rod([54,96,9],throttle(x),4,"steel");axle(k,...throttle(x),8,33,"hot");
    bind(k,q,"x","機関テレグラフを動かす",throttle);
    const vane=(v,l=79)=>[X-l*sin(rad(v)),85,Z-l*cos(rad(v))];
    k.path(curve(20,s=>vane(s*45)),1.4,"steel");
    for(const v of q.zs)k.rod(vane(v,74),vane(v,83),1.2,"chalk");
    k.rod([X,85,Z],vane(z),2.4,"brass");k.ball(vane(z),7,"sun");
    bind(k,q,"z","船首方位の指針を回す",v=>vane(v));
    const moor=[363,76,Z+41];k.rod([363,96,Z+41],moor,7,"rubber");
    k.hoop(moor,10,3,show?"mint":"hot",[0,1,0]);
    if(!show)k.path([moor,[314,95,Z+37],[X+11,87,Z+9]],1.8,"ceramic");
    k.mark("係船柱からロープを外す",moor,"read");
    const course=(d,s)=>[X+3*d*s,99,Z-180*s];
    if(r)k.rod([X,99,Z],course(r.ys[1],1),1.9,"uv");
    if(show)k.rod([X,98,Z],course(ys[1],t),2.4,"glow");
    const [u,h,v]=boat,part=(l,d=0,b=0)=>[u-l*sin(a)+d*cos(a),h+b,v-l*cos(a)-d*sin(a)];
    k.box(boat,24,12,33,"ceramic",0,a);
    k.rod(part(15),part(31),11,"ceramic",1);k.box(part(-3,0,-8),15,10,17,"blue",0,a);
    k.box(part(-3,0,-14),19,3,20,"chalk",0,a);
    for(const d of [-11,11])k.rod(part(-17,d),part(14,d),2.8,"red");
    k.arrow(part(6,0,-15),part(6+6*x,0,-15),2.5,"sun");
  });

  solid("measure-ticker-tape",(k,q)=>{
    k.view(7,22,[231,117,0],470);
    const {x,z,t,show,reference:r}=q,X=388,Y=142;
    const mm=n=>.5*x*(n*z)**2/1000,px=n=>X-2.65*(mm(5*t)-mm(n));
    k.baseplate(237,200,414,133);
    for(const u of [54,412]){
      k.box([u,172,0],17,55,54,"slate");
      disc(k,u,160,0,17,69,"dark");disc(k,u,160,0,5,76,"chrome");
    }
    k.box([233,Y+4,0],367,6,63,"dark");k.box([233,Y,0],368,2,58,"ceramic");
    scale(k,57,Y+12,35,13.25,25);
    k.box([X,105,-44],36,146,18,"slate");
    k.box([X,50,-11],53,34,79,"blue");
    k.rod([X,56,0],[X,103,0],11,"dark");
    const h=show?128+12*cos(5*turn*t):117;
    k.rod([X,94,0],[X,h-8,0],4,"chrome");k.rod([X,h-8,0],[X,h,0],4,"copper",1.65);
    k.coil([X,103,0],[X,h-9,0],8,4,1.3,"steel");
    k.rod([X,90,0],[X,103,0],12,"hot");k.mark("打点針を動かす",[X,99,12],"read");
    k.stand(104,75,-31,197);
    crank(k,q,"x","紙テープの加速度を設定する",104,75,-8,43,v=>rad(-215+82*(v-1)));
    k.box([243,78,-21],142,44,18,"slate");
    for(const p of [175,311])k.rod([p,78,-21],[p,198,-21],3,"chrome");
    const pos=v=>[198+3*(v-20),78,1];
    for(const v of q.zs)disc(k,...pos(v),5,27,"brass");
    k.box(pos(z),23,30,10,"mint");bind(k,q,"z","打点周期の接点を動かす",pos);
    if(show)for(let n=0;n<=5*t;n++){
      k.rod([px(n),Y-1,0],[px(n),Y-2,0],n>3?2.1:1.35,n>3?"red":"rubber");
      if(n>3)k.rod([px(n),Y-2,2],[px(n),Y-2,25],1.1,"red");
    }
    if(show&&t===1)k.rod([px(4),Y-2,21],[px(5),Y-2,21],1.7,"red");
    if(r){
      const u=X-2.65*r.ys[0];
      k.path([[u,Y-3,32],[u,Y-3,24],[X,Y-3,24],[X,Y-3,32]],1.9,"uv");
    }
  });

  solid("measure-measurement-error",(k,q)=>{
    k.view(7,17,[235,128,0],475);
    const {x,ys,show,t,reference:r}=q,X=l=>52+3.42*l;
    track(k,28,445,156,0);
    k.box([44,124,0],16,66,46,"dark");
    k.box([52+1.71*x,139,0],3.42*x,34,36,"steel");
    k.box([52+1.71*x,120,0],3.42*x,4,31,"mint");
    k.box([X(x)+7,130,0],14,53,44,"slate");
    k.box([X(x)+7,114,23],13,16,7,"hot");
    bind(k,q,"x","基準ブロックを交換する",l=>[X(l)+7,114,26]);
    scale(k,52,169,29,3.42,105,10,16);
    k.box([X(x),165,33],2.2,33,3,"glow");
    if(r)k.box([X(r.x),165,36],3.2,30,3,"uv");
    // The lower scale is one-to-one. The floating carriage above it
    // magnifies only the difference, never the whole sample length.
    for(const u of [84,404])k.rod([u,52,-31],[u,164,-31],4,"steel");
    k.box([244,59,-31],338,57,15,"dark");
    scale(k,130,53,-21,9,25,5,19);
    for(let v=0;v<6;v++)disc(k,130+45*v,75,-20,3.1,4,v?"steel":"mint");
    if(r)k.box([130+90*(r.ys[0]-r.x),59,-15],4,43,3,"uv");
    if(show){
      const d=(ys[0]-x)*t;
      k.box([130+90*d,60,-11],4,47,6,"sun");
      k.box([X(x+d),165,37],2.3,32,3,"sun");
    }
    const probe=polar(92,56,0,33,rad(210-60*t));
    k.rod([92,56,-21],probe,4,"copper");
    k.ball(probe,10,"red");k.mark("測定レバーを押し下げる",probe,"read");
  });

  solid("measure-terminal-velocity",(k,q)=>{
    k.view(11,11,[233,118,0],460);
    const {i,t,ys,show,reference:r}=q,M=[1.2,.1,1,.6],B=[.6,.02,1,.2],X=n=>64+94*n;
    const labels=["重い荷物のセット","軽い荷物と小型傘","大型傘のセット","中型傘のセット"];
    k.baseplate(228,207,420,84);
    for(const u of [29,426])k.stand(u,22,-31,206);
    k.rod([29,22,-31],[426,22,-31],4,"steel");
    for(let j=0;j<4;j++){
      const u=X(j),a=37*sqrt(B[j]),w=22*M[j]**(1/3),h=67+(i===j&&show?12*ys[0]*t:0);
      k.rod([u,22,-31],[u,22,0],3,"chrome");
      k.rod([u,22,0],[u,29,0],7,i===j?"hot":"slate");
      k.path([[u-24,199,0],[u+24,199,0]],2,"slate");
      const hb=h-.58*a;
      if(i!==j||!show)k.rod([u,29,0],[u,hb,0],1.2,"steel");
      k.lathe([u,h,0],curve(12,s=>[a*cos(s*PI/2),.58*a*sin(s*PI/2)]),i===j?"mint":"blue");
      k.hoop([u,h,0],a,1.4,"chalk",[0,1,0]);
      for(let n=0;n<6;n++){
        const p=n*PI/3;
        k.rod([u+a*cos(p),h,a*sin(p)],[u+w*.42*cos(p),h+28,w*.42*sin(p)],.94,"ceramic");
      }
      k.box([u,h+28+w/2,0],w,w,w,"wood");
      k.box([u,h+28+w/2,0],w*.17,w+.6,w+1,i===j?"sun":"dark");
    }
    bind(k,q,"x",labels[i],(_,j)=>[X(j),29,7]);
    const lock=[425,48,0];
    disc(k,...lock,13,18,"slate");k.rod([425,48,0],[425,48,-31],4,"steel");
    k.path([[416,46,10],[416,58,12],[434,58,12],[434,46,10]],3,"hot");
    k.mark("選んだ傘を放す",[425,58,12],"read");
    if(r)k.rod([X(r.i)-25,67+12*r.ys[0],0],[X(r.i)+25,67+12*r.ys[0],0],2.1,"uv");
    if(show){
      const u=X(i);
      k.rod([u+36,67,0],[u+36,67+12*t*ys[0],0],1.9,"ray");
      k.arrow([u+26,67+12*t*ys[0],15],[u+26,67+12*t*ys[0]+6*ys[0],15],1.8,"sun");
    }
  });

  solid("measure-motion-sensor",(k,q)=>{
    k.view(10,14,[235,120,0],475);
    const {x,t,show,ys,reference:r}=q,face=82,X=s=>face+34*(2+1.7*min(s,8-s));
    const target=show?X(x):X(0),sample=v=>[119+34*v,54,-20];
    track(k,40,432,172,0);
    for(const a of [99,412])k.stand(a,51,-41,178);
    k.box([255,54,-41],334,20,13,"slate");
    for(const v of q.xs)disc(k,...sample(v),4,32,"steel");
    k.box(sample(x),20,26,14,"hot");disc(k,...sample(x),6,23,"brass");
    bind(k,q,"x","測定シャッターを動かす",sample);
    k.box([target+5,124,0],10,89,56,"steel");
    k.box([target+7,166,0],32,12,49,"blue");
    k.box([target+5,83,0],13,8,59,"hot");
    k.box([52,131,0],45,82,55,"slate");
    for(const y of [108,145]){
      axle(k,75,y,0,16,14,"dark");axle(k,81,y,0,11,2,"brass");
      for(const z of [-4,0,4])k.rod([83,y-8,z],[83,y+8,z],1,"steel");
    }
    disc(k,49,110,30,12,9,"ray");k.mark("超音波を発射する",[49,110,35],"read");
    scale(k,82,184,29,34,9,3);
    if(r)k.box([X(r.x),137,-34],3,90,6,"uv");
    if(show){
      const d=34*ys[0]*.17,pass=t<.5?1:-1,u=face+d*(1-abs(2*t-1)),h=pass===1?108:145;
      k.arrow([face,108,0],[face+d*min(2*t,1),108,0],1.7,"glow");
      if(pass===-1)k.arrow([target,145,0],[u,145,0],1.7,"sun");
      k.hoop([u,h,0],11,2.5,"ray",[1,0,0]);
      k.ball([u,h,0],4.4,"chalk");
    }
  });

  solid("measure-reaction-time",(k,q)=>{
    k.view(7,19,[238,116,0],482);
    const {x,t,show,reference:r}=q,s=t*(.8+x/5),br=max(0,s-.8),pos=x*s-2.5*br**2;
    const X=s=>74+s*5.3,b=X(pos),dist=X(x*.8);
    k.box([238,170,2],421,14,102,"slate");
    for(const j of [-42,45])for(let i=0;i<12;i++)k.box([49+i*34,162,j],17,2,2,"steel");
    k.box([X(42),162,1],4,2,99,"chalk");k.box([X(0),162,1],1.8,2,99,"chalk");
    k.stand(313,53,-42,161);k.box([313,70,-38],35,70,25,"dark");
    for(const j of [0,1,2])disc(k,313,49+j*21,-23,9,7,j===0&&show?"laser":j===2&&!show?"glow":"slate");
    // Keep the live red/green lens visible even with labels turned on.
    k.box([346,83,-39],30,25,16,"steel");
    disc(k,346,83,-28,9,9,"copper");
    k.mark("赤信号に切り替える",[346,83,-22],"read");
    k.stand(135,76,-48,161);
    crank(k,q,"x","設定速度の針を動かす",135,76,-21,45,v=>rad(-210+17*(v-8)));
    cart(k,[b-26,162,0],52,"blue");
    k.box([b-25,129,0],28,13,24,"steel");k.box([b-25,130,12],23,9,2,"dark");
    k.box([b-1,144,0],2,11,34,"hot");
    k.box([b-52,143,0],3,8,26,br>0?"laser":"red");
    if(r)k.box([X(r.ys[0]),159,32],4,7,38,"uv");
    if(show){
      k.box([(74+min(b,dist))/2,160,30],min(b,dist)-74,3,12,"sun");
      if(br>0){
        k.box([(b+dist)/2,160,30],b-dist,3,12,"ray");
        for(const z of [-14,14])k.box([(b+dist)/2-40,161,z],b-dist,2,5,"rubber");
      }
      k.box([b,148,23],2,27,3,"glow");
    }
  });

  solid("measure-chase-and-meet",(k,q)=>{
    k.view(1,43,[239,129,6],475);
    const {x,t,reference:r,show}=q,T=x*t,X=s=>50+3.16*s,A=s=>X(16+s*s),B=s=>X(10*s);
    for(const z of [-25,75])track(k,25,446,153,z);
    k.box([235,165,25],421,11,59,"dark");
    for(let n=0;n<=23;n++)k.box([X(5*n),159,25],n%2?1:2,2,n%2?9:20,"steel");
    // Frame selector and spring shutter on the overhead camera.
    for(const u of [155,310])k.stand(u,81,-55,164);
    k.box([229,83,-53],172,57,32,"slate");
    k.box([221,51,-55],42,12,18,"dark");
    crank(k,q,"x","コマ送りダイヤルを回す",183,80,-27,34,v=>rad(-222+26.4*v));
    disc(k,263,84,-27,25,26,"dark");disc(k,263,84,-12,20,6,"blue");
    k.hoop([263,84,-7],13,3,"steel");disc(k,263,84,-5,9,5,show?"ray":"rubber");
    k.rod([291,55,-47],[291,45+5*t,-47],10,"red");
    k.mark("両レーンのシャッターを切る",[291,45+5*t,-47],"read");
    cart(k,[A(T),153,-25],43,"mint");cart(k,[B(T),153,75],43,"hot");
    if(r){
      k.box([A(r.x),156,4],3,6,25,"uv");k.box([B(r.x),156,46],3,6,25,"uv");
    }
    if(show){
      const a=A(T),b=B(T);
      for(const [x,z,end,c] of [[a,-25,19,"glow"],[b,75,31,"sun"]])k.rod([x,125,z],[x,147,end],1.9,c);
      if(abs(a-b)<.001)k.hoop([a,146,25],8,2,"ray",[0,1,0]);
      else k.arrow([b,147,25],[a,147,25],1.9,"ray");
    }
  });

  solid("measure-vernier-micrometer",(k,q)=>{
    k.view(4,7,[232,114,0],458);
    const {x,z,t,show,reference:r}=q,mm=6.4,X=v=>47+mm*v,Z=X(x+z/50);
    k.box([235,79,0],419,43,19,"steel");
    k.box([42,55,0],52,6,18,"slate");
    k.prism([[26,96],[47,96],[47,199],[36,191],[26,146]],0,19,"steel");
    k.prism([[Z,99],[Z+28,99],[Z+25,142],[Z+11,190],[Z,199]],0,20,"steel");
    k.box([Z+155,117,4],331,39,17,"dark");
    k.box([Z+155,139,7],332,9,18,"slate");
    for(let i=0;i<=61;i++){
      const h=i%5?12:24;
      k.box([X(i),98-h/2,10.4],i%5?1.15:1.8,h,1.6,i===x?"copper":"dark");
    }
    for(let i=0;i<=50;i++){
      const h=i%5?12:24;
      k.box([Z+i*mm*.98,100+h/2,13.3],i%5?1.2:2,h,1.6,i===0?"glow":"chalk");
    }
    const jaw=m=>[X(m+z/50)+10,161,14],index=n=>[X(x+n),81,20];
    disc(k,...jaw(x),9,9,"hot");bind(k,q,"x","主尺の整数目盛に合わせる",jaw);
    // The cursor rests over the coincident pair, not over its zero.
    k.box([X(x+z),100,16],3.3,55,3,"sun");disc(k,...index(z),6.2,9,"brass");
    bind(k,q,"z","副尺の一致する目盛を選ぶ",index);
    k.box([394,148,8],31,28,13,"slate");
    const lock=[394,157,16];disc(k,...lock,13,21,"slate");
    k.box([394,157,28],19,5,3,"steel",t*PI*.67);
    k.mark("固定ねじを締める",[394,157,28],"read");
    if(r)k.box([X(r.ys[0]),175,13],1.8,34,3,"uv");
    if(show){
      k.box([47+(Z-47)*t/2,175,0],(Z-47)*t,20,20,"mint");
      if(t===1)k.rod([47,181,12],[Z,181,12],1.6,"glow");
    }
  });

  solid("measure-inertia",(k,q)=>{
    k.view(2,41,[239,130,0],470);
    const {show,t,x,reference:r}=q,u=x*t,X=s=>66+9.55*s,A=s=>X(6*s),B=s=>X(6*s-s*s/2);
    for(const z of [-49,48])track(k,29,442,156,z);
    for(let j=0;j<26;j++){
      k.box([43+15*j,152,48],7,4,24,"copper",0,.32);
      k.box([43+15*j,152,-49],8,3,8,"blue");
    }
    // The sampling gate travels on the frictionless clock lane.
    k.rod([52,85,-73],[428,85,-73],4,"steel");
    for(const a of [52,428])k.stand(a,85,-73,162);
    for(const n of q.xs)disc(k,A(n),85,-73,6,10,"brass");
    k.box([A(x),85,-73],28,21,21,"mint");
    k.box([A(x),85,-51],12,7,36,"slate");
    k.box([A(x),92,-38],10,8,9,"hot");
    bind(k,q,"x","光電ゲートを動かす",s=>[A(s),85,-62]);
    k.rod([40,128,-50],[40,128,48],4,"steel");
    k.rod([40,128,48],[40,128-21*t,81],5,"copper");
    k.ball([40,128-21*t,81],9,"red");k.mark("2台の留め具を外す",[40,128-21*t,81],"read");
    cart(k,[A(u),156,-49],41,"blue");cart(k,[B(u),156,48],41,"hot");
    if(r)k.path([[B(r.x),146,11],[B(r.x),146,5],[A(r.x),146,5],[A(r.x),146,11]],2,"uv");
    if(show){
      for(const [p,z,v,c] of [[A(u),-49,6,"ray"],[B(u),48,6-u,"sun"]]){
        for(let j=0;j<=u;j++)k.ball([z<0?A(j):B(j),150,z+(z<0?24:-24)],2.7,c);
        if(v>1e-4)k.arrow([p-12,114,z],[p-12+6*v,114,z],1.9,c);
        else k.hoop([p-12,114,z],5,1.4,c);
      }
      k.path([[B(u),128,35],[B(u),136,-3],[A(u),136,-3],[A(u),128,-36]],1.8,"glow");
    }
  });

  solid("measure-newton2",(k,q)=>{
    k.view(8,15,[232,124,0],475);
    const {x,t,show,ys,reference:r}=q,u=205,a=show?ys[0]:0;
    k.baseplate(232,185,427,103);
    k.box([229,174,0],394,22,62,"dark");
    // The camera follows the sliding crate. The floor moves left in
    // that frame. The short observation starts with v0=3 m/s.
    for(let n=0;n<18;n++){
      const shift=show?11*(3*t+a*t*t/2):0;
      k.box([43+((21*n+378-shift)%378),162,0],9,3,57,n%3?"slate":"steel");
    }
    k.box([u,128,0],86,65,55,"blue");
    k.box([u,95,0],89,6,58,"steel");
    for(const j of [-29,29])k.box([u+j,126,29],6,62,3,"brass");
    k.box([u,119,29],16,17,4,"dark");k.hoop([u,109,30],6,2,"steel");
    k.rod([248,127,0],[260,127,0],3.5,"steel");
    const handle=v=>[291+8.5*v,127,0];
    k.coil([260,127,0],handle(x),10,8,2,"brass");
    k.rod([291,117,0],[291,137,0],2,"dark");
    k.rod(handle(x),[handle(x)[0],127,22],8,"hot");
    k.hoop([handle(x)[0],127,23],11,3,"hot");
    bind(k,q,"x","ばねばかりのリングを引く",v=>[handle(v)[0],127,23]);
    k.stand(105,86,-23,184);disc(k,105,86,-7,44,24,"slate");
    dial(k,105,86,9,45,show?a*t:null,-3,13,16,"sun",r?.ys[0]);
    k.box([67,146,13],42,27,25,"slate");disc(k,67,146,29,10,10,show?"glow":"red");
    k.mark("加速度計の電源を入れる",[67,146,34],"read");
    if(show){
      k.arrow([160,152,16],[143,152,16],2.4,"red");
      k.arrow([248,152,16],[248+8.5*x,152,16],2.4,"glow");
      if(a)k.arrow([u,67,5],[u+15*a,67,5],2.3,"sun");
      else k.hoop([u,67,5],6,2,"sun");
    }
  });

  solid("measure-incline",(k,q)=>{
    k.view(11,12,[228,122,0],480);
    const {x,z,t,show,ys,reference:r}=q;
    const P=(a,u,h=0,d=0)=>[53+u*cos(rad(a))-h*sin(rad(a)),193-u*sin(rad(a))-h*cos(rad(a)),d];
    const at=(...args)=>P(x,...args),mat=["steel","wood","copper","rubber"][q.j];
    k.baseplate(231,208,421,111);
    k.beam(at(0,-8),at(248,-8),13,58,"slate");
    k.beam(at(0,-1.6),at(248,-1.6),3.2,59,mat);
    for(let u=6;u<246;u+=21-4*q.j)k.beam(at(u,-2,31),at(u+1,-2,31),5,3,"steel");
    disc(k,53,200,0,10,66,"steel");
    const p=at(236,-12);
    k.rod([p[0],208,0],p,4,"chrome");
    k.rod([p[0],208,0],[p[0],(p[1]+208)/2,0],8,"dark");
    disc(k,...at(238,-8,34),10,12,"hot");
    bind(k,q,"x","シュートの上端を持ち上げる",a=>P(a,238,-8,40));
    // Cassettes are actual samples in order of increasing kinetic friction.
    k.box([391,149,-10],65,116,26,"dark");
    const insert=(_,j)=>[391,108+j*27,10];
    q.zs.forEach((v,j)=>k.box(insert(v,j),54,19,27,["steel","wood","copper","rubber"][j]));
    k.box([391,108+27*q.j,26],62,22,4,"mint");
    k.box([391,108+27*q.j,29],50,15,5,mat);
    bind(k,q,"z","シュートの内張りを交換する",(v,j)=>[391,108+j*27,31]);
    k.stand(381,50,-25,207);
    dial(k,381,54,2,43,show?14+(ys[1]-14)*t:null,14,20,12,"ray",r?.ys[1]);
    // Already moving downhill: negative acceleration shortens this
    // interval, without reversing the parcel before the exposure.
    const s=t*.7,u=176-(show?33*(1.2*s+.5*ys[0]*s*s):0);
    k.box(at(u,17),54,34,39,"wood",-rad(x));
    k.box(at(u,17),12,35,40,"ceramic",-rad(x));
    k.box(at(u,15,21),22,17,3,"blue",-rad(x));
    k.box(at(47,-6,32),23,15,9,"dark",-rad(x));
    disc(k,...at(47,-6,40),7,9,show?"glow":"red");
    k.mark("底面のセンサーを作動させる",at(47,-6,44),"read");
    if(show){
      k.arrow(at(u,35),at(u,35+2.15*ys[1]),2.1,"ray");
      k.arrow(at(u,17,27),at(u-13*ys[0],17,27),2,"glow");
    }
  });

  solid("measure-incline-applied-force",(k,q)=>{
    k.view(7,10,[228,121,0],467);
    const {x,t,show,reference:r}=q,a=PI/6;
    const at=(s,h=0,z=0)=>[52+s*cos(a)-h*sin(a),198-s*sin(a)-h*cos(a),z];
    k.baseplate(233,211,419,112);
    k.beam(at(0,-8),at(312,-8),16,54,"wood");
    k.beam(at(0,-1),at(312,-1),3,55,"slate");
    for(const u of [12,292]){
      const top=at(u,-14);
      k.box([top[0],(210+top[1])/2,0],14,211-top[1],53,"slate");
    }
    k.box(at(112,19),63,38,43,"mint",-a);
    k.box(at(112,19,23),19,35,4,"steel",-a);
    k.rod(at(144,19),at(155,19),3,"chrome");
    const end=v=>183+5.75*v;
    k.coil(at(155,19),at(end(x),19),9,8,2,"copper");
    k.beam(at(end(x),19),at(306,19),5,9,"chrome");
    k.beam(at(306,1),at(306,34),10,26,"dark");
    disc(k,...at(end(x),19,10),9,22,"hot");
    bind(k,q,"x","斜面に沿ってばねを引く",v=>at(end(v),19,21));
    k.stand(374,126,-12,210);
    dial(k,374,128,5,53,show?(9.8-x)*t:null,-8,8,16,"sun",r?9.8-r.x:null);
    k.path([at(112,-14,-17),[188,202,-17],[371,202,-17],[371,160,-17]],2,"rubber");
    k.rod(at(55,-8,27),at(55+13*t,19,32),4,"steel");
    k.ball(at(55+13*t,19,32),8,"red");k.mark("せん断力センサーをつなぐ",at(55+13*t,19,32),"read");
    if(show){
      k.arrow(at(112,20,31),at(112+4*x,20,31),2.1,"glow");
      k.arrow(at(112,20,31),at(112-4*9.8,20,31),2.1,"sun");
      if(x!==9.8)k.arrow(at(112,46),at(112+4*(9.8-x),46),2.3,"laser");
      else k.hoop(at(112,46),7,2,"laser");
    }
  });

  solid("measure-table-hanger",(k,q)=>{
    k.view(12,11,[225,118,0],464);
    const {x,t,show,ys,reference:r}=q,d=show?26*ys[0]*t*t:0,l=122+d,h=99+d;
    k.box([185,76,0],286,17,79,"wood");k.box([185,67,0],286,4,80,"slate");
    for(const u of [62,306]){
      k.box([u,142,0],16,116,69,"steel");k.box([u,205,0],30,11,80,"dark");
    }
    k.box([l,46,0],74,38,51,"mint");k.box([l,46,27],30,21,4,"steel");
    k.box([327,67,-13],60,14,14,"slate");
    pulley(k,351,61,0,15,d/15);
    k.path([[l+37,46,0],[351,46,0],...curve(10,s=>polar(351,61,0,15,-PI/2+PI*s/2)),[366,h,0]],1.5,"ceramic");
    for(const p of [-23,23])k.rod([366,h,0],[366+p,h+18,0],1.7,"steel");
    k.box([366,h+61,0],59,5,44,"dark");
    for(const p of [-27,27])k.box([366+p,h+39,0],5,43,44,"steel");
    k.box([366,h+39,22],51,43,2,"glass");
    k.box([366,h+58-8*x,0],48,16*x,37,"brass");
    const level=v=>[366,h+58-16*v,23];
    k.box(level(x),48,3,4,"sun");
    // Set the mass on the dosing cylinder fixed to the table.
    // The sand level on the moving basket repeats this calibration.
    k.box([368,50,-35],125,10,12,"slate");
    k.rod([424,31,0],[424,134,0],17,"glass");
    k.rod([424,134,0],[424,146,0],17,"steel",6);
    k.path([[424,146,0],[406,146,-14],[385,115,0]],3.2,"copper");
    const valve=m=>[424,155-47*m,16];
    k.rod([424,132,0],[424,155-47*x,0],13,"brass");
    k.box(valve(x),36,9,8,"hot");
    for(const m of q.xs)k.box([442,155-47*m,17],6,1.3,2,"steel");
    bind(k,q,"x","つりかごの砂の量を変える",valve);
    if(r)k.box([366,h+58-16*r.x,26],48,2,3,"uv");
    k.rod([74,67,22],[74,45-18*t,22],4,"steel");
    k.rod([74,45-18*t,22],[86-9*t,45-18*t,22],5,"dark");
    disc(k,74,45-18*t,27,8,16,"red");k.mark("木片のストッパーを上げる",[74,45-18*t,35],"read");
    if(show){
      if(d>0)k.arrow([l+43,27,0],[l+43+27*ys[0],27,0],2,"glow");
      else k.hoop([l+44,27,0],7,2,"sun");
      k.box([l,68,42],3,10,3,"glow");
    }
  });

  solid("measure-rope-over-edge",(k,q)=>{
    // Look along the edge so the nearest hanging knot clears the ruler.
    k.view(24,26,[228,122,0],478);
    const {x,z,show,t,ys,reference:r}=q,X=331,Y=57,s=37;
    const head=l=>[X-s*(l-z),Y,0],tail=h=>[X,Y+s*h,0];
    k.box([177,70,0],300,14,67,"wood");
    k.box([177,62,0],300,4,66,"steel");
    for(const u of [48,298])k.box([u,145,0],16,137,58,"slate");
    k.box([213,218,0],390,9,84,"dark");
    scale(k,53.5,73,35,s/2,15,2);
    k.box([383,132,0],24,167,8,"dark");
    for(let n=0;n<=8;n++)k.box([378,Y+n*s/2,5],n%2?9:19,2,2,"chalk");
    // Ideal sharp corner. Keep material knots in rope coordinates, so
    // moving the hanging end also changes the last mark on the table.
    k.rod(head(x),[X,Y,0],3.5,"mint");k.rod([X,Y,0],tail(z),3.5,"hot");
    for(let n=0;n<=x;n++){
      const p=n<=x-z?[X-s*(x-z-n),Y,0]:tail(n-(x-z));
      k.ball(p,n===0||n===x?7.6:4.7,n===0||n===x?"brass":"ceramic");
    }
    bind(k,q,"x","机上でロープを継ぎ替える",head);bind(k,q,"z","端の結び目を下ろす",tail);
    k.rod([322,70,-16],[322-14*t,42,-16],4,"steel");
    k.rod([322-14*t,42,-16],[322-14*t,42,10],5,"red");
    const handle=[247,131-22*t,34];
    k.rod([322,70,-16],[310,82,34],3,"steel");
    k.rod([310,82,34],handle,4,"copper");
    disc(k,...handle,10,23,"red");k.mark("机の端のロープ留めを外す",handle,"read");
    if(r)k.rod([352,Y+17*r.ys[0],12],[373,Y+17*r.ys[0],12],2,"uv");
    if(show)k.arrow([361,Y,12],[361,Y+17*ys[0]*t,12],2.5,"glow");
  });

  solid("measure-friction",(k,q)=>{
    k.view(8,15,[236,131,0],470);
    const {x,show,t,ys,reference:r}=q,d=show?17*(x-ys[0])*t*t/2:0,l=230+d;
    k.baseplate(235,202,425,100);
    k.box([238,188,0],385,23,72,"wood");k.box([238,174,0],387,6,75,"slate");
    k.box([l,145,0],72,52,50,"mint");k.box([l,168,0],73,6,52,"dark");
    k.box([l,142,26],24,25,4,"steel");
    // A load-setting plunger drives the actuator. The piston follows
    // contact, including when kinetic friction is less than the thrust.
    const input=v=>[44+5.9*v,145,0];
    axle(k,122,145,0,20,92,"blue");
    axle(k,181+d/2,145,0,8,26+d,"chrome");
    k.rod(input(x),[147,145,0],12,"steel");
    axle(k,...input(x),25,8,"hot");bind(k,q,"x","推力調節ピストンを押し込む",v=>[input(v)[0],145,21]);
    for(let i=0;i<=6;i++)k.box([44+14.75*i,169,23],2,4,6,"chalk");
    k.stand(346,44,-20,179);
    dial(k,346,44,3,48,show?ys[0]*(1-(1-t)**3):null,0,10,20,"laser",r?.ys[0]);
    k.box([190,187,41],46,22,12,"dark");
    k.rod([190,187,48],[180+21*t,187,65],5,"copper");
    k.ball([180+21*t,187,65],9,"red");k.mark("押し棒のバルブを開く",[180+21*t,187,65],"read");
    if(show){
      k.arrow([l-31,103,0],[l-31+9*x,103,0],2.25,"glow");
      k.arrow([l,166,31],[l-9*ys[0],166,31],2.25,"laser");
      k.box([l-34,179,39],3,13,2,"glow");
    }
  });

  solid("measure-wall-friction",(k,q)=>{
    k.view(14,12,[225,119,0],474);
    const {x,t,show,ys,reference:r}=q,dy=show&&ys[0]<0?42*t*t:0;
    k.baseplate(228,207,422,110);
    k.box([299,113,0],31,183,82,"slate");
    for(let j=0;j<14;j++)k.box([284,28+12.7*j,0],5,6,79,"steel");
    k.box([270,100+dy,0],23,88,68,"mint");
    k.box([270,100+dy,35],21,76,3,"ceramic");
    k.box([270,77+dy,37],16,16,2,"blue");
    k.box([172,151,0],19,109,28,"steel");
    axle(k,198,101,0,9,98,"chrome");axle(k,251,101,0,18,14,"dark");
    k.coil([177,101,0],[238,101,0],14,9,2.2,"copper");
    k.box([126,99,0],103,19,20,"slate");
    crank(k,q,"x","水平クランプを締める",91,99,22,51,v=>rad(-212+(v-25)*6.9));
    // Compare the maximum sustainable friction and the weight. The red
    // column is capacity, not the static friction actually exerted.
    const Y=f=>181-5.8*f;
    k.box([369,118,-8],70,161,12,"dark");
    for(let n=0;n<=24;n+=2)k.box([350,Y(n),0],n%4?9:19,2,2,"steel");
    k.box([372,Y(19.6),4],56,3,6,"sun");
    if(r)k.box([369,Y(19.6+r.ys[0]),9],48,3,5,"uv");
    if(show){
      const h=5.8*(ys[0]+19.6)*t;
      k.box([380,181-h/2,4],15,h,7,"red");
      k.arrow([199,101,31],[199+1.12*x,101,31],2.3,"ray");
    }
    k.rod([243,207,0],[243,147+44*t,0],5,"steel");
    k.box([255,148+44*t,0],38,7,45,"brass");
    k.rod([242,192,0],[216,181,42],4,"chrome");
    k.ball([216,181,42],8,"hot");k.mark("パネルの下の支えを引き抜く",[216,181,42],"read");
  });

  solid("measure-stacked-block-friction",(k,q)=>{
    k.view(9,11,[234,113,0],477);
    const {x,z,t,show,ys,reference:r}=q;
    track(k,32,438,179,0);cart(k,[239,179,0],157,"blue");
    for(let n=0;n<x;n++){
      const h=141-19*n;
      k.box([233,h,0],83,18,48,"wood");
      k.box([233,h,25],27,8,3,"brass");
      for(const d of [-33,33])k.box([233+d,h,25],5,19,3,"dark");
    }
    const cap=m=>[233,148-19*m,0];
    k.box(cap(x),89,6,52,"hot");
    k.hoop([233,139-19*x,0],8,2.2,"steel");
    bind(k,q,"x","荷台に分銅を積む",m=>[233,140-19*m,0]);
    k.box([90,161,0],86,29,30,"steel");
    k.box([147,161,0],28,11,22,"dark");
    const thrust=f=>[54+5.2*(f-12),161,21];
    k.box([95,161,16],91,7,4,"slate");k.box(thrust(z),13,26,9,"mint");
    bind(k,q,"z","押す力の調整ピンを動かす",thrust);
    k.stand(391,121,-9,177);
    k.box([391,126,0],38,47,31,"slate");
    k.rod([391,120,0],[391,100+25*t,27],5,"chrome");
    k.ball([391,100+25*t,27],10,"red");k.mark("負荷試験のリンクをつなぐ",[391,100+25*t,27],"read");
    k.path([[391,150,0],[391,165,0],[318,165,0]],4,"steel");
    // A proposed coupled motion, not an invented post-slip trajectory.
    // The cap is the upper surface friction limit, not a velocity gate.
    if(show){
      const lim=3.92*x,f=ys[1],a=ys[0];
      k.arrow([195,39,0],[195+21*a*t,39,0],2.7,"ray");
      k.box([233+7*lim,147,38],3,27,4,"chalk");
      k.arrow([233,147,34],[233+7*f*t,147,34],2.6,f<=lim?"glow":"laser");
      k.arrow([146,162,35],[146+4*z*t,162,35],2.2,"sun");
    }
    if(r)k.box([195+21*r.ys[0],39,0],4,21,4,"uv");
  });

  solid("measure-two-rope-equilibrium",(k,q)=>{
    k.view(5,8,[238,117,0],460);
    const {x,z,t,ys,reference:r,show}=q,X=236,Y=155;
    const point=(d,a,l,b=0)=>[X+d*l*cos(rad(a)),Y-l*sin(rad(a)),b];
    k.baseplate(236,222,418,95);
    for(const d of [-1,1]){
      const left=d<0,v=left?x:z,key=left?"x":"z",c=left?"mint":"hot";
      k.stand(X+d*170,42,-30,222);
      for(const a of [17,53])k.rod([X+d*170,93,-30],point(d,a,136,-30),4,"slate");
      k.path(curve(30,s=>point(d,10+72*s,136,-30)),5,"steel");
      for(const a of q[key+"s"])k.rod(point(d,a,126,-30),point(d,a,145,-30),2,"brass");
      const eye=point(d,v,136);
      disc(k,...point(d,v,136,-15),9,38,c);
      k.hoop(eye,9,3,c);
      k.rod([X,Y,0],eye,1.7,"ceramic");
      bind(k,q,key,left?"左フックを動かす":"右フックを動かす",a=>point(d,a,136,5));
      if(show)k.arrow([X,Y,10],point(d,v,2*(left?ys[0]:ys[1])*t,10),2.8,left?"glow":"sun");
      if(r){
        const ang=left?r.x:r.z;
        k.rod([X,Y,-9],point(d,ang,2*r.ys[left?0:1],-9),1.7,"uv");
      }
    }
    k.hoop([X,Y,0],8,3,"brass");k.rod([X,Y+5,0],[X,Y+18,0],5,"steel");
    k.rod([X,Y+17,0],[X,Y+40,0],14,"dark",27);
    k.rod([X,Y+40,0],[X,Y+43,0],25,show?"sun":"steel");
    k.rod([X,222,0],[X,199+20*t,0],10,"slate");
    k.box([X,199+20*t,0],55,5,40,"brass");k.mark("支持台を下げる",[X,199+20*t,20],"read");
    if(show&&t>0)k.rod([X,218,0],[X,219,0],33*t,"sun");
  });

  solid("measure-conveyor-friction",(k,q)=>{
    k.view(8,15,[232,117,0],471);
    const {x,t,show,ys,reference:r}=q,u=x-3,tau=abs(u)/3,h=min(t,tau);
    // Use the same one-second camera and a constant 3 m/s² magnitude
    // for the illustrative slipping interval; the total heat is independent
    // of that magnitude. Motion continues at belt speed after locking.
    const slip=u*h-sign(u)*1.5*h*h,b=96+60*(3*t+slip);
    const heat=show?ys[0]-max(0,abs(u)-3*t)**2:0;
    k.box([235,170,0],363,49,64,"dark");
    for(const a of [52,417]){
      disc(k,a,170,0,25,66,"rubber");pulley(k,a,170,34,20,180*t/25);
      k.box([a,201,0],27,15,62,"slate");
    }
    for(let j=0;j<17;j++)k.box([56+((j*21+180*t)%357),146,0],13,4,63,"blue");
    k.stand(93,70,-39,180);
    crank(k,q,"x","送りローラーを回す",93,68,-13,42,v=>rad(-208+40*v));
    k.box([b,124,0],59,40,43,"wood");
    for(const d of [-22,22])k.box([b+d,124,0],6,43,45,"steel");
    k.box([b,124,23],24,16,2,"ceramic");
    k.box([b,134,26],56,5,4,"dark");
    k.rod([51,168,43],[51,168,54],8,"steel");k.hoop([51,168,54],9,3,"hot");
    k.mark("ベルトのクラッチをつなぐ",[51,168,54],"read");
    scale(k,187,175,33,20,9,3);
    if(r)k.box([187+20*r.ys[0],175,37],3,20,3,"uv");
    if(show){
      k.box([187+20*heat,175,40],5,23,3,heat<1e-8?"glow":"laser");
      k.arrow([b-28,91,0],[b-28+14*(3+sign(u)*max(0,abs(u)-3*t)),91,0],2.4,"sun");
      k.arrow([b-28,156,36],[b+14,156,36],2.3,"ray");
      k.box([96+180*t,144,34],3,12,3,"chalk");
      if(heat>0)k.box([b-28+3*heat,134,29],6*heat,4,2,"laser");
    }
  });

  solid("measure-atwood",(k,q)=>{
    k.view(8,7,[225,139,0],445);
    const {x,t,show,ys,reference:r}=q,d=3.5*(2*x-10)*t*t;
    k.baseplate(225,210,395,98);
    k.stand(202,35,-30,209);
    k.box([202,52,-20],32,22,38,"dark");
    pulley(k,202,57,0,54,-d/54);
    k.path([[148,164+d,0],...curve(30,s=>polar(202,57,0,54,PI+PI*s)),[256,164-d,0]],1.8,"ceramic");
    for(const v of [-1,1]){
      const m=v<0?x:10-x,u=202+54*v,h=164-v*d;
      k.rod([u,h,0],[u,h+4,0],25,"dark");
      for(let j=0;j<m;j++)k.rod([u,h-6*j,0],[u,h-6*j-5.5,0],20,v<0?"mint":"hot");
      k.rod([u,h-6*m+1,0],[u,h-6*m-2,0],22,"steel");
      if(show&&m!==5)k.arrow([u+v*34,h-16,0],[u+v*34,h-16+sign(m-5)*25,0],2.3,"ray");
    }
    bind(k,q,"x","左右の皿で分銅を移し替える",v=>[148,164+d-6*v,19]);
    k.stand(352,102,-12,209);
    dial(k,352,95,5,49,show?ys[0]*t:null,0,50,20,"sun",r?.ys[0]);
    k.path([[202,67,-25],[202,42,-25],[351,42,-25],[351,95,-25]],2,"rubber");
    k.rod([202,57,11],[213+11*t,51-10*t,23],4,"steel");
    k.ball([213+11*t,51-10*t,23],9,"red");
    k.mark("滑車のブレーキを解除する",[213+11*t,51-10*t,23],"read");
  });

  solid("measure-newton3",(k,q)=>{
    k.view(9,15,[236,130,4],472);
    const {x,t,show,ys,reference:r}=q,forces=[90,100,80,60],F=forces[x];
    const u=t/.45,travel=9*(u<=1?u*u:2*u-1),colors=["red","blue","hot","mint"];
    const labels=["赤の選手のチップ","青の選手のチップ","黄の選手のチップ","緑の選手のチップ"];
    k.box([239,179,0],416,19,101,"slate");k.box([239,166,0],415,9,102,"glass");
    for(let j=0;j<4;j++){
      const X=91+j*96;
      k.box([X,194,52],65,34,25,j===x?"steel":"dark");
      k.box([X,194,66],55,24,6,colors[j]);
      disc(k,X-18,194,71,5,7,j===x?"glow":"steel");
    }
    bind(k,q,"x",labels[q.i],(_,j)=>[91+j*96,194,71]);
    // Articulate the elbows: the palms stay in contact until release.
    // Mirror the acceleration of the 60 kg partner from the same force.
    let trigger;
    for(const d of [-1,1]){
      const a=!show?0:d<0?ys[0]:F/60,c=d<0?colors[x]:"ceramic";
      const p=239+d*(34+a*travel),hand=u<=1?239:p-d*(34+9*a);
      if(d<0)trigger=[hand+3*d,95,10];
      const palm=hand+3*d,dx=palm-p,reach=hypot(dx,11);
      const lift=sqrt(max(0,27**2-reach**2/4))/reach;
      const elbowX=(p+palm)/2+11*d*lift,elbowY=89.5+abs(dx)*lift;
      k.ball([p,64,0],10.5,"ceramic",12,10);
      k.ball([p,58,0],11,c,8,11);
      k.rod([p,78,0],[p+7*d,117,0],13,c,10);
      k.box([p,69,9],12,4,3,"dark");
      for(const v of [-1,1]){
        const ankle=p+d*9+v*18,j=10*v;
        k.rod([p,84,j],[elbowX,elbowY,j],4.4,c);
        k.rod([elbowX,elbowY,j],[palm,95,j],4.3,c);
        k.ball([hand+3*d,95,j],4,"dark");
        k.path([[p+7*d,116,5*v],[p+8*d+v*12,134,j],[ankle,149,j]],5,"dark");
        k.box([ankle,151,j],22,9,12,"rubber");
        k.box([ankle,159,j],25,4,3,"chrome");
      }
      if(show){
        if(u<=1)k.arrow([239+7*d,33,0],[239+d*(7+F),33,0],2.4,d<0?"sun":"ray");
        k.rod([239+d*34,161,26],[p,161,26],2,d<0?"sun":"ray");
      }
    }
    k.mark("両手で押し合う",trigger,"read");
    if(r)k.box([205-9*(2/.45-1)*r.ys[0],161,26],3,4,19,"uv");
  });
})(window.ProbeLab);
