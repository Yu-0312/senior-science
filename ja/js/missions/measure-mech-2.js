/* Mechanics measuring benches · 25–48 */
(function(kit){
  "use strict";
  const {solid}=kit.spatial;
  const {PI,sin,cos,sqrt,min,max,abs,floor,log,acos,asin,sign}=Math;
  const {turn,rad,row,curve,lerp,clip,polar,bind,disc,axle,pulley,track,cart,weight,scale,dial,crank,windowDigits}=kit.measureMechTools;

  solid("measure-torque-equilibrium",(k,q)=>{
    k.view(9,9,[228,119,0],475);
    const {x,show,ys,t,reference:r}=q,C=178,X=a=>C+184*a;
    k.baseplate(229,205,415,113);
    k.prism([[C-42,203],[C,104],[C+42,203]],-27,16,"slate");
    k.box([243,108,0],357,16,23,"steel");
    scale(k,C-92,109,14,9.2,35,5);
    disc(k,C,108,0,15,62,"dark");disc(k,C,108,32,8,4,"brass");
    for(const [u,c] of [[X(-.5),"violet"],[X(x),"hot"]]){
      k.box([u,108,0],14,20,32,c);
      k.rod([u,117,0],[u,143,0],2,"steel");
      weight(k,u,143,0,15,29,c);
    }
    bind(k,q,"x","右のおもりのフックを動かす",v=>[X(v),144,0]);
    k.stand(271,52,-29,115);
    dial(k,271,50,0,44,show?ys[0]*t:null,-20,20,20,"glow",r?.ys[0]);
    k.path([[C,108,-25],[C,56,-25],[271,56,-25]],3,"dark");
    // A transducer holds the arm level. This is a clockwise torque
    // reading, not an uncalibrated swing angle.
    k.box([118,70,-26],47,50,21,"slate");
    k.rod([118,91,-26],[118,108,0],4,"steel");
    const engage=polar(118,70,0,21,rad(-148+105*t));
    disc(k,118,70,-10,11,19,"chrome");
    k.rod([118,70,0],engage,4,"brass");k.ball(engage,8,"red");k.mark("棒を固定しトルクを測る",engage,"read");
    if(r)k.box([X(r.x),109,20],3,19,2,"uv");
  });

  solid("measure-force-table",(k,q)=>{
    k.view(0,65,[238,124,42],449);
    const {x,z,t,show,reference:r}=q,C=237;
    const dx=[-1,0,-.6,1,0],dz=[0,1,.8,0,-1];
    const at=(n,l,h=112)=>[C+dx[n]*l,h,dz[n]*l];
    const vector=(v,f)=>[C+(3+dx[v]*f)*18,78,(-4+dz[v]*f)*18];
    k.rod([C,152,0],[C,124,0],155,"slate");
    k.rod([C,124,0],[C,122,0],148,"dark");
    for(let i=0;i<36;i++){
      const a=i*turn/36;
      k.rod([C+119*cos(a),121,119*sin(a)],[C+128*cos(a),121,128*sin(a)],i%9?1:2,i%9?"steel":"chalk");
    }
    for(const n of [3,4]){
      k.rod(at(n,10),at(n,139),2.5,n===3?"hot":"blue");
      k.rod(at(n,141,123),at(n,141,99),10,"steel");
      k.arrow(at(n,0,96),at(n,n===3?54:72,96),2.4,n===3?"sun":"ray");
    }
    const pegs=["西に掛ける","南に掛ける","南西に掛ける"];
    for(let n=0;n<3;n++){
      k.rod(at(n,144,122),at(n,144,100),11,n===x?"mint":"steel");
      k.hoop(at(n,144,100),10,2,"brass",[0,1,0]);
    }
    bind(k,q,"x",pegs[q.i],(_,n)=>at(n,144,99));
    const pull=f=>at(x,54+5.6*f);
    k.rod(at(x,10),at(x,144),1.9,"ceramic");
    k.coil(at(x,15),pull(z),6,7,1.8,"violet");
    k.ball(pull(z),9,"hot");
    bind(k,q,"z","測力球を引く",pull);
    k.hoop([C,112,0],11,3,"steel",[0,1,0]);
    k.rod([C,123,0],[C,103+14*t,0],6,"red");k.mark("固定ピンを戻す",[C,103+14*t,0],"read");
    if(r)k.rod([C,78,0],vector(r.x,r.z),2,"uv");
    if(r&&r.ys[0]===0)k.hoop([C,78,0],9,2,"uv",[0,1,0]);
    if(show){
      k.arrow(at(x,0,96),at(x,z*18,96),2.3,"uv");
      if(q.ys[0])k.arrow([C,78,0],[C+t*(3+dx[x]*z)*18,78,t*(-4+dz[x]*z)*18],3,"glow");
      else k.hoop([C,78,0],13,2,"glow",[0,1,0]);
    }
  });

  solid("measure-hookes-law",(k,q)=>{
    k.view(10,8,[230,121,0],433);
    const {x,t,show,ys,reference:r}=q,X=171,Y=a=>51+5*a,h=show?Y(3.4+(ys[0]-3.4)*t):Y(3.4);
    k.baseplate(226,223,317,102);
    k.stand(103,23,-13,221);
    k.box([191,26,-9],213,13,41,"slate");
    k.rod([X,30,0],[X,40,0],4,"chrome");
    k.coil([X,40,0],[X,h-2,0],11,10,1.8,"mint");
    k.box([X,h,0],41,5,23,"steel");
    k.hoop([X,h+7,0],5,1.7,"steel");
    k.rod([X,h+12,0],[X,h+18,0],3,"chrome");
    for(let n=0;n<x;n++)k.rod([X,h+17+n*9,0],[X,h+25+n*9,0],20,"brass");
    k.rod([X,h+17+9*x,0],[X,h+22+9*x,0],24,"dark");
    k.box([X,h+20+9*x,23],18,7,6,"hot");
    bind(k,q,"x","1 Nずつおもりを増減する",v=>[X,h+20+9*v,26]);
    k.box([274,119,0],45,173,13,"dark");
    for(let n=0;n<=30;n++)k.box([n%5?260:267,Y(n),7],n%5?11:25,n%5?1.3:2.2,2,"chalk");
    if(r)k.box([266,Y(r.ys[0]),12],32,3,4,"uv");
    // The unmeasured hook sits in a closed carriage. Its hidden zero
    // must not supply a free no-load reading.
    if(show)k.arrow([188,h,10],[253,h,10],2.4,"sun");
    else k.box([226,68,13],52,29,15,"slate");
    k.box([331,95,0],40,91,20,"steel");
    k.rod([296,96,0],[331,96,0],4,"dark");
    const stop=[332,66+t*53,18];
    k.box([331,95,12],15,74,7,"dark");k.box(stop,30,18,12,"red");
    k.mark("読み取りシャッターを下げる",stop,"read");
  });

  solid("measure-apparent-weight",(k,q)=>{
    k.view(8,13,[232,125,0],486);
    const {x,t,show,ys,reference:r}=q,acc=[-1,2,-3,0,1],dir=[1,-1,-1,1,1],a=acc[x],u=.7*t;
    const y=146-9*(3*dir[x]*u+a*u*u/2),X=177;
    k.box([230,224,2],408,12,103,"slate");
    for(const d of [-1,1]){
      k.rod([X+d*70,18,-24],[X+d*70,219,-24],4,"steel");
      k.box([X+d*70,y-48,-22],11,39,12,"brass");
      k.box([X+d*62,y-48,0],7,101,55,"steel");
    }
    for(const h of [y,y-98])k.box([X,h,0],133,7,61,"slate");
    k.rod([X,6,0],[X,y-102,0],3,"steel");
    k.box([X,y-8,0],67,10,44,"mint");
    k.ball([X,y-77,0],11,"ceramic");
    k.rod([X,y-65,0],[X,y-41,0],13,"blue",10);
    for(const j of [-1,1]){
      k.rod([X+5*j,y-43,0],[X+11*j,y-16,0],5,"dark");
      k.rod([X+12*j,y-60,0],[X+18*j,y-40,0],4,"blue");
      k.box([X+11*j,y-16,0],9,6,18,"rubber");
    }
    const actions=["上昇中に減速","下降中に減速","下降中に加速","等速で上昇","上昇中に加速"];
    for(let j=0;j<5;j++){
      const b=65+j*82;
      k.box([b,208,52],58,38,15,j===x?"blue":"dark");
      k.arrow([b-10,208+11*dir[j],63],[b-10,208-11*dir[j],63],2,"chalk");
      if(acc[j])k.arrow([b+10,208+5*sign(acc[j]),63],[b+10,208-4*acc[j],63],1.7,"sun");
      else k.hoop([b+10,208,63],5,1.5,"sun");
    }
    bind(k,q,"x",actions[q.i],(_,j)=>[65+j*82,208,64]);
    k.stand(354,86,-24,219);
    dial(k,354,85,0,55,show?ys[0]:null,300,600,15,"glow",r?.ys[0]);
    k.box([354,161,0],50,28,34,"slate");disc(k,354,161,21,10,10,"red");
    k.mark("エレベーターを動かす",[354,161,26],"read");
    if(show){
      k.arrow([X+43,y-11,12],[X+43,y-11-.135*ys[0],12],2.3,"glow");
      k.arrow([69,103,0],[69,103-11*(3*dir[x]+a*u),0],2.2,"ray");
    }
  });

  solid("measure-spring-series-parallel",(k,q)=>{
    k.view(6,10,[235,119,0],477);
    const {x,z,show,t,ys,reference:r}=q,C=[168,273,387],names=["直列につなぐ","並列につなぐ","新しいばねだけを掛ける"];
    const gain=2.05,e=show?ys[0]*t*gain:0;
    k.baseplate(238,218,426,94);
    for(const p of [59,436])k.stand(p,18,-27,217);
    k.box([243,20,-5],399,12,52,"slate");
    // All free lengths are identical. Offset the series support upward
    // by one free length to put all three displacement zeros in one row.
    for(let j=0;j<3;j++){
      const u=C[j],h=90+(x===j?e:0);
      if(j>0)k.rod([u,24,0],[u,59,0],3.5,"steel");
      const tip=j===0?28:59;
      k.box([u,tip,0],j===1?74:33,9,25,x===j?"hot":"steel");
      if(j===0){
        const y=59+(x===j?10*gain*t:0);
        k.coil([u,28,0],[u,y,0],10,8,1.8,"mint");
        disc(k,u,y,0,5,11,"steel");
        k.coil([u,y,0],[u,h,0],10,7,1.4+.24*q.j,"brass");
      }else{
        if(j===1)k.coil([u-25,59,0],[u-25,h,0],10,8,1.8,"mint");
        const a=u+(j===1?25:0);
        k.coil([a,59,0],[a,h,0],10,7,1.4+.24*q.j,"brass");
      }
      k.box([u,h,0],j===1?75:38,6,22,"steel");
      k.hoop([u,h+6,0],5,1.5,"dark");
    }
    bind(k,q,"x",names[q.i],(_,j)=>[C[j],j===0?28:59,13]);
    const Y=90+e;
    weight(k,C[x],Y+10,0,19,16);
    k.mark("6 Nの荷重を掛ける",[C[x],Y+27,18],"read");
    k.box([82,119,-1],61,139,22,"slate");
    const rack=(_,j)=>[82,65+j*26,17];
    for(const [j,v] of q.zs.entries()){
      const [,y]=rack(v,j);
      k.coil([61,y,16],[103,y,16],7,7,1.4+.24*j,"brass");
      k.box([58,y,14],6,19,14,q.j===j?"mint":"dark");
    }
    k.box([108,65+q.j*26,17],8,21,14,"hot");bind(k,q,"z","黄銅色のばねを交換する",(v,j)=>[108,rack(v,j)[1],25]);
    k.rod([132,90,-16],[416,90,-16],1.3,"chalk");
    if(r)k.rod([C[x]-27,90+gain*r.ys[0],21],[C[x]+27,90+gain*r.ys[0],21],1.7,"uv");
    if(show)k.arrow([C[x]+39,90,11],[C[x]+39,Y,11],1.7,"glow");
  });

  solid("measure-rolling-motion",(k,q)=>{
    k.view(7,11,[239,122,0],479);
    const {x,t,show,ys,reference:r}=q;
    const P=(v,s,h=0,z=0)=>[328+(s-278)*cos(rad(v))+h*sin(rad(v)),186+(s-278)*sin(rad(v))-h*cos(rad(v)),z];
    const at=(...p)=>P(x,...p),elapsed=show?min(t*3.2,ys[0]):0;
    const d=show?278*(elapsed/ys[0])**2:0,c=at(d,20);
    k.baseplate(231,209,421,117);
    k.beam(at(-19,-9),at(299,-9),17,54,"slate");
    for(const z of [-13,13])k.rod(at(-19,-3,z),at(299,-3,z),3,"steel");
    for(const s of [0,278]){
      k.box(at(s,-7,28),4,18,4,"sun",rad(x));
      k.box(at(s,15,-26),10,35,9,"blue",rad(x));
    }
    const base=at(2,-10);
    k.rod([base[0],208,0],base,6,"steel");
    disc(k,328,194,0,13,65,"dark");
    disc(k,...at(0,-10,33),9,10,"hot");
    bind(k,q,"x","転がり台の上端を持ち上げる",v=>P(v,0,-10,38));
    disc(k,...c,20,32,"dark");disc(k,c[0],c[1],17,17,4,"steel");
    const phi=d/20;
    k.rod([c[0],c[1],20],polar(c[0],c[1],20,15,phi),2.6,"mint");
    k.stand(389,87,-22,209);
    dial(k,389,85,0,43,show?elapsed:null,0,3.5,14,"sun",r?.ys[0]);
    disc(k,328,194,34,9,9,"red");k.mark("2つの光電ゲートを起動する",[328,194,39],"read");
    if(r)disc(k,...P(r.x,0,-10,29),5,2,"uv");
    if(show)for(let j=0;j<=elapsed/.4;j++)k.ball(at(278*(.4*j/ys[0])**2,-7,30),2.5,"glow");
  });

  solid("measure-lever-machine",(k,q)=>{
    k.view(6,12,[236,116,0],480);
    const {x,z,t,ys,show,reference:r}=q,C=326,H=91,L=57,h=1.5*z*t;
    const run=sqrt(L*L-h*h),tip=[C+run,H-h,0],hand=v=>[C-v*run,H+v*h,0];
    k.baseplate(232,212,425,104);
    k.prism([[C-36,211],[C,81],[C+36,211]],-7,22,"slate");
    k.beam(hand(x),tip,11,16,"steel");
    for(let j=1;j<x;j++)disc(k,...hand(j).slice(0,2),10,2,3,"dark");
    disc(k,C,H,0,15,40,"brass");
    k.box(hand(x),28,16,21,"mint",-asin(h/L));
    bind(k,q,"x","長い方の腕を伸縮させる",hand);
    k.rod(tip,[tip[0],H-h-10,0],6,"steel");
    k.box([tip[0],H-h-15,0],64,11,64,"wood");
    k.box([tip[0],H-h-24,0],70,6,67,"ceramic");
    const stop=v=>[426,151-5*(v-6),27];
    k.box([426,153,0],14,116,19,"slate");
    for(const v of q.zs)k.box([426,stop(v)[1],13],16,2,4,"chalk");
    k.box(stop(z),23,9,17,"hot");
    k.rod([426,95,0],[426,H-28-1.5*z,0],4,"steel");
    k.box([410,H-29-1.5*z,0],39,4,11,"hot");
    bind(k,q,"z","床板の高さ制限を変える",stop);
    k.box([C,H,24],21,16,9,"dark");
    disc(k,C,H,32,8,9,"red");k.mark("てこの支点のロックを外す",[C,H,37],"read");
    if(r){
      const a=1.5*r.z,u=C-r.x*sqrt(L*L-a*a);
      k.box([u,H+1.5*r.ys[1],21],23,3,7,"uv");
    }
    if(show){
      const [u,y]=hand(x);
      k.arrow([u,y-10-.29*ys[0],17],[u,y-10,17],2.5,"glow");
      k.rod([u,H,19],[u,y,19],2,"ray");
      k.box([u,H+1.5*42,22],25,3,5,"chalk");
    }
  });

  solid("measure-pulley-system",(k,q)=>{
    k.view(7,10,[236,123,0],476);
    const {x,t,ys,show,reference:r}=q,n=[2,6,3,1,4][x],R=14;
    const first=232-R*n,H=43,h=135-58*t/n;
    const labels=["月をつるす","城をつるす","森をつるす","雲をつるす","波をつるす"];
    function scene(u,y,z,i,s){
      if(i===0){
        disc(k,u,y,z,15*s,5,"hot");disc(k,u+6*s,y-3*s,z+3,12*s,3,"dark");
      }else if(i===1){
        k.box([u,y,z],34*s,19*s,5,"steel");
        for(const a of [-1,0,1])k.box([u+14*a*s,y-8*s,z],7*s,11*s,6,"steel");
        k.box([u,y+5*s,z+3],7*s,11*s,2,"dark");
      }else if(i===2){
        for(const a of [-1,0,1]){
          const b=u+a*13*s;
          k.rod([b,y+10*s,z],[b,y-13*s,z],10*s,"mint",0);
          k.box([b,y+13*s,z],4*s,7*s,5,"wood");
        }
      }else if(i===3){
        for(const a of [-1,0,1])k.ball([u+a*11*s,y+3*abs(a)*s,z],a?9*s:13*s,"chalk",10*s,6);
      }else{
        k.path(curve(22,t=>[u+(t-.5)*38*s,y+sin(2*turn*t)*6*s,z]),3*s,"ray");
      }
    }
    for(const u of [46,432])k.box([u,116,-35],15,203,22,"slate");
    k.box([239,16,-10],411,15,68,"dark");
    k.box([239,211,28],415,27,51,"slate");
    for(let j=0;j<5;j++){
      const u=72+84*j;
      k.box([u,208,54],64,33,4,x===j?"blue":"dark");
      scene(u,208,58,j,.85);
    }
    bind(k,q,"x",labels[q.i],(_,j)=>[72+84*j,208,66]);
    // An odd purchase starts on the moving block. The last overhead
    // sheave redirects the line to a separate right-hand fairlead.
    const u=i=>first+i*2*R,points=[[first,n%2?h+18:24,0]];
    for(let i=0;i<n;i++){
      const fixed=(n-i)%2===1,last=i===n-1;
      const b=fixed?H:h,v=u(i)+R;
      points.push([u(i),b,0],...curve(14,s=>polar(v,b,0,R,PI+(fixed?1:-1)*PI*s*(last?.5:1))));
      pulley(k,v,b,0,R,(fixed?1:-1)*(i+1)*58*t/(R*n));
      k.rod([v,b,-8],[v,fixed?19:h+18,-8],3,"steel");
    }
    pulley(k,392,H,0,R,58*t/R);
    k.rod([392,H,-8],[392,19,-8],3,"steel");
    points.push([392,H-R,0],...curve(10,s=>polar(392,H,0,R,-PI/2+s*PI/2)),[406,79+58*t,0]);
    k.path(points,1.6,"ceramic");
    k.box([230,h+18,0],max(86,n*28),6,20,"steel");
    k.rod([230,h+18,-6],[230,h+38,-6],2,"steel");
    scene(230,h+38,0,x,1.26);
    k.box([406,79+58*t,0],37,11,22,"hot");k.mark("ロープを下へ引く",[406,79+58*t,11],"read");
    k.stand(87,98,-21,196);
    dial(k,87,103,1,42,show?ys[0]:null,0,200,20,"sun",r?.ys[0]);
    if(r)k.rod([174,153-58/[2,6,3,1,4][r.x],16],[286,153-58/[2,6,3,1,4][r.x],16],1.6,"uv");
  });

  solid("measure-contact-pressure",(k,q)=>{
    k.view(9,27,[237,125,17],479);
    const {x,z,t,show,ys,reference:r}=q,A=x===50?5:4,B=x===20?5:10,H=200/x;
    const press=clip(t*4)*clip((.85-t)*3),slide=clip((t-.61)/.39);
    const Y=124+20*press,Z=88*slide;
    k.baseplate(234,157,411,193,23);
    for(const u of [151,314])k.stand(u,23,-37,156);
    k.box([232,25,-22],181,16,71,"slate");
    k.rod([231,24,0],[231,Y-H*8-6,0],9,"chrome");
    k.box([231,Y-H*8-4,0],B*8+12,8,A*8+12,"dark");
    k.box([231,Y-H*4,0],B*8,H*8,A*8,"brass");
    k.box([231,151,0],141,12,65,"steel");
    k.box([231,145,Z],122,2,63,"ceramic");
    if(show&&t>=.25){
      const c=ys[0]>90?"red":ys[0]>50?"hot":"blue";
      for(let i=0;i<B;i++)for(let j=0;j<A;j++)k.box([231+8*(i-(B-1)/2),143,Z+8*(j-(A-1)/2)],6.8,1.5,6.8,c);
    }
    // Cutouts show the three true 4 × 5 × 10 faces of the same block.
    const labels=["狭い端面で押す","側面で押す","底面で押す"];
    k.box([73,95,-13],75,143,14,"dark");
    for(let i=0;i<3;i++){
      const a=i===2?5:4,b=i===0?5:10,h=47+i*46;
      k.box([73,h,0],5*b,5*a,9,i===q.i?"hot":"steel");
    }
    bind(k,q,"x",labels[q.i],(_,i)=>[73,47+i*46,6]);
    k.box([389,93,-10],34,137,22,"slate");
    const load=f=>[389,42+.37*(f-80),8];
    for(const f of q.zs)k.box(load(f),43,2,13,"steel");
    k.box(load(z),37,13,19,"mint");bind(k,q,"z","油圧シリンダーの力を変える",load);
    k.path([[389,24,0],[389,13,0],[231,13,0],[231,31,0]],3,"copper");
    k.rod([313,47,-25],[323+14*press,72,19],5,"steel");
    k.ball([323+14*press,72,19],10,"red");k.mark("試し押しレバーを倒す",[323+14*press,72,19],"read");
    k.box([222,166,109],180,25,7,"slate");
    scale(k,142,176,113,10,16,4,13);
    if(r)k.box([142+r.ys[0],176,117],4,18,3,"uv");
    if(show&&t>=.25)k.box([142+ys[0],176,121],4,18,4,"glow");
  });

  solid("measure-truss-bridge",(k,q)=>{
    k.view(12,15,[233,123,0],472);
    const {x,t,ys,show,reference:r}=q,C=237,L=20*x,X=n=>C+(n-4)*L/8;
    k.baseplate(235,199,426,123);
    for(const v of [-1,1])k.rod([46,190,32*v],[426,190,32*v],4,"chrome");
    for(const p of [X(0),X(8)]){
      k.box([p,187,0],35,14,82,"slate");
      k.prism([[p-14,183],[p,143],[p+14,183]],0,61,"steel");
      disc(k,p,145,0,8,73,"brass");
    }
    k.box([X(0),180,45],30,17,12,"hot");
    bind(k,q,"x","連動する橋脚を広げる",v=>[C-10*v,180,51]);
    k.box([C,143,0],L,7,53,"steel");
    for(let n=0;n<=8;n++){
      k.rod([X(n),104,-26],[X(n),104,26],1.9,"steel");
      for(const z of [-26,26]){
        k.rod([X(n),104,z],[X(n),144,z],1.9,"slate");
        if(n<8){
          k.rod([X(n),n%2?144:104,z],[X(n+1),n%2?104:144,z],2.1,"blue");
          const middle=n===3||n===4;
          k.rod([X(n),104,z],[X(n+1),104,z],middle?5:3,
            middle?(show?(ys[0]>1800?"red":"hot"):"copper"):"steel");
        }
      }
    }
    // Compression is reported for the equivalent top chord of the
    // two-dimensional truss, not half the value on each display edge.
    k.stand(C,7,-45,198);
    k.box([C,9,-19],31,14,71,"steel");
    k.rod([C,12,0],[C,52-24*(1-t),0],8,"chrome");
    k.rod([C,97-24*(1-t),0],[C,102-24*(1-t),0],5,"steel");
    k.box([C,74-24*(1-t),0],51,48,61,"slate");
    disc(k,C,74-24*(1-t),32,9,6,show?(ys[0]>1800?"laser":"sun"):"rubber");
    k.mark("荷重ブロックを下ろす",[C,74-24*(1-t),36],"read");
    if(show){
      for(const d of [-1,1])k.arrow([C+d*(5+ys[0]/30),90,39],[C+d*5,90,39],1.9,"sun");
    }
    if(r)for(const d of [-1,1])k.box([C+d*10*r.x,197,47],5,4,17,"uv");
  });

  solid("measure-incline-friction-coefficient",(k,q)=>{
    k.view(11,11,[233,122,0],477);
    const {x,t,show,ys,reference:r}=q;
    const P=(v,l,h=0,d=0)=>[50+l*cos(rad(v))-h*sin(rad(v)),189-l*sin(rad(v))-h*cos(rad(v)),d];
    const at=(...a)=>P(x,...a),s=show?ys[0]:0,u=175-s*108*t*t;
    k.baseplate(231,216,428,109);
    k.beam(at(-4,-8),at(247,-8),13,55,"slate");
    k.beam(at(0,-1),at(245,-1),2,52,"dark");
    disc(k,50,198,0,12,68,"steel");
    const lift=v=>P(v,223,-12,30),p=at(223,-12);
    k.rod([p[0],212,0],p,4,"chrome");
    k.coil([p[0],211,0],p,7,13,1.4,"brass");
    k.box([p[0],211,0],33,9,48,"dark");
    disc(k,...lift(x),10,19,"hot");
    bind(k,q,"x","昇降ねじのナットを動かす",lift);
    k.box(at(u,17),51,34,47,"blue",-rad(x));
    k.box(at(u,31),54,8,49,"steel",-rad(x));
    k.box(at(u,8,26),27,7,3,"chalk",-rad(x));
    // The sealed pair exposes a binary detector only. Playback
    // distance cannot encode a coefficient of kinetic friction.
    k.rod(at(149,-11,25),at(149,22-28*t,25),5,"red");
    k.box(at(149,-5,31),12,12,11,"steel",-rad(x));
    k.box([380,112,0],87,61,24,"slate");k.stand(380,97,-14,215);
    k.path([at(104,-12,-8),[219,210,-8],[380,210,-8],[380,132,-8]],2.6,"rubber");
    windowDigits(k,380,112,15,show?String(s):"-",1.38,show&&s?"sun":"glow");
    disc(k,380,167,2,15,32,"dark");disc(k,380,167,20,10,7,"red");
    k.mark("止めピンを戻して測る",[380,167,24],"read");
    if(r){
      const b=P(r.x,223,-12,32);
      k.rod(P(r.x,192,-12,32),b,1.7,"uv");
      disc(k,...b,4.5,3,"uv");
    }
  });

  solid("measure-collision",(k,q)=>{
    k.view(4,15,[235,115,0],477);
    const {x,t,show,ys,reference:r}=q,d=138*(t<=.5?1-2*t:(2*t-1)*x);
    track(k,28,441,158,0);
    for(const j of [-1,1]){
      const u=235+j*(29+d);
      cart(k,[u,158,0],48,j<0?"mint":"hot");
      k.box([u-j*26.5,139,0],5,16,28,"rubber");
      k.box([u-j*26.5,139,16],5,3+12*x,4,"ray");
      if(show){
        const speed=t<.5?-1:x;
        k.arrow([u,111,0],[u+41*j*speed,111,0],2.1,j<0?"glow":"sun");
      }
    }
    k.box([231,48,-33],285,58,17,"dark");
    for(const b of [101,360])k.stand(b,40,-40,158);
    const pad=e=>[109+245*e,48,-11];
    for(const e of q.xs){
      const u=pad(e)[0];
      k.box([u,48,-18],10,36,18,"slate");
      k.box([u,61-12*e,-8],6,8+24*e,3,"blue");
    }
    k.box([pad(x)[0],48,-3],11,41,6,"steel");
    k.box([pad(x)[0],48,1],8,37,4,"mint");bind(k,q,"x","衝突パッドを交換する",e=>[pad(e)[0],48,3]);
    k.box([233,171,22],35,23,13,"slate");disc(k,233,171,34,9,13,"red");
    k.mark("2台を同時に放す",[233,171,41],"read");
    scale(k,113,187,34,15,16,4);
    if(r)k.box([113+15*r.ys[0],187,39],4,16,4,"uv");
    if(show&&t>=.5)k.box([113+15*ys[0],187,42],4,18,4,"glow");
  });

  solid("measure-momentum-cons",(k,q)=>{
    k.view(7,12,[233,123,0],480);
    const {x,z,t,ys,show,reference:r}=q,V=show?ys[0]:0;
    const a=t<.4?213-(.4-t)*65*z:213+(t-.4)*65*V,b=max(213,a)+65;
    track(k,27,440,179,0);
    cart(k,[a,179,0],60,"mint");cart(k,[b,179,0],60,"hot");
    k.box([b,141,0],43,19,25,"steel");
    for(let n=0;n<x;n++)k.box([a+(n%3-1)*17,144-14*floor(n/3),0],16,13,23,"wood");
    k.box([a+32,161,0],6,9,14,"dark");k.box([b-32,161,0],6,9,14,"dark");
    if(show&&t>=.4)k.box([a+32.5,161,8],17,13,7,"glow");
    // Six unit crates feed an unpowered coupling trolley. The magazine
    // empties from left to right, exposing one detent per loaded crate.
    k.box([145,62,-18],179,51,28,"slate");
    for(let n=0;n<6;n++){
      const u=87+n*22;
      k.box([u,62,0],20,31,19,n<x?"dark":"wood");
      k.box([u,62,12],12,2,4,n<x?"steel":"ceramic");
    }
    const stop=v=>[76+22*v,62,18];
    k.box(stop(x),8,43,9,"hot");bind(k,q,"x","荷箱の仕切りを動かす",stop);
    k.stand(44,61,-31,176);k.rod([44,61,-31],[58,61,-31],6,"steel");
    k.stand(348,61,-35,175);
    crank(k,q,"z","貨車の進入速度を設定する",348,62,-11,39,v=>rad(-211+(v-2.5)*93));
    k.box([245,192,29],41,22,12,"dark");
    k.rod([245,192,37],[234+22*t,192,53],4,"steel");
    k.ball([234+22*t,192,53],9,"red");k.mark("連結フックを下ろす",[234+22*t,192,53],"read");
    if(r)k.box([213+39*r.ys[0],174,31],3,21,3,"uv");
    if(show){
      k.arrow([a-18,106,0],[a-18+16*(t<.4?z:V),106,0],2.3,"ray");
      if(t>=.4)k.box([a,181,31],4,13,3,"glow");
    }
  });

  solid("measure-impulse",(k,q)=>{
    k.view(4,9,[230,86,0],465);
    const {x,z,t,show,reference:r}=q;
    // Integrate the triangular force once for speed and twice for travel.
    const area=t<.5?t*t:.5-(1-t)**2,integral=t<.5?t**3/3:t*.5-.25+(1-t)**3/3;
    const v=5-.5*x*z*area,p=94+27*(5*z*t-.5*x*z*z*integral);
    track(k,37,431,186,0);cart(k,[p,186,0],50,"mint");
    k.box([183,77,-40],273,113,19,"slate");k.box([183,77,-29],258,105,5,"dark");
    for(const u of [60,305])k.stand(u,128,-35,182);
    const peak=f=>[69+57*z,116-4.1*f,-15],width=d=>[69+114*d,116,-15],start=[69,116,-15];
    for(let i=0;i<=4;i++){
      k.box([183,116-i*20.5,-25],232,1,2,"slate");
      k.box([69+57*i,75,-25],1,84,2,"slate");
    }
    k.path([start,peak(x),width(z)],2.4,"sun");
    disc(k,...peak(x),8,12,"hot");disc(k,...width(z),8,12,"mint");
    bind(k,q,"x","パルスの頂点を動かす",peak);bind(k,q,"z","パルスの底辺を伸ばす",width);
    k.box([388,143,0],60,76,55,"slate");
    k.coil([361,162,0],[409,162,0],18,9,2,"copper");
    k.box([388,135,29],46,37,9,"dark");
    disc(k,388,135,36,12,13,"red");k.mark("逆向きのパルスを送る",[388,135,42],"read");
    const center=382;
    k.box([center,62,-12],120,31,17,"dark");
    for(let j=-5;j<=5;j++)k.box([center+10*j,63,-2],2,j?11:24,3,"steel");
    k.rod([center,79,-12],[center,109,-12],5,"chrome");
    if(r)k.box([center+10*r.ys[0],59,4],4,24,3,"uv");
    if(show){
      const at=[69+114*z*t,116-4.1*x*(1-abs(1-2*t)),-10];
      k.ball(at,4.5,"glow");
      k.rod(at,[at[0],116,-10],1.8,"glow");
      k.box([center+10*v,62,8],5,27,4,"glow");
      if(abs(v)>1e-5)k.arrow([p,147,12],[p+12*v,147,12],2.2,"ray");
      else k.hoop([p,147,12],7,2,"ray");
    }
  });

  solid("measure-collision2d",(k,q)=>{
    k.view(0,58,[231,111,3],465);
    const {x,t,show,reference:r}=q,R=18,a=sqrt(1-x*x),X=250-2*R*a,Z=2*R*x;
    const dr=205*t-(X-131),s=max(0,dr);
    k.box([232,139,7],410,21,256,"wood");
    k.box([232,125,7],391,10,237,"mint");
    for(const j of [-1,1]){
      k.box([232,118,7+121*j],415,23,11,"dark");
      k.box([232+201*j,118,7],12,23,252,"dark");
      for(let i=-3;i<=3;i++)disc(k,232+50*i,116,7+121*j,2,13,"steel");
    }
    k.rod([48,118,0],[400,118,0],1.3,"chalk");
    const guide=b=>[104,102,2*R*b];
    k.rod([104,103,-10],[104,103,43],3,"slate");
    k.box(guide(x),9,12,8,"hot");bind(k,q,"x","キューの照準を横にずらす",guide);
    k.rod([46,102,Z],[112,102,Z],6,"wood",3);
    axle(k,53,102,Z,8,20,"dark");
    k.mark("キューで球を突く",[53,102,Z],"read");
    const red=[250+s*a*a,102,-s*x*a],white=[dr<0?131+205*t:X+s*x*x,102,Z+s*x*a];
    k.ball(red,R,"red");k.ball(white,R,"chalk");
    if(r){
      const b=r.x,c=sqrt(1-b*b);
      k.rod([250,117,0],[250+101*c*c,117,-101*c*b],1.8,"uv");
      k.rod([250-36*c,117,36*b],[250-36*c+101*b*b,117,36*b+101*c*b],1.8,"uv");
    }
    if(show){
      k.rod([131,116,Z],[min(white[0],X),116,Z],1.8,"ceramic");
      if(dr>=0){
        k.arrow([250,82,0],[250+102*a*a,82,-102*x*a],2.5,"laser");
        k.arrow([X,82,Z],[X+102*x*x,82,Z+102*x*a],2.5,"ray");
      }
    }
  });

  solid("measure-recoil",(k,q)=>{
    k.view(10,14,[230,121,0],479);
    const {show,ys,t,x,reference:r}=q,P=153-32*(show?ys[0]*t:0),prop=222+32*x*t;
    k.baseplate(230,190,421,102);
    for(const z of [-14,14])k.rod([43,157,z],[425,157,z],4,"chrome");
    for(let j=0;j<18;j++)disc(k,51+21*j,162,25,3,8,"steel");
    k.box([P,136,0],107,27,53,"blue");
    k.box([P,148,0],109,7,56,"dark");
    k.box([P-13,105,0],61,36,43,"slate");
    k.box([P-14,83,0],36,11,31,"rubber");
    axle(k,P+22,104,0,16,18,"dark");axle(k,P+34,104,0,13,8,"blue");
    k.ball([prop,116,0],13,"hot");k.hoop([prop,116,0],13,1.2,"ceramic");
    disc(k,P-15,135,30,9,12,"red");k.mark("撮影用の小道具を送り出す",[P-15,135,36],"read");
    // Two ground-fixed photogates define the prop's launch speed.
    // At the bottom, magnify only the recoil relative to its origin.
    k.stand(291,59,-33,188);k.stand(411,59,-33,188);
    k.box([352,55,-25],147,27,28,"slate");
    const pulse=v=>[302+19*(v-1),55,-5];
    for(const v of q.xs)disc(k,...pulse(v),4,18,"steel");
    k.box(pulse(x),13,32,13,"mint");
    bind(k,q,"x","射出時の対地速度を決める",pulse);
    for(const a of [291,411])k.box([a,107,-30],21,41,13,"dark");
    scale(k,221,184,34,-9.6,15);
    k.box([221,184,37],2,21,4,"chalk");
    k.stand(106,43,-42,186);
    windowDigits(k,106,35,-26,show?String(Number(ys[0].toFixed(5))):"-.----",.92,"ray");
    if(r)k.box([221-192*r.ys[0],184,40],3.5,17,3,"uv");
    if(show){
      k.box([221-192*ys[0]*t,184,43],4,19,3,"ray");
      k.arrow([153,157,30],[P,157,30],1.9,"ray");
      k.arrow([222,157,30],[prop,157,30],1.9,"sun");
    }
  });

  solid("measure-ballistic-pendulum",(k,q)=>{
    k.view(6,9,[233,120,0],471);
    const {x,t,show,ys,reference:r}=q,X=210,H=35,L=145;
    const radius=m=>14*(m/600)**(1/3);
    const impact=.34*(X-19.5-radius(x)-63)/116*sqrt(x/600),s=clip((t-impact)/(1-impact));
    const arc=show?acos(1-ys[0]/20)*sin(s*PI/2):0;
    const b=[X+L*sin(arc),H+L*cos(arc),0],h=20*(1-cos(arc));
    k.baseplate(234,212,426,105);
    k.stand(X,26,-33,212);k.box([X,26,-5],81,11,69,"slate");
    k.rod([X,H,0],b,2.6,"steel");disc(k,X,H,0,10,33,"brass");
    k.box(b,39,36,38,"mint", -arc);
    const u=X-19.5-radius(x),start=63;
    const spent=t>=impact;
    const clay=spent?[b[0]-(19.5+radius(x))*cos(arc),b[1]+(19.5+radius(x))*sin(arc),0]:
      [lerp(start,u,t/impact),H+L,0];
    k.ball(clay,radius(x),"hot");
    k.box([63,199,0],65,15,46,"dark");
    for(const j of [-1,1])k.rod([38,183,j*16],[97,183,j*16],3,"chrome");
    k.box([48,180,0],6,24,30,"slate");
    // A common compression stores the same launch energy for every
    // sample. Meter clay volume, not the spring draw, on the feed tube.
    k.stand(66,34,-31,198);
    k.rod([66,35,0],[66,132,0],19,"glass");
    k.rod([66,132,0],[66,153,0],19,"steel",6);
    const fill=m=>[66,130-.145*m,19];
    k.rod([66,131,0],[66,130-.145*x,0],15,"brass");
    k.box(fill(x),43,7,9,"hot");
    bind(k,q,"x","粘土の質量を量り取る",fill);
    k.coil([30,180,0],[43,180,0],9,4,1.6,"steel");
    disc(k,63,200,26,9,8,"red");k.mark("発射ばねを解放する",[63,200,30],"read");
    k.box([377,127,0],48,161,15,"dark");
    const Y=y=>190-48*y;
    for(let n=0;n<=14;n++)k.box([n%5?373:376,Y(n/5),9],n%5?14:28,1.7,3,"chalk");
    if(r)k.box([377,Y(r.ys[0]),12],44,3,4,"uv");
    if(show&&spent){
      k.box([377,Y(h),16],44,4,5,"sun");
      k.rod([b[0]+20,b[1],0],[346,b[1],0],1.3,"glow");
      k.rod([346,H+L,0],[346,b[1],0],2.4,"glow");
    }
  });

  solid("measure-center-of-mass",(k,q)=>{
    k.view(9,11,[236,124,0],481);
    const {x,t,show,ys,reference:r}=q,X=s=>61+35*s;
    const p=show?X(5+(ys[0]-5)*t):X(5);
    k.baseplate(232,208,424,115);
    k.box([236,137,0],386,12,28,"steel");
    scale(k,61,137,16,17.5,20,2);
    for(const d of [0,10]){
      const m=d?x:3,u=X(d);
      k.rod([u,130,0],[u,130-9*m,0],19,d?"mint":"blue");
      for(let n=1;n<m;n++)k.rod([u,130-9*n,0],[u,131-9*n,0],19.6,"dark");
      k.rod([u,130-9*m,0],[u,127-9*m,0],21,"brass");
    }
    bind(k,q,"x","右端の分銅を交換する",m=>[X(10),128-9*m,18]);
    for(const z of [-13,13])k.rod([63,187,z],[411,187,z],4,"steel");
    k.box([p,185,0],54,14,43,"dark");
    k.prism([[p-21,182],[p,143],[p+21,182]],0,23,"hot");
    disc(k,p,147,0,6,30,"steel");
    // Two end clamps keep the lightweight ruler level while an
    // automatic knife edge seeks the zero-torque point.
    for(const u of [61,411]){
      const h=144+47*t;
      k.rod([u,207,0],[u,h,0],8,"steel");
      k.box([u,h,0],36,5,21,"slate");
    }
    k.rod([X(5),203,-21],[X(5),80,-21],2,"ceramic");
    k.box([X(5),201,30],48,17,28,"slate");
    disc(k,X(5),201,47,9,11,"red");k.mark("つり合う支点を自動で探す",[X(5),201,53],"read");
    if(r)k.box([X(r.ys[0]),158,23],4,32,4,"uv");
    if(show)k.box([p,158,27],3,31,4,"glow");
  });

  solid("measure-force-time-profile",(k,q)=>{
    k.view(6,9,[236,118,0],478);
    const {x,t,ys,reference:r,show}=q,d=[.4,.6,.8,1,.25],slope=[0,.5,.25,.5,0];
    const names=["長い矩形波のパッド","短い三角波のパッド","台形波のパッド","長い三角波のパッド","短い矩形波のパッド"];
    const graph=(i,f,z=0)=>{
      const a=105,W=275*d[i],v=slope[i],u=151-f;
      return [[a,151,z],[a+W*v,u,z],[a+W*(1-v),u,z],[a+W,151,z]];
    };
    k.box([242,91,-17],306,149,19,"slate");
    k.box([242,91,-5],296,141,7,"dark");
    for(let j=0;j<=6;j++)k.box([242,151-j*20,0],279,1,2,"slate");
    for(let j=0;j<=10;j++)k.box([105+j*27.5,91,0],1,124,2,"slate");
    for(const u of [101,381])k.stand(u,125,-16,218);
    k.box([231,208,4],412,36,61,"slate");
    for(let j=0;j<5;j++){
      const u=72+j*80,b=52*d[j],v=slope[j];
      k.box([u,208,37],70,31,6,j===x?"blue":"dark");
      k.path([[u-b/2,216,42],[u+b*(v-.5),200,42],[u+b*(.5-v),200,42],[u+b/2,216,42]],1.9,"chalk");
    }
    bind(k,q,"x",names[q.i],(_,j)=>[72+j*80,208,42]);
    k.box([57,106,-14],37,93,33,"steel");
    k.box([83,106,-15],20,28,11,"slate");
    k.rod([57,92,2],[53,78+37*t,21],6,"copper");
    k.ball([53,78+37*t,21],10,"red");k.mark("記録レバーを押す",[53,78+37*t,21],"read");
    k.rod([92,16,12],[389,16,12],3.2,"steel");
    if(r)k.path(graph(r.x,r.ys[0],3),1.9,"uv");
    if(show){
      const H=ys[0],v=slope[x],X=105+275*t*d[x],height=v?min(1,t/v,(1-t)/v):1,Y=151-H*height;
      const line=graph(x,H,7),drawn=line.filter(p=>p[0]<X);
      k.path(line,1.4,"mint");
      if(t>0){
        const outline=[...drawn,[X,Y,7],[X,151,7]];
        k.path(outline,2.1,"glow");
      }
      k.rod([X,16,10],[X,Y,10],1.8,"steel");k.ball([X,Y,10],5,"sun");
    }
  });

  solid("measure-rocket-equation",(k,q)=>{
    k.view(6,14,[237,114,0],473);
    const {x,t,show,reference:r}=q,p=x/100,m=1-p*t,v=-2*log(m);
    const u=156+78*(2/p)*(p*t+m*log(m));
    k.box([232,188,0],396,46,63,"slate");
    k.box([232,183,31],369,29,5,"dark");
    // A fixed-length mass budget partitions inert mass and propellant.
    // The right edge retreats as the burn proceeds, with no change in
    // exhaust speed. The ship's position integrates the logarithmic speed.
    const split=n=>[402-3.4*n,183,39],dry=340*(1-p),fuel=340*p*(1-t);
    k.box([62+dry/2,183,35],dry,21,4,"steel");
    k.box([62+dry+fuel/2,183,35],fuel,21,4,"hot");
    k.box(split(x),6,39,9,"mint");bind(k,q,"x","燃料の質量割合を決める",split);
    for(let j=0;j<=10;j++)k.box([62+34*j,165,27],2,9,3,"chalk");
    k.rod([u-46,92,0],[u+39,92,0],23,"steel");
    k.rod([u+39,92,0],[u+75,92,0],23,"mint",0);
    k.rod([u-45,92,0],[u-62,92,0],10,"dark",19);
    k.rod([u-40,92,0],[u-31,92,0],24,"brass");
    disc(k,u+17,92,23,11,4,"dark");disc(k,u+17,92,26,8,3,"blue");
    k.rod([u-17,48,0],[u-17,136,0],3.5,"chrome");
    for(const j of [-1,1])for(let n=0;n<3;n++)k.box([u-17,92+j*44,n*20-20],34,4,18,"blue");
    k.mark("ノズルの弁を開く",[u-52,92,13],"read");
    if(show){
      for(let i=0;i<12;i++){
        const a=turn*i/12,l=(i/12+3*t)%1;
        if(l<1-t*.35&&t<1)k.ball([u-65-l*58,92+12*sin(a)*(1+l),10*cos(a)],3-l,"sun");
      }
      k.arrow([u,40,0],[u+34*v,40,0],2.4,"ray");
      k.box([62+85*v,206,34],4,11,4,"glow");
    }
    scale(k,62,206,31,17,20);
    if(r)k.box([62+85*r.ys[0],206,37],4,15,4,"uv");
  });

  solid("measure-multistage-rocket",(k,q)=>{
    k.view(7,14,[234,121,0],476);
    const {x,z,t,show,reference:r}=q;
    const burn=(ratio,f,ve)=>-ve*log(1-f*(1-1/ratio));
    const d=(ratio,f,v)=>{const p=1-1/ratio,m=1-p*f;return v*(p*f+m*log(m))/p;};
    const a=min(1,2*t),b=max(0,2*t-1),v1=burn(x,a,2),v2=burn(z,b,3);
    const A=113+41*(d(x,a,2)+v1*b),B=A+90+41*d(z,b,3);
    k.box([232,192,0],397,62,43,"slate");
    // The two ledgers have one dry-mass unit each. Their scales are
    // independent, since a stage's mass ratio is not its share of launch mass.
    for(const [j,u,p,c] of [[0,45,a,"blue"],[1,244,b,"hot"]]){
      const v=j?z:x,key=j?"z":"x";
      k.box([u+91,191,23],186,41,5,"dark");
      k.box([u+25,191,27],50,26,5,"steel");
      const l=50*(v-1)*(1-p);
      k.box([u+50+l/2,191,28],l,26,5,c);
      for(const f of q[key+"s"])k.box([u+50*f,210,28],2,7,5,"chalk");
      const cap=f=>[u+50*f,191,32];
      k.box(cap(v),7,37,9,c);
      bind(k,q,key,j?"第2段の質量比を変える":"第1段の質量比を変える",cap);
    }
    const y=78;
    axle(k,A,y,0,23,88,"blue");axle(k,A+40,y,0,24,9,"steel");
    k.rod([A-44,y,0],[A-62,y,0],10,"dark",20);
    axle(k,B,y,0,21,76,"hot");k.rod([B+38,y,0],[B+73,y,0],21,"ceramic",0);
    k.rod([B-38,y,0],[B-45,y,0],9,"dark",15);
    for(const [u,p,c] of [[A-64,a,"ray"],[B-47,b,"sun"]])if(p>0&&p<1){
      const len=c==="sun"?max(0,min(33,u-A-45)):33;
      k.rod([u,y,0],[u-len,y,0],10,c,1);
    }
    disc(k,A-36,y,24,9,8,"red");k.mark("第1段に点火する",[A-36,y,29],"read");
    const U=59;
    scale(k,U,145,16,29,12,2);
    if(r)k.box([U+58*r.ys[0],145,20],4,16,4,"uv");
    if(show){
      k.arrow([U,127,13],[U+58*v1,127,13],3,"ray");
      k.arrow([U+58*v1,127,13],[U+58*(v1+v2),127,13],3,"sun");
      k.box([U+58*v1,136,15],3,23,5,"steel");
    }
  });

  solid("measure-water-rocket",(k,q)=>{
    k.view(11,10,[229,115,0],451);
    const {x,t,show,ys,reference:r}=q,X=188,signal=show?ys[0]:0,Y=179-73*signal*t*t;
    k.baseplate(229,211,360,126);
    k.box([X,196,0],90,29,73,"slate");
    k.box([X,182,0],72,6,61,"steel");
    k.rod([X,Y-4,0],[X,Y-68,0],20,"steel");
    k.rod([X,Y-68,0],[X,Y-98,0],20,"mint",0);
    k.rod([X,Y-14,0],[X,Y-27,0],21,"blue");
    k.rod([X,Y-9,0],[X,Y,0],9,"dark",13);
    for(const j of [-1,1])k.prism([[X+j*17,Y-39],[X+j*35,Y-3],[X+j*17,Y-7]],0,6,"blue");
    const H=(x-.5)*13;
    if(H>0)k.rod([X,Y-28,0],[X,Y-28-H,0],21,"hot");
    // Ballast is independent of the hidden launch thrust. All samples
    // with the same binary signal give the same schematic lift.
    k.stand(91,46,-11,210);
    k.box([91,111,0],43,149,13,"slate");
    const pos=m=>[91,171-44*(m-.5),14];
    for(const m of q.xs)k.box(pos(m),35,2,4,"chalk");
    k.box(pos(x),32,10,11,"hot");bind(k,q,"x","機体のバラストを調整する",pos);
    if(r)k.box([111,pos(r.x)[1],22],11,4,7,"uv");
    k.stand(332,83,-16,210);
    k.box([332,83,0],69,64,27,"slate");
    windowDigits(k,332,83,16,show?String(signal):"-",1.58);
    k.path([[237,190,-12],[332,190,-12],[332,112,-12]],3,"rubber");
    k.rod([258,209,17],[258,171,17],6,"dark");
    k.rod([258,172,17],[263+25*t,154,26],4,"chrome");
    k.ball([263+25*t,154,26],9,"red");k.mark("発射台の弁を開く",[263+25*t,154,26],"read");
    if(show){
      for(let j=0;j<7;j++){
        const a=(j/7+t*2)%1;
        k.ball([X+9*sin(turn*j/7),Y+1+(26+179-Y)*a,16+j*2],2.5,"ray");
      }
      k.arrow([X+51,Y-48,0],[X+51,Y-48+11*x,0],2.1,"sun");
    }
  });

  solid("measure-crumple-zone",(k,q)=>{
    k.view(8,11,[238,62,0],476);
    const {x,z,t,show,ys,reference:r}=q,front=117+(show?98*ys[1]*(2*t-t*t):0);
    track(k,35,433,181,0);
    k.box([427,126,0],23,111,71,"slate");
    for(let n=0;n<5;n++)k.box([425,93+n*18,37],18,7,4,n%2?"hot":"steel",-.29);
    cart(k,[front-37,181,0],74,"blue");
    k.box([front-39,136,0],47,29,28,"steel");
    k.box([front-39,135,15],41,16,3,"dark");
    const ballast=m=>[front-39,114-.073*(m-900),12];
    const h=9+.073*(x-900);
    k.box([front-39,122-h/2,0],46,h,27,"wood");
    k.box(ballast(x),49,7,15,"hot");
    bind(k,q,"x","試験車のバラストを調整する",ballast);
    k.box([front+3,157,0],6,38,52,"steel");
    // Force-controlled collapsible cells. No advance stop position:
    // only the available room is marked before taking a measurement.
    for(const v of [-1,1]){
      const zig=row(19,j=>[lerp(front+6,416,j/18),155+(j%2?12:-12),v*18]);
      k.path(zig,2,"brass");
    }
    k.box([117+98*2.1,188,30],4,20,4,"chalk");
    k.stand(188,14,-28,182);
    crank(k,q,"z","緩衝時間を変える",188,15,-7,34,v=>rad(-178+(v-.15)*708));
    disc(k,143,192,34,10,16,"red");k.mark("等減速試験を開始する",[143,192,42],"read");
    if(r)k.box([117+98*r.ys[1],185,35],4,27,3,"uv");
    if(show){
      k.arrow([408,37,32],[408-.86*ys[0],37,32],2.3,"laser");
      k.box([front,187,34],4,17,3,"glow");
    }
  });

  solid("measure-skateboard-push",(k,q)=>{
    k.view(6,12,[232,124,0],478);
    const {x,z,t,show,ys,reference:r}=q,u=x*t,A=206-38*75*u*u/60,B=282+38*75*u*u/z;
    track(k,32,434,179,0);
    for(const [p,d,c,m] of [[A,-1,"mint",60],[B,1,"hot",z]]){
      k.box([p,164,0],69,8,23,c);
      for(const j of [-1,1]){
        disc(k,p+22*j,172,0,7,31,"dark");
        disc(k,p+22*j,172,16,3,3,"steel");
        k.box([p+18*j,157,0],17,6,11,"dark");
        k.path([[p+18*j,154,0],[p+14*j-8*d,137,3],[p,126,0]],5,"slate");
      }
      k.rod([p,126,0],[p-9*d,90,0],12,c,14);
      k.ball([p-12*d,75,0],11,"ceramic");
      k.ball([p-12*d,69,0],12,c,7,12);
      k.path([[p-10*d,100,7],[p-18*d,114,7],[p-32*d,107,7]],4,c);
      k.box([p+13*d,110,0],12,18+.19*(m-30),28,"slate");
      if(show)k.arrow([p,52,0],[p+18*d*150*u/m,52,0],2.3,d<0?"glow":"sun");
    }
    // Extend the force link between the boards, rather than stretching
    // the riders' arms as the contact interval grows.
    const mid=(A+B)/2;
    k.rod([A+32,107,7],[mid,107,7],6,"steel");
    k.rod([mid,107,7],[B-32,107,7],5,"brass");
    disc(k,mid,107,13,9,15,"red");k.mark("ロッドで押し合う",[mid,107,21],"read");
    k.stand(92,98,-30,176);
    crank(k,q,"x","ロッドの作動時間を設定する",92,99,-15,37,v=>rad(-200+(v-.2)*278));
    k.box([422,111,-15],31,136,28,"dark");
    const pack=m=>[422,161-1.37*(m-30),7];
    for(const m of q.zs)k.box(pack(m),26,3,16,"steel");
    k.box(pack(z),32,12,17,"hot");bind(k,q,"z","相手の重りを替える",pack);
    k.box([422,181,-12],45,12,48,"slate");
    if(r)k.box([202+22*r.ys[0],190,33],3,14,5,"uv");
    if(show){
      k.rod([202,190,33],[202+22*ys[0]*t,190,33],2.5,"ray");
      k.box([202,190,33],3,16,4,"steel");
    }
  });
})(window.ProbeLab);
