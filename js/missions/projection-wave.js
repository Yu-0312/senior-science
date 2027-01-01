/* A new apparatus for each measured range. Rebuild from the lowest
 * and highest displayed readings, not from option indices or an old
 * numerical prediction. Angles use degrees in labels and radians in trig. */
(function(kit){
  "use strict";
  const {L,A,C,R,P,W,S,mint,gold,blue,red,violet,ink,dim,steel,bg}=kit.art.tools;
  const {axis,rail,pad,handle}=kit.inquiry;
  const pi=Math.PI,tau=2*pi,rad=pi/180;
  const val=(v,d=2)=>+v.toFixed(d);
  const u=(v,label,d=2)=>val(v,d)+"\u00a0"+label;
  const clamp=(x,l=0,h=1)=>Math.max(l,Math.min(h,x));
  const near=(a,b,d=1e-8)=>Math.abs(a-b)<=d+1e-9;
  // A rounded value at a limit must not imply the opposite decision.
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
  const sign=(x,d=2)=>(val(x,d)>0?"+":"")+val(x,d);
  const two=(n,m)=>points(n,i=>points(m,j=>[i,j])).flat();
  function optimum(settings,score){
    let best,max=-Infinity;
    for(const a of settings){
      const value=score(a);
      if(value>max){best=a;max=value}
    }
    return best;
  }
  const pair=c=>c.rows.map(r=>r.ys[0]);
  const tap=(i,pos,color,fn,name="",mark=true)=>handle([i],...pos,fn,color,{tap:true,name,mark});

  kit.consequence.add("torsion-pendulum","對準刻線再合軸",c=>{
    const [fast,slow]=pair(c),request=[-85,95,10][c.round];
    const angle=i=>3*i-45,sec=j=>.10+.025*j;
    const oscillate=(q,T,t)=>q*Math.cos(tau*t/T);
    const omega=(q,T,t)=>-tau*q/T*Math.sin(tau*t/T);
    // Both suspensions have the same torsion constant, so inertias
    // are proportional to T². The latch delivers no external impulse.
    const read=([i,j])=>{
      const a=angle(i),t=sec(j);
      const difference=oscillate(30,fast,t)-oscillate(a,slow,t);
      const speed=(fast**2*omega(30,fast,t)+slow**2*omega(a,slow,t))/(fast**2+slow**2);
      return [difference,speed];
    };
    const example=optimum(two(30,60),a=>{
      const [d,w]=read(a);
      return near(d,0,2)?-Math.abs(w-request):-Infinity;
    });
    const goal=val(read(example)[1],1),X=t=>209+(t-.1)*161,Y=q=>110-q*1.54;
    const arm=a=>polar(100,146,88,a*rad-pi/2);
    const live=([i,j])=>sign(angle(i))+"° · "+u(sec(j),"s",3);
    return {
      ask:"兩串珠各接同款扭線。短週期盤先轉 +30°，拖長週期盤的金針，兩盤靜止放開。移右圖合軸時刻，兩刻線相差至多 2°，扣合瞬間共同角速度要 "+sign(goal,1)+" ± 8°/s。順時針為正。",
      hint:"轉角＝起始角 × cos(2πt/T)。角速度改乘 −(2π/T) sin(2πt/T)。扣合前後的角動量守恆，兩個角速度按各自週期平方加權平均。先找兩條角度曲線的交點。",
      axes:[axis("長週期盤起始角",30,0,i=>sign(angle(i))+"°"),axis("合軸時刻",60,0,j=>u(sec(j),"s",3))],
      example,
      grips:()=>[rail(0,points(30,i=>arm(angle(i))),gold),rail(1,points(60,j=>[X(sec(j)),197]),mint)],
      draw([i,j],t){
        const q=angle(i),s=sec(j),x=X(s);
        C(100,146,86,"#102b44",steel,5);
        C(100,146,58,bg,steel,3);
        for(let k=-45;k<=45;k+=5)L(...arm(k),...polar(100,146,k%15?83:78,k*rad-pi/2),dim,1.5);
        L(100,146,...arm(q),gold,2,true);
        for(const [a,T,col,r] of [[30,fast,blue,57],[q,slow,gold,80]]){
          const current=oscillate(a,T,t*s),p=polar(100,146,r,current*rad-pi/2);
          L(100,146,...p,col,4);C(...p,5,col);
          P(points(135,(_,f)=>[X(.1+1.5*f),Y(oscillate(a,T,.1+1.5*f))]),col,2.3);
          C(x,Y(oscillate(a,T,s)),5,bg,col,2);
        }
        C(100,146,9,steel,ink);
        W(54,20,u(fast,"s",4),blue,16);
        W(149,20,u(slow,"s",4),gold,16);
        W(341,18,sign(goal,1)+"°/s",ink,17);
        L(205,110,462,110,dim,1.3,true);
        scale(X(.1),197,X(1.6),197,60,10,7);
        L(x,32,x,197,mint,1.7);
        W(230,222,"0.1 s",dim,16);W(428,222,"1.6 s",dim,16);
      },
      live,
      judge(a){
        const [d,w]=read(a),ok=near(d,0,2)&&near(w,goal,8);
        return liveResult(ok,"Δθ "+sign(d,digits(d,0,2,2))+"° · "+sign(w,digits(w,goal,8,2))+"°/s",ok?
          "兩盤可在同一角度朝不同方向轉。扣合後角速度更靠近轉動慣量較大的長週期盤。":
          !near(d,0,2)?"刻線沒有對準。用金針改變金色曲線的幅度與正負，再把合軸線移到交點。":
          "刻線對上了，但扣合的快慢不符。比較交點處兩條斜率的正負和陡緩。");
      }
    };
  },"哪串珠擺一趟來回要更久？若兩盤在同一角度扣合，哪一盤更能改變共同的轉速？");

  kit.consequence.add("gas","救浮架的兩個吊點",c=>{
    const [a,b]=pair(c);
    const [low,high,x,y]=[[120,180,-8,13],[180,130,16,6],[140,210,5,-18]][c.round];
    const u1=a/low,u2=b/high;
    const point=(k,r)=>polar(0,0,r,k*pi/8);
    const balance=([i,j])=>{
      const p=point(i,40),q=point(j,24);
      return p.map((v,n)=>(v*u1+q[n]*u2)/(u1+u2));
    };
    const error=t=>{const [a,b]=balance(t);return Math.hypot(a-x,b-y)};
    const example=optimum(two(15,15),t=>-error(t)),best=error(example);
    const world=([x,y])=>[120+2.45*x,120-2.45*y];
    const peg=(k,d)=>world(point(k,d)),deg=k=>22.5*k+"°";
    const live=([i,j])=>"A "+deg(i)+" · B "+deg(j);
    return {
      ask:"兩瓶各取原壓下 1 L，等溫裝入軟袋。低壓瓶裝 A 袋，袋外絕對壓力 "+low+" kPa。高壓瓶裝 B 袋，袋外為 "+high+" kPa。沿外、內圈移兩吊點，讓合浮力最靠近載重中心 ("+x+", "+y+") cm。容許比最佳距離多 0.5 cm。",
      hint:"原壓除以袋外壓就是各袋體積（L），浮力與它成正比。忽略袋重，兩條繩都鉛直。A 在半徑 40 cm，B 在 24 cm，角度由右逆時針量。兩吊點的橫、縱座標各按浮力加權平均。",
      axes:[axis("外圈吊點 A",15,12,deg),axis("內圈吊點 B",15,7,deg)],
      example,
      grips:()=>[rail(0,points(15,k=>peg(k,40)),gold),rail(1,points(15,k=>peg(k,24)),mint)],
      draw([i,j],t){
        for(const [r,v] of [[40,gold],[24,mint]]){
          C(120,120,2.45*r,"none",steel,6);
          for(let n=0;n<16;n++)C(...peg(n,r),n%4?2.5:4,bg,n%4?dim:v,1.6);
        }
        L(13,120,227,120,dim,1.6,true);L(120,13,120,227,dim,1.6,true);
        const [ax,ay]=peg(i,40),[bx,by]=peg(j,24),[sx,sy]=world([x,y]),p=world(balance([i,j]));
        L(ax,ay,bx,by,ink,2.3);
        L(...p,sx,sy,red,2,true);
        C(...p,5,blue,ink);
        C(sx,sy,9,"none",red,2.4);
        for(const d of [-1,1])L(sx-5,sy+5*d,sx+5,sy-5*d,red,2.2);
        C(ax,ay,7,gold);C(bx,by,7,mint);
        R(253,41,214,155,"#15334f",steel,7);
        L(253,41,467,41,blue,3);
        for(const [n,v] of [u1,u2].entries()){
          const X=308+102*n,P=n?high:low,col=n?mint:gold;
          const Y=41+(P-100)*1.12,r=20*Math.cbrt(1+t*(v-1));
          L(X,Y,X,188,col,2.3);
          C(X,Y,r,steel,col,2.4);
          A(X,Y+r-4,X,Y+r-4-27*v,col,2.8);
          W(X,19,(n?"B ":"A ")+u(n?b:a,"kPa"),col,16);
          W(X,216,u(P,"kPa"),blue,16);
        }
        L(278,188,442,188,ink,4);
      },
      live,
      judge(a){
        const [p,q]=balance(a),d=error(a),ok=d<=best+.5+1e-9;
        return liveResult(ok,"("+sign(p)+", "+sign(q)+") cm · Δ "+u(d,"cm"),ok?
          "合浮力在兩吊點的連線上，靠近體積較大的袋。原壓較高，入水後體積仍可能較小。":
          "藍點是合浮力，紅圈是載重中心。若連線已穿過紅圈但藍點偏一側，檢查兩袋在各自深度的體積比。");
      }
    };
  },"在不同壓力下各取一公升氣體，改裝成軟袋再下水，原壓高的那袋一定浮力較大嗎？");

  kit.consequence.add("heat-engine-principle","在轉一圈時蓋兩道印",c=>{
    const [lo,hi]=pair(c);
    // The followers return at the same pressure as on opening.
    // P = Pmax (1 + cos(phi - theta))/2 is a calibrated gauge pressure.
    const wrap=q=>(q+720)%360,delta=(a,b)=>wrap(a-b+180)-180;
    const peak=j=>36+j,phase=i=>10*i;
    const angle=(p,j)=>Math.acos(2*p/peak(j)-1)/rad;
    const events=([i,j])=>[wrap(phase(i)-angle(lo,j)),wrap(phase(i)+angle(hi,j))];
    // Specify an approximate opening time with the cam working farther
    // out for harder pistons, then give the two resulting event times.
    const j=Math.round([4,10,7][c.round]+.26*(lo+hi-46));
    const example=[Math.round(wrap([320,62,193][c.round]+angle(lo,j))/10)%36,j];
    const goal=events(example).map(q=>val(q,1));
    const pin=(i,j)=>polar(119,120,46+4*j,-phase(i)*rad);
    const live=([i,j])=>phase(i)+"° · "+u(peak(j),"kPa");
    return {
      ask:"測過的兩支活塞共用週期氣源，超過起動表壓就壓印，回程同壓鬆開。拖凸輪銷，轉動改峰位、外推加壓。讓低門檻印頭在 "+goal[0]+"° 開始，高門檻印頭在 "+goal[1]+"° 結束，各差不超過 2°。",
      hint:"每轉到 φ 時，表壓＝峰壓 × [1＋cos(φ−峰位)]／2。由右逆時針讀角度。先看給定的兩次事件各在峰前或峰後，跨過 0° 的印痕仍是一段。",
      axes:[axis("壓力峰位",35,0,i=>phase(i)+"°"),axis("凸輪峰壓",14,0,i=>u(peak(i),"kPa"))],
      example,
      grips:()=>[{...pad(0,1,mesh(35,14,pin),gold),reach:26}],
      draw([i,j],t){
        const [x,y]=pin(i,j),a=phase(i)*rad,p=peak(j);
        C(119,120,109,bg,steel,4);
        for(let k=0;k<36;k++)L(...polar(119,120,k%3?103:97,k*10*rad),...polar(119,120,109,k*10*rad),dim,1.6);
        for(const r of [46,70,94])C(119,120,r,"none",steel,1.5);
        L(119,120,x,y,gold,6);C(x,y,7,gold);C(119,120,7,steel,ink);
        L(119,120,...polar(119,120,108,-tau*t),blue,2.3);
        const X=q=>250+210*q/360,Y=v=>138-2.4*v;
        L(250,138,460,138,dim,1.5);
        const press=q=>p*(1+Math.cos(q*rad-a))/2;
        P(points(96,(_,f)=>[X(360*f),Y(press(360*f))]),ink,2.5);
        C(X(360*t),Y(press(360*t)),4.5,blue);
        for(const [n,v] of [lo,hi].entries()){
          const y=167+31*n,col=n?mint:gold;
          L(250,Y(v),460,Y(v),col,1.6,true);
          L(250,y,460,y,steel,9);
          const half=angle(v,j),low=phase(i)-half,high=phase(i)+half;
          for(const shift of [-360,0,360]){
            const l=Math.max(0,low+shift),r=Math.min(360,high+shift);
            if(l<r)L(X(l),y,X(r),y,col,8);
          }
          L(X(goal[n]),y-11,X(goal[n]),y+11,ink,2.5);
          C(X(events([i,j])[n]),y,4,bg,col,2);
        }
        W(275,225,"0°",dim,16);W(438,225,"360°",dim,16);
      },
      live,
      judge(a){
        const e=events(a),d=e.map((v,n)=>delta(v,goal[n])),ok=d.every(x=>near(x,0,2));
        return liveResult(ok,e.map(x=>val(x,2)+"°").join(" / "),ok?
          "轉整支凸輪會平移兩道印痕。加大峰壓則讓接觸提早開始、延後結束。":
          d[0]*d[1]>0?"兩道邊界偏向同一側。沿圓周轉銷，讓壓力曲線一起移動。":
          d[0]>d[1]?"接觸範圍太短。把銷往外拉，再調峰位。":"接觸範圍太長。讓銷靠近轉軸，降低峰壓。");
      }
    };
  },"記錄兩支活塞剛起動的壓力。若表壓週期性起伏，哪一支會先接觸、最後才鬆開？");

  kit.consequence.add("density-lab","斜切後仍能放平",c=>{
    const [light,heavy]=pair(c),mass=48*(light+heavy),moment=48*(3*light+9*heavy);
    const left=c.round===1,top=c.round===0,corner=left?0:12,side=left?1:-1;
    const dist=i=>.5+i*.25;
    function result([i,j]){
      const b=dist(i),h=dist(j);
      const removed=b*h/2*(left?light:heavy);
      return [mass-removed,(moment-removed*(corner+side*b/3))/(mass-removed)];
    }
    // Remove comparable mass fractions, but let the two measured
    // densities determine how far the blade must go along each edge.
    const density=left?light:heavy;
    const cut=Math.round(4*[12.4,13.6,7.6][c.round]/density)-2;
    const rise=Math.round(8*mass*[.085,.115,.094][c.round]/(density*dist(cut)))-2;
    const example=[cut,rise];
    const [goal,pivot]=result(example).map((q,n)=>val(q,n?2:1));
    const X=x=>31+24*x,Y=y=>28+22.5*y;
    const from=i=>[X(corner+side*dist(i)),Y(top?0:8)];
    const to=j=>[X(corner),Y(top?dist(j):8-dist(j))];
    const live=([i,j])=>u(dist(i),"cm")+" × "+u(dist(j),"cm");
    return {
      ask:"低密度岩板貼左，高密度貼右，各寬 6、高 8、厚 1 cm。沿兩邊拖鋸線，切掉"+["右上","左下","右下"][c.round]+"角。餘板的質量須為 "+goal+" ± 0.8 g。從左量，餘板重心要在 "+pivot+" ± 0.015 cm 的支承帶內。",
      hint:"先用兩個密度算整板質量與水平力矩。三角形切片的質量是兩直角邊乘積的一半乘厚度與密度，重心距直邊為水平邊長的三分之一。餘板力矩除以餘板質量就是新重心。",
      axes:[axis("沿橫邊切入",22,1,k=>u(dist(k),"cm")),axis("沿直邊切入",30,3,k=>u(dist(k),"cm"))],
      example,
      grips:()=>[rail(0,points(22,i=>[from(i)[0],from(i)[1]+(top?-12:12)]),gold),
        rail(1,points(30,j=>[to(j)[0]-12*side,to(j)[1]]),mint)],
      draw([i,j],t){
        const cornerY=Y(top?0:8),p=from(i),q=to(j),[,x]=result([i,j]);
        R(31,28,144,180,"#22436a",blue,1);R(175,28,144,180,"#235047",mint,1);
        for(let k=1;k<6;k++){
          L(X(k),28,X(k),208,steel,1.5);
          L(X(6+k),28,X(6+k),208,steel,1.5);
        }
        L(31,Y(4),319,Y(4),dim,1.5,true);
        P([p,[X(corner),cornerY],q],red,1.6,bg,true);
        L(...p,...q,ink,2.8);
        L(...p,p[0],p[1]+(top?-12:12),gold,5);
        L(...q,q[0]-12*side,q[1],mint,5);
        C(p[0]+t*(q[0]-p[0]),p[1]+t*(q[1]-p[1]),4.4,gold);
        const sx=X(pivot);
        P([[sx,209],[sx-13,229],[sx+13,229]],ink,1.8,steel,true);
        L(sx,30,sx,206,ink,1.7,true);
        C(X(x),119,6,gold,ink,1.5);
        W(402,31,u(light,"g/cm³"),blue,16);
        W(402,60,u(heavy,"g/cm³"),mint,16);
        W(402,105,"◎ "+u(goal,"g"),ink,16);
        W(402,135,"◎ "+u(pivot,"cm"),ink,16);
        const a=clamp((x-pivot)*1.5,-.48,.48);
        P([[402,189],[390,208],[414,208]],dim,1.6,steel,true);
        L(...polar(402,186,-52,a),...polar(402,186,52,a),near(x,pivot,.015)?mint:gold,5);
      },
      live,
      judge(a){
        const [m,x]=result(a),ok=near(m,goal,.8)&&near(x,pivot,.015);
        return liveResult(ok,u(m,"g",3)+" · "+u(x,"cm",4),ok?
          "同樣的切除量，窄而高的切片離原重心更遠，能改變更大的水平力矩。":
          !near(m,goal,.8)?(m>goal?"餘板太重，擴大切角面積。":"剩得太少，縮小切角面積。"):
          "質量接近了。保持兩邊長的乘積，改變切片形狀，觀察天平偏向哪裡。");
      }
    };
  },"把兩種岩樣做成一樣大的板拼起來，支點要偏向哪一邊？切掉一角後又會怎麼移？");

  kit.consequence.add("brownian-diffusion","用扇形開口分選微粒",c=>{
    const sigma=pair(c);
    // Independent Gaussian x,y displacements give a Rayleigh radius.
    const radius=i=>.5+.2*i,angle=j=>30+10*j;
    const tail=(s,r)=>Math.exp(-r*r/(2*s*s));
    const count=([i,j])=>sigma.map(v=>1000*angle(j)/360*(tail(v,radius(i))-tail(v,5)));
    // Track a fraction of the narrow cloud's RMS; a wider distribution
    // also loses more particles beyond the fixed outer rim.
    const stop=Math.round(([.83,1.25,1.7][c.round]*sigma[0]-.5)/.2);
    const turn=Math.round([185,156,78][c.round]/count([stop,0])[0]*3)-3;
    const example=[stop,turn],target=count(example).map(Math.round);
    const pt=(i,theta)=>polar(120,120,19*radius(i),-theta*rad);
    const rim=j=>polar(120,120,95,-angle(j)*rad);
    const live=([i,j])=>u(radius(i),"μm")+" · "+angle(j)+"°";
    return {
      ask:"兩段影片各從中心釋放 1000 顆粒子，依各自的原時長取樣。拖圓心右側的擋片和外圈扇葉。單軸方均根較小、較大的兩群，預期依序收集 "+target.join("、")+" 顆，各容許差 3 顆。",
      hint:"左圖的點只示意分布。右圖橫軸是半徑。兩軸位移獨立，皆為標準差 σ 的零均值常態分布。半徑 r 以外的比例為 exp(−r²／2σ²)。用內緣以外的比例扣掉外緣 5 μm 以外的比例，再乘扇形圓周占比。比較兩群的比例可先找內緣。",
      axes:[axis("擋片半徑",20,0,k=>u(radius(k),"μm")),axis("扇葉開角",27,1,k=>angle(k)+"°")],
      example,
      grips:()=>[rail(0,points(20,k=>pt(k,0)),gold),rail(1,points(27,rim),mint)],
      draw([i,j],t){
        const theta=angle(j),r=radius(i),number=count([i,j]);
        C(120,120,95,bg,steel,6);
        P([...points(64,(_,f)=>polar(120,120,95,-theta*rad*f)),...points(64,(_,f)=>pt(i,theta*(1-f)))],mint,1.8,"#1d494d",true);
        for(const s of [1,2,3,4,5])C(120,120,19*s,"none",steel,1.4);
        for(const [n,v] of sigma.entries()){
          const col=n?gold:blue;
          for(let k=0;k<64;k++){
            const d=v*Math.sqrt(-2*Math.log((k+.5)/64));
            const a=360*((k*.618034+.23*n)%1);
            if(d<=5)C(...polar(120,120,19*d,-a*rad),d>=r&&a<=theta?2.6:1.6,d>=r&&a<=theta?col:dim);
          }
          const y=36+98*n;
          W(308,y,"σ "+u(v,"μm",3),col,16);
          W(430,y,"◎ "+target[n],ink,16);
          for(let k=0;k<20;k++){
            const a=k/4,b=a+.25,h=400*(tail(v,a)-tail(v,b));
            R(255+10*k,y+70-h,8,h,b>r?col:steel,"none",1);
          }
          L(255+40*r,y+11,255+40*r,y+72,ink,2);
          L(255,y+77,455,y+77,steel,4);
          L(255,y+77,255+200*clamp(number[n]/1000),y+77,col,4);
        }
        C(120,120,19*r,bg,gold,2);
        L(...pt(i,0),215,120,gold,2.5);
        L(...pt(i,theta),...rim(j),mint,3.5);
        arc(120,120,99,0,-theta*rad*t,mint,2);
      },
      live,
      judge(a){
        const n=count(a),ok=n.every((x,k)=>near(x,target[k],3));
        const ratio=n[0]*target[1]-n[1]*target[0];
        return liveResult(ok,n.map((q,k)=>val(q,digits(q,target[k],3,1))).join(" / "),ok?
          "扇葉讓兩群的預期數量按同樣比例改變。擋住中心後，分布較窄的一群損失較多。":
          n.every((x,k)=>x>target[k])?"兩群都收得太多，縮小開角再看兩群比例。":
          n.every((x,k)=>x<target[k])?"兩群都太少。張開扇形，若仍不夠就縮小擋片。":
          ratio>0?"窄的一群相對太多，擴大中心擋片。":"窄的一群相對太少，縮小中心擋片。");
      }
    };
  },"哪一群粒子散得比較開？若用擋片遮住中央，兩群被擋掉的比例會一樣嗎？");

  kit.consequence.add("standing-wave","替兩條弦共用的相機接閃光",c=>{
    const freq=pair(c),step=[.8,1.1,1.4][c.round];
    const wave=(f,k)=>100*Math.cos(tau*f*k*step/1000);
    const sample=([i,j])=>freq.map(f=>(wave(f,i)+wave(f,j))/2);
    // Build a feasible exposure close to the requested opposing, same-
    // side or cancelling images. Other port pairs remain admissible.
    const [a,b]=[[70,-30],[-48,-65],[0,70]][c.round];
    const example=optimum(two(15,15),q=>{
      const [u,v]=sample(q);
      return q[1]-q[0]>=3?-Math.hypot(u-a,v-b):-Infinity;
    });
    const goal=sample(example).map(Math.round);
    const ports=points(15,k=>polar(117,120,92,k*pi/8-pi/2));
    const label=k=>k+" · "+u(k*step,"ms"),live=a=>a.map(label).join(" / ");
    function socket(k){
      const [x,y]=ports[k];
      const drag=handle([0,1],x,y,(old,p,q)=>{
        const d=ports.map(([u,v])=>Math.hypot(p[0]-q[0]+x-u,p[1]-q[1]+y-v));
        const n=d.indexOf(Math.min(...d));
        return n===k||d[n]>25?old:[k,n];
      },blue,{name:label(k)});
      return {...drag,targets:ports.filter((_,n)=>n!==k)};
    }
    return {
      ask:"兩條弦各看第一個波腹，起始都在最高點。轉盤只轉一圈，從第 0 孔起，每隔 "+step+" ms 經過一孔。拖線連兩孔或依序點選，兩次等亮閃光留下的平均位移，低頻、高頻弦依序要 "+goal.join("%、")+"%，各容許 2 個百分點。",
      hint:"波腹的高度占振幅 100 cos(2πft)%，向上為正。用各自量到的頻率，時間換成秒。兩次取樣保留正負號再平均。金線中點的空圈是平均高度，白虛線是目標。兩個孔不分先後。",
      axes:[axis("閃光孔 A",15,0,label),axis("閃光孔 B",15,1,label)],
      example,
      grips:()=>ports.map((_,k)=>socket(k)),
      draw([i,j],t){
        C(117,120,108,"#122940",steel,4);
        C(117,120,78,bg,steel,2);
        L(...ports[i],...ports[j],gold,4);
        L(117,120,...polar(117,120,106,tau*t-pi/2),mint,2.5);
        for(const [k,p] of ports.entries()){
          const on=k===i||k===j,col=on?gold:dim;
          C(...p,on?14:11,bg,col,on?3.2:1.6);
          const [x,y]=polar(117,120,63,k*pi/8-pi/2);
          R(x-11,y-10,22,20,bg,"none",0);
          W(x,y,k,col,16);
        }
        C(117,120,6,steel,ink);
        const X=k=>249+13.6*k;
        for(const [n,f] of freq.entries()){
          const y=71+n*111,col=n?mint:blue,Y=k=>y-.375*wave(f,k);
          const mid=(Y(i)+Y(j))/2,target=y-.375*goal[n];
          L(245,y,460,y,steel,1.5);
          L(245,target,460,target,ink,1.6,true);
          P(points(120,(_,s)=>[X(15*s),Y(15*s)]),col,2.2);
          L(X(i),Y(i),X(j),Y(j),gold,1.4);
          C((X(i)+X(j))/2,mid,4.4,bg,gold,2.4);
          for(const k of [i,j]){
            L(X(k),y-38,X(k),y+38,gold,1.8,true);
            C(X(k),Y(k),4.5,gold,bg,1.4);
          }
          W(293,y-53,u(f,"Hz"),col,17);
          W(408,y-53,"◎ "+sign(goal[n])+"%",ink,16);
        }
      },
      live,
      judge(a){
        if(a[0]===a[1])return liveResult(false,live(a),"選兩個不同的閃光孔。");
        const q=sample(a),match=q.map((x,n)=>near(x,goal[n],2)),ok=match.every(Boolean);
        return liveResult(ok,q.map((v,k)=>sign(v,digits(v,goal[k],2,2))+"%").join(" / "),ok?
          "閃光時間相同，兩條弦在這兩刻的相位卻不同。影像重心還取決於兩次位移的方向。":
          match.some(Boolean)?"只有一條弦符合。沿另一條曲線找高低互補的兩點，再用第一條弦複核。":
          "看兩條曲線上的兩個金點。若在軸的兩側，平均位移會互相抵銷一部分。");
      }
    };
  },"兩張照片的頻率不同。同時閃光兩次，兩條弦的影像會偏向同一邊嗎？");

  kit.consequence.add("reflection-boundary","讓兩道回波在接縫相遇",c=>{
    const [a,b]=pair(c),speeds=[20,26,35,40,50,60,70,80],right=[45,65,50][c.round];
    const x=j=>5+j,arrival=([i,j])=>[10*x(j)/speeds[i],10*(100-x(j))/right];
    // A wave-speed discontinuity at the splice under common tension.
    // The interface displacement is the sum of the two transmitted
    // waves, each weighted by its incident mechanical impedance.
    const height=i=>2*(right*a+speeds[i]*b)/(right+speeds[i]);
    // Bias the nominal impedance toward a balanced pulse contribution.
    // Pick a buildable speed before expressing the design as a displacement.
    const preferred=[28,60,43][c.round]*Math.abs(a/b)**.45;
    const n=optimum([1,2,3,4,5,6],i=>-Math.abs(preferred-speeds[i]));
    const target=val(height(n));
    const example=[n,Math.round(100*speeds[n]/(speeds[n]+right))-5];
    const X=s=>30+4.2*s,slot=i=>[43+56*i,28];
    const live=([i,j])=>u(speeds[i],"m/s")+" · "+u(x(j),"cm");
    return {
      ask:"把較低、較高的兩筆帶號回波從左、右送入 1 m 拼接繩。右段波速 "+right+" m/s。點上排換左段材料，拖接縫使兩峰到時差不超過 0.5 ms。若兩峰同步到達，接縫位移須為 "+sign(target)+" ± 0.08 cm。",
      hint:"白短線是同步位移目標，Δt 取左減右。各段時間是長度除以波速。張力相同時，接縫的同步位移為 2(a／v左＋b／v右) ÷ (1／v左＋1／v右)。a、b 分別取兩個帶號讀數。先比波速，再按路程分配接縫位置。",
      axes:[axis("左繩波速",7,7,i=>u(speeds[i],"m/s")),axis("接縫距左端",90,4,j=>u(x(j),"cm"))],
      example,
      grips:()=>[...speeds.map((_,k)=>tap(0,slot(k),blue,([,j])=>[k,j],"",false)),
        rail(1,points(90,k=>[X(x(k)),139]),gold)],
      draw([i,j],t){
        const v=speeds[i],k=x(j),[ta,tb]=arrival([i,j]),s=t*Math.min(ta,tb);
        // Add reflected and transmitted pulse fronts as they reach the
        // joint. The two pieces share one displacement even when their
        // incoming peaks have different heights and opposite signs.
        const reflect=(right-v)/(right+v),width=1.5;
        const pulse=u=>Math.max(0,1-Math.abs(s-u)/width);
        const Y=h=>139-h*4.5;
        const joint=a*(1+reflect)*pulse(ta)+b*(1-reflect)*pulse(tb);
        for(const [n,speed] of speeds.entries()){
          const [u,y]=slot(n),col=n===i?gold:dim;
          R(u-22,y-18,44,36,n===i?steel:bg,col,6);
          W(u,y-4,speed,ink,16);
          L(u-14,y+10,u+14,y+10,blue,125/speed);
        }
        for(const [left,speed,col] of [[true,v,blue],[false,right,mint]]){
          const bound=left?0:100;
          const offset=left?ta:tb;
          const travel=left?-v/10:right/10;
          const knots=[bound,k];
          for(const f of [s-width,s,s+width]){
            for(const time of [offset-f,f-ta,f-tb]){
              const pos=k+time*travel;
              if(time>0&&pos>0&&pos<100)knots.push(pos);
            }
          }
          L(X(bound),139,X(k),139,dim,1.5,true);
          P(knots.sort((x,y)=>x-y).map(pos=>{
            const t=(pos-k)/travel;
            const h=left?a*pulse(ta-t)+a*reflect*pulse(ta+t)+b*(1-reflect)*pulse(tb+t):
              b*pulse(tb-t)-b*reflect*pulse(tb+t)+a*(1+reflect)*pulse(ta+t);
            return [X(pos),Y(h)];
          }),col,1.5+92/speed);
        }
        L(X(k),85,X(k),192,gold,1.7,true);
        C(X(k),Y(joint),5,gold,bg,1.3);
        L(X(k)-11,Y(target),X(k)+11,Y(target),ink,2.4);
        scale(30,204,450,204,50,5,6);
        W(82,69,sign(a)+" cm",blue,17);
        A(137,69,193,69,blue,2.3);
        A(338,69,282,69,mint,2.3);
        W(398,69,sign(b)+" cm",mint,17);
        W(235,225,"100 cm",dim,16);
      },
      live,
      judge(a){
        const [x,y]=arrival(a),d=x-y,h=height(a[0]),ok=near(d,0,.5)&&near(h,target,.08);
        return liveResult(ok,"Δt "+sign(d,3)+" ms · yₛ "+sign(h,3)+" cm",ok?
          "改接縫位置只改到時。同步位移則取決於兩端振幅的正負和兩條繩的波速比。":
          !near(h,target,.08)?"接縫的同步位移不合。左段越慢，左路帶號位移的權重越大。":
          d>0?"左路較晚到。讓接縫向左，縮短左段。":"右路較晚到。讓接縫向右，縮短右段。");
      }
    };
  },"兩條路返回的脈衝各是峰還是谷？保留符號，把它們從不同材料的繩送到同一接點。");

  kit.consequence.add("sound-vacuum","讓拾振片分開兩條聲路",c=>{
    const measured=pair(c),solid=c.rows.map(r=>[2,12,9,3][r.k]);
    const gas=measured.map((v,k)=>v-solid[k]),angle=i=>3*i;
    // Orthogonal, incoherent pressure-driven and support-driven inputs.
    // The two independent pickups report power along their sensing axes.
    const meter=a=>{
      let base=0,air=0;
      for(const [n,i] of a.entries()){
        const s=angle(i)*rad;
        base+=solid[n]*Math.sin(s)**2;air+=gas[n]*Math.cos(s)**2;
      }
      return [air+base,base];
    };
    // Compensate the nominal sensing angle for each support's power.
    // The same pair of angles cannot simply be reused across covers.
    const example=[[24,66],[57,18],[78,42]][c.round].map((q,k)=>
      Math.round(Math.atan(Math.tan(q*rad)*Math.sqrt(6/solid[k]))/(3*rad)));
    const goal=meter(example).map(q=>val(q));
    const hinge=n=>[n?447:33,173],pin=(n,i)=>polar(...hinge(n),95,n?pi+angle(i)*rad:-angle(i)*rad);
    const live=([i,j])=>"A "+angle(i)+"° · B "+angle(j)+"°";
    return {
      ask:"把總讀值低、高的兩罩排為 A、B。各罩以水平氣路和鉛直底座驅動一片單軸感測器，兩路互不相干。拖兩片轉向。兩罩合計原壓時 "+goal[0]+" 格，全抽空後 "+goal[1]+" 格，各容許 0.15 格。",
      hint:"各罩原總讀值減去標籤上的底座值，就是氣路分量。拾振片與水平夾 θ 時，氣路讀到原來的 cos²θ 倍，底座讀到 sin²θ 倍。抽空只消去氣路。先算出希望留下的氣路分量。",
      axes:[axis("A 片仰角",30,1,k=>angle(k)+"°"),axis("B 片仰角",30,1,k=>angle(k)+"°")],
      example,
      grips:()=>[rail(0,points(30,i=>pin(0,i)),gold),rail(1,points(30,j=>pin(1,j)),mint)],
      draw(a,t){
        const q=meter(a);
        for(const [n,i] of a.entries()){
          const [x,y]=hinge(n),[u,v]=pin(n,i),s=n?-1:1,col=n?mint:gold;
          R(x-(n?116:16),56,132,137,"#102639",steel,14);
          arc(x,y,95,n?pi:0,n?1.5*pi:-pi/2,dim);
          for(let k=0;k<=30;k+=5)L(...pin(n,k),...polar(x,y,89,n?pi+angle(k)*rad:-angle(k)*rad),dim,2);
          S(x,222,x,178,5,6,dim);L(x-12,223,x+12,223,steel,4);
          if(gas[n]>0)for(let k=0;k<4;k++){
            const u=x+s*(23+20*(k+t));
            L(u,164,u,183,blue,1.5);
          }
          L(x,173,u,173,blue,4);L(u,173,u,v,violet,4);
          L(x,y,u,v,col,7);C(x,y,7,steel,ink);C(u,v,6,col);
          W(x+s*49,25,(n?"B ":"A ")+measured[n],col,18);
          W(x+s*66,213,"↕ "+solid[n],violet,17);
        }
        for(const [n,v] of q.entries()){
          const y=94+n*85;
          W(239,y-32,n?"P = 0":"P₀",ink,16);
          L(173,y,307,y,steel,10);
          const rel=z=>173+134*z/(measured[0]+measured[1]);
          L(173,y,rel(v),y,n?violet:blue,7);
          L(rel(goal[n]),y-10,rel(goal[n]),y+10,ink,2.5);
          W(239,y+23,"◎ "+goal[n],dim,16);
        }
      },
      live,
      judge(a){
        const q=meter(a),ok=q.every((x,k)=>near(x,goal[k],.15));
        return liveResult(ok,q.map(x=>val(x,3)).join(" / "),ok?
          "氣體抽掉後，底座的振動仍能傳進來。只看兩罩原壓的總和，無法知道各聲路占了多少。":
          !near(q[1],goal[1],.15)?(q[1]>goal[1]?"真空時太強。把底座貢獻大的那一片轉得更平。":"真空時太弱。讓拾振片更靠近鉛直。"):
          "底座的和已符合。保持它不變，一片抬高、另一片放低，比較各罩氣路的改變。");
      }
    };
  },"如果把氣體抽光，原來較大的一筆總讀值一定還是比較大嗎？先看兩罩各有多少振動來自底座。");

  kit.consequence.add("dispersion","找兩片光楔的條紋交點",c=>{
    const angle=pair(c),waves=c.rows.map(t=>[.45,.65,.55,.60][t.k]);
    const n=angle.map(a=>Math.SQRT1_2/Math.sin(a*rad));
    const desired=[[1,0],[1,1],[0,1]][c.round];
    // Separate equal-amplitude two-beam interferometers. The local
    // reference phase is zero, with normal incidence and a double pass.
    const thickness=([i,j])=>[.70+.01*i,.62+.006*i+.012*j];
    const ratio=a=>thickness(a).map((t,k)=>2*n[k]*t/waves[k]);
    const intensity=a=>ratio(a).map(m=>100*Math.cos(pi*m)**2);
    const fits=a=>intensity(a).every((q,k)=>near(q,100*desired[k],5));
    const offset=([x,y])=>Math.hypot(x-25,y-16);
    const example=optimum(two(50,32),a=>fits(a)?-offset(a):-Infinity);
    const X=x=>25+5.6*x,Y=y=>211-5.6*y;
    const live=([x,y])=>"( "+x+", "+y+" ) mm · "+u(offset([x,y]),"mm");
    return {
      ask:"小折射角為 A，大角為 B。沿兩台干涉儀共用的定位板拖探頭，使 "+["A 亮、B 暗","A、B 都亮","A 暗、B 亮"][c.round]+"。亮須達峰值的 95%，暗至多 5%。在合格位置中，離中心紅十字的距離不要比最短值多出 1 mm。",
      hint:"各用 n＝sin 45°／sin 折射角。從左下量 x、y（mm），玻璃厚度為 0.70＋0.010x 與 0.62＋0.006x＋0.012y（μm）。各光束垂直往返，與等幅同相參考光干涉，亮度比 cos²(2πnt/λ)，λ 用各自的原波長。",
      axes:[axis("探頭向右",50,1,i=>u(i,"mm")),axis("探頭向上",32,1,j=>u(j,"mm"))],
      example,
      grips:()=>[pad(0,1,mesh(50,32,(i,j)=>[X(i),Y(j)]),gold)],
      draw([i,j],t){
        R(23,29,284,184,bg,steel,4);
        // Parallel lines of constant optical thickness. Alternate
        // continuously bright and broken dark fringe centre lines.
        for(let k=0;k<2;k++){
          const col=k?mint:blue,d=(k?.006:.01)*2*n[k]/waves[k];
          const start=(k?.62:.70)*2*n[k]/waves[k];
          const span=k?114:50;
          for(let order=Math.ceil(2*start);order<=2*(start+d*span);order++){
            const h=(order/2-start)/d,x1=Math.max(0,h-64),x2=Math.min(50,h);
            if(k)L(X(x1),Y((h-x1)/2),X(x2),Y((h-x2)/2),col,order%2?1.6:4,!!(order%2));
            else L(X(h),Y(0),X(h),Y(32),col,order%2?1.6:4,!!(order%2));
          }
        }
        const u0=X(25),v0=Y(16),x=X(i),y=Y(j);
        L(u0,v0,x,y,ink,1.8,true);
        L(u0-10,v0,u0+10,v0,red,3);L(u0,v0-10,u0,v0+10,red,3);
        C(x,y,12,"none",gold,1.7);
        scale(25,217,305,217,50,5,7);scale(18,211,18,Y(32),32,4,-7);
        const hit=intensity([i,j]);
        for(let k=0;k<2;k++){
          const col=k?mint:blue,Y=22+k*112;
          W(395,Y,(k?"B ":"A ")+waves[k].toFixed(2)+" μm",col,16);
          W(395,Y+28,"n ≈ "+val(n[k],5),ink,16);
          L(338,Y+61,458,Y+61,steel,11);
          L(338,Y+61,338+1.2*hit[k],Y+61,col,7);
          const x=338+120*desired[k];
          C(x,Y+61,9+t*1.5,"none",ink,2);
          W(395,Y+87,desired[k]?"≥ 95%":"≤ 5%",ink,16);
        }
      },
      live,
      judge(a){
        const [x,y]=intensity(a),ok=fits(a)&&offset(a)<=offset(example)+1+1e-9;
        return liveResult(ok,"A "+val(x,digits(x,100*desired[0],5,2))+"% · B "+val(y,digits(y,100*desired[1],5,2))+"% · r "+u(offset(a),"mm",3),ok?
          "光楔厚度沿不同方向增加。同一條直紋和多條斜紋相交，最靠近中心的合格交點才最省位移。":
          fits(a)?"明暗已符合。找離紅十字更近的另一個交點。":
          !near(x,100*desired[0],5)?"先看 A 的直紋。實線是亮紋中心，虛線是暗紋中心。":
          "保持橫座標，上下移到 B 的斜紋。實線亮、虛線暗。");
      }
    };
  },"從兩個折射角能推回玻璃內的波長嗎？若玻璃厚度逐漸改變，哪一束的亮暗輪替得快？");

  kit.consequence.add("rgb-color-mixing","用分色邊界校對兩條灰階掃描線",c=>{
    const [low,high]=pair(c),delta=high-low;
    const rgb=[[100,0,0],[0,40,0],[0,0,100],[60,0,60],[20,20,20]];
    // Measurements use linear light; encode swatches to sRGB for display.
    const srgb=p=>p<=.0031308?12.92*p:1.055*p**(1/2.4)-.055;
    const colors=c.rows.map(r=>"rgb("+rgb[r.k].map(v=>Math.round(255*srgb(v/100))).join(",")+")");
    const h=i=>25+2.5*i,slope=j=>2*j-30;
    const level=([i,j],x)=>clamp((h(i)+x*Math.tan(slope(j)*rad))/100);
    const sample=a=>[-40,40].map(x=>low+delta*level(a,x));
    // Reference the geometric mean of the measured luminances.
    // Set more contrast for palettes with a larger relative span.
    const fraction=Math.sqrt(low)/(Math.sqrt(low)+Math.sqrt(high));
    const rise=Math.round((100*fraction-25)/2.5)+[5,2,-1][c.round];
    const tilt=Math.round((.42+delta/(low+high))*[-12,10,-6][c.round]);
    const example=[rise,15+tilt],target=sample(example).map(x=>val(x,3));
    const tolerance=val(.03*delta,3);
    const X=x=>165+1.8*x,Y=q=>210-1.8*q;
    const at=(i,j)=>polar(165,Y(h(i)),118,-slope(j)*rad);
    const live=([i,j])=>"h = "+h(i)+"% · θ = "+sign(slope(j))+"°";
    return {
      ask:"把灰階較亮的色片放下方，另一片放上方。上下推分界中心，再拖右端轉動。兩條直線感測器各從頂到底均勻取樣。左、右平均亮度要 "+target.join("%、")+"%，容許差各 "+tolerance+" 個百分點。",
      hint:"先將目標減去暗片亮度，再除以兩讀數的差，就是該處亮片所占比例。兩感測器離中心各為片高的 40%。亮片高度從中心往右增加 40 tan θ 個百分點，往左減少同樣多。",
      axes:[axis("中心分界高度",20,1,k=>h(k)+"%"),axis("分界傾角",30,15,k=>sign(slope(k))+"°")],
      example,
      grips:([i])=>[rail(0,points(20,n=>[165,Y(h(n))]),gold),{...rail(1,points(30,j=>at(i,j)),mint),reach:29}],
      draw([i,j],t){
        const a=[i,j],v=sample(a),y=Y(h(i));
        R(X(-40),30,144,180,colors[0],"none",0);
        P([[X(-40),210],[X(40),210],[X(40),Y(100*level(a,40))],[X(-40),Y(100*level(a,-40))]],colors[1],1,colors[1],true);
        for(const [n,x] of [-40,40].entries()){
          const line=X(x),col=n?mint:gold,yp=Y(100*level(a,x));
          L(line,30,line,210,bg,8);
          L(line,30,line,210,ink,4.5);
          L(line,yp,line,210,col,4.5);
          C(line,Y(100*t),4.8,col,bg,2);
          const yy=56+n*110;
          W(383,yy-24,(n?"B ":"A ")+target[n]+"%",col,17);
          const place=q=>312+(q-low)*144/delta;
          L(312,yy+14,456,yy+14,steel,10);
          L(312,yy+14,place(v[n]),yy+14,col,6);
          L(place(target[n]),yy+3,place(target[n]),yy+25,ink,2.5);
        }
        const p=at(i,j),q=[330-p[0],2*y-p[1]];
        L(...q,...p,bg,7);L(...q,...p,ink,3);
        L(165,30,165,210,dim,1.5,true);
        W(93,15,"A",gold,17);W(237,15,"B",mint,17);
        W(165,15,low+"%",ink,16);W(165,225,high+"%",ink,16);
      },
      live,
      judge(a){
        const p=sample(a),ok=p.every((v,k)=>near(v,target[k],tolerance));
        return liveResult(ok,p.map((v,k)=>val(v,digits(v,target[k],tolerance,4))+"%").join(" / "),ok?
          "升降中心會同時改變兩筆平均值。轉動邊界時，一邊多出的亮片面積正好抵銷另一邊少掉的部分。":
          !near(p[0]+p[1],target[0]+target[1],2*tolerance)?"兩筆的和還不符，先移分界中心。注意線性亮度和三色總和不同。":
          "平均值接近了。保持中心，改變傾角以調整左右亮度差。");
      }
    };
  },"哪片彩色材料在灰階下較亮？把兩片放進同一條掃描線，能用亮度算出各自占幾成嗎？");

  kit.consequence.add("lens-focal-measurement","用偏心透鏡投出指定光斑",c=>{
    const [f,g]=pair(c),d=i=>6+i/2,height=j=>j/2-2.5;
    const X=q=>39+9.25*q,Y=h=>120-7.5*h;
    // Distances along the bench are cm; heights are mm throughout.
    function ray(y,[i,j]){
      const first=-y/f,at=y+d(i)*first;
      const last=first-(at-height(j))/g;
      return [at,at+(40-d(i))*last];
    }
    const beam=a=>{
      const b=ray(2,a)[1],q=ray(-2,a)[1];
      return [(b+q)/2,Math.abs(b-q)/2];
    };
    const example=[2*(f+g-[8,4,12][c.round]-6),[2,9,6][c.round]];
    const [center,radius]=beam(example).map(x=>val(x));
    const live=([i,j])=>"d = "+u(d(i),"cm")+" · h = "+u(height(j),"mm");
    return {
      ask:"半徑 2 mm 的平行光先經短焦鏡，螢幕在它後方 40 cm。抓長焦鏡的鏡心，沿光軸移動或升降。光斑中心高須為 "+sign(center)+" ± 0.12 mm，半徑 "+radius+" ± 0.10 mm。向上為正。",
      hint:"用上、下兩條邊光線追跡。以 mm 表高度，沿軸用 cm。每經一片薄鏡，斜率扣掉（光線高度−鏡心高度）÷ 該鏡焦距。前進一段距離，高度就加上當前斜率乘距離。",
      axes:[axis("兩鏡間距",56,2,k=>u(d(k),"cm")),axis("第二鏡中心高",10,0,k=>u(height(k),"mm"))],
      example,
      grips:()=>[{...pad(0,1,mesh(56,10,(i,j)=>[X(d(i)),Y(height(j))]),gold),reach:27}],
      draw(a,t){
        const [i,j]=a,x=X(d(i)),y=Y(height(j)),screen=X(40);
        L(12,Y(0),screen,Y(0),dim,1.6,true);
        L(screen,3,screen,237,dim,6);
        for(const [p,q,focal] of [[X(0),Y(0),f],[x,y,g]]){
          P(points(40,(_,f)=>[p+92/focal*Math.cos(tau*f),q+60*Math.sin(tau*f)]),blue,2.5,"#20496b",true);
          L(p,q-62,p,q+62,blue,1.6,true);
        }
        for(const value of [-2,0,2]){
          const [mid,end]=ray(value,a),col=value>0?gold:value<0?mint:ink;
          L(9,Y(value),X(0),Y(value),col,2);
          L(X(0),Y(value),x,Y(mid),col,2,!value);
          L(x,Y(mid),screen,Y(end),col,2,!value);
          const f=40*t,now=f<d(i)?value+(mid-value)*f/d(i):mid+(end-mid)*(f-d(i))/(40-d(i));
          C(X(f),Y(now),3.4,col);
          C(screen,Y(end),3.8,col);
        }
        for(const v of [-1,1]){
          const u=Y(center+v*radius);
          L(screen+9,u,screen+31,u,ink,3);
        }
        L(screen+21,Y(center-radius),screen+21,Y(center+radius),gold,2);
        L(screen+36,Y(center),screen+49,Y(center),gold,3);
        W(98,19,"f₁ = "+u(f,"cm"),blue,16);W(265,19,"f₂ = "+u(g,"cm"),blue,16);
        scale(X(0),226,X(35),226,35,5,6);
        W(screen+34,19,"40 cm",dim,16);
      },
      live,
      judge(a){
        const [q,r]=beam(a),ok=near(q,center,.12)&&near(r,radius,.1);
        return liveResult(ok,"h "+sign(q,3)+" mm · r "+u(r,"mm",3),ok?
          "升降第二鏡把所有光線的斜率改變相同的量，光斑一起平移，大小不變。改兩鏡間距才會改變光斑半徑。":
          !near(r,radius,.1)?"先沿光軸移第二鏡，讓兩條邊光線在屏上的間距接近右側金線的長度。":
          q>center?"半徑接近了，光斑太高。保持鏡距，把第二鏡放低。":"半徑接近了，光斑太低。保持鏡距，把第二鏡抬高。");
      }
    };
  },"把焦距不同的兩片鏡放在平行光中，移動第二鏡時，哪個方向能只改光斑位置、不改大小？");
})(window.ProbeLab);
