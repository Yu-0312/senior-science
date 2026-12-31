(function(kit){
  "use strict";
  const {register,axis,choice,rail,pad,handle,line}=kit.inquiry;
  const {L,A,C,R,P,W,S,wave,mint,gold,blue,red,violet,ink,dim,steel,bg}=kit.art.tools;
  const {clamp,snap,seq,n,text,deg,arc,pair,xy,scale,ticks,dial,cart}=kit.inquiryMech;
  const {abs,sin,cos,tan,sqrt,min,max,round,PI,hypot,atan2}=Math;

  register("uniform-accel","消えた連写写真",
    "偶数秒離れた二つの時刻を測ります。二枚の写真から中間時刻の台車の位置と進行方向を復元します。",c=>{
    const rows=pair(c.rows,(a,b)=>b.x>a.x&&(b.x-a.x)%2===0);
    if(!rows)return {need:"写真を一枚残し、2、4、6、8 秒のどれかだけ離れた時刻を撮ります。"};
    const [a,b]=rows,h=(b.x-a.x)/2,mid=a.x+h;
    const u=a.ys[0],v=b.ys[0],vertex=(u+v)/2+1.5*h*h,dir=1+Math.sign(v-u);
    const labels=["左へ","折り返し","右へ"],X=t=>55+38*t,Y=s=>205-7.45*s;
    const film=seq(8,i=>seq(48,j=>[X(i),Y(j/2),i,j])).flat();
    const lever=[[430,57],[430,122],[430,187]];
    return {
      keys:rows.map(r=>r.k),
      ask:"中央の台車を時刻と位置のグラフに戻し、右のレバーで方向を選びます。丸印は一瞬止まることを示します。",
      hint:"等加速度運動では中間時刻の速度は区間全体の平均速度です。前半と後半の変位の差は加速度と半区間の時間の二乗の積です。",
      axes:[scale("中間時刻",8,0,i=>i," s"),scale("台車の位置",48,20,i=>i/2," m"),choice("進行方向",labels,2)],
      grips:()=>[pad(0,1,film),rail(2,lever,gold)],
      draw([i,j,d],t){
        const x=X(i),y=Y(j/2),p=[X(a.x),Y(u)],q=[X(b.x),Y(v)];
        for(let k=0;k<=8;k++){
          L(X(k),28,X(k),205,steel,1,true);
          W(X(k),226,k,ink,17);
        }
        for(let k=0;k<=24;k+=6){L(53,Y(k),368,Y(k),steel,1.5);W(27,Y(k),k,dim,17);}
        W(382,23,"m",ink,18);W(386,217,"s",ink,18);
        L(55,27,55,205,dim);L(55,205,370,205,dim);
        L(...p,...q,violet,2,true);L(...p,x,y,mint,2);L(x,y,...q,mint,2);
        for(const [u,v] of [p,q]){cart(u,v,blue,26);C(u,v,4,blue);}
        L(x,y,x,205,mint,1.5,true);
        cart(x,y,mint,28);
        const pulse=t<.5?[p,[x,y]]:[[x,y],q],r=t<.5?2*t:2*t-1;
        if(t<1)C(...pulse[0].map((w,i)=>w+(pulse[1][i]-w)*r),4.5,ink);
        R(395,21,69,195,bg,steel,10);L(430,57,430,187,dim,3);
        for(let k=0;k<3;k++){
          const h=lever[k][1]-21,color=k===d?gold:dim;
          if(k===1)C(430,h,6,bg,color,2.5);else A(430-(k-1)*15,h,430+(k-1)*15,h,color,3);
          C(430,lever[k][1],5,steel,dim,1.5);
        }
      },
      live:([i,j,d])=>text("@0 秒の位置は @1 m、@2。",i,j/2,labels[d]),
      judge([i,j,d]){
        const f=j/2-u,g=v-j/2,change=(g-f)/(h*h);
        if(i!==mid)return {ok:false,note:text("台車を @0 s に置くと、前後の撮影間隔が異なります。",i)};
        if(j/2!==vertex)return {ok:false,note:text("前後の変位は @0、@1 m です。加速度 @2 m/s² は台車と一致しません。",f,g,n(change))};
        if(d!==dir)return {ok:false,note:text("位置は合っています。二枚の位置の差は @0 m です。時刻の順序と速度の向きを確かめます。",v-u)};
        return {ok:true,note:text("中間時刻の速度は @0 m/s です。前後の変位の変化からも −3 m/s² とわかります。",n((v-u)/(2*h)))};
      }
    };
  });

  register("freefall","通信の切れた着陸機の時計",
    "二つの落下距離で測ります。時間の正方形で距離の目盛りを校正し、同じ天体で 2.5 m 落ちる時間を予測します。",c=>{
    const rows=pair(c.rows,(a,b)=>b.x>a.x);
    if(!rows)return {need:"球を支える台を動かし、異なる二つの落下距離で時間を記録します。"};
    // Each displayed time has four significant digits. Compare candidate
    // clocks at the same precision. No hidden identifier enters this model.
    const possible=c.zs.map((g,i)=>i).filter(i=>rows.every(r=>
      Number(sqrt(2*r.x/c.zs[i]).toPrecision(4))===r.ys[0]));
    if(possible.length!==1)return {need:"別の距離も測り、両方の記録に合う天体を一つに絞ります。"};
    const K=i=>n(.5+i*.10),T=j=>n(.5+j*.02);
    const ref=rows.reduce((s,r)=>s+r.x/r.ys[0]**2,0)/2;
    const bar=line(50,27,204,276,204),clock=arc(75,382,109,70,140,400);
    return {
      keys:rows.map(r=>r.k),
      ask:"正方形の一辺が秒数です。下の換算尺で面積を二つの落下距離に合わせ、時計で 2.5 m の時間を予測します。",
      hint:"落下距離は時間の二乗に比例します。時間の二乗 1 s² あたりの距離は重力加速度の半分に相当します。",
      axes:[scale("時間の二乗あたりの距離",50,16,K," m/s²"),scale("予測する落下時間",75,0,T," s")],
      grips:()=>[rail(0,bar),rail(1,clock,gold)],
      draw([i,j],t){
        const k=K(i);
        rows.forEach((r,l)=>{
          const T2=r.ys[0]**2,s=31*r.ys[0],y=49+83*l;
          R(52-s/2,y-s/2,s,s,"#1b455a",blue,1);
          for(let u=1;u<=3;u++){
            L(52-s/2+s*u/4,y-s/2,52-s/2+s*u/4,y+s/2,blue,1);
            L(52-s/2,y-s/2+s*u/4,52+s/2,y-s/2+s*u/4,blue,1);
          }
          W(183,y-19,n(T2,3)+" s²",blue,18);
          const goal=100+40*r.x,d=k*T2*t,end=100+40*min(4.5,d);
          L(100,y+10,280,y+10,steel,9);
          L(100,y+10,end,y+10,mint,6);
          if(d>4.5)A(270,y+10,292,y+10,mint,3);
          L(goal,y-2,goal,y+22,ink,3);C(goal,y+10,4,bg,ink);
        });
        P(bar,steel,5);ticks(bar,2,10,7);W(152,177,k+" m/s²",mint,19);
        W(42,224,"0.5",dim,16);W(266,224,"5.5",dim,16);
        C(382,109,57,bg,steel,2);dial(clock,382,109,j,5,gold);
        W(382,17,"2.5 m",ink,19);
        W(382,209,T(j).toFixed(2)+" s",gold,22);
      },
      live:([i,j])=>text("1 s² あたり @0 m、二つの換算距離は @1、@2 m。時計は @3 s。",K(i),...rows.map(r=>n(K(i)*r.ys[0]**2)),T(j)),
      judge([i,j]){
        const k=K(i),time=T(j);
        if(abs(k-ref)>.0501)return {ok:false,note:text("長い方の換算距離は @0 m です。秒数を一辺として面積を確かめます。",n(k*rows[1].ys[0]**2))};
        if(abs(time-sqrt(2.5/ref))>.018)return {ok:false,note:text("換算尺は合っています。二つの測定から、@0 s で約 @1 m 落ちると推定できます。",time,n(ref*time*time))};
        return {ok:true,note:text("二回の h/t² は約 @0 m/s² です。二倍が g となり、@1 に一致します。着地は約 @2 s 後です。",n(ref,3),c.zt[possible[0]],time)};
      }
    };
  });

  register("projectile","二つの球、同じ着地点で同時に",
    "飛距離が同じで角度が 40° 以上違う二つの軌道を測ります。先に飛んだ球が光ゲートを通るともう一球が出ます。同時に着地させられますか。",c=>{
    const rows=pair(c.rows,(a,b)=>b.x-a.x>=40&&a.ys[0]===b.ys[0]);
    if(!rows)return {need:"低い角度と高い角度を試し、飛距離が同じで 40° 以上違う組を探します。"};
    const range=rows[0].ys[0],air=rows.map(r=>range/(14*cos(deg(r.x))));
    const names=rows.map(r=>r.x+"°"),base=k=>77+112*k;
    const pos=(k,u)=>[57+378*u,base(k)-7*4*10*sin(deg(rows[k].x))**2*u*(1-u)];
    const paths=rows.map((r,k)=>seq(100,i=>[...pos(k,i/100),k,i]));
    const delay=(k,i)=>air[k]*i/100;
    return {
      keys:rows.map(r=>r.k),
      ask:"先に飛ばす球の軌道に光ゲートを置き、通過位置を調整して着地時刻の差を 0.04 s 以内にします。上下は別のコース、横軸は飛距離の割合です。",
      hint:"飛距離を水平速度で割ると飛行時間です。水平方向は等速なので、飛距離の割合は経過時間の割合と同じです。",
      axes:[choice("先に飛ばす角度",names),scale("ゲートの位置",100,35,i=>i,"%")],
      grips:()=>[pad(0,1,paths.flat(),gold)],
      draw([k,i],t){
        const wait=delay(k,i),clock=t*max(air[k],wait+air[1-k]);
        W(116,21,range+" m",ink,18);W(274,21,i+"%",gold,19);
        W(399,21,n(wait,3)+" s",gold,18);
        for(const [l,path] of paths.entries()){
          const y=base(l),col=l?mint:blue,start=l===k?0:wait;
          L(51,y+6,449,y+6,steel,5);P(path.map(([x,y])=>[x,y]),col,2.5);
          W(29,y-10,names[l],col,17);
          if(k===l){
            const [x,h]=path[i];
            L(x,h,x,y+6,gold,2,true);
            P([[x-10,h+12],[x-10,h-12],[x+10,h-12],[x+10,h+12]],gold,2);
          }
          R(428,y+1,14,8,clock>=start+air[l]?ink:steel,col,2);
          C(...pos(l,clamp((clock-start)/air[l],0,1)),6,col,ink,1.4);
        }
        for(let j=0;j<=4;j++)W(57+94.5*j,219,25*j+"%",dim,16);
      },
      live:([k,i])=>text("@0 が先発、ゲートは @1 m。@2 s 後に @3 の球が出ます。",names[k],n(range*i/100),n(delay(k,i),3),names[1-k]),
      judge([k,i]){
        const first=air[k],next=air[1-k]+delay(k,i),d=first-next;
        if(abs(d)<=.04)return {ok:true,note:text("先の球は @0 s、次の球は @1 s で着地。低い方は水平速度が大きく、後からでも追いつけます。",n(first,3),n(next,3))};
        return {ok:false,note:text(d>0?"先発の球が @0 s 遅れて着きました。ゲートがもう一球を早く出しすぎました。":
          "先発の球が @0 s 早く着きました。滞空時間の長い方を先に出したか確認し、待ち時間を比べます。",n(abs(d),3))};
      }
    };
  });

  register("relative-motion","操船を切り替えるブイ",
    "二回の横断を測ります。下流と上流にそれぞれ 1 m を超えてずれる記録を使い、一度だけ操船を切り替えて時間内に着岸します。",c=>{
    const mix=(a,b,h)=>(a*h+b*(60-h))/60;
    const route=(a,b,h)=>[mix(a.ys[0],b.ys[0],h),mix(a.ys[1],b.ys[1],h)];
    const valid=([s,d])=>s<=12+1e-8&&abs(d)<=1+1e-8;
    const rows=pair(c.rows,(a,b)=>a.ys[1]>1&&b.ys[1]<-1&&seq(54,j=>j+3).some(h=>valid(route(a,b,h))));
    if(!rows)return {need:"速めの船速で小さい角と大きい角を試します。両側に 1 m を超えてずれ、組み合わせると 12 s 以内に着岸できる二回を探します。"};
    const [a,b]=rows,X=d=>162+3.75*d,Y=h=>231.3-3.71*h;
    const reach=j=>a.ys[1]*(j+3)/60;
    return {
      keys:rows.map(r=>r.k),
      ask:"下流側の航跡から横に 0.5 m 以内にブイを置きます。通過時にもう一方の設定に切り替え、12 s 以内に対岸の目標から 1 m 以内へ着きます。",
      hint:"川幅のうち最初の設定で進む割合だけ、その記録の時間とずれを使います。残りは二つ目の記録を使います。",
      axes:[scale("ブイの下流方向の距離",45,24,i=>i," m"),scale("出発岸からブイまで",54,0,j=>j+3," m")],
      grips:a=>[xy(a,0,1,45,54,X(0),Y(3),3.75,-3.71,gold)],
      draw([i,j],t){
        const h=j+3,d=reach(j),[time,end]=route(a,b,h),turn=a.ys[0]*h/60;
        R(44,8.7,292,222.6,"#102f47",steel,2);
        for(let k=1;k<6;k++){
          L(46,Y(10*k),336,Y(10*k),steel,1,true);
          W(25,Y(10*k),10*k,dim,16);
        }
        L(42,Y(60),336,Y(60),ink,3);L(42,Y(0),336,Y(0),ink,3);
        R(X(0)-9,5,18,8,steel,mint,2);L(X(0),Y(60),X(0),Y(0),dim,1.4,true);
        R(X(24)-12,Y(3)+4,24,7,steel,dim,2);
        for(let k=-3;k<=5;k++)L(X(8*k),226,X(8*k),232,dim,1.5);
        W(402,17,"60 m · ±1 m",mint,17);W(383,119,"3 m/s",blue,17);A(420,119,456,119,blue);
        for(const [r,col] of [[a,blue],[b,violet]])L(X(0),Y(0),X(r.ys[1]),Y(60),col,1.6,true);
        L(X(0),Y(0),X(d),Y(h),blue,3.5);
        L(X(d),Y(h),X(end),Y(60),violet,3.5);
        L(X(d),Y(h),X(i),Y(h),gold,2,true);
        C(X(i),Y(h),11,bg,gold,2);
        const f=t*time<turn?t*time/turn:(t*time-turn)/(time-turn);
        const [x,y]=t*time<turn?[d*f,h*f]:[d+(end-d)*f,h+(60-h)*f];
        P([[-6,6],[0,-6],[6,6],[0,3]].map(([u,v])=>[X(x)+u,Y(y)+v]),ink,1.6,steel,true);
        for(let k=0;k<2;k++){
          const r=rows[k],y=k?162:71,col=k?violet:blue;
          R(340,y-31,124,62,bg,col,8);
          W(402,y-12,r.x+" m/s · "+r.z+"°",col,17);
          W(402,y+14,(r.ys[1]>0?"+":"")+n(r.ys[1],1)+" m",ink,17);
        }
      },
      live:([i,j])=>text("ブイは下流 @0 m、出発岸から @1 m です。前半は @2 m/s、後半は @3 m/s です。",i,j+3,a.x,b.x),
      judge([i,j]){
        const miss=i-reach(j),[time,d]=route(a,b,j+3);
        if(abs(miss)>.5+1e-8)return {ok:false,note:text("ブイと航跡が横に @0 m 離れ、船に切り替え信号が届きません。",n(abs(miss)))};
        if(time>12+1e-8)return {ok:false,note:text("全体で @0 s かかりました。横断速度の遅い区間が長すぎます。",n(time,3))};
        return {ok:valid([time,d]),note:text(valid([time,d])?"所要時間は @0 s、ずれは @1 m。川幅に応じて配分し、ずれを打ち消しました。":"所要時間は @0 s、ずれは @1 m。正なら下流側の区間が長く、負なら切り替えが早すぎます。",n(time,3),n(d,3))};
      }
    };
  });

  register("ticker-tape","欠けた二つの打点",
    "加速度を固定し、周期を変えて第 4 点と第 5 点の間隔を測ります。同じ加速度で記録したテープの周期を 1 ms 単位で復元します。",c=>{
    const rows=pair(c.rows,(a,b)=>a.x===b.x&&a.z<b.z);
    if(!rows)return {need:"加速度を変えずに打点周期だけを変え、二つの間隔を記録します。"};
    // At fixed acceleration the difference of two consecutive squared
    // times is proportional to T². Calibrate from the two retained tapes.
    const k=rows.reduce((s,r)=>s+r.ys[0]/(r.z*r.z),0)/2;
    // x(t) is quadratic. The two probes stay at 4T and 5T even when
    // moved by the fourth tooth. The chart begins at 40 ms.
    const pos=u=>[-11+u*.94,174-122*(u/500)**2];
    const teeth=[4,5].map(j=>seq(90,i=>{
      const [x,y]=pos(j*(10+i));return [x,y+(j===4?27:-27)];
    }));
    return {
      keys:rows.map(r=>r.k),
      ask:text("位置と時刻の曲線に沿って針を動かします。二本は連動します。第 4 点と第 5 点が @0 mm 離れる周期を 1 ms 単位で復元します。",c.target),
      hint:"横軸は時刻です。針先の高さの差が打点間隔です。静止から出発したとき、間隔を周期の二乗で割るとどうなりますか。二本のテープで比べます。",
      axes:[scale("打点間隔",90,70,i=>10+i," ms")],
      grips:()=>[rail(0,teeth[0],mint),rail(0,teeth[1],gold)],
      draw([i],t){
        const T=10+i,[x,y]=pos(4*T),[u,v]=pos(5*T);
        for(const [j,r] of rows.entries()){
          const q=23+33*j,col=j?mint:blue;
          R(15,q-12,213,24,steel,dim,2);
          W(122,q,r.z+" ms   "+r.ys[0]+" mm",col,17);
        }
        W(135,87,"T = "+T+" ms",gold,19);
        for(let j=1;j<=5;j++){
          const [f]=pos(100*j);
          L(f,186,f,194,dim);W(min(f,444),218,100*j,dim,16);
        }
        L(20,186,462,186,dim);W(39,218,"ms",ink,17);
        P(seq(92,i=>pos(40+5*i)),dim,3);
        P(seq(20,i=>pos(4*T+i*T/20)),gold,3.5);
        L(x,y,u,y,dim,1.4,true);L(u,y,u,v,ink,2.5);
        L(x,y,...teeth[0][i],mint,3);L(u,v,...teeth[1][i],gold,3);
        C(x,y,5,mint);C(u,v,5,gold);C(...pos((4+t)*T),2.5,bg);
      },
      live:([i])=>text("周期 @0 ms、第 4 点は @1 ms、第 5 点は @2 ms。二つの針先の位置は @3 mm と @4 mm です。",10+i,4*(10+i),5*(10+i),n(k*(10+i)**2*16/9,3),n(k*(10+i)**2*25/9,3)),
      judge([i]){
        const T=10+i,d=k*T*T,ok=abs(T-sqrt(c.target/k))<=.500001;
        return {ok,note:text(ok?"1 ms 単位で予測した間隔は @0 mm です。時間を何倍かにすると間隔はその倍率の二乗になります。":"この周期では約 @0 mm です。二つの間隔の比を使って、二つの針の間隔を確かめます。",n(d,3))};
      }
    };
  });

  register("measurement-error","つなぎ目の余分な目盛り",
    "長さの合計が 90 mm 以下の二つのブロックを測り、間に 10 mm の板を入れます。別々の読みを一度の読みに組み直します。",c=>{
    const rows=pair(c.rows,(a,b)=>a.x<b.x&&a.x+b.x<=90);
    if(!rows)return {need:"二つの異なるブロックを選び、実際の長さの合計を 90 mm 以下にして板を入れる余裕を残します。"};
    const [a,b]=rows,g=(b.ys[0]-a.ys[0])/(b.x-a.x),zero=a.ys[0]-g*a.x;
    const joint=line(25,210,170,36,170),spacer=line(20,265,170,443,170);
    const U=i=>i/10,V=j=>n(9.5+j/20),total=(i,j)=>n(a.ys[0]+b.ys[0]-U(i)+V(j));
    return {
      keys:rows.map(r=>r.k),
      ask:"左で二つの目盛りを重ねて二重に数えた零点のずれを除き、右で 10 mm の板による読みの増加分を合わせます。",
      hint:"読みの変化を実際の長さの変化で割ると 1 mm あたりの目盛り幅になります。一方のブロックから零点まで戻ります。",
      axes:[scale("つなぎ目の重なり",25,5,U," mm"),scale("板による読みの増分",20,3,V," mm")],
      grips:()=>[rail(0,joint),rail(1,spacer,gold)],
      draw([i,j],t){
        const len=a.x+b.x+10,k=400/len,X=40+a.x*k,Y=X+10*k;
        for(const [l,r,col] of [[40,X,blue],[Y,440,mint]]){
          R(l,24,r-l,40,steel,col,3);W((l+r)/2,44,n((r-l)/k),col,19);
        }
        R(X,13+11*t,10*k,40,gold,ink,3);W((X+Y)/2,33+11*t,10,bg,18);
        W(240,87,total(i,j)+" mm",ink,20);L(240,114,240,212,steel);
        const [x]=joint[i],[y]=spacer[j];
        R(27,127,183,19,blue,bg,2);R(x,149,225-x,20,mint,bg,2);
        L(x,124,x,178,ink);L(210,124,210,168,ink,1,true);ticks(joint,1,5,5);
        R(258,126,y-250,25,steel,gold,2);L(y,121,y,176,gold);
        L(265,170,443,170,steel,3);ticks(spacer,1,5,6);
        W(121,207,"− "+U(i).toFixed(1)+" mm",mint,20);
        W(357,207,"+ "+V(j).toFixed(2)+" mm",gold,20);
      },
      live:([i,j])=>text("つなぎ目で @0 mm 引き、板で @1 mm 足します。全体の予測は @2 mm です。",U(i),V(j),total(i,j)),
      judge([i,j]){
        if(abs(U(i)-zero)>.049)return {ok:false,note:text("@0 mm 引いても二つの 1 mm あたりの読みが違います。二重に入った零点のずれだけを直します。",U(i))};
        if(abs(V(j)-10*g)>.024)return {ok:false,note:text("つなぎ目は合っています。この板の目盛りでは実際の 1 mm ごとに読みが @0 mm 増えます。",n(V(j)/10,3))};
        return {ok:true,note:text("全体を一度で測ると @0 mm です。零点のずれは一度だけ、目盛り幅は全区間に影響します。",total(i,j))};
      }
    };
  });

  register("terminal-velocity","風向きの変わり目",
    "二種類の終端速度を測ります。二つを高さ 30 m から並べて一定の速さで降ろします。上層は右へ 2 m/s、下層は左へ 1 m/s です。風向きが変わる高さを求めます。",c=>{
    const rows=pair(c.rows,(a,b)=>a.ys[0]<b.ys[0]);
    if(!rows)return {need:"異なる二組を一回ずつ降ろし、それぞれの終端速度を記録します。"};
    const speed=rows.map(r=>r.ys[0]),goal=[1.2,-.8,1.5][c.variant];
    const drift=(h,v)=>(2*(30-h)-h)/v;
    const diff=h=>drift(h,speed[0])-drift(h,speed[1]);
    const X=x=>202+10*x,Y=h=>204-5.5*h,layer=seq(30,h=>[X(2*(30-h)/speed[0]),Y(h)]);
    return {
      keys:rows.map(r=>r.k),
      ask:text("遅い傘の軌跡の折れ点を動かします。右を正とし、遅い傘の着地点から速い傘の着地点を引いた差を @0 m に最も近づけます。どちらも風とともに流れます。",goal),
      hint:"層の厚さを落下速度で割ると風に流される時間です。上層と下層の水平移動は逆向きです。",
      axes:[scale("境界の高さ",30,0,i=>i," m")],
      grips:()=>[rail(0,layer,gold)],
      draw([i],t){
        const h=i,y=Y(h);
        R(60,39,349,y-39,"#113849","none",1);
        R(60,y,349,204-y,"#202d46","none",1);
        for(let a=0;a<=30;a+=5){
          W(34,Y(a),a,dim,16);L(51,Y(a),59,Y(a),ink,1.4);
        }
        W(34,17,"m",dim,16);
        if(h<23){A(72,53,127,53,blue);W(98,75,"2 m/s",blue,16);}
        if(h>6){A(111,191,73,191,violet);W(92,171,"1 m/s",violet,16);}
        L(58,y,431,y,gold,2,true);ticks(line(30,431,Y(0),431,Y(30)),1,5,7);
        for(const [j,v] of speed.entries()){
          const col=j?mint:gold,dist=2*(30-h)/v,land=drift(h,v);
          L(X(0),39,X(dist),y,col,2.4);L(X(dist),y,X(land),204,col,2.4);
          const d=min(30,t*30*v/speed[0]),x=X(d<=30-h?2*d/v:dist-(d-30+h)/v),b=Y(30-d);
          P(arc(16,x,b,10,180,360),col,1.5,steel,true);
          for(const k of [-10,10])L(x+k,b,x,b+7,col,1.2);C(x,b+8,3,col);
          W(149+159*j,17,v+" m/s",col,17);
        }
        L(55,204,412,204,dim,2);
        W(337,222,"Δx ≈ "+goal+" m",ink,18);
      },
      live:([i])=>text("上層は @0 m、下層は @1 m。遅い傘は毎秒 @2 m、速い傘は毎秒 @3 m 降ります。",30-i,i,...speed),
      judge([i]){
        const d=diff(i),ok=abs(d-goal)<=abs(diff(0)-diff(.5))+1e-8;
        return {ok,note:text(ok?"着地点の差は @0 m です。遅い傘は両方の層に長くとどまるので、左右どちらの風の影響も大きくなります。":"遅い傘から速い傘を引くと @0 m です。遅い傘を相対的に左へ寄せるには、どの層の時間を延ばしますか。",n(d,3))};
      }
    };
  });

  register("motion-sensor","往復する音の道を折り返す",
    "異なる時刻に等しい経過時間の反射音を測ります。測定中は板を止め、音速は 340 m/s です。測定の間に板は 1.7 m/s で遠ざかってから戻ります。",c=>{
    const rows=pair(c.rows,(a,b)=>a.x<b.x&&a.ys[0]===b.ys[0]);
    if(!rows)return {need:"折り返しの前後で測り、反射音の時間が等しい二つの記録を探します。"};
    const [a,b]=rows,path=.34*a.ys[0],travel=1.7*(b.x-a.x);
    const X=x=>43+38*x;
    return {
      keys:rows.map(r=>r.k),
      ask:"上で二枚を動かして音の経路を音源まで折り返します。下では板の折り返し位置だけを動かします。",
      hint:"上は音のミリ秒の往復、下は板の秒単位の往復です。二回の位置が同じでも途中で静止していたとは限りません。",
      axes:[scale("音源から反射柱まで",78,10,i=>i/10," m"),scale("板の最遠位置",100,10,j=>j/10," m")],
      grips:([i,j])=>[{
        ...handle([0,1],X(i/10),63,(_,[x],[u])=>{
          const at=snap(i+(x-u)/3.8,78);
          return [at,snap(j+at-i,100)];
        }),points:line(78,X(0),63,X(7.8),63)
      },rail(1,line(100,X(0),177,X(10),177),gold)],
      draw([i,j],t){
        const x=i/10,z=j/10,d=path*t;
        for(let m=0;m<=10;m+=2){
          L(X(m),107,X(m),119,dim,1.4);W(X(m),132,m,dim,16);
        }
        L(X(0),113,X(10),113,dim);W(461,132,"m",dim,17);
        R(22,33,20,61,steel,blue);L(42,41,42,86,blue,4);
        R(X(x)-5,26,10,73,steel,mint,3);
        A(X(0),42,X(min(x,d)),42,mint,3);
        if(d>x){
          const end=X(max(0,2*x-d));
          A(X(x),85,end,85,mint,3);
          if(2*x<d)P([[43,77],[31,85],[43,93]],red,3);
        }
        W(410,41,a.values[0]+" ms",blue,20);W(410,77,"↔ "+n(path,2)+" m",ink,18);
        L(X(x),102,X(x),197,dim,1.5,true);
        A(X(x),157,X(z),157,gold,2.6);A(X(z),196,X(x),196,gold,2.6);
        R(X(z)-5,150,10,54,steel,gold,2);
        W(240,221,a.x+" s → "+b.x+" s",gold,18);
      },
      live:([i,j])=>text("測定位置 @0 m、板はさらに @1 m 進み、最も遠い位置は @2 m です。",i/10,(j-i)/10,j/10),
      judge([i,j]){
        if(abs(.2*i-path)>.1)return {ok:false,note:text("この位置なら音の往復は @0 m です。記録には音源に戻る道のりも含まれます。",i/5)};
        if(j<i)return {ok:false,note:"板は先にセンサーから遠ざかるので、折り返し点は測定位置より近くなりません。"};
        const ok=abs((j-i)/5-travel)<.1;
        return {ok,note:text(ok?"二回の測定の間に板は合計 @0 m 動きました。反射時間が同じでも、途中で往復できます。":"板の往復を @0 m に設定しました。速さと二回の時間差の積を確かめます。",(j-i)/5)};
      }
    };
  });

  register("reaction-time","早く踏むか、深く踏むか",
    "停止位置が 42 m の線をまたぐ隣り合う二つの初速を測ります。速い車で反応時間だけ、減速の強さだけを別々に変え、どちらも遅い車の印で止めます。",c=>{
    const rows=pair(c.rows,(a,b)=>a.i+1===b.i&&a.ys[0]<=42&&b.ys[0]>42);
    if(!rows)return {need:"線の手前で止まれる初速から一つずつ上げ、次の設定で線を越える組を探します。"};
    const [a,b]=rows,v=b.x,target=a.ys[0],old=b.ys[0];
    const delay=i=>i/25,brake=j=>n(4.5+j/10),X=d=>32+8.6*d;
    const distances=(i,j)=>[old+v*(delay(i)-.8),old+v*v*(.5/brake(j)-.1)];
    const gate=seq(25,i=>[X(v*delay(i)),68]),pedal=arc(30,436,129,84,180,90);
    return {
      keys:rows.map(r=>r.k),
      ask:text("緑の車線は踏む位置を変え、減速度は 5 m/s²。金色は 0.8 s 後に踏み、ペダルの深さを変えます。ともに @0 m/s から出発し、@1 m の印から 0.2 m 以内に止めます。",v,target),
      hint:"両方とも同じ距離を縮めます。反応を 1 秒早めると等速で進む 1 秒分を節約できます。制動距離は初速の二乗を減速度の 2 倍で割った値です。",
      axes:[scale("緑の反応時間",25,20,delay," s"),scale("金色の減速度",30,5,brake," m/s²")],
      grips:()=>[rail(0,gate),rail(1,pedal,gold)],
      draw([i,j],t){
        const T=delay(i),B=brake(j),mark=X(target),oldX=X(old);
        const now=t*max(.8+v/B,T+v/5,.8+a.x/5);
        L(mark,7,mark,125,ink,2,true);L(X(42),7,X(42),125,red,2);
        for(const [w,s,q,y,col] of [[a.x,.8,5,28,blue],[v,T,5,68,mint],[v,.8,B,108,gold]]){
          const elapsed=min(now,s+w/q),d=w*elapsed-q*max(0,elapsed-s)**2/2;
          const x=X(d);
          L(X(0),y,X(46),y,steel,6);
          L(X(0),y,X(min(d,w*s)),y,col,2,true);
          if(d>w*s)L(X(w*s),y,x,y,col,4);
          if(y>28)L(oldX,y-11,oldX,y+6,dim,2);
          cart(x-10,y,col,20);
          L(x,y-19,x,y+4,col,2);
        }
        ticks(gate,1,5,5);
        R(15,136,288,88,bg,steel,8);
        W(87,158,a.x+" → "+v+" m/s",ink,17);
        W(229,158,"Δ "+n(old-target)+" m",ink,17);
        W(86,199,T+" s",mint,20);W(225,199,B+" m/s²",gold,20);
        P(pedal,steel,4);ticks(pedal,1,5,6);
        const [px,py]=pedal[j],q=deg(3*j);
        L(436,129,px,py,dim,7);C(436,129,6,bg,gold);
        L(px-11*sin(q),py-11*cos(q),px+11*sin(q),py+11*cos(q),gold,11);
      },
      live:([i,j])=>text("緑は @0 s 後に踏み、空走 @1 m。金色は空走 @2 m、減速度 @3 m/s²。赤線は 42 m、短い灰色の線は速い車の元の停止位置です。",delay(i),n(v*delay(i)),n(.8*v),brake(j)),
      judge([i,j]){
        const [green,goldRun]=distances(i,j),ok=abs(green-target)<=.200001&&abs(goldRun-target)<=.200001;
        return {ok,note:text(ok?"停止位置は @0、@1 m。最初は等速で空走する距離を、次は制動距離を縮めました。":
          abs(green-target)>.200001?"停止位置は @0、@1 m。緑は制動前の距離だけが変わります。初速に早めた秒数を掛けます。":
          "停止位置は @0、@1 m。金色は早く踏めないので、目標距離から元の空走距離を引きます。",n(green,3),n(goldRun,3))};
      }
    };
  });

  register("chase-and-meet","追い越しのフィルムを現像",
    "先にいた車を A、後ろの車を B とします。位置の差がゼロの写真を二枚測り、追い越しの順序と間の最大距離を復元します。",c=>{
    const rows=pair(c.rows,(a,b)=>a.x<b.x&&a.ys[0]===0&&b.ys[0]===0);
    if(!rows)return {need:"一度並んだら、位置の差が負になってから再びゼロに戻るもう一方の時刻も撮ります。"};
    const [a,b]=rows,gap=(b.x-a.x)**2/4;
    const gate=(i,x)=>handle([i],x,84,v=>{v[i]=1-v[i];return v;},i?gold:blue,{tap:true});
    const who=i=>i?"B":"A",film=line(32,240,190,240,46);
    return {
      keys:rows.map(r=>r.k),
      ask:"左右のシャッターを押し、各回に前に出る車を選びます。中央のフィルムを広げ、二回並ぶ間の最大距離を示します。",
      hint:"二回並ぶ区間の中央で位置の差の変化率がゼロになります。この瞬間は同じ速度なので、両車の位置を求めます。",
      axes:[choice("最初に前に出る車",["A","B"]),choice("次に前に出る車",["A","B"],1),scale("最大の間隔",32,6,i=>i/2," m")],
      grips:()=>[gate(0,70),gate(1,410),rail(2,film)],
      draw([f,l,i],t){
        const y=film[i][1];
        R(136,17,208,207,bg,steel,6);
        for(let k=0;k<11;k++)for(const x of [143,325])R(x,24+18*k,12,7,steel,bg,1);
        for(const [j,x] of [[0,70],[1,410]]){
          const target=j?l:f,inked=target?gold:blue;
          W(x,27,rows[j].x+" s",ink,19);
          C(x,84,37,steel,inked,2);C(x,84,21,bg,dim);
          W(x,149,who(target),inked,25);A(x-27,176,x+27,176,inked,4);
        }
        L(170,190,310,190,dim,2);P(film,steel,5);ticks(film,2,8,7);
        const Y=190+(y-190)*t;
        L(165,Y,313,Y,mint,2,true);cart(195,Y,f?gold:blue,35);cart(285,190,f?blue:gold,35);
        W(240,211,i/2+" m",ink,17);
      },
      live:([f,l,i])=>text("最初は @0、その次は @1 が前に出て、間の最大距離は @2 m です。",who(f),who(l),i/2),
      judge([f,l,i]){
        if(f!==1||l!==0)return {ok:false,note:text("@0 s では A は @1 m/s、B は 10 m/s です。並んだ瞬間にどちらが前に出ますか。",rows[f].x,2*rows[f].x)};
        const ok=i/2===gap;
        return {ok,note:text(ok?"最大距離は @0 m。この時は両車とも 10 m/s で進み、その後も A は加速します。":"順序は合っていますが距離 @0 m が違います。A が最初に 16 m 前にいたことも含めます。",i/2)};
      }
    };
  });

  register("vernier-micrometer","消えた二本の目盛り線",
    "整数 mm を変えずに副尺の番号を二つ測ります。その結果から目的の厚さで一致する本尺と副尺の線を復元します。",c=>{
    const rows=pair(c.rows,(a,b)=>a.x===b.x&&a.z<b.z);
    if(!rows)return {need:"本尺の整数 mm を同じにして、一致する線の番号だけを変えて二回測ります。"};
    const [a,b]=rows,step=(b.ys[0]-a.ys[0])/(b.z-a.z);
    const X=x=>24+7.2*x,Y=i=>X(c.target+(1-step)*i);
    const main=seq(52,i=>[X(i+7),53]),fine=seq(49,j=>[Y(j),132]);
    return {
      keys:rows.map(r=>r.k),
      ask:text("厚さは @0 mm。上のレンズで両方を同じ目盛り数だけ進めます。下のレンズは単独で動きます。上下で一致する目盛り線を探します。",c.target),
      hint:"読みの差を番号の差で割ると本尺と副尺の一目盛りの差になります。整数 mm は一致した線でなく副尺のゼロで読みます。",
      axes:[scale("一致する本尺の位置",52,1,i=>i+7," mm"),axis("副尺の番号",49,3)],
      grips:([i,j])=>[{
        ...handle([0,1],...main[i],(_,[x],[u])=>{
          const at=snap(i+(x-u)/7.2,52);
          return [at,snap(j+at-i,49)];
        },blue),points:main
      },rail(1,fine,gold)],
      draw([i,j],t){
        const x=X(i+7),u=Y(j),err=i+7-c.target-(1-step)*j;
        R(16,42,448,44,steel,bg,3);R(Y(0)-8,88,Y(50)-Y(0)+16,57,bg,dim,4);
        for(let k=0;k<=60;k++){
          L(X(k),84,X(k),k%5?72:64,ink,1.6);
          if(k%10===0)W(X(k),22,k,ink,17);
        }
        for(let k=0;k<=50;k++){
          L(Y(k),90,Y(k),k%5?102:111,gold,1.6);
          if(k%10===0)W(Y(k),162,k,dim,16);
        }
        L(x,48,x,86,blue,3);L(u,87,u,135,gold,3);
        R(150,180,180,45,bg,steel,8);
        const gap=clamp(err*140,-74,74)*t;
        L(157,202,323,202,steel,1);L(240,184,240,202,blue,2.6);L(240-gap,202,240-gap,220,gold,2.6);
        W(80,201,i+7+" mm",blue,20);W(399,201,"n = "+j,gold,20);
      },
      live:([i,j])=>text("本尺 @0 mm と副尺の @1 番線です。ゼロ線の示す厚さは @2 mm です。",7+i,j,c.target),
      judge([i,j]){
        const d=7+i-c.target-j*(1-step),ok=abs(d)<.009;
        return {ok,note:text(ok?"一致した線は本尺の @0 mm です。厚さはゼロ線から読み、副尺一目盛りごとに @1 mm 加えます。":"本尺 @0 mm の線とはまだ重なりません。副尺の一目盛りは @1 mm 短く、ずれは一目盛りずつ積み重なります。",i+7,n(step,3))};
      }
    };
  });

  register("inertia","車間距離の三角パズル",
    "時間が二倍で車間距離が四倍の写真を二枚探します。短い方の速度差のグラフを使って長い方を復元します。",c=>{
    const rows=pair(c.rows,(a,b)=>a.x>0&&2*a.x===b.x&&4*a.ys[0]===b.ys[0]);
    if(!rows)return {need:"手を離した後に一枚撮り、同じ時間をさらにおいて二枚目を撮ります。どちらも前進中か、遅い方が止まる瞬間までです。"};
    const [a,b]=rows,v=2*a.ys[0]/a.x,px=19;
    const lever=line(32,430,196,430,44);
    return {
      keys:rows.map(r=>r.k),
      ask:"右端を動かして最後の速度差を決めます。左のピースを押して裏返し、同じ面積の三角形四枚で長い方の速度差のグラフを作ります。",
      hint:"速度差はゼロから一定の割合で増えます。三角形の面積が車間距離です。時間が二倍なら底辺と高さはどうなりますか。",
      axes:[scale("最後の速度差",32,4,i=>i/4," m/s"),choice("中央のピース",["表向き","裏返し"])],
      grips:()=>[rail(0,lever),handle([1],72,127,a=>{a[1]=1-a[1];return a;},gold,{tap:true})],
      draw([i,j],t){
        const h=v*px,u=196-h;
        L(145,196,447,196,dim);L(145,196,145,38,dim);
        for(const x of [285,425])L(x,36,x,197,steel,1,true);
        const tile=(x,y,c)=>P([[x,y],[x+140,y],[x+140,y-h]],c,2,"#174849",true);
        tile(145,196,mint);tile(285,196,mint);tile(285,u,blue);
        const fourth=j?[[285,196],[285,u],[425,u]]:[[285,196],[425,196],[425,u]];
        P(fourth,gold,2.7,"#835524",true);
        P(j?[[29,155],[29,99],[114,99]]:[[29,155],[114,155],[114,99]],gold,2,steel,true);
        W(70,69,a.ys[0]+" m",gold,18);W(70,185,"× 4",gold,19);
        A(145,196,145+280*t,196-i*px*t/4,ink,2.8);
        W(285,218,a.x+" s",dim,18);W(423,218,b.x+" s",dim,18);
        W(196,20,"Δv (m/s)",dim,18);W(364,20,i/4+" m/s",ink,19);
      },
      live:([i,j])=>text(j?"最後の速度差は @0 m/s。中央は裏返し、長い方の車間距離は @1 m です。":"最後の速度差は @0 m/s。中央は表向き、長い方の車間距離は @1 m です。",i/4,b.ys[0]),
      judge([i,j]){
        const d=b.x*i/8;
        if(!j)return {ok:false,note:text("ピースが重なり、面積 @0 m のすき間が残っています。",a.ys[0])};
        const ok=abs(d-b.ys[0])<.001;
        return {ok,note:text(ok?"四枚で @0 m です。時間と速度差がともに二倍になり、車間距離が四倍になります。":"白線の下の面積は @0 m です。四枚でできる斜辺と一致していません。",d)};
      }
    };
  });

  register("newton2","加速度のはかり",
    "同じ箱を二種類の力で引き、加速度の差で質量を測ります。さらに 0.5 kg 載せた場合の力を予測します。",c=>{
    const rows=pair(c.rows,(a,b)=>b.x>a.x);
    if(!rows)return {need:"引く力を変えて加速度を二回記録します。"};
    const [a,b]=rows,df=b.x-a.x,da=n(b.ys[0]-a.ys[0],4);
    const possible=c.zs.filter(m=>rows.every(r=>Number(((r.x-2)/m).toPrecision(4))===r.ys[0]));
    if(possible.length!==1)return {need:"力の差が大きくなるようにもう一度測り、質量を絞ります。"};
    const tray=line(3,53,138,203,138),cord=line(44,260,149,454,149);
    return {
      keys:rows.map(r=>r.k),
      ask:"左の分銅で質量と加速度差の積を力の差に合わせます。右では荷を加えた車を右へ 1.5 m/s² で加速させる力を設定します。",
      hint:"どちらも抵抗は 2 N で、差を取ると消えます。実際に引くときは抵抗を忘れないようにします。",
      axes:[scale("標準分銅",3,0,i=>c.zs[i]," kg"),scale("荷を加えたときの力",44,8,i=>i/4," N")],
      grips:()=>[rail(0,tray),rail(1,cord,gold)],
      draw([i,j],t){
        const m=c.zs[i],q=j/4;
        L(233,20,233,218,steel);
        W(124,30,"ΔF = "+df+" N",blue,19);W(124,65,"Δa = "+da+" m/s²",ink,17);
        L(32,157,220,157,steel,5);
        for(const [k,[x]] of tray.entries()){
          R(x-17,151-14*c.zs[k],34,14*c.zs[k],k===i?mint:steel,dim,3);
          W(x,178,c.zs[k],k===i?mint:dim,17);
        }
        W(124,211,n(m*da,3)+" N",mint,20);
        W(347,31,"+ 0.5 kg",gold,19);L(251,115,453,115,dim,3);
        cart(324,114,blue,57);R(302,69,44,24,steel,blue);R(307,54,34,15,gold,ink,2);
        A(355,88,355+8*q*t,88,gold,3);A(294,88,278,88,red,3);
        P(cord,steel,5);ticks(cord,1,4,7);W(359,198,q+" N",gold,20);
      },
      live:([i,j])=>text("標準質量 @0 kg と加速度差の積は @1 N。荷を加えたときの力は @2 N です。",c.zs[i],n(c.zs[i]*da,3),j/4),
      judge([i,j]){
        const m=c.zs[i],f=j/4;
        if(m!==possible[0])return {ok:false,note:text("この分銅から求めた力の差 @0 N は測定した差と一致しません。",n(m*da,3))};
        const acc=(f-2)/(m+.5),ok=abs(acc-1.5)<.001;
        return {ok,note:text(ok?"0.5 kg 追加後の加速度は @0 m/s² です。比較で消えた抵抗も運転時には働きます。":"追加後は @0 m/s² です。増えた質量と逆向きの抵抗を確かめます。",n(acc,3))};
      }
    };
  });

  register("incline","二つの敷材で半分ずつ",
    "同じ傾斜で二種類の敷材を測ります。それぞれが垂直抗力の半分を支えるとき、箱が受ける接触力の合計を復元します。",c=>{
    const rows=pair(c.rows,(a,b)=>a.x===b.x&&a.z<b.z);
    if(!rows)return {need:"傾斜を固定して敷材を替えます。垂直抗力が等しく、加速度が違う記録を二つ集めます。"};
    const [a,b]=rows,th=deg(a.x),co=cos(th),si=sin(th);
    const N=(a.ys[1]+b.ys[1])/2,acc=(a.ys[0]+b.ys[0])/2;
    const F=i=>n(-10+i/2),G=j=>n(10+j/2);
    const project=(i,j)=>[G(j)*co-F(i)*si,F(i)*co+G(j)*si];
    const X=212,Y=208;
    return {
      keys:rows.map(r=>r.k),
      ask:"箱は下り続けます。接触力の先を動かし、垂直抗力は同じで摩擦力は二回の平均になるようにします。右と上を正とし、一目盛り 0.5 N です。",
      hint:"接触力と 19.6 N の重力を足すと斜面に沿います。加速度も二回の平均です。",
      axes:[scale("接触力の右向き成分",24,20,F," N"),scale("接触力の上向き成分",22,0,G," N")],
      grips:a=>[xy(a,0,1,24,22,X-80,Y-80,4,-4)],
      draw([i,j],t){
        const [p,q]=project(i,j),x=X+8*F(i),y=Y-8*G(j);
        const point=(u,v)=>[X+8*(u*co-v*si),Y-8*(u*si+v*co)];
        const [u,v]=point(0,p);
        L(...point(-2,0),...point(11,0),steel,8);L(X,Y,...point(0,23),dim,1.6,true);
        A(X,Y,u,v,blue);A(u,v,x,y,gold);A(X,Y,X+(x-X)*t,Y+(y-Y)*t,mint,3.6);
        C(X,Y,5,ink);W(55,30,a.x+"°",ink,19);
        for(const k of [-1,1]){
          const at=(d,h)=>[385+co*d-si*h,108-si*d-co*h];
          P([at(0,0),at(k*57,0),at(k*57,12),at(0,12)],ink,1.3,k===1?gold:blue,true);
          L(...at(k*27,12),...at(k*27,39),dim,2);
        }
        W(386,23,"N/2 + N/2",ink,17);
        W(384,163,"N = "+n(p,1)+" N",blue,18);W(384,201,"f = "+n(q,1)+" N",gold,18);
      },
      live:([i,j])=>text("右 @0 N、上 @1 N。斜面に垂直な成分 @2 N、斜面を上る成分 @3 N。",F(i),G(j),...project(i,j).map(v=>n(v))),
      judge([i,j]){
        const [p,q]=project(i,j),aNow=9.8*si-q/2;
        if(abs(p-N)>.36)return {ok:false,note:text("垂直成分は @0 N です。敷材を替えても面を押す力は変わりません。",n(p))};
        const ok=abs(aNow-acc)<=.18;
        return {ok,note:text(ok?"斜面に沿う加速度は @0 m/s²。各敷材が垂直抗力の半分を受け、摩擦力もそれぞれ半分です。":"この接触力では斜面に沿う加速度は @0 m/s² です。二回の平均を確かめます。",n(aNow))};
      }
    };
  });

  register("incline-applied-force","符号の消えた摩擦力計",
    "摩擦のいらない設定を見つけ、その前後で強い力と弱い力も測ります。大きさだけ残った摩擦力に向きを戻します。",c=>{
    let rows;
    for(const r of c.rows){
      const seen=c.rows.slice(0,r.n),zero=seen.find(d=>!d.ys[0]);
      if(zero){
        const sides=pair(seen,(a,b)=>a.x<zero.x&&b.x>zero.x);
        if(sides){rows=[...sides,zero];break;}
      }
    }
    if(!rows)return {need:"摩擦力がゼロになる引く力を探し、それより小さい力と大きい力を一回ずつ測ります。"};
    const F=i=>n(i*.4-8),at=(k,f)=>[123+234*k+10*f*cos(PI/6),120-5*f];
    const tracks=[0,1].map(k=>seq(40,i=>at(k,F(i))));
    return {
      keys:rows.map(r=>r.k),
      ask:"二枚の斜面で静止摩擦力の矢印を引き、箱をつり合わせます。上りを正とし、長さも測定に合わせます。",
      hint:"摩擦力ゼロのときを基準にします。引く力が少なければ摩擦力が補います。強すぎるときはどうなりますか。",
      axes:[scale("弱く引いたときの摩擦",40,20,F," N"),scale("強く引いたときの摩擦",40,20,F," N")],
      grips:()=>[rail(0,tracks[0]),rail(1,tracks[1],gold)],
      draw(a,t){
        for(let k=0;k<2;k++){
          const [x,y]=at(k,0),color=k?gold:mint;
          W(x,24,"F = "+rows[k].x+" N",ink,19);
          P([at(k,-10),at(k,10),[at(k,10)[0],170]],steel,2,"#182e43",true);
          P(tracks[k],dim,2);ticks(tracks[k],5,10,6);
          const foot=at(k,-2.4),toe=at(k,2.4);
          P([foot,toe,[toe[0]-14,toe[1]-24],[foot[0]-14,foot[1]-24]],dim,1.7,steel,true);
          A(x,y,...at(k,F(a[k])*t),color,4);
          C(x,y,4,ink);
          const d=Math.sign(F(a[k]));
          if(d)A(x-d*18,59+d*10,x+d*18,59-d*10,color,2.7);else C(x,59,5,bg,color);
          W(x,204,(F(a[k])>0?"+":"")+F(a[k])+" N",color,20);
        }
      },
      live:([i,j])=>text("上りを正とし、二回の摩擦力は順に @0 N、@1 N です。",F(i),F(j)),
      judge(a){
        for(let k=0;k<2;k++){
          const r=rows[k],rem=n(r.x+F(a[k])-rows[2].x);
          if(abs(abs(F(a[k]))-r.ys[0])>.05)return {ok:false,note:text("@0 N で引いたときの矢印の長さが測定と合いません。",r.x)};
          if(rem!==0)return {ok:false,note:text("@0 N で引くと合力が @1 N 残ります。大きさは合っているので、滑り出す向きを確かめます。",r.x,rem)};
        }
        return {ok:true,note:text("両方とも斜面方向の合力がゼロです。引く力が @0 N を越えると静止摩擦力は逆になります。",rows[2].x)};
      }
    };
  });

  register("table-hanger","砂を一袋外しても下がる？",
    "静止から手を離し、止まる最後の質量と動く最初の質量を測ります。重いかごが下がり始めてから余分な砂を静かに外すと、糸の張力はいくらですか。",c=>{
    const rows=pair(c.rows,(a,b)=>a.i+1===b.i&&a.ys[0]===0&&b.ys[0]>0);
    if(!rows)return {need:"隣り合う二つの質量で、手を離しても静止する設定と下がり始める設定を測ります。"};
    const [a,b]=rows,f=b.x*9.8-(b.x+4)*b.ys[0],T=i=>n(12+i/10);
    const meter=line(40,351,35,351,191);
    return {
      keys:rows.map(r=>r.k),
      ask:text("@0 kg を取り外しても木片は滑っています。ばねばかりのリングを動かし、張力を最も近い 0.1 N に合わせます。",n(b.x-a.x)),
      hint:"動き始めたときの加速度から動摩擦力を求めます。砂を外した後の全体の加速度を求め、かごだけに注目します。",
      axes:[scale("滑っている間の張力",40,12,T," N")],
      grips:()=>[rail(0,meter,gold)],
      draw([i],t){
        const y=104+21*t;
        L(20,71,184,71,steel,8);C(188,67,14,steel,dim);
        R(36+21*t,34,76,34,steel,blue);W(74+21*t,51,"4 kg",ink,18);
        L(112+21*t,53,188,53,ink);L(202,67,202,y,ink);
        R(175,y,54,41,steel,mint);R(180,y+8,44,26,gold,bg,1);
        W(201,193,a.x+" kg",mint,17);A(146,y,146,y+32,mint,2.5);
        R(84-45*t,y-9*t,32,14,gold,dim,2);
        W(69,173,"− "+n(b.x-a.x)+" kg",gold,16);
        P(meter,steel,7);ticks(meter,2,10,8);
        for(let j=0;j<=4;j++)W(313,35+j*39,12+j,dim,17);
        const v=meter[i][1];
        S(406,17,406,v,8,13,ink);
        L(385,16,427,16,steel,6);L(351,v,419,v,gold,4);C(406,v,5,gold);
        W(400,217,T(i).toFixed(2)+" N",gold,20);
      },
      live:([i])=>text("かごは @0 kg、予測した張力は @1 N。重力から張力を引くと @2 N です。",a.x,T(i),n(a.x*9.8-T(i))),
      judge([i]){
        const crate=(T(i)-f)/4,basket=9.8-T(i)/a.x;
        const expected=a.x*(9.8-(a.x*9.8-f)/(4+a.x)),ok=abs(T(i)-expected)<=.05001;
        return {ok,note:ok?text("張力は約 @0 N です。砂を外した後も動摩擦が働き、かごと木片の加速度の大きさは同じです。",n(expected)):
          text("木片は右に @0 m/s²、かごは下に @1 m/s²。一本の糸でつながるので、この張力は合いません。",n(crate,3),n(basket,3))};
      }
    };
  });

  register("rope-over-edge","継ぎ足したひもの結び目",
    "長さの異なる一様なひもを一本ずつ測ります。材質も太さも同じ二本をつなぎ、指定した初めの加速度を再現します。",c=>{
    const rows=pair(c.rows,(a,b)=>a.x<b.x);
    if(!rows)return {need:"長さの違うひもに替え、それぞれ垂らした長さと手を離した瞬間の加速度を記録します。"};
    const [a,b]=rows,len=a.x+b.x,g=rows.reduce((s,r)=>s+r.ys[0]*r.x/r.z,0)/2;
    const H=i=>len*i/40;
    const knot=(s,i)=>{
      const u=(s+H(i)-len)*210/len;
      return [258+min(0,u),16+max(0,u)];
    };
    const nodes=seq(40,i=>knot(a.x,i));
    return {
      keys:rows.map(r=>r.k),
      ask:text("結び目を机の上や縁に沿って動かし、初めの加速度を @0 m/s² にします。結び目の質量は無視します。",c.target),
      hint:"加速度を垂れた割合で割った値を二回で比べます。つないだ後は全長も変わります。",
      axes:[scale("つないだ後の垂下長さ",40,0,H," m")],
      grips:()=>[rail(0,nodes,gold)],
      draw([i],t){
        R(45,24,208,15,steel,dim);R(212,39,18,177,steel,bg);
        P(nodes,dim,1.4);
        for(const [u,v,col] of [[0,a.x,blue],[a.x,len,mint]]){
          const turn=clamp(len-H(i),u,v);
          P([knot(u,i),knot(turn,i),knot(v,i)],col,7);
        }
        for(const s of [a.x-a.z,len-b.z])C(...knot(s,i),3.5,bg,ink,1.5);
        const [u,v]=nodes[i];
        C(u,v,12,bg,gold,2);C(...knot(len,i),5,mint);
        W(125,100,len+" m",ink,19);
        for(const [j,r] of rows.entries()){
          const x=342+81*j,h=109*r.z/r.x,col=j?mint:blue;
          R(x-8,39,16,109,steel,bg,2);R(x-8,148-h*t,16,h*t,col,bg,2);
          W(x,20,r.x+" m",col,17);W(x,167,r.z+" m",col,16);
        }
        W(381,212,"h = "+n(H(i),3)+" m",gold,19);
      },
      live:([i])=>text("全長 @0 m、垂下長さ @1 m で @2% です。白点はつなぐ前に机の縁にあった位置です。",len,n(H(i),4),n(100*i/40)),
      judge([i]){
        const acc=g*i/40,ok=abs(acc-c.target)<.003;
        return {ok,note:text(ok?"新しいひもの初めの加速度は約 @0 m/s² です。垂れている割合で加速度が決まります。":"測った割合から約 @0 m/s² です。垂れた部分の重さで二本のひも全体を動かします。",n(acc,3))};
      }
    };
  });

  kit.inquiry.revise("rope-over-edge","加速度が違っても張力はそろう？",
    "長さの違う一様なロープを 1 本ずつ測ります。どちらも 1 m あたり 0.10 kg。滑らかな机の縁で手を放すと、初期加速度の大きい方が張力も大きいでしょうか。",c=>{
    const rows=pair(c.rows,(a,b)=>a.x<b.x);
    if(!rows)return {need:"長さの違うひもに替え、それぞれ垂らした長さと手を離した瞬間の加速度を記録します。"};
    // Each rope has 40 equal divisions, with its own length scale. Either end
    // can be grasped. The other end must follow without stretching the rope.
    const lip=k=>k?275:205,sign=k=>k?1:-1,Y=35;
    function at(k,i){
      const r=rows[k],h=r.x*(i+1)/40,a=r.ys[0]*h/r.z;
      return {h,a,force:.10*(r.x-h)*a};
    }
    const paths=rows.flatMap((r,k)=>{
      const x=lip(k),color=k?gold:mint;
      return [rail(k,line(38,x,Y+4.5,x,Y+175.5),color),
        rail(k,line(38,x+sign(k)*175.5,Y,x+sign(k)*4.5,Y),color)];
    });
    function rig(k,i,t){
      const r=rows[k],v=at(k,i),x=lip(k),s=sign(k),col=k?gold:mint;
      const X=u=>x+s*u,run=180*(1-v.h/r.x);
      const left=k?x+7:x-185;
      R(left,41,178,16,steel,dim,2);
      R(k?x+7:x-20,57,13,161,steel,bg,2);
      for(let q=1;q<40;q++){
        const d=4.5*q,l=q%5?3:7;
        L(X(d),22,X(d),22-l,dim,1.4);
        L(X(-14),Y+d,X(-14-l),Y+d,dim,1.4);
      }
      P([[X(run),Y],[x,Y],[x,215-run]],col,6);
      const offset=180*(v.h-r.z)/r.x;
      C(X(max(-offset,0)),Y+max(offset,0),3.4,bg,ink,1.5);
      W(X(103),82,(k?"B  ":"A  ")+r.x+" m",col,20);
      W(X(103),116,"h = "+n(v.h,3)+" m",ink,19);
      // Linked indicators use one scale for the two edge tensions.
      const stop=X(158-110*v.force*t/2);
      R(X(k?42:166),149,124,20,bg,steel,4);
      S(X(161),159,stop,159,7,5,col);
      L(stop,146,stop,172,ink,3);
      for(let j=0;j<=4;j++)L(X(158-27.5*j),177,X(158-27.5*j),184,dim,1.5);
      W(X(158),201,"0",dim,16);W(X(104),201,"T",col,18);W(X(48),201,"2 N",dim,16);
    }
    return {
      keys:rows.map(r=>r.k),
      ask:text("どちらの端でも引けます。手を放す瞬間、B の加速度を A より @0 m/s² 大きくします。誤差は 0.01 m/s² 以内、縁の張力差は 0.10 N 以内です。",c.target),
      hint:"各ロープの加速度は垂れた長さに比例します。測定値から換算できます。縁の張力が引くのは机上の部分です。長く垂らすと加速度と机上の質量はどう変わりますか。",
      axes:rows.map((r,k)=>scale(k?"B の垂れた長さ":"A の垂れた長さ",38,9,i=>r.x*(i+1)/40," m")),
      grips:()=>paths,
      draw(s,t){
        for(let k=0;k<2;k++)rig(k,s[k],t);
      },
      live(s){
        const h=rows.map((r,k)=>at(k,s[k]).h);
        return text("A は垂れた部分 @0 m、机上 @1 m。B は @2 m と @3 m。図は各ロープの全長に合わせた縮尺です。白い輪は測定時の机の縁です。",h[0],n(rows[0].x-h[0],3),h[1],n(rows[1].x-h[1],3));
      },
      judge(s){
        const u=at(0,s[0]),v=at(1,s[1]),delta=v.a-u.a;
        const gap=abs(delta-c.target)<=.01+1e-10,tied=abs(u.force-v.force)<=.1+1e-10;
        const reading=text("加速度の差 B − A は @0 m/s²。縁の張力は A が @1 N、B が @2 N。",n(delta,4),n(u.force,4),n(v.force,4));
        const why=!gap?"垂れた部分は全長の何割ですか。同じ長さを垂らしても加速度が同じとは限りません。":
          !tied?"加速度の差は条件内です。張力は机上の質量と加速度の積です。両方をもう 1 目盛りずつ垂らすとどうなりますか。":
          "B は加速度が大きくても、机上の質量は小さくなっています。張力を決めるのはその積です。";
        return {ok:gap&&tied,note:reading+why};
      }
    };
  });

  register("friction","消えたこすれ跡",
    "摩擦力が同じで、木片が静止する場合と滑る場合を測ります。どちらの紙に長い跡が残りますか。",c=>{
    const rows=pair(c.rows,(a,b)=>a.x===a.ys[0]&&b.x>b.ys[0]&&a.ys[0]===b.ys[0]);
    if(!rows)return {need:"押す力と摩擦力が等しい記録と、より強く押して摩擦力が同じ記録を集めます。"};
    rows.sort((a,b)=>a.n-b.n);
    const moving=rows.findIndex(r=>r.x>r.ys[0]);
    const X=j=>112+j*6.4,Y=i=>73+96*i;
    const paper=[0,1].flatMap(i=>seq(50,j=>[X(j),Y(i),i,j]));
    return {
      keys:rows.map(r=>r.k),
      ask:"滑る方の紙までローラーを運び、静止から最初の 1 秒間の跡を右に引きます。小目盛りは 0.05 m です。",
      hint:"摩擦力が同じでも押す力は異なります。差を 2 kg で割って加速度を求め、終速度と平均速度を区別します。",
      axes:[choice("記録紙",rows.map(r=>r.x+" N")),scale("跡の長さ",50,0,j=>j/20," m")],
      grips:()=>[pad(0,1,paper,gold)],
      draw([i,j],t){
        for(const [l,r] of rows.entries()){
          const y=Y(l),inked=i===l?j*t*t:0;
          W(56,y-14,r.x+" N",ink,18);
          A(28,y+13,80,y+13,mint);
          R(100,y-33,348,63,"#d9e3e4",steel,5);
          for(let s=0;s<=50;s++)L(X(s),y+17,X(s),y+(s%5?23:29),steel,s%5?1:1.7);
          for(const k of [-1,0,1])L(112,y+7*k,X(inked),y+7*k,bg,4);
          L(112,y-18,112,y+14,bg,3);
          if(i===l)R(X(j)-7,y-22,14,37,steel,bg,3);
        }
        W(275,18,"t = 1 s",dim,18);W(261,220,j/20+" m",gold,19);
      },
      live:([i,j])=>text("@0 N で押したときの跡は @1 m で、もう一方は出発点に残ります。",rows[i].x,j/20),
      judge([i,j]){
        const force=rows[i].x-rows[i].ys[0],ok=i===moving&&abs(force/4-j/20)<.02501;
        if(!force)return {ok:false,note:"こちらの合力は 0 N です。静止した木片は動き出さず、長い跡は残りません。"};
        return {ok,note:text(ok?"この加速度は @0 m/s² です。もう一方は同じ摩擦力でも机の上を滑りません。":"この加速度は @0 m/s² です。静止からの最初の 1 秒の平均の速さは、終わりの速さの半分です。",n(force/2))};
      }
    };
  });

  register("wall-friction","掲示板にどこまで布を掛けられる？",
    "板が滑らない境目とその一つ下で余裕を測ります。止まる側からさらに 6.5 N 締め、板の下に布を掛けます。ガイドは回転を防ぐだけで重さは支えません。",c=>{
    const rows=pair(c.rows,(a,b)=>a.i+1===b.i&&a.ys[0]<0&&b.ys[0]>=0);
    if(!rows)return {need:"支えられる設定と、その一つ下で支えられないときの余裕を測ります。"};
    const [a,b]=rows,slope=(b.ys[0]-a.ys[0])/(b.x-a.x);
    const weight=n(slope*b.x-b.ys[0]),cap=n(slope*(b.x+6.5)),F=i=>n(.4*i);
    const cloth=(u,v)=>n(2*(u+5)*(v+5)/100);
    const sheet=seq(13,u=>seq(13,v=>[237+8*u,92+8*v,u,v])).flat();
    const extra=max(...sheet.map(([, ,u,v])=>cloth(u,v)).filter(w=>w+weight<=cap+1e-7));
    const arrow=line(56,98,224,98,14);
    return {
      keys:rows.map(r=>r.k),
      ask:"左の矢印で、締めた後にまだ布を掛けていないときの摩擦力を示します。右の角を引き、1 m² 当たり 2 N の布を滑らない範囲で最も広げます。",
      hint:"締める力を増すと上限は上がりますが、板の重さは変わりません。二つの余裕の差から、さらに掛けられる重さを求め、幅と高さを決めます。",
      axes:[scale("板だけの摩擦力",56,30,F," N"),scale("布の幅",13,1,u=>(u+5)/10," m"),scale("布の高さ",13,1,v=>(v+5)/10," m")],
      grips:()=>[rail(0,arrow),pad(1,2,sheet,gold)],
      draw([i,u,v],t){
        R(19,13,19,210,steel,dim,3);R(40,109,34,93,steel,blue,3);
        A(143,159,75,159,blue,4);L(98,224,98,14,dim,1.5);ticks(arrow,1,5,6);
        A(98,224,98,arrow[i][1],mint,4);
        W(150,72,F(i)+" N",mint,18);
        const x=237+8*u,y=92+8*v;
        R(192,16,156,36,steel,blue,4);C(270,34,8,bg,blue);
        L(266,30,274,38,blue);L(266,38,274,30,blue);
        R(197,52,x-197,y-52,"#473927",gold,1);
        for(let k=1;k<5+u;k++)L(197+8*k,52,197+8*k,y,"#695d47",1);
        for(let k=1;k<5+v;k++)L(197,52+8*k,x,52+8*k,"#695d47",1);
        L(197,y,197+t*(x-197),y,gold,4);
        W(408,36,n(b.x+6.5)+" N",blue,18);
        W(408,93,(u+5)/10+" m",gold,18);W(408,136,(v+5)/10+" m",gold,18);
        W(323,220,cloth(u,v)/2+" m²",gold,19);
      },
      live:([i,u,v])=>text("布なしの摩擦力の予想は @0 N。右の布は幅 @1 m、高さ @2 m で、重さ @3 N が加わります。",F(i),(u+5)/10,(v+5)/10,cloth(u,v)),
      judge([i,u,v]){
        if(F(i)!==weight)return {ok:false,note:text("板だけの摩擦力を @0 N にしました。強く締めても重さは同じです。上向きの力は増えるでしょうか。",F(i))};
        const load=cloth(u,v),ok=load===extra;
        return {ok,note:text(ok?"重さ @0 N の布を加えて初めて、その分だけ静止摩擦力が増えます。強く締めることで増えたのは余裕です。":
          load>extra?"布は @0 N で、増えた余裕を超えます。幅と高さを掛けて負荷を見積もります。":
          "布は @0 N で、まだ余裕があります。片方しか伸ばせなくなったら、幅と高さの組み合わせを変えます。",load)};
      }
    };
  });

  register("stacked-block-friction","一緒に動ける限界線",
    "同じ荷物で、条件を満たす設定と押しすぎで滑る設定を測ります。二つの試算から台車の安全止めを復元します。",c=>{
    const rows=pair(c.rows,(a,b)=>a.x>=2&&a.x===b.x&&a.ys[0]>=3.5&&a.ys[0]<=3.92&&b.ys[0]>3.92);
    if(!rows)return {need:"同じ 2 kg 以上の荷で、滑らず 3.5 m/s² 以上になる設定と、押しすぎて滑る設定を測ります。"};
    const [a,b]=rows,limit=.4*9.8*a.x;
    const F=i=>n(a.z+(b.z-a.z)*i/50,3),demand=i=>a.ys[1]+(b.ys[1]-a.ys[1])*i/50;
    const clutch=line(50,47,180,426,180),sides=["上の荷を左へ","上の荷を右へ"];
    return {
      keys:rows.map(r=>r.k),
      ask:"接触面を押して摩擦の向きを変えます。台を右に押すとき、二回の力の間で一緒に動ける一番右の目盛りに止め具を移します。",
      hint:"荷物を右へ動かすのは摩擦力だけです。上限は荷物の重さの 0.4 倍で、それを越えると一緒に動くという仮定が成り立ちません。",
      axes:[choice("摩擦の向き",sides),scale("止め具の力",50,0,F," N")],
      grips:()=>[handle([0],230,86,v=>{v[0]=1-v[0];return v;},gold,{tap:true}),rail(1,clutch)],
      draw([d,i],t){
        R(124,27,212,59,steel,blue);R(82,86,298,53,bg,dim);
        W(229,45,a.x+" kg",blue,18);W(230,123,"3 kg",ink,17);
        const sign=d?1:-1;
        A(230,69,230+72*sign*t,69,gold);A(230,102,230-72*sign*t,102,gold);
        A(19,107,78,107,mint);L(76,142,390,142,dim,2);
        P(clutch,steel,7);ticks(clutch,1,5,8);const x=clutch[i][0];
        L(x,150,x,191,mint,2);P([[x-8,159],[x+8,159],[x,148]],mint,1,mint,true);
        W(62,211,a.z+" N",dim,18);W(232,211,F(i)+" N",mint,20);W(413,211,b.z+" N",dim,18);
      },
      live:([d,i])=>text("@0、押す力 @1 N。一緒に動くには荷物に @2 N の摩擦力が必要です。",sides[d],F(i),n(demand(i),3)),
      judge([d,i]){
        if(!d)return {ok:false,note:"荷物に働く水平力は摩擦力だけです。左向きなら、何が荷物を台とともに右へ加速させますか。"};
        const too=demand(i)>limit+.00001,ok=!too&&demand(i+1)>limit+.00001;
        return {ok,note:text(ok?"押す力 @0 N なら一緒に動けますが、もう一目盛り増やすと最大静止摩擦力を越えます。":too?"@0 N では滑ります。このとき試算した加速度は荷物の実際の加速度とは限りません。":"@0 N ではまだ余裕があります。次の目盛りで必要な摩擦力を確かめます。",F(i))};
      }
    };
  });

  register("two-rope-equilibrium","照明を支える力の三角形",
    "つり方を変えても重さは同じです。どちらかの索が過負荷の場合と、両方が範囲内の場合を測ります。左は 18 N、右は 32 N が上限です。",c=>{
    const safe=r=>r.ys[0]<=18&&r.ys[1]<=32;
    const rows=pair(c.rows,(a,b)=>safe(a)&&!safe(b));
    if(!rows)return {need:c.rows.some(safe)?"索を水平に近づけ、過負荷になる例を測ります。":"両方が上限内になるよう、右の索を鉛直に近づけてみます。"};
    const [a,b]=rows,Wt=b.ys[0]*sin(deg(b.x))+b.ys[1]*sin(deg(b.z));
    const H=a.ys[0]*cos(deg(a.x)),V=a.ys[0]*sin(deg(a.x)),top=210-4.6*Wt;
    return {
      keys:rows.map(r=>r.k),
      ask:"折れ点を動かし、上限内の左、右の張力を順に重力の始点へつなぎます。成分はそれぞれ 1 N 刻みで丸めます。",
      hint:"過負荷の記録の鉛直成分を足すと照明の重さです。新しいつり方では水平成分が打ち消し合います。角度は水平から測ります。",
      axes:[scale("左向き成分",18,4,i=>i," N"),scale("上向き成分",18,2,j=>j," N")],
      grips:a=>[xy(a,0,1,18,18,424,210,-4.6,-4.6)],
      draw([i,j],t){
        const x=424-4.6*i,y=210-4.6*j;
        for(const [k,r] of rows.entries()){
          const v=95+104*k;
          L(28,v,202,v,steel,2);
          for(const side of [-1,1]){
            const angle=deg(side<0?r.x:r.z),u=116+side*77*cos(angle),w=v-77*sin(angle);
            const color=r.ys[side<0?0:1]>(side<0?18:32)?red:side<0?mint:blue;
            L(u,w,116,v,color,3);C(u,w,5,steel,color);
            W(side<0?48:188,v+15,(side<0?r.x:r.z)+"°",color,17);
          }
          R(97,v-3,38,17,gold,steel,3);
        }
        W(339,24,n(Wt,1)+" N",gold,19);A(424,top,424,210,gold,3);
        for(let d=0;d<=8;d++){
          L(424-11.5*d,118,424-11.5*d,210,steel,1);
          L(332,210-11.5*d,424,210-11.5*d,steel,1);
        }
        L(x,y,x,210,dim,1.5);L(x,y,424,y,dim,1.5);
        A(424,210,x,y,mint,3);
        A(x,y,x+t*(424-x),y+t*(top-y),blue,3);
        W(270,150,j+" N ↑",ink,18);W(270,191,i+" N ←",ink,18);
      },
      live:([i,j])=>text("左の張力 @0 N、右の張力 @1 N。合力は上向きに @2 N 必要です。",n(hypot(i,j)),n(hypot(i,Wt-j)),n(Wt,1)),
      judge([i,j]){
        const ok=abs(i-H)<=.502&&abs(j-V)<=.502;
        return {ok,note:ok?text("水平成分はともに約 @0 N で逆向きです。鉛直成分の和 @1 N が重力とつり合います。",i,n(Wt,1)):
          text("左の矢印の長さは @0 N です。上限内の取り付け方の張力と角度の両方に合わせます。",n(hypot(i,j)))};
      }
    };
  });

  register("conveyor-friction","同じ熱でも積算計は逆回転？",
    "初速が異なるのに発熱量が等しい二つの箱を測ります。エネルギーを回収できる理想モーターにつないでみます。",c=>{
    const rows=pair(c.rows,(a,b)=>a.x!==b.x&&a.ys[0]===b.ys[0]);
    if(!rows)return {need:"ベルトの速さ 3 m/s より速い側と遅い側で測り、発熱量を比べます。"};
    const work=rows.map(r=>9-r.x*r.x+r.ys[0]),track=arc(72,355,125,85,145,395);
    return {
      keys:rows.map(r=>r.k),
      ask:"モーターの仕事は二回で大きさが等しく符号が逆です。二針の計器を回し、両方の箱をベルトに同調させます。正は供給、負は回収です。",
      hint:"モーターの仕事から熱を引くと、箱の運動エネルギーの変化です。2 kg の箱なら速さの二乗が運動エネルギーの数値です。",
      axes:[scale("1 回目の仕事",72,36,i=>i/2-18," J")],
      grips:()=>[rail(0,track,gold)],
      draw([i],t){
        for(const [l,r] of rows.entries()){
          const y=71+104*l,color=l?blue:gold,w=(i/2-18)*(l?-1:1),heat=r.ys[0];
          W(49,y-31,r.x+" m/s",color,17);
          W(171,y-31,(w>0?"+":"")+w+" J",color,19);
          R(25,y-9,200,23,steel,dim,11);
          for(const x of [37,213])C(x,y+2,7,bg,dim);
          const x=59+t*(r.x+3)*13;
          R(x-18,y-19,36,20,bg,color,4);
          L(96,y+26,96+heat*12,y+26,red,7);W(52,y+26,heat+" J",red,17);
        }
        C(355,125,93,steel,dim);C(355,125,75,bg,dim);
        dial(track,355,125,i,6,gold);
        const [x,y]=track[72-i];L(355,125,x,y,blue,2.5);C(x,y,4,blue);
        W(355,21,"0",ink,17);W(286,198,"−",ink,21);W(424,198,"+",ink,21);
        W(355,170,"J",ink,17);
      },
      live:([i])=>text("1 回目 @0 J、2 回目 @1 J。どちらも @2 J が熱に変わります。",i/2-18,18-i/2,rows[0].ys[0]),
      judge([i]){
        const ok=work.every((w,l)=>abs(w-(i/2-18)*(l?-1:1))<.25);
        if(rows[0].x**2+i/2-18<rows[0].ys[0])return {ok:false,note:"この向きでは最初の箱の運動エネルギーで熱と回収分をまかなえません。初めにベルトより速い箱を確かめます。"};
        return {ok,note:ok?text("箱の運動エネルギーの変化は順に @0 J と @1 J です。同じ発熱量をそれぞれに加えると計器の符号が逆になります。",...rows.map(r=>9-r.x**2)):
          text("この設定で最初の箱の終わりの運動エネルギーは @0 J です。初めの値に仕事を加え、熱を引いてベルトの速さに届くか確かめます。",rows[0].x**2+i/2-18-rows[0].ys[0])};
      }
    };
  });

  register("atwood","滑車の二重露光",
    "分銅を移して左皿を軽い側、重い側にします。左皿の質量が 4 kg 以上違い、張力が等しい二つを探します。",c=>{
    const rows=pair(c.rows,(a,b)=>a.x<5&&b.x>5&&b.x-a.x>=4&&a.ys[0]===b.ys[0]);
    if(!rows)return {need:"両端は合計 10 kg。つり合う点をまたいで左皿の差を 4 kg 以上にし、張力を比べます。"};
    rows.sort((a,b)=>a.n-b.n);
    const angle=rows.map(r=>(r.ys[0]/r.x-9.8)*.2*180/PI);
    const rings=[96,50].map(r=>arc(36,240,120,r,-180,0)),d=i=>5*(i-18);
    return {
      keys:rows.map(r=>r.k),
      ask:"半径 0.10 m の滑車で糸は滑りません。静止から 0.20 秒後の位置に二つの光点を真上から動かします。時計回りが正、1 目盛り 5° です。",
      hint:"左皿の上向きの合力は張力から重力を引いた値。静止からの移動距離は加速度と時間の二乗の積の半分で、外周の弧の長さに等しくなります。",
      axes:["外側の光点","内側の光点"].map(label=>scale(label,36,18,d,"°")),
      grips:()=>[rail(0,rings[0],gold),rail(1,rings[1],blue)],
      draw(a,t){
        C(240,120,104,steel,dim);C(240,120,82,bg,dim);
        L(240,120,240,15,ink,2);C(240,120,10,steel,ink);
        for(const [k,r] of rows.entries()){
          const b=k?blue:gold,rad=k?50:96,y=54+113*k;
          P(rings[k],dim,1.5);ticks(rings[k],1,3,5);
          const x=240+rad*sin(deg(d(a[k]))*t*t),v=120-rad*cos(deg(d(a[k]))*t*t);
          L(240,120,x,v,b,3);C(x,v,6,b,ink);
          W(65,y-18,"L "+r.x+" kg",b,18);W(411,y-18,"R "+(10-r.x)+" kg",b,18);
          W(64,y+12,(k?"Ⅱ  ":"Ⅰ  ")+d(a[k])+"°",b,18);
          L(374,y+15,450,y+15,dim,2);
          const size=18+r.ys[0];
          P(seq(13,i=>[375+size*i/13,y+15+(i%2?5:-5)]),b,2);
          L(375+size,y+6,375+size,y+24,b,3);
        }
        W(240,159,"r = 0.10 m",ink,18);W(240,188,"0.20 s",dim,18);
      },
      live:a=>text("外側は左皿 @0 kg で @1°、内側は左皿 @2 kg で @3°。二つの光点は別々の回の記録です。",rows[0].x,d(a[0]),rows[1].x,d(a[1])),
      judge(a){
        const k=a.findIndex((i,l)=>abs(d(i)-angle[l])>2.501);
        if(k<0)return {ok:true,note:text("張力はどちらも @0 N。分銅を入れ替えると左皿の加速度が逆向きになり、外周の動く距離は同じです。",rows[0].ys[0])};
        return {ok:false,note:text("左皿 @0 kg のとき上向きの合力は @1 N。正なら左皿が上がり時計回りです。向きと外周の弧の長さを確かめます。",rows[k].x,n(rows[k].ys[0]-rows[k].x*9.8))};
      }
    };
  });

  register("newton3","氷上の二段押しを再現",
    "二人の加速度計を読みます。二つの記録の力を続けて加えると、二人が押し合った後の氷の跡はどうなりますか。",c=>{
    const rows=pair(c.rows);
    if(!rows)return {need:"別々の二人の質量と加速度を測ります。"};
    const [a,b]=rows.map(r=>[60,80,40,75][r.x]),[F,G]=rows.map((r,i)=>r.ys[0]*(i?b:a));
    const T=[.4,.8,1.2][c.variant],dose=.2*(F*(T+.3)+G*(T+.1));
    const gap=dose*(1/a+1/b),center=b/(a+b),ratio=j=>(25+j)/100;
    const pivot=line(50,145,64,335,64),span=line(50,55,201,425,201);
    return {
      keys:rows.map(r=>r.k),
      ask:text("静止から記録順に各 0.2 秒ずつ一定の力で押し合い、さらに @0 秒滑ります。支点を重心に置き、広がった間隔を 0.05 m 刻みで復元します。",T),
      hint:"力は大きさが同じで逆向き。各区間の初めと終わりの速さの平均に時間を掛けます。次の区間に速さを引き継ぎ、重心は重い側に寄せます。",
      axes:[scale("左端から重心までの割合",50,25,j=>25+j,"%"),scale("広がった間隔",50,0,i=>i/20," m")],
      grips:()=>[rail(0,pivot,gold),rail(1,span,mint)],
      draw([j,i],t){
        const f=ratio(j),x=50+380*f;
        L(50,64,430,64,dim,5);ticks(pivot,1,5,6);
        C(50,64,sqrt(a)*1.8,steel,mint);C(430,64,sqrt(b)*1.8,steel,blue);
        P([[x,64],[x-13,84],[x+13,84],[x,64]],gold,3);
        W(58,24,a+" kg",mint,18);W(422,24,b+" kg",blue,18);
        W(240,23,(25+j)+"%",gold,18);
        const sec=t*(T+.4),moved=(F*(min(sec,.2)**2/2+.2*max(0,sec-.2))+
          G*(clamp(sec-.2,0,.2)**2/2+.2*max(0,sec-.4)))/dose;
        const left=240-94*f*i*moved/20,right=240+94*(1-f)*i*moved/20;
        L(240,103,240,174,gold,2);
        for(const [u,color,sign] of [[left,mint,-1],[right,blue,1]]){
          L(240,156,u,156,color,3);L(240,163,u,163,dim,1.5);
          C(u+sign*8,115,7,color);L(u+sign*8,122,u+sign*9,144,color,5);
          L(u+sign*9,144,u+sign*22,156,color,4);L(u+sign*9,144,u,156,color,3);
          L(u+sign*13,131,u+sign*33,122,color,3);
        }
        P(span,dim,2);ticks(span,1,5,8);
        L(55,201,55+7.4*i,201,mint,4);W(240,224,i/20+" m",ink,18);
      },
      live:([j,i])=>text("左 @0 kg が @1 m、右 @2 kg が @3 m 動き、間隔が @4 m 広がります。",a,n(i*ratio(j)/20,3),b,n(i*(1-ratio(j))/20,3),i/20),
      judge([j,i]){
        if(abs(center-ratio(j))>.005001)return {ok:false,note:text("1 m の棒で質量と腕の長さの積の差は @0 kg·m です。重心が動かないようにします。",n(abs(a*ratio(j)-b*(1-ratio(j)))))};
        const ok=abs(gap-i/20)<=.025001;
        return {ok,note:text(ok?"力は順に @0、@1 N。運動量の変化は同じ大きさで逆向きです。重心は動かず、離れた後も間隔は広がります。":"力は順に @0、@1 N。手を離した後も第 2 区間の終わりの速さで滑り続けます。",F,G)};
      }
    };
  });
})(window.ProbeLab);
