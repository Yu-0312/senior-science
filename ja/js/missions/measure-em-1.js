/* Electrical and modern physics · measurement instruments 1. */
(function(kit){
  "use strict";
  const {solid}=kit.spatial;
  const {PI,min,max,abs,sqrt,exp,sin,cos,atan,floor,round}=Math;
  const {tau,steps,mix,polar,ease,sample,pin,axis,cap,lug,wire,cartridge,cell,sign,fixture,knife,rule,wheel,gauge,flash}=kit.measureEmTools;

  solid("measure-coulomb",(k,q)=>{
    // The carriage sets the centre-to-centre distance. The electrometer
    // locks the carriage before releasing its torsion needle.
    const {rod,box,ball,hoop,mark}=k,at=r=>[371-30*r,147,37];
    k.view(-12,13,[236,121,1],456);k.baseplate(239,213,426,141);
    for(const z of [-13,26])rod([48,146,z],[414,146,z],4,"chrome");
    for(const x of [48,414])box([x,179,6],18,69,62,"slate");
    box([221,166,30],326,24,11,"dark");rule(k,[71,174,37],[371,174,37],20,2,15);
    const [x]=axis(k,q,"正の試験電荷の台車",at);
    for(const a of [x,371]){
      box([a,146,7],39,24,52,"slate");
      rod([a,140,4],[a,91,4],5,"ceramic");
      for(const y of [118,125,132])rod([a,y,4],[a,y-2,4],10,"steel");
    }
    box([x,147,35],28,12,7,"hot");box([x,165,38],2,23,3,"sun");
    ball([x,76,4],18,"red");sign(k,[x,76,22],1,16);
    ball([371,76,4],15,"slate");ball([371,76,4],24,"glass");
    hoop([371,76,4],23,1.7,"chrome",[0,1,0]);
    const lock=[406,153,45];
    rod([379,146,28],lock,4,"brass");ball(lock,8,q.show?"mint":"red");
    mark("固定して力を測る",lock,"read");
    box([221,196,43],322,26,20,"dark");
    rule(k,[75,206,54],[367,206,54],28,2,7,"steel");
    box([221,195,55],2,18,2,"chalk");
    if(q.show){
      // Signed linear scale on the load cell. Arrows on the spheres have
      // compressed lengths to avoid crossing when the spheres attract.
      const F=sample(q)*ease(q.t),r=pin(q);
      if(r!=null)box([221+2*r,190,56],3,8,2,"uv");
      box([221+2*F,196,58],5,17,2,"glow");
      for(const [a,d]of [[x,-1],[371,1]]){
        const length=min(6+5.8*sqrt(abs(F)),F<0?15*q.x-5:58)*Math.sign(F);
        k.arrow([a,42,4],[a+d*length,42,4],2.3,"glow");
      }
    }
  });

  solid("measure-ohms",(k,q)=>{
    // Selecting a tap changes the live length of the winding. The internal
    // resistance remains in series even when the slider approaches the lead.
    const {box,rod}=k;
    k.view(-16,16,[230,118,10],459);fixture(k,235,119,-22,420,188,34);
    for(const u of [63,390])box([u,217,-35],58,9,77,"rubber");
    cell(k,66,95,0,93);
    cartridge(k,[66,44,0],[176,44,0],"violet",10);
    rod([176,44,0],[176,112,0],2,"copper");
    const tap=r=>[176+13*r,67,26];
    rod([176,99,0],[410,99,0],12,"ceramic");
    for(let i=0;i<18;i++){
      const x=176+13*i;
      k.coil([x,99,0],[x+13,99,0],13,2,1.7,i<q.x?"copper":"steel");
    }
    rod([176,67,17],[420,67,17],3.4,"chrome");
    for(const v of q.xs)cap(k,176+13*v,67,20,3,6,"brass");
    const [x]=axis(k,q,"負荷抵抗のタップ",tap);
    box([x,67,25],12,14,12,"hot");rod([x,67,24],[x,99,13],3,"brass");
    // The axial winding starts and ends on its lower edge, not its axis.
    k.path(steps(9,t=>[x,99+13*sin(t*PI/2),13*cos(t*PI/2)]),2,"brass");
    wire(k,[420,67,17],[415,176,0],"rubber",0,15);
    rod([415,176,0],[349,176,0],2.3,"copper");knife(k,"負荷をつなぐ",[349,176,0],[293,176,0],q.show);
    wire(k,[293,176,0],[66,145,0],"rubber",25,8);
    gauge(k,119,159,18,104,q.show?sample(q)*ease(q.t):null,0,6.25,pin(q));
    box([288,133,-12],231,21,10,"rubber");
    if(q.show){
      const w=222*6/(6+q.x);
      box([177+w/2,133,-4],w,13,4,"violet");box([288+w/2,133,-4],222-w,13,4,"sun");
      const old=q.reference;
      if(old)box([177+222*6/(6+old.x),133,1],3,19,2,"chalk");
      // The amplified top of the watt scale separates adjacent peak readings.
      const p=sample(q),u=max(0,(p-5.75)*340);
      box([231,164,4],96,18,9,"dark");
      rule(k,[187,164,10],[272,164,10],5,5,5,"steel");
      if(u>0)box([187+u,165,12],3,11,2,"glow");
      if(pin(q)>5.75)box([187+(pin(q)-5.75)*340,159,12],3,8,2,"uv");
    }
  });

  solid("measure-iv-measurement",(k,q)=>{
    // A stack of equal cells provides integer voltages. The offset belongs
    // to the meter, not the conducting lead. Paired marks expose the slope.
    const {box,rod}=k;
    k.view(17,15,[230,128,0],464);k.baseplate(237,220,426,114);
    fixture(k,236,118,-9,405,198,28);
    const at=v=>[81,194-22*v,17];
    for(let i=0;i<7;i++){
      const y=183-22*i;
      rod([105,y-11,2],[105,y+11,2],10,"slate");
      rod([105,y-11,2],[105,y-5,2],10,i<q.x?"hot":"steel");
      box([106,y,13],6,12,2,i<q.x?"sun":"slate");
      rod([81,y-11,5],[105,y-11,2],2,"copper");cap(k,81,y-11,9,5.7,6,"brass");
    }
    const u=axis(k,q,"電池のクリップ",at);
    cap(k,...u,9,11,"red");
    wire(k,u,[183,61,6],"red",0,22);
    cartridge(k,[183,61,6],[259,61,6],"slate",8);
    wire(k,[259,61,6],[323,134,6],"copper",0,22);
    gauge(k,352,81,18,141,q.show?sample(q)*ease(q.t):null,0,80,pin(q),"red",16);
    for(const x of [323,386])lug(k,x,134,0,x===323?"red":"rubber");
    wire(k,[386,134,6],[371,185,12],"rubber",3,15);
    knife(k,"回路を閉じる",[371,185,12],[313,185,12],q.show);
    wire(k,[313,185,12],[105,194,2],"rubber",17,17);
    box([205,132,-2],129,96,12,"rubber");
    const pos=(x,y)=>[151+15*x,170-.96*y,8];
    for(let i=0;i<=7;i++)rod(pos(i,0),pos(i,80),.65,"slate");
    for(let i=0;i<=8;i++)rod(pos(0,10*i),pos(7,10*i),.65,"slate");
    if(q.show){
      const b=pos(q.x,sample(q)),r=q.reference;
      if(r){
        const a=pos(r.x,r.ys[0]);
        rod(a,b,1.6,"glow");k.hoop(a,4,1.4,"uv");
        rod(a,pos(q.x,r.ys[0]),1.1,"uv");rod(pos(q.x,r.ys[0]),b,1.1,"sun");
      }
      k.ball(b,4,"sun");
    }
  });

  solid("measure-closed-circuit-emf",(k,q)=>{
    // A constant-current sink with a finned heat spreader is connected
    // across a sealed cell. A fixed six-volt reference remains on the scale.
    const {rod,box,mark}=k;
    k.view(-19,17,[239,121,2],452);k.baseplate(240,216,416,164);
    box([114,141,1],122,148,84,"dark");
    box([114,73,1],126,15,89,"slate");box([114,206,0],124,14,88,"rubber");
    for(const d of [-1,1]){
      const a=111+d*37,c=d<0?"red":"blue";
      rod([a,66,0],[a,52,0],9,c);sign(k,[a,102,44],-d,18);
      wire(k,[a,53,0],[d<0?236:271,48,30],c,-38,13,2.8);
    }
    box([319,129,-16],203,171,89,"slate");
    for(let i=0;i<6;i++)box([224+7*i,162,32],3,83,32,"chrome");
    for(const x of [236,271])lug(k,x,48,27,x===236?"red":"blue");
    wheel(k,q,"電子負荷の設定電流",315,159,31,34,"x",-2.2,2.2,"hot",v=>-2.2+4.4*v);
    box([364,90,34],85,90,9,"rubber");
    for(const [x,l]of [[337,0],[354,1],[371,2],[388,3]])box([x,90,40],5,71,3,"slate");
    const y=v=>128-31*(v-3.5);
    for(let i=0;i<=10;i++)box([311,y(3.5+.25*i),39],i%2?6:11,1.5,3,"ceramic");
    rod([319,y(6),42],[410,y(6),42],1.5,"sun");
    if(q.show){
      const v=6+(sample(q)-6)*ease(q.t),d=6-v;
      if(d>0)box([365,y(6-d/2),43],18,31*d,2,"blue");
      box([365,y(v),47],79,3.5,2,"glow");
      if(pin(q)!=null)box([391,y(pin(q)),49],28,3,2,"uv");
    }
    const lever=[392,q.show?189:164,55];
    cap(k,392,176,35,16,9,"rubber");rod([392,176,36],lever,4,"steel");
    k.ball(lever,9,q.show?"mint":"red");mark("端子電圧を読む",lever,"read");
  });

  solid("measure-resistors",(k,q)=>{
    // Network cards are drawn as actual series chains and parallel buses.
    // Widths beside the branches report current fraction, not resistance.
    const {rod,box}=k;
    k.view(-14,15,[235,125,4],457);fixture(k,236,119,-12,428,183,42);
    for(const x of [75,390])box([x,217,-27],51,13,76,"rubber");
    const socket=i=>[74+55*i,182,13];
    for(let i=0;i<4;i++){
      cap(k,...socket(i),13,6,"rubber");cap(k,...socket(i),8,9,"brass");
      const bars=i===2?3:2;
      for(let b=0;b<bars;b++)box([74+55*i,178+6*b,18],i===0&&b===0||i===3&&b===1?7:13,2,2,"dark");
    }
    const jack=axis(k,q,"配線板を差し替える",(_,i)=>socket(i));
    cap(k,...jack,14,14,"hot");
    const port=lug(k,301,167,-4,"blue");
    wire(k,jack,port,"blue",-18,11);
    const bus=(a,b,rows)=>{
      const end=rows.length-1;
      for(const x of [a,b])rod([x,rows[0][0],0],[x,rows[end][0],0],2.4,"copper");
      const weight=rows.map(([, ...arr])=>1/arr.reduce((n,u)=>n+u)),sum=weight.reduce((n,u)=>n+u);
      for(const [i,[y,...arr]]of rows.entries()){
        for(const x of [a,b])cap(k,x,y,1,4,5,"brass");
        for(const [n,r] of arr.entries()){
          const w=(b-a)/arr.length;
          cartridge(k,[a+n*w,y,0],[a+(n+1)*w,y,0],r===3?"hot":r===6?"blue":"mint",8);
        }
        if(q.show){
          const d=weight[i]/sum;
          k.arrow([a+3,y+14,6],[a+3+min(65,b-a-13)*d,y+14,6],1.5,"sun");
          k.ball([a+(b-a)*q.t,y,10],2.5,"glow");
        }
      }
    };
    if(q.x===1){bus(50,173,[[89,3]]);bus(173,293,[[61,6],[117,12]]);}
    if(q.x===2)bus(50,293,[[61,3,6],[117,12]]);
    if(q.x===3)bus(50,293,[[48,3],[89,6],[130,12]]);
    if(q.x===4){bus(50,173,[[61,3],[117,6]]);bus(173,293,[[89,12]]);}
    gauge(k,367,85,5,120,q.show?sample(q)*ease(q.t):null,0,15,pin(q),"red",15);
    wire(k,[293,89,0],[342,132,4],"rubber",7,15);
    // Strain relief carries the red cord around the board. A straight
    // arc here would run through the meter face and across its needle.
    k.path([[50,89,0],[42,89,0],[36,95,0],[36,197,0],[43,204,0],
      [420,204,0],[427,197,0],[427,140,0],[420,132,1],[394,132,8]],2.1,"red");
    for(const x of [342,394])lug(k,x,132,0,x===394?"red":"rubber");
    k.rod([320,169,2],[386,169,2],5,"steel");box([353,169,11],37,23,15,"slate");
    box([353,169,q.show?19:25],27,11,7,q.show?"glow":"hot");
    k.mark("固定して抵抗を測る",[353,169,26],"read");
  });

  solid("measure-capacitor",(k,q)=>{
    // A timed contact samples one charging interval. The equal-area metal
    // plates and stored-charge scale are independent of the energy scale.
    const {box,rod,ball}=k;
    k.view(17,14,[244,124,3],461);k.baseplate(239,219,427,139);
    box([101,138,-8],118,160,69,"slate");
    box([101,131,27],114,134,5,"dark");
    const at=v=>polar(101,111,43,-2.42+2.42*v,37);
    for(const s of q.xs)cap(k,...at(s),2.8,3,"ceramic");
    cap(k,101,111,33,34,8,"chrome");cap(k,101,111,39,29,8,"slate");
    const stop=axis(k,q,"サンプリング時計",at);
    rod([101,111,45],stop,3,"hot");cap(k,...stop,5,10,"brass");
    if(q.show)rod([101,111,47],polar(101,111,38,-2.42+2.42*q.x*q.t,47),1.8,"glow");
    const gate=[101,q.show?199:184,39];
    k.hoop([101,189,31],15,3,"steel");
    rod([101,189,33],gate,4,"chrome");ball(gate,8,"red");k.mark("充電を開始",gate,"read");
    box([246,199,0],120,39,94,"dark");
    for(const y of [97,143])box([246,y,0],108,6,68,y<100?"copper":"steel");
    box([246,120,0],102,40,58,"haze");
    for(const x of [200,292])rod([x,182,-25],[x,100,-25],4,"ceramic");
    cartridge(k,[166,49,0],[254,49,0],"violet",9);
    rod([254,49,0],[254,97,0],2,"copper");wire(k,[166,49,0],[134,80,0],"red",-8,7);
    wire(k,[246,143,0],[154,177,0],"blue",45,25);
    const voltage=q.show?1-exp(-q.x*q.t/.6):0;
    if(q.show)for(const d of [-1,1])for(let j=0;j<round(8*voltage);j++){
      const x=204+12*j;
      sign(k,[x,120+12*d,32],-d,8,d<0?"laser":"ray");
    }
    box([375,139,0],106,157,65,"slate");
    flash(k,375,94,33,21,q.show&&72*voltage**2>=36);
    for(let j=0;j<2;j++)box([375,142+32*j,34],94,15,7,"dark");
    box([375,174,39],2,22,2,"chalk");
    if(q.show){
      for(const [j,v]of [voltage,voltage**2].entries())if(v>0)box([331+44*v,142+32*j,39],88*v,10,3,j?"sun":"ray");
      if(pin(q)!=null)box([331+88*pin(q)/72,174,42],2,20,3,"uv");
    }
  });

  solid("measure-wheatstone",(k,q)=>{
    // Matching upper arms plug into the two bridge nodes. Detector polarity
    // follows the red lead. Post heights show individual midpoint potentials.
    const {rod,box}=k;
    k.view(7,11,[237,128,5],464);fixture(k,237,119,-14,435,202,48);
    for(const x of [66,407])box([x,223,-31],55,10,75,"rubber");
    const T=[237,42,0],B=[237,199,0];
    for(const [d,r,key,label]of [[-1,q.x,"x","左上の抵抗"],[1,q.z,"z","右上の抵抗"]]){
      const x=237+d*142,E=[x,122,0],pos=n=>[237+d*(44+4*n),64+2*n,18];
      rod(T,pos(0),2.1,"copper");
      cartridge(k,E,B,"violet",8);
      cap(k,...E,6,8,d<0?"red":"rubber");
      const a=axis(k,q,label,pos,key);
      for(const v of q.xs)cap(k,...pos(v),4.5,6,"steel");
      const end=pos(18);
      rod(pos(0),end,6.5,"ceramic");
      k.coil(pos(0),end,7,18,1.3,"copper");
      // Radial end of the winding on an arm sloped 2/4 in scene space.
      const [x0,y0,z0]=pos(0);
      rod(pos(0),[x0-7/sqrt(5),y0+14*d/sqrt(5),z0],1.6,"copper");
      wire(k,a,E,"hot",8,21,2.3);
      cap(k,...a,10,20,"hot");cap(k,a[0],a[1],29,4,4,"chrome");
      const i=237+181*d;
      box([i,123,0],19,126,10,"rubber");rule(k,[i+2,183,7],[i+2,63,7],12,2,5);
      if(q.show){
        const v=36/(6+r),h=v*20*ease(q.t);
        box([i,183-h/2,10],8,h,3,d<0?"laser":"ray");
        if(q.reference)box([i,183-720/(6+(d<0?q.reference.x:q.reference.z)),13],17,3,3,"uv");
      }
      wire(k,E,[237+56*d,133,13],d<0?"red":"rubber",5,9);
    }
    gauge(k,237,123,15,137,q.show?sample(q)*ease(q.t):null,-2.5,2.5,pin(q));
    for(const [p,s]of [[T,1],[B,-1]]){
      cap(k,...p,11,11,s>0?"red":"blue");sign(k,[p[0],p[1],7],s,14);
    }
    const h=q.show?14:22;
    cap(k,324,182,4,15,10,"steel");cap(k,324,182,h,11,14,q.show?"mint":"red");
    k.mark("電圧を測る",[324,182,h+8],"read");
  });

  solid("measure-e-deflection",(k,q)=>{
    // The two plate faces and particle flight use one geometric scale.
    // The detached fluorescent ruler expands the exit displacement only.
    const {box,rod,mark}=k;
    k.view(-11,14,[238,122,6],459);k.baseplate(240,220,427,148);
    const X=83,Y=96,L=216,x1=X+L;
    box([54,Y,0],48,49,52,"slate");
    rod([58,Y,0],[X,Y,0],10,"chrome",6);
    for(const x of [54,118,271])k.stand(x,x===54?108:125,-3,219);
    for(const d of [-1,1]){
      const y=Y+27*d,c=d<0?"red":"blue";
      box([X+L/2,y,0],L,6,66,c);
      for(let n=0;n<5;n++)sign(k,[X+18+n*45,y,35],-d,10);
      for(const x of [98,284])box([x,Y+44*d,-28],9,32,10,"ceramic");
    }
    for(const x of [104,148,192,236,280])k.arrow([x,Y-14,-15],[x,Y+13,-15],1.2,"steel");
    const contact=u=>[X+21+(u-20)*2.1,41,14];
    rod([X+15,41,14],[X+194,41,14],3,"steel");
    for(const v of q.zs)cap(k,...contact(v),4,6,"brass");
    const pad=axis(k,q,"極板の電圧",contact,"z");
    box(pad,15,14,11,"red");rod(pad,[pad[0],68,12],2.7,"brass");
    box([136,183,24],202,52,47,"dark");
    const pick=v=>[53+3.25*(v*v-16),182,53];
    for(const v of q.xs)lug(k,pick(v)[0],182,46,"brass");
    const bias=axis(k,q,"電子銃の加速設定",pick);
    cap(k,...bias,9,11,"blue");wire(k,bias,[54,108,25],"blue",18,13);
    cap(k,54,Y,27,12,7,"rubber");cap(k,54,Y,33,9,8,q.show?"glow":"hot");mark("電子を発射",[54,Y,39],"read");
    box([369,119,0],110,192,65,"slate");
    box([369,98,34],98,124,5,"rubber");
    rule(k,[396,148,39],[396,40,39],9,2,12);
    box([364,148-48*.95,38],63,48*.30,1.3,"blue");
    box([369,183,35],94,19,7,"dark");rule(k,[324,194,39],[414,194,39],9,3,6,"steel");
    k.hoop([x1,Y,0],12,2,"brass",[1,0,0]);
    if(q.show){
      const dy=sample(q),time=sample(q,1),s=min(1,2.25*q.t/time);
      const point=u=>[X+u*L,Y-2.4*dy*u*u,0];
      k.path(steps(42,u=>point(u*s)),1.7,"glow");k.ball(point(s),3,"sun");
      const old=pin(q);
      if(old!=null){
        box([363,148-48*old,42],47,2,2,"uv");
        box([324+40*pin(q,1),183,42],2.5,14,1.7,"uv");
      }
      if(s===1){
        box([363,148-48*dy,45],51,2.7,2,"glow");
        k.ball([363,148-48*dy,47],4,"sun");
      }
      const w=40*s*time;box([324+w/2,183,41],w,6,2,"sun");
    }
  });

  solid("measure-circuit-sandbox",(k,q)=>{
    // Lamp cassettes connect to two buses. In the series cassette a single
    // centre jumper joins the two sockets; there is no spare parallel lead.
    const {box,rod,mark}=k;
    k.view(-13,14,[236,121,8],452);fixture(k,235,121,-6,416,187,54);
    for(const x of [79,388])box([x,219,-22],48,12,91,"rubber");
    cell(k,71,121,11,96,18);
    const L=[208,74,14],R=[208,164,14];
    k.path([[71,68,11],[71,47,11],[111,47,11]],2.4,"copper");
    const pos=v=>[111+13*v,47,23];
    rod([111,47,11],pos(0),2.4,"copper");
    rod(pos(0),[111,54.7,23],1.5,"copper");
    rod(pos(0),pos(9),7,"ceramic");k.coil(pos(0),pos(9),7.7,18,1.3,"copper");
    const s=axis(k,q,"直列抵抗の接点",pos,"z");
    cap(k,...s,10,18,"brass");wire(k,s,L,"red",10,10);
    // The ammeter is in series with the entire lamp cassette. Two
    // separate traces return through the meter and switch, with no shunt.
    k.path([R,[208,180,14],[308,180,14],[308,125,14],[330,125,14]],2.2,"copper");
    k.path([[396,125,14],[426,125,14],[426,208,14],[138,208,14],[138,194,14]],2.2,"copper");
    for(const [x,c]of [[330,"red"],[396,"rubber"]]){
      rod([x,113,14],[x,125,14],2.2,"chrome");
      lug(k,x,125,10,c);
    }
    knife(k,"照明を点ける",[82,194,14],[138,194,14],q.show);
    rod([71,172,11],[82,194,14],2.2,"copper");
    const lamp=(x,y)=>{
      cap(k,x,y,15,21,12,"steel");cap(k,x,y,23,17,7,"brass");
      const v=q.show?sample(q):0;
      if(v)k.ball([x,y,28],2+1.6*v,v<4.5?"hot":"sun");
      k.ball([x,y,36],16,"glass",16,23);
      k.path([[x-7,y+12,40],[x-5,y-5,42],[x+5,y-5,42],[x+7,y+12,40]],2,v>=4.5?"sun":"slate");
    };
    box([249,120,3],109,119,13,"slate");
    if(q.x===1){
      rod(L,[249,74,14],2.1,"copper");rod(R,[249,164,14],2.1,"copper");
      rod([249,74,14],[249,103,14],2.1,"copper");
      rod([249,135,14],[249,164,14],2.1,"copper");lamp(249,119);
    }else if(q.x===2){
      k.path([L,[232,74,14],[232,80,14]],2.5,"copper");
      k.path([[232,112,14],[232,119,14],[268,119,14],[268,126,14]],2.5,"copper");
      k.path([[268,158,14],[268,164,14],R],2.5,"copper");
      lamp(232,96);lamp(268,142);
    }else{
      for(const y of [74,164])rod([208,y,14],[281,y,14],2.1,"copper");
      for(const x of [224,281]){
        rod([x,74,14],[x,103,14],2.1,"copper");
        rod([x,135,14],[x,164,14],2.1,"copper");lamp(x,119);
      }
    }
    const rail=v=>[299+(v-1)*49,190,18];
    rod(rail(1),rail(3),3.4,"steel");
    for(let i=1;i<=3;i++)cap(k,...rail(i),6,8,"dark");
    const key=axis(k,q,"電球の配線台",rail);
    box(key,25,20,14,"hot");
    // Recessed mechanical slide, distinct from the current-carrying tracks.
    box([348,190,6],126,21,7,"dark");
    gauge(k,366,82,10,112,q.show?sample(q,1)*ease(q.t):null,0,2.5,pin(q,1));
    box([367,144,10],105,24,9,"rubber");
    if(q.show){
      const v=sample(q);box([322+5*v,144,16],10*v,12,3,"sun");
      if(pin(q)!=null)box([322+10*pin(q),144,19],3,18,2,"uv");
    }
    box([367,144,20],2,21,1,"chalk");
  });

  solid("measure-kirchhoff",(k,q)=>{
    // Only the total goes through the ammeter. The third cartridge is
    // sealed and no branch animation encodes its hidden resistance.
    const {box,rod}=k;
    k.view(16,14,[237,124,13],455);k.baseplate(237,221,433,131);
    fixture(k,237,126,-4,413,183,42);
    const branches=[210,293,388];
    rod([174,65,7],[388,65,7],3,"copper");
    rod([159,184,7],[388,184,7],3,"copper");
    for(const x of branches)for(const y of [65,184])cap(k,x,y,10,5,7,"brass");
    cartridge(k,[210,65,7],[210,184,7],"blue",10);
    const pad=(_,j)=>[293,80+18*j,18];
    for(const [i,r]of q.xs.entries()){
      const [,y]=pad(r,i);
      cartridge(k,[266,y,7],[321,y,7],i===q.i?"hot":"ceramic",5.5);
      for(const x of [265,320])cap(k,x,y,9,3.6,6,"steel");
    }
    const p=axis(k,q,"第2枝の差し込み",pad);
    box(p,60,11,6,"glass");cap(k,...p,7,9,"brass");
    wire(k,[293,65,7],[265,p[1],11],"red",0,10);
    wire(k,[320,p[1],11],[293,184,7],"blue",0,12);
    box([388,126,11],48,87,39,"violet");
    for(const y of [65,168])rod([388,y,7],[388,y+20,7],3,"copper");
    for(const x of [374,402])for(const y of [94,157])cap(k,x,y,31,2.5,2.4,"chrome");
    for(const y of [119,128,137])box([388,y,32],26,3,2,"dark");
    gauge(k,111,99,19,125,q.show?sample(q)*ease(q.t):null,0,6,pin(q),"red",12);
    // Current leaves the supply's left (+) post, traverses the meter
    // once, then splits into three branches. Keep the lead off the dial.
    k.path([[65,168,27],[49,168,27],[40,159,23],[40,137,23],[54,131,23]],2.3,"red");
    lug(k,65,168,21,"red",4);lug(k,54,131,18,"red",4);
    rod([174,65,7],[169,71,17],2.5,"copper");lug(k,169,71,17,"rubber",4);
    rod([159,184,7],[167,184,21],2.2,"copper");lug(k,167,184,17,"rubber",4);
    box([111,183,11],116,46,20,"dark");
    for(const d of [-1,1])sign(k,[111+42*d,183,22],-d,14,d>0?"ray":"laser");
    const m=[111,181,q.show?28:34];
    cap(k,...m,15,14,"steel");cap(k,111,181,m[2]+8,11,4,q.show?"mint":"red");
    k.mark("主電源を入れる",m,"read");
    if(q.show){
      const a=1,b=12/q.x;
      box([111,151,30],109,11,6,"rubber");
      box([65,151,34],18*a,8,2,"blue");box([74+9*b,151,34],18*b,8,2,"hot");
      box([56+18*sample(q),151,37],3,15,2,"glow");
      if(pin(q)!=null)box([56+18*pin(q),151,39],2,11,1,"uv");
    }
  });

  solid("measure-meter-loading",(k,q)=>{
    // Move the high-impedance multiplier switch, then bring the probe
    // into contact. The expanded lower scale shows the first ten percent.
    const {box,rod,mark}=k;
    k.view(-17,14,[243,122,10],457);k.baseplate(240,219,431,139);
    box([126,130,-16],158,170,55,"slate");cell(k,76,122,24,90,14);
    for(const y of [66,124])cartridge(k,[159,y,24],[159,y+58,24],"ceramic",9);
    k.path([[76,72,24],[76,66,24],[159,66,24]],2,"copper");
    k.path([[76,170,24],[76,182,24],[159,182,24]],2,"copper");
    for(const y of [124,182])lug(k,159,y,19,"brass");
    box([341,124,-1],185,188,77,"dark");
    gauge(k,339,83,42,154,q.show?100-sample(q)*ease(q.t):null,50,100,pin(q)==null?null:100-pin(q));
    wheel(k,q,"電圧計の内部抵抗",383,173,40,28,"x",-2.14,2.14,"ray");
    const contact=q.show?[159,124,34]:[215,94,34];
    wire(k,[268,142,45],contact,"red",30,21);
    wire(k,[269,192,45],[159,182,30],"rubber",14,16);
    rod(contact,[contact[0]+22,contact[1]-12,40],5.2,"red");
    mark("赤プローブを接続",contact,"read");
    box([311,173,41],61,69,9,"rubber");
    for(let i=0;i<=10;i++)box([295,202-5.8*i,48],i%5?9:17,1.1,2,i===5?"sun":"steel");
    if(q.show){
      const v=sample(q),p=pin(q);
      if(v<=10)box([320,202-5.8*v,50],26,3,3,"glow");
      else k.arrow([319,168,50],[319,143,50],2.2,"hot");
      if(p!=null&&p<=10)box([325,202-5.8*p,53],16,2,2,"uv");
    }
  });

  solid("measure-electrostatic-shield",(k,q)=>{
    // An opaque Faraday enclosure would change the field, so the
    // nonconducting screen only hides the shell from view. The radial
    // pickup moves along the positive external field, measured from zero.
    const {box,rod}=k;
    k.view(-15,17,[237,124,2],459);k.baseplate(239,219,434,137);
    for(const a of [52,298]){box([a,121,0],11,162,75,"steel");box([a,198,0],25,41,90,"dark");}
    for(const y of [63,116,169])for(const x of [60,261])k.arrow([x,y,-2],[x+29,y,-2],1.7,"ray");
    box([167,119,-17],174,162,36,"slate");box([167,119,4],166,154,6,"dark");
    for(const x of [94,240])for(const y of [55,183])cap(k,x,y,9,3,4,"steel");
    const at=r=>[154+12*r,119,34];
    rod([152,119,27],[287,119,27],3,"chrome");
    rule(k,[154,147,15],[274,147,15],10,5,9);
    rod([154,101,18],[154,137,18],2,"ceramic");
    const probe=axis(k,q,"半径方向の探針",at);
    box(probe,15,21,13,"brass");k.ball([probe[0],119,44],6,"hot");
    box([372,136,0],116,154,64,"slate");
    wire(k,[probe[0],119,40],[354,172,40],"rubber",45,8);
    gauge(k,372,108,34,109,q.show?sample(q)*ease(q.t):null,0,60,pin(q),"red",12);
    const arm=[394,q.show?180:162,52];
    cap(k,394,171,35,16,10,"dark");rod([394,171,37],arm,4,"chrome");
    k.ball(arm,8,q.show?"mint":"red");k.mark("電場計を解放",arm,"read");
    if(q.show){
      const v=sample(q);
      if(v>0)k.arrow([probe[0],92,48],[probe[0]+v,92,48],2.2,"glow");
      else k.hoop([probe[0],92,48],6,1.8,"glow");
      if(q.reference)k.hoop([at(q.reference.x)[0],119,42],11,1.8,"uv");
    }
  });

  solid("measure-rl-transient",(k,q)=>{
    // One timing carriage reads a current trace and a voltage trace on
    // the same strip. Their instantaneous product is the illuminated area.
    const {box,rod}=k;
    k.view(12,13,[239,121,3],458);k.baseplate(239,219,422,145);
    box([241,140,-20],405,158,64,"dark");
    for(const x of [88,205]){
      rod([x,64,-12],[x,41,-12],8,"ceramic");
      rod([x,41,-12],[x,41,15],3,"copper");
    }
    rod([88,41,15],[205,41,15],16,"slate");
    k.coil([88,41,15],[205,41,15],17,11,2.9,"copper");
    // The winding ends are on the lower rim. Route the two leads
    // around the oscilloscope instead of through the plotting area.
    const plus=lug(k,48,183,12,"red"),minus=lug(k,326,190,12,"rubber");
    k.path([[88,58,15],[58,58,15],[45,71,18],[45,173,18],plus],2.35,"red");
    rod([205,58,15],[205,41,15],2.2,"copper");
    cartridge(k,[205,41,15],[302,41,15],"violet",9);
    k.path([[302,41,15],[413,41,15],[431,59,19],[431,178,23],
      [419,190,23],[406,190,23]],2.5,"rubber");
    rod([348,190,23],minus,2.4,"rubber");
    box([177,115,16],251,91,9,"rubber");
    const at=u=>[60+.94*u,169,32];
    for(const n of q.xs)box([at(n)[0],165,21],1.8,12,3,"steel");
    rod(at(0),at(250),2.6,"chrome");
    const g=axis(k,q,"2波形の測定枠",at);
    box(g,11,15,14,"hot");rod(g,[g[0],73,33],1.4,"brass");
    box([370,117,16],97,95,8,"rubber");
    for(let n=0;n<=4;n++){
      rod([330+20*n,76,22],[330+20*n,156,22],.75,"slate");
      rod([330,76+20*n,22],[410,76+20*n,22],.75,"slate");
    }
    knife(k,"直流をつなぐ",[406,190,23],[348,190,23],q.show);
    if(q.show){
      const time=q.x*q.t,U=exp(-time/100),I=1-U;
      for(const [c,f]of [["ray",v=>v],["sun",v=>1-v]]){
        const point=u=>[60+.94*u,152-74*f(exp(-u/100)),25];
        k.path(steps(80,t=>point(time*t)),1.6,c);k.ball(point(time),4,c);
      }
      if(q.reference){
        const A=exp(-q.reference.x/100),w=80*A,h=80*(1-A);
        k.path([[330,156-h,27],[330+w,156-h,27],[330+w,156,27]],1.6,"uv");
      }
      box([330+40*U,156-40*I,24],80*U,80*I,3,"glow");
      // The watt scale uses the same voltage–current product.
      box([187,194,19],229,13,8,"rubber");
      const a=872*U*I;
      box([78+a/2,194,25],a,7,3,"glow");
      if(pin(q)!=null)box([78+87.2*pin(q),194,27],2.5,14,2,"uv");
    }
  });

  solid("measure-diode-rectifier",(k,q)=>{
    // The sawtooth is the specified ideal recharge / constant discharge
    // approximation. No sine-wave clipping or hidden diode drop is added.
    const {box,rod}=k;
    k.view(-17,13,[238,120,6],462);fixture(k,236,117,-8,417,194,51);
    for(const x of [85,392])box([x,219,-30],52,12,83,"rubber");
    const source=v=>[56,183-172*(v-4.8),15];
    rod([86,50,1],[86,194,1],14,"slate");
    k.coil([86,50,1],[86,194,1],15,17,2.3,"copper");
    // A vertical (+y on the panel) winding starts and ends at −x.
    // Each tap meets its own turn rather than ending inside the core.
    for(const u of q.xs){
      const y=source(u)[1],a=tau*17*(y-50)/144;
      rod(source(u),[86-15*cos(a),y,1+15*sin(a)],2.5,"brass");
    }
    const tap=axis(k,q,"ピーク端子",source);
    cap(k,...tap,9,10,"hot");wire(k,tap,[119,102,13],"red",0,26);
    // Both half cycles use the same two AC nodes. Both upper cathodes
    // meet +, both lower anodes meet −. The insulated AC return passes
    // in front of the DC rail without making contact.
    const plus=[152,68,13],minus=[152,135,13],left=[119,102,13],right=[185,102,13];
    k.path([[71,194,1],[81,205,7],[113,205,13],[176,205,30],[187,194,32],
      [187,147,32],[185,121,22],right],2.35,"blue");
    for(const a of [plus,minus])for(const b of [left,right]){
      // A diode has a single cathode stripe, not a resistor's two end bands.
      rod(a,b,1.8,"copper");rod(mix(a,b,.19),mix(a,b,.81),6,"rubber");
      const u=a===plus?.25:.63;
      rod(mix(a,b,u),mix(a,b,u+.12),6.5,"chalk");
    }
    for(const p of [plus,minus,left,right])cap(k,...p,3.9,7,"brass");
    k.path([plus,[152,38,13],[199,38,13]],2,"copper");
    k.path([minus,[164,143,13],[179,143,13],[179,193,13],[207,193,21]],2,"copper");
    for(const [y,d] of [[58,1],[144,-1]])sign(k,[152,y,24],d,10,d===1?"laser":"ray");
    box([310,85,9],236,106,17,"dark");box([310,85,19],222,96,5,"rubber");
    const coord=v=>[211+34*q.zs.indexOf(v),162,15];
    for(const v of q.zs){
      const [x,y,z]=coord(v),h=17+35*sqrt(v/1000);
      // Bottoms share one socket rail. Cylinder volume is illustrative.
      rod([x,188,z],[x,188-h,z],11,v===q.z?"blue":"slate");
      rod([x,187-h,z],[x,184-h,z],10,"steel");
    }
    rod([207,193,21],[390,193,21],3,"chrome");
    const lead=axis(k,q,"平滑用のコンデンサー",v=>[coord(v)[0],193,24],"z");
    box(lead,19,12,12,"hot");rod(lead,[lead[0],182,18],2,"brass");
    flash(k,152,170,8,15,q.show,"ray");k.mark("整流波を入力",[152,170,26],"read");
    for(let j=0;j<=4;j++)rod([206+52*j,43,23],[206+52*j,126,23],1,"slate");
    const h=v=>123-(v-3.8)*44;
    rod([206,h(4.8),23],[414,h(4.8),23],1.4,"steel");
    if(q.show){
      const wave=(v,u,t,z,c)=>{
        const p=[[206,h(v),z]];
        for(let j=0;j<4&&j<4*t;j++){
          const f=min(1,4*t-j);p.push([206+52*(j+f),h(v+(u-v)*f),z]);
          if(f>=1)p.push([206+52*(j+1),h(v),z]);
        }
        k.path(p,1.5,c);
      };
      if(q.reference)wave(q.reference.x,pin(q),1,24,"uv");
      wave(q.x,sample(q),q.t,27,"glow");
      rod([419,h(q.x),26],[419,h(sample(q)),26],2.2,"sun");
    }
  });

  solid("measure-semiconductor-led",(k,q)=>{
    // A sliding socket selects one LED at a time. The separate flux
    // control changes the number of photons, not their individual energies.
    const {box,rod,ball}=k;
    k.view(-18,17,[239,122,4],454);k.baseplate(237,216,419,155);
    box([158,189,0],235,54,108,"slate");
    const led=["laser","glow","ray"],cx=i=>76+81*i;
    for(let j=0;j<3;j++){
      const x=cx(j),on=q.show&&j===q.i;
      for(const d of [-1,1])rod([x+7*d,166,0],[x+7*d,124,0],2.2,"chrome");
      rod([x,134,0],[x,129,0],19,"steel");
      rod([x,130,0],[x,107,0],16,"glass");ball([x,107,0],16,"glass");
      ball([x,120,0],on?10:6,on?led[j]:["red","mint","blue"][j]);
    }
    rod([56,188,57],[258,188,57],4,"chrome");
    const shoe=axis(k,q,"発光素子を選ぶ",(_,j)=>[cx(j),188,60]);
    box(shoe,40,21,11,"brass");
    for(const d of [-1,1])box([shoe[0]+d*9,179,65],5,19,8,"steel");
    box([356,132,-8],135,167,70,"dark");
    // Separate keyed supply and return between the driver and lamp bank.
    for(const [y,c]of [[171,"red"],[196,"rubber"]]){
      const a=lug(k,265,y,54,c,4),b=lug(k,296,y,28,c,4);
      wire(k,a,b,c,8,6,2.6);
    }
    wheel(k,q,"駆動電流",382,171,28,29,"z");
    flash(k,311,183,29,13,q.show,led[q.i]);k.mark("光源を点灯",[311,183,41],"read");
    box([355,94,27],115,74,7,"rubber");
    for(const d of [-1,1])box([356,94+d*9*q.x,34],96,6,3,d<0?"steel":"blue");
    if(q.show){
      const color=led[q.i];
      ball([355,94+(2*q.t-1)*9*q.x,39],5,"sun");
      k.arrow([383,94-9*q.x,38],[383,94+9*q.x,38],1.6,color);
      // Equally spaced emission rows stand for a fixed time window.
      for(let i=0;i<q.z;i++){
        const x=cx(q.i)+7*(i-(q.z-1)/2);
        k.path(steps(36,t=>[x+2*sin(tau*(q.x*t-q.t)),86-54*t,0]),1.5,color);
      }
      const y=sample(q);
      box([356,137,32],112,10,4,"rubber");
      box([300+2*y,137,36],4*y,6,2,color);
      if(pin(q)!=null)box([300+4*pin(q),137,39],2,13,2,"uv");
    }
  });

  solid("measure-oscilloscope",(k,q)=>{
    // Preserve the true sine outside the window. Each visible segment
    // starts or ends at the graticule edge instead of drawing a flat top.
    const {rod,box}=k;
    k.view(-13,12,[238,118,2],462);box([237,120,0],421,192,103,"slate");
    for(const x of [64,411])for(const z of [-32,35])box([x,222,z],38,12,31,"rubber");
    box([237,120,53],409,180,5,"ceramic");
    box([181,119,57],265,154,8,"dark");box([181,119,62],249,138,4,"rubber");
    for(let j=0;j<=10;j++)rod([61+24*j,55,65],[61+24*j,183,65],j===5?1.2:.68,j===5?"steel":"slate");
    for(let j=0;j<=8;j++)rod([61,55+16*j,65],[301,55+16*j,65],j===4?1.1:.72,j===4?"steel":"slate");
    for(let j=0;j<11;j++)box([81+24*j,24,-2],9,1.6,51,"rubber");
    wheel(k,q,"時間軸",354,78,56,28,"x",-2.3,2.3,"blue");
    wheel(k,q,"電圧感度",396,158,56,29,"z",-2.3,2.3,"hot");
    lug(k,417,74,55,"rubber",9);
    wire(k,[417,74,64],[441,31,15],"blue",-22,21);
    flash(k,335,172,58,12,q.show,"glow");k.mark("掃引開始",[335,172,68],"read");
    if(q.show){
      const trace=([periods,height],t,z,c)=>{
        let strip=[];
        const at=u=>[61+240*u,119-8*height*sin(tau*periods*u),z];
        let prev=at(0);strip.push(prev);
        for(let i=1;i<=200;i++){
          const now=at(i*t/200),inside=p=>abs(p[1]-119)<=64;
          if(inside(prev)!==inside(now)){
            const edge=(inside(prev)?now:prev)[1]>119?183:55;
            strip.push(mix(prev,now,(edge-prev[1])/(now[1]-prev[1])));
            if(inside(prev)){k.path(strip,1.6,c);strip=[];}
          }
          if(inside(now))strip.push(now);
          prev=now;
        }
        k.path(strip,1.6,c);
      };
      if(q.reference)trace(q.reference.ys,1,67,"uv");
      trace(q.ys,q.t,69,"glow");
      if(sample(q,1)>8)for(const d of [-1,1])k.arrow([286,119+d*41,72],[286,119+d*59,72],1.6,"laser");
    }
    box([181,119,75],248,138,2,"glass");
  });

  solid("measure-electrostatic-induction",(k,q)=>{
    // One indexed fork selects both the rod charge and its approach stop.
    // The gap is measured from the tip to the conducting sphere's surface.
    const {rod,box,ball}=k;
    k.view(-14,11,[236,123,4],465);k.baseplate(238,220,429,151);
    const Q=[3,6,2,5][q.i],gap=[3,18,6,4][q.i],tip=319-gap*9;
    box([150,183,0],207,74,64,"dark");
    wheel(k,q,"帯電棒セット",99,179,34,24);
    rod([45,111,0],[302,111,0],4,"steel");
    for(const x of [52,242])rod([x,111,0],[x,146,0],4,"chrome");
    const hand=[tip-68,111,0];
    rod(hand,[tip-68,64,0],5,"ceramic");box(hand,23,17,24,"brass");
    rod([tip-80,64,0],[tip,64,0],13,"red");
    for(let i=0;i<Q;i++)sign(k,[tip-8-12*i,64,13],1,8);
    rule(k,[157,93,15],[319,93,15],18,3,9);
    box([tip,84,16],2,20,2,"sun");
    box([342,204,4],148,30,89,"slate");
    box([342,143,3],145,98,85,"glass");
    rod([342,65,3],[342,119,3],5,"brass");ball([342,64,3],23,"brass");
    box([342,95,3],74,5,70,"slate");
    const leaf=(d,a,z)=>[342+d*58*sin(a),115+58*cos(a),z];
    for(const d of [-1,1]){
      const a=q.show ? .26*sample(q)*ease(q.t):0,h=leaf(d,a,7);
      if(pin(q)!=null)rod([342,115,-4],leaf(d,.26*pin(q),-4),1.3,"uv");
      k.beam([342,115,7],h,5,16,"brass");
      if(q.show){ball(h,7,"red");sign(k,[h[0],h[1],14],1,8);}
    }
    if(q.show)sign(k,[333,64,25],-1,15,"blue");
    const h=[190,q.show?189:162,51];
    cap(k,190,174,32,16,12,"steel");rod([190,174,36],h,4,"brass");
    ball(h,8,"hot");k.mark("金箔を解放",h,"read");
  });

  solid("measure-electric-heating",(k,q)=>{
    // Each run starts with an identical calorimeter. A second sleeve
    // stores a pinned heat pulse on the same scale; it is not a second heater.
    const {box,rod,mark}=k;
    k.view(19,19,[237,123,5],462);k.baseplate(235,217,434,157);
    box([111,132,0],134,166,82,"slate");
    const select=v=>[70,188-12*v,47];
    for(const v of q.xs)rod([62,188-12*v,44],[107,188-12*v,44],2,"steel");
    const grip=axis(k,q,"電圧レバー",select);
    rod([70,46,45],[70,162,45],2,"chrome");
    box(grip,27,9,10,"hot");wire(k,grip,[145,78,48],"red",-8,6);
    for(const d of [-1,1]){
      const y=104+26*d,x=278+49*d;
      lug(k,145,y,42,d<0?"red":"rubber");
      wire(k,[145,y,50],[x,66,5],d<0?"red":"rubber",-41,3);
      rod([x,66,5],[x,160,5],2.6,"chrome");
    }
    box([278,191,0],134,49,105,"dark");box([278,123,0],125,112,93,"glass");
    box([278,137,0],115,76,82,"water");
    box([278,72,0],139,11,103,"steel");
    k.coil([229,149,5],[327,149,5],11,9,2.1,q.show?q.x>8?"laser":"sun":"copper");
    box([396,134,0],66,163,56,"slate");
    const scale=5;
    for(const x of [382,410]){
      box([x,132,30],18,131,11,"rubber");
      rod([x,192,44],[x,72,44],7,"glass");
    }
    rule(k,[398,193,40],[398,73,40],12,3,6);
    if(q.show){
      const value=sample(q)*q.t;
      for(const [x,u,c]of [[382,value,"laser"],[410,pin(q),"uv"]])if(u>0)rod([x,193,40],[x,193-scale*u,40],5,c);
      for(let i=0;i<4;i++){
        const pos=[243+23*i,142-(i+1)*value*.36,25];
        k.ball(pos,1.8,"haze");
      }
    }
    cap(k,115,176,43,23,9,"dark");cap(k,115,176,49,19,8,q.show?"blue":"red");
    rod([115,176,54],polar(115,176,15,1.5*PI*q.t-2.35,54),2,"chalk");
    mark("2秒間通電",[115,176,56],"read");
  });

  solid("measure-household-circuit",(k,q)=>{
    // The signed option codes identify a circuit, not negative power.
    // Each appliance plug can go into either bank at either power tap.
    const {box,rod}=k;
    k.view(9,15,[238,117,10],461);fixture(k,236,119,-14,420,191,49);
    for(const x of [77,398])box([x,220,-32],54,14,80,"rubber");
    for(let i=0;i<2;i++){
      const x=133+190*i,load=6+2*i;
      box([x,101,-8],177,114,9,"slate");
      box([x,61,0],163,24,7,"rubber");
      const left=x-75,step=150/18;
      for(const n of [10,11])box([left+step*n,61,10],1.8,23,2,"chalk");
      if(q.show){
        let p=left;
        for(const [w,c]of [[load,"steel"],[q.x*(i?-1:1)/100,"sun"],[q.z*(i?-1:1)/100,"laser"]])if(w>0){
          const dx=w*step;box([p+dx/2,61,6],dx,14,3,c);p+=dx;
        }
        box([left+step*sample(q,i)*ease(q.t),71,13],4,6,3,"glow");
        if(q.reference)box([left+step*pin(q,i),61,12],2.5,25,2,"uv");
      }
    }
    for(const [key,y,c,name] of [["x",96,"hot","照明プラグ"],["z",135,"red","保温器プラグ"]]){
      const stop=(_,j)=>[93+190*floor(j/2)+80*(j%2),y,31];
      for(let j=0;j<4;j++){
        const [x]=stop(0,j);
        lug(k,x,y,0,"ceramic",11);
        for(let u=0;u<=j%2;u++)box([x+16,y-3+6*u,6],7,2.7,3,c);
      }
      const p=axis(k,q,name,stop,key);
      const x=p[0];
      cap(k,x,y,15,12,21,c);cap(k,x,y,27,8,8,"rubber");
      // Strain reliefs lead into separate cable channels, leaving the
      // other row of sockets and the double-pole switch unobstructed.
      const lamp=key==="x",dir=lamp?-1:1,edge=lamp?49:418;
      k.path([p,[x,y,41],[x+dir*6,y+7,46],[x+dir*17,y+15,46],
        [edge-dir*9,y+15,46],[edge,y+21,42],[edge,172,32],
        [edge-dir*6,182,21],[lamp?65:400,187,12]],2.7,c);
    }
    box([111,187,7],101,38,21,"slate");
    for(let i=0;i<3;i++)flash(k,79+32*i,187,23,9,q.show);
    box([358,187,10],96,34,20,"steel");
    k.coil([327,187,24],[389,187,24],8,7,2.3,q.show?"laser":"copper");
    const g=[233,q.show?197:175,21];
    box([233,186,3],40,40,17,"dark");
    rod([233,186,9],g,7,"chrome");box(g,36,12,12,"hot");
    k.mark("2回路に給電",g,"read");
  });

  solid("measure-rlc-resonance",(k,q)=>{
    // A moving contact tunes the generator, not the resonator. The two
    // opposing reactances are drawn on one scale below the receive trace.
    const {box,rod}=k;
    k.view(-17,15,[240,118,0],457);k.baseplate(239,220,432,150);
    box([239,141,-17],411,154,83,"slate");
    cartridge(k,[52,46,9],[148,46,9],"ceramic",9);
    for(const x of [52,404])rod([x,46,9],[x,75,9],3,"copper");
    rod([148,46,9],[160,46,9],3,"copper");
    rod([160,46,9],[256,46,9],12,"slate");k.coil([160,46,9],[256,46,9],13.5,8,2.6,"copper");
    for(const x of [160,256])rod([x,46,9],[x,59.5,9],2.6,"copper");
    for(const d of [-1,1]){
      const x=321+d*11;
      box([x,46,9],6,33,51,"brass");
      rod([x,46,9],[d<0?256:404,46,9],2.6,"copper");
    }
    box([241,117,27],360,81,8,"rubber");
    for(let j=-2;j<=2;j++)rod([68,117+17*j,33],[414,117+17*j,33],.8,"slate");
    for(let i=0;i<=8;i++)rod([68+43*i,82,33],[68+43*i,152,33],.7,"slate");
    box([210,193,30],286,31,11,"dark");
    // The central tuning band is mechanically expanded near resonance.
    const u=f=>f<1400?(f-800)/10:f<1700?60+.5*(f-1400):210+.104*(f-1700);
    const at=f=>[79+u(f),190,39];
    rod(at(800),at(2200),2,"steel");
    for(const v of q.xs)box([at(v)[0],184,38],1.7,10,2,"ceramic");
    const p=axis(k,q,"信号源の周波数",at);
    box(p,8,18,9,"hot");
    const arm=[393,q.show?198:178,46];
    cap(k,393,188,28,15,8,"dark");rod([393,188,34],arm,4,"chrome");k.ball(arm,7,"red");k.mark("試験波を送る",arm,"read");
    if(q.show){
      const w=tau*q.x,L=w*.01,C=1e6/w;
      const path=(f,i,t,z)=>steps(120,u=>[68+346*u,117-.34*i*sin(tau*(f*u/600-t)),z]);
      if(q.reference)k.path(path(q.reference.x,pin(q),1,35),1.35,"uv");
      k.path(path(q.x,sample(q),q.t,39),1.9,"glow");
      rod([241,164,33],[241+.82*L,164,33],2.7,"sun");
      rod([241,164,33],[241-.82*C,164,33],2.7,"ray");
      box([241,164,36],2,12,2,"chalk");
      const x=241+.82*(L-C);
      box([x,164,37],4,14,2,"glow");
    }
  });

  solid("measure-voltage-divider",(k,q)=>{
    // The sensor only loads the lower leg when its two contacts meet.
    const {box,rod}=k;
    k.view(16,13,[236,119,1],461);k.baseplate(239,220,422,158);
    fixture(k,235,124,0,410,185,42);
    cell(k,69,126,16,100,18);
    const at=v=>[109,178-7*v,14],a=at(q.x);
    rod([69,71,16],[109,71,16],2.5,"copper");
    rod(at(2),at(15),3.5,"slate");
    for(const v of q.xs)rod([99,at(v)[1],14],[119,at(v)[1],14],2,"brass");
    axis(k,q,"入力電圧の端子",at);box(a,11,11,13,"hot");
    wire(k,a,[164,63,15],"red",9,15);
    for(const y of [63,124])cartridge(k,[164,y,15],[164,y+61,15],"ceramic",8);
    rod([69,179,16],[69,185,16],2,"blue");
    // Both voltage leads terminate at the meter, in parallel with the
    // lower resistance and the two contacts of the removable sensor.
    k.path([[69,185,16],[420,185,16],[428,177,16],[428,126,16],[393,126,16]],2.5,"blue");
    rod([164,124,16],[293,124,16],2.5,"copper");
    for(const [x,y,c]of [[293,124,"red"],[393,126,"blue"]]){
      rod([x,y,16],[x,116,12],2.2,"chrome");lug(k,x,y,12,c);
    }
    cap(k,164,124,16,6,10,"brass");
    for(const y of [124,185])lug(k,237,y,15);
    const z=q.show?38:61;
    box([237,154,z],33,74,17,"violet");
    for(const y of [124,185])cap(k,237,y,z-9,4,16,"chrome");
    box([237,154,z+12],42,18,9,"slate");k.mark("センサーを挿す",[237,154,z+18],"read");
    gauge(k,342,78,8,145,sample(q),0,7.5,pin(q),"red",15);
    // Both markers share the 0–7.5 V range, so the unloaded midpoint is
    // distinguishable from both the live and the previously measured output.
    box([353,153,13],134,33,9,"rubber");rule(k,[293,154,19],[413,154,19],15);
    if(q.show){
      const v=sample(q),u=293+16*v,w=293+8*q.x;
      box([w,154,21],3,22,4,"sun");box([u,158,22],4,16,4,"glow");
      rod([u,164,22],[u+(w-u)*q.t,164,22],1.9,"red");
      if(pin(q)!=null)box([293+16*pin(q),146,21],3,9,3,"uv");
    }
  });

  solid("measure-rc-timer",(k,q)=>{
    const {box,rod}=k;
    k.view(-14,13,[244,116,1],455);k.baseplate(242,220,435,151);
    fixture(k,100,123,0,132,186,62);
    // A geared dial spreads the narrow 2.0–2.3 s band over four detents.
    wheel(k,q,"ドアの観測時刻",102,161,4,34,"x",-2.47,2.47);
    const x=q.show?112:136;
    rod([x,64,12],[x+13,64,12],2.7,"chrome");
    wire(k,[101,97,7],[x-7,64,14],"red",4,5);
    box([x,64,14],18,21,17,"red");box([147,64,5],19,26,5,"rubber");
    k.mark("充電プラグを抜く",[x,64,23],"read");
    box([67,88,8],18,114,7,"rubber");
    rule(k,[80,140,14],[80,41,14],9,3,9);
    const y=v=>140-11*v;
    if(q.show){
      const v=9*exp(-q.x*q.t/2);
      box([67,140-v*5.5,13],12,v*11,5,"glow");
      if(pin(q)!=null)box([67,y(pin(q)),16],25,3,2,"uv");
    }
    box([67,y(3),17],35,2.5,2,"sun");
    for(const a of [202,424])box([a,126,-3],17,182,37,"steel");
    box([313,40,-2],244,30,45,"slate");box([313,213,-2],241,8,42,"steel");
    rod([207,57,-1],[418,57,-1],3,"chrome");
    const v=q.show?9*exp(-q.x*q.t/2):9,d=50*min(v/3,1);
    for(const s of [-1,1]){
      const a=313+s*(d+28),h=313+s*(d+3);
      box([a,132,0],56,151,6,"glass");
      for(const dy of [62,204])box([a,dy,1],56,9,12,"slate");
      for(const side of [-1,1])box([a+side*26,133,1],5,151,10,"steel");
      box([a,151,4],52,5,2,"blue");rod([h,115,10],[h,141,10],3,"brass");
      if(pin(q)!=null)box([313+s*50*min(pin(q)/3,1),204,17],3,13,4,"uv");
    }
    // The exact comparator switches even when motion is below one pixel.
    flash(k,313,40,21,10,q.show,v<3?"red":"glow");
    if(q.show&&v<3)for(const s of [-1,1])k.arrow([313+72*s,40,25],[313+28*s,40,25],2.4,"hot");
  });

  solid("measure-electrolysis",(k,q)=>{
    const {box,rod}=k;
    k.view(18,14,[242,119,-2],462);k.baseplate(244,220,430,159);
    fixture(k,104,121,0,139,185,58);
    gauge(k,105,74,7,126,sample(q),0,300,pin(q),"red",15);
    // Six clock cards. The length codes the current and the row sets the
    // duration, so different crews can send the same total charge.
    const card=(_,i)=>[61+42*(i<3?i:5-i),i<3?138:182,23];
    const amps=[1,2,3,.8,1,1.5];
    q.xs.forEach((v,i)=>{
      const [x,y]=card(v,i);
      box([x,y,6],34,37,9,"rubber");
      box([x,y+11-4.4*amps[i],12],8,8.8*amps[i],6,"ceramic");
      for(let n=0;n<1+(i>=3);n++)box([x-12+n*4,y+1,14],2.5,18,2,"hot");
    });
    const p=axis(k,q,"めっきの勤務票",card);box(p,36,34,7,"glass");
    box([p[0],p[1]+13,29],34,5,8,"brass");
    box([316,212,0],227,10,118,"slate");
    for(const z of [-55,55])box([316,147,z],223,119,3,"glass");
    for(const x of [206,426])box([x,147,0],4,119,107,"glass");
    box([316,158,0],214,97,107,"haze");
    box([316,110,0],214,2,107,"water");
    const arm=q.show?69:37;
    box([317,arm,-1],183,13,37,"slate");
    box([317,arm-9,-1],51,12,25,"red");k.mark("電極を下ろす",[317,arm-12,10],"read");
    const d=q.show?sample(q)*q.t*.09:0;
    for(const [x,c,s] of [[252,"red",1],[384,"blue",-1]]){
      wire(k,[157,s>0?58:93,-10],[x,arm,5],c,s>0?-25:-34,-16);
      sign(k,[x,arm,19],s,11);
      rod([x,arm,1],[x,arm+31,1],3,"chrome");
    }
    box([244,arm+68,0],16,115,64,"copper");
    box([386,arm+68,0],13,115,64,"steel");
    if(q.show){
      box([269-d/2,152,0],34-d,85,64,"copper");
      if(d>0)box([379.5-d/2,152,0],d,85,64,"copper");
      for(let i=0;i<3;i++){
        const x=289-d+84*((q.t*amps[q.i]+i/3)%1),y=127+24*i;
        k.ball([x,y,31],8,"ray");sign(k,[x,y,39],1,9,"dark");
      }
      if(pin(q)!=null)box([379.5-.09*pin(q),152,35],2.5,83,3,"uv");
    }else box([269,120,0],34,85,64,"copper");
  });

  solid("measure-bode-low-pass",(k,q)=>{
    const {box,rod}=k;
    k.view(16,13,[240,119,0],460);k.baseplate(242,220,428,152);
    fixture(k,239,123,0,414,186,61);
    // A ganged variable capacitor moves all three cutoffs. Overlap varies
    // as 1/fc for fixed R. The buffered outputs are tapped after 1, 2 or 3.
    const pos=f=>63+96*300/f;
    box([114,80,6],131,69,7,"rubber");
    for(let j=0;j<3;j++){
      const y=59+21*j;
      box([111,y,11],96,7,4,"copper");
      box([(63+pos(q.x))/2,y+6,15],pos(q.x)-63,4,5,"steel");
    }
    const knob=axis(k,q,"三連バリコンの極板",f=>[pos(f),79,21]);
    box(knob,8,72,11,"brass");
    for(const v of q.xs)box([pos(v),122,9],2,7,3,"ceramic");
    const tap=n=>[41+40*n,187,20];
    for(let j=1;j<=3;j++){
      const x=tap(j)[0];
      box([x,157,8],34,31,12,j<=q.z?"blue":"slate");
      k.path([[x-12,151,15],[x,151,15],[x+12,163,15]],1.75,"chalk");
      rod([x,172,7],[x,187,7],1.6,"copper");lug(k,x,187,8);
    }
    const p=axis(k,q,"出力段のプローブ",tap,"z");
    cap(k,...p,7.5,13,"hot");wire(k,p,lug(k,216,185,6,"hot",4),"hot",15,18);
    box([313,109,9],228,127,10,"rubber");
    for(const [c,y,f,range,limit,j]of [["glow",72,200,5,-1,0],["sun",133,4000,70,-30,1]]){
      rod([208,y,16],[418,y,16],.9,"slate");
      const at=db=>418+210*db/range;
      rule(k,[208,y+29,16],[418,y+29,16],j?14:10,2,6);
      box([at(limit),y+29,18],2,12,3,"red");
      if(!q.show)continue;
      const v=sample(q,j);
      const wave=(u,n,fc)=>19*10**(u/20)*sin(tau*((j?12:1.5)*n-q.t)-q.z*atan(f/fc));
      k.path(steps(j?126:48,n=>[208+n*210,y-wave(v,n,q.x),18]),1.65,c);
      box([at(v),y+29,20],4,12,3,c);
      if(pin(q,j)!=null)box([at(pin(q,j)),y+22,20],3,7,3,"uv");
    }
    rod([219,191,9],[352,191,9],2,"steel");
    // The two traces use 7.5 ms and 3 ms windows, like the projection.
    // Each input must share its output's cycle count and phase origin.
    for(let j=0;j<2;j++)k.path(steps(j?126:48,n=>[225+127*n,
      190-8*sin(tau*((j?12:1.5)*n-q.t)),13+j]),1.5,j?"sun":"glow");
    cap(k,397,191,8,16,10,"rubber");cap(k,397,191,q.show?14:21,12,12,q.show?"glow":"red");
    k.mark("二つの周波数を入力",[397,191,26],"read");
  });
})(window.ProbeLab);
