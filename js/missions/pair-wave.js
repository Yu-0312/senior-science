/* Decisions made with a verified pair of instrument readings. Each sketch
 * uses the displayed readings, including their real precision. Both axes
 * and hands describe physical parts, and all feedback is rebuilt locally. */
(function(kit){
  "use strict";
  const {L,A,C,R,P,W,S,mint,gold,blue,red,violet,ink,dim,steel,bg}=kit.art.tools;
  const {axis,choice,rail,pad,line,handle}=kit.inquiry;
  const pi=Math.PI,tau=2*pi,rad=pi/180;
  const val=(v,d=2)=>+v.toFixed(d);
  const u=(v,label,d=2)=>val(v,d)+"\u00a0"+label;
  const clamp=(x,l=0,h=1)=>Math.max(l,Math.min(h,x));
  const near=(a,b,d=1e-8)=>Math.abs(a-b)<=d+1e-9;
  // Reveal another decimal only if rounding crosses the acceptance boundary.
  function digits(x,target,band,places){
    const inside=near(x,target,band);
    while(places<8&&near(+x.toFixed(places),target,band)!==inside)places++;
    return places;
  }
  const points=(n,f)=>Array.from({length:n+1},(_,i)=>f(i,i/n));
  const mesh=(n,m,f)=>points(n,i=>points(m,j=>[...f(i,j),i,j])).flat();
  const polar=(x,y,r,a)=>[x+r*Math.cos(a),y+r*Math.sin(a)];
  const arc=(x,y,r,a,b,color=dim,w=2,n=48)=>P(points(n,(_,z)=>polar(x,y,r,a+(b-a)*z)),color,w);
  function scale(x,y,X,Y,n,k,h=8,color=dim){
    L(x,y,X,Y,color,1.5);
    const dx=X-x,dy=Y-y,D=Math.hypot(dx,dy);
    for(let i=0;i<=n;i++){
      const px=x+dx*i/n,py=y+dy*i/n,d=h*(i%k?.48:1)/D;
      L(px,py,px-d*dy,py+d*dx,color,i%k?1.2:2);
    }
  }
  const liveResult=(ok,measurement,reason)=>({ok,note:measurement+" · "+reason});
  const pair=c=>c.rows.map(q=>q.ys[0]);

  kit.consequence.add("pendulum","兩支擺帶著畫筆走",c=>{
    const periods=pair(c),[sec,sx,sy]=[[.62,3,-3],[.86,-3.25,2],[1.76,4,3.75]][c.round];
    const x=i=>(i-20)/4,at=(s,k,t)=>s*Math.cos(tau*sec*t/periods[k]);
    const goal=[sx,sy].map((s,k)=>val(at(s,k,1),1));
    const spot=(a,t)=>a.map((v,k)=>at(x(v),k,t));
    const map=([h,v])=>[356+h*19.6,120-v*19.6];
    const live=a=>"("+a.map(x).join(", ")+") cm";
    const target="("+goal.join(", ")+") cm";
    return {
      ask:"週期 "+periods.join("、")+" s 的兩擺牽動畫筆。短擺控制向右、長擺控制向上。拖右圖起筆點，讓兩擺同時由靜止放開，"+sec+" s 後筆尖須離 "+target+" 不超過 0.15 cm。",
      hint:"小角度近似。每軸位置是起始偏移乘 cos(2πt／週期)。先判斷經過的週期分數，看起點和靶心是不是在同一側。",
      axes:[axis("短擺起點",40,20,k=>u(x(k),"cm")),axis("長擺起點",40,20,k=>u(x(k),"cm"))],
      example:[20+4*sx,20+4*sy],
      grips:()=>[pad(0,1,mesh(40,40,(i,j)=>map([x(i),x(j)])),gold)],
      draw(a,t){
        const q=spot(a,t),[gx,gy]=map(goal);
        R(253,17,206,206,"#112a41",steel,4);
        for(let k=-5;k<=5;k++){
          const col=k?steel:dim;
          L(258,120+k*19.6,454,120+k*19.6,col,k?1:2);
          L(356+19.6*k,22,356+19.6*k,218,col,k?1:2);
        }
        C(gx,gy,7,bg,mint,1.9);C(gx,gy,2.94,mint);
        P(points(96,(_,v)=>map(spot(a,t*v))),gold,2.4);
        C(...map(q),4.2,ink);
        for(const k of [0,1]){
          const y=12+64*k,length=c.rows[k].x*1.04,cx=119,h=1.04*q[k],col=k?blue:gold;
          const end=y+Math.sqrt(length*length-h*h),cy=42+88*k;
          L(96,y,142,y,dim,4);
          L(cx,y,cx,y+length,dim,1.5,true);
          L(cx,y,cx+h,end,col,2.8);
          C(cx,y,4,ink);C(cx+h,end,8,col,ink);
          W(46,y+13,"T"+(k+1),col,17);
          W(46,y+36,u(periods[k],"s",3),ink,16);
          const [px,py]=polar(201,cy,4*x(a[k]),-tau*sec*t/periods[k]-(k?pi/2:0));
          C(201,cy,20,"none",steel,1.7);
          C(201,cy,Math.abs(4*x(a[k])),"none",dim,1.3);
          if(!k)A(175,cy,230,cy,dim,1.7);
          else A(201,cy+26,201,cy-26,dim,1.7);
          L(201,cy,px,py,col,2.5);
          L(px,py,k?201:px,k?py:cy,col,1.6,true);
          C(k?201:px,k?py:cy,4,col,ink,1.4);
        }
        W(121,195,sec+" s",ink,18);
        W(121,220,target,mint,18);
      },
      live,
      judge(a){
        const q=spot(a,1),diff=q.map((v,k)=>v-goal[k]),d=Math.hypot(...diff);
        const axis=Math.abs(diff[0])>=Math.abs(diff[1])?0:1,ok=d<=.15+1e-9;
        return liveResult(ok,"Δ = "+u(d,"cm",3),ok?
          "同時起筆不表示同時換向。兩個週期共同決定紙上的軌跡。":
          q[axis]*goal[axis]<0?(axis?"上下方向相反。想想長擺已經過中央幾次。":"左右方向相反。想想短擺已經過中央幾次。"):
          axis?"上下誤差較大。看長擺在這一刻還剩幾成偏移。":"左右誤差較大。用短擺的週期核對水平偏移。");
      }
    };
  });

  kit.consequence.add("damped-oscillation","把煞車能量送到燈組",c=>{
    const [a,b]=pair(c),q=val(b/a,2);
    const energy=t=>160*q**(2*t);
    const period=j=>2+j/2;
    // The contact sweeps clockwise. Only the right semicircle connects A.
    // Integrate recovered energy exactly between successive commutations.
    function charge([i,j],t){
      const P=period(j),phase=i/72;
      let sum=0;
      for(let n=0;n<=3;n++){
        const start=Math.max(0,(n-phase)*P),end=Math.min(t,(n+.5-phase)*P);
        if(start<end)sum+=energy(start)-energy(end);
      }
      return sum;
    }
    const selected=[[6,0],[12,3],[51,6]][c.round];
    const demands=[2,6].map(t=>val(charge(selected,t),0));
    const pin=(k,r=62)=>polar(106,94,r,k*pi/36-pi/2);
    const gears=points(6,k=>u(period(k),"s")),socket=k=>33+69*k;
    const live=([i,j])=>"θ₀ = "+5*i+"° · T = "+gears[j];
    return {
      ask:"煞車開始時振動能為 160 mJ，流失的能量全送往燈組。拖接點定起始角，點齒輪選每轉秒數。接點順時針，右半圈供藍燈，左半圈供白燈。藍燈在第 2、6 秒末累計各需 "+demands.join("、")+" mJ，各容許 1.5 mJ。",
      hint:"相鄰兩秒的包絡比取到小數第二位，平方才是每秒能量保留率。從正上方算 0°，先找出掃過右半圈的各段時間。每段用起點剩餘能量減去終點的量。",
      axes:[axis("接點起始角",71,36,i=>i*5+"°"),choice("每轉時間",gears,2)],
      example:selected,
      grips:()=>[rail(0,points(71,k=>pin(k)),gold),...gears.map((name,k)=>handle([1],socket(k),191,([i])=>[i,k],mint,{tap:true,mark:false,name}))],
      draw([i,j],t){
        arc(106,94,62,-pi/2,pi/2,blue,8);
        arc(106,94,62,pi/2,3*pi/2,ink,8);
        for(let k=0;k<72;k+=3)L(...pin(k,54),...pin(k,k%6?58:62),dim,1.7);
        L(106,94,...pin(i),gold,2.5,true);
        C(...pin(i),6,steel,gold);
        const k=i+t*432/period(j);
        A(106,94,...pin(k,60),ink,3.2);C(...pin(k),5.3,ink,bg,1.6);
        C(106,94,7,steel,ink);
        W(106,11,"0°",ink,16);
        W(18,94,"B",ink,17);W(195,94,"A",blue,17);
        const X=s=>226+38*s,Y=q=>142-.63*q;
        W(342,18,"A  "+demands.join(" / ")+" mJ",blue,18);
        L(X(0),Y(160),X(0),Y(0),dim,1.7);
        scale(X(0),142,X(6),142,6,2,5);
        for(const s of [2,6]){
          L(X(s),Y(160),X(s),Y(0),steel,1.5,true);
          W(X(s),159,u(s,"s"),ink,16);
        }
        for(const a of [0,1])P(points(96,(_,z)=>{
          const s=6*t*z,A=charge([i,j],s);
          return [X(s),Y(a?160-energy(s)-A:A)];
        }),a?ink:blue,2.4);
        for(let n=0;n<2;n++){
          const x=X(n?6:2),y=Y(demands[n]);
          L(x-11,y,x+11,y,gold,3);
        }
        for(let n=0;n<7;n++){
          const x=socket(n),col=n===j?gold:dim,r=10+n*1.5;
          for(let h=0;h<10+n;h++){
            const angle=tau*(h/(10+n)+(n===j?t*6/period(n):0));
            L(...polar(x,191,r-1,angle),...polar(x,191,r+4,angle),col,4);
          }
          C(x,191,r,steel,col,2);C(x,191,5,bg,col,2);
          W(x,226,gears[n],n===j?gold:ink,16);
        }
      },
      live,
      judge(a){
        const result=[2,6].map(t=>charge(a,t)),difference=result.map((q,i)=>q-demands[i]);
        const ok=difference.every(d=>near(d,0,1.5));
        return liveResult(ok,"A = "+result.map(v=>val(v,3)).join(" / ")+" mJ",ok?
          "同樣長的半圈，越早經過回收的能量越多。轉速還會改變後面幾次接通的時段。":
          Math.abs(difference[0])>1.5?(difference[0]>0?"前兩秒藍燈分到太多。把早段接通的時間縮短或往後移。":"藍燈起初回收太少。讓接點更早進入右半圈，或多停留一段。"):
          "前兩秒合適，之後還不對。換齒輪改變後續時段，再補償起始角。");
      }
    };
  });

  kit.consequence.add("resonance-phase-lag","兩檔都能煞車的脈衝",c=>{
    // A weak test pulse records the sign of work without changing the
    // underlying sinusoid. x = A cos(wt + phase - lag).
    const lag=pair(c),f=c.rows.map(r=>r.x),phase=[0,45,135][c.round],dir=c.round===2?-1:1;
    const angle=(k,i)=>(1.8*f[k]*i+phase-lag[k])*rad;
    const braking=i=>f.every((_,k)=>dir*Math.sin(angle(k,i))>=-1e-10);
    const safe=points(80,k=>k).filter(braking);
    const left=safe[0],right=safe.at(-1),X=i=>82+4.65*i,Y=(k,i)=>68+93*k-31*Math.cos(angle(k,i));
    const live=([i,j])=>u(i*5,"ms")+" → "+u(j*5,"ms")+" · "+u(Math.max(j-i,0)*5,"ms");
    const direction=dir>0?"向右":"向左";
    return {
      ask:"驅動力從餘弦相位 "+phase+"° 起算。給兩檔振子相同的"+direction+"微力，不能有任何一刻做正功。沿上跡拖起點、下跡拖終點，找 0 到 400 ms 內連續煞車區段，長度最多比最長可用時間少 5 ms。每格 5 ms。",
      hint:"圖上位移向上代表向右。實測落後角要從外力相位扣掉。向右的力只在兩線都下降時煞車，向左則相反。忽略微力對軌跡的影響。",
      axes:[axis("通電起點",80,2,k=>u(5*k,"ms")),axis("斷電終點",80,77,k=>u(5*k,"ms"))],
      example:[left,right],
      grips:()=>[gold,mint].map((col,k)=>rail(k,points(80,i=>[X(i),Y(k,i)]),col)),
      draw([i,j],t){
        if(i<=j)R(X(i),28,X(j)-X(i),172,"#17384b","none",1);
        for(let k=0;k<2;k++){
          const y=68+93*k,col=k?mint:gold;
          L(X(0),y,X(80),y,dim,1.6,true);
          W(39,y-11,u(f[k],"Hz"),ink,16);
          W(39,y+13,lag[k]+"°",col,16);
          P(points(140,(_,s)=>[X(80*s),Y(k,80*s)]),col,2.7);
          if(i<j)for(let a=i;a<j;a++){
            if([a,a+1].some(u=>dir*Math.sin(angle(k,u))<0))L(X(a),y+37,X(a+1),y+37,red,4.5);
          }
          C(X(80*t),Y(k,80*t),4,ink);
        }
        L(X(i),29,X(i),200,gold,1.8);
        L(X(j),29,X(j),200,mint,1.8);
        W(100,13,"φ₀ = "+phase+"°",ink,17);
        A(231-dir*28,13,231+dir*28,13,blue,3.1);
        W(379,13,direction,blue,17);
        scale(X(0),206,X(80),206,80,10,7);
        for(let k=0;k<=80;k+=20)W(X(k),226,k*5,ink,16);
        W(36,226,"ms",dim,16);
      },
      live,
      judge([i,j]){
        const ok=i>=left&&j<=right&&j-i>=right-left-1;
        return liveResult(ok,live([i,j]),ok?
          "兩檔的轉向時刻不同。重疊時段的起點和終點由不同振子決定。":
          i>=j?"開關順序反了。保留起點右方的一段。":
          i<left?"開始太早，還有振子沿著力的方向移動。":
          j>right?"結束太晚，某一檔已轉向，微力開始補能。":
          "這段都在煞車。兩端還能往哪個轉折點靠近？");
      }
    };
  });

  kit.consequence.add("spring-measure-k","彈簧砲的落點與頂點",c=>{
    const [a,b]=c.rows,k=.98*(b.x-a.x)/(b.ys[0]-a.ys[0]);
    const sample=[[5,16],[11,22],[16,27]][c.round],deg=i=>15+3*i,load=j=>3+j/4;
    const reach=([i,j])=>{
      const h=k*load(j)**2/(100*.025*9.8),q=deg(i)*rad;
      return [h*Math.sin(2*q),h*Math.sin(q)**2/2];
    };
    const [range,top]=reach(sample).map(x=>val(x,1));
    const point=(i,j)=>polar(199,19,74+3.8*j,pi-deg(i)*rad);
    const live=([i,j])=>deg(i)+"° · "+u(load(j),"cm");
    return {
      ask:"用原彈簧推 25 g 小球，彈性位能全變為砲口動能。抓住尾栓，轉方向再沿砲管拉壓縮量。球回到發射高度時須前進 "+range+" ± 2 cm，最高點上升 "+top+" ± 1.5 cm。取 g＝9.8 m/s²。",
      hint:"兩次掛重差乘 g，再除以伸長差得到 k。球速是壓縮量乘 √(k／球質量)。把速度分解，水平勻速，飛行時間是鉛直初速的兩倍除以 g。",
      axes:[axis("仰角",20,6,i=>deg(i)+"°"),axis("彈簧壓縮",28,3,j=>u(load(j),"cm"))],
      example:sample,
      grips:()=>[pad(0,1,mesh(20,28,point),gold)],
      draw([i,j],t){
        const [dx,dy]=reach([i,j]),theta=pi-deg(i)*rad,base=polar(199,19,194,theta);
        const [x,y]=point(i,j),at=w=>[225+2.24*dx*w,191-8.96*dy*w*(1-w)];
        L(14,19,208,19,dim,1.6,true);
        arc(199,19,68,pi-75*rad,pi-15*rad,dim);
        for(let n=0;n<=20;n+=2)L(...point(n,0),...polar(199,19,65,pi-deg(n)*rad),dim,1.5);
        L(...base,199,19,steel,20);
        L(199,19,x,y,blue,5);
        S(...base,x,y,7,6,mint);C(x,y,7,gold);
        C(199,19,7,ink);
        W(95,224,deg(i)+"°  ·  "+u(load(j),"cm"),gold,18);
        L(211,20,211,222,steel,2);
        W(341,19,"↑ "+u(top,"cm"),mint,17);
        W(341,48,"→ "+u(range,"cm"),gold,17);
        L(225,191,455,191,dim,2);
        L(225,191-2.24*top,455,191-2.24*top,mint,1.8,true);
        L(225+2.24*(range-2),191,225+2.24*(range+2),191,gold,7);
        P(points(80,(_,v)=>at(v*t)),ink,2.1);
        C(...at(t),5,blue,ink,1.4);
        scale(225,199,449,199,20,5,9);
        W(225,221,"0",dim,16);W(435,221,"100 cm",dim,16);
      },
      live,
      judge(a){
        const [x,y]=reach(a),land=near(x,range,2),ok=land&&near(y,top,1.5);
        return liveResult(ok,"→ "+u(x,"cm")+" · ↑ "+u(y,"cm"),ok?
          "落點相近的兩條拋物線可以有不同的最高點。頂點高度也限制了發射角。":
          !land?(x<range?"射程不足。核對尺的零偏有沒有從兩次讀值相減時消去。":"射得太遠。縮短壓縮量，或讓角度遠離 45°。"):
          y>top?"落點合格，拋物線太高。改用較平的彈道。":"落點合格，最高點還太低。抬高砲口再調壓縮量。");
      }
    };
  });

  kit.consequence.add("bernoulli","雙速水管的染液計量器",c=>{
    const pressure=pair(c),spec=[[9,15],[22,25],[39,10]][c.round];
    const height=i=>12+2*i,area=j=>(j+5)/20;
    // With A in mm² and Δp in kPa, A sqrt(2 Δp) is mL/s for water.
    const flow=([i,j])=>pressure.map(p=>area(j)*Math.sqrt(2*(.1*height(i)-p)));
    const target=flow(spec).map(q=>val(q,2));
    const Y=i=>201-4*i,X=j=>284+5*j,live=([i,j])=>u(height(i),"cm")+" · "+u(area(j),"mm²");
    return {
      ask:"入口仍用 "+c.rows.map(r=>r.x).join("、")+" m/s 兩檔。升降敞口染液槽、拉支管夾口，使注入流量依序為 "+target.join("、")+" mL/s，各容許 0.1 mL/s。染液如水，取 g＝10 m/s²，忽略損耗及注入對主流的影響。",
      hint:"槽面比喉部每高 10 cm，提供 1 kPa。扣掉原喉部表壓，才是推動染液的壓差。壓差用 kPa、開口面積用 mm²，面積乘 √(2 × 壓差) 就是每秒毫升數。",
      axes:[axis("槽面高度",44,1,i=>u(height(i),"cm")),axis("夾口面積",35,0,j=>u(area(j),"mm²"))],
      example:spec,
      grips:()=>[rail(0,points(44,i=>[113,Y(i)]),blue),rail(1,points(35,j=>[X(j),98]),gold)],
      draw([i,j],t){
        const y=Y(i),x=X(j),q=flow([i,j]);
        scale(50,Y(0),50,Y(44),44,10,8,dim);
        for(const n of [4,14,24,34,44])W(24,Y(n),height(n),dim,16);
        R(76,y,74,15,"#16415f","none",0);
        P([[76,y-15],[76,y+15],[150,y+15],[150,y-15]],ink,2.6);
        L(76,y,150,y,blue,3);
        P([[113,y+15],[172,y+15],[172,225],[220,225]],blue,4);
        A(207,215,236,215,mint,2.5);
        L(176,211,240,211,dim,2);L(176,235,240,235,dim,2);
        W(204,21,u(height(i),"cm"),blue,17);
        R(251,42,218,84,"#102d41",dim,4);
        R(259,56,x-259,55,"#175473","none",0);
        R(x,53,464-x,64,steel,dim,3);
        L(x,53,x,117,gold,5);
        for(let p=0;p<4;p++)A(259+(x-259)*(p+.5)/4,110,259+(x-259)*(p+.5)/4,59,blue,1.8);
        scale(X(0),127,X(35),127,35,5,7);
        W(366,20,u(area(j),"mm²"),gold,18);
        for(let k=0;k<=1;k++){
          const y=165+41*k;
          W(288,y,u(pressure[k],"kPa"),ink,16);
          R(333,y-7,130,14,bg,dim,3);
          R(333,y-7,18*q[k]*t/2,14,blue,"none",3);
          L(333+9*target[k],y-13,333+9*target[k],y+13,gold,3);
        }
      },
      live,
      judge(a){
        const flows=flow(a),error=flows.map((q,k)=>q-target[k]),ok=error.every(z=>near(z,0,.1));
        return liveResult(ok,flows.map((q,k)=>val(q,digits(q,target[k],.1,3))).join(" / ")+" mL/s",ok?
          "提高槽面會把兩次壓差各加上相同的量。放大支管開口則把兩次流量乘上同一倍率。":
          Math.sign(error[0])===Math.sign(error[1])?(error[0]>0?"兩檔都太多。縮小開口，留意比例會不會變。":"兩檔都太少。加大開口，留意比例會不會變。"):
          error[0]>error[1]?"慢檔流量佔比太高。降低槽面，讓原有喉壓的差別更明顯。":"慢檔流量佔比太低。提高槽面，讓兩檔流量的比例更接近一。");
      }
    };
  });

  kit.consequence.add("thermo1","把兩段氣體功送進冰杯",c=>{
    const [dA,dC]=pair(c),first=1000*(90-dA),all=first+1000*(10-dC);
    const sample=[[13,8],[29,18],[19,26]][c.round];
    const mass=i=>140+2*i,temp=j=>-2-j;
    // The chosen range always leaves some ice after A and none after C.
    const state=([i,j])=>{
      const m=mass(i),warm=-m*temp(j)*2.1;
      return [m-(first-warm)/334,(all-warm-334*m)/(4.2*m)];
    };
    const [ice,water]=state(sample).map(q=>val(q,1)),live=([i,j])=>u(mass(i),"g")+" · "+u(temp(j),"°C");
    const X=i=>68+4.1*i,Y=j=>36+5.9*j;
    return {
      ask:"讓 1000 份相同氣體各做 A、C，吸熱各 90、10 J。兩段輸出功全用來攪拌絕熱冰杯。冷凍架每層一根冰棒。抓刀頭選溫層，在棒上決定切到幾克。A 後要剩 "+ice+" ± 1 g 冰，C 後水溫要 "+water+" ± 0.8°C。",
      hint:"每段的功是吸熱減去實測內能變化。先把冰加熱到 0°C，再融化，最後才讓水升溫。冰、水的比熱各 2.1、4.2 J/(g·K)，熔化熱 334 J/g。",
      axes:[axis("取冰質量",45,6,k=>u(mass(k),"g")),axis("冰的初溫",28,3,j=>u(temp(j),"°C"))],
      example:sample,
      grips:()=>[{...pad(0,1,mesh(45,28,(i,j)=>[X(i),Y(j)]),gold),reach:27}],
      draw([i,j],t){
        const x=X(i),y=Y(j),[solid]=state([i,j]),m=mass(i);
        // All bars start at the same mass. The calibrated cutting
        // section starts at 140 g; the broken edge continues off scale.
        W(27,15,"°C",blue,16);
        W(153,15,u(temp(j),"°C")+" · "+u(m,"g"),gold,16);
        R(45,29,213,181,"#152f4c",steel,4);
        for(let k=0;k<=28;k++){
          const p=Y(k);
          L(52,p,X(45),p,k===j?ink:k%7?"#335978":"#598aba",4.2);
          if(k%7===0)W(24,p,temp(k),blue,16);
        }
        L(52,y,x,y,blue,5);
        for(const q of [53,58])L(q,y+4,q+3,y-4,bg,1.6);
        L(x,28,x,212,gold,1.5,true);
        L(x,y-9,x,y+9,ink,3.5);
        R(x-8,y-7,16,14,bg,gold,3);
        scale(X(0),211,X(45),211,45,5,5);
        for(let k=0;k<=45;k+=15)W(X(k),228,mass(k),dim,16);
        W(28,226,"g",ink,16);
        for(const k of [0,1]){
          const cx=317+100*k,base=179,qt=clamp(t*2-k);
          const amount=k?solid*(1-qt):m+(solid-m)*qt;
          const floor=base-92*m/230;
          R(cx-34,floor,68,base-floor,"#224a6a","none",2);
          R(cx-33,floor,66,92*amount/230,"#70c7f5","none",1);
          P([[cx-36,74],[cx-36,base],[cx+36,base],[cx+36,74]],dim,2.8);
          L(cx,57,cx,169,ink,2);
          const turn=19*Math.cos(3*tau*qt);
          L(cx-turn,169,cx+turn,169,ink,4);
          W(cx,33,k?"A + C":"A",ink,17);
          if(k){
            const actual=state([i,j])[1];
            R(cx+39,79,8,100,bg,dim,2);
            R(cx+39,179-actual*qt,8,actual*qt,red,"none",1);
            L(cx+35,179-water,cx+51,179-water,gold,2.6);
          }else L(cx-42,floor+92*ice/230,cx+42,floor+92*ice/230,gold,2,true);
          W(cx,208,k?u(water,"°C"):u(ice,"g"),gold,16);
        }
      },
      live,
      judge(a){
        const [left,T]=state(a),ok=near(left,ice,1)&&near(T,water,.8);
        return liveResult(ok,u(left,"g",digits(left,ice,1,2))+" · "+u(T,"°C",digits(T,water,.8,2)),ok?
          "冰水共存時溫度不變，攪拌功還是增加了內能。剩下的冰決定第二段有多少能量能用來升溫。":
          !near(left,ice,1)?(left>ice?"第一段殘冰過多。少切一點冰，或提高初溫。":"第一段融掉太多。增加冰量，或選更冷的一層。"):
          T>water?"殘冰接近，水溫過高。試著多取一些冰並調高初溫。":"殘冰接近，水溫過低。試著少取一些冰並調低初溫。");
      }
    };
  });

  kit.consequence.add("thermal-expansion","會提早接通的伸縮開關",c=>{
    const [a,b]=c.rows,perK=(a.ys[0]-b.ys[0])/(b.x-a.x);
    const [low,high,pivot,start]=[[12.5,17.5,50,6],[12.5,20,60,4.5],[25,30,75,6]][c.round];
    const left=i=>40+2.5*i,gap=j=>j/2,gain=i=>(150-left(i))/left(i);
    const rise=(i,T)=>T*perK*gain(i),over=val((high-low)*perK*gain((pivot-40)/2.5));
    const X=i=>52+2.2*left(i),Y=v=>79+7.6*v;
    const live=([i,j])=>u(left(i),"mm")+" / "+u(150-left(i),"mm")+" · "+u(gap(j),"mm");
    return {
      ask:"把兩梁的總伸長改推 150 mm 槓桿左端向上。拖支點與右端彈片。升溫 "+low+" K 時右端剛接觸，升到 "+high+" K 時再壓下 "+over+" mm。兩次位置各容許 0.18 mm。",
      hint:"用兩次縫寬的差除以溫升差，得到每度總伸長。槓桿右端的移動量是左端乘以右臂長除以左臂長。先比較兩次行程的差再定間隙。",
      axes:[axis("左臂長",32,28,k=>u(left(k),"mm")),axis("彈片間隙",28,2,k=>u(gap(k),"mm"))],
      example:[(pivot-40)/2.5,start*2],
      grips:()=>[rail(0,points(32,i=>[X(i),79]),mint),rail(1,points(28,j=>[438,Y(gap(j))]),gold)],
      draw([i,j],t){
        const y=Y(gap(j)),x=X(i),tip=Y(rise(i,high)*t),head=Y(-high*perK*t);
        const rest=Math.max(y,tip),initial=Y(rise(i,low));
        scale(52,60,382,60,30,5,-8);
        L(52,79,382,79,dim,2,true);
        L(52,Y(-low*perK),382,initial,blue,2.4,true);
        R(37,head,30,219-head,"#274052",dim,4);
        for(let k=0;k<4;k++)L(40,185+8*k,64,185+8*k,steel,4);
        L(52,head,382,tip,ink,5);
        P([[x-19,116],[x,79],[x+19,116]],mint,2,steel,true);
        C(x,79,8,mint);C(382,tip,5,ink);
        L(438,79,438,Y(14),steel,6);
        L(372,y,438,y,gold,2,true);
        P([[438,y],[414,y],[392,rest],[375,rest]],gold,4);
        C(438,y,7,gold);
        A(94,181,94,120,red,3);
        W(240,21,"← "+u(left(i),"mm")+"   "+u(150-left(i),"mm")+" →",ink,17);
        W(184,158,u(low,"K",1)+" → "+u(high,"K",1),blue,18);
        W(184,188,"Δ = "+u(over,"mm"),gold,18);
        W(184,217,"L = "+u(gap(j),"mm"),ink,17);
      },
      live,
      judge([i,j]){
        const first=rise(i,low)-gap(j),last=rise(i,high)-gap(j);
        const ok=near(first,0,.18)&&near(last,over,.18);
        return liveResult(ok,u(first,"mm",3)+" / "+u(last,"mm",3),ok?
          "移支點能改變每度行程。改變彈片高度只影響接通溫度。":
          Math.abs(last-first-over)>.36?(last-first>over?"兩次行程差太大，縮短右臂。":"兩次行程差太小，試著延長右臂。"):
          first+last>over?"右端平均壓得太深，把彈片下移。":"右端平均壓得太淺，把彈片上移。");
      }
    };
  });

  kit.consequence.add("surface-tension","印墨頭要開幾根管",c=>{
    const r=c.rows.map(row=>row.x),h=pair(c);
    // 1 mm³ = 1 μL. Capillaries rise from the same free surface.
    const area=r.map(x=>pi*x*x),inkPer=area.map((s,k)=>s*h[k]);
    const [target,limit]=[[235,10],[319,17.5],[443,22]][c.round];
    const sum=(a,f)=>a[0]*f[0]+a[1]*f[1];
    const qualify=a=>near(sum(a,inkPer),target,1)&&sum(a,area)<=limit;
    const best=points(14,i=>points(10,j=>[i,j])).flat().filter(qualify).sort(([i,j],[p,q])=>i+j-p-q)[0];
    const N=[14,10],at=(k,i,z=0)=>polar(128,123,(k?58:103)+z,pi*(.7+1.6*i/N[k]));
    const live=a=>a[0]+" × "+u(r[0],"mm")+" · "+a[1]+" × "+u(r[1],"mm");
    return {
      ask:"把兩種直立毛細管裝成印墨頭。墨水性質與水相同，管內液柱全數轉印。沿外圈開細管、內圈開粗管，取 "+target+" ± 1 μL，總孔面積不超過 "+limit+" mm²，開管數越少越好。",
      hint:"取墨量是截面積乘實測液柱高度。1 mm³ 就是 1 μL。比較一根粗管與三根細管，取墨量和總孔面積怎麼變？",
      axes:[axis("細管數",14,1),axis("粗管數",10,1)],
      example:best,
      grips:()=>N.map((n,k)=>rail(k,points(n,i=>at(k,i)),k?gold:blue)),
      draw(a,t){
        C(128,123,115,"#152f44",dim,2);
        for(let k=0;k<2;k++){
          const color=k?gold:blue;
          arc(128,123,k?58:103,.7*pi,2.3*pi,steel,4);
          for(let n=1;n<=N[k];n++){
            const [x,y]=at(k,n-.5),open=n<=a[k],size=k?10:4;
            C(x,y,size,open?color:bg,open?ink:dim,1.5);
            if(open)C(x,y,t*size*.47,bg);
          }
          const [x,y]=at(k,a[k]);
          L(...at(k,a[k],-10),...at(k,a[k],10),color,4);
          C(x,y,6,color);
        }
        W(128,108,a[0],blue,19);W(128,135,a[1],gold,19);
        for(let k=0;k<2;k++){
          const x=303+104*k,w=11*r[k]/r[0],color=k?gold:blue;
          const y=130-1.52*h[k];
          R(x-w/2,y,w,130-y,color,"none",0);
          for(const d of [-1,1])L(x+d*w/2,43,x+d*w/2,136,ink,1.7);
          W(x,21,u(r[k],"mm"),color,16);
          W(x,155,u(h[k],"mm"),ink,16);
        }
        L(252,130,463,130,blue,2.2);
        W(355,188,u(target,"μL"),ink,18);
        W(355,217,"≤ "+u(limit,"mm²"),dim,17);
      },
      live,
      judge(a){
        const volume=sum(a,inkPer),total=sum(a,area),ok=qualify(a)&&a[0]+a[1]===best[0]+best[1];
        return liveResult(ok,u(volume,"μL",2)+" · "+u(total,"mm²",3),ok?
          "管徑增為三倍，截面積是九倍，液柱高度約三分之一。因此粗管省根數，細管省面積。":
          !near(volume,target,1)?(volume<target?"墨量不足。粗管的液面低，取墨量卻較多。":"墨量過多。先把粗、細兩組的液柱體積分開算。"):
          total>limit?"墨量對了，截面太大。換成更多細管。":"孔面積還有餘裕。試著把幾根細管換成一根粗管。");
      }
    };
  });

  kit.consequence.add("u-tube-manometer","壓差換向也不溢出的雙槽",c=>{
    const [plus,minus]=[[1,.65],[.65,1.05],[1.2,1.05]][c.round];
    const [a,b]=c.rows,pressure=[a.x*plus,-b.x*minus];
    // An equal-bore arm moves half of the hydrostatic head. Multiplying
    // the applied pressures scales the *total* head, not either new arm.
    const heads=[2*a.ys[0]*plus,-2*b.ys[0]*minus];
    const bore=i=>1+i/4,start=j=>30+2*j;
    function level([i,j],k){
      const B=bore(i),L=heads[k]/(4+B);
      return [start(j)-B*L,start(j)+4*L];
    }
    const valid=a=>[0,1].every(k=>level(a,k).every(v=>v>=1-1e-8&&v<=99+1e-8));
    const best=points(32,i=>points(30,j=>[i,j])).flat().filter(valid).sort((x,y)=>y[1]-x[1])[0];
    const X=i=>213+20*bore(i),Y=h=>217-2*h;
    const live=([i,j])=>u(bore(i),"cm²")+" · "+u(start(j),"mm");
    return {
      ask:"左槽截面 4 cm²，兩槽高 100 mm。左側表壓改成 "+pressure.join("、")+" Pa，右通大氣。拖右槽水角改截面和初水位。兩次液面都要在 1～99 mm 內，初水位越高越好。",
      hint:"原等粗管的升幅只占液面差的一半。總液面差與壓差成正比。兩槽截面不同，降下和升起的體積仍相同。負壓時左槽升高。",
      axes:[axis("右槽截面",32,2,i=>u(bore(i),"cm²")),axis("起初水高",30,3,j=>u(start(j),"mm"))],
      example:best,
      grips:()=>[pad(0,1,mesh(32,30,(i,j)=>[X(i),Y(start(j))]),gold)],
      draw(a,t){
        const [i,j]=a,right=X(i),y=Y(start(j));
        R(66,y,80,216-y,"#1e4763","none",0);
        R(213,y,right-213,216-y,"#1e4763","none",0);
        R(146,209,67,7,blue,"none",1);
        P([[66,17],[66,217],[right,217],[right,17]],ink,2.8);
        P([[146,17],[146,209],[213,209],[213,17]],ink,2.8);
        scale(55,217,55,17,20,2,-8);
        for(let k=0;k<=100;k+=20)W(25,Y(k),k,dim,16);
        L(66,y,right,y,gold,2,true);
        for(let k=0;k<2;k++){
          const col=k?violet:mint,h=level(a,k);
          for(const [n,z] of h.entries()){
            const aa=n?213:66,bb=n?right:146;
            const y0=Y(clamp(start(j)+(z-start(j))*t,0,100));
            L(aa,y0,bb,y0,col,3,k===1);
            const pin=aa+(bb-aa)*(k?.7:.3);
            C(pin,y0,3.6,col,bg,1);
            const shown=start(j)+(z-start(j))*t;
            if(shown<1||shown>99)A(pin,y0+(shown>99?16:-16),pin,y0,red,2.7);
          }
          W(431,65+k*95,(k?"−":"+")+val(Math.abs(pressure[k])),col,17);
          W(431,87+k*95,"Pa",col,16);
        }
        C(right,y,6,ink,gold,2);
        W(106,229,"4 cm²",ink,16);
        W(277,229,u(bore(i),"cm²"),gold,16);
      },
      live,
      judge(a){
        const positive=level(a,0),negative=level(a,1);
        const ok=valid(a)&&a[1]===best[1];
        const readings=[positive,negative].map(r=>r.map(x=>val(x,3)).join("/")).join(" · ")+" mm";
        return liveResult(ok,readings,ok?
          "改右槽截面會重新分配升降量，不會改變同一壓差造成的總液面差。兩種方向都留有餘量。":
          Math.min(...positive,...negative)<1?"有一側的水會見底。提高初水位，或讓下降那側的截面變大。":
          positive[1]>99&&negative[0]>99?"兩次都太高。先減少注水。":
          positive[1]>99?"正壓時右側升得太高，試著加寬右槽。":
          negative[0]>99?"負壓時左側升得太高，試著縮窄右槽。":"兩次都安全，調整截面後還能把初水位提高。");
      }
    };
  });

  kit.consequence.add("newton-cooling","兩杯茶共用一座風洞",c=>{
    const tea=pair(c),room=22,q=val((tea[1]-room)/(tea[0]-room),3);
    const selected=[[6,10],[24,18],[13,30]][c.round];
    const share=i=>(4+i)/40,duration=j=>4+j/2;
    const temperatures=([i,j],t=1)=>tea.map((v,k)=>room+(v-room)*q**(duration(j)*t*(k?1-share(i):share(i))));
    const target=temperatures(selected).map(v=>val(v,1));
    const X=i=>56+200*share(i),roller=j=>polar(363,127,83,(125+6.5*j)*rad);
    const live=([i,j])=>"A "+val(100*share(i),1)+"% · B "+val(100*(1-share(i)),1)+"% · "+u(duration(j),"min");
    return {
      ask:"兩杯茶從先後兩個實測溫度同時進入 22°C 風洞。移隔熱帶分配兩杯的露出面積，合計一整杯。轉送帶輪調時間。出風洞時，A、B 須依序為 "+target.join("、")+"°C，各容許 0.15°C。",
      hint:"由兩次讀數與 22°C 的溫差比，求全露出一分鐘的保留率，取三位小數。散熱常數正比於露出比例，露出四成吹十分鐘相當於全露出四分鐘。",
      axes:[axis("A 杯露出比例",32,1,i=>val(100*share(i),1)+"%"),axis("送帶時間",40,1,j=>u(duration(j),"min"))],
      example:selected,
      grips:()=>[rail(0,points(32,i=>[X(i),116]),gold),rail(1,points(40,roller),mint)],
      draw([i,j],t){
        const x=X(i),T=temperatures([i,j],t);
        for(let k=0;k<2;k++){
          const h=41+104*k,col=k?blue:gold;
          R(56,h,200,43,"#573830",dim,4);
          const cover=k?x-56:256-x;
          R(k?56:x,h,cover,43,steel,ink,2);
          for(let f=1;f<24;f++){
            const z=56+8*f;
            if(k?z>=x:z<=x)A(z,h+34,z,h+10,col,1.6);
          }
          W(27,h+20,k?"B":"A",col,19);
          W(156,h+(k?66:-21),u(tea[k],"°C")+" → "+u(target[k],"°C"),ink,17);
          L(46,98+34*k,264,98+34*k,steel,6);
          const y=T[k]-room;
          L(10,h+43,10,h+43-1.85*y,col,4);
        }
        scale(76,108,236,108,32,4,7);
        L(x,38,x,190,gold,3.3);R(x-9,103,18,25,steel,gold,3);
        C(363,127,88,bg,steel,2);
        arc(363,127,83,125*rad,385*rad,mint,3);
        for(let n=0;n<=40;n+=2)L(...roller(n),...polar(363,127,n%8?77:69,(125+6.5*n)*rad),ink,1.6);
        L(363,127,...roller(j),mint,3);
        C(363,127,32,steel,dim);
        for(let n=0;n<4;n++)L(363,127,...polar(363,127,29,n*pi/2+tau*t),ink,2.4);
        W(367,19,u(duration(j),"min"),mint,19);
      },
      live,
      judge(a){
        const T=temperatures(a),d=T.map((v,k)=>v-target[k]),ok=d.every(x=>near(x,0,.15));
        return liveResult(ok,T.map(v=>val(v,3)).join(" / ")+"°C",ok?
          "共用的時間決定總散熱機會。調整隔熱帶才會讓一杯冷得快、另一杯冷得慢。":
          d.every(x=>x>0)?"兩杯都偏暖，延長送帶時間。":
          d.every(x=>x<0)?"兩杯都太冷，縮短送帶時間。":
          d[0]>d[1]?"A 杯相對偏暖。多露出一些 A 杯，替 B 杯遮住相同面積。":"B 杯相對偏暖。增加 B 杯的露出面積。");
      }
    };
  });

  kit.consequence.add("wave-types","把掃描照片倒帶",c=>{
    const [a,b]=c.rows,wavelength=2*(b.x-a.x),amp=(a.ys[0]-b.ys[0])/2;
    const wanted=[[4,14],[12,1],[9,29]][c.round];
    const stamp=([i,j],s)=>(i+(20+j-i)*s)/10;
    const trace=(q,s)=>amp*Math.sin(tau*(4*s-2*stamp(q,s))/wavelength);
    const residual=q=>Math.max(...points(40,(_,s)=>Math.abs(trace(q,s)-trace(wanted,s))));
    const X=s=>36+189*s,Y=t=>22+39*t;
    const ends=q=>[0,1].map(s=>val(trace(q,s),2)).join(" / ")+" cm";
    const live=q=>u(stamp(q,0),"s")+" → "+u(stamp(q,1),"s")+" · 目前左右 "+ends(q);
    return {
      ask:"峰谷來自同一張照片，繩波向右每秒走 2 m。相機從左至右等速掃過 4 m。拖左圖兩端的取樣時刻，重現右圖虛線。虛線左、右端的高度為 "+ends(wanted)+"。每 10 cm 比一次，高度各容許 0.4 cm。",
      hint:"峰到相鄰谷是半個波長。時空圖中金線是相機，斜帶才是波。掃到位置 x 時，用最初的波形讀 x−2t。在波峰之前或之後掃到，照片會不同。虛線在 0、1、2、3、4 m 的高度依序約為 "+points(4,(_,s)=>val(trace(wanted,s),1)).join("、")+" cm。",
      axes:[axis("左端時刻",20,20,k=>u(k/10,"s")),axis("右端時刻",30,0,k=>u(2+k/10,"s"))],
      example:wanted,
      grips:()=>[rail(0,points(20,k=>[X(0),Y(k/10)]),gold),rail(1,points(30,k=>[X(1),Y(2+k/10)]),mint)],
      draw(a,t){
        R(36,22,189,195,"#17334c",dim,2);
        for(let n=0;n<=5;n++){
          L(36,Y(n),225,Y(n),steel,1.5);W(13,Y(n),n,dim,16);
        }
        for(let i=-3;i<1;i++)for(let k=0;k<2;k++){
          const z=(k?.75:.25)+i,lo=Math.max(0,-2*z),hi=Math.min(5,2*(1-z));
          if(hi>lo)L(X(z+lo/2),Y(lo),X(z+hi/2),Y(hi),k?blue:mint,3);
        }
        W(130,11,"4 m",ink,16);
        W(130,229,"t (s) ↓",dim,16);
        L(36,Y(stamp(a,0)),225,Y(stamp(a,1)),gold,3.2);
        C(X(t),Y(stamp(a,t)),5,ink);
        const at=(q,s)=>[261+198*s,120-21*trace(q,s)];
        W(360,24,"+3 cm",mint,17);W(360,214,"−3 cm",blue,17);
        L(261,120,459,120,dim,1.3);
        for(const y of [57,183])L(261,y,459,y,steel,1.7,true);
        for(let k=0;k<40;k+=2)L(...at(wanted,k/40),...at(wanted,(k+1)/40),ink,3);
        P(points(100,(_,s)=>at(a,s*t)),gold,2.6);
        C(...at(a,t),5,gold);
      },
      live,
      judge(a){
        const error=residual(a),ok=error<=.4+1e-8&&stamp(a,1)>stamp(a,0);
        return liveResult(ok,"Δ = "+u(error,"cm",3),ok?
          "掃描相機在不同時間讀不同位置。掃得比波慢時，照片甚至可能把峰谷順序反過來。":
          near(stamp(a,1),stamp(a,0))?"兩端同時記錄，沒有從左掃到右。":
          Math.abs(trace(a,0)-trace(wanted,0))>.4?"左端高度不同。先看原來的繩結在取樣時是往上還是往下。":
          "開頭接近，後面沒有對上。金線若平行於斜帶，拍到的會是同一相位。");
      }
    };
  });

  kit.consequence.add("resonance-tube","給雙管風琴打孔",c=>{
    const base=pair(c),[sum,diff,duet]=[[5,1,[2,3]],[7,5,[6,1]],[15,5,[10,5]]][c.round];
    const total=sum*base[0],apart=diff*base[0],pitch=k=>12+4*k;
    const tones=a=>a.map(k=>25500/pitch(k));
    const X=i=>51+1.4*pitch(i),Y=j=>48+1.4*pitch(j);
    // Either set both pitches with the crossing punch or hold one fixed
    // and move the other tape's leading perforation.
    const die=mesh(27,27,(i,j)=>[X(i),Y(j)]);
    const tapes=[points(27,i=>[X(i),30]),points(27,j=>[31,Y(j)])];
    const live=a=>a.map(n=>u(pitch(n),"mm")).join(" · ")+" → "+tones(a).map(x=>val(x,1)).join(" / ")+" Hz";
    return {
      ask:"兩管的基音都是 "+base[0]+" Hz。兩條垂直交錯的紙帶以 25.5 m/s 前進，每過一孔吹一下。拖金色沖頭同時定兩個孔距，也能單拉橫帶的藍孔或直帶的綠孔。右圖有壓力波才表示共鳴。兩管都要共鳴，頻率和為 "+total+" Hz，頻差 "+apart+" Hz。",
      hint:"每秒通過的孔數是送帶速度除以孔距。開管可選基音的任何正整數倍，單端閉管只取奇數倍。由和與差找出兩個音，再分給兩管。",
      axes:[axis("開管孔距",27,24,k=>u(pitch(k),"mm")),axis("閉管孔距",27,3,k=>u(pitch(k),"mm"))],
      example:duet.map(n=>(25500/(base[0]*n)-12)/4),
      grips:()=>[{...pad(0,1,die,gold),reach:28},
        {...rail(0,tapes[0],blue),reach:22},{...rail(1,tapes[1],mint),reach:22}],
      draw(a,t){
        const [i,j]=a,x=X(i),y=Y(j),f=tones(a);
        R(17,15,219,30,steel,dim,3);
        R(16,15,30,216,steel,dim,3);
        scale(X(0),51,X(27),51,27,3,6);scale(52,Y(0),52,Y(27),27,3,-6);
        for(let k=0;k<2;k++){
          const d=1.4*pitch(a[k]),color=k?mint:blue;
          for(let q=0;q<=168;q+=d)C(k?31:51+q,k?48+q:30,5,bg,color,1.7);
          const y0=62+110*k,ratio=f[k]/base[k],n=Math.round(ratio);
          W(352,y0-40,(k?"閉管":"開管")+" · "+u(f[k],"Hz",1),color,17);
          // For equal fundamentals the closed pipe is half as long.
          const length=k?99:198;
          for(const dy of [-23,23])L(258,y0+dy,258+length,y0+dy,dim,3);
          if(k)L(258+length,y0-23,258+length,y0+23,mint,4);
          const mode=near(ratio,n)&&(!k||n%2===1);
          L(258,y0,258+length,y0,steel,1.4,true);
          if(mode)P(points(120,(_,s)=>[258+length*s,y0-19*Math.sin(pi*n*s/(k?2:1))*Math.cos(tau*n*t)]),color,2.5);
          W(302,y0+39,k?"L/2":"L",dim,16);
          W(406,y0+39,"f/f₀ = "+val(ratio,2),mode?color:ink,16);
        }
        L(31,y,x,y,mint,2.4,true);L(x,30,x,y,blue,2.4,true);
        R(x-10,y-10,20,20,steel,gold,3);
        C(x,30,7,"none",blue,2);C(31,y,7,"none",mint,2);
      },
      live,
      judge(a){
        const f=tones(a),[n,m]=f.map((x,i)=>x/base[i]);
        const open=near(n,Math.round(n)),closed=near(m,Math.round(m))&&Math.round(m)%2===1;
        const ok=open&&closed&&near(f[0]+f[1],total)&&near(Math.abs(f[0]-f[1]),apart);
        return liveResult(ok,f.map(x=>val(x,2)).join(" / ")+" Hz",ok?
          "基音相同，允許的倍頻仍不相同。閉管的封口是壓力腹，開口是壓力節。":
          !open?"橫帶沒有送出開管基音的整數倍。縮短孔距會提高頻率。":
          !closed?"直帶需要讓閉管共鳴。封口迫使它只能接受奇數倍頻。":
          "兩管都共鳴了。用兩個目標的和與差，檢查各管選到哪個音。");
      }
    };
  });

  kit.consequence.add("air-column-resonance","共鳴峰一起移動了嗎",c=>{
    const [first,second]=c.rows,setting=[[6,7],[17,19],[11,39]][c.round];
    const aperture=i=>.5+i/10,thermal=j=>271+2*j;
    // Fixed fork. In the same gas, λ scales as sqrt(T). For a single
    // unflanged mouth the idealized end correction is a constant 0.6 r.
    const peaks=([i,j])=>[first.x,second.x].map(x=>x*Math.sqrt(thermal(j)/289)-.6*aperture(i));
    const aim=peaks(setting).map(x=>val(x,2));
    const rad=i=>22+4.4*i,Y=j=>207-4*j;
    const live=([i,j])=>"r = "+u(aperture(i),"cm")+" · "+u(thermal(j),"K");
    return {
      ask:"原兩峰在 289 K，忽略管口修正。換成同種氣體、有修正的管，音叉不變。拉管口右緣和溫度計，使前兩個共鳴長為 "+aim.join("、")+" cm，各容許 0.08 cm。",
      hint:"同頻時，熱力學溫度提高，兩個理想峰長都按 √(T／289) 放大。開口端使有效長多 0.6 倍半徑。先用峰距求溫度，再看兩個峰一起移了多少。",
      axes:[axis("管口半徑",25,22,k=>u(aperture(k),"cm")),axis("氣體溫度",44,1,k=>u(thermal(k),"K"))],
      example:setting,
      grips:()=>[rail(0,points(25,k=>[158+rad(k),70]),gold),rail(1,points(44,k=>[414,Y(k)]),red)],
      draw([i,j],t){
        const r=rad(i),p=peaks([i,j]),a=158-r,b=158+r,base=70;
        W(158,18,"r = "+u(aperture(i),"cm"),gold,17);
        W(365,16,u(thermal(j),"K"),red,17);
        for(const x of [a,b])L(x,base,x,212,ink,3);
        L(158,base,b,base,gold,3.2);
        L(a,base,158,base,dim,1.3,true);
        L(158,54,158,185,steel,1.6,true);
        for(let d=0;d<=2;d++)arc(158,63,11+8*((d+t)%3),pi,2*pi,blue,1.7,18);
        const h=Y(j);
        R(406,28,16,183,bg,dim,7);
        R(408,h,12,213-h,red,"none",4);
        C(414,214,12,red,dim);
        scale(434,207,434,31,44,4,9);
        for(let k=0;k<2;k++){
          const y=base+1.57*p[k],col=k?blue:mint;
          if(k)R(a+2,y,2*r-4,212-y,"#174568","none",0);
          L(a,y,b,y,col,3,k===0);
          C(158,y,4,col);
          L(b,y,343,y,col,1.6,true);
          L(334,base+1.57*aim[k],354,base+1.57*aim[k],gold,3.2);
          W(344,83+74*k,u(aim[k],"cm"),ink,16);
        }
        W(162,227,p.map((x,k)=>val(x,digits(x,aim[k],.08,3))).join(" / ")+" cm",ink,17);
      },
      live,
      judge(a){
        const [x,y]=peaks(a),gap=(y-x)-(aim[1]-aim[0]),ok=near(x,aim[0],.08)&&near(y,aim[1],.08);
        return liveResult(ok,u(x,"cm",digits(x,aim[0],.08,3))+" / "+u(y,"cm",digits(y,aim[1],.08,3)),ok?
          "半徑改變兩個峰的共同偏移。溫度改變波長，連兩峰的差也會變。":
          Math.abs(gap)>.16?(gap>0?"兩峰距離過大。先替氣體降溫。":"峰距太小。要先讓氣體升溫。"):
          x+y>aim[0]+aim[1]?"兩峰整體偏長。加大管口修正，並檢查峰距。":"兩峰整體偏短。縮小管口修正，並檢查峰距。");
      }
    };
  });

  kit.consequence.add("echo-ultrasound","兩次回波定位一顆珠子",c=>{
    const [a,b]=c.rows,speed=val(2*(b.x-a.x)/(b.ys[0]-a.ys[0]),0),dead=b.ys[0];
    const point=[[22,35],[48,38],[32,22]][c.round];
    const delay=([i,j])=>[0,64].map(x=>2*Math.hypot(i-x,j)/speed);
    const heard=delay(point).map(t=>val(t,2));
    const Y=j=>34+3.8*j;
    // The two projections use one common length scale. Circles follow
    // outgoing (one-way) fronts. Only the lower half-space is accessible.
    const X0=i=>90+3.8*i;
    const live=([i,j])=>"("+i+", "+j+") cm";
    return {
      ask:"兩探頭相隔 64 cm，依序各自發射並接收同一顆珠子的回波，分別在 "+heard.join("、")+" ms 收到。用原兩筆推算聲速，取整數 cm/ms。拖珠子到下方的定位點，兩次時差各容許 0.06 ms。",
      hint:"聲速是兩倍板距差除以時間差。每次往返時間折半再乘聲速，才得到圓的半徑。兩個探頭各限制珠子在一個圓上，落在近端盲區就收不到。",
      axes:[axis("從 A 向右",72,2,k=>u(k,"cm")),axis("向下距離",50,4,k=>u(k,"cm"))],
      example:point,
      grips:()=>[pad(0,1,mesh(72,50,(i,j)=>[X0(i),Y(j)]),gold)],
      draw(a,t){
        const [i,j]=a,x=X0(i),y=Y(j);
        for(let k=0;k<=50;k+=10)L(90,Y(k),X0(72),Y(k),steel,1.5);
        for(let k=0;k<=70;k+=10)L(X0(k),34,X0(k),224,steel,1.3);
        for(const [k,u0] of [0,64].entries()){
          const h=X0(u0),col=k?mint:blue;
          R(h-12,28,24,7,col,dim,2);
          W(h,13,(k?"B  ":"A  ")+u(heard[k],"ms"),col,17);
          L(h,35,x,y,col,1.8,true);
          const d=3.8*speed*dead/2;
          arc(h,34,d,k?Math.acos((373-h)/d):0,k?pi:Math.acos((64-h)/d),dim,1.8);
          const theta=Math.atan2(y-34,x-h),r=clamp(t*2-k)*3.8*speed*heard[k]/2;
          // A fan around the attempted direction visualises timing error.
          const lo=Math.max(0,theta-.35),hi=Math.min(pi,theta+.35);
          if(r>.1){
            let group=[];
            for(let n=0;n<=40;n++){
              const q=polar(h,34,r,lo+(hi-lo)*n/40);
              if(q[0]>64&&q[0]<373&&q[1]<235)group.push(q);
              else{if(group.length>1)P(group,col,2.6);group=[]}
            }
            if(group.length>1)P(group,col,2.6);
          }
        }
        C(x,y,7,steel,gold,2.5);
        W(214,14,"64 cm",ink,16);
        for(let n=0;n<=50;n+=10)W(45,Y(n),n,dim,16);
        W(425,66,"x = "+i,ink,16);
        W(425,98,"y = "+j,ink,16);
        W(425,132,"cm",dim,16);
      },
      live,
      judge(a){
        const dt=delay(a),errors=dt.map((z,k)=>z-heard[k]),ok=errors.every(x=>near(x,0,.06))&&dt.every(q=>q>=dead);
        const value=dt.map((x,k)=>x<dead?"盲區":u(x,"ms",digits(x,heard[k],.06,3))).join(" / ");
        return liveResult(ok,value,ok?"每一筆回波只能給出距離。兩圓相交後，再用珠子在探頭下方的條件排除鏡像。":
          dt.some(x=>x<dead)?"珠子太靠近探頭，回波落在盲區。":
          errors.every(x=>x>0)?"兩次都太晚，試著把珠子往上拉。":
          errors.every(x=>x<0)?"兩次都太早，珠子應該在更下方。":
          errors[0]>0?"到 A 太遠、到 B 太近，往左移。":"到 B 太遠、到 A 太近，往右移。");
      }
    };
  });

  kit.consequence.add("string-harmonic-spectrum","一段會互相抵消的拾音膜",c=>{
    const [a,b]=c.rows,[reject,listen]=[[b.x,a.x],[a.x,2*a.x/3],[b.x,2*b.x/3]][c.round];
    // Equal sensitivity per unit length. Integrating a unit-amplitude
    // displacement over the patch gives an equivalent length in cm.
    const signal=([i,j],f)=>{
      const phase=pi*f/100;
      return 100*Math.abs(Math.cos(i*phase/60)-Math.cos((i+j+4)*phase/60))/phase;
    };
    const valid=a=>a[0]+a[1]+4<=60&&signal(a,reject)<=.5+1e-9;
    const possible=points(56,i=>points(20,j=>[i,j])).flat();
    const best=possible.filter(valid).sort((x,y)=>signal(y,listen)-signal(x,listen))[0];
    const amount=signal(best,listen),X=i=>31+5*i;
    const wave=(k,m)=>Math.sin((k?listen:reject)*pi*m/6000);
    const z=(k,m)=>(k?173:55)-30*(m<=60?wave(k,m):0);
    const left=i=>[X(i),z(0,i)],right=(i,j)=>[X(i+j+4),z(1,i+j+4)];
    // Split the integral at the nodes. The two filled bars show what
    // cancels, not the magnitude of every sampled displacement.
    function parts(k,start,end){
      const w=(k?listen:reject)*pi/100;
      const piece=[0,0],step=60*pi/w;
      let a=start;
      for(let n=1;a<end;n++){
        const b=Math.min(end,n*step);
        if(b<=a)continue;
        const q=100*(Math.cos(w*a/60)-Math.cos(w*b/60))/w;
        piece[q<0?1:0]+=Math.abs(q);a=b;
      }
      return piece;
    }
    const live=([i,j])=>i+"/60 m → "+(i+j+4)+"/60 m";
    return {
      ask:"原本 1/3 m 處的點探頭在 "+a.x+"、"+b.x+" Hz 都沒反應。短膜起初以探頭為中心。沿上方波形移金色左端，整片跟著走。沿下方波形拉綠色右端調長度，膜不得超出弦。"+reject+" Hz 的等效振動長度至多 0.5 cm，"+listen+" Hz 至少達可行最大值的 98%。",
      hint:"弦長 1 m，基頻 100 Hz。位移按 sin(nπx) 起伏，n 是倍頻數，x 用 m。右圖兩條色帶是正負面積，等長就抵消。膜先把正負面積相加才取絕對值。等效長度是兩端 cos(nπx) 的差取絕對值，再乘 100／(nπ)。",
      axes:[axis("膜的左端",56,18,k=>k+"/60 m"),axis("放膜長度",20,0,k=>(k+4)+"/60 m")],
      example:best,
      grips:([i])=>[{...rail(0,points(56,left),gold),reach:31},
        {...rail(1,points(20,j=>right(i,j)),mint),reach:31}],
      draw([i,j],t){
        const end=i+j+4,limit=Math.min(60,end),probe=i+(limit-i)*t;
        for(let k=0;k<2;k++){
          const y=k?173:55,Y=q=>z(k,q);
          L(31,y,331,y,dim,1.6,true);
          for(let m=i;m<probe;m++){
            const q=m+.5;
            L(X(q),y,X(q),Y(q),Y(q)<y?"#26795e":"#784650",4.7);
          }
          P(points(120,(_,s)=>[X(s*60),Y(s*60)]),ink,2);
          C(X(probe),Y(probe),4,k?mint:blue);
          const y0=k?119:45;
          W(405,y0-23,u(k?listen:reject,"Hz"),k?mint:blue,16);
          for(const [n,q] of parts(k,i,limit).entries()){
            const h=y0+23*n;
            L(367,h,463,h,steel,7);
            L(367,h,367+2.4*q,h,n?red:mint,6);
            W(353,h,n?"−":"+",n?red:mint,16);
          }
        }
        R(X(i),108,5*(limit-i),14,"#594826",gold,2);
        scale(31,127,331,127,60,5,9);
        L(X(i),23,X(i),209,gold,2);
        L(X(end),end>60?161:115,...right(i,j),end>60?red:mint,2);
        if(end>60){
          L(X(limit),115,X(limit),161,red,2,true);L(X(limit),161,X(end),161,red,3,true);
          L(X(limit),173,X(end),173,red,1.5,true);
        }
        C(...left(i),6,gold,bg);C(...right(i,j),6,mint,bg);
        W(182,227,live([i,j]),gold,16);
      },
      live,
      judge(a){
        const low=signal(a,reject),gain=signal(a,listen),ok=valid(a)&&gain>=.98*amount-1e-8;
        return liveResult(ok,a[0]+a[1]>56?live(a):u(low,"cm",3)+" / "+u(gain,"cm",3),ok?
          "正負面積抵消時，膜不一定放在波節。保留的模態要讓同方向的面積盡量相加。":
          a[0]+a[1]>56?"膜已超出弦，先收回一點或把左端向左移。":
          low>.5?"上方兩色面積仍不相等。試著讓膜的兩端落在相同餘弦值。":
          "上方抵消了，下方也少了訊號。保留上方對稱，試著讓下方多蓋一個同向波腹。");
      }
    };
  });

  kit.consequence.add("ripple-tank","讓造波耙切換傳播方向",c=>{
    const v=val(c.rows.reduce((s,r)=>s+6*r.ys[0]/Math.sin(r.x*rad),0),1);
    const [sine,extra]=[[.6,60],[.75,50],[.9,20]][c.round];
    const spacing=i=>1+i/10,delay=j=>10+j*5;
    const project=([i,j],add=0,speed=v)=>speed*(delay(j)+add)/(1000*spacing(i));
    const normal=a=>near(project(a),sine,.015);
    const pass=a=>normal(a)&&project(a,extra)>1+1e-9&&project(a,extra,12)<1-1e-9;
    const best=points(40,i=>points(44,j=>[i,j])).flat().filter(pass).sort((a,b)=>b[0]-a[0])[0];
    // A contact sweeps at one revolution per second. Its first two
    // pins encode radius difference (comb pitch) and phase (time delay).
    const centre=[240,296],phi=ms=>tau*(ms-120)/1000-pi/2;
    const R0=88,radius=i=>R0+38*spacing(i),pin=(i,j)=>polar(...centre,radius(i),phi(delay(j)));
    const cams=mesh(40,44,pin);
    const live=([i,j])=>u(spacing(i),"cm")+" · "+u(delay(j),"ms");
    return {
      ask:"1 Hz 的造波耙沿界面排列。掃臂每秒順時針轉一圈。移第二根撞釘，與白釘的半徑差是齒距，掃過的角度決定逐齒延遲。快區的波相對法線的夾角，正弦要為 "+sine+" ± 0.015。每齒再延遲 "+extra+" ms 時，只能在慢區傳播。齒距越大越好。",
      hint:"由兩次入射角及所需正弦值，用慢區 12 cm/s 反推快區波速，取到 0.1 cm/s。從白釘到金釘走過幾分之一圈，兩齒就差幾分之一秒。所需正弦值是波速乘延遲秒數，再除以齒距。切換後快區須大於 1，慢區仍小於 1。",
      axes:[axis("耙齒間距",40,4,k=>u(spacing(k),"cm")),axis("逐齒延遲",44,3,k=>u(delay(k),"ms"))],
      example:best,
      grips:()=>[{...pad(0,1,cams,gold),reach:23}],
      draw(a,t){
        const [i,j]=a,angle=phi(delay(j)),r=radius(i),a0=phi(0),a1=phi(230);
        const edge=h=>points(60,(_,s)=>polar(...centre,h,a0+(a1-a0)*s));
        P([...edge(281),...edge(R0).reverse()],steel,2,"#122c42",true);
        for(let k=0;k<=40;k+=5)arc(...centre,radius(k),a0,a1,k%10?steel:dim,1.3);
        for(let k=0;k<=46;k++){
          const theta=phi(5*k);
          L(...polar(...centre,k%5?271:R0,theta),...polar(...centre,281,theta),steel,1.6);
        }
        arc(...centre,r,a0,angle,gold,2.8);
        arc(...centre,R0,a0,angle,ink,2);
        L(...polar(...centre,R0,angle),...pin(i,j),gold,3.5);
        for(let k=0;k<=10+i;k++)L(...polar(...centre,R0+3.8*k,angle),...polar(...centre,R0+3.8*k,angle+.025),gold,k%5?1.3:2.4);
        const phase=phi(230*t);
        L(...polar(...centre,R0,phase),...polar(...centre,282,phase),blue,2.5);
        C(...polar(...centre,R0,a0),6,ink);
        C(...pin(i,j),6,gold,ink,2);
        if(phase>=angle)C(...pin(i,j),12,"none",blue,2);
        W(243,225,u(spacing(i),"cm"),ink,16);
        W(56,22,"1 Hz",blue,17);
        W(421,22,u(delay(j)*.36,"°",1),gold,17);
        for(const k of [0,1]){
          const x=k?430:50,h=186,add=k?extra:0,slow=project(a,add,12),fast=project(a,add);
          R(x-43,h-30,86,60,bg,steel,3);
          R(x-42,h,84,29,"#17425b","none",1);
          L(x-42,h,x+42,h,ink,2);
          L(x,h-28,x,h+28,dim,1.4,true);
          if(slow<=1)A(x,h,...polar(x,h,26,-pi/2+Math.asin(slow)),gold,2.4);
          else L(x,h-5,x+30,h-5,red,3.4,true);
          if(fast<=1)A(x,h,...polar(x,h,26,pi/2-Math.asin(fast)),mint,2.8);
          else L(x,h+5,x+30,h+5,red,3.4,true);
          W(x,142,u(delay(j)+add,"ms"),ink,16);
          W(x,227,val(fast,4),fast<=1?mint:red,16);
        }
      },
      live,
      judge(a){
        const slow=project(a,extra,12),fast=project(a,extra),ok=pass(a)&&a[0]===best[0];
        return liveResult(ok,"原快區 "+val(project(a),4)+" → 慢／快 "+val(slow,4)+" / "+val(fast,4),ok?
          "同一列波峰在界面的推進速度仍比慢區波速快，卻追不上快區波速。快區不再有傳播波。":
          !normal(a)?(project(a)>sine?"原來的夾角偏大或已無傳播波。縮短延遲或拉開齒距。":"原來的夾角太小。加大延遲或縮短齒距。"):
          slow>=1?"切換後連慢區都無法向前傳播。增加齒距，降低額外延遲的影響。":
          fast<=1?"切換後快區仍有波。讓額外延遲占更大的比例。":"兩種情況都符合，維持延遲與齒距的比值還能拉開一點。");
      }
    };
  });

  kit.consequence.add("snell","稜鏡也會改變光束寬度",c=>{
    const [glass,air]=pair(c),n=val(Math.sin(air*rad)/Math.sin(glass*rad),2);
    const setting=[[10,3],[23,15],[12,17]][c.round];
    const incident=i=>10+i*2,apex=j=>24+j*2;
    function trace([i,j]){
      const theta=incident(i)*rad,A=apex(j)*rad,r=Math.asin(Math.sin(theta)/n),q=A-r;
      const sinOut=n*Math.sin(q);
      const e=Math.abs(sinOut)<1?Math.asin(sinOut):null;
      const width=e==null?0:Math.cos(r)*Math.cos(e)/(Math.cos(theta)*Math.cos(q));
      return {theta,A,r,q,e,width,turn:e==null?null:(theta+e-A)/rad};
    }
    const goal=trace(setting),angle=val(goal.turn,1),ratio=val(goal.width,2);
    const light=i=>polar(140,116,110,pi-incident(i)*rad);
    const facet=j=>polar(140,28,184,pi/2-apex(j)*rad);
    const live=([i,j])=>"i = "+incident(i)+"° · A = "+apex(j)+"°";
    return {
      ask:"用剛才兩個可逆出射角求玻璃折射率，取到小數第二位。轉光源和稜鏡右下角。出射光須偏向底面 "+angle+" ± 0.75°，光束寬度變為 "+ratio+" ± 0.04 倍。寬度垂直於光束量。",
      hint:"入射角 i 折入玻璃成 r，第二面入射角 q＝頂角 A−r。由玻璃射到空氣成 e。偏向角是 i＋e−A。每過一面，寬度乘出射角餘弦除以入射角餘弦。",
      axes:[axis("入射角",30,1,i=>incident(i)+"°"),axis("稜鏡頂角",19,16,j=>apex(j)+"°")],
      example:setting,
      grips:()=>[rail(0,points(30,light),blue),rail(1,points(19,facet),gold)],
      draw(a,t){
        const [i,j]=a,{theta,A:roof,r,q,e}=trace(a);
        const tip=facet(j),origin=light(i);
        P([[140,28],[140,224],tip],blue,2,"#133452",true);
        arc(140,116,110,110*rad,170*rad,dim,2);
        L(15,116,183,116,dim,1.7,true);
        arc(140,28,40,pi/2-roof,pi/2,gold,2);
        for(const z of [-4,0,4]){
          const yi=116+z/Math.cos(theta),d=(yi-28)*Math.cos(r)/Math.cos(q);
          const x=140+Math.sin(roof)*d,y=28+Math.cos(roof)*d;
          const col=z?mint:ink;
          L(origin[0]+z*Math.sin(theta),origin[1]+z*Math.cos(theta),140,yi,col,1.8);
          L(140,yi,x,y,col,1.8);
          const out=e==null?pi-2*roof+r:e-roof;
          const dx=Math.cos(out),dy=Math.sin(out);
          // A totally reflected ray stays inside the prism. Stop at
          // the base or next interface instead of drawing through it.
          const slope=(tip[1]-224)/(tip[0]-140),towardsBase=dy-slope*dx;
          const base=towardsBase>0?(224-y+slope*(x-140))/towardsBase:Infinity;
          const h=Math.min(e==null?Math.min(45,base,dx<0?(140-x)/dx:Infinity):(324-x)/dx,
            Math.sin(out)>0?(221-y)/Math.sin(out):(y-10)/Math.max(1e-8,-Math.sin(out)));
          L(x,y,...polar(x,y,h,out),e==null?red:col,1.8);
          if(!z)C(...polar(x,y,h*t,out),3.8,ink);
        }
        R(origin[0]-9,origin[1]-8,18,16,steel,blue,3);
        C(...tip,8,steel,gold);
        L(333,19,333,218,steel,2);
        W(406,29,"i = "+incident(i)+"°",blue,18);
        W(406,65,"A = "+apex(j)+"°",gold,18);
        W(406,112,"◎ δ = "+angle+"°",ink,17);
        W(406,146,"◎ × "+ratio,ink,18);
        L(360,173,360,197,dim,5);
        if(e!=null)L(437,185-12*trace(a).width,437,185+12*trace(a).width,mint,5);
        A(374,185,421,185,ink,2);
      },
      live,
      judge(a){
        const p=trace(a),ok=p.e!==null&&near(p.turn,angle,.75)&&near(p.width,ratio,.04);
        return liveResult(ok,p.e==null?live(a):val(p.turn,3)+"° · × "+val(p.width,4),ok?
          "兩次折射都會改變寬度。只有在兩面角度互換時，兩個寬度倍率才正好抵消。":
          p.e==null?"在第二面全反射，先降低頂角或增加入射角。":
          !near(p.turn,angle,.75)?(p.turn>angle?"偏向太多，先減小頂角。":"偏向不足，先加大頂角。"):
          p.width>ratio?"偏向合格，光束太寬。減小第一面的入射角再微調頂角。":"偏向合格，光束太窄。增加第一面的入射角再微調頂角。");
      }
    };
  });

  kit.consequence.add("mirror","剪出眼睛真正用到的鏡面",c=>{
    const [eye,offset,centre]=[[20,5,0],[40,-4,1],[52,1,-1]][c.round];
    const rows=c.rows.map(r=>{
      const m=r.ys[0],q=m*r.x;
      const tips=[m*(centre-1),m*(centre+1)];
      const onMirror=tips.map(z=>(q*offset+eye*z)/(q+eye));
      return {m,q,tips,onMirror};
    });
    const visible=rows.flatMap(r=>r.onMirror);
    const bottom=Math.min(...visible),top=Math.max(...visible),step=i=>(i-22)/4;
    const first=Math.floor(4*bottom)+22,last=Math.ceil(4*top)+22;
    const Y=i=>120-step(i)*17;
    const live=([i,j])=>u(step(i),"mm")+" ～ "+u(step(j),"mm")+" · L = "+u(Math.max(0,step(j)-step(i)),"mm");
    return {
      ask:"高 2 mm 的小字中心高度為 "+centre+" mm，先後放到原兩個物距。眼睛在鏡前 "+eye+" cm、高 "+offset+" mm。拖右圖下、上夾，兩次都要看全字，鏡段最多比最短可行值多一格。向上為正。",
      hint:"用實測倍率乘物距得鏡後虛像距離，也用倍率放大字的兩端高度。把眼睛分別連到兩個虛像的端點。近軸下，線與鏡頂平面的交點都要留在鏡段內。",
      axes:[axis("鏡片下緣",44,0,k=>u(step(k),"mm")),axis("鏡片上緣",44,44,k=>u(step(k),"mm"))],
      example:[first,last],
      grips:()=>[rail(0,line(44,365,Y(0),365,Y(44)),gold),rail(1,line(44,450,Y(0),450,Y(44)),mint)],
      draw([i,j],t){
        const x=163,u0=x-2.5*eye,y0=120-9*offset;
        L(12,120,304,120,dim,1.3,true);
        C(u0,y0,8,steel,ink);C(u0+4,y0,3,ink);
        L(x,32,x,208,steel,5);
        for(const [k,item] of rows.entries()){
          const end=x+2.5*item.q,col=k?blue:gold;
          L(end,120-9*item.tips[0],end,120-9*item.tips[1],col,4);
          for(const [n,h] of item.onMirror.entries()){
            const y=120-9*h;
            L(x,y,end,120-9*item.tips[n],col,1.6,true);
            const inside=step(i)<=h&&h<=step(j);
            L(u0,y0,x,y,inside?col:dim,inside?2.4:1.6,!inside);
            if(inside)C(x+(u0-x)*t,y+(y0-y)*t,3.5,col);
          }
          W(74+k*145,222,"× "+item.m,col,17);
        }
        W(88,17,u(eye,"cm")+" · "+u(offset,"mm"),ink,16);
        scale(329,Y(0),329,Y(44),44,4,8);
        L(406,Y(0),406,Y(44),steel,10);
        if(i<j){
          L(406,Y(i),406,Y(j),ink,8);
          L(x,120-9*step(i),x,120-9*step(j),ink,4);
        }
        L(365,Y(i),414,Y(i),gold,5);L(398,Y(j),450,Y(j),mint,5);
        W(408,12,"mm",ink,16);
      },
      live,
      judge([i,j]){
        const ok=i<=first&&j>=last&&j-i<=last-first+1;
        return liveResult(ok,live([i,j]),ok?
          "真正需要反光的是視線穿過的鏡段。眼睛一移動，所需的鏡段也會跟著移動。":
          i>=j?"把下夾移到上夾下方。":
          i>first?"下緣裁掉了字的一部分。從眼睛連向鏡後兩支虛像的下端。":
          j<last?"兩次中有一次看不見字頂。把上緣再往上留。":"兩次都看全了。縮掉沒有視線經過的邊緣。");
      }
    };
  });

  kit.consequence.add("lens-displacement","把光具座變成望遠鏡",c=>{
    const [p,q]=c.rows.map(r=>r.x),f=p*q/(p+q);
    // An afocal pair has d = f + g and signed angular gain -f/g.
    const target=[3,-4,6][c.round],eye=[-6,-4,-3,-2,2,3,4,6];
    const separation=i=>5+i/4,chosen=eye.indexOf(-f/target);
    const label=x=>(x>0?"+":"")+x+" cm",orientation=target>0?"正立":"倒立";
    const X=i=>44+16*separation(i),socket=j=>36+58*j;
    const live=([i,j])=>"d = "+u(separation(i),"cm")+" · f₂ = "+label(eye[j]);
    return {
      ask:"同一片凸透鏡在 "+p+"、"+q+" cm 處都清晰。把它作物鏡。點下排選目鏡，拖上方目鏡座。遠方物體要成"+orientation+"像，角倍率大小為 "+Math.abs(target)+" 倍，平行光出來仍要平行。",
      hint:"兩次清晰位置剛好交換物距和像距，先用倒數相加求物鏡焦距。兩鏡的焦點要重合，間距等於兩焦距的帶號和。角倍率等於負的物鏡焦距除以目鏡焦距。",
      axes:[axis("鏡間距",56,22,i=>u(separation(i),"cm")),choice("目鏡焦距",eye.map(label),7)],
      example:[4*(f+eye[chosen]-5),chosen],
      grips:()=>[rail(0,line(56,X(0),130,X(56),130),gold),...eye.map((e,j)=>handle([1],socket(j),184,([i])=>[i,j],mint,{tap:true,mark:false,name:label(e)}))],
      draw([i,j],t){
        const x=X(i),h=separation(i),g=eye[j];
        const lens=(cx,cy,r,v,col)=>{
          const edge=s=>v>0?1.3+(1-s*s)*16/Math.abs(v):2+s*s*16/Math.abs(v);
          const side=d=>points(20,(_,w)=>[cx+d*edge(2*w-1),cy+r*(2*w-1)]);
          P([...side(-1),...side(1).reverse()],col,1.8,"#234b61",true);
        };
        L(10,65,462,65,dim,1.4,true);
        lens(44,65,49,f,blue);lens(x,65,42,g,gold);
        for(const d of [-1,1]){
          const y0=65+33*d,y=65+33*d*(1-h/f);
          const m=-33*d*(1/f+(1-h/f)/g)/16;
          const room=m>0?(113-y)/m:m<0?(y-14)/-m:500;
          const length=Math.min(462-x,room);
          P([[10,y0],[44,y0],[x,y],[x+length,y+m*length]],ink,2);
          C(x+t*length,y+t*m*length,3,mint);
        }
        L(x,106,x,130,gold,3);scale(X(0),130,X(56),130,56,4,8);
        C(x,130,8,steel,gold);
        for(const [k,e] of eye.entries()){
          const y=184,color=k===j?gold:dim,p=socket(k);
          R(p-25,157,50,47,steel,color,4);
          lens(p,y-3,18,e,k===j?gold:mint);
          W(p,222,e>0?"+"+e:e,color,17);
        }
        W(75,132,"cm",ink,16);
      },
      live,
      judge([i,j]){
        const f2=eye[j],gain=-f/f2,separationOK=near(separation(i),f+f2),ok=separationOK&&near(gain,target);
        return liveResult(ok,live([i,j]),ok?
          "兩鏡焦點重合，出射光重新平行。凹目鏡縮短鏡筒並保留正立方向，凸目鏡使影像倒立。":
          gain*target<0?"影像方向不對。試試另一種正負號的目鏡。":
          !near(gain,target)?"目鏡種類對了，倍率還不合。焦距絕對值越短，放大倍數越高。":
          separation(i)<f+f2?"倍率條件到了，但兩鏡太近。把目鏡往外拉。":"倍率條件到了，但兩鏡太遠。讓兩個焦點靠攏。");
      }
    };
  });

  kit.consequence.add("grating","重合光進了六階延遲器",c=>{
    // The calibrated pair is third order and second order respectively.
    // Powers are relative to ONE open path at the same wavelength.
    const orders=[3,2],lambda=c.rows.map((r,k)=>Math.round(2000*Math.sin(r.ys[0]*rad)/orders[k]));
    const step=[225,150,135][c.round],goal=[
      "讓紅光消失，藍光盡量強。",
      "讓藍光消失，紅光盡量強。",
      "讓兩色的相對強度相同，而且越亮越好。"
    ][c.round];
    const vec=(k,i)=>polar(0,0,1,tau*step*i/lambda[k]);
    const vector=(a,k)=>a.reduce(([x,y],v,i)=>{
      const [u,w]=vec(k,i);return [x+v*u,y+v*w];
    },[0,0]);
    const levels=a=>[0,1].map(k=>Math.hypot(...vector(a,k))**2);
    const eligible=([x,y])=>near([y,x,x-y][c.round],0);
    const score=a=>{const q=levels(a);return eligible(q)?q[0]+q[1]:-1};
    const best=points(63,n=>points(5,i=>n>>i&1)).sort((a,b)=>score(b)-score(a))[0];
    const lamp=a=>levels(a).map(v=>val(v,3)).join(" / "),Y=k=>25+38*k;
    const low=["遮光","透光"];
    return {
      ask:"重合的藍光三級、紅光二級進入六路等幅干涉儀。相鄰路多走 "+step+" nm。點左邊六扇光閘。"+goal+"兩色各以自己只開一路時的強度為 1。",
      hint:"用光柵間距 2000 nm 乘實測角的正弦，除以級次，波長取整數 nm。每路箭頭比上一路轉 360° 乘光程差除以波長。各色分別相加，合箭頭長度的平方才是相對強度。",
      axes:points(5,i=>choice(u(step*i,"nm"),low)),
      example:best,
      grips:()=>points(5,i=>handle([i],33,Y(i),a=>{a[i]=1-a[i];return a;},gold,{tap:true})),
      draw(a,t){
        for(let i=0;i<6;i++){
          const x=78+19*i,y=Y(i),depth=i*step/90;
          L(16,y,213,y,steel,2);
          const path=[[47,y],[x,y],[x,y-depth],[x+15,y-depth],[x+15,y],[220,y]];
          P(path,a[i]?gold:dim,a[i]?2.4:1.4);
          C(33,y,14,bg,a[i]?gold:dim,2);
          if(!a[i])L(33,y-14,33,y+14,dim,5);
          W(69,y+12,i,ink,16);
          if(a[i]){
            const u=t*(173+2*depth),s=x-47;
            const dx=clamp(u,0,s)+clamp(u-s-depth,0,15)+Math.max(0,u-s-15-2*depth);
            const dy=clamp(u-s,0,depth)-clamp(u-s-depth-15,0,depth);
            C(47+dx,y-dy,2.9,ink);
          }
          for(let k=0;k<2;k++){
            const cx=242+43*k,col=k?red:blue;
            C(cx,y,15,bg,a[i]?col:steel,1.2);
            A(cx,y,...polar(cx,y,12,-tau*step*i/lambda[k]),a[i]?col:dim,2);
          }
        }
        for(let k=0;k<2;k++){
          const h=54+119*k,color=k?red:blue,[x,y]=vector(a,k);
          C(392,h,45,bg,steel,2);
          for(let r=1;r<=3;r++)C(392,h,13*r,"none",steel,1);
          A(392,h,392+13*x,h-13*y,color,3.4);
          W(392,h+55,(k?"紅":"藍")+" × "+val(x*x+y*y,3),color,16);
        }
      },
      live:a=>"I₁ / I₂ = "+lamp(a),
      judge(a){
        const q=levels(a),ok=near(score(a),score(best));
        return liveResult(ok,lamp(a),ok?
          "同一角度不保證同一波長。相同的光程差，會讓兩色累積不同相位。":
          !eligible(q)?(c.round===2?"兩色還不等亮，比較右邊兩支合箭頭的長度。":"要熄滅的顏色還有合箭頭。找能首尾接成封閉圖形的幾路。"):
          "限制已經符合。試試其他組合，能不能讓要留下的光更亮？");
      }
    };
  });

  kit.consequence.add("critical-angle","照亮表面附近的螢光層",c=>{
    const liquid=c.rows.map(r=>r.x),n=val(c.rows.reduce((s,r)=>s+r.x/Math.sin(r.ys[0]*rad),0)/2,2);
    const selected=[[11,26],[13,10],[16,14]][c.round],angle=i=>50+i,height=j=>10+5*j;
    const intensity=([i,j])=>liquid.map(v=>{
      const z=(n*Math.sin(angle(i)*rad))**2-v*v;
      return z<=0?null:100*Math.exp(-4*pi*height(j)*Math.sqrt(z)/500);
    });
    const goal=intensity(selected).map(v=>val(v,1));
    const source=i=>polar(235,30,218,(90+angle(i))*rad),Y=h=>187-.8*h;
    const live=([i,j])=>angle(i)+"° · "+u(height(j),"nm");
    return {
      ask:"換用 500 nm 光，兩種試液都要全反射。轉左圖光源、升降右圖螢光層。以各自界面亮度為 100%，在 "+liquid.join("、")+" 中要依序達 "+goal.join("%、")+"%，各容許 0.8 個百分點。",
      hint:"臨界角能反推玻璃折射率 n＝液體折射率 m／sin 臨界角，取到小數第二位。全反射仍有倏逝場，離表面 h nm 處的相對強度為 exp(−4πh√((n sin i)²−m²)／500)。",
      axes:[axis("入射角",30,4,k=>angle(k)+"°"),axis("螢光層高度",40,8,k=>u(height(k),"nm"))],
      example:selected,
      grips:()=>[rail(0,points(30,source),gold),rail(1,points(40,j=>[436,Y(height(j))]),mint)],
      draw([i,j],t){
        const [x,y]=source(i),q=intensity([i,j]),h=height(j);
        R(8,30,260,155,"#143851","none",2);
        L(8,30,268,30,blue,3);
        L(235,12,235,174,dim,1.4,true);
        arc(235,30,218,140*rad,170*rad,dim);
        L(x,y,235,30,gold,3);
        C(x+(235-x)*t,y+(30-y)*t,3.6,ink);
        for(let k=0;k<2;k++){
          const col=k?blue:mint;
          if(q[k]==null){
            const theta=Math.asin(clamp(n*Math.sin(angle(i)*rad)/liquid[k]));
            L(235,30,...polar(235,30,31,theta-pi/2),col,2);
          }else{
            L(235,30,...polar(235,30,31,pi/2-angle(i)*rad),col,2);
            const exponent=Math.log(q[k]/100)/h;
            P(points(54,(_,s)=>[297+121*Math.exp(exponent*210*s),Y(210*s)]),col,2.6);
            C(297+1.21*q[k],Y(h),4.5,col,ink,1.4);
          }
          W(306+k*105,216,liquid[k],col,17);
        }
        L(297,Y(210),297,Y(0),dim,1.6);
        L(297,Y(0),418,Y(0),dim,1.6);
        for(let n=1;n<=2;n++)L(297+60.5*n,Y(210),297+60.5*n,Y(0),steel,1.6,true);
        L(297,Y(h),436,Y(h),gold,2);
        scale(453,Y(10),453,Y(210),40,5,10);
        W(149,217,live([i,j]),ink,18);
        W(136,14,goal.join("% / ")+"%",ink,16);
      },
      live,
      judge(a){
        const q=intensity(a),ok=q.every((v,k)=>v!==null&&near(v,goal[k],.8));
        return liveResult(ok,q.map(x=>x==null?"未全反射":val(x,3)+"%").join(" / "),ok?
          "沒有光束穿出界面，並不代表界面另一邊完全沒光。越接近臨界角，倏逝場延伸越遠。":
          q.includes(null)?"入射角尚未超過兩個臨界角。先確定兩杯都能全反射。":
          q.every((v,k)=>v>goal[k])?"兩杯都太亮。把螢光層升高，遠離表面。":
          q.every((v,k)=>v<goal[k])?"兩杯都太暗。先把螢光層移近表面。":"亮暗的差別還不合。改變角度後再調高度，靠近臨界角時兩杯的差異更明顯。");
      }
    };
  });

  kit.consequence.add("fizeau-light-speed","旋轉鏡把光程差變成光點間距",c=>{
    // The two wheel readings measure fractions of one tooth pitch per round trip.
    const delay=val(c.rows.reduce((s,r)=>s+1e6*r.ys[0]/(720*r.x),0)/2,1);
    const radius=i=>5+i/2,chosen=[6,14,24][c.round];
    const omega=i=>2000/radius(i),shift=i=>[1,2].map(n=>1000*Math.tan(2*n*delay*1e-6*omega(i)));
    const [first,last]=shift(chosen),gap=val(last-first,1);
    const X=d=>24+4.6*d,Y=i=>18+4*i,belt=i=>[84+3*radius(i),Y(i)];
    const live=([i,j])=>"r = "+u(radius(i),"mm")+" · "+[j,val(j+gap)].join(" / ")+" mm";
    return {
      ask:"把兩次齒輪讀數換算成往返時間。原光程和雙倍光程的回光改由同一旋轉鏡偏轉。拖錐輪上的傳動帶，再平移下方雙探頭。兩孔相隔 "+gap+" mm，每個光點離孔心須在 0.8 mm 內。",
      hint:"齒距數除以每秒通過的齒數（720 齒乘轉速），兩次平均取到 0.1 μs。帶速 2000 mm/s 除以半徑得鏡角速度。光偏角是往返期間鏡轉角的兩倍，焦面位移＝1000 mm 乘偏角的正切。",
      axes:[axis("傳動半徑",30,28,i=>u(radius(i),"mm")),axis("第一孔位置",50,3,j=>u(j,"mm"))],
      example:[chosen,Math.round(first)],
      grips:()=>[rail(0,points(30,belt),gold),rail(1,line(50,X(0),199,X(50),199),mint)],
      draw([i,j],t){
        const [x,y]=belt(i),positions=shift(i);
        P([[69,18],[99,18],[144,138],[24,138]],steel,2,"#20394d",true);
        L(84,7,84,148,dim,1.5,true);
        scale(69,18,24,138,30,5,8);
        L(84-3*radius(i),y,166,y,gold,6);
        A(71,y,102,y,ink,2.5);
        C(54+40*t,y,2.9,ink);
        const a=omega(i)*.02*t;
        C(234,81,43,bg,steel,2);
        for(let k=0;k<6;k++)L(234,81,...polar(234,81,42,a+k*pi/3),steel,2);
        L(...polar(234,81,43,a),...polar(234,81,43,a+pi),ink,5);
        C(234,81,6,dim,ink);
        W(235,20,u(omega(i),"rad/s",1),gold,16);
        W(379,20,u(gap,"mm"),mint,17);
        L(347,119,347,44,dim,2,true);
        L(330,44,452,44,steel,3);
        for(const [k,d] of positions.entries()){
          const col=k?blue:gold;
          A(347,119,347+d,44,col,2.7);
          W(325+86*k,139,k?"2τ":"τ",col,17);
          L(X(d),157,X(d),187,col,2.6);
          C(X(d),172,4.4,col,ink);
        }
        scale(X(0),172,X(95),172,95,5,8);
        L(X(j),199,X(j+gap),199,steel,11);
        for(const d of [j,j+gap]){
          L(X(d),199,X(d),184,mint,2.5);
          R(X(d)-3.68,161,7.36,22,"none",mint,1.6);
        }
        W(238,224,live([i,j]),ink,17);
      },
      live,
      judge([i,j]){
        const [a,b]=shift(i),ok=near(a,j,.8)&&near(b,j+gap,.8);
        return liveResult(ok,[a,b].map(v=>val(v,3)).join(" / ")+" mm · Δ "+[a-j,b-j-gap].map(v=>val(v,3)).join(" / ")+" mm",ok?
          "同一面鏡子轉得越快，兩條光路的時間差就放大為越大的光點間距。":
          b-a>gap+1.6?"光點比探頭分得更開。把傳動帶套到較粗處，讓旋轉鏡慢下來。":
          b-a<gap-1.6?"兩點太近。往細端移，帶速不變時鏡子會轉得更快。":"間距已接近。比較兩孔各偏向哪邊，平移整架或稍調鏡速。");
      }
    };
  });

  kit.consequence.add("camera-exposure","一閃，兩張底片不同亮",c=>{
    // Each camera keeps its own aperture, shutter and measured reference exposure.
    const ms=[2,8,16,4,4,8];
    const cameras=c.rows.map(r=>({ms:ms[r.k],e:r.ys[0]})).sort((a,b)=>a.ms-b.ms);
    const [short,long]=cameras;
    const [fraction,level]=[[.25,1.2],[.5,.9],[.75,1.15]][c.round];
    const target=[[.90,1.13],[.45,.79],[.29,.93]][c.round];
    const start=i=>i*short.ms/20,power=j=>.5+j/20;
    const exposure=([i,j])=>cameras.map(cam=>cam.e*power(j)*Math.max(0,1-start(i)/cam.ms));
    const X=s=>25+400*s/long.ms,Y=p=>222-80*p;
    const live=([i,j])=>u(start(i),"ms")+" · × "+val(power(j));
    return {
      ask:"全暗中沿用兩組等曝光設定，同時開快門。拖閃光矩形的左上角，改變開始時間和亮度倍數。持續亮到長快門關閉。短、長快門的相對曝光依序要到 "+target.join("、")+"，各容許 0.03。",
      hint:"每張照片以自己的原曝光乘亮度倍數，再乘開快門期間有光的時間比例。左邊色塊兩張都收到，右邊色塊只有長快門收到。先想兩張亮度比，再調絕對亮度。",
      axes:[axis("開始閃光",30,2,k=>u(start(k),"ms")),axis("相對原場景亮度",40,0,k=>"× "+val(power(k)))],
      example:[fraction*20,Math.round(20*(level/short.e-.5))],
      grips:()=>[pad(0,1,mesh(30,40,(i,j)=>[X(start(i)),Y(power(j))]),gold)],
      draw([i,j],t){
        const from=X(start(i)),end=X(long.ms),split=X(short.ms),y=Y(power(j));
        R(25,22,400,200,"#112b40",steel,2);
        for(let k=1;k<5;k++)L(25,Y(k/2),end,Y(k/2),steel,1.4);
        for(let k=1;k<8;k++)L(25+50*k,22,25+50*k,222,steel,1.2);
        if(split>from)R(from,y,split-from,222-y,"#3a663f",mint,1.2);
        R(Math.max(from,split),y,end-Math.max(from,split),222-y,"#1e4968",blue,1.2);
        L(from,222,from,y,gold,3);L(from,y,end,y,gold,3);
        L(split,22,split,222,ink,2,true);
        L(X(t*long.ms),22,X(t*long.ms),222,t*long.ms>start(i)?gold:dim,2);
        W(250,13,u(short.ms,"ms"),mint,16);
        W(374,13,u(long.ms,"ms"),blue,16);
        L(split,22,split+76,22,mint,2.5);
        L(split+76,22,split+76,12,mint,2.5);
        L(end,22,end,12,blue,2.5);
        for(let n=1;n<=5;n++)W(452,Y(n/2),val(n/2),dim,16);
        W(14,220,0,dim,16);
      },
      live,
      judge(a){
        const e=exposure(a),ok=e.every((v,k)=>near(v,target[k],.03)),ratio=e[0]/e[1];
        return liveResult(ok,e.map(v=>val(v,4)).join(" / "),ok?
          "常亮時等曝光，閃光下卻不同。短快門損失的受光比例更大。":
          e[0]===0?"短快門已經關上，沒接到閃光。把左緣往前移。":
          Math.abs(ratio-target[0]/target[1])>.03?(ratio>target[0]/target[1]?"短快門收到的比例太大。試著晚些點亮。":"短快門收到的比例太小。提早閃光。"):
          "亮度比已接近。比對原本兩張的曝光量，調整閃光矩形的高度。");
      }
    };
  });

  kit.consequence.add("fresnel-diffraction","光圈要包住兩個孔",c=>{
    // For lambda in μm and L in m, lambda * L is in square mm.
    const lambda=val(.5/c.rows.reduce((sum,r)=>sum+r.x*r.ys[0],0),3);
    const [distance,target]=[[8,5],[12,5.8],[18,7]][c.round],unit=lambda*distance;
    const d=i=>.4+.04*i,r=j=>.04+.02*j,outer=(i,j)=>d(i)/2+r(j);
    const fresnel=(i,j)=>outer(i,j)**2/unit,pitch=i=>unit/d(i);
    const allowed=(i,j)=>2*r(j)<=d(i)+1e-9&&fresnel(i,j)<=.1+1e-9&&near(pitch(i),target,.14);
    const example=points(30,i=>points(18,j=>[i,j])).flat().filter(([i,j])=>allowed(i,j)).sort((a,b)=>b[1]-a[1])[0];
    // Mirrored square jaws touch the outside edge and the top of each
    // hole. Opening a punch at fixed span brings both centres inward.
    const factor=188,X=i=>240+factor*d(i)/2,Y=j=>98-factor*r(j);
    const jaws=[1,-1].map(s=>mesh(30,18,(i,j)=>[240+s*factor*outer(i,j),Y(j)]));
    const live=([i,j])=>"d = "+u(d(i),"mm")+" · r = "+u(r(j),"mm");
    return {
      ask:"改成兩個等大圓孔，屏距 "+distance+" m。抓任一側直角量爪。左右調雙孔總寬，上推加大兩孔。總寬不變時，兩圓心會靠攏。兩孔不得重疊，整組要符合 N ≤ 0.10。條紋間距要在 "+target+" ± 0.14 mm 內，讓總開孔面積最大。",
      hint:"由兩組 N 與屏距核對波長。用 μm、m 時，λL 的單位是 mm²。遠場條紋間距為 λL 除以孔心距 d。算 N 要用包住兩孔的大圓半徑 d／2＋r，也就是中央到量爪的水平距離。下圖是除去單孔包絡的遠場預測。",
      axes:[axis("孔心距",30,2,k=>u(d(k),"mm")),axis("圓孔半徑",18,17,k=>u(r(k),"mm"))],
      example,
      grips:()=>jaws.map(ps=>({...pad(0,1,ps,gold),reach:22})),
      draw([i,j],t){
        const x=X(i),opposite=480-x,radius=factor*r(j),spacing=pitch(i);
        const width=factor*Math.sqrt(.1*unit),overlap=2*r(j)>d(i)+1e-9,inside=fresnel(i,j)<=.1+1e-9;
        const col=overlap||!inside?red:blue;
        R(7,13,466,169,"#192e44",steel,3);
        L(12,98,468,98,dim,1.3,true);
        for(const u0 of [240-width,240+width])L(u0,19,u0,177,mint,2,true);
        for(const cx of [x,opposite]){
          C(cx,98,radius,"#153c53",col,2.4);
          L(cx,98,cx,98-radius,col,1.8);
          C(cx,98,3.7,ink);
        }
        A(opposite+3,98,x-3,98,ink,2);
        L(240,17,240,178,dim,1.3,true);
        for(const s of [-1,1]){
          const cx=240+s*factor*d(i)/2,edge=cx+s*radius;
          L(cx,Y(j),edge,Y(j),gold,3.3);
          L(edge,Y(j),edge,98,gold,3.3);
          L(edge,98,edge,170,gold,1.5,true);
          C(edge,98,3.4,ink);
          C(cx,Y(j),3.4,ink);
        }
        const at=s=>[15+450*s,225-29*Math.cos(pi*(s-.5)*24/spacing)**2];
        L(15,225,465,225,steel,2);
        for(let k=-1;k<=1;k++)L(240+k*target*18.75,190,240+k*target*18.75,231,mint,1.8,true);
        if(!overlap){
          P(points(180,(_,s)=>at(s)),col,2.3);
          C(...at(t),3.6,ink);
        }
      },
      live,
      judge([i,j]){
        const ok=allowed(i,j)&&j===example[1];
        return liveResult(ok,"N = "+val(fresnel(i,j),4)+" · "+u(pitch(i),"mm",3),ok?
          "兩孔外緣一起決定遠場條件。孔心距固定時，孔越大越亮，所需屏距也越大。":
          2*r(j)>d(i)+1e-9?"兩孔已連成一個，雙孔間距公式不再適用。":
          fresnel(i,j)>.1+1e-9?"外緣超過綠色界線。只用一個孔的半徑，會低估整組的菲涅耳數。":
          !near(pitch(i),target,.14)?(pitch(i)>target?"條紋太寬。把兩孔推遠一點。":"條紋太密。縮短孔心距。"):
          "條紋間距合適了。試著把孔加大，必要時在容許的範圍內移動孔心。");
      }
    };
  });
})(window.ProbeLab);
