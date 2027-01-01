/* Physical counterparts of the transfer problems. Geometry follows the
   measurements, including in replay. Survey and film views show the
   student's reconstruction, even when it disagrees with the evidence. */
(function(kit){
  "use strict";
  const {solid}=kit.spatial;
  const {max,min,sqrt,abs,sin,cos,hypot,atan2,PI,round}=Math;
  const rad=a=>a*PI/180, clip=t=>min(1,max(0,t));
  const seq=n=>Array.from({length:n},(_,i)=>i);
  const along=(n,fn)=>seq(n+1).map(i=>fn(i/n));
  function rail(k,index,label,i,points){
    k.slide(label,points[i],"a"+index,points.map((p,j)=>[...p,j,0]));
  }
  const disc=(k,x,y,z,r,w,m)=>k.rod([x,y,z-w/2],[x,y,z+w/2],r,m);
  const column=(k,x,y,z,r,h,m)=>k.rod([x,y-h/2,z],[x,y+h/2,z],r,m);
  function control(k,id,label,i,n,x,y,z,size=33,start=-125,span=250){
    const position=(j,r,d=8)=>[x+r*sin(rad(start+j*span/(n-1))),y-r*cos(rad(start+j*span/(n-1))),z+d];
    disc(k,x,y,z,size,9,"dark");
    k.hoop([x,y,z+5],size,2,"steel");
    for(const j of seq(n))k.rod(position(j,size*.81),position(j,size*.97),1.1,i===j?"sun":"steel");
    k.rod(position(i,0),position(i,size*.76),2.2,"brass");
    disc(k,x,y,z+9,4,3,"chrome");
    const p=seq(n).map(j=>position(j,size*.76));
    k.ball(p[i],4.8,"hot");rail(k,id,label,i,p);
  }
  function foot(k,x,z,y=218){
    column(k,x,y-4,z,13,6,"dark");
    column(k,x,y-9,z,9,4,"steel");
  }

  solid("field-terminal-velocity",(k,{v,q:[time,vol],sent,t})=>{
    const speed=[4,6,3][v],height=[15,27,9][v],f=sent?t:0;
    k.view(-9,10,[240,116,0],492);
    k.baseplate(240,221,454,135);
    // Separate pump travel from the clock. The brass carriage locks
    // the two variables only at stops with identical volume per second.
    const rows=kit.fieldwork.labs.get("terminal-velocity").scenarios[v].stops(time,vol);
    const point=(x,y,z=-5)=>[32+19*x,156-2.86*y,z];
    const cursor=point(time,vol,1),where=point(f*time,f*vol,2);
    k.box([131,95,-21],220,151,19,"slate");
    k.box([131,95,-10],210,139,5,"dark");
    for(const j of seq(11))k.rod(point(j,0),point(j,44),.7,"steel");
    for(const j of seq(12))k.rod(point(0,4*j),point(10,4*j),.7,"steel");
    const last=rows.at(-1);
    k.rod(point(0,0,0),point(...last,0),.9,"steel");
    k.rod(point(0,0,1),cursor,2.2,"brass");
    if(sent&&t>.002)k.rod(point(0,0,2),where,3,"glow");
    k.ball(cursor,7,rows.length>1?"sun":"steel");
    if(rows.length>1){
      const track=rows.map(([u,V])=>[...point(u,V,1),u-2,V/4-1]);
      for(const p of track)k.hoop(p.slice(0,3),5.8,1.3,"chalk");
      k.slide("同じ流量",cursor,"a0",track,{second:1});
    }
    const timers=seq(9).map(i=>point(i+2,0,8));
    k.box(timers[time-2],15,11,12,"blue");
    rail(k,0,"ポンプ時間",time-2,timers);
    for(const x of [38,217])column(k,x,190,-18,4,57,"steel");
    // A displacement pump feeding a diffuser under a transparent column.
    const tip=76+vol*f*3;
    k.rod([71,186,32],[224,186,32],18,"glass");
    k.rod([tip,186,32],[224,186,32],15,"water");
    k.rod([34,186,32],[tip,186,32],5,"chrome");
    k.rod([tip-6,186,32],[tip+1,186,32],16,"rubber");
    k.box([35,186,32],17,46,45,"slate");
    for(const x of [74,225])k.rod([x-4,186,32],[x,186,32],19,"chrome");
    const limits=seq(11).map(i=>[88+12*i,186,53]);
    const stop=limits[vol/4-1];
    k.rod([stop[0]-2,186,32],[stop[0]+2,186,32],20,"mint");
    k.box(stop,10,21,5,"mint");
    rail(k,1,"ピストン止め",vol/4-1,limits);
    k.path([[225,186,32],[258,186,32],[258,207,32],[303,207,32]],4,"blue");
    k.box([360,209,0],168,16,92,"steel");
    k.box([360,115,0],160,172,82,"glass");
    k.box([360,116,0],151,167,73,"water");
    for(const y of [29,200])k.box([360,y,0],164,5,88,"slate");
    for(let i=0;i<3;i++){
      const x=314+46*i,dy=f*(vol-speed*time*((i+1)/2)**2);
      const y=115-2.62*dy,color=["blue","glow","hot"][i];
      k.rod([x-17,115,42],[x+17,115,42],.94,"chalk");
      if(y>=35&&y<=193)k.ball([x,y,0],4.6*(i+1),color);
      else k.arrow([x,y<35?78:155,0],[x,y<35?43:190,0],2,color);
      for(const n of seq(3)){
        const mark=190-(n*49+vol*f*2.62)%144;
        k.arrow([x-19,mark,20],[x-19,mark-12,20],1.1,"blue");
      }
    }
    for(const [x,y] of [[314,115-2.62*height],[360,115]])k.hoop([x,y,0],16,1.7,"glow",[0,1,0]);
  });

  solid("field-newton3",(k,{v,q,sent,t})=>{
    const [m,n,drift]=[[2,4,0],[5,3,-10],[3,1,20]][v],time=sent?t:1;
    const X=a=>240+2.05*a,mass=10*(n-m)/(m+n);
    k.view(9,42,[240,130,0],510);
    k.box([240,148,0],458,21,202,"water");
    for(const z of [-103,103]){
      k.box([240,136,z],470,24,9,"wood");
      k.rod([26,123,z],[454,123,z],2.1,"steel");
    }
    for(const a of seq(21)){
      const x=X((a-10)*10);
      k.box([x,136,-60],1.3,1,a%5?11:23,"chalk");
    }
    if(sent){
      const actual=(m*q[0]+n*q[1])/(m+n);
      k.box([X(mass+drift*time),136,0],2,1,145,"glow");
      k.ball([X(mass+(actual-mass)*time),130,49],6,!time||abs(mass+drift-actual)<1e-6?"mint":"red");
    }
    for(const i of [0,1]){
      const d=i?1:-1,x=X(10*d*(1-time)+q[i]*time),c=i?"hot":"blue";
      const outline=[[x-14*d,121],[x+12*d,121],[x+19*d,118],[x+10*d,140],[x-10*d,140]];
      k.prism(outline,0,38,c);
      k.box([x,119,0],28,4,38,"ceramic");
      k.box([x-3*d,111,0],16,12,21,c);
      k.box([x-3*d,106,0],18,2,24,"chrome");
      k.rod([x,106,0],[x,87,0],1.1,"brass");k.ball([x,87,0],2.7,"sun");
      for(const side of [-1,1]){
        k.box([x-3*d,111,side*10.5],12,6,1,"dark");
        if(sent&&time>0)k.rod([x-d*10,135,side*18],[x-d*min(34,48*time),135,side*(18+8*time)],.9,"haze");
      }
      const points=seq(9).map(j=>[X(10*(i?j+1:j-9)),117,103]),pos=i?q[i]/10-1:q[i]/10+9;
      k.box(points[pos],18,14,15,c);
      k.rod([X(q[i]),124,17],points[pos],1,c);
      rail(k,i,i?"船 B":"船 A",pos,points);
    }
    if(sent&&!t)k.coil([234,125,0],[246,125,0],5,3,1.2,"brass");
  });

  solid("field-apparent-weight",(k,{v,q:[l,h],sent,t})=>{
    const u=[3,4,5][v],X=span=>410-15*span,H=z=>167-z*15;
    // z is the drop. Integrate dt = ds / sqrt(u² + 2gz) along the
    // cubic so a frame represents elapsed time, not horizontal travel.
    function passage(l,h,u,t){
      if(t<=0||t>=1)return t<=0?0:1;
      const inv=r=>hypot(l,6*h*r*(1-r))/sqrt(u*u+20*h*r*r*(3-2*r));
      const sum=[0];
      let last=inv(0);
      for(let i=1;i<=96;i++){
        const next=inv(i/96);
        sum.push(sum[i-1]+last+next);last=next;
      }
      const goal=t*sum[96],i=sum.findIndex(a=>a>=goal);
      return (i-1+(goal-sum[i-1])/(sum[i]-sum[i-1]))/96;
    }
    k.view(-12,17,[244,127,0],492);k.baseplate(240,219,466,155);
    const hill=(i,z)=>[X(l)+15*l*i,H(h)+15*h*i*i*(3-2*i),z];
    for(const z of [-22,22]){
      k.path([[X(l)-23,H(h),z],...along(80,p=>hill(p,z)),[433,H(0),z]],3,"chrome");
      for(const i of [0,.5,1]){
        const [x,y]=hill(i,z);
        k.rod([x,y,z],[x,213,z],3,"steel");
        foot(k,x,z,219);
      }
    }
    for(const i of seq(18))k.beam(hill(i/17,-26),hill(i/17,26),3,4,"wood");
    const at=(a,b)=>[X(a),H(b),39];
    const pad=[[10,.5],[23,.5],[23,5],[10,5]].map(([a,b])=>[...at(a,b),a-10,b*2-1]);
    k.rod(hill(0,15),at(l,h),4,"steel");k.ball(at(l,h),11,"blue");
    k.pad("頂上の位置",at(l,h),"a0",pad,{second:1});
    k.ball(hill(1,31),9,"brass");
    const r=sent?passage(l,h,u,t):0,[a,b]=hill(r,0),s=6*h*r*(1-r)/l,den=hypot(1,s);
    const pos=(i,j,z=0)=>[a+(i+s*j)/den,b+(s*i-j)/den,z];
    for(const z of [-22,22])for(const d of [-14,14]){
      disc(k,...pos(d,9,z),7,7,"rubber");disc(k,...pos(d,9,z+4),3,2,"steel");
    }
    k.beam(pos(-22,18),pos(22,18),11,49,"blue");
    k.beam(pos(-16,26),pos(16,26),5,34,"rubber");
    k.ball(pos(0,40),12,"brass");
    if(sent){
      const v2=u*u+20*h*r*r*(3-2*r);
      const force=100/den-60*h*(1-2*r)*v2/(l*l*den**3);
      k.arrow(pos(0,22,27),pos(0,22+force*.28,27),2,"glow");
      k.arrow(pos(0,22,27),[pos(0,22)[0],pos(0,22)[1]+28,27],2,"hot");
    }
  });

  solid("field-pulley-system",(k,{v,q:[p,a],sent,t})=>{
    const depth=[15,14,18][v],Y=b=>47+6.12*b;
    const P=sent?1+(p-1)*clip(t*2):p,A=sent?11+(a-11)*clip(t*2-1):a;
    // No slip at the left tangent. Downward motion turns the wheel
    // counterclockwise in the screen's downward-positive y coordinate.
    const yp=Y(P),angle=(P-A)*6.12/22;
    k.view(21,12,[240,128,0],401);
    k.box([240,11,0],299,13,80,"slate");
    // The yoke is suspended at the depth datum. Vertical guides stay
    // separate from the flexible line supporting the two hooks.
    k.box([240,234,-8],308,10,81,"dark");
    for(const s of [-1,1]){
      const x=240+s*139;
      k.rod([x,14,-29],[x,230,-29],6,"slate");
      k.rod([x,215,-29],[x,231,-29],9,"chrome");
      k.box([x,12,40],8,5,2,"brass");
      k.box([240+s*108,132,-21],14,190,6,"dark");
    }
    k.box([240,23,0],45,12,40,"dark");
    k.rod([240,17,-15],[240,yp,-15],6,"chrome");
    disc(k,240,yp,0,21,18,"slate");
    disc(k,240,yp,0,19,22,"steel");
    for(const j of seq(5)){
      const d=j*2*PI/5+angle;
      k.rod([240,yp,12],[240+17*cos(d),yp+17*sin(d),12],2,"dark");
    }
    disc(k,240,yp,0,7,46,"brass");
    k.path([[218,Y(A),0],...along(24,d=>[240-22*cos(d*PI),yp-22*sin(d*PI),0])],2.1,"blue");
    for(const i of [0,1]){
      const side=i?1:-1,x=240+side*22,rack=240+side*108,y=Y(i?24+2*P-A:A);
      const c=i?"hot":"blue";
      k.rod([rack,10,-8],[rack,230,-8],3.5,"steel");
      for(const j of seq(6))k.box([rack,Y(j*5),0],j?15:44,j?2:3,5,j?"steel":"chalk");
      if(i){
        k.box([rack,Y(depth),6],32,3,5,"glow");
        k.hoop([rack,Y(depth),5],12,1.7,"glow");
        if(!sent)continue;
        k.rod([x,yp,0],[x,y,0],2.1,c);
      }
      k.box([rack,y,0],21,14,23,c);
      k.rod([rack,y,0],[x,y,0],2.6,c);
      k.path([[x,y,0],[x,y+6,0],...along(11,h=>[x+6*cos(PI*h)*side-6*side,y+6+7*sin(PI*h),0])],1.8,"brass");
      if(!i)rail(k,1,"左フック",a-8,seq(9).map(j=>[rack,Y(8+j),13]));
    }
    k.rod([240,yp,22],[285,yp,22],2,"brass");k.ball([285,yp,22],7,"mint");
    rail(k,0,"可動軸",p,seq(7).map(j=>[285,Y(j),22]));
    const point=d=>[90,61+12*(p+d),37],stop=point(0);
    k.rod([90,50,37],[90,146,37],3.7,"steel");
    k.box(stop,30,10,16,"chalk");
    k.path([stop,[120,stop[1],37],[120,yp,37],[205,yp,37]],1.7,"steel");
    const lower=max(-p,8-a),upper=min(6-p,16-a);
    if(upper>lower){
      const pair=seq(upper-lower+1).map(i=>[...point(i+lower),p+i+lower,a-8+i+lower]);
      k.slide("全体を上下",stop,"a0",pair,{second:1});
    }
  });

  // A physical program drum sends one signed pulse per second to a cart.
  solid("field-force-time-profile",(k,{v,q:[start,end],sent,t})=>{
    const {forces,run}=kit.fieldwork.labs.get("force-time-profile").scenarios[v];
    const {time,car:x,speed,target}=run(start,end,sent&&start!==end?t:0);
    k.view(-12,23,[240,128,0],486);
    k.baseplate(240,211,454,175);
    const slot=i=>78+i*54;
    k.box([240,107,-58],406,126,10,"dark");
    k.box([240,99,-49],400,2,7,"chalk");
    for(const [i,f] of forces.entries()){
      const j=i+1,dt=clip(time-abs(j-start)),on=j>=min(start,end)&&j<=max(start,end);
      const px=slot(i),c=on?(f<0?"brass":"blue"):"steel";
      k.box([px,99-f*5,-41],38,abs(f)*10,12,c);
      if(on&&dt)k.box([px,99-5*f,-33],36*dt,2,2,"glow");
    }
    for(const d of [0,1]){
      const y=d?164:43,p=seq(7).map(j=>[slot(j),y,-23]),i=(d?end:start)-1;
      k.rod([44,y,-27],[436,y,-27],2,"steel");
      k.box(p[i],14,17,14,d?"hot":"blue");
      k.box([p[i][0],103,-30],2,108,2,d?"brass":"ray");
      rail(k,d,d?"最後の区間":"最初の区間",i,p);
    }
    const lo=min(start,end),hi=max(start,end);
    if(start!==end)k.arrow([slot(start-1),24,-40],[slot(end-1),24,-40],2,"glow");
    // Slide the entire selection without changing its duration or direction.
    const at=d=>[slot((start+end)/2-1+d),24,-20],grip=at(0);
    if(hi-lo<6){
      const linked=seq(7-hi+lo).map(i=>[...at(i+1-lo),start+i-lo,end+i-lo]);
      k.box(grip,23,11,13,"chalk");
      k.slide("区間移動",grip,"a0",linked,{second:1});
    }
    if(sent&&start!==end){
      const ref=run(end,start,t).car;
      k.path([[ref-18,180,79],[ref-18,165,79],[ref+18,165,79],[ref+18,180,79],[ref-18,180,79]],1.65,"chalk");
      for(const j of [-12,12])k.hoop([ref+j,186,79],5.5,1.7,"chalk");
    }
    for(const z of [26,60])k.rod([26,199,z],[454,199,z],3,"chrome");
    k.box([target,209,43],6,3,92,"hot");
    for(const z of [5,82])k.rod([target,208,z],[target,168,z],2,"hot");
    k.box([x,178,43],58,14,43,"mint");
    for(const z of [26,60])for(const d of [-18,18]){
      disc(k,x+d,187,z,9,7,"rubber");
      disc(k,x+d,187,z+4,4,1,"brass");
    }
    k.box([x,166,43],33,10,29,"steel");
    if(v===1)k.box([x,156,43],33,10,29,"brass");
    if(sent&&start!==end&&abs(speed)>.01)k.arrow([x,149,43],[x+5*speed,149,43],2,"glow");
  });

  solid("field-power-lab",(k,{v,q:[r,w],sent,t})=>{
    const sizes=[5,8,10,12,15],theta=sent?t*w:0,R=r*4.6;
    k.view(-16,16,[240,122,0],438);k.baseplate(240,219,417,154);
    for(const z of [-32,36]){
      k.prism([[106,214],[134,108],[170,108],[194,214]],z,9,"slate");
      disc(k,151,113,z,14,14,"brass");
    }
    disc(k,151,113,1,8,109,"steel");disc(k,151,113,2,R,44,"dark");
    for(const z of [-23,27]){
      k.hoop([151,113,z],R,4,"chrome");
      for(const j of seq(6)){
        const a=theta+j*PI/3;
        k.rod([151,113,z],[151+R*cos(a),113-R*sin(a),z],2.4,"slate");
      }
    }
    for(const n of seq(5))k.hoop([151,113,8-5*n],R,2.4,"brass");
    k.ball([151+R*cos(theta),113-R*sin(theta),31],5,"glow");
    k.rod([151,113-R,8],[435,113-R,8],2.5,"brass");
    // The drive is enlarged relative to the trolley travel ruler.
    for(let x=151+32-R*theta%32;x<226;x+=32)k.ball([x,113-R,8],3.4,"chalk");
    for(const x of [231,238])k.rod([x-3,119-R,12],[x+3,107-R,12],1.5,"chalk");
    const pts=sizes.map(a=>[151,113-4.6*a,47]);
    k.rod([151,113,47],[151,113-R,47],2,"blue");
    k.ball(pts[sizes.indexOf(r)],6,"ray");rail(k,0,"巻き胴",sizes.indexOf(r),pts);
    const y=113-R;
    k.rod([430,218,-9],[430,y,-9],4,"slate");
    for(const h of [-11,11]){
      disc(k,430,y+h,4,8,20,"steel");
      disc(k,430,y+h,15,3,2,"brass");
    }
    const reach=n=>[428-r*n,y,25],stops=seq(11).map(i=>reach(i+2));
    const pos=reach(sent?theta:w),[x]=pos;
    for(const [u] of stops)k.rod([u,y-10,13],[u,y-4,13],1,"steel");
    k.rod([x,y,10],[x,y+12,25],3,"dark");
    k.box([x,y+23,25],25,25,19,"blue");
    k.box([x,y+20,35],19,10,2,"glass");
    rail(k,1,"車両の移動距離",w-2,stops.map(([x,y,z])=>[x,y+23,z]));
    k.box([334,168,8],153,76,16,"slate");
    for(const [j,n,b,m] of [[0,r*.4,[3.2,3.6,6.4][v],7],[1,w,[12,12,9][v],13]]){
      const z=150+31*j,len=123*n/m;
      k.box([332,z,18],123,8,3,"dark");
      k.box([270.5+len/2,z,20],len,7,4,n>b+.01?"red":"glow");
      k.box([270.5+123*b/m,z,24],2,17,3,"chalk");
    }
  });

  solid("field-wind-turbine",(k,{v,q:[angle,r],sent,t})=>{
    const wind=[[9,5,7],[5,8,6],[6,5,10]][v];
    const c=rad(angle),center=[249,100,0],R=26*r;
    const pos=(d,px=0,py=0)=>[249+d*sin(c)+px*cos(c),100+py,d*cos(c)-px*sin(c)];
    const blade=(a,d,z=28)=>pos(z,d*sin(a),-d*cos(a));
    const rate=(u,i)=>abs(angle-(i-1)*60)>=90?0:.0008*r*r*(u*cos(rad(angle-(i-1)*60)))**3;
    const phi=sent?wind.reduce((s,u,i)=>s+clip(3*t-i)*sqrt(rate(u,i))*1.6,0):0;
    k.view(-18,27,[270,132,15],405);
    k.rod([249,235,0],center,11,"ceramic",5);
    column(k,249,234,0,26,6,"slate");column(k,249,240,0,96,7,"dark");
    k.rod(pos(-32),pos(22),10,"ceramic",8);k.rod(pos(20),pos(36),11,"steel",6);
    k.rod(pos(36),pos(49),6,"hot",1);
    for(const i of [0,1,2]){
      const a=phi+i*2*PI/3;
      k.rod(blade(a,7),blade(a,R*.43),3,"steel",6);
      k.rod(blade(a,R*.43),blade(a,R),6,"ceramic",1.5);
      k.ball(blade(a,R),3.6,"mint");
    }
    const arc=seq(13).map(i=>[249+94*sin(rad(-90+15*i)),228,94*cos(rad(-90+15*i))]);
    for(const p of arc)k.ball(p,2.2,"steel");
    k.path(arc,1,"slate");
    const yaw=6+angle/15;
    k.arrow([249,228,0],arc[yaw],2.6,"brass");k.ball(arc[yaw],6,"hot");
    rail(k,0,"風車の向き",yaw,arc);
    rail(k,1,"羽根",(r-1)*2,seq(5).map(i=>blade(phi,26+13*i)));
    wind.forEach((u,i)=>{
      const a=rad((i-1)*60),p=d=>[249+sin(a)*d,160,cos(a)*d];
      k.arrow(p(181),p(181-7*u),2.3,sent&&i===min(2,Math.floor(3*t))?"glow":"ray");
    });
    const peak=[3,2,4][v],power=wind.map(rate);
    const strongest=power.indexOf(max(...power));
    k.box([411,134,-61],105,177,10,"dark");
    k.rod([360,201-21*peak,-47],[461,201-21*peak,-47],1.4,"chalk");
    wind.forEach((u,i)=>{
      const x=382+30*i,kw=rate(u,i),c=kw/(r*r);
      const levels=seq(5).map(j=>[x,201-21*c*(1+j*.5)**2,-46]);
      const y=201-21*kw,f=sent?clip(3*t-i):0;
      k.box([x,201,-51],21,2,4,"steel");
      if(kw>0)k.box([x,201-10.5*kw,-53],17,21*kw,3,"blue");
      if(f*kw>0)k.box([x,201-10.5*kw*f,-50],16,21*kw*f,3,kw>peak?"red":"glow");
      if(i===strongest&&c>=.12){
        k.ball([x,y,-46],4,"brass");
        rail(k,1,"出力で羽根を選択",(r-1)*2,levels);
      }
    });
  });

  solid("field-vertical-circle",(k,{v,q:[deg,u],sent,t})=>{
    const goal=[.5,-.32,1.6][v],a=rad(deg),r=1.6;
    const vAt=z=>sqrt(u*u-20*r*(1-cos(z)));
    const map=(x,y,z=0)=>[141+x*44,117-y*44,z],polar=(a,z=0)=>map(r*sin(a),-r*cos(a),z);
    const [base,hook]=[map(0,0),polar(a)];
    k.view(-11,11,[240,126,0],453);
    k.baseplate(240,225,440,129);
    k.rod([141,224,-38],[141,117,-38],5,"steel");
    k.rod([141,117,-38],base,5,"brass");
    k.hoop([141,117,-21],r*44,2,"slate");
    k.path(seq(31).map(j=>polar(rad(10+2*j),-17)),3,"brass");
    const stops=seq(13).map(j=>polar(rad(10+5*j),-17));
    k.ball(stops[(deg-10)/5],6,"hot");rail(k,0,"糸が緩む位置",(deg-10)/5,stops);
    // The spring drives a tangential launch at the low point.
    const plunger=i=>[132-4.4*(i+6),187,0],face=plunger(u-6);
    k.box([85,203,0],107,6,37,"steel");
    k.box([36,187,0],9,31,37,"slate");
    k.coil([41,187,0],face,9,7,1.6,"copper");
    k.rod([36,187,0],[133,187,0],2,"chrome");
    for(const j of seq(6))k.box([plunger(j)[0],200,18],1.6,6,2,j===u-6?"glow":"chalk");
    k.box(face,5,25,23,"blue");
    k.rod(face,[face[0],187,24],3,"steel");
    k.ball([face[0],187,24],6,"blue");
    rail(k,1,"圧縮ばね",u-6,seq(6).map(j=>[plunger(j)[0],187,24]));
    if(!sent||t<=.42){
      const w=.156*vAt(a);
      k.arrow(hook,map(r*sin(a)+w*cos(a),-r*cos(a)+w*sin(a)),2,"mint");
    }
    const [gx,gy]=map(4,goal);
    k.rod([gx,225,-27],[gx,gy-21,-27],4,"steel");
    for(const d of [-1,1]){
      k.box([gx,gy+11*d,0],12,10,54,"mint");
      k.box([gx,gy+11*d,27],5,5,2,"dark");
    }
    k.rod([gx,gy-6,0],[gx,gy+6,0],.9,"glow");
    if(!sent||t<.42){
      let z=a;
      if(sent){
        const dt=seq(30).map(i=>1/vAt(a*(i+.5)/30));
        let left=t/.42*dt.reduce((s,q)=>s+q,0),j=0;
        while(j<29&&left>dt[j])left-=dt[j++];
        z=a*(j+left/dt[j])/30;
      }
      k.rod(base,polar(z),1.6,"chalk");
      k.ball(polar(z),6,"blue");
    }else{
      const vx=vAt(a)*cos(a),vy=vAt(a)*sin(a),dt=(4-r*sin(a))*(t-.42)/(.58*vx);
      const trail=along(80,p=>map(r*sin(a)+vx*p*dt,-r*cos(a)+vy*p*dt-5*(p*dt)**2));
      let section=[];
      function end(){if(section.length>1)k.path(section,1.4,"ray");section=[];}
      for(const p of trail)if(p[1]>8&&p[1]<222)section.push(p);else end();
      end();
      const last=trail.at(-1);
      if(last[1]>=8&&last[1]<=222)k.ball(last,5,"blue");
      else k.arrow([last[0],last[1]<8?32:196,0],[last[0],last[1]<8?8:218,0],2,"ray");
      k.ball(hook,3,"sun");
    }
    k.ball(base,6,"brass");
  });

  solid("field-satellite-orbit",(k,{v,q:[r,d],sent,t})=>{
    const orbits=[10541,12770,16733,20270,26562,32177,34806,42164];
    const first=[2,5,9][v],gap=[8,12,24][v],index=orbits.indexOf(r),R=75+index*13;
    const h=sent?first*clip(2*t)+gap*clip(2*t-1):0;
    const earth=rad(15*h),offset=rad(15*h*(42164/r)**1.5);
    const place=(a,l,y=121)=>[240+l*cos(a),y,-l*sin(a)];
    k.view(-17,56,[240,114,0],445);
    k.ball([240,121,0],44,"blue");
    k.ball([240,121,0],47,"glass");
    // The angular index follows the fixed reference frame. Only the
    // station, meridians and satellite rotate in the time replay.
    for(let i=0;i<24;i++){
      const a=PI*i/12;
      k.rod(place(a,172),place(a,i%3===0?181:176),1.3,i%3===0?"chalk":"steel");
    }
    for(const phi of [-.76,0,.76])k.hoop([240,121+44*sin(phi),0],44*cos(phi),.8,"ray",[0,1,0]);
    for(const a of [0,PI/3,2*PI/3])k.hoop([240,121,0],44,.65,"steel",[cos(a+earth),0,-sin(a+earth)]);
    k.rod([240,56,0],[240,184,0],1,"steel");
    k.ball(place(earth,46),7,"hot");k.rod(place(earth,45),place(earth,183),1.85,"sun");
    for(let i=0;i<8;i++)k.hoop([240,121,0],75+13*i,i===index?2.1:.86,i===index?"ray":"steel",[0,1,0]);
    const stops=seq(24).map(j=>place(rad(15*j-180)+offset,R));
    const j=round((d+180)/15),[x,y,z]=stops[j];
    k.box([x,y,z],16,16,14,"brass");
    k.rod([x-27,y,z],[x+27,y,z],1.6,"steel");
    k.hoop([x,y-9,z],5,1,"chrome",[0,1,0]);
    k.ball([x,y-9,z],4,"ceramic",1.4,4);
    for(const s of [-1,1]){
      k.box([x+s*18,y,z],18,3,17,"blue");
      for(const a of [13,18,23])k.box([x+s*a,y-2,z],1,1,14,"steel");
    }
    const ruler=seq(8).map(i=>[83+i*45,125,197]);
    k.rod(ruler[0],ruler[7],2,"steel");
    for(const p of ruler)k.ball(p,3,"steel");
    k.box(ruler[index],14,15,18,"blue");
    rail(k,0,"軌道半径",index,ruler);rail(k,1,"衛星の方位",j,stops);
    const strip=f=>[83+315*f,133,232];
    k.box([240,141,232],351,12,26,"dark");
    k.rod(strip(0),strip(1),1.8,"steel");
    for(const f of [first/(first+gap),1])k.hoop(strip(f),10,1.7,"chalk",[0,1,0]);
    if(sent){
      const {events,over}=kit.fieldwork.labs.get("satellite-orbit").scenarios[v].history(r,d,h);
      if(over&&h>0)k.rod(strip(0),strip(h/(first+gap)),3,"glow");
      for(const f of events)k.ball(strip(f),5,"glow");
    }
  });

  solid("field-torsion-pendulum",(k,{v,q:[p,q,d],sent,t})=>{
    const [period,alpha,a,b]=[[12,40,2,4],[3,-40,.75,2.5],[9,60,3,7.5]][v];
    k.view(8,36,[240,144,8],441);k.baseplate(240,217,433,182);
    for(const i of [0,1]){
      const x=i?341:139,angle=i?q:p,u=sent?alpha*cos(2*PI*min(b*t,i?b:a)/period):angle;
      const loc=(d,r,y=153)=>[x+sin(rad(d))*r,y,-cos(rad(d))*r];
      const side=x+(i?75:-75);
      k.rod([side,217,15],[side,49,15],3,"steel");
      k.rod([side,49,15],[x,49,0],3,"steel");
      k.rod([x,49,0],[x,156,0],1.1,"brass");
      column(k,x,160,0,52,11,"dark");
      k.hoop([x,154,0],51,1,"steel",[0,1,0]);
      const stops=seq(13).map(j=>loc(-60+j*10,78,154));
      k.path(stops,2,"slate");
      for(const h of seq(13))k.rod(stops[h],loc(-60+h*10,72,154),1.15,"steel");
      k.rod([x,152,0],loc(angle,78),2,i?"hot":"blue");
      k.ball(stops[6+angle/10],6,i?"hot":"blue");
      if(sent)k.arrow([x,147,0],loc(u,71,147),2.3,"glow");
      k.box([x,151,0],15,8,16,"brass");
      rail(k,i,i?"2 枚目":"1 枚目",6+angle/10,stops);
    }
    // Mount the phase display at the front edge, below the swept arcs.
    // At ±60° the pointers are nearest to the dial, never behind it.
    const aMax=abs(alpha),cy=160,z=84;
    const pos=(q,d)=>[240+41*q/aMax,cy-41*d*sqrt(max(0,1-(q/aMax)**2)),z];
    k.rod([240,216,z-11],[240,cy,z-11],4,"steel");
    disc(k,240,cy,z-8,43,7,"dark");k.hoop([240,cy,z-3],41,2,"steel",[0,0,1]);
    k.rod([199,cy,z-3],[281,cy,z-3],1.15,"steel");
    k.arrow([225,cy-52,z-3],[255,cy-52,z-3],1.8,"chalk");
    k.arrow([255,cy+51,z-3],[225,cy+51,z-3],1.8,"chalk");
    // The same angle occurs twice on the phase circle. The endpoints
    // have zero instantaneous speed and use one stop each.
    const ticks=seq(2*aMax/10+1).map(i=>10*i-aMax);
    const track=[];
    for(const j of [1,-1]){
      const arc=j===1?ticks:ticks.slice(1,-1).reverse();
      for(const value of arc){
        const p=pos(value,j);
        k.ball(p,1.7,"steel");
        track.push([...p,j===1?0:1,(value+60)/10]);
      }
    }
    track.push(track[0]);
    if(abs(q)<aMax)k.rod(pos(q,1),pos(q,-1),1.2,"brass");
    k.ball(pos(q,d),5.5,"sun");
    k.slide("位相円",pos(q,d),"a2",track,{second:1});
    if(sent){
      const w=b*t*2*PI/period,u=240+41*alpha/aMax*cos(w),h=cy+41*alpha/aMax*sin(w);
      k.rod([240,cy,z+1],[u,h,z+1],1.5,"glow");
      k.ball([u,h,z+1],4,"glow");
    }
  });

  solid("field-gas",(k,{v,q:[z,temp],sent,t})=>{
    const [s,b,cap]=[[.4,9,136],[.5,-6,160],[.25,12,90]][v];
    const rate=sent?clip(2*t-1):1;
    const raw=s*temp+b,reading=raw-z*rate;
    k.view(-18,16,[240,126,0],435);k.baseplate(240,219,438,159);
    const x=150;
    column(k,x,201,0,65,31,"slate");
    for(const y of [183,79])column(k,x,y,0,63,8,"steel");
    column(k,x,130,0,58,97,"glass");
    column(k,x,185,0,61,4,temp<300?"blue":temp>350?"red":"brass");
    const bounce=h=>1-abs(2-(h%4));
    for(const i of seq(22)){
      const dir=i*2.4,speed=(1+.12*(i%6))*sqrt(temp/300);
      const step=sent?8*t*speed:0;
      const d=49*bounce(3.71*i+step);
      k.ball([x+d*cos(dir),131+40*bounce(1.83*i+step*.7),d*sin(dir)],4,i%2?"sun":"ray");
    }
    k.path([[x,76,0],[x,56,0],[186,56,0],[186,48,0],[254,48,0],[254,95,0],[291,95,0]],5,"brass");
    k.stand(328,94,-16,218);
    disc(k,328,94,0,62,34,"dark");disc(k,328,94,18,58,6,"slate");
    k.hoop([328,94,23],59,3,"chrome");
    const hand=(p,r)=>[328+r*sin(rad(1.2*p-120)),94-r*cos(rad(1.2*p-120)),25];
    for(const j of seq(21))k.rod(hand(10*j,j%5?50:44),hand(10*j,55),1,"chalk");
    k.rod([328,94,25],hand(raw,52),1.6,"chalk");
    k.arrow([328,94,27],hand(reading,44),2,"hot");
    k.rod(hand(cap,48),hand(cap,59),2.8,"glow");disc(k,328,94,27,5,4,"steel");
    const tick=i=>[328+31*sin(rad(-117+26*i)),185-29*cos(rad(-117+26*i)),44];
    disc(k,328,185,30,33,17,"steel");disc(k,328,185,40,27,6,"blue");
    const ring=seq(10).map(tick),at=ring[(z+12)/3];
    for(const t of ring)k.ball(t,2,"chalk");
    k.rod([328,185,44],at,2,"chrome");k.ball(at,4,"sun");
    rail(k,0,"補正ダイヤル",(z+12)/3,ring);
    const heat=seq(15).map(i=>[52,189-10*i,48]);
    k.rod(heat[0],heat[14],4,"steel");
    k.box(heat[(temp-260)/10],22,13,22,"hot");
    rail(k,1,"温度",(temp-260)/10,heat);
  });

  solid("field-heat-engine-principle",(k,{q:[V,P,dir],sent,t})=>{
    const points=[[2,100],[2,P],[V,P],[V,100],[2,100]];
    if(dir<0)points.reverse();
    const i=min(3,Math.floor(t*4)),f=4*t-i;
    const stage=j=>points[i][j]+(points[i+1][j]-points[i][j])*f;
    const volume=sent?stage(0):V,pressure=sent?stage(1):P;
    const top=l=>207-17*l;
    k.view(-21,17,[240,126,0],447);k.baseplate(240,220,440,155);
    const x=158,h=top(volume);
    column(k,x,211,0,64,11,"steel");
    column(k,x,127,0,58,162,"glass");
    column(k,x,(207+h)/2,0,54,207-h,pressure>145?"water":"haze");
    column(k,x,h-6,0,55,12,"chrome");
    k.hoop([x,h-4,0],56,2,"rubber",[0,1,0]);
    k.rod([x,h-12,0],[x,h-49,0],6,"steel");
    column(k,x,h-49,0,35,5,"brass");
    const posts=seq(6).map(i=>[64,top(3+i),0]);
    k.stand(64,43,0,218);k.box(posts[V-3],25,10,20,"hot");
    k.rod(posts[V-3],[100,top(V),0],1.6,"brass");
    rail(k,0,"体積の上限",V-3,posts);
    k.box([331,132,-8],143,167,23,"slate");
    control(k,1,"高圧側の値",(P-120)/10,9,330,108,11,47,-85,170);
    const hand=a=>[330+34*sin(rad((a-120)*2.125-85)),108-34*cos(rad((a-120)*2.125-85)),26];
    if(sent)k.arrow([330,108,27],hand(pressure),2,"glow");
    const z=dir===1?0:1;
    disc(k,330,184,14,25,7,"dark");
    k.hoop([330,184,21],23,2.6,"chrome");
    const spoke=a=>[330+21*sin(a),184-21*cos(a),22];
    const spin=dir*(sent?2*PI*t:0);
    for(const n of seq(4))k.rod([330,184,21],spoke(spin+n*PI/2),1.7,"steel");
    const stops=seq(11).map(i=>[...spoke((5-i)*PI/10),i<5?0:1,0]);
    const peg=stops[z*10].slice(0,3);
    k.rod(peg,[peg[0],peg[1],40],4,"brass");
    k.ball(peg,5,"mint");k.slide("サイクルの向き",peg,"a2",stops);
    for(const d of [-23,23])k.arrow([x+d,h-76,0],[x+d,h-76+pressure*.115,0],1.7,"sun");
  });

  solid("field-density-lab",(k,{v,q:[slot,density],sent,t})=>{
    const cut=!sent||t>=.5;
    k.view(16,47,[240,133,0],414);
    const x=i=>76+i*52,z=j=>52*(j-1);
    k.box([154,174,0],235,13,184,"slate");
    k.box([154,199,0],191,31,142,"dark");
    for(const d of [-1,1]){
      k.box([154,162,d*84],230,21,5,"steel");
      k.box([154+d*111,162,0],5,21,170,"steel");
    }
    const colors=["ceramic","slate","steel","brass"],i=[2.5,4,6,8].indexOf(density);
    for(const j of seq(12)){
      const px=x(j%4),pz=z(Math.floor(j/4));
      if(slot===j&&cut){
        k.box([px,166,pz],45,2,45,"dark");
        k.hoop([px,162,pz],13,2.2,"sun",[0,1,0]);
      }else k.box([px,142,pz],49,49,49,colors[i]);
    }
    // A tenfold magnifier on the fulcrum. Dragging it to the
    // opposite side reconstructs the missing cube's moment.
    const f=sent?clip((t-.5)*3):1;
    const pivot=(a,b,r=1)=>[154+(154-x(a))*10/11*r,104,-z(b)*10/11*r];
    const matrix=[[0,0],[3,0],[3,2],[0,2]].map(([a,b])=>[...pivot(a,b),a,b]);
    const p=pivot(slot%4,Math.floor(slot/4),f);
    k.box([154,112,0],224,4,164,"glass");
    k.rod([154,108,-14],[154,108,14],1.2,"chalk");k.rod([140,108,0],[168,108,0],1.2,"chalk");
    if(f>.02)k.rod([154,105,0],p,1.6,"glow");
    k.hoop(p,13,2.6,"glow",[0,1,0]);k.ball(p,4.5,"glow");
    k.pad("支点",p,"a0",matrix,{columns:4});
    const rho=[2.5,6,8][v],tilt=16*Math.tanh((density-rho)*.6)*(sent?clip(2*t-1):0);
    k.box([370,173,-32],162,13,77,"slate");
    column(k,370,122,-32,6,91,"brass");
    k.rod([313,79+tilt,-32],[427,79-tilt,-32],3.5,"steel");
    disc(k,370,79,-32,8,16,"brass");
    for(const j of [-1,1]){
      const X=370+57*j,Y=79-j*tilt;
      for(const a of [-1,1])k.rod([X,Y,-32],[X+24*a,Y+47,-32],1.3,"steel");
      column(k,X,Y+47,-32,28,5,"brass");
      k.box([X,Y+32,-32],27,24,27,j<0?colors[i]:"dark");
    }
    k.box([370,165,61],172,12,49,"dark");
    const rack=seq(4).map(j=>[307+42*j,139,61]);
    for(const [j,p] of rack.entries()){
      k.box(p,32,32,32,colors[j]);k.box([p[0],157,61],38,3,38,i===j?"sun":"slate");
      if(i===j)k.hoop([p[0],121,61],12,2,"glow",[0,1,0]);
    }
    rail(k,1,"材料",i,rack);
  });

  solid("field-brownian-diffusion",(k,{v,q:[drift,D],sent,t})=>{
    // Four lanes show the measured end points. They do not trace paths
    // between the two photographs.
    const [sec,obs]=[[1,[0,-6,2,-4]],[2,[0,4,2,-2]],[1,[7,2,-1,4]]][v];
    const rates=[.5,1,1.25,2,2.5,3,4,4.25,5];
    const shift=sent?drift*clip(t/.6):0,x=n=>240+n*18,ref=x(drift-shift);
    k.view(-7,51,[240,142,0],495);
    k.baseplate(240,157,461,271);
    k.box([240,137,0],423,29,226,"glass");
    for(const i of seq(11)){
      const X=x(2*i-10);
      k.box([X,122,-92],2,1,15,"steel");
    }
    for(const [i,y] of obs.entries()){
      const z=-64+i*36;
      k.rod([40,142,z],[440,142,z],8,"haze");
      k.rod([ref,141,z],[x(y-shift),141,z],2,"glow");
      k.ball([x(y-shift),141,z],7,"mint");
    }
    const ruler=seq(9).map(j=>[x(j-4-shift),112,-89]);
    k.rod(ruler[0],ruler[8],2,"steel");
    k.rod([ref,116,-89],[ref,116,70],1.7,"sun");
    k.box(ruler[drift+4],21,14,21,"brass");
    rail(k,0,"ドリフト",drift+4,ruler);
    const aperture=rate=>18*sqrt(2*rate*sec);
    const a=aperture(D);
    for(const sign of [-1,1]){
      k.box([ref+sign*a/2,115,88],a,5,7,"violet");
      k.box([ref+sign*a,112,88],10,14,35,"violet");
    }
    if(sent&&t>.6){
      const h=18*sqrt(obs.reduce((s,y)=>s+(y-drift)**2,0)/4)*(t-.6)/.4;
      k.rod([ref-h,109,88],[ref+h,109,88],2.5,"glow");
    }
    rail(k,1,"拡散枠",rates.indexOf(D),rates.map(r=>[ref+aperture(r),112,88]));
  });

  solid("field-standing-wave",(k,{v,q:[len,closed,mic],sent,t})=>{
    const X=u=>45+5.5*u,end=X(len),plate=(l,c)=>[X(l)+18,c?109:29,0];
    const order=t>=.5?(v===2?2:1):0,n=(1+order*(1+closed))/(1+closed);
    k.view(21,14,[233,112,0],476);k.baseplate(236,214,438,148);
    for(const x of [61,end-15]){
      foot(k,x,0,214);
      k.rod([x,207,0],[x,140,0],4,"steel");
      k.hoop([x,109,0],36,3,"brass",[1,0,0]);
    }
    k.rod([45,109,0],[end,109,0],34,"glass");
    for(const x of [45,end])k.hoop([x,109,0],34,2.8,"chrome",[1,0,0]);
    k.rod([45,181,42],[380,181,42],3.6,"steel");
    for(const j of seq(31))k.box([X(j*2),180,42],1.5,3,j%5===0?22:11,"chalk");
    k.rod([end+13,27,-23],[end+13,207,-23],3,"brass");
    k.box([end+13,208,-23],26,10,32,"slate");
    const [,y]=plate(len,closed);
    k.box([end+13,y,-23],10,11,10,"steel");
    k.rod([end+13,y,-23],[end+13,y,0],2.6,"steel");
    k.rod([end+1,y,0],[end+9,y,0],33,"brass");
    k.rod([end+9,y,0],[end+18,y,0],6,"steel");
    k.ball([end+18,y,0],8,"hot");
    const corners=[[18,0],[60,0],[60,1],[18,1]].map(([l,c])=>[...plate(l,c),(l-18)/2,c]);
    k.pad("管長と栓",plate(len,closed),"a0",corners,{second:1});
    const sensor=m=>[X(m),180,52],x=X(mic);
    k.box(sensor(mic),20,16,31,"blue");
    const probe=mic<len?109:156;
    k.path([[x,180,52],[x,probe,52],[x,probe,7]],2.6,"chrome");
    disc(k,x,probe,5,7.5,12,"dark");
    disc(k,x,probe,12,6.5,2,"blue");
    rail(k,2,"マイク",mic/2-1,seq(24).map(i=>sensor(2*(i+1))));
    // A peak-hold meter keeps the first reading when we change the
    // driving frequency. Engraved stripes count peaks, not harmonics.
    k.box([432,137,4],51,142,25,"slate");
    for(const j of [0,1]){
      const x=421+22*j,i=j?(v===2?2:1):0,mode=(1+i*(1+closed))/(1+closed);
      const h=sent&&mic<len&&(!j||t>=.5)?abs(sin(PI*mode*mic/len)):0;
      k.box([x,143,18],19,116,4,"dark");
      for(let s=0;s<=i;s++)k.box([x+5*s-2.5*i,76,18],3,8,3,"chalk");
      for(const r of seq(10))k.box([x,192-10.6*r,21],14,7,3,h>r*.1+.05?j?"sun":"glow":"steel");
      if(!j)k.box([x,112.5,23],19,1.5,1,"chalk");
    }
    if(sent){
      const at=(u,f)=>[X(u*len),109-28*f*sin(PI*n*u),0];
      for(const f of [-1,1])k.path(along(78,u=>at(u,f)),.94,"steel");
      k.path(along(78,u=>at(u,cos(8*PI*t))),2.5,"glow");
      for(let j=0;j<=n;j++)k.ball(at(j/n,0),3.9,"chalk");
    }
  });

  solid("field-reflection-boundary",(k,{v,q:[p,h,j,d],sent,t})=>{
    const [la,lb,fa,fb,a]=[[10,9,-1,1,[1,-2,2]],[11,8.5,1,1,[-2,1,-1]],[9,5.5,-1,-1,[2,1,-2]]][v];
    const b=[p,h,j],T=sent?t*1.68:0;
    const train=(s,u)=>s.reduce((sum,n,i)=>{
      const d=(u-.06-.12*i)/.052;
      return sum+(abs(d)<1?n*(1+cos(PI*d))*.5:0);
    },0);
    k.view(-12,22,[239,119,0],479);k.baseplate(239,213,442,223);
    for(const route of [0,1]){
      const l=route?lb:la,flip=route?fb:fa,n=route?b:a,now=T-(route?d/1000:0);
      const y=route?105:68,z=route?2:-77,c=route?"hot":"blue",end=63+l*23;
      k.box([45,(y+209)/2,z],28,229-y,33,"slate");
      k.rod([51,y,z],[63,y,z],13,"chrome");
      const wave=x=>sent?train(n,now-x/20)+flip*train(n,now-(2*l-x)/20):0;
      const at=u=>[63+l*u*23,y-8*wave(l*u),z];
      k.rod([end,y-38,z],[end,205,z],3,"chrome");foot(k,end,z,213);
      k.path(along(122,at),2.1,c);
      if(flip<0)k.box(at(1),15,14,18,c);
      else k.hoop(at(1),7,3,"brass",[0,1,0]);
      for(let i=0;i<3;i++)disc(k,40+i*5,y+27-2*n[i],z+18,2,2,c);
    }
    k.box([381,74,-67],127,88,15,"dark");
    k.box([381,147,-67],23,117,14,"steel");
    k.rod([324,74,-57],[438,74,-57],1,"steel");
    if(sent)k.path(along(176,r=>{
      const u=T*r;
      return [324+114*u/1.68,74-8*(fa*train(a,u-la/10)+fb*train(b,u-d/1000-lb/10)),-54];
    }),1.7,"glow");
    k.box([158,168,73],242,81,14,"dark");
    const pegs=b.map((n,i)=>{
      const x=76+82*i,pts=seq(5).map(m=>[x,195-14*m,90]);
      k.rod([x,135,83],[x,199,83],3,"steel");
      for(let m=0;m<5;m++)k.box([x-17,pts[m][1],82],m===2?17:9,2,3,"chalk");
      const peg=pts[n+2];
      disc(k,...peg,8,18,"brass");disc(k,x,peg[1],101,6,5,"hot");
      rail(k,i,["B₁","B₂","B₃"][i],n+2,pts);
      return [x,peg[1],102];
    });
    k.path(pegs,2,"sun");
    k.box([376,161,64],103,100,25,"slate");
    control(k,3,"時間差",round(d/50),9,376,161,84,42);
  });

  solid("field-sound-vacuum",(k,{v,q:[a,b,lift],sent,t})=>{
    const pts=[[0,0],[12,0],[0,6],[12,6]],pos=(x,y,h=158)=>[63+x*29,h,87-y*29];
    const radius=13*t;
    k.view(11,45,[237,118,0],464);
    k.box([237,170,0],378,16,203,"steel");
    k.box([237,159,0],358,6,183,"slate");
    for(const x of seq(13))k.rod(pos(x,0),pos(x,6),2.3,"steel");
    for(const y of seq(7))k.rod(pos(0,y),pos(12,y),2.3,"steel");
    for(const [i,[x,y]] of pts.entries()){
      const [u,,z]=pos(x,y),up=lift!==0&&i===lift;
      const hit=sent&&hypot(x-a,y-b)<=radius&&!up;
      k.box([u,183,z],25,18,25,"rubber");
      k.rod([u,34,z],[u,up?76:130,z],3,"steel");
      const end=up?101:155;
      column(k,u,end-14,z,12,26,hit?"glow":up?"dark":"blue");
      column(k,u,end-2,z,10,4,"chrome");
      k.box([u,29,z],31,13,31,"slate");
      if(i>=2){
        const stops=[[u,130,z,0,0],[u,76,z,i-1,0]];
        const grab=stops[up?1:0].slice(0,3);
        k.ball(grab,6,up?"hot":"chalk");
        k.slide(i===2?"Cを上げる":"Dを上げる",grab,"a2",stops);
      }
    }
    k.box([237,24,0],387,7,205,"glass");
    if(sent&&radius>0){
      let strip=[];
      const end=()=>{if(strip.length>=2)k.path(strip,2.6,"glow");strip=[];};
      for(const j of seq(161)){
        const x=a+radius*cos(PI*j/80),y=b+radius*sin(PI*j/80);
        if(x>=0&&x<=12&&y>=0&&y<=6)strip.push(pos(x,y,151));else end();
      }
      end();
    }
    k.ball(pos(a,b,146),9,"hot");
    const pad=[[1,1],[11,1],[11,5],[1,5]].map(([x,y])=>[...pos(x,y,146),x-1,y-1]);
    k.pad("衝突点",pos(a,b,146),"a0",pad,{second:1});
    if(sent){
      const {arcs}=kit.fieldwork.labs.get("sound-vacuum").scenarios[v];
      for(const [i,arc] of arcs.entries()){
        const [x,y]=arc[0];
        if(radius>=hypot(x-i*12,y))k.path(arc.map(([a,b])=>pos(a,b,153)),1.3,"chalk");
      }
    }
  });

  solid("field-dispersion",(k,{v,q:[a,b],sent,t})=>{
    const [r,blue]=[[1,-8],[-7,2],[-2,-5]][v];
    const f=sent?clip(2*t):0,g=sent?clip(2*t-1):0;
    k.view(20,18,[240,120,0],491);k.baseplate(240,214,462,195);
    for(const j of [0,1]){
      const y=j?155:61,n=j?b:a,s=j?g:f;
      k.rod([37,y,0],[241,y,0],7,"steel");
      k.rod([50,y,0],[224,y,0],27,"slate");
      for(const x of [50,224])k.rod([x-3,y,0],[x+3,y,0],39,"dark");
      if(n>0){
        k.coil([58,y,0],[58+26*n,y,0],31,n,2.8,"brass");
        if(s>0)k.coil([58,y,0],[58+26*n*s,y,0],31,n*s,3.1,"glow");
      }
      const row=seq(7).map(i=>[58+26*i,y,38]);
      k.rod(row[0],row[6],1.6,"steel");
      k.box(row[n],13,25,19,"hot");
      rail(k,j,j?"光ファイバー環 Ⅱ":"光ファイバー環 Ⅰ",n,row);
    }
    for(const x of [37,241])k.rod([x,214,-38],[x,60,-38],4,"steel");
    for(const y of [61,155])for(const x of [37,241])k.rod([x,y,-38],[x,y,0],4,"steel");
    k.box([358,134,-13],164,156,18,"dark");
    k.box([358,133,0],2,146,2,"steel");
    [r+2*a*f-b*g,0,blue-a*f+2*b*g].forEach((dt,i)=>{
      const y=87+i*45,c=["laser","glow","ray"][i];
      k.rod([281,y,5],[435,y,5],1,"steel");
      k.ball([358+dt*4,y,5],5,c,14,5);
      if(i!==1){
        const q=i===0?a:b;
        const stops=seq(7).map(n=>[358+4*(i===0?r+2*n-b:blue-a+2*n),y,10]);
        k.hoop(stops[q],9,1.7,c,[0,0,1]);
        rail(k,i/2,i===0?"赤の到着時刻":"青の到着時刻",q,stops);
      }
    });
  });

  solid("field-rgb-color-mixing",(k,{v,q:[x,d,b],sent,t})=>{
    const lights=[-4,0,4],sites=[-6,-4,-2,0,2,4,6];
    const blocked=(s,w,u,h,r)=>abs(s+(w-s)*h/16-u)<r/2;
    const mix=(w,...q)=>lights.map((s,i)=>blocked(s,w,...q)?"":"RGB"[i]).join("");
    const goal=[[-1.5,4,2.5],[1,8,4.5],[-.5,12,3.5]][v];
    const material=code=>code?"additive"+code:"dark";
    const X=n=>240+30*n,ray=(s,w,f)=>[X(s+(w-s)*f),48+110*f,-108+203*f];
    const plate=(u,h)=>ray(u,u,h/16);
    k.view(11,33,[240,139,5],502);k.baseplate(240,207,455,286);
    for(const u of [35,445]){
      k.rod([u,203,-108],[u,38,-108],4,"steel");
      k.rod([u,76,-57.25],[u,131,44.25],3,"steel");
      k.rod([u,203,95],[u,158,95],4,"steel");
      k.rod([u,203,44.25],[u,131,44.25],3,"steel");
    }
    k.rod([35,48,-108],[445,48,-108],4,"steel");
    k.box([240,166,96],432,12,28,"ceramic");
    k.box([240,189,121],432,16,25,"dark");
    for(const [i,s] of lights.entries()){
      const c=material("RGB"[i]),p=ray(s,s,0);
      k.rod([X(s),38,-131],p,13,"slate",17);
      k.ball(p,13,c);
      if(sent&&t>0)for(const w of sites){
        const f=blocked(s,w,x,d,b)?min(d/16,t):t;
        k.rod(p,ray(s,w,f),1.4,c);
      }
    }
    for(const w of sites){
      k.box([X(w),158,96],49,8,25,sent&&t>=1?material(mix(w,x,d,b)):"slate");
      k.box([X(w),183,125],48,12,21,material(mix(w,...goal)));
    }
    const [cx,cy,cz]=plate(x,d);
    k.rod([35,cy+15,cz],[445,cy+15,cz],2.7,"steel");
    k.box([cx,cy+15,cz],25,12,20,"blue");
    k.box([cx,cy,cz],b*30,22,4,"dark");
    k.box([cx,cy-12,cz],b*30,3,6,"chrome");
    disc(k,cx,cy,cz+6,6,8,"blue");
    const pad=[[-3,4],[3,4],[3,12],[-3,12]].map(([u,h])=>[...plate(u,h),(u+3)*2,(h-4)/4]);
    k.pad("板の位置と奥行き",plate(x,d),"a0",pad,{second:1});
    const grip=(w,s)=>[cx+s*(w*15+19),cy,cz+6];
    for(const s of [-1,1]){
      k.rod([cx+s*b*15,cy,cz],grip(b,s),2.7,"brass");
      k.ball(grip(b,s),7,"sun");
    }
    rail(k,2,"伸縮ハンドル",round(b-.5),seq(5).map(i=>grip(.5+i,1)));
  });

  solid("field-lens-focal-measurement",(k,{v,q:[d,a],sent,t})=>{
    const [u,h,f]=[[36,9,-18],[24,6,-12],[30,10,-20]][v];
    const depth=u*f/(f-u),height=h*depth/u;
    const X=d=>300-6*d,Y=a=>112-6*a;
    k.view(19,11,[244,125,0],486);k.baseplate(240,213,460,177);
    k.rod([53,112,0],[447,112,0],.8,"steel");
    k.rod([155,150,64],[317,150,64],3,"steel");
    for(const n of seq(10))k.box([X(2+2*n),149,64],2,5,15,"chalk");
    for(const x of [X(u),300,438]){
      foot(k,x,0,213);k.rod([x,209,0],[x,x===300?178:112,0],4,"steel");
    }
    const lens=along(14,z=>[65*z,4+10*z*z]);
    k.lathe([300,112,0],[...lens.map(([r,x])=>[r,-x]),...lens.reverse()],"glass",[1,0,0]);
    for(const s of [-1,1])k.hoop([300+s*14,112,0],65,2.3,"steel",[1,0,0]);
    k.arrow([X(u),112,0],[X(u),Y(h),0],2.3,"ray");
    k.box([X(d),149,64],14,14,22,"brass");
    k.rod([X(d),150,64],[X(d),112,64],2.2,"steel");
    k.rod([X(d),112,64],[X(d),Y(a),64],2,"brass");
    k.ball([X(d),Y(a),64],4,"sun");
    const eye=sent?54+t*116:112;
    k.rod([438,112,0],[438,54,0],2,"steel");
    k.rod([447,eye,0],[447,eye,64],3,"steel");
    for(const z of [0,64]){
      k.rod([438,eye,z],[456,eye,z],10,"ceramic");
      k.rod([433,eye,z],[438,eye,z],6,"dark");
    }
    if(sent){
      const at=Y(height)+(eye-Y(height))*6*depth/(138+6*depth);
      k.path([[X(u),Y(h),0],[300,at,0],[438,eye,0]],1.6,"glow");
      for(const j of seq(6)){
        const p=x=>[X(depth*(1-x)),Y(height)+(at-Y(height))*x,0];
        k.rod(p(j/6),p((j+.5)/6),1.2,"glow");
      }
    }
    // The comparison tip is in the unobstructed neighbouring sight line.
    k.rod([X(d),Y(a),64],[438,eye,64],.8,"sun");
    const {offset}=kit.fieldwork.labs.get("lens-focal-measurement").scenarios[v];
    for(const [j,e] of [54,eye].entries()){
      const x=74+59*j;
      k.rod([x,207,59],[x,166,59],3,"steel");
      disc(k,x,164,59,25,12,"dark");
      k.hoop([x,164,65],24,2,"steel",[0,0,1]);
      k.rod([x-18,164,66],[x+18,164,66],1,"glow");
      k.rod([x,156,66],[x,172,66],1,"glow");
      k.rod([x+27,147,64],[x+27,181,64],1,"steel");
      k.ball([x+27,147+(e-54)*34/116,65],2.5,"chalk");
      if(sent)k.ball([x,164-offset(d,a,e),68],3.7,"sun");
    }
    rail(k,0,"針の間隔",d/2-1,seq(10).map(i=>[X(2+2*i),149,64]));
    rail(k,1,"針の高さ",a-1,seq(7).map(i=>[X(d),Y(i+1),64]));
  });

  solid("field-resistors",(k,{v,q:[b,u],sent,t})=>{
    const R=[2,4,6,8],selected=R.indexOf(b),short=sent&&t>=.5;
    const at=i=>113+89*i;
    const rise=sent?clip((t-.3)*5):0;
    k.view(-17,29,[241,132,0],493);k.baseplate(240,194,464,198);
    for(const [j,r] of R.entries()){
      const x=at(j),off=short&&r===b,p=off?0:r*(u/(20-(short?b:0)))**2;
      k.rod([x-31,138,4],[x+31,138,4],10,off?"slate":"ceramic");
      k.coil([x-26,138,4],[x+26,138,4],11,r+3,1.8,sent&&!off?"hot":"copper");
      for(const dir of [-1,1]){
        k.rod([x+25*dir,138,4],[x+44.5*dir,138,4],2,"copper");
        k.rod([x+25*dir,138,4],[x+30*dir,138,4],11,"brass");
      }
      for(const d of [-36,36]){
        column(k,x+d,165,4,5,56,"dark");k.ball([x+d,138,4],6,"brass");
      }
      const limit=[3.5,5.9,7][v];
      if(sent&&p)k.box([x,185-5*p,-48],26,10*p,11,p>limit?"red":"mint");
      if(short)k.box([x,185-10*r*(u/20)**2,-40],37,2,4,"chalk");
      if(sent)k.box([x,185-10*limit,-35],75,1.4,2,"brass");
    }
    k.path([[69,138,4],[40,138,4],[40,166,76],[55,166,76]],2,"copper");
    k.path([[262,166,76],[440,166,76],[440,138,4],[424,138,4]],2,"copper");
    const slots=R.map((_,i)=>[at(i),46,4]),x=at(selected);
    k.rod(slots[0],slots[3],4,"steel");
    k.box(slots[selected],32,20,26,"hot");
    k.rod([x,46,4],[x,68+43*rise,4],4,"steel");
    const y=68+43*rise;
    k.path([[x-36,y+27,4],[x-36,y,4],[x+36,y,4],[x+36,y+27,4]],3.6,"brass");
    rail(k,0,"短絡クリップ",selected,slots);
    for(const x of [113,380])k.path([[x,190,-67],[x,46,-67],[x,46,4]],3,"steel");
    const volt=seq(7).map(i=>[65+30*i,137,80]);
    k.box([156,169,80],218,43,35,"slate");
    k.rod(volt[0],volt[6],2,"dark");
    k.box(volt[(u-6)/2],22,22,25,"blue");rail(k,1,"電源",(u-6)/2,volt);
  });

  solid("field-electrostatic-induction",(k,{v,q,sent,t})=>{
    const volts=[[-2,4,1,-2,3,0],[2,-1,-3,2,1,0],[3,-2,-4,5,1,-3]][v];
    const X=i=>55+i*74,now=sent?Math.floor(t*6-.5):-1;
    let charge=0;
    k.view(-9,24,[240,123,0],505);k.baseplate(240,211,467,183);
    k.rod([26,180,70],[454,180,70],4,"chrome");
    k.rod([26,115,-53],[454,115,-53],4,"brass");
    for(let x of [26,454]){
      k.rod([x,114,-53],[x,208,-53],4,"steel");
      k.rod([x,180,70],[x,209,70],5,"steel");
    }
    for(const [i,V] of volts.entries()){
      const x=X(i),on=q[i],col=V<0?"blue":V>0?"hot":"steel";
      k.box([x,149,-8],64,110,60,"slate");
      k.box([x,161,25],49,55,6,col);
      k.box([x,71,-26],52,57,5,"dark");
      k.rod([x,71,-29],[x,102,-29],3,"steel");
      for(const n of seq(abs(V))){
        const u=x+21*(n%2)-10,h=60+Math.floor(n/2)*20;
        disc(k,u,h,-21,8,6,col);
        k.rod([u-4,h,-17],[u+4,h,-17],1.4,"chalk");
        if(V>0)k.rod([u,h-4,-17],[u,h+4,-17],1.4,"chalk");
      }
      const pivot=[x-18,106,21],terminal=[x+18,106,21];
      const tip=on?terminal:[x+3,77,21];
      k.rod([x+18,115,-53],terminal,2,"brass");
      k.rod([x-18,152,30],pivot,2,"steel");
      k.rod(pivot,tip,4,on?"sun":"chrome");
      k.ball(pivot,6,"chrome");k.ball(terminal,6,"brass");
      k.ball(tip,7,on?"glow":"hot");k.mark("#"+(i+1),tip,"a"+i);
      if(on&&i<=now)charge=-V;
    }
    const u=sent?max(26,min(454,X(t*6-.5))):26;
    k.box([u,166,68],52,34,30,"chrome");
    k.box([u,162,51],37,32,7,"brass");
    k.box([u,165,86],45,22,6,"dark");
    for(const j of seq(abs(charge)))disc(k,u+8*(j-(abs(charge)-1)/2),165,91,3.25,4,charge<0?"blue":"hot");
  });

  solid("field-wire-resistivity",(k,{q:[u,temp],sent,t})=>{
    const ratio=sent?1+(u/40-1)*clip(2*t):u/40;
    const T=sent?20+(temp-20)*clip(2*t-1):temp;
    k.view(-14,18,[240,137,0],487);k.baseplate(240,215,458,188);
    // The gauge length grows by the draw ratio. Volume conservation
    // divides the cross-section by that ratio, not the diameter.
    const start=132,end=start+131*ratio,r=8/sqrt(ratio);
    k.rod([34,147,13],[96,147,13],8,"copper");
    k.rod([96,147,13],[start,147,13],8,"copper",r);
    k.rod([start,147,13],[end,147,13],r,T>40?"hot":"copper");
    for(const x of [start,end])k.rod([x-3,147,13],[x+3,147,13],r+2,"chalk");
    for(const d of [-1,1]){
      const y=147+d*(29+r);
      k.path([[124,215,-21],[124,y,-21],[124,y,0]],3,"steel");
      disc(k,124,y,13,29,46,"steel");
      disc(k,124,y,13,12,50,"dark");
      disc(k,124,y,13,6,54,"brass");
    }
    k.box([252,82,-25],115,124,23,"slate");
    control(k,0,"送出しリール",(u-40)/5,9,252,81,-10,46,-120,240);
    k.rod([252,215,-34],[252,139,-34],5,"steel");
    const gauge=seq(9).map(i=>[start+131*(40+5*i)/40,147,23]);
    k.hoop([end,147,13],r+6,3,"sun",[1,0,0]);
    k.rod([end,147,28],[end,147,42],3,"brass");k.ball([end,147,42],6,"chalk");
    rail(k,0,"標点距離",(u-40)/5,gauge.map(([x,y])=>[x,y,42]));
    k.rod([359,215,-28],[359,80,-28],4,"steel");
    disc(k,359,80,-18,42,12,"dark");
    disc(k,359,80,-11,38,.9,"slate");
    k.hoop([359,80,-10],38,1,"chalk",[0,0,1]);
    disc(k,359,80,-8,38/sqrt(ratio),3,T>40?"hot":"copper");
    const stops=seq(7).map(i=>[430,183-23*i,5]);
    k.rod([430,214,5],[430,32,5],9,"glass");
    k.rod([430,208,5],[430,183-2.3*(T-20),5],6,"red");
    for(const [x,y,z] of stops)k.box([x-14,y,z],15,1,3,"chalk");
    k.hoop(stops[(temp-20)/10],12,3,"brass",[0,1,0]);
    rail(k,1,"温度調節",(temp-20)/10,stops);
  });

  solid("field-lorentz",(k,{v,q:[voltage,B],sent,t})=>{
    const charge=[1,-1,1][v],slow=[40,30,20][v];
    const side=t>.5?1:0,u=slow+side*10;
    const j=sent?clip(t*2-side):0,E=voltage*100;
    k.view(-22,16,[230,126,0],471);k.baseplate(240,224,457,192);
    // +z points out of the board. Both arrows are drawn at the instant
    // of entry so a bent path is never mistaken for constant acceleration.
    for(const sign of [-1,1]){
      k.box([205,115+83*sign,0],234,7,159,voltage===0?"steel":sign*voltage>0?"red":"blue");
      k.box([205,115+88*sign,0],232,3,157,"slate");
    }
    for(const x of [103,305])k.rod([x,32,-76],[x,224,-76],4,"steel");
    k.ball([131,115,0],10,charge>0?"red":"blue");
    k.arrow([145,115,0],[195,115,0],2.6,"chalk");
    if(sent)for(const [x,f,c] of [[207,charge*E,"laser"],[246,-charge*B*u,"ray"],[287,charge*(E-B*u),"glow"]]){
      k.ball([x,115,0],2.5,c);
      k.arrow([x,115,0],[x,115-.013*f*j,0],2.7,c);
    }
    for(const x of [126,209,280])for(const y of [62,168]){
      k.arrow([x,y,-B],[x,y,B],1.3,"uv");
    }
    const volts=seq(25).map(i=>[55,195-6.5*i,35]);
    k.rod([55,224,35],volts.at(-1),3,"chrome");k.box(volts[12+voltage/2],18,13,31,"brass");
    rail(k,0,"下板の電位",voltage/2+12,volts);
    const fields=[-60,-50,-40,-30,-20,20,30,40,50,60],at=fields.indexOf(B);
    k.rod([395,223,-14],[395,196,-14],6,"steel");
    k.box([395,122,-15],111,171,32,"dark");
    control(k,1,"磁場",at,10,395,87,6,43);
    // Two mechanically ganged knives reverse E and B without changing E/B.
    const sign=B>0?1:-1,handle=d=>[395+12*d,160,24];
    for(const [i,x] of [369,421].entries()){
      for(const d of [-1,1])disc(k,x+d*12,144,8,5,16,d===sign?(i?"ray":"laser"):"steel");
      k.rod([x,181,9],[x+12*sign,144,12],3.4,"brass");disc(k,x,181,8,6,18,"chrome");
    }
    k.rod([369+7*sign,160,17],[421+7*sign,160,17],3,"rubber");
    k.box(handle(sign),29,12,13,"chalk");
    k.slide("両方反転",handle(sign),"a1",[-1,1].map(d=>[
      ...handle(d),fields.indexOf(abs(B)*d),12+voltage*d*sign/2
    ]),{second:0});
  });

  solid("field-compass-field",(k,{v,q:[b,h],sent,t})=>{
    const I=[18,-24,15][v],current=sent?t*I:0;
    const X=d=>240+4.15*d,Y=u=>79+4.15*u;
    k.view(19,29,[240,130,0],468);k.baseplate(240,226,445,218);
    k.box([240,80,0],425,3,205,"glass");
    for(const x of [36,444])for(const z of [-95,95])k.rod([x,80,z],[x,225,z],3,"steel");
    for(const d of [-15,0,15]){
      const x=X(d),e=20*current*h/(h*h+(d-b)**2);
      const a=atan2(e,30);
      column(k,x,75,0,26,9,"dark");
      k.hoop([x,70,0],25,2,"chrome",[0,1,0]);
      const z=rad(kit.fieldwork.labs.get("compass-field").scenarios[v].target[(d+15)/15]);
      k.rod([x+22*sin(z),66,-22*cos(z)],[x+29*sin(z),66,-29*cos(z)],1.8,"chalk");
      for(let j=0;j<8;j++){
        const p=r=>[x+r*sin(j*PI/4),68,-r*cos(j*PI/4)];
        k.rod(p(18),p(23),1.1,j===0?"sun":"steel");
      }
      for(const u of [-1,1])k.arrow([x,65,0],[x+u*20*sin(a),65,-u*20*cos(a)],2.8,u>0?"red":"blue");
      column(k,x,64,0,4,7,"brass");
    }
    k.rod([X(b),Y(h),-106],[X(b),Y(h),107],6,"copper");
    const dir=I>0?1:-1;
    k.arrow([X(b)+11,Y(h),59*dir],[X(b)+11,Y(h),-59*dir],1.8,"sun");
    const xs=seq(9).map(i=>[X(i*5-20),89,89]);
    k.rod([X(-50),89,89],[X(50),89,89],2,"chrome");
    k.box(xs[(b+20)/5],16,18,16,"brass");
    k.rod([X(b),89,89],[X(b),Y(h),89],1.4,"brass");
    rail(k,0,"東西の位置",(b+20)/5,xs);
    for(const sign of [-1,1]){
      const posts=seq(6).map(i=>[X(b+sign*(5+5*i)),116,93]);
      const p=posts[h/5-1];
      k.box(p,12,20,12,"blue");k.rod([p[0],70,93],[p[0],199,93],1.4,"ray");
      rail(k,1,"半値の杭",h/5-1,posts);
    }
    if(sent&&t>0){
      const loc=d=>[X(d),215-(470*t/h)/(1+((d-b)/h)**2),105];
      k.path(along(50,f=>loc(100*f-50)),1.6,"glow");
      k.rod(loc(b-h),loc(b+h),1.2,"glow");
    }
  });

  solid("field-mutual-induction",(k,{v,q:[m,n,s],sent,t})=>{
    const [a,b]=[[2,1],[1,2],[1,-1]][v];
    k.view(16,22,[242,136,0],462);k.baseplate(240,218,446,184);
    for(const j of [0,1]){
      const y=j?161:68,c=j?"mint":"brass",N=j?n:m;
      k.rod([57,y,0],[219,y,0],17,"slate");
      for(const x of [57,219]){
        k.rod([x,y,0],[x,y,-41],5,"dark");k.rod([x,y,-41],[x,218,-41],3.6,"steel");
      }
      k.coil([74,y,0],[74+22*N,y,0],27,N,3.7,c);
      const pos=seq(6).map(i=>[96+22*i,y,30]);
      k.box(pos[N-1],15,28,18,c);
      rail(k,j,j?"コイル B":"コイル A",N-1,pos);
      if(sent){
        const high=t>=.5,phase=2*t-(high?1:0),strength=high?j?1:3:j?b:a;
        const length=12*strength*(phase>.2&&phase<.8?1:0);
        k.arrow([126-length,y,0],[126+length,y,0],3,"ray");
      }
    }
    const swaps=kit.fieldwork.labs.get("mutual-induction").scenarios[v].transfer(m,n);
    const positions=swaps.map(([i,j])=>[74+22*i,114,61,i-1,j-1]);
    const pivot=[74+22*m,114,61];
    if(positions.length>1){
      k.rod(positions[0].slice(0,3),positions.at(-1).slice(0,3),2,"steel");
      for(const p of positions)k.ball(p.slice(0,3),3,"brass");
      k.slide("巻き数配分",pivot,"a0",positions,{second:1});
    }
    k.ball(pivot,7,"chalk");
    const pos=[[274,167,42],[313,167,42]],i=s===1?0:1;
    k.box([294,164,17],78,98,21,"dark");
    for(const d of [-1,1]){
      k.rod([254,164+30*d,35],[334,164+30*d*s,35+6*d],2,"mint");
      if(d>0)k.path([[74,188,0],[74,205,17],[228,205,29],[254,194,35]],2,"copper");
      else k.path([[74+22*n,188,0],[74+22*n,188,32],[224,164,32],[254,134,35]],2,"copper");
    }
    k.path([[74,95,0],[74,103,25],[237,103,38],[334,103,38],[334,134,35-6*s]],2,"brass");
    k.path([[74+22*m,95,0],[227,78,15],[314,78,10],[339,61,-38]],2,"brass");
    k.path([[334,194,35+6*s],[345,194,35+6*s],[345,194,-33]],2,"copper");
    k.box([383,213,-37],95,11,36,"dark");
    k.ball(pos[i],8,"hot");rail(k,2,"切替端子",i,pos);
    k.box([383,124,-37],88,171,25,"slate");
    for(const [i,mV] of [a*m+b*n*s,3*m+n*s].entries()){
      const x=357+48*i;
      const dt=sent?clip(2*t-i):0;
      k.box([x,123,-22],40,2,1,"chalk");
      const bars=[(i?3:a)*m,(i?1:b)*n*s,mV];
      for(const [j,val] of bars.entries())if(dt&&val)k.box([x+12*(j-1),123-1.55*dt*val,-20],j===2?12:7,3.1*dt*abs(val),7,["brass","mint","chalk"][j]);
    }
  });

  solid("field-em-spectrum",(k,{v,q:[w,d],sent,t})=>{
    // Revolution of z=r²/4f. The receiver stays at the geometrical focus
    // when the collecting diameter changes.
    const [GHz,sep]=[[60,1.4],[75,1.7],[100,1.1]][v],focus=82,R=d*16;
    const axis=[0,-.6,.8],at=(r,z,u)=>[161+r*cos(u),115-.6*z+.8*r*sin(u),-59+.8*z+.6*r*sin(u)];
    const lip=(r,u)=>at(r,r*r/(4*focus),u);
    k.view(-26,13,[240,127,3],451);k.baseplate(240,225,435,195);
    k.rod([161,223,-66],[161,114,-66],12,"steel");
    column(k,161,213,-66,37,15,"dark");
    const shell=along(17,k=>[R*k,(R*k)**2/(4*focus)]);
    k.lathe(at(0,0,0),[...shell.map(([r,h])=>[r,h-3]),...shell.reverse()],"ceramic",axis);
    const ring=r=>k.hoop(at(0,r*r/(4*focus),0),r,2,"chrome",axis);
    ring(R);
    for(const n of seq(3)){
      const a=n*PI*2/3;
      k.rod(lip(R,a),at(0,focus,0),1.7,"steel");
    }
    k.rod(at(0,focus-5,0),at(0,focus+12,0),6,"brass",9);
    if(sent&&300/w===GHz){
      for(const u of [0,PI/2,PI,1.5*PI]){
        const start=at(.81*R,139,u),hit=lip(.81*R,u),end=at(0,focus,0);
        const partial=(a,b,f)=>a.map((x,j)=>x+(b[j]-x)*f);
        k.rod(start,partial(start,hit,clip(2*t)),1,"ray");
        if(t>.5)k.rod(hit,partial(hit,end,2*t-1),1.2,"sun");
      }
      const a=1.22*w/d,scale=min(39/a,41/sep);
      for(const g of [-1,1]){
        const done=clip(2*t-(g===1?1:0));
        if(!done)continue;
        const p=[363+g*sep*scale/2,107,12];
        k.hoop(p,scale*a*done,1.6,g<0?"glow":"sun");k.ball(p,3,"chalk");
      }
    }
    k.box([363,108,0],146,116,18,"dark");k.rod([363,225,-9],[363,159,-9],6,"steel");
    const row=seq(5).map(i=>[302+31*i,189,38]);
    k.box([364,208,38],161,26,33,"slate");
    for(const [j,p] of row.entries())column(k,p[0],186,p[2],10,16,w===j+2?"hot":"steel");
    if(sent&&300/w!==GHz)k.ball([row[w-2][0],175,38],4+2*sin(PI*t),"laser");
    rail(k,0,"受信器",w-2,row);
    rail(k,1,"口径",(d-2)*2,seq(9).map(i=>lip(32+i*8,PI)));
  });

  solid("field-spectroscopy",(k,{q:[r,u],sent,t})=>{
    const a=sent?PI/2*(1-t):0;
    const x0=233,at=(l,s=0)=>[x0+l*cos(a),98+s,l*sin(a)];
    const rA=177/(1+r),rB=177-rA;
    k.view(-11,46,[233,119,12],455);
    // A rotating tabletop orrery. Keep the optical axis in the orbit
    // plane and the control stand just outside the largest stellar orbit.
    column(k,x0,160,0,150,23,"dark");
    k.hoop([x0,149,0],148,2.8,"chrome",[0,1,0]);
    for(let j=0;j<24;j++){
      const q=PI*j/12,r=j%3===0?131:138;
      k.rod([x0+r*cos(q),147,r*sin(q)],[x0+144*cos(q),147,144*sin(q)],1.3,j%3===0?"brass":"steel");
    }
    k.rod([x0,98,0],[x0,149,0],3,"brass");
    for(const [j,l] of [-rA,rB].entries()){
      const p=at(l);
      if(r!==1||j===0)k.hoop([x0,98,0],abs(l),1.35,"steel",[0,1,0]);
      k.rod(p,[p[0],148,p[2]],2.2,"chrome");
      k.ball(p,j?15:13,j?"sun":"ray");
      k.ball(p,j?20:18,"glass");
      if(sent){
        const h=-l*u/1340;
        k.arrow(p,[p[0]-h*sin(a),p[1],p[2]+h*cos(a)],1.8,"glow");
      }
    }
    k.rod(at(-rA),at(rB),1,"steel");k.ball([x0,98,0],4,"chalk");
    const railX=[.5,1,1.5,2,3].map(x=>[43+202/(1+x),168,174]);
    k.rod([43,168,174],[245,168,174],3,"steel");
    k.box(railX[[.5,1,1.5,2,3].indexOf(r)],15,16,19,"hot");
    k.ball([43,168,174],9,"blue");k.ball([245,168,174],9,"hot");
    rail(k,0,"重心",[.5,1,1.5,2,3].indexOf(r),railX);
    const row=seq(10).map(i=>[296+16*i,168,174]);
    k.rod(row[0],row[9],3,"steel");
    k.box(row[(u-200)/100],18,20,20,"mint");rail(k,1,"相対速度",(u-200)/100,row);
    k.box([240,183,174],428,21,40,"dark");
    k.rod([x0,98,159],[x0,98,191],12,"chrome",7);
    k.rod([x0,98,157],[x0,98,159],10,"blue");
    k.rod([x0,104,188],[x0,180,174],4,"steel");
  });

  solid("field-bohr-hydrogen",(k,{q:[e,u],sent,t})=>{
    k.view(-21,36,[240,136,0],492);
    k.baseplate(240,182,453,282);
    const nows=seq(16).map(j=>[56+12*j,153,116]),j=e*4-1;
    k.box([146,169,116],217,22,30,"dark");
    k.rod(nows[0],nows[15],2,"steel");
    k.box(nows[j],13,19,22,"hot");rail(k,0,"光子のエネルギー",j,nows);
    const retarding=seq(9).map(i=>[436,166-i*16,104]);
    k.rod([436,182,104],retarding[8],4,"steel");
    k.box(retarding[u*4],25,16,17,"brass");rail(k,1,"逆電圧",u*4,retarding);
    for(const i of seq(4)){
      const z=-101+55*i,n=i+2,K=e-13.6/n**2;
      k.rod([58,104,z],[391,104,z],20,"glass");
      for(const x of [65,390]){
        k.hoop([x,104,z],21,2,"chrome",[1,0,0]);
        k.rod([x,123,z],[x,181,z],3,"steel");
      }
      k.rod([36,104,z],[62,104,z],13,"brass");
      const inside=sent&&t>=.25,tau=sent?4.05*clip((t-.25)/.75):0;
      const speed=sqrt(max(0,K)),hit=inside&&K>u&&tau>=1/(speed+sqrt(K-u));
      const dist=hit?1:clip(2*speed*tau-u*tau*tau);
      if(!inside){
        const p=85+72*(sent?4*t:0);
        k.ball([p,104,z],4+e,"sun");
      }
      for(const h of seq(n))k.box([118+9*h,176,z],5,8,13,"chalk");
      k.hoop([157,104,z],14,2,inside&&K>0?"red":"steel",[1,0,0]);
      k.ball([157+225*dist,104,z],6,hit?"glow":"ray");
      k.rod([390,104,z],[399,104,z],17,hit?"glow":"slate");
      if(inside&&K>0)k.rod([157,96,z],[157+225*(K>u?1:K/u),96,z],.9,"glow");
    }
  });

  solid("field-mass-energy",(k,{v,q:[w,d],sent,t})=>{
    const e=[3,4,2][v],a=rad(d);
    const f=sent?clip(2*t):0;
    k.view(-17,32,[240,139,0],447);k.baseplate(240,205,444,224);
    // Vector table. The dashed laboratory scale is replaced by pegs.
    const X=153,Y=155;
    const dir=(u,l,y=Y)=>[X+l*20*cos(u),y,56-l*20*sin(u)];
    column(k,X,Y+18,56,13,35,"dark");
    for(const j of seq(13))k.ball(dir(rad(j*15),6.25),3,"steel");
    for(const n of [2,4,6])k.path(along(36,r=>dir(PI*r,n,Y+4)),.95,"steel");
    const origin=[X,Y,56],p=dir(0,e);
    k.arrow(origin,p,3,"ray");k.arrow([X,Y-6,56],dir(a,w,Y-6),3,"sun");
    k.ball(origin,6,"steel");
    const bearing=seq(13).map(i=>dir(rad(i*15),6.25));
    k.ball(bearing[d/15],7,"hot");rail(k,1,"運動量の向き",d/15,bearing);
    const pc=d===180?abs(e-w):hypot(e+w*cos(a),w*sin(a)),mass=sqrt(max(0,(e+w)**2-pc**2));
    const tilt=atan2(mass,pc)*(sent?clip(2*t-1):0);
    const edge=(n,angle=tilt)=>[300+14*n*cos(angle),175-14*n*sin(angle),-20];
    const stops=seq(6).map(i=>edge(e+i+1,0));
    k.box([373,106,-37],168,170,9,"dark");
    for(const [x,y] of stops)k.box([x,y+3,-30],1,8,3,"chalk");
    k.rod(edge(0),edge(e),3,"ray");k.rod(edge(e),edge(e+w),3,"sun");
    k.ball(edge(0),5,"steel");k.ball(edge(e+w),6,"brass");
    rail(k,0,"光子 B",w-1,stops);
    const [rest,target]=[[5.196,3],[4.899,5],[2.828,5.292]][v];
    const px=300+14*target,py=175-14*rest;
    k.path([[300,py,-29],[px,py,-29],[px,175,-29]],1,"steel");
    k.hoop([px,py,-27],6,1.25,"chalk",[0,0,1]);
    if(sent){
      const b=dir(a,w*f);b[0]+=20*e;
      k.arrow(p,b,2.3,"hot");
      if(f===1)k.arrow(origin,b,2.6,"glow");
    }
    if(tilt>1e-6){
      const [x,y]=edge(e+w);
      if(x>300.001)k.rod([300,175,-24],[x,175,-24],2,"glow");
      k.rod([x,175,-24],[x,y,-24],1.6,"chalk");
    }
  });

})(window.ProbeLab);
