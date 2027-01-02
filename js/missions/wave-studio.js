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
lab("spring","磁扣釋放器","換配重，移右側卡榫。用不超過 1 J 讓車速仍在中央達 1 m/s。把左光閘放在動能和彈性位能相等處，放手試車。","到中央時起始儲能全變成動能。車繼續向左，彈簧開始壓縮。儲能隨形變平方增加，壓縮量減半只剩四分之一。",
 [4,4,0],[["weight"],["latch",295,91],["testgate",184,154]],([m,x,f,g=0,mode=0],u)=>{
  const live=u.final&&mode>=0,scale=live?6.5:8,amp=j=>Math.sqrt(50*j),notch=(a,sign)=>Array.from({length:8},(_,j)=>amp(j+1)).reduce((v,w)=>Math.abs(230+scale*sign*w-a)<Math.abs(230+scale*sign*v-a)?w:v);
  if(u.final&&!live)u.archive?.("選車重，拉開 100 N/m 彈簧後釋放。讓台車以 1 m/s 通過中央，儲能不得超過 1 J。","起點的彈性位能在中央轉成動能。質量越大，達到相同速度所需能量越高。");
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
      u.legacy("mass","換車",()=>old(exchange,x,0),"tap");
      u.legacy("pull","拉開台車",a=>old(m,tick((a-230)/8,1,20),0));
      u.legacy("letgo","解鎖測速",()=>old(m,x,1),"btn");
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
    u.tap("weight","更換台車配重",68,183,()=>[exchange,x,0,g,1]);
    u.drag("latch","調整磁扣儲能",d,91,(a,b)=>a>=256&&a<=377&&b>=40&&b<=164?[m,notch(a,1),0,g,1]:keep(),n(x)+" cm · "+n(e)+" J");
    u.drag("testgate","移左光閘並試車",gate,154,(a,b)=>a>=86&&a<=197&&b>=92&&b<=197?[m,x,1,notch(a,-1),1]:keep(),g?"−"+n(g)+" cm":null);
    const meter=f?(cross?"U "+n(U)+" J · K "+n(K)+" J":"未到左閘"):"U / K ?";
    return [!!f&&cross&&e<=1+1e-8&&Math.abs(v-1)<.001&&Math.abs(U-K)<1e-8,
      m+" kg · E "+n(e)+" J · "+(f?n(v,3)+" m/s":"v = ?")+" · "+meter,
      !f?"左右兩列圓點每格差 0.25 J。照重車那次的速率，車重減半時需要多少能量？":
      !cross?"光閘放得太遠，台車已經折返。比較左閘到中央和卡榫到中央的距離。":
      e>1||Math.abs(v-1)>=.001?"先看中央速率與卡榫儲能。換配重後，重算通過中央需要的動能。":
      "左閘的紫條是壓縮儲能，藍條是剩下的動能。車越過中央越遠，哪一條會變長？"];
  }
  u.tap("mass","換車",68,159,()=>old(exchange,x,0));
  u.drag("pull","拉開台車",d,91,a=>old(m,tick((a-230)/8,1,20),0),x+" cm · "+n(e)+" J");
  u.btn("letgo","解鎖測速",()=>old(m,x,1));
  return [!!f&&e<=1&&Math.abs(v-1)<.001,m+" kg · "+x+" cm · "+n(e,3)+" J · "+(f?n(v,3)+" m/s":"v = ?"),e>1?"磁扣儲能超限，換輕車。":"質量不變時，把伸長加倍會怎樣？"];
});

lab("pendulum","擺鐘的兩張門票","底片從上一張票開始，每格相隔 ¼ T。把金色讀頭移到向右過中央的影格。轉左輪或移動紫色讀頭，先隔半個週期比較兩張票的箭頭，再讓下一張也向右過中央，且剛好隔一週期。","底片記下擺錘在左、中央還是右。通過中央時，從前後兩點能辨認方向。相隔半個週期會到同一處，但朝向相反。",
 [0,-1,-1],[["reader",90,203],["gap",123,87],["gap",75,135]],([k,a,b,gap=1,mode=0,start=-1,half=0],u)=>{
  const live=u.final&&mode>=0;
  if(u.final&&!live)u.archive?.("順時針轉動左側節拍輪，每格經過 ¼ T。擺錘向右通過中央時打卡，兩張票要恰隔一個週期。","中央每週期會經過兩次，同向穿越才是同一相位。");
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
  u.legacy("step","前進 ¼ T",()=>old(k+1,unproven?-1:a,unproven?-1:b),"btn");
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
      u.legacyTrace("wind","順時針轉動節拍輪",...notch(k),wind);
      u.legacy("stamp","光閘打卡",stamp,"tap");
      u.legacy("clear","清空票券",clear,"btn");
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
    u.drag("reader","沿底片選第一張票",x(slot),182,(p,q)=>
      p>=23&&p<=256&&q>=157?clock(tick((p-40)/25,0,8),gap):[k,a,b,gap,mode,start,half],start<0?null:"+"+n(start/4)+" T "+ticket(a));
    u.drag("gap","轉動雙曝光間隔輪",...pointer(gap),(p,q)=>{
      const d=Math.hypot(p-75,q-87);
      if(d<28||d>76)return [k,a,b,gap,mode,start,half];
      const pos=Math.round(Math.atan2(p-75,87-q)*8/tau);
      return clock(start,(pos+8)%8||8);
    },"Δt "+n(gap/4)+" T");
    // Both mechanisms drive the same exposure interval. A second
    // carriage never advances time or changes the first exposure.
    if(start>=0)u.drag("exposure","沿底片移第二讀頭",x(slot+gap),226,(p,q)=>
      q>=163&&p>=x(slot+1)-12&&p<=x(slot+8)+12?clock(slot,tick((p-x(slot))/25,1,8)):
      [k,a,b,gap,mode,start,half],"+"+n((slot+gap)/4)+" T "+ticket(b));
    const phase=hit(a)&&hit(b)?(right(a)===right(b)?" · 同相":" · 反相"):"";
    return [right(a)&&right(b)&&gap===4&&!!half,ticket(a)+" / "+ticket(b)+" · Δt "+n(gap/4)+" T"+
      (start<0?"":" · #"+slot+" → #"+(slot+gap))+phase+(half?" · 半週期已對照":""),
      start<0?"R 是右端，L 是左端，中線是過閘。從左讀到右，找由下往上穿越中線的點。":
      !hit(a)||!hit(b)?"端點沒有票。先讓兩個讀頭都碰到中線上的亮點。":
      !right(a)&&!right(b)?(gap===4?"兩張票同相，間隔也對，但都向左。保留間距，移動金色讀頭換個起點。":
        "兩張票同相，但都向左，還隔了兩個週期。先找相鄰兩次向右過閘的影格。"):
      !right(a)?"先看金色讀頭。往後讀一格，擺錘到了左端還是右端？":
      !right(b)?(gap===2?"兩次都經過中央，斜線卻反向。沿底片往後找，下一次同相過閘在哪一格？":
        "兩張票的箭頭相反。看看兩個讀頭之間，是否已經有一次向右過閘？"):
      gap>4?"兩票中間還有一次向右過閘。要量一個週期，換成相鄰兩次。":
      gap===4&&!half?"這組間隔的箭頭一樣。還要把間隔輪轉到半個週期，從向右過閘的影格比較兩張票的箭頭，再回到一個週期。":
      "同樣的位置與方向再現了。看看兩讀頭之間略過幾次反向過閘。"];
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
  u.trace("wind","順時針轉動節拍輪",...notch(k),wind);
  u.tap("stamp","光閘打卡",240,203,stamp);
  u.btn("clear","清空票券",clear);
  const right=t=>t%4===1,dir=t=>t<0?"—":right(t)?"向右":"向左";
  const now=k%2?dir(k):k%4?"右端":"左端",both=b>=0,dt=(b-a)/4,interval=dt===(u.final?1:.5);
  const facing=right(a)&&right(b);
  const pair=both&&u.final&&right(a)===right(b)?facing?"兩票向右":"兩票向左":dir(a)+" / "+dir(b);
  const read=n(k/4)+" T "+now+" · "+pair+(both&&u.final?facing?" ✓":"，方向不符":"")
    +(both?" · 間隔 "+n(dt)+" T"+(interval?" ✓":"，間隔不符"):"");
  const hint=both&&interval&&!facing?"間隔正好一個週期，兩票卻都向左。清空票券，改在向右通過中央時打卡。":
    a>=0&&!right(a)?"第一張票記到向左通過。確認題目指定的方向，清空票券後再試。":
    both&&!right(b)?"第二張票記到向左通過。清空票券，兩次都在向右時打卡。":
    both&&!interval?"方向符合，但間隔太長。相鄰兩次向右過閘之間要走幾步？":
    k%2===0?"光閘在中央，端點不會出票。":"對照目前方向與票上方向，兩張票都要記到向右通過。";
  return [facing&&b-a===4,read,hint];
});

lab("shm-energy","縫合相空間軌道","經過 ¾ T，滑塊在哪裡，正往哪一邊走？先把光閘移到預測位置。上排偵測向右，下排偵測向左。沿等能圓從金點順時針轉曲柄，抵達預測時刻再放開。","半個週期後，位置和速度都反向。再過四分之一週期，水平位置取代了原來的垂直投影，動能與彈性位能的占比也互換。",
 [-2,1,0,0,0],[["sensor",323,208],["coast",168,27,227,62,244,129,209,188,142,205,83,170]],([x,v,p,q,miss,g=0,mode=0,turn=0,dir=0],u)=>{
  const live=u.final&&mode>=0;
  if(u.final&&!live)u.archive?.("拖動位置與速度，接上半徑 5 的能量圓。振子在右側向左回程，動能佔 64% 時記下起點，再沿圓弧描到四分之一週期後的相點。","兩軸為 x 和 v/ω。圓上各點總能相同，四分之一週期後相點順時針轉過直角。");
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
    if(!mode)u.legacy("state","移動相點",choose);
    u.drag("sensor","定向光閘",X(g),rail,(m,r)=>
      m>=285&&m<=456&&r>=126&&r<=230?[a,h,0,0,0,tick((m-371)/12,-5,5),1,0,r<175?1:-1]:keep(),"x? "+g+" "+(dir>0?"→":dir<0?"←":"?"));
    u.trace("coast","沿等能圓轉曲柄",...point(0),path=>{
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
      miss===1?"曲柄不能倒轉或切過圓心。沿圓走，轉彎時多留幾個點。":
      miss===2?"放手時看格點的兩座標，平方和要等於 25。":
      !turn?"先把兩個座標都變號，就到半圈。再順時針轉直角，讀曲柄的水平投影。":
      !quarter?"先看經過的時間和速度正負。回到同一位置，移動方向也可能相反。":g===x&&dir*v<=0?"通過位置相同，方向也相同嗎？看曲柄銷在水平軸上方或下方，再選一排。":"把這次的水平位置投到光閘刻度，重試時確認垂直分量也相符。"];
  }
  if(p&&x!==p)collar(b,c,mint,5);
  if(!p)u.drag("state","移動相點",b,c,choose,"("+x+", "+v+")");
  if(p){
    const a=155+18*p,b=116-18*q;
    C(a,b,6,mint);W(368,179,"+ T/4",mint);
    const theta=Math.atan2(-q,p);
    u.trace("track","沿等能圓描相點",a,b,points=>{
      const end=points.at(-1);
      const arc=points.every(([h,k])=>Math.abs(Math.hypot(h-155,k-116)-90)<23)
        &&u.trail(points,155+90*Math.cos(theta+Math.PI/4),116+90*Math.sin(theta+Math.PI/4),23);
      return arc?[tick((end[0]-155)/18,-5,5),tick((116-end[1])/18,-5,5),p,q,0,0,-1]:[p,q,p,q,1,0,-1];
    });
    if(miss)W(368,208,"r ≠ 5",red);
    if(x===q&&v===-p)line(32,t=>[155+90*Math.cos(theta+t*Math.PI/2),116+90*Math.sin(theta+t*Math.PI/2)],mint,4);
  }
  u.btn("store","記下起點",!p&&e===25&&x>0&&v<0&&f===64?()=>[x,v,x,v,0,0,-1]:null);
  return [!!p&&x===q&&v===-p,"x = "+x+" · v/ω = "+v+" · r² = "+e,miss?"沿藍色圓弧移動。若切過圓內，總能量就不再相同。":p?"順時針轉四分之一圈，兩軸的讀數如何交換？":e!==25?"兩軸讀值的平方和要等於半徑平方。":"用速度正負分辨向左或向右。"];
});

lab("damped-oscillation","阻尼器的兩次制動",
 "從筆尖畫過四列，排出每輪制動。三排表示保留全部、半份或四分之一能量。讓振幅從 16 cm 起，第二輪後至少 10 cm，第四輪後 4 cm。拉左尺預報第二輪剩餘能量。",
 "機械能跟振幅平方成正比。正方形邊長少一半，面積只剩四分之一。即使終點振幅相同，中途的能量也可以不同。",
 [0,0,0,0,8],[["strip",226,165,294,190,362,215,430,190,445,190],["budget",127,210]],(s,u)=>{
  const live=u.final&&!(s[7]<0);
  const old=v=>u.final?[...v.slice(0,7),-1]:v;
  if(u.final&&!live)u.archive?.("振幅從 16 cm 起，每輪制動後減半。安排四輪，第二輪後至少 10 cm，結束降至 4 cm。再用左圖的正方形面積表示第二輪剩餘的能量比例。");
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
  if(!s[7]||!live)u.legacy("energy","第二輪剩餘能量",x=>{const v=tick((x-96)/18,0,16);return old([...s.slice(0,4),v,Math.sqrt(v),Math.sqrt(v)])});
  const square=(p,q)=>{
    if(p<10||p>176||q<34||q>200)return s;
    const a=tick((p-25)/34,0,4),b=tick((185-q)/34,0,4);
    return old([...s.slice(0,4),a*b,a,b]);
  };
  if(live){
    if(!s[7])u.legacy("square","用振幅畫能量方格",square);
    for(let j=0;j<=2;j++){
      L(211,165+25*j,448,165+25*j,dim,1.3);
      W(462,165+25*j,["1","½","¼"][j],ink,15);
      for(let i=0;i<4;i++)C(226+68*i,165+25*j,5,bg,steel,1.5);
    }
    const stops=s.slice(0,4).map((b,j)=>[226+68*j,165+50*b]);
    P(stops,gold,2.5);for(const p of stops)C(...p,5,gold);
    collar(192,165,ink);
    u.trace("strip","沿時間紙編排制動",192,165,pts=>{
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
    u.drag("budget","預報剩餘能量",25+34*index,210,(p,q)=>{
      if(p<9||p>177||q<177)return s;
      const r=2**tick((p-25)/34,0,4),w=Math.sqrt(r);
      return [...s.slice(0,4),r,w,w,s[7]===1?1:2];
    },n(6.25*r)+"%");
    const goal=mid>=10&&Math.abs(h-4)<1e-8;
    return [s[7]===1&&goal&&Math.abs(16*r-mid*mid)<1e-7,
      "A₂ "+n(mid)+" cm · A₄ "+n(h)+" cm · E₂? "+n(6.25*r)+"%",
      !s[7]?"制動筆每跨一列就記一輪。最下排讓振幅減半，中排只把能量減半。":
      mid<10?"第二輪的振幅降太多。把較強的制動移到後半段。":
      !goal?"比較第二輪和末輪。兩次保留一半能量，等於一次保留四分之一。":
      "方格面積代表能量。若振幅是原本的 1/√2，面積還剩多少？"];
  }
  u.drag("square","用振幅畫能量方格",x,y,square,n(4*w,1)+" × "+n(4*z,1)+" cm");
  return [mid>=10&&h===4&&r===mid*mid/16&&w===z,
    "A₂ = "+mid+" cm · A₄ = "+h+" cm · E₂/E₀ = "+n(r*6.25)+"%",
    w!==z?"比較方格的兩邊，橫向和直向都要表示第二輪後的振幅。":
    mid<10?"先保留前半段的振幅。":"能量和振幅平方成正比。別忘了預測的是第二輪，而非第四輪。"];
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
  [-2,62,"back2","向左推 2"],[-1,174,"back1","向左推 1"],
  [1,306,"ahead1","向右推 1"],[2,418,"ahead2","向右推 2"]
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
    u.legacy("kick","拖擺錘施短推",kick);
    u.legacy("strike","沿切線推鞦韆",(x,y)=>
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
    u.drag("launch","沿切線推鞦韆",240,129,(x,y)=>{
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
  u.btn("again","重新起擺",count?()=>swingState():null);
  const read="1 / 2 · "+"首推"+" "+pair(2,launched);
  if(!d)return [false,"0 / 2 · v₀ = +2 m/s · L = 4 m · g = 10 m/s²",""];
  if(!launched)return [false,read+" · "+"座板停住了。再推一次會從原來的初速重試。",""];
  if(!j)return [false,read+" · "+"折返回到底部"+" "+signed(-launched)+" m/s · "+sums,""];
  const at="θ = "+angle+"°";
  if(!hit)return [false,"1 / 2 · "+at+" · "+"推手超過折返角，沒有碰到座板。"+" · "+n(apex,1)+"° · "+sums,""];
  const note=Jy?"合衝量還有鉛直分量。":!bottom?"座板停在最低點，重新起擺。":bottom!==2?"比較兩推的功，它們能相消嗎？":Math.abs(Jx)!==2?"速率已回復，兩次推力的合衝量符合條件嗎？":"";
  return [false,"2 / 2 · "+at+" · "+"回擺時第二推"+" "+pair(before,after)+" · "+sums+" · "+"底部速率"+" "+n(bottom,3)+" m/s"+(note?" · "+note:""),""];
}

lab("resonance","鞦韆的定向推手",
 "先沿剛才施推的方向起擺。從左側筆尖畫過三條直線，排出三次過最低點的推量。往上是右推，往下是左推，中線不推。讓合衝量為零、末速率達 6 m/s。",
 "三次手推的衝量可以相消。每次過最低點時若推力都順著當時的速度，三次仍全做正功。其間繩張力與重力也會改變動量。",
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
    u.trace("score","畫三次推量",223,97,pts=>{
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
  if(old)u.legacy("kick","拖擺錘施短推",free?push:null);
  const strike=free?(x,y)=>Math.abs(y-156)<=34&&x>=53&&x<=427?push(x):[k,v,p,...imp]:null;
  if(u.final){if(old)u.legacy("strike","沿切線推鞦韆",strike);}
  else u.drag("strike","沿切線推鞦韆",240,156,strike,k?"Δv "+imp[k-1]+" m/s":null);
  imp.forEach((d,i)=>{
    const x=u.final?93+146*i:123+117*i;
    R(x-45,196,90,29,steel);if(d)A(x-15*d,211,x+15*d,211,(before+d)**2>before**2?mint:(before+d)**2<before**2?red:dim);
    const work=((before+d)**2-before**2)/2;
    if(i<k)W(x,u.final?187:185,(work>0?"+":"")+work+" J/kg",work<0?red:mint,16);
    if(!d&&i<k)C(x,211,4,ink);
    before=-(before+d);
  });
  u.btn("again","重新起擺",k?()=>[0,2,0,0,0,0]:null);
  return [k===3&&Math.abs(v)===6&&p===0,k+" / 3 · |v| = "+Math.abs(v)+" m/s · ΣJ/m = "+p+" m/s · ΣW/m = "+((v*v-4)/2)+" J/kg",
    !v?"推到靜止就不會再回擺。改畫讓它繼續過最低點的推量。":k<3?"每條直線讀一次推量，每格改變 1 m/s。回擺時速度反向。":
    !p&&Math.abs(v)===6?"三次的合衝量相消，速率卻增加了。從下排比較各次做的功。":
    p?"上下格數相加需抵銷。試把其中一次的推量分給另一次。":"合衝量為零了。看下排哪一次推力反而減少動能，再調整它的方向。"];
});

lab("coupled-oscillators","只留下反相模態",
 "連桿已拆下。分別移兩車，再同步釋放。讓質心靜止，中央彈簧從最短到最長的長度差要是上次質心全行程的 3 倍。",
 "兩台等質量車若等量反向移動，質心不動。彈簧長度取決於兩車位移差，從壓縮到伸長跨過兩倍的振幅。",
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
    u.tap("gear",g?"接上同向連桿":"切換反向齒輪",240,f?53:65,()=>
      linked?[...pair(a,1-g),1]:right==null?[a,1-g,0]:resume(pair(a,1-g)));
    if(linked){
      u.drag("lever","調連動起點",150+10*a,f?75:109,lever);
      // Older interrupted records could already have been resumed with
      // the independent clamps. Preserve those transitions only on replay.
      if(!u.final)u.legacy("tow","牽引兩車到起點",tow);
      else{
        u.legacy("left","固定左車起點",left);
        u.legacy("right","固定右車起點",rightStop);
      }
    }else{
      if(right==null)u.legacy("lever","調連動起點",lever);
      u.drag("tow","牽引兩車到起點",150+10*a,f?75:109,tow);
    }
  }else{
    u.drag("left","固定左車起點",150+10*a,52,left);
    u.drag("right","固定右車起點",330+10*b,52,rightStop);
  }
  u.btn("release","同步釋放",!f&&(a||b)?()=>edition?[a,g,1,b,edition]:[a,g,1,b]:null);
  const pass=f&&!cm&&(manual?2*Math.abs(stretch)===3*old:stretch===8);
  const note=linked?(g?"看車子是彼此靠近或遠離。中央彈簧要伸長，不能壓縮。":"同向連桿使兩車一起平移。齒輪會把右車的位移反轉。"):
    !f?"兩枚圓點只表示起始位置。放手後，橫條才記下兩端之間的全行程。":
    cm?"質心也在動。比較起點相對刻線的方向和距離，兩車位移能互相抵消嗎？":
    "右尺下方每段都等於上次質心的全行程。比較金色橫條和三段合起來的長度，兩車的起點要再靠近零點，還是離得更遠？";
  return [pass,(linked&&f?"舊版紀錄 · ":"")+"CM₀ = "+cm+" cm · ΔL₀ = "+stretch+" cm"+
    (f?" · CM ↔ "+2*Math.abs(cm)+" cm · ΔL ↔ "+2*Math.abs(stretch)+" cm":"")+
    (manual?" · CM₁ ↔ "+old+" cm":""),note];
});

lab("physical-pendulum","可倒轉的擺尺",
 "兩個等重砝碼對稱移動，尺身質量忽略。選一個配重半徑，再拖兩個刀口。鬆手就掛上該端量五週期。讓兩端週期相同，刀口到質心的距離至少相差 30 cm。",
 "配重離質心越遠，轉動慣量越大。把刀口往內移，力臂也同時縮短。比較兩條記錄的波峰，看哪兩個距離會給出相同的等效擺長。",
 [30,50,0,0],[["inertia",315,24],["hang0",202,93],["hang1",390,93]],(s,u)=>{
  const [a,b,k,m,r=40,mode=0]=s,live=u.final&&mode>=0;
  const old=q=>u.final?[...q.slice(0,4),40,-1]:q;
  if(u.final&&!live)u.archive?.("回轉半徑 0.40 m。兩刀口到質心的距離至少相差 0.30 m。翻面分別計時，讓正掛與反掛週期相同。","等效擺長為 d＋r²/d。兩刀口到質心的距離乘積等於回轉半徑平方時，兩者等效擺長相同。");
  if(live){
    L(130,24,350,24,dim,3);
    for(let i of [-1,1]){
      for(let j of [20,30,40])L(240+i*2.5*j,17,240+i*2.5*j,32,gold,2);
      const x=240+i*2.5*r;
      R(x-10,13,20,22,steel,gold,3);bolt(x,24);
    }
    W(416,24,"r "+r+" cm",gold,16);
    u.drag("inertia","移右砝碼並連動左側",240+2.5*r,24,(x,y)=>{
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
    const label=i?"右刀口":"左刀口";
    if(live){
      if(!mode)u.legacy("pivot"+i,label,set);
      u.drag("hang"+i,i?"移右刀口反掛計時":"移左刀口正掛計時",a,93,(p,q)=>{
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
      u.legacy("turn","倒轉擺尺",turn,"tap");
      u.legacy("time",k?"計時反掛五週期":"計時正掛五週期",time,"btn");
    }
  }else{
    u.tap("turn","倒轉擺尺",240,122,turn);
    u.btn("time",k?"計時反掛五週期":"計時正掛五週期",time);
  }
  return [m===3&&Math.abs(a-b)>=30&&Math.abs(ts[0]-ts[1])<1e-5,"T₁, T₂ = "+ts.map((v,i)=>m&(1<<i)?n(v,3)+" s":"—").join(" / "),!live?"金色刀口是支點。各量五次擺動取平均，調過哪端就要重測該端。":m!==3?"金色刀口是剛量過的支點。配重若移動，兩端都得重測。":Math.abs(a-b)<30?"兩端都靠近配重時可能一樣快。試把一端移到配重內側、另一端移到外側。":"比較兩刀口距離的乘積和配重半徑的平方。哪一組能讓波峰一直對齊？"];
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
    u.legacy("r0","重配重",v=>[5*tick((240-v)/30,1,6),15,0]);
    u.legacy("r1","輕配重",v=>[15,5*tick((v-240)/30,1,6),0]);
    u.legacy("wire","更換扭絲",()=>[15,15,1],"tap");
    u.legacy("jaw","改變扭絲有效長度",(_,v)=>[15,15,0,tick((207-v)/4.5,4,36)]);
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
    u.drag(i?"seatB":"seatA",i?"輕配重":"重配重",h,v,(X,Y)=>{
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
  u.drag("clip","改變扭絲有效長度",454,jaw,(h,v)=>{
    const l=tick((207-v)/4.5,4,36);
    return h>=428&&v>=30&&v<=204&&l!==len?[a,b,0,l,p,q,2]:s;
  });

  const hint=!balanced?"紅點是質心。把兩錘移到同一直徑上、軸的兩側，並比較質量乘半徑。":
    !spread?"用前次的半徑作比較。即使兩列記號重合，兩錘都已經移得夠遠了嗎？":
    met?"兩列的過零記號逐一對齊。配重移遠後，扭絲有效長度怎麼補償慣量的變化？":
    !phase?"指針重合，第二列的記號卻不是四個。相位繞回起點幾次？再比較四個週期的總時間。":
    delay>0?"第二列的過零記號較疏。從線夾量到轉盤，怎麼改變這段長度來縮短週期？":
    "第二列的過零記號較密。固定配重，試著讓每次振盪花更久。";
  return [met,"CM = ("+n(x)+", "+n(y)+") cm · I = "+n(I,4)+" kg·m² · L = "+len+" cm · κ = "+n(K,5)+
    " N·m/rad · T₂ = "+n(T,3)+" s · "+passes+" 次同向過零 · Δt₄ = "+n(delay,3)+" s",hint];
}

lab("torsion-pendulum","扭擺配平盤","把兩錘往外換孔，讓半徑各至少加倍並保持配平。移線夾，讓新舊各四個週期的總時間相差不超過 0.04 s。兩列只記起動後同方向通過零度的時刻。",
 "兩盤同時從零度朝同方向起擺。上排原盤振盪四次時，下排新盤振盪 N₂ 次。指針只顯示一個週期內的進度。配平要看兩錘相對於軸的方向和質量乘半徑的大小，慣量則是質量乘半徑平方的總和。夾點越靠近轉盤，扭絲越短，扭轉常數越大。",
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
    u.drag("r"+i,i?"輕配重":"重配重",h,116,p=>{
      const s=i?[a,5*tick((p-240)/30,1,6),k]:[5*tick((240-p)/30,1,6),b,k];
      return len==null?s:[...s,len];
    });
  });
  R(121,192,169,12,steel,dim);L(130,198,280,198,bg,2);
  C(240+2*(b-2*a),198,6,red);L(240,182,240,217,dim,1,true);
  const K=.54/L0,T=tau*Math.sqrt(I/K);
  if(!u.final){
    L(307,178,307,221,gold,2*2**(k/4));W(382,199,"κ = "+n(K,3),gold,15);
    u.tap("wire","更換扭絲",307,199,()=>[a,b,(k+1)%3]);
  }else{
    u.legacy("wire","更換扭絲",()=>[a,b,(k+1)%3],"tap");
    L(454,31,454,207,dim,2);
    L(454,jaw,454,207,gold,3);R(440,205,28,10,steel,dim,2);
    ticks(459,45,459,189,32,-8,4);
    R(442,jaw-7,24,14,steel,gold);bolt(454,jaw);
    W(395,21,L0+" cm",gold,16);W(90,21,"T₁ = "+n(initial)+" s",mint,16);
    W(367,199,"κ = "+n(K,3),gold,15);
    u.drag("jaw","改變扭絲有效長度",454,jaw,(_,y)=>[a,b,k,tick((207-y)/4.5,4,36)]);
  }
  const success=len==null?I===.06&&Math.abs(T-6.28)<.01:
    a>=2*old[0]&&b>=2*old[1]&&Math.abs(T-initial)<=.01;
  return [2*a===b&&success,"CM = "+n((b-2*a)/3)+" cm · I = "+n(I,4)+" kg·m² · T = "+n(T,3)+" s"+
    (u.final?" · L = "+L0+" cm · κ = "+n(K,4):""),
    2*a!==b?"紅點要回到中線。兩邊質量不同，配重半徑要有什麼比例？":
    "扭絲原長 36 cm，κ = 0.015 N·m/rad。有效長度和 κ 成反比，週期看 I/κ 的平方根。"];
});

lab("resonance-phase-lag","重組相位箭頭",
 "另一臺驅動器的力有兩個未知分量。拖右圖雙探頭，讀舊紙帶上相隔 ¼ T 的兩筆力。移左圖力箭頭尖端，同時改變力的大小和相位，讓兩筆都吻合到 0.1 N。",
 "兩筆量測互差四分之一週期，正好對應旋轉後的兩個直角分量。先看力和位移的正負，再比較兩筆力的平方和。",
 [30,0],[["heads",323,165],["force",71,80]],([p,m,h=0,X=0,Y=0,mode=0],u)=>{
  const live=u.final&&mode>=0,old=(v,q)=>u.final?[v,q,0,0,0,-1]:[v,q];
  const set=(h,k)=>old(tick(deg(Math.atan2(Math.max(0,111-k),h-116)),0,180),0);
  if(live){
    if(!mode){
      u.legacy("phase","轉動驅動力的相位盤",set);
      for(let i=0;i<2;i++)u.legacy("sample"+i,i?"取樣 ¼ T":"取樣起點",()=>old(p,m|(1<<i)),"tap");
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
    u.drag("heads","移動成對取樣窗",x,165,(p,q)=>{
      if(p<275||p>424||q<22||q>186)return [p0,m,h,X,Y,mode];
      return [p0,m,tick((p-263)/27,1,5),X,Y,1];
    },h?h+"/8 T":null);
    u.drag("force","改驅動力的兩個分量",...P(X,Y),(x,y)=>
      x>=11&&x<=228&&y>=31&&y<=162?[p,1,h,tick((x-119)/16,-6,6),tick((144-y)/16,0,6),1]:[p,m,h,X,Y,mode],
      "("+X+", "+Y+") N");
    return [h&&m&&[0,1].every(j=>Math.abs(current(j)-record(j))<=.1),
      (h?h+"/8 T · "+(h+2)+"/8 T":"Δt = T/4")+" · |F| "+n(Math.hypot(X,Y))+" N",
      !h?"先拖右圖的雙探頭。上排是未知力的紀錄，下排是你重建的力。":
      !m?"左圖每格 1 N。時間往前，力箭頭逆時針轉動，水平投影就是當時的力。":
      "讓取樣窗落在四分之一週期和半週期，對照力箭頭旋轉後水平投影的正負。"];
  }
  if(u.final)u.archive?.("有一筆驅動力紀錄，峰值 5 N。在位移最大和再過 ¼ T 時各讀得 −3 N、−4 N。轉動相位盤，按兩個取樣點重現訊號，誤差各限 0.1 N。","把驅動力寫成餘弦波，第一筆是同相分量，第二筆是正交分量的相反數。第一筆為負表示相位差超過直角。");
  const a=rad(p),x=116+78*Math.cos(a),y=111-78*Math.sin(a);
  line(56,t=>[116+78*Math.cos(Math.PI*t),111-78*Math.sin(Math.PI*t)],steel,4);
  rim(116,111,88,-Math.PI,0,36,dim,6);A(30,111,211,111,dim);L(116,19,116,128,dim,1,true);A(116,111,x,y,gold,4);
  collar(116,111,gold,6);W(116,148,p+"°",gold);W(116,187,"F = 5 N");
  u.drag("phase","轉動驅動力的相位盤",x,y,set,p+"°");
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
    u.tap("sample"+j,j?"取樣 ¼ T":"取樣起點",px,180,()=>old(p,m|(1<<j)));
    W(395,171+37*j,(m&(1<<j)?n(v,2):"—")+" N",mint);
  });
  return [m===3&&Math.abs(values[0]+3)<=.1&&Math.abs(values[1]+4)<=.1,
    "φ = "+p+"° · F = "+values.map((v,j)=>m&(1<<j)?n(v):"—").join(" / ")+" N",
    "藍線是位移，金線是力。調相會清空取樣。先看金線在起點的正負，再用第二筆縮小角度。"];
});

// The optical gate stores the exact ten-period times, never rounded labels.
// Only the simulated instrument knows the hidden radius and local gravity.
const gateTime=cord=>10*tau*Math.sqrt((cord+5)/980);
const periodSquare=t=>(t/10)**2;
const gateSpan=(t1,t2)=>Math.abs(periodSquare(t1)-periodSquare(t2));
const ringFits=(t1,t2,span)=>t1>0&&t2>0&&Math.round(10*gateSpan(t1,t2))===span;
lab("pendulum-measure-g","遮罩裡的球心",
 "校正繩端到球心的距離。兩筆紀錄各取兩個週期，接成上方時間帶。調短繩並按光閘，讓新擺五個週期與時間帶相差不超過 0.10 s。",
 "小角度下把質量看作集中在球心，T² 與擺長成正比。兩次 T² 相減就消去了相同的球心距離。求出 g 後，兩筆時間都能反推這段距離。上方兩段時間相加才是短擺五個週期的目標。",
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
    u.drag("edge","補上球心距離",187,46+11*c,(_,y)=>{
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
      u.drag("span","轉錶圈估計平方差",x,y,(p,q)=>{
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
  u.drag("reel",final?"設定節拍繩長":"調整繩長",216+240*f,213,x=>{
    const p=left+spacing*tick((x-216)*count/240,0,count);
    return retain([p,a,t1,b,t2,c,p===l?test:0,ok,span]);
  });
  const time=!canTime?null:()=>{
    if(!final)return !a?[l,l,gateTime(l),0,0,0,0,0,0]:[l,b||a,t2||t1,l,gateTime(l),0,0,0,0];
    const fits=Math.abs(length(t1)-a-c)<.5&&Math.abs(length(t2)-b-c)<.5;
    return [l,a,t1,b,t2,c,gateTime(l),Number(fits),span];
  };
  if(final){
    u.legacy("clock","核對擺長和節拍",time,"tap");
    u.tap("compare","對齊兩條時間帶",260,146,time?()=>[...time(),1]:null);
  }else u.tap("clock","光閘計十週期",260,146,time);
  const pair=(a?a+" cm → "+t1.toFixed(3)+" s":"—")+(b?" · "+b+" cm → "+t2.toFixed(3)+" s":"");
  if(!final)return [false,"繩長 "+l+" cm · 10T · "+pair+
    (b?" · T² = "+periodSquare(t1).toFixed(3)+" / "+periodSquare(t2).toFixed(3)+" s² · 錶圈 "+(span/10).toFixed(1)+" s²":"")+
    (calibrated?" · 用未取整的 T² 算得 g = "+n(g,3)+" m/s²":""),"先用同一顆擺球測兩種繩長。"];
  const inTime=comparison?Math.abs(error)<=.10:Math.abs(beat-.75)<=.01;
  return [open&&inTime,
    (test&&!comparison?"舊版紀錄 · ":"")+"10T · "+pair+" · g = "+n(g,3)+" m/s² · 補 "+c+" cm · 短繩 "+l+" cm"+
    (test||ok?" · g₁ / g₂ = "+at(a,t1).toFixed(3)+" / "+at(b,t2).toFixed(3)+" m/s²":"")+
    (test&&!comparison?" · T/2 = "+beat.toFixed(3)+" s":" · 2T₁ + 2T₂ = "+target.toFixed(3)+" s")+
    (test&&comparison?" · 5T = "+(test/2).toFixed(3)+" s · Δt = "+error.toFixed(3)+" s":""),
    !test&&ok?"球心校正完成。上帶藍金兩段各是兩個完整週期，總長要分成五等份才是短擺的週期。":
    !test?"兩次擺長相減，球心到繩端的距離就消去了。把總時間除以十，用 L = gT² / 4π² 算擺長，單位是公尺。扣掉繩長剩下什麼？":
    !open?(at(a,t1)<g?"兩筆 g 都偏小。檢查繩端到球心這段是否補得夠長。":"兩筆 g 都偏大。比較估計擺長和由週期反推的擺長。"):
    !inTime?(error>0?"下方綠帶太長，五個週期花太久。把上帶總時間除以五，試算需要的擺長。":"下方綠帶太短。新擺走得太快，想想繩長要往哪個方向調。"):"兩個繩長得到相同的 g，節拍也符合。"];
});

lab("spring-measure-k","彈簧回零試驗",
 "用回零紀錄標出左邊的 k。右邊兩條相同彈簧合吊輕桿，左右各掛一個砝碼到圓孔，讓三條彈簧等長。換位置就會用新彈簧重測。",
 "在彈性限度內，伸長相同代表受力相同。兩條彈簧合力支撐砝碼，力矩則決定輕桿會不會傾斜。",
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
    u.trace("cycle","加載與卸載",X(f),39,points=>{
      const force=x=>tick((x-220)/32,0,7);
      const end=force(points.at(-1)[0]),top=Math.max(f?p:0,...points.map(q=>force(q[0])));
      return top?[end,top,end?m:m|(1<<top),b,h,w,0]:[f,p,m,b,h,w,0];
    });
    u.drag("safe","可回零的最大載重",X(b),213,x=>[f,p,m,tick((x-220)/32,0,7),h,w,0],b+" N");
    return [false,(p?"↑ "+p+" N / "+(4*p+set(p))+" cm · ":"")+f+" N / "+ext+" cm · ≤ "+b+" N",""];
  }
  const rate=x=>[f,p,m,b,10+5*tick((x-270)/22,0,8),w,0,-1];
  const standard=x=>[f,p,m,b,h,tick((x-270)/11,0,16),0,-1];
  const compare=()=>[f,p,m,b,h,w,1,-1];
  if(mode>=0){
    if(!mode){
      u.legacy("rate","彈簧常數",rate);
      u.legacy("standard","標準砝碼的重量",standard);
      u.legacy("compare","掛上標準砝碼比對",compare,"btn");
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
    u.drag("calibrate","標定左彈簧常數",24+3.4*(h-10),199,x=>[f,p,m,b,10+5*tick((x-24)/17,0,8),w,a,1,...D],h+" N/m");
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
      forces.some(q=>q>4)?"有一條彈簧超過回零上限。讓砝碼往中間移，或換回較輕的砝碼。":
      balanced?"桿已水平。用先前試驗的回零上限，除以當時的伸長公尺數。":
      "先選兩個砝碼，使總重能讓兩條彈簧都伸長 10 cm。較重的一邊要掛得更近還是更遠？"];
  }
  u.archive?.("用剛才可回零的最大載重與伸長量標定 k。左邊新彈簧掛著未知重物，讀出伸長，選同重的標準砝碼掛到右邊核對。","卸載後仍有殘餘伸長，就已超過彈性限度。這批彈簧在可逆區內符合 F＝kx，伸長量要換算成公尺。");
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
  u.drag("rate","彈簧常數",270+4.4*(h-10),106,rate,h+" N/m");
  u.drag("standard","標準砝碼的重量",270+11*w,174,standard,n(w/4)+" N");
  u.btn("compare","掛上標準砝碼比對",compare);
  return [!!a&&h===25&&w===len,"k "+h+" N/m · F "+n(w/4)+" N · Δx "+(a?ref-len:"?")+" cm",
    a&&ref===len?"兩端已齊。用可逆區的載重除以伸長公尺數，檢查 k。":"同批新彈簧受相同拉力會伸長相同距離。右邊指針低了，表示標準砝碼偏重。"];
});

// 84–107 · fluids and heat

lab("buoyancy","雙浮筒裝貨",
 "左筒截面積 7 dm²，右筒 9 dm²。沿上方貨架拖吊鉤取貨，再橫移到另一筒。每小格 0.25 kg，只吊一次讓吃水一樣深。",
 "吃水深度等於排水體積除以截面積。兩筒要沉到同一深度，排水量應按截面積的比例分配。",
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
      u.legacy("transfer"+i,i?"右筒起吊":"左筒起吊",t||!m?null:
        x=>Math.abs(x-(480-p))<85&&v>=m&&12-v+m<=10?[a+(i?m:-m),b+(i?-m:m),m,1]:[a,b,m,t]);
      const y=20+(side===i?m*16:0);
      R(p-27,13,54,78,steel,dim);
      ticks(p-25,20,p-25,84,16,13,4,ink);
      for(let j=1;j<=4;j++)R(p+9,21+16*(j-1),13,14,j<=m&&side===i?gold:bg,dim,2);
      L(p,19,p,y,gold,3);collar(p,y,gold);
      if(!t)u.trace("haul"+i,i?"右架取貨轉吊":"左架取貨轉吊",p,y,pts=>{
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
      u.drag(i?"right":"left",i?"右筒裝貨":"左筒裝貨",x,173-13*v,(x,y)=>put([a,b,m,t],i,tick((173-y)/13,0,10)));
    }
  });
  if(u.final){
    L(152,44,328,44,dim,3);A(202,44,168,44,gold,2);A(278,44,312,44,gold,2);
    W(240,23,n(m)+" kg",gold,17);
    W(240,104,"× 0.25 kg",dim,15);
    if(t){
      L(125,water+scale*d[0],355,water+scale*d[1],Math.abs(d[0]-d[1])<1e-8?mint:red,2,true);
    }
    u.legacy("load","設定抓取質量",t?null:x=>[a,b,tick((x-116)/15.5,0,16)/4,t]);
    u.btn("restore","放回原貨",t?()=>[...(u.prior[0]||[8,4]).slice(0,2),m,0]:null);
  }
  return [t&&d[0]===d[1],"V = "+(a+b+4)+" L · ΔV = "+n(Math.abs(a-b))+" L · Δh = "+n(10*(d[0]-d[1]),1)+" cm",
    t?"放回原貨再試。先用兩個截面積的總和算相同吃水時的深度，再算每側要排開多少水。":"先看哪一筒沉得較深。鉤子離開貨架時會鎖住重量，可以先上下調好再橫移。寬筒每沉 1 cm 要多排多少水？"];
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

lab("spring-scale-buoyancy","溢出的水去哪了？","把第一杯水留在方口杯。先讓方塊全浸，再提起到吊秤比半浸時少 1 N。轉動杯柄倒出多收的水，放平秤重，讓水重等於此刻浮力。g 取 10 m/s²。",
 "溢水量記錄了最深的一次。拉起方塊時，水面也下降。此刻的浮力只取決於仍浸在水裡的體積。",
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
    u.drag("block","升降方塊",133,b-20,(x,y)=>{
      const target=tick(y-53,0,132),k=steps.find(t=>Math.round(t)===target)??target;
      const total=Math.max(v,clip(k-20,0,40));
      return [k,a,total,0,angle,kept+(total-v)];
    });
    u.detents("block",(x,y)=>{
      const stop=steps.map(t=>Math.round(53+t)).find(t=>Math.abs(y-t)<=2);
      return [x,stop??y];
    });
    if(v===40){
      u.drag("tilt","轉杯柄倒水",...handle,(x,y)=>{
        const angle=5*tick(deg(Math.atan2(y-105,x-376))/5,0,12);
        return [d,a,v,0,angle,Math.min(kept,jugCapacity(angle))];
      },angle+"° · "+n(kept*10,1)+" mL");
    }
    u.btn("weigh","放平秤水",v===40?()=>[d,a,v,1,0,kept]:null);
    const correct=Math.abs(q-30)<.01&&kept===30,ready=v===40&&d<132;
    const hint=d===132?"方塊碰底時，除了繩子與水，杯底也出力。先拉高。":
      !ready?"先讓方塊完全沒入水中。注意這次手柄何時解鎖。":
      kept<30?"倒得太多了。把杯子轉回去，水會自己回來嗎？退回倒水前再試。":
      Math.abs(q-30)>=.01?"半浸時吊秤為 6 N。提起方塊時水面也會下降，改看吊秤。":
      kept>30?"用空中重量減去吊秤讀數，算出應該留下幾牛頓的水。拉低杯柄可倒出一部分。":
      "放平後才秤得準。比較秤出的水重和吊秤少掉的讀數。";
    return [ready&&correct&&!!f&&!angle,"T = "+n(g)+" N · "+(f?n(kept/10)+" N":n(kept*10,1)+" mL"),hint];
  }
  tank(292,121,90,84,1.7*v);
  R(282,206,111,19,steel,dim);
  C(376,215,5,f?mint:dim);ticks(381,205,381,137,8,-10,2);
  L(226,94,301,111,dim,7);L(226,94,301,111,bg,3);
  W(354,51,"W = "+(a||(!u.final?8:"?"))+" N");W(352,88,v*10+" mL",blue);
  u.drag("block","升降方塊",133,b-20,(x,y)=>{const k=tick(y-53,0,132);return [k,a,Math.max(v,clip(k-20,0,40)),0]});
  u.detents("block",(x,y)=>{
    const mark=73+10*tick((y-73)/10,0,4);
    return [x,mark-73>=v&&Math.abs(y-mark)<=2?mark:y];
  });
  u.btn("air","記空中重量",q===0?()=>[d,g,v,0]:null);
  if(u.final)u.btn("water","秤集水杯中的水",()=>[d,a,v,1]);
  else{
    u.legacy("water","秤集水杯中的水",()=>[d,a,v,1],"btn");
    u.btn("catchCup","秤水並記下讀數",()=>[d,8,v,1,0,v]);
  }
  return [!!f&&a===8&&q===40&&Math.abs(a-g-v/10)<.01,"T = "+n(g)+" N · "+(f?v/10+" N":"?"),d===132?"底部支撐了方塊，稍微拉高。":"比較空中重量與秤讀值之差，再看收集到的水重。"];
});

lab("bernoulli","接回流速計",
 "流量已改。從雙管頭畫線，依次碰同一段的兩個孔，先碰的是正端。用動壓和面積比，把指針撥到另一段的流速。水的密度為 1000 kg/m³。",
 "同一截面上，迎流停滯壓力減去側孔的靜壓就是動壓。縮口速度加倍後動壓變成四倍。",
 [-1,-1,0],[["probe",329,162,404,134],["speed",394,21]],([a,b,k,mode=0],u)=>{
  // A second, uncalibrated pump setting. Reversing the reference
  // hoses in the previous observation selects the lower setting.
  const fast=u.prior[1]?.[0]!==3,live=u.final&&mode>=0;
  if(u.final&&mode<0)u.archive?.("在同一縮口量動壓。接好兩條管後，從壓差反推縮口速度，再扭轉右上方的速度表標記。水的密度取 1000 kg/m³。",null,null);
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
    if(live)u.legacy("lead"+i,i?"拖負壓管":"拖正壓管",attach);
    else u.drag("lead"+i,i?"拖負壓管":"拖正壓管",x,y,attach,(i?"− ":"+ ")+(["A₁ p₀","A₁ p","A₂ p₀","A₂ p"][j]??"—"));
  });
  if(live){
    const x=235,y=115;
    P([[166,68],[x,y],[264,68]],steel,5);collar(x,y,gold,10);
    u.trace("probe","雙管頭掃過兩孔",x,y,pts=>{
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
    u.drag("speed",mode<0?"標出縮口速度":"標出另一段流速",...xy(k),
      (x,y)=>[a,b,tick(6*Math.atan2(Math.max(0,77-y),394-x)/Math.PI,0,6),mode],"v = "+k+" m/s");
    if(live){
      const wide=a+b===1,paired=dp!==null&&(wide||a+b===5);
      const target=(fast?3:1)*(wide?2:1);
      const label=!paired?"?":wide?"v₂":"v₁";
      W(63,84,"A₁",ink);W(436,115,"A₂",ink);
      return [paired&&k===target,"Δp = "+(dp===null?"?":dp)+" kPa · "+label+" = "+k+" m/s",
        dp===null?"從兩條管之間的圓頭出發，先後滑過同一段的 p₀ 與 p。":
        !paired?"兩孔跨了截面。要量當地的動壓，必須在同一段比較迎流口和側孔。":
        dp<0?"負號來自接管順序。取壓差大小算當地速率，再用流量守恆換段。":
        "壓差先換成 Pa。動壓正比於速率平方。縮口面積減半，哪一段的速度較大？"];
    }
  }
  return [a===2&&b===3&&k===4,"Δp = "+(dp===null?"?":dp)+" kPa"+(u.final?" · v = "+k+" m/s":""),
    a===2&&b===3?"把 kPa 換成 Pa，再用動壓等於密度乘速率平方的一半。":"縮口的管內孔量停滯壓力，管壁側孔量靜壓。先想哪個壓力較大。"];
});

lab("gas","粒子的壓力預算","左室四顆粒子分成兩對。拖 A、B 速度箭頭，讓兩對的動能比為 5 比 3，同時讓左右室對直牆與橫牆的平均壓力都相等。",
 "忽略分子間碰撞，器壁完全彈性反射。比較兩面牆時，要分別加總每顆粒子的水平或鉛直速度平方。總動能相同不保證兩方向的壓力相同。",
 [6,300,0],[["pair0",327,71],["pair1",398,71]],([m,T,g,Ty=T,mode=0,...parts],u)=>{
  const speed=Math.sqrt(T/300),tip=56+225*speed,ratio=m*T/(12-m)/300;
  const setTemp=x=>{const v=300+50*tick((x-44)/24,0,12);return u.final?[m,v,g,v,-1]:[m,v,g]};
  const live=u.final&&mode>=0,D=parts.length?parts:[1,1,1,1];
  if(!live||!mode)u.legacy("heat","左室溫度",setTemp);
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
      if(!mode)u.legacy("components","調兩個速度分量",components);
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
        u.drag("pair"+i,i?"調 B 對的速度":"調 A 對的速度",x,y,edit,"v² "+u0+" + "+v);
      }
      W(352,212,"Eᴀ ∶ Eʙ = "+energy[0]+" ∶ "+energy[1],ink,16);
      const equal=m*T===(12-m)*300&&m*Ty===(12-m)*300;
      return [equal&&energy[0]*3===energy[1]*5,
        "N "+m+" / "+(12-m)+" · pₓ ×"+n(ratio)+" · pᵧ ×"+n(up),
        equal?"牆壓已相同。要改兩組分到的動能，試將一個方向的速度平方從一組移到另一組。":
        "以右室每個方向的速率為 1。先讓同一方向的兩筆平方和補足粒子數差距，再比兩組的動能。"];
    }
    u.archive?.("分子只跟器壁完全彈性碰撞。拖速度板上的金點，分別調整左室水平、鉛直方向的方均根速率。讓兩室對直牆與橫牆的壓力都相等。","直牆受到的壓力取決於水平速度的平方平均，橫牆則看鉛直分量。等體積、同種氣體的粒子數減半，每個分量的方均根速率都要提高到原來的 √2 倍。");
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
    u.drag("components","調兩個速度分量",x,y,components,n(speed)+" / "+n(ry));
    const sameX=m*T===(12-m)*300,sameY=m*Ty===(12-m)*300;
    return [!g&&m<6&&sameX&&sameY,"N = "+m+" / "+(12-m)+" · p₁/p₂ = "+n(ratio,3)+" (x) / "+n(up,3)+" (y)",
      sameX&&!sameY?"直牆已平衡。金點沿哪個方向移動才不改變水平速度？":sameY&&!sameX?"橫牆已平衡。只改水平速度，會影響哪一面牆？":"直牆受力看水平分量，橫牆看鉛直分量。分子撞得越快，碰撞越頻繁，每次傳給牆的動量也越大。"];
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
  u.legacy("send","移一顆到右室",out?left:null,"btn");
  u.legacy("receive","移一顆到左室",back?right:null,"btn");
  u.drag("rms","左室方均根速率",tip,176,(x,y)=>
    x<258||x>467||Math.abs(y-176)>28?[m,T,g]:[m,300+50*tick(6*(((x-56)/225)**2-1),0,12),g],"× "+n(speed));
  u.tap("gate","開關閘門",240,26,()=>[m,T,1-g]);
  const transit=(dir,move)=>points=>{
    const [x,y]=points.at(-1);
    return y>16&&y<126&&(x-240)*dir>=25&&u.trail(points,240,75,19)?move():[m,T,g];
  };
  if(out)u.trace("crossR","穿過閘門送往右室",200,75,transit(1,left));
  if(back)u.trace("crossL","穿過閘門送往左室",280,75,transit(-1,right));
  return [false,"N = "+m+" / "+(12-m)+" · p₁/p₂ = "+n(ratio,3),""];
});

lab("gas-laws","兩站活塞行程",
 "先拉活塞等溫膨脹。選右側熱匣，拖到活塞五格中的一格。插入幾格，就接通幾片 750 K 熱片並鎖住體積。讓平衡後壓力回到上一站（±2 kPa）。",
 "氣體定容熱容量為 C，熱匣標示每片的熱容量。各片彼此隔熱，只有接通的熱片對氣體放熱。要恢復原壓，體積和絕對溫度要放大相同倍數。",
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
      u.legacy("piston","移動活塞",x=>[tick((x-56)/36,2,8)/2,T,a,0]);
      u.legacy("iso","沿等溫線移活塞",(x,y)=>{
        const q=volume(x);
        return Math.abs(X(q)-x)<=10&&Math.abs(y-233+40/q)<=25?[q,T,a,0]:[v,T,a,0];
      });
      u.drag("forecast","在圖上預測體積和壓力",b,Y(guess),(x,y)=>{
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
    u.drag("pull","等溫拉動活塞",b,60,p0?null:change,v+" L");
    u.legacy("ram","等溫拉動活塞",p0?null:x=>[volume(x),300,a,0,0,estimate]);
    // The forecast comes before the cartridge is inserted. Its scale is
    // 10 K per detent, from 300 K to 790 K, at 2 K per drawing unit.
    if(v>origin){
      L(105,106,351,106,steel,2);
      for(let K=300;K<=800;K+=100)L(forecastX(K),102,forecastX(K),110,dim,1.2);
      C(forecastX(forecastT||300),106,6,forecastT?gold:"none",forecastT?ink:dim,1.6);
      u.drag("predictT","預測平衡溫度",forecastX(forecastT||300),106,p0?null:(x,y)=>{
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
      u.drag("heat"+i,"插入熱匣 "+labels[i],x,y,p0?null:(x,y)=>forecastT===undefined?state:insert(x,y,true));
      u.legacy("cell"+i,"插入熱匣 "+labels[i],p0?null:(x,y)=>forecastT===undefined?insert(x,y,false):state);
    }
    u.btn("cool","拔銷冷卻",p0?()=>forecastT===undefined?[v,300,a,0,0,estimate]:[v,300,a,0,0,estimate,0,0]:null);
    const restored=!!p0&&v>origin&&Math.abs(p-target)<=2;
    // A saved route that skips the forecast cannot win. The forecast is the
    // final temperature, read on the scale at 10 K resolution.
    const hit=restored&&(forecastT===undefined||forecastT>0&&Math.abs(forecastT-T)<=10);
    return [hit,"P₁ = "+n(target,1)+" kPa · "+v+" L · "+T+" K · P = "+n(p,1)+" kPa"+" · Cᵥ = C"+(p0?" · "+pieces+" × "+labels[cell-1]:"")+(forecastT>0?" · T? = "+forecastT+" K":""),
      v<=origin?"紫點是等溫膨脹的起點。加熱時活塞會被熱匣卡住，所以得先留下更大的體積。":
      !p0&&forecastT===0?"先在汽缸下方的溫度尺預測：體積放大後，溫度要升到幾 K，壓力才會回到 P₁。":
      !p0?"氣體定容熱容量為 C。右邊標示每片熱容量，金槽由上往下接通 1 至 5 片。用能量守恆估計平衡溫度。":
      hit?"紫點和金點在同一條水平線。換一個熱匣，活塞該停哪裡？":
      restored?"實際平衡溫度和你預測的溫度不同。拔銷冷卻後重新預測。":
      p>target?"壓力過高。拔銷冷卻後，試著增加體積或改用熱容量較小的熱匣。":
      "壓力不足。若熱匣不變，體積要往哪邊調？拔銷冷卻後再試。"];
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
  u.legacy("piston","移動活塞",p0?null:x=>[old(x),T,a,0]);
  u.drag("iso","沿等溫線移活塞",b,Y(p),p0?null:(x,y)=>{
    const q=volume(x);
    return Math.abs(X(q)-x)<=10&&Math.abs(y-Y(400/q))<=25?[q,T,a,0]:[v,T,a,0];
  });
  if(u.final){
    rail(110,26,234,(a-.75)/3.25,13);L(X(a),26,X(a),p0?66:42,gold,5);
    const lock=x=>{const r=volume(x);return [v,T,r,r===v?p:0]};
    const temp=(x,y)=>[v,300+25*tick((185-y)/22.5,0,6),a,p0];
    u.legacy("pin","移動插銷",p0?null:x=>[v,T,old(x),old(x)===v?p:0]);
    u.legacy("heater","調熱源",p0?temp:null);
    u.drag("latch","移動插銷",X(a),26,p0?null:(x,y)=>y<=63&&x>=99&&x<=355?lock(x):[v,T,a,p0]);
    u.btn("unlock","拔銷冷卻",p0?()=>[v,300,a,0]:null);
    u.drag("bath","調熱源",411,185-.9*(T-300),p0?(x,y)=>Math.abs(x-411)<38&&y>=29&&y<211?temp(x,y):[v,T,a,p0]:null);
  }
  return [p0===200&&p===300,v+" L · "+T+" K · "+n(p)+" kPa"+(p0?" · P₀ = "+n(p0)+" kPa":""),
    !p0?"等溫線上每個點是一種活塞位置。找好第二站，再把上軌的插銷扣住。":p0!==200?"扣住時壓力已偏離目標。先拔銷冷卻，再調體積。":"體積不變時，壓力變為幾倍，絕對溫度也變為幾倍。"];
});

lab("heat","把暖石的餘熱用兩次",
 "第一輪組好的樣本改當 D，和單塊 S 一起從 20°C 開始。拖樣本貼暖石，每一對限一次。讓 S 升到 70°C，D 用餘熱吸收 S 所得熱量的 90% 至 100%。",
 "熱平衡溫度是以熱容量加權的平均。先預熱，再接觸較熱的石頭，可讓 S 升到 70°C。用剩下的熱暖 D 時，要看整組吸收多少熱。塊數多一塊，合適的接觸順序也可能改變。",
 [2,60,100,20,20,0],[["trayS",90,45,390,195],["trayD",90,45,390,195]],(state,u)=>{
  const [r,A0,B0,T,D,bits,...order]=state,temps=[A0,B0,T,D];
  // In archived exchanges both samples had capacity C. In a new
  // exchange the recovered stack D keeps its number of blocks.
  const count=r,archived=u.final&&count===1;
  if(archived)u.archive?.("四者熱容量都相同。拖暖石 A 或 B 到樣本 S 或 D，達熱平衡後暖石會退回。每一對限接觸一次，讓 S 到 70°C、D 到 50°C。","熱容量相同的一對接觸後會達到平均溫度。先用較溫的石頭預熱，較熱的石頭就能把樣本推到更高溫。移開的石頭仍有餘熱，還能再暖另一份樣本。","中央數字是目標，邊上的數字是接觸順序。移開暖石後重讀石溫，哪一顆還能把 D 加熱到目標？");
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
      u.legacy("stone0","接觸 A",test,"tap");
      u.legacy("contact0","將 A 貼上 S",(p,q)=>Math.abs(p-240)<=67&&Math.abs(q-73)<=47?test():state);
    }
    u.legacy("capacity","樣本熱容量",p=>[1+tick((p-151)/49,0,4),60,100,20,20,0]);
    u.drag("pack","增減等熱容量的樣本塊",173+50*(r-1),208,(p,q)=>
      q>=177&&p>=142&&p<=404?[1+tick((p-173)/50,0,4),60,100,20,20,0]:state,"Cₛ = "+r+" C");
    if(!bits){
      const on=(p,q)=>p>=49&&p<=431&&Math.abs(q-132)<=27;
      u.drag("hingeQ","熱容量天平支點",x,132,(p,q)=>{
        if(!on(p,q))return state;
        const j=tick((p-60)/9,0,40);
        // The detent covers one scale division. Once the true balance
        // falls in that division, settle at the exact weighted mean.
        if(2*Math.abs(j-r*(40-j))<=1+r)return test();
        return [r,A0,B0,T,D,0,j];
      },"ΔTₐ = "+n(out)+" K");
      u.detents("hingeQ",(p,q)=>on(p,q)?[60+9*tick((p-60)/9,0,40),132]:[p,q]);
    }
    u.btn("fresh","換新樣本與暖石",bits?()=>[r,60,100,20,20,0]:null);
    const text="Cₛ / C = "+r+" · A = "+n(A0)+"°C · S = "+n(T)+"°C";
    return [false,text+(idle||bits?"":" · Qₐ / C = "+n(out)+" K · Qₛ / C = "+n(need)+" K · "+
      (out>need?"A 端下沉":"S 端下沉")),""];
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
      u.legacy("stone"+j,j?"接觸 B":"接觸 A",used?null:touch,"tap");
      if(!used)u.drag("contact"+j,j?"將 B 貼上 S":"將 A 貼上 S",x-9,80,(p,q)=>
        Math.abs(p-240)<=67&&Math.abs(q-73)<=47?touch():state,"AB"[j]+" "+n(temps[j])+"°C");
    }
    C(240,149,13,steel,gold);
    u.tap("both","兩石同時貼合",240,149,bits?null:()=>[1,60,60,60,20,3]);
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
      const label=j?"暖石 B 交給哪份樣本":"暖石 A 交給哪份樣本",deliver=(p,q)=>{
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
      u.trace(j===2?"trayS":"trayD",j===2?"取 S 貼暖石":"取 D 貼暖石",x-9,y+7,pts=>{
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
  u.btn("fresh","換新樣本與暖石",bits?()=>[r,60,100,20,20,0]:null);
  const reading=(u.final?"Cᴅ / C = "+count:"Cₛ / C = "+r)+(u.phase?" · A / B = "+n(A0)+" / "+n(B0):" · A = "+n(A0))+"°C · S = "+n(T)+"°C"+(u.final?" · D = "+n(D)+"°C":"");
  if(u.final&&!archived){
    const share=ratio==null?"—":n(ratio,1)+"%";
    const hint=bits===15?T!==70?"S 沒到 70°C。留意接觸當時的石溫，較熱的那一顆應該先貼還是後貼？":
      !rightHeat?"S 的吸熱量剛好。對照 D 的長條和兩個界標，換新的一組，再調換 D 接觸兩顆石頭的順序。":
      "兩組的吸熱量接近，為什麼 S 和 D 的末溫差這麼多？":
      "中間兩條量的是吸熱量。D 的兩道界標跟著 S 的讀數移動。每塊起溫都是 20°C，D 要算進所有樣本塊。";
    return [T===70&&rightHeat,reading+" · Qᴅ / Qₛ = "+share,hint];
  }
  return [u.final&&T===70&&D===50,reading,
    bits===15?"四對都接觸過了。比對兩顆暖石離開 S 時的溫度，再換新的一組。":
    "軌道格標示接觸順序，旁邊是樣本收到的熱量除以 C。可先移到一顆暖石，也可一趟貼兩顆。比一比剩下的石溫。"];
});

lab("thermo1","氣缸畫出的迴圈",
 "拖右邊配重選膨脹壓力。把活塞往上拉，再壓回 1 L，回程壓力自動降到 100 kPa。讓本次作功抵掉剛才外界的投入後，氣體還能對外淨作功 100 J。",
 "切換配重時體積不變，不作邊界功。圖上兩段水平線的長度相同，但壓力不同，面積差就是一輪的淨作功。",
 [0,0,0],[["weights",439,55],["stroke",362,132,362,188]],([w,bad,...pts],u)=>{
  const active=u.final&&pts[0]!==-2,fresh=pts[0]===-1,high=fresh?pts[1]:0;
  if(pts[0]===-2)pts=pts.slice(1);
  if(fresh)pts=pts.slice(2);
  if(u.final&&!active)u.archive?.("沿 P–V 圖的格線畫閉合循環。氣體要對外淨作功 200 J。每格 1 L、100 kPa，可以一筆畫完或分段接續。","等容段不作功。高壓膨脹時輸出的功比低壓壓縮消耗的多，差額就是有向面積。");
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
    if(!fresh)u.legacyTrace("cycle","沿壓力體積格線畫迴圈",106,182,archived);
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
    u.drag("weights","設定加壓砝碼",439,U(high),(a,b)=>a>=406&&a<=473&&b>=31&&b<=184?begin(tick((165-b)/55,0,2)):[w,bad,...(fresh?[-1,high]:[]),...pts],
      100*(high+1)+" kPa");
    u.trace("stroke","拉動再壓回活塞",362,Y(up),points=>{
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
      bad?"一次往返只有一個轉折。重新拉活塞，壓回時不要再往上拉。":
      !closed?"圖上那一格是 100 J。選好配重再上拉，留意膨脹時的橫線，壓回時會自動卸重。":
      "把上輪的負功加進去。若本輪面積太小，改變壓力差或活塞行程，哪個能增加輸出？"];
  }
  u.trace("cycle","沿壓力體積格線畫迴圈",x(last),y(last),u.final?archived:cycle);
  u.btn("new","清圖",pts.length>1||bad?()=>u.final?[0,0,-2,0]:[0,0,0]:null);
  return [!bad&&!last&&w===200,(last%3+1)+" L · "+(100+100*Math.floor(last/3))+" kPa · W = "+w+" J"+(bad?" · ×":""),
    bad?"清圖後沿格線轉彎，不要斜穿方格。":"橫向移動時才有功。留意在哪個壓力向右走。"];
});

lab("hydrostatic-pressure","拉索控制的洩洪閘",
 "閘寬 0.6 m，水的單位重 10 kN/m³。把拉索套到一個掛孔，直排標示脫扣張力，橫排決定高度。使閘門在水深 2.15 至 2.35 m 時開啟。在右側放大尺標好預報深度，放手就注水。",
 "水深 h 增加，三角形水壓分布的合力隨 h² 增加，力臂也隨 h 增加。這扇閘門對底鉸鏈的水壓力矩為 h³ kN·m。",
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
    u.drag("centre","水壓合力作用點",113,y(c),(x,q)=>[tick((208-q)/6,0,15),g,b,d,0],"z = "+n(c)+" m");
    u.drag("pull","預測拉索張力",341+110*g/16,194,x=>[a,tick((x-341)*16/110,0,16),b,d,0],"T? "+g/2+" kN");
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
  u.legacy("cable","水平拉索掛點",(x,q)=>[a,g,tick((208-q)/30,1,5),d,0]);
  u.legacy("depth","開閘水深預報",(x,q)=>[a,g,b,tick((208-q)/6,5,30),0]);
  u.legacy("flood","注水至脫扣",d?()=>[a,g,b,d,1]:null,"tap");
  u.drag("latch","選脫扣銷和掛孔高度",anchor,hook,(x,q)=>
    x>=42&&x<=218&&q>=41&&q<=195?[a,g,tick((208-q)/30,1,5),0,0,loads[tick((x-66)/42,0,3)]]:[a,g,b,d,run,load],load+" kN · "+lever+" m");
  u.drag("float","下預報標記再注水",381,q,(x,q)=>
    x>=336&&q>=24&&q<=218?[a,g,b,tick((198-q)/20+18,18,26),1,load]:[a,g,b,d,run,load],d?"h? "+d/10+" m":null);
  const inRange=h>=2.15&&h<=2.35;
  return [opened&&inRange&&Math.round(h*10)===d,"b "+n(lever)+" m · "+load+" kN · h? "+(d?n(d/10):"—")+" m · h "+n(h)+" m · T "+n(T)+" kN",
    opened?(inRange?"開閘時機合適。用脫扣時的水深檢查預報值，四捨五入到 0.1 m。":h<2.15?"提早脫扣。相同拉力下，哪個掛點能提供較大的力矩？":"洩洪太慢。縮短拉索對鉸鏈的力臂再試。"):"從上一步找合力高度占水深的比例。水深改變時，合力跟著 h² 變化，兩邊力矩相等才會剛好脫扣。"];
});

lab("phase-change","熔化到一半","保留冰水混合物。移動上下兩個接點選一段供熱時間，讓已熔化的總質量變成剛才的兩倍。每格 5 s，藍柱 167 W，金柱 334 W。",
 "達到熔點前的熱量用來升溫。冰水共存時溫度不變，繼續供熱改變的是兩相質量。",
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
    u.legacy("time","追加加熱時間",x=>[10450,m,e,5*tick((x-252)/10,0,20),0]);
    u.legacy("heat","定時加熱",!f&&t?()=>[10450+167*t,m,e,t,1]:null,"btn");
    // Historic runs used one constant-power heater. Keep its timer visible
    // until the learner explicitly changes to a programmable power profile.
    if(timed){
      W(363,21,"167 W × "+t+" s",gold,17);
      W(366,119,n(.167*t,3)+" kJ",f?mint:dim,18);
      for(let j=0;j<20;j++)R(266+10*j,148,9,32,j*5<t?blue:bg,blue,1);
      ticks(266,185,466,185,20,10,5);
      W(266,208,"0",dim,15);W(437,208,"100 s",dim,15);
      u.btn("preset","改用功率曲線",()=>[origin,m,e,0,0]);
      return [f&&e===1&&g===50,"舊版紀錄 · "+n(q/1000)+" kJ · "+n(T,1)+"°C · "+n(100-g,1)+" g ❄","改用功率曲線時，原本的冰水留樣會回到加熱前。"];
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
    u.drag("count","預估方格數",264+12*k,231,x=>set(a,b,tick((x-264)/12,0,16)));
    u.drag("start","接通加熱器",X(a),112,x=>set(tick((x-264)/17,0,b-1),b));
    u.drag("stop","切斷加熱器",X(b),211,x=>set(a,tick((x-264)/17,a+1,12)));
    // Archived recordings used "fire" without a predicted square count. They replay, but live input cannot use the old key.
    u.legacy("fire","按時間帶供熱",!f?()=>[origin+energy,m,e,5*(b-a),1,a,b,squares]:null,"btn");
    u.btn("band","按時間帶供熱",!f?()=>[origin+energy,m,e,5*(b-a),1,a,b,k]:null);
    return [f&&e===1&&g===2*prev&&k===squares,"0°C · "+prev+" g → "+n(g,1)+" g · "+5*(b-a)+" s"+
      (f?" · +"+n(value/1000,3)+" kJ":""),
      !f?"金柱有兩格高。先把要再加的熱量換成小方格數（每格 167 W × 5 s），拖預估方格數，再數兩接點之間的面積。":
      g>2*prev?"冰熔得太多。改動任一接點可重做，留意金色區每秒多供一倍熱。":
      g<2*prev?"溫度仍是零度，熔化量卻不夠。拉長時間，或多涵蓋一些金柱。":
      k!==squares?"熔化量已對。預估的方格數要等於兩接點之間實際涵蓋的方格數，調整後再供熱一次。":"用不同的通電時間，也可能覆蓋同樣多的小格。"];
  }else{
    gauge(292,109,138,g/100);
    const pulse=q-8350*m,x=260+9*pulse/210;
    L(260,145,440,145,dim,1,true);L(260,127,260,200,dim,1);
    P([[260,195],[350,145],[440,145]],blue,3);
    C(x,145-5*Math.min(0,pulse/210-10),4,gold);
    W(354,28,n(pulse/1000)+" kJ",gold);W(457,145,"0°",ink,16);
    rail(260,216,180,pulse/4200,20);
    u.drag("pulse","調預熱能量",x,216,p=>[210*tick((p-260)/9,0,20),0,0]);
    u.btn("melt","加入 8.35 kJ",!m?()=>[q+8350,1,pulse===2100?1:0]:null);
  }
  return [f&&e===1&&g===50,n(q/1000)+" kJ · "+n(T,1)+"°C · "+n(100-g,1)+" g ❄",m?"溫度暫停不代表不再吸熱。":"剛好到達熔點再切換熱源。"];
});

lab("heat-transfer","查漏與窗面結露",
 "A 窗外 −16°C，B 窗外 2°C。在窗外分配三片隔熱簾，調整室溫。合計漏熱不得超過 12 W，每一區的室內側窗面至少要有 17°C。",
 "每扇窗分成四個等面積的橫帶。每帶的熱阻等於全窗規格的四倍，同一帶的窗外隔熱簾串聯，各帶熱流率相加。室內空氣到內窗面的熱阻是每帶 2 K/W，已計入原窗。",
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
    if(patch<0)W(161,207,"備片",mint);
    else W(152,207,baseTemp(patch)+" → "+(patch<4?14:8)+"°C",mint,17);
    R(326,186,41,30,steel,dim);L(350,216,350,229,dim,11);W(274,207,"熱像儀",ink);
    u.trace("scan","掃描窗面溫度",346,201,pts=>{
      let bits=scan;
      for(let j=0;j<8;j++)if(u.trail(pts,...pos(j),32))bits|=1<<j;
      return [bits,patch,a,b,c,T];
    });
    u.drag("patch","換上同窗規格的備片",patch<0?x:x-22,y,(p,q)=>{
      let idx=-1;
      for(let j=0;j<8;j++){
        const [x,y]=pos(j);
        if(Math.abs(p-x)<=51&&Math.abs(q-y)<=32&&(scan&(1<<j))&&(scan&(j<4?15:240)&~(1<<j)))idx=j;
      }
      return [scan,idx,a,b,c,T];
    },patch<0?"備片":baseTemp(patch)+" → "+(patch<4?14:8)+"°C");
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
    W(284,227,"室溫 "+T+"°C",ink,15);
    W(400,227,"Σ "+n(flux[0]+flux[1],2)+" W",flux[0]+flux[1]<=12?mint:red,16);
    u.drag("room","調室內暖氣",250+25*(T-16),202,x=>[scan,patch,a,b,c,16+tick((x-250)/25,0,8)],T+"°C");
  }
  const q=flux[0]+flux[1],warm=skin.every(t=>t>=17);
  return [q<=12&&warm,"T = "+T+"°C · "+n(flux[0])+" + "+n(flux[1])+" W · ΣP = "+n(q)+" W · "+n(skin[0],1)+" / "+n(skin[1],1)+"°C",
    !warm&&q<=12?"總漏熱已達標，仍有橫帶結露。比較各橫帶的熱流率長條，熱流率最大的地方和水滴的位置吻合嗎？":
    !warm?"水滴標出過冷的橫帶，右下讀數取窗面最低溫。隔熱簾下緣有沒有遮住最冷的那一帶？":
    "各色直欄顯示同一扇窗上三片簾的覆蓋深度。每帶熱流率為內外溫差除以這一帶的熱阻，四帶相加是全窗漏熱。"];
});

lab("thermal-expansion","拼接雙材質伸縮梁",
 "用上方接頭分配鋼和黃銅長度，移錨座定支點。梁要升溫，幅度是剛才兩個溫升的總和。拖下尺預報接頭往哪移幾毫米，放手升溫。讓兩縫恰好閉合，預報誤差不超過一格。",
 "同溫升下，每段的自由伸長正比於原長和膨脹係數。先合計兩道縫求鋼與黃銅的長度，再從固定點向兩端分別累加。接頭與固定點不一定重合。",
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
      W(218,y+5,i?"黃銅":"鋼",ink);W(328,y+5,n(ext,1)+" mm",ink);
      rail(140,y+46,270,T/45,9);W(63,y+46,"ΔT "+T+" K",c,15);
      collar(140+6*T,y+46,i===held?gold:c,i===held?10:4);
      const key=i?"brass":"steel",label=i?"加熱黃銅試棒":"加熱鋼試棒";
      const adjust=x=>i?[a,5*tick((x-140)/30,0,9),m,p,0,1,-1]:[5*tick((x-140)/30,0,9),b,m,p,0,0,-1];
      if(old)u.drag(key,label,140+6*T,y+46,adjust,"ΔT "+T+" K");else u.legacy(key,label,adjust);
    }
    if(old)u.archive?.("右端固定的鋼棒和黃銅棒各長 10 m。分別加熱，讓左端剛好碰到距原位 3.6 mm 的綠線。比較需要的溫升。",null,"兩支試棒可以各自加熱。越過基準線會變紅。相同長度的棒，哪一支達到相同伸長需要的溫升較小？");
    else u.drag("socket","把溫控頭移到任一試棒的刻度",140+6*(held?b:a),90+held*111,(x,y)=>{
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
  W(240,21,"鋼 "+m+" m  +  黃銅 "+(10-m)+" m",ink);
  L(seam,55,seam,117,mint,5);R(seam-14,47,28,14,steel,mint,3);
  R(fix-14,116,28,11,gold,steel,2);L(fix,124,fix,148,gold,4);
  rail(111,148,260,p/10,10);
  const same=()=>[a,b,m,p,test,held,mode,guess];
  u.drag("joint","調整鋼與黃銅的接頭",seam,55,(x,y)=>{
    if(!old&&(Math.abs(y-55)>35||x<seam+26*(2-m)-25||x>seam+26*(8-m)+25))return same();
    return [a,b,tick(m+(x-seam)/26,2,8),p,0,held,mode];
  },m+" + "+(10-m)+" m");
  u.drag("fix","移動固定錨座",fix,148,(x,y)=>{
    if(!old&&(Math.abs(y-148)>29||x<87||x>395))return same();
    return [a,b,m,tick((x-111)/26,0,10),0,held,mode];
  },"x = "+p+" m");
  const warm=()=>[a,b,m,p,1,held,-1],fit=Math.abs(left)+Math.abs(right)<.001;
  const ends=n(left)+" / "+n(right)+" mm";
  const hint=Math.abs(left+right)>.001?"先看兩縫合計。把上輪 10 m 試棒的伸長量換算到這次的溫升。紅色是自由伸長超過牆面的長度。":"總長度剛好。哪一端擠壓，就把固定點往那一端移。移動接頭或錨座會先冷卻。";
  if(old){
    u.archive?.("用鋼和黃銅拼成 10 m 梁。左縫 4.8 mm，右縫 2.7 mm。拖上方接頭分配兩段長度，再拖下方錨座決定固定點。升溫 50 K，讓兩縫恰好閉合又不擠壓。",null,null);
    W(240,172,n(p)+" m",gold);
    S(95,191,373,191,20,5,test?red:dim);lamp(438,191,test?red:gold);
    W(240,218,n(.12*a)+" mm   ·   "+a+" K + "+b+" K = "+delta+" K",ink,16);
    u.tap("warm","試升溫 50 K",438,191,warm);
    return [test&&fit,"ΔT = "+T+" K · "+m+" + "+(10-m)+" m · x = "+p+" m · "+ends,hint];
  }
  u.legacy("warm","試升溫 50 K",warm,"tap");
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
  u.drag("estimate","預報接頭位移並升溫",mark(guess),194,(x,y)=>{
    if(x<10||x>470||Math.abs(y-194)>28)return same();
    return [a,b,m,p,1,held,mode,.3*tick((x-282)/7,-36,24)];
  },"Δx? "+signed(guess)+" mm");
  const report=test?signed(guess)+" / "+signed(free)+" mm":"? / ? mm";
  const explain="只算錨座到接頭這一段。加熱時，接頭會遠離錨座。下尺左負右正，每格 0.3 mm。";
  return [test&&fit&&near,"ΔT = "+T+" K · "+ends+" · Δx "+report,
    !test?explain:!fit?hint:near?"兩縫剛好閉合。試想錨座改到另一種材料上，接頭會往哪邊走？":"兩縫剛好閉合。對照下尺的預報環和實測箭頭，核對方向和格數。"];

});

lab("viscosity-reynolds","縮尺水管的相似流",
 "讓 B 的 Re 與 A 相同。再移動針尖，讓染料在相同時間內也走到金線標記處，局部速率可差 0.25 m/s。注色核對。",
 "Re 用截面平均流速。同樣的 Re 不代表染料走得一樣遠。充分發展的圓管層流中，中心速度是平均的兩倍，向管壁漸慢。",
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
  if(!u.final)u.tap("pipe","換管",59,175,()=>sample([1-k,v,r,0,0],0));
  u.drag("speed","改變流速",115+88*(v-.5),175,x=>{
    const next=.5+.25*tick((x-115)/22,0,14);
    return sample(next===v?[k,v,r,q,liveA]:[k,next,r,0,0]);
  });
  u.drag("needle","沿管徑移動針尖",99,tip,(_,y)=>{
    const depth=tick((y-84)*12/(22*d),-11,11);
    return sample(depth===z?[k,v,r,q,liveA]:[k,v,r,0,0],depth);
  });
  if(!u.final)u.btn("ink","注入染料並量測",()=>k?sample([k,v,r,re,0]):sample([k,v,re,0,1],z,z));
  else{
    u.legacy("ink","注入染料並量測",()=>[k,v,r,re,0],"btn");
    u.btn("pulse","注色比對染料前緣",()=>[k,v,r,re,0,z,ref]);
  }
  const same=q>0&&Math.abs(r-q)<1e-6,ok=Math.abs(jet-aim)<=.25+1e-9;
  const now=(k?"B ":"A ")+v+" m/s · "+(dye?"Re "+n(re):"待注色");
  return [same&&(h==null||ok),(u.final&&same&&h==null?"舊版紀錄 · ":"")+now+(r&&(k||!liveA)?" · 留樣 A  "+n(r/1000)+" m/s · Re "+r:"")+
    " · |r|/R = "+Math.abs(z)+"/12"+(dye&&re<2300?" · u = "+n(jet)+" m/s":"")+(u.final?" · uₐ = "+n(aim)+" m/s":""),
    !same?"比較 vD/ν，先找能補償管徑與黏度的平均流速。改變針尖位置不會改變 Re。":
    !ok?(jet>aim?"紫色超前了。管壁附近的流體比較慢。":"紫色落後了。把針移向速度剖面較長的位置。"):
    "兩管的平均流速不同，選不同流層仍能讓染料同時抵達。"];
});

lab("continuity-hydraulic","液壓千斤頂的回程",
 "拖壓柄換軌，左軌推油到 20 cm² 升降臺，右軌拉油補液。槽內有 30 cm³，幫浦滿量 40 cm³，每格 5 cm³。升到 3.25 cm，幫浦至少留一格油且負載不倒流。",
 "壓柄平移時只切換油路。升降臺所需的油來自幫浦和補液槽，移動過程中三處的總油量不變。",
 [1,0,0,0,0],[["lever",89,141],["lever",165,141,165,69],["lever",89,69,89,141]],([k,p,h,l,m,mode=0],u)=>{
  const live=u.final&&mode>=0;
  if(u.final&&!live)u.archive?.("升降臺面積 20 cm²，幫浦每格 5 cm³。第一次壓到底，隔離負載再補液。第二次壓到升降臺高度剛好 3.25 cm。","關閉載重端再補液，原有液量才不會倒流。高度增加量等於送入油量除以升降臺面積。");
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
  u.btn("drain","回油並重置閥門",p||h||l||m||!k?()=>u.final&&mode?[1,0,0,0,0,mode]:[1,0,0,0,0]:null);
  if(live){
    if(!mode){
      u.legacy("valve","換向閥",shift,"tap");
      u.legacy("ram","推拉小活塞",pump);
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
    u.trace("lever","左右換向、上下泵油",x,y,pts=>{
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
    return [!l&&h===13&&p<=7,n(h/4)+" cm · "+(k?"接升降臺":"接補液槽")+" · "+5*(8-p)+" + "+5*(6+p-h)+" cm³",
      l?"回拉時升降臺掉了高度。回油重來，先平移到右軌隔離負載，再回拉。":
      h===13?"高度足夠了。哪一軌能為幫浦補油，又不會拉低升降臺？":
      "幫浦、補液槽上方顯示剩油。每推一格，升降臺升高多少？平移換軌再拉回，試一次完整或多次小行程。"];
  }
  u.tap("valve","換向閥",207,178,shift);
  u.drag("ram","推拉小活塞",89,57+12*p,pump,5*p+" cm³");
  return [k&&m===3&&h===13&&!l,n(h/4)+" cm · "+(k?"接升降臺":"接補液槽")+" · "+5*(8-p)+" cm³",
    l?"已發生倒流。回油重試，拉回活塞之前先把換向閥轉到補液槽。":"先完整壓入 40 cm³。回程別讓負載失油，補滿後再計算剩餘高度所需的油量。"];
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
  for(const [p,c,key,label] of [[upper,red,"give","高溫端的熱量"],[lower,blue,"draw","低溫端的熱量"]]){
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
  const hint=!linked?"上端送熱、下端取熱。橫向每格是 1/30 J/K。可逆循環要求兩端的 Q ÷ T 相同，試著對齊右邊界。":
    !run?"兩塊面積之差超過 40 J，配重降到底也不夠。縮短寬度或拉近兩個溫度。":
    "每塊面積是溫度乘上寬度。用送熱和取熱的差算出配重該降多遠，再比較熱量比和溫度比。";
  return [run&&send===120&&take===90,reading,hint];
}

lab("heat-engine-principle","用兩塊面積倒轉熱機",
 "現在由配重供能。拖上端送熱 120 J、下端取熱 90 J。每塊面積是溫度乘以熵變量 ΔS，兩端必須等寬。上下選溫度，左右調寬度。接合後觀察配重。",
 "正轉時，吸熱與排熱之差等於提升配重的功。反轉成熱泵時，配重下降，位能和冷端吸來的熱一起送到高溫端。理想可逆循環的兩端熱量大小比等於絕對溫度比。",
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
  if(u.final)u.tap("run","轉動飛輪試跑",185,69,()=>[stop,T,1,Tc]);
  else{
    u.tap("lift","轉動飛輪試跑",185,69,()=>[stop,T,1,Tc,0,0]);
    u.legacy("run","轉動飛輪試跑",()=>[stop,T,1,Tc],"tap");
  }
  R(362,y-12,50,24,dim,gold,2);W(387,y,"20 N",bg,14);
  L(446,47,446,191,steel,5);ticks(446,47,446,191,8,-12,2);
  L(413,v,446,v,mint,5);C(446,v,9,bg,mint);
  W(420,224,stop+" m",mint);
  u.drag("stop","配重停靠扣",446,v,(x,y)=>[tick((191-y)/18,0,8)/2,T,0,Tc]);
  W(62,43,"QH",red);W(307,43,"QC",blue);
  if(u.final){
    rail(29,202,128,(T-340)/160,8);rail(189,202,128,(Tc-240)/80,8);
    for(const [x,v] of [[29,340],[157,500],[189,240],[317,320]])W(x,226,v+"",x<180?red:blue,15);
    u.drag("bath","選高溫熱庫",29+.8*(T-340),202,x=>[stop,340+20*tick((x-29)/16,0,8),0,Tc]);
    u.drag("sink","選低溫熱庫",189+1.6*(Tc-240),202,x=>[stop,T,0,240+10*tick((x-189)/16,0,8)]);
  }else W(170,212,"QH = 100 J     QC = 60 J",ink);
  const text=!u.final&&run?"h = "+h+" m · W = "+work+" J · "+(stop===h?"配重已扣住":stop>h?"配重未到扣位":"配重超過扣位"):!run?"停靠扣 "+stop+" m":work?
    (work<0?"熱泵":"熱機")+" · W = "+n(work)+" J · "+(work<0?"送熱 ":"吸熱 ")+n(Math.abs(hot),1)+" J · "+(work<0?"取熱 ":"排熱 ")+n(Math.abs(cold),1)+" J":
    "配重未移動";
  return [run&&hot===-120&&cold===-90,T+" / "+Tc+" K · "+text,
    stop>=initial?"停靠扣比原位低，配重才會釋放位能。每變動一格高度，位能就變 10 J。":
    "熱泵需要的功是送熱與取熱的差。可逆時，送熱 ÷ 取熱 = 高溫 ÷ 低溫。改設定就會恢復到試跑前。"];
});

lab("density-lab","壓住浮起的試片",
 "30 g 試片浮在沉子上方。沿左尺加力下壓，找出剛好全浸的最小力。在右圖標出自由浮時的水線，g 取 10。",
 "自由浮時排水質量等於試片質量，全浸才排開整塊體積。兩次體積相除就是浸入的比例。沉子要從兩個讀數都扣掉。",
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
    u.drag("press","調節試片下壓力",24,38+6*force,(_,y)=>sample(tick((y-38)/6,0,24),guess));
    u.drag("draft","畫自由浮的水線",419,y,(_,y)=>sample(force,tick((185-y)/6,0,20)));
  }
  const measure=(x,y)=>[p,m,tick((208-y)/10,1,14)*5],sink=()=>[1,m,v],tie=()=>[2,m,v],snap=p?()=>[p,m|p,v]:null;
  if(u.final){
    u.legacy("measure","淨排水量",measure);u.legacy("sink","只放沉子",sink,"btn");
    u.legacy("tie","綁好一起放",tie,"btn");u.legacy("snap","記下液面",snap,"btn");
  }else{
    u.drag("measure","淨排水量",315,208-2*v,measure);
    u.btn("sink","只放沉子",sink);u.legacy("tie","綁好一起放",tie,"btn");u.btn("snap","記下液面",snap);
  }
  if(!u.final||line==null&&m===3)return [m===3&&v===40,(u.final?"舊版紀錄 · ":"")+"ΔV = "+v+" mL · ρ = "+(m===3?n(30/v):"?")+" g/cm³","試片和沉子一起排開的水，不能全算在試片身上。"];
  const match=force===10&&Math.abs(2*guess-30)<=1;
  return [match,"沉子 80 mL · 自浮 110 mL · "+n(force/100)+" N → "+q+" mL · "+5*guess+"%"+
    (m===7?" · ρ = "+n(30/40)+" g/cm³":""),
    force<10?"試片仍有一部分露出。逐格下壓，看看水位從哪一格起不再上升。":
    force>10?"下方擋架已承受額外的力。減小壓力，找出保持相同水位的最小力。":
    match?"浮起時有一部分露在水面，這部分不排水。":"以全浸的淨排水量為整塊體積。自由浮時排多少水？水線以下才是浸入的部分。"];
});

lab("atmospheric-pressure","手動抽氣罩",
 "用最少抽氣次數承受至少 160 N。鎖閥後拖兩支箭頭，左右選吊點、上下調力。讓兩支座同時降到 0 N，安全扣也不受力。",
 "外壓 100 kPa，罩口面積 20 cm²。內外壓差乘上罩口面積，就是向下的合力大小。兩支座同時卸載時，兩條吊索的總拉力要平衡這股力，左右拉力乘上各自到中心的距離也要相等。",
 [0,0,0,160],[["valve"],["pump"],["valve"],["sling0",134,51],["sling1",254,86]],([v,m,k,force,mode=0,f1=80,d1=3,f2=80,d2=3],u)=>{
  const live=u.final&&mode>=0;
  if(u.final&&!live)u.archive?.("沿用罩內的 25 kPa，每次抽走一半剩餘氣體。外壓 100 kPa，罩口 20 cm²。以最少抽氣次數承受 160 N，鎖閥並拖動彈簧秤，找出恰好不離座的最大拉力。","定溫定容時抽走一半分子，內壓減半。每次再抽的效益遞減，壓差不能超過外壓。");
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
  u.tap("valve",v?"鎖閥":"開閥",332,52,()=>state(1-v,m));
  u.tap("pump","抽氣",408,130,v&&m<5?()=>state(v,m+1):null);
  const spring=(x,y)=>[v,m,1,5*tick((280-y)/5,15,45),-1];
  if(live){
    if(!mode)u.legacy("pull","調整試拉力",v?null:spring);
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
      u.drag("sling"+i,i?"調右吊點和拉力":"調左吊點和拉力",x,y,v?null:change,(i?f2:f1)+" N × "+(i?d2:d1));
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
      m>3?"抽氣已超過需要。撤回多餘的一次，從上次試拉的差額推算新承載力。":
      v?"鎖閥後才能掛上兩條吊索。看上次的試拉差額，再估算內壓減半後能多承受多少。":
      !k?"每個孔距算一格。拖動箭頭試拉，下方讀數是左右支座受力。正值表示仍壓著支座，負值表示安全扣拉住。":
      !diff?"兩邊力矩已平衡。看看兩支座還各承擔多少力。若壓差產生的合力不足 160 N，開閥再抽氣。":
      "哪邊先翹起？把那邊吊點移近中央，看看兩支座的力會怎麼分配。"];
  }
  if(u.final){P([[52,31],[52,17],[167,17],[167,53],[182,53]],dim,2);S(52,31,52,280-force,5,5,gold)}
  A(182,75,182,75-force/4,k?fail?red:mint:dim);
  W(121,42,force+" N",fail?red:gold);
  if(u.final){
    L(32,55,32,205,ink);
    for(let i=0;i<=30;i++)L(32,55+5*i,i%5?37:45,55+5*i,dim);
    L(32,280-force,65,280-force,gold,2);
    u.drag("pull","調整試拉力",32,280-force,v?null:spring,force+" N");
  }else u.btn("test","試拉 160 N",!v?()=>[v,m,1,force]:null);
  return [!!k&&m===3&&force===F,n(p,3)+" kPa · "+force+" N · "+(!k?"—":fail?"↑":"✓")+(k&&!u.final?" · ΔF = "+n(F-force)+" N":""),
    m>3?"這次排氣過多。撤回一次抽氣，比較兩次可承受的最大力。":v?"先鎖閥再試拉。外壓與內壓的差乘上罩口面積，才是向下的合力。":fail?"安全扣阻止罩子離座。拉力過大，減小拉力或調整罩內氣壓。":"左側每格 5 N，向上拉力變大。試著找出能承受與無法承受的相鄰兩格。"];
});

lab("surface-tension","肥皂膜的滑桿",
 "兩條繩的張力各等於剛才整張膜的拉力。抓右下角設膜寬與行程，從同寬的虛線起算，讓兩面合計增加 60 cm²。移右繩座讓滑桿平衡，合力在 ±0.25 mN 內。",
 "膜有兩面，沿桿的總拉力是 2γL。同寬滑動只改面積。兩條繩保持相同張力，水平分量互相抵銷，垂直分量相加。",
 [5,1,0],[["corner",266,106],["yoke",242,138]],([a,m,h,mode=0,q=4,v=4],u)=>{
  if(u.final&&mode<0)u.archive?.("把兩面都出力的膜調到平衡。每枚砝碼 2 mN，至少掛三枚。將平衡的滑桿下移 4 cm，檢查膜面積改變後會不會失衡。","膜有兩面，沿桿的總拉力是 2γL。改變桿的位置只改面積，不改有效接觸長度。",null);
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
    u.drag("corner","夾右下角設寬度與行程",b,y,(x,p)=>
      x>=134&&x<=362&&p>=38&&p<=174?[tick((x-106)/16,3,15),m,tick((p-58)/16,0,6),1,q,v]:keep(),a+" × "+h+" cm");
    u.drag("yoke","移動右繩座並連動左側",x,z,(p,r)=>
      p>=c+2&&p<=c+129&&r>=y+9&&r<=y+80?[a,m,h,1,tick((p-c)/8,2,14),tick((r-y)/8,3,8)]:keep(),"θ "+n(theta,1)+"°");
    if(!mode){
      // Enter the original single-weight experiment on archived actions.
      const c=110+10*a,at=117+14*h+8*m,ok=Math.abs(.6*a-2*m)<1e-6;
      const more=()=>[a,m+1,0,-1],less=()=>[a,m-1,0,-1];
      u.legacy("width","拉動右框",x=>[tick((x-110)/20,3,15),m,0,-1]);
      u.legacy("slide","下移平衡桿",ok?(x,r)=>[a,m,tick((r-105)/14,0,4),-1]:null);
      u.legacy("lower","下移平衡桿",ok?(x,r)=>[a,m,Math.abs(x-c)<91&&r>=90&&r<=201?tick((r-105)/14,0,6):h,-1]:null);
      u.legacy("add","掛一枚",m<6?more:null,"btn");
      u.legacy("remove","拿掉一枚",m?less:null,"btn");
      u.legacy("hang","拖一枚砝碼到吊架",m<6?(p,q)=>Math.abs(p-c)<=57&&Math.abs(q-at)<=40?more():[a,m,h,-1]:null);
      u.legacy("unhook","把砝碼放回右側",m?(p,q)=>p>=383&&q>=157?less():[a,m,h,-1]:null);
    }
    return [balanced&&area===60,"L "+a+" cm · Δh "+h+" cm · θ "+n(theta,1)+"° · ΔA "+area+" cm² · ΔE "+3*area+" μJ",
      area!==60?"先比較虛線到滑桿的距離與膜寬。面積和表面能都要算進前後兩面。":
      balanced?"同樣增加 60 cm²，若改用更寬更短的一段，繩子該更靠近鉛直還是水平？":
      "上輪實測合力加上掛重就是一條繩的張力。兩邊繩座對稱，θ 從鉛直量。數格子，比較垂直邊和斜邊的長度。"];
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
  u.drag("width","拉動右框",b,58,x=>record(tick((x-110)/20,3,15),m,0),"L = "+a+" cm");
  if(u.final){
    for(let j=0;j<=6;j++)L(74,105+14*j,94,105+14*j,dim);
    const balanced=Math.abs(F)<1e-6;
    u.legacy("slide","下移平衡桿",balanced?(x,r)=>record(a,m,tick((r-105)/14,0,4)):null);
    u.drag("lower","下移平衡桿",c,y,balanced?(p,r)=>
      Math.abs(p-c)<91&&r>=90&&r<=201?record(a,m,tick((r-105)/14,0,6)):record(a,m,h):null,"Δh "+h+" cm");
  }
  const more=()=>record(a,m+1,0),less=()=>record(a,m-1,0);
  u.legacy("add","掛一枚",m<6?more:null,"btn");
  u.legacy("remove","拿掉一枚",m?less:null,"btn");
  if(m<6)u.drag("hang","拖一枚砝碼到吊架",438,214-8*(5-m),(p,q)=>
    Math.abs(p-c)<=57&&Math.abs(q-at)<=40?more():record(a,m,h),m+" × 2 mN");
  if(m)u.drag("unhook","把砝碼放回右側",c+36,at,(p,q)=>
    p>=383&&q>=157?less():record(a,m,h),m+" × 2 mN");
  return [m>=3&&Math.abs(F)<1e-6&&h===4,(u.final?"":"γL − mg = "+n(.3*a-2*m)+" mN · ")+"ΔF = "+n(F)+" mN · Δh = "+h+" cm · ΔA = "+2*a*h+" cm²",
    Math.abs(F)<1e-6?"保持右框不動，改移下方的桿。面積讀數包含兩面。":"注意 cm 與 m 換算，別漏掉另一層表面。"];
});

lab("calorimetry-mixing","不能倒掉的水",
 "保留剛混好的 300 g。拉動冷熱針筒，按中間的閥，先抽出等量舊水留樣，再注入新水。讓混合後的水升至 50°C。",
 "取出的水帶走原本的熱量。熱針筒補進的熱量要扣掉這一份，冷針筒還會降溫。末溫由留下和加入的各份水按質量加權。",
 [30,0],[["hot",76,46],["cold",404,130],["exchange"]],([h,q,c],u)=>{
  const original=u.final&&c==null&&(q||h!==u.prior[0][0]);
  if(u.final){
    u.legacy("split","分配兩槽水量",q?null:x=>[10*tick((x-88)/15.2,0,20),0]);
    u.legacy("pour",q?"換新杯":"打開分流閥",()=>[h,1-q],"tap");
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
      u.drag(i?"cold":"hot",i?"抽取冷水":"抽取熱水",x,y,q?null:(_,y)=>{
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
    u.tap("exchange",q?"取回原樣重做":"等量換水",240,43,q||out?()=>[hot,1-q,cold]:null);
    return [q&&T===50,"300 g · "+n(start)+" → "+n(T,1)+"°C · 80°C × "+hot+" g · 20°C × "+cold+" g",
      !q?"留樣的水原本幾度？每換進 1 g 熱水、冷水，分別比換掉的那一克高或低幾度？":
      T>50?"換入的熱量太多。可減少熱水，或再換入一些冷水。按閥取回原樣。":
      T<50?"留樣筒帶走了熱量。按閥取回原樣，再比較兩針筒對升溫的作用。":"試著同時改變兩針筒。加入更多冷水，熱水需要增加同樣多嗎？"];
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
    u.tap("exchange","取回原樣重做",91,166,()=>[25,0,25]);
    return [q&&h===150,"舊版紀錄 · "+(q?300:100)+" g · "+n(T)+"°C","把杯裡已有的冷水一起算進去。"];
  }
  u.drag("split","分配兩槽水量",b,59,q?null:x=>[10*tick((x-88)/15.2,0,20),0]);
  u.tap("pour",q?"換新杯":"打開分流閥",91,166,()=>[h,1-q]);
  return [q&&T===50,(q?300:100)+" g · "+n(T)+"°C",
    "50°C 在兩水溫的正中間。把杯裡已有的冷水一起算進去，再分配剩餘空間。"];
});

lab("u-tube-manometer","讓兩邊的水面復位",
 "把剛量取的油分到兩臂。油柱長度差要等於上次水面落差。用右泵加壓或抽氣，使兩個水油界面等高。取 g＝10 m/s²。",
 "兩個水油界面等高時，右側表壓等於左油柱壓力減右油柱壓力。兩柱交換，泵也要反向。",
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
  u.legacy("press","右側壓力",press);
  if(u.final){
    u.legacy("estimate","回推液體密度",x=>[k,p,400+100*tick((x-120)/20.5,0,8)]);
    const z=120+170*J/amountOil,w=116-.1*p,diff=Math.abs((u.prior[0][1]-80*amountOil)/100);
    W(187,17,"|Δh₁| = "+diff+" cm",ink,16);
    W(55,201,H+" cm",gold);W(342,201,J+" cm",gold);
    R(119,209,172,14,bg,dim);R(120,210,170,12,gold);
    ticks(120,211,290,211,2*amountOil,10,5,ink);R(z-6,205,12,22,steel,mint);
    L(120,216,120,193,dim,3);L(290,216,290,181,dim,3);
    u.drag("divide","把油分到兩臂",z,216,x=>[k,p,r,amountOil-tick((x-120)*amountOil/85,0,2*amountOil)/2,amountOil],
      H+" / "+J+" cm");
    L(396,16,396,216,dim,4);ticks(389,16,389,216,50,-14,5);
    L(373,116,417,116,ink,2);R(379,w-4,34,8,steel,mint);
    W(445,24,"+",mint,22);W(445,210,"−",blue,22);
    W(445,105,signed(p),ink,16);W(445,127,"Pa",dim,16);
    u.drag("pump","加壓或抽氣",396,w,(_,y)=>[k,40*tick((116-y)/4,-25,25),r,H,amountOil],signed(p)+" Pa");
    if(p)A(288,p>0?29:43,288,p>0?43:29,red,2);
    if(left==null&&r===800&&p===800)return [true,"舊版紀錄 · "+"Δh = 0 cm · 800 Pa · ρ = 800 kg/m³","兩個水面等高。"];
    const amount=Math.abs(H-J),same=amount===diff;
    return [same&&d===0,"hₗ − hᵣ = "+signed(-d)+" cm · "+signed(p)+" Pa · "+H+" / "+J+" cm"+
      (same&&d===0?" · ρ = "+n(Math.abs(p)/(.1*amount))+" kg/m³":""),
      !same?"先比兩段金色油柱的長度差，再看上次的水位落差。移一格，一邊增加 0.5 cm，另一邊呢？":
      (H-J)*p<0?"泵和較長的油柱讓水位往同一方向偏了。保留分油量，試試另一種泵壓方向。":
      "上次用水柱壓力減去水位落差的壓力，可得整段油柱的壓力。這次只算兩柱的差。"];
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
  u.legacy("oil","加入油柱",k?null:()=>[1,p,r],"tap");
  u.drag("draw","設定注油量",35,160-9.6*H,(_,y)=>{
    const h=2.5*tick((160-y)/24,0,5);
    return [h?1:0,p,r,h,h];
  },H+" cm");
  u.drag("head","按水柱高度設定表壓",396,164-p*.08,(_,y)=>[k,50*tick((164-y)/4,0,30),r,H,H],p/100+" cm H₂O");
  return [false,H+" cm · "+p+" Pa · hₗ − hᵣ = "+n(-d)+" cm",""];
});

lab("metal-specific-heat","量熱器的公平比較",
 "換成等質量的新試片。把中央電極拖到左右弧形插座，每格供熱 225 J。讓兩杯溫升相同，都在 10 至 20 K 之間。哪一杯需要較多熱量？",
 "上次供熱相同，B 用較少的質量達到同一溫升。這次兩杯各 100 g，忽略熱損。當溫升也相同時，所需熱量的比就是比熱的比。",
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
        u.legacy("heat"+i,i?"加熱 B":"加熱 A",()=>i?old(m,a,1,0):old(m,1,b,0),"tap");
        if(live)u.legacy("take"+i,i?"選 B":"選 A",a&&b?()=>old(m,a,b,i+1):null,"btn");
      }
      u.legacy("grams","B 的質量",p=>old(50+25*tick((p-235)/20,0,6),a,0,0));
    }
    return {dose,slice};
  };
  const {dose,slice}=previous(m,a,b,k);
  if(live){
    if(!mode){
      u.legacy("feed","把 900 J 加熱頭接到插座",dose);
      u.legacy("slice","分切 B 樣本",slice);
    }
    [a,b]=mode?[a,b]:[0,0];m=100;
  }else if(u.final)u.archive?.("保留 A 的紀錄，把 B 調成與 A 等質量，再供給 B 同樣的 900 J 熱量。選出比熱較大的金屬。","熱量和質量相同時，溫升較小的樣品比熱較大。只要其中一個條件不同，就不能直接比較溫升。");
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
    u.btn("take"+i,i?"選 B":"選 A",a&&b?()=>old(m,a,b,i+1):null);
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
    u.drag("contact","接通加熱脈衝",236,151,tip,(a?225*a:"—")+" / "+(b?225*b:"—")+" J");
    return [a>=2&&a<=4&&b===2*a,"Q "+225*a+" / "+225*b+" J · ΔT "+(a?tA:"—")+" / "+(b?tB:"—")+" K"+
      (a&&b?" · |A − B| "+n(dT)+" K":""),
      a&&b&&!dT&&tA<10?"兩杯溫升已相等，卻都不到 10 K。怎樣增加兩邊的供熱，才能維持相同的溫升？":
      a&&b&&a===b?"一樣的供熱、一樣的質量，哪一杯溫升比較小？它的比熱比較大還是小？":
      "每條弧從左到右可選一至八次脈衝。每次重接都換同質量的冷試片。比較中央兩柱，一次脈衝各升溫多少？"];
  }
  // The cartridge delivers the same measured pulse to either socket.
  W(236,47,"900 J",gold,16);
  R(215,68,42,34,steel,gold,4);
  for(let j=0;j<2;j++)L(211+50*j,78,211+50*j,92,dim,5);
  W(236,128,"Q",gold,17);
  u.drag("feed","把 900 J 加熱頭接到插座",236,85,dose,"900 J");
  const blade=61+2*(m-25);
  R(61,198,350,20,steel,dim,3);R(61,198,blade-61,20,gold);
  ticks(61,218,411,218,35,10,5);
  R(blade-4,191,8,30,mint,ink,2);
  W(26,208,"25",dim,15);W(449,208,"200",dim,15);
  u.drag("slice","分切 B 樣本",blade,206,slice,m+" g");
  return [m===100&&a+b===2&&k===2,"Δm = "+(m-100)+" g · ΔT = "+(a?20:"—")+", "+(b?n(1000/m):"—")+" K",m!==100?"加熱前比較兩杯的克數。改變 B 的質量之後，記得重新接上加熱頭。":"若質量相同，哪一塊需要更多熱量才能升高一度？"];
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
  for(const [i,j,key,label,color] of [[l,0,"hJaw","熱側夾頭",red],[r,1,"cJaw","冷側夾頭",blue]]){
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
  u.tap("shunt",on?"提起接桿":"壓下接桿",434,26,()=>set(l,r,1-on));
  const split=Math.abs(bar-belt)<=.15,pass=!!on&&split&&Math.abs(mid-70)<=.6;
  return [pass,on?
    "棒內"+" "+n(bar)+" W · "+"帶內"+" "+n(belt)+" W · "+"帶中央"+" "+n(mid,1)+"°C · "+"熱端"+" "+n(flow)+" W":
    "原棒"+" "+n(T(l),1)+" / "+n(T(r),1)+"°C · ΔT = "+n(T(l)-T(r),1)+"°C · 10 W",
    !on?"夾頭之間原本降了幾度？先找出和導熱帶等熱阻的一段，再壓下接桿。":
    !split?"哪一路流得多？想想要讓那一路的熱阻變大還是變小。移動夾頭會先斷開導熱帶。":
    !pass?"熱流已平分。讓兩夾頭外側的溫降相同，帶中央才會停在兩端的平均溫度。":"灰線是原本的 10 W。新曲線在兩夾頭之間比較平，兩端則變陡了。"];
}
lab("heat-conduction","修復熱接點",
 "把 2 K/W 的導熱帶跨接在棒上。移動兩個夾頭，壓下接桿。穩定後讓兩路熱流相差不超過 0.15 W，帶中央為 70 ± 0.6°C。",
 "兩路的溫差相同，熱阻相等就會平分熱流。帶中央為 70°C 表示兩夾頭外的熱阻也相等。跨接後總熱阻降低，流過兩端的熱流增加。",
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
    if(bridge)u.legacy("fit"+i,"交換棒段 "+id,(p,q)=>fit(p,q,true));
    else u.drag("fit"+i,"交換棒段 "+id,x+60,96,(p,q)=>fit(p,q,true));
  });
  for(const i of [0,1]){
    u.legacy("join"+i,i?"交換右兩段":"交換左兩段",()=>i?[a,c,b,0,0]:[b,a,c,0,0],"tap");
  }
  u.legacy("meter","移動接觸溫度計",x=>{
    const j=tick((x-60)/120,0,2);
    return [a,b,c,j,j?m|(1<<(j-1)):m];
  });
  (bridge?u.legacyTrace:u.trace)("profile",dual?"滑動雙針測溫橋":"沿軌道量溫度分布",sensor,55,points=>{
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
    (u.final?"舊版紀錄 · ":"")+"Q/t = 10 W · "+[1,2].map(i=>m&(1<<(i-1))?T[i]+"°C":"—").join(" / ")+" · T = "+n(temperature(k),1)+"°C",
    "交換任兩段後，重新沿軌道掃過兩個接點。每段的溫降對應灰線哪一段？"];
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
    "灰線 "+mid+"°C · "+(contact?"ΔT = "+n(drop,1)+"°C · T̄ = "+n(mean,1)+"°C":"雙針未接觸"),
    !contact?"先讓綠色兩針都碰到棒段。接點的舊讀數保留在灰線上。":
    Math.abs(drop-10)>1?"半段就要降 10°C。找灰線中每整段降 20°C 的棒，再想它該接在哪裡。":
    Math.abs(d)>2?"兩針溫差已符合。若整段都太熱或太冷，回想左邊還要先降幾度。":"兩針溫差與平均都符合。"];
});

lab("newton-cooling","冷卻接力賽",
 "80°C 樣本共走三段，兩槽各用一次。選先入的槽，把它的換槽扣拖到圖上的預報換槽點，橫向是時間，縱向是溫度。讓樣本最後維持在 20°C。",
 "停留兩段後只剩原溫差的四分之一。最後一浴也可能只維持溫度，因為樣本進入前就已達到水浴溫度。",
 [80,0,80,1,0],[["switch0",286,133]],([T,m,q,h,t,program=0,expected=0],u)=>{
  if(u.final&&m&&!program)u.archive?.("讓 80°C 樣本經過 0°C、20°C 兩浴各一次，合計三段時間，終溫 20°C。每段讓樣本與當前水浴的溫差減半。",null,null);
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
      u.drag("switch"+i,i?"從室溫槽預報換槽點":"從冰水槽預報換槽點",x-42,216,(p,r)=>{
        if(p<70||p>390||r<12||r>184)return [T,m,q,h,t,program,expected];
        const a=tick((p-62)/56,1,5)/2,b=3-a,pred=5*tick((169-r)/9,0,16);
        const s=20*i,mid=s+(80-s)/2**a,end=20-s+(mid-20+s)/2**b;
        return [end,3,mid,b,3,1+i,pred];
      },program===i+1?(3-h)+" Δt · □ "+expected+"°C":null);
    }
    if(!m){
      for(const i of [0,1])u.legacy("bath"+i,i?"室溫水浴":"冰水浴",()=>{
        const temp=20*i+(80-20*i)/2**h;
        return [temp,1<<i,temp,h,h];
      },"tap");
      u.legacy("duration","下次停留段數",x=>[T,m,q,1+tick((x-175)/130,0,1),t]);
      u.legacy("immerse","拖樣本到水浴出口刻度",(p,y)=>{
        const i=p<240?0:1,d=tick((p-14-248*i)/34,1,5)/2,temp=20*i+(80-20*i)/2**d;
        return Math.abs(p-116-248*i)>90||y<116||y>218?[T,m,q,h,t]:[temp,1<<i,temp,d,d];
      });
    }
    if(program)u.btn("replace","重新放入熱樣本",()=>[80,0,80,1,0]);
    return [!!program&&T===20&&q===expected,program?
      v+"°C → "+(20-v)+"°C · "+(3-h)+" Δt · □ "+expected+"°C · ● "+n(q)+"°C → "+n(T)+"°C":"80°C · 3 Δt",
      !program?"灰線留下兩次實測。交換時想讓第二段曲線水平，樣本該帶著什麼溫度入槽？":
      T!==20?"圓點是實測，方框是預報。換槽後若曲線仍在變，檢查兩槽的次序和換槽時間。":"換槽後已經等溫。把預報方框移到實測曲線改變斜率的位置。"];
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
    u.legacy("bath"+i,i?"室溫水浴":"冰水浴",used?null:()=>dwell(i,h),"tap");
  }
  R(x-12,136,24,35,T>50?red:T>20?gold:blue,ink,5);
  L(x,132,x,170,steel,2);
  u.legacy("duration","下次停留段數",m===3?null:x=>[T,m,q,1+tick((x-175)/130,0,1),t]);
  u.drag("immerse","拖樣本到水浴出口刻度",x,152,m===3?null:(p,y)=>{
    const i=p<240?0:1;
    return m&(1<<i)||Math.abs(p-116-248*i)>90||y<116||y>218?[T,m,q,h,t]:
      dwell(i,tick((p-14-248*i)/34,1,5)/2);
  },m?h+" Δt":null);
  u.btn("replace","重新放入熱樣本",m?()=>[80,0,80,1,0]:null);
  const reading="80"+(m?" → "+n(q):"")+(m===3?" → "+n(T):"")+"°C · t = "+t+" Δt";
  return [m===3&&T===20&&t===3,reading,
    m===3&&t!==3?"每槽只能通過一次。沿槽的每一小格是半段，先比對總時間。":
    "灰線是上次的紀錄。哪一浴能先把樣本帶到另一浴的溫度，讓之後的曲線變水平？"];
});

lab("four-stroke-engine","四行程配氣正時台",
 "順時針讀凸輪盤。從 IN 或 OUT 描過要開閥的圓點，每點代表一個 90° 區段，重畫可改。把紅色點火銷轉到觸發角。拖下尺預看，點曲柄試轉兩圈。",
 "曲軸轉 720° 才完成四行程，凸輪軸只轉 360°。理想模型不計汽門重疊和點火提前。第一次下行吸氣，壓縮至上止點才點火，最後一次上行排氣。",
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
    u.drag("gear","選凸輪軸鏈輪",266+81*(ratio-1),193,x=>[1+tick((x-266)/81,0,2),0,i,s,o,test],16*ratio+" T");
    u.drag("crank","向右轉到下止點",px,py,(x,y)=>[ratio,15*tick(deg(Math.atan2(Math.max(0,x-118),192-y))/15,0,12),i,s,o,test],t+"°");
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
      u.trace(n?"exhaustArc":"intakeArc",n?"描排氣凸輪":"描進氣凸輪",x,106,pts=>{
        let mask=0;
        for(let h=0;h<4;h++)if(u.trail(pts,...pos(68,h+.5),24))mask|=1<<h;
        if(!mask)return [ratio,t,i,s,o,test,im,om];
        const bit=Math.log2(mask&-mask);
        return [ratio,0,n?i:bit,s,n?bit:o,-1,n?im:mask,n?mask:om];
      });
    }
    u.drag("pin","旋轉點火銷",...pin,(x,y)=>{
      const slot=(Math.round(2*Math.atan2(x-345,106-y)/Math.PI)+4)%4;
      return [ratio,0,i,slot,o,-1,im,om];
    },s*90+"°");
    for(const [idx,key]of ["in","spark","out"].entries())
      u.legacy(key,["進氣凸輪","點火觸點","排氣凸輪"][idx],x=>[ratio,0,...put([i,s,o],idx,tick((x-301)/49,0,3)),-1]);
    rail(291,220,157,t/720,8);W(250,220,cam+"°",mint);
    u.drag("inspect","預看凸輪角",291+157*t/720,220,x=>[ratio,90*tick((x-291)*8/157,0,8),i,s,o,-1,im,om],n(cam,1)+"°");
    u.tap("run","試轉兩圈",px,py,()=>{
      // Compare actual contacts on the camshaft with the gas exchange
      // needed on each stroke. Stop at the first failed stroke.
      for(let j=0;j<4;j++)if(!!(im&(1<<j))!==(j===0)||!!(om&(1<<j))!==(j===3)||(s===j)!==(j===2))return [ratio,180*j+90,i,s,o,j,im,om];
      return [ratio,720,i,s,o,4,im,om];
    });
  }
  const angles=bits=>[0,1,2,3].filter(j=>bits&(1<<j)).map(j=>j*90+"°").join("+");
  const fault=test<0?"可預看":test===4?"循環完成":intake&&exhaust?"兩閥同開":s===test&&test!==2?"提前點火":
    ["吸不到新氣","壓縮漏氣",!exhaust&&!intake?"錯過點火":"作功漏氣","廢氣未排出"][test];
  return [test===4,"↻ "+t+"° · "+(16*ratio)+" T · "+n(cam,1)+"°"+(u.final?" · IN "+angles(im)+" · ⚡ "+s*90+"° · OUT "+angles(om)+" · "+fault:""),
    test>=0&&test<4?"試車停在第一個出錯的行程。盤上的紅色角度是該段起點。活塞下行有兩次，哪一次需要吸氣？":
    "外圈弧是進氣，內圈是排氣。曲軸每走半圈，凸輪只走四分之一圈。點火應在哪一次上止點？"];
});

lab("brownian-diffusion","載玻片上的足跡",
 "可點時鐘換取樣間隔。把路程最長的粒子連到位移平方最大的粒子。用 4 s 的資料和 ⟨r²⟩＝4Dt，取左或右的時間夾，在方格上標出該時刻的方均根半徑。每格 1 μm。",
 "取樣間隔拉長會漏掉彎路，甚至改變路程排名。起點與終點沒變，位移平方的平均值就不變。若擴散係數固定，方均根位移隨時間的平方根增長，四條軌跡只能給出估計值。",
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
    u.drag("stage","標出固定微粒的位移",...P0(dx,dy),(p,q)=>{
      const d=tracks.map(row=>{const [x,y]=P0(...row.at(-1));return Math.hypot(x-p,y-q)});
      const id=d.indexOf(Math.min(...d));
      if(d[id]<=22){
        const [x,y]=tracks[id].at(-1);
        const residual=Math.max(...tracks[id].map(([p,q],j)=>Math.hypot(p-x*j/8,q-y*j/8)));
        return [x,y,id,r,-1,1,residual];
      }
      return [tick((p-52)/31,-1,6),tick((149-q)/31,-2,4),-1,r];
    },"("+dx+", "+dy+") μm");
    return [false,"4 s · Δ = ("+dx+", "+dy+") μm · 扣除漂移後最大偏移 "+residual+" μm",""];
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
    u.drag("bead"+i,"比較路程與位移 · "+"ABCD"[i],p,q,(a,b)=>{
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
  u.tap("sample","時鐘切換取樣間隔",288,216,()=>[dx,dy,pick,r,to,stride===1?4:1,horizon,theta]);
  u.legacy("radius","預測方均根位移",(x,y)=>[dx,dy,pick,tick((221-y)/20,1,9)/2,to,stride,9]);
  for(const t of [9,16]){
    const x=t===9?36:234,c=horizon===t?gold:dim;
    R(x-(t===9?19:51),19,70,36,steel,c,5);W(x+(t===9?32:-32),37,t+"s",ink,15);
    u.drag("clip"+t,t===9?"標 9 秒的量圈邊緣":"標 16 秒的量圈邊緣",x,37,(x,y)=>{
      if(x<18||x>252||y<15||y>223)return [dx,dy,pick,r,to,stride,horizon,theta];
      const distance=Math.hypot(x-135,y-119),a=Math.atan2(119-y,x-135);
      return [dx,dy,pick,tick(distance/11,1,9)/2,to,stride,t,a];
    },horizon===t?t+" s · "+r+" μm":null);
  }
  const largest=square[to]===Math.max(...square),longest=lengths[pick]===Math.max(...lengths),mean=square.reduce((a,b)=>a+b)/4;
  const letter=i=>i<0?"?":"ABCD"[i];
  return [longest&&largest&&horizon>0&&r*r===horizon*mean/4,
    "4 s · Δt = "+stride/2+" s · ℓ = "+lengths.map(v=>v.toFixed(1)).join("/")+" μm · r² = "+square.join("/")+" μm² · "+letter(pick)+" → "+letter(to)+(horizon?" · "+horizon+" s · R = "+r+" μm":" · R = ?"),
    !longest?"只累加本檔彩色折線的長度 ℓ。切換時鐘後，哪一條的彎路少算最多？":!largest?"比較線的另一端要連到 r² 最大的粒子。虛線顯示它的位移。":"先把四筆 r² 平均。從 4 秒推估更晚的量圈時，半徑和半徑的平方，哪個隨時間成正比？從任一時夾拖到預報的圓周上。"];
});
// 108–127 · wave trains and acoustic apparatus

lab("wave-types","逐格搬運波峰",
 "沿用剛才的傳播方向，時間只過一半。從左往右畫過下排四條導軌，預測波走半格時各個繩結的高度。每一小格是半個振幅。",
 "繩結只上下動。波形往右走，就從原圖左側找高度，往左走則看右側。只看四個結的讀值，可能漏掉結與結之間的波峰和波谷。",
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
        u.legacy("k"+j,"繩結"+" "+(j+1),(a,b)=>put(s,j,tick((h-b)/H,-1,1)));
        const set=(p,q)=>Math.abs(p-x)<=31&&Math.abs(q-h)<=H+13?put(s,j,tick(4*(h-q)/H,-4,4)/4):s;
        if(j)placeSecond=()=>u.drag("bead1","第二繩結",x,y,set);
        else{
          C(x,y,5,mint);
          u.legacy("bead0","繩結"+" 1",set);
        }
      }else if(!u.final)C(x,y,4,dim);
      else C(x,y,5,j<s[4]?gold:s[4]===-j-1?red:mint);
    });
  });
  if(u.final)u.trace("draw","畫下一幀繩波",21,163,points=>{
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
    u.drag("shutter","移動波峰",x,20,p=>{
      const delta=tick((p-360)/21.5,-4,4)/4;
      return [1-Math.abs(delta),s[1],s[2],s[3],0,delta||0];
    });
    placeSecond();
  }else W(355,18,dir===1?"Δx = +½ →":"← Δx = −½",gold,16);
  const label=(travel>0?"+":"")+travel;
  return [solved,"Δx = "+label+" · ["+s.slice(0,u.final?4:2).join(", ")+"]",
    s[4]<0?"畫線超出振幅範圍。重新起筆，讓每次交點都在垂直導軌上。":"跟著箭頭找波峰，再往相反方向看原本的折線。半格處的高度是多少？"];
});

lab("superposition","攔截雙峰脈衝",
 "相機沿用剛才的交會時刻。拖動金色波包的兩個頂點，讓主峰和旁瓣都與藍波抵消。拍照檢查整條繩。",
 "完全抵消需要逐點等大反向。即使合位移為零，兩個行進脈衝仍可在交會後繼續前進。",
 [0,1,0],[["crest",235,116],["tail",272,58],["expose"]],([t,a,f,c],u)=>{
  if(u.final){
    u.legacy("source","拉發射端改振幅與極性",(p,q)=>[t,tick((96-q)/16,-3,3),0]);
    u.legacy("clock","設定交會時刻",p=>[tick((p-85)/25,0,12)/2,a,0]);
    u.legacy("snap","拍下合成波",f?null:()=>[t,a,1],"btn");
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
    u.drag("crest","調整主峰",x,80-18*a,(_,y)=>[time,tick((80-y)/9,-6,6)/2,0,side]);
    u.drag("tail","調整旁瓣",other,80-18*side,(_,y)=>[time,a,0,.3*tick((80-y)/5.4,-6,6)]);
    u.btn("expose","拍下合成波",f?null:()=>[time,a,1,side]);
    return [!!f&&(c==null?t===3.5&&a===-2:peak<1e-7),
      "t = "+n(time)+" s · A = "+n(a)+" cm · B = "+n(side)+" cm · max = "+(f?n(peak):"—")+" cm",
      !f?"兩個金點可分別上下拉動。把藍色波形沿平衡線翻面，右側旁瓣會在哪一邊？":
      Math.abs(main)>.001?"主峰還有殘差。比較左右方向相反的兩列波在同一點的位移。":
      "主峰已抵消。旁瓣若仍可見，調右側金點再拍。"];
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
  u.drag("source","拉發射端改振幅與極性",26,96-16*a,(p,q)=>[t,tick((96-q)/16,-3,3),0]);
  rail(85,212,300,t/6,12);W(435,212,n(t)+" s");
  u.drag("clock","設定交會時刻",85+50*t,212,p=>[tick((p-85)/25,0,12)/2,a,0]);
  u.btn("snap","拍下合成波",f?null:()=>[t,a,1]);
  return [!!f&&peak<1e-7,"t = "+n(t)+" s · A₂ = "+a+" cm · max = "+(f?n(peak):"—")+" cm",
    t!==3.5?"兩包波都在前進，計算距離縮短 14 m 所需時間。":"最後一行是疊加結果。主峰消失了，旁邊的小峰也消失了嗎？"];
});

// Positions are 5 cm apart. At exact nodes and antinodes use the integer
// half-wave index so tiny floating point residues cannot masquerade as sound.
function stringLevel(m,j){
  const phase=m*j%24;
  return !phase?0:phase===12?1:Math.abs(Math.sin(Math.PI*phase/24));
}
lab("standing-wave","把兩個頻率分開",
 "固定探頭位置，輪流激發 150 和 200 Hz，各取樣一次。A 只收 150，B 只收 200。要收的振幅須超過波腹的 60%，另一頻率須為零。移動哪一支，就只清除那一支的紀錄。",
 "非接觸探頭不會夾住弦。讓不想收到的模態在探頭處形成波節，再檢查另一個模態的振幅。同一個位置換了頻率，可能從波節變成波腹。",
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
    u.drag(key,i?"移動探頭 B":"移動探頭 A",x,y,p=>{
      const v=tick((p-48)/16,1,23);
      if(v===j)return [m,a,b,a3,a4,b3,b4];
      return i?[m,a,v,a3,a4,-1,-1]:[m,v,b,-1,-1,b3,b4];
    },5*j+" cm · "+pct(levels[i]));
  });
  groove(9,159,462,76);
  for(const y of [183,211])C(108,y,4,(y===183?3:4)===m?mint:steel);
  W(67,180,50*m+" Hz",mint,17);C(63,210,17,steel,dim);
  L(63,210,63+(m===3?-10:10),202,ink,3);
  u.tap("tone",m===3?"切到 200 Hz":"切到 150 Hz",63,210,()=>[7-m,a,b,a3,a4,b3,b4]);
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
    u.tap("capture","記錄兩支探頭",424,198,!canSample?null:()=>m===3?[m,a,b,A0,a4,B0,b4]:[m,a,b,a3,A0,b3,B0]);
  }else{
    L(369,169,369,226,steel,2);W(417,185,"Δx",dim,16);W(417,212,5*Math.abs(a-b)+" cm",ink,18);
  }
  const live=m*50+" Hz · A "+5*a+" cm ("+pct(A0)+") · B "+5*b+" cm ("+pct(B0)+")";
  if(!final)return [false,live+" · Δx = "+Math.abs(a-b)*5+" cm","先分辨哪一點始終不動。"];
  const saved=stored.map(row=>row.map(pct).join(" / "));
  const captured=stored.flat().filter(v=>v>=0).length;
  return [a3>.6&&a4===0&&b3===0&&b4>.6,
    live+" · 取樣 "+captured+"/4（150 / 200 Hz）· A "+saved[0]+" · B "+saved[1],
    captured<4?"每格 5 cm。空心點保留另一頻率量到的極限。表下短線記錄 20 ms，水平線代表量到零，空白是還沒測。":
    a4>0?"A 仍收到 200 Hz。檢查 200 Hz 的整個振動週期，哪些位置始終靜止？":
    b3>0?"B 仍收到 150 Hz。回看 150 Hz 的兩條包絡線，找出振幅為零的位置。":
    "確認要留下的頻率在同一點還有足夠振幅。"];
});

lab("doppler","相鄰波前的間距",
 "每秒發一圈波，波速 100 m/s。從 0 s 往上畫音源車的位置，經過 1 s 再到 2 s。兩秒都向右，其中一秒車速是另一秒的三倍。讓右方首尾兩波相距 160 m。",
 "右行第一圈波前走了 200 m，最晚一圈才剛出發。兩圈相距多少只看總車程，中間那一圈的位置才會透露哪一秒比較快。",
 [0,0],[["drive",318,118,378,38]],([x,...p],u)=>{
  const live=u.final&&p[0]!==-2,fresh=p[0]===-1;
  if(u.final&&p[0]<0)p=p.slice(1);
  const old=(a,...points)=>u.final?[a,-2,...points]:[a,...points];
  const source=a=>old(10*tick((a-210)/13,0,18)-10,...p);
  const pulse=p.length<3&&Math.abs(x-p.at(-1))<100?()=>old(x,...p,x):null;
  if(u.final&&!live)u.archive?.("每秒發一圈波，波速 100 m/s。移動音源後再發兩次，讓右側波前間隔都是 70 m，保持等速。","前一圈向前傳播一秒時，音源也向前移動。前方波長縮短，後方的間距同時增加。");
  const q=d=>210+d*1.3,dx=p.slice(1).map((v,i)=>100+p[i]-v);
  if(live){
    if(!fresh){
      u.legacy("restart","清除波前",()=>old(0,0),"btn");
      u.legacy("source","移動音源",source);
      u.legacy("pulse","一秒後發射",pulse,"btn");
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
    u.trace("drive","畫出每秒車位",X(x),H(at),at===2?null:pts=>{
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
    u.btn("rewind","清除波前",p.length>1?()=>[0,-1,0]:null);
    const a=p[1],b=p[2]-a;
    return [a>0&&b>0&&p[2]===40&&(a===3*b||b===3*a),
      "x "+p.join(" / ")+" m · → "+front+" m · ← "+back+" m",
      p.length!==3?"橫軸是車位，縱軸是時間。先在 1 s 線選位置，再到 2 s。畫得越偏右，同一秒右方波前越密。":
      p[2]!==40?"比較兩段右方間距的總和。第一圈波前比車子多走了多遠？清除波前後重畫。":
      "前後兩圈已對上。哪一段位置變化比較大？比較中間波前兩側的間隔，再畫一次。"];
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
  u.drag("source","移動音源",q(x+10),214,source,x+" m");
  u.btn("pulse","一秒後發射",pulse);
  W(363,24,x+" m",gold);u.legacy("restart","清除波前",()=>old(0,0),"btn");
  u.btn("rewind","清除波前",p.length>1||x!==0?()=>old(0,0):null);
  return [dx.length===2&&dx.every(v=>v===70),x+" m · Δx = "+(dx.join(", ")||"?")+" m"+(p.length<3&&Math.abs(x-p.at(-1))>=100?" · |v| ≥ 100 m/s":""),"右方間距等於波走的距離扣掉音源前進的距離。每秒移動須小於 100 m。"];
});

lab("beats","拍音校時器",
 "同一音叉用滑套分別試 A、B 兩個設定。拖動兩個止擋，讓各自拍頻都減為上次的一半。兩個頻率的中點還要完全消拍。",
 "拍頻只顯示兩頻率差的大小。相同拍頻可能在基準的同一側或分居兩側。中點能消拍，表示兩設定恰好對稱。",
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
      u.legacy("a","前一峰",p=>[tick((p-30)/25,0,3),9,0,436]);
      u.legacy("b","後一峰",p=>[0,tick((p-30)/25,5,16),0,436]);
      u.legacy("tune","音叉微調",p=>[0,9,0,436+tick((p-83)/60,0,5)]);
      u.legacy("log","記錄峰距",()=>[0,9,0,436],"btn");
    }
    const set=(t,i,h)=>[t<0?0:2,i,0,436,0,435,441,t,h];
    const point=angle(axis);
    u.drag("pickup","轉動雙向拾音器",...point,(x,y)=>{
      const r=Math.hypot(x-132,y-120);
      if(r<43||r>102||x>148)return set(axis,b,jaw);
      const t=deg(Math.atan2(120-y,132-x));
      return set(5*tick(t/5,-18,18),b,jaw);
    },axis+"°");
    u.drag("span","夾住包絡外緣",X(b),Y(q),(x,y)=>{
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
    W(326,20,"相對振幅 · 0 – 1 s",ink,16);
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
    const note=one?"只收到一路":valley>1e-8?"谷底還有振幅":
      !touch?"夾口還沒碰到包絡":env(b/16)<1-1e-8?"這裡不是包絡峰":
      settled?"三個峰，共兩拍":b-a===4?"相鄰兩峰只隔一拍":"已超過兩拍";
    W(326,209,note,settled?mint:ink,16);
    return [false,axis+"° · 谷 "+n(valley,2)+" / 峰 "+n(peak,2)+" · 量規半幅 "+n(Math.abs(q)/10,2)+
      " · Δt = "+(one?"—":n(dt,4)+" s")+(settled?" · 拍頻 "+n(2/dt)+" Hz":"")+" · "+note,""];
  }
  if(!u.final)u.archiveRecent?.("先用原來的 436 Hz 低音叉。兩個標記之間要跨兩個完整拍週期，從第一個響度峰量到第三個峰。",null,
    "數灰色包絡的峰，藍色載波只供示意。兩個週期會有三個峰。");
  const live=u.final&&mode>=0;
  const old=(a,b,k,f)=>u.final?[a,b,k,f,-1]:[a,b,k,f];
  const cursor=i=>p=>i?old(a,tick((p-30)/25,5,16),0,436):old(tick((p-30)/25,0,3),b,0,436);
  const tune=p=>old(a,b,k,436+tick((p-83)/60,0,5));
  const log=()=>old(a,b,a===2&&b===6&&f===436?1:0,f);
  if(live){
    if(!mode){
      u.legacy("a","前一峰",cursor(0));u.legacy("b","後一峰",cursor(1));
      u.legacy("tune","音叉微調",tune);u.legacy("log","記錄峰距",log,"btn");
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
      u.drag("stop"+i,i?"設定音叉止擋 B":"設定音叉止擋 A",x,y,(z,r)=>{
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
    W(315,217,u.prior[0]?.length===9?"0 – 1 s · 灰線 "+n(base)+" Hz":"0 – 1 s · "+n(base)+" Hz → "+n(base/2)+" Hz",dim,16);
    return [rate(low)===base/2&&rate(high)===base/2&&rate(middle)===0,
      "A "+rate(low)+" Hz · B "+rate(high)+" Hz · ½ "+rate(middle)+" Hz",
      low===high?"兩次設定相同。試著往兩側找出另一對拍頻相同的設定。":
      "灰線是上次一秒內的響度包絡。比較 A、B 的峰距，讓它們都變成兩倍，青色中點的包絡則要變平。"];
  }
  if(u.final)u.archive?.("在波形上依序標出兩個相鄰的響度峰，量出拍頻後微調低音叉，直到拍音消失。","相鄰響度峰的時間差是拍週期。兩音叉頻率相等後，響度不再週期性忽大忽小。");
  const r=j=>30+25*j;
  groove(11,10,451,145);
  for(let j=0;j<=8;j++)L(30+j*50,23,30+j*50,134,steel,1);
  ticks(30,129,430,129,16,9,4);L(30,78,430,78,steel,1);
  for(let sign of [-1,1])line(120,t=>[30+400*t,78+42*sign*Math.abs(Math.cos(Math.PI*(440-f)*(t-.125)))],dim,1);
  line(240,t=>[30+400*t,78+42*Math.sin(46*Math.PI*t)*Math.cos(Math.PI*(440-f)*(t-.125))],blue);
  W(243,168,"0 – 1 s · 載波示意",dim,14);
  [a,b].forEach((j,i)=>{
    L(r(j),21,r(j),132,i?mint:gold,1,true);
    u.drag(i?"b":"a",i?"後一峰":"前一峰",r(j),142,cursor(i),n(j/16,4)+" s");
  });
  P([[18,180],[18,211],[31,220],[44,211],[44,180]],dim,4);L(31,220,31,232,dim,4);R(37,183+4*(f-436),14,7,gold);
  if(k)lamp(451,168,mint);rail(83,207,300,(f-436)/5,5);W(421,207,f+" Hz",ink,14);
  u.drag("tune","音叉微調",83+60*(f-436),207,tune,f+" Hz");
  u.btn("log","記錄峰距",log);
  return [!!k&&f===440,"Δt = "+n((b-a)/16,4)+" s · "+f+" Hz",k?"調整下方音叉，觀察包絡。":"用原始 436 Hz 的第一、第二個包絡峰記錄。"];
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

lab("resonance-tube","風琴管的改裝",
 "兩排的 A 位置不同。將 B 插到同排另一孔，扳動差動表。點音叉和管蓋實測。接法不變，讓 340 Hz 兩路相同且合成增強，510 Hz 兩路都有訊號卻合成為零。",
 "箭頭表示空氣位移，金線表示同一時刻的聲壓。空氣擠在一起時聲壓升高。每個頻率都以自己的聲壓最大值為單位。換向閘只改變 B 的接線方向，換孔才要重新量測。",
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
    const pitch=k*170+" Hz · "+(ok?"共鳴":"失諧");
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
      W(130,16,"ξ  空氣位移",mint,16);W(320,16,"p  聲壓",gold,16);
      for(const p of [73,363]){R(p-7,135,14,18,steel);R(p-14,151,28,5,dim)}
      pressureMark(j,181,blue);
      rail(40,184,360,j/12,12);
      R(x-12,173,24,22,steel,blue,4);C(x,184,5,blue);
      W(82,216,n(50*j/12,1)+" cm",ink,17);
      W(220,216,"P/Pₘ",gold,16);
      gauge(264,211,115,light?amp:0,gold);
      W(423,216,light?n(amp):"—",gold,17);
      u.drag("sensor","管內壓力探針",x,184,p=>[c,k,m,tick((p-40)/30,0,12),0],n(50*j/12,1)+" cm");
      u.tap("cap","右端管蓋",436,84,()=>[1-c,k,m,j,0]);
      u.btn("strike","敲擊試音",()=>[c,k,m,j,1]);
      return [false,pitch+" · P/Pₘ = "+(light?n(amp):"—"),
        !ok?"波形的位移節要落在封閉端。":"注意空氣幾乎不動的位置。試音後，這裡的聲壓是大還是小？"];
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
    u.drag("socket","換接 B 插頭",X(j2),bus,(p,r)=>{
      const a=r<84?2:10,b=tick((p-40)/30,1,11);
      if(Math.abs(r-(a===2?20:151))>21||Math.abs(p-X(b))>15||a===b)return base;
      return set(c,k,a,b);
    },"B "+cm(j2)+" cm");
    u.drag("bridge","扳動差動表",...switchAt(polarity),(p,r)=>{
      if(p<346||p>467||r<180||r>240||Math.hypot(p-405,r-166)>82)return base;
      return [c,k,m,j,f,j2,2,p<390?1:p>420?-1:0];
    },polarity>0?"A+B":polarity<0?"A−B":"—");
    u.tap("forkTap","換試音叉",18,84,()=>set(c,5-k,j,j2));
    u.tap("gate","開閉右端",436,84,()=>set(1-c,k,j,j2));
    if(!m&&c===1&&k===2&&j===2&&j2===5&&!polarity){
      // Both archived desks start at the sealed end reached in stage one.
      const prev=u.prior[0]?.[3]??12,pos=p=>tick((p-40)/30,0,12);
      u.legacy("sensor","管內壓力探針",p=>[1,2,0,pos(p),0,4,-1]);
      u.legacy("pitch","換一支音源",()=>[1,3,0,prev,0,4,-1],"btn");
      u.legacy("cap","右端管蓋",()=>[0,2,0,prev,0,4,-1],"tap");
      u.legacy("strike","敲擊試音",()=>[1,2,0,prev,1,4,-1],"btn");
      u.legacy("pick0","壓力探頭 A",p=>[1,2,0,pos(p),0,4,1]);
      u.legacy("pick1","壓力探頭 B",p=>[1,2,0,prev,0,pos(p),1]);
      u.legacy("mouth","開閉右端",()=>[0,2,1,prev,1,4,1],"tap");
      u.legacy("fork","換試音叉",()=>[1,3,2,prev,1,4,1],"tap");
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
    const clue=!polarity?"扳動差動表，選擇兩路怎麼接。已經量到的 A 和 B 可以直接比較兩種接法。":
      m===3&&equal&&anti&&polarity<0?"340 Hz 的同號訊號被抵消，510 Hz 的反號訊號卻加倍。兩次都接反了嗎？扳動差動表再比一次。":
      (m&1)&&equal&&eq(low.out,0)?"340 Hz 的 A、B 同號又一樣大，儀表卻歸零。扳到另一端，兩筆原讀數會變嗎？":
      (m&2)&&anti&&!eq(high.out,0)?"510 Hz 的 A、B 等大反號，表上反而加倍。檢查哪一路被反接了。":
      (m&2)&&!high.b?"510 Hz 的 B 本來就為零。沿著金線找正負翻轉的位置，改接另一側的孔。":
      !ok?"失諧時沒有新讀數。換管蓋試試，別把失諧當作兩路相消。":
      (m&1)&&!equal?"看 340 Hz 的聲壓曲線，找出另一個和 A 一樣高的取壓孔。":
      m!==3?"位置先別動。換音叉和管蓋，看看另一個頻率的兩路讀數。":
      "上排與下排各有一個固定的 A。把插頭換到另一排，怎麼接才能讓兩路交換位置？";
    return [win,pitch+" · A "+cm(j)+" / B "+cm(j2)+" cm"+
      (polarity>0?" · A+B":polarity<0?" · A−B":"")+(m?" · 記錄":"")+low.text+high.text,clue];
  }
  if(mode===1)u.archiveRecent?.(null,null,null);
  const live=u.final&&mode>=0;
  if(u.final&&!live)u.archive?.("輪流換上 340 和 510 Hz 音源，自選右端開閉。把壓力探針放在各自最靠左的位移節試音，留下兩筆最大壓力讀數。","左端開口是位移腹。右端若加蓋，就由位移腹變為節，管內能容納的四分之一波長數也由偶數變奇數。");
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
      u.legacy("sensor","管內壓力探針",probe);
      u.legacy("pitch","換一支音源",pitch,"btn");
      u.legacy("cap","右端管蓋",cap,"tap");
      u.legacy("strike","敲擊試音",strike,"btn");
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
      u.drag("pick"+i,i?"壓力探頭 B":"壓力探頭 A",h,y,d=>{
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
    u.tap("fork","換試音叉",19,93,()=>set(c,5-k,j,j2));
    u.tap("mouth","開閉右端",436,94,()=>set(1-c,k,j,j2));
    // In twelfths of the tube, equal positive pressures in the open
    // mode imply symmetry. The next closed mode must have opposite signs.
    const balanced=j+j2===12&&Math.min(j,j2)>=2;
    const cancel=value(3,j)*value(3,j2)<0&&Math.abs(value(3,j)+value(3,j2))<1e-8;
    return [m===3&&balanced&&cancel,
      k*170+" Hz · "+(ok?"共鳴":"失諧")+" · A "+n(50*j/12,1)+" / B "+n(50*j2/12,1)+" cm",
      !ok?"點右端切換開閉，讓該頻率共鳴。灰色橫線表示失諧，不能當作兩路相消。":
      !balanced?"先比較 340 Hz 的 A、B 讀數。把兩支探頭放在中點兩側，離各自管口一樣遠。":
      m!==3?"兩支探頭先別移動。換音叉，再調管蓋試另一個頻率。":
      "兩路壓力要一正一負才能相消。比較 510 Hz 哪兩段空氣同時被壓縮和拉開。"];
  }
  [2,3].forEach((v,i)=>W(155+i*170,19,v*170+" Hz",m&(1<<i)?mint:dim));
  R(x-12,163,24,24,steel,blue);rail(40,184,360,j/12,12);L(x,94,x,184,blue,3);C(x,94,6,gold);W(x,215,n(50*j/12,1)+" cm",ink,14);
  u.drag("sensor","管內壓力探針",x,184,probe,n(50*j/12,1)+" cm");
  if(u.final)u.btn("pitch","換一支音源",pitch);
  u.tap("cap","右端管蓋",436,94,cap);
  u.btn("strike","敲擊試音",strike);
  return [m===3,k*170+" Hz · "+(ok?"共鳴":"失諧")+" · P/Pₘ = "+(f?n(amp):"—"),
    !ok?"波形的位移節要落在封閉端。":"壓力最大的位置是位移節。沿管子由左往右找兩條包絡線第一次交會的位置。"];
});

lab("reflection-boundary","送回一個波谷",
 "兩端相距 360 cm。調夾具，先讓右端送回波峰，再讓左端送回波谷。每次拖相框，預測 1.25 秒後的峰或谷在哪。",
 "自由端不限制位移，反射同向。固定端位移必須為零，入射與反射脈衝在端點剛好抵消。",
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
    u.tap(i?"right":"left","夾具"+(i?" R":" L"),x,201,()=>{
      const state=[i?l:1-l,i?1-r:r,h,j,m,incident];
      return from==null?state:[...state,from];
    });
  });
  const edge=incident+h,peak=edge===0?"0":edge>0?"+2A":"−2A";
  if(j)W(240,24,(j%2?"R":"L")+"   "+(incident>0?"+A":"−A")+" → "+(h>0?"+A":"−A")+"   ·   "+(edge===0?"端點 0":edge>0?"端點 +2A":"端點 −2A"),ink,16);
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
  if(!u.final)u.btn("go","送到另一端",send);
  else{
    u.legacy("go","送到另一端",send,"btn");
    if(px!=null){
      line(100,t=>[60+360*t,114-sign*49*Math.exp(-(((60+360*t-next)/29)**2))],gold,2);
      C(next,peakY,4,gold);
    }
    if(j<2){
      const p=px??x,q=py??114;
      R(p-18,q-16,36,32,"none",px==null?blue:red,4);
      u.drag("photo","移動相框拍下反射波",p,q,(a,b)=>{
        const ix=tick(a,83,397),iy=tick(b,56,166);
        if(Math.abs(ix-next)<=18&&Math.abs(iy-peakY)<=16&&sign===target)return [...send(),next];
        return [l,r,h,j,m,incident,x,ix,iy];
      });
    }
  }
  u.btn("new","重發波峰",()=>[l,r,1,0,0,0]);
  const result="N = "+j+" · y = "+(h>0?"+A":"−A")+(j?" · 上次反射時的端點位移 "+peak:"");
  if(!u.final)return [false,result+" · 1 s 走 360 cm","每秒走過一段繩長，記住反射後的波形。"];
  return [done,(j&&from==null?"舊版紀錄 · ":"")+result+" · x = "+(x-60)+" cm · 1 s 走 360 cm"+
    (px==null?"":" · "+(sign===1?"反射成峰":"反射成谷")+" · x′ = "+(next-60)+" cm"),
    j>=2?"可重發波峰，比較另一種夾具。":
    px==null?"每小格 15 cm。先扣掉到達端點的路程，剩餘的路程往回數。":
    sign!==target?"金色虛影顯示端點把波送回來的方向。若峰谷不符，先換那一端的夾具。":
    "青色是出發的脈衝，金色是 1.25 s 後的實際波形。把相框移到金色峰頂或谷底。"];
});

lab("sound-intensity","廣場雙擴音機",
 "兩台不相干音源各在 1 m 處為 80 dB。拖廣場麥克風，讓左右單測相等，合測 71 ± 0.2 dB。側表以各自 1 m 處的聲強為 100%，白線是原位讀數。",
 "距離加倍時強度減為四分之一。相等的兩份強度相加，總音量比其中一台高約 3 dB。",
 [1,6,0,0],[["survey",269,41]],(s,u)=>{
  const [a,b,k,m,mode=0,xm=0,ym=0]=s;
  if(u.final&&mode<0)u.archive?.("兩個不相干點音源在 1 m 都是 80 dB。調距離，靜音輪測兩台，最後一起開啟。單獨讀數要相等，合計 71 ± 0.2 dB。",null,null);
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
        u.legacy("mute"+i,i?"單獨靜音 R／復原":"單獨靜音 L／復原",()=>silence(i),"tap");
        u.legacy(i?"right":"left","音箱"+(i?" R":" L"),x=>place(i,x));
      }
    }
    W(240,12,"1 m / □",ink,15);
    W(240,226,mode?"Σ "+n(sum,2)+" dB":initial.map(v=>n(v/Math.min(...initial))).join(" ∶ "),mode?ink:gold,16);
    C(px,py,14,bg,ink,2);C(px,py,9,dim,ink);
    for(let j=-1;j<=1;j++)L(px-6,py+4*j,px+6,py+4*j,bg,1.4);
    u.drag("survey","搬動廣場麥克風",px,py,(x,y)=>{
      const u=tick((x-240)/14.5,-13,13)/2,v=tick((121-y)/7.25,-12,12)/4;
      // The microphone cannot enter either cabinet's 1 m exclusion circle.
      if((u+a)**2+v*v<1||(u-b)**2+v*v<1)return s;
      return [a,b,0,3,1,u,v];
    },mode?"("+xm+", "+ym+") m":null);
    return [mode&&rr[0]===rr[1]&&Math.abs(sum-71)<=.2,
      "L / R · "+n(Math.sqrt(rr[0]))+" / "+n(Math.sqrt(rr[1]))+" m · "+level.map(v=>n(v*100,2)+"%").join(" / ")+
      (mode?" · "+n(db[0],1)+" / "+n(db[1],1)+" dB · Σ "+n(sum,2)+" dB":
      " · ΔL "+(a<b?"+":"")+n(10*Math.log10(initial[0]/initial[1]))+" dB"),
      rr[0]!==rr[1]?"白線記下原位的聲強。移動麥克風，哪一側的色柱縮短？試著讓兩柱同高。":
      sum>71.2?"左右一樣響，合測卻太響。讓兩份聲強一起變小，兩柱還能同高嗎？":
      "左右一樣響時，先把兩個百分比相加，再換算聲級。合測值和單測值差多少？"];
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
    u.tap("mute"+i,i?"單獨靜音 R／復原":"單獨靜音 L／復原",x,111,()=>silence(i));
    W(i?331:126,208,v+" m");
    u.drag(i?"right":"left","音箱"+(i?" R":" L"),x,162,r=>place(i,r),v+" m");
  });
  return [!k&&m===3&&I[0]===I[1]&&Math.abs(d-71)<.2,(k?k===1?"R":"L":"L + R")+" · "+n(d,1)+" dB · I₁/I₂ = "+n(I[0]/I[1]),"點音箱的方點讓該台靜音，再點一次復原。移動音箱後需重測它的單獨讀數。"];
});

lab("air-column-resonance","量筒裡的兩次轟鳴",
 "換成 500 Hz 音叉。上下掃水位，看見兩個峰的兩側都下降，再把水面停在任一峰。拉下方折尺，讓一格和三格的刻線都落在峰頂。",
 "水面是位移節，開口是位移腹，第一、第二個共鳴長度分別是四分之一與四分之三波長。聲速相同，換高頻音叉後峰距會縮短。",
 [4,4,0],[["sweep",154,63,154,185,154,152],["spacing",343,201]],([l,h,a,mode=0,lo=40,hi=40,unit=20],u)=>{
  const live=u.final&&mode>=0,half=live?34:40;
  if(u.final&&!live)u.archive?.("保留第一次的掃描圖。繼續降水位，掃過第二個峰再把水位退回該峰，讀出兩次共鳴的長度差。","忽略管口修正，水面為位移節。兩標記相差半個波長，搭配音叉頻率可推得聲速。");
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
    if(!mode)u.legacyTrace("valve","掃描水位",154,y(l),prior);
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
    u.trace("sweep","掃描新音叉的水位",154,y(l),points=>{
      const valid=points.filter(([x])=>x>=94&&x<=198),lengths=valid.map(([,r])=>tick((r-40)/2.2,4,72));
      const low=Math.min(lo,...lengths),high=Math.max(hi,...lengths),end=lengths.at(-1);
      // A return catch is cut only after both neighbouring readings
      // have been sampled. Off the guide the water is free to move.
      if(nearRail(valid.at(-1)[0]))for(let v=end-2;v<=end+2;v++){
        if(peak(v,low,high))return [v,h,a,1,low,high,unit];
      }
      return [end,h,a,1,low,high,unit];
    });
    u.drag("spacing","調整折尺每格長度",X(unit),201,(x,r)=>
      [l,h,a,1,lo,hi,r>=181&&x>=193&&x<=445?tick(6+(x-211)/12,6,24):unit],unit+" cm");
    const observed=lo<17&&hi>51;
    return [observed&&unit===17&&(l===17||l===51),
      "L "+l+" cm · "+n(q(l)*100,1)+"% · "+lo+" – "+hi+" cm · λ/4 "+unit+" cm",
      !observed?"灰線是原音叉的紀錄，新音叉只畫出水面掃過的青線。試著從現在的水位往上下兩邊找峰。":
      unit!==17?"一格是四分之一波長。用新曲線兩峰的距離回推，兩支金色虛線能同時對上嗎？":
      "沿右軌回到任一個青圈試音，移到水面上可微調。比較兩個峰，管內多出幾個位移節？"];
  }
  if(h>4)line(2*(h-4),r=>{const v=4+r*(h-4);return [x(v),z(v)]},mint,3);
  // A peak is bracketed only after the trace has crossed its right slope.
  if(u.final&&h>60){
    L(x(60),39,x(60),146,mint,2,true);
    C(x(60),46,8,"none",mint);
  }
  L(x(l),35,x(l),149,dim,1,true);C(x(l),z(l),5,gold);
  if(a){L(33,y(a),134,y(a),gold,3);L(x(a),39,x(a),146,gold,2,true)}
  if(u.final)u.trace("valve","掃描水位",154,y(l),prior);
  else{
    u.legacyTrace("valve","掃描水位",154,y(l),prior);
    u.trace("level","沿軌升降水位",154,y(l),points=>{
      const [x,b]=points.at(-1),[end,high]=prior(points);
      const stop=nearRail(x)&&end>=5&&end<=70?5*Math.round((b-40)/11):end;
      return [stop,Math.max(high,stop),a];
    });
  }
  if(!u.final)u.btn("mark","刻下峰值",()=>[l,h,l]);
  const edge=u.final&&h===60&&l===60,confirmed=u.final&&h>60;
  const note=edge?"再降水位看峰後":confirmed?l===60?"已確認兩側下降":"回到第二峰":"";
  groove(211,182,233,49);
  W(327,note?195:206,"ΔL = "+(a?n(l-a):"—")+" cm");
  if(note)W(327,216,note,confirmed?mint:gold,15);
  return [a===20&&h>60&&l===60,"L = "+l+" cm · "+n(q(l)*100,1)+"% · ΔL = "+(a?l-a:"—")+" cm"+(note?" · "+note:""),
    h<=60?"曲線會記錄掃過的區間。先越過下一峰的頂端，看看讀數有沒有下降。":"沿水位尺回到第二個滿格峰。"];
});

lab("string-wave-speed","雙弦脈衝計時台",
 "交換兩閘距離，A 再延長 0.4 m，B 再延長 0.6 m。沿輕梁移動 13 N 掛碼，兩端各拉一條弦。轉動計時盤預報共同到達時刻，按撥片驗證。",
 "弦波速率是張力除以線密度後開平方根。線密度相同時，若要在同一時間跨越 1.5 倍距離，所需張力就要提高到 1.5² 倍。",
 [9,0,12,25],[["load",397,197],["delay",361,41],["pluck"]],([t,k,d,g,a=9],u)=>{
  const lengths=u.final?[(d+4)/10,(a+6)/10]:[a/10,d/10],times=lengths.map((L,j)=>100*L/Math.sqrt(j?13-t:t));
  const elapsed=u.final?g:times[0],X=L=>35+204*L;
  L(35,45,35,135,dim,4);R(23,75,24,30,steel,mint);u.tap("pluck","同步撥片",35,90,()=>[t,1,d,g,a]);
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
    u.legacy("split","移動掛碼分配桿",(x,y)=>[tick((y-22)/11,1,12),0,d,g,a]);
    u.legacy("gate","共用光閘時刻",x=>[t,0,d,25+5*tick((x-75)/26,0,10),a]);
    u.drag("load","沿輕梁移動掛碼",x,202,x=>[tick((455-x)*13/188,1,12),0,d,g,a],t+" / "+(13-t)+" N");
    u.drag("delay","預報兩閘共同到時",...dial(g),(x,y)=>
      [t,0,d,25+5*tick(10*Math.atan2(Math.max(0,96-y),361-x)/Math.PI,0,10),a],"τ? "+g+" ms");
  }else{
    const x=X(d/10);
    L(x,115,x,124,gold,4);
    u.drag("finder","沿 B 弦移動光閘",x,120,p=>[t,0,tick((p-35)/20.4,3,15),g,a],"B "+d/10+" m");
    u.drag("finderA","沿 A 弦移動光閘",X(a/10),31,p=>[t,0,d,g,tick((p-35)/20.4,5,10)],"A "+a/10+" m");
    W(373,49,"μ = 10 g/m",ink);
    W(339,217,"Δt = "+(k?n(times[0]-times[1],1):"—")+" ms",gold);
  }
  const text=k?n(times[0],1)+" / "+n(times[1],1)+" ms":"—";
  return [k&&times.every(v=>Math.abs(v-g)<.01),t+" / "+(13-t)+" N · "+(u.final?"τ = "+g+" ms":"A / B = "+a/10+" / "+d/10+" m")+" · t = "+text,
    k&&Math.abs(times[0]-times[1])<.01?"脈衝已同時到達。光閘的開啟時刻也要與抵達時刻吻合。":
    "掛碼靠近哪個支點，哪條弦的張力就較大。用剛才的距離比和張力比，反推波速和到達時刻。黃燈尚未到達，紅燈已通過。"];
});

lab("sound-properties","重建音色指紋",
 "目標波已用剛才的 3f 振幅校準。把下方探針接到藍色差波的圓點，儀器只調這一路。找出能分離各路的取樣點，讓整條差波歸零。",
 "弦拉成三角形，近似取前四個模態。各模態的衰減率與觸點的相對振幅平方成正比。3f 的節點也能保留原有的 6f、9f，但在 L/6 撥不出 6f。合成器把 3f 的毫米讀值取到小數一位。基頻相同，改變各項振幅或相位也會改變音色。",
 [0,0,0,15,2],[["probe1",132,154],["probe0",294,152]],(state,u)=>{
  const trial=!u.final&&state.length===5,ref=u.final&&u.prior[0]?.length===5;
  if(trial){
    const [, , ,j,lift]=state,hit=stringResponse(j,lift),{shape,keep,gain,amount,other}=hit;
    const X=a=>42+13*a,F=X(j),a=X(5),y=58+8*lift;
    const fmt=t=>t>0&&t<.001?"<0.001":n(t,Math.abs(t-.01)<.0005?4:3);
    const pct=t=>t===1?"100%":t<.01?"<1%":t>.999?">99.9%":n(100*t,1)+"%";
    const frac=j===10?"1/3":j===20?"2/3":j%3===0?n(j/30,1):j+"/30";
    const move=(x,h)=>[0,0,0,x,h];
    u.drag("felt","移動指腹觸點",F,22,(p,q)=>
      p<X(1)-11||p>X(29)+11||q>53?state:move(tick((p-42)/13,1,29),lift),frac+" L");
    u.drag("pluck","拉開固定撥片",a,y,(p,q)=>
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
    W(240,221,"0",dim,15);W(456,221,"T",dim,15);W(348,221,"餘振",mint,16);
    const reading=frac+" L · "+lift/2+" mm · 3f "+fmt(amount)+" mm · 其餘 "+fmt(other)+" mm";
    return [false,reading+(lift?" · 3f 保留 "+pct(keep[2]):"")+" · 縱軸 ±"+full+" mm",""];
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
  const probeNames=["接入二倍頻探針","接入三倍頻探針","接入四倍頻探針"];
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
      node?"探針的正弦波在這裡恰好是零，調增益也改不了這一點。換一個相位。":
      s.some(g=>Math.abs(g)===6)?"這一路已經到達量程端點。若別路在這裡也有振幅，這一針就可能補過頭。":
      "每個圓點相隔週期的十六分之一。先找某一路不為零、另外兩路剛好為零的位置。看整條藍線是否一起縮小。"];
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
    "先讓三個推桿都歸零。看藍色誤差的週期與方向，調整其中一路，留下能使 RMS 減小的變化。"];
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

lab("echo-ultrasound","只接收兩層回聲",
 "校正後改用 40 μs 接收窗。從最左列深度 6、7.5 cm 的兩層開始，拖窗沿著它們掃過九列。每列只收這兩道回波，紅列可以重掃。",
 "橫向移動探頭，縱向改變接收延遲。聲波要往返，深度等於聲速乘回波時間再除以二。窗緣也會接收，平移固定時間窗容易混入鄰層。",
 [10,170,1600],[["track",68,115,158,95,338,155,428,125]],([a,b,c,mode=0,j=0,...log],u)=>{
  const live=u.final&&mode>=0,old=(x,y,z)=>u.final?[x,y,z,-1]:[x,y,z];
  const left=p=>old(10*tick((p-50)/22,0,b/10-1),b,c);
  const right=p=>old(a,10*tick((p-50)/22,a/10+1,18),c);
  const speed=()=>old(a,b,c===1600?1400:c+100);
  if(live){
    if(!mode){
      u.legacy("start","接收起點",left);u.legacy("end","接收終點",right);
      u.legacy("speed","切換儀器換算聲速",speed,"btn");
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
    u.trace("track","沿界面掃描接收窗",X,Y,points=>{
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
      sample[j]&&!ok(j)?"看紅列收進的是哪兩層。若窗緣剛好碰上鄰層，也會多收到一個峰。":
      "短橫線是回波。先用校正聲速把兩個深度換算成往返時間，找出左端那一對，再沿著同一對回波移動金窗。"];
  }
  if(u.final)u.archive?.("沿用校正後的聲速。把接收窗移到深度 6 和 7.5 cm 的兩個波峰，窗寬至多 40 μs，排除兩旁雜訊。","脈衝經過往返，距離等於聲速乘時間再除以二。在時間軸挑選一小段，即可分離特定深度的回聲。");
  const t=[20,60,80,100,120,160],x=v=>50+2.2*v,inside=t.filter(v=>v>=a&&v<=b);
  groove(18,34,453,172);
  R(x(a),53,x(b)-x(a),116,steel);L(50,145,446,145,dim);
  t.forEach((v,j)=>line(30,r=>[x(v-8+16*r),145-(j%2?57:70)*Math.exp(-(((r-.5)*5)**2))],inside.includes(v)?mint:gold,3));
  ticks(50,154,446,154,36,10,4);L(50,188,446,188,dim,2);L(50,47,446,47,dim,2);
  for(let j=0;j<=9;j++)W(x(j*20),221,String(20*j),dim,14);
  L(x(a),47,x(a),168,blue);L(x(b),55,x(b),191,violet);
  u.drag("start","接收起點",x(a),47,left,a+" μs");
  u.drag("end","接收終點",x(b),191,right,b+" μs");
  u.btn("speed","切換儀器換算聲速",speed);
  R(65,12,23,19,steel,dim);R(60,25,33,7,blue);
  P([[75,13],[75,6],[134,6],[134,34]],dim,2);W(246,18,"c = "+c+" m/s",mint,15);
  return [c===1500&&inside.length===2&&inside[0]===80&&inside[1]===100&&b-a<=40,a+" – "+b+" μs · "+n(a*c/20000)+" – "+n(b*c/20000)+" cm","先校正儀器的換算聲速。時間是往返時間，窗緣的波峰也會被接收。"];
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

lab("seismic-waves","屋頂上的第二個振子",
 "保留斜撐。上移柱腳套可加硬支柱，右移屋頂彈簧扣可提高調諧頻率。對照原峰 △，使五點的樓板相對振幅 ○ 都小於輸入的 1.2 倍，滑塊相對樓板的振幅 □ 都不超過輸入的 4.5 倍。用準星圈出最高的方點。",
 "加硬支柱會移動共振峰。滑塊來回運動，透過彈簧和阻尼器對樓板施力。樓板動得少，不代表滑塊也動得少。這五次定頻試驗只驗證了這五個頻率。",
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
    u.drag("snub","移動調諧彈簧扣",axis,19,(p,q)=>{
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
  if(tuned)u.drag("braceHeight","移動柱腳固定套",51,y,clampAt,f+" Hz");
  else if(compare)u.drag("brace","裝卸斜撐阻尼器",d?51:a,b,join);
  else if(tag==null){
    u.legacy("floor","調樓板剛度",()=>[f===1?2:f===2?3:1,d,0],"tap");
    u.legacy("damper","拆裝阻尼器",()=>[f,1-d,0],"tap");
    if(scan&&f===1&&!d){
      u.legacy("clamp","移動柱腳固定套",clampAt);
      u.legacy("diagonal","將阻尼器接到樓板或退回右柱",join);
    }else{
      u.drag("clamp","移動柱腳固定套",51,y,clampAt);
      u.drag("diagonal","將阻尼器接到樓板或退回右柱",d?51:a,b,join);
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
    if(tag==null)u.legacy("shaker","改變振動台驅動頻率",shaker);
    const oldSweep=points=>{
      let hits=mask,last=station;
      for(let i=1;i<points.length;i++){
        const next=tick((points[i][0]-205)/17,2,14);
        for(let j=Math.min(last,next);j<=Math.max(last,next);j++)hits|=1<<(j-2);
        last=next;
      }
      return [1,0,(hits&4?1:0)+(hits&64?2:0),last,hits,0];
    };
    if(pen)u.legacyTrace("sweep","錄下掃頻帶",205+17*station,153,oldSweep);
    else u.trace("sweep","錄下掃頻帶",X(r/4),153,oldSweep);
  }else if(!live)u.drag("shaker","改變振動台驅動頻率",X(r/4),153,shaker);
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
    u.trace("seismograph","掃頻筆",p,q,points=>{
      let hits=mask,last=r;
      for(const [x] of points){
        const next=tick(4+(x-243)/50,4,8);
        for(let j=Math.min(last,next);j<=Math.max(last,next);j++)hits|=1<<(j-2);
        last=next;
      }
      const [x,y]=points.at(-1);
      return [1,0,(hits&4?1:0)+(hits&64?2:0),last,hits,0,clip(y,4,159),clip(x,213,470)];
    });
    const status=done<5?"空心刻度尚未測量":pinned?"△ 已標出樓板峰值":
      Math.abs(p-shakeX(r))>23||Math.abs(q-Y(g))>15?"把筆尖移到實測圓點上":"還有更高的圓點";
    return [false,value+" · "+status,status];
  }
  if(live){
    L(X(r/4),20,X(r/4),150,dim,1.1,true);
    W(345,207,n(r/4)+" Hz · "+n(gain(r/4))+"×"+(tuned?" / "+n(measured(r/4).travel)+"×":""),ink,15);
    if(tuned){
      L(232,aim,456,aim,dim,1.2,true);
      C(X(r/4),aim,12,"none",gold,2);
      u.drag("inspect","圈出滑塊行程峰值",X(r/4),aim,(p,q)=>
        [f,d,m,tick(4+(p-243)/50,4,8),mask,tag,tick(q,39,153)],r/4+" Hz");
    }else if(d)u.drag("loss","指出降幅最大處",X(r/4),153,p=>{
      const j=tick(4+(p-243)/50,4,8);
      return [f,d,m,j,mask,j];
    },r/4+" Hz");
    if(compare){
      const before=ratio(f,0,r/4);
      return [false,n(r/4)+" Hz · "+n(before)+"× → "+n(gain(r/4))+"×","灰色空心圈是未加裝時的測量值。比較共振點，再看高頻端是否也改變。"];
    }
    const points=shakeTones.map(j=>measured(j/4));
    const peak=Math.max(...points.map(p=>p.roof)),exc=Math.max(...points.map(p=>p.travel));
    const hint=peak>=1.2?"圓點量樓板相對底座的位移。試著縮短柱子自由段，再讓屋頂滑塊分擔共振。":
      exc>4.5?"方點量滑塊相對樓板的振幅。若超過紫線，稍微移動屋頂彈簧扣，看看哪個頻率讓滑塊移得最遠。":
      "樓板和滑塊都在限制內。把監測幕的準星移到最高的方點。水平線可以比較相鄰兩點，讀值中的 ○ 和 □ 分別是樓板和滑塊。";
    const current=points[r-4],marked=current.travel===exc&&Math.abs(aim-Y(exc))<=13;
    const reference=ref?" · △ "+ref[3]/4+" Hz ○ "+n(ratio(ref[0],ref[1],ref[3]/4),3)+"× → "+n(gain(ref[3]/4),3)+"×":"";
    return [peak<1.2&&exc<=4.5&&marked,"f₀ = "+f+" Hz · fₐ = "+tag/20+" Hz · max ○ "+n(peak,3)+"× · □ "+n(exc,3)+"× · "+r/4+" Hz (○ "+n(current.roof,3)+", □ "+n(current.travel,3)+")"+reference,hint];
  }
  W(345,206,(r/4)+" Hz  ·  "+(mask?n(gain(r/4),3)+"×":"—"),ink,17);
  if(scan&&f===1&&!d)return [false,r/4+" Hz · "+(mask?n(gain(r/4),3)+"×":"—")+" · "+shakeTones.filter(j=>mask&(1<<(j-2))).length+"/5",
    "拖過金線標出的五個頻率。"];
  return [m===3&&!!d&&Math.max(gain(1),gain(2))<1.2,
    "f₀ = "+f+" Hz · ζ = "+n(z)+" · 1, 2 Hz: "+(m&1?n(gain(1)):"—")+", "+(m&2?n(gain(2)):"—"),
    !d?"把金色阻尼器的上端拉到左上角的圓孔，先觀察阻尼比 ζ。":
    m!==3?"改結構後要重測兩個頻率。空心圈顯示前一組的讀數。":
    "紅點表示相對位移超過限值。縮短柱子自由段會把共振區移向高頻還是低頻？"];
});

lab("seismic-triangulation","從初至波找震央",
 "地圖每格 6 km。依三個測距圈插旗。把右圖的金點拖到 D 站預測的 S 波到時與距離，讓兩條行時線對上前三站。已知 D 站 P 波在 7 s 抵達，再比對獨立紀錄。",
 "橫軸是到時，縱軸是到震央的距離。速度 6、3 km/s 對應兩條斜率。從同一時刻出發的 P、S 波雖然到時不同，兩條線往回延長會交於同一發震時刻。",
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
    u.drag("P","P 波初至",X(p),31,x=>put(s,1+2*j,tick((x-30)/28,0,q-1)),p+" s");
    u.drag("S","S 波初至",X(q),161,x=>put(s,2+2*j,tick((x-30)/28,p+1,15)),q+" s");
    u.drag("drum","切換測站",43+150*j,211,x=>put(s,0,tick((x-43)/150,0,2)),"ABC"[j]);
    return [false,"ABC"[j]+" · P "+p+" s · S "+q+" s · Δt "+d(j)+" s → "+6*d(j)+" km",""];
  }
  const mode=s[11]||0,distance=s[12]||2,live=mode>=0;
  if(!live)u.archive?.("淺源地震，地圖每格 6 km。依 A、B、C 的測距圈插旗。D 站的 P 波在第 7 秒抵達，依旗位預測 S 波到時，再調閱獨立紀錄。","同一地震的發震時刻未知，但兩波的到時差消去了共同的起點。測距圈交點還必須能解釋另一站的記錄。");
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
  u.drag("epicentre","震央定位旗",xx,yy,place,px?"D "+n(6*r,1)+" km":"—");
  u.btn("reveal","比對 D 站波形",px&&t?()=>put(s,10,1):null);
  if(live){
    if(!mode)u.legacy("forecast","D 站的 S 波到時",forecast);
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
    u.drag("travel","D 站距離和 S 波到時",at(time),Y(distance),(x,y)=>{
      if(x<302||x>475||y<45||y>176)return s;
      return [...s.slice(0,9),tick((x-317)/8,1,18),0,1,tick((163-y)/12,1,9)];
    },time+" s · "+6*distance+" km");
    return [!!open&&gap<.1&&t===13&&distance===6,
      "D "+(px?n(6*r,1):"—")+" km · S "+(t||"—")+" s · "+6*distance+" km · t₀ "+(t?start:"—")+" s",
      open&&gap>=.1?"到時預測和旗位是兩件事。旗桿底部要同時落在 A、B、C 三站測距圈上。":
      px&&Math.abs(r-distance)>.1?"比較地圖上旗位到 D 站的距離。金點的高度也要表示同一段距離。":
      "右圖每橫格 1 s，每直格 6 km。三組空心點是實測的 P 到時，實心點是 S 到時。把金點放在同一條 S 線上。"];
  }
  W(387,125,"P 7 s · S "+(t||"?")+" s",gold,16);
  rail(316,156,144,(time-8)/12,12);collar(316+12*(time-8),156);
  R(304,179,164,47,bg,dim);
  if(open){
    line(220,z=>[316+144*z,202-.56*signal(8+12*z,7,13)],blue,1.6);
    L(316+12*(t-8),183,316+12*(t-8),222,gold,2,true);
  }else W(386,202,"D · S ?",dim);
  u.drag("forecast","D 站的 S 波到時",316+12*(time-8),156,forecast,time+" s");
  return [!!open&&gap<.1&&t===13,"1 □ = 6 km · D "+(px?n(6*r,1):"—")+" km · Δt "+(t?t-7:"—")+" s"+(open?" · S 偏差 "+(t-13)+" s":""),
    open&&gap>=.1?"即使到 D 站的距離正確，還要讓旗桿底部落在前三站的測距圈上。":"D 欄是旗位到 D 站的距離。每 6 km 兩波抵達時間就差 1 s，別把時間差當作到時。"];
});

lab("string-harmonic-spectrum","用拾音器刪掉泛音",
 "撥片留在剛才的位置，正下方固定拾音器 A。把右邊的 B 放到同相（＋）或反相（−）軌上。讓兩路合起來消除第二、三諧波，又能保留基音和第五諧波。",
 "在節點撥弦，該模態就激發不起來。兩個拾音器在同一模態的訊號也能互相抵銷。柱高只比較位置耦合，已扣除撥弦形狀和頻率的影響。",
 [1,5,0],[["coil",180,89]],([p,q,k,mode=0,polarity=1],u)=>{
  if(u.final&&mode<0)u.archive?.("合看撥弦與拾音。撥弦點在中點左側，拾音器在它右方 1/6 弦長。保留基音與第五諧波，消除第二、三諧波。","在某模態的節點撥弦就激發不了它，在節點拾音也測不到它。柱高只比較各模態的位置耦合係數，已扣除撥弦形狀和頻率的影響。",null);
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
    u.drag("coil","選 B 的位置與接線方向",b,h,(x,y)=>{
      if(x<61||x>426||y<69||y>146)return [p,q,k,mode,polarity];
      return [pick,tick((x-60)/15,1,23)/4,0,1,y<108?1:-1];
    },mode?"B "+(polarity===1?"+":"−")+q*4+"/24":null);
    if(!mode){
      const at=a=>tick((a-60)/15,1,23)/4;
      u.legacy("pick","撥弦位置",a=>[tick((a-60)/60,1,5),q,k,-1]);
      u.legacy("mic","拾音位置",a=>[p,tick((a-60)/60,1,5),k,-1]);
      u.legacy("plectrum","撥弦位置",(a,b)=>[a>=65&&a<=415&&Math.abs(b-40)<=32?at(a):p,q,k,-1]);
      u.legacy("pickup","拾音位置",(a,b)=>[p,a>=65&&a<=415&&Math.abs(b-124)<=32?at(a):q,k,-1]);
      u.legacy("spectrum","切換頻譜來源",()=>[p,q,(k+1)%3,-1],"tap");
      u.legacy("lead","改接撥弦、合併或拾音端",(a,b)=>[p,q,a>409&&b>=20&&b<146?(b<61?1:b<103?0:2):k,-1]);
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
      !mode?"每格由左到右是兩個拾音器的係數 A、B 和合成輸出 H。往下的柱子代表反號。":
      !kept?"基音或第五諧波也被抵銷了。看最左和最右兩組，改變 B 的位置或接法。":
      "看 2 f 的左右兩路。要讓它們等大反向，可以換位置，也可以調換線圈接法。"];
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
  u.legacy("pick","撥弦位置",a=>legacy(tick((a-60)/60,1,5),q,k));
  u.legacy("mic","拾音位置",a=>legacy(p,tick((a-60)/60,1,5),k));
  const at=a=>tick((a-60)/15,1,23)/4;
  u.drag("plectrum","撥弦位置",x(p),40,(a,b)=>a>=65&&a<=415&&Math.abs(b-40)<=32?legacy(at(a),q,k):legacy(p,q,k),"x/L "+p*4+"/24");
  u.drag("pickup","拾音位置",x(q),124,(a,b)=>a>=65&&a<=415&&Math.abs(b-124)<=32?legacy(p,at(a),k):legacy(p,q,k),"x/L "+q*4+"/24");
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
  u.legacy("spectrum","切換頻譜來源",()=>legacy(p,q,(k+1)%3),"tap");
  u.drag("lead","改接撥弦、合併或拾音端",450,y,(a,b)=>
    a>409&&b>=20&&b<146?legacy(p,q,b<61?1:b<103?0:2):legacy(p,q,k),["P × M","P","M"][k]);
  const fraction=v=>v%1?v*4+"/24":v+"/6";
  const parts=["撥弦與拾音","只看撥弦","只看拾音"];
  return [k===0&&p<3&&q-p===1&&f(1)*f(5)>.01&&f(2)+f(3)<1e-6,parts[k]+" · x/L = "+fraction(p)+", "+fraction(q)+" · |H₂|+|H₃| = "+n(f(2)+f(3)),"拾音器已能消去偶數諧波時，試找能讓第三諧波起不來的撥弦位置。"];
});

lab("noise-barrier","兩個音高的隔音牆",
 "兩車分別發出 680、1200 Hz。可把低音音源卡拖到另一車交換音調。在 7–13 m 工區內分放或疊起兩塊 2 m 板，擋住兩車直達對窗的聲音。兩條繞路都要多出至少半個波長。",
 "聲音仍能繞過牆頂。這裡用理想薄牆比較最短繞路與直線的長度差 Δ，半波長是這次的設計條件，並不表示聲音完全消失。同樣的繞路距離，對低音只占較小的波長比例。",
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
    u.tap("tone","切換測試音",68,64,()=>[p,q,top,miss,f===680?1200:680,wire,...stroke]);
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
    u.trace("cord","從車邊拉測距線",40,195,points=>{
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
    const info=miss===1?"線穿過牆板":miss===2?"還沒接到窗戶":wire?"Δ = "+n(paths[0].extra,3)+" m · "+n(paths[0].ratio)+" λ":"Δ = ?";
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
  u.drag("horn","交換兩車音調",mount,170,(x,y)=>{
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
    u.drag(i?"b":"a",i?"移動藍牆板":"移動黃牆板",X(v),adjacent?i?201:165:y-20,(a,b)=>{
      const t=tick((a-40)/20,2,18);
      if(a<70||a>410)return boards(p,q,top,2,f,wire);
      if(top&&top!==i+1)return boards(t,t,top,0,f,wire);
      if(t===(i?p:q))return Math.abs(b-145)<=22?boards(t,t,i+1,0,f,wire):boards(p,q,top,1,f,wire);
      return Math.abs(b-185)<=33?boards(i?p:t,i?t:q,0,0,f,wire):boards(p,q,top,2,f,wire);
    },"x "+v+" · H "+(y===205?"2":"4")+" m");
  });
  const inside=pieces.every(v=>v>=7&&v<=13);
  const notice=miss===1?"底座已有牆板 · ":miss===2?"牆板未落在支承處 · ":!inside?"超出工區 · ":"";
  return [inside&&paths.every(a=>a.ok),
    notice+"x = "+(top?p:pieces.join("/"))+" m · H = "+h+" m · "+paths.map((a,i)=>(i?"B ":"A ")+(a.blocked?"Δ "+n(a.extra,3)+" m ≈ "+n(a.ratio,a.ratio<.1?3:2)+" λ":"直達")).join(" · "),
    miss===1?"底座已占用。要疊高，請把另一塊板提到虛框內。":miss===2?"板底要落在地面刻線或另一塊板的頂端。":!inside?"兩塊板都要在金色施工區內。":!top?"把一塊板提到另一塊上方的虛框，觀察牆頂繞程怎麼變。":"移動下層可搬整面牆。試著交換兩車的音調，牆沒有動，哪一側的繞路仍不夠長？"];
});

lab("resonance-tube-sound-speed","共鳴紀錄缺了一峰",
 "把分規拖到上排 340 Hz 或下排 425 Hz，量出一個峰距。由聲速和第一峰估計共同的管口修正 e，再用活塞找 340 Hz 漏記的管長，開啟音源驗證。",
 "分規量的是相鄰兩峰的距離，即半個波長。若使用首尾兩筆，要先數出跨幾個峰距。第一峰的管長加管口修正，才是四分之一波長。",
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
    const msg=order?"同列峰序顛倒":pitch?"同序的長短與頻率不符":
      uneven(0)||uneven(3)?"同頻峰距不一致":
      v1&&v2&&v1!==v2?"兩列推得的聲速不同":"L / cm";
    const row=i=>[0,1,2].map(q=>val(i+q)??"—").join("/");
    return [false,"340 Hz "+row(0)+" · 425 Hz "+row(3)+" · "+msg,""];
  }
  const live=mode>=0;
  if(!live)u.archive?.("由同頻峰距標定聲速 v，再用第一峰估計共同的管口修正 e。拖動閉端活塞，預測 340 Hz 漏記的管長，開啟音源驗證。","閉管各峰的有效長度 L＋e 依次是 ¼、¾、5/4 波長。同頻相鄰峰的間距不含管口修正。比較不同頻率的結果可以檢查配對。");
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
    if(!mode)u.legacy("velocity","聲速估計",velocity);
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
    u.drag("dividers","選音叉量一個峰距",x,y,(a,b)=>{
      if(a<40||a>264||b<85||b>143)return s;
      const i=b>=115?1:0,q=30+tick((a-52)/8,0,25);
      return [...slots,(i?425:340)*q/50,e,length,0,1,q,i];
    },mode?gap+" cm":"—");
  }else{
    W(149,83,"v = "+v+" m/s",blue,16);
    rail(56,110,189,(v-300)/90,18);collar(56+(v-300)*2.1,110,blue);
    u.drag("velocity","聲速估計",56+(v-300)*2.1,110,velocity,v+" m/s");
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
  u.drag("end","管口修正量",292+13.5*e,110,x=>input(tick((x-292)/13.5,0,12),length,0),n(e/2)+" cm");
  u.drag("piston","閉端活塞",X(length),171,x=>input(e,50+tick((x-28)/8,0,50),0),length+" cm");
  u.btn("tone","開啟 340 Hz 音源",()=>input(e,length,1));
  if(live){
    const half=mode?v/6.8:null;
    return [!!on&&v===340&&e===4&&length===73,
      "ΔL "+(mode?gap:"—")+" cm · v "+(mode?n(v,1):"—")+" m/s · e "+n(e/2)+" cm · L "+length+" cm · "+(on?n(power*100,1)+" %":"—"),
      !mode?"分規從 30 cm 起算，每格 1 cm。移到任一列，從同列管長算出一個相鄰峰距。":
      v!==340?"亮線是同一聲速推算的兩個峰距。兩排都能解釋實測資料嗎？別把首尾兩筆當成相鄰峰。":
      e!==4?"同頻峰距的一半才是第一峰的有效管長。用兩支音叉各算一次，它們比實測管長多多少？":
      "估計的 340 Hz 峰距為 "+n(half,1)+" cm。用活塞預測缺的一筆，再開音源量相對強度。"];
  }
  return [!!on&&v===340&&e===4&&length===73,v+" m/s · e "+n(e/2)+" cm · L "+length+" cm · "+(on?n(power*100,1)+" %":"—"),
    !on?"相鄰峰距是半波長。先從 425 Hz 的紀錄算出 v，再用 L₁＋e＝v／(4f) 求 e。長度單位要一致。":
    v!==340?"用這個聲速算出的 425 Hz 半波長，符合實測的峰距嗎？":
    e!==4?"用兩個頻率分別計算四分之一波長，找出它比第一峰管長多出的距離。":"比較漏記峰前後的峰序與間距。接收表顯示的是相對強度。"];
});

lab("ripple-tank","在淺水區畫出下一道波峰",
 "斜波峰從 A 掃到 B 正好一個週期。拖圓規活動腳，沿任一方向量出 A 在淺水中傳出的子波半徑。再從 B 向左下畫一條貼住圓弧的直線，延伸過 A 的垂線。",
 "同一波峰先到 A，後到 B。在這段時間裡，A 發出的子波已經在淺水前進一個波長。通過 B 的切線就是當下的折射波前，傳播方向則沿切點的半徑。",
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
    u.drag("floor","升降淺水槽底板",425,Y(speed),(x,y)=>
      [t,r,0,0,y<(Y(6)+Y(8))/2?6:y<(Y(8)+Y(10))/2?8:10],"h₂/h₁ "+speed**2/4+"/36");
    u.legacy("strobe","回放閃光照片",p=>[tick((p-48)/20,0,18),r,0,0]);
    for(const i of [0,1]){
      const step=i?1.5*speed:18,y=i?136:51;
      u.drag("crest"+i,i?"拖淺水波峰回放":"拖深水波峰回放",46+t*step,y,(p,q)=>
        p>=33&&p<=46+18*step+13&&Math.abs(q-y)<=34?
          [tick((p-46)*2/step,0,36)/2,r,0,0,speed]:[t,r,0,0,speed],"Δt "+dt.toFixed(3)+" s");
    }
    return [false,"Δt = "+dt.toFixed(3)+" s · 深水 "+n(12*dt,1)+" cm · 淺水 "+n(run,1)+" cm",""];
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
  u.legacy("radius","調子波半徑",p=>construct(tick((a-p)/13,2,7),stroke));
  u.drag("compass","張開子波圓規",...tip,(x,y)=>{
    const dy=Math.max(0,y-Y),dx=x-a;
    return construct(tick(Math.hypot(dx,dy)/13,2,7),stroke,Math.atan2(dy,dx));
  },"R = "+r+" cm");
  u.trace("front","從 B 畫折射波前",b,Y,points=>construct(r,points.slice(1).flat()));
  const result=kind===1?" · 尚未到 A 左下方":kind===2?" · 波前彎曲":
    kind===3||kind===4?(kind===3?" · 穿入圓弧":" · 未碰圓弧")+" · d = "+n(gap,1)+" cm":
    kind===5?" · θ₂ = "+n(deg(angle),1)+"°"+(r===run?"":" · 半徑與行程不同"):"";
  return [kind===5&&r===run,"Δt = "+dt.toFixed(2)+" s · h₂/h₁ = "+speed**2/4+"/36 · R = "+r+" cm"+result,
    kind===1?"從 B 往左下方畫，筆尖要越過 A 下方的虛線。":kind===2?"波前要成直線。沿一個方向畫，接近相切時直尺會自動貼齊。":kind===3?"畫線穿入子波。d 是 A 到畫線的垂直距離，和半徑相比如何？":kind===4?"畫線還在圓弧外。比較垂直距離 d 與圓規半徑。":kind===5?"切線接好了。核對圓規半徑與剛才量出的淺水行程。":"圓規每格 1 cm。先用回放的讀數設定半徑，直尺接近相切時會自動貼齊。"];
});

lab("sound-interference","在兩喇叭間排座位",
 "上軌拖 A，連桿會把 B 放到中點另一側的對稱位置。讓兩支相距上次的三倍。拉右喇叭的 U 形延遲管，使 A 最強、B 最弱。兩邊可對調。",
 "聲波波長 2 m。U 管伸長一段，進出兩段都變長。右路延遲改變干涉位置。收音器移動時，到兩喇叭的距離一增一減，路程差也改變兩倍。",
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
    for(const [i,key] of ["A","B"].entries())u.legacy(key,"收音器"+key,z=>[...receive(i,z).slice(0,3),0,-1]);
    u.legacy("phase","反轉右喇叭相位",()=>[...phase().slice(0,4),-1],"btn");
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
    u.drag("dock","定位收音器 A",x(a),61,z=>{
      const i=tick((z-60)/30,1,11);return [i,i,1,0,0,i];
    },n(a/2)+" m");
    u.trace("listen","掃描聲場 B",x(b),169,path=>{
      const at=z=>Math.max(a,tick((z-60)/6,5,55)/5);
      return [a,at(path.at(-1)[0]),1,0,0,Math.max(peak,...path.map(p=>at(p[0])))];
    });
    return [false,"A "+n(100*level(a),1)+"% · B "+n(100*level(b),1)+"% · Δx "+n((b-a)/2)+" m · → "+n(peak/2)+" m","兩支收音器對準後，沿下方的軌道掃描。"];
  }
  if(!u.final)u.archive?.();
  if(live){
    const [a,b,turn,,mode=0]=s,p=mode?turn:4;
    if(!mode){
      u.legacy("A","收音器A",x=>receive(0,x));u.legacy("B","收音器B",x=>receive(1,x));
      u.legacy("phase","反轉右喇叭相位",phase,"btn");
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
    u.drag("rack","推動對稱座椅連桿",x(a),61,(u,v)=>{
      if(u<71||u>409||Math.abs(v-61)>30)return s;
      const j=tick((u-60)/15,2,22)/2;
      return [j,12-j,p,0,1];
    },n(a/2)+" / "+n(b/2)+" m");
    u.drag("loop","伸縮右路 U 管",h,209,(u,v)=>u<201||u>448||v<176?s:[a,b,tick((424-u)/25,0,8),0,1],n(p/8,3)+" m");
    const initial=u.prior[0],target=3*Math.abs(initial[0]-initial[1]);
    const separated=Math.abs(a-b)===target&&a+b===12;
    return [separated&&Math.abs(factor(a))>.9999&&Math.abs(factor(b))<1e-8,
      "Δx "+n(Math.abs(a-b)/2)+" m · A "+n(100*Math.abs(factor(a)),1)+"% · B "+n(100*Math.abs(factor(b)),1)+"% · Δφ "+45*p+"°",
      separated?"U 管的讀數是額外路程。每拉長一格，兩段都加長。交換左右座位後，哪一側變得比較響？":
      "上輪 A、B 的距離由一個最弱點量到最近的最強點。先把連桿調到這個距離的三倍，再比較聲壓振幅。"];
  }
  if(u.final)u.archive?.("保持兩支收音器的位置，切換右喇叭相位。確認兩處強弱互換後，把 B 移到 A 右方第二個最弱點。","沿兩聲源的連線移動時，靠近一邊也同時遠離另一邊，所以走四分之一波長，路程差就改變半個波長。");
  const x=j=>60+30*j,H=j=>Math.abs(Math.cos(Math.PI*(j-6+s[2])/2));
  for(const y of [61,169]){R(59,y-4,362,8,steel,dim);ticks(90,y+4,390,y+4,10,8,2)}
  [60,420].forEach(v=>{R(v-20,78,40,74,steel,dim);C(v,117,16,bg,blue);C(v,117,8,steel,dim);C(v,91,5,v===420&&s[2]?gold:mint);});
  line(150,r=>[x(12*r),116+27*Math.cos((r*6-3+s[2]/2)*Math.PI)*Math.cos(tau*u.t)],mint,3);
  s.slice(0,2).forEach((j,i)=>{
    const y=i?169:61;
    const tip=i?133:99;
    L(x(j),tip,x(j),y,gold,2);R(x(j)-7,tip-10,14,20,steel,dim,7);
    C(x(j),tip,3,H(j)>.5?mint:dim);W(x(j),y+(i?36:-36),"AB"[i]+" · "+n(j/2)+" m");
    u.drag("AB"[i],"收音器"+"AB"[i],x(j),y,p=>receive(i,p),n(j/2)+" m");
  });
  const d=Math.abs(s[1]-s[0])/2;
  u.btn("phase","反轉右喇叭相位",()=>[...phase().slice(0,4),-1]);
  return [!s[2]&&s[0]===6&&s[1]===9&&s[3]===1,"Δφ = "+s[2]*180+"° · A "+n(H(s[0])*100,0)+"% · B "+n(H(s[1])*100,0)+"% · "+d+" m","先在原位反相，然後從中央開始往右數。每跨過一個波腹，又會遇到下一個節點。"];
});

lab("sound-vacuum","找出漏進鐘罩的聲音",
 "下方滑標估計無墊底座佔初始聲強幾 %，用兩筆同壓紀錄核對。在無墊、氣壓不超過初壓 1% 時記錄底噪，再把總聲強降到初值 1% 以下。",
 "抽氣只減少氣體傳聲。把底座視為八條獨立傳聲路徑，隔振條覆蓋的每一路強度都降到原來的 1/100。兩次同壓讀數相差原底座貢獻的 99%。",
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
  if(refs.length)W(81,183,"有墊 "+n(refs[0])+"%",mint,16);
  if(refs.length>1)W(225,183,"無墊 "+n(refs[1])+"%",gold,16);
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
    u.drag("bridge","估計底座聲強",stop(g),212,(x,y)=>
      x>=33&&x<=447&&y>=190?[k,d,m,tick((x-start)/9.8,0,40)]:[k,d,m,g],n(g/2,1)+"%");
  }else{
    W(367,183,"× 0.1",blue,17);
    for(let j=0;j<8;j++)R(71+43*j,201,37,17,j<d*8?mint:gold,steel,3);
    W(446,211,d*8+" / 8",ink,16);
  }
  const pair=refs.length===2?" · 同壓 "+n(refs[0])+"% / "+n(refs[1])+"%":"";
  u.legacy("floor","估算無墊底座傳聲",x=>[k,d,m,tick((x-287)/4,0,40)]);
  u.legacy("pump","抽氣至十分之一",k<4?()=>[k+1,d,m,g]:null,"tap");
  u.legacy("pad","切換隔振墊",()=>[k,1-d,m,g],"tap");
  u.drag("insulator","在鐘座下抽送隔振墊",edge,145,(x,y)=>
    x>=108&&x<=242&&y>=118&&y<=171?[k,tick((223-x)/12,0,8)/8,m,g]:[k,d,m,g],d*8+" / 8");
  u.drag("stroke","把幫浦拉到頂",410,71,k<4?(x,y)=>
    Math.abs(x-410)<=36&&y<=38?[k+1,d,m,g]:[k,d,m,g]:null,"p/p₀ "+n(p,4));
  u.btn("vent","回到原氣壓",k?()=>[0,d,m,g]:null);
  u.btn("record","記錄底噪",!d&&p<=.01?()=>[k,d,I,g]:null);
  return [g===20&&m>0&&I<1,"p/p₀ = "+n(p,4)+" · I = "+n(I,3)+"%"+pair+(u.final?" · 低壓底噪 "+(m?n(m):"—")+"% · Iᵦ ≈ "+g/2+"% · I* "+n(predicted(k,d),3)+"%":""),
    !m&&d?"記錄底噪前，八個支點都要露出。此時空氣傳聲還剩多少？":
    "兩條長條代表同一氣壓下的實測聲強，短刻線標出根據底座估值預測的聲強。隔振使底座傳聲減少 99%。抽氣後再看估計 I* 和實測 I 是否吻合。"];
});
// 幾何光學與波動光學

lab("snell","折射接力",
 "沿用剛才的槽底接收器，讓它逆向發出金光。換玻璃後拖界面光孔，再移上方光源。正逆光斑都要回到對方，空氣中的入射角比上次多至少 5°，最多 60°。",
 "反向光從玻璃進入空氣時，折射角會變大。若連空氣側的最大折射角都不夠，就只見全反射。兩光源和光孔對準時，光可以沿同一路徑來回。",
 [40,310,0,0],[["medium"],["aperture",240,110],["align",135,30]],([x,d,k,z,mode=0],u)=>{
  const live=u.final&&mode>=0,h=live?z||180:240;
  const swap=()=>[x,d,1-k,0,-1];
  const lamp=v=>[5*tick(v/5,6,46),d,k,z,...(u.final?[-1]:[])];
  if(u.final&&!live)u.archive?.("把玻璃換入光路，折射率為 1.5。從底部金點往回描一條折線，穿過中央入射點到達頂軌。把光源接上起點，讓光正向返回金點。","折射光路可逆。光從玻璃回到空氣時會遠離法線，沿同一條折線往回送又會回到原來的入射點。");
  const N=k?1.5:1.33,a=Math.atan((h-x)/80),r=Math.asin(Math.sin(a)/N),p=h+90*Math.tan(r);
  R(18,110,444,90,steel);W(live?407:86,182,"n = "+N,blue);W(391,52,"n = 1",ink);L(h,15,h,202,dim,1,true);
  L(18,110,462,110,blue,2);L(28,30,240,30,steel);
  for(const x of [18,462]){R(x-4,106,8,99,steel,dim);bolt(x,113);bolt(x,198)}
  R(18,201,444,6,dim);ticks(30,30,230,30,20,-10);
  L(x+15*Math.sin(a),30+15*Math.cos(a),x+29*Math.sin(a),30+29*Math.cos(a),dim,11);
  rim(h,110,46,-Math.PI,0,18,dim,3);rim(h,110,46,0,Math.PI,18,dim,3);
  if(live){
    if(!mode){
      u.legacy("swap","更換槽內介質",swap,"tap");
      u.legacy("lamp","光源位置",lamp);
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
    u.tap("medium","更換槽內介質",393,143,()=>[x,d,1-k,h,1]);
    u.drag("aperture","移動界面光孔",h,110,(p,q)=>[x,d,k,Math.abs(q-110)<=28?5*tick(p/5,34,56):h,1],
      tir?"全反射":n(deg(angle),1)+"°");
    u.drag("align","對準入射光源",x,30,v=>[5*tick(v/5,6,46),d,k,h,1],n(Math.abs(deg(a)),1)+"°");
    return [k&&match&&delta>=5&&Math.abs(deg(a))<=60,"n "+N+" · i "+n(Math.abs(deg(a)),1)+"° · "+(tir?"全反射":away?"超出頂軌":"Δx "+n(Math.abs(upper-x),1))+" · x "+n(p,1),
      !k?"先點右側切換介質。金光來自你在水槽底部量到的位置。":
      tir?"這個方向出現全反射。把光孔移近槽底發射器的正上方，逆射角怎麼變？":
      away?"已經透射，但金光還沒落在頂軌上。調整光孔使它回到軌道。":
      "金色虛線是逆射光，青色是正向光。看兩端的光斑是否都到達對方，再比對上次的入射角。"];
  }
  if(u.final)C(303,200,7,bg,gold);C(240,110,6,gold);
  P([[x,30],[240,110],[p,200]],mint,3);
  if(!u.final){
    R(d-12,196,24,17,violet);L(240,216,440,216,dim,3);ticks(240,217,440,217,20,10);
    const collect=Math.abs(p-d)<2;
    C(d,200,6,bg,collect?mint:ink,2);C(p,200,3.7,mint);
    u.drag("receiver","接收器",d,216,v=>[x,tick(v,240,440),k,z],"x "+d);
    // Centre the near edge of the 12-unit sensor on the observed spot
    // when the pointer is inside its mouth. Keyboard positions are exact.
    u.detents("receiver",(v,y)=>Math.abs(v-p)<=5&&y>=189?[v<p?Math.floor(p):Math.ceil(p),y]:[v,y]);
  }else{
    u.tap("swap","更換槽內介質",86,143,swap);
    if(k){
      u.trace("back","逆向描光線",303,200,pts=>{
        const [h,y]=pts.at(-1);
        const crossed=u.trail(pts,240,110,16)&&Math.abs(y-30)<=24&&h>=30&&h<=230;
        return [x,d,k,crossed?h:-1,-1];
      });
      if(z>0){L(303,200,240,110,gold,2,true);L(240,110,z,30,gold,2,true);C(z,30,8,"none",gold)}
    }
  }
  u.drag("lamp","光源位置",x,30,lamp,n(deg(a),1)+"°");
  return [k&&z>0&&Math.abs(z-x)<=10&&Math.abs(p-303)<1.5,
    "n = "+N+" · i = "+n(deg(a),1)+"° · r = "+n(deg(r),1)+"° · x = "+n(p,1)+(z===-1?" · ×":""),
    z<0?"折線須通過界面中央的金點，最後在上方橫軌放開。":"逆向離開玻璃要比玻璃內的光線更偏離法線。用正向光斑檢查預測。"];
});
function optic(x,y,h,div=false){
  L(x,y-h,x,y+h,blue,4);
  for(let j of [-1,1]){
    const a=y+j*h,b=a-12*j*(div?-1:1);
    P([[x-9,b],[x,a],[x+9,b]],blue,3);
  }
}

lab("mirror","把虛像描在鏡後",
 "把凹面鏡的虛像調到兩倍，移開光屏。把左眼移到下段金軌，再移動鏡後描圖點。讓它從上下兩個視點看，都對準箭尖的反射光。",
 "反射光只到鏡前。從上、下兩處往回看，兩道視線的延長線交於同一處。描圖點太遠或太近，換個角度就會與像分開。",
 [35,220,134,0,0],[["object",170,183],["trace"],["eye",54,178],["pin",320,86]],([p,x,y,k,mark,h=60,mode=0],u)=>{
  const live=u.final&&mode>=0,compare=live&&k===2;
  if(u.final&&!live)u.archive?.("凹面鏡焦距 10 cm。把物箭移到能放大兩倍的位置。移開光屏，從鏡面頂點把反射線向鏡後延伸，畫到它與另一條虛線的交點。","近軸模型中，平行入射的光反射後通過焦點。反射光實際向外發散，鏡後交點只能看到虛像。");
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
  if(k===1){R(220+q-4,28,8,124,steel,dim);W(352,213,"鏡後光屏無像",gold,16)}
  u.btn("screen","在預測像距放光屏",k===1?null:()=>keep(p,x,y,1,0));
  u.btn("trace","移開光屏並回推光線",k===2?null:()=>keep(p,x,y,2,0));
  u.drag("object","物箭底座",220-p,183,a=>keep(5*tick((220-a)/5,6,13),220,134,0,0),n(p/10)+" cm");
  const pen=points=>{
    const [a,b]=points.at(-1);
    const straight=points.every(([z,r])=>z>=210&&Math.abs(r-134+24*(z-220)/p)<15);
    const hit=Math.hypot(a-220-q,b-134+24*m)<15;
    const v=straight&&hit?[p,220+q,134-24*m,2,1]:[p,a,b,2,-1];
    return u.final?[...v,60,-1]:v;
  };
  if(compare){
    if(!mode)u.legacyTrace("pen","從鏡頂反向延伸",220,134,pen);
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
    u.drag("eye","升降觀察眼",54,h,(x1,y1)=>x1<=134&&y1>=35&&y1<=215?[p,x,y,k,mark,tick(y1,60,190),1]:same(),n((134-h)/10)+" cm");
    u.drag("pin","定位虛像箭尖",px,py,(a,b)=>a>=238&&a<=435&&b>=22&&b<=140?[p,a,b,k,1,h,1]:same(),mark?n((px-220)/10)+" × "+n((134-py)/10)+" cm":null);
    return [m===2&&low&&!!mark&&aligned,"m = "+n(m)+" · Δ₁ / Δ₂ = "+(mark?n(a)+" / "+(h===60?"—":n(b))+" cm":"—"),
      m!==2?"先移物箭得到兩倍虛像，再拿描圖筆。":
      !low?"綠線記下高處的視線。把左眼拉到金軌，看同一個箭尖還能從哪裡看到。":
      !mark?"兩條虛線只表示看過去的方向。把紫色描圖點放在它們應當相交的地方。":
      a*b<0?"兩個偏差的正負相反。試著改變紫點到鏡面的距離，再核對高度。":"看鏡面兩處的紫圈。紫圈要各自對上綠點和金點，兩個視點的偏差才會一起消失。"];
  }
  if(k===2)u.trace("pen","從鏡頂反向延伸",220,134,pen);
  if(live)return [false,"p = "+n(p/10)+" cm · m = "+n(m),"物箭越接近焦點 F，虛像越大。調整倍率後，取用描圖筆來換視點。"];
  return [k===2&&m===2&&mark===1,"p = "+n(p/10)+" cm · m = "+n(m)+(k===1?" · 鏡後無像":""),mark===-1?"紅線是你的預測。沿著從鏡頂往左下的反射線，反向畫到鏡後的虛線上。":"物距決定倍率。放大率合適後，沿著反射線的反方向畫出虛像的位置。"];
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
  u.drag("reverse","互換字卡與光屏",a,183,(x,y)=>Math.abs(x-b)<=32&&Math.abs(y-183)<=35?[q,p,t,k]:[p,q,t,k]);
  u.drag("type","轉動字卡",397+32*c,54+32*s,(x,y)=>[p,q,(360+45*Math.round(deg(Math.atan2(y-54,x-397))/45))%360,k],t+"°");
  u.drag("blade","滑動遮光片",205,edge,(x,y)=>[p,q,t,tick((y-110)/10,-6,6)],n(100*light,1)+"%");
  const hint=!rev?"拖字卡底座到光屏的底座。互換兩端後，像距除以物距會變多少？":
    t!==180?"投影相當於將字卡轉半圈。字怎麼擺，幕上的 F 才正立？":
    "上方刀片遮住的是鏡片。讓邊緣穿過圓心，逐一看 F 的三筆是否仍在。";
  return [rev&&t===180&&k===0,"p = "+p+" cm · q = "+q+" cm · "+t+"° · "+n(100*light,1)+"%",hint];
}

lab("lens","遮住半片鏡，還看得到整個字嗎？",
 "保留兩個底座的位置。把字卡拖到另一端互換物和屏，讓幕上的 F 放大兩倍並轉正。均勻照亮圓形鏡口，拉下遮光片，只留下半數入射光。哪一筆會消失？",
 "光路可逆，互換兩端後放大倍率變成倒數，實像仍旋轉半圈。字上每一點都有光穿過剩下的鏡片。忽略繞射和像差時，遮一半只會使整個像變暗。",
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
      u.legacy("card","移動字卡",card);
      u.legacy("screen","移動屏幕",screen);
    }
    u.drag("objectRail","移動字卡",a,180,x=>[...card(x),-6]);
    u.drag("screenRail","移動屏幕",b,193,x=>[...screen(x),-6]);
  }else{
    u.drag("card","移動字卡",a,180,card);
    u.drag("screen","移動屏幕",b,193,screen);
  }
  if(u.final)u.drag("turn","旋轉字卡",80+32*c,49+32*s,(x,y)=>[p,q,(360+45*Math.round(deg(Math.atan2(y-49,x-80))/45))%360]);
  return [sharp&&q===2*p&&t===180,"p = "+p+" cm · q = "+q+" cm · q/p = "+n(q/p)+" · "+t+"°",
    !sharp?"先讓兩道光在投影面上交會，再檢查像距和物距的比值。":"交換物距和像距會改變大小，改變字卡朝向則會改變像的朝向。"];
});

lab("lens-displacement","光具座的雙重曝光",
 "物屏相距 75 cm。拍下另一張清晰像，從兩次曝光的位置差 d 估焦距。換上點光源後，把它放在透鏡任一側的焦點，讓出射光平行。",
 "物距和像距互換仍清晰。兩次鏡位相距 d、物屏相距 D，焦距 f＝（D²−d²）/4D。把點光源放到焦點，原本散開的光束就會平行射出。",
 [37,0,0,0],[["slider",345,188],["photo"],["bulb",285,29]],([p,a,b,k,c=0,mode=0],u)=>{
  const x=v=>45+v*5,q=75-p,e=p*q/75-12,ok=Math.abs(e)<.05;
  const live=u.final&&b&&mode>=0;
  if(mode<0)u.archive?.("保留第一張曝光。物屏相隔 75 cm，移動凸透鏡拍另一張清晰像，再用鏡座的兩次位置差 d 推算焦距。","交換物距和像距仍滿足薄透鏡式。兩次位置差 d 及固定物屏距 D 可給出焦距 f＝（D²−d²）/4D。");
  const old=(...v)=>mode<0?[...v,0,-1]:v;
  R(24,181,418,16,steel,dim);
  if(live){
    if(!mode){
      u.legacy("slider","滑動鏡座",z=>[tick((z-45)/5,8,67),a,b,k,0,-1]);
      u.legacy("photo","清晰曝光",()=>[p,a,b,k,0,-1],"btn");
      u.legacy("calc","估計焦距",z=>[p,a,b,tick((z-133)/10,0,20),0,-1]);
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
    u.drag("bulb","移動點光源",x(c),29,(z,h)=>z>=39&&z<=426&&h<112?[p,a,b,k,tick((z-45)/5,0,75),1]:same(),c+" cm · "+gap+" cm");
    u.drag("holder","移動測試鏡座",x(p),188,(z,h)=>z>=79&&z<=386&&h>=119?[tick((z-45)/5,8,67),a,b,k,c,1]:same(),p+" cm · "+gap+" cm");
    return [d===45&&gap===12,"d = "+d+" cm · "+(clear?gap+" cm · "+(r===21?"平行光":r>21?"光束變寬":"光束變窄"):"燈座碰到鏡框"),
      !clear?"把光源和鏡座分開，燈座要有空間才能降下。":
      !mode?"用 f＝（D²−d²）/4D。拉動上軌燈座，讓光源和鏡座的距離等於焦距。":
      r>21?"光束變寬，光源還落在焦點內。下方綠點顯示光束寬度的偏差。":
      "檢查兩個光點有沒有各自穿過圓圈。光束變窄時，光源離鏡片還太遠。"];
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
  u.drag("slider","滑動鏡座",x(p),188,z=>old(tick((z-45)/5,8,67),a,b,k),p+" cm");
  // A premature far-side exposure used to leave the first chapter
  // permanently unable to qualify. A fresh near-side frame replaces it.
  const retake=!u.final&&(a>=30||b);
  u.btn("photo",retake?"重拍近端":"清晰曝光",()=>retake&&ok&&p<30?[p,p,0,0]:old(p,ok&&!a?p:a,ok&&a&&p!==a?p:b,k));
  if(b){
    rail(133,26,200,k/20,20);W(381,26,k+" cm",gold);
    u.drag("calc","估計焦距",133+10*k,26,x=>old(p,a,b,tick((x-133)/10,0,20)));
  }
  if(retake)return [false,"p = "+p+" cm · "+"請重拍近端","回到物體那一側，重新拍一張清晰的大像。"];
  return [!!b&&Math.abs(a-b)===45&&k===12,"p = "+p+" cm · Δ = "+n(Math.abs(q-q*12/p-12))+" · d = "+(b?Math.abs(a-b):"—")+" cm",
    b?"物屏距 D 固定。用 f＝（D²−d²）/4D，注意 d 是兩張照片的位置差。":"上方小窗放大兩色光在屏上的高度差。兩段線接平再曝光。找第二張時，要讓影像大小也改變。"];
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
  u.trace("roller","推動顯影滾輪",x(cursor),y,points=>{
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
  const hint=!exposed?down?"沿底片滾到另一側的暗紋，再把滾輪直拉回下軌。可以分段操作。":
    "先在下軌選起點，往上推到 C，再沿著 C 滾動。A 給間距，B 的位移占原間距幾分之幾？":
    !align?"邊緣還有光。先算合併後的亮紋位置，往兩側各移半個新間距才是暗紋。":
    !single?"兩邊雖然都暗，中間有幾個完整間距？只保留一個亮帶。":
    "這一段的寬度對了。比較亮帶中心和 0 的距離，有沒有更近的亮帶？";
  const note=exposed?"左緣 "+level(left)+" · 中心 "+level(mid)+" · 右緣 "+level(right):
    down?"回下軌顯影":"推上底片";
  return [!!exposed&&ok,(down||exposed?left+" … "+right:cursor)+" mm · "+note,hint];
}

lab("double-slit","只洗出一條亮帶",
 "A 把縫距加倍，B 在單側加光程片。合併兩者，預測 C 最靠近 0 的亮帶。下軌對準一側暗紋，推上滾輪，沿 C 滾到另一側相鄰暗紋，拉回下軌顯影。可分次操作。",
 "小角近似下，間距是 λL/d。縫距加倍，間距從 6 mm 減為 3 mm。亮紋仍右移三分之一個間距，中心在 1 mm。兩側各隔 1.5 mm 是相消的暗紋。忽略單縫繞射包絡。",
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
    u.tap("swap","切換底片 A 或 B",32,62,()=>cursor==null?[pitch,shift,1-b,0]:[pitch,shift,1-b,0,4,0]);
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
    if(cursor==null)u.legacy("origin","平移整把遮罩",z=>[pitch,tick((z-150)/20,-2,2),b,0]);
    if(blind)u.drag("register","下方微調輪平移遮罩",fine,204,move);
    else{
      if(cursor==null)u.legacy("register","下方微調輪平移遮罩",move);
      u.drag("offset","下方微調輪平移遮罩",fine,204,(z,y)=>[...move(z,y),4,0]);
    }
  }
  if(first||blind){
    // The outer aperture is two pitches from the fixed centre. Fit the
    // opening to the exposed film, or make a prediction on the dark slide.
    const end=x(teeth[2]);
    C(end,102,14,"none",blue,2);L(end-17,102,end-9,102,blue,2);L(end+9,102,end+17,102,blue,2);
    u.legacy("span","拉開或收攏三齒",z=>[tick((z-150-20*shift)/40,2,6),shift,b,0]);
    u.drag("spacing","移動右端準星調齒距",end,102,(z,y)=>{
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
    u.tap("print","曝光並檢查遮罩",34,206,exposed?null:()=>[pitch,shift,b,1]);
    W(34,178,"C",gold,14);
  }
  const ok=pitch===narrow&&shift===predicted;
  const result=exposed?" · "+teeth.filter(v=>(v-predicted)%narrow===0).length+" / 3":"";
  return [blind&&exposed&&ok,"x = "+teeth.join(", ")+" mm · Δx = "+pitch+" mm"+result,
    !exposed?"右端準星控制齒距，下方微調輪平移整排。先找 A 的相鄰間距，再想 B 的右移占原間距幾分之幾。":
    pitch!==narrow?"看看兩齒間有沒有漏掉亮紋，或讓齒尖落在暗處。改變齒距再曝光。":
    "間距對了。中央亮紋要最靠近 0，右移的是間距的比例。平移後再曝光。"];
});

lab("diffraction","圈出完整中央亮帶",
 "保留光屏位置，調縫寬做出全寬 16 mm 的中央亮帶。灰線是上次的圖樣。從中心掃描顯影，讓曝光區兩端都停在第一暗紋。可一次掃兩側，或分開修邊。",
 "小角近似下第一暗紋到中心距離為波長乘屏距除以縫寬，中央亮帶寬度是此距離的兩倍。",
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
    u.legacy("sensor","感光片",v=>[a,tick((v-240)/12,1,17),l,r,D]);
    u.drag("photodiode","在光屏兩側取樣",240+x*12,160,v=>[a,tick((v-240)/12,-17,17),l,r,D],"x = "+x+" mm");
    L(125,209,288,209,dim,4);
    for(const d of [12,20,24])L(12*d,197,12*d,221,ink,2);
    R(12*D-10,199,20,20,steel,gold,3);
    W(74,209,D/10+" m",ink,16);
    u.drag("throw","移動光屏座",12*D,209,v=>[a,x,0,0,v<192?12:v<264?20:24],"L = "+D/10+" m");
  }else{
    L(24,162,455,162,dim,2);if(l<r)L(240+12*l,162,240+12*r,162,gold,7);
    u.legacyTrace("coat","從中央掃過兩端",240,162,points=>{
      const marks=points.map(([v])=>tick((v-240)/12,-18,18));
      return [a,x,Math.min(...marks),Math.max(...marks),D,-1];
    });
    u.trace("print","向兩側顯影或修邊",240,162,points=>{
      const marks=points.filter(([,y])=>Math.abs(y-162)<=29).map(([v])=>tick((v-240)/12,-18,18));
      const low=Math.min(...marks),high=Math.max(...marks);
      if(!low&&!high)return [a,x,l,r,D,...(mode?[mode]:[])];
      return [a,x,low<0?low:l,high>0?high:r,D,1];
    });
    rail(40,209,250,(a-75)/125,5);
    u.drag("slit","改變縫寬",40+(a-75)*2,209,v=>[75+25*tick((v-40)/50,0,5),x,0,0,D],a+" μm");
  }
  for(let i of [-1,1])R(445+(i>0?a/25:-a/25-12),192,12,34,dim,steel,1);
  W(364,209,a+" μm");
  return [p===8&&l===-p&&r===p,"L = "+D/10+" m · "+(u.final?"x = "+l+" … "+r+" mm · W = "+(r-l)+" mm"+(l<r?" · I = "+n(I(l),3)+" / "+n(I(r),3):""):
    "x = "+x+" mm · I = "+n(I(x),3)+(Math.abs(x)===p?" · W = "+n(2*p)+" mm":"")),
    p===8&&l===-p&&r===p?"兩側第一次變暗的位置都在曝光紙邊緣。換個屏距，縫寬要怎麼改才能保留這個寬度？":
    l<0&&r>0&&l!==-r?"中心兩側的第一暗紋應該等遠。從中心只掃一側，就能單獨修正那一邊。":
    l===-8&&r===8&&p<8?"曝光區內還有暗紋。從中央掃到第一次變暗就要停，外側的小亮紋不算中央亮帶。":
    l===-8&&r===8?"曝光紙的寬度正確，但邊界還有光。比對上次的暗紋，縫越窄，中央亮帶越寬。":"縫寬和中央亮帶寬度成反比。從任一側暗紋量到中央只占一半，先看上次的讀數再調縫寬。"];
});

lab("polarization","逐片轉動偏振方向",
 "保留中間兩片膜。沿兩個圓周拖動投影端點，讓末端透光率達 42%。看每片膜捨去的紅色分量，往上轉或往下轉都可以。",
 "每個圓把該片入射的電場當作直徑，金色弦是通過的分量，紅色弦是垂直而被擋的部分。每段保留的光強比例是夾角餘弦的平方，總透光率要連乘。",
 [0,90,0],[["project1",186,51],["project2",328,42]],([p,q,k,mode=0],u)=>{
  const legacy=(...v)=>u.final?[...v,-1]:v;
  if(u.final&&mode<0)u.archive?.("保留兩片中間膜。分別拖動軸線轉動薄膜，讓原本線偏振光的 42% 以上通過末端。","每次偏轉角差都會付出餘弦平方的透射損失。分三次等角偏轉，可比一次大幅轉動留下更多光。");
  if(u.final&&mode>=0&&k){
    if(!mode){
      const old=(x,h,y)=>15*tick(deg(Math.atan2(Math.max(0,94-y),h-x))/15,0,6);
      u.legacy("first","旋轉薄膜 1",(h,y)=>legacy(old(180,h,y),q,k));
      u.legacy("last","旋轉薄膜 2",(h,y)=>legacy(p,old(299,h,y),k));
      u.legacy("insert","移除第二片中間膜",()=>legacy(p,q,0),"btn");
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
      u.drag(i?"project2":"project1",i?"投影第二片電場":"投影第一片電場",...P,(z,h)=>{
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
      power<1e-8?"有一片把入射光全擋掉，後面便沒有電場可投影。先找哪個夾角到了直角。":
      Math.abs(q-p)>90?"偏振軸沒有正反之分。沿直徑向另一側轉，觀察兩軸所夾的銳角。":
      Math.abs(norm(q-p))===0?"兩片平行，中途都沒轉向。把兩片稍微錯開，注意第一片和末片的損失有沒有變小。":
      "比較每個圓的紅弦與直徑之比，還要看最後一片的損失。前一片保留太多，後一片會不會損失更多？"];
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
    if(active&&(i===1||i===2))u.drag(i===1?"first":"last",i===1?"旋轉薄膜 1":"旋轉薄膜 2",
      x+38*c,94-38*d,(h,y)=>{
        const angle=15*tick(deg(Math.atan2(Math.max(0,94-y),h-x))/15,0,6);
        return i===1?legacy(angle,q,k):legacy(p,angle,k);
      },v+"°");
  });
  u.btn("insert",k?"移除第二片中間膜":"裝上第二片中間膜",()=>legacy(p,q,1-k));
  return [k===1&&I>.42,p+"° / "+(k?q+"°":"—")+" · I/I₀ = "+n(100*I,2)+"%","從兩側逐漸向中間轉，試著平分三段角度差。"];
});

lab("dispersion","光譜雙狹縫",
 "換頂角 10° 的薄稜鏡。平移雙孔板，再轉動右孔，讓紅藍兩色分別通過兩孔，擋住 4.8° 和 5.7° 雜光。兩孔平放時相隔 0.7°。",
 "薄稜鏡近似下偏向角為折射率減一再乘頂角。藍光的折射率較大，偏向角也較大。",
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
    u.drag("centre","移動雙孔板中心",p,110,slide);
    u.drag("arc","繞中心轉動右孔",p+dx,110-dy,(a,b)=>{
      if(Math.hypot(a-p,b-110)<12)return [l,r,0,mid,angle];
      const theta=deg(Math.atan2(110-b,a-p));
      return [l,r,0,mid,5*tick(theta/5,-18,18)];
    });
    const pass=!through[0]&&!through[3]&&through[1]&&through[2];
    u.legacy("left","小偏向角遮光板",a=>{
      const next=tick((a-230)/16+46,34,r-1);return [next,r,next!==l?1:0];
    });
    u.legacy("right","大偏向角遮光板",a=>{
      const next=tick((a-230)/16+46,l+1,58);return [l,next,next!==r?2:0];
    });
    return [pass,"θ = "+angle+"° · "+n((mid-dx/16)/10,3)+"° / "+n((mid+dx/16)/10,3)+"° · "+through.filter(Boolean).length+" / 4",
      Math.abs(angle)===90?"兩孔上下排成一直線，橫向間距變成零。把右孔沿弧線拉回來看看。":
      through[0]||through[3]?"灰光也穿過了。孔距不變，轉動後兩孔在刻度方向的間距會改變。":
      "由 (n − 1)A 估算兩色位置。把中心移到兩譜線中間，再看左右孔在刻度上的投影。上下兩種轉法都可以。"];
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
  const exposure=lit?ok.filter(Boolean).length+" / 4":arms===1?"再調右板曝光":arms===2?"再調左板曝光":"兩板各調一次後曝光";
  if(!lit){R(34,96,412,21,bg);W(240,106,exposure,ink,15)}
  u.drag("left","小偏向角遮光板",x(l),77,a=>{
    const next=tick((a-230)/16+46,34,r-1);
    return [next,r,u.final&&next!==l?arms|1:arms];
  });
  u.drag("right","大偏向角遮光板",x(r),137,a=>{
    const next=tick((a-230)/16+46,l+1,58);
    return [l,next,u.final&&next!==r?arms|2:arms];
  });
  return [lit&&!ok[0]&&ok[1]&&ok[2]&&!ok[3],
   n(l/10,1)+"° … "+n(r/10,1)+"° · Δ = "+n((r-l)/10,1)+"° · "+exposure,
   lit&&(ok[0]||ok[3])?"灰色是雜光。兩塊擋板獨立移動，試著從漏光那側往內擋。":"薄稜鏡的偏向角約為頂角乘上折射率與 1 的差。先預測兩條色線的新位置，從下方看透出的光。"];
});

lab("grating","紅光的界線與紫光的二級譜線",
 "從右側卡匣選光柵，讓紅光二級連掠射也沒有。拖底片下方十字，把紅光一級和紫光二級送進同色窗。看兩個光點的間距怎麼變。",
 "正入射時 d sin θ＝mλ。d＝2λ 的二級沿光柵掠過，d＜2λ 就沒有二級。底片距光柵 D，光點離中央 D tan θ。底片往遠處推，譜線會分得更開。",
 [1600,0,0],[["cassette",428,172],["film",149,185]],([d,a,m,D=126,b=214,mode=0],u)=>{
  const live=u.final&&mode>=0;
  if(u.final&&!live)u.archive?.("換光柵，讓 650 nm 紅光只剩 0 和 ±1 級，90° 也沒有紅色空心圈。從水平端沿弧向上掃過兩色一級光，停在 400 nm 紫光的正二級。","垂直入射時，若鄰縫的光程差 d sin θ 等於 m 倍波長，各縫的光就同相疊加。二級需要 2λ，等於格距 d 時剛好掠射，超過 d 就沒有二級。紫光波長較短，仍能形成二級譜線。");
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
      u.legacy("plate","更換光柵",plate,"tap");
      u.legacyTrace("scan","沿測角弧掃描",...pos(0),scan);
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
    u.drag("cassette","抽換格距卡匣",428,slot(d),(z,h)=>z>319&&h>=57&&h<=221?[100*tick(16-(h-70)/17,8,16),0,0,D,b,1]:same(),d+" nm");
    u.drag("film","平移雙窗底片",x,b,(z,h)=>z>=96&&z<=259&&h>=145&&h<=225?[d,0,0,tick(z-70,30,185),tick(h,150,220),1]:same(),D+" cm");
    return [d<1300&&hit(r)&&hit(v),"D "+D+" cm · R₁ "+show(r)+" / V₂ "+show(v)+" · R₂ "+(d<1300?"∅":n(angle(1300))+"°"),
      d>=1300?"回想上次的紅色空心圈。二級超出畫面時仍可能存在，先比較格距與兩倍紅光波長。":
      d===800?"紫光二級恰好掠射。要讓它到達前方底片，格距必須比這個值大。":
      Math.abs(v-r)>10?"看紫色的第二個菱形和紅色圓點。譜線間距太小就把底片往右推，間距太大就拉近。":
      "上下移動底片，同時對準兩個感光窗。正號表示光點比窗心高，負號表示偏低。"];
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
  u.tap("plate","更換光柵",349,93,plate);
  u.trace("scan","沿測角弧掃描",...pos(0),scan);
  return [d<2*650&&m===3&&Math.abs(angle(800)-a)<2,
    "d = "+d+" nm · θ = "+n(a)+"° · d sin θ = "+n(delta,1)+" nm · +1 "+((m&1)+(m>>1))+"/2",
    d>=1300?"比較紅光波長的兩倍和格距。虛線與空心圈表示剛好掠射，換片後還有這條線嗎？":
    m!==3?"每次都從水平端出發，沿弧掃過紅色圓點和紫色菱形各自的第一個記號。兩盞燈都亮了嗎？":
    "用 d sin θ 除以 400 nm，檢查目前角度是紫光的第幾級。"];
});

lab("critical-angle","水位警報器的暗與亮",
 "移動雙窗接收架。乾時讓下窗收到全反射光，注水時讓上窗截到至少 90% 的入射光。角度和窗位都要相同，按右上閥門切換乾濕實測。",
 "入射角介於空氣與水對應的臨界角之間，水位上升才會打開透光路徑。接近水的臨界角時，折射光偏向水平方向，反射也增強。接收器對準了仍可能收不到足夠的光。",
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
      u.legacy("outside","轉動接收器",saved);
      u.drag("receiver","平移雙窗接收架",...handle,(x,y)=>{
        if(x<262||x>371||y<62||y>152)return [k,a,phi,dry,wet,X,Y,lower,upper,0];
        const j=tick(x-15,262,341),v=tick(y-45,32,92);
        return j===X&&v===Y?[k,a,phi,dry,wet,X,Y,lower,upper,0]:[k,a,phi,dry,wet,j,v,-1,-1,0];
      },k===100?"↘ "+n(hitsBottom?100-T:0,1)+"%":"↗ "+n(pulse,1)+"%");
    }else{
      u.archive?.("玻璃上方可注水或排空。調光源與外側接收器，在同一入射角下實測兩種狀態。乾時要全反射，注水後接收器要截到至少 90% 的入射光。",null,null);
      line(35,t=>top(rad(15+70*t)),dim,1.8);
      const theta=rad(phi),[x,y]=top(theta,distance);
      const edge=sign=>[x+sign*half*Math.cos(theta),y+sign*half*Math.sin(theta)];
      for(const dir of [-1,1])L(240,110,...edge(dir),dim,1.1,true);
      L(...edge(-1),...edge(1),caught>=90?mint:gold,6);
      C(x,y,3,ink);
      W(404,132,"±"+n(acceptance,1)+"°",ink,15);
      u.drag("outside","轉動接收器",x,y,saved,"α = "+phi+"°");
    }
    R(391,34,33,60,steel,dim,5);R(396,k===133?42:84,23,k===133?48:6,blue);
    W(406,17,k===133?"水":"空氣",ink,14);
    // Keep the former single outside arm's readings until a V15
    // transcript reveals which holder it used.
    u.tap("fill",k===133?"排水":"注水",407,61,()=>k===133?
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
    const read="i = "+a+"° · T = "+n(T,1)+"% · "+(air<0||rx<0?"待驗乾態":!air?"乾態漏光":rx?"乾態全反射 ✓":"下窗漏接")+" · "+(tx<0?"待驗水中":"水中接收"+" "+n(tx,1)+"%");
    const hint=k===100?(!full?"沒有接到光不一定是全反射。先讓空氣中的透射率變為零。":!hitsBottom?"乾態已全反射，但下窗漏接。移動雙窗架，讓下窗攔住右下方的反射光。":"下窗收到全反射光。注水後，看上窗能否同時接住折射光。"):
      T<90?"入射角太大。觀察透射率 T，讓進入水中的光量足以觸發警報。":
      !hitsTop?"水中有透射光，上窗卻漏接。先對準折射光，再沿著光束平移接收架，觀察下窗和反射光的位置。":
      !hitsBottom?"上窗已對準。保持上窗貼著折射光滑動，讓下窗也遇到反射光。":"窗位固定後再排水。移動雙窗架或光源，都要重新比較兩種狀態。";
    return [rx===1&&tx>=90,read,hint];
  }
  if(u.final){
    R(38,141,69,61,bg,dim);
    W(73,159,"TIR "+(air<0?"—":air?"✓":"×"),air===1?mint:ink,14);
    W(73,183,signal<0?"—":n(signal,1)+"%",signal>=90?mint:ink,14);
  }
  const read="i = "+a+"° · "+(u.final?"θc = "+n(deg(Math.asin(n2/1.5)),1)+"° · ":u.phase===1?"T("+(a-5)+"°) = "+n(prevT,1)+"% · ":"");
  return [air===1&&signal>=90,read+(u.final?
    "α = "+phi+"° · "+(air<0?"待驗乾態":air?"乾態全反射 ✓":"乾態漏光")+" · "+(signal>=0?"水中接收"+" "+n(signal,1)+"%":"待驗水中"):
    "Δθ = "+(180-2*a)+"° · T = "+n(T,1)+"%"),
    k===100?(full?"乾態成立。注水後對準折射光。接收口寬度固定，靠近入射點時能接到的角度範圍較大。":"接收器沒亮也可能是漏接。找出空氣中沒有任何折射光的角度。"):
    T<90?"入射角太大。觀察透射率 T，讓進入水中的光量足以觸發警報。":
    !caught?"藍色是折射光。把接收口對準光束，或試著靠近入射點。改變距離只影響能否接到，不會增加介面透射率。":
    "保持入射角，排水測試。光源一動就要重新比較兩種狀態。"];
});

lab("refraction-slab","雙板平移補償",
 "保留折射率 1.33 的第二片。轉左下微調輪改變傾角，每格 0.5°。可再改板厚，讓光束回到原軸，側移小於 0.01 mm。",
 "平行板讓光束平行移位。方向相反時，讓厚度與折射角共同補償另一片的側移。",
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
  if(!u.final)u.tap("flip","翻轉第二片",52,211,()=>[-s,h,k]);
  else{
    u.legacy("flip","翻轉第二片",()=>[-s,h,k],"tap");
    const phi=rad(150+9.6*(degree-15)),p=56+41*Math.cos(phi),q=186+41*Math.sin(phi);
    C(56,186,43,bg,dim);rim(56,186,41,rad(150),rad(390),50,dim,10);
    A(56,186,p,q,gold,2);collar(p,q,gold);W(56,186,degree+"°",ink,15);
    const ref=thick=>{
      const d=n=>Math.asin(.5/n);
      return 12*Math.sin(rad(30)-d(1.5))/Math.cos(d(1.5))-thick*Math.sin(rad(30)-d(1.33))/Math.cos(d(1.33));
    };
    W(178,188,u.prior[0][1]+" mm · "+n(ref(u.prior[0][1]),3),dim,15);
    W(342,188,u.prior[1][1]+" mm · "+n(ref(u.prior[1][1]),3),dim,15);
    u.drag("tilt","轉動板座微調輪",p,q,(x,y)=>{
      const beta=deg(Math.atan2(y-186,x-56));
      return [s,h,k,15+tick(((beta<90?beta+360:beta)-150)/4.8,0,50)/2];
    },degree+"°");
  }
  u.legacy("material","更換第二片材料",()=>[s,h,1-k],"btn");
  u.drag("thick","第二片厚度",229+(h-6)*16,211,x=>{
    const next=[s,6+tick((x-229)/16,0,12),k];
    return angle==null?next:[...next,angle];
  },h+" mm");
  return [Math.abs(v)<.01,(u.final&&k?"舊版紀錄 · ":"")+"n₂ = "+N+" · "+h+" mm · Δ = "+n(v,3)+" mm",
    "灰字是前兩次 −30° 的板厚和側移。若 Δ 已為負，第二片補過頭了。板厚不變時，怎樣改傾角能讓偏折小一點？"];
});

lab("optical-instruments","讓望遠鏡對焦星點",
 "把三倍鏡改成四倍並重新調焦。星圖保留原本的雙星，主星仍在原點。把金色感光框移到放大後的暗伴星，框住它的中心。",
 "平行出射時，倍率由兩鏡焦距的比決定。主星固定，伴星的水平和鉛直分量都按倍率改變，方位不變。",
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
    u.legacy("reticle","雙星分劃尺",x=>[f,d,tick((x-334)/10,0,12)]);
    u.drag("finder","移感光框找伴星",px,py,(x,y)=>[f,d,j,tick(x,323,455),tick(y,19,85)]);
  }else{
    W(136,54,r?"ΔF = "+(d-12-f)+" cm":"Δα = "+n(6/f)+"°",mint,17);
    if(r)C(a,b,9,dim);
  }
  const keep=(f,d)=>p==null?[f,d,j]:[f,d,j,p,q];
  u.drag("tube","伸縮鏡筒",x,195,p=>keep(f,tick((p-60)/16,13,20)));
  u.tap("ocular","更換目鏡",440,191,()=>keep(f===6?3:f===3?4:6,d));
  return [r===0&&12/f===4&&(p==null?j===8:inside),
    "fₑ = "+f+" cm · L = "+d+" cm · ΔF = "+(d-12-f)+" cm"+
    (u.final?" · Δα₁ = "+n(6/old)+"°"+((p!=null||j)&&!r&&inside?" · Δα₂ = "+n(6/f)+"°":""):""),
    r?"調整鏡筒，讓兩焦點重疊。出射光平行後才能記錄伴星。":
    f!==3?"焦距比還不是四倍，檢查目鏡。":"每格 0.5°。從主星往藍點延伸，水平和鉛直距離都要乘上新舊倍率的比。"];
});

lab("malus-law","把反光壓到一半",
 "保留連桿。把中央的半波片 λ/2 放到任一路的上半圈，沿圈轉片。它讓金色偏振方向對片軸鏡射成紫線。拖藍軸下端轉動兩片檢偏片，讓兩路各通過 50%。",
 "馬呂斯定律看的是進入檢偏片前的偏振方向和檢偏軸的夾角。理想半波片不吸收光，入射方向與片軸差幾度，出射方向就在片軸另一側偏幾度。",
 [0,0,1],[["plate",405,53],["joinA",93,166],["confirm"]],(s,u)=>{
  // A half-wave plate with fast axis ψ reflects a linear polarization
  // direction θ to 2ψ−θ (mod 180°), leaving the input intensity intact.
  const slot=s[3]??-1,axis=s[4]??0,live=u.final&&slot!==-2,sure=s.length===5?1:s[5]??0;
  if(u.final&&slot===-2)u.archive?.("A 入射偏振為 15°，B 為 75°。用連桿或獨立轉動兩片檢偏片，讓兩路各通過 50%。角度都從水平起算。","馬呂斯定律取決於偏振方向和檢偏軸的夾角。兩檢偏片的絕對角度不同，仍可給出相同透光率。",null);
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
      u.legacy("AB"[i],"檢偏片"+"AB"[i],old);
      // Saved wins used "pairA"/"pairB" and "retarder" and ended without a confirmation.
      // They replay as before (five entries); live turns add a trailing 0 until confirmed.
      const join=tail=>(p,r)=>{
        const d=Math.hypot(p-x,r-111);
        if(d<21||d>101||p>x+21||r<91)return s;
        const v=5*tick(deg(Math.atan2(r-111,x-p))/5,0,18);
        return [v,v,1,slot,axis,...tail];
      };
      u.legacy("pair"+"AB"[i],i?"從 B 轉連動藍軸":"從 A 轉連動藍軸",join([]));
      u.drag("join"+"AB"[i],i?"從 B 轉連動藍軸":"從 A 轉連動藍軸",left,bottom,join([0]),"AB"[i]+" "+q+"°");
    }else u.drag("AB"[i],"檢偏片"+"AB"[i],x+dx,111-dy,old,"AB"[i]+" "+q+"°");
  });
  for(const x of [195,277])R(x-6,103,12,16,dim,steel);
  if(s[2])L(193,111,279,111,mint,5);
  else {L(195,111,217,111,gold,5);L(265,111,277,111,gold,5)}
  const link=()=>[s[0],s[2]?s[1]:s[0],1-s[2],...(u.final?[-2]:[])];
  if(live){
    u.legacy("unlink","解開檢偏片連桿",link,"tap");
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
      R(206,156,60,24,sure?mint:steel,equal?violet:dim,2);W(236,168,sure?"已確認":"確認配光",ink,13);
      u.tap("confirm",slot?"確認 B 路配光":"確認 A 路配光",236,168,()=>equal?[s[0],s[1],s[2],slot,axis,1]:s);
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
    u.legacy("retarder","安裝或轉動半波片",place([]));
    u.drag("plate","安裝或轉動半波片",slot<0?236:x+81*Math.cos(rad(axis)),slot<0?48:111-81*Math.sin(rad(axis)),place([0]),slot<0?null:(slot?"B ":"A ")+axis+"°");
  }else u.tap("unlink",s[2]?"解開檢偏片連桿":"接回檢偏片連桿",240,111,link);
  const read="Tᴀ = "+n(100*T[0],1)+"% · Tʙ = "+n(100*T[1],1)+"%";
  return [(live?slot>=0&&!!sure:!s[2])&&T.every(v=>Math.abs(v-.5)<.001),read+(live&&slot>=0?
    " · λ/2 "+(slot?"B":"A")+" "+axis+"° · θ′ = "+((input(slot)+180)%180)+"°":""),
    slot===-2?"看藍色檢偏軸和金色入射偏振方向的夾角。":slot<0?"先轉連動藍軸，試著使其中一路透過一半。另一側可利用半波片改變入射方向。":sure?"半波片只在一路。先看沒有半波片的那一路，再用片軸鏡射修正另一路。":slot>=0&&T.every(v=>Math.abs(v-.5)<.001)?"兩路都是 50%。按下確認，記下是哪一路裝了半波片。":"半波片只在一路。先看沒有半波片的那一路，再用片軸鏡射修正另一路。"];

});

lab("thin-film","替兩批鍍膜換色",
 "用 600 nm 讀數辨認 A、B。分配十六格開口，以 10 nm/s 蒸鍍一圈，讓一批到達下一個反射暗點，另一批跨過它再停在下個暗點。",
 "空氣、膜和基板的折射率依次升高，兩次反射各有半波損失。膜內往返光程 2nd 為奇數個半波長時，等振幅的兩束反射光相消。相同暗紋級次所需的膜厚與波長成正比。",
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
    u.drag("probe","雙色探頭",x,83,p=>{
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
  u.legacy("blade","分配蒸鍍開口",(x,y)=>{
    if(Math.hypot(x-360,y-100)<13)return set(T,j);
    return set(T,tick(8*((Math.atan2(x-360,100-y)+tau)%tau)/tau,1,7));
  });
  u.legacy("turn","一圈所需時間",x=>set(tick((x-36)/26,0,8)+4,j));
  u.drag("sector","分配蒸鍍開口",...polar(j,65),(x,y)=>{
    if(Math.hypot(x-360,y-100)<13)return full?[...set(T,j),1]:set(T,j);
    const z=16*((Math.atan2(x-360,100-y)+tau)%tau)/tau;
    return [...set(T,tick(z,1,15)/2),1];
  });
  u.drag("cycle","一圈所需時間",36+6.5*(T-4),213,x=>[...set(4+2*tick((x-36)/13,0,16),j),1]);
  u.tap("coat",done?"換同批新片":"蒸鍍一圈",442,213,()=>full?[h,a,b,T,j,1-done,1]:[h,a,b,T,j,1-done]);
  const report=base.map((d,i)=>"AB"[i]+ " "+(i?16-2*j:2*j)+"/16 · "+pct(d)+" +"+n(dose[i])+" nm"+(done?" → "+pct(end[i]):"")).join(" · ");
  return [done&&dark.every(Boolean)&&(!full||extra),(!full&&done&&dark.every(Boolean)?"舊版紀錄 · ":"")+"600 nm · "+a+" nm "+pct(a)+" / "+b+" nm "+pct(b)+" · "+report+" · T = "+T+" s",
    done&&dark.every(Boolean)&&full&&!extra?"兩批都暗了，但都只到第一個暗點。把楔片上相鄰暗紋的間隔按波長比換算，給其中一批多鍍一個間隔。":
    done?"小曲線是蒸鍍過程。看哪一批在終點之前先暗過一次。改圓盤會取同批新片。":
    "同一級暗紋的膜厚與波長成正比，暗紋間隔也一樣。先算兩批各要加多少，再選一圈的總量與比例。"];
});

lab("fizeau-light-speed","在回光帶上量光速",
 "換一個齒輪，轉動右上調速盤，讓紙帶記下回光亮度。拖動藍、金兩夾，各夾住一座全亮的峰，兩峰之間不能跳過別座峰。",
 "同一鏡距下，相鄰兩座亮峰相差一個齒距。每分鐘轉速差除以 60 得到每秒轉數差，再乘齒數與來回路程就是光速。若跳過一峰，估計值會加倍。",
 [3,500],[["wheel750"],["sweep",350,31,386,18,422,31,446,78],["blueClip",81,126],["goldClip",153,223]],
 ([l,z,rpm=1200,old=0,lo=rpm,hi=rpm,blueAt=1000,goldAt=9000],u)=>{
  // The mirror and the small motor are separate historical instruments.
  // Their original control names select them only during replay.
  if(old===1)u.archive?.(u.final?"保持每秒 20 轉。換一個齒數不同的齒輪，重新安置遠鏡，讓光回來時恰好通過下一道縫。鏡距要比剛才長。":null,null,null);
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
    u.tap("wheel"+teeth,"齒數"+" "+teeth,p,tape?95:109,()=>{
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
    u.trace("sweep","掃描回光亮度",...speed(rpm),pts=>{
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
    for(const [key,label,w,c,y,side] of [["blueClip","藍色峰夾",blueAt,blue,126,1],["goldClip","金色峰夾",goldAt,gold,223,-1]]){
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
      z===original?"鏡距已固定，換另一個齒輪再量。哪一種齒輪的亮峰最密？":
      !both?"空白處還沒有回光紀錄。沿右上半圓掃過較寬的轉速範圍，讓紙帶出現至少兩座亮峰。":
      !aligned?"先看夾子位置的亮度。齒尖擋光時紙帶落到谷底，全亮時會碰到上方參考線。":
      !delta?"同一座亮峰只有一個轉速。要量出間距，請把其中一個夾子移到相鄰的亮峰。":"兩端都亮，中間還有全亮的記號。這個差值對應幾個齒距？"];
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
    u.trace("drive","馬達調速盤",...pos(rpm),pts=>{
      const speeds=[];
      for(const [x,y]of pts.slice(1)){
        const r=Math.hypot(x-143,220-y);
        if(r<36||r>135)continue;
        speeds.push(600+200*tick(21*Math.atan2(Math.max(0,220-y),143-x)/Math.PI,0,21));
      }
      if(!speeds.length)return [l,z,rpm,old,lo,hi];
      return [l,z,speeds.at(-1),old,Math.min(lo,...speeds),Math.max(hi,...speeds)];
    });
    u.legacy("mirror","遠鏡位置",move);
    const original=u.prior[0]?.[1]||500;
    return [z!==original&&rpm>1200&&Math.abs(d-1)<1e-8,z+" · "+rpm+" rpm · "+n(rpm/60)+" Hz · "+n(v*100,1)+"%",
      z===original?"先選另一個齒輪。距離不變，光在途中的時間也不變。":
      rpm<=1200?"調到高於原來的每秒 20 轉。有的輪盤在原速就能復亮，換一顆試試。":
      d>1.5?"不只相鄰的縫會復亮。比較齒數與轉速的乘積，檢查是否已越過下一道縫。":"由第一次全暗的半格推到復亮的一格。齒數變了，每秒通過光路的縫數要怎麼調？"];
  }
  R(29,143,30,16,steel,dim);R(29,165,30,16,steel,dim);C(43,173,4,v>.001?mint:dim);
  R(x,138,8,49,steel,dim);R(x-14,182,31,10,dim);A(60,151,x,151,gold);A(x,173,60,173,mint);L(x,140,x,183,ink,5);
  rail(60,194,390,l/15,15);
  if(!u.final)ticks(60,194,450,194,60,7,4);
  for(let i=0;i<=15;i+=5)W(60+26*i,220,i+" km",dim,15);
  if(u.final)u.drag("mirror","遠鏡位置",x,194,move,"L = "+l+" km");
  else{
    u.legacy("mirror","遠鏡位置",move);
    const set=version=>(p,q)=>q>=121&&q<=227&&p>=64&&p<=472?
      [tick((p-60)/6.5,4,60)/4,z,1200,version]:[l,z,rpm,old];
    if(old!==2)u.legacy("range","移鏡找第一次全暗",set(2));
    u.drag(old===2?"range":"baseline","移鏡找第一次全暗",x,194,set(old===1?0:old),"L = "+l+" km");
  }
  return [z!==500&&l>7.5&&Math.abs(d-1)<1e-6,z+" · L = "+l+" km · "+(u.final?n(d,3)+" pitch · ":"")+n(v*100,1)+"%","用轉速乘光往返時間求圈數，再乘齒數換成齒距。若鏡距太短，試試別的齒輪。"];
});

lab("shadow-pinhole","針孔相機的取景框",
 "把等高的箭頭和金框配成一組。感光板可前後移動。從金框下緣逆著光路穿過小孔，畫到左側橫尺上，放手立起箭頭試拍。",
 "先前的像只有物高的一半。找等大的倒像時，光路反過來仍是一條直線，孔到物和孔到板的兩個三角形也仍然相似。",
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
    u.archive?.("感光板距離是物距的一半。只移動針孔，讓縮小的倒像剛好填滿金框。",null,"讓箭尖的像在框底，觀察箭尾在哪一邊。");
    u.drag("hole","針孔高度",214,y,(a,b)=>[3*tick(b/3,33,47),q,0,0,0],"h = "+(150-y)+" mm");
  }else if(!u.final){
    const w=389+2*(d-150),z=36+4*(y-99);
    R(322,18,134,204,steel,dim);
    ticks(339,211,439,211,10,10,5);ticks(331,36,331,204,14,10,7);
    L(339,z,439,z,dim,3);L(w,36,w,204,dim,3);collar(w,z,gold,10);
    W(389,10,"↔ ×2 · ↕ ×4",dim,14);
    u.drag("raise","十字微調座移動針孔",w,z,(a,b)=>{
      if(a<314||a>464||b<14||b>226)return [y,q,0,0,0,d,live];
      const D=150+5*tick((a-389)/10,-5,5);
      return [99+3*tick((b-36)/12,0,14),225-D,0,0,0,D,1];
    },"u "+d+" h "+(150-y)+" mm");
    u.legacy("hole","針孔高度",(a,b)=>[3*tick(b/3,33,47),75,0,0,0]);
    return [false,"u = "+d+" mm · v = "+q+" mm · m = "+n(-q/d)+" · ↕ "+n(60*q/d,1)+" mm",q>d/2?"倒像比框高。先左右移孔，看看孔到物體、孔到底片的距離怎麼變。":q<d/2?"倒像比框矮。試著拉長孔到底片的距離。":"像高正好。看箭尾的光點在金框上緣的上方還是下方。"];
  }else if(back){
    rail(284,22,110,(q-70)/110,11);
    u.drag("film","選擇感光板距離",p,22,x=>[y,5*tick((x-214)/5,14,36),0,0,0,150,1],"v = "+q+" mm");
    u.trace("reverse","從框底穿孔回推箭尖",p,180,pts=>{
      const [a,b]=pts.at(-1),hit=u.trail(pts,214,y,16)&&pts.every(([x,z])=>Math.abs(z-y-(x-214)*(180-y)/q)<=19);
      const match=hit&&Math.hypot(a-(214-q),b-top)<19;
      return [y,q,a,b,match?1:-1,match?q:5*tick((214-a)/5,14,36),1];
    });
    return [k===1,"v = "+q+" mm"+(k?" · u = "+d+" mm · m = "+n(-q/d):" · u = ?"),!k?"左側的尺標出箭尖高度。從框底往左拉，對照小孔兩側的斜率。":q===d?"箭的位置合適。檢查路徑是否穿孔、全程筆直，且剛好停在箭尖。":q>d?"像太高。看箭尖的光打在框底還是更下方，調整物距或板距。":"像太小。比較小孔兩側三角形的底邊，哪一邊太長？"];
  }else{
    u.archive?.("換上較長的箭頭，針孔鎖定。先估感光板距離，再從箭尖穿過小孔畫一條直線，讓光落在金框的下邊緣。","同一物點發出的光通過小孔後沿直線到達屏上。板距控制倍率，小孔高度改變整張影像的上下位置。",null);
    rail(284,211,110,(q-70)/110,11);
    u.drag("plate","感光板距離",p,211,x=>[y,5*tick((x-214)/5,14,36),0,0,0],"v = "+q+" mm");
    u.trace("ray","從箭尖穿孔畫到感光板",64,top,pts=>{
      const [a,b]=pts[pts.length-1],hit=u.trail(pts,214,y,16)&&pts.every(([x,z])=>Math.abs(z-top-(x-64)*(y-top)/150)<=19);
      return [y,q,a,b,hit&&Math.hypot(a-p,b-f(top))<19?1:-1];
    });
  }
  return [k===1&&f(top)===180,"m = "+n(-q/150)+" · Δy = "+n(f(top)-(u.final?180:135))+" mm",k<0?"紅虛線是你的預測。光在孔中不轉彎，延長到板上再放手。":"先看箭尾的光有沒有打在金框上緣，再推算箭尖的去向。"];
});

function wheelMix(s,u,ambient,c){
  const [r,g,t,mode,off,a,b,end]=s,counts=[a,b-a,end-b],out=counts.map((m,i)=>m/2+ambient[i]);
  const target=[4,2,2],win=out.every((v,i)=>v===target[i]);
  const pt=(j,R)=>[123+R*Math.sin(j*tau/12),118-R*Math.cos(j*tau/12)];
  const filter=["直通","半透","減綠"][mode],hue=[red,mint,blue];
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
    if(hi>lo)u.drag(["rg","gb","shade"][j],["紅綠分界","綠藍分界","藍光結束"][j],...h,(x,y)=>{
      if(Math.hypot(x-123,y-118)<23)return s;
      const k=Math.atan2(x-123,118-y)*12/tau;
      const stop=tick(k+12*Math.round(((lo+hi)/2-k)/12),lo,hi);
      return put(s,5+j,stop);
    });
  }
  R(242,8,230,59,bg,steel,5);
  W(357,24,"側燈"+" · "+filter+"   "+ratio(ambient),gold,14);
  for(let i=0;i<3;i++)R(254+i*77,42,62,15,[ink,dim,violet][i],mode===i?gold:steel,2);
  u.drag("sideGlass","側燈濾片",285+77*mode,50,x=>put(s,3,tick((x-285)/77,0,2)));
  for(const [j,color] of [out,target].entries()){
    const x=298+j*116;
    W(x,85,j?"色卡":"整圈平均",ink,14);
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
  return [win,filter+" · "+"配時"+" "+ratio(counts)+" · "+"黑格"+" "+(12-end)+" · "+"整圈平均"+" "+ratio(out),
    win?"換另一片濾片試試。只改一條分界，能再調出同一個整圈平均嗎？":
    !mode?"側燈本身的綠光就有 3。哪片濾片能讓側燈每一色都不超過目標？":
    end<12?"每格佔一圈的 1/12，燈亮時為 6。比較三色光量的總和，還能留幾格全黑？":
    "移動分界是在相鄰兩色之間借時間。每移一格，一色多 0.5，另一色少 0.5。"];
}
lab("rgb-color-mixing","舞台側燈的偏色",
 "轉盤每圈 12 格，感測器對整圈取平均。從頂端順時針排紅、綠、藍，剩下遮黑。選側燈濾片，轉動三條分界，讓舞台的 R、G、B 分別為 4、2、2。",
 "主燈每次只照一色，瞬時光量為 6，照一格對整圈平均就貢獻 0.5。轉動紅綠分界，紅多一格，綠就少一格。先從目標扣除側燈，再分配整圈的時間。",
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
    u.legacy("blackout","暫關主燈",()=>[r,g,t,mode,1-off],"tap");
    u.legacy("filter","轉動側燈濾輪",()=>[r,g,t,(mode+1)%3,off],"tap");
    u.legacy("mix","三色配光點",mix);
    u.legacy("total","三燈總光量",light);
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
  const filter=["直通","半透","減綠"][mode];
  if(u.final){
    R(270,7,183,35,steel,dim);
    W(359,25,(off?"OFF":"ON")+" · "+filter,ink,14);
    u.tap("blackout",off?"開啟主燈":"暫關主燈",292,25,()=>[r,g,t,mode,1-off]);
    u.tap("filter","轉動側燈濾輪",431,25,()=>[r,g,t,(mode+1)%3,off]);
  }else{
    W(310,24,"主燈",mint);W(412,24,"色卡",ink);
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
  W(358,209,off?"僅側燈":"Σ = "+t,off?gold:ink);
  u.drag("mix","三色配光點",x,y,mix);
  u.drag("total","三燈總光量",48+(t-2)*36,214,light);
  const reading="R:G:B = "+[r,g,b].join(" ∶ ")+" · Σ = "+(off?0:t)+" · "+s.map(v=>n(v)).join(" ∶ ");
  const hint=!mode?"先暫關主燈。只剩底光時，哪一色已經超過色卡？主燈能把多出的光扣掉嗎？":
    off?"左邊是側燈的貢獻。把右邊三個數各減去左邊的讀值，再開主燈填補。":
    "三角形決定比例，底下滑桿決定主燈總量。半透片讓每色減半，減綠片只讓綠光降至三分之一。";
  return [s.every((v,i)=>v===target[i]),reading,hint];
});

lab("fiber-optics","光纖的角度濾波器",
 "兩光筒相差 12°。讓青光導入右側金窗。把上方夾座拖到合適的包層，再沿該列對準橙光穿過包層外緣的位置。",
 "空氣中，入口角的正弦小於 √(n₁² − n₂²) 時，子午光線在側壁全反射。包層折射率太低會連雜光一起導入。圖中對未全反射的光只追蹤透射支線。",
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
  if(!current&&!u.final)u.archive?.("未知包層。轉動左桿，找出相差 2° 的最大導光角與最小漏光角。用右桿推估折射率，讓預估的接收角上限落在兩者之間。",null,
    "左桿每格 2°。接收角上限的正弦等於 √(1.50² − n₂²)。右桿只改估計值，不會換掉待測包層。");
  if(!u.final&&current){
    // Earlier recordings used one continuous beam and a moving estimate.
    // Only the original pose can enter that earlier bench.
    if(!last&&a===16&&!k){
      u.legacy("beam","轉動光筒微調螺桿",x=>{
        const i=10+2*tick((x-28)/19,0,10);
        return [i,0,guided(i,1.45)?i:0,guided(i,1.45)?28:Math.min(28,i),350];
      });
      u.legacy("coat","推估包層折射率",x=>[28,tick((x-270)/60,0,3),0,28,350]);
    }
    // The sample remains unknown. The movable comparison mask changes
    // the predicted critical position alone. Only a pulse tests the pair.
    const tested=a===last;
    const count=(i,v)=>Number(guided(i,v))+Number(guided(i+2,v));
    const outcome=q=>["兩束漏光","A 導光，B 漏光","兩束導光"][q];
    const forecast=count(a,candidate),seen=last?count(last,n2):null;
    const pair=i=>"A "+i+"° / B "+(i+2)+"°";
    const sx=78+48*(k%2),sy=186+34*(k>>1);
    u.drag("standard","選包層比對片",sx,sy,(x,h)=>{
      const j=x>=4&&x<=201&&h>=168&&h<=238?Number(x>=102)+2*Number(h>=203):k;
      return [a,j,g,l,s,0,last];
    },"n₂ ≈ "+candidate+" → "+n(cutoff,1)+"°");
    u.drag("pair","移動 A 束落點夾",spot(a),46,(x,h)=>[sight(x,h,28),k,g,l,s,0,last],pair(a));
    u.tap("flash","雙束試光",44,46,()=>{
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
    W(107,46,"試光",ink,16);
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
    W(251,189,"預測",blue,16);W(376,189,outcome(forecast),ink,16);
    W(251,219,"實測",mint,16);W(376,219,tested?outcome(seen):"—",tested?ink:dim,16);
    const result="n₂ ≈ "+candidate+" · 上限 "+n(cutoff,1)+"° · "+pair(a)+" · 預測 "+outcome(forecast)+
      " · 實測 "+(tested?outcome(seen):"—");
    const bounds=" · 最大導光角 "+(g?g+"°":"—")+" · 最小漏光角 "+(l?l+"°":"—");
    const clue=!tested?"":forecast<seen?" · 實際接收角較大，折射率估得太高。":
      forecast>seen?" · 實際接收角較小，折射率估得太低。":
      seen===2?" · 接收角上限還在兩束之上。":!seen?" · 接收角上限在兩束之下。":"";
    const retained=(!tested||seen!==1)&&fiberBounded(g,l,candidate);
    return [false,result+bounds+(retained?" · 已記下分界，下一段沿用最大導光角。":clue),""];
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
    u.drag("aim","移動青光落點夾",spot(a),154,(x,h)=>{
      const i=sight(x,h,30);
      return fitted?[i,k,g,l,s,1]:[i,k,g,l,s];
    },"i = "+a+"° / "+(a+12)+"°");
  }else{
    rail(28,205,190,(a-10)/20,10);W(u.final?54:123,u.final?95:181,(u.final?"":"i = ")+a+"°"+(u.final?" / "+(a+12)+"°":""),mint);
    W(28,228,"10°",dim,15);W(218,228,"30°",dim,15);
    u.drag("beam","轉動光筒微調螺桿",X(a),205,x=>{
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
    u.legacy("loss","包層監測頭",x=>[a,k,g,l,tick(x,128,391)]);
    u.legacy("coat","更換光纖包層",x=>[a,tick((x-270)/60,0,3),g,l,s]);
    // A cladding cassette and its index-matched absorber travel together.
    // A ray that reaches the far end inside the cladding misses the absorber.
    u.drag("sleeve","換包層並對準吸收片",s,at,(x,y)=>{
      if(y>95||x<87||x>438)return fitted?[a,k,g,l,s,1]:[a,k,g,l,s];
      return [a,tick((y-14)/20,0,3),g,l,tick(x,128,391),1];
    });
    W(359,204,"原樣 1.45 · "+g+"° 導 / "+l+"° 漏",ink,15);
    W(359,226,"現用 "+candidate+" · 上限 "+n(cutoff,1)+"°",blue,15);
    if(!current){
      const notch=i=>X(clip(i,10,30));
      L(notch(acceptance(1.45)),196,notch(acceptance(1.45)),202,ink,3);
      if(cutoff<=30)L(notch(cutoff),216,notch(cutoff),223,blue,3);
      else A(228,218,247,218,blue,2);
    }
  }else{
    for(const j of [0,1,2])groove(12+155*j,6,143,49);
    W(83,20,"最大導光角",mint,14);W(238,20,"最小漏光角",gold,14);
    W(83,40,g?g+"°":"—",mint);W(238,40,l+"°",gold);
    W(393,20,"預估上限",blue,14);W(393,40,n(cutoff,1)+"°",ink);
  }
  if(!u.final){
  rail(270,205,180,k/3,3);W(360,181,(u.final?"n₂ = ":"n₂ ≈ ")+candidate,blue);
  for(let j=0;j<4;j++)W(270+j*60,228,[1.48,1.45,1.41,1.36][j],dim,15);
  u.drag("coat",u.final?"更換光纖包層":"推估包層折射率",270+60*k,205,x=>[a,tick((x-270)/60,0,3),g,l,s]);
  }
  const result=!sig.ok?"訊號漏光":!u.final?"訊號導光":!hit?sig.end>160?"訊號偏下":"訊號偏上":"訊號入窗";
  return [hit&&caught,(!fitted&&caught?"舊版紀錄 · ":"")+"i = "+a+"° · "+result+(current&&!sig.ok&&!sig.exit?"，未達包層外緣":"")+" · "+(u.final?"現用 n₂ = "+candidate+" · θ = "+n(sig.theta,1)+"° / θc = "+n(crit,1)+"°":(g||"—")+"° … "+l+"° · n₂ ≈ "+candidate+" ⇒ "+n(cutoff,1)+"°")+(noise?noise.ok?" · 雜光導入":caught?" · 已截取雜光":" · 雜光漏出":""),
    current&&!sig.ok?"入口角愈大，第一落點愈靠近入口，側壁入射角反而愈小。把 θ 和 θc 比一比。":
    !sig.ok?"纖芯壁的入射角太小。減小光筒角度或降低包層折射率。":noise?.ok?
    "包層也把雜光留在纖芯。試著縮小接收角，觀察哪一束先漏出。":
    !hit?"青光穿過右端面還會折射。微調光筒，看看出射點落在金窗哪一側。":
    !noise?.exit?"橙光還沒到達上方外緣。改變包層或入射角，讓它在末端之前到達。":
    !caught?"橙光進入包層後會折射。沿選好的那一列移夾座，對準外緣的第二個橙點。":"青光進窗，橙光由接觸包層的吸收片接收。"];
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
    if(j&&F===0&&N===0&&rail===0)u.legacy("read","看近處書頁",()=>adapt(D,8,0,0,0),"tap");
  }
  if(join)L(69,95,166,95,ink,1,true);
  L(259,56,259,134,steel,3);
  for(let i=0;i<3;i++)C(259,56+39*i,3,dim);
  u.drag("carriage","移動眼球座",259,56+39*rail,(x,y)=>change(D,tick((y-56)/39,0,2),seen,F,N));
  for(const j of [0,1]){
    const x=j?282:92,num=j?8:6,value=j?add:F,step=2*(value+(j?0:3));
    const at=(i,d)=>{
      const a=rad(270*i/num-135);
      return [x+d*Math.sin(a),208-d*Math.cos(a)];
    };
    C(x,208,29,bg,dim);
    for(let i=0;i<=num;i++)L(...at(i,21),...at(i,27),i===step?gold:dim,2.2);
    L(x,208,...at(step,22),j?gold:blue,4);
    const label=j?"加光":"基底";
    W(x+75,198,label,ink,15);W(x+75,220,powerMark(value),j?gold:blue,16);
    u.drag(j?"addition":"baseRing",j?"轉加光環":"轉基底環",...at(step,24),(a,b)=>{
      if(Math.hypot(a-x,b-208)<8)return s;
      const i=tick((deg(Math.atan2(a-x,208-b))+135)*num/270,0,num);
      if(i===step)return s;
      return j?change(D,rail,seen&1,F,F+i/2):change(D,rail,0,-3+i/2,-3+i/2+add);
    });
  }
  const pass=!join&&D>=51.5&&D<=52.5&&seen===3;
  const f=join?[q(F),q(N)]:[q(rail?N:F)];
  const text=(join?"分界處":rail?"近用":"遠用")+" · p = "+n(2/h,2)+" m · q = "+f.map(v=>n(v,2)).join(" / ")+" mm · "+
    "基底"+" "+powerMark(F)+" · "+"加光"+" "+powerMark(add)+" · "+"合焦紀錄"+" "+[seen&1?"✓":"—",seen&2?"✓":"—"].join(" / ");
  return [pass,text,join?"眼球座停在分界。此處上下兩束光分別穿過兩區。移到黑板或書頁的位置，才會記錄單一焦點。":
    pass?"兩處都清楚。若改變眼睛的調節值，哪一個環可以原封不動？":
    D<51.5||D>52.5?"綠段是調節仍有餘裕的範圍。改動調節值後，要重新檢查兩個距離。":
    seen&1?"基底與眼睛調節不要動。比較兩個物距的倒數，差多少就用下半片補多少。":
    "先用基底環對準黑板。加光環只影響下半片，轉動時上面的合焦紀錄會保留。"];
}
lab("human-eye","雙焦鏡驗配台",
 "保持眼睛在綠色調節區。轉基底環同時改變上下兩區，轉加光環只改下區。上下移動眼球座，看清 2 m 黑板和 25 cm 書頁，兩次都要在同一調節值合焦。",
 "簡化眼球的視網膜距離為 20 mm。固定調節後，閱讀區要補上的屈光度取決於兩物距倒數的差。目標在 2 m 與 25 cm，所以加光度是 4 − 0.5 = 3.5 D。",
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
  W(267,y-29,join?"分界處":"q = "+n(q,2)+" mm",join?ink:color,14);
  groove(391,5,81,183);L(427,30,427,158,dim,3);ticks(427,30,427,158,4,13,2);
  if(u.final)L(427,62,427,126,mint,5);
  W(454,30,53,ink,14);W(454,158,51,ink,14);W(428,182,D+" D",blue,15);
  u.drag("muscle","眼睛調節桿",427,eyeY(D),(a,b)=>{
    const v=51+tick((158-b)/32,0,4)/2;
    const read=join?[v,h,D===v?seen:0,F,N]:adapt(v,h,u.final&&D!==v?0:seen,F,N);
    return trial?[...read,rail]:read;
  });
  if(trial){
    if(F===0&&N===0&&rail===0)for(const lens of [-2,-1.5,1.5,2]){
      u.legacy("plus"+lens,"輔助鏡"+" "+lens+" D",(a,b)=>
        adapt(D,h,seen,Math.hypot(a-145,b-56)<38?lens:0,Math.hypot(a-145,b-134)<38?lens:0));
    }
    return trialMount(s,u,adapt);
  }
  if(!u.final){
    R(8,133,141,9,steel,dim);ticks(17,142,137,142,8,9,2);
    R(obj-6,y-30,12,60,steel,gold);L(obj,y+30,obj,134,dim,5);
    W(85,48,"p = "+n(2/h,3)+" m",ink);
    W(85,166,"1/p = "+h/2+" D",blue);
    u.drag("chart","沿視標軌道量物距",obj,y,a=>adapt(D,1+tick((a-17)/15,0,8),seen,0,0));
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
      if(!active)u.tap(i?"read":"far",i?"看近處書頁":"看遠處黑板",41,Y,()=>adapt(D,i?8:1,seen,F,N));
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
      u.drag("plus"+v,"輔助鏡"+" "+v+" D",on?145:rack,v===F?56:v===N?134:212,(a,b)=>{
        const upper=Math.hypot(a-145,b-56)<38,lower=Math.hypot(a-145,b-134)<38;
        const f=upper?v:F===v?0:F,g=lower?v:N===v?0:N;
        return adapt(D,h,seen&((f===F?1:0)|(g===N?2:0)),f,g);
      });
    });
  }
  const comfort=D>=51.5&&D<=52.5;
  return [u.final&&comfort&&seen===3,"p = "+n(2/h,3)+" m · P = "+D+" + ("+m+") D · q = "+n(q,2)+" mm · "+(ok?"合焦":q>20?"成像偏後":"成像偏前"),
    !comfort?"綠段是調節仍有餘裕的範圍。改動調節值後，要重新檢查兩個距離。":ok?
    "綠燈表示已合焦。保持眼睛調節值，切換視線檢查另一格。已裝的鏡片可以拖回架上。":
    "像距要等於 20 mm。成像偏後需要增加屈光度，偏前則要減少。已裝的鏡片可以拖回架上。"];
});

// A slit camera maps crossing time to the horizontal coordinate. This
// is the centre line of the moving image, with no spoke or pedal motion.
function slitCamera([f,t,shot,pan,d,w],u){
  const speed=d/10,sec=w/speed,E=8*sec/f**2,mag=[speed/2,speed/2.4];
  const shape=mag.every(g=>Math.abs(g-1)<=.1+1e-9),good=Math.abs(E-1)<=.05+1e-9;
  const set=(f,d,w,k=0)=>[f,t,k,pan,d,w];
  u.legacy("iris","張開或收攏光圈葉片",(x,y)=>[fStop(x,y),t,0,0]);
  u.legacy("time","移動快門後簾",p=>[f,tick((p-206)/13,1,16)/2,0,0]);
  u.legacy("pan","拉回號碼尾影",x=>[f,t,0,2*tick(t-(x-330)/10,0,8)]);
  u.legacy("snap","拍照",()=>[f,t,1,0],"btn");
  u.drag("aperture","張開或收攏光圈葉片",105+212/f,98,(x,y)=>set(fStop(x,y),d,w));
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
  u.drag("spool","走片輪",...at(d,32),(x,y)=>{
    if(Math.hypot(x-266,y-185)<8)return [f,t,shot,pan,d,w];
    return set(f,tick(22+deg(Math.atan2(x-266,185-y))/13.5,12,32),w);
  });
  W(389,151,w+" px · "+n(sec)+" ms",ink,14);
  const edge=332+10*w;
  R(323,165,135,32,steel,dim);
  R(332,165,edge-332,32,gold);
  for(let j=0;j<=22;j++)L(332+5*j,165,332+5*j,j%2?170:174,bg);
  L(edge,159,edge,202,ink,3);
  u.drag("slit","改變狹縫寬度",edge,181,p=>set(f,d,tick((p-332)/5,2,22)/2));
  R(324,215,134,6,steel);
  R(386,212,10,12,mint);
  const pointer=391+clip(Math.log2(E)*68,-67,67);
  L(pointer,207,pointer,229,good?mint:gold,3.5);
  R(174,200,34,27,shot?mint:steel,ink,4);
  u.tap("develop","沖出照片",191,214,()=>set(f,d,w,1));
  return [!!shot&&shape&&good,(shot?"已沖印":"試看")+" · f/"+f+" · "+speed+" px/ms · "+w+" px · "+
    n(sec)+" ms · E = "+n(E,3)+"× · A/B "+mag.map(v=>n(v,3)).join(" / "),
    !shape?"灰色圈是原本的輪廓。兩車速度不同，想想要用哪個走片速度，才能讓兩車輪的寬度都只差一成以內。":
    !good?"走片越快，每點通過狹縫的時間越短。固定走片輪，改變狹縫寬度或光圈，把曝光指針移進綠帶。":
    !shot?"兩個輪廓都在範圍內，曝光也正確。按沖印鍵留一張底片。":"同一條底片上，一輛車的車輪略寬，另一輛略窄。哪輛車先後通過終點，要看底片上的時間位置。"];
}
function fStop(x,y){
  const r=Math.hypot(x-105,y-98);
  return [2.5,2.8,4,5.6,8,11].reduce((a,b)=>Math.abs(r-212/a)<Math.abs(r-212/b)?a:b);
}
lab("camera-exposure","終點攝影的變形車輪",
 "終點相機用同一條底片掃過兩輛車，影像速度為 2 和 2.4 px/ms。轉動走片輪，讓兩車的水平倍率都在 0.90 到 1.10 之間。調狹縫和光圈，曝光量在 1 倍的 ±5% 內，再沖出照片。",
 "終點相機固定在終點線，只拍一條窄縫。水平倍率是走片速度除以像速，底片一點的曝光時間是縫寬除以走片速度。輪胎橫向拉長表示走片較快，直向長度保持不變。",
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
    u.drag("iris","張開或收攏光圈葉片",105+radius,98,(p,q)=>[fStop(p,q),t,0,pan]);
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
  if(u.final)u.drag("pan","拉回號碼尾影",330+5*dx,39,x=>[f,t,0,2*tick(t-(x-330)/10,0,8)]);
  gauge(206,172,230,E/2,exposed?mint:gold);L(321,164,321,185,ink,2);
  const edge=206+26*t;
  R(183,195,23,32,steel,dim);R(206,195,26*t,32,gold);R(edge,195,453-edge,32,steel,dim);
  for(let i=0;i<=16;i++)L(206+13*i,195,206+13*i,i%2?200:205,bg);
  L(edge,190,edge,232,ink,3);
  u.drag("time","移動快門後簾",edge,211,p=>[f,tick((p-206)/13,1,16)/2,0,pan]);
  u.btn("snap","拍照",()=>[f,t,1,pan]);
  return [!!k&&exposed&&b<=2&&pan>=6&&pan<=10,"f/"+f+" · "+t+" ms · E = "+n(E)+"× · "+b+" px / "+pan+" px",
    pan<6||pan>10?"斜坡和欄杆在相機裡會往後移。讀數最後兩項依序為號碼與背景的拖影。移動尾影標記，讓背景位移進入目標範圍。":
    b>2?"背景位移保留不變。改變曝光時間，讓車手的實際位移接近追拍補償量。":
    !exposed?"號碼和背景的拖影已符合要求。只改光圈能改變曝光量，卻不會影響兩種位移。":"曝光和兩個拖影都符合要求。按快門留下照片。"];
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
  u.tap("polarity","更換前鏡",37,83,()=>put(s,0,-f));
  u.tap("turret","換後鏡焦距",x,y,()=>put(s,1,swap));
  u.drag("distance","移動後鏡架",x,169,p=>put(s,2,tick((p-37)/8,8,17)));
  u.drag("cross","微調十字座",252+16*w,190+16*v,(p,q)=>
    [f,g,d,z,lo,hi,tick((q-190)/8,-4,4)/2,tick((p-252)/8,-4,4)/2]);
  u.legacy("front","切換前鏡正負",()=>[-f,g,d,z,z,z],"tap");
  u.legacy("rear","轉換後鏡焦距",()=>[f,swap,d,z,z,z],"tap");
  u.legacy("mount","後鏡滑座",x=>{
    const a=tick((x-80)/10,6,22);
    return a===d?s.slice(0,6):[f,g,a,z,z,z];
  });
  u.legacyTrace("screen","滑動光屏比束寬",80+10*z,190,points=>{
    const scan=points.map(([p])=>tick((p-80)/10,26,36));
    return [f,g,d,scan.at(-1),Math.min(lo,...scan),Math.max(hi,...scan)];
  });
  return [pass,"f₁ / f₂ = "+f+" / "+g+" cm · d = "+d+" cm · "+"高度"+" "+(-v)+" mm · "+"深度"+" "+w+" mm · "+
    "偏差"+" "+n(miss(25))+" / "+n(miss(35))+" mm",pass?"兩靶都符合。若只移動十字座，哪個量會保持不變？":
    H(25)<0?"兩個記號上下顛倒。哪一片鏡讓光線在中途交叉了？":
    Math.abs(H(25)-3)+Math.abs(H(35)-3)>1e-7?"先比較兩靶的光點間距。間距在變，先調鏡距。兩靶都太寬或都太窄，再試另一片後鏡。":
    "光點的相對位置已正確。右邊兩幅是靶面正視圖，讓十字座朝白色標記的方向移動，觀察哪一面移動得多。"];
}
lab("lens-combination","不翻面的擴束器",
 "兩片透明靶在 25、35 cm。換前後鏡、拖鏡座，讓光束放大三倍，▲ 仍在 ● 上方。移動十字座微調後鏡的高低和深度，讓兩靶上的四個光點都落在同形標記內，偏差不超過 0.15 mm。",
 "凹透鏡和凸透鏡的焦點重合時，兩條邊線出射後平行，次序也不變。把後鏡沿鏡面平移，兩條邊線會一起轉向。近靶符合，遠靶也符合，才能確認寬度和方向。",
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
    u.tap("front","切換前鏡正負",80,105,()=>change(-f,g,d));
    u.tap("rear","轉換後鏡焦距",x,105,()=>change(f,g===20?10:g+5,d));
  }
  u.drag("mount","後鏡滑座",x,190,p=>change(f,g,tick((p-80)/10,6,22)));
  u.trace("screen","滑動光屏比束寬",s,190,points=>{
    const scan=points.map(([p])=>tick((p-80)/10,26,36));
    return [f,g,d,scan.at(-1),Math.min(lo,...scan),Math.max(hi,...scan)];
  });
  const reading=t=>(Math.abs(H(t))<1e-8?"▲=●":H(t)>0?"▲/●":"●/▲")+" "+n(Math.abs(H(t)))+"×";
  return [parallel&&Math.abs(q-3)<1e-8&&span>=8,
    "f₁ / f₂ = "+f+" / "+g+" cm · d = "+d+" cm · z = "+z+" cm · Δz = "+span+" cm · "+reading(lo)+(hi===lo?"":" → "+reading(hi)),
    !parallel?"出射線仍有斜度。移動光屏，比較近、遠兩處光點的間距與次序。":q<0?"找出兩條邊線交叉的位置。哪種前鏡能避免交叉？":q!==3?"比較前後鏡焦距的絕對值與束寬倍率。":"換鏡或改鏡距會清除舊讀數。沿藍色刻度掃過至少 8 cm。"];
});

lab("photometry-inverse-square","一燈照兩張圖",
 "沿吊線掃過左畫比剛才暗的低處，停在左畫最亮的刻度。再轉動右畫架，讓畫面中央的法線穿過燈罩，觀察兩畫的照度差。",
 "水平畫面接收到的光要乘上入射角的餘弦。右畫的中心不動，轉到正對光源就能把角度效應和距離效應分開看。",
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
    u.trace("scan","沿吊線量左畫照度",175,y,pts=>{
      const onRail=([x,y])=>Math.abs(x-175)<=48&&y>=8&&y<=211;
      if(!onRail(pts.at(-1)))return [a,h,lo,hi,tilt];
      const z=pts.filter(onRail).map(([x,y])=>tick((200-y)/5,3,35)/10);
      return [0,z.at(-1),Math.min(lo,...z),Math.max(hi,...z),tilt];
    });
    u.drag("easel","轉動右畫架",X,Y,(x,y)=>{
      const d=Math.hypot(x-250,y-200);
      if(d<27||d>98||x<237||y>220)return [a,h,lo,hi,tilt];
      return [0,h,lo,hi,5*tick(deg(Math.atan2(200-y,x-250))/5,0,16)];
    },tilt+"°");
    return [low&&peak&&aim,"h = "+h+" m · "+tilt+"° · E = "+n(E,2)+", "+n(F,2)+" lx",!low?"圖上的橫虛線是先前的照度。繼續降低燈，試著在峰頂另一側量到更暗的位置。":!peak?"先看左畫。回到曲線峰頂附近，比較上下一格的照度。":"沿弧線轉動右畫。虛線垂直於畫面，和入射光重合時，右畫中心的照度如何變化？"];
  }
  if(u.final)u.archive?.("水平位置已鎖定。沿吊線掃描高度，量到比剛才還暗的低處，並把燈留在兩幅畫同時最亮的刻度。右邊記下掃過的照度。","照度除了與距離平方成反比，還要乘入射角的餘弦。對稱放置才能讓兩張畫的角度及距離相等。",null);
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
    u.trace("lamp","沿吊線量照度",x,y,pts=>{
      const z=pts.map(([x,y])=>tick((200-y)/5,3,35)/10);
      return [0,z.at(-1),Math.min(lo,...z),Math.max(hi,...z)];
    });
  }else{
    const position=(p,q)=>[tick((p-175)/25,-5,5)/2,tick((200-q)/5,3,35)/10,lo,hi];
    u.drag("position","吊燈位置",x,y,(p,q)=>[...position(p,q),0],a+" / "+h+" m");
    u.legacy("lamp","吊燈位置",position);
  }
  return [!a&&lo<=.5&&h===1.1,"x = "+a+" m · h = "+h+" m · E = "+E.map(v=>n(v,2)).join(", ")+" lx",lo>.5?"繼續下降到照度低於原來的 64 lx，觀察曲線走向。":"在曲線峰頂附近比較相鄰 0.1 m 刻度的讀值。"];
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
  u.trace("swing","擺動入射光筒",...point,path=>{
    const sweep=path.filter(([x,y])=>x<111&&y>=70).map(([x,y])=>tick(30+deg(Math.atan2(y-source(32,0)[1],143-x)),32,68));
    if(!sweep.length)return s;
    return [...s.slice(0,9),sweep.at(-1),Math.min(lo,...sweep),Math.max(hi,...sweep),s[12],s[13]];
  });
  for(const {j,swept,d,zero,setting,beam,level,wire,trace} of channels){
    const x=336+92*j,c=j?violet:gold;
    P(beam,c,2.5);
    C(...beam[1],3,c);
    W(78+j*126,191,(j?"紫光":"黃光")+" "+n(d,2)+"°",c,15);
    W(78+j*126,216,swept?"已折返":"尚未折返",swept?mint:dim,14);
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
    u.drag(j?"violetWire":"goldWire",j?"紫光讀數線":"黃光讀數線",x+28,wire,(p,q)=>put(s,12+j,zero+tick((201-q)/5,0,30)));
  }
  const done=channels.every(c=>c.ok),count=channels.filter(c=>c.swept).length;
  return [done,"i = "+i+"° · "+lo+"–"+hi+"° · "+"讀數線"+" "+s[12]/10+"° / "+s[13]/10+"° · n = "+
    channels.map(c=>n(c.measured,3)).join(" / ")+" · Δn = "+n(channels[1].measured-channels[0].measured,3),
    done?"兩個最小偏向角都已讀出。輕擺光筒，哪條譜線先改變移動方向？":
    count===0?"擺動左邊的光筒，觀察兩個窗內的亮線。讀數先減小再增加，才能找到折返。留下的細線是掃過的範圍。":
    count===1?"一條譜線先折返了。沿同一方向繼續擺動，讓另一條也離開最低點。兩側都要留下一段軌跡。":
    "兩個窗使用不同的角度範圍。讓兩支白色讀數線分別貼住彩色軌跡的最低處，不必跟著亮線移動。"];
}
lab("prism-spectrometer","分光儀的折返點",
 "擺動入射光筒，讓黃、紫兩條譜線都折返。兩端的偏向角要各比最低點多 0.25° 以上。移動兩支讀數線對準各自的最低點，誤差都在 0.06° 內。",
 "稜鏡頂角是 60°。入射角與出射角相等時，偏向角達到最小值。分別用 n = 2 sin[(60° + δmin)/2] 換算兩色的折射率，再相減。兩色在不同的入射角折返。",
 [42,1,0,0,42,42,0,0,0],[["swing",33,117],["goldWire",364,131],["violetWire",456,141]],(s,u)=>{
  const [i,g,a,b,lo,hi,uv,v,seen]=s;
  const glass=uv?1.54:1.5,ref=1.42+g*.04+uv*v*.02,lineColor=uv?violet:gold;
  const emerge=j=>deg(Math.asin(glass*Math.sin(rad(60)-Math.asin(Math.sin(rad(j))/glass))));
  if(s.length>9){
    u.legacy("color","切換紫光",()=>[i,g,a,b,i,i,1-uv,v,seen],"tap");
    u.legacy("incidence","轉動入射臂",x=>set(32+2*tick((x-30)/15,0,18),g,v));
    u.legacy("scale","望遠鏡折射率尺",x=>set(i,tick((x-331)/30,0,4),v));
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
    u.tap("color",uv?"換回黃光":"切換紫光",p,q,()=>[i,g,a,b,i,i,1-uv,v,seen]);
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
  u.drag("incidence","轉動入射臂",30+(i-32)*7.5,203,x=>{
    return set(32+2*tick((x-30)/15,0,18),g,v);
  });
  if(!u.final){
    W(392,209,"α = 40°",blue);
  }else{
    const k=uv?v:g;
    rail(331,203,120,k/4,4);W(391,227,uv?"Δn = "+n(.02*v):"n = "+n(ref),lineColor);
    u.drag("scale",uv?"望遠鏡差值尺":"望遠鏡折射率尺",331+30*k,203,x=>{
      const s=tick((x-331)/30,0,4);
      return set(i,uv?g:s,uv?s:v);
    });
  }
  return [seen===3,(uv?"紫光 ":"黃光 ")+"i = "+i+"° · e = "+n(e,1)+"° · δ = "+n(d,2)+"° · α = "+n(alpha,2)+"°"+(u.final?(uv?" · Δn = "+n(.02*v):" · n = "+n(ref)):""),
    uv&&!(seen&1)?"紫光的差值尺以黃光為基準，請先切回黃光，找到折返點並對準譜線。":
    !uv&&seen&1?"黃光已記錄，點左邊光筒。紫光的折返點可能在另一格，差值尺從剛才的 n 算起。":
    Math.abs(i-e)>2?"先固定望遠鏡，觀察目鏡中的譜線。它移動到最高處又折返時，兩面光線與法線的夾角接近相等。":
    "保持入射臂不動。右桿改變望遠鏡瞄準的偏向角 α。譜線在綠帶下方時，試著增大 α。"];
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
  R(204,204,263,21,bg,steel);W(339,215,"移筆槽",dim,14);
  C(sx,sy,6,bg,ink,2);
  u.drag("rim","拉動波帶片外緣",86,96-R0(q),(x,y)=>put(s,5,tick(4*(Math.max(0,96-y)/28)**2/5,2,6)));
  u.trace("stylus","畫相位剖面",sx,sy,path=>{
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
  u.legacy("zone","設定第一環半徑的平方",x=>[d,l,h,a,b,tick(2+(x-30)/40,2,6),...p]);
  u.legacyTrace("plate","掃過正負鍵調整四分之一波",329,118,pts=>
    [d,l,h,a,b,q,...p.map((v,i)=>(v+4+Number(u.trail(pts,375,38+40*i,17))-Number(u.trail(pts,283,38+40*i,17)))%4)]);
  return [I>24.999,"λ = 500 nm · z = "+z+" m · r₁² = "+n(q/4)+" mm² · "+p.join(" ")+" × λ/4 · I/I₁ = "+n(I),
    q!==4?"先把波長與距離換成毫米，算出第一環所需的面積參數 r₁²。箭頭的長度也會變。":
    I>24.999?"同時把五環的相位各移一階，哪一支箭頭會變短？合成光強會跟著變嗎？":
    "在每欄中央畫出高度。往上一階，箭頭逆時針轉 90°。沿下方空白槽移筆，可以跳過不想改動的環。"];
}
lab("fresnel-diffraction","軸上暗點與五環波帶片",
 "把五環波帶片放在較近的暗點。拉動外緣，用 r₁² = λz 設定環帶。拖筆畫出五環的相位剖面，每階相差 ¼ 波。讓五支箭頭同向，光強達到單帶的 25 倍。",
 "半波帶的邊界滿足 rₘ² ≈ mλz。每帶的光程差跨越半個波長，鄰帶原本反相。調相後五帶等振幅同向相加，強度變成 5² 倍，絕對方向無關。",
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
    R(x-14,86,28,12,steel,gold);u.drag("sensor","沿光軸移動探頭",x,51,X1=>{const j=tick((X1-28)/15,8,28);return [j,Math.min(j,lo),Math.max(j,hi),a,b,q,...p]});
    W(91,18,"λ = 500 nm",ink,14);W(91,78,"a = 2 mm",ink,14);
    groove(10,112,112,121);lamp(29,136,dark?mint:dim);
    W(78,136,"記暗點",gold);u.tap("log","標記這個暗點",29,136,()=>[d,lo,hi,dark&&d<15?d:a,dark&&d>=15?d:b,q,...p]);
    for(let j=0;j<2;j++){
      const v=j?b:a;
      R(23,159+32*j,87,25,steel);W(66,171+32*j,v?v/5+" m":"—",v?mint:dim);
    }
    for(let j=10;j<=25;j+=5){L(X(j),121,X(j),208,steel,1,true);W(X(j),223,j/5,ink,15)}
    L(148,119,148,208,dim);L(148,208,450,208,dim);W(137,124,1,dim,14);W(137,205,0,dim,14);W(439,223,"z / m",ink,14);
    if(hi>lo)line(90,v=>{const j=lo+v*(hi-lo);return [X(j),208-84*light(j)]},mint,2.5);
    for(const j of [a,b])if(j)L(X(j),113,X(j),209,gold,2,true);
    C(x,208-84*I,5,gold,bg);
    return [false,"z = "+z+" m · I/I₁ = "+n(I,3)+" · "+(dark?"可記暗點":"光強偏高"),""];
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
  rail(30,203,160,(q-2)/4,4);u.drag("zone","設定第一環半徑的平方",30+40*(q-2),203,x=>[d,lo,hi,a,b,tick(2+(x-30)/40,2,6),...p]);
  W(110,227,"r₁² = "+n(q/4)+" mm²",gold);
  L(329,26,329,211,dim,1,true);C(329,118,13,violet);
  u.trace("plate","掃過正負鍵調整四分之一波",329,118,pts=>{
    const next=p.map((v,i)=>{const y=38+40*i;return (v+4+Number(u.trail(pts,375,y,17))-Number(u.trail(pts,283,y,17)))%4});
    return [d,lo,hi,a,b,q,...next];
  });
  return [I>24.999,"λ = 500 nm · z = "+z+" m · r₁² = "+n(q/4)+" mm² · I/I₁ = "+n(I),q!==4?
    "先把波長與距離換成毫米，算出第一環所需的面積參數 r₁²。箭頭的長度也會變。":
    "每次滑過 ＋ 使箭頭逆時針轉 90°，− 則順時針。同一筆可掃多列，每鍵只算一次。"];
});

lab("lens-focal-measurement","鏡面回光測焦距",
 "紫點模擬舊光源的回光。移動點光源讓金線與綠線重合，從剛才最遠處往回推鏡。紫點偏移量要減半（±0.2 cm），金綠線要全程重合。",
 "原光源離透鏡 10 cm，回光偏移量和鏡距成正比。光源移到前焦點，出射光變平行，鏡距改變也能沿原路返回。",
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
  W(116,u.final?16:22,inside?"Δ = "+n(b/8)+" cm":"回光超出口徑",inside?gold:red,17);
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
    u.drag("slit","調整成對光孔",79,98-7*(aperture-31),(_,y)=>[p,d,lo,hi,31+tick((98-y)/7,0,6)]);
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
    u.legacy("pin","點光源",v=>keep([tick((260-v)/8,9,27),d,d,d]));
    u.drag("focus","點光源",x,112,v=>[tick((260-v)/8,9,27),d,d,d,aperture,1]);
    u.trace("mirror","推鏡檢查整段回光",h,112,pts=>{
      const q=pts.map(([x])=>tick((x-260)/8,6,22));
      return keep([p,q.at(-1),Math.min(lo,...q),Math.max(hi,...q)]);
    });
  }else u.drag("mirror","平面鏡位置",h,112,x=>keep([p,tick((x-260)/8,6,22),lo,hi]));
  const aligned=Math.abs(a)<1e-6,half=Math.abs(reference-initial/2)<=1.6;
  return [hi>=far&&aligned&&(compare?half:lo<=8&&d<=8),
     (u.final&&aligned&&!compare?"舊版紀錄 · ":"")+"p = "+p+" cm · d = "+d+" cm · h = "+n(aperture/8,3)+" cm"+
     (u.final?" · d₁ = "+far+" cm · δ = "+n(reference/8)+" / "+n(initial/8)+" cm":"")+" · "+(inside?"Δ = "+n(b/8)+" cm":"回光超出口徑，無法讀取 Δ"),
    !inside?"回光越過透鏡邊緣。拉開光源和透鏡，或縮短鏡距，觀察光點何時重現。":
    !aligned?"金點是回光打在透鏡上的位置。移動光源讓金點和綠線重合。":
    hi<far?"換光源後要重新檢查。先把鏡推回藍色的遠端刻度。":
    "δ 前後兩數是舊光源在目前和最遠位置的偏移量。金點不再移動時，紫點為什麼還會移動？"];
});

lab("apparent-depth","硬幣的視差反轉",
 "把比對針移到小角度估算線上方，固定針深。存下一個角度的光點順序，再移動觀察孔一檔（5°），讓左右延長線在針尖高度的光點交換位置。",
 "斜視時，視深等於實深乘以水中角的正切，再除以空氣角的正切。兩次光點順序相反，表示中間某個角度的虛像恰在針尖。硬幣本身從未移動。",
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
    u.tap("capture","保留光點順序",331,180,()=>keep([i,d,i]));
    u.drag("view","拉開觀察點",eye(i),20,p=>{
      let j=5;
      while(j<35&&(eye(j)+eye(j+5))/2<p)j+=5;
      return keep([j,d,held]);
    },i+"°");
  }else{
    W(365,116,"n = 4/3",blue);
    W(365,141,"h = "+h+" cm",ink,15);
    for(const y of [158,178,198])L(263,y,279,y,dim,2);
    u.drag("tray","升降硬幣托座",240,base,(_,y)=>{
      const next=8+2*tick((y-158)/20,0,2);
      return next===h?keep([i,d,held]):[i,d,0,next];
    },h+" cm");
  }
  u.drag("pin","比對針",180,z,(x,b)=>{
    const depth=tick((b-78)/5,6,24)/2;
    return keep([i,depth,depth===d?held:0]);
  },d+" cm");
  const pair=Math.abs(i-held)===5&&live*past<0;
  return [held>0&&d<.75*h&&pair,
     "h = "+h+" cm · y = "+d+" cm · R − L = "+(held?held+"° "+offset(past)+" → ":"")+i+"° "+offset(live)+" cm",
    d>=.75*h?"圓點來自左孔，方點來自右孔。先讓針尖比虛線淺一點。":
    !held?"看右表的光點順序與 R − L。接近零時存下順序，換眼位後比較實心和空心兩排。移針會清除紀錄。":
    pair?"固定同一針深，只差一檔就換邊。哪個角度的虛像較深？":
    live*past<0?"已經換邊。再縮小兩次觀察的角度差，直到只差一檔。":
    "若 R − L 仍同號，繼續找零點，再保留較近的讀數。從頭到尾都沒換邊時，把針移回虛線附近。"];
});

lab("plane-mirror","走廊裡的反射信號",
 "接收器移近牆面了。先移動短鏡，再從左側發射器畫出經鏡面到接收器的折線。實際落點要在內圈。灰色圓環標示原來的位置。",
 "把接收器對稱到鏡面後方，與發射器連成直線，穿過鏡面的點就同時滿足入射角等於反射角。",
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
    u.drag("glass","移動鏡片",x,25,p=>[tick(p,86,391),a,0]);
    u.trace("bounce","畫反射光路",66,191,pts=>{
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
    u.legacy("aim","發射準星",p=>[x,5*tick(p/5,22,73),k]);
    u.drag("turn","旋轉發射臂",...point(theta),(p,q)=>{
      if(Math.hypot(p-66,q-191)<32)return [x,a,k];
      const i=tick((Math.atan2(p-66,191-q)-centre)/unit,-9,3);
      return [x,i===0?240:66+112*Math.tan(centre+unit*i),k];
    });
  }
  return [k===1&&hit&&Math.abs(b-414)<=12,"x = "+x+" · x₀ = "+n(a,1)+" · i = "+n(deg(Math.atan((a-66)/112)),1)+"° · Δx = "+(hit?n(b-414,1):"—"),
    !hit?"準星要落在藍色鏡片上。":k<0?"手勢需在鏡面轉折，末端到達接收器。綠線顯示依反射定律的實際光路。":"比較兩端到牆面的距離。反射點還在兩端的正中間嗎？"];
});

lab("brewster-angle","消除反光，保留顯示",
 "鎖定入射角。沿右圓盤轉檢偏鏡，讓眩光低於入射光的 0.02%。沿用剛才的顯示光偏振，調左下半波片，讓通過的顯示光達 90% 以上。",
 "布魯斯特角附近，自然光的反射以 s 偏振為主。檢偏鏡可以擋下反光，卻也會截去方向不合的顯示光。半波片把偏振方向對快軸鏡射，轉動快軸一度會讓偏振方向轉兩度。",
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
    u.drag("panel","選擇顯示器偏振軸",58+dx,194+dy,(x,y)=>{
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
  u.trace("polar","沿圓盤轉動檢偏鏡",397+49*m,79+49*h,pts=>{
    if(u.trail(pts,397,79,23)||pts.some(([x,y])=>Math.hypot(x-397,y-79)>76))return keep([a,k,1,b]);
    const [x,y]=pts.at(-1);
    return keep([a,10*Math.round(deg(Math.atan2(y-79,x-397))/10),0,b]);
  });
  rail(26,208,143,b/165,11);W(98,179,"λ/2   β = "+b+"°",gold);
  u.drag("plate","調整半波片快軸",26+13*b/15,208,x=>keep([a,k,0,15*tick((x-26)/13,0,11)]));
  W(375,168,"G  "+n(glare*100,3)+"%",blue);gauge(306,180,138,glare/.08,blue);
  W(375,204,"D  "+n(display*100,1)+"%",violet);gauge(306,218,138,display,violet);
  W(71,133,"D₀ "+source+"°",violet,16);
  return [!miss&&glare<.0002&&display>=.9,"D₀ = "+source+"° · α = "+n(deg(Math.acos(Math.abs(m))),0)+"° · β = "+b+"° · G = "+n(100*glare,4)+"% · D = "+n(100*display,1)+"%",
    miss?"沿檢偏鏡邊緣轉，別穿過圓心。":glare>=.0002?
    "自然光的反射在這個角度以 s 分量為主。圓盤紫線是檢偏鏡的透光軸，金線是顯示光出半波片時的偏振。":
    "快軸轉到 β，顯示光就轉到 2β − D₀。D₀ 是先前的偏振角。讓金線盡量平行紫線。"];
});

// Investigations test intermediate physical conditions; controls are never prescribed.
const {inquire}=kit.studio;
inquire("spring",
  ["試驗重車。保留 4 kg 台車，調整彈簧，讓它解鎖後以 1 m/s 通過中央。記下這次消耗的彈性能。",
   "彈簧要提供足夠的動能。彈簧常數 100 N/m。每次拉車後要重新測速。",
   [["pull",390,91],["letgo"]],([m,x,f])=>m===4&&x===20&&!!f,([m,x])=>[m,x,0]]);
inquire("pendulum",
  ["沿左側節拍輪順時針轉動，每格推進 ¼ T。過中央光閘時打卡，收集只差半週期的兩張票，比較箭頭。",
   "循藍箭頭把金點帶到下一格，可以連轉多格。兩張票的位置相同時，方向也一樣嗎？",
   [["wind",123,87],["stamp"],["wind",75,135,27,87],["stamp"]],([k,a,b])=>a>=0&&b-a===2,([k])=>[k,-1,-1]]);
inquire("shm-energy",
  ["在半徑 5 的等能圓上，選擇一個正往中央移動的滑塊。讓動能占 36% 或 64%，可以從左邊或右邊出發。",
   "用速度的平方看比例，再比較位置和速度的正負。兩者同號時，滑塊離中央越來越近嗎？",
   [["state",101,44]],([x,v])=>x*v<0&&(Math.abs(v)===3||Math.abs(v)===4)&&x*x+v*v===25,([x,v])=>[x,v,0,0,0]]);
inquire("damped-oscillation",
  ["初始振幅 16 cm，制動一輪減半。讓第二輪後振幅降至 4 cm，維持到第四輪。拖左圖的角，以第二輪振幅為邊長畫正方形。",
   "左圖每格邊長 4 cm。把塗色面積和整張方格紙的面積相比，會得到第二輪的剩餘能量比例。",
   [["brake0"],["brake1"],["square",59,151]],([a,b,c,d,r,w,z])=>a+b===2&&c+d===0&&r===1&&w===z,s=>s],
  ["終點仍要 4 cm，第二輪後振幅要是終點的兩倍。重新預測第二輪剩餘能量的百分比。",
   "分別看前後兩段的倍率，每段都要有變化。",
   [["brake0"],["brake3"],["square",93,117]],([a,b,c,d,r,w,z])=>a+b===1&&c+d===1&&r===4&&w===z,s=>s]);
inquire("resonance",
  ["向右為正。先在最低點橫推座板，折返時把下方的推手裝到弧軌。兩次推力的合衝量除以質量要水平向左或向右 2 m/s，且底部速率回到 2 m/s。",
   "推手上的數字是沿切線的速度變化量，單位為 m/s。上排是推前，下排是推後。J₂ 是第二推的衝量。ΣJ 只加兩次推力的衝量，向右、向上為正。",
   [["launch",315,129],["ahead1",240,161]],s=>s[6]?swingReturn(s[3],s[4],s[5]).met:s[0]===2&&s[1]===2&&Math.abs(s[2])===2,
   s=>[0,s[6]&&s[2]<0?-2:2,0,0,0,0]]);
inquire("coupled-oscillators",
  ["拖左車帶動兩台等重的車，可點上方機構切換連動方式。同步釋放後，讓質心全行程達 2 到 6 cm（含兩端），中央彈簧始終保持原長。",
   "圓點表示當下的位置，釋放後橫條才顯示全行程。比較兩車同向或反向移動時，左尺 CM 和右尺 ΔL 哪一支會停在零？",
   [["tow",180,109],["release"]],([a,g,f,b,edition])=>!!f&&!g&&a===b&&(edition===1?a===3:Math.abs(a)>=1&&Math.abs(a)<=3),
   ([a,g,f,b,edition])=>edition?[a,0,0,a,edition]:[a,0,0,a]]);
inquire("physical-pendulum",
  ["正掛和反掛各測五週期，調刀口讓兩個平均週期都小於 1.80 s。這一步允許等距。",
   "金色刀口是當前支點，點方框翻面。刀口不一定越靠近質心就越快。",
   [["pivot0",140,93],["pivot1",340,93],["time"],["turn"],["time"]],([a,b,k,m])=>m===3&&[a,b].every(d=>tau*Math.sqrt((d+1600/d)/980)<1.8)]);
inquire("torsion-pendulum",
  ["先用 κ = 0.015 N·m/rad 的扭絲。移動配重，使質心在軸上且轉動慣量小於 0.020 kg·m²，留意週期。忽略盤重。",
   "兩邊要有相同的質量乘力臂。先找平衡，再等比例內縮。",
   [["r0",210,116],["r1",300,116]],([a,b,k])=>!k&&b===2*a&&2*a*a+b*b<200,
   ([a,b,k])=>[a,b,k,36,0,0,1]]);
inquire("resonance-phase-lag",
  ["藍線是位移，金線是驅動力。把力調到超前位移 ¼ T。在位移最大的起點取樣，檢查此時的力。",
   "目標向量必須垂直於位移且位在上半平面。",
   [["phase",116,33],["sample0"]],([p,m])=>p===90&&!!(m&1)]);
inquire("pendulum-measure-g",
  ["球心藏在罩裡。讓同一顆球小角度擺動，選兩個不同繩長，各用光閘計十個週期。轉錶圈標出兩筆 T² 相差多少，取到 0.1 s²。",
   "下方滑座改變繩長。光閘計十次完整往返，先除以十才是 T。算出兩個 T²，再用較大的減較小的。",
   [["clock"],["reel",336,213],["clock"],["span",162,42]],
   ([l,a,t1,b,t2,c,test,ok,span])=>a!==b&&ringFits(t1,t2,span),
   ([l,a,t1,b,t2,c,test,ok,span])=>[40,a,t1,b,t2,0,0,0,span]]);
inquire("spring-measure-k",
  ["沿上軌加載再退到 0 N，每輪自動換同批新彈簧。找到卸載後能回零的最大整數載重，與下一級比較，再用下軌標出這個上限。",
   "上方的點記錄最大伸長，下方的短線記錄卸載後的伸長。要量到回零與不回零的相鄰兩級。可以分兩次拖動完成一輪。",
   [["cycle",348,39,220,39],["cycle",380,39,220,39],["safe",348,213]],([f,p,m,b])=>!f&&b===4&&(m&48)===48,s=>s]);
inquire("buoyancy",
  ["淡水中兩浮筒各重 2 kg。上下拖兩邊的裝貨桿，讓總排水量為 16 L，兩側排水量相差 4 L。比較水線位置。",
   "每多裝 1 kg，就多排開 1 L 水。左右截面積不同，相同的水量會對應不同的吃水深度。",
   [["left",27,69],["right",453,121]],([a,b])=>a+b===12&&Math.abs(a-b)===4,s=>s]);
inquire("spring-scale-buoyancy",
  ["400 mL 方塊先只浸入一半。收集恰好 200 mL 的水並秤水重，讓彈簧秤的拉力為 6 N。",
   "溢出的水不會自動流回。若浸太深，請退回上一步再降下。",
   [["block",133,93],["catchCup"]],([d,a,v,f])=>d===40&&v===20&&!!f,
   s=>s.length>4?[40,8,20,0,0,20]:[0,0,0,0]]);
inquire("bernoulli",
  ["等高水管忽略損失。寬段流速 2 m/s，縮口面積減半。拖動兩條管，接到不同截面的迎流口 p₀，比較停滯壓力。",
   "迎流口在管內。兩次接線要選不同位置，不能把兩端短接在同一口。",
   [["lead0",89,162],["lead1",329,162]],([a,b])=>a+b===2&&a*b===0,s=>s],
  ["改接兩個側孔，量靜壓差。記下正端在哪一段，以及讀值的正負。",
   "側孔貼近管壁。對調正負兩端，水流方向也會改變嗎？",
   [["lead0",145,106],["lead1",404,134]],([a,b])=>a+b===4&&a*b===3,s=>s]);
inquire("gas",
  ["兩室等體積、同種氣體。點中央閘門，帶著靠近開口的粒子穿過去。關閘時讓兩邊都維持 300 K，左壓恰為右壓一半。",
   "手動分選粒子，先讓兩室的速度箭頭等長。每送過一顆，兩室的粒子數都會改變。",
   [["gate"],["crossR",284,75],["crossR",284,75],["gate"]],([m,T,g])=>!g&&T===300&&2*m===12-m,s=>s]);
inquire("gas-laws",
  ["把 4 L、100 kPa 的氣體等溫壓縮。在圖上用金圈選 1 到 2 L 間任一刻度，並預測該體積下的壓力，誤差不超過 10 kPa。",
   "金圈左右改變體積、上下改變預測壓力，綠點是氣缸實測。溫度不變，壓力和體積的乘積會怎樣？",
   [["forecast",164,168]],([v,T,a,p0,cell,guess])=>T===300&&(cell==null?v===1:v>=1&&v<=2&&Math.abs(400/v-guess)<=10),s=>s]);
inquire("heat",
  ["每個砝碼代表熱容量 C，每格代表 1 K。拖下排改變 S 的塊數，再移支點使天平平衡。導熱片會自動接通，讓 A 和 S 的末溫落在 28～30°C。",
   "熱量等於熱容量乘上溫度變化量。兩段臂長分別代表 A 降幾度、S 升幾度。下沉的那一側要加長還是縮短？",
   [["pack",273,208],["hingeQ",330,132]],([r,a,b,T])=>T>=28&&T<=30,()=>[1,60,100,20,20,0]],
  ["換成等熱容量的 A、B 和 S。試比較同時貼合和分次接觸，設法讓 S 超過 60°C。",
   "將左右暖石分次拖到 S，也可以按下 A + B 做對照。移開的石頭不再跟著 S 升溫。",
   [["contact0",240,73],["contact1",240,73]],([r,a,b,T])=>T>60,(s,prior)=>[prior[0][0],60,100,20,20,0]]);
inquire("thermo1",
  ["從左下角沿格線畫一格大的閉合循環，讓外界對氣體淨作功 100 J。可分段畫，按清圖重試。",
   "儀表 W 顯示氣體對外的功。壓縮時想讓外界多費力，應採用較高或較低壓力？",
   [["cycle",253,182,253,110,106,110,106,182]],([w,bad,...pts])=>w===-100&&!bad&&pts.at(-1)===0&&pts.length===5]);
inquire("hydrostatic-pressure",
  ["閘門底部有固定鉸鏈。水深 1.5 m，從底部量起，水平拉索高度 b 為 0.75 m。把綠箭頭移到三角形水壓分布的形心，推算拉索張力 T。",
   "箭頭的高度 z 是水壓合力對底鉸鏈的力臂。三角形越靠近底部越寬。以底鉸鏈為軸，比較方向相反的力矩 Fz 與 Tb。",
   [["centre",113,178],["pull",403,194]],([a,g])=>a===5&&g===9,s=>s]);
inquire("phase-change",
  ["用右下角的預熱曲線找出 100 g、−10°C 的冰剛到熔點時吸收的熱量。從該點再加入 8.35 kJ，確認冰恰好熔化四分之一。",
   "冰的比熱為 2.1 J/(g·K)。橫軸是預熱能量，金點是預熱終點。調動滑桿可重做，觀察曲線轉折和剩餘冰量。",
   [["pulse",350,216],["melt"]],([q,m,e])=>e===1&&q===10450,s=>[s[0],1,1,0,0]]);
inquire("heat-transfer",
  ["室內 20°C。把熱像儀拖過玻璃格。同一扇窗的完好玻璃溫度相同。比對同窗至少兩格，把備片拖到掃過的異常冷格。",
   "從窗框內側掃過，數字是室內側窗面溫度。兩扇窗的規格不同，請在同窗找出例外。換錯時把備片拖回來。",
   [["scan",66,63,169,63,169,127,66,127,308,127,411,127,411,63,308,63],["patch",308,127]],([s,p])=>p===6&&(s&176),s=>s],
  ["修好後 A、B 兩窗熱阻為 2、1 K/W，內外溫差皆 24 K。把隔熱簾拖到窗格外側，落點越低，蓋住的橫帶越多。讓每扇窗漏熱 12 W。",
   "簾上的數字是全蓋時增加的熱阻，單位 K/W。每個橫帶的熱流率長條越長，這一帶漏熱越快。比較均勻和局部遮蓋，總漏熱一樣時，最低窗溫也一樣嗎？拖回下排可拆簾。",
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
  ["右端固定的鋼棒和黃銅棒各長 10 m。把共用溫控頭放上任一排刻度，分別加熱。讓兩支試棒都伸長，且左端重新對齊。",
   "換排後，原來那一排會維持設定。虛線跟著鋼棒的左端移動。相同伸長量下，哪一支需要的溫升較小？",
   [["socket",320,90],["socket",260,201]],([a,b,,,,,mode])=>mode<0?a===30&&b===20:a>0&&2*a===3*b,s=>s]);
inquire("viscosity-reynolds",
  ["兩管都保持 1 m/s。選一個針尖高度注色，替 A 留樣再換 B 注色。比較兩管的 Re 和染料前緣。",
   "針尖可沿管徑移動。紫點是固定時間後的位置，金線保留 A 管的讀數。看右側的速度剖面。",
   [["ink"],["pipe"],["ink"]],([k,v,r,q])=>k===1&&v===1&&r===1000&&q>0,s=>s]);
inquire("continuity-hydraulic",
  ["小活塞每格 5 cm³。保持負載連通，先壓到底輸出 40 cm³，再拉回頂端，觀察負載跟著下降。",
   "保持通往升降臺的連通路徑。注意拉回時高度是否也被帶回。",
   [["ram",89,153],["ram",89,57]],([k,p,h,l,m])=>k===1&&!p&&!h&&l>=8&&m===1]);
inquire("heat-engine-principle",
  ["理想可逆熱機從 500 K 吸熱 100 J，向 300 K 排熱 60 J。預測 20 N 配重從地面能升多高。把右側停靠扣移到終點，再點飛輪跑完一次循環。",
   "循環結束後內能回到原值。兩端熱量之差能增加多少位能？停靠扣每格 0.5 m。配重只在終點扣住，調整後可重試。",
   [["stop",446,119],["lift"]],([stop,T,run])=>stop===2&&run,
   s=>s.length>4?[2,s[1],0,300,0,0]:[2,s[1],0,300]]);
inquire("density-lab",
  ["原水量 60 mL。只放沉子、記下液面，再把淨排水量調成沉子本身的體積。此時先別用試片密度判斷。",
   "水位讀數包含原有的水，先把這一份扣掉。",
   [["sink"],["snap"],["measure",315,168]],([p,m,v])=>p===1&&m===1&&v===20,s=>s]);
inquire("atmospheric-pressure",
  ["外壓 100 kPa，罩口 20 cm²。把罩內氣壓降到 25 kPa，鎖閥試拉 160 N。安全扣會防止掀開，記下拉力比承載力多多少。",
   "閥打開才能抽氣，每次內壓減半。別把罩內壓力當成壓差。",
   [["valve"],["pump"],["pump"],["valve"],["test"]],([v,m,k])=>!v&&m===2&&k===1,([v,m,k,f])=>[v,m,0,f]]);
inquire("surface-tension",
  ["膜寬調到 10 cm，表面張力 0.03 N/m，忽略桿重。假設只有單面出力，把每枚 2 mN 的砝碼拖上吊架，使預測合力向下 1 mN。實際方向呢？",
   "正值向上，負值向下。把單面估計 γL − mg 和左側的實際合力箭頭對照，砝碼也能拖回右側。",
   [["width",310,58],["hang",210,125]],([a,m])=>a===10&&m===2,s=>s]);
inquire("calorimetry-mixing",
  ["杯中已有 100 g、20°C 冷水。拖隔板使 80°C 和 20°C 的兩水槽等量，打開分流閥。觀察末溫是不是 50°C。",
   "兩槽總量是 200 g。隔板控制的是新加入的水。",
   [["split",240,59],["pour"]],([h,q])=>h===100&&q,([h])=>[h,0]]);
inquire("u-tube-manometer",
  ["在左邊量取任一格油量。用右泵施加和油柱等高的水柱壓力，記下兩臂水面落差。取 g＝10 m/s²。",
   "油量每格相當於 2.5 cm 油柱，右泵每小格相當於 0.5 cm 水柱。水密度為 1000 kg/m³，兩種液體等高時壓力一樣嗎？",
   [["draw",35,64],["head",396,84]],([k,p,r,left,total])=>k===1&&(total==null?p===1000:p===100*total),
   s=>s[4]==null?s:[1,0,s[2],s[4],s[4]]]);
inquire("metal-specific-heat",
  ["A 固定 100 g。沿下方金屬條分切 B，再把中央加熱頭拖到兩杯插座，各供熱 900 J。讓兩杯溫升相同，質量卻不同。",
   "若 B 的溫升太小，可嘗試減少受熱質量。改動後要重新替 B 加熱。",
   [["feed",116,85],["slice",111,206],["feed",355,85]],([m,a,b,k])=>a+b===2&&m===50&&!k,s=>s]);
inquire("heat-conduction",
  ["棒兩端為 100°C 和 40°C。交換棒段，讓中段承擔一半溫降。用上方探頭掃過兩個接點，量出各段熱阻。",
   "把一段棒拖到另一段上。每段熱流都是 10 W，熱阻等於溫降除以熱流。",
   [["fit0",240,96],["profile",401,55]],([a,b,c,k,m,mounted])=>b===3&&m===3&&(mounted||a===1),s=>s[5]?[...s,6,30,0]:s]);
inquire("newton-cooling",
  ["兩個水浴的輸送帶都等速。把中央熱樣本拖到槽內的出口刻度，決定停留段數。每浴各停一段，讓 80°C 樣本降到 25°C。",
   "每一段 Δt 後，樣本與水浴的溫差減半。兩個水浴各走一次，想想最後用哪一槽影響更大。",
   [["immerse",330,152],["immerse",82,152]],([T,m,q,h,t])=>m===3&&t===2&&T===25],
  ["能不能交換剛才的水浴順序，改用總共三段時間，仍然讓樣本在 25°C 結束？",
   "灰線保留前一次的紀錄。先比較第一段的溫降，再估計還要讓溫差減半幾次。",
   [["immerse",82,152],["immerse",398,152]],([T,m,q,h,t])=>m===3&&q===40&&T===25&&t===3]);

inquire("four-stroke-engine",
  ["曲軸鏈輪有 16 齒。選右邊凸輪軸的齒數，再將曲柄銷從上止點向右轉到下止點。讓凸輪剛好走完一個行程的 90°。",
   "鏈條帶過的齒數相同。比較兩個鏈輪的角度。換鏈輪後曲柄會回到上止點。",
   [["gear",347,193],["crank",118,222]],([r,t])=>t===180&&t/r===90,([r,t,i,s,o])=>[r,0,i,s,o,-1]]);
inquire("brownian-diffusion",
  ["五條軌跡的起點已經對齊。其中一粒黏在等速漂移的玻片上。從起點拖向你認為是它的終點，試扣除漂移。只有整段都靜止才是可靠基準。",
   "每格 1 μm，每 0.5 s 記一點。觀察哪條軌跡取樣間距均勻。扣除勻速漂移後，檢查途中離原點最遠的距離 rₘₐₓ。",
   [["stage",145,118]],([x,y,i,r,to,stride,residual])=>i>=0&&residual===0,([x,y,i,r])=>[0,0,-1,r]]);
inquire("wave-types",
  ["用右上方滑軌讓波峰向左或向右走一整格。第一繩結會跟著升降，請把第二繩結移到同一時刻應在的高度。",
   "藍線保留原來的波形。若向右傳，第二繩結會接到左側的高度。往左傳的時候呢？",
   [["shutter",446,20],["bead1",193,121]],([a,b,c,d,,travel])=>
     a===0&&c===-1&&d===0&&(travel==null?b===1:Math.abs(travel)===1&&b===travel)]);
inquire("superposition",
  ["藍色與金色波包相向而行。上下拉金色發射端，滑動下方定時器，拍下合成主峰達 4 cm 的時刻。",
   "對準兩個主峰。調振幅時注意下方脈衝的正負號，觀察旁邊的小谷。",
   [["source",26,64],["clock",260,212],["snap"]],([t,a,f])=>t===3.5&&a===2&&!!f,([t,a])=>[0,a,0]]);
inquire("standing-wave",
  ["弦長 120 cm，兩端固定。切換頻率找出四個波腹的振動。把 A 移到波腹，B 移到相鄰的內部波節。兩支探頭相距多少？",
   "從左端起每格 5 cm。量的是整個週期的振幅，波腹為 100%，波節為 0%。一個波腹和最近的波節間隔四分之一波長。",
   [["tone"],["probeA",192,22],["probeB",240,145]],
   ([m,a,b])=>m===4&&stringLevel(m,a)===1&&stringLevel(m,b)===0&&Math.abs(a-b)===3,s=>s]);
inquire("doppler",
  ["每秒發一圈波，波速 100 m/s。第一次先停留原地發射，第二次讓音源遠離右方接收者，讓末段間距比前段多 10 m。",
   "正方向向右。每次發射時記下音源位置，後退應令右方波前變疏。",
   [["pulse"],["source",210,214],["pulse"]],([x,a,b,c])=>a===0&&b===0&&c===-10]);
inquire("beats",
  ["兩列等振幅聲波從左方和上方傳來。轉動雙向拾音器，讓包絡谷底降到零。從金線標出的第一峰量到第三峰，用量規夾住上緣或下緣。",
   "兩路振動沿拾音軸的投影一樣大，反相時就能抵銷。轉過水平線，一路會反相。相鄰兩峰隔一拍，第一峰到第三峰共兩拍。",
   [["pickup",81,69],["span",358,50]],([a,b,k,f,mode,low,high,axis,q])=>axis==null?
     a===2&&b===10&&f===436:beatLock(a,b,f,beatPickup(axis,b,q)),s=>s.slice(0,4)]);
inquire("resonance-tube",
  ["50 cm 風琴管的左端開放，聲速 340 m/s。使用 170 Hz 音源。改右蓋、移壓力探針，試音測得最大值 1。",
   "開口處的空氣容易移動。觀察上方箭頭的長短，試音後在下方金線找聲壓最大的地方。",
   [["cap"],["sensor",400,184],["strike"]],([c,k,m,j,f])=>!!c&&j===12&&!!f,([c,k,m,j])=>[c,2,0,2,0,5,2,0]]);
inquire("reflection-boundary",
  ["把波峰向右送出。讓兩趟反射都使端點位移為零，觀察最後回來的是波峰還是波谷。",
   "反射瞬間，把入射波和反射波的位移相加。哪種夾具能讓兩個位移抵消？",
   [["go"],["left"],["go"]],([l,r,h,j,m])=>j===2&&h===1&&m===-1]);
inquire("sound-intensity",
  ["兩台相同點音源各自沿軌道移動。保持兩台相隔 6 m，麥克風在兩者之間。讓其中一側聲強是另一側四倍，左右都可以。",
   "聲強與距離平方成反比。聲強較大的一台離麥克風較近。",
   [["left",180,162],["right",360,162]],([a,b,k])=>!k&&a+b===6&&(b===2*a||a===2*b),([a,b])=>[a,b,0,0]]);
inquire("air-column-resonance",
  ["拖水位掃描共鳴曲線，找到第一個滿格峰並刻線。再把氣柱長度調成這個長度的兩倍，看看還會不會共鳴。",
   "沿右軌每格 5 cm，移到水面上每格 1 cm。由短到長搜尋第一次滿格，刻線後讓氣柱長度加倍。",
   [["level",154,84],["mark"],["level",154,128]],([l,h,a])=>a===20&&l===2*a,s=>s]);
inquire("string-wave-speed",
  ["兩弦線密度都是 10 g/m。A、B 分別掛 9 N、4 N。同步撥弦後，畫面停在脈衝抵達 A 閘的一刻。沿任一條弦移動光閘，再試撥直到兩閘同時收到脈衝。",
   "比較同一時間兩弦的脈衝位置，試著找另一對相配的光閘位置。Δt 是 A 的抵達時間減去 B 的抵達時間。",
   [["pluck"],["finder",157,115],["pluck"]],([t,k,d,g,a=9])=>k&&2*a===3*d,([t,k,d,g,a=9])=>[t,0,d,g,a]]);
inquire("sound-properties",
  ["移動指腹，在固定的 L/6 處往下拉撥片。放開後指腹會短暫輕觸弦。讓 3f 餘振達 0.40 ± 0.01 mm，其餘三項合計低於 0.01 mm。換觸點會照原撥幅重撥。",
   "下方各柱表示輕觸後保留的振幅比例。先讓 3f 留下來，再調撥幅。觸點若在某個模態的節點，指腹幾乎消耗不到這一項的能量。",
   [["felt",172,22],["pluck",107,98]],s=>{
     if(s.length===3)return !s[0]&&!s[1]&&s[2]===5;
     const {amount,other}=stringResponse(s[3],s[4]);
     return Math.abs(amount-.4)<=.01&&other<.01;
   },s=>s.length===3?s:[0,0,0]]);
inquire("echo-ultrasound",
  ["校正儀器。已知深度 4.5 cm 的回波出現在 60 μs。將它置於寬 20 μs 的窗正中，切換換算聲速，讓顯示的深度範圍也以 4.5 cm 為中心。",
   "聲波要走到反射層再回來。以往返時間置中，兩側各留半個窗寬。",
   [["start",160,47],["end",204,191],["speed"],["speed"]],([a,b,c])=>a+b===120&&b-a===20&&c===1500,s=>s]);
inquire("seismic-waves",
  ["底座振幅固定。左右拖掃頻筆，量完 1 到 2 Hz 的五個頻率。把筆尖移到樓板位移倍率最高的實測圓點上，留下峰值標記 △。",
   "空心刻度還沒量過。可以邊掃邊折返，也可以分次拖。縱軸壓縮了高峰，讀數是樓板相對底座的振幅除以底座振幅。",
   [["seismograph",443,153,243,24]],s=>s[0]===1&&!s[1]&&s[2]===3&&(s[7]!=null?quakePin(s):s[5]==null||(s[4]&124)===124),
   s=>s.length>5?[1,0,0,8,124,0]:[1,0,0]],
  ["把右柱上的金色阻尼器拉到左上圓孔，儀器會重播剛才的五個頻率。移動游標，找出位移倍率下降最多的測點。",
   "灰色空心圈是未加裝時的測量值。比較共振點，再看高頻端是否也改變。",
   [["brace",51,58],["loss",243,153]],([f,d,m,r,mask,tag],[first])=>{
     if(f!==1||d!==1||m!==3)return false;
     if(first[7]==null)return tag==null||tag===4;
     const loss=j=>shakeRatio(first[0],first[1],j/4)-shakeRatio(f,d,j/4);
     return tag===r&&shakeTones.every(j=>loss(j)<=loss(r));
   },
   s=>s.length>5?[1,1,3,4,124,20]:[s[0],s[1],0]]);

inquire("seismic-triangulation",
  ["拖下方切換 A、B、C 站。逐站把上方 P、下方 S 游標對準微弱振動和強波包各自的起點。兩處都對準，該站的燈就亮起。",
   "水平每格 1 s。P 波速 6 km/s、S 波速 3 km/s。先看波形從哪一格開始改變，勿取峰頂。兩波到時差每秒對應 6 km。",
   [["P",198,31],["S",338,161],["drum",193,211],["P",170,31],["S",282,161],["drum",343,211],["P",142,31],["S",226,161]],
   ([j,p,q,r,s,t,w])=>p===6&&q===11&&r===5&&s===9&&t===4&&w===7,s=>s]);
inquire("string-harmonic-spectrum",
  ["拖右側接線頭到下端，只看拾音。上軌撥弦點不動。找出能消去偶次諧波、保留第三諧波的拾音位置。",
   "藍線是第二模態，紫線是第三模態。拾音器落在哪條線的節點上，對應的柱子會消失？",
   [["lead",450,124],["pickup",240,124]],([p,q,k])=>k===2&&p===1&&q===3],
  ["拖右側接線頭到上端，只看撥弦。拾音器保持在 5/6 處。改變撥弦位置消去第三諧波，第二諧波必須還在。",
   "觀察第三根柱子，找撥弦點落在第三模態波節的兩種可能。",
   [["lead",450,40],["plectrum",300,40]],([p,q,k])=>k===1&&q===5&&[2,4].includes(p)]);
inquire("noise-barrier",
  ["從左車拉測距線，越過牆頂再接到右窗，線會自動拉緊。切換測試音，找出繞路比直線多出至少半個波長的音調。",
   "聲速取 340 m/s。兩個音調走相同的路，Δ 是多走的距離。留意換音調後，分母 λ 會怎麼變。",
   [["cord",228,103,440,115],["tone"]],([p,q,top,miss,f,wire])=>wire&&(Math.hypot(p,3.5)+Math.hypot(20-p,.5)-Math.hypot(20,4))*f/340>=.5,()=>[7,13,0,0,680,1]]);
inquire("resonance-tube-sound-speed",
  ["兩支音叉共用一支閉管，各量前三個共鳴峰，漏記一峰。58 cm 已確認是 425 Hz 的第二峰。把四張紀錄拖入對應頻率與峰序，缺峰留空。",
   "同頻相鄰峰的長度差相同。同一峰序下，頻率越低，管長越長。拖到另一張紀錄可交換位置，拖回下方可取出。",
   [["tag2",405,129],["tag0",177,129],["tag1",177,67],["tag3",405,67]],([a,b,c,d])=>a===3&&b===0&&c===5&&d===2,s=>s]);
inquire("ripple-tank",
  ["任選淺水區的底板高度。拖任一波峰，兩槽同步回放。讓深水波峰恰好前進一個波長到達虛線，記下這時的淺水行程。",
   "右下剖面圖可以升降底板。長波速度與水深的平方根成正比。深水波長 6 cm，底板升高時，哪一槽的波長變短？",
   [["crest0",226,51]],([t])=>12*t/20===6,s=>s]);
inquire("sound-interference",
  ["兩個反相喇叭相距 6 m。把 A 移到中央，沿下軌帶著 B 往右掃到下一個最弱點。再退回兩個最弱點之間，讓 B 停在最響處。",
   "移動 A 會讓 B 回到同一位置，並清掉舊掃描。沿下軌往右掃，等曲線從峰頂降到零，再回到第一個峰。可以分幾次拖。",
   [["dock",240,61],["listen",270,169,300,169],["listen",270,169]],([a,b,p,,mode,peak])=>p===1&&a===6&&b===7&&(mode===-1||peak>=8),s=>s]);
inquire("sound-vacuum",
  ["把青色隔振墊推到鐘座下，蓋住全部支點。向上拉幫浦，讓氣壓降到初壓的一成。記下總強度 I。",
   "下排顯示八個支點的隔振情形。幫浦每拉到頂一次，氣壓降到前一次的十分之一。",
   [["insulator",127,145],["stroke",410,25]],([k,d])=>k===1&&d===1,s=>s],
  ["氣壓不變，往右抽出整片隔振墊。觀察每露出一個支點，總強度 I 如何改變。",
   "兩次讀數在同一氣壓下量得，才能把強度差歸因於底座。抽氣過頭，可以通氣後重來。",
   [["insulator",223,145]],([k,d])=>k===1&&!d,s=>s]);

inquire("snell",
  ["光從空氣射入折射率 1.33 的水。先把入射角調到 45°，再移動槽底接收器，讓圓口對準青色光斑。",
   "入射角看 i，折射角看 r。接收器應追蹤折射後的光線，不能照原角度直走。",
   [["lamp",160,30],["receiver",296,216]],([x,d,k])=>!k&&x===160&&Math.abs(d-240-90/Math.sqrt(2*1.33**2-1))<2,s=>s]);
inquire("mirror",
  ["焦距 10 cm 的凹面鏡，物距設為 6 cm。在預測的鏡後像距放上光屏。倍率大於一，光屏就一定能接到像嗎？",
   "觀察反射光真正行進的方向。改物距後要重新放上光屏。",
   [["object",160,183],["screen"]],([p,x,y,k])=>p===60&&k===1,s=>s]);
inquire("lens",
  ["焦距 10 cm 的凸透鏡先投出縮小的清晰倒像，使像高剛好是物高的一半。",
   "把物體放到兩倍焦距以外。當兩道光在投影面上交會時，檢查像距與物距的比值 q/p。",
   [["objectRail",55,180],["screenRail",280,193]],([p,q])=>p===2*q&&p*q===10*(p+q),s=>s]);
inquire("lens-displacement",
  ["先在物距不到 30 cm 的一側拍下清晰像，再把鏡座往屏幕推 1 cm，觀察兩色光線的偏離。",
   "滑鏡座，讓上方小窗的兩段線接平再拍。曝光後原位置留有金色標記，以它為基準量位移。",
   [["slider",120,188],["photo"],["slider",125,188]],([p,a,b])=>a>0&&a<30&&!b&&p===a+1,s=>s]);
inquire("double-slit",
  ["把第一齒固定在中央 0，拖底片 R 上的右端準星。讓三個小孔都落在連續亮紋的正中央。",
   "右端是第二級亮紋。從 0 到右齒有兩段間距，可以對照上方的光強曲線。",
   [["spacing",378,102]],([p])=>p===6,s=>s],
  ["A、B 各有一種改裝。切換底片，找出只要平移就能讓三齒對準連續亮紋的那張。記下右移的距離。",
   "用下方微調輪平移遮罩。若三個小孔都對準，兩孔間卻還有亮紋，試試另一張底片。",
   [["swap"],["offset",376,204]],([p,s,b])=>b===1&&p===6&&s===2,s=>s.length>4?[0,4,1,0,4,0]:s]);

inquire("diffraction",
  ["500 nm 雷射，狹縫寬 100 μm。可拖光屏座改屏距。把感光片放到中央左方或右方第一暗紋，量中央亮帶的半寬。",
   "中央是 x＝0。往任一邊移動，光強第一次降到零時才是亮帶的邊緣。屏距不同，這個位置也不同。",
   [["photodiode",360,160]],([a,x,l,r,D=20])=>a===100&&Math.abs(x)===D/2,s=>s]);
inquire("polarization",
  ["只用一片中間膜，在兩端互相垂直的偏振片間轉動它。找出最大透射率，讓末端亮度至少為原來的四分之一。",
   "這片膜既要從第一片接光，也要把光送入末片。比較兩側夾角一樣時的讀值。",
   [["first",207,67]],([p,q,k])=>!k&&p===45,s=>s],
  ["保留 45° 中間膜的最佳方向，再加裝第二片中間膜，讓它的軸與第一片中間膜平行。多一片能否自動增加亮度？",
   "兩片中間膜方向相同時，它們之間沒有偏振方向的改變。",
   [["insert"],["last",326,67]],([p,q,k])=>!!k&&p===45&&q===p,s=>s]);
inquire("dispersion",
  ["稜鏡頂角為 8°，能看見四條譜線。移動小偏向角和大偏向角兩側的遮光板，找出只讓紅光通過的最寬開口。落在邊緣的光也算通過。",
   "每格 0.1°。先看紅色兩側最近的譜線，再各自調整一側。",
   [["left",118,77],["right",182,137]],([l,r])=>l===39&&r===43,s=>s]);
inquire("grating",
  ["紅光與紫光垂直入射。換光柵讓 650 nm 紅光的正二級剛好掠過光柵表面。從水平端沿弧向上掃過兩色一級光，停在紅色空心圈。",
   "θ 從光柵法線量起。二級的光程差 d sin θ 要等於兩倍波長。虛線和空心圈表示 90° 的掠射界線，光不會射到前方的屏上。",
   [["plate"],["scan",232,145,217,112,160,53,70,27]],([d,a,m])=>d===1300&&a===90&&m===3,s=>s]);
inquire("critical-angle",
  ["先用水覆蓋玻璃。拖入射光源，讓反射光路轉彎 90°，觀察是否還有折射光。模型使用非偏振光，只計算這一個界面。",
   "比較入射線和反射線的方向。轉過直角時，玻璃上方還有沒有透射光？",
   [["incident",162,188]],([k,a])=>k===133&&a===45,s=>s],
  ["加一束比主光小 5° 的虛線參考光。水的折射率為 1.33。拖主光源，讓主光全反射、參考光仍透射。臨界角落在哪兩格之間？",
   "左表是主光透射率，右表是參考光。兩束都不透光時，能分辨剛開始全反射的角度嗎？",
   [["incident",140,156]],([k,a])=>k===133&&1.5*Math.sin(rad(a))>1.33&&1.5*Math.sin(rad(a-5))<=1.33,s=>s]);
inquire("refraction-slab",
  ["第一片玻璃厚 12 mm、折射率 1.5。讓第二片同樣厚，傾向相反，但保留折射率 1.33。兩片會完全抵銷嗎？",
   "角度標示要一正一負。若厚度相同卻有剩餘側移，觀察兩板內的折射角。",
   [["flip"],["thick",325,211]],([s,h,k])=>s===-1&&h===12&&!k,s=>s],
  ["還不能換材料。讓第二片反向、保持折射率 1.33，再增加厚度。找出使合計側移剛變成負值的最小整數毫米數。",
   "留意 Δ 的符號。用方向鍵微調厚度，找出從正轉負的相鄰刻度。",
   [["thick",389,211]],([s,h,k])=>s===-1&&!k&&h===16,s=>s]);
inquire("optical-instruments",
  ["保留焦距 12 cm 的物鏡，先取一個能把星點角度放大三倍的目鏡，再對焦到出射光平行。",
   "目鏡焦距決定倍率。調整後讓儀表上的焦點差 ΔF 歸零。",
   [["ocular"],["ocular"],["tube",316,195]],([f,d])=>12/f===3&&d===12+f,s=>s]);
inquire("malus-law",
  ["兩片檢偏片以連桿保持同角度。A 入射偏振為 15°，B 為 75°。讓兩路恰好各透過 75%。",
   "在兩個入射偏振方向之間找對稱軸。共同角度不一定能同時得到任意透光率。",
   [["A",170,66]],([a,b,k])=>a===45&&a===b&&k===1,s=>s]);
inquire("thin-film",
  ["沿楔片拖雙色探頭，在兩處 500 nm 反射消失的位置停下。儀器會標記膜厚，留意 600 nm 的反射讀數能否分辨這兩處。",
   "空氣中正入射，膜的折射率 1.25，低於基板。假設兩束反射光振幅相同，讀數是相對峰值。每小格厚度差 20 nm。",
   [["probe",140,83],["probe",340,83]],([h,a,b])=>a>0&&b>0,s=>s]);
inquire("fizeau-light-speed",
  ["每秒 20 轉，光速取 3×10⁸ m/s。任選一個齒輪，向遠處移動反射鏡，找出回光第一次完全被齒遮住的距離。",
   "光要走完來回兩程。當原來的縫被齒尖取代，右上光度計就歸零。若有兩個暗點，選離光源較近的那一個。",
   [["baseline",255,194]],([l,z])=>l*z===3750,s=>s]);
inquire("shadow-pinhole",
  ["拖右側十字微調座。左右移孔改變像的大小，上下移孔調整位置。讓箭頭的倒像剛好填滿金框。",
   "箭頭高 60 mm，金框高 30 mm。觀察小孔前後兩個三角形的底和高。",
   [["raise",389,120]],([y,q])=>y===120&&q===75,s=>s]);
inquire("rgb-color-mixing",
  ["側燈關閉。保持主燈總光量 4 格，把左邊光斑調成和右邊色卡相同的紅綠藍比例，觀察亮度差異。",
   "三角形各角代表一種原色，越靠近該角，占比越高。看左右讀值是否成相同比例。",
   [["mix",132,104]],([r,g,t])=>r===6&&g===3&&t===4,s=>[...s,4,6,8]]);
inquire("fiber-optics",
  ["選比對片預測包層折射率，移動 A 束落點夾，按試光。兩束入口角相差 2°。找出一導一漏的分界，讓預測符合實測。",
   "藍虛線是推估的臨界落點，右側預測會全反射。落點愈靠右，入口角愈小。比對片只改預測，試光才會留下實測紀錄。",
   [["standard",126,186],["pair",238,46],["flash"]],([a,k,g,l])=>fiberBounded(g,l,fiberIndex[k]),
   s=>s.length===7?[s[2],s[1],s[2],s[3],s[4]]:s]);
inquire("human-eye",
  ["把右桿分別移到兩端，模擬眼睛放鬆與最大調節。各自移動左側視標，讓像距 q 等於 20 mm，量出裸眼能看清的最遠與最近距離。",
   "視標軌按物距倒數分格。視網膜在金線上，成像偏後就把視標移遠，偏前就移近。合焦時會自動記錄。",
   [["muscle",427,158],["chart",32,94],["muscle",427,30],["chart",92,94]],([D,h,b])=>b===3,([D])=>[D,1,0,0,0,0]]);
inquire("camera-exposure",
  ["相機固定在 f/8。讀數最後兩項是號碼和背景的拖影。拖動下方快門後簾，找出號碼拖影不超過 4 px 的最長曝光時間，再拍一張。",
   "從 8 ms 試拍的拖影推算號碼每毫秒移動幾格。每個快門小刻度代表 0.5 ms。觀察縮短快門怎麼改變曝光量。",
   [["time",258,211],["snap"]],([f,t,k])=>f===8&&t===2&&!!k,([f,t])=>[f,t,0,0,14,2*t]]);
inquire("lens-combination",
  ["入口的 ▲ 在上、● 在下。拖動後鏡座，讓兩片凸透鏡把束寬擴成兩倍。再把右方光屏移動至少 8 cm，確認束寬不變，觀察兩個記號的次序。",
   "下方共用一把尺，前鏡在 0 cm。當前鏡會聚的位置也是後鏡的前焦點，出射光才會平行。調鏡後要重新掃描。",
   [["mount",230,190],["screen",440,190]],([f,g,d,z,a,b])=>d===f+g&&b-a>=8,s=>[...s,0,0]]);
inquire("photometry-inverse-square",
  ["兩張水平畫作中心相距 3 m。把 500 cd 點光源吊在至少 1.5 m 高處，讓兩中心照度都達到 64 ± 0.5 lx。",
   "左右移動找等亮位置，再上下移動。光線越斜，照到畫面上的光越分散。",
   [["position",175,100]],([a,h])=>!a&&h===2,s=>s]);
inquire("prism-spectrometer",
  ["望遠鏡瞄準的方向與入射光方向保持 40° 夾角。拖動入射臂微調桿，找出兩個讓金色譜線落入中央綠帶的入射角。比較兩次的出射角。",
   "左上的曲線記下偏向角 δ。金線離中心越遠，δ 與 40° 的差就越大。沿曲線低點的兩側各找一次，對準時放手就會記錄。",
   [["incidence",60,208],["incidence",270,208]],([i,g,a,b])=>a&&b,s=>[...s,s[0],s[0],s[0],362,421]]);
inquire("fresnel-diffraction",
  ["照亮半徑 2 mm 的圓孔。沿光軸來回移探頭，看下方的光強曲線，在兩處不同的谷底各按一次「記暗點」。",
   "滑過的區間會留下曲線。回到谷底，光強降到單帶的 3% 以下，記錄燈就會亮。",
   [["sensor",328,51],["log"],["sensor",178,51],["log"]],([d,l,h,a,b])=>a&&b,([d,l,h,a,...rest])=>[a,l,h,a,...rest,208,215]]);
inquire("lens-focal-measurement",
  ["光源離透鏡 10 cm。左邊可調入射光孔高度。把鏡推到兩個金色回光點都還在透鏡內的最遠整數刻度。",
   "左右移鏡，直到再遠一格就沒有回光點。改變光孔高度，再看看能推多遠。",
   [["mirror",404,112]],([p,d,lo,hi,h=34])=>d===Math.floor(15*(75/h-1)),([p,d,lo,hi,h])=>h==null?[p,d,d,d]:[p,d,d,d,h]]);
inquire("apparent-depth",
  ["水的折射率為 4/3。硬幣可升降，任選一個實深。用 5° 的小入射角觀察，把比對針放到實深除以折射率的近似視深。",
   "左尺每一大格是 3 cm。看看投到針尖高度的左右光點還相差多少。",
   [["pin",180,168]],([i,d,held,h=12])=>d===.75*h,s=>s]);
inquire("plane-mirror",
  ["收發兩端離牆一樣遠。短鏡片先固定，沿弧形刻度轉動光源，讓反射光擊中接收器中心。",
   "每一格轉過 4°。轉過相同角度，牆上的光點每次都移動相同距離嗎？試著對照鏡面兩側的夾角。",
   [["turn",150,137]],([x,a])=>a===240,s=>s]);
inquire("brewster-angle",
  ["自然光由空氣射入玻璃。移動光筒，使反射光與折射光互相垂直，容許差 2°。看哪個反射分量消失，再任選左下角的顯示器偏振 D₀。",
   "比較入射角 i 和折射角 r 之和與 90° 的差。下方 p、s 分別顯示兩種偏振對總反射率的貢獻。",
   [["light",127,82]],([a])=>a>=55&&a<=57,s=>s]);
})(window.ProbeLab);
