/* Calorimetry, longitudinal and transverse disturbances, acoustics.
   Recordings use physical time windows. The replay position is normalised. */
(function(kit){
  "use strict";
  const {solid}=kit.spatial;
  const {pi,tau,rad,range,sample,mix,blend,limit,polar,flat,pin,axle,foot,ruler,arc,dial,film,bath,jar,thermo}=kit.measureWaveTools;

  solid("measure-calorimetry-mixing",(k,q)=>{
    k.view(12,17,[239,122,0],474);
    k.baseplate(240,222,438,157);
    const ref=q.reference,hot=q.x,temp=q.z;
    const x=m=>66+.49*m,drain=limit(q.t/.83);
    // Moving the divider conserves the full 500 g, even before opening
    // the two drains. Both charges fall in the same proportion.
    for(const u of [49,328]){
      foot(k,u,48,-32);
      k.rod([u,109,-32],[188,109,-32],4,"steel");
    }
    bath(k,[188.5,111,0],249,77,83,0);
    for(const [a,b,m] of [[66,x(hot),"haze"],[x(hot),311,"water"]]){
      k.box([(a+b)/2,107-32*(1-drain),0],b-a,64*(1-drain),76,m);
      k.box([(a+b)/2,107-64*(1-drain),38],b-a,2,2,m==="water"?"ray":"sun");
    }
    k.box([x(hot),68,0],6,78,79,"steel");
    const grip=m=>[x(m),28,2];
    k.box(grip(hot),22,10,61,"brass");
    if(ref)k.box([x(ref.x),67,43],3,72,4,"uv");
    k.box([x(hot),28,34],16,7,4,"dark");
    pin(k,q,"x","湯と水を分ける",m=>[x(m),28,36]);
    const heater=v=>[73,98-(v-40)*1.42,41];
    k.coil([83,93,11],[83,49,11],11,4,2.5,temp>50?"copper":"brass");
    k.rod([73,100,41],[73,40,41],3.3,"chrome");
    for(const t of q.zs)k.box(heater(t),17,1.8,6,"steel");
    k.box(heater(temp),29,11,20,"hot");
    pin(k,q,"z","湯の初温",heater);
    bath(k,[188.5,221,0],249,72,88,56*drain,"water");
    for(const [u,mass,c] of [[89,hot,"sun"],[288,500-hot,"ray"]]){
      k.rod([u,110,0],[u,141,0],7,"brass");
      if(drain>0&&drain<1)k.rod([u,141,0],[u,217-drain*56,0],.33*Math.sqrt(mass),c);
    }
    k.rod([89,125,0],[288,125,0],4,"steel");
    const tap=[188,125,42];
    axle(k,[188,125,23],10,48,"slate");
    k.box(tap,46,9,11,q.show?"mint":"brass",q.show?pi/2:0);
    k.mark("両方の弁を開く",tap,"read");
    foot(k,385,55,-30);
    k.box([386,118,-12],61,164,19,"slate");
    thermo(k,[379,181,3],126,q.show&&drain>0?(q.ys[0]-20)/60:null,ref?(ref.ys[0]-20)/60:null,"sun");
    k.rod([301,151,0],[301,212,0],3,"steel");
    k.path([[301,152,0],[335,152,0],[335,134,-15],[367,134,-15]],2.4,"dark");
  });

  solid("measure-u-tube-manometer",(k,q)=>{
    k.view(-9,12,[240,125,0],463);
    k.baseplate(240,222,424,132);
    const ref=q.reference,scale=1.85,level=105,l=192,r=351;
    const wanted=q.show?q.ys[0]*q.t:0;
    const rise=Math.min(35,wanted),fall=2*wanted-rise;
    const lip=level-scale*35;
    // Pressure stays applied after overflow. Once the right meniscus
    // reaches the lip, additional head appears on the left alone.
    const bend=(a,b)=>[[l,a,0],[l,185,0],...sample(12,u=>polar([l+17,185,0],17,pi*(1-u/2))),
      ...sample(12,u=>polar([r-17,185,0],17,pi*(1-u)/2)),[r,b,0]];
    k.path(bend(lip,lip),16,"glass");
    k.path(bend(level+fall*scale,level-rise*scale),12.5,"water");
    for(const x of [l,r]){
      k.hoop([x,lip,0],16,2.6,"chrome",[0,1,0]);
      k.box([x,level,19],46,2,3,"steel");
    }
    k.hoop([l,level+fall*scale,0],12.5,1.4,"ray",[0,1,0]);
    k.hoop([r,level-rise*scale,0],12.5,1.4,"ray",[0,1,0]);
    foot(k,273,59,-27);
    k.box([273,105,-22],126,162,9,"slate");
    ruler(k,[309,level-40*scale,-10],40*scale,8,true,2,23);
    ruler(k,[232,level,-10],50*scale,10,true,2,23);
    k.box([274,level,-14],98,2,3,"chrome");
    if(ref)k.box([306,level-ref.ys[0]*scale,0],33,3.3,4,"uv");
    if(q.show){
      k.box([321,level-wanted*scale,4],35,3,4,"sun");
      k.box([222,level+fall*scale,4],35,3,4,"sun");
    }
    jar(k,[403,221,0],23,63,Math.max(0,2*(wanted-rise)));
    if(wanted>35)k.path([[351,lip,0],[378,lip,0],[392,lip+6,0],[403,lip+19,0],[403,206,0]],2.5,"ray");
    const load=v=>[93,53+.119*(v-100),0];
    k.rod([93,206,0],[93,49,0],29,"glass");
    k.rod([93,208,0],[93,220,0],35,"slate");
    k.coil([93,194,0],load(q.x),19,7,2.8,"copper");
    k.rod(load(q.x),[93,load(q.x)[1]-11,0],27,"brass");
    k.rod(load(q.x),[93,load(q.x)[1]-29,0],7,"steel");
    k.box([93,load(q.x)[1]-29,0],68,9,31,"mint");
    pin(k,q,"x","加圧を調整",v=>[93,load(v)[1]-29,0]);
    k.path([[93,202,0],[145,202,0],[145,28,0],[192,28,0],[192,lip,0]],5,"steel");
    const valve=[145,96,12];
    axle(k,valve,16,20,"slate");
    k.box([145,96,23],11,31,9,q.show?"mint":"hot",q.show?0:pi/2);
    k.mark("左の弁を開く",valve,"read");
  });

  solid("measure-metal-specific-heat",(k,q)=>{
    k.view(-10,16,[240,127,0],462);
    k.baseplate(240,222,425,146);
    // A sealed shell has constant geometry and finish for every blind
    // sample. Heat exchange starts only when the sample is submerged.
    const ref=q.reference,rise=v=>.43*v,lower=limit(q.t/.42);
    const y=mix(56,202,lower);
    const at=v=>[131,214-rise(v),48];
    foot(k,93,23,-7);
    k.box([162,24,-6],162,13,31,"slate");
    axle(k,[217,25,9],16,21,"brass");
    const release=polar([217,25,21],13,tau*lower);
    k.rod([217,25,21],release,4,"steel");k.ball(release,8,"hot");
    k.mark("金属を下ろす",release,"read");
    const ratio=99*67/(165*96),depth=limit((y+8-217+rise(q.x))/(1-ratio),0,16);
    bath(k,[217,221,0],169,143,100,rise(q.x)+ratio*depth,"haze");
    k.rod([217,27,0],[217,y-9,0],1.6,"dark");
    k.box([217,y,0],99,16,67,"slate");
    k.box([217,y-7,0],99,2,68,"chrome");
    k.box([217,y+4,34],13,3,2,"brass");
    k.rod([131,87,47],[131,207,47],4,"steel");
    for(const v of q.xs)k.box(at(v),19,2,6,"chrome");
    k.box(at(q.x),36,10,19,"mint");
    pin(k,q,"x","水量を調整",at);
    k.rod([290,53,0],[290,212,0],3,"steel");
    k.path([[290,55,0],[368,55,-12],[368,74,-12]],2,"dark");
    foot(k,378,49,-29);
    k.box([374,123,-11],78,172,17,"slate");
    // 20–42 °C enlarged range on the calorimeter thermometer.
    const exchange=limit((q.t-.42)/.58);
    thermo(k,[365,191,5],132,q.show?exchange*(q.ys[0]-20)/22:null,ref?(ref.ys[0]-20)/22:null,"laser");
    if(ref)k.box([152,214-rise(ref.x),52],31,3.5,3,"uv");
  });

  solid("measure-heat-conduction",(k,q)=>{
    k.view(8,15,[240,121,0],472);
    k.baseplate(240,222,440,155);
    // A hot sleeve extends the first rod. A four-slot collet at the cold
    // end selects the second. The contact and temperature probe travel
    // together, independently of the rod in the collet.
    const ref=q.reference,L=5.4,a=73,b=a+L*q.x,c=b+L*q.z;
    const p=x=>[x,133,11];
    const join=v=>[a+L*v,149,37];
    k.box([58,151,11],34,138,69,"slate");
    k.box([67,130,11],16,77,81,"red");
    k.rod(p(a),p(b),13,"copper");
    k.rod(p(b),p(c),13,"steel");
    for(let i=5;i<q.x+q.z;i+=5)k.hoop(p(a+L*i),13.3,1,"dark",[1,0,0]);
    k.hoop(p(b),18,4,"brass",[1,0,0]);
    k.rod(p(b),join(q.x),5,"chrome");k.ball(join(q.x),9,"hot");
    pin(k,q,"x","高伝導棒を引く",join);
    k.box([c+10,132,11],23,56,55,"blue");
    k.box([c+10,177,11],20,84,37,"slate");
    // A preview of each physical replacement length is engraved on
    // the selector. Both rods share the same collar and cross-section.
    k.box([240,202,48],325,34,29,"slate");
    k.box([231,175,-10],325,17,9,"dark");
    k.rod([91,174,-9],[91,145,-34],4,"steel");
    const pick=(_,i)=>[112+83*i,191,57];
    for(const [i,v] of q.zs.entries()){
      const x=pick(v,i)[0];
      k.box([x,202,64],v*3.15,10,5,i===q.j?"ray":"steel");
      k.rod([x,211,64],[x,194,64],2.3,"chrome");
    }
    k.box(pick(q.z,q.j),26,8,19,"mint");
    pin(k,q,"z","低伝導棒の交換",pick);
    for(const x of [90,395])foot(k,x,56,-45);
    k.box([236,63,-37],365,92,10,"dark");
    k.box([b,86,-24],2.5,120,4,"brass");
    const detector=[b,105,11];
    k.rod([b,105,-29],detector,4,"steel");
    k.rod(detector,p(b),3,"brass");
    k.box(detector,23,16,23,q.show?"glow":"ceramic");
    k.mark("熱電対をつなぐ",detector,"read");
    const graph=(r,mat,z)=>{
      const m=a+r.x*L,n=m+r.z*L,h=28+68*r.x/(r.x+4*r.z);
      k.path([[a,28,z],[m,h,z],[n,96,z]],1.7,mat);
      k.ball([m,h,z],4.2,mat);
    };
    if(ref)graph(ref,"uv",-28);
    if(q.show){
      graph(q,"glow",-25);
      // The same power crosses any section; successive packets carry
      // equal amounts of energy in either material.
      const count=5;
      for(let i=0;i<count;i++){
        const u=(i/count+q.t*q.ys[0]/8)%1;
        k.ball([mix(a,c,u),133,25],3.7,"sun");
      }
      k.box([a+13*q.ys[0],175,-3],26*q.ys[0],7,5,"sun");
    }
    if(ref)k.box([a+26*ref.ys[0],175,4],3,17,5,"uv");
  });

  solid("measure-newton-cooling",(k,q)=>{
    k.view(10,17,[240,120,0],457);
    k.baseplate(240,222,415,148);
    const ref=q.reference,clock=[350,116,0];
    const at=v=>polar([350,116,9],68,tau*v/30-pi/2);
    foot(k,349,114,-37);
    axle(k,[350,116,-12],82,24,"slate");axle(k,clock,77,6,"rubber");
    k.hoop(clock,78,3.2,"steel");
    for(let j=0;j<30;j++){
      const p=at(j);
      k.rod(p,blend(p,clock,j%5?.105:.22),j%5?1:2,j%5?"steel":"chalk");
    }
    if(ref)k.ball(at(ref.x),5,"uv");
    k.rod(clock,at(q.x),3.1,"brass");k.ball(at(q.x),9,"hot");
    pin(k,q,"x","測定時刻を選ぶ",at);
    if(q.show)k.arrow([350,116,13],[...at(q.x*q.t).slice(0,2),13],1.9,"glow");
    axle(k,[350,116,13],7,9,"steel");
    const column=limit((q.t-.78)/(1-.78)),time=q.x*q.t;
    const T=q.show?22+(q.ys[0]-22)*.7**((time-q.x)/5):82;
    // The full-range witness thermometer reports tea temperature even
    // when the movable 45 °C sensor would still be out of range.
    k.lathe([129,221,0],[[0,0],[53,0],[58,5],[65,124],[59,124],[49,13],[0,13]],"ceramic");
    k.path([[73,117,0],[42,117,0],[36,132,0],[36,177,0],[69,182,0]],7,"ceramic");
    k.rod([129,206,0],[129,112,0],49,"wood",58);
    k.hoop([129,97,0],63,3,"brass",[0,1,0]);
    foot(k,228,45,-21);
    k.box([226,123,-11],57,159,13,"slate");
    thermo(k,[216,184,5],124,q.show?(T-22)/60:null,ref?(ref.ys[0]-22)/60:null);
    k.box([230,184-124*23/60,13],41,2,3,"ray");
    const probe=[133,26+41*column,0];
    k.rod(probe,[133,probe[1]+72,0],4,"steel");
    k.box(probe,29,19,26,q.show&&column===1?(T<=45?"mint":"hot"):"blue");
    k.path([probe,[170,probe[1],0],[188,25,-12],[226,25,-12],[226,49,-12]],2.5,"dark");
    k.mark("茶温を測る",probe,"read");
  });

  solid("measure-four-stroke-engine",(k,q)=>{
    k.view(-11,14,[240,118,0],465);
    k.baseplate(240,222,438,133);
    const ref=q.reference,a=2*tau*q.t;
    const centre=[112,172,0],pinX=112+27*Math.sin(a),pinY=172-27*Math.cos(a);
    const wrist=pinY-Math.sqrt(80**2-(pinX-112)**2),stroke=Math.min(3,Math.floor(q.t*4));
    k.box([112,199,-32],119,44,39,"slate");
    axle(k,[112,172,-17],42,16,"steel");
    k.hoop(centre,40,3,"brass");
    k.rod(centre,[pinX,pinY,0],7,"dark");
    k.beam([pinX,pinY,8],[112,wrist,8],8,13,"steel");
    axle(k,[pinX,pinY,8],8,25,"brass");
    k.rod([112,138,0],[112,36,0],41,"glass");
    k.rod([112,wrist+9,0],[112,wrist-9,0],39,"steel");
    k.hoop([112,wrist-5,0],39,2.2,"dark",[0,1,0]);
    axle(k,[112,wrist,16],6,38,"brass");
    k.rod([112,38,0],[112,29,0],45,"slate");
    if(q.show)k.rod([112,wrist-10,0],[112,38,0],37,["haze","glass","hot","smoke"][stroke]);
    for(const [i,s] of [-1,1].entries()){
      const x=112+s*20,open=q.show&&(i===0?stroke===0:stroke===3);
      const lift=open?9*Math.abs(Math.sin(a)):0;
      k.rod([x,12+lift,0],[x,37+lift,0],3.8,"chrome");
      k.rod([x,36+lift,0],[x,39+lift,0],10,i?"copper":"blue");
      k.path([[x,28,-8],[x+s*35,28,-8],[x+s*35,46,-8]],5,"steel");
    }
    k.rod([112,14,0],[112,42,0],5,"ceramic");
    const key=[45,120,24];
    k.path([[112,14,0],[45,14,0],[45,120,0]],2.7,"dark");
    axle(k,[45,120,9],14,30,"slate");
    k.box(key,11,29,8,q.show?"mint":"brass",q.show?.91:0);
    k.mark("エンジン始動",key,"read");
    const work=v=>[207,184-.8*(v-90),15];
    k.box([207,151,0],36,138,25,"slate");
    k.rod([207,103,15],[207,194,15],4,"steel");
    for(const v of q.zs)k.box(work(v),26,2,8,"steel");
    k.box(work(q.z),35,11,17,"hot");
    pin(k,q,"z","正味の仕事",work);
    const rotor=[357,143,4],at=v=>polar(rotor,56,.77*pi+1.46*pi*(v-1200)/1800);
    k.box([357,153,-32],125,134,58,"slate");
    axle(k,[357,143,-3],64,14,"dark");
    k.hoop(rotor,60,2.5,"chrome");
    for(const v of q.xs)k.rod(at(v),blend(at(v),rotor,.2),1.9,"steel");
    k.ball(at(q.x),9,"mint");
    k.rod(rotor,at(q.x),3,"brass");
    pin(k,q,"x","回転数を調整",at);
    axle(k,[357,143,12],33,13,"blue");
    for(let j=0;j<3;j++)k.rod([357,143,20],polar([357,143,20],29,a+j*tau/3),5,"steel");
    // One complete cycle takes two turns. The separate 0.20 s recorder
    // counts power strokes; pulse height encodes the work per cycle.
    const pulses=r=>u=>-.72+1.62*r.z/180*Math.max(0,Math.cos(tau*.2*u*r.ys[1]))**4;
    foot(k,350,47,-46);
    film(k,[245,53,-28],184,46,10,q.show?pulses(q):null,ref&&pulses(ref),q.t,170);
    k.box([257,152,-4],22,111,13,"dark");
    if(q.show)k.box([257,202-11*q.ys[0],5],12,22*q.ys[0],6,"glow");
    if(ref)k.box([257,202-22*ref.ys[0],9],23,3,5,"uv");
  });

  solid("measure-brownian-diffusion",(k,q)=>{
    k.view(-11,14,[238,123,0],469);
    k.baseplate(240,222,434,151);
    const ref=q.reference,radii=[1,.5,2,1.5];
    // A projector and four physical reels. The centred sample is paired
    // left/right and normalised to the actual second moment, not to its
    // furthest track. At intermediate frames the spread follows √time.
    foot(k,325,88,-37);
    k.box([317,88,-22],232,134,14,"slate");
    k.box([317,88,-13],217,119,5,"rubber");
    k.box([317,88,-9],2,110,3,"steel");
    if(ref)for(const d of [-1,1])k.box([317+d*18*ref.ys[0],88,-7],2.5,105,3,"uv");
    if(q.show){
      const samples=[.08,.17,.26,.34,.42,.54,.61,.77,.91,1.05,1.21,1.42,1.64,1.87];
      const rms=Math.sqrt(samples.reduce((a,v)=>a+v*v,0)/samples.length),width=18*q.ys[0]*Math.sqrt(q.t);
      for(const d of [-1,1]){
        for(const [j,a] of samples.entries()){
          k.ball([317+d*width*a/rms,43+((17*j+d*11+11)%90),-4],3,"glow");
        }
        k.box([317+d*width,90,-4],2.1,114,2.8,"sun");
      }
    }
    k.box([105,144,-9],133,24,71,"slate");
    k.box([105,178,-9],98,52,47,"steel");
    k.box([105,210,-9],110,22,55,"dark");
    foot(k,64,28,-21);
    k.rod([62,32,-16],[125,32,-16],7,"steel");
    k.rod([124,21,-6],[124,87,-6],19,"slate");
    k.rod([124,85,-6],[124,107,-6],14,"brass",8);
    k.box([119,124,-5],80,9,46,"glass");
    k.ball([124,117,-4],radii[q.i]*5,"mint");
    const shutter=[78,80,2];
    axle(k,shutter,16,25,"steel");axle(k,[78,80,16],10,7,"hot");
    k.mark("多重露光",[78,80,16],"read");
    for(let i=0;i<4;i++){
      const x=79+105*i;
      k.box([x,194,41],87,51,23,i===q.i?"blue":"slate");
      for(const s of [-1,1]){
        const a=[x+s*19,190,56];
        axle(k,a,15,9,"dark");k.hoop(a,14,1.5,"steel");
        k.rod(a,polar(a,12,i===q.i?tau*q.t:0),2.6,"brass");
      }
    }
    pin(k,q,"x",["映像 A","映像 B","映像 C","映像 D"][q.i],(_,i)=>[79+105*i,192,53]);
  });

  solid("measure-wave-types",(k,q)=>{
    k.view(9,15,[240,125,0],465);
    k.baseplate(240,222,441,126);
    const ref=q.reference,phase=tau*(1-q.t),f=v=>3*Math.sin(pi*v/2+phase);
    // A travelling transverse wave with stationary horizontal material
    // coordinates. Drag along the actual instantaneous string.
    const at=v=>[60+90*v,120-18*(q.show?f(v):0),0];
    for(const v of [0,4]){
      const x=at(v)[0];
      foot(k,x,43,-9);
      k.box([x,120,-12],16,139,17,"slate");
      k.box(at(v),21,21,25,"brass");
    }
    k.rod([60,120,-13],[420,120,-13],1.5,"steel");
    k.path(sample(84,u=>at(4*u)),2.5,"mint");
    for(const v of q.xs){
      const a=at(v);
      k.ball(a,v===q.x?10:4.8,v===q.x?"hot":"ceramic");
      k.box([a[0],199,0],3,8,7,"chrome");
    }
    pin(k,q,"x","結び目を選ぶ",at);
    k.box([240,204,0],375,9,11,"slate");
    for(const x of [105,372])k.box([x,214,0],19,13,14,"steel");
    if(ref){
      const x=60+90*ref.x,y=120-18*ref.ys[0];
      k.rod([x,120,-7],[x,y,-7],2.3,"uv");
      k.hoop([x,y,-5],9,2,"uv");
    }
    if(q.show){
      const a=at(q.x);
      k.arrow([a[0],120,10],[a[0],a[1],10],2,"sun");
      k.box([a[0],120,13],16,2,3,"sun");
    }
    foot(k,242,44,-35);
    k.box([242,43,-6],63,34,38,"slate");
    axle(k,[242,43,19],15,18,"chrome");
    axle(k,[242,43,30],11,7,q.show?"glow":"glass");
    k.mark("瞬間を撮る",[242,43,30],"read");
  });

  solid("measure-superposition",(k,q)=>{
    k.view(-9,12,[239,121,0],456);
    k.baseplate(240,222,421,127);
    const ref=q.reference,c=[135,117,0],phase=q.z*rad;
    k.box([135,147,-34],155,145,46,"slate");
    axle(k,[135,117,-16],89,31,"slate");axle(k,c,84,6,"rubber");
    k.hoop([135,117,5],85,3,"chrome");
    const freq=v=>polar([135,117,10],79,-v*rad);
    const gain=v=>polar([135,117,13],v*7,-phase);
    for(const s of q.zs)k.rod(freq(s),blend(freq(s),c,.14),1.7,"steel");
    k.rod(c,freq(q.z),3.5,"slate");
    k.ball(freq(q.z),9,"hot");
    pin(k,q,"z","位相を回す",freq);
    for(const s of q.xs)k.ball(gain(s),2.4,"chrome");
    k.ball(gain(q.x),7.3,"mint");
    pin(k,q,"x","偏心量を調整",gain);
    k.rod([135,117,14],[135,117,20],5,"brass");
    k.rod([135,117,21],[170,117,21],2.4,"ray");
    const lever=q.show?[155,186,17]:[110,174,17];
    k.rod([135,165,17],lever,3,"steel");k.ball(lever,10,"brass");
    k.mark("二輪をつなぐ",lever,"read");
    foot(k,340,78,-25);
    k.box([337,112,-10],190,165,22,"dark");
    k.box([337,112,2],176,151,4,"rubber");
    const origin=[337,112,10],a=-tau*q.t;
    if(ref)k.hoop(origin,6*ref.ys[0],1.45,"uv");
    if(ref&&ref.ys[0]===0)k.hoop(origin,4,1.6,"uv");
    if(q.show){
      const head=polar(origin,30,a),tip=polar(head,q.x*6,a-phase);
      k.arrow(origin,head,1.85,"ray");k.arrow(head,tip,1.8,"sun");
      if(q.ys[0]>0){
        k.hoop([337,112,6],q.ys[0]*6,1.45,"mint");
        k.arrow([337,112,15],[tip[0],tip[1],15],2.4,"glow");
      }
      k.ball([tip[0],tip[1],17],4.6,"glow");
    }
    axle(k,origin,3,6,"brass");
  });

  solid("measure-standing-wave",(k,q)=>{
    k.view(-11,13,[240,120,0],463);
    k.baseplate(240,222,436,137);
    const ref=q.reference,L=[1.2,.8,1.5,1],N=[3,1,5,2],n=N[q.i];
    const end=57+235*L[q.i],Y=97;
    for(const x of [57,end]){
      foot(k,x,35,-12);
      k.box([x,Y,-2],18,117,17,"slate");
      axle(k,[x,Y,9],11,18,"brass");
    }
    const mode=(i,u,m,z)=>[57+235*L[i]*u,Y-43*Math.sin(pi*N[i]*u)*m,z];
    if(ref){
      k.path(sample(80,u=>mode(ref.i,u,1,-17)),1.6,"uv");
      k.hoop(mode(ref.i,1,1,-17),6.5,1.7,"uv");
    }
    if(q.show)k.path(sample(80,u=>mode(q.i,u,-1,0)),1.35,"steel");
    k.path(sample(80,u=>mode(q.i,u,q.show?Math.cos(tau*q.t):0,8)),2.6,"mint");
    for(let j=1;j<n;j++){
      const x=57+(end-57)*j/n;
      k.ball([x,Y,8],5.5,"brass");
      k.box([x,153,1],3,12,8,"chrome");
    }
    k.box([240,158,0],388,9,11,"slate");
    for(let j=0;j<4;j++){
      const x=82+103*j;
      k.box([x,197,41],87,46,14,j===q.i?"blue":"slate");
      k.path(sample(40,u=>[x+(u-.5)*71,197+13*Math.sin(N[j]*pi*u),51]),1.55,"steel");
    }
    pin(k,q,"x",["写真 A","写真 B","写真 C","写真 D"][q.i],(_,j)=>[82+103*j,197,53]);
    const tongue=[57,52,17];
    axle(k,[57,52,3],13,25,"steel");k.ball(tongue,8,"hot");
    k.mark("振動を再現",tongue,"read");
    // An independent frequency strip distinguishes the same length
    // divided into different numbers of half wavelengths.
    k.box([258,31,-33],273,19,9,"dark");
    if(q.show)k.box([133+.58*q.ys[0],31,-25],1.16*q.ys[0],9,6,"sun");
    if(ref)k.box([133+1.16*ref.ys[0],31,-21],4,18,4,"uv");
    for(const x of [135,382])foot(k,x,31,-44);
  });

  function horn(k,[x,y,z],r,side=1){
    k.rod([x-r*.65*side,y,z],[x,y,z],r*.37,"slate",r);
    k.hoop([x,y,z],r,2.2,"chrome",[1,0,0]);
    k.rod([x-.4*r*side,y,z],[x+.05*r*side,y,z],.19*r,"brass",r*.58);
  }
  function microphone(k,[x,y,z],r=11,end=220){
    foot(k,x,y+11,z,10,end);
    k.rod([x,y+14,z],[x,y-9,z],r,"slate");
    k.ball([x,y-9,z],r,"steel");
    for(let i=-1;i<=1;i++)k.hoop([x,y+i*6,z],r,1.1,"dark",[0,1,0]);
  }
  function fork(k,x,y,z,h,w,a,mat="steel"){
    k.path([[x-w-a,y-h,z],[x-w,y-9,z],[x-w+8,y,z],[x+w-8,y,z],[x+w,y-9,z],[x+w+a,y-h,z]],4.2,mat);
    k.rod([x,y,z],[x,y+26,z],4,"brass");
  }

  solid("measure-doppler",(k,q)=>{
    k.view(-11,15,[240,127,0],469);
    k.baseplate(240,222,434,131);
    const ref=q.reference,ratio=q.show?1-q.x/q.ys[0]:0;
    // The measured ratio locates earlier wave centres. No direction,
    // motion or wavefront spacing appears in the unmeasured state.
    const x=124+q.t*ratio*280;
    k.box([236,199,0],378,6,61,"slate");
    for(const u of [68,397])k.box([u,211,0],21,21,49,"steel");
    for(const u of [-26,26]){
      axle(k,[x+u,184,14],12,11,"rubber");
      axle(k,[x+u,184,18],6,9,"chrome");
    }
    k.box([x,148,0],86,53,49,"blue");
    k.box([x,155,25],55,21,5,"dark");
    horn(k,[x+52,141,0],20);
    // A calibrated tone arm, with detents at the five emitted tones.
    const at=f=>[x-26,108-(f-200)*.113,0];
    k.rod([x-26,123,0],[x-26,28,0],4,"steel");
    for(const f of q.xs)k.box(at(f),22,2,7,"chrome");
    k.box(at(q.x),38,13,22,"hot");
    pin(k,q,"x","音の高さを調整",at);
    const mic=[411,140,0];
    microphone(k,mic,12,196);k.mark("路上で集音",mic,"read");
    if(q.show){
      const spacing=47*340/q.x;
      for(let n=0;n<16;n++){
        const radius=spacing*n+(.4*spacing+280*q.t)%spacing;
        if(radius*(1-ratio)>408-x-52)break;
        const c=[x+52-radius*ratio,141,0];
        arc(k,c,radius,-.215,.215,12,"ray",1.65);
      }
    }
    foot(k,308,60,-38);
    const read=v=>u=>Math.sin(tau*.008*u*v);
    film(k,[216,61,-28],186,57,8,q.show?read(q.ys[0]):null,ref&&read(ref.ys[0]),q.t,138);
  });

  solid("measure-beats",(k,q)=>{
    k.view(9,13,[240,126,0],472);
    k.baseplate(240,222,437,133);
    const ref=q.reference;
    // Show the envelope of two equal tones on a full one-second strip.
    // This is magnitude, so adjacent loud maxima are 1/|Δf| apart.
    const env=v=>u=>2*Math.abs(Math.cos(pi*v*u))-1;
    for(const [x,f] of [[86,438],[207,q.x]]){
      const d=q.show?3.5*Math.cos(tau*q.t*f*.01):0;
      k.box([x,204,0],87,33,62,"wood");
      k.box([x,186,0],95,7,76,"brass");
      fork(k,x,161,0,114,25,d);
      k.box([x,206,32],40,7,5,"dark");
      if(x===207){
        const at=v=>{
          const y=57+(v-428)*3.83;
          return [232+d*(152-y)/105,y,17];
        };
        for(const s of [-1,1]){
          const h=at(q.x)[1],offset=25+d*(152-h)/105;
          k.box([207+s*offset,h,0],19,14,19,"brass");
          k.rod([207+s*offset,h,0],[207+s*offset,h,16],3,"steel");
        }
        k.box(at(q.x),14,11,6,"mint");
        pin(k,q,"x","おもりを動かす",at);
      }
    }
    foot(k,146,150,-34);
    const grip=[147,142,12],head=q.show?[147,65,12]:[135,74,12];
    k.rod(grip,head,4.7,"wood");k.ball(head,12,"rubber");k.ball(grip,6,"brass");
    k.mark("両方をたたく",head,"read");
    foot(k,352,103,-23);
    film(k,[277,96,-9],148,103,10,q.show?env(q.ys[0]):null,ref&&env(ref.ys[0]),q.t,180);
    k.box([350,174,-8],167,29,13,"slate");
    for(let j=0;j<10;j++)k.box([286+14*j,174,2],8,14,5,q.show&&j<q.ys[0]?"sun":"dark");
    if(ref)k.box([279+14*ref.ys[0],174,7],3,24,4,"uv");
  });

  solid("measure-resonance-tube",(k,q)=>{
    k.view(-9,15,[240,123,0],471);
    k.baseplate(240,222,441,149);
    const ref=q.reference,L=[40,60,80,25,40,50],end=72+L[q.i]*4.2;
    const mouth=(_,i)=>[77+i*65,203-L[i]*.86,43];
    // Pick one of the real sample mouths below the large demonstration
    // tube. A brass plug is fitted only to the stopped pipes.
    for(let i=0;i<6;i++){
      const [x,y,z]=mouth(null,i);
      k.box([x,212,z],46,17,37,i===q.i?"blue":"slate");
      k.rod([x,203,z],[x,y,z],13,"glass");
      k.hoop([x,y,z],13,2.2,i===q.i?"glow":"steel",[0,1,0]);
      if(i>=3)k.rod([x,203,z],[x,193,z],14,"brass");
      else k.hoop([x,202,z],13,2,"chrome",[0,1,0]);
    }
    pin(k,q,"x","管を選ぶ",mouth);
    for(const x of [72,end]){
      foot(k,x,113,-17);
      k.hoop([x,78,-17],39,2.6,"chrome",[1,0,0]);
    }
    k.lathe([72,78,-17],[[39,0],[39,end-72],[36,end-72],[36,0]],"glass",[1,0,0]);
    if(q.i>=3)k.rod([68,78,-17],[77,78,-17],39,"brass");
    const mode=(i,u,a,z)=>[72+4.2*L[i]*u,78-29*a*(i<3?Math.cos(pi*u):Math.sin(pi*u/2)),z];
    if(ref){
      k.path(sample(48,u=>mode(ref.i,u,1,-32)),1.8,"uv");
      k.hoop([72+4.2*L[ref.i],78,-19],38,1.45,"uv",[1,0,0]);
    }
    if(q.show){
      k.path(sample(48,u=>mode(q.i,u,-1,-17)),1.45,"steel");
      k.path(sample(56,u=>mode(q.i,u,Math.cos(tau*q.t),-10)),2.4,"glow");
      k.ball([q.i<3?(72+end)/2:72,78,-8],5,"sun");
    }
    const spout=[end+21,46,-17];
    k.path([spout,[end+22,70,-17],[end+3,70,-17]],5,"steel");
    k.ball(spout,13,"hot");
    k.mark("基本音を吹く",spout,"read");
    k.box([240,22,-20],346,15,10,"dark");
    for(const x of [96,388])foot(k,x,22,-31);
    if(q.show)k.box([77+.38*q.ys[0],22,-13],.76*q.ys[0],7,5,"sun");
    if(ref)k.box([77+.76*ref.ys[0],22,-7],3,19,4,"uv");
  });

  solid("measure-reflection-boundary",(k,q)=>{
    k.view(11,14,[238,121,0],460);
    k.baseplate(240,222,429,136);
    const ref=q.reference,sequence=["FF","OF","FOO","OO","FOF"],route=sequence[q.i];
    const step=348/(route.length+1),height=8*[3,5,2,6,4][q.i];
    // Consecutive exposure windows. A square jaw means a fixed end.
    // A free-end ring can move on its vertical guide.
    k.box([239,91,-28],380,126,13,"dark");
    for(const x of [69,417])foot(k,x,106,-44);
    for(let i=0;i<5;i++){
      const x=83+77*i;
      k.box([x,196,24],66,48,42,i===q.i?"blue":"slate");
      for(const [j,s] of sequence[i].split("").entries()){
        const at=[x+17*(j-(sequence[i].length-1)/2),196,48];
        if(s==="O")k.hoop(at,6,1.9,"chrome");else k.box(at,11,11,6,"brass");
      }
    }
    pin(k,q,"x",["経路 A","経路 B","経路 C","経路 D","経路 E"][q.i],(_,i)=>[83+77*i,196,46]);
    const X=i=>65+step*i;
    let sign=1;
    for(let j=0;j<=route.length;j++){
      const live=q.show&&q.t*route.length>=j;
      const a=X(j)+8;
      k.rod([a,94,-13],[a+step-16,94,-13],1.5,"steel");
      if(!j||live)k.path(sample(36,u=>[a+(step-16)*u,94-sign*height*Math.sin(pi*u)**6,-7]),2.5,sign>0?"glow":"laser");
      if(j===route.length)break;
      const x=X(j+1),fixed=route[j]==="F";
      k.rod([x,47,-8],[x,139,-8],2.3,"chrome");
      if(fixed)k.box([x,94,-4],13,21,15,"brass");
      else{
        const y=94-(live?15*Math.sin(tau*q.t*route.length):0);
        k.rod([x,y-6,-8],[x,y+6,-8],8,"mint");
        k.hoop([x,y,-8],8,2.3,"chrome",[0,1,0]);
      }
      if(fixed)sign*=-1;
    }
    if(ref)k.rod([415,94,-11],[415,94-8*ref.ys[0],-11],3.7,"uv");
    if(q.show)k.ball([X(route.length)+step/2,94-8*q.ys[0],-2],q.t===1?5:0,"sun");
    k.box([50,90,-3],24,69,27,"steel");
    k.rod([50,57,-3],[50,31,-3],5,"chrome");k.ball([50,32,-3],12,"hot");
    k.mark("パルスを送る",[50,32,-3],"read");
  });

  solid("measure-sound-intensity",(k,q)=>{
    k.view(-13,16,[239,122,0],466);
    k.baseplate(240,222,444,154);
    const ref=q.reference,deck=n=>[74,201-34*n,23],mic=r=>[99+20*r,125,15];
    k.box([254,213,0],373,15,98,"slate");
    ruler(k,[99,204,42],320,16,false,4,15);
    for(let i=1;i<=5;i++){
      const y=deck(i)[1];
      k.box([74,y,0],48,32,46,i<=q.x?"blue":"dark");
      axle(k,[74,y,24],13,7,"rubber");
      k.hoop([74,y,28],11,1.7,i<=q.x?"chrome":"slate");
      axle(k,[74,y,27],5,5,i<=q.x?"brass":"slate");
    }
    k.box([74,193,0],56,24,62,"dark");
    pin(k,q,"x","音源を増減",deck);
    const location=mic(q.z);
    microphone(k,location,12,207);
    pin(k,q,"z","マイクを移動",mic);
    if(ref)k.box([mic(ref.z)[0],199,44],4,25,5,"uv");
    const plug=[119,178,16];
    k.box([120,187,0],33,36,43,"dark");
    axle(k,plug,12,18,"brass");k.ball([119,178,29],8,"hot");
    k.mark("試験音を出す",plug,"read");
    // Independent sources add in intensity. Each advancing front is
    // centred on the common array, not on a coherent interference node.
    if(q.show)for(let j=0;j<4;j++){
      const r=(j+.4+q.t)*q.z*20/5.4;
      arc(k,[99,125,11],r,-.22,.22,13,"ray",1.6);
    }
    foot(k,321,64,-38);
    k.box([315,60,-31],207,52,11,"dark");
    ruler(k,[227,48,-23],175,10,false,5);
    if(q.show){
      const w=7*(q.ys[0]-55);
      k.box([227+w/2,70,-22],w,9,5,"sun");
      k.box([227+w,57,-17],3,26,5,"glow");
      for(let n=0;n<q.ys[1];n++)k.box([234+12*n,83,-21],7,5,4,"ray");
    }
    if(ref)k.box([227+7*(ref.ys[0]-55),42,-17],3,19,4,"uv");
  });

  solid("measure-air-column-resonance",(k,q)=>{
    k.view(-10,13,[240,119,0],449);
    k.baseplate(240,222,408,142);
    // An archived run has the 425 Hz tuning fork and a different set
    // of stops. Its 80 cm wavelength must not inherit the modern 100 cm.
    const ref=q.reference,half=q.xs.includes(70)?40:50;
    const at=cm=>[272,46+2.02*cm,0],node=at(q.x)[1];
    jar(k,[225,221,0],43,175,216-node);
    k.box([272,node,0],29,13,41,"brass");
    k.hoop([225,node,0],45,3,"mint",[0,1,0]);
    foot(k,304,48,-9);
    ruler(k,[304,46,0],151.5,15);
    pin(k,q,"x","水面を上下",at);
    if(ref)k.box([304,at(ref.x)[1],6],22,3,3,"uv");
    const p=q.show?Math.cos(tau*q.t):0;
    const profile=(cm,u,weight,z)=>[225+33*weight*Math.sin(pi*cm*(1-u)/half),46+2.02*cm*u,z];
    if(ref)k.path(sample(54,u=>profile(ref.x,u,1,-16)),1.6,"uv");
    if(q.show){
      k.path(sample(56,u=>profile(q.x,u,-1,-11)),1.4,"steel");
      k.path(sample(56,u=>profile(q.x,u,p,6)),2.35,"glow");
      for(const d of [-1,1])k.ball([225+33*d*q.ys[0],46,8],4.5,"sun");
      k.ball([225,node,8],5,"sun");
    }
    // A horizontal tuning fork radiates into the opening. The fork
    // mount stands free of the tube and can be struck at its own handle.
    foot(k,97,47,-21);
    k.rod([97,44,-21],[146,28,0],6,"brass");
    for(const d of [-1,1])k.rod([146,28,d*12],[222,28,d*(12+2*p)],4,"chrome");
    k.rod([146,28,-12],[146,28,12],5,"steel");
    const h=[126,74,19];
    k.rod(h,[97,74,-21],4,"steel");
    k.rod(h,[162,40,18],3.8,"wood");k.ball([162,40,18],9,"hot");
    k.mark("音叉をたたく",h,"read");
    foot(k,383,109,-13);
    k.box([383,114,-1],39,149,18,"dark");ruler(k,[381,53,12],120,10);
    if(q.show)k.rod([411,173-120*q.ys[0],17],[383,173-120*q.ys[0],17],5,"sun",0);
    if(ref)k.rod([352,173-120*ref.ys[0],17],[376,173-120*ref.ys[0],17],5,"uv",0);
  });

  solid("measure-string-wave-speed",(k,q)=>{
    k.view(10,16,[240,119,0],468);
    k.baseplate(240,222,440,151);
    // The straight 1 m section is sampled after 3 ms. Even the fastest
    // pulse is still on its first pass, before reflection at the pulley.
    const ref=q.reference,wire=Math.sqrt(q.x),origin=65,end=388,L=end-origin;
    foot(k,origin,86,-7);foot(k,end,90,-23);
    k.box([origin,91,0],23,75,37,"slate");
    axle(k,[388,104,0],24,21,"slate");
    k.hoop([388,104,11],23,3,"chrome");
    axle(k,[388,104,10],7,14,"brass");
    const u=q.show?.003*q.ys[0]*q.t:0;
    const shape=t=>Math.max(0,1-Math.abs(t-u)/.046);
    k.path(sample(145,s=>[origin+s*L,80-(q.show?35*Math.sin(shape(s)*pi/2)**2:0),0]),.9+wire,"mint");
    arc(k,[388,104,0],24,-pi/2,0,12,"mint",.9+wire);
    k.rod([412,104,0],[412,128,0],.9+wire,"mint");
    const weight=v=>[412,127+.81*v,8];
    k.rod([412,127,0],[412,130+.81*q.z,0],4,"steel");
    for(let j=0;j<q.z/5;j++){
      const y=127+j*4.05;
      k.rod([412,y,0],[412,y+3.8,0],19,j%2?"brass":"copper");
    }
    k.box(weight(q.z),45,7,25,"hot");
    pin(k,q,"z","張力を調整",weight);
    ruler(k,[origin,132,0],L,20,false,5,14);
    if(q.show)k.box([origin+u*L,125,7],3,29,5,"sun");
    if(ref)k.box([origin+.003*ref.ys[0]*L,136,8],4,22,5,"uv");
    const bobbin=(_,i)=>[92+i*62,186,25];
    for(let i=0;i<5;i++){
      const [x,y,z]=bobbin(null,i);
      k.box([x,211,z],49,19,47,"slate");
      k.rod([x,y+18,z],[x,y-18,z],17+Math.sqrt(q.xs[i]),i===q.i?"mint":"steel");
      for(const s of [-1,1])k.rod([x,y+s*18,z],[x,y+s*14,z],24,"wood");
      for(let j=0;j<3;j++)k.hoop([x,y+9*j-9,z],18+Math.sqrt(q.xs[i]),.8+Math.sqrt(q.xs[i]),"brass",[0,1,0]);
    }
    pin(k,q,"x","弦を交換",(v,i)=>[bobbin(v,i)[0],186,43+Math.sqrt(v)]);
    const pick=[65,53,18];axle(k,pick,11,21,"brass");
    k.rod(pick,[75,80,9],3,"steel");k.mark("弾いて計時",pick,"read");
  });

  solid("measure-sound-properties",(k,q)=>{
    k.view(-10,14,[234,119,0],459);
    k.baseplate(240,222,416,135);
    const ref=q.reference,selector=[140,134,12];
    k.box([140,170,-28],161,100,39,"dark");
    axle(k,[140,134,-15],86,17,"slate");
    axle(k,[140,134,-4],78,7,"rubber");
    const tip=n=>polar(selector,75,pi+(n-1)*pi/6);
    for(const n of q.xs){
      const p=tip(n);
      axle(k,[p[0],p[1],1],8,11,"steel");
      axle(k,[p[0],p[1],6],5,4,"dark");
    }
    const head=tip(q.x);
    k.rod(selector,head,4.8,"chrome");k.ball(head,9,"mint");
    axle(k,selector,16,17,"brass");
    pin(k,q,"x","倍音を選ぶ",tip);
    const port=[144,180,17];
    axle(k,[144,180,7],17,16,"dark");
    k.box(port,26,11,10,q.show?"glow":"hot",q.show?0:pi*.35);
    k.mark("試料を分析",port,"read");
    foot(k,335,92,-31);
    k.box([332,109,-14],188,161,16,"slate");
    // Other bins are closed. No guessed harmonic or full input waveform
    // may appear for a blind sample. A measured zero has a baseline pip.
    const x=n=>257+(n-1)*25;
    for(const n of q.xs)k.box([x(n),109,-2],17,132,9,"rubber");
    if(ref)k.box([x(ref.x),174-129*ref.ys[0],7],21,4,4,"uv");
    if(q.show){
      const h=129*q.ys[0]*q.t;
      k.box([x(q.x),174-h/2,5],12,h,6,"mint");
      k.box([x(q.x),174-h,10],17,3.5,5,"sun");
      k.box([241+q.t*181,109,13],2,137,3,"ray");
    }
    k.box([x(q.x),181,6],18,5,7,"brass");
  });

  solid("measure-echo-ultrasound",(k,q)=>{
    k.view(-10,15,[240,121,0],475);
    k.baseplate(240,222,432,133);
    const ref=q.reference,at=d=>[74+7.67*d,144,0];
    k.box([243,193,0],379,16,47,"slate");
    ruler(k,[74,195,25],345.15,15,false,5);
    for(const x of [74,405])k.box([x,211,0],27,20,37,"steel");
    k.box([54,141,0],27,87,55,"steel");
    for(const [j,y] of [121,160].entries()){
      k.rod([58,y,0],[74,y,0],17,"slate");
      k.hoop([74,y,0],15,2.6,j?"mint":"brass",[1,0,0]);
    }
    k.box(at(q.x),9,98,75,"chrome");
    k.box([at(q.x)[0],188,0],35,9,66,"blue");
    k.box([at(q.x)[0],144,39],12,27,7,"brass");
    pin(k,q,"x","反射板を移動",v=>[at(v)[0],144,42]);
    if(ref)k.box([at(ref.x)[0],187,34],4,22,4,"uv");
    const sensor=[57,123,24];
    axle(k,sensor,10,15,"hot");
    k.mark("超音波を送る",sensor,"read");
    // Separate tracks represent the outbound and returning pulse.
    // The clock includes both paths. Exactly 2.00 ms is detectable.
    const time=ms=>107+107*ms;
    for(const x of [115,383])foot(k,x,55,-41);
    k.box([260,52,-30],331,58,17,"dark");
    k.box([214,53,-18],214,33,6,"slate");
    for(let j=0;j<=14;j++)k.box([time(.2*j),71,-12],1.7,j%5?6:13,5,"steel");
    k.box([time(2),51,-11],3,45,4,"ray");
    if(ref)k.box([time(ref.ys[0]),47,-6],3,37,5,"uv");
    if(q.show){
      const out=q.t<.5,ms=q.ys[0],h=out?121:160;
      const x=74+7.67*q.x*(out?2*q.t:2-2*q.t);
      k.hoop([x,h,0],18,2.9,out?"sun":"ray",[1,0,0]);
      k.rod([74,h,0],[x,h,0],1.5,out?"brass":"blue");
      k.box([time(ms*q.t),47,0],4,32,6,ms<2?"laser":"glow");
      if(q.t>.87)axle(k,[57,160,30],8,8,ms<2?"rubber":"glow");
    }
  });

  solid("measure-seismic-waves",(k,q)=>{
    k.view(11,13,[238,123,0],473);
    k.baseplate(240,222,438,151);
    const ref=q.reference,f=q.x,a=tau*q.t;
    const G=q.ys?.[0]||0;
    const phase=Math.atan2(.15*f,1-(f/2)**2)-Math.atan(.15*f);
    // Absolute displacement transfer from the moving base to the roof:
    // (1 + i·2ζr)/(1 − r² + i·2ζr). The peak ruler compares magnitudes.
    const dx=q.show?12*Math.sin(a):0,dr=q.show?12*G*Math.sin(a-phase):0;
    const u=s=>206+mix(dx,dr,s),y=s=>188-136*s;
    k.box([206,211,0],182,20,96,"dark");
    for(const x of [145,183,221,259])axle(k,[x,200,0],7,86,"steel");
    k.box([u(0),188,0],159,12,93,"blue");
    for(const s of [-1,1])for(const d of [-1,1])k.rod([u(0)+s*32,y(0),d*26],[u(1)+s*32,y(1),d*26],3,"steel");
    for(let j=1;j<=5;j++)k.box([u(j/5),y(j/5),0],86,7,67,j===5?"brass":"ceramic");
    k.box([u(1),42,0],14,15,16,"hot");
    // A stepped drive pulley has one sheave per test frequency. With
    // fixed motor speed the belt speed is proportional to its radius.
    const v=(value,index)=>[68,181-13*index,0];
    k.box([68,136,-17],56,169,35,"slate");
    k.rod([68,42,0],[68,193,0],3,"steel");
    for(const [i,x] of q.xs.entries()){
      const y=v(x,i)[1];
      k.rod([68,y-5,0],[68,y+5,0],7.25*x,"steel");
    }
    const h=v(f,q.i)[1];
    k.hoop([68,h,0],7.25*f,2.4,"brass",[0,1,0]);
    k.box([68,h,24],47,10,11,"hot");
    pin(k,q,"x","振動数を選ぶ",(_,i)=>[68,181-13*i,24]);
    k.path([[68+7.25*f,h,0],[105,h,0],[105,183,0],[u(0)-80,183,0]],3,"chrome");
    axle(k,[115,184,22],19,18,"dark");
    k.rod([115,184,34],polar([115,184,34],15,a),4,"brass");
    k.mark("振動台を始動",[115,184,34],"read");
    for(const s of [-1,1]){
      if(ref)k.box([206+s*12*ref.ys[0],25,0],3,12,5,"uv");
      if(q.show)k.box([206+s*12*G,30,7],3,13,7,"sun");
    }
    foot(k,376,68,-43);
    const wave=r=>v=>{
      const lag=Math.atan2(.15*r.x,1-(r.x/2)**2)-Math.atan(.15*r.x);
      return r.ys[0]/3.6*Math.sin(tau*r.x*v-lag);
    };
    film(k,[315,89,-29],113,91,4,q.show?wave(q):null,ref&&wave(ref),q.t,89);
    // Expanded follower resolves the nearly equal peaks around 2 Hz.
    k.box([369,174,-28],140,39,14,"slate");
    ruler(k,[313,174,-17],112,10,false,5);
    if(G>=3.38)k.box([313+560*(G-3.38),185,-11],3,17,5,"sun");
    if(ref&&ref.ys[0]>=3.38)k.box([313+560*(ref.ys[0]-3.38),163,-11],3,17,5,"uv");
    k.box([206,27,-6],121,17,4,"dark");
    foot(k,276,27,-48);
    k.rod([276,27,-48],[263,27,-6],3.6,"steel");
  });

  solid("measure-seismic-triangulation",(k,q)=>{
    k.view(-6,10,[240,119,0],463);
    k.baseplate(240,222,431,118);
    const ref=q.reference,at=(x,y)=>[78+23*x,210-23*y,10];
    const corner=(i,j)=>[...at(q.xs[i],q.zs[j]),i,j];
    k.box([147,117,-12],177,206,18,"slate");
    k.box([147,118,0],148,193,7,"dark");
    for(let i=0;i<=6;i++)k.box([78+i*23,118,5],1.2,184,1.8,"slate");
    for(let i=0;i<=8;i++)k.box([147,210-i*23,5],138,1.2,1.8,"slate");
    const start=at(q.x,q.z);
    if(ref)k.hoop(at(ref.x,ref.z),10,2,"uv");
    const stations=[[0,0],[6,0],[0,8]],t=3*q.t;
    const distance=(p,x,y)=>Math.hypot(x-p.x,y-p.z);
    foot(k,355,101,-36);
    k.box([352,116,-16],180,177,14,"slate");
    for(const [i,[x,y]] of stations.entries()){
      const p=at(x,y),r=distance(q,x,y),Y=60+56*i;
      axle(k,p,9,15,["blue","brass","mint"][i]);
      if(q.show)k.rod(start,p,1.5,"steel");
      k.box([350,Y,-7],160,42,5,"rubber");
      k.box([350,Y,-4],148,1.5,2,"steel");
      for(let j=0;j<7;j++)k.box([277+j*24,Y,-4],1.2,30,2,"dark");
      k.box([269,Y,-3],5,31,4,["blue","brass","mint"][i]);
      if(ref){
        const d=distance(ref,x,y);
        k.box([277+12*d,Y-15,0],8*d,3,4,"uv");
      }
      // P at r/6 and S at r/3 seconds. The horizontal separation is
      // therefore r/6. The first reading compares the top two separations.
      if(q.show)for(const [speed,c] of [[6,"ray"],[3,"sun"]]){
        const arrival=r/speed;
        // The moving marker ends at arrival. The timing trace retains
        // both picks without painting two balls on the same station.
        if(t<arrival)k.ball(blend(start,p,t/arrival),3.6,c);
        else{
          const x=277+48*arrival;
          k.path([[x-4,Y,1],[x-2,Y-11,1],[x+1,Y+12,1],[x+5,Y,1]],1.7,c);
        }
      }
    }
    k.ball(start,8,"red");
    k.pad("震源を移動",start,"xz",[corner(0,0),corner(4,0),corner(4,6),corner(0,6)]);
    const mallet=[45,138,26];
    k.box([46,162,0],18,119,13,"slate");
    k.rod([46,165,0],mallet,4.8,"wood");axle(k,mallet,13,26,"hot");
    k.mark("打撃を加える",mallet,"read");
  });

  solid("measure-string-harmonic-spectrum",(k,q)=>{
    k.view(10,14,[240,121,0],463);
    k.baseplate(240,222,436,137);
    const ref=q.reference,n=q.x/100,x0=55,L=285,y=97;
    for(const x of [x0,x0+L]){
      foot(k,x,61,-25);
      k.box([x,y,0],16,131,25,"slate");axle(k,[x,y,15],10,22,"brass");
    }
    const at=(u,g)=>[x0+u*L,y-45*Math.sin(pi*n*u)*g,14];
    k.rod([x0,y,0],[x0+L,y,0],1.1,"steel");
    if(q.show)k.path(sample(120,u=>at(u,-1)),1.4,"slate");
    k.path(sample(151,u=>at(u,q.show?Math.cos(tau*q.t):0)),2.6,"glow");
    for(let i=1;q.show&&i<n;i++)k.ball([x0+L*i/n,y,14],3.2,"ceramic");
    // The pickup is fixed at 1/3 m; the string moves through its gate.
    const sensor=x0+L/3;
    foot(k,sensor,30,-33);
    k.rod([sensor,30,-33],[sensor,30,17],4,"steel");
    k.box([sensor,97,24],3,137,5,"brass");
    k.box([sensor,30,23],38,20,31,"blue");
    k.mark("振動を検出",[sensor,30,38],"read");
    if(q.show)for(const sign of [-1,1])k.box([sensor,y+sign*45*q.ys[0],29],22,3.4,5,"sun");
    if(ref)for(const sign of [-1,1])k.box([sensor+16,y+sign*45*ref.ys[0],24],11,3,5,"uv");
    // A drive wheel has one detent per allowed mode.
    foot(k,400,111,-29);
    const wheel=[400,109,5],pinAt=f=>polar(wheel,43,pi*(.75+1.5*(f-100)/700));
    axle(k,[400,109,-8],51,25,"slate");k.hoop(wheel,48,2.6,"chrome");
    for(const f of q.xs)k.rod(pinAt(f),blend(pinAt(f),wheel,.22),1.8,"ceramic");
    k.rod(wheel,pinAt(q.x),3.7,"brass");k.ball(pinAt(q.x),9.5,"hot");
    pin(k,q,"x","励振周波数",pinAt);
    k.box([221,192,21],306,51,17,"slate");
    for(let i=1;i<=8;i++){
      const x=90+(i-1)*37;
      k.box([x,192,31],17,38,4,"dark");
      if(q.show&&i===n)k.box([x,209-17*q.ys[0],37],13,34*q.ys[0],5,"mint");
      if(ref&&i===ref.x/100)k.box([x,209-34*ref.ys[0],41],21,4,4,"uv");
      if(i===n)k.box([x,211,41],21,4,4,"sun");
    }
  });

  solid("measure-noise-barrier",(k,q)=>{
    k.view(-13,17,[240,126,0],466);
    k.baseplate(240,222,438,156);
    const ref=q.reference,home=r=>[67+8.64*r,154,14];
    k.box([236,212,0],403,15,98,"slate");
    k.box([54,155,0],35,99,54,"blue");
    horn(k,[73,128,0],21);
    const house=home(q.x),x=house[0];
    k.box([x,177,0],48,56,53,"ceramic");
    k.prism([[x-29,151],[x+29,151],[x,129]],0,61,"copper");
    k.box([x,172,28],22,17,4,"blue");
    k.box([x,193,29],13,23,4,"wood");
    pin(k,q,"x","中庭を移す",home);
    ruler(k,[67,211,51],345.6,8,false,2,12);
    if(ref)k.box([home(ref.x)[0],210,57],3,18,5,"uv");
    // One barrier tile represents one supplied attenuation increment.
    // The cost is computed independently of the residual sound pressure.
    const rail=v=>[109,162-v*5.9,33];
    k.box([109,183,0],21,43,79,"dark");
    for(let i=0;i<q.z/2;i++)k.box([109,156-11.8*i,0],14,10.7,76,i%2?"steel":"slate");
    k.box(rail(q.z),25,10,23,"brass");
    pin(k,q,"z","遮音板を積む",rail);
    if(q.show){
      const factor=10**((q.ys[0]-80)/20);
      k.path(sample(35,u=>[73+30*u,127-21*Math.sin(tau*(u-q.t)),0]),1.7,"sun");
      k.path(sample(100,u=>[118+(x-137)*u,127-21*factor*Math.sin(tau*(u*3-q.t)),0]),1.7,"ray");
    }
    foot(k,305,68,-36);
    k.box([307,68,-25],239,84,14,"dark");
    ruler(k,[199,57,-15],210,15,false,5);
    const meter=v=>199+7*(v-45);
    if(q.show){
      k.box([meter(q.ys[0]),57,-9],4,22,4,"glow");
      const a=q.x-10,b=q.ys[1]-a;
      k.box([199+1.36*a,91,-13],2.72*a,10,4,"blue");
      k.box([199+2.72*a+1.36*b,91,-13],2.72*b,10,4,"hot");
    }
    if(ref){
      k.box([meter(ref.ys[0]),48,-7],4,15,4,"uv");
      k.box([199+2.72*ref.ys[1],91,-7],4,16,4,"uv");
    }
    axle(k,[54,171,32],13,12,"brass");
    k.box([54,171,40],21,8,7,"mint",q.show?pi/2:0);
    k.mark("音源を鳴らす",[54,171,40],"read");
  });

  solid("measure-resonance-tube-sound-speed",(k,q)=>{
    k.view(11,12,[240,125,0],474);
    k.baseplate(240,222,432,158);
    const ref=q.reference,lip=45,origin=51,scale=4.5;
    // The worn scale is fixed relative to the tube; a reading need not
    // equal the effective acoustic length. The sample speed is never a
    // selectable part. No resonant level is set before the measurement.
    const h=q.show?mix(lip+3,origin+scale*q.ys[0],q.t):lip+3;
    jar(k,[353,221,0],45,221-lip,216-h);
    ruler(k,[418,origin,0],157.5,14,true,2,21);
    k.box([418,46,0],23,11,7,"slate");
    k.rod([397,46,0],[419,46,0],3.2,"brass");
    if(ref)k.box([414,origin+scale*ref.ys[0],9],41,3.4,4,"uv");
    if(q.show){
      k.box([393,h,9],54,3,5,"sun");
      const u=limit((q.t-.5)/.5);
      k.path(sample(39,s=>[353+30*u*Math.cos(s*pi/2)*Math.cos(2*tau*q.t),mix(lip,h,s),3]),2.3,"glow");
      k.ball([353,h,3],5,"sun");
    }
    // Six forks at their own length setting. For equal rectangular
    // prongs of common material f varies inversely with length squared.
    const height=f=>82*Math.sqrt(250/f);
    const pick=(f,i)=>[57+40*i,186-height(f),0];
    k.box([158,207,0],243,26,55,"slate");
    for(const [i,f] of q.xs.entries()){
      const x=pick(f,i)[0];
      fork(k,x,186,0,height(f),11,q.show&&q.i===i?2*Math.sin(tau*q.t):0,q.i===i?"brass":"steel");
    }
    pin(k,q,"x","音叉を選ぶ",pick);
    foot(k,242,30,-38);
    k.rod([242,28,-29],[279,28,0],6,"slate");
    const d=q.show?2*Math.cos(tau*q.t):0;
    for(const side of [-1,1])k.rod([279,28,side*10],[279+height(q.x),28,side*(10+d)],3.8,"brass");
    k.rod([279,28,-10],[279,28,10],4,"brass");
    const lever=[236,69,23];
    k.rod([231,65,-33],lever,4,"steel");
    k.rod(lever,[288,41,18],4,"wood");k.ball([288,41,18],11,"hot");
    k.mark("水位を掃引",lever,"read");
  });

  solid("measure-ripple-tank",(k,q)=>{
    k.view(-10,53,[241,144,0],470);
    k.baseplate(240,211,426,286);
    const ref=q.reference,theta=q.x*rad,c=[240,143,0];
    bath(k,[240,210,0],415,75,270,62,"haze");
    k.box([240,191,-65],408,34,130,"slate");
    k.box([240,204,65],408,5,130,"blue");
    k.box([240,141,0],405,3,2,"chrome");
    k.box([240,140,0],2,2,248,"slate");
    const source=a=>[240-105*Math.sin(a*rad),137,-105*Math.cos(a*rad)];
    const src=source(q.x),tangent=[Math.cos(theta),0,-Math.sin(theta)];
    const shift=(p,r)=>p.map((v,j)=>v+tangent[j]*r);
    k.path(sample(28,u=>source(5+50*u)),1.7,"steel");
    k.rod(shift(src,-34),shift(src,34),5,"brass");
    k.ball(src,7,"mint");
    pin(k,q,"x","造波板を回す",source);
    // Plane-wave phase contours clipped separately on both sides. With
    // a shared frequency the crest spacing must grow by 20/12.
    function crests(dx,dz,spacing,lo,hi,colour){
      for(let n=-13;n<=13;n++){
        const phase=(n+q.t)*spacing;
        let a=-300,b=300;
        for(const [p,v,min,max] of [[dx*phase,dz,-197,197],[dz*phase,-dx,lo,hi]]){
          if(Math.abs(v)<1e-8){if(p<min||p>max)b=a-1;continue;}
          const r=(min-p)/v,s=(max-p)/v;
          a=Math.max(a,Math.min(r,s));b=Math.min(b,Math.max(r,s));
        }
        const point=t=>[240+dx*phase+t*dz,138,dz*phase-t*dx];
        if(b>a+1)k.rod(point(a),point(b),1.4,colour);
      }
    }
    const out=r=>{
      const y=r.ys[0],a=r.x*rad;
      return y<=1?[y,Math.sqrt(1-y*y)]:[Math.sin(a),-Math.cos(a)];
    };
    const dest=(r,length)=>{const [x,z]=out(r);return [240+x*length,133,z*length];};
    if(ref)k.arrow(c,dest(ref,106),1.8,"uv");
    if(q.show){
      const [x,z]=out(q),transmit=q.ys[0]<=1;
      crests(Math.sin(theta),Math.cos(theta),18,-126,-1,"ray");
      crests(x,z,transmit?30:18,transmit?1:-126,transmit?126:-1,transmit?"glow":"sun");
      k.arrow(src,c,2.5,"steel");k.arrow(c,dest(q,117),2.9,transmit?"mint":"hot");
    }
    k.box([71,124,-91],39,37,56,"slate");
    k.rod([71,139,-91],[71,174,-91],9,"steel");
    k.rod([71,124,-91],src,3,"steel");
    k.rod([71,110,-91],[71,95,-91],11,"hot");
    k.mark("波を起こす",[71,95,-91],"read");
  });

  solid("measure-sound-interference",(k,q)=>{
    k.view(-10,13,[240,114,0],475);
    k.baseplate(240,222,438,118);
    const ref=q.reference,x=75,scale=1.45;
    const grip=cm=>[191,135+cm*scale/2,0];
    for(const y of [70,118]){
      horn(k,[x,y,0],16);
      k.box([53,y,0],29,36,42,"blue");
    }
    foot(k,54,54,-8);
    const joint=[333,94,0];
    // Raising or lowering the U changes two straight segments. Both
    // paths include the same collectors, elbows and end corrections.
    for(const side of [-1,1]){
      const y=94+side*24,turn=side===1?grip(q.x)[1]:53;
      const path=[[x,y,0],[119,y,0],[119,turn,0],[263,turn,0],[263,y,0],[308,y,0],joint];
      k.path(path,2,"glass");
      for(let j=1;j<path.length;j++){
        k.rod(path[j-1],path[j],8,"glass");
        if(j<path.length-1)k.ball(path[j],8.4,"haze");
      }
      if(q.show){
        let start=0;
        for(let i=1;i<path.length;i++){
          const length=Math.hypot(path[i][0]-path[i-1][0],path[i][1]-path[i-1][1]);
          for(let n=-1;n<4;n++){
            const d=(n+q.t)*100*scale-start;
            if(d>=0&&d<length)k.ball(blend(path[i-1],path[i],d/length),5.7,side>0?"sun":"ray");
          }
          start+=length;
        }
      }
    }
    for(const x of [119,263]){
      k.hoop([x,125,0],10,2.7,"steel",[0,1,0]);
      k.hoop([x,61,0],10,2.7,"steel",[0,1,0]);
    }
    k.box(grip(q.x),43,23,23,"brass");
    k.ball([191,grip(q.x)[1],14],8,"mint");
    pin(k,q,"x","管路を伸縮",grip);
    if(ref)k.box([240,grip(ref.x)[1],21],41,3,4,"uv");
    for(const x of [114,266,332])foot(k,x,94,-16);
    axle(k,joint,15,22,"steel");
    k.rod(joint,[379,93,0],4,"slate");
    foot(k,388,92,-30);
    dial(k,[390,88,10],52,q.show?q.ys[0]/100:null,ref?ref.ys[0]/100:null,10);
    // The receiver records pressure. The dial above reports intensity
    // (the square), and stays at zero for a half-wavelength detour.
    const curve=r=>u=>Math.cos(pi*r.x/100)*Math.sin(tau*2*u+pi*r.x/100);
    film(k,[319,174,0],109,47,4,q.show?curve(q):null,ref&&curve(ref),q.t);
    const trigger=[59,162,21];
    k.box([55,164,0],35,43,31,"slate");axle(k,trigger,11,14,"hot");
    k.mark("同位相で発音",trigger,"read");
  });

  solid("measure-sound-vacuum",(k,q)=>{
    k.view(8,14,[240,119,0],461);
    k.baseplate(240,222,427,164);
    const ref=q.reference,n=[20,5,0,12][q.i],base=[2,12,9,3][q.i];
    const z=-18;
    // A bell jar has two independent channels. Gas markers disappear
    // completely at vacuum while the solid foot can still conduct sound.
    k.lathe([161,147,z],[[95,0],[95,6],[86,7],[85,70],[80,94],[65,109],[29,121],[13,122],[12,129],[0,129]],"glass");
    k.rod([161,155,z],[161,145,z],98,"slate");
    k.hoop([161,145,z],93,3.5,"steel",[0,1,0]);
    for(const x of [99,214])k.rod([x,202,z],[x,155,z],13,"rubber");
    k.box([160,211,z],150,19,63,"dark");
    k.rod([121,144,z],[121,83,z],5,"steel");
    k.rod([121,83,z],[135,83,z],5,"steel");
    horn(k,[143,83,z],19);
    microphone(k,[216,82,z],8,144);
    for(let i=0;i<n;i++)k.ball([148+(17*i%61)+2*Math.sin(i+tau*q.t),57+(11*i%67),z+(13*i%53)-26],2.6,"ray");
    if(q.show){
      if(n>0)k.path(sample(52,u=>[144+63*u,82+3*Math.sqrt(n)*Math.sin(tau*(2*u-q.t)),z]),1.9,"ray");
      k.path(sample(62,u=>{
        const x=86+147*u;
        return [x,150+Math.sqrt(base)*Math.sin(tau*(3*u-q.t)),z+Math.sqrt(98**2-(x-161)**2)+2];
      }),1.8,"sun");
    }
    k.path([[161,20,z],[161,12,z],[267,12,z],[267,98,z]],4,"copper");
    const tap=[267,87,1];
    axle(k,tap,14,44,"slate");k.ball([267,87,22],9,"hot");
    k.mark("音源を鳴らす",[267,87,22],"read");
    foot(k,370,67,-47);
    k.box([365,92,z],152,106,19,"slate");
    k.box([365,82,-6],134,36,6,"rubber");
    ruler(k,[302,111,-5],125,25,false,5,15);
    if(q.show){
      k.box([302+2.5*n,82,0],5*n,21,5,"ray");
      k.box([302+5*n+2.5*(q.ys[0]-n),82,0],5*(q.ys[0]-n),21,5,"sun");
      k.box([302+5*q.ys[0],98,5],3,37,4,"glow");
    }
    if(ref)k.box([302+5*ref.ys[0],69,5],4,31,4,"uv");
    for(let i=0;i<4;i++){
      const x=84+i*104;
      k.box([x,198,53],87,44,43,i===q.i?"blue":"slate");
      const air=[20,5,0,12][i],solid=[2,12,9,3][i];
      k.box([x-13,214-air*.8,76],13,air*1.6,4,"ray");
      k.box([x+13,214-solid*.8,76],13,solid*1.6,4,"sun");
    }
    pin(k,q,"x",["記録 A","記録 B","記録 C","記録 D"][q.i],(_,i)=>[84+i*104,193,76]);
  });

  solid("measure-snell",(k,q)=>{
    k.view(-8,12,[240,117,0],462);
    k.baseplate(240,222,424,130);
    const ref=q.reference,o=[229,114,8],angles=[30,45,60,10,19.47,25,30];
    const incoming=(_,i)=>polar(o,102,i<3?-pi/2-angles[i]*rad:pi/2-angles[i]*rad);
    const exit=r=>polar(o,98,r.i<3?pi/2-r.ys[0]*rad:-pi/2-r.ys[0]*rad);
    // Leave the glass in the lower semicircle. The launch port switches
    // to the other side on reversal; the laboratory frame never flips.
    foot(k,229,46,-32);
    axle(k,[229,114,-18],109,21,"slate");
    axle(k,[229,114,-6],103,6,"rubber");
    k.prism(sample(40,u=>[229+100*Math.cos(pi*u),114+100*Math.sin(pi*u)]),-1,9,"glass");
    k.hoop([229,114,1],106,2.5,"chrome");
    for(let i=0;i<36;i++)k.rod(polar(o,i%3?94:87,i*pi/18),polar(o,100,i*pi/18),i%3?.9:1.4,"steel");
    k.box([229,114,6],210,2.3,3,"steel");
    k.box([229,114,5],2,194,3,"steel");
    for(const [i,x] of q.xs.entries())axle(k,incoming(x,i),4.2,9,"brass");
    const src=incoming(q.x,q.i),nozzle=blend(o,src,.81);
    k.rod(src,nozzle,9,"brass",5);
    k.ball(src,9,"hot");
    pin(k,q,"x","入射口を選ぶ",incoming);
    if(ref){
      k.path([incoming(ref.x,ref.i),o,exit(ref)].map(([x,y])=>[x,y,10]),2.9,"uv");
      k.hoop(exit(ref),6,1.6,"uv");
    }
    if(q.show){
      const front=([x,y])=>[x,y,16],end=front(exit(q)),a=limit(q.t*2),b=limit(q.t*2-1);
      const A=front(nozzle),O=front(o);
      k.arrow(A,blend(A,O,a),1.8,"sun");
      if(b>0)k.arrow(O,blend(O,end,b),1.85,"glow");
      k.ball(b>0?blend(O,end,b):blend(A,O,a),3.8,"glow");
    }
    // Two angle tracks always name the same media. With a correctly
    // reversed path the incoming/outgoing witness marks coincide.
    foot(k,393,113,-8);
    k.box([393,113,0],76,169,13,"slate");
    for(const [i,x] of [378,405].entries()){
      ruler(k,[x,43,9],138,12,true,3,13);
      const y=r=>181-2.3*((r.i<3)===(i===0)?angles[r.i]:r.ys[0]);
      if(ref)k.box([x,y(ref),15],23,4,5,"uv");
      if(q.show||(q.i<3)===(i===0))k.box([x,y(q),21],14,3,5,(q.i<3)===(i===0)?"sun":"glow");
    }
    k.box([70,181,0],48,78,47,"dark");
    axle(k,[70,147,0],24,43,"steel");
    k.box([70,147,23],39,10,10,"hot",q.show?.6:0);
    k.mark("光を通す",[70,147,26],"read");
  });
})(window.ProbeLab);
