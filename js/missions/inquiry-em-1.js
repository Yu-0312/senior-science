/* Evidence from the student's electrical and atomic measurements. */
(function(kit){
  "use strict";
  const {register,axis,choice,rail,pad,handle,line}=kit.inquiry;
  const {L,A,C,R,P,W,S,wave,mint,gold,blue,red,violet,ink,dim,steel,bg}=kit.art.tools;
  const {PI,sin,cos,abs,min,max,sign,sqrt,round,hypot,atan2,exp,log}=Math;
  const {num,pm,clamp,snap,list,curve,pair,triple,grid,arc,turn,card,post,stops}=kit.inquiryEM;

  register("coulomb","雙球旁的平衡繩","用正探球量兩個距離，遠的一次最多是近的 1.6 倍。想像把同樣的封球各放一顆。",c=>{
    const r=pair(c.rows,(a,b)=>max(a.x,b.x)<=1.6*min(a.x,b.x));
    if(!r)return {need:"選兩個相近的球心距，讓兩股力都容易在同一張圖上讀出。"};
    const [a,b]=r,d=106/max(a.x,b.x),F=r.map(v=>v.ys[0]);
    const unit=[.2,.25,.5,1,2,2.5,5,10].find(u=>10*u>=max(...F.map(abs)));
    const at=i=>+(unit*(i-10)).toFixed(3),label=i=>pm(at(i))+" N",tip=(i,j)=>[348+8.5*(i-10),116-8.5*(j-10)];
    const paper=grid(20,20,tip);
    return {
      keys:[a.k,b.k],
      ask:"第一顆在右，第二顆在上。拉金色繩端，讓正探球的合力為零。向右、向上為正。",
      hint:"正的讀數代表排斥。先看右球把探球往哪推，再想繩子要往哪拉。每個方向容許半格。",
      axes:[axis("水平拉力",20,10,label),axis("鉛直拉力",20,10,label)],
      draw([i,j],t){
        const h=b.x*d,w=a.x*d,[x,y]=tip(i,j);
        L(54,156,54+w,156,dim,2,true);L(54,156,54,156-h,dim,2,true);
        for(const [u,v,k] of [[54+w,156,a.n],[54,156-h,b.n]]){
          C(u,v,20,bg,blue,2);C(u,v,15,steel);W(u,v,"#"+k,ink,16);
        }
        W(138,54,b.x+" cm",blue,19);
        W(138,199,a.x+" cm",blue,19);
        if(i!==10||j!==10){
          const [nx,ny]=[i-10,10-j],size=hypot(nx,ny);
          A(54,156,54+nx*(17/size+2.6*t),156+ny*(17/size+2.6*t),gold,3);
        }
        C(54,156,16,red,ink);W(54,155,"+",bg,24);
        card(250,18,196,196);
        for(let k=-10;k<=10;k++){
          const u=348+8.5*k,v=116+8.5*k;
          L(u,31,u,201,k?steel:dim,k?1:2);L(263,v,433,v,k?steel:dim,k?1:2);
        }
        L(x,116,x,y,blue,2,true);L(348,y,x,y,blue,2,true);
        A(348,116,x,y,gold,4);C(348,116,3,ink);
        W(352,225,"□ = "+unit+" N",dim,17);W(461,116,"x",ink,18);W(233,32,"y",ink,18);
      },
      grips:()=>[pad(0,1,paper,gold)],
      live:([i,j])=>"Fₓ "+label(i)+"   Fᵧ "+label(j)+"   □ "+unit+" N",
      judge([i,j]){
        const x=at(i)-F[0],y=at(j)-F[1],u=unit*.501,ok=abs(x)<=u&&abs(y)<=u;
        const note=ok?"兩個方向都平衡，繩力抵住兩顆球合成的電力。":
          abs(x)>u?(x>0?"合力偏右，重看右球的吸引或排斥。":"合力偏左，重看右球的吸引或排斥。"):
          y>0?"水平已平衡，鉛直合力仍向上。":"水平已平衡，鉛直合力仍向下。";
        return {ok,note:note+"  T = ("+at(i)+", "+at(j)+") N"};
      }
    };
  });

  register("ohms","兩杯看不見的熱","6 Ω 內阻與負載各有一杯熱量計。負載低於、高於 6 Ω 各量一次。",c=>{
    const r=pair(c.rows,(a,b)=>(a.x-6)*(b.x-6)<0);
    if(!r)return {need:"在 6 Ω 兩側各取一筆負載功率。"};
    const [a,b]=r,inside=r.reduce((h,v)=>h+6*v.ys[0]/v.x,0),outside=a.ys[0]+b.ys[0];
    const liquid=(x,n)=>list(n,i=>[x,187-144*i/n]),l=liquid(60,24),h=liquid(420,12);
    const degree=i=>"+"+i+" K";
    return {
      keys:[a.k,b.k],
      ask:"兩次各通電 1 秒，熱都留在各自杯內。每杯升高 1 K 要 1 J。把兩液柱拉到累計溫升，取最近一格。",
      hint:"每次內阻與負載流過同一電流，發熱功率之比等於阻值之比。表上只量了負載。",
      axes:[axis("內阻溫升",24,0,degree),axis("負載溫升",12,0,degree)],
      draw([i,j],t){
        for(const [x,n,v,col,side] of [[60,24,i,violet,1],[420,12,j,gold,-1]]){
          card(x-16,30,32,173);R(x-7,40,14,154,bg,dim,6);C(x,194,15,col,ink);
          const y=187-v*144/n;
          R(x-5,187+(y-187)*t,10,8+(187-y)*t,col,"none",3);
          for(let k=0;k<=n;k++){
            const Y=187-144*k/n;
            L(x+side*18,Y,x+side*(k%(n/4)?24:31),Y,dim,1.6);
            if(k%(n/4)===0)W(x+side*49,Y,k,ink,17);
          }
          L(x-12,y,x+12,y,col,4);W(x,222,degree(v),col,17);
        }
        card(146,40,108,111);
        W(201,23,"12 V",ink,19);
        P([[183,76],[183,57],[311,57],[311,74]],dim,3);
        L(169,76,197,76,ink,4);L(175,87,191,87,ink,3);
        L(183,87,183,111,dim,3);S(183,111,235,111,6,6,violet);W(208,135,"6 Ω",violet,17);
        P([[235,111],[311,111],[311,97]],dim,3);
        R(294,71,34,29,"none",gold);W(311,85,"R",gold,17);
        A(174,126,135,153,violet);A(324,105,351,136,gold);
        for(const [v,y]of [[a,174],[b,204]]){
          W(178,y,v.x+" Ω",gold,18);W(283,y,v.values[0]+" W",ink,18);
        }
      },
      grips:()=>[rail(0,l,violet),rail(1,h,gold)],
      live:([i,j])=>"6 Ω  "+degree(i)+"   R  "+degree(j),
      judge([i,j]){
        const a=abs(i-inside)<=.501,b=abs(j-outside)<=.501;
        const note=!b?"先算負載杯。兩次的瓦數各乘一秒，再相加。":!a?"內阻杯有落差。每段負載功率都要各乘當次的 6 Ω / R。":"同樣通電一秒，兩段分給內阻的熱量不一樣。";
        return {ok:a&&b,note:note+"  6 Ω  "+i+" J · R  "+j+" J"};
      }
    };
  });

  register("iv-measurement","重印偏移的儀表尺","安培計沒有歸零。先量兩個至少相差 3 V 的電壓，把它改作這顆定值電阻的電壓表。",c=>{
    const r=pair(c.rows,(a,b)=>abs(a.x-b.x)>=3);
    if(!r)return {need:"兩針太近不容易校準。至少量兩次，電壓差要到 3 V。"};
    const X=v=>62+4*v,zero=i=>2*i-8,full=j=>52+2*j;
    const estimate=([i,j],v)=>zero(i)+(full(j)-zero(i))*v/7;
    const label=x=>x+" mA";
    return {
      keys:r.map(a=>a.k),
      ask:"拖下方印版的左右兩端，讓兩筆電壓刻線各自對準上方的實測針。每針容許 0.8 mA。",
      hint:"兩針相隔多遠決定每伏多寬。即使電流表有偏移，這個間隔也不變。",
      axes:[axis("零伏所在刻度",10,4,i=>label(zero(i))),axis("七伏所在刻度",18,9,j=>label(full(j)))],
      draw(a,t){
        card(20,53,437,55);W(54,29,"mA",ink,18);
        for(let n=-8;n<=94;n+=2){
          const x=X(n);L(x,103,x,n%10?94:84,dim,1.5);
          if(n%10===0)W(x,69,n,ink,17);
        }
        const p=X(estimate(a,0)),q=X(estimate(a,7));
        R(p-12,139,q-p+24,42,"#233e54",gold,7);
        for(let i=0;i<=7;i++){
          const x=X(estimate(a,i));
          L(x,136,x,148,gold,2);W(x,164,i,gold,17);
          if(!i||i===7)L(x,180,x,196,gold,4);
        }
        for(const row of r){
          const x=X(row.ys[0]),u=X(estimate(a,row.x));
          W(x,28,row.x+" V",mint,18);L(x,43,x,50,mint,3);
          P([[x-5,104],[x+5,104],[x,116]],mint,2,mint,true);
          L(x,116,x,136,mint,1.8,true);L(u,119,u,139,gold,3);
          L(x,123,x+(u-x)*t,123,blue,2);
        }
        W(99,220,"0 V · "+label(zero(a[0])),gold,17);W(365,220,"7 V · "+label(full(a[1])),gold,17);
      },
      grips:()=>[rail(0,list(10,i=>[X(zero(i)),196]),gold),rail(1,list(18,j=>[X(full(j)),196]),gold)],
      live:a=>"0 V → "+label(zero(a[0]))+"   7 V → "+label(full(a[1]))+"   ΔI/ΔV "+num((full(a[1])-zero(a[0]))/7)+" mA/V",
      judge(a){
        const e=r.map(row=>estimate(a,row.x)-row.ys[0]),ok=e.every(v=>abs(v)<=.8);
        const note=ok?"兩針都吻合。零電壓的刻線留下了電流表的偏移。":
          abs(e[0]-e[1])<.01?"針距對了，兩端需要同向平移。":"兩處誤差不同，先調整印版的伸展量。";
        return {ok,note:note+"  ΔI = "+pm(e[0])+" / "+pm(e[1])+" mA"};
      }
    };
  });

  kit.inquiry.revise("iv-measurement","只把第二顆電池翻面","安培計帶著固定零偏，正負電流都能量。選相差至少 3 V 的兩顆理想電池，各自接上同一顆定值電阻。再把電池串聯，兩種接法會讀到什麼？",c=>{
    const r=pair(c.rows,(a,b)=>abs(a.x-b.x)>=3);
    if(!r)return {need:"兩針太近不容易校準。至少量兩次，電壓差要到 3 V。"};
    const [a,b]=r,[u,v]=r.map(q=>q.ys[0]),g=(v-u)/(b.x-a.x);
    // Two memory pointers on a centre-zero instrument. Reversing B changes
    // only its contribution to the current, not the offset of the meter.
    const current=i=>2*(i-60),ma=i=>pm(current(i))+" mA";
    const spot=(mA,d)=>turn(240,217,d,(mA/120-1)*PI/2);
    const tracks=[179,145].map(d=>list(120,i=>spot(current(i),d)));
    return {
      keys:r.map(q=>q.k),
      ask:"A = "+a.x+" V，B = "+b.x+" V。以 A 推動的電流為正。拖藍色外針預測同向串聯讀數，金色內針預測只反接 B 的讀數。每格 2 mA。",
      hint:"兩次示值的差除以電壓差，能找出每伏真正增加的電流。翻轉 B 只改變它的貢獻方向，表的零偏也跟著翻轉嗎？",
      axes:[axis("同向串聯的示值",120,60,ma),axis("反接 B 的示值",120,60,ma)],
      draw([i,j],t){
        for(const d of [145,179])P(arc(240,217,d,-PI,0,90),steel,3);
        for(let m=-120;m<=120;m+=2){
          const col=m===0?ink:m%20===0?dim:steel;
          L(...spot(m,m%10?158:152),...spot(m,m%10?169:176),col,m%20?1.6:2.6);
          if(m%20===0)W(spot(m,216)[0],spot(m,204)[1],m,col===ink?gold:ink,17);
        }
        // Fixed marks are measured, moving marks are the pupil's predictions.
        for(const [k,h] of [u,v].entries()){
          W(...spot(h,111),k?"B":"A",ink,16);
          P([spot(h-3,121),spot(h+3,121),spot(h,132)],ink,1,ink,true);
        }
        for(const [k,h] of [i,j].entries()){
          const m=current(h),col=k?gold:blue;
          L(...spot(m,k?144:163),...spot(m,k?162:180),bg,6);
          L(...spot(m,k?144:163),...spot(m,k?162:180),col,3.8);
          const [x,y]=tracks[k][h];C(x,y,6,col,bg,1.5);
        }
        for(const [k,h] of [i,j].entries()){
          const y=151+35*k,col=k?gold:blue;
          W(191,y,k?"A − B":"A + B",col,18);
          W(274,y,ma(h),col,18);
        }
        W(240,220,"A "+pm(u)+" mA   ·   B "+pm(v)+" mA",ink,17);
        const p=t<.5?t*2:2-2*t;
        C(...spot(current(j)+(current(i)-current(j))*p,163),3.8,ink,bg,1);
      },
      grips:()=>[rail(0,tracks[0],blue),rail(1,tracks[1],gold)],
      live:([i,j])=>"A + B   "+ma(i)+"       A − B   "+ma(j),
      judge([i,j]){
        const sum=current(i),dif=current(j),mid=(sum+dif)/2,span=(sum-dif)/2;
        const ok=mid===u&&abs(span-b.x*g)<1e-8;
        const msg=ok?"兩針中點落在 A 的原示值。兩針間距的一半是 B 單獨推動的真電流，與零偏無關。":
          sum===u+v||dif===u-v?"直接加示值會把偏移算兩次，直接相減又把偏移消掉了。兩顆一起用仍只接一只表。":
          span<=0?"同向時 B 也在推動正電流。只反接 B，金針應在藍針的哪一側？":
          mid!==u?"B 的作用一正一反。兩種讀數取平均，應能找回 A 單獨接上時的示值。":
          "兩針中心對了。半個間距是 B 單獨造成的真電流，還含有表的偏移嗎？";
        return {ok,note:msg+"  ½(I₊ + I₋) = "+pm(mid)+" mA    ½(I₊ − I₋) = "+pm(span)+" mA"};
      }
    };
  });

  register("closed-circuit-emf","讓脈衝電源撐住","量兩個電流下的端電壓。這顆 6 V 電池要供應六段各一秒的脈衝，電壓過低會重啟。",c=>{
    const r=pair(c.rows);
    if(!r)return {need:"改用另一個電流，開路也可作一筆。"};
    const [a,b]=r,Ri=(a.ys[0]-b.ys[0])/(b.x-a.x);
    const demand=[.1,.46,.8,.3,.65,1],limit=i=>.03*i,Y=u=>193-151*u;
    const stats=i=>{
      const values=demand.map(d=>min(d,limit(i)));
      return [6-Ri*max(...values),values.reduce((v,h)=>v+h,0)];
    };
    return {
      keys:[a.k,b.k],
      ask:"上下推限流閘，讓每一秒的端電壓都不低於 5.55 V，同時保留最多電荷。",
      hint:"用兩筆電壓的降幅除以增加的電流得到內阻。電流越大，端電壓越低。每格 0.03 A。",
      axes:[axis("限流閘",33,33,i=>num(limit(i))+" A")],
      draw([i],t){
        card(51,29,369,171);
        for(const v of [0,.25,.5,.75,1]){
          L(58,Y(v),413,Y(v),steel,1);W(28,Y(v),v,dim,16);
        }
        const y=Y(limit(i));
        for(const [j,d] of demand.entries()){
          const x=66+57*j,u=Y(d),v=max(u,y);
          R(x,u,52,193-u,"#302f39",dim,1);
          if(v<193)R(x+1,193-(193-v)*t,50,(193-v)*t,mint,"none",0);
          if(y>u)for(let h=u+4;h<y-6;h+=8)L(x+3,h+4,x+49,h,red,1.2);
          W(x+26,216,j+1,ink,16);
        }
        L(58,y,445,y,gold,3);L(444,40,444,194,steel,6);
        stops(444,193,444,Y(.99),33,3,10);
        W(28,18,"A",ink,17);W(444,216,"s",ink,17);
        W(149,16,"I ≤ "+num(limit(i))+" A",gold,18);W(328,16,"V ≥ 5.55 V",ink,18);
      },
      grips:()=>[rail(0,list(33,i=>[444,Y(limit(i))]),gold)],
      live:([i])=>"I ≤ "+num(limit(i))+" A · Q = "+num(stats(i)[1])+" C",
      judge([i]){
        const [V,Q]=stats(i),fails=V<5.55-1e-7,ok=!fails&&stats(i+1)[0]<5.55-1e-7;
        const note=fails?"最高的脈衝拉低了電壓。":ok?"電壓始終足夠，再提高一格就會重啟。":"電壓足夠，仍能多送一些電荷。";
        return {ok,note:note+"  Vₘᵢₙ = "+num(V,3)+" V · Q = "+num(Q)+" C"};
      }
    };
  });

  register("resistors","兩段膜做一把分壓尺","量兩種接法的總電阻。用兩片各長 40 mm、各自均勻的膜複製這兩個阻值，再把膜首尾相接。",c=>{
    const r=pair(c.rows);
    if(!r)return {need:"插入另一張接線片，再夾緊測阻。"};
    const [a,b]=r.map(s=>s.ys[0]),V=[4,6,8][c.variant];
    const pos=i=>40+5*i,volts=i=>12*(a*min(1,i/40)+b*max(0,i/40-1))/(a+b);
    const loss=i=>abs(volts(i)-V),travel=line(80,40,107,440,107);
    return {
      keys:r.map(s=>s.k),
      ask:"左端接負極，右端接 12 V。滑動探針，找出最接近目標的整毫米位置。"+"  U = "+V+" V",
      hint:"兩段分到的電壓比和電阻比相同。先辨認目標落在哪一段，再按這一段的長度分。",
      axes:[axis("負端到探針",80,0,i=>i+" mm")],
      draw([i],t){
        const x=pos(i);
        P([[40,121],[40,47],[201,47]],dim,3);P([[280,47],[440,47],[440,121]],dim,3);
        L(201,47,229,47,dim,3);L(251,47,280,47,dim,3);
        L(229,36,229,58,ink,4);L(251,27,251,67,ink,4);
        W(188,24,"−",blue,22);W(290,24,"+",red,22);
        W(100,76,a+" Ω",blue,19);W(378,76,b+" Ω",gold,19);
        R(40,120,200,27,steel,blue,2);R(240,120,200,27,steel,gold,2);
        for(let j=0;j<40;j++){
          const u=42+10*j;
          L(u,143,u+6,124,j>=20?gold:blue,1.3);
          if(j>=20)L(u,124,u+6,143,gold,1.3);
        }
        for(const h of [40,240,440])R(h-4,115,8,37,ink,"none",1);
        R(40,157,5*i*t,5,mint,"none",1);stops(40,167,440,167,80,5,12);
        for(let j=0;j<=80;j+=10)W(pos(j),195,j,dim,17);
        W(98,220,i+" mm",mint,18);W(371,220,"U → "+V+" V",gold,18);
        P([[x-7,119],[x+7,119],[x,147]],mint,1,mint,true);L(x,106,x,122,mint,4);
      },
      grips:()=>[rail(0,travel)],
      live:([i])=>min(i,40)+" mm × "+a+" Ω / 40 mm + "+max(i-40,0)+" mm × "+b+" Ω / 40 mm",
      judge([i]){
        const err=loss(i),ok=err<=min(loss(max(0,i-1)),loss(min(80,i+1)))+1e-9;
        const msg=ok?"已找到最接近的一格。電流相同，阻值較大的膜每毫米分到更多電壓。":
          volts(i)<V?"負端到探針的電阻占比太小。":"負端到探針的電阻占比太大。";
        return {ok,note:msg+"  U = "+num(volts(i),3)+" V"};
      }
    };
  });

  register("capacitor","用直角尺框出充電功","取兩張相隔至少 0.4 秒的儲能快照。把中間那一段能量，找回電壓對電量的圖上。",c=>{
    const r=pair(c.rows,(a,b)=>abs(b.x-a.x)>=.4-1e-9);
    if(!r)return {need:"隔開至少 0.4 秒取樣，讓充電前後有明顯差別。"};
    r.sort((a,b)=>a.x-b.x);
    const [a,b]=r,X=n=>44+6.4*n,Y=n=>203-4.25*n;
    const energy=n=>.045*n*n,q=n=>num(.3*n,1),hit=(i,v)=>abs(i*.3-sqrt(2*v.ys[0]))<=.150001;
    return {
      keys:[a.k,b.k],
      ask:"移動直角尺的白色轉角。上下標出早一刻的電壓，左右標出晚一刻的電量。兩軸每格都是 0.3，取最近一格，看看兩色面積如何組成充電功。",
      hint:"這顆電容為 1 mF，所以 V 的伏特數等於 Q 的毫庫侖數。從原點到快照的三角形面積就是當時儲能。後一個三角形扣掉前一個，還剩多少？",
      axes:[axis("早一刻的電壓",40,12,i=>q(i)+" V"),axis("晚一刻的電量",40,18,i=>q(i)+" mC")],
      draw([i,j],t){
        for(let k=0;k<=40;k+=5){
          L(X(k),33,X(k),203,steel,1);L(44,Y(k),300,Y(k),steel,1);
          if(k%10===0){W(23,Y(k),q(k),dim,16);W(X(k),222,q(k),dim,15);}
        }
        const x=X(j),y=Y(i),u=X(i),v=Y(j),forward=j>=i;
        R(min(u,x),y,abs(x-u),203-y,forward?"#204968":"#682e30",blue,0);
        P([[u,y],[x,y],[x,v]],gold,2,forward?"#78552d":"#682e30",true);
        L(44,203,300,33,ink,2.8);L(44,y,x,y,blue,1.7,true);L(x,y,x,203,gold,3);
        L(u,y,x,y,blue,3);L(x,y,x,v,gold,3);
        C(u,y,5,blue,bg);C(x,v,5,gold,bg);
        C(u+(x-u)*t,y+(v-y)*t,3.5,ink);
        W(23,13,"V",dim,15);W(348,223,"mC",dim,15);
        W(391,36,"#"+a.n+" · "+a.ys[0]+" mJ",blue,16);
        W(391,61,q(i)+" V",blue,19);
        W(391,101,"#"+b.n+" · "+b.ys[0]+" mJ",gold,16);
        W(391,126,q(j)+" mC",gold,19);
        L(331,153,451,153,dim,1.6);
        W(391,176,"ΔU",ink,17);
        W(391,202,pm(energy(j)-energy(i),2)+" mJ",forward?mint:red,17);
      },
      grips:([i,j])=>[handle([0,1],X(j),Y(i),(a,p,f)=>[snap(i-(p[1]-f[1])/4.25,40),snap(j+(p[0]-f[0])/6.4,40)],ink)],
      live:([i,j])=>"V₁ "+q(i)+" V    Q₂ "+q(j)+" mC    ΔU "+pm(energy(j)-energy(i),3)+" mJ",
      judge([i,j]){
        const ok=hit(i,a)&&hit(j,b),msg=ok?"藍色矩形加金色三角形就是兩筆儲能的差。梯形的寬才是增加的電量。":
          j<=i?"充電期間，晚一刻的電量應較多。":
          !hit(i,a)?"先檢查藍色點左側的三角形。它的面積要對上第一張快照的儲能。":"再對照第二張快照。大三角形還要包含早一刻已經儲存的部分。";
        return {ok,note:msg+"  ΔU ≈ "+pm(energy(j)-energy(i),3)+" mJ"};
      }
    };
  });

  register("wheatstone","互換電橋右臂","量兩組左右上臂都不同的電橋接法。把兩次的電橋並排，互換右上臂。",c=>{
    const r=pair(c.rows,(a,b)=>a.x!==b.x&&a.z!==b.z);
    if(!r)return {need:"取兩筆，左上臂彼此不同，右上臂也不同。"};
    const V=z=>36/(z+6),dv=V(r[0].z)-V(r[1].z);
    const expected=r.map((v,i)=>v.ys[0]+(i?-dv:dv));
    const at=i=>.5*i-2.5,label=i=>pm(at(i),1)+" V";
    const instruments=[117,363].map(x=>arc(x,179,79,PI+.15,2*PI-.15,10));
    return {
      keys:r.map(v=>v.k),
      ask:"左右表依序代表第一、第二次接法。沿弧撥針，預測互換後的讀數，仍取左中點減右中點。",
      hint:"右上臂為 R 時，右中點電位是 36 / (R + 6) V。兩次只交換右側，中點電位的變化應一增一減。",
      axes:[axis("第一座電橋",10,0,label),axis("第二座電橋",10,0,label)],
      draw(a,t){
        for(const [i,x] of [117,363].entries()){
          const col=i?gold:blue,u=480-x;
          R(x-48,10,96,29,bg,col,6);W(x,24,r[i].z+" Ω",col,18);
          const d=i?9:0;
          P([[x,40],[x,45+d],[u,71-d],[u,78]],col,2);C(x+(u-x)*t,45+d+(26-2*d)*t,3.5,col);
          const p=instruments[i];P(arc(x,179,79,PI+.15,2*PI-.15),steel,9);
          for(const [j,[h,k]]of p.entries())L(h,k,h+(x-h)*.12,k+(179-k)*.12,j===5?ink:dim,2);
          const [h,k]=p[a[i]];
          A(x,179,h,k,i?blue:gold,4);post(x,179,ink,5);
          W(x-74,190,"−",blue,20);W(x+74,190,"+",red,20);
          W(x,215,label(a[i]),ink,20);
          W(x+(i?64:-64),76,"#"+r[i].n,dim,16);
        }
      },
      grips:()=>[rail(0,instruments[0],gold),rail(1,instruments[1],blue)],
      live:([i,j])=>label(i)+" / "+label(j)+"   Σ "+pm(at(i)+at(j))+" V",
      judge(a){
        const sum=at(a[0])+at(a[1]),ok=expected.every((v,i)=>abs(at(a[i])-v)<.01);
        const msg=ok?"兩表往相反方向移了相同的電壓，總和不變。":
          abs(sum-expected[0]-expected[1])>.01?"交換前後的兩表總和應該相同。":"總和對了，請再核對第一座右中點是升高還是降低。";
        return {ok,note:msg+"  Σ = "+pm(sum)+" V"};
      }
    };
  });

  register("e-deflection","平飛時還剩多少高度","保持電子速率，量兩種板壓的偏移。把九公分的板切成前後兩段，後段倒接第二種板壓。",c=>{
    const r=pair(c.rows,(a,b)=>a.x===b.x);
    if(!r)return {need:"固定電子槍的速率，只改極板電壓再量。"};
    const [a,b]=r,[u,v]=r.map(s=>s.ys[0]),change=i=>u*i-v*(60-i);
    const level=max(u,v),X=i=>50+5.8*i,Y=d=>121-74*d/level;
    const at=(i,x)=>{const h=min(i,x)/60,w=max(0,x-i)/60;return u*h*(h+2*w)-v*w*w;};
    const label=i=>num(.15*i)+" cm",pos=j=>level*(j-18)/18,height=j=>pm(pos(j),4)+" mm";
    return {
      keys:[a.k,b.k],
      ask:"拖上方接縫，使出口切線最接近水平。再移動右側狹縫，選光點最接近的高度。縱向已放大，兩段之間沒有物理隔板。",
      hint:"同速時，整段偏移比就是加速度大小的比。兩段加速度乘作用時間要互相抵銷。第二段一開始，電子仍有向上的速度，位置也已經升高。",
      axes:[axis("前段長度",60,0,label),axis("出口狹縫高度",36,18,height)],
      draw([i,j],t){
        const x=X(i),z=Y(pos(j)),h=Y(at(i,60));
        W(106,16,"A  "+a.z+" V",red,17);W(334,16,"B  −"+b.z+" V",blue,17);
        for(const [y,col,other]of [[35,red,blue],[207,blue,red]]){
          L(50,y,x,y,col,8);L(x,y,398,y,other,8);
        }
        for(let n=3;n<60;n+=6){
          const d=n<i?1:-1,k=X(n);
          if(abs(k-x)>10)A(k,121-27*d,k,121+27*d,steel,1.7);
        }
        L(50,121,398,121,dim,1.5,true);R(14,109,29,24,steel,ink,5);W(28,120,"−",blue,20);
        L(x,45,x,198,gold,1.6,true);
        const curveAt=s=>[X(s),Y(at(i,s))];
        P(curve(100,f=>curveAt(60*f)),ink,2.8);
        L(398,h,417,h-19*148*change(i)/60/348/level,mint,2.8);
        C(...curveAt(60*t),4,mint);
        L(419,47,419,195,steel,2);
        stops(419,47,419,195,36,3,-8);
        R(436,34,22,z-41,steel,dim,2);R(436,z+7,22,201-z,steel,dim,2);
        L(408,z,459,z,mint,1.6,true);
        W(117,225,label(i)+" + "+label(60-i),gold,16);
        W(375,225,height(j),mint,16);
      },
      grips:()=>[rail(0,line(60,X(0),35,X(60),35),gold),rail(1,line(36,447,Y(-level),447,Y(level)),mint)],
      live:([i,j])=>"A "+label(i)+" · "+num(a.ys[1]*i/60,3)+" ns   B "+label(60-i)+" · "+num(b.ys[1]*(60-i)/60,3)+" ns    y = "+height(j),
      judge([i,j]){
        const e=change(i),flat=abs(e)<=(u+v)*.500001,ok=flat&&abs(at(i,60)-pos(j))<=level/36+1e-8;
        const msg=ok?"出口速度接近水平，電子仍高於原來的中心線。抵銷速度變化不會抹去已經走過的距離。":
          flat?"出口方向合適了。沿白線看抵達位置，別把狹縫留在原來的高度。":
          e>0?"出口仍向上偏，前段給的向上速度較多。":"出口朝下，後段的反向作用較強。";
        return {ok,note:msg+"  vᵧ = "+pm(2*e/60/a.ys[1],3)+" mm/ns   Δy = "+pm(at(i,60)-pos(j),4)+" mm"};
      }
    };
  });

  register("circuit-sandbox","讓展櫃輪流用電","量一次單燈、一次雙燈。讓兩組燈輪流亮，一分鐘內消耗的電能盡量相同。只算燈泡，不含限流電阻。",c=>{
    const r=pair(c.rows,(a,b)=>(a.i===0)!==(b.i===0));
    if(!r)return {need:"需要一筆單燈，另一筆可以是兩燈串聯或並聯。"};
    r.sort((a,b)=>a.i-b.i);
    const [p,q]=r.map((s,k)=>(k+1)*s.ys[0]**2/6);
    const d=i=>p*(i+1)-q*(59-i),zero=-PI/2,hand=arc(239,121,90,zero+PI/30,zero+59*PI/30,58);
    return {
      keys:r.map(s=>s.k),
      ask:"從正上方順時針拖動凸輪分界。藍色給單燈，金色給雙燈。每格一秒。",
      hint:"一盞燈的功率是每燈電壓的平方除以 6 Ω。雙燈的總功率要算兩盞，再乘各組亮著的時間。",
      axes:[axis("單燈通電時間",58,0,i=>i+1+" s")],
      draw([i],t){
        const split=zero+(i+1)*PI/30;
        for(const [a,b,col] of [[zero,split,blue],[split,zero+2*PI,gold]]){
          P([[239,121],...arc(239,121,82,a,b,60)],bg,2,col,true);
        }
        C(239,121,56,bg,steel,3);
        for(let k=0;k<60;k++){
          const u=zero+k*PI/30;
          L(...turn(239,121,87,u),...turn(239,121,k%5?91:98,u),k?dim:ink,k%5?1:3);
        }
        L(...turn(239,121,51,split),...hand[i],ink,3);
        C(...turn(239,121,67,zero+2*PI*t),5,ink,bg);
        W(239,104,i+1+" s",blue,23);W(239,139,59-i+" s",gold,23);
        for(const [k,x,y] of [[0,67,102],[1,386,69],[1,422,143]]){
          const col=k?gold:blue,v=r[k].ys[0];
          C(x,y,27,bg,col,3);C(x,y,3*v,col);
          L(x-12,y-12,x+12,y+12,ink,3);L(x-12,y+12,x+12,y-12,ink,3);
          R(x-14,y+25,28,11,steel,col,2);
        }
        W(69,201,r[0].ys[0]+" V",blue,18);W(408,205,r[1].ys[0]+" V",gold,18);
      },
      grips:()=>[rail(0,hand,ink)],
      live:([i])=>"1 × "+r[0].ys[0]+" V · "+(i+1)+" s    2 × "+r[1].ys[0]+" V · "+(59-i)+" s",
      judge([i]){
        const ok=abs(d(i))<=(p+q)*.50001;
        const msg=ok?"已平分到最接近的一秒。功率較大的那組只需亮較短的時間。":
          d(i)>0?"單燈用掉較多電能。要比較整組燈的功率與亮燈時間的乘積。":"雙燈合計用掉較多電能。兩盞各自都在耗電。";
        return {ok,note:msg+"  "+num(p*(i+1))+" J / "+num(q*(59-i))+" J"};
      }
    };
  });

  register("kirchhoff","繞出一顆零磁通線圈","換第二支路量兩次總電流。把第一路和盒內支路反向繞在同一磁芯，導線電阻忽略。",c=>{
    const r=pair(c.rows);
    if(!r)return {need:"換第二路電阻，讓兩筆總電流都能用來檢查盒內分流。"};
    const currents=r.map(s=>s.ys[0]-1-12/s.x);
    const phi=(k,j)=>PI+(k?-1:1)*(.28+j*(PI-.56)/7);
    const at=(k,j,d)=>turn(240,120,d,phi(k,j));
    const ends=k=>list(7,i=>at(k,i,104));
    return {
      keys:r.map(s=>s.k),
      ask:"沿環形磁芯移動藍、金線頭，正面的每段算一匝。兩邊的電流乘圈數要相等，並且使用最少的總圈數。",
      hint:"兩次總電流都扣掉第一路的 1 A 和第二路的 12 V ÷ R₂。剩下的電流越小，要在金色這邊多繞還是少繞？",
      axes:[axis("第一路圈數",7,0,i=>String(i+1)),axis("盒內支路圈數",7,7,i=>String(i+1))],
      draw(a,t){
        C(240,120,97,steel,dim,2);C(240,120,63,bg,dim,2);
        for(const [k,col]of [blue,gold].entries()){
          const z=k?-1:1;
          for(let j=0;j<=7;j++){
            const p=at(k,j,62),q=at(k,j,98);
            if(j>a[k]){L(...p,...q,dim,1.5);post(...at(k,j,104),dim,3);continue;}
            if(j)L(...at(k,j-1,k?62:98),...at(k,j,k?98:62),col,2,true);
            L(...p,...q,bg,10);L(...p,...q,col,5);
            A(...at(k,j,81-z*9),...at(k,j,81+z*9),ink,2);
          }
          const v=a[k];
          if(k)P([at(k,v,62),at(k,v+.22,99),at(k,v,104)],col,2,"none");
          else L(...at(k,v,98),...at(k,v,104),col,3);
          const y=k?204:35;
          W(67,y,k?"I₃ ?":"I₁  1 A",col,18);
          W(411,y,"N"+(k?"₃":"₁")+" = "+(a[k]+1),col,19);
          const arc0=k?.75*PI:1.25*PI;
          const path=arc(240,120,45,arc0,arc0+z*.48*PI);
          P(path,col,2.5);A(...path[5],...path[0],col,2.5);
          C(...turn(240,120,45,arc0+z*.48*PI*(1-t)),3,ink);
        }
        W(240,120,"Σ NI",ink,18);
      },
      grips:()=>[rail(0,ends(0),blue),rail(1,ends(1),gold)],
      live:([i,j])=>"I₁ × "+(i+1)+"    I₃ × "+(j+1)+"    ΣN = "+(i+j+2),
      judge([i,j]){
        const u=i+1,v=j+1,err=currents.map(z=>u-v*z);
        const zero=err.every(q=>abs(q)<.001);
        const short=!list(min(u,v),k=>k>1&&u%k===0&&v%k===0).some(Boolean);
        const ok=zero&&short,msg=ok?"兩次算到同一股分流，最少圈數就能抵消磁通。":
          zero?"已抵消，但兩邊圈數還能一起約分。":
          err[0]>0?"第一路產生的磁通較強。比較兩路的電流乘圈數。":"盒內支路產生的磁通較強。比較兩路的電流乘圈數。";
        return {ok,note:msg+"  Δ(NI) = "+pm(err[0])+" A"};
      }
    };
  });

  register("meter-loading","兩支伏特計一起量","量兩種內阻各自的誤差。改用開路電壓 100 mV、等效內阻仍是 1 kΩ 的分壓器，兩支表一起並接。",c=>{
    const r=pair(c.rows);
    if(!r)return {need:"讓兩種內阻的表各自單獨量一次。"};
    const h=r.map(s=>s.ys[0]/(100-s.ys[0])),f=h[0]+h[1];
    const Y=v=>207-1.63*v,expected=100/(1+f);
    const dial=arc(364,102,75,.82*PI,2.18*PI,50);
    return {
      keys:r.map(s=>s.k),
      ask:"沿右邊表盤撥動綠針，預測兩表共同讀數。把讀數和兩股分流造成的壓降疊起來，盡量對齊開路線。",
      hint:"誤差 e% 代表讀到 100−e 毫伏時，分流造成 e 毫伏的壓降。共同讀數改變時，每一股分流和壓降都跟它成正比。",
      axes:[axis("兩表共同讀數",50,0,i=>2*i+" mV")],
      draw([n],t){
        const i=2*n,y=Y(i);
        for(let k=0;k<=100;k+=10){
          L(72,Y(k),250,Y(k),k%20?steel:dim,k%20?1:1.5);
          if(k%20===0)W(45,Y(k),k,dim,16);
        }
        W(48,20,"mV",ink,17);
        L(70,44,268,44,ink,2,true);
        R(92,y,52,207-y,mint,"none",1);
        L(81,y,263,y,mint,4);L(77,44,77,207,dim,2);
        let q=i;
        for(const [k,col]of [blue,gold].entries()){
          const y0=min(207,max(17,Y(q))),dh=h[k]*i*t;
          q+=dh;
          const y1=max(17,Y(q));
          R(180,y1,64,y0-y1,col,"none",1);
          W(363,179+k*32,"#"+r[k].n+"    "+num(i*h[k])+" mV",col,17);
        }
        if(q>116)A(212,33,212,13,red,3);
        P(dial,steel,8);
        for(const [j,[x,v]]of dial.entries()){
          const z=j%5?.94:.85;
          L(x,v,364+(x-364)*z,102+(v-102)*z,dim,2);
        }
        W(364,139,i+" mV",mint,19);
        L(364,102,...dial[n],mint,4);post(364,102,mint);
      },
      grips:()=>[rail(0,dial)],
      live:([n])=>2*n+" mV + "+num(2*n*h[0])+" mV + "+num(2*n*h[1])+" mV",
      judge([n]){
        const i=2*n,ok=abs(expected-i)<=1.00001;
        const msg=ok?"兩表讀到同一電壓。分流相加，誤差百分比卻不能直接相加。":
          i<expected?"三段合計還不夠。共同電壓較低時，兩股分流都比單獨接表時小。":"三段合計超過開路電壓。提高讀數也會讓分流增加。",
          e=i*(1+f)-100;
        return {ok,note:msg+"  Δ = "+pm(e)+" mV"};
      }
    };
  });

  register("electrostatic-shield","球殼旁電場朝哪裡","沿外場方向量球殼外兩個非零讀值，遠處外場向右，大小 20 V/m。固定這兩個半徑，各把探頭從軸線繞向球的赤道。",c=>{
    const r=pair(c.rows,(a,b)=>min(a.ys[0],b.ys[0])>0);
    if(!r)return {need:"兩點都要有電場，若讀到零就把探頭再往外移。"};
    r.sort((a,b)=>a.x-b.x);
    const theta=i=>PI*i/40,label=i=>num(i*4.5)+"°";
    const center=k=>84+232*k,at=(k,i)=>turn(center(k),144,r[k].x*8.8,-theta(i));
    const comp=(k,i)=>{
      const f=r[k].ys[0],g=20-(f-20)/2;
      return [f*cos(theta(i)),g*sin(theta(i))];
    };
    const gap=(k,i)=>{const [u,v]=comp(k,i);return abs(u-v);};
    const best=r.map((s,k)=>min(...list(20,i=>gap(k,i))));
    const describe=(k,i)=>comp(k,i).map(v=>num(v,2)).join(" / ")+" V/m";
    return {
      keys:r.map(s=>s.k),
      ask:"沿弧移探頭。每一張圖都要讓徑向的藍色分量和沿圓切線的金色分量盡量一樣大。下方兩條線用同一把尺。",
      hint:"轉過 θ，徑向是軸上讀數乘 cos θ。切向是赤道場乘 sin θ。赤道場從 20 V/m 扣掉軸上超出 20 V/m 那一段的一半。",
      axes:[axis("近點探頭方位",20,0,label),axis("遠點探頭方位",20,0,label)],
      draw(a,t){
        for(const [k,s]of r.entries()){
          const i=a[k],x=center(k),[u,v]=comp(k,i),p=at(k,i);
          const ray=theta(i),q=r[k].x*8.8;
          W(124+232*k,22,s.x+" cm · "+label(i),ink,17);
          P(arc(x,144,q,-PI/2,0),dim,2);
          for(let m=0;m<=20;m++)C(...at(k,m),m%5?1.5:2.8,m%5?dim:ink);
          L(x,144,...p,mint,1.7,true);
          C(x,144,37,steel,dim,1.8);W(x,144,"?",ink,22);
          L(x+39,144,x+q,144,dim,1.7,true);
          const unit=28/max(5,u,v);
          for(const [d,dir,col] of [[u,-ray,blue],[v,PI/2-ray,gold]]){
            if(d>1e-8)A(...turn(...p,10,dir),...turn(...p,10+unit*d,dir),col,3);
          }
          for(const [j,h]of [u,v].entries()){
            const y=197+j*20,col=j?gold:blue;
            L(29+k*232,y,214+k*232,y,steel,4);
            L(29+k*232,y,29+k*232+3.6*h*t,y,col,5);
          }
        }
        L(240,16,240,222,steel,2);
      },
      grips:()=>[rail(0,list(20,i=>at(0,i))),rail(1,list(20,i=>at(1,i)))],
      live:([i,j])=>label(i)+"  "+describe(0,i)+"    "+label(j)+"  "+describe(1,j),
      judge(a){
        const k=a.findIndex((i,n)=>gap(n,i)>best[n]+1e-8),ok=k<0,z=ok?0:k;
        const msg=ok?"近球殼時徑向增強、切向削弱，要繞得更遠才各占一樣多。遠一點就比較接近均勻外場的 45°。":
          k?"檢查右圖。比較兩條投影長度，較遠時軸向增強變小了。":"先看左圖。往上繞，徑向會縮小，切向會增長。";
        return {ok,note:msg+"  "+r[z].x+" cm   "+describe(z,a[z])};
      }
    };
  });

  register("rl-transient","一個功率，兩個電流","找出磁場儲能功率達到 2.5 W 的時刻，再收一筆較早、一筆較晚的非零讀數。能把電流倒推回來嗎？",c=>{
    const r=triple(c.rows,(a,b,d)=>{
      const [x,y,z]=[a,b,d].sort((i,j)=>i.x-j.x);
      return x.ys[0]>0&&y.ys[0]===2.5&&z.ys[0]<y.ys[0];
    });
    if(!r)return {need:"找 2.5 W 的一筆，還要功率較低、但不為零的前後兩筆。"};
    r.sort((i,j)=>i.x-j.x);
    const ends=[r[0],r[2]],label=i=>num(i/40,3)+" A";
    const amps=ends.map((s,k)=>.5+(k?1:-1)*sqrt(.25-s.ys[0]/10));
    const curves=ends.map((s,k)=>curve(40,u=>[32+k*234+182*u,185-48*10*u*(1-u)]));
    return {
      keys:r.map(s=>s.k),
      ask:"沿兩幅圖的曲線拉動圓點，貼近各自的功率虛線。左圖推測峰前電流，右圖推測峰後電流，每格 0.025 A。",
      hint:"橫軸為電流 I，縱軸為功率 I × (10−10I)。接通後電流一路增加，功率過峰後，交點要選在哪一側？",
      axes:[axis("峰前電流",40,20,label),axis("峰後電流",40,20,label)],
      draw(a,t){
        W(240,22,r[1].x+" ms · "+r[1].ys[0]+" W",mint,18);
        for(const [k,s]of ends.entries()){
          const col=k?gold:blue,x=32+k*234,y=185-48*s.ys[0];
          L(x,185,x+182,185,dim,2);L(x,185,x,51,dim,2);stops(x,185,x+182,185,40,4,7);
          L(x+91,65,x+91,185,steel,2,true);
          P(curves[k],ink,2.5);
          L(x,y,x+182,y,col,2.5,true);
          const [px,py]=curves[k][a[k]];
          L(px,py,px,py+t*(185-py),col,3);
          W(x+91,45,s.x+" ms · "+s.ys[0]+" W",col,17);
          W(x+91,214,label(a[k]),col,20);
        }
      },
      grips:()=>[rail(0,curves[0],blue),rail(1,curves[1],gold)],
      live:([i,j])=>label(i)+" → "+label(j)+"   ΔI = "+pm((j-i)/40,3)+" A",
      judge(a){
        const good=amps.every((v,k)=>abs(a[k]/40-v)<=.01255);
        const msg=good?"功率已經下降，電流卻繼續增加。兩筆分別落在曲線兩側。":
          a[0]>=20||a[1]<=20?"功率線有兩個交點。接通初期電流較小，電壓較大。":"時序對了。沿曲線找最靠近功率虛線的交點。";
        return {ok:good,note:msg+"  I = "+label(a[0])+" / "+label(a[1])};
      }
    };
  });

  register("diode-rectifier","把六個補電峰分給兩路","用相同峰值量兩顆不同電容，兩筆峰谷差都在 0.2 至 0.5 V 之間。兩路開始都充滿，各自持續供應 10 mA，每 10 ms 最多只能替一路補到原峰值。",c=>{
    const r=pair(c.rows,(a,b)=>a.x===b.x&&a.z!==b.z&&min(a.ys[1],b.ys[1])>=.2&&max(a.ys[1],b.ys[1])<=.5);
    if(!r)return {need:"峰值不換，改用另一顆電容。要有兩筆峰谷差落在 0.2 至 0.5 V 的不同紀錄。"};
    const gap=r.map(s=>s.ys[1]),X=i=>60+52*i,Y=(k,d)=>16+151*k+15*d;
    function run(a){
      let A=0,B=0,count=0;
      const worst=[0,0];
      for(let t=0;t<7;t++){
        worst[0]=max(worst[0],(++A)*gap[0]);worst[1]=max(worst[1],(++B)*gap[1]);
        if(a[t]===0){A=0;count++;}
        if(a[t]===2){B=0;count++;}
      }
      return {worst,count,valid:max(...worst)<=1+1e-9};
    }
    let few=7;
    for(let z=0;z<729;z++){
      const v=run(list(5,n=>Math.floor(z/3**n)%3));if(v.valid)few=min(few,v.count);
    }
    const sockets=n=>line(2,X(n+1),83,X(n+1),154);
    return {
      keys:r.map(s=>s.k),
      ask:"把六個接片推向上路 A、下路 B 或留在中間不用。撐滿 70 ms，兩路從峰值都不能掉超過 1 V，包含補電前的瞬間。補電次數越少越好。",
      hint:"每多等 10 ms 就多掉一筆量到的峰谷差。接片只會把自己那一路的跌幅歸零。別忘了最後一格也在放電。",
      axes:list(5,n=>choice((n+1)*10+" ms",["補上路 A","留空","補下路 B"],1)),
      draw(a,t){
        const f=run(a);
        for(const k of [0,1]){
          const col=k?gold:blue,y=Y(k,0),z=k?154:83;
          L(59,y,X(7),y,dim,1,true);L(59,y+15,X(7),y+15,red,1.7,true);
          W(31,y+11,k?"B":"A",col,18);
          W(45,y+53,num(f.worst[k])+" V",f.worst[k]>1?red:col,16);
          let q=0;
          for(let n=0;n<7;n++){
            const x=X(n),d=q+gap[k];
            L(x,Y(k,q),X(n+1),Y(k,d),col,2.5);
            C(X(n+1),Y(k,d),3,d>1+1e-9?red:col);
            if(a[n]===2*k){
              L(X(n+1),Y(k,d),X(n+1),y,col,2);
              L(X(n+1),z,X(n+1),k?y:60,col,1.6,true);
              q=0;
            }else q=d;
            if(7*t>=n&&7*t<n+1)C(x+52*(7*t-n),Y(k,d-gap[k]*(1+n-7*t)),3.5,ink);
          }
        }
        for(const [n,k]of a.entries()){
          const x=X(n+1),col=[blue,dim,gold][k];
          W(x-23,119,10*(n+1),dim,15);
          L(x,83,x,154,steel,3);post(x,83,blue,4);post(x,154,gold,4);
          L(x,118.5,x,sockets(n)[k][1],col,5);
          C(x,118.5,4,dim);
        }
        W(53,119,"0",dim,16);W(424,119,"70 ms",ink,16);
      },
      grips:a=>a.map((k,n)=>rail(n,sockets(n),[blue,ink,gold][k])),
      live:a=>{const f=run(a);return "A "+num(f.worst[0])+" V  B "+num(f.worst[1])+" V    N = "+f.count;},
      judge(a){
        const f=run(a),ok=f.valid&&f.count===few;
        const msg=ok?"波谷都守住了。決定最深波谷的是兩次補電間最長的空檔，平均次數一樣仍可能失敗。":
          f.worst[0]>1?"上路的空檔太長。從上一次補電開始，數到下一次補電之前。":
          f.worst[1]>1?"下路曾越過紅線。補電能升回峰值，但救不回先前已太低的谷底。":"兩路已經符合。重新分配時間，還可以少用補電峰。";
        return {ok,note:msg+"  A "+num(f.worst[0])+" V   B "+num(f.worst[1])+" V   N = "+f.count};
      }
    };
  });

  register("semiconductor-led","兩束光共用一片遮板","換光色也換電流，量兩束均勻的光。只讓一部分通過，要讓每秒通過的兩色光子數相等，且合計光功率達到指定值。",c=>{
    const r=pair(c.rows,(a,b)=>a.x!==b.x&&a.z!==b.z);
    if(!r)return {need:"兩次要用不同光色，也要換到不同的電流。"};
    const sum=r[0].ys[0]/r[0].z+r[1].ys[0]/r[1].z;
    const target=round(10*sum*min(r[0].z,r[1].z)*(.63+.06*c.variant))/10,count=target/sum;
    const point=(i,j)=>[156+i*4.5,203-j*3.85],pct=i=>2.5*i+" %";
    const power=(i,k)=>r[k].ys[0]*i/40,colors=r.map(s=>[red,mint,blue][s.i]);
    return {
      keys:r.map(s=>s.k),
      ask:"拖直角遮板。左右改上方光束、上下改左方光束的透光率，每格 2.5%，各自取最靠近理想值的一格。合計目標為"+" "+num(target)+" mW",
      hint:"電流乘透光率，對應通過的光子數。將兩筆毫瓦各除以毫安，兩個商的和再乘共同通過的等效電流，就是合計光功率。",
      axes:[axis("上方透光率",40,0,pct),axis("左方透光率",40,0,pct)],
      draw([i,j],t){
        const [x,y]=point(i,j),[p,q]=colors;
        for(let k=0;k<20;k++){
          const h=160.5+k*9,u=199.15-k*7.7;
          L(h,25,h,49,p,2);L(126,u,156,u,q,2);
          if(h<x){L(h,49,h,218,p,1.4);if(k%3===0)C(h,49+t*169,3,p);}
          if(u>y){L(156,u,358,u,q,1.4);if(k%3===0)C(156+202*t,u,3,q);}
        }
        L(156,49,336,49,dim,2);L(156,49,156,203,dim,2);
        stops(156,49,336,49,20,5,8);stops(156,49,156,203,20,5,-8);
        R(x,42,343-x,y-42,steel,dim,2);
        P([[x,42],[x,y],[343,y]],ink,3);
        W(86,26,"#"+r[0].n,p,18);W(86,88,"#"+r[1].n,q,18);
        W(80,50,r[0].z+" mA",p,17);W(80,112,r[1].z+" mA",q,17);
        for(const [k,v]of [i,j].entries()){
          const col=colors[k];W(410,61+k*103,pct(v),col,20);
          W(410,86+k*103,num(power(v,k),3)+" mW",col,16);
        }
        W(74,208,"Σ "+num(target)+" mW",ink,16);
      },
      grips:([i,j])=>[handle([0,1],...point(i,j),(a,p,f)=>[snap(a[0]+(p[0]-f[0])/4.5,40),snap(a[1]-(p[1]-f[1])/3.85,40)],ink)],
      live:([i,j])=>"P₁ "+num(power(i,0),3)+" mW    P₂ "+num(power(j,1),3)+" mW    Σ "+num(power(i,0)+power(j,1),3)+" mW",
      judge(a){
        const ok=a.every((v,k)=>abs(v-count*40/r[k].z)<=.50001);
        const p=power(a[0],0)+power(a[1],1),d=(a[0]*r[0].z-a[1]*r[1].z)/40;
        const msg=ok?"透光率取到最接近的一格。光子數相同時，光子能量較大的那束功率較高。":
          abs(d)>(r[0].z+r[1].z)*.0125?"每秒通過的光子數還不等。比較兩邊的電流乘透光率。":
          p>target?"光子數接近了，但合計功率偏高。":"光子數接近了，再依目標功率核對兩邊的理想開度。";
        return {ok,note:msg+"  Σ "+num(p,3)+" mW   ΔI = "+pm(d,3)+" mA"};
      }
    };
  });

  register("oscilloscope","拼回一張完整波形","找一張能放兩週期以上、但峰谷超過八格的紀錄，再找一張不足一週期、峰谷在八格內的紀錄。",c=>{
    const wide=s=>s.ys[0]>=2&&s.ys[1]>8,short=s=>s.ys[0]<1&&s.ys[1]<=8;
    const r=pair(c.rows,(a,b)=>(wide(a)&&short(b))||(wide(b)&&short(a)));
    if(!r)return {need:"拉長時基並放大波高取得超框的長紀錄，再用最短時基、縮小波高取近照。"};
    r.sort((a,b)=>Number(wide(b))-Number(wide(a)));
    const [u,v]=r,widths=[1/3,.5,2/3,.8,1,1.25,1.5,1.75,2,2.5,3],X=i=>widths[i],Y=j=>(j+1)/4;
    const anchor=(i,j)=>[44+36*X(i),119-24*Y(j)],points=grid(widths.length-1,15,anchor);
    return {
      keys:[u.k,v.k],
      ask:"取長紀錄的時基與近照的電壓檔。左端從零向上，拖第一次波峰，重畫十格寬的波形。",
      hint:"十格除以長紀錄的週期數才是一週期。第一個峰離起點四分之一週期，高度是近照峰谷距離的一半。",
      axes:[axis("首峰水平格數",widths.length-1,9,i=>num(X(i),3)+" div"),axis("首峰高度",15,1,j=>Y(j)+" div")],
      draw([i,j],t){
        R(44,23,360,192,bg,dim,4);
        for(let k=0;k<=8;k++)L(44,23+24*k,404,23+24*k,k===4?dim:steel,k===4?2:1);
        for(let k=0;k<=10;k++)L(44+36*k,23,44+36*k,215,steel,1);
        for(const w of widths)L(44+36*w,119,44+36*w,126,dim,1.5);stops(44,119,44,23,16,4,-8);
        const [x,y]=anchor(i,j);
        P(curve(300,w=>[44+360*w,119-24*Y(j)*sin(5*PI*w/X(i))]),mint,2.8);
        L(x,119,x,y,gold,2,true);L(44,y,x,y,blue,2,true);
        C(44+360*t,119-24*Y(j)*sin(5*PI*t/X(i)),4,ink,bg);
        W(439,47,"#"+u.n,blue,17);W(439,69,u.x,blue,18);W(439,89,"ms",blue,16);
        W(439,146,"#"+v.n,gold,17);W(439,168,v.z,gold,18);W(439,188,"V",gold,16);
      },
      grips:()=>[pad(0,1,points,ink)],
      live:([i,j])=>"x = "+num(X(i),3)+" div    y = "+Y(j)+" div    T = "+num(4*u.x*X(i),3)+" ms    Vpp = "+num(2*v.z*Y(j))+" V",
      judge([i,j]){
        const n=10/(4*X(i)),h=2*Y(j),ok=abs(n-u.ys[0])<.001&&h===v.ys[1];
        const msg=ok?"兩軸重建出同一個訊號，換檔沒有改變週期或實際電壓。":
          abs(n-u.ys[0])>=.001?"橫向週期數與長紀錄不合。從過零到第一個波峰只走了四分之一週期。":"波高與近照不合。記錄值是從谷底到峰頂的距離。";
        return {ok,note:msg+"  T = "+num(4*u.x*X(i),3)+" ms    Vpp = "+num(v.z*h)+" V"};
      }
    };
  });

  register("electrostatic-induction","金箔合攏，撤掉一支棒呢？","量兩支不同的棒，第一支當正棒、第二支當負棒。簡化模型中兩次感應量可帶正負相加。讓金箔合攏，還要能找回隱藏的感應。",c=>{
    const r=pair(c.rows);
    if(!r)return {need:"再換一支棒量到不同的金箔感應電量。"};
    const [a,b]=r,q0=[.75,1,1.2][c.variant],dist=s=>[3,18,6,4][s.i];
    const q=(s,i)=>s.ys[0]*(dist(s)+6)/(9+i),label=i=>i+3+" cm";
    const tip=(k,i,d=0)=>turn(240,122,17+4*(i+3)+d,k?-.418:PI+.418);
    const goal=num(q0)+" μC";
    return {
      keys:[a.k,b.k],
      ask:"推兩個棒端靠近球頭，每格 1 cm。中央的雙棒金箔要合攏。右下小窗模擬移走正棒，單獨的負棒要留下這麼大的感應量"+"  "+goal,
      hint:"每支棒的新感應量是舊讀數乘以（舊距離＋6）再除以（新距離＋6），距離用公分。金箔合起來時，兩支棒的作用相抵。",
      axes:[axis("正棒距球頭",40,40,label),axis("負棒距球頭",40,40,label)],
      draw(z,t){
        const [u,v]=r.map((s,k)=>q(s,z[k]));
        W(240,20,"|q′| = "+goal,blue,19);
        for(const [k,cl]of [red,blue].entries()){
          const [x,y]=tip(k,z[k]),h=k?395:85;
          L(...tip(k,0),...tip(k,40),dim,1.5,true);
          for(let m=0;m<=40;m+=5)C(...tip(k,m),2.5,dim);
          L(x,y,...tip(k,z[k],27),cl,13);C(...tip(k,z[k],21),9,cl);W(...tip(k,z[k],21),k?"−":"+",bg,17);
          L(x,y,240,122,cl,1.7,true);
          W(h,128,"#"+r[k].n+" · "+label(z[k]),cl,17);
        }
        card(192,147,96,78);L(240,122,240,166,ink,6);C(240,122,15,steel,ink);
        card(324,147,142,78,blue);W(357,169,"−",blue,22);
        const leaf=(x,p)=>{
          const h=Math.atan(abs(p)*.85);
          for(const sign of [-1,1])L(x+2*sign,165,x+sign*(2+39*sin(h)),165+44*cos(h),gold,4.5);
        };
        leaf(240,u-v);
        L(409,151,409,165,ink,4);leaf(409,v);
        W(94,171,"Σq′",dim,16);W(94,198,pm(u-v,3)+" μC",ink,18);
        if(t<1)C(...tip(0,z[0],26*t),3,ink);
      },
      grips:()=>[rail(0,list(40,i=>tip(0,i)),red),rail(1,list(40,i=>tip(1,i)),blue)],
      live:([i,j])=>"+ "+label(i)+"   − "+label(j)+"    Σq′ = "+pm(q(a,i)-q(b,j),3)+" μC    |q′₋| = "+num(q(b,j),3)+" μC",
      judge([i,j]){
        const v=q(b,j),net=q(a,i)-v,ok=abs(net)<1e-8&&abs(v-q0)<1e-8;
        const msg=ok?"兩支棒各有感應作用，方向相反時金箔會合攏。移走一支，另一支的作用就看得到了。":
          abs(v-q0)>1e-8?"先看右下。只有負棒時，靠近就讓感應增強，退開就變弱。":
          net>0?"右下已符合，中央卻仍偏正。讓正棒退遠一點。":"負棒的位置合適了。把正棒推近，觀察中央是否合攏。";
        return {ok,note:msg+"  Σq′ = "+pm(net,3)+" μC    |q′₋| = "+num(v,3)+" μC"};
      }
    };
  });

  register("electric-heating","兩發合成一發","量兩次電壓相差至少 4 V 的兩秒脈衝。改用一段恆功率脈衝加熱同一條電熱絲，保留兩發合計的熱量。",c=>{
    const r=pair(c.rows,(a,b)=>abs(a.x-b.x)>=4);
    if(!r)return {need:"第二次把電壓拉開至少 4 V，讓兩次的熱量明顯不同。"};
    const total=r[0].ys[0]+r[1].ys[0],time=i=>1+i/4,power=j=>.3*j;
    const corner=(i,j)=>[213+30*time(i),189-13.2*power(j)];
    return {
      keys:r.map(s=>s.k),
      ask:"拉綠色脈衝的右上角。左右改秒數，上下改瓦數。讓右邊的面積與左邊兩塊加起來相差不超過 0.25 J。",
      hint:"每一塊的面積都是功率乘時間。電壓乘兩倍，功率會乘幾倍？可以試試短而高或長而低的脈衝。",
      axes:[axis("單發時間",28,12,i=>time(i)+" s"),axis("單發功率",40,0,j=>num(power(j))+" W")],
      draw([i,j],t){
        const [x,y]=corner(i,j);
        for(const [k,s]of r.entries()){
          const col=k?gold:blue,u=42+k*60,h=6.6*s.ys[0];
          R(u,189-h,60,h,k?"#644621":"#193d60",col,1);
          W(u+30,212,s.x+" V",col,16);
        }
        R(213,y,x-213,189-y,"#194942",mint,2);
        for(let n=0;n<=12;n++){
          const h=189-13.2*n;
          L(42,h,162,h,n%3?steel:dim,1);L(213,h,453,h,n%3?steel:dim,1);
          if(!(n%3))W(23,h,n,dim,15);
        }
        for(let k=0;k<=8;k++){
          L(213+30*k,31,213+30*k,189,dim,1,true);
          if(k<=4)L(42+30*k,31,42+30*k,189,dim,1,true);
        }
        L(213,y,x,y,mint,3);L(x,y,x,189,mint,3);
        L(213+30*time(i)*t,189,213+30*time(i)*t,y,ink,1.8);
        W(103,15,"2 s + 2 s",dim,15);W(189,17,"P (W)",dim,15);W(188,113,"≈",dim,22);W(260,216,time(i)+" s",mint,18);W(384,216,num(power(j))+" W",mint,18);
      },
      grips:([i,j])=>[handle([0,1],...corner(i,j),(a,p,f)=>[snap(i+(p[0]-f[0])/7.5,28),snap(j-(p[1]-f[1])/3.96,40)])],
      live:([i,j])=>time(i)+" s × "+num(power(j))+" W   U ≈ "+num(sqrt(12*power(j)),3)+" V",
      judge([i,j]){
        const e=power(j)*time(i)-total,ok=abs(e)<=.250001;
        const msg=ok?"總熱量一致。拉長時間可以換成較小功率，電壓則按功率的平方根改變。":
          e<0?"綠色面積不夠，增加寬度和高度都能補熱。":"綠色面積太大。原來的兩筆是焦耳數，不必再乘秒數。";
        return {ok,note:msg+"  ΔQ = "+pm(e,3)+" J"};
      }
    };
  });

  register("household-circuit","中線的電流往哪裡去","保留燈箱、保溫盤的功率，只把其中一台換到另一路再量。把兩筆搬到模擬的單相三線電源，兩路各 100 V，相位相反。",c=>{
    const r=pair(c.rows,(a,b)=>abs(a.x)===abs(b.x)&&abs(a.z)===abs(b.z)&&((a.x===b.x)!==(a.z===b.z)));
    if(!r)return {need:"功率檔都不換，只移動燈箱或保溫盤其中一台到另一路。"};
    const label=i=>pm(i-11,0)+" A",expect=r.map(s=>s.ys[0]-s.ys[1]);
    const movable=[68,174].map(y=>line(22,132,y,440,y));
    return {
      keys:r.map(s=>s.k),
      ask:"左右拉兩段中線的箭頭。用帶正負號的有效值記錄，甲路單獨供電為正，向右。上段是換路前，下段是換路後。",
      hint:"兩路電流相位相反，所以在中線相抵。若把一台從甲移到乙，甲少一股電流、乙多同樣一股，中線會改變多少？",
      axes:[axis("換路前中線",22,11,label),axis("換路後中線",22,11,label)],
      draw(a,t){
        for(const [k,s]of r.entries()){
          const h=k?174:68,col=k?gold:mint,x=movable[k][a[k]][0];
          W(57,h-33,"A  "+s.ys[0]+" A",red,17);W(57,h+33,"B  "+s.ys[1]+" A",blue,17);
          A(127,h-33,127+s.ys[0]*14,h-33,red,3);
          A(127+s.ys[1]*14,h+33,127,h+33,blue,3);
          L(132,h,440,h,steel,4);stops(132,h,440,h,22,1,6);
          L(286,h-14,286,h+14,ink,2);
          if(a[k]!==11)A(286,h,x,h,col,4);
          C(286+(x-286)*t,h,4,ink);
          W(57,h,"N  "+label(a[k]),col,18);
          W(115,h,"−",dim,19);W(456,h,"+",dim,19);
        }
        L(22,121,458,121,steel,1.5,true);
      },
      grips:()=>[rail(0,movable[0]),rail(1,movable[1],gold)],
      live:([i,j])=>"N₁ "+label(i)+"   N₂ "+label(j)+"    ΔI = "+pm(j-i)+" A",
      judge([i,j]){
        const ok=i-11===expect[0]&&j-11===expect[1];
        const msg=ok?"兩路有效值一樣時中線才會抵消。移動一台使帶號中線電流改變兩倍的設備電流。":
          j-i!==expect[1]-expect[0]?"換路使兩側同時改變，核對帶號中線電流的變化量。":"變化量對了，再從第一筆甲路電流扣掉乙路。";
        return {ok,note:msg+"  ΔI = "+pm(j-i)+" A"};
      }
    };
  });

  register("rlc-resonance","讓兩座電台一樣響","在 1590 Hz 兩側各量一筆，低頻那筆電流要比高頻少至少 5 mA。只增加電感，讓兩台的電流盡量接近。",c=>{
    const r=pair(c.rows,(a,b)=>{
      const [u,v]=a.x<b.x?[a,b]:[b,a];
      return u.x<1590&&v.x>1590&&v.ys[0]-u.ys[0]>=5;
    });
    if(!r)return {need:"低於 1590 Hz 的一筆較弱，高於 1590 Hz 的一筆較強，電流差至少要有 5 mA。"};
    r.sort((a,b)=>a.x-b.x);
    const base=r.map((s,k)=>(k?1:-1)*sqrt((1000/s.ys[0])**2-100));
    const delta=(k,i)=>2*PI*r[k].x*i/10000,X=(k,i)=>base[k]+delta(k,i);
    const imbalance=i=>abs(abs(X(0,i))-abs(X(1,i)));
    const conv=i=>num(i/10)+" mH";
    return {
      keys:r.map(s=>s.k),
      ask:"左右滑動已插入一半的磁芯。兩筆的電抗差 X 要一正一負，且大小盡量相等。每格增加 0.1 mH，假設電阻不變。",
      hint:"從量到的電流求得原來的 X，低頻為負、高頻為正。增加相同電感，兩點都向正側移動，高頻移得更快。兩點離中央一樣遠時電流相同。",
      axes:[axis("增加的電感",100,50,conv)],
      draw([i],t){
        const x=36+3.8*i;
        R(31,42,408,24,bg,steel,8);
        R(31,45,x-19,18,dim,ink,4);
        for(let k=0;k<28;k++)L(62+13.5*k,34,53+13.5*k,74,gold,5);
        L(36,87,416,87,dim,2);stops(36,87,416,87,100,10,8);
        W(233,19,"ΔL = "+conv(i),gold,18);
        L(230,105,230,212,ink,2,true);
        for(const [k,s]of r.entries()){
          const h=135+k*65,col=k?gold:blue;
          const z=230+.99*X(k,i);
          L(38,h,445,h,steel,3);stops(50,h,410,h,18,1,5);
          L(230,h,z,h,col,5);
          post(230+.99*base[k],h,col,4);
          C(230+.99*X(k,i*t),h,6,col,bg);
          W(111,h-18,s.x+" Hz",col,17);W(353,h-18,pm(X(k,i),1)+" Ω",col,18);
          W(22,h,"−",blue,19);W(456,h,"+",red,19);
        }
        W(231,222,"0",ink,16);
      },
      grips:()=>[rail(0,line(100,36,54,416,54),ink)],
      live:([i])=>"ΔL = "+conv(i)+"   X₁ = "+pm(X(0,i),2)+" Ω   X₂ = "+pm(X(1,i),2)+" Ω",
      judge([i]){
        const dx=imbalance(i);
        const ok=X(0,i)<0&&dx<=min(imbalance(max(0,i-1)),imbalance(min(100,i+1)))+1e-9;
        const msg=ok?"兩個電抗仍在共振的不同側，大小已最接近。串聯電阻相同，電流也接近了。":
          abs(X(0,i))>abs(X(1,i))?"低頻那筆離中央較遠，容抗的影響仍偏強。":"高頻那筆離中央較遠，增加的感抗太多了。";
        return {ok,note:msg+"  I = "+num(1000/hypot(10,X(0,i)))+" / "+num(1000/hypot(10,X(1,i)))+" mA"};
      }
    };
  });

  register("voltage-divider","替感測器補回分壓比","同一顆感測器量兩種輸入。接上理想高阻抗放大器，不額外分流。讓輸出都恢復成未接感測器時的一半電源電壓。",c=>{
    const r=pair(c.rows);
    if(!r)return {need:"保留這個感測器，換一個輸入電壓再讀一次。"};
    const d=i=>i/4,gain=i=>1+d(i)/8;
    const points=list(60,i=>{
      const j=min(2,Math.floor(i/20)),u=i-j*20;
      return [193+(j%2?20-u:u)*10,193-j*32];
    });
    const error=(i,s)=>gain(i)*s.ys[0]-s.x/2;
    return {
      keys:r.map(s=>s.k),
      ask:"沿蛇形電阻拉回授接點。每格 0.25 kΩ，讓同一個抽頭修好兩次讀數。",
      hint:"放大器會把量到的電壓乘上 1＋R / 8 kΩ。先把每筆輸入除以二，再和感測器輸出比一比。",
      axes:[axis("回授電阻",60,0,i=>num(d(i))+" kΩ")],
      draw([i],t){
        P([[144,26],[144,111],[242,68]],ink,2,steel,true);
        W(163,49,"+",ink,20);W(163,88,"−",ink,21);
        L(53,49,144,49,blue,3);post(53,49,blue);
        W(94,25,"Vᵢ",blue,18);
        L(242,68,436,68,mint,3);post(436,68,mint);
        W(334,44,"× "+num(gain(i),5),mint,19);
        L(109,88,144,88,ink,3);L(109,88,109,126,ink,3);
        S(109,126,109,192,8,8,ink);L(109,192,109,206,ink,3);
        for(let n=0;n<3;n++)L(92+4*n,206+n*5,126-4*n,206+n*5,dim,2);
        W(59,160,"8 kΩ",ink,18);post(109,109,ink,3);
        P([[109,109],[133,109],[133,193],points[0]],gold,3);
        P(points,steel,7);
        for(const [u,v]of points)L(u,v-5,u,v+5,dim,1.6);
        if(i)P(points.slice(0,i+1),gold,4);
        const [x,y]=points[i];
        P([[436,68],[436,y-15],[x,y-15],[x,y]],mint,2.5);
        C(436+(x-436)*t,y-15,4,mint);
        W(290,219,"R = "+num(d(i))+" kΩ",gold,17);
      },
      grips:()=>[rail(0,points,gold)],
      live:([i])=>"G = "+num(gain(i),5)+"    U₁ = "+num(gain(i)*r[0].ys[0],3)+" V    U₂ = "+num(gain(i)*r[1].ys[0],3)+" V",
      judge([i]){
        const e=r.map(s=>error(i,s)),ok=e.every((v,k)=>abs(v)<=r[k].ys[0]/64+.00001);
        const msg=ok?"兩筆都回到半電源電壓。放大器補的是比例，感測器仍在分流。":
          e[0]<0?"補得不夠。增加接入的回授電阻，放大倍率就會提高。":"倍率太大，輸出已超過未接感測器時的電壓。";
        return {ok,note:msg+"  ΔU = "+pm(e[0],3)+" / "+pm(e[1],3)+" V"};
      }
    };
  });

  kit.inquiry.revise("voltage-divider","一顆電阻救回分壓器","感測器不能拔掉。量兩個輸入電壓。現在只有一顆可調電阻，可以和其中一顆 3 kΩ 電阻串聯，或並在任一臂。怎樣找回半電源輸出，又盡量省電？",c=>{
    const r=pair(c.rows);
    if(!r)return {need:"保留這個感測器，換一個輸入電壓再讀一次。"};
    // Slope of the measured transfer curve. The sealed sample contributes
    // an extra conductance to the bottom arm. No sample index is available.
    const ratio=(r[1].ys[0]-r[0].ys[0])/(r[1].x-r[0].x),G=(1/ratio-2)/3;
    const modes=["上臂串聯","上臂並聯","下臂並聯","下臂電阻串聯"];
    const ports=[[104,85],[205,66],[205,163],[104,183]];
    const resistance=i=>(i+1)/2,label=i=>resistance(i)+" kΩ";
    const supply=max(...r.map(s=>s.x));
    const circuits=modes.map((_,k)=>list(23,i=>{
      const z=resistance(i);
      const top=k===0?3+z:k===1?1/(1/3+1/z):3;
      const low=1/(G+1/(k===3?3+z:3)+(k===2?1/z:0));
      const gain=low/(low+top),mA=supply/(top+low);
      return {gain,mA,balanced:abs(gain-.5)<=.002+1e-9};
    }));
    const least=min(...circuits.flat().filter(p=>p.balanced).map(p=>p.mA));
    const Y=i=>194-7*i;
    return {
      keys:r.map(q=>q.k),
      ask:"把藍色插頭拖到四個插座之一，移金色滑片選阻值。兩次輸出都要在輸入的 49.8% 至 50.2% 之間。比一比符合的接法，留下電池總電流最小的。",
      hint:"兩次輸出差除以輸入差，就是原分壓比。感測器讓下臂變小。除了把上臂也變小，還能調高下臂的等效電阻嗎？下方串聯插座只調整 3 kΩ 這一路。",
      axes:[choice("補償電阻接法",modes),axis("補償電阻",23,8,label)],
      draw([k,i],t){
        const x=104,m=205,s=277;
        for(const [y,title,end] of [[19,"Vᵢₙ",m],[115,"Vₒᵤₜ",s],[213,"0 V",s]]){
          W(43,y,title,ink,17);
          L(77,y,end,y,dim,2.8);post(77,y,ink,4);post(x,y,ink,3.5);post(m,y,ink,3.5);
        }
        for(const [a,b] of [[19,115],[115,213]]){
          L(x,a,x,a+8,dim,2.5);S(x,a+8,x,a+40,4,7,ink);
          W(48,a+25,"3 kΩ",ink,17);
          L(x,a+40,x,b-48,dim,2.5);L(x,b-12,x,b,dim,2.5);
        }
        for(const [n,[u,v]] of ports.entries()){
          const shunt=n===1||n===2;
          if(shunt){
            L(u,n===1?19:115,u,v-18,dim,2.5);
            L(u,v+18,u,n===1?115:213,dim,2.5);
          }
          if(n===k){
            R(u-23,v-17,46,34,"#193652",blue,7);
            P([[u,v-18],[u-15,v-18],[u-15,v-13]],blue,2.4);
            S(u-15,v-13,u-15,v+13,3,4,blue);
            P([[u-15,v+13],[u-15,v+18],[u,v+18]],blue,2.4);
            L(u+15,v-11,u+15,v+11,blue,2.5);
            C(u+15,v-11+22*t,2.7,ink);
          }else{
            R(u-23,v-19,46,38,"none",steel,8);
            if(!shunt)L(u,v-18,u,v+18,dim,2.6);
          }
          post(u,v-18,k===n?blue:dim,4);post(u,v+18,k===n?blue:dim,4);
        }
        L(s,115,s,139,mint,2.5);L(s,189,s,213,mint,2.5);
        R(s-25,139,50,50,"#143338",mint,7);W(s,164,"R ?",mint,18);
        W(282,30,"ΔV "+num(abs(r[1].x-r[0].x))+" V",ink,16);
        W(282,62,"ΔU",dim,16);W(282,85,num(abs(r[1].ys[0]-r[0].ys[0]),4)+" V",mint,17);
        card(330,9,139,223);
        R(353,31,22,165,"#593d20",gold,3);
        for(let n=0;n<=23;n++){
          L(350,Y(n),380,Y(n),n<=i?gold:dim,2);
          if([0,5,11,17,23].includes(n))W(432,Y(n),resistance(n),ink,16);
        }
        A(397,Y(i),364,Y(i),gold,3);L(397,194,397,Y(i),gold,2);
        W(400,216,label(i),gold,18);
      },
      grips:()=>[rail(0,ports,blue),rail(1,line(23,397,Y(0),397,Y(23)),gold)],
      live:([k,i])=>modes[k]+"   "+label(i)+"    |ΔU| = "+num(abs(r[1].ys[0]-r[0].ys[0]),4)+" V    |ΔV| = "+num(abs(r[1].x-r[0].x))+" V",
      judge([k,i]){
        const {gain,mA,balanced}=circuits[k][i],ok=balanced&&mA<=least+1e-8;
        const msg=ok?"上下臂等效阻值相當。能平分電壓時，總電阻越大，電池供電越省。":
          balanced?"已經平分。上臂並聯會讓電池多供電，能否改在下臂原有的電阻上串聯？":
          k===0||k===2?"這個插座使輸出占比更低。想辦法降低上臂阻值，或提高下臂的等效阻值。":
          k===3&&G>=1/3-.001?"光是感測器一支路就已經分流太多。下方用有限的串聯電阻無法把整個下臂提高到 3 kΩ。":
          gain<.5?"下臂分到的電壓不足。並聯電阻越小分流越多，串聯電阻越大分流越少。":
          "下臂分到的電壓過多。比較兩次輸出占輸入的比例，試著減少補償。";
        return {ok,note:msg+"  U = "+r.map(s=>num(s.x*gain,3)).join(" / ")+" V    I ("+supply+" V) = "+num(mA,3)+" mA"};
      }
    };
  });

  register("rc-timer","補上門控器遺失的一格","量到一筆不低於 3 V、一筆低於 3 V，時間至少隔一秒。兩筆正中間的記錄遺失了。",c=>{
    const r=pair(c.rows,(a,b)=>abs(a.x-b.x)>=1-1e-8&&(a.ys[0]<3)!==(b.ys[0]<3));
    if(!r)return {need:"從開門、關門各取一筆，兩次至少隔一秒。"};
    r.sort((a,b)=>a.x-b.x);
    const [a,b]=r.map(s=>s.ys[0]),mid=(r[0].x+r[1].x)/2;
    const voltage=i=>(i+1)/4,Y=v=>187-16*v;
    return {
      keys:r.map(s=>s.k),
      ask:"拖動中間電容的電量線，補上當時的電壓，每格 0.25 V。兩道環分別顯示前後半段還保留幾成。",
      hint:"前半和後半放電同樣久。每段結束電壓除以開始電壓要相同，不是各降相同伏特數。",
      axes:[axis("中間電壓",35,35,i=>num(voltage(i))+" V")],
      draw([i],t){
        const v=voltage(i);
        for(const [k,x]of [64,240,416].entries()){
          const q=[a,v,b][k],col=[blue,mint,gold][k],y=Y(q);
          R(x-30,42,60,146,bg,dim,6);
          R(x-26,y,52,187-y,col,"none",2);
          L(x-35,Y(3),x+35,Y(3),red,2.5,true);
          L(x-34,y,x+34,y,ink,2);
          W(x,22,[r[0].x,mid,r[1].x][k]+" s",col,17);
          W(x,215,num(q,3)+" V",col,18);
        }
        for(const [k,d]of [v/a,b/v].entries()){
          const x=152+176*k,col=d>1?red:[blue,gold][k];
          C(x,109,30,bg,steel,7);
          P(arc(x,109,30,-PI/2,2*PI*min(d,1)*t-PI/2),col,6);
          A(x-14,109,x+14,109,col,3);
          W(x,166,num(d*100,1)+" %",col,16);
        }
        stops(273,187,273,43,36,4,8);
      },
      grips:()=>[rail(0,line(35,240,Y(.25),240,Y(9)))],
      live:([i])=>mid+" s · "+num(voltage(i))+" V    "+num(voltage(i)*100/a,1)+" % → "+num(b*100/voltage(i),1)+" %",
      judge([i]){
        const v=voltage(i),ok=abs(v-sqrt(a*b))<=.125001;
        const msg=ok?"兩段保留比例已在刻度精度內相符。中間電壓的平方約等於兩端電壓的乘積。":
          v/a>b/v?"前半段保留太多，後半段保留太少。試著降低中間電壓。":"前半段保留太少。放電中的電壓也不會自己回升。";
        return {ok,note:msg+"  "+mid+" s · "+num(v)+" V"};
      }
    };
  });

  register("electrolysis","分接扇形鍍片","取工時不同、鍍銅質量也不同的兩筆記錄。半徑 50 mm 的圓片分成扇區，短班接藍色內環，長班接金色外環。各班的銅均勻分布在自己接到的面積上。",c=>{
    const r=pair(c.rows,(a,b)=>(a.i<3)!==(b.i<3)&&a.ys[0]!==b.ys[0]);
    if(!r)return {need:"300 秒和 600 秒各量一筆，質量要不同。"};
    r.sort((a,b)=>a.i-b.i);
    const parts=[40,45,50,55,65,75],angle=k=>(-75+parts.slice(0,k).reduce((s,w)=>s+w,0))*PI/180;
    const at=(k,d)=>turn(122,120,d,(angle(k)+angle(k+1))/2);
    const move=k=>[at(k,67),at(k,99)];
    const span=a=>15+a.reduce((v,d,k)=>v+(d?0:parts[k]),0);
    // Copper density is 8.96 mg/mm³. A thickness in mm becomes μm.
    const plate=(k,d)=>1000*r[k].ys[0]/(8.96*PI*2500*d/360);
    const layer=w=>[plate(0,w),plate(1,360-w)],gap=w=>abs(plate(0,w)-plate(1,360-w));
    const best=min(...list(63,m=>gap(span(list(5,k=>(m>>k)&1)))));
    return {
      keys:r.map(s=>s.k),
      ask:"把各扇區接點推向藍色內環或金色外環。上端兩小片各 15°，各固定給一班。讓兩班的平均鍍層厚度差最小。",
      hint:"整圓是 360°，每班得到的面積和角度總和成正比。鍍層要一樣厚，就要讓面積比接近兩班的質量比。",
      axes:parts.map((d,k)=>choice(d+"°",["短班內環","長班外環"],(11>>k)&1?0:1)),
      draw(a,t){
        const w=span(a),h=layer(w),mag=55/max(...h);
        const tile=(u,v,z)=>P([[122,120],...arc(122,120,106,u,v,22)],bg,1.8,z?"#5a4227":"#183f61",true);
        for(let k=0;k<6;k++)tile(angle(k),angle(k+1),a[k]);
        tile(-7*PI/12,-PI/2,0);tile(-PI/2,-5*PI/12,1);
        C(122,120,67,"none",blue,2);C(122,120,99,"none",gold,2);
        for(const [k,z]of a.entries()){
          const [p,q]=move(k);
          L(...p,...q,ink,2.2);post(...p,blue,3);post(...q,gold,3);
          W(...at(k,41),parts[k]+"°",ink,15);
        }
        for(const [k,v]of h.entries()){
          const col=k?gold:blue,y=28+52*k;
          W(352,y,(k?600:300)+" s · "+r[k].ys[0]+" mg",col,17);
          W(352,y+23,(k?360-w:w)+"° · "+num(v,3)+" μm",ink,17);
        }
        const s=251+204*w/360;
        R(251,200,204,13,steel,dim,2);
        R(251,200-mag*h[0]*t,s-251,mag*h[0]*t,blue,"none",1);
        R(s,200-mag*h[1]*t,455-s,mag*h[1]*t,gold,"none",1);
        L(251,200-mag*h[0],455,200-mag*h[0],ink,1.6,true);
      },
      grips:a=>a.map((v,k)=>rail(k,move(k),v?gold:blue)),
      live:a=>{const u=span(a),h=layer(u);return "300 s · "+u+"° · "+num(h[0],3)+" μm    600 s · "+(360-u)+"° · "+num(h[1],3)+" μm";},
      judge(a){
        const w=span(a),[u,v]=layer(w),ok=gap(w)<=best+1e-9;
        const msg=ok?"鍍銅量不同，分到的面積也要不同。這個分法讓每單位面積的銅量最接近。":
          u>v?"短班鍍得比較厚。試讓內環接到更多角度，也可以交換兩片大小不同的扇區。":"長班鍍得比較厚。把較大的面積分給外環，銅就會鋪得薄些。";
        return {ok,note:msg+"  Δh = "+pm(u-v,3)+" μm"};
      }
    };
  });

  register("bode-low-pass","把音量補回來以後","量兩塊截止頻率不同的濾波器，串接在一起。理想緩衝器隔開兩塊，最後加上一個全頻等量的增益。",c=>{
    const r=pair(c.rows,(a,b)=>a.x!==b.x);
    if(!r)return {need:"改變截止頻率，保留兩個頻率的增益讀數。"};
    const [lo,hi]=[0,1].map(k=>r[0].ys[k]+r[1].ys[k]);
    const delta=i=>lo+i/10,db=x=>pm(x,2)+" dB";
    const gain=arc(98,100,82,PI*.74,PI*2.26,100);
    return {
      keys:r.map(s=>s.k),
      ask:"轉藍色旋鈕加增益，讓 200 Hz 最接近原音量，每格 0.1 dB。並在下方粗尺預測補償後的 4 kHz 位置，每格 2 dB。",
      hint:"串接時，同一頻率的兩筆分貝直接相加。增益會把低音和高音都抬高相同的分貝數。下尺往右代表衰減越多。",
      axes:[axis("共同增益",100,0,i=>db(i/10)),axis("補償後高音",70,0,j=>db(-2*j))],
      draw([i,j],t){
        C(98,100,71,steel,dim,2);P(gain,blue,2);
        for(const [k,p]of gain.entries())C(...p,k%10?1.05:2.7,k%10?dim:ink);
        L(98,100,...gain[i],blue,4);C(98,100,57,bg,dim,1.5);
        W(98,72,"200 Hz",blue,18);W(98,99,db(delta(i)),ink,16);
        W(98,127,"G "+db(i/10),blue,15);
        W(98,201,"0 → +10 dB",dim,16);
        for(const [k,s]of r.entries()){
          const x=210+129*k;
          card(x,20,115,76);
          W(x+58,42,s.ys[0]+" dB",blue,16);
          W(x+58,73,s.ys[1]+" dB",gold,16);
        }
        W(261,128,"4 kHz",gold,18);W(399,128,db(-2*j),gold,18);
        L(198,181,464,181,steel,9);stops(198,186,464,186,70,5,9);
        L(198,181,198+3.8*j*t,181,gold,6);
        W(205,218,"0",dim,16);W(331,218,"−70",dim,16);W(446,218,"−140",dim,16);
      },
      grips:()=>[rail(0,gain,blue),rail(1,line(70,198,181,464,181),gold)],
      live:([i,j])=>"G "+db(i/10)+"   200 Hz "+db(delta(i))+"   4 kHz ? "+db(-2*j),
      judge([i,j]){
        const h=hi+i/10,good=abs(delta(i))<=.050001,ok=good&&abs(-2*j-h)<=1.000001;
        const msg=ok?"低音恢復，高音仍有衰減。全頻補償不會改變兩頻點之間的分貝差。":
          !good?"先比較低音和原來的 0 dB，兩塊濾波器都會削弱低音。":
          -2*j<h?"估計的高音太弱。記得把共同增益也加到高音。":"估計的高音太強。確認兩塊的高頻衰減都計入了。";
        return {ok,note:msg+"  200 Hz "+db(delta(i))+"   4 kHz ? "+db(-2*j)};
      }
    };
  });
})(window.ProbeLab);
