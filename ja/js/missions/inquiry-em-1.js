/* Evidence from the student's electrical and atomic measurements. */
(function(kit){
  "use strict";
  const {register,axis,choice,rail,pad,handle,line}=kit.inquiry;
  const {L,A,C,R,P,W,S,wave,mint,gold,blue,red,violet,ink,dim,steel,bg}=kit.art.tools;
  const {PI,sin,cos,abs,min,max,sign,sqrt,round,hypot,atan2,exp,log}=Math;
  const {num,pm,clamp,snap,list,curve,pair,triple,grid,arc,turn,card,post,stops}=kit.inquiryEM;

  register("coulomb","2個の球とつり合う糸","正の試験球で2通りの距離を測ろう。長い方は短い方の1.6倍以内。同じ封入球を2個置く。",c=>{
    const r=pair(c.rows,(a,b)=>max(a.x,b.x)<=1.6*min(a.x,b.x));
    if(!r)return {need:"2つの力を同じ目盛で読めるよう、近い値の中心間距離を2通り選んで測ろう。"};
    const [a,b]=r,d=106/max(a.x,b.x),F=r.map(v=>v.ys[0]);
    const unit=[.2,.25,.5,1,2,2.5,5,10].find(u=>10*u>=max(...F.map(abs)));
    const at=i=>+(unit*(i-10)).toFixed(3),label=i=>pm(at(i))+" N",tip=(i,j)=>[348+8.5*(i-10),116-8.5*(j-10)];
    const paper=grid(20,20,tip);
    return {
      keys:[a.k,b.k],
      ask:"1個目を右、2個目を上に置く。金色の糸の端を引き、正の試験球に働く合力をゼロにしよう。右と上が正。",
      hint:"測定値が正なら反発する。右の球が試験球を押す向きから糸を引く向きを考えよう。各方向で半目盛まで。",
      axes:[axis("水平方向の張力",20,10,label),axis("鉛直方向の張力",20,10,label)],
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
        const note=ok?"両方向でつり合った。糸の張力が2個の球による電気力の合力を打ち消す。":
          abs(x)>u?(x>0?"合力が右向き。右の球が引くか押すかを見直そう。":"合力が左向き。右の球が引くか押すかを見直そう。"):
          y>0?"横はつり合ったが縦の合力が上向き。":"横はつり合ったが縦の合力が下向き。";
        return {ok,note:note+"  T = ("+at(i)+", "+at(j)+") N"};
      }
    };
  });

  register("ohms","2つの熱量計","6 Ωの内部抵抗と負荷に熱量計を1台ずつ付ける。負荷が6 Ωより小さい場合と大きい場合を測ろう。",c=>{
    const r=pair(c.rows,(a,b)=>(a.x-6)*(b.x-6)<0);
    if(!r)return {need:"6 Ωの両側で負荷電力を1回ずつ測ろう。"};
    const [a,b]=r,inside=r.reduce((h,v)=>h+6*v.ys[0]/v.x,0),outside=a.ys[0]+b.ys[0];
    const liquid=(x,n)=>list(n,i=>[x,187-144*i/n]),l=liquid(60,24),h=liquid(420,12);
    const degree=i=>"+"+i+" K";
    return {
      keys:[a.k,b.k],
      ask:"各1秒ずつ通電し、それぞれの熱量計に熱が残る。1 Jで1 K上昇。両方の液柱を合計の温度上昇に最も近い目盛まで引こう。",
      hint:"毎回、内部抵抗と負荷の電流は同じ。発熱の比は抵抗の比に等しい。測ったのは負荷だけ。",
      axes:[axis("内部抵抗の温度上昇",24,0,degree),axis("負荷の温度上昇",12,0,degree)],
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
        const note=!b?"まず負荷側を確認。各電力に1秒を掛けて足す。":!a?"内部抵抗側を見直そう。各回の負荷電力にそのときの6 Ω / Rを掛ける。":"同じ1秒でも内部抵抗が受け取る熱量は異なる。";
        return {ok:a&&b,note:note+"  6 Ω  "+i+" J · R  "+j+" J"};
      }
    };
  });

  register("iv-measurement","ずれた目盛板を作り直す","電流計の零点がずれている。3 V以上離れた2点を測り、この抵抗専用の電圧目盛を作ろう。",c=>{
    const r=pair(c.rows,(a,b)=>abs(a.x-b.x)>=3);
    if(!r)return {need:"針が近いと目盛を合わせにくい。電圧差が3 V以上になる2点を測ろう。"};
    const X=v=>62+4*v,zero=i=>2*i-8,full=j=>52+2*j;
    const estimate=([i,j],v)=>zero(i)+(full(j)-zero(i))*v/7;
    const label=x=>x+" mA";
    return {
      keys:r.map(a=>a.k),
      ask:"下の目盛板の両端を引き、2つの電圧の目盛を上の実測針に合わせよう。各針の許容差は0.8 mA。",
      hint:"2本の針の間隔で1 Vの幅が決まる。電流計の零点がずれても間隔は変わらない。",
      axes:[axis("0 Vの目盛位置",10,4,i=>label(zero(i))),axis("7 Vの目盛位置",18,9,j=>label(full(j)))],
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
        const note=ok?"2本とも一致した。0 Vの目盛から電流計の零点のずれが分かる。":
          abs(e[0]-e[1])<.01?"針の間隔は合った。両端を同じ向きにずらそう。":"2か所でずれが違う。目盛板の伸ばし方を変えよう。";
        return {ok,note:note+"  ΔI = "+pm(e[0])+" / "+pm(e[1])+" mA"};
      }
    };
  });

  kit.inquiry.revise("iv-measurement","2個目の電池だけを逆にする","電流計は正負どちらも測れるが、ゼロ点が一定量ずれている。電圧の差が 3 V 以上の理想電池を二つ選び、同じ抵抗に1個ずつつなごう。直列につなぐと、電池の向きで読みはどう変わる？",c=>{
    const r=pair(c.rows,(a,b)=>abs(a.x-b.x)>=3);
    if(!r)return {need:"針が近いと目盛を合わせにくい。電圧差が3 V以上になる2点を測ろう。"};
    const [a,b]=r,[u,v]=r.map(q=>q.ys[0]),g=(v-u)/(b.x-a.x);
    // Two memory pointers on a centre-zero instrument. Reversing B changes
    // only its contribution to the current, not the offset of the meter.
    const current=i=>2*(i-60),ma=i=>pm(current(i))+" mA";
    const spot=(mA,d)=>turn(240,217,d,(mA/120-1)*PI/2);
    const tracks=[179,145].map(d=>list(120,i=>spot(current(i),d)));
    return {
      keys:r.map(q=>q.k),
      ask:"A = "+a.x+" V，B = "+b.x+" V。A だけで流れる電流を正とする。外の青い針で同じ向きに直列につないだ読みを、内の金色の針で B だけ逆にした読みを示そう。1目盛りは 2 mA。",
      hint:"二つの読みの差を電圧の差で割ると、1 V あたりの電流の増加がわかる。B を逆にすると B の分だけ向きが変わる。ゼロ点のずれも反転するかな？",
      axes:[axis("同じ向きに直列にした読み",120,60,ma),axis("B だけ逆にした読み",120,60,ma)],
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
        const msg=ok?"2本の針の中点は A だけの読みと一致した。針の間隔の半分は B だけで実際に流れる電流で、ゼロ点のずれは含まれない。":
          sum===u+v||dif===u-v?"読みを足すとずれを2回数え、引くとずれが消えてしまう。電池を2個使っても電流計は一つだよ。":
          span<=0?"同じ向きなら B も正の電流を流す。B だけ逆にしたとき、金色の針は青い針のどちら側かな？":
          mid!==u?"B の寄与は正負が逆になる。二つの読みを平均すると、A だけの読みに戻るはずだよ。":
          "針の中点は合っている。間隔の半分は B だけで流れる電流だね。そこにまだゼロ点のずれが含まれていないかな？";
        return {ok,note:msg+"  ½(I₊ + I₋) = "+pm(mid)+" mA    ½(I₊ − I₋) = "+pm(span)+" mA"};
      }
    };
  });

  register("closed-circuit-emf","パルス負荷で電圧を保つ","異なる2つの電流で端子電圧を測ろう。この6 Vの電池で各1秒の6区間に給電する。電圧が下がりすぎると再起動する。",c=>{
    const r=pair(c.rows);
    if(!r)return {need:"別の電流でも測ろう。開放時の測定も使える。"};
    const [a,b]=r,Ri=(a.ys[0]-b.ys[0])/(b.x-a.x);
    const demand=[.1,.46,.8,.3,.65,1],limit=i=>.03*i,Y=u=>193-151*u;
    const stats=i=>{
      const values=demand.map(d=>min(d,limit(i)));
      return [6-Ri*max(...values),values.reduce((v,h)=>v+h,0)];
    };
    return {
      keys:[a.k,b.k],
      ask:"電流制限のバーを上下し、常に5.55 V以上を保ちつつ供給電荷を最大にしよう。",
      hint:"電圧の低下量を電流の増加量で割ると内部抵抗。電流が大きいほど端子電圧が低い。1目盛は0.03 A。",
      axes:[axis("電流制限バー",33,33,i=>num(limit(i))+" A")],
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
        const note=fails?"一番高いパルスで電圧が下がりすぎた。":ok?"電圧を保てた。もう1目盛上げると再起動する。":"電圧に余裕がある。もっと電荷を送れる。";
        return {ok,note:note+"  Vₘᵢₙ = "+num(V,3)+" V · Q = "+num(Q)+" C"};
      }
    };
  });

  register("resistors","2枚の抵抗膜で分圧器を作る","2通りの合成抵抗を測ろう。その値をそれぞれ長さ40 mmの均一な抵抗膜で再現し、端どうしをつなぐ。",c=>{
    const r=pair(c.rows);
    if(!r)return {need:"別の配線板に差し替え、もう一度抵抗を測ろう。"};
    const [a,b]=r.map(s=>s.ys[0]),V=[4,6,8][c.variant];
    const pos=i=>40+5*i,volts=i=>12*(a*min(1,i/40)+b*max(0,i/40-1))/(a+b);
    const loss=i=>abs(volts(i)-V),travel=line(80,40,107,440,107);
    return {
      keys:r.map(s=>s.k),
      ask:"左端が負極、右端が12 V。探針を滑らせ、目標に最も近い1 mm刻みの位置を探そう。"+"  U = "+V+" V",
      hint:"2枚の電圧の比は抵抗の比に等しい。目標がどちらに入るか調べ、その膜の長さで分けよう。",
      axes:[axis("負極からの距離",80,0,i=>i+" mm")],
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
        const msg=ok?"最も近い位置だ。同じ電流なら、抵抗の大きい膜ほど1 mmあたりの電圧が大きい。":
          volts(i)<V?"負極から探針までの抵抗の割合が小さすぎる。":"負極から探針までの抵抗の割合が大きすぎる。";
        return {ok,note:msg+"  U = "+num(volts(i),3)+" V"};
      }
    };
  });

  register("capacitor","直角定規で充電の仕事を囲む","0.4秒以上離れた蓄積エネルギーを2回測る。その間に増えたエネルギーを電圧と電気量のグラフで見つけよう。",c=>{
    const r=pair(c.rows,(a,b)=>abs(b.x-a.x)>=.4-1e-9);
    if(!r)return {need:"0.4秒以上離して測り、充電による違いを見よう。"};
    r.sort((a,b)=>a.x-b.x);
    const [a,b]=r,X=n=>44+6.4*n,Y=n=>203-4.25*n;
    const energy=n=>.045*n*n,q=n=>num(.3*n,1),hit=(i,v)=>abs(i*.3-sqrt(2*v.ys[0]))<=.150001;
    return {
      keys:[a.k,b.k],
      ask:"直角定規の白い角を動かす。上下で早い時刻の電圧を、左右で遅い時刻の電気量を示す。両軸とも0.3刻みの最も近い点を選び、2色の面積が仕事になる様子を見よう。",
      hint:"容量は1 mFなので電圧のV数と電気量のmC数は等しい。原点から各時刻までの三角形の面積がその時のエネルギー。後から前を引くといくら残る？",
      axes:[axis("早い時刻の電圧",40,12,i=>q(i)+" V"),axis("遅い時刻の電気量",40,18,i=>q(i)+" mC")],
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
        const ok=hit(i,a)&&hit(j,b),msg=ok?"青の長方形と金の三角形の和がエネルギーの差になる。増えた電気量は台形の幅だ。":
          j<=i?"充電中は後の方が電気量が多い。":
          !hit(i,a)?"まず青い点の左にある三角形の面積を、最初の記録のエネルギーと比べよう。":"2つ目の記録も確かめよう。大きい三角形にはすでに蓄えた分も含める。";
        return {ok,note:msg+"  ΔU ≈ "+pm(energy(j)-energy(i),3)+" mJ"};
      }
    };
  });

  register("wheatstone","ブリッジの右上を交換","左右の上辺を両方とも変えて2回測ろう。2つのブリッジを並べ、右上の抵抗を交換する。",c=>{
    const r=pair(c.rows,(a,b)=>a.x!==b.x&&a.z!==b.z);
    if(!r)return {need:"左上の抵抗も右上の抵抗も異なる2組を測ろう。"};
    const V=z=>36/(z+6),dv=V(r[0].z)-V(r[1].z);
    const expected=r.map((v,i)=>v.ys[0]+(i?-dv:dv));
    const at=i=>.5*i-2.5,label=i=>pm(at(i),1)+" V";
    const instruments=[117,363].map(x=>arc(x,179,79,PI+.15,2*PI-.15,10));
    return {
      keys:r.map(v=>v.k),
      ask:"左右の計器は順に1回目と2回目。円弧に沿って針を動かし、交換後の左中点と右中点の電位差を示そう。左から右を引く。",
      hint:"右上がRなら右中点は36 / (R + 6) V。右だけを交換すると、片方の増加分がもう片方の減少分になる。",
      axes:[axis("1台目",10,0,label),axis("2台目",10,0,label)],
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
        const msg=ok?"両方の電圧が同じ量だけ逆向きに変わり、和は変わらない。":
          abs(sum-expected[0]-expected[1])>.01?"交換の前後で2台の電圧の和は同じになる。":"和は合っている。1台目の右中点の電位が上がるか下がるか確認しよう。";
        return {ok,note:msg+"  Σ = "+pm(sum)+" V"};
      }
    };
  });

  register("e-deflection","水平に戻っても残る高さ","電子の速さを保って2種類の電圧で偏りを測ろう。9 cmの板を2つに分け、後半は2回目の電圧を逆向きに接続する。",c=>{
    const r=pair(c.rows,(a,b)=>a.x===b.x);
    if(!r)return {need:"電子銃の速さを固定して極板の電圧だけを変えて測ろう。"};
    const [a,b]=r,[u,v]=r.map(s=>s.ys[0]),change=i=>u*i-v*(60-i);
    const level=max(u,v),X=i=>50+5.8*i,Y=d=>121-74*d/level;
    const at=(i,x)=>{const h=min(i,x)/60,w=max(0,x-i)/60;return u*h*(h+2*w)-v*w*w;};
    const label=i=>num(.15*i)+" cm",pos=j=>level*(j-18)/18,height=j=>pm(pos(j),4)+" mm";
    return {
      keys:[a.k,b.k],
      ask:"上の継ぎ目を動かし、出口の接線をできるだけ水平にする。次に右のスリットを光点に最も近い高さへ動かす。縦は拡大表示で、2区間の間に仕切りはない。",
      hint:"同じ速さなら全長での偏りの比は加速度の大きさの比。各加速度と時間の積を打ち消す。後半の初めに電子は上向きの速さを持ち、すでに上に移っている。",
      axes:[axis("前半の長さ",60,0,label),axis("出口のスリットの高さ",36,18,height)],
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
        const msg=ok?"出口の速度はほぼ水平でも電子は元の中心線より上にある。速度変化を打ち消しても移動した距離は消えない。":
          flat?"出口の向きは合った。白線の到着位置を見よう。スリットは元の高さには戻らない。":
          e>0?"出口でまだ上向き。前半の上向きの速度変化が大きい。":"出口で下向き。後半の逆向きの作用が強い。";
        return {ok,note:msg+"  vᵧ = "+pm(2*e/60/a.ys[1],3)+" mm/ns   Δy = "+pm(at(i,60)-pos(j),4)+" mm"};
      }
    };
  });

  register("circuit-sandbox","ショーケースを交互に点灯","1灯と2灯を測る。交互に点灯し、1分間に電球が使う電気エネルギーをできるだけ等しくしよう。電流制限抵抗は除く。",c=>{
    const r=pair(c.rows,(a,b)=>(a.i===0)!==(b.i===0));
    if(!r)return {need:"1灯を1回、直列か並列の2灯を1回測ろう。"};
    r.sort((a,b)=>a.i-b.i);
    const [p,q]=r.map((s,k)=>(k+1)*s.ys[0]**2/6);
    const d=i=>p*(i+1)-q*(59-i),zero=-PI/2,hand=arc(239,121,90,zero+PI/30,zero+59*PI/30,58);
    return {
      keys:r.map(s=>s.k),
      ask:"上から時計回りにカムの境界を動かそう。青は1灯、金は2灯。1目盛1秒。",
      hint:"1灯の電力は電球1個の電圧の2乗を6 Ωで割った値。2灯は2倍してから、それぞれの点灯時間をかける。",
      axes:[axis("1灯の点灯時間",58,0,i=>i+1+" s")],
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
        const msg=ok?"1秒刻みで最も均等になった。電力が大きい組は短い点灯で足りる。":
          d(i)>0?"1灯の消費が大きい。各組の合計電力と点灯時間の積を比べよう。":"2灯の消費が大きい。2個とも電力を使う。";
        return {ok,note:msg+"  "+num(p*(i+1))+" J / "+num(q*(59-i))+" J"};
      }
    };
  });

  register("kirchhoff","磁束を打ち消す巻き方","第2枝を変えて全電流を2回測ろう。第1枝と箱の枝を同じ鉄心に逆向きに巻く。導線の抵抗は無視する。",c=>{
    const r=pair(c.rows);
    if(!r)return {need:"第2枝の抵抗を変え、全電流2回分から箱の枝を確かめよう。"};
    const currents=r.map(s=>s.ys[0]-1-12/s.x);
    const phi=(k,j)=>PI+(k?-1:1)*(.28+j*(PI-.56)/7);
    const at=(k,j,d)=>turn(240,120,d,phi(k,j));
    const ends=k=>list(7,i=>at(k,i,104));
    return {
      keys:r.map(s=>s.k),
      ask:"環状の鉄心に沿って青と金の線の端を動かそう。表の線1本で1巻き。両側の電流と巻き数の積を等しくし、合計の巻き数を最小にする。",
      hint:"どちらの全電流からも第1枝の1 Aと第2枝の12 V ÷ R₂を引く。残りが小さいほど金の線は多く巻く？ 少なく巻く？",
      axes:[axis("第1枝の巻き数",7,0,i=>String(i+1)),axis("箱の枝の巻き数",7,7,i=>String(i+1))],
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
        const ok=zero&&short,msg=ok?"2回とも箱の電流が同じで、最小の巻き数で磁束が消えた。":
          zero?"打ち消せたが、まだ両側の巻き数を同じ整数で割れる。":
          err[0]>0?"第1枝の磁束が強い。電流と巻き数の積を比べよう。":"箱の枝の磁束が強い。電流と巻き数の積を比べよう。";
        return {ok,note:msg+"  Δ(NI) = "+pm(err[0])+" A"};
      }
    };
  });

  register("meter-loading","電圧計を2台同時につなぐ","異なる内部抵抗で誤差を測る。開放電圧100 mV、等価内部抵抗は同じ1 kΩの分圧器に2台の計器を並列につなごう。",c=>{
    const r=pair(c.rows);
    if(!r)return {need:"内部抵抗の異なる計器で1台ずつ測ろう。"};
    const h=r.map(s=>s.ys[0]/(100-s.ys[0])),f=h[0]+h[1];
    const Y=v=>207-1.63*v,expected=100/(1+f);
    const dial=arc(364,102,75,.82*PI,2.18*PI,50);
    return {
      keys:r.map(s=>s.k),
      ask:"右の緑の針を回し、両方の計器の読みを予測する。読みと2つの分流による電圧降下を重ね、開放電圧の線に近づけよう。",
      hint:"誤差e%なら、読みが100−e mVのとき分流による降下はe mV。共通の読みを変えると、各分流と降下はそれに比例する。",
      axes:[axis("2台共通の読み",50,0,i=>2*i+" mV")],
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
        const msg=ok?"両方の読みは同じ。分流は足せるが、元の誤差率をそのまま足すことはできない。":
          i<expected?"合計が小さい。共通電圧が低いと、どちらの分流も単独のときより小さい。":"合計が開放電圧を超えた。読みを上げれば分流も増える。",
          e=i*(1+f)-100;
        return {ok,note:msg+"  Δ = "+pm(e)+" mV"};
      }
    };
  });

  register("electrostatic-shield","球殻の近くで電場はどちら向きか","外場の軸上で0でない値を2か所測る。遠くの外場は右向き20 V/m。2つの半径を保ち、探針を軸上から球の赤道へ回す。",c=>{
    const r=pair(c.rows,(a,b)=>min(a.ys[0],b.ys[0])>0);
    if(!r)return {need:"両方の点で電場が必要だ。0なら探針をさらに外側へ動かそう。"};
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
      ask:"弧に沿って探針を動かす。両図とも半径方向の青と円の接線方向の金の成分をできるだけ等しくする。下の2本は同じ尺度。",
      hint:"角度θでは半径方向は軸上の値にcos θを掛けたもの。接線方向は赤道上の値にsin θを掛ける。赤道上の値は20 V/mから軸上で20 V/mを超えた分の半分を引く。",
      axes:[axis("内側の探針の角度",20,0,label),axis("外側の探針の角度",20,0,label)],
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
        const msg=ok?"球殻に近いほど半径成分が増え接線成分が弱まるため、さらに回さないとそろわない。離れると一様電場の45°に近づく。":
          k?"右図を確認。投影の長さを比べよう。遠い方では軸上の増加が小さい。":"まず左図を見よう。上に回すと半径方向は縮み接線方向は伸びる。";
        return {ok,note:msg+"  "+r[z].x+" cm   "+describe(z,a[z])};
      }
    };
  });

  register("rl-transient","同じ電力で電流は2つ","磁場に蓄える電力が2.5 Wになる時刻を探し、その前後でも0以外の値を1回ずつ測ろう。電流を逆算できるかな。",c=>{
    const r=triple(c.rows,(a,b,d)=>{
      const [x,y,z]=[a,b,d].sort((i,j)=>i.x-j.x);
      return x.ys[0]>0&&y.ys[0]===2.5&&z.ys[0]<y.ys[0];
    });
    if(!r)return {need:"2.5 Wのほかに、それより小さく0でない値を前後で1回ずつ測ろう。"};
    r.sort((i,j)=>i.x-j.x);
    const ends=[r[0],r[2]],label=i=>num(i/40,3)+" A";
    const amps=ends.map((s,k)=>.5+(k?1:-1)*sqrt(.25-s.ys[0]/10));
    const curves=ends.map((s,k)=>curve(40,u=>[32+k*234+182*u,185-48*10*u*(1-u)]));
    return {
      keys:r.map(s=>s.k),
      ask:"曲線上で点を動かし、それぞれの電力の破線に近づけよう。左はピーク前、右はピーク後の電流。1目盛0.025 A。",
      hint:"横軸は電流I、縦軸は電力I × (10−10I)。電流はずっと増え続ける。電力のピーク後はどちらの交点を選ぶ？",
      axes:[axis("ピーク前の電流",40,20,label),axis("ピーク後の電流",40,20,label)],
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
        const msg=good?"電力が下がっても電流は増える。2点は曲線の左右に分かれた。":
          a[0]>=20||a[1]<=20?"破線との交点は2つある。接続直後は電流が小さく電圧が大きい。":"前後の順は合っている。曲線上で電力の破線に最も近い位置を探そう。";
        return {ok:good,note:msg+"  I = "+label(a[0])+" / "+label(a[1])};
      }
    };
  });

  register("diode-rectifier","6回の充電ピークを2系統に分ける","同じピーク電圧で異なる2つの容量を測り、どちらも低下幅を0.2〜0.5 Vにする。両方とも満充電で始め各10 mAを供給する。10 msごとに元の電圧まで充電できるのは片方だけ。",c=>{
    const r=pair(c.rows,(a,b)=>a.x===b.x&&a.z!==b.z&&min(a.ys[1],b.ys[1])>=.2&&max(a.ys[1],b.ys[1])<=.5);
    if(!r)return {need:"同じピーク電圧で別の容量に替える。低下幅が0.2〜0.5 Vの異なる2つの記録が必要だ。"};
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
      ask:"6個の接点を上のA、下のB、中央の未使用に振り分ける。充電直前を含む70 ms全体で、両方の電圧低下を1 V以内に保つ。充電回数は最小にしよう。",
      hint:"10 msごとに測った電圧差だけ下がる。つないだ側だけ低下が0に戻る。最後の区間でも放電することに注意しよう。",
      axes:list(5,n=>choice((n+1)*10+" ms",["上のAを充電","未使用","下のBを充電"],1)),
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
        const msg=ok?"両方の谷を守れた。一番深い谷は充電の最長間隔で決まり、回数が同じでも失敗し得る。":
          f.worst[0]>1?"上の間隔が長すぎる。前回の充電から次の直前までを数えよう。":
          f.worst[1]>1?"下が赤線を越えた。充電でピークに戻っても、それ以前の低すぎた谷は変わらない。":"両方とも条件内。割り当てを工夫すると充電を減らせる。";
        return {ok,note:msg+"  A "+num(f.worst[0])+" V   B "+num(f.worst[1])+" V   N = "+f.count};
      }
    };
  });

  register("semiconductor-led","1枚の遮光板で2色を調整","色も電流も変えて均一な光を2種類測る。一部だけを通し、毎秒通る光子数を2色で等しくして合計の光出力を目標に合わせよう。",c=>{
    const r=pair(c.rows,(a,b)=>a.x!==b.x&&a.z!==b.z);
    if(!r)return {need:"2回の測定では色と電流の両方を変えよう。"};
    const sum=r[0].ys[0]/r[0].z+r[1].ys[0]/r[1].z;
    const target=round(10*sum*min(r[0].z,r[1].z)*(.63+.06*c.variant))/10,count=target/sum;
    const point=(i,j)=>[156+i*4.5,203-j*3.85],pct=i=>2.5*i+" %";
    const power=(i,k)=>r[k].ys[0]*i/40,colors=r.map(s=>[red,mint,blue][s.i]);
    return {
      keys:r.map(s=>s.k),
      ask:"直角の板を動かす。左右で上からの光、上下で左からの光の透過率を変え、理想値に最も近い2.5%刻みに合わせよう。合計目標は"+" "+num(target)+" mW",
      hint:"電流と透過率の積が通過光子数に対応する。mWをmAで割った値を2色で足し、共通の通過分の電流をかけると合計光出力になる。",
      axes:[axis("上の透過率",40,0,pct),axis("左の透過率",40,0,pct)],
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
        const msg=ok?"最適な目盛だ。光子数が同じなら、光子エネルギーが大きい方の光出力が高い。":
          abs(d)>(r[0].z+r[1].z)*.0125?"毎秒通る光子数が異なる。両方の電流と透過率の積を比べよう。":
          p>target?"光子数は近いが合計光出力が高い。":"光子数は近い。目標出力から両方の理想の開き方を確認しよう。";
        return {ok,note:msg+"  Σ "+num(p,3)+" mW   ΔI = "+pm(d,3)+" mA"};
      }
    };
  });

  register("oscilloscope","波形をつなぎ直す","2周期以上で上下が8目盛を超える記録と、1周期未満で上下が8目盛に収まる記録を探そう。",c=>{
    const wide=s=>s.ys[0]>=2&&s.ys[1]>8,short=s=>s.ys[0]<1&&s.ys[1]<=8;
    const r=pair(c.rows,(a,b)=>(wide(a)&&short(b))||(wide(b)&&short(a)));
    if(!r)return {need:"掃引時間を長くし波高を大きくして画面をはみ出す記録を取り、最短の掃引時間で波高を小さくして拡大像を取ろう。"};
    r.sort((a,b)=>Number(wide(b))-Number(wide(a)));
    const [u,v]=r,widths=[1/3,.5,2/3,.8,1,1.25,1.5,1.75,2,2.5,3],X=i=>widths[i],Y=j=>(j+1)/4;
    const anchor=(i,j)=>[44+36*X(i),119-24*Y(j)],points=grid(widths.length-1,15,anchor);
    return {
      keys:[u.k,v.k],
      ask:"長い記録の時間軸と拡大像の電圧軸を使う。左端のゼロから上向きに始め、最初の山を動かして横10目盛の波形を描こう。",
      hint:"10目盛を長い記録の周期数で割ると1周期。最初の山は開始から4分の1周期後、高さは拡大像の山と谷の差の半分だ。",
      axes:[axis("山までの横目盛",widths.length-1,9,i=>num(X(i),3)+" div"),axis("山の高さ",15,1,j=>Y(j)+" div")],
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
        const msg=ok?"2つの軸で同じ信号を再現した。レンジを変えても周期と実際の電圧は同じだ。":
          abs(n-u.ys[0])>=.001?"横の周期数が長い記録と合わない。ゼロから最初の山までは4分の1周期。":"波高が拡大像と合わない。記録は谷から山までの高さだ。";
        return {ok,note:msg+"  T = "+num(4*u.x*X(i),3)+" ms    Vpp = "+num(v.z*h)+" V"};
      }
    };
  });

  register("electrostatic-induction","箔が閉じたら棒を1本遠ざけてみよう","異なる棒を2本測り、1本目は正、2本目は負とする。簡易モデルでは符号を付けて誘導量を足せる。箔を閉じ、隠れた誘導も確かめよう。",c=>{
    const r=pair(c.rows);
    if(!r)return {need:"別の棒で、箔の誘導電気量が違う記録を取ろう。"};
    const [a,b]=r,q0=[.75,1,1.2][c.variant],dist=s=>[3,18,6,4][s.i];
    const q=(s,i)=>s.ys[0]*(dist(s)+6)/(9+i),label=i=>i+3+" cm";
    const tip=(k,i,d=0)=>turn(240,122,17+4*(i+3)+d,k?-.418:PI+.418);
    const goal=num(q0)+" μC";
    return {
      keys:[a.k,b.k],
      ask:"2本の先端を球へ近づける。1目盛1 cm。中央では2本の棒で箔を閉じる。右下の小窓は正の棒を遠ざけた場合で、負の棒だけで次の大きさにしよう"+"  "+goal,
      hint:"新しい誘導量は前の読み×（元の距離＋6）÷（新しい距離＋6）。距離はcm。箔が閉じるとき2本の効果は打ち消し合う。",
      axes:[axis("正の棒と球の距離",40,40,label),axis("負の棒と球の距離",40,40,label)],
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
        const msg=ok?"それぞれの棒に誘導の効果があっても、逆向きなら箔は閉じる。片方を遠ざけるともう片方の効果が見える。":
          abs(v-q0)>1e-8?"まず右下を見よう。負の棒だけなら近づけると誘導が強まり、遠ざけると弱まる。":
          net>0?"右下は合った。中央はまだ正なので正の棒を遠ざけよう。":"負の棒は合った。正の棒を近づけ、中央で閉じるか見よう。";
        return {ok,note:msg+"  Σq′ = "+pm(net,3)+" μC    |q′₋| = "+num(v,3)+" μC"};
      }
    };
  });

  register("electric-heating","2つのパルスを1つにする","電圧が4 V以上離れた2秒のパルスを2回測る。同じ電熱線を1つの定電力パルスで加熱し、合計の熱量を再現しよう。",c=>{
    const r=pair(c.rows,(a,b)=>abs(a.x-b.x)>=4);
    if(!r)return {need:"電圧を4 V以上変え、熱量に差のある記録を取ろう。"};
    const total=r[0].ys[0]+r[1].ys[0],time=i=>1+i/4,power=j=>.3*j;
    const corner=(i,j)=>[213+30*time(i),189-13.2*power(j)];
    return {
      keys:r.map(s=>s.k),
      ask:"緑のパルスの右上を動かす。左右で秒数、上下で電力を変え、左の2枚の合計と右の面積の差を0.25 J以内にしよう。",
      hint:"各面積は電力と時間の積。電圧を2倍にすると電力は何倍？ 短く高いパルスと長く低いパルスを試そう。",
      axes:[axis("パルスの時間",28,12,i=>time(i)+" s"),axis("パルスの電力",40,0,j=>num(power(j))+" W")],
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
        const msg=ok?"合計の熱量がそろった。時間を延ばせば電力を減らせる。電圧は電力の平方根に応じて変わる。":
          e<0?"緑の面積が足りない。横幅と高さのどちらを増しても熱は増える。":"緑の面積が大きい。測定値はすでにJなので、さらに秒数をかける必要はない。";
        return {ok,note:msg+"  ΔQ = "+pm(e,3)+" J"};
      }
    };
  });

  register("household-circuit","中性線の電流の向き","照明と保温器の電力を保ち、片方だけ別の回路へ移して測る。2回の記録を各100 Vで逆位相の単相3線式モデルに移そう。",c=>{
    const r=pair(c.rows,(a,b)=>abs(a.x)===abs(b.x)&&abs(a.z)===abs(b.z)&&((a.x===b.x)!==(a.z===b.z)));
    if(!r)return {need:"電力は両方そのままに、照明か保温器の一方だけを別回路に移そう。"};
    const label=i=>pm(i-11,0)+" A",expect=r.map(s=>s.ys[0]-s.ys[1]);
    const movable=[68,174].map(y=>line(22,132,y,440,y));
    return {
      keys:r.map(s=>s.k),
      ask:"上下の中性線の矢印を左右に引く。符号付きの実効値で、A側だけなら正、右向き。上が移動前、下が移動後。",
      hint:"2回路は逆位相なので中性線で打ち消し合う。1台をAからBへ移すと、Aで減った分だけBで増える。中性線の変化は？",
      axes:[axis("移動前の中性線",22,11,label),axis("移動後の中性線",22,11,label)],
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
        const msg=ok?"両側の実効値が同じなら中性線は0だ。1台の移動で符号付きの中性線電流はその機器の電流の2倍だけ変化する。":
          j-i!==expect[1]-expect[0]?"移動は両側に効く。符号付きの中性線電流の変化量を確認しよう。":"変化量は合った。最初のA側電流からB側電流を引こう。";
        return {ok,note:msg+"  ΔI = "+pm(j-i)+" A"};
      }
    };
  });

  register("rlc-resonance","2局の受信電流をそろえる","1590 Hzの両側で測る。低周波側の電流が高周波側より5 mA以上小さい組を探す。インダクタンスだけを増やし、電流を近づけよう。",c=>{
    const r=pair(c.rows,(a,b)=>{
      const [u,v]=a.x<b.x?[a,b]:[b,a];
      return u.x<1590&&v.x>1590&&v.ys[0]-u.ys[0]>=5;
    });
    if(!r)return {need:"1590 Hzより低い側を弱く、高い側を強くし、電流差が5 mA以上の組を探そう。"};
    r.sort((a,b)=>a.x-b.x);
    const base=r.map((s,k)=>(k?1:-1)*sqrt((1000/s.ys[0])**2-100));
    const delta=(k,i)=>2*PI*r[k].x*i/10000,X=(k,i)=>base[k]+delta(k,i);
    const imbalance=i=>abs(abs(X(0,i))-abs(X(1,i)));
    const conv=i=>num(i/10)+" mH";
    return {
      keys:r.map(s=>s.k),
      ask:"半分入った鉄心を左右に動かす。リアクタンス差Xの符号を逆にし、絶対値をできるだけ等しくしよう。1目盛0.1 mH増加。抵抗は不変。",
      hint:"測った電流から元のXを求めた。低周波側は負、高周波側は正。同じインダクタンスを加えると両方が正側に動き、高周波側が速い。中心から等距離なら電流は同じ。",
      axes:[axis("追加したインダクタンス",100,50,conv)],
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
        const msg=ok?"2点は共振の反対側にあり、リアクタンスの絶対値が最も近い。同じ直列抵抗なので電流も近づいた。":
          abs(X(0,i))>abs(X(1,i))?"低周波側が中心から遠く、容量性の影響が強い。":"高周波側が中心から遠い。加えた誘導リアクタンスが大きすぎる。";
        return {ok,note:msg+"  I = "+num(1000/hypot(10,X(0,i)))+" / "+num(1000/hypot(10,X(1,i)))+" mA"};
      }
    };
  });

  register("voltage-divider","センサーの分圧比を戻す","同じセンサーで入力を2種類測る。電流を分け取らない理想的な高入力抵抗の増幅器をつなぎ、どちらも元の電源電圧の半分に戻そう。",c=>{
    const r=pair(c.rows);
    if(!r)return {need:"同じセンサーのまま入力電圧を変えてもう一度測ろう。"};
    const d=i=>i/4,gain=i=>1+d(i)/8;
    const points=list(60,i=>{
      const j=min(2,Math.floor(i/20)),u=i-j*20;
      return [193+(j%2?20-u:u)*10,193-j*32];
    });
    const error=(i,s)=>gain(i)*s.ys[0]-s.x/2;
    return {
      keys:r.map(s=>s.k),
      ask:"蛇行する抵抗に沿ってフィードバック接点を引こう。1目盛0.25 kΩ。同じ位置で2回分を補正する。",
      hint:"増幅率は1＋R / 8 kΩ。各入力を半分にした電圧を、測ったセンサー出力と比べよう。",
      axes:[axis("フィードバック抵抗",60,0,i=>num(d(i))+" kΩ")],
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
        const msg=ok?"両方とも電源電圧の半分に戻った。増幅したのは比で、センサーは依然として電流を分け取る。":
          e[0]<0?"補正が足りない。使うフィードバック抵抗を大きくすると増幅率が上がる。":"増幅率が高すぎてセンサーをつなぐ前の電圧を超えた。";
        return {ok,note:msg+"  ΔU = "+pm(e[0],3)+" / "+pm(e[1],3)+" V"};
      }
    };
  });

  kit.inquiry.revise("voltage-divider","抵抗一つで分圧回路を直す","センサーは外せない。入力電圧を2通りにして測ろう。可変抵抗をどちらかの 3 kΩ と直列にするか、上側か下側と並列にする。出力を入力の半分に戻し、電力消費を抑えるには？",c=>{
    const r=pair(c.rows);
    if(!r)return {need:"同じセンサーのまま入力電圧を変えてもう一度測ろう。"};
    // Slope of the measured transfer curve. The sealed sample contributes
    // an extra conductance to the bottom arm. No sample index is available.
    const ratio=(r[1].ys[0]-r[0].ys[0])/(r[1].x-r[0].x),G=(1/ratio-2)/3;
    const modes=["上側に直列","上側に並列","下側に並列","下側の抵抗に直列"];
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
      ask:"青いプラグを四つの差込口のどれかに移し、金色のつまみで抵抗値を選ぼう。どちらの測定でも出力を入力の 49.8～50.2% にする。条件を満たす中で電池の電流が最も小さい接続を探そう。",
      hint:"出力の差を入力の差で割れば、元の分圧比がわかる。センサーで下側の合成抵抗が小さくなった。上側も小さくする代わりに、下側を大きくできるかな？ 下の直列端子で変わるのは 3 kΩ の枝だけだよ。",
      axes:[choice("補償抵抗の接続",modes),axis("補償抵抗",23,8,label)],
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
        const msg=ok?"上下の合成抵抗がほぼ等しくなった。電圧を半分に分ける接続なら、全抵抗が大きいほど電池の電流は小さい。":
          balanced?"電圧は半分になった。上側に並列につなぐと電池の電流が増える。下側の抵抗に直列にする方法はないかな？":
          k===0||k===2?"この差込口では出力の割合がさらに下がる。上側の抵抗を小さくするか、下側の合成抵抗を大きくしよう。":
          k===3&&G>=1/3-.001?"センサーだけでも多くの電流が流れる。下の枝に有限の抵抗を直列に加えても、下側全体を 3 kΩ まで上げられないよ。":
          gain<.5?"下側にかかる電圧が低い。並列では抵抗が小さいほど多く流れ、直列では抵抗が大きいほど流れにくい。":
          "下側にかかる電圧が高い。入力に対する二つの出力の割合を比べて、補償を弱めてみよう。";
        return {ok,note:msg+"  U = "+r.map(s=>num(s.x*gain,3)).join(" / ")+" V    I ("+supply+" V) = "+num(mA,3)+" mA"};
      }
    };
  });

  register("rc-timer","ドア制御の欠けた記録を補う","3 V以上と3 V未満を1秒以上離して測る。2つの時刻のちょうど中間の記録が抜けている。",c=>{
    const r=pair(c.rows,(a,b)=>abs(a.x-b.x)>=1-1e-8&&(a.ys[0]<3)!==(b.ys[0]<3));
    if(!r)return {need:"開いているときと閉じたときから1つずつ、1秒以上離して測ろう。"};
    r.sort((a,b)=>a.x-b.x);
    const [a,b]=r.map(s=>s.ys[0]),mid=(r[0].x+r[1].x)/2;
    const voltage=i=>(i+1)/4,Y=v=>187-16*v;
    return {
      keys:r.map(s=>s.k),
      ask:"中央の電気量の線を動かし、その時の電圧を0.25 V刻みで補おう。2つの輪は前半と後半の電圧の残る割合。",
      hint:"前半と後半の放電時間は同じ。各区間で終わりの電圧を初めの電圧で割った値が同じで、同じ電圧ずつ下がるわけではない。",
      axes:[axis("中間の電圧",35,35,i=>num(voltage(i))+" V")],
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
        const msg=ok?"両区間の残る割合が目盛精度の範囲で一致した。中央の電圧の2乗は両端の電圧の積に近い。":
          v/a>b/v?"前半で残りすぎ、後半で減りすぎている。中央の電圧を下げよう。":"前半で減りすぎている。放電中に電圧が自然に上がることもない。";
        return {ok,note:msg+"  "+mid+" s · "+num(v)+" V"};
      }
    };
  });

  register("electrolysis","扇形のめっき片を振り分ける","時間も銅の質量も異なる2つの記録を取る。半径50 mmの円板を扇形に分け、短時間の班を青の内周、長時間の班を金の外周につなぐ。各班の銅は接続した面積に一様に広がる。",c=>{
    const r=pair(c.rows,(a,b)=>(a.i<3)!==(b.i<3)&&a.ys[0]!==b.ys[0]);
    if(!r)return {need:"300秒と600秒を1回ずつ測り、質量の異なる組を選ぼう。"};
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
      ask:"各扇形の接点を青の内周か金の外周へ動かす。上の小片は各15°で1枚ずつ固定。両班の平均膜厚の差を最小にしよう。",
      hint:"1周360°。各班の面積は角度の合計に比例する。膜厚をそろえるには面積比を銅の質量比に近づけよう。",
      axes:parts.map((d,k)=>choice(d+"°",["短時間の内周","長時間の外周"],(11>>k)&1?0:1)),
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
        const msg=ok?"銅の質量が違うので配分する面積も変わる。この配分で単位面積当たりの銅の量が最も近くなった。":
          u>v?"短時間の班が厚い。内周の合計角度を増やそう。大きさの違う2枚を交換してもよい。":"長時間の班が厚い。外周に広い面積を配ると銅は薄く広がる。";
        return {ok,note:msg+"  Δh = "+pm(u-v,3)+" μm"};
      }
    };
  });

  register("bode-low-pass","音量を元に戻した後","遮断周波数の違うフィルターを2つ測って直列につなぐ。理想バッファーで分離し、最後に全周波数で同じ利得を加える。",c=>{
    const r=pair(c.rows,(a,b)=>a.x!==b.x);
    if(!r)return {need:"遮断周波数を変え、両方の周波数の利得を記録しよう。"};
    const [lo,hi]=[0,1].map(k=>r[0].ys[k]+r[1].ys[k]);
    const delta=i=>lo+i/10,db=x=>pm(x,2)+" dB";
    const gain=arc(98,100,82,PI*.74,PI*2.26,100);
    return {
      keys:r.map(s=>s.k),
      ask:"青いダイヤルで利得を加え、200 Hzを元の音量に近づける。1目盛0.1 dB。下の粗い目盛で補正後の4 kHzの位置を予測しよう。1目盛2 dB。",
      hint:"直列では同じ周波数のdBを足す。利得で低音も高音も同じdBだけ上がる。下の目盛は右ほど減衰が大きい。",
      axes:[axis("共通利得",100,0,i=>db(i/10)),axis("補正後の高音",70,0,j=>db(-2*j))],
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
        const msg=ok?"低音は戻っても高音は減衰している。全体の利得では2周波数間のdB差は変わらない。":
          !good?"低音を元の0 dBと比べよう。2つのフィルターはどちらも低音を弱める。":
          -2*j<h?"高音の予想が小さい。高音にも共通利得を加えよう。":"高音の予想が大きい。両方の高周波の減衰を入れよう。";
        return {ok,note:msg+"  200 Hz "+db(delta(i))+"   4 kHz ? "+db(-2*j)};
      }
    };
  });
})(window.ProbeLab);
