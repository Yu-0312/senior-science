/* Measured evidence, wave and thermal lab 2. Each setup uses only the public notebook. */
(function(kit){
  "use strict";
  const {L,A,C,R,P,W,S,wave,mint,gold,blue,red,violet,ink,dim,steel,bg}=kit.art.tools;
  const {register,axis,choice,rail,pad,handle,line}=kit.inquiry;
  const {pi,tau,deg,clamp,round,num,pts,mix,polar,arc,scale,diamond,near,duo,triple,keys,unit,reading,verdict,mark,stroke}=kit.inquiryWave;

  register("calorimetry-mixing","2つの水浴を混ぜ直す",
    "目標より低い平衡温度と高い平衡温度を記録しよう。元の湯と水に戻さず、この2つから 500 g を作る。",c=>{
    const rows=duo(c,(a,b)=>(reading(a)-c.target)*(reading(b)-c.target)<0);
    if(!rows)return {need:"目標より低いものと高いものを1つずつ作ろう。目標と同じ温度は含めない。"};
    rows.sort((a,b)=>reading(a)-reading(b));
    const [a,b]=rows.map(reading),temp=i=>mix(a,b,i/100);
    const live=([i])=>"#"+rows[0].n+" "+(500-5*i)+" g · #"+rows[1].n+" "+5*i+" g";
    const path=pts(100,(_,u)=>polar(240,160,120,pi*(1+u)));
    return {
      keys:keys(rows),
      ask:"流量の等しい2本の管で、左の水、次に右の水を流す。切替弁で時間を分け、目標に最も近づけよう。目標 "+unit(c.target,"°C")+"。",
      hint:"1目盛りで 5 g 移る。目標に近い水を多めにし、受け取る熱と放つ熱をそろえよう。",
      axes:[axis("右の給水時間の割合",100,0,i=>i+"%")],
      grips:()=>[rail(0,path,gold)],
      draw([i],t){
        P(path,dim,4);
        for(let j=0;j<=100;j+=5)C(...path[j],2.5,ink);
        L(240,160,...path[i],gold,6);C(240,160,10,steel,gold);
        W(240,18,unit(c.target,"°C"),ink,19);
        for(const [j,r] of rows.entries()){
          const x=73+334*j,h=101*(j?i:100-i)/100,col=j?red:blue;
          R(x-37,54,74,101,bg,dim,3);R(x-34,155-h,68,h,j?"#723934":"#244863",col,2);
          W(x,31,unit(reading(r),"°C"),col,18);
          W(x,178,(j?5*i:500-5*i)+" g",col,18);
          P([[x+37*(j?-1:1),139],[240+58*(j?1:-1),139],[240+58*(j?1:-1),169]],col,4);
        }
        P([[144,165],[144,218],[336,218],[336,165]],ink,3);
        R(147,216-43*t,186,43*t,"#435069","none",2);
        L(147+186*(1-i/100),172,147+186*(1-i/100),216,ink,1.5,true);
        W(240,195,"500 g",ink,20);
      },
      live,
      judge([i]){
        const d=temp(i)-c.target,ok=Math.abs(d)<=(b-a)*.005+1e-8;
        return verdict(ok,unit(temp(i),"°C",2),ok?"熱の収支が合い、目標に最も近い配分になった。":d>0?"混合後の温度が高い。温かい方の給水時間を短くしよう。":"混合後の温度が低い。温かい水が足りない。");
      }
    };
  });

  register("u-tube-manometer","あふれた水はどこへ",
    "まだあふれない記録と、管の口を超える記録を測ろう。右の水面は 35 mm までしか上がらない。左はどこまで下がるかな。",c=>{
    const rows=duo(c,(a,b)=>(reading(a)-35)*(reading(b)-35)<0);
    if(!rows)return {need:"必要な上昇量が 35 mm より大きい場合と小さい場合を測ろう。"};
    rows.sort((a,b)=>reading(a)-reading(b));
    const [a,b]=rows,drop=(reading(a)*b.x/a.x+reading(b))-35,h=i=>35+i/4;
    const live=([i])=>"↓ "+unit(h(i),"mm")+" · V = "+unit(Math.max(0,h(i)-35),"mL");
    return {
      keys:keys(rows),
      ask:"左の拡大目盛りを動かし、高い方の圧力差で水面が何 mm 下がるか示そう。両腕の断面積は 10 cm²。あふれる量にも注目しよう。",
      hint:"あふれる前、両面の差は片方の上昇量の2倍。あふれた後も高さの差は圧力差で決まるが、右側の高さは固定だ。",
      axes:[axis("左の下降量",48,0,i=>unit(h(i),"mm"))],
      grips:()=>[rail(0,line(48,87,38,87,218),gold)],
      draw([i],t){
        const y=38+3.75*i,z=97+2*h(i);
        scale(62,38,62,218,48,4,-9);
        for(let v=35;v<=47;v+=2)W(32,38+15*(v-35),v,dim,17);
        W(64,19,"mm",ink,18);
        L(87,y,158,z,gold,1.7,true);
        const path=[[181,38],[181,211],[288,211],[288,27]];
        P(path,ink,36);P(path,bg,30);
        P([[181,z],[181,211],[288,211],[288,27]],blue,27);
        L(160,z,202,z,gold,3);L(140,97,332,97,dim,1.7,true);
        L(272,27,311,27,mint,3);
        L(226,167,244,167,dim,1.3);
        W(202,19,b.x+" Pa",ink,18);
        P([[368,68],[368,181],[449,181],[449,68]],ink,2.4);
        if(h(i)>35){
          const water=(h(i)-35)*6*t;
          R(370,179-water,77,water,"#205679","none",1);
          P([[305,27],[410,27],[410,59]],blue,2.5);
        }
        W(408,207,unit(Math.max(0,h(i)-35),"mL"),blue,18);
      },
      live,
      judge([i]){
        const d=h(i)-drop,ok=Math.abs(d)<=.13;
        return verdict(ok,live([i]),ok?"左が右より余分に動いた分が、あふれた水の量に対応する。":d<0?"水面の差が足りない。右はもう上がらないので左で補おう。":"落差が大きい。全体の差から右の上昇量を引こう。");
      }
    };
  });

  register("metal-specific-heat","氷を溶かす天びん",
    "水量を変えて平衡温度を2回測ろう。1回目の金属の水分を拭き、熱を失わない模型で 0°C の氷に置く。何 g 溶けるかな。",c=>{
    const rows=duo(c);if(!rows)return {need:"水量を変えてもう一度測ろう。金属は毎回 90°C から始める。"};
    const temp=reading(rows[0]);
    const capacity=rows.reduce((s,r)=>s+4.2*r.x*(reading(r)-20)/(90-reading(r)),0)/2;
    const weights=[2,4,6],grams=a=>weights.reduce((s,w,i)=>s+a[i]*w,0)+a[3]/20;
    const live=a=>"m = "+unit(grams(a),"g")+" · "+"鎖 "+unit(a[3]/20,"g")+" · Q = "+unit(334*grams(a),"J",1);
    const X=i=>62+97*i,Y=n=>39+4*n;
    return {
      keys:keys(rows),
      ask:"おもりはタップで載せ外しし、鎖を引き下げよう。融けた水の質量を 0.05 g 以内で予測する。氷 1 g に 334 J、鎖1節は 0.05 g。",
      hint:"水の吸熱を金属の温度低下で割ると金属全体の熱容量だ。2回分を平均し、1回目の平衡温度から氷点まで冷やそう。",
      axes:[...weights.map(w=>choice(w+" g",["外す","載せる"])),axis("右皿の鎖の節数",40,4,i=>unit(i/20,"g"))],
      grips:()=>[...weights.map((w,i)=>handle([i],X(i),189,a=>{a[i]=1-a[i];return a;},gold,{tap:true,mark:false,radius:34,name:w+" g"})),
        rail(3,line(40,438,Y(0),438,Y(40)),gold)],
      draw(a,t){
        const n=a[3];
        W(85,21,unit(temp,"°C"),gold,18);
        W(243,21,unit(grams(a),"g"),gold,19);
        R(30,37,110,39,"#295575",blue,6);
        for(let k=0;k<5;k++)R(36+k*20,59,16,14,"#7199b1",ink,3);
        R(71,37,28,24,steel,gold,3);
        L(85,76,85,99,blue,2);
        C(85,78+t*25,4,blue);
        P([[37,92],[37,118],[133,118],[133,92]],ink,2.4);
        R(38,113,94,4,blue);
        L(35,123,313,123,dim,5);
        P([[157,151],[173,125],[189,151]],dim,2,steel,true);
        L(210,118,312,118,ink,2.5);
        for(const [i,w] of weights.entries()){
          const x=X(i);
          R(x-37,163,74,63,a[i]?"#4c4430":steel,a[i]?gold:dim,8);
          R(x-14,186-w*1.7,28,10+w*1.7,a[i]?bg:dim,a[i]?dim:ink,2);
          if(a[i])R(221+23*i,104-w*2,19,14+w*2,"#624829",gold,2);
          W(x,211,w+" g",ink,17);
        }
        P([[287,111],[287,56],[351,56]],steel,4);
        L(342,58,342,151,steel,6);L(326,151,358,151,dim,3);
        C(326,56,14,bg,dim,2);
        for(let i=0;i<11;i++)C(287,60+4.4*i,2.4,steel,gold,1);
        for(let k=0;k<n;k++)C(286+k%6*4,114-4*Math.floor(k/6),2.2,steel,gold,1);
        scale(405,Y(0),405,Y(40),40,5,-8);
        for(let k=0;k<=40;k+=10)W(378,Y(k),k/20,ink,17);
        for(let k=0;k<n;k++)C(438,Y(k),2.5,steel,gold,1);
        W(406,222,"g",dim,17);
      },
      live,
      judge(a){
        const d=grams(a)-capacity*temp/334,ok=near(d,0,.05);
        return verdict(ok,live(a),ok?"水温変化から求めた熱容量で、溶ける氷の量も予測できた。":d<0?"金属が放つ熱はまだ多い。氷はもっと溶ける。":"見積もりが大きい。最初の 90°C からもう一度数えていないかな。");
      }
    };
  });

  register("heat-conduction","銅枠に冷却クリップを付ける",
    "熱伝導率 400 の棒の長さは一定で、もう一方の棒を変えて伝熱量を2回測る。400 の棒を同じ断面で長方形に曲げて周りを断熱した。左下を熱するとき、冷却クリップはどこに付けよう。",c=>{
    const rows=duo(c,(a,b)=>a.x===b.x);
    if(!rows)return {need:"400 の棒の長さは変えず、熱伝導率 100 の棒の長さを変えて測ろう。"};
    const scalePower=rows.reduce((s,r)=>s+reading(r)*(r.x+4*r.z),0)/2;
    const point=l=>{
      if(l<=80)return [35,199-2*l];
      if(l<=220)return [35+2*(l-80),39];
      if(l<=300)return [315,39+2*(l-220)];
      return [315-2*(l-300),199];
    };
    const length=i=>5*(i+3),branches=i=>[length(i),440-length(i)];
    const power=i=>branches(i).reduce((s,L)=>s+scalePower/L,0);
    const miss=i=>Math.abs(power(i)-c.target),best=Math.min(...pts(82,miss));
    const live=([i])=>"↻ "+unit(length(i),"cm")+" · ↺ "+unit(440-length(i),"cm");
    return {
      keys:keys(rows),
      ask:"枠に沿って冷却クリップを 5 cm 刻みで動かそう。両側からクリップへ同時に熱が伝わる。温度差は 80 K のまま、合計を次の値に最も近づけよう。"+unit(c.target,"W")+"。",
      hint:"遅い棒 1 cm は速い棒 4 cm 分。測った熱流率に換算した長さを掛けて、枠の各経路の長さで割る。最後に両方の熱流率を足そう。",
      axes:[axis("時計回りの長さ",82,41,i=>unit(length(i),"cm"))],
      grips:()=>[rail(0,pts(82,i=>point(length(i))),gold)],
      draw([i],t){
        const d=length(i);
        P(pts(88,n=>point(5*n)),steel,16);
        P(pts(i+3,k=>point(5*k)),mint,6);
        P(pts(85-i,k=>point(440-5*k)),blue,6);
        for(let j=1;j<88;j++)C(...point(5*j),j%4?1.4:2.6,ink);
        for(const [k,v] of branches(i).entries()){
          const col=k?blue:mint,y=k?129:80,dist=t*v;
          C(...point(k?440-dist:dist),5,col,ink,1.3);
          W(408,y,k?"↺":"↻",col,22);W(408,y+23,unit(v,"cm"),col,18);
        }
        const [x,y]=point(d);
        R(x-11,y-11,22,22,bg,gold,4);R(25,189,20,20,red,ink,4);
        W(175,114,"ΔT = 80 K",dim,18);
        W(175,143,unit(c.target,"W")+" ?",gold,20);
        W(175,16,"140 cm",ink,17);
        W(407,38,"80 cm ↕",ink,17);
      },
      live,
      judge([i]){
        const ok=near(miss(i),best,1e-8);
        return verdict(ok,"Φ ≈ "+unit(power(i),"W",3),ok?"2つの経路の伝熱量を足すと目標に合う。長い方と短い方を交換しても同じだ。":power(i)>c.target?"熱源に近い側が短すぎて熱が伝わりすぎる。2つの長さの差を小さくしよう。":"2つの長さが近すぎる。クリップを熱源に近づけて一方を短くしよう。");
      }
    };
  });

  register("newton-cooling","お茶を別の部屋へ",
    "5分以上離れた2回の記録を取ろう。早い方の時点で 15°C の部屋に移す。カップと冷え方の係数は同じとする。",c=>{
    const rows=duo(c,(a,b)=>Math.abs(a.x-b.x)>=5);
    if(!rows)return {need:"測定値の差が小さくなりすぎないよう、5分以上空けて測ろう。"};
    const [a,b]=rows.sort((u,v)=>u.x-v.x);
    const ratio=((reading(b)-22)/(reading(a)-22))**(5/(b.x-a.x));
    const T=i=>20+i/2,X=d=>23+7.45*d,expected=15+(reading(a)-15)*ratio;
    const live=([i])=>a.x+" min → "+(a.x+5)+" min · "+unit(T(i),"°C",1);
    return {
      keys:keys(rows),
      ask:"下の温度計の液柱を動かし、部屋を移ってからさらに5分後の温度を予測しよう。0.5度刻みで選ぶ。",
      hint:"5分で温度差がどれくらい残るかな。元の記録は 22°C を引いて比べ、移動後は新しい室温を基準にしよう。",
      axes:[axis("5分後の温度",90,87,i=>unit(T(i),"°C",1))],
      grips:()=>[rail(0,line(90,X(5),174,X(50),174),gold)],
      draw([i],t){
        for(const [j,r] of rows.entries()){
          const y=42+54*j,col=j?blue:mint;
          R(X(0),y,X(reading(r)-22)-X(0),11,j?"#365579":"#31635e",col,2);
          W(56,y-20,"22°C",dim,17);
          W(212,y-20,r.x+" min",ink,18);
          W(382,y-20,unit(reading(r),"°C"),col,18);
        }
        L(X(0),39,X(0),173,ink,1.4,true);
        W(56,140,"15°C",dim,17);
        W(212,140,a.x+" + 5 min",ink,18);
        W(382,140,unit(T(i),"°C",1),gold,19);
        R(X(0),166,X(54)-X(0),16,bg,dim,8);
        const x=X(T(i)-15);
        R(X(0),169,x-X(0),10,"#cc6048","none",4);C(X(0),174,11,red,ink,1.5);
        L(x,158,x,190,gold,2.8);
        scale(X(0),190,X(50),190,100,10,7);
        for(let q=15;q<=65;q+=5)W(X(q-15),217,q,dim,17);
        W(447,218,"°C",ink,17);
        const u=X((T(i)-15)*t);
        L(u,156,u,163,gold,1.5);
      },
      live,
      judge([i]){
        const d=T(i)-expected,ok=Math.abs(d)<=.26;
        return verdict(ok,live([i]),ok?"同じ時間で温度差は同じ割合だけ残る。新しい基準は 15°C だ。":d<0?"冷たく見積もりすぎた。割合で減るのは室温を超えた部分だけだ。":"高く見積もりすぎた。前の室温のまま計算していないかな。");
      }
    };
  });

  register("four-stroke-engine","仕事の記録紙を補う",
    "回転数を変えて2回測ろう。2回目の回転数で1回目の平均出力を保つには、仕事のパルスをどう変えるかな。",c=>{
    const rows=duo(c,(a,b)=>a.x!==b.x);if(!rows)return {need:"回転数を替えて試運転し、異なる間隔を比べよう。"};
    const [a,b]=rows,cycles=i=>4+i,J=j=>30+10*j,f=i=>cycles(i)/.4;
    const X=i=>63+350/cycles(i),Y=j=>205-.375*J(j);
    const sites=pts(6,i=>pts(45,j=>[X(i),Y(j),i,j])).flat();
    const live=([i,j])=>cycles(i)+" × "+unit(J(j),"J")+" / 0.40 s";
    return {
      keys:keys(rows),
      ask:"最初の山を横に動かして間隔を、縦に動かして1回の仕事を変える。0.40秒に2回目の頻度で1回目の出力を保とう。10 J 刻み。",
      hint:"2回転で1回仕事をする。0.40秒の回数を求め、その間の全エネルギーを各回に分けよう。",
      axes:[axis("仕事の回数",6,0,i=>cycles(i)+" / 0.40 s"),axis("1回の正味の仕事",45,0,j=>unit(J(j),"J"))],
      grips:()=>[pad(0,1,sites,gold)],
      draw([i,j],t){
        const n=cycles(i),d=350/n,y=Y(j);
        for(let k=0;k<=4;k++)L(63+87.5*k,36,63+87.5*k,205,steel,1,true);
        for(const v of [30,130,230,330,430]){
          const yy=Y((v-30)/10);
          W(34,yy,v,dim,17);L(60,yy,441,yy,steel,1.15,true);
        }
        for(let k=1;k<=n;k++){
          const x=63+k*d,c=k<=n*t?mint:dim;
          L(x-d/2,202,x-d/2,193,blue,2);
          L(x,202,x,y,c,3);C(x,y,4,c);
        }
        L(63,205,413,205,ink,2);W(428,217,"0.4 s",dim,18);
        W(65,19,"J",gold,18);W(238,19,unit(reading(a),"kW",3),ink,19);
      },
      live,
      judge([i,j]){
        const rate=f(i),match=near(rate,b.ys[1],.001),ok=match&&near(J(j),reading(a)*1000/rate,5.001);
        return verdict(ok,live([i,j]),ok?"仕事の回数と1回のエネルギーの積で元の出力を保てた。":!match?"間隔を2回目に合わせよう。毎分回転数を120で割る。":J(j)*rate>1000*reading(a)?"1回の仕事が大きすぎて山が高い。":"1回の仕事が足りない。kW を W に直そう。");
      }
    };
  });

  register("brownian-diffusion","2粒子の相対変位",
    "独立で平均変位がどちらもゼロの2つの映像を測ろう。片方の粒子を追うカメラでは、もう一方の相対変位はどれくらい広がるかな。",c=>{
    const rows=duo(c);if(!rows)return {need:"もう1本の映像で水平方向の RMS を測ろう。"};
    const sigma=rows.map(reading),width=i=>i/10,X=x=>240+37.5*x;
    // Six equiprobable schematic positions have mean 0 and RMS 1.
    const q=Math.sqrt(.56),sample=[-1.2,-1,-q,q,1,1.2];
    const live=([i])=>"σₓ = "+unit(width(i),"μm");
    return {
      keys:keys(rows),
      ask:"下の窓を中心から広げ、水平変位の差の二乗平均平方根に合わせよう。1目盛りは 0.1 μm。",
      hint:"独立で平均ゼロの変位を引くと、交差項の平均はゼロ。2つの RMS をそれぞれ2乗し、和の平方根を取ろう。",
      axes:[axis("窓の半幅",50,10,i=>unit(width(i),"μm"))],
      grips:()=>[rail(0,line(50,240,158,X(5),158),gold)],
      draw([i],t){
        const d=width(i)*37.5;
        L(240,19,240,198,dim,1.4,true);
        for(let j=0;j<2;j++){
          const y=32+42*j,col=j?blue:mint;
          L(43,y,437,y,steel,1);
          for(const x of sample)C(X(x*sigma[j]),y,4.5,col);
          W(35,y,"#"+rows[j].n,col,17);
        }
        R(240-d,107,2*d,79,"#233d52",gold,3);
        for(const [n,u] of sample.entries())for(const v of sample){
          const dx=u*sigma[0]-t*v*sigma[1];C(X(dx),115+n*12,3.6,ink);
        }
        scale(X(-5),197,X(5),197,20,2,6);
        for(let x=-4;x<=4;x+=2)W(X(x),219,x,dim,17);
        W(445,218,"μm",ink,17);
      },
      live,
      judge([i]){
        const diff=width(i)-Math.hypot(...sigma),ok=Math.abs(diff)<=.0501;
        return verdict(ok,live([i]),ok?"両方の揺らぎが相対変位のばらつきを増やす。":diff<0?"窓が狭い。差を取っても2群のばらつきは打ち消されない。":"窓が広すぎる。二乗平均平方根は最遠の2点間の距離ではない。");
      }
    };
  });

  register("wave-types","結び目の次の瞬間",
    "山か谷の周辺で隣り合う3点を測り、左右を同じ高さにしよう。2区間を直線とみなし、左右の張力は各 100 N。",
    c=>{
    const rows=triple(c,(a,b,d)=>a.i+1===b.i&&b.i+1===d.i&&reading(a)===reading(d)&&reading(a)!==reading(b));
    if(!rows)return {need:"最高点か最低点と、その左右 0.5 m の位置を測ろう。"};
    const [a,b,d]=rows,dh=(reading(a)-reading(b))/100;
    const force=200*dh/Math.hypot(b.x-a.x,dh),fx=i=>(i-5)/2,fy=j=>(j-10)/2;
    const points=pts(10,i=>pts(20,j=>[334+20*fx(i),122-17*fy(j),i,j])).flat();
    const live=([i,j])=>"Fₓ = "+unit(fx(i),"N")+" · Fᵧ = "+unit(fy(j),"N");
    return {
      keys:keys(rows),
      ask:"右の矢印で中央の結び目の合力を描こう。右と上が正、0.5 N 刻み。左は高さを拡大した図。",
      hint:"張力は糸に沿って左右に引く。水平距離は m、高さは cm なので、単位を合わせて成分を求めよう。",
      axes:[axis("水平の合力",10,7,i=>unit(fx(i),"N")),axis("鉛直の合力",20,11,j=>unit(fy(j),"N"))],
      grips:()=>[pad(0,1,points,gold)],
      draw([i,j],t){
        const x=118,y=119-23*reading(b),k=2300*dh;
        L(22,119,218,119,dim,1.4,true);
        for(const s of [-1,1]){
          const end=[x+88*s,y-k];
          L(x,y,...end,blue,3);
          A(x,y,x+62*s*t,y-k*.7*t,mint,2.7);C(...end,5,ink);
        }
        C(x,y,6,gold);W(117,22,"T = 100 N",mint,17);
        W(119,213,"Δx = 0.5 m",dim,18);
        scale(284,207,284,37,20,2,6);scale(284,122,384,122,10,2,6);
        L(334,37,334,207,steel,1.5,true);
        for(const q of [-5,0,5])W(416,122-q*17,q+" N",dim,17);
        A(334,122,334+20*fx(i),122-17*fy(j),gold,3);
      },
      live,
      judge([i,j]){
        const ok=fx(i)===0&&near(fy(j),force,.251);
        return verdict(ok,live([i,j]),ok?"水平成分は打ち消し合い、2つの鉛直成分が結び目を元へ引く。":fx(i)!==0?"左右は同じ高さなので水平成分は打ち消し合う。":fy(j)*force<=0?"両隣は中央の点の上と下のどちらにあるかな。":"鉛直成分は2本分だ。実際の高低差を区間の長さで割ろう。");
      }
    };
  });

  register("superposition","2本目の振動ベクトルをつなぐ",
    "2本目の振幅を固定し、位相差を変えて合成振幅を測ろう。2つの長さでベクトル図を校正する。",c=>{
    const rows=duo(c,(a,b)=>a.x===b.x);
    if(!rows)return {need:"2本目の振幅を固定し、位相差だけを変えて測ろう。"};
    const [a,b]=rows;
    const A1=+((reading(a)**2-reading(b)**2)/(2*a.x*(Math.cos(a.z*deg)-Math.cos(b.z*deg)))).toFixed(1);
    const amp=i=>(i+1)/2,X=x=>96+21*x,Y=y=>183-21*y;
    const point=(i,j)=>[X(A1+amp(i)*Math.cos(j*pi/6)),Y(amp(i)*Math.sin(j*pi/6))];
    const sites=pts(15,i=>pts(6,j=>[...point(i,j),i,j])).flat();
    const live=([i,j])=>"A₂ = "+unit(amp(i),"mm")+" · φ = "+j*30+"°";
    return {
      keys:keys(rows),
      ask:"最初の矢印の先から2本目を引き出そう。長さは 0.5 mm、角度は30度刻み。合成振幅の目標は "+unit(c.target,"mm")+"。",
      hint:"始点から最後の矢印の先までの直線距離を見よう。逆向きに近いほど打ち消し合う。",
      axes:[axis("2本目の振幅",15,7,i=>unit(amp(i),"mm")),axis("2つの振動の角度",6,4,j=>30*j+"°")],
      grips:()=>[pad(0,1,sites,gold)],
      draw([i,j],t){
        const pt=point(i,j),u=X(A1),v=Y(0);
        scale(X(-2),200,X(12),200,14,1,6);
        for(let d=0;d<=12;d+=3)W(X(d),219,d,ink,17);
        W(392,217,"mm",dim,18);
        for(const [x,y] of sites)C(x,y,2.3,steel);
        for(const [k,r] of rows.entries()){
          const angle=r.z*deg;
          L(X(0),v,X(A1+r.x*Math.cos(angle)),Y(r.x*Math.sin(angle)),k?dim:blue,1.4,true);
          W(411,69+k*42,unit(reading(r),"mm",3),k?dim:blue,17);
        }
        A(X(0),v,u,v,blue,4);A(u,v,...pt,gold,3.5);
        L(X(0),v,mix(X(0),pt[0],t),mix(v,pt[1],t),mint,1.8,true);
        C(X(0),v,4,mint);
        W(407,26,unit(c.target,"mm"),gold,20);
      },
      live,
      judge(a){
        const [x,y]=point(...a),out=Math.hypot(x-X(0),y-Y(0))/21,ok=near(out,c.target,.001);
        return verdict(ok,"A ≈ "+unit(out,"mm",3),ok?"始点から終点の距離が目標と一致した。振幅は合成ベクトルの長さだ。":out<c.target?"合成した長さが短い。2本の向きを近づけよう。":"合成した長さが長い。もう少し打ち消せないか試そう。");
      }
    };
  });

  register("standing-wave","反転スタンプで定常波を描く",
    "写真を2枚測って波の速さを求めよう。新しい弦に、裏返すたびに腹を1つずつつなげて描く型を作る。",c=>{
    const rows=duo(c);if(!rows)return {need:"長さと節の数が異なる写真をもう1枚測ろう。"};
    const lengths=[120,80,150,100],N=[3,1,5,2],speed=rows.reduce((s,r)=>s+2*lengths[r.x]*reading(r)/N[r.x],0)/2;
    const f=reading(rows[0]),count=[4,3,5][c.variant],length=speed*count/(2*f);
    const span=i=>15+i,X=h=>44+4*h;
    const live=([i])=>"λ/2 = "+unit(span(i),"cm")+" · "+count+" × "+span(i)+" cm";
    return {
      keys:keys(rows),
      ask:"型の右端を引き、反転しながら "+count+"個の腹を連ねよう。新しい弦の長さは "+unit(length,"cm")+"。1件目の音の高さを保とう。",
      hint:"固定端も節だ。隣り合う節の距離は半波長で、波の速さは節の間隔と振動数の積の2倍だ。",
      axes:[axis("腹1つの型の幅",80,3,i=>unit(span(i),"cm"))],
      grips:()=>[rail(0,line(80,X(15),72,X(95),72),gold)],
      draw([i],t){
        const D=span(i),x=X(D),n=length/D;
        scale(X(0),79,X(95),79,19,2,7);
        for(let k=0;k<=80;k+=20)W(X(k),102,k,dim,17);
        W(436,101,"cm",dim,18);
        P(pts(42,(_,u)=>[X(u*D),72-38*Math.sin(pi*u)]),gold,4);
        L(44,72,x,72,dim,1.5);
        W(396,22,unit(f,"Hz"),ink,18);
        const u=Math.max(.001,Math.min(1,count*t/n));
        L(44,166,424,166,steel,2,true);
        P(pts(120,(_,s)=>[44+380*s*u,166-27*Math.sin(pi*n*s*u)]),mint,2.8);
        for(let j=0;j<=count&&j<=n;j++)C(44+380*j/n,166,4,blue);
        for(const end of [44,424])L(end,130,end,200,ink,4);
        W(234,217,unit(length,"cm"),ink,18);
      },
      live,
      judge([i]){
        const d=span(i)*count-length,ok=near(d,0,.1);
        return verdict(ok,live([i]),ok?"反転ごとに半波長を描き、両端が節になった。":d<0?"右端まで届かない。型が短く、音が高くなる。":"指定した腹の数を描く前に右端に達した。");
      }
    };
  });

  register("doppler","音源を止めてマイクを動かす",
    "高さの違う2音で路上の音を測ろう。今度はスピーカーを固定し、マイクが円軌道を時計回りに 40 m/s で進む。どの瞬間に2つの記録を最もよく再現できるかな。",c=>{
    const rows=duo(c);if(!rows)return {need:"出す音の周波数を変え、マイクの値をもう1つ記録しよう。"};
    // The source is two radii left of the orbit centre. Positive radial
    // speed is toward the source. In screen coordinates +angle is clockwise.
    const a=i=>5*i*deg,at=i=>polar(303,120,87,a(i));
    const toward=i=>80*Math.sin(a(i))/Math.sqrt(5+4*Math.cos(a(i)));
    const wanted=rows.map(r=>340*(reading(r)/r.x-1));
    const error=i=>Math.max(...wanted.map(u=>Math.abs(toward(i)-u)));
    const best=Math.min(...pts(71,error));
    const live=([i])=>5*i+"° · "+"音源へ "+unit(toward(i),"m/s",2);
    return {
      keys:keys(rows),
      ask:"軌道上でマイクを動かし、2音の受信と発信の周波数比を最もよく再現する位置を選ぼう。金の矢印は速度、白は音源へ向かう成分だ。",
      hint:"音源が固定なら、音源に向かう速度成分を u として、聞こえる周波数は元の (340+u)/340 倍。元の車速とは少し違う。",
      axes:[axis("軌道上の時計回りの角度",71,0,i=>5*i+"°")],
      grips:()=>[rail(0,pts(71,at),gold)],
      draw([i],t){
        const [x,y]=at(i),r=Math.hypot(129-x,120-y),u=toward(i);
        C(303,120,87,"none",dim,2);
        for(let j=0;j<72;j+=3)L(...polar(303,120,85,a(j)),...polar(303,120,j%9?89:94,a(j)),dim,1.5);
        C(303,120,4,steel,ink,1.6);L(303,120,x,y,steel,2);
        L(129,120,x,y,blue,1.8,true);C(mix(129,x,t),mix(120,y,t),3.5,blue);
        R(95,106,19,28,steel,mint,3);
        P([[114,112],[129,103],[129,137],[114,128]],mint,1.7,"#226057",true);
        for(const rad of [17,31,45])arc(129,120,rad,-.56,.56,mint,1.7,18);
        const [vx,vy]=polar(x,y,47,a(i)+pi/2);
        const px=x+47*(129-x)*u/(40*r),py=y+47*(120-y)*u/(40*r);
        L(px,py,vx,vy,dim,1.6,true);
        A(x,y,vx,vy,gold,3.2);
        if(Math.abs(u)>2)A(x,y,px,py,ink,2.5);
        for(const [k,b] of rows.entries()){
          const h=k?179:23;
          W(98,h,b.x+" Hz →",dim,17);
          W(98,h+27,b.values[0]+" Hz",blue,19);
        }
        W(433,57,5*i+"°",gold,17);
        W(422,213,unit(u,"m/s"),ink,17);
      },
      live,
      judge([i]){
        const ok=near(error(i),best,1e-8),u=toward(i);
        return verdict(ok,rows.map(r=>num(r.x*(1+u/340),2)).join(" / ")+" Hz",ok?"円運動でも、音源に近づくか遠ざかる成分だけが聞こえる周波数を変える。":u<wanted[0]?"周波数比が小さい。音源に向かう白い矢印の成分を増やそう。":"周波数比が大きすぎる。速さは同じまま、接線の向きを変えよう。");
      }
    };
  });

  register("beats","うなりの差をコンパスで測る",
    "うなりが聞こえる設定を2つ測ろう。うなりが消えた記録は使わず、基準音叉の振動数を見つける。",c=>{
    const rows=duo(c,(a,b)=>reading(a)>0&&reading(b)>0);
    if(!rows)return {need:"どちらもうなりがゼロでない記録を取ろう。音の高さを変え、差の変化を見よう。"};
    const f=i=>420+i*.5,X=v=>41+10*(v-420);
    const live=([i])=>"f = "+unit(f(i),"Hz")+" · |Δf| = "+rows.map(r=>num(Math.abs(f(i)-r.x))).join(" / ")+" Hz";
    return {
      keys:keys(rows),
      ask:"中央の基準音叉を動かし、2つの弧の幅をそれぞれ毎秒のうなりの数に合わせよう。",
      hint:"うなりでわかるのは距離だけ。基準の音は既知の音より高くも低くもなれる。両方に合う場所はどこかな。",
      axes:[axis("基準音叉の位置",80,68,i=>unit(f(i),"Hz"))],
      grips:()=>[rail(0,line(80,X(420),109,X(460),109),gold)],
      draw([i],t){
        const x=X(f(i));
        scale(41,109,441,109,40,5,8);
        for(const [j,r] of rows.entries()){
          const sign=j?1:-1,z=X(r.x),y=109+sign*13,col=j?mint:blue;
          P(pts(44,(_,u)=>[mix(z,x,u),y+sign*52*Math.sin(pi*u)]),col,2.5);
          C(z,y,5,col);
          for(let k=0;k<reading(r);k++)C(61+k*9,109+sign*81,2.8,k<reading(r)*t?col:steel);
          W(220,109+sign*81,r.x+" Hz · "+reading(r)+" Hz",col,18);
        }
        P([[x-9,75],[x-9,103],[x,111],[x+9,103],[x+9,75]],gold,4);
        L(x,110,x,142,gold,4);
        W(380,219,unit(f(i),"Hz"),gold,19);
      },
      live,
      judge([i]){
        const bad=rows.find(r=>!near(Math.abs(f(i)-r.x),reading(r),.001)),ok=!bad;
        return verdict(ok,live([i]),ok?"ゼロでない2つのうなりから基準音を特定できた。":unit(bad.x,"Hz")+" · "+(Math.abs(f(i)-bad.x)>reading(bad)?"2音が離れすぎて、実測よりうなりが速い。":"この間隔では足りず、実測よりうなりが遅い。"));
      }
    };
  });

  register("resonance-tube","開管と閉管を同じ音に",
    "両端開管と片端閉管を1本ずつ測ろう。同じ空気の変位の図で、同じ音になる管の端を見つけよう。",c=>{
    const rows=duo(c,(a,b)=>(a.x<3)!==(b.x<3));
    if(!rows)return {need:"両端開管と片端閉管を1つずつ測ろう。長さは同じでなくてもよい。"};
    const Ls=[40,60,80,25,40,50],speed=rows.reduce((s,r)=>s+(r.x<3?2:4)*Ls[r.x]*reading(r),0)/2;
    const f=reading(rows[0]),lambda=speed/f,X=l=>28+2.5*l,Y=l=>17+3.75*l,open=i=>2*(i+1),closed=j=>54-j;
    const live=([i,j])=>"L₁ = "+unit(open(i),"cm")+" · L₂ = "+unit(closed(j),"cm");
    return {
      keys:keys(rows),
      ask:"横管は左端、縦管は上端が開く。右の開口と 55 cm の管の下から押すピストンを動かし、どちらの基本振動数も最初の値に合わせよう。目標は "+unit(f,"Hz")+"。",
      hint:"図は空気の変位。開口は腹、ふたは節だ。それぞれの条件に合う最短の正の長さを探そう。",
      axes:[axis("両端開管",53,7,i=>unit(open(i),"cm")),axis("底から押し込む長さ",53,45,i=>unit(i+1,"cm"))],
      grips:()=>[rail(0,line(53,X(2),103,X(108),103),mint),rail(1,line(53,374,Y(54),374,Y(1)),gold)],
      draw([i,j],t){
        const a=open(i),b=closed(j),dx=X(a),dy=Y(b);
        for(const s of [-1,1]){
          L(X(0),103+38*s,dx,103+38*s,mint,3);
          L(dx,103+38*s,dx+7,103+41*s,mint,4);
          P(pts(72,(_,u)=>[X(108*u),103+s*29*Math.cos(216*pi*u/lambda)]),s>0?blue:steel,2.3);
          L(374+32*s,Y(0),374+32*s,Y(55),ink,2.6);
          P(pts(60,(_,u)=>[374+s*23*Math.cos(110*pi*u/lambda),Y(55*u)]),s>0?blue:steel,2.3);
        }
        R(347,dy,54,Y(55)-dy,"#253949","none",1);
        L(374,dy,374,Y(55),dim,7);
        L(342,dy,406,dy,gold,6);
        L(X(0),103,X(108),103,dim,1,true);
        C(dx,103+29*Math.cos(t*tau)*Math.cos(a*tau/lambda),4,ink);
        C(374+23*Math.cos(t*tau)*Math.cos(b*tau/lambda),dy,4,ink);
        scale(X(0),158,X(108),158,54,5,6);
        for(let n=0;n<=100;n+=20)W(X(n),181,n,dim,17);
        scale(418,Y(0),418,Y(55),55,5,-8);
        for(let n=0;n<=50;n+=10)W(448,Y(n)+1,n,dim,17);
        W(155,25,unit(f,"Hz"),ink,19);
        W(87,215,"↔ "+unit(a,"cm"),mint,17);
        W(235,215,"↕ "+unit(b,"cm"),gold,17);
      },
      live,
      judge([i,j]){
        const a=near(2*open(i),lambda,.51),b=near(4*closed(j),lambda,.51);
        return verdict(a&&b,live([i,j]),a&&b?"開管は半波長、閉管は4分の1波長で同じ音になる。":!a?"横管の開口は隣り合う変位の腹に置こう。":"縦管のピストンは空気が動かない最初の場所に置こう。");
      }
    };
  });

  register("reflection-boundary","反射パルスをつなぐ",
    "2枚で異なる高さの反射波を測ろう。1枚目の戻り波をそのまま2枚目に送る。2枚目から新しい波は出さない。",c=>{
    const N=[2,2,3,2,3],rows=duo(c);
    if(!rows)return {need:"別の板でも反射波を測り、高さと向きを区別しよう。"};
    const [a,b]=rows,answer=reading(a)*Math.sign(reading(b)),n=N[a.x]+N[b.x];
    const X=i=>55+52*i,Y=j=>119-(j-6)*12;
    const sites=pts(7,i=>pts(12,j=>[X(i),Y(j),i,j])).flat();
    const live=([i,j])=>"t = "+unit(i/10,"s")+" · y = "+unit(j-6,"cm");
    return {
      keys:keys(rows),
      ask:"F または O の1区間は反射と次の地点までで 0.1 s。最後のパルスを正しい時刻と符号付きの高さに動かそう。",
      hint:"固定端 F で反転し、自由端 O では反転しない。2枚目のラベルの高さで上書きしないようにしよう。",
      axes:[axis("反射波の到着時刻",7,2,i=>unit(i/10,"s")),axis("パルスの高さ",12,6,j=>unit(j-6,"cm"))],
      grips:()=>[pad(0,1,sites,gold)],
      draw([i,j],t){
        for(let d=0;d<=7;d++){
          const x=X(d);L(x,43,x,194,steel,1.3,true);
          W(x,216,num(d/10,1),dim,17);
        }
        for(const n of [0,3,6,9,12]){
          W(25,Y(n),n-6,dim,17);L(46,Y(n),444,Y(n),n===6?dim:steel,1.6);
        }
        W(28,20,"cm",ink,17);W(458,216,"s",ink,17);
        const x=X(i);
        P([[x-24,119],[x,Y(j)],[x+24,119]],gold,3.2);
        const paths=["FF","OF","FOO","OO","FOF"];
        const route=paths[a.x]+paths[b.x];
        for(let k=0;k<n;k++){
          const x=96+k*52,col=k<N[a.x]?blue:mint;
          R(x-17,10,34,24,steel,k<n*t?col:"none",4);
          W(x,22,route[k],col,18);
        }
      },
      live,
      judge([i,j]){
        const ok=i===n&&j-6===answer;
        return verdict(ok,live([i,j]),ok?"全反射回数で時間が、固定端での反射回数で向きが決まる。":i!==n?"2枚の反射をすべて数えて時間を求めよう。":Math.abs(j-6)!==Math.abs(answer)?"途中に損失はない。高さの絶対値は1件目と同じだ。":"山と谷が逆だ。2枚目で何回反転するかな。");
      }
    };
  });

  register("sound-intensity","2つのステージで交互に音を出す",
    "芝生でスピーカーの台数を変えて2回測ろう。2組を 9 m 離れたステージに置き、片方ずつ音を出す。どちらの音も 65 dB で聞こえる席はどこかな。",c=>{
    const rows=duo(c,(a,b)=>a.x!==b.x);
    if(!rows)return {need:"スピーカーの台数を変えて測ろう。距離は自由に選べる。"};
    const X=i=>100+15*(i/4-4),Y=j=>208-15*(1+j/4),dist=([i,j],k)=>Math.hypot(i/4-4-9*k,1+j/4);
    const levels=a=>rows.map((r,k)=>reading(r)+20*Math.log10(r.z/dist(a,k)));
    const live=a=>"A "+unit(dist(a,0),"m")+" · B "+unit(dist(a,1),"m");
    return {
      keys:keys(rows),
      ask:"金色の席を動かし、片方ずつ鳴らしてどちらも 65 ± 0.3 dB にしよう。線分はステージまでの距離、破線の弧の上では同じ音圧レベルだ。",
      hint:"同じステージなら 6 dB 高いと約2倍遠くまで届く。測定距離に 10 の（元の音圧レベル−65）/20 乗を掛け、2つの円の交点を探そう。",
      axes:[axis("A からの横位置",68,34,i=>unit(i/4-4,"m")),axis("ステージの線からの距離",46,2,j=>unit(1+j/4,"m"))],
      grips:([i,j])=>[handle([0,1],X(i),Y(j),(_,[x,y],[u,v])=>[round(i+(x-u)/3.75,68),round(j+(v-y)/3.75,46)],gold)],
      draw(a,t){
        const x=X(a[0]),y=Y(a[1]);
        for(let i=0;i<=68;i+=4)L(X(i),Y(0),X(i),Y(46),steel,1,true);
        for(let j=0;j<=46;j+=4)L(X(0),Y(j),X(68),Y(j),steel,1,true);
        L(28,208,306,208,dim,2);W(168,224,"9 m",ink,17);
        for(const [k,r] of rows.entries()){
          const z=100+k*135,c=k?blue:mint,d=dist(a,k),h=k?135:29;
          L(z,208,x,y,c,2.5);
          const theta=Math.atan2(y-208,x-z);
          for(let n=-24;n<24;n+=2){
            const q=polar(z,208,15*d,theta+n*.025),p=polar(z,208,15*d,theta+(n+1)*.025);
            if([p,q].every(([u,v])=>u>14&&u<314&&v>11&&v<201))L(...p,...q,c,2);
          }
          if((t<.5?0:1)===k){
            const p=clamp(2*t-k);C(mix(z,x,p),mix(208,y,p),4,c);
          }
          for(let i=0;i<r.x;i++)R(z+10*(i-(r.x-1)/2)-4,201,8,12,steel,c,1);
          W(z,224,k?"B":"A",c,17);
          W(395,h,(k?"B × ":"A × ")+r.x,c,19);
          W(395,h+26,unit(r.z,"m")+" · "+unit(reading(r),"dB"),ink,17);
          W(395,h+57,"↔ "+unit(d,"m"),c,19);
        }
        L(330,109,460,109,dim,1.7);
      },
      live,
      judge(a){
        const db=levels(a),k=db.findIndex(v=>Math.abs(v-65)>.3+1e-9),ok=k<0;
        return verdict(ok,db.map(v=>unit(v,"dB")).join(" / "),ok?"2つの等音線が席で交わる。台数の多いステージほど席から遠い。":(k?"B · ":"A · ")+(db[k]>65?"音が強い。このステージから席をもっと離そう。":"音が弱い。このステージにもう少し近づこう。"));
      }
    };
  });

  register("air-column-resonance","次の共鳴で空気はどちらへ",
    "同じ音叉で振幅が最大となる2つの長さを測ろう。水面を固定して、同じ位相での変位の図に、その次の共鳴の管口を置こう。",c=>{
    const rows=duo(c,(a,b)=>reading(a)===1&&reading(b)===1);
    if(!rows)return {need:"管口がちょうど変位の腹になる長さを2つ探そう。惜しいときは水位を1段変えて比べよう。"};
    const [a,b]=rows.map(r=>r.x).sort((a,b)=>a-b),half=b-a;
    const X=l=>51+2.5*l,len=i=>80+2.5*i,y=j=>j?79:157;
    const signs=["水面へ","水面から離れる"];
    const sites=pts(30,i=>pts(1,j=>[X(len(i)),y(j),i,j])).flat();
    const live=([i,j])=>"L = "+unit(len(i),"cm")+" · "+signs[j];
    return {
      keys:keys(rows),
      ask:"水面に最も近い腹は外側にずれている。延長した管口を次の腹に置こう。上は外側、下は水面側への変位を表す。",
      hint:"上下は管の形ではなく、管に沿う変位を表す。隣り合う腹は半波長離れ、同じ時刻には逆向きにずれる。",
      axes:[axis("水面から管口",30,5,i=>unit(len(i),"cm")),choice("空気の変位",signs)],
      grips:()=>[pad(0,1,sites,gold)],
      draw([i,j],t){
        const x=X(len(i)),dir=j?1:-1;
        R(22,64,29,108,steel,blue,2);
        for(let k=0;k<6;k++)L(25,76+16*k,47,76+16*k,blue,2);
        for(const s of [-1,1]){
          const v=118+54*s;
          L(51,v,X(b),v,dim,4);L(X(b),v,x,v,gold,3);
          L(x,v,x+8,v+4*s,gold,3);
          L(X(80),118+39*s,X(155),118+39*s,dim,1.5,true);
        }
        L(51,118,X(155),118,dim,1.5);
        P(pts(80,(_,u)=>[X(b*u),118-39*Math.sin(pi*b*u/half)]),mint,3);
        for(const [k,l] of [a,b].entries()){
          const h=k?-1:1;
          C(X(l),118-39*h,4,mint);
          A(X(l)-16*h,42,X(l)+16*h,42,mint,3);
          W(X(l),20,unit(l,"cm"),mint,17);
        }
        const q=Math.max(x,332);
        L(q,46,x,62,gold,1.4,true);
        A(q-18*dir,42,q+18*dir,42,gold,3);W(q,20,unit(len(i),"cm"),gold,17);
        L(x,118,x,118-39*dir*t,gold,2.4);
        scale(X(0),190,X(155),190,31,5,7);
        for(let k=0;k<=150;k+=25)W(X(k),215,k,dim,17);
        W(458,215,"cm",ink,17);
      },
      live,
      judge([i,j]){
        const right=near(len(i),b+half,.01),ok=right&&j===1;
        return verdict(ok,live([i,j]),ok?"腹を1つ進むたびに向きが反転し、2つ進むと最初の向きに戻る。":!right?"測った2つの腹の間隔をそのままもう1つつないでみよう。":"管口は腹だが、左隣の腹と同じ向きにはずれない。");
      }
    };
  });

  register("string-wave-speed","つなぎ目の先の波の山",
    "張力を保ち、線密度を変えて2つの波の速さを測る。順につないだ長い弦に A から上向きのパルスを送る。山がつなぎ目を通ったあと、透過波と反射波はどこにあるかな。",c=>{
    const rows=duo(c,(a,b)=>a.z===b.z&&a.x!==b.x);
    if(!rows)return {need:"同じ張力のまま線密度の異なる弦で測ろう。"};
    const [v,w]=rows.map(reading),H=c.target/50;
    const dist=i=>5+i,gain=j=>.3+.05*j,X=x=>140+5*x,Y=a=>151-76*a;
    const live=([i,j])=>"透過波の距離 "+unit(dist(i),"cm")+" · "+"透過波の高さ "+unit(H*gain(j),"mm")+" · "+"反射波の高さ "+unit(H*(gain(j)-1),"mm");
    return {
      keys:keys(rows),
      ask:"反射波はつなぎ目の左 20 cm。右の金色の山を動かし、同時刻の距離と高さを予測しよう。入射波の高さは "+unit(H,"mm")+"。張力は同じで最も近い目盛りを選ぶ。",
      hint:"進んだ距離の比は速さの比。つなぎ目で変位と傾きが連続だから、透過波の高さは入射波の 2vB/(vA+vB) 倍。透過波から入射波を引くと反射波で、負なら反転する。",
      axes:[axis("透過波の距離",55,3,i=>unit(dist(i),"cm")),axis("透過波の高さ",28,27,j=>unit(H*gain(j),"mm"))],
      grips:([i,j])=>[handle([0,1],X(dist(i)),Y(gain(j)),(_,[x,y],[u,z])=>[round(i+(x-u)/5,55),round(j+(z-y)/3.8,28)],gold)],
      draw([i,j],t){
        const h=gain(j),d=dist(i);
        for(const [k,r] of rows.entries())L(k?X(0):14,Y(0),k?460:X(0),Y(0),k?blue:mint,2+Math.sqrt(r.x));
        L(X(0),25,X(0),194,dim,1.8,true);
        scale(X(0),166,X(60),166,60,5,6);
        for(let n=0;n<=60;n+=10)W(X(n),187,n,dim,17);
        W(73,23,"A · "+unit(H,"mm"),mint,17);
        W(284,219,"B · "+unit(d,"cm")+" · "+unit(h*H,"mm"),gold,18);
        for(const [s,amplitude,col] of [[-20,h-1,mint],[d,h,gold]]){
          L(X(s),Y(0),X(s),Y(amplitude),col,1.5,true);
          const shape=pts(40,(_,u)=>{
            const z=2*u-1;
            return [X(s*(.13+.87*t)+z*.12*Math.abs(s)),Y(amplitude*(1+Math.cos(pi*z))/2)];
          });
          P(shape,col,3);
        }
        P(pts(32,(_,u)=>[X(-20+2.4*(2*u-1)),Y(Math.sin(pi*u)**2)]),dim,1.6);
        A(X(-21),55,X(-6),55,mint,2);
        diamond(X(-20),Y(h-1),4,mint);
      },
      live,
      judge([i,j]){
        const nearDist=near(dist(i),20*w/v,.5),nearHeight=near(gain(j),2*w/(v+w),.025);
        return verdict(nearDist&&nearHeight,live([i,j]),!nearDist?"左右で経過時間は同じ。どちらが速く伝わるかな。":!nearHeight?"B の方が遅ければ反射波は反転する。透過波と入射波の高さの差を確かめよう。":"経過時間は同じ。遅い弦へ向かうと反射波は反転し、速い弦へ向かうと反転しない。");
      }
    };
  });

  register("sound-properties","切れた高音のスペクトルを補う",
    "第2倍音以上で奇数と偶数を1つずつ測ろう。2つの記録から、測定範囲の右側に続くスペクトルを予測する。",
    c=>{
    const rows=duo(c,(a,b)=>a.x>1&&b.x>1&&a.x%2!==b.x%2);
    if(!rows)return {need:"基本波はどの波形も同じ。ほかの奇数と偶数を1つずつ調べよう。ゼロも大事な記録だ。"};
    const amplitude=(n,k)=>k===1||k===2&&n%2?1/n:0;
    const fits=[0,1,2].filter(k=>rows.every(r=>near(reading(r),amplitude(r.x,k),.0001)));
    if(fits.length!==1)return {need:"まだ奇数と偶数の規則が分からない。別の組で比較しよう。"};
    const X=n=>-23+50*n,Y=v=>184-278*v,F=i=>i*.005;
    const live=([i,j])=>"A₈ = "+num(F(i),3)+" · A₉ = "+num(F(j),3);
    return {
      keys:keys(rows),
      ask:"金色の棒を動かそう。第8倍音には逆位相で 0.04、第9倍音には同位相で 0.02 を加えた。合成後の振幅を示そう。",
      hint:"次数と実測した振幅を掛けよう。奇数と偶数で積が1と0のどちらに近いかを見て、規則を延ばす。同位相なら和、逆位相なら差の絶対値だ。",
      axes:[axis("第8倍音の振幅",32,32,i=>num(F(i),3)),axis("第9倍音の振幅",32,32,i=>num(F(i),3))],
      grips:()=>[rail(0,line(32,X(8),184,X(8),60),gold),rail(1,line(32,X(9),184,X(9),60),gold)],
      draw([i,j],t){
        L(57,184,337,184,dim,2);L(349,184,455,184,dim,2);
        for(let n=2;n<=9;n++){
          const x=X(n),r=rows.find(r=>r.x===n),col=n>=8?gold:n%2?mint:blue;
          W(x,n>=8?204:212,n,col,18);
          if(n<8){
            L(x,45,x,184,steel,1.5,true);
            if(r){
              const h=reading(r);
              if(h>0)R(x-9,Y(h),18,184-Y(h),col);
              else diamond(x,184,6,col);
              W(x,23,num(h,3),col,17);
            }
          }else{
            const f=F(n===8?i:j),h=775*f;
            R(x-10,60,20,124,bg,steel,3);
            if(h)R(x-8,184-h,16,h,gold);
            W(x,224,num(f,3),col,17);
          }
        }
        W(31,212,"n",dim,18);W(31,23,"A",ink,18);
        W(322,60,".16",dim,16);
        for(let k=0;k<=4;k++)L(345,184-31*k,454,184-31*k,dim,1,true);
        W(370,23,"−0.04",violet,17);W(437,23,"+0.02",violet,17);
        L(55,39,298,39,steel,1.5);L(352,39,452,39,gold,1.5);
      },
      live,
      judge([i,j]){
        const good=(v,n)=>near(F(v),Math.abs(amplitude(n,fits[0])+(n===8?-.04:.02)),.0025);
        const even=good(i,8),odd=good(j,9),ok=even&&odd;
        return verdict(ok,live([i,j]),ok?"奇数と偶数の分布も、高音側の減衰も実測どおりだ。":!even?"偶数に信号があるか確認し、逆位相で打ち消し合った後の振幅を求めよう。":"奇数の記録から第9倍音を考えよう。振幅をそのまま写さないようにしよう。");
      }
    };
  });

// The nuisance tone is a signed, coherent sinusoid. Scope traces show
  // one cycle per channel. The student's oscillator has a common time base.
  kit.inquiry.revise("sound-properties","録音の雑音だけを消そう",
    "基本周波数は220 Hz。基本波より上の奇数次と偶数次の倍音を一つずつ測り、それぞれ2次上を録音する。元の波はゼロから上向きに始まり、一方だけに同じ周波数の雑音が重なった。",c=>{
    const rows=duo(c,(a,b)=>a.x>1&&b.x>1&&a.x%2!==b.x%2);
    if(!rows)return {need:"第2〜第7倍音から奇数次と偶数次を一つずつ測ろう。振幅ゼロも記録する。"};
    // A reproducible interference source made only from the measured pair.
    // If both channels were silent a tone is still audible on the second.
    const audible=rows.filter(r=>reading(r)>0);
    const band=audible[0]||rows[1],other=rows.find(r=>r!==band);
    const leak=(audible.length===2?-1:1)*(other.x+4+2*audible.length)/40;
    const actual=r=>Math.round(reading(r)*r.x)/(r.x+2);
    const recorded=r=>actual(r)+(r===band?leak:0);
    const gain=i=>(i-20)/40,amp=i=>(i>20?"+":"")+num(gain(i),3);
    const X=204,Y=118,width=252,mag=160;
    const points=pts(7,i=>pts(40,j=>[X+2*width/(i+3),Y-mag*gain(j),i,j])).flat();
    const live=([i,j])=>{
      const out=rows.map(r=>num(recorded(r)+(i+3===r.x+2?gain(j):0),3));
      return "n = "+(i+3)+" · "+unit(220*(i+3),"Hz")+" · A = "+amp(j)+" · 補正後 "+out.join(" / ");
    };
    return {
      keys:keys(rows),
      ask:"左は2次上の録音を各1周期拡大した図。Aは元の測定値、↕は録音の山と谷の差。右の最初の山か谷を動かして雑音だけを消そう。",
      hint:"偶数次同士、奇数次同士では次数と振幅の積がほぼ一定。2次上の振幅を求めよう。録音は山と谷の差の半分で、下向きに始まれば負。どれだけ足せばよい？",
      axes:[axis("補正周波数",7,7,i=>unit(220*(i+3),"Hz")),axis("向きと振幅",40,40,amp)],
      grips:()=>[pad(0,1,points,gold)],
      draw([i,j],t){
        for(const [k,r] of rows.entries()){
          const y=60+119*k,u=recorded(r),col=k?violet:blue;
          R(7,y-52,160,104,"#10283d",steel,6);
          W(35,y-35,"n="+(r.x+2),col,18);
          W(110,y-35,"A"+"₀₁₂₃₄₅₆₇"[r.x]+"="+r.values[0],ink,17);
          L(16,y,158,y,dim,1.3);
          L(51,y-21,51,y+21,steel,1.5,true);
          L(121,y-21,121,y+21,steel,1.5,true);
          // Independent vertical zoom preserves the sign even at a near-null.
          const phase=Math.abs(u)<1e-9?0:Math.sign(u);
          P(pts(60,(_,x)=>[16+140*x,y-phase*17*Math.sin(tau*x)]),col,3);
          if(t<1)C(16+140*t,y-phase*17*Math.sin(tau*t),3.5,ink);
          W(87,y+35,"↕ "+num(Math.abs(2*u),3),ink,18);
        }
        R(179,26,289,184,"#10283d",steel,6);
        for(let k=1;k<8;k++)L(X+width*k/8,35,X+width*k/8,201,steel,1.3);
        for(const a of [-.5,-.25,.25,.5])L(X,Y-mag*a,X+width,Y-mag*a,steel,1.3);
        L(X,35,X,201,dim,1.8);
        A(X,Y,463,Y,dim,1.8);
        W(192,Y-62,"+",ink,19);W(192,Y+62,"−",ink,19);
        const u=gain(j),n=i+3;
        const trace=x=>[X+width*x,Y-mag*u*Math.sin(n*x*pi/4)];
        P(pts(128,(_,x)=>trace(x)),gold,3);
        L(X+2*width/n,Y-mag*u,X+2*width/n,Y,gold,1.6,true);
        for(let k=3;k<=10;k++)C(X+2*width/k,Y,2,ink);
        if(t<1)C(...trace(t),4,ink);
        W(324,14,220*n+" Hz   ·   A="+amp(j),gold,18);
        W(205,225,"0",dim,17);W(388,225,"T₁/8 ≈ 0.57 ms",ink,17);
      },
      live,
      judge([i,j]){
        const right=i+3===band.x+2,error=leak+(right?gain(j):0),ok=right&&near(error,0,1e-7);
        const value=live([i,j]);
        return verdict(ok,value,ok?"両方とも測定した倍音の減衰の規則に戻った。雑音と補正波が打ち消し合い、元の倍音が残った。":
          !right?"周波数が雑音と合わない。補正する次数に基本周波数220 Hzを掛けよう。":
          gain(j)*leak>=0?"ずれが小さくならなかった。ゼロからどちら向きに始めるとよい？":
          Math.abs(gain(j))>Math.abs(leak)?"打ち消しすぎて残りの波が反転した。山か谷を中心線に近づけよう。":
          "雑音が少し残っている。周波数と向きは合っているので、振幅を比べよう。");
      }
    };
  });

  register("echo-ultrasound","不感帯を斜めに抜ける",
    "反射が早すぎる板と受信できる板を1枚ずつ測ろう。元の位置に送受信部を置き、長さ 18 cm の2本の腕を左右に開く。",c=>{
    const rows=duo(c,(a,b)=>(reading(a)<2)!==(reading(b)<2));
    if(!rows)return {need:"2 ms より早い記録と受信できる記録が必要だ。板を前後に動かしてみよう。"};
    const [a,b]=rows.slice().sort((a,b)=>a.x-b.x);
    const L0=18,theta=i=>3*i*deg,span=i=>L0*Math.sin(theta(i)),lift=i=>L0*(1-Math.cos(theta(i)));
    const time=(r,i)=>reading(r)*Math.hypot(r.x+lift(i),span(i))/r.x;
    const tip=i=>polar(201,31,76,pi/2-theta(i));
    const inside=i=>time(a,i)>=2&&time(b,i)<=3.65;
    const Y=r=>31+3.05*(L0+r.x),X=i=>201+3.05*span(i),height=i=>31+3.05*(L0-lift(i));
    const live=([i])=>3*i+"° · ↔ "+unit(2*span(i),"cm")+" · ↑ "+unit(lift(i),"cm")+" · "+unit(time(a,i),"ms",3)+" / "+unit(time(b,i),"ms",3);
    return {
      keys:keys(rows),
      ask:"板は1枚ずつ試す。送受信部は反射点に自動で向く。右の腕を引き、どちらも 2.00～3.65 ms に入る最小の角度を選ぼう。",
      hint:"開くと送受信部は上がる。片道の直角三角形の2辺は、新しい板までの距離と送受信部の間隔の半分。元の往復時間に新旧の道のりの比を掛けよう。",
      axes:[axis("片腕の開き角",30,0,i=>3*i+"°")],
      grips:()=>[rail(0,pts(30,tip),gold)],
      draw([i],t){
        arc(201,31,76,0,pi,steel,1.7);L(201,31,201,Y(b),dim,1.3,true);
        for(let k=0;k<=30;k+=5)L(...polar(201,31,71,theta(k)),...polar(201,31,79,theta(k)),dim,2);
        L(80,height(0),322,height(0),dim,1.2,true);
        for(const [j,r] of [b,a].entries()){
          const col=j?mint:blue,y=Y(r),u=t<.5?2*t:2-2*t;
          P([[X(-i),height(i)],[201,y],[X(i),height(i)]],col,2.4);
          R(104,y,194,5,steel,col,2);W(58,Math.min(222,y+(j?-10:10)),unit(r.x,"cm"),col,17);
          C(mix(X(t<.5?-i:i),201,u),mix(height(i),y,u),4,col);
          const yc=j?104:162;
          W(398,yc,unit(r.x,"cm"),col,17);
          W(398,yc+24,unit(time(r,i),"ms",3),ink,18);
        }
        L(X(i),height(i),...tip(i),gold,3);
        for(const s of [-1,1]){
          const x=X(i*s),y=height(i);
          L(201,31,x,y,s<0?mint:gold,5);
          R(x-9,y-8,18,16,steel,s<0?mint:gold,3);
        }
        C(201,31,6,steel,ink,1.8);W(398,37,3*i+"°",gold,20);
        W(398,63,"↑ "+unit(lift(i),"cm"),gold,17);
        W(62,38,"18 cm",ink,18);
      },
      live,
      judge([i]){
        const ok=inside(i)&&!inside(i-1);
        return verdict(ok,live([i]),ok?"行き帰りの道のりが延び、近い板の反射も受信できる。あと1目盛り狭いと早すぎる。":time(a,i)<2?"近い板の反射はまだ不感帯に入る。往路と復路をもう少し長くしよう。":time(b,i)>3.65?"遠い板からの反射が受信時間に間に合わない。":"どちらも受信できるが、腕をもう少し閉じられる。");
      }
    };
  });

  register("seismic-waves","2回の試験で同じ軸を使う",
    "屋上が台より大きく揺れる周波数と、小さく揺れる周波数を測ろう。1枚の偏心板で別々に台を動かし、屋上の振れ幅をそろえる。",c=>{
    const rows=duo(c,(a,b)=>(reading(a)>1)!==(reading(b)>1));
    if(!rows)return {need:"振幅比が1より大きい周波数と1より小さい周波数を1つずつ探そう。"};
    const [a,b]=rows.map(reading),ang=i=>pi*i/48;
    // Elliptical slot, two drive pins at the foci. A scotch yoke
    // converts the selected pin's circular path to a sinusoidal table motion.
    const x=i=>240-157*Math.cos(ang(i)),y=i=>194-31.4*Math.sqrt(4.75)*Math.sin(ang(i));
    const pin=j=>240+(j?1:-1)*4.5*31.4;
    const throwAt=(i,j)=>Math.hypot(x(i)-pin(j),y(i)-194)/31.4;
    const err=i=>throwAt(i,0)*a-throwAt(i,1)*b;
    const live=([i])=>"A = "+unit(throwAt(i,0),"mm",3)+" · B = "+unit(throwAt(i,1),"mm",3);
    return {
      keys:keys(rows),
      ask:"2つのピンを順に台につなぐ。軸とピンの距離が台の振幅だ。楕円の溝に沿って軸を動かし、屋上の振幅の差を最小にしよう。",
      hint:"2本の線の長さの和は一定だ。それぞれの長さと測った振幅比を掛け、屋上がどこまで揺れるかを比べよう。折り返す時刻は違ってもよい。",
      axes:[axis("軸から A までの距離",48,24,i=>unit(throwAt(i,0),"mm",3))],
      grips:()=>[rail(0,pts(48,i=>[x(i),y(i)]),gold)],
      draw([i],t){
        const px=89/Math.max(throwAt(i,0)*Math.max(1,a),throwAt(i,1)*Math.max(1,b));
        P(pts(66,k=>[x(48*k/66),y(48*k/66)]),steel,14);
        for(let k=0;k<=48;k+=2)C(x(k),y(k),k%8?1.8:3,dim);
        for(const [j,r] of rows.entries()){
          const col=j?blue:mint,z=j?354:126,d=throwAt(i,j),h=d*reading(r)*px;
          W(z,22,(j?"B":"A")+" · "+unit(r.x,"Hz")+" × "+num(reading(r),4),col,17);
          for(const [v,len] of [[52,h],[83,px*d]]){
            L(z-len,v,z+len,v,col,3);
            for(const s of [-1,1]){
              L(z+s*len,v-9,z+s*len,v+9,dim,1.7);
              diamond(z+s*t*len,v,4,col);
            }
          }
          for(const s of [-1,1])L(z+s*14,56,z+s*14,80,steel,3);
          R(z-24,52,48,5,steel,dim,2);R(z-28,79,56,5,steel,dim,2);
          W(z,106,unit(d*reading(r),"mm",3),col,17);
          L(pin(j),194,x(i),y(i),col,3);
          mark(pin(j),194,col,6);
          W(pin(j),221,(j?"B ":"A ")+unit(d,"mm",3),col,18);
        }
      },
      live,
      judge([i]){
        const less=j=>j<0||j>48||Math.abs(err(i))<=Math.abs(err(j))+1e-8;
        const ok=less(i-1)&&less(i+1);
        return verdict(ok,live([i])+" · |Δ| = "+unit(Math.abs(err(i)),"mm",3),ok?"振幅比が大きいほど偏心距離を小さくすると、2枚の幅が最も近くなる。":err(i)>0?"A の屋上の振幅が大きい。A の偏心距離を減らしてみよう。":"B の屋上の振幅が大きい。B の偏心距離を減らしてみよう。");
      }
    };
  });

  register("seismic-triangulation","記録の同じ観測点を探す",
    "2つの震源を順に使い、C 点での S 波と P 波の到着時刻の差を測ろう。ほかの 1 km 刻みの格子点で同じ記録になる場所はあるかな。",
    c=>{
    const dist=(r,x,y)=>Math.hypot(r.x-x,r.z-y),same=(r,x,y)=>near(dist(r,x,y)/6,r.ys[1],.00051);
    const sites=pts(12,i=>pts(10,j=>[44+18*i,204-18*j,i,j])).flat();
    const rows=duo(c,(a,b)=>sites.some(([,,x,y])=>(x!==1||y!==9)&&same(a,x-1,y-1)&&same(b,x-1,y-1)));
    if(!rows)return {need:"2つの震源が C と予備の点の垂直二等分線上に来るようにしよう。x を固定して y を変えてみよう。"};
    const X=x=>62+18*x,Y=y=>186-18*y;
    const live=([i,j],x=i-1,y=j-1)=>"("+x+", "+y+") km · "+rows.map(r=>String(+(dist(r,x,y)/6).toPrecision(4))).join(" / ")+" s";
    return {
      keys:keys(rows),
      ask:"金色の予備の点を C からほかの格子点に移し、2つの震源それぞれの S−P 時間が両地点で等しくなるようにしよう。",
      hint:"同じ震源からの2つの距離は等しい。2つの震源を結ぶ直線で C を折り返すと、どこに来るかな。",
      axes:[axis("予備点の東座標",12,1,i=>unit(i-1,"km")),axis("予備点の北座標",10,9,i=>unit(i-1,"km"))],
      grips:()=>[pad(0,1,sites,gold)],
      draw([ix,iy],t){
        const x=ix-1,y=iy-1;
        for(let i=-1;i<=11;i++){
          L(X(i),Y(-1),X(i),Y(9),steel,1);
          if(i%2===0)W(X(i),225,i,dim,16);
        }
        for(let i=-1;i<=9;i++){
          L(X(-1),Y(i),X(11),Y(i),steel,1);
          if(i%2===0)W(25,Y(i),i,dim,16);
        }
        W(385,105,"C (0, 8)",dim,16);
        for(const [j,r] of rows.entries()){
          const col=j?blue:mint,a=X(r.x),b=Y(r.z),u=32+94*j;
          L(a,b,X(0),Y(8),col,1.5,true);L(a,b,X(x),Y(y),col,2);
          C(mix(a,X(x),t),mix(b,Y(y),t),3,col);
          if(j)diamond(a,b,7,col);else mark(a,b,col,7);
          W(385,u,(j?"◆":"●")+"  ("+r.x+", "+r.z+") km",col,18);
          W(385,u+28,"C  "+unit(r.ys[1],"s",4),ink,18);
          W(385,u+54,"D  "+String(+(dist(r,x,y)/6).toPrecision(4))+" s",gold,18);
        }
        R(56,36,12,12,bg,ink,2);L(319,202,450,202,dim,1);
        W(385,220,"D  ("+x+", "+y+") km",gold,17);
      },
      live,
      judge([ix,iy]){
        const x=ix-1,y=iy-1;
        const first=same(rows[0],x,y),second=same(rows[1],x,y),moved=x!==0||y!==8;
        return verdict(moved&&first&&second,live([ix,iy]),!moved?"予備点がまだ C と重なっている。もう一方の交点を探そう。":first&&second?"どちらの震源も両地点から等距離だ。この2件だけでは C を区別できない。":first||second?"片方だけ一致している。その震源からの距離を保って回し、もう片方を比べよう。":"どちらの時間も違う。震源を結ぶ線を折り目にしてみよう。");
      }
    };
  });

  register("string-harmonic-spectrum","消えた倍音を撮影する",
    "センサーがゼロを示す周波数を2つ測ろう。同じ弦を2本用意して各振動を作り、図の破線の形から同時に放す。",
    c=>{
    const rows=duo(c,(a,b)=>reading(a)===0&&reading(b)===0);
    if(!rows)return {need:"元のセンサーでゼロになる2つの周波数を探そう。基本振動数の倍数を比べてみよう。"};
    const [f,h]=rows.map(r=>r.x).sort((a,b)=>a-b);
    const X=x=>30+246*x,tauAt=i=>i/24/f,theta=i=>-pi*.82+pi*1.64*i/48;
    const live=([i,j])=>"x = "+i+"L/24 · Δt = "+unit(tauAt(j)*1000,"ms",3);
    return {
      keys:keys(rows),
      ask:"センサーを低音の腹、高音の節に置く。シャッターのダイヤルで、低音が初めて上下反転し、高音が元の形に戻る時刻を選ぼう。",
      hint:"節は時刻に関係なく動かない。片方の腹ともう一方の節が重なる場所を探し、低音の半周期と高音の1周期を比べよう。",
      axes:[axis("センサー位置",24,8,i=>i+"L/24"),axis("シャッターの遅れ",48,0,i=>unit(tauAt(i)*1000,"ms",3))],
      grips:()=>[rail(0,line(24,30,120,276,120),mint),rail(1,pts(48,j=>polar(390,114,60,theta(j))),gold)],
      draw([i,j],t){
        const x=X(i/24);
        for(const [k,v] of [f,h].entries()){
          const y=k?171:69,col=k?blue:mint,U=z=>26*Math.sin(pi*v/100*z),flicker=Math.cos(tau*v*tauAt(j)*t);
          W(156,k?218:21,unit(v,"Hz"),col,18);
          L(30,y,276,y,steel,1.8);
          for(let m=0;m<90;m+=2)L(X(m/90),y-U(m/90),X((m+1)/90),y-U((m+1)/90),dim,1.5);
          P(pts(108,(_,z)=>[X(z),y-U(z)*flicker]),col,2.6);
          C(x,y-U(i/24)*flicker,5,gold);
        }
        L(x,41,x,199,mint,1.8,true);scale(30,120,276,120,24,4,7);
        arc(390,114,60,theta(0),theta(48),dim,2.5);
        for(let n=0;n<=48;n+=2)L(...polar(390,114,n%12?55:48,theta(n)),...polar(390,114,63,theta(n)),dim,2);
        L(390,114,...polar(390,114,60,theta(j)),gold,3.6);
        C(390,114,6,gold);W(390,206,unit(tauAt(j)*1000,"ms",3),gold,19);
      },
      live,
      judge([i,j]){
        const picked=near(Math.abs(Math.sin(pi*f/100*i/24)),1,.001)&&near(Math.sin(pi*h/100*i/24),0,.001);
        const first=near(f*tauAt(j),.5,.001)&&near(h*tauAt(j),1,.001);
        return verdict(picked&&first,live([i,j]),picked&&first?"同じ位置が低音の腹で高音の節だ。低音が上下反転する間に高音は1周期進む。":!picked?"2本の破線で低音の振幅が最大、高音の振幅がゼロの位置を探そう。":"位置は合った。最初の上下反転を撮ろう。余分な1周期は待たない。");
      }
    };
  });

  register("noise-barrier","費用を抑えて壁を移す",
    "後退距離の異なる庭を2か所測ろう。仮設の壁は撤去し、どちらか1か所で 0.5 dB 刻みの壁を作る。",
    c=>{
    const rows=duo(c,(a,b)=>a.x!==b.x);
    if(!rows)return {need:"別の庭の位置も必要だ。壁は同じ厚さでも変えてもよい。"};
    const x=j=>j?344:135,y=i=>167-3.9*i,loss=i=>8+i/2;
    const base=rows.map(r=>reading(r)+r.z),move=rows.map(r=>r.ys[1]-2*r.z);
    const cost=(j,i)=>move[j]+2*loss(i),db=(j,i)=>base[j]-loss(i);
    const best=Math.min(...base.map((level,j)=>cost(j,Math.ceil(2*(level-58-8)-1e-8))));
    const live=([j,i])=>(j?"B":"A")+" · "+unit(loss(i),"dB")+" · "+move[j]+" + "+2*loss(i)+" = "+cost(j,i);
    return {
      keys:keys(rows),
      ask:"壁を左右に移して庭を選び、上に引くと減衰が増す。後退 1 m に1点、壁の減衰 1 dB に2点。58 dB 以下にできる最小の費用を探そう。",
      hint:"仮の壁の減衰を実測値に足して、壁のないときの音を求めよう。それぞれに必要な壁と後退の費用を比べよう。",
      axes:[choice("工事する庭",rows.map((r,j)=>(j?"B ":"A ")+unit(r.x,"m"))),axis("新しい壁の減衰",32,0,i=>unit(loss(i),"dB"))],
      grips:()=>[pad(0,1,pts(1,j=>pts(32,i=>[x(j),y(i),j,i])).flat(),gold)],
      draw([j,i],t){
        for(const [k,r] of rows.entries()){
          const z=x(k),col=k?blue:mint,h=y(2*r.z-16);
          W(z,19,(k?"B ":"A ")+unit(r.x,"m"),col,19);
          L(z-86,184,z+86,184,dim,3);
          R(z-16,h,32,181-h,bg,col,3);
          for(let n=0;n<=32;n+=4)L(z-24,y(n),z-18,y(n),dim,1.4);
          L(z-66,169,z-66,123,steel,4);R(z-77,101,22,43,steel,col,3);
          C(z-66,128,6,bg,col,1.5);C(z-66,112,3,bg,col,1.5);
          R(z+35,132,41,49,steel,dim,3);
          P([[z+31,133],[z+55,111],[z+80,133]],dim,2);
          R(z+49,149,13,13,bg,col,2);
          for(const d of [17,28])arc(z-66,126,d,-.53,.53,col,2,12);
          W(z,215,(j===k?move[k]+" + "+2*loss(i)+" = "+cost(k,i):move[k]+" + ?"),j===k?gold:dim,19);
        }
        R(x(j)-11,167,22,14,steel,gold,1);
        for(let n=0;n<i;n++){
          R(x(j)-11,y(n+1),22,3.9,n%4===0?ink:gold,"none",0);
        }
        W(240,87,unit(loss(i),"dB"),gold,18);
      },
      live,
      judge([j,i]){
        const level=db(j,i),ok=level<=58+1e-8&&cost(j,i)===best;
        return verdict(ok,live([j,i])+" · "+unit(level,"dB"),ok?"両方の庭で条件を満たす組み合わせを比べても、これ以上安くはならない。":level>58+1e-8?"この壁では元の音をまだ十分に下げられない。":db(j,i-1)<=58+1e-8?"壁を1段減らしても条件を満たせる。":"この庭では最小の壁だが、もう一方の庭なら合計が安い。");
      }
    };
  });

  register("resonance-tube-sound-speed","1枚の目盛りで2つの記録を直す",
    "共鳴管の目盛りが欠け、2つの長さには同じずれがある。違う音叉で測り、両方の目盛りを復元できる音速の定規を選ぼう。",c=>{
    const rows=duo(c);
    if(!rows)return {need:"別の音叉で最初の共鳴長を測ろう。音の高さの差が大きいほど一定のずれを見分けやすい。"};
    const err=(r,i)=>reading(r)-25*c.zs[i]/r.x;
    const match=c.zs.map((_,i)=>i).filter(i=>near(err(rows[0],i),err(rows[1],i),.0101));
    if(match.length!==1)return {need:"まだ候補を区別できない。もっと振動数の離れた音叉を試そう。"};
    const X=i=>102+101*i,Y=v=>39+(2-v)*24,offset=j=>j/5-4.4;
    const live=([i,j])=>"v = "+unit(c.zs[i],"m/s")+" · ΔL = "+unit(offset(j),"cm");
    return {
      keys:keys(rows),
      ask:"金色のシールを音速の定規に移し、上下で共通のずれを合わせよう。左右の印は実測値から理想の長さを引いた値だ。",
      hint:"理想の閉管の長さは波長の4分の1。2つの値の差からずれを消し、片方で理想より長いか短いかを確認しよう。",
      axes:[axis("音速の定規",3,1,i=>unit(c.zs[i],"m/s")),axis("目盛りのずれ",32,22,j=>unit(offset(j),"cm"))],
      grips:()=>[pad(0,1,pts(3,i=>pts(32,j=>[X(i),Y(offset(j)),i,j])).flat(),gold)],
      draw([i,j],t){
        for(const k of [0,1,2,3]){
          const x=X(k),y=Y(offset(j));
          R(x-17,35,34,162,k===i?steel:bg,k===i?dim:steel,3);
          scale(x-16,Y(-4.4),x-16,Y(2),32,5,9);
          W(x,219,unit(c.zs[k],"m/s"),k===i?gold:dim,17);
          if(i!==k)continue;
          for(const [n,r] of rows.entries()){
            const sign=n?1:-1,h=Y(err(r,i)),col=n?blue:mint;
            L(x+sign*17,h,x+sign*35,h,col,3.6);
            L(x+sign*34,h,x+sign*34,mix(h,y,t),col,2);
            diamond(x+sign*35,h,4,col);
          }
          L(x-26,y,x+26,y,gold,3);
        }
        for(const n of [-4,-2,0,2])W(37,Y(n),n,dim,16);
        W(37,219,"cm",ink,16);
        W(160,17,"◆ "+unit(rows[0].x,"Hz"),mint,17);
        W(342,17,"◆ "+unit(rows[1].x,"Hz"),blue,17);
      },
      live,
      judge([i,j]){
        const both=rows.every(r=>near(err(r,i),offset(j),.0051));
        return verdict(both,live([i,j]),both?"音叉を変えてもずれが同じで、共鳴長の差も音速と合った。":i!==match[0]?"2つの測定で必要なずれが異なる。この定規の音速は合わない。":"両方の印は合った。ずれの大きさと符号を確認しよう。");
      }
    };
  });

  register("ripple-tank","境界から先の波を描く",
    "屈折に必要な正弦が1より小さい記録と大きい記録を測ろう。波の山が境界に来た瞬間に2枚をそろえる。",c=>{
    const rows=duo(c,(a,b)=>(reading(a)>1)!==(reading(b)>1));
    if(!rows)return {need:"境界を越えられる記録と越えられない記録が必要だ。入射角を変えてみよう。"};
    const centers=[122,358],Y=120,side=i=>i<19?1:-1,angle=i=>5*(i<19?i:37-i);
    const point=(n,i)=>polar(centers[n],Y,side(i)>0?96:57.6,side(i)*(90-angle(i))*deg);
    const target=r=>reading(r)>1?r.x:Math.asin(reading(r))/deg;
    const label=i=>(side(i)>0?"速い側":"遅い側")+" "+angle(i)+"°";
    const live=([i,j])=>label(i)+" · "+label(j);
    return {
      keys:keys(rows),
      ask:"1秒後の波の位置を動かそう。通れれば下の速い側の屈折波、通れなければ上の遅い側の反射波を選ぶ。最も近い5°刻みに合わせよう。",
      hint:"角度は破線の法線から測る。距離は波の速さで決まる。正弦が1を超えると屈折波は伝わらず、反射角は入射角と等しい。",
      axes:[axis("左の水槽の波",37,0,label),axis("右の水槽の波",37,0,label)],
      grips:()=>centers.map((_,n)=>rail(n,pts(37,i=>point(n,i)),gold)),
      draw(values,t){
        for(const [n,r] of rows.entries()){
          const i=values[n],x=centers[n],[u,v]=point(n,i);
          R(x-110,Y,220,105,steel,"none",3);L(x-110,Y,x+110,Y,blue,2);
          L(x,49,x,221,dim,1.6,true);
          W(x,21,r.x+"°  ·  sin θ₂ = "+num(reading(r),4),ink,17);
          for(const k of [0,1]){
            const col=k?mint:blue;
            P(pts(18,h=>point(n,k?37-h:h)),col,1.5);
            for(let d=0;d<=18;d+=3)C(...point(n,k?37-d:d),3,col);
          }
          const [ax,ay]=polar(x,Y,57.6,(-90-r.x)*deg);
          A(ax,ay,x,Y,mint,2.5);
          for(let q=1;q<3;q++){
            const h=q/3,dx=(v-Y)*.09,dy=(x-u)*.09;
            L(mix(x,u,h)-dx,mix(Y,v,h)-dy,mix(x,u,h)+dx,mix(Y,v,h)+dy,ink,2);
          }
          L(x,Y,u,v,gold,3);C(mix(x,u,t),mix(Y,v,t),4,gold);
          W(x-62,167,"20 cm/s",ink,16);W(x-66,45,"12 cm/s",mint,16);
        }
      },
      live,
      judge(a){
        const bad=rows.findIndex((r,n)=>side(a[n])!==(reading(r)>1?-1:1)||!near(angle(a[n]),target(r),2.5));
        if(bad<0)return verdict(true,live(a),"通過できる波は遠くまで進む。もう一方は元の媒質で反射し、入射波と同じ距離を進む。");
        const r=rows[bad];
        return verdict(false,live(a),r.x+"° · "+(reading(r)>1?"必要な正弦が範囲外だ。元の媒質で反射角と入射角を合わせよう。":"下側に波が伝わる。下向きの法線から測り、正弦と角度を区別しよう。"));
      }
    };
  });

  register("sound-interference","2本の遅延管をつなぐ",
    "半波長より短い迂回と長い迂回を別々に測る。ちょうど1波長とゼロは除く。次に直管を外し、2本の迂回管を並べてつなぐ。",
    c=>{
    const rows=duo(c,(a,b)=>a.x>0&&a.x<100&&b.x>0&&b.x<100&&(a.x-50)*(b.x-50)<0);
    if(!rows)return {need:"0～50 cm の間と 50～100 cm の間から1件ずつ取る。端と中央は避けよう。"};
    const waveAt=r=>{
      const u=reading(r)/50-1;
      return [u,(r.x<50?-1:1)*Math.sqrt(Math.max(0,1-u*u))];
    };
    const [a,b]=rows.map(waveAt),goal=a.map((x,k)=>(x+b[k])/2);
    const val=i=>(i-20)/20,X=i=>151+95*val(i),Y=j=>120-95*val(j);
    const live=([i,j])=>"x = "+num(val(i))+" · y = "+num(val(j))+" · |A| = "+num(Math.hypot(val(i),val(j)),3);
    return {
      keys:keys(rows),
      ask:"1波長遅れると右向きの矢印が時計回りに1周する。等しい長さの矢印の先端の中点に金色の点を置き、最大値に対する合成振幅と位相を示そう。",
      hint:"直管と組んだとき、矢印の横成分は強さの百分率を50で割って1を引いた値だ。円上でその横位置を探し、半波長を超えたかで上下を決めよう。",
      axes:[axis("合成矢印の横成分",40,20,i=>num(val(i))),axis("合成矢印の縦成分",40,40,j=>num(val(j)))],
      grips:([i,j])=>[handle([0,1],X(i),Y(j),(_,[x,y],[u,v])=>[round(i+(x-u)/4.75,40),round(j-(y-v)/4.75,40)],gold)],
      draw([i,j],t){
        C(151,120,95,"none",dim,2);
        for(let k=0;k<24;k++)L(...polar(151,120,k%6?90:84,pi*k/12),...polar(151,120,95,pi*k/12),dim,2);
        L(47,120,255,120,dim,1.5);L(151,16,151,224,dim,1.5);
        W(29,120,"−1",ink,17);W(270,120,"1",ink,17);
        for(const [k,r] of rows.entries()){
          const [u,v]=waveAt(r),x=151+95*u,col=k?blue:mint,y=38+k*87;
          L(x,120-95*Math.abs(v),x,120+95*Math.abs(v),col,1.8,true);
          C(x,120,4,col);W(375,y,unit(r.x,"cm"),col,19);
          W(375,y+24,num(reading(r),4)+" %",ink,17);
          W(375,y+47,"x = "+num(u,3),col,17);
        }
        const x=X(i),y=Y(j),col=Math.hypot(val(i),val(j))>1.001?red:gold;
        L(151,120,mix(151,x,t),mix(120,y,t),col,3);
        C(151,120,3,ink);W(375,216,"|A| = "+num(Math.hypot(val(i),val(j)),3),col,18);
      },
      live,
      judge([i,j]){
        const dx=Math.abs(val(i)-goal[0]),dy=Math.abs(val(j)-goal[1]),ok=dx<=.026&&dy<=.026;
        return verdict(ok,live([i,j]),ok?"横と縦の成分をそれぞれ平均した。矢印が短いほど2本を合わせた音が弱い。":Math.hypot(val(i),val(j))>1.001?"合成振幅は2本が同じ向きの最大値を超えられない。":dx>.026?"まず金色の点を2つの横成分の真ん中に置こう。":"半波長より手前では下向き、過ぎると上向きなので、縦成分は打ち消し合う。");
      }
    };
  });

  register("sound-vacuum","仕切りを回して体積を分ける",
    "気体のある2件を選ぶ。円筒を密閉した2つの扇形に分けよう。初めは半分ずつで、両側に元の気体と台座を残す。",c=>{
    const pressure=[20,5,0,12],p=r=>pressure[r.x];
    const rows=duo(c,(a,b)=>p(a)>0&&p(b)>0);
    if(!rows)return {need:"気圧がゼロでない2件を選ぼう。密閉したら気体は抜かない。"};
    const base=rows.map(r=>reading(r)-p(r)),angle=(i,j=0)=>j?340-5*i:20+5*i;
    const gas=(i,j)=>180*p(rows[j])/angle(i,j),level=(i,j)=>gas(i,j)+base[j];
    const diff=i=>Math.abs(level(i,0)-level(i,1));
    const live=([i])=>rows.map((r,j)=>(j?"B ":"A ")+angle(i,j)+"° · "+unit(gas(i,j),"kPa")+" → "+num(gas(i,j))+" + "+base[j]+" 目盛り").join(" / ");
    return {
      keys:keys(rows),
      ask:"仕切りを回すと温度を保ったまま片側が縮み、反対側が広がる。台座は変えずに両側の合計目盛りの差を最小にしよう。",
      hint:"体積は扇形の角度に比例し、密閉した気体の圧力と体積の積は一定。1 kPa が1目盛りで、台座の分は1回だけ足す。",
      axes:[axis("第1室の角度",64,32,i=>angle(i)+"°")],
      grips:()=>[rail(0,pts(64,i=>polar(143,120,91,angle(i)*deg-pi/2)),gold)],
      draw([i],t){
        const cx=143,cy=120,w=angle(i)*deg;
        C(cx,cy,97,steel,dim,2);
        for(const j of [0,1]){
          const a=(j?w:0)-pi/2,b=(j?tau:w)-pi/2,col=j?blue:mint;
          arc(cx,cy,87,a,b,col,6);
          for(let k=0;k<p(rows[j]);k++){
            const r=28+((k*23)%51),f=.09+.82*((k*.618+t*.08)%1);
            C(...polar(cx,cy,r,mix(a,b,f)),2.9,col);
          }
          const y=34+95*j;
          W(356,y,(j?"B ":"A ")+angle(i,j)+"°",col,19);
          W(356,y+25,unit(gas(i,j),"kPa"),ink,17);
          W(356,y+51,num(gas(i,j))+" + "+base[j]+" 目盛り",col,17);
          for(let k=0;k<base[j];k++)R(299+10*k,y+65,7,9,col);
        }
        L(cx,cy,cx,23,ink,4);L(cx,cy,...polar(cx,cy,94,w-pi/2),gold,4);
        for(let k=0;k<72;k+=3)L(...polar(cx,cy,93,k*pi/36),...polar(cx,cy,98,k*pi/36),dim,1.7);
        C(cx,cy,8,bg,ink,2);W(355,219,"A + B = 360°",dim,16);
      },
      live,
      judge([i]){
        const ok=(i===0||diff(i)<=diff(i-1)+1e-8)&&(i===64||diff(i)<=diff(i+1)+1e-8);
        return verdict(ok,"A = "+num(level(i,0),3)+" 目盛り"+" · B = "+num(level(i,1),3)+" 目盛り",ok?"合計が最も近くても、圧力は同じとは限らない。圧力差で台座の差を補った。":level(i,0)>level(i,1)?"A の合計が大きい。A の体積を増やしてみよう。":"B の合計が大きい。B の体積を増やしてみよう。");
      }
    };
  });

// A partition sets the volumes BEFORE mixing. The source reservoirs
  // maintain their own pressure. Contact intensity is independent of gas.
  kit.inquiry.revise("sound-vacuum","鐘の音の二つの経路をつなごう",
    "二つの容器で測り、気体を体積比で取り分けて等温で混ぜる。浮かせたセンサーは気体の音だけを拾い、台に触れると固体の振動も加わる。",c=>{
    const rows=duo(c);
    if(!rows)return {need:"別の容器でも測ろう。圧力ゼロでも合計を記録する。"};
    const pressure=[20,5,0,12];
    const [a,b]=rows,pa=pressure[a.x],pb=pressure[b.x];
    const left=reading(a)-pa,right=reading(b)-pb;
    const contact=[left,left/2,0,right/2,right];
    const names=["#"+a.n+" ×1","#"+a.n+" ×½","非接触","#"+b.n+" ×½","#"+b.n+" ×1"];
    const gas=i=>(i*pa+(10-i)*pb)/10;
    // Unknown settings of the archived test. Only the two observed
    // intensities are shown. Accept any setup consistent with both.
    const split=2+3*c.variant+(a.i<b.i?-1:1);
    const jack=[1,4,3,0][(b.i+c.variant)%4];
    const hanging=gas(split),grounded=hanging+contact[jack];
    const sockets=[[43,155],[141,196],[240,174],[339,196],[437,155]];
    const volume=i=>"#"+a.n+" : #"+b.n+" = "+i+" : "+(10-i);
    const live=([i,j])=>volume(i)+" · "+names[j];
    return {
      keys:keys(rows),
      ask:"センサーを浮かせると "+num(hanging)+" 目盛り、台に触れると "+num(grounded)+" 目盛り。仕切りで採取量の比を決め、差が再現できる位置にプローブをつなごう。",
      hint:"気圧1 kPaで1目盛り。混合後の気圧は体積比で重みを付けた平均値。元の合計から気圧分を引くと台の寄与がわかる。防振材はそれを半分にする。",
      axes:[axis("左の採取量",10,0,i=>i+" / 10"),choice("接触プローブ",names,2)],
      grips:()=>[rail(0,line(10,133,70,347,70),gold),rail(1,sockets,mint)],
      draw([i,j],t){
        const x=133+21.4*i;
        // Source jars and two real contact paths per base. Empty sample
        // space is retained for a vacuum; it contains no gas particles.
        for(const [q,r] of rows.entries()){
          const h=q?416:64,d=q?-1:1,col=q?violet:blue,p=pressure[r.x];
          W(h,18,"#"+r.n+"  "+p+" kPa",col,17);
          P([[h-39,104],[h-39,56],[h-32,39],[h+32,39],[h+39,56],[h+39,104]],
            col,2,"#12283d",true);
          for(let n=0;n<p;n++){
            const u=h-27+13.4*(n%5),v=49+14*Math.floor(n/5);
            C(u+1.6*Math.sin(t*tau+n),v,2.6,col);
          }
          L(h+39*d,70,h+69*d,70,col,5);
          R(h-50,101,100,9,steel,dim,2);
          W(h,126,"Σ = "+r.values[0],ink,18);
          const bare=h-21*d,soft=h+77*d;
          P([[h+47*d,110],[h+47*d,155],[bare,155]],dim,4);
          L(h+47*d,155,soft,155,dim,3);
          S(soft,155,soft,185,4,10,ink);
          R(bare-19,163,38,6,steel,dim,2);
          R(soft-19,184,38,7,steel,dim,2);
          // A contact signal follows the solid branch, including when
          // the jar above that base has no gas to carry sound.
          if(j===(q?4:0)||j===(q?3:1)){
            const port=j===0||j===4?bare:soft,wire=h+47*d;
            L(wire,106,wire,155,gold,3.5);
            L(wire,155,port,155,gold,3.5);
            if(port===soft)S(soft,155,soft,185,4,10,gold);
            C(wire,106+49*Math.min(1,2*t),3.6,gold);
            if(t>.5)C(wire+(port-wire)*(2*t-1),155,3.6,gold);
          }
        }
        W(240,18,volume(i),ink,17);
        R(129,41,222,58,steel,ink,7);
        R(133,45,x-133,50,"#215474","none",0);
        R(x,45,347-x,50,"#483c70","none",0);
        for(const [p,lo,hi] of [[pa,133,x],[pb,x,347]]){
          const n=p&&hi>lo?Math.max(1,Math.round(p*(hi-lo)/214)):0;
          for(let k=0;k<n;k++){
            const v=(.5+(k*13)%n)/n;
            C(lo+5+v*(hi-lo-10),52+((17*k)%36),2.8,p===pa?blue:violet);
          }
        }
        scale(133,41,347,41,10,5,8,ink);
        L(x,40,x,100,gold,5);
        L(240,101,240,117,dim,4);
        C(240,129,12,steel,ink,2);
        const [u,v]=sockets[j];
        P([[240,130],[240,143],[u,v-12],[u,v]],mint,3.5);
        for(const [k,[sx,sy]] of sockets.entries()){
          C(sx,sy,11,bg,k===j?mint:dim,2);
          C(sx,sy,4,k===j?mint:steel);
          W(sx,sy+(k===0||k===4?33:28),names[k],k===j?mint:ink,17);
        }
      },
      live,
      judge([i,j]){
        const p=gas(i),total=p+contact[j],air=near(p,hanging,1e-8),solid=near(total,grounded,1e-8);
        const value="非接触 "+num(p)+" · 接触 "+num(total);
        return verdict(air&&solid,value,!air?(p>hanging?
          "浮かせた値が高い。低圧側からもっと取ろう。台を替えても気圧は下がらない。":
          "浮かせた値が低い。高圧側からもっと取ろう。"):!solid?
          "気体の寄与は合っている。接触による差は台だけで決まる。プローブの位置と防振材を調べよう。":
          "両方の測定値を再現した。空気を抜くと気体からの音は減るが、固体を通る振動は残る。");
      }
    };
  });

  register("snell","ガラスの中で光路をつなぐ",
    "空気からとガラスからの光路を1つずつ測る。小さな鏡1枚で、入ってきた光をもう一方の穴から空気へ出る光につなげよう。",c=>{
    const rows=duo(c,(a,b)=>(a.x<3)!==(b.x<3));
    if(!rows)return {need:"空気側とガラス側の入射記録が1つずつ必要だ。2つの角度は逆の組でなくてよい。"};
    const [r,s]=rows.slice().sort((a,b)=>a.x-b.x);
    const alpha=reading(r),beta=Math.asin(Math.sin(reading(s)*deg)/1.5)/deg;
    const tilt=j=>2*j-14,exit=j=>alpha+2*tilt(j),Y=42,X=212,D=286;
    const pos=i=>[X+(39+4*i)*Math.tan(alpha*deg),Y+39+4*i];
    const end=(i,j)=>polar(...pos(i),112,tilt(j)*deg);
    const hit=(i,j)=>pos(i)[0]+(39+4*i)*Math.tan(exit(j)*deg);
    const live=([i,j])=>"↕ "+(39+4*i)+" mm · ∠ M = "+tilt(j)+"° · Δx = "+unit(hit(i,j)-D,"mm")+" · θ = "+num(exit(j))+"°";
    return {
      keys:keys(rows),
      ask:"鏡の中心で深さを、縁で向きを変える。光を穴 B に通し、ガラス内の戻り角を2件目から2°以内に合わせよう。穴の間隔は 74 mm、B の半幅は 9 mm。",
      hint:"まず穴 B の外から光をガラスに逆向きに戻してみよう。ガラス内の2本は鏡の中心で交わり、鏡の法線がその間の角を二等分する。",
      axes:[axis("鏡の中心の深さ",26,12,i=>unit(39+4*i,"mm")),axis("鏡の時計回りの傾き",12,12,j=>tilt(j)+"°")],
      grips:([i])=>[rail(0,pts(26,k=>pos(k)),mint),rail(1,pts(12,j=>end(i,j)),gold)],
      draw([i,j],t){
        const [x,y]=pos(i),w=hit(i,j),b=exit(j),k=1.5*Math.sin(b*deg);
        R(17,Y,446,179,steel,"none",4);L(17,Y,463,Y,dim,2);
        for(const u of [X,D]){
          L(u,Y,u,201,dim,1.5,true);
          L(u-9,Y,u+9,Y,ink,4);
        }
        W(74,21,"A ↓ "+num(alpha)+"°",mint,17);W(73,148,"B ↑ "+num(reading(s))+"°",blue,17);
        W(64,76,"n = 1.5",ink,17);W(72,111,"M "+tilt(j)+"°",gold,19);
        const inc=[30,45,60][r.x];
        A(X-29*Math.tan(inc*deg),Y-29,X,Y,mint,2);
        L(X,Y,...pos(26),dim,2,true);L(X,Y,x,y,mint,2.8);
        L(D,Y,D+28*Math.tan(reading(s)*deg),Y-28,blue,3);
        const ratio=w<=456?1:(456-x)/(w-x);
        L(x,y,mix(x,w,ratio),mix(y,Y,ratio),gold,2.9);
        if(ratio===1){
          if(Math.abs(k)<=1){
            const q=Math.asin(k),len=Math.min(32/Math.max(1e-5,Math.cos(q)),(k<0?w-17:460-w)/Math.max(1e-5,Math.abs(k)));
            if(len>0)L(w,Y,...polar(w,Y,len,q-pi/2),gold,2.5);
          }else L(w,Y,...polar(w,Y,Math.min(35,460-w),pi/2-b*deg),gold,2.5);
        }
        C(mix(x,w,ratio*t),mix(y,Y,ratio*t),4,gold);
        const A0=tilt(j)*deg;
        L(...polar(x,y,46,A0+pi),...end(i,j),ink,5);
        L(x,y,...polar(x,y,35,A0-pi/2),dim,1.5,true);
        W(83,194,"Δx "+unit(w-D,"mm",1),gold,17);
      },
      live,
      judge([i,j]){
        const beam=near(exit(j),beta,2),hole=near(hit(i,j),D,9),ok=beam&&hole;
        return verdict(ok,live([i,j]),ok?"反射光がガラス内の光路につながり、出口から逆に光を入れても同じ鏡を通る。":!beam?"鏡を1°回すと戻り光は2°回る。比べるのはガラス内の角度だ。":"向きは近い。鏡の中心を入射光に沿って移し、光を穴に通そう。");
      }
    };
  });
})(window.ProbeLab);
