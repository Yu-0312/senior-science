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

  kit.consequence.add("torsion-pendulum","目盛を合わせて二軸を連結しよう",c=>{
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
      ask:"ビーズの並びが違う円盤を同じねじり線でつるす。短周期の円盤は +30°。長周期の円盤の金色の針を動かし、両方を静止状態から放そう。右のグラフで連結時刻を動かして、目盛のずれを 2° 以内、連結直後の角速度を "+sign(goal,1)+" ± 8°/s にしよう。時計回りを正とする。",
      hint:"角度＝初期角 × cos(2πt/T)。角速度は初期角に −(2π/T) sin(2πt/T) を掛ける。連結の前後で角運動量が保存されるので、両方の角速度を各周期の二乗で重み付けして平均しよう。まず二つの曲線の交点を探そう。",
      axes:[axis("長周期の円盤の初期角",30,0,i=>sign(angle(i))+"°"),axis("連結時刻",60,0,j=>u(sec(j),"s",3))],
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
          "同じ角度でも回転の向きは逆の場合がある。連結後の角速度は慣性モーメントが大きい長周期の円盤の値に近づく。":
          !near(d,0,2)?"目盛が合っていない。金色の針で金色の曲線の振幅と符号を変え、連結時刻を交点に合わせよう。":
          "目盛は合ったが、連結時の角速度が違う。交点での両曲線の傾きの符号と大きさを比べよう。");
      }
    };
  },"一往復に時間がかかるのはどちらのビーズの列？ 同じ角度で二枚を連結すると、どちらの回転が連結後の速さに強く影響する？");

  kit.consequence.add("gas","引き揚げ枠の二つのつり点",c=>{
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
      ask:"各ボンベから元の圧力で 1 L ずつ気体を取り、温度一定で柔らかい袋に入れる。低圧の気体を入れた袋 A の外の絶対圧は "+low+" kPa。高圧の気体を入れた袋 B の外は "+high+" kPa。外周と内周のつり点を動かし、浮力の合力の作用点を荷重の中心 ("+x+", "+y+") cm にできる限り近づけよう。最短距離より 0.5 cm までの差を認める。",
      hint:"元の圧力を袋の外の圧力で割ると各袋の体積（L）が求まる。浮力は体積に比例する。袋の重さは無視し、ひもは鉛直とする。A の半径は 40 cm、B は 24 cm。角度は右から反時計回りに測る。各つり点の横と縦の座標を、それぞれ浮力で重み付けして平均しよう。",
      axes:[axis("外周のつり点 A",15,12,deg),axis("内周のつり点 B",15,7,deg)],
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
          "浮力の合力の作用点は二つのつり点を結ぶ線上で、体積の大きい袋に近い。元の圧力が高くても、水中で体積が小さくなることがある。":
          "青い点は浮力の合力の作用点、赤い輪は荷重の中心。線が赤い輪を通っても青い点がずれたら、各深さでの袋の体積比を確かめよう。");
      }
    };
  },"圧力の違う気体を一リットルずつ袋に入れ、水に沈めた。元の圧力が高い方が必ず浮力も大きい？");

  kit.consequence.add("heat-engine-principle","一回転で二つの跡を付けよう",c=>{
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
      ask:"測った二つのピストンに同じ周期の圧力をかける。始動ゲージ圧を超えると押印し、下がって同じ圧力になると離れる。カムのピンを回してピークの向きを、外に引いて圧力を変えよう。低圧側の押し始めを "+goal[0]+"°、高圧側の押し終わりを "+goal[1]+"° に合わせよう。それぞれ誤差は 2° 以内。",
      hint:"角度 φ でのゲージ圧＝最大圧力 × [1＋cos(φ−ピークの角度)]／2。角度は右から反時計回りに読む。各時点がピークの前か後かを見よう。0° をまたぐ跡もひと続きだ。",
      axes:[axis("ピークの角度",35,0,i=>phase(i)+"°"),axis("カムの最大圧力",14,0,i=>u(peak(i),"kPa"))],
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
          "カム全体を回すと二つの跡が一緒に動く。最大圧力を上げると早く触れて遅く離れる。":
          d[0]*d[1]>0?"二つの境界が同じ向きにずれている。円周に沿ってピンを回し、圧力の曲線をまとめて動かそう。":
          d[0]>d[1]?"接触する区間が短い。ピンを外に引いてからピークの向きを調整しよう。":"接触する区間が長い。ピンを軸に近づけ、最大圧力を下げよう。");
      }
    };
  },"二つのピストンの始動圧力を記録しよう。ゲージ圧が周期的に上下すると、先に触れて最後に離れるのはどちら？");

  kit.consequence.add("density-lab","斜めに切っても水平を保とう",c=>{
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
      ask:"密度の小さい岩板を左、大きい岩板を右に貼り合わせる。各板は幅 6、高さ 8、厚さ 1 cm。切断線の両端を辺に沿って動かし、"+["右上","左下","右下"][c.round]+"の角を切り落とそう。残る板の質量は "+goal+" ± 0.8 g。重心を左から "+pivot+" ± 0.015 cm の支持範囲に収めよう。",
      hint:"二つの密度から板全体の質量と水平方向の質量モーメントを求める。三角形の質量は直角を挟む二辺の積の半分に厚さと密度を掛けた値。重心は縦の辺から横の辺の長さの三分の一の位置にある。残る板の質量モーメントを質量で割ると新しい重心が分かる。",
      axes:[axis("横の辺の切り込み",22,1,k=>u(dist(k),"cm")),axis("縦の辺の切り込み",30,3,k=>u(dist(k),"cm"))],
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
          "同じ質量を除くなら、細長くて縦に高い切片ほど元の重心から遠く、重心まわりのモーメントの変化が大きい。":
          !near(m,goal,.8)?(m>goal?"残る板が重すぎる。切る面積を広げよう。":"残る板が軽すぎる。切る面積を狭めよう。"):
          "質量は近づいた。二辺の長さの積を保ちながら切片の形を変え、どちらに傾くか見よう。");
      }
    };
  },"二種類の岩石を同じ大きさの板にしてつなぐと、支点はどちらに寄る？ 角を切り落とすとどう動く？");

  kit.consequence.add("brownian-diffusion","扇形の窓で粒子を選別しよう",c=>{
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
      ask:"二つの動画で中心から粒子を各 1000 個放ち、それぞれ元の時間だけ待って調べる。中心の右にある遮蔽板と外周の羽根を動かそう。一軸の二乗平均平方根が小さい群、大きい群の順に、捕集数の期待値を "+target.join("、")+" 個にする。誤差はそれぞれ 3 個以内。",
      hint:"左図の点は分布のイメージ。右図の横軸は半径。二軸の変位は独立で、平均ゼロ、標準偏差 σ の正規分布に従う。半径 r より外にある割合は exp(−r²／2σ²)。内縁の外にある割合から外縁 5 μm より外の割合を引き、扇形が円周に占める割合を掛ける。両群の比から先に内縁を決めよう。",
      axes:[axis("遮蔽板の半径",20,0,k=>u(radius(k),"μm")),axis("羽根の開き角",27,1,k=>angle(k)+"°")],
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
          "羽根の角度は両群の捕集数の期待値を同じ割合で変える。中心を隠すと分布の狭い群の方が多くの割合を失う。":
          n.every((x,k)=>x>target[k])?"両群とも捕集数が多すぎる。開き角を小さくして比を見よう。":
          n.every((x,k)=>x<target[k])?"両群とも少なすぎる。羽根を開き、それでも足りなければ遮蔽板を小さくしよう。":
          ratio>0?"分布の狭い群の割合が高すぎる。中央の遮蔽板を大きくしよう。":"分布の狭い群の割合が低すぎる。中央の遮蔽板を小さくしよう。");
      }
    };
  },"大きく広がったのはどちらの群？ 中央を板で隠すと、両群で遮られる割合は同じだろうか？");

  kit.consequence.add("standing-wave","二本の弦を同じ閃光で撮ろう",c=>{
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
      ask:"二本の弦の最初の腹を観察する。どちらも最高点から始まる。円盤は一回転だけで、穴 0 から "+step+" ms ごとに次の穴が来る。線を引くか順にタップして二つの穴を選ぼう。同じ明るさの二回の閃光で、低周波、高周波の弦の平均変位をそれぞれ "+goal.join("%、")+"% にする。各誤差は 2 ポイント以内。",
      hint:"腹の変位は振幅の 100 cos(2πft)%。上向きが正。測った各振動数を使い、時間は秒に直す。二回の値を符号込みで平均しよう。金色の線の中点の輪が平均の高さ、白い破線が目標。穴を選ぶ順序は自由。",
      axes:[axis("閃光の穴 A",15,0,label),axis("閃光の穴 B",15,1,label)],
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
        if(a[0]===a[1])return liveResult(false,live(a),"別々の穴を選ぼう。");
        const q=sample(a),match=q.map((x,n)=>near(x,goal[n],2)),ok=match.every(Boolean);
        return liveResult(ok,q.map((v,k)=>sign(v,digits(v,goal[k],2,2))+"%").join(" / "),ok?
          "同じ時刻に光っても、それぞれの弦の位相は異なる。像の重心は二回の変位の向きにも左右される。":
          match.some(Boolean)?"一方の弦だけが合っている。もう一方の曲線で高さを補い合う二点を探し、最初の弦でも確かめよう。":
          "両方の曲線の金色の二点を見よう。軸を挟んでいれば平均するときに一部が打ち消し合う。");
      }
    };
  },"写真に写った弦は振動数が違う。同じ時刻に二回光を当てると、二本の像は同じ側に寄るだろうか？");

  kit.consequence.add("reflection-boundary","二つの反射波を継ぎ目で合わせよう",c=>{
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
      ask:"つないだ弦の全長は 1 m。符号付きの反射波の値が小さい方を左から、大きい方を右から送る。右側の波の速さは "+right+" m/s。上段をタップして左側の材質を選び、継ぎ目を動かして到着時刻の差を 0.5 ms 以内にしよう。同時に届くとしたときの継ぎ目の変位は "+sign(target)+" ± 0.08 cm。",
      hint:"白い短線は同時に届いたときの変位の目標。Δt は左の到着時刻から右を引く。各区間の時間は長さを波の速さで割る。張力が同じなら、同時に届いたときの変位は 2(a／v左＋b／v右) ÷ (1／v左＋1／v右)。a、b は符号付きの測定値。波の速さを比べ、距離を配分して継ぎ目を決めよう。",
      axes:[axis("左側の波の速さ",7,7,i=>u(speeds[i],"m/s")),axis("左端から継ぎ目まで",90,4,j=>u(x(j),"cm"))],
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
          "継ぎ目の位置で変わるのは到着時刻だけ。同時に届いたときの変位は、両端の振幅の符号と波の速さの比で決まる。":
          !near(h,target,.08)?"同時に届いたときの変位が違う。左側の波が遅いほど左の符号付き変位の影響が大きい。":
          d>0?"左からの波が遅れている。継ぎ目を左へ動かして左側を短くしよう。":"右からの波が遅れている。継ぎ目を右へ動かして右側を短くしよう。");
      }
    };
  },"戻ってきた二つのパルスはそれぞれ山か谷か？ 符号を保ち、材質の異なる弦の両側から同じ継ぎ目に送ろう。");

  kit.consequence.add("sound-vacuum","振動センサーで二つの音の経路を分けよう",c=>{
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
      ask:"合計値の小さい覆いを A、大きい方を B とする。各覆いで水平な空気の振動と鉛直な台の振動を一軸センサーに伝える。両者は無相関。二枚の向きを変え、両方の測定値の和を元の圧力で "+goal[0]+" 目盛、真空で "+goal[1]+" 目盛にしよう。誤差は各 0.15 目盛以内。",
      hint:"各覆いの合計値から図の台の値を引くと空気の成分が分かる。センサーが水平となす角を θ とすると、空気の成分は元の cos²θ 倍、台の成分は sin²θ 倍になる。真空では空気の成分だけが消える。残したい空気の成分を先に求めよう。",
      axes:[axis("A の仰角",30,1,k=>angle(k)+"°"),axis("B の仰角",30,1,k=>angle(k)+"°")],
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
          "空気を抜いても台から振動が伝わる。元の圧力で両方を足した値だけでは、経路ごとの寄与は分からない。":
          !near(q[1],goal[1],.15)?(q[1]>goal[1]?"真空で強すぎる。台からの信号が大きい方を水平に近づけよう。":"真空で弱すぎる。センサーを鉛直に近づけよう。"):
          "台の合計は合っている。その値を保ち、一方を上げてもう一方を下げ、各覆いの空気の寄与がどう変わるか比べよう。");
      }
    };
  },"空気を抜いても、元の合計値が大きい方が必ず大きいまま？ まず各覆いで台からの振動がどれほどあるか見よう。");

  kit.consequence.add("dispersion","くさび形ガラスの干渉縞の交点を探そう",c=>{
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
      ask:"屈折角の小さい方を A、大きい方を B とする。二つの干渉計に共通の位置決め板でプローブを動かし、"+["A は明、B は暗","A、B ともに明","A は暗、B は明"][c.round]+"にしよう。明は最大の 95% 以上、暗は 5% 以下。条件を満たす位置のうち、中央の赤い十字までの距離が最短距離を 1 mm より多く超えないようにする。",
      hint:"各屈折率は n＝sin 45°／sin 屈折角。左下を原点とする x、y（mm）で厚さは 0.70＋0.010x と 0.62＋0.006x＋0.012y（μm）。光は垂直に往復し、同じ振幅で同位相の参照光と干渉する。強度比は cos²(2πnt/λ)。λ はそれぞれ元の波長を使おう。",
      axes:[axis("右への移動",50,1,i=>u(i,"mm")),axis("上への移動",32,1,j=>u(j,"mm"))],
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
          "厚さが増す向きは異なる。縦縞は何本もの斜めの縞と交わる。条件を満たす交点で中央に最も近いものなら移動が少ない。":
          fits(a)?"明暗は合った。赤い十字にもっと近い別の交点を探そう。":
          !near(x,100*desired[0],5)?"まず A の縦縞を見よう。実線は明線、破線は暗線の中心。":
          "横の位置を保ち、上下に動かして B の斜めの縞に合わせよう。実線は明、破線は暗。");
      }
    };
  },"二つの屈折角からガラス内の波長を求められる？ 厚さが徐々に変わると、明暗の交代が速いのはどちらの光？");

  kit.consequence.add("rgb-color-mixing","色の境界で二本の走査線を調整しよう",c=>{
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
      ask:"グレースケールで明るい方の色板を下に置き、もう一方を上に置く。境界の中心を上下に動かし、右端を引いて回そう。縦に並んだ各センサーは上から下まで均等に測る。左、右の平均輝度を順に "+target.join("%、")+"% にする。誤差は各 "+tolerance+" ポイント以内。",
      hint:"目標から暗い板の輝度を引き、両測定値の差で割ると、明るい板の割合が求まる。両センサーは中心から板の高さの 40% ずつ離れている。右では明るい部分の高さが中心より 40 tan θ ポイント増え、左では同じだけ減る。",
      axes:[axis("中心での境界の高さ",20,1,k=>h(k)+"%"),axis("境界の傾き",30,15,k=>sign(slope(k))+"°")],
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
          "中心を上下すると両方の平均が変わる。境界を回すと、一方で増えた明るい面積が他方で減る分と釣り合う。":
          !near(p[0]+p[1],target[0]+target[1],2*tolerance)?"二つの値の和が合わない。まず境界の中心を動かそう。線形輝度と三色の値の和は別の量だ。":
          "平均は近づいた。中心を保ち、傾きを変えて左右の輝度差を調整しよう。");
      }
    };
  },"グレースケールで明るいのはどちらの色板？ 一本の走査線に両方を入れると、輝度からそれぞれの割合を求められる？");

  kit.consequence.add("lens-focal-measurement","偏心レンズで光点を合わせよう",c=>{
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
      ask:"半径 2 mm の平行光をまず短焦点レンズに通し、その 40 cm 後方にスクリーンを置く。長焦点レンズの中心をつかみ、光軸に沿って、または上下に動かそう。光点の中心の高さを "+sign(center)+" ± 0.12 mm、半径を "+radius+" ± 0.10 mm にする。上向きが正。",
      hint:"上下の縁の光線を追跡しよう。高さは mm、光軸方向は cm を使う。薄いレンズを通るたび、傾きから（光線の高さ−レンズの中心の高さ）÷ そのレンズの焦点距離を引く。ある距離進むと、高さに現在の傾きと距離の積が加わる。",
      axes:[axis("レンズの間隔",56,2,k=>u(d(k),"cm")),axis("後のレンズの中心高",10,0,k=>u(height(k),"mm"))],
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
          "後のレンズを上下に動かすと、全光線の傾きが同じだけ変わる。光点は大きさを保って平行移動する。半径を変えるにはレンズの間隔を変える。":
          !near(r,radius,.1)?"まず後のレンズを光軸に沿って動かし、スクリーン上の上下の光線の間隔を右の金線の長さに近づけよう。":
          q>center?"半径は近づいたが光点が高すぎる。間隔を保ち、後のレンズを下げよう。":"半径は近づいたが光点が低すぎる。間隔を保ち、後のレンズを上げよう。");
      }
    };
  },"焦点距離の異なるレンズを平行光の中に二枚置く。後のレンズをどの向きに動かすと、大きさを変えずに光点の位置だけを動かせる？");
})(window.ProbeLab);
