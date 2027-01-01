/* Wave, thermal and optics applications. The previous reading challenge
   supplies a confirmed sample or an observed extremum, never a hidden key. */
(function(kit){
  "use strict";
  const {L,A,C,R,P,W,S,mint,gold,blue,red,violet,ink,dim,steel,bg}=kit.art.tools;
  const {axis,choice,rail,pad,line,handle}=kit.inquiry;
  const pi=Math.PI,tau=2*pi,rad=pi/180;
  const num=(x,n=2)=>String(+x.toFixed(n)),u=(x,s,n=2)=>num(x,n)+"\u00a0"+s;
  const clamp=(n,lo=0,hi=1)=>Math.max(lo,Math.min(hi,n));
  const near=(a,b,d=1e-8)=>Math.abs(a-b)<=d+1e-9;
  const result=(ok,value,why)=>({ok,note:value+" · "+why});
  const points=(last,f)=>Array.from({length:last+1},(_,i)=>f(i,i/last));
  const mesh=(n,m,f)=>points(n,i=>points(m,j=>[...f(i,j),i,j])).flat();
  const polar=(x,y,r,a)=>[x+r*Math.cos(a),y+r*Math.sin(a)];
  function arc(x,y,r,a,b,col=dim,width=2,n=42){
    P(points(n,(_,t)=>polar(x,y,r,a+t*(b-a))),col,width);
  }
  function ticks(x,y,x1,y1,n,major=5,d=10,color=dim){
    const dx=x1-x,dy=y1-y,len=Math.hypot(dx,dy);
    L(x,y,x1,y1,color,1.5);
    for(let i=0;i<=n;i++){
      const a=x+dx*i/n,b=y+dy*i/n,h=d*(i%major?.48:1)/len;
      L(a,b,a-h*dy,b+h*dx,color,i%major?1.2:2.2);
    }
  }
  const answer=(n,condition)=>{
    for(let i=0;i<=n;i++)if(condition(i))return i;
    throw RangeError("Wave application outside instrument scale");
  };

  kit.consequence.add("spring","撞上彈簧車的擺球",c=>{
    const m=c.sample,b=.5,lever=125;
    const period=latch=>tau*Math.sqrt((m+b*latch)/20);
    const height=i=>.5*(1-Math.cos(3*i*rad));
    function compression(i,latch){
      // After the hit the ball either leaves the cart or its light cord
      // detaches and the combined load starts a free spring oscillation.
      const v=Math.sqrt(20*height(i)),mass=m+latch*b;
      const speed=(latch?1:2)*b*v/(m+b);
      return 1000*speed*Math.sqrt(mass/20);
    }
    const release=[7,15,22][c.round]+Math.floor(2*m);
    const lock=(c.round+Math.round(2*m))%2;
    const target=Math.round(compression(release,lock)),T=+num(period(lock),3);
    const ends=["彈性","黏住"],at=i=>polar(144,32,lever,(90+3*i)*rad);
    const live=([i,k])=>ends[k]+" · "+3*i+"° · h = "+u(100*height(i),"cm");
    return {
      ask:"擺長 50 cm，球質量 0.5 kg，撞車時脫線。原車質量 "+m+" kg，彈簧 20 N/m，g＝10 m/s²。點車頭選完全彈性或黏住，沿弧放球。重現週期 "+T+" s 及最大壓縮 "+target+" ± 5 mm。",
      hint:"週期能看出球有沒有留在車上。先由落高求球速。撞後車速是球速乘 0.5／總質量，完全彈性時再乘二。最大壓縮時，振動物的動能全存入彈簧。",
      axes:[axis("離鉛直的角度",30,2,i=>3*i+"°"),choice("車頭接法",ends)],
      example:[release,lock],
      grips:()=>[{...rail(0,points(30,at),gold),reach:18},handle([1],194,113,([i,k])=>[i,1-k],mint,{tap:true})],
      draw([i,k],t){
        const [x,y]=at(i),tip=compression(i,k)/4,shift=tip*Math.sin(pi*clamp((t-.48)/.52)/2);
        L(18,157,466,157,steel,1.6,true);
        arc(144,32,lever,pi/2,pi,dim,2);
        for(let a=0;a<=30;a+=5)L(...at(a),...polar(144,32,lever+9,(90+3*a)*rad),dim,2);
        L(144,32,x,y,gold,2.3,t>=.48);C(x,y,11,t<.48?gold:bg,gold,2);C(144,32,5,ink);
        if(t<.48)C(...at(i*Math.cos(pi*t/.96)),7,ink);
        L(11,y,11,157,blue,2);W(83,16,"0.5 kg",ink,17);
        W(322,19,"T = "+T+" s     "+target+" mm",ink,19);
        W(316,50,"M = "+m+" kg",mint,18);
        R(157,137,52,40,bg,dim,4);
        R(181,96,26,31,steel,mint,4);
        if(k){P([[185,103],[185,120],[203,120],[203,103]],gold,4)}
        else S(181,112,207,112,3,8,mint);
        L(194,126,182+shift,137,mint,1.7,true);
        L(155+target/4,130,155+target/4,197,gold,2,true);
        R(155+shift,137,56,39,blue,ink,5);
        if(t>=.48){
          if(k)C(144+shift,157,10,gold);
          else{
            // An elastic collision of equal masses leaves the ball at rest
            // horizontally. A heavier cart sends it back into the tray.
            const dt=Math.min(Math.sqrt(24/1250),(t-.48)/.52*period(0)/4);
            const recoil=(b-m)/(m+b)*Math.sqrt(20*height(i));
            C(144+250*dt*recoil,157+1250*dt*dt,10,gold);
          }
        }
        for(const d of [166,200])C(d+shift,183,7,steel,ink);
        S(211+shift,156,454,156,10,12);
        R(454,123,12,68,steel,ink,2);
        L(15,191,465,191,dim,3);
        ticks(155,197,280,197,10,2,8);
        W(84,220,3*i+"°",gold,19);W(155,221,"0",dim,17);W(280,221,"500 mm",dim,17);
        W(402,220,ends[k],mint,18);
      },
      live,
      judge([i,k]){
        const d=compression(i,k),match=near(period(k),T,.001),ok=match&&near(d,target,5);
        return result(ok,"T = "+u(period(k),"s",3)+" · "+u(d,"mm",1),ok?
          "撞後留下的質量和傳給車的速度都對了。彈性碰撞時，球也可能把一部分能量帶走。":
          !match?(period(k)>T?"週期太長。振動時有多餘的質量跟著車走。":"週期太短。振動的質量是否還要算進擺球？"):
          d<target?"車停得太早。放手處再高些。":"車衝過了標線。降低擺球的起點。");
      }
    };
  });

  kit.consequence.add("resonance","只拍清楚琴箱的震動",c=>{
    const f=c.anchor.x,gain=c.anchor.ys[0],shots=c.round+1;
    const A0=[1,1.5,2][c.round],amp=A0*gain,limit=[2.8,4.6,5.9][c.round];
    const rps=i=>2*i+4,width=j=>3*(j+1);
    // Six equal openings. Motion blur is the widest excursion possible
    // during one exposure, saturated at the peak-to-peak displacement.
    const blur=(i,j)=>2*amp*Math.sin(pi*Math.min(.5,f*width(j)/(360*rps(i))));
    const pulse=i=>6*rps(i),right=answer(28,i=>pulse(i)===f*shots);
    const safe=(i,j)=>blur(i,j)<=limit+1e-8;
    const widest=answer(15,j=>safe(right,j)&&(j===15||!safe(right,j+1)));
    const mount=(j,r=98)=>polar(119,119,r,(width(j)-51)*rad);
    const live=([i,j])=>u(rps(i),"r/s")+" · "+u(pulse(i),"Hz")+" · "+width(j)+"°";
    return {
      ask:"峰值 "+f+" Hz，倍率 "+gain+"，靜位移 "+A0+" mm。上下推馬達，讓六孔轉盤每週期拍 "+shots+" 次。沿盤邊拉開六孔，讓最大拖影不超過 "+limit+" mm，進光時間要最長。",
      hint:"每轉曝光六次。單孔開啟時間等於孔角除以一圈，再除以每秒轉數。箱壁過中央最快。曝光短於半週期時，最大拖影是兩倍振幅乘 sin(π × 頻率 × 曝光秒數)，更久就取峰谷差。",
      axes:[axis("轉盤每秒轉數",28,4,i=>u(rps(i),"r/s")),axis("單孔張角",15,15,j=>width(j)+"°")],
      example:[right,widest],
      grips:()=>[rail(0,line(28,424,198,424,42),mint),rail(1,points(15,j=>mount(j)),gold)],
      draw([i,j],t){
        C(119,119,103,steel,dim,2);
        const a0=-51*rad,span=width(j)*rad;
        for(let k=0;k<6;k++){
          const theta=a0+k*pi/3,edge=r=>points(13,(_,s)=>polar(119,119,r,theta+span*s));
          P([...edge(43),...edge(91).reverse()],k?blue:gold,1.6,bg,true);
          L(...polar(119,119,45,theta+span),...polar(119,119,99,theta+span),k?dim:gold,2);
        }
        C(119,119,32,bg,ink);W(119,119,width(j)+"°",gold,19);
        arc(119,119,98,-48*rad,-3*rad,gold,2.1);
        L(233,19,233,222,steel,2);
        W(313,19,pulse(i)+" Hz",ink,19);
        W(313,54,num(1000*width(j)/(360*rps(i)))+" ms",dim,17);
        // A moving slit leaves a trail across a fixed-length film frame.
        R(250,85,123,70,bg,dim,5);
        const mag=5.2,x=311,phase=pi*Math.min(.5,f*width(j)/(360*rps(i)));
        const trace=v=>x+2*mag*amp*Math.sin((2*v-1)*phase);
        for(let q=0;q<=8;q++)L(trace(q/8),102,trace(q/8),138,steel,3);
        L(trace(t),98,trace(t),142,ink,4);
        for(const side of [-1,1])L(x+side*mag*limit,86,x+side*mag*limit,154,gold,2.1,true);
        W(311,185,"≤ "+limit+" mm",gold,17);
        W(311,216,u(blur(i,j),"mm"),ink,17);
        L(424,42,424,198,steel,9);
        ticks(442,198,442,42,28,7,11);
        R(407,185-156*i/28,34,26,steel,mint,5);
        W(419,222,rps(i)+" r/s",mint,18);
      },
      live,
      judge([i,j]){
        const sync=pulse(i)===shots*f,clear=safe(i,j),open=j===15||!safe(i,j+1),ok=sync&&clear&&open;
        return result(ok,pulse(i)+" Hz · "+u(blur(i,j),"mm"),ok?"每圈曝光六次，孔寬剛好保住清晰度。再開一格就會拖影。":
          !sync?(pulse(i)>shots*f?"每個週期拍得太多。先降低轉速。":"每個週期拍得太少。先提高轉速。"):
          !clear?"拍攝節奏正確，但琴箱過中央時會拖影。縮短曝光。":"拖影合格，還可以讓更多光進來。");
      }
    };
  });

  kit.consequence.add("physical-pendulum","讓轉臺無偏心地慢下來",c=>{
    const radius=c.anchor.x,J=radius*radius;
    const [left,right,x,y]=[[250,500,50,25],[300,200,30,45],[200,250,50,40]][c.round];
    const distance=i=>10+2.5*i;
    const spin=(l,r)=>3*J/(J+(left*l*l+right*r*r)/1e7);
    const goal=+num(spin(x,y),2),fr=([i,j])=>spin(distance(i),distance(j));
    const live=([i,j])=>u(left,"g")+" × "+u(distance(i),"cm")+" · "+u(right,"g")+" × "+u(distance(j),"cm");
    const place=(i,d)=>[237+d*2.86*distance(i)*Math.cos(28*rad),115+d*.99*distance(i)*Math.sin(28*rad)];
    return {
      ask:"最快掛孔距重心 "+radius+" m，等於迴轉半徑。把 1 kg 展品放平，配重原在中央，整體每秒轉三圈。無外力矩，沿兩支滑臂移配重，讓重心留在軸上且轉速為 "+goal+" ± 0.02 圈/s。",
      hint:"兩側質量乘半徑要相同。展品慣量是質量乘迴轉半徑的平方。加上各配重的質量乘半徑平方後，總慣量乘轉速不變。",
      axes:[axis("左配重半徑"+" ("+left+" g)",24,4,i=>u(distance(i),"cm")),axis("右配重半徑"+" ("+right+" g)",24,4,i=>u(distance(i),"cm"))],
      example:[(x-10)/2.5,(y-10)/2.5],
      grips:()=>[-1,1].map((d,k)=>rail(k,points(24,i=>place(i,d)),k?gold:mint)),
      draw([i,j],t){
        const a=distance(i),b=distance(j),hz=spin(a,b);
        const orbit=(r,phi)=>[237+2.86*r*Math.cos(phi),115+.99*r*Math.sin(phi)];
        // A horizontal disk, projected obliquely. The groove lies at one
        // fixed azimuth. Its radial scale, rather than perspective, gives r.
        for(let d=10;d>=0;d-=5)P(points(80,(_,s)=>{
          const [x,y]=orbit(76,s*tau);return [x,y+d];
        }),d?steel:dim,1.7,d?steel:"#142a40",true);
        for(let r=20;r<76;r+=20)P(points(64,(_,s)=>orbit(r,s*tau)),steel,1.4);
        for(const [k,d] of [-1,1].entries()){
          const color=k?gold:mint,[cx,cy]=place(k?j:i,d),[ex,ey]=place(24,d);
          L(237,115,ex,ey,bg,14);
          ticks(...place(0,d),ex,ey,24,4,9,ink);
          R(cx-13,cy-12,26,24,steel,color,5);
        }
        C(237,115,11,dim,ink);C(237,115,4,bg);
        const phi=t*tau*hz;
        C(...orbit(74,phi),4.5,ink);
        const eccentric=(right*b-left*a)/(1000+left+right);
        C(237+2.86*eccentric*Math.cos(28*rad),115+.99*eccentric*Math.sin(28*rad),4.5,gold,bg,1.4);
        W(90,19,left+" g  ·  "+a+" cm",mint,18);
        W(383,19,right+" g  ·  "+b+" cm",gold,18);
        W(237,219,"3 → "+goal+" r/s",ink,19);
        W(237,19,"Δx = "+u(eccentric,"cm",1),dim,16);
      },
      live,
      judge([i,j]){
        const a=distance(i),b=distance(j),diff=left*a-right*b,hz=fr([i,j]);
        const ok=near(diff,0)&&near(hz,goal,.02);
        return result(ok,u(hz,"r/s",3)+" · Δ = "+u(diff,"g·cm"),ok?"一次矩相消，兩塊配重的慣量卻相加。總角動量守恆。":
          diff?"重心偏向"+(diff>0?"左側。縮短左臂，或把右側移遠。":"右側。縮短右臂，或把左側移遠。"):
          hz>goal?"重心已對。要更慢，保持距離比例，把兩邊一起往外移。":"重心已對。要更快，把兩邊按同一比例往內收。");
      }
    };
  });

  kit.consequence.add("pendulum-measure-g","從上方接住圓錐擺",c=>{
    const g=c.sample,omega2=[10,10.4,10.8][c.round],fraction=[12,8,6][c.round];
    const drop=g/omega2,r=100*Math.sqrt(1-drop*drop),theta=tau/fraction;
    const tx=r*Math.cos(theta),ty=r*Math.sin(theta);
    const origin=[179,202],X=x=>origin[0]+4.4*x,Y=y=>origin[1]-4.4*y;
    const track=mesh(52,42,(i,j)=>[X(i),Y(j)]);
    const live=([i,j])=>"("+i+", "+j+") cm · r = "+u(Math.hypot(i,j),"cm",1);
    return {
      ask:"同地 g＝"+g+" m/s²。1 m 圓錐擺穩定繞行，ω²＝"+omega2+" s⁻²。從正右方逆時針轉 1/"+fraction+" 圈，擺球會在哪裡？把俯視圖的接杯移到球正下方，容許 1 cm。",
      hint:"拉力的水平分量提供向心力，鉛直分量承重。懸點到球的垂直落差是 g／ω²。用繩長和落差求半徑，再從右方量轉過的角度。",
      axes:[axis("向右距離",52,5,i=>u(i,"cm")),axis("向上距離",42,6,i=>u(i,"cm"))],
      example:[Math.round(tx),Math.round(ty)],
      grips:()=>[pad(0,1,track,gold)],
      draw([i,j],t){
        W(73,20,"g = "+u(g,"m/s²"),mint,17);
        L(15,45,136,45,dim,3);
        // Side view is the orbit implied by the pupil's proposed radius.
        const a=Math.hypot(i,j),b=Math.sqrt(10000-a*a),y=45+1.13*b;
        L(61,45,61,161,dim,1.5,true);
        L(61,45,61+1.13*a,y,mint,2.5);
        C(61,45,4,mint);C(61+1.13*a,y,7,gold);
        L(61,y,61+1.13*a,y,dim,1.6,true);
        W(73,184,"h = "+num(b,1)+" cm",ink,17);
        W(73,216,"ω² = "+u(omega2,"s⁻²"),dim,17);
        L(150,15,150,225,steel,2);
        for(let n=0;n<=40;n+=5)L(X(0),Y(n),X(52),Y(n),n?steel:dim,n?1.2:2);
        for(let n=0;n<=50;n+=5)L(X(n),Y(0),X(n),Y(42),n?steel:dim,n?1.2:2);
        for(let n=0;n<=50;n+=10)W(X(n),226,n,dim,16);
        for(let n=10;n<=40;n+=10)W(432,Y(n),n,dim,16);
        W(448,207,"cm",ink,16);
        L(...origin,X(i),Y(j),gold,2.2);
        const endX=38*Math.cos(theta),endY=38*Math.sin(theta);
        L(...origin,X(endX),Y(endY),mint,1.7,true);
        arc(...origin,45,-theta,0,mint,2);
        A(...polar(...origin,45,-theta*.37),...polar(...origin,45,-theta),mint,2);
        C(...origin,4,ink);
        // A separate azimuth pointer gives no radius information.
        C(...polar(...origin,45,-theta*t),3.5,ink);
        C(X(i),Y(j),11,steel,gold);C(X(i),Y(j),4.4,bg,ink,1.3);
      },
      live,
      judge([i,j]){
        const a=Math.hypot(i,j),error=Math.hypot(tx-i,ty-j),ok=near(error,0,1);
        return result(ok,"Δ = "+u(error,"cm"),ok?"落差和半徑組成直角三角形，轉過的圈數決定接杯方向。":
          Math.abs(a-r)>1?(a>r?"接杯離軸太遠。繩子的鉛直投影要更長。":"接杯太靠近軸。別把鉛直落差當成繞行半徑。"):
          "半徑接近。從畫面正右方起算，看接杯是否轉到了指定方位。");
      }
    };
  });

  kit.consequence.add("spring-scale-buoyancy","潛艇要水平懸停",c=>{
    const rho=c.sample,hull=150,arm=[6,10,15][c.round],load=40;
    // Use a bellows with constant cross section so handle travel measures
    // displaced volume. The freight is internal and adds no displacement.
    const total=200+load,target=total/rho-hull,offset=load*arm/(target*rho);
    const X=i=>240+5.5*i,Y=j=>146-4*j;
    const neck=(i,j)=>[X(i),Y(j)];
    const live=([i,j])=>"x = "+u(i/2,"cm")+" · V = "+u(j*5,"mL");
    return {
      ask:"艇殼排開 150 mL，中央質量 200 g。艇內另有 "+load+" g 貨物在右 "+arm+" cm。液體密度 "+rho+" g/mL。左右移氣囊、往上拉充氣，排液質量與總質量相差不超過 2 g，氣囊與貨物的質量矩相差不超過 30 g·cm。",
      hint:"氣囊重量忽略。總質量除以密度就是懸停排液量。扣掉艇殼後，用氣囊多排開的液體質量乘位置，抵消貨物的力矩。",
      axes:[axis("氣囊離中央",30,0,i=>u(i/2,"cm")),axis("氣囊排液量",32,0,i=>u(i*5,"mL"))],
      example:[Math.round(offset*2),Math.round(target/5)],
      grips:()=>[pad(0,1,mesh(30,32,neck),gold)],
      draw([i,j],t){
        const x=X(i),y=Y(j),q=load*arm-rho*5*j*i/2;
        P([[13,184],[42,168],[438,168],[467,184],[438,201],[42,201]],dim,2,"#153047",true);
        L(240,132,240,206,ink,2,true);
        ticks(177,146,177,18,32,8,8,dim);
        for(let h=0;h<=32;h+=8)W(153,Y(h),h*5,dim,16);
        L(187,y,x-23,y,gold,1.5,true);
        W(64,147,"Δm = "+u(rho*(hull+5*j)-total,"g"),ink,17);
        ticks(240,152,X(30),152,30,4,11,dim);
        R(222,172,36,24,steel,ink,4);
        const dx=X(2*arm);
        R(dx-15,172,30,24,steel,gold,3);
        L(x,146,x,166,gold,4);
        R(x-23,144,46,5,steel,gold,2);
        if(j){
          R(x-22,y,44,146-y,"#344658",gold,3);
          for(let a=1;a<j;a+=2)L(x-20,Y(a),x+20,Y(a),dim,1.6);
        }
        A(x,146,x,146-.525*5*rho*j*t,mint,3.5);
        A(dx,183,dx,183+21*t,gold,3);
        W(217,221,"200 g",ink,17);
        W(dx,221,load+" g",gold,17);
        W(54,22,rho+" g/mL",mint,16);
        W(54,62,5*j+" mL",gold,18);
        C(55,98,23,steel,dim);
        const a=clamp(q/240,-1,1)*.65;
        L(...polar(55,98,-18,a),...polar(55,98,18,a),ink,3);
        C(55,98,4,mint);
      },
      live,
      judge([i,j]){
        const force=(150+5*j)*rho-total,moment=rho*5*j*i/2-load*arm;
        const balance=near(force,0,2),ok=balance&&near(moment,0,30);
        return result(ok,"Δm = "+u(force,"g")+" · ΔM = "+u(moment,"g·cm"),ok?
          "垂直合力與轉動趨勢都接近零。往外移氣囊會加大力矩，不會增加排液量。":
          !balance?(force<0?"仍在下沉。先擴大氣囊，多排開一些液體。":"整艘艇會上浮。先放掉部分氣體。"):
          moment<0?"浮力足夠，但貨物端下傾。氣囊要離中央更遠。":"貨物端向上翹。把氣囊移向中央。");
      }
    };
  });

  kit.consequence.add("heat","蒸氣打進量熱杯",c=>{
    const Ccup=c.sample,M=[100,120,140][c.round],goal=[39,46,57][c.round];
    // Steam at 100 °C condenses, and the condensate joins the final mass.
    const h=2260+4.2*(100-20);
    const water=i=>80+i,temp=(i,j)=>20+j*h/(Ccup+4.2*(water(i)+j));
    const steam=Math.round((goal-20)*(Ccup+4.2*M)/h),start=M-steam-80;
    const T=+num(temp(start,steam),1),live=([i,j])=>u(water(i),"g")+" + "+u(j,"g")+" → "+u(water(i)+j,"g");
    const x=i=>60+4*i,y=j=>157-10*j;
    return {
      ask:"杯的熱容量 "+Ccup+" J/K，杯與水起初 20°C。推左針筒加水、提右閥送入 100°C 蒸氣。全凝結後須有 "+M+" g 水，終溫 "+T+" ± 0.5°C。每克蒸氣凝結放熱 2260 J。",
      hint:"蒸氣也會變成水。先把每克蒸氣凝結後再冷卻到 20°C 的熱量合起來，這些熱要讓最後全部的水和杯子一起升溫。水每克每度需 4.2 J。",
      axes:[axis("初始水量",60,0,i=>u(water(i),"g")),axis("蒸氣質量",13,1,i=>u(i,"g"))],
      example:[start,steam],
      grips:()=>[rail(0,points(60,x0=>[x(x0),55]),blue),rail(1,points(13,j=>[425,y(j)]),gold)],
      draw([i,j],t){
        const left=x(i),waterline=206-.48*water(i),final=waterline-.48*j;
        R(59,39,257,32,bg,dim,4);R(left,41,315-left,28,"#215477","none",0);
        L(17,55,left,55,dim,7);L(left,36,left,74,blue,6);
        ticks(60,39,300,39,60,10,7,ink);
        W(176,17,"20°C  ·  "+water(i)+" g",blue,19);
        P([[316,55],[345,55],[345,90],[221,90],[221,113]],blue,4);
        L(205,111,205,210,dim,4);L(347,111,347,210,dim,4);L(205,210,347,210,dim,4);
        R(208,waterline,136,207-waterline,"#1e4c69","none",0);
        L(208,waterline,344,waterline,blue,2.2);
        if(j){
          R(208,final,136,waterline-final,gold,"none",0);
          for(let k=0;k<j;k++)C(324+(k%3-1)*5,118+(waterline-118)*((t+k/j)%1),2.5,gold);
        }
        W(275,184,water(i)+j+" g",ink,20);
        P([[411,163],[387,163],[387,106],[324,106],[324,120]],gold,3.4);
        R(410,24,30,143,steel,dim,5);
        R(412,y(j),26,165-y(j),"#695337","none",0);
        L(409,y(j),441,y(j),gold,5);
        ticks(443,157,443,27,13,2,12,ink);
        W(424,192,j+" g",gold,19);
        W(425,221,"100°C",ink,17);
        W(99,126,"C = "+Ccup+" J/K",mint,18);
        W(99,161,"L = 2260 J/g",dim,17);
        W(99,197,"→ "+T+"°C",ink,19);
      },
      live,
      judge([i,j]){
        const mass=water(i)+j,hot=temp(i,j),ok=mass===M&&near(hot,T,.5);
        return result(ok,u(mass,"g")+" · "+u(hot,"°C",3),ok?"凝結多出來的水也有熱容量，不能只算原先注入的水。":
          mass!==M?(mass>M?"水量太多。把凝結水也計入總量。":"水量太少。算進凝結水後仍未到目標。"):
          hot>T?"總質量已對。少用一克蒸氣，補一克冷水。":"總質量已對。多用一克蒸氣，少一克冷水。");
      }
    };
  });

  kit.consequence.add("hydrostatic-pressure","潛水鐘裡的水面",c=>{
    const rho=c.sample,gradient=9.8*rho/1000;
    const first=c.rows[0],bias=+num(first.ys[0]-gradient*first.x,1);
    const over=[20,50,80][c.round],target=over+bias;
    const h=i=>i/5,air=j=>(j+8)/20;
    const gap=180/(100+over),depth=over/gradient-gap;
    const Y=z=>25+20*z,y=j=>34+90*air(j);
    const live=([i,j])=>"d = "+u(h(i),"m")+" · L = "+u(air(j),"m");
    return {
      ask:"水面大氣壓 100 kPa，水樣密度 "+rho+" kg/m³。倒扣直筒潛水鐘，原氣柱長 1.8 m。等溫下潛，鐘內用原表讀到 "+target+" kPa。拖鐘頂及右圖的水面，讓讀表與壓力平衡誤差各在 1.2 kPa 內。",
      hint:"用原表任一讀數扣掉 ρgh 求零偏。先找鐘內絕對壓力，乘氣柱長應為 180 kPa·m。水壓要算到內水面，深度包含鐘頂和氣柱兩段。",
      axes:[axis("鐘頂深度",38,6,i=>u(h(i),"m")),axis("氣柱長度",28,28,j=>u(air(j),"m"))],
      example:[Math.round(depth*5),Math.round(20*(gap-.4))],
      grips:()=>[rail(0,points(38,i=>[137,Y(h(i))]),gold),rail(1,points(28,j=>[369,y(j)]),blue)],
      draw([i,j],t){
        const z=Y(h(i)),interfaceY=Y(h(i)+air(j)),q=y(j);
        R(7,25,229,198,"#14394e","none",3);
        L(7,25,236,25,blue,3);
        W(61,14,"100 kPa",ink,16);
        ticks(65,25,65,205,45,5,7,dim);
        for(let k=1;k<=9;k+=2)W(39,Y(k),k+" m",ink,16);
        R(99,z,76,interfaceY-z,bg,"none",0);
        P([[99,z+36],[99,z],[175,z],[175,z+36]],ink,3);
        L(137,9,137,z,gold,2.5);
        L(99,interfaceY,175,interfaceY,blue,3);
        L(175,interfaceY,237,interfaceY,dim,1.5,true);
        L(175,z,305,34,steel,1.4,true);
        L(175,z+36,305,196,steel,1.4,true);
        const tint="#24546d";
        R(305,q,127,196-q,tint,"none",0);
        P([[305,196],[305,34],[432,34],[432,196]],ink,4);
        for(let n=0;n<22;n++){
          const f=(n*11%23)/23;
          C(316+(n%6)*20,41+f*(q-48)+1.3*Math.sin(n+t*tau),2.4,gold);
        }
        L(306,q,432,q,blue,4);
        ticks(438,34,438,196,36,4,-10,dim);
        W(369,15,"L = "+u(air(j),"m"),ink,17);
        W(356,219,target+" kPa",gold,19);
      },
      live,
      judge([i,j]){
        const gas=180/air(j),water=100+gradient*(h(i)+air(j)),meter=gas-100+bias;
        const seen=near(meter,target,1.2),ok=seen&&near(gas,water,1.2);
        return result(ok,u(meter,"kPa")+" · ΔP = "+u(gas-water,"kPa"),ok?
          "氣柱壓縮後，氣水交界的絕對壓力相同。表的零偏仍然存在。":
          !seen?(meter<target?"氣體壓力不足。讓水面升高，壓縮氣柱。":"氣體壓力過大。給氣柱多留一些空間。"):
          gas>water?"鐘內讀數對了，外水壓還不夠。把整座鐘再往下放。":"鐘內讀數對了，外水壓卻更高。把整座鐘升起一些。");
      }
    };
  });

  kit.consequence.add("atmospheric-pressure","讓一桶真空多抽幾瓶",c=>{
    const p=c.sample,flasks=[[12,17,23,31,42],[14,18,26,33,47],[11,19,29,36,44]][c.round];
    const limit=({10:[110,96,88],30:[89,78,68],55:[60,53,46],75:[33,28,25]})[p][c.round];
    const volume=a=>a.reduce((sum,on,i)=>sum+flasks[i]*on,0);
    const final=v=>(100*p+100*v)/(100+v),pull=v=>2*(100-final(v));
    // The chosen bottles remain connected while the lid is pulled.
    const sets=points(31,n=>flasks.map((_,k)=>(n>>k)&1));
    const best=sets.filter(a=>pull(volume(a))>=limit-1e-8).sort((a,b)=>volume(b)-volume(a))[0];
    const x=i=>57+91*i,live=a=>u(volume(a),"mL")+" · "+u(pull(volume(a)),"N");
    return {
      ask:"100 mL 儲氣桶內壓 "+p+" kPa，外界及空瓶原壓 100 kPa。點閥門選瓶，再同時接通，讓氣體等溫平衡。面積 20 cm² 的桶蓋須承受 "+limit+" N 拉力，所接瓶子的總容積要最大。",
      hint:"瓶裡起初也有空氣。把每個容器原來的壓力乘容積再相加，除以接通後的總容積。內外每相差 1 kPa，這片蓋就能承受 2 N。",
      axes:flasks.map(v=>choice(u(v,"mL"),["關","開"])),
      example:best,
      grips:()=>flasks.map((v,i)=>handle([i],x(i),115,a=>{a[i]=1-a[i];return a},mint,{tap:true})),
      draw(a,t){
        R(105,13,265,42,"#123044",ink,6);
        W(237,34,"100 mL  ·  P₀ = "+p+" kPa",ink,18);
        R(362,8,12,54,steel,gold,4);A(379,34,454,34,gold,4);
        W(414,17,limit+" N",gold,16);
        L(237,56,237,76,blue,6);L(x(0),76,x(4),76,blue,5);
        for(const [i,v] of flasks.entries()){
          const z=x(i),on=a[i],top=198-1.18*v;
          L(z,76,z,114,blue,4);L(z,115,z,top,on?mint:dim,4);
          R(z-27,top,54,198-top,on?"#164452":"#22334a",on?mint:dim,5);
          const pressure=on?100+t*(final(volume(a))-100):100;
          for(let q=0;q<Math.round(v*pressure/400);q++){
            const k=(q*7)%11;
            const fy=top+4+(194-top-4)*k/11;
            C(z-17+(q%4)*11,fy,2.3,on?mint:ink);
          }
          if(on&&t<1)C(z,top-(top-79)*t,4,gold);
          C(z,115,17,bg,on?mint:dim);
          L(z-(on?0:15),115-(on?15:0),z+(on?0:15),115+(on?15:0),on?mint:ink,4);
          W(z,219,u(v,"mL"),on?mint:ink,17);
        }
      },
      live,
      judge(a){
        const v=volume(a),force=pull(v),safe=force>=limit-1e-8,ok=safe&&v===volume(best);
        return result(ok,u(final(v),"kPa")+" · "+u(force,"N"),ok?"額外空氣提高桶內壓力。這一組把可用壓差換成了最大的抽氣容積。":
          !safe?"太多空氣進入，桶蓋會鬆開。關掉大瓶，試試較小的組合。":"還有餘力。試著換瓶，把總容積再提高。");
      }
    };
  });

  kit.consequence.add("metal-specific-heat","斜切一枚熱印章",c=>{
    const capacity=c.sample;
    // The tip O stays fixed. Independent intercepts on the two edges
    // scale triangle area by their product, not by the average distance.
    const u0=[13,19,27][c.round]+[.39,.45,.9].indexOf(capacity)*3;
    const v0=[46,61,75][c.round]-u0;
    const mass=(i,j)=>200*(i+12)*(j+12)/2500;
    const heat=(i,j)=>mass(i,j)*capacity*50;
    const center=(i,j)=>4*(i+j+24)/3;
    const need=10*Math.round(heat(u0-12,v0-12)/10),pin=+num(center(u0-12,v0-12),1);
    const X=i=>20+7.5*(i+12),Y=j=>198-3.16*(j+12);
    // Each jaw rides a horizontal rack. Opposite sloping slots share
    // a pin, so moving it vertically preserves the support moment arm.
    const drive=(i,j)=>[(X(i)+X(j))/2,120+(i-j)*2.625];
    const live=([i,j])=>"x = "+u(4*(i+12),"mm")+" · y = "+u(4*(j+12),"mm");
    return {
      ask:"等厚三角片 200 g，比熱 "+capacity+" J/(g·K)。拖交叉槽的銷帶動兩個刀座，保留左尖角。由 90°C 降到 40°C，要放熱 "+need+" ± 20 J，重心須在距尖端水平 "+pin+" ± 1 mm 的支承線上。",
      hint:"銷左右移，兩座同向走。上下移，一進一退，重心的水平位置不變。兩端的水平座標 x、y 都從尖端量到 200 mm。留下的面積比例是 (x／200) 乘 (y／200)。重心橫座標是三個頂點橫座標的平均，尖端算零。",
      axes:[axis("下端 x",38,3,i=>u(4*(i+12),"mm")),axis("上端 y",38,34,j=>u(4*(j+12),"mm"))],
      example:[u0-12,v0-12],
      grips:()=>[{...pad(0,1,mesh(38,38,drive),gold),reach:28}],
      draw([i,j],t){
        const low=X(i),high=X(j),top=Y(j),post=20+1.875*pin,[x,y]=drive(i,j);
        const cut=heat(i,j),centroid=20+1.875*center(i,j);
        P([[20,198],[395,198],[395,40]],dim,2,"#23435b",true);
        P([[20,198],[low,198],[high,top]],gold,2,"#825438",true);
        ticks(20,198,395,198,50,5,8,dim);
        for(let k=0;k<=38;k+=2)L(X(k),Y(k),X(k)-2,Y(k)-6,mint,1.4);
        L(post,32,post,198,ink,2,true);
        P([[post-8,218],[post,201],[post+8,218]],ink,1.6,steel,true);
        L(low,198,high,top,bg,5);L(low,198,high,top,ink,2.7);
        C(low+(high-low)*t,198+(top-198)*t,4,ink);
        L(110,120,395,120,dim,2,true);
        for(const [a,b,col] of [[low,198,gold],[high,top,mint]]){
          L(a,120,a,b,col,2.2,true);
          L(a,120,x,y,bg,7);L(a,120,x,y,col,3.5);
          C(a,b,5,bg,col,2);C(a,120,4.5,col);
        }
        C(x,y,7,bg,gold,2.8);
        C(centroid,203,5,gold,bg,1.4);
        W(64,24,"90 → 40°C",ink,16);
        W(22,222,"0",dim,16);W(395,222,"200",dim,16);
        const z=h=>197-148*clamp(h/(need*1.55));
        L(434,48,434,197,steel,16);
        L(434,197,434,z(cut*t),gold,9);
        L(419,z(need),449,z(need),ink,2.5);
        W(432,24,u(need,"J"),gold,16);
        W(post,228,u(pin,"mm"),ink,16);
      },
      live,
      judge([i,j]){
        const heatOut=heat(i,j),balance=center(i,j),held=near(balance,pin,1),ok=held&&near(heatOut,need,20);
        return result(ok,u(heatOut,"J",1)+" · "+u(balance,"mm",1),ok?
          "兩端位置的和決定重心，乘積決定留下的質量。交換上下兩個橫座標也能完成熱印。":
          !held?(balance<pin?"重心在支承線左方。兩個橫座標的總和要更大。":"重心在支承線右方。讓兩個橫座標的總和小些。"):
          heatOut<need?"支承位置正確。保持座標和，把兩端的橫座標拉近，增加面積。":"支承位置正確。保持座標和，把兩端的橫座標拉開，減少面積。");
      }
    };
  });

  kit.consequence.add("doppler","移動反射板的回聲",c=>{
    const v=c.sample,d=[65,137,216][c.round],f=[500,600,700][c.round],sound=340;
    const delay=2*d/(sound+v),echo=f*(sound+v)/(sound-v);
    const freq=i=>380+10*i,time=j=>(j+3)/20;
    const X=i=>87+7*i,Y=j=>195-4.3*j;
    const data=mesh(50,28,(i,j)=>[X(i),Y(j)]);
    const live=([i,j])=>u(freq(i),"Hz")+" · "+u(time(j),"s");
    return {
      ask:"把音箱車換成反射板，速度仍是 "+v+" m/s，朝測站為正。測站在相距 "+d+" m 時發出 "+f+" Hz 短音。聲速 340 m/s。拖接收窗到回聲的頻率與抵達時刻，容許 5 Hz、0.025 s。",
      hint:"去程先用聲速加迎面速度計算相遇時間，回程的距離也是相遇點到測站。反射板先當移動接收者，再當移動聲源，兩次頻率比要相乘。",
      axes:[axis("回聲頻率",50,2,i=>u(freq(i),"Hz")),axis("回聲到達",28,1,j=>u(time(j),"s"))],
      example:[Math.round((echo-380)/10),Math.round(delay*20-3)],
      grips:()=>[pad(0,1,data,gold)],
      draw([i,j],t){
        const x=X(i),y=Y(j);
        R(87,Y(28),350,195-Y(28),"#10283d",dim,3);
        for(let k=0;k<=50;k+=2)L(X(k),Y(28),X(k),195,k%10?steel:dim,k%10?1:1.5);
        for(let k=0;k<=28;k+=2)L(87,Y(k),437,Y(k),k%10?steel:dim,k%10?1:1.5);
        for(let k=0;k<=50;k+=10)W(X(k),219,freq(k),ink,17);
        for(let k=0;k<=24;k+=8)W(48,Y(k),u(time(k),"s",2),ink,16);
        W(45,219,"Hz",dim,16);
        // The board travels while the pulse makes its round trip.
        const elapsed=t*time(28),scale=310/(d+34*time(28));
        const hit=97+scale*sound*delay/2,car=97+scale*(d-v*elapsed);
        L(82,45,430,45,steel,2);
        P([[76,41],[82,41],[95,34],[95,56],[82,49],[76,49]],dim,2,steel,true);
        R(car-4,33,8,24,ink,dim,3);
        A(car,55,car-v*.86,55,gold,2.8);
        const ray=97+scale*sound*Math.min(elapsed,delay-elapsed);
        if(elapsed<=delay)for(let k=0;k<3;k++)L(ray+k*4,39,ray+k*4,51,elapsed<delay/2?mint:gold,1.8);
        L(hit,29,hit,61,dim,1.2,true);
        const a=87+7*(f-380)/10;
        L(a,Y(28),a,195,mint,2.3,true);
        W(91,17,"f₀ = "+f+" Hz",mint,18);
        W(247,17,"d = "+d+" m",ink,17);
        W(393,17,"v = "+v+" m/s",ink,17);
        L(x,Y(28),x,195,gold,1.7);
        L(87,y,437,y,gold,1.7);
        R(x-3.5,y-2.15,7,4.3,gold,ink,1);
        for(const side of [-1,1])L(x+10*side,y-7,x+10*side,y+7,gold,2);
        // The receiving band scans the recorded time axis.
        if(elapsed>=time(0)&&t<1){
          const scan=Y(elapsed*20-3);
          L(87,scan,437,scan,blue,1.6,true);
        }
      },
      live,
      judge([i,j]){
        const fOk=near(freq(i),echo,5),tOk=near(time(j),delay,.025),ok=fOk&&tOk;
        return result(ok,live([i,j]),ok?"聲波跑了兩趟，頻率也先後改變兩次。回聲抵達時，反射板早已離開反射點。":
          !tOk?(time(j)<delay?"接收窗開得太早。你有算回程嗎？":"接收窗開得太晚。用反射當時的距離計算回程。"):
          near(freq(i),f*340/(340-v),5)?"只算了移動聲源。先求反射板自己收到的頻率。":
          freq(i)<echo?"抵達時刻對了，回聲頻率應更高。":"抵達時刻對了，回聲頻率應更低。");
      }
    };
  });

  kit.consequence.add("beats","只留下最安靜的一段",c=>{
    const f=c.anchor.x,g=[440,441,443][c.round],index=[1,2,4][c.round];
    const beats=Math.abs(f-g),center=(index-.5)/beats;
    const at=i=>(8+i)/100,radius=j=>(j+1)/100;
    const X=t=>43+490*t;
    const bounds=([i,j])=>[at(i)-radius(j),at(i)+radius(j)];
    const live=a=>bounds(a).map(x=>u(x,"s")).join(" – ");
    const width=Math.floor(100/(6*beats));
    return {
      ask:"讓消拍時的 "+f+" Hz 音叉和 "+g+" Hz 音叉等幅同相起振。橫移上方探頭找第 "+index+" 次最弱，拉下方雙葉窗。保留最長一段連續聲強不超過最大值 25% 的錄音，兩側對稱。",
      hint:"相鄰兩次最弱相隔一個拍週期，第一次在半週期。相對聲強是 cos²(π × 拍頻 × 秒數)，最弱點前後各六分之一拍週期都可用。",
      axes:[axis("探頭時刻",64,1,i=>u(at(i),"s")),axis("單側窗長",7,0,j=>u(radius(j),"s"))],
      example:[Math.round(center*100)-8,width-1],
      grips:([i])=>[rail(0,points(64,q=>[X(at(q)),48]),gold),rail(1,points(7,j=>[X(at(i)+radius(j)),160]),mint)],
      draw([i,j],t){
        const [lo,hi]=bounds([i,j]),a=X(lo),b=X(hi),x=X(at(i));
        W(115,19,f+" + "+g+" Hz",ink,18);
        W(349,19,"#"+index+"  ·  ≤ 25%",gold,18);
        L(43,48,435,48,steel,8);
        R(43,69,392,70,bg,dim,4);
        const shape=s=>129-52*Math.cos(pi*beats*s)**2;
        // Sampled envelope under the window, normalized intensity in front.
        for(let n=0;n<=80;n++){
          const sec=n/100;L(X(sec),129,X(sec),shape(sec),steel,1.5);
        }
        R(a,70,b-a,67,"#1b394f","none",0);
        for(let v=0;v<=80;v+=2)L(X(v/100),132,X(v/100),138,steel,1.4);
        L(43,116,435,116,gold,1.8,true);
        P(points(100,(_,v)=>{const w=lo+v*(hi-lo);return [X(w),shape(w)]}),mint,3);
        L(x,49,x,141,gold,2.1);
        C(x,shape(at(i)),4,gold);
        L(a,147,a,169,mint,3);L(b,147,b,169,mint,3);
        L(a,160,b,160,mint,2.5);C(a,160,5,mint);
        L(X(.8*t),67,X(.8*t),141,blue,1.4,true);
        ticks(43,179,435,179,80,10,9,dim);
        for(let k=0;k<=8;k++)W(X(k/10),209,num(k/10),ink,16);
        W(460,209,"s",dim,17);
      },
      live,
      judge([i,j]){
        const loc=near(at(i),center),quiet=radius(j)<=1/(6*beats)+1e-8;
        const ok=loc&&quiet&&j+1===width;
        return result(ok,live([i,j]),ok?"錄音窗以相消點為中心。兩片窗葉再打開一格，邊緣就太響了。":
          !loc?(at(i)<center?"中心偏早。從第一次最弱起算，逐次加上一個拍週期。":"中心偏晚。第一個最弱點不用等一個完整的拍週期。"):
          !quiet?"中心正確，但窗邊的聲強超出了四分之一。":"中心正確。兩側還能多留一點錄音。");
      }
    };
  });

  kit.consequence.add("sound-properties","讓琴橋兩側一起響",c=>{
    const kinds=["正弦波","鋸齒波","方波"],kind=c.sample,length=[40,56,84][c.round],cap=[4,6,6][c.round];
    const available=n=>n===1||kind===1||kind===2&&n%2===1;
    // The bridge sits at integer centimetres. Both spans share the wave
    // speed. A bridge that selects the fundamental forces the left length
    // in cm to be the index multiplying 4.4 m/s.
    const left=i=>10+i,speed=j=>4.4*(j+12),X=i=>37+406*left(i)/length;
    const response=(i,j)=>[left(i),length-left(i)].map(cm=>50*speed(j)/cm);
    const usable=points(cap-1,k=>k+1).filter(n=>available(n)&&length%(n+1)===0);
    const top=usable.at(-1),cut=length-length/(1+top);
    // A hanging square of uniform sheet gives T proportional to side².
    // At a fixed linear density, wave speed therefore scales with side.
    const blank=(x,y)=>[146+4.3*(x-.1*y),147+1.032*y];
    const corner=j=>blank(j+12,j+12);
    const live=([i,j])=>u(left(i),"cm")+" / "+u(length-left(i),"cm")+" · "+u(speed(j),"m/s",1)+" · "+response(i,j).map(f=>num(f,1)).join(" / ")+"\u00a0Hz";
    return {
      ask:"用 220 Hz "+kinds[kind]+"驅動 "+length+" cm 弦，只保留前 "+cap+" 次分音。移琴橋。沿下方方片的對角線拖刀定邊長，弦端掛上這片配重就會改變波速。左段基頻對準 220 Hz，右段對準能發聲的最高分音，誤差各在 2.5 Hz 內。",
      hint:"每段的基頻等於波速除以兩倍弦長。兩段波速相同，右段若要高 n 倍，長度就要剩左段的 1/n。配重靜止，張力正比於等厚方片面積，波速正比於張力的平方根，所以邊長加倍時波速也加倍。檢查音色裡有哪些分音和整公分刻度。",
      axes:[axis("左段長度",length-16,0,i=>u(left(i),"cm")),axis("弦波速",62,5,j=>u(speed(j),"m/s",1))],
      example:[cut-10,cut-12],
      grips:()=>[rail(0,points(length-16,i=>[X(i),74]),gold),{...rail(1,points(62,corner),mint),reach:27}],
      draw([i,j],t){
        const x=X(i),[f,g]=response(i,j);
        ticks(37,47,443,47,length,4,10,dim);
        R(32,64,10,34,steel,dim,3);
        C(443,86,12,steel,dim,2);
        C(443,86,3,ink);
        arc(443,86,12,-pi/2,0,ink,2.5);
        L(455,86,455,103,ink,2.5);
        const load=3+(j+12)*.16;
        for(const sign of [-1,1])L(455,103,455+sign*load,130,mint,1.8);
        R(455-load,129,2*load,5,mint,dim,1);
        L(37,74,443,74,dim,1.3);
        P([[x-10,99],[x,71],[x+10,99]],gold,2,steel,true);
        for(const [l,r,mode] of [[37,x,f],[x,443,g]]){
          const n=Math.round(mode/220);
          const present=n>=1&&n<=cap&&available(n)&&near(mode,n*220,2.5);
          P(points(44,(_,u)=>[l+(r-l)*u,74+(present?15/n:2)*Math.sin(pi*u)*Math.cos(t*tau*(present?n:1))]),present?mint:dim,2.4);
        }
        W(117,20,u(left(i),"cm"),gold,19);W(357,20,u(length-left(i),"cm"),ink,19);
        W(240,20,u(speed(j),"m/s",1),mint,18);
        W(76,120,u(f,"Hz",1),ink,17);W(374,120,u(g,"Hz",1),ink,17);
        const side=j+12,mm=5*side;
        W(222,120,mm+" × "+mm+" mm",mint,17);
        for(let n=1;n<=cap;n++){
          const x0=8+n*15;
          L(x0,207,x0,207-(available(n)?48/n:0),blue,7);
          W(x0,223,n,dim,16);
        }
        L(16,209,105,209,dim,1.5);
        const sheet=n=>[blank(0,0),blank(n,0),blank(n,n),blank(0,n)];
        P(sheet(74),dim,2,"#142f46",true);
        for(let k=5;k<74;k+=5){
          L(...blank(k,0),...blank(k,74),steel,1);
          L(...blank(0,k),...blank(74,k),steel,1);
        }
        P(sheet(side),mint,2.4,"#25585c",true);
        L(...blank(0,0),...blank(74,74),dim,1.8,true);
        L(...blank(0,side),...corner(j),ink,2.6);
        L(...blank(side,0),...corner(j),ink,2.6);
      },
      live,
      judge([i,j]){
        const [f,g]=response(i,j),n=Math.round(g/220);
        const low=near(f,220,2.5),high=near(g,220*top,2.5),ok=low&&high;
        return result(ok,u(f,"Hz",1)+" · "+u(g,"Hz",1),ok?
          "兩段都有對應分音。左段鎖住基頻，右段用上刻度允許的最高分音。":
          !low?(f>220?"左段偏高。拉長左弦或降低波速。":"左段偏低。縮短左弦或提高波速。"):
          n>cap?"右段超過濾波器上限，收不到這一階。":
          !available(n)?"這一階在原音色裡沒有振幅。看左下角的譜線。":
          near(g,n*220,2.5)?"兩段都響了，但右段還有更高的可用分音。":"左段已對。用兩段長度的比值，對準右段的分音。");
      }
    };
  });

  kit.consequence.add("seismic-waves","替屋頂設備拉纜",c=>{
    const f=c.anchor.x,gain=c.anchor.ys[0],base=[6,9,11][c.round];
    const accel=(tau*f)**2*gain*base/1000;
    // A fixed 20 cm × 120 cm free-standing cabinet. A brace runs from
    // the centreline to the far anchor. Its moment arm includes the foot.
    const demand=8*(accel*.6-9.8*.1);
    const span=i=>15+5*i,height=j=>20+5*j;
    const length=([i,j])=>Math.hypot(span(i),height(j));
    const tension=([i,j])=>100*length([i,j])*demand/(height(j)*(span(i)+10));
    const setups=points(15,i=>points(20,j=>[i,j])).flat();
    const best=setups.filter(a=>tension(a)<=28).sort((a,b)=>length(a)-length(b))[0];
    const live=([i,j])=>"d = "+u(span(i),"cm")+" · h = "+u(height(j),"cm")+" · L = "+u(length([i,j]),"cm",1);
    const X=i=>237-1.43*span(i),Y=j=>199-1.43*height(j);
    return {
      ask:"峰值 "+f+" Hz、倍率 "+gain+"，臺面振幅 "+base+" mm。屋頂有 8 kg 均勻櫃，高 120、寬 20 cm，底不滑。移左右連動的地錨與中央扣環，防向右翻倒。右纜鬆弛，左纜張力至多 28 N，長度至多比最短可行值多 1 cm。",
      hint:"屋頂最大加速度是 (2πf)² 乘屋頂振幅。以右腳為軸，重力與纜線抵抗翻倒。纜線的力臂是扣高乘（錨到中央的距離加半櫃寬）再除以纜長。取 g＝9.8 m/s²。",
      axes:[axis("地錨到中央",15,0,i=>u(span(i),"cm")),axis("扣環高度",20,5,j=>u(height(j),"cm"))],
      example:best,
      grips:()=>[rail(0,points(15,i=>[X(i),199]),gold),rail(1,points(20,j=>[237,Y(j)]),mint)],
      draw([i,j],t){
        const y=Y(j),x=X(i);
        R(222.7,27.4,28.6,171.6,"#1b344f",ink,4);
        for(let n=1;n<6;n++)L(223,Y(n*4-4),251,Y(n*4-4),dim,1.2);
        L(237,27,237,199,dim,2,true);
        L(32,199,442,199,dim,4);
        ticks(108.3,200,365.7,200,36,3,8,dim);
        L(237,y,x,199,gold,3.4);
        L(237,y,474-x,199,steel,2,true);
        C(474-x,199,6,steel,dim);C(237,y,7,steel,mint);C(x,199,7,steel,gold);
        C(251.3,199,5,gold,ink,1.4);
        C(237,113,5,ink);
        A(237,113,237+73*accel*t/9.8,113,red,3.4);
        A(237,113,237,186,ink,3);
        W(98,25,base+" mm",blue,18);W(98,51,f+" Hz  × "+gain,ink,16);
        W(380,27,"8 kg",ink,19);W(380,53,"20 × 120 cm",dim,17);
        W(100,224,"d = "+u(span(i),"cm"),gold,17);
        W(373,224,"h = "+u(height(j),"cm"),mint,17);
      },
      live,
      judge(a){
        const force=tension(a),cap=force<=28+1e-8,ok=cap&&length(a)<=length(best)+1+1e-8;
        return result(ok,u(accel,"m/s²")+" · "+u(force,"N")+" · "+u(length(a),"cm",1),ok?
          "左纜和重力能抵住最大翻倒力矩。拉遠地錨並不一定最省纜線。":
          !cap?"需要的張力超過 28 N。試著提高扣環或調整地錨，讓張力有更長的力臂。":"張力足夠，還能再省纜。試著讓水平距離和扣高接近一些。");
      }
    };
  });

  kit.consequence.add("resonance-tube-sound-speed","彎管裡的反射記號",c=>{
    const speed=c.sample,delay=[10,15,20][c.round],open=[1,0,1][c.round];
    const target=speed*delay/20;
    const length=i=>60+5*i,kind=["封閉","開口"],positive=open?"先負":"先正";
    const track=l=>{
      if(l<200)return [44+1.55*l,47];
      if(l<=200+20*pi)return polar(354,78,31,(l-200)/20-pi/2);
      return [354-1.55*(l-200-20*pi),109];
    };
    const live=([i,k])=>kind[k]+" · "+u(length(i),"cm");
    return {
      ask:"聲速 "+speed+" m/s。從左上送入先正後負的壓力脈衝，"+delay+" ms 後回波"+positive+"。沿彎管移末端，點右下管帽換邊界。回波時差須在 0.20 ms 內，忽略開口修正。",
      hint:"聲速乘脈衝來回時間是兩倍管長，長度要沿彎管量。封閉端反射壓力不翻相，開口端反射壓力會翻相。別把壓力當成位移。",
      axes:[axis("單程管長",76,7,i=>u(length(i),"cm")),choice("管末狀態",kind)],
      example:[Math.round((target-60)/5),open],
      grips:()=>[{...rail(0,points(76,i=>track(length(i))),mint),reach:27},
        handle([1],412,172,([i,k])=>[i,1-k],gold,{tap:true})],
      draw([i,k],t){
        const total=length(i),full=points(130,(_,a)=>track(440*a));
        P(full,steel,28);P(full,bg,21);
        P(points(90,(_,a)=>track(total*a)),blue,7);
        for(let n=0;n<=44;n++){
          const p=track(n*10);
          C(...p,n%5?1.6:3,ink);
        }
        for(const n of [0,100,200])W(track(n)[0],18,n,dim,16);
        for(const n of [300,400])W(track(n)[0],137,n,dim,16);
        W(432,79,"cm",dim,16);
        const angle=clamp((total-200)/20,0,pi),p=track(total);
        if(!k)L(...polar(...p,17,angle-pi/2),...polar(...p,17,angle+pi/2),gold,5);
        else C(...p,10,bg,mint,2.6);
        C(...track(total*(1-Math.abs(2*t-1))),5,t<.5?ink:k?red:gold);
        // The pressure traces distinguish the reflection independently
        // of the movable end; neither trace gives a length by itself.
        L(18,189,311,189,dim,1.4);
        for(const [x,s] of [[45,1],[249,open?-1:1]]){
          P(points(36,(_,a)=>[x+48*a,189-20*s*Math.sin(tau*a)]),x===45?ink:blue,2.6);
        }
        W(168,166,"Δt = "+u(delay,"ms"),ink,18);
        W(165,220,"c = "+u(speed,"m/s"),dim,17);
        L(375,156,435,156,dim,2);L(375,188,435,188,dim,2);
        L(435,188,...polar(435,188,32,k?-.25:-pi/2),gold,4);
        W(410,218,kind[k],gold,18);
      },
      live,
      judge([i,k]){
        const dt=20*length(i)/speed,onTime=near(dt,delay,.2),ok=onTime&&k===open;
        return result(ok,u(dt,"ms")+" · "+(k?"先負":"先正"),ok?
          "時間鎖定反射位置，壓力波的正負辨認邊界。相同管長不保證反射方向相同。":
          !onTime?(dt<delay?"回波太早。沿管線把反射端移遠。":"回波太晚。記得脈衝還要沿原路返回。"):
          "到達時間對了，但壓力翻相與紀錄相反。換另一種管末。");
      }
    };
  });

  kit.consequence.add("sound-interference","在遠方留下安靜方向",c=>{
    // Signed separation projected along the distant listening direction.
    const lambda=2*c.anchor.x;
    const [good,bad,order,stop,example]=[
      [[1,0],[0,1],1,1,[20,10]],
      [[.8,.6],[1,0],1,1,[10,20]],
      [[1,0],[.6,.8],2,3,[40,8]]
    ][c.round];
    const project=([i,j],d)=>5*(i*d[0]+j*d[1]);
    const vector=d=>"("+Math.round(5*d[0])+", "+Math.round(5*d[1])+")";
    const X=i=>43+5.9*i,Y=j=>203-5.9*j;
    const live=a=>"("+a.map(x=>5*x).join(", ")+") cm · "+u(project(a,good),"cm")+" / "+u(project(a,bad),"cm");
    return {
      ask:"第一個消音路差 "+c.anchor.x+" cm。兩喇叭等幅同相，拖動 B。遠方觀眾沿 "+vector(good)+"，路差要有 "+order+" 波長。沿 "+vector(bad)+" 的錄音區，路差要有 "+stop+"/2 波長。各容許 2 cm。",
      hint:"第一個消音路差等於半波長。把 B 相對 A 的位置往兩支箭頭分別投影。方向 (a, b) 長度是 5，所以遠方的路差約為 (ax＋by)／5。",
      axes:[axis("B 向右",50,6,i=>u(5*i,"cm")),axis("B 向上",28,7,j=>u(5*j,"cm"))],
      example,
      grips:()=>[pad(0,1,mesh(50,28,(i,j)=>[X(i),Y(j)]),gold)],
      draw(a,t){
        const [i,j]=a,x=X(i),y=Y(j),o=[43,203];
        // Time-coherent wavefronts in the same centimetre grid.
        ticks(43,203,338,203,50,10,7,dim);
        ticks(43,203,43,Y(28),28,10,-7,dim);
        for(const center of [o,[x,y]])for(let k=0;k<3;k++){
          const radius=(k+t)*1.18*lambda;
          if(radius<.25)continue;
          let points=[];
          const flush=()=>{if(points.length>1)P(points,steel,1.5);points=[]};
          for(let a=0;a<=180;a++){
            const q=polar(...center,radius,a*pi/90);
            if(q[0]<43||q[0]>338||q[1]<Y(28)||q[1]>203)flush();
            else points.push(q);
          }
          flush();
        }
        for(const n of [10,20])W(18,Y(n),5*n,dim,16);
        for(let k=0;k<=50;k+=10)W(X(k),224,5*k,ink,16);
        W(174,16,"B = ("+5*i+", "+5*j+") cm",gold,18);
        L(...o,x,y,gold,1.8,true);
        for(const [q,d] of [good,bad].entries()){
          const col=q?blue:mint,dist=project(a,d),u=1.18*dist;
          const base=[o[0]+u*d[0],o[1]-u*d[1]];
          const z=Math.min(1,base[1]<Y(28)?(y-Y(28))/(y-base[1]):1,base[0]>338?(338-x)/(base[0]-x):1);
          L(x,y,x+z*(base[0]-x),y+z*(base[1]-y),col,1.7,true);
          A(...o,...polar(...o,132,-Math.atan2(d[1],d[0])),col,3);
          const cy=62+117*q;
          W(414,cy-36,vector(d),col,17);
          C(414,cy,21,steel,dim);
          const theta=tau*dist/lambda,phi=tau*t;
          L(414,cy,...polar(414,cy,16,phi),ink,3);
          L(414,cy,...polar(414,cy,16,phi+theta),col,2);
          W(414,cy+36,num(dist)+" cm",col,16);
        }
        C(...o,9,ink,steel);W(20,201,"A",ink,17);
        C(x,y,9,bg,gold,2.6);
      },
      live,
      judge(a){
        const reach=project(a,good)-order*lambda,voids=project(a,bad)-stop*lambda/2;
        const focus=Math.abs(reach)<=2+1e-8,ok=focus&&Math.abs(voids)<=2+1e-8;
        return result(ok,live(a),ok?"觀眾方向兩波接近同相，錄音方向接近反相。轉動陣列會改變兩個方向的投影。":
          !focus?(reach<0?"觀眾方向的路差太短。沿觀眾方向多移一些。":"觀眾方向的路差太長。沿觀眾方向退回一些。"):
          "觀眾方向已對。垂直於觀眾方向移動，改變另一個投影。");
      }
    };
  });

  kit.consequence.add("polarization","透光的應力片",c=>{
    // Ideal uniformly stressed retarder in place of the middle polarizer.
    // Transmission is relative to the emerging beam of the first polarizer.
    const tilt=c.anchor.x,a=[15,40,75][c.round],lambda=[480,560,640][c.round];
    const force=j=>20+j,point=(i,j)=>polar(196,205,61+4*j,-5*rad*i);
    const percent=(i,j)=>100*(Math.cos(2*rad*(5*i-a-tilt))*Math.sin(pi*8*force(j)/lambda))**2;
    const first=answer(30,j=>percent((a+tilt)/5,j)>=99);
    const live=([i,j])=>5*i+"° · "+u(force(j),"N")+" · Δ = "+u(8*force(j),"nm");
    return {
      ask:"最亮時中間片偏 "+tilt+"°。換成透明應力片，首片轉到 "+a+"°，末片仍與它垂直。波長 "+lambda+" nm。沿半圓拉動力箭頭，方向決定光軸，長度決定拉力。讓至少 99% 的首片出射光通過，拉力越小越好。",
      hint:"沿剛才的等分角或其垂直方向拉。每牛頓讓兩個偏振分量增加 8 nm 光程差，半波長時偏振方向轉 90°。等分時透射率是 sin²(π × 光程差／波長)。",
      axes:[axis("施力方向",35,2,i=>5*i+"°"),axis("拉力",30,3,j=>u(force(j),"N"))],
      example:[(a+tilt)/5,first],
      grips:()=>[pad(0,1,mesh(35,30,point),gold)],
      draw([i,j],t){
        const x=196,y=205,theta=-5*i*rad;
        for(let g=0;g<=30;g+=5)arc(x,y,61+4*g,-pi,0,steel,g%10?1.4:2,72);
        for(let g=0;g<=36;g++){
          const phi=-5*g*rad;
          L(...polar(x,y,g%3?174:61,phi),...polar(x,y,181,phi),g%3?dim:steel,g%3?1.6:1.4);
        }
        for(const [k,angle] of [a,(a+90)%180].entries()){
          L(x,y,...polar(x,y,174,-angle*rad),k?blue:mint,2.4,true);
        }
        P([[156,209],[171,161],[221,161],[236,209]],dim,1.8,"#153449",true);
        for(let h=0;h<=3;h++){
          const origin=polar(196,186,9*h-13.5,theta+pi/2);
          L(...polar(...origin,-17,theta),...polar(...origin,17,theta),violet,2.1);
        }
        A(x,y,...point(i,j),gold,3.7);C(x,y,6,ink);
        C(425,117,34,steel,dim);
        C(425,117,31*Math.sqrt(percent(i,j)*t/100),gold);
        W(426,25,u(lambda,"nm"),ink,17);
        W(425,58,num(percent(i,j),1)+" %",gold,18);
        W(426,179,u(force(j),"N"),ink,17);
        W(108,225,a+"°",mint,17);W(281,225,(a+90)+"°",blue,17);
        W(426,214,5*i+"°",gold,18);
      },
      live,
      judge([i,j]){
        const t=percent(i,j),ok=t>=99&&j===first;
        return result(ok,u(force(j),"N")+" · "+num(t,2)+" %",ok?
          "兩個等幅分量有了接近半波長的延遲。應力片能改變偏振方向，不必像中間偏振片那樣吸掉一部分光。":
          t>=99?"通光已到標準，但還能用更小的拉力。查看亮峰另一側的同亮度位置。":
          !near(Math.abs(Math.cos(2*rad*(5*i-a-tilt))),1)?"張力方向還沒讓兩個分量等大。量的是相對首片的角度。":
          j<first?"分量等大了。光程差還沒進入第一個亮區。":"方向正確。從較小的拉力找第一個合格值。");
      }
    };
  });

  kit.consequence.add("refraction-slab","分開玻璃裡的兩個光脈衝",c=>{
    const n=c.sample,d=[1.5,2.4,3][c.round],first=(n-1)*d,second=(3*n-1)*d;
    const X=i=>124+13*i,Y=j=>161-3.75*j;
    const live=([i,j])=>"A = "+u(i/10,"mm")+" · B = "+u(j/5,"mm");
    return {
      ask:"超短光脈衝正穿 "+d+" mm 玻璃，折射率 "+n+"，忽略色散。拖直角架，讓參考鏡 A 對上直穿脈衝，B 對上在板內多反射兩次的脈衝。零位對應空氣路徑，各光程差須在 0.2 mm 內。",
      hint:"玻璃取代等厚空氣。第一次在板內走一趟，下一次共走三趟，兩者都只扣一次原空氣光程。每面參考鏡向外移 1 mm，往返光程增加 2 mm。",
      axes:[axis("A 鏡右移",18,0,i=>u(i/10,"mm")),axis("B 鏡上移",38,1,j=>u(j/5,"mm"))],
      example:[Math.round(first*5),Math.round(second*2.5)],
      grips:()=>[pad(0,1,mesh(18,38,(i,j)=>[X(i),Y(j)]),gold)],
      draw([i,j],t){
        const x=X(i),y=Y(j);
        // Each reference ray retraces its own path. Offset parallel lines
        // for legibility. The two verniers use independent magnifications.
        L(x,y,71,y,dim,3);L(x,y,x,197,dim,3);
        R(54,y-4,33,8,steel,mint,2);R(x-4,179,8,32,steel,blue,2);
        ticks(45,161,45,Y(38),38,5,-8,dim);
        for(let z=0;z<=35;z+=10)W(21,Y(z),z/5,mint,16);
        ticks(124,212,358,212,18,5,8,dim);
        for(let z=0;z<=15;z+=5)W(X(z),228,z/10,blue,16);
        L(72,161,124,161,steel,1.5,true);
        L(124,161,124,196,steel,1.5,true);
        P([[68,192],[68,y+5],[76,y+5],[76,192]],mint,2.5);
        P([[72,192],[x-5,192],[x-5,200],[72,200]],blue,2.5);
        const k=1-Math.abs(2*t-1);
        C(72,192+(y+5-192)*k,4,ink);
        C(72+(x-77)*k,196,4,ink);
        C(72,196,9,dim,ink);
        W(30,196,"B",mint,18);W(34,225,"mm",ink,16);W(86,226,"A",blue,18);
        L(373,15,373,225,steel,2);
        W(425,22,"n = "+n,ink,17);W(425,49,u(d,"mm"),gold,17);
        R(400,77,54,91,"#1e4259",blue,3);
        A(381,93,469,93,ink,2.2);
        A(381,112,454,112,gold,2.3);A(454,132,400,132,gold,2.3);A(400,151,469,151,gold,2.3);
        W(424,196,"×1 / ×3",ink,17);
      },
      live,
      judge([i,j]){
        const da=i/5-first,db=j*.4-second,a=near(da,0,.2),ok=a&&near(db,0,.2);
        return result(ok,"ΔA = "+u(da,"mm",3)+" · ΔB = "+u(db,"mm",3),ok?
          "兩脈衝在玻璃內相差兩趟，參考鏡靠往返也能加倍補償。":
          !a?(da>0?"A 參考路徑太長。扣掉被取代的空氣光程，再計算鏡子位移。":"A 參考路徑太短。直穿時玻璃裡的光程為厚度乘折射率。"):
          db<0?"第二個脈衝還沒到。B 鏡要補上玻璃裡多走的兩趟。":"B 參考路徑太長。多出的兩趟在玻璃內，空氣部分不變。");
      }
    };
  });

  kit.consequence.add("malus-law","兩種顏色共用一支旋光管",c=>{
    const theta=c.sample,turn=x=>(x%180+180)%180;
    // Two optically active liquids, both dispersive and of opposite signs.
    // Fixed analyzers after the two liquids are chosen by the application.
    const angle=([i,j])=>[turn(theta+3*i-4*j),turn(theta+6*i-5*j)];
    const test=[4+(theta/15+5*c.round)%15,3+(theta/5+7*c.round)%16];
    const [r,b]=angle(test),stop=turn(b+90);
    const flux=a=>angle(a).map((v,k)=>100*Math.cos(rad*(v-(k?stop:r)))**2);
    const X=i=>35+8*i,Y=j=>445-8*j;
    const live=([i,j])=>"↺ "+i+" cm · ↻ "+j+" cm · "+angle([i,j]).map(n=>n+"°").join(" / ");
    return {
      ask:"兩色的偏振方向都是 "+theta+"°。拖管中兩端隔片，左液每 cm 讓紅、藍轉 +3°、+6°，右液轉 −4°、−5°。紅光通過 "+r+"° 檢偏片至少 99.9%，藍光通過 "+stop+"° 檢偏片至多 0.1%。",
      hint:"從水平逆時針量角，中間空段不旋光。紅光要和檢偏片平行，藍光要垂直。每側多加 1 cm，兩色之間的角度差各改變多少？相差 180° 等效。",
      axes:[axis("左液柱",20,1,i=>u(i,"cm")),axis("右液柱",20,1,j=>u(j,"cm"))],
      example:test,
      grips:()=>[rail(0,points(20,i=>[X(i),86]),gold),rail(1,points(20,j=>[Y(j),86]),mint)],
      draw([i,j],t){
        const left=X(i),right=Y(j);
        R(35,46,410,79,bg,dim,4);
        if(i)R(36,48,left-36,75,"#65462b","none",0);
        if(j)R(right,48,444-right,75,"#18463e","none",0);
        ticks(35,46,195,46,20,5,9,dim);
        ticks(445,46,285,46,20,5,-9,dim);
        W(114,20,"+3° / +6°",gold,17);W(366,20,"−4° / −5°",mint,17);
        W(240,20,theta+"°",ink,18);
        L(left,42,left,129,gold,4);L(right,42,right,129,mint,4);
        const ends=angle([i,j]),q=flux([i,j]);
        for(let k=0;k<=1;k++){
          const y=69+34*k,light=k?blue:red,cx=k?322:74;
          A(12,y,466,y,light,2.7);
          C(35+410*t,y,3,ink);
          C(cx,184,39,bg,dim,2);
          L(...polar(cx,184,-38,-rad*(k?stop:r)),...polar(cx,184,38,-rad*(k?stop:r)),ink,2.4,true);
          L(...polar(cx,184,-31,-rad*ends[k]),...polar(cx,184,31,-rad*ends[k]),light,3.3);
          W(cx+85,165,(k?stop:r)+"°",ink,18);
          W(cx+85,201,num(q[k])+" %",light,17);
        }
      },
      live,
      judge(a){
        const [R,B]=flux(a),ok=R>=99.9&&B<=.1;
        return result(ok,num(R,3)+" % / "+num(B,3)+" %",ok?
          "兩種液體對紅藍的旋光量不同。同一對液柱讓紅光接近平行而透過、藍光接近垂直而受阻。":
          R>=99.9?"紅光接近平行。左液改 4 cm、右液同向改 3 cm，紅光角度不變，藍光會改變。":
          B<=.1?"藍光接近垂直。讓兩液的長度改變比為 5∶6，可以保持藍光角度。":"先看虛線的檢偏方向。紅線要貼近虛線，藍線要和虛線垂直。");
      }
    };
  });

  kit.consequence.add("thin-film","從牛頓環找出中心間隙",c=>{
    const first=c.anchor.x,Rm=i=>(4+i)/10,gap=j=>5*j;
    const settings=[[2,5],[7,14],[10,8]][c.round];
    // With R in m and radius in mm, t = t0 + 500 r² / R in nm.
    // The film between higher-index glasses has one reflection phase flip.
    const diam=(i,j,n)=>2*Math.sqrt(.002*Rm(i)*((2*n+1)*first-gap(j)));
    const two=([i,j])=>[diam(i,j,0),diam(i,j,1)];
    const goal=two(settings).map(x=>+num(x,3));
    const live=([i,j])=>"R = "+u(Rm(i),"m")+" · d₀ = "+u(gap(j),"nm");
    const width=i=>240*Math.sqrt(.16*Rm(i)),y=j=>198-gap(j);
    return {
      ask:"同一膜夾在兩片高折射率玻璃間，仍只翻相一次。首個亮厚 "+first+" nm。拖右圖中央調間隙、右端換曲率。讓頭兩圈亮環直徑為 "+goal.join("、")+" mm，各容許 0.01 mm。",
      hint:"第二亮厚是第一亮厚的三倍。厚度 d（nm）＝中心間隙＋500r²／R，半徑 r 用 mm，曲率半徑 R 用 m。先從兩圈半徑平方的差消去中心間隙。",
      axes:[axis("曲率半徑",12,12,i=>u(Rm(i),"m")),axis("中心間隙",19,0,j=>u(gap(j),"nm"))],
      example:settings,
      grips:([i,j])=>[rail(0,points(12,k=>[342+width(k),y(j)-80]),mint),rail(1,points(19,k=>[342,y(k)]),gold)],
      draw([i,j],t){
        const d=two([i,j]),g=gap(j),r=Rm(i);
        C(107,108,92,bg,dim);
        for(let q=45;q>0;q--){
          const thick=g+500*(2*q/82)**2/r;
          const glow=Math.round(26+160*Math.sin(pi*thick/(2*first))**2);
          C(107,108,2*q,"rgb(16,"+glow+",70)");
        }
        d.forEach((z,k)=>{
          const size=z*41,phi=t*tau;
          C(107,108,size,"none",k?ink:gold,1.6);
          C(...polar(107,108,size,phi),3,k?ink:gold);
        });
        W(107,221,num(d[0],4)+" / "+num(d[1],4)+" mm",ink,16);
        const w=width(i),low=y(j);
        const curve=points(48,(_,v)=>[342+w*(2*v-1),low-80*(2*v-1)**2]);
        P([...curve,[342+w,low-86],[342-w,low-86]],blue,2,"#133450",true);
        R(215,198,252,8,steel,ink,1);
        L(342,low,342,198,gold,4);
        L(342,low-80,342+w,low-80,mint,2);
        L(342,low-80,342,low,dim,1.4,true);
        W(337,221,"R = "+r+" m  ·  "+g+" nm",ink,17);
      },
      live,
      judge(a){
        const d=two(a),ok=d.every((v,i)=>near(v,goal[i],.01));
        const curve=d[1]**2-d[0]**2-(goal[1]**2-goal[0]**2);
        return result(ok,d.map(x=>num(x,4)).join(" / ")+" mm",ok?
          "曲率決定相鄰亮環半徑平方的差。調高中心間隙，兩圈會一起往內縮。":
          Math.abs(curve)>.05?(curve>0?"兩圈平方差偏大。曲率半徑要小一點。":"兩圈平方差偏小。曲率半徑要大一點。"):
          d[0]>goal[0]?"第一圈太大。把中心間隙加高。":"第一圈太小。把中心間隙放低。");
      }
    };
  });

  kit.consequence.add("fiber-optics","一束光送到兩間教室",c=>{
    const bends=c.sample,[a,b]=[[10,25],[15,18],[22,9]][c.round];
    const ta=10**(-(.2*a+1.5*bends)/10),tb=10**(-.2*b/10);
    const source=i=>1+i/2,fraction=j=>(j+1)/20;
    const powers=([i,j])=>[source(i)*fraction(j)*ta,source(i)*(1-fraction(j))*tb];
    const lit=(i,j)=>powers([i,j]).every(p=>p>=1-1e-9);
    const low=answer(28,i=>points(18,j=>j).some(j=>lit(i,j)));
    const example=[low,answer(18,j=>lit(low,j))],y=j=>69+5*(j+1);
    // Each coupled emitter contributes half a milliwatt to a homogeniser.
    // A movable contact energises the bank up to the selected tap.
    const led=k=>[22+32*Math.floor(k/10),35+18*(k%20<10?k%10:9-k%10)];
    const live=([i,j])=>u(source(i),"mW")+" · A "+5*(j+1)+"% · B "+(95-5*j)+"%";
    return {
      ask:"A 路 "+a+" km，經過查出的 "+bends+" 個急彎。B 路 "+b+" km 無急彎。沿左側燈列移接點，每盞供應 0.5 mW。光混勻後，拉刀口分光。兩間教室各須收到至少 1 mW，發射功率越小越好。",
      hint:"每公里損失 0.2 dB，每急彎再損 1.5 dB。把損失除以 10 再當作 10 的指數，就得到每路起點至少要幾 mW。刀口每格分配總功率的 5%。",
      axes:[axis("發射功率",28,0,i=>u(source(i),"mW")),axis("送到 A 的比例",18,9,j=>5*(j+1)+"%")],
      example,
      grips:()=>[{...rail(0,points(28,i=>led(i+1)),gold),reach:22},{...rail(1,points(18,j=>[227,y(j)]),mint),reach:28}],
      draw([i,j],t){
        const q=powers([i,j]),cut=y(j);
        R(8,22,92,188,"#122940",steel,4);
        P(points(29,led),dim,3);P(points(i+1,led),gold,3);
        for(let k=0;k<30;k++){
          const p=led(k);
          C(...p,6.2,k<=i+1?gold:bg,k<=i+1?ink:dim,1.4);
        }
        for(const r of [0,1,2,3])L(103,62+r*36,131,92+r*18,dim,1.5);
        R(119,68,16,102,steel,dim,4);
        R(135,69,85,cut-69,"#234969","none",0);
        R(135,cut,85,169-cut,"#43355b","none",0);
        for(let k=0;k<20;k++){
          const h=71.5+5*k;
          L(135,h,218,h,h<cut?blue:violet,1.2+i/17);
        }
        const route=[[229,cut-4],[274,39]];
        for(let n=0;n<bends;n++)route.push([289+23*n,39],[300+23*n,27],[311+23*n,39]);
        P([...route,[398,39]],blue,4);
        P([[229,cut+4],[274,198],[398,198]],violet,4);
        P([[214,cut],[240,cut-10],[240,cut+10]],mint,1.5,steel,true);
        for(let n=0;n<bends;n++)P([[290+23*n,39],[300+23*n,27],[310+23*n,39]],gold,3);
        for(const [k,z] of q.entries()){
          const h=k?198:39;
          C(428,h,24,steel,dim);
          C(428,h,Math.min(21,10*Math.sqrt(z)),k?violet:blue);
          L(405,h+23,451,h+23,ink,1.6);
          W(391,k?151:86,num(z,3)+" mW",k?violet:blue,17);
          if(t<1){
            const x=274+124*t;
            const notch=k||x<289||x>288+23*bends?0:Math.max(0,11-Math.abs((x-289)%23-11));
            C(x,h-12*notch/11,3.8,ink);
          }
        }
        W(154,16,"× "+(i+2),gold,16);
        W(197,48,"A "+a+" km",blue,16);
        W(302,221,"B "+b+" km",violet,16);
        W(85,226,u(source(i),"mW"),gold,17);
      },
      live,
      judge(a){
        const q=powers(a),[i]=a,x=q[0]>=1-1e-9,y=q[1]>=1-1e-9,ok=x&&y&&i===low;
        return result(ok,q.map(z=>num(z,4)).join(" / ")+" mW",ok?
          "兩路都達標，光源再降一格就無法同時供應。彎折較多的一路不一定較遠。":
          x&&y?"兩邊已足夠，還能降低發射功率，重新分配。":
          i<low?"總功率不足。先把兩條路各自需要的起點功率加起來。":
          x?"B 端不足。把刀口抬高，讓更多光進入下路。":"A 端不足。把刀口下移，讓更多光進入上路。");
      }
    };
  });

  kit.consequence.add("human-eye","把散焦光斑收進感光帶",c=>{
    const f=c.anchor.x,[p,center,half]=[[140,80,120],[180,-60,115],[240,45,102]][c.round];
    // Signed retinal ray height per millimetre of aperture height. Positive
    // here because the near object's real image lies behind the retina.
    const factor=1+20/p-20/f;
    const shift=i=>(i-8)/5,size=j=>.4*(j+1);
    const spot=([i,j])=>[1000*factor*shift(i),500*Math.abs(factor)*size(j)];
    const fits=a=>{const [b,r]=spot(a);return Math.abs(b-center)+r<=half+1e-8};
    const possibilities=points(16,i=>points(13,j=>[i,j])).flat();
    const best=possibilities.filter(fits).sort((a,b)=>b[1]-a[1])[0];
    const mid=i=>118-25*shift(i);
    const turn=j=>(215+j*110/13)*rad;
    const xy=(i,j)=>polar(111,mid(i),61,turn(j));
    const live=([i,j])=>"h = "+u(shift(i),"mm")+" · D = "+u(size(j),"mm");
    return {
      ask:"固定焦距 "+f+" mm，視網膜距鏡 20 mm。軸上光點移到鏡前 "+p+" mm。推金色弧槽上的銷開合光圈，整座上下移可改瞳孔中心。網膜光斑須全在 "+center+" ± "+half+" μm 內，進光越多越好。忽略繞射。",
      hint:"先由薄透鏡公式求像距 q。瞳孔上高度 h 的光線，在網膜上高度是 h × (1−20／q)。上、下緣都要算，並把毫米換成微米。",
      axes:[axis("瞳孔中心高度",16,8,i=>u(shift(i),"mm")),axis("瞳孔直徑",13,13,j=>u(size(j),"mm"))],
      example:best,
      grips:()=>[{...pad(0,1,mesh(16,13,xy),gold),reach:26}],
      draw([i,j],t){
        const y=mid(i),[h,r]=spot([i,j]),Y=z=>118-.18*z;
        const hole=9.5*size(j),phi=turn(j);
        C(111,118,110,"#163a4e",dim,2);
        for(let n=0;n<36;n++){
          const q=n*pi/18;L(...polar(111,118,88,q),...polar(111,118,107,q+.06),steel,1.6);
        }
        for(const x of [36,186])L(x,78,x,158,blue,3);
        L(36,y,186,y,blue,4);
        C(111,y,66,"#25455c",mint,2.4);
        // Each blade edge is tangent to the opening. The rack translates
        // the entire iris, while a lever on its slotted rim opens it.
        for(let k=0;k<10;k++){
          const angle=k*tau/10+phi*.35;
          const p=polar(111,y,hole,angle);
          L(...p,...polar(...p,Math.sqrt(56*56-hole*hole),angle+pi/2),blue,1.7);
        }
        C(111,y,hole,bg,ink,2.2);
        L(3,118,220,118,dim,1.4,true);
        L(111-hole,y,111+hole,y,mint,2);C(111,y,3,ink);
        arc(111,y,61,turn(0),turn(13),gold,3);
        for(let n=0;n<=13;n++)L(...xy(i,n),...polar(111,y,55,turn(n)),dim,1.5);
        C(...xy(i,j),6,gold,ink,1.5);
        R(255,35,195,166,"#10263d",dim,3);
        R(257,Y(center+half),191,.36*half,"#18453e","none",0);
        for(const z of [center-half,center+half])L(256,Y(z),449,Y(z),mint,2.4);
        L(256,118,449,118,dim,1.6,true);
        C(351,Y(h),.18*r*t,"#f7d28b",ink,1.4);
        W(350,16,"p = "+p+" mm",ink,17);
        W(353,222,center+" ± "+half+" μm",mint,17);
      },
      live,
      judge(a){
        const [h,r]=spot(a),ok=fits(a)&&a[1]===best[1];
        return result(ok,u(h,"μm",1)+" ± "+u(r,"μm",1),ok?
          "這是能完全收進感光帶的最大瞳孔。縮孔能減少模糊，卻也減少進光。":
          fits(a)?"光斑已收進去。放大瞳孔，再找能容下光斑的位置。":
          r>half?"光斑比感光帶還寬。先把瞳孔縮小。":
          h>center?"光斑越過上緣，向下移瞳孔。":"光斑越過下緣，向上移瞳孔。");
      }
    };
  });

  kit.consequence.add("prism-spectrometer","會辨認漏液的光扇",c=>{
    const n=c.sample,liquid=[1.18,1.3,1.36][c.round];
    const factor=i=>n*Math.sin(2*i*rad);
    const total=i=>factor(i)>1+1e-9,passes=i=>factor(i)<liquid-1e-9;
    const lo=answer(42,total),hi=42-answer(42,i=>passes(42-i));
    const origin=[226,26],ray=(i,r)=>polar(...origin,r,(90+2*i)*rad);
    const live=([i,j])=>2*i+"° – "+2*j+"° · "+Math.max(0,j-i+1)+" 道光";
    return {
      ask:"將同材質 n＝"+n+" 磨成半圓柱。兩個弧形擋片限制入射角，每格 2°，角度從法線量。讓最多連續光線在空氣側全反射，沾到 n＝"+liquid+" 的液體時都能射入液體。掠射不算。",
      hint:"光沿半徑進入，不在弧面偏折。對每道光算 n sin θ，必須大於空氣折射率 1，又小於液體折射率。先分別找出兩個臨界角。",
      axes:[axis("最小入射角",42,3,i=>2*i+"°"),axis("最大入射角",42,41,j=>2*j+"°")],
      example:[lo,hi],
      grips:()=>[rail(0,points(42,k=>ray(k,132)),gold),rail(1,points(42,k=>ray(k,179)),mint)],
      draw([i,j],t){
        const [x,y]=origin;
        P([origin,...points(72,(_,v)=>polar(x,y,158,pi*v))],dim,2,"#143650",true);
        L(20,y,426,y,ink,2);L(x,y,x,209,ink,1.6,true);
        arc(x,y,132,pi/2,pi,steel,4);arc(x,y,179,pi/2,pi,steel,4);
        for(let k=0;k<=42;k++){
          L(...ray(k,172),...ray(k,181),k%5?dim:ink,k%5?1.3:2);
          if(k<i||k>j)continue;
          const good=total(k)&&passes(k);
          L(...ray(k,160),x,y,good?mint:gold,1.55);
          if(total(k))L(x,y,...ray(-k,145),blue,1.4);
          else L(x,y,...polar(x,y,20,-Math.acos(clamp(factor(k)))),gold,2);
          if(t<1&&k%3===0)C(...ray(k,153*(1-t)),2.6,ink);
        }
        L(...ray(i,132),...origin,gold,2.5);
        L(...ray(j,179),...origin,mint,2.5);
        C(...ray(i,132),7,gold);C(...ray(j,179),7,mint);
        W(81,12,"n = "+n,ink,16);
        W(363,12,"1 / "+liquid,blue,16);
        W(82,219,2*i+"°",gold,19);W(180,219,2*j+"°",mint,19);
        W(378,181,"n sin θ",dim,17);
        W(378,213,num(factor(i),4)+" – "+num(factor(j),4),ink,17);
      },
      live,
      judge([i,j]){
        const ok=i===lo&&j===hi;
        const note=i>j?"兩片交錯，光扇沒有開口。":
          !total(i)?"小角度端在乾燥時會漏光。抬高最小角度。":
          !passes(j)?"大角度端沾到液體仍會全反射。縮小最大角度。":
          "這一段都能區分乾濕，但還能再收進更多角度。";
        return result(ok,num(factor(i),4)+" – "+num(factor(j),4),ok?
          "乾燥時所有光線都全反射，沾液後每道光都會有一部分穿出。兩個臨界角限定了最大的光扇。":note);
      }
    };
  });

  kit.consequence.add("apparent-depth","夾起看似浮起的玻璃珠",c=>{
    const n=c.sample,[x,depth]=[[17,6],[22,10],[14,17]][c.round];
    const target=n*depth,reach=j=>16+j*.5,angle=i=>24+2*i;
    const tip=([i,j])=>polar(0,0,reach(j),(90-angle(i))*rad);
    const point=(i,j)=>{const [x,y]=tip([i,j]);return [41+7.5*x,19+7.5*y]};
    const live=([i,j])=>angle(i)+"° · "+u(reach(j),"cm");
    return {
      ask:"從正上方看，玻璃珠在夾臂支點右 "+x+" cm、視深 "+depth+" cm。折射率 "+n+"。拖夾頭轉動並伸縮，夾頭和實際球心相距 0.6 cm 內就能夾住。角度從鉛直向右量。",
      hint:"近乎垂直看入液體，水平方向不變，實深是視深乘折射率。用水平距離和實深決定夾臂長度與傾角。金環只是虛像。",
      axes:[axis("夾臂偏角",26,24,i=>angle(i)+"°"),axis("伸出長度",28,1,j=>u(reach(j),"cm"))],
      example:[Math.round((Math.atan2(x,target)/rad-24)/2),Math.round((Math.hypot(x,target)-16)*2)],
      grips:()=>[pad(0,1,mesh(26,28,point),mint)],
      draw([i,j],t){
        R(12,19,274,213,"#13324a","none",4);
        L(12,19,286,19,blue,3);
        L(41,19,41,224,dim,1.5,true);
        const sx=41+7.5*x,sy=19+7.5*depth;
        L(sx,4,sx,sy,gold,1.5,true);
        C(sx,sy,7,bg,gold,2);
        const [X,Y]=point(i,j),phi=(90-angle(i))*rad;
        const caught=Math.hypot(X-sx,Y-(19+7.5*target))<=4.5;
        if(caught)C(sx,19+7.5*target,6,blue,ink,1.4);
        const elbow=polar(41,19,84,phi);
        L(41,19,...elbow,steel,15);L(...elbow,X,Y,ink,6);
        for(let k=0;k<=6;k++)L(...polar(41,19,84+k*5,phi),...polar(...polar(41,19,84+k*5,phi),5,phi+pi/2),dim,1.2);
        arc(41,19,40,phi,pi/2,gold,2);
        C(41,19,7,ink,bg);
        for(const d of [-1,1]){
          const a=polar(X,Y,9,phi+d*(pi/2+.35*t));
          L(...polar(X,Y,-13,phi),...a,mint,3);
          L(...a,...polar(...a,7,phi),mint,3);
        }
        L(308,22,308,219,steel,1.6);
        W(395,34,"n = "+n,ink,18);
        W(395,79,"x = "+u(x,"cm"),gold,18);
        W(395,112,"d′ = "+u(depth,"cm"),gold,18);
        W(395,165,angle(i)+"°",mint,21);
        W(395,203,u(reach(j),"cm"),mint,18);
      },
      live,
      judge(a){
        const [tx,ty]=tip(a),dist=Math.hypot(tx-x,ty-target),ok=dist<=.6+1e-8;
        return result(ok,"Δ = "+u(dist,"cm",3),ok?"光線離開液面時偏折，珠子看起來較淺。夾臂要伸到虛像下方。":
          Math.abs(tx-x)>.6?(tx>x?"夾頭伸過了珠子右側。讓夾臂靠近鉛直方向。":"夾頭還在左邊。把夾臂往右伸。"):
          ty<target?"夾頭在珠子上方。實深比金環的位置更深。":"夾頭已超過實深。試著縮短夾臂。");
      }
    };
  });

  kit.consequence.add("brewster-angle","水面下的折返信號",c=>{
    const theta=c.anchor.x,n=4/3,water=Math.asin(Math.sin(theta*rad)/n);
    const [depth,target]=[[18,25],[24,10],[30,21]][c.round];
    const X=x=>20+6*x,mirror=i=>6+i,tilt=j=>3*j-15;
    function path([i,j]){
      const phi=rad*tilt(j),slope=Math.tan(water),m=mirror(i);
      // Intersect the ray with the actual tilted plane, not just its centre.
      const y=(depth+m*Math.tan(phi))/(1+slope*Math.tan(phi));
      const x=slope*y,angle=water-2*phi;
      const miss=(x-m)/Math.cos(phi),out=x+y*Math.tan(angle);
      return {x,y,out,miss,angle,hit:Math.abs(miss)<=.85,escape:Math.abs(n*Math.sin(angle))<1};
    }
    const beam=a=>{const p=path(a);return p.hit&&p.escape&&near(p.out,target,2)};
    const example=points(26,i=>points(21,j=>[i,j])).flat().find(beam);
    const Y=31+6*depth,hub=[365,139];
    // A second, parallel alignment beam always hits the gimballed mirror.
    // Project its reflection onto a three-sided calibration screen.
    function end(j){
      const angle=water-2*tilt(j)*rad;
      const length=Math.min(94/Math.abs(Math.sin(angle)),98/Math.cos(angle));
      return polar(...hub,length,angle-pi/2);
    }
    const live=([i,j])=>"x = "+u(mirror(i),"cm")+" · α = "+tilt(j)+"°";
    return {
      ask:"以剛找到的 "+theta+"° 從空氣照入水中，水折射率 4/3。把長 1.7 cm 的小鏡移到深 "+depth+" cm 的光路上。右圖用平行試光校準鏡面，沿三面屏移試光點來轉鏡。讓左圖反射光從入水點右 "+target+" ± 2 cm 處穿出水面。",
      hint:"先用折射定律求水中與鉛直的夾角 r，再由深度找光線。試光照準鏡心，方便看方向。鏡面右端抬高 α，回程對鉛直的有號角就成了 r−2α。太斜還會全反射。",
      axes:[axis("小鏡中心位置",26,0,i=>u(mirror(i),"cm")),axis("鏡面向右抬高",21,9,j=>tilt(j)+"°")],
      example,
      grips:()=>[{...rail(0,points(26,i=>[X(mirror(i)),Y]),mint),reach:27},{...rail(1,points(21,end),gold),reach:26}],
      draw(a,t){
        const [i,j]=a,p=path(a),x=X(mirror(i)),phi=-tilt(j)*rad;
        R(12,31,245,195,"#15344e","none",2);
        L(12,31,257,31,blue,3);
        L(20,31,20,223,dim,1.6,true);
        L(X(target-2),31,X(target+2),31,gold,7);
        ticks(X(6),Y,X(32),Y,26,2,5,dim);
        if(p.hit){
          const qx=X(p.x),qy=31+6*p.y,back=X(p.out);
          L(20,31,qx,qy,mint,2.7);
          const cap=clamp(back,12,257),fy=near(cap,back)?31:qy+(31-qy)*(cap-qx)/(back-qx);
          L(qx,qy,cap,fy,p.escape?gold:red,2.8);
          C(qx+t*(cap-qx),qy+t*(fy-qy),3.5,ink);
          if(p.escape&&near(cap,back)){
            const theta=Math.asin(n*Math.sin(p.angle));
            A(cap,31,...polar(cap,31,10,theta-pi/2),ink,1.8);
          }else if(!p.escape&&near(cap,back)){
            const dx=Math.sin(p.angle),leg=Math.min(75,(dx<0?12-cap:257-cap)/dx);
            A(cap,31,...polar(cap,31,leg,pi/2-p.angle),red,2.4);
          }
        }else{
          L(20,31,X(32*Math.tan(water)),223,mint,2.3,true);
        }
        L(...polar(x,Y,-5.1,phi),...polar(x,Y,5.1,phi),ink,4);
        W(120,13,"x = "+target+" cm",gold,17);
        const sight=end(j);
        R(265,35,200,161,"#122c42",steel,3);
        P([[271,116],[271,41],[459,41],[459,116]],steel,8);
        for(let k=0;k<=21;k++)C(...end(k),k%5?2.2:3.2,dim);
        const source=polar(...hub,86,-pi/2-water);
        L(365,46,365,188,dim,1.4,true);
        A(...source,...hub,mint,2.5);
        L(...hub,...sight,gold,2.6);
        C(...sight,5,gold,ink);
        const dx=hub[0]-source[0],dy=hub[1]-source[1];
        if(t<.5)C(source[0]+dx*t*2,source[1]+dy*t*2,3.4,ink);
        else C(hub[0]+(2*t-1)*(sight[0]-hub[0]),hub[1]+(2*t-1)*(sight[1]-hub[1]),3.4,ink);
        L(...polar(...hub,-58,phi),...polar(...hub,58,phi),ink,5);
        L(...hub,...polar(...hub,67,-pi/2+phi),blue,1.8,true);
        C(...hub,4,bg,ink,2);
        W(365,15,theta+"° → "+num(water/rad,1)+"°",mint,17);
        W(365,218,"α = "+tilt(j)+"°",gold,19);
      },
      live,
      judge(a){
        const p=path(a),ok=beam(a);
        const meter=!p.hit?live(a):p.escape?"x = "+u(p.out,"cm",1):"θ = "+num(p.angle/rad,1)+"°";
        return result(ok,meter,ok?
          "光在水中先折向法線。鏡面轉一個小角度時，反射光方向轉了兩倍。":
          !p.hit?(p.miss>0?"鏡子太靠左。先讓光打到鏡面。":"鏡子太靠右。先移回入水光線上。"):
          !p.escape?"回程太斜，光在水面全反射。把回程調得靠近鉛直。":
          p.out>target?"出水點偏右。抬高鏡面右端。":"出水點偏左。降低鏡面右端。");
      }
    };
  });
})(window.ProbeLab);
