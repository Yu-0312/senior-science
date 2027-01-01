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

  kit.consequence.add("spring","ばね台車にぶつかる振り子",c=>{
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
    const ends=["弾性衝突","くっつく"],at=i=>polar(144,32,lever,(90+3*i)*rad);
    const live=([i,k])=>ends[k]+" · "+3*i+"° · h = "+u(100*height(i),"cm");
    return {
      ask:"長さ50 cm、球の質量0.5 kg。衝突時に糸が外れる。元の台車は "+m+" kg、ばね定数20 N/m、g＝10 m/s²。台車の前端をタップし、完全弾性衝突か合体かを選ぶ。弧に沿って球の出発点を決め、周期 "+T+" s、最大の縮み "+target+" ± 5 mm。",
      hint:"周期から球が台車に残ったかを考えよう。落差から衝突前の速さを求める。合体後の速さはその0.5／総質量倍、弾性衝突の台車はその2倍。最大圧縮で振動する物体の運動エネルギーはばねに移る。",
      axes:[axis("鉛直からの角度",30,2,i=>3*i+"°"),choice("台車の前端",ends)],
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
          "衝突後の質量と速さが合った。弾性衝突なら球がエネルギーの一部を持ち去ることもある。":
          !match?(period(k)>T?"周期が長すぎる。車と一緒に振動する質量が多い。":"周期が短すぎる。球の質量も振動に加わるだろうか。"):
          d<target?"台車が手前で止まった。球の出発点を高くしよう。":"印を越えた。球の出発点を低くしよう。");
      }
    };
  });

  kit.consequence.add("resonance","共鳴箱の振動を鮮明に撮る",c=>{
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
      ask:"ピーク "+f+" Hz、倍率 "+gain+"、静的変位 "+A0+" mm。モーターを上下し、六つの窓で1周期に "+shots+" 回撮影する。円盤の縁で窓を広げ、最大のぶれが "+limit+" mm以下となる最長の露光を探そう。",
      hint:"1回転で6回露光する。窓の角度を360°で割り、さらに毎秒の回転数で割ると露光時間。中央通過時が最も速く、半周期未満の露光なら最大のぶれは振幅の2倍に sin(π × 周波数 × 露光秒数) を掛けた値。それ以上なら山と谷の差だ。",
      axes:[axis("毎秒の回転数",28,4,i=>u(rps(i),"r/s")),axis("窓一つの角度",15,15,j=>width(j)+"°")],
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
        return result(ok,pulse(i)+" Hz · "+u(blur(i,j),"mm"),ok?"六つの窓が適切な間隔で開く。これ以上広げるとぶれが大きくなる。":
          !sync?(pulse(i)>shots*f?"1周期の撮影数が多すぎる。回転数を下げよう。":"1周期の撮影数が少なすぎる。回転数を上げよう。"):
          !clear?"間隔は正しいが、中央通過時にぶれる。露光を短くしよう。":"ぶれは許容範囲。まだ光を多く取り込める。");
      }
    };
  });

  kit.consequence.add("physical-pendulum","回転台の重心を保って減速",c=>{
    const radius=c.anchor.x,J=radius*radius;
    const [left,right,x,y]=[[250,500,50,25],[300,200,30,45],[200,250,50,40]][c.round];
    const distance=i=>10+2.5*i;
    const spin=(l,r)=>3*J/(J+(left*l*l+right*r*r)/1e7);
    const goal=+num(spin(x,y),2),fr=([i,j])=>spin(distance(i),distance(j));
    const live=([i,j])=>u(left,"g")+" × "+u(distance(i),"cm")+" · "+u(right,"g")+" × "+u(distance(j),"cm");
    const place=(i,d)=>[237+d*2.86*distance(i)*Math.cos(28*rad),115+d*.99*distance(i)*Math.sin(28*rad)];
    return {
      ask:"周期が最短の支点は重心から "+radius+" m。これが慣性半径だ。質量1 kgの展示物を水平にし、おもりを中心に集めて毎秒3回転させる。外力のモーメントはゼロ。両腕でおもりを動かし、重心を軸上に保って毎秒 "+goal+" ± 0.02 回転にしよう。",
      hint:"両側の質量と半径の積を等しくしよう。展示物の慣性モーメントは質量と慣性半径の2乗の積。各おもりの質量と半径の2乗の積も加えた全慣性モーメントと回転数の積は一定。",
      axes:[axis("左のおもりの半径"+" ("+left+" g)",24,4,i=>u(distance(i),"cm")),axis("右のおもりの半径"+" ("+right+" g)",24,4,i=>u(distance(i),"cm"))],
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
        return result(ok,u(hz,"r/s",3)+" · Δ = "+u(diff,"g·cm"),ok?"質量の一次モーメントは相殺し、慣性モーメントは足し合わされる。角運動量は保存される。":
          diff?"重心が"+(diff>0?"左に偏った。左を短くするか右を遠ざけよう。":"右に偏った。右を短くするか左を遠ざけよう。"):
          hz>goal?"重心が合った。比を保って両方を外へ動かすと遅くなる。":"重心が合った。比を保って両方を内へ動かすと速くなる。");
      }
    };
  });

  kit.consequence.add("pendulum-measure-g","円すい振り子の真下を予測",c=>{
    const g=c.sample,omega2=[10,10.4,10.8][c.round],fraction=[12,8,6][c.round];
    const drop=g/omega2,r=100*Math.sqrt(1-drop*drop),theta=tau/fraction;
    const tx=r*Math.cos(theta),ty=r*Math.sin(theta);
    const origin=[179,202],X=x=>origin[0]+4.4*x,Y=y=>origin[1]-4.4*y;
    const track=mesh(52,42,(i,j)=>[X(i),Y(j)]);
    const live=([i,j])=>"("+i+", "+j+") cm · r = "+u(Math.hypot(i,j),"cm",1);
    return {
      ask:"この地点の g＝"+g+" m/s²。長さ1 mの円すい振り子が一定の速さで回り、ω²＝"+omega2+" s⁻²。真右から反時計回りに1/"+fraction+" 回転すると球はどこに来るか。上面図で受け皿を球の真下から1 cm以内に動かそう。",
      hint:"張力の水平成分が向心力、鉛直成分が重力を支える。支点からの鉛直距離はg／ω²。糸の長さと鉛直距離から半径を求め、右から回転角を測ろう。",
      axes:[axis("右への距離",52,5,i=>u(i,"cm")),axis("上への距離",42,6,i=>u(i,"cm"))],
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
        return result(ok,"Δ = "+u(error,"cm"),ok?"高さと半径で直角三角形ができる。回転した割合で方向が決まる。":
          Math.abs(a-r)>1?(a>r?"軸から離れすぎた。糸の鉛直方向の長さを増やそう。":"軸に近すぎる。高さと回転半径は別の長さ。"):
          "半径は近い。真右から指定の角度まで回ったかを見よう。");
      }
    };
  });

  kit.consequence.add("spring-scale-buoyancy","潜水艇を水平に浮かせる",c=>{
    const rho=c.sample,hull=150,arm=[6,10,15][c.round],load=40;
    // Use a bellows with constant cross section so handle travel measures
    // displaced volume. The freight is internal and adds no displacement.
    const total=200+load,target=total/rho-hull,offset=load*arm/(target*rho);
    const X=i=>240+5.5*i,Y=j=>146-4*j;
    const neck=(i,j)=>[X(i),Y(j)];
    const live=([i,j])=>"x = "+u(i/2,"cm")+" · V = "+u(j*5,"mL");
    return {
      ask:"艇体は150 mLを押しのけ、中心に200 g。艇内にはほかに "+load+" gの荷物が右 "+arm+" cmにある。液体の密度は "+rho+" g/mL。気袋を左右に動かし、上に引いて膨らませる。押しのけた液体と艇全体の質量の差を2 g以内、気袋と荷物の質量モーメントの差を30 g·cm以内にしよう。",
      hint:"気袋の重さを無視する。全質量を密度で割ると必要な排液量になる。艇体分を引き、気袋が押しのけた液体の質量と中心からの距離の積で荷物の傾きを打ち消そう。",
      axes:[axis("中心からの距離",30,0,i=>u(i/2,"cm")),axis("気袋の排液量",32,0,i=>u(i*5,"mL"))],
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
          "上下の力と回転の傾向がほぼゼロに。気袋を外へ動かすとモーメントだけが増える。":
          !balance?(force<0?"まだ沈む。気袋を広げて押しのける液体を増やそう。":"艇が浮き上がる。空気を少し抜こう。"):
          moment<0?"浮力は十分だが荷物側が下がる。気袋を中心から離そう。":"荷物側が上がる。気袋を中心へ寄せよう。");
      }
    };
  });

  kit.consequence.add("heat","熱量計に水蒸気を吹き込む",c=>{
    const Ccup=c.sample,M=[100,120,140][c.round],goal=[39,46,57][c.round];
    // Steam at 100 °C condenses, and the condensate joins the final mass.
    const h=2260+4.2*(100-20);
    const water=i=>80+i,temp=(i,j)=>20+j*h/(Ccup+4.2*(water(i)+j));
    const steam=Math.round((goal-20)*(Ccup+4.2*M)/h),start=M-steam-80;
    const T=+num(temp(start,steam),1),live=([i,j])=>u(water(i),"g")+" + "+u(j,"g")+" → "+u(water(i)+j,"g");
    const x=i=>60+4*i,y=j=>157-10*j;
    return {
      ask:"容器の熱容量は "+Ccup+" J/K、水と容器は初め20°C。左の注射器で水を加え、右の弁から100°Cの蒸気を入れる。全て凝結したとき水は "+M+" g、最終温度は "+T+" ± 0.5°C。凝結熱は1 gあたり2260 J。",
      hint:"水蒸気も水になる。1 gが凝結して20°Cまで冷えるときの熱を求めよう。その熱で最後の水全体と容器が温まる。水1 gを1度上げるのに4.2 J必要だ。",
      axes:[axis("初めの水量",60,0,i=>u(water(i),"g")),axis("蒸気の質量",13,1,i=>u(i,"g"))],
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
        return result(ok,u(mass,"g")+" · "+u(hot,"°C",3),ok?"凝結で増えた水も熱容量を持つ。最初の水に加えて計算しよう。":
          mass!==M?(mass>M?"水が多すぎる。凝結した水も合計に入れよう。":"水が少ない。凝結分を足しても目標に届かない。"):
          hot>T?"合計は正しい。蒸気を1 g減らし、冷水を1 g足そう。":"合計は正しい。蒸気を1 g増やし、冷水を1 g減らそう。");
      }
    };
  });

  kit.consequence.add("hydrostatic-pressure","潜水鐘の中の水面",c=>{
    const rho=c.sample,gradient=9.8*rho/1000;
    const first=c.rows[0],bias=+num(first.ys[0]-gradient*first.x,1);
    const over=[20,50,80][c.round],target=over+bias;
    const h=i=>i/5,air=j=>(j+8)/20;
    const gap=180/(100+over),depth=over/gradient-gap;
    const Y=z=>25+20*z,y=j=>34+90*air(j);
    const live=([i,j])=>"d = "+u(h(i),"m")+" · L = "+u(air(j),"m");
    return {
      ask:"水面の大気圧は100 kPa、水の密度は "+rho+" kg/m³。逆さにした筒内の気柱は初め1.8 m。等温で沈め、先ほどの計器で内圧を測ると "+target+" kPa。筒の上端と右図の水面を動かし、計器の値と圧力のつり合いの誤差をそれぞれ1.2 kPa以内にしよう。",
      hint:"測定値からρghを引いてゼロ点のずれを求める。内部の絶対圧と気柱の長さの積は180 kPa·m。内部の水面までの深さは上端の深さと気柱の長さの和。",
      axes:[axis("上端の深さ",38,6,i=>u(h(i),"m")),axis("気柱の長さ",28,28,j=>u(air(j),"m"))],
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
          "気柱が縮み、境界面で気体と水の絶対圧が等しくなった。計器のずれは残っている。":
          !seen?(meter<target?"気圧が足りない。水面を上げ、気柱を圧縮しよう。":"気圧が高すぎる。気柱の空間を広げよう。"):
          gas>water?"内圧の読みは正しいが水圧が低い。鐘全体をさらに沈めよう。":"内圧の読みは正しいが水圧が高い。鐘全体を少し上げよう。");
      }
    };
  });

  kit.consequence.add("atmospheric-pressure","一つの減圧タンクで何本引ける？",c=>{
    const p=c.sample,flasks=[[12,17,23,31,42],[14,18,26,33,47],[11,19,29,36,44]][c.round];
    const limit=({10:[110,96,88],30:[89,78,68],55:[60,53,46],75:[33,28,25]})[p][c.round];
    const volume=a=>a.reduce((sum,on,i)=>sum+flasks[i]*on,0);
    const final=v=>(100*p+100*v)/(100+v),pull=v=>2*(100-final(v));
    // The chosen bottles remain connected while the lid is pulled.
    const sets=points(31,n=>flasks.map((_,k)=>(n>>k)&1));
    const best=sets.filter(a=>pull(volume(a))>=limit-1e-8).sort((a,b)=>volume(b)-volume(a))[0];
    const x=i=>57+91*i,live=a=>u(volume(a),"mL")+" · "+u(pull(volume(a)),"N");
    return {
      ask:"100 mLのタンクの内圧は "+p+" kPa、外気と空き瓶は100 kPa。弁をタップして瓶を選び、同時につないで等温でつり合わせる。20 cm²のふたが "+limit+" Nの引く力に耐える範囲で、つなぐ瓶の合計容積を最大にしよう。",
      hint:"初め瓶には空気がある。各容器の初期圧力と容積の積を足し、総容積で割ろう。ふたの内外で1 kPaの差ごとに2 Nの力を支えられる。",
      axes:flasks.map(v=>choice(u(v,"mL"),["閉","開"])),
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
        return result(ok,u(final(v),"kPa")+" · "+u(force,"N"),ok?"空気が入るほどタンク内圧は上がる。利用できる圧力差で最大の容積を引けた。":
          !safe?"空気を入れすぎてふたが外れる。大きい瓶を閉じ、小さい組合せを試そう。":"まだ余力がある。瓶を入れ替えて合計容積を増やそう。");
      }
    };
  });

  kit.consequence.add("metal-specific-heat","三角板を斜めに切って熱印を作る",c=>{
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
      ask:"一様な厚さの三角板は200 g、比熱 "+capacity+" J/(g·K)。交差する溝のピンで二つの刃台を動かし、左の先端を残す。90°Cから40°Cに冷える間の放熱は "+need+" ± 20 J、重心は先端から水平に "+pin+" ± 1 mmの支持線上に合わせよう。",
      hint:"ピンを左右に動かすと刃台は同じ向きに進む。上下に動かすと一方は進み他方は戻り、重心の水平位置は変わらない。両端の水平座標 x、y は先端から測り、最大 200 mm。残る面積の割合は (x／200) と (y／200) の積。重心の水平座標は、先端をゼロとした三つの頂点の水平座標の平均だ。",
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
          "両端の横座標の和が重心を、積が質量を決める。上下の横座標を入れ替えても条件を満たす。":
          !held?(balance<pin?"重心が支持線の左側。横座標の和を増やそう。":"重心が支持線の右側。横座標の和を減らそう。"):
          heatOut<need?"支点は合った。和を保って横座標を近づけると面積が増える。":"支点は合った。和を保って横座標を離すと面積が減る。");
      }
    };
  });

  kit.consequence.add("doppler","動く反射板からのこだま",c=>{
    const v=c.sample,d=[65,137,216][c.round],f=[500,600,700][c.round],sound=340;
    const delay=2*d/(sound+v),echo=f*(sound+v)/(sound-v);
    const freq=i=>380+10*i,time=j=>(j+3)/20;
    const X=i=>87+7*i,Y=j=>195-4.3*j;
    const data=mesh(50,28,(i,j)=>[X(i),Y(j)]);
    const live=([i,j])=>u(freq(i),"Hz")+" · "+u(time(j),"s");
    return {
      ask:"音源車を反射板に替え、同じ速度 "+v+" m/sで走らせる。観測所へ向かう向きを正とする。距離 "+d+" mのとき観測所から "+f+" Hzの短い音を出す。音速は340 m/s。受信枠を反射音の周波数と到達時刻に合わせよう。許容差は5 Hz、0.025 s。",
      hint:"行きは音速と近づく速度の和で出会う時刻を求め、帰りは出会った位置からの距離を使う。反射板が動く受信者になり、次に動く音源になるため、二つの周波数比を掛ける。",
      axes:[axis("反射音の周波数",50,2,i=>u(freq(i),"Hz")),axis("反射音の到達時刻",28,1,j=>u(time(j),"s"))],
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
        return result(ok,live([i,j]),ok?"音は往復し、周波数も2回変わった。音が戻る頃に反射板は反射点を離れている。":
          !tOk?(time(j)<delay?"受信が早すぎる。帰りの時間も加えただろうか。":"受信が遅すぎる。反射した瞬間の距離で帰りの時間を求めよう。"):
          near(freq(i),f*340/(340-v),5)?"音源の移動分だけ計算したようだ。反射板が受けた周波数も求めよう。":
          freq(i)<echo?"時刻は合った。反射音の周波数はもっと高い。":"時刻は合った。反射音の周波数はもっと低い。");
      }
    };
  });

  kit.consequence.add("beats","最も静かな部分だけを残す",c=>{
    const f=c.anchor.x,g=[440,441,443][c.round],index=[1,2,4][c.round];
    const beats=Math.abs(f-g),center=(index-.5)/beats;
    const at=i=>(8+i)/100,radius=j=>(j+1)/100;
    const X=t=>43+490*t;
    const bounds=([i,j])=>[at(i)-radius(j),at(i)+radius(j)];
    const live=a=>bounds(a).map(x=>u(x,"s")).join(" – ");
    const width=Math.floor(100/(6*beats));
    return {
      ask:"うなりが消えた "+f+" Hzの音叉と "+g+" Hzの音叉を同振幅、同位相で鳴らす。上の針を横に動かして "+index+" 回目の極小を探し、下の左右対称の窓を広げよう。音の強さが最大の25%以下となる最長の区間を残す。",
      hint:"隣り合う極小の間隔はうなりの周期で、最初はその半分。相対強度はcos²(π × うなりの振動数 × 秒数)。極小の前後に各周期の6分の1を取れる。",
      axes:[axis("針の時刻",64,1,i=>u(at(i),"s")),axis("窓の片側の長さ",7,0,j=>u(radius(j),"s"))],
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
        return result(ok,live([i,j]),ok?"中心は打ち消し合う時刻。窓をもう1目盛り広げると端の音が強すぎる。":
          !loc?(at(i)<center?"中心が早すぎる。最初の極小にうなりの周期を順に足そう。":"中心が遅すぎる。最初の極小まで1周期はかからない。"):
          !quiet?"中心は正しいが、端の強さが最大の4分の1を超えている。":"中心は正しい。両側をもう少し残せる。");
      }
    };
  });

  kit.consequence.add("sound-properties","駒の両側を同時に鳴らす",c=>{
    const kinds=["正弦波","のこぎり波","矩形波"],kind=c.sample,length=[40,56,84][c.round],cap=[4,6,6][c.round];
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
      ask:"220 Hzの"+kinds[kind]+"で長さ "+length+" cmの弦を振動させ、第 "+cap+" 倍音まで残す。駒を移し、下の正方形の板の対角線に沿って刃を動かし、辺の長さを決めよう。このおもりを弦の端につるすと波の速さが変わる。左の基本振動数は 220 Hz、右は鳴らせる最高の倍音にする。誤差は各 2.5 Hz 以内。",
      hint:"基本振動数は波の速さを弦の長さの2倍で割った値。波の速さは共通なので、右をn倍にするには長さを左の1/nにする。おもりが静止していれば、張力は厚さ一定の板の面積に比例する。波の速さは張力の平方根に比例するので辺が倍なら速さも倍。音色に含まれる倍音と 1 cm 刻みの位置を確かめよう。",
      axes:[axis("左の弦の長さ",length-16,0,i=>u(left(i),"cm")),axis("弦の波の速さ",62,5,j=>u(speed(j),"m/s",1))],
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
          "どちらの弦にも対応する倍音がある。左は基本音、右は目盛りで可能な最高の倍音に合った。":
          !low?(f>220?"左が高すぎる。左の弦を長くするか、波を遅くしよう。":"左が低すぎる。左を短くするか、波を速くしよう。"):
          n>cap?"右がフィルターの上限を超え、音が届かない。":
          !available(n)?"この倍音は元の音色に含まれない。左下のスペクトルを見よう。":
          near(g,n*220,2.5)?"両方とも鳴るが、右にはもっと高い倍音を使える。":"左は合った。長さの比を使って右の倍音を合わせよう。");
      }
    };
  });

  kit.consequence.add("seismic-waves","屋上の設備を支えるワイヤ",c=>{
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
      ask:"ピーク "+f+" Hz、倍率 "+gain+"、台の振幅 "+base+" mm。屋上に質量8 kg、高さ120 cm、幅20 cmの一様な棚があり、底は滑らない。左右連動のアンカーと中央の留め具を動かし、右への転倒を防ごう。右はたるみ、左のワイヤは張力28 N以下、長さは最短から1 cm以内にする。",
      hint:"屋上の最大加速度は(2πf)²と屋上の振幅の積。右脚を軸に重力とワイヤが転倒を防ぐ。張力の腕は取付高さと（中心からアンカーまでの距離＋幅の半分）の積をワイヤの長さで割った値。g＝9.8 m/s²。",
      axes:[axis("アンカーから中心まで",15,0,i=>u(span(i),"cm")),axis("留め具の高さ",20,5,j=>u(height(j),"cm"))],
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
          "左のワイヤと重力で最大の転倒モーメントを支えた。遠くに固定すれば最短になるとは限らない。":
          !cap?"必要な張力が28 Nを超える。留め具を上げたりアンカーを調整したりして張力の腕を長くしよう。":"張力は足りる。水平距離と取付高さを近づけ、もっと短くできるか試そう。");
      }
    };
  });

  kit.consequence.add("resonance-tube-sound-speed","曲がり管の反射の印",c=>{
    const speed=c.sample,delay=[10,15,20][c.round],open=[1,0,1][c.round];
    const target=speed*delay/20;
    const length=i=>60+5*i,kind=["閉じる","開く"],positive=open?"負から":"正から";
    const track=l=>{
      if(l<200)return [44+1.55*l,47];
      if(l<=200+20*pi)return polar(354,78,31,(l-200)/20-pi/2);
      return [354-1.55*(l-200-20*pi),109];
    };
    const live=([i,k])=>kind[k]+" · "+u(length(i),"cm");
    return {
      ask:"音の速さ "+speed+" m/s。左上から正、負の順に圧力パルスを送り、 "+delay+" ms後に戻った波は"+positive+"。管に沿って末端を動かし、右下のふたをタップして境界を替えよう。時間差は0.20 ms以内。開口端補正は無視する。",
      hint:"音速と往復時間の積は管長の2倍。曲がりに沿って測ろう。圧力は閉端で同位相、開端で逆位相に反射する。変位との違いに注意しよう。",
      axes:[axis("片道の管長",76,7,i=>u(length(i),"cm")),choice("管の末端",kind)],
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
        return result(ok,u(dt,"ms")+" · "+(k?"負から":"正から"),ok?
          "時間から位置、圧力の符号から境界がわかる。管長が同じでも反射の符号は異なりうる。":
          !onTime?(dt<delay?"反射が早すぎる。管に沿って反射端を遠ざけよう。":"反射が遅すぎる。パルスは同じ道を帰る時間も必要だ。"):
          "時刻は合ったが、圧力の符号が逆だった。管の末端を切り替えよう。");
      }
    };
  });

  kit.consequence.add("sound-interference","遠くに静かな方向を作る",c=>{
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
      ask:"最初に打ち消し合う経路差は "+c.anchor.x+" cm。二つのスピーカーは同振幅、同位相。Bを動かし、遠くの観客の方向 "+vector(good)+" では経路差を "+order+" 波長、録音する方向 "+vector(bad)+" では経路差を "+stop+"/2 波長にしよう。誤差は各2 cm以内。",
      hint:"最初の打ち消しの経路差は半波長。Aから見たBの位置を各矢印に投影しよう。方向(a, b)の長さは5なので、遠方の経路差は約(ax＋by)／5。",
      axes:[axis("Bを右へ",50,6,i=>u(5*i,"cm")),axis("Bを上へ",28,7,j=>u(5*j,"cm"))],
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
        return result(ok,live(a),ok?"観客の方向ではほぼ同位相、録音の方向ではほぼ逆位相。配置を回転させると両方の投影が変わる。":
          !focus?(reach<0?"観客の方向の経路差が小さすぎる。観客の方にもう少し動かそう。":"観客の方向の経路差が大きすぎる。観客の方から少し戻そう。"):
          "観客の方向は合っている。それと直角に動かし、もう一つの投影を変えよう。");
      }
    };
  });

  kit.consequence.add("polarization","応力で光を通す板",c=>{
    // Ideal uniformly stressed retarder in place of the middle polarizer.
    // Transmission is relative to the emerging beam of the first polarizer.
    const tilt=c.anchor.x,a=[15,40,75][c.round],lambda=[480,560,640][c.round];
    const force=j=>20+j,point=(i,j)=>polar(196,205,61+4*j,-5*rad*i);
    const percent=(i,j)=>100*(Math.cos(2*rad*(5*i-a-tilt))*Math.sin(pi*8*force(j)/lambda))**2;
    const first=answer(30,j=>percent((a+tilt)/5,j)>=99);
    const live=([i,j])=>5*i+"° · "+u(force(j),"N")+" · Δ = "+u(8*force(j),"nm");
    return {
      ask:"最も明るいときの中央の板は "+tilt+"°。透明な応力板に替え、最初の板を "+a+"°に回す。最後の板はその直角のまま。波長 "+lambda+" nm。半円で力の矢印を引く。方向が光軸、長さが張力を表す。最初の板を出た光の99%以上を通す最小の張力を探そう。",
      hint:"先ほどの二等分角か、それに垂直な方向に引く。張力1 Nごとに偏光成分の光路差が8 nm増える。半波長で偏光方向は90°回転する。等分時の透過率はsin²(π × 光路差／波長)。",
      axes:[axis("力の向き",35,2,i=>5*i+"°"),axis("引く力",30,3,j=>u(force(j),"N"))],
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
          "等振幅の二成分にほぼ半波長の遅れが生じた。応力板は中央の偏光板のように一部の光を吸収せずに偏光方向を変えられる。":
          t>=99?"透過光は基準に達したが、まだ張力を下げられる。明るさの山の反対側で同じ明るさの位置を探そう。":
          !near(Math.abs(Math.cos(2*rad*(5*i-a-tilt))),1)?"二成分が等しくなる方向ではない。最初の板を基準に角度を測ろう。":
          j<first?"二成分は等しくなった。光路差がまだ最初の明るい領域まで届かない。":"方向は合った。もっと小さな張力から最初に条件を満たす値を探そう。");
      }
    };
  });

  kit.consequence.add("refraction-slab","ガラス内を通る二つの光パルス",c=>{
    const n=c.sample,d=[1.5,2.4,3][c.round],first=(n-1)*d,second=(3*n-1)*d;
    const X=i=>124+13*i,Y=j=>161-3.75*j;
    const live=([i,j])=>"A = "+u(i/10,"mm")+" · B = "+u(j/5,"mm");
    return {
      ask:"超短パルスを厚さ "+d+" mmのガラスに垂直入射させる。屈折率は "+n+"、分散は無視する。直角の台を動かし、参照鏡Aを直接透過した光、Bを内部でさらに2回反射した光に合わせよう。ゼロは空気中の光路、光路差は各0.2 mm以内。",
      hint:"板と同じ厚さの空気がガラスに替わる。最初の光は1回、次は3回ガラスを通るが、空気の光路はどちらも1回分だけ引く。参照鏡を1 mm遠ざけると往復で2 mm延びる。",
      axes:[axis("A鏡を右へ",18,0,i=>u(i/10,"mm")),axis("B鏡を上へ",38,1,j=>u(j/5,"mm"))],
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
          "二つの光はガラスの中を1往復した分だけずれる。参照鏡の移動量も往復で2倍の光路差になる。":
          !a?(da>0?"Aの光路が長すぎる。置き換わった空気分を引いてから鏡の移動量を計算しよう。":"Aの光路が短すぎる。直接透過するときガラスの光路長は厚さと屈折率の積になる。"):
          db<0?"第2の光がまだ来ない。ガラス内の余分な1往復をB鏡で補おう。":"Bの光路が長すぎる。追加の往復はガラス内だけで、空気の部分は変わらない。");
      }
    };
  });

  kit.consequence.add("malus-law","2色の光が通る旋光管",c=>{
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
      ask:"赤と青の偏光方向はともに "+theta+"°。両端の仕切りを動かす。左の液体は1 cmで赤、青を+3°、+6°、右の液体は−4°、−5°回す。赤は "+r+"°の検光子を99.9%以上、青は "+stop+"°の検光子を0.1%以下通すようにしよう。",
      hint:"水平から反時計回りに測る。中央の空間では回らない。赤は検光子と平行、青は垂直に。左右の長さをそれぞれ1 cm伸ばすと2色の角度差はどう変わる？180°違いは同じ向き。",
      axes:[axis("左の液柱",20,1,i=>u(i,"cm")),axis("右の液柱",20,1,j=>u(j,"cm"))],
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
          "二つの液体は赤と青で回転角が異なる。同じ長さの組合せで赤はほぼ平行になって通り、青はほぼ垂直になって遮られた。":
          R>=99.9?"赤はほぼ平行。左を4 cm、右を同じ向きに3 cm変えると、赤の角度を保ったまま青を変えられる。":
          B<=.1?"青はほぼ直角。両方の長さを5対6の比で変えると青の角度を保てる。":"検光子の破線を見よう。赤線は破線に重ね、青線は破線と直角にする。");
      }
    };
  });

  kit.consequence.add("thin-film","ニュートンリングから中心の隙間を探る",c=>{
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
      ask:"同じ膜を高屈折率のガラス2枚で挟み、反射による位相反転は1回だけ起こる。最初に明るくなる厚さは "+first+" nm。右図の中央で隙間を、右端で曲率を変えよう。最初の二つの明るい輪の直径を "+goal.join("、")+" mmにする。誤差は各0.01 mm以内。",
      hint:"2番目に明るくなる厚さは最初の3倍。膜厚d（nm）＝中心の隙間＋500r²／R。輪の半径rはmm、曲率半径Rはm。二つの半径の2乗の差で中心の隙間を消去しよう。",
      axes:[axis("曲率半径",12,12,i=>u(Rm(i),"m")),axis("中心の隙間",19,0,j=>u(gap(j),"nm"))],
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
          "隣り合う明るい輪の半径の2乗の差は曲率で決まる。中心の隙間を増やすと両方の輪が内側に縮む。":
          Math.abs(curve)>.05?(curve>0?"2乗の差が大きい。曲率半径を小さくしよう。":"2乗の差が小さい。曲率半径を大きくしよう。"):
          d[0]>goal[0]?"最初の輪が大きすぎる。中心の隙間を増やそう。":"最初の輪が小さすぎる。中心の隙間を減らそう。");
      }
    };
  });

  kit.consequence.add("fiber-optics","一つの光を二つの教室へ",c=>{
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
      ask:"Aは "+a+" kmで、先ほど見つけた急な曲がりが "+bends+" か所。Bは "+b+" kmで急な曲がりはない。左の光源の列に沿って接点を動かす。一灯あたり 0.5 mW。均一に混ぜた光を刃で分け、両教室で 1 mW 以上受け取れる最小の送信出力を探そう。",
      hint:"1 kmあたり0.2 dB、急な曲がりごとに1.5 dB失う。各経路の損失を10で割り、10のべき指数にすると入口で必要なmW数になる。刃の1目盛りで全出力の5%を移せる。",
      axes:[axis("送信出力",28,0,i=>u(source(i),"mW")),axis("Aに送る割合",18,9,j=>5*(j+1)+"%")],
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
          "両方に届いた。光源を1目盛り下げると同時には足りなくなる。曲がりが多い方が長いとは限らない。":
          x&&y?"両方とも十分。出力を下げて配分を変えよう。":
          i<low?"全体が不足。両方の入口で必要な出力を足そう。":
          x?"Bが不足。刃を上げて下側の光を増やそう。":"Aが不足。刃を下げて上側の光を増やそう。");
      }
    };
  });

  kit.consequence.add("human-eye","ぼけた光点を受光帯に収める",c=>{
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
      ask:"焦点距離を "+f+" mmに固定し、網膜はレンズの後ろ20 mm。軸上の点光源をレンズの前 "+p+" mmに置く。金色の弧に沿ってピンを動かすと絞りが開閉する。台ごと上下して瞳孔の中心を移動しよう。網膜の光点を全て "+center+" ± "+half+" μm以内に収め、できるだけ明るくしよう。回折は無視する。",
      hint:"薄レンズの式で像距離qを求めよう。瞳孔で高さhの光線は網膜で高さh × (1−20／q)になる。上下両端を求め、mmをμmに直そう。",
      axes:[axis("瞳孔中心の高さ",16,8,i=>u(shift(i),"mm")),axis("瞳孔の直径",13,13,j=>u(size(j),"mm"))],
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
          "受光帯に全て収まる最大の瞳孔だ。絞るとぼけは減るが、入る光も減る。":
          fits(a)?"光点は収まった。瞳孔を広げ、光点が収まる位置を探そう。":
          r>half?"光点の方が帯より広い。先に瞳孔を絞ろう。":
          h>center?"光点が上にはみ出た。瞳孔を下げよう。":"光点が下にはみ出た。瞳孔を上げよう。");
      }
    };
  });

  kit.consequence.add("prism-spectrometer","液漏れを見分ける扇形の光",c=>{
    const n=c.sample,liquid=[1.18,1.3,1.36][c.round];
    const factor=i=>n*Math.sin(2*i*rad);
    const total=i=>factor(i)>1+1e-9,passes=i=>factor(i)<liquid-1e-9;
    const lo=answer(42,total),hi=42-answer(42,i=>passes(42-i));
    const origin=[226,26],ray=(i,r)=>polar(...origin,r,(90+2*i)*rad);
    const live=([i,j])=>2*i+"° – "+2*j+"° · "+Math.max(0,j-i+1)+" 本の光線";
    return {
      ask:"同じ屈折率 n＝"+n+" の材料を半円柱に磨く。二つの遮光板で法線から2°刻みで入射角を限る。空気中で全反射し、屈折率 "+liquid+" の液体に触れると全て液体へ透過する連続した光線を最多にしよう。境界に平行な光は除く。",
      hint:"光は半径方向に入り、曲面で曲がらない。各光線のn sin θは空気の屈折率1より大きく、液体の屈折率より小さい。二つの臨界角を探そう。",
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
        const note=i>j?"遮光板が交差し、光が通る隙間がない。":
          !total(i)?"小さい角度で乾燥時にも光が漏れる。最小角を上げよう。":
          !passes(j)?"大きい角度では液体に触れても全反射する。最大角を下げよう。":
          "この範囲では乾湿を見分けられる。まだ使える角度がある。";
        return result(ok,num(factor(i),4)+" – "+num(factor(j),4),ok?
          "乾燥時は全て全反射し、ぬれると各光線の一部が外に出る。二つの臨界角が最大の開きを決める。":note);
      }
    };
  });

  kit.consequence.add("apparent-depth","浮いて見えるガラス玉をつかむ",c=>{
    const n=c.sample,[x,depth]=[[17,6],[22,10],[14,17]][c.round];
    const target=n*depth,reach=j=>16+j*.5,angle=i=>24+2*i;
    const tip=([i,j])=>polar(0,0,reach(j),(90-angle(i))*rad);
    const point=(i,j)=>{const [x,y]=tip([i,j]);return [41+7.5*x,19+7.5*y]};
    const live=([i,j])=>angle(i)+"° · "+u(reach(j),"cm");
    return {
      ask:"真上から見るとガラス玉はアームの支点から右 "+x+" cm、見かけの深さ "+depth+" cm。屈折率は "+n+"。先端を回転、伸縮させ、本当の中心から0.6 cm以内でつかもう。角度は鉛直から右へ測る。",
      hint:"ほぼ真上から見ると水平位置は変わらず、実際の深さは見かけの深さと屈折率の積になる。水平距離と実際の深さから長さと角度を決めよう。金色の輪は虚像だ。",
      axes:[axis("アームの傾き",26,24,i=>angle(i)+"°"),axis("アームの長さ",28,1,j=>u(reach(j),"cm"))],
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
        return result(ok,"Δ = "+u(dist,"cm",3),ok?"光は液面から出るとき曲がり、玉は浅く見える。虚像より下まで伸ばす必要がある。":
          Math.abs(tx-x)>.6?(tx>x?"先端が玉の右を通り越した。鉛直に近づけよう。":"先端がまだ玉の左にある。右へ伸ばそう。"):
          ty<target?"先端が玉より上にある。実際の深さは金色の輪より深い。":"実際の深さを越えた。アームを短くしよう。");
      }
    };
  });

  kit.consequence.add("brewster-angle","水面下で信号を折り返す",c=>{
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
      ask:"先ほど見つけた "+theta+"°で空気から水へ入射させる。水の屈折率は4/3。長さ1.7 cmの鏡を深さ "+depth+" cm の光路上に置く。右図では平行な試験光で鏡を校正する。三面のスクリーンに沿って試験光の点を動かし、鏡を傾けよう。左図の反射光が入射点の右 "+target+" ± 2 cmで水面から出るようにしよう。",
      hint:"屈折の法則で水中の鉛直からの角度 r を求め、深さから光路を探そう。試験光は鏡の中心に当たり、向きを確認できる。鏡の右端を α 持ち上げると、戻る光の鉛直からの符号付き角度は r−2α。傾きすぎると全反射する。",
      axes:[axis("鏡の中心位置",26,0,i=>u(mirror(i),"cm")),axis("鏡の右端を上げる",21,9,j=>tilt(j)+"°")],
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
          "水中で光は法線に近づく。鏡を少し回すと反射光の向きは2倍変わる。":
          !p.hit?(p.miss>0?"鏡が左すぎる。光を鏡に当てよう。":"鏡が右すぎる。入射光の位置へ戻そう。"):
          !p.escape?"戻る光が斜めすぎて水面で全反射した。鉛直に近づけよう。":
          p.out>target?"水から出る位置が右にずれた。鏡の右端を上げよう。":"水から出る位置が左にずれた。鏡の右端を下げよう。");
      }
    };
  });
})(window.ProbeLab);
