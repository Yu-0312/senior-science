(function(kit){
  "use strict";
  const {register,axis,choice,rail,pad,handle,line}=kit.inquiry;
  const {L,A,C,R,P,W,S,wave,mint,gold,blue,red,violet,ink,dim,steel,bg}=kit.art.tools;
  const {clamp,snap,seq,n,text,deg,arc,pair,xy,scale,ticks,dial,cart}=kit.inquiryMech;
  const {abs,sin,cos,tan,sqrt,min,max,round,PI,hypot,atan2}=Math;

  register("torque-equilibrium","二つの支点で二本を水平に",
    "右の腕の長さを変えて二つの合成モーメントを測ります。おもりは動かさず、それぞれの棒を支点の移動だけで水平にできますか。",c=>{
    const rows=pair(c.rows,(a,b)=>a.x<b.x);
    if(!rows)return {need:"右のおもりを一度以上動かし、符号付きのモーメントを二つ記録します。"};
    const mass=rows.reduce((s,r)=>s+(19.6*r.x-r.ys[0])/4.9,0)/2,total=(mass+2)*9.8;
    const X=x=>154+x*2.02;
    return {
      keys:rows.map(r=>r.k),
      ask:"上の爪で台全体を、下の爪で間隔を調整します。各棒を一つの爪で支え、位置を 2 cm 単位で丸めます。右が正です。",
      hint:"二つのモーメントから左の質量を求めます。支点を右に移すと左の腕は伸び、右の腕は縮みます。変化量には両方の重さが効きます。",
      axes:[scale("上の支点",45,17,i=>2*i-34," cm"),scale("支点の間隔",40,0,j=>2*j," cm")],
      grips:([i])=>[rail(0,line(45,X(-34),91,X(56),91)),rail(1,line(40,X(2*i-34),190,X(2*i+46),190),gold)],
      draw([i,j],t){
        const U=X(2*i-34),V=X(2*(i+j)-34);
        P([[U,91],[U,108],[V,108],[V,117]],dim,3);
        L(V,157,V,190,dim,3);
        for(const [k,r] of rows.entries()){
          const y=72+k*99,u=k?V:U,q=X(r.x*100),b=k?gold:mint;
          R(22,y-6,426,12,steel,dim,3);
          for(let h=-60;h<=140;h+=5)L(X(h),y-5,X(h),y+(h%25?0:6),dim,1.2);
          L(154,y-29,154,y+18,dim,2);
          for(const [p,v] of [[X(-50),"?"],[q,"2 kg"]]){
            R(p-22,y-44,44,36,steel,b,5);W(p,y-25,v,b,17);
          }
          P([[u-14,y+29],[u,y+6],[u+14,y+29],[u-14,y+29]],b,3);
          W(r.x<.55?307:178,y-25,r.x+" m",ink,17);
          W(q<340?418:272,y-25,r.ys[0]+" N·m",ink,16);
          const p=r.ys[0]-total*(2*i-34+2*k*j)/100;
          if(abs(p)>.31&&t<1)A(455,y,455,y+22*Math.sign(p)*sin(PI*t),b,2);
        }
        W(237,221,(2*i-34)+" cm   /   "+(2*(i+j)-34)+" cm",ink,18);
      },
      live:([i,j])=>text("上の支点は @0 cm、下の支点は @1 cm。元の支点はどちらも 0 cm です。",2*i-34,2*(i+j)-34),
      judge([i,j]){
        const k=rows.findIndex((r,l)=>abs(100*r.ys[0]/total-(2*i-34+2*l*j))>1.00001);
        if(k<0)return {ok:true,note:text("両方から左端は @0 kg と分かります。支点を移すと両方のモーメントが同時に変わります。",n(mass))};
        return {ok:false,note:text("右のおもりが @0 m の棒にはまだ @1 N·m 残っています。正なら時計回りです。両方の腕の長さを計算し直します。",rows[k].x,n(rows[k].ys[0]-total*(2*i-34+2*k*j)/100))};
      }
    };
  });

  register("force-table","糸を外さず向きを変える",
    "目標の合力と、3 本目の向きも合力の大きさも違う例を測ります。比較用の台に 1 本足して、目標のベクトルを再現できますか。",c=>{
    const rows=pair(c.rows,(a,b)=>a.ys[0]===c.target&&b.ys[0]!==c.target&&b.x!==a.x);
    if(!rows)return {need:text("合力 @0 N の引き方を探します。比較用には 3 本目の方向を変え、合力も異なる記録を使います。",c.target)};
    const vec=r=>[3-r.z*[1,0,.6][r.x],4-r.z*[0,1,.8][r.x]];
    const [A1,B1]=vec(rows[0]),[x,y]=vec(rows[1]),angle=atan2(B1-y,A1-x)*180/PI;
    const target=hypot(A1-x,B1-y),ring=arc(71,104,120,83,0,-355);
    const loads=line(40,235,45,235,201);
    const force=(i,j)=>[x+j*cos(deg(5*i))/4,y+j*sin(deg(5*i))/4];
    return {
      keys:rows.map(r=>r.k),
      ask:text("青は比較用の @0 N。左の円盤で追加する糸の向き、中央のばねで張力を決めます。@1 N の回の大きさと向きを、0.25 N、5° 刻みで再現します。",rows[1].ys[0],c.target),
      hint:"東が 0°、反時計回りが正です。比較用の第 3 の力と追加分の和を目標の第 3 の力に合わせます。南西の糸の西成分と南成分の比は 3 対 4 です。",
      axes:[scale("追加の向き",71,0,i=>5*i,"°"),scale("追加の張力",40,0,j=>j/4," N")],
      grips:()=>[rail(0,ring,gold),rail(1,loads)],
      draw([i,j],t){
        const [a,b]=force(i,j*t),px=74/max(4,c.target,hypot(x,y),hypot(a,b)),u=370+px*x,v=120-px*y;
        C(104,120,84,steel,dim);C(104,120,72,bg,dim);ticks(ring,1,9,6);
        A(104,120,...ring[i],gold,3);C(104,120,5,steel,ink);
        R(213,27,44,5,steel,dim,2);
        P(seq(21,k=>[235+(k%2?8:-8),32+(13+j*3.9)*k/21]),mint,1.8);
        ticks(line(40,260,45,260,201),1,5,4);
        W(104,16,5*i+"°",gold,18);W(235,222,j/4+" N",mint,18);
        L(287,120,458,120,dim,1.3);L(370,44,370,198,dim,1.3);
        for(let l=1;l<=74/px;l++)C(370,120,px*l,"none",steel,1);
        C(370,120,max(3,c.target*px),"none",gold,2);
        A(370,120,u,v,blue,3);A(u,v,370+px*a,120-px*b,mint,3);
        C(370+px*a,120-px*b,4,ink);
        W(370,222,n(hypot(a,b))+" N",ink,19);
      },
      live:([i,j])=>text("追加は @0°、@1 N。合力は東 @2 N、北 @3 N、負なら逆向きです。",i*5,j/4,...force(i,j).map(z=>n(z))),
      judge([i,j]){
        const [a,b]=force(i,j),error=abs((i*5-angle+540)%360-180);
        const ok=error<=2.50001&&abs(j/4-target)<=.12501;
        return {ok,note:ok?text("丸める前は @0 N を再現できます。目盛りに丸めた矢先のずれは @1 N です。二つの固定した力は差を取ると消えます。",c.target,n(hypot(A1-a,B1-b))):
          text("合力の大きさは @0 N、矢先は指定位置から @1 N 離れています。同じ円周でも向きは一致するとは限りません。",n(hypot(a,b)),n(hypot(A1-a,B1-b)))};
      }
    };
  });

  register("hookes-law","ばねばかりの半目盛り",
    "二つの異なる荷重で指針の位置を測ります。紙の目盛りを交換してもフックは同じで、ゼロの位置が変わります。",c=>{
    const rows=pair(c.rows,(a,b)=>a.x<b.x);
    if(!rows)return {need:"荷重を変え、指針が二つの位置の間でどれだけ動くか測ります。"};
    const [a,b]=rows,dx=b.ys[0]-a.ys[0],pitch=dx/(b.x-a.x);
    const cm=i=>(20+i)/40,place=j=>j/10,X=x=>32+38*x;
    // The hinge stays fixed and both steel legs keep their length.
    // The stamped pitch is the chord between their tips, not the arc.
    const opening=span=>deg(166)-2*Math.asin(span/210);
    const tip=q=>[125+105*cos(q),20+105*sin(q)],fixed=tip(opening(0));
    const legs=seq(30,i=>tip(opening(156*cm(i)))),paper=line(60,X(0),174,X(6),174);
    return {
      keys:rows.map(r=>r.k),
      ask:"まず 0.5 N ごとの穴の間隔にコンパスを開きます。新しい紙の 2 N の穴は 8 cm です。穴の帯を動かし、ゼロを含む 5 番目の穴をそこに重ねます。",
      hint:"位置と荷重の差だけを使います。まず 1 N 増すと進む距離を求め、それを半分にします。古い目盛りのゼロは写しません。",
      axes:[scale("半目盛りの幅",30,0,cm," cm"),scale("ゼロの穴",60,0,place," cm")],
      grips:()=>[rail(0,legs),rail(1,paper,gold)],
      draw([i,j],t){
        const z=place(j),h=cm(i),p=legs[i];
        P(legs,steel,4);ticks(legs,1,5,5);
        for(const u of [fixed,p]){L(125,20,...u,steel,8);L(125,20,...u,mint,2);}
        C(125,20,8,steel,mint);C(...fixed,5,dim);L(...fixed,...p,ink,2,true);
        W(354,38,n(dx,3)+" cm / "+(b.x-a.x)+" N",ink,18);W(354,83,n(h,3)+" cm",mint,19);
        L(32,137,450,137,dim,2);
        for(let k=0;k<=110;k++)L(X(k/10),137,X(k/10),k%10?141:148,dim,1);
        L(X(8),121,X(8),203,blue,3);W(X(8),117,"2 N",blue,17);
        R(X(z)-7,160,4*h*38+14,28,steel,gold,4);
        for(let k=0;k<=4;k++){
          const u=X(z+k*h);
          if(u<=447&&4*t>=k)C(u,174,5,bg,k===4?blue:ink,2);
        }
        W(117,217,"0 N  "+n(z)+" cm",gold,18);
        W(352,217,"2 N  "+n(z+4*h,3)+" cm",ink,18);
      },
      live:([i,j])=>text("穴の間隔は @0 cm、ゼロが @1 cm、2 N の穴は @2 cm に来ます。",cm(i),place(j),n(place(j)+4*cm(i),3)),
      judge([i,j]){
        if(abs(cm(i)*2-pitch)>.0001)return {ok:false,note:text("この間隔では二つの記録の差は @0 cm です。実際に動いた距離と比べます。",n(2*cm(i)*(b.x-a.x),3))};
        const ok=abs(place(j)+4*cm(i)-8)<.0001;
        return {ok,note:ok?text("1 N で @0 cm 動き、ばね定数は @1 N/m。ゼロが動いても間隔は変わりません。",n(pitch),n(100/pitch)):
          text("新しい 2 N の穴は @0 cm です。コンパスを変えずに帯全体を動かします。",n(place(j)+4*cm(i),3))};
      }
    };
  });

  register("apparent-weight","エレベーターの二枚の感圧紙",
    "体重計の値を使い上昇区間を組み立てます。重力より大きい値と小さい値を一つずつ測り、この二つの垂直抗力だけ使います。",c=>{
    const rows=pair(c.rows,(a,b)=>a.ys[0]>490&&b.ys[0]<490);
    if(!rows)return {need:"490 N より大きい値と小さい値を測ります。上昇しても重くなるとは限りません。速度の変化に注目します。"};
    rows.sort((a,b)=>a.n-b.n);
    const T=[3,6,9][c.variant],F=rows.map(r=>r.ys[0]-490);
    const dt=i=>T*i/60,net=(i,j)=>F[j]*dt(i)+F[1-j]*(T-dt(i));
    const seam=line(60,98,119,446,119);
    return {
      keys:rows.map(r=>r.k),
      ask:text("左で順番を替え、境目を動かして @0 秒を分けます。上昇中のかごが途中は元より速くなり、最後に元の速さに戻るようにします。",T),
      hint:"紙の高さは垂直抗力から 490 N を引いた値、幅は時間です。合力と時間の積は運動量の変化。上下の面積を比べます。",
      axes:[scale("切り替え時刻",60,6,dt," s"),choice("前半の値",rows.map(r=>r.ys[0]+" N"))],
      grips:()=>[rail(0,seam,gold),handle([1],41,119,v=>{v[1]=1-v[1];return v;},mint,{tap:true})],
      draw([i,j],t){
        R(16,77,50,85,steel,dim,7);A(31,105,31,85,mint);A(51,133,51,153,blue);
        const x=seam[i][0];
        for(const [k,u,v] of [[j,98,x],[1-j,x,446]]){
          const y=119-.5*F[k],b=F[k]>0?mint:blue;
          R(u,min(119,y),v-u,abs(y-119),steel,b,2);
          for(let p=u+5;p<v;p+=12)L(p,119,p,y,b,1);
          L(u,y,v,y,b,3);
        }
        P(seam,dim,1.6);ticks(seam,1,5,5);L(x,52,x,202,gold,3);
        L(98+348*t,59,98+348*t,199,ink,2);
        W(145,24,rows[j].ys[0]+" N",F[j]>0?mint:blue,18);
        W(389,24,rows[1-j].ys[0]+" N",F[j]<0?mint:blue,18);
        W(269,24,"ΔF",dim,18);W(47,57,"490 N",dim,17);
        W(141,222,n(dt(i))+" s",ink,18);W(388,222,n(T-dt(i))+" s",ink,18);
      },
      live:([i,j])=>text("前半 @0 N が @1 秒、後半 @2 N が @3 秒です。",rows[j].ys[0],n(dt(i)),rows[1-j].ys[0],n(T-dt(i))),
      judge([i,j]){
        if(F[j]<0)return {ok:false,note:text("初めの合力は @0 N。上昇中にまず減速します。二枚の紙の順番を替えます。",F[j])};
        const J=net(i,j),ok=abs(J)<1e-6;
        return {ok,note:ok?text("二つの力積はそれぞれ @0 N·s で逆向きです。途中で速くなり、最後は元の速度に戻ります。",n(F[j]*dt(i))):
          text("合計の力積は @0 N·s。上向きの速度の変化は @1 m/s です。負なら減っています。",n(J),n(J/50))};
      }
    };
  });

  register("spring-series-parallel","つり板の裏の二つの伸び",
    "目標の伸びを測り、同じ新しいばねで別のつなぎ方も測ります。つり板の裏で、それぞれ何 cm 伸びたのでしょう。",c=>{
    const rows=pair(c.rows,(a,b)=>a.ys[0]===c.target&&a.z===b.z&&a.x!==b.x);
    if(!rows)return {need:text("合計の伸び @0 cm を見つけ、同じ硬さの新しいばねでもう一つのつなぎ方を測ります。",c.target)};
    // Reduce both assemblies to the extension of the new spring alone at 6 N.
    const alone=rows.reduce((s,r)=>{
      const h=r.ys[0];
      return s+(r.x===0?h-10:r.x===1?1/(1/h-.1):h);
    },0)/2,k=600/alone;
    const modes=["直列","並列","閉じる"],X=[301,176,54],cuts=[0,1,2,3,4,5,6,7.5,9,10,12,15,18,20,24,27,30];
    const D=i=>cuts[i],Y=i=>39+3.8*D(i);
    const dock=X.flatMap((x,m)=>seq(9,i=>[x-(m?0:39),Y(i),m,i]));
    const spring=(x,y,z,b)=>{
      L(x,y,x,y+5,b,3);
      P(seq(17,i=>[x+(i===0||i===17?0:i%2?10:-10),y+5+(z-y-10)*i/17]),b,2);
      L(x,z-5,x,z,b,3);C(x,z,7,steel,b);
    };
    return {
      keys:rows.map(r=>r.k),
      ask:text("緑のばねを直列、並列、収納の位置へ。二つのフックを上下に動かし、6 N で全体が @0 cm 伸びた状態を再現します。収納したばねの伸びはゼロです。",c.target),
      hint:"新しいばねだけならどのくらい伸びますか。直列なら各 6 N、並列なら下端がそろい、弾性力の和が 6 N です。",
      axes:[choice("緑の接続",modes,2),scale("緑の伸び",9,0,D," cm"),scale("新しいばねの伸び",16,0,D," cm")],
      grips:([m,i])=>[pad(0,1,dock),rail(2,seq(16,j=>[301,(m?17:Y(i))+22+3.8*D(j)]),gold)],
      draw([m,i,j],t){
        const x=X[m],end=Y(i),base=m?17:end,z=base+22+3.8*D(j);
        for(const u of X)R(u-25,11,50,6,steel,dim,2);
        W(54,118,modes[2],dim,17);W(123,78,modes[1],dim,17);
        W(217,18,modes[0],dim,17);L(238,18,270,15,dim,1.5);
        if(!m)L(x-39,end,x,end,mint,3);
        spring(x,17,end,mint);spring(301,base,z,gold);
        L(m===1?155:277,z,324,z,ink,4);
        if(m===1)L(176,end,176,z,dim,1.8);
        L(283,base+22,290,base+22,dim,2);L(286,base+22,286,z,gold,2);
        W(402,41,"60 N/m",mint,18);W(402,73,D(i)+" cm",mint,18);
        W(402,133,rows[0].z+" N/m",gold,18);W(402,166,D(j)+" cm",gold,18);
        const u=m===1?240:301;
        A(u,z+3,u,z+7+13*t,ink);W(u-40,z+14,"6 N",ink,18);
        W(403,216,modes[m],ink,18);
      },
      live:([m,i,j])=>text("@0。緑の伸び @1 cm、新しいばねの伸び @2 cm。張力は順に @3、@4 N です。",modes[m],D(i),D(j),n(.6*D(i)),n(k*D(j)/100)),
      judge([m,i,j]){
        const a=.6*D(i),b=k*D(j)/100,H=m?D(j):D(i)+D(j);
        if(m===1&&i!==j)return {ok:false,note:text("並列の下端に @0 cm の差があり、水平な板を一緒に支えていません。",abs(D(i)-D(j)))};
        if(m===2&&i)return {ok:false,note:"荷重のない緑のばねは自然長に戻ります。"};
        const ok=H===c.target&&(m===0?a===6&&abs(b-6)<.01:abs(b+(m===1?a:0)-6)<.01);
        return {ok,note:text(ok?"張力は @0、@1 N。全体の伸びは @2 cm です。直列では伸び、並列では力を足します。":"張力は @0、@1 N、全体の伸びは @2 cm です。各接続点のつり合いを確かめます。",n(a),n(b),H)};
      }
    };
  });

  register("rolling-motion","車輪の四つのおもり",
    "二つの傾きで滑らず転がる時間を測ります。等しい四つのおもりで同じ性能の車輪を作ります。外輪とスポークの質量は無視し、おもりは質点とします。",c=>{
    const rows=pair(c.rows,(a,b)=>a.x<b.x);
    if(!rows)return {need:"傾きを変え、滑らずに 2 m 転がる時間をもう一度測ります。"};
    const time=(r,b)=>sqrt(4*(1+b)/(9.8*sin(deg(r.x))));
    const fits=b=>rows.every(r=>Number(time(r,b).toPrecision(4))===r.ys[0]);
    if(c.zs.filter(fits).length!==1)return {need:"さらに測り、時間の二乗と傾きの正弦の積を比べます。"};
    const ratio=i=>(i+3)/10,offset=a=>[(a[0]-a[2])/40,(a[1]-a[3])/40];
    const beta=a=>a.reduce((s,i)=>s+ratio(i)**2/4,0),centered=a=>a[0]===a[2]&&a[1]===a[3];
    const point=(k,r,q=0)=>[r*cos(k*PI/2+q),r*sin(k*PI/2+q)];
    const spokes=seq(3,k=>seq(7,i=>{
      const [x,y]=point(k,98*ratio(i));
      return [119+x,120+y];
    }));
    return {
      keys:rows.map(r=>r.k),
      ask:"四本のスポークに沿っておもりを動かします。白い重心を軸に戻し、二つの坂で 2 m 転がる時間を測定精度内で再現します。",
      hint:"向かい合う二つの軸からの距離を比べます。質量が等しいので β は四つの半径比の二乗の平均。加速度は斜面方向の重力加速度を 1＋β で割った値です。",
      axes:["右のおもりの半径","下のおもりの半径","左のおもりの半径","上のおもりの半径"].map((label,k)=>scale(label,7,[1,2,3,5][k],i=>10*(3+i),"%")),
      grips:()=>spokes.map((p,k)=>rail(k,p,k%2?mint:gold)),
      draw(a,t){
        const b=beta(a),[u,v]=offset(a),ready=centered(a);
        C(119,120,101,steel,dim,3);C(119,120,95,bg,dim);
        for(const [k,p] of spokes.entries()){
          const col=k%2?mint:gold;
          L(119,120,...p[7],steel,8);ticks(p,1,2,6);
          C(...p[a[k]],12,steel,col);
        }
        C(119,120,7,steel,dim);C(119+98*u,120+98*v,4,ink);
        for(const [k,r] of rows.entries()){
          const q=deg(r.x),d=ready?4.9*sin(q)*r.ys[0]**2*t*t/(1+b):0,u=245,w=48+94*k,px=34;
          const X=s=>u+px*s*cos(q),Y=s=>w+px*s*sin(q);
          L(u,w,X(3.7),Y(3.7),dim,3);
          L(X(2)-10*sin(q),Y(2)+10*cos(q),X(2)+23*sin(q),Y(2)-23*cos(q),mint,2);
          const x=X(d)+12*sin(q),y=Y(d)-12*cos(q);
          C(x,y,12,steel,ink);
          for(let j=0;j<4;j++){
            const [h,l]=point(j,9*ratio(a[j]),px*d/12);
            C(x+h,y+l,2,j%2?mint:gold);
          }
          W(285,w-30,r.x+"°",dim,17);W(400,w-30,r.ys[0]+" s",ink,17);
        }
        W(287,219,"β = "+n(b,4),ink,18);
      },
      live:a=>centered(a)?text("重心は軸上、β は @0。予測時間はそれぞれ @1、@2 s です。",n(beta(a),4),...rows.map(r=>Number(time(r,beta(a)).toPrecision(4)))):
        text("重心のずれは外半径に対し右 @0%、下 @1%。つり合いが取れるまで止めておきます。",...offset(a).map(x=>n(x*100))),
      judge(a){
        if(!centered(a))return {ok:false,note:text("重心が外半径の @0% ずれています。回転中に重心が上下するので、元の一定の加速度は使えません。",n(100*hypot(...offset(a))))};
        const b=beta(a),ok=fits(b);
        return {ok,note:text(ok?"両方とも β が @0 の転がり方です。形が違っても質量の配置で同じ慣性モーメントを作れます。":
          "今の β は @0 で、一つ目の坂では @1 s 必要です。速すぎるなら、対のおもりを軸から離します。",n(b,4),Number(time(rows[0],b).toPrecision(4)))};
      }
    };
  });

  register("lever-machine","仕事を枠に収める",
    "板を同じ高さだけ上げ、腕の比を変えて二つの力と移動距離を測ります。どちらも制限される中で 10 cm 上げるにはどうしますか。",c=>{
    const rows=pair(c.rows,(a,b)=>a.z===b.z&&a.x<b.x);
    if(!rows)return {need:"板の上昇量は変えず、腕の比だけ変えます。手の力と移動距離の積を比べます。"};
    const work=rows.reduce((s,r)=>s+r.ys[0]*r.ys[1]/r.z,0)*.05;
    const X=d=>44+d*4.7,Y=f=>201-1.22*f;
    return {
      keys:rows.map(r=>r.k),
      ask:"腕の比は連続調整できます。長方形の右上を動かし、面積を 10 cm 持ち上げる仕事に合わせます。移動は 42 cm まで、力は 100 N までで 5 N 単位です。",
      hint:"力と鉛直移動距離の積を板の上昇量で割り、二つの値を比べます。10 cm 上げる仕事に換算するにはどうしますか。",
      axes:[scale("手の鉛直移動",30,26,i=>24+i," cm"),scale("手の力",15,1,j=>60+5*j," N")],
      grips:a=>[xy(a,0,1,30,15,X(24),Y(60),4.7,-6.1)],
      draw([i,j],t){
        const d=24+i,f=60+5*j,x=X(d),y=Y(f);
        R(X(0),Y(135),X(42)-X(0),Y(100)-Y(135),steel,red,1);
        R(X(42),Y(135),X(54)-X(42),Y(0)-Y(135),steel,red,1);
        for(let u=8;u<42;u+=4)L(X(u),Y(100),X(u+6),Y(135),dim,1);
        R(X(0),y,x-X(0),201-y,bg,mint,2);
        for(let k=5;k<=d*t;k+=5)L(X(k),201,X(k),y,mint,1);
        L(44,201,298,201,dim,2);L(44,201,44,30,dim,2);
        W(104,63,"100 N",red,17);W(X(42),220,"42 cm",red,17);
        W(389,40,f+" N",mint,20);W(389,76,d+" cm",mint,20);
        const l=332,w=l+18+18*d/10;
        L(l,143,w,143,gold,5);P([[l+8,161],[l+18,143],[l+28,161]],dim,3);
        A(l,143,l,131.8,mint,2);A(w,143,w,143+1.12*d,gold,2);
        W(385,218,n(d/10)+" : 1",ink,18);
      },
      live:([i,j])=>text("手が @0 cm 下がり、腕の比は @1 対 1、手の仕事は @2 J です。",24+i,n((24+i)/10),n((24+i)*(60+5*j)/100)),
      judge([i,j]){
        const d=i+24,f=5*j+60;
        if(d>42||f>100)return {ok:false,note:text("移動 @0 cm、力 @1 N。まず長方形を制限の内側に入れ、幅を変えるときは高さに注意します。",d,f)};
        const ok=abs(100*work/d-f)<=2.501;
        return {ok,note:ok?text("この組なら目盛りの精度で @0 J の仕事ができます。小さい力には長い移動距離が必要です。",n(work)):
          text("手の仕事は @0 J。測った上昇量が 10 cm とは限りません。上昇量をそろえて比べます。",n(f*d/100))};
      }
    };
  });

  register("pulley-system","同じ軸で二枚の背景を上げる",
    "二組の滑車を共通の軸につなぎます。違う二枚の背景の引く力を測り、軸が 1 回転すると同じ高さまで上がるようにします。",c=>{
    const rows=pair(c.rows);
    if(!rows)return {need:"支える糸の本数が違う背景をもう一つ選び、引く力を測ります。"};
    const H=[.2,.4,.6][c.variant],strands=rows.map(r=>[2,6,3,1,4][r.x]);
    const drums=[125,355].map(x=>line(17,x+4,104,x+72,104));
    const input=a=>rows.reduce((s,r,k)=>s+r.ys[0]*(a[k]+1)/5,0);
    const pay=line(45,51,215,429,215);
    return {
      keys:rows.map(r=>r.k),
      ask:text("左で両方の円周を同じだけ変え、右だけの調整もできます。軸の 1 回転で各 @0 cm 上昇させます。下の帯で 1 回転の入力仕事を 20 J 単位で見積もります。",round(H*100)),
      hint:"1 m 上がると支える糸は各 1 m 縮みます。1 回転の巻き取りはドラムの円周分。実測した力には損失を含むので、力と距離の積を足します。",
      axes:[...["左の円周","右の円周"].map(label=>scale(label,17,0,i=>(i+1)/5," m")),scale("1 回転の入力仕事",45,0,j=>20*j," J")],
      grips:a=>[handle([0,1],...drums[0][a[0]],(v,[x,y],[u,w])=>{
        const p=snap(hypot(4*(v[0]+1)+x-u,y-w)/4-1,17);
        v[1]=snap(v[1]+p-v[0],17);v[0]=p;
        return v;
      }),rail(1,drums[1],gold),rail(2,pay,blue)],
      draw(a,t){
        L(24,104,456,104,steel,10);
        for(const [k,r] of rows.entries()){
          const x=k?355:125,b=k?gold:mint,R0=(a[k]+1)*4,ang=PI*2*t;
          C(x,104,72,"none",dim,1.5);
          C(x,104,R0,steel,b,2);L(x,104,x+R0*sin(ang),104-R0*cos(ang),b,3);
          ticks(drums[k],1,5,3);C(x,104,3,ink);
          L(x-R0,104,x-R0,183,b,2);
          W(x,15,r.ys[0]+" N   n="+strands[k],b,17);
          W(x,189,(a[k]+1)/5+" m",b,17);
        }
        L(30,183,450,183,dim,1);
        P(pay,dim,2);ticks(pay,1,5,6);L(51,215,51+a[2]*8.4,215,blue,5);
        W(240,53,a[2]*20+" J",blue,18);
      },
      live:a=>text("左は @0 cm、右は @1 cm 上がります。1 回転に @2 J 用意します。",n((a[0]+1)*20/strands[0]),n((a[1]+1)*20/strands[1]),a[2]*20),
      judge(a){
        const k=strands.findIndex((s,k)=>abs((a[k]+1)/5/s-H)>.0001);
        if(k>=0)return {ok:false,note:text("@0 本の糸で @1 m 巻き取ると、背景が動く距離はその @0 分の 1 です。",strands[k],(a[k]+1)/5)};
        const J=input(a),ok=abs(20*a[2]-J)<=10.001;
        return {ok,note:ok?text("二枚は同じ高さです。1 回転に約 @0 J 必要で、約 82％ が背景の位置エネルギーになります。",n(J,1)):
          text("左ドラムだけで 1 回転に @0 J。右の仕事も足します。実測した力には滑車の損失が含まれます。",n(rows[0].ys[0]*(a[0]+1)/5,1))};
      }
    };
  });

  register("contact-pressure","傾く六面スタンプ",
    "同じ垂直力で違う二面の圧力を測ります。六つの正方形の印に替え、元と同じ濃さで傾かないように一部を外します。",c=>{
    const rows=pair(c.rows,(a,b)=>a.z===b.z&&a.x!==b.x);
    if(!rows)return {need:"垂直力を固定して直方体を別の面に返し、もう一度押します。"};
    const conversion=rows.reduce((s,r)=>s+r.ys[0]*r.x/r.z,0)/2;
    // Coordinates count column/row centres, not cell edges. The stamp is
    // supported by identical compliant pads on a rigid, weightless backing.
    const [F,U,V]=[[19.2,5/3,4/3],[48,7/4,1.5],[32,2.5,1.5],[57.6,7/3,5/3],
      [96,2,1.25],[96,5/3,5/3],[192,2.25,1.5]][c.variant];
    const X=x=>94+87*(x-1),Y=y=>76+87*(y-1);
    const col=k=>1+k%3,row=k=>1+(k>=3?1:0);
    const center=a=>{
      const count=a.reduce((s,d)=>s+d,0),mean=f=>a.reduce((s,d,k)=>s+d*f(k),0)/max(1,count);
      return [count,mean(col),mean(row)];
    };
    const names=["左上の印","中央上の印","右上の印","左下の印","中央下の印","右下の印"];
    return {
      keys:rows.map(r=>r.k),
      ask:text("正方形を押して着脱します。1 枚 4 cm²。黄色い輪の位置に上から @0 N を加え、@1 kPa にして緑の十字を輪の中心に合わせます。",F,c.target),
      hint:"二つの実測から圧力と面積の積を力と比べます。均等に押すには、残した正方形の中心の平均を力の作用点に合わせます。",
      axes:names.map(name=>choice(name,["外す","残す"],1)),
      grips:()=>names.map((name,k)=>handle([k],X(col(k)),Y(row(k)),v=>{v[k]=1-v[k];return v;},mint,{tap:true,name,radius:43,mark:false})),
      draw(a,t){
        const [count,x,y]=center(a);
        for(const [k,p] of a.entries()){
          const u=X(col(k)),v=Y(row(k));
          R(u-42,v-42,84,84,p?steel:bg,p?blue:dim,3);
          if(p)for(let d=0;d<5;d++)L(u-31,v+7*d,u+31,v+7*d,blue,1.5);
          else L(u-30,v+27,u+25,v-28,dim,2);
          R(u-38,v-38,17,17,bg,p?mint:dim,4);
          L(u-35,v-29.5,u-24,v-29.5,p?mint:dim,2);
          if(!p)L(u-29.5,v-35,u-29.5,v-24,dim,2);
        }
        C(X(U),Y(V),15,"none",gold,3);C(X(U),Y(V),3,gold);
        if(count){
          const u=X(x),v=Y(y);
          L(u-11,v,u+11,v,mint,3);L(u,v-11,u,v+11,mint,3);
          if(t<1)L(u,v,u+t*(X(U)-u),v+t*(Y(V)-v),ink,2);
        }
        W(393,54,F+" N",gold,20);W(393,103,4*count+" cm²",mint,19);
        W(393,152,c.target+" kPa",ink,19);
        C(393,193,14,"none",gold,2);L(384,193,402,193,mint,3);L(393,184,393,202,mint,3);
      },
      live:a=>{
        const [count,x,y]=center(a);
        return count?text("面積 @0 cm²。緑の十字は黄色い輪から右 @1 cm、下 @2 cm。負なら逆です。",count*4,n(2*(x-U)),n(2*(y-V))):
          "接触面がなく荷重を支えられません。";
      },
      judge(a){
        const [count,x,y]=center(a);
        if(!count)return {ok:false,note:"接触面がなく荷重を支えられません。"};
        const pressure=F*conversion/(count*4),delta=2*hypot(x-U,y-V);
        if(abs(pressure-c.target)>.001)return {ok:false,note:text("均等なら圧力は @0 kPa。力が同じなら面積を減らすほど色が濃くなります。",n(pressure))};
        return {ok:delta<1e-6,note:delta<1e-6?text("面積 @0 cm² で圧力は @1 kPa。面積の中心と作用点も一致し、均等に押せます。",count*4,c.target):
          text("面積は合っていますが作用点が中心から @0 cm ずれています。印を入れ替えて力が均等にかかるようにします。",n(delta))};
      }
    };
  });

  register("truss-bridge","橋の高さを決める型板",
    "高さ 2 m の模型橋で中央の上弦材が 1800 N ちょうどの支間と、その次に超える支間を測ります。長い方の支間を保つには、どこまで高くすればよいでしょう。",c=>{
    const rows=pair(c.rows,(a,b)=>a.i+1===b.i&&a.ys[0]<=1800&&b.ys[0]>1800);
    if(!rows)return {need:"中央上弦材の圧縮力が初めて 1800 N を超える前後、隣り合う二つの支間を測ります。"};
    const [a,b]=rows,moment=2*b.ys[0],limit=a.ys[0];
    const template=arc(50,297,230,215,-40,-90),height=i=>2.4*sin(deg(40+i));
    return {
      keys:rows.map(r=>r.k),
      ask:text("右で 2.4 m の型板を回し、その先の高さで支間 @0 m の橋を設計します。低い方から中央上弦材が上限内になる最初の整数度を探します。型板は測定用です。",b.x),
      hint:"支間と中央の荷重が同じなら、上弦の圧縮力と橋の高さの積は一定です。型板の高さは長さに角度の正弦を掛けます。",
      axes:[scale("型板の角度",50,10,i=>40+i,"°")],
      grips:()=>[rail(0,template,gold)],
      draw([i],t){
        const h=height(i),Y=142-h*18,[x,y]=template[i];
        L(23,142,257,142,steel,6);L(23,Y,257,Y,mint,4);
        for(let k=0;k<=6;k++){
          const p=23+39*k;
          L(p,142,p,Y,dim,2);
          if(k<6)L(p,k%2?Y:142,p+39,k%2?142:Y,dim,2);
        }
        L(23,106,257,106,gold,1.3);
        A(140,57,140,62+t*30,ink,3);W(140,35,"1200 N",ink,18);
        W(140,168,b.x+" m",dim,18);W(140,206,n(h,3)+" m",mint,21);
        P(template,steel,5);ticks(template,1,5,7);
        L(297,230,462,230,dim,2);L(297,230,297,15,dim,2);
        L(297,y,x,y,mint,3);L(297,230,x,y,gold,5);C(297,230,7,steel,ink);
        W(393,178,(40+i)+"°",gold,21);W(395,204,"2.4 m",ink,17);
      },
      live:([i])=>text("型板の角度 @0°、上弦の高さ @1 m。測定時の高さはどちらも 2 m でした。",40+i,n(height(i),3)),
      judge([i]){
        const F=moment/height(i),ok=F<=limit&&(i===0||moment/height(i-1)>limit);
        return {ok,note:text(ok?"中央上弦材の圧縮力は @0 N。1 度下げると超えます。この部材だけで橋全体は判断できません。":F>limit?
          "中央上弦材は @0 N。支間を縮めないなら、さらに高くすると圧縮力が減ります。":
          "中央上弦材は @0 N。まだ余裕があります。1 度戻しても上限内か調べます。",n(F,1))};
      }
    };
  });

  kit.inquiry.revise("truss-bridge","1 本の材料から 2 橋分の高さゲージを",
    "高さ 2 m の模型橋の中央にそれぞれ 1200 N をかけます。中央の上弦材の圧縮力が 1800 N 以下の橋と、超える橋を探します。",c=>{
    const rows=pair(c.rows,(a,b)=>a.ys[0]<=1800&&b.ys[0]>1800);
    if(!rows)return {need:"支間を変えて、上弦材の圧縮力が 1800 N 以下と、それを超える測定を 1 回ずつ記録します。"};
    // One setting gauge per bridge, not the total length of its members.
    // Use decimetres throughout. With unchanged load and span Fh is fixed.
    const moment=rows.map(r=>20*r.ys[0]);
    const lengths=([i,j])=>[4+j,28+i-(4+j)];
    const safe=(k,d)=>1800*d>=moment[k];
    const wheel=arc(26,66,183,43,-206,26),X=d=>126+6*d;
    const cut=line(18,X(4),153,X(22),153);
    const wide=380/(rows[0].x+rows[1].x);
    function bridge(k,h,t){
      const width=wide*rows[k].x,x0=k?454-width:26,x1=x0+width,x=x0+width/2;
      const y=110-h*1.3,color=k?gold:mint;
      W(x,15,(k?"B  ":"A  ")+rows[k].x+" m",color,19);
      for(const u of [x0,x1]){
        P([[u-9,123],[u,110],[u+9,123]],dim,1.4,steel,true);
        L(u-11,125,u+11,125,dim,2);
      }
      const bays=width>175?6:4;
      for(let j=0;j<=bays;j++){
        const u=x0+j*width/bays;
        L(u,110,u,y,dim,1.8);
        if(j<bays)L(u,j%2?y:110,u+width/bays,j%2?110:y,dim,1.9);
      }
      L(x0,110,x1,110,steel,5);L(x0,y,x1,y,color,4);
      L(x0-8,84,x1+8,84,ink,1.2,true);
      L(x0,110,x0,y,color,3.5);
      C(x0,110,3.4,ink);C(x1,110,3.4,ink);
      A(x,30,x,y-3,ink,2.8);
      // The opposed arrowheads denote compression, not an extra applied load.
      const s=min(36,width*.37);
      for(const dir of [-1,1])A(x+dir*s,y,x+dir*(13-9*t),y,ink,2.5);
    }
    return {
      keys:rows.map(r=>r.k),
      ask:"ローラーで材料を送り、刃を動かして A、B の高さゲージに切り分けます。1 目盛りは 0.1 m。両方の中央上弦材を 1800 N 以下に保ち、全長を最短にします。",
      hint:"支間と荷重が同じなら圧縮力と橋の高さの積は一定です。高さ 2 m の各測定から見積もります。刃を動かすと片方は伸び、もう片方は縮みます。",
      axes:[scale("材料の全長",26,7,i=>(28+i)/10," m"),scale("左端から刃まで",18,11,j=>(4+j)/10," m")],
      grips:()=>[rail(0,wheel,ink),rail(1,cut,mint)],
      draw(a,t){
        const [i,j]=a,[u,v]=lengths(a),seam=X(u),end=X(u+v);
        bridge(0,u,t);bridge(1,v,t);
        R(126,175,324,23,bg,steel,4);
        R(126,175,seam-126,23,mint);R(seam,175,end-seam,23,gold);
        for(let k=0;k<=54;k++){
          const x=X(k);
          L(x,198,x,198-(k%10?k%5?5:10:16),x<end?bg:dim,k%5?1:1.8);
        }
        L(end,171,end,202,ink,2.3);
        P(cut,steel,6);ticks(cut,1,5,5);
        P([[seam-9,159],[seam+9,159],[seam,176]],ink,1.8,steel,true);
        L(seam,175,seam,201,bg,3);
        W(186,221,"A  "+u/10+" m",mint,20);
        W(358,221,"B  "+v/10+" m",gold,20);
        L(76,186,126,186,steel,7);
        C(66,183,27,bg,steel,5);
        dial(wheel,66,183,i,5,ink);
        W(66,221,(u+v)/10+" m",ink,19);
      },
      live(a){
        const [u,v]=lengths(a);
        return text("全長 @0 m。A の支間 @1 m、高さ @2 m。B の支間 @3 m、高さ @4 m。破線は元の高さ 2 m です。",(u+v)/10,rows[0].x,u/10,rows[1].x,v/10);
      },
      judge(a){
        const d=lengths(a),pass=d.map((h,k)=>safe(k,h)),spare=d.map((h,k)=>safe(k,h-1));
        const ok=pass.every(Boolean)&&!spare.some(Boolean);
        const forces=text("上弦材の圧縮力は A が @0 N、B が @1 N。",n(moment[0]/d[0],1),n(moment[1]/d[1],1));
        let why;
        if(ok)why="どちらも 1 目盛り短くすると上限を超えます。中央の上弦材だけの結果で、橋全体の安全は判断できません。";
        else if(pass.every(Boolean))why="両方とも上限内です。各橋を 0.1 m 低くしたとき、まだ余裕があるのはどちらですか。";
        else if(!pass.some(Boolean))why="両方とも上限を超えています。刃の移動だけでは両方を高くできません。";
        else{
          const k=pass[0]?1:0;
          why=text(spare[1-k]?"@0 が上限を超えました。もう一方は 1 目盛り下げても上限内です。材料をどちらに回せますか。":
            "@0 が上限を超えました。もう一方は 1 目盛りも下げられません。全長は足りていますか。",k?"B":"A");
        }
        return {ok,note:forces+why};
      }
    };
  });

  register("incline-friction-coefficient","滑るか止まるかだけを読む",
    "静止と滑りを一度ずつ測ります。すべての記録から、静止摩擦係数の範囲に材料が一つだけ残るようにできますか。",c=>{
    const value=r=>tan(deg(r.x));
    let rows;
    for(const row of c.rows){
      const seen=c.rows.slice(0,row.n).sort((a,b)=>a.x-b.x);
      const lo=seen.filter(r=>!r.ys[0]).at(-1),hi=seen.find(r=>r.ys[0]);
      if(lo&&hi&&c.zs.filter(v=>v>=value(lo)&&v<value(hi)).length===1){rows=[lo,hi];break;}
    }
    if(!rows)return {need:"静止と滑りを測り、両方に合う材料が一つだけになるよう中間の角度で範囲を狭めます。"};
    const Y=i=>204-4*i,X=(k,d)=>65+k*263+d*61;
    const stops=k=>[0,1].flatMap(d=>seq(45,i=>[X(k,d),Y(i),i,d]));
    const labels=["端を含まない","端を含む"];
    return {
      keys:rows.map(r=>r.k),
      ask:"下限・上限の留め具を二つの試験が示す傾きへ動かし、0.02 刻みで丸めます。横に動かし白丸は端を除き、黒丸は端を含めます。",
      hint:"水平距離を 1 とすると高さは tan θ。最大静止摩擦力にちょうど達しても止まれます。どちらに等号が付くか考えます。",
      axes:[scale("下限",45,0,i=>i/50),choice("下端の留め具",labels),
        scale("上限",45,45,i=>i/50),choice("上端の留め具",labels,1)],
      grips:()=>[pad(0,1,stops(0)),pad(2,3,stops(1),gold)],
      draw([i,d,j,e],t){
        for(const [k,r] of rows.entries()){
          const b=k?gold:mint;
          for(let u=0;u<2;u++){
            const x=X(k,u);
            L(x,Y(0),x,Y(45),dim,2);
            C(x,18,7,u?ink:bg,ink,2);ticks(line(45,x,Y(0),x,Y(45)),5,10,6);
          }
          const x=X(k,k?e:d),y=Y(k?j:i),w=k?291:169;
          L(x,y,w,y,b,3);
          W(95+k*264,219,r.x+"°",b,19);
          W(240,56+k*29,(k?j:i)/50,b,18);
        }
        const p=Y(i),q=Y(j);
        if(p>=q)R(162,q,12,p-q,steel,mint,3);
        if(abs(i-j)>0)L(291,q,291,p,p>q?gold:red,3);
        L(195,186,281,186,dim,2);
        for(const [k,r] of rows.entries())L(195,186,195+86*t,186-86*t*value(r),k?gold:mint,2.5);
        W(237,208,"1",dim,17);
      },
      live:([i,d,j,e])=>text("下限 @0、@1。上限 @2、@3。端を含むかは丸める前の値で判断します。",i/50,labels[d],j/50,labels[e]),
      judge([i,d,j,e]){
        const [a,b]=rows.map(value);
        if(abs(i/50-a)>.010001||abs(j/50-b)>.010001)return {ok:false,note:text("選んだ傾きは @0 から @1。材料表の値ではなく、止まる最大角と滑る最小角の正接を使います。",i/50,j/50)};
        const ok=d===1&&e===0;
        return {ok,note:ok?text("範囲内は μₛ＝@0 のみ。止まる側は等号を含み、滑る側は含みません。測定で決まるのは範囲です。",c.zs.find(v=>v>=a&&v<b)):
          "二つの傾きは合っています。tan θ と μₛ が等しいと滑りの信号が出るでしょうか。丸の塗り方を確認します。"};
      }
    };
  });

  register("collision","反発のエネルギーを正方形に",
    "跳ね返り後の運動エネルギーがゼロでなく 9 倍違う二つを測ります。それぞれ 1 台を 100 N/m のばねに当てると、長い方の溝は何倍必要でしょう。",c=>{
    const rows=pair(c.rows,(a,b)=>a.ys[0]>0&&abs(9*a.ys[0]-b.ys[0])<.0001);
    if(!rows)return {need:"どちらもゼロではなく、一方がもう一方の 9 倍になる衝突後の全運動エネルギーを探します。"};
    const corner=i=>[28+4.2*i,208-4.2*i];
    const chips=seq(4,j=>[255+42*j,188]);
    return {
      keys:rows.map(r=>r.k),
      ask:"左の正方形の対角を引いて長い溝を調整し、右の分割具で小さい正方形の辺を短い溝に合わせます。各車が最初に止まるとき溝を使い切るようにします。",
      hint:"2 台でエネルギーを等分し、1 台が止まると全てばねのエネルギー kx²/2 になります。正方形の面積比はエネルギー比。圧縮量はどこに対応しますか。",
      axes:[scale("長い溝の圧縮量",40,6,i=>i," cm"),scale("一辺の分割数",4,0,j=>j+1)],
      grips:([i])=>[handle([0],...corner(i),(a,[x,y],[u,v])=>{
        a[0]=snap(a[0]+((x-u)-(y-v))/8.4,40);
        return a;
      }),rail(1,chips,gold)],
      draw([i,j],t){
        const [x,y]=corner(i),s=4.2*i/(j+1);
        R(28,40,168,168,bg,dim,2);
        R(28,y,i*4.2,i*4.2,steel,mint,2);
        for(let k=1;k<=j;k++){L(28+k*s,y,28+k*s,208,dim,1.5);L(28,y+k*s,x,y+k*s,dim,1.5);}
        R(28,208-s,s,s,bg,gold,2);L(28,208,x,y,mint,1.5);
        W(111,18,i+" cm",mint,18);
        for(let k=0;k<2;k++){
          const v=61+69*k,c=k?gold:mint,d=4.2*i/(k?j+1:1),left=250+d*t;
          L(235,v,455,v,dim,2);L(250+d,v-20,250+d,v+7,c,3);
          cart(left-11.5,v,c,23);
          P(seq(16,h=>[left+(453-left)*h/16,v-10+(h%2?6:-6)]),c,1.8);
          W(346,v-40,k?n(i/(j+1),2)+" cm":rows[1].ys[0]+" J",c,18);
        }
        P(chips,dim,3);
        for(const [k,[u,v]] of chips.entries()){
          L(u,v-7,u,v+7,gold,2);W(u,v+28,k+1,k===j?gold:dim,18);
        }
      },
      live:([i,j])=>text("長い溝 @0 cm、短い溝 @1 cm。大きい正方形には小さい正方形が @2 個入ります。",i,n(i/(j+1),2),(j+1)**2),
      judge([i,j]){
        const big=i*i/200,small=big/(j+1)**2;
        if((j+1)**2!==9)return {ok:false,note:text("一辺が @0 分割ならエネルギー比は @1 倍です。縦と横の両方を数えます。",j+1,(j+1)**2)};
        const ok=abs(big-rows[1].ys[0]/2)<.0001&&abs(small-rows[0].ys[0]/2)<.0001;
        return {ok,note:text(ok?"1 台のエネルギーは @0 J と @1 J。ばねの圧縮が 3 倍で、エネルギーは 9 倍です。":"短い溝と長い溝が蓄えるのは @0、@1 J。計器は 2 台分なので 1 台分と比べます。",n(small,4),n(big,4))};
      }
    };
  });

  register("momentum-cons","もう一度連結したらどちらへ進む？",
    "二回の連結後の車を向かい合わせ、1 組目は右、2 組目は左に測った速さで進めます。さらに連結した後、どちら側で受け止めますか。",c=>{
    const p=r=>(6+r.x)*r.ys[0],rows=pair(c.rows,(a,b)=>a.x!==b.x&&abs(p(a)-p(b))>=10);
    if(!rows)return {need:"荷物を変え、連結後の運動量の大きさが 10 kg·m/s 以上違う二つを測ります。車 2 台の質量も含めます。"};
    const [a,b]=rows,P0=p(a)-p(b),mass=12+a.x+b.x,E=P0*P0/(2*mass);
    const X=i=>240+(i-40)*5,Y=k=>101+k*73;
    const slots=[0,1].flatMap(k=>seq(80,i=>[X(i),Y(k),i,k]));
    return {
      keys:rows.map(r=>r.k),
      ask:"上下に動かして 10 N か 20 N の一定の抵抗を選びます。中央の連結位置から左右に停止距離を 0.1 m 刻みで取ります。どちらの抵抗でも使えます。",
      hint:"各組の質量と共通の速さの積を向き付きで足します。再連結後の共通速度から運動エネルギーを出し、抵抗の仕事を求めます。",
      axes:[scale("連結位置からの距離",80,40,i=>i/10-4," m"),choice("抵抗力",["10 N","20 N"])],
      grips:()=>[pad(0,1,slots,gold)],
      draw([i,k],t){
        const x=X(i),y=Y(k);
        L(240,35,240,202,dim,2);
        for(const [u,r,b] of [[1,a,mint],[-1,rows[1],blue]]){
          const q=240-u*(22+80*max(0,1-t*3));
          W(240-127*u,20,(6+r.x)+" kg  "+r.ys[0]+" m/s",b,18);
          cart(q,59,b,43);A(240-176*u,47,240-134*u,47,b,3);
        }
        for(let j=0;j<2;j++){
          const z=Y(j);
          L(39,z,441,z,steel,6);ticks(line(80,40,z,440,z),1,5,6);
          W(79,z+32,(10+j*10)+" N",k===j?gold:dim,17);
        }
        L(240,y,x,y,gold,4);
        R(x-6,y-20,12,40,steel,gold,2);
        W(240,223,n(i/10-4)+" m",ink,19);
      },
      live:([i,k])=>text("抵抗 @0 N、止め具の位置は @1 m。左は負です。@2 J を吸収できます。",10*(k+1),n(i/10-4),abs(i-40)*(k+1)),
      judge([i,k]){
        if(Math.sign(i-40)!==Math.sign(P0))return {ok:false,note:text("運動量の和は @0 kg·m/s、正が右です。再連結後に進む側に止め具を置きます。",n(P0))};
        const ok=abs(abs(i-40)-E/(1+k))<=.50001;
        return {ok,note:text(ok?"再連結後は計 @0 kg、残る運動エネルギーは約 @1 J。この距離で両方が止まります。":"再連結後は計 @0 kg。今の設定で吸収できるのは @1 J。共通速度を求め直し、前の損失を二重に引かないようにします。",mass,ok?n(E):abs(i-40)*(k+1))};
      }
    };
  });

  register("impulse","力の山を途中で切る",
    "左向きの力を二回別々に試し、続けて使います。最初だけでは足りず、二つ目を最後まで加えると行き過ぎます。いつ打ち切りますか。",c=>{
    const rows=pair(c.rows,(a,b)=>a.ys[0]>c.target&&a.ys[0]+b.ys[0]-5<c.target);
    if(!rows)return {need:text("終速度が @0 m/s より大きい一つと、十分強いもう一つを測ります。個別には 5 m/s から試し、連続時は 2 回目の速度変化だけを足します。",c.target)};
    const [a,b]=rows,delta=5-b.ys[0],top=i=>b.x*(1-abs(i-32)/32);
    const area=s=>s<=.5?2*s*s:1-2*(1-s)**2;
    const speed=i=>a.ys[0]-delta*area(i/64);
    const best=min(...seq(64,i=>abs(speed(i)-c.target)));
    const edge=seq(64,i=>[49+5.9*i,190-7.8*top(i)]);
    return {
      keys:rows.map(r=>r.k),
      ask:text("二つ目の山の斜辺に沿ってはさみを動かし、切り口の左側を残します。速度を戻さず、終速度を @0 m/s に最も近づけます。",c.target),
      hint:"速度変化は力のグラフの面積に比例します。頂点までは小さい三角形を、頂点の後は全体から右の三角形を引いた面積を使います。",
      axes:[scale("2 回目の通電時間",64,0,i=>b.z*i/64," s")],
      grips:()=>[rail(0,edge,gold)],
      draw([i],t){
        const [x,y]=edge[i];
        P([[49,190],edge[32],[426.6,190]],dim,2,steel,true);
        const u=round(i*t);
        if(u)P([...edge.slice(0,u+1),[edge[u][0],190]],mint,1.6,"#14544c",true);
        L(49,190,442,190,dim,2);L(49,29,49,190,dim,2);ticks(line(64,49,190,426.6,190),2,8,6);
        L(x,y,x,190,gold,3);L(x-9,y-10,x+9,y+10,gold,2);L(x-9,y+10,x+9,y-10,gold,2);
        W(112,25,b.x+" N",ink,18);
        W(385,25,a.ys[0]+" m/s",blue,18);
        W(64,217,"0",dim,17);W(237,218,n(i*b.z/64,4)+" s",gold,19);W(416,217,b.z+" s",dim,17);
      },
      live:([i])=>text("2 回目の経過は @0 秒、そのとき左向きの力は @1 N。1 回目の終速度は @2 m/s です。",n(i*b.z/64,4),n(top(i),3),a.ys[0]),
      judge([i]){
        const v=speed(i),ok=abs(v-c.target)<=best+1e-8;
        return {ok,note:text(ok?"残した面積の力積は左向きに @0 N·s、終速度は約 @1 m/s。下降中も左向きの力積は増えます。":"残した左向きの力積は @0 N·s、終速度は約 @1 m/s。面積を増やすか減らすか考えます。",n(2*delta*area(i/64),3),n(v,4))};
      }
    };
  });

  register("collision2d","同じ速さの差、先頭はどちら",
    "ずれが異なり、速さの差が等しい衝突を二つ探します。二つの直角の速度図を動かし、白球が速い回を見分けます。",c=>{
    const rows=pair(c.rows,(a,b)=>a.x<b.x&&a.ys[0]===b.ys[0]&&a.ys[0]>0);
    if(!rows)return {need:"ほぼ等分するずれの両側を試し、速さの差がゼロでなく等しい二つを探します。"};
    const speeds=i=>[i/5,sqrt(max(0,25-(i/5)**2))];
    const vertex=(k,i)=>{
      const [a,b]=speeds(i),j=k?b:a;
      return [33+k*230+7.2*j*j,155-7.2*a*b];
    };
    return {
      keys:rows.map(r=>r.k),
      ask:"直角の頂点をどちらか動かすと、二つの図で長辺と短辺が入れ替わります。白は白球、赤は赤球。差を実測に合わせ、速い球も正しく決めます。",
      hint:"白球には接線成分が残り、ずれが大きいほど速くなります。二球の速さの二乗和は 25 m²/s²、両図の底辺は 5 m/s です。",
      axes:[scale("左図の白球の速さ",25,0,i=>i/5," m/s")],
      grips:()=>[0,1].map(k=>rail(0,seq(25,i=>vertex(k,i)),k?gold:mint)),
      draw([i],t){
        for(const [k,r] of rows.entries()){
          const x=33+k*230,[u,v]=vertex(k,i),s=speeds(i);
          P(arc(36,x+90,155,90,180,360),dim,1.8);
          L(x,155,x+180,155,dim,3);
          L(x,155,u,v,ink,4);L(u,v,x+180,155,red,4);
          C(x+(u-x)*t,155+(v-155)*t,5,ink);C(u+(x+180-u)*t,v+(155-v)*t,5,red);
          W(x+90,25,"b = "+r.x,ink,18);
          W(x+40,190,n(s[k])+" m/s",ink,17);W(x+142,190,n(s[1-k])+" m/s",red,17);
        }
        W(240,222,"|Δv| = "+rows[0].ys[0]+" m/s",dim,18);
      },
      live:([i])=>text("左は白 @0 m/s、赤 @1 m/s。右は白 @1 m/s、赤 @0 m/s です。",...speeds(i).map(v=>n(v))),
      judge([i]){
        const [a,b]=speeds(i);
        if(abs(abs(a-b)-rows[0].ys[0])>.001)return {ok:false,note:text("速さの差は @0 m/s。直角なら速さの二乗和は一定ですが、二辺は同じ長さとは限りません。",n(abs(a-b),3))};
        return {ok:a<b,note:a<b?text("どちらの差も @0 m/s。ずれが小さいと赤が、大きいと白が速く、絶対値だけでは分かりません。",rows[0].ys[0]):
          "差の大きさは合っていますが、二球が逆です。かすめるほど白球に残る接線成分が大きくなります。"};
      }
    };
  });

  register("recoil","三つの軌跡を一つのリングに",
    "速い方が遅い方の 3 倍以内になる異なる二つの速さを測ります。今回は各 3 個ずつ、二組を元の対地速度で同時に送り出します。残る台の質量は同じです。",c=>{
    const rows=pair(c.rows,(a,b)=>a.x<b.x&&b.x<=3*a.x);
    if(!rows)return {need:"同じ撮影台で二つ目を測り、大きい方が小さい方の 3 倍以内になるようにします。"};
    const [a,b]=rows,T=6/b.x;
    // Each bundle has triple the original payload mass. With no external
    // impulse, recoil in the two orthogonal directions adds as a vector.
    const target=[[a.x*T,0],[0,6],[-3*a.ys[0]*T,-3*b.ys[0]*T]];
    const X=167,Y=160,s=19.2,h=s/5,U=i=>(i-12)/5,V=j=>(j+5)/5,r=k=>(k+10)/5;
    const tips=["東向きの組","北向きの組","撮影台"];
    const pt=(x,y)=>[X+s*x,Y-s*y];
    const color=[blue,gold,violet];
    return {
      keys:rows.map(r=>r.k),
      ask:text("遅い組は東へ @0 m/s、速い組は北へ @1 m/s。速い組が北 6 m に着く時に撮影します。中心と斜めの棒で円を調整し、三つとも同じ円周から 0.2 m 以内に入れます。",a.x,b.x),
      hint:"東西と南北それぞれで運動量が保存されます。対地速度は同じで重さが 3 倍なので、台の後退速度も各方向で 3 倍です。三つの終点から等距離の点を探します。",
      axes:[scale("中心の東方向",24,12,U," m"),scale("中心の北方向",10,0,V," m"),scale("撮影リングの半径",14,2,r," m")],
      grips:a=>[xy(a,0,1,24,10,X-12*h,Y-5*h,h,-h,ink),...[-1,1].map(d=>rail(2,seq(14,k=>{
        const w=d*r(k)/sqrt(2);
        return pt(U(a[0])+w,V(a[1])-w);
      }),mint))],
      draw([i,j,k],t){
        const [x,y]=pt(U(i),V(j)),R0=s*r(k),g=R0/sqrt(2);
        for(let n=-5;n<=5;n++){
          L(X+n*s,29,X+n*s,215,steel,1,true);
          if(n>=-3)L(43,Y-n*s,286,Y-n*s,steel,1,true);
        }
        C(x,y,R0,"none","#22594f",.4*s);C(x,y,R0,"none",mint,1.6);
        L(x-g,y-g,x+g,y+g,mint,1.5,true);
        for(const [l,[u,v]] of target.entries()){
          const [p,q]=pt(t*u,t*v),b=color[l];
          L(X,Y,p,q,b,2.5);L(x,y,p,q,dim,1,true);
          if(l===2)R(p-5,q-5,10,10,b,ink,1);
          else C(p,q,5,b,ink,1.3);
        }
        C(X,Y,3,ink);
        W(398,32,"E  "+a.x+" m/s",blue,18);W(398,67,"N  "+b.x+" m/s",gold,18);
        W(398,102,"t = "+n(T,3)+" s",ink,18);
        W(398,160,"("+U(i)+", "+V(j)+") m",ink,16);
        W(398,201,"R = "+r(k)+" m",mint,19);
      },
      live:([i,j,k])=>text("中心は東 @0 m、北 @1 m、半径 @2 m。撮影時の中心までの距離は順に @3、@4、@5 m。四角は後退する台です。",U(i),V(j),r(k),...target.map(([x,y])=>n(hypot(x-U(i),y-V(j)),3))),
      judge([i,j,k]){
        const error=target.map(([x,y])=>hypot(x-U(i),y-V(j))-r(k)),worst=max(...error.map(abs));
        const l=error.findIndex(x=>abs(x)===worst),ok=worst<=.200001;
        return {ok,note:ok?text("三つとも同時にリングに入りました。台は西へ @0 m、南へ @1 m 動き、二組の運動量をそれぞれ打ち消しました。",n(-target[2][0],3),n(-target[2][1],3)):
          text(error[l]>0?"@0 は円周より外に @1 m。他も外なら半径を広げ、一つだけなら中心をそちらへ移します。":
          "@0 は円周より内に @1 m。同時に撮るには、まず三本の点線を同じ長さにします。",tips[l],n(worst,3))};
      }
    };
  });

  register("ballistic-pendulum","同じ高さなら損失も同じ？",
    "質量が違い、同じ高さに上がる二つの粘土を探します。毎回 0.2 J でおもりにくっつきます。付着で失う分と上昇に使う分を分けます。",c=>{
    const rows=pair(c.rows,(a,b)=>a.x!==b.x&&a.ys[0]===b.ys[0]);
    if(!rows)return {need:"200 g より軽い粘土と重い粘土を試し、上昇する高さが等しい二つを測ります。"};
    const E=rows.map(r=>(r.x+200)*9.8*r.ys[0]/1e5),X=l=>138+54*l,Y=k=>60+k*111;
    const action=["上の配分","下の配分"];
    return {
      keys:rows.map(r=>r.k),
      ask:"各列 6 枚で計 0.2 J。押した所までが左から上昇分、残りが付着で失われる分です。最後の 1 枚を押すと戻ります。",
      hint:"上昇するのは粘土とおもりの両方です。合計の kg に 9.8 と高さの m を掛け、何枚分か考えます。",
      axes:action.map(label=>axis(label,6,3,i=>i+"/6 · "+n(i/30,4)+" J")),
      grips:()=>[0,1].flatMap(k=>seq(5,l=>handle([k],X(l),Y(k),a=>{
        a[k]=a[k]===l+1?l:l+1;return a;
      },k?gold:mint,{tap:true,radius:27,mark:false,name:action[k]}))),
      draw(a,t){
        for(const [k,r] of rows.entries()){
          const y=Y(k),col=k?gold:mint;
          W(62,y-13,r.x+" g",col,18);W(62,y+17,"+200 g",dim,17);
          W(202,y-40,r.ys[0]+" cm",ink,17);
          W(379,y-40,a[k]+" / 6",col,17);
          for(let l=0;l<6;l++){
            const x=X(l),kept=l<a[k],b=kept?col:dim;
            R(x-23,y-25,46,50,kept?steel:bg,b,5);
            if(kept)A(x,y+12,x,y-3-12*t,b,3);
            else P(seq(8,i=>[x-14+3.5*i,y+6*sin(i*PI/2)]),b,2);
          }
        }
        L(23,116,457,116,dim,1);
      },
      live:a=>text("上昇に使うのは上 @0 J、下 @1 J。失うのは順に @2、@3 J です。",...a.map(i=>n(i/30,4)),...a.map(i=>n((6-i)/30,4))),
      judge(a){
        const k=a.findIndex((i,l)=>abs(i/30-E[l])>.0001);
        if(k<0)return {ok:true,note:text("同じ @0 cm 上がっても、合計質量が大きい方は位置エネルギーが大きく、付着時の損失が小さくなります。",rows[0].ys[0])};
        return {ok:false,note:text("粘土 @0 g のとき、このエネルギーに対応する高さは @1 cm。おもりの 200 g も入れて比べます。",rows[k].x,n(a[k]*1e5/(30*9.8*(rows[k].x+200)),3))};
      }
    };
  });

  register("center-of-mass","つり合う二本をつないで折る",
    "5 m を中心に対称で 4 m 以上離れた支点を二つ測ります。おもりはそのまま、左端どうしをつなぎ、上から全体をつります。",c=>{
    const rows=pair(c.rows,(a,b)=>abs(a.ys[0]+b.ys[0]-10)<.001&&b.ys[0]-a.ys[0]>=4);
    if(!rows)return {need:"5 m からそれぞれ 2 m 以上離れた軽い組と重い組で、支点位置の和を 10 m にします。"};
    const [A0,B0]=rows.map(r=>r.x+3),[a,b]=rows.map(r=>r.ys[0]);
    const X=236,Y=206,r=176,hinge=arc(90,X,Y,r,0,-180),hook=line(30,X,Y,X,Y-.75*r);
    const q=i=>deg(2*i),centre=i=>[(a*A0+b*B0*cos(q(i)))/(A0+B0),b*B0*sin(q(i))/(A0+B0)];
    return {
      keys:rows.map(r=>r.k),
      ask:"真上から見た図です。軽い方は右向きに固定し、重い方を回して固定します。中央線上のフックと全体の重心の距離を 0.15 m 以内にします。",
      hint:"各組の二つのおもりをそれぞれ測った支点に集めて考えます。まず左右のモーメントを打ち消し、質量で重み付けして縦の位置を求めます。",
      axes:[scale("二本の角度",90,21,i=>i*2,"°"),scale("支点からフックまで",30,0,j=>j/4," m")],
      grips:()=>[rail(0,hinge,gold),rail(1,hook,blue)],
      draw([i,j],t){
        P(hinge,steel,2);ticks(hinge,5,15,5);P(hook,dim,3);ticks(hook,2,4,5);
        for(const [k,w] of rows.entries()){
          const p=k?hinge[i]:hinge[0],f=w.ys[0]/10,col=k?gold:mint;
          L(X,Y,...p,col,6);C(...p,11,steel,col);
          C(X+(p[0]-X)*f,Y+(p[1]-Y)*f,6,bg,col,2);
        }
        C(X,Y,10,bg,ink,2);C(...hook[j],13,"none",blue,2);
        W(75,22,2*i+"°",gold,20);W(402,22,j/4+" m",blue,19);
        W(125,225,B0+" kg",gold,17);W(355,225,A0+" kg",mint,17);
        if(t<1){
          const [u,v]=centre(i);
          L(...hook[j],X+u*r/10,Y-v*r/10,ink,1.8,true);
        }
      },
      live:([i,j])=>text("重い方 @0 kg を @1° まで回し、軽い方 @2 kg は右向きです。つる位置は連結点から図の上へ @3 m です。",B0,2*i,A0,j/4),
      judge([i,j]){
        const [x,y]=centre(i),d=hypot(x,y-j/4),ok=d<=.15;
        return {ok,note:text(ok?"フックと全体の重心の間は @0 m。二つの支点は対称でも、重い方ほど重心に強く効きます。":"フックと全体の重心の間は @0 m。左端の 3 kg は各組に一つずつあるので、支点の単純平均にはなりません。",n(d,3))};
      }
    };
  });

  register("force-time-profile","二つのパッドで一枚の板を押す",
    "三角波と台形波を一つずつ測ります。同じ側から一枚の板を押すとき、二つが同時に最大になると板は耐えられるでしょうか。",c=>{
    const rows=pair(c.rows,(a,b)=>(a.x===1||a.x===3)&&b.x===2);
    if(!rows)return {need:"平らな部分が時間の半分のパッドと、先のとがったパッドを測ります。"};
    const [a,b]=rows,half=a.x===1?.3:.5,limit=max(a.ys[0],b.ys[0])+[10,25,40][c.variant];
    const p=(i,u)=>a.ys[0]*max(0,1-abs(u+i*.02)/half);
    const q=(i,u)=>b.ys[0]*clamp((.4-abs(u-i*.02))/.2,0,1);
    const knots=i=>[-i*.02-half,-i*.02,-i*.02+half,i*.02-.4,i*.02-.2,i*.02+.2,i*.02+.4].sort((x,y)=>x-y);
    const peak=i=>max(...knots(i).map(u=>p(i,u)+q(i,u)));
    const X=u=>240+205*u,Y=f=>196-1.05*f;
    const feet=[seq(25,i=>[X(-i*.02-half),196]),seq(25,i=>[X(i*.02+.4),196])];
    return {
      keys:rows.map(r=>r.k),
      ask:text("左右いずれかの端を動かして二つをずらします。常に合力が @0 N 以下になる最小の中心間隔を探します。",limit),
      hint:"二つの力は同じ時刻で足します。三角形の頂点が台形のどこに重なるか、次に平らな部分の左端を見ます。",
      axes:[scale("二波の中心の時間差",25,0,i=>i*.04," s")],
      grips:()=>[rail(0,feet[0],mint),rail(0,feet[1],gold)],
      draw([i],t){
        L(26,196,452,196,dim,2);ticks(line(40,35,196,445,196),2,10,5);
        const times=knots(i);
        for(const [fn,b] of [[p,mint],[q,gold]])P(times.map(u=>[X(u),Y(fn(i,u))]),b,3);
        P(times.map(u=>[X(u),Y(p(i,u)+q(i,u))]),ink,2.7);
        L(22,Y(limit),458,Y(limit),red,2,true);
        if(t<1)L(X(t*2-1),35,X(t*2-1),196,dim,1.6);
        W(73,19,a.ys[0]+" N",mint,17);W(238,19,"Σ ≤ "+limit+" N",red,18);
        W(398,19,b.ys[0]+" N",gold,17);W(236,222,"Δt = "+n(i*.04)+" s",ink,18);
      },
      live:([i])=>text("中心の差は @0 秒。緑は三角形、黄は台形、白は同じ時刻の和です。",n(i*.04)),
      judge([i]){
        const F=peak(i),ok=F<=limit+1e-6&&i>0&&peak(i-1)>limit+1e-6;
        return {ok,note:text(ok?"最大の合力は @0 N。もう一目盛り近づけると上限を超えます。ずらしても力積の和は変わりません。":F>limit?
          "最大の合力は @0 N。一つずつなら収まっても、重なると上限を超えます。":
          "最大の合力は @0 N。もう一目盛り近づけ、どの角が先に上限に触れるか見ます。",n(F,2))};
      }
    };
  });

  register("rocket-equation","燃料を二つの槽に分ける",
    "速度の増加が初めて 2.5 km/s に届く設定と一つ前を測ります。燃料が多い方を使い、同じ向きに二回に分けて噴射します。",c=>{
    const rows=pair(c.rows,(a,b)=>a.i+1===b.i&&a.ys[0]<2.5&&b.ys[0]>=2.5);
    if(!rows)return {need:"速度の増加が 2.5 km/s 未満の設定と、次で到達する隣の設定を測ります。"};
    const [a,b]=rows,gap=b.ys[0]-a.ys[0],gain=i=>-2*Math.log(1-(i+1)/100);
    const delta=i=>b.ys[0]-2*gain(i),best=min(...seq(b.x-2,i=>abs(gap-delta(i))));
    const rim=arc(b.x-2,133,121,91,-86.4,-90+3.6*(b.x-1));
    return {
      keys:rows.map(r=>r.k),
      ask:"仕切りを回し、後半の増速が前半を上回るようにします。その差を二回の測定の差に最も近づけます。一周が初めの全質量です。",
      hint:"二段の増速の和は全燃料を使う場合の値です。前半で軽くなるので、後半も元の質量から始めることはできません。",
      axes:[scale("前半分の初期質量比",b.x-2,35,i=>i+1,"%")],
      grips:()=>[rail(0,rim,gold)],
      draw([i],t){
        const x=133,y=121;
        C(x,y,104,steel,dim);
        for(const [u,v,col] of [[0,i+1,mint],[i+1,b.x,gold],[b.x,100,dim]]){
          const path=arc(v-u,x,y,76,u*3.6-90,v*3.6-90);
          P([[x,y],...path,[x,y]],steel,2,col,true);
        }
        C(x,y,41,bg,ink);ticks(rim,1,5,5);
        L(x,y,...rim[i],bg,6);L(x,y,...rim[i],ink,2);
        if(t<1){const q=deg(3.6*b.x*t-90);C(x+58*cos(q),y+58*sin(q),5,ink);}
        W(349,46,"Ⅰ   "+(i+1)+" %",mint,20);
        W(349,96,"Ⅱ   "+(b.x-i-1)+" %",gold,20);
        W(349,147,"乾燥質量"+"  "+(100-b.x)+" %",dim,18);
        W(349,199,"Δv = "+n(gap,3)+" km/s",ink,18);
      },
      live:([i])=>text("前の槽 @0％、後ろの槽 @1％、乾燥質量 @2％。後半開始時は初期質量の @3％ です。",i+1,b.x-i-1,100-b.x,99-i),
      judge([i]){
        const ok=abs(delta(i)-gap)<=best+1e-8;
        return {ok,note:text(ok?"増速は順に @0、@1 km/s。後半は船が軽く、少ない燃料でも大きく増速できます。":"増速は順に @0、@1 km/s。後半から前半を引き、二回の測定の差と比べます。",n(gain(i),3),n(b.ys[0]-gain(i),3))};
      }
    };
  });

  kit.inquiry.revise("rocket-equation","1 秒後に並んで飛ぶ",
    "静止した探査船が 2 機あり、初期質量は各 100 kg です。速度増分が 2.5 km/s 未満の A と、それ以上の B を測ります。B は逆噴射用に燃料を残します。",c=>{
    const rows=pair(c.rows,(a,b)=>a.ys[0]<2.5&&b.ys[0]>=2.5);
    if(!rows)return {need:"燃料の割合を変え、速度増分が 2.5 km/s 未満と 2.5 km/s 以上の記録を 1 回ずつ取ります。"};
    const [a,b]=rows,dry=100-b.x;
    const X=i=>430-7*i,Y=j=>207-4*j;
    // In the frame moving with A, splitting B's original burn costs the
    // withheld increment once during flight, and twice after the reversal.
    function run([i,j]){
      const back=2000*Math.log((dry+j/2)/dry);
      const gain=(b.ys[0]-a.ys[0])*1000-back;
      return {gain,position:gain-50*i,velocity:gain-back};
    }
    function ship(x,y,color){
      P([[x-14,y-5],[x-5,y-12],[x+10,y-8],[x+21,y],[x+10,y+8],[x-5,y+12],[x-14,y+5]],color,2,steel,true);
      L(x-15,y-6,x-15,y+6,ink,3);
    }
    return {
      keys:rows.map(r=>r.k),
      ask:"同時に発進し、A は全燃料を使います。B を動かして初期位置を決め、仕切りで残した燃料を 1 秒後の逆噴射に使い切ります。噴射は瞬間的とし、進行方向の位置差を 25 m 以内、速度差を 50 m/s 以内にします。",
      hint:"B の逆噴射直前の質量は乾燥質量と残した燃料の和です。逆噴射による減速は 2 km/s に噴射前後の質量比の自然対数を掛けた値です。発進時の速度増分も試験よりその分だけ小さくなります。",
      axes:[scale("B の初期の遅れ",40,0,i=>50*i," m"),scale("逆噴射用の燃料",44,0,j=>j/2," kg")],
      grips:()=>[rail(0,line(40,X(0),76,X(40),76),gold),rail(1,line(44,53,Y(0),53,Y(44)),blue)],
      draw(s,t){
        const [i,j]=s,{gain,velocity}=run(s);
        W(53,14,j/2+" kg",blue,18);
        R(25,29,56,180,bg,dim,6);
        R(28,Y(j),50,207-Y(j),blue,"none",1);
        for(let k=0;k<=44;k++)L(25,Y(k),k%4?31:38,Y(k),k<j?bg:dim,k%4?1:1.7);
        L(20,Y(j),86,Y(j),ink,3.5);
        L(53,210,53,216,steel,5);
        P([[46,216],[60,216],[67,229],[39,229]],dim,2,steel,true);
        W(267,25,"A   "+a.ys[0]+" km/s",mint,18);
        L(430,11,430,99,dim,1.4,true);ship(430,25,mint);
        L(X(0),76,X(40),76,steel,4);
        for(let k=0;k<=40;k++)L(X(k),65,X(k),k%5?60:54,dim,1.4);
        ship(X(i),76,gold);
        W(286,110,"B   "+(-50*i)+" m",gold,19);
        // Relative flight lane, 40 px per km. At cutoff, draw the new
        // velocity, without advancing the position by an extra time step.
        R(105,130,362,105,bg,steel,8);
        const start=290-2*i,x=start+gain*t*.04;
        W(290,148,"A",mint,18);W(414,148,n(t,2)+" s",dim,17);
        L(290,161,290,207,mint,1.5,true);
        L(128,185,449,185,steel,2);
        for(let k=-3;k<=3;k++)L(290+40*k,179,290+40*k,191,dim,1.4);
        L(start,185,x,185,gold,3);
        const v=t>=1?velocity:gain;
        if(abs(v)>=1)A(x,185,x+Math.sign(v)*min(27,8+abs(v)/30),185,ink,2.4);
        C(x,185,6,gold,ink,1.4);
        W(172,217,"−3 km",dim,17);W(290,217,"0",mint,17);W(410,217,"+3 km",dim,17);
      },
      live([i,j]){
        return text("B は @0 m 後方から発進し、@1 kg を消費。逆噴射前は @2 kg、乾燥質量は @3 kg。下図は A から見た B の位置で、矢印は相対速度の向きです。",50*i,b.x-j/2,dry+j/2,dry);
      },
      judge(s){
        const {position,velocity}=run(s),near=abs(position)<=25,matched=abs(velocity)<=50;
        const reading=text("逆噴射後の B − A は、位置の差 @0 m、速度の差 @1 m/s。",n(position,2),n(velocity,2));
        const why=!matched?"初期位置で変わるのは位置だけです。逆噴射用の燃料を増やすと、発進時と最後の速度はそれぞれどう変わりますか。":
          !near?"最後の速度は近づきました。逆噴射までの 1 秒で B が A に追い付く距離は、どの間隔を埋める必要がありますか。":
            "B は飛行中に距離を縮め、逆噴射で速度差を縮めました。編隊飛行の練習で、まだドッキングはできません。";
        return {ok:near&&matched,note:reading+why};
      }
    };
  });

  register("multistage-rocket","二段目で真北へ",
    "二つの異なる記録から一段目と二段目を取ります。一段目は東、二段目は向きを変えられます。船の速度を真北に向けるにはノズルをどこに向けますか。",c=>{
    const first=r=>(r.ys[0]-r.ys[1])/2,last=r=>(r.ys[0]+r.ys[1])/2;
    const rows=pair(c.rows,(a,b)=>a.x!==b.x&&a.z!==b.z&&last(b)>first(a)+.2);
    if(!rows)return {need:"両段の質量比を変えます。和と差から各段を分け、ある回の二段目が他の回の一段目を 0.2 km/s より大きく上回る組を探します。"};
    const [a,b]=rows,u=first(a),v=last(b),drift=i=>u-v*cos(deg(i*2));
    const rim=arc(45,87,66,143,0,90),best=min(...seq(44,i=>abs(drift(i+1))));
    return {
      keys:rows.map(r=>r.k),
      ask:text("一段目は質量比 @0、二段目は @1。噴出口を東から南へ回します。北向きの速度を正に保ち、東西のずれを最小にします。",a.x,b.z),
      hint:"合計から段間の差を引き半分にすると一段目の増速です。もう一枚では和から二段目を求めます。噴射方向と増速方向は逆です。",
      axes:[scale("東から南への噴射角",45,0,i=>2*i,"°")],
      grips:()=>[rail(0,rim,gold)],
      draw([i],t){
        const q=deg(2*i),x=cos(q),y=sin(q);
        const nozzle=(d,w)=>[87+d*x-w*y,66+d*y+w*x];
        P(rim,steel,4);ticks(rim,1,5,5);
        L(87,66,...rim[i],dim,1.5,true);
        P([nozzle(-43,0),nozzle(-25,13),nozzle(7,13),nozzle(7,-13),nozzle(-25,-13)],ink,1.5,steel,true);
        P([nozzle(7,6),nozzle(32,13),nozzle(32,-13),nozzle(7,-6)],gold,2,steel,true);
        for(const h of [-5,0,5])L(...nozzle(36,h),...nozzle(51+23*t,h*1.5),gold,2);
        W(201,212,2*i+"°",gold,19);
        const X=346,Y=185,s=38;
        L(249,Y,451,Y,dim,1.5);L(X,40,X,197,dim,1.5);
        A(X,Y,X+s*u,Y,blue,3);
        A(X+s*u,Y,X+s*drift(i),Y-s*v*y,mint,3);
        C(X+s*drift(i),Y-s*v*y,5,ink);
        W(X,23,"N",ink,18);W(457,167,"E",ink,18);
        W(350,216,"Ⅰ → Ⅱ",dim,19);
      },
      live:([i])=>text("ノズルは東から南へ @0°。二段目はその逆に加速し、一段目の東向き速度も残っています。",2*i),
      judge([i]){
        const dx=drift(i),ok=i>0&&abs(dx)<=best+1e-8;
        return {ok,note:text(ok?"東成分 @0 km/s、北成分 @1 km/s。切り離しても一段目の速度は消えません。":"東成分 @0 km/s、北成分 @1 km/s。東が負なら西へ押し過ぎなので、噴射を南に寄せます。",n(dx,3),n(v*sin(deg(2*i)),3))};
      }
    };
  });

  register("water-rocket","推力計の代わりに天びんで検証",
    "同じ模型エンジンで、浮く場合と浮かない場合の隣り合う質量を測ります。エンジンを等腕天びんの左皿に固定したらどう分銅を配りますか。",c=>{
    const rows=pair(c.rows,(a,b)=>a.i+1===b.i&&a.ys[0]===1&&b.ys[0]===0);
    if(!rows)return {need:"質量を増やし、最後に浮く設定とその次の設定を測ります。"};
    const [a,b]=rows,possible=c.zs.filter(F=>F>a.x*9.8&&F<=b.x*9.8);
    if(possible.length!==1)return {need:"重さの差を小さくして推力の範囲を絞ります。"};
    const blocks=[1,3,9,27],pos=["左皿","棚","右皿"];
    const X=[85,225,365],Y=i=>63+i*42;
    const load=(a,j)=>blocks.reduce((s,w,k)=>s+(a[k]===j?w:0),0);
    return {
      keys:rows.map(r=>r.k),
      ask:"エンジンの自重は差し引き済みです。四つの分銅を左右の皿か棚に移し、左皿の上向きの推力とつり合わせます。",
      hint:"浮くには推力が重力より大きい必要があります。等しければ台に残ります。二つの記録に合う推力を皿の重さの差とつり合わせます。",
      axes:blocks.map(f=>choice(f+" N",pos,1)),
      grips:()=>blocks.map((w,k)=>rail(k,X.map(x=>[x,Y(k)]),k%2?mint:gold)),
      draw(a,t){
        const offset=sin(PI*t)*clamp(load(a,0)-load(a,2)-possible[0],-8,8);
        L(85,25+offset,365,25-offset,ink,4);
        P([[213,13],[225,25],[237,13]],gold,3);
        for(let j=0;j<3;j++){
          const x=X[j];
          if(j===1)R(x-35,38,70,173,steel,dim,4);
          else{
            for(const d of [-1,1])P([[x,25+(1-j)*offset],[x+d*33,42],[x+d*33,208]],dim,1.6);
            L(x-33,208,x+33,208,ink,4);
          }
          for(let k=0;k<4;k++)L(x-24,Y(k),x+24,Y(k),dim,1.2);
        }
        A(31,185,31,73,mint,4);W(27,49,"F",mint,19);
        for(const [k,w] of blocks.entries()){
          const x=X[a[k]],y=Y(k),b=k%2?mint:gold;
          R(x-25,y-14,50,28,steel,b,4);
          W(439,y,w+" N",b,17);
        }
        W(85,224,load(a,0)+" N",ink,17);W(365,224,load(a,2)+" N",ink,17);
      },
      live:a=>text("左皿 @0 N、右皿 @1 N。分銅による左側の下向きの差は @2 N です。",load(a,0),load(a,2),load(a,0)-load(a,2)),
      judge(v){
        const F=load(v,0)-load(v,2),ok=F===possible[0];
        if(!c.zs.includes(F))return {ok:false,note:text("差は @0 N で、候補の推力にはありません。左皿を押し上げるとき、どちらを重くしますか。",F)};
        return {ok,note:text(ok?"分銅の差 @0 N なら @1 kg は浮き、@2 kg は浮きません。":"差は @0 N。@1 kg は浮き、@2 kg は浮かない二つの記録と比べます。",F,a.x,b.x)};
      }
    };
  });

  register("crumple-zone","二つの半分を写す",
    "同じ質量の車で停止時間を変え、等加速度で減速させます。時間が半分のときと運動エネルギーを半分吸収したとき、どこまでつぶれますか。",c=>{
    const rows=pair(c.rows,(a,b)=>a.x===b.x&&a.z<b.z);
    if(!rows)return {need:"車の質量を保ち停止時間を変え、力と停止距離を二回測ります。"};
    const E=rows[0].x*14**2/2000,depth=(r,time)=>time ? .75*r.ys[1]:E/(2*r.ys[0]);
    const X=i=>51+5.4*i,Y=j=>197-5.4*j;
    const face=["横が時間半分","横がエネルギー半分"];
    return {
      keys:rows.map(r=>r.k),
      ask:"停止時間の短い方は横、長い方は縦です。右の印で条件を入れ替え、十字を動かして二つの深さを 0.1 m 単位で記録します。",
      hint:"停止時間の半分で速さは半分です。運動エネルギーはどれだけ残りますか。一定の抵抗で吸収するエネルギーはつぶれる深さに比例します。",
      axes:[scale("横の深さ",28,0,i=>i/10," m"),scale("縦の深さ",28,0,j=>j/10," m"),choice("印の向き",face)],
      grips:a=>[xy(a,0,1,28,28,51,197,5.4,-5.4),handle([2],353,119,v=>{v[2]=1-v[2];return v;},gold,{tap:true})],
      draw([i,j,d],t){
        for(let k=0;k<=28;k+=2){L(X(k),Y(0),X(k),Y(28),steel,1);L(X(0),Y(k),X(28),Y(k),steel,1);}
        L(51,211,X(rows[0].ys[1]*10),211,mint,7);L(37,197,37,Y(rows[1].ys[1]*10),blue,7);
        ticks(line(28,51,211,X(28),211),1,5,6);ticks(line(28,37,197,37,Y(28)),1,5,6);
        L(X(i),Y(j),X(i),222,mint,2.5);L(X(i),Y(j),24,Y(j),blue,2.5);
        R(268,85,170,68,steel,gold,9);
        A(315,128,315,100,gold,2);A(391,100,391,128,gold,2);
        for(const [k,r] of rows.entries()){
          const y=k?185:31,col=k?blue:mint;
          W(349,y,(k?"↑ ":"→ ")+r.z+" s  ·  "+(d===k?"t/2":"E/2"),col,18);
          W(349,y+27,(k?j:i)/10+" m",col,19);
        }
        if(t<1)C(X(i*t),Y(j*t),4,ink);
      },
      live:([i,j,d])=>text("横 @0 m、縦 @1 m。@2、他方はもう一つの条件を使います。",i/10,j/10,face[d]),
      judge([i,j,d]){
        const k=rows.findIndex((r,k)=>abs(depth(r,k===d)-[i,j][k]/10)>.0505);
        if(k<0)return {ok:true,note:"時間半分では運動エネルギーの 4 分の 3 を吸収済みです。エネルギー半分の時点では停止距離の半分だけ進みます。"};
        return {ok:false,note:text("@0 秒の試験でここまでに約 @1 kJ を吸収します。元の @2 kJ と比べ、時間半分とエネルギー半分を区別します。",rows[k].z,n([i,j][k]*rows[k].ys[0]/10),n(E))};
      }
    };
  });

  register("skateboard-push","相手が替わると画角はどう変わる？",
    "目標の離れる速さを測り、力を加える時間は変えずに相手を替えます。押し始めから 2 秒後の二人がちょうど入る画角を探します。",c=>{
    const rows=pair(c.rows,(a,b)=>a.ys[0]===c.target&&a.x===b.x&&a.z!==b.z);
    if(!rows)return {need:text("まず離れる速さ @0 m/s を測り、同じ時間だけ押して別の質量の相手でも測ります。",c.target)};
    const [a,b]=rows,factor=2-a.x/2,before=factor*a.ys[0],after=factor*b.ys[0],delta=(after-before)/2;
    const X=i=>240+4.4*(i-15),zoom=(i,k)=>line(30,X(i),144-43*k,X(i)+132*k,144-43*k);
    return {
      keys:rows.map(r=>r.k),
      ask:"甲は左、相手は右へ同じ点から出発します。中央で旧画角からの移動を 0.2 m 単位に、対角で新しい幅を 0.4 m 単位に合わせます。",
      hint:"相手を替えても甲の運動は同じ。押す間の平均の離れる速さは終値の半分、その後は一定です。間隔の差の半分が中心のずれです。",
      axes:[scale("中心の右への移動",30,15,i=>(i-15)/5," m"),scale("新しい画角の幅",30,0,j=>j*.4," m")],
      grips:([i])=>[rail(0,line(30,X(0),144,X(30),144)),rail(1,zoom(i,1),gold),rail(1,zoom(i,-1),gold)],
      draw([i,j],t){
        const x=X(i),w=j*4.4,lo=240-11*before,hi=480-lo;
        L(34,70,446,70,steel,3);R(lo,27,hi-lo,44,"none",dim,3);
        cart(lo,65,mint,24);cart(hi,65,blue,24);
        W(240,15,n(before)+" m",dim,17);
        L(lo,71,lo,193,mint,1.8,true);L(hi,71,hi,193,dim,1.5,true);
        R(x-w,101,w*2,86,"none",gold,3);L(x-w,144,x+w,144,gold,1.5,true);
        L(x,112,x,176,dim,2);L(240,72,240,92,dim,2);
        if(t<1){cart(lo,165,mint,24);cart(hi+44*delta*t,165,blue,24);}
        W(110,218,"Δx = "+n((i-15)/5)+" m",mint,18);
        W(368,218,n(j*.4)+" m",gold,18);
      },
      live:([i,j])=>text("中心は元から右 @0 m、幅 @1 m、左端は甲から右 @2 m。負なら左です。",n((i-15)/5),n(j*.4),n((i-15)/5-j*.2+before/2)),
      judge([i,j]){
        const ok=abs((i-15)/5-delta)<=.10001&&abs(j*.4-after)<=.20001;
        return {ok,note:text(ok?"間隔は @0 m から @1 m に変わります。甲の位置は同じなので、画面の中心は間隔の差の半分だけ動きます。":"前の幅 @0 m に対し設定は @1 m。替わるのは右端だけです。新しい間隔から中心を確かめます。",n(before),ok?n(after):n(j*.4))};
      }
    };
  });
})(window.ProbeLab);
