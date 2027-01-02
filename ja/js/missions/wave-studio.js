(function(kit){
  "use strict";
  const {lab}=kit.studio;
  const {L,A,C,R,P,W,S,wave,mint,gold,blue,red,violet,ink,dim,steel,bg}=kit.art.tools;
  const tau=2*Math.PI,rad=a=>a*Math.PI/180,deg=a=>a*180/Math.PI;
  const clip=(v,l,h)=>Math.max(l,Math.min(h,v)), tick=(v,l,h)=>clip(Math.round(v),l,h), n=(v,d=2)=>String(+v.toFixed(d));
  const put=(s,i,x)=>s.map((v,j)=>i===j?x:v);
  const line=(m,f,c=mint,w=2)=>P(Array.from({length:m+1},(_,j)=>f(j/m)),c,w);
  function gauge(x,y,w,v,c=mint){
    R(x,y,w,9,steel);
    R(x,y,w*clip(v,0,1),9,c);
  }
  function tank(x,y,w,h,q,c=blue){
    R(x,y+h-q,w,q,steel,"none",1);
    L(x,y+h-q,x+w,y+h-q,c);
    P([[x,y],[x,y+h],[x+w,y+h],[x+w,y]],dim,3);
  }
  function dial(x,y,r,f,color=gold){
    C(x,y,r,steel,dim);C(x,y,r-4,bg);
    for(let k=0;k<12;k++)C(x+(r-9)*Math.cos(tau*k/12),y+(r-9)*Math.sin(tau*k/12),1.4,dim);
    A(x,y,x+(r-11)*Math.sin(tau*f),y-(r-11)*Math.cos(tau*f),color);C(x,y,3,ink);
  }
  function rail(x,y,w,q,steps){
    L(x,y,x+w,y,dim,2);
    for(let j=0;j<=steps;j++)L(x+w*j/steps,y-4,x+w*j/steps,y+4,dim,1);
    L(x,y,x+w*q,y,mint,3);
  }

  function bolt(x,y,r=3,c=dim){
    C(x,y,r,c);L(x-r*.55,y+r*.45,x+r*.55,y-r*.45,bg,1.3);
  }
  function collar(x,y,c=gold,r=7){
    C(x,y,r,steel,c,1.8);C(x,y,r*.48,c);
  }
  function ticks(x1,y1,x2,y2,num,length,major=5,c=dim){
    const dx=x2-x1,dy=y2-y1,d=Math.hypot(dx,dy)||1;
    for(let j=0;j<=num;j++){
      const x=x1+dx*j/num,y=y1+dy*j/num,h=length*(j%major?.5:1);
      L(x,y,x-dy*h/d,y+dx*h/d,c,1.1);
    }
  }
  function rim(x,y,r,a,b,num,c=dim,large=5){
    for(let j=0;j<=num;j++){
      const f=a+(b-a)*j/num,h=r-(j%large?4:8);
      L(x+r*Math.cos(f),y+r*Math.sin(f),x+h*Math.cos(f),y+h*Math.sin(f),c,1.3);
    }
  }
  function lamp(x,y,c){
    R(x-9,y+6,18,7,steel,dim,2);C(x,y,8,c,dim,1.4);
    L(x-3,y-4,x+2,y-5,ink,1.3);
  }
  function groove(x,y,w,h){
    R(x,y,w,h,bg,steel,5);
    for(const i of [-1,1])bolt(x+w/2+(w/2-7)*i,y+7,2.2);
  }

// 73–83 · oscillation and calibration
lab("spring","磁気ラッチの解放","おもりを替え、右の留め金を動かそう。1 J 以内で、中央の速さを前と同じ 1 m/s にする。左の光ゲートを運動エネルギーと弾性エネルギーが等しくなる位置に置き、指を離して走らせよう。","中央では初めのエネルギーがすべて運動エネルギーに変わる。さらに左へ進むとばねは縮む。弾性エネルギーは変形の大きさの2乗に比例するため、縮みが半分ならエネルギーは4分の1だ。",
 [4,4,0],[["weight"],["latch",295,91],["testgate",184,154]],([m,x,f,g=0,mode=0],u)=>{
  const live=u.final&&mode>=0,scale=live?6.5:8,amp=j=>Math.sqrt(50*j),notch=(a,sign)=>Array.from({length:8},(_,j)=>amp(j+1)).reduce((v,w)=>Math.abs(230+scale*sign*w-a)<Math.abs(230+scale*sign*v-a)?w:v);
  if(u.final&&!live)u.archive?.("台車の質量を選び 100 N/m のばねを伸ばして放す。蓄えるエネルギーを 1 J 以下にし、中央を 1 m/s で通過させよう。","出発点の弾性エネルギーが中央で運動エネルギーに変わる。同じ速さでも質量が大きいほど必要なエネルギーは多い。");
  const exchange=m===4?1:m===1?2:4;
  const old=(v,a,h)=>u.final?[v,a,h,0,-1]:[v,a,h];
  const cross=g>0&&g<=x+1e-6;
  const d=230+scale*x,e=x*x/200,v=x/10/Math.sqrt(m);
  const car=f?live?230-scale*Math.min(g,x):230+8*x*Math.cos(tau*u.t):d;
  R(16,129,438,12,steel,dim,2);if(!live)ticks(230,140,390,140,20,9);L(17,132,453,132,dim,2);L(24,67,24,130,ink,5);L(230,27,230,149,dim,1,true);
  S(27,91,car-35,91,11,10,blue);R(car-35,72,70,38,steel,mint);
  for(let j=0;j<m;j++)R(car-22,66-5*j,44,5,j%2?dim:gold,bg,1);
  R(221,59,18,9,steel,dim,2);L(230,69,230,125,red,1.5,true);
  R(d-7,123,14,8,steel,gold,1);L(d,124,d,f?118:109,gold,3);
  if(f)L(d,74,d,117,dim,1,true);
  for(const end of [28,442])bolt(end,136);
  for(const q of [-22,22])R(68+q-8,live?178:153,16,11,steel,gold,2);
  for(const q of [-20,20]){C(car+q,121,9,bg,dim);bolt(car+q,121,4)}
  W(83,38,"100 N/m");W(live?385:Math.max(275,d),30,m+" kg",gold);W(230,157,"0",dim,14);
  gauge(56,203,258,e/2,e>1+1e-8?red:mint);L(185,191,185,224,gold);
  W(387,207,n(e,3)+" J");if(f)A(228,61,228-71*v,61,gold);
  if(live){
    if(!mode){
      u.legacy("mass","台車を交換",()=>old(exchange,x,0),"tap");
      u.legacy("pull","台車を引く",a=>old(m,tick((a-230)/8,1,20),0));
      u.legacy("letgo","解放して測定",()=>old(m,x,1),"btn");
    }
    // Each notch stores 0.25 J more than the previous one. The two
    // rails share that calibration on opposite sides of equilibrium.
    for(let j=1;j<=8;j++){
      const a=scale*amp(j);
      for(let s of [-1,1])C(230+s*a,137,j%2?2.5:3.5,j===4?gold:ink);
    }
    const gate=230-scale*(g||amp(4)),U=g*g/200,K=e-U;
    R(gate-7,139,14,24,steel,violet);C(gate,154,6,violet);
    L(gate,138,gate,49,violet,1.6,true);
    L(gate-7,48,gate+7,48,violet,4);
    W(317,169,n(x)+" cm",gold,15);
    if(f&&cross){
      R(56,216,258,8,bg,dim);
      R(56,216,129*U,8,violet);
      if(K>0)R(56+129*U,216,129*K,8,blue);
      L(56+64.5*e,211,56+64.5*e,229,ink,2);
    }
    const keep=()=>mode?[m,x,f,g,mode]:[m,x,f];
    u.tap("weight","台車のおもりを替える",68,183,()=>[exchange,x,0,g,1]);
    u.drag("latch","磁石の留め金で蓄えるエネルギーを調整",d,91,(a,b)=>a>=256&&a<=377&&b>=40&&b<=164?[m,notch(a,1),0,g,1]:keep(),n(x)+" cm · "+n(e)+" J");
    u.drag("testgate","左の光ゲートを動かして試走",gate,154,(a,b)=>a>=86&&a<=197&&b>=92&&b<=197?[m,x,1,notch(a,-1),1]:keep(),g?"−"+n(g)+" cm":null);
    const meter=f?(cross?"U "+n(U)+" J · K "+n(K)+" J":"左のゲートに届かず"):"U / K ?";
    return [!!f&&cross&&e<=1+1e-8&&Math.abs(v-1)<.001&&Math.abs(U-K)<1e-8,
      m+" kg · E "+n(e)+" J · "+(f?n(v,3)+" m/s":"v = ?")+" · "+meter,
      !f?"左右の点は1目盛りが 0.25 J。同じ速さを得るには台車の質量が半分だと必要なエネルギーはいくらになる？":
      !cross?"ゲートが遠すぎて台車は手前で折り返した。左ゲートと右の留め金は中央からどれだけ離れている？":
      e>1||Math.abs(v-1)>=.001?"まず中央での速さと留め金で蓄えたエネルギーを確認しよう。おもりを替えたら中央で必要な運動エネルギーを計算し直そう。":
      "左のゲートでは紫の棒がばねに蓄えたエネルギー、青い棒が残りの運動エネルギー。中央を越えて遠ざかるほど、どちらが伸びる？"];
  }
  u.tap("mass","台車を交換",68,159,()=>old(exchange,x,0));
  u.drag("pull","台車を引く",d,91,a=>old(m,tick((a-230)/8,1,20),0),x+" cm · "+n(e)+" J");
  u.btn("letgo","解放して測定",()=>old(m,x,1));
  return [!!f&&e<=1&&Math.abs(v-1)<.001,m+" kg · "+x+" cm · "+n(e,3)+" J · "+(f?n(v,3)+" m/s":"v = ?"),e>1?"蓄積量が上限を超えた。軽い台車を試そう。":"質量を変えずに伸びを倍にするとどうなるかな。"];
});

lab("pendulum","振り子の二つの通過記録","前の記録から ¼ T ごとに撮影したフィルムだ。金色の読取ヘッドを右向きに中央を通るコマに合わせよう。左のダイヤルか紫のヘッドを動かし、まず半周期だけ離して2枚の矢印を比べ、そのあとちょうど1周期後に再び右向きに中央を通るコマを選ぼう。","フィルムはおもりの左端、中央、右端の位置を記録する。中央を通る向きは前後のコマで分かる。半周期後は同じ位置でも向きが逆になる。",
 [0,-1,-1],[["reader",90,203],["gap",123,87],["gap",75,135]],([k,a,b,gap=1,mode=0,start=-1,half=0],u)=>{
  const live=u.final&&mode>=0;
  if(u.final&&!live)u.archive?.("左のダイヤルは時計回りに1目盛りで¼ T。中央を右に通る瞬間を1周期差で2回記録しよう。","中央は1周期に2回通る。同じ方向の通過で位相も一致する。");
  const old=(x,y,z)=>u.final?[x,y,z,1,-1]:[x,y,z];
  const notch=j=>[75+48*Math.sin(tau*j/4),87-48*Math.cos(tau*j/4)];
  const wind=points=>{
    let count=0;
    for(let i=1;i<points.length&&count<4;i++){
      if(u.trail([points[i-1],points[i]],...notch(k+count+1),22))count++;
    }
    return old(k+count,a,b);
  };
  const stamp=k%2===0||k===a||k===b?null:()=>a<0?old(k,k,-1):b<0?old(k,a,k):old(k,b,k);
  const clear=()=>old(k,-1,-1);
  // An archived step must not turn a live exposure that skipped the half-period comparison into a pass.
  const unproven=live&&!half;
  u.legacy("step","¼ T 進む",()=>old(k+1,unproven?-1:a,unproven?-1:b),"btn");
  // A learner may turn the wheel again after the second stamp.
  // Start the film at the saved ticket, leaving the old clock intact.
  const shown=live&&start<0?u.prior[0][2]:k;
  const h=-.68*Math.cos(tau*shown/4),p=240+134*Math.sin(h),q=31+134*Math.cos(h);
  line(44,r=>[240+134*Math.sin(1.36*r-.68),31+134*Math.cos(1.36*r-.68)],steel);
  L(144,27,336,27,dim,6);L(240,32,240,178,dim,1,true);L(240,31,p,q,ink);C(p,q,15,gold);
  if(shown%2)A(p-38*Math.sin(tau*shown/4),126,p+38*Math.sin(tau*shown/4),126,mint);
  if(live){
    const origin=u.prior[0][2],x=i=>40+25*i,y=i=>204+13*Math.cos(tau*(origin+i)/4);
    // A half-period exposure that starts on a rightward crossing must show opposite arrows.
    // Remember that the learner has compared it, so one lucky one-period setting cannot pass alone.
    const clock=(s,d)=>{
      const ta=origin+s,tb=ta+d,seen=half||(s>=0&&d===2&&ta%4===1&&tb%4===3?1:0);
      return [origin+(s<0?0:s+d),s<0?-1:origin+s,s<0?-1:origin+s+d,d,1,s,seen];
    };
    if(!mode){
      u.legacyTrace("wind","時計回りに回す",...notch(k),wind);
      u.legacy("stamp","ゲートで記録",stamp,"tap");
      u.legacy("clear","記録を消す",clear,"btn");
    }
    R(18,182,444,48,steel,dim,3);L(40,204,440,204,dim,1.5,true);
    // The first frame is a recorded crossing. Each segment therefore
    // touches one crossing. Show its slope only when a head reads it.
    for(let i=1;i<=16;i++){
      const crossing=i-i%2;
      const hue=start<0?null:crossing===start?gold:crossing===start+gap?violet:null;
      L(x(i-1),y(i-1),x(i),y(i),hue||dim,hue?3.8:1.3);
    }
    for(let i=0;i<=16;i++){
      C(x(i),y(i),4,ink);
      if(i<=8)L(x(i),222,x(i),228,gold);
    }
    W(12,187,"R",mint,14);W(12,204,"0",ink,14);W(12,221,"L",blue,14);
    const slot=Math.max(0,start);
    // The handles ride on opposite edges. Each window marks the actual
    // trace, never a fictitious crossing at an extremum.
    for(const i of [slot,slot+gap]){
      const first=i===slot,hue=first?gold:violet;
      R(x(i)-8,184,16,40,"none",hue);
      C(x(i),y(i),5,hue,bg,1.6);
      if(first||start>=0)R(x(i)-7,first?177:221,14,9,hue,bg,2);
    }
    L(x(slot),234,x(slot+gap),234,violet,1.8);
    for(let j=slot;j<=slot+gap;j++)L(x(j),231,x(j),237,j===slot?gold:violet,2);
    const pointer=j=>notch(j/2);
    C(75,87,61,bg,steel,3);C(75,87,48,"none",dim,2);
    for(let j=1;j<=8;j++)C(...pointer(j),6,gap===j?gold:steel,dim);
    W(75,87,n(gap/4)+" T",ink,15);
    const hit=j=>j>=0&&j%2===1,right=j=>j%4===1;
    const ticket=t=>t<0?"—":right(t)?"→":hit(t)?"←":"×";
    [a,b].forEach((t,i)=>{
      R(363,39+i*66,90,54,steel,i?violet:gold);
      W(408,55+i*66,t<0?"—":"+"+n((t-origin)/4)+" T",ink,15);
      W(387,78+i*66,t<0?"—":"#"+(t-origin),i?violet:gold,16);
      W(428,78+i*66,t<0?"—":hit(t)?ticket(t):t%4?"R":"L",hit(t)?mint:ink,19);
    });
    u.drag("reader","フィルムで最初のコマを選ぶ",x(slot),182,(p,q)=>
      p>=23&&p<=256&&q>=157?clock(tick((p-40)/25,0,8),gap):[k,a,b,gap,mode,start,half],start<0?null:"+"+n(start/4)+" T "+ticket(a));
    u.drag("gap","二重露光の間隔を調整",...pointer(gap),(p,q)=>{
      const d=Math.hypot(p-75,q-87);
      if(d<28||d>76)return [k,a,b,gap,mode,start,half];
      const pos=Math.round(Math.atan2(p-75,87-q)*8/tau);
      return clock(start,(pos+8)%8||8);
    },"Δt "+n(gap/4)+" T");
    // Both mechanisms drive the same exposure interval. A second
    // carriage never advances time or changes the first exposure.
    if(start>=0)u.drag("exposure","フィルム上の第2ヘッドを移動",x(slot+gap),226,(p,q)=>
      q>=163&&p>=x(slot+1)-12&&p<=x(slot+8)+12?clock(slot,tick((p-x(slot))/25,1,8)):
      [k,a,b,gap,mode,start,half],"+"+n((slot+gap)/4)+" T "+ticket(b));
    const phase=hit(a)&&hit(b)?(right(a)===right(b)?" · 同位相":" · 逆位相"):"";
    return [right(a)&&right(b)&&gap===4&&!!half,ticket(a)+" / "+ticket(b)+" · Δt "+n(gap/4)+" T"+
      (start<0?"":" · #"+slot+" → #"+(slot+gap))+phase+(half?" · 半周期を比較済み":""),
      start<0?"R は右端、L は左端、中央の線はゲートの位置。左から順に、下から上へ中央の線を横切る点を探そう。":
      !hit(a)||!hit(b)?"端では記録が出ない。両方のヘッドを中心線上の点に合わせよう。":
      !right(a)&&!right(b)?(gap===4?"2枚は同位相で、間隔も合っている。でもどちらも左向きだ。間隔を保ったまま金色のヘッドを動かし、始点を変えよう。":
        "2枚は同位相だが、どちらも左向きで、2周期も離れている。右向きに中央を通るコマと、その次に右向きに通るコマを探そう。"):
      !right(a)?"まず金色のヘッドを見よう。次のコマでおもりは左端と右端のどちらにある？":
      !right(b)?(gap===2?"どちらも中央を通るが、線の傾きは逆だ。フィルムの先を見て、次に同じ向きで中央を通るのはどのコマかな？":
        "2枚の矢印は逆向きだ。2つのヘッドの間で、すでに一度、右向きに中央を通っていないかな？"):
      gap>4?"2枚の間にもう1回、右向きに通過している。1周期を測れるよう、隣り合う2回を選ぼう。":
      gap===4&&!half?"この間隔では矢印が同じだ。間隔ダイヤルを半周期に回し、右向きに通るコマから2枚の矢印を比べてから、1周期に戻そう。":
      "位置と向きが戻った。2つのヘッドの間に、逆向きに何回通過した？"];
  }
  [a,b].forEach((v,i)=>{R(41+i*311,186,87,33,steel);W(84+i*311,202,v<0?"—":n(v/4)+" T",ink);if(v>=0)A(84+i*311,166,84+i*311+(v%4===1?25:-25),166,mint)});
  C(75,87,61,bg,steel,3);C(75,87,48,"none",dim,2);
  for(let i=0;i<4;i++){
    const [x,y]=notch(i),d=tau*i/4;
    C(x,y,9,i===k%4?gold:steel,dim,1);
    const point=q=>[75+48*Math.sin(d+q),87-48*Math.cos(d+q)];
    A(...point(.34),...point(.98),blue,2);
  }
  W(75,87,"¼ T",gold,17);
  W(401,66,"t",dim,17);W(401,94,n(k/4)+" T",ink,18);
  u.trace("wind","時計回りに回す",...notch(k),wind);
  u.tap("stamp","ゲートで記録",240,203,stamp);
  u.btn("clear","記録を消す",clear);
  const right=t=>t%4===1,dir=t=>t<0?"—":right(t)?"右向き":"左向き";
  const now=k%2?dir(k):k%4?"右端":"左端",both=b>=0,dt=(b-a)/4,interval=dt===(u.final?1:.5);
  const facing=right(a)&&right(b);
  const pair=both&&u.final&&right(a)===right(b)?facing?"2枚とも右向き":"2枚とも左向き":dir(a)+" / "+dir(b);
  const read=n(k/4)+" T "+now+" · "+pair+(both&&u.final?facing?" ✓":"、向きが違う":"")
    +(both?" · 間隔 "+n(dt)+" T"+(interval?" ✓":"、間隔が違う"):"");
  const hint=both&&interval&&!facing?"間隔はちょうど1周期だけれど、2枚とも左向きだ。記録を消し、右向きに中央を通るときを記録しよう。":
    a>=0&&!right(a)?"1枚目は左向きに通過した記録だ。指定された向きを確かめ、記録を消してやり直そう。":
    both&&!right(b)?"2枚目は左向きの記録だ。記録を消し、2回とも右向きのときに記録しよう。":
    both&&!interval?"向きは合っているが間隔が長すぎる。右向きに通ってから次に右向きに通るまで何歩かな？":
    k%2===0?"ゲートは中央。端点では記録されない。":"今の向きと記録の向きを比べよう。2回とも右向きに通過した記録が必要だ。";
  return [facing&&b-a===4,read,hint];
});

lab("shm-energy","位相空間の軌道をつなぐ","¾ 周期後、滑り子はどの位置をどちら向きに通りますか。予測した位置に光ゲートを置きます。上段は右向き、下段は左向き用です。金色の点から円に沿ってクランクを時計回りに動かし、予測した時刻に離します。","半周期後には位置と速度の符号が逆になる。そこから4分の1周期進むと、それまでの縦の成分が横の位置になり、運動エネルギーと弾性エネルギーの割合が入れ替わる。",
 [-2,1,0,0,0],[["sensor",323,208],["coast",168,27,227,62,244,129,209,188,142,205,83,170]],([x,v,p,q,miss,g=0,mode=0,turn=0,dir=0],u)=>{
  const live=u.final&&mode>=0;
  if(u.final&&!live)u.archive?.("位置と速度を動かして半径5の円上に置く。右側を左向きに進み、運動エネルギーが64%の点を記録し、円に沿って4分の1周期後の点までなぞろう。","座標軸は x と v/ω。円周上でエネルギーは一定で、1/4 周期後には時計回りに直角だけ移る。");
  const choose=(a,d)=>[tick((a-155)/18,-5,5),tick((116-d)/18,-5,5),p,q,0,...(u.final?[0,-1]:[])];
  const e=x*x+v*v,f=e?100*v*v/e:0,b=155+18*x,c=116-18*v;
  C(155,116,90,"none",blue);L(39,116,274,116,dim);L(155,12,155,224,dim);W(286,116,"x");W(190,20,"v/ω",ink,14);
  ticks(65,116,245,116,10,10);ticks(155,26,155,206,10,-10);
  groove(295,30,153,117);
  P([[155,116],[b,116],[b,c],[155,116]],gold,2);W(367,67,"K / E",mint);R(310,89,122,9,gold);R(310,89,122*f/100,9,mint);ticks(310,99,432,99,10,6);W(371,125,n(f,1)+" %");
  if(live){
    const [a,h]=u.prior[0],alpha=Math.atan2(-h,a),X=t=>371+12*t;
    const point=t=>[155+90*Math.cos(t+alpha),116+90*Math.sin(t+alpha)];
    const rail=dir>0?143:dir<0?208:175;
    for(const h of [143,208]){
      L(311,h,431,h,steel,6);ticks(311,h-4,431,h-4,10,8);
      const s=h===143?1:-1;
      A(285-11*s,h,285+11*s,h,dir===s?violet:ink,2.5);
    }
    L(311,175,431,175,dim,4);
    R(X(x)-8,168,16,14,mint,ink,3);
    if(dir)L(X(g),rail,X(g),175,violet,2.3);
    collar(X(g),rail,violet);
    W(371,228,"x? "+g+" "+(dir>0?"→":dir<0?"←":"?"),violet,15);
    if(turn){
      line(64,t=>point(t*turn),miss?red:mint,3);
      C(b,c,5,mint);
    }
    collar(...point(0),gold);
    const keep=()=>mode?[x,v,p,q,miss,g,mode,turn,dir]:[x,v,p,q,miss];
    if(!mode)u.legacy("state","位相点を移動",choose);
    u.drag("sensor","方向ゲート",X(g),rail,(m,r)=>
      m>=285&&m<=456&&r>=126&&r<=230?[a,h,0,0,0,tick((m-371)/12,-5,5),1,0,r<175?1:-1]:keep(),"x? "+g+" "+(dir>0?"→":dir<0?"←":"?"));
    u.trace("coast","等エネルギー円に沿って回す",...point(0),path=>{
      let t=0,high=0,bad=false;
      for(let j=1;j<path.length;j++){
        const [u,v]=path[j-1],[x,y]=path[j],r=Math.hypot(x-155,y-116);
        const delta=Math.atan2((u-155)*(y-116)-(v-116)*(x-155),(u-155)*(x-155)+(v-116)*(y-116));
        t+=delta;high=Math.max(high,t);
        // Test continuous segments as well as their sampled ends.
        const m=x-u,n=y-v,f=clip(((155-u)*m+(116-v)*n)/(m*m+n*n||1),0,1);
        if(r>112||Math.hypot(u-155+f*m,v-116+f*n)<66||high-t>.24||t>tau+.17){bad=true;break;}
      }
      if(bad)return [a,h,0,0,1,g,1,0,dir];
      const [x,y]=path.at(-1);
      const sx=tick((x-155)/18,-5,5),sv=tick((116-y)/18,-5,5);
      // Only a point on the calibrated orbit is a valid observation.
      if(sx*sx+sv*sv!==25)return [a,h,0,0,2,g,1,0,dir];
      return [sx,sv,0,0,0,g,1,Math.max(0,t),dir];
    });
    const quarter=Math.abs(turn-1.5*Math.PI)<.17&&x===-h&&v===a;
    return [quarter&&g===x&&dir*v>0,"x = "+x+" · v/ω = "+v+" · x? "+g+" "+(dir>0?"→":dir<0?"←":"?")+(turn?" · "+n(turn/tau)+" T":""),
      miss===1?"クランクは逆回転できず、円の中心を横切ることもできない。円周をたどり、曲がる所に点を足してみよう。":
      miss===2?"離すときの2つの座標を見よう。2乗して足すと 25 になる格子点を選ぶ。":
      !turn?"両方の座標の符号が変わると半周。そこから時計回りに直角まで回し、横方向の位置を読もう。":
      !quarter?"時刻と速度の符号を見よう。同じ位置に戻っても進む向きは逆かもしれない。":g===x&&dir*v<=0?"同じ位置を通るとき、進む向きも同じですか。クランクのピンが横軸より上か下かを見て、列を選び直します。":"今回の横の位置をゲートの目盛りに移そう。やり直すときは縦の位置も確認してね。"];
  }
  if(p&&x!==p)collar(b,c,mint,5);
  if(!p)u.drag("state","位相点を移動",b,c,choose,"("+x+", "+v+")");
  if(p){
    const a=155+18*p,b=116-18*q;
    C(a,b,6,mint);W(368,179,"+ T/4",mint);
    const theta=Math.atan2(-q,p);
    u.trace("track","等エネルギー円に沿って軌跡を描く",a,b,points=>{
      const end=points.at(-1);
      const arc=points.every(([h,k])=>Math.abs(Math.hypot(h-155,k-116)-90)<23)
        &&u.trail(points,155+90*Math.cos(theta+Math.PI/4),116+90*Math.sin(theta+Math.PI/4),23);
      return arc?[tick((end[0]-155)/18,-5,5),tick((116-end[1])/18,-5,5),p,q,0,0,-1]:[p,q,p,q,1,0,-1];
    });
    if(miss)W(368,208,"r ≠ 5",red);
    if(x===q&&v===-p)line(32,t=>[155+90*Math.cos(theta+t*Math.PI/2),116+90*Math.sin(theta+t*Math.PI/2)],mint,4);
  }
  u.btn("store","始点を記録",!p&&e===25&&x>0&&v<0&&f===64?()=>[x,v,x,v,0,0,-1]:null);
  return [!!p&&x===q&&v===-p,"x = "+x+" · v/ω = "+v+" · r² = "+e,miss?"青い円弧をなぞろう。円の内側を横切ると、全エネルギーが一定にならない。":p?"時計回りに1/4回転すると二つの値はどう入れ替わる？":e!==25?"両軸の値の二乗和を半径の二乗と合わせよう。":"速度の符号から左右を見分けよう。"];
});

lab("damped-oscillation","ダンパーの二度の制動",
 "ペン先から4列を横切り、各周期の制動を描こう。3段はエネルギーを全部、半分、4分の1残す設定。振幅を 16 cm から始め、2周期後に 10 cm 以上、4周期後に 4 cm にする。左の目盛りで2周期後のエネルギーを予想しよう。",
 "力学的エネルギーは振幅の 2 乗に比例します。正方形の一辺が半分なら面積は 4 分の 1 です。最後の振幅が同じでも、途中のエネルギーは異なることがあります。",
 [0,0,0,0,8],[["strip",226,165,294,190,362,215,430,190,445,190],["budget",127,210]],(s,u)=>{
  const live=u.final&&!(s[7]<0);
  const old=v=>u.final?[...v.slice(0,7),-1]:v;
  if(u.final&&!live)u.archive?.("振幅は初め 16 cm で、制動するたびに半減します。4 周のうち 2 周後は 10 cm 以上、最後は 4 cm にして、左図の正方形の面積で 2 周後のエネルギーの割合を表そう。");
  let h=16,mid=0;
  for(let j=-2;j<=2;j++)L(192,86+j*28,464,86+j*28,steel,j?1.3:2,j!==0);
  s.slice(0,4).forEach((v,j)=>{
    const a=192+68*j;
    L(a,21,a,148,steel,1);
    if(!live){
      R(a+6,172,56,31,steel,dim,5);R(a+(v?43:10),176,15,23,v?gold:dim,"none",3);
      W(a+34,220,(j+1)+(v?" ON":" OFF"),v?gold:dim,16);
    }
    // A half setting halves the energy, not the amplitude.
    line(48,r=>[a+r*68,86-3.5*h*.5**(v*r)*Math.cos(tau*r)],v===1?gold:v?blue:mint,2.6);
    const flip=()=>old(put(s,j,1-v)),label="制動"+" "+(j+1);
    if(!live)u.tap("brake"+j,label,a+34,187,flip);
    else if(!s[7])u.legacy("brake"+j,label,flip,"tap");
    h*=.5**v;if(j===1)mid=h;
  });
  L(328,12,328,150,dim,1.6,true);C(328,86-mid*3.5,5,ink);
  if(!live)W(327,158,"A₂ = "+mid+" cm",ink,16);
  // The legacy energy dial gave only an area. Render its equivalent
  // square until the learner changes one of the two measured lengths.
  const [,,,,r,w=Math.sqrt(r),z=w]=s,x=25+34*w,y=185-34*z;
  W(93,19,"E₂ / E₀ = "+n(r*6.25)+"%",ink,16);
  R(25,49,136,136,bg,dim,3);R(25,y,34*w,34*z,w===z?mint:gold);
  for(let j=0;j<=4;j++){
    L(25,185-34*j,161,185-34*j,steel,1.6);
    L(25+34*j,49,25+34*j,185,steel,1.6);
  }
  L(25,185,161,49,ink,1.3,true);C(x,y,6,ink);
  if(!live)W(93,218,n(4*w,1)+" × "+n(4*z,1)+" cm²",w===z?mint:gold,16);
  if(!s[7]||!live)u.legacy("energy","2 周後の残りのエネルギー",x=>{const v=tick((x-96)/18,0,16);return old([...s.slice(0,4),v,Math.sqrt(v),Math.sqrt(v)])});
  const square=(p,q)=>{
    if(p<10||p>176||q<34||q>200)return s;
    const a=tick((p-25)/34,0,4),b=tick((185-q)/34,0,4);
    return old([...s.slice(0,4),a*b,a,b]);
  };
  if(live){
    if(!s[7])u.legacy("square","振幅でエネルギーの図を描く",square);
    for(let j=0;j<=2;j++){
      L(211,165+25*j,448,165+25*j,dim,1.3);
      W(462,165+25*j,["1","½","¼"][j],ink,15);
      for(let i=0;i<4;i++)C(226+68*i,165+25*j,5,bg,steel,1.5);
    }
    const stops=s.slice(0,4).map((b,j)=>[226+68*j,165+50*b]);
    P(stops,gold,2.5);for(const p of stops)C(...p,5,gold);
    collar(192,165,ink);
    u.trace("strip","記録紙で制動を設定",192,165,pts=>{
      const d=[];
      for(let i=1;i<pts.length&&d.length<4;i++){
        const [a,b]=pts[i-1],[u,v]=pts[i],x=i===pts.length-1&&u>421?Math.max(u,430):u,y=v;
        while(d.length<4&&a<226+68*d.length&&x>=226+68*d.length){
          const v=b+(y-b)*(226+68*d.length-a)/(x-a);
          if(v<147||v>234)return s;
          d.push(tick((v-165)/25,0,2)/2);
        }
      }
      return d.length===4?[...d,r,w,z,1]:s;
    });
    const index=Math.round(Math.log2(Math.max(1,r)));
    rail(25,210,136,index/4,4);collar(25+34*index,210,mint);
    u.drag("budget","残るエネルギーを予想",25+34*index,210,(p,q)=>{
      if(p<9||p>177||q<177)return s;
      const r=2**tick((p-25)/34,0,4),w=Math.sqrt(r);
      return [...s.slice(0,4),r,w,w,s[7]===1?1:2];
    },n(6.25*r)+"%");
    const goal=mid>=10&&Math.abs(h-4)<1e-8;
    return [s[7]===1&&goal&&Math.abs(16*r-mid*mid)<1e-7,
      "A₂ "+n(mid)+" cm · A₄ "+n(h)+" cm · E₂? "+n(6.25*r)+"%",
      !s[7]?"ペンが1列横切るごとに1周期分を記録する。下段では振幅が半分、中段ではエネルギーが半分になる。":
      mid<10?"2周期後の振幅が小さすぎる。強い制動を後半に移してみよう。":
      !goal?"2周期後と最後を比べよう。半分を2回繰り返すと、4分の1を1回残すのと同じ。":
      "正方形の面積がエネルギーを表す。振幅がもとの 1/√2 なら、面積はどれだけ残る？"];
  }
  u.drag("square","振幅でエネルギーの図を描く",x,y,square,n(4*w,1)+" × "+n(4*z,1)+" cm");
  return [mid>=10&&h===4&&r===mid*mid/16&&w===z,
    "A₂ = "+mid+" cm · A₄ = "+h+" cm · E₂/E₀ = "+n(r*6.25)+"%",
    w!==z?"方眼上の縦と横の長さを比べよう。どちらも 2 周後の振幅を表します。":
    mid<10?"前半の振幅を保とう。":"エネルギーは振幅の二乗に比例する。予測するのは 4 周後ではなく、2 周後。"];
});

// An ideal 4 m pendulum with g = 10 m/s². A spring striker gives
// its calibrated short impulse along the tangent on the return pass.
// Between the two contacts total mechanical energy stays constant.
function swingReturn(d,j=0,angle=0){
  const launched=2+d,theta=rad(angle);
  const apex=deg(Math.acos(1-launched*launched/80));
  const climb=40*(1-Math.cos(theta)),speed2=launched**2-2*climb;
  const reached=launched>0&&speed2>=-1e-10;
  const hit=!!(j&&reached);
  const before=reached?-Math.sqrt(Math.max(0,speed2)):null,after=hit?before+j:null;
  const w1=(launched**2-4)/2,w2=hit?(after**2-before**2)/2:null;
  const bottom=hit?Math.sqrt(after**2+2*climb):launched;
  // Only the two instantaneous spring impulses, per unit mass.
  // Intervening weight and string tension change velocity, not this sum.
  const jx=hit?j*Math.cos(theta):0,jy=hit?j*Math.sin(theta):0;
  const Jx=d+jx,Jy=jy;
  const count=+!!d+(+hit),seat=reached?angle:Math.sign(angle)*apex;
  const met=hit&&Math.abs(Jx)===2&&Jy===0&&bottom===2;
  return {d,j,angle,apex,hit,seat,launched,before,after,w1,w2,bottom,jx,jy,Jx,Jy,count,met};
}
function swingPose(angle,r=136){
  return [240+r*Math.sin(rad(angle)),25+r*Math.cos(rad(angle))];
}
const swingHeads=[
  [-2,62,"back2","左へ押す 2"],[-1,174,"back1","左へ押す 1"],
  [1,306,"ahead1","右へ押す 1"],[2,418,"ahead2","右へ押す 2"]
];
Object.assign(kit.studio,{swingReturn,swingPose,swingHeads});
function swingState(d=0,j=0,angle=0){
  const q=swingReturn(d,j,angle);
  return [q.count,q.after??q.launched,q.Jx,d,j,angle,1];
}
function swingTrial(state,u){
  const [,,,d,j,angle]=state,q=swingReturn(d,j,angle);
  const {count,seat,apex,before,after,launched,hit,w1,w2,bottom,Jx,Jy}=q;
  const fresh=!d||!launched,signed=x=>(x>0?"+":"")+n(x);
  const pair=(a,b)=>signed(a)+" → "+signed(b)+" m/s";
  const vec=(a,b)=>"("+n(a,3)+", "+n(b,3)+") m/s";
  const sums=(hit?"J₂/m = "+vec(q.jx,q.jy)+" · ":"")+"ΣJ/m = "+vec(Jx,Jy)+" · ΣW/m = "+n(w1+(w2??0),3)+" J/kg";
  const spot=(t,r=104)=>swingPose(t,r);
  const [x,y]=spot(seat),c=Math.cos(rad(seat)),s=Math.sin(rad(seat));
  for(const side of [-1,1]){
    const foot=240+side*121;
    L(240,25,foot,162,steel,6);
    R(foot-12,159,24,7,dim);bolt(foot,161);
  }
  line(38,t=>spot(90*t-45),dim,2);
  if(d&&launched){
    line(38,t=>spot(apex*(2*t-1)),mint,3);
    for(const side of [-1,1])C(...spot(apex*side),4,ink);
  }
  L(240,25,x,y,ink,2.5);
  L(240,25,240,161,dim,1,true);
  collar(240,25,gold,6);
  L(x-23*c,y+23*s,x+23*c,y-23*s,steel,10);
  L(x-23*c,y+23*s,x+23*c,y-23*s,gold,3);
  C(x,y,8,gold,bg,1);
  const directed=(v,a,b,x,y,col)=>{
    if(v)A(x,y,x+a*v,y+b*v,col,3);
    else C(x,y,2.6,col);
  };
  if(!d){
    // Only legacy transcripts can invoke the original repeated throw.
    const kick=x=>{
      const h=tick((x-240)/75,-2,2);
      return h?[1,-(2+h),h,h,0,0]:[0,2,0,0,0,0];
    };
    u.legacy("kick","おもりをドラッグして押す",kick);
    u.legacy("strike","接線に沿ってブランコを押す",(x,y)=>
      Math.abs(y-156)<=34&&x>=53&&x<=427?kick(x):[0,2,0,0,0,0]);
  }
  if(fresh){
    W(112,29,"L = 4 m",ink,17);W(364,29,"g = 10 m/s²",ink,16);
    W(240,64,"v = "+signed(launched)+" m/s",ink,18);
    directed(launched,22,0,240,86,ink);
    L(79,129,401,129,dim,1.5,true);
    for(const impulse of [-2,-1,1,2]){
      const x=240+75*impulse;
      C(x,129,17,bg,blue,2);W(x,129,signed(impulse),ink,17);
    }
    W(240,195,"J/m  ·  m/s",blue,18);
    u.drag("launch","接線に沿ってブランコを押す",240,129,(x,y)=>{
      const impulse=tick((x-240)/75,-2,2);
      return Math.abs(y-129)>33||x<53||x>427||!impulse?state:swingState(impulse);
    },d?signed(d)+" m/s":null);
  }else{
    // The left card keeps the first push. The right card uses the
    // actual speed on that particular return, never the launch arrow.
    const card=(x,i,v,w,work)=>{
      groove(x-53,6,106,141);W(x,22,i+" · m/s",dim,15);
      for(const [a,y,col]of [[v,46,ink],[w,86,mint]]){
        W(x,y,a==null?"—":signed(a),col,17);
        if(a!=null)directed(a,7,0,x,y+14,col);
      }
      W(x,125,work==null?"—":signed(work)+" J/kg",work<0?red:work>0?mint:ink,15);
    };
    card(59,1,2,launched,w1);card(421,2,before,after,w2);
    W(169,19,n(-apex,1)+"°",dim,15);W(311,19,n(apex,1)+"°",dim,15);
    line(48,t=>spot(80*t-40,136),steel,6);
    for(let h=-40;h<=40;h+=5){
      const reached=Math.abs(h)<=apex;
      C(...spot(h,136),h===0?6:h%10?2:3,reached?ink:bg,h===0?gold:dim,1);
    }
    if(before!=null)directed(before,11*c,-11*s,x-20*s,y-20*c,ink);
    W(240,59,(j?"θ = "+angle+"°":"J/m  ·  m/s"),ink,16);
    if(j){
      const [a,b]=spot(angle,136),m=Math.cos(rad(angle)),h=Math.sin(rad(angle));
      const col=hit?gold:red,sign=Math.sign(j),tip=r=>[a+sign*r*m,b-sign*r*h];
      if(!hit)line(16,t=>spot(Math.sign(angle)*apex*(1-t)+angle*t),red,2.5);
      L(a,b,...spot(angle,112),col,2,true);
      L(...tip(-36),...tip(24),bg,9);
      S(...tip(-36),...tip(-13),2+Math.abs(j),4,col);
      A(...tip(13),...tip(20+10*Math.abs(j)),col,4);
    }
    for(const [z,a,key,label]of swingHeads){
      const here=z===j,pos=here?spot(angle,136):[a,212];
      R(a-48,196,96,33,bg,steel,5);
      W(a,184,signed(z),here?gold:ink,16);
      if(!here){
        const sign=Math.sign(z);
        A(a+sign*13,212,a+sign*(20+10*Math.abs(z)),212,blue,4);
        S(a-sign*40,212,a-sign*12,212,Math.abs(z)+2,4,mint);
      }
      u.drag(key,label,...pos,(x,y)=>{
        const t=deg(Math.atan2(x-240,y-25)),r=Math.hypot(x-240,y-25);
        if(Math.abs(t)>48||r<113||r>174)return state;
        return swingState(d,z,5*tick(t/5,-8,8));
      },here?signed(z)+" · "+angle+"°":signed(z)+" m/s");
    }
  }
  u.btn("again","やり直す",count?()=>swingState():null);
  const read="1 / 2 · "+"一回目"+" "+pair(2,launched);
  if(!d)return [false,"0 / 2 · v₀ = +2 m/s · L = 4 m · g = 10 m/s²",""];
  if(!launched)return [false,read+" · "+"座板が止まった。もう一度押すと、元の初速度からやり直せる。",""];
  if(!j)return [false,read+" · "+"折り返して最下点へ"+" "+signed(-launched)+" m/s · "+sums,""];
  const at="θ = "+angle+"°";
  if(!hit)return [false,"1 / 2 · "+at+" · "+"押し具が折り返し点の外にあり、座板に届かない。"+" · "+n(apex,1)+"° · "+sums,""];
  const note=Jy?"力積の合計に鉛直成分が残っている。":!bottom?"座板が最下点で止まった。最初からやり直そう。":bottom!==2?"2回の仕事を比べると、打ち消し合うかな？":Math.abs(Jx)!==2?"速さは元に戻った。2回の力積の合計は条件に合うかな？":"";
  return [false,"2 / 2 · "+at+" · "+"戻る途中の二回目"+" "+pair(before,after)+" · "+sums+" · "+"最下点の速さ"+" "+n(bottom,3)+" m/s"+(note?" · "+note:""),""];
}

lab("resonance","ブランコを押す向き",
 "さっき押した向きにこぎ始める。左のペンから縦線を3本横切り、最下点での力積を描こう。上は右押し、下は左押し、中央は押さない。力積の合計をゼロ、最後の速さを 6 m/s にする。",
 "押した力積の和がゼロでも、最下点ごとに運動と同じ向きに押すと、すべて正の仕事になる。途中では糸の張力と重力も運動量を変える。",
 swingState(),[["score",266,67,345,157,424,67]],(s,u)=>{
  if(!u.final&&s[6])return swingTrial(s,u);
  const old=!(u.final?u.prior[0]?.[6]:s[6]);
  if(old)u.archive?.();
  let [k,v,p,...imp]=s;
  const start=u.final&&u.prior[0]?.[2]<0?-2:2;
  if(u.final&&!k)v=start;
  let before=start;
  if(!u.final){
  for(const d of [-1,1]){
    L(240,16,240+d*171,130,steel,7);
    R(240+d*171-16,126,32,7,dim);
    bolt(240+d*171,128);
  }
  line(44,t=>[240+140*Math.sin(2.08*t-1.04),16+140*Math.cos(2.08*t-1.04)],dim);
  for(const d of [-1,1])L(240,115,240+d*28,157,ink,1.7);
  R(209,154,62,10,steel,gold,3);
  L(240,16,240,156,ink);collar(240,16);C(240,156,16,gold);
  A(240,83,240+v*21,83,mint,4);W(254,43,"v",mint);
  for(let d of [-2,-1,1,2]){
    const x=240+75*d;
    C(x,156,19,"none",steel);W(x,156,(d>0?"+":"")+d,blue);
  }
  }else{
    // This is a signed impulse strip. The hand controls three samples,
    // one per crossing of the bottom, not the duration of contact.
    L(23,24,173,24,dim,5);L(98,24,98,128,ink,2);
    line(32,t=>[98+104*Math.sin(1.6*t-.8),24+104*Math.cos(1.6*t-.8)],dim);
    collar(98,24);R(78,123,40,9,steel,gold);
    W(98,48,"v₀ = "+start+" m/s",ink);
    if(v)A(98,87,98+11*v,87,mint,3);
    C(98,128,7,gold);W(98,151,"ΣJ/m = "+p,p?ink:mint);
    groove(192,11,275,166);
    const X=j=>266+79*j,Y=d=>97-30*d;
    for(let d=-2;d<=2;d++){
      L(211,Y(d),447,Y(d),d?steel:dim,d?1.3:2);
      W(203,Y(d),(d>0?"+":"")+d,ink,14);
    }
    const guide=[[223,97]];
    for(let j=0;j<3;j++){
      const x=X(j);
      W(x,22,String(j+1),ink,14);
      L(x,33,x,162,dim,2);
      for(let d=-2;d<=2;d++)C(x,Y(d),2.8,dim);
      if(j<k)guide.push([x,Y(imp[j])]);
    }
    if(k)P(guide,mint,2.5);
    for(const [x,y] of guide.slice(1))C(x,y,6,mint,bg,1.4);
    collar(223,97,gold,8);
    u.trace("score","3回分の力積を描く",223,97,pts=>{
      // Sample every vertical gate, including crossings between sparse
      // pointer events. A correction over a gate replaces that sample.
      const samples=[0,0,0];
      let n=0,s=start;
      for(let j=0;j<3&&s;j++){
        let distance=Infinity,pos=97;
        for(let i=1;i<pts.length;i++){
          const [x,y]=pts[i-1],[a,b]=pts[i],q=a===x?1:clip((X(j)-x)/(a-x),0,1);
          const err=Math.abs(x+q*(a-x)-X(j));
          if(err<=distance+1e-7){distance=err;pos=y+q*(b-y);}
        }
        if(distance>15)break;
        const d=tick((97-pos)/30,-2,2);
        samples[j]=d;n++;s=(s+d)*(j===2?1:-1);
      }
      return [n,s,samples[0]+samples[1]+samples[2],...samples];
    });
  }
  const push=x=>{
    const d=tick((x-240)/75,-2,2);
    if(!d)return [k,v,p,...imp];
    return [k+1,(v+d)*(k===2?1:-1),p+d,...put(imp,k,d)];
  };
  const free=k<3&&v;
  if(old)u.legacy("kick","おもりをドラッグして押す",free?push:null);
  const strike=free?(x,y)=>Math.abs(y-156)<=34&&x>=53&&x<=427?push(x):[k,v,p,...imp]:null;
  if(u.final){if(old)u.legacy("strike","接線に沿ってブランコを押す",strike);}
  else u.drag("strike","接線に沿ってブランコを押す",240,156,strike,k?"Δv "+imp[k-1]+" m/s":null);
  imp.forEach((d,i)=>{
    const x=u.final?93+146*i:123+117*i;
    R(x-45,196,90,29,steel);if(d)A(x-15*d,211,x+15*d,211,(before+d)**2>before**2?mint:(before+d)**2<before**2?red:dim);
    const work=((before+d)**2-before**2)/2;
    if(i<k)W(x,u.final?187:185,(work>0?"+":"")+work+" J/kg",work<0?red:mint,16);
    if(!d&&i<k)C(x,211,4,ink);
    before=-(before+d);
  });
  u.btn("again","やり直す",k?()=>[0,2,0,0,0,0]:null);
  return [k===3&&Math.abs(v)===6&&p===0,k+" / 3 · |v| = "+Math.abs(v)+" m/s · ΣJ/m = "+p+" m/s · ΣW/m = "+((v*v-4)/2)+" J/kg",
    !v?"止まってしまうと次の通過はない。動き続けられる押し方に描き直そう。":k<3?"各縦線で1回ずつ力積を読み取る。1目盛りで速度が 1 m/s 変わり、戻るときは向きが逆になる。":
    !p&&Math.abs(v)===6?"3回の力積は打ち消し合ったのに速さは増えた。下の段で毎回の仕事を比べよう。":
    p?"上下の目盛りの和をゼロにする。1回分の力積を別の回に分けてみよう。":"力積の合計はゼロ。下段で運動エネルギーが減った回を探し、押す向きを変えてみよう。"];
});

lab("coupled-oscillators","逆相モードだけを残す",
 "連結棒を外した。2台を別々に動かして同時に離そう。重心を静止させ、中央のばねの最短と最長の差を前回の重心の往復幅の3倍にする。",
 "同じ質量の2台が逆向きに同じだけ動くと、重心は動かない。ばねの長さは2台の変位の差で決まり、圧縮端から伸長端までの幅は振幅の2倍。",
 [0,0,0],[["left",105,52],["right",375,52],["release"]],([a,g,f,right,edition],u)=>{
  // Older pulls kept the gearing in both chapters. Some interrupted
  // records later resumed on independent clamps. Select by actual
  // commands, never by a version or score supplied in a save file.
  const linked=edition===1;
  if(linked)u.archive?.();
  if(edition===2)u.archiveRecent?.();
  const manual=u.final&&!linked,b=right??(g?-a:a),cm=(a+b)/2,stretch=b-a;
  // A coupling spring with 1.5 times the end stiffness gives a mode ratio of 2.
  // The centre and relative length evolve independently, including failed trials.
  const centre=cm*(f?Math.cos(tau*u.t):1),length=stretch*(f?Math.cos(2*tau*u.t):1);
  const p=150+10*(centre-length/2),q=330+10*(centre+length/2);
  const old=u.final?2*Math.abs(u.prior[0][0]):0;
  R(24,146,432,10,steel,dim,2);
  for(const x of [28,452]){R(x-6,99,12,50,steel,dim,2);bolt(x,116)}
  for(const x of [150,330])ticks(x-50,156,x+50,156,10,8);
  if(!manual){
    // Lift the setup rack clear at release, keeping its two launch marks.
    const rise=f?12:0;
    for(const i of [-1,1]){
      const x=i<0?150+10*a:330+10*b,y=65+i*g*17-rise;
      L(x,89-rise,x,y,dim,3);L(x,y,240-i*20,y,dim,4);bolt(x,y);
      if(g)for(let j=0;j<6;j++)L(220+8*j,y,220+8*j,y-5*i,dim,3);
      if(!f)A(240+i*90,42,240+i*90+(a<0?-30:30)*(g&&i===1?-1:1),42,blue);
    }
    if(g)rim(240,65-rise,22,0,tau,20,gold,1);
    C(240,65-rise,18,steel,g?gold:dim);
  }
  S(28,116,p-28,116,7,6,dim);S(p+28,116,q-28,116,9,6,gold);S(q+28,116,452,116,7,6,dim);
  [p,q].forEach((r,i)=>{
    const x=150+180*i,val=[a,b][i],start=x+10*val;
    L(x,54,x,159,dim,1,true);R(r-28,89,56,42,steel,i?blue:mint);bolt(r+18,98);bolt(r-18,98);
    for(const d of [-17,17]){C(r+d,139,7,bg,ink);bolt(r+d,139)}
    W(x,22,val+" cm");
    if(manual){
      rail(x-50,52,100,(val+5)/10,10);
      R(start-5,47,10,14,steel,i?blue:mint);
      L(start,62,start,89,i?blue:mint,1.5,true);
    }
  });
  if(manual)W(240,22,"CM₁ ↔ "+old+" cm",dim,16);
  const range=(x,v,z,c,copies)=>{
    R(x-86,173,172,18,steel,dim,3);
    for(const i of [-2,-1,0,1,2])L(x+40*i,173,x+40*i,i?179:191,i?dim:ink,1.6);
    // At rest the dot shows an initial displacement, not a measurement.
    // Compare actual ranges only after release, on the same cm scale.
    if(f)L(x-8*Math.abs(v),182,x+8*Math.abs(v),182,c,4);
    C(x+8*z,182,5,c,ink);
    if(manual&&(copies===1||f)){
      const half=4*old;
      L(x-copies*half,198,x+copies*half,198,mint,2);
      for(let i=-copies;i<=copies;i+=2)L(x+i*half,192,x+i*half,203,mint,2.5);
    }
  };
  range(126,cm,centre,mint,1);range(354,stretch,length,gold,3);
  W(126,219,"CM ↔ "+(f?2*Math.abs(cm):"—")+" cm",mint,17);
  W(354,219,"ΔL ↔ "+(f?2*Math.abs(stretch):"—")+" cm",gold,17);
  const pull=x=>tick((x-150)/10,-5,5);
  const pair=(a,g)=>[a,g,0,g?-a:a];
  const resume=values=>edition?[...values,2]:values;
  const lever=x=>[...pair(pull(x),g),1],tow=x=>resume(pair(pull(x),g));
  const left=x=>resume([tick((x-150)/5,-10,10)/2,0,0,b]);
  const rightStop=x=>resume([a,0,0,tick((x-330)/5,-10,10)/2]);
  if(!manual){
    u.tap("gear",g?"同方向の連結棒を使う":"逆向き歯車を使う",240,f?53:65,()=>
      linked?[...pair(a,1-g),1]:right==null?[a,1-g,0]:resume(pair(a,1-g)));
    if(linked){
      u.drag("lever","連動する初期位置を調節",150+10*a,f?75:109,lever);
      // Older interrupted records could already have been resumed with
      // the independent clamps. Preserve those transitions only on replay.
      if(!u.final)u.legacy("tow","2台を出発点まで引く",tow);
      else{
        u.legacy("left","左台車の出発点を固定",left);
        u.legacy("right","右台車の出発点を固定",rightStop);
      }
    }else{
      if(right==null)u.legacy("lever","連動する初期位置を調節",lever);
      u.drag("tow","2台を出発点まで引く",150+10*a,f?75:109,tow);
    }
  }else{
    u.drag("left","左台車の出発点を固定",150+10*a,52,left);
    u.drag("right","右台車の出発点を固定",330+10*b,52,rightStop);
  }
  u.btn("release","同時に放す",!f&&(a||b)?()=>edition?[a,g,1,b,edition]:[a,g,1,b]:null);
  const pass=f&&!cm&&(manual?2*Math.abs(stretch)===3*old:stretch===8);
  const note=linked?(g?"台車が近づくか離れるか見よう。中央のばねは縮めずに伸ばす。":"連結棒では2台が同方向に動く。歯車は右側の変位を反転させる。"):
    !f?"2 つの丸印は出発位置を表す。放すと、両端の間の距離が横棒で記録される。":
    cm?"重心も動いている。出発点が目盛のどちら側で、どれだけ離れているか比べよう。変位は打ち消し合う？":
    "右の定規の 1 区間は、前回の重心の振動範囲の幅。金色の棒を 3 区間分の長さと比べよう。2 台の出発位置をそれぞれの原点に近づける？　それとも遠ざける？";
  return [pass,(linked&&f?"旧版の記録 · ":"")+"CM₀ = "+cm+" cm · ΔL₀ = "+stretch+" cm"+
    (f?" · CM ↔ "+2*Math.abs(cm)+" cm · ΔL ↔ "+2*Math.abs(stretch)+" cm":"")+
    (manual?" · CM₁ ↔ "+old+" cm":""),note];
});

lab("physical-pendulum","可逆振り子",
 "同じ質量のおもりを対称に動かす。棒の質量は無視する。半径を決め、左右の支点を動かそう。離すとその支点で5周期を測る。重心からの距離を 30 cm 以上違えて、両方の周期をそろえよう。",
 "おもりが重心から遠いほど慣性モーメントは大きくなる。支点を内側に動かすと腕の長さも短くなる。2つの記録の山を比べ、どの距離で等価な振り子の長さが同じになるか調べよう。",
 [30,50,0,0],[["inertia",315,24],["hang0",202,93],["hang1",390,93]],(s,u)=>{
  const [a,b,k,m,r=40,mode=0]=s,live=u.final&&mode>=0;
  const old=q=>u.final?[...q.slice(0,4),40,-1]:q;
  if(u.final&&!live)u.archive?.("回転半径は 0.40 m。両刃から重心までの距離の差を 0.30 m 以上にし、向きを替えて周期を測り、正逆で同じ値にそろえよう。","相当長は d＋r²/d。二つの支点距離の積が回転半径の二乗なら相当長が一致する。");
  if(live){
    L(130,24,350,24,dim,3);
    for(let i of [-1,1]){
      for(let j of [20,30,40])L(240+i*2.5*j,17,240+i*2.5*j,32,gold,2);
      const x=240+i*2.5*r;
      R(x-10,13,20,22,steel,gold,3);bolt(x,24);
    }
    W(416,24,"r "+r+" cm",gold,16);
    u.drag("inertia","右のおもりを動かし左も連動させる",240+2.5*r,24,(x,y)=>{
      if(x<265||x>366||y>55)return s;
      const d=10*tick((x-240)/25,2,4);
      return d===r?s:[a,b,k,0,d,1];
    },"r "+r+" cm");
  }
  R(17,77,446,33,steel,dim);ticks(40,78,440,78,32,11,4);R(34,90,412,8,bg);
  for(const i of [-1,1])bolt(240+212*i,93,4);C(240,93,7,gold);W(240,32,"CM",gold);
  const ts=[a,b].map((v,i)=>{
    const a=240+(i?1:-1)*v*2.5;
    R(a-6,76,12,35,steel,i===k?gold:blue,2);
    P([[a,111],[a-15,135],[a+15,135]],i===k?gold:dim,2,i===k?gold:steel,true);
    W(a,56,v+" cm");
    const set=v=>{
      const f=put(s,i,5*tick((v-240)*(i?1:-1)/12.5,2,16));
      if(f[i]!==s[i])f[3]&=~(1<<i);
      return old(f);
    };
    const label=i?"右支点":"左支点";
    if(live){
      if(!mode)u.legacy("pivot"+i,label,set);
      u.drag("hang"+i,i?"右の支点を動かして逆向きに測る":"左の支点を動かして正向きに測る",a,93,(p,q)=>{
        const d=(p-240)*(i?1:-1);
        if(d<12||d>222||q<53||q>146)return s;
        return [...put(s.slice(0,2),i,5*tick(d/12.5,2,16)),i,m|(1<<i),r,1];
      },"d "+v+" cm");
    }else u.drag("pivot"+i,label,a,93,set,"d "+v+" cm");
    return tau*Math.sqrt((v+r*r/v)/980);
  });
  for(const x of [26,452])R(x-4,154,8,77,steel,dim);
  for(let j=0;j<=10;j++)L(35+40.9*j,157,35+40.9*j,227,steel,1);
  ts.forEach((v,i)=>{if(m&(1<<i))wave(35,444,175+35*i,12,6/v,0,i?blue:mint);else L(35,175+35*i,444,175+35*i,steel,1,true)});
  const turn=()=>old([a,b,1-k,m]),time=m&(1<<k)?null:()=>old([a,b,k,m|(1<<k)]);
  if(live){
    if(!mode){
      u.legacy("turn","振り子を反転",turn,"tap");
      u.legacy("time",k?"逆向きで 5 周期を計る":"正向きで 5 周期を計る",time,"btn");
    }
  }else{
    u.tap("turn","振り子を反転",240,122,turn);
    u.btn("time",k?"逆向きで 5 周期を計る":"正向きで 5 周期を計る",time);
  }
  return [m===3&&Math.abs(a-b)>=30&&Math.abs(ts[0]-ts[1])<1e-5,"T₁, T₂ = "+ts.map((v,i)=>m&(1<<i)?n(v,3)+" s":"—").join(" / "),!live?"金色の刃が支点。5 周期の平均を表示する。動かした側は再測定しよう。":m!==3?"金色が直前に測った支点。おもりを動かしたら両方とも測り直そう。":Math.abs(a-b)<30?"両側ともおもりの近くなら同じ周期になることもある。片方をおもりの内側、もう片方を外側に置いてみよう。":"支点の距離の積とおもりの半径の2乗を比べよう。どの組み合わせなら山がずっとそろう？"];
});

// The two removable masses sit on opposite halves of a horizontal rotor.
// Their radial distances alone fix the inertia. Balancing the shaft also
// requires the transverse components of the two mass moments to cancel.
function torsionPoint(i,r,d){
  const a=rad(30*d),rho=(i?1:-1)*3.25*r;
  return [119+rho*Math.cos(a),111-rho*Math.sin(a)];
}
const torsionSeats=[0,1].map(i=>{
  const slots=[];
  for(let r=5;r<=30;r+=5)for(let d=-2;d<=2;d++){
    if(r===5&&d)continue;
    slots.push([r,d,...torsionPoint(i,r,d)]);
  }
  return slots;
});
function torsionTrial([a,b,,L,p,q],old){
  const angle=d=>rad(30*d),moment=f=>(b*f(angle(q))-2*a*f(angle(p)))/3;
  const x=moment(Math.cos),y=moment(Math.sin),balanced=2*a===b&&p===q;
  const I=(2*a*a+b*b)/1e4,K=.54/L,T=tau*Math.sqrt(I/K);
  const T1=tau*Math.sqrt((2*old[0]**2+old[1]**2)/150);
  // Start both clocks at a positive-going zero crossing. Count later
  // crossings in (0,4T1], snapping only a floating-point endpoint tie.
  const raw=4*T1/T,j=Math.round(raw),cycles=Math.abs(raw-j)<1e-10?j:raw;
  const passes=Math.floor(cycles),phase=tau*(cycles-passes),delay=4*(T-T1);
  const spread=a>=2*old[0]&&b>=2*old[1];
  return {x,y,balanced,I,K,T,T1,cycles,passes,phase,delay,spread,met:balanced&&spread&&Math.abs(delay)<=.04};
}
Object.assign(kit.studio,{torsionPoint,torsionSeats,torsionTrial});

function torsionClock(s,u){
  const [a,b,,len,p,q,mode]=s,old=u.prior[0];
  const {x,y,balanced,I,K,T,T1,cycles,passes,phase,delay,spread,met}=torsionTrial(s,old);
  if(mode===1){
    // A first old command following the chapter break used the former
    // reset pose. Once either rig moves, only that rig remains active.
    u.legacy("r0","重い重り",v=>[5*tick((240-v)/30,1,6),15,0]);
    u.legacy("r1","軽い重り",v=>[15,5*tick((v-240)/30,1,6),0]);
    u.legacy("wire","ねじり線を交換",()=>[15,15,1],"tap");
    u.legacy("jaw","線の有効長を変える",(_,v)=>[15,15,0,tick((207-v)/4.5,4,36)]);
  }

  C(119,111,103,bg,dim);
  for(let j=1;j<=6;j++)C(119,111,16.25*j,"none",steel,1.5);
  for(let d=-2;d<=2;d++)L(...torsionPoint(0,30,d),...torsionPoint(1,30,d),dim,d?1:1.7);
  for(const side of torsionSeats)for(const [,,h,v] of side)C(h,v,3.3,bg,ink,1.4);
  for(const [i,r] of [a,b].entries()){
    const d=i?q:p,[h,v]=torsionPoint(i,r,d),tint=i?blue:gold;
    L(119,111,h,v,tint,3);
    C(h,v,i?9:11,steel,tint,2.5);
    if(!i)C(h,v,7,"none",gold,1.5);
    C(h,v,3,tint);
    W(i?178:61,226,(2-i)+" kg · "+r+" cm",tint);
    u.drag(i?"seatB":"seatA",i?"軽い重り":"重い重り",h,v,(X,Y)=>{
      let chosen=null,near=17;
      for(const slot of torsionSeats[i]){
        const gap=Math.hypot(X-slot[2],Y-slot[3]);
        if(gap<near){chosen=slot;near=gap;}
      }
      if(!chosen||chosen[0]===r&&chosen[1]===d)return s;
      const next=s.slice();next[i]=chosen[0];next[i+4]=chosen[1];next[6]=2;
      return next;
    });
  }
  C(119,111,6,bg,ink,1.6);
  const cx=119+3.25*x,cy=111-3.25*y;
  if(!balanced)L(119,111,cx,cy,red,2.3,true);
  C(cx,cy,4.4,red,bg,1.1);

  // Same sweep length and time base for the two event traces. A row
  // starts at zero but the release itself never adds a mark.
  R(229,7,194,226,bg,steel,8);
  W(326,23,"4T₁ = "+n(4*T1)+" s",ink,17);
  for(const h of [255,409])L(h,40,h,119,dim,1.4,true);
  for(const i of [0,1]){
    const rate=i?cycles:4,v=i?110:66,tint=i?gold:mint;
    W(242,v-9,i?"Ⅱ":"Ⅰ",tint);
    L(255,v,414,v,dim,1.8);
    C(255,v,3.1,bg,dim,1.6);
    for(let j=1;j<=Math.floor(rate);j++){
      const h=255+154*j/rate;
      L(h,v,h,v-19,tint,2.7);
      if(i)C(h,v-19,3.5,tint);
      else R(h-3.8,v-22.8,7.6,7.6,tint,"none",.5);
    }
  }
  W(326,135,"N₂ = "+n(cycles,3),gold,17);
  C(273,187,33,bg,dim);
  rim(273,187,33,0,tau,12,dim,3);
  L(273,149,273,165,mint,8);
  A(273,187,273+32*Math.sin(phase),187-32*Math.cos(phase),gold,3.4);
  C(273,187,4,steel,ink,1.6);
  W(364,174,"Δt₄ / s",ink);
  W(364,201,(delay>1e-8?"+":"")+n(delay,3),met?mint:gold,18);

  const jaw=207-4.5*len;
  L(454,40,454,207,dim,2);L(454,jaw,454,207,gold,4);
  R(440,205,28,10,steel,dim,2);
  ticks(459,45,459,189,32,-8,4);
  R(442,jaw-7,24,14,steel,gold);bolt(454,jaw);
  W(452,22,len+" cm",gold);
  u.drag("clip","線の有効長を変える",454,jaw,(h,v)=>{
    const l=tick((207-v)/4.5,4,36);
    return h>=428&&v>=30&&v<=204&&l!==len?[a,b,0,l,p,q,2]:s;
  });

  const hint=!balanced?"赤い点が重心。2個の重りを同じ直径上で軸を挟んで置き、質量と半径の積を比べよう。":
    !spread?"前の半径と比べよう。上下の印がそろっていても、両方の重りを十分に外へ移したかな？":
    met?"上下の印が一つずつそろった。重りを遠ざけて慣性モーメントが変わった分を、ねじり線の有効長でどう補ったかな？":
    !phase?"針は重なったのに下段の印は4個ではない。位相は何周した？ 4周期分の時間をもう一度比べよう。":
    delay>0?"下段の印の間隔が広い。周期を短くするには、留め具から円盤までの長さをどう変えればいい？":
    "下段の印の間隔が狭い。重りの位置は変えずに、1回の振動にかかる時間を長くしてみよう。";
  return [met,"CM = ("+n(x)+", "+n(y)+") cm · I = "+n(I,4)+" kg·m² · L = "+len+" cm · κ = "+n(K,5)+
    " N·m/rad · T₂ = "+n(T,3)+" s · "+passes+" 回同じ向きに零度を通過 · Δt₄ = "+n(delay,3)+" s",hint];
}

lab("torsion-pendulum","ねじり振り子の釣り合い","2個の重りを外側の穴に移し、それぞれ半径を2倍以上にして釣り合わせよう。留め具を動かし、変更前後の4周期分の時間差を 0.04 s 以内にする。上下の印は、開始後に最初と同じ向きに零度を通過した時刻を示す。",
 "両方の円盤が 0° から同時に同じ向きに振動を始める。上段の元の円盤が4回振動する間に、下段の新しい円盤は N₂ 回振動する。針が示すのは1周期内の位相だけ。釣り合いには軸から見た重りの方向と質量と半径の積が関わり、慣性モーメントは質量に半径の2乗を掛けて足したもの。留め具を円盤に近づけると線の有効長が短くなり、ねじり定数が大きくなる。",
 [15,15,0],[["seatA",91,127],["seatB",175,79],["clip",454,166]],(s,u)=>{
  if(u.final&&s[6])return torsionClock(s,u);
  if(u.final)u.archive?.();
  const [a,b,k,len]=s;
  const L0=len??(36/2**k),jaw=207-4.5*L0;
  const old=u.prior[0],initial=old?tau*Math.sqrt((2*old[0]**2+old[1]**2)/150):0;
  const I=(2*a*a+b*b)/1e4;
  for(let r=1;r<=3;r++)C(240,116,30*r,"none",steel,1);
  rim(240,116,91,0,tau,48,dim,4);
  for(const x of [41,439])R(x-4,103,8,26,steel,dim);
  ticks(60,108,420,108,12,-10,2);
  L(33,116,447,116,dim,7);C(240,116,11,gold);
  [a,b].forEach((r,i)=>{
    const h=240+(i?6:-6)*r;
    C(h,116,i?19:25,steel,i?blue:gold);if(!i)C(h,116,20,"none",dim);R(h-22,56,44,23,bg);R(h-25,147,50,23,bg);
    W(h,68,(2-i)+" kg");W(Math.min(h,410),159,r+" cm");
    u.drag("r"+i,i?"軽い重り":"重い重り",h,116,p=>{
      const s=i?[a,5*tick((p-240)/30,1,6),k]:[5*tick((240-p)/30,1,6),b,k];
      return len==null?s:[...s,len];
    });
  });
  R(121,192,169,12,steel,dim);L(130,198,280,198,bg,2);
  C(240+2*(b-2*a),198,6,red);L(240,182,240,217,dim,1,true);
  const K=.54/L0,T=tau*Math.sqrt(I/K);
  if(!u.final){
    L(307,178,307,221,gold,2*2**(k/4));W(382,199,"κ = "+n(K,3),gold,15);
    u.tap("wire","ねじり線を交換",307,199,()=>[a,b,(k+1)%3]);
  }else{
    u.legacy("wire","ねじり線を交換",()=>[a,b,(k+1)%3],"tap");
    L(454,31,454,207,dim,2);
    L(454,jaw,454,207,gold,3);R(440,205,28,10,steel,dim,2);
    ticks(459,45,459,189,32,-8,4);
    R(442,jaw-7,24,14,steel,gold);bolt(454,jaw);
    W(395,21,L0+" cm",gold,16);W(90,21,"T₁ = "+n(initial)+" s",mint,16);
    W(367,199,"κ = "+n(K,3),gold,15);
    u.drag("jaw","線の有効長を変える",454,jaw,(_,y)=>[a,b,k,tick((207-y)/4.5,4,36)]);
  }
  const success=len==null?I===.06&&Math.abs(T-6.28)<.01:
    a>=2*old[0]&&b>=2*old[1]&&Math.abs(T-initial)<=.01;
  return [2*a===b&&success,"CM = "+n((b-2*a)/3)+" cm · I = "+n(I,4)+" kg·m² · T = "+n(T,3)+" s"+
    (u.final?" · L = "+L0+" cm · κ = "+n(K,4):""),
    2*a!==b?"赤い点を中央へ戻そう。質量が異なるとき、半径の比はどうなる？":
    "元の線の長さ 36 cm で κ = 0.015 N·m/rad。有効長と κ は反比例し、周期は I/κ の平方根に比例する。"];
});

lab("resonance-phase-lag","位相ベクトルの復元",
 "別の駆動装置の力には未知の成分が2つある。右の探針を動かし、昔の記録から ¼ T 離れた2点を読もう。左の矢印の先で力の大きさと位相を合わせ、両方の差を 0.1 N 以内にしよう。",
 "4分の1周期離れた2つの力は、回転させた直交成分にあたる。力と変位の符号を見て、2つの値を2乗して足そう。",
 [30,0],[["heads",323,165],["force",71,80]],([p,m,h=0,X=0,Y=0,mode=0],u)=>{
  const live=u.final&&mode>=0,old=(v,q)=>u.final?[v,q,0,0,0,-1]:[v,q];
  const set=(h,k)=>old(tick(deg(Math.atan2(Math.max(0,111-k),h-116)),0,180),0);
  if(live){
    if(!mode){
      u.legacy("phase","駆動力の位相盤を回す",set);
      for(let i=0;i<2;i++)u.legacy("sample"+i,i?"¼ Tで測る":"時刻ゼロで測る",()=>old(p,m|(1<<i)),"tap");
    }
    // F(t) = X cos(ωt) − Y sin(ωt). Neither component is printed
    // on the original strip. A pair of slots turns together.
    const sample=(x,y,t)=>x*Math.cos(tau*t)-y*Math.sin(tau*t);
    const current=j=>sample(X,Y,(h+j*2)/8),record=j=>sample(-3,4,(h+j*2)/8);
    const p0=p,V=i=>263+27*i,P=(x,y)=>[119+16*x,144-16*y],x=V(h||1);
    R(12,36,214,120,steel,dim,4);
    for(let i=-6;i<=6;i++)L(...P(i,0),...P(i,6),i?dim:ink,i?1:1.6);
    for(let i=0;i<=6;i++)L(...P(-6,i),...P(6,i),i?dim:ink,i?1:1.6);
    W(119,19,"F / N",ink);W(24,172,"−6",dim,15);W(119,172,"0",ink,15);W(215,172,"6",dim,15);
    A(...P(0,0),...P(X,Y),gold,4);collar(...P(X,Y),gold);
    W(119,201,"|F| "+n(Math.hypot(X,Y))+" N",gold,16);
    W(119,223,"φ "+(X||Y?n(deg(Math.atan2(Y,X)),1)+"°":"—"),gold,16);
    groove(247,19,226,139);
    for(let j=0;j<=7;j++)L(V(j),24,V(j),155,steel,j%2?1:2);
    L(253,89,468,89,dim);
    line(74,t=>[V(7.4*t),89-32*Math.cos(7.4*tau*t/8)],blue);
    line(74,t=>[V(7.4*t),89-7*sample(X,Y,7.4*t/8)],gold);
    for(let j=0;j<2;j++){
      const a=x+54*j;
      L(a,27,a,165,mint,2,true);
      if(h)C(a,89-7*current(j),4,gold,ink);
      W(283+127*j,193,h?n(record(j))+" N":"—",mint,16);
      W(283+127*j,220,h?n(current(j))+" N":"—",gold,16);
    }
    L(x,165,x+54,165,mint,5);collar(x,165,mint);
    u.drag("heads","一対の測定窓を動かす",x,165,(p,q)=>{
      if(p<275||p>424||q<22||q>186)return [p0,m,h,X,Y,mode];
      return [p0,m,tick((p-263)/27,1,5),X,Y,1];
    },h?h+"/8 T":null);
    u.drag("force","駆動力の2つの成分を調整",...P(X,Y),(x,y)=>
      x>=11&&x<=228&&y>=31&&y<=162?[p,1,h,tick((x-119)/16,-6,6),tick((144-y)/16,0,6),1]:[p,m,h,X,Y,mode],
      "("+X+", "+Y+") N");
    return [h&&m&&[0,1].every(j=>Math.abs(current(j)-record(j))<=.1),
      (h?h+"/8 T · "+(h+2)+"/8 T":"Δt = T/4")+" · |F| "+n(Math.hypot(X,Y))+" N",
      !h?"まず右の探針を動かそう。上段が未知の力の記録、下段が再現した力だ。":
      !m?"左の1目盛りは 1 N。時間が進むと力の矢印は反時計回りに回り、横成分がその時刻の力になる。":
      "測定窓を4分の1周期と半周期の位置に置き、矢印を回した後の横成分の符号を比べよう。"];
  }
  if(u.final)u.archive?.("駆動力の振幅は5 N。変位が最大のとき−3 N、その¼ T後に−4 Nを示した。位相盤を回し、2点で測って各0.1 N以内で再現しよう。","駆動力を余弦波で表すと、最初の値が同相成分、次の値が直交成分の符号を反転したもの。最初が負なら位相差は直角を超える。");
  const a=rad(p),x=116+78*Math.cos(a),y=111-78*Math.sin(a);
  line(56,t=>[116+78*Math.cos(Math.PI*t),111-78*Math.sin(Math.PI*t)],steel,4);
  rim(116,111,88,-Math.PI,0,36,dim,6);A(30,111,211,111,dim);L(116,19,116,128,dim,1,true);A(116,111,x,y,gold,4);
  collar(116,111,gold,6);W(116,148,p+"°",gold);W(116,187,"F = 5 N");
  u.drag("phase","駆動力の位相盤を回す",x,y,set,p+"°");
  // The fine controls keep exact one-degree settings. The outer notches
  // help a hand find regular 15-degree intervals on the instrument.
  for(let j=0;j<=180;j+=15){
    const t=rad(j);
    L(116+84*Math.cos(t),111-84*Math.sin(t),116+91*Math.cos(t),111-91*Math.sin(t),ink,1.5);
  }
  u.detents("phase",(x,y)=>{
    const q=Math.atan2(Math.max(0,111-y),x-116),t=rad(15*Math.round(deg(q)/15));
    if(Math.abs(q-t)>rad(2.2)||Math.abs(Math.hypot(x-116,y-111)-78)>18)return [x,y];
    return [Math.round(116+78*Math.cos(t)),Math.round(111-78*Math.sin(t))];
  });
  groove(220,19,252,137);
  for(let j=0;j<=8;j++)L(239+27*j,31,239+27*j,151,steel,1);
  for(const y of [45,143])L(228,y,463,y,steel,1,true);
  L(230,94,463,94,steel);
  line(90,t=>[239+216*t,94-49*Math.cos(tau*t)],blue);
  line(90,t=>[239+216*t,94-49*Math.cos(tau*t+a)],gold);
  const values=[5*Math.cos(a),-5*Math.sin(a)];
  values.forEach((v,j)=>{
    const px=239+54*j;
    C(px,180,18,steel,m&(1<<j)?mint:dim);
    L(px,29,px,166,dim,1,true);if(m&(1<<j))C(px,94-9.8*v,5,mint);
    W(px,213,j?"T/4":"0",ink,15);
    u.tap("sample"+j,j?"¼ Tで測る":"時刻ゼロで測る",px,180,()=>old(p,m|(1<<j)));
    W(395,171+37*j,(m&(1<<j)?n(v,2):"—")+" N",mint);
  });
  return [m===3&&Math.abs(values[0]+3)<=.1&&Math.abs(values[1]+4)<=.1,
    "φ = "+p+"° · F = "+values.map((v,j)=>m&(1<<j)?n(v):"—").join(" / ")+" N",
    "青は変位、金色は力。位相を動かすと記録は消える。まず時刻ゼロでの正負を見て、次の値で角度を絞ろう。"];
});

// The optical gate stores the exact ten-period times, never rounded labels.
// Only the simulated instrument knows the hidden radius and local gravity.
const gateTime=cord=>10*tau*Math.sqrt((cord+5)/980);
const periodSquare=t=>(t/10)**2;
const gateSpan=(t1,t2)=>Math.abs(periodSquare(t1)-periodSquare(t2));
const ringFits=(t1,t2,span)=>t1>0&&t2>0&&Math.round(10*gateSpan(t1,t2))===span;
lab("pendulum-measure-g","カバーに隠れた球の中心",
 "糸の端から球の中心までの距離を補正。上の時間テープは2つの記録を各2周期ずつつないだもの。短い糸を調整して光ゲートを押し、5周期との差を 0.10 s 以内にしよう。",
 "小角で質量が球の中心に集中すると考えると、T² は振り子の長さに比例する。2つの T² の差で中心までの補正が消える。g を求めれば両方の時間からこの距離がわかる。上の2区間を足した時間が短い振り子の5周期の目標。",
 [95,0,0,0,0,0,0,0,0],[["edge",187,101],["reel",376,213],["compare"]],([l,a,t1,b,t2,c,test,ok,span,comparison],u)=>{
  const final=u.final,dt=gateSpan(t1,t2),calibrated=ringFits(t1,t2,span);
  const g=b?tau**2*Math.abs(a-b)/100/dt:0;
  const length=t=>100*g*periodSquare(t)/tau**2;
  const at=(s,t)=>tau**2*(s+c)/100/periodSquare(t);
  const beat=test/20,target=(t1+t2)/5,error=test/2-target;
  const retain=state=>comparison?[...state,1]:state;
  const canTime=final?!test:l!==a&&l!==b;
  const arm=1.6*l,h=24+arm,open=!!ok;
  // The shield spans the full adjustment range. Its upper edge is the
  // end of the cord. Only a common correction verified by BOTH runs opens it.
  R(8,216,121,11,steel,dim);R(17,17,10,199,steel,dim);
  R(15,18,119,10,steel,dim);bolt(22,23);
  for(const x of [17,120])bolt(x,221);
  // Show two complete swings at the measured period in a 4.2 s loop.
  // The release and catch are at an extremum, with zero angular velocity.
  const swing=clip((u.t-.5)*4.2*10/gateTime(l),-1,1);
  const angle=.09*Math.cos(tau*swing),px=81+arm*Math.sin(angle);
  for(const side of [-1,1])L(81,24,81+side*arm*.09,h,steel,1.5,true);
  L(81,24,open?81:px,h,ink,2.2);collar(81,24,gold,6);
  R(30,h-5,7,32,steel,dim);R(125,h-5,7,32,steel,dim);
  L(22,h+11,33,h+11,dim,5);
  if(open){C(81,h+8,8,gold,ink,1.4);L(69,h+8,93,h+8,bg,1.5);C(81,h+8,2,ink);}
  for(const sign of [-1,1]){
    const x=81+sign*(18+(open?16:0));
    R(x-18,h,36,23,steel,dim,3);
    for(let i=-1;i<=1;i++)L(x+6*i,h+7,x+6*i-3,h+16,bg,2);
    C(81+sign*48,h+10,3,open?mint:gold);
  }
  if(final){
    L(81,h+1.6*c,144,h+1.6*c,blue,1.7,true);
    L(144,h+1.6*c,164,46+11*c,blue,1.4);
    R(161,40,35,123,steel,dim);
    ticks(163,46,163,156,10,-17,5,ink);
    R(158,42+11*c,40,8,blue);W(183,19,"+"+c+" cm",blue,17);
    W(156,181,"L = ℓ + d",ink,15);
    u.drag("edge","球の中心まで補う",187,46+11*c,(_,y)=>{
      const p=tick((y-46)/11,0,10);
      return retain([l,a,t1,b,t2,p,p===c?test:0,p===c?ok:0,span]);
    });
  }else{
    dial(179,80,34,(t2||t1)/30);
    rim(179,80,30,0,tau,30,dim);
    if(b){
      // The watch hand shows elapsed time. Its independently rotatable
      // outer cursor records the learner's estimate of |T₁² − T₂²|.
      const angle=rad(150+24*span),x=179+42*Math.cos(angle),y=80+42*Math.sin(angle);
      rim(179,80,46,rad(150),rad(390),10,blue);
      W(145,126,"0",dim,16);W(213,126,"1",dim,16);
      collar(x,y,gold,10);
      u.drag("span","目盛り環で二乗の差を示す",x,y,(p,q)=>{
        const angle=deg(Math.atan2(q-80,p-179));
        const d=tick(((angle<90?angle+360:angle)-150)/24,0,10);
        return [l,a,t1,b,t2,c,test,ok,d];
      });
    }
    W(179,140,"10 T",gold,17);
    W(179,163,(t1?(t2||t1).toFixed(3):"—")+" s",ink,15);
  }
  groove(231,8,241,111);
  W(268,23,final?"L (cm)":"ℓ (cm)",dim,15);W(347,23,"10 T (s)",dim,15);
  W(427,23,final?"g (m/s²)":"T² (s²)",dim,15);
  L(239,35,464,35,steel,1.5);
  [[a,t1],[b,t2]].forEach(([s,t],i)=>{
    const y=50+24*i;
    W(268,y,s?s+(final?c:0):"—",i?gold:blue,18);
    W(347,y,t?t.toFixed(3):"—",ink,17);
    W(427,y,t?(final?(test||ok?at(s,t).toFixed(3):"?"):periodSquare(t).toFixed(3)):"—",ink,17);
  });
  L(239,88,464,88,steel,1.5);
  W(351,103,final?"g = "+n(g,3)+" m/s²":"|T₁² − T₂²|  "+(calibrated?"≈":"?")+"  "+(b?(span/10).toFixed(1):"—")+" s²",calibrated?mint:gold,16);
  R(237,124,231,45,steel,dim);
  C(260,146,18,bg,canTime?gold:dim);C(260,146,8,canTime?gold:dim);
  if(final&&test&&!comparison)W(375,146,"T/2 = "+beat.toFixed(3)+" s",ink,17);
  else if(!final)W(375,146,b?"g = 4π²Δℓ / Δ(T²)":"T = 2π √(L/g)",ink,17);
  else{
    // Both tape lanes share their zero and time scale. Each tooth spans
    // one full period, so a crossing in the opposite direction is not counted.
    const x=t=>296+19*t;
    for(let j=0;j<4;j++){
      const t=j<2?j*t1/10:t1/5+(j-2)*t2/10;
      R(x(t),131,19*(j<2?t1:t2)/10-2,11,j<2?blue:gold);
    }
    L(x(target),128,x(target),165,ink,1.8,true);
    L(296,156,462,156,dim,2);
    if(test)for(let j=0;j<5;j++)R(x(j*test/10),151,19*test/10-2,11,mint);
  }
  const left=final?40:75,spacing=final?1:5,count=final?24:4;
  const f=(l-left)/(count*spacing);
  rail(216,213,240,f,count);
  W(165,212,l+" cm",gold,17);W(216,187,left,dim,16);W(456,187,left+count*spacing,dim,16);
  R(206+240*f,207,20,12,steel,gold);
  u.drag("reel",final?"短い糸で拍を合わせる":"糸の長さを調整",216+240*f,213,x=>{
    const p=left+spacing*tick((x-216)*count/240,0,count);
    return retain([p,a,t1,b,t2,c,p===l?test:0,ok,span]);
  });
  const time=!canTime?null:()=>{
    if(!final)return !a?[l,l,gateTime(l),0,0,0,0,0,0]:[l,b||a,t2||t1,l,gateTime(l),0,0,0,0];
    const fits=Math.abs(length(t1)-a-c)<.5&&Math.abs(length(t2)-b-c)<.5;
    return [l,a,t1,b,t2,c,gateTime(l),Number(fits),span];
  };
  if(final){
    u.legacy("clock","振り子の長さと拍を確認",time,"tap");
    u.tap("compare","時間テープを比較",260,146,time?()=>[...time(),1]:null);
  }else u.tap("clock","光センサーで10周期を測る",260,146,time);
  const pair=(a?a+" cm → "+t1.toFixed(3)+" s":"—")+(b?" · "+b+" cm → "+t2.toFixed(3)+" s":"");
  if(!final)return [false,"糸の長さ "+l+" cm · 10T · "+pair+
    (b?" · T² = "+periodSquare(t1).toFixed(3)+" / "+periodSquare(t2).toFixed(3)+" s² · 目盛り環 "+(span/10).toFixed(1)+" s²":"")+
    (calibrated?" · 丸める前の T² で計算すると g = "+n(g,3)+" m/s²":""),"同じ球を使い、糸の長さを変えて2回測ろう。"];
  const inTime=comparison?Math.abs(error)<=.10:Math.abs(beat-.75)<=.01;
  return [open&&inTime,
    (test&&!comparison?"旧版の記録 · ":"")+"10T · "+pair+" · g = "+n(g,3)+" m/s² · 補正 "+c+" cm · 短い糸 "+l+" cm"+
    (test||ok?" · g₁ / g₂ = "+at(a,t1).toFixed(3)+" / "+at(b,t2).toFixed(3)+" m/s²":"")+
    (test&&!comparison?" · T/2 = "+beat.toFixed(3)+" s":" · 2T₁ + 2T₂ = "+target.toFixed(3)+" s")+
    (test&&comparison?" · 5T = "+(test/2).toFixed(3)+" s · Δt = "+error.toFixed(3)+" s":""),
    !test&&ok?"球の中心まで補正できた。上の青と金のテープはそれぞれ2周期。総時間を5等分すると短い振り子の周期になる。":
    !test?"振り子の長さの差を取ると、糸の端から球の中心までの距離が消える。合計時間を10で割り、L = gT² / 4π² から振り子の長さを m で求めよう。糸の長さを引くと何が残る？":
    !open?(at(a,t1)<g?"どちらの g も小さすぎる。糸の端から球の中心までの長さを十分に足したかな？":"どちらの g も大きすぎる。見積もった振り子の長さと周期から逆算した長さを比べよう。"):
    !inTime?(error>0?"下の緑のテープが長く、5周期に時間がかかりすぎた。上の総時間を5で割り、必要な振り子の長さを求めよう。":"下の緑のテープが短い。短い振り子が速すぎる。糸の長さをどう変える？"):"糸の長さを変えても同じ g が得られ、拍も合った。"];
});

lab("spring-measure-k","ばねの戻りを調べる",
 "元の長さに戻る実験から左の k を決めよう。右の軽い棒を同じばね2本でつるす。左右の穴におもりを1個ずつ掛け、3本とも同じ長さにしよう。位置を変えるたびに新しいばねで測る。",
 "弾性限度内で伸びが等しければ力も等しい。おもりを支えるのは2本のばねの合力だが、棒の傾きは力のモーメントで決まる。",
 [0,0,0,0,10,2,0],[["calibrate",75,193],["load2",257,58],["load3",362,70]],([f,p,m,b,h,w,a,mode=0,...slots],u)=>{
  // Identical specimens. Above yield the extra extension remains after unloading.
  const set=q=>2*Math.max(0,q-4),ext=4*f+set(p);
  const rig=(x,y,len,color)=>{
    R(x-37,12,74,8,steel,dim,2);bolt(x-29,16);bolt(x+29,16);
    collar(x,21,gold,5);S(x,25,x,y+len,11,11,color);
    R(x-11,y+len-3,22,6,steel,color,2);
    L(x,y+len+3,x,y+len+10,dim,2);
  };
  if(!u.final){
    const X=j=>220+32*j,Y=q=>174-3*q,y=62+3.7*ext;
    R(15,19,7,208,steel);R(9,225,134,7,dim);
    rig(61,62,3.7*ext,mint);
    R(44,y+9,34,18,steel,gold);L(49,y+14,73,y+14,gold,2);
    A(72,y,106,y,gold,2);L(25,62,110,62,dim,1,true);
    L(110,62,110,195,ink);ticks(110,62,110,195.2,36,10,4);
    for(let i=0;i<=32;i+=8)W(133,62+3.7*i,i,dim,16);
    W(122,34,"cm",ink,16);
    W(180,39,"F / N",gold,15);rail(220,39,224,f/7,7);
    W(182,213,"上限",mint,15);rail(220,213,224,b/7,7);
    for(let j=0;j<=7;j++){
      const x=X(j);
      L(x,67,x,174,steel,1);
      W(x,189,j,ink,15);
      if(m&(1<<j)){
        const c=set(j)?red:mint;
        C(x,Y(4*j+set(j)),4,c);R(x-5,Y(set(j))-2,10,4,c,"none",1);
      }
    }
    for(let j=0;j<=32;j+=8){L(220,Y(j),444,Y(j),steel,1);W(201,Y(j),j,dim,16)}
    W(171,81,"cm",dim,16);
    if(p){
      const q=Y(4*p+set(p));
      P([[220,174],[X(Math.min(p,4)),Y(4*Math.min(p,4))],[X(p),q]],gold,2);
      L(X(p),q,X(f),Y(ext),mint,2);
      C(X(p),q,4,gold);
    }
    C(X(f),Y(ext),5,ext&&f===0?red:mint,ink,1);
    collar(X(f),39,gold);collar(X(b),213,mint);
    W(X(f),16,f+" N",gold,14);
    u.trace("cycle","荷重をかける・除く",X(f),39,points=>{
      const force=x=>tick((x-220)/32,0,7);
      const end=force(points.at(-1)[0]),top=Math.max(f?p:0,...points.map(q=>force(q[0])));
      return top?[end,top,end?m:m|(1<<top),b,h,w,0]:[f,p,m,b,h,w,0];
    });
    u.drag("safe","元に戻る最大荷重",X(b),213,x=>[f,p,m,tick((x-220)/32,0,7),h,w,0],b+" N");
    return [false,(p?"↑ "+p+" N / "+(4*p+set(p))+" cm · ":"")+f+" N / "+ext+" cm · ≤ "+b+" N",""];
  }
  const rate=x=>[f,p,m,b,10+5*tick((x-270)/22,0,8),w,0,-1];
  const standard=x=>[f,p,m,b,h,tick((x-270)/11,0,16),0,-1];
  const compare=()=>[f,p,m,b,h,w,1,-1];
  if(mode>=0){
    if(!mode){
      u.legacy("rate","ばね定数",rate);
      u.legacy("standard","分銅の重さ",standard);
      u.legacy("compare","分銅を掛けて比較",compare,"btn");
    }
    // Hanging points are fifths of the half-span. Both the support
    // distances and the arms have the same horizontal projection factor.
    const D=slots.length?slots:[0,0,0,0];
    const forces=[-1,1].map(sign=>D.reduce((v,j,i)=>v+(j?(i+1)*(5+sign*j)/10:0),0));
    const lengths=forces.map(q=>4*q+set(q)),Y=j=>58+4*(lengths[0]*(5-j)+lengths[1]*(5+j))/10;
    const X=j=>320+21*j;
    rig(70,58,40,mint);
    R(55,108,30,21,steel,mint);W(70,118,"?",ink,16);
    W(129,98,"10 cm",mint,15);
    W(90,147,b+" N / "+4*b+" cm",ink,16);
    W(90,174,"k "+h+" N/m",gold,16);
    rail(24,199,136,(h-10)/40,8);collar(24+3.4*(h-10),199,gold);
    u.drag("calibrate","左のばね定数を求める",24+3.4*(h-10),199,x=>[f,p,m,b,10+5*tick((x-24)/17,0,8),w,a,1,...D],h+" N/m");
    L(171,98,455,98,mint,1.4,true);
    L(215,Y(-5),425,Y(5),ink,4);
    for(const j of [-5,5]){
      const i=j<0?0:1;
      rig(X(j),58,Y(j)-58,forces[i]>4?red:blue);
      W(X(j)+(i?26:-26),41,n(lengths[i],1),ink,15);
    }
    W(320,22,"Δx / cm",dim,15);
    for(let j=-4;j<=4;j++)C(X(j),Y(j),j?5:3,bg,j?gold:mint);
    D.forEach((j,i)=>{
      const x=j?X(j):199+76*i,y=j?Y(j)+24:205;
      if(j)L(x,Y(j),x,y,dim,2);
      R(x-16,y-10,32,20,steel,j?gold:blue,4);W(x,y+23,(i+1)+" N",ink,15);
      const move=(x,y)=>{
        const d=tick((x-320)/21,-4,4);
        if(y>185&&y<232&&x>169)return [f,p,m,b,h,w,a,1,...put(D,i,0)];
        if(!d||Math.abs(x-X(d))>18||Math.abs(y-Y(d))>30)return mode?[f,p,m,b,h,w,a,mode,...D]:[f,p,m,b,h,w,a];
        // Only one hook per half. Replacing a load returns the old one.
        return [f,p,m,b,h,w,a,1,...D.map((s,j)=>j===i?d:s*d>0?0:s)];
      };
      u.drag("load"+(i+1),(i+1)+" N",x,y,move,(i+1)+" N"+(j?" · "+(j>0?"+":"")+j:""));
    });
    const balanced=lengths.every(v=>Math.abs(v-10)<1e-7);
    return [balanced&&h===25,"k "+h+" N/m · Δx "+lengths.map(q=>n(q,1)).join(" / ")+" cm"+(balanced?" · F "+n(forces[0])+" N":""),
      forces.some(q=>q>4)?"1本が弾性限度を超えている。おもりを中心に寄せるか、軽いものに替えてみよう。":
      balanced?"棒は水平になった。さっき元の長さに戻った最大の力を、そのときの伸びを m で表した値で割ろう。":
      "まず、2本とも 10 cm 伸びる合計になるおもりを選ぼう。重い方は中心の近くと遠く、どちらに掛ける？"];
  }
  u.archive?.("さきほど元に戻った最大の荷重とそのときの伸びから k を求めます。左の新しいばねに未知のおもりが掛かっています。伸びを読み取り、同じ重さの分銅を選んで右に掛け、比べます。","荷重を取り除いても伸びが残れば、弾性限度を超えています。このばねは元に戻る範囲で F＝kx に従います。伸びはメートルに換算します。");
  const len=10,ref=a?w:0;
  rig(64,71,6*len,mint);rig(188,71,6*ref,blue);
  L(24,71,224,71,dim,1,true);
  ticks(114,71,114,167,16,16,4);L(114,71,114,167,ink);
  for(let j=0;j<=16;j+=4)W(139,71+6*j,j,ink,16);
  W(125,46,"cm",dim,16);
  R(43,140,42,34,steel,mint,6);W(64,157,"?",mint,20);
  A(74,131,112,131,mint,2);
  if(a&&w){
    R(167,80+6*ref,42,28,steel,blue,4);
    for(let j=0;j<4;j++)L(171,84+6*ref+6*j,205,84+6*ref+6*j,blue,1);
    A(177,71+6*ref,151,71+6*ref,blue,2);
  }
  W(64,204,len+" cm",mint,16);W(188,204,(a?ref:"–")+" cm",blue,16);
  R(251,11,211,47,steel,dim);W(356,34,b+" N → "+4*b+" cm",ink,17);
  W(356,82,"k = "+h+" N/m",gold);rail(270,106,176,(h-10)/40,8);collar(270+4.4*(h-10),106);
  W(356,149,"F = "+n(w/4)+" N",blue);rail(270,174,176,w/16,16);collar(270+11*w,174,blue);
  W(356,208,a?"Δx = "+(ref-len)+" cm":"?",a&&ref!==len?red:mint,16);
  u.drag("rate","ばね定数",270+4.4*(h-10),106,rate,h+" N/m");
  u.drag("standard","分銅の重さ",270+11*w,174,standard,n(w/4)+" N");
  u.btn("compare","分銅を掛けて比較",compare);
  return [!!a&&h===25&&w===len,"k "+h+" N/m · F "+n(w/4)+" N · Δx "+(a?ref-len:"?")+" cm",
    a&&ref===len?"両側の高さがそろいました。元に戻る範囲での荷重を、メートルに直した伸びで割って k を確かめます。":"同じ規格の新しいばねは、同じ力で引くと同じだけ伸びます。右の指針が低ければ、分銅が重すぎます。"];
});

// 84–107 · fluids and heat

lab("buoyancy","二つの浮きで積み荷を運ぶ",
 "左の断面積は 7 dm²、右は 9 dm²。上の棚でフックを下ろして荷を取り、反対側へ横に運ぶ。1目盛 0.25 kg。1回で喫水をそろえよう。",
 "沈む深さは押しのけた水の体積を断面積で割ったもの。同じ深さまで沈むには、排水量の比を断面積の比に合わせればよい。",
 [0,0,0,0],[["haul0",125,68,355,68]],([a,b,m,t,side],u)=>{
  const d=[(a+2)/7,(b+2)/9];
  const water=u.final?145:124,scale=u.final?29:35;
  R(16,water,448,224-water,steel);
  for(const x of [18,462])L(x,113,x,226,dim,3);
  L(18,226,462,226,dim,3);wave(16,464,water,2,6,-tau*u.t,blue);
  [a,b].forEach((v,i)=>{
    const p=125+230*i,h=water+scale*d[i],area=i?9:7,w=16*area;
    R(p-w/2,h-70,w,70,bg,mint);
    R(p-w/2-4,h-74,w+8,8,dim,steel,2);
    ticks(p-w/2+5,h,p-w/2+5,h-2*scale,10,11);
    ticks(p+w/2-5,h,p+w/2-5,h-2*scale,10,-11);
    for(let j=0;j<Math.ceil(v/2.5);j++){
      const l=p-w/2+12+j*(w-24)/4,wd=(w-24)/4-1;
      R(l,h-58,wd,12,steel,gold,1);
      R(l,h-58,wd*Math.min(1,v/2.5-j),12,gold,bg,1);
    }
    L(p-w/2,water,p+w/2,water,blue,1,true);
    W(p,h-28,area+" dm²",ink,15);W(p,215,n(v+2)+" L · "+n(10*d[i],1)+" cm");
    if(u.final){
      u.legacy("transfer"+i,i?"右の浮きからつり上げる":"左の浮きからつり上げる",t||!m?null:
        x=>Math.abs(x-(480-p))<85&&v>=m&&12-v+m<=10?[a+(i?m:-m),b+(i?-m:m),m,1]:[a,b,m,t]);
      const y=20+(side===i?m*16:0);
      R(p-27,13,54,78,steel,dim);
      ticks(p-25,20,p-25,84,16,13,4,ink);
      for(let j=1;j<=4;j++)R(p+9,21+16*(j-1),13,14,j<=m&&side===i?gold:bg,dim,2);
      L(p,19,p,y,gold,3);collar(p,y,gold);
      if(!t)u.trace("haul"+i,i?"右の棚から荷を移す":"左の棚から荷を移す",p,y,pts=>{
        // The latch closes when the cable leaves this rack. A separate
        // vertical pickup and a single bent stroke represent the same lift.
        let depth=y;
        for(let j=1;j<pts.length;j++){
          const [x,z]=pts[j],[last,h0]=pts[j-1];
          if(Math.abs(x-p)<=36)depth=z;
          else if(Math.abs(last-p)<=36)depth=h0+(z-h0)*(p+Math.sign(x-p)*36-last)/(x-last);
        }
        const load=tick((depth-20)/4,0,16)/4,[x,z]=pts.at(-1);
        const transfer=Math.abs(x-(480-p))<=67&&z<176&&load&&v>=load&&12-v+load<=10;
        return transfer?[a+(i?load:-load),b+(i?-load:load),load,1,i]:[a,b,load,0,i];
      });
    }else{
      const x=i?453:27;
      for(let j=0;j<=10;j++)L(x-6,173-j*13,x+6,173-j*13,dim);
      L(x,173,x,43,dim,2);W(p,25,v+" kg",gold);
      u.drag(i?"right":"left",i?"右に積む":"左に積む",x,173-13*v,(x,y)=>put([a,b,m,t],i,tick((173-y)/13,0,10)));
    }
  });
  if(u.final){
    L(152,44,328,44,dim,3);A(202,44,168,44,gold,2);A(278,44,312,44,gold,2);
    W(240,23,n(m)+" kg",gold,17);
    W(240,104,"× 0.25 kg",dim,15);
    if(t){
      L(125,water+scale*d[0],355,water+scale*d[1],Math.abs(d[0]-d[1])<1e-8?mint:red,2,true);
    }
    u.legacy("load","つかむ質量を設定",t?null:x=>[a,b,tick((x-116)/15.5,0,16)/4,t]);
    u.btn("restore","荷物を元に戻す",t?()=>[...(u.prior[0]||[8,4]).slice(0,2),m,0]:null);
  }
  return [t&&d[0]===d[1],"V = "+(a+b+4)+" L · ΔV = "+n(Math.abs(a-b))+" L · Δh = "+n(10*(d[0]-d[1]),1)+" cm",
    t?"荷物を元に戻して再挑戦。断面積の合計から両方が同じ深さまで沈むときの深さを求め、各浮きが押しのける水の体積を計算しよう。":"どちらが深く沈んでいる？ 棚を離れると荷重が固定される。上下で調整してから横へ移動してよい。太い方が 1 cm 沈むのに必要な排水量は？"];
});

// A rectangular jug suspended from its pouring edge. Each unit represents
// 10 mL. A depth of W*tan(a) spills a wedge, then a triangle remains.
// The free surface stays level and the jug never refills by rotating back.
function jugCapacity(a){
  const r=Math.sqrt(3)*Math.tan(rad(a))/2;
  return +(40*(r<=1?1-r/2:.5/r)).toFixed(8);
}
function overflowJug(a,kept){
  const w=80,h=160/Math.sqrt(3),depth=40*66*95/(w*h);
  const c=Math.cos(rad(a)),s=Math.sin(rad(a));
  const point=(i,j)=>[376+w*i*c-h*j*s,105+w*i*s+h*j*c];
  const bowl=[point(-1,0),point(-1,1),point(0,1),point(0,0)];
  const handle=[376+58*c,105+58*s];
  const waterAt=y=>{
    const points=[];
    for(let j=0;j<4;j++){
      const [x1,y1]=bowl[j],[x2,y2]=bowl[(j+1)%4];
      if(y1>=y)points.push([x1,y1]);
      if((y1>y&&y2<y)||(y1<y&&y2>y))points.push([x1+(x2-x1)*(y-y1)/(y2-y1),y]);
    }
    return points;
  };
  let lo=105,hi=bowl[2][1];
  for(let i=0;i<38;i++){
    const y=(lo+hi)/2,polygon=waterAt(y);
    const area=polygon.reduce((sum,[x,y],j)=>{
      const [u,v]=polygon[(j+1)%polygon.length];
      return sum+(u*y-x*v)/2;
    },0);
    if(area>kept*w*h/40)lo=y;else hi=y;
  }
  const level=Math.abs(jugCapacity(a)-kept)<1e-7?105:hi;
  const water=kept?waterAt(level):[];
  const surface=water.filter(p=>Math.abs(p[1]-level)<1e-7).sort((a,b)=>a[0]-b[0]);
  return {w,h,depth,bowl,point,handle,water,surface};
}
kit.studio.overflowJug=overflowJug;

lab("spring-scale-buoyancy","こぼれた水はどこへ？","最初に集めた水を角形容器に移した。おもりを全部沈めてから、ばねばかりの値が半分沈めたときより 1 N 小さくなるまで引き上げる。取っ手を回して余分な水を捨て、水平に戻して水の重さを今の浮力に合わせよう。g は 10 m/s²。",
 "集めた水の量は最も深く沈めたときの記録。おもりを引き上げると水面も下がる。今の浮力を決めるのは水中に残った部分の体積だ。",
 [0,0,0,0],[["block",133,142],["block",133,107],["tilt",426,134],["weigh"]],([d,a,v,f,angle,kept],u)=>{
  const jug=u.final&&angle!=null;
  if(angle==null&&(u.final||f))u.archive?.();
  const b=73+d;
  // The tank is wider than the block. Once water spills, lifting
  // the block leaves an unfilled volume above the lowered waterline.
  const q=clip((184*(d-20)-66*v)/(184-66),0,40),g=d===132?0:8-q/10;
  const drop=(v-q)*66/184;
  tank(42,91,184,114,112-drop);
  R(34,11,9,205,steel,dim);L(39,13,146,13,dim,6);bolt(39,13);
  R(27,206,208,11,steel,dim);
  const end=21+g;S(133,14,133,end,4,5,dim);L(133,end,133,b-40,ink);
  R(100,b-40,66,40,steel,gold);
  for(const x of [107,159]){bolt(x,b-33);bolt(x,b-7)}
  L(52,93+drop,218,93+drop,blue,1.6,true);
  if(a)lamp(75,28,mint);
  // The marks refer to the block's lower edge, with a full tank.
  for(let i=0;i<=4;i++){
    const y=93+10*i;
    L(174,y,184,y,ink,1.4);
    if(i%2===0)W(201,y,String(i*100),ink,12);
  }
  W(201,78,"mL",dim,12);
  if(jug){
    const {point,handle,bowl,water,surface}=overflowJug(angle,kept),lost=v-kept;
    const spout=v<40?319:245;
    L(226,94,spout,101,dim,6);L(226,94,spout,101,bg,2);
    R(286,200,100,24,steel,dim);
    C(373,212,5,f?mint:dim);W(330,212,f?n(kept/10)+" N":"— N",ink,14);
    tank(385,160,68,40,40*lost/26);
    W(419,212,n(lost*10,1)+" mL",blue,12);
    P(water,blue,1,steel,true);P(bowl,dim,3);
    L(...surface[0],...surface.at(-1),blue,2.4);
    for(let j=1;j<8;j++)L(...point(-1,j/8),...point(j%2?-.92:-.84,j/8),ink,1.3);
    L(376,105,...handle,v===40?gold:dim,4);bolt(376,105,5);
    rim(376,105,69,0,rad(60),12,dim,3);
    C(...handle,7,v===40?gold:dim,ink);
    W(266,19,"W = 8 N");W(398,19,n(kept*10,1)+" mL",blue);
    W(431,77,angle+"°",dim);
    // Once the waterline has receded the old immersion marks no longer
    // apply. Snap to the measured 1 N intervals at their new depths.
    const depth=t=>20+(t>=v?t:(118*t+66*v)/184);
    const steps=[0,10,20,30,40].map(depth);
    u.drag("block","物体を上下",133,b-20,(x,y)=>{
      const target=tick(y-53,0,132),k=steps.find(t=>Math.round(t)===target)??target;
      const total=Math.max(v,clip(k-20,0,40));
      return [k,a,total,0,angle,kept+(total-v)];
    });
    u.detents("block",(x,y)=>{
      const stop=steps.map(t=>Math.round(53+t)).find(t=>Math.abs(y-t)<=2);
      return [x,stop??y];
    });
    if(v===40){
      u.drag("tilt","取っ手を回して水を捨てる",...handle,(x,y)=>{
        const angle=5*tick(deg(Math.atan2(y-105,x-376))/5,0,12);
        return [d,a,v,0,angle,Math.min(kept,jugCapacity(angle))];
      },angle+"° · "+n(kept*10,1)+" mL");
    }
    u.btn("weigh","水平に戻して水を量る",v===40?()=>[d,a,v,1,0,kept]:null);
    const correct=Math.abs(q-30)<.01&&kept===30,ready=v===40&&d<132;
    const hint=d===132?"底に着くと糸と水に加えて底もおもりを支える。少し引き上げよう。":
      !ready?"まずおもりを全部水に沈めよう。取っ手はいつから動かせる？":
      kept<30?"水を捨てすぎた。容器を戻すと水も戻るかな？ 水を捨てる前まで操作を戻してもう一度。":
      Math.abs(q-30)>=.01?"半分沈めたときは 6 N。引き上げると水面も下がるので、ばねばかりの値を見よう。":
      kept>30?"空気中の重さから、ばねばかりの値を引くと、残す水の重さが分かる。取っ手を下げて少しずつ捨てよう。":
      "水平に戻してから、水の重さとばねばかりの値の減少分を比べよう。";
    return [ready&&correct&&!!f&&!angle,"T = "+n(g)+" N · "+(f?n(kept/10)+" N":n(kept*10,1)+" mL"),hint];
  }
  tank(292,121,90,84,1.7*v);
  R(282,206,111,19,steel,dim);
  C(376,215,5,f?mint:dim);ticks(381,205,381,137,8,-10,2);
  L(226,94,301,111,dim,7);L(226,94,301,111,bg,3);
  W(354,51,"W = "+(a||(!u.final?8:"?"))+" N");W(352,88,v*10+" mL",blue);
  u.drag("block","物体を上下",133,b-20,(x,y)=>{const k=tick(y-53,0,132);return [k,a,Math.max(v,clip(k-20,0,40)),0]});
  u.detents("block",(x,y)=>{
    const mark=73+10*tick((y-73)/10,0,4);
    return [x,mark-73>=v&&Math.abs(y-mark)<=2?mark:y];
  });
  u.btn("air","空気中の重さを記録",q===0?()=>[d,g,v,0]:null);
  if(u.final)u.btn("water","排水を量る",()=>[d,a,v,1]);
  else{
    u.legacy("water","排水を量る",()=>[d,a,v,1],"btn");
    u.btn("catchCup","水を量り値を記録",()=>[d,8,v,1,0,v]);
  }
  return [!!f&&a===8&&q===40&&Math.abs(a-g-v/10)<.01,"T = "+n(g)+" N · "+(f?v/10+" N":"?"),d===132?"底が物体を支えている。少し引き上げよう。":"空気中との重さの差を集めた水の重さと比べよう。"];
});

lab("bernoulli","流速計をつなぎ直す",
 "流量が変わった。二連プローブから線を引き、同じ区間の2つの孔に順に触れる。先に触れた孔が正端子。動圧と断面積の比から、もう一方の区間の流速を求め、針を合わせよう。水の密度は 1000 kg/m³。",
 "同じ断面のよどみ圧と側孔の静圧の差が動圧。絞りで速さが2倍になると動圧は4倍になる。",
 [-1,-1,0],[["probe",329,162,404,134],["speed",394,21]],([a,b,k,mode=0],u)=>{
  // A second, uncalibrated pump setting. Reversing the reference
  // hoses in the previous observation selects the lower setting.
  const fast=u.prior[1]?.[0]!==3,live=u.final&&mode>=0;
  if(u.final&&mode<0)u.archive?.("狭い断面で動圧を測る。2本の管をつなぎ、圧力差から流速を求めて右上の目盛りに印を付けよう。水の密度は1000 kg/m³。",null,null);
  if(live&&!mode)a=b=-1;
  for(let d of [-1,1])P([[22,162+d*56],[173,162+d*56],[268,162+d*28],[460,162+d*28]],blue,3);
  for(const [x,h] of [[27,56],[171,56],[269,28],[452,28]]){
    R(x-4,156-h,8,12+2*h,steel,dim,1);bolt(x,162-h);bolt(x,162+h);
  }
  for(let j=0;j<3;j++)for(let i=0;i<7;i++){
    const s=((i+u.t)/7)%1,x=32+420*s,w=clip((x-173)/95,0,1);
    L(x,162+(j-1)*(37-18*w),x+6+6*w,162+(j-1)*(37-18*w),blue,1.5);
  }
  groove(9,12,120,46);
  A(23,162,56,162,mint);A(198,163,268,163,mint);
  const ports=[[89,162],[145,106],[329,162],[404,134]],p=live?(fast?[30,25.5,30,12]:[30,29.5,30,28]):[30,28,30,22];
  ports.forEach(([x,y],i)=>{
    if(i%2===0)P([[x-22,y],[x,y],[x,y-18]],gold,4);
    C(x,y,13,steel,dim);
    W(x,207,i%2?"p":"p₀",ink,15);
  });
  [a,b].forEach((j,i)=>{
    const q=166+98*i,[x,y]=j<0?[q,72]:ports[j];
    collar(q,37,i?blue:red);
    line(21,r=>[q+(x-q)*r,37+(y-37)*r+14*Math.sin(Math.PI*r)],i?blue:red,3);W(q,21,i?"−":"+",i?blue:red,22);
    const attach=(h,l)=>{
      const r=ports.findIndex(([x,y])=>Math.hypot(h-x,l-y)<32);
      const [p,q]=!mode&&live?u.prior[1]||[-1,-1]:[a,b];
      const next=i?[p,r===p?-1:r,k]:[r===q?-1:r,q,k];
      return u.final?[...next,-1]:next;
    };
    if(live)u.legacy("lead"+i,i?"負側の管をつなぐ":"正側の管をつなぐ",attach);
    else u.drag("lead"+i,i?"負側の管をつなぐ":"正側の管をつなぐ",x,y,attach,(i?"− ":"+ ")+(["A₁ p₀","A₁ p","A₂ p₀","A₂ p"][j]??"—"));
  });
  if(live){
    const x=235,y=115;
    P([[166,68],[x,y],[264,68]],steel,5);collar(x,y,gold,10);
    u.trace("probe","二連プローブで2つの孔をなぞる",x,y,pts=>{
      const hit=[];
      for(let i=1;i<pts.length;i++){
        const [x,y]=pts[i-1],[h,l]=pts[i],dx=h-x,dy=l-y;
        const touches=[];
        ports.forEach(([px,py],j)=>{
          const t=clip(((px-x)*dx+(py-y)*dy)/(dx*dx+dy*dy||1),0,1);
          if(Math.hypot(x+t*dx-px,y+t*dy-py)<=23&&!hit.includes(j))touches.push([t,j]);
        });
        for(const [,j]of touches.sort((a,b)=>a[0]-b[0]))hit.push(j);
      }
      return [hit[0]??-1,hit[1]??-1,k,1];
    });
  }
  const dp=a<0||b<0?null:p[a]-p[b];
  W(63,35,(dp===null?"—":dp)+" kPa",mint);
  if(u.final){
    const xy=t=>[394-56*Math.cos(t*Math.PI/6),77-56*Math.sin(t*Math.PI/6)];
    line(32,t=>xy(6*t),steel,4);
    for(let i=0;i<=6;i++)C(...xy(i),i%3?3:4,i%3?dim:ink);
    W(319,91,"0",ink,15);W(466,93,"6",ink,15);
    collar(394,77);W(394,97,k+" m/s");A(394,77,...xy(k),gold);
    u.drag("speed",mode<0?"狭い側の流速に合わせる":"もう一方の流速を示す",...xy(k),
      (x,y)=>[a,b,tick(6*Math.atan2(Math.max(0,77-y),394-x)/Math.PI,0,6),mode],"v = "+k+" m/s");
    if(live){
      const wide=a+b===1,paired=dp!==null&&(wide||a+b===5);
      const target=(fast?3:1)*(wide?2:1);
      const label=!paired?"?":wide?"v₂":"v₁";
      W(63,84,"A₁",ink);W(436,115,"A₂",ink);
      return [paired&&k===target,"Δp = "+(dp===null?"?":dp)+" kPa · "+label+" = "+k+" m/s",
        dp===null?"2本の管の間にある丸い先端から、同じ区間の p₀ と p を順になぞろう。":
        !paired?"2つの孔は別の区間にある。局所の動圧を測るには、同じ区間で流れに向いた孔と側孔を比べる。":
        dp<0?"負号は配管の順序による。差圧の大きさからその場所の速さを求め、流量保存を使ってもう一方に換算しよう。":
        "まず差圧を Pa に直す。動圧は速さの2乗に比例する。絞り部の断面積は半分。どちらが速い？"];
    }
  }
  return [a===2&&b===3&&k===4,"Δp = "+(dp===null?"?":dp)+" kPa"+(u.final?" · v = "+k+" m/s":""),
    a===2&&b===3?"kPaをPaに直す。動圧は密度と速さの2乗の積の半分だ。":"狭い断面の内側で全圧、壁の孔で静圧を測る。高いほうを考えよう。"];
});

lab("gas","粒子の圧力配分","左の4粒子を2組に分けた。A、B の速度の矢印を動かし、両組の運動エネルギーを 5 対 3 にしよう。左右の部屋で、縦の壁も横の壁も平均の圧力をそろえる。",
 "粒子同士の衝突を無視し、壁では完全弾性反射する。壁を比べるときは各粒子の横、縦の速度成分を別々に2乗して足す。運動エネルギーの合計が同じでも両方向の圧力は同じとは限らない。",
 [6,300,0],[["pair0",327,71],["pair1",398,71]],([m,T,g,Ty=T,mode=0,...parts],u)=>{
  const speed=Math.sqrt(T/300),tip=56+225*speed,ratio=m*T/(12-m)/300;
  const setTemp=x=>{const v=300+50*tick((x-44)/24,0,12);return u.final?[m,v,g,v,-1]:[m,v,g]};
  const live=u.final&&mode>=0,D=parts.length?parts:[1,1,1,1];
  if(!live||!mode)u.legacy("heat","左室の温度",setTemp);
  if(u.final){
    // Independent velocity components for specular wall collisions, without
    // intermolecular relaxation. T and Ty encode the second moments.
    const ry=Math.sqrt(Ty/300),F=t=>210*(Math.sqrt(t/300)-1);
    const x=286+F(T),y=196-F(Ty),up=m*Ty/(12-m)/300;
    for(let i=0;i<2;i++){
      const cx=22+105*i,count=i?12-m:m,vx=i?1:speed,vy=i?1:ry;
      R(cx,41,95,103,bg,steel,5);
      W(cx+47,22,(i?"N₂ = ":"N₁ = ")+count,i?mint:gold,17);
      for(let j=0;j<count;j++){
        const f=t=>1-2*Math.abs(t-Math.floor(t)-.5),a=live&&!i?Math.sqrt(D[j<2?0:2]):vx,b=live&&!i?Math.sqrt(D[j<2?1:3]):vy;
        const px=cx+8+79*f(.37*j+.8*a*u.t),py=49+87*f(.59*j+.7*b*u.t+.13);
        C(px,py,5,i?mint:live&&j>1?blue:gold,bg);
      }
      L(cx+95,43,cx+95,142,gold,4);L(cx+2,42,cx+93,42,blue,4);
      A(cx+26,117,cx+26+28*vx,117,gold,3);A(cx+26,117,cx+26,117-28*vy,blue,3);
    }
    W(119,175,"p₁ₓ / p₂ₓ = "+n(ratio,3),gold,17);
    W(119,209,"p₁ᵧ / p₂ᵧ = "+n(up,3),blue,17);
    const temp=d=>300+50*tick(6*((1+d/210)**2-1),0,12);
    const components=(a,b)=>{
      const moved=a>=263&&a<=463&&b>=19&&b<=219;
      return [m,moved?temp(a-286):T,g,moved?temp(196-b):Ty,-1];
    };
    if(live){
      if(!mode)u.legacy("components","速度の 2 成分を調整",components);
      const energy=[D[0]+D[1],D[2]+D[3]];
      for(const i of [0,1]){
        const l=262+104*i,c=i?blue:gold,u0=D[2*i],v=D[2*i+1],t=j=>38*Math.sqrt(j);
        const x=l+t(u0),y=125-t(v);
        W(l+38,21,i?"B":"A",c);
        R(l-10,39,96,96,steel,dim);
        for(let j=0;j<=4;j++){
          L(l+t(j),49,l+t(j),125,j?dim:ink,1);
          L(l,125-t(j),l+76,125-t(j),j?dim:ink,1);
        }
        A(l,125,x,y,c,3);collar(x,y,c,6);
        W(l+38,155,"vₓ² "+u0,c,15);W(l+38,178,"vᵧ² "+v,c,15);
        const edit=(x,y)=>{
          if(x<l-14||x>l+90||y<35||y>139)return mode?[m,T,g,Ty,mode,...D]:[m,T,g];
          const w=d=>tick((Math.max(0,d)/38)**2,0,4),s=D.slice();
          s[2*i]=w(x-l);s[2*i+1]=w(125-y);
          return [m,150*(s[0]+s[2]),g,150*(s[1]+s[3]),1,...s];
        };
        u.drag("pair"+i,i?"B 組の速度を調整":"A 組の速度を調整",x,y,edit,"v² "+u0+" + "+v);
      }
      W(352,212,"Eᴀ ∶ Eʙ = "+energy[0]+" ∶ "+energy[1],ink,16);
      const equal=m*T===(12-m)*300&&m*Ty===(12-m)*300;
      return [equal&&energy[0]*3===energy[1]*5,
        "N "+m+" / "+(12-m)+" · pₓ ×"+n(ratio)+" · pᵧ ×"+n(up),
        equal?"両方向の圧力はそろった。エネルギーの配分を変えるには、同じ方向の速さの2乗を片方からもう片方へ移してみよう。":
        "右の部屋の各方向の速さを 1 とする。まず同じ方向の2乗の和で粒子数の差を補い、次に両組の運動エネルギーを比べよう。"];
    }
    u.archive?.("分子は壁とのみ完全弾性衝突します。速度盤の金色の点で左室の水平方向と鉛直方向の二乗平均平方根速度を調整し、両室の縦壁と横壁の圧力をそれぞれ等しくしよう。","縦壁の圧力は水平速度の二乗平均、横壁の圧力は鉛直速度の二乗平均で決まります。体積と気体の種類が同じなら、粒子数が半分になると各成分の二乗平均平方根速度を √2 倍にする必要があります。");
    R(269,24,188,188,"#11283d",steel,8);
    for(let j=0;j<=12;j++){
      const d=F(300+50*j);
      L(286+d,196,286+d,202,dim,1.5);
      L(280,196-d,286,196-d,dim,1.5);
      if(j%3===0){
        L(286+d,42,286+d,196,steel,1.3,true);
        L(286,196-d,440,196-d,steel,1.3,true);
      }
    }
    L(x,196,x,y,gold,2);L(286,y,x,y,blue,2);
    C(x,196,4,gold);C(286,y,4,blue);C(x,y,7,gold,ink);
    W(362,12,"vᵧ × "+n(ry,3),blue,17);
    W(362,224,"vₓ × "+n(speed,3),gold,17);
    u.drag("components","速度の 2 成分を調整",x,y,components,n(speed)+" / "+n(ry));
    const sameX=m*T===(12-m)*300,sameY=m*Ty===(12-m)*300;
    return [!g&&m<6&&sameX&&sameY,"N = "+m+" / "+(12-m)+" · p₁/p₂ = "+n(ratio,3)+" (x) / "+n(up,3)+" (y)",
      sameX&&!sameY?"縦壁はつり合っています。水平速度を変えずに金色の点を動かすにはどの方向かな？":sameY&&!sameX?"横壁はつり合っています。水平速度だけを変えると、どの壁に影響するかな？":"縦壁は水平成分、横壁は鉛直成分で決まります。速い分子ほど衝突の頻度も、1 回の衝突で壁に伝わる運動量も増えます。"];
  }
  const left=()=>[m-1,T,g],right=()=>[m+1,T,g];
  const out=g&&m>1,back=g&&m<11;
  R(32,15,416,111,bg,blue);
  for(const x of [38,442]){R(x-5,14,10,113,steel,dim);bolt(x,24);bolt(x,116)}
  R(231,15,18,g?39:111,steel,dim);R(231,96,18,30,steel,dim);
  if(g){L(236,54,236,96,mint,1.6,true);L(244,54,244,96,mint,1.6,true)}
  R(218,18,44,16,g?mint:dim,steel);
  for(let i=0;i<12;i++){
    const hot=i<m,j=hot?i:i-m,f=hot?speed:1,c=hot?gold:mint;
    const near=hot?out&&i===m-1:back&&i===11;
    const a=3*i+tau*u.t;
    const x=near?(hot?200:280):(hot?68:309)+32*(j%4)+5*f*Math.cos(a);
    const y=near?75:34+32*Math.floor(j/4)+4*f*Math.sin(a);
    if(!near)A(x,y,x-12*f*Math.sin(a),y+12*f*Math.cos(a),c,1.6);
    C(x,y,near?13:5,c,bg);
  }
  S(57,117,217,117,14,4,T>300?red:gold);
  W(126,143,T+" K · "+n(speed,3)+"×",gold,17);W(357,143,"300 K · 1×",mint,17);
  W(27,176,"v₁",gold,18);W(27,218,"v₂",mint,18);
  L(56,164,56,227,dim,2);L(281,159,281,227,dim,1.5,true);
  for(let i=0;i<=12;i++){
    const x=56+225*Math.sqrt(1+i/6);
    L(x,184,x,i%3?190:195,dim,1.6);
  }
  A(56,176,tip,176,gold,5);C(tip,176,8,gold);
  A(56,218,281,218,mint,5);W(379,216,"p₁/p₂ = "+n(ratio,3),ink,17);
  u.legacy("send","右へ1個移す",out?left:null,"btn");
  u.legacy("receive","左へ1個移す",back?right:null,"btn");
  u.drag("rms","左室の二乗平均平方根速度",tip,176,(x,y)=>
    x<258||x>467||Math.abs(y-176)>28?[m,T,g]:[m,300+50*tick(6*(((x-56)/225)**2-1),0,12),g],"× "+n(speed));
  u.tap("gate","ゲート開閉",240,26,()=>[m,T,1-g]);
  const transit=(dir,move)=>points=>{
    const [x,y]=points.at(-1);
    return y>16&&y<126&&(x-240)*dir>=25&&u.trail(points,240,75,19)?move():[m,T,g];
  };
  if(out)u.trace("crossR","ゲートを通って右室へ",200,75,transit(1,left));
  if(back)u.trace("crossL","ゲートを通って左室へ",280,75,transit(-1,right));
  return [false,"N = "+m+" / "+(12-m)+" · p₁/p₂ = "+n(ratio,3),""];
});

lab("gas-laws","二段階のピストン操作",
 "まずピストンを引き等温膨張させる。右の熱源を選びピストンの5段のどこかまで引く。挿した段数の 750 K の熱板がつながり体積が固定される。平衡後の圧力を前の値（±2 kPa）に戻そう。",
 "気体の定積熱容量は C。熱源には板1枚の熱容量を表示する。板同士は断熱され、接続した板だけが気体に熱を渡す。元の圧力に戻すには体積と絶対温度を同じ倍率で増やす。",
 [4,300,4,0],[["pull",218,60],["predictT",180,106],["heat1",218,34]],([v,T,a,p0,cell,estimate,pieces=0,forecastT],u)=>{
  if(!u.final||cell!=null){
    const p=4*T/(3*v),origin=u.prior[0]?.[0]??4,target=400/origin;
    const X=q=>56+72*q,b=X(v),Y=r=>222-.2*r,volume=x=>tick((x-56)/18,3,16)/4;
    const point=r=>Y(Math.min(550,r)),state=cell==null?[v,T,a,p0]:[v,T,a,p0,cell,estimate,pieces,...forecastT===undefined?[]:[forecastT]];
    // Recordings from before the forecast have no eighth element. Their
    // legacy ram and cartridge commands keep that shape and still replay.
    // A live pull or cartridge always has the element, so it needs a forecast.
    // A new volume or a cooled gas needs a fresh temperature forecast.
    const change=x=>[volume(x),300,a,0,0,estimate,0,0];
    const forecastX=K=>105+(K-300)/2;
    R(55,32,290,54,bg,dim);R(56,33,b-56,52,steel);
    L(b,60,364,60,dim,6);R(360,47,9,26,steel,gold);
    for(let j=0;j<12;j++)C(68+(b-87)*(j%4)/3,43+15*Math.floor(j/4)+3*Math.sin(j+tau*u.t),3.6,T>300?gold:blue);
    for(const h of [30,86])R(48,h,305,5,steel,dim);
    R(b-7,30,14,60,p0?gold:mint);bolt(b,39);bolt(b,80);
    W(65,16,v+" L",mint,16);W(u.final?423:325,u.final?11:16,T+" K",ink,16);
    S(57,96,342,96,20,3,T>300?red:gold);
    for(let j=3;j<=16;j++){
      const x=X(j/4);
      L(x,113,x,214,steel,1.3);
      if(j%4===0)W(x,228,j/4+"",dim,15);
    }
    for(const r of [100,200,300,400,500]){
      L(104,Y(r),351,Y(r),steel,1.5);W(78,Y(r),r,dim,15);
    }
    W(33,159,"kPa",dim,14);W(75,228,"L",dim,14);
    if(!u.final){
      // One placement expresses both the chosen volume and the prediction.
      // Reveal the cylinder reading, not the whole isotherm, after a guess.
      const guess=estimate??100,diff=p-guess;
      L(b,100,b,point(p),mint,1.6,true);
      C(b,point(p),6,mint,ink);C(b,Y(guess),9,"none",gold,2);
      R(383,108,83,99,bg,dim);
      W(424,125,"P?",gold,15);W(424,145,guess,gold,17);
      W(424,168,"P",mint,15);W(424,188,n(p,1),mint,17);
      u.legacy("piston","ピストンを動かす",x=>[tick((x-56)/36,2,8)/2,T,a,0]);
      u.legacy("iso","等温線に沿ってピストンを動かす",(x,y)=>{
        const q=volume(x);
        return Math.abs(X(q)-x)<=10&&Math.abs(y-233+40/q)<=25?[q,T,a,0]:[v,T,a,0];
      });
      u.drag("forecast","グラフで体積と圧力を予測",b,Y(guess),(x,y)=>{
        if(x<93||x>359||y<103||y>224)return state;
        return [volume(x),T,a,0,0,10*tick((222-y)/2,10,55)];
      },v+" L · P? "+guess+" kPa");
      // The P scale has a 10 kPa division every two drawing units.
      // Round to a division before converting to an integer transcript.
      u.detents("forecast",(x,y)=>[x,y>111&&y<203?2*Math.round(y/2):y]);
      return [false,v+" L · 300 K · P? = "+guess+" kPa · P = "+n(p,1)+" kPa · ΔP = "+n(diff,1)+" kPa",""];
    }
    line(65,t=>[X(.75+3.25*t),Y(400/(.75+3.25*t))],blue,2);
    L(105,Y(target),351,Y(target),violet,1.7,true);C(X(origin),Y(target),5,violet,ink);
    if(p0)A(b,Y(p0),b,point(p),gold,3);
    if(p>550)A(b,128,b,108,red,3);
    C(b,point(p),6,p0?gold:mint,ink);
    // The five insulated contacts are independent. The plunger connects
    // only the plates above its tip. Gas plus connected plates exchange heat
    // at fixed volume with no work or heat supplied from outside.
    R(b-14,24,28,72,bg,gold);
    const caps=[.2,.5,2],labels=["C/5","C/2","2C"];
    for(let i=0;i<5;i++)R(b-10,28+14*i,20,10,i<pieces?gold:steel,dim,1);
    W(210,15,p0?pieces+" × "+labels[cell-1]:"5 × 750 K",gold,15);
    u.drag("pull","等温でピストンを引く",b,60,p0?null:change,v+" L");
    u.legacy("ram","等温でピストンを引く",p0?null:x=>[volume(x),300,a,0,0,estimate]);
    // The forecast comes before the cartridge is inserted. Its scale is
    // 10 K per detent, from 300 K to 790 K, at 2 K per drawing unit.
    if(v>origin){
      L(105,106,351,106,steel,2);
      for(let K=300;K<=800;K+=100)L(forecastX(K),102,forecastX(K),110,dim,1.2);
      C(forecastX(forecastT||300),106,6,forecastT?gold:"none",forecastT?ink:dim,1.6);
      u.drag("predictT","平衡温度を予測",forecastX(forecastT||300),106,p0?null:(x,y)=>{
        if(y<96||y>116||forecastT===undefined)return state;
        return [v,T,a,p0,cell,estimate,pieces,300+10*tick((x-105)/5,0,49)];
      },forecastT?forecastT+" K":"");
    }
    for(const [i,c]of caps.entries()){
      const x=422,y=37+74*i;
      R(x-37,y-17,74,36,bg,steel);
      W(x,y+33,labels[i],gold,16);
      for(let j=-2;j<=2;j++){
        const z=x+j*12;
        R(z-5,y-13,10,26,cell===i+1&&j+3<=pieces?steel:red,ink,1);
        L(z,y+13,z,y+17,gold,3);
      }
      const insert=(x,y,keep)=>{
        if(Math.abs(x-b)>39||y<26||y>97)return state;
        const count=tick((y-20)/14,1,5),r=c*count;
        const next=[v,(300+750*r)/(1+r),v,p,i+1,estimate,count];
        return keep?[...next,forecastT]:next;
      };
      u.drag("heat"+i,"熱源を挿入 "+labels[i],x,y,p0?null:(x,y)=>forecastT===undefined?state:insert(x,y,true));
      u.legacy("cell"+i,"熱源を挿入 "+labels[i],p0?null:(x,y)=>forecastT===undefined?insert(x,y,false):state);
    }
    u.btn("cool","ピンを抜いて冷やす",p0?()=>forecastT===undefined?[v,300,a,0,0,estimate]:[v,300,a,0,0,estimate,0,0]:null);
    const restored=!!p0&&v>origin&&Math.abs(p-target)<=2;
    // A saved route that skips the forecast cannot win. The forecast is the
    // final temperature, read on the scale at 10 K resolution.
    const hit=restored&&(forecastT===undefined||forecastT>0&&Math.abs(forecastT-T)<=10);
    return [hit,"P₁ = "+n(target,1)+" kPa · "+v+" L · "+T+" K · P = "+n(p,1)+" kPa"+" · Cᵥ = C"+(p0?" · "+pieces+" × "+labels[cell-1]:"")+(forecastT>0?" · T? = "+forecastT+" K":""),
      v<=origin?"紫の点から等温膨張を始める。加熱中は熱源がピストンを固定するので、先に体積を増やそう。":
      !p0&&forecastT===0?"まずシリンダー下の温度目盛りで予測しよう。体積を大きくしたあと、圧力が P₁ に戻るには何 K まで上げればよいか。":
      !p0?"気体の定積熱容量は C。右に板1枚の熱容量を表示する。金色の溝に上から1～5枚を接続する。エネルギー保存から平衡温度を予測しよう。":
      hit?"紫と金の点が同じ高さにある。熱源を変えたら、ピストンはどこで止める？":
      restored?"実際の平衡温度が予測と違います。ピンを抜いて冷やし、予測し直そう。":
      p>target?"圧力が高すぎる。ピンを抜いて冷やし、体積を増やすか熱容量の小さい熱源を試そう。":
      "圧力が低すぎる。熱源を変えないなら体積はどちらに変える？ ピンを抜いて冷やし、もう一度試そう。"];
  }
  // A V11 recording carries no thermal cartridge. Its original latch and
  // adjustable bath remain available while that experiment is open.
  const p=4*T/(3*v),X=q=>56+72*q,Y=r=>233-.1*r,b=X(v);
  R(56,54,288,75,bg,dim);R(56,54,b-56,75,steel);
  L(b,91,364,91,dim,7);R(360,78,10,26,steel,gold);
  R(b-7,46,14,90,p0?gold:mint);bolt(b,65);bolt(b,119);
  for(const h of [48,128]){R(45,h,310,6,steel,dim);for(const x of [51,349])bolt(x,h+3)}
  for(let j=0;j<12;j++)C(65+(b-75)*(j%4)/3,67+24*Math.floor(j/4)+5*Math.sin(j+tau*u.t),4,T>300?gold:blue);
  S(57,139,342,139,20,4,T>300?red:gold);
  R(405,44,12,150,steel,dim);ticks(418,185,418,50,6,13,2);
  L(411,185-.9*(T-300),411,185,red,5);C(411,186,8,red);W(414,216,T+" K",ink,17);
  W(63,24,v+" L",mint,18);
  W(28,188,"kPa",dim,16);
  for(const r of [100,300,500,700]){
    L(103,Y(r),357,Y(r),steel,1.3,true);
    W(68,Y(r),r,dim,16);
  }
  for(let j=3;j<=16;j++){
    const q=j/4,x=X(q),y=Y(400/q);
    L(x,148,x,224,steel,1.3);
    C(x,y,4,blue,bg);
  }
  line(70,r=>[X(.75+3.25*r),Y(400/(.75+3.25*r))],blue,2.6);
  L(b,135,b,Y(p),p0?gold:mint,1.8,true);
  if(p0){
    C(b,Y(p0),5,gold,bg);
    A(b,Y(p0),b,Y(p),gold,4);
  }
  C(b,Y(p),7,p0?gold:mint,ink,2);
  const volume=x=>tick((x-56)/18,3,16)/4;
  const old=x=>tick((x-56)/36,2,8)/2;
  u.legacy("piston","ピストンを動かす",p0?null:x=>[old(x),T,a,0]);
  u.drag("iso","等温線に沿ってピストンを動かす",b,Y(p),p0?null:(x,y)=>{
    const q=volume(x);
    return Math.abs(X(q)-x)<=10&&Math.abs(y-Y(400/q))<=25?[q,T,a,0]:[v,T,a,0];
  });
  if(u.final){
    rail(110,26,234,(a-.75)/3.25,13);L(X(a),26,X(a),p0?66:42,gold,5);
    const lock=x=>{const r=volume(x);return [v,T,r,r===v?p:0]};
    const temp=(x,y)=>[v,300+25*tick((185-y)/22.5,0,6),a,p0];
    u.legacy("pin","ピンを移動",p0?null:x=>[v,T,old(x),old(x)===v?p:0]);
    u.legacy("heater","温度を調整",p0?temp:null);
    u.drag("latch","ピンを移動",X(a),26,p0?null:(x,y)=>y<=63&&x>=99&&x<=355?lock(x):[v,T,a,p0]);
    u.btn("unlock","ピンを抜いて冷やす",p0?()=>[v,300,a,0]:null);
    u.drag("bath","温度を調整",411,185-.9*(T-300),p0?(x,y)=>Math.abs(x-411)<38&&y>=29&&y<211?temp(x,y):[v,T,a,p0]:null);
  }
  return [p0===200&&p===300,v+" L · "+T+" K · "+n(p)+" kPa"+(p0?" · P₀ = "+n(p0)+" kPa":""),
    !p0?"等温線上の各点はピストンの位置に対応します。次の停止位置を決めてから上のピンを合わせよう。":p0!==200?"固定時の圧力が目標と違う。ピンを抜いて冷やし、体積を調節しよう。":"体積一定なら、圧力と絶対温度は同じ倍率で変わる。"];
});

lab("heat","温石の余熱を再利用する",
 "最初に組んだ試料を D とし、1 個の S とともに 20°C から始める。試料を石に当てるのは各組 1 回。S を 70°C にし、余熱で D に S が得た熱量の 90〜100% を吸収させよう。",
 "熱平衡温度は熱容量で重みをつけた平均になる。S を予熱してから高温の石に当てると 70°C にできる。D は全体でどれだけ熱を受け取るかが大事。試料が 1 個増えるだけで、石に当てる順番が変わることもある。",
 [2,60,100,20,20,0],[["trayS",90,45,390,195],["trayD",90,45,390,195]],(state,u)=>{
  const [r,A0,B0,T,D,bits,...order]=state,temps=[A0,B0,T,D];
  // In archived exchanges both samples had capacity C. In a new
  // exchange the recovered stack D keeps its number of blocks.
  const count=r,archived=u.final&&count===1;
  if(archived)u.archive?.("四つの熱容量は同じです。熱い石 A または B を試料 S または D にドラッグします。熱平衡になると石は戻ります。各組は 1 回だけ接触できます。S を 70°C、D を 50°C にしよう。","熱容量が等しい一組の平衡温度は二つの温度の平均になる。先にぬるい石で温めると、熱い石でさらに温度を上げられる。取り外した石にも余熱があり、別の試料を温められる。","中央は目標温度、辺の上の数字は接触順です。離した石の温度をもう一度読みます。どちらの石を使えば D を目標まで温められるかな？");
  const heatS=T-20,heatD=count*(D-20),ratio=heatS?100*heatD/heatS:null;
  const rightHeat=ratio!=null&&ratio>=90&&ratio<=100;
  const hue=t=>t>=70?red:t>=45?gold:t>=30?mint:blue;
  if(!u.phase){
    // A teaching balance: weights represent heat capacities and one
    // scale division stands for 1 K. Displacing the pivot does not
    // heat either specimen. Only a balanced prediction releases them.
    const guess=order[0],idle=!bits&&guess==null;
    const out=bits?60-T:guess??20,need=r*(40-out);
    const angle=bits||idle?0:.069*Math.tanh((need-out)/7);
    const x=60+9*out,y=102;
    const at=q=>[x+9*(q-out)*Math.cos(angle),y+9*(q-out)*Math.sin(angle)];
    const w=at(0),v=at(40);
    for(const [p,j] of [[w,0],[v,1]]){
      const [cx,cy]=p,t=temps[j?2:0],c=hue(t);
      W(cx,13,(j?"S  ":"A  ")+n(t)+"°C",ink,16);
      if(idle){L(cx,cy+8,cx,136,steel,5);L(cx-11,137,cx+11,137,dim,3);}
      R(cx-30,cy-11,60,6,dim,steel,3);
      if(!j){
        C(cx,cy-29,17,c);
        L(cx-9,cy-33,cx,cy-38,ink,2);
        L(cx-12,cy-25,cx-5,cy-21,steel,2);
      }else for(let i=0;i<r;i++)R(cx-20,cy-20-8*i,40,8,c,bg,2);
    }
    if(idle){
      W(240,22,"ΔT = 40 K",ink,16);
      W(143,48,"A · C",gold,16);
      W(337,48,"S · "+r+" C",mint,16);
    }else{
      // An unbalanced reading is a hypothetical heat loss/gain. Do
      // not present those as actual heat received by the cold sample.
      W(240,19,bits?"Q / C  (K)":"Q / C  (K)  ?",ink,15);
      W(176,47,"A   "+n(out),gold,17);
      W(304,47,"S   "+n(need),mint,17);
      W(240,47,bits?"=":out>need?">":"<",ink,19);
    }
    if(bits){
      // The thermal link closes only after a balanced estimate. No
      // heat-flow arrow remains once the temperatures are identical.
      const link=[[84,96],[110,74],[370,74],[396,96]];
      P(link,steel,7);P(link,gold,3);
      C(84,96,4,mint);C(396,96,4,mint);
    }
    L(48,102,432,102,dim,1.2,true);
    for(let j=0;j<40;j++)L(...at(j),...at(j+1),j+.5<out?gold:mint,6);
    for(let j=0;j<=40;j++){
      const [X,Y]=at(j);
      L(X,Y-3,X,Y+(j%5?3:8),j%5?steel:ink,j%5?1:1.8);
    }
    C(...w,4,steel,ink);C(...v,4,steel,ink);
    L(60,148,420,148,steel,5);
    for(let j=0;j<=40;j++){
      const X=60+9*j;
      L(X,150,X,j%5?154:158,j%5?dim:ink);
      if(j%10===0)W(X,171,j+(j===40?" K":""),dim,14);
    }
    P([[x,102],[x-20,145],[x+20,145]],bits?mint:gold,2,steel,true);
    C(x,102,5,bg,bits?mint:gold,2);
    C(x,132,10,bg,bits?mint:gold,2);
    if(idle){
      A(209,132,162,132,dim,2);A(271,132,318,132,dim,2);
    }
    W(34,170,"ΔTₐ",ink,14);
    W(71,209,"Cₛ = "+r+" C",mint);
    for(let j=0;j<5;j++){
      const X=150+50*j;
      R(X,187,46,42,j<r?blue:bg,steel,4);
      L(X+9,193,X+9,222,j<r?mint:dim,2);
    }
    const test=()=>{const t=(60+20*r)/(1+r);return [r,t,B0,t,D,1];};
    if(idle){
      u.legacy("stone0","A を接触させる",test,"tap");
      u.legacy("contact0","A を S に接触させる",(p,q)=>Math.abs(p-240)<=67&&Math.abs(q-73)<=47?test():state);
    }
    u.legacy("capacity","試料の熱容量",p=>[1+tick((p-151)/49,0,4),60,100,20,20,0]);
    u.drag("pack","同じ熱容量の試料片を増減",173+50*(r-1),208,(p,q)=>
      q>=177&&p>=142&&p<=404?[1+tick((p-173)/50,0,4),60,100,20,20,0]:state,"Cₛ = "+r+" C");
    if(!bits){
      const on=(p,q)=>p>=49&&p<=431&&Math.abs(q-132)<=27;
      u.drag("hingeQ","天びんの支点",x,132,(p,q)=>{
        if(!on(p,q))return state;
        const j=tick((p-60)/9,0,40);
        // The detent covers one scale division. Once the true balance
        // falls in that division, settle at the exact weighted mean.
        if(2*Math.abs(j-r*(40-j))<=1+r)return test();
        return [r,A0,B0,T,D,0,j];
      },"ΔTₐ = "+n(out)+" K");
      u.detents("hingeQ",(p,q)=>on(p,q)?[60+9*tick((p-60)/9,0,40),132]:[p,q]);
    }
    u.btn("fresh","試料と石を交換",bits?()=>[r,60,100,20,20,0]:null);
    const text="Cₛ / C = "+r+" · A = "+n(A0)+"°C · S = "+n(T)+"°C";
    return [false,text+(idle||bits?"":" · Qₐ / C = "+n(out)+" K · Qₛ / C = "+n(need)+" K · "+
      (out>need?"A 側が下がる":"S 側が下がる")),""];
  }
  const specimen=(x,y,j)=>{
    const t=temps[j],c=hue(t);
    R(x-61,y-39,122,78,steel,j<2?dim:mint,6);
    R(x-52,y-29,9,52,bg);R(x-51,y+23-.5*t,7,.5*t,c);C(x-47,y+24,6,c);
    ticks(x-41,y+22,x-41,y-28,10,8,5);
    if(j<2){
      C(x-9,y+7,20,c,bg);L(x-19,y-3,x-8,y-8,ink,2);L(x-23,y+17,x-11,y+21,steel,2);
    }else{
      const blocks=u.final?(j===2?1:count):r,h=14*Math.cbrt(blocks);
      R(x-9-h,y+8-h,h*2,h*2,c,bg);
      for(let i=1;i<blocks;i++)L(x-9-h,y+8-h+2*h*i/blocks,x-9+h,y+8-h+2*h*i/blocks,steel,2);
    }
    W(x-9,y-25,["A","B","S","D"][j],ink);
    W(x+35,y+4,n(t,2)+"°",ink,Number.isInteger(t)?15:14);
  };
  if(!u.final){
    specimen(76,73,0);specimen(240,73,2);
    specimen(404,73,1);
    for(let j=0;j<=u.phase;j++){
      const x=76+328*j,used=bits&(1<<j);
      P([[x,116],[x,149],[240,149],[240,116]],steel,7);
      C(x,149,14,bg,used?mint:dim);A(x+(j?-24:24),149,x+(j?-121:121),149,used?mint:gold,2.5);
      const mix=(temps[j]+r*T)/(r+1);
      const touch=()=>[r,j?A0:mix,j?mix:B0,mix,D,bits|(1<<j)];
      u.legacy("stone"+j,j?"B を接触させる":"A を接触させる",used?null:touch,"tap");
      if(!used)u.drag("contact"+j,j?"B を S に接触させる":"A を S に接触させる",x-9,80,(p,q)=>
        Math.abs(p-240)<=67&&Math.abs(q-73)<=47?touch():state,"AB"[j]+" "+n(temps[j])+"°C");
    }
    C(240,149,13,steel,gold);
    u.tap("both","2 個の石を同時に接触",240,149,bits?null:()=>[1,60,60,60,20,3]);
    W(240,186,"A + B",gold);W(240,216,"C(A) = C(B) = C(S)",ink);
  }else{
    const places=[[90,45],[390,195],[390,45],[90,195]];
    const edges=[[0,2],[0,3],[1,2],[1,3]],labels=["A ↔ S","A ↔ D","B ↔ S","B ↔ D"];
    const balance=[60,100,20,20],heat=[];
    for(const i of order){
      const [a,b]=edges[i],m=b===2?1:count;
      const t=(balance[a]+m*balance[b])/(m+1);
      heat[i]=balance[a]-t;balance[a]=balance[b]=t;
    }
    edges.forEach(([a,b],i)=>{
      const [x,y]=places[a],[p,q]=places[b],h=(x+p)/2,v=(y+q)/2;
      const used=bits&(1<<i),c=used?mint:gold;
      L(x,y,p,q,steel,11);L(x,y,p,q,c,2);
      R(h-18,v-13,36,26,bg,c,5);
      if(used){
        W(h,v,order.indexOf(i)+1,c);
        W(h,v+(v>150?-25:25),(heat[i]>=0?"+":"")+n(heat[i],2),heat[i]<0?red:mint,15);
      }
      else{
        const touch=()=>{
          const z=temps.slice();
          z[a]=z[b]=(z[a]+z[b])/2;
          return [1,...z,bits|(1<<i),...order,i];
        };
        u.legacy("pair"+i,labels[i],touch,"tap");
        const d=Math.hypot(p-x,q-y)*(archived?1:-1);
        A(h-(p-x)/d*10,v-(q-y)/d*10,h+(p-x)/d*10,v+(q-y)/d*10,gold,2);
      }
    });
    for(let j=0;j<2;j++)if((bits&(3<<(2*j)))!==(3<<(2*j))){
      const [x,y]=places[j];
      const label=j?"石 B をどの試料に当てる？":"石 A をどの試料に当てる？",deliver=(p,q)=>{
        const i=places.findIndex(([a,b],k)=>k>=2&&Math.abs(p-a)<=72&&Math.abs(q-b)<=50);
        if(i<2)return state;
        const edge=2*j+i-2;
        if(bits&(1<<edge))return state;
        const z=temps.slice();
        z[j]=z[i]=(temps[j]+temps[i])/2;
        return [1,...z,bits|(1<<edge),...order,edge];
      };
      if(archived)u.drag("deliver"+j,label,x-9,y+7,deliver,"AB"[j]+" "+n(temps[j])+"°C");
      else u.legacy("deliver"+j,label,deliver);
    }
    // One pass can contact either one or both stones. They stay at
    // the new temperature, so interleaving independent contacts works.
    if(!archived)for(let j=2;j<4;j++)if((bits&(5<<(j-2)))!==(5<<(j-2))){
      const [x,y]=places[j],capacity=j===2?1:count;
      u.trace(j===2?"trayS":"trayD",j===2?"S を温石に当てる":"D を温石に当てる",x-9,y+7,pts=>{
        const z=temps.slice(),steps=order.slice();let used=bits;
        for(let t=1;t<pts.length;t++){
          const [x,y]=pts[t-1],[p,q]=pts[t],dx=p-x,dy=q-y;
          const near=[];
          for(let h=0;h<2;h++){
            const edge=2*h+j-2;
            if(used&(1<<edge))continue;
            const [cx,cy]=places[h],s=clip(((cx-x)*dx+(cy-y)*dy)/(dx*dx+dy*dy||1),0,1);
            if(Math.hypot(x+s*dx-cx,y+s*dy-cy)<=38)near.push([s,h,edge]);
          }
          for(const [,h,edge]of near.sort((a,b)=>a[0]-b[0])){
            z[h]=z[j]=(z[h]+capacity*z[j])/(capacity+1);
            used|=1<<edge;steps.push(edge);
          }
        }
        return used===bits?state:[count,...z,used,...steps];
      });
    }
    places.forEach(([x,y],j)=>specimen(x,y,j));
    if(archived){
      W(240,95,"S  70°C",red);W(240,121,"D  50°C",gold);
    }else{
      // Equal-length scales for energy, not temperature. The marks on
      // D follow the heat actually taken by S as contacts are made.
      for(const [h,q,color,label] of [[95,heatS,red,"S"],[119,heatD,gold,"D"]]){
        W(180,h,label,color,16);
        gauge(196,h-4,110,q/100,color);
        for(let j=0;j<=10;j++)L(196+11*j,h+5,196+11*j,h+(j%5?7:10),dim,1);
      }
      if(heatS){
        for(const z of [.9,1])L(196+1.1*z*heatS,110,196+1.1*z*heatS,127,ink,1.8);
      }
    }
    W(240,146,"ΔQ / C  (K)",mint,15);
  }
  u.btn("fresh","試料と石を交換",bits?()=>[r,60,100,20,20,0]:null);
  const reading=(u.final?"Cᴅ / C = "+count:"Cₛ / C = "+r)+(u.phase?" · A / B = "+n(A0)+" / "+n(B0):" · A = "+n(A0))+"°C · S = "+n(T)+"°C"+(u.final?" · D = "+n(D)+"°C":"");
  if(u.final&&!archived){
    const share=ratio==null?"—":n(ratio,1)+"%";
    const hint=bits===15?T!==70?"S が 70°C に届かない。接触時の石の温度を見よう。より熱い石に当てるのは先かな、後かな。":
      !rightHeat?"S の吸収した熱量はちょうどよい。D の棒と 2 本の目印を比べよう。新しい組で、D を石に当てる順番を逆にしてみよう。":
      "吸収した熱量は近いのに、なぜ S と D の温度はこれほど違うのだろう。":
      "中央の 2 本の棒は吸収した熱量を表す。D の 2 本の目印は S の値とともに動く。初めはどの試料も 20°C。D は全部の試料を合わせて考えよう。";
    return [T===70&&rightHeat,reading+" · Qᴅ / Qₛ = "+share,hint];
  }
  return [u.final&&T===70&&D===50,reading,
    bits===15?"四つの組をすべて試しました。S から離したときの石の温度を比べてから、新しい組を試そう。":
    "レールの枠内は接触の順番、その脇は試料が受け取った熱量を C で割った値。1個ずつでも、一度に2個の石を順に回ってもよい。石に残る熱を比べてみよう。"];
});

lab("thermo1","シリンダーで描く閉路",
 "右のおもりで膨張時の圧力を選び、ピストンを上へ引いて 1 L へ押し戻そう。戻りは自動で 100 kPa になる。前に外部がした仕事を差し引いても、気体が外部に 100 J の仕事をするようにしよう。",
 "おもりを切り替える間は体積が変わらず、仕事はゼロ。図の2本の水平線は長さが同じでも圧力は違う。面積の差が1サイクルの正味の仕事になる。",
 [0,0,0],[["weights",439,55],["stroke",362,132,362,188]],([w,bad,...pts],u)=>{
  const active=u.final&&pts[0]!==-2,fresh=pts[0]===-1,high=fresh?pts[1]:0;
  if(pts[0]===-2)pts=pts.slice(1);
  if(fresh)pts=pts.slice(2);
  if(u.final&&!active)u.archive?.("P–V図の格子線上に閉じたサイクルを描き、気体の正味の仕事を200 Jにしよう。1目盛りは1 L、100 kPa。分けて描いてもよい。","定積区間の仕事はゼロ。高圧での膨張と低圧での圧縮の仕事の差が面積になる。");
  const x=k=>(active?74:106)+(active?108:147)*(k%3),y=k=>182-72*Math.floor(k/3),last=pts.at(-1);
  groove(active?61:78,13,active?242:351,191);
  for(let j=0;j<3;j++){
    L(x(j),38,x(j),182,steel,3);L(x(0),y(3*j),x(2),y(3*j),steel,3);
    W(active?31:49,y(3*j),100+100*j+"",ink,15);W(x(j),215,j+1+"",ink,15);
  }
  ticks(x(0),182,x(2),182,10,9);ticks(x(0),182,x(0),38,10,-9);
  W(49,15,"kPa",dim,14);W(active?318:444,215,"L",dim,14);
  for(let i=0;i<9;i++)C(x(i),y(i),7,steel,dim);
  if(!active){
  const level=153-38*(last%3);
  L(452,level-28,452,level,dim,4);
  for(let j=0;j<3;j++){
    const x=452,y=158-38*j;
    if(last%3>=j)R(x-10,y,20,32,steel,blue,1);
    if(last>=3*j)R(x-15,level-35-9*j,30,8,gold,bg,1);
  }
  R(440,80,24,111,"none",dim,2);
  R(437,level,30,7,mint);
  }
  for(let i=1;i<pts.length;i++){
    const a=pts[i-1],b=pts[i];
    A(x(a),y(a),x(b),y(b),bad?red:a%3===b%3?blue:gold,4);
  }
  const cycle=path=>{
    if(bad)return [0,0,0];
    const route=pts.length>1&&!last?[0]:pts.slice();
    let work=route.length>1?w:0,off=0;
    for(let i=1;i<path.length&&!off;i++){
      const [a,b]=path[i-1],dx=path[i][0]-a,dy=path[i][1]-b;
      const steps=Math.max(1,Math.ceil(Math.hypot(dx,dy)/9));
      for(let j=1;j<=steps;j++){
        const h=a+dx*j/steps,k=b+dy*j/steps;
        const key=tick((h-106)/147,0,2)+3*tick((182-k)/72,0,2);
        const rx=Math.abs(h-(106+147*(key%3))),ry=Math.abs(k-y(key)),prev=route.at(-1);
        if(Math.min(rx,ry)>24){off=1;break}
        if(key===prev||Math.hypot(rx,ry)>28)continue;
        if(Math.abs(key%3-prev%3)+Math.abs(Math.floor(key/3)-Math.floor(prev/3))!==1||route.length>16){off=1;break}
        work+=100*(1+Math.floor(prev/3))*(key%3-prev%3);
        route.push(key);
        if(!key)return [work,0,...route];
      }
    }
    return [work,off,...route];
  };
  const archived=path=>{const [v,t,...route]=cycle(path);return [v,t,-2,...route]};
  if(active){
    const top=Math.max(...pts.map(v=>v%3)),up=last%3,down=up<top,closed=!bad&&top&&!last;
    const Y=j=>188-56*j,U=j=>165-55*j;
    if(!fresh)u.legacyTrace("cycle","格子線上にサイクルを描く",106,182,archived);
    R(330,56,64,145,bg,dim);R(334,Y(up),56,199-Y(up),steel);
    for(let i=0;i<3;i++){
      L(330,Y(i),345,Y(i),ink);
      L(416,U(i),461,U(i),dim);
      W(439,U(i)-22,100*(i+1),dim,15);
    }
    R(333,Y(up)-5,58,10,mint,ink,2);
    const pressure=down?0:high;
    for(let j=0;j<=pressure;j++)R(343,Y(up)-17-10*j,38,9,gold,bg,2);
    L(439,49,439,172,dim,3);R(423,U(high)-7,32,14,steel,gold,2);
    W(439,204,"kPa",dim,15);collar(362,Y(up),mint);
    const begin=p=>[0,0,-1,p,...Array.from({length:p+1},(_,i)=>3*i)];
    u.drag("weights","加圧するおもりを選ぶ",439,U(high),(a,b)=>a>=406&&a<=473&&b>=31&&b<=184?begin(tick((165-b)/55,0,2)):[w,bad,...(fresh?[-1,high]:[]),...pts],
      100*(high+1)+" kPa");
    u.trace("stroke","ピストンを引き上げて押し戻す",362,Y(up),points=>{
      // A pressure switch changes load at fixed volume, on the first
      // reversal. Horizontal branches alone contribute boundary work.
      const route=closed||bad?begin(high).slice(4):pts.slice();
      let h=closed||bad?0:up,back=!!(down&&!closed&&!bad),work=closed||bad?0:w;
      for(const [a,b]of points.slice(1)){
        if(Math.abs(a-362)>42||b<49||b>219)continue;
        const target=tick((188-b)/56,0,2);
        if(target>h&&back)return [work,1,-1,high,...route];
        if(target<h&&!back){
          for(let j=high-1;j>=0;j--)route.push(h+j*3);
          back=true;
        }
        while(target!==h){
          const dir=back?-1:1;
          work+=dir*100*(back?1:high+1);h+=dir;
          route.push(h+(back?0:high*3));
        }
        if(!h&&back)break;
      }
      return [work,0,-1,high,...route];
    });
    const total=u.prior[0][0]+w;
    return [closed&&total===100,"V "+(up+1)+" L · W "+w+" J · ΣW "+total+" J",
      bad?"1往復の折り返しは1回だけ。引き上げ直し、押し戻す途中でまた引かないようにしよう。":
      !closed?"図の1マスは 100 J。おもりを決めてから引き上げ、膨張時の横線を見よう。押し戻すときにおもりが外れる。":
      "前の負の仕事を加えよう。今回の面積が小さすぎたら、圧力差や行程をどう変えると出力が増える？"];
  }
  u.trace("cycle","格子線上にサイクルを描く",x(last),y(last),u.final?archived:cycle);
  u.btn("new","消去",pts.length>1||bad?()=>u.final?[0,0,-2,0]:[0,0,0]:null);
  return [!bad&&!last&&w===200,(last%3+1)+" L · "+(100+100*Math.floor(last/3))+" kPa · W = "+w+" J"+(bad?" · ×":""),
    bad?"消去して格子線に沿って曲がろう。斜めには横切らない。":"横移動だけが仕事をする。右へ動くときの圧力に注目。"];
});

lab("hydrostatic-pressure","ワイヤで制御する放流ゲート",
 "水門の幅は 0.6 m、水の単位体積重量は 10 kN/m³。ワイヤを穴に掛けよう。列は外れる張力、行は高さを表す。水深 2.15〜2.35 m で開くようにし、右の拡大目盛りで予測水深を示す。手を離すと注水が始まる。",
 "水深 h が増すと、三角形に分布する水圧の合力は h² に比例し、力の腕は h に比例して長くなります。このゲートでは底のヒンジまわりの水圧のモーメントは h³ kN·m です。",
 [10,2,1,0,0],[["latch",108,88],["float",381,118]],([a,g,b,d,run,load=8],u)=>{
  const loads=[4,5,6,8],anchor=u.final?66+42*loads.indexOf(load):54;
  const ruler=d=>198-20*(d-18);
  // Width 0.60 m and specific weight 10 kN/m³. The gauge records the
  // instant of release, before the water drains or the gate swings far.
  const lever=u.final?b/2:.75,limit=Math.cbrt(load*lever);
  const h=u.final?(run?limit:.5):1.5,y=z=>208-60*z,top=y(h),hook=y(lever);
  const F=3*h*h,T=h**3/lever,c=u.final?h/3:a/10,opened=u.final&&run;
  const gate=z=>253+(opened?10*z:0);
  R(20,208,273,9,steel,dim,2);R(26,21,9,188,steel,dim,2);
  P([[35,top],[gate(h),top],[253,208],[35,208]],blue,1,steel,true);
  wave(35,gate(h),top,1.3,5,-u.t*tau,blue,2);
  for(let i=1;i<=9;i++){
    const z=h*(1-i/10),x=253-34*h*i/10;
    A(x,y(z),gate(z)-5,y(z),blue,1.5);
  }
  P([[253,top],[253-34*h,208],[253,208]],blue,1.6);
  L(253,28,253,208,dim,1,true);
  L(253,208,gate(3),28,steel,12);L(253,208,gate(3),28,ink,2);
  for(let i=1;i<=5;i++){
    const t=y(i/2);
    if(!u.final)C(54,t,4,bg,dim,1.5);
    C(gate(i/2),t,3,dim);
  }
  if(u.final){
    R(45,15,169,24,bg,dim,4);
    loads.forEach((f,i)=>{
      const x=66+42*i;
      W(x,27,f,ink,16);L(x,53,x,184,steel,6);
      for(let j=1;j<=5;j++)C(x,y(j/2),5,bg,dim,1.4);
    });
    W(237,26,"kN",ink,15);
  }else L(54,55,54,184,dim,2);
  const mid=(anchor+253)/2;
  L(anchor,hook,opened?mid+16:253,hook,gold,3);
  R(mid-16,hook-6,32,12,bg,gold,3);
  S(mid-14,hook,mid+14,hook,7,4,gold);
  if(opened){
    P([[mid+16,hook],[mid+21,hook-4],[mid+25,hook+2]],red,2);
    L(gate(lever),hook,gate(lever)-14,hook,red,3);
  }
  collar(anchor,hook,gold);collar(gate(lever),hook,opened?red:gold,5);
  A(113,y(c),gate(c)-6,y(c),mint,3);
  C(253,208,11,steel,ink);bolt(253,208,6,gold);
  L(288,28,288,208,dim,1);ticks(288,208,288,28,30,11,5);
  for(let j=0;j<=3;j++)W(300,y(j),j,ink,16);
  W(281,224,"m",dim,16);
  if(!u.final){
    W(140,41,"h = 1.5 m",blue);W(140,68,"F = 6.75 kN",mint);
    W(140,95,"b = 0.75 m",gold);
    collar(113,y(c),mint);
    W(396,32,"T / kN",gold,15);
    R(334,51,124,104,steel,dim,5);C(396,114,55,bg,dim,1);
    rim(396,114,49,Math.PI,tau,16,dim,2);
    A(396,114,396-41*Math.cos(Math.PI*g/16),114-41*Math.sin(Math.PI*g/16),gold,2.5);
    bolt(396,114,5,gold);W(396,143,n(g/2)+" kN",gold,16);
    W(353,129,"0",dim,16);W(439,129,"8",dim,16);
    rail(341,194,110,g/16,16);collar(341+110*g/16,194,gold);
    u.drag("centre","水圧の合力の作用点",113,y(c),(x,q)=>[tick((208-q)/6,0,15),g,b,d,0],"z = "+n(c)+" m");
    u.drag("pull","ワイヤの張力を予測",341+110*g/16,194,x=>[a,tick((x-341)*16/110,0,16),b,d,0],"T? "+g/2+" kN");
    return [false,"F "+n(F)+" kN · z "+n(c)+" m · T "+n(g/2)+" kN",""];
  }
  // The release point is read from the pressure side. The magnifier
  // on the right is just a forecast, made before admitting water.
  R(314,y(2.35),15,12,mint,"none",1);
  if(d)P([[308,y(d/10)],[331,y(d/10)-6],[331,y(d/10)+6]],gold,2,gold,true);
  if(opened)L(253,y(h),337,y(h),blue,2);
  groove(345,17,126,203);
  L(381,33,381,201,dim,5);
  for(let i=18;i<=26;i++){
    const v=ruler(i);
    L(375,v,i%2?391:401,v,dim,1.5);
    if(i%2===0)W(435,v,n(i/10,1),ink,16);
  }
  W(458,178,"m",dim,15);
  const q=ruler(clip(d||18,18,26));
  collar(381,q,gold,10);
  if(opened&&h>=1.8&&h<=2.6)A(353,ruler(h*10),370,ruler(h*10),blue,2.5);
  W(167,227,"b = "+n(lever)+" m · "+load+" kN",gold,16);
  u.legacy("cable","水平ワイヤの取付位置",(x,q)=>[a,g,tick((208-q)/30,1,5),d,0]);
  u.legacy("depth","ゲートが開く水深の予測",(x,q)=>[a,g,b,tick((208-q)/6,5,30),0]);
  u.legacy("flood","留め具が外れるまで注水",d?()=>[a,g,b,d,1]:null,"tap");
  u.drag("latch","ピンと取り付け高さを選ぶ",anchor,hook,(x,q)=>
    x>=42&&x<=218&&q>=41&&q<=195?[a,g,tick((208-q)/30,1,5),0,0,loads[tick((x-66)/42,0,3)]]:[a,g,b,d,run,load],load+" kN · "+lever+" m");
  u.drag("float","予測位置に印を置いて注水",381,q,(x,q)=>
    x>=336&&q>=24&&q<=218?[a,g,b,tick((198-q)/20+18,18,26),1,load]:[a,g,b,d,run,load],d?"h? "+d/10+" m":null);
  const inRange=h>=2.15&&h<=2.35;
  return [opened&&inRange&&Math.round(h*10)===d,"b "+n(lever)+" m · "+load+" kN · h? "+(d?n(d/10):"—")+" m · h "+n(h)+" m · T "+n(T)+" kN",
    opened?(inRange?"適切な水深で開きました。留め具が外れたときの水深を小数第 1 位に丸め、予測と比べます。":h<2.15?"留め具が早く外れました。張力が同じなら、どこに取り付けるとモーメントが大きくなりますか。":"放流が遅れました。ヒンジからワイヤまでの力の腕を短くして試します。"):"前の実験から、合力の作用点の高さが水深の何倍か確認しよう。合力は水深の2乗に比例する。水圧によるモーメントと、ピンの限界張力によるモーメントが等しくなると外れる。"];
});

lab("phase-change","半分だけ溶かす","氷水を残す。上下の接点で加熱区間を選び、溶けた氷の総質量を先ほどの2倍にしよう。1目盛 5 s、青は 167 W、金は 334 W。",
 "融点までは温度が上がる。氷と水が共存する間は温度が変わらず、各相の質量が変わる。",
 [0,0,0],[["start",298,112],["stop",400,211],["count",384,231],["band"]],([q,m,e,t=0,f=0,a,b,k=0],u)=>{
  const timed=t>0&&b==null;
  a??=1;b??=5;
  const g=clip((q-2100)/334,0,100),T=q<2100?q/210-10:Math.max(0,q-35500)/420;
  const h=99*(1-g/100),area=102/171,full=99*.917*area;
  const water=Math.min(full,full*g/100/(1-area));
  tank(71,52,171,136,water);
  if(h>0){
    const y=188-h-Math.max(0,water-.917*h);
    R(105,y,102,h,blue,ink);
    P([[116,y+.33*h],[138,y+.08*h],[175,y+.15*h],[197,y+.08*h]],ink,1.5);
    for(let j=0;j<5;j++)C(124+j*16,y+h*(.45+.25*Math.sin(j*2)),2,ink);
  }
  R(78,198,157,16,steel,dim);lamp(96,204,f?gold:dim);
  ticks(72,184,72,56,16,12,4);
  R(217,23,10,142,bg,dim);ticks(231,155,231,32,16,8,4);
  L(222,166,222,166-134*(T+20)/45,red,4);C(222,165,7,red);
  L(222,36,246,36,dim,4);
  R(86,191,141,9,m?gold:red);
  groove(288,44,146,48);W(361,68,n(T,1)+"°C",ink,20);
  if(u.final){
    const origin=u.prior[0][0],X=i=>264+17*i;
    u.legacy("time","追加加熱の時間",x=>[10450,m,e,5*tick((x-252)/10,0,20),0]);
    u.legacy("heat","時間を決めて加熱",!f&&t?()=>[10450+167*t,m,e,t,1]:null,"btn");
    // Historic runs used one constant-power heater. Keep its timer visible
    // until the learner explicitly changes to a programmable power profile.
    if(timed){
      W(363,21,"167 W × "+t+" s",gold,17);
      W(366,119,n(.167*t,3)+" kJ",f?mint:dim,18);
      for(let j=0;j<20;j++)R(266+10*j,148,9,32,j*5<t?blue:bg,blue,1);
      ticks(266,185,466,185,20,10,5);
      W(266,208,"0",dim,15);W(437,208,"100 s",dim,15);
      u.btn("preset","電力曲線に切り替える",()=>[origin,m,e,0,0]);
      return [f&&e===1&&g===50,"旧版の記録 · "+n(q/1000)+" kJ · "+n(T,1)+"°C · "+n(100-g,1)+" g ❄","電力曲線に切り替えると、保存した氷水は加熱前の状態に戻る。"];
    }
    const area=(a,b)=>b-a+Math.max(0,Math.min(8,b)-Math.max(4,a));
    const energy=835*area(a,b),value=f?q-origin:0;
    W(363,21,a*5+" s → "+b*5+" s",gold,17);
    for(let i=0;i<12;i++){
      const x=X(i),boost=i>=4&&i<8,active=i>=a&&i<b;
      for(let j=0;j<=(boost?1:0);j++)R(x+1,161-25*j,15,24,active?(boost?gold:blue):bg,boost?gold:blue,1);
    }
    L(X(0),112,X(12),112,dim,2);L(X(0),211,X(12),211,dim,2);
    for(const [i,j] of [a,b].entries()){
      const y=i?211:112;
      ticks(X(0),y,X(12),y,12,i?-7:7,4);
      L(X(j),y,X(j),i?187:132,mint,2);R(X(j)-7,y-5,14,10,steel,mint);
    }
    // The learner first converts the needed heat into 167 W x 5 s squares. Fire then records that count.
    const set=(start,stop,guess=k)=>[origin,m,e,5*(stop-start),0,start,stop,guess];
    const prev=(origin-2100)/334,squares=area(a,b);
    rail(264,231,192,k/16,16);C(264+12*k,231,6,gold,ink);W(X(13)+6,236,k+" □",k?gold:dim,15);
    u.drag("count","予想マス数",264+12*k,231,x=>set(a,b,tick((x-264)/12,0,16)));
    u.drag("start","通電する",X(a),112,x=>set(tick((x-264)/17,0,b-1),b));
    u.drag("stop","ヒーターを切る",X(b),211,x=>set(a,tick((x-264)/17,a+1,12)));
    // Archived recordings used "fire" without a predicted square count. They replay, but live input cannot use the old key.
    u.legacy("fire","時間帯に合わせて加熱",!f?()=>[origin+energy,m,e,5*(b-a),1,a,b,squares]:null,"btn");
    u.btn("band","時間帯に合わせて加熱",!f?()=>[origin+energy,m,e,5*(b-a),1,a,b,k]:null);
    return [f&&e===1&&g===2*prev&&k===squares,"0°C · "+prev+" g → "+n(g,1)+" g · "+5*(b-a)+" s"+
      (f?" · +"+n(value/1000,3)+" kJ":""),
      !f?"金の棒は2マス分。加えたい熱量を小さなマス数（1マス 167 W × 5 s）に換算して予想マス数を合わせ、そのあと2つの接点の間の面積を数えよう。":
      g>2*prev?"氷が溶けすぎた。接点を動かすとやり直せる。金の区間は毎秒の熱量が2倍。":
      g<2*prev?"温度は零度のまま、溶けた量は足りない。時間を延ばすか、金の棒を多く含めよう。":
      k!==squares?"融けた量は合っている。予想マス数を2つの接点の間で実際に覆うマス数に合わせ、もう一度加熱しよう。":"通電時間が違っても同じマス数にできることがある。"];
  }else{
    gauge(292,109,138,g/100);
    const pulse=q-8350*m,x=260+9*pulse/210;
    L(260,145,440,145,dim,1,true);L(260,127,260,200,dim,1);
    P([[260,195],[350,145],[440,145]],blue,3);
    C(x,145-5*Math.min(0,pulse/210-10),4,gold);
    W(354,28,n(pulse/1000)+" kJ",gold);W(457,145,"0°",ink,16);
    rail(260,216,180,pulse/4200,20);
    u.drag("pulse","予熱の熱量を調節する",x,216,p=>[210*tick((p-260)/9,0,20),0,0]);
    u.btn("melt","8.35 kJ 加える",!m?()=>[q+8350,1,pulse===2100?1:0]:null);
  }
  return [f&&e===1&&g===50,n(q/1000)+" kJ · "+n(T,1)+"°C · "+n(100-g,1)+" g ❄",m?"温度が止まっても熱は吸収される。":"ちょうど融点に着いたら熱源を替えよう。"];
});

lab("heat-transfer","熱漏れと窓の結露を調べる",
 "窓 A の外は −16°C、窓 B の外は 2°C です。窓の外に断熱カーテン 3 枚を分け、室温を調節します。熱損失の合計を 12 W 以下にし、室内側の窓面をどの部分も 17°C 以上にしよう。",
 "窓を面積の等しい 4 段に分けます。各段の熱抵抗は窓全体の値の 4 倍です。同じ段の外付けカーテンは直列で、各段の熱流量を足すと窓全体の値になります。室内の空気から窓面までの熱抵抗は各段 2 K/W で、窓の値に含まれます。",
 [0,-1,0,0,0,20],[["shade0",54,150],["shade1",360,150],["shade2",182,150],["room",350,207]],([scan,patch,a,b,c,T],u)=>{
  const baseTemp=j=>j<4?14:j===6?0:8;
  const pos=j=>[66+242*Math.floor(j/4)+103*(j%2),63+64*(Math.floor(j/2)%2)];
  const window=(i,out)=>{
    const x=16+242*i;
    W(x+102,16,(i?"B   ":"A   ")+out+"°C",ink);
    R(x,33,205,126,steel,dim);
    for(let j=0;j<4;j++){
      const [p,q]=pos(i*4+j);
      R(p-47,q-27,94,54,bg,dim,2);
      L(p-39,q+5,p-19,q-15,steel,2);L(p-27,q+5,p-7,q-15,steel,2);
    }
    for(const y of [47,118])R(x-4,y,9,21,gold,steel,2);
    R(x-4,155,213,7,steel,dim);
  };
  if(!u.phase){
    // Four equal areas in parallel. Each intact pane has R = 8 or 4 K/W,
    // including its room-side film of 2 K/W. One damaged pane has R = 2.4.
    window(0,-4);window(1,-4);
    const temperatures=[];
    for(let j=0;j<8;j++){
      const [x,y]=pos(j),measured=scan&(1<<j),r=j<4?8:j===6&&patch!==6?2.4:4;
      const temp=20-2*24/r;
      if(measured){
        R(x-44,y-24,88,48,temp<5?blue:temp<10?violet:gold,steel);
        W(j===patch?x+14:x,y,temp+"°C",bg);
      }
      if(j===patch)R(x-47,y-27,94,54,"none",mint,6);
      temperatures.push(measured?temp:"—");
    }
    const [x,y]=patch<0?[101,207]:pos(patch);
    R(78,186,46,42,"none",mint,2);
    if(patch<0)W(161,207,"予備ガラス",mint);
    else W(152,207,baseTemp(patch)+" → "+(patch<4?14:8)+"°C",mint,17);
    R(326,186,41,30,steel,dim);L(350,216,350,229,dim,11);W(274,207,"熱画像計",ink);
    u.trace("scan","窓の表面温度を測る",346,201,pts=>{
      let bits=scan;
      for(let j=0;j<8;j++)if(u.trail(pts,...pos(j),32))bits|=1<<j;
      return [bits,patch,a,b,c,T];
    });
    u.drag("patch","同じ窓の規格に合う予備ガラスをはめる",patch<0?x:x-22,y,(p,q)=>{
      let idx=-1;
      for(let j=0;j<8;j++){
        const [x,y]=pos(j);
        if(Math.abs(p-x)<=51&&Math.abs(q-y)<=32&&(scan&(1<<j))&&(scan&(j<4?15:240)&~(1<<j)))idx=j;
      }
      return [scan,idx,a,b,c,T];
    },patch<0?"予備ガラス":baseTemp(patch)+" → "+(patch<4?14:8)+"°C");
    return [false,"A  "+temperatures.slice(0,4).join(" / ")+"°C · B  "+temperatures.slice(4).join(" / ")+"°C",""];
  }
  const panels=[a,b,c],out=u.final?[-16,2]:[-4,-4],colors=[blue,gold,violet];
  // 1 and 2 still mean the fully fitted A and B covers. Successive pairs
  // expose one more quarter of the pane, starting at the bottom.
  const side=q=>q?1+(q-1)%2:0,rows=q=>q?5-Math.ceil(q/2):0;
  const flux=[],skin=[];
  for(let i=0;i<2;i++){
    const x=118+242*i;
    window(i,out[i]);
    R(x-97,37,194,119,bg,steel,2);
    let power=0,min=T;
    for(let j=0;j<3;j++){
      const z=x-68+52*j;
      W(z,49,(j+1)+"",colors[j],17);
      L(z,61,z,151,steel,4);
    }
    W(x+78,49,"W",gold,16);
    for(let row=1;row<=4;row++){
      const y=50+25*row;
      let r=2-i;
      for(let j=0;j<3;j++){
        const z=x-68+52*j;
        R(z-22,y-13,44,17,bg,steel,2);
        if(side(panels[j])===i+1&&rows(panels[j])>=row){
          r+=j+1;
          R(z-20,y-12,40,15,colors[j],steel,2);
          for(let h=0;h<=j;h++)L(z-14+h*13,y-10,z-14+h*13,y+1,bg,2);
        }
      }
      const q=(T-out[i])/(4*r),s=T-2*q;
      power+=q;min=Math.min(min,s);
      // These four bars put the individual heat flows on the
      // same scale. A partly covered window can hide a cold strip.
      const g=x+63;
      R(g,y-9,30,9,steel);
      R(g,y-9,q*5,9,gold);
      if(u.final&&s<17){
        const px=x+54;
        P([[px,y-13],[px-5,y-3],[px,1+y],[px+5,y-3]],blue,1,blue,true);
      }
    }
    flux.push(power);skin.push(min);
    W(x-51,176,n(power,2)+" W",gold,17);
    W(x+51,176,n(min,1)+"°C",u.final&&min<17?red:mint,17);
  }
  panels.forEach((q,j)=>{
    const n=side(q),rack=u.final?36+70*j:68+167*j;
    const x=n?50+52*j+242*(n-1):rack,y=n?50+25*rows(q):207;
    R(rack-29,191,58,34,bg,steel,4);
    if(n)W(rack,208,(j+1)+"",colors[j],18);
    if(!n){
      R(x-26,195,52,26,steel,colors[j],3);
      for(let i=0;i<=j;i++)L(x-19+7*i,200,x-19+7*i,215,colors[j],2);
      W(x+21,208,j+1,ink,16);
    }else R(x-20,y-6,40,9,colors[j],ink,3);
    const set=value=>[scan,patch,...put(panels,j,value),T],label=(j+1)+" K/W";
    u.legacy("panel"+j,label,(p,q)=>set(q>180?0:p<240?1:2));
    u.drag("shade"+j,label,x,y,(p,v)=>{
      if(v>=184)return set(0);
      const side=p>=12&&p<=225?1:p>=254&&p<=467?2:0;
      if(!side||v<59||v>167)return set(q);
      return set(side+2*(4-tick((v-50)/25,1,4)));
    },n?(n===1?"A ":"B ")+rows(q)+"/4":label);
  });
  if(u.final){
    rail(250,202,200,(T-16)/8,8);
    W(284,227,"室温 "+T+"°C",ink,15);
    W(400,227,"Σ "+n(flux[0]+flux[1],2)+" W",flux[0]+flux[1]<=12?mint:red,16);
    u.drag("room","暖房を調節する",250+25*(T-16),202,x=>[scan,patch,a,b,c,16+tick((x-250)/25,0,8)],T+"°C");
  }
  const q=flux[0]+flux[1],warm=skin.every(t=>t>=17);
  return [q<=12&&warm,"T = "+T+"°C · "+n(flux[0])+" + "+n(flux[1])+" W · ΣP = "+n(q)+" W · "+n(skin[0],1)+" / "+n(skin[1],1)+"°C",
    !warm&&q<=12?"熱損失の合計は上限以内でも、結露している帯があります。各帯の熱流率を示す棒を比べると、熱流率が最も大きい場所と水滴の位置は一致しますか。":
    !warm?"水滴は冷えすぎた段を示し、右下の値は窓面の最低温度です。一番冷たい段はカーテンで覆われているかな？":
    "縦の 3 列は同じ窓の各カーテンの覆い方を表します。各段の熱流量は室内外の温度差を段の熱抵抗で割った値で、4 段の合計が窓全体の熱損失です。"];
});

lab("thermal-expansion","二つの材料で梁を組む",
 "上の継ぎ目で鋼と黄銅の長さを決め、固定台を動かす。温度上昇は先ほどの 2 本の合計。継ぎ目がどちらに何 mm 動くかを下の目盛で予想し、離して加熱。両端の隙間をちょうど閉じ、誤差を 1 目盛以内に。",
 "同じ温度上昇なら、自由な伸びは元の長さと線膨張係数に比例する。二つの隙間の合計から鋼と黄銅の長さを決め、固定点から両端へ別々に伸びを足す。継手と固定点は一致しなくてもよい。",
 [0,0,8,3,0,0,0],[["joint",241,55],["fix",293,148],["estimate",240,194]],([a,b,m,p,test,held=0,mode=0,guess=0],u)=>{
  const old=mode<0;
  const piece=(x,y,w,c)=>{
    R(x,y-17,w,34,steel,c,1);for(const h of [-17,11])R(x,y+h,w,6,c,"none",1);
  };
  if(!u.final){
    const wall=old?62.8:106-1.44*a;
    const same=old||a>0&&2*a===3*b;
    L(wall,12,wall,183,same?mint:dim,2,true);
    for(const [i,T] of [a,b].entries()){
      const c=i?gold:blue,L0=106,y=44+i*111,ext=(i?.18:.12)*T,x=L0-12*ext;
      L(wall,y-31,wall,y+31,same?mint:dim,2,true);L(L0,y-22,L0,y+22,dim,1,true);
      piece(x,y,407-x,c);ticks(106,y-8,406,y-8,10,7,1);
      R(407,y-24,15,48,steel,dim);bolt(414,y-13);bolt(414,y+13);
      if(old&&ext>3.601)R(x,y-15,wall-x,30,red,"none",0);
      collar(x,y,same?mint:c,6);
      W(218,y+5,i?"黄銅":"鋼",ink);W(328,y+5,n(ext,1)+" mm",ink);
      rail(140,y+46,270,T/45,9);W(63,y+46,"ΔT "+T+" K",c,15);
      collar(140+6*T,y+46,i===held?gold:c,i===held?10:4);
      const key=i?"brass":"steel",label=i?"黄銅棒を加熱":"鋼棒を加熱";
      const adjust=x=>i?[a,5*tick((x-140)/30,0,9),m,p,0,1,-1]:[5*tick((x-140)/30,0,9),b,m,p,0,0,-1];
      if(old)u.drag(key,label,140+6*T,y+46,adjust,"ΔT "+T+" K");else u.legacy(key,label,adjust);
    }
    if(old)u.archive?.("右端を固定した鋼棒と黄銅棒はどちらも 10 m。別々に加熱して、各棒の左端を元の位置から 3.6 mm 離れた緑の線に合わせよう。必要な温度上昇を比べる。",null,"2 本の棒は別々に加熱できる。基準線を越えると赤くなる。同じ長さの棒を同じだけ伸ばすとき、温度上昇が小さくて済むのはどちら？");
    else u.drag("socket","温度調節つまみをどちらかの棒の目盛りに置く",140+6*(held?b:a),90+held*111,(x,y)=>{
      const t=5*tick((x-140)/30,0,9);
      if(x>=115&&x<=442&&Math.abs(y-90)<=31)return [t,b,m,p,0,0,1];
      if(x>=115&&x<=442&&Math.abs(y-201)<=31)return [a,t,m,p,0,1,1];
      return [a,b,m,p,test,held,mode];
    },"ΔT "+(held?b:a)+" K");
    return [false,"ΔL = "+n(.12*a,1)+" / "+n(.18*b,1)+" mm · ΔT = "+a+" / "+b+" K",""];
  }
  // Integrate free strain from the anchor to each end. The fixed walls
  // clip only the drawing; negative values are virtual clearance, not travel.
  // Each matched pair selects a different test coupon. All three
  // structures have fixed clearances; the visual magnification of the
  // free extension is chosen per coupon, never per trial.
  const delta=a+b||50,scale=600/delta;
  const [lg,rg]=delta===25?[2.1,1.8]:delta===75?[3.6,7.2]:[4.8,2.7];
  const T=delta*test,X=t=>111+26*t,F=t=>T*(.012*Math.min(m,t)+.018*Math.max(0,t-m));
  const d=F(p),e=F(10)-d,left=lg-d,right=rg-e;
  const l=111-scale*d,r=371+scale*e,L0=111-scale*lg,R0=371+scale*rg,fix=X(p),joint=X(m)+scale*(F(m)-d);
  const start=Math.max(l,L0),end=Math.min(r,R0);
  const seam=fix+(joint-fix)*(m<p?(fix-start)/(fix-l||1):(end-fix)/(r-fix||1));
  R(13,55,L0-13,89,steel);R(R0,55,467-R0,89,steel);
  for(const px of [32,439])for(const y of [66,131])bolt(px,y,4);
  piece(start,98,seam-start,blue);piece(seam,98,end-seam,gold);
  for(const [x,y] of [[L0,start],[end,R0]])if(y>x){L(x,60,y,60,blue);L(x,53,x,66,blue);L(y,53,y,66,blue)}
  if(l<L0-1e-6)R(l,81,L0-l,34,red);if(r>R0+1e-6)R(R0,81,r-R0,34,red);
  W(75,21,n(left)+" mm",left<-.001?red:ink);
  W(405,21,n(right)+" mm",right<-.001?red:ink);
  W(240,21,"鋼 "+m+" m  +  黄銅 "+(10-m)+" m",ink);
  L(seam,55,seam,117,mint,5);R(seam-14,47,28,14,steel,mint,3);
  R(fix-14,116,28,11,gold,steel,2);L(fix,124,fix,148,gold,4);
  rail(111,148,260,p/10,10);
  const same=()=>[a,b,m,p,test,held,mode,guess];
  u.drag("joint","鋼と黄銅の継手を動かす",seam,55,(x,y)=>{
    if(!old&&(Math.abs(y-55)>35||x<seam+26*(2-m)-25||x>seam+26*(8-m)+25))return same();
    return [a,b,tick(m+(x-seam)/26,2,8),p,0,held,mode];
  },m+" + "+(10-m)+" m");
  u.drag("fix","固定具を動かす",fix,148,(x,y)=>{
    if(!old&&(Math.abs(y-148)>29||x<87||x>395))return same();
    return [a,b,m,tick((x-111)/26,0,10),0,held,mode];
  },"x = "+p+" m");
  const warm=()=>[a,b,m,p,1,held,-1],fit=Math.abs(left)+Math.abs(right)<.001;
  const ends=n(left)+" / "+n(right)+" mm";
  const hint=Math.abs(left+right)>.001?"まず左右のすき間を合計しよう。先ほどの 10 m の棒の伸びを今回の温度上昇に換算する。赤色は自由に伸びると壁を越える部分だ。":"全長はちょうどよい。壁を押す側に固定点を近づけよう。継手や固定具を動かすと、いったん元の温度に戻る。";
  if(old){
    u.archive?.("鋼と黄銅で 10 m の梁を組む。左の隙間は 4.8 mm、右は 2.7 mm。上の継手で各材料の長さを決め、下の固定具で支点を選ぼう。50 K 加熱したとき、両方の隙間がちょうど閉じて壁を押さないようにする。",null,null);
    W(240,172,n(p)+" m",gold);
    S(95,191,373,191,20,5,test?red:dim);lamp(438,191,test?red:gold);
    W(240,218,n(.12*a)+" mm   ·   "+a+" K + "+b+" K = "+delta+" K",ink,16);
    u.tap("warm","50 K 加熱して試す",438,191,warm);
    return [test&&fit,"ΔT = "+T+" K · "+m+" + "+(10-m)+" m · x = "+p+" m · "+ends,hint];
  }
  u.legacy("warm","50 K 加熱して試す",warm,"tap");
  // The lower pointer estimates the signed free movement of the seam.
  // On contact, the red overrun is an interference check, not elastic strain.
  // Range −10.8 … +7.2 mm covers all anchors on every coupon.
  const free=F(m)-d,mark=dx=>282+7*dx/.3,near=Math.abs(guess-free)<=.3000001;
  const signed=v=>(v>1e-6?"+":"")+n(v);
  W(56,150,n(p)+" m",gold);W(425,150,delta+" K");
  S(130,128,350,128,18,4,test?red:dim);
  L(30,194,450,194,dim,3);ticks(30,194,450,194,60,13,6);
  for(let j=-36;j<=24;j+=12)W(282+7*j,222,signed(.3*j),j?dim:ink);
  L(282,181,282,205,ink,2);
  if(test){
    const x=mark(free);
    L(282,172,x,172,near?mint:red,3);
    A(x,167,x,184,near?mint:red,2.5);
  }
  collar(mark(guess),194,gold,8);
  u.drag("estimate","継ぎ目の移動量を予想して加熱",mark(guess),194,(x,y)=>{
    if(x<10||x>470||Math.abs(y-194)>28)return same();
    return [a,b,m,p,1,held,mode,.3*tick((x-282)/7,-36,24)];
  },"Δx? "+signed(guess)+" mm");
  const report=test?signed(guess)+" / "+signed(free)+" mm":"? / ? mm";
  const explain="固定台から継ぎ目までの区間だけで考える。加熱すると継ぎ目は固定台から遠ざかる。下の目盛は左が負、右が正で、1 目盛は 0.3 mm。";
  return [test&&fit&&near,"ΔT = "+T+" K · "+ends+" · Δx "+report,
    !test?explain:!fit?hint:near?"両端の隙間がぴったり閉じた。固定台をもう一方の材料に移すと、継ぎ目はどちらに動くかな。":"両端の隙間がぴったり閉じた。下の目盛で予想の環と実測の矢印を比べ、向きと目盛の数を確かめよう。"];

});

lab("viscosity-reynolds","縮尺管で相似な流れ",
 "B の Re を A とそろえよう。針先を動かし、同じ時間で染料が金色の線まで進むようにする。局所速度の差は 0.25 m/s 以内。注入して確認しよう。",
 "Re には断面平均流速を使う。Re が同じでも染料の進む距離は異なる。十分に発達した円管内の層流では中心の速度は平均の2倍で、壁に近いほど遅い。",
 [0,1,0,0,0],[["speed",203,175],["needle",99,110],["pulse"]],([k,v,r,q,liveA,h,at],u)=>{
  const d=k?2:1,a=k?3:1,re=1000*v*d/a,z=h||0,ref=at||0;
  const sample=(state,p=z,record=ref)=>h==null&&p===0&&record===0?state:[...state,p,record];
  const dye=k?q:liveA,jet=2*v*(1-z*z/144),aim=2*r/1000*(1-ref*ref/144);
  const tip=84+22*d*z/12,spot=s=>Math.min(403,106+83*s);
  R(38,84-d*22,396,44*d,steel,blue);
  for(const x of [38,427]){
    R(x-5,78-d*22,12,12+44*d,steel,dim);
    for(const y of [82-d*22,86+d*22])bolt(x+1,y);
  }
  P([[37,84],[17,84],[17,221],[451,221],[451,84],[435,84]],dim,7);
  R(74,20,18,17,bg,dim,2);R(77,dye?29:23,12,dye?6:12,violet);
  L(83,14,83,23,dim,4);L(70,14,96,14,dim,5);
  P([[83,37],[83,tip],[106,tip]],gold,3);
  C(238,221,13,steel,dim);
  for(let i=0;i<3;i++)L(238,221,238+9*Math.sin(i*tau/3+v*u.t),221+9*Math.cos(i*tau/3+v*u.t),blue,2);
  ticks(115,185,423,185,14,9,2);
  L(105,84,417,84,dim,1.1,true);
  if(re<2300){
    line(48,t=>[382+24*(1-(2*t-1)**2),84+22*d*(2*t-1)],blue);
    for(let j=-3;j<=3;j++){
      const y=84+j*d*5;
      A(378,y,382+24*(1-(5*j/22)**2),y,blue,1.5);
    }
  }
  if(r&&r<2300){
    L(106,84+d*22-5,spot(aim),84+d*22-5,gold,2.5);
    L(spot(aim),84-d*22,spot(aim),84+d*22,gold,1.8,true);
  }
  if(dye){
    const amp=clip(.015*(re-2300),0,19),end=re<2300?spot(jet):385;
    const path=t=>[106+(end-106)*t,tip+(84-tip)*t*(re>=2300?1:0)+amp*t*Math.sin(43*t-9*u.t)*Math.cos(19*t+15*u.t)];
    line(100,path,violet,3);
    for(let i=0;i<7;i++)C(...path((i/7+v*.3*u.t)%1),2,ink);
    C(...path(1),5,violet,ink);
    if(re<2300&&106+83*jet>403)A(403,tip,422,tip,violet);
  }
  collar(99,tip,mint);
  W(258,20,(k?"B":"A")+"   D = "+d+" mm · ν = "+a+" mm²/s");
  W(69,148,v+" m/s",mint);
  W(193,148,"A  "+(r&&r<2300?n(aim)+" m/s":"—"),gold);
  W(349,148,"u  "+(dye&&re<2300?n(jet)+" m/s":"—"),violet);
  rail(115,175,308,(v-.5)/3.5,14);
  if(!u.final)u.tap("pipe","管を交換",59,175,()=>sample([1-k,v,r,0,0],0));
  u.drag("speed","流速を調整",115+88*(v-.5),175,x=>{
    const next=.5+.25*tick((x-115)/22,0,14);
    return sample(next===v?[k,v,r,q,liveA]:[k,next,r,0,0]);
  });
  u.drag("needle","管の直径に沿って針先を動かす",99,tip,(_,y)=>{
    const depth=tick((y-84)*12/(22*d),-11,11);
    return sample(depth===z?[k,v,r,q,liveA]:[k,v,r,0,0],depth);
  });
  if(!u.final)u.btn("ink","染料を注入して測る",()=>k?sample([k,v,r,re,0]):sample([k,v,re,0,1],z,z));
  else{
    u.legacy("ink","染料を注入して測る",()=>[k,v,r,re,0],"btn");
    u.btn("pulse","染料を注入し先端を比べる",()=>[k,v,r,re,0,z,ref]);
  }
  const same=q>0&&Math.abs(r-q)<1e-6,ok=Math.abs(jet-aim)<=.25+1e-9;
  const now=(k?"B ":"A ")+v+" m/s · "+(dye?"Re "+n(re):"注色待ち");
  return [same&&(h==null||ok),(u.final&&same&&h==null?"旧版の記録 · ":"")+now+(r&&(k||!liveA)?" · 試料 A  "+n(r/1000)+" m/s · Re "+r:"")+
    " · |r|/R = "+Math.abs(z)+"/12"+(dye&&re<2300?" · u = "+n(jet)+" m/s":"")+(u.final?" · uₐ = "+n(aim)+" m/s":""),
    !same?"vD/ν を比べ、直径と動粘度の違いを補う平均流速を探そう。針先を動かしても Re は変わらない。":
    !ok?(jet>aim?"紫が進みすぎた。管壁付近の流れは遅い。":"紫が遅れた。速度分布の矢印が長い方に針を動かそう。"):
    "平均流速が異なる管でも、違う流層を選ぶと染料は同時に着く。"];
});

lab("continuity-hydraulic","油圧ジャッキの戻し方",
 "ハンドルを横に動かして油路を切り替えます。左で押して 20 cm² の台を上げ、右で引いて給油。タンクは 30 cm³、満量のポンプは 40 cm³、1 目盛は 5 cm³。逆流させずに 3.25 cm 上げ、ポンプに 1 目盛以上残してください。",
 "ハンドルを水平に動かすと油路だけが変わります。台に送る油はポンプとタンクから来ます。三か所の合計量は移動しても変わりません。",
 [1,0,0,0,0],[["lever",89,141],["lever",165,141,165,69],["lever",89,69,89,141]],([k,p,h,l,m,mode=0],u)=>{
  const live=u.final&&mode>=0;
  if(u.final&&!live)u.archive?.("荷台の面積は20 cm²、ポンプは1目盛り5 cm³。まず最後まで押し、荷台を切り離して補給する。2回目で高さをちょうど3.25 cmにしよう。","荷台側を閉じてから補給すれば油は逆流しない。上昇量は送り込んだ油の体積を荷台の面積で割った値だ。");
  tank(51,35,76,155,128-12*p);tank(279,35,136,155,26+6*h);
  L(126,178,279,178,steel,14);L(126,178,k?279:207,178,k?mint:blue,3);
  for(const x of [51,279])R(x-5,190,x===51?86:146,10,steel,dim);
  ticks(416,164,416,68,16,12,4);
  L(89,39+12*p,89,57+12*p,dim,6);R(65,32+12*p,48,9,dim);
  for(const x of [286,407])L(x,152-6*h,x,164-6*h,ink);R(45,52+12*p,88,10,dim);
  R(273,152-6*h,148,12,gold);R(308,122-6*h,79,30,steel,mint);
  for(let j=0;j<=8;j++)L(133,57+12*j,j%2?144:150,57+12*j,dim,1);
  W(92,20,5*(live?8-p:p)+" cm³");W(345,217,n(h/4)+" cm");
  if(live){
    tank(194,42,57,74,5*(6+p-h));
    L(222,116,207,167,steel,7);
    W(222,20,5*(6+p-h)+" cm³",blue,17);
    for(let j=0;j<=14;j++)L(251,116-5*j,j%2?257:262,116-5*j,dim,1);
  }else {tank(177,62,61,54,32+2*(p-h));L(207,116,207,167,steel,7)}
  C(207,178,22,bg,k?mint:blue);if(k)A(225,178,260,178,mint,4);else A(207,119,207,155,blue,4);
  if(l)A(277,157,245,157,red,3);
  const old=(...a)=>u.final?[...a,-1]:a;
  const shift=()=>old(1-k,p,h,l,m|(!p&&h===8&&k===0?2:0));
  const pump=(x,y)=>{
    const v=tick((y-57)/12,k?Math.max(0,p-h):0,k?Math.min(8,16-h+p):8);
    const rise=k*(v-p);
    return old(k,v,h+rise,l+(rise<0?-rise:0),m|(v===8&&h+rise===8&&k?1:0));
  };
  u.btn("drain","油を戻して弁を初期化",p||h||l||m||!k?()=>u.final&&mode?[1,0,0,0,0,mode]:[1,0,0,0,0]:null);
  if(live){
    if(!mode){
      u.legacy("valve","切替弁",shift,"tap");
      u.legacy("ram","小さいピストンを押し引きする",pump);
    }
    const x=k?89:165,y=57+12*p;
    for(const side of [0,1]){
      const a=side?165:89,c=side?blue:mint;
      L(a,57,a,153,c,2,true);
      A(a,side?184:163,a,side?163:184,c,3);
    }
    L(89,y,165,y,ink,4);C(x,y,9,k?mint:blue,ink);
    L(441,86,457,86,gold,3);
    W(109,218,"5 cm³",ink,16);
    u.trace("lever","左右で切替、上下で送油",x,y,pts=>{
      let gate=k,d=p,H=h,lost=l;
      const push=y=>{
        // Only the selected vessel exchanges fluid with the pump.
        // Emptying the reservoir stops the handle at the remaining volume.
        const target=tick((y-57)/12,gate?Math.max(0,d-H):Math.max(0,H-6),gate?Math.min(8,d+16-H):8);
        if(gate){H+=target-d;lost+=Math.max(0,d-target)}
        d=target;
      };
      let a=x,b=y;
      for(const [v,t] of pts.slice(1)){
        if(v<56||v>193||t<35||t>176)continue;
        // Evaluate the stroke exactly at the spool changeover. A diagonal
        // move can pull oil back before the load is isolated.
        if(gate?v>127:v<=127){
          push(b+(127-a)*(t-b)/(v-a||1));
          gate=1-gate;
        }
        push(t);a=v;b=t;
      }
      return [gate,d,H,lost,0,1];
    });
    return [!l&&h===13&&p<=7,n(h/4)+" cm · "+(k?"台に接続":"補給槽に接続")+" · "+5*(8-p)+" + "+5*(6+p-h)+" cm³",
      l?"引くときに台が下がりました。油を戻してやり直し、先に右のレールに水平移動して台を切り離してから引いてください。":
      h===13?"必要な高さに達しました。どちらのレールなら台を下げずにポンプへ給油できますか？":
      "ポンプとタンクの上に残量が出ます。1 目盛押すと台はどれだけ上がりますか？ 横に動かしてから引き、1 回で大きく送る場合と何回かに分ける場合を試してください。"];
  }
  u.tap("valve","切替弁",207,178,shift);
  u.drag("ram","小さいピストンを押し引きする",89,57+12*p,pump,5*p+" cm³");
  return [k&&m===3&&h===13&&!l,n(h/4)+" cm · "+(k?"台に接続":"補給槽に接続")+" · "+5*(8-p)+" cm³",
    l?"逆流が起きた。油を戻して再試行しよう。ピストンを引く前に弁を補給タンク側に切り替える。":"最初に40 cm³押し込む。戻すときに油を失わず、補給後に残りの高さに必要な体積を求めよう。"];
});

// On a T–S diagram the areas under the two isotherms are the heats.
// Both horizontal strokes have to span the SAME entropy interval. A
// mismatched proposal, or one beyond the energy in the weight, stays on
// the drawing board. Only a feasible rectangle actually lowers the mass.
function heatCards(T,Tc,i,j){
  const X=t=>44+16*t,Y=t=>208-.36*t;
  const send=T*i/30,take=Tc*j/30,cost=send-take;
  const linked=i===j&&i>0,run=linked&&cost<=40+1e-8;
  return {send,take,cost,linked,run,X,Y,height:run?Math.max(0,2-cost/20):2};
}
kit.studio.heatCards=heatCards;
function reverseCycle(T,Tc,i,j,u){
  const {send,take,cost,linked,run,X,Y,height:h}=heatCards(T,Tc,i,j);
  const upper=[X(i),Y(T)],lower=[X(j),Y(Tc)];
  R(6,9,254,222,bg,dim,6);
  for(let a=0;a<=12;a++)L(X(a),Y(0),X(a),Y(500),steel,a%3?.75:1.6);
  for(let a=0;a<=500;a+=100){
    L(X(0),Y(a),X(12),Y(a),steel,1.1);
    W(24,Y(a),String(a),dim,11);
  }
  W(24,17,"K",ink,11);
  L(X(0),Y(0),X(12),Y(0),ink,1.6);
  for(let a=0;a<=12;a+=3)W(X(a),220,n(a/30,1),dim,11);
  W(200,17,"ΔS (J/K)",ink,12);
  if(i)R(X(0),Y(T),16*i,Y(0)-Y(T),red+"25","none",0);
  if(j)R(X(0),Y(Tc),16*j,Y(0)-Y(Tc),blue+"50","none",0);
  if(run)for(let x=X(0)+4;x<X(i)-2;x+=7)L(x,Y(Tc),x,Y(T),gold,3);
  else if(linked)P([[X(0),Y(T)],upper,lower,[X(0),Y(Tc)]],red,2,"none",true);
  for(const [p,c,key,label] of [[upper,red,"give","高温側の熱量"],[lower,blue,"draw","低温側の熱量"]]){
    L(X(0),p[1],...p,c,4);L(...p,p[0],Y(0),c,1.5,true);
    C(...p,7,bg,c,2);
    u.drag(key,label,...p,(x,y)=>{
      const width=tick((x-44)/16,0,12),temp=(208-y)/.36;
      return key==="give"?[2,20*tick(temp/20,18,25),0,Tc,width,j]:
        [2,T,0,30*tick(temp/30,6,10),i,width];
    });
  }
  const sy=191-36*h;
  L(306,53,396,53,dim,5);C(396,53,12,bg,dim,3);
  L(408,53,408,sy-13,ink,2);
  L(457,119,457,191,dim,3);ticks(457,119,457,191,4,-11,2);
  L(379,119,461,119,mint,1.5,true);
  R(385,sy-13,46,26,dim,gold,2);W(408,sy,"20 N",bg,13);
  W(421,218,n(h,2)+" m",ink,15);
  for(const [y,t,q,c,label] of [[25,T,send,red,"QH"],[153,Tc,take,blue,"QC"]]){
    R(271,y+15,96,48,bg,c,4);
    W(319,y+29,t+" K",ink,14);W(319,y+48,n(q,1)+" J",c,15);W(319,y,label,c,13);
  }
  if(run){
    A(282,148,282,94,gold,3);
    W(331,117,n(cost,1)+" J",ink,15);
  }else W(319,117,linked?"> 40 J":"ΔS",linked?red:dim,15);
  const result=run?" · h = "+n(h)+" m":linked?" · W > 40 J":" · ΔS = "+i+"/30, "+j+"/30";
  const reading=T+" K · "+n(send,1)+" J ⟵ "+Tc+" K · "+n(take,1)+" J"+result;
  const hint=!linked?"上端で放熱、下端で吸熱。横の 1 目盛りは 1/30 J/K。可逆サイクルでは両方の Q ÷ T が等しい。右端をそろえてみよう。":
    !run?"面積の差が 40 J を超えており、おもりが下まで降りても足りない。幅か温度差を小さくしよう。":
    "面積は温度と幅の積だ。放熱量と吸熱量の差から、おもりがどれほど下がるか計算し、熱量比と温度比を比べよう。";
  return [run&&send===120&&take===90,reading,hint];
}

lab("heat-engine-principle","二つの面積で熱機関を逆転させる",
 "今度はおもりが動力源。上端から 120 J を放出し、下端から 90 J を吸収する。二つの面積は温度とエントロピー変化の大きさ ΔS の積で、幅は同じ。端点を上下に動かして温度、左右で幅を選び、つながったときのおもりを見よう。",
 "正転では、吸熱量と放熱量の差がおもりを持ち上げる仕事になる。逆転するとヒートポンプになり、おもりが失った位置エネルギーと低温側から吸収した熱が高温側へ移る。理想可逆サイクルでは両端の熱量の大きさの比は絶対温度の比に等しい。",
 [1,500,0,300],[["give",188,64],["draw",188,100]],([stop,T,run,Tc,upper,lower],u)=>{
  if(u.final&&upper!=null)return reverseCycle(T,Tc,upper,lower,u);
  if(upper==null&&(u.final||run))u.archive?.();
  // Positive W lifts the load. The reverse cycle takes its only work input
  // from that same load. Each new setting restages the original trial.
  const initial=u.final?u.prior[0][0]:0,h=run?u.final?stop:2:initial;
  const work=20*(h-initial),hot=work*T/(T-Tc),cold=hot-work;
  const sy=v=>191-v*36;
  const pump=stop<initial,dir=pump?-1:1;
  for(let i=0;i<2;i++){
    const x=i?307:61,c=i?blue:red;
    for(let j=0;j<9;j++)R(x-45,64+11*j,90,6,c);
    R(x-39,57,78,109,steel,c);
    for(let j=0;j<4;j++)L(x-23,65+j*10,x+23,65+j*10,c,3);
    W(x,116,(i?Tc:T)+" K",ink);
    W(x,145,run?n(Math.abs(i?cold:hot),1)+" J":"—",c);
    L(x+(i?-39:39),143,i?233:137,143,dim,9);
    if(run&&work)A((i?251:118)-13*dir,143,(i?251:118)+13*dir,143,c,4);
  }
  R(137,98,96,77,bg,dim);R(144,125,82,42,steel);R(133,114,104,13,gold);
  for(let j=0;j<6;j++)C(152+13*j,145+8*Math.sin(j*3.9),3,mint);
  R(128,175,114,9,steel,dim);
  const y=sy(h),v=sy(stop);
  // The 4 m stop puts the top of the weight at y=35. Keep the return
  // sheave clear of it and meet both rims on their common upper tangent.
  const tilt=Math.atan2(-52,188)+Math.asin((41-14)/Math.hypot(188,52));
  const nx=Math.sin(tilt),ny=-Math.cos(tilt);
  L(185+41*nx,69+41*ny,373+14*nx,17+14*ny,dim,3);
  L(387,17,387,y-12,ink,2);
  C(373,17,14,steel,dim);bolt(373,17,5);
  C(185,69,41,bg,dim,5);
  for(let j=0;j<6;j++){
    const a=tau*(j/6+.21*h);
    L(185,69,185+35*Math.cos(a),69+35*Math.sin(a),steel,7);
  }
  const pin=185+27*Math.cos(tau*.21*h);
  L(pin,69+27*Math.sin(tau*.21*h),185,114,gold,6);C(pin,69+27*Math.sin(tau*.21*h),5,red);
  C(185,69,12,steel,gold);
  if(u.final)u.tap("run","弾み車を回して試運転",185,69,()=>[stop,T,1,Tc]);
  else{
    u.tap("lift","弾み車を回して試運転",185,69,()=>[stop,T,1,Tc,0,0]);
    u.legacy("run","弾み車を回して試運転",()=>[stop,T,1,Tc],"tap");
  }
  R(362,y-12,50,24,dim,gold,2);W(387,y,"20 N",bg,14);
  L(446,47,446,191,steel,5);ticks(446,47,446,191,8,-12,2);
  L(413,v,446,v,mint,5);C(446,v,9,bg,mint);
  W(420,224,stop+" m",mint);
  u.drag("stop","おもりの留め具",446,v,(x,y)=>[tick((191-y)/18,0,8)/2,T,0,Tc]);
  W(62,43,"QH",red);W(307,43,"QC",blue);
  if(u.final){
    rail(29,202,128,(T-340)/160,8);rail(189,202,128,(Tc-240)/80,8);
    for(const [x,v] of [[29,340],[157,500],[189,240],[317,320]])W(x,226,v+"",x<180?red:blue,15);
    u.drag("bath","高温熱源を選ぶ",29+.8*(T-340),202,x=>[stop,340+20*tick((x-29)/16,0,8),0,Tc]);
    u.drag("sink","低温熱源を選ぶ",189+1.6*(Tc-240),202,x=>[stop,T,0,240+10*tick((x-189)/16,0,8)]);
  }else W(170,212,"QH = 100 J     QC = 60 J",ink);
  const text=!u.final&&run?"h = "+h+" m · W = "+work+" J · "+(stop===h?"おもりが掛かった":stop>h?"おもりが届かない":"おもりが留め具を通過"):!run?"留め具 "+stop+" m":work?
    (work<0?"ヒートポンプ":"熱機関")+" · W = "+n(work)+" J · "+(work<0?"送熱 ":"吸熱 ")+n(Math.abs(hot),1)+" J · "+(work<0?"採熱 ":"放熱 ")+n(Math.abs(cold),1)+" J":
    "おもりが動かない";
  return [run&&hot===-120&&cold===-90,T+" / "+Tc+" K · "+text,
    stop>=initial?"位置エネルギーを取り出すには、留め具を初めの位置より下に移そう。高さ 1 目盛りの差は 10 J に相当する。":
    "ヒートポンプに必要な仕事は送熱量と採熱量の差。可逆なら、送熱量 ÷ 採熱量 = 高温 ÷ 低温。設定を変えると試運転前に戻る。"];
});

lab("density-lab","浮く試料を沈める",
 "30 g の試料がおもりの上に浮いている。左の目盛で押し下げる力を増やし、全没する最小の力を探そう。右に自由に浮くときの水位を記す。g は 10。",
 "自由に浮くとき排水の質量は試料の質量に等しい。全体が沈むと全体積分の水を押しのける。2つの体積の比が水中の割合。どちらの読みからもおもりの分を引く。",
 [0,0,10],[["press",24,98],["draft",419,95]],([p,m,v,line,force=0],u)=>{
  const live=u.final&&(line!=null||p===1&&m===1);
  // A centinewton displaces one extra millilitre until the specimen
  // reaches its stop. The thin plunger and stop displace negligible water.
  const amount=30+Math.min(10,force),q=live?80+amount:[60,80,120,110][p];
  const cut=206-1.25*q,guess=line??10;
  tank(40,24,185,182,q*1.25);
  R(30,206,207,12,steel,dim);R(49,201,166,5,dim);
  if(p){R(71,168,122,38,dim,gold);collar(131,167,gold,6)}
  // Block volume: three quarters lie below the surface when free.
  const top=live?cut-76*(1-amount/40):p===2?76:15;
  if(live){
    L(132,168,132,134,ink,2);L(91,134,173,134,dim,3);
    R(12,31,23,159,steel,dim);ticks(14,38,14,182,24,14,4,ink);
    R(10,34+6*force,28,8,gold);
    R(122,top-6,20,6,dim);L(132,23,132,top-6,ink,3);
    if(force)A(105,17,105,24+force*.68,red,2);
    W(179,20,(force/100).toFixed(2)+" N",ink,16);
  }
  if(u.final||p===2){
    if(!live&&p===2)L(131,167,131,152,ink,2);
    R(71,top,122,76,blue,ink);
    for(const x of [87,176])L(x,top,x,top+76,steel,3);
    for(let j=0;j<3;j++)L(106,top+21+j*12,156,top+21+j*12,ink,1.4);
    if(live||p>=2)L(41,cut,224,cut,mint,2);
  }
  for(const [bit,t,c] of [[1,80,gold],[2,120,mint],[4,110,violet]])if(m&bit){
    const y=206-1.25*t;
    R(43,y-4,20,8,c);L(63,y,129,y,c,1.6,true);
  }
  ticks(226,206,226,31,14,15,2);
  if(!u.final){
    groove(272,14,185,43);W(134,24,q+" mL");W(356,37,(m&1?"80":"?")+" / "+(m&2?"120":"?")+" mL");
    R(307,66,16,145,steel,dim);
    ticks(324,208,324,68,14,14,2);L(315,208,315,208-2*v,gold,3);W(400,128,v+" mL",mint);
  }else{
    const y=185-6*guess;
    W(353,20,"80 → 110"+" / "+(m&2?"120":"?")+" mL",ink,16);
    groove(286,56,166,137);
    R(302,65,134,120,steel,ink);
    R(302,y,134,185-y,blue);
    ticks(302,65,302,185,20,15,5,ink);
    L(292,y,450,y,mint,3);
    W(360,215,"V / V₀ = "+5*guess+"%",mint,17);
    W(134,227,q+" mL",ink,16);
    const sample=(t,fraction)=>[t>=10?2:3,m|4|(t>=10?2:0),v,fraction,t];
    u.drag("press","試料を押す力を調整",24,38+6*force,(_,y)=>sample(tick((y-38)/6,0,24),guess));
    u.drag("draft","浮かべたときの水位を記す",419,y,(_,y)=>sample(force,tick((185-y)/6,0,20)));
  }
  const measure=(x,y)=>[p,m,tick((208-y)/10,1,14)*5],sink=()=>[1,m,v],tie=()=>[2,m,v],snap=p?()=>[p,m|p,v]:null;
  if(u.final){
    u.legacy("measure","正味の排水量",measure);u.legacy("sink","おもりだけ",sink,"btn");
    u.legacy("tie","結んで沈める",tie,"btn");u.legacy("snap","水位を記録",snap,"btn");
  }else{
    u.drag("measure","正味の排水量",315,208-2*v,measure);
    u.btn("sink","おもりだけ",sink);u.legacy("tie","結んで沈める",tie,"btn");u.btn("snap","水位を記録",snap);
  }
  if(!u.final||line==null&&m===3)return [m===3&&v===40,(u.final?"旧版の記録 · ":"")+"ΔV = "+v+" mL · ρ = "+(m===3?n(30/v):"?")+" g/cm³","試料とおもり両方の排水量から試料だけの分を求めよう。"];
  const match=force===10&&Math.abs(2*guess-30)<=1;
  return [match,"おもり 80 mL · 浮遊 110 mL · "+n(force/100)+" N → "+q+" mL · "+5*guess+"%"+
    (m===7?" · ρ = "+n(30/40)+" g/cm³":""),
    force<10?"まだ一部が水面から出ている。1目盛ずつ押し、どこで水位が上がらなくなるか見よう。":
    force>10?"下の受け台が余分な力を支えている。力を弱めて、同じ水位を保つ最小の力を探そう。":
    match?"浮かぶと一部は水面から出る。この部分は水を押しのけない。":"全没時の正味の排水量が全体積。浮かべると排水量はいくら？ 水面より下が水中の部分。"];
});

lab("atmospheric-pressure","手動真空ベル",
 "最少の排気回数で 160 N 以上を支えます。弁を閉め、二本の矢印を左右に動かしてつり位置を、上下に動かして力を調節します。両方の支点を同時に 0 N にし、留め具にも力がかからないようにします。",
 "外圧は 100 kPa、開口部は 20 cm²。内外の圧力差に開口面積を掛けると下向きの力の大きさが求まります。両支点の荷重が同時にゼロになるには、張力の合計がこの力と釣り合い、各張力と中心からの距離の積も左右で等しくなります。",
 [0,0,0,160],[["valve"],["pump"],["valve"],["sling0",134,51],["sling1",254,86]],([v,m,k,force,mode=0,f1=80,d1=3,f2=80,d2=3],u)=>{
  const live=u.final&&mode>=0;
  if(u.final&&!live)u.archive?.("内部は 25 kPa のまま。排気 1 回で残った気体の半分を抜く。外圧は 100 kPa、開口面積は 20 cm²。160 N に耐える最少回数だけ排気し、弁を閉めてばねばかりで浮き上がらない最大の力を探そう。","定温定積で分子を半分抜くと内圧は半減。効果は次第に小さくなり、圧力差は外圧を超えない。");
  const p=100/2**m,F=2*(100-p),fail=k&&F<force;
  // The seats are five hole spacings from the central pressure line.
  // A negative seat reaction is carried by the safety catch.
  const diff=(f2*d2-f1*d1)/5,reaction=[(F-f1-f2+diff)/2,(F-f1-f2-diff)/2];
  R(50,194,270,15,dim);
  R(66,188,233,7,bg,steel,2);
  for(const x of [64,300]){
    R(x-6,171,12,26,steel,dim);R(x-10,170,20,8,(live?k&&reaction[x===64?0:1]<0:fail)?red:gold);
    bolt(x,199);
  }
  collar(182,65);line(44,s=>[182-121*Math.cos(Math.PI*s),194-121*Math.sin(Math.PI*s)],blue,4);
  for(let i=0;i<32/2**m;i++)C(119+19*(i%8),132+15*Math.floor(i/8),3,mint);
  P([[240,89],[240,52],[408,52],[408,91]],dim,5);
  R(382,91,52,91,steel,blue);R(374,182,68,11,dim);
  const y=71+(m%2)*32;
  R(404,y,8,63,dim);R(371,y-6,74,12,gold,dim);R(383,y+51,50,8,dim);
  C(332,52,17,steel,v?mint:red);
  if(v)L(309,52,355,52,mint,6);else L(332,29,332,75,red,6);
  const state=(q,t)=>mode?[q,t,0,force,mode,f1,d1,f2,d2]:[q,t,0,force];
  u.tap("valve",v?"弁を閉じる":"弁を開く",332,52,()=>state(1-v,m));
  u.tap("pump","排気",408,130,v&&m<5?()=>state(v,m+1):null);
  const spring=(x,y)=>[v,m,1,5*tick((280-y)/5,15,45),-1];
  if(live){
    if(!mode)u.legacy("pull","試験用の引く力を調節",v?null:spring);
    R(57,151,250,9,steel,dim);L(182,36,182,195,ink,1.5,true);
    for(let i=0;i<2;i++){
      const sign=i?1:-1,x=182+sign*24*(i?d2:d1),y=156-(i?f2:f1),color=i?blue:gold;
      const at=d=>182+sign*24*d;
      L(at(5),156,at(5),183,dim,4);
      for(let j=1;j<=4;j++){
        L(at(j),31,at(j),151,steel,1,true);
        C(at(j),156,3,ink);
      }
      for(let j=0;j<=15;j++)L(at(5),31+5*j,at(j%5?4.8:4.55),31+5*j,dim,1);
      W(at(2.5),13,(i?f2:f1)+" N × "+(i?d2:d1),color,16);
      A(x,156,x,y,v?dim:color,4);
      C(x,156,6,color,bg);collar(x,y,color);
      const change=(p,q)=>{
        if((p-182)*sign<8||(p-182)*sign>114||q<18||q>123)return mode?[v,m,k,force,mode,f1,d1,f2,d2]:[v,m,k,force];
        const h=tick((156-q)/5,10,25)*5,d=tick(sign*(p-182)/24,1,4);
        return i?[v,m,1,f1+h,1,f1,d1,h,d]:[v,m,1,f2+h,1,h,d,f2,d2];
      };
      u.drag("sling"+i,i?"右のつり位置と張力を調節":"左のつり位置と張力を調節",x,y,v?null:change,(i?f2:f1)+" N × "+(i?d2:d1));
      const load=reaction[i];
      if(k){
        const dx=at(5)+20*sign;
        if(load)A(dx,194,dx,194-clip(load,-24,58),load<0?red:mint,3);
        W(at(3),224,n(load,3)+" N",load<0?red:mint,16);
      }
    }
    W(396,221,n(p,3)+" kPa",blue,16);
    const free=k&&reaction.every(r=>!r);
    return [free&&m===3,n(p,3)+" kPa · ΣF "+(f1+f2)+" N · "+(k?n(reaction[0],3)+" / "+n(reaction[1],3)+" N":"—"),
      m>3?"必要以上に空気を抜いています。余分な 1 回を取り消し、前回足りなかった分を使って新しい限界を見積もってください。":
      v?"二本のロープを掛けるには弁を閉めます。前回の不足分から、内圧が半分になるとあと何 N 支えられるか考えてください。":
      !k?"穴の間隔が 1 目盛です。矢印を引くと下に左右の支点の荷重が出ます。正なら台が押され、負なら留め具が引き止めています。":
      !diff?"左右の力のモーメントは釣り合いました。各支点に残る力を確認してください。圧力差による力が 160 N に満たなければ、弁を開けてさらに排気します。":
      "先に浮くのはどちら側ですか？ その側のつり位置を中央に寄せると、両支点の力はどう変わりますか？"];
  }
  if(u.final){P([[52,31],[52,17],[167,17],[167,53],[182,53]],dim,2);S(52,31,52,280-force,5,5,gold)}
  A(182,75,182,75-force/4,k?fail?red:mint:dim);
  W(121,42,force+" N",fail?red:gold);
  if(u.final){
    L(32,55,32,205,ink);
    for(let i=0;i<=30;i++)L(32,55+5*i,i%5?37:45,55+5*i,dim);
    L(32,280-force,65,280-force,gold,2);
    u.drag("pull","試験用の引く力を調節",32,280-force,v?null:spring,force+" N");
  }else u.btn("test","160 N で引く",!v?()=>[v,m,1,force]:null);
  return [!!k&&m===3&&force===F,n(p,3)+" kPa · "+force+" N · "+(!k?"—":fail?"↑":"✓")+(k&&!u.final?" · ΔF = "+n(F-force)+" N":""),
    m>3?"今回は空気を抜きすぎた。排気を 1 回取り消して、耐えられる最大の力を比べよう。":v?"弁を閉めてから引こう。外圧と内圧の差に開口面積を掛けたものが、下向きの合力になる。":fail?"安全留めが浮き上がりを止めた。力が大きすぎるので、弱めるか内圧を変えよう。":"左の目盛りは 5 N 刻み。上へ引くほど力が大きくなる。耐えられる目盛りと耐えられない目盛りの境目を探そう。"];
});

lab("surface-tension","石けん膜の可動棒",
 "2 本の糸には、先ほどの膜全体の引く力と同じ張力がそれぞれかかる。右下の角で幅と移動距離を決め、同じ幅の破線から両面の面積を計 60 cm² 増やす。右の糸受けを動かし、棒に働く合力を ±0.25 mN 以内に。",
 "膜は両面で棒を引き、合計の力は 2γL。同じ幅のまま棒を動かすと面積だけが変わる。張力が等しい左右の糸の水平成分は打ち消し合い、鉛直成分は足し合わされる。",
 [5,1,0],[["corner",266,106],["yoke",242,138]],([a,m,h,mode=0,q=4,v=4],u)=>{
  if(u.final&&mode<0)u.archive?.("両面が引く膜をつり合わせる。1個2 mNのおもりを3個以上使う。つり合った棒を4 cm下げ、面積が変わっても力がつり合うか確かめよう。","膜は両面で引くので力は 2γL。棒の上下移動は面積を変えるだけで接触長は変わらない。",null);
  if(u.final&&mode>=0){
    // Each ideal take-up reel holds the measured force from the first
    // film, independent of the width of this one. The yoke follows the
    // bar. Both components use the same 8-unit (0.5 cm) square pitch.
    const c=106+8*a,b=106+16*a,y=58+16*h,T=.6*u.prior[0][0];
    const x=c+8*q,z=y+8*v,area=2*a*h,down=2*T*v/Math.hypot(q,v),force=.6*a-down;
    const balanced=Math.abs(force)<=.25,theta=deg(Math.atan2(q,v));
    R(84,20,271,9,steel,dim);ticks(106,29,346,29,15,8,5);
    for(const x of [106,b]){L(x,24,x,168,dim,4);collar(x,24)}
    R(106,31,16*a,27,steel,blue);
    if(h)R(106,58,16*a,16*h,bg,blue,2);
    for(let j=0;j<=6;j++)L(j%2?87:81,58+16*j,98,58+16*j,dim);
    L(101,58,b+8,58,ink,1.4,true);
    W(47,27,h+" cm",mint,16);W(c,11,a+" cm",ink,15);
    P([[88,y-5],[88,y+5],[100,y],[88,y-5]],gold,2);
    L(106,y,b,y,ink,5);
    for(let j=1;j<=3;j++)A(106+4*j*a,y-4,106+4*j*a,y-4-1.2*a,mint,2);
    collar(106,y);collar(b,y,gold,10);
    for(let j=2;j<=14;j++)for(let i=3;i<=8;i++)C(c+8*j,y+8*i,1.35,dim);
    L(c,y,c,z,violet,1.5,true);L(c,z,x,z,violet,1.5,true);
    L(c-8*q,z,x,z,dim,4);
    for(const side of [-1,1]){
      const p=c+side*q*8;
      L(c,y,p,z,gold,2.5);
      C(p,z,8,steel,gold,2);C(p,z,3,ink);
    }
    collar(c,y,gold,5);
    R(364,17,103,206,steel,dim,6);
    W(415,36,"θ "+n(theta,1)+"°",gold,15);
    W(415,58,"↔ "+q+"  ↕ "+v,ink,15);
    L(375,73,456,73,dim);W(415,91,"ΔA",dim,14);
    W(415,111,area+" cm²",area===60?mint:ink,16);
    L(375,125,456,125,dim);W(385,145,"ΔF",dim,14);
    if(balanced)L(427,152,451,152,mint,5);
    else A(439,152,439,152-Math.sign(force)*(9+1.5*Math.abs(force)),force>0?mint:gold,3);
    W(415,183,(force>1e-6?"+":"")+n(force,3),balanced?mint:ink,16);W(415,205,"mN",ink,14);
    const keep=()=>mode?[a,m,h,mode,q,v]:[a,m,h];
    u.drag("corner","右下の角で幅と移動距離を決める",b,y,(x,p)=>
      x>=134&&x<=362&&p>=38&&p<=174?[tick((x-106)/16,3,15),m,tick((p-58)/16,0,6),1,q,v]:keep(),a+" × "+h+" cm");
    u.drag("yoke","右の糸受けを動かして左も連動させる",x,z,(p,r)=>
      p>=c+2&&p<=c+129&&r>=y+9&&r<=y+80?[a,m,h,1,tick((p-c)/8,2,14),tick((r-y)/8,3,8)]:keep(),"θ "+n(theta,1)+"°");
    if(!mode){
      // Enter the original single-weight experiment on archived actions.
      const c=110+10*a,at=117+14*h+8*m,ok=Math.abs(.6*a-2*m)<1e-6;
      const more=()=>[a,m+1,0,-1],less=()=>[a,m-1,0,-1];
      u.legacy("width","枠の幅",x=>[tick((x-110)/20,3,15),m,0,-1]);
      u.legacy("slide","つり合った棒を下げる",ok?(x,r)=>[a,m,tick((r-105)/14,0,4),-1]:null);
      u.legacy("lower","つり合った棒を下げる",ok?(x,r)=>[a,m,Math.abs(x-c)<91&&r>=90&&r<=201?tick((r-105)/14,0,6):h,-1]:null);
      u.legacy("add","1個追加",m<6?more:null,"btn");
      u.legacy("remove","1個外す",m?less:null,"btn");
      u.legacy("hang","おもりを 1 個つり具へ移す",m<6?(p,q)=>Math.abs(p-c)<=57&&Math.abs(q-at)<=40?more():[a,m,h,-1]:null);
      u.legacy("unhook","おもりを右側に戻す",m?(p,q)=>p>=383&&q>=157?less():[a,m,h,-1]:null);
    }
    return [balanced&&area===60,"L "+a+" cm · Δh "+h+" cm · θ "+n(theta,1)+"° · ΔA "+area+" cm² · ΔE "+3*area+" μJ",
      area!==60?"まず破線から棒までの距離と膜の幅を比べよう。面積と表面エネルギーは、どちらも表と裏の 2 面分を数える。":
      balanced?"同じ 60 cm² でも、幅を広く、移動距離を短くしたら、糸は鉛直と水平のどちらに近づければよいかな。":
      "先ほどの合力におもりの重さを足すと糸 1 本の張力になる。糸受けは左右対称で、θ は鉛直から測る。マスを数え、鉛直の辺と斜辺の長さを比べよう。"];
  }
  const b=110+20*a,F=.6*a-2*m,y=105+14*h;
  const record=(v,w,z)=>u.final?[v,w,z,-1]:[v,w,z];
  R(90,31,336,8,steel,dim);
  ticks(110,39,410,39,15,10,5);
  for(const x of [110,b]){L(x,35,x,197,dim,4);collar(x,35)}
  R(110,37,20*a,y-37,steel,blue);L(110,y,b,y,ink,5);
  for(let j=0;j<3;j++)L(119+8*j,54,127+8*j,46,blue,1.6);
  for(const x of [110,b])collar(x,y);
  for(let i=1;i<=3;i++)A(110+5*i*a,y-8,110+5*i*a,y-44,mint);
  const c=(110+b)/2;L(c,y,c,y+12+8*m,gold,2);
  for(let j=0;j<m;j++)R(c-21,y+12+8*j,42,6,gold);
  W(c,19,a+" cm");
  W(55,29,"mN",dim,16);W(55,55,(F>1e-6?"+":"")+n(F),ink,17);
  if(Math.abs(F)>1e-6)A(46,119,46,119-5*F,F>0?mint:gold,4);
  else L(29,119,63,119,mint,6);
  W(62,211,m+" × 2 mN",gold,16);
  R(387,218,79,8,steel,dim);
  for(let j=0;j<6-m;j++)R(421,211-j*8,35,7,gold,steel,1);
  const at=y+12+8*m;
  L(c-27,at,c+36,at,dim,2);L(c+36,at-6,c+36,at,gold,2);collar(c+36,at,gold,5);
  u.drag("width","枠の幅",b,58,x=>record(tick((x-110)/20,3,15),m,0),"L = "+a+" cm");
  if(u.final){
    for(let j=0;j<=6;j++)L(74,105+14*j,94,105+14*j,dim);
    const balanced=Math.abs(F)<1e-6;
    u.legacy("slide","つり合った棒を下げる",balanced?(x,r)=>record(a,m,tick((r-105)/14,0,4)):null);
    u.drag("lower","つり合った棒を下げる",c,y,balanced?(p,r)=>
      Math.abs(p-c)<91&&r>=90&&r<=201?record(a,m,tick((r-105)/14,0,6)):record(a,m,h):null,"Δh "+h+" cm");
  }
  const more=()=>record(a,m+1,0),less=()=>record(a,m-1,0);
  u.legacy("add","1個追加",m<6?more:null,"btn");
  u.legacy("remove","1個外す",m?less:null,"btn");
  if(m<6)u.drag("hang","おもりを 1 個つり具へ移す",438,214-8*(5-m),(p,q)=>
    Math.abs(p-c)<=57&&Math.abs(q-at)<=40?more():record(a,m,h),m+" × 2 mN");
  if(m)u.drag("unhook","おもりを右側に戻す",c+36,at,(p,q)=>
    p>=383&&q>=157?less():record(a,m,h),m+" × 2 mN");
  return [m>=3&&Math.abs(F)<1e-6&&h===4,(u.final?"":"γL − mg = "+n(.3*a-2*m)+" mN · ")+"ΔF = "+n(F)+" mN · Δh = "+h+" cm · ΔA = "+2*a*h+" cm²",
    Math.abs(F)<1e-6?"右枠は動かさず、下側の棒を移そう。面積は両面の合計。":"cm と m の換算ともう一方の面に注意。"];
});

lab("calorimetry-mixing","捨てられない水",
 "混ぜた 300 g を残す。温水と冷水の注射器を引き、中央の弁を押す。先に同量の水を取り出してから新しい水を入れ、混合後を 50°C にしよう。",
 "取り出した水の熱量を、温水が加える熱量から引こう。冷水はさらに温度を下げる。最終温度は残った水と加えた水の質量による加重平均。",
 [30,0],[["hot",76,46],["cold",404,130],["exchange"]],([h,q,c],u)=>{
  const original=u.final&&c==null&&(q||h!==u.prior[0][0]);
  if(u.final){
    u.legacy("split","仕切りで分配",q?null:x=>[10*tick((x-88)/15.2,0,20),0]);
    u.legacy("pour",q?"新しいカップ":"分配弁を開く",()=>[h,1-q],"tap");
  }
  if(u.final&&!original){
    const start=20+u.prior[0][0]/5,hot=c==null?25:h,cold=c??25,out=hot+cold;
    const end=(start*(300-out)+hot*80+cold*20)/300,T=q?end:start;
    const Y=m=>156-1.3*m;
    for(const [i,m] of [hot,cold].entries()){
      const x=i?404:76,col=i?blue:red,y=Y(m);
      W(i?337:143,21,i?"20°C":"80°C",col,16);
      R(x-28,26,56,130,bg,dim,3);
      if(!q)R(x-25,y,50,156-y,col);
      ticks(x-26,26,x-26,156,20,13,5,ink);
      R(x-33,y-4,66,8,steel,col,2);
      P([[x,157],[x,181],[i?279:152,181],[i?279:152,133]],col,3);
      W(x,206,m+" g",ink,17);
      u.drag(i?"cold":"hot",i?"冷水を吸い上げる":"温水を吸い上げる",x,y,q?null:(_,y)=>{
        const amount=5*tick((156-y)/6.5,0,20);
        return i?[hot,0,amount]:[amount,0,cold];
      });
    }
    tank(154,106,124,115,90,T>=50?gold:blue);
    ticks(154,221,154,131,6,12,2);
    W(216,152,"300 g",ink,16);
    W(216,184,n(T,1)+"°C",ink,19);
    tank(298,112,42,109,q?out*.5:0,gold);
    ticks(298,221,298,121,10,10);
    P([[277,211],[291,211],[291,103],[319,103],[319,118]],dim,2);
    C(240,43,20,steel,gold);L(213,43,267,43,gold,5);
    W(240,83,"⇄ "+out+" g",gold,17);
    u.tap("exchange",q?"元の試料に戻す":"同量を入れ替える",240,43,q||out?()=>[hot,1-q,cold]:null);
    return [q&&T===50,"300 g · "+n(start)+" → "+n(T,1)+"°C · 80°C × "+hot+" g · 20°C × "+cold+" g",
      !q?"取った水は元は何度？ 1 g ずつ入れ替えると、温水と冷水は取り出した水よりそれぞれ何度高いか低い？":
      T>50?"熱量が多すぎる。温水を減らすか冷水を増やそう。弁を押すと元に戻る。":
      T<50?"試料筒の水は熱も持ち去った。弁を押して元に戻し、2本の注射器の効果を比べよう。":"2本を同時に変えてみよう。冷水を増やした分だけ温水も増やす必要がある？"];
  }
  const b=88+1.52*h,T=q?20+h/5:20;
  R(88,35,304,53,bg,dim);
  if(!q){R(88,37,b-88,49,steel,red);R(b,37,392-b,49,steel,blue)}
  W(98,17,"80°C · "+h+" g",gold);W(367,17,"20°C · "+(200-h)+" g",blue);
  for(let j=0;j<=20;j++)L(88+15.2*j,89,88+15.2*j,j%5?94:100,dim,1);
  R(b-8,29,16,7,gold,steel);L(b,32,b,96,ink,4);
  for(const x of [83,397]){R(x-5,32,10,59,steel,dim);bolt(x,41);bolt(x,82)}

  P([[119,88],[119,108],[212,108],[212,133]],red,3);
  P([[361,88],[361,108],[268,108],[268,133]],blue,3);
  P([[119,108],[91,108],[91,166]],dim,5);C(91,166,18,steel,gold);
  if(q)L(63,166,119,166,gold,6);else L(91,138,91,194,gold,6);
  tank(160,120,160,103,q?90:30,T>45?gold:blue);
  ticks(160,223,160,133,6,14,2);R(291,114,10,95,bg,dim);L(296,207,296,207-T,red,3);C(296,206,6,red);
  R(142,223,196,9,steel,dim);W(240,189,n(T)+"°C");
  W(389,178,q?"300 g":"100 g");
  if(original){
    u.tap("exchange","元の試料に戻す",91,166,()=>[25,0,25]);
    return [q&&h===150,"旧版の記録 · "+(q?300:100)+" g · "+n(T)+"°C","コップに入っていた冷水も含める。"];
  }
  u.drag("split","仕切りで分配",b,59,q?null:x=>[10*tick((x-88)/15.2,0,20),0]);
  u.tap("pour",q?"新しいカップ":"分配弁を開く",91,166,()=>[h,1-q]);
  return [q&&T===50,(q?300:100)+" g · "+n(T)+"°C",
    "50°Cは2つの温度の中間。最初からある冷水を数え、残りの量を配分しよう。"];
});

lab("u-tube-manometer","U字管の水面を戻す",
 "先ほど量った油を左右に分け、油柱の長さの差を前の水位差に合わせる。右のポンプで加圧または減圧し、水と油の境界を同じ高さにしよう。g＝10 m/s²。",
 "両境界が同じ高さなら、右のゲージ圧は左の油柱圧から右の油柱圧を引いた値。油柱を交換すればポンプも逆向きにする。",
 [0,0,1000],[["divide",188,216],["pump",396,100]],([k,p,r,left,total],u)=>{
  const amountOil=total??k*10,H=left??amountOil,J=amountOil-H,d=((H-J)*80-p)/100,h=102+2*d,v=102-2*d;
  const bend=Array.from({length:37},(_,i)=>[188.5-99.5*Math.cos(Math.PI*i/36),154+22*Math.sin(Math.PI*i/36)]);
  P([[89,28],...bend,[288,28]],steel,36);
  P([[89,h+8],...bend,[288,v+8]],blue,22);
  R(78,h,22,18,blue,"none",0);R(277,v,22,18,blue,"none",0);
  if(H)R(78,h-4*H,22,4*H,gold,"none",0);
  if(J)R(277,v-4*J,22,4*J,gold,"none",0);
  L(77,h,101,h,ink,1.4);L(276,v,300,v,ink,1.4);
  for(const x of [89,288]){R(x-23,22,46,8,steel,dim);R(x-20,137,40,7,steel,gold)}
  R(171,53,35,100,bg,dim);ticks(200,62,200,142,20,15,5);
  P([[288,23],[288,11],[396,11],[396,28]],dim,4);
  L(49,102,341,102,dim,1,true);
  const signed=a=>(a>0?"+":"")+n(a);
  // Compare the two water interfaces on one ruler. The coloured tops
  // of the oil columns must not be used as water-level readings.
  for(const [x,y,foot]of [[89,h,174],[288,v,184]]){
    L(x,y,foot,y,ink,1.7,true);
    L(foot-4,y,foot+4,y,ink,2.6);
    C(x,y,3,ink,bg,1);
  }
  if(h!==v)L(179,h,179,v,mint,2.6);
  W(187,36,"Δh "+signed(-d)+" cm",ink,16);
  const press=(a,b)=>[k,50*tick((164-b)/5.5,0,24),r];
  u.legacy("press","右の圧力",press);
  if(u.final){
    u.legacy("estimate","液体の密度を推定",x=>[k,p,400+100*tick((x-120)/20.5,0,8)]);
    const z=120+170*J/amountOil,w=116-.1*p,diff=Math.abs((u.prior[0][1]-80*amountOil)/100);
    W(187,17,"|Δh₁| = "+diff+" cm",ink,16);
    W(55,201,H+" cm",gold);W(342,201,J+" cm",gold);
    R(119,209,172,14,bg,dim);R(120,210,170,12,gold);
    ticks(120,211,290,211,2*amountOil,10,5,ink);R(z-6,205,12,22,steel,mint);
    L(120,216,120,193,dim,3);L(290,216,290,181,dim,3);
    u.drag("divide","油を左右に分ける",z,216,x=>[k,p,r,amountOil-tick((x-120)*amountOil/85,0,2*amountOil)/2,amountOil],
      H+" / "+J+" cm");
    L(396,16,396,216,dim,4);ticks(389,16,389,216,50,-14,5);
    L(373,116,417,116,ink,2);R(379,w-4,34,8,steel,mint);
    W(445,24,"+",mint,22);W(445,210,"−",blue,22);
    W(445,105,signed(p),ink,16);W(445,127,"Pa",dim,16);
    u.drag("pump","加圧または減圧",396,w,(_,y)=>[k,40*tick((116-y)/4,-25,25),r,H,amountOil],signed(p)+" Pa");
    if(p)A(288,p>0?29:43,288,p>0?43:29,red,2);
    if(left==null&&r===800&&p===800)return [true,"旧版の記録 · "+"Δh = 0 cm · 800 Pa · ρ = 800 kg/m³","水面が同じ高さになった。"];
    const amount=Math.abs(H-J),same=amount===diff;
    return [same&&d===0,"hₗ − hᵣ = "+signed(-d)+" cm · "+signed(p)+" Pa · "+H+" / "+J+" cm"+
      (same&&d===0?" · ρ = "+n(Math.abs(p)/(.1*amount))+" kg/m³":""),
      !same?"金色の油柱の長さの差を、前の水位差と比べよう。1 目盛動かして片方が 0.5 cm 長くなると、もう片方はどうなるかな。":
      (H-J)*p<0?"ポンプと長い油柱が水面を同じ向きに押している。油の配分は変えずに、ポンプの加圧と減圧を入れ替えてみよう。":
      "最初の水柱圧から水面の高低差に相当する圧力を引くと油柱全体の圧力が求まる。今回は両側の差だけが効く。"];
  }
  if(p)A(288,30,288,38+p/30,red);
  // The isolated dosing column expresses volume in equivalent pipe height.
  // Its scale is magnified, as is the independent water head on the right.
  R(24,37,22,129,bg,dim);
  P([[35,37],[35,23],[89,23],[89,33]],dim,3);
  if(H)R(27,160-9.6*H,16,9.6*H,gold);
  ticks(26,40,26,160,5,-13,1,ink);
  W(69,192,H+" cm",gold,17);
  R(386,27,20,137,bg,dim);
  if(p)R(389,164-p*.08,14,p*.08,blue);
  for(let i=0;i<=30;i++)L(382,164-4*i,i%5?391:403,164-4*i,ink,1);
  W(394,190,p/100+" cm H₂O",blue,16);W(394,214,p+" Pa");
  u.legacy("oil","油を注ぐ",k?null:()=>[1,p,r],"tap");
  u.drag("draw","油の注入量を設定",35,160-9.6*H,(_,y)=>{
    const h=2.5*tick((160-y)/24,0,5);
    return [h?1:0,p,r,h,h];
  },H+" cm");
  u.drag("head","水柱の高さでゲージ圧を設定",396,164-p*.08,(_,y)=>[k,50*tick((164-y)/4,0,30),r,H,H],p/100+" cm H₂O");
  return [false,H+" cm · "+p+" Pa · hₗ − hᵣ = "+n(-d)+" cm",""];
});

lab("metal-specific-heat","熱量計で公平に比べる",
 "質量が等しい新しい試料に交換します。中央の電極を左右の弧状のソケットに差して、1 目盛につき 225 J 与えます。両方の温度上昇を 10～20 K の範囲でそろえてください。より多くの熱が必要なのはどちらですか？",
 "前回は同じ熱量で、B は少ない質量でも同じだけ温まりました。今回は両方とも 100 g で、熱の損失は無視します。温度上昇も同じなら、必要な熱量の比が比熱の比です。",
 [150,0,0,0],[["contact",74,203],["contact",397,203]],([m,a,b,k,mode=0],u)=>{
  const live=u.final&&mode>=0,old=(...s)=>u.final?[...s,-1]:s;
  // Keep the original sample masses for replay of the old challenge.
  const previous=(m,a,b,k)=>{
    const dose=(p,q)=>Math.abs(q-85)>41?old(m,a,b,k):
      Math.abs(p-116)<62?old(m,1,b,0):Math.abs(p-355)<62?old(m,a,1,0):old(m,a,b,k);
    const slice=(p,q)=>{
      if(p<48||p>424||q<185)return old(m,a,b,k);
      const mass=25+5*tick((p-61)/10,0,35);
      return mass===m?old(m,a,b,k):old(mass,a,0,0);
    };
    if(!live||!mode){
      for(let i=0;i<2;i++){
        u.legacy("heat"+i,i?"B を加熱":"A を加熱",()=>i?old(m,a,1,0):old(m,1,b,0),"tap");
        if(live)u.legacy("take"+i,i?"B を選ぶ":"A を選ぶ",a&&b?()=>old(m,a,b,i+1):null,"btn");
      }
      u.legacy("grams","B の質量",p=>old(50+25*tick((p-235)/20,0,6),a,0,0));
    }
    return {dose,slice};
  };
  const {dose,slice}=previous(m,a,b,k);
  if(live){
    if(!mode){
      u.legacy("feed","900 J の加熱器を端子につなぐ",dose);
      u.legacy("slice","試料 B を切り分ける",slice);
    }
    [a,b]=mode?[a,b]:[0,0];m=100;
  }else if(u.final)u.archive?.("Aの記録を保ち、Bの質量をAと同じにして同じ900 Jを与える。比熱の大きい金属を選ぼう。","同じ熱量と質量なら温度上昇が小さいほど比熱は大きい。条件が違うと上昇幅だけでは比較できない。");
  [100,m].forEach((q,i)=>{
    const p=116+239*i,j=[a,b][i],t=live?225*j/[.45,.9][i]/q:j?900/[.45,.9][i]/q:0;
    R(p-66,43,132,89,bg,dim);
    R(p-57,121-q*.35,114,q*.35,steel,i?gold:blue);
    R(p-66,121,132,10,dim);R(p-58,43,116,5,steel,dim);
    S(p-54,114,p+54,114,14,5,(i?b:a)?red:gold);
    const side=live&&i?-1:1,probe=p+side*27;
    R(probe-5,35,10,73,bg,dim);
    if(!live||j)L(probe,102,probe,95-t*1.15,red,3);
    C(probe,101,5,live&&!j?dim:red);
    ticks(p+side*35,95,p+side*35,49,live?8:10,side*10,live?2:5);
    W(p,live?20:27,(i?"B":"A")+" · "+q+" g");
    if(live){
      // One socket closes one or more equal pulse circuits. Each test
      // uses a fresh specimen, not residual heat from an earlier pulse.
      W(p-side*21,63,j?n(t)+" K":"—",j?mint:dim,17);
      W(p,157,j?225*j+" J":"—",i?gold:blue,17);
      for(let h=1;h<=8;h++){
        const alpha=(h-1)*Math.PI/7,x=p-68*Math.cos(alpha),y=150+68*Math.sin(alpha);
        C(x,y,10,steel,h<=j?i?gold:blue:dim,2);
        C(x,y,5,h===j?mint:h<j?i?gold:blue:bg);
      }
      return;
    }
    if(k===i+1)lamp(p-74,95,mint);
    gauge(p-57,142,114,t/40,i?gold:blue);W(p,171,"ΔT "+n(t)+" K");
    C(p,85,12,bg,(i?b:a)?red:gold,2);
    for(const d of [-1,1])C(p+4*d,85,2.3,steel);
    u.btn("take"+i,i?"B を選ぶ":"A を選ぶ",a&&b?()=>old(m,a,b,i+1):null);
  });
  if(live){
    // A 225 J pulse raises 100 g of A by 5 K or 100 g of B by
    // 2.5 K. Both bars use one temperature scale.
    const tA=5*a,tB=2.5*b,yA=96-1.6*tA,yB=96-1.6*tB,dT=Math.abs(tA-tB);
    L(182,72,208,72,a?blue:dim,2);L(264,72,289,72,b?gold:dim,2);
    R(208,28,56,72,bg,dim);L(236,96,236,32,dim,2);
    W(195,32,"40",ink,15);W(195,96,"0",ink,15);W(277,43,"K",ink,15);
    for(let h=0;h<=8;h++){
      const y=96-8*h,r=h%2?3:6;
      L(236-r,y,236+r,y,dim,h%2?1:1.5);
    }
    if(a){
      R(216,yA,11,96-yA,blue,"none",0);
      for(let h=1;h<a;h++)L(216,96-8*h,227,96-8*h,bg,1.5);
      L(215,yA,236,yA,blue,2.5);
    }
    if(b){
      R(245,yB,11,96-yB,gold,"none",0);
      for(let h=1;h<b;h++)L(245,96-4*h,256,96-4*h,bg,1);
      L(236,yB,257,yB,gold,2.5);
    }
    if(a&&b){
      if(dT)R(233,Math.min(yA,yB),6,Math.abs(yA-yB),red,"none",0);
      else{L(214,yA,258,yA,mint,2.5);C(236,yA,4,mint);}
      W(236,13,"|A − B| "+n(dT)+" K",dT?ink:mint,16);
    }
    L(236,129,236,171,dim,5);
    R(217,106,38,32,steel,gold,3);
    C(236,151,10,gold,bg);
    W(236,189,"225 J",gold,16);
    const current=mode?[100,a,b,0,1]:[...u.prior[0]];
    const tip=(x,y)=>{
      const i=x>236?1:0,p=116+239*i;
      const angle=Math.atan2(Math.max(0,y-150),p-x),r=Math.hypot(x-p,y-150);
      if(y<126||r<44||r>92)return current;
      const j=1+tick(7*angle/Math.PI,0,7);
      return i?[100,a,j,0,1]:[100,j,b,0,1];
    };
    u.drag("contact","パルス加熱用の電極を差す",236,151,tip,(a?225*a:"—")+" / "+(b?225*b:"—")+" J");
    return [a>=2&&a<=4&&b===2*a,"Q "+225*a+" / "+225*b+" J · ΔT "+(a?tA:"—")+" / "+(b?tB:"—")+" K"+
      (a&&b?" · |A − B| "+n(dT)+" K":""),
      a&&b&&!dT&&tA<10?"温度上昇はそろったけれど、どちらも 10 K 未満だね。同じ上昇幅を保ちながら、両方に与える熱量をどう増やせばいいかな。":
      a&&b&&a===b?"同じ熱量と同じ質量で、温度上昇が小さいのはどちらですか？ そちらの比熱は大きいでしょうか、小さいでしょうか？":
      "左右の円弧で、それぞれ左から順に1〜8回のパルスを選べる。接続し直すたびに同じ質量の冷たい試料に替える。中央の2本の棒を比べて、1回で何 K ずつ上がるか考えよう。"];
  }
  // The cartridge delivers the same measured pulse to either socket.
  W(236,47,"900 J",gold,16);
  R(215,68,42,34,steel,gold,4);
  for(let j=0;j<2;j++)L(211+50*j,78,211+50*j,92,dim,5);
  W(236,128,"Q",gold,17);
  u.drag("feed","900 J の加熱器を端子につなぐ",236,85,dose,"900 J");
  const blade=61+2*(m-25);
  R(61,198,350,20,steel,dim,3);R(61,198,blade-61,20,gold);
  ticks(61,218,411,218,35,10,5);
  R(blade-4,191,8,30,mint,ink,2);
  W(26,208,"25",dim,15);W(449,208,"200",dim,15);
  u.drag("slice","試料 B を切り分ける",blade,206,slice,m+" g");
  return [m===100&&a+b===2&&k===2,"Δm = "+(m-100)+" g · ΔT = "+(a?20:"—")+", "+(b?n(1000/m):"—")+" K",m!==100?"加熱の前に 2 個の試料の質量を比べよう。B の質量を変えたら、もう一度加熱器をつなぎます。":"同じ質量で1度上げるのに多くの熱が必要なのはどちらかな。"];
});

// A fixed flexible link unfolds without stretching. All temperatures are
// steady-state values. The reservoir pair and three rod lengths stay fixed.
kit.studio.heatLink=function([a,b,c,,,,l,r,on]){
  const at=i=>[a,b,c].reduce((s,q,j)=>s+q*clip(i/12-j,0,1),0);
  const left=at(l),span=at(r)-left,equivalent=on?2*span/(span+2):span;
  const flow=60/(6-span+equivalent),bar=flow*equivalent/span,belt=on?flow-bar:0;
  const T=i=>100-flow*at(i)+(flow-bar)*clip(at(i)-left,0,span);
  const mid=(T(l)+T(r))/2;
  return {flow,bar,belt,T,mid,stops:[0,12,24,36,l,r].sort((x,y)=>x-y).filter((x,i,a)=>!i||x!==a[i-1])};
};
function heatBridge(s,u){
  const [a,b,c,k,m,mounted,l,r,on]=s;
  const {flow,bar,belt,T,mid,stops}=kit.studio.heatLink(s);
  const X=i=>60+10*i,Y=t=>227-(t-40)*1.03;
  const ref=[100,100-10*a,40+10*c,40];
  const set=(i,j,v)=>[a,b,c,k,m,mounted,i,j,v];
  const center=(X(l)+X(r))/2;
  R(50,155,380,77,bg,steel,4);
  for(let t=40;t<=100;t+=10)L(60,Y(t),420,Y(t),steel,1);
  P(ref.map((v,i)=>[X(12*i),Y(v)]),ink,2.2);
  P(stops.map(i=>[X(i),Y(T(i))]),gold,3);
  for(const j of [0,1,2]){
    const x=X(j*12),v=[a,b,c][j];
    R(x,92,120,37,[blue,gold,violet][v-1],dim);
    R(x+36,99,48,23,bg);
    W(x+60,110,v+" K/W",ink,13);
  }
  for(const [x,c] of [[40,red],[440,blue]]){
    R(x-13,86,26,49,steel,dim);
    for(let j=0;j<4;j++)R(x-17,90+11*j,34,6,c);
  }
  for(let j=0;j<=36;j++)L(X(j),131,X(j),j%12?137:144,ink,j%12?1:3);
  const y=on?56:44;
  const strand=[[X(l),y+5],[X(l),y],[X(r),y],[X(r),y+5]];
  P(strand,steel,10);P(strand,on?mint:dim,5);
  C(center,y,7,on?gold:steel,ink);
  for(const [i,j,key,label,color] of [[l,0,"hJaw","高温側の端子",red],[r,1,"cJaw","低温側の端子",blue]]){
    const x=X(i);
    L(x,y+5,x,on?91:79,steel,14);L(x,y+5,x,on?91:79,color,8);
    R(x-13,on?78:66,26,14,color,ink,3);
    C(x,Y(T(i)),5,color,ink,1.8);
    L(x,132,x,Y(T(i))-7,color,1.5,true);
    u.drag(key,label,x,on?84:72,(p,q)=>{
      if(q<38||q>128)return s;
      const v=tick((p-60)/10,j?l+4:1,j?35:r-4);
      return v===i?s:j?set(l,v,0):set(v,r,0);
    });
  }
  W(240,20,"2 K/W   ·   "+(on?n(mid,1)+"°C":"—"),mint,18);
  W(37,153,"100°C",ink,13);W(448,226,"40°C",ink,13);
  R(405,7,58,38,steel,dim,5);
  L(414,37,451,on?37:14,on?mint:gold,6);
  C(451,on?37:14,6,on?mint:gold,bg);
  u.tap("shunt",on?"レバーを上げる":"レバーを下ろす",434,26,()=>set(l,r,1-on));
  const split=Math.abs(bar-belt)<=.15,pass=!!on&&split&&Math.abs(mid-70)<=.6;
  return [pass,on?
    "棒の中"+" "+n(bar)+" W · "+"帯の中"+" "+n(belt)+" W · "+"帯の中央"+" "+n(mid,1)+"°C · "+"高温端"+" "+n(flow)+" W":
    "接続前の棒"+" "+n(T(l),1)+" / "+n(T(r),1)+"°C · ΔT = "+n(T(l)-T(r),1)+"°C · 10 W",
    !on?"端子間で元の温度は何度下がりますか。帯と熱抵抗が等しい区間を探して、レバーを下ろします。":
    !split?"熱流の大きい方の熱抵抗を増やすか減らすか考えましょう。端子を動かすと先に帯の接続が外れます。":
    !pass?"熱流は等分されました。両端子の外側の温度降下が等しければ、帯の中央は両端の平均温度になります。":"灰色の線は最初の 10 W の分布です。新しい温度分布は端子間で緩やかになり、両端で急になります。"];
}
lab("heat-conduction","接合部の修理",
 "熱抵抗 2 K/W の帯で棒の一部を橋渡しします。二つの端子を動かしてレバーを下ろし、定常状態での熱流の差を 0.15 W 以内、帯の中央を 70 ± 0.6°C にします。",
 "二つの経路の温度差は同じなので、熱抵抗が等しければ熱流は等分されます。帯の中央が 70°C なら両端子の外側の熱抵抗も等しくなります。帯をつなぐと全熱抵抗は下がり、両端の熱流は増えます。",
 [3,1,2,0,0],[["hJaw",220,72],["cJaw",300,72],["shunt"]],(s,u)=>{
  const [a,b,c,k,m,mounted]=s;
  const bridge=u.final&&s.length>6;
  if(u.final&&!bridge)u.archive?.(null,null,null);
  const rods=[a,b,c],T=[100,100-10*a,40+10*c,40],sensor=60+120*k;
  const state=(x,mask)=>mounted?[a,b,c,x,mask,1]:[a,b,c,x,mask];
  const temperature=pos=>{
    const j=Math.min(2,Math.floor(pos));
    return T[j]+(T[j+1]-T[j])*(pos-j);
  };
  const prev=u.prior[0],dual=u.final&&!!mounted;
  const old=prev?[100,100-10*prev[0],40+10*prev[2],40]:null;
  const mid=old?(old[1]+old[2])/2:0;
  const Y=t=>223-(t-40)*1.08,X=i=>60+120*i;
  rods.forEach((r,i)=>{
    const x=60+i*120,id=["C","A","B"][r-1];
    const fit=(p,q,current)=>{
      const j=tick((p-120)/120,0,2);
      if(Math.abs(p-120-120*j)>55||Math.abs(q-96)>31||i===j)return state(k,m);
      const next=rods.slice();
      [next[i],next[j]]=[next[j],next[i]];
      return current?[...next,0,0,1]:[...next,0,0];
    };
    u.legacy("rod"+i,r+" K/W",(p,q)=>fit(p,q,false));
    if(bridge)u.legacy("fit"+i,"棒を入れ替える "+id,(p,q)=>fit(p,q,true));
    else u.drag("fit"+i,"棒を入れ替える "+id,x+60,96,(p,q)=>fit(p,q,true));
  });
  for(const i of [0,1]){
    u.legacy("join"+i,i?"右の2本を入れ替える":"左の2本を入れ替える",()=>i?[a,c,b,0,0]:[b,a,c,0,0],"tap");
  }
  u.legacy("meter","接触温度計を動かす",x=>{
    const j=tick((x-60)/120,0,2);
    return [a,b,c,j,j?m|(1<<(j-1)):m];
  });
  (bridge?u.legacyTrace:u.trace)("profile",dual?"2本の測温針を動かす":"レールに沿って温度分布を測る",sensor,55,points=>{
    const [p,q]=points.at(-1);
    if(p<42||p>438||Math.abs(q-55)>31)return state(k,m);
    const pos=tick((p-60)/10,0,36)/12;
    const seen=m|(u.trail(points,180,55,17)?1:0)|(u.trail(points,300,55,17)?2:0);
    return state(pos,seen);
  });
  if(bridge)return heatBridge(s,u);
  for(const x of [40,440]){
    R(x-14,60,28,73,steel,dim);
    for(let j=0;j<6;j++)R(x-18,66+j*11,36,6,x===40?red:blue);
  }
  L(60,55,420,55,dim,3);
  rods.forEach((r,i)=>{
    const x=60+i*120,id=["C","A","B"][r-1];
    R(x,74,120,42,[blue,gold,violet][r-1],dim);
    R(x+55,69,10,52,bg,dim);bolt(x+60,96);
    R(x+15,81,25,28,bg,steel,3);W(x+28,95,id,ink,18);
    if(!dual)W(x+60,134,[m&1,m===3,m&2][i]?r+" K/W":"?",ink,16);
  });
  R(50,150,380,79,bg,steel,4);
  [180,300].forEach((x,i)=>{
    L(x,46,x,117,ink,1.7,true);L(x,151,x,225,steel,1.2,true);
    if(!dual)W(x,25,(m&(1<<i)?T[i+1]:"—")+"°C",mint);
    if(m&(1<<i))C(x,Y(T[i+1]),5,gold);
  });
  if(old){
    P(old.map((t,i)=>[X(i),Y(t)]),dim,2);
    if(dual)for(const i of [1,2])C(X(i),Y(old[i]),4,bg,ink,1.4);
  }
  for(let i=0;i<3;i++)if([m&1,m===3,m&2][i])L(X(i),Y(T[i]),X(i+1),Y(T[i+1]),gold,3);
  W(48,25,"100°C");W(432,25,"40°C");
  R(sensor-11,47,22,11,gold,dim);L(sensor,55,sensor,74,gold,4);
  C(sensor,Y(temperature(k)),4,gold,ink);
  if(!dual)return [!mounted&&m===3&&T[1]===80&&T[2]===50,
    (u.final?"旧版の記録 · ":"")+"Q/t = 10 W · "+[1,2].map(i=>m&(1<<(i-1))?T[i]+"°C":"—").join(" / ")+" · T = "+n(temperature(k),1)+"°C",
    "棒を2本入れ替え、レールで2接点を測り直そう。各棒の温度降下は灰色のどの区間に当たる？"];
  // The centre follower traces the profile. The two tips are half a rod apart.
  L(sensor-30,44,sensor+30,44,mint,3);
  const pair=[k-.25,k+.25].map((pos,i)=>{
    const x=X(pos),touch=pos>=0&&pos<=3;
    L(x,44,x,74,touch?mint:red,3);C(x,74,4,touch?mint:red,bg);
    if(!touch)return null;
    const t=temperature(pos);
    C(x,Y(t),5,mint,ink);
    return t;
  });
  const contact=pair.every(t=>t!==null),[h,l]=pair;
  const mean=(h+l)/2,drop=h-l,d=mean-mid;
  W(240,24,pair.map(t=>t==null?"—":n(t,1)+"°C").join("  /  "),mint,18);
  W(240,134,"("+old[1]+" + "+old[2]+") / 2 = "+mid+"°C",ink,17);
  if(contact)L(sensor-30,Y(h),sensor+30,Y(l),mint,2);
  return [contact&&Math.abs(d)<=2&&Math.abs(drop-10)<=1,
    "灰線 "+mid+"°C · "+(contact?"ΔT = "+n(drop,1)+"°C · T̄ = "+n(mean,1)+"°C":"両針の接触を確認"),
    !contact?"緑の針を2本とも棒に当てよう。灰色の折れ線には前の接点の温度が残っている。":
    Math.abs(drop-10)>1?"半本で 10°C 下がる。灰線で1本分の温度降下が 20°C の棒を探し、どこにつなぐか考えよう。":
    Math.abs(d)>2?"温度差は合っている。区間全体が熱すぎるか冷たすぎるなら、左側で何度下げる必要がある？":"温度差と平均が両方合った。"];
});

lab("newton-cooling","冷却のリレー",
 "80°C の試料を計3区間、両方の槽に1回ずつ通す。先に使う槽から切替ピンを取り、グラフ上の予測点へ動かす。横は時刻、縦は温度。最後は 20°C で一定にしよう。",
 "2 区間後には温度差が元の 4 分の 1 になる。次の水槽と同じ温度に既になっていれば、最後の水槽では温度が変わらない。",
 [80,0,80,1,0],[["switch0",286,133]],([T,m,q,h,t,program=0,expected=0],u)=>{
  if(u.final&&m&&!program)u.archive?.("80°C の試料を 0°C と 20°C の水槽に 1 回ずつ入れ、合計 3 区間で 20°C にしよう。1 区間ごとにその水槽との温度差は半分になる。",null,null);
  if(u.final&&(!m||program)){
    // The two carrier hooks share one recorder. The shutter marks a
    // forecast; only its time controls the actual change of bath.
    const X=d=>62+112*d,Y=temp=>169-1.8*temp;
    for(let j=0;j<=8;j++){
      L(62,Y(10*j),398,Y(10*j),j===2?blue:steel,j===2?1.7:1.1,j===2);
      if(j%2===0)W(30,Y(10*j),j*10+"°",ink,15);
    }
    for(let i=0;i<=6;i++){
      L(X(i/2),21,X(i/2),169,steel,i%2?1:1.7);
      W(X(i/2),183,i/2,ink,15);
    }
    W(443,182,"Δt",dim,15);
    const curve=(d,v,start,end,c,w)=>line(24,r=>[X(start+d*r),Y(end+(v-end)/2**(d*r))],c,w);
    for(const [,used,mid,last,total]of u.prior){
      if(used!==3)continue;
      const dur=total-last,first=Math.abs(mid-80/2**dur)<1e-7?0:20;
      curve(dur,80,0,first,dim,1.6);curve(last,mid,dur,20-first,dim,1.6);
      C(X(dur),Y(mid),3,ink);
    }
    const x=X(3-h),v=program===1?0:20;
    if(program){
      const y=Y(q),ey=Y(expected);
      curve(3-h,80,0,v,gold,3);curve(h,q,3-h,20-v,mint,3);
      L(x,166,x,y,dim,1.7,true);L(x,y,x,ey,red,2.3);
      C(x,y,5,mint,bg);R(x-8,ey-8,16,16,"none",gold,2);
      C(X(3),Y(T),5,mint,bg);
      W(439,46,n(T,1)+"°",mint,15);
      W(439,74,n(expected)+"°",gold,15);
    }
    C(62,Y(80),5,gold,bg);
    for(const i of [0,1]){
      const x=144+192*i,c=i?gold:blue;
      R(x-79,199,158,34,steel,c,5);W(x+17,216,i?"20°C":"0°C",ink);
      collar(x-42,216,c,10);
      u.drag("switch"+i,i?"室温槽から始める切替点を予測":"氷水槽から始める切替点を予測",x-42,216,(p,r)=>{
        if(p<70||p>390||r<12||r>184)return [T,m,q,h,t,program,expected];
        const a=tick((p-62)/56,1,5)/2,b=3-a,pred=5*tick((169-r)/9,0,16);
        const s=20*i,mid=s+(80-s)/2**a,end=20-s+(mid-20+s)/2**b;
        return [end,3,mid,b,3,1+i,pred];
      },program===i+1?(3-h)+" Δt · □ "+expected+"°C":null);
    }
    if(!m){
      for(const i of [0,1])u.legacy("bath"+i,i?"室温の水槽":"氷水槽",()=>{
        const temp=20*i+(80-20*i)/2**h;
        return [temp,1<<i,temp,h,h];
      },"tap");
      u.legacy("duration","次の浸漬時間（区間数）",x=>[T,m,q,1+tick((x-175)/130,0,1),t]);
      u.legacy("immerse","試料を水槽の出口の目盛りへ動かす",(p,y)=>{
        const i=p<240?0:1,d=tick((p-14-248*i)/34,1,5)/2,temp=20*i+(80-20*i)/2**d;
        return Math.abs(p-116-248*i)>90||y<116||y>218?[T,m,q,h,t]:[temp,1<<i,temp,d,d];
      });
    }
    if(program)u.btn("replace","熱い試料に戻す",()=>[80,0,80,1,0]);
    return [!!program&&T===20&&q===expected,program?
      v+"°C → "+(20-v)+"°C · "+(3-h)+" Δt · □ "+expected+"°C · ● "+n(q)+"°C → "+n(T)+"°C":"80°C · 3 Δt",
      !program?"灰色の線はこれまでの2回の記録。切り替えた後のグラフを水平にするには、何度で次の槽に入ればよい？":
      T!==20?"丸は実測、四角は予測。切り替えた後にも温度が変わるなら、槽の順番と切替時刻を見直そう。":"切り替えた後は等温になった。実測曲線の傾きが変わる位置に予測の四角を合わせよう。"];
  }
  // Identical constant-speed carriers. The exit location encodes elapsed
  // time, in half-intervals. The graph always uses the same time scale.
  const X=s=>48+67*s,Y=v=>101-v;
  const first=(mask,q,h,t)=>mask===1||mask===3&&Math.abs(q-80/2**(t-h))<1e-8?0:20;
  const draw=([T,m,q,h,t],color,w)=>{
    if(!m)return;
    const bath=first(m,q,h,t),a=m===3?t-h:t,b=20-bath;
    line(36,s=>[X(a*s),Y(bath+(80-bath)/2**(a*s))],color,w);
    if(m===3)line(36,s=>[X(a+h*s),Y(b+(q-b)/2**(h*s))],color,w);
    C(X(a),Y(q),4,color,bg);
    if(m===3)C(X(t),Y(T),5,color,bg);
  };
  for(let j=0;j<=4;j++){
    const y=Y(20*j);
    L(48,y,383,y,steel,1.4,j>0);
    if(j%2===0)W(22,y,j*20+"°",dim,15);
  }
  for(let j=0;j<=5;j++)L(X(j),16,X(j),104,steel,1.3);
  if(u.prior.length)draw(u.prior.at(-1),dim,2);
  draw([T,m,q,h,t],gold,3);
  C(X(0),Y(80),5,gold,bg);
  W(431,34,n(T,2)+"°",mint,17);W(431,76,t+" Δt",gold,17);
  const last=!m?-1:m===3?1-first(m,q,h,t)/20:m-1;
  const where=(i,d)=>14+248*i+68*d;
  const x=m?where(last,m===3?h:t):240;
  const dwell=(i,d)=>{
    const v=20*i,f=v+(T-v)/2**d;
    return [f,m|(1<<i),m?q:f,d,t+d];
  };
  for(let i=0;i<2;i++){
    const cx=116+248*i,used=m&(1<<i);
    tank(cx-87,127,174,62,48,blue);
    if(!i)for(const j of [-1,1])R(cx+59*j-11,146,22,16,blue,ink,3);
    L(cx-77,152,cx+77,152,dim,6);
    W(cx,117,20*i+"°C"+(used?" ✓":""),used?mint:blue,16);
    for(let j=1;j<=5;j++){
      const p=where(i,j/2);
      C(p,152,5,bg,used?dim:gold,2);
      W(p,207,j/2,j%2?dim:ink,15);
    }
    W(cx,229,"Δt",dim,15);
    u.legacy("bath"+i,i?"室温の水槽":"氷水槽",used?null:()=>dwell(i,h),"tap");
  }
  R(x-12,136,24,35,T>50?red:T>20?gold:blue,ink,5);
  L(x,132,x,170,steel,2);
  u.legacy("duration","次の浸漬時間（区間数）",m===3?null:x=>[T,m,q,1+tick((x-175)/130,0,1),t]);
  u.drag("immerse","試料を水槽の出口の目盛りへ動かす",x,152,m===3?null:(p,y)=>{
    const i=p<240?0:1;
    return m&(1<<i)||Math.abs(p-116-248*i)>90||y<116||y>218?[T,m,q,h,t]:
      dwell(i,tick((p-14-248*i)/34,1,5)/2);
  },m?h+" Δt":null);
  u.btn("replace","熱い試料に戻す",m?()=>[80,0,80,1,0]:null);
  const reading="80"+(m?" → "+n(q):"")+(m===3?" → "+n(T):"")+"°C · t = "+t+" Δt";
  return [m===3&&T===20&&t===3,reading,
    m===3&&t!==3?"各水槽を通るのは 1 回だけです。1 目盛りは半区間です。まず合計時間を確かめよう。":
    "灰色の線は前の記録です。どちらの水槽を先に使えば、次の水槽と同じ温度になって曲線が水平になるかな？"];
});

lab("four-stroke-engine","4 ストロークのバルブタイミング",
 "カム盤を時計回りに読む。IN または OUT から、弁を開く区間の丸をなぞろう。1点は 90° 分で、描き直しもできる。赤い点火ピンを回して点火角を決める。下の目盛りで動きを確認し、クランクを押して2回転試す。",
 "クランク軸が 720° 回って 4 行程が終わる間に、カム軸は 360° 回る。バルブの開閉の重なりや点火の進角は考えない。初めの下降で吸気し、圧縮して上死点で点火。最後の上昇で排気する。",
 [1,0,1,0,2,-1],[["intakeArc",393,58],["pin",345,196],["exhaustArc",297,58],["run"]],([ratio,t,i,s,o,test,im=1<<i,om=1<<o],u)=>{
  const a=rad(t),cam=t/ratio,j=u.final?Math.floor(cam/90)%4:0;
  const px=118+30*Math.sin(a),py=192-30*Math.cos(a),h=py-Math.sqrt(82**2-(px-118)**2)-9;
  const intake=u.final?!!(im&(1<<j)):t<180,exhaust=u.final&&!!(om&(1<<j)),fire=u.final&&s===j&&cam%90===0;
  R(47,42,142,105,bg,dim);R(52,45,132,h-45,fire?red:j===3?dim:steel);
  for(let m=0;m<16;m++)C(60+16*(m%8),48+(h-50)*(.2+.6*Math.floor(m/8)),2.4,j===3?bg:j===2?gold:blue);
  R(45,h,146,16,dim);for(const y of [h+4,h+11])L(48,y,188,y,bg,2);
  for(const x of [47,189]){R(x-5,36,10,115,steel,dim);bolt(x,142)}
  for(const side of [-1,1]){
    const x=118+side*43,on=side>0?exhaust:intake,y=44+(on?11:0);
    P([[x+side*60,25],[x,25],[x,44]],side<0?blue:gold,11);
    L(x,14,x,y,ink,4);L(x-13,y,x+13,y,on?mint:steel,5);
    if(on)A(x-15,25,x+15,25,bg,2.5);
  }
  R(112,16,12,30,ink,steel);ticks(112,18,112,39,4,-12,1,dim);
  if(fire)P([[118,46],[114,52],[122,54],[115,64]],gold,3);
  C(118,192,37,bg,dim,4);rim(118,192,34,0,tau,24,steel,6);
  L(118,192,px,py,gold,10);L(px,py,118,h+9,ink,8);
  collar(118,h+9);collar(px,py,gold,8);bolt(118,192,5);
  W(41,192,t+"°",gold);
  if(!u.final){
    groove(231,8,236,219);W(347,30,"16 T  →  "+(16*ratio)+" T",ink);
    const r=16*ratio,d=111,f=Math.asin((r-16)/d);
    for(const k of [-1,1])L(270-16*Math.sin(f),103+k*16*Math.cos(f),381-r*Math.sin(f),103+k*r*Math.cos(f),steel,6);
    for(const [x,y,R1,angle] of [[270,103,16,a],[381,103,r,rad(cam)]]){
      C(x,y,R1,steel,dim,4);rim(x,y,R1+2,0,tau,R1,ink,4);
      L(x,y,x+R1*Math.sin(angle),y-R1*Math.cos(angle),gold,4);bolt(x,y);
    }
    W(347,167,cam+"°",mint);
    rail(266,193,162,(ratio-1)/2,2);
    for(let k=0;k<3;k++)W(266+81*k,215,16*(k+1)+" T",ink,14);
    u.drag("gear","カム軸のスプロケットを選ぶ",266+81*(ratio-1),193,x=>[1+tick((x-266)/81,0,2),0,i,s,o,test],16*ratio+" T");
    u.drag("crank","右回りに下死点まで回す",px,py,(x,y)=>[ratio,15*tick(deg(Math.atan2(Math.max(0,x-118),192-y))/15,0,12),i,s,o,test],t+"°");
  }else{
    // Two replaceable cam profiles. Each recorded pad opens the valve
    // for its entire quarter turn. The ignition pin is instantaneous.
    const pos=(r,q)=>[345+r*Math.sin(q*tau/4),106-r*Math.cos(q*tau/4)];
    C(345,106,99,steel,dim,2);C(345,106,86,bg,dim,1.5);
    for(let h=0;h<4;h++){
      const col=h===test?red:dim;
      L(...pos(49,h),...pos(89,h),col,2.5);
      const [x,y]=pos(61,h);
      W(x,y-(h%2?16:0),h*90+"°",h===test?red:ink,14);
      for(const [n,bits]of [im,om].entries()){
        const on=bits&(1<<h),c=n?gold:blue;
        line(12,t=>pos(n?54:79,h+.16+.68*t),on?c:steel,on?7:4);
      }
      C(...pos(68,h+.5),6,dim,ink,1.5);
    }
    L(...pos(15,cam/90),...pos(45,cam/90),mint,4);bolt(345,106);
    const pin=pos(90,s);
    C(...pin,10,red,ink,1.7);
    for(const n of [0,1]){
      const x=n?375:315,c=n?gold:blue;
      R(x-19,90,38,51,steel,c,5);W(x,131,n?"OUT":"IN",c,15);
      u.trace(n?"exhaustArc":"intakeArc",n?"排気カムを描く":"吸気カムを描く",x,106,pts=>{
        let mask=0;
        for(let h=0;h<4;h++)if(u.trail(pts,...pos(68,h+.5),24))mask|=1<<h;
        if(!mask)return [ratio,t,i,s,o,test,im,om];
        const bit=Math.log2(mask&-mask);
        return [ratio,0,n?i:bit,s,n?bit:o,-1,n?im:mask,n?mask:om];
      });
    }
    u.drag("pin","点火ピンを回す",...pin,(x,y)=>{
      const slot=(Math.round(2*Math.atan2(x-345,106-y)/Math.PI)+4)%4;
      return [ratio,0,i,slot,o,-1,im,om];
    },s*90+"°");
    for(const [idx,key]of ["in","spark","out"].entries())
      u.legacy(key,["吸気カム","点火接点","排気カム"][idx],x=>[ratio,0,...put([i,s,o],idx,tick((x-301)/49,0,3)),-1]);
    rail(291,220,157,t/720,8);W(250,220,cam+"°",mint);
    u.drag("inspect","カム角を確認",291+157*t/720,220,x=>[ratio,90*tick((x-291)*8/157,0,8),i,s,o,-1,im,om],n(cam,1)+"°");
    u.tap("run","2 回転試す",px,py,()=>{
      // Compare actual contacts on the camshaft with the gas exchange
      // needed on each stroke. Stop at the first failed stroke.
      for(let j=0;j<4;j++)if(!!(im&(1<<j))!==(j===0)||!!(om&(1<<j))!==(j===3)||(s===j)!==(j===2))return [ratio,180*j+90,i,s,o,j,im,om];
      return [ratio,720,i,s,o,4,im,om];
    });
  }
  const angles=bits=>[0,1,2,3].filter(j=>bits&(1<<j)).map(j=>j*90+"°").join("+");
  const fault=test<0?"動作を確認できる":test===4?"1 サイクル完了":intake&&exhaust?"両バルブが開いた":s===test&&test!==2?"点火が早すぎる":
    ["混合気を吸えない","圧縮中に漏れた",!exhaust&&!intake?"点火できなかった":"膨張中に漏れた","排気が残った"][test];
  return [test===4,"↻ "+t+"° · "+(16*ratio)+" T · "+n(cam,1)+"°"+(u.final?" · IN "+angles(im)+" · ⚡ "+s*90+"° · OUT "+angles(om)+" · "+fault:""),
    test>=0&&test<4?"最初に不具合が起きた行程で止まる。盤の赤い角度がその行程の始点。ピストンは2回下がる。吸気が必要なのはどちら？":
    "外側の弧が吸気、内側が排気を表す。クランクが半回転するたびにカムは4分の1回転する。点火するのはどちらの上死点？"];
});

lab("brownian-diffusion","スライドガラス上の足跡",
 "時計を押すと標本化の間隔が変わる。道のりが最長の粒子と変位の2乗が最大の粒子を結ぶ。4 s の記録と ⟨r²⟩＝4Dt を使い、左右どちらかの時間クリップでその時刻の二乗平均平方根の半径を示そう。1目盛りは 1 μm。",
 "測定間隔を長くすると途中の曲がりを見落とし、移動距離の順位まで変わる。始点と終点が同じなら平均二乗変位は変わらない。拡散係数が一定なら二乗平均平方根変位は時間の平方根に比例する。4 本から求めた値は推定値だ。",
 [0,0,-1,1.5],[["sample"],["bead0",179,75],["clip9",135,53]],([dx,dy,pick,r,to=-1,stride=1,horizon=0,theta=0],u)=>{
  // Four recorded walks at 0.5 s intervals, shifted to a common origin.
  const data=[
      [[0,0],[-.5,.4],[-.3,.9],[-1,1.1],[-1.9,1.4],[-.5,2.2],[.3,2.6],[.6,2.2],[0,2]],
      [[0,0],[-.9,.2],[-1.2,-.7],[-.5,-1.4],[-1,-2.2],[-1.9,-2.1],[-2.2,-1.1],[-1.8,-.6],[-1,-1]],
      [[0,0],[.4,-.4],[1.2,-.2],[1.7,-1.1],[.8,-1.7],[1.2,-2.4],[.5,-2.2],[.3,-1.3],[1,-1]],
      [[0,0],[.4,.6],[.3,1.2],[1.2,.8],[1.5,1.2],[2.2,.3],[2.8,.9],[2,1.2],[2,2]]
    ];
  const colors=[mint,blue,violet,gold,red],O=[135,119],at=(x,y)=>[135+22*x,119-22*y];
  R(10,9,251,222,bg,dim,10);
  for(const x of [19,252])for(const y of [18,222])bolt(x,y,2.5);
  if(!u.final){
    // One fixed bead drifts with the slide. Subtracting just the net
    // displacement always aligns the ends; the intermediate frames matter.
    const P0=(x,y)=>[52+31*x,149-31*y];
    for(let i=-1;i<=6;i++)L(...P0(i,-2),...P0(i,4),i?steel:dim,1);
    for(let i=-2;i<=4;i++)L(...P0(-1,i),...P0(6,i),i?steel:dim,1);
    const tracks=[...data,Array.from({length:9},()=>[0,0])].map((walk,i)=>{
      const path=walk.map(([x,y],k)=>[x+3*k/8,y+k/8]);
      const pts=path.map(([x,y])=>P0(x,y)),c=colors[i];
      P(pts,c,pick===i?3.5:1.8);
      for(const p of pts.slice(1,-1))C(...p,2.6,c);
      C(...pts.at(-1),6,c);
      return path;
    });
    A(...P0(0,0),...P0(dx,dy),ink,2.2);
    C(...P0(0,0),5,bg,ink,2);
    C(367,85,67,steel,dim);C(367,85,61,bg,blue);
    L(313,85,421,85,dim,1);L(367,31,367,139,dim,1);
    let residual="?",peak=-1;
    if(pick>=0){
      const corrected=tracks[pick].map(([x,y],k)=>[x-dx*k/8,y-dy*k/8]);
      const dots=corrected.map(([x,y])=>[367+22*x,85-22*y]);
      peak=Math.max(...corrected.map(([x,y])=>Math.hypot(x,y)));
      residual=n(peak);
      if(peak>0)C(367,85,22*peak,"none",dim,1);
      P(dots,colors[pick],2);for(const p of dots)C(...p,3.5,colors[pick]);
    }
    W(367,166,"Δ = ("+dx+", "+dy+") μm");
    W(367,192,"rₘₐₓ = "+residual+" μm");W(367,219,"0 → 4 s",blue);
    u.drag("stage","固定粒子の変位を示す",...P0(dx,dy),(p,q)=>{
      const d=tracks.map(row=>{const [x,y]=P0(...row.at(-1));return Math.hypot(x-p,y-q)});
      const id=d.indexOf(Math.min(...d));
      if(d[id]<=22){
        const [x,y]=tracks[id].at(-1);
        const residual=Math.max(...tracks[id].map(([p,q],j)=>Math.hypot(p-x*j/8,q-y*j/8)));
        return [x,y,id,r,-1,1,residual];
      }
      return [tick((p-52)/31,-1,6),tick((149-q)/31,-2,4),-1,r];
    },"("+dx+", "+dy+") μm");
    return [false,"4 s · Δ = ("+dx+", "+dy+") μm · ずれを引いた後の最大変位 "+residual+" μm",""];
  }
  for(let i=-5;i<=5;i++){
    L(135+i*22,15,135+i*22,223,i?steel:dim,1);
    if(Math.abs(i)<5)L(21,119+i*22,249,119+i*22,i?steel:dim,1);
  }
  if(horizon)C(...O,r*22,"none",ink,1.6);
  if(horizon)for(let i=0;i<12;i++)L(...at((r-.2)*Math.cos(i*tau/12),(r-.2)*Math.sin(i*tau/12)),...at(r*Math.cos(i*tau/12),r*Math.sin(i*tau/12)),ink,1.3);
  R(270,17,137,178,bg,dim,6);
  W(326,24,"ℓ",ink,17);W(326,46,"μm",dim,16);W(379,24,"r²",ink,17);W(379,46,"μm²",dim,16);
  L(277,51,401,51,dim,1);
  const lengths=[],ends=data.map(row=>at(...row.at(-1)));
  // A bead and its letter share a target. Keep the slip between
  // neighbouring tracks unassigned instead of guessing a particle.
  const tags=ends.map(([p,q],i)=>[p+(i<2?-27:27),q+(i===0||i===3?-14:19)]);
  // The same footage can be re-sampled; the time span is unchanged.
  const square=data.map((raw,i)=>{
    const xy=raw.filter((_,j)=>j%stride===0);
    if(stride>1)P(raw.map(([x,y])=>at(x,y)),steel,1.4);
    const [x,y]=xy.at(-1),[p,q]=ends[i],c=colors[i];
    P(xy.map(([x,y])=>at(x,y)),c,i===pick?3.5:1.8);
    xy.slice(1,-1).forEach(([x,y])=>C(...at(x,y),2.5,c));
    C(p,q,5,c);
    const row=70+34*i,len=xy.slice(1).reduce((s,[x,y],j)=>s+Math.hypot(x-xy[j][0],y-xy[j][1]),0);
    if(i===pick)R(306,row-13,40,26,steel,c,4);
    if(i===to){L(...O,p,q,ink,2,true);R(360,row-13,39,26,steel,c,4)}
    const [tx,ty]=tags[i];
    L(p,q,tx,ty,c,1.4);
    C(tx,ty,11,bg,i===to?ink:i===pick?c:dim,i===to?2.6:1.3);
    W(tx,ty,"ABCD"[i],c,16);lengths.push(len);
    W(289,row,"ABCD"[i],c);W(326,row,len.toFixed(1),ink,15);W(379,row,n(x*x+y*y),c);
    u.drag("bead"+i,"道のりと変位を比べる · "+"ABCD"[i],p,q,(a,b)=>{
      const dist=ends.map(([x,y],j)=>Math.min(Math.hypot(x-a,y-b),Math.hypot(tags[j][0]-a,tags[j][1]-b)+9));
      const d=Math.min(...dist);
      return [dx,dy,i,r,d<26?dist.indexOf(d):-1,stride,horizon,theta];
    },pick===i&&to>=0?"ABCD"[i]+" → "+"ABCD"[to]:"ABCD"[i]);
    return x*x+y*y;
  });
  if(pick>=0&&to>=0){
    const y=j=>70+34*j;
    P([[346,y(pick)],[353,y(pick)],[353,y(to)],[360,y(to)]],ink,1.8);
    C(346,y(pick),2.5,ink);C(360,y(to),2.5,ink);
  }
  if(horizon){
    const edge=at(r*Math.cos(theta),r*Math.sin(theta));
    L(...O,...edge,gold,2,true);C(...edge,4.5,gold,bg);
  }
  C(...O,5,bg,ink,2);
  R(435,34,20,174,steel,dim);ticks(455,201,455,41,8,13,2);
  L(445,41,445,201,bg,4);
  if(horizon)R(434,216-40*r,22,10,gold);
  W(355,216,"Δt "+stride/2+" s",ink,15);
  C(288,216,18,bg,dim);
  rim(288,216,18,0,tau,12,ink,3);
  C(stride===1?306:270,216,3,gold);
  R(67,208,136,20,bg);
  W(135,219,horizon?horizon+" s · "+r+" μm":"R = ? μm",gold,15);
  u.tap("sample","時計で間隔を切替",288,216,()=>[dx,dy,pick,r,to,stride===1?4:1,horizon,theta]);
  u.legacy("radius","二乗平均平方根変位を予測",(x,y)=>[dx,dy,pick,tick((221-y)/20,1,9)/2,to,stride,9]);
  for(const t of [9,16]){
    const x=t===9?36:234,c=horizon===t?gold:dim;
    R(x-(t===9?19:51),19,70,36,steel,c,5);W(x+(t===9?32:-32),37,t+"s",ink,15);
    u.drag("clip"+t,t===9?"9秒後の円周を示す":"16秒後の円周を示す",x,37,(x,y)=>{
      if(x<18||x>252||y<15||y>223)return [dx,dy,pick,r,to,stride,horizon,theta];
      const distance=Math.hypot(x-135,y-119),a=Math.atan2(119-y,x-135);
      return [dx,dy,pick,tick(distance/11,1,9)/2,to,stride,t,a];
    },horizon===t?t+" s · "+r+" μm":null);
  }
  const largest=square[to]===Math.max(...square),longest=lengths[pick]===Math.max(...lengths),mean=square.reduce((a,b)=>a+b)/4;
  const letter=i=>i<0?"?":"ABCD"[i];
  return [longest&&largest&&horizon>0&&r*r===horizon*mean/4,
    "4 s · Δt = "+stride/2+" s · ℓ = "+lengths.map(v=>v.toFixed(1)).join("/")+" μm · r² = "+square.join("/")+" μm² · "+letter(pick)+" → "+letter(to)+(horizon?" · "+horizon+" s · R = "+r+" μm":" · R = ?"),
    !longest?"選んだ間隔の色付き折れ線の長さ ℓ を足す。間隔を変えると一番多く曲がりを見落とすのはどの軌跡かな。":!largest?"比較線の反対側の端は r² が最も大きい粒子に合わせよう。破線はその粒子の変位だ。":"4つの r² の平均を求めよう。4秒より後を予測するとき、時間に比例するのは半径と半径の2乗のどちら？ 好きな時間のクリップを予測した円周まで動かそう。"];
});
// 108–127 · wave trains and acoustic apparatus

lab("wave-types","波の山を一こま送る",
 "先ほどと同じ向きに、時間は半分だけ。下段の 4 本のガイドを左から右へ横切り、波が半目盛り進んだときの結び目の高さを描こう。小さい 1 目盛りは振幅の半分。",
 "結び目は上下にしか動かない。波が右へ進むときは元のグラフの左側から、左へ進むときは右側から高さを読む。4 点だけでは結び目の間の山や谷を見落とすことがある。",
 [1,0,-1,0,0],[["draw",107,142,193,142,279,184,365,184,451,163]],(s,u)=>{
  // The shutter moves with the crest. Bead 1 stays on its guide, a
  // different motion even when both were initially at the same point.
  // Older notebooks only recorded a right-travelling pulse.
  const dir=u.prior[0]?.[5]===-1?-1:1;
  const travel=u.final?dir/2:s[5]??(s[0]===0&&s[1]===1?1:0);
  const old=[1,0,-1,0],goal=old.map((v,j)=>(v+(old[j-dir]||0))/2);
  const solved=s[4]===4&&goal.every((v,j)=>v===s[j]);
  let placeSecond;
  [old,s.slice(0,4)].forEach((r,i)=>{
    const h=i?163:61,H=42;
    for(const x of [21,451]){R(x-4,h-9,8,61,steel,dim);R(x-10,h+46,20,6,dim);collar(x,h,i?mint:blue,5)}
    L(22,h,451,h,dim,1,true);
    const trace=[[21,h],...r.map((v,j)=>[107+j*86,h-H*v]),[451,h]];
    if(i&&!u.final){
      P(trace.slice(0,3),mint,3);
      for(let j=3;j<trace.length;j++)L(...trace[j-1],...trace[j],steel,2,true);
    }else P(trace,i?mint:blue,3);
    if(i&&solved){
      const xs=dir===1?[64,150,236,322,408,451]:[21,64,150,236,322,408];
      const ys=dir===1?[0,...old,.5*old[3]]:[.5*old[0],...old,0];
      P(xs.map((x,j)=>[x,h-H*ys[j]]),gold,2);
    }
    r.forEach((v,j)=>{
      const x=107+j*86,y=h-H*v;
      R(x-3,h-H-4,6,2*H+8,"none",steel,1);
      L(x,h-H-5,x,h+H+5,dim,1,true);
      for(let z=-2;z<=2;z++)L(x-6,h+z*H/2,x+6,h+z*H/2,dim,1);
      if(i&&!u.final&&j<2)for(let z of [-3,-1,1,3])L(x-4,h+z*H/4,x+4,h+z*H/4,dim,1.3);
      if(!i)C(x,y,5,blue);
      else if(!u.final&&j<2){
        const start=h-H*old[j];
        C(x,start,6,"none",dim,2);
        if(Math.abs(y-start)>7)A(x-16,start,x-16,y,gold,2);
        u.legacy("k"+j,"結び目"+" "+(j+1),(a,b)=>put(s,j,tick((h-b)/H,-1,1)));
        const set=(p,q)=>Math.abs(p-x)<=31&&Math.abs(q-h)<=H+13?put(s,j,tick(4*(h-q)/H,-4,4)/4):s;
        if(j)placeSecond=()=>u.drag("bead1","2 番目の結び目",x,y,set);
        else{
          C(x,y,5,mint);
          u.legacy("bead0","結び目"+" 1",set);
        }
      }else if(!u.final)C(x,y,4,dim);
      else C(x,y,5,j<s[4]?gold:s[4]===-j-1?red:mint);
    });
  });
  if(u.final)u.trace("draw","次の瞬間の弦の波を描く",21,163,points=>{
    const next=s.slice();let j=0;
    for(let i=1;i<points.length&&j<4;i++){
      const [a,b]=points[i-1],[p,q]=points[i];
      while(j<4&&a<107+86*j&&p>=107+86*j){
        const y=b+(q-b)*(107+86*j-a)/(p-a);
        if(Math.abs(y-163)>54)return put(next,4,-j-1);
        next[j]=Math.round((163-y)/21)/2;j++;
      }
    }
    return put(next,4,j);
  });
  const tip=107+86*travel;
  if(travel)A(107,11,tip,11,gold,2);
  L(tip,18,tip,58,gold,1.5,true);C(tip,19,5,gold);
  if(!u.final){
    const x=360+86*travel;
    ticks(274,20,446,20,8,6,2);
    A(350,9,278,9,dim,1.8);A(370,9,442,9,dim,1.8);
    C(x,20,7,steel,gold,2);
    u.drag("shutter","波の頂点を動かす",x,20,p=>{
      const delta=tick((p-360)/21.5,-4,4)/4;
      return [1-Math.abs(delta),s[1],s[2],s[3],0,delta||0];
    });
    placeSecond();
  }else W(355,18,dir===1?"Δx = +½ →":"← Δx = −½",gold,16);
  const label=(travel>0?"+":"")+travel;
  return [solved,"Δx = "+label+" · ["+s.slice(0,u.final?4:2).join(", ")+"]",
    s[4]<0?"振幅の範囲からはみ出した。左から描き直し、各ガイドの目盛りの範囲で交差させよう。":"矢印を追って山の位置を確かめ、進む向きと反対側へ元の折れ線をたどろう。半目盛りの位置の高さは？"];
});

lab("superposition","二山パルスを打ち消す",
 "カメラは先ほど重なった時刻に固定。金色の波束の2つの頂点を動かし、主峰もサイドローブも青い波と打ち消し合うようにしよう。撮影してひも全体を確認。",
 "完全な打ち消しには各点で大きさが等しく逆向きの変位が必要。重なっても進行波は後で進み続ける。",
 [0,1,0],[["crest",235,116],["tail",272,58],["expose"]],([t,a,f,c],u)=>{
  if(u.final){
    u.legacy("source","発射端で振幅と符号を変える",(p,q)=>[t,tick((96-q)/16,-3,3),0]);
    u.legacy("clock","撮影時刻を選ぶ",p=>[tick((p-85)/25,0,12)/2,a,0]);
    u.legacy("snap","合成波を撮る",f?null:()=>[t,a,1],"btn");
    const time=u.prior[0][0],x=375-time*40,side=c??(-.6*a),other=x+37;
    const main=2+a,minor=side-1.2,peak=Math.max(Math.abs(main),Math.abs(minor));
    const shape=(h,k,Y,z,col,w)=>{
      const points=[[-24,0],[0,h],[17,h*7/24],[24,-k*7/20],[37,-k],[57,0]];
      P(points.map(([r,v])=>[x+r,Y-z*v]),col,w);
    };
    for(const [y,z] of [[80,18],[183,8]]){
      L(48,y,445,y,dim,1.5);ticks(55,y,435,y,19,6);
      L(176,y-3*z,176,y+3*z,dim,1.5);ticks(176,y-3*z,176,y+3*z,6,-8,3);
    }
    R(13,11,133,48,bg,dim);W(79,34,"t = "+n(time)+" s",ink,17);
    W(386,36,"A = "+n(a)+" cm",gold);
    W(386,106,"B = "+n(side)+" cm",gold);
    W(89,158,"Σ",mint,18);W(376,216,"max = "+(f?n(peak):"—")+" cm",mint,15);
    // The triangular lobes overlap between x + 17 and x + 24.
    // Their sum is linear there, so no extra extremum lies between knots.
    shape(2,1.2,80,18,blue,5);shape(a,-side,80,18,gold,2);
    if(f)shape(main,-minor,183,8,mint,3);
    else for(const [p,z] of [[x,main],[other,minor]])L(p,183,p,183-z*8,dim,1.5,true);
    collar(x,80-18*a,gold);collar(other,80-18*side,gold);
    u.drag("crest","主峰を調整",x,80-18*a,(_,y)=>[time,tick((80-y)/9,-6,6)/2,0,side]);
    u.drag("tail","サイドローブを調整",other,80-18*side,(_,y)=>[time,a,0,.3*tick((80-y)/5.4,-6,6)]);
    u.btn("expose","合成波を撮る",f?null:()=>[time,a,1,side]);
    return [!!f&&(c==null?t===3.5&&a===-2:peak<1e-7),
      "t = "+n(time)+" s · A = "+n(a)+" cm · B = "+n(side)+" cm · max = "+(f?n(peak):"—")+" cm",
      !f?"2つの金の点は別々に上下できる。青い波形を平衡線に対して反転したら、右のサイドローブはどちら側？":
      Math.abs(main)>.001?"主峰に残りがある。左右から来る波の同じ位置での変位を比べよう。":
      "主峰は消えた。サイドローブが残っていたら右の金の点を調整して再撮影しよう。"];
  }
  const x=95+40*t,y=375-40*t;
  const at=(q,b)=>Math.max(0,1-Math.abs(q-b)/24)-.6*Math.max(0,1-Math.abs(q-b-37)/20);
  let peak=0;
  for(let i=0;i<3;i++){
    const h=36+i*60;
    L(52,h,448,h,steel);
    for(const x of [49,451]){R(x-4,h-20,8,40,steel,dim);bolt(x,h)}
    for(let j=0;j<=18;j++)L(55+20*j,h-3,55+20*j,h+3,steel,1);
    line(396,r=>{const q=52+396*r,v=2*at(q,x),w=a*at(q,y);peak=Math.max(peak,Math.abs(v+w));return [q,h-(i===2?6:9)*(i===0?v:i===1?w:v+w)]},[blue,gold,mint][i]);
  }
  A(203,12,267,12,blue);A(267,65,203,65,gold);
  R(21,42,10,109,steel,dim);ticks(26,48,26,144,6,-13,3);L(26,45,26,147,dim,2);
  L(28,96,49,96,gold,2);
  R(15,186,48,39,steel,dim);collar(39,206,f?mint:dim,13);R(29,180,20,6,dim);
  u.drag("source","発射端で振幅と符号を変える",26,96-16*a,(p,q)=>[t,tick((96-q)/16,-3,3),0]);
  rail(85,212,300,t/6,12);W(435,212,n(t)+" s");
  u.drag("clock","撮影時刻を選ぶ",85+50*t,212,p=>[tick((p-85)/25,0,12)/2,a,0]);
  u.btn("snap","合成波を撮る",f?null:()=>[t,a,1]);
  return [!!f&&peak<1e-7,"t = "+n(t)+" s · A₂ = "+a+" cm · max = "+(f?n(peak):"—")+" cm",
    t!==3.5?"両方が動く。距離が14 m縮む時間を求めよう。":"最後の線が合成波。主な山だけでなく隣の小さな山も消えたかな。"];
});

// Positions are 5 cm apart. At exact nodes and antinodes use the integer
// half-wave index so tiny floating point residues cannot masquerade as sound.
function stringLevel(m,j){
  const phase=m*j%24;
  return !phase?0:phase===12?1:Math.abs(Math.sin(Math.PI*phase/24));
}
lab("standing-wave","2つの振動数を分ける",
 "プローブの位置を決め、150 Hz と 200 Hz で順に弦を振動させ、それぞれ1回測ろう。A は 150 Hz だけ、B は 200 Hz だけを検出するようにする。検出する振幅は腹の 60% を超え、もう一方はゼロが条件。動かしたプローブの記録だけが消える。",
 "非接触のプローブは弦を固定しない。検出したくない振動モードの節にプローブを置き、もう一方のモードで振幅を確かめよう。振動数を変えると、同じ場所が節から腹に変わることもある。",
 [3,5,19,-1,-1,-1,-1],[["probeA",336,22],["probeB",176,145],["capture"],["tone"],["capture"]],
 ([m,a,b,a3,a4,b3,b4],u)=>{
  const A0=stringLevel(m,a),B0=stringLevel(m,b);
  const stored=[[a3,a4],[b3,b4]],levels=[A0,B0];
  const pct=v=>v<0?"—":Math.round(100*v)+"%";
  const canSample=stored.some(row=>row[m-3]<0);
  const final=u.final,amp=-36*Math.cos(tau*(u.t-.37)*m);
  for(const x of [48,432]){
    const dx=x===48?-17:17;
    R(x+dx-12,42,24,83,steel,dim);
    L(x+dx,83,x,83,dim,6);collar(x,83,gold,5);
    for(const y of [49,118])bolt(x+dx,y);
  }
  L(48,83,432,83,dim,1,true);
  for(const sign of [-1,1])wave(48,432,83,36*sign,m/2,0,dim,1.35);
  wave(48,432,83,amp,m/2,0,mint,3);
  [a,b].forEach((j,i)=>{
    const x=48+16*j,y=i?145:22,color=i?gold:blue;
    const other=stored[i][4-m];
    const h=83+amp*Math.sin(Math.PI*j*m/24);
    L(48,y,432,y,steel,7);ticks(48,y,432,y,24,i?-9:9,2);
    W(24,y,i?"B":"A",color,18);W(456,y,"cm",dim,14);
    R(x-13,y-10,26,20,steel,color,3);
    P([[x-6,y+(i?-10:10)],[x,y+(i?-18:18)],[x+6,y+(i?-10:10)]],color,2,color,true);
    L(x,y+(i?-18:18),x,h,color,1.7,true);
    const span=36*levels[i];
    for(const sign of [-1,1])L(x-6,83+sign*span,x+6,83+sign*span,color,2);
    if(final&&other>=0){
      const dx=i?9:-9;
      for(const sign of other?[-1,1]:[1])C(x+dx,83+sign*36*other,3,bg,color,1.5);
    }
    C(x,h,4,color,bg,1.5);
    const key=i?"probeB":"probeA";
    u.drag(key,i?"プローブ B を移動":"プローブ A を移動",x,y,p=>{
      const v=tick((p-48)/16,1,23);
      if(v===j)return [m,a,b,a3,a4,b3,b4];
      return i?[m,a,v,a3,a4,-1,-1]:[m,v,b,-1,-1,b3,b4];
    },5*j+" cm · "+pct(levels[i]));
  });
  groove(9,159,462,76);
  for(const y of [183,211])C(108,y,4,(y===183?3:4)===m?mint:steel);
  W(67,180,50*m+" Hz",mint,17);C(63,210,17,steel,dim);
  L(63,210,63+(m===3?-10:10),202,ink,3);
  u.tap("tone",m===3?"200 Hz に切り替える":"150 Hz に切り替える",63,210,()=>[7-m,a,b,a3,a4,b3,b4]);
  L(123,169,123,226,steel,2);
  for(const [i,j] of [a,b].entries()){
    const y=i?217:187,color=i?gold:blue;
    W(174,y,(i?"B  ":"A  ")+j*5+" cm",color,16);
    if(!final){
      gauge(228,y-4,70,levels[i],color);
      W(329,y,pct(levels[i]),ink,17);
    }else for(let z=0;z<2;z++){
      const x=264+75*z,v=stored[i][z];
      W(x,y+1,pct(v),v<0?dim:color,16);
      if(v>=0){
        // Traces share a 20 ms time base and trigger at the same
        // phase. A measured node leaves a flat line, never a blank.
        const phase=Math.sin(Math.PI*j*(z+3)/24)<0?-1:1;
        line(64,t=>[x-30+60*t,y+13-4*phase*v*Math.cos(tau*(3+z)*t)],color,1.65);
      }
    }
  }
  if(final){
    for(let z=0;z<2;z++)W(264+75*z,168,(150+50*z)+" Hz",z===m-3?mint:dim,14);
    L(385,169,385,226,steel,2);
    C(424,198,23,steel,canSample?mint:dim);C(424,198,13,bg);
    u.tap("capture","両方の振幅を記録",424,198,!canSample?null:()=>m===3?[m,a,b,A0,a4,B0,b4]:[m,a,b,a3,A0,b3,B0]);
  }else{
    L(369,169,369,226,steel,2);W(417,185,"Δx",dim,16);W(417,212,5*Math.abs(a-b)+" cm",ink,18);
  }
  const live=m*50+" Hz · A "+5*a+" cm ("+pct(A0)+") · B "+5*b+" cm ("+pct(B0)+")";
  if(!final)return [false,live+" · Δx = "+Math.abs(a-b)*5+" cm","常に動かない点を見分けよう。"];
  const saved=stored.map(row=>row.map(pct).join(" / "));
  const captured=stored.flat().filter(v=>v>=0).length;
  return [a3>.6&&a4===0&&b3===0&&b4>.6,
    live+" · 記録 "+captured+"/4（150 / 200 Hz）· A "+saved[0]+" · B "+saved[1],
    captured<4?"1 目盛は 5 cm。白抜きの点は別の周波数で測った振れの両端です。表の下には 20 ms の記録が出ます。水平線は実測値ゼロ、空白は未測定です。":
    a4>0?"A がまだ 200 Hz を検出している。200 Hz の振動を1周期通して見ると、ずっと止まっているのはどこ？":
    b3>0?"B がまだ 150 Hz を検出している。150 Hz のときの2本の曲線を見比べて、振幅がゼロの点を探そう。":
    "その位置で、残したい振動の振幅が十分に大きいか確かめよう。"];
});

lab("doppler","隣り合う波面の間隔",
 "波の速さは 100 m/s。毎秒一つずつ波を出します。音源車の位置を 0 s から上に向かって 1 s、2 s と描きます。どちらの秒も右向きで、一方の速さは他方の 3 倍です。右側の最初と最後の波面を 160 m 離してください。",
 "最初の波は右へ 200 m 進み、最後の波は出たばかりです。両者の間隔は車の総移動距離だけで決まり、どちらの 1 秒が速かったかは中央の波面の位置に表れます。",
 [0,0],[["drive",318,118,378,38]],([x,...p],u)=>{
  const live=u.final&&p[0]!==-2,fresh=p[0]===-1;
  if(u.final&&p[0]<0)p=p.slice(1);
  const old=(a,...points)=>u.final?[a,-2,...points]:[a,...points];
  const source=a=>old(10*tick((a-210)/13,0,18)-10,...p);
  const pulse=p.length<3&&Math.abs(x-p.at(-1))<100?()=>old(x,...p,x):null;
  if(u.final&&!live)u.archive?.("1秒ごとに波面を作る。波速は 100 m/s。音源を動かしてさらに2回発信し、右側の間隔を両方 70 m にしよう。","前の波面が1秒進む間に音源も進む。前の波長は短くなり、後ろの間隔は広がる。");
  const q=d=>210+d*1.3,dx=p.slice(1).map((v,i)=>100+p[i]-v);
  if(live){
    if(!fresh){
      u.legacy("restart","波面を消す",()=>old(0,0),"btn");
      u.legacy("source","音源を移動",source);
      u.legacy("pulse","1秒後に発信",pulse,"btn");
    }
    const center=d=>116+.44*d,H=j=>198-80*j,X=d=>298+2*d;
    const pos=center(x),front=dx.join(" + ")||"—",back=dx.map(d=>200-d).join(" + ")||"—";
    W(116,14,"← "+back+" m",blue,16);
    W(116,225,"→ "+front+" m",gold,16);
    L(20,121,222,121,dim,1,true);
    R(21,147,209,9,steel,dim);ticks(28,155,204,155,20,6);
    for(const [j,d] of p.entries()){
      const r=44*(p.length-1-j),x0=center(d);
      if(r)C(x0,121,r,"none",j?mint:blue,2.5);
      C(x0,121,3,ink);
      for(const side of [-1,1]){
        const X=x0+side*r,Y=side>0?197:39,c=side>0?gold:blue;
        L(X,Y,X,121,c,1,true);C(X,Y,4,c);
        if(j)L(X,Y,center(p[j-1])+side*(r+44),Y,c,3);
      }
    }
    R(pos-18,129,36,9,steel,gold);
    for(const d of [-1,1])collar(pos+d*10,143,dim,5);
    P([[pos,117],[pos+16,110],[pos+16,128],[pos,121]],gold,1.8,steel,true);
    C(pos,121,4,gold);
    groove(239,17,232,217);
    for(let j=0;j<=8;j++){
      const x=X(10*j);
      L(x,38,x,198,steel,1.5);
      if(j%2===0)W(x,224,j*10+"",dim,14);
    }
    W(264,224,"m",dim,14);
    for(let j=0;j<=2;j++){
      W(264,H(j),j+" s",ink,16);
      L(X(0),H(j),X(80),H(j),dim,2);
      if(j<p.length)C(X(p[j]),H(j),5,j?j===1?mint:gold:blue);
    }
    for(let j=1;j<p.length;j++)A(X(p[j-1]),H(j-1),X(p[j]),H(j),j===1?mint:gold,3);
    const at=p.length-1;
    u.trace("drive","毎秒の車の位置を描く",X(x),H(at),at===2?null:pts=>{
      // The drive chart is linear between clock marks. Interpolate the
      // first-second position even when a fast sweep skips that row.
      const path=p.slice();
      let [a,b]=pts[0];
      for(let j=1;j<pts.length;j++){
        const [x,y]=pts[j];
        if(x<281||x>475||y<16||y>221)continue;
        const set=(j,t)=>{path[j]=5*tick((t-298)/10,0,16)};
        if(path.length===1&&b>=H(1)&&y<=H(1))set(1,a+(x-a)*(b-H(1))/(b-y||1));
        if(j===pts.length-1&&Math.abs(y-H(1))<=17)set(1,x);
        if(path.length>=2&&j===pts.length-1&&Math.abs(y-H(2))<=17)set(2,x);
        a=x;b=y;
      }
      return [path.at(-1),-1,...path];
    });
    u.btn("rewind","波面を消す",p.length>1?()=>[0,-1,0]:null);
    const a=p[1],b=p[2]-a;
    return [a>0&&b>0&&p[2]===40&&(a===3*b||b===3*a),
      "x "+p.join(" / ")+" m · → "+front+" m · ← "+back+" m",
      p.length!==3?"横軸は車の位置、縦軸は時間です。1 s の線で位置を選び、次に 2 s に進みます。同じ 1 秒で右へ遠く進むほど、右の波面は密になります。":
      p[2]!==40?"右側の二つの間隔の合計を比べてください。最初の波は車よりどれだけ遠くへ進みましたか？ 波面を消して描き直してください。":
      "最初と最後の波面は合いました。どちらの区間で位置が大きく変わりましたか？ 中央の波面の両側を比べ、描き直してください。"];
  }
  R(27,144,229,7,steel,dim);ticks(39,151,243,151,20,7);
  L(22,117,286,117,dim,1,true);
  if(p.length===1){
    for(let i=0;i<32;i++){
      const a=tau*i/32;
      C(141+51*Math.cos(a),117+51*Math.sin(a),1.7,dim);
    }
    W(141,198,"100 m",dim,14);
  }
  for(let i=-2;i<=2;i++)L(141+i*51,112,141+i*51,122,steel);
  for(let j=0;j<3;j++){
    const y=176-j*61;
    W(299,y,j+" s",p.length>j?ink:dim,14);
    ticks(328,y,442,y,15,8,5);L(328,y,443,y,steel);C(328,y,3,dim);
  }
  p.forEach((v,i)=>{
    const r=51*(p.length-1-i);
    C(141+v*.51,117,Math.max(2,r),"none",i?mint:blue);
    const x0=328+(v*.38);
    L(x0,176-i*61,x0+38*(p.length-1-i),176-i*61,gold,3);
    C(x0+38*(p.length-1-i),176-i*61,5,mint);
  });
  const v=141+x*.51;
  R(v-18,127,36,9,steel,gold);for(const d of [-1,1])collar(v+d*10,140,dim,5);
  R(v-7,109,14,20,dim);P([[v,113],[v+17,106],[v+17,128],[v,121]],gold,1.8,steel,true);
  C(v,117,5,gold);rail(210,214,234,(x+10)/180,18);
  u.drag("source","音源を移動",q(x+10),214,source,x+" m");
  u.btn("pulse","1秒後に発信",pulse);
  W(363,24,x+" m",gold);u.legacy("restart","波面を消す",()=>old(0,0),"btn");
  u.btn("rewind","波面を消す",p.length>1||x!==0?()=>old(0,0):null);
  return [dx.length===2&&dx.every(v=>v===70),x+" m · Δx = "+(dx.join(", ")||"?")+" m"+(p.length<3&&Math.abs(x-p.at(-1))>=100?" · |v| ≥ 100 m/s":""),"右の波面間隔は、波の移動距離から音源の進んだ距離を引いた値。1 秒に 100 m 未満の範囲で動かそう。"];
});

lab("beats","うなりの時間計",
 "同じ音叉のスリーブを A と B の位置で別々に試します。二つのストッパーを動かし、両方のうなりの振動数を前回の半分にします。二つの振動数の中間ではうなりが完全に消えるようにしてください。",
 "うなりの振動数が表すのは差の大きさだけです。同じうなりでも基準の同じ側か、両側かは分かりません。中間で消えれば二つの設定は基準を挟んで対称です。",
 [2,7,0,436,0,435,441,15,4],[["stop0",34,102],["stop1",139,132]],([a,b,k,f,mode=k?-1:0,low=435,high=441,axis,jaw],u)=>{
  if(!u.final&&axis!=null){
    // Equal-amplitude plane waves propagate along the horizontal and
    // vertical axes. A bidirectional velocity microphone projects them
    // onto its *fixed centre* axis. Only the arm rotates, not the sensor.
    // Flipping just one projection reverses phase and exchanges the
    // peaks and troughs without changing their spacing.
    const tone=beatPickup(axis,b,jaw),{one,env,peak,valley,q,touch}=tone;
    const angle=t=>[132-72*Math.cos(rad(t)),120-72*Math.sin(rad(t))];
    const X=j=>198+16*j,Y=h=>110-6*h,dt=(b-a)/16;
    const settled=beatLock(a,b,f,tone);
    const initial=axis===15&&b===7&&jaw===4;
    if(initial){
      // Earlier recordings start with two independent timing flags.
      u.legacy("a","前の山",p=>[tick((p-30)/25,0,3),9,0,436]);
      u.legacy("b","次の山",p=>[0,tick((p-30)/25,5,16),0,436]);
      u.legacy("tune","音叉を調整",p=>[0,9,0,436+tick((p-83)/60,0,5)]);
      u.legacy("log","間隔を記録",()=>[0,9,0,436],"btn");
    }
    const set=(t,i,h)=>[t<0?0:2,i,0,436,0,435,441,t,h];
    const point=angle(axis);
    u.drag("pickup","双指向性マイクを回す",...point,(x,y)=>{
      const r=Math.hypot(x-132,y-120);
      if(r<43||r>102||x>148)return set(axis,b,jaw);
      const t=deg(Math.atan2(120-y,132-x));
      return set(5*tick(t/5,-18,18),b,jaw);
    },axis+"°");
    u.drag("span","包絡線を挟む",X(b),Y(q),(x,y)=>{
      if(x<234||x>468||y<31||y>189)return set(axis,b,jaw);
      return set(axis,tick((x-198)/16,3,16),tick((110-y)/6,-12,12));
    },one?"—":n(dt,4)+" s");
    // Orthogonal horns. Their colours identify *source direction*,
    // while the pickup moves on a signed semicircle.
    R(8,96,32,48,steel,dim,3);R(31,99,7,42,gold);
    R(108,8,48,32,steel,dim,3);R(111,31,42,7,blue);
    for(let i=0;i<3;i++){
      L(15+5*i,104,15+5*i,136,dim,2);L(116,15+5*i,148,15+5*i,dim,2);
    }
    W(36,179,"436 Hz",gold,15);W(65,21,"440 Hz",blue,15);
    A(40,120,109,120,gold,2);A(132,40,132,97,blue,2);
    line(64,t=>angle(180*t-90),dim,2);
    for(let j=-90;j<=90;j+=5){
      const [x,y]=angle(j),t=j%15?.955:.88;
      L(x,y,132+(x-132)*t,120+(y-120)*t,dim,1.4);
    }
    W(38,61,axis+"°",ink,19);
    L(...point,132,120,steel,8);L(...point,132,120,mint,2);
    C(...point,9,steel,mint);C(132,120,17,bg,ink);
    const px=13*Math.cos(rad(axis)),py=13*Math.sin(rad(axis));
    L(132-px,120-py,132+px,120+py,mint,4);
    L(132+py,120-px,132-py,120+px,dim,1.8);C(132,120,3,ink);
    // Projections are signed. The x channel stays positive throughout
    // the sweep. The y channel crosses zero at the horizontal stop.
    for(const [j,v,c] of [[0,Math.cos(rad(axis)),gold],[1,Math.sin(rad(axis)),blue]]){
      const y=209+j*19;
      W(18,y,j?"y":"x",c,15);
      L(35,y,157,y,steel,7);L(96,y,96+61*v,y,c,5);
      L(96,y-6,96,y+6,ink,1.5);
    }
    // The trace is the positive and negative amplitude bounds,
    // without an aliased carrier. Two equal spans share a midpoint.
    groove(178,6,296,227);
    for(let j=0;j<=16;j++){
      const x=X(j);
      L(x,40,x,180,j%4?steel:dim,j%4?1:1.4);
      L(x,181,x,185+(j%4?0:4),dim,1);
    }
    L(X(0),110,X(16),110,dim,1.3,true);
    for(const sign of [-1,1])line(160,t=>[X(16*t),Y(10*sign*env(t))],mint,2.5);
    W(326,20,"相対振幅 · 0 – 1 s",ink,16);
    const x=X(b),h=Y(q),c=touch?mint:blue;
    if(!one){
      const x0=X(a),y=Y(10*peak),mid=(x0+x)/2;
      L(x0,36,x0,180,gold,1.7,true);
      for(const y0 of [y,220-y])C(x0,y0,3.9,gold);
      L(x0,35,x,35,gold,2);for(const p of [x0,mid,x])L(p,31,p,41,gold,2);
      L(mid,42,mid,177,dim,1,true);
    }
    L(x,38,x,180,c,1.4,true);
    L(x,h,x,220-h,c,2.2);L(x-8,h,x+8,h,c,4);L(x-8,220-h,x+8,220-h,c,4);
    C(x,h,7,steel,c);
    const note=one?"片方しか拾っていない":valley>1e-8?"谷に振幅が残っている":
      !touch?"まだ包絡線に触れていない":env(b/16)<1-1e-8?"ここは包絡線の山ではない":
      settled?"山 3 つでうなり 2 周期":b-a===4?"隣り合う山の間は 1 周期":"2 周期を超えている";
    W(326,209,note,settled?mint:ink,16);
    return [false,axis+"° · 谷 "+n(valley,2)+" / 山 "+n(peak,2)+" · 測定幅の半分 "+n(Math.abs(q)/10,2)+
      " · Δt = "+(one?"—":n(dt,4)+" s")+(settled?" · うなりの振動数 "+n(2/dt)+" Hz":"")+" · "+note,""];
  }
  if(!u.final)u.archiveRecent?.("まず低い音叉を 436 Hz のまま使う。最初から 3 番目の大きさの山まで、うなり 2 周期分を 2 本の印で挟もう。",null,
    "灰色の包絡線の山を数えよう。青い搬送波は模式図。2 周期の両端を含めると山は 3 個になる。");
  const live=u.final&&mode>=0;
  const old=(a,b,k,f)=>u.final?[a,b,k,f,-1]:[a,b,k,f];
  const cursor=i=>p=>i?old(a,tick((p-30)/25,5,16),0,436):old(tick((p-30)/25,0,3),b,0,436);
  const tune=p=>old(a,b,k,436+tick((p-83)/60,0,5));
  const log=()=>old(a,b,a===2&&b===6&&f===436?1:0,f);
  if(live){
    if(!mode){
      u.legacy("a","前の山",cursor(0));u.legacy("b","次の山",cursor(1));
      u.legacy("tune","音叉を調整",tune);u.legacy("log","間隔を記録",log,"btn");
    }
    const middle=(low+high)/2,rate=h=>Math.abs(440-h),base=32/(b-a);
    // The two stops belong to the same adjustable tine. A falling
    // sleeve approaches the stem, raising the calibrated frequency.
    const Y=h=>42+7.5*(h-430);
    P([[62,33],[62,190],[72,202],[93,202],[103,190],[103,33]],steel,8);
    L(82,202,82,220,dim,6);R(47,219,70,11,steel,dim);
    for(let j=430;j<=450;j++)L(68,Y(j),j%5?74:91,Y(j),dim,j%5?1.3:2);
    R(92,Y(middle)-8,22,16,steel,mint,3);L(74,Y(middle),113,Y(middle),mint,3);
    for(const [i,h] of [low,high].entries()){
      const x=i?139:34,y=Y(h),c=i?blue:gold;
      L(x,39,x,196,dim,3);
      L(x,y,103,y,c,2.5,true);R(x-8,y-7,16,14,c,ink,3);
      W(i?128:42,17,h+" Hz",c,15);
      u.drag("stop"+i,i?"音叉のストッパー B を調節":"音叉のストッパー A を調節",x,y,(z,r)=>{
        if(Math.abs(x-z)>36||r<32||r>202)return mode?[a,b,0,middle,1,low,high]:[a,b,k,f];
        const v=430+tick((r-42)/7.5,0,20);
        return [a,b,0,(v+(i?low:high))/2,1,i?low:v,i?v:high];
      },h+" Hz");
    }
    groove(163,12,301,185);
    for(let j=0;j<=8;j++)L(197+j*31,19,197+j*31,190,steel,1);
    for(const [i,h]of [low,middle,high].entries()){
      const y=48+56*i,c=[gold,mint,blue][i];
      W(181,y,["A","½","B"][i],c,17);
      L(197,y,445,y,steel);
      const envelope=(d,s,t)=>[197+248*t,y+19*s*Math.abs(Math.cos(Math.PI*d*(t-a/16)))];
      for(const s of [-1,1]){
        if(i!==1)line(144,t=>envelope(base,s,t),dim,1);
        line(144,t=>envelope(rate(h),s,t),c,2.5);
      }
    }
    W(315,217,u.prior[0]?.length===9?"0 – 1 s · 灰色 "+n(base)+" Hz":"0 – 1 s · "+n(base)+" Hz → "+n(base/2)+" Hz",dim,16);
    return [rate(low)===base/2&&rate(high)===base/2&&rate(middle)===0,
      "A "+rate(low)+" Hz · B "+rate(high)+" Hz · ½ "+rate(middle)+" Hz",
      low===high?"二つとも同じ設定です。両側に動かして、うなりの振動数が等しい別の組を探してください。":
      "灰色は前回の 1 秒間の包絡線です。A、B とも山の間隔が 2 倍で、中間の緑の包絡線が平らになるようにします。"];
  }
  if(u.final)u.archive?.("波形の隣り合う音量の山を順に示す。うなりを測ってから低い音叉を調整し、うなりを消そう。","音量の山の間隔はうなりの周期。周波数を合わせると周期的な強弱がなくなる。");
  const r=j=>30+25*j;
  groove(11,10,451,145);
  for(let j=0;j<=8;j++)L(30+j*50,23,30+j*50,134,steel,1);
  ticks(30,129,430,129,16,9,4);L(30,78,430,78,steel,1);
  for(let sign of [-1,1])line(120,t=>[30+400*t,78+42*sign*Math.abs(Math.cos(Math.PI*(440-f)*(t-.125)))],dim,1);
  line(240,t=>[30+400*t,78+42*Math.sin(46*Math.PI*t)*Math.cos(Math.PI*(440-f)*(t-.125))],blue);
  W(243,168,"0 – 1 s · 搬送波は模式図",dim,14);
  [a,b].forEach((j,i)=>{
    L(r(j),21,r(j),132,i?mint:gold,1,true);
    u.drag(i?"b":"a",i?"次の山":"前の山",r(j),142,cursor(i),n(j/16,4)+" s");
  });
  P([[18,180],[18,211],[31,220],[44,211],[44,180]],dim,4);L(31,220,31,232,dim,4);R(37,183+4*(f-436),14,7,gold);
  if(k)lamp(451,168,mint);rail(83,207,300,(f-436)/5,5);W(421,207,f+" Hz",ink,14);
  u.drag("tune","音叉を調整",83+60*(f-436),207,tune,f+" Hz");
  u.btn("log","間隔を記録",log);
  return [!!k&&f===440,"Δt = "+n((b-a)/16,4)+" s · "+f+" Hz",k?"音叉を動かして包絡線を見よう。":"元の 436 Hz で最初と次の山を記録しよう。"];
});

// Normalize by the maximum possible sum at one pickup, sqrt(2).
// A small compliant jaw catches either edge within one scale division.
function beatPickup(axis,b,jaw){
  const x=Math.cos(rad(axis)),y=Math.sin(rad(axis)),one=!axis||Math.abs(axis)===90;
  const peak=(x+Math.abs(y))/Math.SQRT2,valley=Math.abs(x-Math.abs(y))/Math.SQRT2;
  const env=t=>Math.sqrt(Math.max(0,(1+2*x*y*Math.cos(8*Math.PI*(t-.125)))/2));
  const value=10*env(b/16),touch=Math.abs(Math.abs(jaw)-value)<=1+1e-8;
  return {one,env,peak,valley,touch,q:touch?(jaw<0?-value:value):jaw};
}
function beatLock(a,b,f,tone){
  return tone.valley<1e-8&&tone.touch&&Math.abs(tone.env(b/16)-tone.peak)<1e-8&&
    (b-a)*Math.abs(440-f)===32;
}

// 聲學工作桌

lab("resonance-tube","オルガン管の改造",
 "A の位置が違う上下 2 列のどちらかに B を挿し、レバーを倒そう。音さとふたを切り替えて測る。配線はそのままで、340 Hz で等しい 2 信号が強め合い、510 Hz では両方に信号があっても出力が 0 になるようにしよう。",
 "矢印は空気の変位、金の線は同じ瞬間の音圧を表す。空気が圧縮されると音圧は上がる。音圧は各周波数の最大値を 1 とする。レバーを切り替えると B の接続の向きだけが変わる。測り直すのは穴を変えたときだけだ。",
 [0,1,0,3,0],[["socket",340,20],["bridge",367,201],["gate"],["forkTap"],["gate"]],([c,k,m,j,f,j2=4,mode=0,polarity=0],u)=>{
  const ok=k%2===c,amp=ok?Math.abs(Math.sin(k*Math.PI*j/24)):0,x=40+30*j;
  if(!u.final||mode===2){
    // Snapshot at maximum compression. Longitudinal displacement is
    // ξ₀ cos(kx), so −K ∂ξ/∂x gives positive pressure for sin(kx)>0.
    // Each resonant trace is normalized to its own antinode.
    const base=[c,k,m,j,f,j2,mode,polarity],start=!u.final;
    const X=i=>40+30*i,Y=q=>101-22*q;
    const pressure=(h,i)=>Math.sin(h*Math.PI*i/24);
    const sample=(h,i)=>Math.abs(pressure(h,i))<1e-10?0:pressure(h,i);
    const signed=a=>Math.abs(a)<1e-10?"0":(a>0?"+":"−")+n(Math.abs(a));
    const pitch=k*170+" Hz · "+(ok?"共鳴":"共鳴なし");
    const light=ok&&f;
    for(const y of [35,132])L(40,y,400,y,steel,7);
    for(const p of [40,400])for(const y of [35,132])bolt(p,y,3);
    for(const side of [-1,1])L(18+side*9,65,18+side*9,89,light?mint:dim,4);
    P([[9,89],[12,94],[18,96],[24,94],[27,89]],dim,4);L(18,96,18,106,dim,5);
    if(c){R(397,35,9,97,gold);L(406,84,435,84,dim,6)}
    else {R(416,33,11,25,gold);L(427,45,435,45,dim,5);L(435,45,435,84,dim,5)}
    collar(436,84,gold,9);
    W(18,44,"ξ",mint,18);W(18,121,"p",gold,17);
    W(442,121,k*170+" Hz",ink,16);
    L(40,76,400,76,steel,1);L(40,Y(0),400,Y(0),dim,1.3,true);
    if(ok){
      // Arrow length and direction represent motion along the tube,
      // not transverse particle motion or the sign of the pressure.
      for(let i=0;i<=12;i++){
        const dx=21*Math.cos(k*Math.PI*i/24),a=X(i);
        if(Math.abs(dx)>1e-8)A(a-dx/2,56,a+dx/2,56,mint,2.5);
        else C(a,56,3.5,bg,mint,2);
      }
      if(light)line(120,t=>[40+360*t,Y(pressure(k,12*t))],gold,3);
    }else L(44,56,395,56,dim,1.2,true);
    const pressureMark=(slot,y,col)=>{
      const h=X(slot),t=light?Y(sample(k,slot)):Y(0);
      L(h,y,h,t,col,1.6,true);C(h,t,5,light?col:bg,col,2);
    };
    if(start){
      W(130,16,"ξ  空気の変位",mint,16);W(320,16,"p  音圧",gold,16);
      for(const p of [73,363]){R(p-7,135,14,18,steel);R(p-14,151,28,5,dim)}
      pressureMark(j,181,blue);
      rail(40,184,360,j/12,12);
      R(x-12,173,24,22,steel,blue,4);C(x,184,5,blue);
      W(82,216,n(50*j/12,1)+" cm",ink,17);
      W(220,216,"P/Pₘ",gold,16);
      gauge(264,211,115,light?amp:0,gold);
      W(423,216,light?n(amp):"—",gold,17);
      u.drag("sensor","管内の圧力センサー",x,184,p=>[c,k,m,tick((p-40)/30,0,12),0],n(50*j/12,1)+" cm");
      u.tap("cap","右のふた",436,84,()=>[1-c,k,m,j,0]);
      u.btn("strike","鳴らす",()=>[c,k,m,j,1]);
      return [false,pitch+" · P/Pₘ = "+(light?n(amp):"—"),
        !ok?"変位の節が閉じた端に来るようにしよう。":"空気がほとんど動かない場所に注目しよう。音を鳴らすと、そこでの音圧は大きいかな、小さいかな。"];
    }
    // Each contact in a row has two wires. A is a common tap near
    // one end, B is local. Swapping rows reverses the reference end.
    const top=j===2,bus=top?20:151;
    for(const [a,y]of [[2,20],[10,151]]){
      const col=a===j?blue:dim;
      R(46,y-10,349,20,steel,dim,4);L(56,y,384,y,col,1.5);
      for(let i=1;i<=11;i++)if(i!==a){
        const h=X(i);
        C(h,y,6,bg,dim,1.4);C(h-2.3,y,1.6,col);C(h+2.3,y,1.6,gold);
      }
      C(X(a),y,11,bg,col,2);W(X(a),y,"A",col,16);
    }
    pressureMark(j,bus+(top?11:-11),blue);
    pressureMark(j2,bus+(top?11:-11),gold);
    R(X(j2)-11,bus-11,22,22,bg,gold,4);C(X(j2),bus,5,gold);
    W(17,bus,"B",gold,17);L(27,bus,46,bus,gold,2.5);
    const switchAt=s=>[405-38*s,s?201:218];
    const set=(cap,tone,a,b)=>{
      const locked=tone%2===cap,record=locked?1<<(tone-2):0;
      return [cap,tone,(a===j&&b===j2?m:0)|record,a,locked?1:0,b,2,polarity];
    };
    const cm=i=>n(50*i/12,1);
    u.drag("socket","B プラグを挿し替える",X(j2),bus,(p,r)=>{
      const a=r<84?2:10,b=tick((p-40)/30,1,11);
      if(Math.abs(r-(a===2?20:151))>21||Math.abs(p-X(b))>15||a===b)return base;
      return set(c,k,a,b);
    },"B "+cm(j2)+" cm");
    u.drag("bridge","計器のレバーを倒す",...switchAt(polarity),(p,r)=>{
      if(p<346||p>467||r<180||r>240||Math.hypot(p-405,r-166)>82)return base;
      return [c,k,m,j,f,j2,2,p<390?1:p>420?-1:0];
    },polarity>0?"A+B":polarity<0?"A−B":"—");
    u.tap("forkTap","音叉を交換",18,84,()=>set(c,5-k,j,j2));
    u.tap("gate","右端を開閉",436,84,()=>set(1-c,k,j,j2));
    if(!m&&c===1&&k===2&&j===2&&j2===5&&!polarity){
      // Both archived desks start at the sealed end reached in stage one.
      const prev=u.prior[0]?.[3]??12,pos=p=>tick((p-40)/30,0,12);
      u.legacy("sensor","管内の圧力センサー",p=>[1,2,0,pos(p),0,4,-1]);
      u.legacy("pitch","音源を交換",()=>[1,3,0,prev,0,4,-1],"btn");
      u.legacy("cap","右のふた",()=>[0,2,0,prev,0,4,-1],"tap");
      u.legacy("strike","鳴らす",()=>[1,2,0,prev,1,4,-1],"btn");
      u.legacy("pick0","音圧センサー A",p=>[1,2,0,pos(p),0,4,1]);
      u.legacy("pick1","音圧センサー B",p=>[1,2,0,prev,0,pos(p),1]);
      u.legacy("mouth","右端を開閉",()=>[0,2,1,prev,1,4,1],"tap");
      u.legacy("fork","音叉を交換",()=>[1,3,2,prev,1,4,1],"tap");
    }
    // Stored channels can be replayed through either polarity. Only
    // changing tap positions discards previous measurements.
    const rows=[2,3].map(h=>{
      const a=sample(h,j),b=sample(h,j2),y=h===2?186:220,record=m&(1<<(h-2));
      const out=a+polarity*b,display=record&&polarity?signed(out):"—";
      R(6,y-14,341,28,steel,h===k?dim:"none",4);
      W(44,y,170*h+" Hz",h===k?mint:ink,16);
      W(128,y,record?"A "+signed(a):"A —",blue,16);
      W(215,y,record?"B "+signed(b):"B —",gold,16);
      W(302,y,"= "+display,ink,16);
      const text=record?" · "+170*h+" Hz "+signed(a)+" / "+signed(b)+" → "+display:"";
      return {a,b,out,text};
    });
    for(const d of [1,-1]){
      const [p,q]=switchAt(d);
      W(p,169,d>0?"A+B":"A−B",d===polarity?mint:ink,16);
      C(p,q,7,steel,gold,2);
    }
    L(405,166,...switchAt(polarity),gold,7);collar(405,166,dim);
    C(...switchAt(polarity),9,bg,mint,3);
    const [low,high]=rows,eq=(a,b)=>Math.abs(a-b)<1e-8;
    const equal=eq(low.a,low.b)&&low.a>=.5-1e-8,anti=high.a*high.b<0&&eq(high.a,-high.b);
    const win=m===3&&equal&&anti&&low.out>low.a&&eq(high.out,0);
    const clue=!polarity?"レバーで 2 信号のつなぎ方を選ぼう。記録した A と B の値を使って、両方のつなぎ方を比較できる。":
      m===3&&equal&&anti&&polarity<0?"340 Hz では同符号の信号が打ち消し合い、510 Hz では異符号の信号が 2 倍になった。どちらも逆につないだのかな？レバーを切り替えて比べよう。":
      (m&1)&&equal&&eq(low.out,0)?"340 Hz では A と B が同符号で大きさも等しいのに、計器の値は 0 だ。レバーを逆に倒すと、元の値も変わるかな？":
      (m&2)&&anti&&!eq(high.out,0)?"510 Hz では A と B の大きさが等しく符号が逆なのに、出力は 2 倍だ。どちらの配線が逆になったかな？":
      (m&2)&&!high.b?"510 Hz では B の値がもともと 0 だ。金の線の符号が変わる場所を探し、その先の穴に挿し替えよう。":
      !ok?"共鳴しないと新しい値は記録されない。ふたの開閉を試そう。共鳴しない場合と、2 信号が打ち消し合う場合は区別しよう。":
      (m&1)&&!equal?"340 Hz の音圧曲線で、A と同じ高さになる別の穴を探そう。":
      m!==3?"位置は変えずに音さとふたを切り替え、もう一方の周波数で 2 信号を読み取ろう。":
      "A は上下の列でそれぞれ固定されている。別の列に挿し替えて、A と B の位置を入れ替えるにはどうする？";
    return [win,pitch+" · A "+cm(j)+" / B "+cm(j2)+" cm"+
      (polarity>0?" · A+B":polarity<0?" · A−B":"")+(m?" · 記録":"")+low.text+high.text,clue];
  }
  if(mode===1)u.archiveRecent?.(null,null,null);
  const live=u.final&&mode>=0;
  if(u.final&&!live)u.archive?.("340 Hzと510 Hzに切り替え、右端の開閉を選ぶ。左端に一番近い変位の節に圧力センサーを置いて、両方で最大音圧を記録しよう。","左の開口端は変位の腹。右にふたをすると腹が節に変わり、管内に入る 1/4 波長の数が偶数から奇数になる。");
  L(40,45,400,45,dim,7);L(40,143,400,143,dim,7);
  for(const x of [71,365]){
    R(x-10,148,20,22,steel,dim);R(x-17,170,34,6,dim);bolt(x,157);
    for(const y of [44,143])R(x-10,y-5,20,10,steel,dim);
  }
  P([[10,68],[10,106],[19,114],[28,106],[28,68]],dim,3);L(19,114,19,146,dim,4);
  if(f)for(const x of [4,34])L(x,76,x,99,mint,2);
  if(c){L(400,45,400,143,gold,8);L(400,94,435,94,dim,5)}
  else {R(413,37,12,37,steel,gold);L(424,55,436,55,dim,4);L(436,55,436,93,dim,4)}
  if(ok)for(let i=0;i<3;i++)line(96,r=>[40+360*r,94+39*Math.cos(k*Math.PI*r/2)*[1,-1,Math.cos(tau*u.t)][i]],i===2?mint:steel,i===2?4:2);
  else L(40,94,400,94,steel,1,true);
  const old=(a,b,d,e,t)=>u.final?[a,b,d,e,t,j2,-1]:[a,b,d,e,t];
  const probe=h=>old(c,k,m,tick((h-40)/30,0,12),0);
  const pitch=()=>old(c,5-k,m,j,0),cap=()=>old(1-c,k,m,j,0);
  const strike=()=>old(c,k,k>1&&ok&&j*k===12?m|(1<<(k-2)):m,j,1);
  if(live){
    if(!mode){
      u.legacy("sensor","管内の圧力センサー",probe);
      u.legacy("pitch","音源を交換",pitch,"btn");
      u.legacy("cap","右のふた",cap,"tap");
      u.legacy("strike","鳴らす",strike,"btn");
    }
    const set=(cover,h,i,r)=>{
      const valid=h%2===cover,bit=valid?1<<(h-2):0;
      return [cover,h,(i===j&&r===j2?m:0)|bit,i,valid?1:0,r,1];
    };
    for(const [i,p]of [j,j2].entries()){
      const y=i?22:158,h=40+30*p,color=i?gold:blue;
      L(40,y,400,y,dim,3);ticks(40,y,400,y,12,i?8:-8,3);
      L(h,y,h,94,color,2);C(h,94,6,color,bg);
      R(h-11,y-7,22,14,steel,color,2);
      W(445,y,i?"B":"A",color,17);
      u.drag("pick"+i,i?"音圧センサー B":"音圧センサー A",h,y,d=>{
        const q=tick((d-40)/30,0,12);
        return i?set(c,k,j,q):set(c,k,q,j2);
      },n(50*p/12,1)+" cm");
    }
    const value=(i,p)=>Math.sin(i*Math.PI*p/24);
    for(const h of [2,3]){
      const a=value(h,j),b=value(h,j2),y=h===2?189:219,record=m&(1<<(h-2));
      W(70,y,170*h+" Hz",h===k?mint:dim,16);
      W(177,y,record?"A "+n(a):"A —",blue,17);
      W(292,y,record?"B "+n(b):"B —",gold,17);
      W(407,y,record?"Σ "+n(a+b):"Σ —",ink,17);
    }
    u.tap("fork","音叉を交換",19,93,()=>set(c,5-k,j,j2));
    u.tap("mouth","右端を開閉",436,94,()=>set(1-c,k,j,j2));
    // In twelfths of the tube, equal positive pressures in the open
    // mode imply symmetry. The next closed mode must have opposite signs.
    const balanced=j+j2===12&&Math.min(j,j2)>=2;
    const cancel=value(3,j)*value(3,j2)<0&&Math.abs(value(3,j)+value(3,j2))<1e-8;
    return [m===3&&balanced&&cancel,
      k*170+" Hz · "+(ok?"共鳴":"共鳴なし")+" · A "+n(50*j/12,1)+" / B "+n(50*j2/12,1)+" cm",
      !ok?"右端を開閉して共鳴させてください。灰色の水平線は共鳴していない状態で、二つの信号が打ち消し合った結果ではありません。":
      !balanced?"まず 340 Hz で A、B の値を比べます。中央の左右に、各管端から同じ距離にセンサーを置いてみてください。":
      m!==3?"センサーを動かさず、音叉を交換してふたを調節し、もう一方の振動数も試してください。":
      "音圧が正と負でなければ打ち消し合いません。510 Hz で、同じ瞬間にどこで空気が圧縮され、どこで膨張するか比べてください。"];
  }
  [2,3].forEach((v,i)=>W(155+i*170,19,v*170+" Hz",m&(1<<i)?mint:dim));
  R(x-12,163,24,24,steel,blue);rail(40,184,360,j/12,12);L(x,94,x,184,blue,3);C(x,94,6,gold);W(x,215,n(50*j/12,1)+" cm",ink,14);
  u.drag("sensor","管内の圧力センサー",x,184,probe,n(50*j/12,1)+" cm");
  if(u.final)u.btn("pitch","音源を交換",pitch);
  u.tap("cap","右のふた",436,94,cap);
  u.btn("strike","鳴らす",strike);
  return [m===3,k*170+" Hz · "+(ok?"共鳴":"共鳴なし")+" · P/Pₘ = "+(f?n(amp):"—"),
    !ok?"変位の節が閉じた端に来るようにしよう。":"音圧が最大なのは変位の節。左から包絡線が最初に交差する点を探そう。"];
});

lab("reflection-boundary","谷を送り返す",
 "両端の間は 360 cm。留め具を調整し、右端で山を、次に左端で谷を返そう。毎回フレームを動かし、1.25 秒後の山か谷の位置を予想する。",
 "自由端は変位を拘束せず同じ向きに反射する。固定端では変位をゼロに保つため反射波が入射波を打ち消す。",
 [0,1,1,0,0,0],[["right"],["photo",225,65],["left"],["photo",345,163]],([l,r,h,j,m,incident,from,px,py],u)=>{
  const x=from??(j%2?315:165),side=j%2?-1:1,wall=side>0?420:60;
  const next=2*wall-x-450*side,sign=h*((j%2?l:r)?-1:1),peakY=114-sign*49;
  const target=side>0?1:-1,done=j===2&&h===-1&&m===1;
  [l,r].forEach((c,i)=>{
    const x=i?420:60;
    L(x,53,x,178,dim,6);R(x-16,46,32,10,steel,dim);R(x-17,173,34,18,steel,dim);bolt(x,50);
    if(c){R(x-13,100,26,28,steel,red);bolt(x,114,6,gold);L(x-10,114,x+10,114,gold,3)}
    else {C(x,114,10,bg,ink);for(const d of [-1,1])A(x,114+d*19,x,114+d*45,mint,2)}
    W(x,27,c?"固定":"自由",c?red:mint);
    u.tap(i?"right":"left","留め具"+(i?" R":" L"),x,201,()=>{
      const state=[i?l:1-l,i?1-r:r,h,j,m,incident];
      return from==null?state:[...state,from];
    });
  });
  const edge=incident+h,peak=edge===0?"0":edge>0?"+2A":"−2A";
  if(j)W(240,24,(j%2?"R":"L")+"   "+(incident>0?"+A":"−A")+" → "+(h>0?"+A":"−A")+"   ·   "+(edge===0?"端 0":edge>0?"端 +2A":"端 −2A"),ink,16);
  R(93,204,294,9,steel,dim);groove(176,185,128,43);
  L(60,114,420,114,dim,1,true);ticks(60,179,420,179,24,-9,4);
  if(u.final&&!(from==null&&j)){
    W(119,226,"Δt 1.25 s",ink,15);W(357,226,"15 cm",ink,15);
  }else W(119,226,"Δt 1 s",ink,15);
  for(const [i,v] of [m,j>=2?h:0].entries()){
    const p=213+54*i;C(p,207,15,steel,dim);if(v)A(p,207+9*v,p,207-9*v,v>0?mint:gold);
  }
  line(100,t=>[60+360*t,114-49*h*Math.exp(-(((60+360*t-x)/29)**2))],mint,4);
  if(j&&!u.final){
    const cx=480-x;
    groove(cx-57,39,114,67);
    L(cx-49,72,cx+49,72,dim,1,true);
    for(const [v,c,w] of [[incident,gold,5],[h,mint,2],[edge,ink,2]]){
      line(50,t=>[cx-40+80*t,72-14*v*Math.sin(Math.PI*t)**6],c,w);
    }
    W(cx-43,88,"Σ",ink,14);
  }
  A(x,h>0?50:85,x+69*(j%2?-1:1),h>0?50:85,gold);
  const send=()=>[l,r,sign,j+1,j%2?m:sign,h];
  if(!u.final)u.btn("go","反対側まで送る",send);
  else{
    u.legacy("go","反対側まで送る",send,"btn");
    if(px!=null){
      line(100,t=>[60+360*t,114-sign*49*Math.exp(-(((60+360*t-next)/29)**2))],gold,2);
      C(next,peakY,4,gold);
    }
    if(j<2){
      const p=px??x,q=py??114;
      R(p-18,q-16,36,32,"none",px==null?blue:red,4);
      u.drag("photo","フレームを動かし反射波を撮影",p,q,(a,b)=>{
        const ix=tick(a,83,397),iy=tick(b,56,166);
        if(Math.abs(ix-next)<=18&&Math.abs(iy-peakY)<=16&&sign===target)return [...send(),next];
        return [l,r,h,j,m,incident,x,ix,iy];
      });
    }
  }
  u.btn("new","山を再発射",()=>[l,r,1,0,0,0]);
  const result="N = "+j+" · y = "+(h>0?"+A":"−A")+(j?" · 前回の反射時の端の変位 "+peak:"");
  if(!u.final)return [false,result+" · 1 s で 360 cm","1秒でひもの全長を進む。反射後の波形を覚えておこう。"];
  return [done,(j&&from==null?"旧版の記録 · ":"")+result+" · x = "+(x-60)+" cm · 1 s で 360 cm"+
    (px==null?"":" · "+(sign===1?"山として反射":"谷として反射")+" · x′ = "+(next-60)+" cm"),
    j>=2?"山を送り直し、別の留め具と比べよう。":
    px==null?"1目盛は 15 cm。端までの距離を引き、残りを折り返して数えよう。":
    sign!==target?"金色は端で反射した波。山と谷が違ったら、反射した側の留め具を交換しよう。":
    "青緑は出発時のパルス、金色は 1.25 s 後の実際の波形。金色の山の頂点か谷底にフレームを移そう。"];
});

lab("sound-intensity","広場のスピーカー",
 "無相関な2音源はどちらも 1 m で 80 dB。広場のマイクを動かし、単独では左右が等しく、同時に鳴らすと 71 ± 0.2 dB になる場所を探そう。両側のメーターは 1 m での音の強さを 100% とし、白線は元の位置での値を示す。",
 "距離が倍になると強さは 1/4 になる。同じ強さを二つ足すと、片方より約 3 dB 高くなる。",
 [1,6,0,0],[["survey",269,41]],(s,u)=>{
  const [a,b,k,m,mode=0,xm=0,ym=0]=s;
  if(u.final&&mode<0)u.archive?.("非干渉の点音源 2 台は各 1 m で 80 dB。距離を決め、交互に消音して各音源を測定し、最後に両方を鳴らそう。個別の値は同じ、合計は 71 ± 0.2 dB にする。",null,null);
  const silence=i=>[a,b,k===i+1?0:i+1,m|(2-i),u.final?-1:0];
  const place=(i,x)=>{
    const v=i?b:a,p=put([a,b,k,m,u.final?-1:0],i,tick((i?1:-1)*(x-240)/30,1,6));
    if(p[i]!==v)p[3]&=~(1<<i);if(k===2-i)p[3]|=1<<i;
    return p;
  };
  if(u.final&&mode>=0){
    const X=x=>240+29*x,Y=y=>121-29*y,px=X(xm),py=Y(ym);
    const rr=[(a+xm)**2+ym**2,(b-xm)**2+ym**2];
    const db=rr.map(v=>80-10*Math.log10(v));
    const sum=80+10*Math.log10(1/rr[0]+1/rr[1]);
    const initial=[1/a**2,1/b**2],level=mode?rr.map(q=>1/q):initial;
    // A common gain on both intensity meters keeps the original 4:1
    // ratio legible. Percentages stay referenced to the 1 m intensity.
    const scale=154/Math.max(...initial,...level);
    groove(32,25,416,188);
    for(let i=-7;i<=7;i++)L(X(i),34,X(i),208,steel,1.2);
    for(let j=-3;j<=3;j++)L(37,Y(j),443,Y(j),j?steel:dim,j?1.2:2);
    if(mode)C(240,121,8,"none",dim,1.5);
    for(const [i,q]of [-a,b].entries()){
      const x=X(q),c=i?mint:gold,cx=i?387:93;
      const col=i?464:16,y=198-scale*initial[i];
      R(col-10,36,20,167,bg,steel,3);
      R(col-6,198-scale*level[i],12,scale*level[i],c,"none",0);
      L(col-10,y,col+10,y,bg,4);L(col-10,y,col+10,y,ink,2);
      C(x,121,29,"none",steel,1.7);
      L(x,121,px,py,c,2,true);
      R(x-13,104,26,34,bg,c,4);C(x,121,8,steel,c);
      W(x,121,i?"R":"L",ink,15);
      W(cx,12,(i?"R  ":"L  ")+(mode?n(db[i],1)+" dB":"—"),c,16);
      W(cx,226,n(Math.sqrt(rr[i]),2)+" m · "+n(100*level[i],2)+"%",ink,16);
      if(!mode){
        u.legacy("mute"+i,i?"R だけ消音／解除":"L だけ消音／解除",()=>silence(i),"tap");
        u.legacy(i?"right":"left","スピーカー"+(i?" R":" L"),x=>place(i,x));
      }
    }
    W(240,12,"1 m / □",ink,15);
    W(240,226,mode?"Σ "+n(sum,2)+" dB":initial.map(v=>n(v/Math.min(...initial))).join(" ∶ "),mode?ink:gold,16);
    C(px,py,14,bg,ink,2);C(px,py,9,dim,ink);
    for(let j=-1;j<=1;j++)L(px-6,py+4*j,px+6,py+4*j,bg,1.4);
    u.drag("survey","広場のマイクを動かす",px,py,(x,y)=>{
      const u=tick((x-240)/14.5,-13,13)/2,v=tick((121-y)/7.25,-12,12)/4;
      // The microphone cannot enter either cabinet's 1 m exclusion circle.
      if((u+a)**2+v*v<1||(u-b)**2+v*v<1)return s;
      return [a,b,0,3,1,u,v];
    },mode?"("+xm+", "+ym+") m":null);
    return [mode&&rr[0]===rr[1]&&Math.abs(sum-71)<=.2,
      "L / R · "+n(Math.sqrt(rr[0]))+" / "+n(Math.sqrt(rr[1]))+" m · "+level.map(v=>n(v*100,2)+"%").join(" / ")+
      (mode?" · "+n(db[0],1)+" / "+n(db[1],1)+" dB · Σ "+n(sum,2)+" dB":
      " · ΔL "+(a<b?"+":"")+n(10*Math.log10(initial[0]/initial[1]))+" dB"),
      rr[0]!==rr[1]?"白線は元の位置での音の強さ。マイクを動かすと、どちらの棒が短くなるかな。左右の高さをそろえてみよう。":
      sum>71.2?"左右は同じでも、同時に鳴らすと目標より大きい。棒の高さをそろえたまま、両方の音の強さを下げられるかな。":
      "左右が等しくなったら、2つの百分率を足してから dB に換算しよう。同時に鳴らすと単独のときと何 dB 違うかな。"];
  }
  const I=[a,b].map(v=>1/v**2),d=80+10*Math.log10(k?I[2-k]:I[0]+I[1]);
  R(230,68,20,47,dim,ink,10);P([[223,100],[223,124],[257,124],[257,100]],gold);L(240,124,240,164,gold);
  for(let j=0;j<5;j++)L(232,75+5*j,248,75+5*j,steel,1.6);
  R(227,159,26,8,steel,gold);rail(60,162,360,.5,12);
  [a,b].forEach((v,i)=>{
    const sign=i?1:-1,x=240+sign*30*v;
    R(x-17,81,34,55,steel,blue);C(x,116,11,bg,blue);C(x,94,5,blue);
    R(x-18,143,36,8,steel,dim);L(x,136,x,149,dim,4);
    for(const d of [-1,1])collar(x+d*12,155,dim,5);
    if(v>1&&k!==i+1)for(const r of [22,31])line(12,t=>[x-sign*r*Math.cos(t-.5),108+r*Math.sin(t-.5)],i?mint:gold,1.5);
    gauge(i?277:43,37,160,k===i+1?0:I[i],i?mint:gold);
    W(i?357:123,16,(i?"R":"L")+"  "+(m&(1<<i)?n(80+10*Math.log10(I[i]),1)+" dB":"—"),ink,15);
    if(k===i+1)L(x-20,131,x+20,81,red,4);
    u.tap("mute"+i,i?"R だけ消音／解除":"L だけ消音／解除",x,111,()=>silence(i));
    W(i?331:126,208,v+" m");
    u.drag(i?"right":"left","スピーカー"+(i?" R":" L"),x,162,r=>place(i,r),v+" m");
  });
  return [!k&&m===3&&I[0]===I[1]&&Math.abs(d-71)<.2,(k?k===1?"R":"L":"L + R")+" · "+n(d,1)+" dB · I₁/I₂ = "+n(I[0]/I[1]),"スピーカーの四角を押すとその側だけ消音、再度押すと解除。移動した側は単独で測り直そう。"];
});

lab("air-column-resonance","メスシリンダーの二つの響き",
 "500 Hz の音叉に替えます。水面を上下に動かして二つの山の両側で値が下がることを確かめ、どちらかの頂点で止めます。下の伸縮尺を調節し、1 目盛目と 3 目盛目を二つの頂点に合わせます。",
 "水面は変位の節、開口端は変位の腹です。1 回目と 2 回目の共鳴長はそれぞれ波長の 1/4、3/4 です。音速が同じなら、振動数の高い音叉では山の間隔が狭まります。",
 [4,4,0],[["sweep",154,63,154,185,154,152],["spacing",343,201]],([l,h,a,mode=0,lo=40,hi=40,unit=20],u)=>{
  const live=u.final&&mode>=0,half=live?34:40;
  if(u.final&&!live)u.archive?.("最初の走査記録を残す。さらに水面を下げ、次のピークを通過してからその位置に戻し、共鳴する長さの差を読もう。","開口端補正を無視すると水面は変位の節。二つの印の間隔は半波長で、音叉の振動数から音速を求められる。");
  const y=v=>40+2.2*v,q=v=>1/(1+38*Math.cos(Math.PI*v/half)**2);
  const x=v=>201+3.5*v,z=v=>149-103*q(v);
  const peak=(v,low,high)=>low<v&&v<high&&q(v)>q(v-1)&&q(v)>q(v+1);
  const nearRail=x=>Math.abs(x-154)<=11;
  R(22,31,10,187,steel,dim);R(11,214,165,12,steel,dim);
  R(55,205,80,9,dim);L(26,57,56,57,dim,5);bolt(27,57);
  tank(57,40,75,165,165-l*2.2);
  R(49,35,14,9,dim);R(127,35,14,9,dim);
  L(154,41,154,206,dim,4);L(126,y(l),154,y(l),blue,4);
  ticks(57,40,57,194,28,11,4);
  if(!u.final)for(let v=5;v<=70;v+=5)L(148,y(v),v%10?160:164,y(v),ink,1.8);
  if(live)for(let v=lo+1;v<hi;v++)if(peak(v,lo,hi))C(154,y(v),6,bg,mint,2);
  P([[75,live?14:10],[75,29],[114,29],[114,live?14:10]],live?blue:gold,5);L(94,29,94,38,gold,5);
  for(let i=0;i<=7;i++){
    L(66,y(i*10),78,y(i*10),ink,1);
    W(x(i*10),168,10*i+"",dim,14);
  }
  line(80,t=>[96+30*q(l)*Math.cos(tau*u.t)*Math.sin(Math.PI*l*t/half),y(l*(1-t))],mint);
  for(let i=0;i<3;i++)L(201,46+34*i,453,46+34*i,steel,1,true);
  ticks(201,149,446,149,14,8,2);L(201,149,459,149,dim,2);W(327,21,live?"500 Hz · L / cm":"425 Hz · L / cm",blue);
  const prior=points=>{
    const lengths=points.map(([x,r])=>tick((r-40)/2.2,4,72));
    return [lengths.at(-1),Math.max(h,...lengths),a,...(u.final?[-1]:[])];
  };
  if(live){
    if(!mode)u.legacyTrace("valve","水面を動かして走査",154,y(l),prior);
    // New run starts with water at the measured antiresonance for
    // 425 Hz. Do not draw the new 500 Hz response outside the sweep.
    line(2*(h-4),r=>{
      const v=4+r*(h-4);
      return [x(v),149-103/(1+38*Math.cos(Math.PI*v/40)**2)];
    },dim,1.25);
    if(hi>lo)line(2*(hi-lo),r=>{const v=lo+r*(hi-lo);return [x(v),z(v)]},mint,3);
    C(x(l),z(l),6,gold,bg);L(x(l),z(l)+5,x(l),151,ink,1.4,true);
    for(let i=1;i<=3;i++){
      const h=x(i*unit);
      L(x((i-1)*unit),38,h,38,i===2?dim:gold,3);
      L(h,38,h,i===2?52:149,i===2?dim:gold,1.5,true);
      C(h,38,i===2?2:4,i===2?dim:gold);
    }
    const X=q=>211+12*(q-6);
    rail(211,201,216,(unit-6)/18,18);
    R(X(unit)-7,189,14,24,steel,gold,2);
    W(320,228,"λ/4  "+unit+" cm · λ/2  "+2*unit+" cm",gold,15);
    u.trace("sweep","新しい音叉で水位を変えて測る",154,y(l),points=>{
      const valid=points.filter(([x])=>x>=94&&x<=198),lengths=valid.map(([,r])=>tick((r-40)/2.2,4,72));
      const low=Math.min(lo,...lengths),high=Math.max(hi,...lengths),end=lengths.at(-1);
      // A return catch is cut only after both neighbouring readings
      // have been sampled. Off the guide the water is free to move.
      if(nearRail(valid.at(-1)[0]))for(let v=end-2;v<=end+2;v++){
        if(peak(v,low,high))return [v,h,a,1,low,high,unit];
      }
      return [end,h,a,1,low,high,unit];
    });
    u.drag("spacing","伸縮尺の目盛幅を調節",X(unit),201,(x,r)=>
      [l,h,a,1,lo,hi,r>=181&&x>=193&&x<=445?tick(6+(x-211)/12,6,24):unit],unit+" cm");
    const observed=lo<17&&hi>51;
    return [observed&&unit===17&&(l===17||l===51),
      "L "+l+" cm · "+n(q(l)*100,1)+"% · "+lo+" – "+hi+" cm · λ/4 "+unit+" cm",
      !observed?"灰色は前の音叉の記録です。新しい音叉では水面を動かした範囲だけ緑の線を描きます。今の水位の上下に山を探してください。":
      unit!==17?"1 目盛は波長の 1/4 です。新しい曲線の二つの山の間隔から求め、金色の破線を同時に合わせられますか？":
      "右のレールに沿ってどちらかの緑の輪へ戻し、音を試そう。水面に移すと微調整できる。二つのピークでは、管内の変位の節がいくつ増える？"];
  }
  if(h>4)line(2*(h-4),r=>{const v=4+r*(h-4);return [x(v),z(v)]},mint,3);
  // A peak is bracketed only after the trace has crossed its right slope.
  if(u.final&&h>60){
    L(x(60),39,x(60),146,mint,2,true);
    C(x(60),46,8,"none",mint);
  }
  L(x(l),35,x(l),149,dim,1,true);C(x(l),z(l),5,gold);
  if(a){L(33,y(a),134,y(a),gold,3);L(x(a),39,x(a),146,gold,2,true)}
  if(u.final)u.trace("valve","水面を動かして走査",154,y(l),prior);
  else{
    u.legacyTrace("valve","水面を動かして走査",154,y(l),prior);
    u.trace("level","レールに沿って水位を動かす",154,y(l),points=>{
      const [x,b]=points.at(-1),[end,high]=prior(points);
      const stop=nearRail(x)&&end>=5&&end<=70?5*Math.round((b-40)/11):end;
      return [stop,Math.max(high,stop),a];
    });
  }
  if(!u.final)u.btn("mark","山に印を付ける",()=>[l,h,l]);
  const edge=u.final&&h===60&&l===60,confirmed=u.final&&h>60;
  const note=edge?"水位を下げて先を測る":confirmed?l===60?"両側の低下を確認":"第 2 ピークに戻す":"";
  groove(211,182,233,49);
  W(327,note?195:206,"ΔL = "+(a?n(l-a):"—")+" cm");
  if(note)W(327,216,note,confirmed?mint:gold,15);
  return [a===20&&h>60&&l===60,"L = "+l+" cm · "+n(q(l)*100,1)+"% · ΔL = "+(a?l-a:"—")+" cm"+(note?" · "+note:""),
    h<=60?"曲線には走査した範囲が残る。次の頂点を通り過ぎ、値が下がるか見よう。":"水位の目盛りに沿って、2 つ目の最大値に戻ろう。"];
});

lab("string-wave-speed","二本の弦のパルス計時台",
 "2つのゲートの距離を入れ替え、さらに A を 0.4 m、B を 0.6 m 延ばす。両端をそれぞれの弦でつった軽い梁に沿って、13 N のおもりを動かそう。ダイヤルで同時到着の時刻を予測し、ピックで確かめる。",
 "弦を伝わる波の速さは、張力を線密度で割った値の平方根。線密度が同じで、同じ時間に 1.5 倍の距離を進むには張力を 1.5² 倍にする必要がある。",
 [9,0,12,25],[["load",397,197],["delay",361,41],["pluck"]],([t,k,d,g,a=9],u)=>{
  const lengths=u.final?[(d+4)/10,(a+6)/10]:[a/10,d/10],times=lengths.map((L,j)=>100*L/Math.sqrt(j?13-t:t));
  const elapsed=u.final?g:times[0],X=L=>35+204*L;
  L(35,45,35,135,dim,4);R(23,75,24,30,steel,mint);u.tap("pluck","同時に弾くピック",35,90,()=>[t,1,d,g,a]);
  [t,13-t].forEach((v,i)=>{
    const end=X(i?1.5:1),wheel=end+20+(u.final&&i?86:0),x=X(lengths[i]),y=45+90*i;
    const dt=times[i]-elapsed,hit=Math.abs(dt)<.01,c=i?gold:blue;
    R(26,y-17,18,43,steel,dim);bolt(35,y+12);
    L(35,y+8,end,y+8,steel);ticks(35,y+8,end,y+8,i?15:10,7,5);
    R(x-5,y-16,10,30,steel,dim,2);C(x,y-13,4,!k?dim:hit?mint:dt>0?gold:red);
    const pulse=35+204*elapsed*Math.sqrt(v)/100;
    line(90,r=>{
      const q=35+(wheel-35)*r;
      return [q,y-(k&&pulse<wheel?20:0)*Math.exp(-(((q-pulse)/12)**2))];
    },mint,3);
    collar(wheel,y+8,dim,8);L(wheel+8,y+8,wheel+8,y+24,dim);
    if(u.final){
      const x=wheel+8;
      if(!i){L(x,y+24,x,116,c,2);L(x,116,x,151,c,1.7,true);L(x,151,x,171,c,2);}
      else L(x,y+20,x,171,c,2);
    }else{
      R(wheel-12,y+23+v*3,40,6,dim);
      for(let j=0;j<v;j++)R(wheel-9,y+23+j*3,34,2,c,bg,0);
    }
    W(137,y+31,(i?"B   ":"A   ")+v+" N · "+lengths[i]+" m",ink,15);
    if(k)W(137,y+50,"t = "+n(times[i],1)+" ms",hit?mint:dt>0?gold:red,15);
  });
  if(u.final){
    // Torques about the right support give T_A L = W (x_B - x).
    // Both pulleys are free, and the short crossbar has negligible mass.
    const Xload=f=>455-188*f/13,x=Xload(t),dial=g=>[361-55*Math.cos((g-25)*Math.PI/50),96-55*Math.sin((g-25)*Math.PI/50)];
    L(267,171,455,171,steel,9);ticks(267,171,455,171,13,8,13,ink);
    collar(267,171,blue,6);collar(455,171,gold,6);
    L(x,171,x,193,ink,3);R(x-25,188,50,28,steel,gold,5);W(x,226,"13 N",gold,15);
    W(247,188,"A",blue,15);W(466,186,"B",gold,15);
    line(32,v=>dial(25+50*v),steel,6);
    for(let j=0;j<=10;j++)C(...dial(25+5*j),j%5?2:4,dim);
    A(361,96,...dial(g),gold,3);collar(361,96);
    W(361,17,g+" ms",ink,16);W(283,89,"25",dim,14);W(439,89,"75",dim,14);
    u.legacy("split","おもりの分配レバーを動かす",(x,y)=>[tick((y-22)/11,1,12),0,d,g,a]);
    u.legacy("gate","共通ゲートの時刻",x=>[t,0,d,25+5*tick((x-75)/26,0,10),a]);
    u.drag("load","梁に沿っておもりを動かす",x,202,x=>[tick((455-x)*13/188,1,12),0,d,g,a],t+" / "+(13-t)+" N");
    u.drag("delay","両ゲートへの到着時刻を予測",...dial(g),(x,y)=>
      [t,0,d,25+5*tick(10*Math.atan2(Math.max(0,96-y),361-x)/Math.PI,0,10),a],"τ? "+g+" ms");
  }else{
    const x=X(d/10);
    L(x,115,x,124,gold,4);
    u.drag("finder","弦 B に沿って光ゲートを動かす",x,120,p=>[t,0,tick((p-35)/20.4,3,15),g,a],"B "+d/10+" m");
    u.drag("finderA","A の弦に沿ってゲートを動かす",X(a/10),31,p=>[t,0,d,g,tick((p-35)/20.4,5,10)],"A "+a/10+" m");
    W(373,49,"μ = 10 g/m",ink);
    W(339,217,"Δt = "+(k?n(times[0]-times[1],1):"—")+" ms",gold);
  }
  const text=k?n(times[0],1)+" / "+n(times[1],1)+" ms":"—";
  return [k&&times.every(v=>Math.abs(v-g)<.01),t+" / "+(13-t)+" N · "+(u.final?"τ = "+g+" ms":"A / B = "+a/10+" / "+d/10+" m")+" · t = "+text,
    k&&Math.abs(times[0]-times[1])<.01?"パルスが同時に到着した。光ゲートを開く時刻も到着時刻に合わせよう。":
    "おもりに近い支点ほど弦の張力は大きい。先ほどの距離の比と張力の比を使って、波の速さと到着時刻を求めよう。黄は未到着、赤は通過済み。"];
});

lab("sound-properties","音色の波形を再現",
 "目標波は測定した 3f の振幅で校正済み。下のプローブを青い差の波形の丸印につなぐと、その成分だけが変わる。成分を分けられる測定点を探し、差の波形全体を 0 にしよう。",
 "三角形に引いた弦を第 4 モードまでで近似する。各モードの減衰率は指の位置での相対振幅の 2 乗に比例する。3f の節は 6f と 9f の節でもあり、これらも元からあれば残る。ただし L/6 ではじくと 6f は励起されない。合成器は 3f の振幅を mm で読み、小数第 1 位に丸めて使う。基本周波数が同じでも、各成分の振幅や位相で音色は変わる。",
 [0,0,0,15,2],[["probe1",132,154],["probe0",294,152]],(state,u)=>{
  const trial=!u.final&&state.length===5,ref=u.final&&u.prior[0]?.length===5;
  if(trial){
    const [, , ,j,lift]=state,hit=stringResponse(j,lift),{shape,keep,gain,amount,other}=hit;
    const X=a=>42+13*a,F=X(j),a=X(5),y=58+8*lift;
    const fmt=t=>t>0&&t<.001?"<0.001":n(t,Math.abs(t-.01)<.0005?4:3);
    const pct=t=>t===1?"100%":t<.01?"<1%":t>.999?">99.9%":n(100*t,1)+"%";
    const frac=j===10?"1/3":j===20?"2/3":j%3===0?n(j/30,1):j+"/30";
    const move=(x,h)=>[0,0,0,x,h];
    u.drag("felt","指を当てる位置",F,22,(p,q)=>
      p<X(1)-11||p>X(29)+11||q>53?state:move(tick((p-42)/13,1,29),lift),frac+" L");
    u.drag("pluck","ピックを引く",a,y,(p,q)=>
      Math.abs(p-a)>31||q<44||q>138?state:move(j,tick((q-58)/8,0,8)),lift/2+" mm");
    if(j===15&&lift===2){
      for(let i=0;i<3;i++)u.legacy("mix"+i,(2+i)+"f",(p,q)=>put([0,0,0],i,tick((111-q)/11,-6,6)));
    }
    // The dashed triangle records the original pull. The green profile
    // is a later same-phase displacement, with no new fixed endpoint.
    W(17,22,"x",ink,17);W(458,22,"L",ink,17);
    L(42,22,432,22,steel,7);ticks(42,22,432,22,30,11,5,dim);
    for(const x of [42,432]){
      R(x-7,41,14,32,steel,dim);collar(x,58,ink,5);
    }
    L(42,58,432,58,dim,1.3,true);
    L(42,58,a,y,gold,2,true);L(a,y,432,58,gold,2,true);
    ticks(a-19,58,a-19,122,8,10,2);
    L(a-19,58,a-19,122,dim,1.7);
    R(F-10,15,20,14,steel,blue);
    R(F-6,26,12,20,blue);R(F-11,43,22,8,steel,blue,3);
    L(F,47,F,58,blue,2,true);
    const field=t=>gain.reduce((v,g,i)=>v+g*Math.sin(Math.PI*(i+1)*t),0);
    line(180,t=>[X(30*t),58+16*field(t)],mint,2.8);
    C(F,58+16*field(j/30),3.5,blue,ink);
    P([[a-10,y+10],[a+10,y+10],[a,y]],gold,2,gold,true);
    W(323,115,frac+" L   ·   "+lift/2+" mm",ink,17);
    // Compare each mode against its own starting amplitude. A dark
    // column below one percent is labelled explicitly, not as zero.
    groove(7,136,209,98);
    keep.forEach((v,i)=>{
      const x=35+51*i,col=i===2?mint:blue;
      R(x-11,162,22,41,steel);L(x-14,162,x+14,162,dim,1.4);
      if(lift)R(x-9,203-41*v,18,41*v,col);
      W(x,149,lift?pct(v):"—",col,15);
      W(x,220,i?(i+1)+"f":"f",ink,16);
    });
    // A non-contact displacement pickup at pL sees only the local
    // contribution of each mode, not a sum of their individual maxima.
    const sum=gain.reduce((s,v,i)=>s+Math.abs(v*shape[i]),0);
    const full=[.25,.5,1,2,4].find(v=>sum<=v)||8;
    const trace=t=>gain.reduce((q,v,i)=>q+v*shape[i]*Math.cos(tau*(i+1)*t),0);
    groove(224,136,248,98);L(237,184,459,184,steel,1.6);
    for(let i=0;i<=4;i++)L(237+55.5*i,159,237+55.5*i,209,steel,1.4);
    line(144,t=>[237+222*t,184-24*trace(t)/full],mint,2.5);
    W(348,149,"L/6   ±"+full+" mm",ink,15);
    W(240,221,"0",dim,15);W(456,221,"T",dim,15);W(348,221,"残った振動",mint,16);
    const reading=frac+" L · "+lift/2+" mm · 3f "+fmt(amount)+" mm · 他の合計 "+fmt(other)+" mm";
    return [false,reading+(lift?" · 3f の残存率 "+pct(keep[2]):"")+" · 縦軸 ±"+full+" mm",""];
  }
  const oldFaders=u.final&&!ref&&state[3]===-2;
  if(oldFaders)u.archive?.(null,null,null);
  else if(!ref)u.archiveRecent?.(null,null,null);
  const third=ref?Math.round(10*stringResponse(...u.prior[0].slice(3)).amount):4;
  const s=state.slice(0,3);
  const target=u.final?[-3,third,0]:[0,0,5],x=t=>22+262*t;
  const synth=(q,t)=>q.reduce((v,g,i)=>v+g/10*Math.sin(tau*t*(2+i)),Math.sin(tau*t));
  const rms=Math.sqrt(s.reduce((v,g,i)=>v+(g-target[i])**2,0)/200);
  const sample=(i,p,q)=>{
    const j=tick((p-24)/27,1,15),t=j/16;
    const f=Math.sin(tau*t*(2+i)),e=synth(target,t)-synth(s,t);
    if(Math.abs(p-(24+27*j))>21||Math.abs(q-(147-17*e))>27)return state;
    const value=Math.abs(f)<1e-8?s[i]:tick(s[i]+10*e/f,-6,6);
    return [...put(s,i,value),i,j];
  };
  const probeNames=["2倍周波数のプローブをつなぐ","3倍周波数のプローブをつなぐ","4倍周波数のプローブをつなぐ"];
  if(u.final&&!oldFaders){
    // A synchronous null probe changes one gain at one sample phase.
    // At a node of that harmonic it has no authority. Elsewhere a
    // second unresolved harmonic can bias its estimate or saturate it.
    const [, , ,channel=-1,cell=-1]=state;
    const X=t=>24+432*t,Y=t=>147-17*(synth(target,t)-synth(s,t));
    const basis=(c,j)=>Math.sin(tau*j*(c+2)/16),colors=[gold,mint,violet];
    groove(9,8,462,184);
    for(let j=0;j<=16;j++)L(X(j/16),26,X(j/16),187,j%4?steel:dim,j%4?1:1.6);
    for(let y of [60,147])L(24,y,456,y,dim,1.4);
    for(const [v,c,w]of [[target,gold,6],[s,mint,2.5]])line(160,t=>[X(t),60-16*synth(v,t)],c,w);
    line(128,t=>[X(t),Y(t)],blue,2.5);
    W(240,18,"RMS "+n(rms,3),ink,15);
    for(let j=1;j<16;j++){
      const x=X(j/16),y=Y(j/16);
      C(x,y,j%4?3.6:5,j===cell?colors[channel]:blue,bg,1.3);
      if(j===cell)C(x,y,10,"none",colors[channel],1.8);
    }
    for(let i=0;i<3;i++){
      const x=96+144*i,c=colors[i];
      R(x-48,199,133,35,steel,dim,4);
      W(x-25,217,(2+i)+"f",c,16);collar(x,217,c,8);
      W(x+46,217,n(s[i]/10),ink,16);
      if(!ref)u.legacy("mix"+i,(2+i)+"f",(x,y)=>[...put(s,i,tick((111-y)/11,-6,6)),-2,-1]);
      u.drag("probe"+i,probeNames[i],x,217,(p,q)=>sample(i,p,q),channel===i&&cell>=0?(i+2)+"f · "+cell+"/16":null);
    }
    const value=cell>0?synth(target,cell/16)-synth(s,cell/16):0;
    const error=cell>0?"e(t) = "+n(value,4):"";
    if(ref){
      W(76,18,"3f   "+n(third/10),gold,15);
      if(cell>0)W(393,18,error,blue,15);
    }
    const node=cell>=0&&Math.abs(basis(channel,cell))<1e-8;
    return [s.every((v,i)=>v===target[i]),"A₂ A₃ A₄ = "+s.map(v=>n(v/10)).join(" / ")+" · RMS = "+n(rms,3)+(cell>=0?" · t/T = "+cell+"/16":"")+(ref&&cell>0?" · "+error:""),
      node?"選んだ正弦波はここでゼロになる。ゲインを変えてもこの点を直せない。別の位相を試そう。":
      s.some(g=>Math.abs(g)===6)?"ゲインが調節範囲の端に達した。他の成分も振幅をもつ点では、補いすぎることがある。":
      "丸の間隔は周期の16分の1。まず1成分だけがゼロにならない点を探そう。青い線全体が小さくなるか確かめよう。"];
  }
  groove(9,10,290,225);groove(310,9,158,225);
  for(let i=0;i<=8;i++)L(x(i/8),21,x(i/8),198,steel,1);
  for(const h of [37,99,147])L(22,h,284,h,steel,1,true);
  L(22,68,284,68,steel);L(22,177,284,177,steel);
  for(const [v,c,w] of [[target,gold,7],[s,mint,3]])line(128,t=>[x(t),68-20*synth(v,t)],c,w);
  line(128,t=>[x(t),177-15*(synth(target,t)-synth(s,t))],blue,3);
  W(145,219,"RMS = "+n(rms,3),blue,16);
  s.forEach((a,j)=>{
    const b=340+48*j;
    R(b-6,42,12,139,steel);ticks(b+6,45,b+6,177,12,-9,3);
    R(b-17,104-11*a,34,14,[gold,mint,violet][j]);L(b,45,b,177,dim,4);L(b-16,111,b+16,111,gold,1);
    W(b,18,(j+2)+"f");W(b,205,n(a/10),ink,15);
    if(oldFaders)u.legacy("probe"+j,probeNames[j],(x,y)=>sample(j,x,y));
    u.drag("mix"+j,(2+j)+"f",b,111-11*a,(x,y)=>{
      const next=put(s,j,tick((111-y)/11,-6,6));
      return oldFaders?[...next,-2,-1]:next;
    },(2+j)+"f · "+n(a/10));
  });
  return [s.every((v,i)=>v===target[i])&&u.final,"A₂ A₃ A₄ = "+s.map(v=>n(v/10)).join(" / ")+" · RMS = "+n(rms,3),
    "3本をいったんゼロにする。青い誤差の周期と向きを見て1つずつ動かし、RMSが小さくなる方向を探そう。"];
});

// A triangular pluck of height h at pL starts at rest. For the first
// four sine modes, d_n = 2h sin(nπp)/(π² n² p(1−p)). A weak local
// viscous damper loses energy in proportion to local velocity squared.
// Ignore modal cross-coupling and use a fixed contact interval. The
// finger lifts before the residual is read at the plucking position.
function stringResponse(j,lift){
  const p=1/6,h=lift/2;
  const shape=[1,2,3,4].map(k=>Math.sin(Math.PI*k*p));
  const keep=shape.map((_,i)=>Math.exp(-10*Math.sin(Math.PI*(i+1)*j/30)**2));
  const gain=shape.map((v,i)=>2*h*v/(Math.PI**2*(i+1)**2*p*(1-p))*keep[i]);
  const amount=gain[2],other=gain[0]+gain[1]+gain[3];
  return {shape,keep,gain,amount,other};
}

lab("echo-ultrasound","二層の反射を切り出す",
 "校正後は幅 40 μs の受信窓を使います。一番左の深さ 6、7.5 cm の二つの層から、窓をドラッグして 9 列を走査します。各列でこの二つの反射だけを受信し、赤い列は測り直せます。",
 "横方向で探触子の位置を、縦方向で受信の遅れを変えます。往復するので深さは音速と反射時間の積の半分です。窓の端でも受信するため、時間窓を水平に動かすだけでは隣の層の信号が混じります。",
 [10,170,1600],[["track",68,115,158,95,338,155,428,125]],([a,b,c,mode=0,j=0,...log],u)=>{
  const live=u.final&&mode>=0,old=(x,y,z)=>u.final?[x,y,z,-1]:[x,y,z];
  const left=p=>old(10*tick((p-50)/22,0,b/10-1),b,c);
  const right=p=>old(a,10*tick((p-50)/22,a/10+1,18),c);
  const speed=()=>old(a,b,c===1600?1400:c+100);
  if(live){
    if(!mode){
      u.legacy("start","受信開始",left);u.legacy("end","受信終了",right);
      u.legacy("speed","深度換算用の音速を切り替える",speed,"btn");
    }
    const center=[90,80,70,85,100,115,130,115,100],x=i=>68+45*i,y=v=>25+v;
    const times=i=>[20,center[i]-30,center[i]-10,center[i]+10,center[i]+30,170];
    const sample=log.length?log:Array(9).fill(0),delay=mode?(a+b)/2:60;
    const hits=i=>times(i).filter(t=>Math.abs(t-sample[i])<=20);
    const ok=i=>sample[i]&&hits(i).length===2&&hits(i)[0]===center[i]-10&&hits(i)[1]===center[i]+10;
    const count=center.filter((_,i)=>ok(i)).length;
    groove(41,17,414,196);
    for(let i=0;i<=9;i++){
      const Y=y(20*i);
      L(47,Y,449,Y,steel);
      if(i%2===0)W(23,Y,20*i+"",dim,14);
    }
    W(66,228,"μs",dim,15);
    W(268,228,c+" m/s · "+count+" / 9",ink,16);
    for(let i=0;i<9;i++){
      const X=x(i),h=sample[i];
      L(X,25,X,205,steel,1.5);
      if(h){
        R(X-16,y(h)-20,32,40,steel,ok(i)?mint:red,3);
        C(X,10,4,ok(i)?mint:red);
      }
      for(const t of times(i)){
        const c=h&&Math.abs(t-h)<=20?ok(i)?mint:red:dim;
        L(X-10,y(t),X+10,y(t),c,3);
      }
    }
    const X=x(j),Y=y(delay);
    R(X-19,Y-20,38,40,"none",gold,2);
    L(X-17,Y,X+17,Y,gold,1.5);
    u.trace("track","界面に沿って受信窓を走査",X,Y,points=>{
      // Store the last delay used at each scan line. Interpolate only
      // crossed columns, including the start if the window moved there.
      const next=sample.slice(),depth=v=>tick((v-25)/5,4,32)*5;
      let h=j,v=delay;
      for(let u=1;u<points.length;u++){
        const [l,t]=points[u-1],[r,b]=points[u];
        if(b<29||b>204||r<44||r>452)continue;
        if(l!==r)for(let i=0;i<9;i++){
          const f=(x(i)-l)/(r-l);
          if(f>0&&f<=1)next[i]=depth(t+f*(b-t));
        }
        h=tick((r-68)/45,0,8);v=depth(b);
        if(u===points.length-1||Math.abs(x(h)-r)<3)next[h]=v;
      }
      return [v-20,v+20,c,1,h,...next];
    });
    return [count===9,"#"+(j+1)+" · "+(delay-20)+" – "+(delay+20)+" μs · "+n((delay-20)*c/20000,3)+" – "+n((delay+20)*c/20000,3)+" cm",
      sample[j]&&!ok(j)?"赤い列でどの層を捉えましたか？ 窓の端が隣の層にちょうど触れても余分な山を拾います。":
      "短い横線が反射波です。校正した音速から二つの深さの往復時間を求め、左端の一組を特定してから、その組に沿って金色の窓を動かしてください。"];
  }
  if(u.final)u.archive?.("校正した音速を使い、深さ6 cmと7.5 cmのピークへ受信窓を移す。幅を40 μs以内にして両側の雑音を除こう。","パルスは往復するため、距離は速さと時間の積の半分。時間窓で特定の深さの反射を分離できる。");
  const t=[20,60,80,100,120,160],x=v=>50+2.2*v,inside=t.filter(v=>v>=a&&v<=b);
  groove(18,34,453,172);
  R(x(a),53,x(b)-x(a),116,steel);L(50,145,446,145,dim);
  t.forEach((v,j)=>line(30,r=>[x(v-8+16*r),145-(j%2?57:70)*Math.exp(-(((r-.5)*5)**2))],inside.includes(v)?mint:gold,3));
  ticks(50,154,446,154,36,10,4);L(50,188,446,188,dim,2);L(50,47,446,47,dim,2);
  for(let j=0;j<=9;j++)W(x(j*20),221,String(20*j),dim,14);
  L(x(a),47,x(a),168,blue);L(x(b),55,x(b),191,violet);
  u.drag("start","受信開始",x(a),47,left,a+" μs");
  u.drag("end","受信終了",x(b),191,right,b+" μs");
  u.btn("speed","深度換算用の音速を切り替える",speed);
  R(65,12,23,19,steel,dim);R(60,25,33,7,blue);
  P([[75,13],[75,6],[134,6],[134,34]],dim,2);W(246,18,"c = "+c+" m/s",mint,15);
  return [c===1500&&inside.length===2&&inside[0]===80&&inside[1]===100&&b-a<=40,a+" – "+b+" μs · "+n(a*c/20000)+" – "+n(b*c/20000)+" cm","まず深度換算用の音速を校正しよう。時間は往復時間で、窓の端のピークも受信する。"];
});

// Steady-state base excitation of a roof plus a tuned auxiliary mass.
// Divide stiffness by (2π)² and mass by the roof mass. Let x be roof
// travel relative to the table and u the slider relative to the roof.
// A*x - μ*B*u = v²,   -v²*x + (B-v²)*u = v²  for unit table travel.
// Use the complex responses, including the phase between the two masses.
function quakePair(f,t,v){
  const w=v*v,h=t*t,a=f*f-w,b=.52*f*v,c=.24*t*v,mu=.25;
  const den=Math.hypot(a*(h-w)-b*c-mu*h*w,a*c+b*(h-w)-mu*c*w);
  const re=(1+mu)*h-w,im=(1+mu)*c;
  const roof=w*Math.hypot(re,im)/den,travel=w*Math.hypot(f*f,b)/den;
  const phase=Math.atan2(b,f*f)-Math.atan2(im,re);
  return {roof,travel,phase};
}
kit.studio.quakePair=quakePair;
const shakeTones=[4,5,6,7,8];
const shakeMount=j=>156-116/(j/20)**2;
const shakeRatio=(f,d,v)=>(v/f)**2/Math.hypot(1-(v/f)**2,(d?.52:.08)*v/f);
const shakeY=g=>133-111*Math.log1p(g)/Math.log(14);
const shakeX=j=>243+50*(j-4);
// Only measured stations can be selected. A free tip, not the frequency
// detent, stores the landing. Dragging past an end cannot pin its reading.
function quakePin([f,d,m,r,mask,tag,y,x]){
  if(x==null||(mask&124)!==124)return false;
  const g=shakeRatio(f,d,r/4);
  return Math.abs(x-shakeX(r))<=23&&Math.abs(y-shakeY(g))<=15&&
    shakeTones.every(j=>shakeRatio(f,d,j/4)<=g);
}

lab("seismic-waves","屋上のもう一つの振動子",
 "筋交いは残す。柱の固定具を上げると柱が硬くなり、屋上のばね留めを右へ動かすと同調周波数が上がる。元のピーク △ と比べ、5 点とも床の台に対する振幅 ○ を入力の 1.2 倍未満、おもりの床に対する振幅 □ を入力の 4.5 倍以下にする。最も高い □ に照準を合わせよう。",
 "柱を硬くすると共振のピークが動く。スライダーは往復し、ばねとダンパーを介して床に力を加える。床の揺れが小さくてもスライダーは大きく動くことがある。確認できたのは測った 5 周波数の範囲に限られる。",
 [1,0,0],[["braceHeight",51,137],["snub",104,19],["inspect",343,62]],(s,u)=>{
  const [f,d,m,station=m&2?8:m&1?4:2,mask=(m&1?4:0)+(m&2?64:0),tag,aim=153,tip]=s;
  const scan=u.phase===0&&(tag!=null||s.length===3&&f===1&&!d&&!m),compare=u.phase===1&&tag!=null,tuned=u.final&&tag!=null;
  const pen=scan&&(tag==null||tip!=null),r=pen&&tip==null?4:station;
  const ref=u.prior[0]?.[7]!=null?u.prior[0]:null;
  if(tag==null&&!scan)u.archive?.();
  if(tag!=null&&!pen&&!ref)u.archiveRecent?.();
  const z=d?.26:.04,ratio=shakeRatio;
  const measured=v=>quakePair(f,tag/20,v);
  const gain=v=>tuned?measured(v).roof:ratio(f,d,v);
  const phase=tau*u.t*r/4,x=mask?1.8*gain(r/4)*Math.sin(phase):0;
  const options=tuned?[1,1.125,1.3,1.5,1.72,2]:[1,1.125,1.3,1.5,1.72,2,2.4,3];
  // Cantilever stiffness is proportional to the inverse cube of the free length.
  const collarY=v=>52+135/v**(2/3),y=collarY(f);
  R(18,215,177,10,steel,dim);
  for(const px of [48,105,162])collar(px,210,dim,6);
  R(21,187,171,19,steel,dim);
  for(const a of [51,157]){
    L(a,187,a,y,steel,15);L(a,y,a+x,52,dim,6);
    R(a-12,y-6,24,12,steel,mint,3);
  }
  for(const v of options)L(22,collarY(v),35,collarY(v),dim,2);
  R(26+x,38,154,14,blue);
  if(tuned){
    const q=measured(r/4),axis=shakeMount(tag),block=156+x+1.8*q.travel*Math.sin(phase+q.phase);
    L(32+x,32,178+x,32,dim,4);
    for(let i=20;i<=40;i++)L(shakeMount(i),29,shakeMount(i),i%5?32:36,ink,1);
    S(axis+x,19,block-9,19,4,6,gold);
    R(axis+x-4,10,8,21,mint,dim,2);R(block-9,10,18,19,gold,ink,2);
    u.drag("snub","同調ばねの留め具を動かす",axis,19,(p,q)=>{
      let value=20;
      for(let t=21;t<=40;t++)if(Math.abs(p-shakeMount(t))<Math.abs(p-shakeMount(value)))value=t;
      return [f,d,m,r,mask,value,aim];
    },tag/20+" Hz");
  }else W(105,19,"f₀ = "+f+" Hz",ink,16);
  const a=d?51+x:157,b=d?58:108;
  L(157,181,a,b,gold,4);L(157,181,(157+a)/2,(181+b)/2,gold,10);
  C(51+x,58,9,bg,gold,2);C(a,b,6,gold);C(157,181,5,ink);
  if(!d)L(51+x,58,157,181,gold,1.4,true);
  const clampAt=(p,q)=>{
    const v=options.reduce((a,b)=>Math.abs(q-collarY(a))<Math.abs(q-collarY(b))?a:b);
    if(Math.abs(p-51)>30||q<101||q>207||v===f)return s;
    return tuned?[v,d,m,r,mask,tag,aim]:[v,d,0];
  };
  // The moving socket accepts every phase of the oscillation. Mounting
  // the brace on an existing trace immediately retests that same band.
  const join=(p,q)=>{
    if(d)return Math.abs(p-157)<=38&&Math.abs(q-108)<=40?
      compare?[f,0,0,r,mask,0]:[f,0,0]:s;
    return Math.abs(p-51)<=51&&Math.abs(q-58)<=34?
      compare?[f,1,3,r,mask,0]:[f,1,0]:s;
  };
  if(tuned)u.drag("braceHeight","柱脚の固定具を動かす",51,y,clampAt,f+" Hz");
  else if(compare)u.drag("brace","筋交いのダンパーを着脱",d?51:a,b,join);
  else if(tag==null){
    u.legacy("floor","床の剛性",()=>[f===1?2:f===2?3:1,d,0],"tap");
    u.legacy("damper","ダンパー着脱",()=>[f,1-d,0],"tap");
    if(scan&&f===1&&!d){
      u.legacy("clamp","柱脚の固定具を動かす",clampAt);
      u.legacy("diagonal","ダンパーを床に接続するか右の柱に戻す",join);
    }else{
      u.drag("clamp","柱脚の固定具を動かす",51,y,clampAt);
      u.drag("diagonal","ダンパーを床に接続するか右の柱に戻す",d?51:a,b,join);
    }
  }
  const live=compare||tuned||pen;
  const X=v=>live?shakeX(v*4):205+68*v,Y=shakeY;
  groove(198,12,275,216);
  for(const j of live?[1,1.5,2]:[1,2,3]){
    L(X(j),22,X(j),139,steel,1.3,true);
    W(X(j),180,j+" Hz",dim,15);
  }
  const cut=Y(1.2);
  L(236,cut,461,cut,gold,1.8,true);
  W(216,cut,"1.2",gold,14);
  L(238,134,455,134,dim,1.5);ticks(239,151,443,151,live?4:12,9,2);
  L(239,151,443,151,steel,4);
  if(pen){
    for(const j of shakeTones){
      const k=shakeX(j),done=mask&(1<<(j-2));
      L(k,32,k,149,steel,1,true);
      C(k,151,5,done?mint:bg,done?mint:dim,2);
    }
  }else if(!live&&scan)L(X(1),151,X(2),151,gold,3);
  if(u.prior.length){
    const [a,b]=u.prior.at(-1);
    for(const j of compare||tuned?shakeTones:[4,8])C(X(j/4),Y(ratio(a,b,j/4)),6,"none",dim,1.6);
  }
  if(tuned){
    L(236,Y(4.5),461,Y(4.5),violet,1.8,true);
    W(216,Y(4.5),"4.5",violet,14);
  }
  for(let j=2;j<=14;j++)if(mask&(1<<(j-2))){
    const p=X(j/4),q=Y(gain(j/4));
    L(p,q,p,134,steel,2);C(p,q,j===r?6:4,gain(j/4)<1.2?mint:red,bg);
    if(tuned){
      const t=measured(j/4).travel;
      R(p-4,Y(t)-4,8,8,t<=4.5?violet:red,ink,1);
    }
  }
  const shaker=(p,q)=>{
    if(p<228||p>456||Math.abs(q-153)>31)return s;
    const j=tick((p-205)/17,2,14);
    return [f,d,m|(j===4?1:j===8?2:0),j,mask|(1<<(j-2))];
  };
  if(tag==null){
    u.legacy("low","1 Hz",()=>[f,d,m|1],"btn");
    u.legacy("high","2 Hz",()=>[f,d,m|2],"btn");
  }
  if(scan&&f===1&&!d&&tip==null){
    if(tag==null)u.legacy("shaker","振動台の駆動周波数を変える",shaker);
    const oldSweep=points=>{
      let hits=mask,last=station;
      for(let i=1;i<points.length;i++){
        const next=tick((points[i][0]-205)/17,2,14);
        for(let j=Math.min(last,next);j<=Math.max(last,next);j++)hits|=1<<(j-2);
        last=next;
      }
      return [1,0,(hits&4?1:0)+(hits&64?2:0),last,hits,0];
    };
    if(pen)u.legacyTrace("sweep","周波数を掃引して記録",205+17*station,153,oldSweep);
    else u.trace("sweep","周波数を掃引して記録",X(r/4),153,oldSweep);
  }else if(!live)u.drag("shaker","振動台の駆動周波数を変える",X(r/4),153,shaker);
  // The triangle is the student's original peak, retained at the same
  // frequency through both retrofits. Circles belong to the latest run.
  if(ref||pen&&quakePin(s)){
    const [F,D,,j]=ref||s,q=Y(ratio(F,D,j/4)),p=shakeX(j)+(pen?48:0);
    if(pen)L(shakeX(j),q,p-6,q,gold,2);
    P([[p,q-10],[p+11,q+8],[p-11,q+8],[p,q-10]],gold,2.5);
  }
  if(pen){
    const p=tip??217,q=aim,done=shakeTones.filter(j=>mask&(1<<(j-2))).length;
    const g=gain(r/4),pinned=quakePin(s);
    L(212,q,470,q,dim,1.2,true);
    L(shakeX(r),23,shakeX(r),151,dim,1.2,true);
    C(p,q,12,"none",gold,2);
    L(p-6,q,p+6,q,ink,1.5);L(p,q-6,p,q+6,ink,1.5);
    const value=r/4+" Hz · "+(mask?n(g,3)+"×":"—")+" · "+done+"/5";
    W(345,206,value,ink,16);
    u.trace("seismograph","記録ペン",p,q,points=>{
      let hits=mask,last=r;
      for(const [x] of points){
        const next=tick(4+(x-243)/50,4,8);
        for(let j=Math.min(last,next);j<=Math.max(last,next);j++)hits|=1<<(j-2);
        last=next;
      }
      const [x,y]=points.at(-1);
      return [1,0,(hits&4?1:0)+(hits&64?2:0),last,hits,0,clip(y,4,159),clip(x,213,470)];
    });
    const status=done<5?"白抜きの目盛りは未測定":pinned?"△ で床のピークを記録":
      Math.abs(p-shakeX(r))>23||Math.abs(q-Y(g))>15?"測定した丸印にペン先を合わせよう":"もっと高い丸印がある";
    return [false,value+" · "+status,status];
  }
  if(live){
    L(X(r/4),20,X(r/4),150,dim,1.1,true);
    W(345,207,n(r/4)+" Hz · "+n(gain(r/4))+"×"+(tuned?" / "+n(measured(r/4).travel)+"×":""),ink,15);
    if(tuned){
      L(232,aim,456,aim,dim,1.2,true);
      C(X(r/4),aim,12,"none",gold,2);
      u.drag("inspect","おもりの最大変位を指す",X(r/4),aim,(p,q)=>
        [f,d,m,tick(4+(p-243)/50,4,8),mask,tag,tick(q,39,153)],r/4+" Hz");
    }else if(d)u.drag("loss","減少量が最大の点を示す",X(r/4),153,p=>{
      const j=tick(4+(p-243)/50,4,8);
      return [f,d,m,j,mask,j];
    },r/4+" Hz");
    if(compare){
      const before=ratio(f,0,r/4);
      return [false,n(r/4)+" Hz · "+n(before)+"× → "+n(gain(r/4))+"×","灰色の白抜きの円は装着前の測定値です。共振点の変化に加え、高周波側もどう変わったか見よう。"];
    }
    const points=shakeTones.map(j=>measured(j/4));
    const peak=Math.max(...points.map(p=>p.roof)),exc=Math.max(...points.map(p=>p.travel));
    const hint=peak>=1.2?"丸い点は台に対する床の変位。柱のたわむ部分を短くし、屋上のスライダーで揺れを抑えよう。":
      exc>4.5?"四角い点は床に対するスライダーの振幅。紫線を超える場合は屋上の留め具を少しずらし、どの周波数で最も振れるか見よう。":
      "床もおもりも制限内だ。モニターの照準を一番高い四角に合わせよう。隣の点とは水平線で比べられる。表示の ○ は床、□ はおもりだ。";
    const current=points[r-4],marked=current.travel===exc&&Math.abs(aim-Y(exc))<=13;
    const reference=ref?" · △ "+ref[3]/4+" Hz ○ "+n(ratio(ref[0],ref[1],ref[3]/4),3)+"× → "+n(gain(ref[3]/4),3)+"×":"";
    return [peak<1.2&&exc<=4.5&&marked,"f₀ = "+f+" Hz · fₐ = "+tag/20+" Hz · max ○ "+n(peak,3)+"× · □ "+n(exc,3)+"× · "+r/4+" Hz (○ "+n(current.roof,3)+", □ "+n(current.travel,3)+")"+reference,hint];
  }
  W(345,206,(r/4)+" Hz  ·  "+(mask?n(gain(r/4),3)+"×":"—"),ink,17);
  if(scan&&f===1&&!d)return [false,r/4+" Hz · "+(mask?n(gain(r/4),3)+"×":"—")+" · "+shakeTones.filter(j=>mask&(1<<(j-2))).length+"/5",
    "金色の線の 5 周波数を通過しよう。"];
  return [m===3&&!!d&&Math.max(gain(1),gain(2))<1.2,
    "f₀ = "+f+" Hz · ζ = "+n(z)+" · 1, 2 Hz: "+(m&1?n(gain(1)):"—")+", "+(m&2?n(gain(2)):"—"),
    !d?"金色のダンパーの上端を左上の穴につなぎ、減衰比 ζ を確認しよう。":
    m!==3?"構造を変えたら二つの周波数で測り直します。白抜きの円は前の測定値です。":
    "赤い点は限度を超えています。柱の自由に曲がる部分を短くすると、共振域は高周波側と低周波側のどちらへ移るかな？"];
});

lab("seismic-triangulation","初動から震央を探す",
 "地図は 1 目盛 6 km。三つの円から震央に旗を立て、右の金色の点を D 地点の S 波到達時刻と距離に合わせます。二本の走時線を三地点の記録に重ね、D の P 波は 7 秒に到着したとして独立記録と比べます。",
 "横軸は到達時刻、縦軸は震央距離です。傾きは 6、3 km/s の速度を示します。P、S 波の到達時刻は違っても、同時に出た二つの波の直線を延長すると同じ発震時刻で交わります。",
 [0,0,15,0,15,0,15,0,0,0,0],[["epicentre",152,120],["travel",421,91],["reveal"]],(s,u)=>{
  const [j,,,,,,,px,py,t,open]=s,x=px||2,y=py||13,time=t||8,d=i=>s[2*i+2]-s[2*i+1],palette=[mint,gold,violet,blue];
  // Uniform velocities, shallow source, shared clock. The first packet is
  // smaller. Both onsets start on a grid line, never at the first crest.
  const signal=(z,p,q)=>(z>p?10*Math.exp(-.26*(z-p))*Math.sin(11*(z-p)):0)
    +(z>q?34*Math.exp(-.24*(z-q))*Math.sin(8*(z-q)):0);
  if(!u.final){
    const P0=[6,5,4][j],S0=2*P0-1,p=s[1+2*j],q=s[2+2*j],X=i=>30+28*i;
    R(18,17,449,158,bg,dim,6);
    for(let i=0;i<=15;i++){
      L(X(i),42,X(i),129,steel,1);W(X(i),138,i,ink,15);
    }
    L(25,92,455,92,steel,1);
    line(420,r=>[X(15*r),92-signal(15*r,P0,S0)],palette[j],2);
    L(30,31,450,31,dim,2);L(30,161,450,161,dim,2);
    [[p,31,gold,"P"],[q,161,blue,"S"]].forEach(([v,h,c,z])=>{
      L(X(v),43,X(v),129,c,1.7,true);
      C(X(v),h,10,steel,c);W(10,h,z,c,14);
    });
    L(43,211,343,211,dim,3);
    for(let i=0;i<3;i++){
      const left=43+150*i,matched=s[1+2*i]===6-i&&s[2+2*i]===11-2*i;
      R(left-17,191,139,39,i===j?steel:bg,i===j?palette[i]:dim,6);
      W(left+57,211,"ABC"[i]+" · "+d(i)+" s",palette[i],15);
      C(left+107,211,6,matched?mint:bg,dim,1.5);
      if(i===j)collar(left,211,matched?mint:gold,9);
    }
    u.drag("P","P 波の到着",X(p),31,x=>put(s,1+2*j,tick((x-30)/28,0,q-1)),p+" s");
    u.drag("S","S 波の到着",X(q),161,x=>put(s,2+2*j,tick((x-30)/28,p+1,15)),q+" s");
    u.drag("drum","観測点の切り替え",43+150*j,211,x=>put(s,0,tick((x-43)/150,0,2)),"ABC"[j]);
    return [false,"ABC"[j]+" · P "+p+" s · S "+q+" s · Δt "+d(j)+" s → "+6*d(j)+" km",""];
  }
  const mode=s[11]||0,distance=s[12]||2,live=mode>=0;
  if(!live)u.archive?.("震源の浅い地震です。地図の 1 目盛りは 6 km です。A、B、C の距離を示す円を使って旗を立てます。D 地点に P 波が届いたのは 7 秒の時点です。旗の位置から S 波の到着時刻を予測し、D 地点の独立した記録と照合します。","地震が発生した時刻がわからなくても、2 つの波の到着時刻の差を取ると、共通の発生時刻が消えます。円の交点から、別の観測点の記録も説明できるはずです。");
  const X=i=>22+13*i,Y=i=>16+13*i,jobs=[[6,5],[10,12],[13,8],[10,2]],r=Math.hypot(x-10,y-2);
  R(14,9,276,222,bg,dim,3);
  for(let i=0;i<=20;i++)L(X(i),16,X(i),224,steel,1);
  for(let i=0;i<=16;i++)L(22,Y(i),282,Y(i),steel,1);
  if(px)L(X(x),Y(y),X(10),Y(2),blue,1.8,true);
  jobs.forEach(([i,j],k)=>{
    const a=X(i),b=Y(j),c=palette[k];
    if(k<3)C(a,b,13*d(k),"none",c,2);
    C(a,b,6,c,ink,1);W(a-13,b-9,"ABCD"[k],c,14);
    if(!live)W(386,20+25*k,"ABCD"[k]+"   "+(k<3?6*d(k):px?n(6*r,1):"—")+" km",c,16);
  });
  const xx=X(x),yy=Y(y);
  C(xx,yy,5,bg,red,2);L(xx,yy,xx,yy-22,ink,2);
  P([[xx,yy-24],[xx+21,yy-18],[xx,yy-12]],red,1,red,true);
  const place=(a,b)=>[...s.slice(0,7),tick((a-22)/13,1,19),tick((b-16)/13,1,15),t,0,...(mode?[mode,distance]:[])];
  const forecast=a=>[...s.slice(0,9),8+tick((a-316)/12,0,12),0,-1,2];
  const gap=Math.max(...jobs.slice(0,3).map(([i,j],k)=>Math.abs(Math.hypot(x-i,y-j)-d(k))));
  u.drag("epicentre","震央の位置を示す旗",xx,yy,place,px?"D "+n(6*r,1)+" km":"—");
  u.btn("reveal","D 地点の波形と照合",px&&t?()=>put(s,10,1):null);
  if(live){
    if(!mode)u.legacy("forecast","D 地点の S 波到着時刻",forecast);
    const at=v=>317+8*v,Y=d=>163-12*d,start=time-2*distance;
    groove(303,24,172,151);
    W(390,12,"D  "+(px?n(r*6,1):"—")+" km · P 7 s",blue,15);
    for(let i=0;i<=9;i++)L(317,Y(i),461,Y(i),steel);
    for(let i=0;i<=18;i++)L(at(i),Y(9),at(i),Y(0),steel,1);
    for(let i=0;i<3;i++){
      const col=palette[i],P=s[2*i+1],S=s[2*i+2],y=Y(d(i));
      L(at(P),y,at(S),y,col,1.5,true);
      C(at(P),y,3.8,bg,col);C(at(S),y,3.8,col);
    }
    // A horizontal slice intersects the P and S lines at the two
    // arrival times. Both lines must extrapolate to a shared origin.
    for(let f=1;f<=2;f++){
      const lo=Math.max(0,-start/f),hi=Math.min(9,(18-start)/f);
      if(hi>lo)L(at(start+lo*f),Y(lo),at(start+hi*f),Y(hi),f===1?blue:gold,2.5);
    }
    L(at(7),Y(9),at(7),163,blue,1.5,true);
    if(px&&r<=9)L(317,Y(r),461,Y(r),ink,1.6,true);
    collar(at(time),Y(distance),gold);
    W(390,39,(t||"?")+" s · "+6*distance+" km",ink,15);
    R(304,179,164,47,bg,dim);
    if(open){
      line(220,z=>[316+144*z,202-.56*signal(18*z,7,13)],blue,1.6);
      L(at(time),183,at(time),222,gold,2,true);
    }else W(386,202,"D · S ?",dim);
    u.drag("travel","D 地点の距離と S 波到達時刻",at(time),Y(distance),(x,y)=>{
      if(x<302||x>475||y<45||y>176)return s;
      return [...s.slice(0,9),tick((x-317)/8,1,18),0,1,tick((163-y)/12,1,9)];
    },time+" s · "+6*distance+" km");
    return [!!open&&gap<.1&&t===13&&distance===6,
      "D "+(px?n(6*r,1):"—")+" km · S "+(t||"—")+" s · "+6*distance+" km · t₀ "+(t?start:"—")+" s",
      open&&gap>=.1?"時刻の予測と旗の位置を別々に確かめます。旗ざおの根元が A、B、C 三地点の円に同時に重なるようにしてください。":
      px&&Math.abs(r-distance)>.1?"地図の旗から D 地点までの距離と比べてください。金色の点の高さも同じ距離を表します。":
      "右図は横 1 目盛が 1 秒、縦 1 目盛が 6 km。白抜きの点は P、塗りつぶした点は S 波の到達時刻です。金色の点を S の直線に重ねてください。"];
  }
  W(387,125,"P 7 s · S "+(t||"?")+" s",gold,16);
  rail(316,156,144,(time-8)/12,12);collar(316+12*(time-8),156);
  R(304,179,164,47,bg,dim);
  if(open){
    line(220,z=>[316+144*z,202-.56*signal(8+12*z,7,13)],blue,1.6);
    L(316+12*(t-8),183,316+12*(t-8),222,gold,2,true);
  }else W(386,202,"D · S ?",dim);
  u.drag("forecast","D 地点の S 波到着時刻",316+12*(time-8),156,forecast,time+" s");
  return [!!open&&gap<.1&&t===13,"1 □ = 6 km · D "+(px?n(6*r,1):"—")+" km · Δt "+(t?t-7:"—")+" s"+(open?" · S 波のずれ "+(t-13)+" s":""),
    open&&gap>=.1?"D 地点までの距離が合っていても、旗の根元がほかの 3 地点の円周すべてに重なるか確かめます。":"D 欄は旗から D 地点までの距離です。6 km ごとに到着時刻の差が 1 秒増えます。時間差と到着時刻を区別します。"];
});

lab("string-harmonic-spectrum","ピックアップで倍音を消す",
 "ピックを先ほどの位置に残し、その真下にピックアップ A を固定する。右の B を同相（＋）か逆相（−）のレールに置く。2つの信号を合わせて基音と第5倍音を残し、第2、第3倍音を消そう。",
 "節で弦をはじくと、そのモードは励起されない。同じモードの信号が2つのピックアップで打ち消し合う場合もある。棒の高さは位置による結合を比べたもので、はじいた形や周波数の影響を除いている。",
 [1,5,0],[["coil",180,89]],([p,q,k,mode=0,polarity=1],u)=>{
  if(u.final&&mode<0)u.archive?.("弦と収音を合わせて表示する。中央より左ではじき、そこから弦長の 1/6 だけ右で収音する。基本振動と第 5 倍音を残し、第 2、第 3 倍音を消そう。","あるモードの節で弦をはじくとそのモードは励起されず、節に置いたセンサーでも検出できません。棒の高さは、弦の形や振動数の影響を除いた位置による結合係数を表します。",null);
  if(u.final&&mode>=0){
    const pick=u.prior[1]?.[0]||4,X=d=>60+60*d,station=X(pick);
    const phi=(j,v)=>Math.sin(j*v*Math.PI/6),f=j=>phi(j,pick)*(phi(j,pick)+(mode?polarity*phi(j,q):0))/2;
    const b=mode?X(q):450,h=mode?(polarity===1?89:127):108;
    L(60,59,420,59,steel,4);
    P([[60,59],[station,27],[420,59]],gold,3);
    for(const x of [60,420]){R(x-7,36,14,37,steel,dim);collar(x,59)}
    P([[station-11,11],[station+11,11],[station,29]],mint,1.5,mint,true);
    L(station,34,station,62,blue,2,true);R(station-15,48,30,22,steel,blue,4);W(station,59,"A",blue,16);
    for(const [y,s]of [[89,"+"],[127,"−"]]){
      L(60,y,420,y,dim,3);ticks(60,y,420,y,24,9,4);
      W(35,y,s,ink,20);
    }
    if(mode)L(b,h-12,b,60,gold,1.8,true);
    R(b-(mode?15:43),h-13,58,26,steel,gold,4);W(b+(mode?29:-29),h,"B",gold,16);
    u.drag("coil","B の位置と結線の向きを選ぶ",b,h,(x,y)=>{
      if(x<61||x>426||y<69||y>146)return [p,q,k,mode,polarity];
      return [pick,tick((x-60)/15,1,23)/4,0,1,y<108?1:-1];
    },mode?"B "+(polarity===1?"+":"−")+q*4+"/24":null);
    if(!mode){
      const at=a=>tick((a-60)/15,1,23)/4;
      u.legacy("pick","弦をはじく点",a=>[tick((a-60)/60,1,5),q,k,-1]);
      u.legacy("mic","音を拾う点",a=>[p,tick((a-60)/60,1,5),k,-1]);
      u.legacy("plectrum","弦をはじく点",(a,b)=>[a>=65&&a<=415&&Math.abs(b-40)<=32?at(a):p,q,k,-1]);
      u.legacy("pickup","音を拾う点",(a,b)=>[p,a>=65&&a<=415&&Math.abs(b-124)<=32?at(a):q,k,-1]);
      u.legacy("spectrum","スペクトルの表示を変更",()=>[p,q,(k+1)%3,-1],"tap");
      u.legacy("lead","はじく位置、両方、集音位置の端子を切り替える",(a,b)=>[p,q,a>409&&b>=20&&b<146?(b<61?1:b<103?0:2):k,-1]);
    }
    // Signed pickup coefficients are displayed separately. The
    // amplitude at the output also includes the excitation coefficient.
    for(let j=1;j<=5;j++){
      const x=40+80*j,a=phi(j,pick),s=mode?polarity*phi(j,q):0;
      R(x-35,150,70,59,bg,steel,3);
      L(x-34,180,x+34,180,dim,1.2);
      for(const [i,v]of [a,s,f(j)].entries())if(Math.abs(v)>1e-8){
        R(x-27+20*i,180-25*Math.max(v,0),14,25*Math.abs(v),[blue,gold,mint][i]);
      }
      W(x,223,j+" f",j===2||j===3?red:ink,15);
    }
    W(43,162,"A",blue,15);W(43,181,"B",gold,15);W(43,200,"H",mint,15);
    const silent=Math.abs(f(2))+Math.abs(f(3))<1e-8,kept=Math.abs(f(1)*f(5))>.000001;
    return [mode&&silent&&kept,"A "+pick+"/6 · B "+(mode?(polarity===1?"+":"−")+q*4+"/24":"—")+" · H₂ "+n(f(2))+" · H₃ "+n(f(3)),
      !mode?"各組の左から順に、2つのピックアップの係数 A、B と合成出力 H。下向きの棒は負の値を表す。":
      !kept?"基音か第5倍音まで消えている。両端の組を見て、B の位置か結線を変えてみよう。":
      "2 f の2つの信号を見よう。大きさをそろえて逆向きにするには、位置を変える方法とコイルの結線を変える方法がある。"];
  }
  const legacy=(a,b,c)=>u.final?[a,b,c,-1]:[a,b,c];
  const x=j=>60+j*60,f=j=>Math.abs((k===2?1:Math.sin(j*p*Math.PI/6))*(k===1?1:Math.sin(j*q*Math.PI/6)));
  for(let j=0;j<=6;j++)L(x(j),36,x(j),135,steel);
  // The two mode profiles reveal separate families of nodes.
  for(const j of [2,3]){
    const c=j===2?blue:violet;
    line(64,u=>[60+360*u,87+17*Math.sin(Math.PI*j*u)],c,1.7);
    for(let i=1;i<j;i++)C(60+360*i/j,87,4,c,bg);
  }
  L(60,40,420,40,dim,4);L(60,126,420,126,dim,4);
  for(const d of [60,420]){R(d-7,25,14,108,steel,dim);collar(d,98)}
  P([[x(p)-10,44],[x(p)+10,44],[x(p),60]],mint,1.5,mint,true);
  R(x(q)-13,107,26,22,steel,blue,2);
  P([[60,98],[x(p),60],[420,98]],gold,3);
  L(x(q),91,x(q),124,blue,4);
  ticks(60,40,420,40,24,10,4);ticks(60,126,420,126,24,10,4);
  u.legacy("pick","弦をはじく点",a=>legacy(tick((a-60)/60,1,5),q,k));
  u.legacy("mic","音を拾う点",a=>legacy(p,tick((a-60)/60,1,5),k));
  const at=a=>tick((a-60)/15,1,23)/4;
  u.drag("plectrum","弦をはじく点",x(p),40,(a,b)=>a>=65&&a<=415&&Math.abs(b-40)<=32?legacy(at(a),q,k):legacy(p,q,k),"x/L "+p*4+"/24");
  u.drag("pickup","音を拾う点",x(q),124,(a,b)=>a>=65&&a<=415&&Math.abs(b-124)<=32?legacy(p,at(a),k):legacy(p,q,k),"x/L "+q*4+"/24");
  for(let j=1;j<=5;j++){
    const v=f(j);R(62+74*(j-1),151,44,50,bg,steel);
    R(63+74*(j-1),200-v*48,42,v*48,j===2||j===3?red:mint);
    W(84+74*(j-1),219,j+" f",j===2?blue:j===3?violet:ink,16);
  }
  const y=[82,40,124][k];
  R(435,22,30,120,bg,steel,5);
  for(const v of [40,82,124])C(450,v,9,v===y?gold:dim,bg);
  P([[414,175],[450,175],[450,y]],gold,2.5);
  R(410,158,58,41,steel,dim,3);W(439,178,["×","P","M"][k],ink,19);
  u.legacy("spectrum","スペクトルの表示を変更",()=>legacy(p,q,(k+1)%3),"tap");
  u.drag("lead","はじく位置、両方、集音位置の端子を切り替える",450,y,(a,b)=>
    a>409&&b>=20&&b<146?legacy(p,q,b<61?1:b<103?0:2):legacy(p,q,k),["P × M","P","M"][k]);
  const fraction=v=>v%1?v*4+"/24":v+"/6";
  const parts=["弦と収音","弦のみ","収音のみ"];
  return [k===0&&p<3&&q-p===1&&f(1)*f(5)>.01&&f(2)+f(3)<1e-6,parts[k]+" · x/L = "+fraction(p)+", "+fraction(q)+" · |H₂|+|H₃| = "+n(f(2)+f(3)),"ピックアップで偶数次を消したら、第 3 倍音を励起しない位置ではじこう。"];
});

lab("noise-barrier","2つの音の高さと防音壁",
 "2 台の車から 680 Hz と 1200 Hz の音が出る。低音の音源カードをもう一方へ動かすと音の高さが入れ替わる。7～13 m の工事区間内で高さ 2 m の板 2 枚を離すか重ねて、両車から向かいの窓への直接音を遮ろう。どちらも経路を半波長以上長くする。",
 "音は壁の上端を回り込める。ここでは薄い理想的な壁を使い、最短の迂回路と直線の長さの差 Δ を比べる。半波長は今回の設計条件で、音が完全に消えるわけではない。同じ長さの回り道でも、低い音では波長に対する割合が小さい。",
 [10,10,1,0,680,0],[["b",220,185],["a",220,145]],([p,q,top,miss,f,wire,...stroke],u)=>{
  const X=v=>40+20*v,h=top?4:2,pieces=[p,q],direct=Math.hypot(20,4);
  const swap=u.final&&stroke[0]===1;
  const channels=u.final?swap?[1200,680]:[680,1200]:[f],board=u.final||wire;
  const paths=channels.map((hz,i)=>{
    // Both receivers are above even a stacked barrier. For separated
    // equal-height panels, the near edge alone can deflect the taut cord.
    const d=i?20-Math.max(p,q):Math.min(p,q),v=i?20-d:d,blocked=h>.5+.2*d;
    const extra=blocked?Math.hypot(d,h-.5)+Math.hypot(20-d,4.5-h)-direct:0;
    const wavelength=340/hz,ratio=extra/wavelength;
    return {v,hz,blocked,extra,wavelength,ratio,ok:blocked&&ratio>=.5};
  });
  R(44,7,392,76,bg,dim);L(48,45,432,45,steel,1);
  for(const [i,a] of paths.entries()){
    const y=u.final?27+36*i:27,c=i?gold:blue;
    W(104,y,(i?"B ":"A ")+a.hz+" Hz",c);
    gauge(166,y-5,132,board?a.ratio:0,c);
    L(232,y-11,232,y+10,ink,2);
    W(366,y,!board?"Δ / λ = ?":!a.blocked?"直達":n(a.ratio,a.ratio<.1?3:2)+" λ "+(a.ok?"✓":"< ½"),a.ok&&board?mint:ink);
  }
  if(!u.final){
    W(166,64,"λ = "+n(paths[0].wavelength,3)+" m",blue);
    W(344,64,"Δ = "+(wire?n(paths[0].extra,3):"?")+" m",gold);
    u.tap("tone","試験音を切り替える",68,64,()=>[p,q,top,miss,f===680?1200:680,wire,...stroke]);
  }
  L(17,205,463,205,dim,3);
  for(let j=2;j<=18;j++)L(X(j),203,X(j),211,dim,1);
  if(u.final){R(180,214,120,20,steel,gold,3);W(240,224,"7 – 13 m",ink,14)}
  else W(240,223,"20 m",ink,14);
  for(const i of [0,1]){
    const x=i?440:40,side=i?448:10;
    R(side,39,22,165,steel,dim,1);R(side-3,36,28,6,dim);
    for(let j=0;j<6;j++)R(side+5,52+j*22,12,12,bg,dim,1);
    if(u.final||i){
      L(x,115,side+11,115,ink,4);C(x,115,10,steel,gold,2);C(x,115,5,gold);
    }
    if(u.final||!i){
      const a=x+(i?-1:1)*16;
      R(a-23,179,46,19,i?gold:blue);R(a-12,166,24,13,steel,dim);
      L(a,167,a,179,dim,2);
      for(const dx of [-13,13])collar(a+dx,199,dim,5);
      C(x,195,5,i?gold:blue,ink);
    }
  }
  for(const [i,a] of paths.entries()){
    const c=i?gold:blue,x=X(a.v),y=205-20*h,source=i?440:40,target=480-source;
    L(source,195,target,115,a.blocked?dim:red,1.6,a.blocked);
    if(board&&a.blocked){
      P([[source,195],[x,y],[target,115]],c,2.5);
      const angle=Math.atan2(115-y,Math.abs(target-x));
      for(let j=1;j<=3;j++)line(11,s=>[x+(i?-1:1)*20*j*a.wavelength*Math.cos(angle+(s-.5)),y+20*j*a.wavelength*Math.sin(angle+(s-.5))],c,1.2);
    }
  }
  if(!u.final){
    R(231,125,18,79,steel,dim,2);L(230,125,250,125,gold,5);
    for(let j=0;j<4;j++)L(233,136+18*j,247,136+18*j,dim,2);
    if(stroke.length&&!wire){
      const pts=[[40,195]];for(let i=0;i<stroke.length;i+=2)pts.push([stroke[i],stroke[i+1]]);
      P(pts,red,2.5);
    }
    u.trace("cord","車から測定用の糸を引く",40,195,points=>{
      let hit=false;
      for(let i=1;i<points.length;i++){
        const [x,y]=points[i-1],[a,b]=points[i];
        if((x-240)*(a-240)>0)continue;
        const at=a===x?Math.max(y,b):y+(b-y)*(240-x)/(a-x);
        if(at>130)hit=true;
      }
      const [x,y]=points.at(-1),arrived=Math.hypot(x-440,y-115)<32;
      return hit||!arrived?[p,q,top,hit?1:2,f,0,...points.slice(1).flat()]:[p,q,top,0,f,1];
    });
    const info=miss===1?"糸が壁を通り抜けた":miss===2?"窓に届いていない":wire?"Δ = "+n(paths[0].extra,3)+" m · "+n(paths[0].ratio)+" λ":"Δ = ?";
    return [false,"A "+f+" Hz · λ = "+n(paths[0].wavelength,3)+" m · "+info,""];
  }
  // Either car may carry the low-pitched horn. The direct and
  // diffracted paths do not move when the cartridges trade places.
  const mount=swap?424:56,sgn=swap?-1:1;
  // A removable frequency cartridge drives the outlet at axle height.
  const mouth=swap?440:40;
  L(mount,178,mouth,195,dim,2);
  R(mount-13,160,26,20,steel,gold,3);
  for(let j=-1;j<=1;j++)L(mount+7*j,165,mount+7*j,175,ink,2);
  C(mouth,195,6,bg,gold,2);
  for(const s of [1,2])line(16,t=>[mouth+sgn*s*10*Math.cos(t-.5),195+s*10*Math.sin(t-.5)],mint,1.8);
  u.drag("horn","二台の音を入れ替える",mount,170,(x,y)=>{
    const move=y>129&&y<214&&Math.abs(x-(480-mount))<=52;
    return [p,q,top,miss,f,wire,...(move!==swap?[1]:[])];
  },swap?"B 680 Hz":"A 680 Hz");
  const boards=(...a)=>swap?[...a,1]:a;
  pieces.forEach((v,i)=>{
    const y=205-(top===i+1?40:0),adjacent=Math.abs(p-q)===1;
    if(!top){
      for(const j of [-1,1])L(X(v)+9*j,125,X(v)+9*j,165,dim,1,true);
      L(X(v)-9,125,X(v)+9,125,dim,1,true);
    }
    R(X(v)-7,y-40,14,40,steel,i?blue:gold);
    for(let j=0;j<3;j++)L(X(v)-6,y-7-13*j,X(v)+6,y-7-13*j,dim,2);
    if(y===205)R(X(v)-9,201,18,6,dim);
    u.drag(i?"b":"a",i?"青い板を動かす":"黄色い板を動かす",X(v),adjacent?i?201:165:y-20,(a,b)=>{
      const t=tick((a-40)/20,2,18);
      if(a<70||a>410)return boards(p,q,top,2,f,wire);
      if(top&&top!==i+1)return boards(t,t,top,0,f,wire);
      if(t===(i?p:q))return Math.abs(b-145)<=22?boards(t,t,i+1,0,f,wire):boards(p,q,top,1,f,wire);
      return Math.abs(b-185)<=33?boards(i?p:t,i?t:q,0,0,f,wire):boards(p,q,top,2,f,wire);
    },"x "+v+" · H "+(y===205?"2":"4")+" m");
  });
  const inside=pieces.every(v=>v>=7&&v<=13);
  const notice=miss===1?"台に板がある · ":miss===2?"板が台や板の上に載っていない · ":!inside?"工事区間外 · ":"";
  return [inside&&paths.every(a=>a.ok),
    notice+"x = "+(top?p:pieces.join("/"))+" m · H = "+h+" m · "+paths.map((a,i)=>(i?"B ":"A ")+(a.blocked?"Δ "+n(a.extra,3)+" m ≈ "+n(a.ratio,a.ratio<.1?3:2)+" λ":"直達")).join(" · "),
    miss===1?"この台には板がある。重ねる場合はもう1枚を破線の枠内まで持ち上げよう。":miss===2?"板の底を路面の目盛りか、もう1枚の上端に合わせよう。":!inside?"2枚とも金色の工事区間に設置しよう。":!top?"片方をもう1枚の上にある破線の枠に重ね、上端を回り込む距離の変化を観察しよう。":"下の板で壁全体を動かせます。二台の音を入れ替えてみてください。壁は同じ場所でも、どちら側の迂回距離が足りませんか？"];
});

lab("resonance-tube-sound-speed","抜けた共鳴ピークを探す",
 "コンパスを上段 340 Hz か下段 425 Hz に動かし、隣り合う山の間隔を測ります。音速と最初の山から開口端補正 e を見積もり、ピストンで 340 Hz の欠けた管長を予測し、音源を入れて確かめます。",
 "コンパスで測るのは隣り合う山の間隔、つまり半波長です。最初と最後の記録を使うなら、間隔がいくつ分あるか数えます。最初の共鳴長に開口端補正を加えると波長の 1/4 になります。",
 [-1,-1,-1,-1,300,0,55,0],[["dividers",132,129],["end",346,110],["piston",212,171],["tone"]],(s,u)=>{
  const lengths=[18,23,98,123],slots=s.slice(0,4),[v,e,length,on,mode=0,gap=32,row=0]=s.slice(4);
  if(!u.final){
    const X=i=>177+114*(i%3),Y=i=>i<3?67:129;
    R(14,12,452,148,bg,dim,5);
    for(let j=0;j<3;j++)W(X(j),27,"#"+(j+1),dim,15);
    for(let i=0;i<6;i++){
      const x=X(i),y=Y(i),c=i<3?mint:gold;
      if(!(i%3))W(71,y,(i?425:340)+" Hz",c,17);
      R(x-47,y-23,94,46,steel,c,4);
      L(x-40,y+12,x+40,y+12,dim,1);
      if(i===4){W(x,y-3,"58 cm",gold,16);bolt(x-37,y,3);bolt(x+37,y,3)}
      else if(!slots.includes(i))W(x,y-3,"?",dim);
    }
    L(23,177,457,177,steel,2);
    slots.forEach((i,j)=>{
      const x=i<0?78+108*j:X(i),y=i<0?206:Y(i),c=i<0?ink:i<3?mint:gold;
      R(x-42,y-19,84,38,bg,c,4);
      W(x+15,y-4,lengths[j]+" cm",c,15);L(x-14,y+11,x+36,y+11,steel,2);
      L(x-14,y+11,x-14+lengths[j]*.4,y+11,c,3);
      u.drag("tag"+j,lengths[j]+" cm",x-26,y,(a,b)=>{
        const col=tick((a-177)/114,0,2),to=col+(b>=98?3:0);
        if(b>=171)return put(s,j,-1);
        if(a<118||to===4||b<36)return s;
        const other=slots.indexOf(to),next=put(s,j,to);
        return other>=0?put(next,other,i):next;
      },lengths[j]+" cm");
    });
    const val=q=>q===4?58:lengths[slots.indexOf(q)];
    const order=[[0,1],[1,2],[0,2],[3,4],[4,5],[3,5]].some(([a,b])=>val(a)>=val(b));
    const pitch=[0,1,2].some(i=>val(i)<=val(3+i));
    const speed=(start,freq)=>{
      const peaks=[start,start+1,start+2].filter(i=>val(i)!=null);
      return peaks.length<2?0:2*freq*(val(peaks.at(-1))-val(peaks[0]))/(100*(peaks.at(-1)-peaks[0]));
    };
    const v1=speed(0,340),v2=speed(3,425);
    const uneven=i=>[i,i+1,i+2].every(q=>val(q)!=null)&&val(i+2)-val(i+1)!==val(i+1)-val(i);
    const msg=order?"同じ行のピークの順序が逆です":pitch?"同じ次数での長短が振動数と合いません":
      uneven(0)||uneven(3)?"同じ振動数でピーク間隔がそろいません":
      v1&&v2&&v1!==v2?"各行から求めた音速が一致しません":"L / cm";
    const row=i=>[0,1,2].map(q=>val(i+q)??"—").join("/");
    return [false,"340 Hz "+row(0)+" · 425 Hz "+row(3)+" · "+msg,""];
  }
  const live=mode>=0;
  if(!live)u.archive?.("同じ振動数でのピーク間隔から音速 v を求め、第 1 ピークから共通の開口端補正 e を見積もります。記録の抜けた 340 Hz の管長を予測し、閉端のピストンを動かして音源で確かめます。","閉管の各ピークでの有効長 L＋e は、順に波長の 1/4、3/4、5/4 です。同じ振動数で隣り合うピークの間隔に開口端補正は含まれません。異なる振動数の結果を比べると、記録の組み合わせを確かめられます。");
  const power=1/(1+240*Math.sin(Math.PI*(length-73)/50)**2),X=l=>28+8*(l-50);
  W(62,22,"340 Hz",mint,16);W(62,49,"425 Hz",gold,16);
  for(let i=0;i<6;i++){
    const x=162+96*(i%3),a=i===4?58:lengths[slots.indexOf(i)];
    W(x,i<3?22:49,(a??"?")+" cm",i<3?mint:gold,15);
  }
  R(397,11,66,48,steel,dim);
  for(let j=0;j<6;j++)R(405+8*j,48-j*5,5,5+j*5,on&&power*6>j?mint:bg,"none",1);
  const velocity=x=>[...slots,300+5*tick((x-56)/10.5,0,18),e,length,0,-1];
  W(378,83,"e = "+n(e/2)+" cm",gold,16);
  if(live){
    if(!mode)u.legacy("velocity","音速の推定値",velocity);
    const pos=q=>52+8*(q-30);
    // Both jaws use a magnified 30–55 cm range. The second row
    // samples a different fork, not a different speed of sound.
    W(140,77,mode?gap+" cm · "+n(v,1)+" m/s":"30 – 55 cm",blue,16);
    for(let i=0;i<2;i++){
      const h=101+28*i,color=i?gold:mint;
      W(25,h,i?"425":"340",color,14);
      L(52,h,252,h,steel,4);ticks(52,h,252,h,25,-10,5);
      if(mode){
        const predicted=v*50/(i?425:340),x=pos(clip(predicted,30,55));
        L(52,h,x,h,color,i===row?4:2);
        if(predicted>=30&&predicted<=55)C(x,h,4,color);
        else A(x+(predicted<30?12:-12),h,x,h,color,2);
      }
    }
    const x=pos(gap),y=101+28*row;
    P([[52,y],[52,y-9],[x,y-9],[x,y]],blue,2);collar(x,y,blue);
    u.drag("dividers","音叉を選び一つ分の山の間隔を測る",x,y,(a,b)=>{
      if(a<40||a>264||b<85||b>143)return s;
      const i=b>=115?1:0,q=30+tick((a-52)/8,0,25);
      return [...slots,(i?425:340)*q/50,e,length,0,1,q,i];
    },mode?gap+" cm":"—");
  }else{
    W(149,83,"v = "+v+" m/s",blue,16);
    rail(56,110,189,(v-300)/90,18);collar(56+(v-300)*2.1,110,blue);
    u.drag("velocity","音速の推定値",56+(v-300)*2.1,110,velocity,v+" m/s");
  }
  rail(292,110,162,e/12,12);collar(292+13.5*e,110,gold);
  // The telescoping section is marked 50–100 cm. The break is fixed;
  // the known first 50 cm are folded out of the drawing.
  L(22,150,434,150,dim,4);L(22,192,434,192,dim,4);
  P([[8,147],[14,159],[8,171],[14,183],[8,195]],ink,2);
  ticks(28,192,428,192,50,11,5);
  for(let j=50;j<=100;j+=10)W(X(j),217,j,dim,14);
  if(on)line(140,q=>[28+(X(length)-28)*q,171-15*Math.sqrt(power)*Math.sin(Math.PI*(1-q)*(length-50)/50)],mint,2.2);
  L(X(length),171,454,171,steel,9);R(X(length)-6,151,12,40,blue,ink,2);collar(X(length),171,blue);
  W(456,217,"cm",dim,15);
  const input=(t,h,o)=>[...slots,v,t,h,o,...s.slice(8)];
  u.drag("end","開口端補正",292+13.5*e,110,x=>input(tick((x-292)/13.5,0,12),length,0),n(e/2)+" cm");
  u.drag("piston","閉端のピストン",X(length),171,x=>input(e,50+tick((x-28)/8,0,50),0),length+" cm");
  u.btn("tone","340 Hz の音源を入れる",()=>input(e,length,1));
  if(live){
    const half=mode?v/6.8:null;
    return [!!on&&v===340&&e===4&&length===73,
      "ΔL "+(mode?gap:"—")+" cm · v "+(mode?n(v,1):"—")+" m/s · e "+n(e/2)+" cm · L "+length+" cm · "+(on?n(power*100,1)+" %":"—"),
      !mode?"目盛は 30 cm から 1 cm 刻みです。どちらかの段に動かし、その段の管長から隣り合う山の間隔を求めます。":
      v!==340?"明るい線は同じ音速で予測した二つの間隔です。どちらも実測値と合いますか？ 最初と最後の山は隣り合っていません。":
      e!==4?"同じ振動数での山の間隔の半分が、最初の山の有効管長です。両方の音叉で計算すると、実測値よりどれだけ長いですか？":
      "340 Hz で予測した山の間隔は "+n(half,1)+" cm です。ピストンで欠けた記録を予測し、音源を入れて相対強度を測ってください。"];
  }
  return [!!on&&v===340&&e===4&&length===73,v+" m/s · e "+n(e/2)+" cm · L "+length+" cm · "+(on?n(power*100,1)+" %":"—"),
    !on?"隣り合うピークの間隔は半波長です。まず 425 Hz の記録から v を計算し、L₁＋e＝v／(4f) から e を求めます。長さの単位をそろえます。":
    v!==340?"この音速で計算した 425 Hz の半波長は、実測したピーク間隔と一致しますか。":
    e!==4?"2 つの振動数についてそれぞれ波長の 1/4 を求め、第 1 ピークでの管長よりどれだけ長いか比べます。":"抜けたピークの前後で、ピークの次数と間隔を比べます。受信計が示すのは相対強度です。"];
});

lab("ripple-tank","浅い水域で次の波面を描こう",
 "斜めの波面が A から B に進む間にちょうど1周期たつ。コンパスの可動脚を好きな向きに開いて、浅い側に広がる A からの素元波の半径を取る。B から左下へ円弧に接する直線を A の縦線の左まで引こう。",
 "同じ波の山がまず A に、次に B に届く。その間に A から出た素元波は浅い水域を1波長進む。B から素元波に引いた接線がその瞬間の屈折波面で、進む向きは接点への半径の方向と一致する。",
 [2,2,0,0],[["compass",121,138],["front",169,145,81,177]],([t,r,kind,gap,speed=8,bearing=Math.PI,...stroke],u)=>{
  const dt=t/20,run=speed*dt;
  R(9,7,462,188,bg,dim);R(17,14,446,82,steel);L(17,96,463,96,dim,2);
  for(const x of [13,467])for(const y of [12,189])bolt(x,y);
  if(!u.final){
    for(const [i,d] of [12*dt,run].entries()){
      const c=i?mint:blue,y=i?136:51,x=46+d*30;
      R(23,y-26,17,52,bg,dim,2);L(39,y,47,y,c,4);
      L(46,y-29,46,y+29,gold,5);
      for(let j=0;j<6;j++)L(27,y-19+8*j,34,y-19+8*j,dim,1);
      for(let j=0;j<3;j++)if(x-6*j>=46)L(x-6*j,y-28,x-6*j,y+28,c,4-j*1.5);
      A(46,y,x,y,c);W(i?352:422,i?111:y,n(d,1)+" cm",c,16);
      ticks(46,y+30,376,y+30,22,8,2,ink);
      if(!i){
        L(226,19,226,82,ink,2,true);
        W(267,25,"λ₁",ink,16);
      }
    }
    // A stroboscopic photograph locks the two wavefronts to one clock.
    // Move either image in the water and compare the two displacements.
    // A cutaway shows the water above the movable false bottom.
    // Long-wave speed squared is proportional to the local depth.
    const Y=v=>112+72*(v/12)**2;
    groove(391,100,68,88);tank(398,106,54,75,69,blue);
    R(398,Y(speed),54,181-Y(speed),dim);
    L(398,Y(speed),452,Y(speed),gold,5);collar(425,Y(speed));
    for(const v of [6,8,10])L(393,Y(v),402,Y(v),ink,2);
    W(124,216,"Δt = "+dt.toFixed(3)+" s",gold,16);
    W(353,216,"h₂/h₁ = "+speed**2/4+"/36",ink,16);
    u.drag("floor","浅い側の底板を上下する",425,Y(speed),(x,y)=>
      [t,r,0,0,y<(Y(6)+Y(8))/2?6:y<(Y(8)+Y(10))/2?8:10],"h₂/h₁ "+speed**2/4+"/36");
    u.legacy("strobe","ストロボ写真を再生",p=>[tick((p-48)/20,0,18),r,0,0]);
    for(const i of [0,1]){
      const step=i?1.5*speed:18,y=i?136:51;
      u.drag("crest"+i,i?"浅い水路の波の山で再生位置を動かす":"深い水路の波の山で再生位置を動かす",46+t*step,y,(p,q)=>
        p>=33&&p<=46+18*step+13&&Math.abs(q-y)<=34?
          [tick((p-46)*2/step,0,36)/2,r,0,0,speed]:[t,r,0,0,speed],"Δt "+dt.toFixed(3)+" s");
    }
    return [false,"Δt = "+dt.toFixed(3)+" s · 深い側 "+n(12*dt,1)+" cm · 浅い側 "+n(run,1)+" cm",""];
  }
  const a=152,b=308,Y=96,R0=13*r,angle=Math.asin(r/12);
  const fronts=(theta,below)=>{
    const m=Math.tan(theta);
    for(let i=-1;i<5;i++){
      const h=a+156*i,p=Math.max(19,below?h-94/m:h),q=Math.min(461,below?h:h+81/m);
      if(p<q)L(p,Y+(h-p)*m,q,Y+(h-q)*m,below?mint:blue,2.5);
    }
  };
  fronts(rad(30),false);
  L(239,46,221,15,dim,6);L(209,63,266,30,gold,6);collar(221,15,dim);
  L(a,19,a,186,dim,1,true);A(107,18,a,Y,blue,3);
  ticks(a-104,Y,b+104,Y,28,-10,4);W(a+17,71,"A",gold);W(b-5,68,"B",gold);
  line(48,s=>[a+R0*Math.cos(Math.PI*s),Y+R0*Math.sin(Math.PI*s)],gold,2.5);
  const tip=[a+R0*Math.cos(bearing),Y+R0*Math.sin(bearing)];
  L(...tip,a,Y,gold,4);collar(...tip,gold,7);
  if(kind===5){
    if(r===run)fronts(angle,true);
    else{const dx=Math.min(156,94/Math.tan(angle));L(b,Y,b-dx,Y+dx*Math.tan(angle),red,2,true);}
    const p=a+R0*Math.sin(angle),q=Y+R0*Math.cos(angle);
    A(a,Y,p,q,gold,3);C(p,q,4,ink);
    if(r===run)A(p,q,p+32*Math.sin(angle),q+32*Math.cos(angle),mint,3);
  }else if(stroke.length){
    const pts=[[b,Y]];
    for(let i=0;i<stroke.length;i+=2)pts.push([stroke[i],stroke[i+1]]);
    P(pts,red,2.5);
  }
  for(const x of [a,b])C(x,Y,4,gold);
  W(71,216,"R = "+r+" cm",gold);W(230,216,"AB = 12 cm",ink);
  W(397,216,kind===5?"θ₂ = "+n(deg(angle),1)+"°":kind>2?"d = "+n(gap,1)+" cm":"θ₁ = 30°",kind>2&&kind<5?red:blue);
  // A straightedge snaps to a nearby tangent. Check the whole stroke,
  // including its reach past A. Sparse and dense samples are equivalent.
  const construct=(radius,trace,phi=bearing)=>{
    if(!trace.length)return [t,radius,0,0,speed,phi];
    const dx=b-trace.at(-2),dy=trace.at(-1)-Y,len=Math.hypot(dx,dy)||1;
    const dist=12*dy/len;
    let error=0;
    for(let i=0;i<trace.length;i+=2)error=Math.max(error,Math.abs((b-trace[i])*dy-(trace[i+1]-Y)*dx)/len);
    const status=dx<156||dy<=0?1:error>19?2:dist<radius-.7?3:dist>radius+.7?4:5;
    return [t,radius,status,dist,speed,phi,...trace];
  };
  u.legacy("radius","素元波の半径を調整",p=>construct(tick((a-p)/13,2,7),stroke));
  u.drag("compass","素元波のコンパスを開く",...tip,(x,y)=>{
    const dy=Math.max(0,y-Y),dx=x-a;
    return construct(tick(Math.hypot(dx,dy)/13,2,7),stroke,Math.atan2(dy,dx));
  },"R = "+r+" cm");
  u.trace("front","B から屈折波面を描く",b,Y,points=>construct(r,points.slice(1).flat()));
  const result=kind===1?" · A の左下まで未到達":kind===2?" · 波面が曲がっている":
    kind===3||kind===4?(kind===3?" · 円弧の内側に入った":" · 円弧に届いていない")+" · d = "+n(gap,1)+" cm":
    kind===5?" · θ₂ = "+n(deg(angle),1)+"°"+(r===run?"":" · 半径が移動距離と違う"):"";
  return [kind===5&&r===run,"Δt = "+dt.toFixed(2)+" s · h₂/h₁ = "+speed**2/4+"/36 · R = "+r+" cm"+result,
    kind===1?"B から左下に向けて、A の下の破線を越えるまで線を引こう。":kind===2?"波面は直線になる。一定の方向に引くと、接する位置の近くで定規が吸い付くよ。":kind===3?"線が素元波の内側に入った。A から線への垂直距離 d を半径と比べるとどうだろう？":kind===4?"線はまだ円弧の外にある。垂直距離 d とコンパスの半径を比べよう。":kind===5?"接線が引けた。半径と、さっき測った浅い側での移動距離を照らし合わせよう。":"コンパスは1目盛り 1 cm。再生で測った距離を半径にしよう。接線の近くでは定規が自動で位置を合わせてくれる。"];
});

lab("sound-interference","スピーカーの間で席を決める",
 "上の A を動かすと、連結棒が中心の反対側に B を対称に置きます。間隔を前回の 3 倍にし、右スピーカーの U 字遅延管を引いて A を最強、B を最弱にします。左右は入れ替えられます。",
 "波長は 2 m。U 字管を引くと往路と復路が両方延び、右の音の遅れが干渉の位置を変えます。マイクを動かすと左右の距離は一方が増え他方が減り、経路差は移動量の 2 倍変わります。",
 [3,8,1],[["rack",195,61],["loop",374,209]],(s,u)=>{
  const live=u.final&&(s[4]??0)>=0;
  const phase=()=>[s[0],s[1],1-s[2],s[2]&&s[0]===6&&s[1]===7?1:0,...(u.final?[-1]:[])];
  const receive=(i,p)=>{
    const state=put(s,i,tick((p-60)/30,1,11));
    return u.final?[...state.slice(0,3),state[3]||0,-1]:state;
  };
  if(!u.final&&s[4]!==-1){
    const [a,where,,,_,peak=a]=s,b=s[5]==null?a:where;
    const x=t=>60+30*t,level=t=>Math.abs(Math.sin(Math.PI*(t-6)/2));
    // Replaying an earlier recording uses the old independent receivers.
    for(const [i,key] of ["A","B"].entries())u.legacy(key,"マイク"+key,z=>[...receive(i,z).slice(0,3),0,-1]);
    u.legacy("phase","右スピーカーの位相を反転",()=>[...phase().slice(0,4),-1],"btn");
    W(140,18,"A "+n(a/2)+" m",blue,16);W(335,18,"B "+n(b/2)+" m",gold,16);
    for(const [i,t] of [a,b].entries()){
      const y=i?169:61,c=i?gold:blue,q=i?130:97;
      gauge(i?279:84,35,112,level(t),c);
      L(60,y,420,y,steel,7);ticks(90,y+4,390,y+4,20,7,4);
      R(x(t)-10,y-7,20,14,steel,c,3);
      L(x(t),y,x(t),q,c,3);C(x(t),q,6,c,bg);
    }
    for(const z of [60,420]){
      R(z-17,79,34,66,steel,dim);
      C(z,113,15,bg,blue);C(z,113,7,steel);
    }
    L(240,57,240,176,dim,1.3,true);
    // Accumulate the envelope from the continuous travel, including all
    // intermediate positions if a fast stroke skips over an antinode.
    L(89,222,392,222,steel,2);
    for(let j=1;j<=11;j++)L(x(j),218,x(j),226,dim);
    if(peak>a)line(100,t=>{
      const z=a+(peak-a)*t;
      return [x(z),222-30*level(z)];
    },mint,2.6);
    C(x(a),222-30*level(a),4,blue);
    C(x(b),222-30*level(b),4,gold);
    W(45,209,"|p|",mint,16);
    u.drag("dock","受音器 A の位置",x(a),61,z=>{
      const i=tick((z-60)/30,1,11);return [i,i,1,0,0,i];
    },n(a/2)+" m");
    u.trace("listen","音場を走査 B",x(b),169,path=>{
      const at=z=>Math.max(a,tick((z-60)/6,5,55)/5);
      return [a,at(path.at(-1)[0]),1,0,0,Math.max(peak,...path.map(p=>at(p[0])))];
    });
    return [false,"A "+n(100*level(a),1)+"% · B "+n(100*level(b),1)+"% · Δx "+n((b-a)/2)+" m · → "+n(peak/2)+" m","二つの受音器をそろえてから下のレールを走査します。"];
  }
  if(!u.final)u.archive?.();
  if(live){
    const [a,b,turn,,mode=0]=s,p=mode?turn:4;
    if(!mode){
      u.legacy("A","マイク A",x=>receive(0,x));u.legacy("B","マイク B",x=>receive(1,x));
      u.legacy("phase","右スピーカーの位相を反転",phase,"btn");
    }
    const x=h=>60+30*h,lip=q=>424-25*q;
    // Increasing each leg by p/8 m adds p/4 m of acoustic path.
    // With a 2 m wavelength, each mark changes the phase by 45°.
    const factor=j=>Math.cos(Math.PI*((j-6)/2-p/8));
    for(const y of [61,158]){
      L(60,y,420,y,steel,7);ticks(90,y+4,390,y+4,20,8,4);
    }
    for(const v of [60,420]){
      R(v-20,79,40,63,steel,dim);C(v,110,16,bg,blue);C(v,110,8,steel,dim);
      dial(v,35,18,v===60?0:p/8);
    }
    L(240,55,240,170,dim,1.5,true);
    for(const g of [-1,1])line(144,r=>[x(12*r),110+27*g*factor(12*r)],steel,1.5);
    line(144,r=>[x(12*r),110+27*factor(12*r)*Math.cos(tau*u.t-Math.PI*p/8)],mint,3);
    for(const [i,t]of [a,b].entries()){
      const X=x(t),h=i?158:61,y=i?129:91,c=i?gold:blue;
      R(X-12,h-7,24,14,steel,c,3);L(X,h,X,y,c,2);C(X,y,6,c,bg);
      const u=i?321:155;
      W(u,18,(i?"B ":"A ")+n(t/2)+" m",c,16);
      gauge(u-56,33,112,Math.abs(factor(t)),c);
    }
    const h=lip(p);
    P([[440,137],[440,192],[h,192],[h,226],[452,226]],dim,7);
    for(let i=0;i<=8;i++)L(lip(i),201,lip(i),i%2?206:212,steel,2);
    L(h,194,h,224,gold,7);collar(h,209,gold);
    W(115,192,"Δx "+n(Math.abs(a-b)/2)+" m",ink,17);
    W(115,219,"+ "+n(p/4)+" m · "+p*45+"°",gold,16);
    u.drag("rack","対称に動く座席の連結棒を押す",x(a),61,(u,v)=>{
      if(u<71||u>409||Math.abs(v-61)>30)return s;
      const j=tick((u-60)/15,2,22)/2;
      return [j,12-j,p,0,1];
    },n(a/2)+" / "+n(b/2)+" m");
    u.drag("loop","右側の U 字管を伸縮する",h,209,(u,v)=>u<201||u>448||v<176?s:[a,b,tick((424-u)/25,0,8),0,1],n(p/8,3)+" m");
    const initial=u.prior[0],target=3*Math.abs(initial[0]-initial[1]);
    const separated=Math.abs(a-b)===target&&a+b===12;
    return [separated&&Math.abs(factor(a))>.9999&&Math.abs(factor(b))<1e-8,
      "Δx "+n(Math.abs(a-b)/2)+" m · A "+n(100*Math.abs(factor(a)),1)+"% · B "+n(100*Math.abs(factor(b)),1)+"% · Δφ "+45*p+"°",
      separated?"U 字管には増えた経路長を表示します。1 目盛引くと両側が延びます。左右の席を入れ替えると、どちらの音が大きくなりますか？":
      "前回の A、B の間隔は最弱点から最も近い最強点までの距離です。まず連結棒をその 3 倍の間隔にし、音圧振幅を比べます。"];
  }
  if(u.final)u.archive?.("マイクを動かさず右スピーカーの位相を反転し、強弱が入れ替わることを確かめる。BをAの右側で2番目に弱い位置へ移そう。","片方に近づくと同時に他方から遠ざかる。1/4 波長動くと経路差は半波長変わる。");
  const x=j=>60+30*j,H=j=>Math.abs(Math.cos(Math.PI*(j-6+s[2])/2));
  for(const y of [61,169]){R(59,y-4,362,8,steel,dim);ticks(90,y+4,390,y+4,10,8,2)}
  [60,420].forEach(v=>{R(v-20,78,40,74,steel,dim);C(v,117,16,bg,blue);C(v,117,8,steel,dim);C(v,91,5,v===420&&s[2]?gold:mint);});
  line(150,r=>[x(12*r),116+27*Math.cos((r*6-3+s[2]/2)*Math.PI)*Math.cos(tau*u.t)],mint,3);
  s.slice(0,2).forEach((j,i)=>{
    const y=i?169:61;
    const tip=i?133:99;
    L(x(j),tip,x(j),y,gold,2);R(x(j)-7,tip-10,14,20,steel,dim,7);
    C(x(j),tip,3,H(j)>.5?mint:dim);W(x(j),y+(i?36:-36),"AB"[i]+" · "+n(j/2)+" m");
    u.drag("AB"[i],"マイク"+"AB"[i],x(j),y,p=>receive(i,p),n(j/2)+" m");
  });
  const d=Math.abs(s[1]-s[0])/2;
  u.btn("phase","右スピーカーの位相を反転",()=>[...phase().slice(0,4),-1]);
  return [!s[2]&&s[0]===6&&s[1]===9&&s[3]===1,"Δφ = "+s[2]*180+"° · A "+n(H(s[0])*100,0)+"% · B "+n(H(s[1])*100,0)+"% · "+d+" m","まず元の位置で位相を反転し、中央から右へ数える。腹を1つ越えると次の節に出会う。"];
});

lab("sound-vacuum","ベルジャーの伝わる経路",
 "下の目盛で、絶縁材のない台を通る音の初期強度に対する割合を見積もり、同じ圧力の二つの記録と比べます。絶縁材を抜き、初圧の 1% 以下で残留音を記録し、全強度を初期の 1% 未満にします。",
 "排気で減るのは気体を伝わる音だけです。台座には独立した八つの伝達経路があり、シートで覆った部分はそれぞれ強さが 1/100 になります。同じ圧力での二つの測定値の差は、元の台座経由の音の強さの 99% です。",
 [0,0,0,0],[["bridge",240,212],["stroke",410,25],["record"],["stroke",410,25],["insulator",127,145]],([k,d,m,g],u)=>{
  // The moving pad interrupts eight independent contacts. The original
  // binary positions still describe the fully insulated and bare supports.
  const p=10**(-k),I=90*p+(d===1?.1:10-9.9*d),edge=223-96*d;
  line(48,r=>[127+93*Math.cos(Math.PI*r),118-97*Math.sin(Math.PI*r)],blue,4);
  R(115,15,24,8,dim);R(121,9,12,8,gold);
  P([[220,106],[240,106],[240,53],[257,53]],dim,5);
  P([[342,53],[367,53],[367,138],[411,138]],dim,5);
  for(let j=0;j<Math.ceil(16*p);j++)C(59+(j%4)*43,54+16*Math.floor(j/4),2,blue);
  L(127,118,127,48,dim,4);
  P([[99,87],[108,79],[116,47],[138,47],[146,79],[155,87]],gold,2,gold,true);
  R(97,86,60,7,gold,steel);C(127+9*Math.cos(tau*u.t),96,7,red);
  R(23,116,208,8,steel,dim);for(const x of [33,220])bolt(x,120);
  R(28,157,241,7,steel,dim,3);R(79,124,96,7,dim);
  for(let j=0;j<8;j++){
    const x=80+12*j;
    R(x,131,10,9,gold,dim,1);
    R(x,150,10,7,x<edge-48?gold:dim,steel,1);
  }
  R(edge-48,139,96,12,mint,steel,2);
  for(let j=0;j<8;j++)L(edge-45+12*j,148,edge-40+12*j,142,bg,1.5);
  // Each return stroke takes the pressure down one decade.
  R(388,47,44,90,bg,dim,5);R(390,113,40,12,steel,blue,3);
  L(410,113,410,72,dim,6);R(382,66,56,10,gold,steel,3);
  A(410,54,410,17,gold,3);L(382,20,438,20,dim,2,true);
  dial(300,53,45,1.25-.125*k);rim(300,53,43,.5*tau,tau,4);
  W(300,77,"p/p₀",ink,16);W(300,112,n(p,4),blue,18);
  if(m)lamp(454,137,mint);
  W(353,150,"I = "+n(I,3)+"%",gold,17);
  const refs=u.prior.map(([level,pad])=>90*10**(-level)+(pad?.1:10));
  if(refs.length)W(81,183,"防振あり "+n(refs[0])+"%",mint,16);
  if(refs.length>1)W(225,183,"防振なし "+n(refs[1])+"%",gold,16);
  // Reconstruct both observations from the estimated fraction of
  // solid transmission. Do not place the answer on the input scale.
  const predicted=(level,pad)=>(100-g/2)*10**-level+(pad===1?g*.005:g/2-.99*g/2*pad);
  if(u.final){
    W(389,183,"Iᵦ ≈ "+n(g/2,1)+"%",ink,16);
    const start=44,stop=g=>start+9.8*g;
    L(start,212,stop(40),212,steel,7);
    ticks(start,217,stop(40),217,40,12,5);
    L(start,212,stop(g),212,mint,5);
    for(const [i,ref]of refs.entries()){
      const x=i?169:25,v=predicted(...u.prior[i]);
      L(x,199,x+112,199,steel,5);
      L(x,199,x+4*ref,199,i?gold:mint,5);
      L(x+4*v,193,x+4*v,205,ink,2.5);
    }
    W(19,215,"0",dim,14);W(458,215,"20",dim,14);
    u.drag("bridge","台を通る音の強度を見積もる",stop(g),212,(x,y)=>
      x>=33&&x<=447&&y>=190?[k,d,m,tick((x-start)/9.8,0,40)]:[k,d,m,g],n(g/2,1)+"%");
  }else{
    W(367,183,"× 0.1",blue,17);
    for(let j=0;j<8;j++)R(71+43*j,201,37,17,j<d*8?mint:gold,steel,3);
    W(446,211,d*8+" / 8",ink,16);
  }
  const pair=refs.length===2?" · 同じ気圧で "+n(refs[0])+"% / "+n(refs[1])+"%":"";
  u.legacy("floor","防振前の台の寄与を推定",x=>[k,d,m,tick((x-287)/4,0,40)]);
  u.legacy("pump","圧力を 1/10 に",k<4?()=>[k+1,d,m,g]:null,"tap");
  u.legacy("pad","防振材を着脱",()=>[k,1-d,m,g],"tap");
  u.drag("insulator","ベルの下の防振シートを出し入れ",edge,145,(x,y)=>
    x>=108&&x<=242&&y>=118&&y<=171?[k,tick((223-x)/12,0,8)/8,m,g]:[k,d,m,g],d*8+" / 8");
  u.drag("stroke","ポンプを上端まで引く",410,71,k<4?(x,y)=>
    Math.abs(x-410)<=36&&y<=38?[k+1,d,m,g]:[k,d,m,g]:null,"p/p₀ "+n(p,4));
  u.btn("vent","初めの気圧に戻す",k?()=>[0,d,m,g]:null);
  u.btn("record","残留音を記録",!d&&p<=.01?()=>[k,d,I,g]:null);
  return [g===20&&m>0&&I<1,"p/p₀ = "+n(p,4)+" · I = "+n(I,3)+"%"+pair+(u.final?" · 低圧時の残留音 "+(m?n(m):"—")+"% · Iᵦ ≈ "+g/2+"% · I* "+n(predicted(k,d),3)+"%":""),
    !m&&d?"暗騒音を記録する前に八つの支点をすべて露出させます。このとき空気を伝わる音はどれだけ残っているかな？":
    "2本の棒は同じ気圧で測った音の強さを、短い目盛りは台の寄与から予測した音の強さを示します。防振により台を通る音の強さは 99% 減ります。排気後に推定値 I* と実測値 I が一致するか確かめましょう。"];
});
// 幾何光學與波動光學

lab("snell","屈折リレー",
 "先ほどの水槽底の受光器から金色の光を逆向きに出します。ガラスに切り替え、境界の小孔と上の光源を動かします。互いの光が相手側に戻り、空気中の入射角が前回より 5° 以上大きく、60° 以下になるようにします。",
 "ガラスから空気に出る逆向きの光の屈折角は入射角より大きくなります。空気側に出られないときは全反射します。光源と小孔がそろうと、光は同じ経路を往復できます。",
 [40,310,0,0],[["medium"],["aperture",240,110],["align",135,30]],([x,d,k,z,mode=0],u)=>{
  const live=u.final&&mode>=0,h=live?z||180:240;
  const swap=()=>[x,d,1-k,0,-1];
  const lamp=v=>[5*tick(v/5,6,46),d,k,z,...(u.final?[-1]:[])];
  if(u.final&&!live)u.archive?.("屈折率1.5のガラスに替える。下の金色の点から境界中央を経て上のレールまで光路を逆になぞる。そこに光源を接続し、金色の点に光を戻そう。","屈折光路には可逆性がある。ガラスから空気へは法線から離れ、同じ光路を逆に進むと最初の入射点に戻る。");
  const N=k?1.5:1.33,a=Math.atan((h-x)/80),r=Math.asin(Math.sin(a)/N),p=h+90*Math.tan(r);
  R(18,110,444,90,steel);W(live?407:86,182,"n = "+N,blue);W(391,52,"n = 1",ink);L(h,15,h,202,dim,1,true);
  L(18,110,462,110,blue,2);L(28,30,240,30,steel);
  for(const x of [18,462]){R(x-4,106,8,99,steel,dim);bolt(x,113);bolt(x,198)}
  R(18,201,444,6,dim);ticks(30,30,230,30,20,-10);
  L(x+15*Math.sin(a),30+15*Math.cos(a),x+29*Math.sin(a),30+29*Math.cos(a),dim,11);
  rim(h,110,46,-Math.PI,0,18,dim,3);rim(h,110,46,0,Math.PI,18,dim,3);
  if(live){
    if(!mode){
      u.legacy("swap","槽の媒質を替える",swap,"tap");
      u.legacy("lamp","光源の位置",lamp);
    }
    const angle=Math.atan((d-h)/90),sinOut=N*Math.sin(angle),tir=sinOut>1;
    const upper=tir?0:h-80*Math.tan(Math.asin(sinOut)),away=upper<30||upper>230;
    const match=Math.abs(d-p)<2&&!tir&&!away&&Math.abs(upper-x)<=6;
    const base=u.prior[0][0],delta=deg(Math.abs(a)-Math.atan((240-base)/80));
    R(170,105,110,10,bg,dim,1);ticks(170,110,280,110,22,6);
    R(d-12,197,24,12,steel,gold,2);C(d,200,4,gold);
    P([[x,30],[h,110],[p,200]],mint,3);
    const end=tir?[2*h-d,200]:upper<18?[18,110-80*(h-18)/(h-upper)]:[upper,30];
    L(d,200,h,110,gold,2,true);L(h,110,...end,gold,2,true);
    A(d,200,(d+h)/2,155,gold,2);
    C(...end,5,bg,tir?red:gold,2);C(p,200,4,mint);
    R(378,131,30,24,bg,blue);L(384,144,402,k?134:152,ink,3);
    collar(h,110,blue);
    W(240,225,"i "+n(Math.abs(deg(a)),1)+"° · Δi "+n(delta,1)+"°",ink,16);
    u.tap("medium","槽の媒質を替える",393,143,()=>[x,d,1-k,h,1]);
    u.drag("aperture","境界の小孔を動かす",h,110,(p,q)=>[x,d,k,Math.abs(q-110)<=28?5*tick(p/5,34,56):h,1],
      tir?"全反射":n(deg(angle),1)+"°");
    u.drag("align","入射光源の位置を合わせる",x,30,v=>[5*tick(v/5,6,46),d,k,h,1],n(Math.abs(deg(a)),1)+"°");
    return [k&&match&&delta>=5&&Math.abs(deg(a))<=60,"n "+N+" · i "+n(Math.abs(deg(a)),1)+"° · "+(tir?"全反射":away?"上のレールの範囲外":"Δx "+n(Math.abs(upper-x),1))+" · x "+n(p,1),
      !k?"まず右の切替部で媒質を変えます。金色の光は水槽の底で測った位置から出ます。":
      tir?"この向きでは全反射します。小孔を底の発光器の真上に近づけると、逆向きの入射角はどうなりますか？":
      away?"光は透過しましたが、上のレールには届いていません。小孔を動かし、光がレールに戻るようにしてください。":
      "金色の破線は逆向き、緑は順方向の光です。両端で相手に光が届いたか確かめ、前回の入射角と比べてください。"];
  }
  if(u.final)C(303,200,7,bg,gold);C(240,110,6,gold);
  P([[x,30],[240,110],[p,200]],mint,3);
  if(!u.final){
    R(d-12,196,24,17,violet);L(240,216,440,216,dim,3);ticks(240,217,440,217,20,10);
    const collect=Math.abs(p-d)<2;
    C(d,200,6,bg,collect?mint:ink,2);C(p,200,3.7,mint);
    u.drag("receiver","受光器",d,216,v=>[x,tick(v,240,440),k,z],"x "+d);
    // Centre the near edge of the 12-unit sensor on the observed spot
    // when the pointer is inside its mouth. Keyboard positions are exact.
    u.detents("receiver",(v,y)=>Math.abs(v-p)<=5&&y>=189?[v<p?Math.floor(p):Math.ceil(p),y]:[v,y]);
  }else{
    u.tap("swap","槽の媒質を替える",86,143,swap);
    if(k){
      u.trace("back","光路を逆になぞる",303,200,pts=>{
        const [h,y]=pts.at(-1);
        const crossed=u.trail(pts,240,110,16)&&Math.abs(y-30)<=24&&h>=30&&h<=230;
        return [x,d,k,crossed?h:-1,-1];
      });
      if(z>0){L(303,200,240,110,gold,2,true);L(240,110,z,30,gold,2,true);C(z,30,8,"none",gold)}
    }
  }
  u.drag("lamp","光源の位置",x,30,lamp,n(deg(a),1)+"°");
  return [k&&z>0&&Math.abs(z-x)<=10&&Math.abs(p-303)<1.5,
    "n = "+N+" · i = "+n(deg(a),1)+"° · r = "+n(deg(r),1)+"° · x = "+n(p,1)+(z===-1?" · ×":""),
    z<0?"境界中央の金色の点を通り、上のレールで指を離そう。":"ガラスを出ると法線からさらに離れる。順方向の光点で予想を確かめよう。"];
});
function optic(x,y,h,div=false){
  L(x,y-h,x,y+h,blue,4);
  for(let j of [-1,1]){
    const a=y+j*h,b=a-12*j*(div?-1:1);
    P([[x-9,b],[x,a],[x+9,b]],blue,3);
  }
}

lab("mirror","鏡の裏に虚像を描く",
 "凹面鏡の虚像を 2 倍にし、スクリーンを外す。左の観察眼をレール下部の金色の範囲へ移し、鏡の後ろの点を動かして、上下のどちらから見ても矢印の先端の反射光と重なるようにしよう。",
 "反射光が進むのは鏡の手前だけ。上下から見た二つの視線の延長は一点で交わる。点が遠すぎたり近すぎたりすると、視点を変えたときに像とずれて見える。",
 [35,220,134,0,0],[["object",170,183],["trace"],["eye",54,178],["pin",320,86]],([p,x,y,k,mark,h=60,mode=0],u)=>{
  const live=u.final&&mode>=0,compare=live&&k===2;
  if(u.final&&!live)u.archive?.("凹面鏡の焦点距離は 10 cm。物体の矢印を 2 倍に拡大できる位置に動かす。スクリーンを外し、鏡の頂点から反射光を鏡の裏へ延長して、もう 1 本の破線と交わる所まで描こう。","近軸モデルで平行光は反射後に焦点を通る。反射光は発散するので、鏡の裏の交点は虚像となる。");
  const keep=(...state)=>mode?[...state,60,mode]:state;
  const m=100/(100-p),q=m*p;
  L(24,134,455,134,dim);C(120,134,4,gold);if(!compare)W(120,157,"F");
  R(28,181,422,9,steel,dim);
  for(const a of [46,434])R(a-14,192,28,8,dim);
  ticks(120,191,220,191,10,10);
  R(210,146,20,40,steel);L(220-p,134,220-p,178,dim,4);
  for(let i=0;i<12;i++){
    const t=(i+.5)/12,x=220-13*(2*t-1)**2,y=38+174*t;
    L(x,y,x+10,y-7,dim,1.4);
  }
  line(28,t=>[220-13*(2*t-1)**2,38+174*t],blue,6);
  A(220-p,134,220-p,110,gold);if(!compare&&k===2&&mark)A(x,134,x,y,mark===1?violet:red);
  if(!compare){
    P([[220-p,110],[220,110],[58,148.88]],mint);
    P([[220-p,110],[220,134],[100,134+2880/p]],mint);
    if(k===2){L(220,110,430,59.6,dim,1,true);if(mark)L(220,134,x,y,mark===1?violet:red,2,true)}
  }
  if(k===1){R(220+q-4,28,8,124,steel,dim);W(352,213,"鏡裏の幕に像なし",gold,16)}
  u.btn("screen","予測した像の位置に幕を置く",k===1?null:()=>keep(p,x,y,1,0));
  u.btn("trace","幕を外して光線を延長",k===2?null:()=>keep(p,x,y,2,0));
  u.drag("object","物体の台",220-p,183,a=>keep(5*tick((220-a)/5,6,13),220,134,0,0),n(p/10)+" cm");
  const pen=points=>{
    const [a,b]=points.at(-1);
    const straight=points.every(([z,r])=>z>=210&&Math.abs(r-134+24*(z-220)/p)<15);
    const hit=Math.hypot(a-220-q,b-134+24*m)<15;
    const v=straight&&hit?[p,220+q,134-24*m,2,1]:[p,a,b,2,-1];
    return u.final?[...v,60,-1]:v;
  };
  if(compare){
    if(!mode)u.legacyTrace("pen","鏡の頂点から逆に延長する",220,134,pen);
    // Paraxial reflection at the mirror's reference plane. Compare
    // the two sight lines there, not at an arbitrary screen depth.
    const px=mark?x:292,py=mark?y:43,low=h>=156;
    const same=()=>mode?[p,x,y,k,mark,h,mode]:[p,x,y,k,mark];
    const sight=(ey,c)=>{
      const ym=ey+(134-24*m-ey)*166/(166+q),aim=ey+(py-ey)*166/(px-54);
      P([[220-p,110],[220,ym],[54,ey]],c,2.3);
      const slope=(ym-ey)/166,dx=slope<0?Math.min(208,(ym-20)/-slope):208;
      L(220,ym,220+dx,ym+dx*slope,c,1.8,true);
      C(220,ym,4,c);
      if(mark){L(220,aim,px,py,violet,1.4,true);C(220,aim,3,bg,violet,2)}
      return (ym-aim)/10;
    };
    L(54,60,54,190,dim,4);L(54,156,54,190,gold,6);C(54,60,6,mint);
    const a=sight(60,mint),b=h===60?a:sight(h,gold);
    C(54,h,13,bg,ink);C(57,h,7,blue,ink);C(58,h,3,ink);
    if(mark)A(px,134,px,py,violet);
    C(px,py,8,bg,violet,2);C(px,py,2.5,ink);
    const aligned=Math.abs(a)<=.32&&Math.abs(b)<=.32;
    u.drag("eye","観察眼を上下に動かす",54,h,(x1,y1)=>x1<=134&&y1>=35&&y1<=215?[p,x,y,k,mark,tick(y1,60,190),1]:same(),n((134-h)/10)+" cm");
    u.drag("pin","虚像の矢印の先を記す",px,py,(a,b)=>a>=238&&a<=435&&b>=22&&b<=140?[p,a,b,k,1,h,1]:same(),mark?n((px-220)/10)+" × "+n((134-py)/10)+" cm":null);
    return [m===2&&low&&!!mark&&aligned,"m = "+n(m)+" · Δ₁ / Δ₂ = "+(mark?n(a)+" / "+(h===60?"—":n(b))+" cm":"—"),
      m!==2?"まず物体を動かして虚像を 2 倍にしてから、作図ペンを取ろう。":
      !low?"緑の線は上から見たときの視線。左の観察眼を金色の範囲へ下げると、同じ矢印の先はどの方向に見える？":
      !mark?"破線は見ている方向を表す。2 本の延長線が交わるはずの位置に紫の点を置こう。":
      a*b<0?"二つのずれの符号が逆だね。紫の点から鏡までの距離を変えて、高さも確かめよう。":"鏡面の二つの紫の輪に注目。緑の点と金色の点にそれぞれ重なれば、上下どちらから見てもずれが消える。"];
  }
  if(k===2)u.trace("pen","鏡の頂点から逆に延長する",220,134,pen);
  if(live)return [false,"p = "+n(p/10)+" cm · m = "+n(m),"物体が焦点 F に近いほど虚像は大きい。倍率を調整したら、作図ペンを取って視点を変えよう。"];
  return [k===2&&m===2&&mark===1,"p = "+n(p/10)+" cm · m = "+n(m)+(k===1?" · 鏡裏に像なし":""),mark===-1?"赤い線は自分の予測。鏡の頂点から左下へ向かう反射光を、逆向きに鏡の裏の破線まで延ばそう。":"物体までの距離で倍率が決まる。倍率を合わせたら、反射光を逆に延長して虚像の位置を求めよう。"];
});

// Uniform illumination over a circular pupil. Integrate the circular
// segment below the knife edge. It gates bundles from every object point,
// without cutting the corresponding letters in half. Geometric optics.
function exposedPupil(k){
  const t=k/6,light=(Math.acos(t)-t*Math.sqrt(1-t*t))/Math.PI;
  const signal="#"+[112,251,212].map(v=>Math.round(v*light**(1/2.2)).toString(16).padStart(2,"0")).join("");
  return {light,signal,edge:110+10*k};
}
kit.studio.exposedPupil=exposedPupil;
function exchangeEnds(p,q,t,k,u){
  const rev=p<q,left=55,right=280,a=rev?right:left,b=rev?left:right;
  const {light,signal,edge}=exposedPupil(k);
  const c=Math.cos(rad(t)),s=Math.sin(rad(t));
  const letter=(x,h,d,color)=>{
    const pt=(a,b)=>[x+d*(a*c-b*s),h+d*(b*c+a*s)];
    P([pt(-5,9),pt(-5,-9),pt(5,-9)],color,3.2);
    P([pt(-5,0),pt(3,0)],color,3.2);
  };
  R(20,180,291,13,steel,dim);ticks(30,193,300,193,27,9);
  for(const x of [a,b,205]){
    L(x,110,x,180,dim,4);
    R(x-15,176,30,15,steel,x===a?mint:dim);
  }
  L(25,110,311,110,dim);
  R(b-5,48,10,124,steel,dim);R(a-5,80,10,60,steel,gold);
  optic(205,110,60);
  // Follow the elbow of the F, including when the card is rotated.
  const start=110-16*c-10*s,end=110+(110-start)*q/p;
  for(let j=-5;j<=5;j+=2){
    const y=110+11*j,pass=y>edge;
    L(a,start,205,y,pass?gold:dim,pass?1.4:1,!pass);
    if(pass)L(205,y,b,end,mint,1.5);else C(205,y,2.5,red);
  }
  if(light)C(b,end,4,signal);
  C(a,start,4,gold);
  R(194,35,22,edge-35,steel,dim,1);
  L(181,edge,228,edge,ink,3);ticks(240,50,240,170,12,7,3);
  C(240,110,3,gold);
  W(a,29,"F",gold,19);
  R(b-12,20,24,16,bg,mint,2);L(b-3,39,b+3,39,mint,2);
  W(166,220,"p = "+p+" cm       q = "+q+" cm",ink,16);
  // These two front views share a fixed orientation and scale. The
  // translucent screen can be read from the same side after the exchange.
  C(397,54,36,steel,dim);rim(397,54,42,0,tau,24,dim,3);
  letter(397,54,1.35,gold);
  R(341,107,111,93,bg,dim);R(346,112,101,83,steel);
  if(light)letter(397,154,-1.35*q/p,signal);
  W(397,218,n(100*light,1)+"%",mint,16);
  u.drag("reverse","文字板とスクリーンを交換",a,183,(x,y)=>Math.abs(x-b)<=32&&Math.abs(y-183)<=35?[q,p,t,k]:[p,q,t,k]);
  u.drag("type","文字板を回す",397+32*c,54+32*s,(x,y)=>[p,q,(360+45*Math.round(deg(Math.atan2(y-54,x-397))/45))%360,k],t+"°");
  u.drag("blade","遮光板を動かす",205,edge,(x,y)=>[p,q,t,tick((y-110)/10,-6,6)],n(100*light,1)+"%");
  const hint=!rev?"文字板の台をスクリーンの台まで動かす。入れ替えると像距離と物体距離の比はどうなる？":
    t!==180?"投影像は文字板を半回転させた向き。F が正立して見えるには文字板をどう置く？":
    "上の板が隠すのはレンズ。縁を円の中心に合わせて、F の 3 本の線を順に確かめよう。";
  return [rev&&t===180&&k===0,"p = "+p+" cm · q = "+q+" cm · "+t+"° · "+n(100*light,1)+"%",hint];
}

lab("lens","レンズを半分隠しても文字全体が見える？",
 "二つの台は固定したまま、文字板を反対の台まで動かし、スクリーンと入れ替える。F を読める向きで 2 倍の大きさに映そう。レンズ面を一様に照らし、遮光板を下げて光を半分だけ通す。どの線が消える？",
 "光は同じ経路を逆にも進む。両端を入れ替えると倍率は逆数になり、実像は依然として半回転している。文字の各点から出た光はレンズの残りの部分を通る。回折や収差を無視すれば、半分隠すと像全体が暗くなる。",
 [24,20,0],[["reverse",280,183],["type",365,54],["blade",205,110]],([p,q,t,k],u)=>{
  if(u.final&&k!=null)return exchangeEnds(p,q,t,k,u);
  if(u.final)u.archive?.();
  const a=205-5*p,b=205+5*q,y=110+16*q/p,z=110+(16*q/10-16);
  // Accept two tenths inclusively. Cross multiplication keeps the
  // 16 cm / 27 cm borderline identical on the screen and in 3D.
  const blur=Math.abs(y-z),sharp=Math.abs(80*(p+q)-8*p*q)<=p;
  R(27,177,424,11,steel,dim);ticks(30,188,430,188,40,10);
  for(const x of [a,b,205]){L(x,111,x,177,dim,4);R(x-15,173,30,15,steel,dim)}
  R(a-4,91,8,39,steel);R(b-9,46,18,9,dim);
  L(29,110,452,110,dim);optic(205,110,80);C(255,110,4,gold);
  A(a,110,a,110-16,gold);R(b-4,49,8,124,steel,dim);
  P([[a,110-16],[205,110-16],[b,z]],mint);L(a,110-16,b,y,violet);L(b,y,b,z,red,5);C(b,y,3,ink);
  const c=Math.cos(rad(t)),s=Math.sin(rad(t));
  const letter=(x,h,d,color)=>{
    const pt=(a,b)=>[x+d*(a*c-b*s),h+d*(b*c+a*s)];
    P([pt(-5,9),pt(-5,-9),pt(5,-9)],color,3);
    P([pt(-5,0),pt(3,0)],color,3);
  };
  C(80,49,32,steel,dim);rim(80,49,39,0,tau,24,dim,3);letter(80,49,1,gold);
  R(379,7,76,70,bg,dim);R(385,13,64,58,steel);
  if(sharp)letter(417,42,-q/p,mint);else C(417,42,Math.min(24,5+blur),dim);
  const card=x=>[tick((205-x)/5,12,34),q,t],screen=x=>[p,tick((x-205)/5,10,45),t];
  if(!u.final){
    if(k==null){
      u.legacy("card","カードを動かす",card);
      u.legacy("screen","スクリーンを動かす",screen);
    }
    u.drag("objectRail","カードを動かす",a,180,x=>[...card(x),-6]);
    u.drag("screenRail","スクリーンを動かす",b,193,x=>[...screen(x),-6]);
  }else{
    u.drag("card","カードを動かす",a,180,card);
    u.drag("screen","スクリーンを動かす",b,193,screen);
  }
  if(u.final)u.drag("turn","文字板を回す",80+32*c,49+32*s,(x,y)=>[p,q,(360+45*Math.round(deg(Math.atan2(y-49,x-80))/45))%360]);
  return [sharp&&q===2*p&&t===180,"p = "+p+" cm · q = "+q+" cm · q/p = "+n(q/p)+" · "+t+"°",
    !sharp?"まずスクリーン上で2本の光が交わるようにして、像距離と物体距離の比を確かめよう。":"物体距離と像距離の交換で大きさが、カードの回転で文字の向きが変わる。"];
});

lab("lens-displacement","光学台の二重露光",
 "物体とスクリーンの間隔は 75 cm。もう一枚の鮮明な像を撮り、レンズ位置の差 d から焦点距離を求める。点光源に替わったら、レンズの左右いずれかの焦点に置き、出射光を平行にしよう。",
 "物体距離と像距離を入れ替えても像は鮮明。二つのレンズ位置の差を d、物体とスクリーンの間隔を D とすると、焦点距離は f＝（D²−d²）/4D。焦点から広がる光はレンズを通ると平行になる。",
 [37,0,0,0],[["slider",345,188],["photo"],["bulb",285,29]],([p,a,b,k,c=0,mode=0],u)=>{
  const x=v=>45+v*5,q=75-p,e=p*q/75-12,ok=Math.abs(e)<.05;
  const live=u.final&&b&&mode>=0;
  if(mode<0)u.archive?.("最初の写真を残す。物体とスクリーンは75 cm離れている。レンズを動かしてもう1枚鮮明に写し、2つの位置の差dから焦点距離を求めよう。","物体距離と像距離を入れ替えても薄レンズの式は成り立つ。位置差 d と物体・スクリーン間隔 D から f＝（D²−d²）/4D。");
  const old=(...v)=>mode<0?[...v,0,-1]:v;
  R(24,181,418,16,steel,dim);
  if(live){
    if(!mode){
      u.legacy("slider","レンズ台",z=>[tick((z-45)/5,8,67),a,b,k,0,-1]);
      u.legacy("photo","ピントを記録",()=>[p,a,b,k,0,-1],"btn");
      u.legacy("calc","焦点距離を推定",z=>[p,a,b,tick((z-133)/10,0,20),0,-1]);
    }
    const gap=Math.abs(p-c),left=c<p,d=Math.abs(a-b),clear=gap>=5;
    // A matched pair of stops samples the upper and lower marginal
    // rays 8 cm after the lens. Hide the beam if the mounts collide.
    const end=x(p)+(left?40:-40),r=clear?21*(1+8*(1/gap-1/12)):0;
    L(45,103,420,103,dim);optic(x(p),103,56);
    R(x(p)-13,172,26,21,steel,blue);L(x(p),160,x(p),176,dim,4);
    rail(45,188,375,p/75,15);rail(45,29,375,c/75,15);
    for(const v of [a,b]){
      L(x(v),164,x(v),200,gold,2,true);W(x(v),219,v+" cm",gold,15);
    }
    L(x(c),29,x(c),clear?103:48,dim,3);
    R(x(c)-12,21,24,16,steel,gold);
    lamp(x(c),clear?103:48,clear?gold:red);
    if(clear){
      L(end,56,end,150,steel,5);
      for(const j of [-1,1]){
        L(x(p),103+21*j,end,103+21*j,dim,1,true);
        C(end,103+21*j,6,bg,dim,1.6);
        P([[x(c),103],[x(p),103+21*j],[end,103+r*j]],mint,2.4);
        C(end,103+r*j,3.7,mint);
      }
      const shift=clip((r-21)*8,-50,50);
      L(182,220,282,220,dim,3);L(232,208,232,231,gold);
      C(232+shift,220,5,mint);
    }
    const same=()=>mode?[p,a,b,k,c,mode]:[p,a,b,k];
    u.drag("bulb","点光源を動かす",x(c),29,(z,h)=>z>=39&&z<=426&&h<112?[p,a,b,k,tick((z-45)/5,0,75),1]:same(),c+" cm · "+gap+" cm");
    u.drag("holder","検証用レンズ台を動かす",x(p),188,(z,h)=>z>=79&&z<=386&&h>=119?[tick((z-45)/5,8,67),a,b,k,c,1]:same(),p+" cm · "+gap+" cm");
    return [d===45&&gap===12,"d = "+d+" cm · "+(clear?gap+" cm · "+(r===21?"平行光":r>21?"光束が広がる":"光束が狭まる"):"光源台がレンズ枠に接触"),
      !clear?"光源とレンズを離そう。光源台を下ろすスペースが必要だよ。":
      !mode?"f＝（D²−d²）/4D を使い、上のレールの光源台とレンズ台の間隔を焦点距離に合わせよう。":
      r>21?"光束が広がる。光源は焦点よりもレンズに近い。下の緑の点は光束の幅のずれを表す。":
      "二つの光点がそれぞれ輪を通るか確かめよう。光束が狭まるなら光源はレンズから遠すぎる。"];
  }
  for(const z of [45,420]){R(z-16,196,32,8,dim);L(z,104,z,180,dim,4)}
  R(416,36,14,171,steel,dim);R(410,20,26,16,dim);C(423,28,5,a?mint:red);
  R(39,85,12,47,steel);R(x(p)-13,172,26,21,steel,blue);L(x(p),160,x(p),176,dim,4);
  L(45,103,420,103,dim);optic(x(p),103,57);
  A(45,103,45,91,gold);P([[45,91],[x(p),91],[420,91+q]],mint);
  L(45,91,420,103+q*12/p,violet);L(420,32,420,205,dim,4);
  if(ok)A(415,103,415,91+q,gold,2.5);else L(420,91+q,420,103+q*12/p,red,3);
  rail(45,188,375,p/75,15);
  [a,b].filter(Boolean).forEach(v=>{L(x(v),25,x(v),167,gold,1,true);W(x(v),219,v+" cm",gold,14);});
  if(!b){
    const dy=clip(6*(q-12-12*q/p),-18,18);
    R(199,2,68,42,bg,dim,5);
    L(201,23,265,23,dim,1,true);
    L(205,23+dy,232,23+dy,mint,4);L(234,23-dy,261,23-dy,violet,4);
  }
  u.drag("slider","レンズ台",x(p),188,z=>old(tick((z-45)/5,8,67),a,b,k),p+" cm");
  // A premature far-side exposure used to leave the first chapter
  // permanently unable to qualify. A fresh near-side frame replaces it.
  const retake=!u.final&&(a>=30||b);
  u.btn("photo",retake?"物体側で撮り直す":"ピントを記録",()=>retake&&ok&&p<30?[p,p,0,0]:old(p,ok&&!a?p:a,ok&&a&&p!==a?p:b,k));
  if(b){
    rail(133,26,200,k/20,20);W(381,26,k+" cm",gold);
    u.drag("calc","焦点距離を推定",133+10*k,26,x=>old(p,a,b,tick((x-133)/10,0,20)));
  }
  if(retake)return [false,"p = "+p+" cm · "+"物体側で再撮影","物体側へ戻り、大きく鮮明な像を撮り直そう。"];
  return [!!b&&Math.abs(a-b)===45&&k===12,"p = "+p+" cm · Δ = "+n(Math.abs(q-q*12/p-12))+" · d = "+(b?Math.abs(a-b):"—")+" cm",
    b?"物体とスクリーン間の距離Dは一定。f＝（D²−d²）/4Dを使う。dは2枚の撮影位置の差。":"上の小窓はスクリーン上の 2 色の光点の高低差を拡大している。線がつながったら撮影。2 枚目は像の大きさが異なる位置を探そう。"];
});

// A dark slide with a pressure roller, not a list of target coordinates.
// Start and finish in the lower guide. The interval developed on contact
// is the union of the track under pressure, including a reversal. Both
// directions and a multi-stroke/keyboard pass give the same negative.
function developStrip(u,exposed,left,pitch,cursor,down,x){
  const right=left+2*pitch,mid=left+pitch;
  const I=p=>Math.cos(Math.PI*(p-1)/3)**2;
  const dark=p=>I(p)<1e-8,level=p=>n(100*I(p),1)+"%";
  const align=dark(left)&&dark(right),single=right-left===3;
  const ok=align&&single&&Math.abs(mid)<1.5;
  const y=down?124:207;
  R(47,185,408,41,steel,dim);
  L(58,207,418,207,bg,5);
  for(let v=-4;v<=14;v++)L(x(v),194,x(v),v%2?198:201,dim,1.25);
  if(down||exposed){
    const l=x(left),r=x(right);
    R(l,88,r-l,27,gold+"25","none",0);
    for(const q of [left,right]){
      const col=!exposed?gold:dark(q)?mint:red;
      L(x(q),83,x(q),126,col,2.5);
      P([[x(q)-5,80],[x(q),88],[x(q)+5,80]],col,1.5,col,true);
    }
    L(l,168,r,168,gold,3);
    for(const X of [l,r])L(X,162,X,174,gold,2);
    if(exposed)C(x(mid),102,5,"none",ink,1.6);
  }
  L(x(cursor),y,x(cursor),102,dim,1.5,true);
  R(x(cursor)-10,y-11,20,22,dim,bg,5);
  C(x(cursor),y,7,down?mint:gold,ink,1);
  A(27,down?167:214,27,down?211:164,mint,2);
  u.trace("roller","現像ローラーを動かす",x(cursor),y,points=>{
    let low=left,high=right,at=cursor,contact=down,open=exposed;
    const read=px=>tick((px-138)/10,-8,28)/2;
    // Sample intersections as well as pointer reports. A sparse stroke
    // must cross the same latch as a high-rate stylus.
    for(let i=1;i<points.length;i++){
      const [a,b]=points[i-1],[c,d]=points[i];
      const meet=limit=>read(b===d?c:a+(c-a)*clip((limit-b)/(d-b),0,1));
      if(!contact&&d<=144){
        contact=1;open=0;low=high=meet(144);
      }
      if(contact){
        const v=d>144?(b<=144?meet(144):at):read(c);
        low=Math.min(low,v);high=Math.max(high,v);at=v;
        if(d>=189){contact=0;open=1;}
      }else{
        at=read(c);
        if(!open)low=high=at;
      }
    }
    return [(high-low)/2,low,1,open,at,contact];
  });
  const hint=!exposed?down?"フィルムに沿って反対側の暗線まで転がし、真下のレールに戻す。何回かに分けてもよい。":
    "下のレールで始点を選び、C まで押し上げて C に沿って転がす。A は縞間隔を示す。B のずれは元の間隔の何分のいくつ？":
    !align?"端にまだ光がある。二つの変更を合わせたときの明線を求める。そこから左右に新しい間隔の半分ずれた所が暗線だ。":
    !single?"両端は暗いけれど、間に縞がいくつ入っている？ 明るい帯を 1 本だけ残そう。":
    "幅は合っている。帯の中心と 0 の距離を比べて、もっと近い帯がないか探そう。";
  const note=exposed?"左端 "+level(left)+" · 中心 "+level(mid)+" · 右端 "+level(right):
    down?"下のレールに戻して現像":"フィルムまで押し上げる";
  return [!!exposed&&ok,(down||exposed?left+" … "+right:cursor)+" mm · "+note,hint];
}

lab("double-slit","明るい帯を 1 本だけ現像",
 "A はスリット間隔を 2 倍にし、B は片方に光路差を生じる板を追加した。両者を合わせた C で 0 に最も近い明線を予想する。下のレールで一方の暗線に合わせ、ローラーを押し上げて C に沿って隣の暗線まで転がし、下に引いて現像する。分けて操作してもよい。",
 "小角近似では縞間隔は λL/d。スリット間隔を倍にすると縞間隔は 6 mm から 3 mm になる。明線はやはり間隔の 3 分の 1 だけ右にずれ、中心は 1 mm。左右 1.5 mm の位置は弱め合う暗線だ。単スリットの回折による包絡線は無視する。",
 [4,0,0,0],[["roller",128,207],["roller",128,124,188,124],["roller",188,207]],([pitch,shift,b,exposed,cursor,down],u)=>{
  const x=v=>138+20*v, ref=6, narrow=ref/2, offset=2;
  const predicted=offset*narrow/ref;
  const pattern=(tag,y,w,p,color,mask=false)=>{
    W(23,y+16,tag,ink,18);
    R(47,y,408,32,bg,steel,5);
    // Sample the small-angle intensity profile on a fixed millimetre scale.
    if(mask&&!exposed){
      for(let i=0;i<21;i++)L(53+19*i,y+27,67+19*i,y+5,steel,1.5);
      W(68,y+16,"?",ink,19);
      return;
    }
    for(let i=0;i<101;i++){
      const v=(i+.5)/5-4.5,I=Math.cos(Math.PI*(v-p)/w)**2;
      const h=2+26*I;
      R(48+4*i,y+16-h/2,4.1,h,I>.76?color:I>.34?dim:steel,"none",0);
    }
  };
  const first=u.phase===0, blind=u.final;
  if(blind){
    pattern("A",9,narrow,0,gold);
    pattern("B",47,ref,offset,blue);
    pattern("C",85,narrow,predicted,mint,true);
  }else if(first){
    W(249,21,"λ = 600 nm     L = 2 m     d = 0.20 mm",ink,15);
    line(160,r=>[x(-4.5+20.2*r),74-30*Math.cos(Math.PI*(-4.5+20.2*r)/ref)**2],gold,2);
    pattern("R",85,ref,0,gold);
  }else{
    pattern("R",10,ref,0,gold);
    W(254,64,"A ⇄ B",blue,17);
    pattern(b?"B":"A",85,b?ref:narrow,b?offset:0,blue);
    u.tap("swap","フィルム A と B を切り替える",32,62,()=>cursor==null?[pitch,shift,1-b,0]:[pitch,shift,1-b,0,4,0]);
  }
  for(let v=-4;v<=14;v++){
    const pos=x(v);
    L(pos,121,pos,v%2===0?135:129,v===0?ink:dim,1.4);
    if(v%2===0)W(pos,147,v,v===0?ink:dim,16);
  }
  W(23,146,"mm",dim,16);
  L(x(0),first?38:6,x(0),119,ink,1.25,true);

  if(blind){
    if(cursor!=null)return developStrip(u,exposed,shift,pitch,cursor,down,x);
    u.archive?.();
  }
  const teeth=[shift,shift+pitch,shift+2*pitch];
  R(x(shift)-7,170,40*pitch+14,9,steel,dim,3);
  for(const v of teeth){
    const fit=(v-predicted)%narrow===0,col=!exposed?mint:fit?mint:red;
    P([[x(v)-5,170],[x(v),158],[x(v)+5,170]],col,2);
    L(x(v),86,x(v),132,col,2.5);
    C(x(v),102,6,"none",ink,1.4);
  }
  if(!first){
    // Differential screw. A quarter millimetre at the mask spans 16 units
    // here, so a small registration error is visible even on a phone.
    const fine=248+64*shift;
    L(x(shift),179,x(shift),190,mint,3);L(x(shift),190,fine,190,mint,2);L(fine,190,fine,205,mint,3);
    R(80,201,336,12,bg,steel,5);ticks(88,200,408,200,20,11,4);
    L(248,194,248,219,ink,2);
    for(let i=-2;i<=2;i++)W(248+64*i,228,i>0?"+"+i:i,dim,16);
    W(446,224,"mm",dim,16);
    const move=(z,y)=>z>=77&&z<=419&&y>=181?[pitch,tick((z-248)/16,-10,10)/4,b,0]:[pitch,shift,b,exposed];
    if(cursor==null)u.legacy("origin","マスク全体を平行移動する",z=>[pitch,tick((z-150)/20,-2,2),b,0]);
    if(blind)u.drag("register","下の微動つまみでマスクを平行移動",fine,204,move);
    else{
      if(cursor==null)u.legacy("register","下の微動つまみでマスクを平行移動",move);
      u.drag("offset","下の微動つまみでマスクを平行移動",fine,204,(z,y)=>[...move(z,y),4,0]);
    }
  }
  if(first||blind){
    // The outer aperture is two pitches from the fixed centre. Fit the
    // opening to the exposed film, or make a prediction on the dark slide.
    const end=x(teeth[2]);
    C(end,102,14,"none",blue,2);L(end-17,102,end-9,102,blue,2);L(end+9,102,end+17,102,blue,2);
    u.legacy("span","目印の間隔を広げる・狭める",z=>[tick((z-150-20*shift)/40,2,6),shift,b,0]);
    u.drag("spacing","右端の照準を動かして間隔を調節",end,102,(z,y)=>{
      const p=tick((z-x(shift))/10,6,26)/4;
      return Math.abs(z-x(shift+2*p))<=9&&Math.abs(y-102)<=30?[p,shift,b,0]:[pitch,shift,b,exposed];
    });
  }else{
    const target=b?2:0,w=b?ref:narrow;
    for(let j=-2;j<=6;j++){
      const px=x(target+w*j);
      if(px>=51&&px<=450)L(px,73,px,85,blue,1.8);
    }
  }
  if(blind){
    u.tap("print","露光してマスクを確認する",34,206,exposed?null:()=>[pitch,shift,b,1]);
    W(34,178,"C",gold,14);
  }
  const ok=pitch===narrow&&shift===predicted;
  const result=exposed?" · "+teeth.filter(v=>(v-predicted)%narrow===0).length+" / 3":"";
  return [blind&&exposed&&ok,"x = "+teeth.join(", ")+" mm · Δx = "+pitch+" mm"+result,
    !exposed?"右端の照準で間隔を変え、下の微動つまみで全体をずらします。A の縞間隔を読み、B の右へのずれが元の縞間隔の何倍かを考えよう。":
    pitch!==narrow?"目印の間に明線が余っていないか、暗い部分に目印がないかを確認し、間隔を変えて再度露光しよう。":
    "間隔は合っている。中央の明線は 0 に最も近い。縞間隔に対するずれの割合を使って平行移動し、もう一度露光しよう。"];
});

lab("diffraction","中央の明帯を端から端まで測る",
 "スクリーンの位置を保ち、スリット幅を変えて中央の明線の全幅を 16 mm にする。灰色は前の記録。中心からなぞって現像し、露光部の両端を最初の暗線に合わせよう。両側を一度になぞることも、片側ずつ直すこともできる。",
 "小角近似で第一暗線までの距離は波長とスクリーン距離の積をスリット幅で割った値。中央明帯の幅はその2倍。",
 [100,13,0,0],[["slit",140,209],["print",144,162,336,162]],([a,x,l,r,D=20,mode=0],u)=>{
  // D is screen distance in decimetres, a is in micrometres.
  const p=50*D/a,I=(v,step=p)=>v===0?1:(Math.sin(Math.PI*v/step)/(Math.PI*v/step))**2;
  groove(10,11,460,167);
  if(l<r)R(240+12*l,22,(r-l)*12,108,steel);
  for(let i=-18;i<=18;i++)L(240+i*12,125,240+i*12,132,dim);
  for(let i=-36;i<=36;i++){
    const h=u.final&&(i/2<l||i/2>r)?0:I(i/2);
    R(237+i*6,18,6,10,h>.75?mint:h>.31?blue:h>.075?dim:h>.007?steel:bg,"none",0);
  }
  if(u.final){
    line(220,t=>[24+432*t,125-95*I(36*t-18,D/2)],dim,1.6);
    if(l<r){
      line(180,t=>[240+12*(l+t*(r-l)),125-95*I(l+t*(r-l))],mint,3);
      for(const q of [l,r]){
        const x=240+12*q,y=125-95*I(q);
        L(x,y,x,159,gold,1.8);C(x,y,4,gold,bg);
      }
    }
  }else line(220,t=>[24+432*t,125-95*I(36*t-18)],mint,3);
  if(!u.final){
    L(240+x*12,125-95*I(x),240+x*12,160,gold);
    u.legacy("sensor","センサー",v=>[a,tick((v-240)/12,1,17),l,r,D]);
    u.drag("photodiode","スクリーンの両側で測る",240+x*12,160,v=>[a,tick((v-240)/12,-17,17),l,r,D],"x = "+x+" mm");
    L(125,209,288,209,dim,4);
    for(const d of [12,20,24])L(12*d,197,12*d,221,ink,2);
    R(12*D-10,199,20,20,steel,gold,3);
    W(74,209,D/10+" m",ink,16);
    u.drag("throw","スクリーンの台を移動",12*D,209,v=>[a,x,0,0,v<192?12:v<264?20:24],"L = "+D/10+" m");
  }else{
    L(24,162,455,162,dim,2);if(l<r)L(240+12*l,162,240+12*r,162,gold,7);
    u.legacyTrace("coat","中央から両端をなぞる",240,162,points=>{
      const marks=points.map(([v])=>tick((v-240)/12,-18,18));
      return [a,x,Math.min(...marks),Math.max(...marks),D,-1];
    });
    u.trace("print","両側を現像・調整する",240,162,points=>{
      const marks=points.filter(([,y])=>Math.abs(y-162)<=29).map(([v])=>tick((v-240)/12,-18,18));
      const low=Math.min(...marks),high=Math.max(...marks);
      if(!low&&!high)return [a,x,l,r,D,...(mode?[mode]:[])];
      return [a,x,low<0?low:l,high>0?high:r,D,1];
    });
    rail(40,209,250,(a-75)/125,5);
    u.drag("slit","スリット幅",40+(a-75)*2,209,v=>[75+25*tick((v-40)/50,0,5),x,0,0,D],a+" μm");
  }
  for(let i of [-1,1])R(445+(i>0?a/25:-a/25-12),192,12,34,dim,steel,1);
  W(364,209,a+" μm");
  return [p===8&&l===-p&&r===p,"L = "+D/10+" m · "+(u.final?"x = "+l+" … "+r+" mm · W = "+(r-l)+" mm"+(l<r?" · I = "+n(I(l),3)+" / "+n(I(r),3):""):
    "x = "+x+" mm · I = "+n(I(x),3)+(Math.abs(x)===p?" · W = "+n(2*p)+" mm":"")),
    p===8&&l===-p&&r===p?"左右とも最初の暗線が印画紙の端にある。スクリーンまでの距離を変えたら、同じ幅を保つにはスリット幅をどう変えればいい？":
    l<0&&r>0&&l!==-r?"左右の最初の暗線は中心から等距離にある。中心から片側だけをなぞると、その側だけ直せる。":
    l===-8&&r===8&&p<8?"露光部の中に暗線が残っている。中心から最初に暗くなるところで止めよう。外側の小さな明線は中央の明線には含まない。":
    l===-8&&r===8?"紙の幅は合っているが端にまだ光がある。前の暗線と比べよう。スリットが狭いほど中央の明線は広くなる。":"スリット幅と中央の明線の幅は反比例する。片側の暗線から中心までは全幅の半分だ。前の測定値でスリット幅を決めよう。"];
});

lab("polarization","偏光を少しずつ回す",
 "中間の 2 枚はそのままに。二つの円周上で投影点を動かし、最後の透過率を 42% 以上にしよう。各フィルムで失われる赤い成分を見ながら、上向きと下向きの両方を試せるよ。",
 "各円の直径は、そのフィルムに入る電場を表す。金色の弦は通過成分、赤い弦はそれに垂直で遮られる成分。各段を通る光の強度の割合は角度の余弦の 2 乗で、全体の透過率はその積になる。",
 [0,90,0],[["project1",186,51],["project2",328,42]],([p,q,k,mode=0],u)=>{
  const legacy=(...v)=>u.final?[...v,-1]:v;
  if(u.final&&mode<0)u.archive?.("2枚の中間フィルムを残す。各軸をドラッグして回し、元の直線偏光の42%以上を最終面まで通そう。","透過ごとに軸の角度差の余弦の2乗が掛かる。角度を均等に3回に分けると一度に大きく回すより光が残る。");
  if(u.final&&mode>=0&&k){
    if(!mode){
      const old=(x,h,y)=>15*tick(deg(Math.atan2(Math.max(0,94-y),h-x))/15,0,6);
      u.legacy("first","偏光板 1 を回す",(h,y)=>legacy(old(180,h,y),q,k));
      u.legacy("last","偏光板 2 を回す",(h,y)=>legacy(p,old(299,h,y),k));
      u.legacy("insert","2 枚目の中間偏光板を外す",()=>legacy(p,q,0),"btn");
    }
    // On the circle whose diameter is the incident E vector, the
    // projection makes a right triangle. The endpoint turns through
    // twice the axis angle. A film axis is periodic modulo 180°.
    const norm=t=>((t+90)%180+180)%180-90;
    let power=1;
    for(const [i,out]of [p,q].entries()){
      const x=i?328:154,y=107,r=65,input=i?p:0,a=2*out-input;
      const point=(v,d=r)=>[x+d*Math.cos(rad(v)),y-d*Math.sin(rad(v))];
      const T=point(input+180),H=point(input),P=point(a);
      C(x,y,r,bg,blue,2);
      for(let j=0;j<12;j++)L(...point(input+j*30,r-4),...point(input+j*30,r+5),dim,2);
      if(power>1e-8){
        L(...T,...H,dim,2,true);
        if(Math.abs(Math.cos(rad(out-input)))>1e-8)A(...T,...P,gold,4);
        if(Math.abs(Math.sin(rad(out-input)))>1e-8)L(...H,...P,red,3);
        C(...T,4,mint);C(...H,4,ink);
      }
      C(...P,7,steel,gold,2);
      W(x,18,"Δ "+Math.abs(norm(out-input))+"°",ink);
      power*=Math.cos(rad(out-input))**2;
      gauge(x-53,188,106,power);
      W(x,218,n(100*power,1)+"%",mint);
      u.drag(i?"project2":"project1",i?"2 枚目の電場を投影":"1 枚目の電場を投影",...P,(z,h)=>{
        const d=Math.hypot(z-x,y-h);
        if(d<28||d>93)return mode?[p,q,1,mode]:[p,q,1];
        const v=norm(15*Math.round((deg(Math.atan2(y-h,z-x))+input)/30));
        return i?[p,v,1,1]:[v,q,1,1];
      },out+"°");
    }
    const total=power*Math.sin(rad(q))**2;
    W(37,18,"0°");W(442,18,"90°");
    C(37,107,24,steel,dim);L(17,107,57,107,gold,4);
    C(442,107,24,steel,dim);L(442,87,442,127,gold,4);
    L(63,107,77,107,mint,4);
    if(power>1e-8)L(405,107,417,107,mint,4*Math.sqrt(power));
    gauge(13,188,48,1);gauge(418,188,48,total);
    W(37,218,"100%",mint);W(442,218,n(100*total,1)+"%",total>=.42?mint:gold);
    return [total>=.42,p+"° / "+q+"° · I/I₀ = "+n(100*total,2)+"%",
      power<1e-8?"光をすべて遮ったフィルムがあると、その先には投影する電場がない。どの角度が直角になったか探そう。":
      Math.abs(q-p)>90?"偏光軸に向きの区別はない。反対側まで回して、二つの軸がつくる鋭角を見よう。":
      Math.abs(norm(q-p))===0?"2 枚が平行だと途中で向きが変わらない。少しずらすと、最初と最後の損失は小さくなるかな？":
      "各円で赤い弦と直径の比を比べ、最後の損失にも注目しよう。手前の透過率を上げすぎると、次の損失は増えないかな？"];
  }
  let I=1,last=0;
  [0,p,q,90].forEach((v,i)=>{
    const x=61+119*i,c=Math.cos(rad(v)),d=Math.sin(rad(v)),active=i!==2||k;
    if(active){I*=Math.cos(rad(v-last))**2;last=v}
    C(x,94,42,active?steel:bg,active?blue:dim);
    if(active){
      for(const offset of [-24,-12,12,24]){
        const h=Math.sqrt(35*35-offset*offset);
        L(x+offset*d-h*c,94+offset*c+h*d,x+offset*d+h*c,94+offset*c-h*d,dim,1.5);
      }
      L(x-34*c,94+34*d,x+34*c,94-34*d,gold,5);
    }
    rim(x,94,48,-Math.PI/2,0,6,dim,3);
    L(x,136,x,158,dim,5);R(x-21,152,42,7,dim);
    if(i<3&&I>.001)L(x+43,94,x+76,94,mint,1+4*Math.sqrt(I));
    W(x,27,active?v+"°":"—");if(i===3)lamp(x,207,I>.0001?mint:dim);
    gauge(x-41,165,82,I);
    if(active&&(i===1||i===2))u.drag(i===1?"first":"last",i===1?"偏光板 1 を回す":"偏光板 2 を回す",
      x+38*c,94-38*d,(h,y)=>{
        const angle=15*tick(deg(Math.atan2(Math.max(0,94-y),h-x))/15,0,6);
        return i===1?legacy(angle,q,k):legacy(p,angle,k);
      },v+"°");
  });
  u.btn("insert",k?"2 枚目の中間偏光板を外す":"2 枚目の中間偏光板を入れる",()=>legacy(p,q,1-k));
  return [k===1&&I>.42,p+"° / "+(k?q+"°":"—")+" · I/I₀ = "+n(100*I,2)+"%","両端から内側へ回し、三つの角度差を均等にしてみよう。"];
});

lab("dispersion","スペクトルの二つの窓",
 "頂角 10° の薄いプリズムに交換。2穴板を平行移動して右穴を回し、赤と青を別々の穴に通す。4.8° と 5.7° の迷光を遮ろう。水平時の穴間隔は 0.7°。",
 "薄いプリズムの近似では偏角は屈折率から1を引いた値と頂角の積。青の屈折率が大きいほど偏角も大きい。",
 [36,47,0],[["centre",334,110],["arc",374,70]],([l,r,arms,mid=41,angle=0],u)=>{
  const x=v=>230+16*(v-46),v=u.final?[48,50,55,57]:[38,40,44,46],ok=v.map(j=>j>=l&&j<=r);
  // The moving spectral lines are vertical. A rotated pair of circular
  // apertures selects two finite intervals by its horizontal projection.
  if(u.final&&arms===0){
    const p=x(mid),dx=56*Math.cos(rad(angle)),dy=56*Math.sin(rad(angle));
    const holes=[-1,1].map(j=>[p+j*dx,110-j*dy]);
    const through=v.map(v=>holes.some(([a])=>Math.abs(a-x(v))<=9));
    W(240,20,"A = 10° · nᵣ = 1.50 · nᵦ = 1.55",ink,16);
    R(32,42,416,136,steel,dim);
    for(const [j,[a,b]]of holes.entries()){
      C(a,b,11,gold,ink);C(a,b,9,bg);
      for(const [i,t]of v.entries()){
        const h=x(t),w=81-(h-a)**2;
        if(w>=0){
          const c=[dim,red,blue,dim][i];
          L(h,b-Math.sqrt(w),h,b+Math.sqrt(w),c,4);
          L(h,165,h,179,c,4);
        }
      }
    }
    // The stops are vertical, where the two slots have the same projection.
    // A wildly overshot turn therefore leaves only one colour visible.
    L(p-dx*.8,110+dy*.8,p+dx*.8,110-dy*.8,gold,2);
    rim(p,110,55,rad(-90),rad(90),12,dim,3);
    for(const [a,b] of holes)L(a,b+11,a,181,dim,1.5,true);
    L(45,110,431,110,dim,1,true);
    collar(p,110,mint,8);
    for(let i=34;i<=58;i++){
      L(x(i),182,x(i),i%5?189:197,dim,1);
      if(i%5===0)W(x(i),212,n(i/10,1)+"°",ink,14);
    }
    const slide=(x,y)=>[l,r,0,38+tick((x-102)/8,0,35)/2,angle];
    u.drag("centre","2穴板の中心を動かす",p,110,slide);
    u.drag("arc","中心の周りで右穴を回す",p+dx,110-dy,(a,b)=>{
      if(Math.hypot(a-p,b-110)<12)return [l,r,0,mid,angle];
      const theta=deg(Math.atan2(110-b,a-p));
      return [l,r,0,mid,5*tick(theta/5,-18,18)];
    });
    const pass=!through[0]&&!through[3]&&through[1]&&through[2];
    u.legacy("left","小偏角側の遮光板",a=>{
      const next=tick((a-230)/16+46,34,r-1);return [next,r,next!==l?1:0];
    });
    u.legacy("right","大偏角側の遮光板",a=>{
      const next=tick((a-230)/16+46,l+1,58);return [l,next,next!==r?2:0];
    });
    return [pass,"θ = "+angle+"° · "+n((mid-dx/16)/10,3)+"° / "+n((mid+dx/16)/10,3)+"° · "+through.filter(Boolean).length+" / 4",
      Math.abs(angle)===90?"穴を上下に並べると、水平方向の間隔はゼロになる。右の穴を弧に沿って戻してみよう。":
      through[0]||through[3]?"灰色の光も通った。穴同士の距離は一定でも、回すと目盛方向の間隔が変わる。":
      "(n − 1)A で2色の位置を予想。中心を2本の線の中間へ動かし、左右の穴が目盛のどこに来るか見よう。上にも下にも回せる。"];
  }
  const lit=!u.final||arms===3;
  R(32,52,416,117,steel,dim);
  R(x(l),54,x(r)-x(l),113,bg);
  for(const y of [57,164]){L(36,y,445,y,dim,3);bolt(36,y);bolt(445,y)}
  for(const [h,y] of [[x(l),77],[x(r),137]])R(h-9,y-18,18,36,steel,gold,2);
  v.forEach((a,i)=>{
    const c=[dim,red,blue,dim][i];
    if(!u.final){L(x(a),27,x(a),52,c,5);W(x(a),15,n(a/10,1)+"°",c,15)}
    if(lit&&ok[i])L(x(a),54,x(a),179,c,5);
  });
  if(u.final){R(32,18,416,31,steel);W(240,33,"A = 10° · nᵣ = 1.50 · nᵦ = 1.55",ink,15)}
  for(let i=34;i<=58;i++){
    L(x(i),182,x(i),i%5?189:197,dim,1);
    if(i%5===0)W(x(i),212,n(i/10,1)+"°",ink,14);
  }
  L(x(l),50,x(l),169,gold,2);L(x(r),50,x(r),169,gold,2);
  const exposure=lit?ok.filter(Boolean).length+" / 4":arms===1?"右の板も動かそう":arms===2?"左の板も動かそう":"両方の板を動かそう";
  if(!lit){R(34,96,412,21,bg);W(240,106,exposure,ink,15)}
  u.drag("left","小偏角側の遮光板",x(l),77,a=>{
    const next=tick((a-230)/16+46,34,r-1);
    return [next,r,u.final&&next!==l?arms|1:arms];
  });
  u.drag("right","大偏角側の遮光板",x(r),137,a=>{
    const next=tick((a-230)/16+46,l+1,58);
    return [l,next,u.final&&next!==r?arms|2:arms];
  });
  return [lit&&!ok[0]&&ok[1]&&ok[2]&&!ok[3],
   n(l/10,1)+"° … "+n(r/10,1)+"° · Δ = "+n((r-l)/10,1)+"° · "+exposure,
   lit&&(ok[0]||ok[3])?"灰色は迷光。左右の遮光板は独立して動く。迷光が通る側から内側に寄せよう。":"薄いプリズムの偏角は、頂角に屈折率と 1 の差を掛けた値に近い。2 色の位置を予測し、下に出た光を確かめよう。"];
});

lab("grating","赤の限界と紫の2次光",
 "右のカセットで回折格子を選び、赤の 2 次光が格子面に沿う光も含めて現れないようにする。フィルム下の十字を動かし、赤の 1 次光と紫の 2 次光を同じ色の窓に入れよう。光点の間隔はどう変わる？",
 "垂直入射では d sin θ＝mλ。d＝2λ で 2 次光は格子面に沿い、d＜2λ なら 2 次光は現れない。格子とフィルムが距離 D だけ離れると光点は中央から D tan θ ずれる。フィルムを遠ざけるほど間隔が開く。",
 [1600,0,0],[["cassette",428,172],["film",149,185]],([d,a,m,D=126,b=214,mode=0],u)=>{
  const live=u.final&&mode>=0;
  if(u.final&&!live)u.archive?.("回折格子を替えて、650 nmの赤は0次と±1次だけにしよう。90°の赤い白抜きの丸も消えるのが条件だ。水平位置から円弧に沿って両色の1次光を通り、400 nmの紫の＋2次光で止めよう。","光が垂直に入るとき、隣り合うすき間からの光の光路差 d sin θ が波長の整数倍になると、すべての波が同じ位相で重なる。2次光に必要な光路差は 2λ。これが格子間隔 d に等しいと光は格子面に沿って進み、d を超えると2次光は現れない。波長の短い紫にはまだ2次光が残る。");
  const pos=(v,r=170)=>[70+r*Math.cos(rad(v)),197-r*Math.sin(rad(v))];
  const angle=w=>deg(Math.asin(w/d)),delta=d*Math.sin(rad(a)),lines=[];
  // The arc shows positive orders only. Equality is the grazing limit,
  // not a spot carrying light to a detector in front of the grating.
  const spot=(x,y,i,c)=>{
    if(i)P([[x,y-6],[x+6,y],[x,y+6],[x-6,y]],bg,1.5,c,true);
    else C(x,y,5.5,c,bg,1.5);
  };
  const old=(...z)=>u.final?[...z,126,214,-1]:z;
  const plate=()=>old(d===1600?1300:d===1300?1000:1600,0,0);
  const scan=path=>{
    const [x,y]=path.at(-1),p=tick(deg(Math.atan2(197-y,x-70)),0,90);
    const mask=[650,400].reduce((sum,w,i)=>sum|(u.trail(path,...pos(angle(w)),16)?1<<i:0),0);
    const lock=lines.find(v=>Math.abs(v-p)<2);
    return old(d,lock??p,mask);
  };
  if(live){
    if(!mode){
      for(const w of [650,400])for(let j=1;j*w<=d;j++)lines.push(angle(j*w));
      u.legacy("plate","格子を交換",plate,"tap");
      u.legacyTrace("scan","測角器の弧を走査",...pos(0),scan);
    }
    // A flat two-window holder translates as one piece. The gap of
    // 38 cm cannot be changed by lifting the film. One unit = 1 cm.
    const x=70+D,slot=v=>70+17*(16-v/100),slope=w=>w/Math.sqrt(d*d-w*w);
    const error=(w,h)=>d>w?D*slope(w)-186+b-h:null;
    const r=error(650,66),v=error(800,104),hit=e=>e!=null&&Math.abs(e)<=5;
    const show=e=>e==null?"90°":(e>0?"+":"")+n(e,1)+" cm";
    R(14,176,33,20,steel,dim);L(47,184,70,184,violet,2);L(47,188,70,188,red,2);
    R(61,149,9,54,steel,dim);
    for(let j=0;j<6;j++)L(61,188-j*d/220,70,188-j*d/220,ink,1.5);
    L(70,186,267,186,dim,1.7,true);
    R(x-5,b-121,10,121,steel,dim);
    L(x,23,x,219,dim,1,true);
    for(const [y,c,on]of [[b-66,red,hit(r)],[b-104,violet,hit(v)]]){
      R(x-10,y-6,20,12,bg,c,2);
      L(x+11,y,x+19,y,c);
      C(x+25,y,5,on?mint:bg,dim);
    }
    for(const [i,w]of [650,400].entries())for(let j=1;j*w<=d;j++){
      const c=i?violet:red,z=j*w;
      if(z===d){L(70,186,70,22,c,2.3,true);C(70,22,6,bg,c,2.3)}
      else{
        const m=slope(z),reach=Math.min(D,164/m),cropped=reach<D;
        L(70,186,70+reach,186-reach*m,c,2.1);
        if(cropped)A(70+153/m,33,70+164/m,22,c,2.1);else spot(x,186-D*m,i,c);
      }
    }
    collar(70,186);C(x,b,9,bg,gold,2);L(x-6,b,x+6,b,gold);L(x,b-6,x,b+6,gold);
    groove(300,13,164,213);W(382,36,d+" nm",ink,17);
    for(let j=8;j<=16;j++){
      const y=slot(j*100);
      R(397,y-7,57,14,j*100===d?gold:steel,dim,2);
      for(let h=-2;h<=2;h++)L(425+h*j*.72,y-5,425+h*j*.72,y+5,bg,1.6);
      if(j%4===0)W(351,y,j*100+"",dim,15);
    }
    spot(325,103,0,red);W(364,103,"650",red,16);
    spot(325,173,1,violet);W(364,173,"400",violet,16);
    const same=()=>mode?[d,a,m,D,b,mode]:[d,a,m];
    u.drag("cassette","格子カセットを交換",428,slot(d),(z,h)=>z>319&&h>=57&&h<=221?[100*tick(16-(h-70)/17,8,16),0,0,D,b,1]:same(),d+" nm");
    u.drag("film","二つの窓のあるフィルムを動かす",x,b,(z,h)=>z>=96&&z<=259&&h>=145&&h<=225?[d,0,0,tick(z-70,30,185),tick(h,150,220),1]:same(),D+" cm");
    return [d<1300&&hit(r)&&hit(v),"D "+D+" cm · R₁ "+show(r)+" / V₂ "+show(v)+" · R₂ "+(d<1300?"∅":n(angle(1300))+"°"),
      d>=1300?"前の赤い白抜きの円を思い出そう。2 次光が画面外に出ても存在する場合がある。格子間隔を赤の波長の 2 倍と比べよう。":
      d===800?"紫の 2 次光がちょうど格子面に沿う。前方のフィルムに届くには格子間隔をもっと広げる必要がある。":
      Math.abs(v-r)>10?"紫の二つ目のひし形と赤い丸に注目。間隔が狭すぎるときはフィルムを右へ動かし、広すぎるときは近づけよう。":
      "フィルムを上下させ、二つの受光窓を同時に合わせよう。正の値は光点が窓の中心より上、負の値は下を示す。"];
  }
  R(27,211,229,10,steel,dim);
  R(59,149,11,61,steel,dim);
  for(let j=0;j<6;j++)L(60,194-j*d/235,69,194-j*d/235,ink,1.5);
  R(9,187,29,20,steel,dim);R(34,191,9,12,dim);
  for(let j=0;j<2;j++)L(43,195+4*j,70,195+4*j,j?violet:red,2.3);
  line(45,t=>pos(90*t),steel,7);
  rim(70,197,180,-Math.PI/2,0,45,dim);
  for(const j of [30,60])W(...pos(j,201),j+"°",dim,15);
  W(33,28,"90°",ink,15);W(259,178,"0°",ink,15);
  L(70,197,242,197,ink,1.6,true);
  L(70,197,...pos(a,145),a===90?steel:gold,4);
  L(...pos(a,137),...pos(a,154),dim,10);
  L(...pos(a,140),...pos(a,150),steel,7);
  groove(274,16,193,207);
  W(370,42,"d = "+d+" nm",ink,18);
  R(291,62,157,43,steel,dim);
  for(let j=-5;j<=5;j++){
    const p=371+j*d/118;
    L(p,67,p,100,dim,2);
  }
  W(310,124,"λ / nm",ink,14);W(381,124,"d sin θ / λ",ink,14);W(442,124,"+1",ink,14);
  [650,400].forEach((w,i)=>{
    const c=i?violet:red,y=153+36*i;
    for(let j=1;j*w<=d;j++){
      const v=angle(j*w),p=pos(v),limit=j*w===d;
      lines.push(v);
      L(70,197,...p,c,2.5,limit);
      if(limit)C(...p,5.5,bg,c,2.5);
      else spot(...p,i,c);
    }
    spot(291,y,i,c);W(320,y,w,c,16);
    W(381,y,(delta/w).toFixed(2),c,16);
    C(442,y,11,m&(1<<i)?steel:bg,m&(1<<i)?c:dim,1.5);
    W(442,y,m&(1<<i)?"✓":"—",m&(1<<i)?c:dim,15);
  });
  collar(70,197);C(...pos(a),9,"none",gold,2.3);
  u.tap("plate","格子を交換",349,93,plate);
  u.trace("scan","測角器の弧を走査",...pos(0),scan);
  return [d<2*650&&m===3&&Math.abs(angle(800)-a)<2,
    "d = "+d+" nm · θ = "+n(a)+"° · d sin θ = "+n(delta,1)+" nm · +1 "+((m&1)+(m>>1))+"/2",
    d>=1300?"赤の波長の2倍と格子間隔を比べよう。破線と白抜きの丸は格子面に沿って進む限界を示す。格子を替えてもこの線は残るだろうか。":
    m!==3?"毎回、水平位置から円弧に沿って上へ動かそう。赤い丸と紫のひし形の、それぞれ最初の印を通ると、両方のランプが点灯するかな。":
    "d sin θ を 400 nm で割り、今の角度が紫の何次光に当たるか確かめよう。"];
});

lab("critical-angle","水位センサーの明暗",
 "2 つの受光窓を載せた台を動かす。水がないときは下の窓で全反射光を、水を入れたら上の窓で入射光の 90% 以上を受ける。光源と窓を固定し、右上の弁で水を出し入れして両方を確かめよう。",
 "空気と水で決まる二つの臨界角の間では、水位が上がると透過光が現れる。水の臨界角に近づくと屈折光は水平に近づき、反射も強まる。受光器を合わせても光量が足りないことがある。",
 [133,25,20,-1,-1,280,42,-1,-1,0],[["incident",156,181],["receiver",317,119],["fill"]],([k,a,phi,dry,wet,X=280,Y=42,lower=-1,upper=-1,old=0],u)=>{
  // Single lossless interface, unpolarized input, narrow ray and a finite aperture.
  const n2=k/100,i=rad(a),s=1.5*Math.sin(i)/n2,full=s>1;
  const beta=full?null:Math.asin(s),b=full?0:Math.cos(beta),c=Math.cos(i);
  const rs=(1.5*c-n2*b)/(1.5*c+n2*b),rp=(n2*c-1.5*b)/(n2*c+1.5*b);
  const T=full?0:100*(1-(rs*rs+rp*rp)/2);
  const half=86*Math.tan(rad(6)),distance=86,acceptance=6;
  const caught=!full&&Math.abs(deg(beta)-phi)<=acceptance+1e-8?T:0;
  // A rigid yoke carries two equal vertical windows 90 units apart.
  // Light may pass through the interface but miss either detector.
  const dual=u.final&&!old,dx=X-240,up=110-dx*b/s,down=110+dx*c/Math.sin(i);
  const hitsTop=!full&&Math.abs(up-Y)<=half,hitsBottom=Math.abs(down-Y-90)<=half;
  const pulse=hitsTop?T:0,verified=+(full&&hitsBottom);
  const rx=k===100?verified:lower,tx=k===133?pulse:upper;
  const reach=(cosine,sine,height)=>Math.min(height/cosine,113/sine);
  // Two simultaneous rays straddle a 5-degree interval. Each is
  // normalized to its own incident power.
  const prev=rad(a-5),z=1.5*Math.sin(prev)/n2,pc=Math.cos(prev),pb=Math.sqrt(Math.max(0,1-z*z));
  const prevT=z>1?0:100*(1-.5*(((1.5*pc-n2*pb)/(1.5*pc+n2*pb))**2+((n2*pc-1.5*pb)/(n2*pc+1.5*pb))**2));
  const glass=(angle,r=110,side=-1)=>[240+side*r*Math.sin(rad(angle)),110+r*Math.cos(rad(angle))];
  const top=(theta,r=86)=>[240+r*Math.sin(theta),110-r*Math.cos(theta)];
  R(26,110,428,119,steel);L(26,110,454,110,blue,2);
  if(k===133){
    for(let i=0;i<3;i++)wave(177,363,24+i*4,1.5,6,0,steel,1.2);
    for(let j=0;j<3;j++){C(190+j*10,59-14*j,2+j,"none",blue,1.2)}
  }
  L(240,18,240,224,dim,1,true);
  for(const x of [26,454]){R(x-4,21,8,207,steel,dim);bolt(x,110);bolt(x,216)}
  rim(240,110,118,rad(105),rad(165),12,dim,3);
  line(36,t=>glass(15+60*t),dim,1.4);
  L(...glass(a,84),...glass(a,106),gold,9);
  A(...glass(a),240,110,gold,3);
  const r1=dual?(hitsBottom?dx/Math.sin(i):reach(c,Math.sin(i),111)):110;
  A(240,110,...glass(a,r1,1),mint,1.3+3*(1-T/100));
  if(!full)A(240,110,...top(beta,dual?(hitsTop?dx/s:reach(b,s,91)):86),blue,1.2+3*T/100);
  groove(39,14,119,83);W(98,35,"n = "+n(n2),ink,15);
  W(98,57,"T "+n(T,1)+"%",blue,15);gauge(54,76,89,T/100,blue);
  W(395,207,"n = 1.50",ink,14);
  if(u.final){
    const saved=(x,y)=>{
      const p=5*tick(deg(Math.atan2(x-240,110-y))/5,3,17);
      return [k,a,p,dry,p===phi?wet:-1,X,Y,-1,-1,1];
    };
    if(dual){
      const handle=[X+15,Y+45];
      for(const [v,h] of [[Y,hitsTop],[Y+90,hitsBottom]]){
        L(X,v,X+15,v,dim,4);
        R(X-4,v-half-3,8,2*half+6,steel,dim);
        L(X,v-half,X,v+half,h?mint:gold,5);
        if(h)C(X,v===Y?up:down,3.3,ink);
      }
      L(X+15,Y,X+15,Y+90,dim,5);collar(...handle,gold,9);
      L(262,212,341,212,dim);ticks(262,212,341,212,8,8,4);
      L(X,208,X,217,gold,3);
      u.legacy("outside","受光器を回す",saved);
      u.drag("receiver","受光窓を 2 つ一緒に動かす",...handle,(x,y)=>{
        if(x<262||x>371||y<62||y>152)return [k,a,phi,dry,wet,X,Y,lower,upper,0];
        const j=tick(x-15,262,341),v=tick(y-45,32,92);
        return j===X&&v===Y?[k,a,phi,dry,wet,X,Y,lower,upper,0]:[k,a,phi,dry,wet,j,v,-1,-1,0];
      },k===100?"↘ "+n(hitsBottom?100-T:0,1)+"%":"↗ "+n(pulse,1)+"%");
    }else{
      u.archive?.("ガラスの上に水を入れたり抜いたりできる。光源と受光器を動かし、同じ入射角で両方を測る。空気中では全反射させ、水を入れると入射光の 90% 以上を受けよう。",null,null);
      line(35,t=>top(rad(15+70*t)),dim,1.8);
      const theta=rad(phi),[x,y]=top(theta,distance);
      const edge=sign=>[x+sign*half*Math.cos(theta),y+sign*half*Math.sin(theta)];
      for(const dir of [-1,1])L(240,110,...edge(dir),dim,1.1,true);
      L(...edge(-1),...edge(1),caught>=90?mint:gold,6);
      C(x,y,3,ink);
      W(404,132,"±"+n(acceptance,1)+"°",ink,15);
      u.drag("outside","受光器を回す",x,y,saved,"α = "+phi+"°");
    }
    R(391,34,33,60,steel,dim,5);R(396,k===133?42:84,23,k===133?48:6,blue);
    W(406,17,k===133?"水":"空気",ink,14);
    // Keep the former single outside arm's readings until a V15
    // transcript reveals which holder it used.
    u.tap("fill",k===133?"水を抜く":"水を入れる",407,61,()=>k===133?
      [100,a,phi,dry,caught,X,Y,lower,pulse,old]:[133,a,phi,+full,wet,X,Y,verified,upper,old]);
  }else if(u.phase===1){
    L(...glass(a-5,86),...glass(a-5,106),violet,5);
    L(...glass(a-5,86),240,110,violet,2,true);
    L(240,110,...glass(a-5,110,1),violet,2,true);
    if(z<=1)L(240,110,...top(Math.asin(z)),violet,2,true);
    groove(348,18,93,80);
    W(395,40,(a-5)+"°",violet,16);W(395,71,n(prevT,1)+"%",violet,15);
    W(394,139,"Δθ "+(180-2*a)+"°",ink,16);
  }else W(394,64,"Δθ = "+(180-2*a)+"°",ink,16);
  u.drag("incident","入射光源",...glass(a),(p,q)=>{
    const v=5*tick(deg(Math.atan2(240-p,q-110))/5,3,15);
    return v===a?[k,a,phi,dry,wet,X,Y,lower,upper,old]:[k,v,phi,-1,-1,X,Y,-1,-1,old];
  },"i = "+a+"°");
  const air=k===100?+full:dry,signal=k===133?caught:wet;
  if(dual){
    R(38,133,80,76,bg,dim);
    W(78,154,"↗ "+(tx<0?"—":n(tx,1)+"%"),tx>=90?mint:ink,14);
    W(78,187,"↘ "+(rx<0?"—":rx?"✓":"×"),rx===1?mint:ink,16);
    const read="i = "+a+"° · T = "+n(T,1)+"% · "+(air<0||rx<0?"乾燥時を確認":!air?"乾燥時に光漏れ":rx?"乾燥時は全反射 ✓":"下の窓を外れた")+" · "+(tx<0?"水中を確認":"水中の受光"+" "+n(tx,1)+"%");
    const hint=k===100?(!full?"光が届かないだけでは全反射とは限らない。まず空気への透過率がゼロになるようにしよう。":!hitsBottom?"水がないと全反射するが、下の窓を外れている。台を動かし、右下に向かう反射光を下の窓で受けよう。":"下の窓に全反射光が届いた。水を入れたとき、上の窓も屈折光を受けられるかな。"):
      T<90?"入射角が大きすぎる。透過率 T を見て水中の光量を確保しよう。":
      !hitsTop?"水中に光が透過しているのに、上の窓を外れている。上の窓を屈折光に合わせ、光に沿って台を動かしながら、下の窓と反射光の位置を比べよう。":
      !hitsBottom?"上の窓には光が届いている。屈折光に沿って上の窓を滑らせ、下の窓にも反射光が届く位置を探そう。":"窓の位置を固定して水を抜く。台や光源を動かしたら、水があるときとないときをもう一度比べよう。";
    return [rx===1&&tx>=90,read,hint];
  }
  if(u.final){
    R(38,141,69,61,bg,dim);
    W(73,159,"TIR "+(air<0?"—":air?"✓":"×"),air===1?mint:ink,14);
    W(73,183,signal<0?"—":n(signal,1)+"%",signal>=90?mint:ink,14);
  }
  const read="i = "+a+"° · "+(u.final?"θc = "+n(deg(Math.asin(n2/1.5)),1)+"° · ":u.phase===1?"T("+(a-5)+"°) = "+n(prevT,1)+"% · ":"");
  return [air===1&&signal>=90,read+(u.final?
    "α = "+phi+"° · "+(air<0?"乾燥時を確認":air?"乾燥時は全反射 ✓":"乾燥時に光漏れ")+" · "+(signal>=0?"水中の受光"+" "+n(signal,1)+"%":"水中を確認"):
    "Δθ = "+(180-2*a)+"° · T = "+n(T,1)+"%"),
    k===100?(full?"乾燥時は全反射する。水を入れて屈折光に合わせよう。開口の幅は一定なので、入射点に近づけると広い角度から受けられる。":"受光器が暗くても光を外しているだけかもしれない。空気中で屈折光が出ない角度を探そう。"):
    T<90?"入射角が大きすぎる。透過率 T を見て水中の光量を確保しよう。":
    !caught?"青は屈折光。受光器を光に合わせるか、入射点に近づけてみよう。距離を変えると光を拾える範囲は変わるが、界面の透過率は上がらない。":
    "入射角を保って水を抜こう。光源を動かしたら両方とも測り直す。"];
});

lab("refraction-slab","二枚の板でずれを補う",
 "2枚目は屈折率 1.33 のまま。左下の微調整輪で傾きを 0.5° 刻みで変える。厚さも変えてよい。横ずれを 0.01 mm 未満にして元の軸へ戻そう。",
 "平行板は光束を平行にずらす。傾きが反対なら、厚さと屈折角を使ってもう1枚のずれを補える。",
 [1,6,0],[["thick",373,211],["tilt",79,152]],([s,h,k,angle],u)=>{
  const degree=angle??30,N=k?1.5:1.33;
  let y=112,x=25;
  R(12,98,27,29,steel,dim);R(39,104,9,17,dim);
  R(449,69,10,92,steel,dim);ticks(461,72,461,152,8,-8,4);L(25,112,452,112,dim,1,true);
  [12,h].forEach((t,i)=>{
    const j=i?s:1,l=i?272:98,a=rad(i?degree:30),w=t*5/Math.cos(a);
    const b=Math.asin(Math.sin(a)/(i?N:1.5)),d=t*5*Math.sin(a-b)*j/Math.cos(b);
    const height=u.final?51:66,shear=height*Math.tan(a);
    P([[l+shear*j,y-height],[l-shear*j,y+height],[l-shear*j+w,y+height],[l+shear*j+w,y-height]],blue,2,steel,true);
    for(const h of [-1,1]){
      R(l-h*shear*j-3,y+height*h-4,w+6,8,dim,steel,2);
      bolt(l-h*shear*j+w/2,y+h*height);
    }
    P([[x,y],[l,y],[l+w-j*d*Math.tan(a),y+d]],mint,3);
    x=l+w-j*d*Math.tan(a);y+=d;W(l+34,24,t+" mm · "+(i?degree:30)*j+"°");
  });
  L(x,y,452,y,mint,3);C(449,y,4,mint);C(457,112,3,gold);
  const v=(y-112)/5;
  rail(229,211,192,(h-6)/12,12);W(155,211,"n₂ = "+N);
  if(!u.final)u.tap("flip","2枚目の反転",52,211,()=>[-s,h,k]);
  else{
    u.legacy("flip","2枚目の反転",()=>[-s,h,k],"tap");
    const phi=rad(150+9.6*(degree-15)),p=56+41*Math.cos(phi),q=186+41*Math.sin(phi);
    C(56,186,43,bg,dim);rim(56,186,41,rad(150),rad(390),50,dim,10);
    A(56,186,p,q,gold,2);collar(p,q,gold);W(56,186,degree+"°",ink,15);
    const ref=thick=>{
      const d=n=>Math.asin(.5/n);
      return 12*Math.sin(rad(30)-d(1.5))/Math.cos(d(1.5))-thick*Math.sin(rad(30)-d(1.33))/Math.cos(d(1.33));
    };
    W(178,188,u.prior[0][1]+" mm · "+n(ref(u.prior[0][1]),3),dim,15);
    W(342,188,u.prior[1][1]+" mm · "+n(ref(u.prior[1][1]),3),dim,15);
    u.drag("tilt","板の角度を微調整",p,q,(x,y)=>{
      const beta=deg(Math.atan2(y-186,x-56));
      return [s,h,k,15+tick(((beta<90?beta+360:beta)-150)/4.8,0,50)/2];
    },degree+"°");
  }
  u.legacy("material","2 枚目の材質を替える",()=>[s,h,1-k],"btn");
  u.drag("thick","2 枚目の厚さ",229+(h-6)*16,211,x=>{
    const next=[s,6+tick((x-229)/16,0,12),k];
    return angle==null?next:[...next,angle];
  },h+" mm");
  return [Math.abs(v)<.01,(u.final&&k?"旧版の記録 · ":"")+"n₂ = "+N+" · "+h+" mm · Δ = "+n(v,3)+" mm",
    "灰色は前2回の −30° での厚さと横ずれ。Δ が負なら2枚目の補償が大きすぎる。同じ厚さでずれを減らすには傾きをどうする？"];
});

lab("optical-instruments","望遠鏡で星に焦点を合わせる",
 "3倍から4倍に変えて再度ピントを合わせる。星図には元の二重星が残り、主星は原点のまま。金色の受光枠で拡大後の暗い伴星の中心を捕らえよう。",
 "平行光が出るとき、倍率は2枚のレンズの焦点距離の比で決まる。主星を固定すると、伴星の水平・鉛直成分はともに倍率に応じて変わり、方位は変わらない。",
 [6,17,0],[["ocular"],["ocular"],["tube",300,195],["finder",392,32]],([f,d,j,p,q],u)=>{
  const x=60+16*d,r=(d-12)/f-1;
  P([[60,101],[225,116],[225,160],[60,175]],dim,2,steel,true);
  R(210,116,x-210,44,bg,dim,1);
  for(const v of [224,x-8])R(v-3,112,6,52,dim);
  R(23,190,394,10,steel,dim);ticks(268,201,380,201,7,11,1);
  L(60,160,60,190,dim,6);L(x,161,x,190,dim,6);R(x-17,179,34,9,steel,dim);
  L(16,138,459,138,dim);optic(60,138,41);optic(x,138,26);
  for(const sign of [-1,1]){
    const y=138+sign*2*(12-d),end=y+sign*.125*r*(444-x);
    P([[18,138+sign*24],[60,138+sign*24],[x,y],[444,end]],mint,2);
  }
  C(252,138,5,gold);C(x-16*f,138,5,violet);
  W(109,24,"f = "+f+" cm  ·  L = "+d+" cm");
  // Both components of the image of a faint binary scale with angular
  // magnification. The old field remains fixed after changing the eyepiece.
  const old=u.prior[0]?.[0]??f,star=h=>[328+192/h,80-144/h];
  const [a,b]=star(f),[z,t]=star(old),px=p??(j?328+8*j:432),py=q??(j?80-6*j:71);
  const inside=Math.abs(px-a)<=8&&Math.abs(py-b)<=8;
  R(311,7,156,90,bg,dim,4);
  for(let i=0;i<=6;i++)L(328+20*i,10,328+20*i,94,steel,1);
  for(let i=0;i<=3;i++)L(314,80-i*20,465,80-i*20,steel,1);
  C(328,80,4,ink);
  if(u.final||r===0){
    L(328,80,z,t,dim,1.4,true);C(z,t,4,blue);
  }
  if(u.final){
    W(146,55,"×"+n(12/old)+"  →  ×"+n(12/f),mint,17);
    W(151,80,"Δα = "+(p==null&&!j?"—":n(Math.hypot(px-328,py-80)/40,2))+"°",gold);
    R(px-8,py-8,16,16,"none",inside&&!r?mint:gold,2);
    if((p!=null||j)&&!r&&inside)C(a,b,3,ink);
    else if(p!=null&&!r){
      const length=Math.hypot(a-px,b-py);
      A(px,py,px+(a-px)*13/length,py+(b-py)*13/length,gold,1.7);
    }
    u.legacy("reticle","二重星の目盛り",x=>[f,d,tick((x-334)/10,0,12)]);
    u.drag("finder","受光枠を動かして伴星を探す",px,py,(x,y)=>[f,d,j,tick(x,323,455),tick(y,19,85)]);
  }else{
    W(136,54,r?"ΔF = "+(d-12-f)+" cm":"Δα = "+n(6/f)+"°",mint,17);
    if(r)C(a,b,9,dim);
  }
  const keep=(f,d)=>p==null?[f,d,j]:[f,d,j,p,q];
  u.drag("tube","鏡筒の長さ",x,195,p=>keep(f,tick((p-60)/16,13,20)));
  u.tap("ocular","接眼レンズを交換",440,191,()=>keep(f===6?3:f===3?4:6,d));
  return [r===0&&12/f===4&&(p==null?j===8:inside),
    "fₑ = "+f+" cm · L = "+d+" cm · ΔF = "+(d-12-f)+" cm"+
    (u.final?" · Δα₁ = "+n(6/old)+"°"+((p!=null||j)&&!r&&inside?" · Δα₂ = "+n(6/f)+"°":""):""),
    r?"鏡筒を調整して焦点を重ねよう。出射光が平行になると伴星を記録できる。":
    f!==3?"焦点距離の比が4倍になっていない。接眼レンズを確かめよう。":"1目盛は 0.5°。主星から青い点の先へ。水平・鉛直距離をどちらも新旧の倍率の比で伸ばそう。"];
});

lab("malus-law","反射光を半分に",
 "連結は外さない。中央の半波長板 λ/2 を片方の上半円に置き、縁に沿って回そう。金色の偏光を板の軸に対して反転したのが紫の線だ。青い軸の下端を動かして検光子を回し、両方とも透過率を50%にしよう。",
 "マリュスの法則に使うのは、検光子に入る直前の偏光方向と検光子の軸との角度だ。理想的な半波長板は光を吸収せず、入射方向と出射方向は板の軸に対して対称になる。",
 [0,0,1],[["plate",405,53],["joinA",93,166],["confirm"]],(s,u)=>{
  // A half-wave plate with fast axis ψ reflects a linear polarization
  // direction θ to 2ψ−θ (mod 180°), leaving the input intensity intact.
  const slot=s[3]??-1,axis=s[4]??0,live=u.final&&slot!==-2,sure=s.length===5?1:s[5]??0;
  if(u.final&&slot===-2)u.archive?.("A の偏光方向は 15°、B は 75°。連結棒を使うか、検光子を別々に回して両方の透過率を 50% にしよう。角度は水平から測る。","マリュスの法則では偏光方向と検光軸の角度差が効く。二枚の検光子の絶対角が違っても透過率をそろえられる。",null);
  const input=i=>live&&slot===i?2*axis-(15+60*i):15+60*i;
  const T=s.slice(0,2).map((q,i)=>Math.cos(rad(q-input(i)))**2);
  s.slice(0,2).forEach((q,i)=>{
    const x=i?347:125,a=rad(q),b=rad(15+60*i);
    C(x,111,66,steel,dim);rim(x,111,76,-Math.PI/2,0,18,dim,3);
    if(live){rim(x,111,76,-Math.PI,-Math.PI/2,18,violet,3);line(48,t=>[x-81*Math.cos(t*Math.PI),111-81*Math.sin(t*Math.PI)],violet,1.2);}
    for(const d of [-1,1]){bolt(x+d*42,153,4);bolt(x+d*42,69,4)}
    L(x-55*Math.cos(b),111+55*Math.sin(b),x+55*Math.cos(b),111-55*Math.sin(b),gold,3);
    if(live&&slot===i){
      const phi=rad(axis),d=rad(input(i));
      C(x,111,81,"none",violet,2.4);
      L(x-79*Math.cos(phi),111+79*Math.sin(phi),x+79*Math.cos(phi),111-79*Math.sin(phi),ink,1.7,true);
      L(x-54*Math.cos(d),111+54*Math.sin(d),x+54*Math.cos(d),111-54*Math.sin(d),violet,4);
      collar(x+81*Math.cos(phi),111-81*Math.sin(phi),violet,8);
    }
    const dx=63*Math.cos(a),dy=63*Math.sin(a);
    L(x-dx,111+dy,x+dx,111-dy,blue,4);
    collar(x,111,gold,6);ticks(x-70,194,x+70,194,10,-7);gauge(x-70,195,140,T[i]);W(x,222,"AB"[i]+" · "+q+"°");
    const old=(p,r)=>{
      const v=5*tick(deg(Math.atan2(111-r,p-x))/5,0,18);
      return u.final?(s[2]?[v,v,1,-2]:[...put(s.slice(0,3),i,v),-2]):s[2]?[v,v,1]:put(s,i,v);
    };
    if(live){
      const left=x-51*Math.cos(a),bottom=111+51*Math.sin(a);
      collar(left,bottom,blue,6);
      u.legacy("AB"[i],"検光子"+"AB"[i],old);
      // Saved wins used "pairA"/"pairB" and "retarder" and ended without a confirmation.
      // They replay as before (five entries); live turns add a trailing 0 until confirmed.
      const join=tail=>(p,r)=>{
        const d=Math.hypot(p-x,r-111);
        if(d<21||d>101||p>x+21||r<91)return s;
        const v=5*tick(deg(Math.atan2(r-111,x-p))/5,0,18);
        return [v,v,1,slot,axis,...tail];
      };
      u.legacy("pair"+"AB"[i],i?"B で連動する青い軸を回す":"A で連動する青い軸を回す",join([]));
      u.drag("join"+"AB"[i],i?"B で連動する青い軸を回す":"A で連動する青い軸を回す",left,bottom,join([0]),"AB"[i]+" "+q+"°");
    }else u.drag("AB"[i],"検光子"+"AB"[i],x+dx,111-dy,old,"AB"[i]+" "+q+"°");
  });
  for(const x of [195,277])R(x-6,103,12,16,dim,steel);
  if(s[2])L(193,111,279,111,mint,5);
  else {L(195,111,217,111,gold,5);L(265,111,277,111,gold,5)}
  const link=()=>[s[0],s[2]?s[1]:s[0],1-s[2],...(u.final?[-2]:[])];
  if(live){
    u.legacy("unlink","検光子の連結を解除",link,"tap");
    if(slot<0){
      C(236,48,24,steel,violet,3);L(224,61,248,35,violet,2);W(236,88,"λ/2",ink,16);
    }else{
      W(236,46,"λ/2",violet,16);W(236,70,axis+"°",ink,15);
    }
    const x=slot===0?125:347;
    // Only after both linked-analyser readings are seen at 50% can the learner
    // confirm which path the plate matched. Any later turn drops the confirmation.
    if(slot>=0){
      const equal=T.every(v=>Math.abs(v-.5)<.001);
      R(206,156,60,24,sure?mint:steel,equal?violet:dim,2);W(236,168,sure?"確認済み":"配光を確認",ink,13);
      u.tap("confirm",slot?"B 側の配光を確認":"A 側の配光を確認",236,168,()=>equal?[s[0],s[1],s[2],slot,axis,1]:s);
    }
    const place=tail=>(p,q)=>{
      const i=p<236?0:1,dx=p-(i?347:125),dy=111-q,r=Math.hypot(dx,dy);
      if(r<36||r>109||dy<-15)return s;
      // The pass axis is a line. A half turn covers its full set of
      // orientations; taking a negative dx to be 90° loses half of them.
      const bearing=deg(Math.atan2(dy,dx));
      const v=5*tick((bearing<0?bearing+180:bearing)/5,0,36);
      return [s[0],s[1],1,i,v,...tail];
    };
    u.legacy("retarder","半波長板を置く・回す",place([]));
    u.drag("plate","半波長板を置く・回す",slot<0?236:x+81*Math.cos(rad(axis)),slot<0?48:111-81*Math.sin(rad(axis)),place([0]),slot<0?null:(slot?"B ":"A ")+axis+"°");
  }else u.tap("unlink",s[2]?"検光子の連結を解除":"検光子を再連結",240,111,link);
  const read="Tᴀ = "+n(100*T[0],1)+"% · Tʙ = "+n(100*T[1],1)+"%";
  return [(live?slot>=0&&!!sure:!s[2])&&T.every(v=>Math.abs(v-.5)<.001),read+(live&&slot>=0?
    " · λ/2 "+(slot?"B":"A")+" "+axis+"° · θ′ = "+((input(slot)+180)%180)+"°":""),
    slot===-2?"青い検光軸と入射偏光を示す金線の角度差を見よう。":slot<0?"まず青い軸を連動させて片方の透過率を半分にしてみよう。他方の入射方向は半波長板で変えられる。":sure?"半波長板は片方にだけ入る。板のない側から調節し、もう一方は板の軸を中心とする対称性を使って調節しよう。":slot>=0&&T.every(v=>Math.abs(v-.5)<.001)?"どちらも 50%。確認を押して、半波長板を付けたのがどちらの光路か記録しよう。":"半波長板は片方にだけ入る。板のない側から調節し、もう一方は板の軸を中心とする対称性を使って調節しよう。"];

});

lab("thin-film","2組の膜を別の波長に合わせる",
 "600 nm の記録で A、B を見分ける。開口16区画を配分し、10 nm/s で1回転だけ蒸着。一方は次の反射の暗点で、もう一方はそれを越えた次の暗点で止めよう。",
 "屈折率は空気、膜、基板の順に大きくなり、2回の反射でそれぞれ位相が半波長分ずれる。膜の往復光路長 2nd が半波長の奇数倍になると、同じ振幅の反射光が打ち消し合う。同じ次数の暗い縞を生む膜厚は波長に比例する。",
 [40,0,0,6,4,0],[["sector",420,75],["cycle",218,213],["coat"]],([h,a,b,T,j,done,full],u)=>{
  const F=(d,w)=>Math.cos(Math.PI*2.5*d/w)**2,pct=d=>n(100*F(d,600),2)+"%";
  if(!u.final){
    const x=40+h;
    R(30,75,393,10,steel,dim);R(x-14,69,29,20,steel,dim);
    R(34,178,372,9,dim,steel,1);for(const v of [43,397])bolt(v,182);
    P([[40,180],[400,90],[400,180]],blue,2,steel,true);L(40,180,400,180,dim,5);
    for(const [i,w] of [500,600].entries()){
      const y=21+33*i,c=i?gold:mint,v=F(h,w);
      W(68,y,w+" nm",c);gauge(123,y-5,184,v,c);W(380,y,n(v*100,1)+"%",c);
      for(const z of [a,b])if(z){const q=123+184*F(z,w);L(q,y-9,q,y+9,ink,2)}
      const tip=x+(i?3:-3);A(tip,85,tip,180-h/4,c,2);
      if(v>.005)L(tip+(i?4:-4),180-h/4,tip+(i?4:-4),88,c,1+3*Math.sqrt(v));
    }
    for(let i=0;i<=18;i++){
      const p=40+20*i;
      L(p,183,p,i%5?191:197,dim);
      if(!(i%5))W(p,212,i*20+"",ink,14);
    }
    W(437,210,"nm",dim);
    for(const z of [a,b])if(z){
      L(40+z,90,40+z,180,ink,1.7,true);C(40+z,182,5,mint);
    }
    u.drag("probe","2色プローブ",x,83,p=>{
      const z=20*tick((p-40)/20,0,18),dark=F(z,500)<1e-8;
      return [z,dark&&z<200?z:a,dark&&z>200?z:b,T,j,0];
    });
    return [false,"d = "+h+" nm · R₅₀₀ = "+n(F(h,500)*100,1)+"% · R₆₀₀ = "+pct(h)+" · "+(Number(a>0)+Number(b>0))+"/2",""];
  }
  // Each shutter admits vapour for its share of one revolution. Show
  // the original sample's spectrum, never its thickness or a future reading.
  const base=[b,a],dose=[j,8-j].map(n=>10*T*n/8),end=base.map((d,i)=>d+dose[i]);
  const moved=end.map(d=>Math.floor((d+120)/240)),extra=moved[0]+moved[1]===4;
  const dark=end.map(d=>F(d,600)<1e-8),C0=[360,100],polar=(s,r)=>[360+r*Math.sin(s*tau/8),100-r*Math.cos(s*tau/8)];
  R(11,9,246,167,bg,dim,6);W(132,26,"600 nm",gold,15);
  for(const [i,d] of [a,b].entries())W(72+120*i,49,d+" nm  "+pct(d),dim,14);
  L(22,62,246,62,steel,1.5);W(146,71,"Δd (nm)",dim,14);
  for(const [i,d] of base.entries()){
    const y=91+46*i,c=i?gold:blue;
    W(34,y,"AB"[i],c,18);W(80,y,pct(d),ink);
    W(147,y,"+"+n(dose[i],1),c,15);
    W(221,y,done?pct(end[i]):"?",done&&dark[i]?mint:ink,14);
    gauge(52,y+12,55,F(d,600),c);
    if(done){
      L(115,y+21,180,y+21,dim,1);
      line(80,t=>[115+65*t,y+21-13*F(d+dose[i]*t,600)],c,2);
    }else A(115,y+16,181,y+16,c,1.4);
    if(done)gauge(195,y+12,52,F(end[i],600),c);
  }
  C(...C0,79,steel,dim);C(...C0,71,bg,dim);
  for(let i=0;i<8;i+=.5){
    const c=i<j?blue:gold;
    const arc=(a,b,r)=>Array.from({length:9},(_,k)=>polar(a+(b-a)*k/8,r));
    P([...arc(i+.025,i+.475,66),...arc(i+.475,i+.025,48)],c,.7,c,true);
  }
  L(...polar(0,42),...polar(0,80),ink,3);
  L(...polar(j,41),...polar(j,76),ink,4);
  W(360,87,"A "+2*j+"/16",blue);W(360,113,"B "+(16-2*j)+"/16",gold);
  rail(36,213,208,(T-4)/32,16);
  W(136,188,"4 – 36 s",dim,16);W(323,213,"T = "+T+" s",ink);
  lamp(442,213,done?mint:gold);
  const set=(t,v)=>[h,a,b,t,v,t===T&&v===j?done:0];
  u.legacy("blade","蒸着用の開口を振り分ける",(x,y)=>{
    if(Math.hypot(x-360,y-100)<13)return set(T,j);
    return set(T,tick(8*((Math.atan2(x-360,100-y)+tau)%tau)/tau,1,7));
  });
  u.legacy("turn","1回転の時間",x=>set(tick((x-36)/26,0,8)+4,j));
  u.drag("sector","蒸着用の開口を振り分ける",...polar(j,65),(x,y)=>{
    if(Math.hypot(x-360,y-100)<13)return full?[...set(T,j),1]:set(T,j);
    const z=16*((Math.atan2(x-360,100-y)+tau)%tau)/tau;
    return [...set(T,tick(z,1,15)/2),1];
  });
  u.drag("cycle","1回転の時間",36+6.5*(T-4),213,x=>[...set(4+2*tick((x-36)/13,0,16),j),1]);
  u.tap("coat",done?"同じ組の新品に交換":"1回転分蒸着",442,213,()=>full?[h,a,b,T,j,1-done,1]:[h,a,b,T,j,1-done]);
  const report=base.map((d,i)=>"AB"[i]+ " "+(i?16-2*j:2*j)+"/16 · "+pct(d)+" +"+n(dose[i])+" nm"+(done?" → "+pct(end[i]):"")).join(" · ");
  return [done&&dark.every(Boolean)&&(!full||extra),(!full&&done&&dark.every(Boolean)?"旧版の記録 · ":"")+"600 nm · "+a+" nm "+pct(a)+" / "+b+" nm "+pct(b)+" · "+report+" · T = "+T+" s",
    done&&dark.every(Boolean)&&full&&!extra?"両方暗くなったが、どちらも最初の暗点。くさび板の暗線間隔を波長比で換算し、一方をもう1間隔分厚くしよう。":
    done?"小さな曲線は蒸着中の記録。途中で一度暗くなったのはどちら？ 円盤を動かすと同じロットの新しい試料に替わる。":
    "同じ次数の暗線は膜厚が波長に比例し、暗線の間隔も同じ。必要な追加量をそれぞれ求めてから、1回転の総量と割合を選ぼう。"];
});

lab("fizeau-light-speed","反射光の記録から光速を測る",
 "歯車を交換し、右上のつまみを回して反射光の明るさを記録しよう。青と金のクリップをそれぞれ全光のピークに合わせ、間にほかのピークがないようにする。",
 "鏡までの距離が同じなら、隣り合う明るいピークの間で歯車が 1 ピッチ余計に進む。毎分の回転数の差を 60 で割り、歯数と光の往復距離を掛けると光速になる。ピークを一つ飛ばすと推定値は 2 倍になる。",
 [3,500],[["wheel750"],["sweep",350,31,386,18,422,31,446,78],["blueClip",81,126],["goldClip",153,223]],
 ([l,z,rpm=1200,old=0,lo=rpm,hi=rpm,blueAt=1000,goldAt=9000],u)=>{
  // The mirror and the small motor are separate historical instruments.
  // Their original control names select them only during replay.
  if(old===1)u.archive?.(u.final?"毎秒 20 回転のまま歯数の異なる歯車に交換し、前より遠くに鏡を置き直そう。戻った光がちょうど次の隙間を通るようにする。":null,null,null);
  if(old===2)u.archiveRecent?.();
  const locked=u.final&&old===2,tape=u.final&&!old;
  const d=(rpm/60)*z*2000*l/3e8,v=1-Math.abs(2*(d-Math.round(d))),x=60+26*l;
  for(const teeth of [500,750,1000]){
    const p=tape?46+((teeth-500)/250)*91:72+((teeth-500)/250)*86;
    C(p,57,31,steel,z===teeth?mint:dim);
    C(p,57,22,bg,dim);L(p,89,p,110,dim,4);
    for(let i=0;i<5;i++){
      const t=tau*(i/5+d*.025);
      bolt(p+26*Math.sin(t),57+26*Math.cos(t),2.4);
    }
    for(let j=0;j<teeth/50;j++){
      const a=j*tau/(teeth/50);L(p+31*Math.sin(a),57+31*Math.cos(a),p+36*Math.sin(a),57+36*Math.cos(a),dim,3);
    }
    W(p,57,String(teeth));
    u.tap("wheel"+teeth,"歯数"+" "+teeth,p,tape?95:109,()=>{
      if(tape)return [l,teeth,rpm,0,teeth===z?lo:rpm,teeth===z?hi:rpm,blueAt,goldAt];
      return locked&&teeth===z?[l,z,rpm,old,lo,hi]:[l,teeth,rpm,old];
    });
  }
  if(!tape){
  groove(294,8,153,122);R(308,26,125,54,steel);
  for(let i=-1;i<=1;i++){const q=345+66*(i+d%1);if(q>295&&q<420)R(q,51,33,29,bg,"none",0)}
  L(361,19,361,51,gold,5);L(361,82,361,100,v>.001?mint:steel,2+6*v);gauge(304,112,130,v);
  }
  const move=p=>[tick((p-60)/13,2,30)/2,z,1200,1];
  if(tape){
    const settings=(r,m,h,a=blueAt,b=goldAt)=>[l,z,r,0,m,h,a,b];
    const speed=(s,r=60)=>[386-r*Math.cos((s-600)*Math.PI/9000),78-r*Math.sin((s-600)*Math.PI/9000)];
    const X=w=>36+9*(w-600)/200,Y=I=>199-49*I;
    // The motor sweeps continuously between samples. The tape records
    // light only over the interval already covered with this gear.
    const counts=w=>w*z*l/9000000;
    const light=w=>1-2*Math.abs(counts(w)-Math.round(counts(w)));
    const measured=w=>w>=lo&&w<=hi,bright=w=>Math.abs(light(w)-1)<1e-9;
    const delta=Math.abs(goldAt-blueAt),both=measured(blueAt)&&measured(goldAt);
    const candidate=2*l*1000*z*delta/60;
    const original=u.prior[0][1],adjacent=Math.abs(counts(delta)-1)<1e-8;
    line(52,t=>speed(600+9000*t),steel,6);
    for(let j=0;j<=45;j+=3)L(...speed(600+200*j,53),...speed(600+200*j,64),j%9?dim:ink,1.8);
    A(386,78,...speed(rpm),gold,3);collar(386,78);
    W(386,104,rpm+" rpm",gold,16);
    u.trace("sweep","反射光の明るさを走査",...speed(rpm),pts=>{
      let a=lo,b=hi,r=rpm;
      for(const [x,y] of pts.slice(1)){
        const dist=Math.hypot(386-x,78-y);
        if(dist<21||dist>103||y>106)continue;
        r=600+200*tick(45*Math.atan2(Math.max(0,78-y),386-x)/Math.PI,0,45);
        a=Math.min(a,r);b=Math.max(b,r);
      }
      return settings(r,a,b);
    });
    R(20,141,439,69,bg,dim,5);
    // Show the measured trace without revealing a future peak. Include
    // the extrema between the 200 rpm graduations for nine-tick periods.
    L(36,Y(1),441,Y(1),steel,1.7,true);
    L(36,Y(0),441,Y(0),dim,1.3);
    for(let j=0;j<=45;j++)L(X(600+200*j),200,X(600+200*j),j%3?204:207,dim);
    if(hi>lo){
      const samples=[];
      for(let w=lo;w<=hi;w+=100)samples.push([X(w),Y(light(w))]);
      P(samples,mint,2.6);
    }
    C(X(rpm),Y(v),4,bg,mint,2);
    const readAt=w=>w+" rpm · "+(measured(w)?n(100*light(w),1)+"%":"—");
    for(const [key,label,w,c,y,side] of [["blueClip","青いピーククリップ",blueAt,blue,126,1],["goldClip","金のピーククリップ",goldAt,gold,223,-1]]){
      L(X(w),y+side*8,X(w),y+side*75,c,1.7);
      if(measured(w))C(X(w),Y(light(w)),5,bg,c,2);
      // Direction identifies the two clips even without colour.
      P([[X(w)-7,y+side*8],[X(w),y+side*15],[X(w)+7,y+side*8]],c,2.5);
      u.drag(key,label,X(w),y,x=>{
        const r=600+200*tick((x-36)/9,0,45);
        return key==="blueClip"?settings(rpm,lo,hi,r,goldAt):settings(rpm,lo,hi,blueAt,r);
      },w+" rpm");
    }
    const aligned=bright(blueAt)&&bright(goldAt);
    const reading=z+" · "+l+" km · "+rpm+" rpm · "+n(v*100,1)+"% · A "+readAt(blueAt)+" · B "+readAt(goldAt)
      +" · Δ "+delta+" rpm · c ≈ "+(both&&aligned&&delta?n(candidate/1e8,3)+" × 10⁸ m/s":"—");
    return [z!==original&&both&&aligned&&adjacent,reading,
      z===original?"鏡までの距離は固定。別の歯車で測ろう。ピークが一番密なのはどの歯車？":
      !both?"空白部分は未測定。右上の半円を広くなぞり、少なくとも二つのピークが記録紙に現れるまで回転数を変えよう。":
      !aligned?"クリップの位置の明るさを確認しよう。歯に遮られると谷底、光がすべて通ると上の基準線に届く。":
      !delta?"同じピークなら回転数も同じ。間隔を測るには一方のクリップを隣のピークに移そう。":"両端は明るいが間にもピークがある。この差は何ピッチに当たる？"];
  }
  if(locked){
    // Successive peaks of this meter are indistinguishable. The dark
    // reference fixes the flight time; frequency sets the pitch count.
    const pos=(w,r=95)=>[143-r*Math.cos((w-600)*Math.PI/4200),220-r*Math.sin((w-600)*Math.PI/4200)];
    const level=w=>{
      const q=w*z*l/9000000;
      return 1-2*Math.abs(q-Math.round(q));
    };
    line(48,s=>pos(600+4200*s,43),dim,1.3);
    if(lo!==hi)line(84,t=>{
      const w=lo+t*(hi-lo);
      return pos(w,43+31*level(w));
    },mint,3);
    C(...pos(rpm,43+31*v),4,mint);
    line(64,s=>pos(600+4200*s),steel,6);
    for(let j=0;j<=21;j++){
      const [x,y]=pos(600+200*j),f=j%3?.92:.84;
      L(x,y,143+(x-143)*f,220+(y-220)*f,dim,1.7);
    }
    A(143,220,...pos(rpm),gold,3);collar(143,220);
    R(264,147,198,74,steel,dim,6);
    W(363,165,rpm+" rpm",gold,17);
    W(363,189,"L = "+l+" km",ink,16);
    W(363,209,"Δt = "+n(2000*l/300,2)+" μs",ink,15);
    // A continuous sweep records every speed passed by the motor,
    // even between two sparse pointer events. The hub is stationary.
    u.trace("drive","モーターの速度調節ダイヤル",...pos(rpm),pts=>{
      const speeds=[];
      for(const [x,y]of pts.slice(1)){
        const r=Math.hypot(x-143,220-y);
        if(r<36||r>135)continue;
        speeds.push(600+200*tick(21*Math.atan2(Math.max(0,220-y),143-x)/Math.PI,0,21));
      }
      if(!speeds.length)return [l,z,rpm,old,lo,hi];
      return [l,z,speeds.at(-1),old,Math.min(lo,...speeds),Math.max(hi,...speeds)];
    });
    u.legacy("mirror","反射鏡の位置",move);
    const original=u.prior[0]?.[1]||500;
    return [z!==original&&rpm>1200&&Math.abs(d-1)<1e-8,z+" · "+rpm+" rpm · "+n(rpm/60)+" Hz · "+n(v*100,1)+"%",
      z===original?"先に別の歯車を選ぼう。距離が変わらないので光の往復時間も変わらない。":
      rpm<=1200?"元の毎秒20回転より速くしよう。元の速さで光が戻る歯車もある。その場合は別の歯車を試そう。":
      d>1.5?"隣のすき間以外でも明るくなる。歯数と回転数の積を比べ、次のすき間を通り過ぎていないか確かめよう。":"最初に暗くなった半ピッチから、明るくなる1ピッチへ進める。歯数を変えたら、毎秒通過するすき間の数をどう調節する？"];
  }
  R(29,143,30,16,steel,dim);R(29,165,30,16,steel,dim);C(43,173,4,v>.001?mint:dim);
  R(x,138,8,49,steel,dim);R(x-14,182,31,10,dim);A(60,151,x,151,gold);A(x,173,60,173,mint);L(x,140,x,183,ink,5);
  rail(60,194,390,l/15,15);
  if(!u.final)ticks(60,194,450,194,60,7,4);
  for(let i=0;i<=15;i+=5)W(60+26*i,220,i+" km",dim,15);
  if(u.final)u.drag("mirror","反射鏡の位置",x,194,move,"L = "+l+" km");
  else{
    u.legacy("mirror","反射鏡の位置",move);
    const set=version=>(p,q)=>q>=121&&q<=227&&p>=64&&p<=472?
      [tick((p-60)/6.5,4,60)/4,z,1200,version]:[l,z,rpm,old];
    if(old!==2)u.legacy("range","鏡を動かして最初の暗点を探す",set(2));
    u.drag(old===2?"range":"baseline","鏡を動かして最初の暗点を探す",x,194,set(old===1?0:old),"L = "+l+" km");
  }
  return [z!==500&&l>7.5&&Math.abs(d-1)<1e-6,z+" · L = "+l+" km · "+(u.final?n(d,3)+" pitch · ":"")+n(v*100,1)+"%","回転速度に光の往復時間を掛けて回転数を出し、さらに歯数を掛けて歯の間隔を単位に表そう。鏡が近すぎるなら別の歯車を試そう。"];
});

lab("shadow-pinhole","ピンホールカメラの構図",
 "矢印と金枠は同じ高さ。感光板は前後に動かせる。枠の下端から小穴を通って左の横目盛りまで光路を逆にたどり、手を離して矢印を立てて写してみよう。",
 "最初の像の高さは物体の半分だった。等大の倒立像を探すときも、光路を逆にたどれば一直線になる。穴の左右にできる三角形は相似だ。",
 [102,100,0,0,0,125,1],[["film",364,22],["reverse",214,120,64,60]],([y,q,a,b,k,d=150,live=0],u)=>{
  const axis=!u.final&&live?64+d:214,p=axis+q,f=h=>y+(y-h)*q/d,top=u.final?60:90,X=axis-d;
  const back=u.final&&live,visible=!back||k;
  R(axis,23,q,8,steel,dim);R(axis,197,q,7,steel,dim);R(p-5,26,10,175,steel,dim);
  for(const s of [-1,1]){
    const yy=s<0?31:197;
    for(let j=0;j<10;j++)P([[axis+j*q/10,yy],[axis+(j+.5)*q/10,yy-9*s],[axis+(j+1)*q/10,yy]],dim,1.3);
  }
  if(back){
    L(34,60,144,60,blue);ticks(34,60,144,60,22,10,5,blue);
    L(34,159,144,159,dim,5);
    L(23,60,23,150,blue);L(18,60,28,60,blue);L(18,150,28,150,blue);
    W(89,39,"90 mm",blue);
  }
  if(visible){
    R(X-13,158,26,8,steel,dim);L(X,149,X,159,dim,6);
    A(X,150,X,top,blue,5);
  }
  ticks(axis-8,99,axis-8,141,14,10,7);L(axis,20,axis,y-6,dim,8);L(axis,y+6,axis,218,dim,8);
  R(p-13,u.final?90:105,26,u.final?90:30,"none",gold);
  if(!u.final){W(61,69,"60 mm",blue);W(276,10,"30 mm",gold,15);}
  L(p,35,p,196,dim);collar(axis,y,gold,6);
  const draw=h=>{
    const v=f(h),z=back?clip(v,31,197):v;
    L(X,h,v===z?p:axis+q*(z-y)/(v-y),z,mint);
  };
  if(visible)draw(150);
  if(!u.final||k===1||back&&k){
    draw(top);
    if(!back||f(top)<=197)A(p,f(150),p,f(top),violet,4);
    else L(p,f(150),p,197,red,4);
  }
  if(k<0)L(back?p:X,back?180:top,a,b,red,2,true);
  if(!u.final&&!live){
    u.archive?.("穴から感光板までの距離は物体までの半分。穴の高さだけを変え、小さな倒立像を金枠にぴったり収めよう。",null,"矢印の先の像を枠の下端に合わせ、根元がどちらに写るか観察しよう。");
    u.drag("hole","穴の高さ",214,y,(a,b)=>[3*tick(b/3,33,47),q,0,0,0],"h = "+(150-y)+" mm");
  }else if(!u.final){
    const w=389+2*(d-150),z=36+4*(y-99);
    R(322,18,134,204,steel,dim);
    ticks(339,211,439,211,10,10,5);ticks(331,36,331,204,14,10,7);
    L(339,z,439,z,dim,3);L(w,36,w,204,dim,3);collar(w,z,gold,10);
    W(389,10,"↔ ×2 · ↕ ×4",dim,14);
    u.drag("raise","微動台でピンホールを動かす",w,z,(a,b)=>{
      if(a<314||a>464||b<14||b>226)return [y,q,0,0,0,d,live];
      const D=150+5*tick((a-389)/10,-5,5);
      return [99+3*tick((b-36)/12,0,14),225-D,0,0,0,D,1];
    },"u "+d+" h "+(150-y)+" mm");
    u.legacy("hole","穴の高さ",(a,b)=>[3*tick(b/3,33,47),75,0,0,0]);
    return [false,"u = "+d+" mm · v = "+q+" mm · m = "+n(-q/d)+" · ↕ "+n(60*q/d,1)+" mm",q>d/2?"倒立像が枠からはみ出している。穴を左右に動かし、物体までとフィルムまでの距離がどう変わるか見てみよう。":q<d/2?"倒立像が枠より小さい。穴とフィルムの距離を広げてみよう。":"高さはぴったり。矢印の根元からの光が金枠の上端より上か下かを確かめよう。"];
  }else if(back){
    rail(284,22,110,(q-70)/110,11);
    u.drag("film","感光板の距離を選ぶ",p,22,x=>[y,5*tick((x-214)/5,14,36),0,0,0,150,1],"v = "+q+" mm");
    u.trace("reverse","枠の下端から小穴を通って矢印の先を求める",p,180,pts=>{
      const [a,b]=pts.at(-1),hit=u.trail(pts,214,y,16)&&pts.every(([x,z])=>Math.abs(z-y-(x-214)*(180-y)/q)<=19);
      const match=hit&&Math.hypot(a-(214-q),b-top)<19;
      return [y,q,a,b,match?1:-1,match?q:5*tick((214-a)/5,14,36),1];
    });
    return [k===1,"v = "+q+" mm"+(k?" · u = "+d+" mm · m = "+n(-q/d):" · u = ?"),!k?"左の目盛りは矢印の先の高さを示す。枠の下端から左へ引き、小穴の両側で傾きを比べよう。":q===d?"矢印の位置は合っている。小穴を通る直線を描き、先端で止めたかを確かめよう。":q>d?"像が大きすぎる。先端の光が枠の下端に当たるか、もっと下へ行くかを見て、物体か感光板の距離を変えよう。":"像が小さすぎる。小穴の両側にできる三角形の底辺は、どちらが長すぎる？"];
  }else{
    u.archive?.("長い矢印に交換し、ピンホールを固定した。感光板の距離を決め、矢印の先から穴を通る直線を引いて、金枠の下端に光を届けよう。","物体の一点から出た光は穴を直進して板に届く。板までの距離で倍率が変わり、穴の高さで像全体が上下に動く。",null);
    rail(284,211,110,(q-70)/110,11);
    u.drag("plate","板の距離",p,211,x=>[y,5*tick((x-214)/5,14,36),0,0,0],"v = "+q+" mm");
    u.trace("ray","矢印の先から穴を通り感光板まで引く",64,top,pts=>{
      const [a,b]=pts[pts.length-1],hit=u.trail(pts,214,y,16)&&pts.every(([x,z])=>Math.abs(z-top-(x-64)*(y-top)/150)<=19);
      return [y,q,a,b,hit&&Math.hypot(a-p,b-f(top))<19?1:-1];
    });
  }
  return [k===1&&f(top)===180,"m = "+n(-q/150)+" · Δy = "+n(f(top)-(u.final?180:135))+" mm",k<0?"赤い破線は予想した光路。穴で曲げずに感光板まで延ばしてから離そう。":"矢印の根元からの光が金枠の上端に届くか確かめてから、先端の光の行き先を考えよう。"];
});

function wheelMix(s,u,ambient,c){
  const [r,g,t,mode,off,a,b,end]=s,counts=[a,b-a,end-b],out=counts.map((m,i)=>m/2+ambient[i]);
  const target=[4,2,2],win=out.every((v,i)=>v===target[i]);
  const pt=(j,R)=>[123+R*Math.sin(j*tau/12),118-R*Math.cos(j*tau/12)];
  const filter=["素通し","半透過","緑減衰"][mode],hue=[red,mint,blue];
  const ratio=values=>values.join(" ∶ ");
  C(123,118,108,bg,dim,2);
  for(let i=0;i<12;i++){
    const col=i<a?red:i<b?mint:i<end?blue:steel;
    P([pt(i,30),...Array.from({length:7},(_,j)=>pt(i+j/6,99)),pt(i+1,30)],bg,2,col,true);
    W(...pt(i+.5,79),i<a?"R":i<b?"G":i<end?"B":"−",i<end?bg:ink,14);
    L(...pt(i,103),...pt(i,108),ink,2);
  }
  C(123,118,24,steel,ink);
  W(123,118,end+"/12",ink,14);
  for(const [j,index] of [a,b,end].entries()){
    const radius=96-j*19,h=pt(index,radius),lo=[1,a+1,b+1][j],hi=[b-1,end-1,12][j];
    L(...pt(index,27),...h,bg,7);L(...pt(index,27),...h,ink,2);
    C(...h,10,bg,ink,2);C(...h,6,hue[j]);
    if(hi>lo)u.drag(["rg","gb","shade"][j],["赤と緑の境界","緑と青の境界","青の終点"][j],...h,(x,y)=>{
      if(Math.hypot(x-123,y-118)<23)return s;
      const k=Math.atan2(x-123,118-y)*12/tau;
      const stop=tick(k+12*Math.round(((lo+hi)/2-k)/12),lo,hi);
      return put(s,5+j,stop);
    });
  }
  R(242,8,230,59,bg,steel,5);
  W(357,24,"横の照明"+" · "+filter+"   "+ratio(ambient),gold,14);
  for(let i=0;i<3;i++)R(254+i*77,42,62,15,[ink,dim,violet][i],mode===i?gold:steel,2);
  u.drag("sideGlass","横の照明のフィルター",285+77*mode,50,x=>put(s,3,tick((x-285)/77,0,2)));
  for(const [j,color] of [out,target].entries()){
    const x=298+j*116;
    W(x,85,j?"色見本":"一周平均",ink,14);
    R(x-42,99,84,39,c(color),ink,4);
    W(x,151,ratio(color),ink,14);
  }
  for(let j=0;j<3;j++){
    const x=260+j*73;
    W(x,178,"RGB"[j],hue[j],14);W(x+31,178,String(counts[j])+"/12",ink,14);
    R(x-6,199,58,11,steel);R(x-6,199,7.2*out[j],11,hue[j]);
    const p=x-6+7.2*target[j];
    L(p,193,p,216,ink,2);
  }
  return [win,filter+" · "+"時間配分"+" "+ratio(counts)+" · "+"遮光"+" "+(12-end)+" · "+"一周平均"+" "+ratio(out),
    win?"別のフィルターを試します。境界を一つ変えるだけで、同じ一周平均に戻せますか。":
    !mode?"横の照明だけで緑は 3 あります。どのフィルターなら各色を目標以下にできますか。":
    end<12?"一区画は一周の 1/12 で、点灯時の光量は 6 です。三色の光量の和を比べると、何区画を遮光できるでしょう。":
    "境界を動かすと、隣り合う二色の時間配分が変わります。一区画動かすごとに、一方は 0.5 増え、他方は 0.5 減ります。"];
}
lab("rgb-color-mixing","舞台の横から差す光",
 "円盤は一周 12 区画で、センサーは一周分を平均します。上から時計回りに赤、緑、青を並べ、残りを遮光します。横の照明のフィルターを選び、三つの境界を回して舞台の R、G、B をそれぞれ 4、2、2 にします。",
 "主照明は一度に一色だけを光量 6 で照らすので、一区画が一周平均に加える量は 0.5 です。赤と緑の境界を動かして赤を一区画増やすと、緑が一区画減ります。目標から横の照明の光量を引いて、一周の時間を配分します。",
 [4,4,4,0,0],[["sideGlass",439,50],["shade",123,60],["gb",56,157],["rg",123,214]],(state,u)=>{
  const [r,g,t,mode,off]=state;
  // Intensities are linear. The monitor transfer function only affects the swatches.
  const b=12-r-g,x=132+8*(b-g),y=26+13*(12-r),target=[4,2,2];
  const ambient=u.final?[[1,3,0],[.5,1.5,0],[1,1,0]][mode]:[0,0,0];
  const s=[r,g,b].map((v,i)=>ambient[i]+(off?0:t*v/12));
  const c=rgb=>"rgb("+rgb.map(j=>{
    const a=j/12;
    return Math.round(255*(a<=.0031308?12.92*a:1.055*a**(1/2.4)-.055));
  }).join(",")+")";
  const mix=(p,q)=>{
    const row=tick((q-26)/13,0,12);
    return [12-row,tick((row-(p-132)/8)/2,0,row),t,mode,off];
  };
  const light=p=>[r,g,2+2*tick((p-48)/72,0,3),mode,off];
  if(u.final&&state.length>5){
    u.legacy("blackout","主照明を消灯",()=>[r,g,t,mode,1-off],"tap");
    u.legacy("filter","横の照明のフィルター",()=>[r,g,t,(mode+1)%3,off],"tap");
    u.legacy("mix","3 色の配色点",mix);
    u.legacy("total","照明の合計光量",light);
    return wheelMix(state,u,ambient,c);
  }
  if(u.final)u.archive?.(null,null,null);
  const pt=(j,i)=>[132+8*(i-2*j),26+13*i];
  P([[132,26],[36,182],[228,182],[132,26]],dim,2);
  for(let i=0;i<=12;i++){
    if(i%3===0&&i>0)P([pt(i,i),pt(0,i),pt(12-i,12)],steel,1.3);
    for(let j=0;j<=i;j++)C(...pt(j,i),2.9,c([12-i,j,i-j]));
  }
  // Constant channel lines give a non-colour cue to the three fractions.
  for(const [p,q,col] of [[pt(0,12-r),pt(12-r,12-r),red],[pt(g,g),pt(g,12),mint],[pt(0,b),pt(12-b,12),blue]])
    L(...p,...q,col,1.4,true);
  W(95,22,"R",red);W(20,163,"G",mint);W(244,163,"B",blue);
  const filter=["素通し","半透過","緑減衰"][mode];
  if(u.final){
    R(270,7,183,35,steel,dim);
    W(359,25,(off?"OFF":"ON")+" · "+filter,ink,14);
    u.tap("blackout",off?"主照明を点灯":"主照明を消灯",292,25,()=>[r,g,t,mode,1-off]);
    u.tap("filter","横の照明のフィルター",431,25,()=>[r,g,t,(mode+1)%3,off]);
  }else{
    W(310,24,"主照明",mint);W(412,24,"色見本",ink);
  }
  [s,target].forEach((v,i)=>{
    const p=i?415:306;
    C(p,87,39,steel,dim);C(p,87,34,c(v),ink);
    W(p,141,v.map(a=>n(a,1)).join(" ∶ "),ink,14);
  });
  for(let j=0;j<3;j++){
    const p=288+61*j,col=[red,mint,blue][j];
    W(p,168,"RGB"[j],col,14);R(p+10,164,42,8,steel);
    R(p+10,164,s[j]*3.7,8,col);
    const x=p+10+target[j]*3.7;
    L(x,160,x,176,ink,2);
  }
  rail(48,214,216,(t-2)/6,3);
  W(358,209,off?"横の光のみ":"Σ = "+t,off?gold:ink);
  u.drag("mix","3 色の配色点",x,y,mix);
  u.drag("total","照明の合計光量",48+(t-2)*36,214,light);
  const reading="R:G:B = "+[r,g,b].join(" ∶ ")+" · Σ = "+(off?0:t)+" · "+s.map(v=>n(v)).join(" ∶ ");
  const hint=!mode?"主照明を消そう。背景だけで色見本を超える色はどれ？主照明で余分な光を引けるかな。":
    off?"左が横の照明だけの値。右から左を色ごとに引き、主照明を点けて補おう。":
    "三角形で比率、下のつまみで主照明の総量を決める。半透過板なら各色が半分、緑を弱める板なら緑だけが 1/3 になる。";
  return [s.every((v,i)=>v===target[i]),reading,hint];
});

lab("fiber-optics","光ファイバーの角度フィルター",
 "2本の光源は 12° 差。青緑の光を右の金の窓へ導こう。上のホルダーを適切なクラッドの段に動かし、その段で橙色の光が外縁に届く位置に合わせる。",
 "空気中で入口角の正弦が √(n₁² − n₂²) より小さいと、光軸を横切る光線は側壁で全反射する。クラッドの屈折率が低すぎると迷光まで導かれる。図では全反射が起きないとき、透過光だけを追跡する。",
 [16,0,0,0,350,0,0],[["aim",227,154],["sleeve",269,54]],([a,k,g,l,s,fitted,last],u)=>{
  const y=u.final?18:0;
  const candidate=fiberIndex[k],n2=u.final?candidate:1.45;
  const acceptance=n=>deg(Math.asin(Math.sqrt(1.5**2-n**2)));
  const cutoff=acceptance(candidate),crit=deg(Math.asin(n2/1.5));
  const X=i=>28+(i-10)*19/2;
  // A first-hit cursor is a sight, not an obstacle. Its position follows
  // the refracted ray, so moving towards the entrance increases aperture.
  const current=u.final?u.prior[0]?.length===7:last!=null;
  const guided=fiberGuided;
  const strike=i=>110+33/Math.tan(Math.asin(Math.sin(rad(i))/1.5));
  const limit=v=>110+33*v/Math.sqrt(1.5**2-v**2);
  const spot=i=>Math.round(strike(i));
  function sight(x,y,h){
    const max=h===28?93:194;
    if(y<(h===28?12:91)||y>max||x<strike(h)-25||x>strike(10)+25)return a;
    let best=10;
    for(let i=12;i<=h;i+=2)if(Math.abs(x-spot(i))<Math.abs(x-spot(best)))best=i;
    return best;
  }
  if(!current&&!u.final)u.archive?.("クラッドは未知。左のレバーで導光角の最大値と漏光角の最小値を 2° 差まで絞り込もう。右で屈折率を推定し、受光角の上限の予測値がその間に入るようにする。",null,
    "左は 1 目盛り 2°。受光角の上限の正弦は √(1.50² − n₂²)。右で変わるのは推定値だけで、測定中のクラッドは変わらない。");
  if(!u.final&&current){
    // Earlier recordings used one continuous beam and a moving estimate.
    // Only the original pose can enter that earlier bench.
    if(!last&&a===16&&!k){
      u.legacy("beam","光源の微動ねじを回す",x=>{
        const i=10+2*tick((x-28)/19,0,10);
        return [i,0,guided(i,1.45)?i:0,guided(i,1.45)?28:Math.min(28,i),350];
      });
      u.legacy("coat","クラッドの屈折率を推定する",x=>[28,tick((x-270)/60,0,3),0,28,350]);
    }
    // The sample remains unknown. The movable comparison mask changes
    // the predicted critical position alone. Only a pulse tests the pair.
    const tested=a===last;
    const count=(i,v)=>Number(guided(i,v))+Number(guided(i+2,v));
    const outcome=q=>["両方とも漏れる","A は導光、B は漏れる","両方とも導光"][q];
    const forecast=count(a,candidate),seen=last?count(last,n2):null;
    const pair=i=>"A "+i+"° / B "+(i+2)+"°";
    const sx=78+48*(k%2),sy=186+34*(k>>1);
    u.drag("standard","クラッドの比較片を選ぶ",sx,sy,(x,h)=>{
      const j=x>=4&&x<=201&&h>=168&&h<=238?Number(x>=102)+2*Number(h>=203):k;
      return [a,j,g,l,s,0,last];
    },"n₂ ≈ "+candidate+" → "+n(cutoff,1)+"°");
    u.drag("pair","光 A の入射点を動かす",spot(a),46,(x,h)=>[sight(x,h,28),k,g,l,s,0,last],pair(a));
    u.tap("flash","2 本の光で測定",44,46,()=>{
      let lo=g,hi=l;
      for(const i of [a,a+2]){
        if(guided(i,n2))lo=Math.max(lo,i);else hi=hi?Math.min(hi,i):i;
      }
      return [a,k,lo,hi,s,0,a];
    });
    // Do not draw continuation rays until the measured pair matches
    // the current sights. The two probes meet opposite walls first.
    R(110,65,300,100,steel,dim);R(110,82,300,66,bg,blue,0);
    const x0=limit(candidate);
    L(x0,66,x0,164,blue,2,true);
    L(x0,73,410,73,blue,2);L(x0,157,410,157,blue,2);
    for(const h of [72,158])P([[x0-5,h-4],[x0+5,h],[x0-5,h+4]],blue,2);
    L(12,115,424,115,dim,1,true);
    for(const [i,d,c] of [[a,-1,mint],[a+2,1,gold]]){
      const p=110-86*Math.cos(rad(i)),q=115-d*86*Math.sin(rad(i));
      const x=strike(i),wall=115+d*33;
      L(p,q,p+26*Math.cos(rad(i)),q+d*26*Math.sin(rad(i)),steel,11);
      L(p,q,110,115,c,2.6,!tested);C(p,q,4,c);
      L(110,115,x,wall,c,2.6,!tested);
      C(x,wall,4.3,tested?c:bg,c);
      if(tested){
        const b=Math.asin(Math.sin(rad(i))/1.5);
        if(guided(i,n2)){
          // The last reflection of the narrow probe can be on either wall.
          const w=x-110,path=[[x,wall]];let j=3;
          for(;j*w<300;j+=2)path.push([110+j*w,115+(j%4===1?d:-d)*33]);
          const h=115+d*33*(1-Math.abs(((300/w+1)%4)-2));
          path.push([410,h],[460,h+(j%4===3?-d:d)*50*Math.tan(rad(i))]);
          P(path,c,2.7);
        }else{
          const t=Math.tan(Math.acos(1.5*Math.cos(b)/n2)),r=Math.min(410-x,17/t);
          L(x,wall,x+r,wall+d*r*t,c,2.7);
          if(17/t<=410-x)C(x+r,wall+d*17,4,c);
        }
      }
    }
    W(50,16,"n₁ = 1.50",dim,16);W(181,16,pair(a),ink,17);
    W(365,16,"n₂ ≈ "+candidate+" → "+n(cutoff,1)+"°",blue,16);
    R(21,33,48,26,steel,tested?mint:dim,5);C(44,46,10,tested?mint:gold,ink);
    W(107,46,"測定",ink,16);
    L(spot(28),56,spot(10),56,dim,2);
    for(let i=10;i<=28;i+=2)L(spot(i),51,spot(i),61,dim,1.5);
    W(176,48,"28°",dim,15);W(429,48,"10°",dim,15);
    L(strike(a),46,strike(a),78,mint,2);
    R(spot(a)-10,36,20,20,steel,mint,4);
    W(126,94,"A",mint,16);W(126,136,"B",gold,16);
    for(let j=0;j<4;j++){
      const x=78+48*(j%2),h=186+34*(j>>1),c=k===j?blue:dim;
      R(10+96*(j%2),h-14,89,28,k===j?steel:bg,c,5);
      R(x-10,h-8,20,16,k===j?blue:steel,c,3);
      W(x+(j%2?42:-42),h,fiberIndex[j].toFixed(2),k===j?ink:dim,16);
    }
    groove(207,172,266,62);
    W(251,189,"予測",blue,16);W(376,189,outcome(forecast),ink,16);
    W(251,219,"実測",mint,16);W(376,219,tested?outcome(seen):"—",tested?ink:dim,16);
    const result="n₂ ≈ "+candidate+" · 上限 "+n(cutoff,1)+"° · "+pair(a)+" · 予測 "+outcome(forecast)+
      " · 実測 "+(tested?outcome(seen):"—");
    const bounds=" · 導光角の最大値 "+(g?g+"°":"—")+" · 漏光角の最小値 "+(l?l+"°":"—");
    const clue=!tested?"":forecast<seen?" · 実際の受光角はもっと大きい。屈折率の見積もりが高すぎる。":
      forecast>seen?" · 実際の受光角はもっと小さい。屈折率の見積もりが低すぎる。":
      seen===2?" · 受光角の上限は二つの角度より大きい。":!seen?" · 受光角の上限は二つの角度より小さい。":"";
    const retained=(!tested||seen!==1)&&fiberBounded(g,l,candidate);
    return [false,result+bounds+(retained?" · 境目を記録した。次は導光角の最大値から始める。":clue),""];
  }
  R(110,65+y,300,100,steel,dim);R(110,82+y,300,66,bg,blue,0);
  for(const x of [181,305]){R(x-8,165+y,16,8,steel,dim,2);bolt(x,168+y)}
  ticks(114,65+y,406,65+y,24,10,4);ticks(114,165+y,406,165+y,24,-10,4);
  L(8,115+y,451,115+y,dim,1,true);W(56,u.final?117:65,"n₁ = 1.50",dim,14);
  function ray(i,c){
    const b=Math.asin(Math.sin(rad(i))/1.5),ok=1.5*Math.cos(b)>n2,w=33/Math.tan(b);
    const p=110-86*Math.cos(rad(i)),q=115+y+86*Math.sin(rad(i));
    L(p,q,p+25*Math.cos(rad(i)),q-25*Math.sin(rad(i)),steel,11);
    L(p,q,110,115+y,c,2.6);C(p,q,4,c);
    const pts=[[110,115]],leak=110+w;
    let end,exit;
    if(ok){
      let j=1;for(;j*w<300;j+=2)pts.push([110+j*w,j%4===1?82:148]);
      const y=82+33*Math.abs(((300/w+1)%4)-2);
      end=y+(j%4===3?50:-50)*Math.tan(rad(i));
      pts.push([410,y],[460,end]);
    }else{
      const t=Math.tan(Math.acos(1.5*Math.cos(b)/n2)),r=Math.min(300-w,17/t);
      pts.push([leak,82],[leak+r,82-r*t]);C(leak,82+y,4,c);
      if(17/t<=300-w){exit=leak+r;C(exit,65+y,4,c);}
    }
    P(pts.map(([x,h])=>[x,h+y]),c,2.7);return {ok,end,leak,exit,theta:90-deg(b)};
  }
  const sig=ray(a,mint),noise=u.final?ray(a+12,gold):null;
  const hit=sig.ok&&Math.abs(sig.end-160)<=10,caught=noise&&!noise.ok&&Math.abs(s-(fitted?noise.exit:noise.leak))<=14;
  if(current){
    // Keep the vertical line normal to the wall. Its grip on the
    // lower rim leaves both optical interfaces and the cassette free.
    const x=strike(a);
    L(x,94,x,154,ink,1.5,true);
    C(x,100,4,mint,ink);
    R(spot(a)-9,145,18,18,steel,mint,4);
    for(let i=10;i<=30;i+=2)L(spot(i),167,spot(i),174,dim,1.5);
    W(160,185,"30°",dim,15);W(416,185,"10°",dim,15);
    const edge=(v,h,c)=>{
      const x=limit(v);
      if(x>=strike(30))L(x,h-4,x,h+4,c,3);
      else A(216,h,197,h,c,2);
    };
    edge(1.45,171,ink);edge(candidate,179,blue);
    W(104,205,"i = "+a+"° / "+(a+12)+"°",mint,16);
    W(104,226,"θ = "+n(sig.theta,1)+"°",ink,16);
    u.drag("aim","青い光の入射点を動かす",spot(a),154,(x,h)=>{
      const i=sight(x,h,30);
      return fitted?[i,k,g,l,s,1]:[i,k,g,l,s];
    },"i = "+a+"° / "+(a+12)+"°");
  }else{
    rail(28,205,190,(a-10)/20,10);W(u.final?54:123,u.final?95:181,(u.final?"":"i = ")+a+"°"+(u.final?" / "+(a+12)+"°":""),mint);
    W(28,228,"10°",dim,15);W(218,228,"30°",dim,15);
    u.drag("beam","光源の微動ねじを回す",X(a),205,x=>{
      const i=10+2*tick((x-28)/19,0,10),guided=Math.sin(rad(i))**2<1.5**2-n2**2;
      return fitted?[i,k,g,l,s,1]:[i,k,!u.final&&guided?Math.max(g,i):g,!u.final&&!guided?Math.min(l,i):l,s];
    });
  }
  if(u.final){
    R(455,88,10,80,steel,dim,2);R(455,188,10,15,steel,dim,2);R(454,168,12,20,hit?mint:gold,ink,2);
    for(let j=0;j<4;j++){
      const h=14+20*j;
      W(54,h,[1.48,1.45,1.41,1.36][j].toFixed(2),j===k?mint:ink,16);
      R(108,h-8,304,16,j===k?steel:bg,j===k?blue:dim,3);
      ticks(128,h-6,391,h-6,20,7,5,j===k?ink:dim);
    }
    const at=14+20*k;
    R(s-12,at-6,24,12,gold,ink,3);
    const h=!fitted&&s!==350?100:83;
    L(s,at,s,h,gold,2,true);R(s-14,h-3,28,6,caught?mint:gold,ink,2);
    u.legacy("loss","クラッド検出器",x=>[a,k,g,l,tick(x,128,391)]);
    u.legacy("coat","クラッドを交換する",x=>[a,tick((x-270)/60,0,3),g,l,s]);
    // A cladding cassette and its index-matched absorber travel together.
    // A ray that reaches the far end inside the cladding misses the absorber.
    u.drag("sleeve","クラッド交換と吸収板の位置合わせ",s,at,(x,y)=>{
      if(y>95||x<87||x>438)return fitted?[a,k,g,l,s,1]:[a,k,g,l,s];
      return [a,tick((y-14)/20,0,3),g,l,tick(x,128,391),1];
    });
    W(359,204,"初期 1.45 · "+g+"° 導光 / "+l+"° 漏れ",ink,15);
    W(359,226,"現在 "+candidate+" · 上限 "+n(cutoff,1)+"°",blue,15);
    if(!current){
      const notch=i=>X(clip(i,10,30));
      L(notch(acceptance(1.45)),196,notch(acceptance(1.45)),202,ink,3);
      if(cutoff<=30)L(notch(cutoff),216,notch(cutoff),223,blue,3);
      else A(228,218,247,218,blue,2);
    }
  }else{
    for(const j of [0,1,2])groove(12+155*j,6,143,49);
    W(83,20,"導光角の最大値",mint,14);W(238,20,"漏光角の最小値",gold,14);
    W(83,40,g?g+"°":"—",mint);W(238,40,l+"°",gold);
    W(393,20,"上限の予測",blue,14);W(393,40,n(cutoff,1)+"°",ink);
  }
  if(!u.final){
  rail(270,205,180,k/3,3);W(360,181,(u.final?"n₂ = ":"n₂ ≈ ")+candidate,blue);
  for(let j=0;j<4;j++)W(270+j*60,228,[1.48,1.45,1.41,1.36][j],dim,15);
  u.drag("coat",u.final?"クラッドを交換する":"クラッドの屈折率を推定する",270+60*k,205,x=>[a,tick((x-270)/60,0,3),g,l,s]);
  }
  const result=!sig.ok?"信号光が漏れる":!u.final?"信号光が通る":!hit?sig.end>160?"信号光が下にずれる":"信号光が上にずれる":"信号光が窓に入る";
  return [hit&&caught,(!fitted&&caught?"旧版の記録 · ":"")+"i = "+a+"° · "+result+(current&&!sig.ok&&!sig.exit?"が、クラッドの外面には届かない":"")+" · "+(u.final?"現在 n₂ = "+candidate+" · θ = "+n(sig.theta,1)+"° / θc = "+n(crit,1)+"°":(g||"—")+"° … "+l+"° · n₂ ≈ "+candidate+" ⇒ "+n(cutoff,1)+"°")+(noise?noise.ok?" · 迷光も通る":caught?" · 迷光を検出":" · 迷光が漏れる":""),
    current&&!sig.ok?"入口での角度を大きくすると、光が側面に当たる点が入口に近づき、側面への入射角は小さくなる。θ と θc を比べよう。":
    !sig.ok?"コアの壁への入射角が小さい。光源の角度を小さくするか、クラッドの屈折率を下げよう。":noise?.ok?
    "クラッドが迷光もコア内に閉じ込めている。受光角を狭めて、どちらの光が先に漏れるか調べよう。":
    !hit?"青緑の光は右端でも屈折する。光源を微調整し、光が窓のどちら側に届くか見よう。":
    !noise?.exit?"橙色の光が上の外縁まで届いていない。クラッドや角度を変えて端の手前で届くようにしよう。":
    !caught?"橙色の光はクラッドに入ると屈折する。選んだ段でホルダーを動かし、外縁の2つ目の橙色の点に合わせよう。":"青緑の光は窓へ。橙色の光はクラッドに接した吸収板で受けた。"];
});

// In the input medium (air) n sin(i) is sin(i). At the side wall
// the conserved tangential component is sqrt(n_core² − sin²(i)).
const fiberIndex=[1.48,1.45,1.41,1.36];
const fiberGuided=(i,v)=>Math.sin(rad(i))**2<1.5**2-v**2;
const fiberBounded=(g,l,v)=>g>0&&l-g===2&&fiberGuided(g,v)&&!fiberGuided(l,v);

const powerMark=v=>(v>0?"+":"")+v+" D";
function trialMount(s,u,adapt){
  const [D,h,seen,F,N,rail]=s,add=N-F,join=rail===1;
  function change(v,i,b,p,z){
    const H=i===1?h:i===0?1:8;
    const values=i===1?[v,H,b,p,z]:adapt(v,H,b,p,z);
    return [...values,i];
  }
  const q=P=>1000/(D+P-h/2);
  for(const [j,p] of [F,N].entries()){
    const Y=56+78*j,color=rail===2*j?gold:steel;
    R(12,Y-25,52,50,j?steel:bg,color,3);
    if(j)L(38,Y-18,38,Y+18,dim,1.5);
    for(let i=-2;i<=2;i++){
      if(!j)L(22,Y+i*8,50-3*i,Y+i*8,ink,2);
      else for(const d of [-1,1])L(38+3*d,Y+7*i,38+20*d,Y+7*i-3,ink,1.1);
    }
    W(38,j?Y+33:Y-36,j?"25 cm":"2 m",color===gold?gold:ink,13);
    R(123,Y-38,42,76,"none",color,5);
    if(p)optic(144,Y,30,p<0);
    W(95,Y-16,powerMark(p),ink,13);
    C(90,Y+13,6,seen&(1<<j)?mint:steel,dim);
    if(j&&F===0&&N===0&&rail===0)u.legacy("read","手元の本を見る",()=>adapt(D,8,0,0,0),"tap");
  }
  if(join)L(69,95,166,95,ink,1,true);
  L(259,56,259,134,steel,3);
  for(let i=0;i<3;i++)C(259,56+39*i,3,dim);
  u.drag("carriage","眼球台を動かす",259,56+39*rail,(x,y)=>change(D,tick((y-56)/39,0,2),seen,F,N));
  for(const j of [0,1]){
    const x=j?282:92,num=j?8:6,value=j?add:F,step=2*(value+(j?0:3));
    const at=(i,d)=>{
      const a=rad(270*i/num-135);
      return [x+d*Math.sin(a),208-d*Math.cos(a)];
    };
    C(x,208,29,bg,dim);
    for(let i=0;i<=num;i++)L(...at(i,21),...at(i,27),i===step?gold:dim,2.2);
    L(x,208,...at(step,22),j?gold:blue,4);
    const label=j?"加入":"基準";
    W(x+75,198,label,ink,15);W(x+75,220,powerMark(value),j?gold:blue,16);
    u.drag(j?"addition":"baseRing",j?"加入リングを回す":"基準リングを回す",...at(step,24),(a,b)=>{
      if(Math.hypot(a-x,b-208)<8)return s;
      const i=tick((deg(Math.atan2(a-x,208-b))+135)*num/270,0,num);
      if(i===step)return s;
      return j?change(D,rail,seen&1,F,F+i/2):change(D,rail,0,-3+i/2,-3+i/2+add);
    });
  }
  const pass=!join&&D>=51.5&&D<=52.5&&seen===3;
  const f=join?[q(F),q(N)]:[q(rail?N:F)];
  const text=(join?"境界":rail?"近用":"遠用")+" · p = "+n(2/h,2)+" m · q = "+f.map(v=>n(v,2)).join(" / ")+" mm · "+
    "基準"+" "+powerMark(F)+" · "+"加入"+" "+powerMark(add)+" · "+"合焦の記録"+" "+[seen&1?"✓":"—",seen&2?"✓":"—"].join(" / ");
  return [pass,text,join?"眼球台が境界にあります。上下の光束は別々の領域を通ります。黒板か本の位置に動かすと、一つの焦点を記録できます。":
    pass?"どちらも鮮明です。眼の調節を変えても、動かさなくてよいのはどちらのリングでしょう。":
    D<51.5||D>52.5?"緑の区間では調節に余裕がある。調節値を変えたら、両方の距離で確かめ直そう。":
    seen&1?"基準の度数と眼の調節はそのままにします。二つの物体距離の逆数を比べ、差を下半分のレンズで補いましょう。":
    "まず基準リングで黒板に合わせます。加入リングは下半分だけに作用し、上側の合焦記録は残ります。"];
}
lab("human-eye","二重焦点眼鏡の検眼台",
 "眼の調節を緑の範囲に保ちます。基準リングは上下両方の度数を、加入リングは下側だけを変えます。眼球台を上下に動かし、同じ調節で 2 m の黒板と 25 cm の本にピントを合わせましょう。",
 "簡略化した眼の網膜までの距離は 20 mm です。調節が一定なら、近用部に加える屈折力は物体距離の逆数の差です。2 m と 25 cm では、加入度数は 4 − 0.5 = 3.5 D です。",
 [52,3,0,0,0],[["muscle",427,94],["baseRing",92,184],["addition",306,213],["carriage",259,95],["carriage",259,134]],(s,u)=>{
  const [D,h,seen,F,N,rail]=s,trial=u.final&&rail!=null,join=rail===1;
  if(u.final&&!trial)u.archive?.(null,null,null);
  const near=u.final&&h===8,y=join?95:u.final?near?134:56:94,m=near?N:F;
  const q=1000/(D+m-h/2),x=190+8*q,r=8+5*(D-51),ok=Math.abs(q-20)<.001;
  const adapt=(v,H,B,f,g)=>{
    const close=H===8,sharp=v+(close?g:f)===50+H/2;
    return [v,H,B|(sharp?(u.final?close?2:1:v===51?1:v===53?2:0):0),f,g];
  };
  const eyeY=v=>158-64*(v-51);
  for(const j of [-1,1]){
    L(190,y+j*30,224,y+j*38,red,3);L(183,y+j*31,180,y+j*22,blue,5);
    L(190,y+27*j,183,y+31*j,dim,1.5);
  }
  line(72,t=>[264+94*Math.cos(t*tau),y+46*Math.sin(t*tau)],dim,2.5);
  line(30,t=>[264+89*Math.cos(t-0.5),y+47*Math.sin(t-.5)],red,2.5);
  line(54,t=>[190+r*Math.cos(t*tau),y+31*Math.sin(t*tau)],blue,3);
  L(350,y-20,350,y+20,gold,4);
  const obj=u.final?41:17+(h-1)*15, color=ok?mint:gold;
  for(const j of [-1,1]){
    const f=join?190+8000/(D+(j<0?F:N)-h/2):x;
    const hue=join?j<0?blue:gold:color;
    P([[obj+4,y],[190,y+j*22],[f,y],[381,y-j*22*(381-f)/(f-190)]],hue,1.8);
    C(f,y,3,hue);
  }
  W(267,y-29,join?"境界":"q = "+n(q,2)+" mm",join?ink:color,14);
  groove(391,5,81,183);L(427,30,427,158,dim,3);ticks(427,30,427,158,4,13,2);
  if(u.final)L(427,62,427,126,mint,5);
  W(454,30,53,ink,14);W(454,158,51,ink,14);W(428,182,D+" D",blue,15);
  u.drag("muscle","眼の調節レバー",427,eyeY(D),(a,b)=>{
    const v=51+tick((158-b)/32,0,4)/2;
    const read=join?[v,h,D===v?seen:0,F,N]:adapt(v,h,u.final&&D!==v?0:seen,F,N);
    return trial?[...read,rail]:read;
  });
  if(trial){
    if(F===0&&N===0&&rail===0)for(const lens of [-2,-1.5,1.5,2]){
      u.legacy("plus"+lens,"補助レンズ"+" "+lens+" D",(a,b)=>
        adapt(D,h,seen,Math.hypot(a-145,b-56)<38?lens:0,Math.hypot(a-145,b-134)<38?lens:0));
    }
    return trialMount(s,u,adapt);
  }
  if(!u.final){
    R(8,133,141,9,steel,dim);ticks(17,142,137,142,8,9,2);
    R(obj-6,y-30,12,60,steel,gold);L(obj,y+30,obj,134,dim,5);
    W(85,48,"p = "+n(2/h,3)+" m",ink);
    W(85,166,"1/p = "+h/2+" D",blue);
    u.drag("chart","視標を動かして物体距離を測る",obj,y,a=>adapt(D,1+tick((a-17)/15,0,8),seen,0,0));
    for(const j of [0,1]){
      const done=seen&(1<<j),c=done?mint:dim;
      groove(13+231*j,190,218,41);C(35+231*j,210,6,c);
      W(137+231*j,210,(51+2*j)+" D   "+(done?n(j?1/3:1,3)+" m":"—"),c);
    }
  }else{
    for(const [i,power] of [F,N].entries()){
      const Y=56+i*78,active=Y===y;
      R(13,Y-25,55,50,i?steel:bg,active?gold:dim,3);
      if(i){
        for(const j of [-1,1])for(let m=0;m<5;m++)L(41+j*4,Y-14+m*7,41+j*21,Y-17+m*7,ink,1);
        L(41,Y-19,41,Y+20,dim);
      }else for(let j=0;j<4;j++)L(22,Y-15+j*10,57-j*4,Y-15+j*10,ink,2);
      if(!active)u.tap(i?"read":"far",i?"手元の本を見る":"遠い黒板を見る",41,Y,()=>adapt(D,i?8:1,seen,F,N));
      W(44,Y+35,i?"25 cm":"2 m",active?gold:dim,14);
      R(121,Y-32,48,64,"none",active?gold:dim,7);
      if(power)optic(145,Y,power<0?16:27,power<0);
      W(99,Y-16,power?(power>0?"+":"")+power:"—",ink,14);C(99,Y+16,6,seen&(1<<i)?mint:steel,dim);
    }
    R(11,192,458,41,bg,steel);
    [-2,-1.5,1.5,2].forEach((v,j)=>{
      const rack=38+j*114,on=v===F||v===N;
      C(rack,212,16,on?bg:steel,v<0?blue:gold);
      W(rack+49,212,(v>0?"+":"")+v+" D",on?dim:ink);
      u.drag("plus"+v,"補助レンズ"+" "+v+" D",on?145:rack,v===F?56:v===N?134:212,(a,b)=>{
        const upper=Math.hypot(a-145,b-56)<38,lower=Math.hypot(a-145,b-134)<38;
        const f=upper?v:F===v?0:F,g=lower?v:N===v?0:N;
        return adapt(D,h,seen&((f===F?1:0)|(g===N?2:0)),f,g);
      });
    });
  }
  const comfort=D>=51.5&&D<=52.5;
  return [u.final&&comfort&&seen===3,"p = "+n(2/h,3)+" m · P = "+D+" + ("+m+") D · q = "+n(q,2)+" mm · "+(ok?"合焦":q>20?"像が網膜の後方":"像が網膜の手前"),
    !comfort?"緑の区間では調節に余裕がある。調節値を変えたら、両方の距離で確かめ直そう。":ok?
    "緑のランプは合焦の印。眼の調節を変えずに視線を切り替え、もう片方も確かめよう。レンズはラックへ戻せる。":
    "像距離を 20 mm に合わせる。像が網膜の後方なら屈折力を大きく、手前なら小さくする。レンズはラックへ戻せる。"];
});

// A slit camera maps crossing time to the horizontal coordinate. This
// is the centre line of the moving image, with no spoke or pedal motion.
function slitCamera([f,t,shot,pan,d,w],u){
  const speed=d/10,sec=w/speed,E=8*sec/f**2,mag=[speed/2,speed/2.4];
  const shape=mag.every(g=>Math.abs(g-1)<=.1+1e-9),good=Math.abs(E-1)<=.05+1e-9;
  const set=(f,d,w,k=0)=>[f,t,k,pan,d,w];
  u.legacy("iris","絞り羽根を開閉する",(x,y)=>[fStop(x,y),t,0,0]);
  u.legacy("time","シャッターの後幕を動かす",p=>[f,tick((p-206)/13,1,16)/2,0,0]);
  u.legacy("pan","ゼッケンの残像を戻す",x=>[f,t,0,2*tick(t-(x-330)/10,0,8)]);
  u.legacy("snap","撮影",()=>[f,t,1,0],"btn");
  u.drag("aperture","絞り羽根を開閉する",105+212/f,98,(x,y)=>set(fStop(x,y),d,w));
  const tint=E<.95?"#142638":E>1.05?"#728ca0":"#275067";
  R(207,6,262,130,tint,shot?gold:dim,4);
  for(let i=0;i<16;i++)for(const y of [10,128])R(212+i*16,y,9,4,bg);
  L(207,71,469,71,dim,1.5);
  for(const [i,g] of mag.entries()){
    const y=54+55*i,x=334+(i?-1:1)*speed*6,c=i?mint:gold;
    const at=(a,b)=>[x+g*a,y+b];
    for(const j of [-1,1]){
      const [u,v]=at(j*21,0);
      C(u,v,11,"none",dim,1);
      line(36,t=>at(j*21+11*Math.cos(tau*t),11*Math.sin(tau*t)),ink,2.1);
      C(u,v,1.8,c);
    }
    P([at(-21,0),at(-10,-15),at(1,0),at(-21,0),at(11,-16),at(-10,-15)],c,2);
    P([at(21,0),at(10,-19),at(15,-22)],c,2);
    P([at(-9,-14),at(-1,-8),at(-6,2)],ink,3);
    L(...at(-9,-17),...at(2,-29),c,8);
    P([at(3,-28),at(9,-22),at(15,-22)],c,3);
    C(...at(7,-33),4.6,ink);
    W(245,y-12,i?"B · 2.4":"A · 2",ink,14);
    W(431,y-12,n(g,3)+"×",Math.abs(1-g)<=.1+1e-9?mint:ink,15);
  }
  const at=(v,r)=>[266+r*Math.sin(rad((v-22)*13.5)),185-r*Math.cos(rad((v-22)*13.5))];
  C(266,185,38,bg,dim);
  for(let i=12;i<=32;i++)L(...at(i,33),...at(i,i%2?30:26),i===d?gold:dim,2);
  L(266,185,...at(d,32),gold,4);
  C(266,185,5,steel,ink);
  W(266,229,speed+" px/ms",ink,14);
  u.drag("spool","フィルム送り車",...at(d,32),(x,y)=>{
    if(Math.hypot(x-266,y-185)<8)return [f,t,shot,pan,d,w];
    return set(f,tick(22+deg(Math.atan2(x-266,185-y))/13.5,12,32),w);
  });
  W(389,151,w+" px · "+n(sec)+" ms",ink,14);
  const edge=332+10*w;
  R(323,165,135,32,steel,dim);
  R(332,165,edge-332,32,gold);
  for(let j=0;j<=22;j++)L(332+5*j,165,332+5*j,j%2?170:174,bg);
  L(edge,159,edge,202,ink,3);
  u.drag("slit","スリットの幅を変える",edge,181,p=>set(f,d,tick((p-332)/5,2,22)/2));
  R(324,215,134,6,steel);
  R(386,212,10,12,mint);
  const pointer=391+clip(Math.log2(E)*68,-67,67);
  L(pointer,207,pointer,229,good?mint:gold,3.5);
  R(174,200,34,27,shot?mint:steel,ink,4);
  u.tap("develop","現像する",191,214,()=>set(f,d,w,1));
  return [!!shot&&shape&&good,(shot?"現像済み":"試写")+" · f/"+f+" · "+speed+" px/ms · "+w+" px · "+
    n(sec)+" ms · E = "+n(E,3)+"× · A/B "+mag.map(v=>n(v,3)).join(" / "),
    !shape?"灰色の円は元の車輪です。二台は速さが違います。どの送り速度なら、どちらの車輪の幅も元の幅との差が 1 割以内になるでしょう。":
    !good?"フィルムが速いほど各点がスリットを通る時間は短くなります。送り車を固定し、スリットの幅か絞りを変えて露光計の針を緑の帯に合わせましょう。":
    !shot?"どちらの車輪も範囲内で、露光も適切です。現像ボタンで記録します。":"同じフィルム上で一方の車輪は少し幅広く、もう一方は少し細くなります。ゴールの順序はフィルム上の時間の位置で読み取ります。"];
}
function fStop(x,y){
  const r=Math.hypot(x-105,y-98);
  return [2.5,2.8,4,5.6,8,11].reduce((a,b)=>Math.abs(r-212/a)<Math.abs(r-212/b)?a:b);
}
lab("camera-exposure","ゴール写真のゆがんだ車輪",
 "ゴールカメラで同じフィルムに二台を記録します。像の速さは 2 と 2.4 px/ms です。送り車を回して両方の横倍率を 0.90〜1.10 にし、スリットと絞りで露光量を 1 倍の ±5% 以内に合わせて現像します。",
 "カメラはゴールライン上の細い部分だけを撮ります。横倍率はフィルムの速さを像の速さで割った値、フィルム上の一点の露光時間はスリット幅を送り速度で割った値です。車輪が横に伸びたらフィルムの方が速く、縦の長さは変わりません。",
 [8,8,0,0],[["spool",266,153],["slit",377,181],["aperture",158,98],["develop"]],(s,u)=>{
  const [f,t,k,pan]=s;
  const E=t*8/f**2,dx=2*t-pan,b=Math.abs(dx),exposed=Math.abs(E-1)<=.05;
  const radius=212/f,colors=E<.95?["#27465e","#1c344b","#152639",dim]:E>1.05?["#f2f8ff","#c2d7df","#98baca",steel]:["#719abb","#3e6d83","#22506b",ink];
  C(105,98,91,bg,dim);
  for(let i=0;i<9;i++){
    const a=tau*i/9,b=tau*(i+1)/9,at=(r,t)=>[105+r*Math.cos(t),98+r*Math.sin(t)];
    P([at(radius,a),at(radius,b),at(89,b+.36),at(89,a+.36)],dim,1.3,steel,true);
  }
  C(105,98,radius,bg,blue);rim(105,98,89,0,tau,54,dim,6);W(105,213,"f/"+f);
  if(s.length>4)return slitCamera(s,u);
  if(u.final){
    u.archive?.(null,null,null);
    u.drag("iris","絞り羽根を開閉する",105+radius,98,(p,q)=>[fStop(p,q),t,0,pan]);
  }
  // Each image pixel spans five board units. The camera pans at constant
  // speed for one exposure, so near and far subjects leave different trails.
  R(201,18,264,143,colors[0],k?gold:dim);
  const ridge=[[203,62],[239,43],[269,65],[309,42],[355,69],[414,40],[463,55],[463,117],[203,117]];
  P(ridge,colors[1],1,colors[1],true);
  P([[203,74],[235,67],[285,89],[381,78],[416,63],[463,75],[463,111],[203,111]],colors[2],1,colors[2],true);
  R(203,91,260,25,colors[0],"none",0);R(203,119,260,40,colors[1],"none",0);
  for(let j=0;j<=5;j++)L(211+40*j,96+j%3*5,233+40*j,96+j%3*5,colors[3],1);
  L(202,107,464,107,gold,3);L(203,121,464,121,steel,4);
  for(let x=219;x<460;x+=52){
    L(Math.max(204,x-5*pan),112,x,112,"#ffe3ab63",18);
    L(x,104,x,124,gold,3);if(pan&&x-5*pan>205)L(x-5*pan,104,x-5*pan,124,colors[3],2);
  }
  const rider=(x,ghost)=>{
    const c=ghost?"#f8e7c526":colors[3],body=ghost?"#ff935a32":E>1.05?red:gold;
    for(const j of [-1,1]){
      const X=x+j*26;
      C(X,134,15,"none",ghost?c:bg,3);
      if(!ghost){C(X,134,12,"none",dim,1);C(X,134,2,gold);}
    }
    P([[x-26,134],[x-11,113],[x,134],[x+16,111],[x-11,113],[x-26,134],[x,134]],c,2);
    P([[x+26,134],[x+14,106],[x+20,102]],c,2);
    P([[x-11,111],[x+5,119],[x-2,136]],c,4);
    L(x-11,111,x+3,84,body,13);
    P([[x+3,86],[x+10,101],[x+20,102]],body,4);
    C(x+8,77,7,ghost?c:ink);L(x,73,x+16,71,body,6);
    R(x-11,83,20,24,ghost?"#141f3060":bg,"none",1);
    P([[x-6,88],[x+4,88],[x-3,102]],ghost?c:ink,3);
  };
  if(b)for(let j=1;j<=Math.min(12,b);j++)rider(330+5*dx*j/Math.min(12,b),true);
  rider(330,false);
  if(b)L(329,96,329+5*dx,96,"#f5f0df65",8);
  L(330,26,330,61,ink,1.5,true);
  L(330,39,330+5*dx,39,gold,3);C(330+5*dx,39,5,ink);
  if(u.final)u.drag("pan","ゼッケンの残像を戻す",330+5*dx,39,x=>[f,t,0,2*tick(t-(x-330)/10,0,8)]);
  gauge(206,172,230,E/2,exposed?mint:gold);L(321,164,321,185,ink,2);
  const edge=206+26*t;
  R(183,195,23,32,steel,dim);R(206,195,26*t,32,gold);R(edge,195,453-edge,32,steel,dim);
  for(let i=0;i<=16;i++)L(206+13*i,195,206+13*i,i%2?200:205,bg);
  L(edge,190,edge,232,ink,3);
  u.drag("time","シャッターの後幕を動かす",edge,211,p=>[f,tick((p-206)/13,1,16)/2,0,pan]);
  u.btn("snap","撮影",()=>[f,t,1,pan]);
  return [!!k&&exposed&&b<=2&&pan>=6&&pan<=10,"f/"+f+" · "+t+" ms · E = "+n(E)+"× · "+b+" px / "+pan+" px",
    pan<6||pan>10?"斜面と柵は画面内で後ろに動く。読み値の最後の二つは、ゼッケンと背景のぶれ。残像マーカーを動かして背景の移動量を目標範囲に入れよう。":
    b>2?"背景の移動量は変えずに露光時間を変え、自転車の移動量を補正量に近づけよう。":
    !exposed?"ゼッケンも背景もぶれが条件に合っている。絞りだけを変えれば、二つの移動量はそのままで露光量を調節できる。":"露光量と二つのぶれが条件に合っている。シャッターを切って写真を残そう。"];
});

// Heights and offsets are millimetres, axial positions are centimetres.
// Positive v points down the target, positive w points towards the viewer.
// Decenter adds the same slope to both edge rays, leaving their spacing.
kit.studio.relay=function([f,g,d,,,,v,w]){
  const ratio=1-d/f,slope=-1/f-ratio/g,H=t=>ratio+slope*(t-d);
  const at=(t,j)=>[j*H(t)+v*(t-d)/g,w*(t-d)/g];
  const hole=(t,j)=>[3*j-.1*(t-10),(t-10)/15];
  const err=(t,j)=>{
    const [a,b]=at(t,j),[x,y]=hole(t,j);
    return Math.hypot(a-x,b-y);
  };
  return {ratio,H,at,hole,miss:t=>Math.max(err(t,-1),err(t,1))};
};
function relayTargets(s,u){
  const [f,g,d,z,lo,hi,v,w]=s,{ratio,H,at,hole,miss}=kit.studio.relay(s);
  const pass=miss(25)<=.15&&miss(35)<=.15;
  const X=t=>37+8*t,Y=y=>83+6*y,swap=g===20?10:g+5;
  const x=X(d),y=Y(v);
  const dot=(a,b,j,c,filled)=>{
    if(j<0)P([[a,b-5],[a+5,b+4],[a-5,b+4]],c,1.6,filled?c:"none",true);
    else C(a,b,5,filled?c:"none",c,1.6);
  };
  L(8,83,318,83,dim,1,true);
  R(22,165,180,10,steel,dim);
  ticks(37,177,197,177,20,9);
  for(let i=0;i<=20;i+=5)W(X(i),196,i+"",dim,14);
  L(37,109,37,165,dim,4);L(x,y+43,x,165,dim,4);
  optic(37,83,25,f<0);optic(x,y,43);
  W(42,14,(f>0?"+":"")+f+" cm",blue,14);W(x,14,"+"+g+" cm",blue,14);
  W(235,14,"d = "+d+" cm",ink,15);
  R(x-13,163,26,15,steel,dim,3);
  for(const t of [25,35]){
    const p=X(t);
    L(p,24,p,145,steel,5);
    W(p,154,t+"",dim,14);
    const b=t===25?60:178;
    R(330,b-54,143,108,bg,steel,6);
    W(358,b-36,t+" cm",ink,13);
    W(357,b+35,n(miss(t),2)+" mm",miss(t)<=.15?mint:gold,12);
    for(const d of [-2,-1,0,1,2]){
      L(388,b+10*d,462,b+10*d,steel,d?1:1.6);
      L(425+10*d,b-41,425+10*d,b+41,steel,d?1:1.6);
    }
    for(const j of [-1,1]){
      const [a,h]=at(t,j),[y,z]=hole(t,j),c=j<0?mint:gold;
      dot(425+5*h,b+5*a,j,c,true);
      dot(425+5*z,b+5*y,j,ink,false);
      dot(p,Y(a),j,c,true);
    }
  }
  for(const j of [-1,1]){
    const c=j<0?mint:gold;
    P([[8,Y(j)],[37,Y(j)],[x,Y(j*ratio)],[X(35),Y(at(35,j)[0])]],c,2.3);
    dot(13,Y(j),j,c,true);
  }
  R(212,148,80,84,bg,steel);
  for(let i=-4;i<=4;i++){
    L(220,190+8*i,284,190+8*i,steel,i?1:2);
    L(252+8*i,158,252+8*i,222,steel,i?1:2);
  }
  L(220,190+16*v,284,190+16*v,gold,2);
  L(252+16*w,158,252+16*w,222,gold,2);
  C(252+16*w,190+16*v,5,mint);
  W(101,221,"D/D₀   "+[25,35].map(t=>n(Math.abs(H(t)))+"×").join(" · "),ink,15);
  u.tap("polarity","前のレンズを交換",37,83,()=>put(s,0,-f));
  u.tap("turret","後ろのレンズを交換",x,y,()=>put(s,1,swap));
  u.drag("distance","後ろのレンズ台を移動",x,169,p=>put(s,2,tick((p-37)/8,8,17)));
  u.drag("cross","十字台を微調整",252+16*w,190+16*v,(p,q)=>
    [f,g,d,z,lo,hi,tick((q-190)/8,-4,4)/2,tick((p-252)/8,-4,4)/2]);
  u.legacy("front","前のレンズの凹凸を切り替える",()=>[-f,g,d,z,z,z],"tap");
  u.legacy("rear","後ろのレンズの焦点距離を変える",()=>[f,swap,d,z,z,z],"tap");
  u.legacy("mount","後ろのレンズ台",x=>{
    const a=tick((x-80)/10,6,22);
    return a===d?s.slice(0,6):[f,g,a,z,z,z];
  });
  u.legacyTrace("screen","スクリーンを動かして幅を比べる",80+10*z,190,points=>{
    const scan=points.map(([p])=>tick((p-80)/10,26,36));
    return [f,g,d,scan.at(-1),Math.min(lo,...scan),Math.max(hi,...scan)];
  });
  return [pass,"f₁ / f₂ = "+f+" / "+g+" cm · d = "+d+" cm · "+"高さ"+" "+(-v)+" mm · "+"深さ"+" "+w+" mm · "+
    "ずれ"+" "+n(miss(25))+" / "+n(miss(35))+" mm",pass?"両方の標的が合いました。十字台だけを動かすと、どの量が変わらないでしょうか。":
    H(25)<0?"二つの印が上下逆です。どのレンズで光線が途中で交差しましたか。":
    Math.abs(H(25)-3)+Math.abs(H(35)-3)>1e-7?"まず二枚の光点間隔を比べましょう。間隔が変わるならレンズ間隔を調整します。両方とも広すぎるか狭すぎるなら後ろのレンズを替えてみましょう。":
    "光点の相対位置は合っています。右の二図は標的を正面から見たものです。十字台を白い印の方向に動かして、どちらが大きく動くか見てみましょう。"];
}
lab("lens-combination","上下を保つビームエキスパンダー",
 "二枚の透明な標的は 25 cm と 35 cm にあります。前後のレンズを選んで間隔を変え、▲ を ● の上に保ったまま光束を 3 倍にします。十字台で後ろのレンズの高さと奥行きを調整し、両方の標的で四つの光点を同じ形の印から 0.15 mm 以内に合わせましょう。",
 "凹レンズと凸レンズの焦点が一致すると、両端の光線は平行に出て、上下も入れ替わりません。後ろのレンズを面に沿ってずらすと、両方の光線が同じだけ向きを変えます。近くと遠くの標的で幅と方向を確かめます。",
 [5,10,10,26,26,26],[["polarity"],["turret"],["distance",117,169],["cross",268,166]],(state,u)=>{
  if(state.length>6)return relayTargets(state,u);
  if(u.final)u.archive?.(null,null,null);
  const [f,g,d,z,lo,hi]=state;
  // Relative height and slope for an initially parallel paraxial ray.
  const q=1-d/f,m=-1/f-q/g,H=t=>q+(t-d)*m,X=t=>80+10*t;
  const x=X(d),s=X(z),span=hi-lo,parallel=Math.abs(m)<1e-8;
  const tag=(p,y,j)=>{
    if(j<0)P([[p,y-6],[p+6,y+4],[p-6,y+4]],mint,1,mint,true);
    else C(p,y,5,gold);
  };
  R(13,78,45,54,steel,dim);for(let i=0;i<4;i++)L(18+i*5,81,18+i*5,129,bg,2);
  L(39,105,458,105,dim,1,true);
  R(60,185,400,10,steel,dim);ticks(80,197,440,197,36,12);
  W(32,218,"cm",dim,15);
  for(let i=0;i<=35;i+=5)W(X(i),221,i+"",i>=25?blue:ink,15);
  for(const [p,F,h] of [[80,f,33],[x,g,68]]){
    L(p,105+h,p,185,dim,5);R(p-14,182,28,13,steel,dim);
    const face=(a,j)=>[p+j*(F<0?2+6*a*a:1+10*(1-a*a)*10/F),105+a*h];
    const points=Array.from({length:21},(_,i)=>i/10-1);
    P([...points.map(v=>face(v,1)),...points.reverse().map(v=>face(v,-1))],blue,1.4,steel,true);
    W(p,16,(F>0?"+":"−")+Math.abs(F)+" cm",blue,15);
  }
  W(397,16,"D/D₀ = "+n(Math.abs(H(z)))+"×",ink,15);
  if(span){
    L(X(lo),202,X(hi),202,mint,3);
    for(const t of [lo,hi])if(t!==z){
      L(X(t),31,X(t),177,blue,1.6,true);
      for(const j of [-1,1])C(X(t),105+j*12*H(t),6,"none",ink,1.7);
    }
  }
  R(s-5,31,10,147,steel,blue,2);L(s,176,s,187,dim,5);
  for(let j=-5;j<=5;j++)L(s+2,105+12*j,s+(j?6:10),105+12*j,ink,1.3);
  for(const j of [-1,1]){
    const c=j<0?mint:gold,Y=v=>105+j*12*v;
    R(41,Y(1)-7,17,14,bg,dim,2);tag(49,Y(1),j);
    if(f<0)L(X(f),105,80,Y(1),c,1.6,true);
    P([[56,Y(1)],[80,Y(1)],[x,Y(q)],[s,Y(H(z))]],c,2.6);
    const ray=t=>[x+t*(s-x),Y(q+t*(H(z)-q))];
    A(...ray(.36),...ray(.56),c,2);
    tag(s,Y(H(z)),j);
  }
  if(f<0)C(X(f),105,3,ink);
  // The screen remembers its scanned interval only while both optics stay put.
  const change=(a,b,c)=>a===f&&b===g&&c===d?[f,g,d,z,lo,hi]:[a,b,c,z,z,z];
  if(u.final){
    u.tap("front","前のレンズの凹凸を切り替える",80,105,()=>change(-f,g,d));
    u.tap("rear","後ろのレンズの焦点距離を変える",x,105,()=>change(f,g===20?10:g+5,d));
  }
  u.drag("mount","後ろのレンズ台",x,190,p=>change(f,g,tick((p-80)/10,6,22)));
  u.trace("screen","スクリーンを動かして幅を比べる",s,190,points=>{
    const scan=points.map(([p])=>tick((p-80)/10,26,36));
    return [f,g,d,scan.at(-1),Math.min(lo,...scan),Math.max(hi,...scan)];
  });
  const reading=t=>(Math.abs(H(t))<1e-8?"▲=●":H(t)>0?"▲/●":"●/▲")+" "+n(Math.abs(H(t)))+"×";
  return [parallel&&Math.abs(q-3)<1e-8&&span>=8,
    "f₁ / f₂ = "+f+" / "+g+" cm · d = "+d+" cm · z = "+z+" cm · Δz = "+span+" cm · "+reading(lo)+(hi===lo?"":" → "+reading(hi)),
    !parallel?"出射光はまだ傾いている。スクリーンを動かし、近くと遠くで光点の間隔と並びを比べよう。":q<0?"光束の両端の光線が交わる位置を探そう。前をどんなレンズにすれば交わらずに済む？":q!==3?"2枚の焦点距離の絶対値と、光束の幅が何倍になったかを比べよう。":"レンズや間隔を変えると記録が消える。青い目盛りに沿って 8 cm 以上動かそう。"];
});

lab("photometry-inverse-square","二枚の絵を一灯で照らす",
 "つり線に沿って、左の絵が先ほどより暗くなる低い位置までランプを下げ、左の絵が最も明るくなる目盛りに戻そう。次に右の画架を回し、画面の中心を通る法線をランプに向けて、両方の照度の差を見よう。",
 "水平な面の照度には入射角の余弦が掛かる。右の絵の中心を動かさずに光源に正対させると、角度と距離の影響を分けて見られる。",
 [-1,3,2,2],[["scan",175,180,175,145],["easel",290,143]],([a,h,lo,hi,tilt],u)=>{
  if(u.final&&tilt!=null){
    const lux=t=>500*t/Math.hypot(1.5,t)**3,r=Math.hypot(1.5,h),b=rad(tilt),s=Math.sin(b),c=Math.cos(b);
    // Keep the same world scale and pivot as in the horizontal trial.
    // The bulb radius is 0.2 m; the alignment check uses that distance.
    const E=lux(h),F=500*(1.5*s+h*c)/r**3,y=200-50*h;
    const ref=lux(u.prior[0][1]),low=lux(lo)<ref&&lo<u.prior[0][1],peak=E>=lux(h-.1)&&E>=lux(h+.1);
    const aim=Math.abs(75*c-50*h*s)<=10;
    R(23,5,296,7,steel,dim);R(23,12,8,196,steel,dim);
    R(161,5,28,10,dim);ticks(45,25,45,185,32,11);L(31,y,49,y,gold,3);
    L(175,12,175,y,dim);L(100,200,175,y,gold);L(250,200,175,y,gold);
    L(100,122,100,200,dim,1.4,true);
    const length=Math.min(50*r,182/c);
    L(250,200,250-length*s,200-length*c,violet,2,true);
    for(const [p,v,dx,dy] of [[100,E,1,0],[250,F,c,-s]]){
      L(p,200,p,215,dim,5);R(p-13,212,26,5,dim);
      L(p-30*dx,200-30*dy,p+30*dx,200+30*dy,blue,9);
      for(let i=-2;i<=2;i++)L(p+(11*i-4)*dx,200+(11*i-4)*dy,p+(11*i+4)*dx,200+(11*i+4)*dy,[mint,gold,ink,violet,steel][i+2],4);
      collar(p,200,gold,5);W(p===100?p:295,228,n(v,1)+" lx",ink);
    }
    rim(250,200,70,-rad(80),0,16,dim,4);
    const X=250+70*c,Y=200-70*s;
    L(250+30*c,200-30*s,X,Y,dim,4);C(X,Y,7,violet);
    C(175,y,10,gold,ink);
    L(336,200,458,200,dim);L(336,28,336,200,dim);
    ticks(336,200,455,200,7,7,2);ticks(336,200,336,38,9,-8,3);
    W(385,17,"E₁ (lx)");W(402,219,"h (m)");
    L(336,200-1.8*ref,458,200-1.8*ref,dim,1.5,true);
    for(let i=3;i<=35;i++){
      const t=i/10;
      if(t>=lo&&t<=hi)C(336+i*3.4,200-1.8*lux(t),2,mint);
    }
    C(336+34*h,200-1.8*E,5,gold);
    u.trace("scan","つり線に沿って左の照度を測る",175,y,pts=>{
      const onRail=([x,y])=>Math.abs(x-175)<=48&&y>=8&&y<=211;
      if(!onRail(pts.at(-1)))return [a,h,lo,hi,tilt];
      const z=pts.filter(onRail).map(([x,y])=>tick((200-y)/5,3,35)/10);
      return [0,z.at(-1),Math.min(lo,...z),Math.max(hi,...z),tilt];
    });
    u.drag("easel","右の画架を回す",X,Y,(x,y)=>{
      const d=Math.hypot(x-250,y-200);
      if(d<27||d>98||x<237||y>220)return [a,h,lo,hi,tilt];
      return [0,h,lo,hi,5*tick(deg(Math.atan2(200-y,x-250))/5,0,16)];
    },tilt+"°");
    return [low&&peak&&aim,"h = "+h+" m · "+tilt+"° · E = "+n(E,2)+", "+n(F,2)+" lx",!low?"グラフの横の破線は先ほどの照度。ランプをさらに下げ、ピークの反対側でそれより暗くなる位置を探そう。":!peak?"まず左の絵に注目し、曲線の頂点付近で上下1目盛りずつの照度を比べよう。":"円弧に沿って右の絵を回そう。破線は絵の面に垂直だ。入射光と重なると、絵の中心の照度はどう変わる？"];
  }
  if(u.final)u.archive?.("水平位置を固定した。つり線に沿って高さを変え、先ほどより暗くなる低い位置まで測り、両方の絵が最も明るくなる目盛りに戻そう。右のグラフには測った照度が残る。","照度は距離の2乗に反比例し、入射角の余弦も掛かる。対称に置くと二つの角度と距離がそろう。",null);
  const x=175+50*a,y=200-50*h,lux=t=>500*t/Math.hypot(1.5,t)**3;
  R(22,7,304,8,steel,dim);R(23,14,8,192,steel,dim);R(318,14,8,192,steel,dim);
  R(x-12,5,24,12,dim);ticks(32,25,32,185,32,11);
  L(22,200,328,200,dim);C(x,y,11,gold,ink);L(x,10,x,y-13,dim);
  const E=[-1.5,1.5].map(j=>{
    const p=175+50*j,v=500*h/Math.hypot(a-j,h)**3;
    R(p-50,191,100,9,steel,blue);
    for(let i=0;i<6;i++)R(p-44+15*i,193,10,5,[blue,violet,dim,gold][i%4]);
    C(p,200,5,dim);
    L(x,y,p,200,gold);L(p,134,p,200,dim,1,true);
    W(p,218,n(v,1)+" lx",ink);
    return v;
  });
  if(u.final){
    L(336,200,458,200,dim);L(336,28,336,200,dim);
    ticks(336,200,455,200,7,7,2);ticks(336,200,336,38,9,-8,3);
    W(385,17,"E (lx)");W(402,219,"h (m)");
    for(let i=3;i<=35;i++){
      const t=i/10;
      if(t>=lo&&t<=hi)C(336+i*3.4,200-1.8*lux(t),2,mint);
    }
    C(336+34*h,200-1.8*lux(h),5,gold);
    u.trace("lamp","つり線に沿って照度を測る",x,y,pts=>{
      const z=pts.map(([x,y])=>tick((200-y)/5,3,35)/10);
      return [0,z.at(-1),Math.min(lo,...z),Math.max(hi,...z)];
    });
  }else{
    const position=(p,q)=>[tick((p-175)/25,-5,5)/2,tick((200-q)/5,3,35)/10,lo,hi];
    u.drag("position","つり下げ照明の位置",x,y,(p,q)=>[...position(p,q),0],a+" / "+h+" m");
    u.legacy("lamp","つり下げ照明の位置",position);
  }
  return [!a&&lo<=.5&&h===1.1,"x = "+a+" m · h = "+h+" m · E = "+E.map(v=>n(v,2)).join(", ")+" lx",lo>.5?"照度が元の 64 lx を下回るまで下げて、曲線の向きを見よう。":"グラフの山頂付近で 0.1 m ごとに値を比べよう。"];
});

// A common entrance slit illuminates both colours. The exit point, not
// just the colour of the emerging ray, depends on its angle in the glass.
kit.studio.spectrum=function(s){
  const [i,lo,hi,a,b]=s.slice(9);
  const left=143,y=30+37*Math.sqrt(3);
  const source=(j,r)=>[left-r*Math.cos(rad(j-30)),y+r*Math.sin(rad(j-30))];
  const channels=[1.5,1.54].map((glass,j)=>{
    const r=t=>Math.asin(Math.sin(rad(t))/glass);
    const exit=t=>deg(Math.asin(glass*Math.sin(rad(60)-r(t))));
    const delta=t=>t+exit(t)-60;
    const slope=Math.tan(rad(30)-r(i)),x=180+37*(Math.sqrt(3)+slope)/(Math.sqrt(3)-slope);
    const edge=y+(x-left)*slope,out=rad(exit(i)-30);
    const minimum=deg(Math.asin(glass/2));
    const bottom=delta(minimum);
    const swept=lo<minimum&&hi>minimum&&Math.min(delta(lo),delta(hi))>=bottom+.25;
    const setting=j?b:a,zero=j?395:358;
    const range=t=>201-5*(10*t-zero);
    const pos=t=>336+92*j+1.85*(t-50);
    const trace=[];
    for(let h=2*lo;h<=2*hi;h++){
      const level=range(delta(h/2));
      if(level>=51&&level<=201)trace.push([pos(h/2),level]);
    }
    const beam=[[left,y],[x,edge],[x+64*Math.cos(out),edge+64*Math.sin(out)]];
    return {j,swept,setting,zero,trace,beam,
      d:delta(i),level:range(delta(i)),wire:range(setting/10),
      ok:swept&&Math.abs(setting/10-bottom)<=.06,
      measured:2*Math.sin(rad(60+setting/10)/2)};
  });
  return {channels,i,lo,hi,source};
};
function spectrograph(s,u){
  const {channels,i,lo,hi,source}=kit.studio.spectrum(s);
  const point=source(i,112);
  R(103,161,155,11,steel,dim);
  P([[180,30],[104,162],[256,162]],blue,2,steel,true);
  W(180,143,"60°",ink,15);
  L(143,94,...point,ink,2.8);
  L(...source(i,76),...point,dim,15);
  line(36,t=>source(32+36*t,120),steel,2);
  for(let t=32;t<=68;t+=2)L(...source(t,120),...source(t,t%4?125:129),dim,1.8);
  W(170,13,"i = "+i+"°",ink,16);
  u.trace("swing","入射筒を動かす",...point,path=>{
    const sweep=path.filter(([x,y])=>x<111&&y>=70).map(([x,y])=>tick(30+deg(Math.atan2(y-source(32,0)[1],143-x)),32,68));
    if(!sweep.length)return s;
    return [...s.slice(0,9),sweep.at(-1),Math.min(lo,...sweep),Math.max(hi,...sweep),s[12],s[13]];
  });
  for(const {j,swept,d,zero,setting,beam,level,wire,trace} of channels){
    const x=336+92*j,c=j?violet:gold;
    P(beam,c,2.5);
    C(...beam[1],3,c);
    W(78+j*126,191,(j?"紫":"黄")+" "+n(d,2)+"°",c,15);
    W(78+j*126,216,swept?"折り返し確認":"折り返し未確認",swept?mint:dim,14);
    R(x-42,40,84,170,bg,steel,5);
    for(let t=0;t<=30;t+=2)L(x-39,201-5*t,x-(t%10?33:27),201-5*t,dim,1);
    if(trace.length>1)P(trace,c,2.4);
    for(let t=0;t<trace.length;t+=6)C(...trace[t],2.2,c);
    if(level>=51&&level<=201)L(x-35,level,x+35,level,c,3);
    else A(x,69,x,49,c,2);
    L(x-35,wire,x+34,wire,ink,1.5,true);
    C(x+28,wire,4,ink);
    W(x,20,(j?"B":"A")+" · "+n(setting/10,1)+"°",c,15);
    W(x,226,"n "+n(channels[j].measured,3),ink,14);
    u.drag(j?"violetWire":"goldWire",j?"紫の指標線":"黄色の指標線",x+28,wire,(p,q)=>put(s,12+j,zero+tick((201-q)/5,0,30)));
  }
  const done=channels.every(c=>c.ok),count=channels.filter(c=>c.swept).length;
  return [done,"i = "+i+"° · "+lo+"–"+hi+"° · "+"指標線"+" "+s[12]/10+"° / "+s[13]/10+"° · n = "+
    channels.map(c=>n(c.measured,3)).join(" / ")+" · Δn = "+n(channels[1].measured-channels[0].measured,3),
    done?"二つの最小偏角を読み取りました。筒を少し動かすとどちらの線が先に向きを変えますか。":
    count===0?"左の筒を動かして二つの窓の輝線を観察します。値が減った後に増える所が折り返しです。細い線は走査した範囲です。":
    count===1?"一方が先に折り返しました。同じ方向に動かし続け、もう一方も最小点を離れるようにします。両側の軌跡を残します。":
    "二つの窓の角度範囲は異なります。白い二本の指標線を色の軌跡の一番下に合わせましょう。動く輝線を追う必要はありません。"];
}
lab("prism-spectrometer","分光計の折り返し点",
 "入射筒を動かして黄と紫のスペクトル線を両方とも折り返します。両端の偏角はそれぞれ最小値より 0.25° 以上大きくします。二本の指標線を各最小点に 0.06° 以内で合わせましょう。",
 "プリズムの頂角は 60° です。入射角と出射角が等しいときに偏角は最小です。二色の屈折率をそれぞれ n = 2 sin[(60° + δmin)/2] で求めて差を取ります。折り返す入射角は色ごとに違います。",
 [42,1,0,0,42,42,0,0,0],[["swing",33,117],["goldWire",364,131],["violetWire",456,141]],(s,u)=>{
  const [i,g,a,b,lo,hi,uv,v,seen]=s;
  const glass=uv?1.54:1.5,ref=1.42+g*.04+uv*v*.02,lineColor=uv?violet:gold;
  const emerge=j=>deg(Math.asin(glass*Math.sin(rad(60)-Math.asin(Math.sin(rad(j))/glass))));
  if(s.length>9){
    u.legacy("color","紫に切り替える",()=>[i,g,a,b,i,i,1-uv,v,seen],"tap");
    u.legacy("incidence","入射アームを回す",x=>set(32+2*tick((x-30)/15,0,18),g,v));
    u.legacy("scale","望遠鏡の屈折率目盛り",x=>set(i,tick((x-331)/30,0,4),v));
    return spectrograph(s,u);
  }
  if(u.final)u.archive?.(null,null,null);
  const e=emerge(i),d=i+e-60,alpha=u.final?2*deg(Math.asin(ref/2))-60:40;
  const r=deg(Math.asin(Math.sin(rad(i))/glass)),t=Math.tan(rad(30-r));
  const x=190+64/(Math.sqrt(3)-t),l=190-64/(Math.sqrt(3)+t);
  const y=100+t*(x-190),z=100+t*(l-190),p=l-103*Math.cos(rad(i-30)),q=z+103*Math.sin(rad(i-30));
  const h=x+90*Math.cos(rad(alpha+30-i)),m=y+90*Math.sin(rad(alpha+30-i));
  R(112,163,156,9,steel,dim);R(176,172,28,7,dim);
  for(const [u,v] of [[p,q],[h,m]])L(u,v,190,100,steel,5);
  P([[190,36],[116.1,164],[263.9,164]],dim,2,steel,true);
  L(190,36,190,164,dim,1,true);
  L(l-22*Math.cos(rad(30)),z-11,l+22*Math.cos(rad(30)),z+11,dim,1.5,true);
  L(x-22*Math.cos(rad(30)),y+11,x+22*Math.cos(rad(30)),y-11,dim,1.5,true);
  L(x,y,h,m,blue,2,true);L(h,m,x+(h-x)*.69,y+(m-y)*.69,blue,14);
  L(p,q,l+(p-l)*.72,z+(q-z)*.72,dim,15);
  P([[p,q],[l,z],[x,y],[x+94*Math.cos(rad(e-30)),y+94*Math.sin(rad(e-30))]],lineColor,2.6);
  W(190,143,"60°",ink);
  // The trace is developed only along angles swept by the source arm.
  const X=j=>17+(j-32)*3.4,Y=j=>uv?72-(j+emerge(j)-100)*3:72-(j+emerge(j)-97)*6;
  L(17,25,17,73,dim,1.5);L(17,73,139,73,dim,1.5);W(27,13,"δ",ink,14);W(145,73,"i",ink,14);
  if(!uv)L(17,54,139,54,dim,1,true);
  if(lo<hi)line(48,t=>[X(lo+t*(hi-lo)),Y(lo+t*(hi-lo))],lineColor,2.5);
  if(!uv)for(const j of [a,b])if(j)C(X(j),Y(j),4,blue);
  C(X(i),Y(i),4,lineColor,bg);W(183,17,"i = "+i+"°",mint);
  W(285,17,"e = "+n(e,1)+"°",ink);
  if(!u.final)W(270,49,(a||"—")+"°  ↔  "+(b||"—")+"°",blue,14);
  else{
    C(244,44,6,seen&1?gold:steel,gold);C(244,64,6,seen&2?violet:steel,violet);
    W(297,44,seen&1?"n = "+n(1.42+g*.04):"n = —",gold,14);
    W(297,64,seen&2?"Δn = "+n(.02*v):"Δn = —",violet,14);
    u.tap("color",uv?"黄に戻す":"紫に切り替える",p,q,()=>[i,g,a,b,i,i,1-uv,v,seen]);
  }
  C(404,93,54,steel,dim);C(404,93,47,bg,blue);
  R(365,89,78,8,mint,"none",0);L(404,52,404,134,dim,1);
  for(let j=-4;j<=4;j++)L(398,93+j*8,410,93+j*8,ink,1);
  const off=d-alpha,y0=93+clip(off*8,-39,39);
  if(Math.abs(off)<=5)L(404-Math.sqrt(43**2-(y0-93)**2),y0,404+Math.sqrt(43**2-(y0-93)**2),y0,lineColor,3);
  else A(404,93+Math.sign(off)*21,404,y0,lineColor,3);
  W(404,18,"δ = "+n(d,2)+"°",lineColor);W(404,162,"α = "+n(alpha,2)+"°",blue);
  rail(30,203,270,(i-32)/36,18);
  W(30,227,"32°",dim,15);W(300,227,"68°",dim,15);
  function set(j,k,w){
    const e=emerge(j),found=!u.final&&Math.abs(j+e-100)<=.5;
    const n=1.42+k*.04+uv*w*.02,aligned=Math.abs(j+e-2*deg(Math.asin(n/2)))<=.5;
    const held=k!==g?0:w!==v?seen&1:seen;
    const recorded=u.final&&aligned&&Math.abs(j-e)<=2&&(uv===0||(held&1))?held|(uv?2:1):held;
    return [j,k,found&&j<e?j:a,found&&j>e?j:b,Math.min(j,lo),Math.max(j,hi),uv,w,recorded];
  }
  u.drag("incidence","入射アームを回す",30+(i-32)*7.5,203,x=>{
    return set(32+2*tick((x-30)/15,0,18),g,v);
  });
  if(!u.final){
    W(392,209,"α = 40°",blue);
  }else{
    const k=uv?v:g;
    rail(331,203,120,k/4,4);W(391,227,uv?"Δn = "+n(.02*v):"n = "+n(ref),lineColor);
    u.drag("scale",uv?"望遠鏡の差分目盛り":"望遠鏡の屈折率目盛り",331+30*k,203,x=>{
      const s=tick((x-331)/30,0,4);
      return set(i,uv?g:s,uv?s:v);
    });
  }
  return [seen===3,(uv?"紫 ":"黄 ")+"i = "+i+"° · e = "+n(e,1)+"° · δ = "+n(d,2)+"° · α = "+n(alpha,2)+"°"+(u.final?(uv?" · Δn = "+n(.02*v):" · n = "+n(ref)):""),
    uv&&!(seen&1)?"紫の差分目盛りは黄を基準にする。先に黄に戻し、輝線が折り返す位置で中心に合わせよう。":
    !uv&&seen&1?"黄を記録した。左の光源を押そう。紫は別の目盛りで折り返すかもしれない。差分目盛りの基準は先ほどの n。":
    Math.abs(i-e)>2?"望遠鏡を固定して視野の輝線を追おう。一番上で折り返すとき、両面で光線と法線のなす角はほぼ等しくなる。":
    "入射アームを動かさず、右のレバーで望遠鏡の偏角 α を調節する。輝線が緑の帯の下にあるときは α を大きくしてみよう。"];
});

function inscribeZones(s,u){
  const [d,l,h,a,b,q]=s,p=s.slice(6,11),[sx,sy]=s.slice(11);
  const z=d/5,ratio=q/(2*z),amp=Math.sin(tau*ratio/4),colors=[blue,violet,gold,mint];
  const R0=t=>28*Math.sqrt(5*t/4);
  const x=i=>236+52*i,y=v=>184-31*v;
  let X=0,Y=0;
  groove(199,7,276,226);
  C(86,96,82,bg,steel);
  for(let j=0;j<4;j++){
    L(209,y(j),465,y(j),steel,1.5,true);
    W(190,y(j),j+"/4",ink,13);
  }
  for(let i=4;i>=0;i--){
    const t=x(i),v=p[i],c=colors[v];
    const angle=tau*(ratio*(i+.5)/2+(v-1)/4),dx=amp*Math.cos(angle),dy=amp*Math.sin(angle);
    X+=dx;Y+=dy;
    C(86,96,28*Math.sqrt((i+1)*q/4),c,bg,1.4);
    C(t,31,21,bg,steel);L(t-19,31,t+19,31,steel,1);L(t,12,t,50,steel,1);
    A(t,31,t+19*dx,31-19*dy,c,3);W(t,66,"Z"+(i+1),ink,14);
    R(t-22,y(v),44,197-y(v),c,bg);
    for(let j=0;j<4;j++)C(t,y(j),j===v?4:2,j===v?ink:dim,bg,1);
    L(t-23,y(v),t+23,y(v),ink,2.2);
  }
  const I=X*X+Y*Y;
  C(86,96,21,bg,ink);
  if(I>.00001)A(86,96,86+3.8*X,96-3.8*Y,ink,2.4);
  W(86,193,"r₁² = "+n(q/4)+" mm²",gold,16);
  W(86,219,"I/I₁ = "+n(I),ink,16);
  R(204,204,263,21,bg,steel);W(339,215,"ペンの退避溝",dim,14);
  C(sx,sy,6,bg,ink,2);
  u.drag("rim","ゾーンプレートの外縁を動かす",86,96-R0(q),(x,y)=>put(s,5,tick(4*(Math.max(0,96-y)/28)**2/5,2,6)));
  u.trace("stylus","位相断面を描く",sx,sy,path=>{
    const updated=p.slice();
    const set=(i,v)=>{
      if(v>=76&&v<=199)updated[i]=tick((184-v)/31,0,3);
    };
    // Sample the piecewise linear stroke at each band. Missing move events
    // cannot leave holes in a fast stroke. The clear lane is a pen-up pass.
    for(let j=1;j<path.length;j++){
      const [x0,y0]=path[j-1],[x1,y1]=path[j];
      for(let i=0;i<5;i++){
        const t=x(i);
        if(x0!==x1&&(t-x0)*(t-x1)<=0)set(i,y0+(y1-y0)*(t-x0)/(x1-x0));
        if(x0===x1&&x1===t)set(i,y1);
      }
    }
    const [a1,b1]=path.at(-1);
    for(let i=0;i<5;i++)if(Math.abs(a1-x(i))<=16)set(i,b1);
    return [...s.slice(0,6),...updated,clip(a1,208,465),clip(b1,76,218)];
  });
  u.legacy("zone","第 1 帯の半径の二乗を設定する",x=>[d,l,h,a,b,tick(2+(x-30)/40,2,6),...p]);
  u.legacyTrace("plate","＋ と − をなぞって 1/4 波長ずつ位相を変える",329,118,pts=>
    [d,l,h,a,b,q,...p.map((v,i)=>(v+4+Number(u.trail(pts,375,38+40*i,17))-Number(u.trail(pts,283,38+40*i,17)))%4)]);
  return [I>24.999,"λ = 500 nm · z = "+z+" m · r₁² = "+n(q/4)+" mm² · "+p.join(" ")+" × λ/4 · I/I₁ = "+n(I),
    q!==4?"まず波長と距離を mm に直し、第 1 帯の半径の二乗 r₁² を求めよう。矢印の長さも変化する。":
    I>24.999?"五つの輪の位相をすべて一段ずらすと、どの矢印が短くなりますか。光強度は変わりますか。":
    "各列の中央に高さを描きます。一段上げると矢印が反時計回りに 90° 回ります。下の空いた溝に沿って動かすと、変えたくない輪を飛ばせます。"];
}
lab("fresnel-diffraction","光軸上の暗点と五つの輪帯",
 "近い方の暗点に五輪のゾーンプレートを置きます。外縁を引き、r₁² = λz に合わせます。ペンで五つの輪の位相断面を描きます。段差は ¼ 波です。五本の矢印をそろえて単一帯の 25 倍の光強度を目指します。",
 "半波長帯の境界は rₘ² ≈ mλz を満たす。各帯の両端の光路差は半波長で、隣の帯とは逆位相になる。同じ振幅の五つの波を同位相で重ねると、位相がどの角度でも強さは 5² 倍になる。",
 [15,15,15,0,0,5,0,1,2,2,1],
 [["rim",86,33],["stylus",236,184,288,122,340,184,392,122,444,184]],(s,u)=>{
  const [d,lo,hi,a,b,q,...p]=s;
  if(s.length>11)return inscribeZones(s,u);
  if(u.final)u.archive?.(null,null,null);
  const z=d/5;
  if(!u.final){
    // Fresnel on-axis irradiance, normalized to the open first zone.
    const X=j=>28+15*j, light=j=>Math.sin(tau*10/j)**2, x=X(d),I=light(d);
    const dark=I<.03;
    R(13,13,32,77,steel,dim);R(21,23,16,57,bg);
    for(const j of [-1,0,1]){
      const y=51+j*22;
      L(6,y,28,y,mint,2);L(28,y,x,51,mint,1.5);
    }
    for(const j of [-1,1])R(21,51+j*28-4,16,8,gold);
    R(22,92,443,9,steel,dim);ticks(148,101,448,101,20,9,5);
    R(x-5,21,11,66,steel,blue);C(x-6,51,4+9*Math.sqrt(I),I<.001?bg:mint);
    R(x-14,86,28,12,steel,gold);u.drag("sensor","検出器を光軸に沿って動かす",x,51,X1=>{const j=tick((X1-28)/15,8,28);return [j,Math.min(j,lo),Math.max(j,hi),a,b,q,...p]});
    W(91,18,"λ = 500 nm",ink,14);W(91,78,"a = 2 mm",ink,14);
    groove(10,112,112,121);lamp(29,136,dark?mint:dim);
    W(78,136,"暗点記録",gold);u.tap("log","この暗点を記録する",29,136,()=>[d,lo,hi,dark&&d<15?d:a,dark&&d>=15?d:b,q,...p]);
    for(let j=0;j<2;j++){
      const v=j?b:a;
      R(23,159+32*j,87,25,steel);W(66,171+32*j,v?v/5+" m":"—",v?mint:dim);
    }
    for(let j=10;j<=25;j+=5){L(X(j),121,X(j),208,steel,1,true);W(X(j),223,j/5,ink,15)}
    L(148,119,148,208,dim);L(148,208,450,208,dim);W(137,124,1,dim,14);W(137,205,0,dim,14);W(439,223,"z / m",ink,14);
    if(hi>lo)line(90,v=>{const j=lo+v*(hi-lo);return [X(j),208-84*light(j)]},mint,2.5);
    for(const j of [a,b])if(j)L(X(j),113,X(j),209,gold,2,true);
    C(x,208-84*I,5,gold,bg);
    return [false,"z = "+z+" m · I/I₁ = "+n(I,3)+" · "+(dark?"暗点を記録可能":"光が強すぎる"),""];
  }
  // Integrate each equal-area annulus, including the phase change across it.
  const h=q/(2*z),amp=Math.sin(tau*h/4),colors=[blue,violet,gold,mint];
  let X=0,Y=0;
  C(110,93,90,steel,dim);C(110,93,86,bg);groove(215,7,257,226);
  for(let i=4;i>=0;i--){
    const y=38+40*i,phi=tau*(h*(i+.5)/2+(p[i]-1)/4),x=amp*Math.cos(phi),v=amp*Math.sin(phi);
    X+=x;Y+=v;
    C(110,93,30*Math.sqrt((i+1)*q/4),colors[p[i]],bg,1.5);
    W(239,y,"Z"+(i+1),colors[p[i]]);
    for(const s of [-1,1]){
      const b=329+46*s;
      C(b,y,15,steel,s>0?mint:gold);L(b-6,y,b+6,y,ink);if(s>0)L(b,y-6,b,y+6,ink);
    }
    C(432,y,18,bg,steel);L(416,y,448,y,steel,1);L(432,y-16,432,y+16,steel,1);
    A(432,y,432+17*x,y-17*v,colors[p[i]],2.8);
  }
  const I=X*X+Y*Y;
  rail(30,203,160,(q-2)/4,4);u.drag("zone","第 1 帯の半径の二乗を設定する",30+40*(q-2),203,x=>[d,lo,hi,a,b,tick(2+(x-30)/40,2,6),...p]);
  W(110,227,"r₁² = "+n(q/4)+" mm²",gold);
  L(329,26,329,211,dim,1,true);C(329,118,13,violet);
  u.trace("plate","＋ と − をなぞって 1/4 波長ずつ位相を変える",329,118,pts=>{
    const next=p.map((v,i)=>{const y=38+40*i;return (v+4+Number(u.trail(pts,375,y,17))-Number(u.trail(pts,283,y,17)))%4});
    return [d,lo,hi,a,b,q,...next];
  });
  return [I>24.999,"λ = 500 nm · z = "+z+" m · r₁² = "+n(q/4)+" mm² · I/I₁ = "+n(I),q!==4?
    "まず波長と距離を mm に直し、第 1 帯の半径の二乗 r₁² を求めよう。矢印の長さも変化する。":
    "＋ を通ると矢印は反時計回りに 90°、− では時計回りに 90° 回る。一筆で複数段を通れる。同じキーは一筆に一度だけ有効。"];
});

lab("lens-focal-measurement","反射で焦点距離を測る",
 "紫の点は元の光源の戻り光。点光源を移動して金と緑の線を重ね、先ほどの最遠位置から鏡を戻そう。線が重なったまま紫の点のずれを半分（±0.2 cm）にする。",
 "元の光源はレンズから 10 cm。戻り光のずれは鏡までの距離に比例する。光源を前側焦点に移すと光は平行に進み、鏡の位置が変わっても同じ道を戻る。",
 [10,6,6,6],[["focus",140,112],["mirror",332,112]],([p,d,lo,hi,stop,compare],u)=>{
  const aperture=stop??34,far=u.prior[0]?.[1]??18;
  const keep=s=>compare?[...s,aperture,1]:stop==null?s:[...s,stop];
  const reference=aperture*d/15,initial=aperture*far/15;
  const x=260-8*p,h=260+8*d,a=1/p-1/15,b=2*aperture*a*d;
  // On the return path, the incident height is set by the slit, not the radius of
  // the lens. Extrapolating beyond the 75-unit rim is not a reading.
  const back=aperture+b,inside=Math.abs(back)<=75;
  R(26,202,425,15,steel,dim);L(x,112,x,203,dim,5);lamp(x,111,gold);
  for(const p of [x,h,260])R(p-12,189,24,16,steel,dim);L(260,175,260,191,dim,4);
  for(let j=0;j<12;j++)L(h,22+j*14,h+10,16+j*14,dim,1.2);
  optic(260,112,75);L(h,16,h,200,dim,7);
  W(116,u.final?16:22,inside?"Δ = "+n(b/8)+" cm":"有効径の外",inside?gold:red,17);
  if(!u.final){
    groove(29,40,105,143);
    L(47,112,118,112,dim,1.4,true);
    for(const j of [-1,1]){
      const z=112+j*(14+7*(aperture-31));
      R(44,z-3,68,6,steel,gold);
      L(79,z,79,112,blue,1.3);
    }
    ticks(112,56,112,98,6,-9,3);
    W(82,193,"h = "+n(aperture/8,3)+" cm",ink,14);
    u.drag("slit","一対の光孔を調整",79,98-7*(aperture-31),(_,y)=>[p,d,lo,hi,31+tick((98-y)/7,0,6)]);
  }else{
    L(260+8*far,164,260+8*far,191,dim,1.4,true);
    // The violet marks replay the learner's original source (p = 10 cm)
    // at today's mirror position. Their offset scales with d. A focused
    // source returns to the apertures at every position, not just one.
    W(116,37,"δ = "+n(reference/8)+" / "+n(initial/8)+" cm",violet,16);
    L(28,55,160,55,steel,6);
    for(let j=0;j<5;j++)L(28+33*j,50,28+33*j,60,dim,1.5);
    L(28,55,28+132*Math.min(1,d/far),55,violet,3);
    if(d>far)A(160,55,177,55,red,2);
    for(const j of [-1,1]){
      const y=112+j*Math.min(aperture+reference,75);
      if(aperture+reference<=75)C(250,y,4,violet,ink);
      else A(250,y-j*10,250,y,red,2);
    }
  }
  for(let j of [-1,1]){
    const y=112+aperture*j,z=y+aperture*j*d*a;
    const cut=112+aperture*j*(250-x)/(260-x);
    for(const side of [-1,1])R(247,cut+9*side-6,6,12,steel,dim);
    P([[x,112],[260,y],[h,z]],mint);
    if(inside){
      const ret=112+j*back;
      L(h,z,260,ret,gold,2,true);
      L(260,ret,x,ret+j*p*(aperture*a-back/15),gold,2,true);
      C(260,ret,4,gold);
    }else{
      // Stop at the edge of the measured field. No second refraction
      // or spot is possible if this ray never reaches the lens.
      const t=(75-Math.abs(z-112))/Math.abs(z-y);
      A(h,z,h-(h-260)*t,112+j*75,red,2);
    }
  }
  rail(44,211,216,(27-p)/27,27);rail(308,211,128,(d-6)/16,16);
  if(u.final){
    L(260+8*lo,193,260+8*hi,193,Math.abs(a)<1e-6?mint:red,4);
    u.legacy("pin","点光源",v=>keep([tick((260-v)/8,9,27),d,d,d]));
    u.drag("focus","点光源",x,112,v=>[tick((260-v)/8,9,27),d,d,d,aperture,1]);
    u.trace("mirror","鏡を動かして戻り光を調べる",h,112,pts=>{
      const q=pts.map(([x])=>tick((x-260)/8,6,22));
      return keep([p,q.at(-1),Math.min(lo,...q),Math.max(hi,...q)]);
    });
  }else u.drag("mirror","平面鏡の位置",h,112,x=>keep([p,tick((x-260)/8,6,22),lo,hi]));
  const aligned=Math.abs(a)<1e-6,half=Math.abs(reference-initial/2)<=1.6;
  return [hi>=far&&aligned&&(compare?half:lo<=8&&d<=8),
     (u.final&&aligned&&!compare?"旧版の記録 · ":"")+"p = "+p+" cm · d = "+d+" cm · h = "+n(aperture/8,3)+" cm"+
     (u.final?" · d₁ = "+far+" cm · δ = "+n(reference/8)+" / "+n(initial/8)+" cm":"")+" · "+(inside?"Δ = "+n(b/8)+" cm":"反射光が有効径を外れ、Δ は測定不可"),
    !inside?"反射光がレンズの縁を越えた。光源をレンズから離すか、鏡との距離を縮めて、光点が戻る位置を探そう。":
    !aligned?"金色の点はレンズ上の戻り光。光源を動かし、金色の点を緑の線に重ねよう。":
    hi<far?"光源を動かしたらもう一度確認しよう。まず鏡を青い目盛の最遠位置まで戻す。":
    "δ は元の光源のずれを、現在の鏡の位置、最遠位置の順に示す。金の点が動かないのに、なぜ紫の点は動く？"];
});

lab("apparent-depth","硬貨の視差の反転",
 "小角の推定線より浅い所に針を固定する。ある角度で光点の並びを記録し、観測穴を一段（5°）動かして針の高さにある左右の延長線の光点を入れ替えよう。",
 "斜めから見た深さは実際の深さに水中角の正接を掛け、空気側の角の正接で割った値。光点の並びが逆なら間のある角度で虚像が針先に重なる。硬貨自体は動いていない。",
 [5,5,0],[["pin",180,158],["view",336,20],["capture"],["view",361,20]],([i,d,held,height],u)=>{
  const keep=s=>height==null?s:[...s,height];
  const h=height??12,base=78+10*h,bend=t=>Math.asin(4*Math.sin(t)/3),z=78+d*10;
  const eye=j=>240+10*h*Math.tan(rad(j))+58*Math.tan(bend(rad(j)));
  const gap=j=>2*(h*Math.tan(rad(j))-d*Math.tan(bend(rad(j))));
  const live=gap(i),past=gap(held),offset=(v)=>n(v,3);
  R(42,16,397,7,steel,dim);
  for(let angle=5;angle<=35;angle+=5)for(let p of [eye(angle),480-eye(angle)])L(p,23,p,33,dim,2);
  for(const p of [42,439]){R(p-5,15,10,217,steel,dim);bolt(p,23);bolt(p,207)}
  tank(42,70,397,134,126);
  R(30,204,421,12,steel,dim);
  R(174,81,9,120,steel,dim);ticks(168,78,168,198,12,12,3);
  for(let m=0;m<=12;m+=3)W(131,78+10*m,String(m),ink,14);
  W(90,189,"cm",dim,14);
  L(240,49,240,204,dim,1,true);
  if(u.final)L(180,78+7.5*h,309,78+7.5*h,dim,1,true);
  if(u.final&&held&&held!==i)for(const j of [-1,1]){
    // The recorded path shares the present needle plane. It disappears
    // whenever the pin depth changes, including after an undo and retry.
    const x=240+j*h*10*Math.tan(rad(held)),p=240+j*(eye(held)-240);
    L(p,20,x,78,blue,1.4,true);L(x,78,240+j*5*past,z,blue,1.4,true);
    C(p,20,6,"none",blue,1.5);
  }
  A(180,z,240,z,ink,2);
  for(let j of [-1,1]){
    const x=240+j*h*10*Math.tan(rad(i)),p=240+j*(eye(i)-240),v=240+5*j*live;
    P([[240,base],[x,78],[p,20]],mint,3);
    L(x,78,v,z,j<0?gold:violet,2,true);
    if(j<0){C(p,20,10,bg,dim);C(p,20,5,gold);C(v,z,4,gold);}
    else {R(p-9,11,18,18,bg,dim,2);R(p-5,15,10,10,violet,"none",0);R(v-4,z-4,8,8,violet,"none",0);}
  }
  if(h<12)R(232,base,16,204-base,steel,dim);
  R(222,base-4,36,8,gold);L(226,base-1,254,base-1,ink,1.3);

  if(u.final){
    // The two shutters report order, not a fictitious enlarged ruler.
    // Even a 0.004 cm offset is legible. The number gives the true gap.
    groove(313,86,119,114);
    W(372,101,"R − L · cm",ink,15);
    const order=(g,y,saved)=>{
      const q=Math.sign(g)*45;
      C(372-q,y,5,saved?"none":gold,gold,1.8);
      R(367+q,y-5,10,10,saved?"none":violet,violet,1);
      W(372,y,(g>0?"+":"")+offset(g),saved?blue:ink,16);
    };
    order(live,123,false);
    if(held){
      order(past,148,true);
      for(const p of [eye(held),480-eye(held)])L(p,35,p,44,blue,3);
    }else W(372,148,"—",dim,15);
    W(390,180,(held?held+"° → ":"")+i+"°",ink,16);
    u.tap("capture","光点の並びを記録",331,180,()=>keep([i,d,i]));
    u.drag("view","観察点の間隔",eye(i),20,p=>{
      let j=5;
      while(j<35&&(eye(j)+eye(j+5))/2<p)j+=5;
      return keep([j,d,held]);
    },i+"°");
  }else{
    W(365,116,"n = 4/3",blue);
    W(365,141,"h = "+h+" cm",ink,15);
    for(const y of [158,178,198])L(263,y,279,y,dim,2);
    u.drag("tray","硬貨の台を上下する",240,base,(_,y)=>{
      const next=8+2*tick((y-158)/20,0,2);
      return next===h?keep([i,d,held]):[i,d,0,next];
    },h+" cm");
  }
  u.drag("pin","比較用の針",180,z,(x,b)=>{
    const depth=tick((b-78)/5,6,24)/2;
    return keep([i,depth,depth===d?held:0]);
  },d+" cm");
  const pair=Math.abs(i-held)===5&&live*past<0;
  return [held>0&&d<.75*h&&pair,
     "h = "+h+" cm · y = "+d+" cm · R − L = "+(held?held+"° "+offset(past)+" → ":"")+i+"° "+offset(live)+" cm",
    d>=.75*h?"丸は左の穴、四角は右の穴の光点。まず針先を破線より少し浅くしよう。":
    !held?"右の表示で光点の並びと R − L を見よう。ゼロに近い所で記録し、観測穴を動かして塗りつぶしと白抜きの列を比べよう。針を動かすと記録は消える。":
    pair?"針の深さを固定したまま、1目盛で並びが逆転した。どちらの角度で虚像が深く見えるかな。":
    live*past<0?"左右が入れ替わった。二つの観測角の差を一段まで狭めよう。":
    "R − L が同符号ならゼロに近い方を改めて保存。端から端まで動かしても変わらなければ針を破線の近くに戻そう。"];
});

lab("plane-mirror","廊下の反射信号",
 "受光器が壁に近づいた。短い鏡を動かし、左の光源から鏡を経て受光器に届く折れ線を描こう。実際の光を内側の円に当てる。灰色の輪は元の位置。",
 "受信器を鏡の裏へ対称に移して発信器と直線で結ぶ。鏡との交点では入射角と反射角が等しくなる。",
 [240,66+112*Math.tan(Math.atan2(174,112)-rad(4)),0],[["glass",284,25],["bounce",283,79,414,147]],([x,a,k],u)=>{
  const y=u.final?147:191,b=a+(a-66)*(y-79)/112,hit=Math.abs(x-a)<=26;
  if(u.final){
    rail(86,25,305,(x-86)/305,5);
    // Image construction is offered only after a trial. It shows the
    // virtual source without drawing a ray through the target for them.
    if(k){
      L(414,11,414,y,dim,1.5,true);
      C(414,11,8,"none",violet,2);
      L(a,79,b,11,blue,1.5,true);
    }
    C(414,191,12,"none",dim,1.5);A(446,188,446,151,violet,2.3);
  }
  R(38,52,407,16,steel,dim);
  for(let i=0;i<12;i++)L(48+i*33,53,48+i*33,67,bg,2);
  for(const x of [65,414]){R(x-28,216,56,10,steel,dim);L(x,216,x,x===65?191:y,dim,5)}
  R(x-29,67,58,9,dim);bolt(x-22,71);bolt(x+22,71);
  L(38,79,445,79,dim,1,true);L(x-26,79,x+26,79,blue,8);
  C(66,191,16,steel,gold);C(414,y,19,steel,violet);C(414,y,12,"none",violet);
  const unit=Math.hypot(a-66,112);
  L(66,191,66+31*(a-66)/unit,191-31*112/unit,dim,11);
  L(66,191,a,79,mint,3);
  if(hit)L(a,79,Math.min(461,b),79+112*(Math.min(461,b)-a)/(a-66),mint,3);
  else L(a,79,a+(a-66)*.17,60,red,2);
  if(u.final){
    u.drag("glass","鏡を滑らせる",x,25,p=>[tick(p,86,391),a,0]);
    u.trace("bounce","反射光路を描く",66,191,pts=>{
      const [r,t]=pts.reduce((a,b)=>b[1]<a[1]?b:a),[p,q]=pts.at(-1),v=tick(r,110,375);
      const path=pts.every(([h,z])=>Math.abs(z-79-Math.abs(h-v)*112/(v-66))<28);
      return [x,v,Math.abs(t-79)<19&&Math.hypot(p-414,q-y)<22&&path?1:-1];
    });
  }else{
    // The torch turns about its source. Equal angular increments move
    // the spot by different distances on the wall.
    const centre=Math.atan2(174,112),unit=rad(4),theta=Math.atan2(a-66,112);
    const point=(q,r=100)=>[66+r*Math.sin(q),191-r*Math.cos(q)];
    line(40,t=>point(centre+unit*(12*t-9)),steel,3);
    for(let j=-9;j<=3;j++){
      const q=centre+j*unit;
      L(...point(q,94),...point(q,j%3?104:109),dim,1.6);
    }
    L(66,191,66,85,dim,1,true);
    line(24,t=>point(t*theta,43),gold,2);
    W(142,212,n(deg(theta),1)+"°",gold,16);
    C(a,79,4,gold);L(a,47,a,122,dim,1,true);
    if(hit)for(const d of [-1,1])line(22,t=>[a+d*32*Math.sin(theta*t),79+32*Math.cos(theta*t)],gold,1.8);
    u.legacy("aim","発信の照準",p=>[x,5*tick(p/5,22,73),k]);
    u.drag("turn","光源の回転アーム",...point(theta),(p,q)=>{
      if(Math.hypot(p-66,q-191)<32)return [x,a,k];
      const i=tick((Math.atan2(p-66,191-q)-centre)/unit,-9,3);
      return [x,i===0?240:66+112*Math.tan(centre+unit*i),k];
    });
  }
  return [k===1&&hit&&Math.abs(b-414)<=12,"x = "+x+" · x₀ = "+n(a,1)+" · i = "+n(deg(Math.atan((a-66)/112)),1)+"° · Δx = "+(hit?n(b-414,1):"—"),
    !hit?"照準を青い鏡に合わせよう。":k<0?"鏡面で折り返し、受信器まで描こう。緑の線は反射の法則に従った実際の光路。":"両端から壁までの距離を比べよう。反射点は今も両端の真ん中かな？"];
});

lab("brewster-angle","反射を抑え、表示を読み取る",
 "入射角は固定。右の検光子を回し、まぶしさを入射光の 0.02% 未満にする。先ほどの表示光の偏光を使い、左下の半波長板で表示光を 90% 以上通そう。",
 "ブリュースター角付近では、自然光の反射の大部分が s 偏光。検光子は反射を抑える一方、透過軸と向きの違う表示光も遮る。半波長板は進相軸を対称軸にして偏光方向を反転するため、進相軸を 1° 回すと偏光方向は 2° 回る。",
 [30,90,0,0],[["polar",432,114,446,79],["plate",52,208]],([a,k,miss,b,input],u)=>{
  const source=input??60,keep=s=>input==null?s:[...s,input];
  const i=rad(a),r=Math.asin(Math.sin(i)/1.5),p=(Math.tan(i-r)/Math.tan(i+r))**2,s=(Math.sin(i-r)/Math.sin(i+r))**2;
  const m=Math.cos(rad(k)),h=Math.sin(rad(k)),x=128*Math.sin(i),y=128*Math.cos(i);
  const glare=u.final?(p*m*m+s*h*h)/2:(p+s)/2;
  // The display beam inside the glass retraces the conjugate incident ray.
  // Transmit both field components before projecting onto the analyser.
  const phi=rad(2*b-source),display=(Math.sqrt(1-p)*Math.cos(phi)*m+Math.sqrt(1-s)*Math.sin(phi)*h)**2;
  R(15,154,450,82,steel);L(233,13,233,228,dim,1,true);
  rim(233,154,139,rad(192),rad(255),21,dim,3);
  L(233-x,154-y,233-x*.75,154-y*.75,dim,15);
  L(233-x,154-y,233,154,gold,3);
  L(233,154,233+70*Math.sin(r),154+70*Math.cos(r),mint,2.4);
  const cx=233+x*.57,cy=154-y*.57;
  L(233,154,cx,cy,blue,2.5);L(cx,cy,233+x,154-y,glare<.0002?dim:blue,1+23*glare);
  L(233+x*.91,154-y*.91,233+x,154-y,dim,13);
  if(!u.final){
    W(400,25,"n = 1.50",ink);
    W(400,53,"i = "+a+"°",gold);W(400,77,"r = "+n(deg(r),1)+"°",mint);
    W(385,172,"p  "+n(50*p,3)+"%",mint);gauge(327,186,115,p/.5,mint);
    W(385,207,"s  "+n(50*s,2)+"%",blue);gauge(327,220,115,s/.5,blue);
    const dx=29*Math.cos(rad(source)),dy=29*Math.sin(rad(source));
    C(58,194,34,bg,dim);rim(58,194,32,rad(30),rad(150),8,gold,2);
    L(58-dx,194-dy,58+dx,194+dy,violet,3);
    W(135,190,"D₀ "+source+"°",violet,16);
    u.drag("panel","表示器の偏光軸を選ぶ",58+dx,194+dy,(x,y)=>{
      const beta=deg(Math.atan2(y-194,x-58));
      return [a,k,miss,b,15*tick((beta<0&&x<58?beta+360:beta)/15,2,10)];
    });
    u.drag("light","入射角",233-x,154-y,(z,w)=>keep([tick(deg(Math.atan2(233-z,154-w)),15,78),k,0,b]));
    return [false,"i = "+a+"° · i + r = "+n(a+deg(r),1)+"° · R = "+n(glare*100,3)+"%",""];
  }
  const X=t=>233-t*Math.sin(r),Y=t=>154+t*Math.cos(r);
  L(X(78),Y(78),233,154,violet,3);L(233,154,cx,cy,violet,1.6);
  L(cx,cy,233+x,154-y,violet,display*2.6);
  for(const [t,c] of [[78,ink],[49,gold]])L(X(t)-12*Math.cos(r),Y(t)-12*Math.sin(r),X(t)+12*Math.cos(r),Y(t)+12*Math.sin(r),c,5);
  L(cx-12*Math.cos(i),cy-12*Math.sin(i),cx+12*Math.cos(i),cy+12*Math.sin(i),violet,6);
  C(397,79,49,steel,dim);rim(397,79,56,0,tau,36,dim,3);
  L(348,79,446,79,dim,1,true);L(397,30,397,128,dim,1,true);
  W(466,64,"p",gold);W(355,14,"s",gold);
  const ux=36*Math.cos(phi),uy=36*Math.sin(phi);
  L(397-ux,79-uy,397+ux,79+uy,gold,3);
  L(397-49*m,79-49*h,397+49*m,79+49*h,violet,4);
  u.trace("polar","円盤に沿って検光子を回す",397+49*m,79+49*h,pts=>{
    if(u.trail(pts,397,79,23)||pts.some(([x,y])=>Math.hypot(x-397,y-79)>76))return keep([a,k,1,b]);
    const [x,y]=pts.at(-1);
    return keep([a,10*Math.round(deg(Math.atan2(y-79,x-397))/10),0,b]);
  });
  rail(26,208,143,b/165,11);W(98,179,"λ/2   β = "+b+"°",gold);
  u.drag("plate","半波長板の進相軸を調節する",26+13*b/15,208,x=>keep([a,k,0,15*tick((x-26)/13,0,11)]));
  W(375,168,"G  "+n(glare*100,3)+"%",blue);gauge(306,180,138,glare/.08,blue);
  W(375,204,"D  "+n(display*100,1)+"%",violet);gauge(306,218,138,display,violet);
  W(71,133,"D₀ "+source+"°",violet,16);
  return [!miss&&glare<.0002&&display>=.9,"D₀ = "+source+"° · α = "+n(deg(Math.acos(Math.abs(m))),0)+"° · β = "+b+"° · G = "+n(100*glare,4)+"% · D = "+n(100*display,1)+"%",
    miss?"検光子の縁に沿って回し、中心を通らないようにしよう。":glare>=.0002?
    "この角度の反射は s 偏光が主体。円盤の紫の線は検光子の透過軸、金色の線は半波長板を出た表示光の偏光方向。":
    "速軸を β にすると表示光は 2β − D₀ になる。D₀ は先ほどの偏光角。金と紫の線をなるべく平行にしよう。"];
});

// Investigations test intermediate physical conditions; controls are never prescribed.
const {inquire}=kit.studio;
inquire("spring",
  ["まず 4 kg の台車を使う。ばねを調節し、ロックを外した後に中央を 1 m/s で通過させる。このときの弾性エネルギーに注目しよう。",
   "ばねが必要な運動エネルギーを供給する。ばね定数は 100 N/m。引くたびに速さを測り直そう。",
   [["pull",390,91],["letgo"]],([m,x,f])=>m===4&&x===20&&!!f,([m,x])=>[m,x,0]]);
inquire("pendulum",
  ["左のダイヤルは時計回りに1目盛りで¼ T。中央の光センサーで半周期差の2枚を記録し、矢印を比べよう。",
   "青い矢印に沿って金色の点を次の目盛りへ運びます。続けて数目盛り回すこともできます。2 枚の券で位置が同じなら、向きも同じかな？",
   [["wind",123,87],["stamp"],["wind",75,135,27,87],["stamp"]],([k,a,b])=>a>=0&&b-a===2,([k])=>[k,-1,-1]]);
inquire("shm-energy",
  ["半径 5 の等エネルギー円上で、中央に向かって動く位置と速度を選びます。運動エネルギーの割合を 36% または 64% にします。左右どちらからでも出発できます。",
   "速度の 2 乗で割合を確かめ、位置と速度の符号を比べます。同符号のとき、滑り子は中央に近づいていますか。",
   [["state",101,44]],([x,v])=>x*v<0&&(Math.abs(v)===3||Math.abs(v)===4)&&x*x+v*v===25,([x,v])=>[x,v,0,0,0]]);
inquire("damped-oscillation",
  ["初めの振幅は 16 cm で、制動するたびに半減します。2 周後に 4 cm にして 4 周まで保ちます。左図の角をドラッグし、2 周後の振幅を一辺とする正方形を描こう。",
   "左図の 1 マスは一辺 4 cm。色のついた面積を方眼全体の面積で割ると、2 周後の残りのエネルギーの割合が分かります。",
   [["brake0"],["brake1"],["square",59,151]],([a,b,c,d,r,w,z])=>a+b===2&&c+d===0&&r===1&&w===z,s=>s],
  ["終点を 4 cm に保ったまま、2 周目の振幅を終点の 2 倍にし、2 周後の残りのエネルギーの割合を予測し直そう。",
   "前半と後半でそれぞれ何倍になるか考えよう。どちらの区間でも変化が必要だ。",
   [["brake0"],["brake3"],["square",93,117]],([a,b,c,d,r,w,z])=>a+b===1&&c+d===1&&r===4&&w===z,s=>s]);
inquire("resonance",
  ["右向きを正とする。最下点で座板を横に押し、戻りの弧に下の押し具を取り付ける。2回の力積の合計を質量で割った値を水平左向きか右向きに 2 m/s とし、最下点の速さを 2 m/s に戻そう。",
   "押し具の数字は接線方向の速度変化を m/s で表す。上段は押す前、下段は押した後。J₂ は2回目の力積。ΣJ には押した2回の力積だけを加え、右向きと上向きを正とする。",
   [["launch",315,129],["ahead1",240,161]],s=>s[6]?swingReturn(s[3],s[4],s[5]).met:s[0]===2&&s[1]===2&&Math.abs(s[2])===2,
   s=>[0,s[6]&&s[2]<0?-2:2,0,0,0,0]]);
inquire("coupled-oscillators",
  ["左の台車を引いて、同じ質量の 2 台を動かす。上の仕組みを押すと連動の仕方が変わる。同時に放したときに、重心が動く範囲の幅を 2 cm 以上 6 cm 以下にし、中央のばねは自然長のままにしよう。",
   "丸印は現在の値。放すと、両端の間の距離が横棒で示される。2 台が同じ向きに動くときと逆向きに動くとき、左の CM と右の ΔL のどちらがゼロのままだろう？",
   [["tow",180,109],["release"]],([a,g,f,b,edition])=>!!f&&!g&&a===b&&(edition===1?a===3:Math.abs(a)>=1&&Math.abs(a)<=3),
   ([a,g,f,b,edition])=>edition?[a,0,0,a,edition]:[a,0,0,a]]);
inquire("physical-pendulum",
  ["正逆それぞれで 5 周期を計り、両方の平均周期が 1.80 s 未満になるように刃を動かそう。ここでは等距離でもよい。",
   "金色の刃が支点。四角を押して向きを替える。重心に近いほど速くなるとは限らない。",
   [["pivot0",140,93],["pivot1",340,93],["time"],["turn"],["time"]],([a,b,k,m])=>m===3&&[a,b].every(d=>tau*Math.sqrt((d+1600/d)/980)<1.8)]);
inquire("torsion-pendulum",
  ["まず κ = 0.015 N·m/rad の線で、重心を軸上、慣性モーメントを 0.020 kg·m² 未満にし、周期に注目しよう。円盤の質量は無視する。",
   "左右の質量と腕の長さの積をそろえ、比を保って内側に寄せよう。",
   [["r0",210,116],["r1",300,116]],([a,b,k])=>!k&&b===2*a&&2*a*a+b*b<200,
   ([a,b,k])=>[a,b,k,36,0,0,1]]);
inquire("resonance-phase-lag",
  ["青は変位、金色は駆動力。力の位相を変位より¼ T進め、変位が最大の時刻ゼロで力を測ろう。",
   "力のベクトルは変位と直交し、上向きになる。",
   [["phase",116,33],["sample0"]],([p,m])=>p===90&&!!(m&1)]);
inquire("pendulum-measure-g",
  ["カバーで球の中心が見えない。同じ球を小さな角度で振り、糸の長さを2通り選んで光センサーでそれぞれ10周期を測ろう。時計の目盛り環を回して2つの T² の差を 0.1 s² 単位で示そう。",
   "下のスライダーで糸の長さを変える。光センサーが測るのは10往復の時間。10で割ると T が求まる。2つの T² を求め、大きい方から小さい方を引こう。",
   [["clock"],["reel",336,213],["clock"],["span",162,42]],
   ([l,a,t1,b,t2,c,test,ok,span])=>a!==b&&ringFits(t1,t2,span),
   ([l,a,t1,b,t2,c,test,ok,span])=>[40,a,t1,b,t2,0,0,0,span]]);
inquire("spring-measure-k",
  ["上のレールで荷重を増やし、0 N に戻します。試すたびに同じ規格の新しいばねに替わります。1 N 刻みで元に戻る最大荷重を見つけ、もう 1 段上の結果と比べて、下のレールで上限を示します。",
   "上の点は最大の伸び、下の短い線は荷重を除いた後の伸びです。元に戻る場合と戻らない場合が隣り合う 2 段階を測ります。往復を 2 回のドラッグに分けても構いません。",
   [["cycle",348,39,220,39],["cycle",380,39,220,39],["safe",348,213]],([f,p,m,b])=>!f&&b===4&&(m&48)===48,s=>s]);
inquire("buoyancy",
  ["淡水に浮かぶ二つの浮きは各 2 kg。左右の積荷レバーを上下させ、合計の排水量を 16 L、左右の差を 4 L にしよう。水面の位置を比べてみよう。",
   "荷を 1 kg 増やすと 1 L の水が押しのけられる。左右で断面積が異なるため、同じ排水量でも沈む深さは違う。",
   [["left",27,69],["right",453,121]],([a,b])=>a+b===12&&Math.abs(a-b)===4,s=>s]);
inquire("spring-scale-buoyancy",
  ["400 mL の物体を半分だけ沈め、あふれた水をちょうど 200 mL 集めて重さを量ろう。ばねばかりの張力は 6 N にする。",
   "あふれた水は元に戻らない。沈めすぎたら 1 手戻し、もう一度下ろそう。",
   [["block",133,93],["catchCup"]],([d,a,v,f])=>d===40&&v===20&&!!f,
   s=>s.length>4?[40,8,20,0,0,20]:[0,0,0,0]]);
inquire("bernoulli",
  ["水平な管で損失は無視する。広い部分は2 m/sで、狭い部分は断面積が半分。2本の管を別々の断面の全圧孔p₀につなぎ、全圧を比べよう。",
   "全圧孔は管の中にある。両端子を同じ孔につながず、位置を変えて比べよう。",
   [["lead0",89,162],["lead1",329,162]],([a,b])=>a+b===2&&a*b===0,s=>s],
  ["2つの側孔につなぎ替えて静圧の差を測る。正端子をつないだ区間と表示の符号を記録しよう。",
   "側孔は管壁にある。正負を入れ替えると、水の流れる向きも変わる？",
   [["lead0",145,106],["lead1",404,134]],([a,b])=>a+b===4&&a*b===3,s=>s]);
inquire("gas",
  ["両室の体積も気体の種類も同じです。中央のゲートを押し、開口部の粒子を反対側へ運びます。両室を 300 K のまま、閉じたときの左室の圧力を右室の半分にしよう。",
   "手動で粒子を分けます。まず両室の速度の矢印を同じ長さにします。1 個運ぶたびに両室の粒子数が変わります。",
   [["gate"],["crossR",284,75],["crossR",284,75],["gate"]],([m,T,g])=>!g&&T===300&&2*m===12-m,s=>s]);
inquire("gas-laws",
  ["4 L、100 kPa の気体を等温圧縮する。グラフの金色の輪で 1～2 L の任意の目盛を選び、その体積での圧力を誤差 10 kPa 以内で予測しよう。",
   "金色の輪は左右で体積、上下で予測圧力を変える。緑の点は実測値。温度が一定なら、圧力と体積の積はどうなる？",
   [["forecast",164,168]],([v,T,a,p0,cell,guess])=>T===300&&(cell==null?v===1:v>=1&&v<=2&&Math.abs(400/v-guess)<=10),s=>s]);
inquire("heat",
  ["おもり 1 個は熱容量 C、1 目盛は 1 K を表します。下の列で S の個数を変え、支点を動かして天びんをつり合わせます。つり合うと伝熱板がつながります。A と S の最終温度を 28～30°C にできますか？",
   "熱量は熱容量と温度変化の大きさの積です。左右の腕の長さは A の温度の下がり幅と S の上がり幅を表します。下がった側の腕は長くすればよいですか、短くすればよいですか？",
   [["pack",273,208],["hingeQ",330,132]],([r,a,b,T])=>T>=28&&T<=30,()=>[1,60,100,20,20,0]],
  ["A、B、S の熱容量を同じにする。石を同時に当てる場合と順に当てる場合を比べ、S が 60°C を超えるよう工夫しよう。",
   "左右の石を一つずつ S にドラッグし、A + B を押した場合と比べよう。離した石の温度はもう S と一緒には上がりません。",
   [["contact0",240,73],["contact1",240,73]],([r,a,b,T])=>T>60,(s,prior)=>[prior[0][0],60,100,20,20,0]]);
inquire("thermo1",
  ["左下から格子線に沿って1マスのサイクルを描く。外から気体に100 Jの正味の仕事をしよう。分けて描ける。やり直すには消去を押そう。",
   "W は気体が外にした仕事。圧縮時に外からより大きな仕事をするには、高圧と低圧のどちらがよいだろう。",
   [["cycle",253,182,253,110,106,110,106,182]],([w,bad,...pts])=>w===-100&&!bad&&pts.at(-1)===0&&pts.length===5]);
inquire("hydrostatic-pressure",
  ["ゲートの底には固定ヒンジがあります。水深は 1.5 m、水平なワイヤの底からの高さ b は 0.75 m です。緑の矢印を水圧分布の三角形の重心に移し、ワイヤの張力 T を求めます。",
   "矢印の高さ z は、底のヒンジから水圧の合力の作用線までの距離です。三角形は底に近いほど幅が広くなります。ヒンジまわりに逆向きに働くモーメント Fz と Tb を比べます。",
   [["centre",113,178],["pull",403,194]],([a,g])=>a===5&&g===9,s=>s]);
inquire("phase-change",
  ["右下の予熱曲線から、−10°C の氷 100 g が融点に達するまでに吸収する熱量を求める。そこからさらに 8.35 kJ 加え、氷がちょうど 4 分の 1 解けたことを確かめよう。",
   "氷の比熱は 2.1 J/(g·K)。横軸は予熱の熱量、金色の点は予熱の終了位置。つまみを動かしてやり直し、曲線の折れ曲がりと残った氷の量を比べよう。",
   [["pulse",350,216],["melt"]],([q,m,e])=>e===1&&q===10450,s=>[s[0],1,1,0,0]]);
inquire("heat-transfer",
  ["室温は 20°C。熱画像計でガラスをなぞる。同じ窓の正常なガラスは同じ温度になる。同じ窓で 2 枚以上を比べ、測定したうち異常に冷たいマスに予備ガラスを置こう。",
   "窓枠の内側をなぞると、室内側の表面温度が出る。二つの窓では規格が違うので、同じ窓の中で例外を探そう。交換を間違えたら予備ガラスを戻せる。",
   [["scan",66,63,169,63,169,127,66,127,308,127,411,127,411,63,308,63],["patch",308,127]],([s,p])=>p===6&&(s&176),s=>s],
  ["修理後の窓 A、B の熱抵抗は 2、1 K/W で、室内外の温度差はどちらも 24 K です。断熱カーテンを窓の外側にドラッグします。低い位置ほど多くの段を覆います。各窓の熱損失を 12 W にしよう。",
   "カーテンの数字は窓全体を覆うときに加わる熱抵抗です（K/W）。熱流率を示す棒が長いほど、その帯から熱が速く逃げます。均一に覆う場合と一部を覆う場合で、熱損失の合計が同じなら最低表面温度も同じでしょうか。下段に戻すと取り外せます。",
   [["shade0",296,150]],([s,p,a,b,c])=>{
     // With the original full panels there is one solution. Partly
     // insulating B can give the same 12 W with a colder exposed band.
     if([a,b,c].some(q=>q%2===1))return false;
     let watts=0;
     for(let row=1;row<=4;row++){
       const r=1+[a,b,c].reduce((sum,value,j)=>sum+(value&&row<=5-value/2?j+1:0),0);
       watts+=6/r;
     }
     return Math.abs(watts-12)<1e-9;
   },([s,p,a,b,c])=>[s,p,a,b,c,23]]);
inquire("thermal-expansion",
  ["右端を固定した鋼と黄銅の棒はどちらも 10 m。共用の温度調節つまみを各段の目盛りに置き、別々に加熱する。両方の棒を伸ばして、左端を再びそろえよう。",
   "つまみを移しても元の段の設定は維持される。破線は鋼の棒の左端を追う。同じだけ伸びるのに必要な温度上昇が小さいのはどちら？",
   [["socket",320,90],["socket",260,201]],([a,b,,,,,mode])=>mode<0?a===30&&b===20:a>0&&2*a===3*b,s=>s]);
inquire("viscosity-reynolds",
  ["両方の管を 1 m/s に保つ。針先の高さを選び、A で染料を注入して記録し、B に交換して注入する。Re と染料の先端を比べよう。",
   "針先は管の直径に沿って動く。紫の点は一定時間後の位置、金色の線は A の記録。右の速度分布を見よう。",
   [["ink"],["pipe"],["ink"]],([k,v,r,q])=>k===1&&v===1&&r===1000&&q>0,s=>s]);
inquire("continuity-hydraulic",
  ["小さいピストンは1目盛り5 cm³。荷台につないだまま40 cm³を最後まで押し出し、上端まで引き戻して荷台の下降を確かめよう。",
   "荷台側に通じた状態で引いて、高さが戻るか見よう。",
   [["ram",89,153],["ram",89,57]],([k,p,h,l,m])=>k===1&&!p&&!h&&l>=8&&m===1]);
inquire("heat-engine-principle",
  ["理想可逆熱機関が 500 K で 100 J を吸収し、300 K で 60 J を放出する。20 N のおもりが地面からどこまで上がるか予想し、右の留め具をその高さに置こう。弾み車を押して 1 サイクル動かす。",
   "サイクルが終わると内部エネルギーは元に戻る。二つの熱量の差で位置エネルギーはどれだけ増える？　留め具は 1 目盛り 0.5 m。おもりが掛かるのは終点だけ。高さを変えて再試行できる。",
   [["stop",446,119],["lift"]],([stop,T,run])=>stop===2&&run,
   s=>s.length>4?[2,s[1],0,300,0,0]:[2,s[1],0,300]]);
inquire("density-lab",
  ["初めの水量は 60 mL。おもりだけを入れて水位を記録し、排水量の目盛りをおもりの体積に合わせよう。試料の密度はまだ使わない。",
   "目盛りには元の水量が含まれている。まずそれを引こう。",
   [["sink"],["snap"],["measure",315,168]],([p,m,v])=>p===1&&m===1&&v===20,s=>s]);
inquire("atmospheric-pressure",
  ["外圧は 100 kPa、開口面積は 20 cm²。内圧を 25 kPa に下げ、弁を閉めて 160 N で引く。安全留めが開放を防ぐので、支えられる力を何 N 超えたか記録しよう。",
   "弁を開いて排気するたびに内圧は半分になる。内圧と圧力差を混同しないように。",
   [["valve"],["pump"],["pump"],["valve"],["test"]],([v,m,k])=>!v&&m===2&&k===1,([v,m,k,f])=>[v,m,0,f]]);
inquire("surface-tension",
  ["膜の幅を 10 cm にします。表面張力は 0.03 N/m、棒の重さは無視します。片面だけが力を出すと仮定して、予測した合力が下向きに 1 mN になるように 2 mN のおもりを掛けます。実際の向きはどうかな？",
   "正は上向き、負は下向きです。片面の予測 γL − mg を左の合力の矢印と比べよう。おもりは右側に戻せます。",
   [["width",310,58],["hang",210,125]],([a,m])=>a===10&&m===2,s=>s]);
inquire("calorimetry-mixing",
  ["カップには20°Cの冷水が100 gある。仕切りを動かして80°Cと20°Cの水を等量にし、弁を開こう。最後は50°Cになる？",
   "2つの水槽は合計200 g。仕切りで変わるのは追加する水だけ。",
   [["split",240,59],["pour"]],([h,q])=>h===100&&q,([h])=>[h,0]]);
inquire("u-tube-manometer",
  ["左の目盛で油の量を選ぶ。右のポンプで油柱と同じ高さの水柱に相当する圧力を加え、左右の水位差を記録しよう。g＝10 m/s²。",
   "油量の1目盛は油柱 2.5 cm、右ポンプの1目盛は水柱 0.5 cm に相当する。水の密度は 1000 kg/m³。高さが同じなら圧力も同じだろうか？",
   [["draw",35,64],["head",396,84]],([k,p,r,left,total])=>k===1&&(total==null?p===1000:p===100*total),
   s=>s[4]==null?s:[1,0,s[2],s[4],s[4]]]);
inquire("metal-specific-heat",
  ["A は 100 g で固定です。下の金属棒から B を切り分け、中央の加熱器を二つの端子に順につないでそれぞれに 900 J を加えます。質量が違うのに温度上昇が同じになるようにしよう。",
   "B の温度上昇が小さすぎたら質量を減らしてみよう。変更後は B をもう一度加熱する。",
   [["feed",116,85],["slice",111,206],["feed",355,85]],([m,a,b,k])=>a+b===2&&m===50&&!k,s=>s]);
inquire("heat-conduction",
  ["棒の両端は 100°C と 40°C。並べ替えて中央で全温度差の半分を下げる。上の温度計で2接点を測り、各棒の熱抵抗を求めよう。",
   "棒を別の棒へドラッグ。各棒の熱流は 10 W。温度降下を熱流で割ると熱抵抗になる。",
   [["fit0",240,96],["profile",401,55]],([a,b,c,k,m,mounted])=>b===3&&m===3&&(mounted||a===1),s=>s[5]?[...s,6,30,0]:s]);
inquire("newton-cooling",
  ["二つの水槽のベルトは等速です。中央の熱い試料を水槽の出口の目盛りにドラッグすると滞在時間が決まります。各水槽で 1 区間ずつ使い、80°C の試料を 25°C にしよう。",
   "1 区間 Δt ごとに試料と水槽の温度差が半減します。二つの水槽を 1 回ずつ通ります。最後の温度に大きく影響するのはどちらかな？",
   [["immerse",330,152],["immerse",82,152]],([T,m,q,h,t])=>m===3&&t===2&&T===25],
  ["先ほどの順番を逆にして合計 3 区間にしても、同じ 25°C で終えられるだろうか。",
   "灰色の線は前の記録です。最初の区間での温度の下がり方を比べ、あと何回温度差を半分にすればよいか考えよう。",
   [["immerse",82,152],["immerse",398,152]],([T,m,q,h,t])=>m===3&&q===40&&T===25&&t===3]);

inquire("four-stroke-engine",
  ["クランク軸のスプロケットの歯数は 16。右側でカム軸の歯数を選び、クランクピンを上死点から右回りに下死点まで回す。カムを 1 行程分の 90° だけ回そう。",
   "チェーンが進める歯数は等しい。二つのスプロケットの回転角を比べよう。歯数を変えるとクランクは上死点に戻る。",
   [["gear",347,193],["crank",118,222]],([r,t])=>t===180&&t/r===90,([r,t,i,s,o])=>[r,0,i,s,o,-1]]);
inquire("brownian-diffusion",
  ["5本の軌跡の始点を重ねた。1個だけ、一定の速度でずれるガラス板にくっついている。始点からその粒子だと思う終点までドラッグし、ずれを引いてみよう。ずっと静止しているものだけが確かな基準になる。",
   "1マスは 1 μm、点は 0.5 s ごとの記録だ。どの軌跡の点が等間隔かな？ 一定速度のずれを引いた後、途中で原点から最も離れた距離 rₘₐₓ を確かめよう。",
   [["stage",145,118]],([x,y,i,r,to,stride,residual])=>i>=0&&residual===0,([x,y,i,r])=>[0,0,-1,r]]);
inquire("wave-types",
  ["右上のレールで波の山を左右どちらかへ 1 目盛り進める。1 番目の結び目は連動して上下する。同じ時刻に 2 番目の結び目が来る高さを決めよう。",
   "青い線は元の波形。右へ進むと、2 番目の結び目は左隣の高さを受け取る。左へ進むときは？",
   [["shutter",446,20],["bead1",193,121]],([a,b,c,d,,travel])=>
     a===0&&c===-1&&d===0&&(travel==null?b===1:Math.abs(travel)===1&&b===travel)]);
inquire("superposition",
  ["青と金色の波束が近づく。金色の発射端を上下に動かし、下のタイマーで合成波の主峰が4 cmになる瞬間を撮ろう。",
   "主な山をそろえよう。振幅を変えるときは下の波の符号と隣の小さな谷にも注目。",
   [["source",26,64],["clock",260,212],["snap"]],([t,a,f])=>t===3.5&&a===2&&!!f,([t,a])=>[0,a,0]]);
inquire("standing-wave",
  ["長さ 120 cm の弦の両端は固定されている。振動数を切り替えて腹が4つある振動を探そう。A は腹に、B は隣の節に合わせよう。ただし両端の節は使えない。2本のプローブは何 cm 離れている？",
   "左端から1目盛り 5 cm。測るのは1周期を通じての振幅で、腹は 100%、節は 0%。腹から最も近い節までの距離は波長の4分の1だ。",
   [["tone"],["probeA",192,22],["probeB",240,145]],
   ([m,a,b])=>m===4&&stringLevel(m,a)===1&&stringLevel(m,b)===0&&Math.abs(a-b)===3,s=>s]);
inquire("doppler",
  ["毎秒 1 回、速さ 100 m/s の波を出す。最初は静止したまま、次は右の受信者から遠ざかり、右側の波面間隔を前より 10 m 長くしよう。",
   "右が正方向。発射時の音源の位置を比べよう。後退すれば右の波面はまばらになる。",
   [["pulse"],["source",210,214],["pulse"]],([x,a,b,c])=>a===0&&b===0&&c===-10]);
inquire("beats",
  ["同じ振幅の音波が左と上から届く。双指向性マイクを回し、包絡線の谷をゼロにしよう。金色の線が示す最初の山から 3 番目の山までを測ろう。上端と下端のどちらでもよい。",
   "マイク軸への二つの振動の投影が同じ大きさなら、逆位相で打ち消し合う。軸が水平を越えると一方の位相が反転する。隣り合う山の間は 1 周期、最初から 3 番目の山までは 2 周期だ。",
   [["pickup",81,69],["span",358,50]],([a,b,k,f,mode,low,high,axis,q])=>axis==null?
     a===2&&b===10&&f===436:beatLock(a,b,f,beatPickup(axis,b,q)),s=>s.slice(0,4)]);
inquire("resonance-tube",
  ["長さ50 cm、左端が開いた管。音速340 m/s、音源170 Hz。右端のふたと圧力センサーの位置を調整し、試して最大値1を得よう。",
   "開口部では空気が動きやすい。上の矢印の長さを比べ、音を鳴らしたら下の金の線で音圧が最大になる場所を探そう。",
   [["cap"],["sensor",400,184],["strike"]],([c,k,m,j,f])=>!!c&&j===12&&!!f,([c,k,m,j])=>[c,2,0,2,0,5,2,0]]);
inquire("reflection-boundary",
  ["波の山を右へ送ろう。2 回の反射でどちらも端の変位がゼロになるようにし、最後に山と谷のどちらが戻るか観察しよう。",
   "反射の瞬間、入射波と反射波の変位を足してみよう。どの留め具なら 2 つの変位が打ち消し合うかな。",
   [["go"],["left"],["go"]],([l,r,h,j,m])=>j===2&&h===1&&m===-1]);
inquire("sound-intensity",
  ["同じ点音源2台をレール上で動かす。間隔を 6 m に保ち、間にマイクを置いて片方の音の強さが他方の4倍になるようにする。左右どちらが大きくてもよい。",
   "音の強さは距離の二乗に反比例する。強い音の側がマイクに近い。",
   [["left",180,162],["right",360,162]],([a,b,k])=>!k&&a+b===6&&(b===2*a||a===2*b),([a,b])=>[a,b,0,0]]);
inquire("air-column-resonance",
  ["水面を動かして共鳴曲線を調べ、最初の最大点を刻む。次に気柱の長さを倍にして、再び共鳴するか見よう。",
   "右のレールは 5 cm 刻み、水面に移せば 1 cm 刻み。短い気柱から順に最初の最大値を探し、印を付けてから気柱の長さを倍にしよう。",
   [["level",154,84],["mark"],["level",154,128]],([l,h,a])=>a===20&&l===2*a,s=>s]);
inquire("string-wave-speed",
  ["2本の弦の線密度はともに 10 g/m。A と B にそれぞれ 9 N と 4 N をつるす。同時にはじくと、A のゲートにパルスが届いた瞬間に画面が止まる。どちらかの弦のゲートを動かし、同時に届く位置を探そう。",
   "同じ時刻の2つのパルスの位置を比べ、もう1組の位置を探そう。Δt は A への到着時刻から B への到着時刻を引いた値だ。",
   [["pluck"],["finder",157,115],["pluck"]],([t,k,d,g,a=9])=>k&&2*a===3*d,([t,k,d,g,a=9])=>[t,0,d,g,a]]);
inquire("sound-properties",
  ["指の位置を決め、L/6 のピックを下に引こう。放すと指の腹が少しの間だけ弦に触れる。残る振幅を 3f は 0.40 ± 0.01 mm、他の 3 成分は合計 0.01 mm 未満にしよう。指を動かすと同じ引き幅で再びはじく。",
   "各棒は元の振幅に対して残った割合。まず 3f が残る位置を探し、次に引き幅を調節しよう。指がちょうど節に当たるモードでは、エネルギーがほとんど失われない。",
   [["felt",172,22],["pluck",107,98]],s=>{
     if(s.length===3)return !s[0]&&!s[1]&&s[2]===5;
     const {amount,other}=stringResponse(s[3],s[4]);
     return Math.abs(amount-.4)<=.01&&other<.01;
   },s=>s.length===3?s:[0,0,0]]);
inquire("echo-ultrasound",
  ["計器を校正しよう。深さ 4.5 cm の反射波は 60 μs に現れる。幅 20 μs の窓の中央に置き、表示深度の中心も 4.5 cm になるよう換算音速を替えよう。",
   "音は反射面まで往復する。往復時間を中心に、左右に窓幅の半分ずつを取ろう。",
   [["start",160,47],["end",204,191],["speed"],["speed"]],([a,b,c])=>a+b===120&&b-a===20&&c===1500,s=>s]);
inquire("seismic-waves",
  ["台の振幅は一定。記録ペンを左右に動かし、1～2 Hz の 5 点で測る。床の変位倍率が最も大きい丸印にペン先を合わせ、ピークに △ を残そう。",
   "白抜きの目盛りは未測定。途中で折り返しても、何度かに分けて動かしてもよい。縦軸は高いピークを圧縮している。表示は台に対する床の振幅を台の振幅で割った値。",
   [["seismograph",443,153,243,24]],s=>s[0]===1&&!s[1]&&s[2]===3&&(s[7]!=null?quakePin(s):s[5]==null||(s[4]&124)===124),
   s=>s.length>5?[1,0,0,8,124,0]:[1,0,0]],
  ["右の柱の金色のダンパーを左上の丸い穴まで引くと、同じ 5 周波数で再測定する。カーソルを動かし、変位倍率が最も下がった点を探そう。",
   "灰色の白抜きの円は装着前の測定値です。共振点の変化に加え、高周波側もどう変わったか見よう。",
   [["brace",51,58],["loss",243,153]],([f,d,m,r,mask,tag],[first])=>{
     if(f!==1||d!==1||m!==3)return false;
     if(first[7]==null)return tag==null||tag===4;
     const loss=j=>shakeRatio(first[0],first[1],j/4)-shakeRatio(f,d,j/4);
     return tag===r&&shakeTones.every(j=>loss(j)<=loss(r));
   },
   s=>s.length>5?[1,1,3,4,124,20]:[s[0],s[1],0]]);

inquire("seismic-triangulation",
  ["下のつまみを動かして観測点 A、B、C を切り替えます。各記録で、弱い揺れの始まりに上の P、大きな揺れの始まりに下の S を合わせます。両方が合うとその地点のランプが点灯します。",
   "横軸は 1 目盛り 1 秒。P 波の速さは 6 km/s、S 波は 3 km/s です。山の頂点より前の、波形が変わり始める目盛りを探します。到着時刻の差 1 秒が 6 km に相当します。",
   [["P",198,31],["S",338,161],["drum",193,211],["P",170,31],["S",282,161],["drum",343,211],["P",142,31],["S",226,161]],
   ([j,p,q,r,s,t,w])=>p===6&&q===11&&r===5&&s===9&&t===4&&w===7,s=>s]);
inquire("string-harmonic-spectrum",
  ["右のプラグを下の端子へ動かし、集音だけを見ます。上の弦をはじく位置は動かしません。偶数次の高調波を消し、第 3 高調波を残す集音位置を探そう。",
   "青は第 2 モード、紫は第 3 モードです。センサーがどちらの節にくると、対応する棒が消えるかな？",
   [["lead",450,124],["pickup",240,124]],([p,q,k])=>k===2&&p===1&&q===3],
  ["右のプラグを上の端子へ動かし、はじく位置だけを見ます。センサーは 5/6 の位置に保ちます。はじく位置を変え、第 3 高調波を消して第 2 高調波は残そう。",
   "3 本目の棒を見ながら、第 3 モードの節になる 2 通りの位置を探そう。",
   [["lead",450,40],["plectrum",300,40]],([p,q,k])=>k===1&&q===5&&[2,4].includes(p)]);
inquire("noise-barrier",
  ["左の車から測定用の糸を引き、壁の上を越えて右の窓に結ぶと糸が張る。試験音を切り替え、回り道が直線より半波長以上長くなる音を探そう。",
   "音速は 340 m/s とする。音の高さが変わっても経路は同じだ。Δ は余分に進む距離。音を変えると分母の λ はどう変わる？",
   [["cord",228,103,440,115],["tone"]],([p,q,top,miss,f,wire])=>wire&&(Math.hypot(p,3.5)+Math.hypot(20-p,.5)-Math.hypot(20,4))*f/340>=.5,()=>[7,13,0,0,680,1]]);
inquire("resonance-tube-sound-speed",
  ["2 本の音さで同じ閉管の最初の 3 つの共鳴ピークを測りましたが、1 つ記録が抜けました。58 cm は 425 Hz の第 2 ピークです。4 枚の記録を振動数と次数に合う場所へ移し、抜けた箇所は空けておきます。",
   "同じ振動数では隣り合うピークの間隔は一定です。同じ次数なら、振動数が低いほど管長は長くなります。別のカードに重ねると交換でき、下に戻すと取り出せます。",
   [["tag2",405,129],["tag0",177,129],["tag1",177,67],["tag3",405,67]],([a,b,c,d])=>a===3&&b===0&&c===5&&d===2,s=>s]);
inquire("ripple-tank",
  ["浅い側の底板の高さを選ぶ。どちらかの波の山を動かすと両側が同時に再生される。深い側の山が1波長進んで破線に届いたとき、浅い側で進んだ距離を記録しよう。",
   "右下の断面図で底板を上下できる。長波の速さは水深の平方根に比例する。深い側の波長は 6 cm。底を上げるとどちらの波長が短くなる？",
   [["crest0",226,51]],([t])=>12*t/20===6,s=>s]);
inquire("sound-interference",
  ["逆位相のスピーカーを 6 m 離して置きます。A を中央に移し、下のレールに沿って B を右隣の音の節まで動かします。二つの節の間に戻り、最も強い位置で B を止めます。",
   "A を動かすと B は同じ位置に戻り、前の記録が消えます。下のレールを右へ進み、曲線が山を越えてゼロに戻ったら、最初の山まで戻ります。何回かに分けて動かせます。",
   [["dock",240,61],["listen",270,169,300,169],["listen",270,169]],([a,b,p,,mode,peak])=>p===1&&a===6&&b===7&&(mode===-1||peak>=8),s=>s]);
inquire("sound-vacuum",
  ["水色の防振シートをベルの下に入れ、支点を全部覆います。ポンプを上まで引いて圧力を初圧の 1 割にし、音の強さの合計 I を記録しよう。",
   "下の列は八つの支点での防振状態です。ポンプを上まで引くたびに圧力が直前の 1/10 になります。",
   [["insulator",127,145],["stroke",410,25]],([k,d])=>k===1&&d===1,s=>s],
  ["圧力はそのままで防振シート全体を右に引き抜きます。支点が一つずつ露出すると、音の強さの合計 I はどう変わるかな？",
   "同じ圧力で測れば音の強さの差を台座の違いに帰せます。排気しすぎたら空気を入れてやり直そう。",
   [["insulator",223,145]],([k,d])=>k===1&&!d,s=>s]);

inquire("snell",
  ["光が空気から屈折率 1.33 の水に入る。まず入射角を 45° にし、槽の底の受光器を動かして円い開口部を緑の光点に合わせよう。",
   "入射角は i、屈折角は r。元の直線をたどらず、屈折後の光を追おう。",
   [["lamp",160,30],["receiver",296,216]],([x,d,k])=>!k&&x===160&&Math.abs(d-240-90/Math.sqrt(2*1.33**2-1))<2,s=>s]);
inquire("mirror",
  ["焦点距離 10 cm の凹面鏡で、物体を 6 cm の位置に置く。鏡の後ろの予測位置に幕を置こう。倍率が 1 より大きければ、幕に像が映るだろうか。",
   "反射光が実際にどちらに進むか見よう。物体を動かしたら幕を置き直す。",
   [["object",160,183],["screen"]],([p,x,y,k])=>p===60&&k===1,s=>s]);
inquire("lens",
  ["焦点距離 10 cm の凸レンズで、まず物体の半分の高さの鮮明な倒立像を作ろう。",
   "物体を焦点距離の2倍より遠くに置こう。スクリーン上で2本の光が交わったら、像距離と物体距離の比 q/p を確かめよう。",
   [["objectRail",55,180],["screenRail",280,193]],([p,q])=>p===2*q&&p*q===10*(p+q),s=>s]);
inquire("lens-displacement",
  ["物体距離 30 cm 未満の側で鮮明な像を撮り、そこからレンズをスクリーン側へ 1 cm ずらして 2 色の光のずれを見よう。",
   "レンズ台を動かし、上の小窓の 2 本の線がつながったら撮影。残った金色の印から移動距離を測ろう。",
   [["slider",120,188],["photo"],["slider",125,188]],([p,a,b])=>a>0&&a<30&&!b&&p===a+1,s=>s]);
inquire("double-slit",
  ["最初の穴を中央の 0 に固定してフィルム R 上の右端の照準を動かし、三つの穴を連続した明線の中心に合わせよう。",
   "右端は 2 次の明線。0 から右端までには二つの間隔がある。上の光強度の曲線と照らし合わせよう。",
   [["spacing",378,102]],([p])=>p===6,s=>s],
  ["A、B はそれぞれ 1 か所を変更した。フィルムを切り替え、平行移動だけで 3 本の目印を連続する明線に合わせられる方を探そう。右にずれた距離を記録しよう。",
   "下の微動つまみでマスクをずらします。穴を三つとも合わせても穴と穴の間に明線が残るなら、もう一方のフィルムを試そう。",
   [["swap"],["offset",376,204]],([p,s,b])=>b===1&&p===6&&s===2,s=>s.length>4?[0,4,1,0,4,0]:s]);

inquire("diffraction",
  ["波長 500 nm、スリット幅 100 μm。台を動かしてスクリーンまでの距離を選べる。中心の左か右の最初の暗線に受光部を置き、中央の明線の半幅を測ろう。",
   "中心は x＝0。どちら側でも、光の強さが初めてゼロになる点が明線の端だ。スクリーンの距離を変えるとその位置も変わる。",
   [["photodiode",360,160]],([a,x,l,r,D=20])=>a===100&&Math.abs(x)===D/2,s=>s]);
inquire("polarization",
  ["直交する 2 枚の偏光板の間で中間板を 1 枚だけ回し、透過率が最大になる位置を探そう。最後の強度を元の 1/4 以上にする。",
   "中間板は最初の板から光を受け、最後の板にも送る。両側の角度差が同じときの値を見よう。",
   [["first",207,67]],([p,q,k])=>!k&&p===45,s=>s],
  ["最適な 45° の位置を保ち、2 枚目の中間板を追加して 1 枚目の中間板と軸を平行にしよう。1 枚増やすだけで明るくなるだろうか。",
   "中間の 2 枚が同じ方向なら、その間で偏光の向きは変わらない。",
   [["insert"],["last",326,67]],([p,q,k])=>!!k&&p===45&&q===p,s=>s]);
inquire("dispersion",
  ["頂角8°のプリズムで4本のスペクトル線が見える。偏角の小さい側と大きい側の遮光板を動かし、赤だけが通る最も広い開口を探そう。縁に重なる光も通るものとする。",
   "1 目盛りは 0.1°。赤の左右で一番近いスペクトル線を見て、それぞれの遮光板を調節しよう。",
   [["left",118,77],["right",182,137]],([l,r])=>l===39&&r===43,s=>s]);
inquire("grating",
  ["赤と紫の光が格子に垂直に入る。回折格子を替え、650 nmの赤の＋2次光がちょうど格子面に沿って進むようにしよう。水平位置から円弧に沿って両色の1次光を通り、赤い白抜きの丸で止めよう。",
   "θ は格子面の法線から測る。2次光の光路差 d sin θ は波長の2倍。破線と白抜きの丸は回折角が90°になる限界で、この光は前方のスクリーンには届かない。",
   [["plate"],["scan",232,145,217,112,160,53,70,27]],([d,a,m])=>d===1300&&a===90&&m===3,s=>s]);
inquire("critical-angle",
  ["ガラスの上に水を入れた。光源を動かし、反射による進路の変化が 90° のときに屈折光が出るか観察しよう。非偏光で境界は一つだけ考える。",
   "入射光と反射光の向きを比べる。直角に曲がったとき、ガラスの上にも透過光がある？",
   [["incident",162,188]],([k,a])=>k===133&&a===45,s=>s],
  ["主光線より入射角が 5° 小さい参照光を加える。水の屈折率は 1.33。主光源を動かし、主光線は全反射して参照光はまだ透過する状態にしよう。臨界角はどの2目盛りの間？",
   "左は主光線の透過率、右は参照光の透過率。両方とも透過しなければ、全反射が始まる角度を見分けられる？",
   [["incident",140,156]],([k,a])=>k===133&&1.5*Math.sin(rad(a))>1.33&&1.5*Math.sin(rad(a-5))<=1.33,s=>s]);
inquire("refraction-slab",
  ["1 枚目は厚さ 12 mm、屈折率 1.5 のガラス。2 枚目は屈折率 1.33 のまま厚さをそろえ、逆に傾けよう。横ずれは完全に消えるだろうか。",
   "角度を正と負に分ける。厚さをそろえてもずれが残れば、両板内の屈折角を比べよう。",
   [["flip"],["thick",325,211]],([s,h,k])=>s===-1&&h===12&&!k,s=>s],
  ["材質はまだ替えない。屈折率 1.33 の 2 枚目を逆向きにして厚くし、横ずれの合計が初めて負になる最小の整数 mm を求めよう。",
   "Δ の符号に注目。矢印キーで厚さを微調整し、正負が切り替わる隣り合う目盛りを探そう。",
   [["thick",389,211]],([s,h,k])=>s===-1&&!k&&h===16,s=>s]);
inquire("optical-instruments",
  ["焦点距離 12 cm の対物レンズに対し、まず角倍率が 3 倍になる接眼レンズを選び、光が平行に出るように合わせよう。",
   "倍率は接眼レンズの焦点距離で決まる。焦点のずれ ΔF をゼロにしよう。",
   [["ocular"],["ocular"],["tube",316,195]],([f,d])=>12/f===3&&d===12+f,s=>s]);
inquire("malus-law",
  ["連結棒で検光子の角度をそろえる。入射光の偏光方向は A が 15°、B が 75°。両方の透過率を 75% にしよう。",
   "2 つの偏光方向の間で対称軸を探そう。同じ角度でどんな透過率でも実現できるとは限らない。",
   [["A",170,66]],([a,b,k])=>a===45&&a===b&&k===1,s=>s]);
inquire("thin-film",
  ["くさび形の膜に沿って2色プローブを動かし、500 nm の反射が消える2か所で止めよう。装置が厚さを記録する。600 nm の反射で2か所を見分けられるかな？",
   "空気中から垂直に入射する。膜の屈折率は 1.25 で、基板より小さい。反射光2本は同じ振幅とし、値はピークに対する割合を示す。膜厚の最小目盛りは 20 nm。",
   [["probe",140,83],["probe",340,83]],([h,a,b])=>a>0&&b>0,s=>s]);
inquire("fizeau-light-speed",
  ["毎秒20回転、光速は 3×10⁸ m/s とする。歯車を1つ選び、反射鏡を遠ざけ、戻り光が初めて歯で完全に遮られる距離を探そう。",
   "光は行きと帰りの両方を進む。元のすき間に歯が来ると右上の光度計がゼロになる。暗点が2つあるなら光源に近い方を選ぼう。",
   [["baseline",255,194]],([l,z])=>l*z===3750,s=>s]);
inquire("shadow-pinhole",
  ["右の微動台をドラッグ。穴を左右に動かして像の大きさを、上下に動かして位置を調整し、倒立像を金枠に合わせよう。",
   "矢印の高さは 60 mm、金枠は 30 mm。穴の前後にできる三角形の底辺と高さを比べよう。",
   [["raise",389,120]],([y,q])=>y===120&&q===75,s=>s]);
inquire("rgb-color-mixing",
  ["横の照明を消した状態で、主照明の総量を 4 目盛に保ち、左の光の赤緑青の比率を右の色見本と合わせて明るさの差を見よう。",
   "三角形の角に近いほど、その原色の割合が増える。左右の数値は同じ比率かな。",
   [["mix",132,104]],([r,g,t])=>r===6&&g===3&&t===4,s=>[...s,4,6,8]]);
inquire("fiber-optics",
  ["比較片でクラッドの屈折率を予測し、光 A の入射点を動かして測定しよう。入口での角度の差は 2°。一方だけが漏れる境目を探し、予測を実測に合わせよう。",
   "青い破線は予測した境目。その右側で全反射する見込みだ。点が右に寄るほど入口での角度は小さくなる。比較片で変わるのは予測だけ。測定すると実測値が記録される。",
   [["standard",126,186],["pair",238,46],["flash"]],([a,k,g,l])=>fiberBounded(g,l,fiberIndex[k]),
   s=>s.length===7?[s[2],s[1],s[2],s[3],s[4]]:s]);
inquire("human-eye",
  ["右のレバーを両端に動かし、眼が調節を緩めた状態と最大限に調節した状態をつくる。それぞれ左の視標を動かし、像距離 q が 20 mm になる裸眼の遠点と近点を測ろう。",
   "視標の目盛りは物体距離の逆数。金色の線が網膜を表す。像が網膜の後方なら視標を遠ざけ、手前なら近づける。合焦すると自動で記録される。",
   [["muscle",427,158],["chart",32,94],["muscle",427,30],["chart",92,94]],([D,h,b])=>b===3,([D])=>[D,1,0,0,0,0]]);
inquire("camera-exposure",
  ["カメラを固定し、絞りを f/8 にする。読み値の最後の二つはゼッケンと背景のぶれ。下の後幕を動かし、ゼッケンのぶれが 4 px 以下となる最長の露光時間を探して撮影しよう。",
   "8 ms の試し撮りのぶれから、ゼッケンが 1 ms に何画素動くか求めよう。シャッターの小目盛りは 0.5 ms。露光時間を短くすると露光量がどう変わるかにも注目。",
   [["time",258,211],["snap"]],([f,t,k])=>f===8&&t===2&&!!k,([f,t])=>[f,t,0,0,14,2*t]]);
inquire("lens-combination",
  ["入口では上が▲、下が●。後ろのレンズ台を動かし、凸レンズ2枚で光束の幅を2倍に広げよう。右のスクリーンを8 cm以上動かし、幅が一定か確かめて2つの印の並びを観察しよう。",
   "下の目盛りは共通で、前のレンズが 0 cm。前のレンズで光が集まる位置と、後ろのレンズの前側焦点が一致すると出射光は平行になる。調整後は再び測ろう。",
   [["mount",230,190],["screen",440,190]],([f,g,d,z,a,b])=>d===f+g&&b-a>=8,s=>[...s,0,0]]);
inquire("photometry-inverse-square",
  ["水平に置いた絵 2 枚の中心は 3 m 離れている。500 cd の点光源を高さ 1.5 m 以上につり、両方の中心を 64 ± 0.5 lx にしよう。",
   "左右に動かして等しい明るさを探し、高さを変えよう。斜めに入る光ほど広い面に分散する。",
   [["position",175,100]],([a,h])=>!a&&h===2,s=>s]);
inquire("prism-spectrometer",
  ["望遠鏡の照準は入射光の進む向きと40°の角度を保つ。入射アームの微調整レバーを動かし、金色の線が中央の緑の帯に入る2つの入射角を探そう。それぞれの出射角も比べよう。",
   "左上の曲線に偏角 δ が記録される。金色の線が中心から離れるほど、δ と 40° の差が大きい。谷底の両側で帯に合わせ、指を離すと記録される。",
   [["incidence",60,208],["incidence",270,208]],([i,g,a,b])=>a&&b,s=>[...s,s[0],s[0],s[0],362,421]]);
inquire("fresnel-diffraction",
  ["半径 2 mm の円孔を照らす。光軸に沿って検出器を動かし、下の光の強さのグラフで、別々の二つの谷底に「暗点記録」を押そう。",
   "通った範囲の曲線が残る。谷底に戻り、強さが一帯の 3% 未満になると記録ランプが点灯する。",
   [["sensor",328,51],["log"],["sensor",178,51],["log"]],([d,l,h,a,b])=>a&&b,([d,l,h,a,...rest])=>[a,l,h,a,...rest,208,215]]);
inquire("lens-focal-measurement",
  ["光源からレンズまで 10 cm。左で入射光孔の高さを調整できる。金色の戻り光が両方ともレンズ内に収まる最も遠い整数目盛に鏡を動かそう。",
   "鏡を左右に動かし、あと1目盛遠くすると戻り光が消えるところを探す。光孔の高さを変えて距離を比べよう。",
   [["mirror",404,112]],([p,d,lo,hi,h=34])=>d===Math.floor(15*(75/h-1)),([p,d,lo,hi,h])=>h==null?[p,d,d,d]:[p,d,d,d,h]]);
inquire("apparent-depth",
  ["水の屈折率は 4/3。硬貨を上下して実際の深さを選ぶ。入射角 5° で観察し、実際の深さを屈折率で割った近似の見かけの深さに比較針を置こう。",
   "左の大目盛は 3 cm。針先の高さで左右の光点がどれだけ離れるか見よう。",
   [["pin",180,168]],([i,d,held,h=12])=>d===.75*h,s=>s]);
inquire("plane-mirror",
  ["光源と受光器は壁から等距離にある。短い鏡を固定したまま、弧の目盛りに沿って光源を回し、反射光を受光器の中心に当てよう。",
   "1 目盛りは 4°。同じ角度ずつ回すとき、壁の光点は毎回同じ距離だけ動くかな。入射角と反射角も比べよう。",
   [["turn",150,137]],([x,a])=>a===240,s=>s]);
inquire("brewster-angle",
  ["自然光を空気からガラスへ入れる。光源を動かし反射光と屈折光を直角から 2° 以内に。消える反射成分を確認し、左下の表示器の偏光 D₀ を選ぼう。",
   "入射角 i と屈折角 r の和を 90° と比べる。下の p と s は偏光成分ごとの反射率への寄与を示す。",
   [["light",127,82]],([a])=>a>=55&&a<=57,s=>s]);
})(window.ProbeLab);
