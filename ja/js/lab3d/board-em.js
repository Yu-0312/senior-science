/* Live classroom models. Geometry follows instrument readings and any transient
   positions already computed by the lesson. Labels refer to real parts only. */
(function(spatial){
  "use strict";
  const {solid}=spatial;
  const {sin,cos,PI,sqrt,abs,hypot,min,max,exp,round,floor}=Math,tau=2*PI;
  const rad=a=>a*PI/180,clamp=(v,a=0,b=1)=>max(a,min(b,v));
  const steps=(n,fn)=>Array.from({length:n+1},(_,i)=>fn(i/n,i));
  const blend=(a,b,t)=>a.map((v,i)=>v+t*(b[i]-v));
  const along=(x,y,z,r,a)=>[x+r*cos(a),y+r*sin(a),z];
  const X=[1,0,0],Y=[0,1,0];
  const cap=(k,x,y,z,r,d,c)=>k.rod([x,y,z-d/2],[x,y,z+d/2],r,c);
  const light=l=>l<380?"uv":l<452?"violet":l<488?"blue":l<510?"ray":l<570?"glow":l<590?"sun":l<625?"hot":"laser";
  function base(k,x=240,y=218,w=424,d=135,z=0,c="slate"){
    k.box([x,y+7,z],w-19,9,d-14,"rubber");
    k.box([x,y+3,z],w,8,d,c);
  }
  function dial(k,x,y,z,r,a,c="steel"){
    cap(k,x,y,z+1,r+2,4,"rubber");cap(k,x,y,z+7,r,11,c);
    k.rod([x,y,z+13],[x+r*.8*sin(a),y-r*.8*cos(a),z+13],1.5,"dark");
  }
  function cable(k,a,b,c,sag=21,depth=28,r=2.2){
    k.path(steps(12,t=>{
      const [x,y,z]=blend(a,b,t),u=4*t*(1-t);
      return [x,y+sag*u,z+depth*u];
    }),r,c);
  }
  function resistor(k,a,b,value,body="ceramic",r=8){
    const p=t=>blend(a,b,t);
    k.rod(a,b,1.7,"chrome");k.rod(p(.2),p(.8),r,body);
    for(const t of [.18,.76])k.rod(p(t),p(t+.06),r+.25,"steel");
    if(value>0){
      const colors=["rubber","wood","red","hot","sun","mint","blue","violet","slate","chalk"];
      const scale=floor(Math.log10(value))-1,pair=round(value/10**scale);
      if(scale< -2||pair>=100)return;
      const digits=[floor(pair/10),pair%10,scale===-2?"steel":scale===-1?"brass":scale];
      digits.forEach((d,j)=>k.rod(p(.31+.115*j),p(.365+.115*j),r+.3,colors[d]||d));
      k.rod(p(.66),p(.7),r+.35,"brass");
    }
  }
  // Readout deflection normalized to -1 .. 1. Null denotes an open probe.
  function meter(k,x,y,z,w,v,color="red",ticks=4){
    const h=w*.64,H=y+h*.32,r=w*.47;
    k.box([x,y,z-w*.14],w,h,w*.28,"dark");
    k.box([x,y,z],w*.91,h*.87,3,"ceramic");
    const p=(a,t)=>[x+sin(a)*r*t,H-cos(a)*r*t,z+2];
    for(let j=0;j<=ticks;j++){
      const a=1.88*(j/ticks-.5);
      k.rod(p(a,j%2?.91:.82),p(a,1),w*.009,"slate");
    }
    if(v!=null)k.rod([x,H,z+2],p(.94*clamp(v,-1,1),.9),w*.014,color);
    cap(k,x,H,z+2,w*.045,4,"brass");
    k.box([x,y,z+4],w*.92,h*.91,2,"glass");
  }
  function thermometer(k,x,y,z,h,f,col="red"){
    k.rod([x,y,z],[x,y+h,z],5,"glass");
    k.rod([x,y+h*(1-clamp(f)),z],[x,y+h,z],2.9,col);
    k.ball([x,y+h,z],7.4,col);
    for(let j=0;j<5;j++)k.box([x+6,y+h*j/5,z+5],5,1,2,"steel");
  }
  function rheostat(k,x,y,z,w,q){
    k.box([x,y+17,z],w+12,15,34,"slate");
    k.rod([x-w/2,y,z],[x+w/2,y,z],9,"ceramic");
    k.coil([x-w/2+4,y,z],[x+w/2-4,y,z],9.6,14,1.3,"chrome");
    k.rod([x-w/2,y-19,z],[x+w/2,y-19,z],2,"steel");
    const pin=[x+(w-12)*(clamp(q)-.5),y-15,z];
    k.box(pin,9,18,17,"brass");return pin;
  }
  function lamp(k,x,y,z,power,broken=false){
    k.rod([x,y,z],[x,y-15,z],24,"ceramic",16);
    k.rod([x,y-15,z],[x,y-27,z],12,"brass");
    k.hoop([x,y-21,z],12,1.8,"copper",Y);
    k.ball([x,y-44,z],23,"glass",26,23);
    for(const d of [-1,1])k.rod([x+6*d,y-24,z],[x+5*d,y-48,z],1.25,"steel");
    if(!broken){
      k.coil([x-5,y-48,z],[x+5,y-48,z],2,4,1.1,power>.01?"sun":"copper");
      k.ball([x,y-48,z],min(14,5*sqrt(power)),"sun");
    }
  }
  function supply(k,x,y,z,w,f){
    k.box([x,y,z],w,81,63,"dark");
    k.box([x,y,z+32],w-8,75,5,"slate");
    dial(k,x,y-10,z+36,19,4*clamp(f)-2);
    const leads=[-1,1].map(d=>[x+d*w*.28,y+20,z+41]);
    leads.forEach(([u,v,b],j)=>cap(k,u,v,b,6.2,14,j?"rubber":"red"));
    return leads;
  }
  function meterBox(k,x,y,z,w,needle,color="red"){
    k.box([x,y+w*.13,z-w*.14],w,w*.91,w*.28,"slate");
    meter(k,x,y,z,w,needle,color);
    const posts=[-1,1].map(d=>[x+w*.27*d,y+w*.45,z+5]);
    posts.forEach(([u,v,b],j)=>cap(k,u,v,b,5.6,14,j?"rubber":"red"));
    return posts;
  }
  function blade(k,x,y,z,open){
    const a=[x-23,y,z],b=[x+23,y,z],e=[x-23+46*cos(open),y-46*sin(open),z];
    k.box([x,y+12,z],64,12,37,"ceramic");
    for(const u of [x-23,x+23])k.rod([u,y+7,z],[u,y-5,z],5,"brass");
    k.rod(a,e,3.7,"brass");cap(k,e[0],e[1],z+5,6,18,"red");
    return [a,b];
  }

  solid("lesson:terminal-velocity",(k,{p:[mass,b],r:[v],s})=>{
    const {box,rod,mark}=k,t=s.t,x=238+5*sin(1.2*t);
    const R=43+51*sqrt((b-.01)/1.99),H=.69*R,l=26+28*Math.cbrt(mass/5);
    k.view(23,12,[238,124,0],411);
    // In the falling frame the canopy is stationary and air passes upward.
    // Cut gores follow a single hollow dome rather than a full ellipsoid.
    for(let j=0;j<24;j++){
      const a=tau*j/24,n=a+PI/24;
      const arc=(u,t)=>[x+R*cos(u)*sin(t),18+H*(1-cos(t)),R*sin(u)*sin(t)];
      if(j%4===0)k.path(steps(8,f=>arc(a,f*PI/2)),1.3,"chalk");
      if(j%2===0)rod(arc(a,PI/2),[x+l*.45*cos(a),171,l*.45*sin(a)],.8,"slate");
      // The broad, padded fabric sections meet along their radial seams.
      k.path(steps(8,f=>arc(n,f*PI/2)),R*.134,j%6<3?"red":"ceramic");
    }
    k.ball([x,18-.113*R,0],.172*R,"ceramic",.061*R,.172*R);
    k.hoop([x,18+H,0],R,2,"ceramic",Y);
    box([x,171+l/2,0],l,l,l,"wood");
    for(const d of [-1,1])box([x+d*l*.28,171+l/2,0],3,l+1,l+1,"rubber");
    for(let j=0;j<8;j++){
      const z=(j%2?1:-1)*54,drift=53*j-t*(16+8*v),y=25+drift-183*floor(drift/183);
      const a=x+(j%2?1:-1)*(114+j*5);
      rod([a,y,z],[a,y+min(20,6+2*v),z],1.1,"steel");
    }
    const d=25+17*sqrt(mass/5);
    k.arrow([x+58,180,8],[x+58,180+d,8],2.6,"laser");k.arrow([x-58,180,8],[x-58,180-d,8],2.6,"ray");
    mark("パラシュート",[x,18+H,R]);mark("つり下げたおもり",[x,171+l/2,l/2]);
  });

  solid("lesson:rolling-motion",(k,{p:[beta,angle],s})=>{
    const {rod,box,mark}=k,a=rad(angle),L=min(390,146/sin(a)),x=238-L*cos(a)/2,y=208-L*sin(a);
    const R=L*s.R/s.len,roll=s.d/s.R;
    const at=(d,h=0,z=0)=>[x+d*cos(a)+h*sin(a),y+d*sin(a)-h*cos(a),z];
    k.view(16,15,[240,139,0],446);base(k,238,220,433,112);
    box(at(L/2,-4),L,8,90,"wood",a);
    for(const d of [-1,1]){
      const tip=at(8,-8,34*d);
      rod(tip,[tip[0],221,tip[2]],4,"chrome");
      rod(at(0,1,39*d),at(L,1,39*d),1.8,"brass");
    }
    for(let j=1;j<10;j++){
      const d=L*j/10;
      rod(at(d,.5,43),at(d,.5,j%2?36:33),.9,"chalk");
    }
    for(const z of [-31,31]){
      rod(at(L-9,-5,z),[at(L-9,-5,z)[0],220,z],6,"slate");
      box([at(8,-8,z)[0],218,z],20,5,19,"dark");
    }
    box(at(L,10),7,39,94,"steel",a);
    const [u,v]=at(.6*R+s.d*L/s.len,R),block=beta<.03;
    if(block)box([u,v,0],2*R,2*R,2*R,"red",a);
    else if(beta<.45)k.ball([u,v,0],R,"hot");
    else{
      const hole=R*clamp((beta-.5)*2,0,.84);
      if(hole)k.hoop([u,v,0],(R+hole)/2,(R-hole)/2,"blue");
      else cap(k,u,v,0,R,R*1.45,"blue");
    }
    if(!block){
      const angle=roll+a;
      const point=[u+.9*R*sin(angle),v-.9*R*cos(angle),beta<.45?.4*R:beta<=.5?.76*R:R*.1];
      k.ball(point,R*.14,"chalk");
      if(beta<.45)k.hoop([u,v,0],R,.8,"ceramic",[cos(angle),sin(angle),0]);
    }
    for(let t=.25;t<s.tt;t+=.25)k.ball(at(.6*R+L*s.d/s.len*(t/s.tt)**2,2,31),2.2,"mint");
    mark(block?"滑り台のブロック":beta<.45?"転がる球":beta>.5?"輪":"円板",[u,v,R*.75]);
    mark("斜面の支柱",at(8,-8,34));
  });

  solid("lesson:multistage-rocket",(k,{p:[speed,ratio],s})=>{
    const {tau:t,alt,u1,u2,on1,on2,sep}=s,{rod,box,mark}=k;
    const x=230,h=205-min(43,.019*alt),fuel=1-1/ratio,flame=21+(speed-1200)/100;
    k.view(18,11,[229,125,0],377);
    if(alt<1000){
      const y=h+11+.019*alt;
      base(k,x,y,218,136);
      // The launch controller shows the configured exhaust speed before ignition.
      box([295,y-25,36],61,49,40,"slate");
      dial(k,295,y-25,56,16,4*(speed-1200)/3400-2);
      cable(k,[267,y-11,33],[247,y-12,0],"rubber",6,4);
      box([x-63,y-84,-33],11,170,17,"slate");
      for(let j=0;j<5;j++)box([x-47,y-27-32*j,-33],41,4,11,"steel");
      for(let j=0;j<4;j++)rod([x-66,y-25-j*32,-32],[x-29,y-57-j*32,-32],1.8,"red");
    }
    // Transform the detached stage as a rigid assembly, including its nozzle.
    function stage(x,y,length,r,angle,f,lit,upper){
      const p=(z,u=0,c=0)=>[x+z*sin(angle)+u*cos(angle),y-z*cos(angle)+u*sin(angle),c];
      rod(p(0),p(length),r,"glass");
      if(f>0)rod(p(9),p(9+(length-15)*f),r*.88,upper?"blue":"hot");
      for(const z of [0,length-7])rod(p(z),p(z+7),r+.7,upper?"blue":"ceramic");
      for(const d of [-1,1])rod(p(2,d*r),p(length-2,d*r),1.7,"chrome");
      rod(p(0),p(-9),r*.31,"dark",r*.63);
      if(lit){
        rod(p(-9),p(-9-flame*(.95+.05*sin(32*t))),r*.53,"hot",.3);
        rod(p(-9),p(-22),r*.58,"sun",.5);
      }
      if(upper){
        rod(p(length),p(length+29),r,"ceramic",.3);
        k.ball(p(length+9,0,7),5,"dark");
      }else for(const d of [-1,1])k.beam(p(17,d*r),p(-6,d*(r+12)),8,6,"red");
      mark(upper?"第 2 段ロケット":"第 1 段ロケット",p(length*.46,0,r));
    }
    const ts=max(0,t-3.5);
    if(ts<1.65)stage(x-ts*54,h+ts*(12+16*ts),72,18,-ts*.92,fuel*(1-u1),on1,false);
    if(on1||sep){
      for(let i=0;i<10;i++){
        const x0=x+(i%2?1:-1)*(69+(i*37)%55),y0=10+(i*61+t*(31+s.vNow*.022))%194;
        rod([x0,y0,-45],[x0,y0+2+s.vNow*.001,-45],.75,"steel");
      }
    }
    stage(x,h-80,53,16,0,fuel*(1-u2),on2,true);
  });

  solid("lesson:rotation-dynamics",(k,{p:[torque,I],s:{ang,drop,maxDrop}})=>{
    const {box,rod,mark}=k,x=224,y=111,d=84*(.26+.64*(I-.1)/7.9),W=18+23*torque/20;
    k.view(25,17,[230,128,9],367);base(k,232,220,287,156);
    for(const u of [153,295])k.beam([u,219,-30],[x,y,-30],13,22,"slate");
    rod([x,y,-42],[x,y,44],8,"chrome");
    k.hoop([x,y,2],85,6,"steel");
    for(let i=0;i<6;i++){
      const a=ang+tau*i/6,arm=(r,z)=>along(x,y,z,r,a);
      rod([x,y,2],arm(87,2),3.5,"chrome");
      rod(arm(d-8,2),arm(d+8,2),9,i?"brass":"red");
      k.ball(arm(d,11),2.9,"dark");
    }
    cap(k,x,y,27,12,29,"brass");
    const q=y+20+(75-W*.4)*drop/maxDrop;
    rod([x+12,y,37],[x+12,q,37],1.25,"rubber");
    rod([x+12,q,37],[x+12,q+W*.65,37],W*.46,"hot");
    k.hoop([x+12,q+W*.49,37],W*.46,1.8,"red",Y);
    const P=v=>along(x,y,8,102,ang+v);
    k.path(steps(18,t=>P(t*.76)),1.7,"mint");k.arrow(P(.73),P(.9),2.6,"mint");
    mark("移動式おもり",along(x,y,11,d,ang));
    mark("糸を巻く軸",[x,y,44]);mark("つり下げたおもり",[x+12,q+W*.3,37+W*.46]);
  });

  solid("lesson:heat-transfer",(k,{p:[dt,R],r:[q],s})=>{
    const {box,rod,mark}=k,L=12+23*R,end=245+L;
    k.view(22,17,[239,128,0],450);base(k,235,221,430,155,0,"wood");
    // Cutaway oven. The stack is steel, glass wool, steel. Air outside
    // stays at 20°C, even while the heater is adjusted.
    box([148,128,-55],185,166,10,"rubber");
    box([146,128,-47],162,143,7,dt>105?"red":"wood");
    box([54,128,0],11,174,121,"slate");
    for(const h of [43,211])box([(48+end)/2,h,0],end-42,10,122,"slate");
    for(const x of [239,end])box([x,126,0],7,160,117,"steel");
    box([239+L/2,126,0],L-6,160,112,"brass");
    for(let j=0;j<11;j++)k.path([[243,55+j*14,57],[239+L*.5,65+j*14,57],[end-4,55+j*14,57]],1.2,"ceramic");
    for(const h of [79,169])k.coil([62,h,-22],[232,h,-22],6,14,2.2,dt>90?"laser":"copper");
    box([147,135,8],170,4,88,"chrome");
    for(const x of [90,128,166,204])k.ball([x,129,30],14,"wood",5,14);
    thermometer(k,88,55,51,100,(20+dt)/200,"laser");
    k.stand(418,78,-28);thermometer(k,418,76,-17,121,.1);
    const scale=Math.log10(q/2)/3;
    for(let j=0;j<4;j++){
      const t=(s.t*.8+.37*j)%1,y=66+j*39,x=end+8+t*14;
      k.arrow([x,y,7],[x+16+44*scale,y,7],1+2.5*scale,"hot");
    }
    mark("炉内の温度計",[88,126,54]);mark("グラスウールの断熱層",[239+L/2,119,58]);
    mark("外側の鋼板",[end,73,3]);
  });

  solid("lesson:thermal-expansion",(k,{p:[length,dt],r:[mm]})=>{
    const {box,rod,mark}=k,gap=2.1*max(0,10-mm),rise=min(41,1.6*max(0,mm-10));
    const joint=254,L=92+12*length;
    k.view(-19,23,[240,154,3],455);base(k,240,208,448,177);
    for(let j=0;j<11;j++)box([46+39*j,192,0],18,26,150,"wood");
    for(const z of [-44,44])for(const d of [-1,1]){
      const run=d<0?L:196;
      const p=(u,Y)=>[joint+d*(gap/2+run*u),Y-rise*sin(u*PI)*(d<0?1:.6),z];
      if(rise){
        for(let j=0;j<8;j++)k.beam(p(j/8,164),p((j+1)/8,164),27,16,"steel");
        k.path(steps(16,t=>p(t,150)),6,"chrome");
      }else{
        for(const [h,w,a] of [[177,27,4],[165,7,21],[152,20,8]])box(p(.5,h),run,a,w,h===152?"chrome":"steel");
      }
      for(const e of [-1,1])rod([joint+21*d,165,z+e*9],[joint+21*d,165,z+e*15],3.5,"brass");
    }
    // The gap is magnified in this gauge, just as in the lesson close-up.
    for(const d of [-1,1]){
      const x=joint+d*gap/2;
      rod([x,142,44],[x,84,44],2,"brass");
      rod([x,84,44],[joint+gap*2*d,84,44],1.5,"brass");
      box([joint+gap*2*d,82,44],4,14,14,"red");
    }
    box([joint,93,44],96,11,18,"ceramic");
    for(let j=-5;j<=5;j++)box([joint+8.4*j,92,54],1.1,j%5?4:9,2,"slate");
    k.stand(67,36,-61,207);thermometer(k,67,40,-48,95,dt/300);
    mark("レールの継ぎ目",[joint,154,44]);mark("隙間ゲージ",[joint,90,49]);
    mark("レール温度計",[67,80,-48]);
  });

  solid("lesson:viscosity-reynolds",(k,{p:[speed,nu],r:[Re],s})=>{
    const {box,rod,mark}=k,t=s.t,w=clamp((Re-2000)/2000);
    k.view(18,14,[241,130,4],464);base(k,239,218,438,128);
    rod([85,217,0],[85,62,0],49,"glass");rod([85,214,0],[85,80,0],46,"water");
    for(const y of [62,215])k.hoop([85,y,0],49,2.5,"chrome",Y);
    k.path([[85,41,0],[85,118,0],[94,125,0],[140,125,0]],2.4,"steel");
    rod([85,13,0],[85,47,0],14,"glass");rod([85,22,0],[85,46,0],12,"red");
    rod([85,12,0],[85,16,0],14,"dark");
    rod([117,125,0],[138,125,0],34,"glass",20);
    rod([132,125,0],[396,125,0],20,"glass");rod([132,125,0],[396,125,0],18,"haze");
    for(const x of [164,360]){
      rod([x,218,0],[x,145,0],4,"chrome");
      k.hoop([x,125,0],21,3,"steel",X);box([x,214,0],37,8,60,"slate");
    }
    const trace=f=>{
      const z=clamp((f-.12)/.4)*w;
      return [135+250*f,125+14*z*(.6*sin(40*f-t*(2+3*speed))+.4*sin(91*f+t*5)),6*z*cos(53*f-t*4)];
    };
    k.path(steps(93,trace),1.65,"laser");
    for(let j=0;j<14;j++){
      const f=(j/14+t*(.1+speed*.18))%1,[x,y,z]=trace(f);
      k.ball([x,y+5*w*sin(4*j),z+3*w*cos(j)],2.3,"red");
    }
    rod([386,125,0],[421,125,0],19,"brass");
    rod([403,125,0],[403,89,0],6,"steel");
    const a=(1-speed/6)*PI/2;
    box([403,86,0],58,8,14,"red",0,a);
    k.path(steps(20,f=>[421+25*f,125+85*f*f,0]),1.6+speed,"water");
    // The liquid indicator is tied to the viscosity control.
    dial(k,85,172,45,15,-2+.67*nu,"steel");
    mark("色素注入針",[134,125,0]);mark("観察用ガラス管",[270,125,20]);mark("流量調節弁",[404,86,0]);
  });

  solid("lesson:continuity-hydraulic",(k,{p:[ratio,F],r:[load],s})=>{
    const {rod,box,mark}=k,small=137+23.8*s.push,large=199-.65*s.lift/s.unit,r=10.5*sqrt(ratio),top=large-71;
    k.view(19,12,[240,122,0],457);base(k,238,221,432,157);
    rod([79,206,0],[312,206,0],10,"glass");
    rod([79,206,0],[312,206,0],8,"water");
    for(const [x,y,z,radius,rim] of [[79,small,small-54,10.5,121],[312,large,top,r,130]]){
      rod([x,211,0],[x,rim,0],radius+3,"glass");
      rod([x,210,0],[x,y,0],radius,"water");
      rod([x,y,0],[x,y-7,0],radius,"chrome");k.hoop([x,y,0],radius,1.8,"rubber",Y);
      rod([x,y-7,0],[x,z,0],radius*.43,"steel");
      for(const h of [rim,214])k.hoop([x,h,0],radius+3,3,"brass",Y);
    }
    box([79,small-55,0],53,8,24,"rubber");box([312,top,0],226,8,95,"steel");
    for(const x of [249,375])for(const z of [-31,31]){
      cap(k,x,top-20,z,16,15,"rubber");cap(k,x,top-20,z+4*Math.sign(z),8,12,"chrome");
    }
    box([312,top-30,0],191,23,65,"blue");
    k.prism([[248,top-40],[274,top-63],[341,top-63],[370,top-40]],0,59,"dark");
    box([307,top-63,0],70,5,63,"blue");
    for(const z of [-31,31])box([307,top-51,z],5,22,3,"blue");
    box([407,top-31,0],5,8,53,"sun");box([218,top-31,0],6,10,59,"red");
    k.arrow([79,small-74-35*F/600,0],[79,small-61,0],2.8,"laser");
    k.arrow([167,174,0],[167,154-81*sqrt(load/18000),0],3.5,"mint");
    mark("加圧ピストン",[79,small,12]);mark("持ち上げ用ピストン",[312,large,r]);
    mark("連結油管",[180,206,6]);
  });

  solid("lesson:thin-film",(k,{p:[thickness,angle],r:[nm,inside],s})=>{
    const {rod,box,mark}=k,h=7+thickness*.05,ray=rad(angle),x=277,y=145;
    const shift=h*Math.tan(rad(inside)),c=nm<380||nm>780?"slate":light(nm);
    k.view(19,15,[235,124,5],453);base(k,236,219,435,137);
    // Left: the outer film. Right: magnified section with its two reflections.
    k.stand(94,130,-1,218);k.hoop([94,177,0],28,3,"chrome",Y);
    k.ball([94,112,0],70,"glass");
    for(let i=-2;i<=2;i++){
      const dy=i*20+2*cos(s.t*.6+i),r=sqrt(70*70-dy*dy);
      k.hoop([94,112+dy,0],r,1.1,c,Y);
    }
    k.ball([70,79,56],7,"chalk",10,3);
    for(const a of [210,389]){
      rod([a,218,0],[a,y+h,0],7,"slate");
      box([a,y+h+4,0],34,9,99,"steel");
    }
    box([298,y+h/2,0],220,h,97,"glass");
    for(const b of [y,y+h])box([298,b,0],220,1,97,"haze");
    box([197,y+h/2,50],7,h,4,c);
    const from=t=>[x-t*sin(ray),y-t*cos(ray),0];
    const top=from(112);
    k.stand(330,top[1],-58,218);
    rod([330,top[1],-58],[top[0],top[1],-58],3,"steel");
    rod([top[0],top[1],-58],top,3,"brass");
    rod(from(120),from(104),9,"dark",7);rod(from(104),from(100),7,"chrome");
    rod(from(100),[x,y,0],1.5,"chalk");
    k.path([[x,y,0],[x+shift,y+h,0],[x+2*shift,y,0]],1.6,"sun");
    for(const a of [x,x+2*shift]){
      const v=[a+93*sin(ray),y-93*cos(ray),0];
      rod([a,y,0],v,1.6,c);
      k.arrow(v,[a+106*sin(ray),y-106*cos(ray),0],1.9,c);
    }
    mark("膜厚を拡大した断面",[197,y+h/2,52]);
    mark("上面での反射",[x,y,0]);mark("下面での反射",[x+shift,y+h,0]);
  });

  solid("lesson:fizeau-light-speed",(k,{p:[teeth,f],r:[pct],s})=>{
    const {rod,box,mark}=k,phase=s.t*1.6*f/24,n=clamp(round(teeth/40),10,45),g=pct/100;
    k.view(-35,17,[235,124,0],458);base(k,238,216,437,174);
    // The wheel is a magnified sample of the teeth, displayed in slow motion.
    // The detector uses the full tooth count and round-trip light time.
    const x=179,y=123,R=72;
    rod([x-4,y,0],[x+4,y,0],R*.86,"steel");
    for(let j=0;j<n;j++){
      const a=phase+(j+.25)*tau/n;
      box([x,y-.93*R*cos(a),.93*R*sin(a)],8,.17*R,.93*PI*R/n,"steel",0,0,a);
    }
    for(let j=0;j<4;j++){
      const a=phase+j*PI/2;
      rod([x-9,y-38*cos(a),38*sin(a)],[x+8,y-38*cos(a),38*sin(a)],14,"slate");
    }
    rod([x-15,y,0],[x+47,y,0],10,"brass");
    rod([x+30,y,0],[x+77,y,0],29,"dark");
    box([x+55,176,0],33,78,30,"slate");
    k.stand(415,57,0,215);rod([406,56,0],[419,56,0],30,"steel");
    rod([403,56,0],[407,56,0],26,"chrome");
    k.stand(94,92,0,215);rod([94,125,0],[94,86,0],15,"dark");
    box([94,56,0],4,42,47,"glass",PI/4);
    rod([94,85,0],[94,56,0],1.9,"sun");
    rod([94,56,0],[403,56,0],1.45,"sun");
    rod([403,58,0],[179,58,0],1.6,"ray");
    k.stand(42,58,0,215);rod([34,58,0],[71,58,0],13,"slate",19);
    if(g>0)rod([179,58,0],[71,58,0],2.5*sqrt(g),"ray");
    rod([29,58,0],[33,58,0],9,"dark");
    if(g>0)rod([26,58,0],[29,58,0],9*sqrt(g),"sun");
    mark("フィゾーの歯車",[x-4,y-46,36]);mark("折り返し鏡",[406,56,8]);
    mark("戻り光の受光器",[29,58,0]);
  });

  solid("lesson:rl-transient",(k,{p:[L,R],s:{cur,uc}})=>{
    const {rod,box,mark}=k;
    k.view(-23,20,[237,133,0],445);base(k,236,219,429,160);
    for(const x of [92,237])k.stand(x,98,-31,216);
    rod([77,98,-31],[253,98,-31],17,"slate");
    k.coil([97,98,-31],[234,98,-31],31,round(4+10*(L-.01)/2.99),3.5,"copper");
    box([61,177,14],52,79,54,"dark");
    for(const [x,c] of [[48,"red"],[72,"rubber"]])rod([x,146,14],[x,128,14],6,c);
    cable(k,[48,128,14],[97,98,0],"red",-23);
    const x=198+56*R/50;
    box([226,195,43],111,44,46,"slate");rod([190,175,45],[263,175,45],11,"ceramic");
    k.coil([190,175,45],[263,175,45],12,13,1.35,"chrome");
    box([x,155,45],11,21,20,"brass");
    cable(k,[234,98,0],[x,155,45],"rubber",-7);
    rod([128,218,25],[128,191,25],20,"ceramic");rod([128,191,25],[128,178,25],12,"brass");
    k.ball([128,161,25],22,"glass");k.ball([128,162,25],14*cur,"sun");
    for(const d of [-1,1])rod([128+6*d,181,25],[128+4*d,154,25],1.4,"chrome");
    rod([124,154,25],[132,154,25],1.65,cur>.05?"hot":"copper");
    cable(k,[190,175,45],[147,196,25],"blue",7,13);cable(k,[109,196,25],[72,128,14],"rubber",14);
    box([367,128,-14],150,175,85,"slate");box([367,107,30],137,115,7,"rubber");
    for(let j=0;j<=6;j++)rod([308+19*j,61,35],[308+19*j,151,35],.6,"slate");
    const trace=z=>[308+19*z,150-82*(1-exp(-z)),37];
    k.path(steps(36,f=>trace(f*6)),1.5,"steel");
    k.path(steps(36,f=>trace(f*uc)),1.7,"glow");k.ball(trace(uc),4.2,"sun");
    dial(k,326,189,29,13,4*(L/3-.5));dial(k,403,189,29,13,4*(R/50-.5));
    mark("インダクター",[167,98,0]);mark("直列の可変抵抗器",[x,155,57]);
    mark("電流の立ち上がり曲線",trace(uc));
  });

  solid("lesson:diode-rectifier",(k,{p:[V,C],s:{signal,pair}})=>{
    const {rod,box,mark}=k;
    k.view(16,21,[240,127,0],449);base(k,238,222,437,149);
    box([159,127,-16],259,181,23,"mint");
    const A=[117,54,9],B=[117,177,9],pos=[183,116,9],neg=[51,116,9];
    for(const p of [A,B,pos,neg])cap(k,p[0],p[1],4,6,19,"brass");
    for(const [a,b,d] of [[A,pos,1],[B,pos,-1],[neg,A,-1],[neg,B,1]]){
      rod(a,b,1.8,"chrome");rod(blend(a,b,.24),blend(a,b,.76),8.5,pair===d?"sun":"rubber");
      rod(blend(a,b,.6),blend(a,b,.69),9,"ceramic");
    }
    k.path([pos,[193,116,9],[193,57,9],[265,57,9]],2,"red");
    k.path([neg,[41,116,9],[41,196,9],[265,196,9]],2,"rubber");
    resistor(k,[264,57,9],[264,196,9],100);
    for(const h of [57,196])cap(k,219,h,5,5.3,16,"brass");
    if(C){
      const d=17+30*sqrt(C/3000);
      rod([219,57,9],[219,196,9],1.2,"chrome");
      rod([219,126-d,9],[219,126+d,9],15,"blue");
      rod([219,123+d,9],[219,126+d,9],15.3,"steel");
      box([222,126,24],3,2*d-7,1,"ceramic");
    }
    box([118,187,50],114,61,43,"slate");dial(k,115,186,72,18,(V-12)/6);
    cable(k,[86,165,66],A,"red",0,0);cable(k,[151,165,66],B,"rubber",6,0);
    box([372,131,-12],149,179,93,"dark");box([372,114,36],134,125,6,"rubber");
    const amp=25*V/24;
    const wave=ch=>signal.map((v,i)=>[311+121*i/(signal.length-1),(ch?162:84)-amp*v[ch],41]);
    k.path(wave(0),1.25,"sun");
    const trace=wave(1);
    k.path(trace,1.7,"glow");
    for(const y of [57,196])cable(k,[264,y,9],[303,121+y*.26,9],y===57?"red":"rubber");
    dial(k,372,197,34,13,(C-1500)/800);
    mark("整流ブリッジ",pos);mark("平滑コンデンサーの端子",[219,57,13]);
    mark("負荷両端の波形",trace[46]);
  });

  solid("lesson:semiconductor-led",(k,{p:[V,gap],r:[nm],s:{t}})=>{
    const {box,ball,rod,mark}=k,on=V>=gap,visible=on&&nm>=380&&nm<=780,c=light(nm);
    k.view(-22,20,[240,133,7],442);base(k,243,220,423,155);
    box([110,140,-25],106,159,87,"dark");meter(k,110,104,19,93,V/2-1);
    dial(k,110,175,20,22,V-2);
    box([302,194,-3],255,43,110,"ceramic");
    for(const z of [-40,40]){
      box([302,172,z],240,2,3,z<0?"red":"blue");
      for(let j=0;j<10;j++)box([195+24*j,172,z*.65],6,2,6,"slate");
    }
    // Both leads must clear the solid breadboard and land on the same
    // contacts as the limiting resistor and the LED cathode.
    const plus=[148,151,31],minus=[148,196,31];
    const input=[190,169,-15],anode=[322,169,-15],cathode=[354,169,15];
    for(const [p,c] of [[plus,"red"],[minus,"blue"]])rod([p[0],p[1],18],p,6.5,c);
    cable(k,plus,input,"red",-44,10);
    const near=[173,188,122],far=[385,140,116];
    k.path(steps(20,u=>minus.map((v,j)=>v*(1-u)**3+3*near[j]*u*(1-u)**2
      +3*far[j]*u*u*(1-u)+cathode[j]*u**3)),2.2,"blue");
    for(const pin of [input,anode,cathode])ball(pin,4,"brass");
    resistor(k,input,anode,0,"wood",8);
    for(const d of [-1,1]){
      const x=338+16*d;
      rod(d>0?cathode:anode,[x,96,0],3.5,"chrome");box([x,96,0],d>0?23:7,19,14,"steel");
    }
    rod([338,119,0],[338,69,0],33,"glass");ball([338,69,0],33,"glass");
    rod([338,123,0],[338,116,0],37,c);
    ball([346,83,0],visible?8+min(13,(V-gap)*12):5,visible?c:"slate");
    k.path([[322,88,0],[332,71,0],[346,83,0]],.85,"brass");
    if(on)for(let j=0;j<3;j++){
      const u=(t*.8+j/3)%1;
      k.path(steps(18,a=>[257+34*a,103-54*u+5*sin(tau*a*2.5-t*6),0]),1.25,c);
    }
    mark("順方向の電源",[110,175,34]);mark("発光チップ",[346,83,8]);
    mark("制限抵抗",[255,162,-15]);
  });

  solid("lesson:oscilloscope",(k,{p:[f,A],s:{tdiv,vdiv,u}})=>{
    const {box,rod,mark}=k;
    k.view(17,14,[245,124,7],446);
    box([298,119,-12],300,178,122,"slate");box([298,119,52],298,170,9,"ceramic");
    box([265,113,60],212,134,9,"dark");box([265,113,66],202,123,6,"rubber");
    for(let j=0;j<=10;j++)rod([170+19*j,57,70],[170+19*j,169,70],.5,"slate");
    for(let j=0;j<=8;j++)rod([170,57+14*j,70],[360,57+14*j,70],.6,"slate");
    const phase=10*f*tdiv,curve=t=>[170+190*t,113-14*A/vdiv*sin(tau*t*phase),72];
    for(const u0 of [.25/phase,1.25/phase]){
      const x=170+190*u0;
      for(let j=0;j<12;j++)rod([x,58+9*j,71],[x,62+9*j,71],.65,"sun");
    }
    for(const d of [-1,1]){
      const y=113+14*A/vdiv*d;
      for(let j=0;j<19;j++)rod([171+j*10,y,71],[176+j*10,y,71],.48,"ray");
    }
    k.path(steps(144,curve),1.25,"mint");
    k.path(steps(48,v=>curve(max(0,u-.38*v))),1.55,"glow");
    k.ball(curve(u),3.5,"chalk");box([265,113,76],202,123,3,"glass");
    dial(k,408,81,57,21,-1.2*Math.log10(tdiv/.005));
    dial(k,408,143,57,21,3.2*Math.log10(vdiv/1.6));
    for(const x of [183,419])box([x,214,-14],34,13,94,"rubber");
    for(let i=0;i<6;i++)box([200+18*i,30,-18],7,2,65,"dark");
    box([83,158,-1],107,119,116,"steel");box([83,158,57],97,110,8,"slate");
    dial(k,68,134,61,17,4*f/1200-2);dial(k,108,134,61,14,A/3-2,"hot");
    for(const x of [83,405]){cap(k,x,184,65,11,19,"chrome");cap(k,x,184,75,7,9,"dark");}
    cable(k,[83,184,79],[405,184,79],"rubber",32,15,3);
    mark("発振器",[67,134,78]);mark("時間軸の目盛り",[408,81,70]);
    mark("走査の輝点",curve(u));
  });

  solid("lesson:hall-effect",(k,{p:[I,B],r:[V],s:{t}})=>{
    const {rod,box,mark}=k,n=2+round(7*V/40);
    k.view(-17,19,[246,125,4],444);base(k,239,218,435,169);
    // Conventional current to the right. For the electron model, the upper
    // edge acquires excess electrons in the field directed into the board.
    cap(k,216,120,-35,92,61,"blue");k.hoop([216,120,-5],89,3,"steel");
    box([216,202,-32],110,34,68,"slate");box([216,120,8],230,73,13,"dark");
    for(const d of [-1,1]){
      box([216+110*d,120,14],10,66,16,"brass");box([216,120+36*d,14],17,9,14,"copper");
      for(let j=0;j<n;j++){
        const x=132+168*(j+.5)/n,y=120+27*d;
        box([x,y,18],11,2.7,2,d<0?"ray":"laser");if(d>0)box([x,y,18],2.7,11,2,"laser");
      }
      for(const dx of [-41,0,41])for(const sign of [-1,1]){
        const x=216+dx,y=120+61*d,g=4+2*B;
        rod([x-g,y-sign*g,-1],[x+g,y+sign*g,-1],1.5,"uv");
      }
    }
    for(let j=0;j<8;j++){
      const a=(j*.618+t*(.09+.07*I))%1;
      k.ball([316-200*a,108+24*(j%4)/3,18],3.5,"ray");
    }
    k.arrow([156,119,23],[276,119,23],2.2,"sun");
    box([66,162,7],69,111,79,"slate");dial(k,66,141,47,21,.5*I-2);
    cable(k,[45,182,47],[105,120,16],"red",12,8);
    cable(k,[86,182,47],[326,120,16],"rubber",64,15);
    box([398,143,-18],101,151,82,"dark");meter(k,398,115,24,91,V/20-1);
    cable(k,[216,84,16],[422,74,4],"rubber",-56,13);
    cable(k,[216,156,16],[398,184,26],"red",30,8);
    mark("ホール素子",[190,110,16]);mark("横方向の電圧計",[398,115,29]);
    mark("磁極面",[216,52,0]);
  });

  solid("lesson:current-balance",(k,{p:[I,B],r:[F],t,s})=>{
    const {box,rod,mark}=k,x=163,y=157+s.Fs*3;
    k.view(12,12,[237,128,0],441);base(k,237,221,429,175);
    box([x,196,0],218,47,139,"steel");box([x,196,71],143,37,4,"rubber");
    // The spring follows the measured balance pan. Both force arrows use
    // the instantaneous magnetic force and always have the same length.
    k.coil([x,179,0],[x,y,0],23,3,2.3,"copper");
    box([x,y,0],180,7,113,"chrome");box([x,y-13,0],123,21,61,"slate");
    for(const d of [-1,1])box([x+43*d,y-58,0],35,83,61,d<0?"red":"blue");
    for(let i=0;i<2+round(3*B/1.5);i++)k.arrow([x-24,y-89+12*i,0],[x+24,y-89+12*i,0],1.65,"uv");
    k.stand(290,28,-57,219);
    rod([x,29,-57],[290,29,-57],5,"steel");rod([x,29,-57],[x,88,-57],4,"steel");
    rod([x,88,-67],[x,88,66],6,"copper");
    k.ball([x,82,-66+(t*19*I)%130],4,"sun");
    k.arrow([x,88,69],[x,88,83],2,"sun");
    const h=min(80,16+30*F);
    k.arrow([x+6,84,19],[x+6,84-h,19],3,"laser");
    k.arrow([x+83,y-89,13],[x+83,y-89+h,13],3,"ray");
    rod([104,196,75],[104+118*clamp(s.reading/550),196,75],4,"glow");
    box([373,161,-8],109,113,88,"dark");
    dial(k,352,142,37,18,4*I/10-2);dial(k,395,142,37,18,4*B/1.5-2);
    // Leave the front panel before turning toward the far end of the bar.
    rod([353,192,36],[353,192,51],7,"red");
    rod([395,192,36],[395,192,51],7,"slate");
    cable(k,[353,192,51],[x,88,-67],"red",-94,65);
    cable(k,[395,192,51],[x,88,66],"rubber",-48,24);
    mark("電流の流れる導線",[x,88,61]);mark("計量皿",[x-83,y,46]);
    mark("馬てい形磁石",[x-43,y-70,35]);
  });

  solid("lesson:eddy-current",(k,{p:[v,sigma],r:[F],s})=>{
    const {rod,mark}=k,x=214,y=58+121*(s.y-s.top-32*s.unit)/s.span,f=clamp(F/21.6);
    const tube=sigma<.3?"steel":sigma<.9?"slate":sigma<2.4?"brass":sigma<4.9?"chrome":"copper";
    k.view(15,15,[229,125,0],359);base(k,227,220,296,147);
    k.stand(312,35,0,220);
    // Rear half of the pipe and a transparent inspection window in front.
    for(let j=0;j<12;j++){
      const a=PI*(.03+.94*j/11);
      k.box([x+34*cos(a),114,-34*sin(a)],10,178,4,tube,0,a+PI/2);
    }
    rod([x,25,0],[x,203,0],33,"glass");
    for(const h of [25,203])k.hoop([x,h,0],34,3,tube,Y);
    for(const h of [40,187]){
      rod([x+34,h,0],[312,h,0],4,"chrome");k.hoop([x,h,0],36,2,"dark",Y);
    }
    for(const d of [-1,1]){
      rod([x,y,0],[x,y+20*d,0],16,d<0?"red":"blue");
      const h=y+28*d,r=43;
      k.hoop([x,h,0],r,1+2*f,"hot",Y);
      k.arrow([x+d*11,h,r],[x-d*11,h,r],1.8,"sun");
    }
    k.arrow([138,y,4],[138,y-13-39*f,4],2.8,"ray");
    k.arrow([114,y,4],[114,y+13+35*v/8,4],2.8,"laser");
    mark("落下する磁石",[x,y,16]);mark("金属管の壁",[x+34,89,0]);
    mark("誘導された渦電流",[x,y+28,43]);
  });

  solid("lesson:antenna-resonance",(k,{p:[f,L],r:[strength,,ideal],s})=>{
    const {rod,box,mark}=k,px=166*(1+.4/3)/(L+.4),h=L*px,g=min(166,ideal*px),q=strength/100;
    k.view(14,10,[231,132,0],455);
    base(k,123,216,205,112);base(k,384,216,113,114);
    box([75,179,-3],86,73,74,"dark");dial(k,77,177,36,21,4*f/1000-2);
    rod([162,216,0],[162,202,0],31,"chrome",18);
    rod([162,202,0],[162,202-h,0],4.5,"steel",2.8);k.ball([162,202-h,0],5,"brass");
    for(let i=0;i<3;i++)k.hoop([162,202-i*h/3,0],4,1.2,"dark",Y);
    cable(k,[110,173,38],[162,207,0],"rubber",14,21);
    // A break and arrow indicate a reference length beyond the scale.
    if (ideal*px > 166) {
      rod([194,216,-14],[194,78,-14],1.8,"mint");
      for (const y of [64,73]) rod([187,y+3,-14],[201,y-3,-14],1.8,"mint");
      rod([194,59,-14],[194,36,-14],1.8,"mint");
      for(const x of [187,201]) rod([x,46,-14],[194,36,-14],1.8,"mint");
    } else {
      rod([194,216,-14],[194,202-g,-14],1.8,"mint");
      rod([186,202-g,-14],[202,202-g,-14],2,"mint");
    }
    for(let j=0;j<4;j++){
      const r=(s.t*42+42*j)%168+19;
      k.path(steps(18,u=>[162+r*cos(u-.5),202-h*.5+r*sin(u-.5),0]),.4+1.5*q,"ray");
    }
    box([382,178,0],107,72,67,"slate");box([382,171,34],93,39,4,"rubber");
    for(let j=0;j<10;j++)box([346+8*j,171,37],6,25,2,j<round(q*10)?j<6?"glow":j<8?"sun":"laser":"dark");
    rod([382,141,0],[382,68,0],3,"steel");k.ball([382,68,0],5,"chrome");
    mark("送信アンテナ",[162,202-h,0]);mark("4 分の 1 波長の目安",[194,202-g,-14]);
    mark("電界強度計",[382,173,40]);
  });

  solid("lesson:radiation-shielding",(k,{p:[thickness,mu],r:[pct],s:{t}})=>{
    const {box,rod,mark}=k,w=7.1*thickness,u=(mu-.03)/.77,mat=u<.2?"glass":u<.45?"steel":u<.7?"ceramic":"slate";
    k.view(-15,17,[239,132,0],458);base(k,237,218,434,152);
    for(let i=0;i<4;i++)for(const x of [54,100])box([x,197-i*39,-7],45,38,80,"slate");
    rod([123,121,0],[135,121,0],23,"dark",15);rod([134,121,0],[136,121,0],11,"brass");
    cap(k,77,125,36,19,5,"sun");
    for(let j=0;j<3;j++){
      const a=tau*j/3-PI/2,q=along(77,125,40,11,a);
      rod([77,125,40],q,2,"dark",6);
    }
    cap(k,77,125,42,4,3,"dark");
    box([253,211,0],162,13,107,"dark");
    for(let i=0;i<w;i+=14.2){
      const d=min(14.2,w-i);
      box([181+i+d/2,118,0],d*.95,173,98,mat);
    }
    for(let j=0;j<26;j++){
      const u=(t*.9+.137*j)%1,x=139+218*u,pass=((j+.5)*.618)%1<pct/100;
      if(!pass&&x>181+w*((j*.37)%1))continue;
      k.ball([x,121+11*sin(j*7.7),10*cos(j*3.1)],2.6,"laser");
    }
    k.stand(407,91,-12,217);
    rod([354,122,0],[444,122,0],17,"chrome");rod([350,122,0],[356,122,0],19,"dark");
    meter(k,398,66,18,96,pct/50-1);
    k.ball([433,78,26],4,t>0&&pct>.1&&(t*pct/12)%1<.12?"laser":"red");
    cable(k,[442,122,0],[411,90,10],"rubber",-1,16);
    mark("放射線源の遮蔽容器",[75,126,39]);mark("吸収板ホルダー",[190,210,49]);
    mark("ガイガー管",[355,122,14]);
  });

  solid("lesson:circuit-sandbox",(k,{p:[,r,E],r:[,A,V,P],s})=>{
    const {box,rod,mark}=k;
    k.view(14,21,[239,133,9],448);base(k,238,217,435,167);
    // Patch leads use the same terminal IDs as the 2D circuit solver.
    const terms={"bat+":[52,182,53],"bat−":[108,182,53],swL:[148,178,53],swR:[198,178,53],
      A1:[238,186,54],A2:[288,186,54],bulbL:[197,102,2],bulbR:[260,102,2],
      rheoL:[334,185,52],rheoR:[425,185,52],V1:[332,107,-2],V2:[387,107,-2]};
    box([80,174,13],81,85,66,"dark");box([80,135,13],82,7,66,s.short?"laser":"red");
    dial(k,80,156,46,12,4*E/9-2);
    box([173,198,37],73,34,43,"ceramic");
    rod(terms.swL,s.swClosed?terms.swR:[185,144,53],4,"brass");
    cap(k,s.swClosed?198:185,s.swClosed?178:144,62,6,15,"red");
    box([228,162,-22],99,109,50,"slate");lamp(k,228,107,-22,P,s.burnt);
    box([263,178,20],93,77,57,"slate");meter(k,263,143,49,91,2*A/1.5-1,A>1.5?"laser":"red");
    box([360,158,-30],92,118,48,"dark");meter(k,360,69,-5,91,2*V/10-1);
    const pin=rheostat(k,380,190,33,103,r/20);
    rod([328,190,33],terms.rheoL,2.2,"red");rod([431,171,33],terms.rheoR,2.2,"blue");
    for(const [id,[x,y,z]] of Object.entries(terms))cap(k,x,y,z-3,6.4,14,s.pending===id?"glow":"brass");
    for(const [j,{a,b}] of s.wires.entries()){
      const u=terms[a],v=terms[b],c=a==="bat−"||b==="bat−"||a==="V2"||b==="V2"?"rubber":a[0]==="V"||b[0]==="V"?"blue":"red";
      const line=t=>{const [x,y,z]=blend(u,v,t);return [x,y+4*t*(1-t)*(9+j%4*6),z+4*t*(1-t)*(36+4*(j%7))];};
      k.path(steps(12,line),2.3,c);
      const current=s.currents[j]||0;
      if(abs(current)>.001){
        const phase=s.t*min(2.5,abs(current)*.9)%1;
        k.ball(line(current>0?phase:1-phase),3.2,"sun");
      }
    }
    mark("ナイフスイッチ",terms.swL);mark("可変抵抗器のスライダー",pin);
    mark("フィラメント",[228,59,-22]);
  });

  solid("lesson:coulomb",(k,{p:[q1,q2,r],r:[force],s})=>{
    const {box,rod,mark}=k,A=83,B=A+31*r,y=104;
    k.view(16,20,[237,125,0],454);base(k,236,216,433,114,0,"wood");
    for(const z of [-25,25])rod([49,195,z],[425,195,z],5,"chrome");
    for(let j=0;j<=10;j++)box([A+31*j,213,42],1,2,j%2?7:15,"ceramic");
    const radius=q=>13+1.85*abs(q);
    for(const [x,q] of [[A,q1],[B,q2]]){
      const R=radius(q);
      box([x,199,0],44,28,68,"slate");rod([x,187,0],[x,y+8,0],6,"glass");
      rod([x,y+22,0],[x,y+14,0],9,"brass");
      k.ball([x,y,0],R,q>0?"red":q<0?"blue":"steel");
      if(q)box([x,y,R],14,3,1.5,"chalk");
      if(q>0)box([x,y,R],3,14,1.5,"chalk");
      if(force){
        const dir=(x===A?1:-1)*(q1*q2<0?1:-1);
        k.arrow([x,y-38,0],[x+dir*Math.min(12+48*force/(force+50),q1*q2<0?15.5*r-5:52),y-38,0],2.1,"sun");
      }
    }
    // Rotate representative planar field lines around the axis of the charges.
    // Sampling by local field strength preserves the direction of positive drift.
    const ex=(a,b)=>{
      let u=0,v=0;
      for(const [x,q] of [[s.x1,q1],[s.x2,q2]]){
        const dx=a-x,dy=b-s.cy,c=q/(hypot(dx,dy)**3||1);
        u+=c*dx;v+=c*dy;
      }
      return clamp(2e5*hypot(u,v),24,260);
    };
    s.lines.forEach(({pts,sgn},i)=>{
      if(pts.length<3||i%2&&s.lines.length>12)return;
      const theta=(i%3-1)*.73,scale=31/s.sc;
      const line=[];
      let tick=s.t%.3;
      for(let j=0;j<pts.length;j+=3){
        const [a,b]=pts[sgn<0?pts.length-1-j:j],u=A+(a-s.x1)*scale,v=(b-s.cy)*scale;
        if(u<22||u>457||abs(v)>86){if(line.length)break;continue;}
        const p=[u,y+v*cos(theta),v*sin(theta)];
        if(line.length){
          const q=line.at(-1),dt=hypot(...p.map((a,j)=>a-q[j]))/scale/ex(a,b);
          while(tick<dt){
            k.ball(blend(q,p,tick/dt),2.6,"sun");tick+=.3;
          }
          tick-=dt;
        }
        line.push(p);
      }
      if(line.length>1)k.path(line,1,"mint");
    });
    mark("固定した帯電球",[A,y,radius(q1)]);
    mark("移動式の絶縁台",[B,156,5]);mark("球の中心間距離を測る目盛り",[A+124,211,44]);
  });

  solid("lesson:ohms",(k,{p:[E,R,mode,fused],r:[I,,P],s})=>{
    const {box,rod,mark}=k;
    k.view(17,24,[238,146,0],445);base(k,238,215,433,175);
    const [a,b]=supply(k,82,173,-21,85,E/24),fuse=fused==="1";
    const left=[139,171,44],right=[212,171,44];
    cable(k,a,left,"red",11);
    if(fuse){
      box([176,204,44],84,16,34,"ceramic");
      rod(left,right,9,"glass");
      for(const x of [144,207]){
        rod([x,197,44],[x,166,44],5,"brass");
        rod([x-6,171,44],[x+6,171,44],10,"chrome");
      }
      if(s.fuseBlown){
        rod(left,[168,171,44],1.5,"rubber");rod(right,[189,176,44],1.6,"rubber");
      }else rod(left,right,1.8,"steel");
      mark("ヒューズ",[176,171,53]);
    }else rod(left,right,2.4,s.fuseBlown?"dark":"red");
    box([208,171,-31],92,87,72,"slate");
    lamp(k,208,127,-31,P,s.burnt);
    cable(k,right,[185,126,-31],"red",-12);
    const first=[295,121,-36],last=[402,189,36];
    cable(k,[229,127,-31],first,"red",-20);
    const set=(u,v,z)=>{
      box([353,(v+216)/2,z],119,216-v,35,"dark");
      return rheostat(k,350,u,z,113,(R-1)/19);
    };
    box([350,180,-36],124,70,41,"slate");
    const one=set(119,168,-36);
    if(mode==="single")cable(k,one,last,"rubber",-17);
    else{
      const two=set(189,214,36),end=[295,189,36];
      if(mode==="parallel"){
        cable(k,first,end,"red",-16);
        cable(k,one,two,"blue",-19);
      }else cable(k,one,end,"red",-24);
      rod(two,last,2,"rubber");
    }
    cable(k,last,b,"rubber",18,50);
    if(I>0)k.ball(blend(left,right,(s.t*I*.84)%1),3.4,"sun");
    mark("電球",[208,82,-4]);mark("摺動抵抗器",one);
  });

  solid("lesson:iv-measurement",(k,{p:[E,R,Rv,mode],r:[I,U],s})=>{
    const {box,rod,mark}=k;
    k.view(-19,23,[234,137,0],451);base(k,238,218,438,173);
    const [p,n]=supply(k,80,178,-32,83,E/12);
    const [a,b]=meterBox(k,187,132,-6,108,2*(mode==="physical"?s.ia:I/s.aScale)-1);
    const [c,d]=meterBox(k,361,127,-16,111,2*(mode==="physical"?s.iv:U/12)-1,"blue");
    for(const x of [187,361])box([x,202,-35],82,32,60,"dark");
    const left=[236,176,55],right=[380,176,55];
    for(const x of [236,380]){
      rod([x,218,55],[x,177,55],7,"ceramic");k.ball([x,176,55],7,"brass");
    }
    resistor(k,left,right,R,"mint",11);
    const pin=rheostat(k,121,192,58,140,Rv/40);
    cable(k,p,[51,192,58],"red",1,6);cable(k,pin,a,"red",-13,4);
    cable(k,b,left,"red",12,14);cable(k,right,n,"rubber",44,-20);
    cable(k,c,left,"blue",-14);cable(k,d,right,"rubber",-6);
    k.ball(blend(left,right,(s.sMain%80)/80).map((v,j)=>j===1?v-13:v),3,"sun");
    for(const row of s.records)k.ball([57+128*row.Rv/40,204,77],2.8,"glow");
    mark("測定する抵抗",blend(left,right,.5));
    mark("直列の電流計",[187,127,0]);mark("並列の電圧計",[361,127,-11]);
  });

  solid("lesson:closed-circuit-emf",(k,{p:[E,r,R,amp,volt,method],r:[I,U],s})=>{
    const {box,rod,ball,mark}=k;
    k.view(-15,21,[236,128,4],460);base(k,238,218,447,176,1,"wood");
    // Cutaway ideal source plus a series resistance, with both external terminals accessible.
    const pos=[55,103,5],neg=[134,103,5],left=[55,156,5],right=[134,156,5];
    box([94,159,-10],108,116,53,"glass");
    for(const pin of [pos,neg])rod(pin,[pin[0],91,5],6,"brass");
    rod(pos,left,2.5,"red");rod(left,right,17,"dark");rod(left,[62,156,5],18,"red");
    rod(right,[134,188,5],2.6,"steel");
    resistor(k,[134,188,5],[62,188,5],r,"ceramic",8);
    k.path([[62,188,5],[62,188,-27],[133,188,-27],[133,103,-27],neg],2,"rubber");
    dial(k,92,122,17,14,4*E/12-2);
    const [a,b]=blade(k,175,199,56,clamp(s.blade)*.98);
    cable(k,pos,a,"red",32,14);
    const pin=rheostat(k,344,193,55,158,(R-.5)/29.5),inlet=[265,193,55];
    const connect=(x,y,z,w,value,over,normal)=>{
      box([x,(y+w*.585+217)/2,z-16],w,218-y-w*.585,42,"slate");
      return meterBox(k,x,y,z,w,value*2-1,over?"laser":normal);
    };
    if(method!=="vr"){
      const [l,h]=connect(367,115,-18,112,s.ia,I>+amp,"red");
      cable(k,b,l,"red",-20,5);cable(k,h,inlet,"red",-25);
    }else cable(k,b,inlet,"red",7);
    if(method!=="ar"){
      const [l,h]=connect(220,109,-20,104,s.iv,U>+volt,"blue");
      cable(k,l,pos,"blue",-64,8);cable(k,h,neg,"rubber",-44,3);
    }
    cable(k,pin,neg,"rubber",60,-95);
    for(const row of s.records)ball([271+146*(row.R-.5)/29.5,207,74],2.5,"glow");
    if(I>0)ball(blend(a,b,s.sMain%68/68),4.5,"sun");
    mark("電源の内部抵抗",[98,188,13]);mark("負荷抵抗のスライダー",pin);
    mark("スイッチの接点",b);
  });

  solid("lesson:resistors",(k,{p:[mode,r1,r2,V],r:[,I,i1],s})=>{
    const {rod,box,ball,mark}=k;
    k.view(-12,29,[242,147,0],447);base(k,240,218,444,185,0,"wood");
    const [p,n]=supply(k,82,177,-12,89,V/24);
    const series=mode==="series",w=v=>68+v*2.8;
    const circuit=(x,y,z,value,i,col)=>{
      const a=[x-w(value)/2,y,z],b=[x+w(value)/2,y,z];
      for(const u of [a,b]){
        rod([u[0],217,z],u,5.2,"ceramic");ball(u,6.7,"brass");
        box([u[0],213,z],17,9,24,"slate");
      }
      resistor(k,a,b,value,col,12);
      ball([a[0]+w(value)*(s.flow*(.25+.5*i)%1),y-15,z],4,"sun");
      return [a,b];
    };
    const [a,b]=series?circuit(214,149,16,r1,I,"mint"):circuit(295,109,-39,r1,i1,"mint");
    const [c,d]=series?circuit(369,149,16,r2,I,"ceramic"):circuit(295,163,42,r2,V/r2,"ceramic");
    if(series)cable(k,b,c,"blue",11,2);
    else{
      k.path([a,[180,a[1],a[2]],[180,c[1],c[2]],c],3,"red");
      k.path([b,[416,b[1],b[2]],[416,d[1],d[2]],d],3,"rubber");
    }
    const from=series?a:[180,c[1],c[2]],to=series?d:[416,d[1],d[2]];
    cable(k,p,from,"red",-43,22);
    cable(k,to,n,"rubber",22,38);
    mark("1つ目の抵抗器",blend(a,b,.5));mark("2つ目の抵抗器",blend(c,d,.5));
    mark(series?"直列の接続線":"電流の分岐点",series?blend(b,c,.5):from);
  });

  solid("lesson:capacitor",(k,{p:[R,C],r:[,v,i],s})=>{
    const {rod,box,ball,mark}=k;
    k.view(16,18,[234,133,0],454);base(k,236,218,442,163);
    const [p,n]=supply(k,74,177,6,78,1);
    const pin=[194,169,52],up=[133,134,52],down=[133,200,52];
    for(const pt of [pin,up,down]){
      rod([pt[0],pt[1],20],pt,5,"brass");ball(pt,6,"steel");
    }
    box([164,168,14],84,97,13,"ceramic");
    rod(pin,s.charging?up:down,4,"brass");cap(k,133,s.charging?134:200,57,7,14,"red");
    cable(k,p,up,"red",-19);cable(k,down,n,"rubber",7,1);
    const l=[137,88,-12],h=[250,88,-12];
    for(const u of [l,h])rod([u[0],218,-12],u,4,"steel");
    resistor(k,l,h,R*1000,"mint",10);cable(k,pin,l,"red",-6,-20);
    const [a,b]=meterBox(k,283,138,14,93,i);
    box([283,205,0],93,25,41,"dark");cable(k,h,a,"red",-10);
    const area=56+C*.31,top=[389,103,6],bottom=[389,178,6];
    for(const j of [-1,1])rod([389+21*j,217,-14],[389+21*j,104,-14],4,"ceramic");
    box(top,area,8,67,v>.08?"copper":"steel");box(bottom,area,8,67,"steel");
    cable(k,b,top,"red",-64,0);
    cable(k,bottom,down,"rubber",17,18);
    for(let j=0;j<s.nq;j++){
      const x=389+((j+.5)/s.nq-.5)*area;
      ball([x,111,33],3.8,"red");ball([x,170,33],3.8,"blue");
    }
    for(let j=0;j<s.nf;j++){
      const x=389+((j+.5)/s.nf-.5)*area;
      k.arrow([x,119,23],[x,162,23],1.9,"sun");
    }
    if(abs(i)>.003)ball([137+113*(s.charging?s.flow%56/56:1-s.flow%56/56),74,-11],4,"sun");
    mark("充放電切替レバー",pin);mark("両振れ電流計",[283,140,20]);
    mark("コンデンサーの極板",[389,103,41]);
  });

  solid("lesson:wheatstone",(k,{p:[R1,R2,R3],s})=>{
    const {box,rod,ball,mark}=k;
    k.view(8,15,[240,119,0],450);base(k,237,223,434,118);
    const T=[281,33,0],L=[133,120,0],R=[431,120,0],B=[281,204,0];
    for(const point of [L,T,R,B]){
      const [x,y]=point;
      rod([x,223,-22],[x,y,-22],4,"slate");
      rod([x,y,-22],point,6,"ceramic");ball(point,7,"brass");
    }
    const [p,n]=supply(k,74,181,-3,78,.5);
    cable(k,p,T,"red",-98,-25);cable(k,B,n,"rubber",14,8);
    resistor(k,T,L,R1,"ceramic",10);resistor(k,T,R,R2,"ceramic",10);
    // No markings on the unknown arm.
    resistor(k,R,B,0,"dark",11);
    rod(L,B,7,"ceramic");k.coil(blend(L,B,.08),blend(L,B,.92),7.4,19,1.2,"steel");
    const contact=blend(L,B,.08+.84*(R3-1)/19);
    k.rod(contact,[contact[0],contact[1],20],5.5,"brass");
    cap(k,contact[0],contact[1],23,8,9,"red");
    k.path([[contact[0],contact[1],12],[B[0],B[1],12],B],1.5,"copper");
    box([281,148,-3],72,62,25,"slate");
    meter(k,281,102,17,93,s.nf*2-1);
    const g0=[251,138,17],g1=[311,138,17];
    k.path([L,g0],2.8,"blue");rod(g1,R,2.8,"blue");
    for(const pt of [g0,g1])ball(pt,5,"brass");
    for(const [a,b,t] of [[T,L,s.flow.a1],[T,R,s.flow.a2],[L,B,s.flow.a3],[R,B,s.flow.ax],[L,g0,s.flow.g],[g1,R,s.flow.g]]){
      const [x,y]=blend(a,b,((t/122%1)+1)%1);
      ball([x,y,16],3.6,"sun");
    }
    mark("零位検流計",[281,106,23]);mark("平衡調整用の接点",contact);
    mark("未知抵抗の辺",blend(R,B,.5));
  });

  solid("lesson:e-deflection",(k,{p:[v,E],s})=>{
    const {box,rod,ball,hoop,mark}=k;
    k.view(-14,11,[239,117,0],467);base(k,236,222,424,103);
    const dx=140,y=113,half=dx/9;
    const X0=130,X1=X0+dx;
    rod([45,y,0],[X1,y,0],52,"glass");rod([X1,y,0],[410,y,0],52,"glass",101);
    for(const [x,r] of [[59,52],[X1,52],[411,101]]){
      hoop([x,y,0],r,4.3,"steel",X);rod([x,y+r,0],[x,222,0],9,"slate");
    }
    rod([32,y,0],[55,y,0],38,"dark");k.coil([55,y,0],[79,y,0],12,6,2.9,"hot");
    for(const x of [83,104,120])hoop([x,y,0],16,4,"brass",X);
    for(const sign of [-1,1]){
      const col=!E?"steel":E*sign<0?"red":"blue";
      box([X0+dx*.5,y+sign*(half+3),0],dx,6,60,col);
      rod([X0+dx*.5,y+sign*(half+5),-16],[X0+dx*.5,y+sign*62,-16],3.4,col);
    }
    rod([410,y,0],[415,y,0],99,"haze");
    if(E)for(let j=1;j<=5;j++){
      const x=X0+dx*j/6,d=Math.sign(E)*(half-1);
      k.arrow([x,y-d,-13],[x,y+d,-13],1.2,"mint");
    }
    const beam=u=>[X0+u*dx,y-half*s.yR*(u<=1?u*u:2*u-1),0];
    k.path([[78,y,0],...steps(32,t=>beam(t*s.edge))],1.9,"ray");
    if(s.xp<=s.edge)ball(beam(s.xp),4.4,"blue");
    ball(beam(s.edge),s.hitPlate?3:6.6,s.hitPlate?"hot":"glow");
    mark("電子銃の集束電極",[105,y,18]);mark("偏向電極",[X0+dx/2,y-half,30]);
    mark("蛍光面",[410,y,83]);
  });

  solid("lesson:equipotential-mapping",(k,{p:[,V0,,x,y],r:[V,E],s})=>{
    const {box,rod,ball,mark}=k;
    k.view(-10,44,[243,168,0],456);base(k,241,215,447,223,0,"wood");
    const pt=(u,v,h=206)=>[113+12*u,h,(v-8)*12],tip=pt(x,y);
    box(pt(12,8,211),288,6,192,"dark");
    for(let j=0;j<=24;j+=2)box(pt(j,16,207),1.4,1,6,"steel");
    const [p,n]=supply(k,66,173,-62,66,(V0-2)/10);
    const [probe,ref]=meterBox(k,74,167,71,77,V/6-1,"red");
    const posts=s.E.map(({bar,x},j)=>{
      const c=j?"blue":"red",pin=pt(x,bar?3.3:8,190);
      if(bar)box(pt(x,8,202),7.2,11,120,"copper");
      else rod(pt(x,8,208),pt(x,8,196),7.2,"copper");
      rod(pt(x,bar?3.3:8),pin,4.8,c);
      return pin;
    });
    cable(k,p,posts[0],"red",-25,-22);cable(k,n,posts[1],"rubber",-37,-65);
    cable(k,ref,posts[1],"rubber",-21,54);
    const shoulder=pt(x+1,y,144),top=pt(x+2,y,109);
    rod(tip,shoulder,1.7,"chrome",4);rod(shoulder,top,6.1,"red");
    cable(k,probe,top,"red",-49,15);
    // Stitch adjacent marching-squares segments from the lesson's Laplace solution.
    if(s.layers.includes("eq")){
      const iso=(value,col,width)=>{
        const ends=new Map(),key=(a,b)=>round(a*1e4)+":"+round(b*1e4);
        s.contour(s.phi,s.NX,s.NY,value,(a,b,c,d)=>{
          const u=key(a,b),v=key(c,d);
          if(u===v)return;
          if(!ends.has(u))ends.set(u,{p:pt(a*s.G,b*s.G),next:[]});
          if(!ends.has(v))ends.set(v,{p:pt(c*s.G,d*s.G),next:[]});
          ends.get(u).next.push(v);ends.get(v).next.push(u);
        });
        const draw=start=>{
          const path=[];
          let id=start;
          while(ends.has(id)){
            const edge=ends.get(id);
            path.push(edge.p);ends.delete(id);
            id=edge.next.find(n=>ends.has(n)||n===start&&path.length>2);
            if(id===start)path.push(path[0]);
          }
          if(path.length>1)k.path(path.filter((_,i)=>i%2===0||i===path.length-1),width,col);
        };
        for(const [id,node] of ends)if(node.next.length===1)draw(id);
        for(const id of ends.keys())draw(id);
      };
      const step=V0>8?2:1;
      for(let u=step;u<V0;u+=step)iso(u/V0,"brass",.78);
      if(s.pv>.004&&s.pv<.996)iso(s.pv,"glow",1.45);
    }
    s.lines.forEach((line,j)=>{
      if(line.length<2||j%2)return;
      if(s.layers.includes("field"))k.path(line.filter((_,i)=>i%6===0||i===line.length-1).map(([u,v])=>pt(u,v,205)),.86,"steel");
      if(s.layers.includes("flow")){
        const [u,v]=line[floor(s.flowS*.48+j*31)%line.length];
        ball(pt(u,v,203),2.9,"sun");
      }
    });
    for(const row of s.recs)ball(pt(row.x,row.y,202),2.8,"chalk");
    if(s.layers.includes("field")&&E>1e-5){
      const [u,v]=s.g,scale=clamp(.6+E,1,3)/hypot(u,v);
      k.arrow(pt(x,y,201),pt(x-u*scale,y-v*scale,201),1.4,"sun");
    }
    mark("可動プローブ",shoulder);mark("導電紙",pt(19,15));mark("電位の基準端子",posts[1]);
  });

  solid("lesson:parallel-plate-capacitor",(k,{p:[,V,d,A,K,F],r:[,,,E],s})=>{
    const {rod,box,ball,mark}=k;
    k.view(13,13,[237,129,0],460);base(k,235,219,441,194);
    const [p,n]=supply(k,70,177,-18,77,(V-1.5)/10.5),[a,b]=blade(k,104,201,62,clamp(s.so)*1.02);
    const x=235,bottom=191,top=bottom-14*d,w=sqrt(A)*7.45,f=F/100,ox=x-w/2,left=ox+w*(1-f);
    rod([133,217,-66],[133,20,-66],5,"steel");box([133,top-33,-66],16,17,19,"brass");
    k.path([[133,top-33,-66],[x,top-33,-66],[x,top-33,0]],4.7,"steel");
    rod([x,top-33,0],[x,top,0],6.6,"ceramic");
    for(const q of [-1,1])rod([x+28*q,217,0],[x+28*q,bottom,0],7,"ceramic");
    for(const y of [bottom,top])box([x,y,0],w,6,w,"steel");
    cable(k,p,a,"red",4,13);cable(k,b,[ox,top,0],"red",-38);
    cable(k,n,[ox,bottom,0],"rubber",12,7);
    if(s.conn&&s.flowA>.01)ball(blend(a,b,((s.flowS%55)+55)%55/55),4,"sun");
    const mid=(bottom+top)/2;
    box([left+w/2,mid,0],w,14*d-10,w-2,K>1?"haze":"glass");
    box([left+w+3,mid,0],7,14*d-9,w,"mint");
    rod([left+w+6,mid,0],[left+w+23,mid,0],6,"rubber");
    // Keep charge fixed upon isolation. In parallel regions, density scales with κ.
    const nQ=clamp(round(11*sqrt(abs(s.q)*1e9)),0,19),factor=1-f+f*K;
    let polar=0;
    for(let j=0;j<nQ;j++){
      const u=(j+.5)/nQ*factor,px=ox+w*(u<1-f?u:1-f+(u-1+f)/K);
      if(px>=left)polar++;
      ball([px,top+3,w*.5],3.2,"red");ball([px,bottom-3,w*.5],3.2,"blue");
    }
    const count=round(polar*(1-1/K));
    for(let j=0;j<count;j++){
      const px=left+w*f*(j+.5)/count;
      ball([px,top+10,w*.5],2.7,"blue");ball([px,bottom-10,w*.5],2.7,"red");
    }
    const nf=clamp(round(2.5*sqrt(E)),1,7);
    for(let j=0;j<nf;j++){
      const px=ox+w*(j+.5)/nf;
      k.arrow([px,top+8,4],[px,bottom-8,4],1.55,"sun");
    }
    mark("可動上部電極",[x,top,w*.5]);mark("誘電体の取っ手",[left+w+16,mid,0]);
    mark("切離しスイッチ",a);
  });

  solid("lesson:triboelectric",(k,{p:[rodM,clothM],r:[q,,,count],s})=>{
    const {box,rod,ball,mark}=k;
    k.view(-14,23,[240,163,0],455);base(k,237,218,445,156,0,"wood");
    const X=u=>26+.53*u,Y=v=>210+.81*(v-368),x=X(s.rod.x),y=Y(s.rod.y),cx=X(s.cloth.x);
    box([X(600),213,0],147,7,115,"slate");
    const material={fur:"wood",silk:"violet",cotton:"ceramic"}[clothM];
    box([cx,206,0],122,22,79,material);
    for(let j=0;j<13;j++){
      const px=cx-57+9.5*j;
      if(clothM==="fur")rod([px,199,32],[px+3,192-(j*3%5),33],3,"brass",.9);
      else rod([px,196,-37],[px,196,37],3+sin(j),material);
    }
    if(rodM==="plastic"){
      box([x,y,0],132,11,23,"mint");
      for(let j=0;j<13;j++)box([x-60+10*j,y-5.7,7],1,1.2,j%3===0?8:4,"dark");
    }else{
      rod([x-66,y,0],[x+66,y,0],6.6,rodM==="glass"?"glass":"rubber");
      if(rodM==="glass")rod([x-66,y-3,2],[x+66,y-3,2],1.3,"ceramic");
    }
    rod([x-70,y,0],[x-54,y,0],8,"steel");
    const n=round(count*.25);
    for(let j=0;j<n;j++){
      const d=(j+.5)/n-.5;
      ball([x+116*d,y,12],2.8,q>0?"red":"blue");
      ball([cx+116*d,202,40],2.8,q>0?"blue":"red");
    }
    for(const part of s.parts.slice(-12)){
      const t=clamp(part.t/.6);
      ball([X(part.a.x+(part.b.x-part.a.x)*t),Y(part.a.y+(part.b.y-part.a.y)*t-26*sin(t*PI)),18],3,"blue");
    }
    let paper;
    s.bits.forEach((b,i)=>{
      const f=clamp(b.f.value),tx=clamp(b.x,s.rod.x-119,s.rod.x+119);
      const loc=[X(b.x+f*(tx-b.x)),Y(365+(s.rod.y+10+b.slot%3-365)*f),((b.slot%7)-3)*14*(1-.87*f)];
      if(i===7)paper=loc;
      box(loc,b.w*.7,1.9,7,b.slot%3?"chalk":"ceramic",b.rot*(1-f)+f*.44*sin(b.slot),b.rot);
    });
    mark("摩擦に使う布",[cx,199,41]);mark("絶縁棒",[x,y,12]);mark("小さな紙片",paper);
  });

  solid("lesson:atom-structure",(k,{s})=>{
    const {ball,rod,hoop,mark}=k;
    const {A,z,ne,t}=s,spin=s.yaw+.3*t,nucleus=s.view==="nucleus";
    const br=nucleus?min(47,72/Math.cbrt(A)):min(19,36/Math.cbrt(A));
    const center=[240,112,0];
    k.view(19,12,[240,116,0],389);
    rod([240,212,0],[240,222,0],86,"slate",92);
    rod([240,202,0],[240,212,0],72,"chrome");hoop([240,202,0],65,2.8,"brass",Y);
    if(s.hypothetical)mark("仮の組み合わせ",[264,217,85]);
    if(s.view==="scale"){
      // The nucleus is smaller than one pixel at this scale. A reticle locates it.
      ball(center,1e-3,"red");
      hoop(center,8,1.35,"sun");
      if(ne){
        ball(center,88,"glass");ball(center,46,"haze");
        let seed=floor(t*8)*7919+1;
        const rand=()=>((seed=seed*16807%2147483647)/2147483647);
        for(let j=0;j<52;j++){
          const r=87*min(1,sqrt(-Math.log(1-.97*rand()))*.5),a=tau*rand(),c=rand()*2-1,u=sqrt(1-c*c);
          ball([240+r*u*cos(a),112+r*c,r*u*sin(a)],2,"ray");
        }
        mark("電子雲の模式図",[291,86,33]);
      }
      mark("原子核の位置を示す印",center);
      return;
    }
    rod([240,201,0],[240,113,0],3.1,"glass");
    // Pick a front-facing representative on each side of the nucleus.
    // The old pair of frontmost particles often projected onto one dot.
    const visible={},best={p:-Infinity,n:-Infinity};
    const ca=cos(rad(19)),sa=sin(rad(19)),ce=cos(rad(12)),se=sin(rad(12));
    for(const b of s.cluster(A,z,br,spin,.4)){
      const at=[240+b.x,112+b.y,b.z],id=b.p?"p":"n";
      ball(at,br,b.p?"red":"steel");
      const side=b.x*ca-b.z*sa,front=(b.x*sa+b.z*ca)*ce-b.y*se;
      const score=front+(b.p?-1:1)*side;
      if(score>best[id]){best[id]=score;visible[id]=at;}
    }
    // Tilted rings are the same 2,8,8,... shell illustration as the lesson.
    if(!nucleus&&ne){
      const ns=ne<=2?1:ne<=10?2:ne<=18?3:4,r0=1.16*br*Math.cbrt(A)+11;
      let left=ne;
      for(let j=0;j<ns;j++){
        const a=.5+j*1.05+spin*.4,r=r0+(91-r0)*(j+1)/max(2,ns);
        const count=min(left,[2,8,8,2][j]);left-=count;
        const orbit=v=>{
          const x=r*cos(v),y=r*.36*sin(v);
          return [240+x*cos(a)-y*sin(a),112+x*sin(a)+y*cos(a),r*sqrt(1-.36**2)*sin(v)];
        };
        k.path(steps(48,v=>orbit(v*tau)),1.1,"chrome");
        for(let i=0;i<count;i++){
          const loc=orbit(t*1.3/(1+j*.5)+i*tau/count+j);
          ball(loc,6.6,"blue");visible.e=loc;
        }
      }
    }
    // Put the leader on the outward hemisphere, not at a centre that
    // may be behind the front layer of the cluster.
    const surface=([x,y,z],u)=>[x+br*(u*ca+.8*sa*ce),y-br*.8*se,z+br*(.8*ca*ce-u*sa)];
    if(visible.p)mark("陽子",surface(visible.p,-.6));
    if(visible.n)mark("中性子",surface(visible.n,.6));
    if(visible.e)mark("電子殻の模式図",visible.e);
    if(visible[s.pick?.k])hoop(visible[s.pick.k],s.pick.k==="e"?9:br+4,1.7,"sun");
  });

  solid("lesson:bohr-hydrogen",(k,{s})=>{
    const {rod,hoop,ball,box,mark}=k;
    const {ni,nf,lv,st}=s,scale=93/max(16,ni*ni),origin=[130,111,0];
    k.view(12,14,[233,122,0],443);base(k,238,218,424,126);
    rod([130,218,0],origin,4,"glass");
    for(let n=1;n<=max(ni,4);n++){
      const r=scale*n*n;
      hoop(origin,r,n===ni||n===nf?1.8:.9,n===ni?"mint":n===nf?"brass":"steel");
    }
    ball(origin,4.6,"red");
    const electron=along(...origin,lv*scale,st.ang);
    ball(electron,6.4,"blue");
    hoop(electron,9,1.1,"ray");
    const color=l=>l>750?"hot":light(l);
    // Emit only when the live atom drops. Rings have radii proportional to n².
    for(const p of s.photons){
      const r0=p.r0*scale,r=r0+p.age*78;
      if(r>107)continue;
      k.path(steps(26,u=>{
        const v=along(...origin,r-max(0,min(r-r0,35))*(1-u),p.ang);
        v[2]=7*sin(u*tau*clamp(2000/p.lam,1,4))*sin(u*PI);
        return v;
      }),1.8,color(p.lam));
    }
    // Accumulated emission spectrum on a logarithmic wavelength scale.
    const xOf=l=>286+143*Math.log(l/90)/Math.log(8000/90);
    box([356,134,-34],177,108,28,"dark");box([356,125,-19],161,71,6,"rubber");
    for(const x of [287,426])rod([x,217,-34],[x,184,-34],8,"steel");
    for(const l of [90,380,750,8000])rod([xOf(l),159,-13],[xOf(l),170,-13],1.7,"brass");
    for(const [pair,count] of Object.entries(s.lines)){
      const [a,b]=pair.split("-").map(Number),l=1240/(13.6*(1/b**2-1/a**2));
      box([xOf(l),125,-12],min(4,2.1+count*.38),55,4,color(l));
    }
    rod([262,188,27],[437,188,27],13,"glass");
    rod([278,188,27],[420,188,27],4.2,"uv");
    for(const x of [271,428]){
      rod([x,216,27],[x,189,27],8,"slate");
      rod([x-7,188,27],[x+7,188,27],14,"brass");
    }
    mark("ボーア模型の電子",[electron[0]-9,electron[1],0]);mark("水素放電管",[344,188,31]);
    mark("積算スペクトルの表示窓",[402,86,-19]);
  });

  solid("lesson:matter-wave",(k,{p:[V,d,L],r:[lambda],s})=>{
    const {rod,box,hoop,ball,mark}=k;
    const sx=171,end=sx+313*L,y=108,slit=d*.23;
    k.view(-26,13,[236,122,0],458);base(k,236,218,437,131);
    for(const z of [-35,35])rod([47,202,z],[427,202,z],6,"chrome");
    rod([44,y,0],[end,y,0],75,"glass");
    for(const x of [52,sx,end]){
      hoop([x,y,0],75,3.8,"slate",X);
      rod([x,182,0],[x,200,0],9,"steel");box([x,204,0],31,21,88,"slate");
    }
    rod([26,y,0],[57,y,0],25,"dark");k.coil([58,y,0],[86,y,0],12,7,2.8,"hot");
    hoop([96,y,0],19,4.3,"brass",X);dial(k,53,178,52,16,4*V/400-2);
    box([53,182,39],44,61,29,"slate");
    box([sx,y,0],6,2*slit-7,76,"steel");
    for(const sign of [-1,1])box([sx,y+sign*(61+slit+3.5)/2,0],6,61-slit-3.5,76,"steel");
    const wl=10+lambda*99,phase=s.t*50%wl;
    for(let x=102+phase;x<sx-3;x+=wl)rod([x,y-33,0],[x,y+33,0],1.2,"ray");
    for(const sign of [-1,1])for(let r=phase;r<end-sx-3;r+=wl){
      if(r<3)continue;
      const lo=Math.asin(clamp((-62-sign*slit)/r,-.93,.93)),hi=Math.asin(clamp((62-sign*slit)/r,-.93,.93));
      k.path(steps(15,u=>along(sx,y+sign*slit,0,r,lo+u*(hi-lo))),1.2,"ray");
    }
    rod([end,y,0],[end+7,y,0],75,"dark");
    box([end-3,y,0],3,118,84,"rubber");
    for(const f of s.flying.slice(-10)){
      const u=(f.d-s.geo.len1)/s.geo.len2;
      const loc=u<0?[100+71*f.d/s.geo.len1,y,5]:[sx+(end-sx)*u,y+f.y*11*u,5];
      ball(loc,2.7,"blue");
    }
    // Retain the actual detector events. Older events accumulate in strips.
    const bins=new Uint16Array(36),cut=max(0,s.hy.length-21);
    for(let j=0;j<cut;j++)bins[clamp(floor((s.hy[j]+5)*3.6),0,35)]++;
    for(let i=0;i<bins.length;i++)if(bins[i]){
      const depth=68*sqrt(bins[i]/max(...bins));
      box([end-5,y+110*((i+.5)/36-.5),0],1.8,2.4,depth,"mint");
    }
    for(let j=cut;j<s.hy.length;j++)ball([end-6.5,y+s.hy[j]*11,(s.hv[j]-.5)*75],1.95,"glow");
    mark("電子銃の陽極",[96,y,21]);mark("二重スリット板",[sx,y-slit,37]);
    mark("電子検出スクリーン",[end-7,y,32]);
  });

  solid("lesson:x-ray-tube",(k,{p:[V,I,target],r:[limit,,,vk],s})=>{
    const {box,rod,ball,hoop,mark}=k;
    const x=257,y=75;
    k.view(19,14,[239,125,4],456);base(k,239,217,434,143);
    rod([56,y,0],[353,y,0],49,"glass");
    for(const u of [67,343]){
      hoop([u,y,0],49,4.2,"steel",X);
      rod([u,124,0],[u,216,0],7.7,"chrome");
    }
    rod([38,y,0],[81,y,0],23,"slate");
    k.coil([79,y,0],[105,y,0],11,7,2.7,I>20?"sun":"hot");
    hoop([109,y,0],15,2.4,"chrome",X);
    rod([x+8,y,0],[367,y,0],17,"copper");
    for(const u of [313,325,337])hoop([u,y,0],19,3.3,"copper",X);
    k.prism([[x+11,y-22],[x+25,y-22],[x+3,y+22],[x-11,y+22]],0,43,{W:"slate",Cu:"copper",Mo:"steel"}[target]);
    const gap=clamp(34-I*.7,8,34);
    for(let offset=(s.t*(80+200*sqrt(V/100)))%gap;offset<x-106;offset+=gap)ball([106+offset,y,0],2.9,"ray");
    ball([x,y,0],6+1.3*sin(s.t*20),"sun");
    rod([x,121,0],[x,126,0],15,"ceramic");hoop([x,124,0],17,2.8,"steel",Y);
    for(const p of s.xr.filter(p=>p.age<.31).slice(-10)){
      const r=6+p.age*240;
      k.path(steps(9,u=>along(x,y,2.5*sin(tau*2*u),r+14*u,p.a)),1.5,"uv");
    }
    box([x,196,0],89,42,55,"slate");box([x,175,0],78,6,45,"violet");
    const [a,b]=supply(k,100,176,17,102,V/100);
    dial(k,142,169,53,12,4*I/40-2);
    cable(k,a,[359,75,0],"red",45,-88);
    cable(k,b,[50,y,0],"rubber",-2,12);
    // Counts from the detector share the scale of the optional pinned spectrum.
    box([384,165,27],134,101,38,"slate");box([384,164,47],122,84,2,"rubber");
    const curve=s.modelCurve || s.counts.map(v=>v/(s.KC*s.T*s.BW)),pinned=s.pinned?.f?curve.map((_,i)=>s.pinned.f((i+.5)*s.BW)):[];
    const ref=max(1,...curve,...pinned),trace=values=>values.map((c,i)=>[329+i*110/124,195-63*c/ref,50]);
    if(pinned.length)k.path(trace(pinned),1.3,"brass");
    k.path(trace(curve),1.5,V>vk?"uv":"ray");
    const cut=329+110*limit/.25;
    rod([cut,194,51],[cut,201,51],1.7,"hot");
    cable(k,[299,183,0],[317,182,21],"blue",11,6);
    mark("加熱陰極",[91,y,12]);mark("陽極ターゲット",[x,y,19]);
    mark("結晶分光器",[x,178,22]);
  });

  solid("lesson:mass-energy",(k,{s})=>{
    const {box,rod,ball,mark}=k;
    const {th,mode,sep,nuc,t}=s;
    k.view(-12,16,[240,125,0],434);base(k,240,216,178,112,0,"wood");
    rod([240,214,0],[240,40,0],13,"brass",7);
    for(const y of [49,201])rod([240,y,0],[240,y+7,0],15,"chrome");
    const pivot=[240,53,0],L=along(...pivot,-126,-th),R=along(...pivot,126,-th);
    k.beam(L,R,9,14,"steel");cap(k,240,53,11,10,28,"brass");
    k.path(steps(16,u=>along(240,53,21,59,PI*.5+(u-.5)*.74)),2.1,"ceramic");
    for(let j=-3;j<=3;j++){
      const a=PI*.5+j*.12;
      rod(along(240,53,21,56,a),along(240,53,21,62,a),1.1,"slate");
    }
    rod([240,53,24],along(240,53,24,57,PI*.5-th),2.4,"red",.8);
    const pan=(pos,items,separation)=>{
      const [x,y]=pos,h=y+116;
      rod([x,h,0],[x,h+11,0],73,"brass",56);
      for(const a of [-PI/6,PI/2,PI*7/6])rod(pos,[x+69*cos(a),h,69*sin(a)],1.4,"steel");
      ball(pos,5,"brass");
      const widths=items.map(({A})=>A>36?46:A>8?37:A>1?32:13);
      let start=x-widths.reduce((a,b)=>a+b,0)*.5;
      items.forEach(({A,Z,n},i)=>{
        const cx=start+widths[i]/2;
        start+=widths[i];
        if(n){ball([cx,h-5,0],5,"steel");return;}
        if(A>36){
          // Bulk masses, not a misleading fraction of the individual nucleons.
          // Separate red/steel volumes represent the proton and neutron groups.
          const radius=21*Math.cbrt(A/238);
          const shift=23*separation;
          ball([cx-shift,h-radius,0],radius*Math.cbrt(Z/A),"red");
          ball([cx+shift,h-radius,-radius*.63],radius*Math.cbrt(1-Z/A),"steel");
          if(separation<1)ball([cx,h-radius,0],radius*(1-separation)+2,"glass");
          return;
        }
        const r=items.length>1?6:A>12?6:A>4?8:11,cols=min(A,6),step=2.3*r;
        // The depth-sorted cluster turns with time. Keep the same colour
        // order on both pans for light nuclei and expose every nucleon.
        const cl=A<=4?Array.from({length:A},(_,j)=>({p:j<Z})):s.cluster(A,Z,r,.6+t*.2+i,.4);
        cl.forEach((b,j)=>{
          let pile;
          if(A===4){
            const u=j<2?-1:1,v=j===1||j===2?-1:1;
            pile=[cx+.85*r*u,h-r*(1.85-.85*v),.54*r*u*v];
          }else if(A===3)pile=[cx+(j-1)*r,h-r*(j===1?1+sqrt(3):1),0];
          else if(A===2)pile=[cx+(2*j-1)*r,h-r,0];
          else if(A===1)pile=[cx,h-r,0];
          else pile=[cx+b.x,h-1.16*r*Math.cbrt(A)+b.y,b.z];
          const loose=[cx+step*(j%cols-(cols-1)/2),h-r,step*(floor(j/cols)-(Math.ceil(A/cols)-1)/2)];
          ball(blend(pile,loose,separation),r,b.p?"red":"steel");
        });
      });
    };
    const one=mode==="one",single=[{A:nuc[3],Z:nuc[2]}];
    pan(L,one?single:s.left,one?1:0);pan(R,one?single:s.right,sep);
    if(one)for(const g of s.gam.slice(-5)){
      const r=26+g.age*45;
      rod(along(R[0],R[1]+89,20,r,g.a),along(R[0],R[1]+89,20,r+10,g.a),2.1,"sun");
    }
    mark("天秤の指針",[240,87,24]);
    mark(one?"分離した核子の皿":"反応前の質量を載せた皿",[L[0],L[1]+119,45]);
    mark(one?"結合したときの質量模型":"反応後の質量を載せた皿",[R[0],R[1]+119,45]);
  });

  solid("lesson:nuclear-chain-reaction",(k,{s})=>{
    const {rod,box,ball,mark}=k,{G,t,wl,d}=s;
    k.view(-18,16,[239,119,0],447);base(k,239,217,394,132);
    // The model represents the lesson's branching diagram. Positions and
    // flashes come from the same events as the counters, with no new sampling.
    const X=x=>65+350*(x-G.ix0)/(G.ix1-G.ix0),Y=y=>62+144*(y-G.iy0)/(G.iy1-G.iy0);
    const at=(p,z=0)=>[X(p.x),Y(p.y),z];
    box([240,134,0],352,144,81,"glass");
    if(wl>0){
      // A light cutaway in front and a saturated back face keep control
      // rod positions legible even when the tank is full.
      box([240,206-72*wl,0],350,144*wl,80,"haze");
      box([240,206-72*wl,-39],350,144*wl,2,"water");
      rod([65,206-144*wl,51],[415,206-144*wl,51],1.25,"ray");
    }
    for(const x of [60,420])for(const z of [-42,42])rod([x,55,z],[x,216,z],5.5,"steel");
    for(const y of [56,211])box([240,y,0],376,11,99,"slate");
    for(let j=0;j<8;j++){
      const x=65+(j+.5)*350/8;
      rod([x,68,-5],[x,201,-5],8.6,"glass");
    }
    for(const n of s.nuc){
      const age=t-n.split,r=age>2.5||age<0?6:6*clamp((age-1.2)/1.3);
      ball(at(n,-5),r,"mint");
    }
    const tip=Y(G.iy0+d*G.span);
    for(const u of G.rods){
      rod([X(u),24,1],[X(u),tip,1],5.9,"dark");
      rod([X(u),19,1],[X(u),27,1],8,"brass");
      rod([X(u),tip-12,1],[X(u),tip-8,1],6.5,"steel");
      rod([X(u),tip-8,1],[X(u),tip,1],6.5,"sun");
    }
    const src=[68,134,5];
    ball(src,7,"sun");
    for(const n of s.ns.slice(-13))ball(at(n,6),3.9,"chalk");
    for(const f of s.frags.slice(-6))ball(at(f,7),4,"hot");
    for(const f of s.fl.slice(-6))ball(at(f,10),f.rod?4:6+6*f.age,f.rod?"steel":"sun");
    mark("中性子源の模型",src);
    mark("制御棒の先端",[X(G.rods[1]),tip,6]);
    mark("水位の目印",[412,206-144*wl,51]);
  });

  solid("lesson:current-field",(k,{p:[I,r],s})=>{
    const {box,rod,ball,hoop,mark}=k;
    k.view(15,50,[229,134,0],392);base(k,233,209,351,215,0,"wood");
    const x=260,y=146,cm=18.5,dir=s.out?1:-1;
    box([x,y,0],209,7,209,"ceramic");
    for(const u of [166,354])for(const z of [-94,94])rod([u,148,z],[u,208,z],4,"slate");
    const [p,n]=supply(k,103,167,-30,74,I/10);
    const top=[x,36,0],bottom=[x,197,0];
    rod(top,bottom,4.4,"copper");ball(top,6.3,"brass");
    cable(k,s.out?n:p,top,s.out?"rubber":"red",-45,-61);
    cable(k,s.out?p:n,bottom,s.out?"red":"rubber",8,4);
    k.arrow([x+13,81+25*dir,0],[x+13,81-25*dir,0],2.7,"hot");
    // Paper lies in XZ. For upward current, B at the right edge points away.
    const at=(a,r,h=141)=>[x+r*cm*cos(a),h,r*cm*sin(a)];
    for(let j=1;j<=5;j++){
      const a=j-dir*s.t*.6,delta=min(.6,(5+I*1.4/j)/(j*cm));
      hoop([x,141,0],cm*j,min(1.9,.52+.17*I/j),"violet",Y);
      k.arrow(at(a+delta*dir,j,139),at(a-delta*dir,j,139),1.55,"mint");
    }
    for(let j=0;j<=3;j++){
      const a=j?j*PI/2+PI/4:s.ang;
      const [u,,z]=at(a,j?3:r);
      rod([u,142,z],[u,136,z],j?9:11,j?"brass":"dark");
      rod([u,136,z],[u,134,z],8,"chalk");
      const pt=[u,132,z];
      for(const sign of [-1,1]){
        const theta=a-sign*dir*PI/2;
        rod(pt,[u+8*cos(theta),132,z+8*sin(theta)],2,sign===1?"red":"blue",.2);
      }
      ball(pt,1.6,"brass");
    }
    mark("板を貫く直線導線",[x,78,0]);
    mark("可動式の方位磁針",at(s.ang,r,131));
    mark("磁場観察板",[171,141,86]);
  });

  solid("lesson:induction",(k,{p:[,B,N],s})=>{
    const {rod,hoop,box,ball,mark}=k;
    k.view(-23,15,[235,129,0],463);base(k,236,217,442,157);
    const x=229+107*s.x,y=97,w=23+B*37,h=16+B*28;
    rod([41,187,-23],[430,187,-23],5,"chrome");
    for(const u of [49,417])rod([u,216,-23],[u,188,-23],5,"steel");
    k.arrow([x,175,-23],[x,184,-23],2.6,"brass");
    for(let j=-3;j<=3;j++)box([229+j*53.5,181,-23],2,3,11,"ceramic");
    for(const u of [182,276]){
      hoop([u,y,0],48,5.1,"slate",X);
      for(const z of [-31,31])rod([u,132,z],[u,215,z],4.5,"steel");
      box([u,211,0],32,11,89,"rubber");
    }
    k.coil([185,y,0],[273,y,0],43,min(23,1+N*.38),2.5,"copper");
    for(const sign of [-1,1])box([x+sign*w/2,y,0],w,h,23,sign<0?"red":"blue");
    const lines=round(2+10*B);
    for(let i=0;i<lines;i++){
      const a=tau*i/lines,mag=h*.55+21+i*1.6;
      k.path(steps(21,u=>{
        const bend=sin(PI*u)*mag;
        return [x-w*cos(u*PI)-w*.63*sin(tau*u),y+bend*cos(a),bend*sin(a)];
      }),1,"mint");
    }
    if(abs(s.e)>.02){
      const sign=Math.sign(s.e);
      for(const u of [205,249])k.arrow([u,y+sign*16,44],[u,y-sign*16,44],2.5,"sun");
    }
    if(abs(s.v)>.002)k.arrow([x,33,0],[x+Math.sign(s.v)*min(42,13+20*abs(s.v)),33,0],2.4,"hot");
    const [p,n]=meterBox(k,398,162,52,93,s.e/15);
    cable(k,[273,y+43,0],p,"red",24,3);cable(k,[185,y+43,0],n,"blue",31,11);
    ball([229,181,-23],3.5,"red");
    mark("コイルを通る棒磁石",[x,y,14]);mark("空心誘導コイル",[230,y,45]);
    mark("誘導起電力を測る計器",[398,163,59]);
  });

  solid("lesson:lenz",(k,{s})=>{
    const {rod,box,hoop,mark}=k;
    k.view(-23,17,[243,130,0],472);base(k,240,216,445,139,0,"wood");
    const u=70+135*s.lg.u,y=115,x=309;
    for(const z of [-19,19])rod([36,186,z],[248,186,z],4.1,"chrome");
    for(const m of [47,240])box([m,200,0],14,32,63,"slate");
    box([u,183,0],68,21,56,"steel");rod([u,177,0],[u,130,0],7,"ceramic");
    const nose=s.pole==="N";
    box([u-19,y,0],38,31,33,nose?"blue":"red");box([u+19,y,0],38,31,33,nose?"red":"blue");
    rod([u-45,y,0],[u-37,y,0],8,"steel");
    for(const dir of [-1,1]){
      const face=x+dir*48,c=s.moving?(dir<0)===(s.induced==="N")?"red":"blue":"steel";
      hoop([face,y,0],44,4.2,c,X);rod([face,y+44,0],[face,206,0],6,"ceramic");
    }
    box([x,207,0],118,17,74,"slate");
    k.coil([264,y,0],[354,y,0],39,9,2.6,"copper");
    const [p,n]=meterBox(k,417,161,20,91,s.g);
    cable(k,[264,154,0],n,"rubber",21,-19);cable(k,[354,154,0],p,"red",14,7);
    if(s.moving){
      const force=(s.approach?-1:1)*(19+s.speed*23),sign=Math.sign(s.g);
      k.arrow([u,62,2],[u+force,62,2],3.3,"red");k.arrow([x,43,2],[x-force,43,2],3.3,"red");
      k.arrow([u,154,29],[u-force,154,29],2.4,"ray");
      k.arrow([x,y+sign*20,40],[x,y-sign*20,40],2.7,"sun");
    }
    mark("棒磁石のスライド台",[u,179,24]);
    mark("コイルの近い側",[261,y,42]);
    mark("検流計の指針",[417,159,26]);
  });

  solid("lesson:transformer",(k,{p:[,,,,,,layers],s:{m,t}})=>{
    const {box,rod,ball,mark}=k;
    k.view(13,21,[240,130,0],458);base(k,239,216,444,147);
    for(const y of [51,197])box([239,y,0],169,29,36,"steel");
    for(const x of [169,309]){
      box([x,124,0],29,128,36,"steel");
      for(const y of [73,175])rod([x,y-4,0],[x,y+4,0],38,"dark");
      const N=x===169?m.n1:m.n2;
      k.coil([x,77,0],[x,171,0],31,2+N/35,2.6,x===169&&!m.ac?"hot":"copper");
    }
    for(const z of [-11,-3,5,13])box([239,36,z],166,1,1.2,"dark");
    const [p,n]=supply(k,79,175,-11,82,m.U1/400);
    const wave=m.ac?tau*.6*t:PI/2;
    const hot=[[169,77,31],[309,77,31]],cold=[[169,171,31],[309,171,31]];
    cable(k,p,hot[0],"red",-66,4);cable(k,n,cold[0],"rubber",21,7);
    const pin=[408,128,4],basepin=[408,201,4];
    box([408,205,-15],74,19,78,"ceramic");
    lamp(k,...pin,m.P/12);rod(pin,basepin,6,"steel");
    const [a,b]=blade(k,398,197,45,m.loaded?0:1.05);
    cable(k,hot[1],[393,125,4],"red",-38,5);
    cable(k,cold[1],a,"rubber",16,5);cable(k,b,[424,125,4],"blue",-8,8);
    if(layers.includes("flux")){
      const amp=m.ac?cos(wave):1;
      for(const dir of [-1,1]){
        const y=dir<0?51:197;
        k.arrow([239-38*dir*amp,y,22],[239+38*dir*amp,y,22],2.6,m.ac?"mint":"slate");
      }
    }
    if(layers.includes("current")&&m.ac&&m.loaded){
      for(const [j,current] of [m.I1,m.I2].entries()){
        const count=clamp(round(3+current*3),2,10),factor=(j?1:-1)*.42*cos(wave);
        for(let i=0;i<count;i++){
          const u=(i+.5+factor)/count;
          ball([hot[j][0],77+94*u,35],3.4,j?"sun":"ray");
        }
      }
    }
    mark("一次コイル",[169,125,33]);mark("二次コイル",[309,125,33]);
    mark("負荷スイッチ",b);
  });

  solid("lesson:mass-spec",(k,{p:[E,B],s})=>{
    const {box,rod,ball,mark}=k,{G}=s;
    k.view(12,11,[237,120,0],469);base(k,235,222,434,108);
    // Preserve the circle and calibrated film even when the 2D lesson reflows.
    const scale=min(350/(G.x1-G.sx),124/(G.y1-G.yE));
    const x=84,y=92,x1=x+scale*(G.x1-G.sx),y1=y+scale*(G.y1-G.yE),w=x1-x+21;
    const arc=a=>[x+scale*s.r*(1-cos(a)),y+scale*s.r*sin(a),0];
    const loc=s.inArc?arc(s.th):[x,y-(y-29)*(G.yE-s.ip.y)/(G.yE-G.srcTop-G.srcH),0];
    const left=x-21,mid=(x1+left)/2,H=y1-y;
    box([mid,y+H*.5,-25],w,H,22,"slate");
    box([mid,y+H*.5,16],w,H,3,"glass");
    // Rear pole, return yoke and a cutaway front face. B points into the back.
    for(const side of [left-7,x1+7]){
      box([side,y+H*.5,0],10,H+8,78,"steel");
      k.coil([side,y+18,0],[side,y1-18,0],11,4+B*13,2.3,"copper");
    }
    for(const u of [.19,.53,.86])for(const v of [.24,.66]){
      const X=left+w*u,Y=y+H*v;
      k.arrow([X,Y,12+19*B],[X,Y,-10],1.55,"violet");
    }
    box([mid,y1+2,0],w+7,6,51,"steel");
    for(const u of [left,x1]){
      box([u,y+H*.5,0],6,H,48,"dark");
      rod([u,y1,0],[u,222,0],8,"slate");
    }
    box([x,19,0],28,17,30,"dark");
    k.hoop([x,30,0],11,2.9,"brass",Y);
    for(const sign of [-1,1])box([x+19*sign,57,0],6,42,30,sign<0?"blue":"red");
    k.arrow([x+15,56,9],[x-15,56,9],1.7,"sun");
    const film=[(x+6+x1)*.5,y-5,0];
    box(film,x1-x-6,7,36,"ceramic");box([x-14,y-5,0],16,7,36,"steel");
    for(let d=5;x+d*scale*G.U<x1;d+=5)box([x+d*scale*G.U,y-5,19],1,d%10?4:8,2,"slate");
    for(const {r} of s.marks){
      const u=x+2*r*scale*G.U;
      if(u<x1-2)box([u,y-5,19],2.5,9,3,"violet");
    }
    // Distinguish the possible path from the segment actually travelled.
    for(let i=0;i<12;i++)k.path(steps(3,u=>arc(s.thEnd*(i+.62*u)/12)),1.4,"sun");
    k.path([[x,29,0],...s.inArc?steps(33,u=>arc(s.th*u)):[loc]],2.1,"ray");
    ball(loc,4.8,["land","hit"].includes(s.phase)?"sun":"glow");
    if(s.phase==="arc")k.arrow(loc,blend(loc,[x+scale*s.r,y,0],min(.8,20/(scale*s.r))),1.8,"sun");
    for(const [u,value,dest] of [[208,(E-10)/70,[x+19,44,-5]],[338,(B-.1)/.5,[x1-12,y,-17]]]){
      box([u,53,-32],77,61,38,"dark");dial(k,u,52,-10,18,4*value-2);
      rod([u,80,-33],[u,221,-33],8,"steel");
      cable(k,[u-33,70,-16],dest,"red",-27,-15);
    }
    mark("速度選別器",[x+19,55,17]);
    mark("写真乾板",film);mark("磁場による偏向室",[mid,y1-14,15]);
  });

  solid("lesson:rail-rods",(k,{p:[B,R],s})=>{
    const {box,rod,mark}=k;
    k.view(16,39,[240,150,0],457);base(k,238,215,448,196);
    const shift=max(0,s.x2-3.65),x=m=>42+95*(m-shift),a=x(s.x1+s.CONTACT*.5)-8,b=x(s.x2-s.CONTACT*.5)+8;
    box([239,183,0],426,58,114,"dark");
    box([239,154,0],426,8,114,"slate");
    for(const z of [-47,47])rod([31,144,z],[447,144,z],5.9,"chrome");
    for(let j=0;j<5;j++)for(const z of [-21,21]){
      const u=70+j*83;
      k.arrow([u,128-21*B,z],[u,145,z],1.7,"violet");
    }
    for(let j=Math.ceil(shift*4),stop=j+19;j<stop&&x(j/4)<443;j++)box([x(j/4),202,68],1.4,1.7,j%4?9:18,"steel");
    for(const [u,dir,v,c] of [[a,-1,s.v1,"mint"],[b,1,s.v2,"brass"]]){
      rod([u,131,-61],[u,131,61],8,"copper");
      for(const sign of [-1,1])rod([u,131,sign*54],[u,131,sign*61],8.5,c);
      if(v>.01)k.arrow([u,81,dir*46],[u+v*13,81,dir*46],2.8,c);
      if(abs(s.F)>.1)k.arrow([u,64,0],[u+dir*Math.sign(s.F)*min(39,4+abs(s.F)*22),64,0],2.9,"red");
      if(abs(s.I)>.02)k.arrow([u,119,0],[u,119,dir*Math.sign(s.I)*35],2.3,"sun");
    }
    if(abs(s.I)>.02)for(const dir of [1,-1]){
      const delta=dir*Math.sign(s.I)*min(16,(b-a)*.37);
      k.arrow([(a+b)/2+delta,126,dir*47],[(a+b)/2-delta,126,dir*47],2,"sun");
    }
    dial(k,405,178,58,19,4*(R-.5)/5.5-2);
    mark("前方の導体棒",[b,131,33]);mark("後方の導体棒",[a,131,-33]);
    mark("平行レール",[281,144,47]);
  });

  solid("lesson:photoelectric",(k,{p:[f,I],s,t})=>{
    const {box,rod,hoop,ball,mark}=k;
    k.view(16,11,[236,121,0],458);base(k,238,216,434,148);
    const x=143,y=122,end=337,lamp=[211,40,0],c=s.nm>780?"hot":light(s.nm);
    const target=[x,y,0],back=[266,8,0],tip=[206,47,0];
    rod([110,y,0],[366,y,0],58,"glass");
    for(const u of [109,365]){
      hoop([u,y,0],58,4.5,"slate",X);rod([u,y+57,0],[u,215,0],8,"steel");
    }
    rod([x-8,y,0],target,45,s.Wf<2.6?"steel":s.Wf<3.5?"ceramic":"slate");
    rod([end,y,0],[end+8,y,0],46,"dark");
    rod([x-6,y,0],[86,y,0],6,"copper");rod([end+6,y,0],[383,y,0],6,"copper");
    // The light hits the emitting surface. Changing intensity changes packet
    // density only; the lesson determines each electron's individual velocity.
    rod([285,216,-59],[285,29,-59],5,"steel");rod([285,29,-59],[248,24,0],5,"chrome");
    rod(back,tip,15,"slate",21);rod(tip,[202,50,0],17,I?c:"glass");
    const photons=round(I/10);
    for(let j=0;j<photons;j++){
      const destination=[x+1,y+32*sin(j*2.4),16*cos(j*2.4)];
      const center=blend(tip,destination,(t*1.56+j*.618)%1);
      ball(center,3.1,c);
      if(j%3===0)rod(tip,destination,.9,c);
    }
    for(const e of s.electrons.slice(-48)){
      const u=clamp((e.x-s.cath)/(s.anode-s.cath));
      ball([x+4+u*(end-x-7),y+clamp((e.y-s.cy)*.71,-42,42),6+e.vy*.8],3.3,"blue");
    }
    const [a,b]=meterBox(k,410,168,45,79,2*s.saturation-1);
    cable(k,a,[383,y,0],"red",8,6);cable(k,b,[86,y,0],"rubber",36,-70);
    dial(k,65,170,36,16,4*(f-3)/9-2);box([65,178,18],55,74,34,"slate");
    mark("周波数可変光源",lamp);mark("金属光電陰極",[x,y,38]);mark("集電極",[end,y,39]);
  });

  solid("lesson:halflife",(k,{p:[T],r:[count],s})=>{
    const {rod,box,mark}=k;
    k.view(14,29,[233,124,0],459);base(k,235,216,446,158,0,"wood");
    // Each column corresponds to one row of the 12 × 12 shaker tray.
    // The gold and grey stacks together always contain twelve tokens.
    const stack=(x,z,n,c)=>{
      if(!n)return;
      const profile=[[0,0]];
      for(let j=0;j<n;j++)profile.push([8.5,j*7.6],[11,j*7.6+.8],[11,j*7.6+6.9],[8.5,(j+1)*7.6]);
      profile.push([0,n*7.6]);k.lathe([x,205,z],profile,c);
    };
    box([182,211,0],315,10,126,"mint");
    for(const z of [-65,0,65])box([182,207,z],317,16,6,"wood");
    for(let i=0;i<12;i++){
      const n=s.nuclei.slice(i*12,i*12+12).reduce((a,b)=>a+b,0);
      stack(44+25*i,-30,n,"brass");stack(44+25*i,30,12-n,"steel");
    }
    const x=397,y=96;
    box([x,151,-17],92,128,50,"dark");meter(k,x,161,11,79,2*count/144-1);
    cap(k,x,y,8,52,25,"steel");cap(k,x,y,22,47,4,"ceramic");
    for(let j=0;j<10;j++){
      const a=tau*j/10-PI/2;
      rod(along(x,y,25,j%2?39:34,a),along(x,y,25,44,a),1.6,"dark");
    }
    rod([x,y,26],along(x,y,26,38,tau*s.t/(5*T)-PI/2),2,"red");
    cap(k,x,y,27,4,5,"brass");dial(k,x,41,11,12,4*(T-1)/5-2);
    mark("未崩壊のコイン置き場",[113,197,-35]);mark("崩壊したコイン置き場",[207,197,35]);
    mark("半減期タイマー",[x,y,29]);
  });

  solid("lesson:millikan",(k,{p:[V],r:[weight,,,ratio],s})=>{
    const {rod,box,ball,hoop,mark}=k;
    k.view(11,9,[239,122,0],456);base(k,240,218,438,164);
    const x=237,upper=48,lower=177,mid=(upper+lower)/2;
    const y=upper+(lower-upper)*(s.dropY-s.topY)/(s.botY-s.topY);
    const [p,n]=supply(k,80,177,-3,87,V/600);
    for(const v of [upper,lower]){
      rod([x,v-5,0],[x,v+5,0],72,"brass");hoop([x,v,0],72,2.4,"chrome",Y);
    }
    rod([x,182,0],[x,217,0],36,"slate",54);
    rod([x,53,0],[x,172,0],65,"glass");
    for(const q of [-1,1]){
      rod([x+q*54,51,-36],[x+q*54,174,-36],5,"ceramic");
      if(V>0)k.arrow([x+q*46,60,32],[x+q*46,165,32],1+V/750,"haze");
    }
    rod([x,21,0],[x,42,0],9,"slate",3);
    ball([x+18,18,0],16,"rubber",10,10);rod([x,21,0],[x+15,18,0],4,"rubber");
    cable(k,p,[x-70,upper,0],"red",-34,-44);cable(k,n,[x-70,lower,0],"rubber",9);
    rod([84,mid,-9],[145,mid,-9],21,"dark",15);rod([145,mid,-9],[152,mid,-9],15,"sun");
    rod([111,130,-10],[111,165,-10],5,"steel");
    rod([321,mid,0],[405,mid,0],14,"chrome",18);
    for(const u of [315,332,405,415])hoop([u,mid,0],18,4.4,"dark",X);
    rod([409,mid,0],[419,mid,0],16,"haze");rod([368,128,0],[368,217,0],6,"slate");
    dial(k,368,151,10,14,-.7);
    for(let j=0;j<=8;j++)box([x+50,63+j*12,42],j%2?6:11,1.3,1.2,"slate");
    for(const sign of [-1,1])rod([152,mid+sign*4,-9],[279,mid+sign*18,-9],.8,"sun");
    const drop=[x,y,4];
    ball(drop,6.2*Math.cbrt(weight),"sun");ball(drop,3.6,"brass");
    // Both arrows share one scale, even near a plate. Keep the hidden charge hidden.
    const unit=min(26,(y-39)/max(.001,ratio),190-y);
    k.arrow([x+18,y,66],[x+18,y+unit,66],2.3,"hot");
    if(V)k.arrow([x-18,y,66],[x-18,y-unit*ratio,66],2.3,"ray");
    if(s.bal)hoop(drop,13,1.8,"glow");
    for(const [i,v] of s.log.slice(-15).entries())ball([152+v*22,209,68-i%3*6],2.8,"mint");
    mark("帯電した油滴",drop);mark("側方照明",[140,mid,-7]);mark("読取顕微鏡",[376,mid,20]);
  });

  solid("lesson:rutherford",(k,{p:[Z],s})=>{
    const {box,rod,ball,mark}=k;
    k.view(12,10,[241,122,0],461);base(k,237,218,428,122);
    const h=114,x=250,scale=min(342/s.W,181/s.H);
    const pt=(u,v,z=0)=>[x+(u-s.N.x)*scale,h+(v-s.N.y)*scale,z],y=h-s.b*scale;
    const start=pt(0,h)[0],right=pt(s.W,h)[0],top=h-scale*s.H/2,bottom=h+scale*s.H/2;
    box([(right+start)/2,h,-36],right-start+12,bottom-top+11,10,"dark");
    for(const dir of [-1,1]){
      const level=dir===1?bottom:top;
      box([(right+start)/2,level,-5],right-start+9,6,57,"steel");
      box([dir===1?right:start,h,-5],6,bottom-top,57,dir===1?"haze":"glass");
      rod([dir===1?right:start,bottom,0],[dir===1?right:start,217,0],6,"slate");
    }
    rod([start-22,y,0],[start+3,y,0],15,"dark",5);
    rod([start,y,0],[x-30,y,0],.85,"ray");
    const trail=({tr,hl},color)=>{
      const points=[];
      for(let i=0;i<tr.length;i+=2)if(i%8===0||i===tr.length-2||abs(tr[i]-s.N.x)<27)points.push(pt(tr[i],tr[i+1]));
      k.path(points,hl?1.7:.9,hl?"ray":color);
    };
    for(const g of s.ghosts.slice(-6))trail(g,"brass");
    for(const p of s.alphas.filter(a=>!a.hl).slice(-10)){
      trail(p,"sun");ball(pt(p.x,p.y),2.5,"sun");
    }
    if(s.hi){trail(s.hi,"ray");ball(pt(s.hi.x,s.hi.y),4.1,"glow");}
    for(const p of s.flashes.slice(-8))ball(pt(p.x,p.y),5.4,"sun");
    ball([x,h,0],max(3,s.nr*scale),"red");ball([x,h,0],48,"glass");
    const col=Z===79?"brass":"steel";
    for(const z of [-23,23])box([x,h,z],3,127,4,col);
    mark("コリメーターの孔",[start,y,4]);
    mark("標的の原子核",[x,h,0]);
    mark("閃光検出スクリーン",[right,h,10]);
  });

  solid("lesson:pendulum-measure-g",(k,{p:[L,N],r:[measured],s})=>{
    const {box,rod,ball,mark}=k;
    k.view(-11,9,[234,125,0],387);base(k,236,217,334,121,0,"wood");
    const pivot=[195,34,13],len=L*99,bob=along(...pivot,len,PI*.5-s.th);
    rod([108,216,-16],[108,14,-16],5.5,"chrome");
    rod([108,23,-16],[213,23,-16],4.3,"steel");
    for(const x of [108,195])box([x,23,-16],18,18,23,"slate");
    rod([195,23,-16],pivot,4,"steel");cap(k,...pivot,5.6,11,"brass");
    rod(pivot,bob,1.25,"dark");ball(bob,11,"brass");
    k.path(steps(24,t=>along(...pivot,len,PI*.5+rad(16*t-8))),.85,"mint");
    box([147,121,8],18,181,7,"ceramic");
    for(let i=0;i<=16;i++)box([150,34+9.9*i,12],i%2?6:12,1.2,1.5,"dark");
    box([148,34+len,16],24,3,6,"red");
    for(const [l] of s.records.slice(-14))ball([137,34+99*l,16],2.3,"mint");
    // Stopwatch tracks elapsed time. A second hand marks n measured periods.
    const x=318,y=112;
    box([x,171,-14],91,89,45,"slate");
    cap(k,x,y,0,57,28,"dark");cap(k,x,y,15,50,5,"ceramic");
    rod([x,58,0],[x,44,0],8,"red");rod([x+38,74,0],[x+48,64,0],7,"steel");
    for(let i=0;i<12;i++){
      const a=tau*i/12;
      rod(along(x,y,19,39,a),along(x,y,19,46,a),1.7,"dark");
    }
    rod([x,y,19],along(x,y,19,39,tau*N*measured/60-PI/2),2.2,"brass");
    rod([x,y,22],along(x,y,22,42,tau*s.t/60-PI/2),1.8,"red");
    cap(k,x,y,23,4.2,8,"steel");
    const fraction=min(1,floor(s.swings)/N);
    box([318,188,10],76,12,3,"rubber");
    if(fraction)box([280+38*fraction,188,13],76*fraction,9,2,"mint");
    mark("振り子の長さを測る目盛り",[149,34+len,15]);
    mark("おもりの中心",bob);
    mark("積算ストップウォッチ",[x,y,25]);
  });

  solid("lesson:spring-measure-k",(k,{p:[mass],r:[period],s})=>{
    const {box,rod,hoop,mark}=k;
    k.view(16,11,[232,124,0],358);base(k,234,217,318,109);
    const y=38,scale=.632,natural=y+s.natural*scale,balance=natural+s.stretch*scale;
    const bob=balance+s.dy*scale;
    for(const x of [156,326]){
      const moving=x>200,h=moving?bob:balance,r=13+9*mass;
      rod([x-55,216,-18],[x-55,12,-18],4.6,"chrome");
      rod([x-64,24,-18],[x+5,24,0],4,"steel");
      box([x-55,24,-16],16,16,16,"brass");
      rod([x,23,0],[x,y,0],2.8,"slate");
      k.coil([x,y,0],[x,h,0],10.4,11,1.8,"steel");
      hoop([x,h+3,0],4,1.7,"brass");rod([x,h+6,0],[x,h+10,0],3.3,"brass");
      rod([x,h+9,0],[x,h+20+9*mass,0],r,"slate");
      hoop([x,h+14,0],r,1.4,"brass",Y);
      const baseline=moving?balance:natural;
      box([x-13,baseline,-18],85,3,6,"mint");
      if(!moving){
        box([x+35,141,-7],17,138,7,"ceramic");
        for(let j=0;j<=9;j++)box([x+33,natural+j*.05*260*scale,-2],j%2?6:12,1,2,"dark");
        k.arrow([x+29,natural,3],[x+29,balance,3],1.8,"red");
      }
    }
    // The measured-period pointer includes the timer error when enabled.
    const p=[265,166,14];
    cap(k,...p,28,12,"dark");cap(k,265,166,21,23,3,"ceramic");
    rod([265,166,24],along(265,166,24,20,tau*s.t/period-PI/2),1.6,"red");
    mark("自然長の基準",[144,natural,-17]);mark("静止したおもり",[156,balance+16,13]);
    mark("振動するおもり",[326,bob+16,13]);
  });

  solid("lesson:incline-friction-coefficient",(k,{p:[,mass],s})=>{
    const {rod,box,mark}=k;
    k.view(-15,17,[232,135,0],390);base(k,233,221,363,131);
    const a=s.rad,pivot=[84,192,0],len=234,tip=along(...pivot,len,-a);
    const pt=(u,h,z)=>[84+u*cos(a)-h*sin(a),192-u*sin(a)-h*cos(a),z];
    const mat={wood:"wood",rubber:"rubber",steel:"steel",teflon:"ceramic"}[s.key];
    box(pt(len/2,-7,0),len,14,78,s.key==="wood"||s.key==="rubber"?"wood":"steel",-a);
    box([84,205,0],26,28,99,"steel");
    cap(k,84,193,0,9,109,"brass");
    box([tip[0],213,-15],45,14,75,"dark");
    if(tip[1]<183)rod([tip[0],206,-12],[tip[0],tip[1]+12,-12],6,"chrome");
    cap(k,...tip,7,95,"steel");cap(k,tip[0],tip[1],51,10,12,"mint");
    rod([228,216,-24],[344,216,-24],4,"steel");
    const b=len*(1-s.along),height=22+mass*9;
    box(pt(b,height/2,0),42,height,46,mat,-a);
    box(pt(b,2,0),42,4,47,mat,-a);
    rod(pt(b,height,0),pt(b,height+5*mass,0),13,"brass");
    // The scale is fixed to the base; the index rotates with the plank.
    const at=(angle,r,z=53)=>along(84,192,z,r,-angle);
    k.path(steps(21,u=>at(u*PI/4,87)),3.7,"ceramic");
    for(let i=0;i<=9;i++)rod(at(rad(i*5),i%2?85:81),at(rad(i*5),91),.9,"dark");
    rod(at(a,10,57),at(a,91,57),1.9,"red",.8);
    mark("角度指針",at(a,72,57));
    mark("摩擦試験片",pt(b,height/2,24));mark("持ち上げる端",tip);
  });

  solid("lesson:wire-resistivity",(k,{p:[,L,d],r:[,R],s})=>{
    const {box,rod,ball,mark}=k;
    k.view(-13,19,[238,143,0],456);base(k,238,217,447,172,0,"wood");
    const x=54,end=54+134*L,y=115,z=-20,r=4.9*d;
    const mat={copper:"copper",aluminum:"chrome",iron:"steel",nichrome:"slate"}[s.key];
    rod([x,y,z],[end,y,z],r,mat);
    box([188,149,-30],281,20,9,"ceramic");
    for(let j=0;j<=20;j++)box([x+13.4*j,144,-24],1.2,j%5?7:14,2,"dark");
    for(const u of [x,end]){
      rod([u,215,-23],[u,117,-23],7,"slate");
      box([u,210,-23],23,10,44,"dark");
      const dir=u===x?-1:1;
      for(const side of [-1,1])k.beam([u,y+(r+1)*side,z],[u+13*dir,y+19*side,z],5,15,"brass");
      cap(k,u+7*dir,y,z,5,19,"steel");
    }
    const [a,b]=meterBox(k,394,149,18,109,2*Math.log1p(R)/Math.log(72)-1);
    cable(k,a,[end+10,y+15,z],"red",-43,25);cable(k,b,[x-10,y+15,z],"rubber",39,-17);
    for(let v=s.sWire%19;v<end-x;v+=19)ball([end-v,y-r-3,z],2.7,"sun");
    // A separate offcut passes between the enlarged micrometer jaws.
    const mid=148+r,offset=148+2*r;
    k.path([[120,166,50],[120,188,50],[134,202,50],[176,202,50],[189,189,50],[189,166,50]],7,"dark");
    rod([115,166,50],[148,166,50],5.3,"chrome");rod([offset,166,50],[226,166,50],5.3,"chrome");
    rod([mid,166,28],[mid,166,77],r,mat);
    rod([195,166,50],[225,166,50],9,"ceramic");rod([206+d*16,166,50],[251+d*16,166,50],14,"steel");
    for(let j=0;j<4;j++)k.hoop([222+d*16+j*7,166,50],14,1.4,"chrome",X);
    box([155,212,50],69,8,37,"slate");
    mark("可動ワニ口クリップ",[end+8,y,z]);
    mark("外径マイクロメーター",[mid,166,55]);
    mark("測定する金属線",[(x+end)/2,y,z]);
  });

  solid("lesson:resistance-vs-temperature",(k,{p:[T],r:[metal,ntc],t,s})=>{
    const {box,rod,ball,hoop,mark}=k;
    k.view(15,17,[232,129,0],460);base(k,237,218,439,178);
    const x=128,f=T/100;
    box([x,199,0],168,35,157,"dark");dial(k,x,198,80,12,4*f-2);
    rod([x,176,0],[x,182,0],74,"steel");
    hoop([x,176,0],67,3.4,T>60?"hot":"slate",Y);
    k.lathe([x,175,0],[[0,0],[63,0],[66,4],[66,129],[69,135],[66,135],[63,129],[63,4],[0,4]],"glass");
    rod([x,81,0],[x,171,0],62,"water");
    for(let i=0;i<round(10*f);i++){
      const a=i*2.38,y=163-(i*27+t*22)%76;
      ball([x+48*cos(a),y,48*sin(a)],2+i%3,"glass");
    }
    thermometer(k,89,24,19,126,f);
    for(const [u] of s.records)ball([79,150-u*1.26,20],2.4,"mint");
    const pt=[126,109,11],bead=[168,143,9];
    rod([126,57,11],pt,6.1,"chrome");ball(pt,6.1,"steel");ball(bead,9.3,"rubber");
    box([332,209,-15],226,14,58,"slate");
    for(const [at,u,resistance,c] of [[pt,278,metal,"red"],[bead,390,ntc,"blue"]]){
      const pins=meterBox(k,u,143,4,103,2*resistance/300-1,c);
      for(const i of [0,1]){
        const a=[at[0]+(i?.5:-.5)*9,54,at[2]];
        rod(a,at,1.35,"steel");
        cable(k,pins[i],a,i?"rubber":c,-109,-47-i*14,1.8);
      }
    }
    mark("白金測温抵抗体",pt);mark("NTCサーミスタのビーズ",bead);
    mark("水浴用ヒーター",[x,176,66]);
  });

  solid("lesson:newton-cooling",(k,{p:[T0,env,r],s})=>{
    const {box,rod,ball,hoop,mark}=k;
    k.view(-14,15,[237,133,0],441);base(k,238,216,420,165,0,"wood");
    const x=135,ins=4+18*(.05-r)/.046;
    rod([x,211,0],[x,216,0],81,"rubber");
    k.lathe([x,210,0],[[0,0],[63,0],[63,143],[60,143],[60,6],[0,6]],"glass");
    rod([x,95,0],[x,204,0],59,"water");hoop([x,67,0],62,2.3,"glass",Y);
    // The open sector keeps the insulating sleeve thickness visible.
    for(let j=0;j<12;j++){
      const a=tau*j/16+PI*.875;
      const u=x+(63+ins/2)*cos(a),z=(63+ins/2)*sin(a);
      box([u,153,z],ins,112,27,"ceramic",0,-a);
    }
    for(const y of [109,193])hoop([x,y,0],63+ins,2.1,"brass",Y);
    thermometer(k,x-17,28,8,147,s.T/100);
    for(let j=0;j<s.steam;j++){
      const h=(s.t*30+24*j)%60;
      ball([x+34*cos(j*2.4)+5*sin(h/9),88-h,27*sin(j*2.4)],4.8,"glass",7,4.8);
    }
    box([254,131,-26],32,165,21,"ceramic");
    thermometer(k,251,56,-10,143,env/100,"blue");
    const u=359;
    box([u,145,-23],128,139,53,"slate");box([u,128,5],111,73,4,"rubber");
    dial(k,u-29,185,5,16,(T0-40)*4/55-2);
    dial(k,u+29,185,5,16,(r-.004)*4/.046-2);
    const at=(t,v)=>[309+100*t/300,160-.62*v,9];
    rod(at(0,env),at(300,env),1,"ray");
    if(s.curve.length>1)k.path(s.curve.filter((_,j)=>j%10===0||j===s.curve.length-1).map(([t,v])=>at(t,v)),1.5,"sun");
    ball(at(s.t,s.T),2.5,"red");
    mark("断熱カバーの断面",[x+58,151,39]);mark("室温計",[251,156,-7]);
    mark("冷却曲線の記録計",[u,121,9]);
  });

  solid("lesson:lens-focal-measurement",(k,{s,t})=>{
    const {box,rod,ball,hoop,mark}=k;
    k.view(-25,13,[239,134,2],467);base(k,238,218,443,133);
    const {u,v,sharp,kS}=s,d=v*kS,scale=369/(u+d),left=49,x=left+u*scale,end=left+369,y=111;
    const h=min(34,61*u/d),screenH=d/u*h;
    for(const z of [-17,17])rod([33,194,z],[440,194,z],5.4,"steel");
    for(const px of [left,x,end]){
      box([px,198,0],29,28,63,"dark");rod([px,187,0],[px,148,0],5.9,"steel");
      cap(k,px,193,36,7,11,"brass");
    }
    for(let j=-floor(u*10);j<=floor(d*10);j++)box([x+j*.1*scale,215,48],1.5,3,j%5?8:16,"chalk");
    rod([left,y-h*.45,0],[left,159,0],10,"ceramic");
    rod([left,y-h*.45,0],[left,y-h*.74,0],1.4,"rubber");
    ball([left,y-h*.73,0],h*.17,"hot",h*.27,h*.16);
    ball([x,y,0],11,"haze",52,52);hoop([x,y,0],52,3.9,"slate",X);
    box([end+5,y,0],9,142,102,"dark");box([end,y,0],3,134,96,"ceramic");
    const tip=[left,y-h,0],principal=[end-2,y+screenH,0];
    const hits=[-h,0],near=h*.15/(u-.15);
    if(near<50)hits.push(near);
    for(const dy of hits){
      const lens=[x,y+dy,0],image=[end-2,y+screenH+dy*(1-kS),0];
      const stop=image[1]>y+68?blend(lens,image,(68-dy)/(image[1]-lens[1])):image;
      const q=(t*.64%1),leg=(x-left)/(end-left);
      k.path([tip,lens,stop],1.3,dy?"sun":"hot");
      ball(q<leg?blend(tip,lens,q/leg):blend(lens,stop,(q-leg)/(1-leg)),2.4,"hot");
    }
    const blur=1-sharp;
    ball([end-3,y+screenH*.72,0],2.5,sharp>.65?"hot":"sun",max(3,.28*screenH+10*blur),max(2,.16*screenH+26*blur));
    ball(principal,1.8,sharp>.8?"red":"hot");
    mark("光源の先端",tip);mark("凸レンズの光学中心",[x,y,0]);
    mark("ピント合わせ用のスクリーン",[end,y-58,17]);
  });

  solid("lesson:resonance-tube-sound-speed",(k,{p:[f,L],s})=>{
    const {rod,box,ball,hoop,mark}=k;
    k.view(13,10,[235,121,0],354);base(k,233,220,338,115,0,"wood");
    const x=171,y=59,h=155*L/.62,water=y+h;
    k.stand(103,35,-17,219);
    for(const v of [76,191]){
      rod([103,v,-17],[150,v,-17],4,"steel");hoop([x,v,0],28,3.3,"slate",Y);
    }
    k.lathe([x,215,0],[[0,0],[27,0],[27,156],[24,156],[24,4],[0,4]],"glass");
    hoop([x,y,0],26,2.6,"steel",Y);
    rod([x,water,0],[x,213,0],23.4,"water");hoop([x,water,0],23,1.9,"ray",Y);
    box([216,139,0],21,160,7,"ceramic");
    for(let i=0;i<=12;i++)box([213,y+12.5*i,4],i%2?8:14,1,1.4,"dark");
    // Displacement from the water node to the open antinode, as in the lesson.
    const wave=u=>[x+s.amp*.7*cos(PI*.5*u),y+h*u,4];
    k.path(steps(20,wave),1.9,"glow");
    for(let j=0;j<5;j++)ball(wave(j/4),2.4,"mint");
    const forkY=45,prong=19+13*sqrt(256/f);
    rod([x-14,forkY,0],[x+14,forkY,0],3.5,"chrome");
    for(const dir of [-1,1])rod([x+14*dir,forkY,0],[x+(14+s.wob)*dir,forkY-prong,0],3.6,"chrome");
    rod([x,forkY,-2],[x,forkY,-39],3.8,"steel");rod([x,forkY,-31],[103,35,-17],4.1,"slate");
    box([320,158,-16],112,119,57,"slate");meter(k,320,125,18,101,s.loud*2-1,s.loud>.85?"mint":"red");
    const mic=[236,58,-3];rod(mic,[284,58,-3],9,"rubber",6);ball(mic,11,"steel");
    rod([276,58,-3],[276,100,-3],4,"steel");dial(k,325,188,17,16,4*(f-256)/768-2);
    mark("音叉の腕",[x-14,forkY-prong,1]);mark("気柱の下端",[x,water,17]);
    mark("音量測定用マイク",mic);
  });
})(window.ProbeLab.spatial);
