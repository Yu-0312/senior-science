/* Three-dimensional mechanics apparatus. Measurements live in mech-studio;
   these static reconstructions are rebuilt from the same student observations. */
(function(kit){
  "use strict";
  const {solid}=kit.spatial;
  const {sin,cos,sqrt,hypot,max,min,abs,PI,atan2,round}=Math,turn=2*PI,rad=a=>a*PI/180;
  const seq=(n,f)=>Array.from({length:n+1},(_,i)=>f(i/n,i));
  const clip=(v,a,b)=>max(a,min(b,v));
  const disc=(k,x,y,z,r,w,m)=>k.rod([x,y,z-w/2],[x,y,z+w/2],r,m);
  function wheel(k,x,y,z,r,m="slate",spin=0){
    disc(k,x,y,z,r*.9,r*.58,m);k.hoop([x,y,z],r*.83,r*.17,"rubber");
    for(let j=0;j<3;j++){
      const a=spin+j*turn/3;
      k.rod([x,y,z+.3*r],[x+.72*r*cos(a),y+.72*r*sin(a),z+.3*r],r*.095,"steel");
    }
    disc(k,x,y,z,r*.28,r*.81,"brass");
  }
  function trolley(k,x,y,z,c,w=60,s=1){
    const {rod,box}=k;
    for(const d of [-1,1]){
      const X=x+d*.29*w;
      rod([X,y-9*s,z-21*s],[X,y-9*s,z+21*s],2*s,"steel");
      disc(k,X,y-9*s,z-15*s,9*s,6*s,"rubber");
      wheel(k,X,y-9*s,z+16*s,9*s,"dark",x/(9*s));
    }
    box([x,y-19*s,z],w,12*s,34*s,c);box([x,y-26*s,z],w-4,3*s,32*s,"steel");
    for(const d of [-1,1])box([x+d*w/2,y-19*s,z],3*s,8*s,29*s,"rubber");
  }
  function runway(k,x,b,y,z=0,apart=16){
    for(const sign of [-1,1]){
      k.rod([x,y+3,z+sign*apart],[b,y+3,z+sign*apart],3.2,"chrome");
      for(const t of [x+8,b-8])k.box([t,y+13,z+sign*apart],13,15,10,"rubber");
    }
    k.box([(x+b)/2,y+9,z],b-x,7,apart*2+10,"slate");
  }
  function scale(k,x,b,y,z,n,step=5){
    k.box([(x+b)/2,y,z],b-x+6,4,16,"ceramic");
    for(let i=0;i<=n;i++){
      const a=x+(b-x)*i/n;
      k.box([a,y-2.2,z+3],i%step?1:1.5,.6,i%step?5:11,"slate");
    }
  }
  function knob(k,x,y,z,r,a,c="chrome"){
    disc(k,x,y,z,r+3,5,"rubber");disc(k,x,y,z+6,r,12,c);
    k.rod([x,y,z+12],[x+r*.8*sin(a),y-r*.8*cos(a),z+12],1.75,"dark");
  }
  function fork(k,x,y,z,c="red"){
    const {box,rod}=k;
    for(const d of [-1,1]){
      box([x,y-22,z+26*d],10,51,7,"dark");
      rod([x,y-22,z+d*29],[x,y-22,z+d*21],4,c);
    }
    box([x,y+5,z],19,6,61,"steel");
    rod([x,y-22,z-21],[x,y-22,z+21],.89,"laser");
  }
  function sheave(k,x,y,z,r,m="brass"){
    disc(k,x,y,z,r-1,11,"slate");
    for(const d of [-1,1])disc(k,x,y,z+5*d,r+2,2,m);
    disc(k,x,y,z,r*.24,20,"chrome");
    for(let j=0;j<4;j++)disc(k,x+.6*r*cos(j*PI/2),y+.6*r*sin(j*PI/2),z+6,.14*r,2,"dark");
  }
  function bell(k,x,y,z,r,c){
    k.rod([x,y,z],[x,y-6,z],r,c,r*.84);k.rod([x,y-6,z],[x,y-15,z],r*.84,c,r*.84);
    k.rod([x,y-15,z],[x,y-18,z],r*.84,c,r*.48);
    k.hoop([x,y-22,z],5,1.7,"steel");
  }
  function pulleyFrame(k,x,y,z,r,bottom){
    k.stand(x,y,z-19,bottom);
    k.rod([x,y,z-20],[x,y,z+10],3.7,"steel");sheave(k,x,y,z,r);
  }
  function flag(k,x,y,z,m="hot"){
    k.rod([x,y,z],[x,y-42,z],1.6,"chrome");
    k.prism([[x,y-42],[x+20,y-35],[x,y-28]],z,2,m);
    k.rod([x,y,z],[x,y-4,z],6,"dark");
  }
  function block(k,at,w,h,d,material="wood",a=0){
    const [x,y,z]=at;
    k.box(at,w,h,d,material,a);
    for(const i of [-1,1]){
      const t=i*w*.3;
      k.box([x+t*cos(a),y+t*sin(a),z],2,h+1,d+1,"brass",a);
    }
  }
  function torso(k,x,y,z,c="hot",size=1,lean=0){
    const p=(a,b,d=0)=>[x+size*(a+lean*b),y-b*size,z+size*d];
    for(const s of [-1,1]){
      k.rod(p(0,24),p(s*5,13),3.6*size,"slate");
      k.rod(p(s*5,13),p(s*6,3),3.1*size,"dark");
      k.ball(p(s*6,2),4.6*size,"rubber",2.4*size,5.4*size);
      k.rod(p(s*5,38),p(s*12,28),2.6*size,c);
      k.ball(p(s*12,27),3*size,"ceramic");
    }
    k.rod(p(0,22),p(0,40),6.5*size,c,8.3*size);
    k.ball(p(0,47),7.5*size,"ceramic");k.ball(p(0,51),7.7*size,"dark",4.9*size,7.9*size);
  }


  // A calibration plane associates every physical point with an instrument
  // reading. The handle itself moves with the mechanism at every checkpoint.
  function plane(point,read){
    return [[0,0],[1,0],[1,1],[0,1]].map(([u,v])=>[...point(u,v),...read(u,v)]);
  }
  function dial(x,y,z,r,start,end,read){
    return seq(24,t=>{
      const a=start+(end-start)*t;
      return [x+r*sin(a),y-r*cos(a),z,...read(t)];
    });
  }

  solid("uniform-accel",(k,[mid,end,t,a=0,b=0,count=0])=>{
    const {box,rod,mark}=k;
    k.view(-14,23,[240,151,0],462);
    // A linear motor carriage, optical pickup and a four-channel strip recorder.
    k.baseplate(240,212,452,152);
    runway(k,30,450,191,32);
    const speeds=k.final?[0,a,mid,b,end]:[0,mid/2,mid,(mid+end)/2,end];
    const stop=k.final?count:t,d=[0];
    for(let i=1;i<=stop;i++)d.push(d[i-1]+(speeds[i-1]+speeds[i])/2);
    const x=50+10*d.at(-1);
    trolley(k,x,191,32,"mint",50);
    box([x,154,32],20,21,17,"dark");
    k.ball([x,142,32],5,"glow");
    for(const s of d)box([50+10*s,198,59],3,7,4,"glow");
    fork(k,210,191,32);
    box([236,126,-41],273,158,23,"dark");
    box([236,124,-28],239,125,5,"ceramic");
    const pt=(i,v)=>[132+52*i,176-10*v,-23];
    for(let i=0;i<=4;i++)rod(pt(i,0),pt(i,10),.6,"steel");
    for(let j=0;j<=10;j+=2)rod(pt(0,j),pt(4,j),.54,"steel");
    if(k.final){
      const [m,e]=k.prior[0];
      k.path([pt(0,0),pt(2,m),pt(4,e)],1.4,"brass");
      box([50+10*m,199,71],4,8,10,"brass");
      if(count>=2){
        const lead=50+10*d[2];
        box([lead,199,71],4,8,10,"mint");
        rod([50+10*m,199,71],[lead,199,71],1.5,"chrome");
      }
    }
    const trace=speeds.slice(0,k.final?count+1:5).map((v,i)=>pt(i,v));
    k.path(trace,1.8,"blue");
    for(const p of trace)k.ball(p,3.7,"blue");
    const head=trace[stop];
    rod([117,51,-23],[117,198,-23],5,"chrome");
    box([117,head[1],-14],13,13,10,"brass");
    rod([117,head[1],-14],[...head.slice(0,2),-14],1.8,"chrome");
    if(!k.final)rod([head[0],head[1],-17],[head[0],176,-17],1.2,"hot");
    if(k.final){
      mark("試験台車",[x,144,33]);
      mark("距離確認ゲート",[210,154,47]);
    }else{
      // Each sample key moves both the recorder head and carriage.
      for(let i=1;i<=4;i++){
        const X=208+42*i;
        disc(k,X,198,71,8,6,i===t?"mint":"blue");
        mark(i+" s",[X,198,75],"t"+i);
      }
    }
    if(k.final)k.pad("記録ペン",pt(0,0),"sketch",plane((u,v)=>pt(4*u,10-10*v),(u,v)=>[64+340*u,30+170*v]));
    else{
      k.slide("中間の速度",trace[2],"mid",[[...pt(2,10),234,30],[...pt(2,0),234,200]]);
      k.slide("最終速度",trace[4],"end",[[...pt(4,10),404,30],[...pt(4,0),404,200]]);
    }
  });

  solid("freefall",(k,[a,b,release,side=0,frame=4])=>{
    const studio=k.tools.has("shutter");
    const {box,ball,rod,mark}=k;
    k.view(-19,13,[237,123,0],424);
    k.baseplate(240,220,416,96);
    for(const [i,v] of [a,b].entries()){
      const x=119+236*i,h=i?4.9:19.6,home=201-7.5*h;
      const y=201-7.5*max(0,h-4.9*max(0,v)**2/4),hit=y===201;
      for(const d of [-1,1]){
        const X=x+31*d;
        rod([X,219,-8],[X,home-24,-8],3.1,"steel");
        rod([X,220,-8],[X,209,-8],9,"dark");
        rod([X,home-23,-8],[X,home-17,-8],5.8,"brass");
      }
      box([x,home-19,0],87,7,31,"slate");
      rod([x,home-22,7],[x,home-10,7],11,"copper");
      rod([x,home-13,7],[x,home-9,7],8,"dark");
      ball([x+21,home-24,7],3.5,v<0?"sun":"glow");
      box([x,216,7],73,7,42,"dark");
      rod([x,213,7],[x,210,7],19,hit?"sun":"brass",16);
      if(v>0)for(let j=0;j<min(v,i?2:4);j++){
        const py=home+7.5*4.9*j*j/4;
        ball([x,py,7],5,"haze");
      }
      if(studio&&v>0&&v<=(i?2:4))rod([x,home+7.5*4.9*(v-1)**2/4,7],[x,y,7],3.8,i?"sun":"mint");
      ball([x,y,7],9,i?"sun":"mint");
      if(hit)for(const r of [17,26])k.hoop([x,201,7],r,1,"sun",[0,1,0]);
      if(!studio)mark(i?"低い塔の電磁石":"高い塔の電磁石",[x,home-11,13],v<0?(i?"low":"high"):undefined);
    }
    if(studio){
      const Y=(i,t)=>201-7.5*4.9*((i?2:4)**2-t*t)/4;
      const gate=Y(0,release??0),y=Y(side,frame);
      for(let i=0;i<2;i++){
        const x=55+236*i;
        rod([x,Y(i,0)-6,7],[x,218,7],3,"chrome");
        for(let j=0;j<=(i?2:4);j++)box([x,Y(i,j),11],15,1.6,6,"chalk");
      }
      rod([181,47,7],[181,218,7],3,"chrome");
      for(let j=0;j<=4;j++)box([181,Y(0,j),11],15,1.6,6,"chalk");
      box([181,gate,15],22,11,14,"sun");rod([181,gate,7],[119,gate,7],1,"sun");
      k.slide("連動光ゲート",[181,gate,22],"relay",seq(4,(_,j)=>[181,Y(0,j),22,211,Y(0,j)]));
      const x=55+236*side;
      box([x,y,11],24,16,16,"blue");rod([x+10,y,7],[x+18,y,7],6,"dark");
      rod([x+18,y,7],[x+64,y,7],1,"ray");
      k.pad("両塔のカメラのシャッター",[x,y,16],"shutter",
        plane((u,v)=>[55+236*u,Y(0,0)+147*v,16],(u,v)=>[55+236*u,Y(0,0)+147*v]));
    }else if(k.final){
      const Y=j=>201-7.5*19.6+7.5*4.9*j*j/4;
      const gate=Y(clip(b<0?max(0,a):a-b,0,4));
      rod([181,Y(0)-8,7],[181,214,7],3,"chrome");
      for(let i=0;i<=4;i++)box([181,Y(i),12],14,1.8,7,"chalk");
      if(b<=0||a>=b){
        box([181,gate,15],22,11,14,"blue");
        rod([181,gate,7],[118,gate,7],1,"ray");
        if(b<=0)k.slide("連動光ゲート",[181,gate,22],"gate",seq(4,(_,j)=>[181,Y(j),22,211,Y(j)]));
      }
    }
    box([236,200,12],80,38,47,"slate");
    for(let i=0;i<5;i++)ball([210+13*i,189,36],3,i<max(a,b)?"glow":"dark");
    knob(k,223,205,34,8,max(a,b)*.9,"brass");disc(k,250,205,36,7,9,"red");
    mark(studio?"落下を撮影":"半秒タイマー",[223,205,43],studio?"expose":"step");
    mark("回収スイッチ",[250,205,43],"lift");
  });

  solid("relative-motion",(k,[leg,p,q,forecast,draw])=>{
    const {box,ball,rod,mark}=k;
    k.view(-17,39,[241,144,0],460);
    box([240,174,0],434,27,214,"slate");
    box([240,149,0],432,28,180,"water");
    for(const s of [-1,1]){
      box([240,150,98*s],433,40,18,"wood");
      for(const x of [201,278])rod([x,156,s*85],[x,117,s*85],4,"dark");
      for(let i=0;i<7;i++)box([204+i*12,125,s*90],11,8,27,"wood");
    }
    ball([240,138,0],28,"brass",12,19);
    ball([231,129,-6],11,"steel",9,9);
    for(let j=0;j<7;j++)k.arrow([42+55*j,133,j%2?36:-45],[71+55*j,133,j%2?36:-45],1.37,"ray");
    // Same 4 diagram units per metre across and along the channel.
    const route=[[240,128,80],[240+4*p,128,0],[240+4*q,128,-80]].slice(0,leg+1);
    if(k.prior.length){
      const [count,m,f]=k.prior.at(-1);
      k.path([[240,133,80],[240+4*m,133,0],[240+4*f,133,-80]].slice(0,count+1),1.1,"brass");
    }
    if(leg){
      const [x,y,z]=route.at(-1),elbow=[x-60,124,z];
      k.arrow(route.at(-2),elbow,1.4,"blue");
      k.arrow(elbow,[x,124,z],1.4,"sun");
    }
    k.path(route,1.7,k.final&&draw&&leg===2&&kit.studio.channel(p,q)<7?"laser":"glow");
    const [x,y,z]=route.at(-1);
    const heading=leg?atan2(4*(leg===1?p:q-p)-60,80):0;
    const at=(r,h,v)=>[x+r*cos(heading)-v*sin(heading),y-h,z+r*sin(heading)+v*cos(heading)];
    for(const d of [-1,1]){
      k.beam(at(d*8,1,13),at(d*8,2,-8),6,4,"ceramic");
      k.rod(at(d*8,2,-8),at(0,2,-17),3,"ceramic");
    }
    box(at(0,1,0),14,6,26,"blue",0,-heading);
    box(at(0,8,0),12,9,14,"ceramic",0,-heading);box(at(0,13,0),15,3,16,"red",0,-heading);
    rod(at(0,14,0),at(0,28,0),1,"steel");
    if(k.final&&draw){
      const drift=k.prior[1][1],water=240+4*(p-drift);
      k.hoop([240,131,0],28,1.4,"brass",[0,1,0]);
      rod([34,133,0],[445,133,0],.7,"ceramic");
      if(leg)k.path([[240,127,80],[water,127,0],[240+4*(q-2*drift),127,-80]].slice(0,leg+1),1.7,"blue");
      if(leg<2){
        const point=[leg?water:240,127,leg?0:80];
        ball(point,5,"blue");
        k.pad("対水航路",point,"pilot",plane((u,v)=>[480*u,127,-80+160*v],(u,v)=>[480*u,40+160*v]));
      }
      if(leg)mark("渡し船",at(0,11,0),"again");
      return;
    }
    const fx=240+4*forecast;
    flag(k,fx,130,-96,"mint");
    if(!leg)k.slide("流される距離の予測旗",[fx,92,-96],leg?undefined:"drift",[[120,92,-96,130,224],[360,92,-96,310,224]]);
    if(leg)mark("渡し船",at(0,11,0),"again");
    for(const [key,d,label] of [[k.tools.has("coast")?"coast":"hold",0,"真向かいへの航路"],["left",-60,"上流への航路"],["right",60,"下流への航路"]]){
      if(k.tools.has(key)){
        const point=[x+d,!d&&!leg?119:129,z-80];
        k.hoop(point,9,2,"hot",[0,1,0]);mark(label,point,key);
      }
    }
  });

  solid("ticker-tape",(k,[left,right,acc,v1=26,next=29,c1=left?5:3,c2=right?17:21])=>{
    const {box,rod,mark}=k;
    k.view(12,36,[221,141,0],445);
    k.baseplate(230,174,442,194);
    const X=p=>52+9*p,head=k.final?103:371;
    // Two paper reels, feed roller and the solenoid-mounted stylus.
    for(const x of [33,425]){
      disc(k,x,130,-39,33,48,"ceramic");
      for(const z of [-66,-11])disc(k,x,130,z,36,4,"wood");
      disc(k,x,130,-39,6,69,"chrome");
      box([x,147,-72],11,54,7,"steel");
    }
    box([229,101,-38],387,3,46,"ceramic");
    for(const p of [0,1,9,25])rod([X(p),100,-38],[X(p),98,-38],3.5,"rubber");
    box([head,111,-38],36,12,56,"dark");
    k.stand(head,45,-76,173);
    rod([head,46,-77],[head,46,-38],4,"steel");
    rod([head,46,-38],[head,77,-38],13,"copper");
    rod([head,77,-38],[head,99,-38],4,"steel",1);
    if(k.final){
      box([235,137,44],386,5,36,"brass");
      for(const x of [58,412])box([x,156,44],17,36,34,"slate");
      // The horizontal leadscrew sets acceleration. The vertical one sets v(0.10 s).
      box([223,64,-77],205,82,9,"dark");
      const link=(u,v)=>[132+182*u,33+62*v,-68],arm=link(acc/2.8,(34-v1)/20);
      for(let j=0;j<=7;j++)rod(link(j/7,0),link(j/7,1),.8,"steel");
      for(let j=0;j<=5;j++)rod(link(0,j/5),link(1,j/5),.8,"steel");
      rod(link(0,(34-v1)/20),link(1,(34-v1)/20),2.3,"brass");
      rod(link(acc/2.8,0),link(acc/2.8,1),2.3,"chrome");
      k.ball(arm,5,"hot");
      k.pad("穴あけ型の二軸調整棒",arm,"pitch",plane(link,(u,v)=>[106+270*u,130+90*v]));
      if(k.prior[0]?.[3]!=null)rod([X(k.prior[0][3]),97,-55],[X(k.prior[0][3]),97,-21],1.7,"violet");
      for(const [fold,pos] of [[left,5],[right,17]])if(fold)k.hoop([X(pos),98,-38],4,1.3,"hot",[0,1,0]);
      const at=X(next);
      rod([X(26),72,-12],[X(40),72,-12],2.4,"chrome");
      for(const end of [26,40])rod([X(end),72,-12],[X(end),174,-12],2.4,"steel");
      box([at,72,-12],14,13,17,"hot");
      rod([at,72,-12],[at,72,-38],2.4,"brass");
      rod([at,72,-38],[at,83,-38],4,"slate");
      rod([at,83,-38],[at,99,-38],1.5,acc===2&&v1===20&&next===36?"glow":"laser");
      k.slide("次の打点の光ゲート",[at,72,-12],"advance",[[X(26),72,-12,306,20],[X(40),72,-12,446,20]]);
      let p=0;
      for(let i=0;i<=5;i++){
        const x=X(p);
        rod([x,145,44],[x,123,44],2.4,"dark");
        rod([x,123,44],[x,117,44],4.1,"steel");
        if(i)k.rod([x,115,44],[x,99,-38],1,i%2?abs(p-i*i)<.001?"glow":"laser":"haze");
        p+=v1/10+(i-.5)*acc;
      }
    }else{
      if(left||right){
        const x=X(v1===26?(left?5:17):v1);
        rod([X(1),156,82],[X(25),156,82],2,"chrome");
        box([x,156,82],15,14,12,"violet");rod([x,152,82],[x,98,-18],1,"violet");
        k.slide("穴の予測ピン",[x,156,82],"guess",[[X(1),156,82,56,216],[X(25),156,82,296,216]]);
      }
      for(const [a,b,q,key,label,lo,hi] of [[1,9,c1,"foldA","左の折り目",2,8],[9,25,c2,"foldB","右の折り目",11,23]]){
        // Measured lengths are laid side by side so both edges are
        // visible from above, even when they differ by only one tick.
        const at=p=>[X(p),139,44];
        box([(X(a)+X(b))/2,151,43],9*(b-a),5,47,"dark");
        for(const [z,length,c] of [[31,q-a,"mint"],[54,b-q,"blue"]]){
          box([X(a)+4.5*length,146,z],9*length,4,20,"ceramic");
          box([X(a+length),144,z],4,6,20,c);
        }
        rod([X(q),139,18],[X(q),139,66],2.8,"brass");
        k.slide(label,at(q),key,[lo,hi].map(p=>[...at(p),46+10*p,149]));
      }
    }
    mark("電磁式打点針",[head,82,-38]);
    mark("元の紙テープ",[X(9),100,-38]);
  });


  solid("measurement-error",(k,[zero,gain,m])=>{
    const {box,rod,ball,mark}=k;
    k.view(17,16,[232,130,0],447);
    k.baseplate(240,215,426,123);
    // Comparator anvils share the same zero and gain adjustments.
    for(let i=0;i<2;i++){
      const x=140+197*i,y=169-i*73,test=!!(m&1<<i),err=zero+i*(gain-100);
      box([x,197,-6],122,37,73,"dark");
      k.stand(x-45,43,-21,178);
      rod([x-45,51,-21],[x+19,51,-21],6,"steel");
      box([x,54,-9],34,16,34,"brass");
      // A fixed zero index is visible before contact. The moving pointer
      // only appears after this comparator has actually been sampled.
      disc(k,x,54,10,40,18,"slate");disc(k,x,54,20,37,2,test?"ceramic":"dark");
      k.hoop([x,54,21],38,2.5,"chrome");
      for(let j=-10;j<=10;j++){
        const tick=r=>[x+r*sin(.19*j),54-r*cos(.19*j),22];
        rod(tick(j%5?30:25),tick(34),j%5?1:1.7,test?"dark":"ceramic");
      }
      k.prism([[x-5,12],[x+5,12],[x,19]],24,3,"hot");
      if(k.final){
        const [O,K]=k.prior[0],a=.19*(O+i*(K-100));
        rod([x,54,23],[x+28*sin(a),54-28*cos(a),23],1.1,"blue");
      }
      if(test)rod([x,54,24],[x+29*sin(.19*err),54-29*cos(.19*err),24],1.8,"red");
      ball([x,54,25],4,"brass");
      rod([x,73,0],[x,90,0],6,"slate");rod([x,90,0],[x,y-(test?0:6),0],3,"chrome");
      rod([x,179,0],[x,169,0],23,"chrome");
      if(i)box([x,132.5,0],29,73,25,"steel");
      ball([x+41,197,32],6,test?(err?"hot":"glow"):"blue");
      knob(k,x,197,32,14,(i?gain-100:zero)*.45,i?"brass":"mint");
      mark(i?"ブロックゲージ":"ゼロ基準面",[x,y,13],i?"long":"short");
      const a=.45*(i?gain-100:zero);
      k.slide(i?"倍率つまみ":"ゼロ調整つまみ",[x+13*sin(a),197-13*cos(a),45],i?"gain":"zero",
        dial(x,197,45,13,-2.25,2.25,t=>[57+216*i+150*t,153]));
    }
    if(k.final){
      const z=zero+gain,lo=max(-5,z-105),hi=min(5,z-95),level=q=>134-10*q;
      const at=[240,level(zero),54];
      rod([240,level(lo)+5,54],[240,level(hi)-5,54],3,"chrome");
      for(let i=lo;i<=hi;i++)box([240,level(i),54],12,1,8,"chalk");
      rod(at,[140,197,41],2,"mint");rod(at,[337,197,41],2,"brass");
      box(at,26,12,18,"blue");
      if(lo<hi)k.slide("逆動レバー",at,"link",[lo,hi].map(z=>[240,level(z),54,240,153-8*z]));
    }
  });

  solid("terminal-velocity",(k,[h,c,f,start])=>{
    const {landing,at,r:launch,old}=kit.studio.chuteFlight(k,h,c,f,start);
    const {rod,box,mark}=k;
    k.view(-21,13,[236,123,0],423);
    k.baseplate(239,218,419,139);
    for(const X of [60,204]){
      k.stand(X,22,-33,217);
      for(let j=0;j<5;j++)box([X,195-34*j,-33],9,3,9,"brass");
    }
    const y=195-8.5*h;
    rod([60,22,-33],[204,22,-33],4,"chrome");
    rod([60,y,-33],[204,y,-33],1.6,"sun");
    box([60,y,-33],15,10,16,"hot");
    // Model canopy and its sewn suspension lines. Hold the last landing in view.
    function chute(x,y,r,z,i){
      const W=r*.48;
      k.ball([x,y,z],r,i===c?"mint":"smoke",W,r);
      k.hoop([x,y,z],r,1.6,"ceramic",[0,1,0]);
      for(let j=0;j<6;j++){
        const a=j*turn/6;
        rod([x+r*cos(a),y,z+r*sin(a)],[x+7*cos(a),y+r*.85,z+7*sin(a)],.84,"steel");
      }
    }
    const Y=f?194:58,X=v=>133+12*v,x=X(f?landing:launch);
    if(!old){
      for(let j=0;j<3;j++)k.arrow([65,156+18*j,1],[98,156+18*j,1],1.5,"ray");
      if(f)k.path(seq(32,u=>[X(at(16-16*u)),59+136*u,17]),1.4,"sun");
    }
    if(k.final){
      rod([73,32,17],[133,32,17],2.2,"chrome");
      for(let i=-5;i<=0;i++)box([X(i),32,19],1,8,3,"steel");
      box([X(launch),32,17],11,10,8,"blue");
      k.slide("投下レール",[X(launch),32,20],"rail",[[73,32,20,73,20],[133,32,20,133,20]]);
    }
    rod([133,217,17],[133,212,17],57,"rubber");
    k.hoop([133,211,17],31,2,"chalk",[0,1,0]);
    block(k,[x,Y+8,17],27,16,23);
    if(f){
      const r=c*18;
      chute(x,Y-.85*r,r,17,c);
      k.arrow([81,Y-57,14],[81,Y-57+48/c,14],1.9,"ray");
    }else{
      rod([133,22,-33],[133,22,17],3,"steel");
      rod([x,k.final?32:22,17],[x,58,17],1.4,"brass");
      box([x,Y-5,17],24,10,18,"mint");
    }
    for(let i=1;i<=3;i++){
      const x=199+i*66,r=10*i;
      box([x,204,0],49,26,48,"slate");
      rod([x,191,0],[x,117,0],3,"steel");
      chute(x,117-r*.85,r,0,i);
      disc(k,x,204,25,7,5,i===c?"glow":"dark");
      mark(["小型傘","中型傘","大型傘"][i-1],[x,112-r*.85,r*.45],"canopy"+(i-1));
    }
    if(k.final)k.slide("展開高度の留め具",[60,y,-32],"cord",[[60,59,-32,200,38],[60,186.5,-32,200,188]]);
    mark("貨物フック",[x,Y,17],k.final?"dispatch":"drop");
  });

  solid("motion-sensor",(k,[a,b,m,delay=0])=>{
    const {box,rod,ball,mark}=k;
    k.view(19,36,[240,139,0],426);
    box([240,165,0],350,23,221,"dark");
    const p=(x,y,h=0)=>[96+36*x,153-h,90-36*y];
    for(let i=0;i<=8;i++)rod(p(i,0),p(i,5),.74,"steel");
    for(let j=0;j<=5;j++)rod(p(0,j),p(8,j),.74,"steel");
    for(const x of [83,397])for(const z of [-95,95])box([x,190,z],18,33,18,"steel");
    torso(k,...p(a,b),"mint",1.25);
    k.hoop(p(a,b,1),15,1.5,"glow",[0,1,0]);
    k.pad("演者の推定位置",p(a,b,44),"target",plane((u,v)=>p(1+6*u,4-3*v,44),(u,v)=>[132+216*u,52+108*v]));
    const rail=k.tools.has("receiver"),j=m<0?8:m;
    const station=i=>[8-max(0,i-5),min(5,i)];
    const stations=rail?[[0,0],station(j)]:k.final?[[0,0],[8,0],[5,5],[8,5]]:[[0,0]];
    for(const [i,[x,y]] of stations.entries()){
      const pos=p(x,y,35),live=k.final?rail||i===0||m===i-1:!!m;
      rod(p(x,y),p(x,y,35),3,"steel");rod(p(x,y),p(x,y,5),12,"slate");
      const d=hypot(x-a,y-b),end=[pos[0]+12*(a-x)/d,pos[1],pos[2]-12*(b-y)/d];
      rod(pos,end,7,"blue",12);ball(end,7,live?(i?"sun":"glow"):"rubber");
      if(live)rod(end,p(a,b,35),1,i?"sun":"glow");
      if(rail&&i){
        const [sx,sy]=k.prior[0];
        rod(pos,p(sx,sy,35),.75,"red");
        const at=v=>p(...station(v),6);
        k.path([at(0),at(5),at(8)],2,"brass");
        k.slide("周辺のソナー",pos,"receiver",seq(8,(_,i)=>{
          const [x,y]=station(i);return [...p(x,y,35),96+36*x,196-36*y];
        }));
        const bar=v=>[75+6*v,152,129];
        box([225,163,129],320,15,30,"slate");
        rod(bar(0),bar(50),1.5,"steel");
        for(const [u,v,mat,z]of [[sx,sy,"red",138],[3,4,"sun",120]]){
          const [X]=bar(2000*hypot(x-u,y-v)/340);
          box([X,147,z],4,15,5,mat);
        }
        box(bar(delay),18,3,27,"glass");box([75+6*delay,148,129],2,9,22,"ray");
        k.slide("反射音の受信窓",bar(delay),"scope",[[...bar(0),36,216],[...bar(50),386,216]]);
      }else if(i||!k.final)mark(["ソナー A","ソナー B","ソナー C","ソナー D"][i],pos,i?"station"+(i-1):"left");
    }
    if(k.final||m)k.path(seq(50,t=>p(5*cos(t*PI/2),5*sin(t*PI/2),1)),1,"mint");
    if(k.final)k.hoop(p(...k.prior[0].slice(0,2),1),13,2,"red",[0,1,0]);
  });

  solid("reaction-time",(k,[t,b,j])=>{
    const {box,rod,mark}=k;
    const {freight,brake,onset,d,done,film,limit}=kit.studio.mechanics.stopRun(k,t,b,j),x=46+7*d;
    k.view(-18,23,[240,139,0],470);
    box([240,177,0],454,19,129,"slate");
    for(let i=0;i<12;i++)box([46+i*35,167,31],19,1,3,"chalk");
    for(const X of [46,291])box([X,166,0],5,2,110,X===46?"chalk":"sun");
    if(k.final||done){
      const cut=k.final?k.prior[0][2]??10:j??10;
      const stamps=k.final?kit.studio.mechanics.stopRun({prior:[],final:false},0,-1).film:film;
      for(const [a,b,m]of [[0,cut,"hot"],[cut,20,"ray"]])box([46+3.5*(a+b),165,56],(b-a)*7,3,8,m);
      for(const p of stamps)box([46+7*p,163,56],1.2,1.5,10,"chalk");
    }
    if(k.final&&b<0){
      for(const z of [-36,36])rod([x,164,z],[x,105,z],2,"chrome");
      rod([x,105,-36],[x,105,36],2,"mint");box([x,105,36],16,11,9,"blue");
      k.slide("信号センサーのアーチ",[x,105,40],"trip",[[46,105,40,46,81],[46+70*limit,105,40,46+70*limit,81]]);
    }
    if(k.final&&done){
      for(const [lo,hi,m]of [[10*b,onset,"hot"],[onset,d,"ray"]])box([46+3.5*(lo+hi),165,39],(hi-lo)*7,3,8,m);
      for(const z of [-10,10])box([46+3.5*(onset+d),166,z],(d-onset)*7,1.5,4,"rubber");
    }
    box([x,151,0],57,16,34,"red");box([x-4,140,0],35,11,31,"smoke");
    box([x-6,133,0],29,4,31,"red");
    for(const sign of [-1,1]){
      wheel(k,x+18*sign,159,16,8.5,"slate",x/8.5);
      disc(k,x+18*sign,159,-16,8,6,"rubber");
      k.ball([x-29,148,sign*12],3,b>=0&&t>=b+1?"laser":"red");
      k.ball([x+29,148,sign*11],2.8,"sun");
    }
    for(const [X,red] of [[91,b>=0],[291,t>=b+1&&b>=0]]){
      rod([X,167,-39],[X,65,-39],3,"steel");rod([X,167,-39],[X,155,-39],9,"dark");
      box([X,64,-39],27,57,17,"rubber");
      for(const v of [0,1])disc(k,X,51+25*v,-29,9,4,red===!!v?"dark":v?"glow":"laser");
    }
    mark("合図灯",[91,56,-28],k.tools.has("brake")?"brake":undefined);
    mark("反応試験車",[x,140,14],b<0?"tick":k.final?"finish":"print");
    mark("停止線",[291,166,25]);mark("出発位置",[46,166,4],"resetCar");
    if(freight){
      for(const d of [-1,1])rod([179,166,30*d],[179,134,30*d],2,"blue");
      box([179,166,0],3,1,61,"ray");
      const X=339+28*(brake-2);
      box([395,148,-48],122,35,16,"slate");
      rod([395,135,-44],[X,81,-44],3,"chrome");k.ball([X,81,-44],9,brake>4?"red":"brass");
      rod([339,82,-57],[451,82,-57],2,"steel");rod([395,82,-57],[451,82,-57],2.4,"red");
      if(b<0)k.slide("ブレーキレバー",[X,81,-44],"pressure",[[339,81,-44,339,53],[451,81,-44,451,53]]);
    }
    if(k.tools.has("seam")){
      const X=46+7*j;
      box([X,162,56],3,9,15,"brass");
      k.slide("反応区間の終点",[X,160,56],"seam",[[46,160,56,46,207],[186,160,56,186,207]]);
    }
  });

  solid("chase-and-meet",(k,[start,t,m])=>{
    const {box,rod,mark}=k;
    k.view(21,23,[240,141,0],462);
    box([237,168,0],438,22,180,"wood");
    for(const z of [-79,0,79])box([237,156,z],435,2,3,"chalk");
    const a=38+48*t,b=38+6*(start+t*t),P=38+6*start;
    for(let j=1;j<=6;j++){
      box([38+48*j,156,-63],4,2,9,"mint");
      box([38+6*(start+j*j),156,63],4,2,9,"hot");
      if(k.final&&k.prior.length&&k.prior[0].slice(1).includes(j))
        box([38+48*j,155,0],2,2,148,"violet");
    }
    for(const [x,z,v,c] of [[a,-37,8,"mint"],[b,37,2*t,"hot"]]){
      torso(k,x,155,z,c,1.34,.18);
      const speed=[x,70,z];
      k.arrow(speed,[x+5*v,70,z],2,c);
      rod([x+11,115,z],[x+18,104,z>0?17:-17],4,"ceramic");
      box([x,155,z],4,2,51,c);
    }
    rod([a+18,104,-17],[a+18,104,16],2.8,"brass");
    for(const z of [31,43])box([P,153,z],12,5,9,"dark",-.34);
    const cam=m?38+48*m:a;
    for(const i of [-1,1])rod([cam+i*13,155,-78],[cam,89,-78],2.1,"steel");
    box([cam,81,-78],23,16,20,m?"mint":"dark");disc(k,cam,81,-63,7,11,"steel");
    k.slide("乙のスターティングブロック",[P,148,39],"lead",[[38,148,39,38,89],[182,148,39,182,89]]);
    mark("受け渡しカメラ",[cam,81,-57],"mark");
    k.slide("バトン",[a+18,104,0],"clock",[[104,104,0,98,201],[344,104,0,383,201]]);
  });

  solid("vernier-micrometer",(k,[m,a,b])=>{
    const {box,rod,mark}=k;
    k.view(-9,24,[229,128,0],453);
    // The scale starts 0.2 mm ahead of the moving jaw; contact faces still touch.
    const gap=m===2?6.3*20:0,x=74+gap,z=8;
    box([237,77,z],404,37,16,"steel");
    k.prism([[42,58],[74,58],[74,172],[63,155],[42,104]],z,23,"chrome");
    k.prism([[x,91],[x+36,91],[x+36,111],[x+12,158],[x,172]],z,23,"chrome");
    box([x+95,96,12],194,25,24,"slate");
    for(let i=0;i<=17;i++)box([74+i*20,75,17],1.2,i%5===0?16:9,2,"dark");
    for(let i=0;i<=10;i++)box([x+4+18*i,94,25],1.25,i%5===0?14:7,1,"ceramic");
    box([x+15,58,z],34,18,21,"slate");
    rod([x+17,52,z],[x+17,42,z],6,"brass");
    disc(k,x+150,113,z,12,20,"steel");
    if(m===1)box([74,143,22],3,51,4,"glow");
    if(m===2)disc(k,137,158,-6,gap/2,61,"slate");
    for(const [i,n] of [a,b].entries()){
      const X=310+68*i;
      box([X,183,0],67,62,40,"dark");
      for(let j=0;j<10;j++){
        const theta=(j-4.5)*.46;
        rod([X+22*sin(theta),183-22*cos(theta),21],[X+25*sin(theta),183-25*cos(theta),21],1.1,"steel");
      }
      knob(k,X,183,23,16,.46*(n-4.5),i?"mint":"brass");
      const a=(n-4.5)*.46;
      k.slide(i?"小数ダイヤル":"整数ダイヤル",[X+14*sin(a),183-14*cos(a),35],i?"fine":"main",
        dial(X,183,35,14,-2.07,2.07,t=>[40+360*t,145+52*i]));
    }
    mark("固定ジョウ",[65,120,z],"check");
    mark("可動ジョウ",m?[x+17,44,z]:[x+13,120,z],"clamp");
    if(m){
      const X=x+4+18*b,M=74+20*round((X-74)/20);
      rod([X,88,41],[X,119,41],2.2,"mint");
      k.hoop([X,85,39],12,2.2,"chrome");
      box([X,117,41],16,10,8,"blue");
      box([356,29,16],142,40,12,"dark");
      box([356,20,24],3,17,3,"brass");box([356+5*(X-M),38,24],3,17,3,"mint");
      k.slide("副尺の照合レンズ",[X,117,41],"scope",[0,9].map(i=>[x+4+18*i,117,41,56.4+gap*1.1+19.8*i,108]));
    }
  });


  solid("inertia",(k,[s,v,t,a=0,b=0,thrown=0])=>{
    const {box,rod,arrow,mark}=k;
    k.view(-20,23,[238,141,0],454);
    box([240,169,0],443,31,142,"water");
    box([240,152,0],444,5,142,"glass");
    for(const z of [-69,69])box([240,147,z],448,11,5,"ceramic");
    const T=b/5,q=thrown?s+v*T:s,x=clip(66+27*q,50,429),X=66+27*8;
    for(const z of [-27,27]){
      box([X,148,z],46,2,3,"hot");
      const z0=z*.55;
      k.path([[x-30,138,z0],[x-25,148,z0],[x+25,148,z0],[x+30,138,z0]],2.4,"chrome");
    }
    box([x,134,0],63,8,41,"wood");block(k,[x,115,0],37,29,32,"mint");
    if(k.final){
      const P=u=>[66+27*(s+(v+a)*T*u),90-8.5*(b*T*u-5*(T*u)**2),0];
      if(thrown){
        k.path(seq(48,P),1.5,"ray");k.ball(P(1),8,"hot");
        box([66+27*s,134,0],63,8,41,"haze");
      }else k.ball(P(0),8,"hot");
      arrow(P(0),[66+27*s+15*a,90-5*b,0],2.1,"sun");
    }
    arrow([x,81,25],[clip(x+17*v,17,465),81,25],2.5,"ray");
    for(const i of [3,4,5,6]){
      const u=66+54*i;
      box([u,150,-49],6,3,33,t===i?"glow":"steel");
      if(k.final&&i!==t)k.ball([u,133,-47],5,"haze");
    }
    if(k.final){
      k.pad("投げるときの相対速度",[66+27*s+15*a,90-5*b,0],"toss",plane(
        (u,v)=>[66+27*s-30+60*u,20+57.5*v,0],
        (u,v)=>[60+26*s-48+96*u,21+126.5*v]));
      mark("ボールを投げるそり",[x,114,13],"try");
    }else{
      mark("氷上そり",[x,127,15],k.tools.has("glide")?"glide":undefined);
      mark("出発点",[66,150,0],"return");
      for(const d of [-1,1]){
        rod([x+d*26,130,0],[x+d*26,104,0],3,"brass");
        const key=d===1?"left":"right";
        if(k.tools.has(key))mark(d===1?"左向きに押す":"右向きに押す",[x+d*26,104,0],key);
      }
    }
  });

  solid("newton2",(k,[m,a,b,gate])=>{
    const {rod,box,mark}=k;
    k.view(21,15,[240,135,0],464);
    k.baseplate(240,203,444,123);
    runway(k,38,442,181);
    trolley(k,240,181,0,"blue",111);
    for(const [s,F] of [[-1,k.final?a:8*a],[1,k.final?b:6*b]]){
      const u=240+s*31;
      box([u,139,0],10,35,17,"dark");
      rod([u,127,0],[u+s*29,127,0],13,"steel",9);
      for(let i=0;i<5;i++)rod([u+s*(5*i),127,0],[u+s*(5*i+1.8),127,0],14,"brass",13);
      rod([u+s*29,127,0],[u+s*45,127,0],9,"dark",16);
      if(F)rod([u+s*45,127,0],[u+s*(45+F*4),127,0],10,s>0?"sun":"ray",0);
      const key=k.final?s>0?"jetL":"jetR":s>0?"west":"east";
      if(k.final){
        // Exhaust is directed opposite the force it exerts on the trolley.
        const nozzle=v=>[u+s*(45+4*v),127,0];
        k.slide(s>0?"左向き推進器":"右向き推進器",nozzle(F),key,
          [0,23].map(v=>[...nozzle(v),240-s*(56+7*v),78]));
      }else mark(s>0?"左向き推進器":"右向き推進器",[u+s*34,127,0],k.tools.has(key)?key:undefined);
    }
    k.arrow([240,61,0],[240+6*(k.final?a-b:8*a-6*b),61,0],2,"glow");
    if(k.final&&a+b>0&&a+b<46){
      const rate=v=>[90+300*v/(a+b),192,57];
      const at=rate(a);rod([90,192,57],at,4,"mint");rod(at,[390,192,57],4,"brass");
      box(at,16,19,14,"chrome");
      k.slide("推力分配弁",at,"bypass",[max(0,a+b-23),min(23,a+b)].map(v=>[...rate(v),rate(v)[0],221]));
    }else if(k.phase===1){
      const F=8*a-6*b;
      const p=gate??2,X=96+120*p;
      scale(k,96,384,197,54,24,5);
      box([336,189,54],6,13,17,"chalk");
      if(m&&gate==null)k.ball([96+240*F/5,188,54],5,"mint");
      else{
        box([X,178,54],9,31,10,"blue");box([X,161,54],16,9,14,"dark");
        k.slide("通過時間計",[X,161,54],"arrival",[[96,161,54,96,192],[384,161,54,384,192]]);
      }
    }
    if(k.phase){
      const X=m?240:87,Y=m?135:87;
      block(k,[X,Y,0],38,41,31);
      if(!m){
        k.stand(87,38,-27,202);rod([87,38,-27],[87,38,0],4,"steel");
        rod([87,38,0],[87,67,0],1.4,"dark");
      }
      k.pad("着脱式の荷物",[X,Y,15],k.tools.has("hoist")?"hoist":undefined,plane((u,v)=>[87+153*u,87+48*v,15],(u,v)=>[64+176*u,50+54*v]));
    }
  });

  solid("incline",(k,[h,pad,f,joint])=>{
    const {box,beam,rod,mark}=k;
    const {mixed,d,old,photo}=kit.studio.runout(k,h,pad,joint);
    const y=177-6*h,x=184+min(d,5.3)*50.8,seam=mixed?184+50.8*joint:458;
    k.view(13,23,[239,148,0],474);
    k.baseplate(240,212,456,118);
    for(const z of [-28,28]){
      rod([47,210,z],[47,35,z],3.1,"chrome");
      rod([47,y+8,z],[47,y-6,z],6,"brass");
      beam([47,y-2,z],[184,175,z],5,5,"blue");
    }
    beam([47,y+4,0],[184,181,0],8,53,"steel");
    for(const [a,b,m] of [[184,seam,pad],[seam,458,2]]){
      box([(a+b)/2,184,0],b-a,14,66,["steel","blue","violet"][m]);
      for(let x=a+5;x<b-3;x+=[22,13,7][m])box([x,176.5,0],2,1,63,"rubber");
    }
    for(const u of [184,323,450])box([u,202,0],16,24,57,"dark");
    scale(k,184,438,180,45,20,4);
    const target=184+50.8*(k.final?4:2.5*h/10);
    if(target<458)k.hoop([target,175,0],18,2,"sun",[0,1,0]);
    if(k.final&&k.prior.length){
      box([184+50.8*old,175,39],3,7,21,"chalk");
      if(mixed)box([184+25.4*old,169,51],50.8*old,3,5,"violet");
    }
    const a=atan2(6*h,137),cx=f?x:47+8*sin(a),cy=f?168:y-8*cos(a);
    // This runner slides, so there is no rotational-energy term.
    beam([47-13*cos(a),y+4-13*sin(a),0],[47,y+4,0],8,53,"steel");
    if(f&&d>5.3)k.arrow([436,168,0],[469,168,0],3,"mint");
    else box([cx,cy,0],22,16,27,"mint",f?0:a);
    if(f){
      k.path([[47,y-6,19],[184,172,19],[x,172,19]],1.3,"ray");
      for(let j=0;j<=4;j++){
        const z=184+photo(j/4)*50.8;
        if(z<455)k.ball([z,172,19],3,"mint");
      }
    }
    k.slide("上端の高さ調整部",[47,y,28],mixed?"height":"rise",[[47,57,28,21,58],[47,159,28,21,160]]);
    mark("交換式摩擦マット",[(184+seam)/2,177,-14],"mat");
    mark("台車",[cx,cy,0],k.final?"release":"sample");
    if(mixed){
      for(const s of [-1,1])rod([seam,174,31*s],[seam,137,31*s],2,"chrome");
      rod([seam,137,-31],[seam,137,31],2,"blue");
      box([seam,137,31],15,10,10,"steel");
      k.slide("継ぎ目の速度ゲート",[seam,137,31],"splice",[.5,3.75].map(v=>[184+50.8*v,137,31,184+50.8*v,134]));
    }
  });

  solid("incline-applied-force",(k,[f,m,theta=30,clip])=>{
    const {beam,box,rod,mark}=k;
    k.view(16,16,[221,125,0],454);
    k.baseplate(230,217,420,128);
    if(k.final){
      const a=rad(theta),fr=19.6*sin(a)-f,limit=9.8*cos(a);
      const p=(s,h=0,z=0)=>[220+s*cos(a)-h*sin(a),120-s*sin(a)-h*cos(a),z];
      for(const z of [-30,30])k.prism([[174,215],[266,215],[220,120]],z,9,"steel");
      beam(p(-160,-6),p(160,-6),11,56,"wood");
      disc(k,220,120,0,9,84,"brass");
      block(k,p(0,19),50,37,36,"slate",-a);
      k.coil(p(26,17),p(57,17),6,8,1.6,"copper");
      rod(p(57,17),p(134,17),1.6,"dark");rod(p(134,0),p(134,22),4,"steel");
      rod(p(159,0,-36),p(159,0,36),6,"brass");
      k.arrow(p(20,44),p(20+11*f,44),2.4,"sun");
      k.arrow(p(0,3,29),p(8*fr,3,29),2.6,abs(fr)>limit?"laser":"glow");
      if(clip!=null){
        const tip=t=>[220+222*cos(rad(t)),120-222*sin(rad(t)),35];
        k.path(seq(42,q=>tip(q*42-21)),2.5,"steel");
        const pos=tip(clip),c=19.6*sin(rad(clip))-f;
        box(pos,19,14,12,"violet");
        k.ball([pos[0],pos[1],44],5,m&&theta<=clip?abs(c)<=.25?"glow":"laser":"rubber");
        rod(pos,[220+164*cos(rad(clip)),120-164*sin(rad(clip)),35],1,"violet");
        k.slide("摩擦反転センサー",pos,"sensor",seq(42,q=>{
          const v=tip(q*42-21);return [...v,v[0],v[1]];
        }));
      }
      k.stand(36,144,7,214);
      box([36,115,7],44,51,37,"dark");
      disc(k,36,115,27,16,18,"steel");disc(k,36,115,39,12,6,m?"glow":"rubber");
      k.slide("斜面の右軸",p(159,0,35),"tilt",seq(32,t=>{
        const q=rad(-32+64*t);
        return [220+159*cos(q),120-159*sin(q),35,220+164*cos(q),120-164*sin(q)];
      }));
      mark("記録カメラ",[36,115,39],"photo");
      mark("固定した引く力",p(56,17,0));
      return;
    }
    const p=(s,h=0,z=0)=>[48+.8660254*s-h/2,209-.5*s-.8660254*h,z];
    beam(p(0,-5),p(327,-5),10,74,"wood");
    for(const z of [-27,27]){
      beam(p(311,-8,z),[324,216,z],10,8,"slate");beam(p(127,-8,z),[324,213,z],6,5,"steel");
    }
    block(k,p(105,21),57,40,46,"slate",-PI/6);
    rod(p(132,22),p(140,22),2,"dark");
    k.coil(p(140,22),p(151+7*f,22),6,8,1.3,"copper");
    const eye=p(161+7*f,22);
    k.hoop(eye,9,2.2,"chrome");
    const friction=9.8-f,valid=abs(friction)<=9.8*cos(PI/6);
    k.arrow(p(105,0,36),p(105+8*friction,0,36),2.4,valid?"glow":"red");
    k.arrow(p(105,48),p(105+6*f,48),2,"sun");
    k.stand(395,142,8,215);box([395,112,9],61,51,32,"dark");
    disc(k,395,112,29,16,17,"slate");disc(k,395,112,39,12,8,"glass");
    for(let i=0;i<2;i++)k.ball([381+23*i,82,12],6,m&(1<<i)?"glow":"rubber");
    k.slide("引き輪",eye,"ring",[0,154].map(v=>[...p(161+v,22),38+(152+v)*cos(PI/6),212-(152+v)/2-18*cos(PI/6)]));mark("記録カメラ",[395,112,44],"record");
    mark("接触面",p(105,0,28));
  });

  solid("table-hanger",(k,[n,r])=>{
    const {box,rod,mark}=k;
    const moving=n>=6,slide=moving?(k.final?r*.48:r*58):0,x=79+slide,y=94+slide;
    k.view(-19,17,[222,138,0],439);
    k.baseplate(225,222,430,138);
    box([188,76,0],325,12,59,"wood");
    for(const u of [43,319])box([u,152,0],16,140,48,"slate");
    pulleyFrame(k,352,69,0,12,220);
    box([x,58,0],78,23,40,"mint");
    k.path([[x+38,57,0],[352,57,0],...seq(8,t=>[352+12*sin(t*PI/2),69-12*cos(t*PI/2),0]),[364,y,0]],1.8,"sun");
    for(const d of [-1,1])rod([364,y,0],[364+21*d,y+33,0],1.5,"copper");
    box([364,y+34,0],49,5,33,"brass");
    for(const z of [-16,16]){
      rod([364,y,0],[364,y+29,z],1.5,"steel");
      box([364,y+30,z],49,5,3,"slate");
    }
    k.hoop([364,y,0],4,1.7,"chrome");
    for(let j=0;j<15;j++){
      const pos=j<n?[352+12*(j%3),y+29-6*Math.floor(j/3),0]:[x+12*((j-n)%5-2),43-6*Math.floor((j-n)/5),0];
      box(pos,11,5.6,22,j<n?"hot":"blue");
    }
    if(k.final){
      const meter=79+r*.48;
      fork(k,meter,70,0,moving?"mint":"red");
      scale(k,79,170.2,87,41,19);
      const divider=86+14*(15-n);
      box([191,155,36],228,41,10,"dark");
      for(let j=0;j<15;j++)box([93+14*j,155,44],11,23,5,j<15-n?"blue":"hot");
      rod([83,174,47],[306,174,47],2,"steel");
      box([divider,156,50],4,42,6,"brass");k.ball([divider,174,50],5,"brass");
      k.slide("可動光電ゲート",[meter,46,26],"gate",[[79,46,26,44,138],[170.2,46,26,424,138]]);
      k.slide("分銅の配分",[divider,174,50],"split",[[86,174,50,60,204],[282,174,50,368,204]]);
    }else{
      mark("台車の分銅",[x,42,0],"up");mark("つりかごの分銅",[364,y+29,0],"down");
      mark("解放点",[x+38,57,0],"go");
    }
  });

  solid("rope-over-edge",(k,[h,a,b,shot])=>{
    const delayed=k.final&&shot!=null,run=delayed?kit.studio.chainCamera(h,a,b):null;
    const {box,rod,mark}=k;
    k.view(32,16,[229,122,0],430);
    k.baseplate(233,218,407,153);
    box([150,60,0],211,15,132,"wood");
    for(const x of [63,237])box([x,141,0],14,156,114,"slate");
    if(k.final){
      const t=delayed?b:min(60,a),angle=v=>rad(-125+250*v/60);
      const point=v=>[147+38*sin(angle(v)),126-38*cos(angle(v)),76];
      box([147,126,63],107,103,16,"dark");disc(k,147,126,72,40,6,"slate");
      for(let j=0;j<=60;j+=10)k.ball(point(j),2,"chalk");
      rod([147,126,76],point(t),2.1,a*2===b?"mint":"brass");
      k.ball(point(t),5,"hot");
      if(delayed)k.slide("次の撮影までの遅れ",point(t),"lag",seq(60,(u,j)=>{
        const angle=rad(4*j-120);
        return [...point(j),381+56*sin(angle),132-56*cos(angle)];
      }));
      else k.slide("等間隔シャッター",point(t),"interval",seq(60,(u,j)=>[...point(j),143+280*u,221]));
    }
    const snap=k.final?[a,b]:[0];
    for(const [i,t] of snap.entries()){
      const length=delayed?(i?shot?run.length:run.start:run.gate):k.final?Math.cosh(sqrt(9.8/4)*t/100):h/4,z=k.final?40-80*i:0;
      const under=42*length,Y=46+under;
      const start=262-168+under;
      // The edge scale is behind the chain, at one graduation per link.
      box([273,130,z-9],19,173,4,"ceramic");
      for(let j=0;j<=16;j++)box([j%4?279:276,46+j*10.5,z-6],j%4?6:12,1.8,2,"slate");
      k.path([[start,46,z],[256,46,z],[262,52,z],[262,Y,z]],2.4,"dark");
      for(let j=0;j<=16;j++){
        const u=10.5*j-(168-under),pt=[262+min(0,u),46+max(0,u),z];
        k.ball(pt,5.4,u>0?"hot":"mint");
      }
      k.hoop([262,Y,z],7,1.35,"sun");
      const X=i?390:339;
      k.stand(X,Y,z,217);box([X,Y,z],36,24,23,"dark");
      rod([X-17,Y,z],[X-31,Y,z],10,"steel",8);rod([X-31,Y,z],[X-34,Y,z],7,i?"hot":"blue");
      if(k.final||b)rod([262,Y,z],[X-34,Y,z],.8,i?"sun":"ray");
      if(delayed){
        if(i)mark("第 2 シャッター",[X,Y,z+12],"shoot");
        else k.slide("第 1 シャッター",[X,Y,z+12],"beam",[1.5,3].map(h=>[X,46+42*h,z+12,260,42+44*h]));
      }else if(k.final)k.slide(i?"第 2 シャッター":"第 1 シャッター",[X,Y,z+12],i?"last":"first",
        seq(30,u=>[X,46+42*Math.cosh(sqrt(9.8/4)*1.2*u),z+12,64+360*u,63+101*i]));
      else mark("加速度計",[X,Y,z+12],"chip");
      if(!k.final)k.slide("つり下がった鎖の端",[262,Y,z],"end",[[262,56.5,z,268,53],[262,203.5,z,268,207]]);
    }
  });

  solid("friction",(k,[F,m,c])=>{
    const {rod,mark,box}=k;
    const x=m===1?167:130,X=235+16*F;
    k.view(17,20,[228,134,0],438);
    k.baseplate(233,206,418,142);
    box([232,184,0],384,41,75,"wood");
    for(let i=0;i<29;i++)box([51+13*i,162,0],3,3,74,"slate");
    block(k,[x,134,0],76,55,48,"blue");
    k.hoop([x+46,136,0],8,2.2,"chrome");
    const end=m===2?x+64:X;
    rod([x+53,136,0],[end,136,0],2,"dark");
    if(m===2)rod([X-29,148,0],[X,136,0],2,"dark");
    box([x+55,136,0],10,15,12,m===2?"red":"hot");
    k.hoop([X+11,136,0],11,2.3,"copper");
    if(m!==2)k.arrow([x+11,93,0],[x+11+14*F,93,0],2.4,"glow");
    k.arrow([x-23,158,23],[x-23-14*(m===1?4:m===2?0:min(F,6)),158,23],2.5,"laser");
    box([353,146,-51],119,93,8,"dark");
    rod([303,115,-46],[303,181,-46],1.2,"chrome");
    rod([303,181,-46],[403,181,-46],1.2,"chrome");
    const point=(f,p)=>[303+10*f,181-10*(p===1?4:min(6,f)),-43];
    for(const [i,[f,p]]of k.prior.entries())k.hoop(point(f,p),5.5,1.4,i?"sun":"blue");
    if(m!==2)k.ball(point(F,m),3.8,"glow");
    k.stand(82,81,-42,161);box([82,70,-40],51,32,27,"dark");
    disc(k,82,71,-24,12,14,"steel");disc(k,82,71,-17,8,4,c?"glow":"rubber");
    k.slide("引き輪",[X+11,136,0],"pull",[[246,136,0,40,72],[406,136,0,440,72]]);
    mark("力を制限する封印",[x+55,136,0],"repair");
    mark("写真記録",[82,71,-17],"photo");
  });


  solid("wall-friction",(k,[F,n,share=0])=>{
    const {rod,box,mark}=k;
    k.view(-28,16,[249,133,0],377);
    k.baseplate(242,218,362,174);
    box([368,120,0],28,192,139,"slate");
    for(let j=0;j<17;j++)box([352,36+10*j,0],4,4,132,"steel");
    box([129,145,0],32,144,53,"dark");
    const y=n<0?182:102;
    box([337,y,0],26,69,104,"wood");
    box([350,y,0],3,70,104,"rubber");
    for(let i=0;i<3;i++){
      const z=-36+i*36;
      k.hoop([332,y+37,z],6,1.8,"chrome");
      if(i<n){
        rod([332,y+40,z],[332,y+56,z],1,"dark");
        bell(k,332,y+78,z,13,["blue","mint","violet"][i]);
      }
    }
    if(n>=0){
      const load=20+5*n+share/2;
      k.arrow([352,122,56],[352,122-1.7*load,56],2.3,"mint");
      k.arrow([336,122,56],[336,122+1.7*load,56],2.3,"sun");
      box([352,122-.85*F,56],17,1.7,8,"chalk");
    }
    if(k.final&&n===2){
      const Y=38+8*share;
      rod([409,33,62],[409,218,62],2.7,"steel");
      box([394,Y,62],38,8,15,"slate");
      k.coil([381,Y+4,62],[381,144,62],6,8,1.3,"brass");
      bell(k,381,171,62,12,"violet");
      rod([332,139,36],[332,149,62],2.7,"copper");
      rod([332,149,62],[381,149,62],2.7,"copper");
      k.slide("三つ目のつりばかり",[395,Y,62],"share",[[395,38,62,443,104],[395,118,62,443,184]]);
    }
    const s=163+1.85*(F-40);
    rod([92,102,0],[s,102,0],7,"chrome");
    k.coil([s,102,0],[315,102,0],13,11,2.8,"copper");
    rod([315,102,0],[324,102,0],21,"dark");
    k.hoop([87,102,0],29,3,"brass",[1,0,0]);
    for(let j=0;j<3;j++){
      const a=j*turn/3+.054*F;
      rod([87,102,0],[87,102+29*sin(a),29*cos(a)],2,"brass");
    }
    if(n>=0)k.arrow([157,58,11],[157+1.83*F,58,11],2.3,"ray");
    const handle=v=>[87,102+29*sin(turn/3+.054*v),29*cos(turn/3+.054*v)];
    k.ball(handle(F),5.5,"hot");
    k.slide("送りねじのハンドル",handle(F),"press",seq(20,t=>[...handle(40+50*t),90+300*t,44]));
    mark("展示用フック",[332,y+37,36],"hang");
    mark("展示板",[337,y,50],"reset");
  });

  solid("stacked-block-friction",(k,[t,v,slip,q,peak,...pulses])=>{
    const {box,rod,mark}=k,x=138+20*v;
    k.view(-12,17,[238,129,0],434);
    k.baseplate(240,203,418,154);
    runway(k,51,434,146,-22,21);
    for(const X of [75,410])box([X,181,-22],22,41,54,"slate");
    box([x,132,-22],137,21,61,"blue");
    box([x,119,-22],130,6,55,"rubber");
    block(k,[x-(slip?31:0),93,-22],58,46,45);
    if(!slip)k.arrow([x,57,-22],[x+9*v,57,-22],2.7,"glow");
    box([357,92,-66],107,86,8,"dark");
    for(let i=0;i<3;i++){
      const F=pulses[i]||0;
      box([327+30*i,125-2*F,-60],17,4*F,4,F>15.68?"red":"mint");
    }
    if(t)rod([310,125-4*15.68,-55],[402,125-4*15.68,-55],1.5,"sun");
    rod([x-91,132,-22],[x-68,132,-22],17,"steel",7);
    if(t)rod([x-91,132,-22],[x-95-9*(pulses.at(-1)||0)/4,132,-22],12,"sun",0);
    box([237,187,43],311,29,55,"dark");
    for(let i=0;i<4;i++){
      const X=119+78*i,c=["mint","blue","hot","red"][i];
      disc(k,X,187,71,12,8,"steel");disc(k,X,187,76,10,5,c);
      for(let j=0;j<=i;j++)box([X-4*i+j*8,172,45],4,2,15,c);
      mark(["推力 1 段目","推力 2 段目","推力 3 段目","推力 4 段目"][i],[X,187,79],"jet"+i);
    }
    box([61,188,43],39,30,34,"slate");
    knob(k,61,187,61,12,(q-2.5)*.88,"brass");
    const a=(q-2.5)*.88;
    k.slide("静止摩擦力の予測ダイヤル",[61+11*sin(a),187-11*cos(a),73],"limit",
      dial(61,187,73,11,-2.2,2.2,t=>[145+200*t,22]));
    box([417,189,42],19,39,21,"dark");
    for(let j=0;j<3;j++)k.ball([417,180+9*j,54],4,j<t?(pulses[j]>15.68?"laser":"glow"):"dark");
  });

  solid("two-rope-equilibrium",(k,[a,b,m,h=3])=>{
    const {box,rod,mark}=k,s=k.final?36:40,y=40+s*h;
    k.view(18,13,[240,119,0],462);
    for(const x of [21,459]){
      box([x,216,0],32,11,85,"dark");
      rod([x,208,-18],[x,27,-18],5,"steel");
      k.beam([x,168,-18],[x,210,37],5,8,"slate");
    }
    box([240,26,-10],461,11,31,"wood");
    rod([25,37,0],[456,37,0],3,"chrome");
    for(const d of [-1,1]){
      const x=240+s*(d<0?-a:b);
      box([x,31,0],18,17,21,"brass");
      k.hoop([x,42,0],6,1.7,"steel");
      rod([x,42,0],[240,y,0],2,d<0?"mint":"hot");
      if(k.final){
        const V=(40+20*m)/2,H=V*a/h;
        const elbow=[x-.92*d*H,42,25];
        k.arrow([x,42,25],elbow,1.5,"blue");
        k.arrow(elbow,[elbow[0],42+.92*V,25],1.5,"chrome");
        k.arrow([x,42,25],[elbow[0],42+.92*V,25],1.6,d<0?"mint":"hot");
      }
      if(!k.final)k.slide(d<0?"左の留め具":"右の留め具",[x,38,6],d<0?"left":"right",
        [20,200].map(v=>[240+d*v,38,6,240+d*v,47]));
    }
    k.hoop([240,y,0],7,2.1,"brass");
    rod([240,y+5,0],[240,y+14,0],4,"dark");
    rod([240,y+12,0],[240,y+31,0],9,"blue",28);
    k.hoop([240,y+31,0],28,1.5,"brass",[0,1,0]);
    k.ball([240,y+31,0],13,"sun");
    const w=m?[240,y+68,0]:[394,219,16];
    if(m)rod([240,y+7,0],[240,y+49,0],1.3,"copper");
    bell(k,...w,14,"brass");
    if(!m)box([394,222,16],56,6,44,"dark");
    k.slide("ランプシェード",[240,y+23,16],k.final?"sag":undefined,[.7,3.6].map(v=>[240,63+36*v,16,240,67+36*v]));
    mark("追加のおもり",w,"ballast");
  });

  solid("conveyor-friction",(k,[stage,dir,w,s=3])=>{
    const {rod,box,mark}=k;
    k.view(17,22,[235,134,0],465);
    function line(x,width,c,speed){
      for(const X of [x-width/2,x+width/2]){
        box([X,177,0],14,65,53,"steel");
        box([X,211,0],30,9,76,"dark");
        disc(k,X,149,0,18,76,"rubber");disc(k,X,149,0,13,82,c);
        disc(k,X,149,0,6,88,"brass");
      }
      for(const Y of [131,167])box([x,Y,0],width,4,75,"slate");
      if(!k.final)for(let j=1;j<width/18;j++)box([x-width/2+18*j,128,0],3,2,74,c);
      k.arrow([x-34,149,38],[x-34+17*speed,149,38],2,c);
    }
    if(k.final){
      const t=s<=6?4-sqrt(16-2*s):2+(s-6)/2;
      const gate=104+32*s,zero=104+64*t,tag=zero+32*w;
      line(240,430,"blue",2);
      for(let i=-12;i<=14;i++){
        const X=zero+32*i;
        if(X>=25&&X<=455)box([X,128,0],i?2:4,2,74,i?"blue":"chalk");
      }
      // The scanner runs on the fixed bridge. Its emitter points down
      // at the same belt coordinate as the centre of the passing crate.
      for(const x of [45,435]){
        rod([x,205,-51],[x,42,-51],5,"chrome");
        box([x,204,-51],32,11,30,"slate");
      }
      rod([43,42,-51],[437,42,-51],4,"chrome");
      for(let i=0;i<=10;i++)box([104+32*i,42,-46],2,i%2?6:14,4,"brass");
      box([gate,42,-51],31,18,20,"violet");
      rod([gate,42,-51],[gate,42,32],4,"steel");
      rod([gate,42,32],[gate,61,32],9,"slate",6);
      rod([gate,61,32],[gate,124,32],1.4,abs(gate-tag)<1?"glow":"laser");
      block(k,[gate,103,0],49,48,38);
      rod([zero,126,24],[gate,126,24],2,"mint");
      box([tag,122,32],18,8,12,"hot");
      k.slide("地上の光ゲート",[gate,46,32],"scanner",[[136,46,32,136,40],[392,46,32,392,40]]);
      k.slide("ベルトの磁石",[tag,122,32],"scratch",[-96,96].map(d=>[zero+d,122,32,zero+d,147]));
      box([240,185,43],193,40,20,"dark");
      for(const sign of [-1,1]){
        const x=240+sign*72;
        disc(k,x,184,57,12,9,sign===dir?"hot":"steel");
        k.arrow([x-sign*6,184,64],[x+sign*6,184,64],1.4,"dark");
        mark(sign<0?"乗り始めに左向き":"乗り始めに右向き",[x,184,64],sign<0?"backward":"forward");
      }
      k.arrow([240,184,56],[240+dir*42,184,56],2.1,"sun");
    }else{
      line(131,171,"mint",4);line(347,171,"blue",2);
      box([230,194,39],99,26,25,"dark");knob(k,230,194,53,11,w*.5);
      k.slide("速度差の予測ダイヤル",[230+10*sin(w*.5),194-10*cos(w*.5),65],"change",dial(230,194,65,10,-2,2,t=>[176+128*t,24]));
      block(k,[131,103,0],55,48,39);
      k.arrow([131,73,8],[131+65*dir,73,8],2.6,"sun");
      k.slide("荷物に働く力",[131+65*dir,73,8],"force",[-1,1].map(d=>[131+d*65,73,8,133+d*60,67]));
    }
  });

  solid("atwood",(k,[a,m,l=0,r=0])=>{
    const {box,rod,mark}=k;
    k.view(24,16,[234,120,0],331);
    k.baseplate(240,221,254,136);
    pulleyFrame(k,240,65,0,48,220);
    k.path([[192,120,0],...seq(32,t=>[240-48*cos(t*PI),65-48*sin(t*PI),0]),[288,120,0]],1.8,"chalk");
    if(k.final){
      k.hoop([240,65,10],44,6.7,"copper");
      const room=min(l+r,100-l-r);
      if(room>=10){
        const p=t=>[240+30*sin(t),65-30*cos(t),17],c=p(1.23*(r-l)/room);
        rod([240,65,17],c,2.8,"brass");k.ball(c,5.8,"hot");
        k.slide("張力の配分指針",c,"rim",seq(24,t=>{
          const q=2.46*t-1.23;
          return [...p(q),240+45*sin(q),75-45*cos(q)];
        }));
      }
      k.arrow([240,28,20],[240+1.75*(r-l),28,20],2,"hot");
    }
    for(const [i,n] of [a,8-a].entries()){
      const x=i?288:192,c=i?"hot":"mint";
      rod([x,118,0],[x,193,0],2,"steel");
      rod([x,194,0],[x,199,0],21,"steel");
      for(let j=0;j<n;j++)rod([x,193-9*j,0],[x,185-9*j,0],17,c);
      const key=k.final?i?"rightT":"leftT":i?"r":"l";
      if(k.final)k.arrow([x,194,27],[x,194-2.5*(i?r:l),27],2.15,c);
      else k.arrow([x,154,28],[x,154+13*(n-4),28],2.2,c);
      if(k.final)k.slide(i?"右の糸の張力":"左の糸の張力",[x,194-2.5*(i?r:l),27],key,
        [0,50].map(v=>[x,194-2.5*v,27,i?338:142,187-3*v]));
      else mark(i?"右の皿":"左の皿",[x,192,12],key);
    }
    mark("滑車",[240,65,10]);
  });

  solid("newton3",(k,[a,b,shot,i=6,F=10])=>{
    const {box,rod,mark}=k;
    k.view(-14,12,[237,124,0],466);
    k.baseplate(240,213,442,138);
    runway(k,35,445,191,20);
    const left=204-14*a,right=276+14*b,run=k.final?4*shot:min(a/2,b);
    const Y=k.final?121:62;
    for(const x of [40,440])k.stand(x,Y,-36,213);
    rod([40,Y,-36],[440,Y,-36],4,"chrome");
    if(k.final){
      // The inverted trace is a prediction on the monitor. Only release
      // writes the independent load-cell trace on top of that prediction.
      box([238,61,-55],214,112,12,"slate");
      box([238,61,-48],200,99,4,"dark");
      const at=(j,F)=>[142+24*j,61-.88*F,-42];
      for(let j=0;j<=8;j++)rod(at(j,-50),at(j,50),.73,"steel");
      for(let n=-4;n<=4;n++)rod(at(0,10*n),at(8,10*n),n?.68:.94,"steel");
      k.path([at(0,0),at(3,-40),at(8,0)],2,"mint");
      k.path([at(0,0),at(i,F),at(8,0)],1.9,"hot");
      if(shot)k.path([at(0,0),at(3,40),at(8,0)],1,"chalk");
      k.ball(at(i,F),4.2,"hot");
      k.pad("右の力の予測",at(i,F),"reaction",plane((u,v)=>at(1+6*u,50-100*v),(u,v)=>[166+144*u,20+90*v]));
      box([(left+right)/2,Y,8],right-left,8,17,"mint");
      k.slide("連動式カメラバー",[(left+right)/2,Y,8],"rig",[[184,Y,8,184,138],[296,Y,8,296,138]]);
      k.coil([228-112*shot,171,20],[252-84*shot,171,20],5,6,1.3,"copper");
      box([240,202,58],37,19,24,"dark");disc(k,240,201,70,7,6,"red");
      mark("連動シャッター",[240,201,74],"spring");
    }else{
      scale(k,64,204,202,51,10,2);scale(k,276,416,202,51,10,2);
    }
    for(const [j,x] of [left,right].entries()){
      const p=j?276+14*run:204-28*run;
      trolley(k,p,191,20,j?"hot":"mint",48,.84);
      // Identical casings hide the mass of the second car.
      box([p,162,20],30,11,25,j?"dark":"brass");
      rod([x,Y,-36],[x,Y,20],3.1,"steel");
      box([x,Y+10,20],35,21,29,"dark");
      rod([x,Y+20,20],[x,Y+28,20],10,"steel");rod([x,Y+27,20],[x,Y+30,20],8,"blue");
      const active=!k.final||shot,hit=p===x;
      rod([x,Y+30,20],[x,hit?156:182,20],.9,active?"ray":"haze");
      k.ball([x,Y+9,36],3,active?(hit?"glow":"laser"):"rubber");
      if(!k.final)k.slide(j?"右カメラ":"左カメラ",[x,Y+15,26],j?"camR":"camL",
        (j?[290,416]:[64,190]).map(v=>[v,Y+15,26,v,70]));
    }
    if(!k.final)mark("密封おもり",[276+14*run,162,20]);
  });

  solid("torque-equilibrium",(k,[a,b,s,F=3])=>{
    const {box,rod,mark}=k,p=240+38*s,M=4-2*a-3*b+6*s;
    k.view(-14,k.final?18:15,[236,124,k.final?30:0],k.final?482:460);
    k.baseplate(240,213,432,94);
    for(const z of [-26,-8])rod([58,201,z],[422,201,z],5,"chrome");
    box([p,200,-16],48,23,38,"slate");
    box([p,150,-16],13,91,15,"steel");
    k.prism([[p-25,118],[p+25,118],[p,83]],-11,21,"brass");
    box([240,77,7],413,16,21,"wood");
    disc(k,p,82,1,6,47,"steel");
    for(let j=-10;j<=10;j++)box([240+19*j,74,18],1.3,j%2?4:9,2,"ceramic");
    for(const [x,n,c] of [[88,1,"blue"],[240+38*a,2,"mint"],[240+38*b,3,"violet"]]){
      k.hoop([x,88,9],6,1.9,"brass");rod([x,94,9],[x,137,9],1.6,"chrome");
      for(let i=0;i<n;i++)rod([x,137+i*11,9],[x,147+i*11,9],14,c);
      if(n>1)k.slide(n===2?"二重のおもり":"三重のおもり",[x,137,12],n===2?"left":"right",
        (n===2?[126,202]:[278,430]).map(v=>[v,137,12,v,85]));
    }
    k.arrow([p,42,-19],[p-clip(M*3,-65,65),42,-19],1.85,"ray");
    if(k.final){
      rod([p,192,-16],[p,139,-16],11,"copper");
      k.arrow([p,73,25],[p,73-5*F,25],2.6,"sun");
      // The calibration grid sits on a sloping console in front of the rail.
      const pad=(u,v)=>[72+336*u,164+45*v,52+54*v];
      for(const X of [72,408]){
        rod([X,211,47],[X,164,52],3,"steel");
        rod([X,209,106],[X,211,45],3,"slate");
      }
      for(let i=0;i<=10;i++)rod(pad(0,i/10),pad(1,i/10),i%5?.65:1.15,i%5?"steel":"chrome");
      for(let i=0;i<=8;i++)rod(pad(i/8,0),pad(i/8,1),.9,"steel");
      const u=(s+2)/4,v=1-F/10,handle=pad(u,v);
      rod(pad(u,0),pad(u,1),2.1,"blue");
      rod(pad(0,v),pad(1,v),2.1,"brass");
      k.ball(handle,6,"hot");
      k.pad("油圧レバー",handle,"bearing",plane(pad,(u,v)=>[72+336*u,140+80*v]));
      k.slide("油圧式支点",[p,99,10],"carriage",[[164,99,10,164,48],[316,99,10,316,48]]);
      rod([432,130,38],[432,210,38],3,"chrome");
      for(let j=0;j<=10;j++)box([432,130+8*j,38],16,1,6,"chalk");
      const jack=[432,210-8*F,38];
      box(jack,24,11,17,"brass");
      k.slide("油圧バルブ",jack,"piston",[[432,130,38,447,140],[432,210,38,447,220]]);
    }else mark("可動支柱",[p,120,0],"pivot");
  });

  solid("force-table",(k,[a,b,c,y=-1])=>{
    const {rod,hoop,mark}=k;
    k.view(-19,34,[240,132,0],384);
    const at=[232,104,0];
    rod([232,206,0],[232,112,0],16,"steel");
    rod([232,210,0],[232,196,0],66,"slate",53);
    rod([232,120,0],[232,108,0],97,"dark");
    hoop(at,13,2.7,"brass",[0,1,0]);hoop([232,107,0],86,1.2,"steel",[0,1,0]);
    for(let j=0;j<24;j++){
      const ang=turn*j/24;
      rod([232+80*cos(ang),107,80*sin(ang)],[232+90*cos(ang),107,90*sin(ang)],1,"steel");
    }
    const [angle,X,Y]=k.final?k.prior[0]:[a,b,c];
    // Replay the drawn vectors on the force table, including incomplete
    // triangles. Until the first stroke the prior unbalanced setup remains.
    const drawn=k.final&&y>=0;
    const directions=drawn?[PI,atan2(b-177,a-145),atan2(y-b,c-a)]:[PI,-rad(angle),atan2(Y,X)];
    const loads=drawn?[5,hypot(a-145,b-177)/30,hypot(c-a,y-b)/30]:[5,5,hypot(X,Y)];
    for(const [i,t] of directions.entries()){
      const p=(r,h)=>[232+r*cos(t),104+h,r*sin(t)],col=["blue","mint","hot"][i];
      const cross=[-sin(t),0,cos(t)],center=p(98,7);
      hoop(center,7,2,"chrome",cross);
      rod(p(88,13),center,3,"steel");
      k.path([p(13,0),p(98,0),p(105,7),p(105,51)],1.3,col);
      rod(p(105,51),p(105,51+5*loads[i]),10,col);
      if(!k.final&&i===1)k.slide("上側の滑車",center,"guide",seq(22,u=>{
        const a=rad(20+55*u);
        return [232+98*cos(a),111,-98*sin(a),150+90*cos(a),120-90*sin(a)];
      }));
      if(!k.final&&i===2){
        const v=(x,y)=>[232+14*x,87,14*y];
        k.arrow(v(0,0),v(X,Y),2,"hot");
        k.pad("下側の糸の張力ベクトル",v(X,Y),"lower",plane(
          (u,w)=>v(5*u,1+4*w),(u,w)=>[150+80*u,136+64*w]));
      }
    }
    if(k.final){
      const map=(x,z)=>[232+(x-220)*.57,54,(z-110)*.57];
      k.arrow(map(295,177),map(145,177),1.9,"blue");
      k.path(seq(28,t=>{
        const a=rad(20+55*t);
        return map(145+150*cos(a),177-150*sin(a));
      }),1.3,"mint");
      hoop(map(295,177),6,1.4,"brass",[0,1,0]);
      if(y>=0){
        k.arrow(map(145,177),map(a,b),1.9,"glow");
        k.arrow(map(a,b),map(c,y),1.9,"hot");
        if(c!==295||y!==177){
          if(c!==295)rod(map(295,177),map(c,177),.84,"copper");
          if(y!==177)rod(map(c,177),map(c,y),.84,"copper");
          k.arrow(map(295,177),map(c,y),1.18,"laser");
        }
      }
      k.pad("張力の三角形",map(145,177),"close",plane((u,v)=>map(30+293*u,5+230*v),(u,v)=>[30+293*u,5+230*v]));
    }
    mark("中央のリング",at);
  });


  solid("hookes-law",(k,[m,stored,read,w,offset])=>{
    const bag=offset!=null,zero=72+.28*(offset??0);
    const {box,rod,mark}=k;
    k.view(-21,12,[232,118,0],396);
    k.baseplate(233,217,365,113);
    k.stand(87,26,-22,216);
    rod([87,26,-22],[158,26,-22],4,"steel");rod([150,26,-22],[150,26,0],4,"steel");
    const y=80+.28*(m+(bag?50:0));
    k.coil([150,27,0],[150,y-11,0],11,12,1.65,"copper");
    k.hoop([150,y-6,0],6,1.8,"chrome");
    rod([150,y-8,0],[222,y-8,0],1.5,"red");
    box([227,zero+56,-8],25,124,8,"ceramic");
    if(bag){
      k.path([[150,y-8,0],[128,y+8,15],[131,y+34,16],[169,y+34,16],[172,y+8,15],[150,y-8,0]],1.8,"brass");
      box([150,y+32,1],38,3,34,"hot");
      rod([196,72,8],[196,100,8],1.5,"chrome");box([214,zero,8],42,5,7,"violet");
      k.slide("物差しのゼロ点",[196,zero,8],"tare",[[196,72,8,177,84],[196,100,8,177,112]]);
    }
    for(let i=0;i<=16;i++)box([221,zero+i*7,-3],i%4?8:13,1,1.5,"dark");
    for(let j=0;j<2;j++)if(stored&(1<<j))box([231,100+28*j+(bag?14:0),1],31,2,5,j?"hot":"blue");
    box([246,zero+.28*read,0],16,5,12,"mint");
    k.slide("目盛りのカーソル",[246,zero+.28*read,4],k.final?"cursor":"calibrate",[[246,zero,4,300,166],[246,zero+112,4,444,166]]);
    if(k.final&&stored===3&&m===300){
      const q=72+7*(w??4);
      k.path([[218,q,9],[189,q,9],[189,q+28,9],[218,q+28,9]],2.6,"violet");
      k.slide("目盛り間隔のゲージ",[189,q+14,9],"gauge",[[189,86,9,173,98],[189,170,9,173,182]]);
    }
    for(let i=0;i<3;i++){
      const hung=m===(bag&&i===2?275:(i+1)*100),X=hung?150:276+55*i,Y=hung?y+(i===2?35:22):216;
      if(i===2){
        block(k,[X,Y-16,0],35,30,30);
        k.hoop([X,Y-35,0],5,1.4,"brass");
      }else bell(k,X,Y,0,11+5*i,i?"brass":"blue");
      mark(["軽い分銅","重い分銅","質量未知の小包"][i],[X,Y-13,10],["light","heavy","parcel"][i]);
    }
  });

  solid("apparent-weight",(k,[h,v,n,...log])=>{
    const {box,rod,mark}=k;
    k.view(-15,8,[225,124,0],363);
    k.baseplate(224,222,335,131);
    const cam=k.final&&log[2]===1,run=cam?kit.studio.liftTrip(k,h,v):null;
    const a=cam?run.a:h/10,b=cam?run.b:v/10;
    const up=k.final?(k.prior[0][3]-490)/50:0,down=k.final?(k.prior[0][4]-490)/50:0;
    const level=cam?run.height:k.final?up*a*(3-a/2)+down*(3-b)**2/2:h;
    const speed=cam?0:k.final?up*a+down*(3-b):v,Y=clip(202-18*level,126,206);
    for(const x of [91,207])rod([x,219,-29],[x,25,-29],4,"steel");
    box([161,34,-29],151,11,14,"slate");
    // The counterweight travels on a separate rail. The sum of the
    // two straight cable lengths is constant as long as the rope is taut.
    sheave(k,190,31,-17,18);
    k.path([[172,Y-76,-17],...seq(16,t=>[190-18*cos(t*PI),31-18*sin(t*PI),-17]),[208,289-Y,-17]],1.4,"dark");
    box([208,303-Y,-17],10,29,15,"brass");
    for(let j=0;j<5;j++)box([91,202-18*j,-25],j===4?24:12,3,7,j===4?"sun":"chalk");
    box([149,Y-39,4],96,75,65,"glass");
    for(const y of [Y,Y-77])box([149,y,4],101,7,68,"steel");
    box([149,Y-8,5],52,8,35,"blue");torso(k,149,Y-12,5,"hot",1.04);
    if(cam&&level>76/18)k.arrow([82,124,28],[82,75,28],2.8,"sun");
    else if(speed)k.arrow([78,Y-27,8],[78,clip(Y-27-10*speed,12,216),8],2.1,"ray");
    box([316,153,2],111,133,46,"slate");box([316,114,26],94,44,4,"rubber");
    const data=k.final?[k.prior[0][3],490,k.prior[0][4]]:log.slice(0,n);
    const stops=cam?[0,a,min(b,5),min(5,run.total)]:k.final?[0,a,b,3]:[0,1,2,3];
    data.forEach((f,i)=>{
      const dx=cam?17.4:29,w=(stops[i+1]-stops[i])*dx,p=272+dx*stops[i];
      box([p+w/2,114-(f-490)*.13,30],w,4,3,f>490?"sun":f<490?"ray":"glow");
    });
    if(cam){
      box([324.2,114,32],1.5,42,2,"brass");
      for(const [j,x,r,key,lab]of [[h,89,23,"coastMark","等速センサー"],[v,211,128,"stopMark","制動センサー"]]){
        const y=202-1.8*j;
        rod([x,202,41],[x,130,41],1.6,"chrome");
        box([x,y,41],13,8,10,key==="coastMark"?"sun":"blue");
        rod([x,y,41],[149,y,41],.85,key==="coastMark"?"sun":"ray");
        k.slide(lab,[x,y,41],key,[2,38].map(v=>[x,202-1.8*v,41,r,186-3*v]));
      }
      box([316,181,26],87,6,4,"rubber");box([272+17.4*min(5,run.total),181,30],3,13,4,"glow");
    }else if(k.final){
      if(v-h<=24){
        const X=t=>272+29*t;
        box([X((a+b)/2),114,34],max(10,29*(b-a)),4,4,"ceramic");
        k.slide("等速レバー",[X((a+b)/2),114,36],"window",
          [.1+(b-a)/2,2.9-(b-a)/2].map(t=>[X(t),114,36,164+90*t,116]));
      }
      for(const i of [0,1]){
        knob(k,291+49*i,171,27,18,([a,b][i]-1.5)*1.45,i?"blue":"hot");
        const theta=([a,b][i]-1.5)*1.45,X=291+49*i;
        k.slide(i?"制動設定":"発進設定",[X+15*sin(theta),171-15*cos(theta),39],i?"decel":"steady",
          dial(X,171,39,15,-2.03,2.03,t=>[173+252*t,i?154:79]));
      }
    }else for(let i=0;i<3;i++){
      const x=280+36*i;
      disc(k,x,170,28,12,12,["blue","ceramic","hot"][i]);
      mark(["体重計の値を下げる","通常の体重","体重計の値を上げる"][i],[x,170,33],["lighter","hold","up"][i]);
    }
    mark("エレベーター内の体重計",[149,Y-8,20],k.final?undefined:"retry");
  });

  solid("spring-series-parallel",(k,[m,F,stored])=>{
    const {box,rod,mark}=k;
    k.view(15,14,[202,125,0],411);
    k.baseplate(205,224,403,123);
    // Spare pieces sit in a separate rack. At startup both load paths
    // really are rigid, and mounting a spring frees exactly one rod.
    box([46,122,-15],73,192,10,"dark");
    box([46,220,0],76,7,56,"slate");
    mark("交換部品ラック",[46,121,0]);
    const L=(m&1)+(m>>1&1),R=(m>>2&1)+(m>>3&1),h=L*R?F/(1/L+1/R):0,Y=153+3*h;
    for(const x of [95,360])k.stand(x,26,-16,223);
    box([227,26,-6],285,13,41,"dark");
    box([227,Y,0],224,11,48,"slate");
    for(let j=0;j<2;j++){
      const x=143+166*j,n=j?R:L;
      let y=32;
      for(let i=0;i<2;i++){
        const t=i+2*j,active=m&1<<t,end=y+58+(active?3*h/n:0);
        const p=29+34*j,q=47+90*i;
        for(const v of [q,q+58])box([p,v,0],26,6,25,"steel");
        if(active)rod([p,q,0],[p,q+58,0],6,"steel");
        else k.coil([p,q,0],[p,q+58,0],11,7,2.4,j?"brass":"mint");
        if(active)k.coil([x,y,0],[x,end,0],11,7,2.4,j?"brass":"mint");
        else rod([x,y,0],[x,end,0],6,"steel");
        rod([x,end-3,0],[x,end+3,0],13,"dark");
        mark(["左上の部材","左下の部材","右上の部材","右下の部材"][t],[x,(y+end)/2,9],"abcd"[t]);
        y=end;
      }
    }
    rod([227,Y,0],[227,Y+12,0],2.5,"steel");
    for(let i=0;i<F;i++)box([227,Y+13.5+i*3,0],49,2.8,37,i%2?"brass":"wood");
    const slider=[360,187-14*F,6];
    rod([360,48,5],[360,180,5],4,"chrome");
    for(let j=1;j<=9;j++)box([366,187-14*j,5],7,2,8,"brass");
    box(slider,15,11,19,"blue");
    k.slide("荷重調整スライダー",slider,"load",[[360,61,6,439,59],[360,173,6,439,179]]);
    if(F===3&&!stored)mark("伸びの記録クリップ",[227,Y,23],"calibrate");
    if(stored)rod([103,159,24],[334,159,24],1.15,"ray");
  });

  solid("rolling-motion",(k,[a,b,s])=>{
    const {box,rod,beam,mark}=k;
    k.view(-9,42,[232,119,0],472);
    const lengths=k.final?[a,6,b]:[6,6,6],delay=k.final?[0,0,0]:[0,a,b];
    const travel=lengths.map((l,i)=>sqrt(6*l*(1+[1,.4,.5][i])/9.8));
    const R=16,run=sqrt(8)/3;
    for(const x of [67,415]){
      const top=x===67?76:199;
      for(const z of [-84,84])box([x,(top+217)/2,z],15,217-top,14,"slate");
      box([x,217,0],37,10,195,"dark");box([x,top,0],17,9,199,"steel");
    }
    for(let i=0;i<3;i++){
      const z=67*(i-1),l=lengths[i],color=["violet","mint","hot"][i];
      const pos=(u,h=0)=>[415-61.5*u*run+h/3,193-20.5*u-h*run,z];
      beam(pos(6,-3),pos(0,-3),6,57,"wood");
      for(const d of [-1,1])beam(pos(6).map((v,i)=>i===2?v+27*d:v),pos(0).map((v,i)=>i===2?v+27*d:v),6,3,"steel");
      const t=!k.final&&s>=0?travel[s]+delay[s]:0;
      const f=clip((t-delay[i])/travel[i],0,1)**2;
      const center=pos(l*(1-f),R);
      if(i===0)k.hoop(center,R-2.6,2.6,color);
      else if(i===1)k.ball(center,R,color);
      else disc(k,...center,R,29,color);
      if(i!==1)rod(center,[center[0],center[1]-R,center[2]+(i===2?15:0)],1.2,"ceramic");
      const [x,y]=pos(l);
      box([x-12,y-4,z],6,13,44,color,.34);
      box([420,193,z],12,3,53,f===1?"glow":"chalk");
      const name=["薄い輪","中実球","円柱"][i];
      if(k.final){
        if(i===1)mark(name,center);
        else k.slide(name,center,i?"cylinderStart":"ringStart",
          [6,2].map(v=>[...pos(v,R),357-50*v,74+71*i-6*v]));
      }else{
        const gate=[422,179,z+21];
        box(gate,8,24,9,"dark");
        k.ball([416,175,z+21],3.5,f===1?"glow":"red");
        mark(["薄い輪のゴールカメラ","球のゴールカメラ","円柱のゴールカメラ"][i],gate,"gate"+i);
        if(i){
          const stop=t=>[x-13,y-15-49*t,z];
          rod([x-13,y-11,z],stop(delay[i]),3,"brass");
          k.ball(stop(delay[i]),5,color);
          k.slide(i===1?"球の発進調整棒":"円柱の発進調整棒",stop(delay[i]),i===1?"orb":"drum",
            [0,.8].map(v=>[...stop(v),305+180*v,47+72*i]));
        }
      }
    }
  });

  solid("lever-machine",(k,[p,q,stroke,flag=0,peak,take=0])=>{
    const {box,rod,mark}=k;
    if(k.final){
      k.view(-14,14,[244,130,0],476);
      k.baseplate(241,221,468,126);
      for(const z of [-22,22]){
        k.prism([[97,219],[110,65],[134,219]],z,12,"slate");
        disc(k,110,67,z,14,15,"steel");
      }
      const angle=stroke,pin=l=>[110+2.2*l*cos(angle),67+2.2*l*sin(angle),0];
      const handle=pin(10*p),left=pin(-20),X=110+22*q;
      const y=140-44*sin(angle);
      for(const z of [-26,26])rod([45,219,z],[45,89,z],2.9,"chrome");
      block(k,[56,y+32,0],69,62,56,"wood");
      box([56,y,0],72,6,63,"brass");
      rod(left,[left[0],y,0],2.7,"steel");
      k.beam(left,pin(120),12,22,"wood");
      disc(k,110,67,0,8,73,"brass");disc(k,left[0],left[1],0,5,31,"steel");
      for(let j=6;j<=12;j++)disc(k,...pin(j*10).slice(0,2),12,3,3,"dark");
      box(handle,19,19,29,"brass",angle);
      disc(k,handle[0],handle[1],19,5,9,"chrome");
      for(const z of [-15,15])rod([153,215,z],[376,215,z],3,"chrome");
      const [a,b,lift]=k.prior[0],cap=lift*(b-a)/(2*a),radius=cap*2.2/turn;
      box([X,209,0],39,18,52,"slate");
      disc(k,X,207,0,radius,49,"steel");
      disc(k,X,207,29,11,13,flag===1?"mint":flag>1?"red":"blue");
      k.coil([X,207,-16],[X,207,16],radius,6,1.6,"copper");
      rod([handle[0],handle[1],24],[X,210,24],1.8,"hot");
      // The right-hand drive turns the carriage drum via a sliding shaft.
      const phase=turn*take/cap;
      rod([X,207,32],[X+10*sin(phase),207-10*cos(phase),32],1.6,"brass");
      rod([153,209,0],[426,209,0],4,"slate");
      box([426,158,0],61,112,38,"slate");
      box([426,195,23],52,30,10,"steel");
      disc(k,426,195,32,10,12,flag?"slate":"mint");
      disc(k,426,120,19,42,11,"dark");
      k.hoop([426,120,25],40,2,"brass");
      for(let j=0;j<16;j++){
        const t=j*turn/16;
        k.ball([426+38*sin(t),120-38*cos(t),26],j%4?1.7:3,t<phase?"mint":"steel");
      }
      const gx=426+38*sin(phase),gy=120-38*cos(phase);
      disc(k,426,120,29,10,16,"chrome");
      rod([426,120,38],[gx,gy,38],4,"brass");
      disc(k,gx,gy,47,7,22,"rubber");disc(k,gx,gy,58,5,2,"brass");
      const dx=X-handle[0],dy=210-handle[1];
      const m=((110-handle[0])*dx+(67-handle[1])*dy)/(dx*dx+dy*dy);
      rod([110,67,29],[handle[0]+m*dx,handle[1]+m*dy,29],1,"ray");
      k.slide("ロープ留めを移動",[handle[0],handle[1],24],"clevis",[60,120].map(n=>{
        const [x,y]=pin(n);return [x,y,24,x-10,y];
      }));
      k.slide("ウインチを移動",[X,207,31],"winch",[[154,207,31,144,210],[352,207,31,342,210]]);
      k.pad("巻き取りハンドル",[gx,gy,59],"wind",plane((u,v)=>[386+80*u,80+80*v,59],(u,v)=>[376+80*u,80+80*v]));
      mark("ハッチ",[56,y,31]);
      mark("巻上げテストボタン",[426,195,38],"haul");
      return;
    }
    k.view(21,18,[238,135,0],468);
    const dy=.37*stroke;
    const angle=Math.asin(min(1,dy/(40*p))),X=40+40*p;
    const loc=u=>[X+40*(u-p)*cos(angle),115+40*(u-p)*sin(angle),0];
    box([235,187,0],455,19,127,"wood");
    for(const z of [-53,53])box([235,172,z],449,12,7,"steel");
    box([52,153-dy,0],63,36,74,"slate");
    for(const z of [-29,29])box([52,134-dy,z],60,4,5,"brass");
    rod(loc(0),[loc(0)[0],134-dy,0],3,"chrome");
    k.prism([[X-23,177],[X,118],[X+23,177]],0,38,"steel");
    k.beam(loc(0),loc(10),11,17,"wood");disc(k,X,115,0,8,52,"brass");
    for(let i=0;i<=10;i++)k.ball(loc(i),3,"ceramic");
    const hand=loc(q);
    const limit=!flag&&stroke===15?40:110;
    k.rod([225,115+.37*limit,31],[447,115+.37*limit,31],1.2,"red");
    disc(k,hand[0],hand[1],0,11,49,"mint");
    k.arrow([hand[0],hand[1]-55,0],[hand[0],hand[1]-11,0],3,"sun");
    if(q>2)k.slide("可動支点",[X,141,16],"pivot",[1,q-1].map(n=>[40+40*n,141,16,40+40*n,159]));
    else mark("可動支点",[X,141,16]);
    if(p<9)k.slide("てこの握り",hand,"hand",[p+1,10].map(v=>[...loc(v),40+40*v,63]));
    else mark("てこの握り",hand);
    mark("ハッチ",[28,148-dy,36],"hatch");
  });

  solid("pulley-system",(k,state)=>{
    const {box,rod,mark}=k;
    k.view(-17,10,[231,119,0],439);
    for(const x of [55,423]){
      box([x,125,-38],14,207,18,"slate");box([x,231,-38],41,8,78,"dark");
      box([x,193,-19],20,21,52,"slate");
    }
    box([240,17,-11],407,15,66,"steel");box([240,193,-9],369,11,40,"steel");
    block(k,[240,216,-7],109,35,47,"blue");
    if(k.final){
      const [n=0,open=0,...xy]=state;
      rod([67,194,0],[67,171,0],3,"brass");
      const path=[[67,171,0]];
      for(let i=0;i<5;i++){
        const x=101+68*i,y=i%2?145:69,d=i%2?1:-1;
        rod([x,d>0?193:18,-14],[x,y,-14],5,"slate");
        sheave(k,x,y,0,32,i<n?"mint":"brass");
        if(i<n)path.push(...seq(20,t=>[x-34*cos(PI*t),y+d*34*sin(PI*t),0]));
      }
      if(open)path.push([67+68*n,xy.at(-1),0]);
      k.path(path,2.4,"glow");
      if(xy.length&&!open){
        const trace=[[67,171,14]];
        for(let i=0;i<xy.length;i+=2)trace.push([xy[i],xy[i+1],14]);
        k.path(trace,1.4,"laser");
      }
      k.pad("下枠のロープ端",[67,171,0],"thread",plane((u,v)=>[26+426*u,20+192*v,0],(u,v)=>[26+426*u,20+192*v]));
      mark("動滑車",[169,145,9]);
      mark("定滑車",[237,69,9]);
    }else{
      // The spare wheels are clipped to the top beam. The two mounting
      // beams and loose end remain distinct before the student threads it.
      for(let i=max(0,state.length-1);i<5;i++){
        const x=107+46*i;
        rod([x,22,-23],[x,49,-23],3,"slate");
        sheave(k,x,50,-14,17,"brass");
      }
      for(const y of [17,193]){
        box([263,y,22],56,12,5,"blue");
        for(const x of [250,263,276])disc(k,x,y,25,2.8,2,"chrome");
      }
      // A separate rope reel is not a sixth load-bearing pulley.
      rod([346,109,0],[420,109,0],7,"slate");
      rod([356,109,0],[411,109,0],19,"wood");
      for(const x of [357,411])rod([x-2,109,0],[x+2,109,0],31,"steel");
      k.coil([361,109,0],[408,109,0],21,10,2.4,"hot");
      k.path([[362,109,21],[362,151,21],[358,158,21],[351,158,21],[347,151,21]],2.5,"sun");
      rod([420,109,0],[423,109,-39],6,"slate");
      mark("予備のロープリール",[384,109,22]);
      const path=[];
      state.forEach((d,i)=>{
        const x=i?76+42*i-21:76,y=d?157:59,Y=d?193:17;
        rod([x,Y,-8],[x,y,-8],3,"steel");
        if(i){
          sheave(k,x,y,0,19);
          path.push(...seq(18,t=>[x-21*cos(PI*t),y+(d?21:-21)*sin(PI*t),0]));
        }else{
          k.hoop([x,y,0],6,2,"brass");path.push([x,y,0]);
        }
      });
      if(state.length>=3&&!state.at(-1))path.push([path.at(-1)[0],143,0]);
      k.path(path,2.35,"sun");
      mark("上枠",[263,17,20],"top");mark("下枠",[263,193,8],"bottom");
      if(path.length)mark("ロープの末端",path.at(-1),"undo");
    }
    mark("造船所の荷箱",[240,216,15]);
  });


  solid("contact-pressure",(k,[a,b,j,w=j])=>{
    const center=(3*j+w)/4;
    const {box,rod,mark}=k;
    k.view(-15,k.final?27:17,[237,k.final?111:128,0],452);
    box([240,201,0],440,38,173,"water");
    for(let i=0;i<2;i++){
      const X=133+214*i,h=!k.final?26:i?36:15;
      box([X,165+h/2,0],214,h,144,"glass");
      box([X,162,0],213,6,143,i&&k.final?"chalk":"ceramic");
      box([X,165+h,70],213,3,5,"blue");
    }
    for(const [i,count] of [a,b].entries()){
      const x=i?380:100,pressure=15*(i?center:8-center)/count,limit=k.final?(i?32.5:22.5):30;
      for(const z of [-23,23])rod([x,153,z],[x,91,z],7,"steel");
      box([x,146,0],31,10,56,"slate");
      for(let n=0;n<count;n++)box([x+35*(n-count/2+.5),155,0],34,8,74,pressure>limit?"red":"mint");
      if(pressure>limit){
        for(const d of [-1,1])k.path([[x,159,37*d],[x-15,159,48*d],[x-5,159,54*d],[x-28,159,70*d]],1.3,"slate");
      }
      const key=k.final?"sole"+i:i?"right":"left";
      const foot=i?"右脚の底板":"左脚の底板";
      if(k.final)k.slide(foot,[x,155,36],key,[[100,155,36,100,171],[380,155,36,380,171]]);
      else mark(foot,[x,155,36],key);
      k.arrow([x,140,32],[x,140-9*(i?center:8-center),32],2.2,"blue");
    }
    const edge=k.final?60:36;
    box([240,92,0],361,14,2*edge,"wood");
    for(let i=0;i<=32;i++)if(k.final||!(i%4))box([100+8.75*i,88,edge+1],1.8,i%4?5:12,3,i%4?"steel":"chalk");
    if(k.final){
      for(const [v,z,h,d,key,m]of [[j,-41,66,68,"rear","wood"],[w,41,28,43,"front","violet"]]){
        const X=100+35*v,y=85-h/2;
        box([240,84,z],280,2,23,"steel");box([X,y-2,z],d,h,29,m);
        for(const dir of [-1,1])box([X+d*.28*dir,y-2,z],4,h+1,30,"brass");
        // Separate the handles even when the two loads are at exactly the same station.
        const at=u=>[u,key==="rear"?y-19:y-2,z+15];
        k.slide(key==="rear"?"偏った荷箱":"手前の軽い箱",at(X),key,
          [135,345].map(r=>[...at(r),r,key==="rear"?32:76]));
      }
      const G=100+35*center;
      k.arrow([G,72,63],[G,91,63],1.8,"hot");
      return;
    }
    const X=100+35*j;
    block(k,[X,55,0],73,59,59);k.arrow([X,72,39],[X,91,39],1.8,"hot");box([X,25,0],67,3,55,"slate");
    k.slide("偏った荷箱",[X,48,28],"load",[[135,48,28,135,67],[345,48,28,345,67]]);
  });

  solid("truss-bridge",(k,[h,d,open,load=5,wind=0,seen=0])=>{
    const {box,beam,rod,mark}=k;
    k.view(-18,22,[240,128,0],461);
    const left=240-38*d,right=240+38*d,y=183-33*h;
    const crown=k.final?50+38*load:240;
    const rightR=(6*load+1.5*wind*h)/10;
    const tie=k.final&&rightR*(10-load)/h>4.800001?"red":"blue";
    box([240,221,0],451,17,182,"water");
    for(const x of [left,right]){
      box([x,204,0],48,41,118,"slate");box([x,185,0],56,12,112,"steel");
      if(open)k.arrow([x,180,0],[x+(x<240?-1:1)*min(39,7*d/h),180,0],2,"hot");
      for(const z of [-41,41]){
        beam([x,180,z],[crown,y,z],11,13,k.final||h===3?"mint":"blue");
        disc(k,x,180,z,9,18,"brass");disc(k,x,180,z,4,24,"chrome");
      }
    }
    for(const z of [-41,41]){
      if(!open)rod([left,180,z],[right,180,z],3.2,tie);
      disc(k,crown,y,z,9,19,"steel");
    }
    rod([crown,y,-46],[crown,y,46],8,"steel");
    for(const x of [left,right]){
      beam([x,182,-41],[crown,y,41],4,4,"steel");
      beam([x,182,41],[crown,y,-41],4,4,"steel");
      if(k.final){
        const reaction=x===left?6-rightR:rightR;
        const overload=reaction>(x===left?3:4.2)+1e-6;
        k.arrow([x,181,52],[x,181-12*reaction,52],2.35,overload?"red":x===left?"glow":"sun");
        if(x===right)for(const dx of [-13,0,13])disc(k,x+dx,189,58,5,8,"chrome");
      }
    }
    block(k,[crown,y-19,0],45,24,52,"brass");
    if(y>61)k.arrow([crown,10,0],[crown,y-32,0],2.8,"sun");
    if(k.final)k.pad("橋頂の節点",[crown,y,48],"joint",
      plane((u,v)=>[126+228*u,34.5+99*v,48],(u,v)=>[126+228*u,50+96*v]));
    else k.slide("橋頂の節点",[crown,y,48],"peak",[[240,84,48,240,81],[240,150,48,240,157]]);
    k.slide("可動橋台",[right,188,41],k.final?undefined:"span",[[316,188,41,316,195],[430,188,41,430,195]]);
    mark("水平材の継手",[left,180,41],k.final?undefined:"tie");
    if(k.final){
      if(wind)k.arrow([crown-wind*78,y,57],[crown-wind*15,y,57],2.2,"blue");
      for(const [i,dir] of [-1,1].entries()){
        const X=i?56:424,active=dir===wind;
        k.stand(X,72,-43,182);
        disc(k,X,72,-30,27,23,"dark");
        k.hoop([X,72,-17],25,2.7,active?"blue":"steel");
        for(let j=0;j<6;j++){
          const a=turn*j/6;
          rod([X+6*cos(a),72+6*sin(a),-13],[X+21*cos(a+.4),72+21*sin(a+.4),-13],2.6,active?"mint":"slate",5);
        }
        disc(k,X,72,-10,8,11,"brass");
        const r=(6*load+1.5*dir*h)/10;
        const ok=6-r<=3.000001&&r<=4.200001&&r*(10-load)/h<=4.800001;
        k.ball([X,106,-12],5,seen&1<<i?ok?"glow":"red":"slate");
        mark(i?"右向きの風":"左向きの風",[X,72,-5],i?"east":"west");
      }
    }
  });

  solid("incline-friction-coefficient",(k,[a,lo,hi,recorded,pull])=>{
    const test=recorded===1||recorded===2;
    const {rod,box,mark}=k;
    k.view(20,16,[225,133,0],436);
    k.baseplate(234,214,404,113);
    const loc=(s,h=0,z=0,d=a)=>[55+s*cos(rad(d))-h*sin(rad(d)),203-s*sin(rad(d))-h*cos(rad(d)),z];
    const x=test&&Math.tan(rad(a))>.58?92:156;
    k.beam(loc(0,-4),loc(243,-4),9,68,"wood");
    disc(k,55,203,0,11,85,"brass");
    rod(loc(226,0,-35),loc(226,0,35),5,"steel");
    k.path(seq(64,t=>loc(226,0,-39,51*t)),4,"chrome");
    for(let d=0;d<=50;d+=5)rod(loc(218,0,-39,d),loc(233,0,-39,d),1.5,"dark");
    if(lo)k.ball(loc(218,0,-39,lo),5,"blue");
    if(hi<90)k.ball(loc(234,0,-39,hi),5,"mint");
    block(k,loc(x,18),52,35,47,"blue",-rad(a));
    if(test&&x<156)k.box(loc(156,18),52,35,47,"haze",-rad(a));
    if(pull!=null){
      const r=306+1.6*pull,flat=test&&pull>58,X=flat?333:287;
      box([361,165,0],198,14,68,"wood");
      for(const x of [275,446])box([x,193,0],14,42,51,"steel");
      block(k,[X,143,0],34,30,43,"blue");
      if(flat)box([287,143,0],34,30,43,"haze");
      k.coil([X+17,143,0],[r,143,0],4,6,1.4,"copper");
      k.hoop([r,143,0],7,1.7,"brass");disc(k,263,195,66,9,8,"hot");
      k.slide("傾斜角の調整軸",loc(226,0,35),"bank",seq(45,t=>{
        const d=5+45*t;
        return [...loc(226,0,35,d),40+200*cos(rad(d)),182-200*sin(rad(d))];
      }));
      k.slide("水平に引くリング",[r,143,0],"force",[[314,143,0,314,133],[458,143,0,458,133]]);
      mark("同時に放す",[263,195,70],"pair");return;
    }
    k.stand(367,128,-11,213);box([367,118,-3],46,27,29,"dark");
    rod([344,118,-3],[329,118,-3],11,"steel",8);
    k.ball([366,113,13],4,test?x===156?"glow":"laser":"rubber");
    k.slide("傾斜角の調整軸",loc(226,0,35),"lift",seq(45,t=>{
      const d=5+45*t;
      return [...loc(226,0,35,d),40+230*cos(rad(d)),212-230*sin(rad(d))];
    }));mark("試験片",loc(x,18,15),k.final?"drop":"rough");
    mark("滑り出し検出器",[336,118,0]);
    if(k.final&&hi>lo&&hi<90){
      const X=d=>146+258*(d-lo)/(hi-lo);
      box([275,199,65],274,31,13,"dark");
      rod([146,198,76],[404,198,76],2.4,"chrome");
      for(let i=lo;i<=hi;i++)box([X(i),202,75],1.4,i%5?7:14,2,"chalk");
      for(const [i,c] of [[lo,"blue"],[hi,"mint"]])box([X(i),189,75],8,9,5,c);
      const at=[X(clip(a,lo,hi)),198,82];box(at,12,22,12,"brass");
      k.slide("測定区間のカーソル",at,"vernier",[[146,198,82,212,217],[404,198,82,452,217]]);
    }
  });

  solid("collision",(k,[f,a,b])=>{
    const {box,rod,mark}=k;
    k.view(-11,19,[236,137,0],470);
    k.baseplate(240,213,432,177);
    runway(k,35,440,192,38);
    const e=k.final?(k.prior[0][2]-k.prior[0][1])/4:.5;
    const va=(3-12*e)/3,vb=(3+6*e)/3;
    const cars=k.final?(f?[226+va*27,298+vb*27]:[116,320]):(f?[218,390]:[100,240]);
    for(const [j,X] of cars.entries()){
      trolley(k,X,192,38,j?"blue":"mint");
      const top=k.final&&j?124:144;
      for(let i=0;i<=(k.final&&j?1:0);i++)box([X,155-20*i,38],38,19,31,"steel");
      const v=k.final?(f?j?vb:va:j?-1:5):(f?j?6:2:j?0:8);
      k.arrow([X,top-8,38],[X+9*v,top-8,38],2.2,"sun");
    }
    box([cars[1]-36,173,38],11,21,29,"rubber");
    box([cars[1]-42,173,38],3,19,27,"copper");
    box([47,190,38],10,42,38,"slate");
    k.coil([52,173,38],[f?100:cars[0]-31,173,38],8,5,1.6,"copper");
    if(k.final)mark("衝突させて検証",[73,173,46],"test");
    else if(!f){
      mark("台車 A を放す",[61,173,46],"fire");
      mark("台車Bの緩衝材",[cars[1]-38,173,54]);
      mark("ストロボ写真の目盛り",[322,54,-39]);
    }
    else mark("衝突緩衝材",[cars[1]-38,173,54]);
    // Sliding cursors on two separately zeroed strobe strips. On the
    // transfer test these become signed prediction scales, one per cart.
    for(const X of [55,425])rod([X,212,-56],[X,24,-56],4,"chrome");
    if(k.final&&f){
      const P=a+2*b,lo=max(-5,Math.ceil(P-5)/2),hi=min(5,Math.floor(P+5)/2);
      if(hi-lo>=2){
        const p=u=>[240+35*u,73,-21];
        rod(p(lo),p(hi),2.4,"violet");
        k.path([[240+35*a,46,-27],p(b),[240+35*b,100,-27]],1.3,"copper");
        k.slide("逆向きの力積の連結棒",p(b),"exchange",[lo,hi].map(t=>[...p(t),240+35*t,154]));
      }
    }
    for(let j=0;j<2;j++){
      const y=46+54*j,c=j?"blue":"mint",v=j?b:a;
      box([240,y,-51],392,42,13,"slate");
      box([240,y,-43],368,30,4,"dark");
      const X=k.final?240+35*v:94+72*v;
      if(k.final){
        for(let z=-5;z<=5;z++)box([240+35*z,y+8,-39],1.3,z?7:12,2,"ceramic");
        k.arrow([240,y,-36],[X,y,-36],2.2,c);
        if(f)k.ball([416,y,-34],5,(j?abs(b-a-6*e):abs(a+2*b-3))<.001?"glow":"red");
      }else{
        for(let z=0;z<=8;z++)box([94+36*z,y+8,-39],1.4,z%2?4:8,2,"steel");
        if(f)for(let t=0;t<=2;t++)disc(k,94+36*t*(j?3:1),y,-38,6,4,c);
      }
      if(f||k.final){
        const key=k.final?(j?"guessB":"guessA"):(j?"jawB":"jawA");
        const tag=k.final?(j?"B の衝突後の速度":"A の衝突後の速度"):(j?"B の変位を測る":"A の変位を測る");
        const row=k.final?121+65*j:123+57*j;
        box([X,y,-31],4,34,6,"brass");box([X,y+16,-28],15,5,7,"hot");
        k.slide(tag,[X,y,-27],key,(k.final?[65,415]:[94,382]).map(x=>[x,y,-27,x,row]));
      }
    }
  });

  solid("momentum-cons",(k,[a,b,f,estimate])=>{
    const {box,rod,mark}=k;
    k.view(19,16,[233,137,0],462);
    for(let j=0;j<15;j++)box([37+j*29,197,0],13,9,93,"wood");
    for(const z of [-20,20])box([243,187,z],444,13,6,"steel");
    for(const [i,m] of [a,b].entries()){
      const x=f?240+43*(2*i-1):102+276*i;
      for(const d of [-1,1]){
        wheel(k,x+23*d,170,20,10.5);
        disc(k,x+23*d,170,-20,10.5,8,"dark");
        rod([x+23*d,170,-25],[x+23*d,170,25],2.3,"chrome");
      }
      box([x,155,0],76,14,53,i?"hot":"blue");
      for(let j=1;j<m;j++)block(k,[x,165-34*j,0],58,33,45);
      box([x+(i?-40:40),155,0],13,8,10,f?"mint":"rubber");
      if(!f)k.arrow([x,49,0],[x+(i?-42:63),49,0],2.6,i?"hot":"blue");
      const key=k.final?"transfer":i?"east":"west";
      if(!k.final)mark(i?"右の貨車":"左の貨車",[x,152-32*(m-1),16],key);
      else if(m===3)k.slide("上段の荷箱",[x,97,19],key,(f?[197,283]:[102,378]).map(v=>[v,97,19,v,121]));
    }
    const {v,loss}=kit.studio.mechanics.coupling(a,b);
    if(f)k.arrow([240,44,0],[240+40*v,44,0],3,"glow");
    const x=k.final?92+14.8*(estimate-5):240+74*estimate;
    rod([92,212,62],[389,212,62],2.8,"steel");
    if(k.final){
      for(let i=0;i<=20;i++)box([92+14.8*i,215,62],1, i%5?9:15,2,"ceramic");
      if(f)box([92+14.8*(loss-5),207,60],4,22,4,"glow");
    }
    k.ball([x,212,62],7,"brass");
    k.slide(k.final?"吸収エネルギー予測つまみ":"最終速度の予測マーカー",[x,212,62],k.final?"absorb":"velocity",[[92,212,62,75,222],[388,212,62,395,222]]);
    mark("連結器",[f?240:142,155,0],"join");
  });

  solid("impulse",(k,[a,b,c])=>{
    const {box,rod,mark}=k;
    k.view(-24,19,[231,136,0],425);
    k.baseplate(237,211,411,150);
    const t=k.final?a/(c==null?20:40):.5,u=k.final?3-b*t:3+a/2,v=k.final?u-(c??b)*(.5-t):u+b/2;
    const x=k.final?181+43*t*(3+u)/2:196;
    runway(k,63,411,179,-16);
    box([x,161,-16],54,27,37,"slate");
    box([x,128,-16],15,58,30,"dark");
    rod([x,131,-16],[x-22,131,-16],18,"copper",29);
    k.hoop([x-22,131,-16],29,4,"rubber",[1,0,0]);
    for(let i=-2;i<=2;i++)k.ball([x-29,111,-16+i*10],6,"brass",18,5.8);
    k.ball([x-42,130,-16],16,"ceramic");
    k.arrow([61,131,-14],[129,131,-14],2.3,"blue");
    k.arrow([x-38,83,-16],[x-38+16*u,83,-16],2.3,"sun");
    k.arrow([x-38,50,-16],[x-38+16*v,50,-16],2.3,"glow");
    box([239,193,45],264,34,45,"dark");
    if(k.final){
      for(const i of [0,1]){
        const force=i?c??b:b,min=i?4:6;
        const at=(time,f)=>[128+220*(time+i*.5),188-3.4*f,66];
        const [r,p,q]=at(t,force);
        box([r,(p+189)/2,q],5,189-p,5,"chrome");
        disc(k,r,p,q,7,8,i?"brass":"mint");
        k.pad(i?"返球側の接点":"捕球側の接点",[r,p,q],i?"fingers":"palm",
          plane((x,y)=>at(.05+.4*x,16+(min-16)*y),(x,y)=>[60+160*x+i*200,42+5*(16-min)*y]));
      }
      // The image in the ring compares where the ball would drift
      // during the half-second gap, at the same scale as the catch.
      if(abs(u)>.001){
        const ghost=x-42+43*u/2;
        rod([x-42,110,3],[ghost,110,3],1.4,"hot");
        k.hoop([ghost,130,3],16,1.7,"brass");
      }
      const X=128+220*t;
      box([X+55,177,46],110,5,27,"blue");
      k.slide("休止区間",[X+55,177,45],"gap",[[194,177,45,160,96],[282,177,45,320,96]]);

    }else{
      for(const [i,f] of [a,b].entries()){
        const X=174+131*i;
        knob(k,X,191,68,15,f*.29,i?"mint":"brass");
        k.slide(i?"投げ返し調整つまみ":"捕球調整つまみ",
          [X+13*sin(f*.29),191-13*cos(f*.29),81],i?"send":"catch",dial(X,191,81,13,-2.32,1.74,t=>[150+180*i,188-154*t]));
      }
    }
    if(!k.final){
      const {turn,end}=kit.studio.catchThrow(a,b);
      const X=d=>x-25+100*clip(d,-1,2);
      rod([X(-1),169,14],[X(2),169,14],1.3,"steel");
      for(let j=-2;j<=4;j++)box([X(j/2),169,14],1.5,7,3,"chalk");
      if(turn!=null){
        rod([X(0),163,14],[X(turn),163,14],1.5,"brass");
        rod([X(turn),169,14],[X(end),169,14],1.5,"mint");
        k.ball([X(turn),163,14],4,"hot");
        k.ball([X(end),169,14],4,"glow");
      }else k.arrow([X(0),163,14],[X(end),163,14],1.5,"ray");
      k.slide("捕球グローブ",[x-25,110,-9],"scoop",[-1,2].map(d=>[X(d),110,-9,174+140*d,219]));
    }
  });

  solid("collision2d",(k,[d,v,f])=>{
    const {box,rod,ball,mark}=k;
    k.view(5,52,[230,143,0],466);
    const P=(x,y,h=0)=>[240+.91*(x-240),138-h,.91*(y-120)];
    box([240,153,0],405,30,202,"mint");
    for(const z of [-97,97])box([240,140,z],416,23,12,"wood");
    for(const x of [40,440]){
      box([x,140,0],13,23,199,"wood");
      for(const z of [-76,76])box([x,194,z],19,61,19,"wood");
    }
    for(const [x,y,c] of [[316.2,57.6,"hot"],[255.8,200.4,"mint"]]){
      rod(P(x,y),P(x,y,1),13,"rubber");k.hoop(P(x,y,1),13.5,1.7,c,[0,1,0]);
    }
    const angle=k.final?rad(d):0,X=cos(angle),Y=sin(angle);
    const sx=k.final?129:105,sy=k.final?138:120+d;
    const long=(233-sx)*X+(120-sy)*Y,off=(120-sy)*X-(233-sx)*Y,hit=abs(off)<=30;
    const distance=long-sqrt(max(0,900-off**2)),x=sx+X*distance,y=sy+Y*distance;
    const start=P(sx,sy,14),tip=P(x,y,14),target=P(233,120,14),struck=hit&&(!k.final||f);
    const grip=P(sx-16*v*X,sy-16*v*Y,19);
    rod(grip,P(sx-14*X,sy-14*Y,14),5.6,"wood",2.1);
    rod(start,hit?tip:P(sx+205*X,sy+205*Y,14),.95,"haze");
    ball(struck?tip:start,13.65,"ceramic");ball(target,13.65,"hot");
    if(struck){
      const nx=(233-x)/30,ny=(120-y)/30,p=v*(X*nx+Y*ny);
      const ray=(x,y,u,w,c)=>{
        const g=max(1,u/(453-x),u/(26-x),w/(225-y),w/(15-y));
        k.arrow(P(x,y,14),P(x+u/g,y+w/g,14),1.65,c);
      };
      if(k.final)rod(P(x-18*nx,y-18*ny,14),P(233+18*nx,120+18*ny,14),1,"chalk");
      ray(x,y,26*(v*X-p*nx),26*(v*Y-p*ny),"glow");
      ray(233,120,26*p*nx,26*p*ny,"sun");
    }
    if(k.final){
      k.pad("キューの後端",grip,"pullCue",
        plane((u,w)=>P(33+81*u,108+60*w,19),(u,w)=>[33+81*u,108+60*w]));
      mark("手球",struck?tip:start,"strike");
    }else{
      k.slide("キューの後端",grip,"cue",[1,7].map(q=>[...P(105-16*q,sy,19),45+16*q,198]));
      // Aim by moving the guide parallel to the table edge, before contact.
      k.hoop(start,8,1.4,"blue",[0,1,0]);
      k.slide("手球の照準リング",start,"white",[93,147].map(y=>[...P(105,y,14),105,y]));
    }
    mark("的球",target);
  });


  solid("recoil",(k,[mask,p,peak,...order])=>{
    const {rod,box,mark}=k;
    k.view(-18,31,[240,122,0],470);
    // Open cargo bay. Identify empty cradles by the trajectory through them.
    box([239,171,0],379,23,132,"ceramic");
    for(const z of [-64,64]){
      rod([52,155,z],[424,155,z],5,"steel");
      box([240,155,z],132,8,5,"blue");
      for(const x of [66,167,307,414])box([x,160,z],7,34,7,"brass");
    }
    for(const x of [55,423]){
      k.hoop([x,137,0],58,5,"chrome",[1,0,0]);
      rod([x,137,0],[x+(x===55?-25:25),137,0],53,"smoke",25);
    }
    const bay=(x,y)=>[55+.91*(x-55),91,.93*(y-111)];
    const positions=k.final?[[104,78],[316,78],[206,146],[400,146]].map(([x,y])=>{
      const [X,,Z]=bay(x,y);
      return [X,Z];
    }):[[105,0],[195,0],[285,0],[375,0]];
    positions.forEach(([x,z],i)=>{
      const impulse=[-3,5,-4,2][i],c=impulse>0?"mint":"hot";
      const gone=k.final?order.includes(i):!!(mask&1<<i);
      box([x,157,z],68,6,45,"dark");
      if(!gone)block(k,[x,137,z],57,34,39,c);
      else k.hoop([x,151,z],14,2,c,[0,1,0]);
      k.arrow([x,105,z],[x+10*impulse,105,z],1.9,gone?"haze":c);
      if(!k.final)mark(["貨物 A","貨物 B","貨物 C","貨物 D"][i],[x,gone?151:125,z],"abcd"[i]);
    });
    if(!k.final){
      disc(k,238,171,70,8,10,"red");mark("回収スイッチ",[238,171,76],"again");
    }
    k.arrow([239,52,0],[239+19*p,52,0],2.7,peak>3?"laser":"glow");
    if(k.final){
      k.path([bay(55,144),...order.map(i=>[positions[i][0],91,positions[i][1]])],2.3,peak>3?"laser":"glow");
      k.pad("荷下ろし用ハッチ",bay(55,144),"order",plane((u,v)=>bay(20+440*u,16+159*v),(u,v)=>[20+440*u,16+159*v]));
      mark("貨物室のレール",[307,155,64]);
    }
  });

  solid("ballistic-pendulum",(k,[v,h,f,m=0])=>{
    const {rod,box,mark}=k;
    k.view(14,12,[237,125,0],443);
    k.baseplate(235,219,425,130);
    for(const X of [205,415])k.stand(X,29,-29,218);
    rod([202,30,-29],[419,30,-29],4,"chrome");
    rod([252,30,-29],[252,30,0],4,"steel");
    disc(k,252,30,0,11,25,"brass");
    // Calibration starts at the flag and ends at the photogate. Only
    // the impact trial goes the other way, from the gate up the arc.
    const speed=k.final?198*m/(990+m):sqrt(19.6*h/100),height=k.final?100*speed**2/19.6:h;
    const scale=k.final?2.4:3.5,top=181-scale*height,tip=252+sqrt(max(0,151**2-(top-30)**2));
    const raised=k.final?f:!f,x=raised?tip:252,y=raised?top:181;
    const angle=atan2(tip-252,top-30);
    if(f)k.path(seq(46,t=>[252+151*sin(angle*t),30+151*cos(angle*t),1]),1.35,"ray");
    for(const d of [-1,1])rod([252,30,8*d],[x,y,8*d],1.3,"steel");
    box([x,y,0],42,28,30,"wood");box([x-21,y,0],5,24,31,"brass");
    if(k.final&&f)k.ball([x-24,y,0],6,"hot");
    if(!k.final&&f){
      box([tip,top,0],42,28,30,"haze");
      k.arrow([228,181,10],[228-42*speed,181,10],1.9,abs(v-speed)<=.025?"glow":"laser");
    }
    fork(k,252,204,0);box([252,216,0],40,6,70,"steel");
    box([134,191,38],59,54,44,"dark");knob(k,134,191,61,17,(v-2)*1.1);
    k.slide("速度ゲートの設定",[134+15*sin((v-2)*1.1),191-15*cos((v-2)*1.1),73],"gate",dial(134,191,73,15,-2.2,2.2,t=>[55+160*t,111]));
    if(k.final){
      rod([55,181,0],[190,181,0],10,"slate");
      for(let j=0;j<2;j++)rod([79+80*j,181,0],[79+80*j,217,0],4,"steel");
      if(m&&!f)k.ball([201,181,0],7,"hot");
      box([99,118,-25],126,13,37,"wood");
      for(const x of [45,151])rod([x,122,-25],[x,218,-25],4,"steel");
      for(let i=0;i<5;i++)k.ball([55+23*i,104,-25],6+i,6+i*2===m?"haze":"copper");
      mark("粘土の発射筒",[182,181,0],"impact");
      for(let i=0;i<5;i++)mark((6+2*i)+" g",[55+23*i,104,-25],"clay"+i);
    }else mark("振り子の解放装置",[252,30,0],"release");
    const H=181-scale*h;
    box([415,H,-29],13,13,17,"brass");rod([415,H,-29],[381,H,-29],2,"hot");
    if(!k.final)k.slide("上昇高の目印",[399,H,-29],k.final?undefined:"flag",[[399,41,-29,425,43],[399,181,-29,425,183]]);
  });

  solid("center-of-mass",(k,[a,b,j,w=0,r=0,t=0,Lx,Hx,side])=>{
    const {rod,box,mark}=k;
    k.view(14,39,[239,122,0],449);
    box([240,152,0],367,8,182,"slate");
    for(let i=-8;i<=8;i++)box([240+i*20,147,0],1,1,165,"steel");
    for(let j=-4;j<=4;j++)box([240,147,j*20],324,1,1,"steel");
    for(const x of [67,413])for(const z of [-81,81]){
      rod([x,145,z],[240,34,0],1.25,"chrome");
      k.ball([x,145,z],5,"brass");
    }
    k.hoop([240,26,0],10,2.9,"brass");
    for(const [x,z] of [[120,20],[240,20*j]]){
      box([x,133,z],44,27,25,"blue");box([x,118,z],39,4,24,"dark");
      for(const d of [-1,1])rod([x+13*d,116,z],[x+13*d,112,z],3,d>0?"red":"steel");
    }
    const x=240+20*a,z=20*b;
    box([x,133,z],51,27,33,"dark");disc(k,x,132,z+19,14,17,"steel");
    disc(k,x,132,z+27,11,3,"glass");
    // Counterweights clip onto a lower tray, clear of the camera
    // and battery slots even when their plan-view projections coincide.
    if(w){
      for(let i=0;i<w;i++)rod([240+20*r,157+13*i,20*t],[240+20*r,169+13*i,20*t],14,"brass");
      const old=[240+20*(2*a-6)/4,103,20*(2*b+j+1)/4];
      k.ball(old,4,"chalk");rod(old,[240+20*r,103,20*t],1.1,"haze");
      // A dotted sight line projects the underside socket without a rod through the payload.
      for(let h=110;h<157;h+=8)k.ball([240+20*r,h,20*t],1.4,"haze");
      k.hoop([240+20*r,103,20*t],8,1.6,"brass",[0,1,0]);
    }
    const pair=side!=null;
    const dx=pair?(2*a-6+Lx+2*Hx)/7:(2*a-6+w*r)/(4+w);
    const dz=pair?(2*b+j+1-side)/7:(2*b+j+1+w*t)/(4+w);
    k.hoop([240,146,0],10,1.6,"ceramic",[0,1,0]);
    const center=[240+20*dx,145,20*dz];rod(center,[240,34,0],1,"laser");k.ball(center,5,"sun");
    if(pair){
      for(const z of [-40,40]){
        rod([80,159,z],[400,159,z],3,"chrome");rod([80,148,z],[400,148,z],1,"brass");
      }
      for(const [i,v,c]of [[1,Lx,"brass"],[2,Hx,"violet"]]){
        const x=240+v*20,z=20*side*(i===1?1:-1);
        for(let h=0;h<i;h++)rod([x,161+12*h,z],[x,172+12*h,z],12,c);
        for(let h=103;h<161;h+=7)k.ball([x,h,z],1.2,"haze");
        k.hoop([x,103,z],10,2,c,[0,1,0]);
        rod([240,103,0],[x,103,z],.9,Lx*Lx+2*Hx*Hx>4?"red":"mint");
        k.pad(i===1?"軽いおもり":"重いおもり",[x,103,z],i===1?"lightRail":"heavyRail",
          plane((u,v)=>[80+320*u,103,-40+80*v],(u,v)=>[80+320*u,80+80*v]));
      }
      k.hoop([240+20*(2*a-6)/4,148,20*(2*b+j+1)/4],5,1.2,"chalk",[0,1,0]);
    }else if(k.final){
      for(const i of [1,2]){
        const X=193+i*36;
        rod([X,179,120],[X,179-11*i,120],11,"brass");
        mark(i===1?"軽いおもり":"重いおもり",[X,170,120],"weight"+i);
      }
      box([240,183,120],89,7,37,"dark");
      if(w)k.pad("おもりの取り付け位置",[240+20*r,103,20*t],"clip",plane((u,v)=>[80+320*u,103,-80+160*v],(u,v)=>[80+320*u,40+160*v]));
    }else{
      k.pad("カメラレンズ",[x,132,z+26],"frame",plane((u,v)=>[280+100*u,132,-34+120*v],(u,v)=>[280+100*u,60+120*v]));
      for(const z of [-10,10])k.hoop([250,146,z],4,1,"glow",[0,1,0]);
      k.slide("電池の位置",[240,119,j*20],"battery",[[240,119,-80,240,40],[240,119,-40,240,80]]);
    }
    mark("つり輪",[240,26,0]);
  });

  solid("force-time-profile",(k,[a,F,d])=>{
    const {rod,box,mark}=k;
    k.view(14,14,[240,125,0],455);
    k.baseplate(240,217,435,124);
    if(k.final){
      const force=[0,a,F,d,0],X=i=>56+i*89,Y=f=>148-15*f;
      const h=Y(F);
      for(const x of [40,428])k.stand(x,22,-35,216);
      rod([40,23,-35],[428,23,-35],5,"steel");
      rod([234,23,-35],[234,23,0],4,"steel");
      k.coil([234,23,0],[234,h-27,0],10,6,1.7,"copper");
      box([234,h-24,0],27,7,24,"slate");
      rod([234,h-23,0],[234,h-10,0],3,"steel");
      wheel(k,234,h-9,0,9,"dark");
      box([234,154,0],382,12,51,"steel");
      box([234,187,1],382,56,36,"dark");
      let J=0;
      for(let i=0;i<4;i++){
        const p=force[i],q=force[i+1],a=X(i),b=X(i+1);
        const verts=[[a,148]];
        if(p)verts.push([a,Y(p)]);
        if(q)verts.push([b,Y(q)]);
        verts.push([b,148]);
        if(p||q)k.prism(verts,0,31,i<2?"brass":"blue");
        rod([a,Y(p),17],[b,Y(q),17],2.1,"chrome");
        rod([a,165,21],[a,207,21],.85,"slate");
        k.path(seq(10,t=>[a+89*t,206-3.3*(J+p*t+(q-p)*t*t/2),22]),1.7,i<2?"sun":"glow");
        J+=(p+q)/2;
      }
      rod([56,Y(5),-20],[412,Y(5),-20],1.7,"red");
      const pins=[1,2,3].map(i=>[X(i),Y(force[i]),27]);
      const stops=pins.map(([x,y,z],i)=>[x,y,z,149+84*i,110-11*force[i+1]]);
      pins.forEach(([x,y,z],i)=>{
        rod([x,148,20],[x,y,20],2.3,"chrome");
        disc(k,x,y,z,10,10,force[i+1]>5?"red":i===1?"sun":"mint");
        disc(k,x,y,z+6,4,5,"chrome");
      });
      k.slide("中央のピン",pins[1],"shear",stops);
      mark("行程の終点",[X(4),148,17]);
      mark("ばね付き従動ローラー",[234,h-9,0]);
      k.slide("前半のピン",pins[0],"early",stops);
      k.slide("後半のピン",pins[2],"late",stops);
      return;
    }
    // A triangular cam under a spring follower converts travel into force.
    const x=56+68*a,end=56+68*d,y=173-9*F;
    const z=173-9*F*(a>2?2/a:(d-2)/(d-a));
    for(const u of [51,417])k.stand(u,41,-31,215);
    rod([51,41,-31],[417,41,-31],5,"steel");
    rod([192,41,-31],[192,41,0],5,"steel");
    k.coil([192,42,0],[192,z-29,0],10,7,2.4,"copper");
    box([192,z-25,0],27,9,24,"slate");
    rod([192,z-25,0],[192,z-10,0],3,"steel");
    wheel(k,192,z-9,0,9,"dark");
    k.prism([[56,173],[x,y],[end,173]],0,33,"blue");
    k.path([[56,172,18],[x,y-1,18],[end,172,18]],2,"chrome");
    disc(k,x,y,19,7,6,"brass");
    box([232,180,0],379,13,52,"steel");
    for(const u of [75,392])box([u,201,0],14,29,48,"slate");
    scale(k,56,396,197,45,20,4);
    const impulse=t=>t<=a?F*t*t/(2*a):F*d/2-F*(d-t)**2/(2*(d-a));
    k.path(seq(36,t=>[56+68*d*t,150-4*impulse(d*t),-46]),1.7,"glow");
    rod([192,176,23],[192,z,23],1.4,"sun");
    k.pad("力のピーク調整ピン",[x,y,23],"peak",
      plane((u,v)=>[73+153*u,83+81*v,23],(u,v)=>[78+162*u,35+144*v]));
    k.slide("行程の終点",[end,173,18],"end",[[260,173,18,276,195],[396,173,18,420,195]]);
    mark("ばね付き従動ローラー",[192,z-9,0]);
    rod([22,173,25],[56,173,25],2.1,"chrome");
    disc(k,22,173,25,6,10,"hot");
    k.pad("カムの刃先",[22,173,29],"cam",
      plane((u,v)=>[22+374*u,83+90*v,29],(u,v)=>[24+396*u,35+160*v]));

  });

  solid("rocket-equation",(k,[m,v,...burns])=>{
    k.view(-26,19,[239,122,0],450);
    // At cutoff the entire ship faces back along its original track. The
    // two scheduling rails stay fixed to the test bench during this turn.
    const pose=([x,y,z])=>k.final&&v?[480-x,y,-z]:[x,y,z];
    const rod=(p,q,...rest)=>k.rod(pose(p),pose(q),...rest);
    const box=(p,...rest)=>k.box(pose(p),...rest);
    const craft={ball:(p,...args)=>k.ball(pose(p),...args),hoop:(p,...args)=>k.hoop(pose(p),...args)};
    const {mark}=k;
    // An exposed propellant tank and a selector spool for the two exhaust speeds.
    const left=k.final?(v?2:5):m-5;
    rod([130,104,0],[338,104,0],39,"glass");
    rod([330,104,0],[387,104,0],40,"ceramic",28);
    craft.ball([390,104,0],29,"ceramic",28,28);
    for(const x of [130,233,338])craft.hoop([x,104,0],40,4,"steel",[1,0,0]);
    rod([336-40*left,104,0],[336,104,0],32,"water");
    for(const j of [-1,1]){
      const y=104+j*24,z=j*9,col=j<0?"hot":"mint";
      rod([132,y,0],[117,y,z],12,"slate",9);
      rod([117,y,z],[83,y,z],9,"slate",22);
      rod([125,y,z],[116,y,z],14,col);
      craft.hoop([83,y,z],21,2,col,[1,0,0]);
      rod([82,y,z],[84,y,z],19,"rubber");
      const fast=k.final?m===40:burns.slice(0,3).at(-1)===2000;
      if((k.final?v:burns.length)&&fast===(j<0))rod([81,y,z],[33,y,z],14,fast?"sun":"ray",0);
      if(!k.final)mark(j>0?"低速噴射ノズル":"高速噴射ノズル",[92,y,z],j>0?"low":"high");
    }
    for(let j=1;j<5;j++)rod([136+40*j,80,31],[136+40*j,96,39],1.7,"chalk");
    for(const z of [-36,36]){
      rod([134,104,z],[331,104,z],3,"brass");
      // A stepped sight gauge stays legible through either side of the tank.
      for(let i=0;i<5;i++)box([153+40*i,89,z],30,8,4,i<5-left?"slate":"mint");
    }
    for(const i of [-1,1]){
      box([291,104,i*70],69,5,64,"blue");for(let j=0;j<5;j++)box([268+11*j,101,i*70],1,1,61,"chrome");
    }
    if(k.final){
      const x=158+3.8*m,q=120+3.8*burns[0];
      for(const X of [120,348]){
        k.rod([X,154,-15],[X,222,-15],4,"steel");
        k.rod([X,219,-15],[X,219,19],4,"steel");
        k.box([X,223,3],19,6,49,"slate");
      }
      k.rod([120,166,-15],[348,166,-15],8,"mint");
      k.rod([x-38,166,-15],[x+38,166,-15],13,"hot");
      k.hoop([x,166,-15],15,2,"steel",[1,0,0]);
      k.slide("高速噴射のスリーブ",[x,166,0],"burnWindow",[[158,166,0,120,127],[310,166,0,360,127]]);
      k.rod([120,208,18],[348,208,18],4,"chrome");
      for(let i=0;i<=60;i++)k.box([120+i*3.8,190,18],1.3,i%10?i%2?4:7:14,3,i%10?"steel":"chalk");
      k.box([234,186,14],236,18,5,"slate");
      k.box([q,208,18],16,19,17,"violet");
      k.arrow([q,208,24],[q,184,24],2,"violet");
      k.slide("逆噴射ピン",[q,208,26],"flip",[[123.8,208,26,66,204],[344.2,208,26,414,204]]);
      k.box([390,201,18],39,38,24,"dark");
      disc(k,390,200,32,10,11,"red");mark("試験飛行の点火器",[390,200,38],"fly");
    }else{
      burns.slice(0,3).forEach((e,i)=>k.ball([153+i*39,104,40],6,e>1000?"sun":"glow"));
      if(k.tools.has("cutoff")){
        const x=120+.8*(burns[3]??100);
        k.box([240,192,15],262,36,29,"slate");
        k.rod([120,189,32],[360,189,32],3,"chrome");
        for(let i=0;i<=15;i++)k.box([120+16*i,201,31],2,8,3,"chalk");
        k.box([x,189,35],13,25,9,"hot");
        k.slide("最終増速の遮断弁",[x,189,38],"cutoff",[[121.6,189,38,62.4,206],[360,189,38,420,206]]);
      }
      mark("タンク",[247,104,27],"refill");
    }
  });

  solid("multistage-rocket",(k,[a,b,split,v])=>{
    const {rod,box,mark}=k;
    k.view(-16,25,[239,119,0],467);
    if(k.final){
      const Y=split?184:112,off=split?-57:0;
      const stage=(x,r=0)=>[x+off,Y+r,0];
      rod(stage(103),stage(241),36,"glass");
      rod(stage(107),stage(107+(split?4-a:4)*32),32,"hot");
      for(const x of [106,235])k.hoop(stage(x),36,3.7,"chrome",[1,0,0]);
      for(const z of [-12,12])rod([106+off,Y,z],[78+off,Y,z],7,"dark",14);
      const event=stage(107+32*(4-a));
      k.hoop(event,39,2.2,"brass",[1,0,0]);
      rod([246,112,0],[349,112,0],31,"glass");
      rod([342-45*(split?b:2),112,0],[342,112,0],27,"water");
      for(const x of [246,346])k.hoop([x,112,0],32,3,"steel",[1,0,0]);
      k.hoop([342-45*b,112,0],35,2.1,"mint",[1,0,0]);
      rod([350,112,0],[386,112,0],32,"ceramic");rod([386,112,0],[435,112,0],32,"ceramic",4);
      if(split){
        const spent=round(100*(a+2-b))/100,lo=max(0,Math.ceil(round(100*(spent-2))/10)/10),hi=min(4,Math.floor(round(100*spent)/10)/10);
        if(hi-lo>=.7){
          const p=t=>[89+74*t,207,51];
          rod(p(lo),p(hi),3,"violet");box(p(a),10,17,14,"brass");
          k.slide("同じ消費量での配分レバー",p(a),"budget",[lo,hi].map(q=>[...p(q),85+80*q,202]));
        }
        rod([249,112,0],[211,112,0],11,"slate",24);
        k.arrow([239,53,0],[239+65*v,53,0],2.5,b<.3?"laser":"glow");
      }else rod([241,112,0],[248,112,0],34,"slate");
      k.slide("第 1 段分離マーカー",[event[0],Y-38,0],"separateAt",[[235+off,Y-38,0,85,69],[107+off,Y-38,0,405,69]]);
      k.slide("第 2 段の残量目印",[342-45*b,112,34],"reserve",[[342,112,34,85,159],[252,112,34,405,159]]);
      mark("試験飛行の点火器",[358,112,23],"mission");
      return;
    }
    // The spent stage leaves the assembly and takes its dry mass with it.
    if(!split){
      for(const z of [-20,20])rod([92,111,z],[43,111,z],9,"slate",23);
      rod([91,111,0],[224,111,0],43,"glass");
      rod([222-32*a,111,0],[222,111,0],39,"hot");
      for(const x of [92,104,205,221])k.hoop([x,111,0],43,4,"steel",[1,0,0]);
      for(const z of [-39,39])rod([95,111,z],[225,111,z],5,"brass");
      rod([226,111,0],[242,111,0],43,"slate",33);
      mark("第 1 段燃料槽",[155,111,36],"first");
    }else{
      rod([265,111,0],[209,111,0],13,"slate",26);
      rod([265,111,0],[251,111,0],18,"brass");
    }
    rod([243,111,0],[344,111,0],32,"glass");
    rod([339-44*b,111,0],[339,111,0],28,"water");
    for(const x of [248,259,344])k.hoop([x,111,0],32,3,"steel",[1,0,0]);
    rod([345,111,0],[386,111,0],32,"ceramic");
    rod([386,111,0],[438,111,0],32,"ceramic",4);
    k.ball([437,111,0],4,"brass");
    for(const z of [-21,21])box([379,105,z],22,12,16,"blue");
    if(k.prior.length)k.arrow([247,23,0],[247+61*k.prior[0][3],23,0],1.7,"haze");
    if(v)k.arrow([247,47,0],[247+61*v,47,0],2.3,"glow");
    if(!split)mark("段間分離リング",[229,111,40],"split");
    mark("第 2 段燃料槽",[293,111,29],"next");
    mark("ペイロード部",[371,111,22],"again");
  });


  solid("water-rocket",(k,[w,p,f,prevW,prevP])=>{
    const {rod,box,mark}=k;
    k.view(-16,14,[223,125,0],367);
    k.baseplate(228,226,337,134);
    const x=152,y=159-12*w,net=.1*p-(.2+w/10)*9.8;
    // The retaining collar records the initial level independently of the
    // liquid. The tank and collector exchange the same measured volume.
    rod([x,159,0],[x,39,0],37,"glass");
    k.ball([x,39,0],37,"glass",13,37);
    rod([x,159,0],[x,171,0],37,"glass",11);
    for(const h of [39,159])k.hoop([x,h,0],37,2.5,"chrome",[0,1,0]);
    if(!f){
      rod([x,159,0],[x,y,0],35,"blue");
      rod([x,159,0],[x,171,0],35,"blue",9);
      rod([x,y,0],[x,y-.8,0],34.8,"ray");
      for(let i=1;i<w;i+=3)k.ball([x+17,159-12*i,30],1.7,"chalk");
    }
    k.hoop([x,y,0],38,2,"mint",[0,1,0]);
    box([x+12,y,36],14,7,6,"mint");
    for(const d of [-1,1]){
      rod([x+46*d,225,0],[x+46*d,135,0],5,"slate");
      box([x+38*d,159,0],24,8,17,"steel");
    }
    for(let i=0;i<=10;i++)box([x-10,159-12*i,36],i%5?10:19,1.7,2,"chalk");
    rod([x,171,0],[x,179,0],11,"steel");rod([x,179,0],[x,186,0],6,"brass");
    const lever=[x+33,f?162:186,16];
    rod([x,176,9],lever,2.8,"chrome");k.ball(lever,6,"red");
    rod([x,224,0],[x,194,0],32,"glass");
    k.hoop([x,194,0],32,2,"steel",[0,1,0]);
    if(f)rod([x,223,0],[x,223-2.9*w,0],30,"blue");
    for(let i=0;i<=5;i++)box([x-6,223-5.8*i,31],11,1.2,2,"chrome");
    // The hose enters the air space from above. The pressure gauge is
    // mechanically separate from the rotating regulator below its face.
    rod([x,31,0],[x,18,0],8,"brass");
    k.path([[x,18,0],[x,14,0],[249,14,0],[249,91,-8],[305,91,-8]],3.4,"rubber");
    rod([305,223,-8],[305,194,-8],25,"dark",14);
    rod([305,195,-8],[305,62,-8],9,"brass");
    disc(k,305,64,-5,34,17,"slate");disc(k,305,64,5,30,3,"ceramic");
    const angle=(p-105)*PI/60;
    for(let j=-5;j<=5;j++)rod([305+22*sin(j*PI/12),64-22*cos(j*PI/12),8],
      [305+27*sin(j*PI/12),64-27*cos(j*PI/12),8],.95,"slate");
    rod([305,64,10],[305+21*sin(angle),64-21*cos(angle),10],1.7,"red");
    knob(k,305,131,11,25,angle,"steel");
    const handle=a=>[305+20*sin(a),131-20*cos(a),26];
    k.ball(handle(angle),5,k.phase===1?"slate":"hot");
    rod([80,225,-8],[80,27,-8],2.4,"steel");
    for(let i=-3;i<=10;i++)box([80,137-10*i,-5],i%5?8:15,1.5,3,"chrome");
    box([80,137,0],25,2.5,6,"chalk");
    if(k.final)box([80,87,0],25,2.5,6,"hot");
    k.arrow([80,137,6],[80,137-10*net,6],2.7,net>0?"glow":"laser");
    k.slide("水面",[x+12,y,36],"fill",[[164,51,36,176,56],[164,147,36,176,152]]);
    k.slide("圧力弁",handle(angle),"valve",seq(40,t=>{
      const a=(t-.5)*5*PI/6;
      return [...handle(a),290+55*sin(a),92-55*cos(a)];
    }));
    mark("ゲージ圧計",[305,64,10]);
    if(k.phase){
      mark("試験噴射",lever,"release");
      box([302,195,31],142,46,17,"slate");box([302,195,41],133,37,4,"dark");
      for(let i=0;i<=15;i++)box([242+8*i,195,44],1.3,i%3?6:13,3,"steel");
      const bar=(y,w,p,c)=>rod([242,y,45],[242+80*(w/10)/(.05*sqrt(2*p)),y,45],3.3,c);
      if(f)bar(185,w,p,"mint");
      if(prevW)bar(205,prevW,prevP,"violet");
      if(k.final)box([290,195,49],2,30,3,"hot");
    }
  });

  solid("crumple-zone",(k,sections)=>{
    const {rod,box,mark}=k;
    if(k.final){
      const [a,b,r]=sections,F=r?[15,20,10]:[10,20,15],edges=[0,a,b,60];
      const x=d=>69+6*d,c=f=>f===10?"blue":f===15?"violet":"mint";
      k.view(9,25,[241,138,9],471);
      k.baseplate(239,217,457,188);
      runway(k,52,437,196,-33,21);
      trolley(k,146,195,-33,"blue",101,1.32);
      box([146,145,-33],94,31,52,"blue");
      box([147,112,-33],65,34,46,"smoke");box([147,92,-33],69,6,49,"steel");
      for(const X of [117,177])for(const Z of [-53,-12])rod([X,131,Z],[X,93,Z],2.5,"steel");
      box([407,134,-33],19,127,91,"slate");
      for(let j=0;j<7;j++)box([396,80+17*j,-33],4,9,90,j%2?"rubber":"hot");
      for(const z of [-69,4])k.beam([416,113,z],[449,214,z],10,12,"steel");
      k.arrow([49,120,-34],[98,120,-34],2.4,"sun");
      rod([192,145,-33],[308,145,-33],8,"chrome");
      rod([263,145,-33],[391,145,-33],23,"glass");
      rod([313,145,-33],[389,145,-33],17,c(F[a>20?0:b>20?1:2]));
      for(const X of [264,309,391])rod([X-5,145,-33],[X+5,145,-33],X===309?19:25,X===309?"chrome":"steel");
      for(const X of [234,309])rod([X,108,-33],[X,126,-33],1.6,"brass");
      rod([234,108,-33],[309,108,-33],1.5,"brass");
      mark("ピストン",[309,145,-11]);
      // A full-length cutaway shows the two stops even when the ram is
      // compressed. Their colours run in the order the valves open.
      for(const X of [69,429]){
        box([X,196,56],15,42,43,"slate");
        k.hoop([X,176,56],17,3,"chrome",[1,0,0]);
      }
      for(let j=0;j<3;j++)rod([x(edges[j]),176,56],[x(edges[j+1]),176,56],14,c(F[j]));
      rod([37,176,56],[68,176,56],9,"chrome");
      disc(k,43,176,69,14,10,"brass");
      k.arrow([43,176,76],[43+(r?-11:11),176,76],1.7,"dark");
      mark("弁を逆向きにする",[43,176,76],"flip");
      for(let j=0;j<=60;j+=5)rod([x(j),158,56],[x(j),j%10?164:168,56],1,j===20?"sun":"steel");
      for(const [i,d] of [a,b].entries()){
        rod([x(d)-6,176,56],[x(d)+6,176,56],18,"dark");
        k.hoop([x(d),176,56],17,3,"brass",[1,0,0]);
        k.slide(i?"第 2 切替リング":"第 1 切替リング",[x(d),176,75],i?"secondRing":"firstRing",
          (i?[a+5,55]:[5,b-5]).map(q=>[x(q),176,75,57+6.6*q,165]));
      }
      return;
    }
    k.view(14,18,[234,133,0],451);
    k.baseplate(241,208,435,115);
    box([113,148,0],139,49,78,"blue");
    box([100,107,0],85,43,69,"smoke");box([100,84,0],90,7,71,"steel");
    for(const x of [61,139])for(const z of [-31,31])rod([x,126,z],[x,85,z],3,"steel");
    for(const x of [76,151]){
      wheel(k,x,183,36,24);disc(k,x,183,-36,24,16,"rubber");
    }
    box([402,130,0],31,155,102,"slate");
    for(const z of [-40,40])k.beam([417,116,z],[455,206,z],10,11,"steel");
    for(let j=0;j<10;j++)box([383,65+j*14,0],5,7,95,j%2?"rubber":"hot");
    sections.forEach((density,i)=>{
      const X=216+65*i,c=["smoke","blue","mint","red"][density];
      for(const d of [-1,1])box([X+30*d,144,0],5,56,62,"steel");
      for(let j=0;j<=density;j++){
        const z=density?(j/density-.5)*48:0;
        const points=seq(10,(_,n)=>[X-29+5.8*n,144+(n%2?21:-21),z]);
        k.path(points,2+density*.46,c);
      }
      for(const d of [-1,1])box([X,144+25*d,0],59,3,56,c);
      mark(["後部の吸収材","中央の吸収材","前部の吸収材"][i],[X,144,28],["one","two","three"][i]);
    });
    k.arrow([63,55,0],[167,55,0],3.2,"sun");
    mark("固定壁",[399,112,40]);
  });

  solid("skateboard-push",(k,[J,t,F=0,d=0])=>{
    const {box,rod,mark}=k;
    k.view(k.final?-32:35,k.final?26:23,[239,112,0],486);
    box([240,188,0],445,21,182,"water");
    box([240,174,0],443,9,180,"glass");
    box([240,169,0],4,1,166,"chalk");
    for(const z of [-88,88])box([240,161,z],445,18,5,"steel");
    const {J:pull,offset,duration,choices}=kit.studio.mechanics.tow(J,t,F,d),delta=k.final?offset:J*t;
    const hands=[];
    for(const [i,m] of [40,60].entries()){
      const dir=i?1:-1,z=(k.final?54:30)*dir,x=240+(k.final?14:25)*dir*delta/m,size=i?1.74:1.43;
      for(const z0 of [-6,6]){
        rod([x-17,168,z+z0],[x+16,168,z+z0],2,"chrome");
        box([x,164,z+z0],32,5,6,"dark");
      }
      torso(k,x,161,z,i?"hot":"mint",size,-dir*.09);
      if(k.final){
        const old=240+14*dir*J*t/m;
        k.hoop([old,168,z],14,1.5,"haze",[0,1,0]);
        rod([old,169,z],[x,169,z],1.3,i?"hot":"mint");
        hands.push([x-dir*13*size,161-27*size,z]);
      }
      k.arrow([x,47,z],[x+clip(13*dir*(J-pull)/m,-43,43),47,z],2.2,i?"sun":"glow");
      if(!k.final&&!i)k.slide("軽い滑走者",[x,131,z],"push",
        [10,100].map(v=>[240-25*v*t/40,131,z,147+2*v,48]));
      else mark(i?"重い滑走者":"軽い滑走者",[x,131,z],k.final?undefined:"time");
    }
    if(k.final){
      k.path(hands,1.6,"brass");
      const at=hands[0].map((v,i)=>(hands[1][i]+v)/2);
      k.ball(at,5+F/40,"dark");disc(k,...at,3,18,d>0?"glow":"steel");
      mark("ロープの留め具",at);
      const pos=(s,f)=>[64+76*s,97-.5*f,-79];
      box([140,57,-85],166,94,8,"dark");
      rod([140,98,-85],[140,156,-85],4,"steel");
      for(let j=0;j<=4;j++)rod(pos(j/2,0),pos(j/2,160),.8,"slate");
      for(let j=0;j<=4;j++)rod(pos(0,40*j),pos(2,40*j),.8,"slate");
      box([64+38*duration,97-F/4,-79],76*duration,F/2,2,"blue");
      if(duration<d)box([64+38*(duration+d),97-F/4,-79],76*(d-duration),F/2,2,"red");
      if(choices.length>1){
        rod([267,35,-48],[419,35,-48],2.1,"chrome");
        for(const [force,s]of choices){
          k.ball([267+76*s,35,-48],3.3,"brass");
          k.ball(pos(s,force),3.1,"brass");
        }
        const at=[267+76*d,35,-48];
        box(at,10,12,10,"mint");
        k.slide("等力積の留め具",at,"spread",choices.map(([,s])=>[267+76*s,35,-48,80+160*s,20]));
      }
      k.path([pos(0,F),pos(d,F),pos(d,0)],1.6,"ray");
      k.ball(pos(d,F),5,"brass");
      k.pad("ロープを引く力と時間",pos(d,F),"tug",
        plane((u,v)=>pos(2*u,160-160*v),(u,v)=>[80+320*u,123+80*v]));
    }
  });

  // Gearbox plates read in newtons even with the floating labels hidden.
  function forcePlate(k,value,x,y,z,mat){
    const patterns={0:"012345",1:"12",2:"01346",6:"023456",8:"0123456"};
    const segments=[[0,-8,8,2],[4,-4,2,7],[4,4,2,7],[0,8,8,2],[-4,4,2,7],[-4,-4,2,7],[0,0,8,2]];
    const digits=String(value);
    for(let i=0;i<digits.length;i++)for(const j of patterns[digits[i]]){
      const [dx,dy,w,h]=segments[j];
      k.box([x+(i-(digits.length-1)/2)*13+dx,y+dy,z],w,h,1.6,mat);
    }
  }

  solid("work-power",(k,[j,t,fail,...gears])=>{
    const {rod,box,mark}=k;
    k.view(12,17,[235,125,0],464);
    k.baseplate(235,210,435,137);
    runway(k,51,430,160,-21);
    const resistance=[120,180,60],bad=k.final?gears.findIndex((f,i)=>f<resistance[i]):-1;
    const x=68+108*(bad>=0?bad:j);
    for(let i=0;i<3;i++){
      const X=122+108*i;
      box([X,168,-21],106,14,62,["blue","slate","mint"][i]);
      for(let n=0;n<resistance[i]/30;n++)box([X-39+n*15,159,-21],3,3,42,"steel");
      if(k.final&&gears[i])k.arrow([X,110,-57],[X+gears[i]/3,110,-57],2.2,gears[i]<resistance[i]?"laser":"ray");
    }
    trolley(k,x,160,-21,"hot",49);
    box([x,119,-21],36,29,31,"slate");
    const over=k.final&&(gears.filter((f,i)=>i&&gears[i-1]!==f).length>1||t>8);
    k.ball([x,101,-21],4,fail||over?"laser":"glow");
    rod([52,173,-20],[52,209,-20],7,"dark");
    rod([408,173,-20],[408,209,-20],7,"dark");
    box([227,191,43],284,32,39,"slate");
    for(let i=0;i<3;i++){
      const X=147+78*i,r=19-4*i;
      disc(k,X,187,63,r,12,"brass");disc(k,X,187,65,5,16,"steel");
      for(let t=0;t<8;t++)box([X+r*cos(t*PI/4),187+r*sin(t*PI/4),64],6,6,10,"brass",t*PI/4);

    }
    if(k.final){
      const tip=[229+(120-(gears.at(-1)||120))*.7,127,54];
      rod([229,177,47],tip,3,"chrome");k.ball(tip,9,"rubber");
      // Pattern plate at the back of the transmission. Start at the
      // neutral socket each time; previous gear choices remain visible.
      const panel=(x,y)=>[100+.75*(x-58),21+.5*(y-38),-52];
      box([221,49,-59],334,112,10,"dark");
      for(const f of [60,120,180])forcePlate(k,f,79,panel(58,215-.85*f)[1],-53,"ceramic");
      for(const q of [113,366])rod([q,97,-60],[q,209,-60],4,"steel");
      const trace=[panel(72,113)];
      for(let j=0;j<3;j++){
        const x=142+120*j;
        rod(panel(x,50),panel(x,176),1,"slate");
        forcePlate(k,resistance[j],panel(x,40)[0],7,-53,"ray");
        for(const f of [60,120,180]){
          const c=gears[j]===f;
          const p=panel(x,215-.85*f);
          k.hoop(p,9,1.25,c?f<resistance[j]?"laser":"glow":"steel");
          if(c){k.ball(p,4,"brass");trace.push(p)}
        }
      }
      k.ball(trace[0],6,"brass");k.path(trace,1.8,fail||over?"laser":"glow");
      k.pad("シフトゲート",trace[0],"gearChart",
        plane((u,v)=>panel(58+376*u,38+150*v),(u,v)=>[58+376*u,38+150*v]));
      mark("牽引機の変速レバー",tip);
    }
    if(!k.final){
      const F=gears[0]??60,slot=gears[1]??F/60,P=(u,v)=>[100+265*u,22+72*v,-57];
      box([232,58,-64],281,88,10,"slate");
      for(let j=0;j<=6;j++)rod(P(j/6,0),P(j/6,1),1.1,"steel");
      for(let j=0;j<=3;j++)rod(P(0,j/3),P(1,j/3),1.1,"steel");
      for(const x of [104,360])rod([x,101,-64],[x,209,-64],3,"steel");
      const u=(F-60)/180,v=(4-slot)/3,tip=P(u,v);
      rod(P(u,1),tip,2.5,"brass");rod(P(0,v),tip,2.4,"ray");
      k.ball(tip,7,fail===2?"laser":"ceramic");
      k.pad("無段変速レバー",tip,"schedule",plane(P,(u,v)=>[76+324*u,109+90*v]));
    }
    mark("牽引車",[x,119,-13]);
  });

  solid("work-energy",(k,[a,b,mask])=>{
    const {box,rod,mark}=k;
    k.view(k.final?-10:-17,k.final?38:25,[240,k.final?143:147,k.final?15:0],k.final?487:458);
    k.baseplate(239,210,443,k.final?245:139,k.final?15:0);
    const X=i=>50+38*i;
    for(let i=0;i<10;i++){
      const x=X(i+.5),pad=k.final?mask&1<<i:i>=a&&i<b;
      box([x,176,0],37,54,k.final?93:62,"slate");
      box([x,145,0],37,8,k.final?94:63,pad?(!k.final&&mask?"red":"hot"):k.final?"slate":"steel");
      if(pad)for(const dx of [-12,0,12])box([x+dx,139,0],5,4,k.final?89:60,"rubber");
      if(k.final){
        rod([x,140,0],[x,136,0],6,pad?"dark":"chrome");
        rod([x,136,0],[x,135,0],3,pad?"hot":"steel");
      }
    }
    if(k.final){
      // Two separately recorded passes share the same removable pads.
      // Keep the actual track clear for the roller. The display behind it
      // carries both traces and the independently measured end positions.
      box([240,79,-69],402,104,9,"slate");box([240,79,-63],388,93,4,"dark");
      for(const x of [58,422])rod([x,210,-70],[x,101,-70],5,"chrome");
      for(let i=0;i<=10;i++)rod([X(i),40,-59],[X(i),120,-59],i===5?1.2:.65,i===5?"chrome":"steel");
      for(let j=0;j<=5;j++)rod([50,119-15*j,-59],[430,119-15*j,-59],.6,"steel");
      for(const d of [1,-1]){
        const color=d>0?"mint":"sun",start=d>0?0:10,z=d>0?-55:-51;
        const path=[];
        let i=start,e=30;
        for(;;){
          path.push([X(i),119-e*2.5,z]);
          if(i===5)k.ball(path.at(-1),3.7,color);
          if(!e||i===start+d*10)break;
          if(mask&1<<min(i,i+d))e-=6;
          i+=d;
        }
        k.path(path,1.85,color);
        k.hoop([X(5),119-(d>0?18:6)*2.5,z],6.6,1.1,color);
        k.hoop([X(d>0?8:2),119,z],6.6,1.1,color);
        if(!e)k.ball(path.at(-1),4,color);
        // The two narrow front rails are independent memories of the runs.
        const y=d>0?161:188;
        rod([49,y,103],[431,y,103],2,"steel");
        for(let j=0;j<=10;j++)box([X(j),y,105],2,9,4,"chrome");
        const p=X(i);
        box([p,y,110],30,14,10,color);
        k.arrow([p-8*d,y,118],[p+9*d,y,118],1.6,"dark");
        mark(d>0?"右向き試走の終点":"左向き試走の終点",[p,y,118]);
      }
      fork(k,240,139,0);
      // Moving along the front lip allows the roller to bypass a tile.
      box([240,176,75],415,55,55,"slate");
      box([240,144,75],415,7,56,"dark");
      for(let i=0;i<20;i++)box([50+19*i,140,90],12,2,3,"chalk");
      box([40,198,90],29,14,19,"dark");rod([40,192,90],[39,138,90],3,"wood");
      disc(k,39,138,90,9,21,"hot");
      k.pad("制動材のローラー",[39,138,90],"paint",plane((u,v)=>[25+425*u,138,-45+144*v],(u,v)=>[25+425*u,143+67*(-45+144*v)/90]));
    }else{
      const F=mask?9:6,stop=a+30/F,stopped=stop<=b,at=X(stopped?stop:10);
      for(let i=1;i<=10;i++){
        const e=30-F*clip(i-a,0,b-a);
        if(e>0)box([X(i-.5),180-e*.5,42],24,e,6,"mint");
      }
      block(k,[at,124,0],41,28,35,"blue");
      for(const x of [240,354])fork(k,x,139,0);
      k.slide("入口のパッド",[X(a),142,18],"in",[[50,142,18,50,137],[392,142,18,392,137]]);
      k.slide("出口のパッド",[X(b),142,18],"out",[[88,142,18,88,137],[430,142,18,430,137]]);
      mark("制動材",[X((a+b)/2),145,5],"pad");
      if(!stopped)k.arrow([409,93,0],[454,93,0],2.6,"glow");
      mark(stopped?"停止位置":"測定区間を通過",[at,115,0]);
    }
  });

  solid("energy-track",(k,[h,H,i=1,E=0,f=0,left,right])=>{
    const {rod,box,mark}=k;
    k.view(-16,14,[234,132,0],455);
    k.baseplate(236,219,406,124);
    const point=(u,z=0)=>[67+310*u,195-31*(u<.5?h:H)*cos(PI*u)**2,z];
    for(const z of [-17,17]){
      k.path(seq(72,t=>point(t,z)),3,"chrome");
      for(const t of [0,.2,.5,.8,1])rod(point(t,z),[67+310*t,218,z],3,"slate");
    }
    for(let j=0;j<=20;j++)rod(point(j/20,-17),point(j/20,17),1.7,"brass");
    const slots=[2,3,4,6,7,8],t=slots[i]/10,[x,y]=point(t);
    const entry=sqrt(5.6**2+19.6*(h-(195-y)/31)),engaged=entry>=7&&entry<=8;
    const energy=h+(k.final?(5.6**2-2*(engaged?E:0))/19.6:0);
    const reach=a=>a>=H?1:1-Math.acos(sqrt(a/H))/PI;
    const s=k.final&&!f?0:reach(energy),p=point(s);
    const angle=Math.atan(PI*(s<.5?h:H)*sin(2*PI*s)/10);
    const car=(x,y)=>[p[0]+x*cos(angle)-y*sin(angle),p[1]+x*sin(angle)+y*cos(angle),0];
    box(car(0,-16),34,14,37,"mint",angle);
    for(const u of [-11,11])disc(k,...car(u,-9).slice(0,2),0,6,40,"rubber");
    if(k.final){
      k.path(seq(50,u=>point(u*reach(h),22)),1.4,"haze");
      if(f)k.path(seq(48,u=>point(u*s,-22)),1.6,"sun");
      k.arrow([67,point(0)[1]-32,0],[134,point(0)[1]-32,0],2.35,"ray");
      rod([39,point(0)[1],0],[39,point(0)[1]-23,0],4,"slate");
      k.coil([39,point(0)[1]-13,0],[51,point(0)[1]-13,0],5,3,1.5,"copper");
      for(const [j,u]of slots.entries())disc(k,...point(u/10).slice(0,2),23,5,8,j===left||j===right?"mint":"slate");
      const color=f?engaged?"glow":"red":"brass";
      disc(k,x,y,33,16,13,"dark");k.hoop([x,y,41],13,2,"copper");
      for(let a=0;a<5;a++)rod([x,y,42],[x+11*cos(turn*a/5),y+11*sin(turn*a/5),42],2,color);
      disc(k,x,y,43,5,6,"chrome");
      k.slide("発電ローラー",[x,y,44],"wheel",seq(30,t=>{
        const q=.2+.6*t,[x,y]=point(q);
        return [x,y,44,55+310*q,200-32*(195-y)/31];
      }));
      if(left!=null){
        const y=201-.8*round(100*E/9.8);
        k.stand(424,75,-25,218);rod([424,75,-25],[424,75,12],3,"chrome");
        sheave(k,416,83,12,8);
        rod([408,83,12],[408,y,12],1.5,"dark");
        rod([408,y-8,12],[408,y+8,12],11,f&&engaged?"brass":"steel");
        k.path([[424,83,12],[424,210,12],[x,210,14],[x,194,14]],1.5,"dark");
        k.slide("おもりの上昇高",[408,y,21],"hoist",[[408,105,21,437,116],[408,201,21,437,212]]);
        mark("台車",car(0,-16),"test");
      }else{
      const X=162+18*E;
      for(const pos of [163,377])rod([pos,218,-49],[pos,55,-49],3,"slate");
      box([270,52,-40],248,36,20,"dark");
      rod([162,52,-28],[378,52,-28],3,"chrome");
      for(let j=0;j<=12;j++)box([162+j*18,63,-29],1.4,7,2,"ceramic");
      box([X,52,-25],11,22,10,"hot");
      k.slide("回収エネルギー",[X,52,-19],"capture",[[162,52,-19,139,57],[378,52,-19,403,57]]);
      mark("台車",car(0,-16),"run");
      }
    }else{
      k.slide("出発台",point(0),"platform",[[67,40,0,55,40],[67,164,0,55,168]]);
      k.slide("山頂のレール",point(1),"hill",[[377,40,0,365,40],[377,164,0,365,168]]);
    }
    fork(k,222,193,0);mark("谷底の速度ゲート",[222,174,26]);
  });

  solid("potential",(k,[d,j,turns=10,f=0,H=65])=>{
    const {rod,box,mark}=k;
    k.view(17,10,[k.final?236:251,124,0],k.final?330:379);
    k.baseplate(k.final?236:251,222,k.final?285:336,133);
    const N=k.final?turns:[20,8,10][j],h=1960/N*(d/100)**2/9.8*100-d;
    const modern=k.final?k.prior[0][2]===-1:turns===-1,old=!modern&&(k.final||j!==0);
    const x=176,Y=f?152:152+d,z=0,bodyY=f?152-h:Y,goal=(k.final?152:152+d)-(old?80:4*d);
    // The zero ring marks the capsule centre, one capsule radius above the uncompressed seat.
    rod([x,220,z],[x,29,z],26,"glass");
    for(const y of [29,152,218])k.hoop([x,y,z],26,2.4,y===152?"chalk":"chrome",[0,1,0]);
    k.hoop([x,goal,z],27.5,2.8,"hot",[0,1,0]);
    k.coil([x,216,z],[x,Y+15,z],17,N,1.1,"copper");
    rod([x,Y+15,z],[x,Y+11,z],21,"steel");
    rod([x,bodyY+11,z],[x,bodyY-6,z],11,"mint");
    k.ball([x,bodyY-6,z],11,"mint",6,11);
    k.hoop([x,bodyY,z],11,1.7,"dark",[0,1,0]);
    k.stand(126,39,0,221);
    for(let i=0;i<=20;i++)box([126,152-i*5,0],i%2?7:13,1.2,6,"steel");
    const shaft=306;
    if(k.final)k.stand(shaft,31,-17,221);
    if(k.final){
      const q=38+7*N,t=152-H;
      if(modern){
        rod([111,152+d,0],[111,152-3*d,0],1.4,"violet");
        for(let i=0;i<=4;i++)box([111,152+d-i*d,0],i%4?6:13,1.4,3,"violet");
      }
      rod([126,t,0],[x-29,t,0],3,"violet");
      for(const d of [-1,1])box([x+30*d,t,0],9,14,19,"violet");
      k.path([[x-30,t,0],[x-30,t,-33],[x+30,t,-33],[x+30,t,0]],2,"steel");
      rod([x-26,t,0],[x+26,t,0],1.4,f&&H<h?"glow":"uv");
      k.hoop([126,t,0],6,2.8,"violet",[0,1,0]);
      // The spring jig shows both active and immobilised windings.
      k.coil([shaft,38,-17],[shaft,q,-17],15,N,2,"copper");
      if(N<16)k.coil([shaft,q,-17],[shaft,150,-17],15,16-N,2,"slate");
      rod([shaft,q-3,-17],[shaft,q+3,-17],22,"hot");
      box([shaft,q,6],12,9,20,"steel");
      k.slide("光ゲート台",[126,t,0],"gate",[[126,52,0,182,52],[126,152,0,182,152]]);
      k.slide("有効巻数のクリップ",[shaft,q,9],"clamp",[[shaft,80,9,363,80],[shaft,150,9,363,150]]);
      box([302,203,21],73,34,52,"dark");disc(k,302,201,49,10,9,"red");
      mark("カプセル解放",[302,201,55],"fire");
    }else{
      k.ball([x,152-h,z],6,"sun");
      const t=66+9*(d-11);
      box([240,142,0],11,157,18,"steel");box([240,t,0],29,11,25,"mint");
      for(let i=0;i<=13;i++)box([246,66+i*9,5],12,1.5,5,"chrome");
      rod([x+19,Y+13,0],[213,Y+13,0],3,"chrome");
      rod([213,Y+13,0],[240,t,0],2,"brass");
      const selected=282+48*j;
      box([330,194,-17],153,46,54,"slate");
      rod([263,167,16],[396,167,16],3,"chrome");
      [20,8,10].forEach((count,i)=>{
        const X=282+48*i;
        rod([X,45,-17],[X,174,-17],3,"steel");
        for(const h of [52,149])rod([X,h,-17],[X,h+5,-17],21,i===j?"mint":"steel");
        k.coil([X,57,-17],[X,149,-17],16,count,1.55,["steel","brass","copper"][i]);
      });
      box([selected,167,16],39,17,12,"brass");
      disc(k,selected,167,26,5,10,"rubber");
      k.slide("押し板の拡大尺",[240,t,12],"push",[[240,66,12,286,66],[240,183,12,286,183]]);
      k.slide("交換ばね",[selected,167,31],"magazine",[[282,167,31,322,171],[378,167,31,442,171]]);
      mark("予測最高点",[x,152-h,z]);
    }
    mark("ばねの自然長の線",[x,152,24]);
  });


  solid("conservative",(k,[mask,shoe,via,...coords])=>{
    const {rod,box,mark}=k;
    k.view(19,15,[211,128,0],395);
    const A=[73,204,16],B=[289,42,16],C=[73,42,16];
    box([202,221,-8],342,14,120,"dark");
    box([330,128,-12],74,171,73,"slate");
    box([327,43,5],97,11,103,"wood");
    for(let i=0;i<5;i++)rod([73+54*i,212,-21],[73+54*i,40,-21],1,"steel");
    for(let i=0;i<4;i++)rod([73,42+i*54,-21],[289,42+i*54,-21],1,"steel");
    k.beam([62,205,0],[62,49,0],7,11,"slate");
    k.beam([62,36,0],[294,36,0],8,11,"slate");
    for(const [x,y] of [A,B,C])sheave(k,x,y,2,9);
    k.path([A,B],2.4,k.final?"haze":"mint");k.path([A,C,B],2.4,k.final?"haze":"brass");
    const path=[A];
    if(k.final){
      for(let i=0;i<coords.length;i+=2)path.push([coords[i],coords[i+1],16]);
      k.path(path,2.5,"glow");k.hoop(B,15,2,"sun");
      k.pad("荷物の出発点",A,"route",plane((u,v)=>[24+286*u,12+212*v,16],(u,v)=>[24+286*u,12+212*v]));
    }else{
      if(mask)path.push(...(via?[C,B]:[B]));
      mark("直通レール",[181,123,16],"direct");
      mark("迂回ルートの角",C,"detour");
      for(let i=0;i<4;i++)k.ball([306+i*16,115,26],5,mask&1<<i?"glow":"rubber");
    }
    const [x,y]=path.at(-1);
    const kind=(k.final?k.prior[0][3]:coords[0])??2,pads=["steel","violet","brass","mint"];
    block(k,[x,y-9,33],30,26,26);box([x,y+6,33],38,5,33,pads[shoe||k.final?kind:0]);
    if(k.final)mark("運搬そり",[x,y+6,45]);
    else{
      const selector=i=>142+67*i,current=selector(shoe?kind:0);
      box([243,204,52],257,18,43,"wood");
      rod([124,192,59],[363,192,59],2.2,"chrome");
      for(let i=0;i<=3;i++){
        box([selector(i),184,54],41,6,30,pads[i]);
        for(let n=0;n<i;n++)box([selector(i)+8*n-4*(i-1),180,53],3,3,20,"dark");
      }
      box([current,189,69],48,15,8,"dark");
      box([current,189,75],38,6,5,"brass");
      k.slide("運搬そり",[current,189,78],"lining",[[142,189,78,264,209],[343,189,78,444,209]]);
    }
    mark("山頂の台",[333,42,38]);
  });

  solid("work-angle",(k,[a,b,...steps])=>{
    const {box,rod,mark}=k;
    if(k.final){
      const y=128,theta=rad(a),X=100;
      k.view(1,65,[235,143,0],467);
      k.baseplate(233,167,443,226);
      const leg=(r,z,w=0)=>[X+r*cos(z),y-w,-r*sin(z)];
      rod([X,166,0],[X,y+8,0],78,"dark");
      k.hoop([X,y+8,0],73,2,"chrome",[0,1,0]);
      for(let i=0;i<24;i++)rod(leg(i%6?64:56,i*PI/12,-7),leg(71,i*PI/12,-7),1.4,i%6?"steel":"brass");
      k.arrow([X,y,0],leg(70,theta),3.3,"sun");
      rod([X,y+8,0],[X,y-7,0],6,"chrome");
      k.hoop(leg(70,theta),8,2,"mint",[0,1,0]);
      k.slide("一定力のダイヤル",leg(70,theta),"linked",
        seq(72,t=>[...leg(70,t*turn),104+70*cos(t*turn),100-70*sin(t*turn)]));
      const at=(i,j,d=0)=>[249+60*i,y+d,90-60*j];
      for(let j=0;j<4;j++){
        rod(at(0,j,24),at(3,j,24),3,"steel");rod(at(j,0,24),at(j,3,24),3,"steel");
        for(let i=0;i<4;i++)rod(at(i,j,37),at(i,j,20),6,"slate");
      }
      rod(at(0,0,19),at(3,3,19),1.6,"blue");
      k.hoop(at(3,3),15,3,"brass",[0,1,0]);
      rod(at(0,0,22),at(0,0,-3),10,"ceramic");
      let i=0,j=0,w=0;
      steps.forEach((up,h)=>{
        const start=at(i,j);
        if(up)j++;else i++;
        const delta=10*(up?sin(theta):cos(theta));
        w+=delta;
        const c=abs(w)>9+1e-8?"red":delta>=0?"mint":"sun";
        rod(start,at(i,j),4.8,c);
        k.arrow(start,at(i-(up?0:.31),j-(up?.31:0)),3.7,c);
        rod(at(i,j,21),at(i,j,-3),8,"chrome");
        if(h<5&&steps[h+1]!==up){
          rod(at(i,j,-3),at(i,j,-11),12,"brass");
          k.hoop(at(i,j,-11),7,1.8,"dark",[0,1,0]);
          mark("曲がり角"+" "+(h+1),at(i,j,-11),"bend"+(h+1));
        }
      });
      return;
    }
    k.view(-18,16,[239,126,0],435);
    k.baseplate(232,222,399,134);
    for(const z of [-21,21]){
      k.path([[99,172,z],[330,172,z],[330,32,z]],4,"chrome");
      box([102,197,z],13,46,13,"dark");box([330,197,z],13,46,13,"dark");
      box([330,34,z],13,14,19,"brass");
    }
    k.path([[118,172,0],[330,172,0],[330,32,0]],2,"blue");
    for(const [i,t] of [a,b].entries()){
      const x=i?330:118,y=i?102:172;
      block(k,[x,y,0],43,37,39,i?"hot":"mint");
      disc(k,x,y,24,12,15,"brass");
      const end=[x+65*cos(rad(t)),y-65*sin(rad(t)),36];
      k.arrow([x,y,36],end,2.8,i?"sun":"glow");
      k.hoop(end,8,1.7,"steel");
      k.slide(i?"昇降リング":"横送りリング",end,i?"north":"east",
        seq(72,u=>{
          const a=u*turn,first=!i;
          return [x+65*cos(a),y-65*sin(a),36,(first?130:334)+71*cos(a),(first?155:120)-71*sin(a)];
        }));
    }
    k.arrow([163,172,32],[300,172,32],1.45,"blue");k.arrow([330,73,32],[330,32,32],1.45,"blue");
    mark("方向転換の継手",[330,172,20]);
  });

  solid("power-lab",(k,[a,b,t])=>{
    const {rod,box,mark}=k;
    k.view(-21,13,[238,123,0],432);
    k.baseplate(236,216,413,128);
    const limit=a/10,both=limit>=4.9,heavy=limit>=2.94;
    for(let i=0;i<2;i++){
      const X=109+136*i,start=k.final?(i||both||!heavy?0:2):i?b:a;
      const available=!k.final||limit>=(i?2.94:1.96);
      const elapsed=k.final?b&&available?2:0:clip(t-start,0,2),y=190-44*elapsed;
      for(const d of [-1,1])rod([X+47*d,214,-24],[X+47*d,32,-24],3,"chrome");
      box([X,34,-20],112,12,26,"slate");
      disc(k,X,39,0,15,26,"copper");
      rod([X+12,40,0],[X+12,y-54,0],1.6,"dark");
      for(const d of [-1,1])rod([X+12,y-54,0],[X+40*d,y,0],1.5,"steel");
      box([X,y,0],91,8,51,"dark");
      block(k,[X,y-(i?27:19),0],54,i?46:30,34,i?"hot":"mint");
      const row=169+32*i,begin=68+53*start;
      box([174,row,46],221,17,13,"slate");
      for(let j=0;j<=4;j++)box([68+53*j,row,54],1.5,14,2,"steel");
      for(let j=0;j<2;j++)box([begin+26.5+53*j,row,56],51,9,6,available?(i?"hot":"mint"):"dark");
      if(!k.final){
        k.ball([begin,row,59],6,"brass");
        k.slide(i?"重量物の発進設定":"軽量物の発進設定",[begin,row,59],i?"large":"small",
          [0,2].map(s=>[68+53*s,row,59,125+80*s,65+i*60]));
      }
    }
    box([370,160,0],94,103,56,"slate");
    disc(k,370,137,30,24,9,"dark");disc(k,370,137,34,20,4,"ceramic");
    const active=k.final?limit:[a,b].reduce((p,start,i)=>p+(t>=start&&t<start+2?(i?2.94:1.96):0),0);
    rod([370,137,37],[370+16*sin(active*.7-2),137-16*cos(active*.7-2),37],1.5,"red");
    knob(k,346,182,29,14,(k.final?limit-3:t-2)*.85);
    if(k.final){
      const theta=(limit-3)*.85;
      k.slide("電力上限つまみ",[346+12*sin(theta),182-12*cos(theta),41],"capacity",
        dial(346,182,41,12,-1.275,2.125,t=>[57+400*t,189]));
    }else{
      const x=68+53*t;
      rod([x,139,65],[x,215,65],1.7,"ray");k.ball([x,139,65],5,"blue");
      k.slide("電力の測定カーソル",[x,139,65],"probe",[[68,139,65,125,23],[280,139,65,445,23]]);
    }
    mark("荷役用電力計",[370,139,38]);
    if(k.final){
      disc(k,399,182,34,9,7,b?"glow":"blue");
      mark("運転開始スイッチ",[399,182,37],"start");
    }
  });

  solid("friction-thermal",(k,[a,b,c,t,scan])=>{
    const live=k.tools.has("scan");
    const {rod,box,mark}=k;
    k.view(-12,24,[222,145,0],478);
    k.baseplate(222,213,471,133);
    const count=[a,b,c],x=live?48+1.28*(scan?t:0):k.final?48+1.28*t:112+128*t;
    // The slider is parked just before the three measured metres. It is
    // distinct from the probe, which reads work from each section's start.
    box([20,174,0],53,73,76,"slate");
    const X=live?x:19;
    block(k,[X,116,0],43,30,67,"mint");
    for(let i=0;i<4;i++)box([X,133,16*i-24],39,4,12,"dark");
    k.hoop([X+22,118,0],6,2,"brass");
    if(!live)k.arrow([7,89,0],[55,89,0],2.3,"sun");
    for(const [i,n] of count.entries()){
      const X=112+128*i,col=["steel","blue","hot","red"][n];
      box([X,180,0],126,61,71,"dark");box([X,144,0],126,13,76,col);
      for(let j=0;j<n;j++){
        const z=16*j-24;
        box([X,136,z],121,4,14,"rubber");
        for(let u=-3;u<=3;u++)box([X+16*u,133,z],4,2,15,col);
      }
      // Unused strips are stored in the front slots. The three small
      // windows to their right show how much heat each section deposited.
      for(let h=0;h<3;h++){
        const y=194-13*h;
        box([X-14,y,36],79,10,3,"rubber");
        if(!k.final&&h>=n){
          box([X-14,y,38],75,9,4,"wood");
          for(let u=-3;u<=3;u++)box([X-14+10*u,y,41],3,8,2,"brass",.38);
        }
        box([X+39,y,38],17,8,4,h<n?col:"slate");
      }
      const id=(k.final?"strip":"s")+i;
      const name=["区間 A のテープ","区間 B のテープ","区間 C のテープ"][i];
      if(k.final&&n)k.slide(name,[X,141,26],id,[[112,141,26,100,165],[368,141,26,380,165]]);
      else if(live){
        box([X+14,194-13*n,42],16,9,9,"brass");
        k.slide(name,[X+14,194-13*n,46],"rack"+i,[3,0].map(j=>[X+14,194-13*j,46,114+140*i,180-13*j]));
      }else if(!k.final)mark(name,[X,141,26],id);
    }
    rod([54,69,-28],[422,69,-28],4,"chrome");
    for(const X of [54,422])k.stand(X,69,-28,210);
    box([x,70,-28],22,18,24,"slate");rod([x,70,-28],[x,70,6],4,"steel");
    const s=live&&!scan?0:t,i=k.final||live?min(2,Math.floor(s/100)):t,q=count[i]*(k.final||live?s/100-i:1);
    disc(k,x,69,7,25,12,"slate");disc(k,x,69,14,22,2,"ceramic");
    const tick=(n,r)=>[x-r*cos(PI*n/3),69-r*sin(PI*n/3),16];
    for(let j=0;j<=6;j++)rod(tick(j/2,15),tick(j/2,20),1.1,"dark");
    rod([x,69,16],tick(q,17),1.7,"laser");disc(k,x,69,18,3,3,"dark");
    if(live){
      rod([x,92,6],[x,102,6],4,"brass");
      k.slide("熱センサー",[x,116,35],"scan",[[48,116,35,30,69],[432,116,35,450,69]]);
      return;
    }
    rod([x,92,6],[x,121,6],6,"brass",3);k.ball([x,125,6],5,"laser");
    k.slide("熱センサー",[x,102,6],"locate",k.final?[[48,102,6,30,127],[432,102,6,450,127]]:[[112,102,6,100,127],[368,102,6,380,127]]);
  });

  solid("energy-forms",(k,[m,j,bulb=1])=>{
    const {box,rod,mark}=k;
    k.view(-18,14,[236,134,0],423);
    if(k.final){
      k.baseplate(236,218,390,151);
      const Y=202-34*m,{need,heat,ready,lit}=kit.studio.mechanics.rescue(m,j,bulb);
      box([102,162,-22],58,108,56,"dark");
      // Matched charge and heat gauges on the battery face. White ticks
      // are always the 100 J and 40 J limits, not the end of the scale.
      for(const [x,ratio,mat] of [[91,need/100,"blue"],[113,heat/40,"hot"]]){
        const h=min(1.25,ratio)*60;
        box([x,161,7],15,80,4,"rubber");
        box([x,198-h/2,10],10,h,3,ratio>1?"laser":mat);
        box([x,138,12],18,2,1,"ceramic");
        k.ball([x,116,8],3.5,ratio>1?"laser":"glow");
      }
      for(const x of [85,119])rod([x,108,-21],[x,99,-21],7,x===85?"steel":"red");
      for(const x of [160,291])k.stand(x,37,-17,217);
      rod([160,37,-17],[291,37,-17],4,"chrome");
      rod([219,37,-17],[219,37,22],16,"copper");
      rod([219,37,21],[219,Y-22,21],1.3,"steel");
      block(k,[219,Y-10,21],39,24,29,ready?"wood":"haze");
      box([161,Y,-17],18,7,19,"brass");
      rod([161,Y,-17],[219,Y,21],1.1,"hot");
      k.path([[119,99,-21],[119,74,-21],[185,74,-21],[185,37,-21],[214,37,-21]],2.2,"red");
      box([350,175,0],78,81,58,"slate");
      rod([350,133,0],[350,110,0],19,"brass");
      k.ball([350,86,0],bulb?24:29,"glass",32,24);
      k.ball([350,87,0],9,lit?"sun":"steel");
      if(lit)for(const sign of [-1,1])
        rod([350+33*sign,68,0],[350+43*sign,62,0],1.55,"sun");
      knob(k,350,175,34,21,(j-10)*.24,"brass");
      k.ball([373,143,30],4,ready?"glow":"laser");
      k.path([[85,98,-21],[85,93,-47],[350,93,-47],[350,145,-29]],1.8,"rubber");
      k.slide("救助用フック",[219,Y-10,33],"hook",[[219,56,33,112,75],[219,192,33,112,203]]);
      k.slide("照明タイマー",[350+18*sin((j-10)*.24),175-18*cos((j-10)*.24),46],"lamp",dial(350,175,46,18,-2.4,2.4,t=>[235+208*t,84]));
      mark("照明ランプ"+" "+(bulb?40:20)+"%",[350,86,23],"bulb");
      mark("電池",[102,148,9]);
      return;
    }
    k.baseplate(234,211,408,152);
    box([87,151,0],69,116,66,"dark");
    for(const s of [-1,1]){
      rod([87+s*19,94,0],[87+s*19,84,0],7,s>0?"red":"steel");
      k.path([[87+s*19,84,0],[87+s*19,66,0],[178,66,s*13],[186,115,s*13]],2,s>0?"red":"rubber");
    }
    box([186,150,0],61,112,51,"slate");
    rod([186,111,26],[186,189,26],4,"dark");box([186,111+.78*m,33],39,13,13,"brass");
    for(const i of [0,1]){
      const x=269+i*108;
      k.path([[215,137+24*i,0],[x,137+24*i,0],[x,185,0]],2.7,i?"blue":"red");
      box([x,198,0],80,21,74,"dark");
    }
    rod([269,149,-17],[269,149,24],26,"copper");
    box([269,178,0],34,21,22,"steel");disc(k,269,149,26,9,16,"brass");
    for(let i=0;i<3;i++){
      const t=turn*i/3+m*.04;
      rod([269,149,33],[269+31*cos(t),149+31*sin(t),33],7,"mint",4);
    }
    k.arrow([269,105,0],[269,105-.66*m,0],2.1,"glow");
    rod([377,187,0],[377,165,0],18,"brass");
    k.ball([377,138,0],j?22:26,"glass",32,23);
    k.coil([370,143,0],[384,143,0],4,5,1.1,m<100?"sun":"steel");
    const light=(100-m)*(.2+.2*j);
    for(let i=-2;i<=2;i++){
      const a=i*.65,p=r=>[377+r*sin(a),138-r*cos(a),0];
      rod(p(34),p(34+.86*light),1.3,"sun");
    }
    const warm=100-.8*m-light;
    for(let i=0;i<6;i++)box([57+12*i,199,55],8,16,20,warm>40?"red":"slate");
    mark("電池",[87,114,19]);
    k.slide("エネルギー分配レバー",[186,111+.78*m,36],"split",[[186,111,36,154,46],[186,189,36,154,194]]);
    mark("照明ランプ",[377,139,19],"bulb");
    mark("出力モーター",[269,149,32]);
  });

  solid("simple-machine-efficiency",(k,[oil,n,theta=0])=>{
    const {box,rod,mark}=k;
    k.view(40,13,[232,133,0],397);
    const y=199-34*100*n*(.6+.3*oil)/120;
    box([192,222,0],242,15,143,"slate");
    rod([169,214,0],[169,97,0],61,"glass");
    for(const j of [97,209])k.hoop([169,j,0],61,5,"wood",[0,1,0]);
    rod([169,215,0],[169,204,0],54,"water");
    for(const x of [97,239])rod([x,216,0],[x,40,0],5,"wood");
    rod([85,41,0],[254,41,0],4,"chrome");
    rod([244,41,0],[259,41,0],13,"mint");rod([279,41,0],[293,41,0],13,"blue");
    k.path([[259,41,0],[264,41,0],[264,62,0],[274,62,0],[274,41,0],[279,41,0]],1.7,"copper");
    rod([286,49,0],[286,218,0],4,"steel");
    rod([130,41,0],[211,41,0],17,"wood");
    k.coil([135,41,0],[193,41,0],18,8,1.7,"brass");
    rod([168,42,17],[168,y-13,17],1.45,"dark");
    for(const d of [-1,1])rod([168,y-13,17],[168+20*d,y,0],1.4,"steel");
    rod([168,y,0],[168,y+18,0],22,"blue",17);
    k.hoop([168,y,0],22,1.6,"steel",[0,1,0]);
    k.hoop([239,41,0],8,3.1,oil?"mint":"copper",[1,0,0]);
    const crank=v=>[294,41+36*sin(v),-36*cos(v)];
    const grip=crank(theta);
    rod([294,41,0],grip,3,"steel");rod(grip,[334,grip[1],grip[2]],6,"brass");
    if(k.final){
      box([356,174,0],62,77,46,"slate");
      knob(k,356,163,23,20,.86*(n-2.5));
      k.ball([356,196,24],5,oil?"glow":"rubber");
      if(oil&&n)k.hoop([169,199-17*n,0],26,1.4,"haze",[0,1,0]);
      k.slide("手回し発電ハンドル",grip,"charge",seq(48,t=>[...crank(turn*t),338+47*cos(turn*t),79+47*sin(turn*t)]));
      mark("注油する軸受",[239,41,0],"oil");
      k.slide("自動巻き上げ回数",[356+18*sin(.86*(n-2.5)),163-18*cos(.86*(n-2.5)),35],"turns",dial(356,163,35,18,-2.15,2.15,t=>[220+200*t,183]));
    }else k.slide("手回しハンドル",grip,"wind",seq(48,u=>[...crank(theta+turn*u),338+67*cos(turn*u),111+67*sin(turn*u)]));
    mark("つるべ",[169,y,14]);
  });

  solid("hydroelectric-power",(k,[a,b,t])=>{
    const {box,rod,mark}=k;
    k.view(-13,17,[234,126,0],470);
    k.baseplate(234,221,431,154);
    const used=t*a+(200-t)*b,am=min(300,t*a),pm=min(300,used)-am;
    // The vertical window is a volume ledger. The head is measured from
    // the common upper water level to each separate tailwater surface.
    box([83,133,-15],109,171,57,"slate");
    box([83,88,16],91,87,13,"dark");
    const band=(v,amount,mat)=>box([83,127-(v+amount/2)*.26,26],82,amount*.26,7,mat);
    band(0,am,"mint");band(am,pm,"blue");band(am+pm,300-am-pm,"brass");
    for(let j=0;j<=12;j++)box([47,127-6.5*j,32],j%2?7:14,1.2,2,"dark");
    if(k.final)box([83,55.5,33],90,1.9,3,"sun");
    if(used>300)for(let j=0;j<6;j++)box([52+13*j,49,33],6,5,5,"laser");
    box([220,57,-46],366,25,36,"glass");
    box([220,59,-46],362,20,33,"water");
    box([220,49,-46],364,2,34,"blue");
    for(const x of [157,299,394]){
      box([x,144,-62],8,151,9,"steel");
      box([x,219,-62],24,5,22,"slate");
    }
    for(const [i,q] of [a,b].entries()){
      const color=i?"blue":"mint",gate=i?310:171,h=i&&k.final?8:10;
      const x=gate+54,tail=49+14*h,y=tail-43,level=91-18*q;
      // Vertical gate slides. The two penstocks end at separate runner
      // housings, so the evening tailrace can rise independently.
      const pipe=[[gate,58,-46],[gate,58,-10],[gate,87,-10],[x-30,y,-10],[x,y,-10]];
      k.path(pipe,11,"glass");
      if(q)k.path(pipe,2+2.1*q,color);
      for(const d of [-1,1])rod([gate+15*d,32,0],[gate+15*d,97,0],2.6,"chrome");
      box([gate,96,0],37,6,17,"steel");
      box([gate,32,0],37,6,17,"steel");
      box([gate,level,7],31,8,16,"brass");
      rod([gate,level,9],[gate,level,23],5,color);
      for(let j=0;j<=12;j++)box([gate+18,91-4.5*j,7],j%4?5:10,1.2,2,"chalk");
      k.slide(i?"夜間ゲート":"朝のゲート",[gate,level,23],i?"pm":"am",
        [[gate,91,23,178,100+85*i],[gate,37,23,448,100+85*i]]);
      box([x,(tail+225)/2,-7],105,221-tail,92,"slate");
      box([x,tail+4,-7],100,9,90,"blue");
      box([x,tail,-7],97,3,90,"water");
      for(const d of [-1,1])box([x+51*d,tail+1,-7],6,10,91,"steel");
      if(q)rod([x,y+23,0],[x,tail,0],3+2*q,"water");
      disc(k,x,y,0,34,22,"dark");k.hoop([x,y,13],32,2.4,"chrome");
      for(let j=0;j<8;j++){
        const a=turn*j/8+.43*q;
        rod([x+7*cos(a),y+7*sin(a),14],[x+27*cos(a+.3),y+27*sin(a+.3),14],3,color,5);
      }
      disc(k,x,y,2,7,39,"brass");
      // Each meter follows electrical power, including the head change.
      box([x+48,132,2],15,86,16,"dark");
      const power=.8*9.8*h*q;
      if(power)box([x+48,170-power/6,11],9,power/3,3,color);
      if(k.final)box([x+48,170-(i?130:78)/3,13],18,2,2,"sun");
    }
    const angle=(t-100)*PI/90;
    knob(k,83,175,21,31,angle,"steel");
    for(let j=-5;j<=5;j++)rod([83+34*sin(j*PI/9),175-34*cos(j*PI/9),28],
      [83+38*sin(j*PI/9),175-38*cos(j*PI/9),28],1,"chrome");
    const point=r=>[83+24*sin(r),175-24*cos(r),37];
    k.ball(point(angle),5.5,"hot");
    k.slide("運転時間の切替つまみ",point(angle),"shift",seq(40,u=>[...point((u-.5)*10*PI/9),212+160*u,33]));
    mark("水車",[364,(k.final?161:189)-43,22]);
  });

  solid("wind-turbine",(k,[a,r,log=0])=>{
    const {box,rod,mark}=k;
    k.view(31,30,[231,129,0],406);
    box([250,222,0],338,9,177,"slate");
    const x=279,F=[-cos(rad(a)),0,-sin(rad(a))],R=21*r;
    const p=(d,u=0,v=0)=>[x+d*F[0]-u*F[2],101+v,d*F[2]+u*F[0]];
    rod([x,217,0],p(0),13,"ceramic",6);
    rod(p(-33),p(21),13,"steel",10);
    rod(p(20),p(38),13,"ceramic",3);
    for(let i=0;i<3;i++){
      const t=turn*i/3+.33;
      const blade=(v,w=0)=>p(23,v*sin(t)+w*cos(t),-v*cos(t)+w*sin(t));
      rod(blade(6),blade(.37*R),3.1,"ceramic",6);
      rod(blade(.37*R),blade(.91*R),6,"ceramic",2.8);
      rod(blade(.91*R),blade(R),2.8,"red",2.2);
      if(!i&&!k.final)k.slide("ブレード先端",blade(R),"blade",[1,4].map(r=>[...blade(21*r),360,120-20*r]));
    }
    k.slide("風車の向き",p(38),"nose",seq(32,t=>{
      const a=rad(-80+160*t);
      return [x-38*cos(a),101,-38*sin(a),150-80*cos(a),120-80*sin(a)];
    }));
    for(const [i,w] of (k.final?[10,50]:[0]).entries()){
      const X=cos(rad(w)),Z=sin(rad(w)),z=i?-47:43,y=i?72:134;
      const lit=k.final?log&(1<<i):true;
      rod([109,217,z],[109,y,z],2.7,"steel");rod([109,y,z],[109+22*X,y,z+22*Z],6,"blue");
      k.hoop([109+22*X,y,z+22*Z],14,2,"steel",[X,0,Z]);
      k.arrow([109+22*X,y,z+22*Z],[109+109*X,y,z+109*Z],2,lit?"ray":"haze");
      if(k.final){
        const z=i?77:59,V=8*max(0,cos(rad(a-w))),P=.24*PI*r*r*V**3/1000;
        rod([199,214,z],[356.5,214,z],3.3,"dark");
        if(lit&&P>0)rod([199,214,z],[199+45*P,214,z],3.6,i?"mint":"ray");
        box([325,214,z],3,11,11,"sun");
      }
      if(k.final)mark(i?"第 2 の風":"第 1 の風",[109,y,z],"gust"+i);
    }
  });


  solid("loop-track",(k,[h,r,read])=>{
    const {rod,box,mark}=k,R=60*r,Y=209-60*h;
    k.view(22,17,[232,131,0],453);
    k.baseplate(229,225,425,122);
    const arc=(a,z)=>[319+R*sin(a),209-R+R*cos(a),z];
    for(const z of [-13,13]){
      k.path(seq(42,t=>[56+t*263,Y+(209-Y)*(1-cos(PI*t))/2,z]),3,"steel");
      k.hoop([319,209-R,z],R,3.4,"blue");
      rod([56,Y,z],[56,224,z],4,"slate");
      rod([187,(Y+209)/2,z],[187,224,z],3,"steel");
      rod([319,209,z],[319,225,z],5,"dark");
    }
    for(let j=0;j<24;j++)rod(arc(turn*j/24,-13),arc(turn*j/24,13),1.7,"steel");
    for(let j=0;j<7;j++){
      const load=2*h/r-2+3*cos(PI*j/6),color=load>=-1e-8&&(!k.final||load<=6+1e-8)?"glow":"laser";
      const lit=k.final?j<=read:read===2&&j===6||read===1&&j===3;
      k.ball(arc(PI*j/6,17),4,lit?color:"dark");
    }
    box([57,Y-11,0],28,16,32,"hot");
    k.slide("出発台",[57,Y-11,0],"height",[[57,18,0,53,29],[57,138,0,53,149]]);
    if(k.final){
      const t=read*PI/6,p=arc(t,21);
      disc(k,...p,8,10,"brass");
      const N=2*h/r-2+3*cos(t);
      if(N>1e-8)k.arrow(p,[p[0]-6*N*sin(t),p[1]-6*N*cos(t),21],1.8,N>6?"laser":"glow");
      if(read)mark("レールの圧力センサー",p);
      k.slide("圧力測定の始点",arc(0,21),"scan",seq(36,u=>{
        const point=arc(PI*u,21);
        return [...point,point[0],point[1]];
      }));
    }else{
      k.slide("半径調整輪",arc(PI/2,0),"radius",[[349,179,0,349,179],[403,125,0,403,125]]);mark("頂点の力計",arc(PI,18),"top");
      mark("側面の力計",arc(PI/2,18),"side");
    }
  });

  solid("circular",(k,[a,b,c,d,reverse])=>{
    const {rod,box,mark}=k;
    k.view(10,44,[229,139,0],407);
    k.baseplate(220,193,369,166);
    rod([175,192,0],[175,141,0],23,"steel");
    rod([175,145,0],[175,137,0],89,"slate");
    k.hoop([175,136,0],72,1.35,"steel",[0,1,0]);
    const first=[247,124,0],second=[175,124,-72];
    rod([175,136,0],first,2,"brass");rod([175,136,0],second,2,"haze");
    for(let j=0;j<=8;j++)k.ball([175+72*cos(j*PI/16),124,-72*sin(j*PI/16)],j%8?3:9,j%8?"haze":j?"mint":"hot");
    const [u,v,r,s]=k.final?k.prior[0]:[a,b,c,d];
    k.arrow(first,[247+10*r,124,10*s],2.2,"sun");
    k.arrow(second,[175+10*u,124,-72+10*v],2.2,"glow");
    if(k.final){
      const start=[346,121,29],tip=[346+18*r,121,29+18*s];
      rod([346,191,29],[346,135,29],3,"steel");
      box([346,131,29],144,5,144,"glass");
      for(let j=0;j<=8;j++){
        rod([274+j*18,128,-43],[274+j*18,128,101],.68,"steel");
        rod([274,128,-43+j*18],[418,128,-43+j*18],.68,"steel");
      }
      k.arrow(start,tip,2.2,"sun");k.arrow(start,[346+18*u,121,29+18*v],2.2,"glow");
      const end=[tip[0]+18*a,121,tip[2]+18*b];
      k.arrow(tip,end,2.2,"blue");
      k.pad("速度差の矢印",end,"difference",plane((u,v)=>[274+144*u,121,-43+144*v],(u,v)=>[210+208*u,18+208*v]));
      mark("初速度",first);mark("終速度",second);
    }else{
      box([339,161,0],72,56,69,"dark");knob(k,339,161,35,16,reverse?1:-1,"brass");
      mark("回転方向スイッチ",[339,161,47],"reverse");
      k.pad("右端のストロボ像",[247+10*r,124,10*s],"atRight",plane((u,v)=>[207+80*u,124,-40+80*v],(u,v)=>[250+64*u,103+64*v]));
      k.pad("上端のストロボ像",[175+10*u,124,-72+10*v],"atTop",plane((u,v)=>[135+80*u,124,-112+80*v],(u,v)=>[178+64*u,31+64*v]));
    }
  });

  solid("centripetal",(k,[r,n,a=0,b=3.5])=>{
    const {rod,box,mark}=k;
    k.view(27,k.final?38:17,[229,136,0],351);
    k.baseplate(226,224,269,184);
    const X=218+126*r,Y=76+126*(1-r);
    rod([218,87,0],[218,78,0],108,"glass");
    for(const x of [132,304])for(const z of [-48,48])rod([x,222,z],[x,85,z],3.2,"steel");
    k.hoop([218,77,0],8,2,"brass",[0,1,0]);
    k.hoop([218,76,0],126*r,1.3,"mint",[0,1,0]);
    k.path([[X,72,0],[218,75,0],[218,Y,0]],1.45,"dark");
    k.ball([X,69,0],9,"hot");
    rod([218,Y,0],[218,Y+25,0],2,"steel");
    rod([218,Y+23,0],[218,Y+27,0],17,"slate");
    for(let i=0;i<n;i++)k.hoop([218,Y+21-3*i,0],10,1.8,"brass",[0,1,0]);
    rod([139,139,-11],[298,139,-11],1.1,"sun");
    k.arrow([X,68,0],[X+21*a,68,-21*b],2,"ray");
    const drift=n*.98-.2*b*b/r;
    if(k.final){
      const path=kit.studio.mechanics.hanger(r,n,a,b);
      for(const [x,z] of path)k.ball([218+126*x,69,126*z],3.8,"mint");
      k.hoop([218,76+126*(1-path.at(-1)[2])+23,0],17,1.4,"brass",[0,1,0]);
      if(abs(a)>.001)k.arrow([184,Y+10,0],[184,Y+10-13*a,0],2,"ray");
    }
    if(abs(drift)>.005)k.arrow([251,Y+10,0],[251,Y+10+clip(drift*7,-42,42),0],2,drift>0?"hot":"mint");
    if(k.final)k.pad("初速度の向き",[X+21*a,68,-21*b],"tangent",plane(
      (u,v)=>[X-63+126*u,68,-73.5+147*v],(u,v)=>[136+180*u,15+210*v]));
    else k.slide("回転する球",[X,69,0],"ball",[[243.2,69,0,242,53],[318.8,69,0,338,53]]);
    mark("座金のつり台",[218,Y+20,0],k.final?undefined:"rack");
    mark("ひもの通し穴",[218,75,0]);
  });

  solid("angular-momentum",(k,[r,index,f,at])=>{
    const {box,rod,mark}=k;
    k.view(-22,34,[229,139,0],427);
    box([231,145,0],416,18,214,"slate");box([231,134,0],414,4,212,"glass");
    for(const x of [63,401])for(const z of [-74,74])rod([x,151,z],[x,198,z],7,"steel");
    const t=index*PI/4,p=[275+40*r*cos(t),124,-40*r*sin(t)];
    const dx=-160*sin(t)/r,dz=-160*cos(t)/r;
    const q=max(1,dx/(431-p[0]),dx/(30-p[0]),dz/(99-p[2]),dz/(-99-p[2]));
    const end=[p[0]+dx/q,124,p[2]+dz/q];
    k.hoop([275,131,0],40*r,1.4,"steel",[0,1,0]);
    k.hoop([115,131,-40],13,2,"sun",[0,1,0]);
    rod([275,134,0],[275,122,0],8,"brass");rod([275,123,0],p,1.3,"mint");
    k.ball(p,8,f?"haze":"mint");
    if(k.final){
      const old=k.prior[0][0];
      rod([275,124,-40*old],[275-160/old,124,-40*old],1.2,"haze");
    }
    k.arrow(p,f?end:[p[0]+.22*dx,124,p[2]+.22*dz],1.7,f?"sun":"ray");
    if(f)k.ball(end,8,"hot");
    disc(k,275,181,0,23,21,"copper");rod([275,146,0],[275,166,0],2,"steel");
    rod([275,181,0],[275,181,95],3,"chrome");
    knob(k,275,181,95,15,(r-1.5)*4);
    k.slide("巻き取り軸",[275+13*sin((r-1.5)*4),181-13*cos((r-1.5)*4),107],k.final?"spool":"rope",dial(275,181,107,13,-2,2,t=>[122+60*t,190]));
    if(k.final){
      const seconds=at??t*r*r/4,span=max(1.2,seconds),point=q=>[402,45+88*q/span,76];
      rod([402,146,76],[402,42,76],4,"slate");
      rod(point(0),point(span),2.2,"chrome");
      box(point(seconds),15,10,16,"brass");
      for(let j=0;j<=12;j++)box([394,45+8.8*j/span,76],7,1,5,"chalk");
      if(t>0)k.path(seq(48,q=>[275+40*r*cos(q*t),129,-40*r*sin(q*t)]),1.9,"mint");
      mark("球を放す位置",p);
      k.slide("解放タイマー",point(seconds),"delay",[0,span].map(s=>[...point(s),442,26+162*s/span]));
    }else k.slide("球を放す位置",p,"azimuth",seq(48,j=>{
      const x=275+40*r*cos(j*turn),z=-40*r*sin(j*turn);
      return [x,124,z,x,120+z];
    }));
    mark("解放ピン",[275,122,0],"launch");
    mark("目標の輪",[115,131,-40]);
  });

  solid("rotation",(k,[a,w,...log])=>{
    const {box,rod,mark}=k;
    k.view(-24,17,[225,125,0],366);
    k.baseplate(225,222,341,109);
    k.stand(181,111,-26,221);
    const p=(angle,r=82,z=13)=>[181+r*cos(angle),113-r*sin(angle),z];
    disc(k,181,113,0,90,16,"slate");k.hoop([181,113,9],84,2.8,"chrome");
    disc(k,181,113,6,12,37,"brass");
    for(let j=0;j<32;j++)rod(p(.2*j,j%5?75:69),p(.2*j),1.2,j%5?"steel":"chalk");
    const brake=(a+1)/2,end=brake+1,t=log[0]??end;
    const theta=k.final?w?t<1?t*t:t<brake?2*t-1:a+1-(end-t)**2:1:a;
    k.arrow(p(0,0,16),p(theta,77,16),2.87,k.final&&w&&t<end?"violet":"glow");
    const target=k.final?4:7;
    rod(p(target,78),p(target,94),3.4,"hot");
    box([343,150,0],73,132,49,"dark");
    if(k.final){
      const at=p(a,90);
      disc(k,...at,11,23,"red");rod(p(a,80),p(a,99),3,"brass");
      if(w)k.path(seq(22,t=>p(a+t,59,15)),2.1,"laser");
      disc(k,343,131,27,19,14,"mint");
      k.ball([343,165,25],6,w?"glow":"rubber");
      if(w){
        const slide=t=>[311+64*t/end,191,31];
        rod(slide(0),slide(end),2.7,"chrome");
        box(slide(t),10,15,8,"violet");
        k.slide("指針の再生目盛り",slide(t),"strobe",[0,end].map(q=>[...slide(q),290+166*q/end,211]));
        for(let j=0;j<=4;j++)k.ball(p(a+2*j/4-(j/4)**2,59,16),2.9,"sun");
      }
      k.slide("ブレーキセンサー",at,"sensor",seq(40,t=>{
        const a=1+4*t;
        return [...p(a,90),156+103*cos(a),119-103*sin(a)];
      }));mark("試運転スイッチ",[343,131,35],"spin");
    }else{
      for(let i=0;i<3;i++){
        const y=113+36*i;
        disc(k,344,y,28,13,9,["mint","ceramic","hot"][i]);
        k.ball([320,y,25],3.4,log.length>i?"glow":"rubber");
        mark(["正のトルク","自由回転","逆向きトルク"][i],[344,y,34],["plus","free","minus"][i]);
      }
      mark("回転軸のリセット",[181,113,19],"again");
    }
  });

  solid("vertical-circle",(k,[r,v,f,upper])=>{
    const {rod,box,mark}=k;
    k.view(19,12,[231,125,0],360);
    k.baseplate(231,222,339,115);
    const R=73*r,x=193,y=112;
    // An offset arm keeps the launch radius legible in front of the stand.
    k.stand(x-96,y,-34,221);rod([x-96,y,-34],[x,y,-34],4,"steel");
    rod([x,y,-34],[x,y,9],5,"chrome");
    disc(k,x,y,2,13,21,"brass");
    k.hoop([x,y,0],R,1.2,"blue");
    rod([x,y,0],[x,y+R,0],1.6,"ceramic");
    k.ball([x,y+R,0],11,"hot");
    k.arrow([x,y+R,-4],[x+12*v,y+R,-4],2.2,"ray");
    const pair=upper!=null,zero=pair?k.prior[0][1]:7;
    const shots=k.final?pair?[v,upper]:[v-.03,v+.03]:[v];
    shots.forEach((V,i)=>{
      const X=k.final?315+44*i:338;
      box([X,151,-14],40,129,43,"slate");
      const base=.5*(V*V/r+9.8),top=base-29.4;
      if(!k.final||f){
        for(const j of [0,1]){
          const value=j?base:top,approved=j?value<=31:value>=1;
          const color=k.final?approved?"glow":"laser":value>=-1e-8?"mint":"red";
          k.ball([X,112+j*32,9],7,color);
        }
        if(top>=-1e-8){
          if(!i||shots[0]*shots[0]/r<49-1e-8){
            rod([x,y,0],[x,y-R,0],1.1,"haze");
            k.ball([x,y-R,0],8,"haze");
          }
        }
      }
      knob(k,X,186,9,12,k.final?(V-zero-.2)*8.6:(V-7)*1.31,i?"blue":"brass");
      if(pair){
        const theta=(V-zero-.2)*8.6;
        k.slide(i?"高速ストッパー":"低速ストッパー",[X+11*sin(theta),186-11*cos(theta),21],i?"upper":"lower",
          dial(X,186,21,11,-1.72,1.72,t=>[42+392*t,i?199:164]));
      }
    });
    if(k.final){
      disc(k,338,72,0,11,16,"mint");
      box([338,83,-14],28,23,38,"slate");
      if(!pair)k.slide("初速調整ダイヤル",[315+11*sin((v-7.23)*8.6),186-11*cos((v-7.23)*8.6),21],"margin",dial(315,186,21,11,-1.978,1.462,t=>[42+392*t,186]));
      mark("二速度試験ボタン",[338,72,8],"test");
    }else{
      for(const length of [.64,.81,1])k.ball([x,y+73*length,2],2.2,"brass");
      k.slide("ひもの端",[x,y+R,0],"knot",[min(.64,r),max(1,r)].map(v=>[x,y+73*v,0,151+84*v,119]));
      k.slide("発射速度の調整",[338+11*sin((v-7)*1.31),186-11*cos((v-7)*1.31),21],"launch",dial(338,186,21,11,-2.62,2.62,t=>[279+160*t,174]));
    }
    mark("回転軸",[x,y,9]);
  });


  solid("banked-curve",(k,[a,b,tested,...lanes])=>{
    const {rod,box,mark}=k;
    k.view(18,28,[236,143,0],409);
    k.baseplate(235,202,362,205);
    // A plan-view track with pitch in the radial direction, not along the road.
    const broad=k.final?k.prior[0][0]:a,tight=k.final?k.prior[0][1]:b;
    for(const [i,r] of [104,52].entries()){
      const X=i?322:166,Z=53-r,bank=rad(i?tight:broad);
      const p=(t,d=0)=>[X+(r+d*cos(bank))*sin(t),141-d*sin(bank),Z+(r+d*cos(bank))*cos(t)];
      const q=t=>(t+(i?0:-1))*PI/2;
      for(let j=0;j<14;j++){
        const t=q((j+.5)/14);
        box(p(t),r*PI/28+1,6,49,"slate",0,t,-bank);
        if(j%2===0){
          const [x,y,z]=p(t);
          box([x,y-4,z],r*PI/42,1,3,"chalk",0,t,-bank);
        }
      }
      for(const d of [-23,23])k.path(seq(22,t=>p(q(t),d)),2.4,d>0?"hot":"steel");
      for(const u of [0,.5,1]){
        const [x,y,z]=p(q(u));
        rod([x,201,z],[x,y+3,z],6,"steel");
      }
      if(k.final&&tested){
        const t=q(.5),[x,y,z]=p(t),P=[x,102,z];
        const err=9.8*Math.tan(bank)-((a/10)**2-(i?4*b:0))/(i?20:40),s=clip(err*7,-39,39);
        rod([x,137,z],P,1.4,"chrome");
        if(abs(err)<.1)k.ball(P,5,"glow");
        else k.arrow(P,[x-s*sin(t),102,z-s*cos(t)],2,i?"sun":"ray");
      }
      if(!k.final)k.slide(i?"急カーブの外側":"緩いカーブの外側",p(q(.5),24),i?"tight":"broad",
        seq(27,u=>{
          const b=rad(5+53*u),t=q(.5),R=r+24*cos(b);
          return [X+R*sin(t),141-24*sin(b),Z+R*cos(t),32+234*i+185*cos(b),192-185*sin(b)];
        }));
    }
    box([244,141,53],156,6,49,"slate");
    for(let i=0;i<7;i++)box([178+21*i,137,53],11,1,3,"chalk");
    const car=k.final?(tested?315:193):185+37*((tested||14)-12);
    box([car,126,53],36,12,20,"mint");box([car,117,53],21,9,18,"smoke");
    for(const x of [car-11,car+11])disc(k,x,133,53,5,25,"rubber");
    if(!k.final){
      k.arrow([car-16,94,53],[car-16+3*(tested||14),94,53],2,"ray");
      k.slide("試走速度",[car,117,62],"pace",[[185,117,62,157,22],[296,117,62,277,22]]);

    }else{
      // Match the planar 60-cell strip including any unpainted gaps.
      for(let j=0;j<60;j++){
        const on=lanes.length&&lanes[0]!==-1?lanes[j<30?0:1]&(1<<(j%30)):j>=60-b;
        if(on)box([167.3+2.6*j,137,70],2.62,2.3,10,"hot");
      }
      rod([244,136,30],[244,136,76],1.5,"brass");
      rod([166,124,82],[322,124,82],1,"steel");
      rod([166,79,82],[166,110,82],4.5,"red");
      rod([166,110,82],[166,124,82],2.3,"hot");
      const speed=tested?sqrt((a/10)**2-4*b):a/10;
      k.arrow([car,95,53],[car+speed*2.4,95,53],2.15,"ray");
      k.pad("制動帯のペン",[166,92,82],"paint",plane((s,t)=>[166+156*s,76+90*t,82],(s,t)=>[58+360*s,96+90*t]));
      const pick=114+(a-160)*2;
      for(const x of [114,234])rod([x,68,-54],[x,199,-54],3,"steel");
      rod([114,68,-54],[234,68,-54],3,"steel");
      box([pick,68,-54],13,19,17,"brass");
      k.slide("速度設定",[pick,68,-48],"entry",[[114,68,-48,140,43],[234,68,-48,440,43]]);
      mark("試走スイッチ",[car,119,62],"drive");
    }
  });

  solid("rotation-dynamics",(k,[m,r=2,s=2,d=0,f=0])=>{
    const {rod,box,mark,hoop}=k;
    // A vertical shaft: gravity exerts no torque about the measured axis.
    k.view(7,49,[227,148,0],k.final?415:335);
    const cx=k.final?174:236;
    k.baseplate(k.final?230:cx,216,k.final?377:286,172);
    rod([cx,215,0],[cx,208,0],67,"dark");
    rod([cx,208,0],[cx,150,0],47,"slate");
    for(let j=0;j<10;j++){
      const a=turn*j/10;
      rod([cx+45*cos(a),205,45*sin(a)],[cx+45*cos(a),157,45*sin(a)],4,"chrome");
    }
    rod([cx,150,0],[cx,118,0],17,"steel");
    rod([cx,132,0],[cx,116,0],104,"dark");
    hoop([cx,117,0],102,4,"brass",[0,1,0]);
    rod([cx,130,0],[cx,93,0],9,"chrome");
    if(k.final){
      const u=m&1?-1:1,v=-u*cos(rad(d)),w=sin(rad(d));
      const X=cx+36*u*r,x=cx+36*v*s,z=36*w*s;
      for(let j=1;j<=5;j++)hoop([cx,116,0],j*18,.9,"steel",[0,1,0]);
      for(const [a,b,c] of [[u,0,"brass"],[v,w,"mint"]]){
        k.beam([cx,111,0],[cx+96*a,111,96*b],9,16,"steel");
        rod([cx,106,0],[cx+96*a,106,96*b],2,c);
        for(let j=3;j<=10;j++)rod([cx+9*j*a,106,j*9*b],[cx+9*j*a,104,j*9*b],2,"rubber");
      }
      rod([X,105,0],[X,85,0],16,"brass");rod([X,85,0],[X,78,0],11,"chrome");
      for(const y of [89,100])hoop([X,y,0],15,1.5,"hot",[0,1,0]);
      rod([x,105,z],[x,89,z],12,"mint");rod([x,89,z],[x,83,z],7,"chrome");
      k.slide("真ちゅうの筒",[X,78,0],"sleeve",[27,90].map(t=>[cx+u*t,78,0,157+u*t,120]));
      k.pad("回転・伸縮アーム",[x,83,z],"arm",plane((a,b)=>[cx-90*u*a,83,-90+180*b],(a,b)=>[157-90*u*a,30+180*b]));
      const pin=371;
      rod([pin,215,-9],[pin,130,-9],11,"slate");
      box([pin,118,-9],70,23,128,"dark");
      rod([pin,106,-29],[pin,101,-29],27,"ceramic");
      const I=1+2*r*r+s*s,theta=4.5*18/I/7-2.25;
      for(let j=0;j<=6;j++){
        const angle=j*.75-2.25;
        rod([pin+20*sin(angle),100,-29-20*cos(angle)],[pin+25*sin(angle),100,-29-25*cos(angle)],1.2,"slate");
      }
      if(f)rod([pin,99,-29],[pin+21*sin(theta),99,-29-21*cos(theta)],1.75,"red");
      rod([pin,105,23],[pin,96,23],12,f?"glow":"hot");
      mark("2 秒間通電",[pin,96,23],"spin");
      k.arrow([cx,76,0],[cx+11*(2*u*r+v*s),76,11*w*s],1.9,"laser");
      return;
    }
    hoop([cx,116,0],40,1.3,"steel",[0,1,0]);
    let X=0,Y=0;
    const holes=[[-2,0],[-1,0],[1,0],[2,0],[0,2],[0,-2]];
    for(const [i,[u,v]] of holes.entries()){
      const x=cx+39*u,z=39*v,on=m&1<<i;
      rod([x,116,z],[x,114,z],12,"rubber");hoop([x,114,z],12,1.4,"steel",[0,1,0]);
      if(on){
        X+=u;Y+=v;
        rod([x,115,z],[x,96,z],11,"brass");rod([x,96,z],[x,92,z],6,"chrome");
        box([x,91,z],8,1,1.6,"dark");
      }
      const names=["左の外穴","左の内穴","右の内穴","右の外穴","下端の穴","上端の穴"];
      mark(names[i],[x,on?92:114,z],["outerL","innerL","innerR","outerR","base","top"][i]);
    }
    k.arrow([cx,86,0],[cx+14*X,86,14*Y],1.9,"laser");
  });

  solid("cavendish-balance",(k,[d,mask,v,w=9])=>{
    const {box,rod,mark}=k;
    k.view(-14,26,[237,128,0],388);
    k.baseplate(236,210,354,202);
    // Torsion angle is optically amplified on the scale, never inferred
    // from the apparent separation of the source masses in perspective.
    for(const x of [92,380])k.stand(x,34,-48,209);
    rod([92,34,-48],[380,34,-48],4,"steel");
    rod([236,34,-48],[236,34,0],5,"chrome");
    rod([236,34,0],[236,133,0],.84,"copper");
    const theta=d*7e-6;
    box([236,107,0],19,24,3.6,"chrome",0,theta);
    const p=j=>[236+89*j*cos(theta),133,89*j*sin(theta)];
    rod(p(-1),p(1),2.25,"steel");
    for(const j of [-1,1]){
      const X=236+89*j,Z=54*j*d;
      k.ball(p(j),10,"brass");
      k.ball([X,133,Z],29,"slate");
      rod([X,160,Z],[X,183,Z],5,"chrome");
      rod([X,183,Z],[236,183,0],5,"dark");
    }
    rod([236,210,0],[236,176,0],18,"steel");
    scale(k,104,368,189,85,24,4);
    const point=[236+11*(2+d*7),185,85];
    k.path([[86,153,79],[236,107,0],point],1.1,"laser");
    box([86,154,80],19,23,18,"dark");rod([86,163,80],[86,209,80],3,"steel");
    for(const [i,value] of [9,-5].entries())if(mask&1<<i){
      const x=236+11*value,m=i?"blue":"glow";
      k.ball([x,184,85],3.6,m);
      box([x,191,94],9,9,3,m);
    }
    if(k.final&&k.prior.length){
      const x=236+11*v,r=w*11/3;
      const rise=v=>[404,187-3.4*v,75];
      rod(rise(3),rise(36),2.4,"steel");box(rise(w),16,8,12,"violet");
      for(let j=1;j<=12;j++)box([396,187-10.2*j,75],7,1,4,"ceramic");
      k.slide("スリット半幅の調節器",rise(w),"slot",[3,36].map(t=>[...rise(t),452,170-4*t]));
      rod([max(30,x-r),168,98],[min(430,x+r),168,98],1.4,"chrome");
      rod([x,168,98],[x,188,98],1.6,"brass");
      for(const j of [-1,1]){
        const X=clip(x+j*r,30,430),c=j>0?"mint":"blue";
        rod([X,168,98],[X,180,98],1.2,c);
        k.hoop([X,186,98],6,1.5,c);
      }
    }
    box([236+11*v,183,92],7,13,8,"hot");
    mark("引力を及ぼす大球",[325,133,54*d],"flip");
    mark("ねじりばかりの鏡",[236,107,0]);
    mark("光点の読み",point,"log");k.slide("微小角カーソル",[236+11*v,183,92],k.final?"tare":"zero",[[104,183,92,78,188],[368,183,92,402,188]]);
  });

  solid("kepler-orbits",(k,[p,q,deg=90,pencil=90])=>{
    const {rod,ball,mark}=k;
    k.view(-18,29,[239,122,0],331);
    const a=(p+q)/2,b=sqrt(p*q),sun=k.final?240+19*(p-4):173;
    const center=sun+19*(q-p)/2;
    const point=t=>[center-19*a*cos(t),123+9*b*sin(t),16.73*b*sin(t)];
    k.path(seq(120,t=>point(turn*t)),.8,"blue");
    for(let j=0;j<24;j++){
      const mean=j*turn/24,e=(q-p)/(p+q);
      let E=mean;
      for(let i=0;i<8;i++)E-=(E-e*sin(E)-mean)/(1-e*cos(E));
      if(j%12)ball(point(E),1.8,"chalk");
      if(j===6)mark("等時間間隔の点",point(E));
    }
    const origin=[sun,123,0],near=point(0),far=point(PI);
    ball(origin,8.6,"sun");k.hoop(origin,10,1,"hot",[0,16.73,-9]);
    rod(near,far,1,"steel");
    for(const [i,P] of [near,far].entries()){
      ball(P,6,i?"mint":"ceramic");
      if(k.final){
        const v=i?-29*sqrt(p/q):29*sqrt(q/p);
        k.arrow(P,[P[0],123+.474*v,.88*v],1.8,i?"glow":"hot");
      }else k.slide(i?"遠日点":"近日点",P,i?"apo":"peri",
        (i?[3.5,8]:[-3,-1]).map(v=>[173+19*v,123,0,156+22*v,120]));
    }
    if(k.final){
      for(const [start,span,c] of [[0,PI/2,"hot"],[PI,rad(deg),"mint"]]){
        const end=point(start+span);
        k.path(seq(40,t=>point(start+t*span)),1.25,c);
        for(let i=1;i<=8;i++)rod(origin,point(start+i*span/9),.38,c);
        rod(origin,end,1.45,c);ball(end,4,c);
      }
      mark("近日点側の終点",point(PI/2));
      k.slide("太陽の焦点",origin,"focus",[[183,123,0,157,120],[240,123,0,232,120]]);
      k.slide("遠日シャッター",point(PI+rad(deg)),"shutter",seq(44,t=>{
        const angle=rad(12+132*t);
        return [...point(PI+angle),232+100*cos(angle),120-25*b*sin(angle)];
      }));
      const [p0,q0]=k.prior[0];
      if(p!==p0){
        const old=sqrt(p0*q0);
        k.path(seq(64,t=>[240-76*cos(turn*t),123+9*old*sin(turn*t),16.73*old*sin(turn*t)]),.8,"haze");
        k.ball([240+19*(p0-4),123,0],3,"chalk");
      }
    }else{
      mark("太陽の焦点",origin);
      if(k.tools.has("string")){
        const c=(q-p)/2,other=[173+38*c,123,0],tip=point(PI+rad(pencil));
        rod(origin,tip,1.4,"brass");rod(tip,other,1.4,"mint");
        ball(other,5,"violet");ball(tip,5,"sun");
        k.slide("第 2 焦点のピン",other,"tack",[.5,min(3,Math.floor(2*(a-1))/2)].map(v=>[173+38*v,123,0,156+44*v,120]));
        k.pad("楕円の糸を張る",tip,"string",plane(
          (u,v)=>[center+19*(7*u-3.5),123-40.5*(1-v),-16.73*4.5*(1-v)],
          (u,v)=>[156+22*(c+7*u-3.5),120-99*(1-v)]));

      }
    }
  });

  solid("satellite-orbit",(k,[p,q,coast])=>{
    const {box,rod,mark}=k;
    const {start:r,far:R,a,opposite}=kit.studio.mechanics.flight(k,p,q);
    k.view(15,24,[250,124,0],k.final&&coast?378:361);
    const O=[224,123,0],P=(x,y)=>[224+x*.006,123-y*.0048,-y*.0036],normal=[0,-3,4];
    k.ball(O,34,"blue");
    k.hoop(O,34.3,.89,"ray",[0,1,0]);
    for(let i=0;i<4;i++)k.hoop(O,34,.58,"steel",[cos(i*PI/4),0,sin(i*PI/4)]);
    k.hoop(O,r*.006,1.3,"blue",normal);k.hoop(O,k.final?84:72.6,1.4,"steel",normal);
    k.path(seq(110,t=>P((R-r)/2+a*cos(turn*t),sqrt(R*r)*sin(turn*t))),1.2,"hot");
    if(coast){
      k.path(seq(112,t=>P((R-opposite)/2+(R+opposite)/2*cos(turn*t),sqrt(R*opposite)*sin(turn*t))),1.5,"mint");
      k.ball(P(-opposite,0),3.4,"glow");
    }
    const at=P(coast?R:-r,0);
    box(at,12,13,16,"brass");
    for(const s of [-1,1]){
      const z=at[2]+s*19;
      box([at[0],at[1],z],14,2.6,21,"blue");
      for(let i=0;i<3;i++)box([at[0],at[1]-1.5,z-7+7*i],14,1,1,"ceramic");
    }
    const delta=coast?q:p,scale=(k.final?122:35)*delta*(coast?-1:1);
    k.arrow(at,[at[0],at[1]-.8*scale,-.6*scale],2.2,"glow");
    const thrust=(far,v)=>{
      const length=(k.final?122:35)*v*(far?-1:1);
      return P(far?R:-r,length/.006);
    };
    const steps=far=>(k.final?[.1,.4]:[.6,1.2]).map((v,i)=>[...thrust(far,v),248+180*i,far?175:85]);
    if(coast)k.arrow(P(-r,0),thrust(false,p),1.4,"haze");
    k.slide("近地点の噴射",thrust(false,p),"kick",steps(false));
    if(coast)k.slide("遠地点の噴射",thrust(true,q),"round",steps(true));
    else mark("予定遠地点",P(R,0));
    mark("人工衛星",at,coast?undefined:"coast");
    if(k.final&&coast){
      const mid=224+220*p/(p+q);
      box([334,211,88],230,17,19,"slate");
      box([(224+mid)/2,205,98],mid-224,5,4,"hot");
      box([(444+mid)/2,205,98],444-mid,5,4,"glow");
      rod([224,202,105],[444,202,105],1.5,"steel");
      box([mid,202,105],9,19,11,"brass");
      const units=Math.round(200*(p+q)),limits=[max(20,units-80),min(80,units-20)].map(j=>224+220*j/units);
      for(const x of limits)box([x,202,105],3,11,7,"ceramic");
      if(k.tools.has("splitBurn"))k.slide("加速配分器",[mid,202,105],"splitBurn",
        limits.map(x=>[x,202,105,x,121]));
    }
  });

  solid("conical-pendulum",(k,[l,w,d=0])=>{
    const {box,rod,mark}=k;
    const H=min(l,9.8/w**2),r=sqrt(max(0,l*l-H*H)),y=48+86*d,Y=y+86*H;
    const anchor=[240,y,0],seat=[240+86*r,Y,0];
    k.view(17,27,[237,126,0],377);
    k.baseplate(236,217,346,157);
    for(const x of [95,385]){
      k.stand(x,23,-24,216);
      rod([x,85,-24],[x+(x===95?42:-42),23,-24],3,"slate");
    }
    rod([95,23,-24],[385,23,-24],5,"steel");rod([240,23,-24],[240,23,0],5,"steel");
    rod([240,22,0],anchor,5,"chrome");
    rod([240,y-17,0],anchor,16,"dark");
    rod([240,y-6,0],anchor,24,"brass");rod(anchor,[240,y+5,0],8,"brass");
    const spin=t=>[240+37*cos(t),y-9,37*sin(t)];
    k.path(seq(24,t=>spin(.5+3.2*t)),1.75,"ray");k.arrow(spin(3.7),spin(4.03),2,"ray");
    if(k.final)k.hoop([240,48+86*.8,0],86*sqrt(.8),1.1,"haze",[0,1,0]);
    k.hoop([240,48+86*.8,0],51.6,2.8,"sun",[0,1,0]);
    if(r>0)k.hoop([240,Y,0],86*r,1.6,"ray",[0,1,0]);
    rod(anchor,seat,1.85,"chalk");
    box(seat,26,7,27,"mint");box([seat[0]+10,Y-8,0],6,19,27,"mint");
    for(const z of [-12,12])box([seat[0],Y-5,z],23,10,3,"slate");
    k.ball([seat[0]-3,Y-9,0],6,"brass");
    // Motor setting is independent of whether the cable has swung out.
    for(let j=0;j<6;j++)box([227.5+5*j,y-12,16],3.8,7,2,w===2.5+.5*j?"glow":"slate");
    if(k.final)k.slide("支点",anchor,"anchor",[-.18,.35].map(d=>[240,48+86*d,0,172,44+140*d]));
    else mark("支点",anchor,"motor");
    const heights=k.final?seq(50,u=>.7+.5*u):seq(35,u=>.6+.7*u);
    k.slide("つり椅子",seat,k.final?"seat":"length",heights.map(L=>{
      const drop=min(L,9.8/w**2),x=240+86*sqrt(max(0,L*L-drop*drop));
      return [x,y+86*drop,0,k.final?172+140*(x-240)/86:384,k.final?44+140*(d+drop):150+160*(L-1)];
    }));
    mark("目標の輪",[240,48+86*.8,51.6]);
  });
})(window.ProbeLab);
