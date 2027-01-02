/* Mechanics measuring benches · 49–72 */
(function(kit){
  "use strict";
  const {solid}=kit.spatial;
  const {PI,sin,cos,atan2,sqrt,hypot,min,max,abs,acos}=Math;
  const {turn,rad,curve,lerp,clip,polar,bind,disc,pulley,track,cart,scale,dial,crank,windowDigits}=kit.measureMechTools;

  solid("measure-work-power",(k,q)=>{
    k.view(6,14,[230,119,0],478);
    const {x,t,ys,show,reference:r}=q,V=[1,1,1.5,2,2.5,3],A=[0,30,45,60,45,60].map(rad);
    const p=118+59*V[x]*t,hand=i=>polar(p+29,140,14,54+32*V[i],-A[i]);
    k.box([236,185,0],395,12,69,"slate");
    for(let j=0;j<17;j++)k.box([51+23*j,177,0],13,3,62,"steel");
    k.box([p,147,0],65,45,40,"mint");
    for(const n of [-20,20]){
      k.box([p+n,147,0],6,46,42,"dark");
      disc(k,p+n,172,0,7,33,"rubber");disc(k,p+n,172,18,3,4,"brass");
    }
    for(const v of [-1,1])k.box([p+v*32,147,20],5,34,4,"steel");
    k.box([p,120,0],24,6,13,"dark");
    // Each detent specifies a paired speed and angle. Reach identifies
    // the gearing only; it is not the length of the 20 N force vector.
    k.rod([p+29,140,14],hand(x),2.8,"steel");
    const slot=q.xs.map(i=>[...hand(i).slice(0,2),-9]);
    k.path(slot,4.3,"slate");
    for(const j of [0,2,5])k.rod([p+29,140,-9],slot[j],1.8,"slate");
    for(let j=0;j<6;j++){
      k.rod(slot[j],hand(j),2,"steel");disc(k,...hand(j),4.2,4,"brass");
    }
    disc(k,...hand(x),9,17,"hot");
    bind(k,q,"x","牽引ハンドルの位置を選ぶ",hand);
    k.box([p,148,25],22,20,7,"slate");disc(k,p,148,31,7,8,"red");
    k.mark("車輪のロックを外す",[p,148,35],"read");
    k.stand(69,63,-34,179);
    dial(k,69,63,-9,43,show?ys[0]:null,0,40,16,"sun",r?.ys[0]);
    if(show){
      k.arrow([p+29,140,24],polar(p+29,140,24,72,-A[x]),2.4,"sun");
      k.arrow([p-33,148,23],[p-33-72*cos(A[x]),148,23],2.4,"laser");
      k.arrow([p,200,37],[p+29*V[x],200,37],2.1,"ray");
    }
  });

  solid("measure-work-energy",(k,q)=>{
    k.view(7,13,[234,120,0],471);
    const {x,t,show,reference:r}=q,s=x*t,F=16-2*s,E=5+10*s-s*s,X=d=>80+35*d,p=X(s);
    track(k,38,425,150,0);cart(k,[p,150,0],43,"mint");
    k.box([418,129,0],25,55,43,"slate");
    k.rod([p+21,132,0],[p+26,132,0],3,"chrome");
    k.coil([p+26,132,0],[409,132,0],7,12,1.5,"brass");
    k.rod([63,89,-25],[393,89,-25],3,"steel");
    for(const a of [62,395])k.stand(a,86,-26,151);
    for(const v of q.xs)disc(k,X(v),89,-25,4,7,"steel");
    k.box([X(x),89,-25],17,17,16,"hot");
    k.box([X(x),89,1],14,8,52,"steel");
    k.box([X(x),100,23],10,27,9,"blue");
    bind(k,q,"x","測定ゲートを動かす",v=>[X(v),91,23]);
    k.rod([48,163,28],[48,137+23*t,31],4,"steel");
    disc(k,48,137+23*t,34,8,11,"red");k.mark("牽引ロープを解放する",[48,137+23*t,40],"read");
    k.box([230,198,0],354,37,32,"dark");
    scale(k,80,207,18,10,30);
    if(r)k.box([80+10*r.ys[0],193,21],3,19,4,"uv");
    if(show){
      k.box([80+5*E,192,18],10*E,10,3,"mint");
      k.box([80+10*E,193,25],3,21,3,"glow");
      k.arrow([p+21,66,0],[p+21+6*F,66,0],2.3,"sun");
      k.arrow([p-21,66,0],[p-57,66,0],2.3,"laser");
    }
  });

  solid("measure-energy-track",(k,q)=>{
    k.view(9,12,[231,115,0],472);
    const {x,t,show,ys,reference:r}=q,Y=190,U=h=>Y-32*h,start=U(x);
    const a=atan2(32*x,125),b=atan2(96,127);
    k.baseplate(232,209,422,100);
    for(const z of [-14,14]){
      k.path([[49,start+3,z],[174,Y+3,z],[247,Y+3,z],[374,U(3)+3,z],[428,U(3)+3,z]],3,"steel");
    }
    for(const [u,h] of [[49,start],[174,Y],[247,Y],[374,U(3)],[424,U(3)]]){
      k.box([u,(h+209)/2+4,0],10,202-h,39,"slate");
    }
    k.box([210,Y+4,0],69,6,23,"red");
    for(let i=0;i<6;i++)k.box([179+12*i,Y+6,18],6,5,4,"copper");
    k.box([49,start+5,0],21,12,49,"hot");
    bind(k,q,"x","出発台の高さを変える",h=>[49,U(h)+5,25]);
    k.rod([145,201,0],[145,166+18*t,31],4,"steel");
    disc(k,145,166+18*t,34,9,9,"red");k.mark("坂の上の台車を放す",[145,166+18*t,39],"read");
    // The brake consumes the equivalent of 0.5 m of potential height.
    // Stop the replay at the first turning point, or at the summit.
    const reach=(x-.5)/3,run=1-sqrt(max(0,1-1/reach));
    const up=t===1?min(1,reach):reach*(1-(1-run*clip((t-.55)/.45))**2);
    if(t<.36){
      const d=(t/.36)**2;
      cart(k,[49+125*d,lerp(start,Y,d),0],34,"blue",a);
    }else if(t<.55)cart(k,[174+73*(t-.36)/.19,Y,0],34,"blue");
    else cart(k,[247+127*up,Y-96*up,0],34,"blue",up===1?0:-b);
    k.rod([406,45,0],[406,187,0],2,"steel");
    for(let i=-3;i<=5;i++)k.box([411,U(3+i*.5),0],i?11:22,2,4,i?"steel":"chalk");
    if(r)k.box([406,U(r.x-.5),9],25,4,5,"uv");
    if(show){
      const end=U(3+ys[0]/19.6);
      k.box([406,end,15],25,4,5,"glow");
      if(ys[0]!==0)k.arrow([394,U(3),15],[394,end,15],1.6,ys[0]>0?"glow":"laser");
      else k.hoop([394,end,15],5,1.4,"glow");
    }
  });

  solid("measure-potential",(k,q)=>{
    k.view(8,12,[234,118,0],467);
    const {x,z,show,t,ys,reference:r}=q,X=207,Y=186,g=9.8,omega=sqrt(x);
    // Motion under contact: d=(z-g/k)(1-cos(ωt)). Switch to free flight
    // at the natural length, with velocity from the remaining energy.
    const apart=acos(-g/(x*z-g))/omega,out=sqrt(x*z*z-2*g*z),elapsed=t*(apart+out/g);
    const d=elapsed<=apart?(z-g/x)*(1-cos(omega*elapsed)):
      z+out*(elapsed-apart)-g*(elapsed-apart)**2/2;
    const seat=s=>Y-118*(.8-s),h=seat(z-min(d,z)),D=v=>190-17*v;
    k.baseplate(231,202,415,95);
    k.box([X,194,0],76,15,58,"slate");
    k.coil([X,Y,0],[X,h,0],18,10,1.6+.35*q.i,"brass");
    k.box([X,h,0],48,5,41,"steel");
    k.rod([X,186,22],[X,71,22],1.5,"dark");
    k.box([X,seat(z),25],32,7,9,"hot");
    bind(k,q,"z","ばねの受け皿を押し下げる",v=>[X,seat(v),30]);
    for(const s of q.zs)k.box([X+35,seat(s),0],9,2,6,"steel");
    k.rod([X+35,75,0],[X+35,195,0],2,"slate");
    if(elapsed<=apart)k.ball([X,h-15,0],12,"mint");
    const labels=["細い線のばね","軽荷重用ばね","太い線のばね","重荷重用ばね"];
    k.box([90,114,-8],92,153,24,"dark");
    for(let i=0;i<4;i++){
      const y=56+38*i;
      k.coil([60,y,16],[123,y,16],9,9,1.6+.35*i,"brass");
      k.box([55,y,16],8,28,25,i===q.i?"mint":"steel");
    }
    bind(k,q,"x",labels[q.i],(_,i)=>[86,56+38*i,26]);
    k.box([360,107,0],80,183,18,"slate");
    for(let n=0;n<=18;n++)k.box([382,D(n/2),10],n%2?11:24,n%2?1:2,2,"chalk");
    k.box([344,111,11],32,164,3,"dark");
    if(r)k.box([360,D(r.ys[0]),16],65,3,3,"uv");
    if(show)k.ball([344,D(d),18],7,"glow");
    k.rod([271,197,0],[271,91,0],5,"steel");
    const latch=[271+17*t,83,14];
    k.rod([271,99,0],latch,5,"chrome");
    disc(k,...latch,9,17,"red");k.mark("受け皿の留め具を外す",latch,"read");
  });

  solid("measure-conservative",(k,q)=>{
    k.view(-33,22,[231,129,9],409);
    const {x,t,show,ys,reference:r}=q,S=46,H=184;
    const A=[179,H,-72],B=[179+2*S,H-2*S,-72],mid=v=>[179+S,H-S,-72+S*sqrt(v*v/4-2)];
    const M=mid(x),p=(t<.5?A:M).map((c,i)=>lerp(c,(t<.5?M:B)[i],t<.5?2*t:2*t-1));
    k.box([189,203,28],298,13,271,"slate");
    k.box([B[0],145,-83],68,106,62,"wood");
    k.box([A[0],192,-83],68,14,62,"steel");
    k.rod([M[0],196,-53],[M[0],196,154],5,"chrome");
    k.rod([M[0],196,M[2]],M,6,"chrome");
    k.rod(A,M,4,"brass");k.rod(M,B,4,"brass");
    k.ball(M,9,"hot");
    bind(k,q,"x","経路の中継支柱を動かす",mid);
    k.box([p[0],p[1]-20,p[2]],30,32,31,"mint");
    k.box([p[0],p[1]-20,p[2]],7,33,32,"dark");
    k.stand(67,81,-85,196);
    dial(k,67,77,-69,45,show?ys[0]*t:null,0,80,16,"sun",r?.ys[0]);
    k.rod([B[0]+18,92,-81],[B[0]+18,44,-81],4,"chrome");
    k.rod([B[0]+18,51,-81],[B[0]+18,51,-59],10,"red");
    k.mark("運搬ウインチを起動する",[B[0]+18,51,-59],"read");
    if(r)k.path([A,mid(r.x),B],1.8,"uv");
  });

  solid("measure-work-angle",(k,q)=>{
    k.view(4,10,[232,120,0],475);
    const {x,t,show,ys,reference:r}=q,p=153+141*t,H=139;
    const pt=(v,l=102,d=0)=>polar(p,H,d,l,-rad(v));
    track(k,32,434,170,0);cart(k,[p,170,0],65,"blue");
    k.box([p,H,0],46,26,23,"steel");
    k.beam(pt(0,102,-24),pt(180,102,-24),6,6,"slate");
    k.path(curve(48,u=>pt(180*u,102,-24)),2,"slate");
    for(const a of q.xs)k.rod(pt(a,96,-24),pt(a,109,-24),1.5,"chrome");
    k.rod([p,H,0],pt(x),3.4,"brass");
    disc(k,p,H,0,10,33,"dark");disc(k,...pt(x),9,17,"hot");
    bind(k,q,"x","力を加える向きを変える",v=>pt(v,102,9));
    k.box([425,122,0],25,92,33,"slate");
    k.rod([425,106,0],[425,86+34*t,19],6,"steel");
    k.ball([425,86+34*t,19],9,"red");k.mark("ステージを3 m動かす",[425,86+34*t,19],"read");
    scale(k,84,199,29,12,24,4);
    k.box([228,199,31],3,24,4,"chalk");
    if(r)k.box([228+r.ys[0],199,34],4,20,4,"uv");
    if(show){
      const X=p+102*cos(rad(x));
      k.rod(pt(x,102,11),[X,H,11],1.5,"steel");
      if(x===90)k.hoop([p,H,19],6,2,"glow");
      else k.arrow([p,H,19],[X,H,19],2.3,x<90?"glow":"laser");
      k.box([228+t*ys[0],199,38],5,20,4,"glow");
      k.arrow([153,175,33],[p,175,33],2,"ray");
    }
  });

  solid("measure-power-lab",(k,q)=>{
    k.view(8,10,[235,115,0],471);
    const {x,t,show,ys,reference:r}=q,E=[60,90,50,80,120],N=[8,3,10,4,6],T=[4,2,5,2,8];
    const labels=["8箱の伝票","3箱の伝票","10箱の伝票","4箱の伝票","6箱の伝票"];
    const s=min(8*t,T[x]),h=158-84*s/T[x];
    for(const u of [54,282]){
      k.box([u,101,-19],12,161,32,"slate");
      k.rod([u,21,0],[u,183,0],4,"chrome");
      pulley(k,u,25,0,11,-(158-h)/11);
      k.rod([u+11,25,0],[u+11,h,0],1.8,"ceramic");
    }
    k.box([168,23,-16],243,11,21,"steel");
    k.box([172,h+5,0],246,10,55,"mint");
    for(let n=0;n<N[x];n++){
      const u=175+21*(n-(N[x]-1)/2),v=E[x]*.3;
      k.box([u,h-v/2,0],19,v,28,"wood");
      k.box([u,h-v/2,0],4,v+1,29,"ceramic");
    }
    k.stand(374,77,-15,199);
    dial(k,374,69,2,49,show?ys[0]:null,0,180,18,"glow",r?.ys[0]);
    windowDigits(k,374,144,0,show?s.toFixed(1):"-.-",1.1);
    k.box([235,201,15],415,31,69,"slate");
    for(let j=0;j<5;j++){
      const u=75+80*j;
      k.box([u,201,51],71,29,6,j===x?"blue":"dark");
      for(let n=0;n<N[j];n++)k.box([u+6*(n-(N[j]-1)/2),208-.075*E[j],56],4,.15*E[j],4,"hot");
    }
    bind(k,q,"x",labels[q.i],(_,j)=>[75+80*j,201,57]);
    disc(k,54,25,13,8,15,"red");k.mark("巻き上げ機のロックを外す",[54,25,21],"read");
  });

  solid("measure-friction-thermal",(k,q)=>{
    k.view(9,14,[230,122,0],477);
    const {x,t,show,ys,reference:r}=q,X=s=>61+37*s,p=X(x*min(1,t/.8));
    k.baseplate(233,191,425,104);
    k.box([228,158,0],389,19,62,"slate");
    k.box([228,147,0],391,4,56,"dark");
    scale(k,61,162,33,18.5,18,2);
    k.box([p,129,0],40,32,37,"wood");
    k.box([p,129,20],9,27,4,"steel");
    for(const u of [43,414])k.stand(u,85,-38,184);
    k.rod([46,88,-37],[414,88,-37],4,"chrome");
    k.box([X(x),88,-34],23,25,21,"blue");
    k.rod([X(x),88,-28],[X(x),88,19],5,"steel");
    k.rod([X(x),87,19],[X(x),105,19],8,"hot",12);
    bind(k,q,"x","測定ヘッドを動かす",s=>[X(s),93,20]);
    for(const u of [103,351])k.rod([u,65,-33],[u,88,-33],3,"steel");
    k.box([227,45,-33],287,43,19,"slate");
    k.box([227,45,-22],264,23,5,"rubber");
    scale(k,105,61,-17,12.25,20,5,7);
    if(r)k.box([105+25*r.ys[0],45,-17],3.4,26,4,"uv");
    // A reading at x says nothing about which earlier points heated.
    // Keep the thermopile dark until the wood reaches the sampling head.
    if(show&&t>=.8){
      const d=25*ys[0]*clip((t-.8)/.2);
      k.box([105+d/2,45,-18],d,10,3,"red");
      k.box([105+d,45,-15],4,22,3,"sun");
    }
    const lever=[241,184,52];
    k.rod([227,171,34],lever,4,"steel");k.ball(lever,9,"red");
    k.mark("等速の牽引装置を作動させる",lever,"read");
  });

  solid("measure-energy-forms",(k,q)=>{
    k.view(8,15,[233,124,0],479);
    const {x,z,t,show,ys,reference:r}=q;
    k.baseplate(232,204,419,107);
    k.box([84,118,0],55,147,28,"slate");
    const energy=v=>[84,175-.099*v,19];
    k.box([84,175-.0495*x,16],31,.099*x,4,"blue");
    for(const v of q.xs)k.box([61,energy(v)[1],17],8,2,4,"chalk");
    k.box(energy(x),51,9,8,"hot");bind(k,q,"x","供給エネルギーを決める",energy);
    k.path([[105,158,0],[135,158,0],[135,112,0],[174,112,0]],3,"copper");
    k.stand(201,104,-14,198);
    k.box([194,108,0],61,66,29,"dark");
    for(let j=0;j<8;j++)k.box([173+6*j,137,0],4,33,32,"copper");
    disc(k,194,94,16,22,18,"steel");
    disc(k,194,94,27,17,7,show?"sun":"ceramic");
    k.box([202,183,13],140,31,21,"slate");
    const chip=v=>[150+3.8*(v-55),183,28];
    for(const v of q.zs)k.box(chip(v),14,15,11,"brass");
    k.box(chip(z),16,22,16,"mint");bind(k,q,"z","発光チップを交換する",chip);
    k.stand(350,157,-18,203);
    k.box([350,106,-11],162,128,12,"dark");
    for(const [i,y,c] of [[0,73,"sun"],[1,139,"laser"]]){
      k.path([[220,108,3],[254,y,3],[277,y,3]],3,"steel");
      scale(k,282,y+17,0,12.8,10,5,7);
      if(r)k.box([282+.128*r.ys[i],y,6],3,22,3,"uv");
      if(show){
        const w=.128*ys[i]*t;
        k.box([282+w/2,y,4],w,13,5,c);
        k.box([282+w,y,9],3,22,3,c);
      }
    }
    disc(k,194,94,33,7,7,show?"glow":"blue");k.mark("展示ランプを点灯する",[194,94,37],"read");
  });

  solid("measure-simple-machine-efficiency",(k,q)=>{
    k.view(10,9,[231,118,0],463);
    const {x,t,ys,show,reference:r}=q,h=show?ys[0]*t:0,H=157-31*h,a=-31*h/29;
    k.baseplate(235,215,413,105);
    k.stand(184,33,-28,214);k.box([184,41,-17],76,27,29,"slate");
    pulley(k,184,40,0,29,a);
    k.rod([213,40,0],[213,H,0],1.7,"ceramic");
    for(const j of [-1,1])k.rod([213,H,0],[213+18*j,H+17,0],1.6,"steel");
    k.rod([213,H+17,0],[213,H+46,0],19,"slate",16);
    k.rod([213,H+16,0],[213,H+18,0],18,"water");
    k.hoop([213,H+17,0],20,1.8,"steel",[0,1,0]);
    const clamp=v=>[92,79+3.85*v,10];
    k.box([92,123,-8],36,151,21,"dark");
    k.rod([92,184,0],[92,209,0],5,"steel");
    for(const v of q.xs)k.box([105,clamp(v)[1],6],15,1.6,3,"chalk");
    k.box(clamp(x),39,11,16,"hot");
    k.path([clamp(x),[131,112,4],[151,42,3]],2.8,"copper");
    k.path(curve(20,s=>polar(184,40,3,33,PI+.84*PI*s)),2.4,"copper");
    bind(k,q,"x","ブレーキバンドを調整する",clamp);
    const grip=polar(184,40,20,23,a);
    k.rod([184,40,12],grip,4,"chrome");disc(k,...grip,7,13,"red");
    k.mark("500 J分ハンドルを回す",grip,"read");
    k.box([274,121,0],25,180,7,"slate");
    for(let i=0;i<=20;i++)k.box([270,157-31*i/5,5],i%5?11:19,i%5?1.3:2.2,2,"chalk");
    k.box([256,64,8],57,3,6,"sun");
    k.box([248,H,11],63,3,4,"glow");
    k.stand(366,105,-20,214);
    windowDigits(k,366,99,-4,show?h.toFixed(3):"-.---",1.39);
    if(r)k.box([272,157-31*r.ys[0],15],26,3,4,"uv");
  });

  solid("measure-hydroelectric-power",(k,q)=>{
    k.view(11,14,[234,124,0],477);
    const {x,z,t,show,ys,reference:r}=q,Y=174,H=v=>Y-2.25*v;
    k.baseplate(232,210,419,127);
    k.box([96,120,0],107,176,71,"glass");
    k.box([96,(202+H(z))/2,0],101,202-H(z),64,"water");
    for(const u of [43,149])k.box([u,122,0],6,177,76,"steel");
    for(let j=0;j<=6;j++)k.box([57,H(10*j),39],18,2,4,"chalk");
    k.box([88,H(z),35],28,7,11,"hot");
    bind(k,q,"z","上池の水位マーカーを動かす",v=>[88,H(v),40]);
    k.path([[139,Y,0],[185,Y,0],[212,Y,0]],12,"slate");
    k.rod([212,Y,0],[233,Y,0],12,"steel",8);
    k.box([188,126,0],29,93,30,"slate");
    const gate=v=>[188,152-18*v,19];
    k.box(gate(x),37,9,11,"mint");
    for(const v of q.xs)k.box([204,gate(v)[1],12],8,2,4,"chalk");
    bind(k,q,"x","流量調節ゲートを上下する",gate);
    const C=283,M=138,phi=-t*x*1.22*PI;
    k.stand(C,M,-27,210);
    disc(k,C,M,0,34,13,"blue");k.hoop([C,M,8],34,3,"steel");
    for(let j=0;j<10;j++){
      const a=phi+j*turn/10;
      k.beam(polar(C,M,9,10,a),polar(C,M,9,38,a+.34),5,13,"steel");
    }
    disc(k,C,M,14,11,23,"brass");k.mark("水車の軸をつなぐ",[C,M,26],"read");
    k.stand(377,71,-21,210);
    dial(k,377,70,0,46,show?ys[0]:null,0,2000,20,"sun",r?.ys[0]);
    k.path([[C,M,-27],[327,M,-27],[377,92,-27]],3,"rubber");
    if(show){
      k.rod([231,Y,0],[280,Y,0],2.6*sqrt(x),"ray");
      for(let i=0;i<10;i++){
        const b=(t*2+i/10)%1;
        k.ball([279+47*b,Y+27*b*b,18*sin(i*5)],1.7*sqrt(x),"ray");
      }
    }
    if(r)k.box([123,H(r.z),39],24,3,4,"uv");
  });

  solid("measure-wind-turbine",(k,q)=>{
    k.view(28,14,[235,119,0],485);
    const {x,t,ys,show,reference:r}=q,V=[12,6,10,8,14],R=[8,16,12,10,6],u=256,h=93;
    const sites=["岬","平野","河口","峠","離島"];
    k.box([240,199,0],420,17,119,"slate");
    k.rod([u,193,-12],[u,h,-12],14,"steel",7);
    disc(k,u,h,0,13,46,"slate");
    const L=5.1*R[x];
    k.hoop([u,h,14],L,1.35,"steel");
    for(let i=0;i<3;i++){
      const a=turn*(i/3+.6*t*V[x]/R[x]);
      const tip=(v,d)=>[u+L*v*cos(a)-d*sin(a),h+L*v*sin(a)+d*cos(a)];
      k.prism([tip(.07,-2),tip(.32,-6),tip(1,0),tip(.94,2),tip(.21,4)],22,4,"ceramic");
      k.prism([tip(.83,-1.7),tip(1,0),tip(.94,2),tip(.83,2.3)],24.3,1.5,"red");
    }
    disc(k,u,h,26,11,13,"hot");k.mark("発電機をつなぐ",[u,h,33],"read");
    // The flow is parallel to the rotor shaft, not in the blade plane.
    for(const [p,y] of [[132,58],[112,92],[141,131]]){
      const v=show?((t*V[x]/5)%1)*32:0;
      k.arrow([p,y,-67+v],[p,y,-67+v+7*V[x]],2.4,"ray");
    }
    k.stand(405,87,-21,193);
    dial(k,405,91,-3,42,show?ys[0]:null,0,120,12,"sun",r?.ys[0]);
    for(let j=0;j<5;j++){
      const a=76+j*83;
      k.box([a,203,60],61,33,13,j===x?"blue":"dark");
      k.hoop([a-12,202,68],.7*R[j],1.8,"steel");
      k.arrow([a+5,202,68],[a+5+1.45*V[j],202,68],1.5,"ray");
    }
    bind(k,q,"x",sites[q.i],(_,j)=>[76+j*83,203,69]);
    if(r)k.hoop([u,h,7],5.1*R[r.x],1.6,"uv");
  });

  solid("measure-loop-track",(k,q)=>{
    k.view(7,10,[233,120,0],476);
    const {x,t,show,ys,reference:r}=q,X=239,Y=189,R=58,start=h=>[47,Y-145*h,0];
    const H=Y-R,loop=a=>[X+R*sin(a),H+R*cos(a),0];
    k.baseplate(234,208,431,96);
    for(const z of [-12,12]){
      k.path([[47,Y-145*x,z],[160,Y,z],[291,Y,z]],3,"steel");
      k.hoop([X,H,z],R,z<0?3:1.6,z<0?"steel":"slate");
    }
    for(const u of [47,160,239,291])k.box([u,197,0],17,20,43,"slate");
    k.rod([47,201,-24],[47,10,-24],4,"steel");
    for(const h of q.xs)disc(k,47,Y-145*h,-24,4,12,"brass");
    k.box([47,Y-145*x,-16],17,8,28,"hot");
    k.rod([45,Y-145*x,-16],[31,Y-145*x+42,5],3,"steel");
    disc(k,31,Y-145*x+42,9,8,14,"hot");
    bind(k,q,"x","出発位置の受け台を上下する",v=>[31,start(v)[1]+42,16]);
    k.stand(380,92,-23,207);
    dial(k,380,91,0,50,show?ys[0]:null,-5,5,20,"sun",r?.ys[0]);
    k.box([380,168,0],48,36,24,"slate");
    disc(k,380,168,17,10,12,"red");k.mark("出発ゲートを開く",[380,168,23],"read");
    if(r)k.box([47,Y-145*r.x,18],28,3,4,"uv");
    let ball=start(x);
    if(show){
      // Limit the valid path at N=0. The remaining top reading is a
      // hypothetical requirement, never an inward pull from the track.
      const lost=ys[0]<0,end=lost?acos((2-2*x/.4)/3):PI;
      const v=sqrt(19.6*x),drop=2*hypot(113/145,x)/v,flat=79/145/v;
      const times=[0],n=64;
      for(let j=1;j<=n;j++){
        const a=end*(j-.5)/n,w=sqrt(19.6*(x-.4*(1-cos(a))));
        times.push(times[j-1]+.4*end/n/w);
      }
      const clock=(drop+flat+times[n])*t;
      if(clock<drop){
        const f=(clock/drop)**2;
        ball=[47+113*f,Y-145*x*(1-f),0];
      }else if(clock<drop+flat)ball=[160+79*(clock-drop)/flat,Y,0];
      else{
        const u=clock-drop-flat;
        let j=1;while(j<n&&times[j]<u)j++;
        const a=t===1?end:end*(j-1+(u-times[j-1])/(times[j]-times[j-1]))/n;
        ball=loop(a);
        k.path(curve(28,s=>loop(a*s)),1.7,"glow");
        if(t===1){
          if(lost)k.hoop(ball,12,2,"laser");
          else if(ys[0]>0)k.arrow([X,H-R,8],[X,H-R+9*ys[0],8],2.2,"ray");
          else k.hoop(ball,12,2,"glow");
        }
      }
    }
    k.ball(ball,7.5,"hot");
  });

  solid("measure-circular",(k,q)=>{
    k.view(7,10,[233,117,0],474);
    const {x,t,show,reference:r}=q,X=136,Y=100,R=53,U=349,s=rad(x)*t;
    const pt=(a,l,z)=>[X+l*sin(a),Y+l*cos(a),z];
    const point=v=>pt(rad(v),63+45*v/360,1);
    k.box([237,214,0],414,14,91,"dark");
    for(const u of [X,U])k.stand(u,83,-37,209);
    disc(k,X,Y,-24,95,13,"slate");disc(k,X,Y,-16,90,4,"dark");
    k.hoop([X,Y,-10],R,2.5,"steel");
    // The timing stop rides one turn of a helical cam. Zero and a
    // completed turn have identical headings but distinct catches.
    k.path(curve(64,u=>point(u*360)),2,"brass");
    for(const v of q.xs)disc(k,...point(v),4,8,"steel");
    disc(k,...point(x),8,16,"hot");
    bind(k,q,"x","らせん溝で回転角を選ぶ",point);
    const cartPos=pt(s,R,4);
    k.box(cartPos,22,12,17,"mint",-s);
    k.rod([X,Y,-4],cartPos,2.1,"steel");
    disc(k,X,Y,9,11,17,"red");k.mark("円運動の台車を動かす",[X,Y,18],"read");
    disc(k,U,Y,-6,74,13,"slate");disc(k,U,Y,1,70,3,"dark");
    k.hoop([U,Y,5],57,1.2,"steel");
    const tip=a=>polar(U,Y,11,57,-a);
    k.arrow([U,Y,11],tip(0),2.5,"sun");
    if(r)k.rod(tip(0),tip(rad(r.x)),2,"uv");
    if(r)disc(k,...tip(rad(r.x)),4,5,"uv");
    if(show){
      const [a,b]=cartPos;
      k.arrow([a,b,16],[a+42*cos(s),b-42*sin(s),16],2.2,"glow");
      k.arrow([U,Y,11],tip(s),2.4,"glow");
      if(abs(sin(s/2))<1e-6)k.hoop(tip(0),7,1.7,"laser");
      else k.arrow(tip(0),tip(s),1.9,"laser");
      k.box([X,Y,19],14,3,3,"chalk",t*PI/2);
    }
  });

  solid("measure-centripetal",(k,q)=>{
    k.view(12,25,[230,121,0],488);
    const {x,z,t,show,ys,reference:r}=q,X=185,Y=74,R=151*x,a=2*t*z;
    const point=(theta,l=R)=>[X+l*cos(theta),Y,l*sin(theta)];
    k.baseplate(231,215,418,123);
    k.stand(X,104,-37,214);
    k.rod([X,109,-37],[X,109,0],7,"slate");
    k.rod([X,75,0],[X,142,0],9,"steel");
    k.rod([X,71,0],[X,78,0],11,"dark");
    k.hoop([X,Y,0],R,1.4,"steel",[0,1,0]);
    k.rod([X,Y,0],point(a),1.8,"ceramic");k.ball(point(a),10,"mint");
    k.path(curve(36,u=>point(u*PI)),1,"slate");
    k.rod([X,Y,0],[X-127,Y,0],2,"dark");
    for(const v of q.xs)disc(k,X-151*v,Y,0,3,7,"steel");
    k.box([X-R,Y,0],12,13,13,"hot");
    bind(k,q,"x","回転半径のリングを合わせる",v=>[X-151*v,Y,7]);
    k.rod([X,142,0],[X,171,0],1.6,"ceramic");
    k.rod([X,172,0],[X,176,0],21,"dark");
    if(show){
      const h=ys[0]*.106;
      k.rod([X,171,0],[X,171-h,0],18,"brass");
      k.path(curve(16,u=>point(a-u*.08*z)),1.5,"glow");
    }
    k.stand(369,95,-17,214);
    crank(k,q,"z","角速度のダイヤルを調整する",369,83,5,44,v=>rad(-213+48*(v-3)));
    windowDigits(k,363,167,0,show?String(ys[0]):"---",1.2,"sun");
    k.mark("つり皿の支えを外す",[X,174,19],"read");
    if(r)k.hoop([X,Y,0],151*r.x,1.6,"uv",[0,1,0]);
  });

  solid("measure-angular-momentum",(k,q)=>{
    // A higher deck leaves room for the full stroke of the rope grip,
    // including the largest radius with the ball on the near edge.
    k.view(14,20,[222,118,0],480);
    const {x,t,ys,show,reference:r}=q,X=173,Y=44,R=38*x,a=show?.85*t*ys[0]:0;
    const point=v=>[X+R*cos(v),Y,R*sin(v)];
    k.baseplate(227,232,430,90);
    for(const u of [73,272])k.rod([u,229,0],[u,Y+11,0],5,"slate");
    k.rod([X,Y+22,0],[X,Y+9,0],123,"slate");
    k.hoop([X,Y+7,0],114,2.4,"steel",[0,1,0]);
    k.hoop([X,Y+7,0],R,1.5,"mint",[0,1,0]);
    if(r)k.hoop([X,Y+5,0],38*r.x,1.9,"uv",[0,1,0]);
    k.rod([X,Y+9,0],[X,Y+6,0],8,"rubber");
    k.rod([X,Y,0],point(a),1.9,"ceramic");k.ball(point(a),9,"hot");
    const grip=v=>[X,123+38*(3-v),0];
    k.rod([X,Y,0],grip(x),1.7,"ceramic");
    k.box(grip(x),35,9,20,"brass");
    bind(k,q,"x","中央のひもを下へ引く",grip);
    k.stand(370,99,-12,228);
    dial(k,370,90,0,55,show?ys[0]:null,0,72,18,"sun",r?.ys[0]);
    windowDigits(k,369,175,0,show?ys[0].toFixed(2):"--.--",1.13);
    k.box([272,156,0],27,37,24,"slate");
    disc(k,272,156,16,10,12,"red");k.mark("テーブルのブレーキを外す",[272,156,22],"read");
    if(show){
      for(let j=1;j<=6;j++)if(.004*j<=.85*t)k.ball(point(a-.004*j*ys[0]),5.4-.57*j,"glow");
    }
  });

  solid("measure-rotation",(k,q)=>{
    k.view(8,10,[228,120,0],472);
    const {x,z,t,show,ys,reference:r}=q,X=137,Y=110;
    const angle=show?ys[1]*t*t:0;
    k.baseplate(231,215,421,101);
    k.stand(X,72,-31,214);
    disc(k,X,Y,-12,84,24,"slate");disc(k,X,Y,2,77,5,"dark");
    for(let j=0;j<6;j++){
      const a=angle+turn*j/6;
      k.rod(polar(X,Y,6,9,a),polar(X,Y,6,70,a),4,j?"steel":"mint");
    }
    k.hoop([X,Y,7],74,3,"steel");disc(k,X,Y,9,12,16,"brass");
    // Move the contact roller on the radius. A fixed tangential force
    // supplies a different torque at each contact point.
    const wheel=v=>[X+6*v,Y,24];
    k.rod([X+12,Y,21],[X+86,Y,21],3,"slate");
    for(const v of q.xs)disc(k,...wheel(v),3,7,"steel");
    disc(k,...wheel(x),9,15,"hot");
    k.arrow(wheel(x),[X+6*x,Y+34,24],2.1,"sun");
    bind(k,q,"x","トルク伝達ローラーを動かす",wheel);
    k.stand(336,132,-21,215);
    k.box([338,103,-10],173,143,23,"slate");
    k.box([338,103,3],158,123,4,"rubber");
    const time=v=>[267+58*v,154,12];
    for(const v of q.zs)k.box([time(v)[0],103,6],1.5,105,2,"slate");
    k.box(time(z),11,23,7,"mint");bind(k,q,"z","通電終了の時刻を動かす",time);
    k.box([59,171,17],34,54,19,"slate");
    k.rod([59,164,17],[59,151+25*t,33],5,"chrome");
    k.ball([59,151+25*t,33],9,"red");k.mark("回転台を動かす",[59,151+25*t,33],"read");
    if(r)k.rod([267,149,9],[267+58*r.z,149-6*r.ys[0],9],2.2,"uv");
    if(show){
      k.rod([267,149,12],[267+58*z*t,149-6*ys[0]*t,12],2.5,"glow");
      k.ball([267+58*z*t,149-6*ys[0]*t,12],4.5,"sun");
      // A separate lap channel is retained for every completed turn.
      for(let n=0;n*turn<angle;n++){
        const d=min(turn,angle-n*turn);
        k.path(curve(40,s=>polar(X,Y,14,81+6*n,s*d)),1.9,"glow");
      }
    }
  });

  solid("measure-vertical-circle",(k,q)=>{
    k.view(8,10,[232,120,0],480);
    const {x,t,show,ys,reference:r}=q,R=[1,.5,1.5,.8,2],V=[8,6,9,8,10],L=R[x],X=181,Y=113;
    const speed=a=>sqrt(V[x]**2-19.6*L*(1-cos(a)));
    // Sample equal arc lengths, then invert elapsed time. The ball
    // slows at the top and speeds up again without an external drive.
    const time=[0],n=96;
    for(let j=1;j<=n;j++)time.push(time[j-1]+turn*L/n/speed(turn*(j-.5)/n));
    const at=t*time[n];let j=1;
    while(j<n&&time[j]<at)j++;
    const a=turn*(j-1+(at-time[j-1])/(time[j]-time[j-1]))/n;
    const p=(b,u=43*L,z=0)=>[X+u*sin(b),Y+u*cos(b),z];
    k.baseplate(233,213,427,99);
    k.stand(X,44,-25,212);
    k.rod([X,Y,-25],[X,Y,0],7,"chrome");
    k.hoop([X,Y,-8],43*L,1.4,"steel");
    k.rod([X,Y,0],p(a),1.7,"ceramic");k.ball(p(a),8,"hot");
    disc(k,X,Y,11,10,22,"red");k.mark("高速シャッターを切る",[X,Y,23],"read");
    k.stand(364,112,-12,212);
    dial(k,364,109,1,48,show?ys[0]:null,0,20,20,"glow",r?.ys[0]);
    const cards=["半径1 m","半径0.5 m","半径1.5 m","半径0.8 m","半径2 m"];
    k.box([55,108,0],46,203,21,"dark");
    for(let i=0;i<5;i++){
      const h=26+40*i;
      k.box([55,h,13],41,29,7,i===x?"blue":"slate");
      k.hoop([49,h,18],5*R[i],1.4,"chalk");
      k.box([68,h,18],3,2*V[i],3,"sun");
    }
    bind(k,q,"x",cards[q.i],(_,i)=>[55,26+40*i,21]);
    if(show){
      const v=speed(a),T=.2*(v*v/L+9.8*cos(a)),[u,h]=p(a);
      k.arrow([u,h,11],[u+5*v*cos(a),h-5*v*sin(a),11],2,"ray");
      k.arrow([u,h,14],p(a,43*L-3*T,14),1.75,"glow");
      k.arrow([u+6,h,14],[u+6,h+3*.2*9.8,14],1.6,"sun");
      k.path(curve(48,s=>p(a*s,43*L,-4)),1.6,"mint");
    }
    if(r)k.hoop([X,Y,-12],43*R[r.x],1.3,"uv");
  });

  solid("measure-banked-curve",(k,q)=>{
    k.view(17,19,[232,127,0],481);
    const {x,t,show,ys,reference:r}=q,a=rad(x),R=171,angle=-.44+.88*t;
    // Local coordinates are distance outwards across the lane, height
    // normal to its surface and distance along the tangent, respectively.
    const point=(b,f,u,h,d=0)=>{
      const l=R+u*cos(b)-h*sin(b);
      return [58+l*cos(f)-d*sin(f),143-u*sin(b)-h*cos(b),l*sin(f)+d*cos(f)];
    };
    const car=(u,h,d)=>point(a,angle,u,h,d);
    k.baseplate(220,211,401,174);
    for(let j=-8;j<=8;j++){
      const f=j*.078;
      k.box(point(a,f,0,-4),124,8,19,"slate",-a,-f);
      for(const v of [-58,58])k.box(point(a,f,v,1),5,2.1,19,"steel",-a,-f);
      if(j%2===0)k.box(point(a,f,0,.5),2.6,1.5,9,"chalk",-a,-f);
    }
    for(const f of [-.37,0,.37])for(const u of [-45,45]){
      const p=point(a,f,u,-7);
      k.rod([p[0],212,p[2]],p,4,"steel");
    }
    const grip=v=>point(rad(v),.12,89,0);
    k.rod(point(a,.12,58,0),grip(x),6,"chrome");
    k.ball(grip(x),10,"hot");
    bind(k,q,"x","カーブの外側を上下する",grip);
    k.box(car(0,15,0),34,16,53,"blue",-a,-angle);
    k.box(car(0,28,-3),29,12,32,"steel",-a,-angle);
    for(const d of [-16,16])for(const u of [-16,16])k.rod(car(u-3,7,d),car(u+3,7,d),7,"rubber");
    k.stand(92,88,12,210);
    dial(k,92,86,29,46,show?ys[0]:null,0,4.5,18,"sun",r?.ys[0]);
    k.box([92,162,16],44,39,32,"slate");
    disc(k,92,162,36,10,14,"red");k.mark("カーブの力を測る",[92,162,44],"read");
    if(show){
      const normal=9.8*cos(a)+4.9*sin(a),friction=9.8*sin(a)-4.9*cos(a);
      k.arrow(car(0,36,0),car(0,36+5*normal,0),2.2,"glow");
      k.arrow(car(0,7,35),car(19*friction,7,35),2.3,"laser");
      k.arrow(car(0,7,38),car(0,7,58),1.8,"ray");
    }
  });

  solid("measure-rotation-dynamics",(k,q)=>{
    k.view(8,10,[233,114,0],479);
    const {x,t,ys,reference:r,show}=q,X=155,Y=124;
    const T=show?min(7.2*t,ys[0]):0,a=show?turn*(T/ys[0])**2:0;
    k.baseplate(232,214,419,100);k.stand(X,110,-24,214);
    disc(k,X,Y,0,74,55,"slate");disc(k,X,Y,28,68,5,"rubber");
    for(let n=0;n<12;n++){
      const b=turn*n/12-PI/2;
      k.rod(polar(X,Y,32,54,b),polar(X,Y,32,62,b),2,n?"steel":"sun");
    }
    k.rod([X,Y,32],polar(X,Y,32,49,a-PI/2),3,"mint");
    disc(k,X,Y,34,10,12,"brass");
    k.box([141,31,0],198,34,42,"slate");
    k.box([155,50,-8],62,9,30,"steel");
    const arm=f=>[66+13*f,31,18];
    k.box([123,32,17],173,11,11,"dark");
    k.coil([47,31,22],arm(x),7,7,1.6,"brass");
    k.box(arm(x),13,32,19,"hot");bind(k,q,"x","定トルクの駆動ベルトを張る",arm);
    k.stand(355,83,-26,214);
    dial(k,355,80,0,57,show?T:null,0,8,24,"sun",r?.ys[0]);
    windowDigits(k,355,160,1,show?T.toFixed(2):"-.--",1.12);
    disc(k,155,124,45,8,11,"red");k.mark("はずみ車を解放して計時する",[155,124,51],"read");
    if(show)k.path(curve(44,s=>polar(X,Y,33,65,a*s-PI/2)),2.2,"glow");
  });

  solid("measure-cavendish-balance",(k,q)=>{
    k.view(16,26,[229,121,0],478);
    const {x,t,show,ys,reference:r}=q,M=[10,20,30,40,60,80],D=[.2,.3,.4,.4,.5,.6];
    const X=170,H=90,theta=show?ys[0]*1e-6*t:0;
    k.baseplate(235,172,433,202);
    for(const p of [52,290])k.stand(p,25,-5,171);
    k.rod([52,24,-5],[290,24,-5],4,"steel");k.rod([X,24,0],[X,H,0],1.15,"ceramic");
    for(const d of [-1,1]){
      const z=-d*145*D[x],u=X+d*82,R=6.1*M[x]**(1/3);
      k.rod([u,171,z],[u,H,z],4,"steel");
      k.ball([u,H,z],R,"brass");
      const ball=[X+82*d*cos(theta),H,-82*d*sin(theta)];
      k.rod([X,H,0],ball,2,"steel");k.ball(ball,7,"mint");
    }
    k.box([X,H,0],15,20,9,"blue",0,theta);
    // No artificial rotation of the arm. Only this optical meter
    // amplifies the tiny deflection, in microradians.
    k.stand(371,83,-21,171);
    dial(k,371,85,2,45,show?ys[0]*t:null,0,250,25,"laser",r?.ys[0]);
    windowDigits(k,371,149,2,show?(ys[0]*t).toFixed(1):"---.-",.99);
    k.box([202,185,97],337,32,24,"slate");
    const sample=i=>[63+54*i,185,112];
    for(let i=0;i<6;i++){
      const [u,y,z]=sample(i);
      k.ball([u,y,z],2.6*M[i]**(1/3),"brass");
      k.box([u,y+13,z],60*D[i],2,3,"steel");
    }
    k.hoop(sample(x),14,2.2,"mint");
    bind(k,q,"x","大球と距離の組を替える",sample);
    disc(k,X,23,7,11,21,"red");k.mark("ねじり糸の固定具を外す",[X,23,18],"read");
  });

  solid("measure-kepler-orbits",(k,q)=>{
    k.view(7,44,[230,121,0],479);
    const {x,z,show,ys,t,reference:r}=q,X=182,Y=100,L=64*x,F=X-L*z;
    const pt=(a,b,e,h)=>[X-64*a*cos(e),h,-64*a*sqrt(1-b*b)*sin(e)];
    const now=e=>pt(x,z,e,Y);
    k.rod([X,139,0],[X,119,0],143,"slate");
    k.rod([X,119,0],[X,117,0],138,"dark");
    k.rod([X-134,114,0],[X+134,114,0],2,"steel");
    for(const v of q.xs)k.rod([X+64*v,114,-5],[X+64*v,114,5],1.7,"steel");
    k.path(curve(84,s=>now(turn*s)),1.8,"steel");
    k.rod([X,Y,0],[X+L,Y,0],2.4,"ray");
    k.box([X+L,Y,0],12,16,15,"mint");
    bind(k,q,"x","長軸の端を動かす",v=>[X+64*v,Y,0]);
    k.rod([F,114,0],[F,Y,0],3,"brass");k.ball([F,Y,0],6,"sun");
    bind(k,q,"z","太陽のある焦点を動かす",e=>[X-L*e,Y,0]);
    k.stand(395,104,-14,175);
    dial(k,395,97,3,41,show?min(ys[0],2.9*t):null,0,3,15,"sun",r?.ys[0]);
    k.box([395,173,0],59,32,50,"slate");
    disc(k,395,173,27,10,12,"red");k.mark("彗星の観測を始める",[395,173,33],"read");
    if(r)k.path(curve(72,s=>pt(r.x,r.z,turn*s,109)),1.6,"uv");
    if(show){
      // Mean anomaly grows uniformly. Invert Kepler's equation for
      // each equal-time strobe, including the highly eccentric orbits.
      const solve=f=>{
        const mean=turn*f;let E=mean;
        for(let j=0;j<9;j++)E-=(E-z*sin(E)-mean)/(1-z*cos(E));
        return E;
      };
      const f=min(1,2.9*t/ys[0]),e=solve(f);
      k.path(curve(56,s=>now(e*s)),2.2,"glow");
      for(let i=0;i<=12*f;i++)k.ball(now(solve(i/12)),2.5,"ray");
      k.ball(now(e),3.5,"chalk");
      k.rod([F,Y+8,0],[F-64*ys[1],Y+8,0],2.1,"hot");
    }
  });

  solid("measure-satellite-orbit",(k,q)=>{
    k.view(6,11,[229,119,0],476);
    const {x,t,ys,show,reference:r}=q,dist=[7000,8000,10000,20000,42000],speed=[10,7,8,4,3];
    const X=85,Y=91,s=.0076,R=6371*s,U=i=>X+s*dist[i],u=U(x);
    k.ball([X,Y,0],R,"blue");
    for(let n=0;n<4;n++)k.hoop([X,Y,0],R+.4,.84,"ray",[cos(n*PI/4),0,sin(n*PI/4)]);
    for(const j of [-1,0,1])k.hoop([X,Y+23*j,0],sqrt(R*R-(23*j)**2)+.4,.86,"mint",[0,1,0]);
    k.rod([X+R,Y,0],[X+333,Y,0],1.2,"slate");
    k.box([u,Y,0],6.4,15,9,"hot");
    for(const j of [-1,1]){
      k.rod([u,Y+6*j,0],[u,Y+j*26,0],1.5,"steel");
      k.box([u,Y+19*j,0],7,16,9,"blue");
      k.box([u,Y+19*j,5],2,16,1,"steel");
    }
    k.arrow([u+13,Y,0],[u+13,Y-5.6*speed[x],0],2.2,"glow");
    bind(k,q,"x","衛星の観測データを選ぶ",i=>[U(i),Y,6]);
    k.stand(85,137,-11,211);
    k.box([231,187,-9],410,54,22,"slate");
    const zero=243,at=e=>zero+3.22*e;
    scale(k,at(-60),187,5,16.1,22,2);
    k.box([zero,187,10],3,48,6,"chalk");
    disc(k,65,117,43,9,13,"red");k.mark("衛星のデータを受信する",[65,117,50],"read");
    if(r)k.box([at(r.ys[0]),187,12],3,24,4,"uv");
    if(show){
      // No universal circular path is assumed from a speed alone.
      // The two bars share a zero and an energy-per-mass scale.
      const KE=.5*speed[x]**2,PE=ys[0]-KE;
      k.box([at(t*KE/2),172,7],3.22*t*KE,8,5,"mint");
      k.box([at(t*PE/2),202,7],-3.22*t*PE,8,5,"copper");
      k.box([at(t*ys[0]),187,16],5,26,5,"glow");
    }
  });

  solid("measure-conical-pendulum",(k,q)=>{
    k.view(15,19,[230,118,0],479);
    const {x,t,show,ys,reference:r}=q,X=183,Y=46,L=135;
    const a=show?rad(ys[0]):0,theta=2*x*t,H=Y+L*cos(a),R=L*sin(a);
    k.baseplate(233,216,422,144);
    for(const u of [55,307])k.stand(u,31,-51,215);
    k.box([181,25,-51],269,12,17,"steel");
    k.box([X,25,-24],30,12,62,"slate");
    k.rod([X,24,0],[X,Y,0],14,"dark");
    k.rod([X,Y,0],[X+17*cos(theta),Y,17*sin(theta)],3,"hot");
    k.rod([X,Y,0],[X,194,0],1,"slate");
    const p=[X+R*sin(theta),H,R*cos(theta)];
    if(R>0)k.hoop([X,H,0],R,1.45,"steel",[0,1,0]);
    k.rod([X,Y,0],p,2.3,"ceramic");k.ball(p,10,"mint");
    if(r){
      const b=rad(r.ys[0]),old=L*sin(b);
      if(old>0)k.hoop([X,Y+L*cos(b),0],old,1.7,"uv",[0,1,0]);
      else k.hoop([X,Y+L,0],13,1.7,"uv",[0,1,0]);
    }
    k.stand(388,93,-12,215);
    crank(k,q,"x","回転傘の角速度を調整する",388,93,0,45,v=>rad(-212+80*(v-2)));
    windowDigits(k,388,176,0,show?ys[0].toFixed(1):"--.-",1.17);
    disc(k,X,29,14,10,11,"red");k.mark("傘の軸をつなぐ",[X,29,19],"read");
    if(show&&R>0)k.path(curve(15,s=>[X+R*sin(theta-s*.13*x*t),H,R*cos(theta-s*.13*x*t)]),2.25,"glow");
  });
})(window.ProbeLab);
