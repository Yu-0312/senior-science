/* Physical models for the classroom mechanics labs.
   All lengths here are drawing units. Each apparatus supplies its own
   calibration. The simulation runs once, on the lesson's original clock. */
(function(spatial){
  "use strict";
  const {solid}=spatial;
  const {abs,min,max,sqrt,cos,sin,atan2,hypot,PI}=Math,TAU=2*PI;
  const rad=a=>a*PI/180,clamp=(v,a,b)=>min(b,max(a,v)),unit=v=>clamp(v,0,1);
  const samples=(n,fn)=>Array.from({length:n+1},(_,i)=>fn(i/n));
  const up=[0,1,0],sides=[-1,1];

  // The marker and its rail share one instrument-coordinate function.
  // Keep the exact current setting among the samples for curved paths.
  // Quantisation belongs to the lesson, after the perspective inversion.
  function rail(k,label,index,value,lo,hi,point,segments=1,warp=u=>u){
    const scale=u=>lo+(hi-lo)*warp(u);
    const stops=samples(segments,scale);
    if(segments>1&&value>lo&&value<hi&&!stops.some(v=>abs(v-value)<1e-9)){
      stops.splice(stops.findIndex(v=>v>value),0,value);
    }
    k.adjust(label,point(value),index,stops.map(v=>[...point(v),v]));
  }
  const squared=u=>u*u;
  const weight=(k,[x,y,z],r,h,mat="brass")=>{
    k.rod([x,y-h/2,z],[x,y+h/2,z],r,mat);
    k.rod([x,y-h/2-4,z],[x,y-h/2,z],.34*r,"chrome");
    k.hoop([x,y+.2*h,z],r,.95,"dark",up);
  };
  const disc=(k,x,y,z,r,d,mat="brass")=>k.rod([x,y,z-d/2],[x,y,z+d/2],r,mat);
  function wheel(k,x,y,z,r,rot=0,mat="brass"){
    disc(k,x,y,z,r,9,mat);
    k.hoop([x,y,z],r,1.5,"rubber");
    disc(k,x,y,z,.31*r,14,"steel");
    k.box([x+.7*r*cos(rot),y+.7*r*sin(rot),z+5],.35*r,2,1,"dark",rot);
  }
  function dial(k,x,y,z,r,u){
    disc(k,x,y,z,r+3,10,"dark");disc(k,x,y,z+5,r,2,"ceramic");
    const pt=(f,v)=>[x-r*v*cos(PI*(1.25*f-.125)),y+3-r*v*sin(PI*(1.25*f-.125)),z+7];
    for(let i=0;i<=4;i++)k.rod(pt(i/4,.7),pt(i/4,.89),1,"dark");
    k.rod([x,y+3,z+8],pt(unit(u),.74),1.6,"red");
    disc(k,x,y+3,z+8,2.6,3,"brass");
    return f=>pt(f,.74);
  }
  function deck(k,x,y,z,w,d,mat="slate"){
    k.box([x,y+5,z],w,10,d,mat);
    for(const i of sides)k.beam([x-w/2,y+5,z+i*d/2],[x+w/2,y+5,z+i*d/2],4,2,"steel");
  }
  function runway(k,l,r,y,z=0){
    deck(k,(l+r)/2,y+4,z,r-l+10,52);
    for(const d of sides){
      k.rod([l,y+2,z+17*d],[r,y+2,z+17*d],2,"chrome");
      k.box([d===1?l+14:r-14,y+19,z],22,10,44,"dark");
    }
  }
  function trolley(k,x,y,z,w,color,travel=0){
    k.box([x,y-16,z],w,10,39,color);
    k.box([x,y-12,z],w+4,4,33,"dark");
    const rot=travel/7;
    for(const d of sides){
      const a=x+w*.31*d;
      disc(k,a,y-7,z,2.3,42,"steel");
      for(const side of sides){
        disc(k,a,y-7,z+17*side,7,6,"rubber");
        disc(k,a+3*cos(rot),y-7+3*sin(rot),z+21*side,1.6,2,"brass");
      }
    }
  }
  function roadCar(k,x,y,z,c,brake=false,s=1){
    k.box([x,y-15*s,z],62*s,14*s,30*s,c);
    k.box([x-4*s,y-26*s,z],33*s,9*s,27*s,"dark");
    k.box([x-4*s,y-31*s,z],31*s,3*s,28*s,c);
    k.prism([[x+11*s,y-22*s],[x+12*s,y-31*s],[x+21*s,y-22*s]],z,26*s,"glass");
    k.box([x-30*s,y-15*s,z],3*s,6*s,26*s,brake?"laser":"red");
    k.box([x+31*s,y-14*s,z],2*s,5*s,25*s,"ceramic");
    for(const i of sides)for(const j of sides){
      disc(k,x+19*s*i,y-7*s,z+14*s*j,7*s,6*s,"rubber");
      disc(k,x+19*s*i,y-7*s,z+17*s*j,3.4*s,1.5*s,"chrome");
    }
  }
  function person(k,x,y,z,h,shirt,stride=0,reach=0,touchY=null){
    const p=(u,v,d=0)=>[x+h*u,y-h*v,z+h*d];
    k.ball(p(0,.885),h*.089,"wood",h*.105,h*.09);
    k.ball(p(0,.939),h*.094,"dark",h*.064,h*.097);
    k.rod(p(0,.7),p(0,.85),h*.044,"wood");
    k.rod(p(0,.46),p(0,.745),h*.087,shirt,h*.104);
    for(const d of sides){
      const foot=.15*stride*d+.05*d,shoe=p(foot,.04,.056*d),knee=p(.036+foot*.47,.24,.056*d);
      k.rod(p(0,.47,.05*d),knee,h*.051,"dark",h*.04);
      k.rod(knee,shoe,h*.04,"dark",h*.032);
      k.box(shoe,.15*h,.078*h,.078*h,"slate");
      const elbow=p(reach*.17-stride*.09*d,.57,.112*d),wrist=p(reach*.34-stride*.155*d,.425+abs(reach)*.24,.112*d);
      if(touchY!=null)wrist[1]=touchY;
      k.rod(p(0,.71,.085*d),elbow,.037*h,shirt);
      k.rod(elbow,wrist,.03*h,"wood");
      k.ball(wrist,.037*h,"wood");
    }
  }
  function housing(k,x,y,z,w,h,mat="wood"){
    k.box([x,y,z],w,h,w*.8,mat);
    for(const d of sides)k.box([x+.31*w*d,y,z],w*.081,h+1,w*.8+1,"brass");
  }
  function arc(k,center,r,a,b,mat="mint",width=1.6,n=24){
    const [x,y,z]=center;
    k.path(samples(n,t=>[x+r*cos(a+(b-a)*t),y+r*sin(a+(b-a)*t),z]),width,mat);
  }

  solid("lesson:chase-and-meet",(k,{p:[,,,,gap],s})=>{
    const {xa,xb,va,vb}=s,delta=abs(xa-xb);
    // Keep both lanes at exactly the same scale, including after an overtake.
    const span=max(160,delta+20),left=max(0,max(xa,xb)-span+10),f=360/span;
    const x=a=>60+(a-left)*f;
    k.view(-13,34,[240,141,0],500);
    deck(k,240,167,0,454,149,"dark");
    for(const d of sides)k.box([240,166,69*d],448,2,4,"ceramic");
    for(let u=32-(left*f)%35;u<457;u+=35)k.box([u,166,0],18,1.3,3,"chalk");
    for(const [a,v,z,paint,brake] of [[xa,va,35,"hot",s.brakeA],[xb,vb,-35,"blue",s.brakeB]]){
      roadCar(k,x(a),167,z,paint,brake);
      const len=74*v/max(22,va,vb);
      k.arrow([x(a)-len/2,114,z],[x(a)+len/2,114,z],2,paint);
      k.rod([x(a),101,z],[x(a),101,0],1,"steel");
    }
    k.rod([x(xa),101,0],[x(xb),101,0],2,"mint");
    k.mark("車両A",[x(xa),135,35]);
    // The road pans once the leaders go past the first 160 m.
    // Keep a separate start strip when the two cars are in motion.
    const flag=v=>[60+2.25*v,164,-66];
    for(let j=0;j<=8;j++)k.box(flag(j*10),1.8,2.5,j%2?8:15,"steel");
    const launch=flag(gap)[0];
    k.box(flag(gap),9,5,13,"blue");
    k.rod(flag(gap),[launch,140,-66],1.6,"steel");
    k.prism([[launch,139],[launch+13,144],[launch,149]],-66,2,"blue");
    if(!xa&&abs(xb-gap)<1e-7)rail(k,"車両B",4,gap,0,80,v=>[60+2.25*v,135,-35]);
    else rail(k,"車両Bの出発点",4,gap,0,80,v=>[flag(v)[0]+4,144,-65]);
  });

  solid("lesson:motion-sensor",(k,{p:[d,T],s:{t}})=>{
    const u=unit(t/T),x=171+16*d*u;
    k.view(14,17,[238,149,0],476);
    deck(k,240,211,0,450,137,"wood");
    k.box([83,140,-14],106,8,72,"dark");
    for(const side of sides)k.box([83+42*side,177,-14],8,66,60,"steel");
    k.box([74,104,-36],82,62,5,"dark");
    k.box([74,104,-33],74,53,1,"slate");
    k.path([[42,82,-31],[42,126,-31],[105,126,-31]],.9,"chalk");
    k.rod([42,126,-30],[42+5*T,126-2.6*d,-30],1.3,"ray");
    k.ball([42+5*T*u,126-2.6*d*u,-29],3,"sun");
    k.box([123,123,8],24,26,27,"blue");
    k.rod([135,123,8],[140,123,8],9,"brass");
    k.path([[110,126,8],[93,134,8],[92,134,-30]],2,"rubber");
    for(let i=0;i<3;i++){
      const w=(t*2+i/3)%1;
      k.hoop([140+(x-148)*w,123,8],6+18*w,1.3,"ray",[1,0,0]);
    }
    for(let i=0;i<=4;i++)k.box([171+i*64,210,45],3,2,21,"ceramic");
    k.rod([171+16*d,210,-34],[171+16*d,184,-34],10,"hot",2);
    k.arrow([140,115,22],[x-9,115,22],1.3,"sun");
    k.arrow([x-9,130,22],[140,130,22],1.3,"mint");
    k.rod([171,210,61],[x,210,61],1.7,"mint");
    person(k,x,210,8,124,"hot",u<1?sin(7*t):0);
    k.mark("超音波センサー",[140,123,8]);
    for(let j=0;j<=16;j++)k.box([171+16*j,210,-53],1.7,2,j%4?7:15,"steel");
    k.hoop([171+16*d,201,-34],7.6,1.6,"chalk",up);
    rail(k,"ゴールのコーン",0,d,.5,16,v=>[171+16*v,184,-34]);
  });

  solid("lesson:reaction-time",(k,{p:[v,delay],s:{t}})=>{
    const b=.6+delay,duration=v/(.7*9.8),dt=clamp(t-b,0,duration);
    const X=sec=>58+315*v*sec/max(32,v*(2.6+duration/2)),x=X(min(t,b)+dt*(1-dt/(2*duration)));
    const start=X(.6),brake=X(b),stop=X(b+duration/2);
    k.view(17,30,[240,143,0],465);
    deck(k,240,168,0,456,153,"dark");
    for(let i=0;i<9;i++)k.box([44+48*i,167,-39],22,2,4,"chalk");
    for(const [q,c,z] of [[start,"sun",73],[brake,"laser",-59]]){
      k.box([q,166,5],3,2,91,c);
      k.rod([q,168,z],[q,113,z],2,"chrome");
      k.box([q,111,z],15,18,9,c);
    }
    k.box([(start+brake)/2,166,60],brake-start,3,7,"hot");
    k.box([(brake+stop)/2,166,60],stop-brake,3,7,"red");
    if(t>=b)for(const d of sides)k.box([(x+brake)/2-19,166,d*14],x-brake,1.5,5,"rubber");
    roadCar(k,x,166,0,"blue",t>=b);
    const phase=unit((t-.2)/.8);
    k.ball([stop+49,157-22*abs(sin(9*phase))*(1-phase),-65+65*phase],9,"red");
    k.mark("危険に気付いた位置",[start,111,73]);
    // At fixed speed the distance to the brake marker is v × delay.
    for(let i=0;i<=20;i++)k.box([X(.6+i*.1),166,-58],1.6,2,i%5?6:14,"steel");
    rail(k,"ブレーキを踏む位置",1,delay,.1,2,v=>[X(.6+v),111,-59]);
    k.mark("ブレーキランプ",[x-30,151,10]);
  });

  solid("lesson:lever-machine",(k,{p:[load,ratio],r:[force]})=>{
    const a=73,b=411,c=a+(b-a)/(1+ratio),r=13+31*Math.cbrt(load/1000);
    k.view(19,19,[230,140,0],457);
    deck(k,237,209,0,426,104);
    k.prism([[c-28,208],[c-6,163],[c+6,163],[c+28,208]],0,53,"steel");
    disc(k,c,161,0,10,60,"brass");
    disc(k,c,161,0,4,64,"dark");
    k.box([242,145,0],393,13,32,"wood");
    k.box([b,145,0],47,16,34,"rubber");
    k.box([a,135,0],88,6,66,"steel");
    k.ball([a,132-.78*r,0],r,"slate",.78*r,.9*r);
    const length=v=>95*v/max(load,force);
    for(const [q,v,paint] of [[a,load,"hot"],[b,force,"mint"]]){
      k.arrow([q,129-length(v),38],[q,129,38],2.4,paint);
      k.rod([q,162,38],[c,162,38],1.6,paint);
      k.rod([q,156,38],[q,168,38],1.4,paint);
    }
    k.mark("作用点",[a,133,23]);
    // Force balance requires ratio = (b-c)/(c-a), so the fulcrum
    // travels nonlinearly as the lever ratio changes.
    const pivot=u=>[a+(b-a)/(1+u),161,31];
    for(const u of [.2,.5,1,1.5,2,3,4,5])k.box([pivot(u)[0],145,16],2,9,2,u===1?"mint":"dark");
    k.box([242,206,24],338,4,9,"dark");
    k.box([c,205,24],61,7,16,"brass");
    rail(k,"支点の軸",1,ratio,.2,5,pivot,44);
    k.mark("力を加えるハンドル",[b,138,0]);
  });

  solid("lesson:pulley-system",(k,{p:[load,n],s})=>{
    const {rod,box,mark}=k,step=(s.pullLift/s.scale)/30;
    const rise=17*step,base=132-rise,top=48,r=15;
    // Alternating upper and lower half turns share one continuous rope.
    // An odd number of supporting strands starts on the travelling block.
    const pos=i=>211+(i-(n-1)/2)*2*r;
    k.view(19,12,[218,116,0],388);
    box([220,17,0],314,14,70,"dark");
    box([211,base+18,0],max(33,n*30),7,29,"chrome");
    const anchor=n%2?base+16:24;
    rod([pos(0),anchor-4,0],[pos(0),anchor+5,0],4,"brass");
    for(let i=0;i<n;i++){
      const x=pos(i),atTop=(n-i)%2===1,y=atTop?top:base;
      const end=i?base:atTop?anchor:base;
      rod([x,!i&&!atTop?anchor:top,0],[x,end,0],1.6,"wood");
      disc(k,x+r,y,0,r-1.5,13,atTop?"steel":"brass");
      disc(k,x+r,y,0,4,22,"dark");
      arc(k,[x+r,y,0],r,PI,atTop?TAU:0,"wood",1.6,12);
      for(const z of [-9,9])k.beam([x+r,y,z],[x+r,atTop?24:base+17,z],4,3,"slate");
    }
    const free=71+rise*n;
    rod([pos(n),top,0],[pos(n),free,0],1.6,"wood");
    rod([pos(n),free,0],[pos(n),free+24,0],5,"mint");
    const size=25+32*sqrt(load/1200);
    rod([211,base+20,0],[211,base+33,0],3,"steel");
    housing(k,211,base+33+size*.39,0,size,size*.78);
    mark("ロープの自由端",[pos(n),free+13,0]);
    mark("荷重を支える横棒",[211,base+18,12]);
    // Reeve the free end through one more sheave at each detent.
    // The pulling distance remains a transient observation, never n.
    const sheave=v=>[211+r*v,top,11];
    for(let i=1;i<=6;i++)disc(k,sheave(i)[0],17,36,2.2,4,i===n?"hot":"steel");
    disc(k,pos(n)-r,top,12,5,4,"hot");
    rail(k,"定滑車",1,n,1,6,sheave,5);
  });

  solid("lesson:contact-pressure",(k,{p:[F,A],r:[pressure]})=>{
    const depth=clamp(4.5*Math.log2(max(1,pressure/2)),0,45),side=4.3*sqrt(A);
    const h=113+39*F/1400,y=165+depth;
    k.view(22,23,[240,136,0],375);
    // The cutaway in the snow has exactly the area of the load plate.
    k.box([240,(222+y)/2,0],318,222-y,151,"chalk");
    for(const d of sides){
      k.box([240+d*(318+side)/4,165+depth/2,0],(318-side)/2,depth,151,"chalk");
      k.box([240,165+depth/2,d*(151+side)/4],side,depth,(151-side)/2,d>0?"haze":"chalk");
      k.box([240+136*d,222,0],36,5,156,"dark");
    }
    k.box([240,y-3,0],side,6,side,"blue");
    k.box([240,y-8,0],max(32,side),5,34,"steel");
    person(k,240,y-11,0,h,"red");
    if(F>700)k.box([221,y-11-.64*h,0],17,27+16*(F-700)/700,30,"slate");
    k.arrow([344,y-13-90*F/1400,36],[344,y-13,36],2.5,"hot");
    k.rod([363,165,36],[363,y,36],2.1,"mint");
    // Telescoping tabs keep the footprint adjustable above the snow.
    // Their separation follows the side of the square contact plate.
    const tab=(v,d=1)=>[240+d*(17+2.15*sqrt(v)),140,15];
    for(const d of sides){
      const x=240+d*side/2,p=tab(A,d);
      k.box([x,y-3,0],3,7,side+1,"brass");
      k.path([[x,y-3,0],[x,145,0],[p[0],145,15],p],1.7,"steel");
      k.box(p,9,8,11,d>0?"hot":"slate");
    }
    rail(k,"靴底の接地板",1,A,2,500,v=>tab(v),44,squared);
    k.mark("圧縮前の雪面",[147,165,41]);
  });

  solid("lesson:truss-bridge",(k,{p:[load,span],s})=>{
    const width=v=>98+250*(v-2)/18,w=width(span),height=2*w/span,dip=clamp(s.sag/s.scale,0,30)*.5;
    const pt=(i,z)=>[240+w*(i/6-.5),137+dip*sin(i*PI/6)-(i%1?height:0),z];
    k.view(22,18,[240,122,0],453);
    for(const i of [0,6]){
      const x=pt(i,0)[0];
      k.box([x,185,0],41,78,106,"slate");
      k.box([x,145,0],51,9,115,"steel");
      k.rod(pt(i,-45),pt(i,45),5,"brass");
    }
    for(const z of [-32,32]){
      // Warren truss, six panels and constant two-metre truss height.
      for(let i=0;i<6;i++){
        k.beam(pt(i,z),pt(i+1,z),4,5,"blue");
        k.beam(pt(i,z),pt(i+.5,z),3,4,"steel");
        k.beam(pt(i+.5,z),pt(i+1,z),3,4,"wood");
        if(i<5)k.beam(pt(i+.5,z),pt(i+1.5,z),4,6,i===2?"red":"hot");
      }
    }
    for(let i=0;i<6;i++)k.beam(pt(i+.5,-32),pt(i+.5,32),3.5,4,"slate");
    for(const i of [1,2,3,4,5])k.beam(pt(i,-32),pt(i,32),4,5,"steel");
    const a=pt(3,0),size=16+30*sqrt(load/3000);
    k.rod(a,[240,a[1]+18,0],2.7,"dark");
    weight(k,[240,a[1]+22+size/2,0],size*.55,size);
    // Keep both abutments moving over the full 2–20 m range.
    // Re-scale the constant 2 m depth with the same length unit.
    k.box([240,224,0],405,6,117,"dark");
    for(let j=2;j<=20;j+=2)k.box([240+width(j)/2,225,59],2,6,2,"chalk");
    k.box([240+w/2,185,53],31,11,6,"hot");
    rail(k,"右の橋脚",1,span,2,20,v=>[240+width(v)/2,185,56]);
    k.mark("上弦材の中央",pt(2.5,32));
    k.mark("つり下げたおもり",[240,a[1]+22+size/2,size/2]);
  });

  solid("lesson:water-rocket",(k,{p:[F,m],s})=>{
    // Flight height is scaled down to keep the complete return visible.
    const {rod,box,mark}=k,x=182,y=186-92*s.fraction;
    k.view(24,15,[231,117,0],422);
    deck(k,236,216,0,356,112);
    box([x,211,0],103,8,88,"steel");
    for(const d of sides){
      rod([x+42*d,207,0],[x+12*d,185,0],3,"slate");
      rod([x,207,39*d],[x,185,12*d],3,"slate");
      k.prism([[x+13*d,y-21],[x+27*d,y+5],[x+12*d,y+1]],0,3,"hot");
    }
    rod([x,y-48,0],[x,y,0],14,"glass");
    if(s.wl>0)rod([x,y-47*s.wl,0],[x,y,0],12,"water");
    k.hoop([x,y-46,0],14,1.5,"chrome",up);
    rod([x,y-48,0],[x,y-70,0],14,"red",1);
    rod([x,y,0],[x,y+6,0],13,"steel",5);
    rod([x,y+6,0],[x,y+10,0],5,"dark");
    if(s.thrusting)for(let i=-2;i<=2;i++){
      const len=min(211-y,20+30*F/900+7*sin(75*s.t+i));
      rod([x,y+10,0],[x+i*len/6,y+len,3*i],2.7,"ray",.6);
    }
    k.path([[x,205,0],[240,210,37],[289,210,37],[323,200,8]],3,"rubber");
    rod([323,216,0],[323,137,0],13,"blue");
    rod([323,136,0],[323,124,0],15,"steel");
    const pump=94+(s.t<1?15*sin(20*s.t):0);
    rod([323,124,0],[323,pump,0],4,"chrome");
    rod([302,pump,0],[344,pump,0],5,"dark");
    const tip=dial(k,323,149,18,31,F/900);
    k.ball(tip(F/900),3.1,"red");
    const forceScale=76/max(F,m*9.8);
    if(s.t<=1.35){
      k.arrow([144,y,10],[144,y-0.85*F*forceScale,10],2,"mint");
      k.arrow([115,y-62,10],[115,y-62+0.85*m*9.8*forceScale,10],1.8,"hot");
    }
    mark("発射台",[x,210,35]);
    // Before ignition the water level encodes the initial total mass.
    // During flight it is an observation and must not change that mass.
    if(s.t<=1){
      const level=v=>[x,186-47*(v-.1)/3.9,12];
      k.hoop([x,level(m)[1],0],12,1.3,"ray",up);
      rail(k,"ボトルの水位",1,m,.1,4,level);
    }else mark("水タンク",[x,y-23,14]);
    rail(k,"推力計",0,F,10,900,v=>tip(v/900),40);
  });

  solid("lesson:crumple-zone",(k,{p:[m,ts],s:{t,u,compression}})=>{
    const a=unit(t/1.4);
    // The undeformed stroke of the timing sleeve is proportional to
    // the stopping interval for a fixed approach speed. Do not use the
    // instantaneous compressed length to infer the student's setting.
    const front=399-194*(1-a),stroke=50*ts/1.5,nose=20+stroke*(1-compression);
    const x=front-nose,L=m<700?62:m<1500?83:104;
    k.view(19,19,[241,146,0],476);
    deck(k,240,193,0,446,123,"slate");
    k.box([417,124,0],32,137,102,"steel");
    for(let y=67;y<191;y+=27)k.box([399,y,0],4,11,100,"dark");
    k.box([x-L/2,168,0],L,24,53,m>=1500?"blue":"hot");
    if(m>=1500)k.box([x-L+23,135,0],49,45,54,"slate");
    k.box([x-33,137,0],46,35,48,"glass");
    k.box([x-33,118,0],50,4,51,"dark");
    k.box([x-49,143,0],6,25,30,"dark");
    k.ball([x-35+8*u,133,0],9,"wood");
    k.beam([x-42,155,0],[x-35+7*u,139,0],14,21,"blue");
    for(const q of [x-14,x-L+14])for(const z of [-25,25]){
      disc(k,q,181,z,12,10,"rubber");
      disc(k,q,181,z,6,12,"steel");
    }
    for(const z of [-19,19])k.path(samples(8,j=>[x+nose*j,166+cos(j*8*PI)*(5+7*u),z]),3,"copper");
    k.box([front,166,0],5,27,52,"dark");
    if(t>1.4&&u<1)k.arrow([396,91,0],[396-(20+80*sqrt(m/ts/74000))*sin(PI*u),91,0],3,"laser");
    const stop=v=>[front-20-50*v/1.5,159,31];
    k.box([front-45,159,30],54,7,4,"steel");
    for(let i=0;i<=6;i++)k.box([front-20-i*50/6,159,33],1.2,i%2?4:7,2,"dark");
    k.box(stop(ts),6,13,8,"hot");
    rail(k,"緩衝距離",1,ts,.03,1.5,stop);
    k.mark("衝突試験用の壁",[402,68,28]);
    k.mark("試験用ダミー",[x-35+8*u,133,0]);
  });

  solid("lesson:skateboard-push",(k,{p:[duration,m],s:{t}})=>{
    const push=.3+.8*(duration-.1)/1.9,elapsed=clamp(t-push,0,3);
    const raw=elapsed,J=150*duration;
    const sc=min(32,154/(3*max(J/m,J/60)));
    k.view(18,15,[240,137,0],462);
    deck(k,240,207,0,460,136);
    // The calibrated push timer remains visible when the lesson is paused
    // at different pre-launch durations, before either board has moved.
    k.rod([240,207,51],[240,159,51],3,"steel");
    const tip=dial(k,240,163,56,27,duration/2);
    k.ball(tip(duration/2),3.2,"red");
    rail(k,"押し合いタイマー",0,duration,.1,2,v=>tip(v/2),38);
    for(const d of sides){
      const mass=d===1?m:60,h=96+31*(mass-25)/95;
      const x=240+d*(h*.34+sc*J*raw/mass),c=d===1?"blue":"hot";
      k.box([x,192,0],62,5,24,"wood");
      for(const z of [-9,9])for(const dx of [-20,20])disc(k,x+dx,201,z,6,7,"rubber");
      person(k,x,189,0,h,c,0,-d*max(.18,1-1.5*elapsed),elapsed===0?118:null);
      if(t<push)k.arrow([240,118,19*d],[240+d*44,118,19*d],2.2,c);
      else{
        const length=54*(J/mass)/max(J/60,J/m);
        k.arrow([x-d*length/2,48,0],[x+d*length/2,48,0],2.3,c);
      }
      k.mark(d<0?"A のスケートボード":"B のスケートボード",[x,193,11]);
    }
  });

  solid("lesson:energy-forms",(k,{p:[input],s:{t,v:output}})=>{
    const power=input/5000,use=output/5000,waste=power-use;
    const {rod,box,mark}=k;
    k.view(15,15,[240,137,0],433);
    deck(k,240,215,0,399,132,"wood");
    box([111,164,-9],74,101,67,"dark");
    for(const d of sides){
      rod([111+d*20,115,-9],[111+d*20,104,-9],8,d>0?"red":"slate");
      k.path([[111+d*20,103,-9],[111+d*20,88,8],[163+d*15,96,22],[177+d*11,206,24],[247,210,18*d]],2.3,d>0?"red":"rubber");
    }
    box([111,172,25],43,60,4,"rubber");
    box([111,201-power*29,28],38,58*power,3,"mint");
    rod([254,214,0],[254,203,0],48,"blue",39);
    rod([254,203,0],[213,100,0],6,"steel");
    rod([213,100,0],[307,55,0],5,"steel");
    disc(k,213,100,0,12,20,"brass");
    rod([307,54,0],[307,83,0],12,"dark");
    rod([307,74,0],[307,111,0],17,"blue",42);
    k.ball([307,113,0],17,"sun",20,17);
    k.hoop([307,110,0],42,2,"brass",up);
    rod([307,123,0],[307,212,0],10,"haze",22+45*sqrt(use));
    for(let i=0;i<5;i++){
      const q=(i-2)/2;
      rod([307+q*10,132,4],[307+q*(16+42*sqrt(use)),140+65*sqrt(use),4],1.6,"sun",.4);
    }
    for(let i=0;i<3;i++){
      const temp=sqrt(waste),x=359+15*i;
      k.path(samples(15,u=>[x+3*sin(11*u+4*t),118-u*92*temp,0]),1+temp,"hot");
    }
    // The energy budget is set at the source, not by resizing the
    // illuminated area (which also depends on the efficiency).
    const charge=j=>[111,201-58*j/5000,32];
    for(let i=0;i<=5;i++)box([83,201-11.6*i,27],7,1.6,3,"steel");
    box(charge(input),46,5,5,"hot");
    rail(k,"蓄電量",0,input,100,5000,charge);
    mark("電球",[307,119,13]);
    mark("ランプシェード",[342,101,0]);
  });

  solid("lesson:simple-machine-efficiency",(k,{p:[input,loss],s:{t,v:useful}})=>{
    const {rod,box,mark}=k,u=unit(t/3.4),lift=116*(useful/4000)*u*u*(3-2*u);
    const q=lift/22,y=178-lift;
    k.view(32,18,[242,124,0],374);
    deck(k,240,218,0,260,151);
    for(const z of [-52,52]){
      box([211,126,z],17,178,15,"wood");
      k.beam([167,211,z],[211,135,z],9,12,"wood");
      k.beam([256,211,z],[211,135,z],9,12,"wood");
      disc(k,211,38,z,16,22,"brass");
      k.hoop([211,38,z+12],13,1.4+loss*.052,"hot");
    }
    disc(k,211,38,0,7,140,"steel");
    disc(k,211,38,0,21,68,"wood");
    for(const z of [-32,32])disc(k,211,38,z,26,5,"dark");
    for(let i=0;i<6;i++)k.hoop([211,38,-21+4*i],22,1.9,"brass");
    const arm=[211+31*cos(q),38-31*sin(q),75];
    k.beam([211,38,75],arm,7,6,"steel");
    disc(k,arm[0],arm[1],89,6,30,"wood");
    rod([233,38,0],[233,y,0],1.8,"brass");
    k.hoop([233,y+11,0],12,1.8,"dark");
    rod([233,y+12,0],[233,y+39,0],22,"steel",17);
    rod([233,y+11,0],[233,y+12,0],20,"water");
    // Compare the achievable lift with a lossless winch at equal input.
    const ref=178-116*input/4000;
    box([277,135,2],12,164,9,"slate");
    for(let i=0;i<=8;i++)box([281,178-14.5*i,8],i%2?7:12,1.8,2,"chalk");
    rod([274,178,9],[274,ref,9],1.5,"hot");
    rod([267,ref,9],[281,ref,9],2,"hot");
    rod([266,178,9],[266,178-116*useful/4000,9],1.6,"mint");
    const heat=sqrt((input-useful)/1800);
    for(let i=0;i<3;i++)k.path(samples(14,u=>[236+9*i+2*sin(10*u+t*4),46-u*37*heat,50]),1.3,"hot");
    mark("手回しハンドル",arm);
    box([278,ref,11],16,7,6,"hot");
    rail(k,"入力仕事の目盛り",0,input,100,4000,v=>[278,178-116*v/4000,14]);
    mark("水くみバケツ",[233,y+24,19]);
  });

  solid("lesson:hydroelectric-power",(k,{p:[Q,h],s:{v:P,t}})=>{
    const y=147-115*(h-2)/178,pipe=5+9*sqrt(Q/30);
    const turn=t*(1.5+7*unit(P/12000)),x=284;
    k.view(21,20,[238,134,0],467);
    deck(k,240,218,0,432,151);
    k.box([84,(y+214)/2,0],102,214-y,119,"water");
    k.prism([[134,y-9],[149,y-9],[193,217],[134,217]],0,132,"slate");
    k.box([139,y-8,0],25,5,138,"ceramic");
    const inlet=[144,y+24,0],outlet=[x-22,172,0];
    k.rod(inlet,outlet,pipe+3,"steel");
    k.rod(inlet,outlet,pipe,"water");
    for(let i=0;i<4;i++){
      const a=(i/4+t*.35)%1;
      k.hoop(inlet.map((e,j)=>e+a*(outlet[j]-e)),pipe+3.7,1.4,"ray",outlet.map((e,j)=>e-inlet[j]));
    }
    k.box([360,212,0],171,12,103,"water");
    k.box([285,173,0],77,77,57,"glass");
    disc(k,x,173,0,12,74,"brass");
    k.hoop([x,173,23],30,3,"steel");
    for(let i=0;i<8;i++){
      const a=turn+i*TAU/8;
      k.box([x+20*cos(a),173+20*sin(a),0],20,5,44,"mint",a+.4);
    }
    k.box([285,173,-54],60,60,48,"blue");
    for(const z of [-17,17])k.rod([392,212,z],[392,58,0],5,"steel",2);
    k.box([392,79,0],8,5,80,"dark");
    k.path([[285,143,-53],[285,107,-53],[392,79,-36],[432,83,-36]],2,"copper");
    k.ball([392,53,0],4+6*sqrt(P/43400),"sun");
    // A float rides on the upstream surface, independent of the rotor.
    k.rod([81,22,21],[81,218,21],1.6,"steel");
    k.rod([81,y+3,21],[81,y-4,21],13,"hot");
    k.hoop([81,y-4,21],10,1.5,"chalk",up);
    rail(k,"上流側の水面",1,h,2,180,v=>[81,147-115*(v-2)/178-4,21]);
    k.mark("水圧鉄管",[203,(y+196)/2,pipe]);
    k.rod([72,y,72],[72,206,72],1.5,"mint");
    for(const yy of [y,206])k.rod([64,yy,72],[80,yy,72],1.6,"mint");
    k.mark("水車",[x,173,31]);
  });

  solid("lesson:wind-turbine",(k,{p:[radius,v],s:{t}})=>{
    // A fixed hub keeps the radial adjustment independent of mast height.
    // Use the full blade travel rather than shrinking the whole turbine.
    const reach=v=>23+66*(v-.5)/59.5,R=reach(radius);
    const y=112,a=t*min(6*v/radius,5);
    const {rod,box,mark}=k;
    k.view(-46,13,[230,117,0],406);
    deck(k,243,215,0,396,158,"slate");
    rod([254,215,0],[254,y,0],12,"ceramic",7);
    rod([254,215,0],[254,206,0],25,"steel");
    box([260,y,0],52,20,19,"chalk");
    rod([237,y,0],[213,y,0],6,"steel");
    const point=(f,offset=0)=>[213,y+f*R*cos(a+offset),f*R*sin(a+offset)];
    for(let i=0;i<3;i++){
      const angle=i*TAU/3;
      rod(point(0,angle),point(.34,angle),3,"steel",5);
      rod(point(.34,angle),point(.92,angle+.07),5,"chalk",1.9);
      rod(point(.92,angle+.07),point(1,angle+.07),2,"red",1);
    }
    k.ball([210,y,0],10,"brass",8,8);
    for(let i=0;i<5;i++){
      const x=60+(18*i+v*t*5)%68,h=y+(i-2)*R*.42;
      k.arrow([x,h,31],[x+14+2.1*v,h,31],1.4,"ray");
    }
    rod([354,215,0],[354,149,0],2,"steel");
    rod([354,149,0],[394,149+31*(1-v/28),0],11,"hot",6);
    k.hoop([354,149,0],11,1.5,"ceramic",[1,0,0]);
    k.hoop([213,y,0],R,1,"haze",[1,0,0]);
    for(let j=0;j<3;j++)k.ball(point(1,j*TAU/3+.07),3.2,"red");
    rail(k,"ブレード先端",0,radius,.5,60,v=>point(reach(v)/R,.07));
    mark("ナセル",[260,y,-4]);
    mark("吹き流し",[367,149+10*(1-v/28),0]);
  });

  solid("lesson:cavendish-balance",(k,{p:[M,d],s:{v:micro,t}})=>{
    const radius=8+21*Math.cbrt(M/120),dist=radius+15+53*sqrt((d-.05)/1.35);
    const q=micro*1e-6*(t>=16?1:1-.45*Math.exp(-t/4)*cos(1.6*t));
    const ends=u=>[232+u*cos(q),147,u*sin(q)];
    k.view(31,36,[234,125,0],423);
    deck(k,235,211,0,362,215);
    for(const side of sides){
      k.stand(232+side*152,33,-41,210);
      const z=side*dist,x=232+side*97;
      k.box([x,209,side*57],16,4,101,"dark");
      k.box([x,205,z],23,7,23,"brass");
      k.rod([x,204,z],[x,147,z],5,"chrome");
      k.ball([x,147,z],radius,"slate");
      k.ball(ends(side*97),8,"brass");
    }
    k.box([232,31,-41],318,9,12,"dark");
    k.box([232,32,-17],13,11,62,"dark");
    k.rod([232,34,0],[232,147,0],1.1,"copper");
    k.rod(ends(-97),ends(97),2.4,"steel");
    k.box([232,59,0],23,23,3,"chrome",0,-q);
    k.box([115,59,94],36,19,17,"slate",0,.9);
    k.stand(115,59,94,210);
    k.box([345,59,95],101,24,5,"ceramic");
    k.stand(393,59,90,210);
    for(let i=0;i<=13;i++)k.box([306+i*6.5,54,99],1,i%5===0?9:6,1,"dark");
    // The mirror itself turns by microradians. Its optical scale is
    // magnified and re-ranged, as on the classroom's enlarged display.
    const raw=.01*micro,decade=10**Math.floor(Math.log10(1.25*raw));
    const span=raw>=1&&raw<=10?10:decade*[1,2,5,10].find(v=>v*decade>=1.25*raw);
    const spot=[306+65*q*1e4/span,60,101];
    k.path([[115,59,94],[232,59,2],spot],1.15,"laser");
    k.ball(spot,2.8,"sun");
    // Both sources travel symmetrically; the optical spot is read-only.
    rail(k,"大きな鉛球",1,d,.05,1.4,v=>[329,147,radius+15+53*sqrt((v-.05)/1.35)],32,squared);
    k.mark("ねじり糸の鏡",[232,59,3]);
    k.mark("拡大した光点",spot);
  });

  solid("lesson:physical-pendulum",(k,{p:[I,d],s:{t,v:T}})=>{
    const th=.28*cos(TAU*t/max(T,.45)),mid=34*d;
    const onPlate=(u,z=0)=>[159+u*sin(th),100+u*cos(th),z];
    const equivalent=(I+2.6*d*d)/(2.6*d);
    k.view(18,14,[235,123,0],407);
    deck(k,235,218,0,345,115);
    k.stand(159,64,-42,217);
    k.stand(335,36,-42,217);
    disc(k,159,100,-17,5,63,"steel");
    const dI=14+34*sqrt(I/2);
    k.box(onPlate(mid),32,116,10,"wood",-th);
    disc(k,159,100,8,8,10,"brass");
    for(let j=0;j<7;j++){
      const p=onPlate(mid-j*8.5,6);
      k.box([p[0]-10*cos(th),p[1]+10*sin(th),6],6,1.5,1.4,"dark",-th);
    }
    for(const off of [-dI,dI]){
      const [x,y]=onPlate(mid+off);
      disc(k,x,y,9,9,8,"slate");
      disc(k,x,y,14,4,3,"steel");
    }
    const [cx,cy]=onPlate(mid);
    disc(k,cx,cy,17,6,4,"mint");
    // Both suspension angles follow the same measured period.
    // A compressed scale distinguishes long equivalent pendulums,
    // which can exceed 15 m for a near-centred suspension.
    const length=155*equivalent/(equivalent+1),bob=[335+length*sin(th),36+length*cos(th),0];
    disc(k,335,36,-17,5,60,"brass");
    k.rod([335,36,0],bob,1.6,"steel");
    k.ball(bob,13,"brass");
    // Place the clamp on the lower lip instead of hiding the pivot
    // behind a draggable centre-of-mass mark when d is small.
    k.box(onPlate(mid+55,1),34,6,15,"hot",-th);
    k.mark("剛体振り子の支点",[159,100,12]);
    rail(k,"板の下端",1,d,.05,1.5,v=>onPlate(34*v+55,8));
    k.mark("同じ周期の単振り子",bob);
  });

  solid("lesson:torsion-pendulum",(k,{p:[I,kap],s:{t,v:T}})=>{
    const q=cos(TAU*t/max(T,.5)),r=104*(.28+.66*sqrt((I-.01)/2.99));
    const tip=(r,h=144)=>[240+r*cos(q),h,r*sin(q)];
    k.view(-14,40,[240,122,0],383);
    deck(k,240,217,0,314,194);
    for(const x of [100,380])k.stand(x,24,-46,216);
    k.box([240,24,-46],298,11,14,"slate");
    k.box([240,25,-20],14,11,65,"dark");
    k.rod([240,25,0],[240,37,0],8,"brass");
    k.rod([240,36,0],[240,146,0],.85+2.65*kap/5,"copper");
    k.rod(tip(-105),tip(105),3.5,"chrome");
    for(const d of sides)weight(k,tip(d*r),14,27);
    k.rod(tip(0,128),tip(0,156),11,"dark");
    k.hoop([240,208,0],87,1.9,"steel",up);
    for(let i=-5;i<=5;i++){
      const a=i*.2;
      k.rod([240+81*cos(a),207,81*sin(a)],[240+92*cos(a),207,92*sin(a)],1.6,i?"dark":"hot");
    }
    k.rod(tip(0,156),tip(0,193),1.1,"slate");
    k.arrow(tip(0,193),tip(89,193),2.2,"mint");
    k.mark("ねじり糸",[240,72,0]);
    for(const d of sides)for(let j=1;j<=5;j++)k.ball(tip(19*j*d),3.9,"dark");
    rail(k,"移動式おもり",0,I,.01,3,v=>tip(104*(.28+.66*sqrt((v-.01)/2.99))),36,squared);
    k.mark("偏角の指針",tip(87,193));
  });

  solid("lesson:resonance-phase-lag",(k,{p:[f,f0],s:{v:lag,t}})=>{
    const ratio=f/f0,A=1/hypot(1-ratio*ratio,.35*ratio);
    const a=PI*f*t,phi=rad(lag),x=177+11*cos(a),y=54+11*sin(a);
    const bob=157+11*min(A,3)*sin(a-phi);
    k.view(22,17,[230,126,0],378);
    deck(k,238,220,0,322,127);
    k.stand(177,47,-45,219);
    k.box([177,55,-26],71,71,49,"blue");
    wheel(k,177,54,3,27,a,"slate");
    disc(k,x,y,14,4,19,"brass");
    k.box([177,y,21],45,5,4,"chrome");
    k.rod([177,y,21],[177,y+29,21],2,"steel");
    k.coil([177,y+29,21],[177,bob-15,21],10,6+6*f0/6,1.8,"copper");
    k.box([177,bob,21],39,30,39,"mint");
    for(const j of sides)k.rod([177+24*j,30,21],[177+24*j,219,21],2.3,"steel");
    const center=[307,119,2];
    k.stand(307,111,-14,219);
    disc(k,307,119,-5,57,9,"dark");
    k.hoop(center,53,2,"steel");
    const pointer=(q,c,r)=>k.arrow(center,[307+r*cos(q),119+r*sin(q),3],2.4,c);
    pointer(a,"hot",49);pointer(a-phi,"mint",36);
    arc(k,center,28,a-phi,a,"chalk",1,16);
    // A speed-setting stop sits on the motor housing. The crank pin
    // and phase pointers continue to follow the observed clock.
    const speed=v=>{
      const a=PI*(.6+.8*(v-.1)/5.9);
      return [177+34*cos(a),54+34*sin(a),7];
    };
    arc(k,[177,54,7],34,.6*PI,1.4*PI,"steel",1.7);
    for(let j=0;j<=6;j++)k.ball(speed(.1+5.9*j/6),2.6,"chalk");
    const [u,v]=speed(f);
    disc(k,u,v,9,5.3,8,"hot");
    rail(k,"モーター調速",0,f,.1,6,speed,36);
    k.mark("振動体",[177,bob,41]);
    k.mark("位相表示盤",[307,119,5]);
  });

  solid("lesson:density-lab",(k,{p:[m,V],s:{v:rho}})=>{
    const a=5.45*Math.cbrt(V),top=92,bottom=211;
    const y=rho<1?top+a*(rho-.5):rho===1?(top+bottom)/2:bottom-a/2;
    const material=rho<.3?"chalk":rho<.8?"wood":rho<1?"ceramic":rho===1?"mint":rho<2?"violet":"steel";
    k.view(19,18,[236,143,0],437);
    deck(k,237,219,0,407,151);
    k.box([315,215,0],204,8,129,"blue");
    for(const d of sides){
      k.box([315,132,62*d],203,159,3,"glass");
      k.box([315+100*d,132,0],3,159,124,"glass");
      k.box([315+100*d,52,0],5,4,130,"steel");
    }
    k.box([315,(top+bottom)/2,0],198,bottom-top,121,"water");
    k.box([315,y,0],a,a,a,material);
    const forceScale=34/max(180,m),z=48;
    k.arrow([310,y,z],[310,y+m*forceScale,z],2.1,"hot");
    k.arrow([310,y,z],[310,y-min(m,V)*forceScale,z],2.1,"mint");
    if(m>V)k.arrow([326,bottom,z],[326,bottom-(m-V)*forceScale,z],2.1,"sun");
    k.box([121,198,0],113,41,83,"dark");
    k.rod([121,171,0],[121,179,0],22,"steel");
    k.box([121,168,0],101,6,76,"chrome");
    k.box([121,165-a/2,0],a,a,a,material);
    k.box([121,199,43],89,18,3,"slate");
    k.box([80+41*m/2000,199,46],82*m/2000,5,3,"glow");
    // Resize the dry specimen. Its twin in the tank must find its
    // own draft, especially at ρ = 1, so it remains an observation.
    const corner=v=>{
      const d=5.45*Math.cbrt(v);
      return [121+d/2,165-d,d/2];
    };
    k.ball(corner(V),3.9,"hot");
    // Uniform steps in √V keep inverse cube-root interpolation below
    // a quarter of one cm³ at both ends of the 10–1800 cm³ range.
    const spread=u=>((sqrt(10)+u*(sqrt(1800)-sqrt(10)))**2-10)/1790;
    rail(k,"はかりの試料",1,V,10,1800,corner,46,spread);
    k.mark("水中の試料",[315,y,a/2]);
    k.mark("水面",[397,top,16]);
  });

  solid("lesson:atmospheric-pressure",(k,{p:[alt,A],s:{v:F}})=>{
    const r=131*sqrt(A/PI),q=F/24.312,press=Math.exp(-alt/8500);
    const {rod,box,mark}=k;
    k.view(16,14,[240,138,0],463);
    deck(k,240,208,0,435,132);
    const c=[240,118,0],axis=[1,0,0];
    k.ball(c,r,"copper");
    k.hoop(c,r+1,3.4,"brass",axis);
    for(const d of sides){
      const neck=240+d*r,h=neck+d*18;
      k.hoop([240+d*4,118,0],r+1,2.4,"dark",axis);
      rod([neck-d*5,118,0],[h,118,0],6,"brass");
      k.hoop([h+d*10,118,0],10,2.5,"chrome");
      const post=240+171*d;
      rod([h+d*20,118,0],[post,118,0],1.6,"dark");
      box([post,164,0],14,90,24,"steel");
      box([post,200,0],53,13,52,"slate");
      dial(k,post,118,13,23,q);
      for(const j of [-1,1]){
        const x=240+.74*d*r,y=118+.67*j*r;
        k.arrow([x+42*d*press,y+32*j*press,1],[x+4*d,y+4*j,1],1.8,"ray");
      }
    }
    k.rod([240,208,0],[240,118+r,0],4,"dark");
    const edge=v=>[240,117-131*sqrt(v/PI),0];
    k.ball(edge(A),4.1,"hot");
    rail(k,"密封リング",1,A,.01,.24,edge,23);
    mark("真空半球",[240+.74*r,118-.67*r,0]);
    mark("張力計",[411,118,39]);
  });

  solid("lesson:surface-tension",(k,{p:[r,gamma],s})=>{
    const lift=37*s.lift/(60*s.scale),top=49-lift,bot=206-lift,y=178;
    const scale=121/max(7,2*gamma*.94/(9800*r*.0005)*100);
    k.view(20,17,[238,126,0],416);
    deck(k,238,220,0,388,140);
    k.box([251,217,0],338,5,103,"steel");
    k.box([251,196,0],332,36,98,"water");
    for(const d of sides){
      k.box([251,187,d*51],338,59,3,"glass");
      k.box([251+d*168,187,0],3,59,101,"glass");
    }
    k.stand(71,27,-31,219);
    k.box([202,top+12,-56],282,9,11,"slate");
    k.rod([71,top+12,-56],[71,top+12,-31],5,"steel");
    for(const [i,radius] of [r*2,r,r/2].entries()){
      const x=144+86*i,bore=.85+9.25*radius;
      const men=max(top+5,y-s.hs[i]*scale);
      k.rod([x,top,0],[x,bot,0],bore+1.3,"glass");
      for(const end of [top,bot])k.hoop([x,end,0],bore+.5,1.2,"steel",up);
      // Slim highlights reveal the bore even before the water starts to rise.
      for(const side of sides){
        const edge=x+side*(bore+.55);
        k.rod([edge,top,0],[edge,bot,0],.78,side<0?"steel":"haze");
      }
      if(bot>=y)k.hoop([x,y,0],bore+2,1,"chalk",up);
      if(men<bot){
        k.rod([x,men,0],[x,bot,0],bore,"water");
        k.hoop([x,men,0],bore-.45,1.15,"glow",up);
      }
      k.rod([x,top+12,-56],[x,top+12,-bore],2,"steel");
      k.hoop([x,top+12,0],bore+2,2.5,i===1?"hot":"slate",up);
    }
    const sy=gamma<.035?189:173;
    k.ball([371,sy,0],12,"dark",4,4);
    for(const d of sides)for(let i=-1;i<=1;i++){
      k.path([[371+5*i,sy,d*2],[371+10*i,sy-5,12*d],[371+20*i,sy+5,24*d]],1,"dark");
    }
    k.mark("上下できる管立て",[321,top+12,-56]);
    const clampAt=v=>[230+9.25*v+2.85,top+12,0];
    k.ball(clampAt(r),4.7,"hot");
    rail(k,"実験用毛細管",0,r,.1,2.5,clampAt);
    k.mark("アメンボ",[371,sy,0]);
  });

  solid("lesson:work-power",(k,{p:[F,theta,v],s})=>{
    const a=rad(theta),x=71+17*s.x,at=d=>[x+31+d*cos(a),155-d*sin(a),0];
    k.view(17,19,[241,144,0],478);
    deck(k,240,189,0,442,123,"wood");
    for(const z of [-19,19])k.box([x,186,z],70,6,7,"rubber");
    housing(k,x,156,0,60,51);
    k.hoop(at(4),6,2,"chrome");
    k.rod(at(9),at(88),2.4,"brass");
    k.rod([x+31+88*cos(a),155-88*sin(a),-17],[x+31+88*cos(a),155-88*sin(a),17],5,"blue");
    const fx=4.6*F*cos(a),fy=4.6*F*sin(a);
    k.arrow([x,99,0],[x+fx,99-fy,0],2.6,"hot");
    k.arrow([x,99,0],[x+fx,99,0],1.8,"mint");
    k.rod([x+fx,99,0],[x+fx,99-fy,0],1,"steel");
    k.arrow([x-18,173,36],[x-18+v*18,173,36],2.1,"blue");
    for(let i=0;i<=8;i++)k.box([71+34*i,188,48],2,2,13,"ceramic");
    k.rod([71,187,55],[x,187,55],2,"mint");
    // The rope has a fixed length. Lift its transverse handle through
    // the actual pull angle, not through a horizontal surrogate.
    const grip=v=>[x+31+88*cos(rad(v)),155-88*sin(rad(v)),0];
    for(let j=0;j<=8;j++)k.ball([x+31+37*cos(rad(10*j)),155-37*sin(rad(10*j)),-15],1.6,"steel");
    rail(k,"引き手",1,theta,0,80,grip,32);
    k.mark("木箱のフック",at(4));
  });

  solid("lesson:work-energy",(k,{p:[F,f,m],s})=>{
    const x=96+16.8*s.x,h=14+8*m,d=43+5*m;
    k.view(19,20,[236,138,0],464);
    deck(k,240,179,0,446,114,"dark");
    k.box([240,173,0],427,12,65,"wood");
    k.box([240,168,1],425,3+f*.4,52,"slate");
    k.box([x,161,0],d+5,10,48,"rubber");
    k.box([x,156-h/2,0],d,h,45,"blue");
    for(let i=0;i<2*m;i++){
      const height=156-14-4*i;
      k.box([x,height-2,0],d+4,3,46,i%2?"steel":"slate");
    }
    k.rod([x,156-h,0],[x,148-h,0],12,"brass");
    const y=156-h/2;
    k.arrow([x+d/2,y,0],[x+d/2+4*F,y,0],2.5,"mint");
    k.arrow([x-d/2,162,0],[x-d/2-4*f,162,0],2.5,"hot");
    k.arrow([x,76,0],[x+min(104,s.v*4.1),76,0],2.4,"ray");
    for(let i=0;i<=8;i++)k.box([96+33.6*i,177,44],2,2,13,"steel");
    k.box([(96+x)/2,176,42],x-96,1.5,6,"mint");
    rail(k,"質量可変のブロック",2,m,1,6,v=>[x,134-8*v,11]);
    k.mark("摩擦パッド",[x,161,24]);
  });

  // Heights use the four analytical profiles of energy.js. Take the
  // skater's position and inclination directly from the integration step.
  const profile={
    valley:x=>5.2*((x-12)/12)**2+.4,
    hill:x=>.4+5.6*(Math.exp(-((x/4)**2))+Math.exp(-(((24-x)/4)**2)))+3*Math.exp(-(((x-12)/2.4)**2)),
    double:x=>.4+5.6*(Math.exp(-((x/5)**2))+Math.exp(-(((26-x)/3.4)**2)))+1.8*Math.exp(-(((x-9.8)/1.9)**2))+3*Math.exp(-(((x-16.4)/2)**2)),
    ramp:x=>max(.4,5.6-.24*x)
  };
  solid("lesson:energy-track",(k,{p:[m,start,mu,,layers],r:[,,K,U],s})=>{
    const L=s.trackKey==="double"?26:24,sc=396/L,h=profile[s.trackKey];
    const point=(x,z,height=h(x))=>[42+sc*x,202-sc*height,z];
    k.view(17,17,[236,138,0],471);
    deck(k,240,217,0,436,124);
    for(const d of sides){
      k.path(samples(80,u=>point(L*u,d*10)),3.1,mu>.13?"wood":"steel");
      for(let i=0;i<=6;i++){
        const [x,y,z]=point(L*i/6,d*10);
        k.rod([x,217,z],[x,y,z],2.8,"slate");
      }
    }
    const [x,y]=point(s.position,0,s.hNow);
    const a=s.tilt;
    for(const d of sides){
      const px=x+d*9*cos(a)+6*sin(a),py=y+d*9*sin(a)-6*cos(a);
      disc(k,px,py,0,4,25,"dark");
    }
    k.box([x+11*sin(a),y-11*cos(a),0],31,4,22,"hot",a);
    person(k,x+13*sin(a),y-13*cos(a),0,47+14*(m-20)/70,"blue",.25);
    if(layers.includes("ref"))k.rod(point(0,-31,h(start)),point(L,-31,h(start)),1.1,"sun");
    if(layers.includes("trail")&&s.trail.length>1){
      const trace=s.trail.slice(-132);
      k.path(trace.filter((_,i)=>!(i%3)).map(([u,H])=>point(u,23,H)),1.5,"mint");
    }
    if(layers.includes("bars")){
      const scale=136/max(.01,s.mech+s.thermal);
      for(const [i,e] of [K,U,s.thermal].entries()){
        k.box([119+79*i,203,47],73,9,8,"dark");
        k.box([83+79*i+e*scale/4,203,52],e*scale/2,6,3,["mint","blue","hot"][i]);
      }
    }
    k.mark("スケートボード",[x,y-11,6]);
    // The starting shoe stays on the same rail after the skater leaves.
    // Its curved path follows the selected height profile, including hills.
    const shoe=v=>point(v,23);
    k.rod(point(start,8),shoe(start),2.7,"chrome");
    k.ball(shoe(start),5.8,"hot");
    rail(k,"出発位置",1,start,1,12,shoe,44);
  });

  solid("lesson:potential",(k,{p:[compression,stiff,m],s})=>{
    const zero=139+87*compression,h=14+4*m,scale=(zero-53)/max(.62,s.peak);
    const top=zero-scale*(compression-s.comp),y=zero-5-h/2-scale*s.y;
    k.view(24,16,[241,125,0],317);
    deck(k,235,219,0,215,117);
    k.box([225,213,0],147,11,71,"steel");
    for(const d of sides){
      k.rod([225+46*d,207,0],[225+46*d,18,0],3,"chrome");
      k.rod([225+46*d,24,0],[225+46*d,16,0],6,"slate");
    }
    k.coil([225,207,0],[225,top,0],17,7,.92+stiff/1800,"copper");
    k.box([225,top-2,0],96,5,51,"dark");
    k.box([225,y,0],38+6*m,h,39,"hot");
    k.box([303,118,0],24,194,5,"ceramic");
    for(let i=0;i<=10;i++)k.box([299,zero-5-(zero-53)*i*.1,4],i%5===0?16:9,1.6,2,"slate");
    k.box([303,zero-5-scale*s.peak,4],24,3,3,"hot");
    k.box([303,zero-5,4],24,3,2,"brass");
    k.box([298,y+h/2,6],30,4,3,"mint");
    k.mark("圧縮ばね",[225,(207+top)/2,17]);
    // The clamping collar records the initial compression. Once the
    // plate has risen it is the collar, not the flying mass, that sets x.
    const collar=v=>[271,137+87*v,8];
    k.rod([271,zero-6,0],[271,zero+2,0],8,"brass");
    for(let i=2;i<=12;i++)k.box([268,137+87*i/20,3],7,1,1,"slate");
    if(abs(top-zero)<1e-6)rail(k,"上下する押し板",0,compression,.1,.6,v=>[259,137+87*v,23]);
    else rail(k,"圧縮止め",0,compression,.1,.6,collar);
    k.mark("打ち上げる物体",[225,y,20]);
  });

  solid("lesson:conservative",(k,{p:[route,f],s})=>{
    const toBoard=(p,z)=>[240+16*(p.x-10),216-16*p.y,z];
    const node=toBoard(s.pNow,0),[x,y]=node;
    k.view(17,17,[239,117,0],401);
    deck(k,240,213,0,358,97);
    for(const side of sides)k.path(s.pts.map(p=>toBoard(p,side*12)),3.5,side<0?"steel":"brass");
    for(const j of [0,s.pts.length-1]){
      const [u,h]=toBoard(s.pts[j],-20);
      k.stand(u,h,-26,212);
      k.rod([u,h,-28],[u,h,18],3.1,"steel");
      k.ball([u,h,17],5,j?"mint":"hot");
    }
    k.rod([x,y,-16],[x,y,16],3.3,"dark");
    k.ball(node,13,"red");
    const i=max(1,s.cum.findIndex(d=>d>=s.dNow)),first=s.pts[i-1],last=s.pts[i];
    const dir=atan2(first.y-last.y,last.x-first.x);
    k.arrow([x,y,22],[x,y+43,22],2,"mint");
    k.arrow([x,y,24],[x-9*f*cos(dir),y-9*f*sin(dir),24],2,"hot");
    // Select one of the three interchangeable guide rails at the start
    // support. The bead and endpoint retain their original elevations.
    const index=["diag","L","arc"].indexOf(route),[sx,sy]=toBoard(s.pts[0],0);
    k.box([sx-20,sy+8,7],39,18,7,"slate");
    for(let j=0;j<3;j++)disc(k,sx-32+12*j,sy+8,11,3.4,4,j===index?"hot":"steel");
    const lever=[sx-32+12*index,sy+8,19];
    k.rod([sx-20,sy+21,16],lever,2.3,"chrome");
    k.ball(lever,5.1,"hot");
    k.choose("経路切替レバー",lever,0);
    k.mark("レールを走る玉",node);
    k.mark("終点",toBoard(s.pts.at(-1),15));
  });

  solid("lesson:circular",(k,{p:[r,w],s:{ang:a}})=>{
    const R=18*r,x=240+R*cos(a),z=R*sin(a),speed=w*r;
    k.view(7,55,[240,136,0],359);
    deck(k,240,174,0,234,216);
    k.rod([240,172,0],[240,149,0],66,"dark");
    k.rod([240,149,0],[240,137,0],105,"steel");
    k.hoop([240,137,0],R,1.5,"blue",up);
    for(let i=1;i<=3;i++)k.ball([240+R*cos(a-i*w*.25),134,R*sin(a-i*w*.25)],3,"ray");
    k.rod([240,137,0],[240,123,0],6,"brass");
    for(let i=0;i<12;i++){
      const q=a+TAU*i/12;
      k.rod([240+97*cos(q),136,97*sin(q)],[240+104*cos(q),136,104*sin(q)],1.4,i?"dark":"red");
    }
    const center=[240,125,0],ball=[x,125,z],v=2.65*speed;
    k.rod(center,ball,1.7,"slate");
    k.ball(ball,11,"hot");
    const d=R*min(.88,w*w/18);
    k.arrow([x,106,z],[x-v*sin(a),106,z+v*cos(a)],2.4,"mint");
    k.arrow([x,106,z],[x-d*cos(a),106,z-d*sin(a)],2.35,"red");
    k.mark("回転台の軸",center);
    const radial=v=>[240+18*v*cos(a),125,18*v*sin(a)];
    k.rod(radial(0),radial(5),1.4,"chrome");
    for(let j=2;j<=10;j++)k.ball(radial(j/2),j%2?1.9:2.6,"brass");
    rail(k,"鋼球",0,r,1,5,radial);
  });

  solid("lesson:centripetal",(k,{p:[m,r,w],s})=>{
    const R=r*103,a=s.ang,x=240+R*cos(a),z=R*sin(a),F=m*w*w*r;
    // Undo the lesson's oblique projection before placing the released
    // stopper. Once it exits, only the apparatus remains within view.
    const u=s.broken?82.4*(s.sx-s.cx)/s.Rmax:R*cos(a);
    const v=s.broken?82.4*(s.sy-s.ty)/(s.K*s.Rmax):R*sin(a);
    const fall=82.4*s.drop/s.Rmax,hanging=120+(82.4-R)+fall;
    k.view(-18,24,[240,117,0],330);
    deck(k,240,220,0,228,151);
    k.stand(151,79,-24,219);
    k.rod([151,80,-24],[240,80,0],4,"chrome");
    k.rod([240,45,0],[240,110,0],7,"glass");
    k.hoop([240,80,0],8,2,"brass",up);
    for(const y of [45,110])k.hoop([240,y,0],7,1.5,"steel",up);
    k.hoop([240,44,0],R,1.1,"haze",up);
    if(!s.broken)k.rod([240,44,0],[x,44,z],1.4,"wood");
    if(abs(u)<197&&abs(v)<99&&fall<170){
      const stop=[240+u,44+fall,v],len=min(32,w*r*4);
      k.rod([240+u,37+fall,v],[240+u,51+fall,v],8+73*m,"rubber",6+50*m);
      k.mark("ゴム栓",stop);
      if(!s.broken)k.arrow([x,24,z],[x-.61*R*cos(a),24,z-.61*R*sin(a)],2,"hot");
      k.arrow([240+u,22+fall,v],[240+u-len*sin(a),22+fall+4*sqrt(19.6*fall/103),v+len*cos(a)],2,"mint");
    }
    if(hanging<209){
      const count=max(1,Math.round(F/.098)),step=min(3,max(4,min(28,214-hanging))/count);
      k.rod([240,s.broken?hanging-31:44,0],[240,hanging+5,0],1.3,"wood");
      for(let i=0;i<count;i++)k.hoop([240,hanging+step*i,0],11,step*.49,"brass",up);
      if(s.broken)k.mark("つり下げたワッシャー",[240,hanging,11]);
      else rail(k,"つり下げたワッシャー",1,r,.2,.8,v=>[240,202.4-103*v,11]);
    }
    // A broken string cannot move the stack. Reset its length using
    // the preserved release marker rather than the falling washers.
    if(s.broken){
      const latch=v=>[240+103*v,44,0];
      k.rod(latch(0),latch(.8),1.4,"steel");
      k.ball(latch(r),4,"hot");
      rail(k,"糸の長さの目印",1,r,.2,.8,latch);
    }
    k.mark("ガラス管",[240,79,7]);
  });

  solid("lesson:angular-momentum",(k,{p:[radius],s:{ang:a,trail}})=>{
    const R=radius*28,tip=[240+R*cos(a),76,R*sin(a)],pull=130+(3.2-radius)*28;
    k.view(14,21,[240,128,0],381);
    deck(k,240,215,0,304,167);
    for(const x of [121,359])k.stand(x,88,-17,214);
    k.box([240,95,-17],249,7,19,"slate");
    k.rod([240,93,0],[240,85,0],102,"glass");
    k.hoop([240,86,0],102,3,"steel",up);
    k.hoop([240,85,0],7,2,"brass",up);
    k.path([tip,[240,76,0],[240,pull,0]],1.6,"wood");
    k.rod([240,pull-3,-16],[240,pull-3,16],5,"hot");
    k.hoop([240,pull+5,0],9,2.4,"brass");
    k.rod([tip[0],67,tip[2]],[tip[0],85,tip[2]],11,"blue");
    // The recorded arc is deliberately interrupted when the string is moved.
    let start=trail.length-1;
    while(start>0&&abs(trail[start].r-trail[start-1].r)<=.15)start--;
    if(start>=0)k.path(trail.slice(start).map(p=>{
      const d=p.r*28;
      return [240+d*cos(p.a),84,d*sin(p.a)];
    }),1.5,"mint");
    const tangent=33/radius;
    k.arrow([tip[0],57,tip[2]],[tip[0]-16*cos(a),57,tip[2]-16*sin(a)],1.9,"red");
    k.arrow([tip[0],59,tip[2]],[tip[0]-tangent*sin(a),59,tip[2]+tangent*cos(a)],2.6,"hot");
    rail(k,"引き輪",0,radius,.8,3.2,v=>[240,138+(3.2-v)*28,0]);
    k.mark("中央の穴",[240,85,0]);
    k.mark("滑走円盤",tip);
  });

  solid("lesson:rotation",(k,{p:[torque,I],s:{ang:a}})=>{
    const r=77*.9*sqrt((I-.15)/9.85),n=6;
    k.view(30,18,[237,127,0],352);
    deck(k,234,218,0,229,142);
    for(const d of sides)k.beam([240+d*82,218,-45],[240,110,-45],12,12,"slate");
    disc(k,240,111,-26,9,93,"steel");
    k.hoop([240,111,0],78,9,"slate");
    k.hoop([240,111,7],78,2.5,"chrome");
    for(let i=0;i<n;i++){
      const b=a+i*TAU/n,x=240+r*cos(b),y=111+r*sin(b);
      k.rod([240,111,0],[240+77*cos(b),111+77*sin(b),0],4,"steel");
      disc(k,x,y,0,11,19,"brass");
      disc(k,x,y,11,4,4,i?"dark":"red");
      if(!i){
        const bolt=v=>{
          const radius=77*.9*sqrt((v-.15)/9.85);
          return [240+radius*cos(b),111+radius*sin(b),13];
        };
        rail(k,"可動おもり",1,I,1,10,bolt,18);
      }
    }
    disc(k,240,111,14,13,9,"chrome");
    if(torque>0){
      const angle=.12+1.1*torque/12;
      arc(k,[240,111,12],96,-angle,angle,"hot",2.8);
      k.arrow([240+96*cos(angle),111+96*sin(angle),12],[240+96*cos(angle)-16*sin(angle),111+96*sin(angle)+16*cos(angle),12],2.8,"hot");
    }
    k.mark("はずみ車の軸受",[240,111,19]);
    k.mark("車輪のリム",[162,111,6]);
  });

  solid("lesson:vertical-circle",(k,{p:[v0,r],s})=>{
    const R=24*r,live=s.mode==="circle",a=live?-s.beta:s.spin;
    const scale=R/s.R,map=(x,y)=>[245+scale*(x-s.cx),110+scale*(y-s.cy),0];
    const pos=live?[245+R*sin(s.beta),110+R*cos(s.beta),0]:map(s.px,s.py);
    const [x,y]=pos,P=(u,v,z=0)=>[x+u*cos(a)-v*sin(a),y+u*sin(a)+v*cos(a),z];
    k.view(17,12,[235,128,0],373);
    deck(k,228,224,0,313,107);
    k.stand(120,74,-31,223);
    k.rod([120,110,-31],[245,110,-31],5,"steel");
    disc(k,245,110,-17,9,49,"brass");
    k.hoop([245,110,-17],R,1.3,"haze");
    const color=s.mark>=PI?"mint":"hot";
    arc(k,[245,110,-17],R,PI/2-s.mark,PI/2,color,1.5);
    k.ball([245+R*sin(s.mark),110+R*cos(s.mark),-17],4,color);
    if(live){
      k.rod([245,110,0],pos,1.3,"wood");
      const v=s.dir*sqrt(max(0,v0*v0-19.6*r*(1-cos(s.beta))));
      k.arrow(P(0,10,21),P(5*v,10,21),2.4,"mint");
    }
    if(y>=22&&y<=215&&abs(x-245)<202){
      for(const d of sides)k.rod(pos,P(d*13,12),1.3,"chrome");
      k.rod(P(0,12),P(0,33),14,"glass",11);
      k.rod(P(0,live?15:29),P(0,32),live?12:10,"water",10);
      k.hoop(P(0,12),14,1.5,"chrome",[-sin(a),cos(a),0]);
      k.rod(P(0,32),P(0,34),11,"blue");
      if(live)rail(k,"バケツの持ち手",1,r,1,3,v=>[245+24*v*sin(s.beta),110+24*v*cos(s.beta),0]);
      else k.mark("バケツの持ち手",pos);
    }
    if(!live)for(let i=0;i<s.drops.length;i+=2){
      const drop=s.drops[i],p=map(drop.x,drop.y);
      if(abs(p[0]-240)<210&&p[1]>3&&p[1]<217)k.ball(p,2,"water",3,2);
    }
    if(!live){
      // Once the cord goes slack the historical radius is still marked
      // on the fixed hoop. Changing it sets up a new trial.
      k.ball([245,110+R,-17],4.6,"hot");
      rail(k,"元の糸の長さ",1,r,1,3,v=>[245,110+24*v,-17]);
    }
    k.mark("ひもの回転軸",[245,110,9]);
  });

  solid("lesson:uniform-accel",(k,{p:[,a],s})=>{
    const coord=q=>65+340*(q-s.viewMin)/(s.viewMax-s.viewMin),x=coord(s.x);
    k.view(13,27,[239,140,0],476);
    deck(k,240,179,0,444,119,"dark");
    for(let i=0;i<11;i++)k.box([35+i*41,178,-37],24,2,3,"ceramic");
    const origin=coord(0);
    k.box([origin,177,0],4,3,103,"sun");
    k.box([(origin+x)/2,177,41],abs(x-origin),3,6,"mint");
    // Deceleration depends on the sign of a·v, also when reversing.
    roadCar(k,x,177,0,"hot",a*s.v<-.01,1.34);
    const vector=(dx,y,color,label)=>{
      if(Math.abs(dx)<.05)return;
      const start=[x-dx/2,y,0];
      k.arrow(start,[x+dx/2,y,0],min(3.3,Math.abs(dx)/7),color);
      k.mark(label,start);
    };
    // The signed acceleration stays on a fixed zero-centred rail while
    // the position window pans. The current velocity is a readout.
    const tip=u=>[240+15*u,48,-40];
    for(const x of [146,334]){
      k.rod([x,178,-52],[x,49,-52],2.4,"steel");
      k.box([x,177,-52],13,4,10,"slate");
    }
    k.box([240,48,-46],199,22,6,"slate");
    for(let j=-6;j<=6;j++)k.box([240+15*j,52,-42],j?1.5:3,j?8:16,1,j?"steel":"chalk");
    k.arrow(tip(0),tip(a),min(3,abs(a)*2),"laser");
    k.ball(tip(a),4.3,"red");
    rail(k,"加速度ベクトル",1,a,-6,6,tip);
    vector(clamp(s.v*5,-96,96),96,"glow","速度ベクトル");
    for(let i=0;i<=8;i++){
      const q=colAt(i);
      if(q!=null)k.rod([coord(q),178,54],[coord(q),168,54],2,"steel");
    }
    function colAt(t){
      const h=s.hist.find(item=>item[0]>=t-1e-6);
      return h?.[1];
    }
    k.mark("位置の原点",[origin,176,41]);
  });

  solid("lesson:freefall",(k,{p:[h,g],s})=>{
    // Reserve a visible travel at low drop heights without clipping
    // travel at 36 m. All strobes use the same scale as the live ball.
    const height=v=>157*sqrt(v/80),sc=height(h)/h,top=194-h*sc,y=top+s.y*sc;
    k.view(20,14,[229,123,0],343);
    deck(k,233,219,0,246,128);
    for(const z of [-25,25]){
      for(const x of [132,173])k.rod([x,218,z],[x,top-21,z],4,"steel");
      for(let j=0;j<5;j++){
        const a=(218-(top-21))/5;
        k.beam([j%2?173:132,218-a*j,z],[j%2?132:173,218-a*(j+1),z],4,4,"slate");
      }
    }
    k.box([189,top-21,0],136,9,63,"slate");
    k.rod([240,top-18,0],[240,top-11,0],13,"copper");
    k.rod([240,top-13,0],[240,top-10,0],11,"dark");
    k.box([240,213,0],108,12,86,"wood");
    k.box([240,207,0],101,5,81,"brass");
    k.rod([297,218,0],[297,top-15,0],1.9,"slate");
    for(let i=0;i<=8;i++)k.box([291,top+i*h*sc/8,0],13,2,4,"steel");
    // Every frozen sphere is one recorded 0.18 s flash, including g changes.
    for(const d of s.strobe)k.ball([240,top+min(h,d)*sc,-2],6.6,"haze");
    k.ball([240,y,0],10,"chrome");
    k.arrow([330,59,0],[330,59+4*g,0],2.3,"hot");
    k.box([165,top-21,32],31,11,4,"hot");
    rail(k,"解放用電磁石",0,h,5,80,v=>[240,179-height(v),11],40,squared);
    k.mark("着地用の砂場",[240,206,24]);
  });

  solid("lesson:projectile",(k,{p:[,angle,h,ammo,,target,layers],s})=>{
    const [x,y,,vx,vy]=s.now,scale=min(347/(max(s.range,target)+1.5),150/max(1,s.peak,h));
    const radius={bowling:7,basket:8,melon:9,balloon:10}[ammo];
    // Zoom framing depends on the trajectory. Keep the pivot fixed
    // in instrument coordinates even on the raised platform, so aiming
    // along the original guide remains exact for every launch angle.
    const lift=scale*h,ground=200+lift,base=200-radius,a=s.th;
    const X=u=>76+scale*u,Y=v=>base+scale*(h-v),tx=X(target);
    k.view(13,19,[236,124+lift,0],484);
    // Thin painted target rings share the landing plane with the deck.
    deck(k,240,ground,0,443,144);
    const paint={bowling:"dark",basket:"hot",melon:"mint",balloon:"red"}[ammo];
    k.box([70,200+lift/2,0],82,lift,70,"slate");
    for(const z of [-18,18])wheel(k,65,base-3,z,radius+3,-a,"wood");
    const tube=d=>[76+d*cos(a),base-d*sin(a),0];
    k.rod(tube(-14),tube(21),11,"dark",9);
    k.rod(tube(20),tube(34),10,"steel");
    k.rod(tube(31),tube(36),12,"hot");
    k.rod(tube(36),tube(36.7),8,"rubber");
    for(let j=1;j<=5;j++){
      const a=j*PI/12;
      k.ball([76+46*cos(a),base-46*sin(a),-13],1.9,"brass");
    }
    const targetR=max(8,1.5*scale);
    for(let i=0;i<4;i++)k.rod([tx,ground-.08*i,0],[tx,ground-.08*(i+1),0],targetR*(4-i)/4,i%2?"red":"chalk");
    k.rod([tx,ground,-27],[tx,ground-36,-27],1.7,"steel");
    k.prism([[tx,ground-36],[tx+19,ground-29],[tx,ground-21]],-27,2,s.landed&&abs(s.range-target)<=1.5?"mint":"red");
    if(layers.includes("traj")){
      const n=min(65,s.path.length-1);
      // Sample the drag-integrated path, including the exact last point.
      k.path(samples(n,u=>{
        const [a,b]=s.path[Math.round(u*(s.path.length-1))];
        return [X(a),Y(b),0];
      }),1.5,"ray");
    }
    if(layers.includes("shots"))for(const shot of s.shots){
      if(X(shot.x)<455)k.rod([X(shot.x),ground,22],[X(shot.x),ground-8,22],2,"brass");
    }
    const pos=[X(x),Y(y),0];
    k.ball(pos,radius,paint);
    if(layers.includes("marks"))k.hoop([X(s.apex[0]),Y(s.peak),-1],5,1.4,"sun");
    if(layers.includes("vcomp")&&!s.landed){
      k.arrow(pos,[X(x)+vx,Y(y),0],1.7,"mint");
      k.arrow(pos,[X(x),Y(y)-vy,0],1.7,"hot");
    }
    rail(k,"砲身",1,angle,5,85,v=>[76+34*cos(rad(v)),base-34*sin(rad(v)),0],40);
    k.mark("落下地点の的",[tx,ground-1,0]);
  });

  solid("lesson:relative-motion",(k,{p:[b,c,theta],s})=>{
    const a=rad(theta),trail=s.trail;
    // Preserve the downstream/across-stream ratio on long passages and
    // changes of heading. Keep the full track, not just the current drift.
    let lo=min(0,s.pos.x),hi=max(0,s.pos.x);
    for(const [q] of trail){lo=min(lo,q);hi=max(hi,q)}
    const scale=min(140/60,320/max(1,hi-lo)),x0=clamp(148,71-scale*lo,391-scale*hi),bank=30*scale;
    const point=(x,y,h=138)=>[x0+x*scale,h,bank-y*scale];
    const [bx,,bz]=point(s.pos.x,s.pos.y);
    k.view(11,46,[236,129,0],482);
    k.box([240,149,0],444,20,2*bank+6,"water");
    for(const d of sides){
      k.box([240,148,d*(bank+19)],444,32,36,"wood");
      k.box([240,132,d*(bank+21)],443,3,29,"mint");
      k.box([x0,130,(bank+10)*d],42,6,20,"brass");
    }
    for(let i=0;i<10;i++){
      const x=41+(i*131+s.flowPhase*2.4)%361,z=bank*(.75-(i%4)*.5);
      k.arrow([x,136,z],[x+8*c,136,z],1.3,"ray");
    }
    const boat=(u,v,h)=>[bx+u*cos(a)+v*sin(a),h,bz+u*sin(a)-v*cos(a)];
    const bow=boat(0,24,128),aft=boat(0,-16,132);
    k.box([bx,132,bz],21,12,34,"blue",0,-a);
    k.rod(boat(0,11,132),boat(0,25,132),11,"blue",1);
    k.box(boat(0,-4,121),17,14,15,"chalk",0,-a);
    k.box(boat(0,-4,114),18,3,16,"dark",0,-a);
    k.rod(aft,boat(0,-19,139),4,"slate");
    // Use the same velocity unit as the overhead diagram. Lift the
    // triangle clear of the bow instead of drawing it on the cabin.
    const A=boat(0,0,51),B=boat(0,13*b,51),C=[B[0]+13*c,51,B[2]];
    k.rod([bx,111,bz],A,1.2,"steel");
    k.ball(A,3.2,"brass");
    k.arrow(A,B,2.8,"sun");k.arrow(B,C,2.6,"ray");
    if(c>0)k.arrow(A,C,2.6,"hot");
    if(trail.length>1){
      const n=min(trail.length-1,56);
      k.path(samples(n,u=>{
        const [x,y]=trail[Math.round(u*(trail.length-1))];
        return point(x,y);
      }),1.5,"chalk");
    }
    k.ball(bow,3.4,"hot");
    const head=v=>[bx+24*sin(rad(v)),128,bz-24*cos(rad(v))];
    rail(k,"船首",2,theta,-60,60,head,40);
    k.mark("出発する桟橋",[x0,127,bank+13]);
  });

  solid("lesson:ticker-tape",(k,{p:[M,m,T],s})=>{
    const travel=s.frac*96*s.total/s.range,x=135+travel,y=84+travel;
    k.view(17,21,[231,123,0],451);
    deck(k,203,105,0,299,118,"wood");
    for(const u of [74,321])for(const d of sides)k.box([u,166,d*45],12,104,12,"slate");
    runway(k,114,333,81);
    trolley(k,x,81,0,39,"blue",travel);
    // The chassis accounts for 0.2 kg, each removable plate for 0.1 kg.
    const top=v=>[x,52-27*(v-.2),13];
    k.box([x,56,0],32,8,31,"hot");
    for(let i=0;i<Math.round((M-.2)*10);i++)k.box([x,50.65-2.7*i,0],31,2.5,27,i%2?"brass":"steel");
    k.box([78,94,0],61,20,49,"dark");
    k.box([101+travel/2,75,0],32+travel,1.6,14,"ceramic");
    k.box([77,51,-8],36,24,24,"slate");
    k.box([62,75,-15],8,36,8,"steel");
    k.coil([75,43,5],[75,61,5],6,5,1.4,"copper");
    k.rod([84,47,4],[84,s.flash>0?75:68,4],2.5,"steel");
    k.ball([82,43,9],4,s.flash>0?"sun":"red");
    for(let i=0;i<s.dots;i++)k.ball([85+max(0,travel-96*s.total/s.range*(i/13)**2),73,0],1.3,"dark");
    k.beam([331,89,0],[350,76,0],7,11,"slate");
    wheel(k,350,76,0,13,travel/13);
    k.rod([x+18,63,0],[350,63,0],1.5,"wood");
    k.rod([363,76,0],[363,y,0],1.5,"wood");
    weight(k,[363,y+13,0],9+13*m,20+15*m);
    // The moving tape is hard to resolve at phone scale. A second,
    // enlarged strip uses the lesson's own range for both 5T groups.
    // Outline predictions are replaced by filled dots as the pin strikes.
    const tape=i=>67+245*s.total/s.range*(i/13)**2;
    k.box([193,153,55],281,59,6,"slate");
    k.box([193,150,59],268,23,3,"ceramic");
    for(const x of [74,313])k.rod([x,116,56],[x,124,56],2.8,"steel");
    for(let i=0;i<=13;i++){
      const x=tape(i);
      if(i<s.dots)disc(k,x,150,62,2.65,3,"rubber");
      else k.hoop([x,150,62],1.95,.8,"slate");
      if(i%5===0)k.hoop([x,150,62],4.6,.85,i<s.dots?"red":"blue");
    }
    for(let i=0;i<2;i++){
      const a=tape(i*5),b=tape((i+1)*5),y=132+38*i,ink=i?"hot":"ray";
      k.rod([a,y,60],[b,y,60],1.9,ink);
      for(const x of [a,b])k.rod([x,y-4,60],[x,y+4,60],1.3,ink);
    }
    // The timer sets the period, not the measured dot spacing.
    k.box([56,52,-4],24,18,26,"blue");
    const tip=dial(k,49,52,13,20,(T-.02)/.08);
    k.ball(tip((T-.02)/.08),2.7,"red");
    rail(k,"打点周期",2,T,.02,.1,v=>tip((v-.02)/.08),24);
    rail(k,"台車の分銅",0,M,.2,1.2,top,10);
    k.mark("つり下げたおもり",[363,y+13,9]);
    k.mark("5T + 5T",[tape(5),150,63]);
  });

  solid("lesson:loop-track",(k,{p:[mass,r,g,h],s})=>{
    const ramp=max(.8,2.2*h),center=ramp+.6;
    // Fit the whole trial, not the instantaneous car. Each h has a
    // unique release position, including the full-height 3 m run.
    const wide=v=>max(.8,2.2*v)+.6+r;
    const scale=v=>min(158/(2*r),445/(2.5+wide(v)));
    const sc=scale(h),X=u=>240+(u-wide(h)/2)*sc,Y=v=>199-v*sc;
    const R=r*sc,xc=X(center),a=s.tang;
    const fn=t=>h*(1-t)**2;
    k.view(17,15,[235,126,0],465);
    deck(k,240,220,0,438,111);
    for(const z of [-11,11]){
      const rail=samples(23,u=>[X(ramp*u),Y(fn(u)),z]);
      rail.push([xc,199,z]);
      k.path(rail,2.8,"steel");
      k.hoop([xc,Y(r),z],R,2.8,"blue");
      for(const t of [0,.33,.66,.99]){
        const x=X(ramp*t);
        k.rod([x,Y(fn(t)),z],[x,218,z],2.6,"slate");
      }
      for(const d of sides)k.rod([xc+d*R*.78,Y(.37*r),z],[xc+d*R*.92,218,z],3,"dark");
    }
    if(s.event==="turn"||s.event==="leave"){
      const q=s.mark;
      k.hoop([X(q.x),Y(q.y),15],5,1.8,s.event==="leave"?"red":"sun");
      if(s.flying&&s.flightT>1e-6){
        const v0=sqrt(2*g*(h-q.y));
        k.path(samples(20,u=>{
          const t=u*s.flightT;
          return [X(q.x+v0*cos(q.phi)*t),Y(q.y+v0*sin(q.phi)*t-g*t*t/2),1];
        }),1.25,"red");
      }
    }
    const x=X(s.bx),y=Y(s.by),size=15+mass*5;
    const point=(u,v)=>[x+u*cos(a)-v*sin(a),y+u*sin(a)+v*cos(a),0];
    k.box(point(0,-8),size,9,33,"red",a);
    k.box(point(-size*.24,-15),size*.3,9,24,"brass",a);
    for(const d of sides){
      const [u,v]=point(d*size*.32,-3);
      disc(k,u,v,0,4,31,"dark");
    }
    const speed=min(s.v,sqrt(2*g*h)); // clipped to the release energy on landing
    if(speed>0&&!(s.by<=0&&a>1.5))k.arrow(point(0,-21),point(speed*3.65,-21),1.8,"mint");
    k.arrow([xc-48,207,23],[xc-48+5*sqrt(2*g*h),207,23],2.1,"hot");
    k.mark("ループ軌道",[xc,Y(2*r),11]);
    const release=v=>[240-wide(v)*scale(v)/2,199-v*scale(v),23];
    k.rod([X(0),Y(h),-12],release(h),3.1,"brass");
    k.ball(release(h),6.6,"hot");
    // Both changes of scale are real corners. Include them explicitly
    // so a 5 mm setting never falls on the wrong side of a corner.
    const flat=.8/2.2,bend=max(flat,(445*2*r/158-3.1-r)/2.2);
    const first=bend>flat?2:1,segments=first+44;
    const warp=u=>{
      const j=Math.round(segments*u);
      if(!j)return 0;
      if(j===1)return flat/3;
      const t=(j-first)/44;
      return (bend+(3-bend)*(.76*t+.24*t*t))/3;
    };
    rail(k,"放す位置のピン",3,h,0,3,release,segments,warp);
    k.mark("台車",point(0,-8));
  });

  // A row of engraved marks, joined at the lip, in a single draw call.
  function engraving(k,x,y,z,n,dx,sign,major=5){
    const points=[];
    for(let i=0;i<=n;i++){
      const at=x+dx*i;
      points.push([at-.09,y,z],[at,y+sign*(i%major===0?11:6),z],[at+.09,y,z]);
    }
    k.path(points,.38,"dark");
  }
  solid("lesson:vernier-micrometer",(k,{p:[,,,reading],s})=>{
    // In practice mode the graduation pattern remains readable, but the
    // matching graduation is not emphasized until a response is supplied.
    const {rod,box,mark}=k;
    k.view(8,11,[242,125,0],467);
    if(s.tool==="vernier"){
      const px=1.93,a=51,x=a+px*s.shown,D=s.divisions,L=(D-1)*px;
      box([235,97,-8],426,38,12,"steel");
      k.prism([[21,77],[a,77],[a,193],[a-8,193],[25,143]],0,23,"chrome");
      k.prism([[x,115],[x+27,115],[x+26,141],[x+7,193],[x,193]],0,24,"steel");
      k.prism([[23,78],[a,78],[a,42],[a-5,42]],0,17,"steel");
      k.prism([[x,78],[x+19,78],[x+5,42],[x,42]],0,18,"steel");
      box([x+L/2,117,3],L+13,24,19,"steel");
      box([x+L/2,78,0],L+13,11,24,"slate");
      box([x+L/2,95,-16],L+13,41,6,"dark");
      box([x+L-1,97,3],12,34,14,"slate");
      disc(k,x+13,141,12,9,10,"brass");
      rod([x+18,73,0],[x+18,57,0],4,"steel");
      rod([x+18,57,0],[x+18,64,0],7,"brass");
      const pitch=px*(D-1)/D;
      engraving(k,a,105,-1,200,px,-1,10);
      engraving(k,x,106,13,D,pitch,1);
      if(!s.hide){
        const index=Math.round(s.shown*D)%D;
        box([x+index*pitch,105,14],1.35,23,1,"mint");
      }
      const length=px*s.value;
      if(length>0)rod([a,167,0],[a+length,167,0],11,"copper");
      mark("固定ジョウ",[a-6,169,10]);
      mark("副尺",[x+L/2,119,14]);
      // Never expose the hidden target through the 3D marker or keyboard.
      // During a demonstration the open jaw is not the sample dimension.
      if(s.hide)mark("サムローラー",[x+13,141,19]);
      else if(abs(s.shown-s.value)>.001)rail(k,"試料の右端",3,reading,0,150,v=>[a+px*v,167,11]);
      else rail(k,"サムローラー",3,reading,0,150,v=>[a+13+px*v,141,17]);
      return;
    }
    const a=78,gap=4.5*s.shown,sleeve=213,x=sleeve+gap;
    // 0.5 mm of axial travel per revolution, 50 divisions on the thimble.
    k.path(samples(34,t=>[126-84*cos(PI*t),97+95*sin(PI*t),0]),16,"blue");
    box([45,90,0],30,48,34,"blue");
    rod([44,89,0],[a,89,0],11,"chrome");
    rod([a,89,0],[a+4.5*s.value,89,0],14,"copper");
    rod([a+gap,89,0],[209,89,0],9,"chrome");
    rod([189,89,0],[sleeve,89,0],22,"blue");
    rod([sleeve,89,0],[x,89,0],17,"steel");
    if(gap>0){
      k.rod([sleeve,89,17],[x,89,17],.9,"dark");
      for(let j=0;j<=Math.floor(s.shown*2);j++){
        const y=j%2?95:j%10?84:79;
        k.rod([sleeve+j*2.25,89,17.2],[sleeve+j*2.25,y,17.2],.55,"dark");
      }
    }
    rod([x,89,0],[x+54,89,0],20,"steel",26);
    rod([x+54,89,0],[x+89,89,0],26,"slate");
    rod([x+89,89,0],[x+115,89,0],13,"brass");
    for(let j=0;j<50;j++){
      const angle=TAU*(2*s.shown-j/50);
      const point=d=>[x+d,89+(20.4+d/9)*sin(angle),(20.4+d/9)*cos(angle)];
      const lit=!s.hide&&cos(angle)>.9985;
      k.rod(point(1),point(j%5?11:22),lit?1:.63,lit?"mint":"dark");
    }
    mark("アンビル",[68,89,10]);
    mark("シンブル",[x+48,89,24]);
    if(s.hide)mark("ラチェットストップ",[x+103,89,13]);
    else if(abs(s.shown-s.value)>.001)rail(k,"試料の右端",3,reading,0,25,v=>[a+4.5*v,89,14]);
    else rail(k,"ラチェットストップ",3,reading,0,25,v=>[sleeve+103+4.5*v,89,13]);
  });

  solid("lesson:measurement-error",(k,{p:[resolution,bias,samples],s})=>{
    const target=Math.round(samples);
    const shift=bias*2.7,step=resolution*2.7,skip=Math.max(1,Math.ceil(4.25/step)),records=s.readings.slice(-20);
    k.view(15,38,[243,149,0],460);
    deck(k,239,177,0,423,188,"wood");
    k.box([240,171,25],364,9,42,"steel");
    for(let i=0;i*step<=338;i+=skip){
      k.box([71-shift+i*step,166,17],1.3,1.2,i%(5*skip)?10:23,"dark");
    }
    // A positive bias places zero left of the reference. The workpiece
    // stays fixed. Read the linked 6× image against a central hairline.
    k.rod([71,162,-13],[341,162,-13],13,"chrome");
    k.hoop([71,162,-13],13,1.7,"brass",[1,0,0]);
    const eye=341+2.7*clamp(s.eye,-18,18);
    k.rod([eye,126,-13],[eye,166,10],1.4,"red");
    k.ball([eye,126,-13],5,"slate");
    k.box([238,171,66],342,9,24,"dark");
    for(let i=0;i<target;i++)k.box([88+i*300/max(1,target-1),167,67],6,3,9,records.length>i?"mint":"steel");
    k.box([239,164,-66],358,24,28,"slate");
    // Each stored measurement is one peg. Repeated values stack instead
    // of obscuring one another. Keep the true reference covered.
    const count=new Map();
    for(const v of records){
      const h=count.get(v)||0;
      k.ball([239+clamp(v-100,-19,19)*8,148-6*h,-66],3.8,"hot");
      count.set(v,h+1);
    }
    if(s.revealed)k.rod([239,152,-77],[239,37,-77],1.4,"mint");
    k.box([71-shift,164,15],2.8,4,29,"red");
    k.rod([56,167,10],[56,122,10],2.3,"steel");
    k.box([96,121,12],84,22,7,"slate");
    k.rod([71-shift,165,18],[96-6*shift,132,18],1.3,"red");
    for(let j=-4;j<=4;j++)k.box([96+8.1*j,118,16],1.5,j?8:15,2,j?"steel":"chalk");
    const pin=v=>[96-16.2*v,126,19];
    k.box(pin(bias),5,14,6,"red");
    k.mark("測定する金属棒",[208,149,-13]);
    rail(k,"ゼロ調整 ×6",1,bias,-2,2,pin);
    k.mark("測定結果の記録台",[327,156,-66]);
  });

  function glider(k,x,y,m,d,color,e,loaded=false){
    const w=31+4*m,h=loaded?7+5*m:12+3*m,center=x+d*(14+w/2),base=center-d*w/2;
    k.box([center,y-8,0],w,14,39,color);
    k.box([center,y-16-h/2,0],w*.77,h,31,"steel");
    k.rod([center,y-16-h,0],[center,y-21-h,0],6,"brass");
    if(loaded){
      for(let j=0;j<Math.round(2*m);j++)k.box([center,y-24-2.5*j,0],w*.8,1.8,32,j%2?"slate":"brass");
      rail(k,d<0?"左の分銅":"右の分銅",d<0?0:1,m,1,6,v=>[x+d*(29.5+2*v),y-28-5*v,4],10);
    }
    if(e>=.9){
      k.coil([base,y-10,0],[x+d*3,y-10,0],4,3,.95,"copper");
      k.box([x+d,y-10,0],2,12,23,"dark");
    }else{
      k.rod([base,y-10,0],[x,y-10,0],6.5,e===0?"copper":"rubber");
      k.box([x+d*2,y-10,0],4,15,31,e===0?"wood":"rubber");
    }
    return center;
  }

  solid("lesson:collision",(k,{p:[m1,m2,u1,u2,e],s})=>{
    const x=q=>94+12.1*q,left=x(s.x1),right=x(s.x2);
    k.view(17,17,[240,137,0],492);
    runway(k,21,459,158);
    k.prism([[25,155],[25,173],[455,173],[455,155]],0,36,"steel");
    for(let i=0;i<=17;i++)k.box([36+i*24,160,19],4,3,2,"dark");
    for(const [c,v,d,m] of [[left,s.v1,-1,m1],[right,s.v2,1,m2]]){
      const center=glider(k,c,154,m,d,d<0?"hot":"blue",e),h=d<0?78:98;
      const length=clamp(v*6,-77,77);
      k.arrow([center-length/2,h,0],[center+length/2,h,0],2.4,d<0?"hot":"blue");
      // A pair of opposed launchers retains the two initial settings
      // when the cars have rolled away. Pull back to increase |u|.
      const rear=x(d<0?6:17)+d*(14+31+4*m),drawback=u=>[rear-6.5*u,133,-34];
      const speed=d<0?u1:u2,sled=drawback(speed);
      k.box([rear+33*d,164,-32],73,7,23,"slate");
      k.rod([rear,151,-34],[rear+66*d,151,-34],2.8,"chrome");
      k.box([rear+66*d,146,-34],7,34,18,"slate");
      k.coil([rear+62*d,133,-34],sled,5,5,1.2,"copper");
      k.box(sled,7,31,22,d<0?"hot":"blue");
      rail(k,d<0?"車両Aの発射台":"車両Bの発射台",d<0?2:3,speed,d<0?0:-8,d<0?8:0,drawback);
    }
    k.mark("衝突用バンパー",[left-4,144,7]);
  });

  solid("lesson:momentum-cons",(k,{p:[m1,m2],s})=>{
    const left=97+12*s.x1,right=97+12*s.x2;
    k.view(16,22,[234,138,0],487);
    deck(k,240,169,0,434,112);
    k.box([240,162,0],438,14,56,"steel");
    const a=glider(k,left,154,m1,-1,"mint",0,true),b=glider(k,right,154,m2,1,"violet",0,true);
    if(abs(left-right)<.01)k.box([left,144,0],10,19,34,"copper");
    const p=m1*s.v1+m2*s.v2;
    for(const [q,v,z,h,c] of [[a,m1*s.v1,-2,58,"mint"],[b,m2*s.v2,0,82,"violet"],[240,p,39,127,"hot"]]){
      const length=1.65*v;
      k.arrow([q-length/2,h,z],[q+length/2,h,z],2.5,c);
    }
    const cm=(a*m1+b*m2)/(m1+m2);
    k.box([240,166,43],418,4,5,"dark");
    k.prism([[cm-8,167],[cm+8,167],[cm,152]],44,9,"brass");
    k.mark("粘土の接合面",[left-3,144,15]);
    k.mark("重心マーカー",[cm,159,48]);
  });

  solid("lesson:impulse",(k,{p:[F,duration,m],s})=>{
    const x=114+279*unit(s.x/s.track),length=64*min(1,s.v/38);
    k.view(15,22,[240,138,0],467);
    runway(k,41,438,164);
    trolley(k,x,164,0,56,"blue",x-114);
    weight(k,[x,137-2*m,0],10+1.1*m,12+4*m);
    const pressed=s.t<duration;
    // An onboard timed fan provides the impulse. Its drive cuts out at Δt.
    const rotor=[x-36,122,0],phase=16*min(s.t,duration);
    k.box([x-25,134,0],8,36,12,"steel");
    k.rod([x-24,122,0],rotor,7,"dark");
    k.hoop(rotor,24,1.8,"steel",[1,0,0]);
    for(let i=0;i<4;i++){
      const q=phase+i*PI/2;
      k.rod(rotor,[x-36,122+21*cos(q),21*sin(q)],2.2,"slate",4.5);
    }
    if(pressed){
      k.arrow([x+18,111,0],[x+18+2.6*F,111,0],2.3,"hot");
      for(const offset of [-10,10])k.arrow([x-45,122+offset,0],[x-45-1.8*F,122+offset,0],1.8,"ray");
    }
    k.arrow([x,84,0],[x+length,84,0],2.5,"mint");
    // A moving cursor passes the end of the pulse while the cart coasts.
    k.box([220,183,48],354,20,11,"dark");
    k.box([57+duration*45,182,54],90*duration,5,3,"blue");
    k.box([57+min(s.t,duration)*45,182,57],90*min(s.t,duration),6,3,"mint");
    k.box([57+90*min(s.t,duration+.5),183,60],4,18,3,"brass");
    k.mark("タイマー付きファン",[x-36,122,14]);
    // Keep the cutoff stop separate from the moving clock cursor.
    for(let i=0;i<=15;i++)k.box([57+i*18,190,55],1.4,i%5?4:7,2,"steel");
    const cutoff=v=>[57+90*v,176,63];
    k.box(cutoff(duration),7,11,6,"red");
    rail(k,"ファンの停止時刻",1,duration,.2,3,cutoff);
    k.mark("質量調整用おもり",[x,133,9]);
  });

  solid("lesson:collision2d",(k,{p:[aim],s:{p1,p2,halfW,halfH,startY,impactX,done}})=>{
    const scale=min(195/halfW,88/halfH),W=halfW*scale,H=halfH*scale;
    k.view(9,51,[240,145,0],451);
    deck(k,240,152,0,2*W+29,2*H+28,"wood");
    k.box([240,149,0],2*W,6,2*H,"mint");
    for(const d of sides){
      k.box([240,146,d*(H+6)],2*W+21,17,12,"dark");
      k.box([240+d*(W+6),146,0],12,17,2*H,"dark");
      for(const q of [-1,0,1])k.rod([240+q*W,139,d*H],[240+q*W,136,d*H],8,"rubber");
    }
    const row=startY*scale,hit=240+scale*(impactX||0);
    for(let x=240-200*scale;x<(impactX===null?240+W-15:hit)-3;x+=11)k.rod([x,145,row],[x+6,145,row],1.25,"chalk");
    if(impactX!==null){
      if(!done)k.hoop([hit,145,row],p1.r*scale,1.4,"sun",up);
      k.rod([hit,145,row],[240,145,0],1.5,"sun");
      if(done){
        k.rod([hit,145,row],[240+p1.x*scale,145,p1.y*scale],1.45,"chalk");
        k.rod([240,145,0],[240+p2.x*scale,145,p2.y*scale],1.45,"red");
      }
    }
    for(const [i,p] of [p1,p2].entries()){
      const x=240+p.x*scale,z=p.y*scale,r=p.r*scale;
      k.ball([x,146-r,z],r,i?"red":"chalk");
      if(i)k.hoop([x,146-r,z],r,.9,"ceramic",up);
      // Clip the drawn vector at the edge while retaining its direction.
      const q=min(.45,67/max(1,abs(p.vx)),(106-Math.sign(p.vy)*z)/max(1,abs(p.vy)));
      k.arrow([x,142-2*r,z],[x+p.vx*q,142-2*r,z+p.vy*q],2,i?"hot":"blue");
      if(i)k.mark("的球",[x,146-r,z]);
      else{
        // b is a transverse offset in units of the cue ball diameter.
        // After launch only the original aiming line is adjustable.
        const fresh=abs(p.x+200)<1e-6&&!done,origin=240-200*scale;
        const spot=v=>[origin,fresh?146-r:145,2*r*v];
        for(let j=-4;j<=4;j++)k.rod([origin-r,145,j*r/2],[origin-r-4,145,j*r/2],1.1,"chalk");
        if(!fresh)k.hoop([origin,145,row],r,1.7,"chalk",up);
        rail(k,fresh?"手球":"照準線の始点",0,aim,-1,1,spot);
      }
    }
  });

  solid("lesson:recoil",(k,{p:[M,m,predicted],s})=>{
    // Identical position scale on both sides of the launcher preserves
    // the recoil ratio even if a single frame travels beyond the sand box.
    const sc=24;
    const pivot=187+sc*s.x1,x=245+sc*s.x2,r=5+1.25*m;
    k.view(18,17,[236,133,0],485);
    runway(k,27,451,183);
    k.box([422,154,0],46,56,66,"wood");
    k.box([398,140,0],10,41,61,"brass");
    k.box([27,157,0],9,60,60,"steel");
    k.coil([32,155,0],[min(71,pivot-37),155,0],9,6,1.6,"copper");
    for(const z of [-21,21])wheel(k,pivot,161,z,20,sc*s.x1/20,"wood");
    k.box([pivot,147,0],56,15,40,"slate");
    k.rod([pivot-22,128,0],[pivot+54,128,0],13+.35*M,"steel",12);
    k.rod([pivot+50,128,0],[pivot+60,128,0],14,"dark");
    k.ball([x,128,0],r,"brass");
    if(s.fired&&s.age<.16)k.ball([pivot+67,128,0],16,"sun",9,9);
    const speed=s.fired?s.v2:predicted,recoil=s.fired?s.v1:-m*speed/M;
    // The same signed velocity scale as the diagram. Preserve the
    // question in guided study until the shot has been observed.
    for(let j=-6;j<=4;j++)k.box([240+28*j,82,-6],1.7,j?7:13,2,"steel");
    if(!s.guided||s.fired)k.arrow([240,82,0],[240+5.6*recoil,82,0],min(2.7,abs(recoil)),"mint");
    k.arrow([240,82,0],[240+5.6*speed,82,0],2.7,"hot");
    // Slide the ballast sleeve over the breech. Its length represents
    // the carriage mass, independent of the projectile after launch.
    const collar=v=>[pivot+6-1.6*v,130,22];
    for(const z of sides){
      k.box([pivot+6-.8*M,130,z*21],1.6*M,13,6,"brass");
      k.box([pivot+6-1.6*M,130,z*21],6,18,8,"dark");
    }
    rail(k,"砲尾のおもり",0,M,4,30,collar);
    k.mark("砂箱",[423,132,31]);
  });

  solid("lesson:ballistic-pendulum",(k,{p:[m,M,v],s})=>{
    // A fixed full-swing range in study mode avoids revealing the
    // prediction through the ruler, the arc or the suspension height.
    const a=s.thD,cx=277,L=s.guided?61.5:min(106,123/max(1,s.rise)),cy=165-L,x=cx+L*sin(a),y=cy+L*cos(a),w=24+12*M,h=18+9*M;
    const radius=3+41*m;
    k.view(16,16,[243,121,0],477);
    deck(k,242,217,0,421,123);
    k.stand(277,cy,-41,216);
    disc(k,cx,cy,-17,7,60,"steel");
    k.rod([cx,cy,0],[x,y,0],1.9,"wood");
    k.box([x,y,0],w,h,43,"wood",-a);
    for(const z of [-21,21])k.box([x,y,z],6,h+2,3,"steel",-a);
    k.rod([61,165,0],[109,165,0],10,"slate");
    k.box([78,193,0],26,42,44,"steel");
    k.rod([104,165,0],[110,165,0],12,"brass");
    if(s.phase==="swing")k.ball([x-.41*w*cos(a),y+.41*w*sin(a),0],radius,"brass");
    else{
      const q=unit(s.bx/max(1,s.px-118-15-4*M-3-18*m));
      k.ball([110+radius+q*(cx-w/2-110-radius),165,0],radius,"brass");
      if(s.phase==="ready")k.arrow([119,142,0],[119+.18*v,142,0],2.4,"hot");
    }
    arc(k,[cx,cy,-25],L,PI/2-(s.guided?a:s.limit),PI/2,"haze");
    const rise=s.guided?1-cos(a):s.rise;
    k.box([401,119,0],18,146,6,"ceramic");
    for(let i=0;i<8;i++)k.box([399,165-i*14,4],11,2,2,"slate");
    k.box([401,165-L*rise,7],26,5,5,"hot");
    const corner=v=>{
      const w=12+6*v,h=9+4.5*v;
      return [x+w*cos(a)+h*sin(a),y-w*sin(a)+h*cos(a),21];
    };
    k.ball(corner(M),4.2,"brass");
    rail(k,"木製の振り子",1,M,1,5,corner);
    k.mark(s.guided?"測定した高さ":"予測高さの印",[401,165-L*rise,7]);
    k.mark("発射口",[110,165,10]);
  });

  function springBalance(k,x,y,load,range){
    const force=unit(load/range),index=x+21+39*force;
    k.rod([x,y,0],[x+16,y,0],2.3,"steel");
    k.hoop([x+2,y,0],6,1.7,"chrome");
    k.rod([x+16,y,0],[x+75,y,0],10,"glass");
    k.coil([x+17,y,0],[index,y,0],6,6,.98,"copper");
    k.rod([index,y,0],[index+58,y,0],1.8,"steel");
    k.rod([index,y,0],[index+3,y,0],10,"red");
    for(let i=0;i<=4;i++)k.box([x+21+i*9.75,y-4,10],1.2,8,1,"dark");
    // The pull ring translates by exactly the spring extension.
    const ring=v=>[x+84+39*v/range,y,0];
    k.hoop(ring(load),6,2.3,"brass");
    return ring;
  }
  function slope(k,theta,inset=5){
    // A true hinge, not a board that contracts as the slope steepens.
    const a=rad(theta),size=234,x=116;
    const at=(d,h,z=0)=>[x+d*cos(a)-h*sin(a),209-d*sin(a)-h*cos(a),z];
    // The force diagram can extend below the hinge on shallow ramps.
    // Raise the pivot on two pedestals so gravity stays visible in full.
    const bench=274;
    deck(k,240,bench,0,404,125);
    k.box(at(size/2,-4),size,9,74,"wood",-a);
    disc(k,x,209,0,8,86,"brass");
    for(const z of [-26,26]){
      const end=at(size-11,-7,z);
      k.rod([x,209,z],[x,bench,z],5,"steel");
      k.rod([x,bench-4,z],[x,bench,z],11,"slate");
      k.rod(end,[end[0],bench,z],3.5,"steel");
      k.rod([end[0],bench-4,z],[end[0],bench,z],9,"slate");
    }
    const lug=v=>[x+(size-inset)*cos(rad(v)),209-(size-inset)*sin(rad(v)),37];
    k.box(lug(theta),11,13,12,"hot",-a);
    return {a,size,at,lug};
  }

  solid("lesson:inertia",(k,{p:[speed,mu],s})=>{
    const x=64+11.5*min(30,s.x),v=s.x===0&&s.v===0?speed:s.v;
    k.view(17,17,[236,141,0],474);
    deck(k,240,175,0,439,112);
    k.box([240,166,0],433,9,101,mu<.05?"haze":mu>.2?"wood":"steel");
    // Uniform roughness over the entire track, not just a patch at the start.
    const ribs=Math.round(24*mu/.4);
    for(let i=0;i<ribs;i++)k.box([24+(i+.5)*432/ribs,161,0],2,2,64,"slate");
    housing(k,x,138,0,55,45);
    for(const d of sides)k.box([x,160,16*d],60,4,8,"dark");
    k.arrow([x-18,93,0],[x-18+5*v,93,0],2.6,"mint");
    if(v>0){
      for(let i=0;i<23&&v>9.8*mu*i;i++){
        const mark=x+11.5*(v*i-4.9*mu*i*i);
        if(mark>409)break;
        k.ball([mark,160,-39],2.6,"blue");
      }
      if(mu&&s.x+v*v/(19.6*mu)<=30)k.box([x+11.5*v*v/(19.6*mu),160,0],3,3,94,"hot");
    }
    if(mu>0&&v>0)k.arrow([x+8,158,32],[x+8-129*mu,158,32],2.6,"hot");
    k.box([(x+64)/2,161,42],x-64,2,4,"mint");
    if(s.guided&&!mu&&s.x<8){
      k.box([64+11.5*8,160,0],4,2.7,99,"hot");
      k.mark("8 m",[64+11.5*8,160,43]);
    }
    k.mark("木箱",[x,138,21]);
    // Select a surface with the front sample strip. This sets μ for
    // the whole runway, including while the launched block is slowing.
    const select=v=>[241+385*(v-.2),169,56];
    for(let i=0;i<20;i++){
      const c=i<3?"ray":i<11?"steel":"wood";
      k.box([58+19.25*i,169,52],18.5,9,4,c);
      for(let j=0;j<Math.floor(i/5);j++)k.box([52+19.25*i+5*j,169,55],2,7,3,"slate");
    }
    k.box(select(mu),8,16,8,"hot");
    rail(k,"滑走面",1,mu,0,.4,select);
  });

  solid("lesson:newton2",(k,{p:[F,m],s})=>{
    const x=125+8.65*min(24,s.x),w=56+2.4*m,h=15+4*m;
    k.view(20,20,[235,122,0],483);
    runway(k,40,447,170);
    trolley(k,x,170,0,w,"mint",x-125);
    const n=max(1,min(8,Math.round(m))),cols=min(4,n);
    for(let i=0;i<n;i++){
      const u=x+12*(i%4-(cols-1)/2);
      k.rod([u,149-Math.floor(i/4)*h/2,0],[u,149-(1+Math.floor(i/4))*h/2,0],5.6,"brass");
    }
    const hook=x+w/2+1;
    const ring=springBalance(k,hook,151,F,24);
    k.arrow([hook,89,0],[hook+4*F,89,0],3.4,"sun");
    k.box([62,144,-13],29,42,13,"dark");
    k.box([62,121,0],29,9,33,"blue");
    k.rod([62,119,0],[62,149,0],2,"steel");
    k.box([(x+37)/2,150,0],x-37,2,13,"ceramic");
    // Read actual impressions, including those made before a force change.
    const dots=s.dots,skip=max(1,Math.ceil(dots.length/27));
    for(let j=0;j<dots.length;j+=skip){
      const u=62+8.65*max(0,min(24,s.x)-dots[j]);
      k.ball([u,148,0],2.1,"rubber");
    }
    rail(k,"ばねばかりの輪",0,F,0,24,ring);
    k.mark("おもり台",[x,148,13]);
    k.mark("記録タイマー",[62,120,8]);
  });

  solid("lesson:incline",(k,{p:[theta,mu],s})=>{
    const {a,size,at,lug}=slope(k,theta),center=clamp(size*(.76-s.bs/s.Lpx),25,size-26);
    k.view(-14,16,[219,159,0],407);
    for(let j=1;j<=12;j++)k.box(at(size*j/13,0,31),2,1,10,"steel",-a);
    k.box(at(center,16),47,31,42,"wood",-a);
    k.box(at(center,2),48,4,44,"dark",-a);
    const normal=cos(a),drag=min(sin(a),normal*mu);
    const base=at(center,18,46),weight=66;
    k.arrow(base,[base[0],base[1]+weight,46],2.8,"red");
    k.arrow(base,at(center,18+weight*normal,46),2.7,"ray");
    k.arrow(base,at(center+weight*drag,18,46),2.6,"mint");
    const [x,y]=at(0,0,43);
    arc(k,[x,y,43],39,-a,0,"brass",1.6,12);
    rail(k,"角度可変の斜面台",0,theta,5,60,lug,44);
    k.mark("ブロックの底面",at(center-19,2,22));
    k.mark("傾斜台の回転軸",at(0,0,38));
  });

  solid("lesson:friction",(k,{p:[F,muS,muK],s})=>{
    const x=100+198*unit((s.px-120)/max(1,s.W-270));
    k.view(18,19,[235,126,0],450);
    deck(k,240,182,0,414,117,"wood");
    k.box([240,174,0],385,14,75,"steel");
    k.box([x,142,0],70,41,48,"wood");
    k.box([x,163,0],72,8,50,"dark");
    const ring=springBalance(k,x+36,143,F,30);
    k.arrow([x,92,0],[x+3*F,92,0],2.4,"hot");
    k.arrow([x,165,32],[x-3*s.f,165,32],2.4,"mint");
    // Compare the maximum static and effective kinetic coefficients.
    k.box([238,192,59],275,22,5,"dark");
    for(let j=0;j<=10;j++)k.box([109+26*j,187,63],1.3,8,2,"steel");
    k.box([109+260*muS,187,66],5,15,6,"hot");
    k.box([109+260*min(muK,muS),198,66],5,9,6,"mint");
    rail(k,"ばねばかりの輪",0,F,0,30,ring);
    k.mark("接触パッド",[x,163,22]);
    // Only the maximum-static stop sets μs. The green indicator shows
    // the effective kinetic value after min(μk, μs) has been applied.
    rail(k,"静止摩擦の上限",1,muS,.1,.9,v=>[109+260*v,187,66]);
  });

  solid("lesson:newton3",(k,{p:[F,m1,m2],s})=>{
    const scale=min(15,92/max(.01,s.x1,s.x2));
    const pushing=s.phase==="push"||s.x1+s.x2<1e-9;
    // Symmetric preload shoes set one common push. The separated carts
    // no longer determine that setting, so leave a pair of witness pins.
    const preload=v=>20+1.6*(24-v);
    const frontAt=d=>240+d*(preload(F)+scale*(d<0?s.x1:s.x2));
    // Match the two measured contact forces in a nearly frontal view.
    // After contact the arrows switch to velocities on one common scale.
    k.view(4,16,[239,133,0],452);
    runway(k,35,445,174);
    if(pushing)k.coil([frontAt(-1)+11,159,0],[frontAt(1)-11,159,0],6,4,1.5,"brass");
    for(const d of sides){
      const left=d<0,m=left?m1:m2,distance=left?s.x1:s.x2;
      const w=49+3.4*m,front=frontAt(d),x=front+d*w/2;
      const c=left?"red":"blue";
      trolley(k,x,174,0,w,c,d*distance*scale);
      weight(k,[x,145-1.9*m,0],11+m,16+3.8*m);
      k.rod([front,159,0],[front-d*8,159,0],4,"chrome");
      k.box([front-d*9,159,0],5,20,31,c);
      if(pushing)k.arrow([front,80,0],[front+4*F*d,80,0],3.3,c);
      else{
        const length=61*(left?s.v1:s.v2)/max(.1,s.v1,s.v2);
        k.arrow([x,80,0],[x+d*length,80,0],3.3,"glow");
      }
      const stop=v=>[240+d*(preload(v)-8+(pushing?scale*distance:0)),pushing?159:184,pushing?13:32];
      if(!pushing)k.box(stop(F),7,17,9,c);
      if(left)rail(k,pushing?"押し合い端":"予圧ピン",0,F,4,24,stop);
      else k.mark("台車 B の力センサー",[front-d*8,159,13]);
    }
  });

  solid("lesson:torque-equilibrium",(k,{p:[m1,d1,m2,d2],s:{ang:a}})=>{
    const pt=(d,z=0)=>[240+35*d*cos(a),96+35*d*sin(a),z];
    k.view(20,14,[235,130,0],437);
    deck(k,240,222,0,411,122);
    k.box([240,215,0],118,12,83,"dark");
    k.rod([240,210,-21],[240,115,-21],8,"chrome");
    k.prism([[215,130],[240,94],[265,130]],-21,18,"slate");
    k.box([240,96,0],391,15,23,"wood",a);
    disc(k,240,96,-3,8,57,"brass");
    for(let i=-10;i<=10;i++)k.box(pt(i/2,12),i%2?1.2:2,i%2?5:10,1.3,"dark",a);
    for(const [d,m,c] of [[-d1,m1,"blue"],[d2,m2,"hot"]]){
      const [x,y]=pt(d);
      k.box([x,y,0],10,20,27,c,a);
      k.rod([x,y+8,0],[x,y+28,0],1.8,"steel");
      weight(k,[x,y+36,0],10+m,17+1.5*m,c);
      k.arrow([x,y+5,24],[x,y+5+6*m,24],2.3,c);
      const clip=v=>pt(Math.sign(d)*v,14);
      rail(k,d<0?"左のフック":"右のフック",d<0?1:3,abs(d),1,5,clip,8);
    }
    k.mark("ナイフエッジ支点",[240,96,23]);
  });

  solid("lesson:force-table",(k,{p,s})=>{
    const x=240+s.x,z=s.y;
    // Include the far section of the outer pulley guide, even when
    // all three weights initially face the same direction.
    k.view(11,53,[240,99,0],445);
    deck(k,240,220,0,199,177);
    k.rod([240,219,0],[240,105,0],12,"steel");
    k.rod([240,102,0],[240,86,0],80,"slate");
    k.hoop([240,86,0],77,2,"brass",up);
    for(let i=0;i<12;i++){
      const a=i*TAU/12;
      k.rod([240+63*cos(a),85,63*sin(a)],[240+75*cos(a),85,75*sin(a)],1.3,"ceramic");
    }
    k.rod([240,87,0],[240,66,0],4,"steel");
    k.hoop([x,76,z],16.5,1.5,"brass",up);
    // Three telescoping radial arms allow coincident directions without
    // intersecting weights. A short 6-unit axial lead over one revolution
    // keeps 0° and 360° distinct at the joint, with equal force direction.
    k.ball([76+240,85,0],3.2,"red");
    for(let j=0;j<3;j++){
      const F=p[2*j],a=rad(p[2*j+1]),c=cos(a),d=-sin(a);
      const color=["blue","violet","hot"][j],point=(u,h=76)=>[240+u*c,h,u*d];
      const axis=[-d,0,c],radius=q=>89+37*j+6*q/360;
      const depth=radius(p[2*j+1]),h=85,mid=point(depth,h);
      const delta=hypot(mid[0]-x,mid[2]-z);
      k.rod([x+16*(mid[0]-x)/delta,76,z+16*(mid[2]-z)/delta],point(depth,h-9),1.45,color);
      const mount=106+10*j;
      // Cantilever the brackets off the rope plane. A second weight
      // hanging in the same direction must clear the next support arm.
      const support=(u,y)=>point(u,y).map((q,i)=>q+axis[i]*12);
      k.rod(support(67,mount),support(depth,mount),3.6,"steel");
      k.rod(support(67,mount),support(67,98),4,"steel");
      k.rod(support(depth,mount),support(depth,h),2.8,color);
      k.rod(support(depth,h),mid,2.6,"steel");
      k.rod(mid.map((q,i)=>q-axis[i]*4),mid.map((q,i)=>q+axis[i]*4),9,color);
      k.hoop(mid,9,1.4,"rubber",axis);
      const end=point(depth+9,141+13*j),[wx,wy,wz]=end;
      k.rod(point(depth+9,h),end,1.4,color);
      weight(k,[wx,wy+10,wz],7+.37*F,12+.8*F,color);
      const roller=v=>[240+radius(v)*cos(rad(v)),h,-radius(v)*sin(rad(v))];
      rail(k,["F₁ の滑車","F₂ の滑車","F₃ の滑車"][j],2*j+1,p[2*j+1],0,360,roller,46);
    }
    k.mark("力を受けるリング",[x,76,z+16]);
    k.ball([240,65,0],4.7,"steel");
  });

  solid("lesson:hookes-law",(k,{p:[m,stiff],s})=>{
    const stretch=clamp(s.y,0,5),scale=min(119,93/max(.01,2*s.x)),end=89+min(94,stretch*scale);
    k.view(23,13,[239,119,0],320);
    deck(k,234,223,0,222,127);
    k.stand(154,22,-18,221);
    k.box([187,23,-18],100,10,12,"steel");
    k.rod([225,23,-16],[225,23,14],4,"brass");
    k.coil([225,27,0],[225,end,0],14,9,1.2+.006*stiff,"copper");
    k.hoop([225,end+5,0],6,1.4,"chrome");
    // Add a half-kilogram washer at each stop, including a bare hook
    // for zero. The spring extension can keep oscillating independently.
    const seat=v=>[206,end+12+5.1*v,3];
    k.rod([225,end+9,0],[225,end+13+5.1*m,0],2,"chrome");
    for(let j=0;j<Math.round(m*2);j++){
      const y=end+11+j*2.55;
      k.rod([225,y,0],[225,y+2.4,0],13,j%2?"copper":"brass");
    }
    k.rod([225,end+11+5.1*m,0],[225,end+14+5.1*m,0],9,"blue");
    k.box([287,140,0],31,156,7,"ceramic");
    for(let j=0;j<=12;j++)k.box([282,89+8*j,4],j%4===0?20:10,1,3,"slate");
    k.box([287,89+scale*s.x,7],28,3,4,"hot");
    k.rod([225,end,14],[286,end,14],1.75,"mint");
    k.rod([225,seat(m)[1],0],seat(m),2.3,"blue");
    k.box(seat(m),11,4,12,"blue");
    rail(k,"分銅受け",0,m,0,5,seat,10);
    k.mark("伸びの指針",[282,end,14]);
    k.mark("つり合い位置の印",[287,89+scale*s.x,5]);
  });

  solid("lesson:wall-friction",(k,{p:[m,F,muS,muK],s})=>{
    const y=84+82*unit((s.by-.46*s.H)/max(1,.54*s.H-s.bh-30)),w=42+6*m,h=36+3*m;
    const x=297-w;
    k.view(-18,16,[227,130,0],415);
    deck(k,238,218,0,337,147);
    k.box([320,115,0],43,204,114,"slate");
    k.box([296,115,0],5,204,112,"steel");
    for(let i=0;i<8;i++)k.box([295,26+24*i,48],11,3,16,"dark");
    k.box([x+w/2-4,y,0],w,h,51,"blue");
    k.box([x+w-5,y,0],5,h+2,54,"rubber");
    k.stand(108,37,-30,217);
    k.box([123,y,-16],39,31,44,"dark");
    const set=v=>[138+(x-175)*(v-5)/195,y,14];
    const sleeve=set(F)[0];
    k.rod([128,y,0],[sleeve,y,0],11,"slate");
    k.rod([sleeve,y,0],[x-22,y,0],6,"chrome");
    k.coil([sleeve+3,y,0],[x-16,y,0],9,6,1.5,"copper");
    k.rod([sleeve-4,y,0],[sleeve+4,y,0],14,"blue");
    k.rod([x-32,y,0],[x-9,y,0],6,"chrome");
    k.box([x-8,y,0],8,h*.7,37,"brass");
    k.arrow([x-8-F*.59,y,31],[x-8,y,31],2.5,"hot");
    k.arrow([x+w-5,y,35],[x+w-5,y-s.f*1.39,35],2.4,"mint");
    k.arrow([x+w*.5,y,35],[x+w*.5,y+1.39*9.8*m,35],2.3,"red");
    for(const [j,mu] of [muS,min(muS,muK)].entries()){
      k.box([346+j*19,117,53],10,168,8,"dark");
      k.box([346+j*19,200-80*mu,59],7,160*mu,3,j?"hot":"mint");
    }
    rail(k,"押す力の調整環",1,F,5,200,set);
    k.mark("壁との接触面",[295,y,31]);
    k.mark("垂直ガイド",[108,49,-30]);
  });

  solid("lesson:stacked-block-friction",(k,{p:[m1,m2,F,muS,muK],s})=>{
    const sc=208/max(26,s.xTop,s.xBottom),top=121+s.xTop*sc,bottom=121+s.xBottom*sc;
    const h1=16+10*m1,h2=29+4*m2,y=190-h2;
    k.view(22,20,[233,141,0],469);
    deck(k,240,194,0,441,116);
    k.box([240,192,0],432,4,98,"steel");
    k.box([bottom,y+h2/2,0],119,h2,67,"blue");
    // A lip extending behind the lower sled keeps the ideal sliding
    // contact plane under the load over the entire measured displacement.
    const left=min(bottom-61,top-40),right=bottom+61;
    k.box([(left+right)/2,y-3,0],right-left,6,69,"slate");
    k.box([top,y-6-h1/2,0],46+6*m1,h1,47,"wood");
    for(const d of sides)k.box([top+21*d,y-6-h1/2,0],4,h1+1,49,"brass");
    k.box([top,y-6,0],43+6*m1,4,49,"dark");
    k.arrow([bottom-59-.51*F,y+h2/2,8],[bottom-59,y+h2/2,8],2.6,"hot");
    const l=1.75*s.f;
    k.arrow([top,y-11,37],[top+l,y-11,37],2.2,"mint");
    k.arrow([top,y+3,37],[top-l,y+3,37],2.2,"red");
    k.box([top,y-7-h1,0],9,4,24,s.grip?"mint":"hot");
    k.box([bottom,y+h2/2,34],87,21,3,"dark");
    k.box([bottom-42+42*muS,y+h2/2-4,36],84*muS,4,2,"hot");
    k.box([bottom-42+42*min(muS,muK),y+h2/2+4,36],84*min(muS,muK),4,2,"mint");
    // The cap changes the upper load while the red and green arrows
    // beneath it independently report the two contact forces.
    for(let i=0;i<Math.round(2*m1);i++)k.box([top,y-24-5*i,0],37,4,49,i%2?"wood":"slate");
    const cap=v=>[top,y-23-10*v,23];
    k.box(cap(m1),33,5,6,"brass");
    rail(k,"上の木片",0,m1,.5,4,cap,7);
    k.mark("下の滑走台",[bottom,y+h2/2,32]);
    k.mark("接触面",[top,y-4,35]);
  });

  solid("lesson:two-rope-equilibrium",(k,{p:[m,left,right],s,t})=>{
    const scale=min(114/max(1,s.len),44/max(1,abs(s.dx),abs(s.dy)));
    const x=240+s.dx*scale,y=137+s.dy*scale;
    const tensionScale=65/max(30,s.tl,s.tr,9.8*m);
    k.view(17,11,[240,120,0],398);
    deck(k,240,227,0,362,104);
    for(const [d,a,T,c] of [[-1,s.left,s.tl,"blue"],[1,s.right,s.tr,"hot"]]){
      const X=240+d*s.len*scale*cos(a),Y=137-s.len*scale*sin(a);
      const D=hypot(X-x,Y-y)||1;
      k.stand(X,21,-37,226);
      k.rod([X,Y,-37],[X,Y,0],4,"brass");
      k.hoop([X,Y,0],6,2,c);
      k.path(samples(10,u=>[X+(x-X)*u,Y+(y-Y)*u+(T>0?0:11*sin(PI*u)),0]),1.95,c);
      k.arrow([x,y,12],[x+T*tensionScale*(X-x)/D,y+T*tensionScale*(Y-y)/D,12],2.1,c);
      // Sweep a fixed-length suspension arm about the equilibrium
      // point. The displaced knot must not redefine either set angle.
      const hook=v=>[240+d*s.len*scale*cos(rad(v)),137-s.len*scale*sin(rad(v)),3];
      for(let j=15;j<78;j+=15)k.ball(hook(j),1.6,"steel");
      rail(k,d<0?"左のつり輪":"右のつり輪",d<0?1:2,d<0?left:right,12,78,hook,33);
    }
    k.hoop([x,y,0],7,2,"steel");
    k.rod([x,y+5,0],[x,y+22,0],2.4,"chrome");
    const height=13+1.35*m;
    weight(k,[x,y+21+height/2,0],10+1.1*m,height,"brass");
    k.arrow([x,y,19],[x,y+tensionScale*9.8*m,19],2.1,"mint");
    // Before release the 2D simulation holds the mass above equilibrium.
    // Show that support, without inferring tension from static readouts.
    if(t===0&&s.dy<0&&s.tl===0&&s.tr===0){
      const h=y+21+height;
      k.ball([x+10,h+6,0],20,"ceramic",6,15);
      for(const j of [-12,-4,4,12]){
        const tip=[x-22+abs(j)*.32,h+4,j];
        k.rod([x+6,h+4,j],tip,4,"ceramic");
        k.ball(tip,4,"ceramic");
      }
      k.rod([x+20,h+5,10],[x+8,h-4,17],4.6,"ceramic");
      k.rod([x+24,h+7,0],[x+42,h+10,0],9,"ceramic");
      k.rod([x+35,h+9,0],[x+66,h+15,0],12,"blue",16);
      k.mark("おもりを支える手",[x+22,h+6,10]);
    }else k.mark(s.tl>0&&s.tr>0?"3 力の作用点":"結び目",[x,y,4]);
  });

  solid("lesson:conveyor-friction",(k,{p:[belt,,m],s})=>{
    const x=240+139*clamp((s.bx/s.W-.5)/.24,-1,1),a=belt*s.t*22;
    const h=27+3*m;
    k.view(19,20,[253,149,0],483);
    deck(k,240,222,0,428,133);
    for(const q of [61,419]){
      k.box([q,199,0],13,46,88,"slate");
      disc(k,q,175,0,21,89,"steel");
      wheel(k,q,175,47,18,a/21,"brass");
      const start=q===61?PI/2:-PI/2;
      for(const z of [-43,-21,0,21,43]){
        arc(k,[q,175,z],21,start,start+PI,"rubber",2.7,16);
      }
    }
    for(const d of sides)k.box([240,175+21*d,0],359,6,91,"dark");
    for(let i=0;i<14;i++){
      const q=61+((i*358/14+a)%358+358)%358;
      k.box([q,151,0],3,1.4,91,"steel");
    }
    housing(k,x,151-h/2,0,63,h);
    k.arrow([x,90,0],[x+9*s.v,90,0],2.5,"mint");
    k.arrow([x,149,48],[x+1.8*s.f,149,48],2.3,"hot");
    k.arrow([240,172,53],[240+14*belt,172,53],2.6,"blue");
    // A fixed selector surrounds the spinning hub. Straight up is
    // stopped, clockwise advances the upper belt towards the right.
    const drive=v=>[419+28*sin(v*PI/9),175-28*cos(v*PI/9),58];
    arc(k,[419,175,58],28,-7*PI/6,PI/6,"slate",2.3,32);
    for(let i=-6;i<=6;i+=2)k.ball(drive(i),i?2.2:3.2,i?"steel":"chalk");
    k.rod([419,175,58],drive(belt),2.4,"blue");
    k.ball(drive(belt),5.1,"hot");
    rail(k,"駆動ローラー",0,belt,-6,6,drive,36);
    k.mark("ベルト面",[135,151,36]);
    k.mark("搬送する木箱",[x,151-h/2,26]);
  });

  solid("lesson:incline-applied-force",(k,{p:[m,angle,F],s})=>{
    const {a,size,at,lug}=slope(k,angle,72);
    const u=(1-s.d0/s.slopeLength)*size,sign=-s.appSign,h=22+3*m;
    const lead=sign>0?size:0,base=at(u,h/2+3,41);
    k.view(-13,19,[220,158,0],436);
    k.box(at(u,h/2+3),48,h,42,"blue",-a);
    k.box(at(u,2),48,4,43,"rubber",-a);
    k.box(at(lead,16),17,33,53,"slate",-a);
    disc(k,...at(lead,20),12,58,"brass");
    k.rod(at(u+22*sign,h*.5),at(lead,20),1.6,"steel");
    const scale=1.65,app=sign*F*scale;
    k.arrow(base,at(u+app,h/2+3,41),2.8,"mint");
    k.arrow(at(u,1,44),at(u-scale*s.fric,1,44),2.6,"sun");
    k.arrow(base,[base[0],base[1]+scale*m*9.8,base[2]],2.6,"red");
    k.arrow(base,at(u,h/2+3+scale*m*9.8*cos(a),41),2.7,"ray");
    for(let i=1;i<=7;i++)k.box(at(size*i/8,0,-29),2,2,12,"chrome",-a);
    // Swap the drive from one end to the other. This selects the
    // applied force direction, not the observed direction of motion.
    k.choose("牽引滑車",at(lead,20,29),5);
    rail(k,"角度可変の斜面台",1,angle,5,55,lug,40);
    k.mark("力を受けるブロック",at(u-18,h*.5+6,22));
  });

  solid("lesson:table-hanger",(k,{p:[mt,mh],s})=>{
    const travel=10.1*s.y,x=144+travel,y=94+travel;
    const w=48+5*mt,h=15+5.5*mt;
    k.view(21,18,[221,122,0],438);
    deck(k,184,91,0,296,109,"wood");
    for(const x of [49,306])for(const z of [-41,41])k.box([x,162,z],15,124,15,"slate");
    k.box([184,87,0],289,6,77,"steel");
    k.box([x,84-h/2,0],w,h,48,"wood");
    for(const d of sides)k.box([x+d*w*.27,84-h/2,0],4,h+1,50,"brass");
    k.beam([307,88,-16],[344,80,-16],11,8,"dark");
    wheel(k,344,80,0,16,travel/16);
    arc(k,[344,80,0],17,-PI/2,0,"wood",1.5,10);
    k.box([x+w/2,72,0],5,19,15,"steel");
    k.hoop([x+w/2+5,63,0],5,1.6,"chrome");
    k.rod([x+w/2+9,63,0],[344,63,0],1.5,"wood");
    k.rod([361,80,0],[361,y,0],1.5,"wood");
    const pin=v=>[361,y+5+6.2*v,12];
    k.rod([361,y-1,0],[361,y+6+6.2*mh,0],2.2,"steel");
    for(let j=0;j<Math.round(2*mh);j++){
      const y0=y+2+3.1*j;
      k.rod([361,y0,0],[361,y0+2.9,0],13,j%2?"copper":"brass");
    }
    k.rod([361,pin(mh)[1]-2,0],[361,pin(mh)[1]+1,0],13,"blue");
    k.arrow([x,35,0],[x+.72*s.T,35,0],2.4,"mint");
    k.arrow([x,83,31],[x-.72*s.f,83,31],2.4,"hot");
    const probe=[394,y+13,0],sc=.72;
      k.arrow(probe,[394,y+13-sc*s.T,0],2.2,"mint");
      k.arrow(probe,[394,y+13+sc*mh*9.8,0],2.2,"hot");
    k.box([x,84-h,0],w-12,5,47,"brass");
    rail(k,"机上のブロック",0,mt,.5,6,v=>[x,69-5.5*v,23]);
    k.mark("机の端の滑車",[344,80,10]);
    rail(k,"つり下げたおもり",1,mh,.5,5,pin,9);
  });

  solid("lesson:rope-over-edge",(k,{p:[share,L],s})=>{
    const length=62+12.3*L,drop=length*s.portion,remaining=length-drop;
    const edge=329,y=49,end=y+drop;
    k.view(20,13,[252,124,0],415);
    deck(k,217,54,0,216,112,"wood");
    for(const x of [123,310])for(const z of [-43,43])k.box([x,143,z],13,162,13,"slate");
    k.box([216,56,0],219,6,88,"steel");
    const start=edge-remaining;
    // Marks travel with the rope and turn the corner one at a time.
    const pt=d=>d<remaining?[start+d,y,0]:[edge,y+d-remaining,0];
    k.path([pt(0),pt(remaining),pt(length)],4,"brass");
    for(let i=0;i<=20;i++){
      const d=length*i/20;
      k.ball(pt(d),i%5?4.5:5.2,i%5?"wood":"blue");
    }
    k.rod([edge+27,y,0],[edge+27,end,0],1.6,"steel");
    for(const h of [y,end])k.box([edge+27,h,0],15,2,4,"dark");
    k.arrow([edge+58,82,0],[edge+58,82+100*s.portion,0],2.3,"hot");
    k.mark("机上のひもの端",pt(0));
    // The drop gauge retains the release point after the rope starts
    // sliding. Only the initial fraction, never x(t), is configurable.
    const still=abs(s.portion-share)<1e-7;
    const tab=v=>[still?edge:edge+27,y+length*v,0];
    k.rod([edge+27,y,0],[edge+27,y+length,0],.8,"slate");
    for(let j=1;j<=9;j++)k.box([edge+27,y+length*j*.1,0],8,1.6,3,"steel");
    k.box([edge+27,y+length*share,0],11,5,5,"hot");
    rail(k,still?"垂れたひもの端":"放す位置",0,share,.05,.85,tab);
  });

  solid("lesson:spring",(k,{p:[m,K,A],s})=>{
    const x=252+53*s.x,w=47+3*m;
    k.view(20,18,[236,133,0],466);
    runway(k,41,436,166);
    k.box([49,135,0],16,69,56,"slate");
    k.coil([58,149,0],[x-w/2,149,0],12,9+Math.round(6*(60-K)/55),1.4+K*.016,"copper");
    k.rod([x-w/2-3,149,0],[x-w/2+4,149,0],8,"steel");
    trolley(k,x,166,0,w,"mint",x-252);
    weight(k,[x,134-1.3*m,0],10+1.4*m,21+2.6*m);
    k.box([252,179,32],4,22,6,"ceramic");
    for(const d of sides)k.box([252+d*53*A,178,32],5,19,6,"brass");
    k.arrow([x,88,0],[x+s.fLen,88,0],2.6,"hot");
    k.arrow([x,64,0],[x+s.vLen,64,0],2.6,"mint");
    k.mark("ばねの固定台",[49,113,10]);
    if(abs(s.x-A)<1e-7)rail(k,"振動する台車",2,A,.5,2.5,v=>[252+53*v,149,19]);
    else rail(k,"右の出発点",2,A,.5,2.5,v=>[252+53*v,178,34]);
    k.mark("つり合い位置の目盛り",[252,177,35]);
  });

  solid("lesson:shm-energy",(k,{p:[A,stiff],s})=>{
    const x=236+67*s.x;
    k.view(16,20,[243,134,0],457);
    deck(k,238,203,0,413,173);
    runway(k,42,435,179,16);
    k.box([55,157,16],14,58,57,"dark");
    k.coil([62,161,16],[x-22,161,16],11,9,min(1.3+.033*stiff,(x-84)/22),"copper");
    trolley(k,x,179,16,44,"blue",x-236);
    k.box([x,146,16],34,23,33,"brass");
    // Two turning-point stops move equally about the equilibrium mark.
    // The three energy columns are measurements and remain read-only.
    k.box([236,196,48],277,4,6,"slate");
    for(const off of [-A,0,A])k.box([236+67*off,196,48],5,16,8,off?"hot":"ceramic");
    rail(k,"左の振幅止め",0,A,.5,2,v=>[236-67*v,196,52]);
    // Three parallel energy columns share a scale. The sum of the first
    // two always equals the third, independent of the cart's phase.
    const span=[1,2,4,8,12,24,48,84].find(v=>1.12*s.E<=v)||84;
    for(const [i,J] of [s.K,s.U,s.E].entries()){
      const a=174+i*63,y=164-123*J/span,c=["mint","hot","blue"][i];
      k.rod([a,203,-48],[a,165,-48],16,"slate");
      k.rod([a,164,-48],[a,33,-48],11,"glass");
      k.rod([a,164,-48],[a,y,-48],8,c);
      for(const b of [33,164])k.hoop([a,b,-48],11,1.8,"chrome",up);
      k.hoop([a,y,-48],10,1.9,c,up);
      k.mark(["運動エネルギー計","弾性エネルギー計","全エネルギー計"][i],[a,y,-36]);
    }
  });

  solid("lesson:resonance",(k,{p:[f,damping],s})=>{
    // The crank stroke and the cart use one length scale. Leave room
    // for both the spring and the dashpot at the largest resonance.
    const arm=8.15,theta=s.crank,x=258+s.x*(arm/26),ecc=arm*cos(theta),reach=arm*s.A;
    k.view(20,19,[245,139,0],481);
    runway(k,45,444,172);
    k.box([77,145,-9],61,56,41,"slate");
    wheel(k,77,145,14,24,theta,"brass");
    const joint=[77+ecc,145+arm*sin(theta),22],end=[116+ecc,145,22];
    k.rod(joint,end,2.7,"chrome");
    k.ball(joint,4,"red");
    k.box([end[0],145,10],8,29,29,"blue");
    k.coil([end[0]+3,147,0],[x-21,147,0],10,8,1.7,"copper");
    trolley(k,x,172,0,42,"hot",x-258);
    k.box([x,138,0],35,26,31,"steel");
    k.box([429,143,0],16,58,42,"slate");
    // Viscous dashpot on the far side. Its orifice setting follows gamma.
    k.rod([387,143,0],[421,143,0],12,"blue");
    k.rod([x+19,143,0],[394,143,0],4,"chrome");
    k.rod([403,127,0],[403,137,0],5,"brass");
    k.rod([403,125,0],[403,129,0],6+damping,"dark");
    k.box([258,182,32],4,24,5,"chalk");
    for(const d of sides)k.box([258+d*reach,182,32],4,21,5,"hot");
    k.stand(83,77,-19,163);
    const drive=dial(k,83,70,-3,27,(f-.2)/1.8);
    k.ball(drive((f-.2)/1.8),2.9,"red");
    rail(k,"駆動周波数",0,f,.2,2,v=>drive((v-.2)/1.8),36);
    k.mark("強制振動する台車",[x,138,16]);
    // Turning the valve through the horizontal arc closes the bypass.
    const valve=v=>{
      const q=PI*(.14+.72*(v-.5)/7.5);
      return [403-32*cos(q),123,32*sin(q)];
    };
    k.rod([403,123,0],valve(damping),3.3,"brass");
    k.ball(valve(damping),5.6,"hot");
    rail(k,"減衰調整弁",1,damping,.5,8,valve,30);
  });
})(window.ProbeLab.spatial);
