(function(kit){
  "use strict";
  const {register,axis,choice,rail,pad,handle,line}=kit.inquiry;
  const {L,A,C,R,P,W,S,wave,mint,gold,blue,red,violet,ink,dim,steel,bg}=kit.art.tools;
  const {clamp,snap,seq,n,text,deg,arc,pair,xy,scale,ticks,dial,cart}=kit.inquiryMech;
  const {abs,sin,cos,tan,sqrt,min,max,round,PI,hypot,atan2}=Math;

  register("uniform-accel","遺失的連拍影格",
    "量兩個相隔偶數秒的時刻。依兩張照片，還原正中間那一刻的車影與行進方向。",c=>{
    const rows=pair(c.rows,(a,b)=>b.x>a.x&&(b.x-a.x)%2===0);
    if(!rows)return {need:"保留一張車影，再拍相隔 2、4、6 或 8 秒的另一張。"};
    const [a,b]=rows,h=(b.x-a.x)/2,mid=a.x+h;
    const u=a.ys[0],v=b.ys[0],vertex=(u+v)/2+1.5*h*h,dir=1+Math.sign(v-u);
    const labels=["向左","折返","向右"],X=t=>55+38*t,Y=s=>205-7.45*s;
    const film=seq(8,i=>seq(48,j=>[X(i),Y(j/2),i,j])).flat();
    const lever=[[430,57],[430,122],[430,187]];
    return {
      keys:rows.map(r=>r.k),
      ask:"把中央車影拖回時間與位置圖，再撥右邊的方向桿。圓點代表瞬間停住。",
      hint:"等加速度時，中間瞬間的速度等於全段平均速度。前後兩段的位移會相差加速度乘半段時間的平方。",
      axes:[scale("中間時刻",8,0,i=>i," s"),scale("車影位置",48,20,i=>i/2," m"),choice("行進方向",labels,2)],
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
      live:([i,j,d])=>text("第 @0 秒，位置 @1 m，@2。",i,j/2,labels[d]),
      judge([i,j,d]){
        const f=j/2-u,g=v-j/2,change=(g-f)/(h*h);
        if(i!==mid)return {ok:false,note:text("車影設在 @0 s，前後曝光的時間間隔不同。",i)};
        if(j/2!==vertex)return {ok:false,note:text("兩段位移是 @0、@1 m，對應加速度 @2 m/s²，與滑車不符。",f,g,n(change))};
        if(d!==dir)return {ok:false,note:text("位置吻合。兩張照片相差 @0 m，請再看先後順序和速度方向。",v-u)};
        return {ok:true,note:text("中間瞬間速度是 @0 m/s。兩段位移的變化仍對應 −3 m/s²。",n((v-u)/(2*h)))};
      }
    };
  });

  register("freefall","失聯艙的方格碼表",
    "量兩個落距。用計時方格校準落距尺，再替同一個天體預報落下 2.5 m 所需的時間。",c=>{
    const rows=pair(c.rows,(a,b)=>b.x>a.x);
    if(!rows)return {need:"移動吸球座，記下兩個不同落距的落地時間。"};
    // Each displayed time has four significant digits. Compare candidate
    // clocks at the same precision. No hidden identifier enters this model.
    const possible=c.zs.map((g,i)=>i).filter(i=>rows.every(r=>
      Number(sqrt(2*r.x/c.zs[i]).toPrecision(4))===r.ys[0]));
    if(possible.length!==1)return {need:"再量一個不同落距，讓兩次記錄都指向同一個天體。"};
    const K=i=>n(.5+i*.10),T=j=>n(.5+j*.02);
    const ref=rows.reduce((s,r)=>s+r.x/r.ys[0]**2,0)/2;
    const bar=line(50,27,204,276,204),clock=arc(75,382,109,70,140,400);
    return {
      keys:rows.map(r=>r.k),
      ask:"方格邊長是秒數。拉下方換算尺，讓面積換回兩次落距，再轉碼表預報 2.5 m 的時間。",
      hint:"落距跟時間平方成正比。每平方秒對應的公尺數，是重力加速度的一半。",
      axes:[scale("每平方秒的落距",50,16,K," m/s²"),scale("預計落地時間",75,0,T," s")],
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
      live:([i,j])=>text("每平方秒 @0 m，兩筆換成 @1、@2 m。碼表 @3 s。",K(i),...rows.map(r=>n(K(i)*r.ys[0]**2)),T(j)),
      judge([i,j]){
        const k=K(i),time=T(j);
        if(abs(k-ref)>.0501)return {ok:false,note:text("長落距換成 @0 m。請把碼表秒數當成邊長，檢查方格面積。",n(k*rows[1].ys[0]**2))};
        if(abs(time-sqrt(2.5/ref))>.018)return {ok:false,note:text("換算尺吻合。照兩筆實測推算，@0 s 時會落下約 @1 m。",time,n(ref*time*time))};
        return {ok:true,note:text("兩次 h/t² 約為 @0 m/s²。乘二得到 g，符合@1，預計 @2 s 落地。",n(ref,3),c.zt[possible[0]],time)};
      }
    };
  });

  register("projectile","雙球同響",
    "找到射程相同、仰角相差至少 40° 的兩條球路。讓一顆球先飛，通過光閘時再釋放另一顆，兩球能同時落地嗎？",c=>{
    const rows=pair(c.rows,(a,b)=>b.x-a.x>=40&&a.ys[0]===b.ys[0]);
    if(!rows)return {need:"試拍一條低拋和一條高拋。找同一射程，角度至少相差 40°。"};
    const range=rows[0].ys[0],air=rows.map(r=>range/(14*cos(deg(r.x))));
    const names=rows.map(r=>r.x+"°"),base=k=>77+112*k;
    const pos=(k,u)=>[57+378*u,base(k)-7*4*10*sin(deg(rows[k].x))**2*u*(1-u)];
    const paths=rows.map((r,k)=>seq(100,i=>[...pos(k,i/100),k,i]));
    const delay=(k,i)=>air[k]*i/100;
    return {
      keys:rows.map(r=>r.k),
      ask:"把光閘移到先發球的軌跡上，調觸發位置，讓兩球落地相差最多 0.04 s。上下為兩個球道，橫軸是射程百分比。",
      hint:"用射程除以水平分速算各自的滯空時間。球在水平方向等速，走完幾成射程，就過了幾成飛行時間。",
      axes:[choice("先發球的仰角",names),scale("觸發位置",100,35,i=>i,"%")],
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
      live:([k,i])=>text("@0 先發，光閘在 @1 m。經過 @2 s 觸發 @3 的球。",names[k],n(range*i/100),n(delay(k,i),3),names[1-k]),
      judge([k,i]){
        const first=air[k],next=air[1-k]+delay(k,i),d=first-next;
        if(abs(d)<=.04)return {ok:true,note:text("先發球在 @0 s 落地，另一顆在 @1 s 落地。低拋的水平分速大，晚發仍能趕上。",n(first,3),n(next,3))};
        return {ok:false,note:text(d>0?"先發球晚到 @0 s，光閘讓另一顆太早出發了。":
          "先發球早到 @0 s。檢查是否選了飛得比較久的球先發，再比較等待時間。",n(abs(d),3))};
      }
    };
  });

  register("relative-motion","換令浮標",
    "量兩趟渡河，一趟漂到下游、一趟偏到上游，各偏離超過 1 m。只換一次操船設定，讓渡輪準時靠岸。",c=>{
    const mix=(a,b,h)=>(a*h+b*(60-h))/60;
    const route=(a,b,h)=>[mix(a.ys[0],b.ys[0],h),mix(a.ys[1],b.ys[1],h)];
    const valid=([s,d])=>s<=12+1e-8&&abs(d)<=1+1e-8;
    const rows=pair(c.rows,(a,b)=>a.ys[1]>1&&b.ys[1]<-1&&seq(54,j=>j+3).some(h=>valid(route(a,b,h))));
    if(!rows)return {need:"試用較快的船速，各量一次小偏角和大偏角。兩趟向相反側偏出 1 m 以上，混合航程要能在 12 s 內靠岸。"};
    const [a,b]=rows,X=d=>162+3.75*d,Y=h=>231.3-3.71*h;
    const reach=j=>a.ys[1]*(j+3)/60;
    return {
      keys:rows.map(r=>r.k),
      ask:"把浮標放在偏下游的航跡上，離船不超過 0.5 m。過標立即換另一設定，12 s 內到對岸，偏移至多 1 m。",
      hint:"第一趟走了河寬的幾分之幾，就用那一份航時與漂移。剩下的河寬改用第二趟。",
      axes:[scale("浮標往下游",45,24,i=>i," m"),scale("浮標離出發岸",54,0,j=>j+3," m")],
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
      live:([i,j])=>text("浮標在下游 @0 m、離出發岸 @1 m。第一段用 @2 m/s，第二段用 @3 m/s。",i,j+3,a.x,b.x),
      judge([i,j]){
        const miss=i-reach(j),[time,d]=route(a,b,j+3);
        if(abs(miss)>.5+1e-8)return {ok:false,note:text("浮標與船跡橫向相差 @0 m，船收不到換令訊號。",n(abs(miss)))};
        if(time>12+1e-8)return {ok:false,note:text("全程用了 @0 s。船在較慢那段走得太久。",n(time,3))};
        return {ok:valid([time,d]),note:text(valid([time,d])?"航時 @0 s，漂移 @1 m。兩段按河寬分配，漂移互相抵銷。":"航時 @0 s，漂移 @1 m。正值表示下游那段太長，負值表示換令太早。",n(time,3),n(d,3))};
      }
    };
  });

  register("ticker-tape","漏拍的兩枚穿孔針",
    "加速度不變，換兩種週期量第 4 到 5 孔的間距。缺口帶沿用這個加速度，找出最接近原週期的整毫秒。",c=>{
    const rows=pair(c.rows,(a,b)=>a.x===b.x&&a.z<b.z);
    if(!rows)return {need:"保持同一加速度，只換打點週期，留下兩筆孔距。"};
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
      ask:text("沿位置對時間曲線移動任一根針。兩針跟著節拍連動，試著還原第 4 到 5 孔相差 @0 mm 的那一次，週期取最近的整毫秒。",c.target),
      hint:"圖上橫向是時間，兩針尖的高度差代表孔距。從靜止起步，孔距除以週期平方會如何？比對兩條紙帶。",
      axes:[scale("每拍間隔",90,70,i=>10+i," ms")],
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
      live:([i])=>text("每拍 @0 ms，第 4 孔在 @1 ms，第 5 孔在 @2 ms。圖上兩針尖的位置各為 @3 和 @4 mm。",10+i,4*(10+i),5*(10+i),n(k*(10+i)**2*16/9,3),n(k*(10+i)**2*25/9,3)),
      judge([i]){
        const T=10+i,d=k*T*T,ok=abs(T-sqrt(c.target/k))<=.500001;
        return {ok,note:text(ok?"整毫秒設定預測孔距 @0 mm。走紙時間放大幾倍，孔距就放大那個倍數的平方。":"這個週期會打出約 @0 mm。比較兩筆孔距的比值，兩根針是否隔得太遠？",n(d,3))};
      }
    };
  });

  register("measurement-error","量尺接縫的多餘一截",
    "量兩個合長不超過 90 mm 的量塊，中間再塞 10 mm 墊片。把分次讀值接成一次讀值。",c=>{
    const rows=pair(c.rows,(a,b)=>a.x<b.x&&a.x+b.x<=90);
    if(!rows)return {need:"換兩個不同量塊，真長合計最多 90 mm，留空間給墊片。"};
    const [a,b]=rows,g=(b.ys[0]-a.ys[0])/(b.x-a.x),zero=a.ys[0]-g*a.x;
    const joint=line(25,210,170,36,170),spacer=line(20,265,170,443,170);
    const U=i=>i/10,V=j=>n(9.5+j/20),total=(i,j)=>n(a.ys[0]+b.ys[0]-U(i)+V(j));
    return {
      keys:rows.map(r=>r.k),
      ask:"左邊把兩條尺重疊，扣掉多算的零差。右邊調出 10 mm 墊片造成的讀值增量。",
      hint:"讀值的變化除以真長的變化，得到每毫米的刻距。用任一量塊就能往回找到零點。",
      axes:[scale("接縫的重疊量",25,5,U," mm"),scale("墊片的讀值增量",20,3,V," mm")],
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
      live:([i,j])=>text("接縫扣 @0 mm，墊片加 @1 mm，預測整組讀值 @2 mm。",U(i),V(j),total(i,j)),
      judge([i,j]){
        if(abs(U(i)-zero)>.049)return {ok:false,note:text("扣掉 @0 mm 後，兩塊每毫米的示值仍不同。只修正重複計入的零差。",U(i))};
        if(abs(V(j)-10*g)>.024)return {ok:false,note:text("接縫已對。按你設的墊片刻距，真長增加 1 mm，讀值增加 @0 mm。",n(V(j)/10,3))};
        return {ok:true,note:text("整組一次讀 @0 mm。零差只進入一次，刻距則作用在每一段。",total(i,j))};
      }
    };
  });

  register("terminal-velocity","變向的風層",
    "量兩種傘組的終端速率。兩傘從 30 m 高處並排等速下降，上層風向右 2 m/s，下層向左 1 m/s。找出風向改變的高度。",c=>{
    const rows=pair(c.rows,(a,b)=>a.ys[0]<b.ys[0]);
    if(!rows)return {need:"讓兩個不同的傘組各落下一次，保留它們的終端速率。"};
    const speed=rows.map(r=>r.ys[0]),goal=[1.2,-.8,1.5][c.variant];
    const drift=(h,v)=>(2*(30-h)-h)/v;
    const diff=h=>drift(h,speed[0])-drift(h,speed[1]);
    const X=x=>202+10*x,Y=h=>204-5.5*h,layer=seq(30,h=>[X(2*(30-h)/speed[0]),Y(h)]);
    return {
      keys:rows.map(r=>r.k),
      ask:text("抓慢傘航跡的折點，移動風層分界。向右為正，慢傘落點減快傘落點最接近 @0 m。兩傘隨風平移。",goal),
      hint:"同一層的厚度除以下降速率，就是風推著傘走的時間。上下層的水平位移方向相反。",
      axes:[scale("分界離地",30,0,i=>i," m")],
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
      live:([i])=>text("上層厚 @0 m，下層厚 @1 m。慢傘每秒降 @2 m，快傘每秒降 @3 m。",30-i,i,...speed),
      judge([i]){
        const d=diff(i),ok=abs(d-goal)<=abs(diff(0)-diff(.5))+1e-8;
        return {ok,note:text(ok?"兩落點相差 @0 m。慢傘在兩層都待得較久，因此順風與逆風效應都被放大。":"慢傘減快傘為 @0 m。要讓慢傘相對更往左，哪層的時間應增加？",n(d,3))};
      }
    };
  });

  register("motion-sensor","把回音路徑摺回來",
    "量到兩個不同時刻的等長回音。停板取樣時聲速為 340 m/s，取樣之間反射板先去再回，速率 1.7 m/s。",c=>{
    const rows=pair(c.rows,(a,b)=>a.x<b.x&&a.ys[0]===b.ys[0]);
    if(!rows)return {need:"在折返前和折返後各取樣，找兩筆相同的回音毫秒數。"};
    const [a,b]=rows,path=.34*a.ys[0],travel=1.7*(b.x-a.x);
    const X=x=>43+38*x;
    return {
      keys:rows.map(r=>r.k),
      ask:"上方帶動兩片板，讓聲程帶折回發聲口。下方只改反射板折返前抵達的最遠處。",
      hint:"上方折的是聲波的毫秒行程，下方折的是反射板的秒數行程。兩次取樣同位，中間不代表靜止。",
      axes:[scale("反射柱離發聲口",78,10,i=>i/10," m"),scale("板子最遠位置",100,10,j=>j/10," m")],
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
      live:([i,j])=>text("取樣位置 @0 m，板子再前進 @1 m，最遠處 @2 m。",i/10,(j-i)/10,j/10),
      judge([i,j]){
        if(abs(.2*i-path)>.1)return {ok:false,note:text("這根柱讓聲波來回 @0 m。回音紀錄含返回發聲口的路程。",i/5)};
        if(j<i)return {ok:false,note:"板子先遠離感測器，最遠處不會比取樣位置近。"};
        const ok=abs((j-i)/5-travel)<.1;
        return {ok,note:text(ok?"板子在兩次取樣間共走 @0 m。回音一樣，仍可能完成一趟往返。":"板子的往返距離設為 @0 m。核對速率乘兩次取樣相隔的秒數。",(j-i)/5)};
      }
    };
  });

  register("reaction-time","早一點踩，還是踩深一點？",
    "找相鄰兩檔初速，讓停車位置跨過 42 m。讓快車分兩趟重跑，分別只改反應時間、只改減速度，兩次都停回慢車的記號。",c=>{
    const rows=pair(c.rows,(a,b)=>a.i+1===b.i&&a.ys[0]<=42&&b.ys[0]>42);
    if(!rows)return {need:"從能在線前停下的初速往上量，讓下一檔剛好越過白線。"};
    const [a,b]=rows,v=b.x,target=a.ys[0],old=b.ys[0];
    const delay=i=>i/25,brake=j=>n(4.5+j/10),X=d=>32+8.6*d;
    const distances=(i,j)=>[old+v*(delay(i)-.8),old+v*v*(.5/brake(j)-.1)];
    const gate=seq(25,i=>[X(v*delay(i)),68]),pedal=arc(30,436,129,84,180,90);
    return {
      keys:rows.map(r=>r.k),
      ask:text("綠道移動踩踏位置，減速度仍是 5 m/s²。金道等 0.8 s 才踩，壓下踏板改減速度。兩趟都以 @0 m/s 出發，停點各離 @1 m 不超過 0.2 m。",v,target),
      hint:"兩趟都要少走同一段距離。反應每提早一秒就省掉一秒的等速路程。煞車距離則是初速平方除以兩倍減速度。",
      axes:[scale("綠道反應時間",25,20,delay," s"),scale("金道減速度大小",30,5,brake," m/s²")],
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
      live:([i,j])=>text("綠道 @0 s 後踩踏，空走 @1 m。金道空走 @2 m，減速度 @3 m/s²。紅線在 42 m，短灰線是快車原停點。",delay(i),n(v*delay(i)),n(.8*v),brake(j)),
      judge([i,j]){
        const [green,goldRun]=distances(i,j),ok=abs(green-target)<=.200001&&abs(goldRun-target)<=.200001;
        return {ok,note:text(ok?"兩趟各在 @0、@1 m 停下。第一趟縮短等速空走，第二趟縮短減速滑行。":
          abs(green-target)>.200001?"停在 @0、@1 m。綠道只能改變煞車前的距離，先用速度乘提早的秒數。":
          "停在 @0、@1 m。第二趟不能提早踩踏，請從目標距離扣掉原來的空走距離。",n(green,3),n(goldRun,3))};
      }
    };
  });

  register("chase-and-meet","超車底片顯影室",
    "把原前車叫 A、原後車叫 B。量到兩張位置差為零的照片，復原兩次超車的順序與中間最大的車距。",c=>{
    const rows=pair(c.rows,(a,b)=>a.x<b.x&&a.ys[0]===0&&b.ys[0]===0);
    if(!rows)return {need:"找到一次並排後，在位置差先變負又回升的另一端再拍一張並排照片。"};
    const [a,b]=rows,gap=(b.x-a.x)**2/4;
    const gate=(i,x)=>handle([i],x,84,v=>{v[i]=1-v[i];return v;},i?gold:blue,{tap:true});
    const who=i=>i?"B":"A",film=line(32,240,190,240,46);
    return {
      keys:rows.map(r=>r.k),
      ask:"點兩扇快門，指定各次超到前方的車。拉開中央底片，標出兩次並排之間最大的車距。",
      hint:"兩次並排之間，位置差的變化率在中途成為零。這一刻兩車同速，把各自的位置算出來。",
      axes:[choice("首次超車",["A","B"]),choice("再次超車",["A","B"],1),scale("最遠車距",32,6,i=>i/2," m")],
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
      live:([f,l,i])=>text("首次 @0 超車，再來 @1 超車，中間車距最大 @2 m。",who(f),who(l),i/2),
      judge([f,l,i]){
        if(f!==1||l!==0)return {ok:false,note:text("在 @0 s，A 速率是 @1 m/s，B 是 10 m/s。並排時，誰會先跨到前方？",rows[f].x,2*rows[f].x)};
        const ok=i/2===gap;
        return {ok,note:text(ok?"最大車距 @0 m。兩車此刻都以 10 m/s 前進，A 隨後繼續加速。":"超車順序吻合，@0 m 的車距還不合。A 從前方 16 m 起步，別漏了這段。",i/2)};
      }
    };
  });

  register("vernier-micrometer","磨掉的兩條刻線",
    "整毫米先不變，換兩個游標序號量讀。依據兩次讀數，補回目標厚度真正重合的主尺線和游標線。",c=>{
    const rows=pair(c.rows,(a,b)=>a.x===b.x&&a.z<b.z);
    if(!rows)return {need:"主尺整毫米保持相同，改變一次重合線序號，量兩次。"};
    const [a,b]=rows,step=(b.ys[0]-a.ys[0])/(b.z-a.z);
    const X=x=>24+7.2*x,Y=i=>X(c.target+(1-step)*i);
    const main=seq(52,i=>[X(i+7),53]),fine=seq(49,j=>[Y(j),132]);
    return {
      keys:rows.map(r=>r.k),
      ask:text("厚度 @0 mm。拖上鏡讓兩面鏡各跨相同格數，下鏡可單動。找到上下兩尺真正重合的一對刻線。",c.target),
      hint:"用兩筆小數差除以序號差，求主尺與游標每格的長度差。找到重合處時，整毫米要從游標的零線讀。",
      axes:[scale("重合的主尺位置",52,1,i=>i+7," mm"),axis("游標線號",49,3)],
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
      live:([i,j])=>text("主尺 @0 mm，游標第 @1 線。零線代表的厚度為 @2 mm。",7+i,j,c.target),
      judge([i,j]){
        const d=7+i-c.target-j*(1-step),ok=abs(d)<.009;
        return {ok,note:text(ok?"重合處在主尺 @0 mm。厚度要回到零線讀，游標每格補 @1 mm。":"主尺 @0 mm 的線仍未重合。副尺每格比主尺短 @1 mm，偏差會逐格累積。",i+7,n(step,3))};
      }
    };
  });

  register("inertia","車距三角拼片",
    "找時間加倍、車距變四倍的兩筆照片。用短時間的速差圖當拼片，復原長時間的圖。",c=>{
    const rows=pair(c.rows,(a,b)=>a.x>0&&2*a.x===b.x&&4*a.ys[0]===b.ys[0]);
    if(!rows)return {need:"放手後先拍一張，再經過一樣長的時間拍第二張。兩車都還在向前，或慢車剛停。"};
    const [a,b]=rows,v=2*a.ys[0]/a.x,px=19;
    const lever=line(32,430,196,430,44);
    return {
      keys:rows.map(r=>r.k),
      ask:"拉右端決定最後的速差。點左邊的拼片翻面，把四個等面積三角形拼成長時間的速差圖。",
      hint:"速差從零均勻增加，三角形面積就是車距。時間加倍時，底和高各變幾倍？",
      axes:[scale("末速差",32,4,i=>i/4," m/s"),choice("中間拼片",["正放","翻面"])],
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
      live:([i,j])=>text(j?"末速差 @0 m/s，中央拼片已翻面，長時間的車距是 @1 m。":"末速差 @0 m/s，中央拼片正放，長時間的車距是 @1 m。",i/4,b.ys[0]),
      judge([i,j]){
        const d=b.x*i/8;
        if(!j)return {ok:false,note:text("拼片重疊了，還有 @0 m 的面積沒有鋪到。",a.ys[0])};
        const ok=abs(d-b.ys[0])<.001;
        return {ok,note:text(ok?"四片合起來是 @0 m。時間和速差都加倍，車距才會變成四倍。":"這條白線下的面積代表 @0 m，尚未蓋到四片的共同斜邊。",d)};
      }
    };
  });

  register("newton2","配一把加速度秤",
    "同一個密封箱用兩種拉力量加速度。用兩筆差量校秤，再試算加裝 0.5 kg 後要怎樣拉。",c=>{
    const rows=pair(c.rows,(a,b)=>b.x>a.x);
    if(!rows)return {need:"換拉力，讓加速度計留下兩個不同的示值。"};
    const [a,b]=rows,df=b.x-a.x,da=n(b.ys[0]-a.ys[0],4);
    const possible=c.zs.filter(m=>rows.every(r=>Number(((r.x-2)/m).toPrecision(4))===r.ys[0]));
    if(possible.length!==1)return {need:"再量相差大些的拉力，讓質量判讀明確。"};
    const tray=line(3,53,138,203,138),cord=line(44,260,149,454,149);
    return {
      keys:rows.map(r=>r.k),
      ask:"沿左架調整標準砝碼，讓質量乘加速度差等於拉力差。右邊拉裝貨車，預測向右加速 1.5 m/s² 所需的力。",
      hint:"兩次的阻力都是 2 N，相減時會消去。真的拉車時，阻力仍在。",
      axes:[scale("標準砝碼",3,0,i=>c.zs[i]," kg"),scale("裝貨後的拉力",44,8,i=>i/4," N")],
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
      live:([i,j])=>text("標準質量 @0 kg，乘加速度差為 @1 N。裝貨後拉力 @2 N。",c.zs[i],n(c.zs[i]*da,3),j/4),
      judge([i,j]){
        const m=c.zs[i],f=j/4;
        if(m!==possible[0])return {ok:false,note:text("這些砝碼換算出 @0 N 的拉力差，和兩筆測力環的差不合。",n(m*da,3))};
        const acc=(f-2)/(m+.5),ok=abs(acc-1.5)<.001;
        return {ok,note:text(ok?"加上 0.5 kg 後，加速度 @0 m/s²。阻力在比較時抵銷，出車時仍要克服。":"加裝後只能得到 @0 m/s²，請核對新增的質量和反向阻力。",n(acc,3))};
      }
    };
  });

  register("incline","一片墊子各擔一半",
    "坡角不變，換兩種襯墊量測。若兩種墊面各承受一半正向力，重建它們合起來推箱子的力。",c=>{
    const rows=pair(c.rows,(a,b)=>a.x===b.x&&a.z<b.z);
    if(!rows)return {need:"固定坡角，抽換襯墊。需要兩筆正向力相同、加速度不同的紀錄。"};
    const [a,b]=rows,th=deg(a.x),co=cos(th),si=sin(th);
    const N=(a.ys[1]+b.ys[1])/2,acc=(a.ys[0]+b.ys[0])/2;
    const F=i=>n(-10+i/2),G=j=>n(10+j/2);
    const project=(i,j)=>[G(j)*co-F(i)*si,F(i)*co+G(j)*si];
    const X=212,Y=208;
    return {
      keys:rows.map(r=>r.k),
      ask:"箱子仍往下滑。拖動接觸合力箭尖，讓正向力不變，摩擦力等於兩次平均值。右、上為正，每格 0.5 N。",
      hint:"接觸力加上 19.6 N 的重力，應指向斜坡方向。加速度也取兩次量到的平均。",
      axes:[scale("接觸力向右分量",24,20,F," N"),scale("接觸力向上分量",22,0,G," N")],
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
      live:([i,j])=>text("右 @0 N，上 @1 N。正向投影 @2 N，沿坡向上 @3 N。",F(i),G(j),...project(i,j).map(v=>n(v))),
      judge([i,j]){
        const [p,q]=project(i,j),aNow=9.8*si-q/2;
        if(abs(p-N)>.36)return {ok:false,note:text("正向投影 @0 N，換墊面不該改變箱子壓向坡面的力。",n(p))};
        const ok=abs(aNow-acc)<=.18;
        return {ok,note:text(ok?"沿坡加速度 @0 m/s²。兩種墊各承一半正向力，摩擦力也各取原來的一半。":"這股接觸力會使沿坡加速度成為 @0 m/s²，請核對兩筆的平均。",n(aNow))};
      }
    };
  });

  register("incline-applied-force","失去正負號的剪力夾",
    "找到不需摩擦的一檔，再各量比它強、比它弱的一檔。剪力夾只留下大小，請補回兩次摩擦的方向。",c=>{
    let rows;
    for(const r of c.rows){
      const seen=c.rows.slice(0,r.n),zero=seen.find(d=>!d.ys[0]);
      if(zero){
        const sides=pair(seen,(a,b)=>a.x<zero.x&&b.x>zero.x);
        if(sides){rows=[...sides,zero];break;}
      }
    }
    if(!rows)return {need:"先找到剪力夾讀零的上拉力。再用更小和更大的拉力各量一次。"};
    const F=i=>n(i*.4-8),at=(k,f)=>[123+234*k+10*f*cos(PI/6),120-5*f];
    const tracks=[0,1].map(k=>seq(40,i=>at(k,F(i))));
    return {
      keys:rows.map(r=>r.k),
      ask:"沿兩塊斜板各拉一支靜摩擦箭頭，讓兩箱都平衡。上坡為正，箭頭長度要符合剪力夾。",
      hint:"用讀零那次當基準。上拉力若少了一點，靜摩擦力就得補上。若拉過頭呢？",
      axes:[scale("較小拉力的摩擦",40,20,F," N"),scale("較大拉力的摩擦",40,20,F," N")],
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
      live:([i,j])=>text("以上坡為正，兩次摩擦依序是 @0 N、@1 N。",F(i),F(j)),
      judge(a){
        for(let k=0;k<2;k++){
          const r=rows[k],rem=n(r.x+F(a[k])-rows[2].x);
          if(abs(abs(F(a[k]))-r.ys[0])>.05)return {ok:false,note:text("拉 @0 N 時，箭頭的長度和夾子的實測還不一致。",r.x)};
          if(rem!==0)return {ok:false,note:text("拉 @0 N 時仍有 @1 N 淨力。大小對了，請再看滑動趨勢。",r.x,rem)};
        }
        return {ok:true,note:text("兩次都把沿坡合力補回零。跨過 @0 N 的上拉力時，靜摩擦力反向了。",rows[2].x)};
      }
    };
  });

  register("table-hanger","少一包砂，還會下降嗎",
    "從靜止放手，量最後不動與第一個會動的相鄰砂量。這次讓重籃先下降，再輕輕取下多出的砂，繩張力會是多少？",c=>{
    const rows=pair(c.rows,(a,b)=>a.i+1===b.i&&a.ys[0]===0&&b.ys[0]>0);
    if(!rows)return {need:"取相鄰的兩檔含砂質量，一檔放手後仍不動，下一檔剛開始下降。"};
    const [a,b]=rows,f=b.x*9.8-(b.x+4)*b.ys[0],T=i=>n(12+i/10);
    const meter=line(40,351,35,351,191);
    return {
      keys:rows.map(r=>r.k),
      ask:text("取下 @0 kg，木塊還在滑。上下移動彈簧秤上的卡環，預測此刻張力，選最近的 0.1 N。",n(b.x-a.x)),
      hint:"用第一筆會動的加速度求動摩擦力。取砂後先算整體加速度，再單看下降的籃子。",
      axes:[scale("滑動中的張力",40,12,T," N")],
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
      live:([i])=>text("籃子 @0 kg，預測張力 @1 N。向下的重力比張力多 @2 N。",a.x,T(i),n(a.x*9.8-T(i))),
      judge([i]){
        const crate=(T(i)-f)/4,basket=9.8-T(i)/a.x;
        const expected=a.x*(9.8-(a.x*9.8-f)/(4+a.x)),ok=abs(T(i)-expected)<=.05001;
        return {ok,note:ok?text("張力約 @0 N。取砂後仍是動摩擦，籃子和木塊的加速度大小相同。",n(expected)):
          text("木塊向右 @0 m/s²，籃子向下 @1 m/s²。兩者由同一條繩連著，這組張力不自洽。",n(crate,3),n(basket,3))};
      }
    };
  });

  register("rope-over-edge","接長後的桌緣繩結",
    "取兩條總長不同的均勻繩，各量一次。把相同材質、相同粗細的兩條接起來，重現指定起動加速度。",c=>{
    const rows=pair(c.rows,(a,b)=>a.x<b.x);
    if(!rows)return {need:"再換一條總長不同的繩，記錄各自的懸空長度和放手瞬間加速度。"};
    const [a,b]=rows,len=a.x+b.x,g=rows.reduce((s,r)=>s+r.ys[0]*r.x/r.z,0)/2;
    const H=i=>len*i/40;
    const knot=(s,i)=>{
      const u=(s+H(i)-len)*210/len;
      return [258+min(0,u),16+max(0,u)];
    };
    const nodes=seq(40,i=>knot(a.x,i));
    return {
      keys:rows.map(r=>r.k),
      ask:text("抓接繩結沿桌面或桌邊拉動，忽略結的質量。放手瞬間的加速度要達 @0 m/s²。",c.target),
      hint:"每次把加速度除以懸空比例，結果應接近。接繩後，對照的總長也要跟著改。",
      axes:[scale("接繩後的懸空長度",40,0,H," m")],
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
      live:([i])=>text("總長 @0 m，懸空 @1 m，占 @2%。白點是接繩前的桌緣記號。",len,n(H(i),4),n(100*i/40)),
      judge([i]){
        const acc=g*i/40,ok=abs(acc-c.target)<.003;
        return {ok,note:text(ok?"新繩放手時約 @0 m/s²。加速度由懸空長度占全長的比例決定。":"按實測比例估得 @0 m/s²。桌邊以外的重量在拉動兩條繩的總質量。",n(acc,3))};
      }
    };
  });

  kit.inquiry.revise("rope-over-edge","加速度不同，桌緣張力卻相近",
    "選兩條長度不同的均勻繩，各量一次。兩繩每公尺都是 0.10 kg，分別搭在光滑桌邊。放手瞬間，加速度較大的那條，張力就較大嗎？",c=>{
    const rows=pair(c.rows,(a,b)=>a.x<b.x);
    if(!rows)return {need:"再換一條總長不同的繩，記錄各自的懸空長度和放手瞬間加速度。"};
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
      ask:text("每條繩都能拉動任一端。放手時 B 的加速度要比 A 多 @0 m/s²，允差 0.01 m/s²。兩邊桌緣張力相差不超過 0.10 N。",c.target),
      hint:"各繩的加速度與垂長成正比，可用實測值換算。桌緣張力只需拉動桌面上那段。垂長增加時，加速度和桌面上的質量怎麼變？",
      axes:rows.map((r,k)=>scale(k?"B 垂長":"A 垂長",38,9,i=>r.x*(i+1)/40," m")),
      grips:()=>paths,
      draw(s,t){
        for(let k=0;k<2;k++)rig(k,s[k],t);
      },
      live(s){
        const h=rows.map((r,k)=>at(k,s[k]).h);
        return text("A 垂下 @0 m，桌上 @1 m。B 垂下 @2 m，桌上 @3 m。兩圖各按全長縮放，白圈是原桌緣記號。",h[0],n(rows[0].x-h[0],3),h[1],n(rows[1].x-h[1],3));
      },
      judge(s){
        const u=at(0,s[0]),v=at(1,s[1]),delta=v.a-u.a;
        const gap=abs(delta-c.target)<=.01+1e-10,tied=abs(u.force-v.force)<=.1+1e-10;
        const reading=text("加速度 B 減 A 為 @0 m/s²。桌緣張力 A @1 N、B @2 N。",n(delta,4),n(u.force,4),n(v.force,4));
        const why=!gap?"先看兩繩各垂下全長的幾分之幾。相同垂長不一定有相同加速度。":
          !tied?"加速度差已符合。桌面上那段質量乘加速度才是張力。兩條繩都多垂一格，張力會怎麼變？":
          "B 的加速度較大，但桌面上要拉動的質量較小。張力看兩者的乘積。";
        return {ok:gap&&tied,note:reading+why};
      }
    };
  });

  register("friction","找回沒有留下的擦痕",
    "量到相同的摩擦力，一次木塊不動，一次已滑動。哪一張拓印應該留下長痕？",c=>{
    const rows=pair(c.rows,(a,b)=>a.x===a.ys[0]&&b.x>b.ys[0]&&a.ys[0]===b.ys[0]);
    if(!rows)return {need:"找一筆推力等於摩擦力的紀錄，再找推力較大、摩擦力仍相同的另一筆。"};
    rows.sort((a,b)=>a.n-b.n);
    const moving=rows.findIndex(r=>r.x>r.ys[0]);
    const X=j=>112+j*6.4,Y=i=>73+96*i;
    const paper=[0,1].flatMap(i=>seq(50,j=>[X(j),Y(i),i,j]));
    return {
      keys:rows.map(r=>r.k),
      ask:"把滾墨頭帶到會滑的那一列，向右印出從靜止開始第 1 秒內的擦痕。每小格 0.05 m。",
      hint:"摩擦力相同，推力卻不同。先相減，再用 2 kg 求加速度，別把末速當平均速度。",
      axes:[choice("拓印紙",rows.map(r=>r.x+" N")),scale("擦痕長度",50,0,j=>j/20," m")],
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
      live:([i,j])=>text("推力 @0 N 的拓印長 @1 m，另一張留在起點。",rows[i].x,j/20),
      judge([i,j]){
        const force=rows[i].x-rows[i].ys[0],ok=i===moving&&abs(force/4-j/20)<.02501;
        if(!force)return {ok:false,note:"這一張合力是 0 N，木塊從靜止出發，墨頭不會留下長痕。"};
        return {ok,note:text(ok?"這一張加速度 @0 m/s²。另一張雖有相同摩擦力，卻沒有沿桌面滑動。":"這一張加速度 @0 m/s²。從靜止開始，這一秒內的平均速率只有末速率一半。",n(force/2))};
      }
    };
  });

  register("wall-friction","展板還能掛多大的布條？",
    "量到展板剛好不滑和小一檔的夾力餘量。從剛好夾住再加 6.5 N 夾力，在板下掛布。導槽限制轉動，不分擔重量。",c=>{
    const rows=pair(c.rows,(a,b)=>a.i+1===b.i&&a.ys[0]<0&&b.ys[0]>=0);
    if(!rows)return {need:"讓一檔剛好能夾住，並量小一檔夾不住時的餘量。"};
    const [a,b]=rows,slope=(b.ys[0]-a.ys[0])/(b.x-a.x);
    const weight=n(slope*b.x-b.ys[0]),cap=n(slope*(b.x+6.5)),F=i=>n(.4*i);
    const cloth=(u,v)=>n(2*(u+5)*(v+5)/100);
    const sheet=seq(13,u=>seq(13,v=>[237+8*u,92+8*v,u,v])).flat();
    const extra=max(...sheet.map(([, ,u,v])=>cloth(u,v)).filter(w=>w+weight<=cap+1e-7));
    const arrow=line(56,98,224,98,14);
    return {
      keys:rows.map(r=>r.k),
      ask:"左圖拖箭尖，標出夾緊後還沒掛布時的實際摩擦力。右圖拉布角，掛上每平方公尺重 2 N 的布，讓不滑落的面積最大。",
      hint:"夾力增加，上限跟著變，但空板重量不變。用兩次餘量的差推算加緊後能多掛多少重量，再分配寬和高。",
      axes:[scale("空板摩擦力",56,30,F," N"),scale("布寬",13,1,u=>(u+5)/10," m"),scale("布高",13,1,v=>(v+5)/10," m")],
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
      live:([i,u,v])=>text("未掛布時的摩擦力預測為 @0 N。右圖布寬 @1 m、高 @2 m，另加 @3 N 重量。",F(i),(u+5)/10,(v+5)/10,cloth(u,v)),
      judge([i,u,v]){
        if(F(i)!==weight)return {ok:false,note:text("空板摩擦力設為 @0 N。夾緊後重量沒變，向上支持要增加嗎？",F(i))};
        const load=cloth(u,v),ok=load===extra;
        return {ok,note:text(ok?"布重 @0 N，靜摩擦力才會增加同樣多。加緊夾具提供的是餘量。":
          load>extra?"布重 @0 N，已超過新增的餘量。把布的兩邊長度相乘估算負擔。":
          "布重 @0 N，還有空間。只伸長一邊可能卡住，試著重新分配寬和高。",load)};
      }
    };
  });

  register("stacked-block-friction","找出同步保險線",
    "同樣的貨物，一次符合載重與加速要求，另一次推得太強會打滑。用這兩筆同步試算，修復底板上的保險扣。",c=>{
    const rows=pair(c.rows,(a,b)=>a.x>=2&&a.x===b.x&&a.ys[0]>=3.5&&a.ys[0]<=3.92&&b.ys[0]>3.92);
    if(!rows)return {need:"同一批至少 2 kg 的貨物，找一次不滑且加速度達 3.5 m/s² 的試算，另量一次推到會打滑的情況。"};
    const [a,b]=rows,limit=.4*9.8*a.x;
    const F=i=>n(a.z+(b.z-a.z)*i/50,3),demand=i=>a.ys[1]+(b.ys[1]-a.ys[1])*i/50;
    const clutch=line(50,47,180,426,180),sides=["上層向左","上層向右"];
    return {
      keys:rows.map(r=>r.k),
      ask:"點接觸面翻轉摩擦方向。拖動保險扣，在兩次推力間找出仍可同步的最右一格。向右推底板。",
      hint:"貨物只有摩擦力能帶它向右。上限為貨重的 0.4 倍，超過時同步試算就不再成立。",
      axes:[choice("摩擦方向",sides),scale("保險扣的推力",50,0,F," N")],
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
      live:([d,i])=>text("@0，推力 @1 N。若同步，貨物需要 @2 N 摩擦力。",sides[d],F(i),n(demand(i),3)),
      judge([d,i]){
        if(!d)return {ok:false,note:"上層只有摩擦力。若向左，哪股力會讓貨物隨底板一起往右加速？"};
        const too=demand(i)>limit+.00001,ok=!too&&demand(i+1)>limit+.00001;
        return {ok,note:text(ok?"推力 @0 N 仍能同步，再增加一格就超過靜摩擦上限。":too?"@0 N 會打滑。這時試算的加速度不能當成貨物的實際加速度。":"@0 N 下仍有餘量，再試下一格的摩擦需求。",F(i))};
      }
    };
  });

  register("two-rope-equilibrium","吊燈的力三角",
    "換個掛法，重量不變。量一次有索超載、一次兩索都合格的掛法。左限 18 N，右限 32 N。",c=>{
    const safe=r=>r.ys[0]<=18&&r.ys[1]<=32;
    const rows=pair(c.rows,(a,b)=>safe(a)&&!safe(b));
    if(!rows)return {need:c.rows.some(safe)?"再試較平的繩索，找出一組超載讀數。":"找一組兩索都合格的記錄。試著讓右索接近鉛直。"};
    const [a,b]=rows,Wt=b.ys[0]*sin(deg(b.x))+b.ys[1]*sin(deg(b.z));
    const H=a.ys[0]*cos(deg(a.x)),V=a.ys[0]*sin(deg(a.x)),top=210-4.6*Wt;
    return {
      keys:rows.map(r=>r.k),
      ask:"拖動折點，把合格的左索力、右索力依次接到燈重的起點。橫、直分力各取最近的 1 N。",
      hint:"先用超載紀錄的兩個鉛直分力還原燈重。新掛法中水平分力要相消，左索的角度從水平量。",
      axes:[scale("左索向左",18,4,i=>i," N"),scale("左索向上",18,2,j=>j," N")],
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
      live:([i,j])=>text("左索 @0 N，右索 @1 N。兩索需合力向上 @2 N。",n(hypot(i,j)),n(hypot(i,Wt-j)),n(Wt,1)),
      judge([i,j]){
        const ok=abs(i-H)<=.502&&abs(j-V)<=.502;
        return {ok,note:ok?text("兩索水平分力都約 @0 N，方向相反。鉛直和 @1 N，正好抵銷燈重。",i,n(Wt,1)):
          text("現在左索長度代表 @0 N。請對照合格掛法的左索張力和仰角，兩者都要相符。",n(hypot(i,j)))};
      }
    };
  });

  register("conveyor-friction","同樣熱，電表倒轉？",
    "兩箱初速不同卻留下同樣的熱。量出這一對，試著接上能回收能量的理想馬達。",c=>{
    const rows=pair(c.rows,(a,b)=>a.x!==b.x&&a.ys[0]===b.ys[0]);
    if(!rows)return {need:"分別從帶速 3 m/s 的兩側取樣，比較兩次熱量是否相同。"};
    const work=rows.map(r=>9-r.x*r.x+r.ys[0]),track=arc(72,355,125,85,145,395);
    return {
      keys:rows.map(r=>r.k),
      ask:"馬達對兩趟做的功等大反向。轉動雙針電表，讓兩箱最後都跟帶同步。正為供能，負為回收。",
      hint:"馬達做的功，一部分變成熱，剩下才改變箱子的動能。2 kg 箱的動能數值就是速率的平方。",
      axes:[scale("第一趟馬達功",72,36,i=>i/2-18," J")],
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
      live:([i])=>text("第一趟 @0 J，第二趟 @1 J。兩箱各有 @2 J 變成熱。",i/2-18,18-i/2,rows[0].ys[0]),
      judge([i]){
        const ok=work.every((w,l)=>abs(w-(i/2-18)*(l?-1:1))<.25);
        if(rows[0].x**2+i/2-18<rows[0].ys[0])return {ok:false,note:"照這個方向回收，第一箱的初動能連發熱與回收都不夠。先看哪箱原本比帶快。"};
        return {ok,note:ok?text("第一趟箱子動能改變 @0 J，第二趟改變 @1 J。相同的熱量，加上不同的動能變化，使電表反轉。",...rows.map(r=>9-r.x**2)):
          text("照此設定，第一箱的末動能會是 @0 J。檢查初動能加馬達功再扣熱量，能否達到帶速。",rows[0].x**2+i/2-18-rows[0].ys[0])};
      }
    };
  });

  register("atwood","滑輪曝光兩次",
    "移動砝碼，讓左盤一次較輕、一次較重。找出張力相同，左盤質量相差至少 4 kg 的一對。",c=>{
    const rows=pair(c.rows,(a,b)=>a.x<5&&b.x>5&&b.x-a.x>=4&&a.ys[0]===b.ys[0]);
    if(!rows)return {need:"兩端共 10 kg。跨過等重點再取樣，讓左盤相差至少 4 kg，觀察張力是否相同。"};
    rows.sort((a,b)=>a.n-b.n);
    const angle=rows.map(r=>(r.ys[0]/r.x-9.8)*.2*180/PI);
    const rings=[96,50].map(r=>arc(36,240,120,r,-180,0)),d=i=>5*(i-18);
    return {
      keys:rows.map(r=>r.k),
      ask:"輪半徑 0.10 m，繩不打滑。把兩道曝光點由正上方轉到靜止釋放 0.20 s 後的位置。順時針為正，每格 5°。",
      hint:"左盤向上的合力是張力減重量。從靜止走過的距離為加速度乘時間平方的一半，等於輪緣走過的弧長。",
      axes:["外圈曝光","內圈曝光"].map(label=>scale(label,36,18,d,"°")),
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
      live:a=>text("外圈左盤 @0 kg，轉 @1°。內圈左盤 @2 kg，轉 @3°。兩點代表不同次釋放。",rows[0].x,d(a[0]),rows[1].x,d(a[1])),
      judge(a){
        const k=a.findIndex((i,l)=>abs(d(i)-angle[l])>2.501);
        if(k<0)return {ok:true,note:text("兩趟張力 @0 N 相同。交換砝碼後，左盤加速度反向，輪緣走過相同弧長。",rows[0].ys[0])};
        return {ok:false,note:text("左盤 @0 kg 時，向上合力 @1 N。正值代表左盤上升，對應順時針。核對方向和外緣弧長。",rows[k].x,n(rows[k].ys[0]-rows[k].x*9.8))};
      }
    };
  });

  register("newton3","重建冰上的兩段推掌",
    "讀兩人的加速計。把兩次量得的推力接成前後兩段，能重建這兩人互推後的冰痕嗎？",c=>{
    const rows=pair(c.rows);
    if(!rows)return {need:"各選一位不同的滑冰者，記下質量和加速度。"};
    const [a,b]=rows.map(r=>[60,80,40,75][r.x]),[F,G]=rows.map((r,i)=>r.ys[0]*(i?b:a));
    const T=[.4,.8,1.2][c.variant],dose=.2*(F*(T+.3)+G*(T+.1));
    const gap=dose*(1/a+1/b),center=b/(a+b),ratio=j=>(25+j)/100;
    const pivot=line(50,145,64,335,64),span=line(50,55,201,425,201);
    return {
      keys:rows.map(r=>r.k),
      ask:text("從靜止依記錄順序互推，各段恆力 0.2 s，再滑 @0 s。移支點找質心，拉尺量兩人多分開多少，取最近的 0.05 m。",T),
      hint:"兩人承受等大反向的力。每段用起、末速率的平均乘時間，第二段保留第一段的末速。質心應偏向較重的人。",
      axes:[scale("質心距左端占比",50,25,j=>25+j,"%"),scale("增加的間距",50,0,i=>i/20," m")],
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
      live:([j,i])=>text("左 @0 kg 移動 @1 m，右 @2 kg 移動 @3 m，增加的間距 @4 m。",a,n(i*ratio(j)/20,3),b,n(i*(1-ratio(j))/20,3),i/20),
      judge([j,i]){
        if(abs(center-ratio(j))>.005001)return {ok:false,note:text("左、右兩邊的質量乘臂長相差 @0 kg·m（以 1 m 尺計）。先讓質心不漂移。",n(abs(a*ratio(j)-b*(1-ratio(j)))))};
        const ok=abs(gap-i/20)<=.025001;
        return {ok,note:text(ok?"兩段力分別為 @0、@1 N。兩人動量改變等大反向，質心不動，放手後間距仍增大。":"兩段力分別為 @0、@1 N。別忘了放手後仍以第二段末速繼續滑行。",F,G)};
      }
    };
  });
})(window.ProbeLab);
