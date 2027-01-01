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

  kit.consequence.add("pendulum","2 本の振り子で描こう",c=>{
    const periods=pair(c),[sec,sx,sy]=[[.62,3,-3],[.86,-3.25,2],[1.76,4,3.75]][c.round];
    const x=i=>(i-20)/4,at=(s,k,t)=>s*Math.cos(tau*sec*t/periods[k]);
    const goal=[sx,sy].map((s,k)=>val(at(s,k,1),1));
    const spot=(a,t)=>a.map((v,k)=>at(x(v),k,t));
    const map=([h,v])=>[356+h*19.6,120-v*19.6];
    const live=a=>"("+a.map(x).join(", ")+") cm";
    const target="("+goal.join(", ")+") cm";
    return {
      ask:"周期 "+periods.join("、")+" s の振り子でペンを動かす。短い方が右向き、長い方が上向きの座標を決める。右の図で書き出しの点を動かし、両方を静かに同時に放す。 "+sec+" s 後にペン先が "+target+" から 0.15 cm 以内に来るようにしよう。",
      hint:"振れ角は小さいとする。各軸の位置は初めのずれに cos(2πt／周期) を掛けたもの。何周期たったかから、始点と的が中心の同じ側か考えよう。",
      axes:[axis("短い振り子の始点",40,20,k=>u(x(k),"cm")),axis("長い振り子の始点",40,20,k=>u(x(k),"cm"))],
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
          "同時に放しても、折り返す時刻は違う。二つの周期でペンの軌跡が決まる。":
          q[axis]*goal[axis]<0?(axis?"上下が逆だ。長い振り子は何回中央を通ったかな。":"左右が逆だ。短い振り子は何回中央を通ったかな。"):
          axis?"上下のずれが大きい。長い振り子は今、初めのずれの何割の位置にいるかな。":"左右のずれが大きい。短い振り子の周期で横の位置を確かめよう。");
      }
    };
  });

  kit.consequence.add("damped-oscillation","ブレーキでランプを光らせる",c=>{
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
      ask:"ブレーキをかけるときの振動エネルギーは 160 mJ。減った分をすべてランプに送る。接点を動かして初期角を決め、歯車で 1 回転の時間を選ぶ。時計回りの右半分で青、左半分で白が光る。2 秒後と 6 秒後に青が受け取った累計を順に "+demands.join("、")+" mJ にしよう。許容差は各 1.5 mJ。",
      hint:"1 秒ごとの振幅の包絡線の比を小数第 2 位まで求め、2 乗すると 1 秒で残るエネルギーの割合になる。真上を 0° として右半分を通る時間帯を調べ、各区間の初めと終わりの残量の差を取ろう。",
      axes:[axis("接点の初期角",71,36,i=>i*5+"°"),choice("1 回転の時間",gears,2)],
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
          "同じ半周でも、早い時間帯ほど回収できる量が多い。回転の速さで、その後に電流が流れる時間帯も変わる。":
          Math.abs(difference[0])>1.5?(difference[0]>0?"初めの 2 秒で青に流れすぎた。初めの通電を短くするか、遅らせてみよう。":"初めに青が受け取る量が少ない。接点が早めに右半分に入るか、長くとどまるようにしよう。"):
          "初めの 2 秒は合っている。その後の通電を歯車で変えてから、初期角を調整しよう。");
      }
    };
  });

  kit.consequence.add("resonance-phase-lag","両方にブレーキが効くパルス",c=>{
    // A weak test pulse records the sign of work without changing the
    // underlying sinusoid. x = A cos(wt + phase - lag).
    const lag=pair(c),f=c.rows.map(r=>r.x),phase=[0,45,135][c.round],dir=c.round===2?-1:1;
    const angle=(k,i)=>(1.8*f[k]*i+phase-lag[k])*rad;
    const braking=i=>f.every((_,k)=>dir*Math.sin(angle(k,i))>=-1e-10);
    const safe=points(80,k=>k).filter(braking);
    const left=safe[0],right=safe.at(-1),X=i=>82+4.65*i,Y=(k,i)=>68+93*k-31*Math.cos(angle(k,i));
    const live=([i,j])=>u(i*5,"ms")+" → "+u(j*5,"ms")+" · "+u(Math.max(j-i,0)*5,"ms");
    const direction=dir>0?"右へ":"左へ";
    return {
      ask:"駆動力の余弦の初期位相は "+phase+"°。二つの振動子に同じ弱い力を"+direction+"加え、正の仕事をする瞬間がないようにする。上の軌跡で始点、下で終点を動かし、0～400 ms 内で連続して減速できる最長の区間を探そう。1 目盛りは 5 ms。最長より 5 ms 短くてもよい。",
      hint:"グラフの上向きが右向きの変位。外力の位相から実測した遅れを引く。右向きの力なら両方が下り坂のときに減速し、左向きなら逆になる。弱い力が軌跡に及ぼす影響は無視する。",
      axes:[axis("通電開始",80,2,k=>u(5*k,"ms")),axis("通電終了",80,77,k=>u(5*k,"ms"))],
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
          "折り返す時刻は同じではない。共通の区間の始まりと終わりは別々の振動子で決まる。":
          i>=j?"オンとオフが逆だ。始点の右側に区間を取ろう。":
          i<left?"始めるのが早い。まだ力の向きに動いている振動子がある。":
          j>right?"終わるのが遅い。一方が折り返し、力がエネルギーを与え始めた。":
          "この間はずっと減速している。両端をどの折り返し点まで広げられるかな。");
      }
    };
  });

  kit.consequence.add("spring-measure-k","ばねで飛ばす球の着地点と最高点",c=>{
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
      ask:"元のばねで 25 g の球を飛ばす。弾性エネルギーはすべて射出口で運動エネルギーになる。後ろの栓を動かし、向きを変えて筒に沿ってばねを縮める。元の高さに戻るまでの飛距離を "+range+" ± 2 cm、最高点までの上昇量を "+top+" ± 1.5 cm にしよう。g＝9.8 m/s² とする。",
      hint:"おもりの質量差に g を掛け、伸びの差で割ると k。初速はばねを縮めた長さに √(k／球の質量) を掛けた値。水平方向は等速で、飛行時間は初速の鉛直成分の 2 倍を g で割った値になる。",
      axes:[axis("仰角",20,6,i=>deg(i)+"°"),axis("ばねの縮み",28,3,j=>u(load(j),"cm"))],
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
          "着地点が近くても最高点は違うことがある。最高点の高さからも射出角が絞れる。":
          !land?(x<range?"届かなかった。2 回の読みの差を取るとき、目盛りのゼロのずれを消せたかな。":"飛びすぎた。ばねの縮みを減らすか、角度を 45° から離そう。"):
          y>top?"着地点は合っている。もっと低い軌道を試そう。":"着地点は合っているが、最高点が低い。筒を上に向けてから縮みを調整しよう。");
      }
    };
  });

  kit.consequence.add("bernoulli","二つの流速で使える染料注入器",c=>{
    const pressure=pair(c),spec=[[9,15],[22,25],[39,10]][c.round];
    const height=i=>12+2*i,area=j=>(j+5)/20;
    // With A in mm² and Δp in kPa, A sqrt(2 Δp) is mL/s for water.
    const flow=([i,j])=>pressure.map(p=>area(j)*Math.sqrt(2*(.1*height(i)-p)));
    const target=flow(spec).map(q=>val(q,2));
    const Y=i=>201-4*i,X=j=>284+5*j,live=([i,j])=>u(height(i),"cm")+" · "+u(area(j),"mm²");
    return {
      ask:"入口の流速は元の "+c.rows.map(r=>r.x).join("、")+" m/s の 2 通り。開放した染料タンクを上下し、枝管の絞りを動かして、注入量を順に "+target.join("、")+" mL/s にしよう。許容差は各 0.1 mL/s。染料は水と同じ性質で g＝10 m/s² とし、損失と注入が主流に及ぼす影響は無視する。",
      hint:"液面がのど部より 10 cm 高いごとに 1 kPa が加わる。のど部のゲージ圧を引くと染料を押す圧力差になる。圧力差を kPa、開口面積を mm² で表すと、面積に √(2 × 圧力差) を掛けた値が毎秒の mL 数。",
      axes:[axis("タンクの液面高",44,1,i=>u(height(i),"cm")),axis("絞りの開口面積",35,0,j=>u(area(j),"mm²"))],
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
          "液面を高くすると二つの圧力差に同じ量が加わる。絞りを広げると二つの流量が同じ倍率で増える。":
          Math.sign(error[0])===Math.sign(error[1])?(error[0]>0?"どちらも多すぎる。絞りを狭めたとき、比も変わるか見よう。":"どちらも少なすぎる。絞りを広げたとき、比も変わるか見よう。"):
          error[0]>error[1]?"低速時の割合が大きすぎる。液面を下げ、のど部の圧力の違いが目立つようにしよう。":"低速時の割合が小さすぎる。液面を上げて、流量の比を 1 に近づけよう。");
      }
    };
  });

  kit.consequence.add("thermo1","気体がした仕事で氷を溶かす",c=>{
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
      ask:"同じ気体を 1000 組用意し、それぞれに A、C を行う。吸熱量は順に 90、10 J。仕事はすべて断熱容器の氷をかき混ぜるのに使う。冷凍棚の各段に棒状の氷がある。刃の高さで温度を選び、切る位置で質量を決めよう。A の後の氷は "+ice+" ± 1 g、C の後の水温は "+water+" ± 0.8°C。",
      hint:"各段階の仕事は吸熱量から実測した内部エネルギーの変化を引いた値。氷が 0°C に上がり、溶けてから水温が上がる。氷と水の比熱は順に 2.1、4.2 J/(g·K)、融解熱は 334 J/g。",
      axes:[axis("切り取る氷の質量",45,6,k=>u(mass(k),"g")),axis("氷の初めの温度",28,3,j=>u(temp(j),"°C"))],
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
          "氷と水が一緒にある間は温度が変わらなくても、かき混ぜる仕事で内部エネルギーは増える。残った氷の量で、次に温度を上げる余力が決まる。":
          !near(left,ice,1)?(left>ice?"最初に氷が残りすぎた。少なく切るか、初めの温度を上げよう。":"最初に溶けすぎた。多く切るか、もっと冷たい棚を選ぼう。"):
          T>water?"残った氷はほぼ合っているが、水温が高い。もう少し多く取り、初めの温度を上げてみよう。":"残った氷はほぼ合っているが、水温が低い。もう少し少なく取り、初めの温度を下げてみよう。");
      }
    };
  });

  kit.consequence.add("thermal-expansion","熱で入るスイッチ",c=>{
    const [a,b]=c.rows,perK=(a.ys[0]-b.ys[0])/(b.x-a.x);
    const [low,high,pivot,start]=[[12.5,17.5,50,6],[12.5,20,60,4.5],[25,30,75,6]][c.round];
    const left=i=>40+2.5*i,gap=j=>j/2,gain=i=>(150-left(i))/left(i);
    const rise=(i,T)=>T*perK*gain(i),over=val((high-low)*perK*gain((pivot-40)/2.5));
    const X=i=>52+2.2*left(i),Y=v=>79+7.6*v;
    const live=([i,j])=>u(left(i),"mm")+" / "+u(150-left(i),"mm")+" · "+u(gap(j),"mm");
    return {
      ask:"2 本の梁の伸びの合計で長さ 150 mm のてこの左端を押し上げる。支点と右端の板ばねを動かそう。温度上昇が "+low+" K で右端がちょうど触れ、 "+high+" K でさらに "+over+" mm 押し込むようにする。位置の許容差は各 0.18 mm。",
      hint:"すき間の幅の変化を温度差で割ると、1 度当たりの伸びが分かる。右端の動きは左端の動きに右腕と左腕の長さの比を掛けた値。動きの差を調べてからすき間を決めよう。",
      axes:[axis("左腕の長さ",32,28,k=>u(left(k),"mm")),axis("板ばねのすき間",28,2,k=>u(gap(k),"mm"))],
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
          "支点で 1 度当たりの動きが変わる。板ばねの高さはスイッチが入る温度だけを変える。":
          Math.abs(last-first-over)>.36?(last-first>over?"動きの差が大きすぎる。右腕を短くしよう。":"動きの差が小さすぎる。右腕を長くしてみよう。"):
          first+last>over?"右端が押し込みすぎている。板ばねを下げよう。":"右端の押し込みが足りない。板ばねを上げよう。");
      }
    };
  });

  kit.consequence.add("surface-tension","インクを送る管は何本必要か",c=>{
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
      ask:"2 種類の垂直な毛細管で印刷ヘッドを作る。インクは水と同じ性質で、管内の液柱を全部転写する。外周で細い管、内周で太い管を開き、 "+target+" ± 1 μL を取ろう。穴の総面積は "+limit+" mm² 以下。使う管の本数を最小にしよう。",
      hint:"インク量は断面積と実測した液柱の高さの積。1 mm³ は 1 μL。太い管 1 本と細い管 3 本では、液量と総面積がどう違うかな。",
      axes:[axis("細い管の本数",14,1),axis("太い管の本数",10,1)],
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
          "管の直径が 3 倍になると断面積は 9 倍、液柱は約 3 分の 1。太い管なら本数を、細い管なら面積を節約できる。":
          !near(volume,target,1)?(volume<target?"インクが足りない。太い管の液面は低くても、入る量は多い。":"インクが多すぎる。太い管と細い管に分けて液柱の体積を求めよう。"):
          total>limit?"インク量は合った。総面積を減らすには細い管をもっと使おう。":"まだ面積に余裕がある。細い管を何本か太い管 1 本に替えてみよう。");
      }
    };
  });

  kit.consequence.add("u-tube-manometer","圧力差が逆でもあふれない連通容器",c=>{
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
      ask:"左槽の断面積は 4 cm²、両槽の高さは 100 mm。左のゲージ圧を "+pressure.join("、")+" Pa とし、右は大気に開く。右の水面の角を動かして断面積と初めの水位を変えよう。両方の条件で水面が 1～99 mm に収まり、初めの水位が最も高くなるようにする。",
      hint:"元の同じ太さの管では、上昇量は液面差の半分。液面差は圧力差に比例する。断面積が違っても上下する水の体積は等しい。負圧なら左の水位が上がる。",
      axes:[axis("右槽の断面積",32,2,i=>u(bore(i),"cm²")),axis("初めの水位",30,3,j=>u(start(j),"mm"))],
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
          "右の断面積で上下の配分は変わるが、同じ圧力差による液面差は変わらない。両方向に余裕ができた。":
          Math.min(...positive,...negative)<1?"片側の水が底をつく。初めの水位を上げるか、水面が下がる方の断面積を広げよう。":
          positive[1]>99&&negative[0]>99?"どちらも水位が高すぎる。まず水を減らそう。":
          positive[1]>99?"正圧のとき右が上がりすぎる。右の槽を広げてみよう。":
          negative[0]>99?"負圧のとき左が上がりすぎる。右の槽を狭めてみよう。":"どちらも安全。断面積を調整すると初めの水位をもっと高くできる。");
      }
    };
  });

  kit.consequence.add("newton-cooling","風洞で 2 杯のお茶を冷やす",c=>{
    const tea=pair(c),room=22,q=val((tea[1]-room)/(tea[0]-room),3);
    const selected=[[6,10],[24,18],[13,30]][c.round];
    const share=i=>(4+i)/40,duration=j=>4+j/2;
    const temperatures=([i,j],t=1)=>tea.map((v,k)=>room+(v-room)*q**(duration(j)*t*(k?1-share(i):share(i))));
    const target=temperatures(selected).map(v=>val(v,1));
    const X=i=>56+200*share(i),roller=j=>polar(363,127,83,(125+6.5*j)*rad);
    const live=([i,j])=>"A "+val(100*share(i),1)+"% · B "+val(100*(1-share(i)),1)+"% · "+u(duration(j),"min");
    return {
      ask:"実測した二つの温度から、2 杯のお茶を同時に 22°C の風洞に入れる。断熱帯で 1 杯分の露出面積を分け、送り車を回して時間を決めよう。出口の A、B の温度を順に "+target.join("、")+"°C にする。許容差は各 0.15°C。",
      hint:"2 回の測定値から 22°C を引き、差の比を小数第 3 位まで求めると、全面を出して 1 分後に残る温度差の割合になる。冷却定数は露出割合に比例する。4 割を 10 分出すと全面を 4 分出すのと同じ。",
      axes:[axis("A の露出割合",32,1,i=>val(100*share(i),1)+"%"),axis("通過時間",40,1,j=>u(duration(j),"min"))],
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
          "共通の時間で全体の冷却の程度が決まる。断熱帯を動かすと、一方は速く、他方は遅く冷える。":
          d.every(x=>x>0)?"どちらも温かすぎる。通過時間を長くしよう。":
          d.every(x=>x<0)?"どちらも冷たすぎる。通過時間を短くしよう。":
          d[0]>d[1]?"A の方が温かすぎる。A をもっと出し、同じだけ B を覆おう。":"B の方が温かすぎる。B の露出面積を増やそう。");
      }
    };
  });

  kit.consequence.add("wave-types","走査写真を巻き戻す",c=>{
    const [a,b]=c.rows,wavelength=2*(b.x-a.x),amp=(a.ys[0]-b.ys[0])/2;
    const wanted=[[4,14],[12,1],[9,29]][c.round];
    const stamp=([i,j],s)=>(i+(20+j-i)*s)/10;
    const trace=(q,s)=>amp*Math.sin(tau*(4*s-2*stamp(q,s))/wavelength);
    const residual=q=>Math.max(...points(40,(_,s)=>Math.abs(trace(q,s)-trace(wanted,s))));
    const X=s=>36+189*s,Y=t=>22+39*t;
    const ends=q=>[0,1].map(s=>val(trace(q,s),2)).join(" / ")+" cm";
    const live=q=>u(stamp(q,0),"s")+" → "+u(stamp(q,1),"s")+" · 現在の左右 "+ends(q);
    return {
      ask:"写真の山と谷は同じ瞬間のもの。ひもの波は右へ毎秒 2 m 進む。カメラは左から右へ 4 m を等速で走査する。左図の両端で記録時刻を動かし、右図の破線を再現しよう。破線の左端と右端の高さは順に "+ends(wanted)+"。10 cm ごとに比べ、高さの許容差は各 0.4 cm。",
      hint:"山から隣の谷までは半波長。時空図の金色の線はカメラ、斜めの帯は波を示す。位置 x を走査するときは、初めの波形の x−2t を読む。山の前か後かで写真は変わる。破線の 0、1、2、3、4 m での高さは順に約 "+points(4,(_,s)=>val(trace(wanted,s),1)).join("、")+" cm。",
      axes:[axis("左端の時刻",20,20,k=>u(k/10,"s")),axis("右端の時刻",30,0,k=>u(2+k/10,"s"))],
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
          "走査カメラは場所ごとに違う時刻を記録する。波より遅く動くと、写真の山と谷の順が逆になることもある。":
          near(stamp(a,1),stamp(a,0))?"両端を同時に記録した。左から右へ走査しよう。":
          Math.abs(trace(a,0)-trace(wanted,0))>.4?"左端の高さが違う。記録したときにひもの点が上がる途中か下がる途中か見よう。":
          "初めは近いが、その後ずれている。金色の線が斜めの帯と平行なら、同じ位相を撮り続ける。");
      }
    };
  });

  kit.consequence.add("resonance-tube","2 本のオルガン管の紙テープ",c=>{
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
      ask:"両方の管の基本振動数は "+base[0]+" Hz。直交する二本の紙テープは 25.5 m/s で進み、穴が通るたびに空気を吹き込む。金色のパンチで両方の穴の間隔を調整しよう。横の青い穴と縦の緑の穴は別々にも動かせる。右図に圧力の波が現れたら共鳴だ。両方を共鳴させ、振動数の和を "+total+" Hz、差は "+apart+" Hz。",
      hint:"1 秒に通る穴の数はテープの速さを穴の間隔で割った値。開管は基本振動数の正の整数倍、片側だけ閉じた管は奇数倍だけ。和と差から二つの音を求めて割り当てよう。",
      axes:[axis("開管の穴の間隔",27,24,k=>u(pitch(k),"mm")),axis("閉管の穴の間隔",27,3,k=>u(pitch(k),"mm"))],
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
          "基本振動数は同じでも、使える倍音は違う。閉管の閉じた端は圧力の腹、開いた端は圧力の節になる。":
          !open?"横のテープが開管の基本振動数の整数倍になっていない。穴の間隔を短くすると振動数は上がる。":
          !closed?"縦のテープで閉管を共鳴させよう。閉じた端があるので奇数倍しか使えない。":
          "両方が共鳴した。目標の和と差から各管の音を確かめよう。");
      }
    };
  });

  kit.consequence.add("air-column-resonance","二つの共鳴点は同じだけ動くか",c=>{
    const [first,second]=c.rows,setting=[[6,7],[17,19],[11,39]][c.round];
    const aperture=i=>.5+i/10,thermal=j=>271+2*j;
    // Fixed fork. In the same gas, λ scales as sqrt(T). For a single
    // unflanged mouth the idealized end correction is a constant 0.6 r.
    const peaks=([i,j])=>[first.x,second.x].map(x=>x*Math.sqrt(thermal(j)/289)-.6*aperture(i));
    const aim=peaks(setting).map(x=>val(x,2));
    const rad=i=>22+4.4*i,Y=j=>207-4*j;
    const live=([i,j])=>"r = "+u(aperture(i),"cm")+" · "+u(thermal(j),"K");
    return {
      ask:"元の二つの共鳴点は 289 K で開口端補正を無視したもの。同じ気体、同じ音叉で補正が必要な管に替える。管口の右端と温度計を動かし、最初の二つの共鳴長を "+aim.join("、")+" cm にしよう。許容差は各 0.08 cm。",
      hint:"同じ振動数なら、理想的な共鳴長はどちらも絶対温度に応じて √(T／289) 倍になる。開口端補正で有効長は半径の 0.6 倍だけ増す。共鳴長の差から温度を求め、次に二つが一緒に動いた分を見よう。",
      axes:[axis("管口の半径",25,22,k=>u(aperture(k),"cm")),axis("気体の温度",44,1,k=>u(thermal(k),"K"))],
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
          "半径は二つの共鳴長を同じだけずらす。温度は波長を変えるので、二つの差も変える。":
          Math.abs(gap)>.16?(gap>0?"共鳴長の差が大きすぎる。まず気体を冷やそう。":"共鳴長の差が小さすぎる。まず気体を温めよう。"):
          x+y>aim[0]+aim[1]?"両方とも長すぎる。開口端補正を増やし、差も確認しよう。":"両方とも短すぎる。開口端補正を減らし、差も確認しよう。");
      }
    };
  });

  kit.consequence.add("echo-ultrasound","二つの反射音で小球を探す",c=>{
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
      ask:"64 cm 離れた二つの探触子が順に音を出す。同じ小球からの反射音がそれぞれ "+heard.join("、")+" ms 後に届いた。元の 2 回の測定から音速を cm/ms 単位の整数で求めよう。図の下側で小球を動かし、両方の時間のずれを各 0.06 ms 以内にしよう。",
      hint:"音速は板までの距離の差を 2 倍し、時間の差で割った値。往復時間の半分に音速を掛けると半径になる。各探触子が示すのは一つの円。近くの不感帯では反射音を拾えない。",
      axes:[axis("A から右へ",72,2,k=>u(k,"cm")),axis("下向きの距離",50,4,k=>u(k,"cm"))],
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
        const value=dt.map((x,k)=>x<dead?"不感帯":u(x,"ms",digits(x,heard[k],.06,3))).join(" / ");
        return liveResult(ok,value,ok?"反射音一つから分かるのは距離だけ。二つの円が交わる点のうち、探触子の下側という条件で鏡像の点を除ける。":
          dt.some(x=>x<dead)?"探触子に近すぎて、反射音が不感帯に入った。":
          errors.every(x=>x>0)?"両方とも遅れた。小球を少し上げてみよう。":
          errors.every(x=>x<0)?"両方とも早すぎる。小球をもっと下げよう。":
          errors[0]>0?"A から遠く、B に近すぎる。左へ動かそう。":"B から遠く、A に近すぎる。右へ動かそう。");
      }
    };
  });

  kit.consequence.add("string-harmonic-spectrum","拾音膜で振動を打ち消す",c=>{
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
      ask:"1/3 m の位置で点測定すると "+a.x+"、"+b.x+" Hz のどちらでも反応しなかった。短い膜の中心は初め、測定点にある。上の波形に沿って金色の左端を動かすと膜全体が移動する。下の波形に沿って緑の右端を引き、長さを調整しよう。弦からはみ出さないように。 "+reject+" Hz の等価振動長を 0.5 cm 以下、 "+listen+" Hz では実現できる最大値の 98% 以上にする。",
      hint:"弦は 1 m、基本振動数は 100 Hz。変位は sin(nπx) に従う。n は倍音の次数、x は m で表す。右の帯は正と負の面積を示し、同じ長さなら打ち消し合う。膜は正負の面積を足してから絶対値を取る。等価長は両端の cos(nπx) の差の絶対値に 100／(nπ) を掛けて求める。",
      axes:[axis("膜の左端",56,18,k=>k+"/60 m"),axis("送り出す膜の長さ",20,0,k=>(k+4)+"/60 m")],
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
          "正負の面積が打ち消し合えば、膜を節に置く必要はない。残す振動では同じ向きの面積ができるだけ加わるようにする。":
          a[0]+a[1]>56?"膜が弦をはみ出した。少し巻き戻すか、左端を左へ動かそう。":
          low>.5?"上の 2 色の面積がまだ違う。膜の両端で余弦が同じ値になるようにしよう。":
          "上は消えたが、下まで弱くなった。上の対称性を保ち、下の同じ向きの腹をもっと覆おう。");
      }
    };
  });

  kit.consequence.add("ripple-tank","造波器で波の出る側を切り替える",c=>{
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
      ask:"1 Hz の造波器の歯が境界面に沿って並ぶ。アームは時計回りに毎秒一回転する。二つ目のピンを動かそう。白いピンとの半径の差が歯の間隔で、回転角が歯ごとの遅れを決める。速い側での波と法線のなす角の正弦を "+sine+" ± 0.015 にしよう。隣同士の遅れをさらに "+extra+" ms 増やすと、遅い側だけに波が伝わるようにする。間隔は最大にしよう。",
      hint:"二つの入射角と正弦の値、遅い側の 12 cm/s から速い側の波の速さを 0.1 cm/s まで求めよう。白から金のピンまでの一周に対する割合が、歯ごとの遅れの秒数になる。正弦は波の速さに遅れの秒数を掛け、歯の間隔で割った値。切替後は速い側で 1 より大きく、遅い側で 1 より小さくなる。",
      axes:[axis("ピンの間隔",40,4,k=>u(spacing(k),"cm")),axis("隣同士の遅れ",44,3,k=>u(delay(k),"ms"))],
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
        return liveResult(ok,"初めの速い側 "+val(project(a),4)+" → 遅い側／速い側 "+val(slow,4)+" / "+val(fast,4),ok?
          "境界に沿って山が進む速さは、遅い側の波より速く、速い側の波より遅い。速い側には波が伝わらなくなった。":
          !normal(a)?(project(a)>sine?"初めの角度が大きすぎるか、波が伝わらない。遅れを減らすか間隔を広げよう。":"初めの角度が小さすぎる。遅れを増やすか間隔を狭めよう。"):
          slow>=1?"切り替え後に遅い側にも波が進めない。間隔を広げ、追加の遅れの影響を減らそう。":
          fast<=1?"切り替え後も速い側に波がある。追加の遅れの割合を大きくしよう。":"両方の条件に合った。遅れと間隔の比を保てば、もう少し間隔を広げられる。");
      }
    };
  });

  kit.consequence.add("snell","プリズムで光束の幅も変わる",c=>{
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
      ask:"可逆な二つの出射角からガラスの屈折率を小数第 2 位まで求める。光源とプリズムの右下を回そう。光が底面側に "+angle+" ± 0.75° 曲がり、光束の幅が "+ratio+" ± 0.04 倍になるようにする。幅は光に垂直に測る。",
      hint:"入射角 i でガラスに入り r に屈折する。第 2 面への入射角は q＝頂角 A−r、空気への出射角は e。偏角は i＋e−A。面を通るたびに、幅に出射角の余弦を掛けて入射角の余弦で割る。",
      axes:[axis("入射角",30,1,i=>incident(i)+"°"),axis("プリズムの頂角",19,16,j=>apex(j)+"°")],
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
          "2 回の屈折で幅も変わる。二つの面で角度が入れ替わるときだけ、幅の倍率がちょうど打ち消し合う。":
          p.e==null?"第 2 面で全反射した。頂角を小さくするか、入射角を大きくしよう。":
          !near(p.turn,angle,.75)?(p.turn>angle?"曲がりすぎた。まず頂角を小さくしよう。":"曲がり方が足りない。まず頂角を大きくしよう。"):
          p.width>ratio?"偏角は合ったが光束が広い。第 1 面への入射角を小さくして、頂角を微調整しよう。":"偏角は合ったが光束が狭い。第 1 面への入射角を大きくして、頂角を微調整しよう。");
      }
    };
  });

  kit.consequence.add("mirror","目に届く分だけ鏡を残す",c=>{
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
      ask:"高さ 2 mm の文字の中心を "+centre+" mm に置き、元の二つの物体距離で試す。目は鏡の手前 "+eye+" cm、高さ "+offset+" mm。右図の下と上の留め具を動かし、どちらでも文字全体が見えるようにしよう。鏡は最短より 1 目盛り長くてもよい。上向きを正とする。",
      hint:"実測倍率と物体距離の積で鏡の裏の虚像までの距離が分かる。文字の上下端の高さも同じ倍率で拡大し、目と各虚像の端を結ぼう。近軸近似では鏡の頂点での接平面との交点がすべて鏡に収まればよい。",
      axes:[axis("鏡の下端",44,0,k=>u(step(k),"mm")),axis("鏡の上端",44,44,k=>u(step(k),"mm"))],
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
          "光を反射する必要があるのは視線の通る部分。目を動かすと必要な部分も動く。":
          i>=j?"下の留め具を上の留め具より下に移そう。":
          i>first?"文字の下が切れた。目から鏡の裏の二つの虚像の下端に線を引こう。":
          j<last?"どちらかで文字の上が見えない。上端をもう少し上げよう。":"どちらでも全体が見えた。視線の通らない端を削ろう。");
      }
    };
  });

  kit.consequence.add("lens-displacement","光学台を望遠鏡に",c=>{
    const [p,q]=c.rows.map(r=>r.x),f=p*q/(p+q);
    // An afocal pair has d = f + g and signed angular gain -f/g.
    const target=[3,-4,6][c.round],eye=[-6,-4,-3,-2,2,3,4,6];
    const separation=i=>5+i/4,chosen=eye.indexOf(-f/target);
    const label=x=>(x>0?"+":"")+x+" cm",orientation=target>0?"正立":"倒立";
    const X=i=>44+16*separation(i),socket=j=>36+58*j;
    const live=([i,j])=>"d = "+u(separation(i),"cm")+" · f₂ = "+label(eye[j]);
    return {
      ask:"同じ凸レンズで "+p+"、"+q+" cm の両方にピントが合った。このレンズを対物レンズにし、下段で接眼レンズを選んで上の台を動かそう。遠くの物体が"+orientation+"像になり、角倍率の大きさが "+Math.abs(target)+" 倍で、平行光が平行なまま出るようにする。",
      hint:"ピントの合う 2 か所では物体距離と像距離が入れ替わる。逆数の和から対物レンズの焦点距離を求めよう。焦点が重なる間隔は符号付きの焦点距離の和。角倍率は対物の焦点距離に負号を付け、接眼の焦点距離で割った値。",
      axes:[axis("レンズ間隔",56,22,i=>u(separation(i),"cm")),choice("接眼の焦点距離",eye.map(label),7)],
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
          "焦点が重なり、光が再び平行に出た。接眼に凹レンズを使うと筒は短くなり正立像に、凸レンズを使うと倒立像になる。":
          gain*target<0?"像の向きが違う。焦点距離の符号が逆の接眼レンズを試そう。":
          !near(gain,target)?"レンズの種類は合った。接眼の焦点距離の絶対値が小さいほど倍率は大きい。":
          separation(i)<f+f2?"倍率の条件に合ったが、レンズが近すぎる。接眼レンズを外側に引こう。":"倍率の条件に合ったが、レンズが遠すぎる。二つの焦点を近づけよう。");
      }
    };
  });

  kit.consequence.add("grating","重なる光を 6 本の光路に分ける",c=>{
    // The calibrated pair is third order and second order respectively.
    // Powers are relative to ONE open path at the same wavelength.
    const orders=[3,2],lambda=c.rows.map((r,k)=>Math.round(2000*Math.sin(r.ys[0]*rad)/orders[k]));
    const step=[225,150,135][c.round],goal=[
      "赤を消し、青をできるだけ強くしよう。",
      "青を消し、赤をできるだけ強くしよう。",
      "両色の相対強度を等しく、できるだけ強くしよう。"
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
    const low=["遮光","透過"];
    return {
      ask:"重なる青の 3 次光と赤の 2 次光を、振幅の等しい 6 本の光路に分ける。隣の光路は "+step+" nm ずつ長い。左の六つのシャッターを切り替えよう。"+goal+"各色とも 1 本だけ開いたときの強度を 1 とする。",
      hint:"格子間隔 2000 nm に実測角の正弦を掛け、次数で割ると波長が求まる。整数 nm に丸めよう。矢印は 1 本ごとに 360° に光路差を掛けて波長で割った角度だけ回る。色ごとに足し、合成した矢印の長さを 2 乗すると相対強度になる。",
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
          W(392,h+55,(k?"赤":"青")+" × "+val(x*x+y*y,3),color,16);
        }
      },
      live:a=>"I₁ / I₂ = "+lamp(a),
      judge(a){
        const q=levels(a),ok=near(score(a),score(best));
        return liveResult(ok,lamp(a),ok?
          "同じ角度でも波長は違う。同じ光路差で、色によって位相差が変わる。":
          !eligible(q)?(c.round===2?"強度がまだ違う。右の二つの合成矢印の長さを比べよう。":"消したい色の合成矢印が残っている。矢印をつなぐと閉じた図形になる組み合わせを探そう。"):
          "条件は満たした。別の組み合わせで残したい光をもっと強くできないかな。");
      }
    };
  });

  kit.consequence.add("critical-angle","表面近くの蛍光層を照らす",c=>{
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
      ask:"500 nm の光に替え、両方の液体で全反射させる。左の光源を回し、右の蛍光層を上下しよう。界面の明るさを各 100% として、屈折率 "+liquid.join("、")+" で順に "+goal.join("%、")+"% にする。許容差は各 0.8 ポイント。",
      hint:"ガラスの屈折率 n＝液体の屈折率 m／sin 臨界角。小数第 2 位まで求めよう。全反射でもエバネッセント場が残る。表面から h nm での相対強度は exp(−4πh√((n sin i)²−m²)／500)。",
      axes:[axis("入射角",30,4,k=>angle(k)+"°"),axis("蛍光層の高さ",40,8,k=>u(height(k),"nm"))],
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
        return liveResult(ok,q.map(x=>x==null?"全反射せず":val(x,3)+"%").join(" / "),ok?
          "境界を通り抜ける光線がなくても、向こう側に光の場が残る。臨界角に近いほど遠くまで届く。":
          q.includes(null)?"入射角が両方の臨界角を超えていない。まず両方で全反射させよう。":
          q.every((v,k)=>v>goal[k])?"両方とも明るすぎる。蛍光層を上げ、表面から離そう。":
          q.every((v,k)=>v<goal[k])?"両方とも暗すぎる。まず蛍光層を表面に近づけよう。":"明るさの差が合わない。角度を変えてから高さを調整しよう。臨界角に近いと違いが目立つ。");
      }
    };
  });

  kit.consequence.add("fizeau-light-speed","回転鏡で時間差を光点の間隔に",c=>{
    // The two wheel readings measure fractions of one tooth pitch per round trip.
    const delay=val(c.rows.reduce((s,r)=>s+1e6*r.ys[0]/(720*r.x),0)/2,1);
    const radius=i=>5+i/2,chosen=[6,14,24][c.round];
    const omega=i=>2000/radius(i),shift=i=>[1,2].map(n=>1000*Math.tan(2*n*delay*1e-6*omega(i)));
    const [first,last]=shift(chosen),gap=val(last-first,1);
    const X=d=>24+4.6*d,Y=i=>18+4*i,belt=i=>[84+3*radius(i),Y(i)];
    const live=([i,j])=>"r = "+u(radius(i),"mm")+" · "+[j,val(j+gap)].join(" / ")+" mm";
    return {
      ask:"歯車の 2 回の測定から往復時間を求める。元の光路と 2 倍の光路の戻り光を同じ回転鏡で曲げる。円すい車のベルトを動かし、下の二つの検出器を一緒にずらそう。穴の間隔は "+gap+" mm。各光点を穴の中心から 0.8 mm 以内に合わせる。",
      hint:"歯のピッチ数を毎秒通る歯の数（720 歯 × 回転数）で割り、2 回の平均を 0.1 μs 単位に丸める。ベルトの速さ 2000 mm/s を半径で割ると鏡の角速度。光の偏角は往復中に鏡が回った角の 2 倍。焦点面のずれは 1000 mm に偏角の正接を掛けた値。",
      axes:[axis("ベルトの半径",30,28,i=>u(radius(i),"mm")),axis("第 1 の穴の位置",50,3,j=>u(j,"mm"))],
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
          "同じ鏡が速く回るほど、二つの光路の時間差が大きな光点の間隔に変わる。":
          b-a>gap+1.6?"光点が検出器より離れている。ベルトを太い側に移し、鏡の回転を遅くしよう。":
          b-a<gap-1.6?"光点が近すぎる。細い側に移すと、同じベルトの速さでも鏡は速く回る。":"間隔は近い。どちら向きにずれたか見て、台全体を動かすか鏡の速さを少し調整しよう。");
      }
    };
  });

  kit.consequence.add("camera-exposure","1 回の発光で 2 枚の明るさが変わる",c=>{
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
      ask:"同じ露光量だった二つの設定を使い、暗闇で同時にシャッターを開く。発光を示す長方形の左上を動かし、開始時刻と明るさの倍率を変えよう。長い方が閉じるまで光り続ける。短い方と長い方の相対露光量を順に "+target.join("、")+" にする。許容差は各 0.03。",
      hint:"各写真の元の露光量に、明るさの倍率と、シャッターを開けた時間のうち光が当たった割合を掛ける。左の色は両方、右の色は長い方だけが受け取る。まず明るさの比を考え、その後に絶対量を調整しよう。",
      axes:[axis("発光開始",30,2,k=>u(start(k),"ms")),axis("元の場面に対する明るさ",40,0,k=>"× "+val(power(k)))],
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
          "常に明るければ同じ露光量でも、フラッシュでは違いが出る。短い方で失う時間の割合が大きい。":
          e[0]===0?"短いシャッターが閉じた後に光っている。左端を早い方に移そう。":
          Math.abs(ratio-target[0]/target[1])>.03?(ratio>target[0]/target[1]?"短い方の割合が大きい。少し遅く光らせよう。":"短い方の割合が小さい。早めに光らせよう。"):
          "明るさの比はほぼ合った。元の露光量を比べ、長方形の高さを調整しよう。");
      }
    };
  });

  kit.consequence.add("fresnel-diffraction","二つの穴を囲む絞り",c=>{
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
      ask:"同じ大きさの円孔を二つにし、スクリーンまで "+distance+" m。左右どちらかの直角の測定爪をつかもう。左右で二つの穴の全幅を変え、上に押すと両方の穴が広がる。全幅を保てば二つの中心は近づく。穴は重ねず、全体で N ≤ 0.10 とする。縞の間隔が "+target+" ± 0.14 mm 以内にして、穴の総面積を最大にしよう。",
      hint:"二組の N とスクリーンまでの距離から波長を確かめよう。μm と m を使うと λL の単位は mm²。遠方の縞の間隔は λL を穴の中心間隔 d で割った値。N には両方の穴を囲む円の半径 d／2＋r、つまり中央から測定爪までの水平距離を使う。下図は単孔の包絡線を除いた遠方の予測だ。",
      axes:[axis("中心間距離",30,2,k=>u(d(k),"mm")),axis("穴の半径",18,17,k=>u(r(k),"mm"))],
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
          "二つの穴の外側の端で遠方界の条件が決まる。中心間距離が一定なら、大きい穴ほど明るいが、スクリーンまでの距離も必要になる。":
          2*r(j)>d(i)+1e-9?"穴が一つにつながった。二つの穴の式は使えない。":
          fresnel(i,j)>.1+1e-9?"外側の端が緑の線を越えた。片方の半径だけでは全体のフレネル数を小さく見積もってしまう。":
          !near(pitch(i),target,.14)?(pitch(i)>target?"縞の間隔が広い。二つの穴を離そう。":"縞が細かすぎる。穴の中心を近づけよう。"):
          "縞の間隔は合った。許容範囲内で中心を動かしながら、穴を大きくしてみよう。");
      }
    };
  });
})(window.ProbeLab);
