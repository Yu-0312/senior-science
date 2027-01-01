/* Electrical and modern physics · measurement instruments 3. */
(function(kit){
  "use strict";
  const {solid}=kit.spatial;
  const {PI,min,max,abs,hypot,sqrt,exp,sin,cos,ceil,floor,round,log10}=Math;
  const {tau,clip,radians,steps,polar,ease,sample,pin,axis,cap,lug,wire,sign,fixture,knife,rule,wheel,gauge,flash,field}=kit.measureEmTools;

  solid("measure-dc-motor",(k,q)=>{
    // Calibrated slugs apply 0.025 N·m each at the same radius.
    // The animated rise equals drum radius times angular displacement.
    // A 10 ms window keeps the load on screen at the free-running speed.
    const {box,rod}=k;
    k.view(15,13,[239,121,2],457);k.baseplate(241,222,432,153);
    box([85,130,-2],83,174,64,"slate");
    box([85,130,34],64,165,7,"rubber");
    const n=round(40*q.x),at=v=>[70,57+480*v,50];
    for(let j=0;j<12;j++)box([91,63+12*j,40],37,9,7,j<n?"brass":"steel");
    const grip=axis(k,q,"おもりの選択",at);
    box(grip,18,14,12,"hot");rod(grip,[110,grip[1],47],2.2,"brass");
    box([193,153,-24],50,129,35,"steel");
    cap(k,193,85,-4,49,62,"dark");cap(k,193,85,26,41,8,"steel");
    const w=max(0,(6-20*q.x)/.05),a=q.show?-.01*w*q.t:0;
    cap(k,193,85,42,29,21,"slate");
    for(let j=0;j<4;j++)rod([193,85,54],polar(193,85,26,a+PI*j/2,54),3,j?"chrome":"hot");
    cap(k,193,85,56,6,8,"brass");
    const y=136+29*a;
    rod([222,85,43],[222,y,43],1.65,"brass");
    k.hoop([222,y,43],6,1.7,"brass");
    for(let j=0;j<n;j++)box([222,y+9+5*j,43],38,4,24,j%2?"copper":"brass");
    box([352,129,-5],155,174,62,"slate");
    gauge(k,353,92,31,139,sample(q),0,10,pin(q));
    box([377,173,33],83,68,8,"rubber");
    const arm=[300,q.show?194:158,52];
    cap(k,300,176,34,18,10,"rubber");rod([300,176,39],arm,5,"chrome");
    k.ball(arm,9,"red");k.mark("巻き上げを開始",arm,"read");
    if(!q.show)return;
    const h=w/2,u=240*q.x;
    box([340+u/2,204-h/2,41],u,h,3,"glow");
    rod([340,204,40],[340+u,204,40],2.3,"sun");rod([340,204,40],[340,204-h,40],2.3,"ray");
    if(q.reference){
      const a=q.reference.x*240,b=max(0,60-200*q.reference.x);
      k.path([[340,204-b,44],[340+a,204-b,44],[340+a,204,44]],1.7,"uv");
    }
  });

  solid("measure-tangent-galvanometer",(k,q)=>{
    // A vertical coil in a north–south plane has its axis east–west.
    // The horizontal compass sits at its centre. The vector board uses
    // the same scale for the earth field and field of the coil.
    const {box,rod}=k;
    k.view(18,51,[242,128,0],455);k.baseplate(237,189,428,182);
    box([98,147,-1],112,83,125,"slate");
    const angle=v=>-2.14+4.3*q.xs.indexOf(v)/(q.xs.length-1);
    const point=(v,r,h)=>[98+r*sin(angle(v)),h,-r*cos(angle(v))];
    rod([98,103,0],[98,90,0],36,"dark");
    for(const v of q.xs)rod(point(v,40,102),point(v,48,102),1.6,"ceramic");
    const grip=axis(k,q,"電流ダイヤル",v=>point(v,31,85));
    rod([98,85,0],grip,3,"hot");k.ball(grip,5,"brass");
    // Trace one continuous winding from the red post to the black one.
    // The right-hand rule gives an eastward field along its +x axis.
    const winding=steps(144,t=>{
      const a=Math.atan2(.8,.6)-3*tau*t;
      return [218+18*t,113+72*cos(a),72*sin(a)];
    });
    k.path(winding,2.3,"copper");
    for(const z of [-31,31])rod([227,189,z],[227,177,z],10,"slate");
    rod([227,186,0],[227,124,0],5,"chrome");
    rod([227,123,0],[227,117,0],54,"dark");k.hoop([227,117,0],53,1.6,"chrome",[0,1,0]);
    const dial=(v,r,h)=>[227+r*sin(radians(v)),h,-r*cos(radians(v))];
    for(let a=0;a<360;a+=15)rod(dial(a,a%45?47:42,115),dial(a,52,115),1,a?"steel":"laser");
    box([367,135,1],117,104,123,"slate");box([367,81,1],111,5,116,"rubber");
    // The entry and return pass beneath the compass plane. Mount the
    // release outside the vector board so it cannot disappear into its lid.
    wire(k,lug(k,91,141,62,"red"),winding[0],"red",22,11,2.6);
    wire(k,lug(k,91,168,62,"rubber"),winding.at(-1),"rubber",19,15,2.6);
    const latch=[395,q.show?108:91,75];
    cap(k,395,110,63,12,7,"steel");
    rod([395,110,65],latch,6,"brass");k.ball(latch,9,q.show?"glow":"red");
    k.mark("磁針を放す",latch,"read");
    if(!q.show)return;
    for(const [s,c]of [[1,"red"],[-1,"blue"]])rod(dial(0,0,111),dial(sample(q)*ease(q.t),45*s,111),6,c,.7);
    rod([227,114,0],[227,105,0],4,"brass");
    const start=[322,76,4],earth=[322,76,-27],end=[322+.31*q.x,76,-27];
    k.arrow(start,earth,1.9,"ray");k.arrow(earth,end,1.9,"sun");k.arrow(start,end,1.9,"glow");
    if(q.reference){
      rod(start,[322+.31*q.reference.x,76,-27],1.5,"uv");
      rod(dial(0,0,114),dial(pin(q),48,114),1.35,"uv");
    }
  });

  solid("measure-cyclotron-frequency",(k,q)=>{
    // The chamber is closed: this receiver measures the rotation frequency,
    // not orbit radius. The same 1/3 μs sweep is used for every specimen.
    const {box,rod}=k;
    k.view(16,15,[241,119,2],457);k.baseplate(240,220,427,154);
    box([126,189,-3],135,57,91,"slate");
    cap(k,126,107,-13,73,48,"slate");
    k.coil([126,107,-24],[126,107,9],69,5,3.3,"copper");
    cap(k,126,107,17,66,13,"steel");cap(k,126,107,26,55,6,"dark");
    k.hoop([126,107,31],53,1.8,"chrome");
    for(let j=0;j<8;j++)field(k,...polar(126,107,38,j*PI/4,32),-1,4+3*q.x,"ray");
    cap(k,126,107,33,19,10,"rubber");
    cap(k,126,107,q.show?38:48,13,17,q.show?"glow":"hot");
    k.mark("信号を受信",[126,107,q.show?47:57],"read");
    const p=b=>[62+91*b,194,54];
    rod([69,194,50],[189,194,50],4,"chrome");
    for(const b of q.xs)box([p(b)[0],182,48],2,9,3,"ceramic");
    const tap=axis(k,q,"磁場強度の設定",p);box(tap,13,15,13,"blue");
    box([328,133,-4],194,167,75,"slate");
    wire(k,[192,109,4],[245,109,35],"rubber",43,23);
    box([329,113,34],170,95,10,"rubber");
    for(let i=-2;i<=2;i++)rod([251,113+i*20,40],[407,113+i*20,40],i?.7:1.2,i?"slate":"steel");
    for(let i=0;i<=6;i++)rod([251+26*i,71,40],[251+26*i,155,40],.8,"slate");
    box([329,183,34],168,29,9,"rubber");rule(k,[251,184,40],[407,184,40],24,4,9);
    if(q.show){
      const wave=(f,z,c)=>k.path(steps(176,u=>[251+156*u,113-33*sin(tau*u*f/3),z]),1.7,c);
      if(pin(q)!=null){
        wave(pin(q),42,"uv");box([251+6.5*pin(q),178,43],3,12,3,"uv");
      }
      const f=sample(q);
      wave(f,45,"glow");box([251+6.5*f,190,43],4,14,3,"sun");
      rod([251+156*q.t,71,48],[251+156*q.t,155,48],1.1,"sun");
      k.ball([251+156*q.t,113-33*sin(tau*q.t*f/3),49],3.8,"sun");
    }
  });

  solid("measure-mutual-induction",(k,q)=>{
    // A cam strip sets both the signed current ramp and its duration.
    // Both traces have the same time scale; pulse area is signed.
    const {box,rod}=k;
    k.view(-13,13,[238,120,4],460);k.baseplate(239,220,433,150);
    fixture(k,238,133,-13,418,169,52);
    for(const x of [147,315]){
      box([x,56,-8],29,21,43,"steel");
      rod([x-42,43,0],[x+42,43,0],12,"slate");
      const c=x<200?"copper":"brass";
      k.coil([x-42,43,0],[x+42,43,0],15,8,2.6,c);
      // Separate pairs of feed-throughs. The common core is magnetic,
      // never an electrical connection between the two instruments.
      for(const u of [x-42,x+42])rod([u,58,0],lug(k,u,58,-13,c,3.5),2,c);
    }
    rod([189,43,0],[273,43,0],9,"dark");
    const dt=[40,10,20,10,60],dI=[-2,1,0,-1,3],index=q.i;
    for(const x of [63,272]){
      box([x+73,117,-2],183,104,13,"rubber");
      for(let i=0;i<=6;i++)rod([x+24*i,69,6],[x+24*i,160,6],.75,"slate");
      rod([x-13,118,6],[x+158,118,6],1.2,"steel");
    }
    const slot=(_,i)=>[86+61*i,190,17];
    for(let i=0;i<5;i++){
      const x=slot(0,i)[0];
      box([x,190,2],52,37,9,"dark");
      const y=194-5*dI[i],span=dt[i]*.64;
      k.path([[x-20,194,9],[x-20+span,y,9],[x+20,y,9]],1.7,"sun");
      rod([x-20+span,199,10],[x-20+span,205,10],1.3,"brass");
    }
    const grip=axis(k,q,"電流ランプの設定板",slot);
    box(grip,55,38,9,"glass");box([grip[0],207,20],51,6,9,"hot");
    const pull=[400,q.show?197:179,27];
    cap(k,400,187,7,14,13,"dark");rod([400,187,13],pull,4,"chrome");k.ball(pull,9,"red");
    k.mark("一次側を駆動",pull,"read");
    const L=2.4*dt[index],d=dI[index];
    k.path([[50,118,13],[63,118,13],[63+L,118-14*d,13],[221,118-14*d,13]],2,"sun");
    if(!q.show)return;
    const pulse=(v,w,z,c)=>k.path([[259,118,z],[272,118,z],[272,118-10*v,z],[272+w,118-10*v,z],[272+w,118,z],[430,118,z]],1.8,c);
    if(q.reference)pulse(pin(q),2.4*dt[q.reference.i],17,"uv");
    const v=sample(q);
    box([272+L/2,118-5*v,10],L,10*abs(v),2,"blue");
    pulse(v,L,14,"glow");
    k.ball([63+L*q.t,118-14*d*q.t,18],4,"chalk");
    k.ball([272+L*q.t,118-10*v,19],4,"chalk");
  });

  solid("measure-biot-savart-axis",(k,q)=>{
    // The radius, fixed five-centimetre axial offset and slant distance
    // share a geometric scale. The sizing jaw has a longer travel ratio.
    const {box,rod}=k;
    k.view(32,15,[231,121,8],455);k.baseplate(236,221,417,201);
    const cx=166,cy=113,R=5.15*q.x,z=5.15*5,X=cx+z;
    for(const x of [58,285])box([x,126,-24],11,175,19,"slate");
    rod([58,41,-24],[285,41,-24],3.6,"chrome");
    box([64,134,6],43,169,38,"dark");
    const at=v=>[63,198-8.4*v,29];
    rod(at(2),at(16),3,"chrome");
    for(const v of q.xs)box([76,at(v)[1],26],10,1.8,3,"ceramic");
    const h=axis(k,q,"コイルの半径",at);
    box(h,14,13,12,"hot");rod(h,[cx,cy-R,0],2.7,"steel");
    for(const d of [-1,1]){
      k.hoop([cx+3*d,cy,0],R,2.3,"copper",[1,0,0]);
      box([cx,cy+d*R,0],17,7,15,"brass");
    }
    rod([cx,cy+R,0],[cx,215,0],4,"slate");rod([cx,215,0],[cx,219,0],14,"steel");
    rod([cx,cy,0],[X,cy,0],1.3,"chalk");
    for(let j=0;j<=5;j++)box([cx+5.15*j,cy-3,0],1,5,2,"chalk");
    rod([X,cy,0],[284,cy,0],3.3,"steel");k.ball([X,cy,0],7,"hot");
    box([354,138,-7],134,156,70,"slate");
    gauge(k,354,103,31,120,sample(q),0,200,pin(q),"red",10);
    box([354,155,32],114,22,6,"rubber");rule(k,[302,155,36],[406,155,36],15,5,6);
    knife(k,"定電流を接続",[405,193,33],[347,193,33],q.show);
    if(!q.show)return;
    const v=sample(q),fine=u=>302+104*(u-180)/15;
    for(const d of [-1,1])rod([cx,cy+d*R,0],[X,cy,0],1.2,"ray");
    k.arrow([X,cy,8],[X+.45*v*ease(q.t),cy,8],2.5,"glow");
    if(v>=180)box([fine(v),157,40],4,15,4,"glow");
    else k.arrow([320,157,40],[301,157,40],1.7,"glow");
    if(q.reference){
      k.hoop([cx,cy,0],5.15*q.reference.x,1.3,"uv",[1,0,0]);
      if(pin(q)>=180)box([fine(pin(q)),148,40],3,7,3,"uv");
    }
  });

  solid("measure-solenoid-field",(k,q)=>{
    // The pickup slides on the displaced ruler, not on the coil's own
    // centre mark. Insulating sleeves hide the precise winding endpoints.
    const {box,rod}=k;
    k.view(-14,15,[238,120,3],460);k.baseplate(242,219,430,156);
    const X=d=>165+8.5*d,at=d=>[X(d),174,39];
    box([181,183,-1],262,58,74,"slate");
    rod(at(-12),at(16),3.2,"chrome");
    rule(k,[X(-12),204,39],[X(16),204,39],28,2,11);
    box([X(0),198,42],4,24,4,"sun");
    for(const x of [97,267]){
      box([x,133,-4],31,62,36,"dark");
      k.hoop([x,103,0],21,2.7,"steel",[1,0,0]);
    }
    k.coil([X(-8),103,0],[X(12),103,0],17,25,2.4,"copper");
    for(const a of [-8,12]){
      const x=X(a);
      k.lathe([x,103,0],[[20,-21],[22.5,-21],[22.5,21],[20,21],[20,-21]],"slate",[1,0,0]);
      for(const d of [-1,1])k.hoop([x+d*21,103,0],21,2,"chrome",[1,0,0]);
    }
    const p=axis(k,q,"目盛上の探針",at),x=p[0];
    box(p,16,16,12,"hot");rod([x,174,44],[x,104,24],2,"steel");
    rod([x,174,44],[x,204,44],1.6,"hot");
    k.ball([x,103,25],5,"brass");
    rod([55,103,0],[x,103,0],3,"steel");k.ball([x,103,0],4,"mint");
    box([372,135,-3],124,156,67,"slate");
    gauge(k,372,104,33,116,sample(q),0,1.3,pin(q),"red",13);
    const lever=[389,q.show?192:163,53];
    cap(k,389,177,35,16,8,"rubber");rod([389,177,39],lever,4,"steel");
    k.ball(lever,9,"red");k.mark("軸上磁場を読む",lever,"read");
    wire(k,[55,103,0],[325,176,34],"rubber",40,6);
    if(!q.show)return;
    const v=sample(q),height=45*v;
    rod([x,99,26],[x,73,26],1.3,"hot");
    k.arrow([x,69,25],[x+height*ease(q.t),69,25],2.4,"glow");
    if(q.reference){
      const r=X(q.reference.x);
      box([r,196,44],3,18,3,"uv");
      k.arrow([r,53,23],[r+45*pin(q),53,23],1.8,"uv");
      rod([r,185,44],[x,185,44],1.4,"uv");
    }
  });

  solid("measure-em-spectrum",(k,q)=>{
    // A spectrograph changes bands, never the wavelength law. The 200
    // and 210 mm channels share a field of view so their crests slip apart.
    const {box,rod}=k;
    k.view(-13,14,[235,122,6],457);k.baseplate(239,220,431,144);
    box([239,141,-11],405,154,68,"slate");
    for(const x of [74,400]){
      const d=x<230?1:-1;
      rod([x,69,-5],[x,42,-5],4,"steel");
      k.lathe([x,48,-5],[[1,0],[17,3],[30,10],[31,13],[28,12],[16,6],[1,3]],"ceramic",[.32*d,-1,0]);
      const feed=[x+9*d,22,-5];
      rod([x,48,-5],feed,1.7,"brass");k.ball(feed,4.2,"copper");
    }
    cap(k,111,138,27,60,9,"rubber");
    const contact=(_,i)=>polar(111,138,45,-2.6+1.04*i,45);
    for(let i=0;i<6;i++){
      const [x,y]=contact(0,i);
      lug(k,x,y,32,"steel",6);
    }
    const jack=axis(k,q,"受信チャンネル",contact);
    cap(k,...jack,7,11,"hot");rod([111,138,47],jack,3.6,"brass");
    cap(k,111,138,43,13,16,"slate");
    box([299,124,27],248,90,7,"rubber");
    rod([186,121,32],[414,121,32],.9,"steel");
    rule(k,[186,162,33],[414,162,33],20,5,8);
    box([276,193,27],202,25,8,"dark");
    rule(k,[185,194,34],[367,194,34],20,5,7);
    const lever=[409,q.show?199:179,46];
    cap(k,409,189,33,14,9,"rubber");rod([409,189,37],lever,4,"chrome");k.ball(lever,8,"red");
    k.mark("同時受信",lever,"read");
    if(!q.show)return;
    const scale=v=>v>250?10000:v>=100?1000:v>=10?50:v>=1?10:3;
    const v=sample(q),span=scale(v),L=228*v/span;
    const wave=(w,c,z)=>k.path(steps(152,t=>[186+228*t,121-25*sin(tau*(t*span/w-q.t)),z]),1.7,c);
    const pos=w=>185+45.5*log10(2*w);
    if(pin(q)!=null){
      if(scale(pin(q))===span)wave(pin(q),"uv",34);
      box([pos(pin(q)),187,37],3,10,3,"uv");
    }
    wave(v,"glow",38);
    k.path([[205,91,40],[205,85,40],[205+L,85,40],[205+L,91,40]],1.8,"sun");
    box([pos(v),196,39],4,14,3,"glow");
  });

  solid("measure-photoelectric",(k,q)=>{
    // No inference about emission is made from a dark collector. The
    // photocathode and the region before the grid are hidden by one opaque
    // sleeve. Only a registered crossing can produce a downstream track.
    const {box,rod}=k;
    k.view(14,13,[237,116,1],460);k.baseplate(239,220,434,156);
    const tint=f=>f===5?"hot":f===6?"glow":f===7?"violet":"uv";
    const pass=q.show&&sample(q)===1,detected=pass&&q.t>=.88;
    box([127,173,-3],176,86,80,"dark");
    box([123,162,39],149,32,6,"rubber");
    // A dispersive selector separates the visible lines from the UV group.
    // Wavelength changes continuously even where the UV colours look alike.
    const port=f=>[67+18*(f-5),163,53];
    for(const f of q.xs){
      const [x]=port(f);
      box([x,161,45],10,22,5,tint(f));
      if(f>=8)box([x,156,49],10,3,2,"dark");
    }
    const slit=axis(k,q,"分光スリット",port);
    box([slit[0],163,53],16,28,8,"glass");box([slit[0],183,53],16,12,12,"brass");
    rod([slit[0],173,52],[slit[0],186,52],3,"chrome");
    box([72,103,-1],61,61,59,"slate");
    rod([95,103,0],[122,103,0],17,"dark",12);
    k.hoop([122,103,0],13,2.8,"chrome",[1,0,0]);
    const shutter=[75,q.show?83:58,22];
    rod([75,90,13],shutter,4.2,"chrome");k.ball(shutter,10,"hot");k.mark("光シャッターを開く",shutter,"read");
    box([129,103,1],4,39,45,q.show?"glass":"rubber");
    // Same casing and threshold grid for all metals.
    rod([222,103,0],[298,103,0],44,"slate");
    for(const x of [221,296])k.hoop([x,103,0],43,3,"chrome",[1,0,0]);
    rod([298,103,0],[385,103,0],42,"glass");
    for(const x of [251,381])k.stand(x,134,0,218);
    for(const d of [-1,1]){
      box([308,103+d*31,1],5,6,50,"copper");
      for(let n=0;n<3;n++)box([308,103+d*(9+n*7),1],3,2,47,"red");
    }
    box([308,103,31],5,68,5,"copper");
    sign(k,[308,53,4],-1,13,"laser");
    rod([386,103,0],[410,103,0],44,"dark");
    k.hoop([386,103,0],43,3,"brass",[1,0,0]);
    box([399,101,42],43,52,12,"slate");
    flash(k,399,100,49,12,detected,"glow");
    box([321,186,-4],213,61,66,"slate");
    box([319,184,31],188,47,7,"rubber");
    const column=f=>[238+23*(f-5),183,38];
    for(const f of q.xs){
      const [x]=column(f);
      box([x,184,37],16,32,2,"dark");
      for(const y of [176,193])cap(k,x,y,40,3,3,"steel");
    }
    if(!q.show)return;
    const w=tau*q.x/1.8;
    for(const a of [-1,0,1])k.path(steps(82,t=>[130+93*t,103+14*a-4*sin(w*t-tau*q.t),0]),1.7,tint(q.x));
    if(pin(q)!=null){
      const [x]=column(q.reference.x);
      k.hoop([x,pin(q)?176:193,45],6,1.7,"uv");
    }
    if(pass&&q.t>.5){
      const s=clip((q.t-.5)/.38);
      rod([311,103,1],[311+74*s,103,1],1.9,"glow");
      k.ball([311+74*s,103,1],4.2,"glow");
    }
    if(q.t>=.88){
      const [x]=column(q.x),y=pass?176:193;
      cap(k,x,y,46,6,5,pass?"glow":"chalk");
      if(!pass)cap(k,x,y,49,3,3,"dark");
    }
  });

  solid("measure-halflife",(k,q)=>{
    // The detector reports a mean count rate. The eight gold indicators
    // are the same 20 counts/s at every time, not nuclei that decay away.
    const {box,rod}=k;
    k.view(-14,14,[238,121,5],459);k.baseplate(239,219,428,152);
    fixture(k,236,120,-16,412,187,51);
    const slot=t=>[58+18*t,179,20];
    box([166,179,-2],242,44,16,"rubber");
    for(let n=0;n<=12;n++){
      const x=slot(n)[0];
      box([x,172,10],11,21,5,"slate");
      for(const y of [162,186])box([x,y,13],5,3,2,"ceramic");
    }
    const grip=axis(k,q,"記録の読み取り位置",slot);
    box(grip,15,41,8,"glass");box([grip[0],183,24],13,21,14,"hot");
    box([169,92,-4],249,105,13,"rubber");
    const count=q.show?round(64*2**(-q.x*q.t/3)):0;
    for(let n=0;n<64;n++){
      const x=63+(n%16)*14,y=61+20*floor(n/16);
      cap(k,x,y,5,4.85,5,(n*23)%64<count?"glow":"slate");
    }
    box([362,143,4],118,70,14,"dark");
    for(let n=0;n<8;n++)cap(k,331+20*(n%4),131+16*floor(n/4),15,5,6,q.show?"sun":"slate");
    gauge(k,361,74,9,128,sample(q),0,200,pin(q),"red",10);
    box([362,166,15],108,14,5,"rubber");
    const shutter=[335,q.show?200:182,27];
    cap(k,335,191,3,14,11,"steel");rod([335,191,8],shutter,4,"brass");k.ball(shutter,8,"red");
    k.mark("平均計数率を読む",shutter,"read");
    if(!q.show)return;
    const width=(sample(q)-20)*.56;
    box([320+width/2,166,20],width,8,3,"glow");
    box([314.4,166,20],11.2,8,3,"sun");
    if(pin(q)!=null)box([320+.56*(pin(q)-20),166,23],3,14,4,"uv");
  });

  solid("measure-millikan",(k,q)=>{
    // The reticle is a force-comparison snapshot. A continuous balance
    // reading is not rounded into a physically impossible fractional charge.
    // Only integer electron counts illuminate the suspension ring.
    const {box,rod}=k;
    k.view(16,13,[237,121,1],458);k.baseplate(239,220,433,153);
    box([162,194,-2],243,48,103,"slate");
    const top=d=>164-23*d;
    for(const x of [70,252])rod([x,40,-17],[x,169,-17],4,"ceramic");
    for(const d of q.xs)box([70,top(d)-3,-9],17,2,5,"steel");
    const h=axis(k,q,"極板の昇降台",d=>[70,top(d)-3,24]);
    box(h,21,16,12,"hot");rod(h,[70,h[1],-17],3,"chrome");
    const y=top(q.x),Y=(y+164)/2;
    for(const [a,s]of [[y-3,1],[167,-1]]){
      box([162,a,0],212,6,71,s>0?"red":"blue");
      for(let j=0;j<6;j++)sign(k,[93+28*j,a,37],s,9);
    }
    const nozzle=[160,y-22,4];
    rod([160,y,4],nozzle,4,"brass",7);
    k.ball(nozzle,11,q.show?"mint":"slate",q.show?6:12,11);k.mark("油滴を噴霧",nozzle,"read");
    box([359,127,-3],137,178,68,"slate");
    wheel(k,q,"極板間の電圧",362,160,35,36,"z",-2.2,2.2,"red",v=>-2.25+4.5*(v-50)/350);
    wire(k,[258,y-3,3],[310,129,33],"red",-20,24);
    wire(k,[258,167,3],[310,188,33],"rubber",11,11);
    box([358,82,34],122,68,8,"rubber");
    rule(k,[308,80,40],[408,80,40],20,5,10);
    for(let j=0;j<5;j++)box([98+31*j,197,51],2,18,3,"ceramic");
    if(!q.show)return;
    const n=sample(q),integer=abs(n-round(n))<1e-8;
    const u=ease(clip(q.t*1.35)),yy=y+(Y-y)*u;
    k.ball([160,yy,5],6,"brass");sign(k,[160,yy,12],-1,8);
    if(integer&&u===1)k.hoop([160,Y,16],9,1.8,"glow");
    for(const x of [104,216])k.arrow([x,y+4,9],[x,160,9],.95+.005*q.z/q.x,"ray");
    box([308+5*n,84,42],3,15,3,"glow");
    if(pin(q)!=null)box([308+5*pin(q),65,42],3,8,3,"uv");
    // A vernier shows the fractional part between adjacent charge marks.
    const f=integer?0:n-floor(n);
    box([314+88*f,103,43],5,13,3,integer?"glow":"sun");
    for(const x of [314,402])box([x,102,41],2,16,2,"steel");
    const r=clip(q.z/q.x/400);
    rod([99,197,56],[99+125*r,197,56],3,"ray");
  });

  solid("measure-rutherford",(k,q)=>{
    // Repulsive Coulomb hyperbola with the incident asymptote b above
    // the nucleus. The detector dial and its centre-zero auxiliary scale
    // use the asymptotic angle, never the tangent at the drawing boundary.
    const {box,rod}=k;
    k.view(9,11,[239,118,0],456);k.baseplate(239,221,431,144);
    fixture(k,163,122,-12,258,190,51);
    box([182,113,-4],217,155,8,"rubber");
    const X=194,Y=181,s=.6,a=1.44*79/5;
    const ey=b=>Y-s*b;
    const vernier=b=>[54,190-(b<=20?(b-4)*3:b<=24?48+(b-20)*12:b<=28?96+3*(b-24):b<=40?108+1.15*(b-28):121.8+.6*(b-40)),24];
    rod(vernier(4),vernier(80),3,"chrome");
    for(const v of q.xs)box([45,vernier(v)[1],13],11,2,3,"steel");
    const p=axis(k,q,"入射スリット",vernier);
    box(p,16,12,13,"hot");rod(p,[76,ey(q.x),9],2.4,"brass");
    for(const d of [-1,1])box([78,ey(q.x)+d*7,8],12,10,17,"steel");
    rod([78,ey(q.x),2],[280,ey(q.x),2],1,"slate");
    k.ball([X,Y,4],10,"red");sign(k,[X,Y,15],1,10);
    const trigger=[127,202,q.show?9:16];
    cap(k,127,202,1,13,10,"rubber");cap(k,...trigger,9,13,q.show?"mint":"red");
    k.mark("ヘリウム核を発射",trigger,"read");
    box([367,132,-4],129,165,65,"slate");
    gauge(k,367,95,33,121,sample(q),0,180,pin(q),"red",18);
    box([367,167,33],113,56,9,"rubber");
    rule(k,[317,180,40],[417,180,40],10);
    box([367,167,40],2,49,2,"chalk");
    if(!q.show)return;
    const path=(b,d,z,t,c)=>{
      const e=hypot(a,b)/a,axisAngle=(PI+radians(d))/2;
      const cut=Math.acos((1+b*b/(a*185))/e);
      const pos=u=>{
        const w=cut*(1-2*u),r=s*b*b/(a*(e*cos(w)-1));
        return [X+r*cos(axisAngle+w),Y-r*sin(axisAngle+w),z];
      };
      const first=pos(0);
      rod([78,ey(b),z],first,1.6,c);
      k.path(steps(100,u=>pos(u*t)),1.9,c);
      return pos(t);
    };
    if(q.reference){
      path(q.reference.x,pin(q),6,1,"uv");
      box([367+50*clip(cos(radians(pin(q)))*8,-1,1),151,42],3,9,3,"uv");
    }
    const d=sample(q),v=cos(radians(d)),last=path(q.x,d,12,q.t,"glow");
    k.ball(last,4,"sun");
    k.arrow([367,184,43],[367+34*v,184-34*sin(radians(d)),43],1.9,"glow");
    // At 22 and 23 fm the angle differs only slightly from 90°.
    box([367+50*clip(8*v,-1,1),184,44],4,11,3,"sun");
  });

  solid("measure-blackbody",(k,q)=>{
    // A luminous source with a variable physical radius and a separate
    // temperature control. Its spectrum is normalized per unit wavelength;
    // bolometric luminosity is measured on a different, common scale.
    const {box,rod}=k;
    k.view(-14,13,[238,117,0],459);k.baseplate(241,220,434,154);
    box([136,191,-7],173,49,95,"slate");k.stand(130,97,-45,170);
    const X=132,Y=102,r=25*q.z;
    k.ball([X,Y,0],r,q.show?(q.x<5500?"ceramic":"chalk"):"dark");
    if(q.show){
      const c=q.x<5500?"sun":q.x>6500?"ray":"chalk";
      k.hoop([X,Y,0],r,1.9,c);
      k.hoop([X,Y,0],r*1.14,1.7,"haze");
    }
    rod([X+6,Y,5],[X+73,Y,5],2,"steel");
    const edge=axis(k,q,"星の半径",u=>[X+25*u,Y,12],"z");
    box(edge,8,19,11,"brass");
    const temp=(_,i)=>[74+17*i,190,52];
    rod(temp(0,0),temp(0,7),3,"chrome");
    for(const t of q.xs)box([temp(t,q.xs.indexOf(t))[0],177,44],2,8,4,"ceramic");
    const heat=axis(k,q,"黒体温度の接点",temp);
    box(heat,11,19,13,"red");
    box([333,131,-8],201,172,74,"slate");
    box([333,114,32],179,113,8,"rubber");
    const pos=v=>251+164*(v-180)/800;
    rule(k,[251,160,38],[415,160,38],16,4,8);
    for(const u of [390,430])box([pos(u),159,39],2,11,3,"sun");
    box([319,189,33],146,20,8,"rubber");
    const at=v=>254+6.5*v;
    for(const v of [4,5])box([at(v),189,39],1.5,18,3,"sun");
    const fine=u=>264+55*(u-3.5);
    box([319,207,33],122,12,8,"dark");
    for(const v of [4,5])box([fine(v),207,40],2,11,3,"sun");
    const slit=[412,188,q.show?42:51];
    cap(k,412,188,34,13,10,"dark");cap(k,...slit,9,11,q.show?"glow":"hot");
    k.mark("分光器を開く",slit,"read");
    if(!q.show)return;
    const spectrum=(peak,z,c)=>{
      const p=u=>{
        const lambda=180+800*u,d=lambda/peak;
        return [pos(lambda),149-79*(exp(4.965)-1)/(d**5*(exp(4.965/d)-1)),z];
      };
      k.path(steps(128,p),1.8,c);return p;
    };
    if(q.reference){
      spectrum(pin(q),40,"uv");
      box([at(pin(q,1)),181,42],3,10,3,"uv");
    }
    if(pin(q,1)>=3.5&&pin(q,1)<=5.5)box([fine(pin(q,1)),203,43],3,7,3,"uv");
    const p=spectrum(sample(q),43,"glow");
    const high=pos(sample(q));
    rod([high,70,44],[high,147,44],1.4,"sun");
    k.ball(p(q.t),3.6,"chalk");
    box([at(sample(q,1)),192,43],3.5,14,3,"glow");
    const L=sample(q,1);
    if(L>=3.5&&L<=5.5)box([fine(L),207,43],4,10,3,"glow");
    else{
      const d=L<3.5?-1:1;
      k.arrow([319+37*d,207,43],[319+56*d,207,43],1.55,"glow");
    }
  });

  solid("measure-radiation-shielding",(k,q)=>{
    // A wedge moves vertically through a collimated beam. Its thickness
    // at the fixed centreline is exactly 11 board units per centimetre.
    // Background counts enter the detector separately, beyond the wedge.
    const {box,rod}=k;
    k.view(13,12,[237,121,0],457);k.baseplate(240,220,430,144);
    const X=141,Y=113,top=x=>Y-6.8*x,at=x=>[120,top(x),37];
    box([177,122,-44],162,189,17,"slate");
    rod([120,25,23],[120,202,23],4,"chrome");
    for(const x of q.xs)box([109,top(x),21],11,1.5,3,"ceramic");
    const clamp=axis(k,q,"くさび形の板",at);
    box(clamp,18,12,15,"hot");rod(clamp,[X,top(q.x),28],3,"brass");
    const y=top(q.x),end=X+11*q.x;
    k.prism([[X,y],[X,y+81.6],[X+132,y+81.6]],1,55,"steel");
    for(let n=1;n<6;n++)rod([X+22*n,y+13.6*n,30],[X+22*n,y+81.6,30],1.2,"slate");
    rod([X,Y,31],[end,Y,31],2.7,"brass");
    for(const u of [X,end])box([u,Y,33],3,13,3,"dark");
    box([72,154,-3],43,127,55,"slate");
    rod([66,Y,3],[98,Y,3],12,"dark",6);
    const gate=[68,q.show?140:113,30];
    box(gate,13,21,10,"hot");k.mark("ビームを開く",gate,"read");
    box([363,131,-4],135,171,65,"slate");
    box([295,116,0],11,63,42,"ceramic");
    gauge(k,362,92,32,121,sample(q),0,180,pin(q),"red",18);
    box([361,164,33],115,56,8,"rubber");
    rule(k,[312,177,40],[412,177,40],8,2,7);
    box([362,179,42],2,20,3,"sun");
    if(!q.show)return;
    const rate=sample(q),p=rate-5;
    rod([96,Y,3],[X,Y,3],3.6,"uv");
    rod([end,Y,3],[289,Y,3],3.6*sqrt(p/160),"uv");
    const b=clip(2*q.t-1);
    k.ball([end+(289-end)*b,Y,3],2.5,"uv");
    k.ball([285,60+37*q.t,15],3,"sun");
    box([314,152,40],3,9,3,"sun");
    box([315.5+.3*p,152,40],.6*p,9,3,"uv");
    const fine=r=>312+5*(r-5);
    if(rate<=25)box([fine(rate),180,45],4,15,3,"glow");
    else k.arrow([391,180,44],[414,180,44],1.8,"glow");
    if(pin(q)!=null&&pin(q)<=25)box([fine(pin(q)),168,45],3,9,3,"uv");
  });

  solid("measure-cathode-ray-em",(k,q)=>{
    // A cartridge pairs an accelerating voltage with a magnet current.
    // An electron injected downward in an inward field bends to the left.
    // The gun is fixed at the right-hand point, not at the centre of a circle.
    const {box,rod}=k;
    k.view(-15,12,[238,121,3],457);k.baseplate(240,221,428,154);
    fixture(k,237,120,-15,415,193,44);
    const B=[1,1,2,2,3,2];
    const pick=(_,i)=>[78+43*(i<3?i:5-i),i<3?78:157,25];
    for(let j=0;j<6;j++){
      const [x,y]=pick(0,j);
      box([x,y,-2],35,58,15,"dark");
      box([x-7,y+21-3.5*(j+1),8],6,7*(j+1),6,"hot");
      for(let i=0;i<B[j];i++)box([x+6,y+16-11*i,9],11,6,7,"blue");
    }
    const active=axis(k,q,"電圧と磁場の設定板",pick);
    box(active,37,58,9,"glass");box([active[0],active[1]+25,32],36,7,9,"brass");
    const X=382,Y=122;
    box([318,Y,-3],224,177,13,"rubber");
    for(const x of [235,292,349,405])for(const y of [56,99,142,185])field(k,x,y,8,-1,3+1.5*B[q.i],"slate");
    box([X,47,16],32,37,32,"steel");rod([X,58,18],[X,75,18],7,"dark",4);
    cap(k,X,48,33,11,8,"rubber");cap(k,X,48,40,7,10,q.show?"glow":"red");
    k.mark("電子ビームを出す",[X,48,46],"read");
    rule(k,[X,205,13],[X-161,205,13],28,4,7);
    if(!q.show)return;
    const r=23*sample(q),C=[X-r,Y,16];
    if(pin(q)!=null){
      const p=23*pin(q);
      k.hoop([X-p,Y,13],p,3.9,"uv");
      box([X-2*p,204,21],3,14,3,"uv");
    }
    rod([X,75,18],[X,Y,18],1.6,"glow");
    const at=t=>[X-r+r*cos(tau*t),Y+r*sin(tau*t),19];
    k.path(steps(100,u=>at(u*q.t)),2,"glow");
    rod(C,at(q.t),1.2,"chalk");k.ball(C,3.7,"sun");
    k.ball(at(q.t),6,"ray");sign(k,[...at(q.t).slice(0,2),25],-1,8,"dark");
    rod([X-2*r,Y,14],[X-2*r,199,14],1,"steel");
    box([X-2*r,203,21],4,12,3,"glow");
  });

  solid("measure-spectroscopy",(k,q)=>{
    // Photographic strip in wavelength, with a common absolute eV scale
    // on the transition rack. Dotted outer bands represent invisible light.
    const {box,rod}=k;
    k.view(12,14,[239,123,3],459);k.baseplate(239,220,433,149);
    fixture(k,240,125,-13,409,180,52);
    const upper=[1,3,.5,1.2,2],lower=[3,6.1,2,3.7,6];
    const py=e=>45+23*e,strip=l=>246+.268*(l-200);
    box([150,122,-3],138,164,11,"rubber");
    rule(k,[102,py(0),6],[102,py(6.5),6],13,2,8);
    const slot=(_,i)=>[63,60+31*i,19];
    for(let i=0;i<5;i++){
      const x=63,y=slot(0,i)[1];
      box([x,y,0],25,26,7,"dark");
      for(const [e,c] of [[upper[i],"sun"],[lower[i],"ray"]])box([x,y-11+3.5*e,7],17,2,3,c);
    }
    const grip=axis(k,q,"準位カード",slot);
    box(grip,27,30,6,"glass");box([grip[0]-12,grip[1],25],6,31,9,"brass");
    const U=py(upper[q.i]),L=py(lower[q.i]);
    for(const [y,c]of [[U,"sun"],[L,"ray"]])rod([119,y,9],[204,y,9],1.8,c);
    k.arrow([157,U,13],[157,L,13],1.8,"steel");
    box([334,128,2],199,106,14,"rubber");
    rule(k,[246,169,11],[strip(900),169,11],14,2,9);
    for(const x of [strip(380),strip(760)])box([x,122,11],2,77,2,"steel");
    const slit=[326,q.show?57:69,23];
    rod([325,49,3],slit,4,"chrome");k.ball(slit,9,"red");k.mark("輝線を記録",slit,"read");
    k.prism([[271,98],[303,98],[287,55]],17,19,"glass");
    if(!q.show)return;
    const w=sample(q),c=w<380?"uv":w<460?"violet":w<510?"ray":w<650?"hot":"laser";
    k.ball([157,U+(L-U)*ease(q.t),17],4,"sun");
    k.path(steps(64,t=>[169+114*t,(L+U)/2+(87-(L+U)/2)*t-5*sin(tau*(1240/w*t-q.t)),20]),1.5,c);
    const line=(l,c,z)=>{
      const x=strip(l);
      if(l<380||l>=760)for(let i=0;i<6;i++)box([x,103+10*i,z],4,6,3,c);
      else box([x,128,z],4,57,3,c);
    };
    rod([287,87,20],[strip(w),99,20],1.6,c);line(w,c,22);
    if(q.reference){
      const i=q.reference.i;
      for(const v of [upper[i],lower[i]])rod([175,py(v),17],[211,py(v),17],1.5,"uv");
      line(pin(q),"uv",16);
      k.arrow([188,py(upper[i]),13],[188,py(lower[i]),13],1.4,"uv");
    }
  });

  solid("measure-solar-cell",(k,q)=>{
    // Serpentine bus selects the last connected module. The separate sun
    // cam represents equivalent full-sun duration, not a changed irradiance.
    const {box,rod}=k;
    k.view(15,14,[240,121,7],457);k.baseplate(237,220,427,158);
    const panel=n=>[72+40*(n<=5?n-1:10-n),n<=5?99:163];
    // The input tab and output pad must be distinct even for one module.
    const tab=n=>{
      const [x,y]=panel(n);
      return n===6?[x,y-18,23]:[x+(n<6?-13:13),y,23];
    };
    for(const x of [68,238])box([x,140,-18],11,149,18,"steel");
    box([152,130,0],216,139,19,"slate");
    for(let n=1;n<=10;n++){
      const [x,y]=panel(n),enabled=n<=q.x;
      box([x,y,13],37,56,6,"steel");
      box([x,y,17],33,51,4,enabled?"blue":"rubber");
      for(const dy of [-12,0,12])box([x,y+dy,21],33,1,2,"steel");
      box([x,y,21],1.2,51,2,"steel");
      cap(k,...tab(n),2.8,6,"brass");
      cap(k,x,y,24,3,8,"chrome");
      if(n<10)rod([x,y,23],tab(n+1),1.45,n<q.x?"brass":"slate");
    }
    const p=axis(k,q,"パネルの接続端",v=>[...panel(v),32]);
    cap(k,...p,8,12,"hot");
    box([356,132,-6],151,170,73,"slate");
    // The first module has a permanent return. Only the other terminal
    // moves along the series string; a single flying lead cannot power it.
    const fixed=lug(k,301,204,31,"red"),moving=lug(k,301,181,31,"rubber");
    k.path([tab(1),[51,99,23],[40,111,21],[40,184,21],[59,208,20],
      [271,208,19],fixed],2.35,"red");
    wire(k,p,moving,"rubber",32,14);
    const sun=h=>polar(355,108,55,-1.5+.5*h,44);
    k.path(steps(28,t=>sun(6*t)),2,"chrome");
    for(let h=0;h<=6;h++)k.ball(sun(h),3.3,"brass");
    const h=axis(k,q,"日照時間",sun,"z");
    // The moving bead reaches the centre of the duration stop.
    // Do not leave a second, exactly coincident sphere at the end.
    k.hoop(h,10,2.5,"hot");
    if(!q.show)k.ball(h,5,"brass");
    box([361,154,32],97,78,6,"rubber");
    for(const n of [0,2,4,6])rod([322+13*n,125,37],[322+13*n,185,37],.8,"slate");
    for(const n of [0,2,4,6,8,10])rod([322,185-6*n,37],[400,185-6*n,37],.8,"slate");
    const lever=[290,q.show?147:126,48];
    cap(k,291,136,32,12,8,"rubber");rod([291,136,36],lever,4,"chrome");
    k.ball(lever,8,"red");k.mark("一日の発電量を測る",lever,"read");
    if(!q.show)return;
    const d=q.z*ease(q.t);
    k.ball(sun(d),6,"sun");
    const width=13*d,height=q.x*6;
    box([322+width/2,185-height/2,39],width,height,3,"glow");
    if(q.reference){
      const x=322+13*q.reference.z,y=185-6*q.reference.x;
      k.path([[322,y,43],[x,y,43],[x,185,43]],1.7,"uv");
    }
    rod([321,203,37],[321+13*sample(q),203,37],3,"sun");
    if(pin(q)!=null)box([321+13*pin(q),203,40],3,13,3,"uv");
  });

  solid("measure-geiger-statistics",(k,q)=>{
    // Exact integer Poisson masses relative to the mode. Plotting count
    // divided by its mean gives the same horizontal units for every gate.
    const {box,rod}=k;
    k.view(13,14,[238,119,0],459);k.baseplate(238,219,432,148);
    fixture(k,235,119,-13,415,191,57);
    box([192,104,-3],302,138,11,"rubber");
    for(let i=-2;i<=2;i++){
      const u=190+65*i;
      rod([u,57,5],[u,151,5],i?.8:1.2,i?"slate":"steel");
    }
    rod([54,149,6],[326,149,6],1.1,"steel");
    // A counting gate with expanded stops near a one-in-twenty deviation.
    const at=t=>[56+2.25*t,191,18];
    rod(at(5),at(120),3.7,"chrome");
    for(const v of q.xs)box([at(v)[0],179,10],2,10,3,"ceramic");
    const h=axis(k,q,"計数窓の終点",at);box(h,13,14,12,"hot");
    rod([56,201,9],[h[0],201,9],2.2,"brass");
    box([388,88,3],67,93,26,"dark");
    rod([371,55,15],[371,126,15],7,"steel");
    rod([371,64,24],[371,117,24],3,"glass");
    const gate=[402,q.show?121:73,30];
    rod([402,59,20],[402,124,20],3.8,"chrome");box(gate,15,17,12,"red");
    k.mark("計数ゲートを開く",gate,"read");
    box([387,173,3],59,65,19,"rubber");
    rule(k,[376,199,14],[376,149,14],10,5,7);
    box([389,179,15],40,2,4,"sun");
    if(!q.show)return;
    const trace=(mean,c,z)=>{
      let left=1,right=1;
      const a=[[190,75,z]],b=[];
      for(let n=1;n<=ceil(.52*mean);n++){
        left*=1-(n-1)/mean;right*=mean/(mean+n);
        if(max(left,right)<.003)break;
        const w=260*n/mean;
        a.push([190-w,149-74*left,z]);b.push([190+w,149-74*right,z]);
      }
      // At short times the discrete bins are broad enough to see separately.
      const line=a.reverse().concat(b);
      if(c==="glow"&&mean<=50)for(const [x,y]of line)box([x,(y+149)/2,z-3],209/mean,149-y,3,"blue");
      k.path(line,1.65,c);
    };
    if(q.reference)trace(5*q.reference.x,"uv",10);
    const v=sample(q),d=2.6*v;
    trace(5*q.x,"glow",15);
    k.path([[190-d,64,18],[190-d,51,18],[190+d,51,18],[190+d,64,18]],2,"sun");
    const fine=(u,x,c)=>{
      if(u<=6.5)box([x,199-20*(u-4),21],14,4,3,c);
      else k.arrow([x,166,21],[x,146,21],1.65,c);
    };
    if(pin(q)!=null)fine(pin(q),382,"uv");
    fine(v,400,"glow");k.ball([56+2.25*q.x*q.t,201,16],3.7,"glow");
  });

  solid("measure-atom-structure",(k,q)=>{
    // A bookkeeping model. Red tokens count protons; neutrons and ion
    // stability are outside the question. Each blue token cancels one +e.
    const {box,rod}=k;
    k.view(-12,14,[239,118,3],458);k.baseplate(239,220,426,145);
    fixture(k,235,119,-14,414,190,46);
    const rack=(_,i)=>[57+62*i,191,24];
    for(let i=0;i<3;i++){
      const [x]=rack(0,i);
      cap(k,x,190,1,20,11,"slate");cap(k,x,190,10,15,10,"red");
      for(let n=0;n<q.xs[i];n++){
        const dx=5.5*(n%4-1.5),dy=5.5*(floor(n/4)-1);
        cap(k,x+dx,190+dy,17,1.9,3,"chalk");
      }
    }
    const p=axis(k,q,"原子核を選ぶ",rack);k.hoop(p,22,2.5,"hot");
    const atoms=[126,98,4];
    for(const r of [32,49,65])k.hoop(atoms,r,1.3,"steel");
    k.ball(atoms,19,"red");sign(k,[126,98,23],1,15);
    box([332,89,-2],180,82,12,"rubber");
    const set=n=>[258+24*(n-7),152,19];
    rod(set(7),set(13),3,"chrome");
    for(const n of q.zs){
      const x=set(n)[0];cap(k,x,152,18,5,9,"brass");
    }
    const h=axis(k,q,"電子数の設定",set,"z");
    box(h,15,14,14,"blue");
    for(let i=0;i<13;i++){
      const x=258+12.3*i;
      cap(k,x,71,7,5.1,5,i<q.x?"red":"slate");
      cap(k,x,94,7,5.1,5,i<q.z?"blue":"slate");
    }
    box([332,193,0],175,25,8,"rubber");
    rule(k,[257,194,9],[407,194,9],10);
    box([332,193,11],2,18,2,"ceramic");
    const plunger=[214,124,q.show?15:24];
    cap(k,214,124,1,15,12,"slate");cap(k,...plunger,10,19,q.show?"mint":"hot");
    k.mark("正味の電荷を数える",plunger,"read");
    if(!q.show)return;
    for(let i=0;i<q.z;i++){
      const s=i<2?0:i<10?1:2,n=s===0?2:s===1?min(8,q.z-2):q.z-10;
      const j=i-[0,2,10][s],r=[32,49,65][s],point=polar(126,98,r,tau*(j/n+q.t),10);
      k.ball(point,6,"blue");sign(k,[point[0],point[1],16],-1,7);
    }
    for(let i=0;i<min(q.x,q.z);i++){
      const x=258+12.3*i;rod([x,76,12],[x,89,12],1.3,"steel");
    }
    const s=sample(q);
    box([332+15*s,193,14],5,18,3,s<0?"ray":s>0?"laser":"glow");
    if(s)sign(k,[332+15*s,177,14],s,10,s>0?"laser":"ray");
    if(pin(q)!=null)box([332+15*pin(q),185,16],3,9,3,"uv");
  });

  solid("measure-bohr-hydrogen",(k,q)=>{
    // Shell spacing labels the integer n only. The energy of the selected
    // drop has its own scale. A 1240 nm window shows E complete cycles per eV.
    const {box,rod}=k;
    k.view(-13,13,[238,120,2],457);k.baseplate(239,220,434,150);
    fixture(k,236,119,-16,421,190,53);
    const start=[3,6,2,4,5],end=[2,3,1,2,4],i=q.i;
    const point=(n,j,z)=>polar(145,117,13.5*n,radians(-126+63*j),z);
    for(let j=1;j<=6;j++)k.hoop([145,117,-5],13.5*j,j===start[i]||j===end[i]?2.1:1,j===start[i]?"hot":j===end[i]?"mint":"slate");
    k.ball([145,117,1],6,"red");sign(k,[145,117,8],1,6);
    for(let j=0;j<5;j++){
      const p=point(start[j],j,2),r=point(end[j],j,2);
      k.arrow(p,r,1.1,"steel");cap(k,...p,4.6,7,"brass");
    }
    const grip=axis(k,q,"遷移の始点",(_,j)=>point(start[j],j,16));
    k.hoop(grip,8,2,"hot");
    box([336,91,-3],187,88,9,"rubber");
    for(let n=0;n<=4;n++)rod([251+42*n,52,4],[251+42*n,131,4],.95,"slate");
    rod([251,91,4],[419,91,4],.9,"steel");
    box([322,171,0],148,56,10,"dark");
    rule(k,[258,164,9],[390,164,9],22,2,7);
    rule(k,[258,189,9],[390,189,9],12,2,7);
    const shutter=[416,q.show?184:160,25];
    rod([416,146,4],[416,198,4],4,"chrome");box(shutter,15,18,18,"red");
    k.mark("光子を受ける",shutter,"read");
    if(!q.show)return;
    const E=sample(q);
    k.ball(point(start[i]+(end[i]-start[i])*ease(q.t),i,22),5,"sun");
    const wave=(e,z,c)=>k.path(steps(180,u=>[251+168*u,91-31*sin(tau*(e*u-q.t)),z]),1.65,c);
    const scale=(v,c,z)=>{
      box([258+12*v,165,z],3.5,13,3,c);
      if(v<=3)box([258+44*v,191,z],3.5,13,3,c);
      else k.arrow([372,191,z],[391,191,z],1.7,c);
    };
    if(q.reference){
      const j=q.reference.i;
      k.arrow(point(start[j],j,11),point(end[j],j,11),1.8,"uv");
      wave(pin(q),9,"uv");scale(pin(q),"uv",13);
    }
    wave(E,14,"glow");scale(E,"glow",17);
  });

  solid("measure-matter-wave",(k,q)=>{
    // The slit separation is enlarged to show two apertures. The screen
    // translates on a metre rail. Bright rows are equally spaced at λL/d.
    const {box,rod}=k;
    k.view(-25,15,[241,120,5],465);k.baseplate(241,220,438,188);
    const X=147,Y=102;
    for(const z of [-48,48])rod([69,172,z],[416,172,z],4,"chrome");
    for(const x of [80,408])box([x,195,1],18,46,116,"slate");
    box([66,Y,0],54,68,67,"slate");
    rod([84,Y,0],[100,Y,0],13,"chrome",7);
    box([67,154,0],52,40,61,"dark");
    cap(k,66,Y,36,15,8,"dark");cap(k,66,Y,44,10,12,q.show?"glow":"hot");
    k.mark("電子線で露光",[66,Y,51],"read");
    // A narrow mask in a wide foot lets the first short-wavelength
    // crests emerge from behind its near edge in the default view.
    for(const [y,h]of [[Y-43,45],[Y,25],[Y+43,45]])box([X,y,0],7,h,34,"steel");
    for(const z of [-20,20])box([X,Y,z],10,140,7,"dark");
    box([X,172,0],17,9,109,"slate");
    const pos=L=>X+166*L;
    const p=axis(k,q,"スクリーンを移動",v=>[pos(v),172,66],"z"),x=p[0];
    box([x,172,0],20,17,127,"slate");box(p,19,16,14,"hot");
    box([x,Y,0],8,137,111,"slate");
    box([x-5,Y,0],3,128,101,"rubber");
    box([239,195,49],371,46,30,"slate");
    const accel=v=>[66+11.5*(sqrt(v)-5),194,76];
    rod(accel(25),accel(225),3,"chrome");
    for(const v of q.xs)box([accel(v)[0],182,68],2,9,3,"ceramic");
    const h=axis(k,q,"電子銃の加速電圧",accel);
    box(h,11,16,12,"red");wire(k,h,[66,128,28],"red",0,13);
    box([310,195,67],198,39,8,"rubber");
    const gap=d=>222+97*d,wave=v=>222+700*v;
    for(const d of [.55,.65])box([gap(d),187,74],2,13,3,"sun");
    box([wave(.13),203,74],2,14,3,"sun");
    if(!q.show)return;
    const d=sample(q),lambda=sample(q,1);
    // Spacing and phase advance of incident and outgoing crests must
    // agree. Only the straight portions between the gun and mask are visible.
    const spacing=64*lambda;
    for(let i=1;i<=12;i++){
      const u=X+10+(q.t-i)*spacing;
      if(u<=100)break;
      if(u<X-3.5)rod([u,Y-25,0],[u,Y+25,0],1.25,"steel");
    }
    for(const a of [-1,1])for(let i=0;i<4;i++){
      const y=Y+a*16.5,r=6+(i+q.t)*64*lambda;
      k.path(steps(26,u=>[X+4+r*cos(2*u-1),y+r*sin(2*u-1),0]),1.35,"ray");
    }
    const lines=(s,z,c)=>{
      for(let n=-10;n<=10;n++){
        if(abs(n*s*29)<=60)rod([x-8,Y+n*s*29,z[0]],[x-8,Y+n*s*29,z[1]],1.65,c);
      }
    };
    if(q.reference){
      lines(pin(q),[-48,-27],"uv");
      box([gap(pin(q)),182,76],3,8,3,"uv");
      box([wave(pin(q,1)),199,76],3,8,3,"uv");
    }
    lines(d,[-22,48],"glow");
    box([gap(d),189,78],4,11,3,"glow");
    box([wave(lambda),206,78],4,11,3,"ray");
  });

  solid("measure-x-ray-tube",(k,q)=>{
    // This is a readout simulation. A common unknown wavelength offset is
    // represented only by the measured short-wave cutoff, never by a marker
    // for its hidden true value.
    const {box,rod}=k;
    k.view(14,15,[240,122,4],459);k.baseplate(238,218,433,148);
    box([131,185,-4],171,61,86,"slate");
    for(const x of [78,184]){
      rod([x,163,0],[x,109,0],9,"ceramic");
      rod([x,107,0],[x,127,0],13,"dark");
    }
    k.lathe([133,91,0],[[1,-84],[15,-82],[28,-67],[40,-43],[40,43],[28,67],[15,82],[1,84]],"glass",[1,0,0]);
    rod([51,91,0],[95,91,0],6,"steel");
    rod([94,75,0],[94,107,0],5,"slate");
    rod([163,91,0],[216,91,0],7,"chrome");
    k.beam([149,64,0],[177,118,0],9,33,"copper");
    const selector=v=>[65+2.5*(v-10),181,48];
    rod(selector(10),selector(62),3,"chrome");
    for(const v of q.xs)box([selector(v)[0],169,42],2,10,3,"ceramic");
    const lead=axis(k,q,"管電圧の設定",selector);box(lead,10,15,13,"hot");
    box([333,130,-7],196,168,74,"slate");
    box([333,104,34],182,98,7,"rubber");
    rule(k,[250,147,39],[412,147,39],14,2,8);
    box([317,182,33],138,38,8,"rubber");
    rule(k,[258,180,39],[378,180,39],10,5,8);
    const gate=[410,q.show?194:172,49];
    rod([410,166,35],[410,201,35],4,"chrome");box(gate,14,18,11,"red");
    k.mark("短波長端を走査",gate,"read");
    if(!q.show)return;
    k.arrow([100,91,11],[156,91,11],2.2,"glow");
    k.arrow([166,91,11],[233,126,23],1.8,"uv");
    const at=w=>250+162*w/140;
    const spectrum=(w,c,z)=>{
      const h=at(w);
      const pos=u=>[h+(418-h)*u,134-68*8*u*exp(1-8*u),z];
      k.path(steps(76,pos),1.7,c);return pos;
    };
    const v=sample(q),start=10*floor(v/10),fine=u=>258+12*(u-start);
    if(pin(q)!=null){
      spectrum(pin(q),"uv",41);box([at(pin(q)),139,42],3,11,3,"uv");
      if(pin(q)>=start&&pin(q)<start+10)box([fine(pin(q)),173,43],3,9,3,"uv");
    }
    const active=spectrum(v,"ray",44);
    k.ball(active(q.t),3.6,"chalk");
    box([at(v),137,47],4,14,3,"sun");
    box([at(start+5),150,40],162/14,3,2,"hot");
    box([fine(v),187,44],4,16,3,"sun");
  });

  solid("measure-mass-energy",(k,q)=>{
    // Equal containers initially balance. Only energy retained by the
    // right vessel changes its rest mass. Deflection is greatly magnified.
    const {box,rod}=k;
    k.view(0,13,[241,125,6],460);k.baseplate(239,219,431,156);
    box([241,189,-4],392,56,86,"slate");
    k.prism([[209,165],[241,54],[273,165]],-4,24,"steel");
    const n=q.show?sample(q)*ease(q.t):0,s=.132*n,a=s/142,c=sqrt(1-a*a);
    const end=d=>[241+d*142*c,54+d*s,19];
    rod(end(-1),end(1),4.2,"brass");cap(k,241,54,20,11,11,"chrome");
    for(const d of [-1,1]){
      const [x,y]=end(d);
      k.hoop([x,y+7,19],7,1.8,"brass");
      for(const sign of [-1,1])rod([x,y+14,19],[x+37*sign,y+46,19],1.6,"steel");
      box([x,y+65,14],83,43,54,"slate");
      box([x,y+65,44],71,33,5,"rubber");
      box([x,y+65,48],63,24,4,"dark");
      if(d>0&&n>0){
        const w=n*90/170;
        box([x-31+w/2,y+65,52],w,21,4,"sun");
      }
    }
    const E=[7200,4500,3600,10000,4800];
    const card=(_,i)=>[74+40*i,187,50];
    for(let i=0;i<5;i++){
      const [x]=card(0,i);
      box([x,187,42],30,40,7,"rubber");
      const w=E[i]*.003;
      box([x,203-w/2,48],14,w,5,"brass");
    }
    const p=axis(k,q,"エネルギーカード",card);
    box(p,33,39,8,"glass");box([p[0],205,59],34,6,8,"hot");
    box([326,188,42],125,42,7,"dark");
    rule(k,[273,189,47],[381,189,47],12,3,10);
    const catchPin=[410,q.show?195:174,56];
    cap(k,410,184,45,12,10,"rubber");rod([410,184,47],catchPin,4,"chrome");
    k.ball(catchPin,8,"red");k.mark("微量天びんを解除",catchPin,"read");
    if(q.show){
      box([273+.9*n,194,51],4,14,3,"glow");
      if(pin(q)!=null)box([273+.9*pin(q),181,52],3,12,3,"uv");
    }
  });

  solid("measure-nuclear-chain-reaction",(k,q)=>{
    // This is a purely mathematical branching display. Each cylinder
    // represents an expected value, not an integer number of events.
    const {box,rod}=k;
    k.view(13,15,[238,119,4],458);k.baseplate(241,220,434,152);
    box([257,191,-2],349,57,89,"slate");
    box([267,96,-34],307,132,19,"dark");
    const X=n=>143+49*n,Y=167,height=u=>.39*u;
    for(const v of [100,200]){
      const y=Y-height(v);
      rod([117,y,-17],[414,y,-17],1.7,v===200?"sun":"steel");
    }
    for(let n=0;n<=5;n++){
      const x=X(n);
      rod([x,Y,0],[x,39,0],17,"glass");
      for(const y of [Y,39])k.hoop([x,y,0],17,2,"chrome",[0,1,0]);
      if(n<5)k.arrow([x+12,185,47],[x+35,185,47],1.6,"ceramic");
      if(q.show||!n){
        const u=n?ease(clip(q.t*5-(n-1))):1;
        const h=height(100*q.x**n)*u;
        if(h>0)rod([x,Y,0],[x,Y-h,0],13,n===5?"glow":"blue");
      }
      if(pin(q)!=null)k.hoop([x,Y-height(100*q.reference.x**n),0],17,1.7,"uv",[0,1,0]);
    }
    box([72,126,-2],49,171,59,"slate");
    const pos=(_,i)=>[72,191-13.4*i,39];
    rod(pos(0,0),pos(0,10),4,"chrome");
    for(const v of q.xs){
      const y=pos(0,q.xs.indexOf(v))[1];
      box([60,y,30],v===1?20:11,v===1?3:1.6,3,v===1?"sun":"ceramic");
    }
    const grip=axis(k,q,"世代ごとの倍率",pos);
    box(grip,20,10,15,"hot");
    const lever=[133,q.show?204:185,56];
    cap(k,133,194,45,13,8,"rubber");rod([133,194,46],lever,4,"chrome");
    k.ball(lever,8,"red");k.mark("五世代を開始",lever,"read");
    // Last cylinder has a magnified comparator around twice the start.
    box([303,204,45],170,16,6,"rubber");
    box([303,204,50],2.5,16,2,"sun");
    if(q.show){
      const tip=(v,c,z)=>{
        if(abs(v-200)<=40)box([303+2*(v-200),204,z],3.8,12,3,c);
        else{
          const d=Math.sign(v-200);
          k.arrow([303+60*d,204,z],[303+81*d,204,z],1.65,c);
        }
      };
      if(pin(q)!=null)tip(pin(q),"uv",52);
      if(q.t>=1)tip(sample(q),"glow",55);
    }
  });
})(window.ProbeLab);
