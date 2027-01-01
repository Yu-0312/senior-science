/* Electrical and modern physics · measurement instruments 2. */
(function(kit){
  "use strict";
  const {solid}=kit.spatial;
  const {PI,min,max,abs,sqrt,exp,sin,cos,floor,round,log,log2}=Math;
  const {tau,clip,radians,steps,mix,polar,ease,sample,pin,axis,cap,lug,wire,cartridge,sign,fixture,knife,rule,wheel,gauge,flash,field}=kit.measureEmTools;

  solid("measure-wire-resistivity",(k,q)=>{
    // A four-station spring clip carriage selects a complete wire sample.
    // Longitudinal and radial dimensions have separate magnifications.
    const {box,rod}=k;
    k.view(-15,13,[239,120,5],459);k.baseplate(239,217,426,143);
    fixture(k,169,119,-17,275,187,33);
    const length=[2,4,1,8],diam=[.2,.5,.3,.8];
    const at=(_,i)=>[58,63+i*37,21];
    rule(k,[82,46,2],[274,46,2],8,2,10);
    rod([58,48,13],[58,191,13],4,"chrome");
    for(let i=0;i<4;i++){
      const y=at(0,i)[1],end=82+24*length[i];
      rod([82,y,0],[end,y,0],diam[i]*14,"copper");
      for(const x of [82,end]){
        box([x,y,-9],14,28,12,"slate");
        // The grip on the front must reach the sample behind it.
        cap(k,x,y,5,5,14,"brass");
        box([x,y,12],6,30,5,i===q.i?"hot":"steel");
      }
    }
    const carriage=axis(k,q,"導線を選ぶクランプ",at);
    box(carriage,24,23,14,"brass");rod(carriage,[82,carriage[1],15],4,"steel");
    const end=82+24*length[q.i],y=carriage[1];
    box([373,130,-6],125,170,64,"slate");
    wire(k,[end,y,14],[329,126,31],"rubber",9,32);
    wire(k,[58,191,13],[329,195,31],"red",20,25);
    for(const v of [126,195])lug(k,329,v,26,v===126?"rubber":"red");
    gauge(k,373,87,31,113,q.show?sample(q)*ease(q.t):null,0,1200,pin(q),"red",12);
    // The inspection port shows the actual area ratio, not the diameter ratio.
    cap(k,386,166,27,39,11,"dark");
    const r=41*diam[q.i];
    cap(k,386,166,35,r,8,"copper");
    rod([386-r,166,40],[386+r,166,40],1.4,"ceramic");
    if(q.show&&q.reference)k.hoop([386,166,41],41*diam[q.reference.i],1.5,"uv");
    const jaw=[326,q.show?170:147,48];
    cap(k,326,158,30,13,14,"rubber");rod([326,158,38],jaw,4,"brass");k.ball(jaw,7,"red");
    k.mark("挟んで抵抗を測る",jaw,"read");
  });

  solid("measure-resistance-vs-temperature",(k,q)=>{
    // The sealed probe has the same housing for all three blind specimens.
    // A log meter spans the NTC range. Fine deflection about 1 kΩ is linear.
    const {box,rod}=k;
    k.view(16,15,[235,119,3],457);k.baseplate(239,218,426,159);
    box([161,208,-3],218,17,113,"slate");
    for(const x of [68,254])box([x,146,0],5,108,88,"glass");
    for(const z of [-43,43])box([161,146,z],186,108,4,"glass");
    box([161,159,-2],181,82,79,"haze");
    box([161,118,-2],181,2,79,"water");
    rod([86,186,3],[237,186,3],4,"ceramic");
    k.coil([86,186,3],[237,186,3],7,14,1.5,"copper");
    box([101,116,51],44,152,11,"slate");
    const temp=v=>177-1.52*v;
    rod([101,177,58],[101,54,58],5,"ceramic");
    k.ball([101,179,63],7,"red");
    rod([101,177,64],[101,temp(q.x),64],3.2,"laser");
    for(const v of q.xs)box([113,temp(v),59],10,1.6,3,"chalk");
    const stop=axis(k,q,"水槽の温度目盛",v=>[120,temp(v),69]);box(stop,16,8,8,"brass");
    const y=q.show?153:100;
    k.stand(239,43,-23,203);box([215,y-68,-12],58,9,42,"steel");
    rod([195,y-80,0],[195,y-8,0],7,"chrome");k.ball([195,y,0],11,"slate");
    box([195,y-65,1],24,22,24,"hot");k.mark("探針を浸す",[195,y-65,13],"read");
    box([358,135,-2],138,161,68,"slate");
    wire(k,[195,y-80,0],[314,65,31],"rubber",-35,14);
    gauge(k,358,104,34,128,q.show?log(sample(q)):null,-2,1.2,pin(q)!=null?log(pin(q)):null,"red",16);
    box([358,175,34],123,50,9,"rubber");
    rule(k,[304,174,41],[412,174,41],10);
    box([358,176,42],2,33,3,"chalk");
    if(q.show){
      const pos=v=>358+216*clip(v-1,-.25,.25);
      const v=sample(q);
      if(pin(q)!=null)box([pos(pin(q)),161,44],3,9,3,"uv");
      const p=358+(pos(v)-358)*ease(q.t);
      box([p,182,44],4,18,4,"glow");
      if(abs(v-1)>.25){
        const d=Math.sign(v-1);k.arrow([p-15*d,182,45],[p+6*d,182,45],2,"sun");
      }
    }
  });

  solid("measure-equipotential-mapping",(k,q)=>{
    // Equal grid pitches matter: one step up changes potential twice as
    // much as one step to the right. Each detent is a real contact on paper.
    const {box,rod}=k;
    k.view(-11,12,[238,122,3],456);k.baseplate(239,220,429,145);
    fixture(k,156,117,-12,228,202,37);
    const loc=[[1,1],[3,1],[2,3],[5,2],[1,2],[4,4]];
    const point=(u,v,z=1)=>[72+33*u,199-33*v,z],pt=i=>point(...loc[i],14);
    box([155,116,-5],183,181,9,"rubber");
    for(let j=0;j<=5;j++){
      rod(point(0,j),point(5,j),.9,j?"slate":"steel");
      rod(point(j,0),point(j,5),.9,j?"slate":"steel");
    }
    for(const [u,v]of loc){
      const [x,y]=point(u,v);
      cap(k,x,y,4,7,5,"brass");cap(k,x,y,7,3,2,"dark");
    }
    const pick=axis(k,q,"測定点",(_,i)=>pt(i));
    const [x,y]=pick,p=[x+18,y-24,46];
    rod([x,y,q.show?5:12],p,2.1,"chrome",4);rod(mix(p,pick,.66),p,6.5,"hot");
    box([360,130,-8],141,176,68,"slate");
    wire(k,p,[318,58,24],"red",-31,13);
    wire(k,point(0,0,5),[381,192,29],"rubber",17,16);
    gauge(k,360,102,28,134,sample(q),0,12,pin(q),"red",12);
    box([360,162,27],116,25,7,"rubber");
    rule(k,[306,164,34],[414,164,34],12,3,7);
    if(q.show){
      const a=[x,y,14],base=[306,168,37],end=[306+9*sample(q),168,37];
      rod(base,mix(base,end,ease(q.t)),2.5,"glow");
      if(q.reference){
        const b=pt(q.reference.i);
        k.hoop(b,10,1.8,"uv");box([306+9*pin(q),165,40],3,17,3,"uv");
        // Lines join observations only. At equal potential their direction
        // is an equipotential; otherwise show the two coordinate increments.
        if(pin(q)===sample(q))rod(b,a,2,"glow");
        else{
          const c=[x,b[1],14];rod(b,c,1.8,"uv");rod(c,a,1.8,"sun");
        }
      }
    }
    const lever=[323,q.show?202:184,49];
    cap(k,323,193,30,14,12,"rubber");rod([323,193,34],lever,4,"steel");k.ball(lever,7,"red");
    k.mark("探針を下ろす",lever,"read");
  });

  solid("measure-electric-potential",(k,q)=>{
    // The two fields are opposed vectors, the two potentials add. Each
    // arrow pair uses a common multiplier, independent of the voltage bars.
    const {box,rod}=k;
    k.view(13,15,[240,124,3],458);k.baseplate(241,219,425,148);
    const pos=x=>[66+x*29,113,17];
    box([240,163,1],392,102,55,"slate");
    rod([66,113,11],[414,113,11],3,"chrome");
    rule(k,[66,135,30],[414,135,30],12,3,11);
    for(const [x,r]of [[66,13],[414,21]]){
      rod([x,115,0],[x,71,0],5,"ceramic");k.ball([x,68,0],r,"red");
      sign(k,[x,68,r],1,12);
    }
    const [x]=axis(k,q,"探針台",pos);
    box([x,113,17],16,19,13,"brass");rod([x,116,8],[x,68,1],2.7,"chrome");
    k.ball([x,68,1],5,"hot");
    box([226,162,31],329,36,6,"rubber");
    box([226,194,32],328,23,7,"dark");
    rule(k,[72,195,38],[378,195,38],18,3,7);
    cap(k,410,168,30,13,9,"dark");cap(k,410,168,37,10,10,q.show?"glow":"red");
    k.mark("静電計を接続",[410,168,44],"read");
    if(!q.show)return;
    const f=1/q.x**2,g=4/(12-q.x)**2,s=90/(f+g);
    k.arrow([x,68,11],[x+s*f,68,11],2,"ray");
    k.arrow([x,68,11],[x-s*g,68,11],2,"uv");
    const left=900/q.x,right=3600/(12-q.x),p=72+.08*left,a=sample(q);
    const u=ease(q.t);
    rod([72,161,37],[72+.08*left*u,161,37],5,"ray");
    rod([p,161,37],[p+.08*right*u,161,37],5,"uv");
    box([72+.08*a,161,40],3.5,23,3,"glow");
    // Expanded 660–750 V interval. The pointer disappears outside the
    // range, rather than drawing a false value right at the end stop.
    const detail=(v,c,z)=>{
      if(v>=660&&v<=750)box([72+3.4*(v-660),197,z],4,13,3,c);
      else k.arrow([360,198,z],[381,198,z],2,c);
    };
    detail(a,"glow",41);
    if(pin(q)!=null){
      box([72+.08*pin(q),149,40],3.5,9,3,"uv");
      detail(pin(q),"uv",38);
    }
  });

  solid("measure-parallel-plate-capacitor",(k,q)=>{
    // The battery has already been disconnected. Changing the gap or the
    // insert never adds another charge. The upper jaw's inside face moves.
    const {box,rod}=k;
    k.view(18,14,[240,122,4],459);k.baseplate(239,220,429,155);
    const top=d=>164-18*d;
    box([164,195,0],224,46,102,"slate");rod([70,45,-17],[70,181,-17],5,"steel");
    rod([259,45,-17],[259,181,-17],5,"steel");
    for(const d of q.xs)box([70,top(d)-4,-9],18,2,4,"ceramic");
    const jaw=axis(k,q,"上側の極板",d=>[70,top(d)-4,24]);
    box(jaw,24,15,18,"brass");rod(jaw,[70,jaw[1],-18],4,"steel");
    const y=top(q.x);
    for(const [h,c,s] of [[y-4,"red",1],[168,"blue",-1]]){
      box([164,h,0],202,8,86,c);
      for(let j=0;j<6;j++)sign(k,[96+27*j,h,45],s,9);
    }
    const insert=v=>[95+34*(v-1),194,62];
    for(const v of q.zs){
      const p=insert(v);
      box([p[0],p[1],52],27,26,8,"rubber");
      for(let i=0;i<v;i++)box([p[0]+4*(i-(v-1)/2),194,58],2.1,16,3,"ceramic");
    }
    const tray=axis(k,q,"誘電体カセット",insert,"z");
    box(tray,29,24,8,"glass");box([tray[0],207,63],30,7,13,"hot");
    if(q.z>1){
      box([164,(164+y)/2,0],199,164-y,84,"haze");
      for(let j=0;j<q.z;j++)box([64+200*(j+.5)/q.z,(164+y)/2,40],3,163-y,3,"violet");
    }
    box([366,128,-8],135,177,68,"slate");
    wire(k,[254,y-4,14],[323,59,30],"red",-13,13);
    wire(k,[254,168,14],[323,159,30],"blue",11,13);
    for(const [j,v,maxV,c]of [[0,82,100,"hot"],[1,155,18,"blue"]]){
      gauge(k,368,v,30,113,q.show?sample(q,j)*ease(q.t):null,0,maxV,pin(q,j),c,j?9:10);
    }
    const lever=[408,201,q.show?34:43];
    cap(k,408,201,27,12,8,"rubber");cap(k,...lever,9,11,q.show?"glow":"red");
    k.mark("容量と電圧を読む",lever,"read");
    if(q.show){
      const c=sample(q),v=sample(q,1),u=311+1.36*c;
      box([346,201,29],80,19,6,"dark");
      // Fine window covers C=0..50 nF. More than 50 is off scale here.
      if(c<=50)box([u,201,35],3,15,4,"sun");
      else k.arrow([360,201,35],[382,201,35],2,"sun");
      box([311+18*1.36,201,35],2,12,2,"chalk");
      for(let i=0;i<4;i++)k.arrow([94+i*46,y+3,20],[94+i*46,161,20],.65+1.25*v/(3*q.x),"glow");
    }
  });

  solid("measure-triboelectric",(k,q)=>{
    // A single stroke on a preconditioned pair measures the difference.
    // Existing charge signs are shown above and below the transfer arrow.
    const {box,rod}=k;
    k.view(-16,13,[238,118,1],457);k.baseplate(240,219,430,150);
    box([156,183,-1],224,64,90,"slate");
    wheel(k,q,"摩擦回数の目盛",99,178,46,32,"x",-2.38,2.38);
    for(const x of [64,244])rod([x,60,-25],[x,156,-25],6,"chrome");
    box([154,62,-8],205,22,65,"wood");
    for(let i=0;i<21;i++){
      const x=57+i*9.6,y=106-4*sin(i*7);
      rod([x,72,8],[x+4,y,14],4.6,"brass",2.1);
      rod([x,72,-11],[x-2,y,-6],4,"wood",1.8);
    }
    const s=q.show?ease(q.t):0,x=121+45*s,y=q.show?122-7*sin(PI*s):134;
    box([x,y,7],204,21,57,"blue");rod([x+99,y,8],[x+129,y,8],10,"rubber");
    const grip=[x+125,y,8];
    rod([grip[0],y,8],[grip[0],y,35],7,"steel");k.ball([grip[0],y,37],10,"hot");
    k.mark("定規を一度こする",[grip[0],y,44],"read");
    box([371,137,-3],129,155,69,"slate");
    gauge(k,371,109,34,122,sample(q),0,.5,pin(q),"red",10);
    box([371,176,34],112,48,8,"rubber");
    rule(k,[321,174,40],[421,174,40],10);
    box([371,176,42],2,37,3,"sun");
    if(q.show){
      const total=12.8*(1-exp(-.0375*q.x)),n=round(10*total/12.8);
      for(let i=0;i<n;i++){
        sign(k,[74+16*i,61,27],1,10,"laser");sign(k,[x-82+16*i,y,37],-1,10,"ray");
      }
      k.arrow([205,87,35],[205,113,35],1+5*sample(q),"glow");
      const p=150+10*total;
      rod([150,181,49],[p,181,49],3.5,"ray");
      rod([p,181,49],[p+10*sample(q)*s,181,49],4.5,"sun");
      const fine=(v,h,c)=>{
        const d=clip(1000*(v-.2),-50,50);
        if(abs(d)<50)box([371+d,h,45],4,14,3,c);
        else k.arrow([371+.62*d,h,45],[371+d,h,45],2,c);
      };
      if(pin(q)!=null)fine(pin(q),161,"uv");
      fine(sample(q),183,"glow");
    }
  });

  solid("measure-current-field",(k,q)=>{
    // The wire points toward the observer. Its unknown current and the
    // background remain hidden. The ordinate shows the signed total field.
    const {box,rod}=k;
    k.view(13,13,[237,121,2],458);k.baseplate(242,220,435,162);
    box([175,119,-30],270,195,18,"slate");
    for(const r of [19,43,76])k.hoop([125,111,-17],r,1.2,"steel");
    rod([125,111,-69],[125,111,38],10,"copper");
    cap(k,125,111,40,12,8,"rubber");
    for(const u of [58,292])box([u,172,-2],12,90,25,"steel");
    rod([58,131,0],[292,131,0],4,"chrome");
    const p=r=>[125+16*r,170,12];
    rule(k,[125,153,0],[285,153,0],10,5,9);
    const [x]=axis(k,q,"磁場プローブ台",p);
    box([x,131,7],15,14,19,"brass");
    box([x,171,12],17,15,16,"hot");rod([x,131,12],[x,171,12],2.2,"chrome");rod([x,131,12],[x,111,12],3,"chrome");
    k.ball([x,111,12],6,"hot");
    box([374,133,-4],125,168,68,"slate");
    wire(k,[x,173,15],[338,162,34],"rubber",18,16);
    gauge(k,374,97,32,117,sample(q),-90,90,pin(q),"red",18);
    // A second readout plots the same observations against reciprocal
    // distance. Its slope can be found without knowing the intercept.
    box([373,168,31],108,64,8,"rubber");
    const point=(r,v)=>[328+90/r,175-.405*v,40];
    rod([328,141,37],[328,193,37],1,"steel");rod([328,175,37],[419,175,37],1,"steel");
    for(const r of q.xs)box([point(r,0)[0],175,38],1,6,1.5,"ceramic");
    if(q.show){
      const v=sample(q),b=point(q.x,v);
      k.arrow([x,111,18],[x,111-.85*v*ease(q.t),18],2.3,"glow");
      if(q.reference){
        const a=point(q.reference.x,pin(q));
        k.hoop(a,5,1.6,"uv");rod(a,b,1.4,"ray");
        const h=p(q.reference.x)[0];
        box([h,148,12],3,14,2,"uv");
      }
      k.ball(b,4,"sun");
    }
    const lock=[69,q.show?176:154,20];
    cap(k,69,166,2,15,8,"dark");rod([69,166,6],lock,4,"steel");k.ball(lock,8,"red");
    k.mark("磁場計を解除",lock,"read");
  });

  solid("measure-lorentz",(k,q)=>{
    // For +q entering to the right and B into the board, the path bends
    // upward. Every cartridge uses the same length scale and 1.5 μs clock.
    const {box,rod}=k;
    k.view(-10,12,[237,121,-2],458);k.baseplate(239,220,432,143);
    fixture(k,240,121,-16,414,189,48);
    const u=[4,1,2,4,3],e=[2,1,1,1,1],v=[80,100,120,45,90];
    const pick=(_,j)=>[69+25*j,87,18];
    for(let j=0;j<5;j++){
      const x=pick(0,j)[0];
      rod([x,103,0],[x,55,0],9,"steel");
      for(let n=0;n<u[j];n++)rod([x,99-8*n,0],[x,94-8*n,0],9.2,"copper");
      for(let n=0;n<e[j];n++)sign(k,[x,51-10*n,6],1,8,"laser");
      box([x,120-v[j]/20,1],6,v[j]/10,3,"ray");
    }
    const c=axis(k,q,"正イオン源を選ぶ",pick);
    k.hoop(c,12,2.5,"hot");rod([59,87,9],[179,87,9],2,"chrome");
    box([133,186,6],117,32,33,"slate");
    rod([173,186,6],[210,186,6],11,"chrome",6);
    cap(k,100,186,26,12,9,"rubber");cap(k,100,186,35,8,9,q.show?"glow":"hot");
    k.mark("イオンを発射",[100,186,42],"read");
    box([254,119,-6],115,163,10,"dark");
    for(const a of [232,262,292])for(const h of [54,92,130,168])field(k,a,h,1,-1,6,"steel");
    const X=214,Y=186;
    rod([X,41,3],[X,176,3],3,"brass");
    rule(k,[X-3,186,8],[X-3,42,8],24,4,8);
    const half=(r,i)=>PI*r/v[i];
    const hand=q.show?min(1.5*q.t,half(sample(q),q.i)):null;
    gauge(k,375,106,4,118,hand,0,1.5,pin(q)!=null?half(pin(q),q.reference.i):null,"red",15);
    if(!q.show)return;
    const p=(r,t,z)=>[X+2.4*r*sin(t),Y-2.4*r*(1-cos(t)),z];
    const r=sample(q),h=half(r,q.i),a=PI*hand/h,b=p(r,a,15);
    if(pin(q)!=null)k.path(steps(52,t=>p(pin(q),PI*t,10)),1.3,"uv");
    k.path(steps(50,t=>p(r,a*t,15)),2,"glow");
    const vel=v[q.i]*.27,force=v[q.i]*e[q.i]*.19;
    k.arrow(b,[b[0]+vel*cos(a),b[1]-vel*sin(a),15],1.8,"ray");
    k.arrow(b,[b[0]-force*sin(a),b[1]-force*cos(a),15],1.8,"sun");
    k.ball(b,6,"red");sign(k,[b[0],b[1],21],1,7);
    if(a>=PI-1e-8)box([X,p(r,PI,15)[1],18],21,4,3,"sun");
    box([375,171,-1],102,21,8,"rubber");
    rod([330,171,7],[330+60*hand,171,7],3.2,"glow");
    if(pin(q)!=null)box([330+60*half(pin(q),q.reference.i),171,11],3,18,4,"uv");
  });

  solid("measure-induction",(k,q)=>{
    // A ramp editor drives a 50-turn pickup. The vertical stop sets ΔΦ,
    // the horizontal stop sets Δt. A straight segment displays their ratio.
    const {box,rod}=k;
    k.view(14,14,[238,120,5],463);k.baseplate(240,220,433,146);
    fixture(k,151,122,-7,230,189,48);
    box([159,113,0],188,141,9,"rubber");
    const point=(v,t,z)=>[76+1.72*t,113-14*v,z];
    for(let i=-4;i<=4;i++)rod(point(i,0,6),point(i,100,6),i?.7:1.4,i?"slate":"steel");
    for(const t of q.zs)rod(point(-4,t,6),point(4,t,6),.7,"slate");
    rod([57,51,10],[57,176,10],3,"chrome");
    rod([71,196,10],[251,196,10],3,"chrome");
    const a=axis(k,q,"磁束変化量",v=>[57,113-14*v,18]);
    const b=axis(k,q,"変化の終了時刻",t=>[76+1.72*t,196,18],"z");
    box(a,15,12,14,"hot");box(b,12,12,14,"blue");
    const end=point(q.x,q.z,16);
    rod(a,end,1.4,"hot");rod(b,end,1.4,"blue");
    rod(point(0,0,12),end,2,"chalk");k.ball(end,4,"brass");
    box([355,164,-3],146,103,75,"slate");
    const coil=[348,76,4];
    for(const x of [312,385])box([x,97,-2],9,54,57,"ceramic");
    k.coil([302,76,4],[394,76,4],34,10,2.8,"copper");
    // At an integral number of turns around +x the terminal is at +y.
    // Feed both ends into visible posts clear of the moving pointer.
    for(const [x,c]of [[302,"red"],[394,"rubber"]]){
      wire(k,[x,110,4],lug(k,x,117,35,c,4),c,-9,5,2.4);
    }
    gauge(k,357,161,37,128,sample(q),-20,20,pin(q),"red",20);
    const latch=[297,198,q.show?45:54];
    cap(k,297,198,37,12,8,"rubber");cap(k,...latch,8,13,q.show?"glow":"red");
    k.mark("磁束変化を開始",latch,"read");
    if(q.show){
      if(q.reference)rod(point(0,0,14),point(q.reference.x,q.reference.z,14),1.8,"uv");
      const p=point(q.x*q.t,q.z*q.t,20);k.ball(p,4.2,"glow");
      // The horizontal arrow is the accumulated change, not the induced emf.
      if(q.x===0)k.hoop([coil[0],29,12],5,1.5,"glow");
      else k.arrow([coil[0]-13*q.x*q.t,29,12],[coil[0]+13*q.x*q.t,29,12],2.1,"glow");
    }
  });

  solid("measure-lenz",(k,q)=>{
    // A reversible shuttle sets pole and stroke in a single two-row gate.
    // The magnet travels the same distance and speed on all moving trials.
    const {box,rod}=k;
    k.view(-16,15,[239,119,5],457);k.baseplate(239,218,428,156);
    box([117,173,1],160,88,74,"slate");
    const pos=n=>[114+48*(1-(n-1)%3),151+(n>3?38:0),48];
    for(const n of q.xs){
      const [x,y,z]=pos(n),d=1-(n-1)%3;
      cap(k,x,y,41,15,7,"rubber");
      if(d)k.arrow([x-10*d,y,47],[x+10*d,y,47],1.6,n>3?"ray":"laser");
      else for(const dx of [-3,3])box([x+dx,y,47],3,12,2,n>3?"ray":"laser");
    }
    const h=axis(k,q,"磁極と動きの選択",pos);
    k.hoop(h,16,2.5,"hot");
    rod([44,118,0],[191,118,0],4,"chrome");
    const dir=1-q.i%3,N=q.x<=3,x=115+dir*24*(q.show?2*q.t-1:-1);
    box([x,116,0],39,17,41,"slate");rod([x,116,0],[x,87,0],5,"steel");
    for(const d of [-1,1]){
      const north=(d>0)===N,u=x+d*23;
      box([u,78,0],46,34,39,north?"red":"blue");
      // Engraved pole letters stay legible even without colour.
      const glyph=north?[[-7,10],[-7,-10],[7,10],[7,-10]]:
        [[7,-10],[-5,-10],[-7,-7],[-7,-2],[-4,0],[4,0],[7,2],[7,7],[5,10],[-7,10]];
      const pts=glyph.map(([a,b])=>[u+a,78+b,21]);
      for(let j=1;j<pts.length;j++)rod(pts[j-1],pts[j],1.65,"chalk");
    }
    box([x,78,0],3,35,40,"ceramic");
    if(dir)k.arrow([115-27*dir,43,10],[115+27*dir,43,10],2,"chalk");
    else for(const i of [-1,1])box([115+5*i,43,10],4,19,3,"chalk");
    box([254,172,0],97,89,72,"slate");
    for(const a of [219,288])box([a,102,0],8,69,47,"ceramic");
    k.coil([207,81,0],[300,81,0],33,8,3,"copper");
    wire(k,[207,114,0],[339,154,42],"red",2,38,2.6);
    k.path([[300,114,0],[303,139,36],[310,158,44],[323,168,46],
      [381,168,46],[395,163,43],[401,154,42]],2.5,"rubber");
    box([370,143,1],124,146,65,"slate");
    gauge(k,370,111,34,119,sample(q),-1.35,1.35,pin(q),"red",10);
    for(const a of [339,401])lug(k,a,154,34,a===339?"red":"rubber");
    // Signs label the ends of the deflection scale, not lead polarity.
    for(const d of [-1,1])sign(k,[370+37*d,128,41],d,10,"dark");
    const lever=[254,q.show?190:157,54];
    cap(k,254,172,36,18,7,"rubber");rod([254,172,40],lever,5,"chrome");
    k.ball(lever,9,"hot");k.mark("磁石の台を放す",lever,"read");
    if(q.show&&q.reference){
      const prior=pos(q.reference.x);k.hoop([prior[0],prior[1],45],12,1.6,"uv");
    }
  });

  solid("measure-ac-generator",(k,q)=>{
    // The two pole faces define B along +x. The coil turns about the
    // vertical axle, so its projected width and induced emf vanish together.
    const {box,rod}=k;
    k.view(15,15,[238,122,4],460);k.baseplate(240,221,430,154);
    box([151,186,-2],220,66,119,"slate");
    for(const s of [-1,1]){
      const x=148+s*62;
      box([x,102,-2],19,104,72,s<0?"red":"blue");
      box([x,152,-2],29,7,84,"steel");
    }
    rod([148,39,0],[148,157,0],4,"chrome");
    const a=q.show?tau*q.t:0;
    // Two turns in series, not two closed shorted loops. The lower
    // crossover clears the shaft. The second tail runs inside its sleeve.
    const turn=(s,y,d)=>[148+s*sin(a)+d*cos(a),y,s*cos(a)-d*sin(a)];
    k.path([turn(-8,142,0),turn(-3.5,142,0),turn(-3.5,135,0),turn(-14,135,-8),turn(-42,135,-8),
      turn(-42,66,-8),turn(42,66,-8),turn(42,127,-8),turn(28,127,-8),
      turn(14,127,8),turn(-42,133,8),turn(-42,66,8),turn(42,66,8),
      turn(42,136,8),turn(14,136,8),turn(3.5,136,0),turn(3.5,150,0),turn(8,150,0)],
      1.9+q.x/100,"copper");
    for(const d of [-1,1])k.ball(turn(42*d,66,8*d),4,"brass");
    k.arrow([97,46,0],[199,46,0],1.6,"ray");
    // A crank shaft drives the turntable through a right-angle gearbox.
    cap(k,150,185,62,24,12,"dark");
    const grip=polar(150,185,25,a-.85,78);
    rod([150,185,73],grip,4,"chrome");cap(k,...grip,7,23,"hot");
    k.mark("ハンドルを回す",grip,"read");
    box([65,101,37],22,113,16,"dark");
    const turns=n=>[65,148-1.35*(n-30),56];
    for(const n of q.xs)cap(k,...turns(n),3.4,7,"brass");
    const tap=axis(k,q,"巻数端子",turns);
    box(tap,17,9,12,"hot");wire(k,tap,lug(k,116,167,57,"red",4),"red",7,12);
    box([347,132,-17],165,170,77,"slate");
    // Two isolated slip rings on the shaft feed the AC output. The leads
    // terminate in matching sockets on the receiver and do not cross its grid.
    for(const y of [142,150]){
      rod([148,y-2.5,0],[148,y+2.5,0],8,"brass");
      box([158,y,0],6,5,8,"dark");
      const z=y===142?-10:10;
      rod([161,y,0],[168,y,z],1.45,"chrome");rod([168,y,z],[168,155,z],1.45,"chrome");
    }
    for(const [y,c]of [[169,"red"],[194,"rubber"]]){
      wire(k,lug(k,241,y,57,c),lug(k,270,y,22,c,4),c,7,32,2.6);
    }
    box([347,108,24],156,117,9,"rubber");
    for(let j=0;j<=4;j++)rod([275+36*j,56,30],[275+36*j,161,30],1,"slate");
    for(let j=-2;j<=2;j++)rod([275,108+23*j,30],[419,108+23*j,30],j?.8:1.25,j?"slate":"steel");
    const rev=n=>[281+(n-120)*.37,190,36];
    rod(rev(120),rev(480),3,"chrome");
    for(const n of q.zs)box([rev(n)[0],178,27],10,6,10,"brass");
    const p=axis(k,q,"回転数のレバー",rev,"z");
    box(p,12,16,10,"blue");rod(p,[p[0],175,28],2.6,"steel");
    if(q.show){
      const curve=(f,v,z,phase)=>steps(96,t=>[275+144*t,108-2*v*sin(PI*t*f-phase),z]);
      if(q.reference)k.path(curve(pin(q),pin(q,1),32,0),1.45,"uv");
      k.path(curve(sample(q),sample(q,1),35,a),1.8,"glow");
      const amp=sample(q,1);
      rod([421,108,37],[421,108-2*amp,37],2,"sun");
    }
  });

  solid("measure-transformer",(k,q)=>{
    // The two taps independently select groups of 50 turns. A fixed
    // secondary resistance makes the input current quadratic in N₂/N₁.
    const {box,rod}=k;
    k.view(-14,14,[240,122,5],463);k.baseplate(239,220,435,154);
    for(const y of [52,186])box([174,y,-3],193,26,42,"slate");
    for(const x of [94,254]){
      box([x,119,-3],33,144,42,"steel");
      box([x,209,0],58,19,68,"rubber");
    }
    for(const [x,key,label,n,c]of [[94,"x","一次巻線の端子",q.x,"copper"],[254,"z","二次巻線の端子",q.z,"brass"]]){
      const s=key==="x"?-1:1,count=s<0?8:6;
      const tap=u=>[x+s*40,171-.25*u,38];
      for(let i=0;i<count;i++){
        const y=171-i*12.5;
        k.path([[x-24,y,27],[x+24,y,27],[x+24,y-3,-30],[x-24,y-7,-30],[x-24,y-12.5,27]],3.4,i<n/50?c:"slate");
        rod([x+s*24,y-12.5,27],tap(50*(i+1)),1.6,c);
        if(s>0&&i===count-1)rod([x-24,y-12.5,27],[x+24,y-12.5,27],2,"brass");
        if(s>0||i%2)cap(k,...tap(50*(i+1)),4,7,"chrome");
      }
      const p=axis(k,q,label,tap,key);
      cap(k,...p,7,13,s<0?"red":"blue");
      if(s<0){
        wire(k,p,[97,194,34],"red",15,29);
        cap(k,114,194,33,18,8,"dark");k.hoop([114,194,38],16,1.8,"sun");
        k.path(steps(20,u=>[102+24*u,194-6*sin(tau*u),40]),1.8,"sun");
        rod([132,194,34],[152,194,29],2.5,"copper");
        k.path([[70,171,27],[78,208,41],[94,216,42],[163,216,40],[195,194,29]],2.4,"rubber");
      }else{
        wire(k,p,[335,68,8],"blue",-4,11);
        // Route the fixed return round the casing. The active tap alone
        // changes the turns and the entire 6 Ω load stays connected.
        k.path([[230,171,27],[268,203,37],[307,211,40],[425,211,40],
          [443,195,31],[443,81,18],[432,68,8],[422,68,8]],2.6,"rubber");
      }
    }
    box([378,143,-3],115,146,64,"slate");
    cartridge(k,[335,68,8],[422,68,8],"ceramic",10);
    const scale=v=>log2(v);
    gauge(k,378,123,32,109,q.show?scale(sample(q)):null,-5,5,pin(q)!=null?scale(pin(q)):null,"red",10);
    box([378,182,31],101,38,7,"rubber");
    box([174,116,8],91,99,12,"rubber");
    for(const y of [93,126])rod([134,y,17],[214,y,17],1,"slate");
    knife(k,"交流をつなぐ",[195,194,29],[152,194,29],q.show);
    if(q.show){
      const a=q.z/q.x,t=q.t*tau;
      // Separate shared-voltage scale traces. Purple ticks compare the
      // rms input current with the previous tap combination.
      k.path(steps(64,v=>[135+78*v,93-12*sin(3*PI*v-t),20]),1.7,"sun");
      k.path(steps(64,v=>[135+78*v,126-12*a*sin(3*PI*v-t),21]),1.7,"glow");
      const pos=v=>333+9*(scale(v)+5);
      rule(k,[333,182,37],[423,182,37],10,2,7);
      box([pos(sample(q)),187,40],4,18,3,"glow");
      if(pin(q)!=null)box([pos(pin(q)),174,40],4,10,3,"uv");
    }
  });

  solid("measure-mass-spec",(k,q)=>{
    // All specimens share the same source, selector and flight chamber.
    // The local film microscope expands the 5 cm band containing the hit.
    const {box,rod}=k;
    k.view(-12,12,[238,120,2],459);k.baseplate(242,220,433,143);
    fixture(k,239,121,-18,419,193,42);
    const X=250,Y=190;
    box([327,116,-11],187,164,9,"rubber");
    for(const x of [277,321,365,402])for(const y of [58,98,138,178])field(k,x,y,-1,-1,6,"slate");
    box([245,109,3],9,146,11,"dark");box([245,202,3],9,14,11,"dark");
    rule(k,[238,Y,10],[238,Y-148.5,10],18,2,10);
    for(const y of [170,210])box([139,y,1],132,5,38,y<Y?"red":"blue");
    for(const x of [99,139,179])field(k,x,Y,-2,-1,6,"ray");
    for(const [d,x]of [[1,119],[-1,159]])k.arrow([x,Y-14*d,10],[x,Y+14*d,10],1.4,d>0?"sun":"ray");
    const pos=e=>[79+4*(e-10),142,17];
    rod([72,142,12],[206,142,12],3.3,"chrome");
    for(const e of q.xs)cap(k,...pos(e),4,6,"brass");
    const tap=axis(k,q,"速度選別器の電場",pos);box(tap,13,13,12,"hot");rod(tap,[tap[0],170,10],2.2,"copper");
    box([53,Y,5],34,35,40,"slate");rod([57,Y,6],[76,Y,6],7,"chrome",4);
    cap(k,53,Y,27,11,9,"rubber");cap(k,53,Y,34,7,10,q.show?"glow":"red");
    k.mark("イオン束を通す",[53,Y,41],"read");
    box([131,80,0],157,88,9,"rubber");
    rule(k,[67,61,9],[197,61,9],10,2,12);
    rule(k,[63,106,9],[203,106,9],10,2,10);
    if(!q.show)return;
    const D=sample(q),r=1.65*D,hit=Y-2*r;
    const point=(a,z)=>[X+r*sin(a),Y-r*(1-cos(a)),z];
    const s=(X-74+PI*r)*q.t,h=clip((s-X+74)/r,0,PI);
    rod([74,Y,7],[min(X,74+s),Y,7],1.8,"glow");
    k.path(steps(64,u=>point(h*u,7)),1.8,"glow");
    k.ball(s<X-74?[74+s,Y,7]:point(h,7),4,"sun");
    if(pin(q)!=null){
      box([246,Y-3.3*pin(q),12],22,3,4,"uv");
      box([63+2.8*pin(q),107,12],3,13,3,"uv");
    }
    if(s>=X-74+PI*r-1e-6){
      box([246,hit,14],24,3.1,3,"sun");
      for(const y of [hit,Y])rod([X,y,11],[365,y,11],1.05,"steel");
      rod([363,hit,13],[363,Y,13],2.2,"sun");
      for(const y of [hit,Y])box([363,y,13],13,3,3,"sun");
      const start=5*floor(D/5);
      box([63+2.8*(start+2.5),107,9],14,13,3,"blue");
      box([63+2.8*D,106,15],3.3,15,3,"glow");
      box([67+26*(D-start),70,14],4,22,3,"sun");
      if(pin(q)!=null&&pin(q)>=start&&pin(q)<=start+5)box([67+26*(pin(q)-start),58,14],3,13,3,"uv");
    }
  });

  solid("measure-ampere-force",(k,q)=>{
    // Viewed from the front, clockwise current inclination and a rightward
    // field give a force out of the board. Only the transverse span counts.
    const {box,rod}=k;
    k.view(13,13,[238,122,3],457);k.baseplate(239,220,434,153);
    fixture(k,173,117,-16,262,198,42);
    for(const [x,c] of [[61,"red"],[283,"blue"]])box([x,119,-7],22,163,18,c);
    for(const y of [63,119,175])k.arrow([80,y,-2],[264,y,-2],1.6,"ray");
    const point=(d,r,z)=>[172+r*cos(radians(d)),119+r*sin(radians(d)),z];
    for(const a of q.xs)rod(point(a,83,2),point(a,92,2),1.3,"ceramic");
    k.hoop([172,119,2],84,1.5,"steel");
    const p=axis(k,q,"導線を回す",a=>point(a,76,19)),b=point(q.x,-76,19);
    rod(b,p,5.1,"copper");
    cap(k,172,119,22,9,12,"steel");cap(k,...p,8,13,"hot");cap(k,...b,7,13,"dark");
    k.arrow(point(q.x,-32,26),point(q.x,35,26),1.9,"chalk");
    box([372,139,-5],112,154,68,"slate");
    gauge(k,372,105,31,107,q.show?sample(q)*ease(q.t):null,0,.3,pin(q),"red",12);
    const l=[343,192,36];knife(k,"3 A を流す",[404,192,36],l,q.show);
    box([372,157,31],97,25,8,"dark");
    if(!q.show)return;
    k.ball(mix(b,p,q.t),4.5,"laser");
    const d=sample(q),v=abs(p[1]-b[1]);
    if(d>0){
      for(const r of [p,b])rod(r,[310,r[1],15],1,"steel");
      rod([310,b[1],15],[310,p[1],15],2.1,"glow");
      field(k,172,119,34,1,8+45*d,"glow");
    }
    rod([329,157,38],[329+v*86/152,157,38],3,"glow");
    if(pin(q)!=null){
      const z=q.reference.x;
      rod(point(z,-76,9),point(z,76,9),1.8,"uv");
      box([329+86*pin(q)/.3,157,40],3,16,3,"uv");
    }
  });

  solid("measure-motional-emf",(k,q)=>{
    // A reversing pole shoe supplies ±B. The launch yoke supplies ±v.
    // Positive voltage means the top of the rod becomes positively charged.
    const {box,rod}=k;
    k.view(14,15,[241,124,2],458);k.baseplate(238,221,430,161);
    fixture(k,159,119,-13,235,197,49);
    const v=u=>[159+24*u,192,24],x=159+(q.show?18*q.x*(2*q.t-1):0);
    for(const y of [60,102,144])for(const h of [85,134,183,232])field(k,h,y,-4,-Math.sign(q.z),5.5+4*abs(q.z),abs(q.z)===1?"ray":"steel");
    for(const y of [49,157])rod([60,y,4],[258,y,4],4,"chrome");
    for(const y of [49,157])box([x,y,8],24,13,21,"slate");
    rod([x,47,18],[x,159,18],6,"copper");
    rod(v(-4),v(4),3,"chrome");
    for(const n of q.xs)box([v(n)[0],180,21],2,12,3,"ceramic");
    const yoke=axis(k,q,"導体棒の速度",v);
    box(yoke,12,16,14,"hot");
    if(q.x)k.arrow([159,169,28],[159+22*q.x,169,28],1.9,"sun");
    box([361,130,-5],142,175,66,"slate");
    gauge(k,361,92,31,132,sample(q),-2,2,pin(q),"red",16);
    // A positive reading means the upper rail is at higher potential.
    // Both voltage leads are fixed to the rails, never to the moving bar.
    for(const [y,h,c]of [[49,61,"red"],[157,126,"rubber"]]){
      cap(k,258,y,6,5,8,"brass");
      wire(k,[258,y,8],lug(k,295,h,31,c,4),c,7,9,2.5);
    }
    const fieldTap=b=>[361+50*b,169,47];
    for(const b of q.zs){
      const [a,y]=fieldTap(b);
      cap(k,a,y,33,11,8,"rubber");field(k,a,y,38,-Math.sign(b),3+5*abs(b),abs(b)===1?"ray":"ceramic");
    }
    const pole=axis(k,q,"磁場の切替端子",fieldTap,"z");
    k.hoop(pole,12,2.4,"brass");
    box([361,196,33],119,11,8,"dark");
    const handle=[66,q.show?58:38,33];
    rod([66,46,8],handle,4,"brass");k.ball(handle,9,"hot");k.mark("導体棒を放す",handle,"read");
    if(q.show){
      const u=sample(q),s=Math.sign(u);
      if(s){
        for(const d of [1,-1]){
          const a=s*d,y=103-d*39;
          k.ball([x,y,28],9,a>0?"red":"blue");sign(k,[x,y,37],a,10);
        }
      }
      box([361+28*u,196,40],4,14,3,"glow");box([361,195,40],2,18,2,"chalk");
      if(pin(q)!=null)box([361+28*pin(q),190,41],3,9,2,"uv");
    }
  });

  solid("measure-rail-rods",(k,q)=>{
    // The parallel rails are separated by the very same unit used for
    // longitudinal distance. A slower front rod can still leave a 1 m gap.
    const {box,rod}=k;
    k.view(-10,14,[239,123,3],459);k.baseplate(241,220,433,146);
    fixture(k,239,122,-16,422,190,44);
    const start=56,L=32,front=start+3*L;
    const rear=q.show?start+2*L*q.x*q.t:start,lead=q.show?front+2*L*q.z*q.t:front;
    const mid=(rear+lead)/2;
    for(const [v,key,label,p,c] of [[q.x,"x","後方の駆動ギア",n=>[72+70*(n-1),55,18],"hot"],[q.z,"z","前方の駆動ギア",n=>[227+58*(n-1),184,18],"mint"]]){
      const list=key==="x"?q.xs:q.zs,y=p(v)[1],a=p(list[0])[0],b=p(list[list.length-1])[0];
      rod([a-12,y,3],[b+12,y,3],6,"steel");
      for(let i=0;i<list.length;i++){
        const x=p(list[i])[0];
        cap(k,x,y,10,10,10,"slate");cap(k,x,y,15,4,5,"brass");
      }
      const g=axis(k,q,label,p,key);k.hoop(g,12,2.4,c);
    }
    for(let h=0;h<11;h++)field(k,start+L*(h+.5),114,-6,-1,6,"ray");
    for(const y of [98,130])rod([45,y,4],[422,y,4],4,"chrome");
    rule(k,[start,157,5],[start+11*L,157,5],22,2,10);
    for(const [x,origin,c] of [[rear,start,"hot"],[lead,front,"mint"]]){
      if(q.show)box([origin,114,5],5,56,3,"steel");
      box([x,114,11],10,56,10,c);
      for(const y of [98,130])cap(k,x,y,17,4,7,"dark");
      rod([x,139,15],[x,156,15],1.5,c);
    }
    const release=[180,q.show?193:173,28];
    cap(k,180,183,6,14,9,"dark");rod([180,183,16],release,4,"chrome");k.ball(release,8,"red");
    k.mark("二本を同時に放す",release,"read");
    box([353,56,0],142,29,8,"rubber");
    rule(k,[291,53,7],[414,53,7],15,5,7);
    box([291+.6*82,57,9],2,19,3,"sun");
    if(!q.show)return;
    rod([rear,80,13],[lead,80,13],2,"chalk");
    for(const x of [rear,lead])box([x,80,13],3,10,3,"chalk");
    const current=sample(q,1),d=Math.sign(q.z-q.x),u=d*min(27,(lead-rear)*.3);
    if(current){
      k.arrow([mid+u,98,18],[mid-u,98,18],1.9,"glow");
      k.arrow([mid-u,130,18],[mid+u,130,18],1.9,"glow");
    }
    box([mid,114,-10],lead-rear,28,3,"haze");
    box([291+82*current,61,12],4,12,3,"glow");
    if(q.reference){
      const {x,z}=q.reference;
      rod([start+2*L*x,72,9],[front+2*L*z,72,9],1.6,"uv");
      box([291+82*pin(q,1),49,12],3,10,3,"uv");
    }
  });

  solid("measure-coil-torque",(k,q)=>{
    // The calibrated pointer marks the chosen surface normal. Dot and cross
    // denote the loop sides carrying current out of and into the front plane.
    // With that wiring, clockwise drive opposes the wound return spring.
    const {box,rod}=k;
    k.view(-13,13,[238,121,3],456);k.baseplate(242,220,432,155);
    fixture(k,162,120,-22,225,195,47);
    const point=(d,r,z)=>[161+r*cos(radians(d)),117+r*sin(radians(d)),z];
    for(const y of [70,117,164])k.arrow([68,y,-13],[255,y,-13],1.6,"ray");
    const a=q.x;
    k.path(steps(48,u=>point(140*u,85,-3)),1.5,"chrome");
    for(const d of q.xs)rod(point(d,82,-3),point(d,92,-3),1.25,"ceramic");
    for(const d of [-1,1]){
      const y=a+90*d,b=point(y,58,-7),p=point(y,58,40);
      rod(b,p,6.8,"copper");
      field(k,...p,d,7.5,"sun");
    }
    for(const z of [-7,18])rod(point(a-90,58,z),point(a+90,58,z),3,"copper");
    k.path(steps(116,u=>point(u*(1080+a),7+23*u,26)),1.9,"violet");
    cap(k,161,117,29,8,13,"brass");
    const handle=axis(k,q,"コイルの法線",d=>point(d,77,34));
    k.arrow([161,117,34],handle,2.5,"glow");k.hoop(handle,8,2,"hot");
    box([359,128,-4],145,179,70,"slate");
    gauge(k,359,92,33,133,sample(q),-.2,.2,pin(q),"red",16);
    box([359,156,33],130,48,8,"rubber");
    rule(k,[304,154,39],[414,154,39],11,2,6);
    const lock=[320,q.show?199:185,52];
    cap(k,320,191,35,13,12,"dark");rod([320,191,37],lock,4,"chrome");k.ball(lock,8,"red");
    k.mark("固定して測る",lock,"read");
    if(q.show){
      const f=.3*sin(radians(a)),g=.1*radians(a);
      rod([304,144,42],[304+364*f,144,42],3,"ray");
      rod([304,158,42],[304+364*g,158,42],3,"uv");
      rod([304+364*g,171,42],[304+364*f,171,42],2.5,"glow");
      const scale=v=>347+70*clip((v-.15)/.01);
      box([382,195,34],80,18,8,"dark");
      if(sample(q)>=.15)box([scale(sample(q)),195,42],4,14,3,"glow");
      else k.arrow([365,195,42],[345,195,42],1.7,"glow");
      if(pin(q)>=.15)box([scale(pin(q)),187,41],3,9,3,"uv");
      k.ball([304+364*(g+(f-g)*ease(q.t)),171,45],3.2,"sun");
    }
  });

  solid("measure-hall-effect",(k,q)=>{
    // Neither carrier signs nor specimen type are shown. At reversed,
    // equal fields the midpoint of the two observations estimates the offset.
    const {box,rod}=k;
    k.view(14,14,[238,120,4],456);k.baseplate(239,220,431,158);
    fixture(k,167,120,-16,244,184,43);
    box([162,103,0],186,72,14,"dark");
    rod([56,103,8],[277,103,8],2.5,"copper");
    for(const x of [61,276])cap(k,x,103,12,7,10,"brass");
    k.arrow([70,103,13],[112,103,13],2,"sun");
    const p=b=>[162+93*b,180,21];
    rod(p(-1),p(1),8,"slate");
    k.coil(p(-1),p(1),10,23,1.8,"copper");
    for(const b of q.xs){
      const [x]=p(b);box([x,159,10],2,10,3,b===0?"chalk":"steel");
    }
    const x=axis(k,q,"磁場の反転接点",b=>[p(b)[0],180,39]);
    box(x,14,22,10,"brass");box([x[0],165,29],4,11,7,"hot");
    for(const [y,c]of [[68,"red"],[138,"blue"]])cap(k,167,y,9,5,7,c);
    if(q.x)for(const u of [100,140,187,232])for(const y of [83,123])field(k,u,y,12,Math.sign(q.x),4+4*abs(q.x),"ray");
    box([364,126,-2],138,179,62,"slate");
    wire(k,[167,68,12],[315,66,30],"red",-33,13);
    wire(k,[167,138,12],[315,130,30],"blue",19,16);
    gauge(k,366,94,34,123,sample(q),-6,6,pin(q),"red",12);
    const y=164;
    box([366,y,33],121,42,7,"rubber");
    const pos=u=>366+9*u;
    rule(k,[312,y+3,39],[420,y+3,39],12,3,7);box([366,y,39],2,30,2,"chalk");
    knife(k,"定電流を流す",[418,202,35],[364,202,35],q.show);
    if(!q.show)return;
    k.ball([70+197*q.t,103,16],3.5,"sun");
    const a=pos(sample(q));
    box([a,y+10,43],4,14,3,"glow");
    if(q.reference){
      const b=pos(pin(q));
      box([b,y-8,42],3,14,3,"uv");
      if(q.x!==0&&q.x===-q.reference.x){
        rod([a,y,42],[b,y,42],1.7,"sun");
        k.ball([(a+b)/2,y,45],4,"sun");
      }
    }
  });

  solid("measure-current-balance",(k,q)=>{
    // At breakaway, only the magnet assembly lifts. The wire and its
    // supports stay fixed. The scale can push up but cannot pull down.
    const {box,rod}=k;
    k.view(-15,14,[238,120,1],456);k.baseplate(241,219,433,158);
    box([168,184,-2],237,68,92,"slate");
    box([168,143,1],183,11,81,"steel");
    const W=.03*9.8,F=.09*q.x,lift=q.show?max(0,F-W)*ease(q.t)*155:0;
    const y=111-lift;
    box([168,y,-14],134,53,51,"dark");
    box([168,y-24,-23],135,47,22,"red");
    for(const x of [119,151,183,215])field(k,x,y-3,15,1,7,"ray");
    for(const x of [59,274]){
      rod([x,152,14],[x,73,14],6,"ceramic");box([x,75,14],18,18,26,"slate");
    }
    rod([59,75,15],[274,75,15],4.4,"copper");
    if(q.x>0)k.arrow([92,53,17],[92+33*q.x,53,17],2,"chalk");
    const at=v=>[62+(v<=2?18*v:v<3?36+40*(v-2):v<=3.5?76+207*(v-3):179.5+52*(v-3.5)),187,55];
    rod(at(0),at(4),3,"chrome");
    for(const v of q.xs)box([at(v)[0],173,48],2,11,3,"ceramic");
    const p=axis(k,q,"電流調整接点",at);box(p,11,18,12,"hot");
    box([362,137,-4],134,160,69,"slate");
    gauge(k,362,105,34,122,q.show?sample(q):null,0,.3,pin(q),"red",15);
    box([367,161,34],105,26,8,"rubber");
    rule(k,[322,161,40],[412,161,40],9,3,7);
    const release=[333,q.show?201:183,53];
    cap(k,333,192,34,14,10,"dark");rod([333,192,37],release,4,"steel");
    k.ball(release,8,"red");k.mark("通電して量る",release,"read");
    if(!q.show)return;
    const support=sample(q);
    k.arrow([137,75,29],[137,75+152*F,29],2.3,"laser");
    k.arrow([178,y+11,23],[178,y+11-152*F,23],2.3,"glow");
    k.arrow([206,y-17,27],[206,y-17+152*W,27],2.3,"sun");
    if(support>0)k.arrow([226,137,28],[226,137-152*support,28],1.9,"ray");
    const scale=u=>322+2000*min(.045,u);
    if(support>.045)k.arrow([393,164,42],[414,164,42],1.7,"glow");
    else box([scale(support),164,43],4,14,4,"glow");
    if(pin(q)!=null&&pin(q)<=.045)box([scale(pin(q)),155,44],3,9,3,"uv");
    flash(k,393,192,35,10,support===0,"sun");
  });

  solid("measure-eddy-current",(k,q)=>{
    // Choose one calibrated conducting plate under a magnetic cart. The
    // brake force changes continuously with velocity. The meter samples only
    // at 250 ms, so a high initial power never clips a held reading.
    const {box,rod}=k;
    k.view(17,14,[241,120,2],459);k.baseplate(239,220,434,151);
    box([173,167,-3],255,99,93,"slate");
    const A=.25*q.x/.45,t=q.show?q.t:0,v=4*exp(-A*t);
    const x=85+174*(1-exp(-A*t))/A;
    box([172,123,0],259,16,72,"copper");
    for(const z of [-27,27])rod([48,111,z],[298,111,z],3,"chrome");
    box([x,95,0],65,18,58,"dark");
    for(const d of [-1,1]){
      box([x+16*d,79,0],32,22,53,d>0?"red":"blue");
      for(const z of [-28,28])cap(k,x+21*d,104,z,6,9,"steel");
    }
    const slot=(_,i)=>[68+23.5*i,181,56];
    for(let i=0;i<q.xs.length;i++){
      const [u]=slot(0,i);
      box([u,171,46],18,47,6,"rubber");
      box([u,170,51],4+1.3*i,35,6,"copper");
    }
    const plate=axis(k,q,"制動板のカセット",slot);
    box(plate,22,39,8,"glass");box([plate[0],197,58],22,9,10,"brass");
    rod([49,72,37],[49,107,37],4,"steel");
    const latch=[q.show?38:65,72,44];rod([49,72,37],latch,4,"brass");k.ball(latch,8,"hot");
    k.mark("磁石の台車を放す",latch,"read");
    box([369,134,-2],124,164,68,"slate");
    gauge(k,369,99,34,116,q.show&&t>=1?sample(q):null,0,6,pin(q),"red",12);
    box([370,165,33],106,46,8,"rubber");
    rule(k,[324,156,39],[416,156,39],10);
    rod([328,178,40],[412,178,40],2,"steel");
    if(!q.show)return;
    k.arrow([x,54,6],[x+21*v,54,6],2.1,"glow");
    k.arrow([x,40,6],[x-6.5*q.x*v,40,6],2.1,"laser");
    for(const d of [-1,1]){
      const X=x+15*d;
      k.hoop([X,123,38],7,1.2,"sun");
      k.arrow([X-6*d,116,38],[X+6*d,116,38],1.3,"sun");
    }
    box([328+84*t,178,43],4,11,3,"ray");
    const fine=w=>324+920*(w-5.2);
    if(pin(q)>=5.2)box([fine(pin(q)),149,43],3,10,3,"uv");
    if(t>=1){
      if(sample(q)>=5.2)box([fine(sample(q)),158,43],4,13,3,"sun");
      else k.arrow([344,158,43],[324,158,43],1.8,"sun");
    }
  });

  solid("measure-em-polarization",(k,q)=>{
    // A detent cam expands the 65–75° band. On the same spindle the
    // receiving dipole always uses the true physical angle, not the cam
    // scale. Adjacent degrees therefore remain separate touch targets.
    const {box,rod}=k;
    k.view(10,12,[240,122,4],457);k.baseplate(241,222,433,158);
    fixture(k,263,119,-23,345,194,36);
    box([99,157,0],117,119,55,"slate");
    const cam=d=>radians(-117+(d<=65?1.35*d:d<=75?87.75+11*(d-65):197.75+2.6*(d-75)));
    wheel(k,q,"受信角の微調整",99,153,31,45,"x",-2,2,"hot",cam);
    cap(k,99,74,2,26,22,"steel");cap(k,99,74,17,20,15,"dark");
    for(let i=-1;i<=1;i++)box([99+9*i,74,26],3,29,5,"brass");
    const start=[99,74,34];k.mark("偏波を送る",start,"read");
    const X=244,Y=116,p=(d,r,z)=>polar(X,Y,r,radians(d),z),h=q.x;
    k.hoop([X,Y,-8],81,2,"steel");
    for(let d=0;d<=90;d+=10)rod(p(d,75,-7),p(d,82,-7),1.4,"ceramic");
    const mag=h===90?0:cos(radians(h));
    // A hairline on the front glass stays visible when the copper
    // dipole itself is vertical. The projection sweeps just above it.
    rod(p(0,-76,14),p(0,76,14),1.2,"ray");
    k.arrow([199,139,-7],[199,91,-7],1.5,"ray");
    for(const s of [-1,1])rod(p(h,6*s,7),p(h,68*s,7),4.8,"copper");
    cap(k,X,Y,8,8,11,"brass");
    box([377,120,-9],89,174,8,"rubber");
    box([377,104,0],50,122,7,"dark");
    rule(k,[412,164,2],[412,44,2],10,5,8);
    box([378,152,5],66,2,2,"sun");
    if(q.show){
      const v=sample(q);
      k.arrow([X,Y,18],p(h,68*mag,18),1.9,"glow");
      rod(p(0,68,17),p(h,68*mag,17),1.4,"chalk");
      k.ball(p(h,68*mag,18),3.2,"glow");
      // This is the incident field. The projection uses peak amplitude;
      // power remains a steady time average throughout the playback.
      k.path(steps(48,u=>[132+56*u,73-16*sin(tau*(2*u-q.t)),26]),1.8,"ray");
      box([377,164-.6*v,4],32,1.2*v,4,"glow");
      const at=u=>345+3.2*clip(u,0,20);
      rule(k,[345,192,6],[409,192,6],10);
      box([377,191,8],2,17,3,"sun");
      if(v<=20)box([at(v),194,10],4,11,3,"glow");
      else k.arrow([390,195,9],[411,195,9],1.8,"glow");
      if(q.reference){
        const d=q.reference.x;
        rod(p(d,-68,2),p(d,68,2),1.6,"uv");
        box([377,164-1.2*pin(q),8],47,3,3,"uv");
        if(pin(q)<=20)box([at(pin(q)),185,11],3,8,3,"uv");
      }
    }
  });

  solid("measure-antenna-resonance",(k,q)=>{
    // A quarter-wave rod normal to a conducting plane. Separate grips
    // prevent a retracted extension from hiding the base-length control.
    const {box,rod}=k;
    k.view(-14,14,[240,120,0],458);k.baseplate(240,218,431,163);
    box([55,119,-1],12,191,133,"steel");
    for(let j=0;j<6;j++)rod([44,48+28*j,-47],[53,38+28*j,-27],2.5,"slate");
    box([203,187,-7],286,57,60,"slate");
    const start=69,at=d=>start+3.13*d;
    const arm=at(q.x),end=at(q.x+q.z),y=119;
    rod([60,y,0],[start,y,0],12,"ceramic");
    rod([start,y,0],[arm,y,0],8,"steel");
    rod([arm,y,0],[end,y,0],4.5,"brass");
    rod([arm-5,y,0],[arm,y,0],11,"chrome");
    const root=axis(k,q,"基部ロッド",d=>[at(d),173,34]);
    rod([arm,y,0],root,3.3,"steel");
    box(root,19,13,12,"hot");
    rule(k,[start,200,27],[at(80),200,27],16,2,10);
    const grip=axis(k,q,"先端を伸ばす",d=>[at(q.x+d),y,15],"z");
    k.ball(grip,7,"hot");rod(grip,[end,y,0],3,"brass");
    box([arm+46.95,146,8],99,14,6,"slate");
    for(let i=0;i<7;i++)box([at(q.x+5*i),143,13],1.5,9,3,"ceramic");
    box([381,132,-5],93,162,56,"slate");
    box([381,106,26],82,91,6,"rubber");
    const feed=[384,186,q.show?30:43];
    cap(k,384,186,23,14,10,"rubber");cap(k,...feed,10,16,q.show?"glow":"red");
    k.mark("根元に給電",feed,"read");
    wire(k,[384,186,feed[2]],[65,127,6],"rubber",53,21);
    if(!q.show)return;
    const current=(L,z,c)=>k.path(steps(48,t=>[at(L*t),109-63*cos(.5*PI*t),z]),2,c);
    if(q.reference)current(q.reference.x+q.reference.z,-5,"uv");
    current(q.x+q.z,2,"glow");
    const f=sample(q);
    k.path(steps(72,u=>[344+74*u,105-29*sin(tau*(f/180*u-q.t)),33]),1.7,"ray");
    box([end,194,30],3,17,3,"glow");
    if(q.reference)box([at(q.reference.x+q.reference.z),189,32],3,10,3,"uv");
  });

  solid("measure-compass-field",(k,q)=>{
    // The compass lies flat on the table. North is away from the viewer
    // (−z), east is right (+x). All three arrows use one scale in that plane.
    const {box,rod}=k;
    k.view(0,71,[237,132,0],463);k.baseplate(240,152,425,226);
    const E=[15,10,20,30,10],N=[0,-25,30,0,-35];
    box([138,144,0],183,16,193,"slate");
    box([138,135,-21],169,6,141,"rubber");
    for(let j=0;j<16;j++)rod([63+10*j,131,-84],[63+10*j,131,46],.65,"slate");
    for(let j=0;j<14;j++)rod([63,131,-84+10*j],[213,131,-84+10*j],.65,"slate");
    const contact=(_,i)=>[74+31*i,116,80];
    for(let j=0;j<5;j++){
      const [x]=contact(null,j);
      box([x,129,78],25,13,27,"dark");
      box([x,121,78],16,2,2,"steel");
      box([x+.27*E[j],120,78],.54*E[j],3,3,"hot");
      if(N[j])box([x,119,78-.17*N[j]],3,3,.34*abs(N[j]),"ray");
    }
    const p=axis(k,q,"東・北成分カード",contact);
    box(p,27,4,29,"glass");box([p[0],115,94],25,8,6,"brass");
    rod([339,151,0],[339,130,0],87,"slate");rod([339,130,0],[339,125,0],80,"dark");
    k.hoop([339,124,0],81,2,"chrome",[0,1,0]);
    const at=(a,r,y)=>[339+r*sin(radians(a)),y,-r*cos(radians(a))];
    for(let a=0;a<360;a+=10)rod(at(a,a%30?71:65,123),at(a,78,123),a%30?.85:1.5,a?"ceramic":"laser");
    k.arrow(at(0,44,122),at(0,65,122),2,"chalk");
    cap(k,245,139,63,8,18,"dark");
    const lock=[245,q.show?133:116,63];
    rod([245,151,63],lock,8,"brass");k.ball(lock,11,q.show?"glow":"red",6,11);
    k.mark("磁針のロックを外す",lock,"read");
    if(!q.show){
      rod([339,121,0],[339,114,0],9,"brass");
      return;
    }
    const a=sample(q)*ease(q.t),o=[95,128,37],u=[95,128,-23],b=[95+2*E[q.i],128,-23-2*N[q.i]];
    k.arrow(o,u,2.1,"ray");k.arrow(u,b,2.1,"sun");
    k.arrow([o[0],124,o[2]],[b[0],124,b[2]],2.3,"glow");
    if(q.reference)rod(at(pin(q),0,121),at(pin(q),62,121),1.7,"uv");
    for(const [s,c]of [[1,"red"],[-1,"blue"]])rod(at(a,0,116),at(a,61*s,116),8,c,.7);
    rod([339,118,0],[339,108,0],6,"brass");
    k.hoop([339,109,0],81,1.2,"glass",[0,1,0]);
  });

  solid("measure-electromagnet",(k,q)=>{
    // The crane is compared by ampere-turns and copper loss. Neither a
    // lifting force nor a temperature is inferred without the missing data.
    const {box,rod}=k;
    k.view(17,15,[241,122,3],463);k.baseplate(242,221,434,150);
    for(const x of [58,290])k.stand(x,30,-43,217);
    rod([58,30,-43],[290,30,-43],5,"slate");
    rod([178,30,-43],[178,30,1],6,"steel");
    box([178,62,-19],22,70,22,"slate");
    k.hoop([178,34,-15],20,4,"steel");
    box([178,96,1],218,34,45,"steel");
    for(const x of [85,271])box([x,124,1],34,78,45,"steel");
    box([178,197,0],239,19,68,"dark");
    for(const x of [87,266])box([x,213,-1],49,13,83,"rubber");
    for(let j=0;j<6;j++){
      const x=106+24*j;
      k.coil([x,96,1],[x+24,96,1],28,3,2.5,j*50<q.x?"copper":"slate");
      // The first and last copper points lie under the core. A
      // quarter-ring contact joins each winding boundary to its tap.
      k.path(steps(10,u=>[x+24,96+28*cos(u*PI/2),1+28*sin(u*PI/2)]),1.5,"brass");
      rod([x+24,96,29],[x+24,62,27],1.8,"brass");
      cap(k,x+24,62,28,4.1,11,"brass");
    }
    const tap=axis(k,q,"電磁石の巻数端子",u=>[106+.48*u,62,39]);
    box(tap,14,14,12,"hot");
    box([366,125,-7],131,180,66,"slate");
    wire(k,tap,lug(k,321,48,27,"red"),"red",-19,16);
    wire(k,[106,124,1],lug(k,317,153,27,"rubber"),"rubber",5,25);
    const lever=v=>[323+85*sqrt((v-.5)/3.5),180,42];
    rod(lever(.5),lever(4),3.5,"chrome");
    for(const v of q.zs)box([lever(v)[0],168,33],2,11,3,"ceramic");
    const h=axis(k,q,"励磁電流レバー",lever,"z");
    box(h,11,18,13,"blue");
    box([366,100,32],111,86,9,"rubber");
    const positions=[v=>318+v*.08,v=>318+96*log(1+v)/log(49)];
    for(const [j,h,limit,c]of [[0,79,300,"glow"],[1,121,4,"sun"]]){
      const p=positions[j];
      const labels=j?[0,1,2,4,8,16,32,48]:[0,150,300,450,600,750,900,1050,1200];
      for(const v of labels)box([p(v),h+12,39],1.6,7,2,"steel");
      box([p(limit),h,41],2,24,2,"chalk");
      if(!q.show)continue;
      const width=p(sample(q,j))-318;
      box([318+width/2,h,38],width,13,3,c);
      if(pin(q,j)!=null)box([p(pin(q,j)),h-9,44],3,11,3,"uv");
    }
    const handle=[184,q.show?199:182,48];
    cap(k,184,194,36,13,10,"slate");rod([184,194,39],handle,4,"chrome");
    k.ball(handle,9,"red");k.mark("電磁石に通電",handle,"read");
    if(q.show){
      const n=1+round(6*sample(q)/1200);
      for(const x of [85,271])for(let j=0;j<n;j++){
        const u=x+4*(j-(n-1)/2);
        rod([u,164,8],[u,164+22*ease(q.t),8],1,"glow");
      }
    }
  });
})(window.ProbeLab);
