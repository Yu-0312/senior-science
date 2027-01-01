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

  solid("field-pendulum",(k,{v,q:[l,p],sent,t})=>{
    const side=v===1?-1:1,beats=both.map(s=>sqrt(l-(s===side?p:0))/10);
    const elapsed=sent?t*(beats[0]+beats[1]):0;
    const swing=elapsed<beats[0]?-1:1;
    const X=148,Y=q=>24+1.64*q,pivot=[X,24,14];
    k.view(22,30,[232,118,2],401);
    k.baseplate(239,214,392,119);
    for(const x of [65,235]){
      pedestal(k,x,19,-26,14,213);
      k.box([x,18,-26],17,11,16,"dark");
    }
    k.rod([65,18,-26],[235,18,-26],4,"steel");
    k.beam([X,18,-26],[X,18,14],7,8,"slate");
    k.rod([X,23,8],[X,23,19],3.5,"chrome");
    for(let i=0;i<=100;i+=5)k.box([52,Y(i),-22],i%10?8:16,1.4,1,"chalk");
    k.box([53,105,-24],22,177,4,"slate");
    const peg=d=>[235,Y(d),-15],stop=d=>[67,Y(d),-17],xp=X+3*side;
    k.box(peg(p),21,11,19,"hot");
    k.rod([235,Y(p),-16],[xp,Y(p),-16],3.2,"steel");
    k.rod([xp,Y(p),-16],[xp,Y(p),22],3,"brass");
    k.box(stop(l),22,11,17,"blue");
    k.slide("振り子の長さ",stop(l),"a0",stops(18,j=>stop(49+3*j)));
    k.slide("くぎの位置",peg(p),"a1",stops(10,j=>peg(4+4*j)));
    let bob=[X,Y(l),14];
    for(const s of both){
      const y=Y(s===side?p:0),r=Y(l)-y,a=.35*sqrt(1.64*l/r);
      const at=u=>[X+s*r*sin(a*u),y+r*cos(a*u),14];
      k.path(points(18,at),1.15,s===side?"sun":"ray");
      if(sent&&s===swing)bob=at(sin(pi*(s<0?elapsed/beats[0]:(elapsed-beats[0])/beats[1])));
    }
    const fulcrum=sent&&swing===side?[X,Y(p),14]:pivot;
    k.path([pivot,fulcrum,bob],1.4,"chalk");k.ball(bob,9,"blue");
    k.box([344,117,-9],108,192,41,"dark");
    for(const [i,time]of beats.entries()){
      const y=70+92*i,c=both[i]===side?"sun":"ray";
      dial(k,344,y,18,39,sent?clamp(elapsed-(i?beats[0]:0),0,time):null,c);
      k.arrow([344,y+18,24],[344+both[i]*20,y+18,24],1.6,c);
    }
  });

  solid("field-spring-measure-k",(k,{v,q:[l,r],sent,t})=>{
    const [a,b,target]=[[4,2,12],[1,3,18],[2,1,13]][v],X=x=>45+13*x;
    const right=sent?l+10+t*(r-l-10):r,force=(right-l-10)/(2/a+2/b);
    const center=X(l+5+2*force/a);
    k.view(13,21,[241,128,-2],467);
    k.baseplate(240,204,468,169);
    for(const z of [-19,19]){
      k.rod([27,190,z],[453,190,z],4,"chrome");
      for(const x of [27,453])k.box([x,195,z],9,17,13,"dark");
    }
    k.box([240,194,52],411,18,22,"steel");
    for(let j=0;j<=30;j++)k.box([X(j),184,50],1.5,2,j%5?10:18,"dark");
    for(const [i,edge]of [l,right].entries()){
      const x=X(edge),s=i?-1:1,c=i?"hot":"blue";
      k.box([x,189,0],26,20,54,"slate");
      k.box([x,152,0],15,71,25,c);
      k.rod([x,129,-14],[x,129,15],6,"brass");
      k.coil([x+s*7,129,0],[center-s*11,129,0],10,11,1.9,c);
      if(sent)k.arrow([center-s*11,105,0],[center-s*(11+force*4),105,0],1.65,c);
      const at=n=>[X(n),179,50];
      k.box(at(i?r:l),10,10,18,c);
      k.slide(i?"右ストッパー":"左ストッパー",at(i?r:l),"a"+i,stops(10,j=>at(i?21+j:j)));
    }
    k.rod([31,129,0],[449,129,0],2.2,"chrome");
    k.hoop([center,129,0],11,3.2,"ceramic");
    k.path([[center,140,0],[center,166,0],[center,166,50],[center,176,50]],1.75,"chalk");
    k.box([X(target),193,65],4,17,6,"glow");
    k.box([X(target),184,58],4,2,14,"glow");
    pedestal(k,240,64,-57,18,203);
    dial(k,240,64,-46,42,sent?force/14:null,"glow");
  });

  solid("field-thermo1",(k,{v,q:[side,h,q],sent,t})=>{
    const mass=[2,3,1][v],flow=v===2?-1:1;
    const drop=sent?h*min(1,2*t):h,heat=sent?q*max(0,2*t-1):0;
    const T=i=>[111+258*i,25,-56],limit=d=>[187+106*side,54+8*d,35];
    k.view(13,21,[241,119,-4],442);
    k.baseplate(240,218,456,145);
    k.rod([68,25,-56],[412,25,-56],4,"chrome");
    k.box(T(side),44,15,18,"mint");
    k.slide("かくはん槽",T(side),"a0",stops(2,T));
    for(const i of [0,1]){
      const x=111+258*i,c=i?"hot":"blue",s=i?-1:1;
      const a=side===i&&sent?.4*pi*drop:0;
      const P=x+65*s;
      pedestal(k,x,25,-56,12,217);
      k.rod([x,25,-56],[x,25,0],3,"steel");
      k.rod([x,25,0],[x,25,10],11,"dark");
      k.rod([x,25,5],[x,191,5],3,"chrome");
      k.rod([x,22,5],[x,34,5],12,c);
      k.rod([x,21,5],[x+11*cos(a),21,5+11*sin(a)],1.7,"chalk");
      k.path([[x,25,-14],[x,36,-14],[P,36,-14]],3,"steel");
      k.rod([P,36,-14],[P,36,14],3,"brass");
      k.rod([P,36,2],[P,36,8],11,"slate");
      k.rod([x,214,5],[x,202,5],54,c);
      k.hoop([x,142,5],51,3,c,[0,1,0]);
      k.rod([x,203,5],[x,155,5],47,"haze");
      k.lathe([x,214,5],[[0,0],[48,0],[52,6],[52,74],[48,74],[48,5],[0,5]],"glass");
      k.beam([x-35*cos(a),181,5-35*sin(a)],[x+35*cos(a),181,5+35*sin(a)],16,5,c);
      if(side===i){
        const y=54+8*drop;
        k.path([[x,25,16],[P,25,5],...points(8,j=>[P+s*11*sin(j*pi/2),36-11*cos(j*pi/2),5]),[P+s*11,y,5]],1.4,"chalk");
        k.rod([P+s*11,y-9,5],[P+s*11,y+11,5],10+2*mass,"mint");
        k.hoop([P+s*11,y-10,5],4,1.3,"chrome");
        k.rod(limit(0),limit(11),2.2,"slate");
        k.rod(limit(11),[limit(0)[0],216,35],2.2,"slate");
        k.box(limit(h),20,7,9,"mint");
        k.slide("落下距離",limit(h),"a1",stops(10,j=>limit(j+1)));
      }
      const delta=(side===i?mass*10*drop:0)-s*flow*heat;
      k.box([x,196,55],113,26,11,"dark");k.box([x-35,196,61],1.5,21,2,"chalk");
      if(sent)k.box([x-35+delta*.11,196,62],abs(delta)*.22,10,2,delta<0?"ray":"sun");
    }
    k.path([[158,183,5],[190,183,5],[190,183,-39],[290,183,-39],[290,183,5],[322,183,5]],9,"copper");
    k.box([240,140,-6],53,154,25,"slate");
    const bar=n=>[240,181-13*n/10,17];
    for(let j=0;j<8;j++){
      k.box([240,168-j*13,8],40,9,4,"dark");
      const f=clamp((sent?heat:q)/10-j);
      k.box([240-19*flow*(1-f),168-j*13,11],38*f,7,2,sent?"laser":"red");
    }
    k.hoop(bar(q),11,2.5,"red");k.slide("熱量目盛",bar(q),"a2",stops(8,j=>bar(10+10*j)));
    k.arrow([240-20*flow,198,12],[240+20*flow,198,12],2,"laser");
  });

  solid("field-surface-tension",(k,{v,q:[a,b],sent,t})=>{
    const [g1,g2,d]=[[30,45,0],[40,20,20],[30,30,-10]][v];
    const p=[4*g1/a,d+4*g2/b];
    k.view(18,18,[239,126,1],447);
    k.baseplate(240,205,449,165);
    for(const i of [0,1]){
      const x=104+272*i,s=i?-1:1,r=(i?b:a)*6.5,c=i?"hot":"blue";
      const tip=n=>[x-s*n*5.2,104+3.9*n,0];
      pedestal(k,x+s*86,104,0,14,204);
      k.rod([x+s*r,104,0],[240,104,0],6,"chrome");
      k.rod([x+s*(r-2),104,0],[x+s*(r+6),104,0],8,c);
      k.ball([x,104,0],r,"haze");
      k.hoop([x,104,0],r,1.3,c);
      k.hoop([x,104,0],r,.75,"glass",[1,0,0]);
      k.path(points(15,j=>[x+.87*r*cos(3.6+j*.89),104+.87*r*sin(3.6+j*.89),r*.48]),1.45,"chalk");
      k.rod([x,104,0],tip(i?b:a),1.8,c);k.ball(tip(i?b:a),4.5,c);
      k.slide(i?"泡 B の縁":"泡 A の縁",tip(i?b:a),"a"+i,stops(9,j=>tip(2+j)));
      k.rod([x+s*86,104,0],[x+s*86,57,0],3,"chrome");
      dial(k,x+s*86,52,9,35,sent?p[i]*min(1,2*t)/90:null,i?"sun":"ray");
    }
    const angle=sent?pi/2*clamp((t-.5)*3):0,grip=u=>[240+u*18*sin(angle),104-u*18*cos(angle),19];
    k.box([240,104,0],32,29,25,"brass");k.rod([240,104,12],[240,104,21],6,"dark");
    k.rod(grip(-1),grip(1),3.2,"mint");
    if(sent&&t>=5/6){
      if(abs(p[0]-p[1])<1e-8){
        for(const y of [137,146])k.rod([227,y,18],[253,y,18],2,"glow");
      }else{
        const s=Math.sign(p[0]-p[1]);
        k.arrow([240-41*s,139,18],[240+41*s,139,18],2,"glow");
        k.ball([240+s*23*clamp((t-5/6)*6),139,18],5,"sun");
      }
    }
  });

  solid("field-wave-types",(k,{v,q:[j,s],sent,t})=>{
    const [u,c]=[[[0,1,3,-1,-2,0,1,0],20],[[1,0,-1,-2,3,2,0,1],-10],[[0,-2,-1,1,-1,-2,1,0],30]][v];
    const X=i=>58+52*i,A=i=>X(i)+5.2*u[i],tip=i=>[X(i),62-10*u[i],-31];
    const du=u[j+1]-u[j],move=sent?Math.sign(c)*.44*t:0;
    k.view(11,17,[240,117,0],483);
    k.baseplate(240,210,477,165);
    k.box([240,112,-48],437,187,12,"dark");
    k.rod([29,62,-36],[451,62,-36],1,"slate");
    k.rod([26,133,7],[454,133,7],3.5,"chrome");
    for(const x of [26,454])pedestal(k,x,128,7,11);
    k.path(u.map((_,i)=>tip(i)),2.1,"blue");
    k.rod(tip(j),tip(j+1),2.7,"hot");
    for(let i=0;i<=7;i++){
      const c=i===j||i===j+1?"hot":"blue";
      k.rod([X(i),100,-39],[X(i),23,-39],.75,"slate");
      k.ball(tip(i),4.2,c);
      k.rod([X(i),114,-39],[A(i),133,7],1.15,"steel");
      k.ball([A(i),133,7],9,c);
    }
    const grip=i=>[(A(i)+A(i+1))/2,154,10],x=grip(j)[0],speed=n=>[240+12*n,186,49];
    k.path([[A(j),143,10],[A(j),154,10],[A(j+1),154,10],[A(j+1),143,10]],2,"hot");
    k.box(grip(j),19,8,9,"brass");
    k.slide("区間の選択",grip(j),"a0",stops(7,grip));
    k.box([240,187,36],390,42,18,"slate");
    for(let n=-15;n<=15;n++)k.box([240+12*n,191,47],1.4,n%5?5:12,2,n?"steel":"chalk");
    k.rod([240,168,49],[240,199,49],1.1,"chalk");
    k.rod(speed(-15),speed(15),1.9,"chrome");
    k.arrow(speed(0),speed(s),2,"sun");k.ball(speed(s),5,"hot");
    k.slide("速度ベクトル",speed(s),"a1",stops(31,j=>speed(j-15)));
    if(sent){
      const trail=i=>[X(i+move),62-10*u[i],-24],y=62-10*(u[j]+(.5-move)*du);
      k.rod(trail(j),trail(j+1),2.3,"glow");
      k.rod([X(j+.5),20,-23],[X(j+.5),102,-23],.95,"chalk");
      k.ball([X(j+.5),y,-23],5,"glow");
      k.rod([x,133,18],[x-5.2*move*du,133,18],2.5,"glow");
      k.ball([x-5.2*move*du,133,18],5.5,"glow");
      k.arrow([240,171,49],[240-12*c*du/10,171,49],1.8,"glow");
    }
  });

  solid("field-resonance-tube",(k,{v,q:[a,b,d,e],sent,t})=>{
    const [c,off,on]=[[340,425,850],[340,680,340],[320,200,400]][v];
    const lengths=[a,b,d],L=10+a+b+d;
    const edge=n=>[140+20*n,177,40],path=[edge(0)];
    k.view(17,23,[240,114,-10],447);
    k.baseplate(240,225,445,176,-9);
    for(const i of [0,1]){
      const x=i?415:65,f=i?on:off,color=i?"glow":"sun";
      pedestal(k,x,90,-6,17,224);
      k.rod([x,90,-6],[x,90,7],42,"dark");
      k.hoop([x,90,7],41,2.5,"chrome");
      k.arrow([x,90,9],[x+30,90,9],1.75,"chalk");
      k.box([x,148,-2],86,16,14,"slate");
      if(sent){
        const phase=4*pi*L*f*t/(100*c)+(t>=.5?e*pi:0);
        k.arrow([x,90,13],[x+30*cos(phase),90-30*sin(phase),13],2.25,color);
        const amp=abs(cos(phase/2));
        if(t===1&&amp>1e-8)k.box([x-39+39*amp,148,7],78*amp,10,5,color);
      }
    }
    for(const [i,distance]of lengths.entries()){
      const f=5*2**i,x=.5+i*3.2,left=edge(x),right=edge(x+2.4);
      const raised=([x,y,z])=>[x,y-8*f,z-6*f];
      const loop=[left,raised(left),raised(right),right];
      k.path(loop,7.8,distance?"blue":"slate");
      k.rod(left,right,7.8,distance?"slate":"blue");
      k.rod(path.at(-1),left,7.8,"blue");
      path.push(...(distance?loop:[left,right]));
      for(const p of [left,right])k.ball(p,10,"chrome");
      const valve=u=>[left[0]+(u?11:19),177+(u?-19:11),57];
      k.rod(left,[left[0],177,57],5,"brass");
      k.rod([left[0],177,57],valve(distance),3,"hot");k.ball(valve(distance),5,"hot");
      k.slide(["短い迂回管","中間の迂回管","長い迂回管"][i],valve(distance),"a"+i,stops(2,valve));
    }
    k.rod(path.at(-1),edge(10),7.8,"blue");path.push(edge(10));
    for(const x of [139,341])pedestal(k,x,181,40,11,224);
    k.rod([116,177,40],edge(0),17,"dark",11);
    k.hoop([116,177,40],14,2,"hot",[1,0,0]);
    const cap=f=>[347+13*f,177-51*f,40];
    k.path([[341,224,17],[341,199,17],[361,122,17]],3,"slate");
    k.rod([cap(e)[0],cap(e)[1],17],cap(e),2.8,"chrome");
    k.hoop(edge(10),9,2,"steel",[1,0,0]);
    k.rod([cap(e)[0]-6,cap(e)[1],40],cap(e),15,"brass");
    k.slide("管端キャップ",cap(e),"a3",stops(2,cap));
    if(sent){
      let dist=20*L*(1-abs(2*t-1));
      for(let j=1;j<path.length;j++){
        const a=path[j-1],b=path[j],u=Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2]);
        if(dist<=u+1e-7){
          k.ball(along(a,b,clamp(dist/u)),11.5,t<.5?"ray":"sun");break;
        }
        dist-=u;
      }
    }
  });

  solid("field-air-column-resonance",(k,{v,q:[a,h],sent,t})=>{
    const vol=[160,-180,216][v],mode=v===2?3:1;
    const Y=d=>203-1.85*d,R=n=>12.5*sqrt(n),r=R(a);
    const flow=sent?clamp(vol*t,-h*a,(90-h)*a):0;
    k.view(11,16,[239,117,0],456);
    k.baseplate(240,217,437,157);
    for(const i of [0,1]){
      const x=i?386:94,c=i?"hot":"blue",d=i?(a*h+flow)/a:h,show=!i||sent;
      const top=Y(clamp(d,0,90));
      k.rod([x,216,0],[x,206,0],65,"dark",60);
      k.hoop([x,36,0],r+1,2,"chrome",[0,1,0]);
      for(let j=10;j<90;j+=10)k.box([x-3,Y(j),r+3],j%20?7:13,1.5,1.3,"steel");
      if(show){
        k.rod([x,202.9,0],[x,min(202.9,top),0],r-.45,"water");
        k.hoop([x,top,0],r,1.65,c,[0,1,0]);
        if(i)k.hoop([x,Y(h),0],r+3,1.15,"blue",[0,1,0]);
      }
      k.lathe([x,206,0],[[0,0],[r+3,0],[r+3,170],[r,170],[r,3],[0,3]],"glass");
      if(sent){
        if(d>0&&d<90){
          const m=i?mode:1;
          const at=u=>[x+r*.65*sin(m*pi*u/2),top-(top-Y(90))*u,0];
          k.path(points(50,at),1.9,"glow");
          for(let n=0;n<m;n+=2)k.ball(at(n/m),3.5,"chalk");
        }else{
          for(const s of both)k.rod([x-15,96+s*15,r+5],[x+15,96-s*15,r+5],2.5,"laser");
        }
      }
    }
    const level=n=>[94,Y(n),r+5];
    k.ball(level(h),7,"blue");
    k.hoop(level(h),8,1.1,"chalk");
    k.slide("初めの水位",level(h),"a1",stops(21,j=>level(10+3*j)));
    // Match the measured vessels at every setting. With a rectangular
    // chamber of fixed depth, the full stroke and bore are reciprocal.
    const left=168,w=6.6*a,depth=pi*R(1)**2/6.6,z=.5*depth;
    const xc=left+w/2,right=left+w,high=Y(abs(vol)/a);
    const handle=n=>[left+6.6*n,Y(abs(vol)/n),z+5];
    const charge=vol>0?vol-flow:-flow,plunger=Y(charge/a);
    k.box([234,209,0],142,11,depth+8,"slate");
    if(charge>0)k.box([xc,(203+plunger)/2,0],w,203-plunger,depth,"water");
    for(const s of both){
      k.box([xc,(high+203)/2,s*(z+1)],w,203-high,2,"glass");
      k.box([xc+s*(w+2)/2,(high+203)/2,0],2,203-high,depth,"glass");
      k.rod([left,high,s*z],[right,high,s*z],1.4,"steel");
      k.rod([right,high,s*z],[right,203,s*z],2.2,"hot");
    }
    k.box([xc,plunger-2,0],w,4,depth,"rubber");
    k.box([xc,plunger-5,0],w-1.6,2,depth-1.6,"steel");
    k.rod([xc,plunger-6,0],[xc,plunger-35,0],3.6,"chrome");
    k.rod([xc-10,plunger-35,0],[xc+10,plunger-35,0],3.6,"chalk");
    k.path(points(40,u=>handle(4+16*u)),1.3,"brass");
    for(let n=4;n<=20;n+=2)k.ball(handle(n),2.5,"sun");
    k.ball(handle(a),7,"hot");
    k.slide("計量槽の取っ手",handle(a),"a0",stops(9,j=>handle(4+2*j)));
    k.path([[left+10,203,0],[left+10,210,0],[317,210,0],[317,196,0],[386-r,196,0]],3.1,"copper");
    const s=Math.sign(vol);
    k.arrow([318-12*s,152,6],[318+12*s,152,6],2.3,"sun");
  });

  solid("field-string-harmonic-spectrum",(k,{v,q:[force,x],sent,t})=>{
    const [m,n]=[[2,1],[3,2],[1,3]][v];
    const hz=[20*m*sqrt(force),20*n*sqrt(force)*50/(50-x)];
    const time=1.12*t/min(...hz),X=u=>44+5.5*u;
    k.view(14,16,[241,119,1],463);
    k.baseplate(240,213,466,128);
    for(const i of [0,1]){
      const y=57+i*93,c=i?"hot":"blue",l=i?x:0;
      for(const x of [43,315]){
        if(i)pedestal(k,x,48,-26,15,212);
        k.box([x,y,-12],18,43,30,"slate");
      }
      k.box([180,y,3],301,54,17,"wood");
      k.box([180,y,13],288,44,6,"dark");
      if(i)for(let j=0;j<=30;j+=2)k.box([X(j),y,17],1.9,42,1.5,"steel");
      k.rod([X(0),y,25],[X(50),y,25],1.15,"steel");
      k.rod([X(l),y,25],[X(50),y,25],1.65,c);
      k.box([X(50),y,22],7,47,13,"ceramic");
      k.box([X(l),y,22],8,48,12,c);
      if(!sent&&!i){
        const d=4*sqrt(force),pulse=n=>[X(4*(n+4)),y-16,30];
        k.path(points(24,u=>[X(d)-16+32*u,y-16*sin(pi*u)**2,30]),1.5,"chalk");
        k.ball(pulse(sqrt(force)-4),4.2,"chalk");
        k.slide("パルスの位置",pulse(sqrt(force)-4),"a0",stops(7,pulse));
      }
      if(!sent&&i){
        const top=j=>[X(j+(50-j)/(2*n)),y-15,31];
        k.path(points(64,u=>[X(l+u*(50-l)),y-15*sin(pi*n*u),30]),1.55,"sun");
        k.ball(top(l),4.3,"mint");
        k.slide("最初の腹",top(l),"a1",stops(31,top));
      }
      if(sent){
        const mode=i?n:m;
        const shape=f=>points(64,u=>[X(l+u*(50-l)),y+18*f*sin(u*pi*mode),29]);
        for(const s of both)k.path(shape(s),.8,"steel");
        k.path(shape(cos(2*pi*time*hz[i])),1.9,"glow");
        for(let j=1;j<mode;j++)k.ball([X(l+(50-l)*j/mode),y,29],3.5,"chalk");
      }
    }
    const fret=u=>[X(u),174,25],at=(j,r=38)=>[399+r*sin(pi*(j-3)/4),100-r*cos(pi*(j-3)/4),34];
    k.box(fret(x),11,13,19,"hot");k.slide("押弦フレット",fret(x),"a1",stops(31,fret));
    k.box([399,137,0],104,149,43,"slate");
    k.rod([399,100,-22],[399,100,26],54,"dark");
    k.hoop([399,100,27],53,2.8,"chrome");
    for(let j=0;j<7;j++)k.rod(at(j,42),at(j,49),1.7,"steel");
    const idx=sqrt(force)-4;
    k.rod(at(idx,-23),at(idx),4.3,"blue");k.ball(at(idx),6,"mint");
    k.rod([399,100,26],[399,100,41],9,"brass");
    k.slide("調弦つまみ",at(idx),"a0",stops(7,j=>at(j)));
    const goals=[[240,150],[480,640],[180,900]][v],scale=80/max(...hz,...goals);
    for(const i of [0,1]){
      const y=169+20*i,mark=359+goals[i]*scale;
      k.box([399,y,25],86,13,5,"dark");
      if(sent){
        const measured=min(1,hz[i]*time),length=scale*hz[i]*measured;
        k.box([359+length/2,y,29],length,7,3,i?"sun":"ray");
        k.rod([mark,y-7,32],[mark,y+7,32],1.4,"chalk");
      }
    }
  });

  solid("field-snell",(k,{v,q:[a,b],sent,t})=>{
    const n=[[1,1.5,1.33],[1.4,1,1.9],[1.9,1.4,1]][v];
    const legs=(x,y)=>[x,y-x,12-y].map((d,i)=>n[i]*Math.hypot(4,d));
    const X=d=>65+14*d,route=[[65,32,19],[X(a),88,19],[X(b),144,19],[233,200,19]];
    const durations=legs(a,b),total=durations.reduce((sum,u)=>sum+u),length=total*t;
    k.view(17,15,[240,119,4],437);
    k.baseplate(240,217,436,137);
    k.box([149,207,0],211,15,84,"dark");
    for(const [i,r]of n.entries()){
      const y=60+56*i;
      k.box([149,y,0],196,55.5,70,r>=1.7?"water":r>1?"haze":"glass");
      k.box([53,y,0],4,51,72,r>=1.7?"blue":r>1?"slate":"steel");
    }
    for(const i of [0,1]){
      const y=88+56*i,at=u=>[X(u),y,45];
      k.rod(at(-.6),at(12.6),2.2,"chrome");
      for(let j=0;j<=12;j++)k.box([X(j),y+7,39],1.6,7,3,"steel");
      k.rod(route[i+1],at(i?b:a),2.2,"slate");
      k.ball(at(i?b:a),8,i?"hot":"blue");
      k.slide(i?"下の交点":"上の交点",at(i?b:a),"a"+i,stops(13,at));
    }
    k.path(route,1.6,"chalk");
    for(const p of route)k.ball(p,4.8,"brass");
    if(sent){
      let remaining=length;
      for(const [i,u]of durations.entries()){
        const spot=along(route[i],route[i+1],clamp(remaining/u));
        k.rod(route[i],spot,2.4,"glow");
        if(remaining<=u+1e-8){k.ball(spot,6.5,"glow");break}
        remaining-=u;
      }
    }
    k.box([353,126,0],149,180,27,"slate");
    k.arrow([313,57,17],[411,57,17],2,"blue");
    k.arrow([294,179,17],[294,71,17],2,"hot");
    for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++){
      const x=360+37*dx,y=127-37*dy,valid=a+dx>=0&&a+dx<=12&&b+dy>=0&&b+dy<=12;
      const other=legs(a+dx,b+dy).reduce((sum,u)=>sum+u);
      const lit=sent&&valid&&(t===1||length>=other);
      k.box([x,y,16],33,33,6,"dark");
      if(valid)k.box([x,y,21],26,26,6,!dx&&!dy?"chalk":!lit?"slate":other<total-1e-8?"glow":other>total+1e-8?"laser":"steel");
      if(lit&&(dx||dy)){
        k.box([x,y,25],16,3,2,"rubber");
        if(other>total+1e-8)k.box([x,y,25],3,16,2,"rubber");
        if(abs(other-total)<1e-8)k.box([x,y+6,25],16,3,2,"rubber");
      }
    }
  });

  solid("field-lens-displacement",(k,{v,q:[p,h],sent,t})=>{
    const [s,y,f]=[[20,-2,12],[30,4,10],[24,3,12]][v],O=242;
    const X=u=>O-5.5*u,Y=u=>109-6*u,left=X(p),right=X(-s);
    const q=f*p/(p-f),a=-h*s/p,b=h*(1-s/f);
    k.view(-29,13,[238,120,0],455);
    k.baseplate(239,219,452,142);
    for(const z of [-18,18])k.rod([28,203,z],[448,203,z],5,"chrome");
    for(const x of [30,446])k.box([x,205,0],13,26,51,"dark");
    for(const x of [left,O,right])k.box([x,201,0],28,20,58,x===left?"blue":"slate");
    for(let j=14;j<=36;j++)k.box([X(j),214,42],1.8,7,j%5?8:16,"steel");
    const carriage=u=>[X(u),195,28],source=u=>[left,Y(u),0];
    k.rod([left,195,-14],[left,70,-14],3,"chrome");
    k.rod([left,Y(h),-14],source(h),4,"slate");
    k.ball(source(h),7,"blue");
    k.slide("光源スライド",carriage(p),"a0",stops(23,j=>carriage(14+j)));
    k.slide("光源の高さ",source(h),"a1",stops(11,j=>source(j-5)));
    k.rod([O,195,0],[O,161,0],4.5,"steel");
    k.hoop([O,109,0],53,3.8,"blue",[1,0,0]);
    k.ball([O,109,0],9,"haze",52,52);
    k.box([right,108,0],4,166,119,"glass");
    for(const z of both)k.rod([right,25,z*59],[right,191,z*59],2.5,"steel");
    k.box([right,190,0],8,6,122,"dark");
    k.hoop([right,Y(y),0],9,2,"hot",[1,0,0]);
    const enter=sent?min(1,2*t):1,travel=max(0,2*t-1);
    const center=[O,109,0],upper=[O,Y(h),0],spot=[right,Y(a),0];
    k.rod(source(h),along(source(h),center,enter),1.3,"ray");
    if(sent){
      k.rod(source(h),along(source(h),upper,enter),1.35,"glow");
      k.rod(center,along(center,spot,travel),1.25,"ray");
      k.rod(upper,along(upper,[right,Y(b),0],travel),1.35,"glow");
      for(const z of both){
        const edge=[O,109,30*z],dest=[right,Y(a),30*z*(1-s/q)];
        k.rod(source(h),along(source(h),edge,enter),.8,"chalk");
        k.rod(edge,along(edge,dest,travel),.8,"chalk");
      }
      if(travel===1){
        const spread=30*abs(1-s/q);
        if(spread>1e-8)k.hoop(spot,spread,1.4,"glow",[1,0,0]);
        k.ball(spot,3.8,"ray");
      }
    }
  });

  solid("field-grating",(k,{v,q:[m,n],sent,t})=>{
    const [w,gap]=[[600,.5],[450,.75],[650,1.25]][v],s=m*w/2000,r=m*n*gap/w;
    const X=117,Y=153,at=u=>[X+135*sqrt(max(0,1-u*u)),Y-135*u,0];
    const ratio=sent?s*min(1,s>.9?t:2*t):0,detector=at(min(.9,ratio));
    k.view(26,24,[240,121,-2],459);
    k.baseplate(240,213,456,193);
    // Rulings run along z. The detector sweeps the perpendicular x-y plane.
    k.box([59,Y,0],51,119,61,"slate");
    k.box([84,Y,0],5,118,51,"dark");
    k.box([91,Y,0],10,n*.16,26,"ray");
    k.box([X,Y,0],5,115,91,"glass");
    for(const z of both)k.box([X,153,z*47],9,121,7,"dark");
    for(const y of [93,212])k.box([X,y,0],11,6,97,"steel");
    for(let i=0;i<28;i++){
      const dy=4*i-54,lit=abs(dy)<n*.08;
      k.rod([X+4,Y+dy,-43],[X+4,Y+dy,43],.9,lit?"glow":"steel");
      if(lit&&i%2===0)k.rod([96,Y+dy,0],[X,Y+dy,0],1.05,"ray");
    }
    const stop=N=>[X,Y-N*.08,50];
    for(const s of both)k.box([X,Y+s*n*.08,0],18,6,101,"hot");
    k.slide("照射幅",stop(n),"a1",stops(14,j=>stop(50*(j+1))));
    k.path(points(32,j=>at(.9*j)),3.2,"steel");
    for(const u of [0,.9]){
      const p=at(u);
      k.rod([p[0],p[1],-3],[p[0],p[1],-18],3,"steel");
      pedestal(k,p[0],p[1],-18,10,212);
    }
    k.ball(detector,10,ratio>.9?"laser":"blue");
    if(sent)k.rod([X,Y,0],detector,1.8,ratio>.9?"laser":"ray");
    const order=j=>[154+33*j,201,67];
    k.box([203,206,67],131,11,27,"dark");
    for(let j=0;j<4;j++)k.ball(order(j),6,"steel");
    k.box(order(m-1),20,14,22,"blue");
    k.slide("回折次数",order(m-1),"a0",stops(4,order));
    k.box([365,132,0],164,160,32,"slate");
    k.box([365,129,17],148,137,5,"dark");
    k.rod([297,172,21],[433,172,21],1.2,"steel");
    k.rod([365,68,21],[365,176,21],.8,"steel");
    if(sent&&s<=.9&&t>.5){
      const sinc=x=>abs(x)<1e-7?1:(sin(pi*x)/(pi*x))**2;
      for(const i of [-1,1,0])k.path(points(88,u=>{
        const f=u*(2*t-1),x=(2*f-1)*(1.4+r/2);
        const height=i?sinc(x-i*r/2):sinc(x-r/2)+sinc(x+r/2);
        return [297+136*f,172-47*height,i?24:27];
      }),1.6,i?i>0?"sun":"ray":"chalk");
    }
    if(sent){
      k.box([298+67*min(1,ratio/1.3),187,21],134*min(1,ratio/1.3),5,3,ratio>.9?"laser":"glow");
      k.box([298+134*.9/1.3,187,23],2.5,11,3,"hot");
    }
  });

  solid("field-camera-exposure",(k,{v,q:[q,y,time],sent,t})=>{
    const [sky,sea,h,target]=[[8,2,3,12],[2,4,5,10],[8,1,4,8]][v];
    const filters=[2,4,8,-2,-4,-8],index=filters.indexOf(q),Y=j=>48+16*j;
    const rows=(a,b)=>[168,(Y(a)+Y(b))/2,-12];
    k.view(14,14,[237,119,0],438);
    k.baseplate(240,213,458,126);
    k.box([184,116,-22],299,191,42,"dark");
    k.box(rows(0,h),139,16*h,25,sky>sea?"blue":"slate");
    k.box(rows(h,8),139,16*(8-h),25,sky>sea?"slate":"blue");
    k.ball([207,65,4],10,"sun",10,3);
    for(let j=0;j<3;j++)k.rod([127+13*j,Y(h)+12+12*j,3],[226-9*j,Y(h)+12+12*j,3],1.5,"ray");
    for(const x of [94,242])k.path([[x,44,-3],[x,44,25],[x,180,25],[x,180,-3]],3.5,"steel");
    const upper=q>0?0:y,lower=q>0?y:8,edge=i=>[168,Y(i),31];
    k.box([168,112,25],147,128,4,"glass");
    for(let j=1;j<abs(q);j*=2)k.box([168,(Y(upper)+Y(lower))/2,20-j*3],143,16*(lower-upper),1,"smoke");
    k.rod([94,Y(y),30],[242,Y(y),30],1.9,"hot");
    k.box(edge(y),23,11,11,"brass");k.slide("境界スライダー",edge(y),"a1",stops(7,i=>edge(i+1)));
    const filter=i=>[64,48+26*i,16];
    for(let j=0;j<6;j++){
      const z=filter(j)[1],s=j<3?-1:1;
      k.box([64,z,8],40,24,11,j===index?"blue":"slate");
      k.arrow([55,z-6*s,16],[55,z+6*s,16],1,"chalk");
      for(let r=0;r<=j%3;r++)k.rod([64+6*r,z-6,16],[64+6*r,z+6,16],1.4,"dark");
    }
    k.slide("フィルター",filter(index),"a0",stops(6,filter));
    for(let i=0;i<8;i++){
      const z=Y(i+.5),filtered=q>0?i<y:i>=y;
      const amount=(i<h?sky:sea)*time*t/(filtered?abs(q):1);
      k.box([286,z,4],68,13,8,"slate");
      if(sent){
        const d=min(64,40*amount/target);
        k.box([254+d/2,z,10],d,9,3,amount===target?"glow":amount>target?"laser":"ray");
      }
    }
    k.rod([294,48,13],[294,176,13],.9,"chalk");
    const dialAt=(n,r=43)=>[399+r*sin(pi*n/6),111-r*cos(pi*n/6),23];
    pedestal(k,399,111,-21,23,212);
    k.rod([399,111,-22],[399,111,15],56,"dark");k.hoop([399,111,16],55,2.5,"steel");
    for(let n=1;n<=12;n++)k.rod(dialAt(n,47),dialAt(n,51),1.5,"steel");
    k.rod(dialAt(0,0),dialAt(time),2.5,"blue");
    k.ball(dialAt(time),5,"blue");k.slide("露光時間",dialAt(time),"a2",stops(12,j=>dialAt(j+1)));
    if(sent){
      const end=dialAt(time*t);
      k.rod([399,111,29],[end[0],end[1],29],2.5,"glow");
    }
    k.rod([399,111,15],[399,111,31],6.5,"brass");
  });

  solid("field-damped-oscillation",(k,{v,q:[d,p],sent,t})=>{
    const [A,ref,end]=[[16,1.5,-2],[16,1.6,9],[25,3.6,-12.8]][v];
    const ratio=p/100,loss=-Math.log(ratio),span=sent?4*t:d;
    const disp=q=>Math.exp(-loss*q)*(cos(pi*q)+loss/pi*sin(pi*q));
    const Y=q=>110-51*q,X=q=>179+62*q;
    const mass=Y(sent?disp(span/d):1),marker=(a,r)=>[X(a),Y(-r/100),28];
    k.view(14,14,[239,116,2],446);
    k.baseplate(240,214,446,133);
    for(const x of [45,130]){
      pedestal(k,x,19,-18,13,213);
      k.rod([x,19,-18],[x,19,9],4,"chrome");
    }
    k.rod([45,19,9],[130,19,9],5,"slate");
    k.coil([86,21,9],[86,mass-13,9],13,7,1.6,"copper");
    k.rod([86,mass-12,9],[86,mass+12,9],22,"blue");
    k.hoop([86,mass,9],22,1.6,"chrome",[0,1,0]);
    k.rod([86,213,9],[86,200,9],30,"dark");
    k.lathe([86,200,9],[[27,0],[27,164],[25,164],[25,0]],"glass");
    k.rod([86,199,9],[86,39,9],24.5,"haze");
    k.hoop([86,36,9],26,2.2,"chrome",[0,1,0]);
    k.rod([86,mass+11,9],[86,mass+15,9],24,"brass");
    const damper=n=>[131,180-(n-40)*1.97,6];
    k.path([[112,180,6],damper(40),damper(95),[112,71,6]],2.8,"slate");
    k.box(damper(p),13,10,16,"blue");
    k.slide("振幅保持率",damper(p),"a1",stops(12,j=>damper(40+5*j)));
    k.box([305,119,-8],289,188,46,"slate");
    k.box([305,109,16],270,141,5,"dark");
    for(let j=0;j<=4;j++)k.rod([X(j),43,20],[X(j),176,20],.85,"steel");
    k.rod([X(0),110,20],[X(4),110,20],1.1,"steel");
    k.path(points(sent?128:32,u=>[X(span*u),Y(disp(span*u/d)),23]),1.7,"ray");
    k.hoop([X(ref),Y(end/A),26],8,1.95,"hot");
    k.hoop(marker(d,p),7,1.6,"blue");
    const at=j=>[X(j),193,24];
    k.rod(at(.3),at(1.5),2.3,"steel");
    k.box(at(d),11,13,15,"blue");k.slide("半周期目盛",at(d),"a0",stops(13,j=>at(.3+.1*j)));
    if(sent){
      k.ball([X(span),mass,26],4.5,"glow");
      for(let j=2;j*d<=span+1e-7;j++)k.ball([X(j*d),Y((-ratio)**j),24],3.2,"glow");
      for(const s of both)k.path(points(36,u=>[X(span*u),Y(s*ratio**(span*u/d)*Math.hypot(1,loss/pi)),22]),1.15,"steel");
    }
  });

  solid("field-resonance-phase-lag",(k,{v,q:[p,q],sent,t})=>{
    const delay=[2,3,5][v],end=sent?12*t:0,theta=j=>(j-delay)*pi/6;
    const at=(j,r,z=16)=>[144+r*sin(pi*j/6),110-r*cos(pi*j/6),z];
    const Y=a=>110-49*sin(theta(a));
    k.view(18,16,[238,117,0],433);
    k.baseplate(240,221,438,135);
    pedestal(k,144,110,-28,32,220);
    k.rod([144,110,-32],[144,110,7],99,"slate");
    k.rod([144,110,7],[144,110,10],93,"dark");
    for(let j=0;j<12;j++)k.rod(at(j,37,11),at(j,93,11),1.15,"steel");
    for(const [i,j]of [p,q].entries()){
      const r=i?47:84,color=i?"hot":"mint",s=i?-1:1,grip=n=>at(n,r,20);
      k.hoop([144,110,13],r,2.1,"steel");
      for(let n=0;n<12;n++)k.rod(at(n,r,13),at(n,r,16),3,n%3?"dark":"chrome");
      k.rod(at(j,r,12),at(j,r,22),8,color);
      k.rod(at(j,r,24).map((d,k)=>k?d:d-4),at(j,r,24).map((d,k)=>k?d:d+4),1.15,"chalk");
      if(!i)k.rod(at(j,r,24).map((d,k)=>k===1?d-4:d),at(j,r,24).map((d,k)=>k===1?d+4:d),1.15,"chalk");
      k.slide(i?"負の衝撃ピン":"正の衝撃ピン",grip(j),"a"+i,stops(12,grip));
      const x=i?408:289;
      k.box([x,126,-29],27,188,25,"slate");
      k.arrow([x,110+s*5,-13],[x,110-s*52,-13],2,color);
      if(sent&&j<=end){
        const a=cos(theta(j)),height=Y(j);
        k.rod([x-14,height+14*a,-8],[x+14,height-14*a,-8],1.8,"chalk");
        k.ball([x,height,-6],5,color);
        k.hoop(at(j,r,23),10,1.9,"chalk");
      }
    }
    k.rod([144,110,8],[144,110,36],10,"brass");
    k.arrow([144,110,31],at(end,94,31),1.85,"sun");
    const y=Y(end);
    k.rod([349,31,8],[349,213,8],3,"chrome");
    k.rod([349,212,8],[349,220,8],21,"dark");
    k.coil([349,y+9,8],[349,211,8],12,7,1.8,"brass");
    k.rod([349,y-11,8],[349,y+11,8],24,"blue");
    k.rod([349,y,8],[349,y,34],4,"steel");
    if(sent){
      const velocity=cos(theta(end));
      k.arrow([349,y,34],[349,y-40*velocity,34],1.9,"glow");
      for(const [i,j]of [p,q].entries()){
        if(end>=j&&end<j+.7){
          const s=i?-1:1;
          k.arrow([372,y+26*s,35],[372,y-26*s,35],2.8,i?"sun":"glow");
        }
      }
    }
  });

  solid("field-bernoulli",(k,{v,q:[H,h],sent,t})=>{
    const gates=[[[4,4],[6,1.5]],[[4,7],[8,4]],[[2,3],[4,0]]][v];
    const X=x=>158+23*x,Y=h=>196-14*h,seal=sent?min(1,4*t):0;
    k.view(27,22,[241,124,1],477);
    k.baseplate(240,216,461,165);
    k.box([88,205,0],123,19,128,"dark");
    k.box([88,(Y(H)+196)/2,0],114,H*14,118,"water");
    k.box([88,107,0],119,178,124,"glass");
    k.box([88,Y(H),0],114,1.6,118,"blue");
    for(let j=1;j<=12;j++)k.box([42,Y(j),63],j%2?8:17,1.4,1.5,"chalk");
    const level=n=>[90,Y(n),64],nozzle=n=>[154,Y(n),0];
    k.box(level(H),23,10,15,"blue");
    k.slide("水位マーカー",level(H),"a0",stops(10,j=>level(j+3)));
    k.rod([141,Y(h),0],[158,Y(h),0],7,"brass");
    k.hoop(nozzle(h),8,2,"hot",[1,0,0]);
    k.box([148,Y(h)-17*seal,0],3.5,14,16,"dark");
    k.slide("流出口",nozzle(h),"a1",stops(10,j=>nozzle(1+j)));
    k.box([303,205,0],287,19,92,"slate");
    for(let i=0;i<=12;i++)k.box([X(i),195,37],1.6,2,11,"chalk");
    for(const [x,y]of gates){
      const cx=X(x),cy=Y(y);
      if(y===0){
        k.hoop([cx,cy,0],12,2.5,"chrome",[0,1,0]);
      }else{
        k.rod([cx,195,-12],[cx,cy,-12],2.5,"brass");
        k.rod([cx,195,-12],[cx,192,-12],8,"dark");
        k.hoop([cx,cy,0],12,2.3,"chrome",[1,0,0]);
      }
    }
    if(sent){
      k.rod([128,Y(H),51],[128,Y(H+(h-H)*seal),51],2,"glow");
      if(H<=h&&t>.5){
        const w=15*(2*t-1);
        for(const s of both)k.rod([193-w,Y(h)-s*w,0],[193+w,Y(h)+s*w,0],2,"laser");
      }
      if(H>h&&t>.25){
        const far=2*sqrt(h*(H-h))*(t-.25)/.75;
        const at=x=>[X(x),Y(h-x*x/(4*(H-h))),0];
        k.path(points(44,u=>at(u*far)),2.8,"ray");
        k.ball(at(far),4.5,"glow");
        for(const [x]of gates)if(x<=far+1e-9)k.ball(at(x),4,"glow");
      }
    }
  });

  solid("field-thermal-expansion",(k,{v,q:[u,w],sent,t})=>{
    const a=[15,20,25][v],temp=sent?[u*clamp(t/.34),w*clamp((t-.5)/.34)]:[0,0];
    const gap=[.05*a*temp[0]-20,1.2*temp[1]-.08*a*temp[0]];
    const seat=gap[0]>=-1e-8?198:161;
    const y0=sent?129+(seat-129)*clamp((t-.34)/.16):129;
    const y1=sent?68+(seat-(gap[1]<-1e-8?36:0)-68)*clamp((t-.84)/.16):68;
    const x=133,z=0;
    k.view(16,28,[236,128,0],464);
    k.baseplate(239,220,452,225);
    k.rod([x,218,z],[x,208,z],71,"dark",67);
    k.rod([x,208,z],[x,165,z],40.016,"steel");
    k.hoop([x,165,z],38.3,1.6,"chrome",[0,1,0]);
    k.rod([x,166,z],[x,165,z],12,"slate");
    for(const dx of both)k.rod([x+99*dx,217,z],[x+99*dx,41,z],3.5,"chrome");
    // A calibrated heating plate accepts either sleeve. Identical settings
    // share a tile, with two staggered index pins so both remain reachable.
    k.box([354,125,-5],209,187,37,"slate");
    const tile=n=>[276+39*(n%5),53+35*Math.floor(n/5),14];
    for(let j=0;j<25;j++){
      const [tx,ty]=tile(j);
      k.box([tx,ty,17],34,30,6,["dark","steel","copper","brass","hot"][Math.floor(j/5)]);
      k.hoop([tx,ty,21],11,1.4,"slate");
    }
    for(const i of [0,1]){
      const d=i?w:u,ratio=1+(i?15:a)*temp[i]*1e-6;
      const R=(i?84:64)*ratio,r=(i?64:40)*ratio,y=i?y1:y0,c=i?"hot":"blue";
      k.lathe([x,y,z],[[r,2],[r+2,0],[R-2,0],[R,2],[R,28],[R-2,30],[r+2,30],[r,28],[r,2]],i?"brass":"steel");
      k.hoop([x,y-29,z],r+1.8,1.1,"chrome",[0,1,0]);
      k.hoop([x,y-16,z],R+1.5,1.65,c,[0,1,0]);
      if(i===1||y<y1-31||y>y1+31){
        for(const dx of both)k.rod([x+99*dx,y-5,z],[x+(R+1)*dx,y-5,z],2.4,"dark");
      }
      const pin=j=>{
        const [a,b]=tile(j);return [a+(i?7:-7),b,27];
      };
      const pad=[0,4,24,20].map(j=>[...pin(j),j%5,Math.floor(j/5)]);
      k.ball(pin(d/5),6.3,c);k.hoop(pin(d/5),6.5,.9,"chalk");
      k.pad(i?"外輪の加熱":"内輪の加熱",pin(d/5),"a"+i,pad,{columns:5});
      const cx=108+141*i,needle=gap[i]*(i?.29:.51);
      k.box([cx,192,99],134,46,17,"slate");
      k.box([cx,192,109],126,35,4,"dark");
      for(let j=-3;j<=3;j++)k.box([cx+j*18,184,112],1.4,j?6:10,2,"steel");
      k.box([cx,194,113],2,29,2,c);
      if(sent){
        k.box([cx+needle/2,198,115],abs(needle),6,3,needle>=0?"glow":"laser");
        k.ball([cx+needle,198,118],4,needle>=0?"glow":"laser");
      }
    }
  });

  solid("field-u-tube-manometer",(k,{v,q:[s,m],sent,t})=>{
    const [ratio,full,test]=[[2,800,400],[4,1000,630],[1,1520,640]][v];
    const pressure=sent?test*min(1,2*t)+(full-test)*max(0,2*t-1):0;
    const travel=p=>p/(10*(s+1/ratio)),reading=travel(pressure),testPos=travel(test);
    const scale=.86,zero=105,now=min(100,reading),R=11*sqrt(ratio),top=zero+scale*now/ratio,c=sqrt(1-s*s);
    const axis=(u,d=100)=>[199+scale*d*sqrt(1-u*u),zero-scale*d*u,5];
    const at=d=>axis(s,d),normal=[c,-s,0];
    k.view(14,13,[241,122,0],425);
    k.baseplate(240,227,410,133);
    k.rod([99,207,5],[99,top,5],R,"water");
    k.lathe([99,207,5],[[R,0],[R+3,0],[R+3,164],[R,164],[R,0]],"glass");
    k.hoop([99,top,5],R,.95,"glow",[0,1,0]);
    k.rod([99,46,5],[99,38,5],R+6,"dark");
    k.arrow([99,12,5],[99,12+(sent?25*pressure/full:25),5],2.2,"sun");
    const bend=[[99,207,5],[199,207,5],at(0)];
    for(const [radius,mat,length]of [[11,"water",now],[14,"glass",100]]){
      k.rod(bend[0],bend[1],radius,mat);
      k.rod(bend[1],bend[2],radius,mat);
      k.rod(bend[2],at(length),radius,mat);
      for(const point of bend)k.ball(point,radius,mat);
    }
    for(const x of [99,199])k.box([x,220,5],39,11,40,"slate");
    for(let j=0;j<=100;j+=10){
      const [x,y]=at(j);
      k.rod([x-s*15,y-c*15,5],[x-s*22,y-c*22,5],1.1,"steel");
    }
    k.hoop(at(100),15,2.5,"hot",normal);
    k.hoop(at(m),17,2.4,"blue",normal);
    k.slide("管の仰角",at(100),"a0",stops(9,j=>axis(.1*(1+j))));
    k.slide("管の目印",at(m),"a1",stops(17,j=>at(10+5*j)));
    if(sent){
      k.hoop(at(now),11,2.2,reading>100+1e-8?"laser":"chalk",normal);
      if(t>=.5){
        k.ball(at(min(100,testPos)),4.7,testPos>100+1e-8?"laser":"glow");
        k.hoop([99,zero+scale*min(100,testPos)/ratio,5],R+4,1.2,"glow",[0,1,0]);
      }
    }
    k.rod([99,zero,-27],[302,zero,-27],1,"steel");
    pedestal(k,374,99,-8,24,226);
    dial(k,374,99,3,46,sent?pressure/full:null,"sun");
    k.path([[99,36,5],[99,36,-37],[374,36,-37],[374,99,-37],[374,99,-3]],2.3,"copper");
  });

  solid("field-newton-cooling",(k,{v,q:[room,d],sent,t})=>{
    const [first,A,B,r]=[[84,36,28,.5],[4,32,34,.5],[80,52,43,.75]][v];
    const temp=time=>room+(first-room)*r**(time/5);
    const elapsed=sent?(d+5)*t:0,z=17;
    const X=time=>398+8*time,Y=T=>172-1.6*T,thermo=T=>[35,172-3.1*T,61];
    k.view(15,15,[245,119,-1],456);
    k.baseplate(240,218,458,151);
    for(const x of [39,177])k.box([x,117,-5],6,179,95,"slate");
    k.box([108,205,-5],148,22,99,"dark");
    k.box([108,31,-5],148,13,99,"steel");
    // Keep the two liquid columns either side of the recording drum.
    // The room setting has its own 0–40 °C scale, distinct from the trace.
    k.box([41,116,49],38,163,10,"dark");
    k.rod([35,184,61],[35,43,61],7,"glass");
    k.rod([35,184,61],thermo(room),3.8,"laser");
    k.ball([35,184,61],8.5,"red");
    k.hoop(thermo(room),9,2.1,"red",[0,1,0]);
    k.slide("室温の設定",thermo(room),"a0",stops(21,j=>thermo(2*j)));
    for(let j=0;j<=40;j+=5)k.box([52,172-j*3.1,61],j%10?6:11,1.9,2,"chalk");
    k.rod([125,194,-4],[125,155,-4],30,"slate");
    k.rod([125,155,-4],[125,87,-4],26,"haze");
    k.box([108,117,-7],145,180,97,"glass");
    k.rod([125,154,-4],[125,96,-4],23,first>room?"copper":"blue");
    k.hoop([125,87,-4],25,2.9,"steel",[0,1,0]);
    k.rod([125,115,-4],[125,40,-4],3,"chrome");
    k.path([[125,40,-4],[125,12,-4],[219,12,-4],[219,43,-4]],2.4,"dark");
    k.box([171,112,49],16,165,10,"dark");
    k.rod([171,178,61],[171,32,61],7,"glass");
    k.rod([171,178,61],[171,Y(temp(elapsed)),61],4,"glow");
    k.box([320,122,-9],264,188,45,"slate");
    k.box([320,108,14],252,149,5,"dark");
    for(let j=-25;j<=5;j+=5)k.rod([X(j),39,z],[X(j),174,z],.9,"steel");
    k.rod([198,Y(room),20],[438,Y(room),20],1.2,"laser");
    // 放在樣品架前的捲筒決定記錄紙起點，紙上的垂直線才是實際時間座標。
    const hub=[118,165,73];
    const spool=n=>[118+37*sin(rad(12*(n-13))),165-37*cos(rad(12*(n-13))),73];
    k.rod([118,165,42],[118,165,65],44,"slate");
    k.rod([118,165,65],[118,165,68],41,"dark");
    for(let n=1;n<=25;n++)k.ball(spool(n),n%5?1.6:2.25,n%5?"steel":"chalk");
    k.rod(hub,spool(d),2.3,"ray");k.ball(spool(d),6,"blue");
    k.ball(hub,6,"brass");
    k.slide("記録紙リール",spool(d),"a1",stops(25,j=>spool(j+1)));
    k.ball([X(-d),Y(first),25],5,"blue");
    k.rod([X(-d),Y(first),23],[X(-d),186,23],1,"blue");
    for(const [i,target]of [A,B].entries())k.hoop([X(5*i),Y(target),26],7.2,1.8,"hot");
    if(sent){
      const at=u=>[X(u-d),Y(temp(u)),25];
      k.path(points(60,j=>at(elapsed*j)),1.55,"glow");
      k.ball(at(elapsed),4,"glow");
      for(const j of [d,d+5])if(elapsed>=j)k.ball(at(j),3.7,"glow");
    }
  });

  solid("field-echo-ultrasound",(k,{v,q:[p,q],sent,t})=>{
    const [c,ref,a,b]=[[2,15,23,31],[4,7,16,13],[3,10,16,18]][v],lag=ref-24/c;
    const depths=[(2*p+q)/3,(p+2*q)/3],times=depths.map(d=>lag+2*d/c);
    const elapsed=max(...times)*t,Y=d=>57+3.1*d,X=time=>299+3.05*time;
    k.view(18,17,[241,117,-2],459);
    k.baseplate(240,217,460,145);
    k.box([152,207,0],243,17,122,"dark");
    k.box([152,128,0],228,142,108,"haze");
    k.beam([38,Y(p),0],[266,Y(q),0],4,89,"blue");
    // A ruler on the specimen face shows how the two pin heights
    // interpolate at the probes, without revealing the travel time.
    k.beam([38,Y(p),57],[266,Y(q),57],3.4,3,"ray");
    for(let j=1;j<12;j++){
      const x=38+19*j,y=Y(p+(q-p)*j/12);
      if(j%4)k.rod([x,y-2,59],[x,y+2,59],.75,"blue");
      else{
        k.rod([x,y,0],[x,y,57],1.5,"chrome");
        k.hoop([x,y,59],5.5,1.45,"chalk");
      }
    }
    for(const i of [0,1]){
      const x=i?266:38,tip=d=>[x,Y(d),57];
      k.rod(tip(0),tip(45),2,"chrome");
      for(let j=0;j<=45;j+=3)k.box([x+(i?-1:1)*8,Y(j),55],j%15?7:13,1.5,1.2,"steel");
      k.rod([x,Y(i?q:p),40],tip(i?q:p),3,"brass");
      k.ball(tip(i?q:p),8,"blue");
      k.slide(i?"散乱帯の右端":"散乱帯の左端",tip(i?q:p),"a"+i,stops(13,j=>tip(6+3*j)));
    }
    k.box([372,126,-3],173,179,40,"slate");
    for(const i of [0,1]){
      const x=114+76*i,y=99+78*i,d=depths[i],h=Y(d),duration=times[i]-lag;
      k.rod([x,57,0],[x,31,0],16,"steel");
      k.rod([x,34,0],[x,27,0],15,"dark");
      k.hoop([x,53,0],16,2,"blue",[0,1,0]);
      k.path([[x,27,0],[x,14,-28*i],[328+i*80,14,-28*i],[328+i*80,42,-6]],2.1,"dark");
      k.box([372,y-16,19],160,64,4,"dark");
      k.rod([298,y,22],[446,y,22],1.15,"steel");
      k.rod([X(i?b:a),y-39,25],[X(i?b:a),y+8,25],1.6,"hot");
      if(sent){
        const part=clamp(elapsed/duration),height=57+(h-57)*(1-abs(2*part-1));
        k.rod([x,57,0],[x,part<.5?height:h,0],2.15,"glow");
        if(part>=.5){
          k.rod([x,h,3],[x,height,3],2.35,"ray");k.ball([x,h,0],5,"glow");
        }
        if(part<1)k.ball([x,height,4],6,"chalk");
        else if(elapsed<times[i])k.rod([x-12,38,15],[x-12+24*(elapsed-duration)/lag,38,15],2.2,"glow");
        k.rod([X(elapsed),y-42,24],[X(elapsed),y+9,24],.95,"chalk");
        if(elapsed+1e-7>=times[i]){
          const u=X(times[i]);
          k.path([[u-9,y,27],[u-4,y+5,27],[u,y-30,27],[u+5,y+5,27],[u+9,y,27]],1.65,"glow");
        }
      }
    }
  });

  solid("field-ripple-tank",(k,{v,q:[x,y,d],sent,t})=>{
    const [left,right,top]=[[-80,120,80],[-230,170,210],[-150,150,190]][v];
    const point=(a,b)=>[175+.48*a,105,-.48*b],floor=n=>108+18*n;
    k.view(15,42,[235,131,0],443);
    k.baseplate(228,211,426,322);
    k.box([175,108+9*d,0],253,18*d,253,"water");
    k.box([175,151,0],259,112,259,"glass");
    k.box([175,floor(d)+4,0],253,8,253,"slate");
    for(const n of [left,right])k.rod(point(n,-256),point(n,256),1.7,"sun");
    k.rod(point(-256,top),point(256,top),1.7,"sun");
    k.rod(point(-256,0),point(256,0),1.1,"steel");
    k.rod(point(0,-256),point(0,256),1.1,"steel");
    k.ball(point(0,0),5,"chalk");
    const horizontal=n=>[175+2.5*n,108,142],vertical=n=>[318,108,-2.5*n],height=n=>[397,floor(n),-40];
    for(const [i,pos]of [horizontal,vertical].entries()){
      const handle=i?y:x;
      k.rod(pos(-45),pos(45),3.8,"steel");
      for(const n of [-45,45]){
        const [u,h,z]=pos(n);
        pedestal(k,u,h,z,9,210);
      }
      for(let n=-40;n<=40;n+=10)k.ball(pos(n),5,"chrome");
      k.box(pos(handle),i?22:12,17,i?12:22,"mint");
      k.slide(i?"縦方向の流れ":"横方向の流れ",pos(handle),"a"+i,stops(9,j=>pos(10*j-40)));
    }
    k.box([397,145,-71],48,130,41,"dark");
    k.box([397,109+9*d,-49],28,18*d,3,"water");
    k.box(height(d),51,9,18,"hot");
    k.slide("底板の高さ",height(d),"a2",stops(17,j=>height(.5+.25*j)));
    k.box([384,205,74],85,11,85,"dark");
    k.rod([384,198,35],[384,198,113],1.25,"steel");
    k.rod([345,198,74],[423,198,74],1.25,"steel");
    k.arrow([384,196,74],[384+x*.82,196,74-y*.82],2.4,"glow");
    k.ball([384+x*.82,196,74-y*.82],5,"mint");
    if(sent){
      if(t>=.5){
        k.hoop(point(.5*x,.5*y),24*sqrt(d),2.05,"chalk",[0,1,0]);
        k.ball(point(.5*x,.5*y),3.5,"chalk");
      }
      const center=point(t*x,t*y),r=48*t*sqrt(d);
      k.rod(point(0,0),center,1.4,"chalk");k.ball(center,4.3,"glow");
      k.hoop(center,r,2.85,"glow",[0,1,0]);
      k.rod(center,[center[0]+r,105,center[2]],1.6,"glow");
    }
  });

  solid("field-mirror",(k,{v,q:[r,a],sent,t})=>{
    const [s,E]=[[.02,2],[.025,1],[.04,4]][v];
    const origin=411,axis=[1,0,0],fx=origin-2.5*r,h=6.5*a,k0=6.5*r*s;
    const sag=dist=>origin-5*(r-sqrt(r*r-(dist/13)**2));
    k.view(-27,14,[236,118,0],461);
    k.baseplate(240,218,459,192);
    k.rod([31,200,39],[438,200,39],4,"chrome");
    for(const x of [31,438])k.box([x,205,39],12,24,17,"dark");
    const center=n=>[origin-5*n,200,39];
    k.box(center(r),15,18,18,"blue");
    k.rod(center(r),[center(r)[0],105,39],1.5,"blue");
    k.ball([center(r)[0],105,39],4,"blue");
    k.slide("曲率中心",center(r),"a0",stops(21,j=>center(30+2*j)));
    k.box([33,125,-8],19,181,116,"slate");
    k.box([44,105,0],6,128,90,"haze");
    const face=points(22,u=>[78*u,sag(78*u)-origin]);
    k.lathe([origin,105,0],[...face,[79,3],[0,3]],"chrome",axis);
    k.hoop([sag(78),105,0],78,1.6,"steel",axis);
    k.rod([414,105,0],[417,105,0],79,"slate");
    pedestal(k,414,175,0,17,217);
    const iris=n=>[393,105-n*6.5,0];
    k.hoop([393,105,0],78,3,"brass",axis);
    k.hoop([393,105,0],h,2.1,"hot",axis);
    for(let j=0;j<12;j++){
      const angle=j*pi/6,blade=r=>[393,105+r*sin(angle),r*cos(angle)];
      k.rod(blade(h),blade(77),1.85,"hot",5.5);
    }
    k.rod([393,181,0],[393,216,0],4.5,"slate");
    k.ball(iris(a),6,"sun");k.slide("開口の縁",iris(a),"a1",stops(13,j=>iris(2+.5*j)));
    const enter=sent?min(1,2*t):1,exit=max(0,2*t-1);
    for(const side of both)for(const offset of both){
      const y=105+offset*.7*h,x=sag(.7*h),edge=[x,y,0],start=[47,y-side*(x-47)*s*2.6,0];
      const color=side<0?"ray":"glow";
      k.rod(start,along(start,edge,enter),1.3,color);
      if(sent&&exit>0){
        const p=along(edge,[fx,105+side*k0,0],exit);
        k.rod(edge,p,1.6,color);k.ball(p,3,color);
      }
    }
    if(sent&&t===1){
      k.hoop([fx,105,0],k0,1.5,"glow",axis);
      k.rod([fx,105-k0,0],[fx,105+k0,0],2,"glow");
      k.rod([fx,105,0],[fx,196,0],1,"chalk");
    }
    k.box([179,205,78],157,23,14,"slate");
    k.box([106+145*[8,9,9][v]/64,205,89],1.9,19,2,"chalk");
    if(sent&&t===1){
      const width=145*E*a*a/256;
      k.box([106+width/2,205,86],width,10,3,"sun");
    }
  });

  solid("field-critical-angle",(k,{v,q:[i,h],sent,t})=>{
    const [gap,a,b]=[[3,8,12],[5,10,15],[4,9,12]][v],indices=[1.25,4/3,sqrt(2),1.5,5/3],n=indices[i];
    const O=[151,72,0],source=d=>[151,72+4.08*d,0];
    k.view(13,28,[239,130,0],468);
    k.baseplate(240,220,455,286);
    k.box([151,207,0],268,23,268,"dark");
    k.box([151,129,-132],267,133,3,"glass");
    for(const x of [19,283])k.box([x,129,0],3,133,267,"glass");
    k.box([151,133,0],261,122,261,"glass");
    k.path([[20,72,-131],[282,72,-131],[282,72,131],[20,72,131],[20,72,-131]],2.2,"blue");
    k.rod([151,196,0],[151,191,0],18,"slate");
    k.rod([151,191,0],source(h),2.7,"chrome");
    for(const j of [0,1]){
      const d=h+gap*j,p=source(d),color=j?"sun":"ray";
      k.ball(p,5.4,color);k.hoop(p,6.5,1.25,j?"hot":"blue",[0,1,0]);
      for(let u=0;u<8;u++){
        const r=4.08*(j?b:a);
        k.path(points(4,t=>[151+r*cos((u+.38*t)*pi/4),70,r*sin((u+.38*t)*pi/4)]),.9,"chalk");
      }
      if(sent){
        const angle=t*Math.asin(1/n),r=(p[1]-72)*Math.tan(angle),exit=t===1?1:min(1,n*sin(angle));
        k.hoop(O,r,1.7,color,[0,1,0]);
        for(let k0=0;k0<6;k0++){
          const a=k0*pi/3,at=(radius,y)=>[151+radius*cos(a),y,radius*sin(a)];
          const edge=at(r,72);
          k.rod(p,edge,1.2,color);
          if(k0%3===0)k.arrow(edge,at(r+20*exit,72-20*sqrt(1-exit*exit)),1.35,color);
        }
      }
    }
    const depth=n=>[44,72+4.08*n,131];
    k.rod([44,75,131],[44,198,131],3.2,"chrome");
    k.rod(depth(h),[151,source(h)[1],131],1.3,"blue");
    k.box(depth(h),26,11,14,"blue");
    k.slide("上の光源の深さ",depth(h),"a1",stops(17,j=>depth(j+2)));
    // Grazing-incidence reference cell. Each detent is the emergence
    // point at the critical angle of one of the five available liquids.
    k.box([377,208,0],171,20,78,"dark");
    k.box([377,125,0],167,146,46,"glass");
    const lamp=[307,160,0],edge=j=>[307+108/sqrt(indices[j]**2-1),52,0];
    k.ball(lamp,7.5,"sun");
    k.rod([293,52,0],[461,52,0],1.6,"chrome");
    for(let j=0;j<5;j++)k.ball(edge(j),3.2,"steel");
    k.hoop(edge(i),6.3,2.2,"chalk");
    k.slide("臨界角の光線",edge(i),"a0",stops(5,edge));
    k.rod(lamp,edge(i),1.6,"glow");
    k.arrow(edge(i),[edge(i)[0]+17,52,0],1.5,"glow");
  });

  solid("field-fizeau-light-speed",(k,{v,q:[c,k0],sent,t})=>{
    const [D,N,a,b]=[[7500,500,60,100],[6000,1000,50,70],[6000,750,10,30]][v];
    const step=c*1e8/(2*D*N),rate=sent?120*t:0;
    const turns=rate/step,off=abs(turns-Math.round(turns)),frac=off<1e-9?0:turns-Math.floor(turns),through=1-2*off;
    const X=f=>227+1.75*f,speed=n=>[45+87*(n-1.5),199,73],skip=n=>[234+38*n,199,73];
    k.view(19,16,[239,118,0],465);
    k.baseplate(240,217,453,190);
    pedestal(k,114,102,0,20,216);
    // Show an enlarged pitch. Light travels through a gap at integral pitch
    // offsets; at half a pitch the center of a tooth intercepts its return.
    const teeth=25,outline=[];
    for(let j=0;j<teeth;j++)for(const [d,r] of [[.25,60],[.25,74],[.75,74],[.75,60]]){
      const a=2*pi*(j+d+turns)/teeth-pi/2;
      outline.push([114+r*cos(a),101+r*sin(a)]);
    }
    k.prism(outline,0,12,"steel");
    k.hoop([114,101,4],56,4,"dark");
    k.rod([114,101,-32],[114,101,22],12,"brass");
    for(let j=0;j<6;j++){
      const angle=j*pi/3+2*pi*turns/teeth;
      k.rod([114,101,9],[114+56*cos(angle),101+56*sin(angle),9],5,"slate");
    }
    pedestal(k,114,34,-60,13,216);
    k.rod([114,34,-62],[114,34,-57],18,"chrome");
    pedestal(k,81,34,42,12,216);
    k.rod([81,34,42],[81,34,55],3,"steel");
    k.rod([81,34,55],[114,34,55],3,"steel");
    k.rod([114,34,70],[114,34,46],9,"blue");
    k.hoop([114,34,46],8,1.7,"chrome");
    if(sent){
      k.rod([114,34,46],[114,34,-56],1.7,"ray");
      k.rod([116,34,-56],[116,34,0],1.7,"sun");
      if(through>1e-8)k.rod([116,34,0],[116,34,46],1.7*through,"glow");
    }
    k.box([332,120,-8],243,173,36,"slate");
    k.box([332,123,12],231,121,5,"dark");
    for(let j=0;j<5;j++){
      const x=253+j*35;
      k.box([x,46,16],17.5,9,7,"blue");
      if(sent)k.box([x+frac*35,57,16],17.5,9,7,"mint");
    }
    for(let j=0;j<=120;j+=20)k.rod([X(j),78,17],[X(j),169,17],.8,"steel");
    k.rod([X(0),158,17],[X(120),158,17],1.1,"steel");
    for(const f of [a,b])k.rod([X(f),73,20],[X(f),174,20],1.8,"hot");
    if(sent){
      const pts=[];
      for(let j=0;j*step/2<=rate;j++)pts.push([X(j*step/2),j%2?158:84,23]);
      const head=[X(rate),158-74*through,23];
      pts.push(head);
      for(let j=1;j<pts.length;j++)k.rod(pts[j-1],pts[j],1.55,"glow");
      k.ball(head,4.1,"glow");
    }
    for(let j=0;(j+.5)*step<=120;j++){
      const f=(j+.5)*step,pos=[X(f),158,28];
      k.ball(pos,j===2?4.8:3.2,j===2?"blue":"chalk");
      if(sent&&f<=rate+1e-8&&(j===k0||j===k0+1))k.hoop(pos,7.2,1.6,"sun");
    }
    for(const [i,at]of [speed,skip].entries()){
      const n=i?5:15,pos=i?skip(k0):speed(c),loc=j=>at(i?j:1.5+.1*j);
      k.box([(loc(0)[0]+loc(n)[0])/2,207,73],loc(n)[0]-loc(0)[0]+23,17,28,"dark");
      k.rod(loc(0),loc(n),2,"chrome");
      k.box(pos,12,15,24,i?"blue":"mint");
      k.slide(i?"欠測回数":"光速スライダー",pos,"a"+i,stops(n+1,loc));
    }
  });

  // Match the chart's half-plane quadrature, shared by all scan positions.
  const halfPlane=(()=>{
    const left=[.25],right=[.25],step=.005;
    let c=0,s=0;
    for(let i=1;i<=2400;i++){
      const phase=pi*((i-.5)*step)**2/2;
      c+=step*cos(phase);s+=step*sin(phase);
      left.push(((.5-c)**2+(.5-s)**2)/2);
      right.push(((.5+c)**2+(.5+s)**2)/2);
    }
    return u=>(u<0?left:right)[Math.round(abs(u)/step)];
  })();

  solid("field-fresnel-diffraction",(k,{v,q:[x,z],sent,t})=>{
    const [wave,a,b]=[[500,-.75,.25],[625,-.25,1.25],[400,-.9,-.1]][v];
    const width=sqrt(wave*z/2000),X=q=>215+78*q,Z=d=>-82+80*d;
    const edge=n=>[X(n),30,-82],screen=n=>[405,185,Z(n)];
    k.view(29,23,[239,120,5],457);
    k.baseplate(239,216,433,267,3);
    for(const x of [53,378]){
      pedestal(k,x,26,-82,12,215);
      k.rod([x,194,-69],[x,194,116],3.3,"steel");
      for(const z of [-69,116])k.box([x,205,z],19,21,12,"dark");
    }
    k.rod([53,29,-82],[378,29,-82],3.5,"chrome");
    k.box([(X(x)+53)/2,71,-82],X(x)-53,80,5,"slate");
    k.box([X(x),71,-82],4,80,11,"blue");
    k.box(edge(x),17,14,18,"blue");
    k.slide("刃の位置",edge(x),"a0",stops(41,j=>edge(-1+.05*j)));
    k.box([215,136,Z(z)],329,115,7,"dark");
    k.box([215,137,Z(z)+4],318,102,2,"slate");
    k.rod([215,190,Z(z)],screen(z),3.5,"chrome");
    k.box(screen(z),35,18,21,"mint");
    k.slide("スクリーン距離",screen(z),"a1",stops(21,j=>screen(.4+.1*j)));
    // 從刀緣向觀測屏延伸的兩條量規，標明正負一個菲涅耳尺度，並非光線。
    for(const sign of both){
      const cal=d=>[X(x+sign*sqrt(wave*d/2000)),197,Z(d)];
      k.path(points(42,r=>cal(2.4*r)),1.2,"brass");
      k.ball(cal(z),4.2,"mint");
    }
    k.rod([X(x-width),197,Z(z)],[X(x+width),197,Z(z)],1.4,"mint");
    for(let j=0;j<=20;j++)k.box([431,211,Z(.4+.1*j)],j%5?8:18,7,1.45,"steel");
    for(let j=0;j<=8;j++){
      const q=-1.95+j*.4875,hit=q>=x;
      k.rod([X(q),82,-119],[X(q),82,hit?Z(z)-3:-85],1.4,"ray");
    }
    k.rod([X(x),82,-76],[X(x),82,Z(z)-3],1.6,"ray");
    const plotZ=Z(z)+7,Y=h=>180-57*h;
    for(const ref of [a,b])k.rod([X(ref),90,plotZ],[X(ref),185,plotZ],1.65,"sun");
    for(const y of [0,1])k.rod([X(-1.95),Y(y),plotZ],[X(1.95),Y(y),plotZ],.85,"steel");
    if(sent){
      const head=t<.5?-1.95+(x+1.95)*2*t:x+(1.95-x)*(2*t-1);
      const at=q=>[X(q),Y(halfPlane((q-x)/width)),plotZ+3];
      k.path(points(320,u=>at(u*(head+1.95)-1.95)),1.55,"glow");
      k.rod(at(head),[X(head),Y(0),plotZ+3],1.3,"glow");k.ball(at(head),4,"glow");
      for(const s of both)if(head>=x+s*width)k.ball(at(x+s*width),4.5,"chalk");
    }
  });
})(window.ProbeLab);
