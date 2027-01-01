/* Rotatable instruments for the transfer experiments. Parts and measurements
   are evaluated from the same settings and replay position as the chart. */
(function(kit){
  "use strict";
  const {solid}=kit.spatial;
  const {sin,cos,PI:pi,sqrt,abs,min,max}=Math,rad=n=>pi*n/180;
  const both=[-1,1],clamp=(n,a=0,b=1)=>max(a,min(n,b));
  const points=(n,f)=>Array.from({length:n+1},(_,i)=>f(i/n));
  const stops=(n,f)=>Array.from({length:n},(_,i)=>[...f(i),i,0]);
  const along=(a,b,f)=>a.map((v,i)=>v+(b[i]-v)*f);
  function pedestal(k,x,y,z,r=13,bottom=209){
    k.rod([x,bottom,z],[x,bottom-6,z],r,"dark",r*.82);
    k.rod([x,bottom-6,z],[x,y,z],3.1,"chrome");
    k.rod([x,y,z],[x,y+7,z],5,"brass");
  }
  function dial(k,x,y,z,r,f,c="sun"){
    k.rod([x,y,z-7],[x,y,z],r,"slate");
    k.rod([x,y,z],[x,y,z+2],r-1,"dark");
    k.hoop([x,y,z+2],r-1,1.7,"chrome");
    const at=(a,d)=>[x-d*cos(pi*a),y-d*sin(pi*a),z+3];
    for(let j=0;j<=6;j++)k.rod(at(j/6,r-4),at(j/6,r-(j%3?7:10)),.9,"chalk");
    if(f!=null)k.rod(at(f,0),at(f,r-6),1.45,c);
    k.ball(at(0,0),3,"brass");
  }

  solid("field-coupled-oscillators",(k,{v,q:[u,w],sent,t})=>{
    const omega=v===1?5:3,T=v===2?1.5*pi:pi/2,time=sent?T*t:0;
    const position=(a,i)=>((u+w)*sin(a)+(i?-1:1)*(u-w)*sin(a*omega)/omega)/2;
    const wheels=[0,1].map(i=>130+i*220+7.5*position(time,i));
    k.view(13,18,[240,120,-1],482);
    k.baseplate(240,149,466,133,-10);
    for(const z of [-19,19]){
      k.rod([23,133,z],[457,133,z],4.5,"chrome");
      for(const x of [25,455])k.box([x,137,z],12,23,17,"slate");
    }
    for(const i of [0,1]){
      const edge=i?455:25,x=wheels[i],z=130+220*i,c=i?"hot":"blue",speed=i?w:u;
      k.box([edge,110,0],12,74,26,"slate");
      k.rod([edge,100,-13],[edge,100,14],6,"brass");
      k.box([x,101,0],42,21,49,c);
      for(const j of both){
        const n=x+j*13;
        k.rod([n,119,-21],[n,119,21],3,"steel");
        for(const s of both){
          k.rod([n,119,15*s],[n,119,24*s],9.5,"rubber");
          k.rod([n,119,24*s],[n,119,25*s],5.5,"chrome");
        }
      }
      const handle=a=>[z+10*a,36,-36];
      k.box([z,36,-45],184,31,13,"dark");
      k.rod(handle(-8),handle(8),2,"steel");
      k.rod([edge,144,-36],[edge,36,-36],3,"chrome");
      k.rod([edge,36,-36],handle(i?8:-8),3,"chrome");
      k.arrow(handle(0),handle(speed),2.4,c);
      k.box(handle(speed),11,22,16,c);
      k.slide(i?"右車の初速度":"左車の初速度",handle(speed),"a"+i,stops(17,j=>handle(j-8)));
      if(sent){
        const velocity=((u+w)*cos(time)+(i?-1:1)*(u-w)*cos(omega*time))/2;
        k.arrow([x,77,0],[x+5.5*velocity,77,0],2.05,c);
      }
    }
    k.coil([31,100,0],[wheels[0]-21,100,0],7,5,1.6,"steel");
    k.coil([wheels[0]+21,100,0],[wheels[1]-21,100,0],11,9,2.1,"mint");
    k.coil([wheels[1]+21,100,0],[449,100,0],7,5,1.6,"steel");
    k.box([240,187,47],439,70,18,"dark");
    k.rod([36,187,58],[444,187,58],.95,"steel");
    for(const x of [62,417])k.box([x,187,-41],36,70,16,"slate");
    if(!sent){
      // 兩條獨立的發射導軌對應平面圖中的單車把手，前面板合成同相與反相分量。
      for(const [center,n,d] of [[130,(u+w)/2,1],[350,(u-w)/2,-1]]){
        k.rod([center,160,57],[center,213,57],1,"chalk");
        for(const [h,s,c] of [[172,n,"ray"],[202,n*d,"sun"]]){
          k.rod([center-80,h,57],[center+80,h,57],1.1,"slate");
          k.arrow([center,h,60],[center+10*s,h,60],1.7,c);
          k.ball([center+10*s,h,60],4,c);
        }
        k.rod([center+10*n,177,60],[center+10*n*d,197,60],1.8,"mint");
        const lo=-8-min(u,d*w),hi=8-max(u,d*w);
        if(lo<hi){
          const pin=j=>[center+10*(n+j),172,60];
          const track=Array.from({length:hi-lo+1},(_,i)=>{
            const j=lo+i;
            return [...pin(j),u+8+j,w+8+d*j];
          });
          k.slide(d===1?"同相モードの発車台":"逆相モードの発車台",pin(0),"a0",track,{second:1});
        }
      }
    }else{
      for(const i of [0,1]){
        const at=a=>[36+408*a*t,187-3.35*position(time*a,i),61+3*i],c=i?"sun":"ray";
        k.path(points(106,at),1.6,c);k.ball(at(1),3.8,c);
      }
    }
  });

  solid("field-buoyancy",(k,{v,q:[air,b],sent,t})=>{
    const [h,z,m,body]=[[10,0,5,3],[20,10,7,4],[10,30,4,2]][v];
    const piston=n=>[74,190-8*n,0],weight=n=>[167+41*n,198,66];
    k.view(14,17,[243,119,1],465);
    k.baseplate(240,218,459,169);
    k.rod([74,217,0],[74,193,0],37,"slate");
    k.rod([74,192,0],piston(air),23.5,"haze");
    k.rod([74,193,0],[74,35,0],26,"glass");
    k.rod(piston(air),[74,piston(air)[1]+9,0],24,"blue");
    k.rod(piston(air),[74,21,0],4.5,"chrome");
    k.rod([74,24,0],[74,16,0],22,"slate");
    for(let j=3;j<=18;j++)k.box([60,piston(j)[1],23],j%3?8:13,1.6,1.6,"steel");
    k.slide("空気量ピストン",piston(air),"a0",stops(16,j=>piston(3+j)));
    for(const [i,limit]of [h,z].entries()){
      const x=191+i*161,c=i?"hot":"mint",depth=limit*(sent?t:1),lit=i?"sun":"glow";
      const volume=air/(1+depth/10),radius=13*Math.cbrt(volume),net=10*(body+volume-m-b);
      k.box([x+13,206,-10],143,22,114,"slate");
      k.box([x+13,116,-10],133,157,106,"glass");
      k.box([x+13,112,-10],137,166,110,"glass");
      k.box([x+13,28,-10],145,8,116,"slate");
      k.rod([x+13,24,-10],[x+13,18,-10],12,c);
      k.ball([x,85,-8],radius,c);
      k.hoop([x,85,-8],radius,1.35,"steel",[0,1,0]);
      for(const s of both)k.rod([x+s*.78*radius,85+.61*radius,-8],[x+26*s,136,-8],1.75,"chrome");
      k.box([x,149,-8],70,26,54,"steel");
      k.box([x,149,20],67,19,3,"dark");
      for(let j=0;j<b;j++)k.box([x-27.5+11*j,149,23],8,14,4,"brass");
      k.rod([x+54,116,33],[x+73,116,33],1.6,"chalk");
      if(sent){
        k.arrow([x+63,116,33],[x+63,116-.4*net,33],2,lit);
        if(abs(net)<1e-7)k.ball([x+63,116,33],3.7,lit);
        k.box([x-45,116+depth*1.2,42],6,depth*2.4,3,c);
      }
    }
    k.box([290,206,66],288,19,31,"dark");
    k.rod(weight(0),weight(6),2.35,"chrome");
    for(let j=1;j<=6;j++)k.box(weight(j),25,11,18,j<=b?"brass":"slate");
    k.box(weight(b),8,19,26,"hot");
    k.slide("おもりの装填",weight(b),"a1",stops(7,weight));
  });

  solid("field-phase-change",(k,{v,q:[m,n],sent,t})=>{
    const [a,b]=[[120,80],[100,160],[80,120]][v],t1=m*a/40,t2=m+n,t3=n*b/40,sum=t1+t2+t3;
    const elapsed=sent?sum*t:0,durations=[min(t1,elapsed),clamp(elapsed-t1,0,t2),clamp(elapsed-t1-t2,0,t3)];
    const X=u=>240+196*u/(200+2.5*(a+b));
    k.view(17,15,[241,118,1],451);
    k.baseplate(240,219,451,139);
    k.box([111,199,0],171,36,85,"slate");
    k.rod([111,181,3],[111,28,3],5,"copper");
    k.path([[111,195,3],[111,195,47],[209,195,47],[209,132,47],[209,132,3],[111,132,3]],3.4,"copper");
    for(const [i,grams]of [m,n].entries()){
      const x=69+84*i,color=i?"blue":"hot",count=grams/10;
      const frozen=count*(i?durations[2]/t3:durations[0]/t1),handle=g=>[x,175-14.5*g/10,36];
      k.box([x,105,0],72,153,68,"glass");
      k.rod([x,182,-30],[x,22,-30],4.5,"chrome");
      k.box([x,182,0],73,8,72,"dark");
      for(let j=0;j<10;j++){
        const y=172-j*14.5,f=clamp(frozen-j);
        k.box([x,y,1],60,12,55,j<count?color:"glass");
        if(f>0)k.box([x-29+29*f,y,29.5],58*f,10,3,"ceramic");
        if(j%2===0)k.box([x-25,y,35],j%5?7:14,1.25,1.5,"steel");
      }
      k.box([x,handle(grams)[1]-2,1],64,5,68,"slate");
      k.box(handle(grams),29,11,14,color);
    }
    k.box([338,121,-6],225,184,42,"slate");
    k.box([338,108,16],206,129,6,"dark");
    const position=[X(elapsed),68+82*durations[1]/t2,26];
    for(const y of [68,150])k.rod([240,y,20],[436,y,20],1,"steel");
    k.path([[240,68,21],[X(t1),68,21],[X(t1+t2),150,21],[X(sum),150,21]],1.4,"steel");
    const edge=(i,g)=>[X(i?t1+m+g+g*b/40:g*a/40),i?150:68,27];
    for(const [i,grams]of [m,n].entries()){
      const p=edge(i,grams);
      k.rod([p[0],p[1]+(i?11:-11),22],p,1.8,"chrome");
      k.ball(p,5.2,i?"blue":"hot");
      k.slide(i?"低温部の終点":"高温部の終点",p,"a"+i,stops(10,j=>edge(i,10+10*j)));
    }
    for(const [i,c]of ["sun","glow","ray"].entries()){
      k.box([271+i*67,188,16],60,12,6,"dark");
      const duration=durations[i],len=56*duration/max(t1,t2,t3);
      if(sent)k.box([243+i*67+len/2,188,20],len,8,3,c);
    }
    if(sent){
      k.rod([240,68,24],[X(durations[0]),68,24],2.2,"sun");
      if(elapsed>t1)k.rod([X(t1),68,24],[X(t1+durations[1]),position[1],24],2.2,"glow");
      if(elapsed>t1+t2)k.rod([X(t1+t2),150,24],position,2.2,"ray");
      k.ball(position,4.6,"chalk");
    }
  });

  solid("field-viscosity-reynolds",(k,{v,q:ds,sent,t})=>{
    const [length,speed]=[[[1,2,4],.05],[[2,4,1],.08],[[4,2,1],.15]][v];
    const speeds=ds.map((d,i)=>1000*speed*d*d/length[i]),peak=max(...speeds);
    k.view(26,19,[237,119,-12],449);
    k.baseplate(242,219,439,246,-10);
    for(const x of [72,252]){
      k.rod([x,211,75],[x,24,75],19,"slate");
      k.rod([x,218,75],[x,202,75],28,"dark");
      k.rod([x,24,75],[x,19,75],18,"steel");
    }
    k.box([383,119,-8],169,198,48,"slate");
    for(const [i,d]of ds.entries()){
      const y=51+i*63,h=d*4.5,re=speeds[i]*d*(sent?t:1),c=["blue","mint","hot"][i];
      // The three centerlines measure 180, 360 or 720 units including turns.
      const path=(length[i]===1?[[72,0],[252,0]]:length[i]===2?[[72,0],[72,-90],[252,-90],[252,0]]:
        [[72,0],[212,0],[212,-85],[112,-85],[112,-170],[252,-170],[252,0]]).map(([x,z])=>[x,y,z+75]);
      for(let j=1;j<path.length;j++){
        k.rod(path[j-1],path[j],h,"haze");
        if(j<path.length-1)k.ball(path[j],h,"haze");
      }
      // Four inspection plugs are cross-sections of the available bores.
      const at=n=>[315+(n-1)*33,y,26];
      for(let j=1;j<=4;j++){
        const r=3.6*j,[x,h]=at(j);
        k.rod([x,h,16],[x,h,23],r,"dark");
        k.hoop(at(j),r,j===d?2.6:1.7,j===d?c:"steel");
        if(j===d)k.ball([x,h,26],2.5,c);
      }
      k.slide(["管 A の内径","管 B の内径","管 C の内径"][i],at(d),"a"+i,stops(4,j=>at(1+j)));
      k.box([450,y,19],16,50,6,"dark");
      k.rod([441,y+5,23],[459,y+5,23],1.1,"chalk");
      if(sent){
        const tint=re>=2000?"laser":c;
        const height=min(48,re*.0096);
        k.box([450,y+24-height/2,25],11,height,3,tint);
        for(const s of [-.7,0,.7]){
          const pts=[[72,y+s*h,75]];
          let remaining=166*t*speeds[i]/peak*(1-s*s);
          for(let j=1;j<path.length;j++){
            const before=path[j-1],after=path[j],len=Math.hypot(after[0]-before[0],after[2]-before[2]);
            const next=along(before,after,clamp(remaining/len));next[1]+=s*h;pts.push(next);
            if(remaining<=len)break;
            remaining-=len;
          }
          k.path(pts,1.3,tint);k.ball(pts.at(-1),2.5,tint);
        }
      }
    }
  });

  solid("field-continuity-hydraulic",(k,{v,q:[a,b],sent,t})=>{
    const [pressure,flow]=[[20,12],[25,8],[15,20]][v];
    const outward=12*a/flow,back=12*(a-b)/flow,time=(outward+back)*t,forward=!sent||time<outward;
    const fraction=sent?(forward?time/outward:1-(time-outward)/back):.5;
    const x=147+90*fraction,H=11.5*sqrt(a),R=11.5*sqrt(b),axis=[1,0,0],y=117;
    k.view(22,15,[240,119,1],474);
    k.baseplate(240,220,458,174);
    for(const x of [61,320]){
      k.box([x,184,0],24,70,60,"slate");
      k.rod([x-9,y,0],[x+9,y,0],H+6,"dark");
      k.hoop([x+10,y,0],H+2,2,"chrome",axis);
      for(const s of both)k.rod([x,200,28*s],[x,161,28*s],5,"steel");
    }
    k.rod([71,y,0],[x-12,y,0],H-.4,forward&&sent?"haze":"glass");
    k.rod([x+12,y,0],[311,y,0],H-.4,!forward&&sent?"haze":"glass");
    k.rod([71,y,0],[311,y,0],H+2,"glass");
    k.rod([x-12,y,0],[x+12,y,0],H,"blue");
    for(const s of both)k.hoop([x+s*9,y,0],H,1.5,"rubber",axis);
    k.rod([x+12,y,0],[x+207,y,0],R,"brass");
    k.hoop([332,y,0],R+3,2,"chrome",axis);
    k.rod([x+204,y,0],[x+213,y,0],R+4,"slate");
    const piston=n=>[x,y-11.5*sqrt(n),0],rod=n=>[x+197,y-11.5*sqrt(n),0];
    k.ball(piston(a),6,"blue");k.ball(rod(b),6,"hot");
    k.slide("ピストン径",piston(a),"a0",stops(6,j=>piston([8,11,14,16,20,24][j])));
    k.slide("ロッド径",rod(b),"a1",stops(6,j=>rod([1,2,3,4,5,7][j])));
    for(const [i,u]of [101,283].entries()){
      const input=forward!==(i===1);
      k.path([[u,y-H+4,0],[u,29,0],[u,29,-58],[u,211,-58]],5.4,"steel");
      k.box([u,211,-58],37,15,27,"slate");
      if(input)k.arrow([u,29,11],[u,y-H,11],2,"ray");
      else k.arrow([u,y-H,11],[u,29,11],2,"chalk");
    }
    if(sent){
      if(forward)k.arrow([79,y,0],[x-17,y,0],2.6,"glow");
      else k.arrow([306,y-(H+R)/2,0],[x+17,y-(H+R)/2,0],min(1.95,(H-R)/5),"glow");
    }
    for(const i of [0,1]){
      const x=135+i*205,p=(i?a-b:a)*pressure,elapsed=i?clamp(time-outward,0,back):min(time,outward);
      k.box([x,196,65],185,46,21,"dark");
      if(sent){
        k.box([x-82+p*.13,188,77],p*.26,8,3,i?"hot":"blue");
        k.box([x-82+2.2*elapsed,204,77],4.4*elapsed,8,3,"glow");
      }
    }
  });

  solid("field-four-stroke-engine",(k,{v,q:ds,sent,t})=>{
    const [probe,mark]=[[1,210],[3,210],[2,30]][v],angle=sent?(720+mark)*t%720:mark;
    k.view(16,17,[241,116,0],466);
    k.box([240,224,0],451,11,141,"dark");
    for(const x of [35,445]){
      k.box([x,112,-33],13,157,17,"slate");
      k.rod([x,119,-32],[x,119,5],9,"dark");
    }
    k.box([240,183,-12],433,72,74,"slate");
    k.box([240,44,-32],422,16,23,"slate");
    for(const [i,phase]of [0,...ds].entries()){
      const x=81+i*106,step=(angle-phase+720)%720,stage=Math.floor(step/180);
      const pinY=119-17*cos(rad(step)),pinZ=17*sin(rad(step)),pistonY=pinY-54;
      const color=i?"hot":"steel";
      k.rod([x,40,0],[x,30,0],32,i===probe?"mint":"slate");
      k.rod([x,pistonY,0],[x,pistonY+10,0],27,color);
      k.hoop([x,pistonY+3,0],27,1.4,"rubber",[0,1,0]);
      k.rod([x,pistonY+10,0],[x,pinY-5,0],4,"chrome");
      // Scotch yokes keep the plotted sinusoidal motion exact.
      for(const s of both)k.beam([x,pinY+s*6,-23],[x,pinY+s*6,23],4,11,"steel");
      for(const s of both){
        k.rod([x+s*53,119,0],[x+s*15,119,0],4,"brass");
        k.rod([x+s*15,119,0],[x+s*15,pinY,pinZ],5,"brass");
      }
      k.rod([x-15,pinY,pinZ],[x+15,pinY,pinZ],4,"brass");
      for(const s of both){
        const open=sent&&stage===(s<0?2:1),lift=open?4.5:0;
        k.rod([x+13*s,21+lift,0],[x+13*s,40+lift,0],3.2,s<0?"blue":"steel");
        k.rod([x+13*s,39+lift,0],[x+13*s,41+lift,0],7,s<0?"blue":"chrome");
      }
      if(sent){
        k.rod([x,41,0],[x,pistonY-.4,0],26,["red","smoke","water","brass"][stage]);
        if(step<25)k.ball([x,45,25],5,"sun");
      }
      k.rod([x,98,0],[x,40,0],30,"glass");
      const at=d=>[x+24*sin(rad(d/2)),182-24*cos(rad(d/2)),36];
      k.rod([x,182,24],[x,182,31],30,"dark");
      k.hoop([x,182,32],29,2,"chrome");
      k.rod([x,182,35],at(phase),2.7,color);k.ball(at(phase),5,color);
      if(sent)k.ball([at(angle)[0],at(angle)[1],42],3.8,"glow");
      if(i)k.slide(["","B の点火","C の点火","D の点火"][i],at(phase),"a"+(i-1),stops(4,j=>at(j*180)));
    }
  });

  solid("field-sound-intensity",(k,{v,q:gs,sent,t})=>{
    const seconds=[[1,4,9],[2,3,4],[6,2,3]][v];
    const sum=values=>values.reduce((s,x)=>s+x);
    const total=sum(gs.map((g,i)=>g*g*seconds[i]));
    let time=t*sum(seconds),left=39;
    k.view(17,16,[240,122,0],453);
    k.baseplate(240,217,458,148);
    k.box([240,194,49],427,42,26,"slate");
    k.box([240,194,63],410,19,6,"dark");
    for(const [i,g]of gs.entries()){
      const x=94+i*146,c=["blue","hot","mint"][i],light=["ray","sun","glow"][i];
      const part=sent?clamp(time/seconds[i]):0,reach=sin(8*pi*part)*g*1.5;
      time-=seconds[i];
      k.box([x,119,-23],135,192,84,"dark");
      k.box([x,210,-23],140,12,90,"rubber");
      k.rod([x-16,85,17],[x-16,85,23],45,"rubber");
      k.hoop([x-16,85,23],43,3,c);
      k.rod([x-16,85,23],[x-16,85,40+reach],38,"slate",14);
      k.ball([x-16,85,40+reach],14,"dark",14,7);
      k.hoop([x-16,85,40+reach],13,1.6,c);
      const handle=n=>[x+45,134-12*n,30];
      k.rod(handle(1),handle(8),3.5,"slate");
      for(let j=1;j<=8;j++)k.box([x+57,134-12*j,20],j%2?6:10,1.5,2,"steel");
      k.box(handle(g),23,9,15,c);
      k.slide(["A の音圧","B の音圧","C の音圧"][i],handle(g),"a"+i,stops(8,j=>handle(j+1)));
      const signal=u=>[x-59+u*118,151-1.85*g*sin(8*pi*u),23];
      k.path(points(74,signal),1.25,sent?"steel":c);
      if(sent){
        k.path(points(74,u=>signal(part*u)),1.65,light);
        k.ball(signal(part),3,light);
        const width=402*g*g*seconds[i]*part/total;
        k.box([left+width/2,194,67],width,13,3,light);left+=width;
        if(part>0&&part<1)k.hoop([x-16,85,57],34+5*abs(sin(8*pi*part)),1.65,light);
      }
    }
  });

  solid("field-seismic-triangulation",(k,{v,q:[h,z],sent,t})=>{
    const [d,e,c,sa,sb,A,B]=[[5,16,5,1,2,5.6,11],[6,15,4,2,1,11,10.25],[8,20,5,1,1,5.4,7]][v];
    const arrivals=[z+sa*Math.hypot(d,h)/c,z+sb*Math.hypot(e,h)/c];
    const elapsed=sent?t*(max(...arrivals)-z+1.5):0,clock=z+elapsed;
    const focus=n=>[138,50+6*n,0],X=n=>302+7.35*n,origin=focus(h);
    k.view(16,16,[240,117,0],476);
    k.baseplate(240,218,461,185);
    k.box([149,204,0],250,25,157,"dark");
    k.box([149,121,0],244,142,152,"glass");
    k.box([149,50,0],244,2,152,"haze");
    for(let j=1;j<=7;j++)k.rod([28,50+18*j,-72],[270,50+18*j,-72],.95,"slate");
    k.rod([138,50,0],[138,187,0],1.1,"steel");
    k.ball(origin,8,"hot");
    k.slide("震源の位置",origin,"a0",stops(20,j=>focus(j+1)));
    if(sent&&elapsed>0){
      // Clip several meridians to the slab, keeping both travel times exact.
      for(const mode of new Set([sa,sb])){
        const radius=6*c*elapsed/mode,color=mode===sa?"ray":"glow";
        for(const theta of [0,pi*.25,pi*.5,pi*.75]){
          let arc=[];
          const flush=()=>{k.path(arc,1.25,color);arc=[]};
          for(let j=0;j<=92;j++){
            const phi=j*pi/46,x=138+radius*cos(phi)*cos(theta),y=origin[1]+radius*sin(phi),z=radius*cos(phi)*sin(theta);
            if(x>=28&&x<=270&&y>=50&&y<=191&&abs(z)<=75)arc.push([x,y,z]);else flush();
          }
          flush();
        }
      }
    }
    k.box([372,122,-11],171,189,42,"slate");
    for(const [i,s]of arrivals.entries()){
      const x=138+6*(i?e:-d),station=[x,50,0],col=i?"mint":"blue",lit=i?"glow":"ray";
      k.box([x,43,0],20,14,20,col);
      k.rod([x,37,0],[x,23,0],2.5,"chrome");
      k.ball([x,23,0],3.5,sent&&clock>=s?lit:col);
      k.rod(origin,station,1.5,sent?"steel":col);
      const y=71+68*i,goal=X(i?B:A);
      k.box([372,y,12],157,56,5,"dark");
      k.rod([302,y,16],[449,y,16],1.15,"steel");
      k.rod([goal,y-22,20],[goal,y+22,20],1.7,"sun");
      if(sent){
        k.rod(origin,along(origin,station,clamp(elapsed/(s-z))),2.5,lit);
        k.rod([X(clock),y-22,22],[X(clock),y+22,22],.85,"chalk");
        const width=min(17,449-X(s)),part=clamp((X(clock)-X(s))/width);
        if(part>0)k.path(points(44,u=>[X(s)+width*u*part,y-18*sin(7*pi*part*u)*(1-part*u),23]),1.4,lit);
        if(clock>=s)k.ball([X(s),y,23],3.2,lit);
      }
    }
    const start=n=>[302+17*n,192,17];
    k.rod(start(0),start(8),2.2,"chrome");
    k.box(start(z),11,15,15,"hot");
    k.slide("発震時刻",start(z),"a1",stops(17,j=>start(j*.5)));
  });

  solid("field-noise-barrier",(k,{v,q:[o,g],sent,t})=>{
    const limits=[[7,7],[8,8],[9,10]][v],area=20*t,through=[0,0];
    k.view(22,15,[237,119,0],445);
    k.box([239,224,0],438,13,144,"slate");
    for(const x of [48,427])for(const z of both)k.box([x,235,54*z],21,10,14,"rubber");
    for(let j=0;j<=5;j++)k.box([43+51*j,118,-5],6,198,21,"steel");
    for(let j=0;j<=4;j++)k.box([170.5,31+j*43,-5],258,5,21,"slate");
    for(let j=0;j<20;j++){
      const row=Math.floor(j/5),x=68.5+(j%5)*51,y=52.5+43*row;
      const air=row===0&&j<o,glass=row>0&&j-5<g;
      if(air){
        k.box([x,y-17,-4],43,4,20,"hot");
      }else{
        k.box([x,y,-5],45,38,glass?5:17,glass?"water":"slate");
        if(j%2===0){
          if(glass)k.rod([x-9,y+10,-1],[x+7,y-10,-1],1.15,"ray");
          else k.box([x,y+1,4],44,2,2,"steel");
        }
      }
      if(sent){
        const f=clamp(area-j),transmit=air?[1,1]:glass?[.02,.08]:[.1,.01];
        if(f>0)for(const i of [0,1]){
          const a=transmit[i],z=4+54*a*f;
          through[i]+=a*f;
          k.rod([x-8+16*i,y,-16],[x-8+16*i,y,z],2.35,i?"glow":"sun");
        }
      }
    }
    const vent=n=>[43+51*n,21,9],pane=n=>[43+17*n,211,9];
    for(const [i,at]of [vent,pane].entries()){
      const maxN=i?15:5,set=i?g:o;
      k.rod(at(0),at(maxN),3.3,"chrome");
      k.box(at(set),16,12,15,i?"blue":"hot");
      k.slide(i?"ガラスの枚数":"開口の数",at(set),"a"+i,stops(maxN+1,at));
    }
    k.box([376,130,-2],115,175,40,"slate");
    const dot=(i,j)=>[323+3.39*i+5.65*j,125-14.6*(i-j/189),23];
    k.box([373,89,20],108,84,3,"dark");
    for(let i=0;i<=5;i++)k.rod(dot(i,0),dot(i,15),.85,i===o?"sun":"slate");
    for(let j=0;j<=15;j+=5)k.rod(dot(0,j),dot(5,j),.65,"steel");
    k.rod(dot(0,g),dot(5,g),1,"ray");k.ball(dot(o,g),3.8,"chalk");
    const cell=(i,j)=>[...dot(i,j),i,j];
    k.pad("透過エネルギー図",dot(o,g),"a0",[cell(0,0),cell(5,0),cell(5,15),cell(0,15)],{second:1});
    for(const [i,limit]of limits.entries()){
      const y=153+39*i;
      k.box([376,y,21],96,25,6,"dark");
      k.rod([331+4.5*limit,y-15,27],[331+4.5*limit,y+15,27],1.9,"chalk");
      if(sent&&area>0){
        const len=-45*Math.log10(through[i]/area);
        k.box([331+len/2,y,25],len,14,3,i?"glow":"sun");
      }
    }
  });

  solid("field-lens",(k,{v,q:[q,d],sent,t})=>{
    const [f,a,b,limit]=[[50,100,200,1.2],[50,100,300,1.25],[40,80,240,1]][v];
    const images=[a,b].map(p=>f*p/(p-f));
    const X=u=>91+3.35*u,h=5*d,axis=[1,0,0],sensor=n=>[X(n),37,68];
    const rim=(r,angle,x=61)=>[x,106+r*sin(angle),r*cos(angle)];
    const iris=n=>rim(65,rad(135+30*(n-1)),59);
    k.view(-37,14,[239,119,0],463);
    k.baseplate(240,220,453,168);
    for(const z of both){
      k.rod([53,193,z*39],[441,193,z*39],5,"chrome");
      for(const x of [51,441])k.box([x,205,z*39],13,28,19,"dark");
    }
    k.box([91,191,0],28,33,94,"slate");
    k.hoop([91,106,0],69,4.5,"blue",axis);
    k.ball([91,106,0],12,"haze",67,67);
    k.lathe([65,106,0],[[h,0],[69,0],[69,11],[h,11],[h,0]],"dark",axis);
    k.hoop([65,106,0],69,3,"chrome",axis);
    k.hoop([64,106,0],h,1.8,"blue",axis);
    for(let i=0;i<10;i++){
      const a=i*pi/5;
      k.rod(rim(h,a,63),rim(56,a+Math.acos(h/56),63),1.35,"slate");
      k.rod(rim(60,rad(135+i*30),62),rim(68,rad(135+i*30),62),1.4,"chalk");
    }
    k.ball(iris(d),6.8,"ray");
    k.slide("絞りリング",iris(d),"a1",stops(10,j=>iris(j+1)));
    // Open cutaway of the bellows. The folds follow the moving film back
    // and preserve a free path for both cones through the central opening.
    const left=97,right=X(q)-3;
    k.box([(left+right)/2,106,-68],right-left,135,3,"smoke");
    for(const j of both){
      const fold=points(16,u=>[left+(right-left)*u,106+j*(Math.round(16*u)%2?61:70)]);
      k.prism([...fold,...fold.slice().reverse().map(([x,y])=>[x,y+5*j])],0,136,"slate");
      k.path(fold.map(([x,y])=>[x,y,68]),1.45,"steel");
    }
    for(let j=0;j<=8;j++){
      const x=left+(right-left)*j/8;
      k.rod([x,36,-65],[x,176,-65],1.9,"dark");
    }
    k.box([X(q),191,0],19,31,97,"hot");
    k.box([X(q),106,0],4,139,136,"glass");
    for(const y of [37,175])k.rod([X(q),y,-68],[X(q),y,68],3,"hot");
    for(const z of both)k.rod([X(q),37,z*68],[X(q),176,z*68],2.8,"brass");
    k.hoop([X(q)-3,106,0],5*limit,1,"hot",axis);
    k.ball(sensor(q),7,"sun");
    // A magnified focusing rack doubles the projected travel.
    const vernier=n=>[47+7.7*(n-50),20,73];
    k.box([239.5,20,68],402,9,5,"dark");
    for(const x of [42,437])k.path([[x,219,-76],[x,20,-76],[x,20,68]],2.3,"chrome");
    for(let j=0;j<=50;j+=5)k.box([vernier(50+j)[0],20,71],1.5,j%10?4:8,1,"chalk");
    k.box(vernier(q),11,16,8,"hot");
    k.slide("フィルム微調整",vernier(q),"a0",stops(51,j=>vernier(50+j)));
    // Two gauges share a 30-unit/mm scale, so equal blur circles remain distinguishable.
    k.box([243,205,77],355,35,16,"dark");
    for(const y of [198,212])k.rod([76,y,86],[404,y,86],1.1,"slate");
    k.rod([76+30*limit,190,90],[76+30*limit,220,90],1.7,"sun");
    if(sent)for(const [i,s]of images.entries()){
      const travel=clamp(2*t-i),radius=h*(1-q*travel/s),color=i?"glow":"ray";
      if(!travel)continue;
      for(let j=0;j<4;j++){
        const angle=(j+.5*i)*pi/2,at=(x,r)=>[x,106+r*cos(angle),r*sin(angle)];
        const end=at(X(q*travel),radius);
        k.rod(at(91,h),end,1.65,color);
        if(travel===1&&s>q)k.rod(end,at(X(s),0),.75,color);
      }
      if(q*travel>=s||travel===1)k.ball([X(s),106,0],3.6,color);
      if(travel===1){
        const r=abs(radius),length=6*r;
        k.path(points(30,u=>[X(q),106+r*cos(pi*(i+u)),r*sin(pi*(i+u))]),1.55,color);
        k.rod([X(q),106-(!i?r:0),i?-r:0],[X(q),106+(!i?r:0),i?r:0],1.5,color);
        k.box([76+length/2,198+14*i,87.5],length,8,3,color);
      }
    }
  });

  solid("field-diffraction",(k,{v,q:[i,d],sent,t})=>{
    const [w,a,b]=[[500,3,4],[500,0,10],[600,4,-3]][v];
    const dirs=[[1,0],[4,3],[3,4],[0,1],[-3,4],[-4,3]];
    const unit=j=>dirs[j].map(n=>n/Math.hypot(...dirs[j]));
    const [u,v0]=unit(i),pos=(x,l,h,z)=>[x+u*l+v0*h,106-v0*l+u*h,z];
    const angle=j=>[118+77*unit(j)[0],106-77*unit(j)[1],16],width=n=>pos(118,0,6+(n-40)/5,29-(n-40)/10);
    k.view(11,12,[238,119,-6],459);
    k.baseplate(240,220,456,149,-10);
    for(const x of [118,361]){
      pedestal(k,x,164,-2,24,219);
      k.hoop([x,106,4],84,4.1,"chrome");
      k.box([x,192,1],33,19,19,"slate");
    }
    k.rod([118,106,-75],[118,106,-47],15,"dark");
    pedestal(k,118,121,-61,14,219);
    k.rod([118,106,-47],[118,106,-1],8,"ray");
    k.rod([118,106,-37],[118,106,-2],17,"haze",28);
    for(const s of both){
      const h=6+(d-40)/5;
      k.prism([[-44,s*h],[44,s*h],[44,46*s],[-44,46*s]].map(([l,z])=>pos(118,l,z,0).slice(0,2)),6,11,"steel");
      k.rod(pos(118,-44,s*h,13),pos(118,44,s*h,13),2.5,"hot");
      k.rod(pos(118,s*43,0,7),pos(118,s*83,0,7),4,"blue");
      k.ball(pos(118,77*s,0,16),6.5,"blue");
    }
    k.rod(pos(118,0,6+(d-40)/5,13),width(d),2.5,"brass");
    k.ball(width(d),5.5,"hot");
    k.slide("スリット回転環",angle(i),"a0",stops(dirs.length,angle));
    k.slide("スリットの幅",width(d),"a1",stops(13,j=>width(40+10*j)));
    k.rod([361,106,-3],[361,106,9],82,"dark");
    k.rod([285,106,11],[437,106,11],1,"slate");
    k.rod([361,30,11],[361,182,11],1,"slate");
    for(const s of both)k.hoop([361+4.8*s*a,106-4.8*s*b,16],7,1.75,"hot");
    if(sent){
      const gap=4.8*w/d,scan=76*t;
      for(let j=-19;j<=19;j++){
        const q=4*j,k0=pi*q/gap,intensity=j===0?1:(sin(k0)/k0)**2;
        if(abs(q)<=scan&&intensity>1e-6){
          const p=pos(361,0,q,13);
          k.rod(p,[p[0],p[1],13+31*intensity],1.85*intensity**.32,"glow");
        }
      }
      for(const s of both){
        k.rod(pos(361,-8,s*scan,18),pos(361,8,s*scan,18),1.3,"chalk");
        if(scan>=gap)k.ball(pos(361,0,s*gap,17),3.6,"chalk");
      }
    }
  });

  solid("field-optical-instruments",(k,{v,q:[e,l],sent,t})=>{
    const [fo,fe]=[[10,25],[12,20],[8,50]][v],D=4.4,span=20*D;
    const length=D*l,arm=(length-span)/2,x=90+arm,object=D*(fo+e);
    const q=D*fo*(1+fo/e),ref=D*(l-fe),head=-object+(length+79+object)*t;
    const at=(z,h=0,b=0)=>z<=arm+h?[90+z,74+h,b]:z<=arm+span-h?[x+h,74+z-arm,b]:[90+length-z,162-h,b];
    const wheel=j=>[409+47*cos(rad(135+27*j)),118+47*sin(rad(135+27*j)),33];
    const carriage=n=>[116+2.2*(n-20),118,29];
    k.view(12,15,[240,124,0],476);
    k.baseplate(240,222,469,142);
    for(const z of [-30,30]){
      k.rod([28,208,z],[345,208,z],3.5,"chrome");
      for(const x of [28,345])k.box([x,216,z],14,12,13,"slate");
    }
    k.rod([90,217,-38],[90,54,-38],4,"slate");
    k.path([[90-object,74,-9],[90-object,74,-49],[90-object,117,-49],[90,117,-49],[90,117,-38]],2.5,"chrome");
    k.box([90-object,74,0],3,19,21,"glass");
    k.ball([90-object,71.9,0],2.5,"ray");
    k.rod([90-D*fo,61,0],[90-D*fo,87,0],.85,"blue");
    for(const s of [-1,1]){
      const y=s<0?74:162,c=s<0?"blue":"hot";
      k.hoop([90,y,0],38,3,c,[1,0,0]);
      k.ball([90,y,0],7,"haze",37,37);
      k.beam([x-22,y+22*s,0],[x+22,y-22*s,0],5,49,"chrome");
      k.beam([x-24,y+24*s,26],[x+24,y-24*s,26],3,3,"hot");
      k.rod([x+21,y-21*s,-21],[x+26,y-21*s,-21],3,"brass");
    }
    k.box([x+26,118,-21],7,142,8,"slate");
    k.box([x+26,203,0],23,14,74,"steel");
    k.rod([x+26,190,-21],[x+26,202,-21],3,"steel");
    k.rod([x+26,118,-21],carriage(l),4.5,"brass");
    k.box(carriage(l),17,36,11,"hot");
    k.slide("折り返しミラー",carriage(l),"a1",stops(57,j=>carriage(64+j)));
    // In a fold the front focal plane may cross a mirror. Propagate
    // each end of the reticle along the reflected path as well.
    k.path(points(36,t=>at(ref,24*cos(2*pi*t),24*sin(2*pi*t))),1.55,"sun");
    k.path(points(24,t=>at(ref,48*t-24)),.9,"sun");
    k.rod([409,221,0],[409,146,0],6,"steel");
    k.rod([409,118,-21],[409,118,16],56,"slate");
    k.rod([409,118,16],[409,118,28],53,"dark");
    for(let j=0;j<=10;j++)k.ball(wheel(j),2,"chrome");
    k.rod([409,118,33],wheel(2*e-2),2.3,"blue");
    k.ball(wheel(2*e-2),7.5,"ray");
    k.slide("標本の焦点調節輪",wheel(2*e-2),"a0",stops(11,wheel));
    if(sent){
      const h=2.1*fo/e;
      for(const y of [-3,0,3]){
        const slope=(h-y)/q,first=(arm+y)/(1-slope),last=(arm+span-y)/(1+slope);
        const height=z=>z<=0?-2.1+(y+2.1)*(z+object)/object:y+z*slope-max(0,z-length)*(y+length*slope)/(D*fe);
        const steps=[-object,0,first,last,length].filter(d=>d<head);
        if(steps.length)k.path([...steps,head].map(z=>at(z,height(z))),1.1,"glow");
      }
      if(q<length&&head>=q){
        k.path(points(18,u=>at(q,h*u)),1.3,"ray");k.ball(at(q,h),3.7,"glow");
      }
    }
  });

  solid("field-photometry-inverse-square",(k,{v,q:[d,j],sent,t})=>{
    const [a,b,ref,L]=[[2,1,100,9],[3,4,400,8],[3,2,100,10]][v],bulbs=[81,100,225,400,625,900,1225];
    const X=u=>50+380*u/L,x=X(d),paper=u=>[X(u),170,24],lamp=n=>[76+54*n,188,62];
    const left=sent?min(2*t,1):0,right=sent?max(2*t-1,0):0;
    const l=ref*(a/b)**2*left/(d*d),r=j*right/(L-d)**2,c=l+r?(r-l)/(r+l):0;
    k.view(-31,15,[240,123,1],478);
    k.baseplate(240,220,463,165);
    for(const s of both){
      k.rod([36,179,s*16],[444,179,s*16],4,"chrome");
      for(const x of [36,444])k.box([x,196,s*16],14,47,15,"slate");
    }
    for(const [i,u]of [50,430].entries()){
      const part=i?right:left,color=i?"hot":"blue";
      pedestal(k,u,112,0,12,219);
      k.rod([u,117,0],[u,107,0],10,color);
      k.ball([u,92,0],13,"haze",17,13);
      k.coil([u,102,0],[u,87,0],4,3,1.15,"copper");
      if(part>0){
        k.ball([u,92,0],10*sqrt(part),i?"sun":"ray");
        for(const s of both)for(const z of both)k.rod([u,92,0],[x,92+s*27,z*34],1.55*part,i?"sun":"ray");
      }
    }
    k.box([x,92,0],3,110,103,"steel");
    for(const s of both){
      k.rod([x,37,s*52],[x,149,s*52],3.2,"mint");
      if(!sent||abs(c)>1e-7){
        const shade=s*c<0?(abs(c)<.2?"ceramic":"chalk"):(abs(c)<.2?"slate":"dark");
        k.rod([x+s*1.6,92,0],[x+s*2.7,92,0],15,!sent?"slate":shade);
      }
    }
    k.rod([x,146,-52],[x,146,52],3.2,"mint");
    k.rod([x,146,0],[x,168,0],4.5,"steel");
    k.box([x,171,0],18,19,50,"mint");
    k.slide("油滴紙の台",paper(d),"a0",stops(2*L-1,n=>paper(.5+.5*n)));
    k.box([238,211,62],393,16,31,"slate");
    for(const [n,power]of bulbs.entries()){
      const [u,y,z]=lamp(n);
      k.rod([u,204,z],[u,y+6,z],8,power===j?"brass":"dark");
      k.ball(lamp(n),8+.73*n,power===j?"hot":"glass");
    }
    const active=bulbs.indexOf(j);
    k.slide("右の電球",lamp(active),"a1",stops(7,lamp));
    // 光強比開根號，才是保留右側照度時的距離比。到達尺端時保留最近一格。
    const lock=n=>[lamp(n)[0],210,83];
    k.rod(lock(0),lock(6),2,"chrome");k.box(lock(active),17,13,12,"brass");
    k.slide("電球と距離の連動",lock(active),"a1",bulbs.map((b,i)=>{
      const spacing=(L-d)*sqrt(b/j);
      return [...lock(i),i,clamp(Math.round(2*(L-spacing)-1),0,2*L-2)];
    }),{second:0});
  });

  solid("field-plane-mirror",(k,{v,q:[s,q],sent,t})=>{
    const [a,b]=[[80,100],[95,145],[120,180]][v];
    const at=(theta,r=106,y=95)=>[221+r*cos(rad(theta)),y,37-r*sin(rad(theta))],O=at(0,0);
    k.view(12,42,[237,120,-4],440);
    k.baseplate(236,177,419,301,-2);
    k.rod([221,176,37],[221,167,37],25,"dark");
    k.rod([221,167,37],[221,32,37],5,"steel");
    for(const d of [0,s]){
      const l=d?158:177,c=d?"blue":"chrome";
      k.beam(O,at(d,l),111,3.6,"glass");
      for(const y of [40,150])k.rod(at(d,0,y),at(d,l,y),2.7,c);
      k.rod(at(d,l,40),at(d,l,150),3.5,c);
      k.rod(at(d,l,150),at(d,l,175),4.2,c);
    }
    const handle=d=>at(d,158,40),ball=d=>at(d);
    k.ball(handle(s),7,"blue");k.slide("可動鏡の端",handle(s),"a0",stops(9,j=>handle(40+5*j)));
    k.rod(at(q,106,175),ball(q),2.2,"brass");
    k.ball(ball(q),7.1,"hot");k.slide("球の方位",ball(q),"a1",stops(7,j=>ball(5+5*j)));
    k.path(points(72,u=>at(-38+237*u,106,174)),1.3,"steel");
    k.path(points(30,u=>at(40+40*u,158,174)),2,"blue");
    for(let j=0;j<=180;j+=15)k.rod(at(j,106,174),at(j,115,174),1.25,"steel");
    for(const [i,d]of [a,b].entries()){
      k.hoop(at(d),12,1.9,i?"chalk":"glow",[0,1,0]);
      k.hoop(at(d),12,1.25,i?"chalk":"glow");
    }
    if(sent){
      const virtual=(from,to,u,c)=>{
        const start=at(from),end=at(to),p=along(start,end,u);
        k.rod(start,p,1.5,c);k.ball(p,5.5,c);
        if(u>=.5)k.ball(along(start,end,.5),3,"chrome");
      };
      const step=min(1,2*t);
      virtual(q,-q,step,"sun");virtual(q,2*s-q,step,"glow");
      if(t>.5){
        if(s+q>90)for(let j=0;j<5;j++)k.rod(at(s,-11*j),at(s,-11*j-6),1.25,"blue");
        virtual(-q,2*s+q,2*t-1,"chalk");
      }
    }
  });

  solid("field-shm-energy",(k,{v,q:[x,m],sent,t})=>{
    const a=[10,11,13][v],z=sqrt(x*x+(a*a-x*x)/(1+m));
    const caught=sent&&t>=.4,before=sent?min(1,t/.4):0,after=max(0,(t-.4)/.6);
    const angle=Math.asin(x/z),position=caught?z*sin(angle+(pi/2-angle)*after):a*sin(before*Math.asin(x/a));
    const X=u=>225+14*u,p=X(position),pick=n=>[X(n),27,0],tray=n=>[122,113-11*n,9];
    k.view(15,16,[240,120,2],466);
    k.baseplate(240,219,457,159);
    for(const y of [-17,17]){
      k.rod([30,177,y],[448,177,y],3.5,"chrome");
      for(const x of [32,445])k.box([x,195,y],13,46,14,"slate");
    }
    k.box([31,148,0],13,57,35,"dark");
    k.coil([38,149,0],[p-20,149,0],11,10,1.9,"blue");
    k.box([p,148,0],43,17,47,"blue");
    for(const s of both){
      k.rod([p+13*s,165,-24],[p+13*s,165,24],8.5,"rubber");
      for(const w of both)k.rod([p+13*s,165,24*w],[p+13*s,165,26*w],4.8,"steel");
    }
    for(const x of [201,438]){
      pedestal(k,x,27,-49,14,218);
      k.rod([x,27,-49],[x,27,0],3.5,"chrome");
    }
    k.rod([201,27,0],[438,27,0],5,"slate");
    k.box(pick(x),24,17,21,"hot");k.slide("荷物の位置",pick(x),"a0",stops(a,pick));
    const dropX=caught?p:X(x),bottom=112+27*before;
    if(!caught)k.rod([dropX,32,0],[dropX,bottom-6*m,0],1.35,"steel");
    for(let j=0;j<m;j++)k.box([dropX,bottom-6*j-3,0],32,5.5,31,j%2?"brass":"hot");
    pedestal(k,85,20,-33,15,218);
    k.box([85,65,-8],94,104,32,"slate");
    for(let n=1;n<=8;n++)k.box([80,113-11*n,9],63,7,5,n<=m?"hot":"dark");
    k.box(tray(m),11,11,12,"brass");k.slide("荷物の段数",tray(m),"a1",stops(8,j=>tray(j+1)));
    k.box([238,193,53],416,49,22,"dark");
    for(const i of [0,1]){
      if(i&&!caught)continue;
      const y=183+20*i,r=i?z:a,c=i?"glow":"steel";
      k.rod([X(-r),y,66],[X(r),y,66],1.8,c);
      for(const s of both)k.ball([X(s*r),y,66],4,c);
    }
    if(sent){
      const speed=10*sqrt(max(0,((caught?z*z:a*a)-position**2)/(caught?1+m:1)));
      k.arrow([p,72,21],[p+.8*speed,72,21],1.9,caught?"glow":"ray");
    }
  });

  solid("field-gas-laws",(k,{v,q:[m,n],sent,t})=>{
    const [p,ta,q,tb,V,T]=[[100,300,200,300,4,300],[100,200,100,400,5,300],[300,300,150,300,6,400]][v];
    const parts=[p*T/(ta*V),q*T/(tb*V)],f=sent?[min(1,2*t),max(0,2*t-1)]:[0,0];
    const left=m*f[0]*parts[0],right=n*f[1]*parts[1],unit=min(...parts),R=26*sqrt(V);
    k.view(16,13,[240,123,1],451);
    k.box([240,221,0],446,12,153,"slate");
    for(const x of [47,433])for(const z of both)k.box([x,230,z*59],18,8,17,"dark");
    k.rod([240,215,0],[240,184.7,0],R+5,"dark");
    k.box([240,199,R+7],128,23,8,"slate");
    k.lathe([240,184,0],[[0,0],[R-5,0],[R,5],[R,116],[R-6,125],[20,139],[20,150],[0,150]],"glass");
    k.rod([240,44,0],[240,24,0],23,"steel");
    k.hoop([240,58,0],R-7,2.5,"chrome",[0,1,0]);
    k.hoop([240,181,0],R-2,2.5,"chrome",[0,1,0]);
    for(const [i,count]of [m,n].entries()){
      const x=i?393:87,s=i?-1:1,c=i?"hot":"blue";
      const handle=j=>[x+52*sin(pi*(j-1)/3),115-52*cos(pi*(j-1)/3),30];
      k.rod([x,115,-29],[x,115,-22],73,"dark");
      k.hoop([x,115,-20],70,3,"steel");
      k.rod([x,215,-29],[x,115,-29],11,"slate");
      k.path([[x,115,-24],[x+58*s,115,-24],[x+58*s,31,-24],[240,31,-24],[240,31,-17]],4,"chrome");
      k.rod([x,115,-25],[x,115,20],24,"slate");
      k.rod([x,115,20],handle(count),2.7,c);
      for(let j=1;j<=6;j++){
        const [u,y]=handle(j),used=clamp(f[i]*count-j+1);
        k.rod([u,y,-21],[u,y,25],16,j<=count?"glass":"slate");
        if(j<=count&&used<1)k.rod([u,y,-19],[u,y,24-42*used],14,c);
        k.hoop([u,y,25],16,j===count?3:1.5,j===count?"chalk":"chrome");
        const amount=parts[i]>parts[1-i]?2:1;
        for(let r=0;r<amount;r++)k.ball([u+(2*r+1-amount)*5,y,28],3.2,j<=count?c:"steel");
      }
      k.slide(i?"気体カートリッジ B":"気体カートリッジ A",handle(count),"a"+i,stops(6,j=>handle(1+j)));
    }
    if(sent){
      for(let j=0;j<Math.round((left+right)/unit);j++){
        const slot=(j*13)%48,x=(slot%4-1.5)*R*.36,z=(Math.floor(slot/4)%4-1.5)*R*.36;
        k.ball([240+x+3*sin(j+9*t),81+41*Math.floor(slot/16)+3*cos(3*j+9*t),z+4*cos(j+6*t)],5.5,j<Math.round(left/unit)?"ray":"sun");
      }
      const l=left*121/600,r=right*121/600;
      k.box([179+l/2,199,R+12],l,9,4,"blue");
      k.box([179+l+r/2,199,R+12],r,9,4,"hot");
    }
  });

  solid("field-heat-transfer",(k,{v,q:[temp,e],sent,t})=>{
    const [a,b]=[[200,300],[200,400],[100,400]][v],warm=e*(temp/100)**4;
    const targets=[[160,186],[42,186],[500.2,551.2]][v];
    const reflected=w=>(1-e)*(w/100)**4,scale=120/max(targets[1],warm+reflected(b));
    const temperature=T=>[54,179-(T-200)*.39,18],setting=n=>[116+145*n,184,7];
    k.view(14,21,[243,120,-2],452);
    k.baseplate(240,218,451,182);
    k.box([54,125,-5],42,184,36,"dark");
    k.rod(temperature(150),temperature(570),6.4,"glass");
    k.rod(temperature(150),temperature(temp),3.6,"laser");k.ball(temperature(150),10,"red");
    k.box(temperature(temp),28,9,15,"hot");
    k.slide("灰色板の温度",temperature(temp),"a0",stops(15,j=>temperature(200+25*j)));
    k.box([192,109,-44],177,146,25,"dark");
    k.box([192,102,-29],158,119,6,"slate");
    for(let j=0;j<10;j++){
      const x=123+15*j,active=j<e*10;
      k.box([x,102,-25],13,109,4,active?"rubber":"steel");
      if(active)k.box([x,102,-22],4+8*(temp-200)/350,92,2,"copper");
    }
    k.box([192,194,-20],172,45,45,"slate");
    k.rod(setting(.1),setting(1),3.4,"dark");
    k.box(setting(e),14,11,14,"blue");
    k.slide("放射率レバー",setting(e),"a1",stops(10,j=>setting((1+j)*.1)));
    k.box([104,131,63],19,172,25,"dark");
    pedestal(k,288,97,61,17,217);
    k.box([288,98,61],46,41,42,"dark");
    k.rod([280,98,52],[261,98,40],17,"slate");
    k.rod([262,98,41],[258,98,37],14,"glass");
    k.box([383,128,-4],142,177,31,"slate");
    for(const [i,w]of [a,b].entries()){
      const y=91+64*i,part=sent?clamp(2*t-i):0,x=323;
      k.box([383,y,14],128,29,6,"dark");
      const knob=j=>[440-12.5*j,y+24,25],reading=(T,e)=>e*(T/100)**4+(1-e)*(w/100)**4;
      const at=knob(e*10-1),target=reading(temp,e);
      k.rod(knob(0),knob(9),1.7,"chrome");k.ball(at,5,"blue");
      const candidates=Array.from({length:10},(_,j)=>{
        let best=Infinity,n=0;
        for(let h=0;h<15;h++){
          const error=abs(reading(200+25*h,(1+j)/10)-target);
          if(error<best){best=error;n=h;}
        }
        return [...knob(j),j,n];
      });
      k.slide(i?"下段の測定値の補償":"上段の測定値の補償",at,"a1",candidates,{second:0});
      if(part>0){
        const l=warm*scale*part,r=reflected(w)*scale*part;
        k.box([x+l/2,y,19],l,19,4,"red");
        if(r)k.box([x+l+r/2,y,19],r,19,4,"blue");
        k.box([x+targets[i]*scale,y,22],2.2,25,1.5,"chalk");
        if(i===(t<.5?0:1)){
          k.arrow([193,91,-19],[257,91,35],1.3+2*e,"laser");
          if(e<1){
            k.arrow([116,105,61],[193,105,-19],1+w/200,"ray");
            k.arrow([193,105,-19],[257,105,35],(1+w/200)*sqrt(1-e),"ray");
          }
        }
      }
    }
  });

  solid("field-calorimetry-mixing",(k,{v,q:[w,temp],sent,t})=>{
    const handle=n=>[240,182-1.65*n,54],weight=(x,n)=>[x+6+n*.158,195,55];
    k.view(13,16,[240,117,1],475);
    k.baseplate(240,218,470,159);
    k.rod([240,217,0],[240,192.5,0],65,"slate");
    k.rod([240,191,0],[240,56+300*.39*(46/53)**2*(sent?t:0),0],53,"haze");
    k.lathe([240,192,0],[[0,0],[52,0],[57,5],[57,145],[51,152],[34,155],[34,165],[0,165]],"glass");
    k.rod([240,32,0],[240,24,0],41,"dark");
    k.rod([240,191,54],[240,29,54],7,"glass");
    k.rod([240,190,54],handle(temp),4,temp<20?"ray":"laser");
    k.box(handle(temp),36,10,13,"hot");
    k.slide("ポットの温度",handle(temp),"a1",stops(44,j=>handle(4+2*j)));
    for(const [i,m]of [100,200].entries()){
      const x=92+296*i,amount=sent?m*t:0,T=(w*20+amount*temp)/(w+amount),top=174-.39*amount;
      const color=T===20?"steel":T<20?"ray":"laser";
      k.path([[240,146,-40],[240,54,-40],[x,54,-40],[x,54,0],[x,70,0]],4.5,"chrome");
      k.rod([x,65,0],[x,75,0],7,"dark");
      k.rod([x,217,0],[x,181.6,0],55,"slate");
      k.box([x,195,44],105,33,19,"dark");
      k.hoop([x,81,0],50,3,"chrome",[0,1,0]);
      if(amount>0){
        k.rod([x,173.75,0],[x,min(top,173.75),0],46,"water");
        k.hoop([x,top,0],46,1.75,color,[0,1,0]);
        if(t<1)k.rod([x,75,0],[x,top,0],2.7,color);
      }
      k.lathe([x,181,0],[[0,0],[48,0],[52,4],[52,100],[47,100],[47,7],[0,7]],"glass");
      const d=6+w*.158;
      k.box([x,195,55],2*d,13,4,"copper");
      k.ball(weight(x,w),5.8,"hot");
      const at=T=>[x+39,175-T*1.01,27];
      k.rod(at(0),at(90),3.5,"steel");
      k.ball(at(T),5,color);k.rod([x+31,at(20)[1],29],[x+45,at(20)[1],29],1.2,"chalk");
    }
    k.slide("カップ底の重り",weight(92,w),"a0",stops(10,j=>weight(92,25+25*j)));
  });

  solid("field-heat-conduction",(k,{v,q:[conduct,r],sent,t})=>{
    const [power,a,b]=[[2,90,62],[4,95,73],[3,90,52]][v],metals=[100,125,150,200,250,300,400];
    const X=u=>57+15*u,Y=T=>29+.88*(100-T);
    const temp=(x,right=x>10)=>100-power*(100*x/conduct+(right?r:0));
    const interfaceY=Y(temp(10)),exitY=Y(temp(10,true)),middle=X(10);
    k.view(15,15,[241,119,1],455);
    k.baseplate(240,217,459,144);
    k.box([207,115,-35],339,202,21,"slate");
    k.box([207,80,-22],319,122,5,"dark");
    for(let j=0;j<=20;j+=5)k.rod([X(j),24,-17],[X(j),135,-17],1,"steel");
    for(const [x,value]of [[5,a],[15,b]])k.hoop([X(x),Y(value),-14],6,1.6,"chalk");
    for(const [i,edge]of [57,357].entries()){
      const c=i?"blue":"red",u=i?-1:1;
      k.rod([edge,153,12],[edge+u*146,153,12],14,"copper");
      k.box([edge,174,12],34,83,54,"slate");
      k.rod([edge-17*u,153,12],[edge+17*u,153,12],21,c);
      const p=X(i?15:5);
      k.hoop([p,153,12],14,2.4,"steel",[1,0,0]);
      k.rod([p,139,12],[p,138,-17],2.3,"chrome");
    }
    k.rod([middle-4,153,12],[middle+4,153,12],16,"brass");
    k.box([415,125,0],39,180,38,"slate");
    const contact=n=>[415,56+n*16,25],metal=j=>[57+j*50,192,48];
    k.rod(contact(0),contact(8),2,"chrome");
    for(let j=0;j<=8;j++)k.box([404,contact(j)[1],21],9,1.3,3,"steel");
    k.box(contact(r),22,11,14,"hot");k.slide("接触熱抵抗",contact(r),"a1",stops(9,contact));
    k.box([207,202,47],336,28,22,"dark");
    for(let j=0;j<7;j++)k.box(metal(j),34,12,20,metals[j]===conduct?"blue":"steel");
    k.slide("棒材の選択",metal(metals.indexOf(conduct)),"a0",stops(7,metal));
    if(sent){
      const x=20*t,end=min(10,x),y=Y(temp(x,x>=10));
      k.rod([X(0),Y(100),-12],[X(end),Y(temp(end)),-12],2,"ray");
      if(x>=10){
        k.rod([middle,interfaceY,-12],[middle,exitY,-12],2.3,"sun");
        k.rod([middle,exitY,-12],[X(x),y,-12],1.9,"glow");
        for(const v of [interfaceY,exitY])k.ball([middle,v,-12],3.1,"sun");
      }
      k.ball([X(x),y,-10],4.5,x<10?"ray":"glow");
      k.rod([X(x),y,-10],[X(x),133,12],1.15,"chalk");
      k.hoop([X(x),153,12],20,1.5,"chalk",[1,0,0]);
    }
  });

  solid("field-superposition",(k,{v,q:[b,d],sent,t})=>{
    const [height,y]=[[12,3],[8,-2],[10,0]][v],phase=rad(d),theta=sent?2*pi*t:0;
    const X=u=>23+192*u,Y=v=>111-8.5*v;
    const summit=(j,n)=>[215-16*j,Y(n),20];
    const trough=n=>[215-16*((d/30+6)%12),Y(-n),20];
    const pos=q=>[340+50*cos(q),112-10*b*cos(phase+q),15],now=sent?pos(theta):[258,188,15];
    k.view(15,12,[240,119,0],465);
    k.baseplate(240,222,466,145);
    // A travelling read head takes simultaneous samples of two traces.
    // The crest is a two-axis control; the trough changes amplitude alone.
    k.box([119,120,-15],213,197,37,"slate");
    k.box([119,111,5],201,161,6,"dark");
    for(let j=0;j<=12;j++){
      const x=X(j/12);
      k.rod([x,37,9],[x,185,9],j%3?.74:1,"slate");
    }
    for(const y0 of [-4,0,4])k.rod([21,Y(y0),9],[218,Y(y0),9],.9,y0?"slate":"steel");
    for(const i of [0,1])k.path(points(96,u=>[X(u),Y((i?b:5)*cos(2*pi*u+(i?phase:0))),12+4*i]),i?1.8:2.45,i?"sun":"ray");
    k.ball(summit(d/30,b),6,"hot");
    k.hoop(trough(b),6,2.4,"hot");
    const pad=[[0,0],[11,0],[11,7],[0,7]].map(([j,k])=>[...summit(j,1+k),j,k]);
    k.pad("山の位置",summit(d/30,b),"a1",pad,{second:0});
    k.slide("谷の深さ",trough(b),"a0",stops(8,j=>trough(j+1)));
    const read=X(sent?t:0);
    for(const y0 of [28,196]){
      k.rod([19,y0,24],[218,y0,24],2,"chrome");
      k.box([read,y0,25],12,10,8,"brass");
    }
    k.rod([read,28,25],[read,196,25],1.5,"steel");
    if(sent)for(const [i,z]of [5*cos(theta),b*cos(theta+phase)].entries()){
      k.ball([read,Y(z),28+i*4],5-i,i?"sun":"ray");
    }
    k.box([340,121,-10],217,199,30,"slate");
    k.box([340,112,6],193,176,5,"dark");
    for(const line of [0,-5*height,5*height])k.rod([248,112+line,10],[432,112+line,10],1,"steel");
    k.rod([340,30,10],[340,194,10],1,"steel");
    k.hoop([390,112-10*y,13],8,2,"chalk");
    for(const end of [21,203])k.rod([245,end,45],[435,end,45],2.2,"chrome");
    for(const x of [245,435]){
      k.rod([x,21,37],[x,203,37],2.4,"chrome");
      for(const y of [21,203])k.rod([x,y,0],[x,y,47],4,"slate");
    }
    k.rod([now[0],21,45],[now[0],203,45],1.6,"blue");
    k.rod([245,now[1],37],[435,now[1],37],1.6,"brass");
    k.box([now[0],now[1],41],15,15,14,"slate");
    k.rod([now[0],now[1],34],now,2.4,"chrome");
    if(sent){
      k.path(points(92,u=>pos(theta*u)),2.15,"glow");
      k.ball(pos(0),4.5,"hot");
      if(theta>.46&&abs(sin(phase))>1e-8){
        const y0=pos(0)[1],step=11*Math.sign(sin(phase));
        k.arrow([417,y0-step,19],[417,y0+step,19],2.25,"sun");
      }
      k.ball(now,4.5,"glow");
    }
  });

  solid("field-string-wave-speed",(k,{v,q:[m,d],sent,t})=>{
    const [a,b,T,f]=[[1,16,40,125],[9,1,30,100],[4,9,60,250]][v];
    const speed=sqrt(1000*T/m),phase=4*pi*f*d/(100*speed);
    const u=(sqrt(a)-sqrt(m))/(sqrt(a)+sqrt(m)),w=(sqrt(m)-sqrt(b))/(sqrt(m)+sqrt(b));
    const reflect=Math.hypot(u+w*cos(phase),w*sin(phase))/Math.hypot(1+u*w*cos(phase),u*w*sin(phase));
    const join=n=>[88+6*n,89,-2],spool=n=>[n*48,185,42],edge=join(d);
    k.view(14,17,[240,124,0],485);
    k.baseplate(240,218,471,161);
    for(const x of [34,370]){
      pedestal(k,x,85,-2,13,217);
      k.box([x,89,-2],17,37,35,"slate");
      k.rod([x,89,-16],[x,89,12],8,"brass");
    }
    k.rod([42,89,-2],join(0),1.9*sqrt(a),"blue");
    k.rod(join(0),edge,1.9*sqrt(m),"mint");
    k.rod(edge,[363,89,-2],1.9*sqrt(b),"blue");
    k.ball(join(0),8,"steel");k.hoop(edge,9,3.4,"hot",[1,0,0]);
    k.rod([34,114,-10],[370,114,-10],3,"steel");
    for(const x of [34,370])k.rod([x,105,-10],[x,116,-10],3,"steel");
    k.rod([edge[0],99,-2],[edge[0],117,-10],2.8,"hot");
    for(let j=0;j<=45;j+=5)k.box([88+6*j,120,-9],1.5,j%10?6:10,2,"steel");
    k.slide("右の接合部",edge,"a1",stops(41,j=>join(5+j)));
    k.box([239,207,39],437,20,49,"slate");
    for(let j=1;j<=9;j++){
      const x=spool(j)[0];
      for(const z of [31,52])k.rod([x,185,z],[x,185,z+3],13,j===m?"mint":"steel");
      k.rod([x,185,34],[x,185,52],3.6*sqrt(j),j===m?"mint":"dark");
      k.hoop([x,185,56],6+2*sqrt(j),.6*sqrt(j),j===m?"glow":"steel");
      k.rod([x,185,54],[x,185,60],3,"brass");
    }
    if(!sent){
      k.path([spool(m),[48*m,145,42],[88,145,42],[88,89,42],join(0)],1,"mint");
      k.rod([88,145,31],[88,145,45],5.5,"brass");
    }
    k.slide("中央の糸巻き",spool(m),"a0",stops(9,j=>spool(j+1)));
    k.box([201,155,0],321,19,24,"dark");
    for(const x of [66,335])k.rod([x,164,0],[x,217,0],3.7,"slate");
    pedestal(k,421,82,-17,18,217);
    k.rod([421,82,-18],[421,82,-4],38,"dark");k.hoop([421,82,-2],37,2.4,"chrome");
    k.arrow([33,55,-2],[78,55,-2],2,"ray");
    if(sent){
      const spot=88+6*d*(1-abs(2*t-1)),angle=phase*t;
      k.rod([88,76,-2],[88+6*d*min(1,2*t),76,-2],1.75,"glow");
      if(t>=.5){
        k.rod([edge[0],76,-2],[edge[0],102,-2],1.55,"glow");
        k.rod([edge[0],102,-2],[spot,102,-2],1.75,"glow");
      }
      k.ball([spot,t<.5?76:102,-2],4.5,"chalk");
      k.arrow([421,82,2],[451,82,2],1.5,"ray");
      k.arrow([421,82,5],[421+29*cos(angle),82-29*sin(angle),5],1.9,"glow");
      if(t===1&&reflect>.001)k.box([48+153*reflect**2,155,13],306*reflect**2,10,4,"hot");
    }
  });

  solid("field-double-slit",(k,{v,q:[g,d],sent,t})=>{
    const angles=[0,30,45,60,75,90],gain=n=>[96,152-7*n,17];
    const axis=(angle,r=44)=>[222+r*cos(rad(angle)),111-r*sin(rad(angle)),19];
    k.view(13,16,[238,122,0],460);
    k.baseplate(240,216,453,128);
    k.box([91,118,-13],130,193,43,"dark");
    k.box([368,118,-13],154,193,43,"slate");
    for(const [i,r]of [2,g].entries()){
      const y=i?152:61,c=i?"hot":"blue",offset=i&&sent?8*pi*t:0;
      k.rod([34,y,13],[145,y,13],1.2,"steel");
      k.path(points(68,u=>[35+110*u,y-7*r*sin(4*pi*u+offset),15]),1.75,c);
      k.rod([44,y-7*r,15],[136,y-7*r,15],.75,c);
      k.rod([44,y+7*r,15],[136,y+7*r,15],.75,c);
      k.box([154,y,12],8,22,11,c);
    }
    k.ball(gain(g),5.5,"hot");
    k.slide("B の振幅",gain(g),"a0",stops(6,j=>gain(1+j)));
    pedestal(k,222,111,-7,21,215);
    k.rod([222,111,-13],[222,111,10],52,"glass");
    k.hoop([222,111,8],51,3.8,"chrome");
    k.rod([179,111,12],[265,111,12],2.25,"blue");
    for(const a of angles)k.rod(axis(a,46),axis(a,51),1.2,"steel");
    k.arrow(axis(d,-43),axis(d),2.15,"hot");k.ball(axis(d),5.5,"hot");
    k.slide("偏光板の角度",axis(d),"a1",stops(6,j=>axis(angles[j])));
    k.box([368,113,11],135,166,7,"dark");
    if(sent){
      const intensity=u=>4+g*g+4*g*cos(rad(d))*cos(8*pi*u);
      for(let j=0;j<40*t;j++){
        const level=intensity((j+.5)/40)/64;
        if(level>1e-6)k.box([330,37+3.9*j,15+10*level],44,3.8,20*level,level>.26?"glow":level>.073?"mint":level>.026?"slate":"dark");
      }
      const at=u=>[360+1.06*intensity(u),35+156*u,19];
      k.path(points(100,u=>at(t*u)),1.65,"glow");
      k.rod([304,at(t)[1],37],[430,at(t)[1],37],1.25,"chalk");
      k.ball(at(t),4,"glow");
    }
  });

  solid("field-shadow-pinhole",(k,{v,q:[d,b],sent,t})=>{
    const X=u=>174+6.5*u,screen=n=>[X(n),204,37],light=n=>[29,106-2.5*n,0];
    const u=4+(4-d)*b/20,w=4+(4+d)*b/20,axis=[1,0,0];
    k.view(-33,14,[237,118,0],475);
    k.baseplate(240,223,466,198);
    for(const z of [-34,34]){
      k.rod([27,202,z],[451,202,z],4,"chrome");
      for(const x of [27,451])k.box([x,208,z],13,27,13,"dark");
    }
    for(const x of [44,174,X(b)])k.box([x,200,0],20,22,86,x===X(b)?"blue":"slate");
    k.rod([34,190,0],[34,106,0],4.5,"steel");
    k.rod([31,106,0],[39,106,0],30,"dark");
    k.rod([39,106,0],[44,106,0],2.5*d,"sun");
    k.hoop([44,106,0],2.5*d,1.85,"hot",axis);
    k.hoop([29,106,0],2.5*d,1.85,"hot",axis);
    k.rod([29,106,0],light(d),1.6,"hot");
    k.ball(light(d),5.5,"hot");k.slide("発光面",light(d),"a0",stops(5,j=>light(2+2*j)));
    k.rod([174,190,0],[174,113,0],2.8,"chrome");
    k.rod([172,106,0],[176,106,0],10,"dark");
    k.rod([X(b),106,0],[X(b)+5,106,0],85,"ceramic");
    k.hoop([X(b)+3,106,0],85,2.5,"steel",axis);
    k.slide("影のスクリーン",screen(b),"a1",stops(36,j=>screen(5+j)));
    const middle=n=>[X(n)-5,106-10-.5*n,0];
    k.hoop([X(b)-6,106,0],10+.5*b,1,"chalk",axis);
    k.ball(middle(b),4,"chalk");
    k.slide("両光線の中点",middle(b),"a1",stops(36,j=>middle(5+j)));
    if(sent){
      const enter=min(2*t,1),exit=max(2*t-1,0);
      for(let i=0;i<4;i++)for(const s of both){
        const angle=pi*i/2,at=(x,n)=>[x,106+2.5*n*cos(angle),2.5*n*sin(angle)];
        const start=at(44,d),edge=at(174,4*s),end=at(X(b),s>0?u:-w),c=s>0?"ray":"sun";
        k.rod(start,along(start,edge,enter),1.1,c);
        k.rod(edge,along(edge,end,exit),1.1,c);
      }
      if(t===1){
        k.rod([X(b)-1.6,106,0],[X(b)-.5,106,0],2.5*w,"slate");
        k.hoop([X(b)-2,106,0],2.5*w,1.25,"hot",axis);
        if(u>0){
          k.rod([X(b)-3,106,0],[X(b)-2,106,0],2.5*u,"rubber");
          k.hoop([X(b)-3,106,0],2.5*u,1.25,"blue",axis);
        }
      }
    }
  });

  solid("field-lens-combination",(k,{v,q:[c,d],sent,t})=>{
    const [a,b]=[[2,2],[1,3],[-1.5,-3.5]][v],Y=u=>108-3.6*u,X=i=>110+112*i;
    const axis=[1,0,0],levels=[0,c/2,1.5*c-d,2.5*c-2*d];
    k.view(-21,13,[240,118,0],487);
    k.baseplate(240,219,485,146);
    pedestal(k,23,114,0,12,218);
    k.rod([10,108,0],[35,108,0],11,"dark");
    k.rod([29,108,0],[36,108,0],8,"mint");
    for(const [i,n]of [c,d].entries()){
      const x=X(i),y=Y(n),color=i?"hot":"blue",handle=q=>[x+18*sqrt(1-(q/5)**2),178-3.6*q,48];
      k.box([x,207,0],34,21,121,"slate");
      k.rod([x,23,-43],[x,198,-43],3.4,"chrome");
      k.box([x,y,-41],23,15,14,color);
      for(let n=-5;n<=5;n++)k.box([x+9,Y(n),-43],n%5?8:14,1,3,"steel");
      if(i){
        const face=(u,side)=>[37*u,side*(5+8*u*u)];
        k.lathe([x,y,0],[...points(12,r=>face(r,-1)),...points(12,r=>face(1-r,1))],"haze",axis);
        for(const sign of both)k.hoop([x+sign*13,y,0],37,1.7,"brass",axis);
      }else k.ball([x,y,0],13,"haze",37,37);
      k.hoop([x,y,0],38,3.4,color,axis);
      k.rod([x,178,27],[x,178,42],23,"dark");
      k.hoop([x,178,43],22,1.5,"chrome");
      for(let i=-5;i<=5;i++)k.ball(handle(i),1.3,"steel");
      k.rod([x,178,47],handle(n),2,"chrome");
      k.rod(handle(n),[x-20,178-3.6*n,48],1.2,"brass");
      k.rod([x-20,178-3.6*n,48],[x-20,y,48],1.35,"steel");
      k.rod([x-20,y,48],[x,y,39],1.35,"brass");
      k.ball(handle(n),5,color);
      k.slide(i?"凹レンズの台":"凸レンズの台",handle(n),"a"+i,stops(11,j=>handle(j-5)));
    }
    const lo=-5-min(c,d),hi=5-max(c,d),joint=z=>[166,48-3.6*(z+(c+d)/2),23];
    for(const x of [X(0),X(1)])k.rod([x,23,-43],[166,48-3.6*(c+d)/2,23],1.8,"chrome");
    k.box(joint(0),22,11,17,"ceramic");
    if(lo<hi)k.slide("レンズ連結棒",joint(0),"a0",Array.from({length:hi-lo+1},(_,i)=>{
      const z=lo+i;return [...joint(z),c+5+z,d+5+z];
    }),{second:1});
    for(const [i,target]of [a,b].entries()){
      const x=X(i+2);
      k.box([x,107,0],3.8,172,59,"glass");
      for(const s of both)k.rod([x,21,s*29],[x,217,s*29],2.6,"slate");
      k.box([x,207,0],21,21,77,"dark");
      k.hoop([x,Y(target),0],7.3,1.85,"chalk",axis);
    }
    const head=sent?(305*t<41?22+88*305*t/41:110+112*(305*t-41)/88):110;
    k.rod([22,108,0],[min(head,110),108,0],1.7,"glow");
    if(sent)for(let i=1;i<=3;i++){
      if(head<X(i-1))break;
      const start=[X(i-1),Y(levels[i-1]),0],end=[X(i),Y(levels[i]),0];
      const part=clamp((head-X(i-1))/112);
      k.rod(start,along(start,end,part),1.8,"glow");
      if(part===1)k.ball(end,4,"glow");
    }
  });
})(window.ProbeLab);
