/* Recorded configurations of the oscillators, fluid and thermal rigs,
   acoustic experiments and optical benches. The plots remain in 2D.
   A path in space represents a measured ray, trail or instantaneous profile. */
(function(kit){
  "use strict";
  const {solid}=kit.spatial;
  const {sin,cos,sqrt,PI,abs,min,max}=Math,tau=2*PI,rad=v=>v*PI/180;
  const sides=[-1,1],sample=(n,f)=>Array.from({length:n+1},(_,i)=>f(i/n));
  const clamp=(x,a,b)=>min(max(x,a),b);
  function wheel(k,x,y,z,r,tire="rubber"){
    k.rod([x,y,z-4],[x,y,z+4],r,tire);
    k.rod([x,y,z-4.6],[x,y,z+4.6],.66*r,"steel");
    k.rod([x,y,z-5.6],[x,y,z+5.6],.27*r,"brass");
  }
  // Small status lights and dots on an instrument face are flat
  // discs. A full sphere would turn monitor pixels into ball bearings.
  function disc(k,[x,y,z],r,mat,d=1.3){
    k.rod([x,y,z-d/2],[x,y,z+d/2],r,mat);
  }
  // Upright circular glassware. A level of zero leaves the vessel empty.
  function beaker(k,x,bottom,z,r,h,level,liquid="water",step=(h-5)/9,count=8){
    const open=bottom-h;
    // An open mouth leaves the liquid surface legible from above.
    k.lathe([x,bottom,z],[[0,0],[r-3,0],[r,3],[r,h-3],[r+1,h]],"glass");
    k.rod([x,bottom-3,z],[x,bottom,z],r-1,"haze");
    k.hoop([x,open,z],r+1,1.6,"chrome",[0,1,0]);
    if(level>0){
      k.rod([x,bottom-3,z],[x,bottom-3-level,z],r-1.6,liquid);
      k.hoop([x,bottom-3-level,z],r-2,.9,liquid==="water"?"ray":liquid,[0,1,0]);
    }
    // A backed side scale stays legible against either a light card or
    // a dark bench and leaves the centre of the liquid column open.
    const sx=x-.42*r,sz=z+.935*r;
    k.box([sx,bottom-3-(count+1)*step/2,sz],18,(count-1)*step+8,2,"dark");
    for(let j=1;j<=count;j++){
      const y=bottom-3-j*step;
      k.box([sx-(j%2?3:0),y,sz+1.8],j%2?8:14,j%2?1.75:2.35,1.6,"chalk");
    }
  }

  // A parked pointer below the engraved arc cannot be read as zero.
  function gauge(k,x,y,z,r,reading,mat="hot",segments=8,park=false){
    k.rod([x,y,z-8],[x,y,z+2],r,"slate");
    k.rod([x,y,z+2],[x,y,z+3],r-2,"dark");
    k.hoop([x,y,z+3],r-1,1.6,"chrome");
    for(let i=0;i<=segments;i++){
      const a=PI*i/segments,major=i===segments||!i||2*i===segments;
      const tick=d=>[x-(r-d)*cos(a),y-(r-d)*sin(a),z+4];
      k.beam(tick(5),tick(major?13:10),major?2.8:2,1,"chalk");
    }
    if(reading!=null){
      const needle=d=>[x-d*cos(PI*reading),y-d*sin(PI*reading),z+6.5];
      k.rod(needle(-.19*r),needle(r-6),park?2.8:2.3,mat,park?1.32:.95);
    }else if(park){
      k.rod([x,y,z+6.5],[x,y+.57*r,z+6.5],2.45,"steel",1.6);
      k.box([x,y+.6*r,z+6.5],12,3,4,"slate");
    }
    k.rod([x,y,z+3],[x,y,z+9],3.6,"brass",2.9);
  }
  function thermometer(k,x,bottom,z,height,reading,steps=10){
    // The end graduation and the end of the liquid column share the
    // same scale. The bulb is not part of the graduated length.
    const top=bottom-height,Y=t=>bottom-(height-5)*t,level=Y(clamp(reading,0,1));
    k.box([x+3,bottom-height/2,z-5],18,height,3,"dark");
    k.rod([x,bottom,z],[x,top,z],4.7,"glass");
    k.rod([x,bottom,z],[x,level,z],2.8,"laser");
    k.ball([x,bottom,z],5.5,"red");
    for(let i=0;i<=steps;i++){
      const y=Y(i/steps);
      k.beam([x+4,y,z],[x+(i%2?8:12),y,z],i%2?1.5:2,1,"chalk");
    }
  }

  // Sliding optical mounts share a real dovetail rail. Each experiment
  // determines the placement of its optics and constructs the actual rays.
  function opticalRail(k,a=35,b=445){
    const mid=(a+b)/2;
    k.box([mid,205,0],b-a,13,58,"slate");
    for(const j of sides)k.rod([a,196,j*16],[b,196,j*16],4,"chrome");
    for(const x of [a+21,b-21]){
      k.box([x,218,0],41,15,129,"dark");
      for(const z of [-54,54])k.rod([x,224,z],[x,229,z],6,"rubber");
    }
  }
  function mount(k,x,h,z=0){
    k.box([x,192,z],28,17,51,"dark");
    k.rod([x,187,z],[x,h,z],4,"chrome");
    k.rod([x,180,z],[x,185,z],8,"brass");
    k.rod([x,192,z+24],[x,192,z+32],5,"steel");
  }
  function lens(k,x,y,r,diverging=false){
    mount(k,x,y+r);
    // Revolve two spherical caps about the optical axis. A concave
    // element has its smaller thickness at the centre, with no seams
    // from parallel slices. This is the housing of the ideal thin lens.
    const R=2.65*r,sag=q=>R-sqrt(R*R-(q*r)**2);
    const face=(sign,t)=>[r*t,sign*(2+(diverging?sag(t):sag(1)-sag(t)))];
    const axis=[1,0,0],edge=face(1,1)[1];
    k.lathe([x,y,0],[...sample(6,t=>face(-1,t)),...sample(6,t=>face(1,1-t))],"glass",axis);
    k.lathe([x,y,0],[[r,-edge-2],[r+4,-edge-1],[r+4,edge+1],[r,edge+2],[r,-edge-2]],"slate",axis);
    k.hoop([x-edge-2,y,0],r,1.7,"brass",axis);
    k.hoop([x+edge+2,y,0],r,1.5,"chrome",axis);
  }
  function emitter(k,origin,tip,color){
    const mix=t=>origin.map((v,i)=>v+t*(tip[i]-v));
    k.rod(origin,mix(.75),12,"dark");k.rod(mix(.7),tip,10,"chrome",7);
    for(const t of [.12,.23,.34])k.rod(mix(t),mix(t+.04),12.5,"steel");
    k.rod(mix(.97),mix(1.02),5,color);
  }
  // Project the full working face onto its matching area in the drawing.
  // A free trace can leave the correct path and produce a failed measurement.
  const plateMap=(l,t,r,b,pos)=>[[l,t],[r,t],[r,b],[l,b]].map(([x,y])=>[...pos(x,y),x,y]);

  solid("spring",(k,[m,x,f,g=0,mode=0])=>{
    const {box,beam,rod,coil,arrow,mark}=k;
    k.view(-23,19,[237,144,0],455);
    const live=k.final&&mode>=0,rest=230,scale=live?6.5:8,stop=230+scale*x,car=f?live?rest-scale*min(g,x):rest:stop;
    k.baseplate(235,200,448,158);
    for(const z of [-26,26]){
      box([233,185,z],432,28,10,"dark");
      rod([20,171,z],[444,171,z],3,"chrome");
      for(const a of [-22,22])wheel(k,car+a,158,z,10);
    }
    box([31,154,0],13,91,70,"slate");
    for(const z of [-23,23])beam([31,121,z],[12,197,z],4,6,"steel");
    rod([36,135,0],[53,135,0],5,"brass");
    coil([51,135,0],[car-36,135,0],14,13,2.3,"copper");
    box([car,143,0],72,17,54,"mint");
    box([car,133,0],60,4,48,"dark");
    for(let j=0;j<m;j++)box([car,126-10*j,0],49,9,37,j%2?"brass":"steel");
    for(const z of [-47,47]){
      box([rest,148,z],10,101,10,"slate");
      rod([rest,126,z],[rest,126,.8*z],4,"red");
    }
    rod([rest,126,-40],[rest,126,40],1,"laser");
    // Displacement is linear in the latch position. The energy
    // indicator on the same rail instead responds to its square.
    box([310,189,65],175,19,5,"dark");
    for(let j=0;j<=20;j++)box([rest+scale*j,188,69],1.7,j%5?6:15,3,j%5?"steel":"chalk");
    box([stop,179,68],8,7,5,"brass");
    k.prism([[stop-5,179],[stop+5,179],[stop,192]],72,3,"sun");
    box([116,182,39],173,23,13,"slate");
    box([116,182,46],164,13,3,"rubber");
    const energy=x*x/200;
    box([36+40*energy,182,49],80*energy,7,3,energy>1+1e-8?"laser":"glow");
    box([116,182,52],2,21,3,"sun");
    box([stop,184,56],14,28,11,"brass");
    rod([stop,171,56],[stop,f?156:138,56],3,"chrome");
    box([stop,f?156:138,47],11,10,20,f?"dark":"red");
    if(f){
      box([stop,139,0],70,17,48,"haze");
      arrow([rest,65,6],[rest-7.1*x/sqrt(m),65,6],2.7,"glow");
    }
    if(live){
      const gate=230-scale*(g||sqrt(200));
      for(const j of sides){
        box([gate,147,47*j],10,101,11,"violet");
        rod([gate,126,47*j],[gate,126,37*j],5,"chrome");
        rod([gate,126,37*j],[gate,126,j*(f&&g<=x?19:0)],1,"violet");
      }
      box([gate,192,0],12,6,112,"steel");
      for(const sign of sides)for(let j=1;j<=8;j++)
        disc(k,[230+sign*scale*sqrt(50*j),171,61],j%2?2.1:3,j===4?"sun":"chalk",3);
      if(f&&g<=x){
        const U=g*g/200;
        box([36+40*U,196,49],80*U,5,3,"violet");
        box([36+40*(energy+U),196,49],80*(energy-U),5,3,"blue");
        box([36+40*energy,196,51],2,9,3,"chalk");
      }
      mark("交換用のおもり",[car,122-10*(m-1),0],"weight");
      k.slide("磁気ラッチ",[stop,165,56],"latch",[[276,165,56,276,91],[360,165,56,360,91]]);
      k.slide("速度測定用の光電ゲート",[gate,126,47],"testgate",[[100,126,47,100,154],[184,126,47,184,154]]);
      return;
    }
    mark("交換用のおもり",[car,122-10*(m-1),0],"mass");
    k.slide("磁気ラッチ",[stop,165,56],"pull",[[238,165,56,238,91],[390,165,56,390,91]]);
    mark("速度測定用の光電ゲート",[rest,121,-47],"letgo");
  });

  solid("shm-energy",(k,[x,v,p,q,miss,g=0,mode=0,turn=0,dir=0])=>{
    const {box,ball,rod,path,hoop,coil,arrow,mark}=k;
    // A projection mechanism converts the crank's horizontal component into real displacement.
    if(k.final&&mode>=0)k.view(10,16,[230,150,16],468);
    else k.view(18,12,[230,118,0],398);
    k.baseplate(229,216,388,131);
    const h=232+14*x,t=97-14*v;
    for(const a of [181,283]){
      k.stand(a,49,-39,215);
      rod([a,97,-39],[232,97,-39],4,"steel");
    }
    rod([232,97,-40],[232,97,-4],9,"brass");
    hoop([232,97,-14],70,5,"blue");
    for(let j=0;j<12;j++){
      const a=tau*j/12;
      rod([232+65*cos(a),97+65*sin(a),-14],[232+73*cos(a),97+73*sin(a),-14],1.2,"ceramic");
    }
    // x and v/ω use the same units. Orthogonal projections make
    // their signs visible even away from the constant-energy orbit.
    rod([162,97,-8],[302,97,-8],1.3,"slate");
    rod([232,27,-8],[232,167,-8],1.3,"slate");
    for(let j=-4;j<=4;j++)if(j){
      box([232+14*j,97,-7],1.8,6,2,"steel");
      box([232,97+14*j,-7],6,1.8,2,"steel");
    }
    rod([232,97,14],[h,97,14],2.7,"sun");
    rod([h,97,14],[h,t,14],2.7,"ray");
    rod([232,97,-5],[h,t,-5],4,"chrome");
    rod([h,t,-10],[h,t,18],6,miss?"red":"brass");
    if(p){
      ball([232+14*p,97-14*q,-4],6,"mint");
      if(k.won)path(sample(36,r=>[232+14*(p*cos(PI*r/2)+q*sin(PI*r/2)),97-14*(q*cos(PI*r/2)-p*sin(PI*r/2)),0]),2.5,"glow");
    }
    for(const j of sides)rod([h+j*9,18,9],[h+j*9,185,9],2.5,"steel");
    box([h,18,9],22,6,6,"copper");
    for(const a of [55,393])box([a,196,9],13,37,31,"slate");
    rod([55,187,9],[393,187,9],5,"chrome");
    coil([65,187,9],[h-17,187,9],11,10,1.7,"copper");
    box([h,187,9],36,28,29,"mint");
    arrow([h,189,29],[h+16*v,189,29],2,"glow");
    const E=x*x+v*v;
    box([232,205,47],145,18,14,"dark");
    if(E){
      const kinetic=138*v*v/E;
      if(kinetic>0)box([163+kinetic/2,205,55],kinetic,8,3,"ray");
      if(kinetic<138)box([232+kinetic/2,205,55],138-kinetic,8,3,"sun");
    }
    if(k.final&&mode>=0){
      const [a,b]=k.prior[0],ox=232+14*a,oy=97-14*b,gx=232+14*g;
      if(turn)path(sample(70,t=>[232+14*(a*cos(turn*t)+b*sin(turn*t)),97-14*(b*cos(turn*t)-a*sin(turn*t)),0]),1.9,"glow");
      ball([ox,oy,18],6,"sun");
      for(let i=-5;i<=5;i++)box([232+14*i,203,30],1.9,i?6:11,3,"chalk");
      for(let z of [-16,37])box([gx,184,z],7,39,7,"violet");
      rod([gx,175,-16],[gx,175,37],1,"laser");
      k.pad("位相を示すクランク",[ox,oy,18],"coast",plateMap(65,26,245,206,(x,y)=>[232+(x-155)*14/18,97+(y-116)*14/18,18]));
      for(const x of [147,317])rod([x,214,41],[x,250,62],3,"steel");
      box([232,248,64],206,59,6,"dark");
      for(const s of [-1,1]){
        const y=248-s*19;
        rod([162,y,68],[302,y,68],1.6,"steel");
        for(let j=-5;j<=5;j++)box([232+14*j,y,69],1.4,j?7:12,2,"chalk");
        arrow([145-8*s,y,72],[145+10*s,y,72],1.9,dir===s?"sun":"chalk");
      }
      const grip=[gx,248-19*dir,73];
      if(dir)rod([gx,175,37],grip,1.4,"violet");
      ball(grip,5.8,"violet");
      k.pad("方向ゲート",grip,"sensor",plateMap(311,143,431,208,(x,y)=>[232+14*(x-371)/12,229+38*(y-143)/65,73]));
      mark("蓄勢ばね",[(65+h-17)/2,177,9]);return;
    }
    k.pad("位相を示すクランク",p?[232+14*p,97-14*q,18]:[h,t,18],p?"track":"state",plateMap(65,26,245,206,(x,y)=>[232+(x-155)*14/18,97+(y-116)*14/18,18]));
    mark("直動スライダー",[h,187,24],"store");
    mark("蓄勢ばね",[(65+h-17)/2,177,9]);
  });

  solid("damped-oscillation",(k,s)=>{
    const {box,rod,path,hoop,coil,mark}=k;
    k.view(-11,14,[196,124,0],494);
    k.baseplate(193,212,514,148);
    const live=k.final&&!(s[7]<0),amp=[16];
    for(const b of s.slice(0,4))amp.push(amp.at(-1)*.5**b);
    const y=109-3.6*amp[4];
    for(const x of [52,139])k.stand(x,10,-29,211);
    box([95,8,-12],103,8,53,"slate");
    coil([95,11,0],[95,y-11,0],14,7,1.65,"chrome");
    box([95,y,0],58,24,42,"brass");
    rod([95,y+12,0],[95,y+99,0],4,"chrome");
    rod([95,133,0],[95,209,0],24,"glass");
    rod([95,146,0],[95,209,0],22,"water");
    rod([95,y+96,0],[95,y+102,0],21,"copper");
    hoop([95,133,0],24,2,"slate",[0,1,0]);
    // Roll chart: the most recent sample is at the moving pen on the left.
    box([304,109,-36],249,191,12,"dark");
    box([304,109,-25],232,152,4,"ceramic");
    for(const x of [185,423]){
      rod([x,23,-32],[x,199,-32],11,"steel");
      rod([x,34,-32],[x,184,-32],12,"chalk");
      box([x,205,-32],30,11,42,"slate");
    }
    // Every point samples the same phase, one full period apart.
    for(let j=-4;j<=4;j++)box([304,109+j*14.4,-22],224,j?.8:1.4,1,"steel");
    for(let j=0;j<=4;j++){
      const x=416-j*56;
      box([x,109,-22],j===2?1.9:.8,142,1,j===2?"brass":"steel");
      disc(k,[x,109-3.6*amp[j],-18],j===2?4.6:3.4,j===2?"hot":"dark");
    }
    for(let j=0;j<4;j++){
      const x=416-j*56;
      // With every brake open the two guides are level. Each engaged
      // interval decays from the actual amplitude of the previous one.
      const envelope=u=>3.6*amp[j]*.5**(s[j]*u);
      for(const side of sides)for(let n=0;n<4;n++){
        const pt=t=>[x-56*t,109+side*envelope(t),-20.9];
        rod(pt(n/4),pt((n+.62)/4),1.14,"slate");
      }
      path(sample(48,r=>[x-56*r,109-envelope(r)*cos(tau*r),-18.8]),2,s[j]?"red":"blue");
      if(!live){
        box([x-28,196,17],43,28,48,"slate");
        box([x-28,181,17],27,10,32,s[j]?"hot":"dark",0,0,s[j]?.33:-.33);
        box([x-28,176,17+(s[j]?1:-1)*12],19,3.5,4,s[j]?"sun":"steel");
      }
    }
    rod([120,y,0],[192,y,0],2.2,"steel");rod([192,y,0],[192,y,-22],5,"copper",1.1);
    const [,,,,r,w=sqrt(r),h=w]=s,left=-48,x=left+26*w,y0=215-26*h;
    box([left+52,163,63],114,114,8,"slate");
    box([left+52,163,68],104,104,2,"dark");
    box([left+13*w,215-13*h,70],26*w,26*h,2,w===h?"mint":"brass");
    for(let i=0;i<=4;i++){
      box([left+26*i,163,72],1.7,104,2,"steel");
      box([left+52,111+26*i,72],104,1.7,2,"steel");
    }
    k.ball([x,y0,75],6,"chalk");
    if(live){
      box([304,205,34],247,13,99,"slate");
      const point=(x,y)=>[416-(x-192)*56/68,195,4+(y-165)*1.15];
      for(let i=0;i<4;i++){
        const x=226+68*i;
        rod(point(x,165),point(x,215),2.4,"chrome");
        for(let y=165;y<=215;y+=25)box(point(x,y),13,3,6,"dark");
        const q=point(x,165+50*s[i]);
        box(q,22,11,11,s[i]===1?"hot":s[i]?"blue":"mint");
        if(i)rod(q,point(x-68,165+50*s[i-1]),1.9,"brass");
      }
      const at=point(192,165);
      k.ball(at,6,"chalk");
      k.pad("記録紙で制動を設定",at,"strip",[[192,146],[448,146],[448,235],[192,235]].map(([x,y])=>[...point(x,y),x,y]));
      const rx=left+26*Math.round(Math.log2(Math.max(1,r)));
      rod([left,228,72],[left+104,228,72],2,"chrome");
      for(let i=0;i<=4;i++)box([left+26*i,228,72],2,8,4,"steel");
      k.ball([rx,228,72],6,"mint");
      k.slide("残るエネルギーを予想",[rx,228,72],"budget",[[left,228,72,25,210],[left+104,228,72,161,210]]);
      return;
    }
    k.pad("振幅でエネルギーの図を描く",[x,y0,75],"square",
      [[left,111,75,25,49],[left+104,111,75,161,49],[left+104,215,75,161,185],[left,215,75,25,185]]);
    const labels=["1 周目のブレーキ","2 周目のブレーキ","3 周目のブレーキ","4 周目のブレーキ"];
    for(let i=0;i<4;i++)mark(labels[i],[388-i*56,176,17],"brake"+i);
  });

  // Removable tangent strikers on the return arc. Each sits ahead of
  // the swing in depth so it can be moved without grabbing the seat.
  function returnRig(k,[,,,d,j,angle]){
    const {box,rod,arrow,mark}=k;
    const {swingPose:point,swingHeads,swingReturn}=kit.studio;
    const {seat,apex,launched,before,after,hit}=swingReturn(d,j,angle);
    const fresh=!d||!launched;
    k.view(-10,13,[240,123,0],472);
    box([240,231,0],443,12,199,"wood");
    for(const z of [-68,58]){
      for(const sign of sides){
        const x=240+sign*127;
        rod([x,222,z],[240,25,z],5,"mint");box([x,222,z],30,8,26,"dark");
        rod([x,226,z],[x,213,z],7,"brass");
      }
      disc(k,[240,25,z],10,"brass",15);
    }
    rod([240,25,-80],[240,25,73],6,"steel");
    const [x,y]=point(seat,104),c=cos(rad(seat)),s=sin(rad(seat));
    const local=(r,h,z=0)=>[x+r*c+h*s,y-r*s+h*c,z];
    for(const z of [-26,26]){
      disc(k,[240,25,z],9,"chrome",7);
      rod([240,25,z],local(0,-21,z),2.3,"chrome");
      for(const a of sides)rod(local(0,-21,z),local(a*23,0,z),1.9,"brass");
      k.beam(local(-26,0,z),local(26,0,z),6,9,"brass");
    }
    for(const z of [-16,0,16])k.beam(local(-27,0,z),local(27,0,z),7,15,"blue");
    const route=(extent,r,z)=>sample(48,t=>[...point(extent*(2*t-1),r),z]);
    k.path(route(45,104,34),1.4,"haze");
    if(!fresh)k.path(route(apex,104,35),2,"mint");
    const v=fresh?launched:before;
    if(v)arrow(local(0,-30,37),local(11*v,-30,37),2.7,"chalk");
    if(fresh){
      rod([240,129,30],[240,129,96],3.5,"brass");
      rod([90,129,89],[390,129,89],2.3,"slate");
      box([240,129,95],21,13,10,"blue");
      for(const h of [-2,-1,1,2]){
        const x=240+75*h;
        disc(k,[x,129,92],5,"brass",6);
        k.hoop([x,129,95],9,1.6,"brass");
        if(abs(h)===2)k.hoop([x,129,95],14,1.5,"hot");
      }
      k.slide("ブランコの座板",[240,129,100],"launch",[[90,129,100,90,129],[390,129,100,390,129]]);
    }else{
      // Before and after velocities on separate paired witnesses. The
      // second is blank until the return really reaches the striker.
      for(const [a,values]of [[64,[2,launched]],[416,[before,after]]]){
        // Raise the witnesses above the labels of the installed heads.
        rod([a,10,-14],[a,224,-14],4,"chrome");
        box([a,7,-5],104,82,13,"slate");
        for(const [i,speed]of values.entries()){
          const z=7,y=-11+35*i;
          box([a,y,3],98,25,3,"dark");
          rod([a,y-10,z],[a,y+10,z],1.3,"chalk");
          if(speed)arrow([a,y,z],[a+7*speed,y,z],2.65,i?"mint":"chalk");
          if(speed===0)disc(k,[a,y,z],3.4,"hot");
        }
      }
      k.path(route(40,136,73),4.2,"slate");
      for(const sign of sides){
        const [a,b]=point(sign*40);
        rod([a,b,73],[a,224,73],2.8,"chrome");
      }
      for(let h=-40;h<=40;h+=5){
        disc(k,[...point(h),78],h===0?5:h%10?2:3,h===0?"hot":abs(h)<=apex?"chalk":"steel",3);
      }
      for(const [z,a,key,label]of swingHeads){
        const active=z===j,pos=active?point(angle):[a,212],phi=active?rad(angle):0;
        const tip=(dx,w=88)=>[pos[0]+dx*cos(phi),pos[1]-dx*sin(phi),w];
        const side=Math.sign(z);
        box([a,213,68],98,22,23,"dark");
        box([a,224,68],102,4,30,"slate");
        if(active){
          rod(tip(0,77),tip(0),5,"chrome");
          const h=point(angle,104);
          rod(tip(0,79),[...h,33],1.6,hit?"hot":"laser");
        }
        const length=36;
        k.beam(tip(-length),tip(length),12,11,"steel");
        k.coil(tip(-side*length,95),tip(-side*8,95),3.7,2+abs(z),1.3,"chrome");
        const impulse=20+10*abs(z);
        arrow(tip(side*12,97),tip(side*impulse,97),3,active&&!hit?"laser":"hot");
        disc(k,tip(0,97),8,"brass",12);
        k.pad(label,tip(0,103),key,plateMap(min(a,145),117,max(a,335),212,(x,y)=>[x,y,103]));
      }
    }
    mark("支軸のカラー",[240,25,-26],"again");
    if(fresh)mark("瞬間速度",local(11*launched,-30,37));
  }

  solid("resonance",(k,s)=>{
    if(!k.final&&s[6])return returnRig(k,s);
    let [count,v,p,...imp]=s;
    const {box,rod,path,arrow,mark}=k;
    const start=k.final&&k.prior[0]?.[2]<0?-2:2;
    if(!count)v=start;
    if(k.final)k.view(-12,12,[305,121,0],594);
    else k.view(-13,18,[242,121,0],411);
    box([240,223,0],409,10,194,"wood");
    for(const z of [-73,73]){
      for(const j of sides){
        rod([240+105*j,215,z],[240,20,z],6,"mint");
        box([240+105*j,215,z],25,8,24,"dark");
        rod([240+105*j,220,z],[240+105*j,204,z],8,"brass");
      }
      // Brace the two feet below the seat. A crossbar at seat height
      // foreshortens into the push rail when viewed from above.
      const y=188,r=105*(y-20)/195;
      rod([240-r,y,z],[240+r,y,z],3.6,"steel");
      rod([240,20,z-8],[240,20,z+8],11,"brass");
    }
    rod([240,20,-87],[240,20,87],6,"slate");
    for(const j of sides){
      const z=j*29;
      rod([240,20,z-4],[240,20,z+4],10,"chrome");
      rod([240,24,z],[240,131,z],2.7,"chrome");
      for(const a of sides)rod([240,131,z],[240+24*a,163,z],2.2,"chrome");
      box([240,163,z],68,6,9,"brass");
    }
    for(const z of [-22,0,22])box([240,158,z],69,8,20,"blue");
    path(sample(56,t=>[240+138*sin(2.1*t-1.05),20+138*cos(2.1*t-1.05),0]),1.5,"haze");
    if(!k.final){
      // The handle extends past the legs. Both small detents must stay
      // visible, including the one directly in front of the right leg.
      rod([240,158,31],[240,158,93],4.4,"brass");
      rod([90,158,90],[390,158,90],1.7,"slate");
      box([240,158,94],23,12,9,"blue");
      for(const i of [-2,-1,1,2]){
        const x=240+75*i;
        rod([x,158,87],[x,158,93],5,abs(i)===2?"hot":"brass");
        k.hoop([x,158,93],10,1.8,"brass");
        if(abs(i)===2)k.hoop([x,158,93],15,1.8,"hot");
      }
    }
    arrow([240,100,21],[240+15*v,100,21],2.7,"glow");
    let before=start;
    imp.forEach((d,j)=>{
      // Three equal scales preserve both sign and impulse, whereas
      // the colour reports the change of kinetic energy at that push.
      const x=110+130*j,w=(before+d)**2-before**2;
      box([x,214,65],113,8,29,"dark");
      box([x,209,65],2,2,22,"steel");
      if(d)arrow([x-23*d,207,65],[x+23*d,207,65],2.7,w>0?"glow":w<0?"laser":"chalk");
      if(!d&&j<count)disc(k,[x,205,65],4,"chalk");
      before=-(before+d);
    });
    if(!k.final)k.slide("ブランコの座板",[240,158,98],"strike",[[90,158,98,90,156],[390,158,98,390,156]]);
    else{
      // A three-channel pulse recorder stands just beyond the swing.
      box([469,218,0],209,12,91,"dark");
      for(const x of [409,541])rod([x,143,0],[x,216,0],5,"chrome");
      box([472,100,1],217,159,19,"slate");box([472,100,12],205,145,5,"dark");
      const screen=(x,y)=>[376+.75*(x-211),100+.94*(y-97),19],tip=screen(223,97);
      for(let n=-2;n<=2;n++)rod(screen(215,97-30*n),screen(457,97-30*n),n?.9:1.7,n?"slate":"steel");
      const line=[tip];
      for(let j=0;j<3;j++){
        const x=266+79*j;
        rod(screen(x,33),screen(x,161),1,"steel");
        for(let n=-2;n<=2;n++)disc(k,screen(x,97-30*n),2.8,"chrome");
        if(j<count){
          const p=screen(x,97-30*imp[j]);p[2]=23;line.push(p);
          disc(k,p,5.8,"glow",4);
        }
      }
      if(count)path(line,2.1,"glow");disc(k,tip,8,"brass",7);
      k.pad("力積の記録ペン",tip,"score",plateMap(211,23,457,171,screen));
    }
    mark("支軸のカラー",[240,20,-29],"again");
    if(v)mark("瞬間速度",[240+15*v,100,21]);
  });

  solid("coupled-oscillators",(k,[a,g,f,b,edition])=>{
    const {box,ball,rod,hoop,coil,arrow,mark}=k;
    const linked=edition===1,manual=k.final&&!linked,dx=b??(g?-a:a);
    const x=150+10*a,y=330+10*dx,up=f?-27:0;
    k.view(-11,17,[240,133,0],455);
    k.baseplate(240,208,452,145);
    for(const z of [-20,20]){
      box([240,190,z],431,31,11,"slate");rod([25,174,z],[455,174,z],3,"steel");
    }
    for(const p of [28,452]){
      box([p,159,0],12,97,66,"dark");rod([p,121,-20],[p,121,20],3,"chrome");
    }
    for(const p of [x,y]){
      box([p,146,0],54,21,43,p===x?"mint":"blue");
      for(const j of sides)for(const z of [-20,20])wheel(k,p+16*j,162,z,9);
      rod([p,135+up,0],[p,125+up,0],4,"steel");
      hoop([p,135,0],6,1.5,"brass",[0,1,0]);
      rod([p,125+up,0],[p,125+up,-36],4,"chrome");
    }
    coil([34,145,0],[x-27,145,0],9,6,1.65,"steel");
    coil([x+27,145,0],[y-27,145,0],10,8,2,"copper");
    coil([y+27,145,0],[446,145,0],9,6,1.65,"steel");
    if(!manual){
    k.stand(240,53,-51,207);
    rod([240,82+up,-51],[240,82+up,-26],6,"steel");
    if(g){
      const z=-29;
      rod([240,82+up,z-6],[240,82+up,z+6],21,"brass");
      for(let j=0;j<12;j++){
        const b=tau*j/12+10*a/22;
        box([240+22*cos(b),82+up+22*sin(b),z],6,5,11,"brass",b);
      }
      for(const [p,t] of [[x,-1],[y,1]]){
        const h=82+up+t*27;
        rod([p,h,z],[p,125+up,z],4,"chrome");
        box([p-t*81,h,z],166,7,11,"steel");
      }
    }else{
      box([(x+y)/2,82+up,-29],188,12,10,"steel");
      for(const p of [x,y])rod([p,82+up,-29],[p,125+up,-29],4,"chrome");
    }
    }else for(const [i,p] of [x,y].entries()){
      const z=150+180*i;
      rod([z-50,83,-36],[z+50,83,-36],3,"steel");
      k.stand(z+(i?50:-50),83,-36,207);
      for(let j=-5;j<=5;j++)box([z+10*j,75,-36],2,j===0?13:7,3,"chalk");
      box([p,83,-36],13,18,15,i?"blue":"mint");
      rod([p,83,-36],[p,125+up,-36],3,"chrome");
    }
    const center=(x+y)/2,cm=(a+dx)/2,stretch=dx-a;
    box([240,206,52],234,3,14,"dark");
    for(let i=-5;i<=5;i++)box([240+10*i,204,52],2,2,i?8:17,i?"steel":"hot");
    ball([center,199,52],5,"glow");
    // Two travel indicators have the same cm scale. Before the
    // release only the starting marker is known. The full ranges
    // then extend from -|amplitude| to +|amplitude|.
    for(const [i,v] of [cm,stretch].entries()){
      const u=i?354:126,color=i?"sun":"glow";
      box([u,177,36],176,22,26,"dark");
      for(let j=-2;j<=2;j++)box([u+40*j,177,50],2,j?8:17,3,"steel");
      if(f)box([u,177,52],16*abs(v),4,2,color);
      ball([u+8*v,177,54],5,color);
      // Each pair of pins spans the recorded centre travel. Compare
      // three copies with the spring only after a release, never before.
      if(manual&&(!i||f)){
        const half=8*abs(k.prior[0][0]),copies=i?3:1;
        box([u,192,47],172,10,9,"slate");
        box([u,192,53],2*half*copies,2,2,"mint");
        for(let n=-copies;n<=copies;n+=2)box([u+n*half,192,54],2.8,9,2,"glow");
      }
    }
    // The initial force includes the centre spring (1.5 k). Treating
    // the two carts as independent can even reverse the arrow.
    if(f)for(const [i,p] of [x,y].entries()){
      const force=i?-dx-1.5*stretch:-a+1.5*stretch;
      if(force)arrow([p,122,20],[p+4*force,122,20],1.9,"sun");
    }
    mark("連成ばね",[center,135,0],"release");
    if(!manual){
      mark(g?"逆転歯車":"同方向の連結棒",[center,82+up,-22],"gear");
      const grip=v=>f?[v,98,-21,v,75]:[v,146,18,v,109];
      k.slide("左の台車",grip(x).slice(0,3),linked?"lever":"tow",[grip(100),grip(200)]);
    }else{
      // The latches, not the released wheels, retain the initial settings.
      k.slide("左台車の固定具",[x,83,-28],"left",[[100,83,-28,100,52],[200,83,-28,200,52]]);
      k.slide("右台車の固定具",[y,83,-28],"right",[[280,83,-28,280,52],[380,83,-28,380,52]]);
    }
    mark("重心を示す玉",[center,199,52]);
  });

  solid("physical-pendulum",(k,[a,b,side,m,radius=40,mode=0])=>{
    const {box,ball,rod,prism,mark}=k;
    k.view(-15,12,[234,123,0],355);
    k.baseplate(235,218,335,138);
    const live=k.final&&mode>=0;
    const y=81+.77*(side?b:a),blade=i=>y+.77*(i?b:-a)*(side?-1:1);
    for(const x of [168,300]){
      k.stand(x,73,-37,217);
      rod([x,81,-37],[x,81,0],4,"chrome");
      box([x,85,0],23,10,23,"steel");
      rod([x,69,-37],[x,69,-19],3,"brass");
    }
    box([234,y,0],16,139,12,"wood");
    for(const j of sides)rod([234,y+.77*radius*j,-8],[234,y+.77*radius*j,8],live?10:13,"brass");
    for(let j=-8;j<=8;j++)box([230,y+7.7*j,6.6],j%2?5:8,1,1,"chalk");
    rod([234,y,-6],[234,y,9],5,"hot");
    for(let i=0;i<2;i++){
      const r=blade(i);
      const active=i===side;
      prism([[164,r-6],[304,r-6],[304,r],[164,r]],0,6,active?"brass":"slate");
      for(const p of [180,288]){
        rod([p,r-3,2],[p,r-3,11],5.3,active?"brass":"steel");
        box([p,r-3,11.5],7,1.6,1,"dark");
      }
      box([234,r,6],19,9,8,i?"blue":"mint");
      for(const x of [172,296])rod([x,r-6,0],[x,r,0],5,"steel",.3);
      // Each timer registers five full periods on a shared 15 s
      // scale. Repositioning one blade clears only its own reading.
      const x=i?345:123,d=i?b:a,time=5*tau*sqrt((d+radius**2/d)/980);
      rod([x,115,-3],[x,181,-3],5,"steel");
      gauge(k,x,116,3,32,m&(1<<i)?time/15:null,i?"ray":"glow",10,true);
      box([x,195,23],49,40,54,"dark");rod([x,169,23],[x,178,23],14,"steel");
      ball([x,168,23],11,m&(1<<i)?"glow":active?"hot":"rubber",5,11);
      for(let j=-2;j<=2;j++)box([x+8*j,195,51],4,12,2,m&(1<<i)?i?"ray":"glow":"slate");
      k.slide(i?"裏向きのナイフエッジ":"表向きのナイフエッジ",[i?288:180,r,6],(live?"hang":"pivot")+i,[10,80].map(d=>[i?288:180,y+.77*d*(i?1:-1)*(side?-1:1),6,240+(i?1:-1)*d*2.5,93]));
    }
    if(live){
      const h=d=>y+.77*d*(side?-1:1);
      k.slide("連動するおもり",[234,h(radius),10],"inertia",[20,40].map(d=>[234,h(d),10,240+2.5*d,24]));
      mark("振り子の重心",[234,y,10]);
      mark("5 周期の計時ボタン",[side?345:123,166,23]);return;
    }
    mark("振り子の重心",[234,y,10],"turn");
    mark("5 周期の計時ボタン",[side?345:123,166,23],"time");
  });

  function torsionRig(k,s){
    const {box,rod,hoop}=k,{torsionPoint:point,torsionSeats:seats,torsionTrial}=kit.studio;
    const [a,b,,L,p,q]=s,{cycles,phase,x,y}=torsionTrial(s,k.prior[0]);
    k.view(4,42,[241,115,0],484);
    k.baseplate(243,200,466,222);
    // The vertical spindle keeps the rotor horizontal. The active wire
    // ends at the ferrule. One centimetre spans 3.25 units along both the
    // vertical wire and a radial line of holes.
    const clamp=l=>120-3.25*l,top=clamp(L);
    rod([119,199,0],[119,155,0],8,"steel");
    rod([119,195,0],[119,201,0],28,"brass");
    rod([119,156,0],[119,120,0],5,"chrome");
    rod([119,120,0],[119,126,0],7,"brass");
    rod([119,-1,0],[119,top,0],1.5,"steel");
    rod([119,top,0],[119,120,0],2,"copper");
    box([244,99,0],17,204,14,"steel");
    box([244,55,8],16,114,3,"dark");
    for(let l=4;l<=36;l++)box([244,clamp(l),10],l%4?7:14,l%4?1:1.7,1,"chalk");
    box([179,top,0],131,7,10,"brass");
    rod([119,top-5,0],[119,top+5,0],6,"chrome");
    // Put the thumbscrew beyond the outermost mass, including at 4 cm.
    box([249,top,0],25,10,18,"brass");
    rod([258,top,7],[258,top,14],6,"chrome");
    k.prism([[263,top-4],[263,top+4],[247,top]],15,2,"sun");
    k.slide("線の有効長を変える",[258,top,16],"clip",[36,4].map(l=>[258,clamp(l),16,454,207-4.5*l]));

    rod([119,155,0],[119,162,0],104,"slate");
    hoop([119,157,0],105,3,"chrome",[0,1,0]);
    for(let j=1;j<=6;j++)hoop([119,154.5,0],16.25*j,.72,"steel",[0,1,0]);
    for(let d=-2;d<=2;d++){
      const pos=i=>{const [x,v]=point(i,30,d);return [x,153.7,v-111];};
      rod(pos(0),pos(1),1.2,"chrome");
    }
    for(const side of seats)for(const [,,h,v] of side)rod([h,154,v-111],[h,151,v-111],3.3,"dark");
    for(const [i,r] of [a,b].entries()){
      const [h,v]=point(i,r,i?q:p),z=v-111,cap=i?140:129;
      rod([h,153,z],[h,cap,z],9.8,i?"blue":"brass");
      if(!i)hoop([h,141,z],10,1.2,"dark",[0,1,0]);
      hoop([h,cap+1,z],10,1.1,"chrome",[0,1,0]);
      rod([h,cap,z],[h,cap-5,z],5,i?"ray":"sun");
      const mount=(x,y)=>[x,cap-5,y-111];
      k.pad(i?"軽い重り":"重い重り",mount(h,v),i?"seatB":"seatA",
        plateMap(i?126:16,21,i?222:112,201,mount));
    }

    // A common paper speed lets the marks be compared even when both
    // phase hands finish at 12 o'clock. The lower target shows the CM.
    const angle=rad(28),c=cos(angle),t=sin(angle);
    const face=(x,v,z=0)=>[x+12,106+v*c-z*t,-16+v*t+z*c];
    const normal=[0,-t,c];
    for(const h of [271,444])rod([h+12,199,-27],face(h,32,-12),6,"steel");
    box(face(358,0,-7),206,194,14,"steel",0,0,-angle);
    box(face(358,-39,1),195,94,3,"dark",0,0,-angle);
    for(const h of [275,442])rod(face(h,-78,4),face(h,-2,4),1.1,"steel");
    for(const i of [0,1]){
      const rate=i?cycles:4,v=i?-10:-52,tint=i?"sun":"mint";
      rod(face(269,v,5),face(448,v,5),1.35,"chrome");
      for(let j=1;j<=Math.floor(rate);j++){
        const h=275+167*j/rate;
        rod(face(h,v,6),face(h,v-21,6),1.85,tint);
        if(i)rod(face(h,v-21,6),face(h,v-21,9),3.7,tint);
        else box(face(h,v-21,7),8,8,4,tint,0,0,-angle);
      }
    }
    rod(face(308,51,0),face(308,51,3),37,"dark");
    hoop(face(308,51,4),36,2,"chrome",normal);
    for(let j=0;j<12;j++){
      const a=tau*j/12,pos=r=>face(308+r*sin(a),51-r*cos(a),5);
      rod(pos(34),pos(j?29:20),j?1.25:4,j?"steel":"mint");
    }
    k.arrow(face(308,51,8),face(308+31*sin(phase),51-31*cos(phase),8),2.6,"sun");
    box(face(407,51,2),83,79,4,"dark",0,0,-angle);
    for(const sign of sides){
      rod(face(407,51,5),face(407+sign*34,51,5),1.2,"steel");
      rod(face(407,51,5),face(407,51+sign*34,5),1.2,"steel");
    }
    hoop(face(407,51,6),8,1.5,"chalk",normal);
    const center=face(407+1.25*x,51-1.25*y,8);
    // The atlas still names the original balance indicator. A second
    // callout here would sit over the timing pulses on a narrow screen.
    k.ball(center,5.5,"laser");
  }

  solid("torsion-pendulum",(k,s)=>{
    if(k.final&&s[6])return torsionRig(k,s);
    const [a,b,n,len]=s;
    const {box,ball,rod,hoop,mark}=k;
    k.view(17,24,[236,137,0],410);
    k.baseplate(240,212,380,207);
    for(const x of [76,403]){
      k.stand(x,27,-26,211);
      rod([x,28,-26],[x,28,0],5,"chrome");
    }
    box([240,28,0],346,12,16,"steel");
    rod([240,18,0],[240,44,0],10,"dark");hoop([240,20,0],10,2,"brass",[0,1,0]);
    const y=t=>132-89*t/36,z=y(len??36/2**n);
    if(k.final)rod([240,43,0],[240,z,0],1.7,"steel");
    rod([240,k.final?z:43,0],[240,132,0],k.final?1.9:1.9*2**(n/4),"copper");
    rod([240,128,0],[240,136,0],6,"brass");
    if(k.final){
      rod([276,29,-5],[276,139,-5],4,"steel");
      box([258,z,0],47,12,15,"brass");rod([240,z,0],[240,z,13],7,"chrome");
      box([276,87,-2],18,102,3,"dark");
      for(let L=4;L<=36;L+=2)box([276,y(L),5],L%4?7:15,L%4?1.25:1.7,2,"chalk");
      k.prism([[259,z-5],[259,z+5],[277,z]],10,5,"sun");
    }
    rod([240,132,0],[240,159,0],7,"chrome");
    rod([240,154,0],[240,162,0],108,"glass");
    hoop([240,158,0],108,4,"slate",[0,1,0]);
    box([240,149,0],211,8,14,"dark");
    for(let j=1;j<7;j++){
      hoop([240,154,0],j*14.5,.6,j%2?"steel":"ray",[0,1,0]);
      for(const sign of sides)box([240+14.5*j*sign,145,0],2,1,11,"ceramic");
    }
    for(const [i,t] of [a,b].entries()){
      const x=240+2.9*t*(i?1:-1),h=i?14:28;
      rod([x,152,0],[x,152-h,0],13,i?"blue":"brass");
      rod([x,152-h,0],[x,146-h,0],5,"steel");
      hoop([x,149,0],13,1,"chrome",[0,1,0]);
      if(!i)hoop([x,138,0],13,1.3,"dark",[0,1,0]);
      k.prism([[x-6,149],[x+6,149],[x,158]],15,3,"sun");
      k.slide(i?"軽い移動おもり":"重い移動おもり",[x,144-h,0],"r"+i,[5,30].map(d=>[240+2.9*d*(i?1:-1),144-h,0,240+d*6*(i?1:-1),116]));
    }
    const center=240+2.9*(b-2*a)/3;
    box([228,198,80],136,20,15,"dark");
    for(let i=-5;i<=3;i++)box([240+10*i,198,89],i?1.6:2.6,i?8:17,2,i?"steel":"chalk");
    rod([center,190,80],[center,190,93],4.5,"red");
    k.prism([[center-5,190],[center+5,190],[center,200]],94,2,"laser");
    if(k.final)k.slide("線の有効長を変える",[240,z,13],"jaw",[36,4].map(L=>[240,y(L),13,454,207-4.5*L]));
    else mark("交換式のねじり線",[240,72,0],"wire");
    mark("釣り合いの指標",[center,190,80]);
  });

  solid("resonance-phase-lag",(k,[p,m,h=0,X=0,Y=0,mode=0])=>{
    const {box,ball,rod,path,hoop,arrow,mark}=k;
    k.view(21,13,[239,124,0],437);
    k.baseplate(238,211,430,132);
    const live=k.final&&mode>=0,r=live?Math.atan2(Y,X):rad(p);
    const amplitude=live?Math.hypot(X,Y):5;
    const x=live?119+11*X:119+66*cos(r),y=live?110-11*Y:110-66*sin(r);
    box([118,131,-31],157,156,32,"slate");
    rod([119,110,-21],[119,110,-8],79,"chrome");
    rod([119,110,-8],[119,110,-4],72,"dark");
    hoop([119,110,-6],73,3,"brass");
    // Third ticks at 15° coincide with the optional snap positions.
    for(let j=0;j<=36;j++){
      const a=j*PI/36,d=j%3?65:j%6?61:56;
      k.beam([119+69*cos(a),110-69*sin(a),0],[119+d*cos(a),110-d*sin(a),0],j%3?1.5:3.3,1,j%3?"steel":"chalk");
    }
    rod([119,110,-4],[119,110,16],9,"steel");
    rod([119,110,8],[x,y,8],4,"hot");
    rod([x,y,4],[x,y,26],8,"brass");
    if(!live)rod([x,y,23],[119+78*cos(r),110-78*sin(r),23],2.2,"sun");
    else for(let j=-6;j<=6;j++){
      rod([119+j*11,110,2],[119+j*11,44,2],.6,"slate");
      if(j>=0)rod([53,110-j*11,2],[185,110-j*11,2],.6,"slate");
    }
    arrow([119,110,14],[172,110,14],2,"ray");
    box([324,123,-13],218,170,72,"dark");
    box([324,110,25],194,120,4,"rubber");
    for(let j=0;j<=4;j++)rod([236+j*44,56,28],[236+j*44,162,28],j<2?1.2:.75,"slate");
    rod([236,110,28],[412,110,28],1,"slate");
    for(const [i,off] of [0,r].entries()){
      // At zero phase, keep the rim of the reference visible behind
      // the coincident force trace.
      path(sample(80,t=>[236+t*176,110-(live?i?6*amplitude:31:43)*cos(t*tau+off),30+i*2]),i?1.5:2.45,i?"sun":"ray");
    }
    if(live){
      const a=236+22*(h||1);
      rod([a,163,34],[a+44,163,34],3,"brass");
      for(let j=0;j<2;j++){
        const x=a+44*j;
        rod([x,54,34],[x,163,34],1.6,"mint");
        if(!h)continue;
        const t=tau*(h+2*j)/8,A=X*cos(t)-Y*sin(t),B=-3*cos(t)-4*sin(t),u=268+99*j;
        ball([x,110-6*A,35],3.7,"sun");
        for(const [q,v]of [B,A].entries()){
          box([u,180+14*q,26],85,11,5,"rubber");
          box([u,180+14*q,30],1,12,2,"chalk");
          if(abs(v)>1e-6)box([u+2.3*v,180+14*q,30],4.6*abs(v),5,2,q?"sun":"mint");
        }
      }
      k.slide("一対の測定窓",[a,163,34],"heads",[[258,163,34,290,165],[346,163,34,398,165]]);
      k.pad("駆動力の成分",[x,y,26],"force",[[53,44,26,23,48],[185,44,26,215,48],[185,110,26,215,144],[53,110,26,23,144]]);
      return;
    }
    for(const i of [0,1]){
      const x=236+i*44,on=!!(m&(1<<i));
      const value=cos(r+i*PI/2);
      if(on)disc(k,[x,110-43*value,34],4,"glow");
      rod([x,165,29],[x,175,29],1.45,on?"glow":"steel");
      // Each sample meter is bipolar, with the same ±5 N range.
      const y=179+14*i;
      box([361,y,25],120,12,4,"rubber");
      box([361,y,28],2,12,2,"chalk");
      if(on){
        if(abs(value)>1e-12)box([361+28*value,y,28],56*abs(value),6,3,i?"sun":"glow");
        disc(k,[361+56*value,y,30],3,i?"sun":"glow");
      }
      rod([x,186,23],[x,186,29],11,"steel");
      rod([x,186,29],[x,186,on?33:37],8,on?"mint":"blue");
      mark(i?"4 分の 1 周期でのサンプル":"開始時のサンプル",[x,186,36],"sample"+i);
    }
    k.slide("駆動力の位相ダイヤル",[x,y,24],"phase",sample(36,t=>[119+66*cos(t*PI),110-66*sin(t*PI),24,116+78*cos(t*PI),111-78*sin(t*PI)]));
  });

  solid("pendulum-measure-g",(k,[l,a,t1,b,t2,c,test,ok,span,comparison])=>{
    const {box,ball,rod,hoop,mark,slide}=k;
    k.view(14,11,[233,124,0],449);
    k.baseplate(234,220,438,137);
    const end=24+1.6*l,slider=46+11*c;
    // The reel sets the length above the shield. The watch is triggered
    // by an optical fork, never by an assumed location of the mass centre.
    k.stand(49,21,-19,218);
    rod([49,22,-19],[49,22,0],4,"brass");
    rod([49,22,0],[128,22,0],3,"chrome");
    rod([102,22,-6],[102,22,6],6,"dark");
    rod([102,22,6],[102,22,8],3,"brass");
    rod([102,24,0],[102,end,0],1.8,"slate");
    rod([102,24,1.52],[102,end,1.52],.8,"chalk");
    rod([49,51,-20],[49,51,1],13,"slate");
    rod([49,51,1],[49,51,3],10,"brass");
    const r=(k.final?(l-40)/24:(l-75)/20),angle=tau*r;
    rod([49,51,4],[49+8*cos(angle),51-8*sin(angle),4],1.5,"dark");
    k.path([[61,51,1],[61,33,3],[70,24,6],[102,24,6]],1.5,"slate");
    box([50,end+10,-19],10,17,13,"brass");
    box([96,end+10,-20],93,8,7,"steel");
    for(const side of sides){
      const x=102+side*(ok?28:15),gate=102+side*38;
      box([gate,end+10,-4],8,30,32,"slate");
      ball([gate,end+10,13],3,test||t2||t1?"glow":"hot");
      box([x,end+11,0],30,22,28,"dark");
      box([x,end+11,15],28,20,2,"slate");
      for(const d of [-5,0,5])box([x+d,end+11,16.4],2,10,1,"rubber",.35);
    }
    if(ok){
      ball([102,end+8,0],8,"brass");
      rod([102,end+8,7],[102,end+8,10],2,"dark");
    }
    // Enlarged end scale and the corresponding optical pointer at the bob.
    box([192,123,0],29,189,10,"wood");
    box([192,101,6],23,126,3,"ceramic");
    for(let j=0;j<=10;j++)box([188,46+11*j,8],j%5?9:16,1.4,1,"dark");
    box([192,slider,12],34,9,9,k.final?"blue":"slate");
    rod([192,slider,15],[192,slider,23],5,k.final?"ray":"steel");
    box([163,end+1.6*c,21],10,8,9,"steel");
    rod([164,end+1.6*c,18],[192,slider,13],1.4,"chrome");
    if(k.final)rod([102,end+1.6*c,21],[161,end+1.6*c,21],.95,"ray");
    // The measurement inside the gate stores 10 T. Only the new
    // five-period comparison uses half of that accumulated time.
    const elapsed=k.final?(comparison?test/2:test):t2||t1,hand=tau*elapsed/30;
    box([330,187,-20],26,54,23,"slate");
    box([330,213,-20],103,13,62,"dark");
    rod([330,110,-30],[330,110,3],64,"chrome");
    rod([330,110,3],[330,110,6],60,"ceramic");
    hoop([330,110,6],59,2.1,"brass");
    for(let j=0;j<30;j++){
      const v=tau*j/30,d=j%5?48:41;
      rod([330+54*sin(v),110-54*cos(v),7],[330+d*sin(v),110-d*cos(v),7],j%5?.75:1.4,"slate");
    }
    if(!k.final&&t2){
      const saved=tau*t1/30;
      rod([330,110,8],[330+44*sin(saved),110-44*cos(saved),8],1.35,"blue");
    }
    rod([330,110,9],[330+46*sin(hand),110-46*cos(hand),9],1.95,"red",1.1);
    ball([330,110,10],4,"dark");
    rod([330,47,-10],[330,36,-10],6,"steel");
    rod([330,36,-10],[330,28,-10],12,k.tools.get(k.final?"compare":"clock").apply?"mint":"slate");
    for(const [i,t] of [t1,t2].entries()){
      rod([314+32*i,137,6],[314+32*i,137,8],6,"dark");
      ball([314+32*i,137,9],4,t?(i?"sun":"ray"):"slate");
    }
    const ring=t=>{
      const v=rad(150+240*t);
      return [330+60*cos(v),110+60*sin(v),12,179+42*cos(v),80+42*sin(v)];
    };
    const cursor=ring(span/10).slice(0,3);
    if(!k.final){
      k.path(sample(48,t=>ring(t).slice(0,3)),1.35,b?"ray":"steel");
      for(let j=0;j<=10;j++)ball(ring(j/10).slice(0,3),1.8,"dark");
      rod([cursor[0],cursor[1],7],cursor,6,b?"brass":"steel");
      ball(cursor,4,b?"sun":"chrome");
    }
    if(k.final&&(!test||comparison)){
      // Engraved strips use the same seconds-to-distance ratio as the 2D gate.
      const x=t=>243+19*t;
      box([326,175,34],174,28,5,"dark");
      for(const p of [261,396])rod([p,188,34],[p,201,34],3.2,"steel");
      for(let j=0;j<4;j++){
        const t=j<2?j*t1/10:t1/5+(j-2)*t2/10,d=(j<2?t1:t2)/10;
        box([x(t+d/2),169,38],19*d-2,8,3,j<2?"ray":"sun");
      }
      if(test)for(let j=0;j<5;j++)box([x((j+.5)*test/10),181,38],19*test/10-2,8,3,"glow");
      box([x((t1+t2)/5),175,41],2,26,2,"chalk");
    }
    const x=207+216*r;
    box([315,208,39],242,22,36,"dark");
    rod([202,197,39],[428,197,39],3,"chrome");
    const steps=k.final?12:4;
    for(let j=0;j<=steps;j++)box([207+216*j/steps,209,57],2,j%2?6:12,1,"chalk");
    box([x,197,39],18,12,25,"brass");
    rod([x,199,48],[x,199,61],6,"hot");
    mark("球のカバー",[102+(ok?28:15),end+10,17]);
    if(k.final)slide("定規のスライダー",[192,slider,23],"edge",[[192,46,23,187,46],[192,156,23,187,156]]);
    else slide("二乗差の目盛り環",cursor,"span",sample(40,ring));
    mark("光電タイマー",[330,31,-10],k.final?"compare":"clock");
    slide("糸巻きスライダー",[x,199,61],"reel",[[207,199,61,216,213],[423,199,61,456,213]]);
  });

  solid("spring-measure-k",(k,[f,p,m,b,h,w,a,mode=0,...slots])=>{
    const {box,ball,rod,coil,mark,slide}=k;
    k.view(-12,10,[235,119,0],453);
    k.baseplate(236,221,439,113);
    const spring=(x,y,direction,mat)=>{
      // A cantilever carries the spring, leaving clear air under the pan.
      const post=k.final?x:x-43;
      k.stand(post,20,-30,221);
      if(post!==x)rod([post,19,-30],[x,19,-30],4,"steel");
      rod([x,19,-30],[x,19,0],4,"chrome");
      rod([x,19,0],[x,26,0],6,"brass");
      coil([x,25,0],[x,y,0],12,11,1.8,mat);
      rod([x,y-2,0],[x,y+3,0],12,"dark");
      rod([x,y,0],[x+40*direction,y,2],1.9,"hot");
      const p=x+40*direction;
      k.prism([[p-5*direction,y-4],[p-5*direction,y+4],[p+4*direction,y]],7,2,"hot");
      k.hoop([x,y+7,0],5,1.55,"steel");
    };
    const rail=(l,r,y,q,key,label,c,Y)=>{
      rod([l,y,-3],[r,y,-3],3,"chrome");
      const x=l+(r-l)*q;
      box([x,y,-2],14,17,12,"slate");rod([x,y,4],[x,y,18],6,c);
      slide(label,[x,y,18],key,[[l,y,18,l,Y],[r,y,18,r,Y]]);
    };
    box([330,115,-22],243,211,17,"dark");
    k.stand(330,172,-27,221);
    if(!k.final){
      const set=2*max(0,p-4),ext=4*f+set,y=62+3.7*ext;
      spring(89,y,1,"mint");
      box([146,128,0],29,145,10,"ceramic");
      for(let i=0;i<=36;i++)box([140,62+3.7*i,6],i%4?9:18,1,1,"dark");
      rod([89,y+11,0],[89,y+24,0],2.5,"chrome");
      rod([89,y+24,0],[89,y+27,0],18,"brass");
      // The empty hanger defines zero applied load. One disc per newton.
      for(let j=0;j<f;j++)rod([89,y+23.8-2*j,0],[89,y+22-2*j,0],14,j%2?"copper":"brass");
      rail(220,444,38,f/7,"cycle","荷重をかける・除く","brass",39);
      rail(220,444,199,b/7,"safe","元に戻る最大荷重","mint",213);
      for(let i=0;i<=7;i++){
        const X=220+32*i;
        box([X,116,-12],1,110,1,"slate");
        if(m&(1<<i)){
          const v=2*max(0,i-4),mat=v?"red":"mint";
          ball([X,170-3*(4*i+v),-8],4,mat);
          box([X,170-3*v,-8],10,4,2,mat);
        }
      }
      for(let j=0;j<=4;j++)box([332,170-24*j,-12],224,j?1:1.9,1,j?"slate":"steel");
      if(p){
        const peak=[220+32*p,170-3*(4*p+set),-5];
        k.path([[220,170,-5],[220+32*min(p,4),170-12*min(p,4),-5],peak],1.9,"sun");
        rod(peak,[220+32*f,170-3*ext,-3],1.8,"glow");
        ball(peak,3.8,"sun");
      }
      ball([220+32*f,170-3*ext,-2],4,!f&&ext?"laser":"glow");
      mark("伸びを示す指針",[128,y,2]);
    }else if(mode>=0){
      const D=slots.length?slots:[0,0,0,0];
      const lengths=[-1,1].map(sign=>{
        const g=D.reduce((z,d,i)=>z+(d?(i+1)*(5+sign*d)/10:0),0);
        return 4*g+2*max(0,g-4);
      });
      const X=d=>320+21*d,Y=d=>58+.4*(lengths[0]*(5-d)+lengths[1]*(5+d));
      spring(70,98,1,"mint");
      rod([70,109,0],[70,133,0],17,"dark");
      for(const d of [-5,5])spring(X(d),Y(d),-d/5,Y(d)>122?"red":"blue");
      rod([215,Y(-5),0],[425,Y(5),0],3.4,"brass");
      rod([173,98,-6],[452,98,-6],1.4,"mint");
      for(let j=-4;j<=4;j++)if(j)k.hoop([X(j),Y(j)+4,0],5,1.4,"chrome");
      rail(24,160,190,(h-10)/40,"calibrate","左のばね定数を求める","brass",199);
      for(let j=0;j<9;j++)box([24+17*j,181,-4],1.5,j%2?5:11,3,"steel");
      D.forEach((d,i)=>{
        const x=d?X(d):199+76*i,y=d?Y(d)+24:205;
        if(d)rod([x,Y(d),0],[x,y,0],1.8,"chrome");
        else box([x,220,0],34,3,29,"slate");
        rod([x,y-10,0],[x,y+8,0],11,"brass");
        for(let n=0;n<=i;n++)k.hoop([x,y+5-4*n,0],11,1.1,"dark",[0,1,0]);
        k.pad((i+1)+" N",[x,y,0],"load"+(i+1),plateMap(173,31,460,227,(p,q)=>[p,q,0]));
      });return;
    }else{
      spring(48,131,1,"mint");spring(166,71+6*(a?w:0),-1,"blue");
      box([107,119,0],30,117,10,"ceramic");
      for(let j=0;j<=16;j++)box([107,71+6*j,6],j%4?13:26,1,1,"dark");
      rod([48,142,0],[48,174,0],19,"dark");k.hoop([48,155,0],19,2,"mint",[0,1,0]);
      const y=a?82+6*w:188,x=a?166:336;
      rod([48,71,8],[166,71,8],1,"slate");
      if(a){
        const v=71+6*w;
        k.path([[87,131,10],[107,131,10],[107,v,10],[128,v,10]],1.55,v===131?"glow":"laser");
      }
      box([336,217,4],57,6,45,"steel");
      if(w){
        rod([x,y,0],[x,y+24,0],19,"brass");
        for(let j=1;j<4;j++)k.hoop([x,y+6*j,0],19,1.1,"copper",[0,1,0]);
      }
      for(let j=0;j<=16;j++){
        box([270+11*j,135,-10],1,j%4?6:13,1,"steel");
        if(!(j%2))box([270+11*j,62,-10],1,11,1,"steel");
      }
      rail(270,446,81,(h-10)/40,"rate","ばね定数","brass",106);
      rail(270,446,153,w/16,"standard","分銅の重さ","blue",174);
      rod([410,195,-13],[410,195,8],13,"red");
      mark("分銅を掛けて比較",[410,195,8],"compare");
    }
  });

  solid("buoyancy",(k,[a,b,m,t,side])=>{
    const {box,rod,hoop,mark}=k;
    k.view(-14,15,[240,k.final?116:123,0],461);
    box([240,211,0],439,12,162,"dark");
    box([240,170,0],428,70,151,"water");
    for(const j of sides){
      box([240+j*216,156,0],5,103,156,"glass");
      box([240,156,j*78],434,103,5,"glass");
      box([240,105,j*78],441,4,5,"steel");
      box([240+j*217,105,0],5,4,155,"steel");
    }
    for(const [i,v] of [a,b].entries()){
      const x=125+230*i,area=i?9:7,r=18*sqrt(area),deck=135+35*(v+2)/area-73;
      rod([x,deck+73,0],[x,deck,0],r,i?"blue":"mint");
      // The 2 cm graduations travel with the hull. The ring is the
      // intersection with the fixed free surface, not a painted stripe.
      box([x,deck+37,r],26,72,3,"dark");
      for(let n=1;n<=10;n++)rod([x-9,deck+73-7*n,r+2],[x+(n%5?1:11),deck+73-7*n,r+2],1.15,"chalk");
      hoop([x,135,0],r+1.5,1.8,"ray",[0,1,0]);
      rod([x-16,135,r+4],[x+16,135,r+4],1.7,"ray");
      rod([x,deck+3,0],[x,deck-3,0],r+4,"steel");
      for(let j=0;j<Math.ceil(v/2.5);j++){
        const p=x+((j%2)*2-1)*19,z=(j<2?-1:1)*18,h=10*min(2.5,v-2.5*j);
        box([p,deck-3-h/2,z],34,h,30,"wood");
        box([p,deck-3.4-h/2,z],4,h+1,31,"brass");
      }
      if(k.final){
        const y=18+(side===i?m*16:0);
        box([x,50,49],55,77,10,"slate");
        for(let j=0;j<=16;j++)box([x-15,18+4*j,56],j%4?6:13,1,2,"chalk");
        for(let j=1;j<=4;j++)box([x+16,10+16*j,57],12,14,4,j<=m&&side===i?"brass":"steel");
        rod([x,11,60],[x,y,60],2,"chrome");hoop([x,y,60],6,2,"brass");
        if(!t)k.pad(i?"右の棚から荷を移す":"左の棚から荷を移す",[x,y,60],"haul"+i,[[125,20],[355,20],[355,84],[125,84]].map(([a,b])=>[a,b-2,60,a,b]));


      }else{
        // External measuring staffs stand in front of the tank rim, so
        // the carriage never passes behind the rim or through the water.
        const p=i?444:36,h=174-v*13,z=94;
        box([p,210,81],22,12,45,"dark");
        rod([p,36,z],[p,205,z],4,"steel");
        rod([p,31,z],[p,38,z],7,"dark");
        for(let j=0;j<=10;j++){
          const y=174-j*13;
          rod([p,y,z+3],[p+(i?-1:1)*(j%5?10:16),y,z+3],j%5?1.1:1.6,"chalk");
        }
        box([p,h,z],17,14,18,"brass");rod([p,h,z+8],[p,h,z+16],5,"slate");
        k.slide(i?"右の積荷レバー":"左の積荷レバー",[p,h,z+16],i?"right":"left",[0,10].map(d=>[p,174-d*13,z+16,i?453:27,173-13*d]));
      }
    }
    if(k.final){
      for(const x of [43,437])box([x,65,0],12,82,14,"slate");
      box([240,23,0],421,12,16,"steel");
      box([240,11,60],280,7,12,"steel");
      for(const x of [125,355])box([x,17,28],14,13,67,"steel");
      if(t){
        const h=v=>135+35*(v+2)/7;
        const l=h(a),r=135+35*(b+2)/9;
        rod([125,l,63],[355,r,63],2.25,abs(l-r)<1e-8?"glow":"laser");
        for(const [x,y] of [[125,l],[355,r]])rod([x,y,42],[x,y,63],3,"chalk");
      }
      if(t)mark("荷を戻すレール",[360,23,0],"restore");
    }
  });

  solid("spring-scale-buoyancy",(k,[d,a,v,f,angle,kept])=>{
    const {box,ball,rod,coil,mark}=k;
    k.view(-16,13,[224,120,0],442);
    k.baseplate(222,216,430,141);
    const bottom=73+d,q=clamp((184*(d-20)-66*v)/(184-66),0,40),surface=93+(v-q)*66/184;
    box([133,210,0],188,10,100,"slate");
    box([133,(surface+205)/2,0],184,205-surface,95,"water");
    for(const s of sides){
      box([133,148,49*s],188,115,3,"glass");
      box([133+93*s,148,0],3,115,98,"glass");
      rod([39,91,s*49],[227,91,s*49],1.8,"steel");
    }
    k.stand(56,14,-57,215);
    rod([56,14,-57],[133,14,-57],4,"chrome");
    rod([133,14,-57],[133,14,0],4,"steel");
    const tension=d===132?0:8-q/10,extension=7+tension;
    // The hoist meter reads line tension, including a slack cable
    // when the tank floor supports the block.
    rod([241,18,-55],[241,51,-55],4,"steel");
    rod([133,14,-57],[241,18,-55],4,"chrome");
    gauge(k,241,51,-51,30,tension/8,"sun");
    if(!tension)box([133,205,48],68,3,6,"laser");
    rod([95,12,-57],[95,12,0],4,"chrome");
    wheel(k,95,12,0,9);
    rod([95,3,0],[133,3,0],1.3,"steel");
    rod([133,3,0],[133,10,0],1.5,"steel");
    if(tension)rod([133,10+extension,0],[133,bottom-43,0],1.4,"steel");
    else k.path(sample(24,t=>[133+11*sin(PI*t),17+(bottom-60)*t,0]),1.45,"steel");
    coil([133,10,0],[133,10+extension,0],8,4,.93,"copper");
    box([133,bottom-20,0],66,40,95,"brass");
    rod([133,bottom-45,0],[133,bottom-40,0],9,"slate");
    for(const u of [109,157])for(const j of sides)disc(k,[u,bottom-20+12*j,48],2.8,"steel",3);
    // Fixed immersion stops, 100 mL for every ten units below
    // the brim. Do not move this datum when water has already spilled.
    box([184,113,53],20,54,5,"dark");
    for(let i=0;i<=4;i++)box([184,93+10*i,56],i%2?12:18,2,2,"chalk");
    rod([154,bottom,54],[173,bottom,54],2,"sun");
    rod([42,surface,52],[224,surface,52],1.35,"ray");
    if(k.final&&angle!=null){
      const {w,h,depth,bowl,point,handle,water,surface}=kit.studio.overflowJug(angle,kept);
      k.view(-14,14,[240,120,0],470);
      k.baseplate(446,216,31,110);
      // Withdraw the filling tube once the last water has spilled. The
      // jug swings on a bearing above the pan, free of the tank spout.
      const ready=v===40;
      rod([224,94,0],[ready?244:320,101,0],4,"chrome");
      const base=105+h,edge=depth/2;
      box([334,207,0],100,18,80,"dark");
      box([336,base+.5,0],91,2,62,"chrome");
      box([329,207,41],63,14,4,"rubber");
      if(f)box([300+kept*.725,207,44],kept*1.45,7,2,"glow");
      if(tension)box([300+(8-tension)*14.5,207,46],2,14,2,"sun");
      ball([371,207,42],6,f?"glow":"hot",3,2);
      const roll=rad(angle);
      for(const s of sides){
        box([...point(-.5,.5),s*(edge+1)],w,h,2,"glass",roll);
        for(let j=0;j<4;j++)rod([...bowl[j],s*edge],[...bowl[(j+1)%4],s*edge],j===3?1:1.35,j===3?"chrome":"steel");
      }
      for(const x of [0,-1])box([...point(x,.5),0],1.6,h,depth,"glass",roll);
      for(const p of bowl)rod([...p,-edge],[...p,edge],1.4,"chrome");
      box([...point(-.5,1),0],w,1.4,depth,"glass",roll);
      k.prism(water,0,depth,"water");
      for(const s of sides)rod([...surface[0],s*edge],[...surface.at(-1),s*edge],1.35,"ray");
      for(let i=1;i<8;i++)rod([...point(-1,i/8),edge+2],[...point(i%2?-.92:-.84,i/8),edge+2],1,"chalk");
      rod([376,211,-35],[376,105,-35],4,"slate");
      rod([376,105,-37],[376,105,28],4,"chrome");
      const arc=sample(12,t=>[376+58*cos(PI*t/3),105+58*sin(PI*t/3),27]);
      k.path(arc,2,"slate");
      for(let i=0;i<arc.length;i+=3)disc(k,arc[i],3,"chalk");
      rod([376,105,27],[...handle,27],3,"brass");
      disc(k,[376,105,28],6,"copper",5);
      disc(k,[...handle,31],7,ready?"sun":"rubber",11);
      const loss=(v-kept)*66*95/(68*50);
      box([413,211,0],72,4,54,"slate");
      if(loss>0){
        box([413,209-loss/2,0],68,loss,50,"water");
        box([413,209-loss,25],68,1.8,2,"ray");
      }
      for(const s of sides){
        box([413,183,s*26],72,52,2,"glass");
        box([413+s*35,183,0],2,52,50,"glass");
        rod([378,157,s*26],[448,157,s*26],1.35,"chrome");
      }
      for(let i=1;i<=5;i++)rod([445,209-i*5*66*95/3400,27],[435,209-i*5*66*95/3400,27],1,"chalk");
      k.slide("つり下げた物体",[133,bottom-20,48],"block",[[133,53,48,133,53],[133,185,48,133,185]]);
      mark("ばねばかり",[133,10+extension/2,8]);
      mark("計量皿",[334,207,44],"weigh");
      mark("あふれ口",[226,94,0]);
      if(ready)k.slide("取っ手",[...handle,36],"tilt",arc.map(([x,y])=>[x,y,36,x,y]));
      return;
    }
    rod([224,94,0],[307,110,0],6,"chrome");
    k.path([[307,110,0],[315,113,0],[316,120,0]],5.5,"steel");
    box([342,202,0],118,26,108,"dark");
    rod([342,189,0],[342,184,0],52,"steel");
    // 1 unit of immersion displaces a slab 66 × 95. Choose the
    // collecting cylinder radius so one graduation is exactly 50 mL.
    const dv=66*95,r=sqrt(dv/(1.5*PI));
    beaker(k,342,184,0,r+1.6,72.5,v*1.5);
    const reference=a?a-tension:0;
    box([320,201,55],62,16,4,"rubber");
    if(f&&v)box([291+v*.725,201,58],v*1.45,7,2,"glow");
    if(a&&reference>=0&&reference<=4)box([291+reference*14.5,201,60],2,15,2,"sun");
    ball([365,201,55],6,f?"glow":"hot",3,2);
    ball([103,14,-57],6,a?"glow":"rubber");
    k.slide("つり下げた物体",[133,bottom-20,48],"block",[[133,53,48,133,53],[133,185,48,133,185]]);
    mark("ばねばかり",[133,10+extension/2,8],"air");
    mark("計量皿",[342,184,47],k.final?"water":"catchCup");
    mark("あふれ口",[226,94,0]);
  });

  solid("bernoulli",(k,[a,b,speed,mode=0])=>{
    const {box,rod,path,hoop,arrow,mark}=k;
    k.view(-19,14,[236,128,0],460);
    k.baseplate(235,217,454,139);
    const live=k.final&&mode>=0,fast=k.prior[1]?.[0]!==3;
    if(live&&!mode)a=b=-1;
    const y=156,r=43,t=r/sqrt(2),pressure=live?(fast?[30,25.5,30,12]:[30,29.5,30,28]):[30,28,30,22];
    for(const [p,q,r1,r2] of [[23,165,r,r],[165,269,r,t],[269,454,t,t]]){
      rod([p,y,0],[q,y,0],r1,"glass",r2);
      rod([p,y,0],[q,y,0],r1-1.8,"water",r2-1.8);
    }
    for(const [p,v] of [[40,r],[163,r],[272,t],[438,t]]){
      hoop([p,y,0],v,3,"chrome",[1,0,0]);
      box([p,201,0],11,32,30,"slate");
    }
    // Two streamlines bracket the probes. They follow the change
    // of cross-section, while the arrows encode the speed ratio.
    for(const sign of sides){
      path([[24,y+sign*26,8],[165,y+sign*26,8],[269,y+sign*26/sqrt(2),8],[452,y+sign*26/sqrt(2),8]],1.25,"ray");
      for(const [a,b,h] of [[42,70,26],[347,403,26/sqrt(2)]]){
        const Y=y+sign*h;
        arrow([a,Y,8],[b,Y,8],2.85,"dark");
        arrow([a,Y,11],[b,Y,11],1.95,"glow");
      }
    }
    const ports=[89,145,329,404];
    ports.forEach((x,i)=>{
      const h=[162,106,162,134][i];
      if(i%2===0){
        path([[x-24,y,0],[x,y,0],[x,h,46]],4,"brass");
        hoop([x-24,y,0],5,1.65,"chrome",[1,0,0]);
        rod([x-26,y,0],[x-24,y,0],3.6,"dark");
      }else{
        const v=y-(i<2?r:t);
        rod([x,v,0],[x,v-11,0],5,"steel");
        path([[x,v-11,0],[x,v-11,14],[x,h,32],[x,h,46]],3.4,"chrome");
      }
      rod([x,h,46],[x,h,53],8,"brass");hoop([x,h,53],7,1.5,"chrome");
    });
    k.stand(217,48,-47,216);
    rod([217,48,-47],[217,48,-30],5,"chrome");
    gauge(k,217,47,-25,38,a<0||b<0?null:.5+(pressure[a]-pressure[b])/(live?40:16),"glow",live?10:8,true);
    for(const [j,i] of [a,b].entries()){
      const u=j?240:194,x=i<0?166+j*98:ports[i],h=i<0?72:[162,106,162,134][i];
      const hose=sample(18,q=>[u+q*(x-u),69+q*(h-69)+(i<0?-13:13)*sin(PI*q),-25+81*q]);
      const mat=j?"blue":"red";
      rod([u,65,-25],[u,73,-25],5,mat);
      path(hose,3.3,mat);rod([x,h,50],[x,h,62],6,mat);
      hoop([x,h,59],8.5,2,mat);
      if(!live)k.pad(j?"低圧側ホース":"高圧側ホース",[x,h,58],"lead"+j,plateMap(62,52,433,194,(x,y)=>[x,y,58]));
    }
    mark("差圧計",[217,46,-19]);
    if(live){
      // A two-channel quick coupler pays out both sensing lines
      // in the order the ports are touched.
      rod([217,70,-22],[235,115,54],4.2,"steel");
      rod([215,115,56],[255,115,56],5.5,"chrome");
      for(const j of sides)disc(k,[235+17*j,115,58],6.7,j===-1?"red":"blue",9);
      disc(k,[235,115,58],10,"brass",12);
      k.pad("二連プローブ",[235,115,58],"probe",plateMap(47,48,443,194,(x,y)=>[x,y,58]));
    }
    if(k.final){
      k.stand(387,64,-48,216);
      rod([387,58,-48],[387,58,-39],5,"chrome");
      gauge(k,387,52,-35,37,speed/6,"sun",6);
      k.slide("流速の指針",[387-31*cos(speed*PI/6),52-31*sin(speed*PI/6),-28],"speed",sample(24,t=>[387-31*cos(t*PI),52-31*sin(t*PI),-28,394-56*cos(t*PI),77-56*sin(t*PI)]));
    }
  });

  solid("gas",(k,[left,T,open,Ty=T,mode=0,...parts])=>{
    const {box,ball,rod,coil,arrow,mark}=k;
    if(k.final){
      k.view(12,15,[242,129,0],460);
      k.baseplate(239,211,441,133);
      const X=q=>210*(sqrt(q/300)-1);
      for(const i of [0,1]){
        const cx=73+104*i,count=i?12-left:left;
        box([cx,123,0],95,164,108,"glass");
        box([cx,201,0],95,10,108,"slate");
        for(const s of sides){
          rod([cx-46*s,41,52],[cx-46*s,196,52],2.5,"chrome");
          rod([cx-46,41,s*52],[cx+46,41,s*52],2,"blue");
        }
        box([cx+46,119,0],2,151,105,"brass");
        const cloud=[[-24,65,9],[22,142,-9],[24,85,26],[-10,117,-30],[28,60,-26],[-23,159,18],
          [7,97,3],[-30,91,-15],[30,113,-16],[5,151,8],[-4,77,-27],[11,129,22]];
        for(let j=0;j<count;j++){
          const [u,y,z]=cloud[j],pos=[cx+(i?-u:u),y,i?-z:z];
          ball(pos,6,i?"mint":mode>=0&&j>1?"blue":"hot");
        }
        const x=i?1:sqrt(T/300),y=i?1:sqrt(Ty/300);
        arrow([cx-20,167,55],[cx-20+32*x,167,55],2.25,"sun");
        arrow([cx-20,167,55],[cx-20,167-32*y,55],2.25,"ray");
        // Wall loads compare N⟨v²⟩. Equal-length velocity arrows alone
        // cannot show equal pressures when particle counts differ.
        box([cx,194,57],91,21,5,"rubber");
        for(const [j,speed] of [x,y].entries()){
          const w=count*speed*speed*2.45,v=189+j*10;
          box([cx-41+w/2,v,60],w,6,2,j?"ray":"sun");
        }
      }
      k.stand(340,42,-12,210);
      box([340,119,2],188,184,18,"dark");
      if(mode>=0){
        const d=parts.length?parts:[1,1,1,1];
        for(let i=0;i<2;i++){
          const l=262+104*i,p=262+85*i,v=j=>36*Math.sqrt(j);
          for(let j=0;j<=4;j++){
            rod([p+v(j),65,14],[p+v(j),137,14],1,"slate");
            rod([p,137-v(j),14],[p+72,137-v(j),14],1,"slate");
          }
          const x=d[2*i],y=d[2*i+1],a=[p+v(x),137-v(y),17],c=i?"blue":"sun";
          arrow([p,137,17],a,2.5,c);ball(a,6,c);
          const w=8*(x+y);
          box([p+36,170,15],67,13,3,"rubber");
          box([p+4+w/2,170,18],w,7,3,c);
          k.pad(i?"B 組の速度を調整":"A 組の速度を調整",a,"pair"+i,plateMap(l,49,l+76,125,(x,y)=>[p+36*(x-l)/38,137+36*(y-125)/38,17]));
        }
        return;
      }
      for(let a=0;a<=12;a+=3){
        const h=X(300+50*a);
        rod([263+h,42,13],[263+h,196,13],1,"slate");
        rod([263,196-h,13],[417,196-h,13],1,"slate");
      }
      const at=(x,y)=>[263+X(x),196-X(y),19];
      rod(at(T,300),at(T,Ty),2,"sun");rod(at(300,Ty),at(T,Ty),2,"ray");
      ball(at(T,Ty),7,"hot");
      k.pad("速度の 2 成分を調整",at(T,Ty),"components",[[300,300],[900,300],[900,900],[300,900]].map(([x,y])=>[...at(x,y),286+X(x),196-X(y)]));
      return;
    }
    k.view(21,19,[239,130,0],449);
    k.baseplate(240,215,435,169);
    box([240,185,0],411,15,136,"steel");
    box([240,110,0],402,138,123,"glass");
    for(const z of [-62,62]){
      for(const x of [39,441])rod([x,38,z],[x,181,z],3,"chrome");
      rod([39,40,z],[441,40,z],2.5,"slate");
    }
    for(const z of [-61,61])rod([240,25,z],[240,180,z],4,"steel");
    box([240,open?55:109,0],8,open?36:139,122,"slate");
    for(const z of [-39,39])rod([240,open?15:36,z],[240,41,z],3,"steel");
    if(open)box([240,151,0],8,54,122,"slate");
    rod([240,open?15:36,-39],[240,open?15:36,39],5,"brass");
    // A fixed spatial sample keeps the thermometer comparison stable.
    // Populate both halves of the height even at the initial 6:6 split.
    // Leave clearance at the walls for the longest (900 K) velocity vector.
    const sites=[[76,74,15],[190,139,16],[112,137,-31],[192,74,-29],[74,125,-4],
      [128,92,31],[168,105,-20],[151,140,16],[125,72,-32],[95,96,-28],[168,73,29]];
    const site=(hot,j)=>{
      const [x,y,z]=sites[j];
      return hot?[x,y,z]:[480-x,y,-z];
    };
    for(let i=0;i<12;i++){
      const hot=i<left,j=hot?i:i-left,v=hot?sqrt(T/300):1;
      const near=open&&(hot?left>1&&i===left-1:left<11&&i===11);
      const [x,y,z]=near?[hot?185:295,99,30]:site(hot,j);
      if(near){
        ball([x,y,z],11,hot?"hot":"mint");
        const ends=[[185,99,30,200,75],[295,99,30,280,75]];
        k.slide(hot?"ゲートを通って右室へ":"ゲートを通って左室へ",[x,y,z],hot?"crossR":"crossL",ends);
        continue;
      }
      ball([x,y,z],8,hot?"hot":"mint");
      const r=17*v,theta=2.3*i,phi=.55*cos(i);
      arrow([x,y,z],[x+r*cos(theta)*cos(phi),y+r*sin(theta)*cos(phi),z+r*sin(phi)],1.5,hot?"sun":"glow");
    }
    for(const x of [139,341]){
      box([x,204,0],176,20,104,"dark");
      if(x===139)coil([58,200,49],[220,200,49],7,12,1.8,T>300?"laser":"copper");
    }
    const speed=sqrt(T/300),tip=r=>[61+192*r,178,82];
    box([237,194,74],401,44,10,"dark");
    for(let i=0;i<=12;i++){
      const x=tip(sqrt(1+i/6))[0];
      rod([x,183,81],[x,i%3?187:191,81],.9,"chalk");
    }
    arrow(tip(0),tip(speed),3,"sun");ball(tip(speed),6,"hot");
    arrow([61,202,82],[253,202,82],3,"glow");
    k.slide("左室の二乗平均平方根速度",tip(speed),"rms",[[...tip(1),281,176],[...tip(sqrt(3)),56+225*sqrt(3),176]]);
    mark("仕切りゲート",[240,open?15:36,0],k.final?undefined:"gate");

    k.atlas?.(0,1,["左室の粒子",site(true,0)],["右室の粒子",site(false,0)]);
  });

  solid("gas-laws",(k,[v,T,a,p0,cell,guess=100,pieces=0,forecastT=0])=>{
    const {box,ball,rod,hoop,coil,mark}=k;
    k.view(k.final?-28:-15,k.final?14:13,[236,121,0],439);
    k.baseplate(239,210,427,155);
    const x=56+72*v,j=56+72*(cell!=null?v:a);
    for(const h of [51,350]){
      box([h,173,0],21,72,48,"dark");
      rod([h-5,119,0],[h+5,119,0],52,"slate");
    }
    rod([56,119,0],[345,119,0],48,"glass");
    rod([x,119,0],[440,119,0],5,"chrome");
    rod([440,119,0],[452,119,0],20,"brass");
    rod([x-7,119,0],[x+7,119,0],47,"steel");
    hoop([x-3,119,0],46,2.7,"rubber",[1,0,0]);
    for(let i=0;i<12;i++){
      const h=66+(x-86)*(i%4)/3,z=21*cos(i);
      ball([h,119+25*(Math.floor(i/4)-1),z],4.5,T>300?"hot":"ray");
    }
    k.stand(354,45,-58,209);
    rod([56,46,0],[352,46,0],4,"chrome");rod([352,46,-58],[352,46,0],4,"chrome");
    rod([56,46,0],[56,74,0],4,"steel");
    for(let i=3;i<=16;i++)hoop([56+18*i,46,0],5,1,"dark",[1,0,0]);
    box([j,45,0],19,16,24,"brass");
    rod([j,p0?37:13,0],[j,p0?85:61,0],4,p0?"mint":"red");
    box([j,p0?33:13,0],26,6,14,"dark");
    if(!k.final||cell==null)gauge(k,412,54,-32,32,T/150-2,"laser",6);
    rod([412,82,-35],[412,207,-35],4,"steel");
    const heater=T>300?"laser":"copper";
    coil([69,184,9],[331,184,9],13,17,2.4,heater);
    // Expose the heater return around the left of the console.
    k.path([[69,171,9],[67,171,26],[67,184,48],[111,184,48],[136,184,21]],3.2,heater);
    box([70,184,50],23,30,18,"dark");
    ball([70,184,60],6,T>300?"laser":"copper");
    rod([x,119,45],[x,119,57],7,"mint");
    // The plot sits on the console. Its horizontal coordinate follows the ram.
    // Forecasts and the ram share one pressure scale. The historical
    // bath can reach 800 kPa; cartridges have a 550 kPa chart limit.
    const capped=cell!=null||!k.final;
    const at=(v,p=400/v)=>[56+72*v,220-(capped ? .145*min(550,p) : .1*p),91];
    box([228,177,86],274,91,8,"dark");
    const ticks=capped?[100,200,300,400,500]:[100,300,500,700];
    for(const p of ticks)rod(at(.65,p),at(4.15,p),1.15,"slate");
    if(k.final){
      for(let i=3;i<=16;i++)ball(at(i/4),2.8,"blue");
      k.path(sample(52,t=>at(.75+t*3.25)),1.3,"ray");
    }else for(let i=3;i<=16;i++)rod(at(i/4,100),at(i/4,550),i%4?.7:1.3,"slate");
    const reading=at(v,4*T/(3*v));
    if(p0)k.rod(at(v,p0),reading,2.3,"sun");
    k.rod([x,119,45],[x,119,92],4,"chrome");
    k.rod([x,119,92],reading,1.15,"chalk");
    ball(reading,5,p0?"brass":"mint");
    if(cell!=null&&4*T/(3*v)>550)k.arrow(reading,[x,122,91],2.2,"laser");
    if(!k.final){
      const location=(v,p)=>[...at(v,p).slice(0,2),98];
      hoop(location(v,guess),8,2.1,"sun");
      rod(location(v,guess),location(v,4*T/(3*v)),1.4,"sun");
      k.pad(k.atlas?"等温線に沿ってピストンを動かす":"グラフで体積と圧力を予測",location(v,guess),"forecast",[[.75,550],[4,550],[4,100],[.75,100]].map(([q,p])=>[...location(q,p),56+72*q,222-.2*p]));
      mark("体積固定ピン",[j,13,0]);mark("加熱コイル",[85,184,48]);
      return;
    }
    if(cell!=null){
      const v1=k.prior[0][0],target=400/v1;
      rod(at(.75,target),at(4,target),1,"uv");ball(at(v1,target),3,"uv");
      if(v>v1){
        // The temperature forecast is a rail along the top of the plot.
        const fx=105+(forecastT?(forecastT-300)/2:0);
        rod([105,110,91],[351,110,91],1.6,"slate");
        ball([fx,110,94],4.5,forecastT?"sun":"slate");
        if(!p0)k.slide("平衡温度を予測",[fx,110,94],"predictT",[[105,110,94,105,106],[351,110,94,351,106]]);
      }
      if(p0)mark("体積固定ピン",[x,33,0],"cool");
      else k.slide("等温でピストンを引く",[x,119,57],"pull",[[110,119,57,110,60],[344,119,57,344,60]]);
      const names=["C/5","C/2","2C"],lift=y=>36+58*(y-37)/74;
      box([x,56,10],26,62,16,"slate");
      for(let i=0;i<5;i++)box([x,lift(34+14*i),20],23,8,6,i<pieces?"brass":"steel");
      for(let i=0;i<3;i++){
        const axis=36+58*i;
        box([412,axis,-13],64,37,24,"slate");
        for(let j=-2;j<=2;j++){
          const p=412+11*j;
          box([p,axis,7],9,25,24,cell===i+1&&j+3<=pieces?"steel":"red");
          rod([p,axis+12,7],[p,axis+18,7],2,"chrome");
        }
        if(!p0)k.slide("熱源を挿入 "+names[i],[412,axis,20],"heat"+i,[
          [412,axis,20,422,37+74*i],...[23,34,48,62,76,90].map(y=>[x,lift(y),20,x,y])
        ]);
      }
      return;
    }
    if(!p0)k.slide("等温線に沿ってピストンを動かす",reading,"iso",sample(52,t=>{
      const d=.75+t*3.25;return [...at(d),56+72*d,233-.1*400/d];
    }));
    else mark("体積を固定",reading);
    {
      if(p0)mark("体積固定ピン",[j,33,0],"unlock");
      else k.slide("体積固定ピン",[j,13,0],"latch",[[110,13,0,110,26],[344,13,0,344,26]]);
      k.slide("熱源の温度調節",[412-26*cos(PI*(T-300)/150),54-26*sin(PI*(T-300)/150),-24],"bath",sample(24,t=>[412-26*cos(t*PI),54-26*sin(t*PI),-24,411,185-135*t]));
    }
  });

  solid("heat",(k,[r,a,b,T,D,bits,...order])=>{
    const {box,ball,rod,hoop,mark}=k,temps=[a,b,T,D];
    const hue=t=>t>=70?"red":t>=45?"hot":t>=30?"mint":"blue";
    if(!k.phase){
      // The model weights, not the actual masses of arbitrary materials,
      // are proportional to heat capacity. Their separation represents
      // the 40 K difference between the original temperatures.
      const idle=!bits&&order[0]==null,q=bits?60-T:order[0]??20;
      const theta=bits||idle?0:.069*Math.tanh((r*(40-q)-q)/7);
      const x=80+8*q,y=126,z=4;
      const node=t=>[x+8*(t-q)*cos(theta),y+8*(t-q)*sin(theta),z];
      const A=node(0),S=node(40);
      k.view(-8,11,[240,124,12],482);
      k.baseplate(240,225,440,160);
      box([240,181,-6],396,26,80,"slate");
      for(const X of [138,342]){
        rod([X,169,-29],[X,54,-29],5,"chrome");
        thermometer(k,X,96,-12,85,(X===138?a:T)/100);
      }
      // The beam rocks about the front carriage. The two small pans
      // swivel freely about their axles, so the loads remain level.
      const mid=node(q);
      k.beam(A,mid,9,19,"brass");k.beam(mid,S,9,19,"mint");
      for(let i=0;i<=40;i++){
        const [X,Y]=node(i);
        box([X,Y,14],i%5?1.3:2.1,i%5?7:13,1.5,i%5?"slate":"ceramic",theta);
      }
      for(const [X,Y] of [A,S]){
        rod([X,Y,-6],[X,Y,16],5,"steel");
        rod([X,Y,15],[X,Y,18],3.5,"brass");
        rod([X,Y-10,z],[X,Y,z],4,"chrome");
        const size=X<240?31:24*Math.cbrt(r)+3;
        rod([X,Y-10,z],[X,Y-15,z],size,"steel");
        if(idle){
          rod([X,168,z],[X,Y+6,z],5,"steel");
          box([X,Y+6,z],24,5,18,"rubber");
        }
      }
      ball([A[0],A[1]-39,z],25,hue(a),24,25);
      if(bits){
        k.path([[104,113,9],[122,105,26],[358,105,26],[376,113,9]],3.4,"copper");
        for(const X of [104,376])ball([X,113,9],5,"brass");
      }
      const radius=24*Math.cbrt(r),height=44*Math.cbrt(r);
      for(let j=0;j<r;j++){
        const top=S[1]-15-height*(j+1)/r;
        rod([S[0],S[1]-15-height*j/r,z],[S[0],top,z],radius,hue(T));
        hoop([S[0],top,z],radius,1.5,"ceramic",[0,1,0]);
      }
      rod([S[0],S[1]-15-height,z],[S[0],S[1]-18-height,z],radius*.85,"slate");
      // Keep all forty divisions visible when the pan is lowest.
      box([240,161,33],350,16,12,"dark");
      rod([80,159,41],[400,159,41],2.2,"chrome");
      for(let i=0;i<=40;i++)box([80+i*8,164,42],i%5?1.4:2,i%5?4:8,2,"ceramic");
      const col=bits?"glow":"sun";
      k.prism([[x,126],[x-19,157],[x+19,157]],30,9,"slate");
      rod([x,126,-8],[x,126,40],5,"brass");
      rod([x,126,36],[x,126,42],3,col);
      box([x,156,37],35,7,12,"steel");
      rod([x,146,34],[x,146,47],10,"rubber");
      hoop([x,146,48],9,1.8,col);
      box([x,158,46],3,16,2,col);
      if(!bits)k.slide("天びんの支点",[x,146,48],"hingeQ",
        Array.from({length:41},(_,i)=>[80+8*i,146,48,60+9*i,132]));
      else mark("試料と石を交換",[102,199,56],"fresh");
      if(bits){
        box([102,199,34],47,34,21,"steel");
        rod([102,199,45],[102,199,56],12,"red");
      }
      box([276,200,35],223,38,25,"dark");
      for(let j=0;j<5;j++){
        box([192+42*j,200,51],36,27,9,j<r?hue(T):"slate");
        box([184+42*j,200,56],2,19,2,j<r?"mint":"steel");
      }
      const stop=j=>[192+42*j,200,59,173+50*j,208];
      k.slide("同じ熱容量の試料片を増減",stop(r-1).slice(0,3),"pack",[stop(0),stop(4)]);
      // Original classroom anchors identify the two loads.
      k.atlas?.(["温めた石 A",[A[0],A[1]-39,29]],["試料ブロック",[S[0],S[1]-15-height/2,z+radius]]);
      return;
    }
    k.view(k.final?15:12,k.final?37:29,[239,k.final?128:124,0],k.final?482:435);
    k.baseplate(240,204,430,k.final?292:179);
    if(k.final){
      const count=r,archived=count===1;
      const place=[[92,157,-92],[388,157,92],[388,157,-92],[92,157,92]];
      box([240,173,0],361,24,224,"dark");
      for(const [j,[x,y,z]] of place.entries()){
        const mat=hue(temps[j]),n=j===3?count:1;
        const radius=31*Math.cbrt(n),tall=57*Math.cbrt(n);
        rod([x,161,z],[x,148,z],radius+8,"steel");
        if(j<2)ball([x,127,z],31,mat,26,35);
        else{
          for(let i=0;i<n;i++){
            const top=150-tall*(i+1)/n;
            rod([x,150-tall*i/n,z],[x,top,z],radius,mat);
            hoop([x,top+2,z],radius,2,"chrome",[0,1,0]);
          }
          if(!archived&&(bits&(5<<(j-2)))!==(5<<(j-2))){
            const gripY=145-tall;
            for(const s of sides)rod([x+19*s,gripY+6,z],[x+19*s,gripY-8,z],2.5,"chrome");
            rod([x-20,gripY-8,z],[x+20,gripY-8,z],5,"brass");
            // The carrying plane is above both stones, permitting
            // diagonal and interrupted transfers without camera tricks.
            const corners=plateMap(48,14,432,226,(u,v)=>[92+296*(u-90)/300,gripY-8,-92+184*(v-45)/150]);
            k.pad(j===2?"S を温石に当てる":"D を温石に当てる",[x,gripY-8,z],j===2?"trayS":"trayD",corners);
          }
        }
        const sx=x+(x<240?1:-1)*(radius+12);
        rod([x,136,z],[sx,136,z],4,"steel");
        thermometer(k,sx,143,z,100,temps[j]/100);
      }
      const edges=[[0,2],[0,3],[1,2],[1,3]];
      edges.forEach(([a,b],i)=>{
        const [x,,z]=place[a],[p,,q]=place[b],X=(x+p)/2,Z=(z+q)/2,on=bits&(1<<i);
        // Guides for a single transfer, not permanent thermal contacts.
        rod([x,151,z],[p,151,q],5,"steel");
        box([X,145,Z],45,28,41,"slate");
        rod([X,137,Z],[X,on?126:113,Z],7,"chrome");
        box([X,on?125:111,Z],40,9,24,on?"mint":"brass");
        const dir=archived?-1:1;
        if(!on)k.arrow([X+dir*(p-x)*.05,101,Z+dir*(q-z)*.08],[X-dir*(p-x)*.05,101,Z-dir*(q-z)*.08],2,"sun");
        else for(let j=0;j<=order.indexOf(i);j++)box([X-13+j*8,120,Z],3,1,13,"chalk");
      });
      if(archived)for(let j=0;j<2;j++)if((bits&(3<<(2*j)))!==(3<<(2*j))){
        const [x,,z]=place[j];
        const corners=plateMap(90,45,390,195,(u,v)=>[92+(u-90)*296/300,127,-92+(v-45)*184/150]);
        k.pad(j?"石 B をどの試料に当てる？":"石 A をどの試料に当てる？",[x,127,z],"deliver"+j,corners);
      }
      if(!archived){
        const heatS=T-20,heatD=count*(D-20);
        box([240,154,-39],169,10,46,"slate");
        for(const [z,h,c]of [[-48,heatS,"laser"],[-30,heatD,"sun"]]){
          box([240,148,z],150,3,9,"dark");
          if(h>0)box([165+.75*h,146,z],1.5*h,3,8,c);
          for(let i=0;i<=10;i++)box([165+15*i,147,z+6],1.6,2,i%5?3:6,"chalk");
        }
        if(heatS)for(const f of [.9,1])box([165+1.5*f*heatS,143,-30],1.85,3,15,"chalk");
      }
      rod([240,161,0],[240,140,0],19,"red");
      if(bits)mark("試料と石を交換",[240,140,0],"fresh");
      return;
    }
    box([240,184,0],367,33,94,"dark");
    for(const z of [-29,29])rod([53,163,z],[427,163,z],4,"chrome");
    // The strips have equal volumes for every assembly. Their total
    // volume scales with heat capacity, not with the square of r.
    const radius=24*Math.cbrt(r),height=44*Math.cbrt(r);
    rod([240,164,0],[240,157,0],radius+3,"steel");
    for(let j=0;j<r;j++){
      const top=157-height*(j+1)/r;
      rod([240,157-height*j/r,0],[240,top,0],radius,hue(T));
      hoop([240,top,0],radius,1.6,"ceramic",[0,1,0]);
    }
    rod([240,157-height,0],[240,152-height,0],radius*.8,"slate");
    rod([240,144,0],[240,144,47],4,"copper");
    thermometer(k,240,147,49,108,T/100);
    for(let j=0;j<=k.phase;j++){
      const t=temps[j],dir=j?1:-1,used=bits&(1<<j),x=240+dir*133;
      box([x,159,0],60,9,77,"steel");ball([x,130,0],27,hue(t),26,36);
      box([x,139,-30],50,27,13,"slate");rod([x,127,-30],[x,82,-30],5,"steel");
      rod([x-23,80,-30],[x+23,80,-30],8,"wood");
      rod([x,146,15],[x,146,39],4,"copper");
      thermometer(k,x,147,42,108,t/100);
      if(!used)k.arrow([x-36*dir,130,26],[240+dir*(radius+9),130,26],2.1,"sun");
      if(!used)k.slide(j?"B を S に接触させる":"A を S に接触させる",[x,127,30],"contact"+j,
        [[x,127,30,231+dir*164,80],[240,127,30,240,73]]);
      else k.ball([x,97,9],4,"glow");
    }
    if(k.phase||bits){
      box([240,187,69],58,24,27,"steel");
      if(bits)rod([240,174,69],[240,164,69],11,"red");
      else for(const i of sides)box([240+i*13,171,69],24,10,21,i<0?"copper":"brass");
    }
    if(k.phase||bits)mark(bits?"試料と石を交換":"2 個の石を同時に接触",[240,174,67],bits?"fresh":"both");
  });

  solid("thermo1",(k,[work,bad,...points])=>{
    const {box,ball,rod,hoop,arrow,mark}=k;
    k.view(23,25,[235,121,0],438);
    k.baseplate(231,219,425,176);
    const active=k.final&&points[0]!==-2,high=points[0]===-1?points[1]:0;
    if(points[0]===-1)points=points.slice(2);
    if(points[0]===-2)points=points.slice(1);
    const state=points.at(-1),V=state%3+1,P=Math.floor(state/3)+1,h=191-34*V;
    // One weight per pressure interval. The displacement is linear in the cylinder volume.
    rod([121,192,0],[121,219,0],64,"dark");
    rod([121,192,0],[121,58,0],58,"glass");
    hoop([121,58,0],59,3,"steel",[0,1,0]);
    hoop([121,192,0],59,3,"chrome",[0,1,0]);
    rod([121,h,0],[121,h-10,0],56,"chrome");
    hoop([121,h-3,0],56,2,"rubber",[0,1,0]);
    rod([121,h-11,0],[121,h-25,0],8,"steel");
    for(let i=0;i<P;i++){
      rod([121,h-25-i*16,0],[121,h-39-i*16,0],39,"brass");
      hoop([121,h-29-i*16,0],39,.9,"copper",[0,1,0]);
    }
    for(let j=0;j<15;j++){
      const x=121+36*cos(2.4*j),y=184-(185-h)*(j+.5)/15;
      ball([x,y,33*sin(2.4*j)],4,P*V>3?"hot":"mint");
    }
    for(let i=1;i<=3;i++)rod([104,191-34*i,58],[138,191-34*i,58],1.25,"chalk");
    // The marker follows the actual pressure and volume, including an unfinished loop.
    const pt=v=>[252+74*(v%3),165-56*Math.floor(v/3),-7];
    box([326,120,-25],193,182,23,"dark");
    box([326,211,-25],194,15,49,"steel");
    for(let i=0;i<3;i++){
      rod(pt(3*i),pt(3*i+2),1.8,"slate");rod(pt(i),pt(i+6),1.8,"slate");
    }
    for(let i=0;i<9;i++)disc(k,pt(i),4.5,"steel");
    // A closed loop encloses one 100 J tile per unit winding. A
    // retraced edge cancels and an open stroke encloses nothing.
    const winding=[0,0,0,0];
    for(let j=1;j<points.length;j++){
      const a=points[j-1],b=points[j],dv=b%3-a%3;
      if(dv)for(let y=0;y<Math.floor(a/3);y++)winding[2*y+min(a%3,b%3)]+=dv;
      arrow(pt(a),pt(b),2.65,bad?"laser":dv?"sun":"ray");
    }
    if(!bad&&!state)for(const [i,count] of winding.entries())if(count){
      const x=289+74*(i%2),y=137-56*Math.floor(i/2),n=abs(count);
      for(let j=0;j<n;j++)box([x-29+58*(j+.5)/n,y,-12],58/n-2,39,3,count>0?"brass":"blue");
    }
    ball(pt(state),9,"mint");
    rod([325,193,-15],[325,193,-8],10,"chrome");
    disc(k,[325,193,-8],7,work<0?"blue":work>0?"hot":"slate",5);
    if(active){
      const y=158-50*high;
      rod([204,49,26],[204,166,26],3,"chrome");
      for(let j=0;j<3;j++)box([204,158-50*j,26],28,4,9,"steel");
      box([204,y,40],31,16,25,"brass");
      k.slide("圧力調整用のおもり",[204,y,54],"weights",[[204,158,54,439,165],[204,58,54,439,55]]);
      k.slide("可動ピストン",[121,h,52],"stroke",[[121,157,52,362,188],[121,89,52,362,76]]);
      mark("軌跡の記録針",pt(state));mark("正味の仕事の向きを示すランプ",[325,193,-8]);return;
    }
    mark("圧力調整用のおもり",[121,h-23-16*P,0]);
    mark("可動ピストン",[121,h,52]);
    k.pad("軌跡の記録針",pt(state),"cycle",plateMap(84,21,422,199,(x,y)=>[252+(x-106)*74/147,165+(y-182)*56/72,-7]));
    mark("正味の仕事の向きを示すランプ",[325,193,-8],"new");
  });

  solid("hydrostatic-pressure",(k,[a,g,b,depth,run,load=8])=>{
    const d=clamp(depth||18,18,26),ruler=d=>198-20*(d-18),loads=[4,5,6,8];
    const anchor=k.final?66+42*loads.indexOf(load):54;
    const {box,rod,hoop,arrow,beam,slide,mark}=k;
    k.view(14,13,[238,123,0],457);
    k.baseplate(237,215,438,148);
    const lever=k.final?b/2:.75,h=k.final?(run?Math.cbrt(load*lever):.5):1.5;
    const Y=z=>208-60*z,hook=Y(lever),c=k.final?h/3:a/10;
    const gate=z=>253+(run?10*z:0);
    box([141,211,0],231,7,114,"slate");
    box([32,115,0],7,187,114,"steel");
    for(const z of sides)box([144,116,56*z],215,184,3,"glass");
    k.prism([[36,Y(h)],[gate(h),Y(h)],[253,208],[36,208]],0,106,"water");
    beam([253,208,0],[gate(3),28,0],10,110,"slate");
    for(const z of sides){
      beam([253,208,47*z],[gate(3),28,47*z],4,6,"chrome");
      rod([253,208,55*z],[253,208,68*z],10,"brass");
      box([253,210,61*z],29,10,10,"dark");
    }
    rod([253,208,-70],[253,208,70],6,"chrome");
    if(k.final){
      // Separate shear pins share an array of mounting heights. Their
      // squared diameters scale with the release forces.
      rod([34,36,0],[206,36,0],4,"steel");
      for(const [i,F]of loads.entries()){
        const x=66+42*i;
        rod([x,36,0],[x,210,0],4,"steel");
        rod([x,36,-5],[x,36,7],2.7*sqrt(F),"brass");
        for(let j=0;j<F;j++)box([x-10+3*j,22,1],1.8,j===4?12:7,3,"chalk");
        for(let j=1;j<=5;j++)hoop([x,Y(j/2),3],6,1.3,"chrome");
      }
    }else{
      rod([54,37,0],[54,210,0],3,"steel");rod([34,37,0],[54,37,0],3,"steel");
      for(let i=1;i<=5;i++)hoop([54,Y(i/2),0],6,1.3,"chrome");
    }
    for(let i=1;i<=5;i++)rod([gate(i/2)-8,Y(i/2),0],[gate(i/2),Y(i/2),0],3,"steel");
    const mid=(anchor+253)/2;
    box([anchor,hook,5],16,15,17,"brass");
    disc(k,[anchor,hook,15],5,"hot",5);
    rod([anchor,hook,6],[mid-14,hook,6],2.2,"brass");
    k.coil([mid-14,hook,6],[mid+14,hook,6],5,7,1.3,"brass");
    rod([mid+14,hook,6],[run?mid+23:gate(lever),hook,6],2.2,"brass");
    if(run)rod([gate(lever)-14,hook,6],[gate(lever),hook,6],2.2,"red");
    // Record the pressure just before the latch releases. Once the
    // gate tips, keep the upright reference as a witness line. Vectors
    // still start at zero length at the free surface.
    const pressure=t=>[253-34*h*t,Y(h*(1-t)),59];
    if(run)rod([253,208,59],[253,Y(h),59],1.2,"steel");
    rod(pressure(0),pressure(1),1.05,"ray");
    for(let j=1;j<=8;j++){
      const p=pressure(j/9);
      arrow(p,[253,p[1],59],1.55,"ray");
    }
    arrow([113,Y(c),65],[247,Y(c),65],2.4,"glow");
    if(run)rod([218,Y(h),59],[279,Y(h),59],1.65,"ray");
    box([295,118,5],30,186,9,"ceramic");
    const scale=[];
    for(let j=0;j<=30;j++){
      const y=Y(j/10),x=j%5?290:299;
      scale.push([282,y,10],[x,y,10],[x,y-1,10],[282,y-1,10]);
    }
    k.path(scale,.56,"dark");
    if(!k.final){
      k.stand(389,81,-12,215);gauge(k,389,93,-8,49,g/16,"hot");
      box([389,174,-4],118,28,10,"dark");
      rod([334,174,0],[444,174,0],3,"steel");
      for(let j=0;j<=16;j++)box([334+110*j/16,183,2],1.65,j%4?5:9,3,"chalk");
      const x=334+110*g/16;
      box([x,174,0],15,17,18,"brass");
      slide("水圧の合力の作用点",[113,Y(c),65],"centre",[[113,208,65,113,208],[113,118,65,113,118]]);
      slide("ワイヤの張力を予測",[x,174,9],"pull",[[334,174,9,341,194],[444,174,9,451,194]]);
      mark("底のヒンジ",[253,208,68]);
    }else{
      k.pad("ピンと取り付け穴",[anchor,hook,15],"latch",plateMap(47,44,212,193,(x,y)=>[x,y,15]));
      box([320,73,10],11,12,9,"mint");
      if(depth)arrow([324,Y(depth/10),19],[296,Y(depth/10),19],1.4,"sun");
      box([383,118,2],68,190,9,"dark");
      rod([381,31,9],[381,205,9],3.7,"chrome");
      for(let j=18;j<=26;j++)box([398,ruler(j),8],j%2?11:21,2.3,2,"chalk");
      if(run&&h>=1.8&&h<=2.6)arrow([351,ruler(h*10),10],[369,ruler(h*10),10],1.8,"ray");
      disc(k,[381,ruler(d),14],10,"brass",10);
      slide("ゲートが開く水深の予測",[381,ruler(d),17],"float",[[381,198,17,381,198],[381,38,17,381,38]]);
      rod([436,212,0],[436,139,0],8,"slate");
      rod([436,160,0],[436,160,28],5,"chrome");
      hoop([436,160,28],17,3.1,"red");
      for(let i=0;i<3;i++){
        const t=tau*(i/3+(run?.11:0));
        rod([436,160,28],[436+17*cos(t),160+17*sin(t),28],2.3,"red");
      }
      rod([436,190,0],[456,190,0],8,"steel");
      mark("底のヒンジ",[253,208,68]);
    }
  });

  solid("phase-change",(k,[q,m,e,time=0,f=0,a,b,guess=0])=>{
    const timed=time>0&&b==null;
    a??=1;b??=5;
    const {box,ball,rod,hoop,mark}=k;
    k.view(-18,20,[230,121,0],400);
    k.baseplate(229,213,363,167);
    const g=clamp((q-2100)/334,0,100),T=q<2100?q/210-10:max(0,q-35500)/420;
    const ice=112*(1-g/100),ratio=(48/68)**2,full=112*.917*ratio;
    // Before flotation, meltwater fills the annular gap around the ice.
    const water=min(full,full*g/100/(1-ratio)),base=172-max(0,water-.917*ice);
    rod([158,189,0],[158,212,0],79,"slate");
    rod([158,176,0],[158,190,0],76,"dark");
    for(const r of [51,61,71])hoop([158,177,0],r,2.5,f||!k.final?(m?"sun":"laser"):"copper",[0,1,0]);
    beaker(k,158,175,0,69.6,135,water);
    if(ice>0){
      // Frost and inclusions stay within the shrinking ice cylinder. Its
      // base lifts only when the meltwater can support the remaining ice.
      rod([158,base,0],[158,base-ice,0],44,"chalk");
      rod([158,base,0],[158,base-ice,0],48,"haze");
      hoop([158,base-ice,0],46,min(1.5,ice/2),"chalk",[0,1,0]);
      for(let j=0;j<7;j++)ball([158+44*sin(j*1.9),base-ice*(.2+j*.1),44*cos(j*1.9)],2.5,"water",min(2.5,ice*.1),2.5);
    }
    k.stand(254,28,-11,212);
    rod([254,28,-11],[214,28,-11],3,"chrome");
    thermometer(k,214,164,-11,150,(T+20)/45,9);
    const melt=164-145*20/45;
    rod([218,melt,-10],[229,melt,-10],1.6,"ray");
    // Ice and water share a fixed mass scale even after flotation.
    box([158,196,75],104,15,9,"dark");
    if(g)box([110+.48*g,196,81],.96*g,7,2,"ray");
    if(g<100)box([158+.48*g,196,81],.96*(100-g),7,2,"chalk");
    for(let i=1;i<=3;i++)box([110+24*i,196,83],2,11,1,"slate");
    if(timed){
      box([346,132,0],144,107,37,"slate");
      rod([284,103,23],[408,103,23],2,"chrome");
      box([284+1.24*time,103,26],8,10,9,"brass");
      for(let i=0;i<20;i++)box([287+6.2*i,143,22],5.5,41,6,i*5<time?"ray":"steel");
    }else if(k.final){
      box([346,132,0],144,150,37,"slate");
      box([346,210,0],150,5,63,"dark");
      const x=j=>286+10*j;
      for(const i of [0,1]){
        const y=i?182:81,p=x(i?b:a);
        rod([x(0),y,22],[x(12),y,22],2.3,"chrome");
        box([p,y,25],12,13,11,"brass");rod([p,y,25],[p,i?163:109,25],1.8,"mint");
        k.slide(i?"ヒーターを切る":"通電する",[p,y,31],i?"stop":"start",[[286,y,31,264,i?211:112],[406,y,31,468,i?211:112]]);
      }
      for(let i=0;i<12;i++){
        const high=i>=4&&i<8;
        for(let j=0;j<=(high?1:0);j++)box([x(i+.5),149-21*j,22],9,19,6,i>=a&&i<b?high?"sun":"ray":"steel");
      }
      // Predicted square count: the learner converts the needed heat into 167 W x 5 s squares before heating.
      rod([286,207,33],[406,207,33],1.6,"chrome");
      const cx=286+7.5*guess;
      box([cx,207,35],8,9,7,guess?"sun":"brass");
      k.slide("予想マス数",[cx,207,35],"count",[[286,207,35,264,231],[406,207,35,456,231]]);
    }else{
    box([345,161,0],108,101,86,"dark");box([345,159,44],94,86,4,"slate");
    const reading=(q-8350*m)/4200;
    const dial=t=>[345-29*cos(PI*t),157-29*sin(PI*t),56];
    gauge(k,345,157,49,35,reading,"sun",10);
    ball(dial(reading),4,"brass");
    k.slide("予熱量のダイヤル",dial(reading),"pulse",sample(40,t=>[...dial(t),260+180*t,216]));
    }
    mark("氷と水の容器",[141,108,63]);
    mark("加熱台",[156,183,73],timed?"preset":k.final?"band":"melt");
    mark("温度プローブ",[214,56,-11]);
  });

  solid("heat-transfer",(k,[scan,patch,a,b,c,T])=>{
    const {box,ball,rod,arrow}=k;
    k.view(k.phase?24:12,k.phase?16:11,[236,116,0],490);
    box([237,224,-1],454,10,191,"slate");
    const slots=[a,b,c],depth=[-24,-24],colors=["blue","brass","violet"];
    // A scan leaves a per-pane thermogram in the camera. Untested
    // panes are physically indistinguishable, including the cold one.
    const surface=id=>20-48/(id<4?8:id===6&&patch!==6?2.4:4);
    const detected=id=>surface(id)<5?"ray":surface(id)<10?"uv":"sun";
    for(let i=0;i<2;i++){
      const x=122+228*i;
      for(const sign of sides){
        box([x+sign*99,111,-40],13,189,35,"wood");
        box([x,111+sign*89,-40],195,13,35,"wood");
      }
      for(const y of [79,147])box([x-97,y,-22],8,23,10,"brass");
      box([x,210,-24],210,17,80,"wood");
      box([x,111,-40],8,166,11,"wood");box([x,111,-40],189,6,11,"wood");
      for(let j=0;j<4;j++){
        const id=i*4+j,seen=!k.phase&&(scan&(1<<id));
        const mat=seen?"smoke":"glass";
        const u=x+(j%2?48:-48),v=111+(j>=2?42:-42);
        box([u,v,-40],90,79,7,mat);
        if(seen){
          const h=2.6*surface(id);
          box([u,v,-35],57,56,3,"dark");
          box([u,v+26-h/2,-32],53,h,3,detected(id));
          if(patch===id){
            const old=id<4?14:id===6?0:8;
            // Comparison line for this very pane before the repair.
            rod([u-29,v+26-old*2.6,-26],[u+29,v+26-old*2.6,-26],1.6,"mint");
          }
          // A zero reading still needs a visible baseline.
          rod([u-27,v+26,-29],[u+27,v+26,-29],2,detected(id));
        }else if(!k.phase){
          rod([u-30,v,-36],[u-10,v-20,-36],1.1,"haze");
          rod([u-16,v-1,-36],[u-5,v-12,-36],1.1,"haze");
        }
        if(!k.phase&&patch===id)for(const s of sides){
          box([u+s*43,v,-27],4,79,4,"mint");box([u,v+s*38,-27],90,4,4,"mint");
        }
      }
    }
    if(!k.phase){
      const pos=(x,y)=>[122+(x-118)*.94,111+(y-95)*.77,-20+(y-26)*.34];
      const pad=plateMap(14,28,465,221,pos),at=pos(346,201);
      if(patch<0){
        const [x,y,z]=pos(101,207);
        box([x,y,z],80,42,8,"glass");
        for(const s of sides){
          box([x+s*40,y,z],4,42,6,"mint");box([x,y+s*21,z],80,4,6,"mint");
        }
      }
      const [x,y,z]=at;
      box(at,69,35,33,"slate");
      box([x,y+21,z],21,22,21,"rubber");
      box([x,y+30,z],42,4,29,"dark");
      box([x,y,z+17],59,25,3,"rubber");
      for(let id=0;id<8;id++){
        const u=x+32*Math.floor(id/4)+12*(id%2)-22;
        const v=y+(Math.floor(id/2)%2?5:-5);
        box([u,v,z+19],10,8,2,scan&(1<<id)?detected(id):"slate");
      }
      rod([x,y,z-35],[x,y,z-16],16,"dark");
      k.hoop([x,y,z-31],16,2,"copper");
      rod([x,y,z-37],[x,y,z-34],13,"haze");
      rod([x+26,y-17,z],[x+26,y-22,z],5,"hot");
      k.pad("熱画像計",at,"scan",pad);
      k.pad("予備ガラス",patch<0?pos(101,207):pos(44+242*Math.floor(patch/4)+103*(patch%2),63+64*(Math.floor(patch/2)%2)),"patch",pad);
      return;
    }
    const side=q=>q?1+(q-1)%2:0,rows=q=>q?5-Math.ceil(q/2):0;
    for(const [i,value] of slots.entries()){
      const n=side(value),cx=122+228*(n-1),height=39*rows(value),width=5*(i+1);
      const x=n?cx-60+60*i:k.final?40+70*i:68+167*i;
      const y=n?52+25*rows(value):209,z=n?depth[n-1]+width:55;
      if(n){
        box([cx,33+height/2,z-width/2],179,height,width,colors[i]);
        for(let row=1;row<rows(value);row++)box([cx,33+row*39,z+1],179,1,2,"steel");
        depth[n-1]+=width+2;
      }else{
        box([x,y,55],k.final?60:122,32,width,colors[i]);
        box([x,182,55],26,11,width,"chrome");
      }
      const coord=n?50+52*i+242*(n-1):k.final?36+70*i:68+167*i;
      // The three pull tabs are on one front plane even when two or
      // three sheets overlap at different depths.
      const grip=[x,y,63];
      if(n)rod([x,Math.min(y,28+height),z],[x,y,63],3,"chrome");
      box(grip,33,12,10,colors[i]);
      for(let j=0;j<=i;j++)box([x-9+7*j,y,69],1.5,9,1,"dark");
      const pos=(u,v)=>[x+.94*(u-coord),v+2,63];
      k.pad(["薄手の断熱カーテン","中厚の断熱カーテン","厚手の断熱カーテン"][i],grip,"shade"+i,plateMap(12,58,467,219,pos));
    }
    let watts=0;
    for(let i=0;i<2;i++){
      const x=122+228*i,delta=T-(k.final?i?2:-16:-4);
      let cold=false;
      for(let row=1;row<=4;row++){
        const r=2-i+slots.reduce((sum,q,j)=>sum+(side(q)===i+1&&rows(q)>=row?j+1:0),0);
        const q=delta/(4*r),wet=k.final&&T-2*q<17,y=13+39*row;
        // The arrow leaves the room, normal to the glass. The small
        // horizontal bar shows the same heat rate even face-on.
        const z=depth[i],gain=12*q;
        watts+=q;
        arrow([x-50,y,z+gain+2],[x-50,y,z+2],2.15,"sun");
        box([x+3,y,z+2],80,11,3,"dark");
        box([x-37+gain/2,y,z+4],gain,6,2,"sun");
        if(wet){
          cold=true;
          rod([x+70,y-12,z+6],[x+70,y+2,z+6],0,"ray",6);
          ball([x+70,y+2,z+6],6,"ray");
        }
      }
      if(k.final)ball([x+96,48,-19],6,cold?"laser":"glow");
    }
    if(k.final){
      box([344,198,59],222,36,26,"dark");rod([250,196,74],[438,196,74],2,"steel");
      for(let j=0;j<=8;j++)box([250+23.5*j,210,74],2,6,2,"chalk");
      box([344,185,87],222,4,3,"rubber");
      const load=222*watts/42;
      box([233+load/2,185,90],load,4,3,watts<=12?"glow":"laser");
      box([233+222*12/42,185,93],2,9,2,"chalk");
      const p=250+23.5*(T-16);
      box([p,196,77],16,23,11,"red");
      k.slide("暖房の調節レバー",[p,196,82],"room",[[250,196,82,250,202],[438,196,82,450,202]]);
    }
  });

  solid("thermal-expansion",(k,[a,b,m,p,test,held=0,mode=0,guess=0])=>{
    const {box,rod,coil,arrow,mark}=k;
    k.view(18,16,[238,117,-4],469);
    box([240,222,0],451,12,171,"slate");
    box([240,217,85],449,2.6,3,"steel");
    const bar=(l,r,y,c)=>{
      for(const u of [-14,14])box([(l+r)/2,y+u,0],r-l,6,55,c);
      box([(l+r)/2,y,0],r-l,24,9,"steel");
    };
    if(!k.final){
      box([420,121,0],29,188,80,"dark");
      // A movable optical straightedge follows the end of the
      // steel rod. Both scales still share the cold zero at 106.
      const ref=mode<0?62.8:106-1.44*a,lit=mode<0||a>0&&2*a===3*b;
      box([ref,119,-33],10,194,8,"slate");
      box([ref,211,-23],25,10,59,"dark");
      for(const [i,T] of [a,b].entries()){
        const y=44+105*i,d=T*(i?.18:.12),x=106-12*d;
        bar(x,407,y,i?"brass":"blue");
        box([x,y,0],4,34,54,i?"brass":"blue");
        box([65,y+31,24],102,17,15,"dark");
        box([65,y+39,32],102,2.2,2,"chrome");
        for(let j=0;j<=8;j++)box([106-j*12,y+31,33],2,j%2?6:12,2,"chalk");
        k.prism([[x-6,y+14],[x+6,y+14],[x,y+30]],34,4,"sun");
        box([ref,y+31,34],2,15,2,lit?"glow":"chalk");
        for(const z of [-29,29])rod([ref,y-23,z],[ref,y+23,z],2,mode<0&&d>3.601?"laser":lit?"glow":"brass");
        for(const j of [0,1])rod([ref,y+46*j-23,-29],[ref,y+46*j-23,29],2,lit?"mint":"brass");
        for(const u of [129,374]){
          box([u,y+42,0],17,38,51,"slate");
          if(!i)box([u,y+83,-21],13,54,11,"slate");
          rod([u,y+23,-28],[u,y+23,28],6,"chrome");
        }
        coil([152,y+30,0],[346,y+30,0],7,14,1.4,T?"laser":"copper");
        box([268,y+44,47],307,30,17,"dark");
        box([268,y+58,56],307,2.2,2,"steel");
        rod([140,y+44,58],[410,y+44,58],3,"chrome");
        for(let j=0;j<10;j++)box([140+30*j,y+55,58],2,6,2,"chalk");
        box([140+6*T,y+44,60],14,14,10,i?"brass":"blue");
        const label=i?"黄銅棒を加熱":"鋼棒を加熱";
        if(mode<0)k.slide(label,[140+6*T,y+44,65],i?"brass":"steel",[[140,y+44,65,140,90+i*111],[410,y+44,65,410,90+i*111]]);
        else if(held===i){
          disc(k,[140+6*T,y+44,70],10,"brass",13);
          k.pad(label,[140+6*T,y+44,74],"socket",
            plateMap(140,90,410,201,(x,v)=>[x,88+105*(v-90)/111,74]));
        }else mark(label,[140+6*T,y+44,65]);
      }
      mark("伸びの基準線",[ref,44,29]);
      return;
    }
    const delta=a+b||50,scale=600/delta;
    const [lg,rg]=delta===25?[2.1,1.8]:delta===75?[3.6,7.2]:[4.8,2.7];
    const F=t=>delta*test*(.012*min(m,t)+.018*max(0,t-m));
    const l=111-scale*F(p),r=371+scale*(F(10)-F(p)),L=111-scale*lg,R=371+scale*rg;
    const start=max(l,L),end=min(r,R),fix=111+26*p,joint=111+26*m+scale*(F(m)-F(p));
    const seam=fix+(joint-fix)*(m<p?(fix-start)/(fix-l||1):(end-fix)/(r-fix||1));
    for(const [x,w] of [[(L+13)/2,L-13],[(R+467)/2,467-R]]){
      box([x,139,0],w,151,88,"steel");box([x,69,0],w,10,98,"dark");
      for(const z of [-30,30])rod([x,62,z],[x,69,z],5,"chrome");
    }
    for(const x of [119,364]){
      box([x,171,0],27,87,65,"dark");
      rod([x,122,-36],[x,122,36],8,"chrome");
    }
    bar(start,seam,98,"blue");bar(seam,end,98,"brass");
    for(const [x,d] of [[L,L-l],[R,r-R]]){
      box([x,98,0],3,49,72,d>.001?"laser":abs(d)<.001?"mint":"dark");
      if(d>.001)arrow([x,51,0],[x+(x===L?-1:1)*min(d,41),51,0],2.2,"laser");
    }
    box([fix,167,0],16,91,83,"brass");
    for(const z of [-39,39])rod([fix,90,z],[fix,172,z],4,"copper");
    box([fix,136,0],24,8,88,"brass");
    box([seam,87,0],13,64,63,"mint");rod([seam,55,-36],[seam,55,36],6,"chrome");
    box([241,136,47],279,17,7,"dark");
    for(let i=0;i<=10;i++)box([111+26*i,136,51],2,i%5?7:13,3,"chalk");
    k.prism([[fix-7,124],[fix+7,124],[fix,137]],54,4,"sun");
    for(const [x,d] of [[L,start-L],[R,end-R]])if(abs(d)>1e-6){
      rod([x,77,42],[x+d,77,42],2.1,"ray");
      rod([x+d,72,42],[x+d,83,42],1.65,"ray");
    }
    coil([145,169,-5],[339,169,-5],10,16,1.65,test?"laser":"copper");
    if(mode<0){
      box([397,191,58],62,45,25,"dark");
      rod([397,190,67],[397,190,78],13,test?"laser":"brass");
      mark("50 K 加熱して試す",[397,190,78],"warm");
    }else{
      // The comparator reads free travel, even if either wall blocks
      // the actual specimen. Its black scale includes both extreme drifts.
      const predicted=282+7*guess/.3,actual=282+7*(F(m)-F(p))/.3;
      box([240,195,61],445,39,16,"dark");
      rod([30,194,71],[450,194,71],2.3,"chrome");
      for(let j=-36;j<=24;j++){
        const major=j%6===0;
        box([282+7*j,major?204:201,70],j?1.8:3.6,major?13:6,2,j?"chalk":"sun");
      }
      if(test){
        const signal=abs(guess-F(m)+F(p))<=.3000001?"mint":"laser";
        if(abs(282-actual)>.001)rod([282,172,73],[actual,172,73],2.6,signal);
        k.prism([[actual-6,168],[actual+6,168],[actual,186]],74,3,signal);
      }
      box([predicted,194,74],14,12,9,"brass");
      disc(k,[predicted,194,82],7,"brass",8);
      k.slide("継ぎ目の移動量を予想して加熱",[predicted,194,86],"estimate",[[30,194,86,30,194],[450,194,86,450,194]]);
    }
    k.slide("継手",[seam,55,33],"joint",[2,8].map(j=>[seam+26*(j-m),55,33,seam+26*(j-m),55]));
    k.slide("固定具",[fix,136,42],"fix",[[111,136,42,111,148],[371,136,42,371,148]]);
  });

  solid("viscosity-reynolds",(k,[pipe,v,ref,measured,liveA,h=0,at=0])=>{
    const {box,ball,rod,path,hoop,arrow,mark}=k;
    k.view(-22,18,[230,125,0],446);
    const r=pipe?42:21,Re=1000*v*(pipe?2/3:1),active=pipe?measured:liveA;
    k.baseplate(240,209,423,140);
    for(const x of [79,383]){
      box([x,163,0],25,90,58,"slate");
      rod([x-7,123,0],[x+7,123,0],r+6,"steel");
    }
    rod([86,123,0],[376,123,0],r,"glass");
    // Dark seams and clear highlights bound the actual bore. Neither
    // changes radius when the needle moves through the flow profile.
    for(const sign of sides){
      rod([86,123+sign*r,0],[376,123+sign*r,0],1.7,"slate");
      rod([86,123+sign*r,1.6],[376,123+sign*r,1.6],.75,"steel");
    }
    for(const x of [95,368])hoop([x,123,0],r,2,"brass",[1,0,0]);
    path([[391,123,0],[419,123,0],[419,183,0],[44,183,0],[44,123,0],[72,123,0]],9,"steel");
    rod([44,174,-18],[44,174,22],27,"dark");
    rod([44,174,22],[44,174,28],20,"blue");
    for(const j of [0,1,2]){
      const a=v+j*tau/3;
      rod([44,174,29],[44+15*cos(a),174+15*sin(a),29],2.7,"steel");
    }
    // The plunger follows the actual ink level. A new needle
    // position or a change of tube reloads it for the next shot.
    const piston=active?53:40;
    rod([135,33,0],[135,70,0],13,"glass");
    rod([135,piston,0],[135,70,0],11,"violet");
    rod([135,piston-4,0],[135,piston,0],12,"dark");
    rod([135,piston-18,0],[135,piston-4,0],4,"steel");
    box([135,piston-18,0],33,6,13,"dark");
    box([135,34,0],39,4,15,"steel");
    for(let i=0;i<=5;i++)box([131,39+5*i,13],i%5?7:12,1.35,2,"chalk");
    const y=123+r*h/12,U=2*v*(1-h*h/144),aim=2*ref/1000*(1-at*at/144);
    path([[135,70,0],[135,y,0],[153,y,0]],2,"brass");
    ball([153,y,0],4,"mint");
    // Radial graduations follow the selected tube radius. The small
    // pointer refers to the needle, never to the old dye front.
    box([116,123,r],10,2*r+4,4,"dark");
    for(let i=-4;i<=4;i++)box([116,123+r*i/4,r+3],i%4?6:10,1.2,2,"chalk");
    k.prism([[128,y-4],[128,y+4],[118,y]],r+4,3,"sun");
    if(ref&&ref<2300){
      const target=min(363,153+58*aim);
      hoop([target,123,0],r+1,1.5,"brass",[1,0,0]);
    }
    if(active){
      const turb=clamp(.015*(Re-2300),0,19),end=Re<2300?min(366,153+58*U):369;
      const jet=t=>[153+(end-153)*t,y+(123-y)*t*(Re>=2300?1:0)+turb*t*sin(43*t)*cos(19*t),turb*t*cos(26*t)];
      path(sample(95,jet),2.4,"uv");ball(jet(1),4,"uv");
    }
    if(Re<2300){
      const tip=u=>[276+22*v*(1-u*u),123+r*u,-9];
      path(sample(26,t=>tip(2*t-1)),1.05,"ray");
      for(const i of [-.8,-.4,0,.4,.8])arrow([276,123+r*i,-9],tip(i),1.5,"glow");
    }
    // A brass bar holds the last A sample. The violet channel is live
    // only after injecting the currently selected fluid at this speed.
    box([225,187,40],189,31,14,"dark");
    box([225,205,40],136,7,30,"slate");
    for(const [i,value] of [ref,active?Re:0].entries()){
      const y=180+14*i,mat=i?"uv":"sun",width=159*value/4000;
      ball([142,y,49],3.5,value?mat:"steel");
      box([230,y,48],159,6,2,"slate");
      if(value)box([150.5+width/2,y,50],width,6,1,mat);
    }
    for(let j=0;j<5;j++)box([150.5+j*39.75,187,49],1.5,4,1,"chalk");
    const dial=t=>[44-24*cos(t*PI),174-24*sin(t*PI),32],setting=dial((v-.5)/3.5);
    path(sample(32,dial),1.4,"brass");ball(setting,5,"hot");
    k.slide("循環ポンプ",setting,"speed",sample(28,t=>[...dial(t),115+308*t,175]));
    mark("色素注入針",[135,45,0],k.final?"pulse":"ink");
    mark("交換できる流路",[368,123,r],k.final?undefined:"pipe");
    k.slide("管の直径に沿って針先を動かす",[153,y,0],"needle",[-11,11].map(i=>[153,123+r*i/12,0,99,84+(pipe?44:22)*i/12]));
  });

  solid("continuity-hydraulic",(k,[gate,p,h,loss,strokes,mode=0])=>{
    const {box,ball,rod,hoop,arrow,mark}=k;
    k.view(7,19,[233,122,0],450);
    k.baseplate(234,216,431,156);
    // Piston areas have ratio 1:2. Equal displaced volumes move the load half as far.
    const y=109+8*p,r=185-4*h,live=k.final&&mode>=0;
    for(const [x,w,top,H] of [[85,38,97,y],[352,2+36*sqrt(2),107,r]]){
      rod([x,200,0],[x,top,0],w,"glass");
      rod([x,200,0],[x,H,0],w-2,"water");
      hoop([x,top,0],w,2.5,"chrome",[0,1,0]);
      rod([x,H,0],[x,H-10,0],w-2,"steel");
      hoop([x,H-3,0],w-1,1.7,"rubber",[0,1,0]);
      hoop([x,H-9,0],w-2,2,"brass",[0,1,0]);
      rod([x,197,0],[x,215,0],w+4,"dark");
    }
    rod([85,y-79,0],[85,y-7,0],8,"brass");box([85,y-81,0],91,10,31,"slate");
    box([78,141,38],29,75,2,"slate");
    for(let i=0;i<=8;i++)box([i%2?73:78,109+i*8,40],i%2?14:24,2,2,"chalk");
    rod([86,y,42],[100,y,42],1.9,"sun");
    // Each pump division transfers 5 cm³. It occupies 8 units on the
    // small piston and 4 units on the lift with twice the area.
    rod([352,r-83,0],[352,r-7,0],13,"chrome");
    box([418,167,0],18,96,18,"slate");
    for(let j=0;j<=16;j++)box([418,185-4*j,10],j%4?8:15,j%4?1.2:1.9,2,"chalk");
    rod([352,r,18],[410,r,18],2,"brass");
    k.prism([[405,r-5],[405,r+5],[418,r]],19,3,"sun");
    box([352,r-86,0],142,10,115,"brass");
    box([352,r-104,0],108,26,71,"slate");
    hoop([352,r-117,0],12,5,"steel");
    beaker(k,214,145,-12,52,124,live?(6+p-h)*8*(36/50.4)**2:79+(p-h)*8*(36/50.4)**2);
    rod([214,145,-12],[214,190,-12],7,"chrome");
    if(!gate)rod([214,146,-4],[214,172,-4],2.6,"ray");
    rod([115,190,0],[307,190,0],8,"chrome");
    rod([214,190,-27],[214,190,18],22,"dark");
    rod([214,190,18],[214,190,25],15,"brass");
    rod([119,190,9],[193,190,9],2.5,gate?"glow":"ray");
    if(gate)rod([235,190,9],[303,190,9],2.5,"glow");
    else rod([247,181,10],[247,199,10],3,"red");
    box([214,190,28],50,8,10,gate?"mint":"blue",gate?0:PI/2);
    if(loss)arrow([283,190,16],[246,190,16],2.5,"laser");
    if(live){
      const point=(x,t)=>[85+.87*(x-89),28+(t-57)*2/3,32];
      for(const [x,mat]of [[89,"mint"],[165,"blue"]])rod(point(x,57),point(x,153),2.5,mat);
      rod([85,y-81,14],point(89,57+12*p),4,"chrome");
      rod(point(89,57+12*p),point(165,57+12*p),3,"chrome");
      const pos=point(gate?89:165,57+12*p);
      ball(pos,10,gate?"glow":"ray");
      box([418,185-4*13,14],17,2,3,"sun");
      k.pad("小ピストンの押し手",pos,"lever",plateMap(56,35,193,176,point));
    }else{
      for(let j=0;j<2;j++)ball([194+40*j,209,27],4,(strokes&(1<<j))?"glow":"rubber");
      k.slide("小ピストンの押し手",[85,y-81,0],"ram",[[85,28,0,89,57],[85,92,0,89,153]]);
    }
    mark("三方切替弁",[214,190,30],live?undefined:"valve");
    mark("補給槽",[214,72,34],"drain");
    mark("荷重を支える昇降台",[352,r-86,54]);
  });

  function reversibleBench(k,T,Tc,i,j){
    const {box,rod,hoop,path,arrow}=k;
    k.view(-8,9,[237,115,0],472);k.baseplate(235,221,454,120);
    const {X,Y,linked,run,height:h}=kit.studio.heatCards(T,Tc,i,j);
    // A thermodynamic integrator at the front of the pump. Its origin
    // really is 0 K. Dividing the horizontal track into twelfths gives
    // 1/30 J/K per division. Only the exposed strip can drive the load.
    box([139,115,0],238,210,17,"slate");
    box([140,117,10],212,194,6,"dark");
    for(let a=0;a<=12;a++){
      box([X(a),118,14],a%3?1:1.8,180,1,"slate");
      box([X(a),210,15],2.3,a%3?4:9,2,"chalk");
    }
    for(let a=0;a<=500;a+=50){
      box([140,Y(a),14],192,1,1,"slate");
      box([37,Y(a),15],a%100?5:11,2,2,"chalk");
    }
    const top=Y(T),bottom=Y(Tc);
    if(linked){
      const w=16*i;
      box([44+w/2,(top+bottom)/2,16],w,bottom-top,2,run?"brass":"rubber");
      for(let m=0;m<i;m++)box([52+16*m,(top+bottom)/2,18],3,bottom-top,2,run?"sun":"laser");
    }
    if(j)box([44+8*j,(bottom+208)/2,16],16*j,208-bottom,2,"water");
    for(const hot of [true,false]){
      const x=X(hot?i:j),y=hot?top:bottom,c=hot?"laser":"ray";
      const u=hot?360:180,v=hot?500:300,step=hot?20:30;
      rod([30,Y(u),19],[30,Y(v),19],1.8,"steel");
      for(let t=u;t<=v;t+=step)rod([29,Y(t),21],[36,Y(t),21],1.2,c);
      rod([40,y,20],[x,y,20],2.4,c);
      rod([x,y,21],[x,208,21],1.35,c);
      if(hot)disc(k,[x,y,24],9,"chrome",6);
      else box([x,y,24],17,17,6,"chrome",.25*PI);
      disc(k,[x,y,28],6.3,c,4);
      rod([x-4,y,31],[x+4,y,31],1.25,"chalk");
      if(hot)rod([x,y-4,31],[x,y+4,31],1.25,"chalk");
      k.pad(hot?"高温側の熱量":"低温側の熱量",[x,y,31],hot?"give":"draw",
        plateMap(X(0),Y(v),X(12),Y(u),(x,y)=>[x,y,31]));
    }
    for(const x of [27,251])for(const y of [17,214])disc(k,[x,y,9],3,"chrome");
    // The reversible pump returns to its initial piston position. A
    // separate lowering drum retains the actual work input at the end.
    rod([306,219,0],[306,185,0],37,"slate");
    rod([306,185,0],[306,103,0],32,"glass");
    rod([306,142,0],[306,130,0],31,"brass");
    for(const j of [0,1]){
      const y=111+62*j,m=j?"blue":"red";
      for(let n=0;n<3;n++)hoop([306,y+n*5,0],32,2.2,m,[0,1,0]);
      rod([257,y+5,0],[274,y+5,0],5,"copper");
      if(run)arrow([j?256:274,y+5,12],[j?274:256,y+5,12],1.6,j?"ray":"laser");
    }
    rod([306,69,-42],[306,218,-42],5,"slate");
    rod([306,69,-44],[306,69,9],6,"chrome");
    rod([306,69,-32],[306,69,-16],24.5,"copper");
    hoop([306,69,0],32,4,"steel");
    for(let a=0;a<6;a++){
      const l=a*PI/3-36*h/26;
      rod([306,69,0],[306+32*cos(l),69+32*sin(l),0],3,a?"chrome":"sun");
    }
    rod([306,69,9],[326,69,9],4,"steel");disc(k,[326,69,10],5,"brass");
    rod([326,69,9],[306,130,9],3.2,"brass");
    box([382,114,-50],19,210,9,"slate");
    wheel(k,382,17,-24,12.6,"brass");rod([382,17,-50],[382,17,-15],4,"steel");
    const theta=Math.atan2(-52,76)-Math.acos(12/Math.hypot(76,52));
    const arc=sample(9,t=>[382+14*cos((1-t)*theta),17+14*sin((1-t)*theta),-24]);
    path([[306+26*cos(theta),69+26*sin(theta),-24],...arc,[396,179-h*36,-24]],1.5,"chalk");
    rod([396,179-h*36,-24],[396,203-h*36,-24],21,"steel");
    hoop([396,193-h*36,-24],21,2,"brass",[0,1,0]);
    const y=191-36*h;
    rod([446,105,0],[446,216,0],4,"chrome");
    for(let a=0;a<=4;a++)box([452,191-a*18,0],a%2?9:16,2.2,3,"chalk");
    box([446,119,0],14,10,14,"mint");
    if(run)arrow([430,119,1],[430,y,1],2,"sun");
    k.mark("おもり",[396,y,-3]);
  }

  solid("heat-engine-principle",(k,[stop,T,run,Tc,upper,lower])=>{
    if(k.final&&upper!=null)return reversibleBench(k,T,Tc,upper,lower);
    const {box,ball,rod,hoop,path,arrow,mark}=k;
    k.view(13,12,[239,110,0],477);
    k.baseplate(237,220,451,149);
    const initial=k.final?k.prior[0][0]:0,h=run?k.final?stop:2:initial;
    const work=20*(h-initial),hot=work*T/(T-Tc),cold=hot-work;
    rod([185,193,0],[185,94,0],42,"glass");rod([185,190,0],[185,219,0],46,"dark");
    hoop([185,94,0],42,3,"steel",[0,1,0]);
    for(const s of sides)rod([185+s*42,94,0],[185+s*42,190,0],1.6,"slate");
    rod([185,133,0],[185,120,0],40,"brass");hoop([185,131,0],40,2,"rubber",[0,1,0]);
    for(let j=0;j<12;j++)ball([185+24*cos(2.4*j),145+3.6*j,24*sin(2.4*j)],3,work?"hot":"mint");
    rod([185,72,-52],[185,212,-52],7,"slate");rod([185,72,-58],[185,72,16],8,"chrome");
    // At 0.21 turns per metre the cable centre travels 36 units.
    // A positive height change takes up cable on the upper run.
    const angle=-tau*.21*h,drum=36/(tau*.21);
    hoop([185,72,0],41,5,"steel");
    rod([185,72,-34],[185,72,-16],drum-1.4,"copper");
    for(const z of [-34,-16])hoop([185,72,z],drum+1,2.2,"rubber");
    for(let j=0;j<6;j++){
      const a=tau*j/6+angle;
      rod([185,72,0],[185+40*cos(a),72+40*sin(a),0],4,"steel");
    }
    // The lifting drum keeps the net displacement. The cylinder
    // returns to the same state at the end of a complete cycle.
    const crank=[212,72,10];
    rod([185,72,8],crank,4,"steel");
    rod(crank,[185,121,10],4,"brass");ball(crank,6,"red");
    rod([185,72,-15],[185+(drum-2)*cos(angle),72+(drum-2)*sin(angle),-15],3,"hot");
    mark("弾み車を回して試運転",[185,72,16],k.final?"run":"lift");
    for(const side of sides){
      const x=185+side*122,c=side<0?"red":"blue",q=side<0?hot:cold;
      box([x,152,0],66,130,72,"slate");
      for(let j=0;j<7;j++)box([x,92+15*j,0],78,6,79,c);
      rod([x,76,0],[x,94,0],24,"steel");
      box([x,140,42],23,88,6,"rubber");
      if(run)box([x,180-40*abs(q)/680,46],15,80*abs(q)/680,3,side<0?"laser":"ray");
      for(let j=0;j<=4;j++)box([x+10,180-20*j,46],5,1.8,2,"chalk");
      rod([x-side*34,167,0],[185+side*42,167,0],8,"copper");
      if(work)arrow([185+side*65-Math.sign(work)*22,160,25],[185+side*65+Math.sign(work)*22,160,25],3,side<0?"laser":"ray");
    }
    // The top of the 4 m load reaches y=35. Keep the entire pulley
    // above it and the supporting column behind the radius of the load.
    box([382,114,-59],21,211,12,"slate");
    wheel(k,382,17,-24,12.6,"brass");rod([382,17,-60],[382,17,-16],4,"steel");
    // Upper external tangent of the drum and idler, then a quarter wrap
    // to the vertical cable. The contact at x=396 never moves laterally.
    const theta=Math.atan2(17-72,382-185)-Math.acos((drum-14)/Math.hypot(382-185,17-72));
    const arc=sample(9,t=>[382+14*cos((1-t)*theta),17+14*sin((1-t)*theta),-24]);
    path([[185+drum*cos(theta),72+drum*sin(theta),-24],...arc,[396,179-h*36,-24]],1.55,"chalk");
    rod([396,179-h*36,-24],[396,203-h*36,-24],21,"steel");
    hoop([396,193-h*36,-24],21,2,"brass",[0,1,0]);
    box([452,119,-4],20,165,4,"dark");
    rod([446,34,0],[446,216,0],4,"chrome");
    for(let j=0;j<=8;j++)box([453,191-j*18,1],j%2?9:16,2.4,3,"chalk");
    const y=191-36*stop;
    if(run&&abs(work)>0){
      const s=Math.sign(work),base=191-36*initial;
      rod([423,base,-5],[438,base,-5],2,"steel");
      arrow([430,base,-5],[430,191-36*h,-5],1.85,s>0?"glow":"sun");
    }
    box([446,y,0],15,14,16,"mint");
    rod([446,y,0],[418,y,-24],4,"mint");
    k.slide("おもりの留め具",[446,y,8],"stop",[[446,191,8,446,191],[446,47,8,446,47]]);
    if(k.final){
      for(const j of [0,1]){
        const p=29+160*j,m=j?"blue":"red",x=p+(j?1.6*(Tc-240):.8*(T-340));
        box([p+64,198,66],151,39,23,"slate");
        rod([p,196,80],[p+128,196,80],3,"chrome");
        for(let i=0;i<=8;i++)box([p+i*16,209,80],6,7,2,m);
        box([x,196,81],13,15,12,m);
        k.slide(j?"低温熱源の切替レバー":"高温熱源の切替レバー",[x,196,87],j?"sink":"bath",[[p,196,87,p,211],[p+128,196,87,p+128,211]]);
      }
    }else mark("低温熱浴",[307,105,40]);
  });

  solid("density-lab",(k,[p,m,v,line,force=0])=>{
    const {box,rod,hoop,mark}=k;
    k.view(23,16,[224,126,-4],358);
    k.baseplate(225,219,348,144);
    const live=k.final&&(line!=null||p===1&&m===1);
    const h=live?110+min(10,force):[60,80,120,110][p];
    // One 10 mL interval is 12.2 units on the same scale used for
    // the submerged volumes of both specimens.
    beaker(k,182,211,0,54,178,h*1.22,"water",12.2,14);
    const waterline=208-h*1.22;
    rod([103,waterline,0],[159,waterline,52],1.35,"ray");
    rod([159,waterline,52],[196,waterline,54],1.5,"ray");
    rod([182,211,0],[182,218,0],62,"dark");
    const metal=p?182:328,wood=p>=2||k.final?182:332;
    const r=52.4,hm=20*1.22*(r/38)**2,hw=40*1.22*(r/42)**2;
    rod([metal,208,0],[metal,208-hm,0],38,"brass");
    hoop([metal,204-hm,0],38,1.6,"steel",[0,1,0]);
    const b=live?208-h*1.22+hw*(h-80)/40:p===2?208-hm-17:k.final?100:146;
    rod([wood,b,0],[wood,b-hw,0],42,"wood");
    for(const j of sides)rod([wood+23*j,b,36],[wood+23*j,b-hw,36],1.4,"dark");
    if(live){
      const limit=208-120*1.22+hw;
      rod([182,208-hm,0],[182,limit,0],2,"chrome");
      rod([151,limit+2,0],[213,limit+2,0],2,"brass");
      rod([182,16,0],[182,b-hw,0],2,"steel");rod([182,b-hw-4,0],[182,b-hw,0],10,"brass");
      box([141,17,0],94,6,13,"slate");box([100,27,0],11,24,10,"steel");
    }else if(p===2)rod([182,208-hm,0],[182,b,0],1.55,"chalk");
    else if(!k.final){
      box([332,149,0],98,6,80,"slate");
      for(const j of sides)rod([332+44*j,149,-29],[332+44*j,218,-29],4,"steel");
    }
    if(!p)box([328,213,0],86,10,78,"slate");
    rod([100,216,0],[100,36,0],4,"chrome");
    if(!k.final){
      rod([100,waterline-10,0],[100,waterline+10,0],8,"brass");
      rod([100,waterline,6],[100,waterline,22],5,"steel");
      box([92,117,-4],20,172,4,"dark");
      for(let j=1;j<=14;j++)box([93,208-12.2*j,0],j%2?9:16,2.2,3,"chalk");
    }
    for(const [j,t] of [80,120].entries())if(m&(1<<j)){
      const h=208-1.22*t;box([100,h,0],16,6,13,"mint");
      rod([100,h,1],[180,h,53],1.5,"glow");
    }
    if(k.final){
      if(live||m&4){
        const y=208-110*1.22;
        box([100,y,0],16,6,13,"violet");rod([100,y,1],[180,y,53],1.5,"uv");
      }
      const y=185-6*(line??10);
      box([323,125,0],113,120,42,"wood");
      for(let j=0;j<=20;j++)box([278,65+6*j,22],j%5?8:17,1.2,2,"slate");
      box([323,(185+y)/2,23],112,185-y,2,"water");
      box([323,y,27],134,5,5,"glow");rod([380,y,27],[380,y,42],6,"brass");
      const z=38+force*6;
      for(let i=0;i<=24;i++)box([90,38+6*i,3],i%4?8:16,1.2,3,"steel");
      box([100,z,5],16,9,15,"brass");rod([100,z,8],[100,z,22],5,"chrome");
      if(force)k.arrow([207,12,23],[207,12+force*1.8,23],2,"sun");
      k.slide("試料を押す力を調整",[100,z,22],"press",[[100,38,22,24,38],[100,182,22,24,182]]);
      k.slide("浮かべたときの水位を記す",[380,y,42],"draft",[[380,65,42,419,65],[380,185,42,419,185]]);
      return;
    }
    const y=208-1.22*v;
    box([258,128,-5],16,174,10,"slate");
    for(let i=0;i<=14;i++)box([255,208-6.1*i,1],i%2?6:12,.9,1,"chalk");
    box([258,y,5],24,11,18,"hot");
    rod([244,208,7],[244,y,7],2,"brass");
    mark("体積既知の沈錘",[metal,185,35],"sink");
    mark("浮く試料",[wood,b-12,39]);
    mark("液面記録用の目印",[100,208-1.22*h,0],"snap");
    k.slide("排水量スライダー",[258,y,15],"measure",[5,70].map(d=>[258,208-1.22*d,15,315,208-2*d]));
  });

  solid("atmospheric-pressure",(k,[open,n,test,F,mode=0,f1=80,d1=3,f2=80,d2=3])=>{
    const {box,ball,rod,path,hoop,coil,arrow,mark}=k;
    k.view(-17,18,[243,126,0],443);
    k.baseplate(235,217,428,211);
    const live=k.final&&mode>=0;
    const fail=test&&F>200*(1-2**(-n)),z=0;
    rod([159,205,0],[159,217,0],103,"slate");
    hoop([159,201-z,0],95,4,"rubber",[0,1,0]);
    // A continuous dome keeps the pressure seal and its contents
    // visible without twelve overlapping transparent end caps.
    k.lathe([159,201-z,0],[[95,0],...sample(16,t=>[95*cos(t*PI/2),47+86*sin(t*PI/2)])],"glass");
    rod([159,76-z,0],[159,61-z,0],13,"brass");
    hoop([159,48-z,0],15,4,"steel");
    if(test&&!live)arrow([193,58,0],[193,58-.215*F,0],3,fail?"laser":"glow");
    const diff=(f2*d2-f1*d1)/5,load=j=>(200*(1-2**-n)-f1-f2-j*diff)/2;
    for(const j of sides){
      box([159+97*j,197,0],8,24,19,"steel");
      box([159+91*j,185,0],19,8,19,(live?test&&load(j)<0:fail)?"red":"brass");
    }
    if(live){
      const point=(x,y)=>[159+(x-182)*.8,153+(y-156)*1.1,102];
      rod([63,153,102],[255,153,102],5,"brass");
      rod([159,52,102],[159,153,102],1.6,"chalk");
      for(const j of sides){
        const x=159+j*96,at=point(182+j*24*(j>0?d2:d1),156-(j>0?f2:f1)),color=j>0?"ray":"sun";
        path([[x,153,102],[x,185,102],[x,185,12]],4,"steel");
        for(let i=1;i<=4;i++)rod([159+19.2*i*j,153,100],[159+19.2*i*j,153,109],3,"dark");
        if(test){
          const y=188-Math.max(-22,Math.min(56,load(j)));
          if(load(j))arrow([x+j*14,188,101],[x+j*14,y,101],2.4,load(j)<0?"laser":"glow");
          ball([x,185,102],5,load(j)<0?"laser":"glow");
        }
        const end=[at[0],153,102];
        hoop(end,6,2.5,"chrome");arrow(end,at,3,open?"steel":color);ball(at,6,color);
        k.pad(j>0?"右のロープ":"左のロープ",at,j>0?"sling1":"sling0",plateMap(j>0?190:68,18,j>0?296:174,123,point));
      }
    }else if(k.final){
      const y=28-.14*F;
      k.stand(66,-4,-56,216);
      path([[66,y,-56],[159,y,-56],[159,y,0]],3.5,"chrome");
      coil([159,y,0],[159,35,0],5,4,1.2,"copper");
      box([159,y,0],20,6,14,"brass");
      const cursor=280-F;
      rod([41,42,31],[41,213,31],4,"chrome");
      for(let i=0;i<=15;i++)rod([41,55+10*i,31],[i%5?48:53,55+10*i,31],1.2,"steel");
      box([41,cursor,32],22,12,14,"brass");
      rod([41,cursor,31],[41,cursor,47],5,"slate");
      path([[41,42,31],[41,19,31],[66,19,31],[66,19,-56]],3,"steel");
      k.slide("試験用のばねばかり",[41,cursor,46],"pull",[[41,55,46,32,55],[41,205,46,32,205]]);
    }
    for(let i=0;i<32/2**n;i++)ball([159+55*cos(2.4*i),115+20*(i%4),58*sin(2.4*i)],3.7,"mint");
    const t=64+(n%2)*35;
    rod([379,119,0],[379,213,0],31,"slate");rod([379,210,0],[379,216,0],42,"steel");
    for(const y of [120,199])hoop([379,y,0],31,3,"brass",[0,1,0]);
    rod([379,t,0],[379,125,0],6,"chrome");rod([341,t,0],[417,t,0],10,"wood");
    // Every stroke removes half of the remaining gas. The counter
    // logs actual strokes and never reveals the untested pull limit.
    box([379,164,31],18,65,7,"dark");
    for(let j=0;j<5;j++)box([379,188-12*j,36],10,7,3,j<n?"ray":"slate");
    rod([379,120,0],[379,116,0],13,"steel");
    path([[236,110-z,0],[258,110,0],[258,176,0],[349,176,0]],6,"steel");
    rod([300,176,-8],[300,176,11],17,"brass");
    box([300,176,14],44,9,7,open?"mint":"red",open?0:PI/2);
    gauge(k,300,108,-17,35,2**(-n),"ray");
    rod([300,134,-18],[300,177,0],3,"steel");
    mark("空気ポンプの取っ手",[380,t,0],"pump");
    mark("遮断弁",[300,176,18],"valve");
    if(!k.final)mark("引き上げ用の環",[159,34-z,0],"test");
    mark("容器内の圧力計",[300,108,-9]);
  });

  solid("surface-tension",(k,[a,n,h,mode=0,q=4,v=4])=>{
    const {box,rod,path,arrow,mark}=k;
    const live=k.final&&mode>=0;
    const l=live?106:110,r=l+(live?16:20)*a,x=(l+r)/2,y=live?58+16*h:105+14*h;
    const force=.6*a-(live?1.2*k.prior[0][0]*v/Math.hypot(q,v):2*n);
    k.view(-23,12,[233,126,0],live?445:416);
    k.baseplate(240,live?233:220,406,117);
    for(const j of [85,414])k.stand(j,28,-24,live?232:219);
    rod([81,29,-23],[426,29,-23],5,"chrome");
    for(const p of [l,r]){
      rod([p,29,-27],[p,29,5],7,"brass");
      rod([p,29,0],[p,197,0],2.3,"steel");
      rod([p-6,y,0],[p+6,y,0],5,"chrome");
    }
    rod([l,37,0],[r,37,0],3,"steel");
    for(let v=3;v<=15;v++)box([l+(live?16:20)*v,28,-17],2,v%5?7:15,2,"chalk");
    rod([r,36,0],[r,live?52:77,0],5.5,"brass");
    box([r,live?42:59,0],17,live?11:17,13,"dark");
    if(live){
      for(let v=0;v<=6;v++)rod([l-(v%2?8:15),58+16*v,0],[l,58+16*v,0],1.25,"steel");
      for(let v=0;v<10;v++)rod([l+v*(r-l)/10,58,-4],[l+(v+.65)*(r-l)/10,58,-4],.98,"chalk");
      k.prism([[l-19,y-5],[l-19,y+5],[l-6,y]],3,3,"sun");
      if(h)box([x,58+8*h,0],r-l,16*h,1.8,"water");
    }else for(let v=0;v<=4;v++)rod([l-9,105+14*v,0],[l,105+14*v,0],1.25,"steel");
    box([x,(37+(live?58:y))/2,0],r-l,(live?58:y)-37,1.8,"haze");
    for(const j of sides){
      path(sample(32,t=>[l+(r-l)*t,40+3*sin(t*PI),j*2.5]),1.13,"ray");
      for(let i=1;i<=3;i++){
        // Stagger the two faces along the bar. Each set depends on
        // width only, not on the area added by lowering the bar.
        const p=l+(i+j*.19)*(r-l)/4;
        arrow([p,y-3,j*3],[p,y-3-(live?1.12:2.4)*a,j*3],1.4,j<0?"uv":"glow");
      }
    }
    rod([l-12,y,0],[r+12,y,0],3.25,"brass");
    if(live){
      disc(k,[r,y,8],10,"brass",11);disc(k,[r,y,15],4,"hot",4);
      k.pad("調節できる枠の角",[r,y,15],"corner",plateMap(154,58,346,154,(x,y)=>[x,y,15]));
      const z=y+8*v,U=x+8*q;
      // Both constant-tension reels move on the same cross slide.
      // The triangles use the same scale in both directions.
      rod([x,y,0],[x,y,18],3.5,"steel");
      k.hoop([x,y,18],5,1.5,"brass");
      box([x,z,10],16*q+10,8,9,"slate");
      for(const side of sides){
        const p=x+side*8*q;
        rod([x,y,18],[p,z,18],1.6,"sun");
        disc(k,[p,z,12],10,"dark",6);disc(k,[p,z,18],8,"brass",7);
        k.hoop([p,z,21],6,1.3,"chrome");
        disc(k,[p,z,23],3.5,"hot",3);
      }
      for(let j=3;j<=8;j++)rod([x+6,y+8*j,5],[x+118,y+8*j,5],.65,"slate");
      for(let j=2;j<=14;j++)rod([x+8*j,y+18,5],[x+8*j,y+68,5],.65,"slate");
      rod([x,y,9],[x,z,9],1.2,"uv");
      // A centre-zero meter and a direction tab distinguish upward
      // and downward imbalance even in a monochrome projection.
      box([395,134,-4],15,171,13,"steel");
      gauge(k,394,89,20,35,(10+force)/20,"hot",10);
      if(abs(force)<=.25)rod([377,146,18],[411,146,18],4,"mint");
      else arrow([394,146,18],[394,146-Math.sign(force)*(13+2*abs(force)),18],2.8,force>0?"glow":"sun");
      k.pad("右の糸受けを動かして左も連動させる",[U,z,25],"yoke",plateMap(x+16,y+24,x+112,y+64,(u,v)=>[u,v,25]));
      return;
    }
    rod([x,y,0],[x,y+8+n*7,0],1.4,"steel");
    for(let j=0;j<n;j++)rod([x,y+8+7*j,0],[x,y+14+7*j,0],17,"brass");
    if(abs(force)>1e-6)arrow([x+23,y,12],[x+23,y-4.3*force,12],1.8,"sun");
    k.slide("可動の側枠",[r,61,0],"width",[[170,61,0,170,58],[410,61,0,410,58]]);
    if(k.final)k.slide("可動の横棒",[x,y,0],"lower",[[x,105,0,x,105],[x,189,0,x,189]]);
    box([363,214,19],70,10,57,"steel");
    for(let i=0;i<6-n;i++)rod([363,209-7*i,19],[363,203-7*i,19],17,"brass");
    const at=y+12+n*8,upper=214-8*(5-n),slot=209-7*(6-n),hook=y+7+n*7;
    rod([x-23,hook,0],[x+36,hook,0],2.5,"steel");
    rod([x+36,hook,0],[x+36,hook,11],2.5,"chrome");
    k.ball([x+36,hook,11],4,"brass");
    // Keep both sockets calibrated despite the shorter 3D workbench.
    const plane=(px,py,z,u,v)=>plateMap(85,86,465,230,(a,b)=>[px+(a-u)*.78,py+(b-v)*.82,z]);
    if(n<6)k.pad("予備のおもり",[363,slot,19],"hang",plane(363,slot,19,438,upper));
    if(n)k.pad("つり下げたおもり",[x+36,hook,11],"unhook",plane(x+36,hook,11,x+36,at));
    k.atlas?.(0,["可動の横棒",[l+15,y,0]],1,2);
  });

  solid("calorimetry-mixing",(k,[h,poured,c])=>{
    const {box,rod,path,mark}=k;
    if(k.final&&!(c==null&&(poured||h!==k.prior[0][0]))){
      k.view(-11,15,[233,121,0],444);
      k.baseplate(238,218,419,141);
      const hot=c==null?25:h,cold=c??25,start=20+k.prior[0][0]/5;
      const T=poured?(start*(300-hot-cold)+hot*80+cold*20)/300:start;
      for(const [i,m] of [hot,cold].entries()){
        const x=i?404:76,color=i?"water":"red",y=156-1.3*m;
        k.stand(x,36,-33,217);
        rod([x,26,0],[x,156,0],26,"glass");
        if(!poured)rod([x,y,0],[x,156,0],24,color);
        const plunger=poured?156:y;
        rod([x,19,0],[x,plunger,0],5,"chrome");
        rod([x,18,0],[x,24,0],17,"slate");
        rod([x,plunger-4,0],[x,plunger+4,0],25,"steel");
        rod([x,y,23],[x,y,40],6,"brass");
        rod([x-28,y,29],[x+28,y,29],1.65,i?"ray":"laser");
        box([x,37,-26],46,9,20,"slate");
        for(let j=0;j<=20;j++)box([x-6,26+6.5*j,26],j%5?7:15,1,2,"chalk");
        path([[x,156,0],[x,179,0],[i?257:178,179,-28],[i?257:178,103,-28],[i?244:189,103,0]],3,i?"ray":"red");
        k.slide(i?"冷水を吸い上げる":"温水を吸い上げる",[x,y,40],i?"cold":"hot",[[x,26,40,x,26],[x,156,40,x,156]]);
      }
      beaker(k,216,214,0,61,104,84,"water",14,6);
      beaker(k,319,214,0,25,114,poured?(hot+cold)*.5:0);
      path([[249,191,26],[287,191,26],[287,82,0],[319,82,0],[319,105,0]],2.5,"chrome");
      thermometer(k,233,202,19,99,T/80,8);
      path([[236,43,-37],[285,43,-37],[285,82,0],[287,82,0]],3,"chrome");
      box([216,216,0],132,4,123,"dark");box([319,216,0],55,4,53,"dark");
      k.stand(236,43,-61,215);
      rod([236,43,-61],[236,43,4],9,"steel");
      rod([236,43,4],[236,43,14],20,"brass");
      box([236,43,16],52,8,10,"mint",poured?PI/2:0);
      mark("分流弁",[236,43,18],"exchange");mark("混合用ビーカー",[205,159,53]);mark("最終温度の温度計",[233,136,19]);
      return;
    }
    k.view(-26,17,[232,117,0],423);
    k.baseplate(235,215,397,164);
    const start=76,end=394,j=start+(end-start)*h/200;
    for(const x of [61,410]){
      k.stand(x,36,-28,214);box([x,91,0],21,12,73,"slate");
    }
    box([235,54,0],325,66,71,"glass");
    box([235,87,0],335,5,75,"steel");
    if(!poured){
      box([(start+j)/2,59,0],j-start,51,67,"red");
      box([(j+end)/2,59,0],end-j,51,67,"water");
    }
    box([j,54,0],4,68,73,"chrome");box([j,20,0],17,9,28,"brass");
    for(let i=0;i<=20;i++)box([76+i*15.9,76,37],1,i%5?9:16,1,"chalk");
    for(const [x,r] of [[103,217],[370,253]]){
      path([[x,87,0],[x,108,0],[r,108,0],[r,136,0]],6,"chrome");
      if(poured&&(x<235?h>0:h<200))rod([r,136,0],[r,149,0],2,x<235?"red":"ray");
    }
    rod([104,108,-12],[104,108,14],11,"brass");
    box([104,108,23],13,35,9,"mint",poured?PI/2:0);
    beaker(k,235,210,0,62,77,poured?60:20,"water",10,6);
    rod([235,210,0],[235,215,0],64,"slate");
    thermometer(k,280,193,19,81,(poured?20+h/5:20)/80,8);
    for(const [x,color] of [[103,"laser"],[370,"ray"]])rod([x,93,6],[x,105,6],1.8,color);
    if(!k.final)k.slide("定量用の仕切り",[j,20,15],"split",[[76,20,15,88,59],[394,20,15,392,59]]);
    mark("分流弁",[104,108,25],k.final?"exchange":"pour");
    mark("混合用ビーカー",[203,172,53]);
    mark("最終温度の温度計",[280,143,19]);
  });

  solid("u-tube-manometer",(k,[oil,p,rho,left,total])=>{
    const {box,rod,path,hoop,mark}=k;
    k.view(0,10,[237,125,0],416);
    k.baseplate(234,215,400,137);
    const amount=total??oil*10,H=left??amount,R=amount-H,d=((H-R)*80-p)/100,h=103+2*d,t=103-2*d;
    const bend=sample(36,r=>[190-89*cos(PI*r),144+46*sin(PI*r),0]);
    path([[101,26,0],...bend,[279,26,0]],19,"glass");
    path([[101,h,0],...bend,[279,t,0]],15,"water");
    // Side posts hold the glass by its clamp rings, and two braces carry
    // the sight plate. From the front no support crosses water or oil.
    for(const [x,s,top] of [[101,-1,55],[279,1,16]]){
      hoop([x,26,0],19,2.3,"chrome",[0,1,0]);
      k.stand(x+26*s,top,0,214);rod([x+26*s,138,0],[x+20*s,138,0],4,"steel");
      hoop([x,138,0],19,2.6,"copper",[0,1,0]);
      rod([x-21*s,138,4],[190+16*s,157,13],2.6,"steel");
    }
    for(const [x,y,v] of [[101,h,H],[279,t,R]])if(v){
      rod([x,y-4*v,0],[x,y,0],15,"hot");
      hoop([x,y,0],15,1,"brass",[0,1,0]);
    }
    // Sight both interfaces against one plane. A front-on view keeps
    // equal levels horizontal and the height difference strictly vertical.
    // The plate ends above the bend, so the water there stays unbroken.
    box([190,97,15],35,141,6,"dark");
    for(let j=-6;j<=6;j++)box([197,103+j*10,19],j%2?10:17,1.8,2,"chalk");
    rod([85,103,21],[296,103,21],1.18,"glow");
    for(const [i,y] of [h,t].entries()){
      const x=i?279:101,c=i?"sun":"ray",at=v=>[x+(182-x)*v,y,21];
      hoop([x,y,0],15.3,1.7,c,[0,1,0]);
      if(abs(h-t)>1e-6){
        for(let j=0;j<6;j++)rod(at(j/6),at((j+.72)/6),1.7,c);
        rod([177,y,21],[188,y,21],1.65,c);
      }
    }
    if(abs(h-t)>1e-6){
      const r=min(1.65,abs(h-t)/9);
      for(const y of [h,t])k.arrow([182,103,22],[182,y,22],r,"chalk");
    }
    rod([279,20,0],[279,32,0],17,"rubber");
    // One continuous air line runs through the stopper to the regulator.
    // Gasket, cap, gland nuts and elbows close each joint on this side.
    path([[279,35,0],[279,10,0],[374,10,0],[374,107,0]],4,"steel");
    rod([279,21,0],[279,24.5,0],19.5,"rubber");rod([279,15,0],[279,21,0],20.5,"steel");
    rod([279,10,0],[279,15,0],9,"brass");rod([374,98,0],[374,107,0],9,"brass");
    for(const x of [279,374])k.ball([x,10,0],6,"steel");
    // The valve lever lies along the pipe: open. A clamp seats the line
    // on top of the right post.
    rod([332,10,0],[350,10,0],8.5,"brass");rod([341,3,0],[341,-5,0],3,"chrome");
    box([341,-6.5,0],32,4,7,"steel");rod([301.5,10,0],[308.5,10,0],7,"copper");
    const range=k.final?(p+1000)/2000:p/1500;
    rod([374,106,0],[374,215,0],22,"slate");gauge(k,374,117,26,41,range,"sun",k.final?10:12);
    rod([374,160,0],[374,167,0],24,"steel");rod([374,214,0],[374,206,0],29,"dark",26);
    if(k.final){
      const x=101+178*R/amount;
      rod([101,193,40],[279,193,40],11,"glass");rod([101,193,40],[279,193,40],8,"hot");
      rod([x-4,193,40],[x+4,193,40],13,"steel");rod([x,193,50],[x,193,64],5,"brass");
      // The oil lines climb in front of the posts and drop in from above,
      // which leaves both interfaces clear.
      for(const [x,s] of [[101,-1],[279,1]]){
        const u=x+26*s,v=x+7*s;
        path([[x,193,40],[u,193,40],[u,193,9],[u,12,9],[v,12,11],[v,34,11]],1.7,"chrome");
      }
      k.slide("油を左右に分ける",[x,193,64],"divide",[[101,193,64,120,216],[279,193,64,290,216]]);
      // The gauge is the readout. A reversible pressure regulator has
      // nearly twice the usable travel of the semicircular hand.
      const lever=t=>[430,210-200*t,34];
      for(const x of [350,398])box([x,136,31],12,2.3,1.5,"chalk");
      box([398,136,31],2.3,12,1.5,"chalk");
      box([431,110,12],19,208,21,"dark");
      rod([430,10,25],[430,210,25],2,"chrome");
      for(let i=0;i<=50;i++)box([432,210-4*i,27],i===25?21:i%5?6:12,i%5?1.15:2,1.2,i===25?"glow":"chalk");
      path([[374,177,0],[430,177,0],[430,177,4]],3,"steel");
      // Brass unions join the pump line; a strap ties riser and slide.
      for(const x of [396,414])rod([x,177,0],[x+7.5,177,0],7.5,"brass");
      box([399,64,4],50,6,5,"steel");
      // Only the knob that moves is painted. It rides on the carriage.
      const grip=lever(range)[1];
      rod([440,grip,34],[457,grip,34],6.5,"mint");
      box(lever(range),21,9,12,"brass");
      box([430,210-200*range,41],21,2,2,"dark");
      k.slide("加圧または減圧",lever(range),"pump",sample(50,t=>[...lever(t),396,216-200*t]));
    }else{
      rod([52,170,0],[52,42,0],12,"glass");
      if(H)rod([52,170,0],[52,170-9.6*H,0],9,"hot");
      path([[52,42,0],[52,21,0],[101,21,0],[101,30,0]],2.8,"steel");
      box([34,110,9],16,130,3,"dark");
      for(let i=0;i<=5;i++)box([34,170-24*i,12],13,2.3,2,"chalk");
      rod([52,170-9.6*H,0],[52,170-9.6*H,19],5,"brass");
      k.slide("油の注入量を設定",[52,170-9.6*H,19],"draw",[[52,170,19,35,160],[52,50,19,35,40]]);
      rod([319,184,0],[319,40,0],10,"glass");
      if(p)rod([319,184,0],[319,184-.08*p,0],7,"water");
      box([327,124,9],14,129,3,"dark");
      for(let j=0;j<=30;j++)box([327,184-j*4,11],j%5?7:13,j%5?1.4:2.1,1.6,"chalk");
      path([[319,184,0],[319,195,0],[374,195,0]],3,"steel");
      k.slide("右の管の加圧器",[374-35*cos(PI*range),117-35*sin(PI*range),33],"head",sample(60,t=>[374-35*cos(t*PI),117-35*sin(t*PI),33,396,164-120*t]));
    }
    mark("同じ高さの基準線",[190,103,21]);
    if(k.atlas&&!k.final)k.atlas(["左の管口",[101,26,0]],1,2,0);
  });

  solid("metal-specific-heat",(k,[m,a,b,choice,mode=0])=>{
    const live=k.final&&mode>=0;
    if(live){m=100;if(!mode)a=b=0;}
    const {box,rod,hoop,coil,mark}=k;
    k.view(13,18,[234,134,0],446);
    k.baseplate(232,211,409,181);
    for(const [i,grams] of [100,m].entries()){
      const on=i?b:a,x=125+214*i,h=.55*grams,delta=on?(live?225*on:900)/grams/(i?.9:.45):0;
      rod([x,182,-9],[x,210,-9],78,"slate");
      rod([x,174,-9],[x,182,-9],62,"ceramic");
      rod([x,56,-9],[x,174,-9],57,"glass");
      hoop([x,56,-9],57,2,"chrome",[0,1,0]);
      rod([x,174,-9],[x,174-h,-9],38,i?"brass":"steel");
      hoop([x,176-h,-9],38,1.8,choice===i+1?"glow":"dark",[0,1,0]);
      coil([x,168,-9],[x,174-h,-9],42,4,2.5,on?"laser":"copper");
      // A surface probe reads ΔT on identical, unobstructed 0–40 K
      // scales. A short sample still touches the probe at its base.
      const side=live&&i?-1:1,probe=x+side*46,rack=x+side*49;
      k.path([[x+side*24,165,15],[probe,165,30],[probe,159,51]],3,"steel");
      // The scale hooks over the rim and stands on the pedestal. A ceramic
      // bridge on the tie rods holds the metal down without a heat leak.
      box([rack,51,18],7,8,55,"steel");rod([rack,158,46],[rack,182,46],3.5,"steel");
      box([x,171.5-h,-9],102,5,8,"ceramic");
      if(live){
        // Both probes keep the same 0–40 K graduations. A disconnected
        // probe has no reading, including after a trial on the other side.
        box([probe+side*3,98.5,46],18,121,3,"dark");
        rod([probe,159,51],[probe,38,51],4.7,"glass");
        if(on)rod([probe,159,51],[probe,159-116*delta/40,51],2.8,"laser");
        k.ball([probe,159,51],5.5,on?"red":"steel");
        for(let j=0;j<=8;j++){
          const y=159-14.5*j;
          k.beam([probe+4*side,y,51],[probe+(j%2?8:12)*side,y,51],j%2?1.5:2,1,"chalk");
        }
      }else thermometer(k,probe,159,51,121,delta/40,8);
      for(const dx of [-49,49])rod([x+dx,55,-9],[x+dx,175,-9],2,"chrome");
      box([x,187,59],66,29,22,"dark");
      rod([x,187,69],[x,187,on?74:79],11,on?"red":"brass");
      for(const d of [-1,1])rod([x+4*d,187,75],[x+4*d,187,81],2.4,"dark");
      if(!live&&a&&b)mark(i?"B を選ぶ":"A を選ぶ",[x-27,154,18],"take"+i);
    }
    if(live){
      const pos=(x,y)=>[125+214*(x-116)/239,145+.88*(y-150),94];
      for(let i=0;i<2;i++){
        const center=116+239*i,num=i?b:a,cx=125+214*i;
        const ring=t=>pos(center-68*cos(PI*t),150+68*sin(PI*t));
        // The terminals sit on an insulating arc board between steel rails.
        // Both ends stop below the zero marks of the thermometers.
        const rim=(r,t,z)=>{
          const v=PI*(.02+.96*t),[x,y]=pos(center-r*cos(v),150+r*sin(v));
          return [x,y,z];
        };
        for(let j=0;j<7;j++)k.beam(rim(69.5,max(0,(j-.1)/7),95),rim(69.5,min(1,(j+1.1)/7),95),25.5,6,"rubber");
        for(const r of [55,84])k.path(sample(14,t=>rim(r,t,98)),2.2,"steel");
        // A bent foot stands on the bench. One lead feeds the heater box.
        k.path([[cx-61,160,88.5],[cx-61,206.5,88.5],[cx+61,206.5,88.5],[cx+61,160,88.5]],3.5,"steel");
        k.path([[cx-50,168,93],[cx-46,180,80],[cx-33,184,64]],2.6,"rubber");
        for(let j=1;j<=8;j++){
          const [x,y,z]=ring((j-1)/7);
          rod([x,y,z+4],[x,y,z+11],8,j<=num?i?"sun":"ray":"steel");
          rod([x,y,z+10],[x,y,z+13],4,j===num?"glow":"dark");
        }
      }
      const tA=5*a,tB=2.5*b,yA=112-2*tA,yB=112-2*tB,dT=abs(tA-tB);
      rod([232,122,22],[232,210,22],7,"slate");
      rod([232,204,22],[232,211,22],18,"slate");
      box([232,72,20],48,96,8,"dark");
      box([232,24,22],52,5,12,"slate");
      box([232,120,22],52,6,12,"slate");
      k.path([[171,82,46],[188,82,46],[208,82,22]],2.4,a?"ray":"steel");
      k.path([[293,82,46],[276,82,46],[256,82,22]],2.4,b?"sun":"steel");
      rod([232,112,25],[232,32,25],1.4,"chrome");
      for(let h=0;h<=8;h++){
        const y=112-10*h;
        box([232,y,25.5],h%2?10:18,h%2?1:1.4,h%2?1.2:1.6,h%2?"steel":"ceramic");
      }
      if(a){
        for(let j=0;j<a;j++)box([218,112-10*(j+.5),26],8,8.4,4,"ray");
        rod([214,yA,28],[231,yA,28],1.6,"ray");
      }
      if(b){
        for(let j=0;j<b;j++)box([246,112-5*(j+.5),26],8,3.8,4,"sun");
        rod([233,yB,28],[250,yB,28],1.6,"sun");
      }
      if(a&&b){
        if(dT){
          box([232,(yA+yB)/2,30.5],5,abs(yA-yB),1.5,"laser");
          disc(k,[230,yA,32],2.4,"ray");
          disc(k,[234,yB,32],2.4,"sun");
        }else{
          rod([214,yA,29],[250,yA,29],2.2,"glow");
          disc(k,[232,yA,30],4.2,"glow");
        }
      }
      const pin=pos(236,151),[px,py]=pin;
      // Grip, ceramic guard and live tip park in an insulating cup on
      // their own stand. The lead returns to the post of the meter.
      box([px,py-27,94],28,30,20,"slate");
      rod([px,py-12,94],[px,py-8,94],10.5,"ceramic");
      rod([px,py-10,94],pin,7,"brass");k.ball(pin,10,"sun");
      rod([px,py+8,94],[px,py+15,94],11,"ceramic",8);
      k.path([[px,py+14,94],[px,py+28,94],[px,py+42,78],[px,208,78]],4.2,"steel");
      rod([px,210,78],[px,205,78],10,"dark",8);
      k.path([[px+10,py-30,86],[px+20,py-24,66],[px+17,py+6,44],[234,168,27]],2.6,"rubber");
      k.pad("パルス加熱用の電極",pin,"contact",plateMap(24,126,448,239,pos));
      return;
    }
    k.path([[232,142,73],[232,156,51],[232,186,38],[232,200,10]],3.3,"rubber");
    rod([232,198,10],[232,210,10],9,"steel");
    box([232,141,82],48,37,21,"slate");
    for(const side of sides)rod([232+17*side,141,82],[232+28*side,141,82],4,"brass");
    k.ball([232,141,94],6,"sun");
    k.slide("900 J の加熱器を端子につなぐ",[232,141,87],"feed",[[125,187,82,116,85],[232,141,87,236,85],[339,187,82,355,85]]);
    const x=61+2*(m-25);
    box([236,215,107],374,15,41,"slate");
    for(const x of [89,373])box([x,215,89],28,14,31,"dark");
    box([236,205,107],350,9,23,"steel");
    box([(61+x)/2,205,107],x-61,10,25,"brass");
    for(let j=0;j<=35;j++)box([61+10*j,200,109],1,1,j%5?6:13,"dark");
    box([x,199,107],6,23,29,"mint");
    k.slide("試料 B を切り分ける",[x,197,107],"slice",[[61,197,107,61,206],[411,197,107,411,206]]);
    k.atlas?.(["ヒーター A",[125,149,33]],["ヒーター B",[339,174-.25*m,33]],["金属試料 B",[339,174-.55*m,-9]],0,1);
  });

  solid("heat-conduction",(k,s)=>{
    const [a,b,c,cursor,mask,mounted]=s;
    const {box,ball,rod,hoop,arrow,mark}=k;
    k.view(-17,17,[238,133,0],456);
    k.baseplate(240,207,454,131);
    for(const x of [43,437]){
      box([x,147,0],39,119,67,"dark");
      for(let i=0;i<5;i++)box([x,98+18*i,0],46,8,81,x<240?"red":"blue");
    }
    for(const [i,r] of [a,b,c].entries()){
      const x=60+120*i;
      // End fins encode temperature; sleeves identify the material.
      // The stamped letter travels with each section after a swap.
      rod([x,122,0],[x+120,122,0],22,["steel","chrome","violet"][r-1]);
      const stamp=x+27;
      hoop([stamp,122,0],22,1.4,"steel",[1,0,0]);
      box([stamp,122,23],19,24,4,"dark");
      const letter=[
        [[5,-7],[-5,-7],[-5,7],[5,7]],
        [[-5,7],[0,-7],[5,7]],
        [[-5,7],[-5,-7],[3,-7],[5,-4],[3,0],[5,4],[3,7],[-5,7]]
      ][r-1];
      k.path(letter.map(([dx,dy])=>[stamp+dx,122+dy,26]),1.35,"chalk");
      if(r===2)rod([stamp-3,124,26],[stamp+3,124,26],1.3,"chalk");
      if(r===3)rod([stamp-5,122,26],[stamp+3,122,26],1.3,"chalk");
      box([x+60,178,0],19,56,48,"slate");hoop([x+60,122,0],24,4,"rubber",[1,0,0]);
      if(s.length<=6)k.slide("棒を入れ替える "+["C","A","B"][r-1],[x+60,122,22],"fit"+i,[[120,122,22,120,96],[360,122,22,360,96]]);
    }
    for(let i=0;i<2;i++){
      const x=180+120*i;
      hoop([x,122,0],22,2,"chrome",[1,0,0]);
      ball([x,148,26],5,mask&(1<<i)?"glow":"steel");
    }
    const T=[100,100-10*a,40+10*c,40],Y=t=>206-(t-40)*.75;
    box([240,182,45],380,66,6,"dark");
    for(let i=0;i<=6;i++)box([240,Y(40+10*i),49],362,i%3?1:1.6,1,"slate");
    for(let i=0;i<=3;i++)box([60+120*i,183.5,49],1.5,48,1,"slate");
    if(k.prior.length){
      const [a,b,c]=k.prior[0];
      k.path([100,100-10*a,40+10*c,40].map((t,i)=>[60+120*i,Y(t),50]),1.2,"steel");
    }
    if(s.length>6){
      const oldTemp=[100,100-10*a,40+10*c,40];
      const [,,,,,,l,r,on]=s,{bar,belt,T,mid,stops}=kit.studio.heatLink(s);
      const X=i=>60+10*i,Y=t=>206-(t-40)*.75,cy=on?66:50;
      k.path(stops.map(i=>[X(i),Y(T(i)),52]),1.32,"sun");
      if(on)for(const i of [l,r]){
        const j=min(2,Math.floor(i/12)),before=oldTemp[j]+(oldTemp[j+1]-oldTemp[j])*(i/12-j);
        ball([X(i),Y(before),54],2.5,"chalk");
      }
      for(const [i,key,label,mat] of [[l,"hJaw","高温側の端子","red"],[r,"cJaw","低温側の端子","blue"]]){
        const x=X(i);
        rod([x,cy,-4],[x,cy+31,-4],6,"chrome");
        box([x,cy+29,-4],22,10,30,"brass");
        box([x,cy+18,0],24,18,27,mat);
        for(const z of [15,-15])rod([x,cy+27,z],[x,cy+36,z],3.5,"brass");
        ball([x,Y(T(i)),55],5,mat);
        k.slide(label,[x,cy+18,14],key,[[70,cy+18,14,70,on?84:72],[410,cy+18,14,410,on?84:72]]);
      }
      // Keep the wire length fixed as it uncoils. Its lateral excursion
      // shrinks with the separation of the two jaws.
      const d=X(r)-X(l),u=(X(l)+X(r))/2;
      for(const [x,w] of [[X(l),1],[X(r),-1]]){
        const m=20,a=sqrt(181*181-d*d/4)/(2*m*sin(PI*2/m));
        k.path(Array.from({length:m+1},(_,i)=>[x+w*d*i/(2*m),cy+w*a*sin(i*2*tau/m),-4-a*(1-cos(i*2*tau/m))]),3,on?"mint":"brass");
      }
      ball([u,cy,-4],9,on?mid>70.6?"red":mid<69.4?"blue":"glow":"steel");
      for(let j=1;j<36;j++)box([X(j),146,26],j%12?1:2,j%12?4:9,3,"chrome");
      for(const [x,f,c] of [[69,bar,"sun"],[134,belt,"mint"]]){
        rod([x,53,-57],[x,197,-57],4,"steel");
        gauge(k,x,44,-51,28,on?f/18:null,c,6);
      }
      box([433,63,0],36,13,48,"slate");
      const p=on?[420,55,22]:[421,22,1];
      rod([445,58,-11],p,3,"chrome");ball(p,10,on?"mint":"hot");
      mark(on?"レバーを上げる":"レバーを下ろす",p,"shunt");
      return;
    }
    for(let j=0;j<3;j++)if([mask&1,mask===3,mask&2][j]){
      rod([60+120*j,Y(T[j]),52],[180+120*j,Y(T[j+1]),52],2.2,"sun");
    }
    rod([44,69,-23],[436,69,-23],4,"steel");
    for(const x of [44,436])rod([x,69,-23],[x,99,-23],4,"chrome");
    const p=60+120*cursor;
    rod([p,68,-26],[p,68,0],8,"brass");
    const dual=k.final&&mounted;
    if(!dual)rod([p,68,0],[p,101,0],3,"chrome");
    const j=min(2,Math.floor(cursor)),temp=T[j]+(T[j+1]-T[j])*(cursor-j);
    if(!dual){
      ball([p,Y(temp),54],4,"glow");
      ball([p,99,0],4,"dark");
    }
    gauge(k,p,50,2,28,dual?null:(temp-40)/60,"laser",6);
    if(dual){
      rod([p-30,69,12],[p+30,69,12],3,"mint");
      for(const d of [-.25,.25]){
        const q=cursor+d,x=60+120*q,on=q>=0&&q<=3;
        const color=d<0?"sun":"ray";
        rod([x,69,12],[x,104,12],2.4,"chrome");ball([x,104,12],4,on?color:"hot");
        if(on){
          const j=min(2,Math.floor(q)),value=T[j]+(T[j+1]-T[j])*(q-j),a=PI*(value-40)/60;
          ball([x,Y(value),56],4.4,color);
          rod([p,50,9],[p-23*cos(a),50-23*sin(a),9],1.9,color,1.3);
        }
      }
    }
    k.slide(k.final&&mounted?"2本の測温針を動かす":"接触式温度計",[p,62,11],"profile",[[60,62,11,60,55],[420,62,11,420,55]]);
    k.atlas?.(["高温側の継ぎ目",[180,122,22]],["低温側の継ぎ目",[300,122,22]],3,...[a,b,c].map((r,i)=>[r+" K/W",[120+i*120,122,22]]));
  });

  solid("newton-cooling",(k,[T,m,q,h,t,program=0,expected=0])=>{
    const {box,ball,rod,hoop,mark}=k;
    k.view(13,18,[240,128,0],477);
    k.baseplate(240,215,451,167);
    const first=m===1||m===3&&abs(q-80/2**(t-h))<1e-8?0:1;
    const which=!m?-1:m===3?1-first:m-1;
    const x=m?14+248*which+68*(m===3?h:t):240,y=m?149:92;
    for(const i of [0,1]){
      const p=116+248*i,used=m&(1<<i);
      // Exits are spaced by one half-interval. Leave a lit cursor at
      // the first exit when the sample moves to the other bath.
      const d=i===first?(m===3?t-h:t):h,exit=14+248*i+68*d;
      box([p,149,-56],183,124,4,"glass");
      for(const sign of sides)box([p+sign*90,149,0],4,124,110,"glass");
      box([p,150,56],183,125,3,"glass");
      box([p,166,0],175,89,106,"water");
      box([p,211,0],189,8,116,"slate");
      for(const z of [-59,59])rod([p-90,88,z],[p+90,88,z],3,"chrome");
      for(let j=0;j<4&&!i;j++){
        const z=j%2?-35:36;
        box([p-64+42*j,121,z],21,18,20,"haze",.12*j,.37*j);
        box([p-64+42*j,113,z],20,3,19,"ceramic",.12*j,.37*j);
      }
      // Each bath has its own fixed reference bulb, at 0 or 20 °C.
      thermometer(k,p+65,174,-38,119,i/4,8);
      rod([p+65,82,-58],[p+65,82,-38],3,"brass");
      k.stand(p-67,32,-78,214);
      disc(k,[p-67,32,-74],5,used?"glow":"dark",5);
      for(let j=0;j<5;j++){
        const u=p-68+34*j,on=used&&u===exit;
        box([u,93,62],16,18,6,on?"mint":used?"slate":"brass");
        box([u,93,66],3,j%2?14:7,2,on?"glow":"dark");
        if(on)k.arrow([u,61,62],[u,79,62],2.4,"glow");
      }
      rod([p-74,91,55],[p+74,91,55],4,"slate");
      const l=p-80,r=p+80;
      rod([l,193,62],[r,193,62],9,"dark");
      for(const u of [l,r])wheel(k,u,193,62,10);
      if(used)rod([p-75,193,71],[exit,193,71],3.6,i===first?"sun":"glow");
      k.arrow([l+12,193,71],[r-11,193,71],1.5,"ray");
    }
    rod([42,32,-78],[438,32,-78],5,"chrome");
    rod([x,32,-78],[x,32,0],6,"brass");
    box([x,32,-78],25,21,21,"slate");
    rod([x,32,-9],[x,32,10],10,"dark");
    rod([x,32,10],[x,32,13],6,"chrome");
    rod([x,32,0],[x,y,0],2,"steel");
    rod([x,y-21,0],[x,y+21,0],15,T>50?"red":T>20?"hot":"blue");
    for(const j of sides)hoop([x,y+j*18,0],15,2.5,"chalk",[0,1,0]);
    rod([x,y-13,0],[x+9,y-13,20],3,"copper");
    thermometer(k,x+9,y-6,21,53,T/80,8);
    if(k.final&&(!m||program)){
      k.view(6,9,[238,36,0],559);
      const screen=(x,y)=>[x,-149+.72*y,-54];
      box([239,-59,-62],410,178,12,"slate");
      box([239,-79,-55],366,124,2,"dark");
      for(let j=0;j<=6;j++)rod(screen(62+56*j,25),screen(62+56*j,169),j%2?.7:1.2,"steel");
      for(let j=0;j<=4;j++)rod(screen(62,169-36*j),screen(398,169-36*j),1,j===1?"ray":"steel");
      const chart=(start,length,a,temp,mat)=>k.path(sample(18,t=>{
        const p=screen(62+112*(start+length*t),169-1.8*(temp+(a-temp)/2**(t*length)));
        p[2]+=4;return p;
      }),2,mat);
      for(const [,used,mid,last,total]of k.prior){
        if(used!==3)continue;
        const dur=total-last,first=abs(mid-80/2**dur)<1e-7?0:20;
        const trace=(start,length,a,temp)=>k.path(sample(18,t=>{
          const p=screen(62+112*(start+length*t),169-1.8*(temp+(a-temp)/2**(t*length)));
          p[2]+=2;return p;
        }),1.1,"chrome");
        trace(0,dur,80,first);trace(dur,last,mid,20-first);
      }
      if(program){
        const v=program===1?0:20;
        chart(0,3-h,80,v,"sun");chart(3-h,h,q,20-v,"glow");
        const x=62+112*(3-h),y=169-1.8*q,ey=169-1.8*expected;
        const [,at,z]=screen(x,y),[,pred]=screen(x,ey);
        disc(k,[x,at,z+5],4.3,"glow",5);
        if(abs(at-pred)>.01)rod([x,at,z+6],[x,pred,z+6],1.3,"laser");
        hoop([x,pred,z+9],8,1.8,"brass");
      }
      for(let i=0;i<2;i++){
        const x=102+192*i,p=screen(x,216);
        box([x+40,p[1],-56],131,23,8,"dark");
        rod([x+20,p[1],-50],[x+89,p[1],-50],3,i?"sun":"ray");
        disc(k,[x,p[1],-49],10,i?"brass":"blue",12);
        const map=(u,v)=>[u,-149+.72*v,-45];
        k.pad(i?"室温槽の切替ピン":"氷水槽の切替ピン",map(x,216),"switch"+i,plateMap(61,14,401,216,map));
      }
    }else if(m!==3){
      // The lift can move across both baths. Its handle is centred on the
      // sample even when the sample starts above the waterline.
      const pos=(u,v)=>[u,y+v-152,10];
      k.pad("移し替える試料",[x,y,10],"immerse",plateMap(26,112,454,217,pos));
    }
    box([240,195,25],44,37,39,"dark");
    rod([240,196,46],[240,196,58],12,"red");
    if(m)mark("熱い試料に戻す",[240,196,59],"replace");
    k.atlas?.(["氷水槽",[52,122,34]],["室温の水槽",[392,147,48]],["滞在時間の目盛り",[116,93,66]],0);
  });

  solid("four-stroke-engine",(k,[ratio,t,i,s,o,test,im=1<<i,om=1<<o])=>{
    const {box,beam,rod,path,hoop,arrow,mark}=k;
    k.view(14,12,[235,115,0],479);
    const a=rad(t),cam=t/ratio,j=k.final?Math.floor(cam/90)%4:0;
    const px=118+30*sin(a),py=192-30*cos(a),h=py-sqrt(82**2-(px-118)**2)-9;
    const inlet=k.final?!!(im&(1<<j)):t<180,outlet=k.final&&!!(om&(1<<j)),spark=k.final&&s===j&&cam%90===0;
    k.baseplate(235,230,448,146);
    for(const side of sides){
      box([118+79*side,133,0],13,188,33,"slate");
      rod([118+79*side,192,-20],[118+79*side,192,21],11,"steel");
    }
    rod([118,42,0],[118,146,0],70,"glass");
    for(const y of [42,147])hoop([118,y,0],70,3,"steel",[0,1,0]);
    rod([118,31,0],[118,42,0],73,"slate");
    rod([118,h,0],[118,h+15,0],65,"steel");
    for(const y of [h+4,h+11])hoop([118,y,0],65,2,"dark",[0,1,0]);
    rod([118,44,0],[118,h-1,0],63,spark?"laser":j===3?"smoke":"haze");
    for(const [q,on] of [inlet,outlet].entries()){
      const side=q?1:-1,x=118+43*side,y=43+11*on;
      rod([x,12+10*on,0],[x,y,0],4,"steel");
      rod([x,y,0],[x,y+4,0],13,on?"mint":"brass");
      rod([x,9+11*on,0],[x,14+11*on,0],10,"steel");
      k.coil([x,13+11*on,0],[x,34,0],7,3,1.2,"chrome");
      if(on){
        const y0=q?58:29,y1=q?29:58;
        arrow([x,y0,18],[x,y1,18],2,q?"sun":"ray");
      }
      path([[x,43,-5],[x,25,-5],[x+56*side,25,-5]],8,q?"copper":"blue");
      if(on)arrow([x-23,14,15],[x+23,14,15],1.9,q?"sun":"ray");
    }
    rod([118,10,0],[118,47,0],8,"ceramic");
    for(let i=0;i<4;i++)hoop([118,14+i*6,0],9,1.1,"steel",[0,1,0]);
    if(spark)path([[118,47,0],[114,52,0],[122,54,0],[115,64,0]],2.7,"sun");
    rod([118,192,-52],[118,192,59],7,"dark");
    rod([118,192,17],[px,py,17],9,"copper");
    beam([px,py,28],[118,h+9,28],10,11,"steel");
    rod([px,py,12],[px,py,39],7,"brass");hoop([118,192,-18],30,5,"brass");
    rod([118,h+9,27],[118,h+9,67],5,"brass");
    rod([px,py,38],[px,py,43],5,"chrome");
    path(sample(24,q=>[118+38*sin(q*PI),192-38*cos(q*PI),15]),1.3,"steel");
    rod([px,py,-18],[118,192,-18],4,"steel");
    box([348,122,-20],237,206,20,"slate");box([348,225,-20],241,10,89,"dark");
    if(!k.final){
      const r=16*ratio,f=Math.asin((r-16)/111);
      for(const [x,radius,angle] of [[270,16,a],[381,r,rad(cam)]]){
        // Quadrants stay on the housing while the two sprockets turn.
        const R=x===270?31:59;
        hoop([x,103,-5],R,1.5,"dark");
        for(let j=0;j<12;j++){
          const a=tau*j/12,d=j%3?3:8;
          rod([x+R*sin(a),103-R*cos(a),-3],[x+(R+d)*sin(a),103-(R+d)*cos(a),-3],j%3?.9:1.5,"chalk");
        }
        rod([x,103,-10],[x,103,8],radius,x===270?"steel":"brass");
        rod([x,103,8],[x,103,12],.78*radius,"dark");
        for(let j=0;j<radius;j++){
          const u=angle+tau*j/radius;
          box([x+radius*sin(u),103-radius*cos(u),2],3,6,14,j%4?"chrome":x===270?"ray":"hot",u);
        }
        rod([x,103,14],[x+radius*sin(angle),103-radius*cos(angle),14],2.6,"sun");
        rod([x,103,-10],[x,103,18],4,"brass");
      }
      for(const j of sides)rod([270-16*sin(f),103+j*16*cos(f),5],[381-r*sin(f),103+j*r*cos(f),5],3,"rubber");
      rod([266,193,6],[428,193,6],4,"chrome");
      for(const x of [266,347,428])box([x,179,0],5,9,4,"chalk");
      const x=266+81*(ratio-1);
      box([x,193,6],19,19,14,"brass");
      k.slide("カム軸のスプロケット",[x,193,13],"gear",[[266,193,13,266,193],[428,193,13,428,193]]);
      k.slide("手回しクランクピン",[px,py,39],"crank",sample(24,q=>{
        const x=118+30*sin(PI*q),y=192-30*cos(PI*q);
        return [x,y,39,x,y];
      }));
      mark("カム軸",[381,103,18]);
    }else{
      // A timing wheel carries the two quarter-turn cam profiles.
      // A separate pin rides the outer rim and fires at one angle only.
      const pos=(r,h,z)=>[345+r*sin(h*tau/4),106-r*cos(h*tau/4),z];
      disc(k,[345,106,-2],98,"dark",12);hoop([345,106,3],96,3,"chrome");
      for(let h=0;h<4;h++){
        rod(pos(49,h,7),pos(92,h,7),2.6,test===h?"laser":"chalk");
        for(const [n,mask]of [im,om].entries()){
          const enabled=!!(mask&(1<<h)),r=n?54:79;
          const mat=enabled?(n?"brass":"blue"):"slate",z=enabled?13:6;
          path(sample(12,f=>pos(r,h+.11+.78*f,z)),enabled?4.6:2,mat);
          if(enabled)for(const u of [.11,.89])rod(pos(r,h+u,5),pos(r,h+u,13),3.7,mat);
        }
        disc(k,pos(68,h+.5,8),6,"chrome",8);
        disc(k,pos(68,h+.5,13),2,"dark",4);
      }
      const plate=(x,y)=>[x,y,17];
      for(const n of [0,1]){
        const x=n?375:315,mat=n?"brass":"blue";
        box([x,106,10],38,22,13,mat);
        box([x,106,17],23,5,2,(n?outlet:inlet)?"glow":"dark");
        k.pad(n?"排気カムを描く":"吸気カムを描く",plate(x,106),n?"exhaustArc":"intakeArc",plateMap(261,21,429,191,plate));
      }
      arrow([345,106,22],pos(45,cam/90,22),2.2,"glow");
      disc(k,[345,106,22],5,"chrome",8);
      disc(k,pos(90,s,11),9,"red",10);
      disc(k,pos(90,s,18),4,spark?"sun":"brass",6);
      k.slide("点火ピンを回す",pos(90,s,18),"pin",sample(48,f=>{
        const p=pos(90,4*f,18);return [...p,p[0],p[1]];
      }));
      rod([291,210,5],[448,210,5],3,"chrome");
      for(let j=0;j<=8;j++)box([291+157*j/8,201,5],2,j%2?5:9,3,"chalk");
      const x=291+157*t/720;
      box([x,210,9],12,14,9,"mint");
      k.slide("カム角を確認",[x,210,14],"inspect",[[291,210,14,291,220],[448,210,14,448,220]]);
      mark("2 回転試す",[px,py,39],"run");
    }
  });

  solid("brownian-diffusion",(k,[dx,dy,pick,r,to=-1,stride=1,horizon=0,theta=0])=>{
    const {box,ball,rod,path,hoop,mark}=k;
    k.view(-13,15,[246,124,0],438);
    // The same 0.5 s samples as the enlarged, registered microscope view.
    const data=[
      [[0,0],[-.5,.4],[-.3,.9],[-1,1.1],[-1.9,1.4],[-.5,2.2],[.3,2.6],[.6,2.2],[0,2]],
      [[0,0],[-.9,.2],[-1.2,-.7],[-.5,-1.4],[-1,-2.2],[-1.9,-2.1],[-2.2,-1.1],[-1.8,-.6],[-1,-1]],
      [[0,0],[.4,-.4],[1.2,-.2],[1.7,-1.1],[.8,-1.7],[1.2,-2.4],[.5,-2.2],[.3,-1.3],[1,-1]],
      [[0,0],[.4,.6],[.3,1.2],[1.2,.8],[1.5,1.2],[2.2,.3],[2.8,.9],[2,1.2],[2,2]]
    ];
    box([113,205,0],131,20,151,"slate");
    rod([77,193,-28],[77,36,-28],13,"dark");
    box([104,42,-23],79,19,56,"steel");
    rod([135,30,-5],[135,90,-5],20,"ceramic");
    rod([135,6,-5],[135,30,-5],14,"dark");
    rod([135,87,-5],[135,108,-5],15,"brass",7);
    rod([77,77,-37],[77,77,7],18,"steel");
    rod([77,77,7],[77,77,17],14,"blue");
    box([125,133,-7],102,9,72,"dark");
    box([135,127,-5],78,4,31,"glass");
    for(const j of sides)box([135+33*j,123,-5],6,3,31,"brass");
    hoop([135,91,-5],13,1.65,"dark",[0,1,0]);
    ball([135,124,-5],8,"water",2.5,8);
    rod([135,165,-5],[135,194,-5],19,"steel");rod([135,161,-5],[135,166,-5],14,"sun");
    rod([135,161,-5],[135,139,-5],12,"haze",7);
    rod([135,123,-5],[135,107,-5],4,"haze",7);
    path([[135,127,4],[184,127,32],[219,167,57]],.75,"haze");
    const p=(u,v,h=0)=>k.final?[310+20*u,115-20*v,h]:[245+26*u,141-26*v,h];
    box([310,115,-7],215,209,12,"dark");
    box([310,115,1],204,197,5,"glass");
    if(k.final){
      for(let i=-4;i<=4;i++){
        rod(p(-5,i,4),p(5,i,4),.6,i?"slate":"steel");
        rod(p(i,-4.8,4),p(i,4.8,4),.6,i?"slate":"steel");
      }
    }else{
      for(let i=-1;i<=6;i++)rod(p(i,-2,4),p(i,4,4),.6,i?"slate":"steel");
      for(let i=-2;i<=4;i++)rod(p(-1,i,4),p(6,i,4),.6,i?"slate":"steel");
      data.push(Array.from({length:9},()=>[0,0]));
    }
    for(const x of [230,390])rod([x,218,-5],[x,226,-5],19,"steel");
    for(const [i,pts] of data.entries()){
      const c=["glow","ray","uv","sun","laser"][i],sel=i===pick;
      const q=pts.map(([x,y],j)=>k.final?p(x,y,7):p(x+3*j/8,y+j/8,7)),end=q.at(-1);
      const kept=k.final?q.filter((_,j)=>j%stride===0):q;
      if(k.final&&stride>1)path(q,.65,"slate");
      path(kept,sel?1.7:1.1,c);
      for(const h of kept.slice(1,-1))disc(k,h,1.9,c);
      disc(k,end,5.2,c);
      if(k.final){
        if(sel)hoop(end,9,1.4,"chrome");
        if(i===to)rod(p(0,0,8),end,1.6,"chalk");
        const [a,b]=pts.at(-1);
        const tag=p(a+(i<2?-27:27)/22,b+(i===0||i===3?14:-19)/22,8);
        rod(end,tag,.8,c);
        disc(k,tag,10,"dark");hoop(tag,9.6,i===to?1.75:1,i===to?"chalk":c);
        const glyphs=[
          [[-4,5],[0,-5],[4,5],[3,2],[-3,2]],
          [[-4,5],[-4,-5],[1,-5],[4,-3],[1,0],[-4,0],[1,0],[4,3],[1,5],[-4,5]],
          [[4,-4],[0,-5],[-4,-3],[-4,3],[0,5],[4,4]],
          [[-4,5],[-4,-5],[0,-5],[4,-2],[4,2],[0,5],[-4,5]]
        ];
        path(glyphs[i].map(([x,y])=>[tag[0]+x,tag[1]+y,10]),1.1,c);
        k.pad("粒子 "+"ABCD"[i],end,"bead"+i,plateMap(70,45,222,175,(x,y)=>p((x-135)/22,(119-y)/22,7)));
      }
    }
    hoop(p(0,0,8),5,1.2,"chalk");
    if(k.final){
      if(horizon){
        hoop(p(0,0,11),20*r,1.3,"chalk");
        const end=p(r*cos(theta),r*sin(theta),14);
        rod(p(0,0,14),end,1.4,"sun");disc(k,end,4.6,"hot",4);
      }
      for(const t of [9,16]){
        const x=t===9?220:400;
        const y=115-20*82/22;
        box([x,y,11],29,30,12,horizon===t?"brass":"slate");
        const digit=(u,code)=>{
          const seg=[[-4,-9,4,-9],[4,-9,4,0],[4,0,4,9],[-4,9,4,9],[-4,9,-4,0],[-4,0,-4,-9],[-4,0,4,0]];
          for(const i of code){
            const [a,b,c,d]=seg[i];
            rod([u+a,y+b,18],[u+c,y+d,18],1.1,"chalk");
          }
        };
        if(t===9)digit(x,"012356");
        else {digit(x-11,"12");digit(x+4,"023456");}
        k.pad(t===9?"9秒の円":"16秒の円",[x,y,20],"clip"+t,
          plateMap(20,16,250,222,(x,y)=>p((x-135)/22,(119-y)/22,20)));
      }
      hoop([77,77,19],16,1.8,"chrome");
      const fine=stride===1;
      rod([77,77,20],[fine?70:85,66,20],2,"sun");
      for(let i=0;i<8;i++){
        const a=tau*i/8;
        disc(k,[77+16*cos(a),77+16*sin(a),20],1.8,i%stride?"slate":"ray");
      }
      box([438,121,0],32,190,15,"dark");
      rod([438,41,9],[438,201,9],3,"steel");
      for(let j=0;j<9;j++)box([449,41+20*j,10],j%2?5:10,2,2,"chrome");
      if(horizon)box([438,221-40*r,11],25,12,14,"brass");
      mark("サンプリング時計",[77,77,22],"sample");
    }else{
      k.arrow(p(0,0,9),p(dx,dy,9),1.6,"chalk");
      // An inset gives the corrected track as well as its maximum excursion.
      rod([157,165,37],[157,165,59],31,"slate");
      rod([157,165,59],[157,165,61],28,"dark");
      hoop([157,165,61],29,1.5,"chrome");
      rod([132,165,62],[182,165,62],.65,"steel");
      rod([157,140,62],[157,190,62],.65,"steel");
      if(pick>=0){
        const c=["glow","ray","uv","sun","laser"][pick];
        const corrected=data[pick].map(([x,y],j)=>[157+10*(x+(3-dx)*j/8),165-10*(y+(1-dy)*j/8),64]);
        const maxR=max(...corrected.map(([x,y])=>Math.hypot(x-157,y-165)));
        if(maxR>1e-7){
          path(corrected,1.2,c);
          // Every trial brings the last point back to the origin.
          for(const pt of corrected.slice(1))disc(k,pt,1.9,c);
          hoop([157,165,63],maxR,1.05,"steel");
        }else disc(k,corrected[0],3.4,c);
      }
      mark("ずれの補正後",[157,165,61]);
      k.pad("ずれのベクトル",p(dx,dy,11),"stage",plateMap(21,25,238,211,(x,y)=>p((x-52)/31,(149-y)/31,11)));
      mark("スライドガラス",[135,127,0]);
    }
  });

  solid("wave-types",(k,s)=>{
    const {ball,beam,rod,path,arrow,mark}=k;
    k.view(-24,19,[238,136,1],463);
    k.baseplate(238,204,454,172);
    for(const j of sides){
      const x=j<0?25:450;
      rod([x,54,-42],[x,204,-42],6,"steel");
      rod([x,131,40],[x,204,40],6,"steel");
      beam([x,54,-42],[x,131,40],7,7,"slate");
    }
    const old=[1,0,-1,0];
    for(const [i,values] of [old,s.slice(0,4)].entries()){
      const y=i?136:68,z=i?40:-42;
      // Two snapshots of one transverse string share the same guide
      // columns. Short reference dashes mark zero displacement in each.
      const points=values.map((v,j)=>[107+86*j,y-32*v,z]);
      for(let n=0;n<20;n++)rod([26+21*n,y,z-3],[39+21*n,y,z-3],1.15,"steel");
      if(i&&!k.final){
        path([[25,y,z],...points.slice(0,2)],2.4,"mint");
        path([...points.slice(1),[450,y,z]],1,"steel");
      }else path([[25,y,z],...points,[450,y,z]],2.4,i?"mint":"blue");
      points.forEach(([x,h],j)=>{
        rod([x,y-41,z],[x,202,z],1.45,"steel");
        for(let t=-2;t<=2;t++)rod([x-4,y+16*t,z],[x+4,y+16*t,z],.85,"chrome");
        rod([x,196,z],[x,204,z],8,"dark");
        ball([x,h,z],7,i?(!k.final&&j>=2?"steel":j<s[4]?"sun":s[4]===-1-j?"laser":"glow"):"ray");
        if(i&&!k.final&&j<2){
          const start=y-32*old[j];
          k.hoop([x,start,z],8,1,"chrome");
          if(abs(h-start)>3)arrow([x-13,start,z],[x-13,h,z],1.5,"sun");
          if(j)k.slide("2 番目の結び目",[x,h,z],"bead1",[[x,y-32,z,x,121],[x,y+32,z,x,205]]);
          else mark("1 番目の結び目",[x,h,z]);
        }
      });
    }
    const dir=k.prior[0]?.[5]===-1?-1:1;
    const travel=k.final?dir/2:s[5]??(s[0]===0&&s[1]===1?1:0),tip=107+86*travel;
    if(travel)arrow([107,14,-44],[tip,14,-44],2.6,"sun");
    rod([tip,15,-32],[tip,36,-32],1.2,"brass");
    k.hoop([tip,36,-32],7,1.7,"brass");
    if(k.won){
      const xs=dir===1?[64,150,236,322,408,450]:[25,64,150,236,322,408];
      const ys=dir===1?[0,...old,0]:[.5,...old,0];
      path(xs.map((x,j)=>[x,136-32*ys[j],42]),1.65,"sun");
    }
    mark("元の波の山",[107,36,-42]);
    if(!k.final){
      // A geared slide moves the sight, leaving the first bead free to
      // descend on the same vertical post for either direction of travel.
      const x=360+86*travel;
      rod([25,14,-54],[450,14,-54],2.6,"chrome");
      for(const xx of [25,450])rod([xx,14,-54],[xx,54,-42],3.4,"slate");
      for(let i=0;i<=8;i++)rod([274+i*21.5,14,-53],[274+i*21.5,14-(i%4?5:10),-53],1.2,i%4?"steel":"brass");
      k.box([tip,14,-54],14,10,12,"brass");
      rod([tip,14,-54],[tip,14,-32],1.6,"steel");
      k.box([x,14,-54],16,15,16,"blue");
      rod([x,14,-49],[x,14,-29],6,"brass");
      k.slide("波の頂点を動かす",[x,14,-28],"shutter",[[274,14,-28,274,20],[446,14,-28,446,20]]);
    }
    if(k.final)k.pad("次の波形の起点",[25,136,40],"draw",plateMap(21,92,451,232,(x,y)=>[25+(x-21)*425/430,136+(y-163)*32/42,40]));
  });

  solid("superposition",(k,[t,a,f,c])=>{
    const {box,ball,rod,path,arrow,mark}=k;
    k.view(22,18,[234,121,0],451);
    k.baseplate(233,209,449,174);
    if(k.final)t=k.prior[0][0];
    const left=95+40*t,right=375-40*t,tail=c??(-.6*a);
    const gold=q=>a*max(0,1-abs(q-right)/24)+tail*max(0,1-abs(q-right-37)/20);
    const impulse=(q,p)=>max(0,1-abs(q-p)/24)-.6*max(0,1-abs(q-p-37)/20);
    const sum=q=>2*impulse(q,left)+gold(q);
    for(const [x,v] of [[52,2],[448,a]]){
      box([x,160,0],39,94,50,"slate");
      rod([x,68,0],[x,159,0],4,"chrome");
      box([x,114-12*v,0],32,14,27,x===52?"blue":"brass");
      rod([x,115,-16],[x,115,16],10,"steel");
    }
    // Piecewise linear pulses need the exact breakpoints. A uniform
    // mesh misses odd-pixel crests and the seven-unit overlap.
    const edges=x=>[-24,0,17,24,37,57].map(d=>x+d);
    const knots=[52,...edges(left),...edges(right),448].sort((a,b)=>a-b);
    if(!k.final||f)path(knots.map(q=>[q,115-12*sum(q),0]),2.45,"glow");
    for(const s of sides)rod([52,115,s*31],[448,115,s*31],.75,"slate");
    for(const [x,c,sign] of [[left,"ray",1],[right,"sun",-1]]){
      if(!f&&!k.final)arrow([x-21*sign,52,-31*sign],[x+21*sign,52,-31*sign],2.1,c);
      const A=sign===1?2:a;
      path(edges(x).map(p=>[p,115-12*(sign===1?A*impulse(p,x):gold(p)),-31*sign]),1.8,c);
    }
    k.stand(237,27,-57,208);
    rod([237,28,-57],[237,28,1],4,"chrome");
    box([237,26,0],63,33,40,"slate");rod([237,43,0],[237,58,0],13,"dark");rod([237,58,0],[237,60,0],10,"water");
    ball([259,27,21],4,f?"laser":"steel");
    k.hoop([237,51,0],13,1.8,"steel",[0,1,0]);
    if(f)rod([237,60,0],[237,113,0],9,"haze",42);
    for(const x of [112,362])rod([x,202,38],[x,208,38],8,"steel");
    box([237,193,47],284,28,42,"dark");
    for(let j=0;j<=12;j++)box([117+20*j,186,69],2,j%2?5:10,3,"ceramic");
    box([117+40*t,197,70],9,13,9,"mint");
    if(k.final){
      for(const [i,p] of [right,right+37].entries()){
        const value=i?tail:a;
        rod([p,75,31],[p,155,31],1.5,"steel");ball([p,115-12*value,31],5,"brass");
        for(let j=-3;j<=3;j++)box([p,115+j*(i?7.2:12),30],j?6:12,1.2,2,"chalk");
        k.slide(i?"サイドローブを調整":"主峰を調整",[p,115-12*value,31],i?"tail":"crest",
          [1,-1].map(d=>[p,115-12*d*(i?1.8:3),31,p,80-18*d*(i?1.8:3)]));
      }
      mark("同期カメラ",[237,31,20],"expose");
      return;
    }
    k.slide("第 2 パルスの発生器",[448,114-12*a,13],"source",[3,-3].map(d=>[448,114-12*d,13,26,96-16*d]));
    k.slide("撮影タイマー",[117+40*t,197,75],"clock",[[117,197,75,85,212],[357,197,75,385,212]]);
    mark("同期カメラ",[237,31,20],"snap");
  });

  solid("standing-wave",(k,[m,a,b,a3,a4,b3,b4])=>{
    const {box,ball,rod,path,mark,slide}=k;
    // Both heads must remain reachable when the meter is in front of them.
    // Set its shelf below the lower rail with room for the sight line.
    const shelf=227;
    k.view(-10,9,[240,136,1],466);
    k.baseplate(240,shelf+22,449,147);
    // The two optical heads run on opposite rails and can scan the same
    // location without colliding or determining the string's boundary.
    for(const x of [35,445]){
      box([x,137,-4],26,221,47,"slate");
      box([x,137,20],18,207,4,"dark");
      rod([x,102,-22],[x,102,23],11,"chrome");
      const end=x===35?48:432;
      rod([x,102,0],[end,102,0],5,"brass");
      for(const y of [29,175])rod([x,y,17],[x,y,25],8,"steel");
    }
    const lift=j=>Math.sin(m*PI*j/24);
    for(let n=0;n<m;n++)for(const sign of sides){
      path(sample(36,t=>{
        const u=(n+t)/m;
        return [48+384*u,102-44*sign*lift(24*u),0];
      }),sign===1?2.1:1.25,sign===1?"glow":"haze");
    }
    rod([48,102,0],[432,102,0],.7,"smoke");
    for(const [i,j] of [a,b].entries()){
      const x=48+16*j,y=i?175:29,d=i?-1:1,beam=i?"sun":"ray",shade=i?"brass":"blue";
      box([240,y-2*d,-5],390,20,14,"dark");
      rod([36,y,10],[444,y,10],3.6,"chrome");
      for(let t=0;t<=24;t++)box([48+16*t,y-7*d,3],1.8,t%2?4:t%6?6:9,1.2,"chalk");
      box([x,y,5],24,22,29,"slate");
      box([x,y,21],21,15,4,shade);
      rod([x,y+8*d,0],[x,y+18*d,0],7,"dark",4);
      rod([x,y+18*d,0],[x,y+20*d,0],4,beam);
      const span=abs(lift(j))<1e-7?0:44*lift(j),h=102-span;
      rod([x,y+20*d,0],[x,h,0],1.15,beam);ball([x,h,0],3,beam);
      // Brackets indicate the full excursion, even at a point whose
      // instantaneous displacement happens to coincide with the string.
      for(const sign of span?sides:[1])rod([x-6,102+span*sign,d*3],[x+6,102+span*sign,d*3],1.35,beam);
      const other=[a3,a4,b3,b4][2*i+4-m];
      if(k.final&&other>=0){
        // Hollow stops remember where the other frequency peaked.
        for(const sign of other?sides:[1])k.hoop([x-9*d,102+44*other*sign,8],3.7,1.2,beam);
      }
      // A folded service loop supplies each sensor from the near post.
      const q=i?442:38;
      path([[q,y,-15],[q,y-7*d,-27],[x,y-7*d,-27],[x,y,-8]],1.7,shade);
      slide(i?"プローブ B":"プローブ A",[x,y,23],i?"probeB":"probeA",
        [64,416].map(p=>[p,y,23,p,i?145:22]));
    }
    // Two detents select the third and fourth harmonics. A bank of live
    // meters becomes a two-frequency memory during the second measurement.
    box([89,shelf,43],84,43,39,"slate");
    rod([75,shelf,62],[75,shelf,67],15,"brass");
    rod([75,shelf,67],[75,shelf,72],12,"dark");
    rod([75,shelf,73],[75+(m===3?-7:7),shelf-7,73],2,"chalk");
    for(const i of [0,1])ball([108,shelf-8+16*i,64],4,i===m-3?"glow":"steel");
    mark("振動数",[75,shelf,72],"tone");
    box([276,shelf,43],250,43,39,"slate");
    box([256,shelf,63],185,36,3,"rubber");
    for(const [i,row] of [[a3,a4],[b3,b4]].entries())for(let z=0;z<2;z++){
      const x=172+z*89,y=shelf-8+15*i;
      const v=k.final?row[z]:z===m-3?abs(lift(i?b:a)):-1;
      const color=i?"sun":"ray";
      box([x+40,y,65],64,6,1,"slate");
      ball([x,y,66],3,v<0?"dark":color);
      if(v>1e-7)box([x+8+32*v,y,66],64*v,6,1.4,color);
      if(k.final)box([x+8+64*.6,y,68],1.5,10,1,"chalk");
    }
    rod([374,shelf,62],[374,shelf,67],15,"dark");
    rod([374,shelf,67],[374,shelf,72],11,k.tools.get("capture")?.apply?"mint":"steel");
    if(k.final)mark("測定ボタン",[374,shelf,72],"capture");
  });

  solid("doppler",(k,[x,...p])=>{
    const {box,ball,rod,path,hoop,mark}=k;
    k.view(19,17,[230,121,0],450);
    box([231,209,0],428,16,108,"slate");
    for(const z of [-19,19])rod([25,198,z],[428,198,z],3,"chrome");
    const live=k.final&&p[0]!==-2;
    if(k.final&&p[0]<0)p=p.slice(1);
    const point=v=>(live?131:185)+.45*v,u=point(x);
    if(live){
      const loc=(x,y)=>[286+x-298,y-2,73],at=(d,t)=>loc(298+2*d,198-80*t);
      box([365,116,62],180,185,15,"slate");
      box([365,116,70],170,170,4,"dark");
      for(let i=0;i<=8;i++)rod(at(10*i,0),at(10*i,2),.75,"steel");
      for(let i=0;i<=2;i++)rod(at(0,i),at(80,i),1.1,"chalk");
      for(const [j,v]of p.entries()){
        const t=at(v,j);
        ball(t,5,j?j===1?"glow":"sun":"ray");
        if(j)rod(at(p[j-1],j-1),t,2,j===1?"glow":"sun");
      }
      k.pad("音源車の位置と時間のグラフ",at(x,p.length-1),"drive",plateMap(282,16,475,221,loc));
      if(p.length>1)mark("最初の発音位置",at(0,0),"rewind");
    }
    // Match the measuring view's dotted 100 m reference. Only the solid
    // expanding fronts correspond to previously recorded sound pulses.
    if(p.length===1)for(let j=0;j<30;j++){
      const a=tau*j/30;
      ball([point(0)+45*cos(a),113+45*sin(a),0],1.9,"ray");
    }
    if(p.length===1&&!live)mark("半径 100 m の基準円",[point(0)-45,113,0]);
    box([227.75,201,38],389,7,27,"ceramic");
    for(let i=live?-22:-32;i<=(live?28:51);i++)box([point(10*i),197,46],i%5?1:1.7,1,i%5?7:12,"slate");
    box([u,179,0],48,18,44,"hot");
    for(const j of sides)for(const z of [-19,19])wheel(k,u+16*j,189,z,8);
    rod([u,175,0],[u,116,0],4,"steel");
    rod([u-23,113,0],[u-4,113,0],12,"dark");
    rod([u-5,113,0],[u+18,113,0],9,"brass",24);
    rod([u+18,113,0],[u+19,113,0],21,"dark");
    hoop([u+18,113,0],23,2,"chrome",[1,0,0]);
    ball([u+19,113,0],6,"hot");
    for(const [j,v] of p.entries()){
      const r=45*(p.length-1-j),h=point(v);
      if(r){
        hoop([h,113,0],r,1.9,j?"glow":"ray");
        for(const side of sides)path(sample(48,t=>[h+r*cos(tau*t),113+.34*r*sin(tau*t),side*sqrt(1-.34**2)*r*sin(tau*t)]),1.15,"haze");
        ball([h+r,113,0],4,"sun");
      }
      // Different emission times can have the same x. Separate their
      // witness tabs across the rail rather than overwriting a time stamp.
      box([h,196,30+9*j],5,5,8,["blue","mint","brass"][j]);
      if(live){
        const rear=h-r;
        rod([rear,113,5],[rear,74,5],1.1,"steel");
        ball([rear,74,5],3,"chalk");
        if(j)rod([rear,74,5],[point(p[j-1])-r-45,74,5],2.7,"ray");
      }
      // Compare neighbouring right-going wavefronts along the same
      // measuring line. The free cart cannot move an old wave centre.
      const front=h+r;
      if(p.length>1){
        rod([front,113,5],[front,154,5],1.1,"steel");
        ball([front,154,5],3,"chalk");
        if(j){
          const prev=point(p[j-1])+r+45;
          rod([front,154,5],[prev,154,5],2.7,live?"sun":j===1?"ray":"sun");
        }
      }
    }
    if(live){
      k.stand(264,104,0,198);
      rod([253,113,0],[271,113,0],11,"dark");ball([253,113,0],11,"steel");
      mark("受信用マイク",[253,113,0]);
      return;
    }
    k.stand(390,105,0,198);
    rod([378,113,0],[404,113,0],12,"dark");ball([378,113,0],12,"steel",11,11);
    for(let j=0;j<3;j++)hoop([380+5*j,113,0],12,1,"slate",[1,0,0]);
    k.slide("移動する音源台車",[u,176,0],"source",[[-10,210],[170,444]].map(([d,x])=>[point(d),176,0,x,214]));
    mark("音源スピーカー",[u+16,113,0],"pulse");
    mark("受信用マイク",[378,113,0]);
    if(p.length>1||x!==0)mark("最初の発音位置",[point(0),197,38],"rewind");
  });

  solid("beats",(k,[a,b,logged,f,mode=logged?-1:0,low=435,high=441,axis,jaw])=>{
    const live=k.final&&mode>=0;
    const {box,rod,path,mark}=k;
    if(!k.final&&axis!=null){
      // Both sources refer to the same sampling point. The indicator
      // swings around it without changing either propagation distance.
      k.view(-9,12,[236,119,0],458);
      k.baseplate(235,218,456,140);
      const cx=132,cy=120,dir=(a,r,z)=>[cx-r*cos(rad(a)),cy-r*sin(rad(a)),z];
      box([130,125,-22],18,185,14,"slate");
      box([23,179,-25],14,81,15,"slate");
      box([23,120,-5],32,48,44,"wood");
      box([132,23,-5],48,32,44,"wood");
      // Matched resonant emitters. Their orthogonal axes meet at the mic.
      for(const [side,x,y,mat] of [[0,23,97,"sun"],[1,109,23,"ray"]]){
        const p=(r,t,z=0)=>side?[x-t,y+r,z]:[x+r,y-t,z];
        rod(p(0,0),p(0,12),5.5,"brass");
        path([p(-10,57),p(-10,22),...sample(12,t=>p(-10*cos(t*PI),22-10*sin(t*PI))),p(10,57)],3.2,"chrome");
        if(!side)rod(p(10,31),p(10,42),6,"brass");
        const axis=side?[0,1,0]:[1,0,0];
        const along=t=>side?[132,t,0]:[t,120,0];
        rod(along(38),along(46),12,"steel",18);
        k.hoop(along(46),17,2.2,mat,axis);
        rod(along(46),along(47),14,"dark");
        k.arrow(along(51),along(91),1.85,mat);
      }
      // The pickup axis is visibly distinct from the short transverse ribbon.
      path(sample(72,t=>dir(180*t-90,72,10)),1.5,"steel");
      const stops=[];
      for(let i=-90;i<=90;i+=5){
        const at=dir(i,72,25);
        rod(dir(i,72,11),dir(i,i%15?68:63,11),i%15?.68:1.25,i%15?"steel":"chalk");
        stops.push([...at,Math.round(at[0]),Math.round(at[1])]);
      }
      rod([cx,cy,-22],[cx,cy,12],12,"slate");
      disc(k,[cx,cy,13],17,"steel",6);
      disc(k,[cx,cy,18],14,"rubber",5);
      rod(dir(axis,17,20),dir(axis,72,20),4.5,"brass");
      rod(dir(axis,-13,23),dir(axis,71,23),1.7,"glow");
      rod(dir(axis+90,-13,24),dir(axis+90,13,24),2.1,"chrome");
      for(const t of [-1,1])k.ball(dir(axis+90,t*13,24),3,"brass");
      disc(k,dir(axis,72,19),9,"steel",10);disc(k,dir(axis,72,25),5,"glow",3);
      k.slide("双指向性マイク",dir(axis,72,25),"pickup",stops);
      // Bipolar response bars. Crossing the horizontal exchanges the
      // second signal's sign, shifting the envelope by half a beat.
      // Leave the entire lower sweep clear, including the -90° grip.
      box([51,205,14],86,24,15,"slate");
      for(const [i,v,c]of [[0,cos(rad(axis)),"sun"],[1,sin(rad(axis)),"ray"]]){
        const y=200+i*10;
        box([51,y,22],78,7,3,"rubber");
        if(abs(v)>1e-9)rod([51,y,25],[51+37*v,y,25],2.35,c);
        box([51,y,28],2,9,2,"chalk");
      }
      const X=j=>205+15*j,Y=h=>114-5.7*h;
      const amp=t=>sqrt(max(0,(1+sin(2*rad(axis))*cos(8*PI*(t-.125)))/2));
      const peak=(cos(rad(axis))+abs(sin(rad(axis))))/sqrt(2);
      const at=10*amp(b/16),gripped=abs(abs(jaw)-at)<=1+1e-8;
      const q=gripped?(jaw<0?-at:at):jaw;
      box([325,121,-3],271,192,67,"slate");
      box([325,114,32],253,155,5,"rubber");
      for(let j=0;j<=16;j++)rod([X(j),43,35],[X(j),185,35],j%4?.58:1,j%4?"dark":"slate");
      for(let j=0;j<=8;j++)box([X(2*j),195,32],1.8,j%2?4:9,2,"chalk");
      rod([205,114,35],[445,114,35],1,"steel");
      for(const sign of sides)path(sample(160,t=>[X(16*t),Y(sign*10*amp(t)),37]),1.85,"glow");
      const h=X(b),z=42,y=Y(q),c=gripped?"sun":"ray";
      if(axis&&abs(axis)<90){
        const first=X(a);
        rod([first,43,z],[first,185,z],1.35,"brass");
        for(const sign of sides)disc(k,[first,Y(sign*10*peak),44],3.6,"sun");
        rod([first,38,38],[h,38,38],1.5,"brass");
        for(const x of [first,(first+h)/2,h])box([x,38,39],2.5,11,3,"sun");
      }
      // The two tips move symmetrically. Either edge of the envelope
      // gives the same amplitude. Keep the lead screw off the scope face.
      rod([h,43,z],[h,185,z],1.25,"chrome");
      for(const t of [y,228-y])box([h,t,45],15,4,6,c);
      disc(k,[h,y,48],6.8,"brass",5);disc(k,[h,y,51],4,"blue");
      k.pad("振幅と時間の測定器",[h,y,52],"span",[[3,12],[16,12],[16,-12],[3,-12]].map(([i,j])=>[X(i),Y(j),52,198+16*i,110-6*j]));
      box([395,205,34],68,13,7,"dark");
      for(let i=0;i<4;i++)disc(k,[373+i*15,205,39],3,k.met?"glow":"steel",2);
      k.atlas?.(["調整おもり",[33,61,6]],["前の山",[X(a),Y(10*peak),45]],1,["周期計",[395,205,38]]);
      return;
    }
    k.view(-10,13,[244,119,0],431);
    k.baseplate(241,218,435,151);
    for(const [i,x] of [81,174].entries()){
      box([x,188,0],81,58,104,"wood");
      // Open sound boxes, stem sockets and a calibrated sliding mass.
      box([x,188,53],62,41,2,"rubber");
      box([x,207,57],64,3,9,"copper");
      rod([x,159,0],[x,151,0],13,"brass",10);
      rod([x,125,0],[x,159,0],6,"steel");
      path([[x-17,29,0],[x-17,111,0],...sample(20,t=>[x-17*cos(PI*t),111+17*sin(PI*t),0]),[x+17,29,0]],5,"chrome");
      if(!i&&live){
        const y=h=>35+3.6*(h-430);
        const y0=y((low+high)/2);
        rod([x+17,y0-5,0],[x+17,y0+5,0],9,"brass");
        rod([x+15,y0,10],[x+40,y0,10],1.6,"glow");
        for(let t=430;t<=450;t++)rod([x+25,y(t),7],[x+(t%5?29:36),y(t),7],.8,"chalk");
        for(const [i,h]of [low,high].entries()){
          const u=i?137:38,v=i?139:34,c=i?"blue":"brass";
          rod([u,159,-4],[u,35,-4],2.4,"steel");
          box([u,151,-4],14,13,15,"slate");
          box([u,y(h),3],12,9,19,c);
          rod([u,y(h),13],[x+17,y(h),13],1.25,i?"ray":"sun");
          disc(k,[u,y(h),15],4.4,c);
          k.slide(i?"音叉のストッパー B":"音叉のストッパー A",[u,y(h),15],"stop"+i,[[u,35,15,v,42],[u,107,15,v,192]]);
        }
      }else if(!i){
        const y=40+10*(f-436);
        for(let d=0;d<=5;d++)rod([x+19,40+10*d,0],[x+(d%5?26:32),40+10*d,0],1.25,"chalk");
        rod([x+17,y-8,0],[x+17,y+8,0],10,"brass");
        rod([x+17,y,6],[x+17,y,15],5,"dark");
        rod([x+17,y,14],[x+17,y,18],5.5,"chrome");
        rod([x+17,y,18],[x+32,y,18],2,"sun");
        k.slide("調整おもり",[x+17,y,12],"tune",[[98,40,12,83,207],[98,90,12,383,207]]);
      }
    }
    box([334,144,-4],214,145,87,"slate");
    box([334,137,41],202,112,5,"rubber");
    if(live){
      const base=32/(b-a);
      for(let n=0;n<=8;n++)rod([244+22.5*n,84,44],[244+22.5*n,187,44],.8,"slate");
      for(const [i,h] of [low,(low+high)/2,high].entries()){
        const y=101+34*i;
        for(const sign of sides){
          const trace=d=>sample(144,t=>[244+180*t,y+12*sign*abs(cos(PI*d*(t-a/16))),46]);
          if(i!==1)path(trace(base),.75,"steel");
          path(trace(440-h),1.45,["sun","glow","ray"][i]);
        }
      }
      return;
    }
    // One screen is exactly a second. The carrier is the same slowed
    // illustration as the drawing. The two envelopes keep the true
    // beat period, including the no-beat case at 440 Hz.
    const at=s=>244+180*s,mod=t=>cos(PI*(440-f)*(t-.125));
    for(let i=0;i<=16;i++){
      const x=at(i/16);
      if(i%2===0)rod([x,88,44],[x,180,44],.75,"dark");
      box([x,182,45],1.7,i%4?4:9,2,"steel");
    }
    rod([244,135,44],[424,135,44],.85,"slate");
    path(sample(276,t=>[at(t),135+39*sin(46*PI*t)*mod(t),45]),.95,"blue");
    // Seventy-two segments include every minimum and maximum in
    // the available 0–4 Hz range, including thirds of a second.
    for(const j of sides)path(sample(72,t=>[at(t),135+39*j*abs(mod(t)),46]),1.45,"glow");
    rod([244,190,45],[424,190,45],2.8,"steel");
    rod([at(a/16),87,48],[at(b/16),87,48],1.6,logged?"glow":"sun");
    for(const [i,t] of [a,b].entries()){
      const x=244+180*t/16;
      rod([x,86,48],[x,190,48],1.35,i?"ray":"sun");
      box([x,190,50],10,13,10,i?"blue":"brass");
      disc(k,[x,135-39*abs(mod(t/16)),49],3.75,i?"ray":"sun");
      k.slide(i?"後の山":"前の山",[x,190,51],i?"b":"a",(i?[5,16]:[0,3]).map(d=>[244+180*d/16,190,51,30+25*d,142]));
    }
    // Put the recorder above the display, away from both time cursors.
    box([404,70,16],52,10,40,"dark");
    rod([404,66,16],[404,58,16],13,logged?"glow":"hot");
    mark("周期計",[404,58,16],"log");
  });

  solid("resonance-tube",(k,[closed,n,bits,slot,struck,slotB=4,mode=0,polarity=0])=>{
    const live=k.final&&mode>=0;
    const {box,ball,rod,path,hoop,mark}=k;
    if(!k.final||mode===2){
      const live=k.final,ok=n%2===closed,show=ok&&struck;
      const X=j=>55+27.5*j,Y=p=>107-20*p,p=(m,j)=>sin(m*PI*j/24);
      k.view(-8,11,[235,117,14],460);
      k.baseplate(237,235,458,149);
      // A closed end suppresses particle displacement and leaves a
      // pressure antinode. The recording strip follows the tube axis.
      for(const a of [88,350]){
        box([a,179,-22],21,111,26,"slate");
        hoop([a,86,0],46.5,3.6,"chrome",[1,0,0]);
      }
      k.lathe([55,86,0],[[45,0],[45,330]],"glass",[1,0,0]);
      for(const a of [55,385])hoop([a,86,0],45,2.5,"steel",[1,0,0]);
      if(closed)rod([385,86,0],[397,86,0],47,"brass");
      else rod([410,38,-19],[423,38,-19],34,"brass");
      const y=closed?86:38;
      rod([420,25,-49],[420,235,-49],4.2,"steel");
      rod([420,y,-49],closed?[395,y,0]:[420,y,-19],4,"chrome");
      for(const d of sides)rod([29,111-65/sqrt(n),d*11],[29,111,d*11],3.7,"chrome");
      rod([29,111,-11],[29,111,11],5,"steel");rod([29,111,0],[29,235,0],5,"slate");
      box([220,106,46],329,47,4,"dark");
      rod([55,107,49],[385,107,49],1.2,"slate");
      if(ok)for(let i=0;i<=12;i++){
        const a=X(i),d=18*cos(PI*n*i/24);
        if(abs(d)>1e-8)k.arrow([a-d/2,63,46],[a+d/2,63,46],1.4,"glow");
        else hoop([a,63,46],3.1,1.3,"glow");
      }
      if(show)path(sample(96,t=>[X(12*t),Y(p(n,12*t)),51]),1.75,"sun");
      const trace=(j,y,mat)=>{
        const a=X(j),h=show?Y(p(n,j)):Y(0);
        rod([a,y,54],[a,h,54],1.35,mat);
        disc(k,[a,h,56],5,"steel",3);
        disc(k,[a,h,58],3,show?mat:"dark",2);
      };
      if(!live){
        const x=X(slot);
        box([220,193,38],349,19,31,"dark");
        box([220,201,54],349,2,3,"steel");
        rod([55,184,43],[385,184,43],4,"chrome");
        for(let j=0;j<=12;j++)box([X(j),193,55],2,j%3?5:12,3,"chalk");
        trace(slot,163,"ray");
        box([x,184,43],23,18,23,"blue");
        rod([x,184,44],[x,162,44],3,"brass");
        box([x,161,47],35,21,14,"rubber");
        if(struck){
          const pressure=ok?abs(p(n,slot)):0;
          if(pressure>1e-12)box([x-14+14*pressure,161,55],28*pressure,8,2,"sun");
          ball([x-14,161,56],2.8,"sun");
        }
        k.slide("音圧プローブ",[x,184,54],"sensor",[[55,184,54,40,184],[385,184,54,400,184]]);
        mark("可動のふた",closed?[396,86,0]:[421,38,-19],"cap");
        mark("試験用音叉",[29,78,9],"strike");
        return;
      }
      // Each paired socket takes its local pressure and one reference.
      // The two buses reference opposite ends of the same organ pipe.
      const bus=slot===2?18:149;
      for(const [a,y]of [[2,18],[10,149]]){
        box([220,y,31],343,22,37,"slate");
        box([220,y,50],334,15,3,"rubber");
        rod([64,y,52],[376,y,52],1.5,a===slot?"ray":"steel");
        for(let j=1;j<=11;j++)if(j!==a){
          disc(k,[X(j),y,53],6.8,"brass",3);
          for(const d of sides)disc(k,[X(j)+2.9*d,y,55],2.1,"dark",2);
        }
        disc(k,[X(a),y,56],10,"steel",9);
        disc(k,[X(a),y,61],7.6,a===slot?"ray":"blue",3);
        for(const x of [X(1),X(11)])rod([x,y,27],[x,y+(a===2?31:-24),17],3,"chrome");
      }
      trace(slot,bus,"ray");trace(slotB,bus,"sun");
      const bx=X(slotB);
      for(const d of sides)rod([bx+3*d,bus,52],[bx+3*d,bus,61],2.5,"chrome");
      box([bx,bus,65],21,21,12,"brass");
      box([bx,bus,72],16,16,3,"dark");disc(k,[bx,bus,74],5.6,"sun",2);
      k.pad("B プラグ",[bx,bus,75],"socket",
        [[1,18],[11,18],[11,149],[1,149]].map(([i,y])=>[X(i),y,75,40+30*i,y===18?20:151]));
      // The two traces stay in memory while a centre-off knife switch
      // changes the sign of input B. A lit central mark is a real zero.
      box([193,201,34],301,69,39,"slate");
      box([193,201,55],295,62,6,"rubber");
      for(const m of [2,3]){
        const got=bits&(1<<(m-2)),y=m===2?186:216;
        const a=p(m,slot),b=p(m,slotB);
        disc(k,[55,y,59],4,got?"glow":"steel",3);
        for(const [x,v,col,live]of [[105,a,"ray",got],[200,b,"sun",got],[294,a+polarity*b,"glow",got&&polarity]]){
          box([x,y,59],85,16,2,"dark");
          rod([x-38,y,61],[x+38,y,61],1.2,"slate");
          for(const t of [-1,0,1])box([x+38*t,y,62],1.3,t?8:13,2,"steel");
          if(live){
            const end=x+(x===294?19:38)*v;
            if(abs(end-x)>1e-8)rod([x,y,64],[end,y,64],2.25,col);
            disc(k,[end,y,66],3.5,col,3);
          }
        }
      }
      box([405,199,33],110,76,42,"slate");
      box([405,199,54],103,71,4,"rubber");
      const at=s=>[405-38*s,s?201:218,75];
      for(const t of sides){
        const [x,y]=at(t);
        box([x,171,58],15,3,3,"chalk");
        if(t===1)box([x,171,58],3,15,3,"chalk");
        disc(k,[x,y,60],8,"brass",8);
        for(const d of sides)box([x,y+6*d,65],14,3,11,"chrome");
      }
      rod([405,166,55],[405,166,72],8.5,"steel");
      const [x,y2]=at(polarity);
      rod([405,166,66],[x,y2,66],4.2,"brass");
      disc(k,[405,166,72],5.6,"chrome",4);
      disc(k,[x,y2,70],9,"steel",9);
      disc(k,[x,y2,75],6,polarity?"glow":"blue",4);
      k.slide("切替レバー",at(polarity),"bridge",[1,0,-1].map(t=>[...at(t),...at(t).slice(0,2)]));
      mark("可動のふた",closed?[396,86,0]:[421,38,-19],"gate");
      mark("試験用音叉",[29,111-32/sqrt(n),9],"forkTap");
      return;
    }
    k.view(-17,16,[237,117,0],452);
    k.baseplate(237,202,452,139);
    const match=n%2===closed,x=55+27.5*slot;
    for(const p of [87,351]){
      box([p,166,0],31,72,43,"slate");
      hoop([p,104,0],47,4,"chrome",[1,0,0]);
    }
    k.lathe([55,104,0],[[45,0],[45,330]],"glass",[1,0,0]);
    for(const p of [55,385])hoop([p,104,0],45,2.2,"steel",[1,0,0]);
    if(match)for(const j of sides)path(sample(92,t=>[55+330*t,104+31*j*cos(PI*n*t/2),0]),1.7,j===1?"glow":"haze");
    const y=closed?104:47;
    if(closed)rod([385,104,0],[399,104,0],47,"brass");
    else rod([414,y,-30],[427,y,-30],39,"brass");
    rod([421,29,-44],[421,202,-44],4,"steel");
    rod([421,y,-44],closed?[391,y,0]:[421,y,-30],3,"chrome");
    box([220,192,38],349,19,31,"dark");
    box([220,201,54],349,2,3,"steel");
    rod([55,184,43],[385,184,43],4,"chrome");
    for(let j=0;j<=12;j++)box([55+27.5*j,193,55],2,j%3?5:12,3,"chalk");
    box([x,184,43],23,18,23,"blue");
    path([[x,179,43],[x,151,43],[x,104,0]],2,"steel");
    ball([x,104,0],5.5,struck?"sun":"hot");
    box([x,161,47],35,21,14,"rubber");
    if(struck){
      // Green curves show displacement. The independent pressure
      // reading peaks at a displacement node, and only after a strike.
      const pressure=match?abs(sin(n*PI*slot/24)):0;
      if(pressure>1e-12)box([x-14+14*pressure,161,55],28*pressure,8,2,"sun");
      ball([x-14,161,56],2.8,"sun");
    }
    for(const j of sides)rod([30,130-64/sqrt(n),j*12],[30,130,j*12],4,"chrome");
    rod([30,130,-12],[30,130,12],5,"steel");rod([30,130,0],[30,201,0],4,"slate");
    for(let i=0;i<2;i++)ball([419,186-14*i,-44],6,bits&(1<<i)?"glow":"rubber");
    if(live){
      const probe=55+27.5*slotB;
      box([220,19,38],349,15,6,"dark");
      rod([55,29,43],[385,29,43],4,"chrome");
      for(let j=0;j<=12;j++)box([55+27.5*j,19,43],2,j%3?5:10,2,"chalk");
      box([probe,29,43],23,18,23,"brass");
      path([[probe,36,43],[probe,53,43],[probe,104,10]],2,"brass");
      ball([probe,104,10],5.5,"sun");
      for(const [i,p]of [slot,slotB].entries()){
        const x=55+27.5*p,y=i?51:152,q=match?sin(n*PI*p/24):0;
        // Signed phasors point in opposite directions at cancellation.
        if(struck&&abs(q)>1e-9)k.arrow([x,y,66],[x+27*q,y,66],2.3,i?"sun":"ray");
        k.slide(i?"音圧センサー B":"音圧センサー A",[x,i?29:184,54],"pick"+i,
          [55,385].map((v,j)=>[v,i?29:184,54,40+360*j,i?22:158]));
      }
      mark("可動のふた",closed?[396,104,0]:[421,y,-30],"mouth");
      mark("試験用音叉",[30,130-31/sqrt(n),9],"fork");
      return;
    }
    // Grip the carriage, not the sensing tip that can coincide with the cap.
    k.slide("音圧プローブ",[x,184,54],"sensor",[[55,184,54,40,184],[385,184,54,400,184]]);
    mark("可動のふた",closed?[396,104,0]:[421,y,-30],"cap");
    mark("試験用音叉",[30,130-31/sqrt(n),9],"strike");
    if(k.final)mark("音源ホルダー",[30,179,0],"pitch");
  });

  solid("reflection-boundary",(k,[a,b,h,count,first,incident,from,px,py])=>{
    const {box,ball,rod,path,hoop,arrow,mark}=k;
    k.view(23,14,[234,127,0],420);
    k.baseplate(238,202,422,112);
    for(const [i,fixed] of [a,b].entries()){
      const x=i?420:60;
      k.stand(x,37,0,201);rod([x,26,0],[x,41,0],9,"dark");
      if(fixed){
        box([x,114,0],25,27,23,"red");rod([x,114,9],[x,114,21],6,"brass");
        box([x,114,23],25,5,6,"chrome");
      }else{
        hoop([x,114,0],8,3,"chrome",[0,1,0]);ball([x,114,7],3,"mint");
        for(const dir of sides)arrow([x,114+dir*17,8],[x,114+dir*43,8],1.55,"glow");
      }
      mark(fixed?"固定端のクランプ":"自由端のスライドリング",[x,114,15],i?"right":"left");
    }
    const x=from??(count%2?315:165);
    path(sample(130,t=>[60+360*t,114-h*49*Math.exp(-(((60+360*t-x)/29)**2)),0]),2.6,"glow");
    const y=h>0?38:85;
    arrow([x,y,1],[x+(count%2?-63:63),y,1],2,"sun");
    // The scale spans the whole 360 cm string. In the photo stage
    // put the ruler above the recorder, in the same plane as the pulse.
    if(k.final){
      box([240,152,-5],367,17,6,"dark");
      for(let i=0;i<=24;i++)box([60+15*i,152,-1],2,i%4?5:12,3,"chalk");
    }
    box([240,184,29],111,33,39,"slate");
    // The centre trace retains the endpoint displacement at the previous
    // impact even after a student switches the clamp for the next one.
    box([240,184,49],13,27,2,"dark");
    for(const y of [174,184,194])box([240,y,51],13,1.4,2,"steel");
    if(count)ball([240,184-5*(incident+h),52],3.6,incident+h?"sun":"glow");
    for(const [i,v] of [first,count>=2?h:0].entries()){
      const p=216+48*i;
      rod([p,184,47],[p,184,51],11,"rubber");
      if(v)arrow([p,184+7*v,53],[p,184-7*v,53],1.7,v>0?"ray":"sun");
    }
    if(!k.final)mark("パルスの山と谷",[x,114-h*49,0],"go");
    else{
      if(px!=null){
        const next=(count%2?570:390)-x,sign=h*((count%2?a:b)?-1:1);
        path(sample(110,t=>[60+360*t,114-sign*49*Math.exp(-(((60+360*t-next)/29)**2)),4]),1.5,"sun");
      }
      if(count<2){
        const p=px??x,q=py??114;
        for(const i of sides){
          box([p+18*i,q,14],3,34,4,px==null?"blue":"red");
          box([p,q+16*i,14],37,3,4,px==null?"blue":"red");
        }
        // A split reticle locates the centre without covering the pulse.
        for(const i of sides)rod([p+i*3,q,14],[p+i*11,q,14],1.25,"steel");
        k.pad("フレームを動かし反射波を撮影",[p,q,14],"photo",[[83,56],[397,56],[397,166],[83,166]].map(([x,y])=>[x,y,14,x,y]));
      }
    }
    mark("反射の記録ランプ",[240,198,50],"new");
  });

  solid("sound-intensity",(k,[a,b,mute,recorded,mode=0,u=0,v=0])=>{
    const {box,ball,rod,hoop,mark}=k;
    const survey=k.final&&mode>=0,X=240+34*u,Z=-34*v;
    const reference=[1/a**2,1/b**2],levelAt=[1/((u+a)**2+v*v),1/((u-b)**2+v*v)];
    const scale=82/Math.max(...reference,...levelAt);
    if(survey){
      k.view(3,42,[240,153,9],541);
      box([240,205,8],501,16,271,"slate");
      for(let i=-7;i<=7;i++)box([240+34*i,196,0],1.5,1.8,223,"steel");
      for(let j=-3;j<=3;j++)box([240,196,34*j],476,1.8,1.5,"steel");
    }else{
      k.view(0,19,[240,136,0],500);
    box([240,205,0],500,16,151,"slate");
    for(const z of [-38,38])rod([13,196,z],[467,196,z],3,"chrome");
    for(let i=-6;i<=6;i++)box([240+34*i,196,59],2,2,15,"steel");
    }
    for(const [i,d] of [a,b].entries()){
      // Keep the acoustic centres on the calibrated rail. Recess both
      // cabinets behind the drivers to clear the microphone even at 1 m.
      const j=i?1:-1,x=240+j*34*d,on=mute!==i+1,c=i?"mint":"hot";
      const yaw=-j*PI/5,pos=(u,y,z)=>[x+u*cos(yaw)+z*sin(yaw),y,z*cos(yaw)-u*sin(yaw)];
      const axis=[sin(yaw),0,cos(yaw)];
      box([x+j*8,188,0],43,11,99,"dark");
      box([x,188,47],25,10,6,c);
      box(pos(0,122,-20),53,119,36,"rubber",0,yaw);
      box(pos(0,122,-2),49,112,4,"slate",0,yaw);
      for(const [y,r] of [[90,11],[144,21]]){
        rod(pos(0,y,0),pos(0,y,4),r,"dark");
        hoop(pos(0,y,4),r-2,2,on?c:"smoke",axis);
        ball(pos(0,y,4),.4*r,"steel");
      }
      if(on&&d>1)for(const r of [23,34]){
        k.path(sample(14,t=>[x-j*r*cos(t-.5),121+r*sin(t-.5),8]),1.55,i?"glow":"sun");
      }
      const light=pos(j*16,76,1);
      ball(light,5,on?"glow":"laser");
      if(survey){
        if(mode){
          const points=sample(8,t=>[x+t*(X-x),90,t*Z]);
          for(let j=0;j<8;j+=2)rod(points[j],points[j+1],1.5,i?"glow":"sun");
        }
        // The two outer meters are linear. The white witness marks
        // carry over from the source survey. Only the centre uses dB.
        const width=scale*levelAt[i],centre=240+j*164;
        box([centre,206,139],94,20,8,"dark");
        box([centre-41+width/2,206,144],width,9,2,i?"glow":"sun");
        box([centre-41+scale*reference[i],206,146],2.3,16,1.5,"chalk");
        continue;
      }
      k.slide(i?"右スピーカーの台座":"左スピーカーの台座",[x,188,50],i?"right":"left",[1,6].map(d=>[240+j*34*d,188,50,240+j*30*d,162]));
      mark(i?"右の消音":"左の消音",light,"mute"+i);
    }
    if(survey){
      box([X,191,Z],30,10,23,"dark");
      rod([X,191,Z],[X,125,Z],3.5,"brass");
      rod([X,125,Z],[X,95,Z],7,"slate");
      ball([X,90,Z],10,"chrome",14,10);
      for(let i=0;i<4;i++)hoop([X,84+4*i,Z],9.4,.95,"dark",[0,1,0]);
      box([240,206,139],189,22,8,"dark");
      if(mode){
        const level=1/((u+a)**2+v*v)+1/((u-b)**2+v*v);
        const width=7*(20+10*Math.log10(level));
        box([150+width/2,206,144],width,7,2,"chalk");
      }
      k.pad("広場のマイク",[X,90,Z],"survey",plateMap(51.5,34,428.5,208,(x,y)=>[240+34*(x-240)/29,90,34*(y-121)/29]));
      return;
    }
    rod([240,196,0],[240,125,0],3,"brass");
    rod([240,125,0],[240,95,0],7,"slate");
    ball([240,90,0],9,"chrome",14,9);
    for(let i=0;i<4;i++)hoop([240,84+4*i,0],8.5,.9,"dark",[0,1,0]);
    // The front meter uses equal steps in dB. A centred
    // microphone sums intensities, never the displayed decibels.
    box([240,182,46],29,24,28,"dark");
    const level=(mute===1?0:1/a**2)+(mute===2?0:1/b**2);
    const db=80+10*Math.log10(level);
    box([240,210,78],258,25,9,"dark");
    box([240,210,83],236,9,2,"rubber");
    box([122+4.72*(db-60),210,85],9.44*(db-60),6,3,"glow");
    for(let j=0;j<=5;j++)box([122+47.2*j,201,85],2,5,2,"chalk");
    for(let j=0;j<2;j++)ball([233+14*j,182,61],4,recorded&(1<<j)?"glow":"rubber");
  });

  solid("air-column-resonance",(k,[length,scanned,markAt,mode=0,lo=40,hi=40,unit=20])=>{
    const live=k.final&&mode>=0,half=live?34:40;
    const {box,rod,path,hoop,mark}=k;
    k.view(22,12,[230,122,0],343);
    k.baseplate(228,219,321,134);
    const y=l=>43+2.2*l,response=l=>1/(1+38*cos(PI*l/half)**2),r=response(length);
    k.stand(102,33,-20,218);
    rod([102,48,-20],[153,48,-20],3.6,"steel");
    k.lathe([179,206,0],[[0,0],[34,0],[34,163]],"glass");
    rod([179,y(length),0],[179,206,0],32,"water");
    for(const h of [43,206])hoop([179,h,0],34,2.5,"chrome",[0,1,0]);
    box([179,212,0],78,10,81,"slate");
    box([129,125,0],18,168,6,"dark");
    for(let i=0;i<=14;i++)box([131,y(i*5),4],i%2?9:15,i%2?1.4:2,1,"chalk");
    rod([132,y(length),4],[151,y(length),4],2,"ray");
    hoop([179,y(length),0],32,1.4,"ray",[0,1,0]);
    rod([211,y(length),0],[244,y(length),19],2.6,"blue");
    if(markAt&&!live)hoop([179,y(markAt),0],35,1.65,"sun",[0,1,0]);
    if(k.final&&!live&&scanned>60)hoop([179,y(60),0],35,1.75,"glow",[0,1,0]);
    path([[155,live?10:6,0],[155,23,0],[165,29,0],[193,29,0],[203,23,0],[203,live?10:6,0]],3.6,live?"blue":"brass");
    rod([179,29,0],[179,37,0],3,"chrome");
    rod([102,28,-20],[179,28,-6],3,"slate");
    path(sample(60,t=>[179+25*r*sin(PI*t*length/half),y(length*(1-t)),0]),1.9,"glow");
    path([[179,201,0],[243,201,0],[243,146,0],[289,146,0]],5,"chrome");
    rod([244,39,19],[244,204,19],3,"steel");
    box([244,y(length),19],24,12,25,"blue");
    if(!k.final)for(let j=5;j<=70;j+=5)rod([237,y(j),22],[j%10?250:254,y(j),22],1.15,"chrome");
    if(live)for(let j=lo+1;j<hi;j++)if(response(j)>response(j-1)&&response(j)>response(j+1))
      hoop([244,y(j),23],6.7,1.65,"glow");
    box([314,143,0],87,147,67,"slate");
    gauge(k,314,113,37,34,r,"sun");
    // Record only the scanned part of the response. The second marker
    // requires evidence on both sides of the local maximum.
    box([314,175,36],79,41,5,"dark");
    for(let i=1;i<=7;i++)box([278+10*i,175,39],1,35,1,"slate");
    rod([281,189,39],[350,189,39],.9,"steel");
    const trace=l=>[278+l,189-30*response(l),40];
    if(live){
      const prior=t=>4+(scanned-4)*t;
      path(sample(2*(scanned-4),t=>[278+prior(t),189-30/(1+38*cos(PI*prior(t)/40)**2),39]),.7,"steel");
      if(hi>lo)path(sample(2*(hi-lo),t=>trace(lo+t*(hi-lo))),1.3,"glow");
      k.ball(trace(length),2.8,"sun");
      // Both indices move together as the fold spacing changes.
      for(const i of [1,3]){
        hoop([179,y(i*unit),0],35,1.8,"brass",[0,1,0]);
        rod([278+i*unit,157,41],[278+i*unit,191,41],.8,"brass");
      }
      box([242,215,72],207,17,19,"slate");
      rod([152,214,84],[332,214,84],2.2,"chrome");
      for(let j=0;j<=18;j++)box([152+10*j,215,88],1,j%3?6:12,1,"chalk");
      const x=152+10*(unit-6);
      box([x,214,90],11,20,8,"brass");
      k.pad("管内の水面",[244,y(length),29],"sweep",plateMap(94,48.8,166,198.4,(x,y)=>[244+(x-154),y+3,29]));
      k.slide("伸縮尺の目盛幅",[x,214,91],"spacing",[[152,214,91,211,201],[332,214,91,427,201]]);
      mark("音叉",[155,14,0]);mark("音の強さを示す計器",[314,112,41]);
      return;
    }
    if(scanned>4)path(sample(2*(scanned-4),t=>trace(4+t*(scanned-4))),1.3,"glow");
    if(markAt)rod([278+markAt,157,41],[278+markAt,191,41],.8,"brass");
    if(k.final&&scanned>60)rod([338,157,41],[338,191,41],.8,"mint");
    k.ball(trace(length),2.8,"sun");
    if(k.final||k.atlas)k.slide("管内の水面",[179,y(length),29],"valve",[4,72].map(l=>[179,y(l),29,154,40+2.2*l]));
    else k.pad("管内の水面",[244,y(length),29],"level",plateMap(94,48.8,166,198.4,(x,y)=>[244+(x-154),y+3,29]));
    mark("音叉",[155,14,0]);
    mark("音の強さを示す計器",[314,112,41],k.final?undefined:"mark");
    if(markAt)mark("第 1 共鳴の目印",[179,y(markAt),33]);
  });

  solid("string-wave-speed",(k,[a,fired,d,time,upper=9])=>{
    const {box,ball,rod,path,mark}=k;
    k.view(22,18,[238,127,1],470);
    k.baseplate(238,217,451,187);
    const elapsed=k.final?time:10*upper/sqrt(a);
    // Two elapsed-time strips share a time base and only expose
    // arrival times after the simultaneous launch.
    box([85,189,71],99,44,11,"dark");
    box([85,210,71],108,11,25,"slate");
    for(const [i,force] of [a,13-a].entries()){
      const z=i?41:-41,end=35+204*(i?1.5:1),x=end+20+(k.final&&i?86:0),y=i?104:68;
      const distance=k.final?(i?upper+6:d+4)/10:(i?d:upper)/10,gate=35+204*distance;
      box([35,(215+y)/2,z],17,215-y,34,"dark");rod([35,y,z-12],[35,y,z+12],6,"brass");
      const ms=100*distance/sqrt(force),pulse=35+204*elapsed*sqrt(force)/100;
      const channel=180+17*i;
      box([85,channel,78],90,9,2,"rubber");
      if(fired)box([40+.3*ms,channel,80],.6*ms,6,2,i?"sun":"ray");
      box([40+.6*elapsed,channel,82],2.2,13,2,"chalk");
      path(sample(90,t=>{
        const q=35+(x-35)*t;
        return [q,y-(fired&&pulse<x?20:0)*Math.exp(-(((q-pulse)/12)**2)),z];
      }),1.8,"glow");
      const rear=k.final&&i?-66:z-14;
      k.stand(x,y+12,rear,215);
      rod([x,y+12,rear],[x,y+12,z-4],3.8,"chrome");
      wheel(k,x,y+12,z,12,"slate");
      path([[x,y,z],...sample(10,t=>[x+12*sin(PI*t/2),y+12-12*cos(PI*t/2),z]),[x+12,y+45,z]],1.4,"chalk");
      if(k.final)rod([x+12,y+45,z],[x+12,165,z],1.5,i?"brass":"blue");
      else{
        for(let j=0;j<force;j++)rod([x+12,y+41+j*4,z],[x+12,y+44.5+j*4,z],15,i?"brass":"steel");
        rod([x+12,y+44+4*force,z],[x+12,y+47+4*force,z],16,"dark");
      }
      for(const s of sides)box([gate,y-4,z+s*11],9,39,5,"slate");
      box([gate,y+14,z],16,8,30,"steel");
      rod([gate,y-11,z-10],[gate,y-11,z+10],.9,"laser");
      if(!k.final){
        for(const p of (i?[96.2,341]:[137,239]))rod([p,y+15,z],[p,215,z],3.2,"steel");
      }else{
        // The gate is cantilevered from behind the beam. A vertical
        // foot directly below the long string would hide the mass.
        const support=i?-66:z;
        if(i)rod([gate,y+15,support],[gate,y+15,z],3.6,"steel");
        rod([gate,y+15,support],[gate,215,support],3.6,"slate");
      }
      ball([gate,y-19,z+14],4,!fired?"rubber":abs(ms-elapsed)<.01?"glow":ms>elapsed?"sun":"laser");
      if(!k.final&&i){
        rod([96.2,y+15,z],[341,y+15,z],3,"chrome");
        for(let j=3;j<=15;j++)box([35+20.4*j,y+15,z+4],2,6,2,"chalk");
        k.slide("下の弦の光ゲート",[gate,y-16,z+14],"finder",[[96.2,y-16,z+14,96.2,115],[341,y-16,z+14,341,115]]);
      }else if(!k.final){
        rod([137,y+15,z],[239,y+15,z],3,"chrome");
        for(let j=5;j<=10;j++)box([35+20.4*j,y+15,z+4],2,6,2,"chalk");
        k.slide("短い弦の光ゲート",[gate,y-19,z+14],"finderA",[[137,y-19,z+14,137,31],[239,y-19,z+14,239,31]]);
      }else mark(i?"長い弦の終点":"短い弦の光ゲート",[gate,y-19,z+14]);
    }
    path([[35,68,-41],[35,118,-41],[35,118,41],[35,104,41]],4,"steel");
    box([35,118,2],23,26,25,"mint");mark("同時に弾くピック",[35,118,2],"pluck");
    if(k.final){
      box([186,175,35],93,79,60,"slate");gauge(k,186,171,69,31,(time-25)/50,"sun",10);
      k.slide("両ゲートのタイマー",[186-25*cos(PI*(time-25)/50),171-25*sin(PI*(time-25)/50),76],"delay",sample(40,t=>[186-25*cos(t*PI),171-25*sin(t*PI),76,361-55*cos(t*PI),96-55*sin(t*PI)]));
      // Crossbar spans the two vertical suspension lines. Linear
      // interpolation in all three coordinates preserves the lever arms.
      const place=(f,y)=>[459-188*f/13,y,41-82*f/13];
      rod(place(0,165),place(13,165),4.4,"steel");
      for(let h=0;h<=13;h++)disc(k,place(h,165),h===0||h===13?6:3.5,h===0?"brass":h===13?"blue":"chalk",8);
      rod(place(a,165),place(a,184),2.4,"chrome");
      rod(place(a,180),place(a,205),16,"brass");
      for(const y of [185,200])k.hoop(place(a,y),16,1.6,"chrome",[0,1,0]);
      k.slide("梁に沿っておもりを動かす",place(a,192),"load",[1,12].map(h=>[...place(h,192),455-188*h/13,202]));
    }
  });

  solid("sound-properties",(k,state)=>{
    const s=state.slice(0,3);
    const {box,ball,rod,path,mark}=k;
    if(!k.final&&state.length===5){
      // Fixed plectrum at L/6. Brass dashes mark the triangle before
      // release. The second trace samples the same phase after damping.
      const [, , ,j,lift]=state,p=1/6,X=i=>42+13*i;
      const basis=[1,2,3,4].map(h=>sin(PI*h*p));
      const keep=basis.map((_,i)=>Math.exp(-10*sin(PI*(i+1)*j/30)**2));
      const gain=basis.map((v,i)=>lift*v/(PI**2*(i+1)**2*p*(1-p))*keep[i]);
      const field=t=>gain.reduce((v,g,i)=>v+g*sin(PI*(i+1)*t),0);
      const F=X(j),a=X(5),y=58+8*lift;
      k.view(-8,11,[236,118,20],459);
      k.baseplate(235,227,451,136);
      box([237,84,-14],417,103,22,"wood");
      for(const x of [42,432]){
        box([x,122,-31],15,208,22,"slate");
        box([x,41,-4],14,49,18,"chrome");
        rod([x,58,-6],[x,58,30],6,"brass");
        disc(k,[x,58,31],6,"chrome",3);
      }
      rod([42,22,3],[432,22,3],4,"chrome");
      box([237,30,0],392,12,5,"rubber");
      for(let n=0;n<=30;n++)box([X(n),30,4],1.6,n%5?5:11,2,n%5?"steel":"chalk");
      for(const stop of [42,432])for(let n=0;n<12;n++){
        const pos=t=>[a+(stop-a)*t,y+(58-y)*t,14];
        rod(pos(n/12),pos((n+.57)/12),1.45,"brass");
      }
      box([F,22,10],21,16,21,"steel");
      rod([F,22,14],[F,40,14],5,"chrome");
      box([F,43,14],23,11,17,"blue");
      box([F,50,14],19,4,16,"rubber");
      disc(k,[F,22,22],8.4,"ray",6);
      disc(k,[F,22,26],3.8,"chrome",3);
      k.slide("指の腹",[F,22,28],"felt",Array.from({length:29},(_,i)=>[X(i+1),22,28,X(i+1),22]));
      box([a-16,90,7],9,72,8,"slate");
      for(let h=0;h<=8;h++)box([a-16,58+8*h,12],h%2?6:12,1.4,3,"chalk");
      path(sample(150,t=>[X(30*t),58+16*field(t),25]),2.2,"glow");
      ball([F,58+16*field(j/30),26],4.3,"ray");
      box([a,y,14],13,12,29,"brass");
      k.prism([[a,y-4],[a-10,y+9],[a+10,y+9]],27,7,"sun");
      disc(k,[a,y,35],5,"steel",4);
      k.slide("ピック",[a,y,37],"pluck",Array.from({length:9},(_,h)=>[a,58+8*h,37,a,58+8*h]));
      // Each column is relative to the starting amplitude of that
      // frequency. The right screen restores the local displacement.
      box([235,176,5],416,91,65,"slate");
      box([128,176,39],188,75,5,"rubber");
      const slot=i=>59+46*i;
      for(const [i,v] of keep.entries()){
        const x=slot(i),h=lift?50*v:0,c=i===2?"glow":"ray";
        box([x,170,43],22,51,3,"steel");
        box([x,170,45],18,49,2,"dark");
        if(h>.25)box([x,195-h/2,47],15,h,2,c);
        for(let n=0;n<=4;n++)box([x+15,195-12.5*n,46],n%2?4:7,1.4,2,"chalk");
        for(let n=0;n<=i;n++)disc(k,[x+(n-i/2)*6,205,46],1.85,c,2);
      }
      box([332,176,40],204,75,5,"rubber");
      const sum=gain.reduce((s,v,i)=>s+abs(v*basis[i]),0);
      const full=[.25,.5,1,2,4].find(v=>sum<=v)||8;
      const trace=t=>gain.reduce((q,v,i)=>q+v*basis[i]*cos(tau*(i+1)*t),0);
      for(let n=0;n<=8;n++)rod([238+23.5*n,145,44],[238+23.5*n,207,44],n%2?.55:.8,"slate");
      rod([238,176,44],[426,176,44],1,"steel");
      path(sample(144,t=>[238+188*t,176-29*trace(t)/full,46]),1.8,"glow");
      const pins=["2 倍振動の残存率","3 倍振動の残存率","4 倍振動の残存率"].map((label,i)=>[label,[slot(i+1),170,48]]);
      k.atlas?.(...pins,["残った振動の波形",[332,176,47]]);
      return;
    }
    k.view(-22,22,[236,135,0],424);
    const goal=k.final?[-3,4,0]:[0,0,5];
    const signal=(g,t)=>g.reduce((a,h,i)=>a+.1*h*sin(t*tau*(i+2)),sin(t*tau));
    if(k.final&&state[3]!==-2){
      k.view(-10,13,[241,128,0],479);
      box([239,213,0],455,16,135,"wood");
      box([172,125,-7],313,175,81,"slate");
      box([172,117,36],301,132,6,"dark");
      const map=(x,y)=>[172+.65*(x-240),140+.78*(y-147),47];
      const Y=t=>147-17*(signal(goal,t)-signal(s,t)),cols=["hot","mint","violet"];
      const pt=(t,y,z=43)=>[172+.65*(24+432*t-240),y,z];
      for(let j=0;j<=16;j++)rod(pt(j/16,53,40),pt(j/16,177,40),j%4?.7:1.15,j%4?"slate":"steel");
      for(let y of [90,140])rod(pt(0,y,40),pt(1,y,40),.88,"steel");
      for(const [i,levels]of [goal,s].entries())path(sample(160,t=>pt(t,90-11*signal(levels,t),43+2*i)),i?1.35:2.5,i?"glow":"sun");
      path(sample(128,t=>map(24+432*t,Y(t))),1.65,"ray");
      for(let j=1;j<16;j++){
        const p=map(24+27*j,Y(j/16));
        disc(k,p,j%4?2.5:3.8,state[4]===j?cols[state[3]]:"ray",3);
        if(state[4]===j)k.hoop(p,6,1.4,cols[state[3]]);
      }
      box([397,140,-3],129,129,93,"dark");
      s.forEach((a,i)=>{
        const x=355+42*i,c=cols[i];
        box([x,138,45],10,100,5,"rubber");
        for(let j=-6;j<=6;j++)box([x+10,138-8*j,48],j%3?5:12,1.5,2,"steel");
        box([x,138-8*a,52],24,11,12,c);
        box([x,138-8*a,59],20,1.3,1,"chalk");
        ball([x,83,46],4,a<0?"laser":a?"glow":"slate");
        const z=22*i-23;
        path([[x,78,z],[x,39,z],[x-19,26,z],[256,26,z],[256,54,z]],2.7,c);
        const p=map(96+144*i,217);
        disc(k,p,9,c,15);disc(k,[p[0],p[1],56],4,"chrome",4);
        if(i===state[3]){
          const q=map(24+27*state[4],Y(state[4]/16));
          path([[p[0],p[1],54],[p[0],p[1]+6,69],[q[0],q[1],62],q],1.75,c);
        }
        k.pad(["2 f プローブ","3 f プローブ","4 f プローブ"][i],p,"probe"+i,plateMap(29,98,451,224,map));
      });
      mark("差波形",[172,140,47]);
      return;
    }
    box([231,206,0],395,18,172,"wood");
    box([151,129,-15],217,148,95,"slate");
    box([151,124,35],199,121,6,"rubber");
    for(const j of [0,1,2,3,4])rod([63+44*j,70,38],[63+44*j,181,38],.8,"slate");
    for(const y of [103,160])rod([63,y,38],[239,y,38],.85,"slate");
    for(const [i,levels] of [goal,s].entries()){
      path(sample(128,t=>[63+176*t,103-13*signal(levels,t),40+i*2]),i?1.35:2.5,i?"glow":"sun");
    }
    // Independent bands fit even the maximum signal (2.8) and
    // maximum residual (2.5) at opposite fader limits.
    path(sample(128,t=>[63+t*176,160+8*(signal(s,t)-signal(goal,t)),40]),1.6,"ray");
    box([347,133,-1],151,128,97,"dark");
    const cols=["hot","mint","violet"];
    s.forEach((a,i)=>{
      const x=299+i*48;
      box([x,138,49],7,98,5,"rubber");
      box([x,138,51],30,2,2,"chrome");
      for(let j=-6;j<=6;j++){
        const y=138-j*8;
        box([x+13,y,51],j%3?6:13,j%3?1.85:2.5,2,j%3?"steel":"chalk");
      }
      box([x,138-8*a,56],26,13,15,cols[i]);
      box([x,138-8*a,64],24,1.5,1,"chalk");
      rod([x,81,47],[x,81,58],8,"steel");
      ball([x,81,59],4,a<0?"laser":a?"glow":"dark");
      const z=22*i-25;
      path([[x,78,z],[x,45,z],[x-23,30,z],[232,30,z],[232,61,z]],3,cols[i]);
      k.slide(["第 2 高調波のフェーダー","第 3 高調波のフェーダー","第 4 高調波のフェーダー"][i],[x,138-8*a,61],"mix"+i,[[x,90,61,340+48*i,45],[x,186,61,340+48*i,177]]);
    });
    mark("差波形",[151,158,41]);
  });

  solid("echo-ultrasound",(k,[a,b,c,mode=0,j=0,...log])=>{
    const {box,ball,rod,path,arrow,mark}=k;
    k.view(24,17,[235,124,0],438);
    k.baseplate(240,213,425,170);
    if(k.final&&mode>=0){
      k.view(11,12,[238,116,0],463);
      const depths=[90,80,70,85,100,115,130,115,100];
      const echoes=i=>[20,depths[i]-30,depths[i]-10,depths[i]+10,depths[i]+30,170];
      const X=i=>38+20*i,y=t=>70+.75*t,d=mode?(a+b)/2:60;
      const screen=(x,v)=>[260+(x-68)*.51,28+(v-25)*.89,56];
      const spot=(i,t)=>screen(68+45*i,25+t);
      box([118,141,0],179,140,110,"glass");
      box([118,211,0],187,6,118,"slate");
      box([352,111,0],221,187,99,"slate");
      box([352,111,51],209,174,6,"dark");
      rod([26,31,0],[214,31,0],3,"chrome");
      for(let i=0;i<9;i++){
        const value=log[i];
        for(const [z,t]of echoes(i).entries()){
          const current=value&&Math.abs(t-value)<=20;
          const mat=current?Math.abs(value-depths[i])<10?"glow":"laser":"steel";
          const [x,h,b]=spot(i,t);
          box([x,h,b],14,2.4,2,mat);
          if(i<8)k.beam([X(i),y(t),0],[X(i+1),y(echoes(i+1)[z]),0],1.75,93,"smoke");
          if(current)box([X(i),y(t),55],16,2.5,3,mat);
        }
      }
      const pos=X(j);
      rod([pos,29,0],[pos,66,0],10,"chrome");
      rod([pos,50,0],[pos,69,0],12,"dark");
      arrow([pos-3,71,56],[pos-3,y(d),56],1.6,"ray");
      arrow([pos+3,y(d),56],[pos+3,71,56],1.6,"sun");
      path([[pos,31,0],[pos,12,0],[234,12,0],[264,39,0]],2.3,"rubber");
      const [x,h,z]=spot(j,d);
      for(const s of sides){
        box([x+10*s,h,z+4],1.5,37,2,"sun");
        box([x,h+17.8*s,z+4],20,1.6,2,"sun");
      }
      k.pad("受信窓の中心",[x,h,z+4],"track",plateMap(44,29,452,204,(a,b)=>[...screen(a,b).slice(0,2),z+4]));
      mark("超音波探触子",[pos,39,0]);
      return;
    }
    box([122,141,0],141,140,120,"glass");
    box([122,211,0],151,7,126,"slate");
    const y=t=>72+.75*t;
    for(const t of [20,60,80,100,120,160]){
      box([122,y(t),0],125,2,108,t>=a&&t<=b?"mint":"smoke");
      ball([122,y(t),60],3,t>=a&&t<=b?"glow":"sun");
    }
    rod([122,70,0],[122,30,0],24,"steel");
    rod([122,28,0],[122,53,0],25,"dark");
    rod([122,66,0],[122,71,0],22,"rubber");
    arrow([108,72,0],[108,193,0],1.5,"ray");
    arrow([135,193,0],[135,72,0],1.5,"sun");
    path([[122,35,0],[122,11,0],[209,11,0],[250,67,0]],3.4,"rubber");
    box([329,134,0],202,149,102,"dark");
    box([329,118,53],187,87,6,"rubber");
    const x=t=>245+.935*t;
    box([(x(a)+x(b))/2,118,56.5],x(b)-x(a),78,1,"dark");
    for(let i=0;i<=18;i++)box([x(i*10),152,58],1.6,i%2?5:10,2,"steel");
    // A speed change recalibrates the two-way time gate; it does not
    // move the underlying reflecting layers or rewrite the echo times.
    const depth=t=>72+9*t*c/20000;
    box([207,143,53],18,138,7,"dark");
    box([204,208,53],32,8,16,"slate");
    for(let i=0;i<=15;i++)box([210,72+9*i,58],i%5?6:12,1.7,2,"chalk");
    rod([203,depth(a),60],[203,depth(b),60],2.5,"glow");
    for(const [i,t] of [a,b].entries())rod([197,depth(t),62],[215,depth(t),62],2,i?"violet":"blue");
    for(const [i,t] of [20,60,80,100,120,160].entries()){
      const amp=i%2?42:54;
      path(sample(30,j=>[x(t-8+16*j),148-amp*Math.exp(-(((j-.5)*5)**2)),58]),1.55,t>=a&&t<=b?"glow":"sun");
    }
    for(const [i,t] of [a,b].entries()){
      rod([x(t),77,61],[x(t),159,61],2,i?"violet":"blue");
      box([x(t),i?161:77,63],11,10,9,i?"violet":"blue");
      k.slide(i?"受信ゲート終了":"受信ゲート開始",[x(t),i?161:77,67],i?"end":"start",[0,180].map(d=>[x(d),i?161:77,67,50+2.2*d,i?191:47]));
    }
    for(const j of [-1,0,1])rod([327+20*j,187-(j?0:20),56],[327+25*j,187-(j?0:25),56],1.7,"chalk");
    rod([327,187,51],[327,187,68],17,"steel");
    rod([327,187,69],[327+13*sin(PI*(c-1500)/200),187-13*cos(PI*(c-1500)/200),69],2,"dark");
    mark("音速換算ダイヤル",[327,187,70],"speed");
    mark("超音波探触子",[122,57,0]);
  });

  solid("seismic-waves",(k,[freq,damper,test,station=test&2?8:test&1?4:2,mask=(test&1?4:0)+(test&2?64:0),tag,aim=153])=>{
    const {box,beam,rod}=k,pen=k.tools.get("seismograph"),r=pen&&tag==null?4:station;
    k.view(11,14,[228,121,0],462);
    k.baseplate(228,215,415,183);
    const tuned=k.final&&tag!=null,compare=k.phase===1&&tag!=null,record=k.prior[0]?.[7]!=null;
    const motion=w=>kit.studio.quakePair(freq,tag/20,w);
    const gain=w=>tuned?motion(w).roof:(w/freq)**2/Math.hypot(1-(w/freq)**2,(damper?.52:.08)*w/freq);
    const shift=mask?2.5*gain(r/4):0;
    for(const z of [-48,48]){
      rod([39,197,z],[262,197,z],7,"chrome");
      for(const x of [45,255])box([x,205,z],20,17,22,"slate");
    }
    box([145,184,0],182,15,148,"slate");
    box([145+shift,48,0],181,14,141,"blue");
    if(tuned){
      const {travel,phase}=motion(r/4);
      const x=145+shift,slot=t=>x+51-116/(t/20)**2;
      // Freeze the instant of maximum roof travel. The second oscillator
      // generally reaches its own maximum at another time in the cycle.
      const slider=x+51+2.5*travel*Math.cos(phase);
      rod([x-74,23,0],[x+78,23,0],2,"chrome");
      for(const e of [-74,78])box([x+e,31,0],7,21,26,"slate");
      box([x-21,37,9],113,7,28,"slate");
      for(let j=20;j<=40;j++)box([slot(j),38,24],1.2,j%5?3:7,2,"chalk");
      box([slot(tag),25,1],7,23,25,"mint");
      k.coil([slot(tag)+3,23,0],[slider-10,23,0],6,6,1.3,"brass");
      box([slider,23,0],20,20,33,"brass");
      box([slider,23,17],5,13,2,"chalk");
      for(const z of [-13,13]){
        rod([x+78,23,z],[x+70,23,z],3.8,"copper");
        rod([x+70,23,z],[slider+10,23,z],1.8,"steel");
      }
      k.slide(record?"ばね留め":"同調ばねの留め具",[slot(tag),25,14],"snub",[[slot(20),25,14,40,19],[slot(40),25,14,127,19]]);
    }
    // A scale carried by the base reads the roof's relative excursion.
    // The reference zero stays fixed even when the columns are deflected.
    box([145,74,76],98,20,5,"dark");
    for(const x of [98,192])rod([x,83,76],[x,177,72],1.8,"chrome");
    for(let i=-5;i<=5;i++)box([145+i*8,74,79],1.6,i%2?6:12,2,i?"ceramic":"sun");
    box([145+shift,53,75],21,16,14,"hot");
    k.prism([[139+shift,61],[151+shift,61],[145+shift,75]],82,3,"hot");
    const Y=v=>56+120/v**(2/3),y=Y(freq);
    for(const x of [78,211])for(const z of [-52,52]){
      beam([x,y,z],[x+shift,56,z],9,11,"steel");
      beam([x,y,z],[x,176,z],16,18,"slate");
      box([x,y,z],25,10,19,"mint");
    }
    box([48,144,49],16,71,8,"dark");
    for(const v of [1,1.125,1.3,1.5,1.72,2,2.4,3])if(!tuned||v<=2)box([48,Y(v),54],10,1.7,3,"chrome");
    if(tuned)box([48,Y(2)-6,54],14,4,4,"sun");
    k.prism([[73,y-5],[73,y+5],[51,y]],58,3,"sun");
    k.slide(record&&tuned?"柱留め":"柱脚の固定具",[78,y,52],tuned?"braceHeight":"clamp",[[78,Y(tuned?2:3),52,51,tuned?137:117],[78,Y(1),52,51,187]]);
    const x=damper?78+shift:211,h=damper?56:108;
    for(const z of [-52,52]){
      rod([211,174,z],[x,h,z],3.1,"steel");
      rod([211,174,z],[(211+x)/2,(174+h)/2,z],8,"brass");
      k.ball([x,h,z],6,"hot");k.hoop([78+shift,56,z+5],9,2,"brass");
    }
    const pos=(u,v)=>[78+shift+(u-51)*(133-shift)/106,56+1.04*(v-58),54];
    k.pad(damper?"斜めダンパー":"ダンパー取付部",[x,h,54],compare?"brace":"diagonal",plateMap(29,30,178,143,pos));
    for(const s of [-1,1])k.arrow([145,185,76],[145+57*s,185,76],2,"sun");
    rod([236,183,0],[276,183,0],6,"chrome");
    rod([261,183,0],[298,183,0],16,"brass");
    for(const x of [264,293])rod([x-2,183,0],[x+2,183,0],18,"slate");
    box([351,116,0],144,190,99,"dark");
    box([351,91,50],136,123,3,"slate");
    const live=compare||tuned||!!pen;
    const X=v=>live?286+30*(v-4):286+10*(v-2),H=g=>142-105*Math.log1p(g)/Math.log(14);
    for(const i of live?[4,6,8]:[4,8,12])box([X(i),89,52],1.2,108,2,"steel");
    for(const value of [0,1,3,7])box([346,H(value),52],127,1.45,2,"dark");
    box([X(r),149,54],3,24,2,"mint");
    box([348,H(1.2),54],132,2,2,"sun");
    if(k.prior.length){
      const [f,d]=k.prior.at(-1);
      for(const j of compare||tuned?[1,1.25,1.5,1.75,2]:[1,2]){
        const a=j/f,g=a*a/Math.hypot(1-a*a,(d?.52:.08)*a);
        k.hoop([X(j*4),H(g),57],5,1,"steel");
      }
    }
    if(tuned)box([348,H(4.5),54],132,2,2,"violet");
    if(live)box([X(r),89,55],1.4,111,1,"chalk");
    const ref=record?k.prior[0][3]:pen&&k.met?r:null;
    if(ref!=null){
      const v=ref/4,x=X(ref)+(pen?29:0),y=H(v*v/Math.hypot(1-v*v,.08*v));
      if(pen)rod([X(ref),y,62],[x-5,y,62],1.1,"sun");
      k.path([[x,y-9,62],[x+9,y+7,62],[x-9,y+7,62],[x,y-9,62]],1.45,"sun");
    }
    for(let j=2;j<=14;j++)if(mask&(1<<(j-2))){
      const g=gain(j/4);
      if(tuned){
        const value=motion(j/4).travel;
        box([X(j),H(value),61],6,6,3,value<=4.5?"violet":"laser");
      }
      rod([X(j),142,55],[X(j),H(g),55],1.8,"steel");
      k.ball([X(j),H(g),58],j===r?4:3,g<1.2?"glow":"laser");
    }
    rod([286,172,55],[406,172,55],3,"chrome");
    for(let i=live?4:2;i<=(live?8:14);i++)box([X(i),184,53],1.5,i%4?5:12,1,"chalk");
    if(k.tools.has("sweep"))box([326,172,57],40,4,3,"sun");
    if(pen)for(let j=4;j<=8;j++){
      k.hoop([X(j),151,57],4,1.2,"chrome");
      if(mask&(1<<(j-2)))disc(k,[X(j),151,58],3,"mint",2);
    }
    // The two reference notches continue below the slider. They
    // stay visible when the carriage covers the nearby half-hertz stop.
    for(const v of [4,8]){
      const x=X(v);
      box([x,192,54],2.4,16,3,"chalk");
      disc(k,[x,201,55],3.6,"sun",3);
    }
    box([X(r),172,55],13,14,14,"mint");
    if(tuned||pen){
      // The pickup and final reticle share the response scale. Keep a
      // margin around the five samples so a clipped stroke misses the pin.
      const p=(x,y)=>[286+.6*(x-243),142+105*(y-133)/111,66];
      const grip=p(pen?pen.x:243+50*(r-4),aim);
      if(pen){
        for(const a of [278,424]){
          rod([a,22,59],[a,168,59],1.5,"chrome");
          for(const y of [22,168])box([a,y,52],8,5,15,"slate");
          box([a,grip[1],59],7,9,9,"slate");
        }
        rod([266,grip[1],64],[431,grip[1],64],1,"chalk");
      }else box([346,grip[1],64],132,1.25,1,"chalk");
      k.hoop(grip,8,1.5,"sun");
      if(pen){
        const [x,y,z]=grip;
        for(const side of [-1,1])rod([x+side*3,y,z],[x+side*10,y,z],1,"sun");
        rod([x,y-4,z],[x,y+4,z],1,"chalk");
        k.pad("記録ペン",grip,"seismograph",plateMap(213,4,470,159,p));
      }else k.pad(record?"照準器":"おもりの最大変位を指す",grip,"inspect",plateMap(243,39,443,153,p));
    }else{
      const tool=compare?"loss":k.tools.has("sweep")?"sweep":"shaker";
      k.slide(live?"測定点カーソル":"振動台の駆動周波数",[X(r),172,55],tool,live?
        [[X(4),172,55,243,153],[X(8),172,55,443,153]]:[[286,172,55,239,153],[406,172,55,443,153]]);
    }
    k.atlas?.(["1 Hz",[X(4),201,55]],["2 Hz",[X(8),201,55]],["床と柱の模型",[145,56,52]],1,0,2);
  });

  solid("seismic-triangulation",(k,[j,p,q,r,s,t,w,px,py,forecast,open,mode=0,distance=2])=>{
    const x=px||2,y=py||13,h=forecast||8;
    const {box,ball,rod,hoop,prism,mark,slide}=k;
    const data=[[p,q],[r,s],[t,w]],c=["glow","sun","uv","ray"];
    const signal=(z,a,b)=>(z>a?10*Math.exp(-.26*(z-a))*sin(11*(z-a)):0)
      +(z>b?34*Math.exp(-.24*(z-b))*sin(8*(z-b)):0);
    if(!k.final){
      // The camera persists into the next chapter. Leave enough
      // elevation to read the map and the horizontal travel-time plot.
      k.view(-11,k.atlas?12:35,[240,120,0],475);
      k.baseplate(240,222,452,114);
      box([240,118,-9],449,202,36,"slate");box([240,95,10],431,113,5,"dark");
      for(const a of [28,452])rod([a,39,13],[a,153,13],9,"steel");
      const X=i=>45+26*i,[a,b]=data[j],P=6-j,S=11-2*j;
      for(let i=0;i<=15;i++){
        box([X(i),96,14],1,102,1,"slate");
        box([X(i),145,15],1.8,i%5?5:11,2,"steel");
      }
      // Span the student's selected onsets. The instrument does not
      // silently move either cursor onto a crest or the correct time.
      rod([X(a),47,18],[X(b),47,18],1.8,a<b?"chalk":"laser");
      box([240,96,14],391,1,1,"slate");
      k.path(sample(360,z=>[X(15*z),96-signal(15*z,P,S),16]),1.15,c[j]);
      for(const [v,z,Y,key,label,mat] of [[a,34,31,"P","P 波の到着","brass"],[b,158,161,"S","S 波の到着","blue"]]){
        rod([40,z,20],[440,z,20],2.5,"chrome");
        box([X(v),95,20],2,100,2,mat);box([X(v),z,21],18,16,10,mat);
        rod([X(v),z,23],[X(v),z,34],6,"dark");
        slide(label,[X(v),z,34],key,[[45,z,34,30,Y],[435,z,34,450,Y]]);
      }
      rod([75,193,18],[390,193,18],3,"chrome");
      for(let i=0;i<3;i++){
        const g=80+150*i,ok=data[i][0]===6-i&&data[i][1]===11-2*i;
        box([g,193,14],30,25,8,"dark");ball([g+28,193,17],6,ok?"glow":"rubber");
        ball([g+45,193,17],4,c[i]);
      }
      box([80+150*j,193,23],23,23,13,"brass");
      slide("観測点の切り替え",[80+150*j,193,30],"drum",[[80,193,30,43,211],[380,193,30,343,211]]);
      return;
    }
    k.view(10,49,[234,146,0],466);
    const pos=(u,v,d=0)=>[30+14*u,159-d,-112+14*v];
    box([170,169,0],306,19,246,"wood");box([170,160,0],303,3,243,"slate");
    for(let i=0;i<=20;i++)rod(pos(i,0,1),pos(i,16,1),.94,"dark");
    for(let i=0;i<=16;i++)rod(pos(0,i,1),pos(20,i,1),.94,"dark");
    for(const [i,[u,v]] of [[6,5],[10,12],[13,8],[10,2]].entries()){
      if(i<3)hoop(pos(u,v,3),14*(data[i][1]-data[i][0]),1.35,c[i],[0,1,0]);
      rod(pos(u,v,2),pos(u,v,15),6,"ceramic");ball(pos(u,v,17),5,c[i]);
      for(let n=0;n<3;n++)rod(pos(u+.8*cos(n*tau/3),v+.8*sin(n*tau/3),2),pos(u,v,12),1.2,"chrome");
    }
    const [u,v,z]=pos(x,y);
    if(px)rod(pos(x,y,2),pos(10,2,2),1,"ray");
    rod(pos(x,y,3),pos(x,y,51),2,"chrome");ball(pos(x,y,4),6,"red");
    prism([[u,v-50],[u+25,v-44],[u,v-36]],z,2,"red");
    k.pad("震央の位置を示す旗",pos(x,y,4),"epicentre",plateMap(35,29,269,211,(a,b)=>pos((a-22)/13,(b-16)/13,4)));
    box([396,153,0],134,50,220,"slate");
    if(mode>=0){
      const at=(t,d,depth=117)=>[340+6*t,depth,31-14*d],origin=h-2*distance;
      box([394,124,-32],123,5,139,"dark");
      for(let i=0;i<=18;i++)rod(at(i,0,120),at(i,9,120),.92,"slate");
      for(let i=0;i<=9;i++)rod(at(0,i,120),at(18,i,120),.92,"slate");
      for(const [i,[a,b]]of data.entries()){
        const d=b-a;
        hoop(at(a,d),2.2,.85,c[i],[0,1,0]);ball(at(b,d),2.4,c[i]);
      }
      for(let f=1;f<=2;f++){
        const lo=max(0,-origin/f),hi=min(9,(18-origin)/f);
        if(hi>lo)rod(at(origin+lo*f,lo),at(origin+hi*f,hi),1.3,f===1?"ray":"sun");
      }
      const d=Math.hypot(x-10,y-2);
      if(px&&d<=9)rod(at(0,d,119),at(18,d,119),.85,"chalk");
      rod(at(7,0,119),at(7,9,119),.8,"ray");
      const knob=at(h,distance,111);ball(knob,5.5,"brass");
      k.pad("D 地点の走時図",knob,"travel",plateMap(317,55,461,163,(a,b)=>at((a-317)/8,(163-b)/12,111)));
      box([386,124,73],99,5,53,"dark");
      if(open){
        k.path(sample(216,q=>[341+89*q,118,73-.6*signal(18*q,7,13)]),1.2,"ray");
        box([341+89*h/18,116,73],2,2,45,"sun");
      }
      rod([449,126,74],[449,111,74],11,open?"mint":"red");
      mark("D 地点の波形と照合",[449,111,74],"reveal");
      mark("地震観測点 D",pos(10,2,17));
      return;
    }
    box([396,125,-53],120,6,81,"dark");
    if(open){
      k.path(sample(146,z=>[342+108*z,118,-53-.9*signal(8+12*z,7,13)]),1.1,"ray");
      box([342+9*(h-8),116,-53],2,2,76,"sun");
    }
    for(let i=0;i<=12;i++){
      const x=342+9*i;
      box([x,125,33],1.5,6,i%4?6:12,"steel");
      if(open)rod([x,120,-87],[x,120,-19],.65,"slate");
    }
    rod([342,118,18],[450,118,18],3,"chrome");
    box([342+9*(h-8),117,18],14,18,18,"brass");
    slide("D 地点の S 波到着時刻",[342+9*(h-8),108,18],"forecast",[[342,108,18,316,156],[450,108,18,460,156]]);
    rod([396,128,72],[396,115,72],15,open?"mint":"red");
    mark("D 地点の波形と照合",[396,115,72],"reveal");
    mark("地震観測点 D",pos(10,2,17));
  });

  solid("string-harmonic-spectrum",(k,[pluck,pickup,mode,dual=0,polarity=1])=>{
    const {box,rod,path,prism,mark}=k;
    k.view(18,21,[234,126,0],454);
    k.baseplate(237,210,438,145);
    const pair=k.final&&dual>=0,probe=pickup;
    if(pair)pluck=pickup=k.prior[1]?.[0]||4;
    const x=60+60*pluck,r=60+60*pickup;
    box([240,173,-6],402,68,106,"wood");
    for(let j=0;j<=6;j++)box([60+60*j,138,-6],1.5,2,77,"brass");
    for(const p of [60,420]){
      box([p,120,0],13,38,69,"steel");
      rod([p,105,-37],[p,105,37],6,"brass");
    }
    for(const j of [2,3]){
      const c=j===2?"ray":"uv";
      path(sample(64,t=>[60+360*t,87+17*sin(PI*j*t),-18]),1.3,c);
      for(let i=1;i<j;i++)k.ball([60+360*i/j,87,-18],4,c);
    }
    path([[60,100,0],[x,62,0],[420,100,0]],1.9,"sun");
    box([r,124,0],24,19,62,"dark");rod([r,114,0],[r,101,0],6,"chrome");
    rod([r,125,31],[r,125,51],4,"chrome");
    rod([60,35,-9],[420,35,-9],3,"steel");
    rod([60,126,31],[420,126,31],3,"steel");
    for(const [y,z] of [[35,-5],[126,35]]){
      const ticks=[];
      for(let j=0;j<=24;j++){
        const u=60+15*j;
        ticks.push([u,y,z],[u,y-(j%4?5:11),z],[u+1,y,z]);
      }
      path(ticks,1,"chalk");
    }
    for(const p of [60,420])rod([p,35,-9],[p,108,-9],3,"chrome");
    box([x,36,-4],35,16,25,"slate");prism([[x-12,43],[x+12,43],[x,64]],0,5,"mint");
    if(pair){
      const p=[dual?60+60*probe:450,dual?(polarity===1?91:126):108,59];
      // The second pickup sits in either of two connector rails. The
      // lower rail swaps the leads; the sample position is its projection.
      for(const y of [91,126]){
        rod([60,y,53],[420,y,53],3.6,"chrome");
        rod([26,y,53],[43,y,53],2.1,"chalk");
        if(y===91)rod([34,y-9,53],[34,y+9,53],2.1,"chalk");
        for(let v=1;v<=23;v++)box([60+15*v,y+6,54],1.9,v%4?5:10,3,"slate");
      }
      box(p,25,18,17,"brass");disc(k,[p[0],p[1],68],5,"dark",5);
      if(dual){
        path([[p[0],p[1],49],[p[0],104,32],[p[0],104,10]],2.4,"brass");
        rod([p[0],100,10],[p[0],111,10],5,"chrome");
      }
      k.pad("Bの位置と極性",p,"coil",plateMap(65,70,450,146,(u,v)=>[u,91+35*(v-89)/38,59]));
      const pos=(p[0]-60)/60;
      for(let j=1;j<=5;j++){
        const a=sin(j*pluck*PI/6),b=dual?polarity*sin(j*pos*PI/6):0,x=39+j*73;
        box([x,173,53],66,54,6,"dark");
        box([x,173,57],65,1.7,2,"chrome");
        for(const [h,v]of [a,b,a*(a+b)/2].entries())
          if(abs(v)>1e-8)box([x-17+17*h,173-11.5*v,59],11,23*abs(v),3,["ray","sun","glow"][h]);
      }
      mark("弦を弾くピック",[x,53,3]);mark("固定ピックアップ A",[x,116,19]);
      return;
    }
    for(let j=1;j<=5;j++){
      const response=abs((mode===2?1:sin(j*pluck*PI/6))*(mode===1?1:sin(j*pickup*PI/6)));
      const A=response<1e-10?0:response;
      box([54+52*j,173,50],32,53,5,"dark");
      box([54+52*j,197-24*A,53],22,48*A,3,j===2||j===3?"laser":"glow");
      box([54+52*j,198,54],28,1.75,2,"steel");
    }
    k.slide("弦を弾くピック",[x,53,3],"plectrum",[[75,53,3,75,40],[405,53,3,405,40]]);
    k.slide("可動ピックアップ",[r,118,19],"pickup",[[75,118,19,75,124],[405,118,19,405,124]]);
    box([444,99,13],27,145,28,"slate");
    for(const y of [40,82,124])rod([444,y,25],[444,y,31],8,"steel");
    const y=[82,40,124][mode];
    rod([444,y,31],[444,y,48],7,"brass");
    path([[444,y,48],[444,y,68],[444,173,68],[391,173,68],[391,173,50]],3,"copper");
    k.slide("はじく位置、両方、集音位置の端子を切り替える",[444,y,48],"lead",[[444,40,48,450,40],[444,124,48,450,124]]);
  });

  solid("noise-barrier",(k,[p,q,top,miss,f,wire,...stroke])=>{
    const {box,ball,rod,mark,path}=k;
    k.view(8,18,[238,126,0],479);
    box([240,211,0],456,13,156,"slate");
    const X=u=>40+20*u,h=top?4:2,swap=k.final&&stroke[0]===1;
    for(const j of sides)box([240,202,69*j],451,6,14,"steel");
    for(let j=2;j<=18;j++)box([X(j),204,0],17,1.5,4,"chalk");
    if(k.final)for(const x of [180,300])box([x,204,0],4,1,133,"hot");
    for(const [i,sign] of sides.entries()){
      const x=240+sign*200,z=sign*30;
      // An open ground floor keeps the axle eyelet visible at both
      // ends of the 20 m line, including a view from the opposite side.
      box([x+13*sign,90,0],24,115,113,"dark");
      box([x+19*sign,176,z],9,58,21,"slate");
      for(let j=0;j<3;j++)for(const t of sides)box([x,51+37*j,t*30],2,21,24,"water");
      if(k.final||i){
        rod([x,115,-z],[x-sign*6,115,-z],10,"steel");ball([x-sign*5,115,-z],7,"sun");
      }
      if(!k.final&&i)continue;
      const car=x-sign*33,c=i?"sun":"ray",hz=k.final?(!!i===swap?680:1200):f;
      box([car,184,z],46,18,25,i?"brass":"blue");box([car,170,z],28,11,22,"steel");
      for(const dx of sides)wheel(k,car+13*dx,196,z+11,8);
      if(k.final){
        // Change the tone with roof cartridges. Both calibrated outlets
        // stay at axle height, the exact origins of the measured paths.
        const long=hz===680;
        box([car,157,z],long?28:17,11,21,long?"brass":"slate");
        for(let j=-1;j<=1;j++)box([car+6*j,157,z+11],1.8,8,1,"chrome");
        path([[car,157,z+10],[x,170,z+10],[x,195,z]],1.6,"dark");
        rod([x+6*sign,195,z],[x,195,z],2.5,"brass",6.5);
        if(long){
          k.hoop([x,195,z],7.1,1.45,"glow",[1,0,0]);
          k.slide("低音の音源カード",[car,157,z],"horn",[[73,157,-30,56,170],[407,157,30,424,170]]);
        }
      }
      const d=i?20-max(p,q):min(p,q),blocked=h>.5+.2*d,cap=[X(i?20-d:d),205-20*h,z];
      // The cord is tied to the axle-side eyelet, not an arbitrary
      // point in empty space next to the car.
      rod([car,183,z],[x,195,z],2,"steel");
      k.hoop([x,195,z],6.6,2.2,"brass");
      const source=[x,195,z],window=[480-x,115,z],extra=blocked?Math.hypot(d,h-.5)+Math.hypot(20-d,4.5-h)-Math.hypot(20,4):0;
      // A dashed straight distance is a geometric comparison, not a
      // beam crossing a solid wall. Only a measured cord goes over it.
      if(blocked){
        const direct=t=>[source[0]+(window[0]-source[0])*t,195-80*t,z];
        for(let j=0;j<24;j++)rod(direct(j/24),direct((j+.58)/24),1.5,"steel");
      }else rod(source,window,2.2,"laser");
      if(wire&&blocked){
        path([source,cap,window],2.45,c);ball(cap,4.6,c);
      }else if(!k.final&&stroke.length){
        const points=[source];
        for(let j=0;j<stroke.length;j+=2)points.push([stroke[j],stroke[j+1],z]);
        path(points,1.4,"laser");
      }
      const m=i?355:125;
      rod([x,54,-41],[m,54,-41],3,"steel");
      box([m,54,-32],139,29,24,"dark");
      box([m,54,-19],112,9,4,"steel");
      const value=wire?min(1,extra*hz/340):0;
      if(value)box([m-56*(1-value),54,-16],112*value,8,3,c);
      box([m,54,-13],2,20,2,"chalk");
      for(const side of sides)box([m+28*side,63,-14],1.7,5,2,"steel");
      if(!k.final){
        rod([55,54,-20],[55,54,-8],11,"steel");
        rod([55,54,-8],[55,54,-3],9,hz===680?"blue":"brass");
        mark("試験音を切り替える",[55,54,-3],"tone");
      }
    }
    if(!k.final){
      box([240,165,0],12,80,122,"slate");
      for(const y of [125,145,165,185])box([240,y,0],15,4,122,"brass");
      k.pad("測定用の糸",[40,195,-30],"cord",plateMap(22,22,462,209,(x,y)=>[x,y,-30]));
      mark("受音側の窓",[435,115,-30]);
      return;
    }
    for(const [i,d] of [p,q].entries()){
      const x=X(d),y=185-(top===i+1?40:0),mat=i?"blue":"brass";
      box([x,y,0],11,40,122,mat);
      if(y===185)box([x,203,0],18,5,127,"dark");
      for(const j of sides)box([x,y,j*59],16,40,6,"chrome");
      for(let a=0;a<3;a++)box([x+6,y+11*(a-1),0],1,3,115,"slate");
      if(!top){
        for(const s of sides)rod([x+8*s,164,56],[x+8*s,125,56],.85,"haze");
        rod([x-8,125,56],[x+8,125,56],.85,"haze");
      }
      const handle=abs(p-q)===1?(i?201:165):y;
      rod([x,handle,59],[x,handle,69],5.5,mat);
      rod([x,handle,66],[x,handle,70],3,"dark");
      k.pad(i?"青い防音板":"黄色い防音板",[x,handle,57],i?"b":"a",plateMap(48,85,432,213,(x,y)=>[x,y,57]));
    }
  });

  solid("resonance-tube-sound-speed",(k,[a,b,c,d,v,e,L,on,mode=0,gap=32,row=0])=>{
    const {box,ball,rod,slide,path}=k;
    const slots=[a,b,c,d],lengths=[18,23,98,123];
    if(!k.final){
      k.view(12,22,[239,121,0],468);
      k.baseplate(240,225,451,103);
      box([240,118,-17],443,206,21,"wood");box([240,118,-4],431,195,6,"slate");
      const X=i=>177+114*(i%3),Y=i=>i<3?67:129;
      for(let i=0;i<6;i++){
        const x=X(i),y=Y(i),mat=i<3?"mint":"brass";
        box([x,y,1],97,47,4,"dark");
        box([x,y+21,5],98,5,10,mat);
        if(!(i%3)){
          path([[45,y-21,8],[45,y+3,8],[57,y+9,8],[69,y+3,8],[69,y-21,8]],3,mat);
          rod([57,y+9,8],[57,y+23,8],3,mat);
          for(let j=0;j<(i?5:4);j++)box([82+6*j,y,3],3,16,4,mat);
        }
        if(i<3)for(let j=0;j<=i;j++)ball([x+12*j-6*i,30,5],4,"steel");
      }
      box([240,218,4],425,4,24,"steel");
      const tile=(x,y,size,color)=>{
        box([x,y,10],82,34,8,"ceramic");
        box([x,y-10,15],70,4,2,color);
        box([x-33+.27*size,y+8,15],.54*size,6,2,"dark");
        for(let j=1;j<=4;j++)box([x-33+13.5*j,y+2,15],1.4,4,2,"steel");
      };
      tile(X(4),Y(4),58,"brass");
      for(const side of sides)rod([X(4)+36*side,Y(4),11],[X(4)+36*side,Y(4),17],3,"chrome");
      slots.forEach((i,j)=>{
        const x=i<0?78+108*j:X(i),y=i<0?200:Y(i);
        tile(x,y,lengths[j],i<0?"steel":i<3?"mint":"brass");
        k.pad(lengths[j]+" cm",[x-26,y,16],"tag"+j,plateMap(25,38,452,206,(a,b)=>[a,38+(b-38)*162/168,16]));
      });
      return;
    }
    k.view(-15,17,[233,125,0],456);
    k.baseplate(239,214,438,142);
    box([236,81,-44],416,121,20,"slate");
    for(const [i,x] of [[0,96],[1,198],[2,300]]){
      box([x,41,-32],84,25,5,"dark");
      for(const j of [0,1]){
        const q=i+3*j,s=q===4?58:lengths[slots.indexOf(q)];
        if(s)box([x-34+.27*s,36+j*10,-28],.54*s,4,3,j?"brass":"mint");
      }
    }
    if(mode>=0){
      const point=(x,y)=>[x,77+(y-101),-10];
      for(let i=0;i<2;i++){
        const Y=77+28*i;
        rod([52,Y,-27],[252,Y,-27],3,"chrome");
        for(let t=0;t<=25;t++)box([52+8*t,Y-4,-22],1.4,t%5?4:10,2,"chalk");
        if(mode){
          const d=clamp(v*50/(i?425:340)-30,0,25)*8;
          box([52+d/2,Y,-18],d,5,3,i?"sun":"glow");
        }
      }
      const x=52+8*(gap-30),y=77+28*row;
      path([[52,y,-11],[52,y-10,-11],[x,y-10,-11],[x,y,-11]],2.5,"blue");
      box([x,y,-10],13,13,12,"blue");
      k.pad("二つの振動数を比べるコンパス",[x,y,-10],"dividers",plateMap(40,85,264,143,point));
    }
    for(const [l,r,t,key,label,mat] of [[56,245,(v-300)/90,"velocity","音速の推定値","blue"],[292,454,e/12,"end","開口端補正","brass"]]){
      if(mode>=0&&key==="velocity")continue;
      const x=l+(r-l)*t;
      rod([l,92,-22],[r,92,-22],3,"chrome");
      for(let j=0;j<=6;j++)box([l+(r-l)*j/6,78,-29],2,10,2,"steel");
      box([x,92,-22],16,20,15,mat);
      slide(label,[x,92,-14],key,[[l,92,-14,l,110],[r,92,-14,r,110]]);
    }
    const X=67+3.3*L,power=1/(1+240*sin(PI*(L-73)/50)**2);
    for(const x of [109,346]){
      rod([x,212,16],[x,177,16],6,"steel");
      k.hoop([x,158,16],22,3,"brass",[1,0,0]);
    }
    k.lathe([67,158,16],[[21,0],[21,330]],"glass",[1,0,0]);
    box([314.5,194,30],179,17,19,"dark");
    for(let j=0;j<=10;j++)box([232+16.5*j,194,41],2,j%2?7:14,2,"chalk");
    rod([X,158,36],[X,193,42],2,"blue");
    k.prism([[X-6,182],[X+6,182],[X,195]],44,3,"sun");
    for(const x of [67,397])k.hoop([x,158,16],21,2,"chrome",[1,0,0]);
    rod([X,158,16],[431,158,16],4,"steel");
    rod([X-5,158,16],[X+5,158,16],19,"blue");
    rod([431,158,16],[443,158,16],16,"dark");
    slide("閉端のピストン",[X,158,35],"piston",[[232,158,35,28,171],[397,158,35,428,171]]);
    if(mode>=0&&e){
      const edge=67-1.65*e;
      rod([edge,136,37],[67,136,37],1.5,"sun");
      rod([edge,130,37],[edge,142,37],1.8,"sun");
    }
    box([50,166,16],23,94,46,"dark");
    rod([59,158,16],[63,158,16],18,"steel",14);rod([63,158,16],[65,158,16],12,"rubber");
    rod([50,119,16],[50,108,16],8,on?"mint":"red");
    k.mark("340 Hz の音源を入れる",[50,108,16],"tone");
    if(on)path(sample(120,z=>[67+(X-67)*z,158-15*sqrt(power)*sin(PI*(1-z)*L/50),18]),1.75,"glow");
    for(let j=0;j<6;j++)box([372+10*j,53-2*j,-30],6,8+4*j,4,on&&power*6>j?"glow":"dark");
  });

  solid("ripple-tank",(k,[t,r,kind,gap,speed=8,bearing=PI,...stroke])=>{
    const {box,rod,arrow,path,mark}=k;
    k.view(12,50,[240,136,6],482);
    const bottom=187,level=122,shallow=65*(speed/12)**2;
    box([240,bottom+4,0],452,8,202,"dark");
    box([240,(bottom+level)/2,-41],446,bottom-level,82,"water");
    box([240,bottom-(65-shallow)/2,48],446,65-shallow,96,"slate");
    box([240,level+shallow/2,48],446,shallow,96,"water");
    for(const j of sides){
      const z=j>0?97:-83;
      box([240,151,z],449,80,4,"glass");
      box([240+224*j,151,7],5,80,184,"glass");
      rod([16,111,z],[464,111,z],2,"chrome");
      for(const x of [22,458])box([x,198,z],24,7,18,"rubber");
    }
    const V=(x,y,h=3)=>[x,level-h,y-96];
    rod(V(18,96),V(462,96),1.35,"chalk");
    if(!k.final){
      box([240,151,0],446,81,3,"glass");
      for(const [i,d] of [12*t/20,speed*t/20].entries()){
        const y=i?136:51,x=46+d*30,c=i?"glow":"ray";
        box(V(31,y,13),26,33,39,"dark");
        box(V(43,y,3),6,25,60,"brass");
        rod(V(30,y,14),V(46,y,14),4,"steel");
        // A single raised wavefront with sloping shoulders. Three
        // parallel bright bars looked like three different crests.
        rod(V(x,y-29,7),V(x,y+29,7),3.1,c);
        for(const s of sides){
          if(x+9*s<46)continue;
          rod(V(x+9*s,y-29,1),V(x+9*s,y+29,1),1.45,"haze");
          for(const d of sides)rod(V(x,y+d*29,7),V(x+9*s,y+d*29,1),1.15,c);
        }
        k.ball(V(x,y,8),5.4,c);
        if(x>56)arrow(V(46,y,6),V(x,y,6),1.55,c);
        for(let j=0;j<=11;j++)box(V(46+j*30,y+33),1.9,2,j%3?7:12,"chalk");
        const xx=432;
        rod([xx,bottom-(i?65-shallow:0),y-96],[xx,level,y-96],3.1,"steel");
        for(let j=1;j<=(i?Math.floor(9*(speed/12)**2):9);j++)box([xx,level+j*65/9,y-96],12,1.6,4,"chalk");
      }
      for(let j=0;j<7;j++)rod(V(226,19+9*j,5),V(226,24+9*j,5),1.15,"chalk");
      for(const i of [0,1]){
        const y=i?136:51,step=i?1.5*speed:18,stop=v=>[...V(46+step*v,y,8),46+step*v,y];
        k.slide(i?"浅い水路の波の山で再生位置を動かす":"深い水路の波の山で再生位置を動かす",V(46+step*t,y,8),"crest"+i,[stop(0),stop(18)]);
      }
      mark("1波長",V(226,20,6));
      const height=v=>level+65*(v/12)**2;
      rod([426,level+11,101],[426,level+53,101],3,"chrome");
      for(const v of [6,8,10])rod([418,height(v),101],[434,height(v),101],1.8,"chalk");
      rod([426,height(speed),66],[426,height(speed),110],4,"brass");
      disc(k,[426,height(speed),111],8,"hot",6);
      k.slide("浅い側の底板を上下する",[426,height(speed),111],"floor",[6,8,10].map(v=>[426,height(v),111,425,112+72*(v/12)**2]));
      k.atlas?.(0,2,1,3);
      return;
    }
    const a=152,b=308,R=13*r,angle=Math.asin(r/12);
    const fronts=(theta,below)=>{
      const m=Math.tan(theta);
      for(let i=-1;i<5;i++){
        const h=a+156*i,p=max(19,below?h-94/m:h),q=min(461,below?h:h+81/m);
        if(p<q)rod(V(p,96+(h-p)*m),V(q,96+(h-q)*m),1.75,below?"glow":"ray");
      }
    };
    fronts(rad(30),false);
    box(V(221,15,20),44,30,28,"dark");
    rod(V(221,15,14),V(239,46,9),4,"chrome");
    rod(V(209,63,5),V(266,30,5),4.5,"brass");
    arrow(V(107,18,8),V(a,96,8),2,"ray");
    for(let i=0;i<=28;i++)box(V(48+13*i,92,4),1.3,1.5,i%4?5:8,"chalk");
    path(sample(44,s=>V(a+R*cos(PI*s),96+R*sin(PI*s),5)),1.7,"sun");
    const tip=[a+R*cos(bearing),96+R*sin(bearing)],mid=[(tip[0]+a)/2,(tip[1]+96)/2];
    rod(V(...tip,8),V(a,96,8),2.3,"brass");
    const joint=26+sqrt(52**2-(R/2)**2);
    for(const [u,v] of [tip,[a,96]]){
      rod(V(u,v,7),V(u,v,26),3.4,"steel");
      rod(V(u,v,26),V(...mid,joint),3.6,"brass");
    }
    rod(V(...mid,joint-5),V(...mid,joint+8),5,"dark");
    for(const p of [a,b])k.ball(V(p,96,8),5.2,"sun");
    k.ball(V(...tip,8),5.2,"sun");
    if(kind===5){
      if(r===speed*t/20)fronts(angle,true);
      else{const dx=min(156,94/Math.tan(angle));rod(V(b,96,8),V(b-dx,96+dx*Math.tan(angle),8),1.5,"laser");}
      const p=a+R*sin(angle),y=96+R*cos(angle);
      arrow(V(a,96,8),V(p,y,8),2,"sun");
      k.ball(V(p,y,8),3,"chalk");
      if(r===speed*t/20)arrow(V(p,y,8),V(p+32*sin(angle),y+32*cos(angle),8),2.1,"glow");
    }else if(stroke.length){
      const pts=[V(b,96,8)];
      for(let i=0;i<stroke.length;i+=2)pts.push(V(stroke[i],stroke[i+1],8));
      path(pts,1.8,"laser");
    }
    k.pad("コンパス",V(...tip,8),"compass",plateMap(58,96,246,190,(x,y)=>V(x,y,8)));
    k.pad("B から波面を描く",V(b,96,8),"front",plateMap(18,15,462,191,(x,y)=>V(x,y,8)));
    mark("点 A",V(a,96,8));
  });

  solid("sound-interference",(k,[a,b,phase,observed,mode=0,peak])=>{
    const scan=!k.final&&mode>=0;
    if(scan&&peak==null)b=a;
    const live=k.final&&mode>=0,p=mode?phase:4;
    if(live)phase=-p/4;
    const {box,ball,rod,path,hoop,mark}=k;
    if(scan)k.view(15,16,[240,120,17],465);
    else k.view(24,15,[240,116,0],460);
    k.baseplate(240,217,440,135);
    for(const j of sides){
      const x=240+180*j;
      box([x+j*19,145,0],26,143,84,"slate");
      rod([x+j*25,116,0],[x,116,0],20,"steel",36);
      rod([x,116,0],[x-j,116,0],33,"dark");
      hoop([x-j,116,0],35,3,"brass",[1,0,0]);
      rod([x,116,0],[x-5*j,116,0],14,"chrome",6);
      rod([x+j*18,26,0],[x+j*18,73,0],4,"steel");
    }
    rod([43,26,0],[437,26,0],4,"chrome");
    rod([57,192,0],[423,192,0],5,"chrome");
    for(const y of [26,192])for(let i=1;i<12;i++){
      const x=60+30*i;
      k.beam([x,y,3],[x,y+(y===26?1:-1)*(i%2?8:13),3],2.7,1.7,"chalk");
    }
    for(const j of sides){
      const on=j===1&&(live?p>0&&p<8:phase);
      disc(k,[240+198*j,85,44],5.4,on?"sun":"glow",3);
    }
    if(live)path(sample(144,t=>[60+360*t,116-27*cos((6*t-3+phase/2)*PI),0]),1.2,"haze");
    if(scan){
      box([240,194,74],333,58,9,"dark");
      for(let i=1;i<=11;i++)box([60+30*i,218,79],1.5,6,1,"steel");
      const ink=t=>[60+30*t,214-37*abs(sin(PI*(t-6)/2)),81];
      if(peak>a)path(sample(96,j=>ink(a+(peak-a)*j)),1.6,"glow");
      rod([60+30*b,225,85],ink(b),1.1,"chrome");
      ball(ink(a),3.3,"blue");ball(ink(b),3.7,"sun");
    }else path(sample(144,t=>[60+360*t,116+27*cos((6*t-3+phase/2)*PI),0]),2,"glow");
    for(const [i,t] of [a,b].entries()){
      const x=60+30*t,y=i?192:26,s=i?1:-1,loud=abs(cos(PI*(t-6+phase)/2))>.5;
      box([x,y,0],26,19,34,i?"violet":"blue");
      rod([x,y,0],[x,116+17*s,0],2.7,"brass");
      ball([x,116+13*s,0],7,"steel",11,7);
      for(const d of [-3,3])rod([x,115+13*s+d,0],[x,117+13*s+d,0],7.4,"dark");
      disc(k,[x,y,18],5,loud?"sun":"rubber",3);
      rod([x-7,116,10],[x+7,116,10],1.7,loud?"sun":"steel");
      if(live){
        const level=abs(cos(PI*(t-6+phase)/2));
        box([x,60+110*i,23],35,8,5,"dark");
        box([x-16+16*level,60+110*i,26],32*level,5,2,i?"sun":"ray");
        if(!i)k.slide("座席を対称に動かす連結棒",[x,y,19],"rack",[[90,y,19,90,61],[390,y,19,390,61]]);
        else mark("マイク B",[x,y,19]);
      }else if(scan&&i){
        rod([x,191,12],[x,225,65],2,"steel");
        rod([x,225,65],[x,225,85],2,"steel");
        ball([x,225,85],5,"sun");
        k.slide("マイク B",[x,225,85],"listen",[90,390].map(x=>[x,225,85,x,169]));
      }else k.slide(i?"マイク B":"マイク A",[x,y,19],scan?"dock":i?"B":"A",[90,390].map(x=>[x,y,19,x,i?169:61]));
    }
    if(live){
      const x=424-25*p;
      k.hoop([438,85,46],12,1.2,"chrome");
      rod([438,85,48],[438+11*sin(p*PI/4),85-11*cos(p*PI/4),48],1.7,"chalk");
      for(let i=0;i<9;i++)box([424-25*i,207,72],2,i%2?5:11,2,"chalk");
      path([[420,136,0],[440,136,0],[440,188,52],[x,188,52],[x,220,52],[452,220,52]],5,"chrome");
      rod([x,188,52],[x,220,52],7,"brass");
      k.slide("右側の U 字遅延管",[x,204,57],"loop",[[224,204,57,224,209],[424,204,57,424,209]]);
      k.path([[60+30*a,26,-15],[60+30*a,70,-42],[240,110,-42],[60+30*b,149,-42],[60+30*b,192,-15]],2.1,"steel");
      rod([240,110,-48],[240,110,-31],9,"brass");
      return;
    }
    box([437,180,44],23,35,12,"dark");
    box([437,180,53],14,21,9,observed?"mint":"hot",0,0,phase?.34:-.34);
    mark("位相反転スイッチ",[437,180,57],scan?undefined:"phase");
  });

  solid("sound-vacuum",(k,[level,pad,record,g])=>{
    const {box,ball,rod,path,hoop,mark}=k;
    k.view(-12,15,[240,125,0],479);
    k.baseplate(238,214,431,189);
    rod([155,213,0],[155,201,0],101,"dark");hoop([155,199,0],91,5,"rubber",[0,1,0]);
    k.lathe([155,199,0],[[91,0],...sample(16,t=>[91*cos(t*PI/2),102+73*sin(t*PI/2)])],"glass");
    rod([155,20,0],[155,32,0],12,"brass");
    const edge=251-96*pad;
    for(let j=0;j<8;j++){
      const x=113+12*j;
      box([x,187,0],10,6,49,"brass");
      box([x,197,0],10,6,49,x>=edge-48?"rubber":"copper");
    }
    box([edge,192,0],96,5,53,"mint");
    for(let j=0;j<8;j++)box([edge-42+12*j,192,27],1.6,4,1,"dark");
    box([edge,192,32],15,12,9,"slate");
    k.slide("防振パッドの台座",[edge,192,37],"insulator",[[155,192,37,127,145],[251,192,37,223,145]]);
    rod([155,188,-13],[155,71,-13],5,"steel");
    k.lathe([155,119,0],[[36,0],[35,5],[28,12],[24,22],[22,33],[16,39],[8,41],[0,41]],"brass");
    hoop([155,119,0],36,4,"brass",[0,1,0]);
    rod([155,104,0],[162,133,0],2,"dark");ball([162,133,0],9,"copper");
    // Particle symbols fade below one symbol's share; the gauge
    // retains a full logarithmic decade per pump stroke.
    const count=16/10**level;
    for(let j=0;j<count;j++)ball([155+56*cos(2.4*j),65+6*j,54*sin(2.4*j)],3.1*Math.cbrt(min(1,count-j)),"ray");
    path([[240,175,0],[280,175,0],[280,138,0],[331,138,0]],6,"chrome");
    box([350,137,-15],106,149,82,"dark");
    gauge(k,349,105,29,40,1-level/4,"glow",4);
    // A spring-return plunger. One stroke removes nine tenths of the gas.
    rod([431,190,0],[431,101,0],23,"glass");
    rod([431,179,0],[431,158,0],19,"brass");
    rod([431,158,0],[431,88,0],5,"chrome");
    rod([404,88,0],[458,88,0],5,"brass");
    k.arrow([431,68,0],[431,20,0],2,"sun");
    path([[395,184,-6],[401,184,-6],[401,199,0],[431,199,0],[431,190,0]],4,"chrome");
    k.slide("ポンプのピストン",[431,88,0],"stroke",[[431,88,0,410,71],[431,21,0,410,20]]);
    k.prior.forEach(([step,pad],i)=>{
      const I=90*10**(-step)+(pad?.1:10),y=148+8*i;
      box([350,y,29],94,5,2,"slate");
      const scale=k.final?3.3:4.7;
      box([303+I*scale/2,y,31],I*scale,4,2,pad?"glow":"sun");
      if(k.final){
        const expected=(100-g/2)*10**-step+g/2*(1-.99*pad);
        box([303+expected*3.3,y,34],1.4,7,2,"chalk");
      }
    });
    // Exposed support contacts provide an additional path even in
    // vacuum. Display the measured total, without separating it into
    // the two terms the student has to infer.
    const total=90*10**(-level)+10-9.9*pad;
    box([350,201,28],95,12,4,"rubber");
    box([304+46*total/100,201,31],92*total/100,7,2,"glow");
    rod([333,179,27],[333,179,35],13,"brass");
    ball([366,179,28],6,record?"glow":"rubber");
    mark("背景音の記録ランプ",[333,179,35],"record");
    if(k.final||k.atlas){
      const start=71,x=start+8.5*(g??0);
      box([241,220,105],361,9,36,"slate");
      rod([start,213,105],[411,213,105],2,"steel");
      for(let i=0;i<=40;i++)box([start+8.5*i,214,105],1,1,i%5?8:15,"chalk");
      const estimate=(100-g/2)*10**-level+g/2*(1-.99*pad);
      box([304+92*estimate/100,201,35],1.7,11,2,"chalk");
      box([x,213,106],9,12,26,"mint");
      k.slide("固体伝搬音の推定値",[x,213,106],"bridge",[[start,213,106,44,212],[411,213,106,436,212]]);
    }
    if(level)mark("吸気弁",[155,21,0],"vent");
    k.atlas?.(0,1,2,3,["圧力計",[349,105,31]]);
  });

  solid("snell",(k,[x,d,glass,back,mode=0])=>{
    const live=k.final&&mode>=0,h=live?back||180:240;
    const {box,ball,rod,path,mark}=k;
    k.view(-17,13,[241,123,0],461);
    k.baseplate(240,220,453,142);
    const n=glass?1.5:1.33,angle=Math.atan((h-x)/80),b=Math.asin(sin(angle)/n),p=h+90*Math.tan(b);
    box([240,155,0],444,90,105,glass?"glass":"water");
    box([240,210,0],445,15,110,"slate");
    for(const j of sides)rod([18,110,52*j],[462,110,52*j],1.4,"steel");
    // Both angles are measured from one normal in the ray plane.
    // The two arcs follow opposite quadrants across the boundary.
    for(const s of sides){
      const tick=(i,r)=>[h+s*r*sin(rad(i)),110+s*r*cos(rad(i)),-1.6];
      const raised=(p,d)=>[p[0],p[1],p[2]+d];
      rod(tick(0,2),tick(0,76),2.05,"slate");
      rod(raised(tick(0,2),1.7),raised(tick(0,76),1.7),.81,"chalk");
      path(sample(32,t=>tick(90*t,56)),1.85,"slate");
      path(sample(32,t=>raised(tick(90*t,56),1.6)),.76,"chalk");
      for(let i=0;i<=90;i+=15)rod(tick(i,56),tick(i,i%45?49:45),1.55,i===45?"brass":"steel");
    }
    rod([30,30,-2],[230,30,-2],1.4,"steel");
    for(let j=0;j<=20;j++)box([30+10*j,25,-2],1.8,j%4?6:12,3,"chalk");
    for(const a of [24,451])k.stand(a,32,-61,219);
    rod([24,31,-61],[451,31,-61],4,"chrome");
    rod([x,31,-62],[x,31,-4],6,"steel");
    rod([x-11,31,-61],[x+11,31,-61],8,"brass");
    const tip=[x+20*sin(angle),30+20*cos(angle),0];
    emitter(k,[x,30,0],tip,"glow");
    // A weak reflection remains on the air side. Mirror the actual
    // incident unit vector in the interface; avoid a second line over
    // a normally incident ray or over the reverse-alignment exercise.
    if(!live&&abs(angle)>1e-6){
      const mirror=t=>[h+t*sin(angle),110-t*cos(angle),0];
      for(let i=0;i<3;i++)rod(mirror(4+13*i),mirror(12+13*i),1.35,"ray");
      k.arrow(mirror(43),mirror(55),1.55,"ray");
    }
    path([tip,[h,110,0],[p,200,0]],2.2,"glow");
    if(live){
      const s=n*sin(Math.atan((d-h)/90)),tir=s>1,upper=tir?0:h-80*Math.tan(Math.asin(s));
      const hit=tir?[2*h-d,200,1]:upper<18?[18,110-80*(h-18)/(h-upper),1]:[upper,30,1];
      path([[d,200,1],[h,110,1],hit],1.7,"sun");
      ball(hit,4,tir?"laser":"sun");ball([p,200,0],3.5,"glow");
      box([d,202,5],21,7,70,"dark");box([d,198,5],7,3,63,"brass");
      box([393,142,55],30,46,8,"dark");
      box([393,142,64],17,25,9,glass?"brass":"blue",0,0,glass?.4:-.4);
      rod([170,110,53],[280,110,53],2.5,"chrome");
      box([h,110,54],17,12,11,"blue");
      rod([h,110,51],[h,110,7],2,"blue");
      k.hoop([h,110,4],5.5,1.3,"brass");
      mark("媒質切り替え",[393,142,64],"medium");
      k.slide("境界の小孔",[h,110,58],"aperture",[[170,110,58,170,110],[280,110,58,280,110]]);
      k.slide("入射光源",[x,30,0],"align",[[30,30,0,30,30],[230,30,0,230,30]]);
      return;
    }
    if(!k.final){
      box([d,202,5],21,8,70,"dark");
      for(let j=0;j<=20;j++)box([240+10*j,207,54],1.9,j%4?7:13,3,"chalk");
      box([d,197,4],4,2,45,"blue");
      const hit=abs(d-p)<2;
      rod([d,197,24],[d,197,55],4.3,hit?"glow":"brass");
      box([d,206,56],4,13,4,hit?"glow":"brass");
      ball([p,198,0],3.8,"glow");
      k.slide("槽底の受光器",[d,197,16],"receiver",[[240,197,16,240,216],[440,197,16,440,216]]);
    }else{
      ball([303,198,0],6,"sun");
      if(back>0)path([[303,200,2],[240,110,2],[back,30,2]],1.7,"sun");
      box([44,153,55],29,42,8,"dark");box([44,153,61],17,27,8,glass?"brass":"blue",0,0,glass?.4:-.4);
      mark("媒質切り替え",[44,153,64],"swap");
      if(glass)ball([240,110,0],4,"sun");
      if(glass)k.pad("逆向き作図の起点",[303,200,2],"back",plateMap(18,10,462,215,(a,b)=>[a,b,2]));
    }
    k.slide("入射光源",[x,30,0],"lamp",[[30,30,0,30,30],[230,30,0,230,30]]);
  });

  solid("mirror",(k,[p,x,y,tool,drawn,h=60,mode=0])=>{
    const {box,rod,path,arrow,prism,mark}=k;
    k.view(-22,12,[239,120,0],440);
    opticalRail(k);
    mount(k,220,154);
    const pos=220-p;
    // Paraxial reference plane and a polished, parabolic section.
    // The vertex is on the axis y=134 and the focus lies at x=120.
    const edge=offset=>sample(24,t=>[220+offset-(76*(2*t-1))**2/400,58+152*t]);
    prism([...edge(1),...edge(8).reverse()],0,72,"slate");
    prism([...edge(-1),...edge(1).reverse()],0,68,"chrome");
    for(const z of [-34,34])path(edge(1).map(([a,b])=>[a,b,z]),1.5,"brass");
    box([220,204,28],224,11,4,"dark");
    for(let j=0;j<=20;j++)box([120+10*j,204,31],2,j%5?6:11,2,"chalk");
    box([pos,201,34],4,14,3,"sun");
    rod([60,134,0],[220,134,0],.75,"chrome");
    k.ball([120,134,0],4,"sun");
    mount(k,pos,134);arrow([pos,134,0],[pos,110,0],2.1,"sun");
    const compare=k.final&&mode>=0&&tool===2;
    if(!compare){
      path([[pos,110,0],[220,110,0],[58,148.88,0]],1.4,"glow");
      path([[pos,110,0],[220,134,0],[100,134+2880/p,0]],1.4,"glow");
    }
    const m=100/(100-p),q=p*m;
    if(tool===1){
      mount(k,220+q,144);
      box([220+q,102,0],6,144,96,"ceramic");
      box([220+q,30,0],9,4,99,"dark");
      box([220+q,174,0],9,5,99,"dark");
      mark("鏡の背後のスクリーン",[220+q,103,26]);
    }else if(compare){
      const px=drawn?x:292,py=drawn?y:43;
      rod([54,60,-10],[54,190,-10],2.1,"steel");
      rod([54,156,-10],[54,190,-10],3.6,"brass");
      for(const ey of h===60?[60]:[60,h]){
        const ym=ey+(134-24*m-ey)*166/(166+q),aim=ey+(py-ey)*166/(px-54),mat=ey===60?"glow":"sun";
        path([[pos,110,0],[220,ym,0],[54,ey,0]],1.5,mat);
        const slope=(ym-ey)/166,dx=slope<0?min(208,(ym-20)/-slope):208,end=ym+dx*slope;
        const dash=(v,a,b,w=dx)=>[220+w*v,a+(b-a)*v,0];
        for(let i=0;i<10;i++){
          rod(dash(i/10,ym,end),dash((i+.55)/10,ym,end),1.3,mat);
          if(drawn)rod(dash(i/10,aim,py,px-220),dash((i+.45)/10,aim,py,px-220),.9,"uv");
        }
        k.ball([220,ym,0],3.3,mat);
        if(drawn)k.hoop([220,aim,0],4.7,1.15,"uv");
      }
      box([54,h,-6],19,23,11,"steel");
      rod([43,h,0],[63,h,0],9.3,"slate");
      rod([63,h,0],[66,h,0],7.2,"water");
      k.slide("観察眼を上下に動かす",[54,h,8],"eye",[[54,60,8,54,60],[54,190,8,54,190]]);
      if(drawn)arrow([px,134,0],[px,py,0],2,"uv");
      rod([px,py,0],[px,py,16],2,"brass",4.5);
      k.hoop([px,py,16],7.3,1.8,"uv");
      k.pad("虚像の矢印の先を記す",[px,py,16],"pin",plateMap(238,22,435,140,(a,b)=>[a,b,16]));
    }else if(tool===2){
      for(let j=0;j<17;j++){
        const point=v=>[220+210*v,110-50.4*v,0];
        rod(point(j/17),point((j+.57)/17),1.1,"ray");
      }
      if(drawn){
        const mat=drawn===1?"uv":"laser";
        const proj=t=>[220+t*(x-220),134+t*(y-134),0];
        for(let i=0;i<12;i++)rod(proj(i/12),proj((i+.63)/12),1.4,mat);
        arrow([x,134,0],[x,y,0],2,mat);
      }
      k.pad("虚像の作図ペン",[220,134,3],"pen",plateMap(185,13,458,216,(a,b)=>[a,b,3]));
    }
    k.slide("物体の矢印の台座",[pos,185,17],"object",[[155,185,17,155,183],[190,185,17,190,183]]);
    mark("凹面鏡",[214,72,32],"screen");
    if(tool!==2){
      box([318,179,38],70,18,28,"slate");
      rod([293,166,38],[341,166,38],5,"violet");
      rod([293,166,38],[281,166,38],5,"chrome",.8);
      rod([331,166,38],[340,166,38],5.6,"brass");
      mark("作図ペンを取る",[318,170,38],"trace");
    }
  });

  function reversibleProjector(k,p,q,t,stop){
    const {box,rod,ball,path,hoop}=k;
    const {light,edge,signal}=kit.studio.exposedPupil(stop);
    const left=44,right=404,centre=284;
    const rev=p<q,a=rev?right:left,b=rev?left:right;
    k.view(-34,13,[224,118,0],446);
    opticalRail(k,15,435);mount(k,a,148);mount(k,b,174);
    lens(k,centre,110,60);
    // Only the two mounts are occupied. The lens and the seats remain
    // fixed; lamp and diffusing screen exchange functions at the seats.
    box([225,206,30],412,12,5,"dark");
    for(let j=-15;j<=9;j++)box([centre+16*j,206,33],1.7,j%5?6:11,2,"chalk");
    for(const x of [left,centre,right])box([x,199,36],4,11,3,x===centre?"chrome":x===a?"sun":"ray");
    rod([a-2,110,0],[a+2,110,0],34,"dark");
    hoop([a,110,0],36,3,"chrome",[1,0,0]);
    for(let i=0;i<8;i++){
      const v=rad(i*45);
      rod([a-4,110+30*sin(v),30*cos(v)],[a-4,110+35*sin(v),35*cos(v)],1.4,"chalk");
    }
    const at=v=>[a-6,110+35*sin(v),35*cos(v)];
    const knob=at(rad(t));ball(knob,5,"brass");
    const c=cos(rad(t)),u=sin(rad(t));
    const start=[a,110-16*c-10*u,16*u-10*c];
    const end=[b,110+(110-start[1])*q/p,-start[2]*q/p];
    const stencil=(x,d,mat)=>{
      const pt=(h,v)=>[x,110+d*(16*v*c+10*h*u),d*(10*h*c-16*v*u)];
      path([pt(-1,1),pt(-1,-1),pt(1,-1)],2.1+abs(d),mat);
      rod(pt(-1,0),pt(.45,0),2.1+abs(d),mat);
    };
    stencil(a-4,1,"sun");
    box([b,110,0],3,125,114,"dark");
    for(const j of sides){
      rod([b,110+62*j,-58],[b,110+62*j,58],2,"steel");
      rod([b,47,58*j],[b,173,58*j],2,"steel");
    }
    // Identical stencil coordinates on both faces of the ground glass.
    // Turning the camera around to the far side mirrors the view.
    if(light)for(const side of sides)stencil(b+side*2,-q/p,signal);
    const bars=Math.round(20*light);
    box([b-2,169,0],3,8,109,"slate");
    for(let i=0;i<20;i++)box([b-5,169,-48+5*i],3,5,3.6,i<bars?"glow":"rubber");
    // A knife at the pupil plane blocks rays all the way across the lens.
    // Draw a sparse fan for clarity. The meter integrates the circular area,
    // not a count of sample rays.
    box([centre,(35+edge)/2,0],2,edge-35,130,"slate");
    box([centre,35,0],16,9,144,"steel");
    for(const s of sides){
      rod([centre,35,67*s],[centre,172,67*s],2,"chrome");
      box([centre,110,67*s],6,2.5,6,"sun");
    }
    rod([centre,edge,-71],[centre,edge,71],2,"brass");
    box([centre,edge,71],14,10,11,"mint");
    for(let j=-5;j<=5;j+=2){
      const y=110+11*j,pass=y>edge;
      if(pass)path([start,[centre,y,0],end],1.1,j>0?"glow":"sun");
      else{
        rod(start,[centre,y,0],.9,"steel");
        ball([centre+(rev?1:-1),y,0],2.4,"laser");
      }
    }
    k.slide("文字板の台",[a,192,30],"reverse",[[left,192,30,55,183],[right,192,30,280,183]]);
    k.slide("文字の向き",knob,"type",sample(48,r=>[...at(tau*r),397+32*cos(tau*r),54+32*sin(tau*r)]));
    k.slide("遮光板",[centre,edge,74],"blade",[[centre,50,74,205,50],[centre,170,74,205,170]]);
    k.mark("投影面",[b,58,49]);
  }

  solid("lens",(k,[p,q,t,shade])=>{
    if(k.final&&shade!=null)return reversibleProjector(k,p,q,t,shade);
    const {box,ball,rod,path,hoop,mark}=k;
    k.view(-28,15,[235,126,0],423);
    const a=205-5*p,b=205+5*q,y=110+16*q/p,z=110+16*(q/10-1),c=cos(rad(t)),u=sin(rad(t));
    opticalRail(k,19,445);mount(k,a,149);mount(k,b,173);
    lens(k,205,110,61);
    box([225,206,30],414,13,5,"dark");
    for(let j=-17;j<=22;j++)box([205+10*j,206,33],1.9,j%5?6:12,2,"chalk");
    for(const x of [a,205,b])box([x,201,36],3,13,3,x===205?"chrome":"sun");
    rod([a-2,110,0],[a+2,110,0],34,"dark");
    hoop([a,110,0],36,3,"chrome",[1,0,0]);
    const knob=[a-3,110+35*u,35*c];
    for(let j=0;j<8;j++){
      const v=rad(j*45);
      rod([a-4,110+30*sin(v),30*cos(v)],[a-4,110+35*sin(v),35*cos(v)],1.35,"chalk");
    }
    ball(knob,5,"brass");
    box([b+4,110,0],6,144,132,"slate");
    box([b+1,110,0],2,135,124,"dark");
    for(const j of sides)rod([b,110+69*j,-65],[b,110+69*j,65],2,"steel");
    const F=(x,d,mat)=>{
      const thick=2+1.1*abs(d);
      const pt=(h,v)=>[x,110+d*(16*v*c+10*h*u),d*(10*h*c-16*v*u)];
      path([pt(-1,1),pt(-1,-1),pt(1,-1)],thick,mat);
      rod(pt(-1,0),pt(.45,0),thick,mat);
    };
    F(a-3,1,"sun");
    // Match the live view at the exact one-fifth-unit tolerance.
    // Integer arithmetic also keeps the (16,27) boundary stable.
    const sharp=abs(80*(p+q)-8*p*q)<=p;
    if(sharp)F(b-2,-q/p,"glow");
    else ball([b-2,(y+z)/2,0],1.8,"water",4+abs(y-z)/2,6+abs(y-z)/4);
    // Reference point on the illuminated card stays fixed while its
    // stencil rotates. Both incident rays start in the card plane.
    path([[a,94,0],[205,94,0],[b,z,0]],1.4,"glow");
    rod([a,94,0],[b,y,0],1.4,"uv");
    if(!sharp){
      rod([b-2,z,0],[b-2,y,0],1.25,"laser");
      ball([b-2,z,0],3,"glow");ball([b-2,y,0],3,"uv");
    }
    k.slide("可動の文字板",[a,144,0],k.final?"card":"objectRail",[[35,144,0,35,180],[145,144,0,145,180]]);
    if(k.final)k.slide("文字の向き",knob,"turn",sample(48,r=>[a-3,110+35*sin(tau*r),35*cos(tau*r),80+32*cos(tau*r),49+32*sin(tau*r)]));
    k.slide("投影面",[b,81,52],k.final?"screen":"screenRail",[[255,81,52,255,193],[430,81,52,430,193]]);
    mark("結像用の凸レンズ",[205,48,0]);
  });

  solid("lens-displacement",(k,[p,a,b,f,c=0,mode=0])=>{
    const {box,ball,rod,path,arrow,mark}=k;
    k.view(-34,12,[231,124,0],449);
    opticalRail(k);
    const x=v=>45+v*5,q=75-p,r=91+q,s=103+12*q/p,ok=abs(p*q/75-12)<.05;
    if(k.final&&b&&mode>=0){
      lens(k,x(p),103,51);
      const gap=abs(p-c),clear=gap>=5,sign=c<p?1:-1,end=x(p)+sign*40,head=clear?103:48;
      const r=clear?21*(1+8*(1/gap-1/12)):0;
      for(const pos of [45,420]){
        rod([pos,188,-31],[pos,27,-31],4,"steel");
        rod([pos,27,-31],[pos,27,0],4,"steel");
      }
      for(const [y,z]of [[29,0],[205,34]]){
        box([232.5,y,z],381,13,5,"slate");
        for(let j=0;j<=15;j++)box([x(5*j),y,z+3],2,j%3?7:12,3,"chalk");
      }
      for(const v of [a,b])box([x(v),200,41],6,19,9,"brass");
      box([x(c),29,3],25,16,20,"brass");rod([x(c),37,0],[x(c),head,0],2.2,"chrome");
      box([x(p),192,36],27,14,8,"blue");
      for(let j=-2;j<=2;j++){
        box([x(c+j),29,14],1.5,j?6:12,1,"chalk");
        box([x(p+j),192,41],1.5,j?6:12,1,"chalk");
      }
      ball([x(c),head,0],6,clear?"sun":"red");
      if(clear){
        rod([end,58,-10],[end,154,-10],3,"slate");
        for(const j of sides){
          const y=103+j*21,u=103+j*r;
          rod([end,y,-10],[end,y,-5],1.5,"steel");
          k.hoop([end,y,0],5,1.25,"chrome",[1,0,0]);
          path([[x(c),103,0],[x(p),y,0],[end,u,0]],1.55,"glow");
          ball([end,u,0],3.8,"glow");
        }
        box([232,196,66],117,22,9,"slate");
        box([232,196,71],2,16,1.5,"sun");
        for(const s of sides)box([232+s*45,196,71],2,7,1.5,"steel");
        disc(k,[232+clamp((r-21)*8,-50,50),196,73],4,"glow");
      }
      k.slide("点光源を動かす",[x(c),29,13],"bulb",[[45,29,13,45,29],[420,29,13,420,29]]);
      k.slide("検証用レンズ台を動かす",[x(p),192,40],"holder",[[85,192,40,85,188],[380,192,40,380,188]]);
      return;
    }
    mount(k,45,103);lens(k,x(p),103,51);
    arrow([45,103,0],[45,91,0],1.9,"sun");
    // The receiving surface is the 75 cm plane, including at the
    // limits of travel. Both rays pass through the thin-lens plane
    // before touching that surface; only one goes through its centre.
    box([426,114,0],9,185,120,"slate");
    box([422,114,0],3,184,110,"dark");
    for(const side of sides){
      rod([420,23,side*55],[420,205,side*55],2,"steel");
      rod([420,103,side*55],[420,103,side*11],1.1,"slate");
      rod([420,114+side*91,-55],[420,114+side*91,55],2,"steel");
    }
    path([[45,91,0],[x(p),91,0],[420,r,0]],1.65,"glow");
    rod([45,91,0],[420,s,0],1.6,"uv");
    if(ok)arrow([418,103,0],[418,r,0],2.35,"sun");
    else rod([419,r,0],[419,s,0],2.3,"laser");
    for(const [i,y] of [r,s].entries()){
      const z=i?12:-12;
      rod([419,y,0],[419,y,z],1.2,i?"uv":"glow");
      ball([419,y,z],3.7,i?"uv":"glow");
    }
    // The small image at p=60 is only three board units high. An
    // electronic split-image gauge on the screen frame magnifies the
    // difference in measured heights by 12, up to either scale limit.
    const yaw=rad(-34),panel=(u,y,d)=>[415+u*cos(yaw)+d*sin(yaw),y,78-u*sin(yaw)+d*cos(yaw)];
    rod([424,164,51],panel(0,164,-5),5,"steel");
    box(panel(0,164,0),66,53,12,"slate",0,yaw);
    box(panel(0,164,7),61,48,3,"dark",0,yaw);
    const dy=clamp(6*(r-s),-19,19);
    for(const side of sides){
      box(panel(side*13,164-side*dy,10),25.5,4,2,side<0?"glow":"uv",0,yaw);
      box(panel(side*28,164,10),3,2,2,"chalk",0,yaw);
      box(panel(0,164+side*18,10),1.8,7,2,"steel",0,yaw);
    }
    // Each fixed interval spans five centimetres. The short vernier
    // travels with the holder and resolves one-centimetre changes.
    box([232.5,205,31],381,13,4,"rubber");
    for(let n=0;n<=15;n++)box([x(5*n),205,34],2,n%3?7:12,3,"chalk");
    box([x(p),191,37],37,14,5,"blue");
    for(let n=-3;n<=3;n++)box([x(p+n),192,40],1.5,n?6:10,1,"chalk");
    k.prism([[x(p)-5,195],[x(p)+5,195],[x(p),205]],40,3,"sun");
    for(const pos of [a,b])if(pos){
      const u=x(pos);
      box([u,199,43],7,21,23,"brass");
      rod([u,200,46],[u,136,46],1,"sun");
    }
    box([421,28,-24],31,13,34,"dark");
    rod([420,25,-25],[420,14,-25],11,"brass");
    for(let i=0;i<2;i++)ball([422,24,14+20*i],5,(i?b:a)?"glow":"rubber");
    if(b){
      box([233,197,77],239,25,33,"slate");
      rod([133,184,78],[333,184,78],3,"steel");
      for(let i=0;i<=20;i++)box([133+10*i,197,94],1.8,i%5?6:14,2,"chalk");
      box([133+10*f,181,78],12,18,22,"hot");
      box([133+10*f,190,95],2.4,12,2,"sun");
      k.slide("焦点距離の推定スライダー",[133+10*f,181,88],"calc",[[133,181,88,133,26],[333,181,88,333,26]]);
    }
    k.slide("可動レンズ台",[x(p),156,0],"slider",[[85,156,0,85,188],[380,156,0,380,188]]);
    mark(!k.final&&(a>=30||b)?"物体側で撮り直す":"露光シャッター",[420,19,-25],"photo");
  });

  solid("diffraction",(k,[a,x,l,r,D=20])=>{
    const {box,ball,rod,hoop,mark}=k;
    k.view(-42,20,[228,132,0],455);
    opticalRail(k,27,452);
    const z=v=>5.1*v,opening=a/14,step=50*D/a,screen=175+10.5*D;
    for(const p of [63,175,screen])mount(k,p,p===63?110:168);
    emitter(k,[32,109,0],[117,109,0],"glow");
    rod([117,109,0],[174,109,0],2.2,"glow");
    for(const j of sides){
      const inner=j*opening/2;
      box([174,109,j*24+inner],6,107,48,"slate");
      box([170,109,j*1.4+inner],2,107,2.8,"chrome");
      for(const y of [57,161])rod([174,y,inner+j*48],[174,y,inner],3,"steel");
      rod([174,109,j*(48+opening/2)],[174,109,j*66],6,"brass");
    }
    box([174,165,0],11,7,114,"steel");
    box([screen+1,109,0],9,134,205,"dark");
    box([screen-5,152,0],2,12,190,"slate");
    for(let i=-18;i<=18;i++)box([screen-7,152,z(i)],1.5,i%4?5:10,1.5,"chalk");
    for(let j=-18;j<=18;j++){
      const m=PI*j/step,I=j===0?1:(sin(m)/m)**2;
      if(k.final&&(j<l||j>r))continue;
      if(I>.001)box([screen-5,108,z(j)],2,72,5,I>.7?"glow":I>.23?"mint":I>.065?"blue":I>.008?"slate":"dark");
    }
    if(k.final){
      // Keep the earlier, complete exposure as a thin comparison trace.
      k.path(sample(108,t=>{
        const u=36*t-18,m=2*PI*u/D,h=u===0?1:(sin(m)/m)**2;
        return [screen-8,143-65*h,z(u)];
      }),1.1,"chrome");
      if(l<r)for(const v of [l,r])rod([176,109,0],[screen-6,109,z(v)],.95,"haze");
    }else rod([176,109,0],[screen-24,109,z(x)],.95,"haze");
    rod([screen-17,167,-98],[screen-17,167,98],3,"chrome");
    if(k.final){
      if(r>l){
        box([screen-20,165,(z(l)+z(r))/2],6,7,z(r-l),"sun");
        for(const v of [l,r])rod([screen-20,165,z(v)],[screen-9,147,z(v)],1.7,"sun");
      }
      ball([screen-20,165,0],5,"mint");
      k.slide("露光範囲の走査ヘッド",[screen-20,165,0],"print",[[-18,24],[18,456]].map(([d,x])=>[screen-20,165,z(d),x,162]));
      const tip=t=>[174-23*cos(PI*t),109-23*sin(PI*t),76],p=tip((a-75)/125);
      rod([174,109,62],[174,109,73],26,"slate");
      hoop([174,109,73],26,1.8,"chrome");
      for(let i=0;i<=5;i++){
        const p=tip(i/5);
        rod([174+(p[0]-174)*.69,109+(p[1]-109)*.69,76],p,1.6,"chalk");
      }
      rod([174,109,76],p,2,"brass");ball(p,4,"hot");
      k.slide("スリットの調整ねじ",p,"slit",sample(30,t=>[...tip(t),40+250*t,209]));
    }else{
      rod([screen-18,170,z(x)],[screen-18,108,z(x)],2,"chrome");
      rod([screen-23,109,z(x)],[screen-7,109,z(x)],6,"brass");
      k.slide("受光素子",[screen-23,109,z(x)],"photodiode",[[-17,36],[17,444]].map(([v,x])=>[screen-23,109,z(v),x,160]));
      rod([301,187,35],[427,187,35],3,"steel");
      for(const d of [12,20,24])box([175+10.5*d,187,38],4,15,4,"chalk");
      box([screen,187,41],17,18,11,"brass");
    }
    mark("単スリット板",[174,89,20]);
    mark("レーザーヘッド",[95,110,0]);
    if(!k.final)k.slide("スクリーン台",[screen,187,46],"throw",[12,20,24].map(d=>[175+10.5*d,187,46,12*d,209]));
  });

  solid("polarization",(k,[p,q,inserted,mode=0])=>{
    const {box,ball,rod,hoop,mark}=k;
    k.view(-37,13,[241,122,0],433);
    opticalRail(k,29,453);
    const project=k.final&&inserted&&mode>=0;
    let I=1,last=0;
    for(const [i,v] of [0,p,q,90].entries()){
      const x=79+106*i,a=rad(v),active=i!==2||inserted;
      mount(k,x,155);
      hoop([x,105,0],51,4,active?"chrome":"slate",[1,0,0]);
      if(!active)hoop([x-3.6,105,0],52,1.8,"steel",[1,0,0]);
      if(!project&&(i===1||i===2)){
        // A seven-stop arc is fixed to the carrier, not to the film.
        const tick=(alpha,r)=>[x-6,105-r*sin(alpha),r*cos(alpha)];
        k.path(sample(18,t=>tick(t*PI/2,59)),2.5,"dark");
        for(let j=0;j<=6;j++)rod(tick(j*PI/12,54),tick(j*PI/12,j%3?61:65),1.55,"chalk");
        rod([x,157,0],[x,166,0],10,active?"brass":"dark");
      }
      if(active){
        const prev=last,light=I>1e-8;
        I*=cos(rad(v-last))**2;last=v;
        rod([x-2,105,0],[x+2,105,0],47,"glass");
        if(project&&(i===1||i===2)){
          const at=(t,d=49)=>[x-6,105-d*sin(t),d*cos(t)];
          const u=rad(prev),angle=2*a-u,start=at(u+PI),head=at(u),tip=at(angle);
          for(let j=0;j<12;j++){
            const t=u+j*PI/6;rod(at(t,48),at(t,j%3?54:58),1.3,"chrome");
          }
          rod(at(a+PI,42),at(a,42),1.3,"slate");
          if(light){
            rod(start,head,1.05,"steel");
            k.arrow(start,tip,2.5,"sun");
            rod(head,tip,1.95,"laser");
            ball(start,3.6,"mint");ball(head,3.1,"chalk");
          }
          ball(tip,6.5,"hot");
          const centre=i===1?154:328;
          k.slide(i===1?"1 枚目の電場を投影":"2 枚目の電場を投影",tip,i===1?"project1":"project2",sample(48,t=>[...at(t*tau),centre+65*cos(t*tau),107-65*sin(t*tau)]));
        }else{
          for(let offset=-30;offset<=30;offset+=15){
            const b=sqrt(46**2-offset**2);
            const at=t=>[x-3,105-offset*cos(a)-t*sin(a),t*cos(a)-offset*sin(a)];
            rod(at(-b),at(b),offset?1.5:2.7,offset?"slate":"sun");
          }
          const handle=[x-2,105-49*sin(a),49*cos(a)];
          if(i===1||i===2){
            ball(handle,7.5,"hot");
            rod(handle,[x-7,105-62*sin(a),62*cos(a)],2.5,"sun");
            k.slide(i===1?"中間偏光板 1":"中間偏光板 2",handle,i===1?"first":"last",sample(24,t=>[x-2,105-49*sin(PI*t/2),49*cos(PI*t/2),61+119*i+38*cos(PI*t/2),94-38*sin(PI*t/2)]));
          }
        }
      }
      if(I>.0001)rod([x,105,0],[i===3?448:x+106,105,0],4*sqrt(I),"glow");
      // Identical meters below each carrier report intensity. With a
      // missing film the light passes on without another projection.
      box([x,182,35],74,17,10,"dark");
      if(I>.0001)box([x-33+33*I,182,41],66*I,7,2,"glow");
      if(active)box([x,190,40],1.5,6,2,"chalk");
    }
    mount(k,42,105);emitter(k,[23,105,0],[62,105,0],"glow");rod([62,105,0],[79,105,0],4,"glow");
    mount(k,447,119);rod([446,105,0],[455,105,0],19,"dark");hoop([446,105,0],18,2,"chrome",[1,0,0]);
    if(I>.0001)ball([443,105,0],2,"glow",16*sqrt(I),16*sqrt(I));
    if(!project)mark("中間偏光板の差込口",[291,156,0],"insert");
    mark("出射光の受光器",[448,102,0]);
  });

  solid("dispersion",(k,[l,r,arms,mid=41,angle=0])=>{
    const {box,rod,path,prism,mark}=k;
    k.view(-22,15,[232,110,0],441);
    opticalRail(k,39,448);
    const y=a=>108+5.7*(a-46),d=k.final?10:8,w=116*Math.tan(rad(d/2));
    mount(k,62,121);emitter(k,[18,109,0],[103,109,0],"chalk");mount(k,135,157);
    prism([[135,43],[135-w,159],[135+w,159]],0,63);
    for(const z of [-31.5,31.5])path([[135-w,159,z],[135,43,z],[135+w,159,z]],1.4,"ray");
    rod([135,43,-31.5],[135,43,31.5],1.5,"chrome");
    box([135,159,0],2*w+6,5,67,"brass");
    // Four samples across a collimated entrance pupil. Intersect the
    // inclined faces before applying the lesson's thin-prism deviation.
    // Only the imaging lens maps that angle to the enlarged mask scale.
    rod([100,109,0],[105,109,0],10,"chrome");
    rod([105,109,0],[106,109,0],8,"chalk");
    lens(k,205,114,34);
    const apex=rad(d/2),slope=Math.tan(apex);
    const lines=k.final?[48,50,55,57]:[38,40,44,46];
    for(const [i,v] of lines.entries()){
      const n=1+v/(10*d),u=Math.tan(apex-Math.asin(sin(apex)/n));
      const a=109+4.4*(i-1.5),x=135-(a-43)*slope;
      const b=x+2*(a-43)*slope/(1-u*slope),exit=[b,a+(b-x)*u,0];
      const stop=[205,exit[1]+(205-b)*Math.tan(rad(v/10)),0];
      const c=["chalk","laser","ray","chalk"][i];
      path([[106,a,0],[x,a,0],exit],1.55,"chalk");
      rod(exit,stop,1.72,c);
      // The blind run reveals a spectral line only after an opening
      // passes it. No positions on the mask are marked in advance.
      if(!k.final)rod(stop,[310,y(v),0],1.8,c);
    }
    mount(k,314,181);mount(k,410,178);
    box([411,110,0],10,149,84,"dark");
    for(const z of sides){
      rod([409,35,z*42],[409,185,z*42],1.8,"steel");
      rod([314,22,z*39],[314,191,z*39],1.8,"chrome");
    }
    if(k.final&&!arms){
      const R=5.7*3.5,q=R*cos(rad(angle)),z=R*sin(rad(angle)),m=y(mid),r=5.7*9/16;
      const holes=sides.map(s=>[m+s*q,s*z]).sort((a,b)=>a[1]-b[1]);
      // Only subdivide the two small bands crossed by the holes.
      // The rest of the mask stays solid, with no translucent seams.
      let start=24;
      for(let i=0;i<84;i++){
        const h=24+2*i;
        if(!holes.some(([p])=>abs(p-h)<r))continue;
        if(h>start)box([314,(start+h)/2-1,0],5,h-start,76,"slate");
        let at=-38;
        for(const [p,t]of holes){
          if(abs(p-h)>=r)continue;
          const span=sqrt(r*r-(p-h)**2);
          box([314,h,(at+t-span)/2],5,2,t-span-at,"slate");at=t+span;
        }
        box([314,h,(at+38)/2],5,2,38-at,"slate");
        start=h+2;
      }
      if(start<192)box([314,(start+192)/2-1,0],5,192-start,76,"slate");
      for(let j=34;j<=58;j++)rod([309,y(j),38],[309,y(j),j%5?33:28],.95,"chalk");
      for(const [p,t]of holes){
        k.hoop([310,p,t],r+1,1.4,"brass",[1,0,0]);
        k.hoop([318,p,t],r+.6,1,"brass",[1,0,0]);
      }
      // A bearing on both sides makes the centre and the positive
      // handle legible from the source or from the receiving screen.
      for(const a of [309,318]){
        rod([a,m-.74*q,-.74*z],[a,m+.74*q,.74*z],1.35,"brass");
        k.ball([a,m,0],3.5,"mint");
      }
      k.hoop([308,m+q,z],r+2.5,1.2,"mint",[1,0,0]);
      for(const [i,u] of [48,50,55,57].entries()){
        const h=y(u),c=["chalk","laser","ray","chalk"][i];
        for(const [p,t]of holes)if(abs(h-p)<=r){
          rod([318,h,t],[406,h,t],1.6,c);box([405,h,t],3,5,9,c);
        }
      }
      // The sliding lever is outside the mask. A separate bearing on
      // the illuminated face turns the mask without shifting its centre.
      rod([360,24,44],[360,193,44],2.4,"steel");
      box([360,194,29],17,10,37,"slate");
      rod([360,24,44],[314,24,39],2.2,"steel");
      path([[360,m,44],[314,m,44],[314,m,37]],2.4,"brass");
      box([360,m,44],16,11,12,"mint");rod([360,m,50],[360,m,58],5,"brass");
      k.slide("2穴板の中心を動かす",[360,m,58],"centre",[38,55.5].map(v=>[360,y(v),58,230+16*(v-46),110]));
      k.slide("中心の周りで右穴を回す",[308,m+q,z],"arc",sample(36,t=>{
        const a=rad(-90+180*t);return [308,m+R*cos(a),R*sin(a),230+16*(mid-46)+56*cos(a),110-56*sin(a)];
      }));
      mark("頂角の小さなプリズム",[134,107,28]);mark("透過光のスクリーン",[407,117,37]);
      return;
    }
    for(const [i,u] of [l,r].entries()){
      const h=y(u),top=i?h:24,bot=i?190:h;
      box([314,(top+bot)/2,0],8,bot-top,76,"slate");
      rod([314,h,-38],[314,h,42],1.5,"brass");
      rod([314,h,42],[314,h,53],5,i?"blue":"mint");
      k.slide(i?"大偏角側の遮光板":"小偏角側の遮光板",[314,h,53],i?"right":"left",[34,58].map(v=>[314,y(v),53,230+16*(v-46),i?137:77]));
    }
    if(k.final){
      box([263,110,0],88,161,79,"dark");
      for(const x of [226,296])box([x,110,0],4,163,82,"steel");
      if(arms!==3){
        box([355,110,0],7,152,81,"slate");
        for(const j of sides)box([355,110,40*j],9,152,3,"brass");
      }
    }
    for(const [i,v] of lines.entries()){
      const c=["chalk","laser","ray","chalk"][i],h=y(v);
      if((!k.final||arms===3)&&v>=l&&v<=r){
        rod([315,h,0],[406,h,0],1.8,c);
        box([405,h,0],3,5,60,c);
      }
    }
    for(let j=34;j<=58;j++)rod([314,y(j),44],[j%5?319:325,y(j),44],.75,"chalk");
    rod([314,21,44],[314,195,44],2.5,"chrome");
    mark("頂角の小さなプリズム",[134,107,28]);
    mark("透過光のスクリーン",[407,117,37]);
  });

  solid("grating",(k,[d,a,seen,D=126,b=214,mode=0])=>{
    const {box,ball,rod,path,hoop,mark}=k;
    if(k.final&&mode>=0){
      k.view(-23,10,[235,125,0],442);
      k.baseplate(234,224,432,113);
      const x=70+D,slot=v=>70+17*(16-v/100),slope=w=>w/sqrt(d*d-w*w);
      box([37,210,0],29,23,35,"slate");
      emitter(k,[14,186,0],[48,186,0],"chalk");
      for(const j of sides)rod([48,186+1.5*j,0],[70,186+1.5*j,0],1.45,j>0?"laser":"uv");
      rod([70,216,-12],[70,186,-12],5,"steel");
      box([70,176,0],5,54,43,"glass");
      for(const j of sides)box([70,176,21*j],7,57,3.5,"brass");
      for(let j=0;j<6;j++)rod([70,188-j*d/220,-19],[70,188-j*d/220,19],1.1,"steel");
      rod([100,216,-23],[255,216,-23],4.5,"chrome");
      box([x,214,-23],21,11,21,"slate");rod([x,216,-23],[x,28,-23],3,"steel");
      for(const j of sides)rod([x,b-122,16*j],[x,b,16*j],2,"slate");
      for(const y of [b-122,b-85,b-43,b])rod([x,y,-16],[x,y,16],2.3,"steel");
      for(const [h,w,mat]of [[66,650,"laser"],[104,800,"uv"]]){
        const on=d>w&&abs(D*slope(w)-186+b-h)<=5;
        hoop([x,b-h,0],6.3,1.45,mat,[1,0,0]);
        for(const j of sides)rod([x,b-h,6*j],[x,b-h,16*j],1.6,"steel");
        ball([x,b-h,18],4.3,on?"glow":"dark");
      }
      for(const [i,w]of [650,400].entries())for(let j=1;j*w<=d;j++){
        const z=j*w,mat=i?"uv":"laser";
        if(z===d){
          for(let m=0;m<12;m++)rod([70,186-13*m,0],[70,180-13*m,0],1.5,mat);
          hoop([70,22,0],6,1.6,mat);
        }else{
          const m=slope(z),dx=min(D,164/m),end=[70+dx,186-dx*m,0];
          if(dx<D)k.arrow([70,186,0],end,1.6,mat);
          else{
            rod([70,186,0],end,1.55,mat);
            if(i)box(end,7,7,6,mat,PI/4);else ball(end,4.6,mat);
          }
        }
      }
      rod([x,b,-23],[x,b,22],5,"brass");
      disc(k,[x,b,24],9,"hot");
      for(const j of sides)rod([x-5,b+5*j,25],[x+5,b-5*j,25],1,"dark");
      k.pad("二つの窓のあるフィルムを動かす",[x,b,24],"film",plateMap(100,150,255,220,(x,y)=>[x,y,24]));
      box([378,137,-10],126,173,26,"slate");
      for(let j=8;j<=16;j++){
        const y=slot(j*100),on=d===j*100;
        box([374,y,6],107,14,12,on?"brass":"dark");
        for(let i=-3;i<=3;i++)box([366+i*.72*j,y,13],1.7,10,1.5,"chrome");
        rod([425,y,11],[425,y,on?23:15],5,on?"hot":"steel");
      }
      k.slide("格子カセットを交換",[425,slot(d),23],"cassette",[[425,70,23,428,70],[425,206,23,428,206]]);
      return;
    }
    k.view(17,11,[208,119,0],373);
    k.baseplate(207,218,358,137);
    const pt=(t,r=167,z=0)=>[141+r*cos(t),191-r*sin(t),z];
    // The two wavelengths travel together up to the transmission grating.
    for(const x of [65,141,308]){
      box([x,212,0],37,10,53,"dark");
      rod([x,209,0],[x,x===65?199:191,0],6,"chrome");
    }
    emitter(k,[34,191,0],[104,191,0],"chalk");
    for(const j of sides)rod([104,191+j*1.5,0],[141,191+j*1.5,0],1.25,j>0?"uv":"laser");
    box([141,175,0],6,62,49,"glass");
    for(const j of sides)box([141,176,j*25],8,67,3,"slate");
    box([141,144,0],10,5,54,"brass");
    for(let j=-6;j<=1;j++){
      const y=191+(j+.5)*d/217;
      rod([141,y,-23],[141,y,23],1.05,"steel");
    }
    path(sample(60,t=>pt(t*PI/2,167,-10)),5,"slate");
    for(let j=0;j<=18;j++){
      const t=j*PI/36;
      rod(pt(t,163,-5),pt(t,j%6?173:180,-5),j%6?1:1.65,j%6?"chrome":"chalk");
    }
    // Use a separate arm behind the spectrum so the light remains visible
    // when the detector lines up with a ray.
    rod([141,191,-14],[141,191,8],7,"brass");
    hoop([141,191,8],6.5,1.2,"chrome");
    rod([141,191,8],[141,191,12],3.7,"dark");
    rod([141,191,-4],pt(rad(a),163,-4),2.5,a===90?"slate":"brass");
    rod(pt(rad(a),139,-4),pt(rad(a),155,-4),7,"dark");
    rod(pt(rad(a),141,-4),pt(rad(a),146,-4),7.6,"chrome");
    hoop(pt(rad(a),167,1),9,1.8,"sun");
    // The swept arm is behind the rays. An outer pointer reads the
    // same angle without covering the hollow cutoff at ninety degrees.
    const theta=rad(a);
    rod(pt(theta,177,1),pt(theta,189,1),1.8,"brass",4);
    rod(pt(theta,187,1),pt(theta,187,10),4,"steel");
    ball(pt(theta,187,10),3.5,"sun");
    if(a)rod(pt(0,160,-4),pt(0,176,-4),2.5,"steel");
    rod([358,216,0],[358,129,0],6,"steel");
    box([358,157,0],42,85,28,"dark");
    for(const [i,L] of [650,400].entries()){
      const color=i?"uv":"laser";
      for(let j=1;j*L<=d;j++){
        const t=Math.asin(j*L/d),p=pt(t);
        if(j*L===d){
          // A dashed tangent and an empty ring mark the cutoff at 90°.
          for(let s=8;s<155;s+=13)rod(pt(t,s),pt(t,s+6),1.5,color);
          hoop(p,5.5,1.6,color);
        }else{
          rod([141,191,0],p,1.5,color);
          if(i)box(p,7.8,7.8,5,color,PI/4);
          else ball(p,4.7,color);
        }
      }
      const y=137+40*i,mat=seen&(1<<i)?color:"rubber";
      hoop([358,y,15],12,1.5,color);
      if(i)box([358,y,16],11,11,6,mat,PI/4);
      else ball([358,y,16],7.5,mat,7.5,4);
    }
    mark("交換式回折格子",[141,155,22],"plate");
    k.pad("走査の始点",pt(0,167,1),"scan",plateMap(59,14,257,212,(x,y)=>[141+(x-70)*167/170,191+(y-197)*167/170,1]));
    mark("1 次光の記録灯",[358,117,14]);
  });

  solid("critical-angle",(k,[index,a,phi,dry,wet,X,Y,lower,upper,old=0])=>{
    const {box,rod,path,arrow,mark}=k;
    k.view(12,10,[239,121,0],414);
    k.baseplate(238,231,404,136);
    const n=index/100,c=cos(rad(a)),s=sin(rad(a)),r=1.5*s/n;
    const b=sqrt(max(0,1-r*r)),rs=(1.5*c-n*b)/(1.5*c+n*b),rp=(n*c-1.5*b)/(n*c+1.5*b);
    const T=1-(rs**2+rp**2)/2;
    box([240,170,0],320,120,94,"glass");
    if(index===133)box([240,64,0],320,92,94,"water");
    for(const z of sides){
      rod([81,110,47*z],[399,110,47*z],1.5,"steel");
      for(const x of [80,400])rod([x,18,47*z],[x,229,47*z],2.1,"chrome");
    }
    for(let j=-6;j<=7;j++){
      const y=110+14*j;
      rod([240,y-4,-4],[240,y+4,-4],2.1,"slate");
      rod([240,y-4,-2],[240,y+4,-2],1.3,"chalk");
    }
    const ray=(v,j,z=0)=>[240+j*v*s,110+v*c,z];
    const source=(t,d)=>[240-d*sin(rad(15+60*t)),110+d*cos(rad(15+60*t))];
    path(sample(36,t=>[...source(t,108),55]),3,"slate");
    for(let i=0;i<=12;i++)k.beam([...source(i/12,108),56],[...source(i/12,i%3?114:119),56],i%3?2:3,1,"chalk");
    rod(ray(108,-1,53),ray(108,-1,62),6,"brass");
    rod(ray(108,-1,62),ray(119,-1,62),1.7,"sun");
    // Transmission through the bare interface and the light actually
    // intercepted by the detector are different observations.
    gauge(k,121,63,52,29,T,"ray",10);
    rod([121,94,46],[121,109,46],4,"chrome");
    rod(ray(108,-1,55),ray(108,-1),3,"dark");
    emitter(k,ray(121,-1),ray(86,-1),"sun");
    rod(ray(86,-1),[240,110,0],2,"sun");
    const dual=k.final&&X!=null&&!old,half=86*Math.tan(rad(6)),dx=(X??240)-240;
    const up=110-dx*b/r,down=110+dx*c/s;
    const topHit=dual&&r<=1&&abs(up-Y)<=half,bottomHit=dual&&abs(down-Y-90)<=half;
    const reach=(cosine,sine,height)=>min(height/cosine,113/sine);
    rod([240,110,0],ray(dual?(bottomHit?dx/s:reach(c,s,111)):115,1),1+2*(1-T),"glow");
    const top=(theta,r=86,z=0)=>[240+r*sin(theta),110-r*cos(theta),z];
    if(r<=1){
      const tip=top(Math.asin(r),dual?(topHit?dx/r:reach(b,r,91)):86);
      const width=1.5+1.55*T;
      // Contrast behind the transmitted ray in either medium. Keep the
      // tip on the exact Snell direction and omit it entirely above TIR.
      rod([240,110,-2.5],[tip[0],tip[1],-2.5],width+1.2,"slate",1);
      arrow([240,110,0],tip,width,"ray");
      const z=width-.24;
      rod([240,110,z],[240+.82*(tip[0]-240),110+.82*(tip[1]-110),z],1.05,"chalk");
    }
    if(k.phase===1){
      const p=rad(a-5),w=1.5*sin(p)/n,c0=cos(p),b0=sqrt(max(0,1-w*w));
      const t0=w>1?0:1-.5*(((1.5*c0-n*b0)/(1.5*c0+n*b0))**2+((n*c0-1.5*b0)/(n*c0+1.5*b0))**2);
      const ref=[240-108*sin(p),110+108*c0,20];
      rod(ref,[240,110,20],1.5,"uv");rod(ref,[240-92*sin(p),110+92*c0,20],5,"slate");
      rod([240,110,20],[240+108*sin(p),110+108*c0,20],1.45,"uv");
      if(w<=1)rod([240,110,20],top(Math.asin(w),86,20),1.6,"uv");
      gauge(k,361,62,52,29,t0,"uv",10);
      rod([361,93,46],[361,109,46],4,"chrome");
      mark("参照光の透過率",[361,62,58]);
    }
    if(k.final){
      const signal=index===133?(dual?(topHit?100*T:0):(r<=1&&abs(Math.asin(r)-rad(phi))<=rad(6)+1e-10?100*T:0)):dual?upper:wet;
      const air=index===100?+(r>1&&(!dual||bottomHit)):dual?lower:dry;
      if(dual){
        // One carriage slides both photodiodes together. Clear back
        // rods terminate exactly at the light plane inside the tank.
        for(const [v,h,spot]of [[Y,topHit,up],[Y+90,bottomHit,down]]){
          rod([X,v-half,0],[X,v+half,0],3.4,h?"glow":"brass");
          rod([X+3,v,0],[X+3,v,52],1.8,"chrome");
          rod([X+3,v,53],[X+15,v,53],2.4,"chrome");
          for(const sign of sides)disc(k,[X,v+sign*(half+2),0],3.4,"slate",7);
          if(h)disc(k,[X,spot,4],2.5,"chalk");
        }
        rod([X+15,Y,53],[X+15,Y+90,53],2.8,"slate");
        box([X+15,Y+45,54],16,18,7,"brass");
        disc(k,[X+15,Y+45,60],6,"hot",6);
        box([301.5,212,51],95,14,6,"slate");
        for(let i=0;i<=8;i++)box([262+i*79/8,212,55],2,i%4?6:12,2,"chalk");
        k.prism([[X-5,201],[X+5,201],[X,214]],56,3,"sun");
        k.pad("受光窓を 2 つ一緒に動かす",[X+15,Y+45,63],"receiver",plateMap(277,77,356,137,(x,y)=>[x,y,63]));
      }else{
        path(sample(35,t=>top(rad(15+70*t),86,53)),2,"steel");
        for(let i=0;i<=14;i++)k.beam(top(rad(15+5*i),86,54),top(rad(15+5*i),i%3?91:95,54),1.9,1,"chalk");
        const angle=rad(phi);
        const edge=s=>[240+86*sin(angle)+s*half*cos(angle),110-86*cos(angle)+s*half*sin(angle),56];
        rod(top(angle,86,53),top(angle),3,"slate");
        rod(edge(-1),edge(1),3.4,index===133&&signal>=90?"glow":"brass");
        rod(top(angle,81,57),top(angle,91,57),1.4,"chalk");
        for(const d of sides)rod([240,110,56],edge(d),.76,"haze");
        k.slide("受光器を回す",top(angle,86,55),"outside",sample(35,t=>[...top(rad(15+70*t),86,55),...top(rad(15+70*t)).slice(0,2)]));
      }
      box([367,177,53],54,32,10,"slate");
      for(const [j,v] of [[-1,air],[1,signal<0?-1:+(signal>=90)]]){
        k.hoop([367+j*13,177,61],9,2,"chrome");
        disc(k,[367+j*13,177,61],7,v<0?"dark":v?"glow":"laser",4);
      }
      rod([365,70,45],[403,70,45],6,"steel");
      rod([404,94,45],[404,55,45],9,"chrome");
      rod([382,55,45],[426,55,45],4,"hot");
      if(index===133)box([403,54,45],8,10,41,"mint");
    }
    k.slide("入射角の調節台",ray(108,-1,55),"incident",sample(36,t=>[...source(t,108),55,...source(t,110)]));
    mark("内外の媒質の境界",[240,110,0]);
    if(k.final)mark("給排水弁",[404,55,45],"fill");
  });

  solid("refraction-slab",(k,[sign,h,type,angle=30])=>{
    const {box,ball,rod,path,prism,mark}=k;
    k.view(-17,18,[239,124,0],442);
    opticalRail(k);
    let x=40,y=112;
    // The unshifted axis stays dashed where the outgoing beam rejoins it.
    for(let x=51;x<440;x+=17){
      rod([x,112,-11],[x+10,112,-11],2.3,"slate");
      rod([x,112,-9],[x+10,112,-9],1.45,"chalk");
    }
    mount(k,41,120);emitter(k,[22,112,0],[51,112,0],"glow");
    x=51;
    for(const [i,t] of [12,h].entries()){
      const j=i?sign:1,l=i?272:98,a=rad(i?angle:30),w=5*t/cos(a);
      const r=Math.asin(sin(a)/(i&&!type?1.33:1.5)),shift=t*5*sin(a-r)*j/cos(r);
      const d=66*Math.tan(a);const upper=l+d*j,lower=l-d*j;
      const xy=[[upper,y-66],[lower,y+66],[lower+w,y+66],[upper+w,y-66]];
      prism(xy,0,74,i&&!type?"water":"glass");
      for(const z of sides){
        path([...xy,xy[0]].map(([p,q])=>[p,q,z*37]),1.5,i?"brass":"steel");
      }
      box([lower+w/2,y+66,0],w+8,7,88,"slate");
      box([upper+w/2,y-66,0],w+8,7,88,"steel");
      box([lower+w/2,194,0],w,16,55,"dark");
      path([[x,y,0],[l,y,0],[l+w-j*shift*Math.tan(a),y+shift,0]],2.2,"glow");
      if(i){
        const step=5/cos(a),zero=upper;
        rod([zero,y-66,37],[zero+18*step,y-66,37],2,"dark");
        for(let mm=0;mm<=18;mm++)box([zero+mm*step,y-70,39],1.5,mm%3?7:12,2,"chalk");
        box([zero+w,y-66,39],6,13,9,"brass");
        box([zero+w,y-68,44],2,11,1,"sun");
        if(!k.final){
          rod([lower+w/2,187,21],[lower+w/2,187,33],8,"steel");
          box([lower+w/2,187,35],12,4,4,"brass",j*PI/6);
          mark("第 2 平板の回転台",[lower+w/2,187,22],"flip");
        }
        else{
          const pin=t=>{
            const a=rad(150+240*t);
            return [309+38*cos(a),166+38*sin(a),70,56+41*cos(a),186+41*sin(a)];
          },pt=pin((angle-15)/25).slice(0,3);
          rod([309,166,41],[309,166,57],43,"slate");k.hoop([309,166,59],41,2,"chrome");
          for(let i=0;i<=50;i++){
            const p=pin(i/50).slice(0,3);p[2]=60;
            const scale=i%5 ? .94 : .82;
            k.beam(p,[309+(p[0]-309)*scale,166+(p[1]-166)*scale,60],i%5?1.6:2.9,1,"chalk");
          }
          rod([309,166,64],pt,2,"brass");ball(pt,5,"sun");
          k.slide("板の角度を微調整",pt,"tilt",sample(50,pin));
        }
        k.slide("板厚の目盛り",[upper+w,y-66,39],"thick",[6,18].map(d=>[upper+5*d/cos(a),y-66,39,229+(d-6)*16,211]));
        mark("平板の材質",[l+w/2,y,36]);
      }
      x=l+w-j*shift*Math.tan(a);y+=shift;
    }
    mount(k,447,161);
    rod([x,y,0],[444,y,0],2.2,"glow");box([447,110,0],6,90,42,"dark");
    for(let i=-8;i<=8;i++)rod([444,112+5*i,21],[444,112+5*i,i%2?16:11],.95,"chalk");
    rod([443,y,0],[443,y,22],1.6,"glow");
    rod([443,112,21],[443,112,28],1.5,"sun");
    ball([443,y,0],4,"glow");ball([443,112,-9],3,"chalk");
    mark("横ずれの比較スクリーン",[444,120,14]);
  });

  solid("optical-instruments",(k,[f,d,j,p,q])=>{
    const {ball,rod,path,hoop,mark}=k;
    const x=60+16*d,slope=(d-12)/f-1;
    k.view(29,19,[231,123,0],440);
    opticalRail(k);
    lens(k,60,110,61);lens(k,x,110,31);
    // Hollow drawtube. The focus stays at x=252 even when the
    // eyepiece or its focal length is changed independently.
    const axis=[1,0,0];
    k.lathe([60,110,0],[[62,1],[42,166],[40,166],[60,1],[62,1]],"glass",axis);
    k.lathe([224,110,0],[[36,0],[36,x-224],[34,x-224],[34,0],[36,0]],"glass",axis);
    for(const p of [69,88,225,x-9])hoop([p,110,0],p<90?62-(p-60)*.121:p===225?42:35,2.5,"slate",axis);
    rod([60+13*16,206,30],[60+20*16,206,30],3,"dark");
    for(let i=13;i<=20;i++)k.box([60+16*i,205,34],2,i%5?7:13,2,"chalk");
    k.box([x,199,36],4,15,3,"sun");
    const collar=(x+227)/2;
    hoop([collar,110,0],36,3,"brass",axis);
    k.box([collar,74,0],14,7,21,"dark");
    for(const j of [-1,0,1])k.box([collar+4*j,70,0],1.6,2,15,"chrome");
    for(const sign of sides){
      const y=110+sign*4*(12-d),end=y+sign*.25*slope*(444-x);
      path([[25,110+sign*48,0],[60,110+sign*48,0],[x,y,0],[444,end,0]],1.55,"glow");
    }
    ball([252,110,0],4,"sun");ball([x-16*f,110,0],3.5,"uv");
    {
      const pos=(x,y)=>[391+.75*(x-390),56+.75*(y-52),-17],star=n=>pos(328+192/n,80-144/n);
      k.box([391,56,-35],122,71,18,"slate");
      k.box([391,56,-25],117,67,3,"rubber");
      rod([391,92,-39],[391,211,-39],4,"steel");
      for(let i=0;i<=6;i++)rod(pos(328+i*20,10),pos(328+i*20,94),.65,"slate");
      for(let i=0;i<=3;i++)rod(pos(314,80-i*20),pos(465,80-i*20),.65,"slate");
      ball(pos(328,80),3,"chalk");
      if(k.final||!slope)ball(star(k.prior[0]?.[0]??f),3,"ray");
      else ball(star(f),7,"haze");
      if(k.final){
        const x=p??(j?328+8*j:432),y=q??(j?80-6*j:71);
        for(let i of sides){
          rod(pos(x-8,y+8*i),pos(x+8,y+8*i),1.2,"sun");
          rod(pos(x+8*i,y-8),pos(x+8*i,y+8),1.2,"sun");
        }
        if((p!=null||j)&&!slope){
          const a=star(f),b=pos(x,y);
          if(abs(a[0]-b[0])<=6&&abs(a[1]-b[1])<=6)ball(a,2.5,"glow");
          else{
            const len=Math.hypot(a[0]-b[0],a[1]-b[1]);
            k.arrow(b,b.map((c,j)=>c+(a[j]-c)*10/len),1,"sun");
          }
        }
        k.pad("受光枠を動かして伴星を探す",pos(x,y),"finder",[[323,19],[455,19],[455,85],[323,85]].map(([x,y])=>[...pos(x,y),x,y]));
      }
    }
    mark("対物レンズ部",[61,110,61]);
    k.slide("伸縮鏡筒",[(x+227)/2,75,0],"tube",[13,20].map(d=>[(60+16*d+227)/2,75,0,60+16*d,195]));
    mark("交換式接眼レンズ",[x,111,31],"ocular");
  });

  solid("malus-law",(k,[p,q,linked,slot=-1,axis=0])=>{
    const {box,ball,rod,hoop,mark}=k;
    const live=k.final&&slot!==-2;
    k.view(live?8:19,live?11:17,[237,126,0],live?448:415);
    k.baseplate(238,212,395,157);
    for(const [i,t] of [p,q].entries()){
      const x=i?348:126,u=rad(15+i*60),v=rad(t),retard=live&&i===slot;
      const w=retard?2*rad(axis)-u:u,T=cos(v-w)**2;
      box([x,130,-42],97,155,39,"slate");
      rod([x,107,-34],[x,107,-16],60,"dark");
      hoop([x,107,-16],61,3,"steel");
      rod([x-46*cos(u),107+46*sin(u),-12],[x+46*cos(u),107-46*sin(u),-12],2.7,"sun");
      hoop([x,107,20],62,5,linked?"mint":"chrome");
      rod([x,107,18],[x,107,22],60,"glass");
      for(const sign of sides)rod([x+sign*60,107,-30],[x+sign*60,107,22],3,"steel");
      for(let i=0;i<=18;i++){
        const tick=r=>[x+r*cos(PI*i/36),107-r*sin(PI*i/36),22];
        k.beam(tick(67),tick(i%3?71:76),i%3?1.9:2.9,1,"chalk");
      }
      const head=[x+58*cos(v),107-58*sin(v),27];
      rod([x-58*cos(v),107+58*sin(v),27],head,3,"ray");ball(head,6,"blue");
      if(T>1e-9)rod([x,107,0],[x,107,64],7*sqrt(T),"glow");
      if(retard){
        const a=rad(axis);
        rod([x,107,-7],[x,107,-3],69,"glass");
        hoop([x,107,-4],72,3,"uv");
        rod([x-53*cos(w),107+53*sin(w),-1],[x+53*cos(w),107-53*sin(w),-1],3.1,"uv");
        for(const sign of sides)for(let r=8;r<76;r+=12)
          rod([x+sign*r*cos(a),107-sign*r*sin(a),4],[x+sign*(r+7)*cos(a),107-sign*(r+7)*sin(a),4],1.2,"chalk");
        rod([x+81*cos(a),107-81*sin(a),-5],[x+81*cos(a),107-81*sin(a),33],4,"chrome");
        disc(k,[x+81*cos(a),107-81*sin(a),32],8,"violet",8);
      }
      box([x,192,17],133,24,44,"dark");
      if(T>1e-9)box([x-57+57*T,189,40],114*T,9,3,"glow");
      for(let i=0;i<=10;i++)box([x-57+11.4*i,199,40],1.9,i%5?4:8,2,i===5?"brass":"chalk");
      if(live){
        for(let j=1;j<=18;j++){
          const a=rad(90+5*j),tick=r=>[x+r*cos(a),107-r*sin(a),22];
          k.beam(tick(67),tick(j%3?71:76),j%3?1.9:2.9,1,"uv");
        }
        const bottom=[x-51*cos(v),107+51*sin(v),27];
        ball(bottom,6,"blue");
        k.slide(i?"連動軸 B":"連動軸 A",bottom,"join"+"AB"[i],sample(36,t=>[x-51*cos(PI*t/2),107+51*sin(PI*t/2),27,x-1-51*cos(PI*t/2),111+51*sin(PI*t/2)]));
      }else k.slide(i?"検光子 B の軸":"検光子 A の軸",head,"AB"[i],sample(36,t=>[x+58*cos(PI*t/2),107-58*sin(PI*t/2),27,x-1+63*cos(PI*t/2),111-63*sin(PI*t/2)]));
    }
    for(const x of [191,283]){
      const j=x===191?1:-1;
      rod([x,107,20],[x+(linked?47:15)*j,107,20],4,"brass");
    }
    for(const x of linked?[232,242]:[206,268]){
      rod([x-5,107,20],[x+5,107,20],8,"chrome");
      k.hoop([x,107,20],8,1.5,"brass",[1,0,0]);
    }
    if(linked)box([237,107,20],8,15,15,"slate");
    if(live){
      if(slot<0){
        hoop([237,44,2],30,3,"violet");
        rod([237,44,-2],[237,44,5],28,"glass");
        rod([216,65,6],[258,23,6],2,"uv");
        rod([237,44,6],[237,44,32],5,"steel");
      }
      const point=slot<0?[237,44,32]:[(slot?348:126)+81*cos(rad(axis)),107-81*sin(rad(axis)),32];
      k.pad("半波長板の速軸",point,"plate",plateMap(23,12,459,126,(x,y)=>[x+1,y-4,32]));
      mark("連結スリーブ",[237,107,20]);
      if(slot>=0)mark("配光を確認",[237,142,20],"confirm");
    }else mark("連結スリーブ",linked?[237,107,20]:[206,107,20],"unlink");
  });

  solid("thin-film",(k,[h,a,b,T,j,done])=>{
    const {box,ball,rod,path,prism,mark,hoop}=k;
    const reflection=(d,L)=>cos(PI*2.5*d/L)**2;
    if(!k.final){
      k.view(24,17,[229,129,0],435);k.baseplate(232,214,416,147);
      const x=53+h*.62,H=178-h*.18;
      box([165,191,0],249,24,92,"dark");
      prism([[53,178],[276.2,113.2],[276.2,178]],0,83,"glass");
      for(const z of [-41,41])path([[53,178,z],[276.2,113.2,z],[276.2,178,z],[53,178,z]],1.7,"chrome");
      for(const p of [48,285])k.stand(p,35,-53,213);
      rod([48,35,-53],[285,35,-53],5,"chrome");rod([x,35,-53],[x,35,18],5,"brass");
      box([x,56,0],40,39,69,"slate");
      rod([x-15,35,-53],[x+15,35,-53],8,"brass");
      for(let j=0;j<=18;j++)box([53+12.4*j,33,-47],1.8,j%5?9:16,3,"chalk");
      box([x,36,-42],4,15,5,"sun");
      for(const [i,L] of [500,600].entries()){
        const z=i?16:-16,c=i?"sun":"glow",v=reflection(h,L);
        rod([x,74,z],[x,87,z],10,"dark");
        rod([x,82,z],[x,85,z],10.3,"chrome");
        rod([x,85,z],[x,H,z],1.5,c);
        // Separate the return leg from the incident path for visibility.
        // At a dark fringe there is no return, even at full magnification.
        if(v>1e-12)rod([x,H,z],[x+7,87,z],3.4*sqrt(v),c);
        ball([x,H,z],2.8,c);
        rod([x+(i?11:-11),56,34],[x+(i?11:-11),56,38],5,c);
        gauge(k,365,72+84*i,-1,37,v,c);
      }
      box([365,126,-30],111,166,44,"dark");
      for(let i=0;i<=18;i++)box([53+i*12.4,192,48],1.5,i%5?7:16,4,"steel");
      for(const d of [a,b])if(d){
        const mark=53+d*.62;
        box([mark,192,51],4,21,8,"mint");
        rod([mark,181,44],[mark,178-d*.18,44],1.4,"glow");
        ball([mark,178-d*.18,44],3,"mint");
      }
      k.slide("2 色の測定ヘッド",[x,56,32],"probe",[[53,56,32,40,83],[276.2,56,32,400,83]]);
      mark("くさび形の薄膜",[191,154,41]);mark("2 波長の光度計",[365,108,0]);
      return;
    }
    k.view(15,13,[239,118,0],446);k.baseplate(232,216,437,151);
    // Two chambers and a rotary shutter controller. Film thicknesses are
    // unresolved optically; the return beam and meter supply the evidence.
    for(const [i,d] of [b,a].entries()){
      const x=77+i*98,c=i?"sun":"ray",dose=(i?8-j:j)*T*10/8,R=reflection(d+(done?dose:0),600);
      rod([x,183,0],[x,207,0],42,"dark");
      rod([x,89,0],[x,183,0],39,"glass");
      for(const y of [89,180])hoop([x,y,0],40,2.5,"chrome",[0,1,0]);
      rod([x,166,0],[x,180,0],30,"steel");
      rod([x,161,0],[x,166,0],26,i?"brass":"blue");
      rod([x,73,0],[x,90,0],41,"slate");
      rod([x,91,-11],[x,109,-11],9,"brass",15);
      rod([x,91,13],[x,104,13],8,"dark");
      rod([x,104,13],[x,161,13],1.8,"sun");
      if(R>1e-6)rod([x,161,13],[x+6,104,13],3.2*sqrt(R),"sun");
      rod([x,36,-12],[x,76,-12],4,"steel");
      gauge(k,x,45,2,30,R,c,5);
      box([x,195,43],62,8,4,"steel");
      box([x-30+.08*dose,195,46],.16*dose,5,3,c);
      for(let n=0;n<=350;n+=50)box([x-30+.16*n,202,45],1.8,n%100?4:7,2,"chalk");
      if(done)path(sample(50,t=>[x-30+60*t,182-13*reflection(d+dose*t,600),46]),1.1,c);
    }
    const p=(s,r,z)=>[342+r*sin(s*tau/8),102-r*cos(s*tau/8),z];
    box([341,141,-30],145,142,40,"dark");
    rod([342,102,-43],[342,102,5],79,"slate");
    hoop([342,102,6],77,3,"chrome");
    for(let i=0;i<8;i+=.5){
      const arc=(x,y,r)=>sample(10,t=>p(x+(y-x)*t,r,9).slice(0,2));
      prism([...arc(i+.025,i+.475,70),...arc(i+.475,i+.025,43)],9,6,i<j?"blue":"brass");
    }
    rod([342,102,6],[342,102,18],22,"dark");rod([342,102,18],[342,102,22],8,"chrome");
    rod(p(0,41,13),p(0,79,13),2.5,"chalk");rod(p(j,17,20),p(j,73,20),3.5,"steel");ball(p(j,65,20),8,"chalk");
    box([220,209,60],341,13,24,"dark");
    rod([71,198,62],[295,198,62],3,"steel");
    for(let i=0;i<=16;i++)box([71+14*i,207,73],2,i%2?6:10,2,"chrome");
    box([71+(T-4)*7,198,62],17,13,22,"blue");
    rod([362,202,60],[362,190,60],15,"dark");rod([362,190,60],[362,184,60],12,done?"mint":"hot");
    k.slide("分配シャッター",p(j,65,20),"sector",sample(42,t=>{
      const v=.5+7*t;return [...p(v,65,20),360+65*sin(v*tau/8),100-65*cos(v*tau/8)];
    }));
    k.slide("1回転の時間",[71+(T-4)*7,198,72],"cycle",[[71,198,72,36,213],[295,198,72,244,213]]);
    mark(done?"同じ組の新品に交換":"1回転分蒸着",[362,184,60],"coat");
    mark("A "+2*j+"/16",[77,44,15]);mark("B "+(16-2*j)+"/16",[175,44,15]);
  });

  solid("fizeau-light-speed",(k,[L,z,rpm=1200,old=0,lo=rpm,hi=rpm,blueAt=1000,goldAt=9000])=>{
    const {box,rod,path,hoop,mark}=k;
    const tape=k.final&&!old;
    if(tape||k.atlas)k.view(-16,33,[238,146,49],476);
    else k.view(-34,19,[238,133,0],443);
    k.baseplate(239,217,438,179);
    const x=197+15*L,d=(rpm/60)*z*2000*L/3e8,V=1-2*abs(d-Math.round(d)),N=z/31.25;
    box([162,163,-52],44,106,35,"dark");
    rod([162,123,-68],[162,123,11],8,"chrome");
    rod([148,123,0],[179,123,0],9,"brass");
    rod([155,123,0],[163,123,0],58,"slate");
    for(let j=0;j<N;j++){
      const a=(j+.5+d)*tau/N;
      box([159,123-66*cos(a),66*sin(a)],9,20,66*PI/N,"brass",0,0,a);
    }
    hoop([151,123,0],43,2,"chrome",[1,0,0]);
    rod([189,201,0],[434,201,0],5,"steel");
    // Quarter-kilometre graduations follow the actual reflector carriage.
    box([310,121,-20],238,17,7,"dark");
    for(let i=0;i<=60;i++)box([197+3.75*i,120,-15],i%2?1:1.9,i%2?4:i%4?7:i%20?10:15,2,"chalk");
    rod([x,121,-15],[x,121,9],4,"brass");
    box([x,121,11],3,17,3,"sun");
    box([x,136,0],14,137,14,"chrome");box([x,201,0],23,25,31,"dark");
    box([x,57,0],6,57,45,"steel");
    box([x-3,57,0],1,49,37,"chrome");
    for(const j of sides)rod([x,57+j*26,-22],[x,57+j*26,22],2,"dark");
    emitter(k,[79,152,0],[79,98,0],"sun");rod([79,151,0],[79,216,0],7,"slate");
    box([79,57,0],3,43,42,"glass",PI/4);
    path([[79,98,0],[79,57,0],[x-3,57,0]],1.55,"sun");
    rod([x-3,61,0],[159,61,0],2,"glow");
    if(V>1e-10)rod([155,61,0],[37,61,0],2.7*sqrt(V),"glow");
    k.stand(37,61,0,216);rod([26,61,0],[49,61,0],14,"dark");
    // The green pupil and the meter show the fraction of a slot
    // still open on the return, with zero light at half-pitch.
    rod([37,61,10],[37,61,15],8,V>1e-10?"glow":"rubber");
    box([58,192,67],73,32,13,"slate");
    box([58,190,74],62,10,3,"dark");
    if(V>1e-10)box([28+30*V,190,76],60*V,9,2,"glow");
    for(let i=0;i<=4;i++)box([28+15*i,201,75],2,i%2?4:8,3,"chalk");
    for(const n of [500,750,1000]){
      const p=246+(n-500)*.3;
      box([p,196,51],51,39,36,"slate");
      const teeth=n/62.5,mat=n===z?"mint":"steel";
      rod([p,193,69],[p,193,75],11.5,mat);
      for(let i=0;i<teeth;i++){
        const a=tau*i/teeth;
        box([p+13*sin(a),193-13*cos(a),73],39/teeth,6,7,mat,a);
      }
      rod([p,193,75],[p,193,78],5,"dark");
      rod([p,193,78],[p,193,79],2.5,"brass");
      mark("歯車の選択ボタン"+" "+n,[p,193,75],"wheel"+n);
    }
    if(k.final&&old!==1){
      // The reflector clamp closes at the first extinction distance.
      box([x,190,20],32,10,14,"brass");
      rod([x,190,24],[x,190,42],4,"chrome");
      const f=(rpm-600)/(tape?9000:4200);
      box([144,168,69],88,84,22,"slate");
      gauge(k,144,173,81,37,f,"sun",tape?15:21);
      if(!tape)for(let w=lo;w<=hi;w+=200){
        const p=w*z*L/9000000,t=(w-600)*PI/4200,v=1-2*abs(p-Math.round(p));
        const at=r=>[144-r*cos(t),173-r*sin(t),86];
        rod(at(11),at(12+11*v),1.25,v>.93?"glow":"ray");
      }
      const point=t=>[144-31*cos(t*PI),173-31*sin(t*PI),89];
      k.ball(point(f),5,"brass");
      if(tape)k.slide("反射光の明るさを走査",point(f),"sweep",sample(45,t=>[...point(t),386-60*cos(t*PI),78-60*sin(t*PI)]));
      else k.slide("モーターの速度調節ダイヤル",point(f),"drive",sample(42,t=>[...point(t),143-95*cos(t*PI),220-95*sin(t*PI)]));
      mark("遠方の反射鏡",[x,57,12]);
    }else k.slide("遠方の反射鏡",[x,57,12],k.final?"mirror":old===2?"range":"baseline",[[212,57,12,86,194],[422,57,12,450,194]]);
    if(tape||k.atlas){
      // A chart recorder is attached to the same motor. X is frequency,
      // depth is the fraction of the return slot still exposed.
      const scale=w=>55+(w-600)/25;
      const travel=w=>w*L*z/9000000;
      const dot=w=>[scale(w),204,106+106*abs(travel(w)-Math.round(travel(w)))];
      box([235,214,130],405,16,100,"slate");
      box([235,207,133],381,3,65,"chalk");
      for(const h of [94,172])rod([39,201,h],[431,201,h],2.3,"chrome");
      for(let i=0;i<=45;i++)box([55+8*i,205,163],i%3?.8:1.7,1,i%3?3:6,"slate");
      if(tape&&hi>lo)path(sample((hi-lo)/100,t=>dot(lo+t*(hi-lo))),1.55,"dark");
      if(tape)k.ball(dot(rpm),3.7,"hot");
      for(const [name,key,w,h,y,c] of [["青いピーククリップ","blueClip",blueAt,94,126,"blue"],["金のピーククリップ","goldClip",goldAt,172,223,"hot"]]){
        const X=scale(w),tip=[X,190,h];
        box([X,198,h],14,12,12,c);
        rod([X,198,101],[X,198,165],1.35,c);
        k.ball(tip,5,c);
        if(tape)k.slide(name,tip,key,[[55,190,h,36,y],[415,190,h,441,y]]);
      }
      k.atlas?.(0,1,2,3,["反射光の記録紙",[235,199,134]]);
    }
  });

  solid("shadow-pinhole",(k,[y,q,a,b,marked,d=150,live=0])=>{
    const {box,rod,hoop,arrow}=k;
    k.view(-23,10,[226,119,0],417);
    opticalRail(k,37,418);
    const axis=!k.final&&live?64+d:214,h=k.final?60:90,x=axis+q,end=v=>y+(y-v)*q/d,p=axis-d;
    const back=k.final&&live,visible=!back||marked;
    if(back){
      rod([34,h,-4],[144,h,-4],2.2,"blue");
      rod([34,h,-4],[34,211,-4],1.5,"slate");
      rod([144,h,-4],[144,211,-4],1.5,"slate");
      rod([34,150,-4],[144,150,-4],2.5,"chrome");
      for(let i=0;i<=22;i++)box([34+5*i,h+5,-4],1.5,i%5?5:10,3,"chalk");
    }
    if(visible){
      mount(k,p,150);
      arrow([p,150,0],[p,h,0],3,"ray");
    }
    // The near half of the bellows is cut away to reveal both rays.
    // Keep a thin brass eye around the real aperture, not a painted
    // spot on an opaque board in front of the crossing.
    box([axis,(22+y-5)/2,-22],5,y-27,66,"dark");
    box([axis,(y+5+204)/2,-22],5,199-y,66,"dark");
    box([axis,y,-30],5,10,50,"dark");
    box([axis,y,8],5,10,6,"dark");
    hoop([axis-4,y,0],7,2.1,"brass",[1,0,0]);
    hoop([axis+2,y,0],6,1.55,"chrome",[1,0,0]);
    rod([axis,22,11],[axis,204,11],2,"slate");
    box([axis-3,120,26],4,58,20,"slate");
    for(let j=0;j<=14;j++){
      const v=99+3*j;
      rod([axis-6,v,16],[axis-6,v,j%7?24:31],.85,"chalk");
    }
    rod([axis-3,y,6],[axis-3,y,32],2.7,"hot");
    k.ball([axis-3,y,34],5,"brass");
    box([axis+q/2,113,-55],q,182,3,"slate");
    box([axis+q/2,22,0],q,3,111,"glass");
    box([axis+q/2,203,0],q,3,110,"dark");
    for(const j of sides){
      const v=j<0?26:199;
      k.path(sample(20,t=>[axis+t*q,v-j*(Math.round(t*20)%2)*10,48]),2,"steel");
      rod([axis,v,48],[x,v,48],2.4,"dark");
      rod([x,v,-54],[x,v,54],2.5,"slate");
    }
    box([x+4,113,0],6,181,110,"ceramic");
    box([x+4,114,55],9,183,6,"slate");
    box([x,139,55],13,35,10,"brass");
    if(k.final){
      box([339,207,33],118,14,5,"dark");
      for(let j=0;j<=22;j++)box([284+5*j,207,37],1.7,j%2?5:10,2,"chalk");
      k.prism([[x-5,198],[x+5,198],[x,210]],39,3,"sun");
    }
    const top=k.final?90:105,bottom=k.final?180:135;
    for(const j of sides){
      rod([x-1,top,35*j],[x-1,bottom,35*j],2.4,"copper");
      const v=j<0?top:bottom;
      rod([x-1,v,-35],[x-1,v,35],2.4,"copper");
    }
    const draw=v=>{
      const target=end(v),z=back?clamp(target,31,197):target;
      rod([p,v,0],[target===z?x:axis+q*(z-y)/(target-y),z,0],1.75,"glow");
    };
    if(visible)draw(150);
    if(!k.final||marked===1||back&&marked){
      draw(h);
      if(!back||end(h)<=197)arrow([x-1,end(150),0],[x-1,end(h),0],3,"violet");
      else rod([x-1,end(150),0],[x-1,197,0],3,"laser");
    }
    if(marked<0)rod([back?x:p,back?180:h,4],[a,b,4],1.2,"laser");
    if(!k.final&&!live){
      k.slide("ピンホール絞り",[210,y,4],"hole",[[210,99,4,214,99],[210,141,4,214,141]]);
      k.mark("感光板",[x,139,45]);
    }else if(!k.final){
      const w=389+2*(d-150),z=36+4*(y-99);
      box([389,120,0],134,204,10,"slate");
      for(let i=0;i<=14;i++)box([329,36+12*i,6],i%7?7:12,2,2,"chalk");
      for(let i=0;i<=10;i++)box([339+10*i,213,6],2,i%5?7:12,2,"chalk");
      rod([w,28,9],[w,212,9],2.5,"chrome");
      rod([331,z,13],[447,z,13],2.5,"chrome");
      box([w,z,14],19,19,9,"brass");
      k.hoop([w,z,20],7,1.3,"hot");
      k.pad("微動台でピンホールを動かす",[w,z,20],"raise",plateMap(339,36,439,204,(x,y)=>[x,y,20]));
      k.mark("感光板",[x,139,45]);
      k.atlas?.(["ピンホール絞り",[axis-4,y,4]],1);
    }else if(back){
      k.mark("ピンホール絞り",[210,y,4]);
      k.slide("感光板",[x,22,45],"film",[[284,22,45,284,22],[394,22,45,394,22]]);
      k.pad("枠の下端から矢印の先を求める",[x,180,0],"reverse",plateMap(15,23,420,210,(p,q)=>[p,q,0]));
    }else{
      k.mark("ピンホール絞り",[210,y,4]);
      k.slide("感光板",[x,139,45],"plate",[[284,139,45,284,211],[394,139,45,394,211]]);
      k.pad("光る矢印の先端",[64,h,0],"ray",plateMap(40,25,420,220,(p,q)=>[p,q,0]));
    }
  });

  solid("rgb-color-mixing",(k,s)=>{
    const [r,g,total,mode,off]=s;
    const {box,ball,rod,path,prism,mark}=k;
    const d=[r,g,12-r-g],main=d.map(v=>off?0:v*total/12);
    const ambient=k.final?[[1,3,0],[.5,1.5,0],[1,1,0]][mode]:[0,0,0];
    // Sum intensities in linear light, then apply the display transfer
    // function just once, using the same monitor as the planar view.
    // The projected spot and its duplicate reuse one unlit material.
    const srgb=rgb=>"#"+rgb.map(v=>{
      const a=v/12;
      return Math.round(255*(a<=.0031308?12.92*a:1.055*a**(1/2.4)-.055)).toString(16).padStart(2,"0");
    }).join("");
    const mixed=srgb(main.map((v,i)=>v+ambient[i])),reference=srgb([4,2,2]);
    if(s.length>5){
      const [,,,,,a,b,end]=s,counts=[a,b-a,end-b],out=counts.map((m,i)=>ambient[i]+m/2);
      k.view(-9,9,[234,116,12],448);
      k.baseplate(243,220,414,132);
      box([135,164,-8],33,110,36,"steel");
      rod([135,112,-28],[135,112,42],21,"dark");
      disc(k,[135,112,20],98,"slate",14);
      k.hoop([135,112,26],98,3,"chrome");
      const pt=(v,d,z=0)=>[135+d*sin(tau*v/12),112-d*cos(tau*v/12),z];
      const xy=(v,r)=>[123+r*sin(tau*v/12),118-r*cos(tau*v/12)];
      for(let j=0;j<12;j++){
        const color=j<a?"laser":j<b?"glow":j<end?"ray":"dark";
        const edge=(i,d)=>pt(j+.025+i*.95/6,d).slice(0,2);
        const piece=[edge(0,21),...Array.from({length:7},(_,i)=>edge(i,89)),edge(6,21)];
        prism(piece,28,5,color);
        rod(pt(j,91,29),pt(j,96,29),1.6,"chrome");
        for(let l=0;l<(j<a?1:j<b?2:j<end?3:0);l++)disc(k,pt(j+.5,75-10*l,32),2.35,"dark",2);
      }
      disc(k,[135,112,39],15,"brass",8);
      disc(k,[135,112,48],9,"chrome",11);
      for(const [i,index] of [a,b,end].entries()){
        const [lo,hi]=[[1,b-1],[a+1,end-1],[b+1,12]][i],d=89-i*17;
        const at=v=>pt(v,d,46),p=at(index);
        rod([135,112,42],pt(index,d,42),3.4,"chrome");
        disc(k,p,11,"dark",9);disc(k,pt(index,d,52),7,["laser","glow","ray"][i],6);
        if(hi>lo)k.slide(["赤と緑の境界","緑と青の境界","青の終点"][i],p,["rg","gb","shade"][i],
          Array.from({length:(hi-lo)*3+1},(_,j)=>{
            const v=lo+j/3;
            return [...at(v),...xy(v,96-i*19)];
          }));
      }
      for(const x of [279,421]){
        box([x,132,-25],8,172,12,"chrome");
        box([x,210,5],27,16,74,"slate");
      }
      box([350,45,-21],190,58,24,"slate");
      rod([255,74,10],[445,74,10],3.5,"chrome");
      for(const [j,color] of ["chalk","steel","violet"].entries()){
        disc(k,[290+60*j,44,-4],19,"dark",12);
        disc(k,[290+60*j,44,3],15,color,5);
      }
      const f=290+60*mode;
      k.hoop([f,44,9],20,3.5,"brass");box([f,72,10],21,13,15,"brass");
      k.slide("横の照明のフィルター",[f,72,20],"sideGlass",[[290,72,20,285,50],[410,72,20,439,50]]);
      box([350,144,0],187,99,18,"dark");
      for(const [j,col] of [srgb(out),reference].entries()){
        const x=306+88*j;
        box([x,127,12],74,43,5,col);
        for(let i=0;i<3;i++){
          const z=[out,[4,2,2]][j][i],x1=x-34;
          box([x,158+11*i,10],71,6,3,"slate");
          box([x1+z*4,158+11*i,13],8*z,6,3,["laser","glow","ray"][i]);
        }
      }
      return;
    }
    k.view(5,17,[234,116,0],432);
    k.baseplate(239,210,405,172);
    for(const x of [66,405]){
      k.stand(x,32,-58,209);
      rod([x,32,-58],[x,32,2],4,"steel");
    }
    for(const z of [-46,0])rod([66,31,z],[405,31,z],5,"chrome");
    for(let j=0;j<10;j++)rod([66+j*34,31,j%2?-46:0],[100+j*34,31,j%2?0:-46],2,"steel");
    // Face the diffuse target toward both the lamps and the observer.
    // The three outlines show beam footprints. The lit field and the
    // left comparison patch share the same linear-light sum.
    const normal=[0,-.8,.6],spot=(x,v,z=0)=>[241+x,141+.6*v-.8*z,.8*v+.6*z];
    rod([241,208,-4],spot(0,0,-8),16,"slate");
    rod(spot(0,0,-10),spot(0,0,-2),58,"dark");
    rod(spot(0,0,-2),spot(0,0),54,mixed);
    k.hoop(spot(0,0,-1),56,2,"chrome",normal);
    for(let i=0;i<3;i++){
      const x=117+122*i,c=["laser","glow","ray"][i],h=main[i];
      const end=spot(10*(i-1),i===1?-8:5);
      const pt=t=>[x,49,-22].map((a,j)=>a+t*(end[j]-a));
      rod([x,29,-22],[x,51,-22],6,"brass");
      rod(pt(0),pt(.18),18,"dark",23);
      rod(pt(.18),pt(.22),24,"steel");
      rod(pt(.22),pt(.235),19,h?c:"dark");
      if(h){
        rod(pt(.235),pt(1),1.7*sqrt(h),c,4.6*sqrt(h));
        k.hoop(spot(10*(i-1),i===1?-8:5,1.5),18,1.45,c,normal);
      }
      // Linear meters compare the measured output with the fixed colour card.
      const p=214+i*27;
      box([p,199,83],23,48,8,"dark");
      box([p,199,88],12,42,2,"slate");
      const v=3.8*(ambient[i]+h);
      box([p,220-v/2,90],12,v,3,c);
      box([p,220-(i?2:4)*3.8,93],21,1.9,3,"chalk");
    }
    if(k.final){
      rod([404,110,-58],[404,110,0],17,"slate");
      rod([404,110,0],[395,110,0],19,"chrome");
      for(let i=0;i<2;i++)rod([391,110+i*6,0],spot(0,i*4),sqrt(ambient[i]),i?"glow":"laser",2.8*sqrt(ambient[i]));
      k.hoop([405,110,24],22,3,"steel");
      for(let i=0;i<3;i++){
        const t=i*tau/3;
        disc(k,[405+18*sin(t),110-18*cos(t),26],4.5,i===mode?"sun":"dark",3);
      }
      const a=mode*tau/3;
      rod([405,110,26],[405+18*sin(a),110-18*cos(a),26],2.5,"sun");
      box([232,26,18],59,17,21,"slate");
      box([off?219:245,26,33],17,12,12,off?"red":"mint");
    }
    const left=[57,193,56],right=[187,193,56],tip=[122,93,56];
    prism([[45,200],[122,78],[199,200]],51,13,"dark");
    const lattice=(i,j)=>[122+(i-2*j)*65/12,93+i*100/12,58.5];
    for(const i of [3,6,9]){
      rod(lattice(i,0),lattice(i,i),1,"slate");
      rod(lattice(i,i),lattice(12,i),1,"slate");
      rod(lattice(i,0),lattice(12,12-i),1,"slate");
    }
    for(const [a,b,c] of [
      [lattice(12-r,0),lattice(12-r,12-r),"laser"],
      [lattice(g,g),lattice(12,g),"glow"],
      [lattice(d[2],0),lattice(12,12-d[2]),"ray"]
    ])rod([a[0],a[1],60],[b[0],b[1],60],.95,c);
    path([left,right,tip,left].map(([x,y])=>[x,y,60]),1.55,"steel");
    const lever=(x,y)=>[122+(x-132)*65/96,93+(y-26)*100/156,63];
    const knob=lever(132+8*(d[2]-g),26+13*(12-r));
    for(const [p,c] of [[tip,"laser"],[left,"glow"],[right,"ray"]])disc(k,[p[0],p[1],60],4,c,4);
    ball(knob,8,"chrome");
    box([366,194,51],117,31,42,"slate");
    box([366,153,54],115,54,21,"dark");
    for(const [i,c] of [mixed,reference].entries()){
      const x=338+56*i;
      rod([x,153,64],[x,153,68],21,c);
      k.hoop([x,153,68],21,1.6,"steel");
    }
    rod([323,193,76],[409,193,76],2,"dark");
    for(let i=0;i<=3;i++)box([323+86*i/3,202,74],2,8,3,"chalk");
    box([323+86*(total-2)/6,193,78],14,16,8,"brass");
    k.pad("配色スティック",knob,"mix",plateMap(36,26,228,182,lever));
    k.slide("光量調節器",[323+86*(total-2)/6,193,78],"total",[[323,193,78,48,214],[409,193,78,264,214]]);
    if(k.final){
      mark("横の照明のフィルター環",[405,110,26],"filter");
      mark("主照明スイッチ",[off?219:245,26,33],"blackout");
    }
  });

  solid("fiber-optics",(k,[a,c,g,l,s,fitted,last])=>{
    const {box,rod,path,hoop,mark}=k;
    k.view(-13,15,[236,k.final?109:125,0],k.final?508:484);
    k.baseplate(235,218,455,164);
    const n=k.final?[1.48,1.45,1.41,1.36][c]:1.45,axis=[1,0,0];
    // The clear annulus ends 17 units beyond the core. The two
    // crossings at y=82 and y=65 must remain separately visible.
    k.lathe([110,115,0],[[33,0],[50,0],[50,300],[33,300],[33,0]],"glass",axis);
    rod([110,115,0],[410,115,0],33,"haze");
    for(const sign of sides){
      rod([110,115+33*sign,0],[410,115+33*sign,0],.95,"ray");
      rod([110,115+50*sign,0],[410,115+50*sign,0],.9,"chrome");
    }
    for(const x of [117,402]){
      hoop([x,115,0],50,3,"chrome",axis);hoop([x,115,0],33,1.8,"steel",axis);
      box([x,190,0],22,54,50,"slate");
    }
    for(let j=0;j<4;j++)hoop([368+j*6,115,0],50,1.7,k.final&&j===c?"sun":"slate",axis);
    // The clip follows the real point of contact while the sight remains
    // outside the cladding. Calibrate each detent in the projected view.
    const current=k.final?k.prior[0]?.length===7:last!=null;
    const index=[1.48,1.45,1.41,1.36];
    const first=i=>110+33/Math.tan(Math.asin(sin(rad(i))/1.5));
    const bound=v=>110+33*v/sqrt(1.5**2-v**2);
    const cursor=(hi,h,z,y)=>{
      const x=first(a),marks=[];
      rod([first(hi),h,z],[first(10),h,z],2.5,"steel");
      for(let i=hi;i>=10;i-=2){
        const p=first(i);
        marks.push([p,h,z+9,Math.round(p),y]);
        box([p,h+(k.final?6:-6),z],1.7,9,2.7,"chalk");
      }
      box([x,h,z],17,15,13,"brass");
      box([x,h,z+7],4,15,2,"glow");
      k.slide(k.final?"青い光の入射点":"2 本の光の入射点",[x,h,z+9],k.final?"aim":"pair",marks);
    };
    if(current&&!k.final){
      const measured=last===a,ref=bound(index[c]);
      // Draw the reticle in the meridional ray plane. A mark on the front
      // of the cylinder gives the wrong side of the limit when tilted.
      for(const side of [-1,1]){
        const h=115+side*42;
        rod([ref,h,0],[407,h,0],1.35,"blue");
        k.prism([[ref-5,h+side*6],[ref+5,h+side*6],[ref,h-side*5]],0,2.6,"ray");
      }
      for(let j=0;j<8;j++)rod([ref,75+10*j,0],[ref,80+10*j,0],1.15,"ray");
      for(const [i,d,mat] of [[a,-1,"glow"],[a+2,1,"sun"]]){
        const b=Math.asin(sin(rad(i))/1.5),x=first(i),w=x-110,wall=115+d*33;
        const p=t=>[110-t*cos(rad(i)),115-d*t*sin(rad(i)),0];
        rod(p(105),p(86),8.8,"dark");rod(p(86),p(77),8,"chrome",5.5);
        for(const t of [90,96,102])rod(p(t),p(t+2),9,"steel");
        rod(p(77),p(74),4,mat);
        rod([110,115,-29],[...p(95).slice(0,2),-29],3,"steel");
        rod([...p(95).slice(0,2),-29],p(95),3,"chrome");
        if(!measured){
          // Aiming marks only. Nothing past the wall can reveal a result.
          for(let q=3;q<74;q+=13)rod(p(q),p(q+6),1.45,mat);
          const point=t=>[110+w*t,115+d*33*t,0];
          for(let j=0;j<10;j++)rod(point(j/10),point(j/10+.052),1.55,mat);
          hoop([x,wall,0],4.2,1.55,mat);
        }else{
          const points=[p(74),p(0),[x,wall,0]];
          if(1.5*cos(b)>n){
            let j=3;
            for(;j*w<300;j+=2)points.push([110+j*w,115+(j%4===1?d:-d)*33,0]);
            const h=115+d*33*(1-abs(((300/w+1)%4)-2));
            points.push([410,h,0],[460,h+(j%4===3?-d:d)*50*Math.tan(rad(i)),0]);
          }else{
            const t=Math.tan(Math.acos(1.5*cos(b)/n)),r=min(410-x,17/t);
            points.push([x+r,wall+d*r*t,0]);
            if(17/t<=410-x)k.ball([x+r,115+d*50,0],4,mat);
          }
          path(points,2,mat);k.ball([x,wall,0],3.8,mat);
        }
      }
      // An array of four labelled reference samples. The selector frames
      // one chip while its predicted critical line moves across the fibre.
      box([115,196,60],188,65,16,"dark");box([115,196,69],183,62,3,"slate");
      const chip=j=>[70+90*(j%2),181+30*(j>>1),75];
      for(let j=0;j<4;j++){
        const [x,h,z]=chip(j);
        box([x,h,z],78,24,6,"steel");
        box([x-15,h,z+4],36,18,3,"glass");
        for(let q=0;q<=j;q++)box([x+10+q*7,h,z+4],3,13,2,"chalk");
        if(j===c)for(const t of [-1,1]){
          box([x,h+12*t,z+8],81,3,6,"brass");box([x+39*t,h,z+8],3,26,6,"brass");
        }
      }
      const [x,h,z]=chip(c);
      box([x,h,z+9],18,14,6,"blue");
      for(const p of [first(28),first(10)])rod([p,43,0],[p,65,0],2,"slate");
      rod([first(a),45,0],[first(a),62,0],2,"brass");
      k.prism([[first(a)-6,61],[first(a)+6,61],[first(a),72]],0,3,"glow");
      k.pad("クラッドの比較片",[x,h,z+13],"standard",[[70,181,88,78,186],[160,181,88,126,186],[160,211,88,126,220],[70,211,88,78,220]]);
      cursor(28,43,0,46);
      // The pulse switch is live. The four numbered atlas parts retain
      // their teaching order, including links printed before this model.
      rod([52,44,-30],[52,216,-30],3.5,"slate");
      box([52,44,-18],48,33,24,"slate");
      disc(k,[52,44,-2],13,"steel",7);
      disc(k,[52,44,5],10,measured?"glow":"sun",7);
      mark("2 本の光で測定",[52,44,9],"flash");
      k.atlas?.(["光ファイバーのコア",[163,115,33]],["クラッド",[348,77,29]],0,1);
      return;
    }
    const follow=(i,mat)=>{
      const b=Math.asin(sin(rad(i))/1.5),w=33/Math.tan(b);
      const pt=r=>[110-r*cos(rad(i)),115+r*sin(rad(i)),0];
      // Narrow barrels fit side by side at the fixed 12° separation.
      rod(pt(106),pt(85),8.8,"dark");rod(pt(85),pt(77),8,"chrome",5.5);
      for(const d of [90,96,102])rod(pt(d),pt(d+2),9,"steel");
      rod(pt(77),pt(74),4,mat);
      rod(pt(74),pt(0),1.7,mat);
      rod([110,115,-31],[...pt(95).slice(0,2),-31],3,"steel");
      rod([...pt(95).slice(0,2),-31],pt(95),3,"chrome");
      const rays=[pt(0)];let good=false;
      if(1.5*cos(b)>n){
        let j=1;for(;j*w<300;j+=2)rays.push([110+j*w,j%4===1?82:148,0]);
        const y=82+33*abs(((300/w+1)%4)-2),end=y+(j%4===3?50:-50)*Math.tan(rad(i));
        rays.push([410,y,0],[460,end,0]);
        good=mat==="glow"&&abs(end-160)<=10;
      }else{
        const t=Math.tan(Math.acos(1.5*cos(b)/n)),r=min(300-w,17/t);
        rays.push([110+w,82,0],[110+w+r,82-r*t,0]);
        k.ball([110+w,82,0],3.4,mat);
        if(17/t<=300-w)k.ball([110+w+r,65,0],3.9,mat);
        good=mat==="sun"&&(fitted?17/t<=300-w&&abs(s-110-w-r)<=14:abs(s-110-w)<=14);
      }
      path(rays,1.8,mat);
      return good;
    };
    const hit=follow(a,"glow");
    if(k.final){
      const catchLight=follow(a+12,"sun");
      box([460,142,0],9,149,42,"slate");box([454,160,0],6,20,32,hit?"glow":"brass");
      for(let j=0;j<4;j++){
        const y=-4+17*j;
        box([260,y,-11],278,14,14,c===j?"blue":"slate");
        rod([128,y,0],[391,y,0],2,"chrome");
        for(const x of [128,391])box([x,y,0],6,13,10,"steel");
      }
      const y=-4+17*c;
      for(let i=0;i<=13;i++)box([128+20*i,y,3],1.9,i%5?7:12,2,"chalk");
      const surface=!fitted&&s!==350?79:62;
      box([s,y,6],24,13,15,"brass");rod([s,y,10],[s,surface,10],2,"brass");
      box([s,surface,0],28,6,22,catchLight?"glow":"brass");
      box([s,y,14],3,13,2,"chalk");
      for(const j of sides)box([s+j*13,surface-3,11],2.5,11,3,"steel");
      k.pad("クラッド交換と吸収板の位置合わせ",[s,y,13],"sleeve",[[128,-4,13,128,14],[391,-4,13,391,14],[391,47,13,391,74],[128,47,13,128,74]]);
      mark("受光窓",[453,160,18]);
    }else{
      mark("光ファイバーのコア",[204,115,33]);mark("クラッド",[335,77,29]);
    }
    if(!k.final){
      box([350,197,63],177,38,26,"slate");
      rod([278,191,78],[422,191,78],3,"chrome");
      for(let j=0;j<4;j++)box([278+j*48,206,77],13,6,2,c===j?"sun":"steel");
      box([278+48*c,191,77],22,19,12,"blue");
      // Retain only the measured bounds, never the unknown cutoff.
      for(const [v,mat] of [[g,"glow"],[l,"sun"]])if(v>=10&&v<=30){
        const x=24+(v-10)*9.5;
        k.prism([[x-6,180],[x+6,180],[x,190]],84,4,mat);
      }
      k.slide(k.final?"クラッド切替レバー":"屈折率の推定目盛り",[278+48*c,191,83],"coat",[[278,191,83,270,209],[422,191,83,450,209]]);
    }
    if(current){
      cursor(30,158,41,154);
      for(const side of [first(30),first(10)])rod([side,158,41],[side,158,24],2,"steel");
      rod([first(a),158,41],[first(a),158,24],2.5,"brass");
      // The normal is a reference, never a second path in the core.
      for(let j=0;j<7;j++)rod([first(a),85+j*9,0],[first(a),89+j*9,0],1.1,"chalk");
      for(const [v,h,m] of [[1.45,172,"chalk"],[n,182,"ray"]]){
        const x=bound(v);
        if(x>=first(30))box([x,h,41],3,9,2,m);
        else k.arrow([214,h,41],[196,h,41],1.45,m);
      }
      return;
    }
    box([119,200,61],212,31,30,"dark");
    rod([24,196,79],[214,196,79],3,"steel");
    for(let j=0;j<=10;j++)box([24+19*j,209,77],2,8,2,"chalk");
    if(k.final){
      // A white notch is held at the original measured cladding; the blue
      // limit can move beyond the input scale when both beams are guided.
      const cutoff=index=>Math.asin(sqrt(1.5**2-index**2))*180/PI;
      const toX=i=>24+(i-10)*9.5;
      box([toX(cutoff(1.45)),182,78],4,8,3,"chalk");
      if(cutoff(n)<=30)box([toX(cutoff(n)),209,80],4,10,3,"ray");
      else k.arrow([214,208,80],[231,208,80],1.5,"ray");
    }
    const x=24+(a-10)*9.5;
    box([x,196,79],15,15,14,"brass");
    k.slide("光源の微動ねじ",[x,196,86],"beam",[[24,196,86,28,209],[214,196,86,218,209]]);
  });

  solid("human-eye",(k,state)=>{
    const [D,h,seen,F,N,rail]=state,trial=k.final&&rail!=null,join=rail===1;
    const focus=p=>190+8000/(D+p-h/2);
    const {box,ball,rod,path,hoop,mark}=k;
    k.view(18,13,[231,115,0],465);
    k.baseplate(229,225,446,161);
    const near=k.final&&h===8,y=join?95:k.final?near?134:56:94,m=near?N:F;
    const x=190+8000/(D+m-h/2),r=8+5*(D-51),obj=k.final?41:17+(h-1)*15;
    // Translation of the whole eye carriage selects one of two segments.
    // Carry the model from underneath. A brass block seen through
    // the globe used to hide the two converging rays.
    box([259,219,-52],72,10,43,"dark");
    for(const x of [243,275]){
      rod([x,214,-52],[x,y+47,-52],5,"steel");
      rod([x,y+47,-52],[x,y+47,0],5,"slate");
    }
    box([259,y+47,0],48,8,54,"slate");
    ball([264,y,0],94,"glass",46,46);
    for(const z of [-25,0,25]){
      const t=sqrt(1-(z/46)**2);
      path(sample(36,u=>[264+89*t*cos((u-.5)*2.32),y+44*t*sin((u-.5)*2.32),z]),z===0?2.7:1.5,"copper");
    }
    hoop([180,y,0],26,4,"blue",[1,0,0]);
    // Accommodation changes the actual axial thickness. Preserve
    // the common principal plane of this reduced eye at x=190.
    ball([190,y,0],r,"haze",31,31);
    path(sample(36,t=>[190+r*cos(tau*t),y+31*sin(tau*t),0]),1.6,"ray");
    for(const j of sides){
      const pos=[220,y+37*j,0];
      rod(pos,[190,y+30*j,0],2.6,"copper");
      rod([186,y+32*j,-18],[190,y+24*j,-18],2.1,"steel");
    }
    for(const j of sides){
      rod([187,y+30*j,-10],[222,y+37*j,-10],2,"red");
      const f=join?focus(j<0?F:N):x,tone=join?j<0?"ray":"sun":abs(x-350)<.01?"glow":"sun";
      path([[obj+4,y,0],[190,y+j*22,0],[f,y,0],[381,y-j*22*(381-f)/(f-190),0]],1.5,tone);
      if(join)ball([f,y,0],3.4,tone);
    }
    rod([350,y-20,0],[350,y+20,0],2.5,"sun");
    if(!join)ball([x,y,0],3.8,abs(x-350)<.01?"glow":"uv");
    // A threefold enlarged section beside the eye resolves the
    // sign of the defocus at the half-dioptre detents.
    const Y0=join?24:k.final?(near?44:149):184,X0=303,spot=X0+3*(x-350);
    box([X0,Y0,-20],trial?146:137,45,10,"dark");
    for(let i=-5;i<=5;i++)box([X0+12*i,Y0+14,-13],1.9,i%2?5:10,2,"chalk");
    box([X0,Y0-3,-12],3,31,3,"sun");
    rod([X0-62,Y0-3,-10],[X0+62,Y0-3,-10],1,"steel");
    if(!join)ball([spot,Y0-3,-7],5,abs(x-350)<.01?"glow":"uv");
    if(!join)rod([spot,Y0-3,-7],[spot,Y0+14,-7],1.6,abs(x-350)<.01?"glow":"uv");
    rod([369,Y0,-20],[403,Y0,-20],4,"steel");
    if(k.final){
      box([41,117,-40],11,204,14,"slate");box([145,118,-40],12,205,14,"slate");
      box([234,220,0],407,9,33,"dark");
      for(const [i,power] of [F,N].entries()){
        const Y=i?134:56;
        box([41,Y,0],8,52,72,i?"ceramic":"dark");
        for(let j=-2;j<=2;j++)box([46,Y+j*8,0],2,3,j*3+43,i?"slate":"chalk");
        if(i)rod([48,Y-22,0],[48,Y+22,0],2,"copper");
        hoop([145,Y,0],trial?35:32,3,Y===y?"brass":"slate",[1,0,0]);
        if(power){
          const sag=trial?abs(power)*2.8:abs(power)*4;
          const face=(s,t)=>[31*t,s*(2+sag*(power<0?t*t:1-t*t))];
          k.lathe([145,Y,0],[...sample(7,t=>face(-1,t)),...sample(7,t=>face(1,1-t))],"glass",[1,0,0]);
          const edge=face(-1,1)[1];
          hoop([145+edge,Y,0],30,1.5,power<0?"blue":"brass",[1,0,0]);
        }
        ball([146,Y+24,29],5,seen&(1<<i)?"glow":"rubber");
      }
      if(trial){
        // One ring drives the whole prescription, the second only the
        // reading segment. The end stops match the two planar dials.
        for(const [j,power] of [F,N-F].entries()){
          const x0=j?285:91,x2=j?282:92,n=j?8:6,index=2*(power+(j?0:3)),c=j?"brass":"blue";
          const point=(i,r)=>[r*sin(rad(270*i/n-135)),-r*cos(rad(270*i/n-135))];
          const pt=(i,r,z)=>{const [a,b]=point(i,r);return [x0+a,190+b,z];};
          box([x0,208,53],52,23,32,"slate");
          disc(k,[x0,190,54],30,"slate",23);
          disc(k,[x0,190,68],27,"dark",7);
          k.hoop([x0,190,71],28,2,c);
          for(let t=0;t<=n;t++)rod(pt(t,t%2?22:18,73),pt(t,25,73),1.5,"chalk");
          const p=pt(index,23,79);
          rod([x0,190,77],p,3.3,c);ball(p,5.5,j?"sun":"ray");
          k.slide(j?"加入リングを回す":"基準リングを回す",p,j?"addition":"baseRing",sample(n*4,t=>{
            const [a,b]=point(t*n,24);
            return [...pt(t*n,23,79),x2+a,208+b];
          }));
        }
        box([247,y+44,33],34,9,46,"slate");
        rod([247,y+44,53],[217,y+30,53],4,"chrome");ball([217,y+30,53],8,"mint");
        k.slide("眼球台を動かす",[217,y+30,53],"carriage",[[217,86,53,259,56],[217,164,53,259,134]]);
        for(const [j,pow] of [F,N].entries()){
          const t=56+78*j;
          rod([145,t+24,-28],[145,t+24,-40],3,"slate");
          if(join){
            const dx=X0+3*(focus(pow)-350);
            ball([dx,Y0-7+10*j,-7],4,j?"sun":"ray");
            rod([dx,Y0-7+10*j,-7],[dx,Y0+14,-7],1.45,j?"sun":"ray");
          }
        }
      }else{
      mark(near?"遠い黒板を見る":"手元の本を見る",[41,near?56:134,32],near?"far":"read");
      const region=plateMap(12,17,455,223,(x,y)=>[x,y,0]);
      for(const [i,power] of [-2,-1.5,1.5,2].entries()){
        const x=38+114*i,at=power===F?[145,56,0]:power===N?[145,134,0]:[x,197,0];
        if(power!==F&&power!==N){
          hoop(at,17,2,power<0?"blue":"brass");ball(at,16,"glass",16,2+abs(power));
        }
        box([x,215,0],36,7,20,"slate");
        for(let j=0;j<2*abs(power);j++)box([x-9+6*j,215,11],2,5,1,power<0?"ray":"sun");
        k.pad((power>0?"+":"")+power+" D",at,"plus"+power,region);
      }
      }
    }else{
      box([obj,y,0],7,69,65,"dark");for(let i=-2;i<=2;i++)box([obj+4,y+i*10,0],1,4,30+6*i,"chalk");
      rod([obj,128,0],[obj,174,0],4,"steel");box([obj,176,0],24,17,40,"brass");
      box([81,191,0],147,15,38,"dark");
      for(let j=0;j<=8;j++)box([17+15*j,190,20],1,8,2,"chalk");
      for(let i=0;i<2;i++){
        k.stand(35+i*90,194,0,224);
        ball([35+i*90,214,24],7,seen&(1<<i)?"glow":"rubber");
      }
      k.slide("視標レール",[obj,y,24],"chart",[[17,y,24,17,94],[137,y,24,137,94]]);
      mark("水晶体",[190,y,30]);mark("網膜",[350,y,0]);
    }
    box([427,118,-18],46,197,30,"slate");box([427,217,-18],49,15,45,"dark");
    rod([427,30,7],[427,158,7],3,"chrome");
    if(k.final)rod([427,62,7],[427,126,7],4,"mint");
    for(let j=0;j<=4;j++)box([439,30+j*32,-2],11,2,2,"chalk");
    const Y=158-64*(D-51);
    box([427,Y,7],23,14,15,"brass");
    k.slide("眼の調節レバー",[427,Y,15],"muscle",[[427,30,15,427,30],[427,158,15,427,158]]);
  });

  solid("camera-exposure",(k,[f,t,shot,pan,speedDial,slit])=>{
    const {box,rod,path,hoop,prism,mark}=k;
    k.view(26,13,[239,120,0],443);
    k.baseplate(237,210,430,174);
    const E=8*t/f**2,r=89/f,dx=2*t-pan;
    box([145,134,-4],201,133,79,"dark");
    box([64,134,14],48,117,78,"rubber");
    box([145,59,-4],60,26,51,"slate");box([145,59,23],34,15,8,"water");
    box([145,202,-3],98,14,55,"steel");
    rod([152,131,23],[152,131,70],62,"slate");
    for(const z of [39,46,53,70])hoop([152,131,z],62,2.5,"chrome");
    rod([152,131,70],[152,131,76],57,"rubber");
    for(let i=0;i<9;i++){
      const a=tau*i/9,b=a+tau/9;
      const p=(u,v)=>[152+u*cos(v),131+u*sin(v)];
      prism([p(r,a),p(r,b),p(56,b+.4),p(56,a+.4)],78,2,i%2?"dark":"slate");
    }
    rod([152,131,77],[152,131,79],r,"water");
    hoop([152,131,79],r,1.4,"steel");
    if(k.final){
      const stops=[11,8,5.6,4,2.8,2.5];
      for(const n of stops){
        const a=89/n;
        box([152+a,138,81],1.6,n===f?8:4,2,n===f?"sun":"steel");
      }
      k.ball([152+r,131,81],3.4,"brass");
    }
    rod([72,56,0],[72,68,0],15,"brass");
    rod([219,59,0],[219,71,0],13,shot?"mint":"red");
    const h=PI*(t/8+.5);
    rod([72,55,0],[72+13*cos(h),55,13*sin(h)],2,"dark");
    if(speedDial!=null){
      const speed=speedDial/10,E=8*slit/(speed*f*f);
      const back=E<.95?"dark":E>1.05?"steel":"slate";
      k.view(10,10,[244,112,10],466);
      box([354,74,-14],193,122,17,"dark");
      box([354,74,-3],185,115,6,back);
      box([354,74,1],184,2,2,"steel");
      k.stand(354,135,-20,209);
      for(const x of [269,439])for(let j=0;j<12;j++)box([x,24+9*j,1],6,4,3,"rubber");
      for(const [i,g] of [speed/2,speed/2.4].entries()){
        const y=58+i*55,x=354+(i?-1:1)*speed*5,c=i?"mint":"brass";
        const at=(a,b,z=6)=>[x+g*a,y+b,z];
        for(const j of sides){
          hoop(at(j*19,0,3),10,1,"steel");
          path(sample(30,t=>at(j*19+10*cos(tau*t),10*sin(tau*t))),1.55,"chalk");
          k.ball(at(j*19,0),1.9,c);
        }
        path([at(-19,0),at(-10,-14),at(1,0),at(-19,0),at(12,-15),at(-10,-14)],1.5,c);
        path([at(19,0),at(10,-17),at(16,-19)],1.6,c);
        path([at(-8,-16),at(0,-9),at(-5,0)],2,"steel");
        rod(at(-8,-16),at(1,-26),4.3,c);
        path([at(1,-26),at(8,-20),at(15,-19)],1.7,c);
        k.ball(at(6,-30),4.2*g,"ceramic",4.2,3);
        rod(at(0,-33),at(10,-34),2,"hot");
        disc(k,[283,y-17,2],3,c,4);
        if(i)disc(k,[291,y-17,2],3,c,4);
      }
      box([350,172,10],196,70,46,"slate");
      box([350,200,21],199,18,49,"rubber");
      const dial=(d,r,z)=>[293+r*sin(rad((d-22)*13.5)),170-r*cos(rad((d-22)*13.5)),z];
      disc(k,[293,170,39],33,"dark",15);
      hoop([293,170,47],32,2,"chrome");
      for(let d=12;d<=32;d++)rod(dial(d,d%2?26:22,48),dial(d,29,48),1,"chalk");
      const handle=dial(speedDial,24,54);
      rod([293,170,52],handle,3,"brass");
      k.ball(handle,6,"sun");
      k.slide("フィルム送り車",handle,"spool",sample(60,t=>{
        const n=12+t*20,a=rad((n-22)*13.5);
        return [...dial(n,24,54),266+32*sin(a),185-32*cos(a)];
      }));
      const edge=338+8*slit;
      box([386,166,35],108,42,7,"dark");
      box([(338+edge)/2,166,41],8*slit,32,4,"sun");
      box([(edge+434)/2,166,42],434-edge,33,6,"steel");
      for(let j=0;j<=22;j++)box([338+4*j,152,47],1.4,j%2?4:7,1,"rubber");
      rod([edge,150,51],[edge,183,51],3,"chrome");
      k.slide("スリットの幅を変える",[edge,166,51],"slit",[[346,166,51,342,181],[426,166,51,442,181]]);
      box([386,197,48],99,5,3,"steel");box([386,197,50],7,7,3,"mint");
      const pointer=386+clamp(Math.log2(E)*47,-47,47);
      prism([[pointer-4,186],[pointer+4,186],[pointer,198]],55,3,"brass");
      k.slide("絞り羽根",[152+r,131,80],"aperture",[11,2.5].map(d=>[152+89/d,131,80,105+212/d,98]));
      mark("現像する",[219,59,0],"develop");
      return;
    }
    box([353,116,-12],141,139,23,"steel");
    box([353,116,1],131,128,5,E>1.05?"ceramic":E<.95?"rubber":"slate");
    k.stand(353,150,-14,209);
    // Magnified sensor. Positive compensation moves fence posts to the
    // left while the bib trails by the difference of two displacements.
    prism([[289,92],[307,73],[331,94],[372,71],[417,94],[417,124],[289,124]],5,2,"blue");
    prism([[289,105],[306,98],[335,114],[385,93],[417,100],[417,124],[289,124]],7,2,"slate");
    box([353,126,7],128,14,2,"water");box([353,134,10],128,2,2,"brass");
    for(let i=0;i<5;i++){
      const x=303+27*i;
      rod([x,131,10],[x,140,10],1,"sun");
      if(pan)box([x-min(x-289,2.6*pan)/2,136,11],min(x-289,2.6*pan),9,1,"smoke");
    }
    for(const j of sides){
      hoop([353+14*j,145,13],8,1.4,"rubber");
      if(dx)hoop([353+2.6*dx+14*j,145,13],8,1,"smoke");
    }
    path([[339,145,13],[347,132,13],[353,145,13],[339,145,13],[347,132,13],[361,132,13],[353,145,13]],1.4,"chalk");
    path([[367,145,13],[360,127,13],[364,127,13]],1.4,"chalk");
    path([[347,132,13],[356,136,13],[353,145,13]],2,"rubber");
    rod([347,132,13],[354,112,13],5,"hot");
    path([[354,114,13],[357,126,13],[364,127,13]],1.8,"brass");
    k.ball([357,108,13],4,"ceramic");
    k.ball([356,105,13],5,"red",2,4);
    box([352,122,18],12,14,2,"dark");
    if(dx)box([352+1.3*dx,122,20],2.6*abs(dx),13,1,"smoke");
    for(let i=0;i<=min(6,abs(dx));i++){
      const x=352+2.6*dx*i/(min(6,abs(dx))||1);
      path([[x-3,118,21],[x+3,118,21],[x-2,126,21]],i?.8:1.3,i?"smoke":"chalk");
    }
    // The exposure meter reads full stops relative to a metered
    // exposure. A single stop is a doubling, independent of panning.
    box([353,165,5],128,16,4,"dark");
    for(let j=-5;j<=5;j++)box([353+11*j,165,8],j?1.5:2.5,j?6:13,2,"chalk");
    const pointer=353+11*Math.log2(E);
    k.prism([[pointer-4,158],[pointer+4,158],[pointer,167]],11,2,abs(E-1)<=.05?"glow":"hot");
    const stop=353+2.6*dx;
    for(let i=-8;i<=8;i++)box([353+5.2*i,61,12],1.2,i?5:11,2,"steel");
    rod([353,68,12],[stop,68,12],1,"sun");k.ball([stop,68,12],3.5,"brass");
    if(k.final)k.slide("ゼッケンの残像マーカー",[stop,68,12],"pan",[16,0].map(v=>[353+2.6*(2*t-v),68,12,330+5*(2*t-v),39]));
    // Cutaway strip below the exposure shows the moving curtains' separation.
    const edge=303+12*t;
    box([353,188,3],145,29,15,"dark");
    box([353,188,12],133,21,4,"sun");
    box([292,188,16],23,22,4,"slate");box([(420+edge)/2,188,16],420-edge,22,5,"slate");
    rod([edge,176,20],[edge,200,20],2.5,"chrome");
    for(let i=0;i<=16;i++)box([303+6*i,199,20],1.6,i%2?4:7,2,"steel");
    k.slide("シャッターの後幕",[edge,187,21],"time",[[309,187,21,219,211],[399,187,21,414,211]]);
    if(k.final)k.slide("絞り羽根",[152+r,131,80],"iris",[11,2.5].map(d=>[152+89/d,131,80,105+212/d,98]));
    mark("撮影ボタン",[219,59,0],"snap");
  });

  function relayStand(k,state){
    const {box,ball,rod,hoop,path}=k;
    const [f,g,d,,,,v,w]=state,{at,hole,ratio,miss}=kit.studio.relay(state);
    const X=t=>80+10*t,Y=t=>105+8*t,z=w*8,x=X(d),y=Y(v);
    k.view(-29,10,[239,116,11],491);
    opticalRail(k,18,472);
    mount(k,28,128);
    for(const j of sides)emitter(k,[11,Y(j),0],[55,Y(j),0],j<0?"glow":"sun");
    lens(k,80,105,32,f<0);
    mount(k,x,177);
    box([x,178,z/2],24,9,62,"slate");
    rod([x,178,z],[x,y+58,z],4,"chrome");
    const face=(j,t)=>[58*t,j*(2+100*(1-t*t)/g)];
    k.lathe([x,y,z],[...sample(8,t=>face(-1,t)),...sample(8,t=>face(1,1-t))],"glass",[1,0,0]);
    hoop([x,y,z],59,4,"dark",[1,0,0]);
    for(const j of sides)hoop([x+j*3,y,z],58,1.9,"chrome",[1,0,0]);
    for(let j=0;j<g/5;j++)ball([x, y-58,z-9+5*j],2,"sun");
    for(let i=0;i<=35;i++)box([X(i),203,30],1.5,i%5?6:12,2,"chrome");
    box([x,202,34],4,14,3,"sun");
    for(const t of [25,35]){
      const p=X(t);
      mount(k,p,185);
      box([p,105,0],3,166,103,"glass");
      for(const j of sides){
        rod([p,22,52*j],[p,188,52*j],2.4,"slate");
        rod([p,105+j*83,-52],[p,105+j*83,52],2.4,"steel");
        const [a,b]=hole(t,j),h=Y(a),z=8*b;
        const target=(dx,dy)=>[p-2,h+dy,z+dx];
        if(j<0)path([target(0,-8),target(8,5),target(-8,5),target(0,-8)],1.6,"chalk");
        else hoop(target(0,0),7,1.4,"chalk",[1,0,0]);
        const [l,r]=at(t,j);
        const [a0,b0]=at(t,-j),centre=[p-2,Y(l),r*8];
        // At a crossover the two rays share one impact. Use a ring
        // around the same point so both colours remain visible.
        if(j>0&&Math.hypot(l-a0,r-b0)<1e-8)hoop(centre,5.3,1.6,"sun",[1,0,0]);
        else ball(centre,3.4,j<0?"glow":"sun");
      }
      const h=miss(t);
      box([p,16,0],10,9,38,"slate");
      for(const j of sides)ball([p-5,16,j*10],3.1,h<=.15?"glow":"hot");
    }
    for(const j of sides){
      const ray=t=>{const [a,b]=at(t,j);return [X(t),Y(a),8*b];};
      path([[55,Y(j),0],[80,Y(j),0],[x,Y(j*ratio),0],ray(25),ray(35)],1.5,j<0?"glow":"sun");
    }
    k.mark("前のレンズを交換",[80,77,14],"polarity");
    k.mark("後ろのレンズを交換",[x,y-53,z+27],"turret");
    k.slide("後ろのレンズ台を移動",[x,192,32],"distance",[[160,192,32,101,169],[250,192,32,173,169]]);
    // An enlarged cross slide drives the two transverse translations.
    // It remains usable even when a target is viewed almost edge-on.
    box([276,173,87],82,78,13,"slate");
    box([276,208,63],82,14,46,"dark");
    for(let i=-4;i<=4;i++){
      box([276+8*i,173,94],1,64,1,"steel");
      box([276,173+8*i,94],64,1,1,"steel");
    }
    box([276+16*w,173,96],3,68,2,"brass");box([276,173+16*v,97],68,3,2,"brass");
    const to=(a,b)=>[276+a-252,173+b-190,101];
    const knob=to(252+16*w,190+16*v);
    ball(knob,6,"mint");
    k.pad("十字台を微調整",knob,"cross",plateMap(220,158,284,222,to));
  }
  solid("lens-combination",(k,state)=>{
    if(state.length>6)return relayStand(k,state);
    const [f,g,d,z,lo,hi]=state;
    const {box,ball,rod,path,mark}=k;
    k.view(-15,8,[233,117,0],493);
    opticalRail(k,20,462);
    const X=t=>80+10*t,x=X(d),s=X(z),q=1-d/f,m=-1/f-q/g,H=t=>q+(t-d)*m;
    // One interval on the screen is half the width of the input beam.
    for(let u=53;u<s-5;u+=14)rod([u,105,0],[min(s-3,u+6),105,0],.8,"steel");
    mount(k,31,127);
    for(const j of sides)emitter(k,[10,105+j*12,0],[54,105+j*12,0],j<0?"glow":"sun");
    lens(k,80,105,32,f<0);
    mount(k,x,173);
    // The rear lens becomes flatter at longer focal lengths.
    const face=(j,t)=>[68*t,j*(2+100*(1-t*t)/g)];
    k.lathe([x,105,0],[...sample(6,t=>face(-1,t)),...sample(6,t=>face(1,1-t))],"glass",[1,0,0]);
    for(let i=1;i<=3;i++){
      const a=(i-2)*.2;
      rod([x-5,105-69*cos(a),69*sin(a)],[x+5,105-69*cos(a),69*sin(a)],2.5,i===g/5-1?"sun":"steel");
    }
    k.prism([[60,87],[55,97],[65,97]],0,6,"glow");
    ball([60,117,0],4.6,"sun");
    for(const j of sides)k.hoop([x+j*2,105,0],68,2,"chrome",[1,0,0]);
    k.hoop([x,105,0],70,3,"dark",[1,0,0]);
    for(let i=0;i<=36;i++)box([X(i),202,30],1.5,i%5?6:12,2,"chrome");
    for(const p of [x,s])box([p,201,34],3.4,15,3,"sun");
    if(hi>lo)rod([X(lo),210,34],[X(hi),210,34],1.8,"ray");
    mount(k,s,177);
    box([s,105,0],5,150,78,"glass");
    for(let t=-5;t<=5;t++)rod([s-3,105+t*12,12],[s-3,105+t*12,t?19:26],1,"chrome");
    for(const j of sides){
      rod([s,30,j*39],[s,180,j*39],2,"steel");
      rod([s,105+j*75,-39],[s,105+j*75,39],2,"steel");
      const y=v=>105+j*12*v,c=j<0?"glow":"sun";
      path([[54,y(1),0],[80,y(1),0],[x,y(q),0],[s,y(H(z)),0]],1.6,c);
      const ray=t=>[x+t*(s-x),y(q+t*(H(z)-q)),0];
      k.arrow(ray(.36),ray(.56),1.8,c);
      if(j<0)k.prism([[s-4,y(H(z))-6],[s-4,y(H(z))+5],[s-10,y(H(z))+5]],0,9,c);
      else ball([s-4,y(H(z)),0],4.8,c);
    }
    if(hi>lo)for(const t of [lo,hi])if(t!==z){
      rod([X(t),33,8],[X(t),177,8],.8,"haze");
      for(const j of sides)k.hoop([X(t),105+j*12*H(t),8],5.3,1.25,"chalk");
    }
    if(k.final){
      mark("前を交換 "+(f>0?"+":"")+f+" cm",[80,76,14],"front");
      mark("後ろを交換 +"+g+" cm",[x,41,23],"rear");
    }else mark("前の凸レンズ",[80,76,14]);
    k.slide("後ろのレンズ台",[x,192,32],"mount",[[140,192,32,140,190],[300,192,32,300,190]]);
    k.slide("スクリーン",[s,105,39],"screen",[[340,105,39,340,190],[440,105,39,440,190]]);
  });

  solid("photometry-inverse-square",(k,[a,h,lo,hi,tilt])=>{
    const {box,ball,rod,mark}=k;
    k.view(-23,18,[230,k.final&&tilt!=null?128:120,0],k.final&&tilt!=null?460:435);
    if(k.final&&tilt!=null){
      const y=200-50*h,r=Math.hypot(1.5,h);
      box([231,243,0],407,12,178,"wood");
      for(const p of [39,420]){
        rod([p,9,-79],[p,237,-79],5,"slate");
        rod([p,9,-79],[p,9,0],5,"chrome");
      }
      rod([39,9,0],[420,9,0],4,"chrome");
      box([229,9,0],24,11,20,"dark");
      rod([229,9,0],[229,y-9,0],1.5,"dark");
      rod([229,y-13,0],[229,y-8,0],7,"brass");ball([229,y,0],10,"sun");
      box([245,105,-10],11,171,3,"slate");
      for(let i=3;i<=35;i++)box([245,200-5*i,-8],i%5?5:11,1.45,2,"chalk");
      if(hi>lo)rod([252,200-50*hi,-7],[252,200-50*lo,-7],2,"ray");
      box([245,y,-6],14,2,2,"sun");
      for(const j of sides){
        const p=229+j*75,b=j<0?0:rad(tilt),s=sin(b),c=cos(b);
        const E=500*(1.5*s+h*c)/r**3,aim=(u,v,z=0)=>[p+u*c-v*s,200-u*s-v*c,z];
        for(const z of [-49,49]){
          rod([p,200,z],[p,237,z],3,"slate");
          rod([p,200,z-5],[p,200,z+5],6,"brass");
        }
        rod([p,200,-46],[p,200,46],2.4,"chrome");
        box(aim(0,-4),60,5,92,"brass",-b);
        box(aim(0,-1.5),56,2,88,"ceramic",-b);
        for(let i=0;i<5;i++)box(aim(14*cos(i*1.4),.35,24*sin(i*1.4)),16,1.5,21,["mint","hot","violet","blue","slate"][i],-b);
        rod(aim(0,0),aim(0,2.5),8,"dark");
        rod(aim(0,2.5),aim(0,3.5),clamp(sqrt(E)*.6,2,8),"sun");
        rod([229,y,0],[p,200,0],1.45,"sun");
        const l=j<0?78:min(r*50,182/c);
        for(let v=6;v<l;v+=10)rod(aim(0,v),aim(0,min(l,v+5)),1.25,j<0?"chalk":"violet");
        const meter=j<0?73:418,range=250;
        rod([meter,173,-53],[meter,237,-53],4,"steel");
        gauge(k,meter,145,-43,31,E/range,"sun",10);
        mark(j<0?"左の絵の照度計":"右の絵の照度計",aim(0,5));
      }
      const point=b=>[304+70*cos(b),200-70*sin(b),53];
      k.path(sample(32,t=>point(rad(80*t))),1.65,"chrome");
      for(let i=0;i<=16;i++){
        const b=rad(i*5),[x,y,z]=point(b),d=i%4?4:9;
        rod([x,y,z],[x+d*cos(b),y-d*sin(b),z],1.1,"slate");
      }
      const end=point(rad(tilt));
      rod([304,200,53],end,3,"brass");ball(end,7,"violet");
      k.slide("点光源のつり下げ照明",[229,y,0],"scan",[[229,25,0,175,25],[229,185,0,175,185]]);
      k.slide("右の画架の取っ手",end,"easel",sample(16,t=>{
        const p=point(rad(t*80));
        return [...p,p[0]-54,p[1]];
      }));
      return;
    }
    const x=229+50*a,y=200-50*h;
    box([231,215,-5],407,16,178,"wood");
    for(const p of [39,420]){
      rod([p,13,-79],[p,201,-79],5,"slate");
      rod([p,13,-79],[p,13,0],5,"chrome");
    }
    rod([39,13,0],[420,13,0],4,"chrome");
    for(let i=0;i<=10;i++)box([104+25*i,18,3],2,i%2?6:11,3,"chalk");
    box([39,110,-72],15,180,6,"dark");
    for(let i=3;i<=35;i++)box([39,200-5*i,-68],i%5?6:13,1.5,2,"chalk");
    box([39,y,-66],18,3,3,"sun");
    box([x,13,0],24,11,20,"dark");rod([x,13,0],[x,y-8,0],1.5,"dark");
    rod([x,y-13,0],[x,y-6,0],7,"brass");ball([x,y,0],9,"sun");
    for(const j of [-1.5,1.5]){
      const p=229+j*50,E=500*h/Math.hypot(a-j,h)**3;
      box([p,205,0],114,6,144,"brass");
      box([p,201,0],105,3,136,"ceramic");
      for(let i=0;i<5;i++)box([p+23*cos(i*1.4),198,40*sin(i*1.4)],23,2,26,["mint","hot","violet","blue","slate"][i],0,i*.6);
      // Keep the ideal measurement plane at y=200. The reference
      // normal and the incident path now have exactly the model angle.
      rod([p,198,0],[p,201,0],11,"dark");
      ball([p,197,0],clamp(sqrt(E)*.78,2,10),"sun",1.9,clamp(sqrt(E)*.78,2,10));
      for(let i=0;i<5;i++)rod([p,196-10*i,0],[p,190-10*i,0],.9,"chalk");
      rod([x,y,0],[p,200,0],1.45,"sun");
      const meter=j<0?78:381;
      rod([meter,167,-53],[meter,208,-53],4,"steel");
      gauge(k,meter,147,-43,31,min(1,E/100),E>100?"red":"sun",10);
      mark(j<0?"左の絵の照度計":"右の絵の照度計",[p,190,0]);
    }
    if(k.final){
      rod([255,200-50*hi,0],[255,200-50*lo,0],2,"ray");
      ball([255,y,0],4,"brass");
    }
    if(k.final)k.slide("点光源のつり下げ照明",[x,y,0],"lamp",[[x,25,0,175,25],[x,185,0,175,185]]);
    else k.pad("点光源のつり下げ照明",[x,y,0],"position",plateMap(50,25,300,185,(x,y)=>[x+54,y,0]));
  });

  function doublePrism(k,s){
    const {box,rod,ball,prism,path}=k;
    const {channels,i,source}=kit.studio.spectrum(s);
    k.view(-9,10,[232,121,5],478);
    k.baseplate(235,219,453,163);
    const arm=(t,d=112,z=0)=>[...source(t,d),z],pivot=arm(i,0,-60);
    for(const y of [167,177])box([180,y,0],161,9,94,y>170?"dark":"steel");
    rod([180,179,0],[180,219,0],51,"slate");
    prism([[180,30],[104,162],[256,162]],0,67,"glass");
    for(const z of [-34,34])path([[180,30,z],[104,162,z],[256,162,z],[180,30,z]],1.6,"chrome");
    path(sample(36,t=>arm(32+36*t,112,-59)),4,"steel");
    rod(pivot,[143,211,-60],6,"slate");
    rod(pivot,arm(i,112,-60),5,"brass");
    rod(arm(i,112,-60),arm(i),4,"steel");
    rod(arm(i,77),arm(i),13,"slate");
    rod(arm(i,110),arm(i,118),14,"chrome");
    rod(arm(i,76),arm(i,80),14,"brass");
    rod(arm(i,77),arm(i,0),1.8,"chalk");
    k.slide("入射筒を動かす",arm(i),"swing",sample(36,t=>[...arm(32+36*t),...source(32+36*t,112)]));
    for(const {j,swept,beam,trace,level,wire} of channels){
      const x=336+92*j,c=j?"uv":"sun";
      path(beam.map(([x,y])=>[x,y,(j-.5)*2.8]),1.45,c);
      ball([...beam[1],(j-.5)*2.8],2.7,c);
      box([x,120,-2],88,186,27,"slate");
      box([x,126,12],79,160,4,"dark");
      box([x,216,0],75,9,60,"steel");
      rod([x+34,48,21],[x+34,204,21],2,"chrome");
      for(let h=0;h<=30;h++)box([x-34,201-5*h,15],h%5?5:11,1.25,1,"chalk");
      if(trace.length>1)path(trace.map(p=>[...p,17]),1.35,c);
      if(level>=51&&level<=201)rod([x-32,level,18],[x+31,level,18],1.7,c);
      else k.arrow([x,68,18],[x,49,18],1.9,c);
      for(let p=0;p<7;p++)rod([x-30+p*9,wire,22],[x-25+p*9,wire,22],.9,"chalk");
      box([x+34,wire,22],10,12,8,"brass");
      k.slide(j?"紫の指標線":"黄色の指標線",[x+34,wire,24],j?"violetWire":"goldWire",
        [[x+34,51,24,x+28,51],[x+34,201,24,x+28,201]]);
      ball([x+8,36,13],4,swept?"glow":"steel");
      for(let i=0;i<=j;i++)ball([x-15+i*8,36,13],3.4,c);
    }
  }
  solid("prism-spectrometer",(k,s)=>{
    if(s.length>9)return doublePrism(k,s);
    const [i,g,a,b,lo,hi,uv,v,seen]=s;
    const {box,rod,path,prism,mark,hoop,arrow}=k;
    k.view(13,15,[227,116,0],483);
    k.baseplate(233,216,454,161);
    const glass=uv?1.54:1.5,color=uv?"uv":"sun",r=Math.asin(sin(rad(i))/glass),e=Math.asin(glass*sin(PI/3-r)),t=Math.tan(PI/6-r);
    const l=190-64/(sqrt(3)+t),x=190+64/(sqrt(3)-t),z=100+t*(l-190),y=100+t*(x-190);
    const alpha=k.final?2*Math.asin((1.42+g*.04+uv*v*.02)/2)-PI/3:rad(40),d=rad(i-60)+e;
    const source=h=>[l-h*cos(rad(i-30)),z+h*sin(rad(i-30)),0],arm=h=>[x+h*cos(alpha+rad(30-i)),y+h*sin(alpha+rad(30-i)),0];
    // Section through the spectrometer. The fixed prism stands on a
    // square plinth, while both arms turn about a shaft normal to XY.
    box([190,191,-5],104,47,128,"slate");
    box([190,167,0],161,6,87,"steel");
    prism([[190,36],[116.1,164],[263.9,164]],0,74,"glass");
    for(const q of [-37,37])path([[190,36,q],[116.1,164,q],[263.9,164,q],[190,36,q]],1.65,"chrome");
    rod([190,100,-62],[190,211,-62],7,"slate");
    // The two normals turn in opposite directions, making the
    // incidence/emergence symmetry visible at minimum deviation.
    for(const [p,q,f] of [[l,z,1],[x,y,-1]]){
      const normal=v=>[p+v*sqrt(3)/2,q+f*v/2,-1.8];
      for(const sign of sides)for(let j=0;j<3;j++)rod(normal(sign*(5+8*j)),normal(sign*(10+8*j)),.95,"chalk");
      k.ball([p,q,0],3.2,color);
    }
    rod([190,100,-71],[190,100,-46],10,"brass");
    rod([190,100,-46],[190,100,-42],5,"dark");
    for(const [j,pt] of [source,arm].entries()){
      const p=pt(98);
      rod([190,100,-62],[p[0],p[1],-62],4,k.final?"brass":"steel");
      rod([p[0],p[1],-62],p,4,"chrome");
      if(j){
        rod(arm(75),arm(109),11,"blue");rod(arm(109),arm(124),8,"slate");
        rod(arm(73),arm(76),12,"chrome");
        // Interrupted sight line still shows the optical axis when the
        // coloured ray falls on it and the reticle reads zero.
        for(let r=6;r<72;r+=14){
          const sight=h=>[...arm(h).slice(0,2),3.4];
          rod(sight(r),sight(r+7),1.4,"ray");
        }
      }else emitter(k,source(124),source(75),color);
    }
    path([source(75),[l,z,0],[x,y,0],[x+85*cos(e-PI/6),y+85*sin(e-PI/6),0]],1.8,color);
    // Project the telescope field on a reticle attached to the stand.
    k.stand(401,116,0,216);
    rod([401,99,-18],[401,99,20],53,"slate");
    rod([401,99,20],[401,99,22],47,"rubber");
    hoop([401,99,22],48,2.5,"chrome");
    box([401,99,24],82,8,1,"mint");box([401,99,24],1,82,1,"steel");
    const off=(d-alpha)*180/PI,h=clamp(off*8,-39,39);
    if(abs(off)<=5)box([401,99+h,26],2*sqrt(43**2-h*h),3,2,color);
    else arrow([401,99+Math.sign(off)*21,26],[401,99+h,26],1.7,color);
    for(let j=-4;j<=4;j++)box([401,99+j*8,25],11,1,1,"chalk");
    box([165,199,63],293,33,26,"slate");rod([30,194,77],[300,194,77],3,"chrome");
    for(let j=0;j<=18;j++)box([30+15*j,209,77],2,j%2?6:10,2,"chalk");
    if(hi>lo)rod([30+(lo-32)*7.5,184,79],[30+(hi-32)*7.5,184,79],1.5,color);
    for(const q of [a,b])if(q)box([30+(q-32)*7.5,181,77],9,6,3,"ray");
    const at=30+(i-32)*7.5;
    box([at,194,78],13,15,9,"brass");box([at,197,84],2,17,2,"sun");
    k.slide("入射アームの微動レバー",[at,194,83],"incidence",[[30,194,83,30,208],[300,194,83,300,208]]);
    if(k.final){
      box([391,199,63],139,33,26,"slate");rod([331,194,77],[451,194,77],3,"chrome");
      for(let j=0;j<5;j++)box([331+30*j,209,77],2,7,2,"chalk");
      box([331+30*(uv?v:g),194,78],15,16,11,"blue");
      mark(uv?"黄に戻す":"紫に切り替える",source(101),"color");
      for(let j=0;j<2;j++)k.ball([380+35*j,159,21],5,seen&(1<<j)?j?"uv":"sun":"rubber");
      k.slide(uv?"望遠鏡の差分目盛り":"望遠鏡の屈折率目盛り",[331+30*(uv?v:g),194,84],"scale",[[331,194,84,331,208],[451,194,84,451,208]]);
    }else mark("角度固定の望遠鏡",arm(100));
    mark("接眼部の十字線",[401,99,24]);mark("三角プリズム",[190,68,37]);
  });

  solid("fresnel-diffraction",(k,[d,lo,hi,a,b,q,...phase])=>{
    const {box,ball,rod,path,hoop,mark,arrow}=k,axis=[1,0,0];
    k.view(-28,14,[238,128,0],505);
    opticalRail(k,20,450);
    const x=157+10*d,mat=["blue","violet","brass","mint"];
    mount(k,45,110);emitter(k,[12,110,0],[70,110,0],"glow");
    lens(k,106,110,60);mount(k,157,176);hoop([157,110,0],62,5,"dark",axis);
    let I;
    if(!k.final){
      I=sin(tau*10/d)**2;
      k.lathe([157,110,0],[[38,-3],[59,-3],[59,3],[38,3],[38,-3]],"slate",axis);
      hoop([154,110,0],38,1.8,"brass",axis);
      for(let j=0;j<6;j++){
        const y=110+36*sin(tau*j/6),z=36*cos(tau*j/6);
        path([[70,110,0],[106,y,z],[157,y,z],[x,110,0]],1.1,"glow");
      }
      box([337,205,31],213,14,4,"dark");
      for(let j=8;j<=28;j++)box([157+10*j,205,34],2,j%5?6:12,2,"chalk");
      box([x,201,36],3,14,2,"sun");
      if(hi>lo)rod([157+10*lo,212,36],[157+10*hi,212,36],1.6,"ray");
      for(const j of [a,b])if(j)box([157+10*j,206,30],7,10,4,"sun");
      k.slide("光軸上の検出器",[x,162,20],"sensor",[8,28].map(j=>[157+10*j,162,20,28+15*j,51]));
      // Place the meter below the optical clear aperture.
      box([93,199,70],121,76,30,"dark");box([93,241,70],134,10,53,"slate");
      gauge(k,80,196,86,30,I,"mint");
      ball([135,196,89],10,I<.03?"glow":"rubber",10,6);
      for(const j of [a,b].keys())box([63+32*j,231,86],23,5,3,(j?b:a)?"sun":"steel");
      mark("暗点を記録",[135,196,93],"log");
      mark("円孔",[157,72,0]);
    }else if(phase.length>5){
      k.view(-28,14,[246,127,12],513);
      const factor=q*2.5/d,amp=sin(tau*factor/4);
      let X=0,Y=0;
      const panel=(u,v)=>[276+.7*(u-208),12+.84*v,53];
      box([368,109,39],193,201,20,"dark");
      box([368,216,29],204,16,76,"slate");
      box([368,190,51],185,15,3,"steel");
      for(let j=0;j<=3;j++)rod(panel(210,184-31*j),panel(465,184-31*j),.9,"steel");
      for(let i=0;i<5;i++){
        const r=21*sqrt(i*q/4),R=21*sqrt((i+1)*q/4),mid=(R+r)/2,layer=phase[i],depth=1.6+layer*1.9;
        k.lathe([157,110,0],[[r,-depth],[R,-depth],[R,1],[r,1],[r,-depth]],mat[layer],axis);
        hoop([157-depth,110,0],R,.8,"brass",axis);
        for(const s of sides){
          const z=s*mid*sin(i*2.2),y=110+s*mid*cos(i*2.2);
          path([[70,110,0],[106,y,z],[154,y,z],[x,110,0]],.75,"glow");
        }
        const phi=tau*(factor*(i+.5)/2+(layer-1)/4),dx=amp*cos(phi),dy=amp*sin(phi);
        X+=dx;Y+=dy;
        const [u,v,w]=panel(236+52*i,33),y=panel(0,184-31*layer)[1];
        hoop([u,v,w],15,1.2,"steel");
        arrow([u,v,w+3],[u+14*dx,v-14*dy,w+3],1.9,mat[layer]);
        const floor=panel(0,197)[1];
        box([u,(floor+y)/2,w+1],32,floor-y,5,mat[layer]);
        box([u,y,w+4],32,2,2,"chalk");
        for(let j=0;j<=3;j++)ball([u,panel(0,184-31*j)[1],w+5],2.1,layer===j?"chalk":"steel");
      }
      I=(X*X+Y*Y)/25;
      const [u,v,w]=panel(phase[5],phase[6]);
      box([u,120,w+10],2,154,2,"chrome");
      ball([u,v,w+12],6,"chalk");ball([u,v,w+17],4,"brass");
      k.pad("位相断面を描く",[u,v,w+12],"stylus",plateMap(208,76,465,218,(x,y)=>{
        const [a,b,z]=panel(x,y);return [a,b,z+12];
      }));
      const grip=t=>[148,110-21*sqrt(5*t/4),0];
      ball(grip(q),6,"sun");
      k.slide("ゾーンプレートの外縁を動かす",grip(q),"rim",sample(8,t=>{
        const r=t*4+2;
        return [...grip(r),86,96-28*sqrt(5*r/4)];
      }));
      box([110,228,71],90,22,30,"slate");gauge(k,110,196,77,35,I,"sun",5);
    }else{
      const panel=(u,v)=>[370+.84*(u-329),114+.90*(v-118),75];
      box([393,114,61],196,207,18,"dark");box([393,221,61],198,10,70,"slate");
      let X=0,Y=0;
      const h=q*2.5/d,amp=sin(tau*h/4);
      for(let i=0;i<5;i++){
        const r=21*sqrt(i*q/4),R=21*sqrt((i+1)*q/4),mid=(R+r)/2;
        // Flat phase steps: equal increments of area, not radius.
        const depth=1.6+.95*phase[i];
        k.lathe([157,110,0],[[r,-depth],[R,-depth],[R,1],[r,1],[r,-depth]],mat[phase[i]],axis);
        hoop([157-depth,110,0],R,.8,"brass",axis);
        for(const s of sides){
          const z=s*mid*sin(i*2.2),y=110+s*mid*cos(i*2.2);
          path([[70,110,0],[106,y,z],[154,y,z],[x,110,0]],.9,"glow");
          const [u,v,w]=panel(329+46*s,38+40*i);
          rod([u,v,w-5],[u,v,w],11,s>0?"mint":"brass");
          box([u,v,w+1],12,2,1,"chalk");if(s>0)box([u,v,w+1],2,12,1,"chalk");
        }
        const [u,v,w]=panel(432,38+40*i),phi=tau*(h*(i+.5)/2+(phase[i]-1)/4);
        const dx=amp*cos(phi),dy=amp*sin(phi);
        X+=dx;Y+=dy;
        hoop([u,v,w],15,1.4,"steel");
        arrow([u,v,w],[u+14*dx,v-14*dy,w],1.7,mat[phase[i]]);
        box([307,v,w-4],9,16,3,mat[phase[i]]);
      }
      I=(X*X+Y*Y)/25;
      ball(panel(329,118),9,"violet");
      k.pad("1/4 波長の位相調整盤",panel(329,118),"plate",plateMap(255,15,402,221,panel));
      box([152,197,75],160,34,26,"slate");rod([92,197,92],[212,197,92],3,"chrome");
      for(let i=0;i<5;i++)box([92+30*i,188,89],2,6,1,"chalk");
      box([92+(q-2)*30,197,92],15,25,11,"brass");
      k.slide("輪帯の面積調整レバー",[92+(q-2)*30,197,97],"zone",[[92,197,97,30,203],[212,197,97,190,203]]);
      mark("五つのフレネル帯",[150,69,26]);
    }
    mount(k,x,163);box([x,110,0],7,113,102,"dark");
    rod([x-6,110,0],[x-3,110,0],24,"slate");
    hoop([x-7,110,0],24,1.6,"chrome",axis);
    rod([x,61,-50],[x,61,50],2,"steel");
    if(I>.0001)ball([x-7,110,0],3,"glow",21*sqrt(I),21*sqrt(I));
    if(k.final)mark("焦点の光センサー",[x-7,110,0]);
  });

  solid("lens-focal-measurement",(k,[p,d,lo,hi,aperture=34])=>{
    const {box,ball,rod,path,mark}=k;
    k.view(-16,11,[231,115,0],475);
    opticalRail(k,26,454);
    const x=260-8*p,h=260+8*d,a=1/p-1/15;
    lens(k,260,107,75);
    mount(k,x,107);
    ball([x,107,0],6,"glow");
    rod([x,113,0],[x,124,0],8,"dark");
    mount(k,h,186);
    // The front coating is at h. Incoming and returning rays use
    // the same ideal mirror plane and the same lens plane x=260.
    box([h+7,107,0],10,171,78,"slate");
    box([h+1,107,0],2,164,73,"chrome");
    box([h+4,72,41],15,52,7,"slate");
    for(let i=0;i<4;i++)box([h+4,58+9*i,45],10,3,2,"steel");
    for(const j of sides){
      const y=107+aperture*j,z=y+aperture*j*d*a;
      const cut=107+aperture*j*(250-x)/(260-x);
      for(const side of sides)box([250,cut+side*8,0],5,11,12,"steel");
      path([[x,107,0],[260,y,0],[h,z,0]],1.8,"glow");
      rod([h,z,0],[h,z,2],1.5,"glow");
      const ret=2*z-y;
      if(abs(ret-107)<=75){
        const atPin=ret+p*(aperture*j*a-(ret-107)/15);
        path([[h,z,2],[260,ret,2],[x,atPin,2]],1.45,"sun");
        ball([260,ret,2],3.4,"sun");
      }else{
        const t=(75-abs(z-107))/abs(z-y);
        k.arrow([h,z,2],[h-(h-260)*t,107+j*75,2],1.65,"red");
      }
    }
    box([240,206,30],405,13,4,"dark");
    for(let i=-27;i<=22;i++)box([260+i*8,205,34],1.8,i%5?6:12,2,"chalk");
    for(const p of [x,260,h])box([p,201,37],3,15,2,p===260?"steel":"brass");
    if(k.final)rod([260+8*lo,194,35],[260+8*hi,194,35],2.7,abs(a)<1e-6?"mint":"red");
    k.slide("発光ピンの先端",[x,107,0],k.final?"focus":"pin",[[44,107,0,44,112],[188,107,0,188,112]]);
    mark("測定する凸レンズ",[260,106,75]);
    k.slide("光を戻す平面鏡",[h,72,36],"mirror",[[308,72,36,308,112],[436,72,36,436,112]]);
    if(!k.final){
      // The aperture control is a separate panel, not a screen between
      // the illuminated pin and the lens. Leave the complete pin rail free.
      box([20,118,53],48,140,15,"slate");
      box([20,190,53],52,10,18,"steel");
      rod([30,190,53],[30,199,10],5,"slate");
      for(const z of [-14,14])rod([20+z,52,62],[20+z,180,62],2,"steel");
      for(const j of sides){
        const y=115+j*(14+7*(aperture-31));
        box([20,y,64],41,11,9,"brass");
        rod([20,y,68],[20,y,71],4.5,"dark");
        rod([20,y,71],[20,y,72],2.4,"glow");
      }
      for(let j=0;j<7;j++)box([38,101-j*7,70],7,1.6,2,"chalk");
      k.slide("一対の光孔を調整",[20,101-7*(aperture-31),72],"slit",[[20,101,72,79,98],[20,59,72,79,56]]);
    }else{
      const far=k.prior[0][1],delta=aperture*d/15;
      box([260+8*far,194,39],3,14,3,"ray");
      for(const j of sides)ball([256,107+j*min(75,aperture+delta),0],3.5,aperture+delta>75?"laser":"uv");
      rod([65,43,-25],[65,200,-25],3,"steel");
      box([126,43,-25],146,28,7,"slate");
      for(let i=0;i<5;i++)box([66+24*i,43,-20],1,16,1,"chalk");
      rod([66,43,-17],[66+96*min(1,d/far),43,-17],2.5,"uv");
      if(d>far)k.arrow([162,43,-17],[192,43,-17],1.5,"red");
    }
  });

  solid("apparent-depth",(k,[i,d,held,height=12])=>{
    const {box,ball,rod,path,hoop,arrow,mark}=k;
    k.view(5,8,[238,116,0],434);
    const t=Math.tan(rad(i)),u=Math.tan(Math.asin(4*sin(rad(i))/3)),y=78+10*d;
    const base=78+height*10,eye=a=>240+10*height*Math.tan(rad(a))+58*Math.tan(Math.asin(4*sin(rad(a))/3));
    box([240,207,0],398,14,140,"slate");
    box([240,201,0],392,5,138,"glass");
    box([240,138,0],387,120,129,"water");
    for(const j of sides){
      box([240+j*195,134,0],4,132,136,"glass");
      box([240,134,j*66],388,132,4,"glass");
      rod([43,68,j*66],[437,68,j*66],2.5,"steel");
      rod([43,78,j*66],[437,78,j*66],1.35,"ray");
      const x=240+j*10*height*t,p=x+58*j*u;
      const dir=(a,z=0)=>[p-j*a*u/sqrt(1+u*u),20+a/sqrt(1+u*u),z];
      rod([p,22,-66],dir(0),3,"steel");
      rod(dir(-10),dir(0),12,"dark");rod(dir(-11),dir(-9),13,"chrome");rod(dir(-2),dir(0),10,"water");
      path([[240,base,0],[x,78,0],dir(0)],1.5,"glow");
      const q=x-j*d*10*u,col=j<0?"sun":"uv";
      hoop(dir(-7),12,2,col,[j*u,-1,0]);
      box([p,22,-66],9,11,11,"slate");
      box([p,28,-61],3,10,2,col);
      for(let m=0;m<10;m++)rod([x+.1*m*(q-x),78+m*d,0],[x+(.1*m+.056)*(q-x),78+(m+.56)*d,0],1.1,col);
      ball([q,y,0],3.1,col);
      for(let a=5;a<=35;a+=5)box([240+j*(eye(a)-240),22,-66],a===held?6:2,a===held?16:10,7,a===held?"ray":"steel");
    }
    for(const x of [41,439])rod([x,22,-66],[x,209,-66],3.5,"slate");
    rod([41,22,-66],[439,22,-66],3.3,"chrome");
    rod([240,base-4,0],[240,base+1,0],18,"brass");
    hoop([240,base-4,0],15,1.6,"sun",[0,1,0]);
    rod([240,base-5,0],[240,base-4,0],8,"hot");
    if(!k.final){
      rod([271,152,0],[271,199,0],2,"steel");
      for(const j of [8,10,12])box([271,78+10*j,2],13,2,3,"chalk");
      rod([254,base,0],[273,base,0],2.3,"brass");
    }else for(let j=0;j<=11;j++){
      const ref=78+7.5*height;
      rod([180+12*j,ref,0],[186+12*j,ref,0],1.05,"chalk");
    }
    if(height<12)rod([240,base,0],[240,199,0],8,"chrome");
    rod([171,68,68],[171,199,68],3.5,"steel");
    for(let j=0;j<=24;j++)box([165,78+j*5,68],j%2?5:j%6?9:14,1.5,3,"chalk");
    box([171,y,68],18,13,13,"violet");arrow([179,y,68],[240,y,68],2.8,"violet");
    if(k.final)k.slide("左右の観察孔",[eye(i),20,0],"view",[5,35].map(a=>[eye(a),20,0,eye(a),20]));
    k.slide("水槽外の比較用の針",[171,y,68],"pin",[[171,108,68,180,108],[171,198,68,180,198]]);
    if(!k.final)k.slide("水底の硬貨",[240,base-4,0],"tray",[[240,154,0,240,158],[240,194,0,240,198]]);
    else mark("水底の硬貨",[240,base-4,0]);
    if(k.final){
      box([370,149,69],102,77,11,"dark");
      for(const [j,a] of [i,held].entries()){
        if(!a)continue;
        // Two shape-coded lamps show which aperture's image is on
        // each side. Only the spots in the tank encode displacement.
        const dx=22*Math.sign(height*Math.tan(rad(a))-d*Math.tan(Math.asin(4*sin(rad(a))/3)));
        const h=j?151:128;
        for(const sign of sides)box([370+sign*22,h,77],31,18,3,"slate");
        if(j){
          hoop([370-dx,h,81],5,1.35,"sun");
          path([[365,h-5,81],[375,h-5,81],[375,h+5,81],[365,h+5,81],[365,h-5,81]].map(([x,y,z])=>[x+dx,y,z]),1.4,"uv");
        }else{
          ball([370-dx,h,81],5,"sun");box([370+dx,h,81],8,8,6,"uv");
        }
      }
      rod([370,173,74],[370,173,83],9,held?"blue":"steel");
      mark("光点の記録ボタン",[370,173,83],"capture");
    }
  });

  solid("plane-mirror",(k,[x,a])=>{
    const {box,ball,rod,hoop,mark}=k;
    k.view(14,31,[238,122,0],466);
    const y=k.final?15:59,b=a+(a-66)*(y+53)/112,hit=abs(x-a)<=26;
    box([241,181,4],440,12,190,"wood");
    for(let i=0;i<7;i++)box([61+i*60,174,7],57,2,167,i%2?"ceramic":"steel");
    box([240,118,-80],437,116,7,"slate");
    rod([34,63,-61],[443,63,-61],4,"chrome");
    for(const u of [34,443])rod([u,63,-61],[u,172,-61],4,"dark");
    for(let i=0;i<3;i++)box([66+i*174,118,-74],5,102,5,"steel");
    box([x,106,-59],56,95,10,"dark");box([x,110,-54],52,77,3,"chrome");
    box([x,110,-52],52,76,2,"glass");
    for(const [v,w] of [[66,59],[414,y]]){
      rod([v,174,w],[v,168,w],18,"slate");
      rod([v,169,w],[v,118,w],5,"chrome");
    }
    const len=Math.hypot(a-66,112),src=f=>[66+(a-66)*f/len,115,59-112*f/len];
    emitter(k,src(-27),src(10),"glow");
    rod([414,115,y],[414,115,y+14],19,"slate");
    ball([414,115,y+14],6,hit&&abs(b-414)<=12?"glow":"rubber");
    rod([414,115,y-1],[414,115,y],12,hit&&abs(b-414)<=12?"glow":"violet");
    hoop([414,115,y-2],12,1.4,"chrome");
    rod(src(9),[a,115,-53],1.8,"glow");
    if(hit){
      const u=min(461,b);
      rod([a,115,-53],[u,115,-53+112*(u-a)/(a-66)],1.8,"glow");
    }else rod([a,115,-53],[a+.17*(a-66),115,-72],1.8,"laser");
    if(k.final)k.pad("向きを変えられる光源",src(0),"bounce",plateMap(39,41,452,212,(x,y)=>[x,115,y-132]));
    else {
      ball([a,115,-53],4,"brass");
      mark("投光器の照準",[a,115,-53]);
    }
    k.slide("壁に沿って動く小鏡",[x,82,-52],"glass",[[86,82,-52,86,25],[391,82,-52,391,25]]);
    mark("内側の受光部",[414,115,y]);
    if(!k.final){
      const centre=Math.atan2(174,112),unit=rad(4),angle=Math.atan2(a-66,112);
      const point=(t,r=100,h=146)=>[66+r*sin(t),h,59-r*cos(t)];
      const start=centre-9*unit;
      k.path(sample(48,t=>point(start+t*12*unit)),2.9,"slate");
      for(const j of [-9,-3,3])rod(point(centre+j*unit),point(centre+j*unit,100,174),3,"steel");
      for(let j=-9;j<=3;j++){
        const t=centre+j*unit;
        rod(point(t,94),point(t,j%3?104:109),1.3,j%3?"steel":"brass");
      }
      // Lower the pivot and scale so neither obscures the light itself.
      rod([66,143,59],point(angle,100,143),3.2,"brass");
      rod(point(angle,100,143),point(angle,100,132),5.8,"rubber");
      ball(point(angle,100,129),6,"sun");
      k.slide("光源の回転アーム",point(angle,100,129),"turn",sample(48,t=>{
        const q=start+t*12*unit;
        return [...point(q,100,129),66+100*sin(q),191-100*cos(q)];
      }));
    }else{
      hoop([414,173,59],13,1.45,"steel",[0,1,0]);
      rod([414,173,16],[414,173,59],1.9,"dark");
    }
  });

  solid("brewster-angle",(k,[a,q,miss,b,input=60])=>{
    const {box,ball,rod,path,hoop,mark}=k;
    k.view(k.final?-18:16,k.final?12:14,[235,122,0],439);
    const i=rad(a),r=Math.asin(sin(i)/1.5),m=cos(rad(q)),h=sin(rad(q));
    const P=(Math.tan(i-r)/Math.tan(i+r))**2,S=(sin(i-r)/sin(i+r))**2;
    const G=k.final?(P*m*m+S*h*h)/2:(P+S)/2,t=rad(2*b-input);
    const D=(sqrt(1-P)*cos(t)*m+sqrt(1-S)*sin(t)*h)**2;
    const at=l=>[233-l*sin(i),154-l*cos(i),0];
    const det=(l,d=0)=>[233+l*sin(i)+d*cos(i)*m,154-l*cos(i)+d*sin(i)*m,d*h];
    box([232,192,0],377,76,132,"glass");box([232,231,0],393,6,147,"slate");
    for(const z of [-66,66])rod([44,154,z],[420,154,z],1,"chrome");
    for(let j=-8;j<5;j++){
      rod([233,154+j*14,-4],[233,162+j*14,-4],2.1,"slate");
      rod([233,154+j*14,-2],[233,162+j*14,-2],1.35,"chalk");
    }
    const arc=sample(36,t=>[233-126*cos(PI*t),154-126*sin(PI*t),-43]);
    path(arc,4.5,"steel");
    for(let j=0;j<=18;j++){
      const p=arc[j*2];
      const s=j%3?.94:.89;
      rod(p,[233+(p[0]-233)*s,154+(p[1]-154)*s,-43],j%3?1:1.45,j%3?"brass":"chalk");
    }
    for(const p of [at(126),det(126)])rod([p[0],p[1],-43],p,3.5,"slate");
    emitter(k,at(151),at(103),"sun");rod(at(102),at(0),2.2,"sun");
    rod(det(119),det(142),14,"slate");rod(det(117),det(121),12,"rubber");
    rod(at(0),[233+70*sin(r),154+70*cos(r),0],2.4*(1-(P+S)/2),"glow");
    // Reflectance components before the analyser, glare and display
    // light after it. The scales duplicate the corresponding 2D bars.
    box([348,191,69],122,59,9,"dark");
    for(const [j,v] of (k.final?[G/.08,D]:[P/.5,S/.5]).entries()){
      const mat=k.final?(j?"uv":"ray"):(j?"ray":"glow"),y=177+25*j,f=clamp(v,0,1);
      box([348,y,74],104,11,2,"slate");
      if(f>1e-9)box([296+52*f,y,76],104*f,10,2,mat);
      for(let m=0;m<=10;m++)box([296+10.4*m,y+9,75],1.9,m%5?4:7,2,"chalk");
    }
    if(k.final){
      // Ambient reflections reach the analyser without passing through the
      // half-wave plate. Only the display ray is rotated under the glass.
      const lamp=(l,d=0)=>[233-l*sin(r)+d*cos(r)*cos(rad(b)),154+l*cos(r)+d*sin(r)*cos(rad(b)),d*sin(rad(b))];
      rod(lamp(73),lamp(78),14,"violet");hoop(lamp(51),17,2,"brass",[sin(r),-cos(r),0]);
      rod(lamp(53),lamp(49),16,"water");rod(lamp(51,-16),lamp(51,16),1.7,"sun");
      rod(lamp(73),[233,154,2],1.5,"uv");rod(det(0),det(79),2,"ray");
      const shift=pt=>[pt[0],pt[1],pt[2]+3];
      rod(shift(det(0)),shift(det(79)),1.6,"uv");
      if(G>.0002)rod(det(82),det(118),1+6*sqrt(G),"ray");
      if(D>.001)rod(shift(det(82)),shift(det(118)),2.1*sqrt(D),"uv");
      ball(det(118),2+9*sqrt(D),"violet");
      rod([det(80)[0],det(80)[1],-42],[det(80)[0],det(80)[1],-26],3.2,"slate");
      hoop(det(80),25,4,"dark",[sin(i),-cos(i),0]);rod(det(79),det(81),24,"water");
      // The display polarisation is turned by twice the plate angle.
      // Show this direction independently of the analyser axis q.
      const tick=(a,u,l=79)=>[233+l*sin(i)+u*cos(i)*cos(a),154-l*cos(i)+u*sin(i)*cos(a),u*sin(a)];
      for(let j=0;j<18;j++)rod(tick(tau*j/18,28),tick(tau*j/18,j%3?31:34),.95,"chalk");
      rod(tick(t,-18,77),tick(t,18,77),2.1,"sun");
      rod(det(80,-24),det(80,24),2.3,"uv");ball(det(80,25),4,miss?"red":"brass");
      k.pad("検光子の透過軸",det(80,25),"polar",plateMap(317,0,477,159,(x,y)=>[233+80*sin(i)+(x-397)*25/49*cos(i),154-80*cos(i)+(x-397)*25/49*sin(i),(y-79)*25/49]));
      box([131,207,69],165,37,18,"dark");rod([60,206,80],[203,206,80],3,"chrome");
      for(let j=0;j<=11;j++)box([60+13*j,218,80],3,6,2,"chalk");
      const x=60+13*b/15;
      box([x,206,81],12,16,9,"brass");
      k.slide("半波長板の進相軸レバー",[x,206,86],"plate",[[60,206,86,26,208],[203,206,86,169,208]]);
      mark("偏光した表示の光源",lamp(76));
    }else{
      rod(det(0),det(118),1.6+6*sqrt(G),"ray");ball(det(117),sqrt(G)*14,"ray");
      // An arc records the actual angle between the rays. Replace it by
      // a corner only inside the activity's two-degree tolerance.
      const angle=PI-i-r,corner=abs(angle-PI/2)<=rad(2);
      const shape=corner?[det(20),[233+20*(sin(i)+sin(r)),154+20*(cos(r)-cos(i)),0],[233+20*sin(r),154+20*cos(r),0]]
        :sample(20,t=>[233+25*sin(i+t*angle),154-25*cos(i+t*angle),0]);
      path(shape.map(([x,y])=>[x,y,-2]),2.35,"slate");
      path(shape,1.55,corner?"sun":"chalk");
      k.slide("入射角の円弧レール",at(126),"light",sample(63,t=>[233-126*sin(rad(15+63*t)),154-126*cos(rad(15+63*t)),0,233-128*sin(rad(15+63*t)),154-128*cos(rad(15+63*t))]));
      mark("反射光を測る光電池",det(120));mark("空気とガラスの境界面",at(0));
      const pos=a=>[117+26*cos(rad(a)),190+26*sin(rad(a)),79,58+29*cos(rad(a)),194+29*sin(rad(a))];
      rod([117,190,64],[117,190,74],31,"slate");hoop([117,190,75],30,2,"chrome");
      for(let j=30;j<=150;j+=15){
        const [x,y]=pos(j);
        rod([117+.79*(x-117),190+.79*(y-190),77],[x,y,77],1,"chalk");
      }
      rod(pos(input).slice(0,3),pos(input+180).slice(0,3),2.4,"uv");
      ball(pos(input).slice(0,3),4,"brass");
      k.slide("表示器の偏光軸を選ぶ",pos(input).slice(0,3),"panel",sample(24,t=>pos(30+t*120)));
    }
  });
})(window.ProbeLab);
