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

  solid("field-relative-motion",(k,{v,q,sent,t})=>{
    k.view(18,20,[236,134,2],481);
    const [wind,lo,hi]=[[1,-2,5],[-3,-1,5],[4,-4,3]][v];
    const [a,b]=q,X=d=>240+42*d;
    k.box([240,219,0],436,13,132,"slate");
    for(const z of [-44,44]){
      k.rod([25,209,z],[455,209,z],3.5,"steel");
      k.rod([37,80,z],[443,80,z],3.6,"chrome");
      for(const x of [155,325]){
        disc(k,x,192,z,14,11,"rubber");disc(k,x,192,z,8,13,"chrome");
        k.rod([x,166,z],[x,80,z],3.3,"steel");
      }
      k.rod([155,192,z],[325,192,z],4,"dark");
    }
    k.box([240,177,0],237,22,94,"dark");
    for(const x of [155,325])disc(k,x,192,0,4,91,"chrome");
    k.rod([240,166,0],[240,163,0],10,"hot");
    if(a<b){
      k.box([X((a+b)/2),79,0],42*(b-a),3,91,"haze");
      for(let i=0;i<=2*(b-a);i++)disc(k,X(a+i/2),78,0,1.8,88,"blue");
    }
    for(let i=0;i<2;i++){
      const z=i?44:-44,p=j=>[X((j-9)/2),80,z],x=X(q[i]);
      k.box(p(2*q[i]+9),14,14,16,i?"hot":"mint");
      disc(k,x,80,0,3.8,91,i?"hot":"mint");
      rail(k,i,i?"ひさしの右端":"ひさしの左端",19,2*q[i]+9,p);
      if(sent&&2*t>i){
        const f=clamp(2*t-i),u=((i?hi:lo)-wind)/2,c=a<b&&a<=u&&b>=u?"glow":"laser";
        const point=[X(f*u),164-84*f,0];
        k.rod([240,164,0],point,2.05,c);k.ball(point,4,c);
      }
    }
  });

  solid("field-incline",(k,{v,q,sent,t})=>{
    k.view(20,16,[226,133,0],473);
    const [u,mu,m]=[[4,.25,.4],[6,.5,.6],[8,.25,.8]][v],[d,w]=q;
    const stop=u*u/(2*(6+8*mu)),back=8*m>=6?0:sqrt(2*stop*(6-8*mu));
    const f=sent?clamp(2*t):0,g=sent?clamp(2*t-1):0;
    const at=stop*(f*(2-f)-(back?g*g:0));
    const p=(s,h=0,z=0)=>[54+56*s-.6*h,200-42*s-.8*h,z];
    const dial=(n,r=53)=>[378+r*cos(rad(150+40*n)),114+r*sin(rad(150+40*n)),24];
    k.box([237,232,0],447,15,132,"dark");
    k.beam(p(-.3,-6),p(4.28,-6),12,83,"steel");
    for(const j of [.2,2.1,4]){
      const [x,y]=p(j,-12);
      k.box([x,(y+225)/2,0],13,225-y,49,"slate");
    }
    for(let j=0;j<=20;j++)k.rod(p(j/5,-10,42),p(j/5,-2,42),1.1,"dark");
    k.box(p(at,11),34,22,46,"mint",-atan2(3,4));
    for(const z of [-25,25])disc(k,...p(at,11,z),5,4,"chrome");
    const flag=j=>p((j+1)/5,5,43);
    const [x,y,z]=flag(5*d-1);
    k.rod([x,y+13,z],[x,y-25,z],2,"chrome");
    k.prism([[x,y-25],[x-19,y-19],[x,y-13]],z,3,"hot");
    k.box([378,182,0],22,87,26,"slate");
    disc(k,378,114,0,69,31,"slate");disc(k,378,114,16,63,5,"dark");
    for(let j=0;j<=30;j++)k.rod(dial(j/5,58),dial(j/5,63),j%5 ? .8 : 1.6,"steel");
    k.rod([378,114,24],dial(w),2,"blue");k.ball(dial(w),5,"blue");
    if(f===1){
      const [x,y]=dial(back*g,58);
      k.rod([378,114,29],[x,y,29],1.85,"glow");
      k.ball([x,y,29],3.7,"glow");
    }
    if(sent){
      const speed=u*(1-f)-back*g;
      if(abs(speed)>.1)k.arrow(p(at,28,25),p(at+.106*speed,28,25),2.25,"glow");
      if(g>0&&!back){
        // The downslope component is exactly balanced by static friction.
        k.arrow(p(stop-.9,13,48),p(stop-.9+.6*g,13,48),2,"mint");
        k.arrow(p(stop-.3,-1,48),p(stop-.3-.6*g,-1,48),2,"hot");
      }
    }
    disc(k,378,114,23,5,8,"chrome");
    rail(k,0,"最高点の旗",20,d*5-1,flag);rail(k,1,"戻りの速さ",31,w*5,i=>dial(i/5));
  });

  solid("field-stacked-block-friction",(k,{v,q,sent,t})=>{
    k.view(-9,37,[239,141,0],451);
    const [u,w]=[[5,1],[-1,3],[0,-2]][v],a=Math.sign(u-w),time=abs(u-w)/4;
    const [p,z]=q,slip=(u-w)*time-2*a*time*time;
    const edge=abs(p+slip)>2.5,end=edge?time-sqrt(time*time-(2.5-a*p)/2):time;
    const s=sent?t*end:0,X=x=>239+40*x;
    const center=X(w*s+a*s*s/2),block=X(p+u*s-1.5*a*s*s);
    k.box([239,177,0],423,27,164,"slate");
    k.box([239,162,0],420,5,88,"haze");
    k.box([center,149,0],200,21,73,"wood");
    k.box([center,149,0],4,22,75,"chalk");
    for(let i=-4;i<=4;i++)k.box([center+20*i,149,37],1.6,10,2,"brass");
    k.box([block,126,0],24,24,26,edge&&sent&&t===1?"red":"blue");k.box([block,133,0],26,4,27,"chrome");
    const pin=i=>[X((i-5)*.5),128,-68],eye=i=>[X((i-24)/8),155,64];
    k.rod(pin(0),pin(10),3.2,"chrome");k.rod(eye(0),eye(48),3.2,"chrome");
    for(const m of [0,10])k.box([pin(m)[0],146,-68],8,35,15,"steel");
    for(const m of [0,48])k.box([eye(m)[0],160,64],6,10,9,"steel");
    k.box(pin(5+2*p),15,17,12,"blue");
    k.rod([X(p),127,-61],[X(p),127,-16],1.25,"ray");
    k.box(eye(24+8*z),12,23,18,"hot");
    for(let i=0;i<=48;i++)k.box([X((i-24)/8),163,74],1.1,3,i%2?3:8,i%4?"steel":"chalk");
    k.rod([X(z),149,65],[X(z),149,38],1.5,"sun");
    k.arrow([block,100,3],[block+10*(u-3*a*s),100,3],2.3,"ray");
    k.arrow([center,148,43],[center+10*(w+a*s),148,43],2.3,"chalk");
    if(sent){
      k.rod([block,112,15],[block,112,43],1.2,"glow");
      k.rod([block,112,43],[center,112,43],1.65,edge&&t===1?"laser":"glow");
      k.rod([center,112,43],[center,136,43],1.2,"glow");
    }
    rail(k,0,"初期位置",11,2*p+5,pin);rail(k,1,"机のセンサー",49,8*z+24,eye);
  });

  solid("field-two-rope-equilibrium",(k,{v,q,sent,t})=>{
    k.view(18,13,[234,114,0],429);
    const [wind,weight]=[[10,20],[-7,26],[8,31]][v],lamp=[248,149,3];
    k.box([230,218,0],403,14,122,"dark");
    for(const i of [0,1]){
      // Make the cable tangent to the rim at the prescribed slope.
      const T=i?[332,37]:[112,47],angle=i?atan2(-3,-4):atan2(-4,3);
      const x=T[0]-14*cos(angle),y=T[1]-14*sin(angle),side=i?1:-1;
      const a=x+14*side,c=i?"mint":"blue";
      k.stand(x,y,-35,211);k.rod([x,y,-35],[x,y,3],3.5,"steel");pulley(k,x,y,3,14);
      k.path([lamp,...arc(18,u=>{
        const h=angle+u*((i?0:-PI)-angle);
        return [x+14*cos(h),y+14*sin(h),3];
      }),[a,79,3]],1.7,c);
      for(const z of [-14,20])for(const d of [-1,1])k.path([[a,79,3],[a+d*25,94,z],[a+d*25,180,z]],1.2,"steel");
      k.box([a,183,3],58,7,40,"slate");
      const at=j=>[a,172-13*j,3];
      for(let j=0;j<q[i];j++)k.box(at(j),39,12,28,c);
      rail(k,i,i?"右の重り":"左の重り",6,q[i]-1,at);
    }
    k.hoop(lamp,5,1.9,"brass");
    k.rod([248,154,3],[248,173,3],12,"slate",26);
    k.ball([248,174,3],12,"sun");
    k.arrow([248,130,16],[248+wind*5,130,16],2.1,"hot");
    if(sent){
      let x=236,y=95;
      k.ball([x,y,27],3,"chalk");
      for(const [i,[a,b,c]]of [[-4*q[0],3*q[0],"ray"],[3*q[1],4*q[1],"glow"],[wind,0,"sun"],[0,-weight,"chalk"]].entries()){
        const f=clamp(4*t-i),u=x+1.7*a*f,w=y-1.7*b*f;
        k.arrow([x,y,27],[u,w,27],1.8,c);x=u;y=w;
      }
      if(t===1){
        if(hypot(x-236,y-95)<1e-6)k.hoop([236,95,27],7,1.6,"glow");
        else k.rod([x,y,27],[236,95,27],1.85,"laser");
      }
    }
  });

  solid("field-lever-machine",(k,{v,q,sent,t})=>{
    k.view(-18,15,[240,122,7],437);
    const [p,d]=q,X=i=>80+32*i,x=X(p),Y=j=>66+4*j;
    k.box([240,219,0],399,14,124,"dark");
    for(const [j,h]of [[0,49],[10,163]]){
      const u=X(j);
      k.box([u,(h+212)/2,-37],23,212-h,22,"slate");
      k.box([240,h,0],353,15,42,"steel");
      for(let i=1;i<10;i++)disc(k,X(i),h,21,3,2,"dark");
      disc(k,u,h,0,10,55,"brass");k.rod([u,h,-37],[u,h,29],5,"chrome");
      const left=!j;
      k.arrow([left?400:80,left?14:202,0],[left?400:80,left?39:173,0],3,"sun");
      if(sent){
        const f=clamp(t*2-(j?1:0)),y=h+(j?1:-1)*19;
        k.rod([u,y,24],[u+f*(x-u),y,24],2.3,"ray");
        if(f===1)k.arrow([x,105,30],[x,j?150:62,30],2.8,"glow");
      }
    }
    k.rod([x,56,0],[x,Y(d),0],7,"chrome");
    k.rod([x,Y(d)-4,0],[x,Y(d)+4,0],18,"brass");
    k.rod([x,148,0],[x,156,0],18,"steel");
    k.coil([x,Y(d)+4,0],[x,148,0],12,6,2.1,"mint");
    k.box([x,163,26],17,22,10,"blue");k.box([x,Y(d),19],11,10,9,"brass");
    rail(k,0,"ばねの台座",9,p-1,i=>[X(i+1),163,26]);
    rail(k,1,"上の押し板",11,d-2,i=>[x,Y(i+2),19]);
  });

  solid("field-momentum-cons",(k,{v,q,sent,t})=>{
    k.view(17,29,[240,133,0],475);
    const [u,a,b]=[[3,-3,-7],[-2,4,4],[2,2,-2]][v];
    const v1=(2*u+a)/3,v2=(3*v1+b)/4,T=sent?3*t:0;
    const X=m=>209+35*m,at=t=>u*clamp(t)+v1*clamp(t-1)+v2*clamp(t-2);
    const x=X(at(T));
    k.box([244,182,0],427,29,194,"slate");k.box([244,163,0],422,9,124,"haze");
    for(let j=-4;j<=6;j++)k.box([X(j),158,0],j===0?3:1.25,2,109,"steel");
    for(const z of [-19,19]){
      k.rod([x-23,155,z],[x+20,155,z],3.5,"chrome");
      k.rod([x+20,155,z],[x+29,147,z],3.5,"chrome");
    }
    k.box([x,146,0],46,12,53,"wood");
    for(let i=0;i<2;i++){
      const s=i?1:-1,c=i?"hot":"blue",gate=j=>[X(j-4),157,s*81];
      k.rod(gate(0),gate(10),3.5,"steel");
      k.box(gate(q[i]+4),14,19,14,c);
      k.hoop([x,140,12*s],10,1.8,c,[0,1,0]);
      rail(k,i,i?"3秒の位置":"2秒の位置",11,q[i]+4,gate);
      if(!sent)continue;
      const event=i+1,V=i?b:a,delta=max(0,event-T);
      const ball=delta>0?X(at(event)-V*delta):x;
      // Resolve the last half-second of each incoming arc. The vertical
      // drop does not enter the horizontal momentum balance.
      if(delta<=.5&&ball>42&&ball<445){
        const height=175*(.25-(.5-delta)**2);
        k.ball([ball,131-height,12*s],9,c);
      }else if(delta<=.5){
        k.arrow([ball>445?440:45,109,12*s],[ball>445?407:78,109,12*s],2,c);
      }
      if(T>=i+2)k.rod([X(at(i+2)),157,40*s],[X(at(i+2)),157,81*s],2,"glow");
    }
    const speed=T<1?u:T<2?v1:v2;
    k.arrow([x,116,35],[x+18*speed,116,35],2.5,"glow");
  });

  solid("field-multistage-rocket",(k,{v,q,sent,t})=>{
    k.view(17,16,[229,117,10],403);
    const burn=sent?2*t:0;
    k.box([230,224,0],362,13,119,"dark");
    k.stand(219,28,-44,217);
    k.rod([219,46,-44],[219,46,0],4,"chrome");
    k.rod([219,48,0],[219,12,0],23,"ceramic",6);
    for(const i of [0,1]){
      const y=i?(burn>=2?81:77):(burn>=1?159:152),h=i?52:86,units=i?3:5,c=i?"blue":"mint";
      const eye=j=>[219+30+6*j,y,0],f=clamp(burn-i);
      const r=30+6*(q[i]-1),bottom=y+h/2;
      k.lathe([219,bottom,0],[[r,0],[r,h],[r-3,h],[r-3,0],[r,0]],"glass");
      for(const s of [-1,1])k.hoop([219,y+s*(h/2-2),0],r-1,2.2,f===1?"slate":c,[0,1,0]);
      for(let j=0;j<4;j++){
        const x=219+(r-1)*cos(PI*j/2),z=(r-1)*sin(PI*j/2);
        k.rod([x,bottom,z],[x,bottom-h,z],2.1,f===1?"slate":c);
      }
      if(f<1)k.rod([219,bottom-3,0],[219,bottom-3-16*units*(1-f),0],20,"hot");
      for(let j=0;j<units;j++)k.hoop([219,bottom-3-j*16,0],21,1.05,"steel",[0,1,0]);
      k.ball(eye(q[i]-1),5,c);
      for(const d of [-1,1]){
        const x=219+d*r;
        k.rod([x,y-h/2+3,0],[x+(f===1?14*d:0),y-h/2-(f===1?2:7),0],2.8,"chrome");
      }
      // Mechanical mass indicators, one increment per kilogram of shell.
      const x=i?353:88;
      const gauge=i?77:152;
      k.rod([x,217,0],[x,gauge-26,0],4,"steel");
      for(let j=0;j<q[i];j++)k.rod([x,gauge+27-11*j,0],[x,gauge+18-11*j,0],18,c);
      rail(k,i,i?"第2段の外殻":"第1段の外殻",5,q[i]-1,eye);
    }
    const shift=burn>=1?7:0;
    k.rod([219,195+shift,0],[219,209+shift,0],15,"slate",23);
  });

  solid("field-crumple-zone",(k,{v,q,sent,t})=>{
    k.view(-17,26,[228,126,0],462);
    const [d,r]=q,press=sent?clamp(2*t):0,release=sent&&d>r?clamp(2*t-1):0;
    const X=x=>130+7.8*x,front=X(d*press-(d-r)*release),rear=414;
    runway(k,33,428,163,0);
    k.box([231,201,0],437,13,159,"dark");k.box([427,130,0],21,127,104,"slate");
    k.box([front-3,124,0],6,73,74,"steel");
    // Each pleat retains its strip length as the loading head advances.
    const span=(rear-front)/16,amplitude=sqrt(25**2-span*span)/2;
    for(const z of [-24,0,24]){
      for(const sign of [-1,1]){
        const pts=run(17,j=>[front+span*j,124+sign*(14+amplitude*(j%2?1:-1)),z]);
        k.path(pts,2.7,"copper");
      }
    }
    glider(k,front-25,163,0,"blue");k.box([front-26,118,0],38,36,37,"dark");
    for(const i of [0,1]){
      const y=i?167:75,at=j=>[X(j+(i?0:5)),y,i?57:-57],n=i?30:26;
      k.rod(at(0),at(n-1),3,"chrome");
      const marker=at(q[i]-(i?0:5));
      k.box(marker,13,18,19,i?"hot":"mint");
      k.rod(marker,[marker[0],i?159:83,i?30:-30],1.55,i?"sun":"glow");
      for(const x of [at(0)[0],at(n-1)[0]])k.rod([x,194,at(0)[2]],[x,y,at(0)[2]],4,"steel");
      for(let j=0;j<n;j++){
        const [x,h,z]=at(j);
        k.rod([x,h-3,z],[x,h-(j%5?5:11),z],1.2,j%5?"brass":"chalk");
      }
      rail(k,i,i?"戻りの終点":"最大の押し込み",n,q[i]-(i?0:5),at);
    }
    if(sent){
      const load=[160,100,200][v]*press*(1-release);
      k.arrow([front,77,15],[front-.43*load,77,15],2.3,d>r?"glow":"laser");
    }
  });

  solid("field-energy-forms",(k,{v,q,sent,t})=>{
    k.view(18,13,[231,124,4],461);
    const up=sent?clamp(2*t):1,down=sent?clamp(2*t-1):0;
    const stored=(100-5*q[0])*up*(1-down),y=180-stored;
    k.box([232,221,0],427,13,134,"dark");
    k.stand(215,37,-30,214);
    k.rod([215,39,-30],[215,39,0],4,"steel");
    pulley(k,215,39,0,22,-stored/22);
    k.rod([237,39,0],[237,y,0],1.55,"steel");
    k.rod([237,y,0],[237,y+27,0],21,"brass");
    disc(k,215,39,-23,25,32,"slate");
    // One length unit per joule in both meters. The right meter starts
    // accumulating only after the weight begins to descend.
    const recovered=sent?(100-5*q[0]-10*q[1])*down:0;
    for(const [x,e,c]of [[163,stored,"mint"],[285,recovered,"sun"]]){
      k.box([x,140,14],23,148,7,"slate");
      k.box([x+3,130,19],10,106,3,"dark");
      for(let j=0;j<=10;j++)k.box([x-7,180-10*j,19],j%5?4:8,1.3,2,"chrome");
      if(e>0)k.rod([x+3,180,21],[x+3,180-e,21],3.6,c);
    }
    for(const i of [0,1]){
      const c=i?"blue":"hot",x=i?377:87,r=i?43:32;
      const k0=q[i]*(sent?i?down:up:1),at=j=>[x+22,176-22*j,5];
      k.lathe([x,214,0],[[0,0],[r,0],[r,65],[r-3,65],[r-3,3],[0,3]],"glass");
      k.rod([x,210,0],[x,161,0],r-4,i?"water":"haze");
      k.hoop([x,161,0],r-4,1.8,c,[0,1,0]);
      k.rod([x,188,0],[x,32,0],8,"glass");
      k.rod([x,188,0],[x,176-22*k0,0],4.7,i?"ray":"sun");k.ball([x,188,0],9,c);
      k.rod([x+22,203,5],[x+22,34,5],2.4,"chrome");
      for(let j=0;j<7;j++)k.rod(at(j),[x+12,at(j)[1],5],1.5,"chalk");
      k.box(at(q[i]),14,7,11,c);
      const lead=i?226:204;
      k.path([[x,189,-12],[x,189,-45],[lead,189,-45],[lead,39,-45],[lead,39,-35]],2.5,c);
      rail(k,i,i?"下げた時の昇温":"上げた時の昇温",7,q[i],at);
    }
  });

  solid("field-rotation",(k,{v,q,sent,t})=>{
    k.view(19,15,[226,129,5],472);
    const [p,h]=[[.25,.75],[.75,.25],[.5,.5]][v];
    const alpha=q[1]+h-q[0]-p,u=q[0]+p-alpha/2;
    k.box([231,222,0],445,14,127,"dark");
    for(let i=0;i<2;i++){
      const c=i?"hot":"mint",x=124+214*i,a=i?p:0,b=i?h:p,f=sent?clamp(2*t-i):0;
      const phi=f*(u+alpha*(i+f/2));
      const point=(j,r,z=14)=>[x+r*sin(turn*j),97-r*cos(turn*j),z];
      k.box([x,139,-23],52,152,24,"slate");
      disc(k,x,97,-5,81,27,"steel");disc(k,x,97,9,74,5,"dark");
      k.path(arc(48,j=>point(a+b*j,76)),2.7,c);
      k.hoop(point(a,76,18),6,1.6,"chalk");disc(k,...point(a,76,18),4,2,"dark");
      k.ball(point(a+b,76,18),6,c);
      for(let j=0;j<q[i];j++){
        k.hoop([x,97,14],62-j*11,1.8,"steel");
        if(phi>j)k.path(arc(49,v=>point(a+clamp(phi-j)*v,62-j*11,15)),2,c);
      }
      if(sent&&t*2>=i){
        k.rod(point(0,0,20),point(a+phi,63,20),2.4,"chrome");
        k.ball(point(a+phi,63,20),5,"chalk");
      }
      disc(k,x,97,18,8,13,"brass");
      const slot=j=>[x+37*(j-1.5),204,35];
      k.rod(slot(0),slot(3),3.5,"steel");
      for(let j=0;j<4;j++)k.box([slot(j)[0],214,35],14,8,19,"slate");
      k.box(slot(q[i]),22,16,23,c);
      rail(k,i,i?"2秒目の周回数":"1秒目の周回数",4,q[i],slot);
    }
  });

  solid("field-kepler-orbits",(k,{v,q,sent,t})=>{
    k.view(13,44,[238,126,0],484);
    const [d,l]=q,a=l/2,c=d/2,r=[3,2.667,.875][v];
    const P=(x,z,h=0)=>[164+28*x,147-h,-28*z];
    k.box([205,161,0],342,23,288,"wood");
    k.box([205,149,0],326,4,277,"ceramic");
    k.rod(P(0,-4,1),P(0,4,1),1,"slate");
    k.rod(P(.5,0,2),P(4,0,2),2,"steel");
    k.hoop(P(0,r,3),7,1.8,"mint",[0,1,0]);
    for(const [x,c]of [[0,"hot"],[d,"blue"]]){
      k.rod(P(x,0),P(x,0,24),3.3,"chrome");
      k.ball(P(x,0,24),6,c);
    }
    if(d<l){
      const b=sqrt(a*a-c*c),top=Math.acos(-c/a);
      const end=!sent?turn:t<=.5?2*t*top:top+(2*t-1)*(turn-top);
      const at=(v,h=2)=>P(c+a*cos(v),b*sin(v),h);
      const pen=sent?end:PI/2;
      if(end>0)k.path(arc(89,z=>at(z*end)),1.65,"blue");
      if(sent&&t>=.5)k.hoop(P(0,b*b/a,4),11,1.85,"copper",[0,1,0]);
      k.path([P(0,0,14),at(pen,14),P(d,0,14)],1.7,"dark");
      k.rod(at(pen),at(pen,11),1,"dark",4);
      k.rod(at(pen,11),at(pen,67),4,"mint");
    }else if(sent)k.rod(P(0,0,14),P(l*t,0,14),1.4,"laser");
    k.box([416,161,0],77,23,281,"slate");
    k.rod([416,149,-74],[416,119,-74],26,"brass");
    for(const y of [117,146])k.rod([416,y,-74],[416,y+3,-74],32,"dark");
    k.coil([416,122,-74],[416,143,-74],26,5,1.3,"ceramic");
    const stop=i=>[437,135,-23+14*i];
    k.rod([437,135,-57],stop(l*2-8),2.3,"chalk");
    k.box(stop(l*2-8),17,24,13,"mint");
    for(let i=0;i<=10;i++)k.box([409,149,stop(i)[2]],i%2?9:19,2,1.7,"steel");
    rail(k,0,"動く焦点",8,d*2-1,i=>P((i+1)/2,0,24));
    rail(k,1,"糸巻きの端",11,l*2-8,stop);
  });

  solid("field-ticker-tape",(k,{v,q,sent,t})=>{
    k.view(15,18,[232,124,0],471);
    const [x,u,marks]=[[10,-.6,[1,5,10,17]],[5,-.4,[1,5,10,21]],[7,-.5,[1,5,7,13]]][v];
    // The punch carriage travels over the fixed tape. A repeated
    // strike leaves a single through hole.
    const f=sent?7*t:0,X=d=>41+14.8*d,p=X(x+10*u*f+f*f);
    k.box([231,218,0],442,14,128,"dark");
    for(const h of [27,443]){
      k.box([h,127,-8],25,168,33,"slate");
      disc(k,h,95,1,15,32,"brass");
    }
    const holes=new Map();
    if(sent)for(let i=0;i<=f+1e-8;i++){
      const x0=X(round(x+10*u*i+i*i));
      holes.set(x0,(holes.get(x0)||0)+1);
    }
    const edge=s=>arc(10,j=>[4.7*cos(j*PI),4.7*s*sin(j*PI)]);
    for(const s of [-1,1]){
      const contour=[[26,95+s*26],[443,95+s*26],[443,95]];
      for(const x of [...holes.keys()].sort((a,b)=>b-a))contour.push(...edge(s).map(([a,b])=>[x+a,95+b]));
      k.prism([...contour,[26,95]],19,2,"ceramic");
    }
    for(const [x,n]of holes)if(n>1)k.hoop([x,95,20],7,1.4,"hot");
    for(let j=0;j<=26;j++)k.box([X(j),117,20],1,j%5?5:10,1,"slate");
    k.rod([26,40,16],[443,40,16],4.5,"steel");
    k.box([p,40,17],20,18,27,"blue");k.rod([p,40,8],[p,95,8],3.75,"slate");
    k.rod([p,95,8],[p,95,sent&&abs(f-round(f))<.07?23:13],3.7,"dark");
    for(let i=0;i<4;i++){
      const mark=j=>[X(marks[i]),195-22*j,28];
      const ink=q[i]===2?"hot":q[i]===1?"mint":"slate";
      k.hoop([X(marks[i]),95,22],11,1.7,ink);
      k.rod([mark(0)[0],211,28],[mark(2)[0],127,28],2.4,"steel");
      for(let j=0;j<3;j++)k.ball(mark(j),4,"slate");
      k.box(mark(q[i]),18,14,17,ink);
      rail(k,i,["位置1","位置2","位置3","位置4"][i],3,q[i],mark);
    }
  });

  solid("field-vernier-micrometer",(k,{v,q,sent,t})=>{
    k.view(10,8,[227,117,0],464);
    const [h,b]=q,[n,m,k0]=[[5,38,8],[6,46,3],[4,7,11]][v];
    const bare=.5*n+.01*m,diameter=h+b*.01;
    k.box([151,215,0],251,13,85,"slate");
    for(const [d,y,c]of [[bare,52,"brass"],[diameter,151,"mint"]]){
      const gap=14*d,edge=155+gap;
      k.path([[39,y,0],[39,y+19,0],[55,y+37,0],[122,y+37,0],[141,y+19,0],[141,y,0]],8.3,"slate");
      axle(k,48,y,0,6,18,"chrome");
      k.rod([57+gap,y,0],[143,y,0],6,"chrome");
      axle(k,147+gap/2,y,0,11,gap+20,"steel");
      for(let i=0;i<=2*d;i++)k.box([154+7*i,y+(i%2?3:-3),11],1.25,6,1,"dark");
      axle(k,edge+20,y,0,19,40,c);
      axle(k,edge+45,y,0,10,12,"dark");
      for(let j=0;j<3;j++)k.hoop([edge+24+5*j,y,0],19,1.05,"dark",[1,0,0]);
      if(y===52)disc(k,57+gap/2,y,0,gap/2,45,"chrome");
    }
    for(const h of [90,189])k.box([117,h+10,-14],22,24,17,"dark");
    k.box([108,138,-23],17,139,14,"slate");
    // The ring has a real aperture. The independent test section sits in
    // front of its face, so an undersized ring never swallows the shaft.
    const at=i=>[378+68*sin(turn*i/50),114-68*cos(turn*i/50),13];
    const tube=(r,a)=>[378+r*sin(a),114-r*cos(a)];
    const rr=8.7*diameter;
    for(let j=0;j<2;j++){
      const outer=arc(48,u=>tube(57,(j+u)*PI));
      const inner=rr?arc(48,u=>tube(rr,(j+1-u)*PI)):[tube(0,0)];
      k.prism([...outer,...inner],0,16,"steel");
    }
    k.hoop([378,114,0],68,8,"slate");
    k.path(run(150,j=>{
      const a=Math.floor(j/3),r=j%3===1?(a%5?67:64):71;
      return [...tube(r,turn*a/50),9];
    }),1.2,"chalk");
    k.rod([378,173,0],[378,209,0],7,"slate");
    k.box([378,215,0],114,13,76,"dark");
    k.ball(at(b),6.5,"mint");
    if(sent){
      const d=n/2+m*clamp(2*t)/100+2*k0*clamp(2*t-1)/100;
      disc(k,378,114,13,8.7*d,9,"copper");
      k.hoop([378,114,18],8.7*d,1.55,"hot");
    }
    rail(k,0,"スリーブ目盛",11,2*h,j=>[155+14*(j/2+b*.01),151,18]);
    rail(k,1,"回転目盛",50,b,at);
  });

  solid("field-rope-over-edge",(k,{v,q,sent,t})=>{
    k.view(18,23,[239,136,0],437);
    const [l,r]=q,A=240-(10-l-r)*18,B=480-A,h=47;
    const pos=d=>[d<l?A:d>10-r?B:A+(d-l)*36,h+36*max(0,l-d,d-10+r),38];
    k.box([240,224,0],382,14,114,"dark");
    k.box([240,143,0],32,149,60,"slate");
    k.box([240,60,0],B-A-8,18,91,"steel");
    for(const x of [A+7,B-7])disc(k,x,58,0,7,88,"chrome");
    k.path([pos(0),pos(l),pos(10-r),pos(10)],3.25,"copper");
    for(let j=0;j<=20;j++)k.ball(pos(.5*j),3.95,"chalk");
    for(const [i,d,x,s,c]of [[0,l,A,-1,"blue"],[1,r,B,1,"mint"]]){
      const at=j=>[240+18*s*(10-q[1-i]-.5*(j+1)),h+18*(j+1),38];
      k.ball(at(2*d-1),7,c);
      if(sent){
        const f=clamp(2*t),mid=h+18*d;
        for(const a of [-1,1]){
          const y=mid+18*d*a*(1-f);
          k.rod([x-8,y,38],[x+8,y,38],1.4,"hot");
        }
        if(f===1){
          k.ball([x,mid,38],6,"sun");
          k.arrow([x+s*14,mid,38],[x+s*14,mid+14*d*(2*t-1),38],2.1,c);
        }
      }
      rail(k,i,i?"右のロープ端":"左のロープ端",8,2*d-1,at);
    }
    if(sent&&t>.5){
      if(l!==r)k.arrow([240,h-17,38],[240+35*(r-l)*(2*t-1),h-17,38],2.5,"hot");
      else k.hoop([240,h-17,38],9,2*(2*t-1),"hot");
    }
  });

  solid("field-force-table",(k,{v,q,sent,t})=>{
    k.view(23,48,[233,148,1],496);
    const [p,h,n]=q,[a,b,c]=[[7,4,4],[2,10,6],[3,7,-3]][v],x=a-b;
    const P=(d,y,l=0)=>[188+17*d,156-l,-17*y];
    k.rod([188,181,0],[188,157,0],159,"slate");
    k.rod([188,157,0],[188,156,0],128,"dark");
    for(let i=-5;i<=5;i++){
      k.rod(P(-5,i),P(5,i),.85,"steel");k.rod(P(i,-5),P(i,5),.85,"steel");
    }
    const L=hypot(p,h),e=p/L,g=h/L;
    const railAt=(x,d)=>P(x*e-d*g,x*g+d*e,6);
    for(const s of [-.65,.65])k.rod(railAt(-L,s),railAt(L,s),3.1,"chrome");
    k.hoop(P(0,0,8),7,2.6,"brass",[0,1,0]);
    k.rod(P(p,h,2),P(p,h,13),6,"mint");
    for(const [u,w]of [[a,0],[-b,0],[0,c]])k.arrow(P(0,0,18),P(.68*u,.68*w,18),2.5,"blue");
    const xStop=i=>P(i-5,6.7,5),yStop=i=>P(6.7,i+1,5),load=i=>[409,202-i*12,18];
    k.box([409,131,-3],63,177,27,"slate");k.box([409,227,0],85,18,78,"dark");
    for(const [i,p,n,j]of [[0,xStop,11,q[0]+5],[1,yStop,5,h-1],[2,load,13,q[2]]]){
      k.rod(p(0),p(n-1),3,"chrome");k.box(p(j),18,13,14,i===2?"hot":"mint");
      rail(k,i,["溝の横位置","溝の縦位置","垂直抗力の針"][i],n,j,p);
    }
    for(let i=0;i<=12;i++)k.box([388,202-i*12,11],10,2,3,"steel");
    if(sent){
      const f=clamp(2*t-1),z=x*e+c*g,s=abs(x*g-c*e);
      const tip=P(.68*x*clamp(4*t),.68*c*clamp(4*t-1),25);
      k.arrow(P(0,0,25),tip,2.65,"hot");
      if(f>0){
        const end=P(.68*(x+f*(z*e-x)),.68*(c+f*(z*g-c)),25);
        k.rod(tip,end,2.2,"glow");k.ball(end,4,"chalk");
        if(f===1&&abs(z)>.01)k.arrow(P(0,0,25),end,2.2,"chalk");
        k.rod([388,202,19],[388,202-s*f*12,19],2.7,"mint");
      }
    }
  });

  solid("field-spring-series-parallel",(k,{v,q,sent,t})=>{
    k.view(-18,15,[233,118,0],470);
    const [g,s]=q,d=sent?[9,9,4][v]*t:0;
    const plate=129+7*d,eye=111+7*max(0,d-g),hook=107+7*(d-g);
    k.box([236,221,0],447,14,122,"dark");
    for(const x of [41,244]){
      k.stand(x,23,-13,214);
      k.rod([x,25,-13],[x,25,7],4,"steel");
    }
    // The two tabs mark the prescribed descents on the fixed left stand.
    for(const d of [[5,9],[7,9],[1,4]][v])k.box([29,129+7*d,-13],17,3,7,"hot");
    k.box([142,24,0],218,11,27,"slate");k.box([142,plate,0],217,12,43,"steel");
    for(const x of [41,244])k.rod([x,plate-11,-13],[x,plate+11,-13],6,"brass");
    k.coil([93,30,0],[93,plate-6,0],12,11,1.75,"blue");
    k.coil([189,30,0],[189,eye-12,0],10,8,1.65+s/600,"mint");
    k.rod([189,eye-12,0],[189,eye,0],2.4,"chrome");
    k.rod([171,eye,0],[207,eye,0],2,"chalk");
    for(const s of [-1,1]){
      const x=189+24*s;
      k.rod([x,plate-6,0],[x,hook,0],2,"brass");
      k.rod([x,hook,0],[189+13*s,hook,0],2,"brass");
    }
    const rack=i=>[291+i*29,109,0];
    k.box([364,192,0],177,45,74,"slate");
    for(let i=0;i<6;i++){
      const x=rack(i)[0],c=50*(i+1)===s?"mint":"steel";
      k.coil([x,78,0],[x,167,0],9,8,1.5+(i+1)/12,c);
      k.rod([x,166,0],[x,170,0],12,c);
    }
    rail(k,0,"フックの隙間",8,g-1,i=>[213,107+7*(d-i-1),0]);
    rail(k,1,"交換用ばね",6,s/50-1,rack);
  });

  solid("field-contact-pressure",(k,{v,q,sent,t})=>{
    k.view(22,31,[229,138,6],472);
    const [r,s]=q,ok=s>r,z=sent?clamp(t/.8):0;
    const ring=(x,y,r,s,h,c)=>k.lathe([x,y,0],[[9.8*s,0],[9.8*s,h],[9.8*r,h],[9.8*r,0],[9.8*s,0]],c);
    k.box([235,203,0],448,17,203,"dark");
    k.stand(122,40,-88,195);k.rod([122,46,-88],[122,46,0],6,"chrome");
    k.rod([122,46,0],[122,87,0],11,"dark");
    k.hoop([122,95,0],9.8*s,2.2,"mint",[0,1,0]);
    for(let i=0;i<3;i++){
      const h=turn*i/3;
      k.rod([122,80,0],[122+9.8*s*sin(h),95,9.8*s*cos(h)],3.8,"brass");
    }
    for(let i=-8;i<=8;i+=2)k.box([122+i*9.8,178,76],1.5,10,11,"steel");
    k.rod([43,166,76],[201,166,76],2.2,"chrome");
    for(const u of [43,201])k.rod([u,189,76],[u,166,76],3.4,"slate");
    if(r)k.hoop([122,96,0],9.8*r,1.8,"hot",[0,1,0]);
    if(ok)ring(122,134,r,s,38,"steel");
    else for(const a of [r,s])k.hoop([122,131,0],9.8*a,2,"red",[0,1,0]);
    for(const d of [1,-1]){
      const x=d<0?122-9.8*r:122+9.8*s;
      k.rod([122,166,76],[x,166,76],2.6,d<0?"hot":"mint");
      k.ball([x,166,76],6,d<0?"hot":"mint");
    }
    k.box([122,191,0],176,8,177,"slate");
    k.box([343,191,0],184,8,180,"ceramic");
    if(sent&&ok&&z>0){
      if(z===1)ring(343,187,r,s,1.6,"blue");
      else for(let j=0;j<3*(s-r);j++){
        const d=9.8*(r+(j+.5)/3);
        k.path(arc(56,u=>[343+d*sin(turn*z*u),185,-d*cos(turn*z*u)]),1.8,"blue");
      }
    }
    if(sent&&!ok&&z>0){
      for(const [d,c]of [[r,"hot"],[s,"red"]])k.path(arc(56,u=>[343+9.8*d*sin(turn*z*u),184,-9.8*d*cos(turn*z*u)]),2,c);
      if(z===1)for(const s of [-1,1])k.rod([311,181,-32*s],[375,181,32*s],2.8,"red");
    }
    if(sent&&ok&&z===1)k.arrow([275,56,0],[275,56+[80,44,60][v],0],3,"hot");
    rail(k,0,"内側のゲージ",8,r,i=>[122-9.8*i,166,76]);
    rail(k,1,"外側のゲージ",7,s-2,i=>[122+9.8*(i+2),166,76]);
  });

  solid("field-impulse",(k,{v,q,sent,t})=>{
    k.view(14,43,[230,125,-5],486);
    const [a,n]=q,h=rad(a),amount=sent?n*t:0,count=min(n-1,Math.floor(amount)),left=sent?n-1-count:n;
    const X=x=>241+1.35*(x-248),level=139;
    const r=a?78*cos(h/2)/sin(h/2):0;
    const point=u=>a?[X(225+r*sin(h*u)),level,-1.35*r*(1-cos(h*u))]:[X(225+156*u),level,0];
    const line=arc(32,point),start=[X(174),level,0];
    k.box([233,170,0],458,24,267,"dark");
    k.hoop([X(303),156,0],105.3,2.4,"slate",[0,1,0]);
    const tip=j=>[X(303+78*cos(rad(-150+30*j))),level,-105.3*sin(rad(-150+30*j))];
    for(let j=0;j<11;j++)k.ball([tip(j)[0],156,tip(j)[2]],3,"steel");
    // Follow the circular bend by arc length, including the
    // straight entrance. Vertical guide rods support the transparent tube.
    const path=[start,...line];
    k.path(path.map(([x,y,z])=>[x,y+9,z]),3,"steel");k.path(path,8,"glass");
    for(const [x,y,z] of [start,point(0),point(.5),point(1)])k.rod([x,158,z],[x,y+9,z],3,"steel");
    k.hoop(point(1),8,2.2,"mint",[cos(h),0,-sin(h)]);
    const feed=i=>[81,level-17*i,0];
    k.rod([81,158,0],[81,42,0],12,"glass");k.rod([81,158,0],[81,149,0],21,"steel");
    k.rod([81,139,0],start,6,"slate");
    for(let j=0;j<6;j++)k.hoop(feed(j),12,1.1,"steel",[0,1,0]);
    for(let j=0;j<left;j++)k.ball(feed(j),7.4,"hot");
    k.hoop(feed(n-1),12,2,"hot",[0,1,0]);
    rail(k,0,"管の出口",11,a/30+5,tip);rail(k,1,"マガジンの球数",6,n-1,feed);
    if(!sent)return;
    const len=a?r*h:156,at=(51+len)*(amount-count);
    const f=max(0,(at-51)/len),angle=f*h;
    const [x,y,z]=at<51?[X(174+at),level,0]:point(f);
    k.ball([x,y,z],7.4,"hot");k.arrow([x,y,z],[x+27*cos(angle),y,z-27*sin(angle)],1.7,"sun");
    const u=count*(1-cos(h))+1-cos(angle),w=-count*sin(h)-sin(angle);
    k.ball([119,152,78],4,"chrome");k.arrow([119,152,78],[119+9*u,152,78-9*w],2.5,"ray");
  });

  solid("field-skateboard-push",(k,{v,q,sent,t})=>{
    k.view(-14,23,[220,141,25],503);
    const [d,T,goal]=[[2,4,4],[3,4,6],[2,3,5]][v],[j,r]=q;
    const u=j/40,meet=d/u,b=u-r/40,w=r/80;
    const stop=meet>=T?T:b>=w?meet:d+b*(T-meet)<=-u*T?(b*meet-d)/(b+u):T;
    const now=!sent?0:meet>=T?T*t:t<.5?2*meet*t:meet+(2*t-1)*(stop-meet);
    const dt=max(0,now-meet),X=x=>225+14.4*x;
    const at=[-u*now,u*min(now,meet)+b*dt,d+w*dt];
    k.box([212,181,0],460,16,135,"slate");
    k.box([212,198,28],462,18,194,"dark");
    for(const x of [0,goal])k.box([X(x),172,0],4,2,129,x?"sun":"chalk");
    // Separate lanes keep the point-mass encounter readable in depth.
    for(let i=0;i<3;i++){
      const x=X(at[i]),z=38*(1-i),c=["blue","mint","hot"][i],s=i===2?1.2:1;
      const P=(a,h,v=0)=>[x+s*a,162-h*s,z+s*v];
      for(const d of [-13,13])disc(k,x+d,168,z,5,21,"rubber");
      k.box([x,161,z],37,5,21,c);
      for(const d of [-1,1]){
        // Adjacent lanes share a contact plane. The riders reach for
          // that plane as their positions coincide, then release.
          const nearB=i===1&&now>=meet/2,peer=i===1?(nearB?2:0):1;
          const active=i===1||i===0&&now<meet/2||i===2&&now>=meet/2;
          const near=active?clamp(1-abs(x-X(at[peer]))/14.4):0;
          const touch=19*(i-peer)*near;
          const shoulder=P(d*5,37),elbow=P(d*(10-near),29,0.5*touch/s);
          const hand=P(d*(13*(1-near)+7*near/s),32*(1-near)+34*near/s,touch/s);
        k.rod(P(d*3,21),P(8*d,12),3,"slate");
        k.rod(P(8*d,12),P(8*d,4),2.8,"dark");
        k.box(P(8*d,3),8,3,6,"ceramic");
        k.rod(shoulder,elbow,2.6,c);k.rod(elbow,hand,2.3,c);k.ball(hand,2.9,"ceramic");
      }
      k.rod(P(0,20),P(0,39),6*s,c,7*s);k.ball(P(0,46),7*s,"ceramic");k.ball(P(0,49),7.3*s,"dark",4*s,7.4*s);
      const speed=i===0?-u:i===1?now>=meet?b:u:now>=meet?w:0;
      if(sent)k.arrow(P(0,61),P(10*speed/s,61),2.15,c);
    }
    for(const i of [0,1]){
      const x=108+223*i,p=j=>[x-74+24*j,174,97];
      k.box([x,192,97],198,28,61,"slate");
      k.rod(p(0),p(6),3,"chrome");
      for(let j=0;j<7;j++)k.box([p(j)[0],178,115],2,2,9,"steel");
      k.box(p(q[i]/20-1),17,15,25,i?"hot":"mint");
      rail(k,i,i?"乙丙の力積":"甲乙の力積",7,q[i]/20-1,p);
    }
  });

  solid("field-potential",(k,{v,q,sent,t})=>{
    k.view(-8,28,[239,131,-5],487);
    const [start,initial]=[[3,4.5],[7,3],[3,7.5]][v];
    const heights=[10,7,4,1,4,7,4,1,4,7,10];
    const potential=x=>(heights[Math.floor(x)]+heights[Math.ceil(x)])/2;
    const E=potential(start)+initial,X=x=>47+39*x,Y=u=>178-14*u;
    const reachable=x=>potential(x)===E&&heights.every((h,i)=>i<min(x,start)||i>max(x,start)||h<=E);
    // On each linear part of U, acceleration is constant. A common
    // sqrt(2/m) in the speed cancels when normalizing each leg's time.
    const stops=run(21,i=>.5*i).filter(reachable);
    const leg=(a,b)=>{
      const segments=[];
      const step=.5*Math.sign(b-a);
      let total=0;
      for(let j=a;j!==b;j+=step){
        const v=sqrt(E-potential(j)),w=sqrt(E-potential(j+step)),dt=1/(v+w);
        segments.push({j,v,w,t:total,dt});total+=dt;
      }
      return f=>{
        if(f<=0)return [a,E-potential(a)];
        if(f>=1)return [b,E-potential(b)];
        const seg=segments.find(s=>s.t+s.dt>=f*total)||segments.at(-1);
        const {j,v,w,t,dt}=seg,u=max(0,min(1,(f*total-t)/dt));
        const speed=v+(w-v)*u;
        return [j+step*u*(v+speed)/(v+w),speed*speed];
      };
    };
    const right=leg(start,stops[1]),left=leg(stops[1],stops[0]);
    // U is plotted vertically. The particle itself moves along the
    // horizontal x rail, so the relief cannot be mistaken for a ramp.
    k.box([240,207,0],448,13,141,"dark");
    k.prism([[X(0),199],...heights.map((u,i)=>[X(i),Y(u)]),[X(10),199]],-44,16,"slate");
    const track=heights.map((u,i)=>[X(i),Y(u),-34]);
    k.path(track,2.6,"chrome");
    for(let i=0;i<11;i++)k.rod([X(i),192,-30],[X(i),Y(heights[i]),-30],1.1,"steel");
    for(const z of [13,51])k.rod([X(0),176,z],[X(10),176,z],3.2,"steel");
    for(let i=0;i<2;i++){
      const z=i?51:13,c=i?"blue":"mint",ring=j=>[X(j*.5),176,z];
      k.hoop(ring(q[i]*2),9,3,c,[1,0,0]);
      k.rod(ring(q[i]*2),[X(q[i]),Y(potential(q[i])),z],1.8,c);
      k.rod([X(q[i]),Y(potential(q[i])),z],[X(q[i]),Y(potential(q[i])),-34],1.4,c);
      k.ball([X(q[i]),Y(potential(q[i])),z],4,c);
      rail(k,i,i?"右の折り返し":"左の折り返し",21,2*q[i],ring);
    }
    for(const x of [X(0),X(10)])k.box([x,190,32],9,23,51,"slate");
    const [x,K]=!sent?[start,initial]:t<=.5?right(2*t):left(2*t-1);
    k.ball([X(x),176,32],9,"hot");
    if(sent){
      k.rod([X(0),Y(E),-24],[X(10),Y(E),-24],2.1,"hot");
      k.rod([X(x),Y(E),-24],[X(x),Y(E-K),-24],3,"sun");
      k.rod([X(x),Y(E-K),-24],[X(x),176,32],1.2,"mint");
      k.ball([X(x),Y(E-K),-24],5,"sun");
    }
  });

  solid("field-hydroelectric-power",(k,{v,q,sent,t})=>{
    k.view(21,17,[231,124,0],475);
    const [z,T]=q,h=[10,12,8][v],head=sent?h-(h-z)*t:z;
    const Y=a=>197-14*a,level=i=>[204,Y(i+1),73],mark=i=>[259+12*i,133,37];
    k.box([229,217,0],436,16,172,"slate");
    k.box([119,203,0],154,12,154,"dark");
    // A 10 by 10 metre reservoir. Tailwater is the bottom datum.
    for(const i of [-1,1]){
      k.box([119+72*i,109,0],4,176,146,"glass");
      k.box([119,109,72*i],140,176,4,"glass");
      for(const j of [-1,1])k.rod([119+72*i,197,72*j],[119+72*i,20,72*j],2.8,"steel");
    }
    k.box([119,197-7*head,0],139,14*head,139,"water");
    k.box([119,Y(head),0],138,1.4,138,"haze");
    // Before discharge the selected final level is shown, with the
    // starting head marked along the front wall, as on the graph.
    for(let i=0;i<8;i++)k.rod([53+17*i,Y(h),74],[64+17*i,Y(h),74],1.45,"chalk");
    k.rod([204,209,73],[204,17,73],3.5,"chrome");
    for(let i=1;i<=12;i++)k.rod([204,Y(i),73],[192,Y(i),73],1.3,"steel");
    k.box(level(z-1),18,9,14,"mint");
    axle(k,252,182,0,12,123,"steel");axle(k,376,182,0,12,108,"steel");
    disc(k,323,175,0,32,27,"dark");disc(k,323,175,14,25,7,"blue");
    // Volumetric indicator turns with the cumulative discharge.
    const angle=sent?turn*(h-head):0;
    for(let i=0;i<6;i++)k.rod([323,175,19],[323+21*sin(i*PI/3+angle),175+21*cos(i*PI/3+angle),19],2.1,"chrome");
    k.box([343,145,36],189,10,20,"dark");
    k.box([343,65,-36],143,115,17,"slate");
    for(const x of [299,369]){
      k.box([x,64,-26],35,102,5,"dark");
      k.rod([x,123,-36],[x,210,-36],4,"chrome");
      for(let i=0;i<=5;i++)k.box([x-12,110-i*18,-22],8,2,3,"steel");
    }
    k.rod(mark(0),mark(14),3,"chrome");k.box(mark(T/25-2),14,17,20,"hot");
    for(let i=0;i<15;i++)k.box([mark(i)[0],139,46],2,5,10,"steel");
    for(const x of [257,429])k.rod([x,148,39],[x,209,39],4.5,"slate");
    if(sent){
      const m=Y((z+h)/2);
      if(t>=.5)k.rod([53,m,74],[185,m,74],1.85,"sun");
      // Match the power and energy readouts on fixed linear ranges.
      const energy=.4*(h*h-head*head),power=800*(h-z)*head/T;
      for(const [x,ratio,c]of [[299,energy/60,"hot"],[369,power/2200,"mint"]]){
        const tip=[x,110-90*ratio,-17];
        k.rod([x,110,-17],tip,5,c);
        k.box(tip,17,3.6,10,c);
      }
    }
    rail(k,0,"最後の落差",h-1,z-1,level);
    rail(k,1,"放流時間",15,T/25-2,mark);
  });

  solid("field-centripetal",(k,{v,q,sent,t})=>{
    k.view(22,47,[231,133,-12],424);
    const [r,w]=q,a=sent?t*w:w;
    const P=(d,b,h=0)=>[173+15*d*cos(b),135-h,95-15*d*sin(b)];
    k.box([233,167,-8],400,31,305,"slate");
    for(let j=0;j<9;j++)k.rod(P(4+j,0,-15),P(4+j,-.04,-15),1.4,"chalk");
    k.rod(P(0,0,-18),P(0,0,11),12,"brass");
    k.path(arc(37,f=>P(14.5,1.9*f,-15)),2.4,"chrome");
    const knob=i=>P(14.5,.5+i/10,-9);
    for(let j=0;j<14;j++)k.rod(P(14.3,.5+j/10,-13),P(14.9,.5+j/10,-13),1.3,"ceramic");
    k.ball(knob(10*w-5),7,"blue");
    k.rod(P(0,a),P(r,a),5.5,"steel");
    for(const [i,c]of [[0,"mint"],[1,"hot"]]){
      const d=r-2*i;
      k.rod(P(d,a,-6),P(d,a,12),10,c);k.ball(P(d,a,14),4,"steel");
      k.path(arc(42,f=>P(d,w*f,-15)),1.55,sent?"dark":c);
      if(sent){
        if(a>0)k.path(arc(42,f=>P(d,a*f,-14)),1.8,c);
        const height=i?21:43;
        k.rod(P(d,a,12),P(d,a,height),1.4,c);
        k.arrow(P(d,a,height),P(d-4.375*d*w*w/15,a,height),2.35,c);
      }
    }
    rail(k,0,"外側のセンサー",9,r-4,i=>P(4+i,a));
    rail(k,1,"角速度の目盛",14,10*w-5,knob);
  });

})(window.ProbeLab);
