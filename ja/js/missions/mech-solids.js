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

  // Single-stroke figures on the instrument face, in the same units as
  // the corresponding studio reading. A dash denotes an empty sample.
  const strokes={
      "0":"02860","1":"17","2":"025368","3":"0286 35","4":"035 28","5":"203586","6":"206853",
      "7":"028","8":"02860 35","9":"682035","−":"35","-":"35","+":"35 17","×":"08 26",
      "Q":"02860 48","M":"60428","Δ":"1681","v":"375","L":"068","J":"2863","N":"6082","/":"62","m":"6358 47","c":"5368","k":"06 238","r":"635","d":"28635","P":"60253","a":"028635","W":"06482","s":"203586","A":"6028 35","V":"072"
  };
  function engrave(k,x,y,z,label,s=1,c="glow"){
    const chars=[...String(label)],width=d=>d==="."?3:d==="·"?4:8;
    let X=x-(chars.reduce((a,d)=>a+width(d),0)-3)*s/2;
    for(const d of chars){
      if(d===".")k.box([X,y+4*s,z],1.87*s,1.87*s,1.12*s,c);
      else if(d==="·")k.box([X+.5*s,y,z],1.92*s,1.92*s,1.12*s,c);
      else for(const line of strokes[d].split(" ")){
        const at=n=>[X+(n%3)*2.5*s,y+4*s+(Math.floor(n/3)-2)*(d==="s"||d==="a"||d==="k"&&line==="238"?2.65:4)*s,z];
        const points=[];
        for(const n of line){
          const p=at(n),q=points.at(-1);
          if(q&&line.length>2)points.push([(p[0]+q[0])/2,(p[1]+q[1])/2,z]);
          points.push(p);
        }
        k.path(points,.79*s,c);
      }
      X+=width(d)*s;
    }
  }

  solid("uniform-accel",(k,[mid,end,t,a=0,b=0,count=0,gate])=>{
    const {box,rod,mark}=k;
    k.view(-14,18,[240,108,0],462);
    // A linear motor carriage, optical pickup and a four-channel strip recorder.
    k.baseplate(240,212,452,152);
    runway(k,30,450,191,32);
    const speeds=k.final?[0,a,mid,b,end]:[0,mid/2,mid,(mid+end)/2,end];
    const stop=k.final?count:t,d=[0];
    for(let i=1;i<=stop;i++)d.push(d[i-1]+(speeds[i-1]+speeds[i])/2);
    const capture=k.final&&gate!=null?min(stop,k.prior[0][2]):stop;
    const x=50+10*d[capture];
    trolley(k,x,191,32,"mint",50);
    box([x,154,32],20,21,17,"dark");
    k.ball([x,142,32],5,"glow");
    // Each light is a measured position. The separate scale is
    // fixed to the track even while the recording head moves.
    box([225,201,55],359,13,6,"dark");
    for(let j=0;j<=7;j++)box([50+50*j,204,59],1.7,6,1,"chalk");
    for(const s of d)box([50+10*s,198,59],3,7,4,"glow");
    const linked=k.final&&gate!=null;
    const X=linked?50+10*gate:210;
    fork(k,X,191,32);
    if(linked){
      const [p,q,at]=k.prior[0],before=at<=2?p*at*at/4:2*p+(q-p)/4;
      box([135,207,82],178,14,10,"slate");
      for(let i=1;i<=16;i++)box([50+10*i,202,88],1,i%4?5:9,1,"chalk");
      rod([X,187,55],[X,203,90],2.1,"brass");
      box([X,207,94],17,13,9,"brass");
      const met=stop>=at&&d[at]===gate;
      k.ball([X,163,57],4,met?"glow":"hot");
      box([50+10*before,198,69],4,12,7,"brass");
      if(stop>=at)box([50+10*d[at],198,79],4,12,7,"blue");
      k.slide("計測用光電ゲート",[X,207,99],"fork",[[60,207,99,125,222],[210,207,99,425,222]]);
    }
    // Keep the time axis above the rolling detector at every sample.
    box([236,64,-41],273,158,23,"dark");
    box([236,62,-28],239,125,5,"ceramic");
    for(const X of [115,354])box([X,177,-41],11,70,15,"steel");
    const pt=(i,v)=>[132+52*i,114-10*v,-23];
    for(let i=0;i<=4;i++)rod(pt(i,0),pt(i,10),.6,"steel");
    for(let j=0;j<=10;j+=2)rod(pt(0,j),pt(4,j),.54,"steel");
    for(let i=1;i<=stop;i++){
      const a=pt(i-1,0)[0],b=pt(i,0)[0],p=speeds[i-1],q=speeds[i];
      const vertices=[[a,pt(0,0)[1]]];
      if(p)vertices.push([a,pt(0,p)[1]]);
      if(q)vertices.push([b,pt(0,q)[1]]);
      if(p||q)k.prism([...vertices,[b,pt(0,0)[1]]],-24.9,.9,"haze");
    }
    for(let i=0;i<=4;i++)engrave(k,pt(i,0)[0],131,-27,i+"s",1.12,"chalk");
    engrave(k,358,-6,-27,"m/s",1,"chalk");
    for(let j=0;j<=10;j+=2)engrave(k,361,pt(0,j)[1],-27,j,.92,"chalk");
    if(k.final){
      const [m,e]=k.prior[0];
      k.path([pt(0,0),pt(2,m),pt(4,e)],1.4,"brass");
      if(linked){
        const at=k.prior[0][2];
        rod(pt(at,0),pt(at,10),1,"brass");
      }else box([50+10*m,199,71],4,8,10,"brass");
      if(!linked&&count>=2){
        const lead=50+10*d[2];
        box([lead,199,71],4,8,10,"mint");
        rod([50+10*m,199,71],[lead,199,71],1.5,"chrome");
      }
    }
    const trace=speeds.slice(0,k.final?count+1:5).map((v,i)=>pt(i,v));
    k.path(trace,1.8,"blue");
    for(const p of trace)k.ball(p,3.7,"blue");
    const head=trace[capture];
    rod([117,-11,-23],[117,136,-23],5,"chrome");
    box([117,head[1],-14],13,13,10,"brass");
    rod([117,head[1],-14],[...head.slice(0,2),-14],1.8,"chrome");
    if(!k.final)rod([head[0],head[1],-17],[head[0],pt(0,0)[1],-17],1.2,"hot");
    if(k.final){
      mark("試験台車",[x,144,33]);
      if(!linked)mark("距離確認ゲート",[210,154,47]);
    }else{
      // Each sample key moves both the recorder head and carriage.
      box([313,202,73],169,25,10,"dark");
      for(let i=1;i<=4;i++){
        const X=208+42*i;
        disc(k,X,202,78,9,4,"steel");
        disc(k,X,202,81,8,6,i===t?"mint":"blue");
        engrave(k,X,202,85,i,1.1,"chalk");
        mark(i+" s",[X,202,85],"t"+i);
      }
    }
    if(k.final)k.pad("記録ペン",pt(0,0),linked?"record":"sketch",plane((u,v)=>pt(4*u,10-10*v),(u,v)=>[64+340*u,30+170*v]));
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
      const x=119+236*i,h=i?4.9:19.6,home=201-7.5*h,limit=i?2:4;
      const y=201-7.5*max(0,h-4.9*max(0,v)**2/4),hit=v===limit,past=v>limit;
      for(const d of [-1,1]){
        const X=x+31*d;
        rod([X,219,-8],[X,home-24,-8],3.1,"steel");
        rod([X,220,-8],[X,209,-8],9,"dark");
        rod([X,home-23,-8],[X,home-17,-8],5.8,"brass");
      }
      box([x,home-19,0],87,7,31,"slate");
      // Same graduation on both towers, every metre of displacement
      // from the release point. Strobe stops are on a separate rail.
      box([x+31,(home+201)/2,-3],13,201-home+3,5,"dark");
      for(let j=0;j<=Math.floor(h);j++)
        box([x+29,home+7.5*j,0],j%5?6:10,1.25,1.8,j%5?"steel":"chalk");
      if(v>=0)box([x+25,y,1],14,2.4,3,i?"sun":"mint");
      rod([x,home-22,7],[x,home-10,7],11,"copper");
      rod([x,home-13,7],[x,home-9,7],8,"dark");
      for(const j of [14,17])k.hoop([x,home-j,7],11,1,"brass",[0,1,0]);
      ball([x+21,home-24,7],3.5,v<0?"sun":"glow");
      box([x,216,7],73,7,42,"dark");
      rod([x,213,7],[x,210,7],19,hit?"sun":past?"steel":"brass",16);
      if(v>0)for(let j=0;j<min(v,i?2:4);j++){
        const py=home+7.5*4.9*j*j/4;
        ball([x,py,7],5,"haze");
      }
      if(studio&&v>0&&v<=(i?2:4))rod([x,home+7.5*4.9*(v-1)**2/4,7],[x,y,7],3.8,i?"sun":"mint");
      ball([x,y,7],9,i?"sun":"mint");
      if(hit)for(const r of [17,26])k.hoop([x,201,7],r,1,"sun",[0,1,0]);
      if(past)for(const d of [-1,1])box([x+d*27,211.4,12],13,2.4,6,"chalk");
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
      // The old high-tower sample is a memory mark, not a second ball.
      const t=k.prior[0][0];
      if(t>=0&&t<=4){
        const H=Y(0,t);
        k.hoop([119,H,-4],10,1.35,"steel");
        rod([119,H,-4],[143,H,-4],.9,"steel");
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
    box([236,198,12],87,42,47,"slate");
    box([236,187,36],78,13,3,"dark");
    for(let i=0;i<4;i++){
      const X=209+18*i;
      box([X,184,38],13,3.3,3,i<a?"glow":"slate");
      if(i<2)box([X,190,38],13,3.3,3,i<b?"sun":"slate");
    }
    knob(k,211,206,36,9,max(0,a,b)*.9,"brass");
    disc(k,261,206,36,11,6,"dark");
    disc(k,261,206,40,8,7,"red");
    k.arrow([236,214,37],[236,197,37],1.8,"chalk");
    mark(studio?"落下を撮影":"半秒タイマー",[211,206,48],studio?"expose":"step");
    mark("回収スイッチ",[261,206,44],"lift");
  });

  solid("relative-motion",(k,[leg,p,q,forecast,draw])=>{
    const {box,ball,rod,mark}=k;
    k.view(-17,39,[241,144,0],460);
    box([240,174,0],434,27,214,"slate");
    box([240,149,0],432,28,180,"water");
    for(const s of [-1,1]){
      // Open berth: the vessel is visible between the two piers.
      box([240,162,98*s],433,23,18,"wood");
      for(const X of [207,273]){
        for(const z of [76,99])rod([X,156,s*z],[X,117,s*z],3.3,"dark");
        for(let i=0;i<4;i++)box([X,128,s*(75+8*i)],21,8,7.6,"wood");
        rod([X,120,s*75],[X,120,s*99],1.5,"brass");
      }
    }
    // The charted 7 m zone already includes hull clearance.
    ball([240,138,0],22,"brass",12,17);
    ball([231,129,-6],9,"slate",7,7);
    ball([246,129,7],7,"steel",5,5);
    for(let j=0;j<7;j++)k.arrow([42+55*j,133,j%2?36:-45],[71+55*j,133,j%2?36:-45],1.37,"ray");
    // Same 4 diagram units per metre across and along the channel.
    const route=[[240,128,80],[240+4*p,128,0],[240+4*q,128,-80]].slice(0,leg+1);
    if(k.prior.length){
      const [count,m,f]=k.prior.at(-1);
      k.path([[240,133,80],[240+4*m,133,0],[240+4*f,133,-80]].slice(0,count+1),1.1,"brass");
    }
    if(leg){
      const [x,,z]=route.at(-1),[x0,,z0]=route.at(-2),elbow=[x-60,117,z];
      k.arrow([x0,117,z0],elbow,1.4,"blue");
      k.arrow(elbow,[x,117,z],1.4,"sun");
    }
    k.path(route,1.7,k.final&&draw&&leg===2&&kit.studio.channel(p,q)<7?"laser":"glow");
    const [x,y,z]=route.at(-1);
    const heading=leg?atan2(4*(leg===1?p:q-p)-60,80):0;
    const at=(r,h,v)=>[x+r*cos(heading)-v*sin(heading),y-h,z+r*sin(heading)+v*cos(heading)];
    for(const d of [-1,1]){
      k.beam(at(d*8,1,13),at(d*8,2,-8),6,4,"ceramic");
      k.rod(at(d*8,2,-8),at(0,2,-17),3,"ceramic");
    }
    box(at(0,1,0),16,7,26,"blue",0,-heading);
    box(at(0,10,0),15,12,19,"ceramic",0,-heading);
    box(at(0,13,-10),14,4,1,"dark",0,-heading);
    box(at(0,17,0),19,3,21,"red",0,-heading);
    rod(at(0,18,0),at(0,32,0),1.25,"steel");
    if(k.final&&draw){
      const drift=k.prior[1][1],water=240+4*(p-drift);
      k.hoop([240,131,0],28,1.4,"brass",[0,1,0]);
      if(leg===2){
        // Show the actual closest approach, not just the waypoint.
        let best=Infinity,near;
        for(let i=1;i<3;i++){
          const [X,,Z]=route[i-1],dx=route[i][0]-X,dz=route[i][2]-Z;
          const u=clip(((240-X)*dx-Z*dz)/(dx*dx+dz*dz),0,1);
          const v=[X+u*dx,119,Z+u*dz],dist=hypot(v[0]-240,v[2]);
          if(dist<best){best=dist;near=v;}
        }
        rod([240,119,0],near,1.15,best<28?"laser":"chalk");
        ball(near,3,best<28?"laser":"glow");
      }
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
    rod([119,120,-101],[361,120,-101],2.2,"steel");
    for(const x of [119,361])rod([x,151,-101],[x,119,-101],2.4,"slate");
    for(let j=-6;j<=6;j++)box([240+20*j,120,-101],2,j%3?6:10,4,j?"slate":"sun");
    box([fx,120,-97],11,8,13,"mint");
    flag(k,fx,122,-96,"mint");
    if(!leg)k.slide("流される距離の予測旗",[fx,86,-96],leg?undefined:"drift",[[120,86,-96,130,224],[360,86,-96,310,224]]);
    if(leg)mark("渡し船",at(0,11,0),"again");
    for(const [key,d,label] of [[k.tools.has("coast")?"coast":"hold",0,"真向かいへの航路"],["left",-60,"上流への航路"],["right",60,"下流への航路"]]){
      if(k.tools.has(key)){
        const point=[x+d,!d&&!leg?117:129,z-80];
        k.hoop(point,9,2.4,"hot",[0,1,0]);
        for(const d of [-1,1])ball([point[0]+9*d,point[1],point[2]],3,"ceramic",2,3);
        mark(label,point,key);
      }
    }
  });

  // A spring-return cross cutter works on a tracing. The second
  // paper clip has two legitimate registrations: same start or end.
  function tapeCutter(k,s){
    const {A,B,cut,blade,valid,joined,shift,guess,tapeX:X,stripX:F,handle,gap,start,reach}=kit.studio.tapeCuts(s);
    const {rod,box,mark}=k;
    k.view(11,19,[234,121,0],467);
    k.baseplate(239,234,449,122);
    box([236,120,0],435,226,16,"dark");
    for(const x of [44,428]){
      rod([x,51,-10],[x,231,-49],4,"steel");
      box([x,231,-49],22,6,22,"slate");
    }
    box([223,69,11],400,37,5,"ceramic");
    for(const p of [0,1,9,25])disc(k,X(p),69,14,4.4,2,"rubber");
    for(let j=0;j<=25;j++){
      box([X(j),j%5?54:56,14.5],1,j%5?5:9,1,"slate");
      if(j<25)box([X(j)+7,81,14.5],6,4,1,"slate");
    }
    for(const j of [0,1,9,25])engrave(k,X(j),99,9,j,1.3,"chalk");
    const head=X(blade);
    for(const x of [40,407])box([x,23,16],16,29,16,"steel");
    rod([42,23,17],[406,23,17],3.6,"chrome");
    box([head,23,18],42,21,14,"brass");
    rod([head,23,22],[head,42,22],5,"chrome");
    disc(k,head,33,24,13,5,"steel");
    k.hoop([head,33,27],13,1,"chrome");
    disc(k,head,23,33,11,17,"hot");disc(k,head,23,43,5,4,"brass");
    rod([head,47,16],[head,87,16],1.3,"hot");
    if(cut)box([X(cut),69,17.5],2.6,37,1.5,valid?"dark":"laser");
    const pad=(title,key,x,y,x0,x1,y0,y1)=>{
      const at=(u,v)=>[x0+(x1-x0)*u,y0+(y1-y0)*v];
      k.pad(title,[x,y,45],key,plane((u,v)=>[...at(u,v),45],at));
    };
    pad("テープカッター","snip",head,23,X(1),X(25),23,102);
    // The original tape's electromagnet stays clear of the cutter.
    box([437,20,15],23,9,18,"steel");
    rod([437,23,17],[437,52,17],10,"copper");
    for(const y of [23,50])rod([437,y,17],[437,y+3,17],12,"slate");
    rod([437,51,17],[437,69,17],3.2,"chrome",.7);
    box([437,73,14],23,7,14,"steel");
    box([232,148,11],417,77,6,"slate");
    for(const y of [114,184])rod([27,y,15],[437,y,15],2.2,"chrome");
    for(let j=-14;j<=14;j++)box([F(j),150,14.8],1.1,j%5?4:8,1,"chalk");
    const copy=(x,a,len,y,c)=>{
      box([x+7*len,y,17],14*len+8,20,4,c);
      for(const p of [1,9,25])if(p>=a&&p<=a+len)disc(k,x+(p-a)*14,y,20,3.8,2,"rubber");
      for(let i=1;i<len;i++)box([x+14*i,y-8,20],1,4,1,"slate");
    };
    if(!cut)copy(F(-12),1,24,132,"blue");
    else{
      const x=F(-A/2),b=F(shift-B/2);
      copy(x,1,A,132,"blue");copy(b,cut,B,handle[1],"mint");
      for(const h of [x,x+14*A])rod([h,119,23],[h,181,23],1.1,"chrome");
      if(!valid)for(const [h,y]of [[x+14*A,132],[b,handle[1]]])box([h,y,21],3,21,2,"laser");
      if(joined){
        const h=start?x+14*A:x;
        rod([h,153,24],[h+(start?1:-1)*14*gap,153,24],2.8,"hot");
        const end=start?x:x+14*A;
        for(const y of [132,166])k.hoop([end,y,25],6,1.4,"hot");
        for(const p of [(cut+1)/2,(cut+25)/2])k.hoop([X(p),69,16],5,1.2,"slate");
        const q=X(guess===26?0:guess);
        rod([X(0),216,20],[X(25),216,20],2,"chrome");
        box([q,216,23],13,17,13,"violet");
        rod([q,206,23],[q,192,23],2,"violet",.6);
        if(guess!==26)k.hoop([q,69,18],6,1.7,"violet");
        k.slide("穴の予測ピン",[q,216,29],"guess",[0,25].map(p=>[X(p),216,29,X(p),216]));
      }
      const [cx,cy]=handle;
      box([cx,cy,28],20,23,18,"steel");
      disc(k,cx,cy,39,8,12,"brass");
      for(const y of [-3,0,3])box([cx,cy+y,45],9,1.2,1.2,"chrome");
      pad("右側のテープ B","overlay",cx,cy,F(-reach),F(reach),142,210);
    }
    const rack=[418,184,16],stylus=[437,62,17],paper=[X(1),69,15];
    mark("テープ比較台",rack);mark("電磁式打点針",stylus);mark("元の紙テープ",paper);
    k.atlas?.(0,["テープ比較台",rack],["電磁式打点針",stylus],["元の紙テープ",paper]);
  }

  function tapeFeed(k,d){
    const {gap,start}=kit.studio.tapeCuts(k.prior[0]),{box,rod}=k;
    const at=([x,y])=>[x,y,133],X=t=>start?149+13.5*t:440-13.5*t;
    box([235,171,94],436,114,13,"dark");
    for(const x of [62,381]){
      rod([x,192,85],[x,224,25],4,"chrome");
      box([x,226,86],23,10,27,"slate");
    }
    disc(k,68,172,103,52,9,"slate");disc(k,68,172,110,42,8,"steel");
    for(let i=0;i<=28;i++){
      const [x,y]=kit.studio.tapeDial(i/10),f=i%5?.93:.81;
      rod([x,y,109],[68+(x-68)*f,172+(y-172)*f,109],i%5?1:1.6,"chalk");
    }
    const tip=kit.studio.tapeDial(d);
    rod([68,172,117],[...tip,117],4,"brass");
    disc(k,68,172,116,11,11,"chrome");
    rod([...tip,116],[...tip,131],4,"chrome");k.ball(at(tip),7,"hot");
    k.slide("送り車",at(tip),"feed",seq(28,(_,i)=>{
      const point=kit.studio.tapeDial(i/10);
      return [...at(point),...point];
    }));
    // The upper and lower windows show two beats apiece. Keep each
    // strip oriented left to right, even when trailing edges coincide.
    box([294,161,104],312,89,6,"slate");
    for(let j=0;j<=21;j++)box([X(j),122,108],1.1,j%5?4:8,1,"chalk");
    for(const [i,y,c]of [[1,140,"blue"],[3,169,"mint"]]){
      const len=2+(2*i+1)*d,x=start?X(0):X(len);
      box([x+6.75*len,y,109],13.5*len,18,4,c);
      for(const p of [0,1+i*d,len])disc(k,x+13.5*p,y,112,3,2,"rubber");
    }
    const a=2+3*d,b=2+7*d;
    rod([X(a),127,115],[X(a),197,115],1.3,"chrome");
    rod([X(b),162,114],[X(b),196,114],1.7,abs(b-a-gap)<.001?"glow":"laser");
    rod([X(a),191,116],[X(a+gap),191,116],2.7,"hot");
    engrave(k,228,217,102,Number((b-a).toFixed(1))+"cm",1.45,"mint");
    engrave(k,357,217,102,gap+"cm",1.45,"hot");
  }

  solid("ticker-tape",(k,s)=>{
    if(!k.final&&s[7]===2)return tapeCutter(k,s);
    const [left,right,acc,v1=26,next=29,c1=left?5:3,c2=right?17:21]=s;
    const feed=k.prior[0]?.[7]===2;
    const {box,rod,mark}=k;
    if(feed){
      k.view(10,25,[227,130,17],465);
      k.baseplate(230,231,451,235,9);
      box([230,177,-16],442,9,152,"slate");
      for(const x of [61,400])box([x,206,-24],37,51,74,"steel");
    }else{
      k.view(12,36,[221,141,0],445);
      k.baseplate(230,174,442,194);
    }
    const X=p=>52+9*p,head=k.final?103:371;
    // Two paper reels, feed roller and the solenoid-mounted stylus.
    for(const x of [33,425]){
      disc(k,x,130,-39,33,48,"ceramic");
      for(const z of [-66,-11])disc(k,x,130,z,36,4,"wood");
      disc(k,x,130,-39,6,69,"chrome");
      box([x,147,-72],11,54,7,"steel");
      for(let j=0;j<4;j++)disc(k,x+21*cos(PI*j/2),130+21*sin(PI*j/2),-8,6,4,"dark");
      disc(k,x,130,-6,9,5,"brass");
    }
    box([229,101,-38],387,3,46,"ceramic");
    for(const p of [0,1,9,25])rod([X(p),100,-38],[X(p),98,-38],3.5,"rubber");
    // A centimetre scale printed beside the surviving perforations.
    // No graduations on the tape itself are treated as observations.
    box([232,102,-11],366,6,10,"slate");
    for(let j=0;j<=40;j++)box([X(j),98.5,-11],j%5?1:1.5,1,j%5?4:9,j%5?"steel":"chalk");
    box([head,111,-38],36,12,56,"dark");
    k.stand(head,45,-76,173);
    rod([head,46,-77],[head,46,-38],4,"steel");
    rod([head,46,-38],[head,77,-38],13,"copper");
    rod([head,77,-38],[head,99,-38],4,"steel",1);
    for(const y of [46,73])rod([head,y,-38],[head,y+4,-38],15,"slate");
    if(k.final){
      box([235,137,44],386,5,36,"brass");
      for(const x of [58,412])box([x,156,44],17,36,34,"slate");
      if(feed)tapeFeed(k,acc);
      else if(k.prior[0]?.[7]){
        box([231,59,-77],218,88,10,"dark");
        const X=d=>139+14*d,Y=i=>29+15*i;
        for(let j=0;j<=13;j++)rod([X(j),21,-71],[X(j),97,-71],j%5?.75:1.1,"steel");
        for(let j=0;j<5;j++){
          const d=1+j*acc;
          box([139+7*d,Y(j),-67],14*d,8,4,j%2?"blue":"mint");
          disc(k,X(d),Y(j),-62,2.8,6,"chrome");
        }
        rod([X(1),Y(0),-59],[X(1+4*acc),Y(4),-59],2.1,"brass");
        disc(k,X(1),Y(0),-58,5,8,"slate");
        const tip=d=>[X(d),Y(4),-55];
        k.ball(tip(1+4*acc),6,"hot");
        k.slide("最後のテープと定規の端",tip(1+4*acc),"spacing",[1,12.2].map(d=>[...tip(d),64+24*d,212]));
      }else{
      // The horizontal leadscrew sets acceleration. The vertical one sets v(0.10 s).
      box([223,64,-77],205,82,9,"dark");
      const link=(u,v)=>[132+182*u,33+62*v,-68],arm=link(acc/2.8,(34-v1)/20);
      for(let j=0;j<=7;j++)rod(link(j/7,0),link(j/7,1),.8,"steel");
      for(let j=0;j<=5;j++)rod(link(0,j/5),link(1,j/5),.8,"steel");
      rod(link(0,(34-v1)/20),link(1,(34-v1)/20),2.3,"brass");
      rod(link(acc/2.8,0),link(acc/2.8,1),2.3,"chrome");
      k.ball(arm,5,"hot");
      k.pad("穴あけ型の二軸調整棒",arm,"pitch",plane(link,(u,v)=>[106+270*u,130+90*v]));
      }
      if(k.prior[0]?.[3]!=null&&k.prior[0][3]!==26)rod([X(k.prior[0][3]),97,-55],[X(k.prior[0][3]),97,-21],1.7,"violet");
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
      for(const [a,b,q,key,label,lo,hi] of [[1,9,c1,"creaseA","左の折り目",2,8],[9,25,c2,"creaseB","右の折り目",11,23]]){
        // Measured lengths are laid side by side so both edges are
        // visible from above, even when they differ by only one tick.
        const at=p=>[X(p),139,44];
        box([(X(a)+X(b))/2,151,43],9*(b-a),5,47,"dark");
        for(const x of [X(a)+9,X(b)-9])box([x,163,43],9,22,39,"slate");
        for(const [z,length,c] of [[31,q-a,"mint"],[54,b-q,"blue"]]){
          box([X(a)+4.5*length,146,z],9*length,4,20,"ceramic");
          box([X(a+length),144,z],4,6,20,c);
        }
        rod([X(q),139,18],[X(q),139,66],2.8,"brass");
        box([X(q),139,68],11,11,11,"brass");
        rod([X(q),139,18],[X(q),100,-17],1.2,"brass");
        box([X(q),98,-27],1.7,1.6,19,"hot");
        k.slide(label,at(q),key,[lo,hi].map(p=>[...at(p),46+10*p,149]));
      }
    }
    mark("電磁式打点針",[head,82,-38]);
    mark("元の紙テープ",[X(9),100,-38]);
  });


  solid("measurement-error",(k,[zero,gain,m,length])=>{
    const live=length!=null,ref=length??100;
    const [O,K,mask,cal]=live&&k.final?k.prior[0]:[0,100];
    const {box,rod,ball,mark}=k;
    k.view(17,16,[232,130,0],447);
    k.baseplate(240,215,426,123);
    // Comparator anvils share the same zero and gain adjustments.
    for(let i=0;i<2;i++){
      const x=140+197*i,y=169-i*ref*.73,test=!!(m&1<<i),err=zero+i*(gain-100)*ref/100;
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
        const [O,K]=k.prior[0],a=(live?.095:.19)*(O+i*(K-100));
        rod([x,54,23],[x+28*sin(a),54-28*cos(a),23],1.1,"blue");
      }
      if(test){
        const a=(live&&k.final?.095:.19)*err;
        rod([x,54,24],[x+29*sin(a),54-29*cos(a),24],1.8,"red");
      }
      ball([x,54,25],4,"brass");
      // Only the standard size and the sign convention are engraved.
      // An untested contact cannot reveal its error through the pointer.
      engrave(k,x-18,65,23,"−",1.08,test?"slate":"steel");
      engrave(k,x+18,65,23,"+",1.08,test?"slate":"steel");
      engrave(k,x,76,23,i?String(ref):"0",1.04,test?"slate":"steel");
      rod([x,73,0],[x,90,0],6,"slate");rod([x,90,0],[x,y-(test?0:6),0],3,"chrome");
      rod([x,179,0],[x,169,0],23,"chrome");
      if(i)box([x,169-.365*ref,0],29,.73*ref,25,"steel");
      const X=x+(i?20:-20);
      ball([x+(i?-39:39),197,32],6,test?(err?"hot":"glow"):"blue");
      for(let j=-5;j<=5;j++){
        const p=r=>[X+r*sin(.45*j),197-r*cos(.45*j),32];
        rod(p(17.5),p(20.5),1,j===0?"hot":"steel");
      }
      knob(k,X,197,32,14,(i?gain-K:zero-O)*.45,i?"brass":"mint");
      mark(i?"ブロックゲージ":"ゼロ基準面",[x,y,13],live?(i?"gauge":"empty"):(i?"long":"short"));
      const a=.45*(i?gain-K:zero-O);
      k.slide(i?"倍率つまみ":"ゼロ調整つまみ",[X+13*sin(a),197-13*cos(a),45],live?(i?"span":"tare"):(i?"gain":"zero"),
        dial(X,197,45,13,-2.25,2.25,t=>[57+216*i+150*t,153]));
    }
    if(live&&!k.final){
      const Y=m=>192-m;
      rod([421,Y(100),1],[421,Y(25),1],3,"chrome");
      for(let h=25;h<=100;h+=25)box([421,Y(h),7],14,2,6,"brass");
      box([421,Y(ref),11],26,13,9,"blue");
      rod([421,Y(ref),8],[352,169-.73*ref,8],1.8,"brass");
      k.slide("ブロック台",[421,Y(ref),17],"blocks",[[421,Y(100),17,462,24],[421,Y(25),17,462,105]]);
    }
    if(live&&k.final){
      const dz=cal===75?3:1,dk=100*dz/cal,level=i=>134-10*(zero-O+dz*i);
      const steps=Array.from({length:11},(_,i)=>i-5).filter(i=>abs(zero-O+dz*i)<=5&&abs(gain-K-dk*i)<=5);
      const at=[240,level(0),54];
      rod([240,level(steps[0])+5,54],[240,level(steps.at(-1))-5,54],3,"chrome");
      for(const i of steps)box([240,level(i),54],15,2,9,"chalk");
      rod(at,[120,197,41],2,"mint");rod(at,[357,197,41],2,"brass");
      box(at,26,13,18,"blue");engrave(k,240,level(0),64,cal,.87,"chalk");
      if(steps.length>1)k.slide("逆動レバー",at,"balance",steps.map(i=>[240,level(i),54,240,153-8*(zero-O+dz*i)]));
    }else if(k.final){
      const z=zero+gain,lo=max(-5,z-105),hi=min(5,z-95),level=q=>134-10*q;
      const at=[240,level(zero),54];
      rod([240,level(lo)+5,54],[240,level(hi)-5,54],3,"chrome");
      for(let i=lo;i<=hi;i++)box([240,level(i),54],12,1,8,"chalk");
      rod(at,[120,197,41],2,"mint");rod(at,[357,197,41],2,"brass");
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
      // Open hem, vented crown and load-bearing seams.
      const gore=t=>[r*cos(t),W*sin(t)];
      k.lathe([x,y,z],seq(10,t=>gore(1.46*t)),i===c?"mint":"smoke");
      k.hoop([x,y,z],r,1.4,"ceramic",[0,1,0]);
      for(let j=0;j<6;j++){
        const a=j*turn/6;
        if(i===c)k.path(seq(9,t=>{
          const [R,h]=gore(1.46*t);return [x+R*cos(a),y-h,z+R*sin(a)];
        }),.58,"chalk");
        const anchor=f&&z===17?7:2.5;
        rod([x+r*cos(a),y,z+r*sin(a)],[x+anchor*cos(a),y+r*.85,z+anchor*sin(a)],.88,"steel");
      }
    }
    const Y=f?194:58,X=v=>133+12*v,x=X(f?landing:launch);
    if(!old){
      rod([60,144,-33],[204,144,-33],1.5,"ray");
      // The side stream starts six metres from the landing mat.
      // The blower separates wind direction from vertical descent.
      rod([37,217,0],[37,173,0],4,"slate");
      rod([30,172,0],[43,172,0],6,"brass");
      k.hoop([40,172,0],23,3,"slate",[1,0,0]);
      for(let j=0;j<4;j++){
        const a=.45+j*PI/2;
        rod([40,172,0],[40,172+17*cos(a),17*sin(a)],2.8,"blue",5.2);
      }
      for(let j=0;j<3;j++)k.arrow([59,154+18*j,1],[98,154+18*j,1],1.8,"ray");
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
    rod([67,209,53],[200,209,53],2.3,"chrome");
    for(let i=-5;i<=5;i++)box([X(i),208,53],i?1.5:3,3,i?9:14,i?"slate":"hot");
    if(k.final&&!old){
      const a=kit.studio.chuteFlight({final:false},...k.prior[0]);
      box([X(a.landing),206,53],3,5,15,"violet");
    }
    if(f)box([x,206,53],3,5,15,"mint");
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
      rod([x,121,0],[x,116,0],6,"brass");
      engrave(k,x+14,204,25,i*i,1.22,"chalk");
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
    box([240,168,0],350,29,221,"dark");
    const p=(x,y,h=0)=>[96+36*x,153-h,90-36*y];
    for(let i=0;i<=8;i++)rod(p(i,0),p(i,5),.74,"steel");
    for(let j=0;j<=5;j++)rod(p(0,j),p(8,j),.74,"steel");
    for(const x of [83,397])for(const z of [-95,95])box([x,190,z],18,33,18,"steel");
    for(let i=1;i<8;i++)engrave(k,p(i,0)[0],165,111.7,i,1.66,"chalk");
    // Paint the two positive directions in the measurement plane.
    k.arrow([96,151,102],[150,151,102],1.5,"blue");
    k.arrow([82,151,90],[82,151,36],1.5,"blue");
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
      const normal=[(a-x)/d,0,-(b-y)/d],at=t=>pos.map((u,j)=>u+t*normal[j]);
      rod(pos,end,7,"blue",12);
      k.hoop(end,12,1.9,"chrome",normal);
      rod(end,at(15),9,"rubber");
      ball(at(15),5,live?(i?"sun":"glow"):"steel");
      if(live){
        // The beam goes to the student's proposed location. Only
        // the measured range arc is fixed, so it cannot give away azimuth.
        rod(at(16),p(a,b,35),1,i?"sun":"glow");
        const l=min(10,d*36*.23);
        for(const u of [19,19+l])k.hoop(at(u),l*(.4+(u-19)/l*.45),.8,i?"sun":"glow",normal);
      }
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
        for(let t=0;t<=50;t+=5)box([bar(t)[0],154,129],1.6,2,t%10?6:13,"chalk");
        for(let t=0;t<=50;t+=10)engrave(k,bar(t)[0],163,145,t,1.14,"chalk");
        for(const [u,v,mat,z]of [[sx,sy,"red",138],[3,4,"sun",120]]){
          const [X]=bar(2000*hypot(x-u,y-v)/340);
          box([X,147,z],4,15,5,mat);
        }
        box(bar(delay),18,3,27,"glass");box([75+6*delay,148,129],2,9,22,"ray");
        for(const i of [-1,1])box([75+6*delay+i*9,149,129],1.5,6,25,"ray");
        k.slide("反射音の受信窓",bar(delay),"scope",[[...bar(0),36,216],[...bar(50),386,216]]);
      }else if(i||!k.final)mark(["ソナー A","ソナー B","ソナー C","ソナー D"][i],pos,i?"station"+(i-1):"left");
    }
    if(k.final||m)k.path(seq(50,t=>p(5*cos(t*PI/2),5*sin(t*PI/2),1)),1,"mint");
    if(k.final)k.hoop(p(...k.prior[0].slice(0,2),1),13,2,"red",[0,1,0]);
  });

  solid("reaction-time",(k,[t,b,j])=>{
    const {box,rod,mark}=k;
    const {freight,brake,delay,onset,d,done,film,limit}=kit.studio.mechanics.stopRun(k,t,b,j),x=46+7*d;
    k.view(-18,23,[240,139,0],470);
    box([240,177,0],454,19,129,"slate");
    for(let i=0;i<12;i++)box([46+i*35,167,31],19,1,3,"chalk");
    for(const X of [46,291])box([X,166,0],5,2,110,X===46?"chalk":"sun");
    // The vehicle is located by its centre, not by its front bumper.
    const braking=b>=0&&t>=b+delay;
    for(let i=0;i<=11;i++)box([46+35*i,166,-55],i%2?2:3,2,i%2?8:14,"chalk");
    box([46,178,65],39,21,11,"dark");
    disc(k,46,178,72,8,8,"blue");
    box([291,177,64],54,20,4,"dark");
    engrave(k,291,177,67,"35m",1.42,"sun");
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
    box([x,149,18],3,21,2,"chalk");
    k.prism([[x-4,159],[x+4,159],[x,166]],19,1,"chalk");
    for(const sign of [-1,1]){
      wheel(k,x+18*sign,159,16,8.5,"slate",x/8.5);
      disc(k,x+18*sign,159,-16,8,6,"rubber");
      k.ball([x-29,148,sign*12],3,braking?"laser":"red");
      k.ball([x+29,148,sign*11],2.8,"sun");
    }
    for(const [X,red] of [[91,b>=0],[291,braking]]){
      rod([X,167,-39],[X,65,-39],3,"steel");rod([X,167,-39],[X,155,-39],9,"dark");
      box([X,64,-39],27,57,17,"rubber");
      for(const v of [0,1]){
        const Y=51+25*v;
        disc(k,X,Y,-29,10,4,"slate");
        disc(k,X,Y,-26,8,6,red===!!v?"dark":v?"glow":"laser");
        box([X,Y-11,-25],22,2.5,11,"dark");
      }
    }
    mark("合図灯",[91,56,-28],k.tools.has("brake")?"brake":undefined);
    mark("反応試験車",[x,140,14],b<0?"tick":k.final?"finish":"print");
    mark("停止線",[291,166,25]);mark("出発位置",[46,178,76],"resetCar");
    if(freight){
      box([x-6,129,0],39,4,32,"steel");
      for(let i=0;i<3;i++)box([x-6,121,9*(i-1)],34,15,4,"glass");
      for(const X of [x-18,x+6])k.path([[X,128,-12],[X,113,-12],[X,113,12],[X,128,12]],1.5,"brass");
      for(const d of [-1,1])rod([179,166,30*d],[179,134,30*d],2,"blue");
      box([179,166,0],3,1,61,"ray");
      const X=339+28*(brake-2);
      box([395,148,-48],122,35,16,"slate");
      rod([395,135,-44],[X,81,-44],3,"chrome");k.ball([X,81,-44],9,brake>4?"red":"brass");
      rod([339,82,-57],[451,82,-57],2,"steel");rod([395,82,-57],[451,82,-57],2.4,"red");
      for(const X of [339,451])rod([X,82,-57],[X,144,-57],2.5,"slate");
      for(let j=0;j<=16;j++)box([339+7*j,82,-55],1.5,j%4?6:12,3,j>8?"red":"chalk");
      if(b<0)k.slide("ブレーキレバー",[X,81,-44],"pressure",[[339,81,-44,339,53],[451,81,-44,451,53]]);
    }
    if(k.tools.has("seam")){
      const X=46+7*j;
      box([X,162,56],3,9,15,"brass");
      k.slide("反応区間の終点",[X,160,56],"seam",[[46,160,56,46,207],[186,160,56,186,207]]);
    }
  });

  solid("chase-and-meet",(k,[start,t,m,e])=>{
    const timed=e!=null,age=t+(e||0)/8;
    const {box,rod,mark}=k;
    k.view(-7,50,[240,119,0],473);
    // A neutral running surface keeps both coloured jerseys visible.
    box([237,168,0],438,22,180,"slate");
    for(const z of [-79,0,79])box([237,156,z],435,2,3,"chalk");
    const a=38+48*t,b=38+6*(start+age*age),P=38+6*start;
    // A common timing rail: one pad per second, but the lower
    // footprints are spaced by successive odd numbers of metres.
    rod([38,155,70],[392,155,70],1.4,"steel");
    box([P,151,63],13,10,19,"brass");
    for(let j=1;j<=6;j++){
      if(timed&&j>5)continue;
      box([38+48*j,156,-63],4,2,9,"mint");
      box([38+6*(start+(j+(e||0)/8)**2),156,60],4,2,9,"hot");
      box([38+48*j,156,0],3,3,9,"chalk");
      if(k.final&&k.prior.length&&k.prior[0].slice(1).includes(j))
        box([38+48*j,155,0],2,2,148,"violet");
    }
    for(const [x,z,v,c] of [[a,-37,8,"mint"],[b,37,2*age,"hot"]]){
      // Shoulder and wrist run towards the inside of the lane.
      // Grip separation is the signed lead; the baton is held by A.
      const side=z<0?1:-1,braced=z>0&&v<6;
      const P=(dx,y,dz=0)=>[x+dx,y,z+side*dz];
      const hip=P(1,125),shoulder=P(braced?10:7,103),head=P(braced?14:10,90);
      for(const sign of [-1,1]){
        const fore=sign*side===1,knee=P(fore?12:-6,fore?131:140,5*sign);
        const ankle=P(fore?7:-18,fore?150:135,6*sign);
        rod(hip,knee,4.5,"slate");rod(knee,ankle,3.6,"dark");
        rod(ankle,[ankle[0]+7,ankle[1]+1,ankle[2]],3,"ceramic");
      }
      rod(hip,shoulder,8,c,10);
      k.ball(head,9,"ceramic");k.ball(P(head[0]-x-1,85),9,"dark",5,9);
      rod(shoulder,P(-5,112,-10),3.7,c);
      rod(P(-5,112,-10),P(-14,101,-11),3,"ceramic");
      rod(shoulder,P(9,114,12),4,c);rod(P(9,114,12),P(18,104,21),3,"ceramic");
      k.ball(P(18,104,21),4.3,"dark");
      // Compare equal-length velocity arrows on the outer edges of
      // the timing mat; neither crosses the other runner's face.
      const speed=P(0,140,-24);
      k.arrow(speed,P(5*v,140,-24),2.15,c);
      box([x,155,z],4,2,43,c);
    }
    rod([a+18,104,-17],[a+18,104,16],3.1,"brass");
    rod([a+18,104,-7],[a+18,104,8],3.3,"sun");
    if(m)box([38+48*m,155,0],2,2,144,"blue");
    for(const z of [31,43])box([P,153,z],12,5,9,"dark",-.34);
    const cam=m?38+48*m:a;
    for(const i of [-1,1])rod([cam+i*13,155,-78],[cam,89,-78],2.1,"steel");
    box([cam,81,-78],23,16,20,m?"mint":"dark");disc(k,cam,81,-63,7,11,"steel");
    disc(k,cam,81,-57,5,3,m?"glow":"blue");
    rod([cam,72,-78],[cam,65,-78],4,"red");
    if(timed){
      const pt=j=>[410+34*sin(j*PI/10),100-34*cos(j*PI/10),40];
      k.stand(410,94,12,157);
      disc(k,410,100,24,45,12,"dark");k.hoop([410,100,31],44,2,"chrome");
      for(let i=-8;i<=8;i++)k.ball(pt(i),i%4?1.5:2.8,i===0?"hot":"ceramic");
      rod([410,100,37],pt(e),2,"brass");k.ball(pt(e),5,"brass");
      k.slide("合図盤",pt(e),"startDelay",seq(32,q=>{
        const j=q*16-8;return [...pt(j),411+33*sin(j*PI/10),193-33*cos(j*PI/10)];
      }));
      k.slide("バトン",[a+18,104,0],"relay",[[104,104,0,86,201],[296,104,0,278,201]]);
      return;
    }
    k.slide("乙のスターティングブロック",[P,151,63],k.final?"lead":"blocks",[[38,151,63,38,89],[182,151,63,182,89]]);
    mark("受け渡しカメラ",[cam,81,-57],"mark");
    k.slide("バトン",[a+18,104,0],"clock",[[104,104,0,98,201],[344,104,0,383,201]]);
  });

  solid("vernier-micrometer",(k,[m,a,b,shift])=>{
    const {box,rod,mark}=k;
    k.view(-6,12,[229,122,0],467);
    // The scale starts 0.2 mm ahead of the moving jaw; contact faces still touch.
    const gap=m===2?6.3*20:0,x=74+gap,z=8,vernier=x+2*(shift||0);
    box([237,77,z],404,37,28,"steel");
    // The main scale reads 1 mm per twenty units. Ten vernier
    // intervals occupy nine main divisions, independent of jaw travel.
    for(let j=0;j<=15;j+=5)engrave(k,74+20*j,64,23,j,1.04,"dark");
    k.prism([[42,58],[74,58],[74,172],[63,155],[42,104]],z,23,"chrome");
    k.prism([[x,91],[x+36,91],[x+36,111],[x+12,158],[x,172]],z,23,"steel");
    box([73,130,20],2,43,2,"slate");
    box([x+1,130,20],2,43,2,"slate");
    box([vernier+95,96,12],194,25,24,"slate");
    for(let i=0;i<=17;i++){
      const h=i%5===0?14:8;
      box([74+i*20,83-h/2,23],1.25,h,2,"dark");
    }
    for(let i=0;i<=10;i++){
      const h=i%5===0?14:8;
      box([vernier+4+18*i,85+h/2,25],1.45,h,1.75,"ceramic");
    }
    for(let j=0;j<=10;j+=5)engrave(k,vernier+4+18*j,102,25,j,.78,"chalk");
    box([x+25,54,z],24,12,28,"slate");
    rod([x+25,52,z],[x+25,42,z],6,"brass");
    disc(k,x+150,113,z,12,20,"steel");
    disc(k,x+150,113,22,8,12,"slate");
    box([x+150,113,29],12,2,1.5,"steel",-.6);
    if(m===1)box([74,143,22],3,51,4,"glow");
    if(m===2){
      disc(k,137,158,-11,gap/2,56,"slate");
      k.hoop([137,158,17],gap/2-3,2.8,"steel");
      disc(k,137,158,18,13,2,"dark");
      k.hoop([137,158,19],13,1.5,"brass");
    }
    for(const [i,n] of [a,b].entries()){
      const X=310+68*i;
      box([X,186,0],67,68,40,"dark");
      box([X,211,21],55,16,3,"rubber");
      engrave(k,X,211,24,(i?"0.":"")+n+"mm",1.31,i?"glow":"sun");
      for(let j=0;j<10;j++){
        const theta=(j-4.5)*.46;
        rod([X+22*sin(theta),183-22*cos(theta),21],[X+25*sin(theta),183-25*cos(theta),21],1.1,"steel");
      }
      knob(k,X,183,23,16,.46*(n-4.5),i?"mint":"brass");
      const a=(n-4.5)*.46;
      k.slide(i?"小数ダイヤル":"整数ダイヤル",[X+14*sin(a),183-14*cos(a),35],i?"fine":"main",
        dial(X,183,35,14,-2.07,2.07,t=>[40+360*t,145+52*i]));
    }
    mark("固定ジョウ",[65,120,z],shift==null?"check":"closeJaws");
    mark("可動ジョウ",[x+25,47,z],shift==null?"clamp":"seat");
    if(shift!=null){
      rod([424,77,22],[424,157,22],3,"chrome");
      for(let i=-5;i<=5;i++)box([424,117-7*i,26],i?11:21,1.6,3,i?"steel":"hot");
      const at=[424,117-7*shift,35];
      rod([vernier+180,99,25],at,1.4,"brass");
      box(at,17,10,9,"brass");
      k.slide("補正ねじ",at,"comp",[[424,82,35,451,55],[424,152,35,451,145]]);
    }
    if(m){
      const X=vernier+4+18*b,M=74+20*round((X-74)/20);
      rod([X,88,41],[X,119,41],2.2,"mint");
      k.hoop([X,85,39],12,2.2,"chrome");
      disc(k,X,85,38,11,3,"glass");
      rod([X,85,39],[X,85,26],1,"ray");
      box([X,117,41],16,10,8,"blue");
      box([356,29,16],142,40,12,"dark");
      box([356,20,24],3,17,3,"brass");box([356+5*(X-M),38,24],3,17,3,"mint");
      k.slide("副尺の照合レンズ",[X,117,41],"scope",[0,9].map(i=>[vernier+4+18*i,117,41,56.4+gap*1.1+(shift||0)*2.2+19.8*i,108]));
    }
  });


  solid("inertia",(k,[s,v,t,a=0,b=0,thrown=0,cam])=>{
    const {box,rod,arrow,mark}=k;
    k.view(-15,k.final?20:33,[237,133,14],462);
    // The pushers act from the fixed bench. The sled itself only
    // carries its load and a receiver; releasing both valves lets it coast.
    if(k.final&&cam!=null){
      const G=v+a,T=b/5,d=m=>22+19*m;
      k.baseplate(241,210,456,139);runway(k,22,312,177,4);
      for(let i=0;i<=14;i++){
        box([d(i),180,33],1.5,7,3,i===8?"sun":"chalk");
        if(i%2===0)engrave(k,d(i),192,34,i,1,"chalk");
      }
      const pos=d(s+(thrown?v*T:0));
      box([pos,168,4],51,9,39,"wood");block(k,[pos,150,4],32,22,30,"mint");
      k.hoop([pos,137,4],10,1.6,"steel",[0,1,0]);
      for(const u of [-1,1])box([d(8)+u*14,170,-15],3,22,9,"brass");
      const P=q=>[d(s+G*q*T),128-9*(b*q*T-5*(q*T)**2),4];
      if(thrown){
        // The launch vector belongs to the original position. Keep
        // a fixed outline of the first exposure below it.
        k.path([[d(s)-19,167,12],[d(s)-12,143,12],[d(s)+12,143,12],[d(s)+19,167,12],[d(s)-19,167,12]],1.3,"steel");
        k.hoop([d(s),137,4],9,1.5,"steel",[0,1,0]);
        k.path(seq(42,P),1.5,"ray");
      }
      k.ball(P(thrown?1:0),7,"hot");
      const at=[d(s)+19*G,128-7*b,4];arrow(P(0),at,2.1,"sun");
      k.pad("地上での初速度",at,"launch",plane((u,w)=>[d(s)+76*u,30+80.5*w,4],(u,w)=>[16+19*s+80*u,21+126.5*w]));
      mark("ボールを投げるそり",[pos,157,18],"try");
      box([383,101,-26],145,146,14,"slate");box([383,101,-17],132,134,3,"dark");
      rod([383,44,-12],[383,149,-12],.7,"chalk");
      if(thrown){
        const film=q=>[383+4*(G-cam)*q*T,148-10*(b*q*T-5*(q*T)**2),-10];
        k.path(seq(32,film),1.2,"sun");
        for(let i=0;i<=6;i++)k.ball(film(i/6),2.8,"brass");
      }
      const x=361+29*cam;
      rod([322,192,23],[456,192,23],2.1,"steel");
      box([x,182,23],22,20,16,"slate");disc(k,x,181,34,9,11,"chrome");disc(k,x,181,40,6,2,"blue");
      for(let i=-1;i<=3;i++)engrave(k,361+29*i,204,26,i,1,"chalk");
      k.slide("追跡カメラの速度",[x,181,43],"camera",[[332,181,43,332,201],[448,181,43,448,201]]);
      return;
    }
    box([240,185,0],449,10,158,"dark");
    box([240,168,0],443,26,142,"water");
    box([240,152,0],444,5,142,"glass");
    for(const z of [-69,69])box([240,147,z],448,11,5,"ceramic");
    const T=b/5,q=thrown?s+v*T:s,x=clip(66+27*q,50,429),X=66+27*8;
    for(const z of [-27,27]){
      box([X,148,z],36,2.8,4,"hot");
      const z0=z*.55;
      k.path([[x-30,138,z0],[x-25,148,z0],[x+25,148,z0],[x+30,138,z0]],2.4,"chrome");
    }
    box([x,134,0],63,8,41,"wood");block(k,[x,115,0],37,29,32,"mint");
    // Fixed metre marks and a separate clock. A count of seconds
    // cannot be used as the position of the sled if the speed changes.
    for(let i=0;i<=13;i++){
      const pos=66+27*i;
      box([pos,148,-49],i%2?2:3,2,i%2?9:19,i===8?"hot":i%2?"steel":"chalk");
      if(i%2===0)box([pos,149,49],2.6,2,16,i===8?"hot":"slate");
    }
    for(const u of [X-18,X+18])box([u,149,0],2,2,57,"hot");
    box([66,148,0],3,3,99,"chalk");
    box([66,123,-67],11,43,8,"slate");
    box([66,102,-67],21,9,14,"chalk");
    k.ball([66,103,-60],4,s===0?"glow":"rubber");
    k.hoop([x,98,0],10,1.6,"steel",[0,1,0]);
    if(abs(66+27*q-x)>1)arrow([x,116,22],[x+(q<0?-30:30),116,22],2,"laser");
    if(k.final){
      const P=u=>[66+27*(s+(v+a)*T*u),90-8.5*(b*T*u-5*(T*u)**2),0];
      if(thrown){
        k.path(seq(48,P),1.5,"ray");k.ball(P(1),8,"hot");
        box([66+27*s,134,0],63,8,41,"haze");
      }else k.ball(P(0),8,"hot");
      arrow(P(0),[66+27*s+15*a,90-5*b,0],2.1,"sun");
    }
    arrow([x,81,25],[clip(x+17*v,17,465),81,25],2.5,"ray");
    box([238,149,72],123,17,21,"dark");
    for(let i=0;i<6;i++)box([188+i*20,139,73],14,4,14,i<t?"glow":"steel");
    if(k.final){
      k.pad("投げるときの相対速度",[66+27*s+15*a,90-5*b,0],"toss",plane(
        (u,v)=>[66+27*s-30+60*u,20+57.5*v,0],
        (u,v)=>[60+26*s-48+96*u,21+126.5*v]));
      mark("ボールを投げるそり",[x,114,13],"try");
    }else{
      mark("氷上そり",[x,116,19],k.tools.has("glide")?"glide":undefined);
      mark("出発点",[66,102,-61],"return");
      rod([19,117,-37],[461,117,-37],2.4,"chrome");
      for(const d of [-1,1]){
        const color=d===1?"blue":"hot",head=x+d*36,key=d===1?"left":"right";
        box([head,117,-37],13,15,13,"slate");
        rod([head,117,-37],[head,117,0],2.5,"steel");
        rod([head,117,0],[x+d*24,117,0],5,color);
        box([x+d*23,117,0],3,16,17,"rubber");
        const button=238-d*114;
        box([button,162,72],73,39,38,"slate");
        box([button,140,72],62,8,34,"dark");
        arrow([button+18*d,134,72],[button-18*d,134,72],3.4,color);
        if(k.tools.has(key))mark(d===1?"左向きに押す":"右向きに押す",[button,134,72],key);
      }
      for(const x of [19,461])rod([x,117,-37],[x,181,-37],3,"slate");
    }
  });

  solid("newton2",(k,[m,a,b,gate,trial])=>{
    const {rod,box,mark}=k;
    const clock=k.final&&gate!=null;
    k.view(21,15,[240,clock?111:135,0],464);
    k.baseplate(240,203,444,123);
    runway(k,38,442,181);
    trolley(k,240,181,0,"blue",111);
    // The housing of each jet displays its reaction, while exhaust
    // points the other way. The differential scale is fixed to the track.
    for(const X of [83,397])rod([X,66,-41],[X,203,-41],3.5,"slate");
    box([240,56,-41],336,47,11,"dark");
    for(let j=-2;j<=2;j++)engrave(k,240+72*j,42,-34,j*12+(j===2?"N":""),1.28,"chalk");
    box([240,60,-35],301,2,2,"steel");
    for(let j=-12;j<=12;j++)box([240+12*j,65,-34],j%3?1:2,j%3?5:10,1.5,j===0?"sun":"steel");
    const net=k.final?a-b:8*a-6*b;
    k.arrow([240,55,-32],[240+6*net,55,-32],2.1,"glow");
    rod([240+6*net,50,-33],[240+6*net,72,-33],1.6,"mint");
    const locked=k.phase===1&&k.prior[0]?.length===4;
    if(k.tools.has("portsR")||locked){
      // The jaws lift past six orifices. The front lip is part of the
      // shutter and drives the same integer openings as the plan view.
      box([240,157,0],190,7,24,"steel");
      for(const d of [-1,1]){
        const x=240+d*88,n=2*(d<0?a:b),F=n*(d<0?4:3),c=d<0?"ray":"sun";
        const at=j=>[x,154-12*j,24];
        box([x-26*d,118,0],24,76,24,"slate");
        for(let i=0;i<6;i++){
          const Y=148-i*12,hot=i<n;
          rod([x-15*d,Y,0],[x-2*d,Y,0],3.3,"chrome",5.2);
          rod([x-3*d,Y,0],[x,Y,0],5.2,"brass");
          rod([x,Y,0],[x+1*d,Y,0],3.8,"dark");
          disc(k,x-25*d,Y,13,3.4,3,hot?c:"dark");
          if(hot)rod([x+d,Y,0],[x+d*(d<0?49:40),Y,0],4.4,c,.3);
        }
        if(n<6)box([x+d*3,118-6*n,0],3,72-12*n,16,"chrome");
        box([x,at(n)[1],6],11,5,31,"brass");
        box(at(n),28,8,9,"chrome");
        const display=x+76*d;
        rod([240+157*d,122,-41],[display,122,17],2,"steel");
        box([display,122,21],45,17,7,"dark");
        engrave(k,display,122,25,F+"N",1.44,c);
        if(F&&!locked)k.arrow([240+43*d,d<0?100:128,13],[240+d*(43-3.3*F),d<0?100:128,13],2.3,c);
        k.slide(d<0?"右向き推進器":"左向き推進器",at(n),d<0?"portsR":"portsL",
          [0,6].map(v=>[...at(v),240+d*127,145-16*v]));
      }
    }else for(const [s,F] of [[-1,k.final?a:8*a],[1,k.final?b:6*b]]){
      const u=240+s*31;
      box([u,139,0],10,35,17,"dark");
      rod([u,127,0],[u+s*29,127,0],13,"steel",9);
      for(let i=0;i<5;i++)rod([u+s*(5*i),127,0],[u+s*(5*i+1.8),127,0],14,"brass",13);
      rod([u+s*29,127,0],[u+s*45,127,0],9,"dark",16);
      if(F)rod([u+s*45,127,0],[u+s*(45+F*4),127,0],10,s>0?"sun":"ray",0);
      const col=s>0?"sun":"ray",X=u+s*23;
      box([X,147,13],53,17,6,"dark");
      engrave(k,X,147,17,F+"N",1.46,col);
      // Open chevrons show the possible thrust of an idle nozzle.
      // Only a burning nozzle gets a solid force arrow.
      if(F)k.arrow([X+20*s,98,16],[X-14*s,98,16],2.5,col);
      else{
        const tip=[X-14*s,98,16];
        rod([X+20*s,98,16],tip,1.85,"slate");
        for(const d of [-1,1])rod([X-3*s,98+6*d,16],tip,2.05,"slate");
      }
      const key=k.final?s>0?"jetL":"jetR":s>0?"west":"east";
      if(k.final&&!clock){
        // Exhaust is directed opposite the force it exerts on the trolley.
        const nozzle=v=>[u+s*(45+4*v),127,0];
        k.slide(s>0?"左向き推進器":"右向き推進器",nozzle(F),key,
          [0,23].map(v=>[...nozzle(v),240-s*(56+7*v),78]));
      }else mark(s>0?"左向き推進器":"右向き推進器",[u+s*34,127,0],k.tools.has(key)?key:undefined);
    }
    if(clock){
      const valve=v=>[90+15*(v-3),193,57],f=valve(a);
      box([240,195,52],313,13,16,"slate");
      rod(valve(3),f,4,"mint");rod(f,valve(23),4,"brass");box(f,16,19,14,"chrome");
      k.slide("推力の配分弁",f,"divide",seq(20,(_,i)=>[...valve(i+3),valve(i+3)[0],42]));
      box([240,3,-41],340,48,12,"dark");
      for(const x of [83,397])rod([x,3,-41],[x,47,-41],3,"steel");
      const slot=d=>[93+37*d,12,-26],acc=net/5,t=acc>0?min(2,sqrt(2*gate/acc)):2;
      const s=acc*t*t/2,end=s+acc*t*(2-t);
      rod(slot(0),slot(8),2,"steel");
      for(let j=0;j<=8;j++){
        const x=slot(j)[0],c=j===3?"sun":"chalk";
        engrave(k,x,-8,-32,j,1.22,c);
        rod([x,5,-30],[x,19,-30],1.4,c);
      }
      if(trial){
        if(end<0)k.arrow(slot(0),[73,12,-26],2.3,"laser");
        else{
          rod(slot(0),slot(s),3,"mint");rod(slot(s),slot(end),3,"blue");
          k.ball(slot(end),4.8,"ceramic");
        }
      }
      box(slot(gate),7,25,8,"brass");
      k.slide("噴射を止める光ゲート",slot(gate),"cut",seq(15,(_,i)=>[...slot((i+1)/4),60+12*i,179]));
      box([430,143,53],30,59,18,"dark");disc(k,430,136,68,12,13,trial?"blue":"mint");
      mark("静止状態から試走",[430,136,76],"run");
    }else if(k.final&&a+b>0&&a+b<46){
      const rate=v=>[90+300*v/(a+b),192,57];
      box([240,195,52],313,13,16,"slate");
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
        k.slide("通過時間計",[X,161,54],"timer",seq(24,(_,i)=>[96+12*i,161,54,96+12*i,192]));
      }
    }
    if(k.phase){
      const origin=locked?72:87,X=m?240:origin,Y=m?135:87;
      block(k,[X,Y,0],38,41,31);
      if(!m){
        k.stand(origin,38,-27,202);rod([origin,38,-27],[origin,38,0],4,"steel");
        rod([origin,38,0],[origin,67,0],1.4,"dark");
      }
      k.pad("着脱式の荷物",[X,Y,15],k.tools.has("hoist")?"hoist":undefined,plane((u,v)=>[origin+(240-origin)*u,87+48*v,15],(u,v)=>[64+176*u,50+54*v]));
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
    // A projecting handgrip leaves the sliding body unobstructed,
    // even at the lowest release height.
    box([32,123,27],13,175,7,"dark");
    for(let j=0;j<=20;j++)box([32,177-j*6,31],j%5?6:11,1.4,2,"chalk");
    rod([47,y,28],[19,y,35],3.5,"brass");
    disc(k,20,y,35,10,11,"dark");disc(k,20,y,41,8,7,"brass");
    k.prism([[28,y-4],[38,y],[28,y+4]],36,2,"hot");
    for(const [a,b,m] of [[184,seam,pad],[seam,458,2]]){
      box([(a+b)/2,184,0],b-a,14,66,["steel","blue","violet"][m]);
      for(let x=a+5;x<b-3;x+=[22,13,7][m])box([x,176.5,0],2,1,63,"rubber");
    }
    for(const u of [184,323,450])box([u,202,0],16,24,57,"dark");
    scale(k,184,438,180,45,20,4);
    const target=184+50.8*(k.final?4:2.5*h/10);
    if(target<458){
      k.hoop([target,175,0],18,2,"sun",[0,1,0]);
      box([target,176,41],2.5,2,23,"hot");
    }
    if(k.final&&k.prior.length){
      box([184+50.8*old,175,39],3,7,21,"chalk");
      if(mixed)box([184+25.4*old,169,51],50.8*old,3,5,"violet");
    }
    const a=atan2(6*h,137),cx=f?x:47+10*sin(a),cy=f?166:y-10*cos(a);
    // This runner slides, so there is no rotational-energy term.
    beam([47-16*cos(a),y+4-16*sin(a),0],[47,y+4,0],8,53,"steel");
    if(f&&d>5.3)k.arrow([436,168,0],[469,168,0],3,"mint");
    else{
      box([cx,cy,0],30,20,36,"mint",f?0:a);
      disc(k,cx,cy,19,5,2,"dark");
      disc(k,cx,cy,21,2.5,2,"chalk");
    }
    if(f){
      k.path([[47,y-6,19],[184,172,19],[x,172,19]],1.3,"ray");
      for(let j=0;j<=4;j++){
        const z=184+photo(j/4)*50.8;
        if(z<455)k.ball([z,172,19],3,"mint");
      }
    }
    k.slide("上端の高さ調整部",[20,y,44],mixed?"height":"rise",[[20,57,44,21,58],[20,159,44,21,160]]);
    mark("交換式摩擦マット",[(184+seam)/2,177,-14],"mat");
    mark("台車",[cx,cy,0],k.final?"release":"sample");
    if(mixed){
      for(const s of [-1,1])rod([seam,174,31*s],[seam,117,31*s],2,"chrome");
      rod([seam,117,-31],[seam,117,31],2,"blue");
      box([seam,117,31],15,10,10,"steel");
      rod([seam,123,31],[seam,135,31],4,"blue");
      k.slide("継ぎ目の速度ゲート",[seam,117,31],"splice",[.5,3.75].map(v=>[184+50.8*v,117,31,184+50.8*v,134]));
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
      const lock=37+7*f;
      k.coil(p(26,17),p(lock,17),6,6,.85,"copper");
      rod(p(lock,17),p(134,17),1.6,"dark");rod(p(134,0),p(134,22),4,"steel");
      rod(p(lock,17,-7),p(lock,17,7),3.3,"brass");
      rod(p(159,0,-36),p(159,0,36),6,"brass");
      k.arrow(p(20,44),p(20+11*f,44),2.4,"sun");
      k.arrow(p(0,3,29),p(8*fr,3,29),2.6,abs(fr)>limit?"laser":"glow");
      if(clip!=null){
        const tip=t=>[220+222*cos(rad(t)),120-222*sin(rad(t)),35];
        k.path(seq(42,q=>tip(q*42-21)),2.5,"steel");
        for(let j=-6;j<=6;j++){
          const p=tip(j*3);
          rod(p,[220+(j%3?228:232)*cos(rad(j*3)),120-(j%3?228:232)*sin(rad(j*3)),35],1.3,j===0?"hot":"slate");
        }
        const base=tip(-21);
        rod(base,[base[0],215,35],3,"slate");
        rod([base[0],215,35],[422,215,35],3.7,"steel");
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
      mark("固定した引く力",p(lock,17,7));
      return;
    }
    const p=(s,h=0,z=0)=>[48+.8660254*s-h/2,209-.5*s-.8660254*h,z];
    beam(p(0,-5),p(327,-5),10,74,"wood");
    for(const z of [-27,27]){
      beam(p(311,-8,z),[324,216,z],10,8,"slate");beam(p(127,-8,z),[324,213,z],6,5,"steel");
    }
    block(k,p(105,21),57,40,46,"slate",-PI/6);
    rod(p(132,22),p(140,22),2,"dark");
    k.coil(p(140,22),p(151+7*f,22),6,6,.85,"copper");
    beam(p(158,20,-18),p(318,20,-18),12,6,"slate");
    for(let j=0;j<=22;j++){
      const s=161+7*j;
      rod(p(s,19,-14),p(s,j%5?24:29,-14),j%5?.8:1.35,"chalk");
    }
    for(const s of [161,315])rod(p(s,0,-18),p(s,20,-18),2.3,"steel");
    rod(p(161+7*f,20,-14),p(161+7*f,34,-14),1.6,"hot");
    const eye=p(161+7*f,22);
    k.hoop(eye,9,2.2,"chrome");
    const friction=9.8-f,valid=abs(friction)<=9.8*cos(PI/6);
    beam(p(5,-4,39),p(192,-4,39),13,3,"dark");
    k.arrow(p(105,-4,44),p(105+8*friction,-4,44),2.4,valid?"glow":"red");
    k.arrow(p(105,48),p(105+6*f,48),2,"sun");
    k.stand(395,142,8,215);box([395,112,9],61,51,32,"dark");
    disc(k,395,112,29,16,17,"slate");
    disc(k,395,112,38,10,5,m?"glow":"rubber");
    disc(k,395,112,41,11,5,"glass");
    k.hoop([395,112,42],12,1.7,"chrome");
    for(let i=0;i<2;i++)k.ball([381+23*i,82,12],6,m&(1<<i)?"glow":"rubber");
    k.slide("引き輪",eye,"ring",[0,154].map(v=>[...p(161+v,22),38+(152+v)*cos(PI/6),212-(152+v)/2-18*cos(PI/6)]));mark("記録カメラ",[395,112,44],"record");
    mark("接触面",p(105,0,28));
  });

  solid("table-hanger",(k,[n,r,pin])=>{
    const {box,rod,mark}=k;
    // The 5 kg system starts moving only when n/5 > .3(5−n/5).
    // Once released, a = g(n/5−.25(5−n/5))/5. Freeze the early
    // experiment at 0.8 s so even fifteen plates stay on the ruler.
    const moving=n>=6,a=moving?.49*(n-5):0;
    const cm=k.final?r:50*a*(r?.8:0)**2;
    const slide=moving?.48*cm:0,x=79+slide,y=94+slide;
    k.view(-19,17,[222,138,0],439);
    k.baseplate(225,222,430,138);
    box([188,76,0],325,12,59,"wood");
    for(const u of [43,319])box([u,152,0],16,140,48,"slate");
    pulleyFrame(k,352,69,0,12,220);
    box([x,58,0],78,23,40,"mint");
    box([x+38,57,0],8,9,22,"slate");
    disc(k,x+38,57,14,5,8,"brass");
    // The two scales use the same centimetres. A fixed witness at
    // the left stays behind after the trolley moves.
    if(!k.final){
      rod([79,84,32],[172,84,32],2.5,"dark");
      for(let j=0;j<=19;j++)box([79+4.8*j,84,35],1.2,j%5?4:8,1,j%5?"steel":"chalk");
      // The moving cursor sits inside a fork at zero travel.
      // Keep their front faces distinct for both renderers.
      for(const sign of [-1,1])box([79+sign*3,84,36],1.75,16,2,"blue");
      box([79,76,36],7.75,1.7,2,"blue");
      box([x,84,38],2.7,11,2,"mint");
    }
    // The monitor remains blank until release or an actual gate
    // crossing. The gate setting itself is independent of the motion.
    const time=k.final?moving?sqrt(.02*cm/a):null:r?.8:null;
    box([191,112,34],224,27,11,"dark");
    rod([191,82,21],[191,112,31],4,"steel");
    engrave(k,136,112,41,(k.final?cm:Number(cm.toFixed(2)))+"cm",1.53,"chalk");
    engrave(k,245,112,41,time==null?"−":time.toFixed(2)+"s",1.64,"glow");
    box([397,147,-10],18,141,11,"dark");
    for(let j=0;j<=10;j++)box([396,94+j*9.6,-4],j%5?8:13,1.5,1.5,"steel");
    rod([364,y,0],[395,y,0],1.6,"hot");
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
      for(const X of [88,293])box([X,198,36],10,46,9,"steel");
      for(let j=0;j<15;j++)box([93+14*j,155,44],11,23,5,j<15-n?"blue":"hot");
      rod([83,174,47],[306,174,47],2,"steel");
      box([divider,156,50],4,42,6,"brass");k.ball([divider,174,50],5,"brass");
      k.slide("可動光電ゲート",[meter,46,26],"gate",[[79,46,26,44,138],[170.2,46,26,424,138]]);
      k.slide("分銅の配分",[divider,174,50],"split",[[86,174,50,60,204],[282,174,50,368,204]]);
    }else{
      const sensor=pin!=null;
      mark("台車の分銅",[x,42,0],sensor?"return":"up");mark("つりかごの分銅",[364,y+29,0],sensor?"load":"down");
      mark("解放点",[x+38,57,18],"go");
      if(sensor){
        const X=t=>64+8*t,H=n*9.8/5,T=H-r*n*a/5,lamp=T>pin+1e-9;
        // Tension switch with stationary and live witnesses.
        box([184,164,32],266,58,15,"dark");
        for(const j of [60,308])box([j,202,32],9,38,11,"steel");
        for(let j=0;j<=30;j++)box([X(j),158,41],1.4,j%5?6:12,2,"chalk");
        rod([64,146,43],[X(T),146,43],2.5,lamp?"mint":"blue");
        box([X(H),145,46],2,12,2,"chalk");
        box([X(T),147,48],3,14,2,"hot");
        rod([64,176,48],[304,176,48],2,"chrome");
        engrave(k,310,165,45,"N",1.2,"chalk");
        box([X(pin),164,51],3,32,3,"brass");k.ball([X(pin),177,52],6,"brass");
        disc(k,288,113,42,8,4,lamp?"glow":"slate");
        k.slide("張力スイッチ",[X(pin),177,52],"switch",[[64,177,52,49,210],[304,177,52,409,210]]);
      }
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
      for(let j=0;j<=60;j+=10){
        const p=point(j);
        rod(p,[147+.86*(p[0]-147),126+.86*(p[1]-126),76],1.55,"chalk");
      }
      for(let j=5;j<=60;j+=10){
        const p=point(j);
        rod(p,[147+.91*(p[0]-147),126+.91*(p[1]-126),76],1.2,"chalk");
      }
      rod([147,126,76],point(t),2.1,delayed?shot&&run.last>run.off?"red":"brass":a*2===b?"mint":"brass");
      disc(k,147,126,77,4,4,"chrome");
      engrave(k,147,147,76,(t/100).toFixed(2)+"s",1,"chalk");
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
      const under=40*length,Y=46+under;
      const start=262-160+under;
      // The edge scale is behind the chain, at one graduation per link.
      box([278,129,z-9],24,176,4,"ceramic");
      for(let j=0;j<=16;j++){
        box([j%4?270:272,46+j*10,z-6],j%4?6:10,1.8,2,"slate");
        if(!(j%4))engrave(k,283,46+j*10,z-6,j/4,.91,"dark");
      }
      // At the last link there is no horizontal run left. The
      // corner never folds backwards past the unsupported end.
      k.path([[start,46,z],[262,46,z],[262,Y,z]],3.1,"dark");
      for(let j=0;j<=16;j++){
        const u=10*j-(160-under),pt=[262+min(0,u),46+max(0,u),z];
        k.ball(pt,4.85,u>0?"hot":"mint");
      }
      k.hoop([262,Y,z],8.4,1.9,"brass");
      const X=i?390:339;
      k.stand(X,Y,z,217);box([X,Y,z],36,24,23,"dark");
      rod([X-17,Y,z],[X-31,Y,z],10,"steel",8);
      rod([X-31,Y,z],[X-34,Y,z],7,i?"hot":"blue");
      const missed=i&&delayed&&shot&&run.last>run.off;
      disc(k,X,Y,z+12,7.5,4,"steel");
      disc(k,X,Y,z+15,5,4,missed?"laser":k.final?shot?"glow":"brass":b?"glow":"blue");
      if(k.final||b)rod([262,Y,z],[X-34,Y,z],.8,i?"sun":"ray");
      if(delayed){
        if(i)mark("第 2 シャッター",[X,Y,z+12],"shoot");
        else k.slide("第 1 シャッター",[X,Y,z+12],"beam",[1.5,3].map(h=>[X,46+40*h,z+12,260,42+44*h]));
      }else if(k.final)k.slide(i?"第 2 シャッター":"第 1 シャッター",[X,Y,z+12],i?"last":"first",
        seq(30,u=>[X,46+40*Math.cosh(sqrt(9.8/4)*1.2*u),z+12,64+360*u,63+101*i]));
      else mark("加速度計",[X,Y,z+12],"chip");
      if(!k.final)k.slide("つり下がった鎖の端",[262,Y,z],"end",[[262,56,z,268,53],[262,196,z,268,207]]);
    }
  });

  solid("friction",(k,[F,m,c,lift])=>{
    if(k.final&&lift!=null){
      const {rod,box,mark}=k,torn=m===2,N=10-lift,depth=24;
      k.view(-7,11,[229,112,0],470);k.baseplate(232,207,434,146);
      box([230,188,0],401,36,87,"wood");
      block(k,[94,142,0],76,55,48,"blue");k.hoop([139,141,0],7,2,"brass");
      const carrier=(a,b)=>[143+13*a,141-13*b,depth];
      box([208,76,-5],145,145,9,"dark");
      for(const a of [153,265])rod([a,57,-6],[a,171,-6],3,"steel");
      for(let i=0;i<=10;i++){
        const mat=i%5?"slate":"steel";
        rod([143+13*i,11,1],[143+13*i,141,1],.72,mat);
        rod([143,141-13*i,1],[273,141-13*i,1],.72,mat);
      }
      k.path(seq(24,t=>[143+104*cos(t*PI/2),141-104*sin(t*PI/2),3]),1.3,"red");
      const p=carrier(F,lift),hook=carrier(0,0);
      rod([139,141,0],hook,2.1,"brass");
      if(torn)k.path([hook,[149,146,24],[143,151,24],[149,156,24]],2,"red");
      else{
        rod(hook,p,2.2,"mint");
        rod(hook,carrier(F,0),1.3,"brass");rod(carrier(F,0),p,1.3,"brass");
        k.arrow([94,169,28],[94,169-7*N,28],2,"blue");
        k.arrow([57,160,28],[57-8*N*.4,160,28],2,"laser");
      }
      k.hoop(p,10,2.8,torn?"red":"brass");
      box([362,75,-10],137,94,10,"dark");for(const a of [310,400])k.stand(a,75,-10,170);
      const plot=(a,b)=>[306+11*a,108-11*b,0];
      for(let j=0;j<=10;j++)rod(plot(j,0),plot(j,6),.72,j?"slate":"chrome");
      for(let j=0;j<=6;j++)rod(plot(0,j),plot(10,j),.72,j?"slate":"chrome");
      for(const [i,[f,m]]of k.prior.entries())k.hoop(plot(f,m?4:f),5.3,1.6,i?"sun":"blue");
      if(!torn)k.ball(plot(F,.4*N),4,"glow");
      k.stand(66,63,-11,170);box([66,49,-11],52,34,27,"slate");
      disc(k,66,49,8,12,14,"steel");disc(k,66,49,18,8,5,c?"glow":"dark");
      disc(k,365,151,4,17,15,"brass");k.path([[372,143,14],[357,151,14],[372,159,14]],2,"dark");
      k.pad("斜めに引くリング",p,"sling",plane((u,v)=>carrier(10*u,10-10*v),(u,v)=>[155+160*u,24+160*v]));
      mark("滑走時の写真に戻す",[365,151,14],"rewind");mark("写真記録",[66,49,18],"photo");
      return;
    }
    const {rod,mark,box}=k;
    const x=m===1?167:130,X=235+16*F;
    k.view(15,15,[228,123,0],455);
    k.baseplate(233,206,418,142);
    box([232,184,0],384,41,75,"wood");
    for(let i=0;i<29;i++)box([51+13*i,162,0],3,3,74,"slate");
    block(k,[x,134,0],76,55,48,"blue");
    k.hoop([x+46,136,0],8,2.2,"chrome");
    const end=m===2?x+64:X;
    rod([x+53,136,0],[end,136,0],2,"chrome");
    if(m===2)rod([X-29,148,0],[X,136,0],2,"dark");
    box([x+55,136,0],10,15,12,m===2?"red":"hot");
    k.hoop([X+11,136,0],11,2.3,"brass");
    if(m!==2)k.arrow([x+11,93,0],[x+11+14*F,93,0],2.4,"glow");
    k.arrow([x-23,158,23],[x-23-14*(m===1?4:m===2?0:min(F,6)),158,23],2.5,"laser");
    // Independent force coordinates: a released pull can return to
    // the same F while kinetic friction stays different from static.
    const plot=(x,y)=>[293+11*x,92-10*y,-47];
    box([348,61,-54],141,87,10,"dark");
    for(const x of [294,402])rod([x,99,-54],[x,205,-54],3.4,"slate");
    for(let i=0;i<=10;i++)rod(plot(i,0),plot(i,6),i?.62:1.3,i?"slate":"steel");
    for(let i=0;i<=6;i++)rod(plot(0,i),plot(10,i),i?.62:1.3,i?"slate":"steel");
    for(const [i,[f,p]]of k.prior.entries())k.hoop(plot(f,p===1?4:min(6,f)),5.5,1.4,i?"sun":"blue");
    if(m!==2){
      const fr=m===1?4:min(6,F),p=plot(F,fr);
      rod(plot(0,fr),p,1.2,"laser");
      rod(plot(F,0),p,1.2,"mint");
      k.ball(p,3.8,"glow");
    }
    // A carriage index remains visible at the ring when the seal tears.
    box([326,187,39],184,18,6,"dark");
    for(let i=0;i<=10;i++)box([246+16*i,187,43],i%2?1.4:2, i%2?6:11,2,i>8?"red":"chalk");
    k.prism([[X+6,177],[X+16,177],[X+11,185]],44,3,"hot");
    if(m===2)k.path([[x+64,136,0],[x+57,145,0],[x+67,151,0],[x+63,159,0]],1.8,"red");
    k.stand(82,81,-42,161);box([82,70,-40],51,32,27,"dark");
    disc(k,82,71,-24,12,14,"steel");disc(k,82,71,-17,8,4,c?"glow":"rubber");
    k.slide("引き輪",[X+11,136,0],"pull",[[246,136,0,40,72],[406,136,0,440,72]]);
    mark("力を制限する封印",[x+55,136,0],"repair");
    mark("写真記録",[82,71,-17],"photo");
  });


  solid("wall-friction",(k,[F,n,share=0,rack,test])=>{
    const {rod,box,mark}=k;
    k.view(-28,16,[249,133,0],377);
    k.baseplate(242,218,362,174);
    box([368,120,0],28,192,139,"slate");
    for(let j=0;j<17;j++)box([352,36+10*j,0],4,4,132,"steel");
    box([129,145,0],32,144,53,"dark");
    const y=n<0?173:102;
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
    const brace=k.final&&rack,theta=rad(share);
    if(n>=0&&(!brace||test)){
      const load=brace?35-5*sin(theta):20+5*n+share/2;
      // Pull both vectors clear of the wall ribs, keeping the same
      // Newton scale. The white crosspiece is the static-friction limit.
      k.arrow([352,122,82],[352,122-1.7*load,82],2.75,"mint");
      k.arrow([336,122,82],[336,122+1.7*load,82],2.75,"sun");
      box([352,122-.85*(brace?F+5*cos(theta):F),82],18,1.9,5,"chalk");
    }
    if(brace){
      const foot=t=>[317-66*cos(t),140+66*sin(t),74];
      rod([317,140,74],[317,140,35],4,"chrome");
      if(n>=0)rod([317,140,35],[338,135,35],4,"steel");
      rod([251,140,74],[251,217,74],3,"slate");
      rod([317,206,74],[317,217,74],3,"slate");
      k.path(seq(20,t=>foot(t*PI/2)),2.6,"slate");
      for(let i=0;i<=6;i++)k.ball(foot(PI*i/12),2.7,"steel");
      rod(foot(theta),[317,140,74],4,"chrome");
      k.coil(foot(theta),[317,140,74],7,7,1.6,"violet");
      k.ball(foot(theta),7,"hot");
      k.slide("つっかえ棒の脚",foot(theta),"brace",seq(24,u=>{
        const a=u*PI/2;
        return [...foot(a),286-70*cos(a),145+70*sin(a)];
      }));
      engrave(k,175,175,46,share,1.7,"uv");k.hoop([192,168,46],2,.8,"uv");
      box([175,175,41],43,23,8,"dark");
      box([337,210,4],39,9,120,"steel");
      if(!test){
        box([337,197,4],8,21,104,"chrome");box([337,192,4],25,5,110,"blue");
      }
      box([387,193,79],27,47,21,"slate");disc(k,387,175,94,11,12,test?"brass":"blue");
      mark("仮の台",[387,175,101],"support");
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
    // The calibrated screw shortens the pressure spring. A separate
    // follower runs down to the bare wall if the panel has fallen.
    const s=163+1.85*(F-40),end=n<0?341:315;
    rod([86,102,0],[s,102,0],7,"chrome");
    k.coil([145,102,0],[s,102,0],7.2,(s-145)/6,1.2,"slate");
    rod([s-5,102,0],[s,102,0],17,"brass");
    k.coil([s,102,0],[end,102,0],13,10,2.35,"copper");
    rod([end,102,0],[end+9,102,0],21,"dark");
    box([210,151,0],121,12,12,"dark");
    for(const X of [157,263])rod([X,155,0],[X,217,0],2.9,"steel");
    for(let j=0;j<=10;j++)box([163+9.25*j,151,7],1.7,j%2?5:10,1.5,"chalk");
    rod([s,114,0],[s,140,5],1.6,"brass");
    k.prism([[s-4,138],[s+4,138],[s,149]],6,3,"hot");
    k.hoop([87,102,0],29,3,"brass",[1,0,0]);
    for(let j=0;j<3;j++){
      const a=j*turn/3+.054*F;
      rod([87,102,0],[87,102+29*sin(a),29*cos(a)],2,"brass");
    }
    if(n>=0)k.arrow([157,58,11],[157+1.83*F,58,11],2.3,"ray");
    const handle=v=>[87,102+29*sin(turn/3+.054*v),29*cos(turn/3+.054*v)];
    k.ball(handle(F),5.5,"hot");
    k.slide("送りねじのハンドル",handle(F),brace?"trim":"press",seq(20,t=>[...handle(40+50*t),90+300*t,44]));
    if(k.tools.has("rack")){
      const at=j=>[385,186-37*j,81];
      rod(at(0),at(3),3,"chrome");rod([385,186,81],[385,218,81],3,"steel");
      box([411,134,78],25,148,8,"dark");
      for(let j=0;j<=3;j++)engrave(k,411,186-37*j,84,j,1.82,"chalk");
      box(at(n),21,12,17,"blue");
      k.slide("展示品の昇降台",at(n),"rack",[[...at(0),446,198],[...at(3),446,78]]);
      mark("展示板",[337,y-17,50],"reset");
      if(k.atlas)k.atlas(0,["展示用フック",[332,y+37,36]],2,1);
    }else if(!brace){
      mark("展示用フック",[332,y+37,36],"hang");
      mark("展示板",[337,y-17,50],"reset");
    }
  });

  solid("stacked-block-friction",(k,[t,v,slip,q,peak,...pulses])=>{
    const {box,rod,mark}=k;
    if(k.final&&t===-1){
      const on=v,off=slip,{bands,x,hi}=kit.studio.deliveryCam(k.prior[1],on,off);
      const X=d=>49+12.5*d,pos=X(q?x:0),target=X(10.5);
      k.view(-7,13,[232,118,0],475);k.baseplate(232,212,435,144);
      runway(k,30,245,92,-9);
      for(const x of [44,224])box([x,154,-12],13,98,26,"slate");
      trolley(k,pos,92,-9,"blue",45,.89);block(k,[pos,54,-9],26,26,27);
      fork(k,target,92,-9,"hot");scale(k,49,X(14),98,30,14);
      box([146,151,11],186,81,12,"dark");
      for(const [i,F]of bands.entries())box([69+14*i,181-2.5*F,20],12,5*F,4,F===hi?"hot":"blue");
      for(let j=0;j<=3;j++)box([62+56*j,184,24],2,9,2,"chalk");
      const pt=(r,i,z)=>[351+r*sin(i*PI/6),109-r*cos(i*PI/6),z];
      disc(k,351,109,-4,91,15,"slate");disc(k,351,109,5,86,7,"dark");
      for(const radius of [80,42])k.hoop([351,109,11],radius,2,"steel");
      for(const [i,f]of bands.entries()){
        k.path(seq(4,t=>pt(61,i+t,13)),5,f===hi?"hot":"blue");
        rod(pt(42,i,11),pt(83,i,11),i%4?.92:1.65,"chalk");
      }
      k.prism([[344,10],[358,10],[351,22]],13,4,"hot");
      for(const [i,r,key,label]of [[on,80,"fast","外周で高出力に切替"],[off,42,"slow","内周で低出力に切替"]]){
        const high=key==="fast",h=high?90:50;
        rod(pt(r,i,12),pt(r,i,33),6,high?"brass":"blue");k.ball(pt(r,i,33),8,high?"hot":"blue");
        k.slide(label,pt(r,i,33),key,dial(351,109,33,r,0,turn,t=>[369+h*sin(turn*t),114-h*cos(turn*t)]));
      }
      disc(k,351,109,15,16,14,q?"glow":"brass");
      mark("1 周させる",[351,109,24],"round");
      return;
    }
    // One-second pulses determine centre-of-mass travel independently
    // of slip. Offset the two bodies in inverse proportion to their
    // masses if they separate. That gap is schematic, not a speed.
    const d=pulses.reduce((s,F,i)=>s+F/4*(t-i-.5),0);
    const x=134+15*d+(slip?7.75:0);
    k.view(-10,14,[238,90,0],478);
    k.baseplate(240,203,418,154);
    runway(k,51,434,146,-22,21);
    for(const X of [75,410])box([X,181,-22],22,41,54,"slate");
    box([x,132,-22],137,21,61,"blue");
    box([x,119,-22],130,6,55,"rubber");
    block(k,[x-(slip?31:0),93,-22],58,46,45);
    if(!slip)k.arrow([x,132,12],[x+9*v,132,12],2.7,"glow");
    // The upper body's required friction is a quarter of the pulse.
    // Bars and prediction share the same scale, 16 units per newton.
    box([346,19,-66],131,106,10,"dark");
    for(const X of [296,396])rod([X,67,-66],[X,202,-66],3.4,"slate");
    for(let i=0;i<3;i++){
      const F=pulses[i]||0,X=325+30*i;
      box([X,18,-59],18,80,3,"slate");
      box([X,58-2*F,-56],16,4*F,4,F>15.68?"red":"mint");
      engrave(k,X,65,-58,i+1,1.02,"chalk");
    }
    for(let j=0;j<=5;j++)engrave(k,299,58-16*j,-59,j,1.21,"chalk");
    rod([308,58-16*q,-52],[402,58-16*q,-52],1.4,"ray");
    if(t)rod([308,58-4*15.68,-53],[402,58-4*15.68,-53],1.5,"sun");
    rod([x-91,132,-22],[x-68,132,-22],17,"steel",7);
    if(t)rod([x-91,132,-22],[x-95-9*(pulses.at(-1)||0)/4,132,-22],12,"sun",0);
    box([241,187,43],319,29,55,"dark");
    for(let i=0;i<4;i++){
      const X=119+78*i,c=["mint","blue","hot","red"][i];
      disc(k,X,187,71,12,8,"steel");disc(k,X,187,76,10,5,c);
      for(let j=0;j<=i;j++)box([X-4*i+j*8,172,45],4,2,15,c);
      engrave(k,X+31,187,72,4*(i+1)+"N",1.35,"chalk");
      mark(["推力 1 段目","推力 2 段目","推力 3 段目","推力 4 段目"][i],[X,187,79],"jet"+i);
    }
    box([61,188,43],39,30,34,"slate");
    knob(k,61,187,61,12,(q-2.5)*.88,"brass");
    for(let i=0;i<=10;i++){
      const a=(i-5)*.44;
      box([61+17*sin(a),187-17*cos(a),61],1.4,4,2,"chalk",a);
    }
    const a=(q-2.5)*.88;
    k.slide("静止摩擦力の予測ダイヤル",[61+11*sin(a),187-11*cos(a),73],k.final?"limit":"forecast",
      dial(61,187,73,11,-2.2,2.2,t=>[145+200*t,22]));
    box([417,189,42],19,39,21,"dark");
    for(let j=0;j<3;j++)k.ball([417,180+9*j,54],4,j<t?(pulses[j]>15.68?"laser":"glow"):"dark");
  });

  solid("two-rope-equilibrium",(k,[a,b,m,h=3,offset])=>{
    const free=k.final&&offset!=null,lx=240+36*(offset??0);
    const load=free?kit.studio.fixtureLoad(k.prior[0],h,offset,m):null;
    const {box,rod,mark}=k,s=k.final?36:40,y=42+s*h;
    k.view(11,12,[240,120,0],480);
    for(const x of [21,459]){
      box([x,240,0],32,11,85,"dark");
      rod([x,235,-18],[x,27,-18],5,"steel");
      k.beam([x,192,-18],[x,235,37],5,8,"slate");
    }
    box([240,26,-10],461,11,31,"wood");
    rod([25,37,0],[456,37,0],3,"chrome");
    // A reading belongs to the rope. Only for symmetric attachment
    // points are the vertical components both half the fixture weight.
    for(let i=-20;i<=20;i++){
      const x=240+s*i/4;
      box([x,26,6],1.4,i%4?5:10,2,i===0?"hot":"ceramic");
    }
    if(k.final){
      box([240,107,-9],10,135,6,"slate");
      for(let j=0;j<=7;j++)box([240,42+18*j,-5],j%2?6:10,1.6,2,"steel");
    }
    for(const d of [-1,1]){
      const x=240+s*(d<0?-a:b);
      box([x,31,0],18,17,21,"brass");
      k.hoop([x,42,0],6,1.7,"steel");
      const V=free?load.V(d):(40+20*m)*(d<0?b:a)/(a+b),H=free?load.H:V*(d<0?a:b)/h;
      const col=d<0?"mint":"hot",X=240+174*d;
      rod([x,42,0],[lx,y,0],free&&d<0?1.32:2.25,col);
      disc(k,x,31,12,5,4,"chrome");
      box([X,8,-9],83,23,18,"dark");
      engrave(k,X,8,1,hypot(V,H).toFixed(1)+"N",1.54,d<0?"glow":"sun");
      if(free){
        const lim=d<0?20:load.limit,T=hypot(V,H);
        box([X,25,11],78,6,5,"dark");
        const width=min(T/lim,1)*76;
        box([X-38+width/2,25,15],width,4,3,T>lim+1e-9?"red":"mint");
        const anchor=[X+28*d,62,21],end=[anchor[0]-d*1.7*H,62,21],tip=[end[0],62+1.7*V,21];
        rod([anchor[0]-25.5*d,55,20],[anchor[0]-25.5*d,69,20],1.1,"chalk");
        k.arrow(anchor,end,1.8,"blue");k.arrow(end,tip,1.7,"steel");k.arrow(anchor,tip,1.8,col);
      }else if(k.final){
        const elbow=[x-.92*d*H,42,25];
        k.arrow([x,42,25],elbow,1.5,"blue");
        k.arrow(elbow,[elbow[0],42+.92*V,25],1.5,"chrome");
        k.arrow([x,42,25],[elbow[0],42+.92*V,25],1.6,d<0?"mint":"hot");
      }
      if(!k.final)k.slide(d<0?"左の留め具":"右の留め具",[x,38,6],d<0?"left":"right",
        [20,200].map(v=>[240+d*v,38,6,240+d*v,47]));
    }
    k.hoop([lx,y,0],7,2.1,"brass");
    rod([lx,y+5,0],[lx,y+14,0],4,"dark");
    rod([lx,y+12,0],[lx,y+31,0],9,"blue",28);
    k.hoop([lx,y+31,0],28,1.5,"brass",[0,1,0]);
    k.ball([lx,y+31,0],13,"sun");
    const w=m?[lx,y+66,0]:[394,242,16];
    if(m)for(const d of [-1,1])rod([lx+d*22,y+31,0],[lx,y+46,0],1.4,"copper");
    bell(k,...w,14,"brass");
    if(!m)box([394,245,16],56,6,44,"dark");
    if(free)k.pad("照明を移動",[lx,y+23,16],"lamp",plane((u,v)=>[199.5+81*u,90.2+104.4*v,16],(u,v)=>[199.5+81*u,92.2+104.4*v]));
    else k.slide("ランプシェード",[lx,y+23,16],k.final?"sag":undefined,[.7,3.6].map(v=>[240,65+36*v,16,240,67+36*v]));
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
      box([264,28,-51],357,23,11,"dark");
      for(let j=0;j<=10;j+=2)engrave(k,104+32*j,26,-44,j===10?"10m":j,1.42,"steel");
      for(let i=0;i<=10;i++)box([104+32*i,42,-46],2,i%2?6:14,4,"brass");
      box([gate,42,-51],31,18,20,"violet");
      rod([gate,42,-51],[gate,42,32],4,"steel");
      rod([gate,42,32],[gate,61,32],9,"slate",6);
      rod([gate,61,32],[gate,124,32],1.4,"laser");
      block(k,[gate,103,0],49,48,38);
      box([gate+36,98,20],62,20,5,"dark");
      engrave(k,gate+36,98,24,(4-min(t,2)).toFixed(2)+"m/s",1.12,"chalk");
      rod([zero,126,24],[gate,126,24],2,"mint");
      box([tag,122,32],18,8,12,"hot");
      const belt=2*t,drive=b=>[380-32*b,167,48];
      for(let j=-2;j<13;j++){
        const X=drive(belt-j)[0];
        if(X>=31&&X<=449)box([X,170,0],3,2,74,"blue");
      }
      rod([145,167,42],[384,167,42],1.7,"chrome");
      box(drive(belt),14,13,22,"brass");
      k.slide("戻り側のベルトを引く",drive(belt),"return",[.5,7].map(b=>[...drive(b),380-32*b,209]));
      box([50,89,47],65,55,7,"dark");
      for(const j of [-1,0,1]){
        const h=t+.5*j,Y=89+15*j;
        rod([30,Y,52],[70,Y,52],1.4,"slate");
        if(h>=0)rod([30,Y,54],[30+19*(h<2?2*h-h*h/2:2),Y,54],j?1.4:2.4,j?"steel":"mint");
      }
      k.slide("ベルトの磁石",[tag,122,32],"scratch",[-96,96].map(d=>[zero+d,122,32,zero+d,147]));
      box([240,201,43],394,28,20,"dark");
      for(const sign of [-1,1]){
        const x=240+sign*168;
        disc(k,x,201,57,12,9,sign===dir?"hot":"steel");
        k.arrow([x-sign*6,201,64],[x+sign*6,201,64],1.4,"dark");
        mark(sign<0?"乗り始めに左向き":"乗り始めに右向き",[x,201,64],sign<0?"backward":"forward");
      }
      k.arrow([240,201,56],[240+dir*42,201,56],2.1,"sun");
      engrave(k,139,201,55,"2m/s",1.44,"ray");
    }else{
      line(131,171,"mint",4);line(347,171,"blue",2);
      box([230,193,39],139,43,25,"dark");
      for(let j=-4;j<=4;j++){
        const p=v=>[230+v*sin(j*.5),194-v*cos(j*.5),53];
        rod(p(15),p(19),1.26,j?"steel":"chalk");
      }
      knob(k,230,194,53,11,w*.5);
      // The dial predicts a *change*, not the speed of either belt.
      engrave(k,190,194,53,"Δv",1.84,"chalk");
      engrave(k,274,194,53,(w>0?"+"+w:w)+"m/s",1.25,"sun");
      for(const i of [0,1]){
        const x=131+216*i;
        box([x,164,41],57,18,8,"dark");
        engrave(k,x,164,46,(4-2*i)+"m/s",1.45,i?"ray":"glow");
      }
      k.slide("速度差の予測ダイヤル",[230+10*sin(w*.5),194-10*cos(w*.5),65],"change",dial(230,194,65,10,-2,2,t=>[176+128*t,24]));
      block(k,[131,103,0],55,48,39);
      box([131,103,23],48,21,5,"dark");
      engrave(k,131,103,27,"1m/s",1.38,"chalk");
      rod([66,73,8],[196,73,8],1.2,"steel");
      for(const X of [66,196])rod([X,73,8],[X,127,8],2.1,"slate");
      k.arrow([131,73,8],[131+65*dir,73,8],2.6,"sun");
      k.ball([131+65*dir,73,8],5,"hot");
      k.slide("荷物に働く力",[131+65*dir,73,8],"force",[-1,1].map(d=>[131+d*65,73,8,133+d*60,67]));
    }
  });

  solid("atwood",(k,[a,m,l=0,r=0,read])=>{
    const {box,rod,mark}=k;
    k.view(24,16,[234,120,0],331);
    k.baseplate(240,221,254,136);
    pulleyFrame(k,240,65,0,48,220);
    k.path([[192,120,0],...seq(32,t=>[240-48*cos(t*PI),65-48*sin(t*PI),0]),[288,120,0]],2.25,"slate");
    if(k.final){
      k.hoop([240,65,10],44,6.7,"copper");
      for(let i=-4;i<=4;i++){
        const a=1.23*i/4,p=t=>[240+t*sin(a),65-t*cos(a),17];
        rod(p(37),p(42),i?1.4:2.2,i?"steel":"chalk");
      }
      const room=min(l+r,100-l-r);
      if(room>=10){
        const p=t=>[240+42*sin(t),65-42*cos(t),21],c=p(1.23*(r-l)/room);
        rod([240,65,17],c,2.8,"brass");k.ball(c,5.8,"hot");
        k.slide("張力の配分指針",c,"rim",seq(24,t=>{
          const q=2.46*t-1.23;
          return [...p(q),240+45*sin(q),75-45*cos(q)];
        }));
      }
      k.arrow([240,85,20],[240+1.75*(r-l),85,20],2,"hot");
      if(m){
        disc(k,240,65,26,9,8,read?k.won?"mint":"red":"blue");
        mark("糸の拘束条件を確かめる",[240,65,31],"check");
        if(read){
          box([240,136,37],45,48,8,"dark");
          for(const [j,value]of [l/(10*a)-1,(r-l)/40,1-r/(10*(8-a))].entries())
            engrave(k,240,122+14*j,42,Number(value.toFixed(3)),1.14,["glow","sun","ray"][j]);
        }
      }
    }
    for(const [i,n] of [a,8-a].entries()){
      const x=i?288:192,c=i?"hot":"mint";
      rod([x,118,0],[x,193,0],2,"steel");
      rod([x,194,0],[x,199,0],21,"steel");
      for(let j=0;j<n;j++)rod([x,193-9*j,0],[x,185-9*j,0],17,c);
      const key=k.final?i?"rightT":"leftT":i?"r":"l";
      const X=x+40*(i?1:-1);
      box([X,141,8],20,154,10,"dark");
      rod([X,211,8],[X,222,8],7,"steel");
      if(k.final){
        // One state unit is 0.98 N. Each long graduation covers three
        // 1/6-weight steps or five steps on the original scale.
        const u=i?r:l,Y=194-2.5*u;
        for(let j=0;j<=10;j++)box([X,194-12.5*j,14],j%2?9:15,1.4,2,"steel");
        k.arrow([X,194,19],[X,Y,19],2.15,c);
        k.ball([X,Y,19],3.7,c);
        box([X,51,8],63,24,10,"dark");
        engrave(k,X,51,14,(.98*u).toFixed(2)+"N",1.20,i?"sun":"glow");
        k.slide(i?"右の糸の張力":"左の糸の張力",[X,Y,19],key,
          [0,50].map(v=>[X,194-2.5*v,19,i?338:142,187-3*v]));
      }else{
        for(let j=-3;j<=3;j++)box([X,142+j*16,14],j?10:17,j?1.7:2.7,2,"steel");
        const target=[X,142+16*(n-4),18];
        k.arrow([X,142,18],target,2.4,c);
        k.ball(target,3.7,c);
        engrave(k,X,83,14,n,1.9,i?"sun":"glow");
        k.slide(i?"右の皿":"左の皿",[x,193-9*n,17],i?"pileR":"pileL",
          [1,7].map(v=>[x,193-9*v,17,x,185-10*v]));
      }
    }
    if(!k.final){
      disc(k,240,65,16,10,8,m?"mint":"blue");
      if(m){
        box([240,129,26],66,20,8,"dark");
        engrave(k,240,129,31,Number((m*(8-m)*9.8/4).toFixed(2))+"N",1.28,"ray");
      }
      mark("滑車",[240,65,20],"store");
      if(k.atlas)k.atlas(["左の皿",[192,192,12]],["右の皿",[288,192,12]],2);
    }else if(!m)mark("滑車",[240,65,10]);
  });

  solid("newton3",(k,[a,b,shot,i=6,F=10,delay,drawn])=>{
    const timed=k.final&&delay!=null;
    const {box,rod,mark}=k;
    k.view(-14,12,[237,124,0],466);
    k.baseplate(240,213,442,138);
    runway(k,35,445,191,20);
    const left=204-14*a,right=276+14*b,run=k.final?(timed?2*delay:4)*shot:min(a/2,b);
    const Y=k.final?121:62;
    for(const x of [40,440])k.stand(x,Y,-36,213);
    rod([40,Y,-36],[440,Y,-36],4,"chrome");
    if(!k.final){
      for(const sign of [-1,1]){
        const zero=240+36*sign;
        box([zero+sign*70,Y-8,-36],154,15,11,"dark");
        for(let j=0;j<=10;j++)box([zero+14*j*sign,Y-8,-29],1.8,j%2?6:11,2,"steel");
      }
    }
    if(k.final){
      // The inverted trace is a prediction on the monitor. Only release
      // writes the independent load-cell trace on top of that prediction.
      box([238,61,-55],214,112,12,"slate");
      box([238,61,-48],200,99,4,"dark");
      const at=(j,F)=>[142+24*j,61-.88*F,-42];
      for(let j=0;j<=8;j++)rod(at(j,-50),at(j,50),.73,"steel");
      for(let n=-4;n<=4;n++)rod(at(0,10*n),at(8,10*n),n?.68:.94,"steel");
      k.path([at(0,0),at(3,-40),at(8,0)],2,"mint");
      if(!timed||drawn)k.path([at(0,0),at(i,F),at(8,0)],1.9,"hot");
      if(shot)k.path([at(0,0),at(3,40),at(8,0)].map(([x,y,z])=>[x,y,z+2.2]),1,"chalk");
      if(timed){
        const cursor=at(0,0);
        k.ball(cursor,5,"hot");
        k.pad("右の車が受ける力を描く",cursor,"trace",plane((u,v)=>at(8*u,50-100*v),(u,v)=>[142+192*u,20+90*v]));
        const tick=s=>[69+72*s,203,63];
        box([162,202,55],196,19,11,"dark");
        for(let j=1;j<=25;j++)box(tick(j/10),1,j%5?6:13,1,"steel");
        box(tick(delay),9,16,6,"brass");
        k.slide("撮影までの時間",tick(delay),"delay",[.1,2.5].map(s=>[...tick(s),102+100*s,220]));
        box([340,201,55],119,27,13,"slate");
        engrave(k,320,201,63,delay.toFixed(1)+"s",1.49,"ray");
        disc(k,376,201,68,9,14,drawn?"red":"steel");
        mark("ばねを放して撮影",[376,201,77],"fire");
      }else{
      k.ball(at(i,F),4.2,"hot");
      k.pad("右の力の予測",at(i,F),"reaction",plane((u,v)=>at(1+6*u,50-100*v),(u,v)=>[166+144*u,20+90*v]));
      box([(left+right)/2,Y,8],right-left,8,17,"mint");
      k.slide("連動式カメラバー",[(left+right)/2,Y,8],"rig",[[184,Y,8,184,138],[296,Y,8,296,138]]);
      k.coil([228-112*shot,171,20],[252-84*shot,171,20],5,6,1.3,"copper");
      box([240,202,58],37,19,24,"dark");disc(k,240,201,70,7,6,"red");
      mark("連動シャッター",[240,201,74],"spring");
      }
      if(timed)k.coil([228-28*run,171,20],[228-28*run+(shot?28:24),171,20],5,6,1.3,"copper");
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
      rod([x,Y+30,20],[x,hit?156:182,20],1.38,active?"blue":"haze");
      k.ball([x,Y+9,36],3,active?(hit?"glow":"laser"):"rubber");
      k.hoop([x,Y+27,20],10,1.4,"chrome",[0,1,0]);
      if(!k.final){
        box([x,Y+10,36],34,18,4,"slate");
        engrave(k,x,Y+10,39,hit?run+"s":"−",1.04,hit?"glow":"steel");
        k.ball([x,Y-4,28],4,hit?"glow":"laser");
      }
      if(!k.final)k.slide(j?"右カメラ":"左カメラ",[x,Y+15,26],j?"stationR":"stationL",
        (j?[290,416]:[64,190]).map(v=>[v,Y+15,26,v,70]));
    }
    if(!k.final)mark("密封おもり",[276+14*run,162,20]);
  });

  solid("torque-equilibrium",(k,[a,b,s,F=3,aux,part=0])=>{
    const {box,rod,mark}=k,p=240+38*s,M=4-2*a-3*b+6*s-(k.final&&aux!=null?F*part/12*(s-aux):0);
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
    // Positive torque is anticlockwise. A straight horizontal arrow
    // on the rod can instead be read as an additional applied force.
    const sweep=Math.sign(M)*min(2.5,.67+.10*abs(M));
    const point=u=>[p-39*sin(sweep*u),76-39*cos(sweep*u),26];
    if(M){
      k.path(seq(16,u=>point(.5*u-.5)),1.8,"ray");
      k.arrow(point(0),point(.45),1.9,"ray");
    }else k.hoop([p,82,27],11,2.2,"glow");
    box([240,62,7],410,13,19,"dark");
    for(let j=-5;j<=5;j++)engrave(k,240+j*38,62,17.5,j,1.1,"chalk");
    if(k.final&&aux!=null){
      const x=240+38*aux,left=F*part/12;
      box([x,179,-16],38,20,31,"blue");
      rod([x,173,-16],[x,114,-16],8,"chrome");
      k.prism([[x-15,119],[x+15,119],[x,83]],-11,20,"blue");
      for(const [X,v,c]of [[x,left,"ray"],[p,F-left,"sun"]]){
        k.arrow([X,79,27],[X,79-5*v,27],2.3,c);
        box([X,127,28],37,16,11,"dark");
        engrave(k,X,127,35,Number(v.toFixed(2)),1.12,c);
      }
      const at=s=>[324+84*s,176,62];
      rod(at(-3),at(0),3,"chrome");
      for(let j=0;j<=6;j++)box([72+42*j,176,66],2,12,2,"steel");
      rod([x,179,-16],at(aux),2.2,"blue");box(at(aux),15,16,13,"blue");
      k.slide("補助の支えの拡大目盛",at(aux),"jack",[-3,0].map(s=>[...at(s),324+84*s,171]));
      const tip=j=>[77+21*j,208,77];
      box([201,199,56],272,48,34,"dark");
      rod(tip(0),tip(part),4,"blue");rod(tip(part),tip(12),4,"brass");
      box(tip(part),12,24,13,"chrome");
      k.slide("支持力の配分レバー",tip(part),"transfer",[0,12].map(j=>[...tip(j),77+21*j,210]));
      rod([407,123,32],[407,209,32],8,"copper");
      const pump=v=>[407,205-8*v,45];
      box(pump(F),32,12,23,"brass");
      engrave(k,407,105,42,F+"N",1.54,"sun");
      k.slide("合計を調整するポンプ",pump(F),"pump",[0,10].map(v=>[...pump(v),436,216-10*v]));
    }else if(k.final){
      rod([p,192,-16],[p,139,-16],11,"copper");
      k.arrow([p,73,25],[p,73-5*F,25],2.6,"sun");
      // The calibration grid sits on a sloping console in front of the rail.
      const pad=(u,v)=>[72+336*u,164+45*v,52+54*v];
      for(const X of [72,408]){
        rod([X,211,47],[X,164,52],3,"steel");
        rod([X,209,106],[X,211,45],3,"slate");
      }
      box([240,189,78],343,6,77,"dark",0,0,.695);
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
    }else if(s===1&&aux==null)mark("可動支柱",[p,120,0],"pivot");
    else{
      // The movable foot is in front of the hooks, so coincident
      // lines of action do not make either handle hard to reach.
      box([240,201,20],172,11,8,"slate");
      for(let j=-4;j<=4;j++)box([240+19*j,201,26],1.8,j%2?6:11,2,"ceramic");
      rod([p,201,0],[p,201,32],4,"brass");
      box([p,201,36],29,17,10,"brass");
      k.slide("可動支柱",[p,201,40],"shoe",[164,316].map(x=>[x,201,40,x,124]));
      if(k.atlas)k.atlas(0,1,["可動支柱",[p,120,0]]);
    }
  });

  solid("force-table",(k,[a,b,c,y=-1,alpha,beta])=>{
    const {rod,hoop,mark}=k;
    k.view(7,k.final?53:42,[234,123,0],324);
    const at=[232,104,0];
    rod([232,206,0],[232,112,0],16,"steel");
    rod([232,210,0],[232,196,0],66,"slate",53);
    rod([232,120,0],[232,108,0],97,"dark");
    rod([232,108,0],[232,106,0],93,"slate");
    hoop(at,13,2.7,"brass",[0,1,0]);hoop([232,105.5,0],86,1.2,"steel",[0,1,0]);
    rod([232,108,0],[232,100,0],2.7,"ceramic");
    if(!k.final){
      // The square lattice is calibrated in force components. The
      // curved guide is for a constant 5 N load with variable direction.
      k.path(seq(22,u=>{
        const a=rad(20+55*u);return [232+94*cos(a),104,-94*sin(a)];
      }),2.25,"mint");
      for(let j=0;j<=5;j++){
        rod([232+j*10.5,105,10.5],[232+j*10.5,105,52.5],.65,"steel");
        rod([232,105,j*10.5],[284.5,105,j*10.5],.65,"steel");
      }
    }
    for(let j=0;j<24;j++){
      const ang=turn*j/24;
      const r=j%3?81:76;
      rod([232+r*cos(ang),104,r*sin(ang)],[232+90*cos(ang),104,90*sin(ang)],j%3?1:1.4,"chalk");
    }
    const [angle,X,Y]=k.final?k.prior[0]:[a,b,c];
    // Replay the drawn vectors on the force table, including incomplete
    // triangles. Until the first stroke the prior unbalanced setup remains.
    const drawn=k.final&&y>=0;
    const fixed=alpha!=null;
    const directions=fixed?[PI,-rad(alpha),rad(beta)]:drawn?[PI,atan2(b-177,a-145),atan2(y-b,c-a)]:[PI,-rad(angle),atan2(Y,X)];
    const loads=drawn?[5,hypot(a-145,b-177)/30,hypot(c-a,y-b)/30]:[5,5,hypot(X,Y)];
    for(const [i,t] of directions.entries()){
      const p=(r,h)=>[232+r*cos(t),104+h,r*sin(t)],col=["blue","mint","hot"][i];
      const cross=[-sin(t),0,cos(t)],center=p(98,7);
      const axle=u=>center.map((v,j)=>v+u*cross[j]);
      rod(axle(-4.5),axle(4.5),5.7,"rubber");
      for(const h of [-1,1])rod(axle(h*4.5),axle(h*6),8.7,"chrome");
      rod(p(88,13),center,3,"steel");
      k.path([p(13,0),...seq(5,t=>p(98+7*sin(t*PI/2),7-7*cos(t*PI/2))),p(105,51)],1.4,col);
      const h=5*loads[i];
      rod(p(105,51),p(105,51+h),10,col);
      if(h>0){
        for(let j=1;5*j<h-.01;j++)rod(p(105,51+5*j),p(105,51.8+5*j),10.15,"slate");
        rod(p(105,51+h),p(105,53+h),10.3,"steel");
      }
      if(fixed&&i===2)k.slide("下の滑車の向き",center,"wrap",seq(32,u=>{
        const a=rad(5+85*u);
        return [232+98*cos(a),111,98*sin(a),380+75*cos(a),119+75*sin(a)];
      }));
      if(!k.final&&i===1)k.slide("上側の滑車",center,"guide",seq(22,u=>{
        const a=rad(20+55*u);
        return [232+98*cos(a),111,-98*sin(a),150+90*cos(a),120-90*sin(a)];
      }));
      if(!k.final&&i===2){
        const v=(x,y)=>[232+10.5*x,99,10.5*y];
        k.path([v(X,0),v(X,Y),v(0,Y)],1,"sun");
        k.arrow(v(0,0),v(X,Y),2,"hot");
        k.ball(v(X,Y),3.3,"brass");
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
      if(fixed){
        const end=t=>map(145+150*cos(t),177-150*sin(t));
        const q=map(295-30*loads[2]*cos(rad(beta)),177-30*loads[2]*sin(rad(beta)));
        k.arrow(map(145,177),end(rad(alpha)),1.9,"glow");
        k.arrow(q,map(295,177),1.9,"hot");
        hoop(q,4.1,1.4,"brass",[0,1,0]);
        if(!k.won)k.arrow(q,end(rad(alpha)),1.18,"laser");
        k.slide("上の糸の矢先",end(rad(alpha)),"swing",seq(22,u=>{
          const a=rad(20+55*u);
          return [...end(a),145+150*cos(a),177-150*sin(a)];
        }));
      }else if(y>=0){
        k.arrow(map(145,177),map(a,b),1.9,"glow");
        k.arrow(map(a,b),map(c,y),1.9,"hot");
        if(c!==295||y!==177){
          if(c!==295)rod(map(295,177),map(c,177),.84,"copper");
          if(y!==177)rod(map(c,177),map(c,y),.84,"copper");
          k.arrow(map(295,177),map(c,y),1.18,"laser");
        }
      }
      if(!fixed)k.pad("張力の三角形",map(145,177),"close",plane((u,v)=>map(30+293*u,5+230*v),(u,v)=>[30+293*u,5+230*v]));
    }
    mark("中央のリング",at);
  });


  solid("hookes-law",(k,[m,stored,read,w,offset])=>{
    const bag=offset!=null,zero=72+.28*(offset??0);
    const {box,rod,mark}=k;
    k.view(-8,12,[234,118,0],411);
    k.baseplate(233,217,365,113);
    k.stand(87,26,-22,216);
    rod([87,26,-22],[158,26,-22],4,"steel");rod([150,26,-22],[150,26,0],4,"steel");
    const y=80+.28*(m+(bag?50:0));
    k.coil([150,27,0],[150,y-11,0],11,12,1.65,"copper");
    k.hoop([150,y-6,0],6,1.8,"chrome");
    rod([150,y-8,0],[222,y-8,0],1.5,"red");
    // Both rails slide together. A fixed post carries the vernier
    // carriage, so a tare changes the ruler origin, not the load.
    for(const X of [213,245])rod([X,60,-17],[X,216,-17],2.9,"steel");
    for(const Y of [zero-4,zero+116])box([229,Y,-14],41,7,12,"slate");
    box([227,zero+56,-8],25,124,8,"ceramic");
    if(bag){
      k.path([[150,y-8,0],[128,y+8,15],[131,y+34,16],[169,y+34,16],[172,y+8,15],[150,y-8,0]],1.8,"brass");
      box([150,y+32,1],38,3,34,"hot");
      rod([196,72,8],[196,100,8],1.5,"chrome");box([214,zero,8],42,5,7,"violet");
      k.slide("物差しのゼロ点",[196,zero,8],"tare",[[196,72,8,177,84],[196,100,8,177,112]]);
      // Fixed pins reproduce the observed extensions. All reference
      // teeth are rigidly coupled to the moving zero, 28 units per 100 g.
      const span=stored&2?56:stored&1?28:0;
      rod([103,zero-4,12],[103,zero+span+4,12],2,"slate");
      for(let j=0;j<=2;j++)if(!j||stored&1<<(j-1)){
        const pin=86+28*j,tooth=zero+28*j;
        rod([87,pin,-22],[87,pin,12],1.9,"steel");
        rod([87,pin,12],[114,pin,12],1.8,"blue");
        rod([103,tooth,14],[114,tooth,14],2.5,"violet");
        rod([114,pin,15],[114,tooth,15],1.5,"brass");
        k.ball([114,pin,16],3.6,tooth===pin?"glow":"blue");
      }
    }
    for(let i=0;i<=16;i++){
      box([220,zero+i*7,-3],i%4?8:12,1.4,1.5,"dark");
      if(!(i%4))engrave(k,233,zero+i*7,-2,i/2,.94,"slate");
    }
    for(let j=0;j<2;j++)if(stored&(1<<j))box([231,100+28*j+(bag?14:0),1],31,2,5,j?"hot":"blue");
    const level=zero+.28*read;
    box([246,level,0],16,5,12,"mint");
    rod([246,level,-16],[246,level,4],4,"mint");
    k.prism([[237,level-4],[228,level],[237,level+4]],3,2,"mint");
    box([269,level,0],35,18,10,"dark");
    engrave(k,269,level,6,read,1.38,"glow");
    k.slide("目盛りのカーソル",[246,zero+.28*read,4],k.final?"cursor":"calibrate",[[246,zero,4,300,166],[246,zero+112,4,444,166]]);
    if(k.final&&stored===3&&m===300){
      const q=72+7*(w??4);
      k.path([[218,q,9],[189,q,9],[189,q+28,9],[218,q+28,9]],2.6,"violet");
      k.slide("目盛り間隔のゲージ",[189,q+14,9],"gauge",[[189,86,9,173,98],[189,170,9,173,182]]);
    }
    for(let i=0;i<3;i++){
      const hung=m===(bag&&i===2?275:(i+1)*100),X=hung?150:303+47*i,Y=hung?y+(i===2?35:22):216;
      if(i===2){
        block(k,[X,Y-16,0],35,30,30);
        k.hoop([X,Y-35,0],5,1.4,"brass");
      }else bell(k,X,Y,0,11+5*i,i?"brass":"blue");
      if(i<2){
        const pos=303+47*i;
        box([pos,207,32],40,15,6,"dark");
        engrave(k,pos,207,36,100*(i+1),1.16,"chalk");
      }
      mark(["軽い分銅","重い分銅","質量未知の小包"][i],[X,Y-13,10],["light","heavy","parcel"][i]);
    }
  });

  // Front view of the lift and a side view of the coaxial winding
  // drum. Signs use car-up, i.e. clockwise motion in the front view.
  function tractionBench(k,s){
    const [h,v,count,f1,f2,,,first,second]=s;
    const {box,rod,arrow}=k,{driveRadii,driveSlot,liftPull}=kit.studio;
    const {r,blocked,a,met}=liftPull(count,first,second);
    const colour=r<0?"blue":r>0?"hot":"chrome";
    k.view(-3,9,[240,119,0],488);
    k.baseplate(240,221,461,153);
    const y=210-12.5*h,b=87+12.5*h;
    for(const x of [39,99,135])rod([x,219,-19],[x,24,-19],3,"steel");
    for(let i=0;i<=6;i++)box([39,210-12.5*i,-15],i===2?22:12,3,9,i===2?"sun":"chrome");
    box([87,23,-19],113,7,19,"slate");
    rod([93,22,-17],[93,48,-17],3,"chrome");
    // Rope tangents maintain a constant combined free length.
    k.path([[69,y-45,0],...seq(22,t=>[93-24*cos(t*PI),48-24*sin(t*PI),0]),[117,b,0]],1.8,"chalk");
    disc(k,93,48,0,22,12,"slate");
    k.hoop([93,48,6],24,1.6,"chrome");
    for(let i=0;i<4;i++){
      const t=h/.25+i*PI/2;
      rod([93,48,8],[93+21*cos(t),48+21*sin(t),8],2.2,i?"steel":"mint");
    }
    if(r){
      k.hoop([93,48,10],abs(r)*.96,1.9,colour);
      arrow([93,48-r*.96,12],[160,48-r*.96,12],2.9,colour);
    }else if(!count){
      arrow([93,24,12],[152,24,12],2,"hot");arrow([93,72,12],[152,72,12],2,"blue");
    }
    disc(k,93,48,9,5,13,"brass");
    box([69,y-22.5,0],54,45,38,"glass");
    for(const t of [0,-45])box([69,y+t,0],56,4,41,"steel");
    for(const i of [-1,1])rod([69+25*i,y,-16],[69+25*i,y-45,-16],2.1,"chrome");
    box([69,y-4,3],34,4,29,"blue");
    torso(k,69,y-6,2,"hot",.62);
    box([117,b+14,0],25,28,31,"slate");
    for(let i=0;i<3;i++)box([117,b+5+9*i,1],23,7,34,"brass");
    for(const x of [49,89])box([x,215,0],12,6,35,blocked?"laser":"rubber");
    if(v)arrow([151,y-22,8],[151,y-22-8*v,8],2.2,"mint");
    if(a)arrow([19,98,8],[19,98-10*a,8],2.1,colour);

    // Side elevation. Each motor cable attaches tangent to one of
    // six drums and runs out towards the observer. The same load on
    // opposite sides produces equal and opposite torques.
    for(const x of [216,463]){
      box([x,166,0],9,103,41,"slate");
      rod([x-5,117,0],[x+5,117,0],11,"brass");
    }
    rod([211,117,0],[469,117,0],6,"chrome");
    const eye=z=>{
      const [x,Y]=driveSlot(z);return [x,Y,18];
    };
    for(const radius of driveRadii){
      const [x]=driveSlot(radius),R=2*radius;
      rod([x-15,117,0],[x+15,117,0],R,"slate");
      for(const sign of [-1,1]){
        rod([x+13*sign,117,0],[x+15*sign,117,0],R+2,"chrome");
        const z=radius*sign,p=eye(z),tone=sign>0?"hot":"blue";
        rod([x,p[1],0],p,3,tone);
        k.hoop(p,5.6,1.8,tone);
        if(count===2&&first===z)k.hoop(p,9.5,1.6,"chalk");
      }
      box([x,117,R+1],26,18,3,"dark");
      engrave(k,x,117,R+3,radius,1.48,"glow");
    }
    if(r){
      const [x,Y]=driveSlot(r);
      rod([x,Y,17],[x,Y,69],2.1,colour);
      disc(k,x,Y,69,7,6,colour);
      k.hoop([x,Y,72],9,1.4,"chalk");
    }
    const zero=eye(0);
    box([191,178,0],23,24,35,"dark");
    k.hoop(zero,11,1.6,"chrome");
    engrave(k,191,178,19,"0",1.4,"chalk");
    for(const [i,F] of [f1,f2].entries()){
      const x=263+138*i;
      box([x,205,26],105,25,22,"slate");
      box([x,205,37],93,21,4,"dark");
      engrave(k,x,205,40,F?F+"N":"−",1.9,F>490?"hot":F&&F<490?"ray":"glow");
    }
    if(!met){
      rod([191,72,12],[191,117,12],3.4,"chrome");
      disc(k,191,117,12,11,12,"brass");
      k.hoop([191,117,18],8,2,"mint");
      k.pad("駆動ロープのフック",[191,117,18],"haul",plane(
        (u,v)=>[176+286*u,42+156*v,18],(u,v)=>[176+286*u,42+156*v]));
    }
    k.mark("エレベーター内の体重計",[69,y-4,18],met?undefined:"restartLift");
    k.atlas?.(["体重計の値を下げる",eye(-28)],["通常の体重",zero],["体重計の値を上げる",eye(16)],["エレベーター内の体重計",[69,y-4,18]]);
  }

  solid("apparent-weight",(k,s)=>{
    if(!k.final&&s[6])return tractionBench(k,s);
    const [h,v,n,...log]=s;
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
    k.path([[172,Y-76,-17],...seq(16,t=>[190-18*cos(t*PI),31-18*sin(t*PI),-17]),[208,289-Y,-17]],2,"steel");
    box([208,303-Y,-17],10,29,15,"brass");
    for(let j=0;j<5;j++)box([91,202-18*j,-25],j===4?24:12,3,7,j===4?"sun":"chalk");
    box([149,Y-39,4],96,75,65,"glass");
    for(const y of [Y,Y-77])box([149,y,4],101,7,68,"steel");
    box([149,Y-8,5],52,8,35,"blue");torso(k,149,Y-12,5,"hot",1.04);
    if(cam&&level>76/18)k.arrow([82,124,28],[82,75,28],2.8,"sun");
    else if(speed)k.arrow([78,Y-27,8],[78,clip(Y-27-10*speed,12,216),8],2.1,"ray");
    box([316,148,2],134,143,46,"slate");
    box([316,114,26],105,52,4,"rubber");
    const dx=cam?17.4:29;
    for(let j=0;j<=(cam?5:3);j++){
      const X=272+dx*j;
      box([X,114,28],1,42,1,"slate");
      engrave(k,X,147,27,j,.94,"chalk");
    }
    box([316,114,28],98,1.3,1,"slate");
    // Log only completed steps. The latest signal is displayed in
    // newtons, except when the two position sensors control the trip.
    const read=k.final?cam?run.total.toFixed(2)+"s":null:n?log[n-1]+"N":"−";
    if(read){
      box([316,65,1],95,26,33,"dark");
      engrave(k,316,65,19,read,1.97,"glow");
    }
    const data=k.final?[k.prior[0][3],490,k.prior[0][4]]:log.slice(0,n);
    const stops=cam?[0,a,min(b,5),min(5,run.total)]:k.final?[0,a,b,3]:[0,1,2,3];
    data.forEach((f,i)=>{
      const w=(stops[i+1]-stops[i])*dx,p=272+dx*stops[i];
      box([p+w/2,114-(f-490)*.13,30],w,4,3,f>490?"sun":f<490?"ray":"glow");
    });
    if(cam){
      box([324.2,114,32],1.5,42,2,"brass");
      for(let j=0;j<=5;j++)box([272+17.4*j,181,30],j===3?2.5:1.5,j===3?20:11,2,j===3?"hot":"steel");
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
      const x=272+44*i;
      disc(k,x,170,28,14,12,["blue","ceramic","hot"][i]);
      if(i===2)k.arrow([x,176,36],[x,164,36],1.4,"dark");
      else if(i===1)rod([x-6,170,36],[x+6,170,36],1.5,"dark");
      else k.arrow([x,164,36],[x,176,36],1.4,"chalk");
      box([x,197,26],39,17,3,"dark");
      engrave(k,x,197,29,390+100*i,1.4,"chalk");
      mark(["体重計の値を下げる","通常の体重","体重計の値を上げる"][i],[x,170,36],n<2?["lighter","hold","up"][i]:undefined);
    }
    mark("エレベーター内の体重計",[149,Y-8,20],k.tools.has("retry")?"retry":undefined);
  });

  solid("spring-series-parallel",(k,[m,F,stored,eye])=>{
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
    const mobile=eye!=null,loadX=mobile?143+166*eye/30:227;
    rod([loadX,Y,0],[loadX,Y+12,0],3,"steel");
    if(mobile){
      for(let i=0;i<=15;i++)box([143+166*i/15,Y,25],1.35,i%5?4:8,1.5,"chalk");
      rod([loadX,Y+10,0],[loadX,Y+10,31],3,"brass");
      k.hoop([loadX,Y+14,33],7,2.3,"brass");
      k.slide("荷重のつり金具",[loadX,Y+14,33],"eye",[[143,Y+14,33,119,190+4*h],[309,Y+14,33,285,190+4*h]]);
      const right=L*R?h/R:L?F:R?0:null;
      box([227,67,3],98,57,9,"dark");
      for(let i=-4;i<=4;i++)rod([227+37*sin(.32*i),86-37*cos(.32*i),10],[227+42*sin(.32*i),86-42*cos(.32*i),10],1.3,i?"steel":"mint");
      if(right!=null){
        const a=1.28*(.3*right-F*eye/100)/2.7;
        rod([227,86,14],[227+38*sin(a),86-38*cos(a),14],1.8,"hot");
      }
      disc(k,227,86,16,4,6,"brass");
    }
    // Keep the real series/parallel displacement on both load paths.
    // The transfer lever magnifies the same motion at its free end.
    rod([227,Y,0],[227,Y,27],2.5,"steel");
    box([227,100,-14],9,139,8,"slate");
    const pointer=d=>[227-64*cos(Math.asin(3*d/32)),153-6*d,27];
    const hub=[227,153,27];
    const point=pointer(h);
    rod([227+32*cos(Math.asin(3*h/32)),Y,27],point,2.1,"brass");
    rod([227,153,-16],hub,3.5,"steel");
    rod([227,Y,27],[227+32*cos(Math.asin(3*h/32)),Y,27],2.1,"steel");
    const dial=d=>[...pointer(d).slice(0,2),20];
    k.path(seq(18,t=>dial(t*9)),6,"dark");
    for(let i=0;i<=9;i++){
      const [x,y]=pointer(i);
      rod([x-4,y,27],[x+4,y,27],1.1,i%3?"steel":"chalk");
    }
    k.ball(point,4,"hot");
    for(let i=0;i<F;i++)box([loadX,Y+13.5+i*3,0],49,2.8,37,i%2?"brass":"wood");
    const slider=[360,187-14*F,6];
    rod([360,48,5],[360,180,5],4,"chrome");
    for(let j=1;j<=9;j++)box([366,187-14*j,5],7,2,8,"brass");
    box(slider,15,11,19,"blue");
    k.slide("荷重調整スライダー",slider,mobile?"force":"load",[[360,61,6,439,59],[360,173,6,439,179]]);
    if(F===3&&!stored&&mobile)disc(k,227,114,24,7,18,"blue");
    if(F===3&&!stored)mark("伸びの記録クリップ",mobile?[227,114,33]:[227,Y,23],"calibrate");
    if(stored){
      const previous=L&&R?3/(1/L+1/R):0,H=153+3*previous;
      rod([103,H,27],[334,H,27],1.15,"ray");
      k.hoop(pointer(previous),5.5,1.3,"ray");
    }
  });

  solid("rolling-motion",(k,[a,b,s,mode])=>{
    const mixed=k.final&&mode;
    const {box,rod,beam,mark}=k;
    k.view(-9,42,[232,119,0],472);
    const lengths=k.final?[mixed?6:a,6,b]:[6,6,6],delay=k.final?[0,0,0]:[0,a,b];
    const travel=lengths.map((l,i)=>sqrt(12*l*(1+[1,.4,.5][i])/(9.8*(mixed&&!i?a:2))));
    const R=16;
    for(const x of [67,415]){
      const top=x===67?76:199;
      if(mixed&&x===67)continue;
      for(const z of [-84,84])box([x,(top+217)/2,z],15,217-top,14,"slate");
      box([x,217,0],37,10,195,"dark");box([x,top,0],17,9,199,"steel");
    }
    for(let i=0;i<3;i++){
      const z=67*(i-1),l=lengths[i],color=["violet","mint","hot"][i];
      const pos=(u,h=0,H=mixed&&!i?a:2)=>{
        const sin=H/6,cos=sqrt(1-sin*sin);
        return [415-61.5*u*cos+h*sin,193-61.5*u*sin-h*cos,z];
      };
      if(mixed){
        const [x,y]=pos(6);
        rod([x,214,z],[x,y+5,z],6,"chrome");
        box([x,217,z],38,10,43,"dark");
      }
      beam(pos(6,-3),pos(0,-3),6,57,"wood");
      // Equal distances measured along the slope. Each gate is on
      // the common finish line, not at the projected centre of mass.
      for(let i=0;i<=12;i++){
        const [X,Y]=pos(i/2);
        rod([X,Y,z+24],[X,Y,z+(i%2?19:14)],1.25,i%2?"slate":"chalk");
      }
      for(const d of [-1,1])beam(pos(6).map((v,i)=>i===2?v+27*d:v),pos(0).map((v,i)=>i===2?v+27*d:v),6,3,"steel");
      const t=mixed?s*travel[1]:!k.final&&s>=0?travel[s]+delay[s]:0;
      const f=clip((t-delay[i])/travel[i],0,1)**2;
      const center=pos(l*(1-f),R);
      if(i===0)k.hoop(center,R-2.6,2.6,color);
      else if(i===1)k.ball(center,R,color);
      else disc(k,...center,R,29,color);
      const spin=l*f*61.5/R;
      const edge=a=>[center[0]+R*sin(a),center[1]-R*cos(a),center[2]+(i===2?15:0)];
      if(i===0)k.ball(edge(spin),3,"ceramic");
      if(i===1){
        k.hoop(center,R-.6,1.04,"ceramic",[cos(spin),sin(spin),0]);
        k.ball(edge(spin),2.7,"blue");
      }
      if(i===2){
        disc(k,center[0],center[1],z+15,4,3,"brass");
        rod([center[0],center[1],z+15],edge(spin),1.7,"ceramic");
      }
      const [x,y]=pos(l);
      box([x-12,y-4,z],6,13,44,color,mixed?Math.asin((i?2:a)/6):.34);
      box([420,193,z],12,3,53,f===1?"glow":"chalk");
      const name=["薄い輪","中実球","円柱"][i];
      if(mixed){
        const pin=pos(l,16);if(s)k.hoop(pin,15,.9,"steel");
        if(!i){
          k.slide("輪の斜面の高さ",pin,"height",seq(24,t=>{
            const h=1.6+1.8*t;
            return [...pos(6,16,h),20,22+70*(3.4-h)];
          }));
        }else if(i===1)mark("球の位置で同時に放す",pin,"roll");
        else k.slide("円柱のストッパー",pin,"stop",[2,6].map(v=>[...pos(v,16),435+10/3-10*sqrt(8)*v,132-10*v-10*sqrt(8)/3]));
        box([422,168,z],16,41,8,"dark");
        if(s)engrave(k,422,168,z+6,travel[i].toFixed(3),.91,color);
      }else if(k.final){
        if(i===1)mark(name,center);
        else k.slide(name,center,i?"cylinderStart":"ringStart",
          [6,2].map(v=>[...pos(v,R),357-50*v,74+71*i-6*v]));
      }else{
        const gate=[422,179,z+21];
        box(gate,11,24,10,"dark");
        rod([gate[0],175,z+17],[gate[0],175,z+11],4,"chrome");
        k.ball([416,175,z+21],3.5,f===1?"glow":"red");
        box([421,194,z],10,6,51,"steel");
        mark(["薄い輪のゴールカメラ","球のゴールカメラ","円柱のゴールカメラ"][i],gate,"gate"+i);
        if(i){
          const stop=t=>[x-13,y-15-49*t,z];
          box([x-16,y-32,z-4],9,51,8,"dark");
          for(let j=0;j<=8;j++)box([x-16,y-15-4.9*j,z+1],j%2?5:9,1.1,2,"steel");
          rod([x-13,y-11,z],stop(delay[i]),3,"brass");
          k.ball(stop(delay[i]),5,color);
          k.slide(i===1?"球の発進調整棒":"円柱の発進調整棒",stop(delay[i]),i===1?"waitBall":"waitDrum",
            [0,.8].map(v=>[...stop(v),305+180*v,47+72*i]));
        }
      }
    }
  });

  solid("lever-machine",(k,[p,q,stroke,flag=0,peak,take=0,latched=0])=>{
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
      // The latch sits on the hatch, where the diagram shows it.
      box([56,y+22,30],34,16,5,"steel");
      disc(k,56,y+22,34,6.5,6,latched?(flag===1?"mint":"red"):"sun");
      rod(left,[left[0],y,0],2.7,"steel");
      k.beam(left,pin(120),12,22,"wood");
      disc(k,110,67,0,8,73,"brass");disc(k,left[0],left[1],0,5,31,"steel");
      for(let j=6;j<=12;j++)disc(k,...pin(j*10).slice(0,2),12,3,3,"dark");
      box(handle,19,19,29,"brass",angle);
      disc(k,handle[0],handle[1],19,5,9,"chrome");
      for(const z of [-15,15])rod([153,215,z],[376,215,z],3,"chrome");
      const [a,b,lift]=k.prior[0],bench=(b-a)/a,cap=lift*bench/2,radius=cap*2.2/turn;
      const len=10*p,off=10*q,rope=hypot(len*cos(angle)-off,65-len*sin(angle));
      const arm=len*(65*cos(angle)-off*sin(angle))/rope,curF=4800*cos(angle)/arm;
      const limit=1.5*(240/bench),hiF=max(peak||0,curF),locked=flag===2||curF>limit+1e-7,full=flag===3;
      const phase=turn*take/cap;
      box([X,209,0],39,18,52,"slate");
      disc(k,X,207,0,radius,49,"steel");
      disc(k,X,207,29,11,13,full?"red":"blue");
      // A complete revolution takes up cap cm of line. Draw exactly
      // the arc wound, with the same phase as the right-hand drive.
      k.hoop([X,207,-16],radius+1,1.3,"brass");
      k.hoop([X,207,16],radius+1,1.25,"dark");
      if(phase>.002)k.path(seq(max(2,Math.ceil(phase*6)),u=>[
        X+(radius+1)*sin(u*phase),207-(radius+1)*cos(u*phase),16
      ]),1.9,full?"red":"copper");
      const dx=X-handle[0],dy=210-handle[1],rp=hypot(dx,dy);
      const ux=dx/rp,uy=dy/rp;
      rod([handle[0],handle[1],24],[X,210,24],1.8,locked?"red":"hot");
      if(rp>56)k.arrow([handle[0]+15*ux,handle[1]+15*uy,26],
        [handle[0]+37*ux,handle[1]+37*uy,26],1.8,locked?"red":"sun");
      // The right-hand drive turns the carriage drum via a sliding shaft.
      rod([X,207,32],[X+10*sin(phase),207-10*cos(phase),32],1.6,"brass");
      rod([153,209,0],[426,209,0],4,"slate");
      box([426,158,0],61,112,38,"slate");
      box([426,85,0],34,41,16,"slate");
      box([426,48,10],82,42,12,"dark");
      // Both brass stops line up. The top rail compares the tension
      // with the limit, the lower one compares take-up with capacity.
      const rail=(y,value,bound,high,color)=>{
        const w=v=>clip(v/bound,0,1.22)*45;
        const length=w(value);
        box([432.5,y,16.5],55,8,2,"slate");
        if(length>.1)box([405+length/2,y,18.5],length,6,3,color);
        if(high>value+.5)box([405+w(high),y,21],1.7,10,2,"chalk");
        box([450,y,20],2,12,3,"brass");
      };
      k.arrow([395,45,19],[395,33,19],1.5,locked?"red":"sun");
      rail(39,curF,limit,hiF,locked?"red":"sun");
      k.hoop([395,57,19],4.4,1.4,full?"red":"mint");
      rail(57,take,cap,take,full?"red":"mint");
      disc(k,426,120,19,42,11,"dark");
      k.hoop([426,120,25],40,2,full?"red":"brass");
      for(let j=0;j<16;j++){
        const t=j*turn/16;
        k.ball([426+38*sin(t),120-38*cos(t),26],j%4?1.7:3,t<phase?(full?"red":"mint"):"steel");
      }
      const gx=426+38*sin(phase),gy=120-38*cos(phase);
      disc(k,426,120,29,10,16,"chrome");
      rod([426,120,38],[gx,gy,38],4,"brass");
      disc(k,gx,gy,47,7,22,"rubber");disc(k,gx,gy,58,5,2,"brass");
      const m=((110-handle[0])*dx+(67-handle[1])*dy)/(rp*rp);
      const fx=handle[0]+m*dx,fy=handle[1]+m*dy;
      if(m<0||m>1)rod([fx,fy,24],m<0?[handle[0],handle[1],24]:[X,210,24],.85,"steel");
      const size=m>.5?-8:8,d=hypot(110-fx,67-fy);
      const ax=8*(110-fx)/d,ay=8*(67-fy)/d;
      const corner=[fx+ax+size*ux,fy+ay+size*uy,29];
      rod([110,67,29],[fx,fy,29],1.35,"ray");
      rod([fx+ax,fy+ay,29],corner,1.3,"ray");
      rod([fx+size*ux,fy+size*uy,29],corner,1.3,"ray");
      k.ball([fx,fy,29],2.3,"ray");
      k.slide("ロープ留め",[handle[0],handle[1],24],"clevis",[60,120].map(n=>{
        const [x,y]=pin(n);return [x,y,24,x-10,y];
      }));
      k.slide("ウインチ",[X,207,31],"winch",[[154,207,31,144,210],[352,207,31,342,210]]);
      k.pad("ハンドル",[gx,gy,59],"crank",plane((u,v)=>[386+80*u,80+80*v,59],(u,v)=>[376+80*u,80+80*v]));
      mark("ハッチ",[56,y,31]);
      mark("ハッチを固定",[56,y+22,38],"latch");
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
    for(let i=0;i<=10;i++){
      const [x,y]=loc(i);
      disc(k,x,y,9,3.3,2,"dark");
      k.hoop([x,y,10],3.4,1.1,"brass");
      box([40+40*i,172,57],2.5,9,2,"slate");
    }
    box([X,172,53],16,8,14,"brass");
    rod([X,169,19],[X,169,54],2.6,"chrome");
    // A movable support and a separate stop rule show why gaining
    // mechanical advantage also uses up the available handle stroke.
    for(const s of [100,444]){
      rod([s,183,31],[s,109,31],2.5,"slate");
      for(let j=0;j<=5;j++)box([s,115+7.4*j,34],8,1.4,2,"chrome");
    }
    rod([100,115,31],[444,115,31],1,"slate");
    const hand=loc(q);
    const limit=!flag&&stroke===15?40:110;
    k.rod([100,115+.37*limit,31],[447,115+.37*limit,31],1.6,"red");
    rod([hand[0],115,31],[hand[0],hand[1],31],2.4,"hot");
    disc(k,hand[0],hand[1],29,6,10,"chrome");
    disc(k,hand[0],hand[1],0,11,49,"mint");
    k.arrow([hand[0],hand[1]-55,0],[hand[0],hand[1]-11,0],3,"sun");
    if(q>2)k.slide("可動支点",[X,141,16],"pivot",[1,q-1].map(n=>[40+40*n,141,16,40+40*n,159]));
    else mark("可動支点",[X,141,16]);
    const cap=v=>[...loc(v).slice(0,2),34];
    if(p<9)k.slide("てこの握り",cap(q),"hand",[p+1,10].map(v=>[...cap(v),40+40*v,63]));
    else mark("てこの握り",cap(q));
    box([52,151-dy,38],57,18,3,"dark");
    engrave(k,52,151-dy,40,stroke+"cm",1.30,"chalk");
    mark("ハッチ",[28,148-dy,39],"hatch");
  });

  solid("pulley-system",(k,state)=>{
    const {box,rod,mark}=k;
    const fresh=k.final&&state[0]===-1,reeved=fresh&&state[3];
    const strands=reeved?state[2]:0,locked=reeved&&240/strands>80;
    const travel=reeved&&!locked?state[1]/10:0,rise=travel?26*travel/strands:0;
    k.view(-17,10,[231,119,0],439);
    for(const x of [55,423]){
      box([x,125,-38],14,207,18,"slate");box([x,231,-38],41,8,78,"dark");
      box([x,193-rise,-19],20,21,52,"slate");
    }
    box([240,17,-11],407,15,66,"steel");box([240,193-rise,-9],369,11,40,"steel");
    block(k,[240,216-rise,-7],109,35,47,"blue");
    for(const x of [207,273]){
      k.hoop([x,199-rise,20],6,1.8,"steel");
      rod([x,199-rise,20],[x,225-rise,20],2.9,"brass");
    }
    box([240,216-rise,17],55,22,3,"dark");
    engrave(k,240,216-rise,19,"240N",1.47,"chalk");
    if(reeved){
      const x=67+68*strands,y=86+26*travel,load=193-rise;
      const line=[[67,load,0]];
      for(let i=0;i<strands;i++){
        const X=101+68*i,d=i%2?1:-1,Y=i%2?145-rise:69;
        rod([X,d>0?load:18,-14],[X,Y,-14],5,"slate");
        sheave(k,X,Y,0,32,"mint");
        line.push(...seq(20,t=>[X-34*cos(PI*t),Y+d*34*sin(PI*t),0]));
        const a=-(i+1)*d*rise/34;
        rod([X,Y,8],[X+22*cos(a),Y+22*sin(a),8],2.1,"chalk");
      }
      k.path([...line,[x,y,0]],2.4,"sun");
      for(let i=0;i<=8;i++)box([x+17,86+13*i,4],i%2?7:12,1.7,3,i>6?"red":"steel");
      rod([x,y,0],[x,y,23],3.5,"brass");rod([x-15,y,23],[x+15,y,23],6,locked||travel>3?"red":"hot");
      rod([55,load,18],[78,load,18],2,"hot");
      for(let i=0;i<=6;i++)box([53,193-13*i,6],i%2?9:14,1.8,4,"chalk");
      k.slide("自由端を下に引く",[x,y,23],"tail",[[x,86,23,x,86],[x,190,23,x,190]]);
      disc(k,337,16,25,9,8,"blue");
      mark("ロープを掛け直す",[337,16,29],"reset");
    }else if(k.final){
      const [n=0,open=0,...xy]=fresh?state.slice(2):state;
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
      k.hoop([67,171,0],6,1.9,"brass");
      // Only vertical strands that connect the two frames shorten
      // when the load rises. The free tail is pulled down separately.
      for(let i=0;i<n;i++)k.arrow([67+68*i,133,9],[67+68*i,102,9],1.8,"glow");
      if(open)k.arrow([67+68*n,109,9],[67+68*n,139,9],1.8,"sun");
      if(xy.length&&!open){
        const trace=[[67,171,14]];
        for(let i=0;i<xy.length;i+=2)trace.push([xy[i],xy[i+1],14]);
        k.path(trace,1.4,"laser");
      }
      k.pad("下枠のロープ端",[67,171,0],fresh?"reeve":"thread",plane((u,v)=>[26+426*u,20+192*v,0],(u,v)=>[26+426*u,20+192*v]));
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
      for(let i=1;i<state.length;i++){
        const x=76+42*(i-1);
        k.arrow([x,138,11],[x,110,11],1.7,"mint");
      }
      if(state.length>=3&&!state.at(-1)){
        const x=path.at(-1)[0];
        rod([x,141,0],[x,154,0],4,"brass");
        k.arrow([x,109,11],[x,137,11],1.8,"hot");
      }
      mark("上枠",[263,17,20],"top");mark("下枠",[263,193,8],"bottom");
      if(path.length)mark("ロープの末端",path.at(-1),"undo");
    }
    mark("造船所の荷箱",[240,216-rise,15]);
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
      for(const z of [-23,23])k.beam([x,140,z],[x+(i?-34:34),99,z],5,6,"slate");
      box([x,146,0],31,10,56,"slate");
      // Keep the foot reference area separate from its reaction.
      // More plates can reduce pressure even at the same total force.
      const X=x+(i?-26:26);
      // Mount the gauges in front of the water envelope (z = 86.5).
      // Their digits must stay opaque on the fallback renderer too.
      box([X,190,91],118,26,9,"dark");
      engrave(k,X,190,97,pressure.toFixed(1)+"kPa",1.67,pressure>limit?"laser":"glow");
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
        box([240,84,z],280,2,23,"steel");
        for(let i=0;i<=8;i++)box([100+35*i,82,z],2,1.5,21,"slate");
        box([X,y-2,z],d,h,29,m);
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

  solid("truss-bridge",(k,state)=>{
    const [h,d,open,load=5,wind=0,seen=0]=state,mobile=!k.final&&state.length>3;
    const {box,beam,rod,mark}=k;
    k.view(-18,22,[240,128,0],461);
    const left=240-38*d,right=240+38*d,y=180-38*h;
    const crown=k.final?50+38*load:240;
    const rightR=(6*load+1.5*wind*h)/10;
    const tie=mobile?(load>3*d/h?"red":load===3*d/h?"mint":"blue"):k.final&&rightR*(10-load)/h>4.800001?"red":"blue";
    box([240,221,0],451,17,182,"water");
    // Same metre in all in-plane directions: the strut angle and
    // the wind lever arm must follow the geometry used for moments.
    rod([50,201,70],[430,201,70],4,"dark");
    for(let j=0;j<=10;j++)box([50+38*j,201,74],2,j%5?8:14,2,"chalk");
    for(const x of [left,right]){
      box([x,204,0],48,41,118,"slate");box([x,185,0],56,12,112,"steel");
      if(open&&!mobile)k.arrow([x,180,15],[x+(x<240?-1:1)*min(60,9*d/h),180,15],2.2,"hot");
      for(const z of [-53,53]){
        if(k.final&&x===right)continue;
        k.prism([[x-17,193],[x,174],[x+17,193]],z,7,"slate");
      }
      for(const z of [-41,41]){
        beam([x,180,z],[crown,y,z],11,13,k.final||h===3?"mint":"blue");
        disc(k,x,180,z,9,18,"brass");disc(k,x,180,z,4,24,"chrome");
      }
    }
    for(const z of [-41,41]){
      if(!open){
        rod([left,180,z],[right,180,z],3.2,tie);
        for(const X of [left,right]){
          const sign=X===left?1:-1;
          rod([X+sign*11,180,z],[X+sign*23,180,z],6,"brass");
        }
      }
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
    k.arrow([crown,y-78,0],[crown,y-32,0],2.8,"sun");
    if(k.final)k.pad("橋頂の節点",[crown,y,48],"joint",
      plane((u,v)=>[126+228*u,9+114*v,48],(u,v)=>[126+228*u,50+96*v]));
    else k.slide("橋頂の節点",[crown,y,48],"peak",[[240,66,48,240,81],[240,142,48,240,157]]);
    k.slide("可動橋台",[right,188,41],k.final?undefined:"span",[[316,188,41,316,195],[430,188,41,430,195]]);
    mark("水平材の継手",[left,180,41],k.final?undefined:mobile?"pin":"tie");
    if(mobile){
      const a=(load-7.5)*.29,D=(t,r=34)=>[78+r*sin(t),74-r*cos(t),19];
      k.stand(78,74,-16,205);disc(k,78,74,0,44,21,"dark");k.hoop([78,74,12],42,3,"steel");
      for(let j=0;j<=15;j++)rod(D((j-7.5)*.29,31),D((j-7.5)*.29,37),j%5?.9:1.8,j%5?"steel":"chalk");
      rod([78,74,19],D(a),2.2,"hot");k.ball(D(a),5,"brass");
      engrave(k,78,92,20,load+"",1.46,"chalk");
      k.slide("橋台ジャッキ",D(a),"jack",dial(78,74,19,34,-2.175,2.175,t=>[79+39*sin(4.35*t-2.175),69-39*cos(4.35*t-2.175)]));
      for(const d of [-1,1]){
        const x=d<0?left:right;
        rod([x+37*d,192,55],[x+18*d,192,55],6,"steel");
        rod([x+19*d,192,55],[x,192,55],3.2,"chrome");
        k.arrow([x,172,63],[x+d*2.3*3*state[1]/h,172,63],1.85,"hot");
        k.arrow([x,203,63],[x-2.3*d*load,203,63],1.85,"mint");
      }
      disc(k,left,180,58,8,11,wind?"red":open?"dark":load===3*d/h?"glow":"brass");
    }
    if(k.final){
      if(wind){
        k.arrow([crown-wind*78,y,57],[crown-wind*15,y,57],2.2,"blue");
        k.arrow([left,174,57],[left-36*wind,174,57],2,"blue");
      }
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

  function ratchetJack(k,state){
    const {rod,box,mark}=k,[run,h,test]=state;
    const {trials,current}=kit.studio.ratchet(state);
    const X=d=>41+13*d,Y=z=>200-13*z,x=X(run),y=Y(h);
    const point=(l,b=0,z=0,t=current)=>{
      const a=rad(t.angle);
      return [41+l*cos(a)-b*sin(a),200-l*sin(a)-b*cos(a),z];
    };
    k.view(-15,18,[240,132,0],472);
    k.baseplate(240,215,445,145);
    // The support slides under the plank. The bearing is on the
    // underside at (run, height) measured from the lower pivot.
    box([145,207,0],235,14,60,"slate");
    rod([X(7),207,41],[X(17),207,41],3,"chrome");
    for(let j=8;j<=16;j++)box([X(j),207,46],j%2?1:2,j%2?6:12,2,"chalk");
    const foot=d=>[X(d),204,53],rack=z=>[x+26,Y(z),45];
    box([x,203,15],25,10,72,"slate");box(foot(run),24,13,9,"mint");
    for(const z of [-17,17]){
      rod([x,200,z],[x,y+10,z],8,"steel");
      rod([x,y+10,z],[x,Y(current.height),z],4,"chrome");
    }
    rod([x,Y(current.height),-29],[x,Y(current.height),30],4,"brass");
    rod([x,y,26],[x,y,45],3,"steel");
    rod([x,y,45],rack(h),3.5,"brass");
    disc(k,x+26,y,45,8.5,14,"brass");
    for(let i=1;i<h;i++)box([x,Y(i),25],10,1.8,2,"dark");
    if(test){
      rod([x,y,26],[x,y-13,26],2,"brass");
      k.path([point(0,0,36,trials[0]),point(242,0,36,trials[0])],1.6,"blue");
    }
    k.beam(point(0,4),point(242,4),8,61,"wood");
    disc(k,41,200,0,11,79,"brass");
    const at=point(current.slide?34:88,22);
    block(k,at,36,28,41,"blue",-rad(current.angle));
    if(current.slide)box(point(88,22),36,28,41,"haze",-rad(current.angle));

    // Each row shows the tested height and the distance between feet.
    // Leave both indicators unlit until two actual releases are recorded.
    for(const X of [318,437])rod([X,56,-27],[X,214,-27],3.1,"steel");
    box([377,102,-24],151,116,12,"dark");
    for(const [j,t]of trials.entries()){
      const Y=77+49*j,c=j?"mint":"blue";
      box([377,Y,-17],138,40,3,"slate");
      engrave(k,351,Y,-13,t.height+"/"+run,2.05,"chalk");
      if(test&&t.slide)k.arrow([432,Y-10,-11],[407,Y+10,-11],2.6,c);
      else if(test)k.path([[408,Y,-11],[417,Y+10,-11],[432,Y-10,-11]],2.6,c);
      else box([420,Y,-13],17,2,2,"steel");
    }
    box([415,197,26],76,33,53,"slate");
    disc(k,415,193,54,16,7,"dark");
    disc(k,415,193,59,12,8,test?"mint":"brass");
    k.slide("距離 d",foot(run),"foot",seq(8,(_,i)=>[...foot(8+i),25+13*(8+i),207]));
    k.slide("最初の高さ h₀",rack(h),"rack",seq(5,(_,i)=>[...rack(3+i),25+13*run+26,196-13*(3+i)]));
    mark("2 回測る",[415,193,63],"notch");
    k.atlas?.(["傾斜角の調整軸",rack(h)],["試験片",[at[0],at[1],21]],["滑り出し検出器",[420,77,-12]]);
  }

  solid("incline-friction-coefficient",(k,state)=>{
    if(!k.phase&&state.length===3)return ratchetJack(k,state);
    const [a,lo,hi,recorded,pull]=state;
    const test=recorded===1||recorded===2;
    const {rod,box,mark}=k;
    if(pull==null)k.view(-16,20,[225,133,0],436);
    else k.view(-16,20,[278,133,32],511);
    k.baseplate(pull==null?234:278,214,pull==null?404:500,pull==null?113:175,pull==null?0:32);
    const loc=(s,h=0,z=0,d=a)=>[55+s*cos(rad(d))-h*sin(rad(d)),203-s*sin(rad(d))-h*cos(rad(d)),z];
    const x=test&&Math.tan(rad(a))>.58?92:156;
    k.beam(loc(0,-4),loc(243,-4),9,68,"wood");
    disc(k,55,203,0,11,85,"brass");
    rod(loc(226,0,-35),loc(226,0,55),5,"steel");
    k.path(seq(64,t=>loc(226,0,41,51*t)),5,"slate");
    rod([281,203,41],[281,214,41],5,"slate");
    for(let d=0;d<=50;d++){
      const major=!(d%5);
      rod(loc(major?216:222,0,47,d),loc(major?235:229,0,47,d),major?1.46:.82,major?"chalk":"steel");
    }
    for(let d=10;d<=50;d+=10){
      const [x,y]=loc(253,0,41,d);
      rod(loc(233,0,41,d),[x,y,41],1.7,"steel");
      box([x,y,41],21,15,6,"dark");
      engrave(k,x,y,45,d,1.16,"chalk");
    }
    k.hoop(loc(226,0,55),7,2,"brass");
    if(pull!=null&&k.prior[0]?.length===3){
      // Both evidence pins sit inside the index ring. A hand on the
      // current-angle knob cannot hide the previous release or a numeral.
      rod(loc(175,0,51,lo),loc(223,0,51,lo),1.7,"blue");
      rod(loc(194,0,51,hi),loc(223,0,51,hi),1.7,"mint");
      k.ball(loc(175,0,51,lo),6.1,"blue");
      box(loc(194,0,51,hi),10,10,7,"mint",PI/4);
    }else{
      if(lo)k.ball(loc(218,0,41,lo),5,"blue");
      if(hi<90)k.ball(loc(234,0,41,hi),5,"mint");
    }
    block(k,loc(x,18),52,35,47,"blue",-rad(a));
    if(test&&x<156)k.box(loc(156,18),52,35,47,"haze",-rad(a));
    if(pull!=null){
      const r=364+1.6*pull,flat=test&&pull>58,X=flat?391:345;
      // The level trial uses a separate lane. A shallow ramp can
      // pass behind it without clipping the tabletop or the block.
      const z=78;
      box([419,165,z],198,14,68,"wood");
      for(const x of [333,504])box([x,193,z],14,42,51,"steel");
      block(k,[X,143,z],34,30,43,"blue");
      if(flat)box([345,143,z],34,30,43,"haze");
      k.coil([X+17,143,z],[r-3,143,z],4,5,max(.55,min(1.3,(r-X-20)/12)),"copper");
      k.hoop([r,143,z],7,1.7,"brass");
      box([444,164,z+34],150,13,4,"dark");
      for(let j=1;j<=19;j++)box([364+8*j,164,z+37],1.7,j%2?5:10,2,"steel");
      rod([r,143,z+7],[r,157,z+37],1.45,"hot");
      box([247,204,91],44,18,40,"slate");
      disc(k,247,194,108,11,9,"hot");
      k.slide("傾斜角の調整軸",loc(226,0,55),"bank",seq(45,t=>{
        const d=5+45*t;
        return [...loc(226,0,55,d),40+200*cos(rad(d)),182-200*sin(rad(d))];
      }));
      k.slide("水平に引くリング",[r,143,z],"force",seq(18,(_,i)=>[372+8*i,143,z,314+8*i,133]));
      mark("同時に放す",[247,194,113],"pair");return;
    }
    k.stand(367,128,-11,213);box([367,118,-3],46,27,29,"dark");
    rod([344,118,-3],[329,118,-3],11,"steel",8);
    k.ball([366,113,13],4,test?x===156?"glow":"laser":"rubber");
    k.slide("傾斜角の調整軸",loc(226,0,55),"lift",seq(45,t=>{
      const d=5+45*t;
      return [...loc(226,0,55,d),40+230*cos(rad(d)),212-230*sin(rad(d))];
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

  solid("collision",(k,[f,a,b,grade=2])=>{
    const {box,rod,mark}=k;
    k.view(-11,19,[236,137,0],470);
    k.baseplate(240,213,432,177);
    runway(k,35,440,192,38);
    const e=k.final?(k.prior[0][2]-k.prior[0][1])/4:grade/4;
    const pad=["steel","red","copper","violet"][4*e];
    const va=(3-12*e)/3,vb=(3+6*e)/3;
    const cars=k.final?(f?[226+va*27,298+vb*27]:[116,320]):(f?[176+80*(1-e),247+80*(1+e)]:[100,240]);
    for(const [j,X] of cars.entries()){
      trolley(k,X,192,38,j?"blue":"mint");
      const top=k.final&&j?124:144;
      for(let i=0;i<=(k.final&&j?1:0);i++)box([X,155-20*i,38],38,19,31,"steel");
      const v=k.final?(f?j?vb:va:j?-1:5):(f?4*(j?1+e:1-e):j?0:8);
      k.arrow([X,top-8,38],[X+9*v,top-8,38],2.2,"sun");
    }
    box([cars[1]-36,173,38],11,21,29,"rubber");
    box([cars[1]-42,173,38],4,19,27,pad);
    box([47,184,38],10,53,38,"slate");
    rod([46,173,38],[46,173,64],4,"chrome");
    disc(k,46,173,65,7,7,f?"dark":"red");
    rod([51,173,38],[f?86:66,173,38],3.5,"steel");
    k.coil([52,173,38],[f?100:cars[0]-31,173,38],8,5,1.6,"copper");
    if(k.final)mark("衝突させて検証",[46,173,69],"test");
    else if(!f){
      mark("台車 A を放す",[46,173,69],"fire");
      mark("台車Bの緩衝材",[cars[1]-38,173,54],"pad");
      mark("ストロボ写真の目盛り",[322,54,-39]);
    }
    else mark("台車Bの緩衝材",[cars[1]-38,173,54],"pad");
    rod([cars[1]-36,145,41],[cars[1]-36,163,41],2.4,"steel");
    box([cars[1]-36,143,41],22,18,14,"dark");
    for(let i=0;i<4*e;i++)box([cars[1]-36+7*(i-(4*e-1)/2),143,50],4,10,3,pad);
    // Sliding cursors on two separately zeroed strobe strips. On the
    // transfer test these become signed prediction scales, one per cart.
    for(const X of [55,425])rod([X,212,-56],[X,24,-56],4,"chrome");
    if(k.final&&f){
      const P=a+2*b,lo=max(-5,Math.ceil(P-5)/2),hi=min(5,Math.floor(P+5)/2);
      if(hi-lo>=2){
        const p=u=>[240+35*u,73,-21];
        rod(p(lo),p(hi),2.4,"violet");
        k.ball(p(b),6,"violet");
        k.path([[240+35*a,46,-27],p(b),[240+35*b,100,-27]],1.3,"copper");
        k.slide("逆向きの力積の連結棒",p(b),"exchange",[lo,hi].map(t=>[...p(t),240+35*t,154]));
      }
    }
    for(let j=0;j<2;j++){
      const y=46+54*j,c=j?"blue":"mint",v=j?b:a;
      box([240,y,-51],392,42,13,"slate");
      box([240,y,-43],375,35,4,"dark");
      box([50,y,-42],8,39,7,c);
      if(!k.final)engrave(k,414,y,-37,"m",1.6,"chalk");
      const X=k.final?240+35*v:94+72*v;
      if(k.final){
        for(let z=-10;z<=10;z++){
          const x=240+17.5*z;
          box([x,y+11,-39],z?1.4:2.4,z%2?4:9,2,"ceramic");
          if(!(z%4))engrave(k,x,y-10,-39,z>0?"+"+z/2:z/2,1.27,"chalk");
        }
        k.arrow([240,y,-36],[X,y,-36],2.2,c);
        if(f)k.ball([432,y,-33],5,(j?abs(b-a-6*e):abs(a+2*b-3))<.001?"glow":"red");
      }else{
        // Each small division is 0.25 m. A short bridge spans the
        // selected interval from this cart's own first exposure.
        for(let z=0;z<=16;z++){
          const x=94+18*z;
          box([x,y+11,-39],z%4?1.4:2,z%4?5:10,2,z%4?"steel":"chalk");
          if(!(z%4))engrave(k,x,y-10,-39,z/4,1.22,"chalk");
        }
        if(f&&X>94){
          rod([94,y-15,-34],[X,y-15,-34],1.45,"brass");
          box([94,y,-34],2,31,4,c);
        }
        if(f)for(let t=0;t<=2;t++)disc(k,94+72*t*(j?1+e:1-e),y,-35,5,4,c);
      }
      if(f||k.final){
        const key=k.final?(j?"guessB":"guessA"):(j?"jawB":"jawA");
        const tag=k.final?(j?"B の衝突後の速度":"A の衝突後の速度"):(j?"B の変位を測る":"A の変位を測る");
        const row=k.final?121+65*j:123+57*j;
        // Grip the outside edges to keep the two reading cursors
        // clear of the central exchange linkage at coincident x.
        const handle=k.final?y+(j?16:-16):y;
        box([X,y,-31],4,34,6,"brass");box([X,k.final?handle:y+16,-28],15,5,7,"hot");
        k.slide(tag,[X,handle,-27],key,(k.final?[65,415]:[94,382]).map(x=>[x,handle,-27,x,row]));
      }
    }
  });

  solid("momentum-cons",(k,[a,b,f,estimate,...slot])=>{
    const arrange=slot.length?slot:[0,1,2].map(i=>i<a-1?-1:i<a+b-2?1:0);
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
      // Put the speed vector and its sign on the moving car. Use
      // the same units both before and after engagement.
      if(!f){
        const y=136-34*(m-1),v=i?-2:3;
        k.arrow([x,y,0],[x+21*v,y,0],2.6,i?"hot":"blue");
        for(let j=1;j<abs(v);j++){
          const X=x+21*j*(i?-1:1);
          rod([X,y-5,0],[X,y+5,0],1.5,"chalk");
        }
        box([x,y-17,0],59,19,6,"dark");
        engrave(k,x,y-17,4,(v>0?"+":"")+v+"m/s",1.33,"chalk");
      }
      // The two coupling knuckles interlock on impact.
      const X=x+(i?-44:44);
      disc(k,X,155,6,6.6,6,f?"mint":"brass");
      disc(k,X,155,10,2.8,4,"dark");
      const key=k.final?"transfer":i?"east":"west";
      if(!k.final)mark(i?"右の貨車":"左の貨車",[x+(i?19:-19),155,27]);
      else if(m===3)k.slide("上段の荷箱",[x,97,19],key,(f?[197,283]:[102,378]).map(v=>[v,97,19,v,121]));
    }
    const {v,loss}=kit.studio.mechanics.coupling(a,b);
    if(f){
      const Y=max(a,b)===4?47:59;
      if(v)k.arrow([240,Y,0],[240+21*v,Y,0],2.5,"glow");
      else k.hoop([240,Y,0],6,2,"glow");
      box([240,Y-21,0],77,21,6,"dark");
      engrave(k,240,Y-21,4,(v>0?"+":"")+v+"m/s",1.42);
    }
    const x=k.final?92+14.8*(estimate-5):240+74*estimate;
    for(const X of [92,388])box([X,201,50],9,12,38,"slate");
    box([240,213,52],325,32,12,"dark");
    rod([92,212,62],[388,212,62],2.4,"steel");
    for(let i=0;i<=20;i++){
      const X=92+14.8*i,n=k.final?i+5:i/5-2;
      box([X,206,60],i%5?1.3:2,i%5?6:11,2,"chalk");
      if(!(i%5))engrave(k,X,221,60,!k.final&&n>0?"+"+n:n,1.12,"chalk");
      if(k.final&&i<20)box([X+7.4,208,60],1.1,3,2,"steel");
    }
    if(f){
      const result=k.final?92+14.8*(loss-5):240+74*v;
      box([result,205,66],4,19,4,"glow");
    }
    k.ball([x,212,62],7,"brass");
    k.slide(k.final?"吸収エネルギー予測つまみ":"最終速度の予測マーカー",[x,212,62],k.final?"absorb":"velocity",[[92,212,62,75,222],[388,212,62,395,222]]);
    mark("連結器",[f?240:146,155,12],"join");
    if(!k.final&&!f){
      box([240,10,-8],220,7,24,"steel");
      for(const x of [136,344])rod([x,10,-16],[x,187,-16],2,"slate");
      for(const [i,d]of arrange.entries()){
        const j=arrange.slice(0,i).filter(k=>k===d).length;
        const x=d?240+138*d:164+76*i,y=d?131-34*j:39;
        if(!d){rod([x,10,0],[x,y-13,0],2.5,"chrome");block(k,[x,y,0],54,31,41)}
        k.slide(["荷物 1","荷物 2","荷物 3"][i],[x,y,23],"crate"+i,[[102,y,23,102,d?145-24*j:30],[378,y,23,378,d?145-24*j:30]]);
      }
      // Two opposite momentum bars, drawn at the same scale.
      box([240,118,-16],180,70,9,"slate");
      rod([240,91,-9],[240,145,-9],1.5,"chalk");
      k.arrow([240,105,-6],[240+18*a,105,-6],2.6,"blue");
      k.arrow([240,132,-6],[240-12*b,132,-6],2.6,"hot");
      for(const [p,y]of [[3*a,105],[-2*b,132]])engrave(k,p<0?267:213,y,-5,p>0?"+"+p:p,1.25,"chalk");
      k.atlas?.(0,1,2,3,["荷役用つり台",[240,28,17]]);
    }else if(!k.final){
      disc(k,410,157,5,14,13,"brass");
      mark("積み込みに戻る",[410,157,13],"unload");
    }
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
    k.arrow([x-118,131,-14],[x-70,131,-14],2.3,"blue");
    // The dials set signed forces. Arrows report successive velocities,
    // which need not point in the direction of the latest force.
    rod([374,211,-23],[374,54,-23],3.8,"steel");
    box([374,67,-16],127,56,9,"dark");
    for(const [value,y,c,i]of [[u,54,"sun",1],[v,80,"glow",2]]){
      const X=x-42;
      if(abs(value)<1e-6)k.hoop([X,y,-16],5,1.9,c);
      else k.arrow([X,y,-16],[X+16*value,y,-16],2.3,c);
      const speed=round(value*1000)/1000;
      engrave(k,327,y,-10,"v"+i,1.27,c);
      engrave(k,391,y,-10,(speed>0?"+":"")+speed+"m/s",1.28,"chalk");
    }
    box([239,193,45],264,34,45,"dark");
    if(!k.final)box([239,191,55],264,48,25,"dark");
    if(k.final){
      // The area of each plate is proportional to impulse. The two
      // vertical stops slide together with a constant 0.5 s gap.
      box([238,194,68],230,10,6,"slate");
      for(let j=0;j<=20;j++)box([128+11*j,194,72],j%5?1.35:2,j%5?5:10,3,"chalk");
      for(const i of [0,1]){
        const force=i?c??b:b,min=i?4:6;
        const at=(time,f)=>[128+220*(time+i*.5),188-3.4*f,66];
        const [r,p,q]=at(t,force);
        const edge=i?348:128;
        box([(edge+r)/2,(p+188)/2,q-4],abs(edge-r),188-p,5,i?"copper":"mint");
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
      box([X+55,179,66],110,5,12,"blue");
      box([X+55,179,70],20,12,10,"hot");
      k.slide("休止区間",[X+55,179,74],"gap",[[194,179,74,160,96],[282,179,74,320,96]]);

    }else{
      for(const [i,f] of [a,b].entries()){
        const X=174+131*i;
        knob(k,X,191,68,15,f*.29,i?"mint":"brass");
        box([X+43,191,70],39,21,7,"rubber");
        engrave(k,X+43,191,75,(f>0?"+":"")+f+"N",1.44,"chalk");
        for(let j=-8;j<=6;j++){
          const a=j*.29;
          rod([X+20*sin(a),191-20*cos(a),72],[X+25*sin(a),191-25*cos(a),72],1.3,j?"steel":"sun");
        }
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

  solid("collision2d",(k,[d,v,f,guide])=>{
    const {box,rod,ball,mark}=k;
    k.view(5,52,[230,143,0],466);
    const P=(x,y,h=0)=>[240+.91*(x-240),138-h,.91*(y-120)];
    // One table unit on either axis has the same world length.
    // Use dark cloth so both outgoing rays remain visible.
    box([240,156,0],405,26,202,"dark");
    box([240,141,0],405,6,202,"slate");
    for(const z of [-99,99]){
      box([240,140,z],416,23,12,"wood");
      box([240,136,z*.928],391,10,5,"dark");
      for(let j=-3;j<=3;j++)rod([240+j*50,128,z],[240+j*50,129,z],2.3,j?"ceramic":"brass");
      for(const x of [40,440])rod([x,128,z],[x,151,z],9,"brass");
    }
    for(const x of [40,440]){
      box([x,140,0],13,23,199,"wood");
      for(const z of [-76,76]){
        box([x,194,z],19,61,19,"wood");
        box([x,219,z],23,7,24,"brass");
      }
    }
    const data=guide?kit.studio.mirrorShot(k.prior[0],d):null;
    const fixed=k.final||!f&&(d!==0||v!==3);
    const goals=data?[[...data.upper,"hot"],[...data.lower,"mint"]]:fixed?[[316.2,57.6,"hot"],[255.8,200.4,"mint"]]:[];
    for(const [x,y,c] of goals){
      rod(P(x,y),P(x,y,1),13,"rubber");
      k.hoop(P(x,y,1),13,1.6,"steel",[0,1,0]);
      k.hoop(P(x,y,1.6),8*.91,1.45,c,[0,1,0]);
    }
    const angle=data?.angle??(k.final?rad(d):0),X=cos(angle),Y=sin(angle);
    const sx=k.final?129:105,sy=data?.sy??(k.final?138:120+d);
    const long=(233-sx)*X+(120-sy)*Y,off=(120-sy)*X-(233-sx)*Y,hit=abs(off)<=30;
    const distance=long-sqrt(max(0,900-off**2)),x=sx+X*distance,y=sy+Y*distance;
    const start=P(sx,sy,14),tip=P(x,y,14),target=P(233,120,14),struck=hit&&(!k.final||f);
    const draw=v=>data?20+12*v:k.final?16*v:22+8*v;
    const grip=P(sx-draw(v)*X,sy-draw(v)*Y,19);
    const cue=(t,h=16)=>P(sx-t*X,sy-t*Y,h);
    // Keep the greatest draw on the rail even on the shorter rack.
    const rear=draw(k.final?6:7);
    rod(cue(rear+5,19),cue(14,14),5.2,"wood",2.8);
    rod(cue(21,14),cue(14,14),3.4,"ceramic");
    for(let i=1;i<=(k.final?6:7);i++){
      const t=draw(i);
      const h=14+5*(t-14)/(rear-9);
      rod(cue(t-1,h),cue(t+1,h),5.4,"dark");
    }
    rod(cue(draw(v)+4,19),cue(draw(v)-4,19),7,"brass");
    const end=hit?tip:P(sx+205*X,sy+205*Y,14);
    for(let i=0;i<12;i++){
      const point=t=>start.map((v,j)=>v+t*(end[j]-v));
      rod(point(i/12),point((i+.55)/12),.88,"chalk");
    }
    ball(struck?tip:start,13.65,"ceramic");ball(target,13.65,"hot");
    if(struck){
      const nx=(233-x)/30,ny=(120-y)/30,p=v*(X*nx+Y*ny);
      const ray=(x,y,u,w,c)=>{
        const g=max(1,u/(453-x),u/(26-x),w/(225-y),w/(15-y));
        k.arrow(P(x,y,14),P(x+u/g,y+w/g,14),1.65,c);
        if(!k.final){
          const h=hypot(u,w);
          for(let i=26;i<h/g-5;i+=26){
            const a=x+u*i/h,b=y+w*i/h;
            rod(P(a-5*w/h,b+5*u/h,14),P(a+5*w/h,b-5*u/h,14),.92,"chalk");
          }
        }
      };
      if(k.final){
        rod(P(x-18*nx,y-18*ny,28),P(233+18*nx,120+18*ny,28),1,"chalk");
        // This line of centres is perpendicular to the cue ball's
        // outgoing velocity, except in a head-on hit where it stops.
        if(abs(off)>1){
          const a=Math.sign(off)*ny,b=-Math.sign(off)*nx;
          k.path([P(x+11*nx,y+11*ny,28),P(x+11*(a+nx),y+11*(b+ny),28),P(x+11*a,y+11*b,28)],1.25,"dark");
        }
      }
      ray(x,y,26*(v*X-p*nx),26*(v*Y-p*ny),"glow");
      ray(233,120,26*p*nx,26*p*ny,"sun");
    }
    if(data){
      const compass=t=>P(233-78*cos(t),120-78*sin(t),2);
      k.path(seq(32,t=>compass(rad(-65+105*t))),1.3,"violet");
      rod(compass(rad(d)),P(233,120,2),1.1,"violet");
      k.ball(compass(rad(d)),4.2,"violet");
      k.hoop(P(x,y,2),13.65,1,"chalk",[0,1,0]);
      k.slide("接触ガイドを回す",compass(rad(d)),"contact",seq(32,t=>{
        const a=rad(-65+105*t);
        return [...compass(a),233-78*cos(a),120-78*sin(a)];
      }));
      k.slide("キューに沿って引く",grip,"drawBack",[1,6].map(v=>[...cue(draw(v),19),sx-draw(v)*X,sy-draw(v)*Y]));
      mark("手球",struck?tip:start,"shoot");
    }else if(k.final){
      k.pad("キューの後端",grip,"pullCue",
        plane((u,w)=>P(33+81*u,108+60*w,19),(u,w)=>[33+81*u,108+60*w]));
      mark("手球",struck?tip:start,"strike");
    }else{
      k.slide("キューの後端",grip,"springCue",[1,7].map(q=>[...P(105-draw(q),sy,19),45+16*q,198]));
      // Aim by moving the guide parallel to the table edge, before contact.
      k.hoop(start,8,1.7,"ray",[0,1,0]);
      rod(P(105,93,1),P(105,147,1),1.1,"steel");
      for(let z=-3;z<=3;z++)rod(P(101,120+z*9,1),P(109,120+z*9,1),1.1,z?"steel":"sun");
      k.slide("手球の照準リング",start,"spot",[93,147].map(y=>[...P(105,y,14),105,y]));
    }
    mark("的球",target);
  });


  solid("recoil",(k,state)=>{
    const fresh=k.final&&state[0]===-1,[mask,p,peak,...order]=fresh?state.slice(2):state;
    const {rod,box,mark}=k;
    k.view(-18,fresh?24:31,[240,fresh?129:122,0],470);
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
      const sign=impulse>0?"+"+impulse:impulse;
      if(!gone){
        block(k,[x,137,z],57,34,39,c);
        box([x,137,z+20],54,21,3,"dark");
        engrave(k,x,137,z+23,sign+"N·s",1.31,"chalk");
      }else k.hoop([x,151,z],14,2,c,[0,1,0]);
      k.arrow([x,106,z],[x+10*impulse,106,z],2.3,gone?"haze":c);
      if(!k.final)mark(["貨物 A","貨物 B","貨物 C","貨物 D"][i],[x,gone?151:125,z],"abcd"[i]);
    });
    if(!k.final){
      disc(k,238,171,70,8,10,"red");mark("回収スイッチ",[238,171,76],"again");
    }
    // The signed recoil opposes the momentum carried out of the bay.
    // Keep a permanent mark at the largest absolute excursion.
    for(const X of [95,383])rod([X,155,-64],[X,43,-64],3,"chrome");
    box([215,54,-64],362,47,10,"dark");
    engrave(k,67,54,-57,"N·s",1.52,"chalk");
    const limit=k.final?3:4;
    box([239,60,-58],2*19*limit,13,3,"mint");
    for(let j=-7;j<=7;j++){
      const X=239+19*j;
      box([X,64,-55],j%3?1.35:2,j%3?6:12,3,"chalk");
      if(!(j%3))engrave(k,X,43,-56,j>0?"+"+j:j,1.2,"chalk");
    }
    if(peak)for(const d of [-1,1])box([239+d*19*peak,60,-53],3,20,2,peak>limit?"laser":"sun");
    if(p)k.arrow([239,57,-50],[239+19*p,57,-50],2.6,abs(p)>limit?"laser":"sun");
    else k.ball([239,57,-50],4,"sun");
    if(k.final){
      k.path([bay(55,144),...order.map(i=>[positions[i][0],91,positions[i][1]])],2.3,peak>3?"laser":"glow");
      k.pad("荷下ろし用ハッチ",bay(55,144),fresh?"dispatch":"order",plane((u,v)=>bay(20+440*u,16+159*v),(u,v)=>[20+440*u,16+159*v]));
      mark("貨物室のレール",[307,155,64]);
      if(fresh){
        const {plot}=kit.studio.bayDrift(state[1],order),X=103+58*state[1]/8;
        box([222,194,74],367,58,10,"dark");
        for(let j=0;j<=6;j++)box([45+58*j,194,81],1.6,9,2,"steel");
        rod([45,194,81],[393,194,81],1,"steel");
        if(mask)k.path(plot.map(([x,y])=>[x,y-11,84]),1.7,peak>3?"red":"mint");
        box([X,194,87],2.6,48,3,"brass");
        k.ball([X,194,89],5,"hot");
        k.slide("3 個目の放出時刻",[X,194,89],"pause",[[132,194,89,132,208],[335,194,89,335,208]]);
      }
    }
  });

  solid("ballistic-pendulum",(k,[v,h,f,m=0,mass])=>{
    const {rod,box,mark}=k;
    k.view(14,12,[237,125,0],443);
    k.baseplate(235,219,425,130);
    for(const X of [205,415])k.stand(X,29,-29,218);
    rod([202,30,-29],[419,30,-29],4,"chrome");
    rod([252,30,-29],[252,30,0],4,"steel");
    disc(k,252,30,0,11,25,"brass");
    disc(k,252,30,14,6,7,"slate");
    disc(k,252,30,19,3,4,"chrome");
    // Calibration starts at the flag and ends at the photogate. Only
    // the impact trial goes the other way, from the gate up the arc.
    const speed=k.final?198*m/((mass??990)+m):sqrt(19.6*h/100),height=k.final?100*speed**2/19.6:h;
    const radius=mass=>8*Math.cbrt(mass/10);
    const scale=k.final?2.4:3.5,top=181-scale*height,tip=252+sqrt(max(0,151**2-(top-30)**2));
    const raised=k.final?f:!f,x=raised?tip:252,y=raised?top:181;
    const angle=atan2(tip-252,top-30);
    for(let i=0;i<=10;i++){
      const a=i*.15;
      rod([252+151*sin(a),30+151*cos(a),-17],[252+159*sin(a),30+159*cos(a),-17],1.2,"steel");
    }
    if(f)k.path(seq(46,t=>[252+151*sin(angle*t),30+151*cos(angle*t),1]),1.35,"ray");
    for(const d of [-1,1])rod([252,30,8*d],[x,y,8*d],1.3,"steel");
    box([x,y,0],42,28,30,"wood");box([x-21,y,0],5,24,31,"brass");
    disc(k,x,y,15,4,7,"brass");
    if(k.final&&f){
      const r=radius(m);
      k.ball([x-25,y,0],.75*r,"hot",r/sqrt(.75),r/sqrt(.75));
      k.arrow([268,181,10],[268+42*speed,181,10],1.9,abs(v-speed)<=.025?"glow":"laser");
    }
    if(!k.final&&f){
      box([tip,top,0],42,28,30,"haze");
      k.arrow([228,181,10],[228-42*speed,181,10],1.9,abs(v-speed)<=.025?"glow":"laser");
    }
    fork(k,252,204,0);box([252,216,0],40,6,70,"steel");
    box([134,191,38],64,54,44,"dark");
    knob(k,134,191,61,17,(v-2)*1.1);
    for(let j=0;j<=16;j++){
      const a=(j-8)*.275,d=j%4?23:27;
      rod([134+20*sin(a),191-20*cos(a),63],[134+d*sin(a),191-d*cos(a),63],1.28,j%4?"steel":"hot");
    }
    box([82,196,38],52,44,44,"slate");
    box([82,196,61],46,25,5,"rubber");
    engrave(k,82,192,65,v.toFixed(1),1.75,"glow");
    engrave(k,82,207,65,"m/s",1.07,"chalk");
    k.slide("速度ゲートの設定",[134+15*sin((v-2)*1.1),191-15*cos((v-2)*1.1),73],mass!=null?"match":"gate",dial(134,191,73,15,-2.2,2.2,t=>[55+160*t,111]));
    if(k.final){
      if(mass!=null){
        const pos=286+(mass-810)*.4;
        box([350,197,39],152,39,27,"slate");
        rod([286,196,55],[414,196,55],3,"chrome");
        for(let j=0;j<=32;j++)box([286+4*j,209,56],1.3,j%4?5:10,2,"chalk");
        for(let j=0;j<(mass-810)/10;j++)box([288+j*4,196,55],3.7,10,10,j%4?"brass":"hot");
        box([pos,196,61],7,20,6,"blue");k.ball([pos,196,68],5,"brass");
        for(let j=0;j<=(mass-810)/40;j++)box([x-14+j*4,y,16],2,17,2,"brass");
        k.slide("振り子のおもり",[pos,196,68],"ballast",[[286,196,68,261,214],[414,196,68,421,214]]);
      }
      rod([55,181,0],[190,181,0],10,"slate");
      for(let j=0;j<2;j++)rod([79+80*j,181,0],[79+80*j,217,0],4,"steel");
      rod([178,181,0],[192,181,0],14,"chrome");
      rod([191,181,0],[194,181,0],9,"dark");
      if(m&&!f)k.ball([203,181,0],radius(m),"hot");
      // All five pellets have the same density. Stagger the rows
      // so that adjacent masses have distinct touch points.
      const mounts=[];
      for(const [X,Y]of [[105,64],[105,121]])box([X,Y,-25],166,13,37,"wood");
      for(const x of [29,181])rod([x,62,-25],[x,218,-25],4,"steel");
      for(let i=0;i<5;i++){
        const x=i<3?48+56*i:76+(i-3)*56,y=i<3?64:121,mass=6+i*2,r=radius(mass);
        const at=[x,y-r-7,-25];
        mounts.push(at);
        k.ball(at,r,mass===m?"haze":"copper");
        k.hoop([x,y-7,-25],r*.65,1.15,"steel",[0,1,0]);
        box([x,y,-6],44,16,4,"dark");
        engrave(k,x,y,-3,mass,1.42,mass===m?"sun":"chalk");
      }
      mark("粘土の発射筒",[182,181,0],"impact");
      mounts.forEach((p,i)=>mark((6+2*i)+" g",p,"clay"+i));
    }else mark("振り子の解放装置",[252,30,0],"release");
    // Only the fixed target is visible before the flight. After the
    // release we compare its height with the block's actual centre.
    const H=181-scale*h;
    const maximum=mass!=null?60:40;
    box([431,181-scale*maximum/2,-32],27,maximum*scale+18,7,"dark");
    for(let j=0;j<=maximum;j+=2){
      const Y=181-scale*j;
      box([423,Y,-27],j%10?5:10,1.3,2,"chalk");
      if(!(j%10))engrave(k,436,Y,-27,j,1,"chalk");
    }
    for(let j=0;j<8;j++)rod([274+j*15,H,-27],[282+j*15,H,-27],.95,"mint");
    if(k.final&&f)k.arrow([412,top,-21],[424,top,-21],1.7,abs(height-h)<=.5?"glow":"laser");
    box([415,H,-29],13,13,17,"brass");rod([415,H,-29],[381,H,-29],2,"hot");
    if(!k.final){
      disc(k,415,H,-18,5,6,"brass");
      k.slide("上昇高の目印",[415,H,-15],"flag",[[415,41,-15,425,43],[415,181,-15,425,183]]);
    }
  });

  solid("center-of-mass",(k,[a,b,j,w=0,r=0,t=0,Lx,Hx,side])=>{
    const {rod,box,mark}=k;
    k.view(14,39,[239,122,0],449);
    box([240,152,0],367,8,195,"slate");
    // The origin and metre-free grid match the top view. One load
    // unit is one battery. The camera carries two of them in mass.
    for(const z of [-93,93])box([240,152,z],372,13,6,"dark");
    for(const X of [63,417])box([X,152,0],7,13,190,"dark");
    for(let i=-8;i<=8;i++){
      const X=240+i*20;
      box([X,145,91],i%2?1.5:2,2,i%2?5:9,"brass");
      if(!(i%2))engrave(k,X,152,97,i,1,"chalk");
    }
    for(const X of [216,264]){
      rod([X,145,-84],[X,145,-35],1.8,"blue");
      for(let i=-4;i<=-2;i++)rod([X,145,i*20],[X,143,i*20],3,"brass");
    }
    for(const X of [280,380])rod([X,145,-60],[X,145,60],1.6,"brass");
    for(const z of [-60,60])rod([280,145,z],[380,145,z],1.6,"brass");
    for(let i=-8;i<=8;i++)box([240+i*20,147,0],1,1,165,"steel");
    for(let j=-4;j<=4;j++)box([240,147,j*20],324,1,1,"steel");
    for(const x of [67,413])for(const z of [-81,81]){
      rod([x,145,z],[240,34,0],1.25,"chrome");
      k.ball([x,145,z],5,"brass");
    }
    k.hoop([240,26,0],10,2.9,"brass");
    k.ball([240,36,0],5.7,"slate");
    for(const [x,z] of [[120,20],[240,20*j]]){
      box([x,133,z],35,27,25,"blue");box([x,118,z],33,4,24,"dark");
      box([x,132,z+13],22,16,3,"dark");
      engrave(k,x,132,z+15,"1",1.44,"chalk");
      for(const d of [-1,1])rod([x+13*d,116,z],[x+13*d,112,z],3,d>0?"red":"steel");
    }
    // At the innermost camera position the housings still clear each other.
    const x=240+20*a,z=20*b;
    box([x,133,z],39,27,33,"dark");disc(k,x,132,z+19,14,17,"steel");
    for(let d=20;d<28;d+=3)k.hoop([x,132,z+d],14,.9,"dark");
    disc(k,x,132,z+28,12,3,"dark");
    disc(k,x,132,z+30,9,3,"blue");
    disc(k,x,132,z+32,6,3,"glass");
    k.ball([x-3,129,z+34],1.9,"chalk");
    box([x,116,z],14,10,13,"slate");
    engrave(k,x,116,z+7,"2",1.06,"chalk");
    // Counterweights clip onto a lower tray, clear of the camera
    // and battery slots even when their plan-view projections coincide.
    if(w){
      for(let i=0;i<w;i++)rod([240+20*r,157+13*i,20*t],[240+20*r,169+13*i,20*t],14,"brass");
      const old=[240+20*(2*a-6)/4,103,20*(2*b+j+1)/4];
      k.ball(old,4,"chalk");rod(old,[240+20*r,103,20*t],1.1,"haze");
      // A dotted sight line projects the underside socket without a rod through the payload.
      for(let h=110;h<157;h+=8)rod([240+20*r,h,20*t],[240+20*r,h+3,20*t],1.17,"haze");
      k.hoop([240+20*r,103,20*t],8,1.6,"brass",[0,1,0]);
    }
    const pair=side!=null;
    const dx=pair?(2*a-6+Lx+2*Hx)/7:(2*a-6+w*r)/(4+w);
    const dz=pair?(2*b+j+1-side)/7:(2*b+j+1+w*t)/(4+w);
    k.hoop([240,146,0],10,1.6,"ceramic",[0,1,0]);
    const center=[240+20*dx,145,20*dz];
    rod(center,[240,34,0],1,"laser");k.ball(center,5,"sun");
    if(dx||dz)k.arrow([240,145,0],center,1.65,"laser");
    else k.hoop([240,145,0],7,1.7,"glow",[0,1,0]);
    if(pair){
      for(const z of [-40,40]){
        rod([80,159,z],[400,159,z],3,"chrome");rod([80,147,z],[400,147,z],1,"brass");
        for(let i=0;i<=16;i++)rod([80+i*20,148,z],[80+i*20,145,z],2.6,"dark");
      }
      for(const [i,v,c]of [[1,Lx,"brass"],[2,Hx,"violet"]]){
        const x=240+v*20,z=20*side*(i===1?1:-1);
        for(let h=0;h<i;h++)rod([x,161+12*h,z],[x,172+12*h,z],12,c);
        for(let h=103;h<161;h+=7)rod([x,h,z],[x,h+3,z],1.03,"haze");
        k.hoop([x,103,z],10,2,c,[0,1,0]);
        if(i===2)k.hoop([x,103,z],16,1.7,c,[0,1,0]);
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
    k.view(k.final?18:22,k.final?14:17,[240,k.final?134:151,0],455);
    k.baseplate(240,k.final?239:262,435,124);
    if(k.final){
      const force=[0,a,F,d,0],X=i=>56+i*89,Y=f=>148-15*f;
      const h=Y(F);
      for(const x of [40,428])k.stand(x,12,-35,238);
      rod([40,13,-35],[428,13,-35],5,"steel");
      rod([234,13,-35],[234,13,0],4,"steel");
      k.coil([234,13,0],[234,h-27,0],10,6,1.35,"copper");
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
      const [peak,H,T]=k.prior[0];
      const old=t=>t<peak?t*t*H/(2*peak):H*(T-(T-t)**2/(T-peak))/2;
      k.path(seq(40,s=>[X(4*s),206-3.3*old(4*s),19.5]),1.1,"steel");
      // A physical witness at two seconds ties the centre pin to the
      // partial impulse. The last marker stays put as pins are traded.
      for(const i of [2,4]){
        const impulse=i===2?a+F/2:J;
        k.ball([X(i),206-3.3*impulse,23],3.5,i===2?"sun":"glow");
      }
      // A constant-length ruler makes a small shift in the impulse
      // visible before the final marker where the traces meet again.
      const impulse=a+F/2,split=q=>X(0)+356*q/J,mid=split(impulse);
      box([234,226,10],382,22,47,"dark");
      for(const [left,right,value,colour] of [
        [56,mid,impulse,"sun"],[mid,412,J-impulse,"ray"]
      ]){
        box([(left+right)/2,225,35],right-left,19,4,colour);
        // Leave the direct pin-to-label sight lines clear in portrait.
        engrave(k,left===56?89:379,225,38,value+"N·s",1.34,"dark");
      }
      for(let j=0;j<=J;j++)box([split(j),213,35],1.4,j%2?4:6,2,"ceramic");
      box([split(old(2)),225,43],2,23,2,"chalk");
      box([mid,225,40],4,22,3,"rubber");
      k.prism([[mid-6,208],[mid+6,208],[mid,216]],39,4,"ceramic");
      rod([56,Y(5),-20],[412,Y(5),-20],1.7,"red");
      const pins=[1,2,3].map(i=>[X(i),Y(force[i]),27]);
      const stops=pins.map(([x,y,z],i)=>[x,y,z,149+84*i,110-11*force[i+1]]);
      pins.forEach(([x,y,z],i)=>{
        const previous=Y(H*min((i+1)/peak,(T-i-1)/(T-peak)));
        rod([x,148,20],[x,y,20],2.3,"chrome");
        rod([x-13,previous,21],[x+13,previous,21],1.45,"chalk");
        disc(k,x,y,z,10,10,force[i+1]>5?"red":i===1?"sun":"mint");
        disc(k,x,y,z+6,4,5,"chrome");
      });
      k.slide("中央のピン",pins[1],"shear",stops);
      mark("行程の終点",[X(4),148,17]);
      mark("ばね付き従動ローラー",[234,h-18,-3]);
      k.slide("前半のピン",pins[0],"early",stops);
      k.slide("後半のピン",pins[2],"late",stops);
      return;
    }
    // A triangular cam under a spring follower converts travel into force.
    const x=56+68*a,end=56+68*d,y=218-9*F;
    const z=218-9*F*(a>2?2/a:(d-2)/(d-a));
    k.stand(51,53,-31,260);
    rod([51,53,-31],[192,53,-31],5,"steel");
    rod([192,53,-31],[192,53,-8],5,"steel");
    k.coil([192,54,-8],[192,z-29,-8],10,7,2.4,"copper");
    box([192,z-25,-8],27,9,24,"slate");
    rod([192,z-25,-8],[192,z-10,-8],3,"steel");
    wheel(k,192,z-9,-8,9,"dark");
    disc(k,192,z-9,-8,3,18,"brass");
    k.prism([[56,218],[x,y],[end,218]],0,33,"blue");
    k.path([[56,217,18],[x,y-1,18],[end,217,18]],2,"chrome");
    // The follower is on the back face. Put the movable pin on a
    // projecting spindle so it can still be gripped at t = 2 s.
    disc(k,x,y,34,3.7,39,"steel");
    disc(k,x,y,52,9,11,"brass");
    disc(k,x,y,58,5,3,"hot");
    box([end,219,24],15,21,12,"slate");
    disc(k,end,218,33,6,11,"mint");
    box([232,225,0],379,13,52,"steel");
    for(const u of [75,392])box([u,246,0],14,29,48,"slate");
    scale(k,56,396,242,45,20,4);
    const impulse=t=>t<=a?F*t*t/(2*a):F*d/2-F*(d-t)**2/(2*(d-a));
    // The trace integrates the force profile, measured in 5 N·s rows.
    // Give the integral its own time axis, clear of the follower and
    // the highest possible cam. The gold column still denotes t = 2 s.
    const time=t=>303+29*t;
    box([364,100,-53],215,149,9,"dark");
    for(const X of [266,425])box([X,217,-53],9,87,9,"slate");
    for(let i=0;i<=5;i++){
      const X=time(i),T=150-20*i;
      rod([X,50,-48],[X,150,-48],.89,i===2?"brass":"slate");
      rod([time(0),T,-48],[time(5),T,-48],.89,"slate");
      engrave(k,279,T,-46,i*5,1.14,"chalk");
      engrave(k,X,162,-46,i,1.14,i===2?"sun":"chalk");
    }
    engrave(k,279,35,-46,"N·s",1.13,"ray");
    engrave(k,464,162,-46,"s",1.27,"ray");
    k.path(seq(48,t=>[time(d*t),150-4*impulse(d*t),-46]),1.84,"glow");
    k.ball([time(2),150-4*impulse(2),-46],4,"sun");
    rod([192,221,23],[192,z,23],1.4,"sun");
    k.pad("力のピーク調整ピン",[x,y,59],"peak",
      plane((u,v)=>[73+153*u,128+81*v,59],(u,v)=>[78+162*u,35+144*v]));
    k.slide("行程の終点",[end,218,38],"end",[[260,218,38,276,195],[396,218,38,420,195]]);
    mark("ばね付き従動ローラー",[192,z-9,-17]);
    rod([22,218,25],[56,218,25],2.1,"chrome");
    k.prism([[18,200],[35,208],[22,222],[16,216]],25,9,"chrome");
    disc(k,22,218,25,7,12,"hot");
    k.pad("カムの刃先",[22,218,29],"cam",
      plane((u,v)=>[22+374*u,128+90*v,29],(u,v)=>[24+396*u,35+160*v]));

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
      // Paired collars on the fast nozzle make the two engine
      // settings legible even before ignition. Exhaust speed is
      // shown by length, not by the mass of propellant consumed.
      const seats=j<0?[93,103]:[98];
      for(const p of seats)craft.hoop([p,y,z],22-13*(p-83)/34,1.8,col,[1,0,0]);
      if((k.final?v:burns.length)&&fast===(j<0)){
        const length=fast?64:32;
        rod([81,y,z],[81-length,y,z],13,fast?"sun":"ray",0);
        for(const d of [-1,1])rod([81,y+14*d,z],[81-length*.7,y+8*d,z],1.9,fast?"hot":"mint",0);
      }
      if(!k.final)mark(j>0?"低速噴射ノズル":"高速噴射ノズル",[92,y,z],j>0?"low":"high");
    }
    for(const z of [-1,1])for(let j=1;j<5;j++)rod([136+40*j,80,31*z],[136+40*j,96,39*z],1.7,"chalk");
    for(const z of [-36,36]){
      rod([134,104,z],[331,104,z],3,"brass");
      // A stepped sight gauge stays legible through either side of the tank.
      for(let i=0;i<5;i++){
        // The cut-off valve can leave a fraction in one cell.
        const x=156+40*i,fill=clip(left-4+i,0,1);
        box([x,89,z],33,12,4,"dark");
        box([x+15*(1-fill),89,z+Math.sign(z)*3],30*fill,8,3,"mint");
      }
      box([296,73,z*.75],79,4,6,"steel");
      // A pair of fixed retaining bands distinguishes the final two
      // tonnes in the reservoir from the three-tonne flight allowance.
      for(let j=0;j<2;j++)box([257+78*j,76,z*.75],4,10,6,"steel");
    }
    for(const i of [-1,1]){
      box([291,104,i*70],69,5,64,"blue");
      for(let j=0;j<5;j++)box([268+11*j,101,i*70],1,1,61,"chrome");
      for(const d of [-1,1])box([291,101,i*70+30*d],69,2,3,"chrome");
      rod([366,104,i*31],[366,104,i*38],12,"slate");
      rod([366,104,i*38],[366,104,i*39],8,"blue");
      craft.hoop([366,104,i*39],9,1.3,"chrome");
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
      for(const X of [x-35,x+35])k.hoop([X,166,-15],13,2,"steel",[1,0,0]);
      k.slide("高速噴射のスリーブ",[x,166,0],"burnWindow",[[158,166,0,120,127],[310,166,0,360,127]]);
      k.rod([120,208,18],[348,208,18],4,"chrome");
      for(let i=0;i<=60;i++)k.box([120+i*3.8,190,18],1.3,i%10?i%2?4:7:14,3,i%10?"steel":"chalk");
      k.box([234,189,14],236,18,5,"slate");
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
        for(let i=0;i<=30;i++){
          const X=120+8*i;
          k.box([X,201,31],i%5?1.4:2,i%5?5:10,3,"chalk");
          if(!(i%10))engrave(k,X,181,31,10*i,1.1,"chalk");
        }
        k.box([x,189,35],13,25,9,"hot");
        k.slide("最終増速の遮断弁",[x,189,38],"cutoff",[[121.6,189,38,62.4,206],[360,189,38,420,206]]);
      }
      mark("タンク",[247,104,27],"refill");
    }
  });

  solid("multistage-rocket",(k,[a,b,split,v,nozzle])=>{
    const {rod,box,mark}=k;
    k.view(-16,25,[239,119,0],467);
    if(!k.final&&nozzle===-1){
      k.view(5,8,[240,119,7],486);
      box([240,118,-14],440,222,17,"slate");
      box([240,118,-3],424,207,7,"ceramic");
      box([240,226,-5],443,12,58,"dark");
      for(const x of [39,441])for(const y of [27,206])k.ball([x,y,1],3.5,"chrome");
      const X=m=>64+46*(10-m),Y=u=>190-66*u;
      const first=m=>2*Math.log(10/m),lift=first(6+a),second=m=>lift+2*Math.log(4/m);
      const pos=(m,u,z=3)=>[X(m),Y(u),z];
      for(let j=0;j<=40;j++){
        const m=10-j*.2;
        if(j%5===0)rod(pos(m,0),pos(m,2.5),.5,"steel");
        rod(pos(m,0),pos(m,j%5?-.06:-.12),.8,"steel");
      }
      for(let j=0;j<=5;j++)rod(pos(10,j/2),pos(2,j/2),j?.55:1.5,j?"steel":"dark");
      for(let i=2;i<=10;i++)engrave(k,X(i),208,4,i,1.06,"dark");
      for(let i=0;i<=2;i++)engrave(k,48,Y(i),4,i,1.15,"dark");
      rod(pos(2.6,1.26,5),pos(2.6,1.56,5),1.4,"laser");
      rod(pos(2.8,1.41,5),pos(2.4,1.41,5),1.4,"laser");
      k.path(seq(32,t=>{const m=10-(4-a)*t;return pos(m,first(m),7)}),2.7,"brass");
      rod(pos(6+a,lift,7),pos(4,lift,7),2.4,"violet");
      k.path(seq(24,t=>{const m=4-(2-b)*t;return pos(m,second(m),7)}),2.7,"mint");
      for(const [lo,hi,m,fn,color,label,key] of [
        [10,6,6+a,first,"brass","分離ペン","sepStylus"],
        [4,2,2+b,second,"mint","停止ペン","stopStylus"]
      ]){
        const pen=pos(m,fn(m),23);
        rod([X(lo),30,11],[X(hi),30,11],2.5,"chrome");
        box([X(m),30,11],13,15,13,"slate");
        rod([X(m),30,10],pos(m,fn(m),10),1.6,"steel");
        rod(pos(m,fn(m),6),pen,4.2,color,6);
        k.ball(pen,6.2,color);
        k.slide(label,pen,key,seq(20,t=>{
          const s=lo+(hi-lo)*t;
          return [...pos(s,fn(s),23),X(s),Y(fn(s))];
        }));
      }
      return;
    }
    // Transparent feed lines are avoided here. The bright band is
    // the separation catch, while each engraved tank has its own
    // mass divisions. Stage one holds four tonnes and stage two two.
    function engine(x,y,z,r){
      rod([x,y,z],[x-2,y,z],r,"rubber");
      k.hoop([x-2,y,z],r,1.8,"steel",[1,0,0]);
      rod([x-1,y,z],[x-3,y,z],r*.44,"copper");
    }
    function level(x,y,z,m,w){
      box([x+m*w/2,y,z],m*w+4,12,4,"dark");
      for(let i=0;i<=m*4;i++){
        const top=i%4?i%2?4:7:11;
        box([x+w*i/4,y+5.5-top/2,z+2.6],i%4?1.4:2,top,2,i%4?"steel":"chalk");
      }
    }
    function separator(x,y,r){
      k.hoop([x,y,0],r,3,"brass",[1,0,0]);
      for(const d of [-1,1]){
        box([x,y,d*r],15,21,10,"dark");
        box([x,y,d*(r+5)],9,11,3,"hot");
      }
    }
    function windows(){
      for(const d of [-1,1]){
        rod([369,110,28*d],[369,110,34*d],11,"slate");
        rod([369,110,34*d],[369,110,36*d],8,"blue");
        k.hoop([369,110,36*d],8.8,1.7,"chrome");
      }
    }
    windows();
    if(k.final){
      const timed=nozzle!=null;
      const window=timed?kit.studio.launchWindow(a,nozzle):null;
      if(timed){a=window.burn/10;b=window.left}
      const Y=split?184:112,off=split?-57:0;
      const stage=(x,r=0)=>[x+off,Y+r,0];
      rod(stage(103),stage(241),36,"glass");
      rod(stage(107),stage(107+(split?4-a:4)*32),32,"hot");
      for(const x of [106,235])k.hoop(stage(x),36,3.7,"chrome",[1,0,0]);
      for(const z of [-14,14]){
        rod([106+off,Y,z],[78+off,Y,z],7,"dark",13);
        engine(78+off,Y,z,13);
      }
      level(107+off,Y,37,4,32);
      level(252,112,33,2,45);
      separator(242+off,Y,32);
      const event=stage(107+32*(4-a));
      k.hoop(event,40,2.5,"hot",[1,0,0]);
      box([event[0],Y-39,0],14,10,20,"hot");
      rod([246,112,0],[349,112,0],31,"glass");
      rod([342-45*(split?b:2),112,0],[342,112,0],27,"water");
      for(const x of [246,346])k.hoop([x,112,0],32,3,"steel",[1,0,0]);
      k.hoop([342-45*b,112,0],37,2.45,"mint",[1,0,0]);
      box([342-45*b,112,37],9,18,7,"glow");
      box([342-45*.3,102,34],2,8,3,"red");
      rod([350,112,0],[386,112,0],32,"ceramic");rod([386,112,0],[435,112,0],32,"ceramic",4);
      if(split){
        const spent=round(100*(a+2-b))/100,lo=max(0,Math.ceil(round(100*(spent-2))/10)/10),hi=min(4,Math.floor(round(100*spent)/10)/10);
        if(!timed&&hi-lo>=.7){
          const p=t=>[89+74*t,207,51];
          rod(p(lo),p(hi),3,"violet");box(p(a),10,17,14,"brass");
          for(let j=0;j<=round(10*(hi-lo));j++)box([89+74*(lo+j/10),211,52],1.5,j%5?8:15,3,"steel");
          k.slide("同じ消費量での配分レバー",p(a),"budget",[lo,hi].map(q=>[...p(q),85+80*q,202]));
        }
        const r=timed&&nozzle===2?16:24;
        rod([249,112,0],[211,112,0],11,"slate",r);
        engine(211,112,0,r);
        k.arrow([239,53,0],[239+65*v,53,0],2.5,b<.3?"laser":"glow");
      }else rod([241,112,0],[248,112,0],34,"slate");
      if(timed){
        const radius=nozzle===2?16:24;
        if(!split){
          rod([257,113,26],[257,126,41],4,"steel");
          k.hoop([257,130,43],radius,2.5,"brass");
          disc(k,257,130,43,8,7,"hot");
        }
        const panel=s=>[64+4.86*s,207,62];
        box([244,207,53],382,33,9,"dark");
        rod(panel(0),panel(74),3,"slate");rod(panel(0),panel(window.burn),3,"hot");
        rod(panel(window.t),panel(74-window.coast),3,"mint");
        for(let j=0;j<=74;j+=2)box([64+4.86*j,215,61],1.4,j%10?3:7,3,j%10?"steel":"chalk");
        box(panel(window.t),7,22,10,"brass");
        k.slide("第 1 段の分離時刻",panel(window.t),"pin",[0,74].map(s=>[...panel(s),47+5.2*s,182]));
        mark("第 2 段のエンジンを交換",split?[219,112,16]:[257,130,46],"engine");
        mark("試験飛行の点火器",[358,112,23],"run");return;
      }
      k.slide("第 1 段分離マーカー",[event[0],Y-38,0],"separateAt",[[235+off,Y-38,0,85,69],[107+off,Y-38,0,405,69]]);
      k.slide("第 2 段の残量目印",[342-45*b,112,34],"reserve",[[342,112,34,85,159],[252,112,34,405,159]]);
      mark("試験飛行の点火器",[358,112,23],"mission");
      return;
    }
    // The spent stage leaves the assembly and takes its dry mass with it.
    if(!split){
      for(const z of [-21,21]){
        rod([92,111,z],[43,111,z],9,"slate",20);
        engine(43,111,z,20);
      }
      rod([91,111,0],[224,111,0],43,"glass");
      rod([222-32*a,111,0],[222,111,0],39,"hot");
      for(const x of [92,104,205,221])k.hoop([x,111,0],43,4,"steel",[1,0,0]);
      for(const z of [-39,39])rod([95,111,z],[225,111,z],5,"brass");
      rod([226,111,0],[242,111,0],43,"slate",33);
      level(94,111,44,4,32);
      separator(230,111,41);
      mark("第 1 段燃料槽",[155,111,36],"first");
    }else{
      rod([265,111,0],[209,111,0],13,"slate",26);
      rod([265,111,0],[251,111,0],18,"brass");
      engine(209,111,0,26);
    }
    rod([243,111,0],[344,111,0],32,"glass");
    rod([339-44*b,111,0],[339,111,0],28,"water");
    for(const x of [248,259,344])k.hoop([x,111,0],32,3,"steel",[1,0,0]);
    rod([345,111,0],[386,111,0],32,"ceramic");
    rod([386,111,0],[438,111,0],32,"ceramic",4);
    k.ball([437,111,0],4,"brass");
    level(251,111,33,2,44);
    if(k.prior.length)k.arrow([247,23,0],[247+61*k.prior[0][3],23,0],1.7,"haze");
    if(v)k.arrow([247,47,0],[247+61*v,47,0],2.3,"glow");
    if(!split)mark("段間分離リング",[229,111,40],"split");
    mark("第 2 段燃料槽",[293,111,29],"next");
    mark("ペイロード部",[371,111,22],"again");
  });


  solid("water-rocket",(k,state)=>{
    const [w,p,f,prevW,prevP]=state,{cup,tank,at,net:current}=kit.studio.waterFrame(state);
    const {rod,box,mark}=k;
    k.view(-16,14,[223,125,0],367);
    k.baseplate(228,226,337,134);
    const x=152,y=159-12*w,net=.1*p-(.2+w/10)*9.8;
    // The retaining collar records the initial level independently of the
    // liquid. The tank and collector exchange the same measured volume.
    rod([x,159,0],[x,39,0],37,"glass");
    k.ball([x,39,0],37,"glass",13,37);
    rod([x,159,0],[x,171,0],37,"steel",11);
    for(const h of [39,159])k.hoop([x,h,0],37,2.5,"chrome",[0,1,0]);
    if(tank>0){
      const surface=159-120*tank;
      rod([x,159,0],[x,surface,0],35,"blue");
      rod([x,surface,0],[x,surface-.8,0],34.8,"ray");
      for(let i=1;i<10*tank;i+=3)k.ball([x+17,159-12*i,30],1.7,"chalk");
    }
    k.hoop([x,y,0],38,2,"mint",[0,1,0]);
    box([x+12,y,36],14,7,6,"mint");
    for(const d of [-1,1]){
      rod([x+46*d,225,-62],[x+46*d,135,-62],5,"slate");
      rod([x+46*d,159,-62],[x+46*d,159,0],4,"steel");
      box([x+38*d,159,0],24,8,17,"steel");
    }
    box([x-12,99,35],17,123,3,"dark");
    for(let i=0;i<=10;i++)box([x-10,159-12*i,37],i%5?10:17,1.7,2,"chalk");
    rod([x,171,0],[x,179,0],11,"steel");rod([x,179,0],[x,186,0],6,"brass");
    const lever=[x+33,f?162:186,16];
    rod([x,176,9],lever,2.8,"chrome");k.ball(lever,6,"red");
    // The catch tank accepts the full one-litre measuring column.
    // One 0.1 L division has volume π·35²·12 in model space.
    const width=142,depth=112,step=PI*35**2*12/(width*depth);
    box([x,224,0],146,2,116,"steel");
    for(const d of [-1,1]){
      box([x+d*72,207.5,0],2,31,112,"glass");
      box([x,207.5,d*57],146,31,2,"glass");
      box([x+d*72,192,0],3,3,116,"chrome");
      box([x,192,d*57],146,3,3,"chrome");
    }
    if(cup>0)box([x,223-5*cup*step,0],width,10*cup*step,depth,"blue");
    if(f&&tank>0)rod([x,186,0],[x,223-10*cup*step,0],2.3,"water");
    for(let i=0;i<=5;i++)box([x-53,223-2*step*i,59],i%5?10:18,1.2,2,"chrome");
    box([x,208,59],50,19,4,"dark");
    engrave(k,x,208,62,cup.toFixed(2)+"L",1.45,"ray");
    // The hose enters the air space from above. The pressure gauge is
    // mechanically separate from the rotating regulator below its face.
    rod([x,31,0],[x,18,0],8,"brass");
    k.path([[x,18,0],[x,14,0],[249,14,0],[249,91,-8],[305,91,-8]],3.9,"slate");
    k.path([[x,14,3],[246,14,3],[246,91,-5],[305,91,-5]],.95,"steel");
    rod([305,223,-8],[305,194,-8],25,"dark",14);
    rod([305,195,-8],[305,62,-8],9,"brass");
    disc(k,305,64,-5,34,17,"slate");disc(k,305,64,5,30,3,"ceramic");
    const angle=(p-105)*PI/60;
    for(let j=-5;j<=5;j++)rod([305+22*sin(j*PI/12),64-22*cos(j*PI/12),8],
      [305+27*sin(j*PI/12),64-27*cos(j*PI/12),8],.95,"slate");
    rod([305,64,10],[305+21*sin(angle),64-21*cos(angle),10],1.7,"red");
    disc(k,305,64,11,3,4,"dark");
    box([305,78,9],47,13,3,"dark");
    engrave(k,305,78,12,p+"kPa",.98,"chalk");
    knob(k,305,131,11,25,angle,"steel");
    const handle=a=>[305+20*sin(a),131-20*cos(a),26];
    k.ball(handle(angle),5,k.phase===1?"slate":"hot");
    box([73,99,-9],36,151,8,"dark");
    rod([80,225,-8],[80,148,-8],3.5,"steel");
    for(let i=-3;i<=10;i++)box([80,137-10*i,-5],i%5?8:15,1.5,3,"chrome");
    box([80,137,0],25,2.5,6,"chalk");
    for(const v of [0,5,10])engrave(k,65,137-v*10,-3,v,1.15,"chalk");
    if(k.final)box([80,87,0],25,2.5,6,"hot");
    k.arrow([80,137,6],[80,137-10*net,6],2.7,net>0?"glow":"laser");
    k.ball([80,137-10*net,6],3.5,net>0?"glow":"laser");
    if(f){
      k.arrow([94,137,6],[94,137-10*current,6],2.3,"hot");
      k.ball([94,137-10*current,6],3.35,"hot");
    }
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
      if(f){
        const time=(w/10)/(.05*sqrt(2*p)),X=242+80*at;
        bar(185,w,p,"mint");
        box([X,185,51],4,17,5,"brass");k.ball([X,185,56],4,"hot");
        k.slide("噴射のコマ送り",[X,185,56],"frame",[[242,185,56,222,189],[242+80*time,185,56,222+150*time,189]]);
      }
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
        box([X,196,48],15,42,38,"slate");
        k.hoop([X,176,56],17,3,"chrome",[1,0,0]);
      }
      for(let j=0;j<3;j++)rod([x(edges[j]),176,56],[x(edges[j+1]),176,56],14,c(F[j]));
      rod([37,176,56],[68,176,56],9,"chrome");
      disc(k,43,176,69,14,10,"brass");
      k.arrow([43,176,76],[43+(r?-11:11),176,76],1.7,"dark");
      mark("弁を逆向きにする",[43,176,76],"flip");
      // The exposed cylinder above is the 20 cm snapshot. Mark the
      // actual stopping depth separately, on the graduated cutaway.
      let remaining=10,halt;
      for(let i=0;i<3;i++){
        const work=F[i]*(edges[i+1]-edges[i])/100;
        if(halt==null&&remaining<=work+1e-8)halt=edges[i]+100*remaining/F[i];
        remaining-=work;
      }
      box([249,202,62],378,25,16,"dark");
      for(let j=0;j<=60;j+=5){
        const X=x(j),c=j===20?"sun":"chalk";
        box([X,193,71],2,j%10?6:11,3,c);
        if(j%10===0)engrave(k,X,206,71,j,1.27,c);
      }
      if(halt!=null){
        const X=x(halt);
        k.prism([[X,181],[X-7,168],[X+7,168]],79,4,halt>=60-1e-7?"sun":"laser");
      }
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
    const press=sections.length===4;
    sections.slice(0,3).forEach((density,i)=>{
      const X=216+65*i,c=["smoke","blue","mint","red"][density];
      for(const d of [-1,1])box([X+30*d,144,0],5,56,62,"steel");
      // An empty compartment offers no resistance. Each coloured
      // corrugation adds 10 kN along the full 20 cm stroke.
      for(let j=0;j<density;j++){
        const z=density===1?15:(j/(density-1)-.5)*48;
        const points=seq(6,(_,n)=>[X-28+56*n/6,144+(n%2?21:-21),z]);
        k.path(points,2.9,c);
      }
      const Y=press?31:103,Z=press?41:0;
      box([X,Y,Z],58,22,8,"dark");
      if(press)rod([X,42,41],[X,58,41],2,"steel");
      else rod([X,110,0],[X,119,0],2,"steel");
      engrave(k,X,Y,Z+6,density*10+"kN",1.49,density===3?"laser":"chalk");
      for(const d of [-1,1])box([X,144+25*d,0],59,3,56,c);
      mark(["後部の吸収材","中央の吸収材","前部の吸収材"][i],[X,144,28],press?undefined:["one","two","three"][i]);
    });
    if(press){
      // Four physical heights select zero to three corrugated plates.
      const pin=(x,j)=>[x,151-31*j,41];
      const path=sections.slice(0,3).map((j,i)=>pin(216+65*i,j));
      for(const x of [216,281,346]){
        rod(pin(x,0),pin(x,3),1.25,"steel");
        for(let j=0;j<4;j++)rod([x-7,151-31*j,41],[x+7,151-31*j,41],1,"chalk");
      }
      for(let j=0;j<4;j++)rod(pin(198,j),pin(365,j),.79,"slate");
      k.path(path,1.8,"brass");for(const p of path)k.ball(p,4.7,"brass");
      disc(k,173,151,41,8,13,"hot");rod([173,151,46],[155,170,46],2.45,"brass");
      k.pad("吸収材の成形型",[173,151,41],"form",plane((u,v)=>[150+240*u,29+141*v,41],(u,v)=>[150+240*u,31+141*v]));
    }
    const total=sections.slice(0,3).reduce((s,f)=>s+2*f,0);
    box([276,199,55],310,26,10,"slate");
    box([276,199,61],294,15,4,"dark");
    if(total)box([132+8*total,199,64],16*total,10,4,sections.slice(0,3).some(n=>n===3)?"red":"mint");
    for(let j=0;j<=9;j++)box([132+32*j,204,67],j===5?3:1.2,j===5?29:8,3,j===5?"sun":"chalk");
    k.arrow([63,55,0],[167,55,0],3.2,"sun");
    mark("固定壁",[399,112,40]);
    if(press)k.atlas?.(0,1,2,4,3);
  });

  solid("skateboard-push",(k,[J,t,F=0,d=0,slack])=>{
    const {box,rod,mark}=k;
    k.view(k.final?-31:-17,k.final?21:22,[239,112,0],486);
    box([240,188,0],445,21,182,"water");
    box([240,174,0],443,9,180,"glass");
    box([240,169,0],4,1,166,"chalk");
    for(const z of [-88,88])box([240,161,z],445,18,5,"steel");
    const {J:pull,offset,duration,choices}=kit.studio.slackTow(J,t,F,d,k.final?slack:0),delta=k.final?offset:J*t;
    const hands=[],unit=k.final?14:25;
    // A metre grid is common to both lanes. For the timed coast,
    // the nearer rail carries the current stopwatch reading.
    const bound=k.final?14:8;
    for(let j=-bound;j<=bound;j++){
      const X=240+unit*j;
      for(const side of [-1,1])box([X,168,side*75],j%5?1.6:2.4,2,j%5?10:20,"chalk");
    }
    box([240,202,0],445,8,182,"slate");
    if(!k.final){
      for(const [X,z,col]of [[240-4.5*unit,-62,"mint"],[240+3*unit,62,"hot"]]){
        rod([X,168,z],[X,124,z],1.8,"steel");
        k.prism([[X,124],[X+16,131],[X,138]],z,2,col);
        box([X,168,z/2],3,2,56,col);
      }
      box([240,183,91],64,28,8,"dark");
      engrave(k,240,180,96,t+"s",1.86,"chalk");
      for(let i=0;i<3;i++)disc(k,228+12*i,192,96,2.9,2,i<t?"sun":"slate");
    }
    for(const [i,m] of [40,60].entries()){
      const dir=i?1:-1,z=(k.final?54:30)*dir,x=240+(k.final?14:25)*dir*delta/m,size=i?1.74:1.43;
      const color=i?"hot":"mint",vx=dir*(J-pull)/m;
      // Both skaters face each other and lean into their current
      // velocity. A bent knee keeps each blade on the ice.
      const lead=clip(vx*.11,-.26,.26),p=(u,h,w=0)=>[x+(u+lead*h)*size,160-h*size,z+w];
      const hip=p(0,21),shoulder=p(0,37);
      for(const side of [-1,1]){
        const foot=p(side*4,0,8*side),knee=p(side*3-dir*4,11,8*side);
        const X=foot[0],Z=foot[2];
        rod([X-10,168,Z],[X+10,168,Z],1.7,"chrome");
        box([X,164,Z],21,5,7,"dark");
        k.ball([X,161,Z],9,"rubber",4,5);
        rod(hip,knee,4.3*size,"slate");
        rod(knee,foot,3.7*size,"dark");
        rod(shoulder,p(-dir*6,29,10*side),3.1*size,color);
        rod(p(-dir*6,29,10*side),p(-dir*13,31,3*side),2.6*size,color);
      }
      rod(hip,shoulder,6.9*size,color,8*size);
      rod(p(0,23),p(0,25),7.4*size,"chalk");
      k.ball(p(0,46),7*size,"ceramic");
      k.ball(p(0,49),7.3*size,"dark",5*size,7.2*size);
      k.ball(p(-3*dir,46),5*size,"blue",2*size,7.1*size);
      const Y=160-58*size;
      if(abs(vx)>1e-6)k.arrow([x,Y,z],[x+(k.final?8:20)*vx,Y,z],2.35,i?"sun":"glow");
      else k.hoop([x,Y,z],4.5,1.7,i?"sun":"glow");
      rod([240,168,z],[x,168,z],1.5,color);
      if(k.final){
        const old=240+14*dir*J*t/m;
        k.hoop([old,168,z],14,1.5,"haze",[0,1,0]);
        rod([old,169,z],[x,169,z],1.3,i?"hot":"mint");
        hands.push(p(-dir*13,31));
      }
      if(!k.final&&!i)k.slide("軽い滑走者",[x,131,z],"separate",
        [10,100].map(v=>[240-25*v*t/40,131,z,147+2*v,48]));
      else mark(i?"重い滑走者":"軽い滑走者",[x,131,z],k.final?undefined:"time");
    }
    if(k.final){
      // The state shown is four seconds after the pull began. The
      // rope has been released even if the skaters have crossed.
      const cord=s=>hands[0].map((v,i)=>v+s*(hands[1][i]-v)+(i===1?18*sin(PI*s):0));
      if(slack==null){
        k.path(seq(16,cord),1.6,"brass");
        const at=cord(.5);
        k.ball(at,5+F/40,"dark");disc(k,...at,3,18,d>0?"glow":"steel");
        mark("ロープの留め具",at);
      }else{
        // At four seconds they are no longer connected. The preset is
        // read from the free portion of rope on the locking rail.
        for(const p of hands)k.path(seq(10,t=>[p[0]+8*sin(t*PI),p[1]+37*t,p[2]]),1.5,"brass");
        const at=s=>[101+133*s,189,101];
        disc(k,77,189,100,17,11,"rubber");
        disc(k,77,189,107,13,7,"brass");
        for(const z of [0,1,2])rod([77,189,112],[77+11*cos(2*PI*z/3-slack),189+11*sin(2*PI*z/3-slack),112],1.7,"dark");
        rod([77,176,108],at(0),2,"brass");
        rod(at(0),at(2),2,"steel");rod(at(0),at(slack),3.3,"brass");
        for(let j=0;j<=8;j++)box([101+133*j/4,189,105],1.5,j%2?8:16,1,"chalk");
        k.ball(at(slack),7,"hot");
        engrave(k,419,189,99,slack+"m",1.45,"sun");
        k.slide("糸のたるみ",at(slack),"knot",[0,2].map(s=>[...at(s),39,202-52*s]));
      }
      const pos=(s,f)=>[64+76*s,65-.5*f,-79];
      box([140,25,-85],166,94,8,"dark");
      rod([140,71,-85],[140,156,-85],4,"steel");
      for(let j=0;j<=4;j++)rod(pos(j/2,0),pos(j/2,160),.8,"slate");
      for(let j=0;j<=4;j++)rod(pos(0,40*j),pos(2,40*j),.8,"slate");
      box([64+38*duration,65-F/4,-79],76*duration,F/2,2,"blue");
      if(duration<d)box([64+38*(duration+d),65-F/4,-79],76*(d-duration),F/2,2,"red");
      if(choices.length>1){
        rod([267,23,-48],[419,23,-48],2.1,"chrome");
        for(const [force,s]of choices){
          k.ball([267+76*s,23,-48],3.3,"brass");
          k.ball(pos(s,force),3.1,"brass");
        }
        const at=[267+76*d,23,-48];
        box(at,10,12,10,"mint");
        k.slide("等力積の留め具",at,"spread",choices.map(([,s])=>[267+76*s,23,-48,80+160*s,20]));
      }
      k.path([pos(0,F),pos(d,F),pos(d,0)],1.6,"ray");
      k.ball(pos(d,F),5,"brass");
      k.pad("ロープを引く力と時間",pos(d,F),"tug",
        plane((u,v)=>pos(2*u,160-160*v),(u,v)=>[80+320*u,123+80*v]));
    }
  });

  // Gearbox plates read in newtons even with the floating labels hidden.

  solid("work-power",(k,[j,t,fail,...gears])=>{
    const {rod,box,mark}=k;
    if(k.final&&gears[0]===-1){
      const r=j,at=t,run=fail,reading=k.prior[0];
      const {capacity,slip,safe,torque,shifted,start,end,blocked,won}=kit.studio.winchRun(reading,r,at,run);
      const c=run?(blocked||slip||!safe?"laser":won?"glow":"sun"):"steel";
      k.view(-9,12,[234,115,1],483);
      k.baseplate(234,218,447,153);
      // A single track. The switch flag stops where the brake took
      // hold; a red cross marks the actual limit of the second gear.
      const X=d=>45+31*d;
      runway(k,31,433,58,-39);
      for(const x of [46,410]){
        rod([x,66,-35],[x,218,-35],5,"steel");
        box([x,217,-35],34,4,48,"dark");
      }
      for(const [i,F]of [120,180,60].entries()){
        const m=X(i*4+2);
        box([m,78,-19],121,24,12,"dark");
        engrave(k,m,78,-12,F+"N",1.51,run&&blocked===i+1?"laser":"chalk");
        box([m,61,-15],122,5,6,["blue","slate","mint"][i]);
      }
      const front=X(run?end:0);
      if(run){
        rod([45,58,-11],[X(start),58,-11],2.7,"glow");
        if(shifted){
          if(end>start)rod([X(start),58,-11],[X(end),58,-11],2.7,"sun");
          const q=X(start);
          k.prism([[q-6,68],[q,57],[q+6,68]],-8,4,"chalk");
        }
      }
      trolley(k,front,58,-39,"hot",39,.88);
      box([front,25,-39],29,18,25,"slate");
      disc(k,front,25,-24,7,5,"dark");disc(k,front,25,-20,5,4,"brass");
      if(run&&(slip||blocked))engrave(k,front+23,31,-15,"×",2,"laser");
      // Convex cam, readable against the front face of the gearbox.
      box([234,157,6],433,114,51,"slate");
      box([234,157,32],424,110,3,"dark");
      const p=(s,d=46,z=47)=>[90+d*cos(rad(135+30*s)),156+d*sin(rad(135+30*s)),z];
      disc(k,90,156,37,52,9,"steel");
      disc(k,90,156,42,48,6,"dark");
      for(let i=0;i<=36;i++)rod(p(i/4,47),p(i/4,i%4?44:39),i%4 ? .85:1.45,i%4?"steel":"chalk");
      rod(p(at,26),p(at),2.5,"brass");k.ball(p(at),7,"hot");
      box([90,156,48],52,19,6,"slate");
      engrave(k,90,156,52,at+"s",1.38,"sun");
      k.slide("変速カムのピン",p(at),"cam",seq(36,u=>{
        const t=9*u,a=rad(135+30*t);
        return [...p(t),99+56*cos(a),161+56*sin(a)];
      }));
      // Radial shoes open together. The caliper beam rests on the
      // outer surface and drives an enlarged rack at the right.
      const size=1.72*r,y=157-size,H=s=>[324,199-5.15*(s-6),52];
      disc(k,231,157,36,41,4,"dark");
      k.hoop([231,157,39],40,1.6,"steel");
      disc(k,231,157,44,size,11,"blue");
      k.hoop([231,157,50],size,1.8,"chrome");
      for(let j=0;j<6;j++){
        const a=j*turn/6;
        rod([231,157,51],[231+(size-2)*cos(a),157+(size-2)*sin(a),51],2,"steel");
      }
      disc(k,231,157,52,6*1.72,5,"brass");
      disc(k,231,157,55,5,5,"slate");
      rod([215,y,53],[292,y,53],2.1,"chalk");
      rod([292,y,53],H(r),2.3,"brass");
      rod(H(6),H(22),3,"steel");
      for(let a=6;a<=22;a++)box([326,H(a)[1],54],a%4===2?23:12,1.6,2,a%4===2?"chalk":"slate");
      box(H(r),19,8,10,"brass");k.ball(H(r),6,"hot");
      engrave(k,231,107,36,Number(torque.toFixed(1))+"Nm",1.28,"ray");
      engrave(k,231,204,36,r+"cm",1.41,"sun");
      k.slide("Ⅱ速のドラム半径",H(r),"drum",[6,22].map(s=>[...H(s),355,216-7*(s-6)]));
      // A spring-return lever sets the torque limiter. A separate
      // witness retains the setting while the handle returns to zero.
      box([399,157,36],66,109,6,"slate");
      const P=n=>[415,108+(n-7)*5.1,47];
      for(let i=8;i<=23;i++)box([417,P(i)[1],47],i%5?9:18,1.4,3,"steel");
      rod(P(7),P(23),3,"chrome");
      rod([385,106,45],[385,189,45],3.5,"dark");
      if(run){
        const Y=P(run)[1];
        k.coil([385,104,45],[385,Y,45],5.1,6,1.4,"copper");
        box([397,Y,50],40,5,8,c);
      }
      box(P(7),23,11,13,"mint");
      engrave(k,399,203,45,run?Number(capacity.toFixed(1))+"Nm":"−",1.35,run?c:"chalk");
      k.slide("クラッチが滑り始めるトルク",P(7),"trip",[7,23].map(i=>[...P(i),412,99+7*(i-7)]));
      return;
    }
    k.view(-12,k.final?13:14,[235,110,0],479);
    k.baseplate(235,210,435,137);
    runway(k,51,430,160,-21);
    const linked=!k.final&&gears.length!==2;
    const resistance=[120,180,60],bad=k.final?gears.findIndex((f,i)=>f<resistance[i]):-1;
    const x=68+108*(bad>=0?bad:j);
    for(let i=0;i<3;i++){
      const X=122+108*i;
      box([X,168,-21],106,14,62,["blue","slate","mint"][i]);
      for(let n=0;n<resistance[i]/30;n++)box([X-39+n*15,159,-21],3,3,42,"steel");
      if(k.final&&gears[i])k.arrow([X-36,111,-56],[X-36+gears[i]/3,111,-56],2.2,gears[i]<resistance[i]?"laser":"ray");
      // The front of each rail segment carries its resistance, not
      // the selected gear. It stays put when the cart is stalled.
      box([X,154,5],76,18,6,"dark");
      engrave(k,X,154,9,!linked||i<j?resistance[i]+"N":"−",1.33,i<(bad>=0?bad:j)?"glow":"chalk");
    }
    trolley(k,x,160,-21,"hot",49);
    box([x,119,-21],36,29,31,"slate");
    disc(k,x,119,-4,11,6,"dark");
    disc(k,x,119,-1,8,4,"brass");
    for(let j=0;j<3;j++)disc(k,x+5*cos(turn*j/3),119+5*sin(turn*j/3),2,1.6,1,"slate");
    const over=k.final&&(gears.filter((f,i)=>i&&gears[i-1]!==f).length>1||t>8);
    k.ball([x,101,-21],4,fail||over?"laser":"glow");
    rod([52,173,-20],[52,209,-20],7,"dark");
    rod([408,173,-20],[408,209,-20],7,"dark");
    const active=k.final?gears.at(-1):gears[0]??60;
    box([227,190,43],285,37,39,"slate");
    box([227,190,63],278,29,3,"dark");
    if(k.final){
      for(let i=0;i<3;i++){
        const X=143+84*i,F=gears[i];
        const loss=i&&F&&F!==gears[i-1];
        if(loss)engrave(k,X-42,190,65,"+1",1.36,"sun");
        const stalled=F<resistance[i];
        engrave(k,X,190,65,F?stalled?"×":F/60+"s":"−",1.86,stalled?"laser":"ray");
      }
    }else{
      const F=gears[0]??60,slot=gears[1]??F/60;
      engrave(k,131,190,65,F+"N",1.8,"sun");
      engrave(k,227,190,65,Number(slot.toFixed(2))+"s",1.8,"ray");
      engrave(k,323,190,65,round(4*F/slot)+"W",1.8,fail===2?"laser":"glow");
    }
    if(k.final){
      // A gated lever lives to the right of the timing strip,
      // clear of the centre segment's resistance reading.
      const tip=[406+(120-(active||120))*.33,141,54];
      box([406,193,43],63,31,43,"slate");
      rod([382,177,47],[430,177,47],3.5,"rubber");
      rod([406,177,47],tip,3,"chrome");k.ball(tip,9,"brass");
      for(const j of [-1,0,1])box([406+20*j,186,65],6,7,3,active===120-60*j?"glow":"steel");
      // Pattern plate at the back of the transmission. Start at the
      // neutral socket each time; previous gear choices remain visible.
      const panel=(x,y)=>[100+.75*(x-58),21+.5*(y-38),-52];
      box([221,49,-59],334,112,10,"dark");
      for(const f of [60,120,180])engrave(k,79,panel(58,215-.85*f)[1],-53,f,1.56,"ceramic");
      for(const q of [113,366])rod([q,97,-60],[q,209,-60],4,"steel");
      const trace=[panel(72,113)];
      for(let j=0;j<3;j++){
        const x=142+120*j;
        rod(panel(x,50),panel(x,176),1,"slate");
        engrave(k,panel(x,40)[0],7,-53,resistance[j],1.63,"ray");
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
      const F=active,slot=gears[1]??F/60,P=(u,v)=>[97+276*u,24+69*v,-55];
      box([232,54,-64],361,106,12,"slate");
      box([232,54,-58],353,100,3,"dark");
      for(let j=0;j<=6;j++){
        rod(P(j/6,0),P(j/6,1),.85,"slate");
        engrave(k,P(j/6,0)[0],14,-55,60+30*j,1.2,"chalk");
      }
      for(let j=0;j<=3;j++){
        rod(P(0,j/3),P(1,j/3),.85,"slate");
        engrave(k,73,P(0,j/3)[1],-55,(4-j)+"s",1.28,"ray");
      }
      engrave(k,397,15,-55,"N",1.3,"sun");
      for(const x of [67,397])rod([x,101,-64],[x,209,-64],3,"steel");
      const u=(F-60)/180,v=(4-slot)/3,tip=P(u,v);
      rod(P(u,0),P(u,1),2.5,"brass");
      rod(P(0,v),P(1,v),1.6,"ray");
      if(fail===2)rod(tip,P(u,(4-F/60)/3),3.2,"laser");
      disc(k,tip[0],tip[1],-53,10,5,"brass");
      k.ball(tip,8,fail===2?"laser":"ceramic",8,12);
      if(gears.length){
        // Only the tested setting reveals its power-limited running time.
        const V=(4-max(slot,F/60))/3;
        k.hoop(P(u,V),9,1.5,fail===2?"laser":"glow");
      }
      if(linked){
        const at=u=>P(u,1-u);
        // With 4 m of travel the green locus is 4F/t = 240 W.
        box([445,40,-63],68,27,10,"dark");
        engrave(k,445,40,-56,"240W",1.55,"glow");
        k.path([at(1),[391,40,-55],[413,40,-55]],1.53,"mint");
        rod(at(0),at(1),2,"mint");
        for(let i=0;i<=18;i++)k.ball(at(i/18),2.4,"steel");
        for(const [q,c]of [[gears[2],"laser"],[gears[3],"sun"]])if(q)k.hoop(at((q-60)/180),11,1.9,c);
        k.slide("無段変速レバー",tip,"ratio",[0,1].map(u=>[...at(u),76+324*u,199-90*u]));
      }else k.pad("無段変速レバー",tip,"schedule",plane(P,(u,v)=>[76+324*u,109+90*v]));
    }
    mark("牽引車",[x,119,-13]);
  });

  solid("work-energy",(k,[a,b,mask,probe])=>{
    const {box,rod,mark}=k;
    k.view(k.final?-10:-17,k.final?38:25,[240,k.final?143:147,k.final?15:0],k.final?487:458);
    k.baseplate(239,210,443,k.final?245:139,k.final?15:0);
    const X=i=>50+38*i;
    if(!k.final){
      box([240,178,34],417,50,8,"dark");
      for(let i=0;i<=10;i++){
        box([X(i),182,42],2,8,4,"steel");
        engrave(k,X(i),193,42,i,1.3,"chalk");
      }
    }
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
        else k.arrow([X(i)-d*12,119-e*2.5,z],[X(i)+d*11,119-e*2.5,z],2,color);
        // The two narrow front rails are independent memories of the runs.
        const y=d>0?161:188;
        rod([49,y,103],[431,y,103],2,"steel");
        for(let j=0;j<=10;j++)box([X(j),y,105],2,9,4,"chrome");
        const p=X(i);
        box([p,y,110],30,14,10,e?"steel":color);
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
        if(e>0)box([X(i-.5),178-e*.5,42],24,e,6,"mint");
      }
      block(k,[at,124,0],41,28,35,"blue");
      for(const j of [5,8]){
        const x=X(j);
        fork(k,x,139,0);
        // A dash means the block stopped upstream. Zero is a
        // recorded reading only when it actually reaches this gate.
        const e=stopped&&stop<j?null:max(0,30-F*clip(j-a,0,b-a));
        rod([x,202,-40],[x,29,-40],3,"steel");
        box([x,29,-38],59,28,14,"dark");
        engrave(k,x,29,-29,e==null?"−":e+"J",1.73,e===12?"glow":e==null?"steel":"chalk");
        disc(k,x,96,27,4,6,e==null?"red":"mint");
      }
      for(const i of [a,b])box([X(i),146,38],11,9,11,"brass");
      k.slide("入口のパッド",[X(a),146,39],"in",[[50,146,39,50,137],[392,146,39,392,137]]);
      k.slide("出口のパッド",[X(b),146,39],"out",[[88,146,39,88,137],[430,146,39,430,137]]);
      mark("制動材",[X((a+b)/2),145,5],probe!=null?"surface":"pad");
      if(!stopped)k.arrow([409,93,0],[454,93,0],2.6,"glow");
      mark(stopped?"停止位置":"測定区間を通過",[at,110,-2]);
      if(probe!=null){
        const q=X(probe+.5);
        for(const x of [50,430])rod([x,43,46],[x,162,46],2.6,"steel");
        rod([50,43,46],[430,43,46],2.6,"steel");
        for(const i of [probe,probe+1]){
          const x=X(i),arrives=!stopped||stop>=i;
          box([x,43,46],8,14,12,"violet");
          rod([x,48,46],[x,140,46],1.15,arrives?"violet":"red");
          box([x,141,46],7,4,9,arrives?"glow":"slate");
        }
        rod([q-19,42,52],[q+19,42,52],3,"violet");box([q,42,52],19,14,12,"brass");
        k.slide("1 区画の測定枠",[q,42,52],"sample",[[69,42,52,69,50],[411,42,52,411,50]]);
      }
    }
  });

  solid("energy-track",(k,[h,H,i=1,E=0,f=0,left,right])=>{
    const {rod,box,mark}=k;
    k.view(-14,16,[234,132,0],455);
    k.baseplate(236,219,406,124);
    const point=(u,z=0)=>[67+310*u,195-31*(u<.5?h:H)*cos(PI*u)**2,z];
    for(const z of [-17,17]){
      k.path(seq(72,t=>point(t,z)),3,"chrome");
      for(const t of [0,.2,.5,.8,1])rod(point(t,z),[67+310*t,218,z],3,"slate");
    }
    for(let j=0;j<=20;j++)rod(point(j/20,-17),point(j/20,17),1.7,"brass");
    for(const z of [-17,17])for(const d of [-1,1]){
      const t=.5+d*.3;
      rod(point(t,z),[222,218,z],1.8,"steel");
      rod(point(.5+d*.5,z),[67+310*t,218,z],1.8,"steel");
    }
    if(!k.final){
      for(const [X,v]of [[43,h],[431,H]]){
        box([X,118,-26],26,173,8,"dark");
        for(let j=0;j<=10;j++){
          const Y=195-15.5*j;
          box([X-7,Y,-21],j%2?6:10,1.6,2,"steel");
          if(!(j%2))engrave(k,X+5,Y,-21,j/2,1.2,"chalk");
        }
        const Y=195-31*v;
        box([X,Y,-16],23,6,6,"brass");
        rod([X,Y,-16],[X===43?67:377,Y,0],3.5,"hot");
      }
    }
    const run=k.final?kit.studio.recovery(h,H,i,E):null;
    const slots=run?.slots,t=run?.s??0,[x,y]=point(t);
    const engaged=run?.on,energy=run?.top??h;
    const reach=a=>a>=H?1:1-Math.acos(sqrt(a/H))/PI;
    const s=k.final&&!f?0:reach(energy),p=point(s);
    const angle=Math.atan(PI*(s<.5?h:H)*sin(2*PI*s)/10);
    const car=(x,y)=>[p[0]+x*cos(angle)-y*sin(angle),p[1]+x*sin(angle)+y*cos(angle),0];
    box(car(0,-16),34,14,37,"mint",angle);
    for(const u of [-11,11]){
      const [X,Y]=car(u,-9);
      disc(k,X,Y,0,6,40,"rubber");
      disc(k,X,Y,20,3.5,5,"brass");
    }
    if(!k.final&&h<H){
      const [x,Y]=point(0),[end]=point(s);
      for(let j=0;j<10;j++)rod([x+j*(end-x)/10,Y,-26],[x+(j+.52)*(end-x)/10,Y,-26],1.12,"ray");
      k.hoop([end,Y,21],6,1.4,"sun");
    }
    if(k.final){
      k.path(seq(50,u=>point(u*reach(h),22)),1.4,"haze");
      if(f)k.path(seq(48,u=>point(u*s,-22)),1.6,"sun");
      k.arrow([67,point(0)[1]-32,0],[134,point(0)[1]-32,0],2.35,"ray");
      rod([39,218,0],[39,point(0)[1]-23,0],4,"slate");
      rod([39,point(0)[1],0],point(0),3,"chrome");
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
        // Setting the stop does not lift the weight. The load rises
        // only after the trial, and only in the engagement speed band.
        const target=201-.8*round(100*E/9.8),actual=f&&engaged?target:201;
        k.stand(424,75,-25,218);
        rod([424,75,-25],[416,83,12],4,"steel");
        sheave(k,416,83,12,8);
        k.path([[408,actual,12],[408,83,12],...seq(12,t=>[416-8*cos(PI*t),83-8*sin(PI*t),12]),[424,197,12]],1.36,"dark");
        rod([408,actual-8,12],[408,actual+8,12],10.5,f&&engaged?"brass":"steel");
        disc(k,424,201,11,11,10,"slate");
        disc(k,424,201,19,6,8,"copper");
        k.path([[424,201,12],[424,214,15],[x,214,15],[x,y,17]],1.5,"dark");
        box([439,153,18],13,107,7,"dark");
        for(let j=0;j<=12;j++)box([439,201-j*8,22],j%5?6:12,1.6,3,"chalk");
        k.prism([[425,target],[444,target-5],[444,target+5]],26,5,"hot");
        k.slide("おもりの上昇高",[437,target,28],"hoist",[[437,105,28,437,116],[437,201,28,437,212]]);
        // Reproduce the two measured valley speeds without calculating
        // or revealing the untested side.
        box([229,53,-30],173,32,10,"dark");
        rod([229,69,-30],[229,217,-30],3,"slate");
        for(const [j,sign]of [[left,-1],[right,1]]){
          const X=229+42*sign,value=j<0?null:kit.studio.recovery(h,H,j,E).low;
          k.arrow([X-31,53+8*sign,-22],[X-16,53-8*sign,-22],1.6,"steel");
          engrave(k,X+10,53,-22,value==null?"−":value.toFixed(2),1.52,value==null?"steel":"glow");
        }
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
      for(const i of [0,1]){
        const [X,Y]=point(i);
        disc(k,X,Y,23,6,13,"brass");
        disc(k,X,Y,30,4,3,"hot");
        k.slide(i?"山頂のレール":"出発台",point(i,32),i?"hill":"platform",
          [[X,40,32,55+310*i,40],[X,164,32,55+310*i,168]]);
      }
    }
    fork(k,222,193,0);mark("谷底の速度ゲート",[222,174,26]);
  });

  solid("potential",(k,[d,j,turns=10,f=0,H=65])=>{
    const {rod,box,mark}=k;
    k.view(17,10,[k.final?236:251,124,0],k.final?330:379);
    k.baseplate(k.final?236:251,222,k.final?285:336,133);
    // With d in cm, k=1960/N and m=0.5 kg, the total rise is
    // 2d²/N cm. Exact whole-centimetre apexes must not trip a gate.
    const N=k.final?turns:[20,8,10][j],h=2*d*d/N-d;
    const modern=k.final?k.prior[0][2]===-1:turns===-1,old=!modern&&(k.final||j!==0);
    const x=176,Y=f?152:152+d,z=0,bodyY=f?152-h:Y,goal=(k.final?152:152+d)-(old?80:4*d);
    // The zero ring marks the capsule centre, one capsule radius above the uncompressed seat.
    rod([x,220,z],[x,29,z],26,"glass");
    for(const y of [29,152,218])k.hoop([x,y,z],26,2.4,y===152?"chalk":"chrome",[0,1,0]);
    k.hoop([x,goal,z],27.5,2.8,"hot",[0,1,0]);
    k.coil([x,216,z],[x,Y+15,z],17,N,N>16?.72:1.1,"copper");
    rod([x,Y+15,z],[x,Y+11,z],21,"steel");
    rod([x,bodyY+11,z],[x,bodyY-6,z],11,"mint");
    k.ball([x,bodyY-6,z],11,"mint",6,11);
    k.hoop([x,bodyY,z],11,1.7,"dark",[0,1,0]);
    k.stand(126,39,0,221);
    box([136,152,0],27,4,12,"chalk");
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
      // The photogate can only report kinetic energy after a crossing.
      box([302,169,3],88,24,14,"dark");
      box([302,169,11],78,7,2,"rubber");
      if(f&&H<h){
        const w=78*(h-H)/(d+h);
        box([263+w/2,169,12],w,6,2,"glow");
      }
      box([302,169,13],2.1,15,2,"hot");
      mark("カプセル解放",[302,201,55],"fire");
    }else{
      // A sliding witness on the outside of the tube records the
      // predicted apex. The capsule itself stays at the release seat.
      rod([x,152+d,29],[x,152-h,29],1,"ray");
      k.ball([x,152-h,30],5.6,"sun",5.6,3.4);
      const t=66+9*(d-11);
      box([240,142,0],11,157,18,"steel");box([240,t,0],29,11,25,"mint");
      for(let i=0;i<=13;i++)box([246,66+i*9,5],12,1.5,5,"chrome");
      rod([x+19,Y+13,0],[213,Y+13,0],3,"chrome");
      rod([213,Y+13,0],[240,t,0],2,"brass");
      const selected=282+48*j;
      box([330,194,-17],153,46,54,"slate");
      rod([263,167,16],[396,167,16],3,"chrome");
      box([330,195,11],146,30,3,"dark");
      engrave(k,330,213,11,"N/m",.94,"chalk");
      [20,8,10].forEach((count,i)=>{
        const X=282+48*i;
        engrave(k,X,192,13,1960/count,1.45,i===j?"glow":"steel");
        box([X,203,13],1960/count*.145,2.4,2,i===j?"mint":"steel");
        rod([X,45,-17],[X,174,-17],3,"steel");
        for(const h of [52,149])rod([X,h,-17],[X,h+5,-17],21,i===j?"mint":"steel");
        k.coil([X,57,-17],[X,149,-17],16,count,1.55,["steel","brass","copper"][i]);
      });
      box([selected,167,16],39,17,12,"brass");
      disc(k,selected,167,26,5,10,"rubber");
      k.slide("押し板の拡大尺",[240,t,12],"push",[[240,66,12,286,66],[240,183,12,286,183]]);
      k.slide("交換ばね",[selected,167,31],"magazine",[[282,167,31,322,171],[378,167,31,442,171]]);
      mark("予測最高点",[x,152-h,33]);
    }
    mark("ばねの自然長の線",k.final?[x,152,24]:[126,152,6]);
  });


  solid("conservative",(k,[mask,shoe,via,...coords])=>{
    const {rod,box,mark}=k;
    k.view(-11,15,[224,128,0],422);
    const A=[73,204,16],B=[289,42,16],C=[73,42,16];
    box([222,221,-8],382,14,120,"dark");
    box([360,128,-12],99,171,73,"slate");
    box([344,43,5],133,11,103,"wood");
    box([48,123,2],21,184,8,"dark");
    for(let j=0;j<=3;j++){
      box([63,204-54*j,8],13,3,6,"brass");
      engrave(k,48,204-54*j,8,j,1.12,"chalk");
    }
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
      disc(k,73,204,35,2.6,42,"steel");disc(k,73,204,56,6.3,8,"brass");
      k.pad("荷物の出発点",[73,204,60],"route",plane((u,v)=>[24+286*u,12+212*v,60],(u,v)=>[24+286*u,12+212*v]));
    }else{
      if(mask)path.push(...(via?[C,B]:[B]));
      mark("直通レール",[181,123,16],"direct");
      mark("迂回ルートの角",C,"detour");
      for(let i=0;i<4;i++)k.ball([325+i*23,81,26],4.3,mask&1<<i?"glow":"rubber");
    }
    const [x,y]=path.at(-1);
    const kind=(k.final?k.prior[0][3]:coords[0])??2,pads=["steel","violet","brass","mint"];
    const drag=[0,1.8,2,2.2][kind];
    box([360,139,25],91,104,5,"dark");
    // Only show a force-distance reading after the corresponding
    // run. During a new trip retain the work difference of the
    // previous matched pair, not work values from different routes.
    const j=n=>Number(n.toFixed(1))+"J";
    if(k.final){
      const [old,,last]=k.prior[0];
      const route=(old&10)===10&&(last||(old&5)!==5)?7:5;
      const length=path.slice(1).reduce((s,[x,y],i)=>s+hypot(x-path[i][0],y-path[i][1])/54,0);
      engrave(k,360,102,29,route+"m",1.48,"uv");
      engrave(k,360,126,29,j(drag*route),1.5,"uv");
      box([360,139,28],77,2,2,"slate");
      engrave(k,360,153,29,Number(length.toFixed(2))+"m",1.29,"glow");
      engrave(k,360,177,29,j(9.8*(204-y)/54+drag*length),1.52,"sun");
    }else{
      const L=via?7:5;
      engrave(k,360,105,29,mask?L+"m":"−",1.6,via?"sun":"glow");
      engrave(k,360,137,29,mask&1<<via?"29.4J":"−",1.63,"ray");
      engrave(k,360,170,29,mask&4<<via?j(29.4+L*drag):"−",1.63,"sun");
    }
    block(k,[x,y-9,33],30,26,26);box([x,y+6,33],38,5,33,pads[shoe||k.final?kind:0]);
    if(k.final)mark("運搬そり",[x+18,y+6,26]);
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
    if(k.final&&steps.length===7){
      const [target,...route]=steps,limit=abs(target)/3;
      k.view(0,73,[232,136,0],470);
      k.baseplate(233,166,455,224);
      const pt=(x,y,d=0)=>[102+8.5*x,132+d,-8.5*y];
      box(pt(0,0,20),177,18,177,"dark");
      for(let i=-10;i<=10;i++){
        const c=i%5?"slate":"steel";
        rod(pt(-10,i,10),pt(10,i,10),i ? .85:1.4,c);
        rod(pt(i,-10,10),pt(i,10,10),i ? .85:1.4,c);
      }
      const tip=pt(a,b);
      if(a)k.arrow(pt(0,0,3),pt(a,0,3),2.1,"mint");
      if(b)k.arrow(pt(a,0,3),pt(a,b,3),2.1,"sun");
      if(a&&b)k.arrow(pt(0,0),tip,2.3,"chalk");
      k.ball(pt(0,0),4,"steel");
      k.hoop(tip,8,2,"chalk",[0,1,0]);k.ball(tip,4.7,"hot");
      k.pad("一定の力を合成",tip,"resultant",plane((u,v)=>pt(20*u-10,10-20*v),(u,v)=>[20+170*u,26+170*v]));
      const H=[0,1,1.5,2],at=(i,j,d=0)=>[238+69*i,132+d,69-69*H[j]];
      for(let p=0;p<4;p++){
        rod(at(0,p,21),at(3,p,21),2.7,"steel");rod(at(p,0,21),at(p,3,21),2.7,"steel");
        for(let q=0;q<4;q++)rod(at(q,p,33),at(q,p,20),5,"slate");
      }
      // Height scale on the left. Half-metre links above the first row
      // are physically shorter, even after a bend exchanges two moves.
      rod([215,151,69],[215,151,-69],2.5,"ceramic");
      for(let i=-2;i<=2;i++)box([215,147,34.5*i],i%2?8:15,3,2,"steel");
      k.hoop(at(3,3),12,2.7,"brass",[0,1,0]);
      rod(at(0,0,21),at(0,0,-1),9,"ceramic");
      let i=0,j=0;
      route.forEach((up,h)=>{
        const start=at(i,j);
        if(up)j++;else i++;
        const to=at(i,j),over=abs(a*i+b*H[j])>limit,delta=up?b:a,c=over?"laser":delta===0?"chalk":delta>0?"mint":"sun";
        rod(start,to,4,c);k.arrow(start,start.map((s,k)=>(s+2*to[k])/3),3,c);
        rod(at(i,j,21),at(i,j,-2),6.7,"chrome");
        if(over){
          const x=.5*(start[0]+to[0])+(up?10:0),z=.5*(start[2]+to[2])+(up?0:-10);
          for(const s of [-1,1])rod([x-3,126,z+3*s],[x+3,126,z-3*s],1.4,"laser");
        }
        if(h<5&&route[h+1]!==up){
          rod(at(i,j,-3),at(i,j,-11),10,"brass");
          k.hoop(at(i,j,-11),6.3,1.7,"dark",[0,1,0]);
          mark("曲がり角"+" "+(h+1),at(i,j,-11),"bend"+(h+1));
        }
      });
      return;
    }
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
    k.view(-12,15,[239,123,0],435);
    k.baseplate(232,222,399,134);
    for(const z of [-21,21]){
      k.path([[99,148,z],[330,148,z],[330,8,z]],4,"chrome");
      box([102,185,z],13,71,13,"dark");box([330,185,z],13,71,13,"dark");
      box([330,10,z],13,14,19,"brass");
    }
    k.path([[120,148,0],[330,148,0],[330,8,0]],2,"blue");
    for(const [i,t] of [a,b].entries()){
      const x=i?330:120,y=i?78:148;
      // Each shaft is 10 N. Dashed projections expose the component
      // parallel to this leg while retaining the actual force angle.
      const a=rad(t),u=62*cos(a),v=-62*sin(a);
      k.hoop([x,y,28],62,1.5,"slate");
      for(let q=0;q<24;q++){
        const b=q*PI/12,R=q%6?57:52;
        rod([x+R*cos(b),y+R*sin(b),28],[x+62*cos(b),y+62*sin(b),28],1.26,q%6?"steel":"brass");
      }
      const para=[x+(i?0:u),y+(i?v:0),38];
      const delta=i?-v:u;
      if(abs(delta)<1e-7)k.hoop([x,y,39],7,1.62,"glow");
      else if(abs(delta)<62-1e-7)k.arrow([x,y,38],para,1.85,delta>0?"glow":"laser");
      if(abs(delta)<62-1e-7)for(let j=0;j<6;j++){
        const p=q=>[para[0]+(i?u*q:0),para[1]+(i?0:v*q),38];
        rod(p(j/6),p((j+.55)/6),1.05,"chalk");
      }
      block(k,[x,y,0],43,37,39,i?"hot":"mint");
      disc(k,x,y,24,12,15,"brass");
      const end=[x+u,y+v,36];
      k.arrow([x,y,36],end,2.8,i?"sun":"glow");
      k.hoop(end,8,1.7,"steel");
      const at=v=>i?[422,86-7*v,45]:[120+8*v,35,45];
      const tip=at(i?-v/6.2:u/6.2);
      rod(at(-10),at(10),2.6,"chrome");
      for(let j=-10;j<=10;j++){
        const [X,Y,Z]=at(j);
        box([X,Y,Z+3],i?j%5?5:10:1,i?1:j%5?5:10,2,"steel");
      }
      rod(end,tip,1.1,"steel");
      k.ball(tip,6,i?"sun":"mint");
      k.slide(i?"昇降リング":"横送りリング",tip,i?"vertical":"horizontal",[-10,10].map(n=>[...at(n),i?438:130+10.4*n,i?120-8.8*n:53]));
    }
    k.arrow([190,148,32],[300,148,32],2,"blue");
    k.arrow([307,145,32],[307,103,32],2,"blue");
    for(let i=0;i<=3;i++)box([120+i*210/3,148,-21],7,13,13,"brass");
    disc(k,330,148,23,8,9,"brass");
    for(const [x,width,f,c]of [[92,105,10*cos(rad(a)),"mint"],[208,70,10*sin(rad(b)),"brass"]]){
      box([x,196,30],width,2,3,"steel");
      if(abs(f)>.01)box([x,196-f,30],width,2*abs(f),3,c);
    }
    mark("方向転換の継手",[330,148,20]);
  });

  function freightStation(k,state){
    const [D,h,test]=state,{start,time,deadline,heights,power}=kit.studio.freightPulse(state);
    const {rod,box,slide,mark}=k;
    k.view(12,14,[241,125,0],475);k.baseplate(240,221,37,151);
    const Y=z=>194-26*z;
    for(const [i,z]of heights.entries()){
      const x=i?155:389,y=Y(z),c=i?"mint":"sun";
      for(const d of [-1,1])rod([x+d*43,221,-20],[x+d*43,32,-20],3.2,"chrome");
      box([x,34,-17],105,12,28,"slate");
      disc(k,x,41,0,14,24,"copper");
      disc(k,x,41,14,12,5,"dark");
      rod([x,41,17],[x+10*sin(26*z/14),41-10*cos(26*z/14),17],1.9,"brass");
      rod([x+13,41,0],[x+13,y-35,0],1.6,"dark");
      for(const d of [-1,1])rod([x+13,y-35,0],[x+33*d,y-4,0],1.6,"steel");
      for(let j=0;j<=4;j++)box([x+43,Y(j),-16],j%2?7:13,2,3,"brass");
      if(test){
        const from=Y(i?0:4);rod([x+34,from,23],[x+34,y,23],2,c);
        for(const r of [from,y])box([x+34,r,23],10,3,3,c);
      }
      box([x-9,y+3,0],i?115:104,6,46,"dark");
      box([x-9,y+1,24],i?115:104,2,2,c);
      block(k,[x,y-13,0],52,26,36,c);
      box([x,y-13,19],42,18,5,"slate");
      engrave(k,x,y-13,23,i?100:150,1.54,"chalk");
      box([x,210,31],75,17,8,"dark");
      engrave(k,x,210,36,(i?h:D)+"m",1.59,c);
    }
    const relay=d=>[331,Y(d),36];
    rod(relay(0),relay(4),3.2,"chrome");
    for(let i=0;i<=4;i++)box([331,Y(i),38],12,2,3,"brass");
    box(relay(D),17,13,12,"brass");disc(k,331,Y(D),44,4,5,"laser");
    // This front-mounted detector looks through the shelf's path. The
    // rotating arm and the detector never intersect the raised car.
    const pickup=z=>{
      const [x,y]=kit.studio.freightPickup(z);return [x,y+16,43];
    };
    rod([37,142,43],[37,221,43],5,"slate");
    disc(k,37,142,43,10,15,"chrome");
    k.path(seq(32,t=>pickup(4*t)),1.4,"steel");
    for(let j=0;j<=8;j++){
      const [x,y]=pickup(j/2);
      rod([x,y,43],[x-8,y,43],1.5,"steel");
    }
    rod([37,142,43],pickup(h),4,"mint");
    const [x,y]=pickup(h);
    disc(k,x,y,43,9,13,"dark");disc(k,x,y,51,6,4,"mint");
    // Power and time are observed only on release, even if the pickup
    // already happens to be at the desired height.
    box([266,117,-8],94,130,41,"slate");
    box([266,92,14],82,61,5,"dark");
    engrave(k,266,79,18,(test?power.toFixed(2):"-")+"kW",1.64,"glow");
    engrave(k,266,106,18,(test?Number(time.toFixed(2)):"-")+"s",1.64,"chalk");
    const X=t=>230+18*t;
    for(const row of [140,163])box([266,row,14],72,9,3,"dark");
    if(test){
      rod([X(0),140,17],[X(2),140,17],3.7,"sun");
      rod([X(start),163,17],[X(deadline),163,17],3.7,"mint");
      rod([X(time),130,22],[X(time),173,22],1.7,"chalk");
    }
    box([266,200,0],84,40,65,"slate");
    disc(k,266,200,35,16,8,"dark");disc(k,266,200,42,12,9,test?"mint":"brass");
    rod([330,208,20],[306,208,20],3.5,"steel");
    box([330,208,20],15,12,12,"brass");
    slide("センサー D",relay(D),"relay",seq(4,(_,i)=>[...relay(i),331,178-26*i]));
    mark("試運転",[266,200,47],"dispatch");
    slide("測定アーム h",pickup(h),"shutter",seq(8,(_,i)=>[...pickup(i/2),...kit.studio.freightPickup(i/2)]));
    k.atlas?.(["軽量物の発進設定",relay(D)],["重量物の発進設定",[266,200,47]],["電力の測定カーソル",pickup(h)],["荷役用電力計",[266,57,18]]);
  }

  solid("power-lab",(k,state)=>{
    const [a,b,t,share,deadline]=state;
    if(!k.final&&share===-1)return freightStation(k,state);
    const {rod,box,mark}=k;
    k.view(-21,13,[238,123,0],432);
    k.baseplate(236,233,413,141);
    const activeShare=k.final&&deadline?kit.studio.freight(a,share,deadline):null;
    const limit=a/10,both=limit>=4.9,heavy=limit>=2.94;
    for(let i=0;i<2;i++){
      const X=109+136*i,start=k.final?(i||both||!heavy?0:2):i?b:a;
      const available=!k.final||limit>=(i?2.94:1.96);
      const elapsed=activeShare?activeShare.lanes[i].h/2:k.final?b&&available?2:0:clip(t-start,0,2),y=190-44*elapsed;
      for(const d of [-1,1])rod([X+47*d,232,-24],[X+47*d,32,-24],3,"chrome");
      box([X,34,-20],112,12,26,"slate");
      disc(k,X,39,0,15,26,"copper");
      disc(k,X,39,13,13,4,"dark");
      const omega=elapsed*44/15;
      rod([X,39,16],[X+11*sin(omega),39-11*cos(omega),16],2.1,"hot");
      rod([X+15,39,0],[X+15,y-54,0],1.6,"dark");
      for(const d of [-1,1]){
        rod([X+15,y-54,0],[X+40*d,y-47,0],1.8,"steel");
        rod([X+40*d,y-47,0],[X+40*d,y,0],1.8,"steel");
      }
      for(let h=0;h<=4;h++)box([X-47,190-22*h,-20],h%2?8:14,2,4,"brass");
      box([X,y,0],91,8,51,"dark");
      block(k,[X,y-(i?27:19),0],54,i?46:30,34,i?"hot":"mint");
      box([X,y-(i?27:19),18],45,18,5,"dark");
      engrave(k,X,y-(i?27:19),21,i?150:100,1.55,"chalk");
      if(activeShare){
        const q=activeShare.lanes[i];
        box([X,175,47],98,21,8,"slate");
        engrave(k,X,175,52,Number(q.time.toFixed(3))+"s",1.66,q.time<=deadline+1e-8?"glow":"laser");
        continue;
      }
      const row=200+24*i,begin=68+53*start;
      box([174,row,46],221,17,13,"slate");
      for(let j=0;j<=16;j++)box([68+13.25*j,row,54],1.5,j%4?6:14,2,"steel");
      if(!k.final||b){
        if(available)for(let j=0;j<2;j++)box([begin+26.5+53*j,row,56],51,9,6,i?"hot":"mint");
        else engrave(k,174,row,58,"×",1.84,"laser");
      }
      if(!k.final){
        k.ball([begin,row,59],6,"brass");
        k.slide(i?"重量物の発進設定":"軽量物の発進設定",[begin,row,59],i?"large":"small",
          [0,2].map(s=>[68+53*s,row,59,125+80*s,65+i*60]));
      }
    }
    box([370,149,0],94,164,56,"slate");
    for(const X of [73,276])box([X,210,42],8,42,11,"steel");
    disc(k,370,137,30,24,9,"dark");disc(k,370,137,34,20,4,"ceramic");
    const active=k.final?limit:[a,b].reduce((p,start,i)=>p+(t>=start&&t<start+2?(i?2.94:1.96):0),0);
    // Read instantaneous power in the sampling exercise. In dispatch
    // mode the dial is the supply ceiling, independent of the loads.
    box([370,87,29],88,29,6,"dark");
    engrave(k,370,87,33,(k.final?active.toFixed(1):active.toFixed(2))+"kW",1.63,"glow");
    for(let n=0;n<=11;n++){
      const a=.35*n-2,r=n%2?16:13;
      rod([370+r*sin(a),137-r*cos(a),37],[370+19*sin(a),137-19*cos(a),37],1.1,"slate");
    }
    rod([370,137,39],[370+16*sin(active*.7-2),137-16*cos(active*.7-2),39],1.5,"red");
    if(activeShare){
      const X=62+7.5*(share-40);
      box([174,212,51],248,27,11,"slate");
      for(let j=0;j<=30;j++)box([62+7.5*j,205,58],1.4,j%5?5:9,2,"chrome");
      rod([62,217,59],[X,217,59],3.5,"hot");
      rod([X,217,59],[287,217,59],3.5,"mint");
      box([X,212,61],10,21,9,"brass");
      k.slide("出力配分レバー",[X,212,66],"differential",seq(6,(_,i)=>[62+37.5*i,212,66,38+30*i,189]));
      box([370,195,32],80,47,7,"dark");
      engrave(k,370,184,37,share+"/100",1.33,"hot");
      engrave(k,370,205,37,deadline+"s",1.68,"chalk");
      const Z=302+3.6*(a-15);
      box([374,33,3],158,22,14,"slate");
      for(let j=0;j<=40;j++)box([302+3.6*j,30,11],1.2,j%5?4:9,2,"chrome");
      rod([302,38,14],[446,38,14],2.3,"dark");
      box([Z,35,18],10,18,8,"mint");
      k.slide("モーターの総出力",[Z,35,22],"motor",seq(8,(_,i)=>[302+18*i,35,22,262+25*i,189]));
      mark("荷役用電力計",[370,139,38]);
      return;
    }
    if(k.final)knob(k,346,182,29,14,(limit-3)*.85);
    if(k.final){
      const theta=(limit-3)*.85;
      k.slide("電力上限つまみ",[346+12*sin(theta),182-12*cos(theta),41],"capacity",
        dial(346,182,41,12,-1.275,2.125,t=>[57+400*t,189]));
    }else{
      const x=68+53*t;
      box([370,185,29],79,25,6,"dark");
      engrave(k,370,185,33,Number(t.toFixed(2))+"s",1.62,"ray");
      rod([x,170,65],[x,232,65],1.7,"ray");k.ball([x,170,65],5,"blue");
      k.slide("電力の測定カーソル",[x,170,65],"sample",[[68,170,65,125,23],[280,170,65,445,23]]);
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
    // Distance is the travel coordinate, separate from the dial's
    // segment-local reading. Preserve centimetres between the 0.1 m
    // graduations so that a saved probe position is never rounded.
    box([240,16,11],410,26,9,"dark");
    for(const X of [54,422]){
      rod([X,16,11],[X,16,-28],2.8,"chrome");
      rod([X,16,-28],[X,69,-28],2.8,"chrome");
    }
    for(let j=0;j<=30;j++){
      const x=48+12.8*j,h=j%10===0?11:j%5===0?8:5;
      box([x,28-h/2,16],j%5?1.55:2.5,h,2,j%10?"steel":"chalk");
      if(!(j%10))engrave(k,x,10,17,j===30?"3m":j/10,1.39,"chalk");
    }
    if(live||k.final){
      const start=48+128*min(2,Math.floor((live&&!scan?0:t)/100));
      rod([start,30,17],[x,30,17],1.55,"sun");
    }
    rod([x,46,15],[x,35,15],2.7,"brass");
    k.prism([[x,28],[x+6,39],[x-6,39]],17,4,"hot");
    rod([48,69,-28],[432,69,-28],4,"chrome");
    for(const X of [54,422])k.stand(X,69,-28,210);
    box([x,70,-28],22,18,24,"slate");rod([x,70,-28],[x,70,6],4,"steel");
    const s=live&&!scan?0:t,i=k.final||live?min(2,Math.floor(s/100)):t,q=count[i]*(k.final||live?s/100-i:1);
    disc(k,x,69,7,25,12,"slate");disc(k,x,69,14,22,2,"ceramic");
    const tick=(n,r)=>[x-r*cos(PI*n/3),69-r*sin(PI*n/3),16];
    for(let j=0;j<=6;j++)rod(tick(j/2,15),tick(j/2,20),1.1,"dark");
    rod([x,69,16],tick(q,17),1.7,"laser");disc(k,x,69,18,3,3,"dark");
    // The needle spans three loaded strips (14.7 J). Keep a direct
    // readout for positions between ticks, including older recordings.
    box([x,84,17],65,15,4,"dark");
    engrave(k,x,84,20,Number((4.9*q).toFixed(3))+"J",1.19,"glow");
    if(live){
      rod([x,92,6],[x,102,6],4,"brass");
      k.slide("熱センサー",[x,116,35],"scan",[[48,116,35,30,69],[432,116,35,450,69]]);
      return;
    }
    rod([x,92,6],[x,121,6],6,"brass",3);k.ball([x,125,6],5,"laser");
    k.slide("熱センサー",[x,102,6],"locate",k.final?[[48,102,6,30,127],[432,102,6,450,127]]:[[112,102,6,100,127],[368,102,6,380,127]]);
  });

  solid("energy-forms",(k,[m,j,bulb])=>{
    const {box,rod,mark}=k;
    k.view(-18,14,[236,134,0],423);
    if(k.final){
      if(bulb==null)bulb=1;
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
      const actual=ready?Y:202;
      rod([219,37,21],[219,actual-22,21],1.3,"steel");
      disc(k,219,37,23,14,5,"dark");
      const theta=(202-actual)/16;
      rod([219,37,26],[219+12*cos(theta),37+12*sin(theta),26],1.8,"hot");
      block(k,[219,actual-10,21],39,24,29);
      // A protection trip keeps the load on the platform. Only the
      // requested target stays aloft, as a translucent stop.
      if(!ready){
        box([219,Y-10,21],39,24,29,"haze");
        k.hoop([219,Y-10,38],9,1.7,"laser");
      }
      for(let i=0;i<=8;i++)box([155,202-17*i,-12],i%2?9:15,1.7,5,i===4?"sun":"chalk");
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
      for(let i=0;i<=20;i++){
        const a=(i-10)*.24;
        rod([350+26*sin(a),175-26*cos(a),35],[350+(i%5?29:32)*sin(a),175-(i%5?29:32)*cos(a),35],1.22,i%5?"steel":"chalk");
      }
      box([350,207,35],57,16,6,"dark");
      engrave(k,350,207,39,j+"s",1.27,"chalk");
      k.ball([373,143,30],4,ready?"glow":"laser");
      k.path([[85,98,-21],[85,93,-47],[350,93,-47],[350,145,-29]],1.8,"rubber");
      k.path([[219,40,-21],[219,74,-21],[350,74,-39],[350,152,-28]],2,"red");
      k.slide("救助用フック",[219,Y-10,33],"hook",[[219,56,33,112,75],[219,192,33,112,203]]);
      k.slide("照明タイマー",[350+18*sin((j-10)*.24),175-18*cos((j-10)*.24),46],"lamp",dial(350,175,46,18,-2.4,2.4,t=>[235+208*t,84]));
      mark("照明ランプ"+" "+(bulb?40:20)+"%",[350,86,23],"bulb");
      mark("電池",[102,148,9]);
      return;
    }
    k.baseplate(234,211,408,152);
    box([87,151,0],69,116,66,"dark");
    const light=round((100-m)*(.2+.2*j)),warm=round(100-.8*m-light);
    // One battery, three complementary outputs. Heights add to the
    // same 100 J before and after a change of lamp or splitter.
    engrave(k,87,109,35,"100J",1.53,"chalk");
    let bottom=193;
    for(const [joules,col]of [[.8*m,"mint"],[light,"sun"],[warm,"copper"]]){
      const h=.7*joules;
      box([87,bottom-h/2,35],36,h,4,col);
      bottom-=h;
    }
    for(let j=0;j<=10;j++)box([114,193-7*j,35],j%5?6:13,1.4,3,"steel");
    for(const s of [-1,1]){
      rod([87+s*19,94,0],[87+s*19,84,0],7,s>0?"red":"steel");
      k.path([[87+s*19,84,0],[87+s*19,66,0],[178,66,s*13],[186,115,s*13]],2,s>0?"red":"rubber");
    }
    box([186,150,0],61,112,51,"slate");
    for(let j=0;j<=20;j++)box([165,111+3.9*j,26],j%5?5:12,1.1,3,"steel");
    rod([186,111,26],[186,189,26],4,"dark");box([186,111+.78*m,33],39,13,13,"brass");
    for(const i of [0,1]){
      const x=269+i*108;
      k.path([[215,137+24*i,0],[x,137+24*i,0],[x,185,0]],2.7,i?"blue":"red");
      box([x,198,0],80,21,74,"dark");
      engrave(k,x,198,39,(i?"L":"M")+(i?light:round(.8*m))+"J",1.47,i?"sun":"glow");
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
    for(let i=-2;i<=2;i++){
      const a=i*.65,p=r=>[377+r*sin(a),138-r*cos(a),0];
      rod(p(34),p(34+.86*light),1.3,"sun");
    }
    box([87,198,56],82,19,18,"dark");
    box([87,198,66],74,10,5,"slate");
    box([50+.37*warm,198,69],.74*warm,9,4,warm>40?"laser":"glow");
    box([87,218,82],82,24,14,"dark");
    engrave(k,87,216,91,"Q"+warm+"J",1.5,"sun");
    // The same sensor records both bulbs. Its scale is 0–40 J
    // of light, with the original reading retained until the next swap.
    box([377,48,0],94,29,9,"dark");
    box([377,48,5],82,8,2,"slate");
    if(light)box([337+light,48,7],2*light,7,3,"sun");
    for(let j=0;j<=8;j++)box([337+10*j,39,7],1.2,j%2?3:6,2,"steel");
    if(bulb!=null){
      const L0=.2*(100-bulb),Q0=100-.8*bulb-L0;
      box([337+2*L0,48,10],2.4,18,3,"ceramic");
      box([50+.74*Q0,198,72],2.4,17,3,"ceramic");
    }
    rod([377,61,-6],[377,198,-18],2.3,"slate");
    mark("電池",[87,94,4]);
    k.slide("エネルギー分配レバー",[186,111+.78*m,36],"split",[[186,111,36,154,46],[186,189,36,154,194]]);
    mark("照明ランプ",[377,139,19],"exchange");
    mark("出力モーター",[269,149,32]);
  });

  solid("simple-machine-efficiency",(k,[oil,n,theta=0,water])=>{
    const {box,rod,mark}=k;
    k.view(33,15,[232,126,0],400);
    const pair=water!=null,eta=oil?.9:.6;
    const rise=pair?min(3,100*n*eta/(water+20)):100*n*eta/120;
    const y=199-34*rise;
    box([k.final?232:192,222,0],k.final?338:242,15,145,"slate");
    // The lip travels 34 model units per metre. The drum follows
    // the paid-out length, not the number of generator turns.
    box([105,149,39],22,135,8,"dark");
    rod([105,212,39],[105,93,39],2.4,"steel");
    for(let i=0;i<=12;i++){
      const Y=199-8.5*i;
      box([111,Y,45],i%2?5:10,1.55,3,i===12?"sun":"steel");
      if(!(i%4))engrave(k,99,Y,45,i/4,1.18,i===12?"sun":"chalk");
    }
    box([122,y,46],15,4,5,"hot");
    rod([122,y,46],[144,y,18],1.32,"brass");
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
    for(const X of [128,212])rod([X-2,41,0],[X+2,41,0],22,"slate");
    const roll=(199-y)/18;
    rod([215,41,0],[215,41-17*sin(roll),17*cos(roll)],1.85,"hot");
    rod([168,42,17],[168,y-13,17],1.45,"dark");
    for(const d of [-1,1])rod([168,y-13,17],[168+20*d,y,0],1.4,"steel");
    rod([168,y,0],[168,y+14,0],22,pair?"glass":"blue",17);
    if(pair)rod([168,y+13,0],[168,y+13-water*.126,0],16,"water");
    else rod([168,y-.1,0],[168,y-.8,0],18,"water");
    k.hoop([168,y,0],22,1.6,"steel",[0,1,0]);
    k.hoop([239,41,0],8,3.1,oil?"mint":"copper",[1,0,0]);
    const crank=v=>[294,41+36*sin(v),-36*cos(v)];
    const grip=crank(theta);
    k.hoop([294,41,0],38,2,"slate",[1,0,0]);
    for(let j=0;j<24;j++){
      const a=j*PI/12,d=j%6?34:30;
      rod([294,41+d*sin(a),-d*cos(a)],crank(a),1.1,j%6?"steel":"hot");
    }
    if(theta)k.path(seq(36,t=>crank(theta*t)),1.9,"mint");
    rod([294,41,0],grip,3,"steel");rod(grip,[334,grip[1],grip[2]],6,"brass");
    if(k.final){
      if(pair){
        const second=min(3,100*(6-n)*eta/(160-water)),ref=199-34*second;
        k.hoop([169,ref,0],27,2.3,"ray",[0,1,0]);
        rod([226,200,45],[226,96,45],2.1,"steel");
        for(let j=0;j<=3;j++)box([226,199-34*j,45],11,2,4,"chalk");
        box([226,ref,48],17,5,5,"blue");rod([226,ref,48],[192,ref,16],1.3,"blue");
        const X=v=>124+(v-40)*3,G=X(water);
        box([222,198,67],248,37,15,"slate");
        rod([124,196,77],[G,196,77],4.5,"mint");rod([G,196,77],[304,196,77],4.5,"blue");
        for(let i=0;i<=12;i++)box([124+15*i,206,76],1.5,i%2?4:8,2,"chalk");
        box([G,196,81],7,18,7,"brass");k.ball([G,196,86],5,"brass");
        k.slide("給水の配分リング",[G,196,86],"divide",[[124,196,86,50,222],[304,196,86,200,222]]);
        box([356,174,0],62,77,46,"slate");
        const angle=(n-3)*.7;
        knob(k,356,163,23,20,angle);
        for(let i=0;i<=6;i++){
          const a=.7*(i-3);
          rod([356+24*sin(a),163-24*cos(a),25],[356+29*sin(a),163-29*cos(a),25],1.65,"chalk");
        }
        k.ball([356,196,24],5,oil?"glow":"rubber");
        k.slide("1 回目の回転数",[356+18*sin(angle),163-18*cos(angle),35],"allocate",dial(356,163,35,18,-2.1,2.1,t=>[230+216*t,166]));
        k.slide("手回し発電ハンドル",grip,"spin",seq(48,t=>[...crank(turn*t),338+47*cos(turn*t),79+47*sin(turn*t)]));
        mark("注油する軸受",[239,41,0],"lube");
        return;
      }
      box([356,174,0],62,77,46,"slate");
      knob(k,356,163,23,20,.86*(n-2.5));
      for(let j=0;j<=5;j++){
        const a=.86*(j-2.5);
        rod([356+24*sin(a),163-24*cos(a),25],[356+29*sin(a),163-29*cos(a),25],1.65,"chalk");
      }
      k.ball([356,196,24],5,oil?"glow":"rubber");
      if(oil&&n)k.hoop([169,199-17*n,0],26,1.4,"ray",[0,1,0]);
      box([236,218,73],260,19,6,"dark");
      if(n){
        const used=(.6+.3*oil)*50*n;
        box([111+used/2,218,78],used,10,5,"mint");
        box([111+(used+50*n)/2,218,78],50*n-used,10,5,"hot");
      }
      for(let i=0;i<=5;i++)box([111+i*50,218,82],1.4,14,3,"steel");
      k.slide("手回し発電ハンドル",grip,"charge",seq(48,t=>[...crank(turn*t),338+47*cos(turn*t),79+47*sin(turn*t)]));
      mark("注油する軸受",[239,41,0],"oil");
      k.slide("自動巻き上げ回数",[356+18*sin(.86*(n-2.5)),163-18*cos(.86*(n-2.5)),35],"turns",dial(356,163,35,18,-2.15,2.15,t=>[220+200*t,183]));
    }else k.slide("手回しハンドル",grip,"wind",seq(48,u=>[...crank(theta+turn*u),338+67*cos(turn*u),111+67*sin(turn*u)]));
    mark("つるべ",[169,y,14]);
  });

  solid("hydroelectric-power",(k,[a,b,t,timed])=>{
    const {box,rod,mark}=k;
    k.view(-13,17,[234,126,0],470);
    k.baseplate(234,221,431,154);
    const allot=!k.final&&!timed,used=allot?300:t*a+(200-t)*b;
    const am=allot?t:min(300,t*a),pm=min(300,used)-am;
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
      k.slide(i?"夜間ゲート":"朝のゲート",[gate,level,23],allot?i?"dusk":"dawn":i?"pm":"am",allot?
        [[gate,82,23,190,100+85*i],[gate,37,23,440,100+85*i]]:
        [[gate,91,23,178,100+85*i],[gate,37,23,448,100+85*i]]);
      box([x,(tail+225)/2,-7],105,221-tail,92,"slate");
      box([x,tail+4,-7],100,9,90,"blue");
      box([x,tail,-7],97,3,90,"water");
      for(const d of [-1,1])box([x+51*d,tail+1,-7],6,10,91,"steel");
      // Power changes with head as well as discharge. Put the reading
      // on the corresponding tailwater basin, next to the water line.
      const power=.8*9.8*h*q;
      box([x,205,40],96,22,6,"dark");
      engrave(k,x,205,44,Number(power.toFixed(2))+"kW",1.46,power>=(i?130:78)||!k.final?"chalk":"sun");

      if(q)rod([x,y+23,0],[x,tail,0],3+2*q,"water");
      disc(k,x,y,0,34,22,"dark");k.hoop([x,y,13],32,2.4,"chrome");
      for(let j=0;j<8;j++){
        const a=turn*j/8+.43*q;
        rod([x+7*cos(a),y+7*sin(a),14],[x+27*cos(a+.3),y+27*sin(a+.3),14],3,color,5);
      }
      disc(k,x,y,2,7,39,"brass");
      // Each meter follows electrical power, including the head change.
      box([x+48,132,2],15,86,16,"dark");
      if(power)box([x+48,170-power/6,11],9,power/3,3,color);
      if(k.final)box([x+48,170-(i?130:78)/3,13],18,2,2,"sun");
    }
    const angle=allot?(t-150)*PI/180:(t-100)*PI/90;
    if(allot){
      box([83,127-.26*t,34],87,2.2,3,"ceramic");
      k.path([[128,127-.26*t,34],[134,127-.26*t,34],[134,175,34],[115,175,34]],2,"brass");
    }else if(k.final&&k.prior[0]?.length===3){
      const p=78.4*k.prior[0][1];
      k.hoop([412,170-p/3,14],7.2,1.2,"ceramic");
    }
    knob(k,83,175,21,31,angle,"steel");
    for(let j=-5;j<=5;j++)rod([83+34*sin(j*PI/9),175-34*cos(j*PI/9),28],
      [83+38*sin(j*PI/9),175-38*cos(j*PI/9),28],1,"chrome");
    const point=r=>[83+24*sin(r),175-24*cos(r),37];
    k.ball(point(angle),5.5,"hot");
    box([83,175,36],41,15,4,"dark");
    engrave(k,83,175,39,allot?t:t+"s",1.12,"chalk");
    if(allot)k.slide("運転時間の切替つまみ",point(angle),"allot",seq(40,u=>[...point((u-.5)*10*PI/9),85,179-100*u]));
    else k.slide("運転時間の切替つまみ",point(angle),"shift",seq(40,u=>[...point((u-.5)*10*PI/9),212+160*u,33]));
    mark("水車",[364,(k.final?161:189)-43,22]);
  });

  solid("wind-turbine",(k,[a,r,log=0,prior,split=3])=>{
    const {box,rod,mark}=k;
    k.view(14,32,[238,127,0],420);
    k.baseplate(250,218,356,240);
    if(k.final&&prior!=null){
      const pointer=i=>[121+31*i,201,135];
      box([214,216,130],211,16,38,"dark");
      rod(pointer(0),pointer(6),2.1,"steel");
      for(let j=0;j<6;j++){
        box([136.5+31*j,205,141],26,8,14,j<split?"blue":"mint");
        rod([136.5+31*j,201,140],[136.5+31*j,201,146],1.1,"chalk");
      }
      const h=pointer(split);
      box(h,6,19,11,"brass");
      k.ball(h,6.6,"sun");
      k.slide("電力配分",h,"dispatch",[[...pointer(0),42,220],[...pointer(6),258,220]]);
    }
    const fresh=k.final&&prior!=null,x=279,F=[-cos(rad(a)),0,-sin(rad(a))],R=21*r;
    const p=(d,u=0,v=0)=>[x+d*F[0]-u*F[2],101+v,d*F[2]+u*F[0]];
    // Read yaw on the ground plane. This arc, its pointer and the
    // nose share their axis; the rotor plane stays normal to it.
    const ground=(A,R)=>[x-R*cos(rad(A)),215,-R*sin(rad(A))];
    k.path(seq(48,t=>ground(-80+160*t,78)),2,"chrome");
    const count=k.final?32:16;
    for(let i=0;i<=count;i++){
      const q=-80+160*i/count;
      rod(ground(q,q%20?71:63),ground(q,78),1.4,q%20?"steel":"brass");
    }
    k.arrow([x,215,0],ground(a,74),2.3,"sun");
    rod([x,217,0],[x,211,0],25,"steel");
    for(let i=0;i<8;i++){
      const [X,,Z]=ground(i*45,19);
      rod([X,211,Z],[X,207,Z],2.25,"dark");
    }
    rod([x,211,0],p(0),13,"ceramic",6);
    rod([x,126,0],[x,113,0],7.6,"slate");
    rod(p(-33),p(21),13,"steel",10);
    rod(p(20),p(38),13,"ceramic",3);
    for(let i=0;i<3;i++)rod(p(-29+5*i),p(-27+5*i),13.25,"slate");
    // Sweep area follows the actual blade length and yaw, including
    // when viewed nearly edge on. The thin disk sits behind the rotor.
    rod(p(18),p(18.6),R,"haze");
    k.hoop(p(23),R,1.57,"blue",F);
    k.hoop(p(28),9,1.9,"hot",F);
    for(let i=0;i<3;i++){
      const t=turn*i/3+.33;
      const blade=(v,w=0)=>p(23,v*sin(t)+w*cos(t),-v*cos(t)+w*sin(t));
      rod(blade(6),blade(.37*R),3.1,"ceramic",6);
      rod(blade(.37*R),blade(.91*R),6,"ceramic",2.8);
      rod(blade(.91*R),blade(R),2.8,"red",2.2);
      if(!i)for(let j=2;j<2*r;j++){
        const d=10.5*j;
        rod(blade(d,-5),blade(d,5),1.15,j%2?"steel":"blue");
      }
      if(!i&&!k.final)k.slide("ブレード先端",blade(R),"blade",[1,4].map(r=>[...blade(21*r),360,120-20*r]));
    }
    k.ball(ground(a,74),5,"brass");
    k.slide("風車の向き",ground(a,74),fresh?"yaw":"nose",seq(32,t=>{
      const angle=-80+160*t;
      return [...ground(angle,74),150-80*cos(rad(angle)),120-80*sin(rad(angle))];
    }));
    for(const [i,w] of (k.final?[10,50]:[0]).entries()){
      const X=cos(rad(w)),Z=sin(rad(w)),z=i?-47:43,y=i?72:134;
      const lit=k.final?log&(1<<i):true;
      rod([109,217,z],[109,y,z],2.7,"steel");
      rod([109,217,z],[109,211,z],16,"dark");
      rod([109,y,z],[109+22*X,y,z+22*Z],6,"blue");
      for(let j=0;j<3;j++){
        const phi=turn*j/3;
        rod([109+22*X,y,z+22*Z],[109+22*X-12*Z*cos(phi),y-12*sin(phi),z+22*Z+12*X*cos(phi)],2,lit?"mint":"steel");
      }
      k.hoop([109+22*X,y,z+22*Z],14,2,"steel",[X,0,Z]);
      const wind=fresh?(i?9:7.8):8,end=22+10*wind;
      k.arrow([109+22*X,y,z+22*Z],[109+end*X,y,z+end*Z],2,lit?"ray":"haze");
      if(k.final){
        const z=i?109:90,V=wind*max(0,cos(rad(a-w))),P=.24*PI*r*r*V**3/1000;
        rod([199,214,z],[356.5,214,z],3.3,"dark");
        if(lit&&P>0)rod([199,214,z],[199+31.5*P,214,z],3.6,i?"mint":"ray");
        const demand=fresh?(28+(i?6-split:split))/10:2.8;
        box([199+31.5*demand,214,z],3,11,11,"sun");
        if(fresh&&prior<=80){
          const old=.24*PI*r*r*(wind*max(0,cos(rad(prior-w))))**3/1000;
          box([199+31.5*old,211,z],2.4,9,11,"chalk");
        }
      }
      if(k.final)mark(i?"第 2 の風":"第 1 の風",[109,y,z],(fresh?"fan":"gust")+i);
      else{
        const V=8*cos(rad(a)),P=.24*PI*r*r*V**3/1000;
        // Keep the projected wind-speed reading separate from output.
        box([272,204,109],225,26,14,"dark");
        engrave(k,221,204,117,V.toFixed(2)+"m/s",1.72,"ray");
        engrave(k,323,204,117,P.toFixed(2)+"kW",1.72,"glow");
      }
    }
  });


  solid("loop-track",(k,[h,r,read])=>{
    const {rod,box,mark}=k,R=60*r,Y=209-60*h;
    const {load:force,limit,broken}=kit.studio.loopRun(h,r);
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
      const load=force(PI*j/6),color=load>=-1e-8&&(!k.final||load<=6+1e-8)?"glow":"laser";
      const lit=k.final?j<=read:read===2&&j===6||read===1&&j===3;
      k.ball(arc(PI*j/6,17),4,lit?color:"dark");
    }
    // Indicate the first loss (or reversal), rather than treating
    // negative calculated reactions as inward forces on a moving car.
    if(broken&&(k.final?PI*read/6>limit+1e-8:read>0)){
      k.hoop(arc(limit,22),9,1.9,"sun");
    }
    // One metre spans 60 units along both axes. Keep the carriage
    // above the rail, with the centre of its base on the h datum.
    box([29,125,-8],26,195,9,"dark");
    box([15,125,-8],2.5,196,11,"steel");
    for(const m of [1,2,3])engrave(k,24,209-60*m,-2,m,1.18,"chalk");
    for(let j=0;j<=20;j++)box([37,149-6*j,-3],j%5?5:10,1.5,2,j%5?"steel":"chalk");
    if(k.final&&round(r*10)%2)for(let j=0;j<20;j++)box([37,146-6*j,-3],3,1,2,"steel");
    box([57,Y-11,0],28,16,22,"hot");
    box([42,Y,-1],15,3,12,"hot");
    for(const X of [49,65])disc(k,X,Y-5,0,4,29,"rubber");
    rod([319,209-R,-15],[319+R,209-R,-15],2.2,"brass");
    rod([319,209-R,-15],[319,222,-15],2.7,"slate");
    disc(k,319,209-R,-15,5,7,"brass");
    k.slide("出発台",[57,Y-11,0],"height",[[57,18,0,53,29],[57,138,0,53,149]]);
    if(k.final){
      const t=read*PI/6,p=arc(t,21);
      disc(k,...p,8,10,"brass");
      const N=force(t),arrow=min(R-4,6*N),unit=min(11,78/force(0));
      if(N>0)k.arrow(p,[p[0]-arrow*sin(t),p[1]-arrow*cos(t),21],1.8,N>6?"laser":"glow");
      // Retain each sampled normal force on the side recorder.
      // A lost contact is a red cross, distinct from N = 0.
      box([424,153,-21],64,109,12,"dark");
      box([424,209,-21],14,28,11,"slate");
      rod([395,181,-14],[453,181,-14],1.1,"steel");
      rod([395,181-6*unit,-14],[453,181-6*unit,-14],1.2,"hot");
      for(let j=0;j<=read;j++){
        const load=force(PI*j/6),X=400+j*8;
        if(load< -1e-8)engrave(k,X,190,-13,"×",.95,"laser");
        else if(load<=1e-8)disc(k,X,181,-12,2.6,2,"glow");
        else box([X,181-unit*load/2,-12],5.5,unit*load,3,load>6+1e-8?"laser":"ray");
      }
      if(read)mark("レールの圧力センサー",p);
      k.slide("圧力測定の始点",arc(0,21),"scan",seq(36,u=>{
        const point=arc(PI*u,21);
        return [...point,point[0],point[1]];
      }));
    }else{
      // Tangent gauge and the offset radius carriage move together;
      // the latter follows the diagonal locus (R, −R) of the side tap.
      const x=319+R,y=209-R;
      rod([380,182,-17],[440,122,-17],4,"steel");
      rod([380,182,-17],[380,222,-17],4,"slate");
      box([x+34,y,-17],19,22,14,"slate",PI/4);
      rod([x,y,-15],[x+34,y,-15],3,"chrome");
      knob(k,x+34,y,-7,12,(r-.5)*PI*2,"brass");
      for(const [a,i] of [[PI,2],[PI/2,1]]){
        const [X,T]=arc(a,18),load=force(a);
        const c=read!==i?"steel":load< -1e-8?"laser":"glow";
        disc(k,X,T,19,10,11,"dark");
        disc(k,X,T,26,6,5,c);
        if(read===i&&load>1e-8)k.arrow([X,T,28],[X-8*load*sin(a),T-8*load*cos(a),28],2,"glow");
      }
      k.slide("半径調整輪",[x+34,y,5],"radius",[[383,179,5,349,179],[437,125,5,403,125]]);
      mark("頂点の力計",arc(PI,29),"top");
      mark("側面の力計",arc(PI/2,29),"side");
    }
  });

  solid("circular",(k,[a,b,c,d,reverse,step])=>{
    const {rod,box,mark}=k;
    k.view(10,44,[229,139,0],407);
    k.baseplate(222,193,402,211);
    rod([175,192,0],[175,141,0],23,"steel");
    rod([175,145,0],[175,137,0],89,"slate");
    k.hoop([175,136,0],72,1.35,"steel",[0,1,0]);
    rod([175,137,0],[175,126,0],9,"steel");
    rod([175,126,0],[175,122,0],5,"dark");
    for(let j=0;j<32;j++){
      const p=r=>[175+r*cos(j*PI/16),136,-r*sin(j*PI/16)];
      rod(p(j%8?80:76),p(87),1.1,j%8?"steel":"hot");
    }
    const dir=reverse?1:-1;
    const arc=t=>[175+44*cos(t),130,-44*sin(t)];
    k.path(seq(22,t=>arc(PI+dir*(t-.5)*PI*.72)),1.85,"ray");
    k.arrow(arc(PI+dir*.36*PI),arc(PI+dir*.45*PI),2,"ray");
    const first=[247,124,0],second=[175,124,-72];
    rod([175,136,0],first,2,"brass");rod([175,136,0],second,2,"haze");
    k.ball(first,9,"hot");k.ball(second,9,"mint");
    for(let j=1;j<8;j++){
      const x=175+72*cos(j*PI/16),z=-72*sin(j*PI/16);
      rod([x,125,z],[x,123,z],3,"haze");
    }
    const [u,v,r,s]=k.final?k.prior[0]:[a,b,c,d];
    if(!k.final)for(const [X,,Z]of [first,second]){
      // Both velocity wheels span ±4 m/s, independently of the
      // 1 m track radius. Each ring is one metre per second.
      rod([X,134,Z],[X,132,Z],41,"dark");
      for(let j=1;j<=4;j++)k.hoop([X,131,Z],j*10,1,j%2?"steel":"slate",[0,1,0]);
      for(let j=-4;j<=4;j+=2){
        box([X+10*j,130,Z],1.5,2,6,"chalk");
        box([X,130,Z+10*j],6,2,1.5,"chalk");
      }
    }
    const right=[247+10*r,124,10*s],top=[175+10*u,124,-72+10*v];
    k.arrow(first,right,2.2,"sun");
    k.arrow(second,top,2.2,"glow");
    // These vectors are the learner's editable conjectures. Retain
    // a visible grip even if the trial velocity has zero magnitude.
    if(!k.final)for(const [tip,c] of [[right,"sun"],[top,"glow"]]){
      const p=[tip[0],113,tip[2]];
      rod(tip,p,1.25,"steel");
      k.hoop(p,5.6,1.8,c,[0,1,0]);
    }
    if(k.final&&step){
      const angle=(reverse?0:PI/2)+dir*step*PI/8;
      const image=[175+72*cos(angle),113,-72*sin(angle)],hit=step%16===4;
      rod([175,124,0],image,1.4,"chrome");
      k.hoop(image,11,2.5,hit?"glow":"ray",[0,1,0]);
      for(const [j,[x,,z]]of [first,second].entries()){
        box([x+20,107,z+2],15,19,5,"dark");
        engrave(k,x+20,107,z+5,reverse?1+j:2-j,1.51,j?"glow":"sun");
      }
      const at=n=>[61+8*n,150,102];
      rod(at(1),at(24),4,"chrome");
      for(let j=1;j<=24;j++){
        const [x,y,z]=at(j);
        box([x,y-4,z],1.4,2,j%4?7:15,"steel");
      }
      box(at(step),9,14,17,"blue");
      k.slide("ストロボの撮影間隔",at(step),"exposure",[1,24].map(n=>[...at(n),18+8*n,212]));
      const p=(i,j)=>[346+18*i,121,29+18*j];
      rod([346,191,29],[346,135,29],3,"steel");
      box([346,132,29],147,6,147,"dark");
      for(let j=-4;j<=4;j++){
        const color=j?"steel":"ceramic";
        rod(p(j,-4),p(j,4),.65,color);
        rod(p(-4,j),p(4,j),.65,color);
      }
      k.ball(p(0,0),3.5,"ceramic");
      k.arrow(p(0,0),p(a,b),2.4,"ray");
      k.hoop(p(a,b),5.5,1.7,"ray",[0,1,0]);
      k.pad("速度差の矢印",p(a,b),"delta",plane((u,v)=>p(-4+8*u,-4+8*v),(u,v)=>[244+192*u,20+192*v]));
      mark("初速度",reverse?first:second);mark("終速度",reverse?second:first);
    }else if(k.final){
      const start=[346,121,29],tip=[346+18*r,121,29+18*s];
      rod([346,191,29],[346,135,29],3,"steel");
      box([346,132,29],147,6,147,"dark");
      for(let j=0;j<=8;j++){
        rod([274+j*18,128,-43],[274+j*18,128,101],.68,"steel");
        rod([274,128,-43+j*18],[418,128,-43+j*18],.68,"steel");
      }
      k.arrow(start,tip,2.2,"sun");k.arrow(start,[346+18*u,121,29+18*v],2.2,"glow");
      const end=[tip[0]+18*a,121,tip[2]+18*b];
      k.arrow(tip,end,2.2,"ray");
      k.hoop(end,4.3,1.4,"ray",[0,1,0]);
      k.pad("速度差の矢印",end,"difference",plane((u,v)=>[274+144*u,121,-43+144*v],(u,v)=>[210+208*u,18+208*v]));
      mark("初速度",first);mark("終速度",second);
    }else{
      box([347,161,0],80,56,69,"dark");
      knob(k,347,161,35,16,reverse?1:-1,"brass");
      // Keep the angular speed distinct from the editable velocities.
      box([347,120,-26],79,28,5,"dark");
      engrave(k,347,120,-22,"3rad/s",1.48,"ray");
      for(const d of [-1,1])disc(k,347+26*d,148,37,4,5,d===dir?"glow":"slate");
      mark("回転方向スイッチ",[347,161,47],"reverse");
      k.pad("右端のストロボ像",[right[0],113,right[2]],"right",plane((u,v)=>[207+80*u,113,-40+80*v],(u,v)=>[234+96*u,87+96*v]));
      k.pad("上端のストロボ像",[top[0],113,top[2]],"top",plane((u,v)=>[135+80*u,113,-112+80*v],(u,v)=>[162+96*u,15+96*v]));
    }
  });

  solid("centripetal",(k,[r,n,a=0,b=3.5,frame=5])=>{
    const {rod,box,mark}=k;
    k.view(13,k.final?43:27,[229,136,0],351);
    k.baseplate(226,224,269,184);
    const X=218+126*r,Y=76+126*(1-r);
    rod([218,87,0],[218,78,0],108,"glass");
    for(const x of [132,304])for(const z of [-48,48])rod([x,222,z],[x,85,z],3.2,"steel");
    k.hoop([218,77,0],8,2,"brass",[0,1,0]);
    k.hoop([218,80,0],108,2,"steel",[0,1,0]);
    for(let j=0;j<16;j++){
      const p=d=>[218+d*cos(PI*j/8),77,d*sin(PI*j/8)];
      rod(p(j%4?100:93),p(108),1.28,j%4?"steel":"brass");
    }
    if(!k.final)for(let j=1;j<=8;j++)rod([218+12.6*j,77,6],[218+12.6*j,77,j===5?21:15],1.2,j===5?"sun":"dark");
    k.hoop([218,76,0],126*r,1.3,"mint",[0,1,0]);
    k.path([[X,72,0],[218,75,0],[218,Y,0]],1.45,"dark");
    k.ball([X,69,0],9,"hot");
    rod([218,Y,0],[218,Y+25,0],2,"steel");
    k.ball([218,Y,0],4,"brass");
    rod([218,Y+23,0],[218,Y+27,0],17,"slate");
    for(let i=0;i<n;i++)k.hoop([218,Y+21-2.75*i,0],10,1.3,i%2?"steel":"brass",[0,1,0]);
    rod([132,139,-11],[304,139,-11],1.1,"sun");
    for(const x of [132,304])rod([x,139,-48],[x,139,-11],2,"brass");
    k.arrow([X,68,0],[X+21*a,68,-21*b],2,"ray");
    const drift=n*.98-.2*b*b/r;
    if(k.final){
      const path=kit.studio.mechanics.hanger(r,n,a,b);
      for(const [i,[x,z]] of path.entries())k.ball([218+126*x,69,126*z],i+1===frame?5.2:3.8,i+1===frame?"sun":"mint");
      const lift=frame?path[frame-1][2]-r:0,snap=Y+23-126*lift;
      k.hoop([218,snap,0],18,1.8,"sun",[0,1,0]);
      rod([237,Y+23,0],[237,snap,0],1.3,"sun");
      // The groove selects one of five 20 ms exposures or the release.
      box([223,205,76],150,17,21,"dark");
      rod([163,196,76],[283,196,76],2.2,"chrome");
      for(let i=0;i<=5;i++)box([163+24*i,196,83],2,3,7,"chalk");
      box([163+24*frame,192,76],10,9,13,"brass");
      k.slide("おもり受けの時間軸",[163+24*frame,192,76],"strobe",[[163,192,76,29,45],[283,192,76,29,195]]);
      if(abs(a)>.001)k.arrow([184,Y+10,0],[184,Y+10-13*a,0],2,"ray");
    }
    // Before release this is the imbalance. The last trial instead
    // displays hanger acceleration, from the inertia of both masses.
    const rise=k.final?9*drift/(.2+n/10):clip(drift*7,-42,42);
    if(abs(drift)>.005)k.arrow([251,Y+10,0],[251,Y+10+rise,0],2,drift>0?"hot":"mint");
    else k.hoop([251,Y+10,0],4,1.5,"glow");
    box([218,215,87],82,19,8,"dark");
    engrave(k,218,215,92,(n*.98).toFixed(2)+"N",1.62,"chalk");
    if(k.final){
      const scale=n===6?25:30,span=105/scale;
      k.pad("初速度の向き",[X+21*a,68,-21*b],"tangent",plane(
        (u,v)=>[X-63+126*u,68,21*span*(2*v-1)],(u,v)=>[226+scale*(6*u-3),15+210*v]));
    }
    else k.slide("回転する球",[X,69,0],"ball",[[243.2,69,0,242,53],[318.8,69,0,338,53]]);
    mark("座金のつり台",[218,Y+20,0],k.final?undefined:"rack");
    mark("ひもの通し穴",[218,75,0]);
  });

  solid("angular-momentum",(k,[r,index,f,at,R0])=>{
    const {box,rod,mark}=k;
    const reel=k.final&&R0?kit.studio.winding(R0,r,at):null;
    k.view(-12,41,reel?[229,149,17]:[229,134,0],reel?503:461);
    box([231,146,0],416,20,214,"slate");
    box([231,135,0],414,4,212,"dark");
    // The marked capture plane has the same 40 units / m on both
    // axes. Each major intersection is one metre from its neighbours.
    for(let j=-6;j<=3;j++){
      const X=275+40*j;
      rod([X,132,-99],[X,132,99],.64,"slate");
    }
    for(let j=-2;j<=2;j++)rod([35,132,40*j],[431,132,40*j],.64,"slate");
    for(const z of [-104,104])box([231,132,z],416,4,6,"chrome");
    for(const x of [26,436])box([x,132,0],6,4,211,"chrome");
    for(const x of [63,401])for(const z of [-74,74])rod([x,151,z],[x,198,z],7,"steel");
    const t=reel?reel.theta:index*PI/4,p=[275+40*r*cos(t),124,-40*r*sin(t)];
    const dx=reel?40*reel.vx:-160*sin(t)/r,dz=reel?-40*reel.vy:-160*cos(t)/r;
    const q=max(1,dx/(431-p[0]),dx/(30-p[0]),dz/(99-p[2]),dz/(-99-p[2]));
    const end=[p[0]+dx/q,124,p[2]+dz/q];
    for(const R of [40,60,80])if(R!==r*40)k.hoop([275,131,0],R,.84,"slate",[0,1,0]);
    k.hoop([275,131,0],40*r,1.5,"steel",[0,1,0]);
    for(let i=0;i<8;i++){
      const angle=PI*i/4,pos=v=>[275+v*cos(angle),130,-v*sin(angle)];
      rod(pos(40*r-4),pos(40*r+6),1.75,i===0?"brass":"chalk");
    }
    // A 0.25 m acceptance radius sits at the crosshair, independent
    // of the ball radius. No target is drawn at the computed landing.
    k.hoop([115,130,-40],10,1.8,"sun",[0,1,0]);
    k.hoop([115,131,-40],20,1.1,"brass",[0,1,0]);
    rod([91,130,-40],[139,130,-40],1,"hot");
    rod([115,130,-64],[115,130,-16],1,"hot");
    rod([275,134,0],[275,122,0],13,"chrome",10);
    rod([275,122,0],[275,116,0],8,f?"slate":"brass");
    if(!f)rod([275,123,0],p,1.9,"mint");
    else rod([275,123,0],p,.88,"haze");
    k.ball(p,8,f?"haze":"mint");
    if(k.final){
      const old=k.prior[0][0];
      rod([275,128,-40*old],[275-160/old,128,-40*old],1.34,"steel");
      k.hoop([275-160/old,128,-40*old],5,1.4,"steel",[0,1,0]);
    }
    const h=reel?min(.22,1/q):.39;
    const tip=[p[0]+h*dx,124,p[2]+h*dz];
    if(reel&&!f){
      const foot=[p[0]+40*h*reel.radial*cos(t),124,p[2]-40*h*reel.radial*sin(t)];
      rod(p,foot,1.6,"sun");rod(foot,tip,1.6,"blue");
    }
    k.arrow(p,f?end:tip,1.7,f?"sun":reel?"chalk":"ray");
    // Off-table trajectories leave the frame. Do not substitute
    // the board edge for the one-second landing point.
    if(f&&q===1)k.ball(end,8,"hot");
    disc(k,275,181,0,19,24,"copper");
    for(const z of [-12,12])disc(k,275,181,z,23,3,"brass");
    rod([275,146,0],[275,166,0],2,"steel");
    rod([275,181,0],[275,181,95],3,"chrome");
    if(reel){
      const point=(t,r)=>[65+300*t,222-66*(r-.85)/(R0-.85),119];
      const X=point(at,r),initial=point(0,R0);
      box([230,189,112],345,79,10,"dark");
      for(let j=0;j<=11;j++)rod(point(.1*j,.85),point(.1*j,R0),.56,j<2?"slate":"steel");
      for(let j=17;j<=round(R0*20);j++)rod(point(0,j/20),point(1.1,j/20),.53,"slate");
      rod(initial,X,2,"glow");k.ball(X,5.5,"brass");
      k.pad("巻き取り終了時の半径と時刻",X,"rewind",plane((u,v)=>point(.2+.9*u,.85+(R0-.85)*v),(u,v)=>[134+270*u,222-58*v]));
      k.path(seq(64,j=>{
        const R=R0+reel.radial*j*at,theta=4*at*j/(R0*R);
        return [275+40*R*cos(theta),129,-40*R*sin(theta)];
      }),1.75,"mint");
      box([425,186,112],43,71,10,"dark");
      engrave(k,425,171,119,r+"m",1.04,"glow");
      engrave(k,425,200,119,at+"s",1.04,"chalk");
      mark("球を放す位置",p);
      mark("解放ピン",[275,122,0],"cut");mark("目標の輪",[115,131,-40]);
      return;
    }
    box([275,178,96],102,47,18,"dark");
    knob(k,275,181,108,15,(r-1.5)*4);
    for(let j=0;j<=4;j++){
      const a=j-2;
      rod([275+19*sin(a),181-19*cos(a),106],[275+23*sin(a),181-23*cos(a),106],1.2,"chalk");
    }
    engrave(k,309,177,106,r+"m",.9,"glow");
    k.slide("巻き取り軸",[275+13*sin((r-1.5)*4),181-13*cos((r-1.5)*4),120],k.final?"spool":"rope",dial(275,181,120,13,-2,2,t=>[122+60*t,190]));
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
    mark("解放ピン",[275,122,0],k.final?"launch":"cast");
    mark("目標の輪",[115,131,-40]);
  });

  solid("rotation",(k,[a,w,...log])=>{
    const {box,rod,mark}=k;
    if(k.final)k.view(-24,17,[225,125,0],366);
    else k.view(-11,12,[237,122,0],393);
    if(k.final)k.baseplate(225,222,341,109);else k.baseplate(237,222,382,117);
    k.stand(181,111,-26,221);
    const p=(angle,r=82,z=13)=>[181+r*cos(angle),113-r*sin(angle),z];
    disc(k,181,113,0,90,16,"slate");k.hoop([181,113,9],84,2.8,"chrome");
    disc(k,181,113,6,12,37,"brass");
    for(let j=0;j<=(k.final?60:31);j++){
      const a=j*(k.final?.1:.2),minor=j%(k.final?10:5);
      rod(p(a,minor?76:70),p(a),minor?1:1.6,minor?"steel":"chalk");
    }
    if(k.final)for(let j=0;j<=6;j++){
      const [x,y]=p(j,61);
      engrave(k,x,y,10,j,1.28,"chalk");
    }
    const fresh=k.final&&log.length>1,cm=k.final?(log[1]??40):40;
    const run=k.final?kit.studio.brakeRun(a,cm,log[0]):null;
    const {end,t,duration}=run??{},theta=k.final?w?run.theta:1:a;
    const needle=k.final&&w&&t<end?"violet":"glow";
    if(k.final)k.arrow(p(0,0,16),p(theta,48,16),2.87,needle);
    else{
      if(abs(sin(theta))>.18)rod(p(0,0,13),p(theta,61,13),1.1,"ceramic");
      k.arrow(p(theta,58,39),p(theta,83,39),2.55,"chalk");
    }
    if(k.final)rod(p(theta,74,16),p(theta,84,16),2.35,needle);
    const target=k.final?4:7;
    rod(p(target,78),p(target,94),3.4,"hot");
    const display=k.final?343:360;
    if(k.final)box([343,126,0],93,185,49,"dark");
    else box([360,123,0],115,195,49,"dark");
    const omega=k.final?w?run.omega:null:w;
    // Angle accumulates through a full turn. The angular velocity
    // readout follows the chosen instant during brake replay.
    box([display,k.final?53:40,26],k.final?85:98,23,5,"rubber");
    box([display,k.final?82:64,26],k.final?85:98,23,5,"rubber");
    engrave(k,display,k.final?53:40,30,Number(theta.toFixed(3))+"rad",1.31,k.final&&w&&t<end?"uv":"glow");
    engrave(k,display,k.final?82:64,30,omega==null?"−":Number(omega.toFixed(2))+"rad/s",1.22,"ray");
    if(!k.final&&abs(theta)>=turn){
      k.hoop([181,113,11],46,1.85,"sun");
      if(abs(theta)>=2*turn)k.hoop([181,113,11],39,1.85,"sun");
      k.path(seq(20,u=>p((theta%turn)*u,33,11)),1.6,"ray");
    }
    if(k.final){
      const at=p(a,90);
      disc(k,...at,11,23,"red");rod(p(a,80),p(a,99),3,"brass");
      if(log.length>=4){
        const old=kit.studio.brakeRun(log[2],log[3]);
        k.path(seq(40,t=>p(log[2]+t*old.duration,34,14)),1.9,"uv");
        k.ball(p(log[2],34,15),2.9,"ceramic");
        k.ball(p(old.tip,34,15),3.5,"uv");
      }
      if(w)k.path(seq(32,t=>p(a+duration*t,48,15)),2.1,"laser");
      if(fresh){
        const pad=r=>p(5.65,1.52*r,33);
        if(!w&&log.length<4)k.hoop([181,113,11],1.52*cm,1.1,"brass");
        rod(pad(5),pad(53),2.3,"steel");
        for(let j=10;j<=50;j+=5){
          const [x,y,z]=pad(j);
          rod([x-1.6,y+2.1,z],[x+1.6,y-2.1,z],1.2,j%10?"steel":"chalk");
        }
        disc(k,...pad(cm),7.1,17,"brass");
        k.slide("ブレーキの接触半径",pad(cm),"shoe",[10,50].map(r=>[...pad(r),260+4*r,44]));
        engrave(k,343,105,28,cm+"cm",1.22,"sun");
      }
      disc(k,343,131,27,19,14,"mint");
      k.ball([343,165,25],6,w?"glow":"rubber");
      if(w){
        const slide=t=>[311+64*t/end,191,31];
        rod(slide(0),slide(end),2.7,"chrome");
        for(let j=0;j<=2*end;j++)box([311+32*j/end,198,31],1.3,j%2?8:13,2,"steel");
        box(slide(t),10,15,8,"violet");
        k.slide("指針の再生目盛り",slide(t),"strobe",[0,end].map(q=>[...slide(q),290+166*q/end,211]));
        for(let j=0;j<=4;j++)k.ball(p(a+duration*(2*j/4-(j/4)**2),48,16),2.9,"sun");
      }
      k.slide("ブレーキセンサー",at,fresh?"trigger":"sensor",seq(40,t=>{
        const a=1+4*t;
        return [...p(a,90),156+103*cos(a),119-103*sin(a)];
      }));mark("試運転スイッチ",[343,131,35],fresh?"trial":"spin");
    }else{
      // The pressure rollers are stationary while the disk turns. Positive
      // and negative torque come from the side of the shaft, not a reversal
      // of the upward contact force. A third pedal runs one unloaded beat.
      const arm=q=>[181+12.5*q,113,31],last=log.at(-1)??0;
      rod([72,113,26],[290,113,26],1.8,"steel");
      function roller(side){
        const pos=[181+109*side,113,31],col=side>0?"mint":"hot";
        for(let j=1;j<=6;j++){
          const [x,y,z]=arm(j*side);
          disc(k,x,y,z-3,3.4,5,"dark");
          disc(k,x,y,z,2.3,2,col);
          if(j%2===0){
            // Separate the fixed centimetre scale from the moving rim.
            // The end tabs sit just inside the outer angular ticks.
            const labelX=x-side*(j===6?6:j===4?2:0);
            rod([x,120,z-2],[labelX,128,z-2],1.1,"ceramic");
            box([labelX,135,z-2],18,14,2,"dark");
            engrave(k,labelX,135,z+.3,j*10,1.06,"chalk");
          }
        }
        const [x,y,z]=pos;
        disc(k,x,y,z,11,15,"rubber");
        k.hoop([x,y,z+8],8.4,2,col);
        disc(k,x,y,z+7,4,6,"chrome");
        k.arrow([x+side*4,151,33],[x-side*18,151,33],2.4,col);
        engrave(k,x,86,29,side>0?"+":"−",2.25,col);
        const key=side>0?"rightRoll":"leftRoll";
        const rail=[[...pos,148+side*128,110]];
        for(let j=6;j>0;j--)rail.push([...arm(j*side),148+16*j*side,110]);
        k.slide(side>0?"正のトルク":"逆向きトルク",pos,key,rail);
      }
      roller(1);
      disc(k,332,183,28,15,11,"ceramic");
      engrave(k,332,183,36,"0",1.4,"dark");
      mark("自由回転",[332,183,36],"free");
      roller(-1);
      disc(k,389,183,28,15,12,"brass");
      k.hoop([389,183,35],8,1.5,"dark");
      k.arrow([389,175,36],[381,175,36],1.6,"dark");
      mark("回転軸のリセット",[389,183,36],"again");
      if(last){
        const [x,y]=arm(last),c=last>0?"glow":"laser";
        disc(k,x,y,35,5.4,6,c);
        k.arrow([x,y-6,39],[x,y-46,39],2.7,c);
      }
      // Three equal time intervals. The speed samples use the same
      // physical sign as the pointer and the flat ω(t) graph.
      const p=(j,v)=>[316+j*29,119-4.3*v,31];
      box([360,119,26],98,88,5,"rubber");
      for(let j=0;j<=3;j++)rod(p(j,-9),p(j,9),.8,"steel");
      rod(p(0,0),p(3,0),1.15,"ceramic");
      for(let j=0;j<9;j++)rod(p(j/3,2),p((j+.62)/3,2),1.1,"sun");
      let v=0;
      for(let j=0;j<log.length;j++){
        const n=v+log[j]/2;
        const [x,y]=p(j,v),[X,Y]=p(j+1,n);
        rod([x,y,33],[X,Y,33],1.9,"glow");
        k.ball([X,Y,34],2.65,"glow");v=n;
      }
    }
  });

  solid("vertical-circle",(k,[r,v,f,upper])=>{
    const {rod,box,mark}=k;
    k.view(-8,12,[234,125,0],406);
    k.baseplate(238,222,360,132);
    const R=73*r,x=193,y=112;
    // An offset arm keeps the launch radius legible in front of the stand.
    k.stand(x-96,y,-34,221);rod([x-96,y,-34],[x,y,-34],4,"steel");
    rod([x,y,-34],[x,y,9],5,"chrome");
    disc(k,x,y,2,13,21,"brass");
    k.hoop([x,y,0],R,1.6,"blue");
    for(let j=0;j<24;j++){
      const a=j*PI/12,p=r=>[x+r*sin(a),y+r*cos(a),0];
      rod(p(R),p(R+(j%6?4:8)),1.15,j%6?"steel":"chalk");
    }
    rod([x,y,0],[x,y+R,0],1.6,"ceramic");
    k.ball([x,y+R,0],11,"hot");
    k.arrow([x,y+R,-4],[x+12*v,y+R,-4],2.2,"ray");
    box([x-13,207,25],88,20,9,"dark");
    rod([x-13,213,25],[x-13,222,25],3,"steel");
    engrave(k,x-13,207,31,r+"m",1.55,"chalk");
    const pair=upper!=null,zero=pair?k.prior[0][1]:7;
    const shots=k.final?pair?[v,upper]:[v-.03,v+.03]:[v];
    shots.forEach((V,i)=>{
      const X=k.final?315+44*i:338;
      box([X,140,-14],43,156,43,"slate");
      const base=.5*(V*V/r+9.8),top=abs(base-29.4)<1e-10?0:base-29.4;
      box([X,98,10],40,18,4,"dark");
      engrave(k,X,98,13,Number(V.toFixed(3)),1.05,"chalk");
      if(!k.final||f){
        for(const j of [0,1]){
          const value=j?base:top,approved=j?value<=31:value>=1;
          const color=k.final?approved?"glow":"laser":value>=-1e-8?"mint":"red";
          k.ball([X,113+j*30,9],4,color);
          box([X,126+j*30,9],40,16,4,"dark");
          const digits=value<0?"×":Number(value.toFixed(abs(value-(j?31:1))<.0005?4:3));
          engrave(k,X,126+j*30,13,digits,min(1.02,38/(8*String(digits).length-6)),color==="red"?"laser":"chalk");
        }
        // A taut trajectory can cease at a turning point or when
        // tension first reaches zero. Never depict a negative pull.
        if(top<0){
          const ratio=V*V/(9.8*r);
          const phi=Math.acos(ratio<2?1-ratio/2:(2-ratio)/3),z=6+8*i;
          const p=t=>[x+R*sin(t),y+R*cos(t),z];
          k.path(seq(32,t=>p(phi*t)),1.9,"laser");
          k.ball(p(phi),5,"red");
          rod([x,y,z],p(phi),.95,"haze");
        }
        if(top>=-1e-8){
          if(!i||shots[0]*shots[0]/r<49-1e-8){
            rod([x,y,0],[x,y-R,0],1.1,"haze");
            k.ball([x,y-R,0],8,"haze");
            k.hoop([x,y-R,5],10,1.6,top===0?"sun":"mint");
          }
        }
      }
      const theta=k.final?(V-zero-.2)*8.6:(V-7)*1.31;
      knob(k,X,186,9,12,theta,i?"blue":"brass");
      for(let j=-4;j<=4;j++){
        const a=(k.final?1.72:2.62)*j/4;
        rod([X+15*sin(a),186-15*cos(a),12],[X+19*sin(a),186-19*cos(a),12],1.12,j%2?"steel":"chalk");
      }
      if(pair){
        k.slide(i?"高速ストッパー":"低速ストッパー",[X+11*sin(theta),186-11*cos(theta),21],i?"upper":"lower",
          dial(X,186,21,11,-1.72,1.72,t=>[42+392*t,i?199:164]));
      }
    });
    if(k.final){
      disc(k,338,72,0,11,16,"mint");
      box([338,77,-14],28,17,38,"slate");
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
      // This gauge lies in the radial cross-section, never along the
      // direction of travel. Lift the outside edge to change the bank.
      const t0=q(.5);
      const edge=(a,d=24)=>[X+(r+d*cos(a))*sin(t0),141-d*sin(a),Z+(r+d*cos(a))*cos(t0)];
      if(!k.final){
        k.path(seq(16,t=>edge(rad(5+53*t),38)),1.6,"steel");
        for(let j=10;j<=50;j+=10)rod(edge(rad(j),33),edge(rad(j),41),1.25,"chalk");
        rod(edge(bank,22),edge(bank,38),2.35,i?"hot":"mint");
        k.ball(edge(bank),5.8,i?"hot":"mint");
      }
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
    for(const x of [car-11,car+11]){
      disc(k,x,133,53,5,25,"rubber");
      disc(k,x,133,66,2.6,3,"brass");
    }
    if(!k.final){
      k.arrow([car-16,94,53],[car-16+3*(tested||14),94,53],2,"ray");
      for(let i=0;i<4;i++){
        const X=185+37*i;
        box([X,152,79],36,17,5,"dark");
        engrave(k,X,152,83,12+i,1.29,(tested||14)===12+i?"sun":"chalk");
      }
      k.slide("試走速度",[car,117,62],"pace",[[185,117,62,157,22],[296,117,62,277,22]]);

    }else{
      // Match the planar 60-cell strip including any unpainted gaps.
      let front=0;
      for(let j=0;j<60;j++){
        const on=lanes.length&&lanes[0]!==-1?lanes[j<30?0:1]&(1<<(j%30)):j>=60-b;
        if(on){
          box([167.3+2.6*j,137,70],2.62,2.3,10,"hot");
          if(j<30)front++;
        }
      }
      box([244,156,77],157,29,6,"dark");
      for(let j=0;j<=12;j++)box([166+13*j,145,81],1.5,j%2?4:9,3,j===6?"sun":"steel");
      for(let j=0;j<=1;j++)engrave(k,205+78*j,160,81,(j?b-front:front)+"m",1.54,j?"sun":"glow");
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
      for(let j=0;j<=12;j++)box([114+10*j,74,-53],1.6,j%2?8:15,4,"steel");
      box([pick,68,-54],13,19,17,"brass");
      k.slide("速度設定",[pick,68,-48],"entry",[[114,68,-48,140,43],[234,68,-48,440,43]]);
      mark("試走スイッチ",[car,119,62],"drive");
    }
  });

  solid("rotation-dynamics",(k,[m,r,s=2,d=0,f=0])=>{
    const {rod,box,mark,hoop}=k;
    // A vertical shaft: gravity exerts no torque about the measured axis.
    const scope=k.phase===1&&r!=null;
    if(scope)k.view(6,47,[279,147,0],395);
    else k.view(7,49,[227,148,0],k.final?415:335);
    const cx=k.final?174:236;
    k.baseplate(scope?279:k.final?230:cx,216,k.final?377:scope?351:286,172);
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
    rod([cx,93,0],[cx,89,0],10,"brass");
    // A fixed optical index on the casing and fiducials on the wheel
    // make the frame of reference clear even before the motor is on.
    box([cx,157,75],28,25,16,"slate");
    box([cx,143,75],8,4,9,"red");
    rod([cx,169,75],[cx,215,75],4,"steel");
    if(k.final){
      const u=m&1?-1:1,v=-u*cos(rad(d)),w=sin(rad(d));
      const X=cx+36*u*r,x=cx+36*v*s,z=36*w*s;
      for(let j=1;j<=5;j++)hoop([cx,116,0],j*18,.9,"steel",[0,1,0]);
      for(let i=-6;i<=6;i++){
        const a=rad(15*i),at=h=>[cx-u*h*cos(a),115,h*sin(a)];
        rod(at(i%3?94:91),at(99),i%3?1:1.5,i===d/15?"mint":"steel");
      }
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
      for(let j=0;j<=7;j++){
        const angle=j*4.5/7-2.25;
        rod([pin+20*sin(angle),100,-29-20*cos(angle)],[pin+25*sin(angle),100,-29-25*cos(angle)],1.2,"slate");
      }
      if(f){
        rod([pin,99,-29],[pin+21*sin(theta),99,-29-21*cos(theta)],1.75,"red");
        rod([pin,100,-29],[pin,97,-29],3.8,"steel");
      }
      rod([pin,105,23],[pin,96,23],12,f?"glow":"hot");
      box([pin,119,56],56,19,4,"rubber");
      engrave(k,pin,119,59,f?(18/I).toFixed(2):"−",1.5,"ray");
      mark("2 秒間通電",[pin,96,23],"spin");
      k.arrow([cx,76,0],[cx+11*(2*u*r+v*s),76,11*w*s],1.9,"laser");
      return;
    }
    // Two socket races share the same datum. A short and a long
    // sleeve each hold one identical mass, never different weights.
    for(let i=0;i<8;i++){
      const a=turn*i/8,at=(r,y)=>[cx+r*cos(a),y,r*sin(a)];
      k.beam(at(13,115),at(95,115),3,i%2?7:12,i%2?"slate":"steel");
      if(i%2){
        rod(at(93,115),at(93,111),5,"chrome");
        rod(at(93,111),at(93,110),2.7,"rubber");
      }
    }
    for(const R of [39,78])hoop([cx,113,0],R,1.6,"brass",[0,1,0]);
    hoop([cx,113,0],19,3,"chrome",[0,1,0]);
    let X=0,Y=0,I=1;
    const holes=[[-2,0],[-1,0],[1,0],[2,0],[0,2],[0,-2]];
    for(const [i,[u,v]] of holes.entries()){
      const x=cx+39*u,z=39*v,on=m&1<<i;
      rod([x,116,z],[x,111,z],14,"slate");
      rod([x,111,z],[x,110,z],10,"rubber");
      hoop([x,110,z],12,2.2,on?"glow":"chrome",[0,1,0]);
      if(!on)rod([x,110,z],[x,109,z],3.5,"brass");
      if(on){
        X+=u;Y+=v;I+=u*u+v*v;
        rod([x,115,z],[x,96,z],11,"brass");rod([x,96,z],[x,92,z],6,"chrome");
        box([x,91,z],8,1,1.6,"dark");
      }
      const names=["左の外穴","左の内穴","右の内穴","右の外穴","下端の穴","上端の穴"];
      mark(names[i],[x,on?92:109,z],scope?"peg"+i:["outerL","innerL","innerR","outerR","base","top"][i]);
    }
    k.arrow([cx,86,0],[cx+14*X,86,14*Y],1.9,"laser");
    if(scope){
      const {x,y,fx}=kit.studio.bearingAt(X,Y,I,r);
      const p=(d,R=43,h=103)=>[396+R*cos(rad(d)),h,-R*sin(rad(d))];
      rod([396,216,0],[396,119,0],10,"slate");
      rod([396,118,0],[396,106,0],48,"dark");
      for(let j=0;j<24;j++)rod(p(j*15,j%3?39:36),p(j*15),j%3?.8:1.4,"chalk");
      rod(p(0,31),p(180,31),1.5,"ray");rod(p(90,31),p(270,31),1.2,"steel");
      k.arrow([396,99,0],[396+8*x,99,8*y],1.8,"laser");
      k.ball(p(r),5.7,"brass");
      box([396,118,49],72,23,8,"dark");
      engrave(k,396,118,54,Number(fx.toFixed(2))+"N",1.4,abs(fx)<1e-8?"glow":"ray");
      k.slide("軸受のストロボ位相",p(r),"phase",seq(48,t=>[...p(360*t),372+55*cos(turn*t),123-55*sin(turn*t)]));
    }
  });

  solid("cavendish-balance",(k,[d,mask,v,w=9,D=1.5])=>{
    const {box,rod,mark}=k;
    k.view(13,21,[237,128,0],404);
    k.baseplate(236,210,354,202);
    // Torsion angle is optically amplified on the scale, never inferred
    // from the apparent separation of the source masses in perspective.
    for(const x of [92,380])k.stand(x,34,-48,209);
    rod([92,34,-48],[380,34,-48],4,"steel");
    rod([236,34,-48],[236,34,0],5,"chrome");
    rod([236,34,0],[236,133,0],.84,"copper");
    const theta=d*7e-6;
    box([236,107,0],24,26,4.2,"chrome",0,-theta);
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
    // The reflected beam turns by twice the mirror angle. Its displacement
    // at the pickup is microscopic. Only the calibrated ruler below the
    // pickup is magnified, with a fixed +2 µrad instrument offset.
    // The carriage moves along the nominal reflected beam.
    const pick=L=>[236-40*L*Math.tan(2*theta),107+22*L/(1.5*cos(2*theta)),40*L];
    const receiver=pick(D);
    const point=[236+11*(2+d*7),185,85];
    const emitter=[236,85,60];
    k.path([emitter,[236,107,0],receiver],1.15,"laser");
    for(const x of [92,380]){
      rod([x,34,-48],[x,34,60],2.8,"steel");
      rod([x,34,60],[236,34,60],2.8,"steel");
    }
    // Aim the barrel and its narrow aperture along the incident ray.
    rod([236,34,60],[236,78.4,78],3,"chrome");
    rod([236,75.83,85],[236,84.27,62],7.4,"dark");
    rod([236,84.27,62],emitter,5.4,"chrome");
    k.ball(emitter,2.7,"laser");
    const sled=L=>[204,pick(L)[1]+5,40*L];
    rod(sled(.8),sled(2.6),2.4,"steel");
    for(const a of [1,1.5,2,2.5])k.ball(sled(a),3.4,"chalk");
    for(const L of [1,2.5]){
      const [x,y,z]=sled(L);
      rod([x,y,z],[x,206,z],2,"steel");
    }
    box([225,receiver[1]+5,receiver[2]],51,10,13,"dark");
    // The light stops at the detector. Its electrical pickup feeds
    // a magnified angular readout rather than a continuation of the ray.
    k.hoop(receiver,6.6,1.5,"brass",[0,1,0]);
    k.ball(receiver,3.2,"laser");
    k.path([[217,receiver[1]+9,receiver[2]],[217,168,receiver[2]],[217,181,76],[217,191,76]],2.35,"copper");
    const handle=L=>[204,sled(L)[1]-19,40*L];
    rod(sled(D),handle(D),2.3,"steel");
    k.ball(handle(D),6.3,"brass");
    box([236,198,85],279,23,19,"dark");
    for(let j=-12;j<=12;j++){
      const x=236+11*j;
      box([x,190,95],j%4?1.4:2,j%4?5:10,2,"chalk");
      if(!(j%4))engrave(k,x,202,96,j>0?"+"+j:j,1.04,"chalk");
    }
    rod([point[0],182,80],[point[0],182,97],2,"laser");
    k.ball(point,4.6,"laser");
    for(const [i,value] of [9,-5].entries())if(mask&1<<i){
      const x=236+11*value,m=i?"blue":"glow";
      k.ball([x,184,85],3.6,m);
      box([x,191,97],6,8,3,m);
    }
    if(k.final&&k.prior.length){
      const x=236+11*v,r=w*11/(2*D);
      k.slide("反射光の受光器",handle(D),"baseline",[1,2.5].map(q=>[...handle(q),130,55+30*q]));
      for(const a of [9,-5]){
        const through=abs(a-v)*2*D<=w;
        k.hoop([236+11*a,184,99],5.3,1.4,through?"glow":"laser");
      }
      const rise=v=>[404,187-3.4*v,75];
      rod(rise(3),rise(36),2.4,"steel");box(rise(w),16,8,12,"violet");
      box([401,132,71],15,126,4,"dark");
      for(let j=1;j<=12;j++)box([398,187-10.2*j,75],8,1.5,4,"ceramic");
      box([401,197,75],27,18,6,"dark");
      engrave(k,401,197,80,w,1.4,"uv");
      k.slide("スリット半幅の調節器",rise(w),"slot",[3,36].map(t=>[...rise(t),452,170-4*t]));
      rod([max(30,x-r),168,98],[min(430,x+r),168,98],1.4,"chrome");
      rod([x,168,98],[x,188,98],1.6,"brass");
      for(const j of [-1,1]){
        const X=clip(x+j*r,30,430),c=j>0?"mint":"blue";
        if(X===x+j*r){
          rod([X,168,98],[X,180,98],1.2,c);
          k.hoop([X,186,98],6,1.5,c);
        }else k.arrow([X-11*j,168,98],[X,168,98],1.7,c);
      }
    }
    box([236+11*v,183,92],5,13,7,"hot");
    k.prism([[231+11*v,177],[241+11*v,177],[236+11*v,184]],96,3,"hot");
    mark("引力を及ぼす大球",[325,133,54*d],"flip");
    mark("ねじりばかりの鏡",[236,107,0]);
    // Keep the record switch clear of the movable source masses.
    const record=[point[0],34,73];
    box([point[0],34,60],23,20,14,"dark");
    disc(k,...record,7,12,mask&(d>0?1:2)?"glow":"mint");
    mark("光点の読み",record,k.final?undefined:"log");
    k.slide("微小角カーソル",[236+11*v,183,92],k.final?"tare":"zero",[[104,183,92,78,188],[368,183,92,402,188]]);
  });

  solid("kepler-orbits",(k,[p,q,deg=90,pen])=>{
    const {rod,ball,mark}=k;
    const a=(p+q)/2,b=sqrt(p*q),sun=k.final?240+19*(p-4):173;
    const center=sun+19*(q-p)/2;
    // An orthonormal drawing plane. The two focus-to-pencil lengths
    // add to 2a for every orientation, including the tilted view.
    const h=sqrt(19*19-9*9),c=(q-p)/2;
    const above=(P,d)=>[P[0],P[1]-h*d/19,P[2]+9*d/19];
    const point=t=>[center-19*a*cos(t),123+9*b*sin(t),h*b*sin(t)];
    // The cross rule follows the centre. Each long tick is one AU,
    // and the two blue calipers show the current semi-minor axis.
    // Its full scale stays in view while the pencil or a tack moves.
    const ruler=t=>above([center,123+9*t,h*t],-4);
    // Park the sliding rule a half-division outside the two calipers
    // for the atlas. In the live view it spans the full drawing stroke.
    const last=k.atlas?Math.ceil(2*b+1)/2:k.final?4.5:5;
    k.box(ruler(0),6,2,2*last*19+5,"slate",0,0,Math.asin(9/19));
    for(let j=-last*2;j<=last*2;j++)if(j){
      const [x,y,z]=above(ruler(j/2),1.2),w=j%2?1.6:3.6;
      rod([x-w,y,z],[x+w,y,z],j%2?.56:.8,j%2?"steel":"chalk");
    }
    for(const d of [-1,1]){
      const [x,y,z]=above(ruler(d*b),1.8);
      rod([x-6,y,z],[x+6,y,z],1.38,"blue");
    }
    // A string stroke keeps c fixed. Moving the other tack instead
    // preserves a. Frame both possible extents from the current state.
    const lo=min(c-4.5,.5-a),hi=max(c+4.5,a+min(3,Math.floor(2*(a-1))/2));
    const x0=k.final?240:deg===-1?220.5:173+9.5*(lo+hi);
    k.view(-8,52,[x0,122,0],k.final?205:deg===-1?267:19*(hi-lo)+35);
    k.path(seq(120,t=>point(turn*t)),1.25,"blue");
    const exposures=[];
    for(let j=0;j<24;j++){
      const mean=j*turn/24,e=(q-p)/(p+q);
      let E=mean;
      for(let i=0;i<8;i++)E-=(E-e*sin(E)-mean)/(1-e*cos(E));
      exposures.push(E);
      if(j%12){
        rod(above(point(E),-1.4),above(point(E),.4),2.9,"dark");
        rod(above(point(E),-1.2),above(point(E),1.2),2,"chalk");
      }
      if(j===6)mark("等時間間隔の点",point(E));
    }
    const origin=[sun,123,0],near=point(0),far=point(PI);
    ball(origin,8.6,"sun");k.hoop(origin,10,1,"hot",[0,h,-9]);
    rod(near,far,1,"steel");
    for(let n=Math.ceil(-p);n<=q;n++){
      const x=sun+19*n;
      rod([x,120.3,-.3*h],[x,125.7,.3*h],1.1,"steel");
    }
    for(const [i,P] of [near,far].entries()){
      ball(P,6,i?"mint":"ceramic");
      if(k.final){
        const v=i?-29*sqrt(p/q):29*sqrt(q/p);
        k.arrow(P,[P[0],123+9*v/19,h*v/19],1.8,i?"glow":"hot");
      }else k.slide(i?"遠日点":"近日点",P,i?"apo":"peri",
        (i?[3.5,8]:[-3,-1]).map(v=>[173+19*v,123,0,156+22*v,120]));
    }
    if(k.final){
      for(const [start,span,c] of [[0,PI/2,"hot"],[PI,rad(deg),"mint"]]){
        const end=point(start+span);
        k.path(seq(40,t=>point(start+t*span)),1.25,c);
        // Every spoke points to a recorded equal-time dot. Dividing
        // eccentric anomaly into equal angles would give unequal areas.
        for(const [j,E] of exposures.entries())if(E>start+1e-8&&E<start+span-1e-8){
          rod(origin,point(E),j%12===1?1.25:.74,c);
        }
        rod(origin,end,1.45,c);ball(end,4,c);
      }
      mark("近日点側の終点",point(PI/2));
      k.slide("太陽の焦点",origin,"focus",[[183,123,0,157,120],[240,123,0,232,120]]);
      if(pen!=null&&pen<deg)k.hoop(point(PI+rad(pen)),5,1.5,"chalk",[0,h,-9]);
      k.hoop(far,8.5,1.55,"mint",[0,h,-9]);
      k.slide("遠日シャッター",far,"shutter",seq(48,t=>{
        const angle=rad(144*t);
        return [...point(PI+angle),232+100*cos(angle),120-25*b*sin(angle)];
      }));
      const [p0,q0]=k.prior[0];
      if(p!==p0){
        const old=sqrt(p0*q0);
        k.path(seq(64,t=>[240-76*cos(turn*t),123+9*old*sin(turn*t),h*old*sin(turn*t)]),.8,"haze");
        k.ball([240+19*(p0-4),123,0],3,"chalk");
      }
    }else{
      mark("太陽の焦点",origin);
      if(k.tools.has("string")){
        const other=[173+38*c,123,0],tip=point(PI+rad(pen??90));
        rod(origin,tip,1.4,"brass");rod(tip,other,1.4,"mint");
        rod(above(other,-4),above(other,9),2.8,"chrome");
        ball(above(other,8),5,"violet");
        // The writing point stays on the ellipse; the barrel projects
        // above the board without changing the length of either string.
        rod(tip,above(tip,12),1,"dark",4.6);
        rod(above(tip,12),above(tip,40),4.6,"brass");
        rod(above(tip,40),above(tip,45),4.8,"hot");
        ball(tip,3,"sun");
        k.slide("第 2 焦点のピン",above(other,8),"tack",[.5,min(3,Math.floor(2*(a-1))/2)].map(v=>[...above([173+38*v,123,0],8),156+44*v,120]));
        k.pad("楕円の糸を張る",tip,"string",plane(
          (u,v)=>[center+19*(7*u-3.5),123-40.5*(1-v),-h*4.5*(1-v)],
          (u,v)=>[156+22*(c+7*u-3.5),120-99*(1-v)]));

      }
    }
  });

  solid("satellite-orbit",(k,[p,q,coast])=>{
    const {box,rod,mark}=k;
    const {start:r,far:R,a,opposite}=kit.studio.mechanics.flight(k,p,q);
    k.view(-7,29,[224,124,0],k.final&&coast?378:361);
    const O=[224,123,0],P=(x,y)=>[224+x*.006,123-y*.0048,-y*.0036],normal=[0,-3,4];
    const earth=6371*.006;
    k.ball(O,earth,"blue");
    k.hoop(O,earth+.12,.68,"ray",[0,1,0]);
    for(let i=0;i<4;i++)k.hoop(O,earth,.45,"steel",[cos(i*PI/4),0,sin(i*PI/4)]);
    for(const j of [-1,1])k.hoop([224,123+j*earth/2,0],earth*sqrt(3)/2,.48,"steel",[0,1,0]);
    k.hoop(O,r*.006,1.3,"blue",normal);k.hoop(O,k.final?84:72.6,1.4,"steel",normal);
    k.path(seq(110,t=>P((R-r)/2+a*cos(turn*t),sqrt(R*r)*sin(turn*t))),1.2,"hot");
    if(coast){
      k.path(seq(112,t=>P((R-opposite)/2+(R+opposite)/2*cos(turn*t),sqrt(R*opposite)*sin(turn*t))),1.5,"mint");
      k.ball(P(-opposite,0),3.4,"glow");
    }
    const at=P(coast?R:-r,0),sign=coast?1:-1;
    // Keep the payload above Earth's surface at the 7000 km burn.
    // Solar arrays open on its outboard side, clear of the velocity
    // handle and the narrow gap between the two circular tracks.
    box(at,6,12,11,"brass");
    rod([at[0],123,0],[at[0]+10*sign,123,0],1.45,"steel");
    for(const s of [-1,1]){
      const x=at[0]+sign*11,y=123+s*6;
      box([x,y,0],13,10,2.6,"blue");
      for(const d of [-4,0,4])box([x+d,y,1.5],.65,10,1,"ceramic");
    }
    const factor=k.final?174:50;
    const thrust=(far,v)=>{
      const length=factor*v*(far?-1:1);
      return P(far?R:-r,length/.006);
    };
    const steps=far=>(k.final?[.1,.4]:[.6,1.2]).map((v,i)=>[...thrust(far,v),248+180*i,far?175:85]);
    k.arrow(P(-r,0),thrust(false,p),coast?1.7:2.4,coast?"steel":"sun");
    if(coast)k.arrow(P(R,0),thrust(true,q),2.4,"glow");
    k.hoop(thrust(false,p),4.5,1.55,"sun",normal);
    if(coast)k.hoop(thrust(true,q),4.5,1.55,"glow",normal);
    else k.hoop(P(R,0),4.7,1.35,"hot",normal);
    k.slide("近地点の噴射",thrust(false,p),"kick",steps(false));
    if(coast)k.slide("遠地点の噴射",thrust(true,q),"round",steps(true));
    else mark("予定遠地点",P(R,0));
    mark("人工衛星",[at[0]+sign*14,123-6*sign,1],coast?undefined:"coast");
    // One pixel can span hundreds of kilometres at catalog size.
    // A pair of radial readouts preserves which side moved and by
    // how much. No second radius is shown until the coast.
    const bottom=max(190,139+.0048*sqrt(R*max(r,coast?opposite:0)));
    for(const [i,radius]of [coast?opposite:null,R].entries()){
      const X=224+(i?45:-45);
      box([X,bottom,64],86,21,7,"dark");
      const c=i?"sun":"glow";
      const label=radius==null?"−":Number(radius.toFixed(1))+"km";
      engrave(k,X,bottom,69,label,label.length>8?1.24:1.41,radius==null?"steel":c);
    }
    if(k.final&&coast){
      const at=u=>[136+176*u,bottom+21,70];
      const mid=p/(p+q);
      box(at(.5),179,15,8,"slate");
      box([136+88*mid,bottom+19,75],176*mid,4,4,"hot");
      box([224+88*mid,bottom+19,75],176*(1-mid),4,4,"glow");
      rod(at(0),at(1),1.5,"steel");
      box(at(mid),8,17,16,"brass");
      const units=round(200*(p+q)),limits=[max(20,units-80)/units,min(80,units-20)/units];
      for(const u of limits)box(at(u),2.5,12,13,"ceramic");
      if(k.tools.has("splitBurn"))k.slide("加速配分器",at(mid),"splitBurn",
        limits.map(u=>[...at(u),224+220*u,121]));
    }
  });

  solid("conical-pendulum",(k,[l,w,d=0,before,rate])=>{
    const {box,rod,mark}=k;
    const H=min(l,9.8/w**2),r=sqrt(max(0,l*l-H*H)),y=48+86*d,Y=y+86*H;
    const anchor=[240,y,0],seat=[240+86*r,Y,0];
    k.view(-16,21,[237,126,0],393);
    k.baseplate(236,217,346,222);
    for(const x of [95,385]){
      k.stand(x,6,-24,216);
      rod([x,70,-24],[x+(x===95?42:-42),6,-24],3,"slate");
    }
    rod([95,6,-24],[385,6,-24],5,"steel");rod([240,6,-24],[240,6,0],5,"steel");
    rod([240,6,0],anchor,5,"chrome");
    rod([240,y-17,0],anchor,16,"dark");
    rod([240,y-6,0],anchor,24,"brass");rod(anchor,[240,y+5,0],8,"brass");
    const spin=t=>[240+37*cos(t),y-9,37*sin(t)];
    k.path(seq(24,t=>spin(.5+3.2*t)),1.75,"ray");k.arrow(spin(3.7),spin(4.03),2,"ray");
    // Two separate references: the vertical scale is fixed to the
    // frame, the radial scale to the floor under the motor axis.
    box([112,102,-24],19,150,10,"dark");
    for(let j=-2;j<=14;j++){
      const Y=48+8.6*j;
      box([115,Y,-18],j%2?6:13,1.35,2,j===8?"sun":"steel");
    }
    box([122,y,-20],19,4,10,"violet");
    box([127,Y,-21],17,4,10,"mint");
    for(let j=0;j<7;j++){
      rod([130+15*j,Y,-20],[138+15*j,Y,-20],.92,"mint");
      rod([240,Y+(216-Y)*j/7,0],[240,Y+(216-Y)*(j+.5)/7,0],1,"haze");
    }
    if(r){
      rod([240,Y,0],seat,1.36,"mint");
      for(let j=0;j<6;j++)rod([seat[0],Y+(216-Y)*j/6,0],[seat[0],Y+(216-Y)*(j+.5)/6,0],1.12,"mint");
    }
    k.hoop([240,215,0],51.6,1.2,"brass",[0,1,0]);
    rod([240,214,0],[354,214,0],1.35,"chrome");
    for(let j=0;j<14;j++)box([240+8.6*j,214,0],1.6,2,j%2?7:14,"chalk");
    rod([seat[0],214,0],[seat[0],212,0],4.6,"mint");
    box([236,205,99],213,23,13,"dark");
    engrave(k,180,205,107,w+"rad/s",1.52,"ray");
    engrave(k,291,205,107,l+"m",1.52,"chalk");
    if(k.final){
      const [last,,,shot]=k.prior[0]??[];
      for(const R of shot?[last,shot].map(L=>sqrt(max(0,L*L-.64))):[sqrt(.8)]){
        k.hoop([240,48+86*.8,0],86*R,1.1,"haze",[0,1,0]);
      }
    }else if(before){
      const H=min(before,9.8/rate**2),R0=sqrt(max(0,before*before-H*H)),image=[240+86*R0,48+86*H,0];
      if(R0)k.hoop([240,image[1],0],86*R0,1.5,"haze",[0,1,0]);
      if(hypot(image[0]-seat[0],image[1]-Y)>1e-6){
        rod(anchor,image,1.2,"haze");box(image,26,7,27,"haze");
      }
      box([113,image[1],-11],21,3,6,"chalk");
    }
    // The fixed target is distinct from the chair's continuous path.
    // A suspended chair below the critical speed has no circular path.
    const gate=t=>[240+51.6*cos(t),48+86*.8,51.6*sin(t)];
    for(let j=0;j<24;j++)rod(gate(turn*(j-.35)/24),gate(turn*(j+.35)/24),1.94,"brass");
    if(r>0)k.hoop([240,Y,0],86*r,1.6,"ray",[0,1,0]);
    rod(anchor,seat,1.85,"chalk");
    box(seat,26,7,27,"mint");box([seat[0]+10,Y-8,0],6,19,27,"mint");
    for(const z of [-12,12])box([seat[0],Y-5,z],23,10,3,"slate");
    k.ball([seat[0]-3,Y-9,0],6,"brass");
    // Motor setting is independent of whether the cable has swung out.
    for(let j=0;j<6;j++)box([227.5+5*j,y-12,16],3.8,7,2,w===2.5+.5*j?"glow":"slate");
    if(k.final){
      rod(anchor,[240,y,31],2.8,"steel");disc(k,240,y,33,6,8,"violet");
      k.slide("支点",[240,y,37],"anchor",[-.18,.35].map(d=>[240,48+86*d,37,172,44+140*d]));
    }
    else{
      const at=t=>[240+37*sin(t),y-9,-37*cos(t)],p=at((w-3.75)*1.8);
      rod([240,y-9,0],p,2.5,"brass");k.ball(p,5,"hot");
      k.path(seq(40,t=>at(-2.25+4.5*t)),1.6,"chrome");
      k.slide("支点",p,"spin",seq(50,j=>{
        const a=-2.25+4.5*j;
        return [...at(a),390+43*sin(a),84-43*cos(a)];
      }));
    }
    const heights=k.final?seq(50,u=>.7+.5*u):seq(35,u=>.6+.7*u);
    k.slide("つり椅子",seat,k.final?"seat":"swing",heights.map(L=>{
      const drop=min(L,9.8/w**2),x=240+86*sqrt(max(0,L*L-drop*drop));
      return [x,y+86*drop,0,172+(k.final?140:120)*(x-240)/86,44+(k.final?140:120)*(d+drop)];
    }));
    mark("目標の輪",[240-51.6,48+86*.8,0],k.final?undefined:"photo");
    if(k.atlas)k.atlas(["支点",anchor],1,2);
  });
})(window.ProbeLab);
