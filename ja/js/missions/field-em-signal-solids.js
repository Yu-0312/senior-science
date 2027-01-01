/* Linked spatial field instruments. Board units run right, down and toward the viewer. */
(function(kit){
  "use strict";
  const {solid}=kit.spatial,{PI,sin,cos,sqrt,hypot,abs,min,max,exp,atan,log}=Math,TAU=2*PI;
  const rad=n=>n*PI/180,clip=(n,a=0,b=1)=>max(a,min(n,b));
  const steps=(n,fn)=>Array.from({length:n+1},(_,j)=>fn(j/n,j));
  const lerp=(a,b,t)=>a.map((u,i)=>u+t*(b[i]-u));
  const axis=(k,name,index,n,point,at)=>k.slide(name,at,"a"+index,steps(n-1,(_,j)=>[...point(j),j,0]));
  const along=(x,y,r,a,z=0)=>[x+r*cos(a),y-r*sin(a),z];
  const cap=(k,x,y,z,r,d,c)=>k.rod([x,y,z-d/2],[x,y,z+d/2],r,c);
  const post=(k,x,z,top,bottom=206,r=3)=>{
    k.rod([x,bottom,z],[x,bottom-4,z],3.1*r,"dark",2.2*r);
    k.rod([x,bottom-4,z],[x,top,z],r,"chrome");
    k.rod([x,top+4,z],[x,top-3,z],r+2,"brass");
  };
  const cable=(k,a,b,c,bend=18,out=12,r=1.7)=>k.path(steps(18,t=>{
    const [x,y,z]=lerp(a,b,t),s=4*t*(1-t);
    return [x,y+bend*s,z+out*s];
  }),r,c);
  function thumb(k,x,y,z,angle,color="hot",radius=15){
    cap(k,x,y,z+1,radius+3,4,"rubber");
    cap(k,x,y,z+7,radius,11,"slate");
    cap(k,x,y,z+13,radius-2,2,"dark");
    const p=along(x,y,radius-3,angle,z+15);
    k.rod([x,y,z+15],p,1.7,color);
    return p;
  }
  function socket(k,x,y,z,c="brass"){
    cap(k,x,y,z+2,6,5,"rubber");
    cap(k,x,y,z+6,4.5,6,c);
    cap(k,x,y,z+9,2,1,"dark");
  }

  solid("field-coulomb",(k,{v,q,sent,t})=>{
    const [x,y,Q]=q,probe=v===2?5:-5,X=199+25*x,Z=-25*y,c=Q>0?"red":"blue";
    k.view(14,38,[238,130,1],485);
    k.box([240,169,0],430,21,225,"dark");
    k.box([240,157,0],425,5,219,"slate");
    for(let j=-3;j<=3;j++){
      k.box([199+25*j,154,0],1.4,2,150,j?"steel":"chalk");
      k.box([199,154,-25*j],150,2,1.4,j?"steel":"chalk");
    }
    const control=[j=>[124+25*j,148,97],j=>[297,148,75-25*j]];
    for(let i=0;i<2;i++){
      const p=control[i],at=p(q[i]+3);
      k.rod(p(0),p(6),3,"chrome");
      k.box(at,i?21:10,11,i?10:21,"hot");
      k.rod(at,[X,148,Z],1.6,"brass");
      axis(k,i?"縦座標":"横座標",i,7,p,at);
    }
    const centre=[X,92,Z];
    k.rod([X,153,Z],[X,145,Z],12,"dark",8);
    k.rod([X,145,Z],centre,3,"ceramic");
    k.ball(centre,14,c);
    k.box([X,92,Z+14],15,3,2,"chalk");
    if(Q>0)k.box([X,92,Z+14],3,15,2,"chalk");
    for(const u of [-5,5]){
      const p=[199+25*u,92,0],s=clip(2*t-(u===probe?0:1));
      post(k,p[0],0,100,155,3);
      k.ball(p,8,"mint");
      const point=lerp(centre,p,clip(s*2.5));
      if(!sent||s>0)k.rod(centre,sent?point:p,1,"steel");
      if(sent&&s>0&&s<.4)k.ball(point,3.8,"sun");
      if(!sent||s<.4)continue;
      // Unit-scale direction diagram, as on the calibrated 2D view.
      const scale=35*Math.sign(Q)/hypot(u-x,y),dx=(u-x)*scale,dz=y*scale;
      const a=[p[0],77,0],b=[p[0]+dx,77,0],end=[p[0]+dx,77,dz];
      k.rod(a,lerp(a,b,clip((s-.4)/.2)),1.8,"ray");
      if(s>.6)k.rod(b,lerp(b,end,clip((s-.6)/.2)),1.8,"glow");
      if(s>=.8)k.arrow(a,end,2.6,"sun");
    }
    const stop=j=>[412,130-j*30,40],charge=[-4,-1,1,4].indexOf(Q);
    k.box([407,91,7],63,128,57,"dark");
    k.box([411,85,36],11,112,4,"slate");
    for(let i=0;i<4;i++)cap(k,389,130-i*30,36,i===0||i===3?7:4,4,i<2?"blue":"red");
    k.box(stop(charge),19,14,13,c);
    axis(k,"電荷選択",2,4,stop,stop(charge));
  });

  solid("field-closed-circuit-emf",(k,{v,q,sent,t})=>{
    const [lo,hi,e,r]=[[0,1,2.8,.8],[.5,1.25,3.4,.6],[-1,1,2.2,.3]][v];
    const [E,R]=q,I=lo+(hi-lo)*t;
    const diff=i=>E-e-i*(R-r);
    k.view(-11,15,[237,119,-3],487);
    k.box([236,118,-29],421,197,78,"slate");
    k.box([236,118,11],415,190,6,"dark");
    for(const x of [55,405])k.box([x,222,-30],46,11,76,"rubber");
    const angle=j=>PI*(1.25-j/8),dial=(n,r,z)=>along(126,83,r,angle(n),z);
    const j=Math.round((E-1.6)*5);
    for(let n=0;n<=12;n++)k.rod(dial(n,n%4?47:44,15),dial(n,51,15),n%4?1:2,"chalk");
    thumb(k,126,83,15,angle(j),"mint",37);
    axis(k,"起電力",0,13,n=>dial(n,34,30),dial(j,34,30));
    // The shorting bar only returns the wire after the contact to the
    // right binding post. Current enters through the left end of the winding.
    const end=60+135*R;
    k.rod([47,179,36],[235,179,36],13,"ceramic");
    k.coil([60,179,36],[end,179,36],13.5,Math.round(20*R),1.75,"brass");
    k.coil([end,179,36],[222,179,36],13.5,24-Math.round(20*R),1.75,"slate");
    k.rod([47,147,35],[235,147,35],3.6,"chrome");
    for(const x of [47,235]){
      k.box([x,169,26],11,55,31,"steel");socket(k,x,179,44,"brass");
    }
    const contact=n=>[73.5+13.5*n,147,41];
    k.box([end,147,36],13,14,23,"hot");
    k.rod([end,147,41],[end,165,36],3.3,"brass");
    axis(k,"抵抗の接点",1,12,contact,contact(Math.round(R*10)-1));
    k.box([342,89,18],171,118,8,"slate");
    k.box([342,89,25],163,110,7,"rubber");
    const needle=(x,r,z)=>along(342,126,r,PI*(.5-x/8),z);
    k.path(steps(42,t=>needle(6*t-3,80,30)),1.3,"steel");
    for(let n=-6;n<=6;n++)k.rod(needle(n/2,n%2?74:68,31),needle(n/2,81,31),n?1.3:2,n?"chalk":"glow");
    for(const x of [267,417])k.box([x,123,30],9,2,3,"chalk");
    k.box([417,123,30.25],2,9,3.5,"chalk");
    if(sent)k.rod(needle(0,0,34),needle(diff(I),77,34),2.1,"sun");
    cap(k,342,126,36,7,8,"brass");
    for(const [a,i] of [lo,hi].entries()){
      const y=166+26*a;
      k.box([342,y,18],151,11,6,"rubber");
      k.box([342,y,22],2,14,2,"chalk");
      const measured=sent&&(!a||t>=1);
      if(!measured)continue;
      const d=diff(i),zero=abs(d)<1e-8,x=342+(zero?0:23*d),c=a?"sun":"glow";
      if(!zero){
        k.box([(342+x)/2,y,21.8],abs(x-342),3.6,1.6,c);
        k.box([342+Math.sign(d)*75,y,22.7],3.5,10,3.4,c);
      }
      if(a)k.prism([[x,y-7],[x+7,y],[x,y+7],[x-7,y]],26,4,c);
      else cap(k,x,y,26,6,4,c);
      if(zero)cap(k,x,y,29,3.1,2,"rubber");
    }
  });

  solid("field-kirchhoff",(k,{v,q,sent,t})=>{
    const feed=[[5,-4,-1],[-2,5,-3],[-1,-5,6]][v],r=[[1,1,1],[1,2,1],[2,1,1]][v];
    const points=[[84,122,-70],[396,122,-70],[240,122,78]];
    k.view(-9,45,[240,141,0],490);
    k.box([240,184,0],440,36,238,"dark");
    k.box([240,164,0],434,6,232,"slate");
    let drop=0;
    points.forEach((A,i)=>{
      const [x,y,z]=A,B=points[(i+1)%3],D=hypot(B[0]-x,B[2]-z);
      const at=(s,h=y)=>[x+s*(B[0]-x)/D,h,z+s*(B[2]-z)/D];
      const mid=(s,h)=>at(D/2+s,h),stop=j=>mid((j-4)*16,86);
      const outer=i===2?[240,122,126]:[i===1?450:30,122,-95];
      const error=feed[i]+q[(i+2)%3]-q[i],tested=sent&&t*3>=i;
      k.rod([x,161,z],A,6,"brass");
      k.rod(A,B,3.8,"copper");
      k.rod(A,outer,2.7,"rubber");
      const inward=feed[i]>0;
      const lead=s=>{const [X,,Z]=lerp(A,outer,s);return [X,116,Z]};
      k.arrow(lead(inward?.97:.26),lead(inward?.26:.97),1.9+.24*abs(feed[i]),"chalk");
      k.ball(A,11,tested?error?"laser":"glow":"steel");
      k.rod(mid(-34),mid(34),10,"ceramic");
      for(let n=0;n<r[i];n++)k.rod(mid(-21+9*n),mid(-16+9*n),10.6,"copper");
      k.rod(mid(24),mid(28),10.5,"brass");
      k.rod(stop(0),stop(8),2.2,"steel");
      for(let j=0;j<9;j++)k.ball(stop(j),j===4?4:2.9,"dark");
      for(const j of [-1,1])k.rod(mid(64*j),mid(64*j,86),1.7,"steel");
      const p=stop(q[i]+4);
      if(q[i])k.arrow(stop(4),p,2.6,"sun");
      k.ball(p,q[i]?5:7,"hot");
      axis(k,["電流 AB","電流 BC","電流 CA"][i],i,9,stop,p);
      if(tested){
        const u=clip(3*t-i);
        k.rod(at(0,109),at(u*D,109),1.9,"ray");
        if(u===1)drop+=r[i]*q[i];
        else k.ball(at(u*D,109),5,"chalk");
      }
    });
    // Signed running sum of IR, credited only on reaching the next junction.
    k.box([240,184,120],232,14,6,"rubber");
    k.box([240+drop*3.4,184,124],6.8*abs(drop),8,5,drop&&t===1?"laser":"ray");
    k.box([240,184,128],2.5,20,3,"chalk");
  });

  solid("field-voltage-divider",(k,{v,q,sent,t})=>{
    const [p,n]=q,load=[5,7,10][v],span=abs(p-n),eq=span*load/(span+load);
    const common=12/(12-span+eq),drop=Math.sign(p-n)*common*eq;
    const connected=!sent||t>=.5,at=j=>46+32*j;
    const ref=common*min(p,n)-min(0,drop);
    k.view(-13,24,[237,128,-26],481);
    k.box([238,203,-29],430,13,221,"dark");
    k.box([238,195,-29],424,5,216,"slate");
    k.box([238,172,0],407,40,55,"rubber");
    k.rod([46,148,0],[430,148,0],2.6,"chrome");
    // Every transverse brass contact is common to both probe rails;
    // the probes can safely occupy opposite sides of the same tap.
    if(sent)k.box([238,169,28],377,9,4,"dark");
    for(let i=0;i<=12;i++){
      const x=at(i);
      k.rod([x,148,-21],[x,148,21],4,i===12?"red":!i?"blue":"brass");
      if(i===12)continue;
      const inShunt=i>=min(p,n)&&i<max(p,n);
      k.rod([x+6,148,0],[x+26,148,0],6,inShunt?"hot":"ceramic");
      if(sent){
        const V=!connected?1:inShunt?abs(drop)/span:common;
        k.box([x+5+3.5*V,169,31],7*V,6,3,"ray");
        k.box([x+12,164,31],1.5,3,3,"chalk");
        if(11-i<12*(2*t-(connected?1:0)))k.box([x+16,185,29],24,3,3,"ray");
      }
    }
    // The two carriage stops show the measured span from the front.
    k.box([238,194,52],393,9,12,"rubber");
    k.rod([at(n),191,59],[at(p),191,59],2.6,"brass");
    for(let i=0;i<2;i++){
      const x=at(q[i]);
      k.box([x,189,60+5*i],7,13,5,i?"blue":"red");
    }
    k.box([94,165,-98],82,54,43,"slate");
    for(let i=0;i<2;i++){
      const x=at(12*i),X=67+56*i,c=i?"red":"blue";
      k.rod([X,138,-98],[X,132,-98],5,c);
      k.path([[X,132,-98],[X,127,-62],[x,148,-62],[x,148,-19]],2.1,c);
    }
    k.box([240,106,-105],169,171,54,"slate");
    k.box([240,74,-77],148,89,6,"dark");
    const scale=j=>along(240,104,61,rad(90-j*5),-72);
    k.path(steps(32,s=>scale(24*s-12)),1.5,"steel");
    for(let j=-12;j<=12;j+=3)k.rod(scale(j),along(240,104,53,rad(90-j*5),-72),1.5,j?"steel":"chalk");
    cap(k,240,104,-68,6,8,"brass");
    if(sent&&connected)k.rod([240,104,-68],scale(drop),2.3,"glow");
    // High-impedance reference channel to ground, 0–12 V.
    k.box([344,106,-105],33,171,54,"slate");
    k.box([344,74,-77],26,89,6,"dark");
    for(let j=0;j<=4;j++)k.box([339,108-j*17,-72],6,1.7,2,"chalk");
    const r=connected?ref:n;
    if(sent&&r>0)k.box([349,108-34*r/12,-72],7,68*r/12,2,"ray");
    for(let i=0;i<2;i++){
      const x=at(q[i]),d=i?1:-1,c=i?"dark":"red",h=i||connected?0:17;
      const stop=j=>[at(j),110,41*d],base=stop(q[i]);
      const plug=[i?288:192,103,-66];
      socket(k,plug[0],plug[1],-74,i?"blue":"red");
      k.rod(stop(0),stop(12),2,"chrome");
      k.box(base,14,16,19,c);
      k.rod([x,110,41*d],[x,132-h,22*d],4,c);
      k.rod([x,132-h,22*d],[x,145-h,17*d],3,"steel",1);
      for(const edge of [46,430])k.rod([edge,110,41*d],[edge,193,41*d],2.1,"steel");
      cable(k,plug,[x,109,41*d],i?"blue":"red",i?-19:11,7,2);
      axis(k,i?"黒プローブ":"赤プローブ",i,13,stop,base);
    }
  });

  solid("field-resistance-vs-temperature",(k,{v,q,sent,t})=>{
    const factor=[[.9,1.1],[2.93,.4],[1,1]],color=["hot","blue","mint"];
    k.view(15,22,[237,122,0],474);
    k.box([236,211,0],433,17,151,"dark");
    k.box([236,201,0],426,5,146,"slate");
    // Two matching strings share the same material choices. The probe
    // bodies dip below the waterline; their bare connections stay above it.
    for(let j=0;j<2;j++){
      const X=127+215*j,c=j?"red":"blue";
      k.box([X,186,0],197,25,121,"slate");
      k.box([X,174,0],186,7,114,c);
      k.box([X,124,0],186,91,114,"glass");
      k.box([X,138,0],181,63,109,"haze");
      for(const z of [-57,57])k.box([X,79,z],190,5,4,c);
      for(const d of [-1,1]){
        const x=X+d*91;
        k.box([x,113,-34],7,122,7,"dark");
        k.rod([x,54,-34],[x,54,0],2.2,"chrome");
        k.ball([x,54,0],5.5,c);
      }
      let start=X-84;
      for(let i=0;i<4;i++){
        const x=X+44*(i-1.5),type=q[i],col=color[type],h=clip(8*t-4*j-i);
        k.rod([x-22,54,0],[x-5,54,0],2.1,"copper");
        k.rod([x+5,54,0],[x+22,54,0],2.1,"copper");
        k.rod([x,65,0],[x,151,0],10,"glass");
        k.rod([x,47,0],[x,69,0],11,col);
        // The metal coil's two contacts terminate at opposite ends. Carry
        // the return wire past the winding in its insulating sleeve.
        if(type===0){
          k.rod([x-5,64,0],[x-6,118,0],1.5,"steel");
          k.path([[x+5,64,0],[x+7,105,-5],[x+7,151,-5],[x-6,151,0],[x-6,149,0]],1.25,"steel");
        }else for(const d of [-1,1])k.rod([x+d*5,64,0],[x+d*5,123,0],1.6,"steel");
        if(!type)k.coil([x,118,0],[x,149,0],6,7,1.7,"brass");
        if(type===1)k.ball([x,132,0],8,"blue",15,8);
        if(type===2)k.rod([x,119,0],[x,146,0],7,"mint");
        if(!j)k.mark(2**i+" kΩ",[x,47,0],"a"+i);
        if(!sent||!h)continue;
        const w=168*2**i*factor[type][j]/(j?16.5:43.95);
        k.rod([x-19,40,0],[x-19+38*h,40,0],2.2,j?"laser":"ray");
        if(h===1)k.box([start+w/2,187,62],w,11,4,col);
        start+=w;
      }
    }
  });

  solid("field-current-field",(k,{v,q,sent,t})=>{
    const [l,r,u,d]=q,side=v===2?-1:1;
    const wires=[[0,0,2],[-1,-1,5],[2,0,3],[-2,0,-4],[2,1,-6],[0,1,1],[-3,1,-2],
      [3,-1,-5],[0,-2,-3],[3,-2,4],[-2,2,7],[1,2,-4],[-3,-1,6],[1,-1,-1]];
    k.view(-6,56,[240,119,0],448);
    k.box([240,180,0],390,13,204,"dark");
    k.box([240,172,0],384,3,200,"slate");
    for(let i=0;i<=7;i++)k.box([65+i*50,170,0],.8,.8,170,"steel");
    for(let i=0;i<=5;i++)k.box([240,170,-85+i*34],350,.8,.8,"steel");
    for(const [a,b,I] of wires){
      const x=240+a*50,z=34*b,c=I>0?"mint":"red",w=2.2+.38*abs(I);
      k.rod([x,171,z],[x,164,z],w+4,"rubber");
      k.rod([x,164,z],[x,56,z],w,c);
      k.rod([x,58,z],[x,53,z],w+1,"chrome");
      if(a>=-l&&a<=r&&b>=-u&&b<=d)k.hoop([x,53,z],w+3.4,1.5,"hot",[0,1,0]);
      const s=I>0?-1:1;
      k.rod([x,85-8*s,z],[x,85+8*s,z],w+4,I>0?"glow":"laser",0);
    }
    const a=215-50*l,b=265+50*r,h=-17-34*u,m=17+34*d;
    // The loop cuts each wire below its cap and above the current arrow.
    // Keep the four sliders in the lanes between wires.
    const y=66,corners=[[b,y,h],[a,y,h],[a,y,m],[b,y,m],[b,y,h]];
    if(side<0)corners.reverse();
    const L=2*(b-a+m-h);
    let s=t*L,probe=corners[0];
    for(let j=0;j<4;j++){
      const p=corners[j],n=corners[j+1],len=hypot(n[0]-p[0],n[2]-p[2]);
      k.rod(p,n,2.9,"brass");k.ball(p,4.2,"copper");
      if(sent&&s>0){
        probe=lerp(p,n,clip(s/len));
        k.rod(p,probe,3.2,"sun");s-=len;
      }
    }
    if(sent)k.ball(probe,7,"glow");
    const pos=(i,n)=>i<2?[i?265+n*50:215-n*50,y-4,(m+h)/2]:
      [(a+b)/2,y-4,i===2?-17-34*n:17+34*n];
    ["左の境界","右の境界","枠の奥辺","枠の手前"].forEach((label,i)=>{
      const c=pos(i,q[i]);
      k.box(c,i<2?11:21,8,i<2?19:11,"dark");
      k.box([c[0],y-10,c[2]],i<2?9:18,5,i<2?17:9,"hot");
      axis(k,label,i,i<2?4:3,n=>pos(i,n),c);
    });
    const x0=(a+b)/2;
    k.arrow([x0-14*side,y-16,m],[x0+14*side,y-16,m],2,"sun");
    k.arrow([x0+14*side,y-16,h],[x0-14*side,y-16,h],2,"sun");
  });

  solid("field-mass-spec",(k,{v,q,sent,t})=>{
    const [a,b,d]=q,ref=v===1?1:0,step=v===2?-1:1;
    const target=[[20.4,15.8,24.9],[40.7,22.3,24.9],[28.8,22.3,26.3]][v];
    // Three parallel ion runs. The first two gaps share a drive. The reference
    // run is offset by one cm. Each path is traced to its own half-period.
    const lanes=[0,1,ref].map((k,i)=>{
      const gap=i<2?d:d+step,M=k?24:40,Z=k?b:a,D=sqrt(10.364*M*gap/Z);
      const turn=M/Z,accel=4*gap*turn/(PI*D);
      return {D,Z,gap,turn,accel};
    });
    const time=t*max(...lanes.map(l=>l.turn+l.accel));
    k.view(-35,25,[244,118,0],445);
    k.box([244,241,0],406,9,251,"dark");
    k.box([244,235,0],401,4,246,"slate");
    for(const z of [-109,109])k.box([430,151,z],8,165,8,"chrome");
    k.box([430,67,0],14,16,228,"dark");
    k.arrow([430,47,-42],[430,47,45],3.5,"glow");
    lanes.forEach(({D,Z,gap,accel,turn},i)=>{
      const z=(i-1)*84,x=97,y=144,p=y+6*gap,c=["blue","mint","violet"][i],ray=["ray","glow","uv"][i];
      k.box([270,y+4,z],324,6,18,"dark");
      k.box([270,y+.5,z],324,2,15,"smoke");
      for(let m=1;m<=5;m++)k.box([x+60*m,y-1,z],1.6,2,12,"steel");
      k.box([x+6*target[i],y-2,z],3,4,19,"chalk");
      k.rod([x,232,z],[x,p+20,z],11,"slate");
      k.rod([x,p+20,z],[x,p+3,z],13,c,9);
      for(let j=0;j<Z;j++)k.hoop([x,p+9+j*5,z],12,1.35,"sun",[0,1,0]);
      for(const Y of [p,y]){
        k.hoop([x,Y,z],9,2,"brass",[0,1,0]);
        k.beam([x-11,Y,z],[64,Y,z],4,8,"steel");
      }
      k.rod([64,233,z],[64,133,z],3,"chrome");
      k.box([64,p,z],12,10,15,i<2?"hot":"violet");
      if(i<2)k.mark(i?"Mg イオン源":"Ar イオン源",[x,p+12,z+13],"a"+i);
      if(!sent)return;
      const run=clip(time/accel);
      const point=[x,p-6*gap*run**2,z];
      k.rod([x,p,z],point,1.5,ray);
      const h=clip((time-accel)/turn);
      const arc=u=>[x+3*D*(1-cos(PI*u)),y-3*D*sin(PI*u),z];
      if(h>0)k.path(steps(46,t=>arc(t*h)),1.8,ray);
      k.ball(h>0?arc(h):point,h>.9999?6:4,ray);
    });
    const latch=j=>[135+29*j,224,127],Y=144+6*d;
    k.path([[64,Y,-84],[64,Y,40],[64,Y+6*step,54],[64,Y+6*step,104]],3.5,"brass");
    k.box([193,232,125],151,22,9,"dark");
    k.rod(latch(0),latch(4),3,"steel");
    for(let i=0;i<5;i++)k.box([135+29*i,236,130],2,7,2,"chalk");
    k.box(latch(d-2),13,19,13,"hot");
    axis(k,"加速間隔",2,5,latch,latch(d-2));
  });

  solid("field-hall-effect",(k,{v,q,sent,t})=>{
    const [angle,B,zero]=q,step=[90,60,120][v],a=rad(angle);
    const target=[[-4,4.2,2],[7.93,1,-5.93],[-1.46,2,5.46]][v],cols=["glow","ray","uv"];
    const s=sent?t:0,n=rad(2*step*s),active=cols[Math.ceil(s*2)];
    k.view(-14,19,[239,123,9],462);
    k.box([240,230,0],418,13,99,"dark");
    k.box([240,222,0],413,4,94,"slate");
    const p=(r,theta,z=24)=>along(139,120,r,theta,z);
    cap(k,139,120,-6,101,27,"slate");
    cap(k,139,120,7,96,4,"dark");
    for(let j=1;j<=4;j++)k.hoop([139,120,9],16*j,1.1,"steel");
    for(let j=0;j<12;j++)k.rod(p(72,rad(30*j),10),p(95,rad(30*j),10),j?1:2,j?"steel":"chalk");
    cols.forEach((c,i)=>k.ball(p(79,rad(step*i),14),4,c));
    // Hall film is edge-on in the scan plane. Its brass spindle turns with
    // the film and the glowing line points along its sensitive normal.
    cap(k,139,120,18,9,18,"brass");
    k.box(p(0,0,26),4,47,26,"ceramic",-n);
    k.box(p(2.6,n,26),1.6,34,22,"copper",-n);
    k.arrow(p(4,n,24),p(52,n,24),2.1,active);
    // A raised rim grip sets direction. The magnitude sleeve stays
    // on the inner radial scale even at its outermost detent.
    const knob=j=>p(97,rad(30*j),45),field=j=>p(16*(j+1),a,49);
    k.rod(p(0,a,44),p(97,a,44),1.4,"brass");
    k.rod(p(97,a,8),p(97,a,44),3.5,"brass");
    k.ball(knob(angle/30),8,"hot");
    k.arrow(p(0,a,49),field(B-1),2.7,"sun");
    k.ball(field(B-1),5,"hot");
    axis(k,"磁場の向き",0,12,knob,knob(angle/30));
    axis(k,"磁場の強さ",1,4,field,field(B-1));
    if(sent){
      const point=p(16*B*cos(a-n),n,49);
      k.rod(field(B-1),point,1.25,"chalk");
      k.arrow(p(0,0,49),point,2,active);
      k.ball(point,4,active);
    }
    k.box([351,131,0],186,178,64,"slate");
    k.box([351,131,32],177,165,6,"dark");
    const bias=j=>[284,131-28*(j-2),46];
    k.rod(bias(0),bias(4),3,"chrome");
    for(let j=0;j<5;j++)k.box([270,131-28*(j-2),36],7,2,2,"steel");
    k.box(bias(zero+2),24,15,15,"hot");
    axis(k,"ゼロ点補正",2,5,bias,bias(zero+2));
    cols.forEach((c,i)=>{
      const x=323+44*i,base=131-7*zero,y=base-14*B*cos(a-rad(step*i));
      k.box([x,131,35],29,147,4,"rubber");
      k.box([x,131,38],26,1.5,1,"steel");
      k.box([x,base,41],28,2,3,"hot");
      if(sent&&2*t>=i&&abs(y-base)>1e-7)k.box([x,(base+y)/2,40],10,abs(y-base),4,c);
      k.box([x,131-7*target[i],44],26,2.7,2,"chalk");
    });
  });

  solid("field-cyclotron-frequency",(k,{v,q,sent,t})=>{
    const [sense,n,target]=q,first=[78,300,234][v],last=60*(v+1),scale=[1.5,-1.5,2/3][v];
    const tail=sense>0?last:last-360,total=360*n*sense+tail,phase=rad(total*t);
    const firstSeen=((total/10)%360+360)%360;
    // Reader dials show angle, not the orbit radius. The second exposure
    // is visible only after the early strobe confirms the inferred rate.
    k.view(14,12,[240,120,0],466);
    k.box([240,128,-12],417,183,57,"slate");
    k.box([240,128,16],412,175,7,"dark");
    for(const x of [66,414])k.box([x,224,-10],52,9,56,"rubber");
    for(const x of [121,359]){
      cap(k,x,128,23,83,11,"steel");
      cap(k,x,128,29,80,6,"rubber");
      k.hoop([x,128,33],64,1.1,"steel");
      for(let j=0;j<12;j++){
        const a=rad(j*30);
        k.rod(along(x,128,69,a,33),along(x,128,77,a,33),j?1.3:2.3,j?"steel":"chalk");
      }
    }
    const old=(r,a,z=36)=>along(121,128,r,a,z),nu=(r,a,z=36)=>along(359,128,r,a,z);
    k.path(steps(42,t=>old(64,t*rad(tail))),2.5,"blue");
    k.ball(old(64,rad(first)),5.3,"chalk");
    k.ball(old(64,rad(last)),6,"blue");
    const lever=j=>old(26,rad(120-60*j),58);
    cap(k,121,128,41,30,15,"slate");
    k.path(steps(20,t=>old(26,rad(120-60*t),49)),2,"dark");
    k.path(steps(24,t=>old(17,sense*rad(90+230*t),49)),2,"hot");
    k.arrow(old(17,-sense*.7,49),old(17,0,49),1.9,"sun");
    k.ball(lever((1-sense)/2),7,"hot");
    axis(k,"反転レバー",0,2,lever,lever((1-sense)/2));
    const notch=j=>[240,62+33*j,37];
    k.box([240,128,23],40,163,8,"slate");
    for(let j=0;j<=4;j++){
      k.box([240,62+33*j,28],33,27,4,"rubber");
      for(let m=0;m<j;m++)k.box([240+5*(m-(j-1)/2),62+33*j,31],2.5,10,2,"chalk");
    }
    k.box(notch(n),37,30,9,"glass");
    for(const d of [-1,1])k.box([240,62+33*n+14*d,39],38,4,7,"hot");
    axis(k,"周回数",1,5,notch,notch(n));
    const stop=j=>nu(77,rad(30*j),46);
    k.hoop([359,128,38],77,2,"chrome");
    k.path(steps(12,t=>nu(77,rad(target-9+18*t),46)),5,"hot");
    k.rod(nu(29,rad(target),42),nu(63,rad(target),42),1.5,"sun");
    cap(k,359,128,35,9,9,"brass");
    axis(k,"露光角",2,12,stop,stop(target/30));
    if(sent){
      k.rod(old(32,phase,53),old(61,phase,53),1.7,"brass");
      k.ball(old(64,phase,53),5.4,"sun");
      if(t>=.1)k.ball(old(52,rad(firstSeen),36),5.1,"glow");
      if(t>=.1&&firstSeen===first){
        k.rod(nu(0,0,48),nu(57,phase*scale,48),1.7,"mint");
        k.ball(nu(61,phase*scale,48),6,"glow");
      }
    }
  });

  solid("field-photoelectric",(k,{v,q,sent,t})=>{
    const e=[22,26,30,36],N=[3,4,2,1],work=[20,24],cols=["sun","glow","ray","uv"];
    k.view(-19,18,[234,116,0],471);
    k.box([238,227,0],418,10,168,"dark");
    k.box([238,221,0],413,3,163,"slate");
    // Separate depth lanes keep crossing optical paths from sharing a slit.
    // A thin transmission photocathode lets emitted electrons reach the back collector.
    const names=e.map((v,i)=>(v/10).toFixed(1)+" eV × "+N[i]);
    for(let i=0;i<4;i++){
      const ch=q[i],z=(i-1.5)*36,y=39+i*50,Y=63+102*(ch-1)+7*(i-1.5);
      const x=149,theta=ch?Math.atan2(Y-y,135):0;
      const c=cols[i],start=[x,y,z],face=[x+135,Y,z];
      k.box([81,y,z],81,30,33,"slate");
      k.rod([118,y,z],start,11,"steel",8);
      k.rod([147,y,z],[150,y,z],7,ch?c:"dark");
      k.rod([61,y+15,z],[61,220,z],4,"chrome");
      const mark=j=>[57+24*j,y,z+23];
      k.box([81,y,z+17],64,13,4,"rubber");
      for(let j=0;j<3;j++)cap(k,57+24*j,y,z+20,3,3,["steel","mint","blue"][j]);
      k.box(mark(ch),13,21,7,ch?c:"steel");
      axis(k,names[i],i,3,mark,mark(ch));
      if(!ch){
        k.box([154,y,z],4,sent?21-10*clip(t/.67):21,20,"steel");
        continue;
      }
      const length=hypot(135,Y-y);
      k.rod(start,face,1.15,c);
      k.rod(start,[x+9*cos(theta),y+9*sin(theta),z],4,"glass");
      for(let j=0;j<N[i];j++){
        const u=sent?(t*318-j*35)/length:.1+j*.16;
        if(u>=0&&u<1)k.ball(lerp(start,face,u),4.8,c);
        if(u>=1&&e[i]>work[ch-1]){
          const speed=sqrt((e[i]-work[ch-1])/2),s=clip((u-1)*length*speed/44);
          const end=[396,Y+(j-(N[i]-1)/2)*10,z];
          const p=lerp(face,end,s);
          k.rod(face,p,1,"steel");
          k.ball(p,4.2,ch===1?"glow":"ray");
        }
      }
    }
    for(let j=0;j<2;j++){
      const y=63+102*j,c=j?"blue":"mint";
      k.box([283,y,0],3,62,142,"haze");
      k.box([400,y,0],7,62,142,"slate");
      for(const d of [-1,1]){
        k.box([283,y+31*d,0],9,5,147,c);
        k.box([400,y+31*d,0],11,5,147,c);
      }
      for(let i=0;i<4;i++)k.box([396,y+7*(i-1.5),36*(i-1.5)],2,37,24,"dark");
    }
    for(const x of [283,400])for(const z of [-71,71])k.rod([x,31,z],[x,220,z],3,"chrome");
  });

  solid("field-x-ray-tube",(k,{v,q,sent,t})=>{
    const [a,b,U]=q,observed=[[18,38,29],[27.5,42.5,24.125],[22.5,47.5,28.5]][v];
    const pos=g=>43+5.25*g,lambda=pm=>pos(a+(pm-10)*(b-a)/40);
    // Densitometer. A movable wavelength scale registers the cutoff of
    // each film, and the read head crosses all three tracks in sequence.
    k.view(-12,48,[230,141,0],480);
    k.box([236,168,0],430,38,231,"dark");
    k.box([236,148,0],424,7,224,"slate");
    k.box([208,142,-22],339,5,164,"ceramic");
    for(let i=0;i<3;i++){
      const z=-77+55*i,g=observed[i],p=pos(g),x=lambda(1240/[62,31,U][i]),c=i===2?"ray":"sun";
      k.box([207,139,z],321,2,45,"rubber");
      k.box([(p+367)/2,137,z],367-p,2,39,"smoke");
      k.box([p,136,z],2.7,3,41,"chalk");
      for(let j=0;j<4;j++)k.box([p+7+7*j,135,z],4,1,36,["slate","steel","slate","dark"][j]);
      const s=clip(3*t-i);
      if(sent&&s>0){
        k.rod([x,129,73],[x,129,73+s*(z-73)],1.3,c);
        k.ball([x,129,73+s*(z-73)],4.2,c);
      }
      if(sent?s===1:i===2)k.box([x,131,z],2.6,3,35,c);
    }
    const X=pos(a),Y=pos(b);
    k.rod([52,134,90],[372,134,90],4,"chrome");
    k.box([(X+Y)/2,128,83],Y-X,6,20,"brass");
    for(let j=1;j<8;j++)k.box([X+j*(Y-X)/8,124,78],2,2,j%2?7:12,"dark");
    for(let i=0;i<2;i++){
      const stop=j=>[pos((i?44:8)+2*j),123,86],p=stop((q[i]-(i?44:8))/2);
      k.box([p[0],130,86],11,16,32,"dark");
      k.rod(p,[p[0],116,86],8,"hot");
      axis(k,i?"長波長目盛":"短波長目盛",i,i?9:7,stop,p);
    }
    k.box([413,111,-8],65,66,164,"dark");
    const angle=j=>rad(220-j*23),at=j=>along(413,105,22,angle(j),91);
    thumb(k,413,105,76,angle((U-25)/5),"blue",25);
    for(let j=0;j<12;j++)cap(k,...along(413,105,29,angle(j),76),1.5,3,"chalk");
    axis(k,"管電圧ダイヤル",2,12,at,at((U-25)/5));
  });

  solid("field-rl-transient",(k,{v,q,sent,t})=>{
    const [a,d]=q,dt=sent?d*t:0,i0=1-exp(-a/100),I=1-exp(-(a+dt)/100);
    const magnetic=500*(I*I-i0*i0),heat=max(0,10*(dt-100*(I-i0))-magnetic);
    k.view(19,21,[239,131,0],478);
    k.box([240,189,0],432,66,145,"dark");
    k.box([240,156,0],425,6,141,"slate");
    // The selected window begins with nonzero current unless a = 0.
    // Display the field itself in the coil, but only energy changes on the counters.
    k.box([68,111,-4],52,84,68,"slate");
    for(const [y,c] of [[93,"red"],[130,"blue"]])socket(k,68,y,30,c);
    k.box([68,79,31],31,4,3,"sun");
    for(const x of [131,269]){
      k.box([x,127,-4],11,52,64,"dark");
      k.rod([x-4,101,-4],[x+4,101,-4],36,"steel");
      k.rod([x-5,101,-4],[x+5,101,-4],27,"rubber");
    }
    k.rod([126,101,-4],[273,101,-4],26,"glass");
    k.coil([136,101,-4],[264,101,-4],29,14,2.8,"copper");
    cable(k,[68,93,39],[136,130,-4],"red",15,24);
    const A=[325,116,-4],B=[414,116,-4];
    for(const x of [325,414]){
      k.box([x,136,-4],16,34,25,"dark");
      k.rod([x-5,116,-4],[x+5,116,-4],15,"steel");
    }
    k.rod(A,B,11,"ceramic");
    k.coil(A,B,12,11,1.5,"brass");
    cable(k,[264,130,-4],[325,128,-4],"copper",16,24);
    k.path([[414,128,-4],[420,138,32],[398,140,51],[106,141,51],[68,130,39]],2.3,"blue");
    if(sent){
      k.arrow([253,101,-4],[253-106*I,101,-4],3,"glow");
      k.arrow([195,141,51],[195-69*I,141,51],2.6,"sun");
      // Tallies use the same energy scale for magnetic storage and Joule heating.
      for(const [j,u] of [magnetic,heat].entries()){
        k.box([102+.082*u,172+14*j,75],.164*u,7,3,j?"laser":"glow");
      }
    }
    for(let j=0;j<2;j++)k.box([233,172+14*j,72],264,10,3,"rubber");
    const stop=(i,j)=>[76+1.04*(i?a+10*(j+1):10*j),i?214:196,82];
    k.box([237,204,74],332,7,4,"steel");
    for(let j=0;j<7;j++)k.box([76+52*j,214,73],1.7,7,3,"ceramic");
    k.box([76+1.04*(a+d/2),204,77],1.04*d,4,4,"brass");
    if(sent)k.box([76+1.04*(a+dt),203,88],2,29,3,"chalk");
    for(let j=0;j<2;j++){
      const p=stop(j,j?d/10-1:a/10);
      k.rod(p,[p[0],204,80],2.3,"steel");
      if(j)k.ball(p,6.6,"ray");else k.box(p,13,9,10,"hot");
      axis(k,j?"窓の右端":"区間全体を移動",j,16,n=>stop(j,n),p);
    }
  });

  solid("field-electric-potential",(k,{v,q,sent,t})=>{
    const charges=[[12,0,0],[8,-6,4],[-2,-10,-6]][v].slice(),r=[1,2,3],x=[84,229,374];
    const step=sent?min(3,Math.floor(t*3)):-1;
    let current;
    q.forEach((a,i)=>{
      if(i>step)return;
      const b=(a+1)%3,u=clip(t*3-i),level=(charges[a]+charges[b])/(r[a]+r[b]);
      const flow=charges[a]-r[a]*level;
      if(i===step)current={a,b,flow,u};
      charges[a]-=flow*u;charges[b]+=flow*u;
    });
    k.view(-19,18,[238,125,0],464);
    k.box([238,193,0],421,64,133,"dark");
    k.box([238,160,0],417,4,129,"slate");
    // Isolated conductor model. The radius ratio is retained, while long
    // separations are compressed to fit the demonstration rack.
    for(let j=0;j<3;j++){
      const X=x[j],R=11*r[j],c=abs(charges[j])>1e-8?charges[j]<0?"blue":"red":"steel";
      // The initially largest absolute potential fixes a common zero-centred
      // scale, so balls with the same sign no longer look equipotential.
      const delta=52*charges[j]/r[j]/[12,8,5][v];
      k.box([X+53,99,14],18,121,8,"dark");
      k.box([X+53,99,19],18,2,2,"chalk");
      if(abs(delta)>1e-6)k.box([X+53,99-delta/2,22],9,abs(delta),3,delta>0?"laser":"ray");
      k.rod([X,158,0],[X,150,0],22,"rubber",17);
      k.rod([X,150,0],[X,89,0],5,"ceramic");
      for(let m=0;m<3;m++)k.rod([X,147-6*m,0],[X,144-6*m,0],10,"glass",6);
      k.ball([X,85,0],R,c);
      k.rod([X,85-R,0],[X,85-R-5,0],5,"brass");
      if(abs(charges[j])>1e-8){
        k.box([X,85,R+1],13,2.6,2,"chalk");
        if(charges[j]>0)k.box([X,85,R+1],2.6,13,2,"chalk");
      }
    }
    if(current){
      const {a,b,flow,u}=current,A=[x[a],85-11*r[a]-5,0],B=[x[b],85-11*r[b]-5,0];
      const P=[x[a],23,0],Q=[x[b],23,0];
      k.path([A,P,Q,B],2.6,"copper");
      if(abs(flow)>1e-8){
        const direction=Math.sign((x[b]-x[a])*flow),m=(x[a]+x[b])/2;
        k.arrow([m-17*direction,23,0],[m+17*direction,23,0],2.5,"sun");
        k.ball(lerp(P,Q,flow>0?u:1-u),6,"laser");
      }
    }
    // Three independent program slots select AB, BC, CA in that order.
    for(let i=0;i<3;i++){
      const X=99+139*i,p=j=>[X-39+39*j,194,81];
      k.box([X,194,68],113,45,5,"slate");
      k.box([X,194,72],101,15,4,"rubber");
      for(let j=0;j<3;j++){
        const pair=[j,(j+1)%3];
        for(const d of [-1,1])cap(k,p(j)[0]+6*d,194,76,2+1.3*r[pair[(d+1)/2]],4,"steel");
      }
      k.box(p(q[i]),30,23,7,"glass");
      k.box([p(q[i])[0],205,82],32,5,8,"hot");
      cap(k,X,177,72,3.5,4,i===step?"sun":i<step?"glow":"dark");
      axis(k,["1回目の接続","2回目の接続","3回目の接続"][i],i,3,p,p(q[i]));
    }
  });

  solid("field-coil-torque",(k,{v,q,sent,t})=>{
    const [a,d,I]=q,theta=rad(a+(sent?t*d:0)),x=149,y=111;
    // +x is north to south. The lead at +u carries current into the page.
    // u = (-sin θ, cos θ, 0) in right-handed coordinates. Opposite Lorentz
    // forces on the two long leads give a +z moment proportional to I sin θ.
    const p=(u,z)=>[x-u*sin(theta),y-u*cos(theta),z];
    k.view(-23,17,[235,121,0],486);
    k.box([239,210,0],432,14,142,"dark");
    k.box([239,202,0],429,4,139,"slate");
    for(const j of [-1,1]){
      const X=x+88*j,c=j<0?"red":"blue";
      k.box([X,157,-3],40,86,102,"dark");
      k.box([X,y,-3],44,102,110,c);
      k.box([X-21*j,y,-3],5,99,106,"steel");
      for(const z of [-39,39])cap(k,X,y+65,z,4,2,"steel");
    }
    for(const z of [-38,30])k.arrow([x-57,45,z],[x+57,45,z],2.3,"ray");
    cap(k,x,y,0,5,136,"chrome");
    for(const j of [-1,1]){
      k.box([x,156,62*j],19,88,9,"dark");
      cap(k,x,y,62*j,13,10,"slate");
      cap(k,x,y,68*j,7,5,"brass");
    }
    for(let j=0;j<3;j++){
      const r=42+4*j,h=34+4*j;
      k.path([p(r,h),p(r,-h),p(-r,-h),p(-r,h),p(r,h)],1.9,"copper");
    }
    for(const j of [-1,1]){
      k.rod(p(0,26*j),p(42,26*j),2.5,"steel");
      k.rod(p(0,26*j),p(-42,26*j),2.5,"steel");
      if(sent){
        k.arrow(p(50*j,20*j),p(50*j,-17*j),1.9,"sun");
        const b=p(50*j,0);
        k.arrow(b,[b[0],b[1]+13*I*j,0],2.1,"glow");
      }
    }
    k.rod([x,y,72],along(x,y,34,theta,72),2.3,"hot");
    k.ball(along(x,y,34,theta,72),4,"sun");
    // The timer disc controls the contact interval for one revolution.
    k.box([355,109,1],168,182,84,"slate");
    const dial=(r,n,z=52)=>along(355,91,r,rad(n),z);
    cap(k,355,91,45,72,8,"dark");
    k.hoop(dial(0,0,50),59,5,"steel");
    for(let i=0;i<12;i++)k.rod(dial(50,i*30),dial(67,i*30),1.5,i?"brass":"chalk");
    k.path(steps(36,s=>dial(59,a+d*s,56)),4.5,"hot");
    const on=j=>dial(59,30*j,61),off=j=>dial(59,a+30*(j+1),61);
    k.ball(on(a/30),7,"hot");
    k.ball(off(d/30-1),7,"blue");
    axis(k,"通電開始",0,12,on,on(a/30));
    axis(k,"通電終了",1,6,off,off(d/30-1));
    if(sent){
      k.rod(dial(0,0,66),dial(55,a+d*t,66),2,"chalk");
      k.ball(dial(59,a+d*t,66),3.5,"chalk");
    }
    cap(k,355,91,57,7,18,"brass");
    const amp=j=>[314+41*j,188,53];
    k.box([355,188,45],108,11,5,"dark");
    for(let j=0;j<3;j++)cap(k,amp(j)[0],188,48,3,3,"steel");
    k.box(amp(I-1),16,16,12,"hot");
    axis(k,"コイル電流",2,3,amp,amp(I-1));
  });

  solid("field-eddy-current",(k,{v,q,sent,t})=>{
    const [a,d,b]=q,w=48,left=48+w*a,right=left+w*d,vOut=8-2*b*d;
    const dt=vOut>0?log(8/vOut)/(2*b):Infinity;
    const total=vOut>0?a/8+dt+(8-a-d)/vOut:3.2;
    const elapsed=sent?total*t:0;
    const position=u=>{
      const n=u-a/8;
      return n<=0?8*u:n<=dt?a+4/b*(1-exp(-2*b*n)):a+d+vOut*(n-dt);
    };
    const m=position(elapsed),X=48+w*m;
    k.view(-15,26,[241,133,2],496);
    k.box([240,188,0],449,41,163,"dark");
    k.box([240,166,0],444,6,158,"slate");
    for(const z of [-19,19]){
      k.box([240,144,z],441,6,8,"chrome");
      for(let j=0;j<5;j++)k.box([48+96*j,155,z],13,16,14,"dark");
    }
    // Pole faces straddle the moving copper fin. The brake coefficient
    // is an independent setting, not a second measurement of strip width.
    for(const j of [-1,1]){
      const z=51*j;
      k.box([(left+right)/2,133,z],w*d,60,13,"dark");
      for(let i=0;i<2*d;i++){
        const x=left+12+24*i;
        k.box([x,95,z],21,38,21,j<0?"red":"blue");
        k.box([x,95,z-j*11],20,36,3,"steel");
      }
    }
    for(let j=0;j<=8;j++){
      const x=48+w*j;
      k.box([x,162,70],j===4?3:1.6,2,j%2?8:15,j===4?"chalk":"steel");
    }
    const p=(i,j)=>[i?left+w*(j+1):48+w*j/2,142,69];
    for(let i=0;i<2;i++){
      const at=p(i,i?d-1:2*a),c=i?"blue":"hot";
      k.box([at[0],132,61],7,57,7,c);
      k.box(at,13,21,14,c);
      axis(k,i?"磁気帯の出口":"磁気帯の入口",i,i?4:9,j=>p(i,j),at);
    }
    const stop=j=>[168+48*j,188,89];
    k.box([240,188,83],191,12,6,"rubber");
    for(let j=0;j<4;j++)cap(k,stop(j)[0],188,87,3,3,"steel");
    k.box(stop(4*b-1),24,20,11,"mint");
    axis(k,"減衰係数",2,4,stop,stop(4*b-1));
    k.box([X,121,0],33,14,46,"hot");
    k.box([X,92,0],23,45,6,"copper");
    k.box([X,70,0],25,6,10,"brass");
    for(const z of [-19,19])for(const j of [-1,1]){
      const x=X+10*j,sign=Math.sign(z);
      cap(k,x,134,z,7,9,"rubber");
      cap(k,x,134,z+sign*5,3.8,2,"steel");
      k.rod([x,134,z+sign*6],along(x,134,3.6,-w*m/7,z+sign*6),.8,"brass");
    }
    if(sent){
      for(let i=0;i*.2<elapsed;i++)k.ball([48+w*position(.2*i),158,70],3,"chalk");
      const v=8-2*b*clip(m-a,0,d);
      if(6*v>1.5)k.arrow([X,48,0],[X+6*v,48,0],2,"glow");
      if(m>=a&&m<a+d&&8*b*v>1.5)k.arrow([X,48,0],[X-8*b*v,48,0],2,"laser");
    }
  });

  solid("field-dc-motor",(k,{q,sent,t})=>{
    const [U,w]=q,time=sent?t*Math.log((12-U)/(w/10-U)):0;
    const e=sent&&t>=1?w/10:U+(12-U)*exp(-time),returned=U*(12-e),spin=e*e/2;
    const heat=max(0,72-spin-returned),angle=10*(time*U+12-e);
    k.view(20,18,[238,117,-3],487);
    k.box([238,217,0],431,14,135,"dark");
    // Motor and flywheel share one shaft. The marker follows the integral of ω.
    k.box([108,179,-21],84,62,70,"slate");
    cap(k,108,126,-30,48,81,"steel");
    cap(k,108,126,-52,50,8,"copper");
    cap(k,108,126,17,10,61,"chrome");
    k.hoop([108,126,42],69,8,"steel");
    k.hoop([108,126,44],60,3,"brass");
    for(let j=0;j<6;j++)k.rod([108,126,42],along(108,126,67,angle+TAU*j/6,42),4,"slate");
    k.ball(along(108,126,69,angle,50),5,"chalk");
    cap(k,108,126,48,14,15,"brass");
    k.box([319,115,-21],241,191,75,"slate");
    k.box([319,115,19],235,187,9,"dark");
    const mark=(w,r,z)=>along(277,97,r,rad(215-(w-70)*5),z);
    k.path(steps(46,u=>mark(70+50*u,56,30)),2,"steel");
    for(let n=70;n<=120;n+=5)k.rod(mark(n,n%10?51:47,30),mark(n,57,30),1.5,n<=110?"chalk":"steel");
    k.rod([277,97,34],mark(10*e,46,34),2.3,"ray");
    cap(k,277,97,34,6,6,"brass");
    k.rod(mark(w,61,37),mark(w,45,37),5.5,"sun",.8);
    axis(k,"遮断角速度",1,9,j=>mark(70+5*j,58,37),mark(w,58,37));
    for(const [j,n] of [returned,heat,spin].entries()){
      const x=358+j*27,h=108*n/72;
      k.box([x,93,26],17,113,6,"rubber");
      if(h>1e-5)k.box([x,147-h/2,30],12,h,4,["glow","laser","ray"][j]);
    }
    for(let j=0;j<=4;j++)k.box([422,147-27*j,31],5,1.7,3,"chalk");
    k.box([412,147-108*(w/120)**2,35],20,3,4,"hot");
    const slot=j=>[222+22*j,182,38],pos=slot(2*U-3);
    for(let j=0;j<10;j++)socket(k,...slot(j).slice(0,2),23);
    cap(k,pos[0],182,40,8,18,"mint");
    cable(k,[154,112,-40],[170,164,-29],"mint",7,2,2.9);
    cable(k,[170,164,-29],[192,201,60],"mint",4,7,2.9);
    cable(k,[192,201,60],[pos[0],182,48],"mint",12,10,2.9);
    axis(k,"蓄電端子",0,10,slot,pos);
  });

  solid("field-biot-savart-axis",(k,{v,q,sent,t})=>{
    const [r,d,n]=q,X=189,H=116,D=H+12*d,R=12*r,h=sent?6*t:0;
    const current=z=>v===2?[1,-1,2][Math.round(z/3)]:1;
    const B=z=>20*PI*n*r*r*current(z)/(r*r+(d+z)**2)**1.5;
    const signal=z=>v===1?B(z)-B(z+2):B(z);
    const gain=67/max(...[0,3,6].map(z=>abs(signal(z))));
    k.view(11,16,[232,126,0],463);
    k.box([232,233,0],394,12,225,"dark");
    k.box([232,226,0],388,5,219,"slate");
    // Support the plate from the sides and rear. A metal front crossbar
    // would cross the first two depth stops in this sight line.
    k.box([186,H,-104],272,6,8,"steel");
    for(const x of [53,317])k.box([x,H,0],8,6,215,"steel");
    for(const s of [-1,1]){
      k.box([X+70*s,H,0],122,3,201,"glass");
      k.box([X,H,55*s],18,3,91,"glass");
    }
    for(const x of [53,317])for(const z of [-104,104])k.box([x,172,z],7,113,7,"slate");
    // Concentric winding shown with a small wire pitch. The calculation
    // treats each turn as lying at the specified depth through the centre.
    for(let i=0;i<n;i++)k.hoop([X,D+1.62*(i-(n-1)/2),0],R,.8,i%2?"copper":"brass",[0,1,0]);
    k.rod([65,D,0],[X-R,D,0],3,"chrome");
    k.rod([65,132,0],[65,212,0],4,"steel");
    for(let j=0;j<6;j++)k.box([65,140+12*j,4],7,1,3,"dark");
    const rim=j=>[X+12*(2+j),D,0],bury=j=>[65,140+12*j,0];
    k.box(bury(d-2),16,10,16,"blue");
    k.box(rim(r-2),8,19,13,"hot");
    axis(k,"コイル外縁",0,7,rim,rim(r-2));
    axis(k,"深さ調整",1,6,bury,bury(d-2));
    const y=H-12*h;
    k.rod([81,226,-45],[81,14,-45],3,"chrome");
    k.box([81,y,-45],15,15,16,"slate");
    k.beam([81,y,-45],[X,y,0],4,5,"steel");
    for(let i=0;i<3;i++)k.hoop([81,H-36*i,-45],4,1.7,"brass",[0,1,0]);
    if(v===1){
      k.rod([X,y,0],[X,y-24,0],2,"mint");
      k.ball([X,y-24,0],6,"mint");
    }
    k.ball([X,y,0],6,"blue");
    if(sent){
      const sign=current(h),a=PI/2,b=a-.75*Math.sign(sign);
      const on=u=>[X+R*cos(u),D-13,R*sin(u)];
      k.path(steps(12,t=>on(a+(b-a)*t)),1.8,"sun");
      k.arrow(on(b),on(b-.24*Math.sign(sign)),2,"sun");
      if(v!==2||h%3===0){
        const z=signal(h);
        k.arrow([X+12,y,0],[X+12,y-24*Math.sign(z),0],2,"glow");
      }
    }
    k.box([378,145,-5],84,157,102,"slate");
    k.box([378,119,47],75,95,4,"dark");
    for(let j=0;j<3;j++){
      // The ground-level probe occupies the bottom row, as on the section view.
      const z=gain*signal(3*j),row=146-27*j;
      const a=v===2?378:344,u=v===2?.47*z:z;
      k.box([378,row,50],68,14,3,"rubber");
      if(sent&&h>=3*j)k.box([a+u/2,row,53],abs(u),8,4,u<0?"laser":"glow");
      k.box([a,row,55],2,16,2,"chalk");
    }
    const winding=j=>[348+12*j,195,57];
    k.box([378,195,47],74,12,4,"dark");
    k.box(winding(n/2-1),10,24,14,"hot");
    axis(k,"巻数選択",2,6,winding,winding(n/2-1));
  });

  // Twin load boxes. The white diagonal is U/E + I/(E/r) = 1.
  // The travelling frame keeps its area while interchanging the two ratios.
  solid("field-ohms",(k,{v,q,sent,t})=>{
    const r=[6,4,12][v],loads=[1,2,3,4,6,8,9,12,16,18,24,36];
    const eta=q.map(R=>R/(r+R));
    k.view(-12,15,[240,126,1],458);
    k.baseplate(240,217,438,141,4);
    k.box([240,100,-33],425,166,38,"slate");
    k.box([240,99,-12],418,159,6,"dark");
    for(const x of [43,437])post(k,x,-33,167,217,6);
    for(let j=0;j<2;j++){
      const c=j?"blue":"mint",x=59+207*j,u=eta[j],w=u*156,h=(1-u)*112;
      k.box([x+78,101,-8],183,138,4,"rubber");
      for(let a=0;a<=4;a++){
        k.box([x+39*a,99,-4],a?.9:2,113,1,a?"slate":"steel");
        k.box([x+78,155-28*a,-4],157,a?.9:2,1,a?"slate":"steel");
      }
      k.rod([x,43,-1],[x+156,155,-1],1.2,"chrome");
      k.box([x+w/2,155-h/2,3],w,h,5,c);
      k.box([x+w/2,155-h/2,6],max(1,w-5),max(1,h-5),1.5,j?"slate":"dark");
      k.ball([x+w,155-h,8],6,c);
      // Each plug selects a discrete resistance. A row of twelve brass
      // contacts keeps the mechanical travel linear in the stop index.
      k.box([x+78,199,38],180,34,56,"slate");
      k.box([x+78,199,67],167,21,4,"rubber");
      const plug=i=>[x+13.8*i+2,199,81];
      for(let i=0;i<loads.length;i++)cap(k,plug(i)[0],199,70,3.5,4,"brass");
      const p=plug(loads.indexOf(q[j]));
      cap(k,p[0],199,75,8,10,"chrome");
      cap(k,...p,7,6,c);
      axis(k,j?"抵抗箱 B":"抵抗箱 A",j,loads.length,plug,p);
      cable(k,[x+9,182,44],[x-9,148,0],c,5,21,2.4);
      cable(k,[x+147,182,44],[x+165,148,0],"rubber",5,21,2.4);
      for(const a of [x-9,x+165])cap(k,a,148,0,4,9,"brass");
    }
    if(sent){
      const u=eta[0],a=u**(1-t)*(1-u)**t,w=156*a,h=112*u*(1-u)/a;
      const x=59+207*t;
      k.path([[x,155,16],[x+w,155,16],[x+w,155-h,16],[x,155-h,16],[x,155,16]],2.1,"sun");
      k.ball([x+w,155-h,16],4,"sun");
    }
  });

  // A vertical phasor board with two telescopic arrows. The selectors
  // adjust the original frequency. The right panel uses half the scale.
  solid("field-rlc-resonance",(k,{v,q,sent,t})=>{
    const scale=[2,.5,2][v],time=sent?t:1;
    k.view(-9,12,[240,122,2],462);
    k.baseplate(240,220,441,129,8);
    for(const x of [132,343]){
      k.box([x,105,-22],204,191,30,"slate");
      k.box([x,104,-5],188,180,6,"dark");
      for(const d of [-1,1])k.box([x+d*68,210,-20],16,20,35,"rubber");
    }
    [1,scale].forEach((f,j)=>{
      const unit=j?4.9:9.8,x=j?342:131,a=x-unit*3;
      const L=q[0]*unit*f,C=q[1]*unit/f;
      for(let i=-4;i<=4;i++){
        const y=103+19.6*i;
        k.box([x,y,0],161,i?.9:2,1,i?"slate":"chrome");
        k.box([x+19.6*i,103,0],.9,161,1,"slate");
      }
      const upper=103-L*clip(2*time),tip=upper+C*clip((time-.5)/.35);
      const base=[a,103,5],elbow=[x,103,5];
      k.arrow(base,elbow,2.45,"chalk");
      k.ball(base,3.4,"chrome");
      if(time>0)k.arrow(elbow,[x,upper,5],2.3,"mint");
      if(time>=.5){
        // Slight depth offset keeps opposite arrows visible at resonance.
        k.rod([x,upper,5],[x+19,upper,9],1.1,"chrome");
        k.arrow([x+19,upper,9],[x+19,tip,9],2.4,"blue");
        k.rod([x+19,tip,9],[x,tip,13],1.1,"steel");
      }
      if(!sent||time>=.85){
        k.arrow([a,103,15],[x,tip,15],1.8,"sun");
        k.ball([x,tip,15],3.2,"brass");
      }
    });
    // A copper inductor and an air capacitor distinguish the two levers.
    for(let j=0;j<2;j++){
      const x=125+208*j,c=j?"blue":"mint";
      k.box([x,202,41],183,35,59,"slate");
      k.box([x-18,202,72],123,20,5,"rubber");
      const stop=i=>[x-70+15*i,202,83];
      for(let i=0;i<8;i++)k.box([x-70+15*i,194,75],1.7,7,2,"steel");
      const p=stop(q[j]-1);
      k.box(p,12,24,16,c);
      k.box([p[0],p[1],92],2,16,2,"chalk");
      if(j){
        for(let i=-1;i<=1;i++)k.box([x+65+i*7,202,80],3.5,23,14,"chrome");
      }else k.coil([x+50,202,80],[x+80,202,80],8,5,1.7,"copper");
      axis(k,j?"コンデンサーの電圧":"コイルの電圧",j,8,stop,p);
    }
  });

})(window.ProbeLab);
