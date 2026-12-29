/* Optical benches, electromechanical rigs and dynamics in extended.js.
   Additional positions and phase variables come from each running model.
   Clearances and wall thicknesses are illustrative. */
(function(spatial){
  "use strict";
  const {solid}=spatial;
  const {sin,cos,sqrt,atan2,PI,min,max,abs}=Math;
  const tau=2*PI,rad=PI/180,turns=[-1,1],vertical=[0,1,0];
  const sample=(n,at)=>Array.from({length:n+1},(_,i)=>at(i/n));
  const unit=v=>min(1,max(0,v));

  // Include the current point even for non-linear scales. The exact
  // physical reading should survive picking up and putting down a grip.
  function move(k,label,index,value,low,high,point,count=1){
    const ticks=new Set(sample(count,t=>low+(high-low)*t));
    ticks.add(value);
    k.adjust(label,point(value),index,[...ticks].sort((a,b)=>a-b).map(v=>[...point(v),v]));
  }

  function dial(k,x,y,z,r,fraction,caseColor="steel",ghost){
    k.rod([x,y,z-12],[x,y,z],r,caseColor);
    k.rod([x,y,z],[x,y,z+1],.91*r,"ceramic");
    const point=(v,u,q=1.5)=>[x+u*r*sin((v-.5)*3.2),y+.28*r-u*r*cos((v-.5)*3.2),z+q];
    for(let i=0;i<=10;i++)k.rod(point(i/10,i%5?.65:.62),point(i/10,.76),max(.65,r*.025),"dark");
    if(ghost!=null)k.rod(point(ghost,0,2),point(ghost,.77,2),1,"blue");
    const v=unit(fraction);k.rod(point(v,0,3),point(v,.74,3),max(1,r*.05),"red",.4);
    k.ball(point(v,0,3),max(2,r*.1),"brass");
  }
  function rail(k,x,y,len,depth=50,z=0){
    k.box([x,y+8,z],len,16,depth,"dark");
    for(const side of turns)k.box([x,y+1,z+side*(depth/2-4)],len,3,5,"steel");
  }
  function load(k,x,y,z,r,h){
    k.rod([x,y,z],[x,y+h,z],r,"steel");
    k.rod([x,y+4,z],[x,y+h-4,z],r+1,"brass");
    k.hoop([x,y-3,z],4,1.7,"dark");
  }
  function consoleBox(k,x,y,w,h,z=-32){
    k.box([x,y,z-10],w+13,h+14,20,"slate");
    k.box([x,y,z],w,h,3,"rubber");
    for(const dx of turns)k.rod([x+w*.42*dx,y+h/2,z-10],[x+w*.42*dx,y+h/2+11,z-10],6,"dark");
  }
  solid("lesson:apparent-weight",(k,{s:{a:m,b:acc,v:N,tau:t}})=>{
    // A fixed observer inside the lift sees the storeys move past.
    k.view(24,8,[220,120,4],413);
    for(const x of [84,255]){
      k.box([x,119,-36],13,217,13,"slate");
      const offset=(acc*t*t*.5/3.2%1+1)%1;
      for(let j=0;j<4;j++)k.box([x,10+(j+offset)*53,-28],19,3,4,"hot");
    }
    const w=43+(m-20)*.26;
    for(const y of [27,209])k.box([170,y,0],169,9,118,"steel");
    k.box([170,118,-49],160,177,4,"glass");
    k.box([170,195,0],84,15,68,"dark");
    k.box([170,184,0],80,7,65,"mint");
    for(const side of turns){
      const x=170+side*w*.23;
      k.rod([x,179,0],[x,132,0],7,"blue",9);
      k.box([x,177,5],15,7,23,"rubber");
      k.rod([170+side*w*.45,94,0],[170+side*w*.57,134,4],5,"ceramic");
      k.ball([170+side*w*.57,135,4],5,"wood");
    }
    k.rod([170,135,0],[170,90,0],w*.38,"blue",w*.49);
    k.ball([170,70,0],17,"wood",20,17);
    k.ball([170,60,-2],18,"dark",12,18);
    k.arrow([124,177,44],[124,177-115*N/1780,44],3,"glow");
    k.arrow([214,116,44],[214,116+65*m/100,44],3,"sun");
    k.box([346,143,-7],95,130,36,"slate");
    dial(k,346,130,25,41,N/1800,"chrome");
    if(acc)k.arrow([346,44+acc*2.5,0],[346,44-acc*2.5,0],2.5,"mint");
    move(k,"乗客の質量",0,m,20,100,q=>[214,116+65*q/100,44]);
    // The lift controller has a central detent for zero acceleration.
    k.rod([271,57,0],[271,169,0],2,"slate");
    for(const side of [-1,0,1])k.box([271,113+side*56,4],side?9:16,2,3,"ceramic");
    k.box([271,113-7*acc,6],14,7,11,"mint");
    move(k,"上下の加速度",1,acc,-8,8,q=>[271,113-7*q,12]);
    k.mark("体重計からの垂直抗力",[124,177-115*N/1780,44]);
    k.mark("荷重の指針",[346,139,28]);
  });

  solid("lesson:spring-series-parallel",(k,{s:{a,b,wob}})=>{
    k.baseplate(240,218,365,99);
    for(const x of [80,400])k.stand(x,23,-10,218);
    k.box([240,28,-7],341,9,24,"dark");
    const force=1.96*wob, free=31;
    const join=35+free+force*210/a,end=join+4+free+force*210/b,plate=35+free+force*210/(a+b);
    function spring(x,y0,y1,c,m){
      k.coil([x,y0,0],[x,y1,0],8+c*.075,9,1.7,m);
    }
    spring(152,35,join,a,"blue");spring(152,join+4,end,b,"copper");
    k.rod([152,join-2,0],[152,join+7,0],9,"steel");
    spring(296,35,plate,a,"blue");spring(342,35,plate,b,"copper");
    k.box([319,plate,0],75,6,21,"steel");
    load(k,152,end+4,0,16,24);load(k,319,plate+5,0,16,24);
    move(k,"青いばね",0,a,10,80,q=>[152,35+free+force*210/q,8],35);
    move(k,"銅色のばね",1,b,10,80,q=>[152,join+4+free+force*210/q,12],35);
    k.mark("並列の支持板",[318,plate,12]);
  });

  solid("lesson:center-of-mass",(k,{s:{a,b,v:cm,xfm,th}})=>{
    const f=59+36*xfm;
    k.view(-16,16,[238,140,0],460);
    rail(k,239,209,428,66);
    k.prism([[f-26,209],[f+26,209],[f,146]],0,42,"brass");
    const P=(x,y,z=0)=>[f+36*(x-xfm)*cos(th)-y*sin(th),146+36*(x-xfm)*sin(th)+y*cos(th),z];
    k.box(P(5,-6),380,12,38,"wood",th);
    for(let j=0;j<=10;j++)k.box(P(j,-6,19.5),1.8,j%5?5:11,1.3,"chalk",th);
    for(const [x,m,c] of [[0,a,"blue"],[10,b,"red"]]){
      const h=14+6*m;
      k.box(P(x,-12-h/2),29,h,32,c,th);
      k.box(P(x,-9-h),31,5,33,"steel",th);
    }
    k.ball(P(cm,-11,23),5,"glow");
    move(k,"左のおもり",0,a,1,10,q=>P(0,-23-6*q,16));
    move(k,"右のおもり",1,b,1,10,q=>P(10,-23-6*q,16));
    k.mark("可動支点",[f,157,21]);k.mark("系の重心",P(cm,-11,23));
  });

  solid("lesson:force-time-profile",(k,{s})=>{
    const {b:dt,v:Favg,tc,Fpk,Fnow,Jnow,F0,T0,tTick,fTick,phase,inC,soft,pad,travel}=s;
    const {box,rod,path,mark}=k;
    k.view(-10,10,[235,116,0],472);
    consoleBox(k,145,114,257,178,0);

    // Single-stroke luminous digits fixed to the instrument glass. The
    // graduations stay visible even with floating part labels turned off.
    // Each pair gives (column,row) in a 5 × 9 character cell.
    const chars={
      "0":"104051584919080110","1":"123039 0959","2":"0110405153080959",
      "3":"0050244455584909","4":"49400656","5":"5000044455584909",
      "6":"50200208194958554404","7":"005019","8":"14030110405153441405081949585544",
      "9":"09395751401001041555","F":"500009 0444","N":"09005950","t":"20283959 0353",
      "J":"00505849190806","s":"531304153547481908","(":"402112172849",")":"103142473819","=":"0353 0656"
    };
    const number=value=>String(+value.toFixed(2));
    const text=(str,x,y,h,col="chalk",align=0)=>{
      const scale=h/9,unit=c=>c==="."||c==="·"?4:c===" "?5:8;
      const start=x-Array.from(str).reduce((w,c)=>w+unit(c),0)*scale*(align+1)/2;
      let X=start;
      for(const c of str){
        if(c==="."||c==="·")k.ball([X+scale,c==="."?y+.44*h:y,4.5],scale,col);
        else for(const chain of chars[c]?.split(" ")||[]){
          const points=[];
          for(let i=0;i<chain.length;i+=2)
            points.push([X+(+chain[i])*scale,y-h/2+(+chain[i+1])*scale,4.5]);
          path(points,.62*scale,col);
        }
        X+=unit(c)*scale;
      }
    };
    const x0=65,x1=258,y0=59,y1=172;
    const X=t=>x0+(x1-x0)*t/T0,Y=f=>y1-(y1-y0)*f/F0;
    for(let i=1;i<=4;i++){
      const a=tTick*i/4,b=fTick*i/4,c=i%2?"dark":"slate";
      rod([X(a),y0,2],[X(a),y1+3,2],.65,c);
      rod([x0-3,Y(b),2],[x1,Y(b),2],.65,c);
      if(!(i%2)){
        text(number(a),X(a),188,10.3);
        text(number(b),x0-6,Y(b),10.3,"chalk",1);
      }
    }
    path([[x0,y0,3],[x0,y1,3],[x1,y1,3]],.85,"steel");
    text("0",x0-6,y1+7,10.3,"chalk",1);
    text("F(N)",26,41,11,"ray",-1);
    text("t(s)",261,41,11,"ray",1);
    const avg="F="+number(Favg)+" N";
    text(avg,145,41,11,"sun");
    const barX=145-(8*avg.length-3-(avg.includes(".")?4:0))*11/18;
    rod([barX,32,4],[barX+7,32,4],.8,"sun");
    const dot=q=>[X(dt*q),Y(Fpk*sin(PI*q)),5.3];
    const peak=dot(.5),probe=[X(tc),Y(Fnow),6];
    if(phase>0){
      const pts=sample(48,u=>dot(u*phase));
      const area=pts.map(([x,y])=>[x,y]);
      if(inC)area.push([X(tc),y1]);
      if(phase>.001)k.prism(area,3.7,.8,"water");
      path(pts,1.55,"glow");
      if(inC)rod([X(tc),y1,5],probe,.85,"glow");
    }
    // Dashed prediction ends exactly where the integrated trace begins.
    for(let i=0;i<17;i++){
      const a=max(i/17,phase),b=(i+.7)/17;
      if(a<b)path(sample(4,t=>dot(a+(b-a)*t)),1.2,"ray");
    }
    for(let i=0;i<11;i++){
      const x=t=>X(dt*(i+t)/11);
      rod([x(0),Y(Favg),6.4],[x(.63),Y(Favg),6.4],1.1,"sun");
    }
    k.ball([X(dt),y1,4.8],2.1,"ray");k.ball(probe,3.2,"hot");

    // The sensor head retreats by precisely the amount that the buffer
    // compresses. The cart's front face remains in contact until release.
    const length=pad*.82,face=424-length,hit=face-25,x=312+(hit-312)*travel;
    rail(k,368,196,186,54,8);
    box([442,172,8],30,46,38,"dark");box([426,175,8],6,22,32,"steel");
    box([442,159,28],23,9,2,"slate");
    box([430.5+11.5*Fnow/F0,159,30],23*Fnow/F0,6,2,"sun");
    // A separate acquisition module shows sensor time, never the slowed
    // playback clock. Its fill is the exact fraction of impulse delivered.
    box([372,68,-8],162,66,15,"slate");box([372,68,1],152,57,2,"rubber");
    text("t="+number(tc)+" s",372,53,11,"ray");
    text("J="+number(Jnow)+" N·s",372,75,11,"glow");
    box([372,90,3],132,3,1,"slate");
    box([306+66*Jnow/s.a,90,4],132*Jnow/s.a,3,1,"glow");
    rod([433,102,-9],[433,149,-9],5,"steel");
    path([[442,149,0],[455,131,-2],[451,85,-7]],2,"copper");
    path([[321,101,-10],[301,119,-10],[279,119,-10]],2,"copper");
    if(soft)k.coil([face,175,8],[424,175,8],6.7,7,1.45,"steel");
    else box([424-length/2,175,8],length,19,26,"rubber");
    box([face-2,175,8],4,24,31,"chrome");
    cart(k,x,196,"blue",8,42);
    if(inC)k.arrow([face-5,149,11],[face-5-72*Fnow/F0,149,11],2.3,"sun");
    mark("ピーク "+number(Fpk)+" N",peak);
    // A calibrated charge bar and a timing collar stay independent from
    // the rescaling axes of the oscilloscope during impact.
    const sy=q=>139-32*(q-5)/75,tx=q=>299+113*(q-.1)/3.9;
    rod([299,139,4],[299,107,4],2,"slate");
    box([299,sy(s.a),5],12,5,6,"glow");
    move(k,"力積の設定",0,s.a,5,80,q=>[299,sy(q),8]);
    rod([299,207,30],[412,207,30],2,"steel");
    box([tx(dt),207,30],7,9,8,"hot");
    move(k,"力を加える時間",1,dt,.1,4,q=>[tx(q),207,34]);
    mark("力センサー",[442,159,30]);
  });

  solid("lesson:rocket-equation",(k,{s:{a:ve,b:ratio,u,on,vNow,alt}})=>{
    const y=179-42*unit(alt/26000),fuel=87*(1-1/ratio)*(1-u);
    k.view(-23,10,[228,126,0],390);
    const body=(y1,y2,r,mat,r2=r)=>k.rod([173,y+y1,0],[173,y+y2,0],r,mat,r2);
    body(-123,-91,0,"ceramic",28);body(-91,0,28,"glass");body(-91,-83,28.5,"slate");
    body(-fuel,0,25,"hot");body(-4,3,29,"steel");body(3,10,21,"dark",15);
    body(10,24,14,"slate",23);
    for(const d of turns)k.prism([[173+27*d,y-31],[173+44*d,y+8],[173+27*d,y+3]],0,7,"red");
    if(on){body(24,34+ve*.008,13,"sun",0);body(24,31+ve*.006,21,"haze",0);}
    consoleBox(k,303,128,129,143,0);
    k.rod([249,187,3],[356,187,3],1,"steel");
    const tr=q=>[249+106*q,187-111*ve*Math.log(1/(1-q*(1-1/ratio)))/10400,6];
    k.path(sample(40,tr),2.2,"ray");k.ball([249+106*u,187-111*vNow/10400,6],4,"glow");
    // A notch outside the transparent fuselage shows the original
    // propellant fraction, even after the engine cuts off.
    k.rod([140,y-80,21],[140,y,21],1.5,"steel");
    k.box([140,y-87*(1-1/ratio),21],12,5,6,"hot");
    move(k,"初期充填率",1,ratio,1.1,8,q=>[140,y-87*(1-1/q),24],48);
    const nozzle=q=>[173,y+31+q*.006,22];
    k.rod(nozzle(500),nozzle(5000),1.3,"slate");k.ball(nozzle(ve),3,"glow");
    move(k,"噴出速度",0,ve,500,5000,nozzle);
    k.mark("速度の増分",tr(u));
  });

  function cart(k,x,y,body="mint",z=0,w=49){
    k.box([x,y-19,z],w,19,27,body);
    k.box([x,y-10,z],w+2,5,29,"steel");
    for(const s of turns)for(const u of turns){
      const dx=x+w*.29*s;
      k.rod([dx,y-7,z+13*u],[dx,y-7,z+17*u],7,"rubber");
      k.rod([dx,y-7,z+17*u],[dx,y-7,z+17.8*u],3,"brass");
    }
  }

  solid("lesson:work-angle",(k,{s:{a:F,b:theta,u}})=>{
    const x=137+173*u,angle=theta*rad,h=104,dx=cos(angle),side=theta>90?-1:1;
    rail(k,240,150,405,64);
    k.box([x,127,0],54,44,42,"wood");
    k.box([x,127,21],7,43,2,"steel");
    const anchor=x+side*28,reach=20+.85*F;
    k.hoop([anchor,116,0],4,1.5,"brass");
    k.arrow([anchor,116,0],[anchor+dx*reach,116-reach*sin(angle),0],2.6,"sun");
    k.arrow([137,198,0],[137+173*u,198,0],2.1,"ray");
    k.arrow([anchor,h+28,33],[anchor+dx*reach,h+28,33],2.3,dx<0?"red":"mint");
    for(const x of [137,310])k.rod([x,145,30],[x,165,30],2.1,"hot");
    const turn=q=>[anchor+.66*reach*cos(rad*q),116-.66*reach*sin(rad*q),0];
    k.ball(turn(theta),4,"mint");
    move(k,"力の向き",1,theta,0,180,turn,36);
    move(k,"引く力",0,F,5,100,q=>[anchor+dx*(20+.85*q),116-(20+.85*q)*sin(angle),0]);
    k.mark("路面に沿う分力",[anchor+dx*reach,h+28,33]);
  });

  solid("lesson:power-lab",(k,{s:{a:work,b:duration,u}})=>{
    k.baseplate(238,215,392,118);
    k.stand(268,29,-10,215);
    k.box([305,33,-10],109,10,15,"slate");
    k.rod([345,47,-16],[345,47,4],16,"brass");k.hoop([345,47,4],14,2,"chrome");
    k.rod([345,47,-17],[345,47,7],4,"steel");
    const y=169-98*u,h=17+18*unit(work/3000),speed=1/duration;
    k.path([[153,169,0],[333,36,0],[345,30,0],[355,34,0],[361,47,0],[361,y,0]],1.5,"ceramic");
    load(k,361,y,0,15+h*.23,h);
    k.box([142,184,0],88,61,58,"blue");
    k.rod([142,181,25],[142,181,42],23,"steel");k.hoop([142,181,43],20,3,"dark");
    k.ball([142+14*cos(tau*u*3),181+14*sin(tau*u*3),45],3,"hot");
    if(u<1)k.arrow([402,y,0],[402,y-18-42*speed,0],2,"glow");
    const dial=q=>[142+20*sin(4*(q-1)/29-2),181-20*cos(4*(q-1)/29-2),46];
    k.ball(dial(duration),4,"mint");
    move(k,"巻き上げ時間",1,duration,1,30,dial,29);
    move(k,"昇降の仕事",0,work,100,3000,q=>[361,y+17+18*q/3000,0]);
    k.mark("定滑車",[345,47,6]);
  });

  solid("lesson:friction-thermal",(k,{s:{a:mu,b:d,dist}})=>{
    const x=67+16*dist,last=67+16*d;
    const pad=mu<.15?"glass":mu<.45?"wood":mu<.75?"rubber":"copper";
    rail(k,230,180,404,88);
    k.box([230,173,0],404,13,88,pad);
    for(let j=0;j<=20;j++)k.box([67+16*j,166,40],1,1,j%5?7:14,"chalk");
    k.box([x,144,0],49,45,41,"steel");k.box([x,163,0],49,6,41,"copper");
    if(dist>.01)k.box([(67+x)/2,165,0],x-67,1.5,38,mu*dist<2?"brass":mu*dist<7?"hot":"red");
    k.box([last,155,35],4,20,7,"mint");
    k.rod([x,121,0],[x,111,0],5,"dark");
    k.path([[x,110,0],[x,66,-5],[350,66,-10]],1.9,"rubber");
    dial(k,377,65,-10,32,dist*mu/20);
    const texture=q=>[84+128*(q-.05)/.95,184,47];
    k.rod(texture(.05),texture(1),2,"steel");
    k.box(texture(mu),7,13,6,"brass");
    move(k,"摩擦係数",0,mu,.05,1,texture);
    move(k,"終点ストッパー",1,d,1,20,q=>[67+16*q,155,35]);
    k.mark("熱量計",[377,65,1]);
  });

  solid("lesson:banked-curve",(k,{s:{a:r,b:theta,ph}})=>{
    const radius=97+58*(r-20)/180,angle=theta*rad;
    k.view(-22,33,[240,135,0],472);
    const at=(a,d=0,h=0)=>{
      const ri=radius+d*cos(angle)-h*sin(angle);
      return [240+ri*cos(a),138-d*sin(angle)-h*cos(angle),ri*sin(a)];
    };
    // A revolved section keeps the bank continuous around the bend.
    const section=(d,h)=>[radius+d*cos(angle)-h*sin(angle),d*sin(angle)+h*cos(angle)];
    k.lathe([240,138,0],[section(31,-4),section(31,4),section(-31,4),section(-31,-4),section(31,-4)],"slate");
    for(const d of [-29,29]){
      const [r,h]=section(d,4.4);
      k.hoop([240,138-h,0],r,1.35,"ceramic",vertical);
    }
    for(let i=0;i<24;i++){
      const a=i*tau/24;
      k.rod(at(a,0,4.8),at(a+.12,0,4.8),1.12,"hot");
      if(i%3===0){
        const [x,,z]=at(a,22);
        k.rod(at(a,22),[x,213,z],3,"steel");k.rod([x,213,z],[x,219,z],8,"dark");
      }
    }
    const a=ph,side=at(a,0,16);
    // Build the chassis in local tangent and radial coordinates.
    k.box(at(a,0,15),23,10,37,"red",-angle,-a);
    k.box(at(a,0,22),18,8,22,"dark",-angle,-a);
    k.box(at(a,0,26),19,2,21,"red",-angle,-a);
    for(const q of [-12/radius,12/radius])for(const d of [-10,10]){
      const p=at(a+q,d,9),end=at(a+q,d*1.38,9);
      k.rod(p,end,5,"rubber");k.rod(end,at(a+q,d*1.42,9),2.8,"chrome");
    }
    k.arrow(side,at(a,0,67),2.8,"sun");k.arrow(side,[side[0],side[1]+55,side[2]],2.8,"glow");
    move(k,"カーブの外縁",0,r,20,200,q=>[240-(97+58*(q-20)/180)-31*cos(angle),138-31*sin(angle),0]);
    const bank=q=>[240+radius+31*cos(rad*q),138-31*sin(rad*q),0];
    k.ball(bank(theta),4,"mint");
    move(k,"路面の傾き",1,theta,2,45,bank,22);
    k.mark("路面の法線",at(a,0,67));
  });

  solid("lesson:damped-oscillation",(k,{s:{a:A,b:beta,xCm,env}})=>{
    const x=247+10.7*xCm;
    rail(k,238,178,409);
    for(const w of [49,429])k.box([w,138,0],18,80,53,"slate");
    cart(k,x,178);
    k.coil([58,157,0],[x-25,157,0],10,12,1.8,"copper");
    k.rod([x+24,157,0],[420,157,0],3,"steel");
    k.rod([x+35,157,0],[x+54,157,0],9,"brass");
    k.rod([x+29,157,0],[420,157,0],11,"glass");
    k.rod([x+55,157,0],[420,157,0],5+beta*.9,"water");
    for(const d of turns)k.box([247+d*env*10.7,164,27],3,23,4,"hot");
    k.box([247+10.7*A,187,26],5,12,5,"mint");
    move(k,"はじめの位置",0,A,1,12,q=>[247+10.7*q,187,26]);
    const valve=q=>[429,152-9*q,28];
    k.rod(valve(.05),valve(6),2,"steel");k.ball(valve(beta),5,"brass");
    move(k,"減衰バルブ",1,beta,.05,6,valve);
    k.mark("振幅の範囲",[247+env*10.7,164,27]);
  });

  solid("lesson:coupled-oscillators",(k,{s:{a:kap,b:mass,x1,x2}})=>{
    rail(k,238,175,426);
    for(const x of [36,440])k.box([x,144,0],12,63,46,"steel");
    const left=149+55*x1,right=327+55*x2;
    cart(k,left,175,"mint");cart(k,right,175,"blue");
    k.coil([43,156,0],[left-25,156,0],8,8,1.3,"steel");
    k.coil([left+25,156,0],[right-25,156,0],10,7,1.2+.08*kap,"copper");
    k.coil([right+25,156,0],[434,156,0],8,8,1.3,"steel");
    for(const x of [left,right])k.box([x,147-2.5*mass,0],33,5*mass,24,"steel");
    const lock=q=>[left+(right-left)*.5,133-2*q,0];
    k.rod(lock(1),lock(30),2,"chrome");k.rod(lock(1),[(right+left)/2,156,0],2,"steel");
    k.box(lock(kap),13,7,9,"brass");
    move(k,"結合の強さ",0,kap,1,30,lock);
    move(k,"2台のおもり",1,mass,.2,5,q=>[right,147-5*q,12]);
    k.mark("結合ばね",[(left+right)/2,156,10]);
  });

  solid("lesson:hydrostatic-pressure",(k,{s:{a:depth,b:rho,v:P}})=>{
    k.baseplate(238,217,380,127);
    const y=62+4.35*depth;
    k.box([185,132,0],206,140,93,rho>1140?"water":"glass");
    for(const x of [78,292])k.box([x,125,0],6,176,102,"glass");
    for(const z of [-50,50])k.box([185,125,z],213,176,4,"glass");
    k.box([185,210,0],224,13,110,"slate");
    k.box([107,129,55],20,150,4,"ceramic");
    for(let i=0;i<=15;i++)k.box([111,62+i*8.7,58],i%5?8:15,1.4,1,"dark");
    k.rod([198,y,-12],[198,y,16],13,"steel");
    k.rod([198,y,16],[198,y,18],11,"mint");
    k.rod([198,y,18],[198,y,19],4,"dark");
    k.path([[198,y,0],[198,32,0],[209,23,0],[277,23,0],[317,65,0],[370,65,0]],2.7,"dark");
    k.stand(378,85,-9,217);dial(k,378,92,14,43,P/420);
    if(depth>3)k.arrow([156,62,12],[156,y,12],1.8,"brass");
    move(k,"圧力センサー",0,depth,0,30,q=>[198,62+4.35*q,18]);
    // The external collar sets liquid density. It is not a second depth probe.
    const collar=q=>[146+.145*(q-600),208,57];
    k.rod(collar(600),collar(1400),2,"dark");k.box(collar(rho),9,13,6,"mint");
    move(k,"液体の密度",1,rho,600,1400,collar);
    k.mark("ゲージ圧計",[378,92,17]);k.view(14,11);
  });

  solid("lesson:phase-change",(k,{s:{a:m,b:watts,f,temp}})=>{
    k.view(-15,13,[238,121,0],464);
    k.baseplate(235,222,421,153);
    k.box([147,205,0],159,30,124,"ceramic");
    k.rod([147,193,0],[147,185,0],62,"dark");
    for(let i=0;i<5;i++)k.hoop([147,184,0],15+i*10,1.5+watts/1500,watts<500?"copper":watts<1300?"hot":"laser",vertical);
    k.path([[214,207,0],[350,207,0],[350,179,0]],3,"rubber");
    dial(k,350,173,29,36,watts/2000);
    k.box([350,214,5],95,14,68,"dark");
    k.rod([350,183,10],[350,212,10],12,"steel");
    k.lathe([147,181,0],[[0,-2],[52,-2],[52,132],[54,135],[51,135],[50,132],[50,0],[0,0]],"glass");
    k.hoop([147,46,0],52,2,"chrome",vertical);
    const level=106*m/4,y=181-level*min(1,f/.46);
    if(f>0)k.rod([147,181,0],[147,y,0],49,"water");
    const rows=Math.ceil(m/.8),d=20*Math.cbrt(m/(rows*.8)*(1-f));
    if(d>.15)for(let i=0;i<rows;i++)for(let j=0;j<7;j++){
      const theta=tau*(j+.1*i)/7;
      const cx=147+31*cos(theta),cy=min(180-rows*d,y-d*.13)+(i+.5)*d,cz=31*sin(theta);
      k.box([cx,cy,cz],d,.98*d,d,"chalk",.04*i,theta,.035*j);
      k.box([cx,cy-d*.49,cz],d*.94,.55,d*.94,"haze",.04*i,theta,.035*j);
    }
    k.rod([149,26,3],[149,171,3],5,"steel");
    k.ball([149,171,3],6,"red");
    k.rod([149,171,8],[149,154-2.84*temp,8],1.8,"laser");
    for(let i=0;i<=8;i++)k.box([121,162-i*12,45],i%4?7:14,1.25,1,"slate");
    // Trace length, including the flat part, follows the real time ratio.
    const melt=334000/(334000+4186*40),bend=260+147*melt;
    k.stand(272,60,-37,220);k.stand(396,60,-37,220);
    k.box([334,79,-25],184,96,19,"steel");
    k.box([334,79,-14],174,86,6,"dark");
    for(let i=0;i<=4;i++)k.box([334,110-i*16,-10],148,1.4,1.4,"slate");
    for(let i=0;i<=6;i++)k.box([260+i*24.5,78,-10],1.3,64,1.4,"slate");
    const pos=[260+147*melt*f+147*(1-melt)*temp/40,110-64*temp/40,-6];
    if(f>0)k.rod([260,110,-6],[260+147*melt*f,110,-6],1.65,"ray");
    if(temp>0)k.rod([bend,110,-6],pos,1.65,"hot");
    k.ball(pos,4.1,temp>0?"hot":"ray");
    const fill=q=>[90,181-106*q/4,25];
    k.rod(fill(.1),fill(4),1.7,"steel");k.box(fill(m),12,4,7,"mint");
    move(k,"融解後の水位",0,m,.1,4,fill);
    move(k,"電力計",1,watts,100,2000,q=>[350+26.64*sin((q/2000-.5)*3.2),183.08-26.64*cos((q/2000-.5)*3.2),32],32);
    k.mark("温度計",[149,30,7]);k.mark("加熱曲線",[338,35,-12]);
  });

  solid("lesson:sound-intensity",(k,{s:{a:range,b:A,t,v:I}})=>{
    const x=146+8*range;
    rail(k,238,207,423,76);
    k.box([65,135,0],43,143,90,"slate");
    k.rod([85,117,0],[110,117,0],27,"rubber",50);
    k.hoop([110,117,0],50,4,"steel",[1,0,0]);
    k.ball([108+sin(7*t)*A/2,117,0],11,"brass",17,17);
    for(let i=0;i<5;i++){
      const u=(i+t*1.25)%5/5,arc=32+260*u;
      k.path(sample(20,q=>[106+arc*cos((q-.5)*1.53),117+min(arc,112)*sin((q-.5)*1.53),0]),1.1+.21*A*(1-u),"ray");
      k.path(sample(16,q=>[106+arc*cos((q-.5)*1.53),117,min(arc,118)*sin((q-.5)*1.53)]),.9+.16*A*(1-u),"ray");
    }
    k.stand(x,117,0,206);
    k.rod([x-22,117,0],[x+21,117,0],9,"dark");
    k.ball([x-20,117,0],12,"steel");
    k.hoop([x-18,117,0],12,1.4,"brass",[1,0,0]);
    k.path([[x+17,117,0],[x+28,121,0],[x+28,181,0],[428,181,-9],[428,159,-9]],2,"slate");
    // Five decades of relative intensity fit on a logarithmic dial.
    dial(k,428,142,7,30,(Math.log10(I)+3)/5);
    const level=q=>[79,165-q*9,41];
    k.rod(level(1),level(10),2,"dark");k.box(level(A),13,8,8,"brass");
    move(k,"振幅レバー",1,A,1,10,level);
    move(k,"マイク",0,range,1,30,q=>[126+8*q,117,0]);k.view(22,13);
  });

  solid("lesson:air-column-resonance",(k,{s:{a:L,b:f,kL,osc,v:loudness}})=>{
    const air=1.21*L,w=57+air,dx=1.1*osc,h=32*Math.pow(440/f,.35);
    k.baseplate(247,222,278,95);
    k.lathe([253,221,0],[[0,0],[34,0],[34,164],[32,164],[32,2],[0,2]],"glass");
    k.rod([253,221,0],[253,w,0],32,"water");
    k.hoop([253,57,0],34,2,"steel",vertical);
    k.hoop([253,w,0],31,1.8,"ray",vertical);
    k.stand(155,35,0,221);
    k.rod([155,36,0],[211,36,0],3,"dark");
    for(const j of turns)k.beam([211,36+j*10,0],[211+h,36+j*(10+dx),0],5,10,"steel");
    k.box([211,36,0],7,24,10,"brass");
    k.box([310,137,0],15,165,5,"wood");
    for(let i=0;i<=12;i++)k.box([308,57+12.1*i,3],i%3?6:13,1.4,1,"dark");
    k.path(sample(50,q=>[253+26*sin(kL*(1-q))*loudness*osc/100,57+air*q,9]),2.3,"laser");
    for(let i=0;i<10;i++){
      const u=i/10;
      k.hoop([253,57+air*u+min(3,air/30)*sin(kL*(1-u))*loudness*osc/100,0],23,.68,"haze",vertical);
    }
    move(k,"音叉の振動数",1,f,100,800,q=>[211+32*Math.pow(440/q,.35),25,0],28);
    move(k,"水位調整部",0,L,5,120,q=>[278,57+1.21*q,20]);k.view(23,9,[239,118,0],418);
  });

  // Inclination is measured from the surface normal, with both interfaces
  // parallel to x. Every ray and its reference share the same optical plane.
  function rayHead(k,a,b){
    k.rod(a,b,8,"slate");k.rod(a,a.map((v,i)=>.27*v+.73*b[i]),8.5,"brass");k.ball(b,4.8,"laser");
    k.rod([a[0],a[1],-39],a,4,"steel");
  }
  function plate(k){
    consoleBox(k,239,119,384,202,-40);
    for(const x of [68,410]){
      k.box([x,228,-23],49,8,74,"steel");
      k.box([x,220,-31],13,23,18,"slate");
      for(const y of [31,207])k.rod([x,y,-39],[x,y,-34],5,"brass");
    }
  }
  function normal(k,[x,y,z],n){
    for(const side of turns)for(let i=0;i<n;i++){
      const a=y+side*(5+12*i);
      k.rod([x,a,z],[x,a+side*6,z],.94,"steel");
    }
  }
  solid("lesson:critical-angle",(k,{s:{a:n,b:theta,th,t2,tir,Rf}})=>{
    plate(k);
    const at=(r,a,j=1)=>[240+r*sin(a),104+j*r*cos(a),2],c=[240,104,2];
    const r=91;
    normal(k,c,7);
    k.prism(sample(48,q=>at(r,PI*(q-.5)).slice(0,2)),-3,31,"glass");
    for(const z of [-18,12]){
      k.path(sample(48,q=>[...at(r,PI*(q-.5)).slice(0,2),z]),1.4,z>0?"steel":"haze");
      k.rod([149,104,z],[331,104,z],1.3,z>0?"ray":"steel");
    }
    for(const x of [149,331])k.rod([x,104,-38],[x,104,13],3.2,"steel");
    for(let i=-9;i<=9;i++)k.rod(at(69,i*PI/18),at(i%3?74:79,i*PI/18),.93,"ceramic");
    rayHead(k,at(113,-th),at(94,-th));
    k.rod(at(94,-th),c,2.05,"laser");
    k.rod(c,at(90,th),.76+sqrt(Rf)*1.8,"sun");
    if(!tir)k.rod(c,at(84,t2,-1),.67+1.65*sqrt(1-Rf),"ray");
    k.ball(c,3.5,"chalk");
    const index=q=>at(80,.27+.77*(q-1.1),1).map((v,i)=>i===2?14:v);
    k.path(sample(20,t=>index(1.1+1.3*t)),1.15,"slate");k.ball(index(n),4,"mint");
    move(k,"ガラスの屈折率",0,n,1.1,2.4,index,26);
    move(k,"入射光源",1,theta,0,90,q=>at(106,-q*rad),30);k.view(16,11);
  });

  solid("lesson:refraction-slab",(k,{s:{a:mm,b:theta,th,r2}})=>{
    plate(k);
    const d=2.6*mm,dx=d*Math.tan(r2),ux=sin(th),uy=cos(th);
    const a=[240-dx/2,119-d/2,2],b=[240+dx/2,119+d/2,2];
    const ray=(p,m)=>[p[0]+m*ux,p[1]+m*uy,2];
    const len=min(134,(98-d/2)/max(.01,uy));
    k.box([240,119,0],271,d,29,"glass");
    for(const j of turns){
      const y=119+j*d/2;
      k.box([240,y,13],272,1.3,3,"ray");
      k.box([240,y,-13],272,1.3,3,"steel");
      k.box([240+j*139,119,-10],7,d+7,56,"slate");
      k.rod([240+j*139,119,18],[240+j*139,119,23],3,"brass");
    }
    // The second normal is laterally displaced by d tan(r), just as in
    // the measurement diagram. Both pass through the actual interfaces.
    normal(k,a,4);normal(k,b,4);
    const end=ray(b,len*.87),pr=dx*ux+d*uy;
    for(let v=0;v<len*.87+pr-2;v+=11)k.rod(ray(a,v),ray(a,v+5),1,"chalk");
    k.rod(ray(a,len*.87+pr),end,1.9,"sun");
    rayHead(k,ray(a,-len),ray(a,18-len));
    k.rod(ray(a,18-len),a,2,"laser");
    k.rod(a,b,2,"sun");k.rod(b,end,2,"laser");
    move(k,"ガラスの下端",0,mm,1,30,q=>[145,119+1.3*q,14]);
    move(k,"入射光源",1,theta,0,75,q=>[a[0]-len*sin(rad*q),a[1]-len*cos(rad*q),2],30);
    k.mark("出射光",ray(b,len*.57));k.view(17,14);
  });

  solid("lesson:optical-instruments",(k,{s:{a:fo,b:fe}})=>{
    // Preserve the focal-length ratio at every zoom level. Magnification
    // changes both the waist position and the aperture of the emerging bundle.
    const len=185+130*(fo+fe)/1680,scale=len/(fo+fe),x=240-len/2;
    const y=109,x2=x+len,focus=x+fo*scale;
    rail(k,240,208,424,72);
    for(const [xx,r,face] of [[x,57,"brass"],[x2,37,"steel"]]){
      k.stand(xx,y+r,-5,208);
      k.hoop([xx,y,0],r,6,face,[1,0,0]);
      k.ball([xx,y,0],min(9,len/36),"glass",r-2,r-2);
      k.hoop([xx+4,y,0],r-3,2,"steel",[1,0,0]);
    }
    k.rod([x+5,y,0],[x2-5,y,0],54,"glass",36);
    k.rod([x-45,y,0],[x2+48,y,0],.75,"steel");
    for(let i=0;i<=5;i++){
      const a=tau*i/6,sz=34*min(1,fo/fe);
      const ray=(x,r)=>[x,y+r*cos(a),r*sin(a)];
      k.path([ray(x-48,sz),ray(x,sz),[focus,y,0],ray(x2,-sz*fe/fo),ray(x2+48,-sz*fe/fo)],1.22,i%2?"ray":"sun");
    }
    for(let j=0;j<5;j++)k.rod([focus,y+7+12*j,0],[focus,y+13+12*j,0],1.1,"laser");
    k.ball([focus,y,0],3.5,"laser");
    move(k,"対物焦点距離",0,fo,100,1600,q=>[240-(185+130*(q+fe)/1680)/2,y-51,12]);
    const ring=q=>[x2+9,y-32*cos((q-42.5)*.05),32*sin((q-42.5)*.05)];
    k.path(sample(24,t=>ring(5+75*t)),1.35,"steel");k.ball(ring(fe),4,"mint");
    move(k,"接眼調整リング",1,fe,5,80,ring,25);
    k.mark("共通の焦点",[focus,y,0]);
    k.view(12,12);
  });

  function cell(k,x,y,z,V){
    k.rod([x,y-31,z],[x,y+31,z],18,"dark");
    k.rod([x,y-33,z],[x,y-12,z],18.2,"copper");
    k.rod([x,y-39,z],[x,y-33,z],7,"brass");
    k.rod([x,y+31,z],[x,y+35,z],14,"chrome");
    k.box([x,y+8,z+18],7,31,2,"rubber");
    k.box([x,y+23-V*15/24,z+19],5,V*30/24,2,"mint");
  }
  function resistor(k,x,y,z,R){
    k.rod([x,y-27,z],[x,y+27,z],11,"ceramic");
    for(let i=0;i<3;i++)k.rod([x,y-16+12*i,z],[x,y-12+12*i,z],11.5,["red","brass","dark"][i]);
    k.rod([x+14,y-23,z],[x+14,y+23,z],1.6,"steel");
    k.box([x+14,y-23+46*R,z],8,8,18,"brass");
  }
  solid("lesson:kirchhoff",(k,{s:{a:V,b:R,I1,I2,I3,rng,t}})=>{
    consoleBox(k,239,118,380,203,-34);
    cell(k,91,119,0,V);
    k.path([[91,80,0],[91,45,0],[381,45,0],[381,192,0],[91,192,0],[91,154,0]],2.5,"copper");
    for(const y of [45,192])k.ball([265,y,0],6,"brass");
    k.rod([265,45,0],[265,192,0],2.5,"copper");
    resistor(k,381,92,0,(R-1)/99);
    k.rod([265,66,0],[265,118,0],11,"wood");
    for(const dy of [-18,-13,5,17])k.rod([265,92+dy,0],[265,95+dy,0],11.5,"brass");
    dial(k,169,45,18,27,I1/rng);
    for(const [x,v] of [[265,I3],[381,I2]]){
      dial(k,x,154,18,26,v/rng);
      for(let j=0;j<4;j++){
        const y=45+147*((j/4+t*.4*v/rng)%1);
        k.ball([x,y,3],3.2,"sun");
      }
    }
    move(k,"電池の電圧",0,V,1,24,q=>[91,142-q*30/24,20]);
    move(k,"分岐スライダー",1,R,1,100,q=>[395,69+46*(q-1)/99,9]);
    k.mark("分岐点",[265,45,0]);k.view(15,10);
  });

  solid("lesson:meter-loading",(k,{s:{a:R,b:Rv,vTrue,vMeas}})=>{
    consoleBox(k,240,120,382,194,-36);
    cell(k,91,120,0,12);
    k.path([[91,81,0],[91,50,0],[230,50,0],[230,190,0],[91,190,0],[91,155,0]],2.8,"copper");
    k.rod([133,50,0],[185,50,0],11,"ceramic");
    for(const x of [140,147,157])k.rod([x,50,0],[x+3,50,0],11.4,"steel");
    resistor(k,230,120,0,(R-10)/9990);
    for(const y of [50,190]){
      const d=y===50?1:-1;
      k.ball([230,y,0],5,"brass");
      k.path([[230,y,0],[349,y,0],[349,120-d*44,0]],3.5,d>0?"red":"blue");
    }
    k.box([349,120,-3],95,94,30,"slate");
    dial(k,349,120,23,42,vMeas/10,"brass",vTrue/10);
    k.box([296,120,0],7,74,8,"steel");
    k.box([296,155-35*Math.log10(Rv/1000),1],12,9,13,"mint");
    move(k,"測定対象の抵抗",0,R,10,10000,q=>[244,97+46*(q-10)/9990,9]);
    move(k,"計器の内部抵抗",1,Rv,1000,100000,q=>[296,155-35*Math.log10(q/1000),8],64);
    k.mark("電圧計",[385,97,23]);k.view(18,11);
  });

  solid("lesson:electrostatic-shield",(k,{s:{a:E,b:th}})=>{
    k.baseplate(240,220,393,118);
    const w=2+th*.85;
    for(const d of turns){
      k.box([240+d*176,122,0],11,194,111,d<0?"red":"blue");
      k.box([240+d*(58+w/2),124,0],w,126+2*w,79,"steel");
      k.box([240,124+d*(63+w/2),0],116,w,79,"steel");
      for(let i=0;i<=5;i++){
        const x=240+d*(58+w+4),y=69+i*22;
        k.ball([x,y,40],3.2+.029*E,d>0?"red":"blue");
        k.rod([x-2,y,46],[x+2,y,46],.72,"chalk");
        if(d>0)k.rod([x,y-2,46],[x,y+2,46],.72,"chalk");
        const c=240+d*119,l=11+.27*E;
        k.arrow([c-l,y,0],[c+l,y,0],1+E*.01,"sun");
      }
    }
    k.box([240,124,-39],116,128,6,"steel");
    for(let i=-5;i<=5;i++){
      k.rod([240+11*i,60,41],[240+11*i,188,41],1.1,"steel");
      k.rod([181,124+i*12,41],[299,124+i*12,41],1.1,"steel");
    }
    k.rod([240,186,0],[240,220,0],14,"rubber");
    k.rod([240,67,0],[240,116,0],1.4,"brass");
    k.ball([240,122,0],9,"mint");
    move(k,"外部電場",0,E,1,100,q=>[132+.27*q,113,0]);
    for(let j=0;j<th;j++)k.box([185+9*j,52,31],7,10,14,"chrome");
    move(k,"遮へいの厚さ",1,th,1,12,q=>[176+9*q,52,37]);
    k.mark("内部のプローブ",[240,122,0]);k.view(18,12);
  });

  solid("lesson:motional-emf",(k,{s:{a:v,b:B,v:voltage,rodPos,moving}})=>{
    const x=152+242*rodPos;
    consoleBox(k,241,120,386,182,-44);
    for(const y of [55,186]){
      k.rod([89,y,0],[419,y,0],5,"brass");
      for(const u of [89,419])k.rod([u,y,-42],[u,y,0],7,"dark");
    }
    k.rod([89,55,0],[89,186,0],3,"copper");
    k.rod([89,100,0],[89,140,0],14,"steel");
    k.ball([89,119,10],24,"glass");
    k.ball([89,119,12],moving?5+14*sqrt(voltage/24):6,!moving?"slate":voltage<1.5?"copper":voltage<4.5?"hot":"sun");
    for(let i=0;i<5;i++)for(const y of [82,120,158]){
      const u=146+i*58;
      k.arrow([u,y,-11],[u,y,-25-6*B],1+B*.47,"uv");
    }
    k.rod([x,38,10],[x,201,10],8,"chrome");
    k.rod([x,65,10],[x,177,10],8.5,"copper");
    if(moving){
      k.arrow([x,158,22],[x,85,22],2.5,"sun");
      k.arrow([x,39,12],[x+min(40,20+voltage*2),39,12],2,"glow");
    }
    const fork=q=>[x+4*q-24,195,22],field=q=>[427,185-62*q,-4];
    k.rod(fork(.1),fork(12),1.8,"dark");k.box(fork(v),6,9,6,"mint");
    k.rod(field(.05),field(2),2,"steel");k.box(field(B),13,9,9,"uv");
    move(k,"棒の速さ",0,v,.1,12,fork);
    move(k,"磁場の強さ",1,B,.05,2,field);
    k.mark("表示灯",[89,119,35]);k.view(18,18);
  });

  solid("lesson:coil-torque",(k,{s:{a:I,b:theta}})=>{
    k.baseplate(240,219,401,143);
    const phi=rad*(theta-90),ux=cos(phi),uz=sin(phi),force=12+I*6;
    // +Z faces the student. On the +u edge the current travels upward,
    // so I × B points away from the student. n·B = cos(theta).
    const c=(d,y,z=0)=>[240+d*ux,y,d*uz+z];
    for(const d of turns){
      k.box([240+d*157,136,0],57,168,128,d<0?"red":"blue");
      k.box([240+d*127,136,0],7,140,128,"steel");
      k.arrow([120,120+d*47,-54],[360,120+d*47,-54],1.5,"uv");
    }
    k.rod([240,219,0],[240,21,0],4.5,"steel");
    k.rod([240,188,0],[240,208,0],12,"brass");
    for(const h of [68,73,78]){
      k.path([c(-h,174),c(h,174),c(h,61),c(-h,61),c(-h,174)],2.2,"copper");
    }
    for(const d of turns){
      k.arrow(c(d*73,120),c(d*73,120,-d*force),2.8,"laser");
      k.arrow(c(d*73,120+d*28,6),c(d*73,120-d*29,6),1.9,"sun");
    }
    k.arrow([240,119,0],[240-57*uz,119,57*ux],2.3,"glow");
    if(theta>0&&theta<180){
      const span=sin(theta*rad)*(1.7+.36*I);
      const at=u=>[240+36*cos(u*span),29,-36*sin(u*span)];
      k.path(sample(22,at),1.7,"sun");k.arrow(at(.86),at(1),2,"sun");
    }
    move(k,"コイルの法線",1,theta,0,180,q=>[240+57*cos(rad*q),119,57*sin(rad*q)],36);
    const amps=q=>[162+q*19,212,35];
    k.rod(amps(.1),amps(8),2,"steel");k.box(amps(I),7,13,9,"brass");
    move(k,"コイルの電流",0,I,.1,8,amps);
    k.mark("磁極",[83,54,44]);k.view(29,27);
  });

  solid("lesson:blackbody",(k,{s:{a:T,b:R,v:lambda}})=>{
    const r=34+36*sqrt(R/8),mat=T<3700?"laser":T<5000?"hot":T<6650?"chalk":T<9500?"ray":"blue";
    k.ball([106,121,0],r,mat);
    k.ball([106,121,0],r+4,"haze");
    for(const d of turns)k.hoop([106,121,0],r*1.014,.73,"haze",[0,1,d*.63]);
    consoleBox(k,319,123,214,150,-29);
    // Wavelength from 0 to 1800 nm. Divide Planck radiance by its
    // maximum for this temperature. stefan-boltzmann power varies as R²T⁴.
    const norm=4.96511423;
    function point(nm){
      const u=lambda/max(1,nm),ratio=u**5*Math.expm1(norm)/Math.expm1(norm*u);
      return [220+nm/9,187-123*ratio,-7];
    }
    for(let n=0;n<=1800;n+=300)k.box([220+n/9,125,-25],1,131,1,"slate");
    for(let i=0;i<=4;i++)k.box([320,187-i*31,-25],202,1,1,"slate");
    const bands=["violet","blue","ray","mint","sun","hot","red"];
    bands.forEach((mat,i)=>k.box([220+(380+46*i+23)/9,123,-22],5,138,1,mat));
    k.path(sample(120,q=>point(q*1800)),2.1,"chalk");
    k.ball(point(lambda),4.7,"sun");
    k.rod(point(lambda),[220+lambda/9,187,-7],1,"sun");
    move(k,"放射体の半径",1,R,.2,8,q=>[106,87-36*sqrt(q/8),0],39);
    // Moving the spectral peak left heats the emitter. Use the same
    // displacement law as the live notebook, including the UV endpoint.
    move(k,"スペクトルのピーク",0,T,2000,14000,q=>[220+2898000/q/9,64,-7],60);k.view(13,10);
  });
})(window.ProbeLab.spatial);
