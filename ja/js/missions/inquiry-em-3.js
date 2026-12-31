/* Evidence from the student's electrical and atomic measurements. */
(function(kit){
  "use strict";
  const {register,axis,choice,rail,pad,handle,line}=kit.inquiry;
  const {L,A,C,R,P,W,S,wave,mint,gold,blue,red,violet,ink,dim,steel,bg}=kit.art.tools;
  const {PI,sin,cos,abs,min,max,sign,sqrt,round,hypot,atan2,exp,log}=Math;
  const {num,pm,clamp,snap,list,curve,pair,triple,grid,arc,turn,card,post,stops}=kit.inquiryEM;

  register("dc-motor","2つのフックを同時に上げる","トルクが違い軸出力が等しい0以外の動作点を2つ探す。各点で動くモーターに同じ半径5 cmのドラムと理想滑車をつなぐ。",c=>{
    const r=pair(c.rows,(a,b)=>a.ys[0]===b.ys[0]&&a.ys[0]>0);
    if(!r)return {need:"無負荷と停止を避け、ピークの両側で同じ正の出力を探そう。"};
    r.sort((a,b)=>a.x-b.x);
    const F=(k,i)=>r[k].x*(i+1)/.05,v=(k,i)=>r[k].ys[0]/F(k,i);
    const sockets=k=>list(6,i=>[38+k*234+i*27,i%2?61:163]);
    const count=i=>String(i+1);
    const matched=([i,j])=>abs(F(0,i)-F(1,j))<1e-7&&abs(v(0,i)-v(1,j))<1e-7;
    let fast=0;
    for(let i=0;i<7;i++)for(let j=0;j<7;j++)if(matched([i,j]))fast=max(fast,v(0,i));
    return {
      keys:r.map(s=>s.k),
      ask:"ロープの端をそれぞれの留め具に掛けよう。縦のロープ1本ごとに支える本数が増える。同じ重さを同じ速さで、できるだけ速く上げよう。",
      hint:"ドラムの張力はトルクを半径で割った値。支える本数を2倍にすると2倍の重さを上げられるが速さは半分。フックの速さは軸出力を荷重で割ればよい。",
      axes:[axis("左の支持本数",6,0,count),axis("右の支持本数",6,6,count)],
      draw(a,t){
        for(const [k,s]of r.entries()){
          const col=k?gold:blue,x=38+234*k,ps=sockets(k);
          W(x+78,17,s.x+" N·m  · "+s.ys[0]+" W",col,16);
          R(x-15,38,193,10,steel,dim,2);R(x-15,178,193,13,steel,dim,2);
          C(x-10,61,10,bg,col,3);post(x-10,61,col,3);
          for(const [n,[u,y]]of ps.entries()){
            post(u,y,dim,4);
            if(n>a[k])continue;
            const top=n%2?163:61;
            L(u,top,u,y,col,3);
            if(n<a[k]){
              L(u+13.5,y,u+13.5,n%2?48:178,dim,5);
              C(u+13.5,y,11,steel,dim);post(u+13.5,y,ink,3);
              P(arc(u+13.5,y,13.5,PI,n%2?2*PI:0,16),col,3);
            }
            C(u,top+(y-top)*(1-t),3,ink);
          }
          L(x+80,191,x+80,204,dim,4);P(arc(x+87,204,7,PI,0,12),ink,3);
          W(x+32,216,num(F(k,a[k]))+" N",col,17);
          W(x+143,216,num(v(k,a[k]),3)+" m/s",col,16);
        }
        L(236,12,236,229,dim,1.5,true);
      },
      grips:()=>[rail(0,sockets(0),blue),rail(1,sockets(1),gold)],
      live:([i,j])=>"F₁ / F₂ = "+num(F(0,i))+" / "+num(F(1,j))+" N   v₁ / v₂ = "+num(v(0,i),3)+" / "+num(v(1,j),3)+" m/s",
      judge(a){
        const same=matched(a),ok=same&&abs(v(0,a[0])-fast)<1e-7;
        const msg=ok?"出力は同じでも一方は速く回り、もう一方はトルクが大きい。滑車で荷重も速さも同じになった。":
          same?"同期している。両方の支持本数を同じ割合で減らせばもっと速くなる。":"支持本数でトルクの違いを補おう。速く回る方にはロープを多く掛けられる。";
        return {ok,note:msg+"  Δv = "+pm(v(0,a[0])-v(1,a[1]),3)+" m/s"};
      }
    };
  });

  register("tangent-galvanometer","3つの磁場を打ち消す","偏角60°以下で、正接の和が1より大きく差の絶対値が1未満になる組を測る。各コイルの電流は保ち、向きは自由に変えられる。",c=>{
    const strength=s=>Math.tan(s.ys[0]*PI/180);
    const r=pair(c.rows,(a,b)=>max(a.ys[0],b.ys[0])<=60&&strength(a)+strength(b)>1.001&&abs(strength(a)-strength(b))<.999);
    if(!r)return {need:"まず30°から60°の間で異なる2つの偏角を試そう。地磁気を打ち消せる強さの和が必要だ。"};
    const [p,q]=r.map(strength),X=i=>(i-24)/15,Y=j=>(j-16)/15;
    const loc=(i,j)=>[181+60*X(i),150-60*Y(j)];
    const dx=([i,j])=>[hypot(X(i),Y(j)-1)-p,hypot(X(i),Y(j))-q];
    return {
      keys:r.map(s=>s.k),
      ask:"白い継ぎ目を動かし、青と金の矢印の長さを測定に合わせる。上向きの緑の矢印は地磁気で長さ1。東西どちらでもよい。",
      hint:"偏角の正接はコイルの場と地磁気の比。青は地磁気の先端から出て、金は根元に戻る。右の横棒は各目標の長さで、許容誤差は約0.047。",
      axes:[axis("接点の東成分",48,4,i=>pm(X(i),3)),axis("接点の北成分",47,3,j=>pm(Y(j),3))],
      draw([i,j],t){
        const [x,y]=loc(i,j),a=[181,90],b=[181,150];
        for(let n=-8;n<=8;n++){
          L(181+n*12,26,181+n*12,214,steel,1);L(79,126+n*12,283,126+n*12,steel,1);
        }
        A(...b,...a,mint,4);A(...a,x,y,blue,3);A(x,y,...b,gold,3);
        C(181+(x-181)*t,90+(y-90)*t,4,ink);
        for(const [k,h]of [p,q].entries()){
          const col=k?gold:blue;
          const y=65+k*93;
          W(381,y-40,r[k].ys[0]+"°",col,19);
          W(381,y-16,"tan θ = "+num(h,3),col,17);
          L(327,y,327+48*h,y,col,4);L(327,y+13,327+48*(dx([i,j])[k]+h),y+13,ink,2);
        }
        W(382,215,"Bₙ = 1",mint,17);
      },
      grips:([i,j])=>[handle([0,1],...loc(i,j),(a,p,f)=>[snap(i+(p[0]-f[0])/4,48),snap(j-(p[1]-f[1])/4,47)],ink)],
      live:a=>"B₁ / Bₙ = "+num(dx(a)[0]+p,3)+"    B₂ / Bₙ = "+num(dx(a)[1]+q,3),
      judge(a){
        const [u,v]=dx(a),b=sqrt(2)/30,ok=max(abs(u),abs(v))<=b+.00001;
        const msg=ok?"両方の長さが測定に合い、矢印の先が出発点に戻るので合成磁場はほぼ0だ。":
          abs(u)>b?"まず青を確認。地磁気の先端から測り、白線と青線の長さをそろえよう。":"青は合った。下の白線と金線の長さもそろえよう。";
        return {ok,note:msg+"  ΔB / Bₙ = "+pm(u,3)+" / "+pm(v,3)};
      }
    };
  });

  register("cyclotron-frequency","初めて逆位相になる時刻","同じイオンを0.4 T以上異なる磁場で測る。2つの受信波を同位相から再生すると、初めて半周ずれるのはいつ？",c=>{
    const r=pair(c.rows,(a,b)=>abs(a.x-b.x)>=.4-1e-8);
    if(!r)return {need:"磁場を変え、差が0.4 T以上の2点で測ろう。"};
    r.sort((a,b)=>a.ys[0]-b.ys[0]);
    const diff=r[1].ys[0]-r[0].ys[0],phase=i=>i*.005*diff;
    const point=i=>turn(129,120,62+i*.8,-2*PI*phase(i)),trace=list(50,point);
    return {
      keys:r.map(s=>s.k),
      ask:"らせん状の記録をたどる。外へ進むと時間が増え、角度が2波の位相差を表す。初めて真左になる最も近い目盛を探そう。1目盛5 ns。粒子の半径は示していない。",
      hint:"速い方から遅い方の周波数を引く。差が1 MHzなら1 μsで1周ずれる。2つの位相針を見て、最初とその後を区別しよう。",
      axes:[axis("記録時刻",50,0,i=>i*5+" ns")],
      draw([i],t){
        C(129,120,104,bg,steel,2);
        L(22,120,236,120,dim,1.8,true);L(129,17,129,223,steel,1.5,true);
        P(curve(190,u=>point(u*50)),dim,1.9);
        for(const [j,p]of trace.entries())C(...p,j%5?1.7:3,j%5?dim:ink);
        P(curve(150,u=>point(i*t*u)),mint,3);
        L(129,120,...point(i),mint,1.8);C(129,120,37,bg,steel);
        W(129,120,5*i+" ns",ink,17);
        for(const [k,s]of r.entries()){
          const x=296,h=63+115*k,col=k?gold:blue;
          C(x,h,40,bg,dim,2);L(x-37,h,x+37,h,steel,1.6);
          const u=-2*PI*s.ys[0]*i*.005*t;
          A(x,h,...turn(x,h,32,u),col,3.5);post(x,h,col,4);
          W(401,h-10,s.ys[0],col,20);W(401,h+14,"MHz",col,16);
        }
      },
      grips:()=>[rail(0,trace)],
      live:([i])=>"t = "+5*i+" ns    Δφ = "+num(360*phase(i),1)+"°",
      judge([i]){
        const n=phase(i),ok=abs(i*5-500/diff)<=2.50001;
        const msg=ok?"速い波が初めて半周先に出た。軌道半径が不明でも磁場でこの時刻を変えられる。":
          n<.5?"まだ半周に届いていない。もう少し時間を延ばそう。":"最初の半周を過ぎた。同じ方向に戻っていても、時間は外へ進んでいる。";
        return {ok,note:msg+"  Δφ = "+num(360*n,1)+"°"};
      }
    };
  });

  register("mutual-induction","2つのパルスを同時に重ねる","長さの違う0でないパルスを2つ測る。独立したコイル2組を同時に動かす。二次側を直列で高抵抗計につなぎ、電圧の向きは記録どおりとする。",c=>{
    const duration=s=>[40,10,20,10,60][s.i];
    const r=pair(c.rows,(a,b)=>a.ys[0]&&b.ys[0]&&duration(a)!==duration(b));
    if(!r)return {need:"両方で誘導起電力が生じ、電流変化の時間が異なる記録を選ぼう。"};
    r.sort((a,b)=>duration(a)-duration(b));
    const [a,b]=r,T=duration(b),X=t=>65+6*t,Y=v=>108-10*v;
    const overlap=grid(T/10-2,16,(i,j)=>[X((1+i)*10),Y(j-8)]);
    const t=i=>10*(i+1);
    return {
      keys:r.map(s=>s.k),
      ask:"青い角を動かして、重なる時間と合計電圧を復元する。金の端で後半の電圧を決める。横1区画10 ms、縦1目盛1 V。",
      hint:"重なっている間は符号を含めて加算する。短い方が終わると、一次電流が残っても変化がなければ起電力はない。",
      axes:[axis("重なる時間",T/10-2,1,i=>t(i)+" ms"),axis("重なりの電圧",16,16,j=>pm(j-8)+" V"),axis("後半の電圧",8,4,k=>pm(k-4)+" V")],
      draw([i,j,k],q){
        for(let n=0;n<=6;n++){
          const x=X(n*10);L(x,25,x,191,steel,1.4);W(x,211,n*10,dim,16);
        }
        for(let n=-8;n<=8;n++){
          L(65,Y(n),425,Y(n),n===0?ink:steel,n===0?1.8:1);
          if(!(n%4))W(33,Y(n),pm(n,0),dim,16);
        }
        const x=X(t(i)),h=Y(j-8),u=Y(k-4);
        P([[65,Y(0)],[65,h],[x,h]],blue,3.5);
        P([[x,h],[x,u],[X(T),u],[X(T),Y(0)]],gold,3.5);
        const d=60*q;
        C(X(d),d<t(i)?h:d<T?u:Y(0),4,ink);
        W(453,211,"ms",ink,15);
        L(65,225,X(duration(a)),225,blue,4);L(65,232,X(T),232,gold,4);
      },
      grips:()=>[pad(0,1,overlap,blue),rail(2,line(8,X(T),Y(-4),X(T),Y(4)),gold)],
      live:([i,j,k])=>"0 → "+t(i)+" ms · "+pm(j-8)+" V    "+t(i)+" → "+T+" ms · "+pm(k-4)+" V",
      judge([i,j,k]){
        const timed=t(i)===duration(a),sum=j-8===a.ys[0]+b.ys[0],ok=timed&&sum&&k-4===b.ys[0];
        const msg=ok?"重なる区間では符号付きで電圧を足す。短い変化が止まると後半は片方だけになる。":
          !timed?"同時に始まるので最初の折れ目は短い変化が終わる時刻。":
          !sum?"重なりの電圧が違う。逆符号の電圧は一部が打ち消し合う。":"後半に残るのはまだ電流が変化している側だけだ。";
        return {ok,note:msg+"  ∫εdt = "+pm((j-8)*t(i)+(k-4)*(T-t(i)))+" V·ms"};
      }
    };
  });

  register("biot-savart-axis","コイルを相似に拡大する","半径の比が2.5以内の2つを測り、探針の両側に5 cmずつ離して置く。巻き数と電流は保ち、強い方のコイルだけ半径と測定距離を同じ倍率で変えられる。",c=>{
    const r=pair(c.rows,(a,b)=>max(a.x,b.x)<=2.5*min(a.x,b.x));
    if(!r)return {need:"半径を変えて軸上の磁場を測ろう。同じ図で比べるので大きい半径は小さい半径の2.5倍まで。"};
    r.sort((a,b)=>b.ys[0]-a.ys[0]);
    const [a,b]=r,k=i=>.5+i/8,ratio=i=>"× "+num(k(i),3);
    const scale=98/max(3.25*a.x,b.x),cx=157,coord=i=>[cx+5*k(i)*scale,120-a.x*k(i)*scale];
    const B=(i,j)=>b.ys[0]+(j?-1:1)*a.ys[0]/k(i);
    return {
      keys:[a.k,b.k],
      ask:"右コイルの上端を斜めの棒に沿って動かす。右の接続片を押して向きを反転し、探針の合成磁場を最小にしよう。",
      hint:"半径も軸距離もk倍なら、磁場の式の分子はk²倍、分母はk³倍。元の何倍になる？ 2つの向きにも注意しよう。",
      axes:[axis("右コイルの倍率",22,0,ratio),choice("右コイルの向き",["磁場は右向き","磁場は左向き"])],
      draw([i,j],t){
        const [x,y]=coord(i),[X,Y]=coord(22),h=cx-5*scale;
        L(28,120,319,120,dim,1.6,true);
        L(cx,120,X,Y,steel,3);L(cx,120,X,240-Y,steel,3);
        for(let m=0;m<=22;m++)C(...coord(m),m%4?1:2,dim);
        for(const [n,u,v]of [[0,h,120-b.x*scale],[1,x,y]]){
          const col=n?gold:blue;
          L(u,v,u,240-v,col,2,true);
          for(const side of [0,1]){
            const z=side?240-v:v,w=side!==Number(n&&j);
            C(u,z,7,bg,col,2);
            if(w){L(u-3,z-3,u+3,z+3,col,2);L(u-3,z+3,u+3,z-3,col,2);}
            else C(u,z,3,col);
          }
        }
        post(cx,120,ink,5);
        W(78,24,b.ys[0]+" μT",blue,17);W(79,212,"5 cm",blue,18);
        W(394,35,ratio(i),gold,19);
        W(394,68,"R "+num(a.x*k(i),3)+" cm",gold,16);
        W(394,93,"z "+num(5*k(i),3)+" cm",ink,16);
        for(const n of [-1,1])L(358,137+n*15,430,137+(j?-n:n)*15,n>0?gold:ink,3);
        A(394-(j?-1:1)*27,188,394+(j?-1:1)*27,188,gold,3);
        C(367+54*t,210,3,blue);L(367,210,421,210,blue,2);
      },
      grips:([i,j])=>[rail(0,list(22,coord),gold),handle([1],394,137,()=>[i,1-j],ink,{tap:true,name:"右コイルを反転"})],
      live:([i,j])=>"R "+num(a.x*k(i),3)+" cm    z "+num(5*k(i),3)+" cm    B₁ "+pm(b.ys[0])+" μT    B₂ "+pm((j?-1:1)*a.ys[0]/k(i),2)+" μT",
      judge([i,j]){
        const e=B(i,j),ok=!!j&&abs(e)<=min(abs(B(max(0,i-1),j)),abs(B(min(22,i+1),j)))+1e-9;
        const msg=ok?"向きが逆で、相似拡大により強い側が弱まった。残る磁場が最小の目盛になった。":
          !j?"両方の磁場が右向きなので、大きさを変えても打ち消せない。":
          e<0?"右コイルの方が強い。半径と軸距離を同時に増すと電流から探針までの距離も増える。":"右コイルを大きくしすぎて軸距離も長くなった。";
        return {ok,note:msg+"  B = "+pm(e,3)+" μT"};
      }
    };
  });

  register("solenoid-field","反対側の等磁場点を予測する","磁場が等しい2点と異なる値の1点を測る。直角二等辺三角形の定規で3点目の印をソレノイドの反対側に写そう。",c=>{
    const order=rows=>{
      for(const [a,b,d]of [[rows[0],rows[1],rows[2]],[rows[0],rows[2],rows[1]],[rows[1],rows[2],rows[0]]]){
        if(a.ys[0]===b.ys[0]&&a.ys[0]!==d.ys[0]&&2*d.x!==a.x+b.x)return [a,b,d];
      }
    };
    const rows=triple(c.rows,(...s)=>!!order(s));
    if(!rows)return {need:"両側で同じ値を見つけ、3点目はその中点以外を測る。目盛の左右を比べよう。"};
    const [a,b,d]=order(rows),mid=(a.x+b.x)/2,X=x=>222+9*x;
    const u=i=>i-5,v=j=>j+2,label=x=>pm(x)+" cm";
    const apex=(i,j)=>[X(u(i)),180-9*v(j)];
    return {
      keys:[a.k,b.k,d.k],
      ask:"定規の頂点を左右に動かし、破線で青い2点の間を二等分する。上下に動かして片足を白い点に合わせると、もう一方が予測する等磁場点になる。",
      hint:"コイルの中心は目盛の0とは限らない。磁場の等しい2点は中心線から等距離だ。3点目が端とは限らず、対称な位置に測定穴がないこともある。",
      axes:[axis("中心の目盛",14,2,i=>label(u(i))),axis("片足と中心線の距離",12,5,j=>v(j)+" cm")],
      draw([i,j],t){
        const [x,y]=apex(i,j),w=v(j)*9;
        W(115,18,a.ys[0]+" mT",blue,17);W(363,18,d.ys[0]+" mT",ink,17);
        card(27,35,427,148);
        P([[x-w,180],[x,y],[x+w,180]],gold,2,"#392f29",true);
        P([[x-9,y+9],[x,y+18],[x+9,y+9]],gold,1.6);
        L(x,35,x,195,mint,2,true);
        L(42,86,438,86,dim,1.8);
        for(const s of [a,b]){
          L(X(s.x),68,X(s.x),104,blue,2);post(X(s.x),86,blue,6);
        }
        for(let z=-20;z<=24;z++){
          const k=X(z);L(k,181,k,z%4?187:193,dim,1.6);
          if(!(z%4))W(k,208,z,ink,15);
        }
        for(const n of [-1,1]){
          C(x+n*w*t,180,7,bg,gold,3);
        }
        C(X(d.x),180,4.5,ink);
        W(240,228,"cm",dim,15);
      },
      grips:()=>[pad(0,1,grid(14,12,apex),mint)],
      live:([i,j])=>"x₀ "+label(u(i))+"   "+label(u(i)-v(j))+" ↔ "+label(u(i)+v(j))+"    B = "+d.ys[0]+" mT",
      judge([i,j]){
        const h=u(i),w=v(j),ok=h===mid&&w===abs(h-d.x);
        const msg=ok?"中心から等距離なら軸上磁場は同じ。この定規は測定穴のない位置の予測にも使える。":
          h!==mid?"中心線から青い2点までの距離が違う。":"中心は合った。片足を白い点に置けばもう一方が同じ磁場を示す。";
        return {ok,note:msg+"  "+label(h-w)+" ↔ "+label(h+w)};
      }
    };
  });

  register("em-spectrum","2本のプローブで信号を分ける","波長を2つ測る。長い方は210 mm以下で短い方の5倍以内。中空の長方形導波管では2つの信号の電場の形が違う。プローブで分けられるだろうか。",c=>{
    const r=pair(c.rows,(a,b)=>max(a.ys[0],b.ys[0])<=min(210,5*min(a.ys[0],b.ys[0]))+1e-8);
    if(!r)return {need:"同じ方眼で比較できるように、長い波長が210 mm以下で短い方の5倍までの2つを選ぼう。"};
    r.sort((a,b)=>b.ys[0]-a.ys[0]);
    const M=r[0].ys[0],W0=M<=3?1.9:M<=10?6.7:205;
    // Separately excite the highest propagating TE(m,0) for each vacuum wavelength.
    const order=r.map(s=>Math.ceil(2*W0/s.ys[0])-1),field=(k,n)=>sin(PI*n*order[k]/24);
    const amplitude=(i,j,h,k)=>abs(field(k,i)+(h?-1:1)*field(k,j));
    const channels=(i,j,h)=>[amplitude(i,j,h,0),amplitude(i,j,h,1)];
    const score=([a,b])=>c.variant===0?(a<1e-8?b:-1):c.variant===1?(b<1e-8?a:-1):(abs(a-b)<=.08+1e-8?min(a,b):-1);
    let best=0;
    for(let i=0;i<=24;i++)for(let j=0;j<=24;j++)for(let h=0;h<2;h++)best=max(best,score(channels(i,j,h)));
    const X=i=>36+13*i,pos=i=>num(W0*i/24,3)+" mm";
    const request=["青を0にし、金を最大にする。","金を0にし、青を最大にする。","振幅の差を0.08以内にして弱い方を最大にする。"][c.variant];
    return {
      keys:r.map(s=>s.k),
      ask:"上下のプローブを動かし、右を押して加算と減算を切り替える。各針は2つの場の符号付きの高さを読み、周波数ごとに合成する。"+" "+request,
      hint:"各曲線の振幅は1。管幅に半波がいくつ入るだろう。図ではm×波長が管幅の2倍未満となる最大の整数mを選んだ。対称な点で山と谷を比べよう。逆接続なら下の針の符号が反転する。",
      axes:[axis("上壁の測定位置",24,3,pos),axis("下壁の測定位置",24,18,pos),choice("合成する接続",["加算","減算"])],
      draw([i,j,h],t){
        const v=channels(i,j,h);
        card(24,39,336,162);
        for(const y of [44,196]){L(36,y,348,y,dim,2);stops(36,y,348,y,24,4,y===44?8:-8);}
        L(X(i),44,X(i),181,ink,1.6,true);L(X(j),196,X(j),59,mint,1.6,true);
        for(const k of [0,1]){
          const y=k?153:87,col=k?gold:blue,Y=z=>y-23*field(k,z);
          L(36,y,348,y,dim,1.6,true);P(curve(144,z=>[X(z*24),Y(z*24)]),col,2.5);
          C(X(i),Y(i),5,ink,bg);C(X(j),Y(j),3.7,mint,bg);
          W(190,k?222:18,"λ "+r[k].ys[0]+" mm   m = "+order[k],col,16);
          W(417,k?186:53,num(v[k],3),col,18);
          L(381,k?162:78,453,k?162:78,steel,5);
          if(v[k]>.0001)L(381,k?162:78,381+36*v[k]*t,k?162:78,col,5);
        }
        L(380,120,402,120,ink,2.5);L(430,120,456,120,mint,2.5);
        W(385,102,"A",ink,15);W(447,102,h?"−B":"+B",mint,15);
      },
      grips:([i,j,h])=>[rail(0,line(24,36,44,348,44),ink),rail(1,line(24,36,196,348,196),mint),handle([2],416,120,()=>[i,j,1-h],gold,{tap:true,name:"下の針の接続を反転"})],
      live:([i,j,h])=>"a = "+W0+" mm   x₁ "+pos(i)+"   x₂ "+pos(j)+"    |A "+(h?"−":"+")+" B| = "+channels(i,j,h).map(q=>num(q,3)).join(" / "),
      judge(a){
        const z=channels(...a),q=score(z),ok=abs(q-best)<1e-8;
        const msg=ok?"同じ2点でも信号ごとに符号の組が違う。接続を変えるとどの信号が打ち消されるか変わる。":
          q<0?"2本の位置を比べよう。基準線の下では負の値になり、減算すると下の針の符号はさらに反転する。":"条件には合ったが信号はまだ強くできる。別の山や谷の組に近づけてみよう。";
        return {ok,note:msg+"  "+z.map(x=>num(x,3)).join(" / ")};
      }
    };
  });

  kit.inquiry.revise("em-spectrum","節かな、それとも打ち消し合い？","二つの波長を測ろう。長い方は 210 mm 以下で、短い方の5倍以内。長方形の導波管に、固定と可動のプローブが1本ずつある。二つの信号から周波数を選り分けられるかな？",c=>{
    const r=pair(c.rows,(a,b)=>max(a.ys[0],b.ys[0])<=min(210,5*min(a.ys[0],b.ys[0]))+1e-8);
    if(!r)return {need:"同じ方眼で比較できるように、長い波長が210 mm以下で短い方の5倍までの2つを選ぼう。"};
    r.sort((a,b)=>b.ys[0]-a.ys[0]);
    // Each tone separately excites its highest propagating TE(m,0) mode.
    // An ideal matched receiver projects the two same-plane readings onto
    // one unit vector. The two frequencies never interfere with each other.
    const M=r[0].ys[0],width=M<=3?1.9:M<=10?6.7:205;
    const order=r.map(s=>Math.ceil(2*width/s.ys[0])-1);
    const field=(k,n)=>sin(PI*n*order[k]/48),probe=(k,i)=>[field(k,6),field(k,12+i)];
    const angle=j=>3*j-90,theta=j=>angle(j)*PI/180;
    const dot=([a,b],u)=>a*cos(u)+b*sin(u);
    const amplitude=(k,i,j)=>abs(dot(probe(k,i),theta(j)));
    const v=c.variant;
    const options=list(35,i=>list(60,j=>{
      const a=amplitude(0,i,j),b=amplitude(1,i,j);
      const reject=v===0?a:v===1?b:abs(a-b),keep=v===0?b:v===1?a:min(a,b);
      return {a,b,reject,keep,score:reject<=.05+1e-9?keep:-1};
    }));
    const peak=max(...options.flat().map(o=>o.score));
    const X=n=>24+5.25*n,mm=n=>num(width*n/48,4)+" mm";
    const centre=[376,118],point=(u,d)=>turn(...centre,d,-u);
    const pointer=list(60,j=>point(theta(j),85));
    const aim=["青の長波長を 0.05 以下に抑え、金色の短波長をできるだけ強くしよう。","金色の短波長を 0.05 以下に抑え、青の長波長をできるだけ強くしよう。","振幅の差を 0.05 以内にして、弱い方をできるだけ強くしよう。"][v];
    return {
      keys:r.map(s=>s.k),
      ask:"B を動かし、右の受信軸を回そう。矢印の横、縦の成分は同じ周波数での A、B の電場を表す。軸への射影の長さが受信振幅だ。"+aim+" 最大値との差は 0.03 まで。",
      hint:"各周波数で mλ < 2W となる最大の整数 m を使い、電場の最大値を 1 とする。受信振幅は |A cos θ + B sin θ|。A は幅の 1/8 に固定。B が節にあっても一成分しか消えない。どの向きの軸なら矢印全体の射影が消える？",
      axes:[axis("プローブ B の位置",35,0,i=>mm(i+12)),axis("受信軸の角度",60,30,j=>pm(angle(j))+"°")],
      draw([i,j],t){
        const x=X(i+12),u=theta(j);
        card(16,36,268,165);
        for(const k of [0,1]){
          const col=k?gold:blue,y=k?163:73,Y=d=>y-28*d;
          W(148,k?221:17,"λ "+r[k].ys[0]+" mm     m = "+order[k],col,18);
          L(X(0),y,X(48),y,dim,1.7,true);
          P(curve(144,s=>[X(48*s),Y(field(k,48*s))]),col,2.8);
          for(const [n,c] of [[6,ink],[12+i,mint]]){
            const h=Y(field(k,n));
            L(X(n),y,X(n),h,c,3);C(X(n),h,4.5,c,bg);
          }
        }
        L(X(6),44,X(6),192,ink,1.4,true);L(x,44,x,192,mint,1.5,true);
        L(X(12),118,X(47),118,steel,4);stops(X(12),118,X(47),118,35,6,6);
        const label=x+(x>251?-22:22);
        for(const [p,h,col] of [[X(6),"A",ink],[label,"B",mint]]){
          R(p-8,108,16,20,"#10243a","none",2);W(p,118,h,col,17);
        }
        W(334,15,"A →    B ↑",ink,17);
        C(...centre,85,"#101e32",steel,1.8);
        L(295,118,457,118,dim,1.4,true);L(376,37,376,199,dim,1.4,true);
        P(arc(...centre,85,-PI/2,PI/2,60),dim,2);
        for(let n=0;n<=60;n+=5)L(...point(theta(n),n%15?81:76),...pointer[n],dim,1.8);
        L(...point(u,-85),...point(u,85),mint,2.5);
        for(const k of [0,1]){
          const p=probe(k,i),d=55*dot(p,u),col=k?gold:blue;
          const tip=[376+55*p[0],118-55*p[1]],z=point(u,d);
          L(...tip,...z,col,1.6,true);A(...centre,...tip,col,3.2);
          C(...z,4,col,bg,1);C(...point(u,t*d),2.6,col);
        }
        C(...centre,3,ink);
        W(376,225,"θ = "+pm(angle(j))+"°",mint,18);
      },
      grips:()=>[rail(0,line(35,X(12),118,X(47),118),mint),rail(1,pointer,mint)],
      live:([i,j])=>{
        const {a,b}=options[i][j];
        return "W "+width+" mm    A "+mm(6)+"    B "+mm(i+12)+"    θ "+pm(angle(j))+"°    |E₁| "+num(a,4)+"    |E₂| "+num(b,4);
      },
      judge([i,j]){
        const {a,b,score}=options[i][j],ok=score>=peak-.03-1e-9;
        const msg=ok&&v===2?"各周波数を別々に射影し、弱い方もほぼ最大になった。ここで異なる周波数の電場が互いを打ち消すことはない。":
          ok?"同じ周波数の二つの信号が打ち消し合った。どちらも節に置かなくても振幅を小さくできる。":
          score<0&&v===2?"2本の矢印の射影を比べよう。軸を回すと射影の長さが変わり、B を動かすと矢印自体が変わる。":
          score<0?"抑えたい周波数の矢印とほぼ直角に受信軸を合わせよう。B が節にあっても A の信号は残る。":
          "振幅の条件は満たした。B を動かして必要な射影が長くなる位置を探し、もう一度軸を回そう。";
        return {ok,note:msg+"  |E₁| = "+num(a,4)+"   |E₂| = "+num(b,4)};
      }
    };
  });

  register("photoelectric","信号が0でも電子はどこまで飛んだか","同じ未知の金属で信号が0から1に変わる隣り合う周波数を探す。低い方の光で最も速い電子はどこへ行っただろう。",c=>{
    const r=pair(c.rows,(a,b)=>abs(a.x-b.x)===1&&a.ys[0]!==b.ys[0]);
    const allowed=r&&c.zs.filter(w=>r.every(s=>Number(.414*s.x-w>.5)===s.ys[0]));
    if(!r||allowed.length!==1)return {need:"0なら高い周波数へ、1なら低い方へ進み、0と1が隣り合うところを探そう。"};
    r.sort((a,b)=>a.x-b.x);
    const [a,b]=r,E=.414*a.x;
    const names=["—","Na","Ca","Mg","Zn"],stopsAt=list(4,i=>turn(106,118,67,-PI/2+i*2*PI/5));
    const energy=i=>i?num(c.zs[i-1])+" eV":"—",length=j=>num(j*.25)+" mm";
    const X=j=>246+5*j;
    return {
      keys:[a.k,b.k],
      ask:"円盤で金属を選び、金の印で最後の未検出時に垂直に出た最速の電子が進む距離を予測する。網まで10 mmの一様な逆電場で0.50 eVを失う。最も近い目盛に合わせよう。",
      hint:"光子エネルギーは周波数の目盛の数値に0.414 eVを掛ける。網を越す0.50 eVを引いて仕事関数を挟む。未検出側の光子エネルギーから仕事関数を引くと、残り0.05 eVごとに1 mm進める。",
      axes:[axis("試料の金属",4,0,i=>names[i]+" "+energy(i)),axis("引き返す距離",40,40,length)],
      draw([i,j],t){
        const x=X(j),u=X(0)+5*j*(1-(2*t-1)**2);
        C(106,118,65,steel,dim,3);
        for(const [n,[h,y]]of stopsAt.entries()){
          post(h,y,n===i?mint:dim,6);
          const q=turn(106,118,92,-PI/2+n*2*PI/5);
          W(...q,names[n],n===i?mint:ink,17);
        }
        C(106,118,49,bg,dim,2);L(106,118,...stopsAt[i],mint,3);
        C(106,118,39,bg,steel,2);W(106,106,names[i],mint,20);W(106,131,energy(i),ink,16);
        W(345,24,"hν = "+num(E,3)+" eV",ink,19);
        card(228,49,235,111);
        R(236,63,10,85,steel,dim,2);
        for(let y=62;y<=148;y+=8)L(442,y,450,y,dim,2);
        L(446,61,446,148,ink,1.8);
        for(let m=0;m<5;m++)A(263+35*m,76,286+35*m,76,blue,1.8);
        W(347,143,"ΔV = −0.50 V",blue,16);
        if(j)R(246,94,x-246,24,"#392f29","none",2);
        L(246,106,x,106,gold,2.5);C(u,106,4.5,ink);
        L(x,88,x,124,gold,2.5);L(x,154,x,165,gold,2);L(246,165,446,165,dim,1.4);stops(246,165,446,165,40,4,7);
        for(const m of [0,5,10])W(X(m*4),186,m,ink,16);
        W(346,214,length(j),gold,18);
      },
      grips:()=>[rail(0,stopsAt,mint),rail(1,line(40,246,106,446,106),gold)],
      live:([i,j])=>names[i]+"  W = "+energy(i)+"    hν = "+num(E,3)+" eV    d = "+length(j)+"    e|ΔV| = "+num(.0125*j,4)+" eV",
      judge([i,j]){
        const hit=c.zs[i-1]===allowed[0],d=.25*j,loss=.05*d,ok=hit&&abs(E-allowed[0]-loss)<=.006250001;
        const msg=ok?"検出器は無信号でも電子は表面を離れていた。残った運動エネルギーが電場中で位置エネルギーに変わり、引き返す。":
          !hit?"この試料では2つの測定を同時に説明できない。仕事関数と網を越すエネルギーの和は2つの光子エネルギーの間にある。":
          loss<E-allowed[0]?"印が近すぎる。最速の電子にはこの位置でまだ運動エネルギーがある。":"印が遠すぎる。未検出の電子はそこまで進めない。";
        return {ok,note:msg+"  d = "+length(j)+"    e|ΔV| = "+num(loss,4)+" eV"};
      }
    };
  });

  register("halflife","半秒の記録を補う","奇数秒離れ、早い方が4秒以内の記録を2つ選ぶ。ちょうど中間の半端な時刻に計器を読めたら、いくつだっただろう。",c=>{
    const r=pair(c.rows,(a,b)=>abs(a.x-b.x)%2===1&&min(a.x,b.x)<=4);
    if(!r)return {need:"4秒までの記録と別の記録の差を奇数秒にする。片方が偶数秒でもう一方が奇数秒ならよい。"};
    r.sort((a,b)=>a.x-b.x);
    const [a,b]=r.map(s=>s.ys[0]-20),target=(r[0].x+r[1].x)/2,mid=sqrt(a*b);
    const rate=i=>4*i+20,point=i=>[35+4.8*i,214-4.8*i];
    return {
      keys:r.map(s=>s.k),
      ask:"青い長方形の辺は背景を引いた2つの計数率。金の正方形を対角線に沿って動かし、はみ出る2つの面積を等しくする。右は中間の表示値で、毎秒4回刻みの最寄りの目盛に合わせよう。",
      hint:"等しい時間では正味の計数率に同じ比が掛かる。中間の正味の値を2乗すると最初と最後の積になる。表示値にするときに固定背景を戻そう。",
      axes:[axis("中間の表示値",40,0,i=>rate(i)+" s⁻¹")],
      draw([i],t){
        const [x,y]=point(i),X=35+1.2*a,Y=214-1.2*b,S=x-35;
        for(let m=0;m<=8;m++){
          L(35,214-24*m,227,214-24*m,steel,1);L(35+24*m,22,35+24*m,214,steel,1);
        }
        R(35,Y,X-35,214-Y,"#203e5b",blue,0);
        if(S){
          R(35,y,S,S,"#422f21",gold,0);
          R(35,max(Y,y),min(S,X-35),min(S,214-Y),"#253c3e","none",0);
          L(35,Y,X,Y,blue,2.5);L(X,Y,X,214,blue,2.5);
          L(35,y,x,y,gold,2.5);L(x,y,x,214,gold,2.5);
        }
        L(35,214,227,22,dim,1.4,true);
        C(35+S*t,214-S*t,4,gold);
        W(355,28,num(a)+" × "+num(b),blue,18);
        W(355,58,(4*i)+" × "+(4*i),gold,18);
        L(266,83,444,83,steel,2);
        W(355,108,target+" s",ink,20);
        W(355,139,4*i+" + 20",gold,18);
        R(266,160,178,13,steel);R(266,160,19.78,13,dim);
        if(i)R(285.78,160,158.22*i/40,13,gold);
        W(355,203,rate(i)+" s⁻¹",ink,22);
      },
      grips:()=>[rail(0,list(40,point),gold)],
      live:([i])=>target+" s   "+rate(i)+" s⁻¹    "+16*i*i+" / "+num(a*b)+" s⁻²",
      judge([i]){
        const ok=abs(4*i-mid)<=2+1e-8;
        const msg=ok?"同じ時間で同じ割合が残る。中間の正味の値は両端の幾何平均で、背景は減衰しない。":
          4*i<mid?"金の正方形の面積が小さく、中間の正味の計数率を低く見積もっている。":"金の正方形が大きい。等しい時間で減るのは同じ割合であって同じ回数ではない。";
        return {ok,note:msg+"  "+target+" s → "+rate(i)+" s⁻¹"};
      }
    };
  });

  register("millikan","2つの電圧で油滴を支える","油滴の電子数は固定。板間隔を保って必要な電子数が指定値の0.8倍以下と1.25倍以上になる2点を測る。高速で交互に接続して平均的に浮かせられるだろうか。",c=>{
    const q=c.target;
    const r=pair(c.rows,(a,b)=>a.x===b.x&&min(a.ys[0],b.ys[0])<=.8*q+1e-6&&max(a.ys[0],b.ys[0])>=1.25*q-1e-6);
    if(!r)return {need:"目標の電子数"+" "+q+"    n₁ ≤ "+num(.8*q)+"   n₂ ≥ "+num(1.25*q)+"   "+ "同じ板間隔で最大と最小の電圧を試す。両方とも小さすぎるなら板間隔を広げよう。"};
    r.sort((a,b)=>a.ys[0]-b.ys[0]);
    const [h,l]=r.map(s=>q/s.ys[0]),ratio=i=>(i*h+(40-i)*l)/40;
    const power=i=>num(2.5*i)+"%",pts=list(39,i=>turn(118,120,89,-PI/2+PI*i/20));
    const residual=i=>abs(ratio(i)-1);
    return {
      keys:r.map(s=>s.k),
      ask:"青が高い電圧。円盤の境界を動かし、一周の時間配分で平均電気力を有効な重さに近づける。高速なので一周での移動はわずかとする。",
      hint:"図のNは実際の電子数。各区間の電気力と有効な重さの比はNを測定した必要電子数で割った値。2つの力を時間の割合で平均しよう。",
      axes:[axis("高電圧をつなぐ割合",39,34,power)],
      draw([i],t){
        const angle=-PI/2+i*PI/20,z=ratio(i),s=60/max(1.1,z);
        C(118,120,91,steel,dim,2);
        P(arc(118,120,81,-PI/2,1.5*PI,72),gold,15);
        if(i)P(arc(118,120,81,-PI/2,angle,72),blue,15);
        for(const [m,p]of pts.entries())L(...p,...turn(118,120,m%5?93:99,-PI/2+m*PI/20),ink,1.4);
        L(118,120,...turn(118,120,80,-PI/2+2*PI*t),ink,4);
        C(118,120,59,bg,dim);
        W(118,98,r[0].z+" V",blue,17);W(118,121,power(i),ink,21);
        W(118,145,r[1].z+" V",gold,17);
        W(346,22,"N = "+q+" · d = "+r[0].x+" mm",ink,17);
        R(252,40,190,8,steel,blue,1);R(252,194,190,8,steel,gold,1);
        W(275,71,"+",blue,21);W(275,173,"−",gold,21);
        A(346,115,346,115-z*s,mint,4);A(346,127,346,127+s,gold,4);
        C(346,121,10,bg,ink,1.7);L(342,121,350,121,ink,2);
        W(346,222,"F̅ / G = "+num(z,3),mint,17);
      },
      grips:()=>[rail(0,pts,blue)],
      live:([i])=>"N = "+q+"   "+r[0].z+" V × "+power(i)+"    "+r[1].z+" V × "+power(40-i)+"   F̅ / G = "+num(ratio(i),4),
      judge([i]){
        const e=ratio(i)-1,ok=abs(e)<=min(residual(max(0,i-1)),residual(min(39,i+1)))+1e-9;
        const msg=ok?"電荷は整数個の電子のまま、強弱の電場を交互にかけて平均の合力をほぼ0にできた。":
          e<0?"平均電気力が弱く油滴が沈む。必要電子数が小さい方が強い電場だ。":"平均電気力が強い。高電圧をつなぐ時間を減らそう。";
        return {ok,note:msg+"  ΔF / G = "+pm(e*100,2)+"%"};
      }
    };
  });

  kit.inquiry.revise("millikan","油滴はいつ視線の高さに戻る？","極板間隔と油滴の電荷を保つ。静止に必要な電子数が実際の 0.8 倍以下と 1.25 倍以上になる条件を測ろう。低い電圧を1秒かけ、高い電圧に切り替える。",c=>{
    const q=c.target;
    const r=pair(c.rows,(a,b)=>a.x===b.x&&min(a.ys[0],b.ys[0])<=.8*q+1e-6&&max(a.ys[0],b.ys[0])>=1.25*q-1e-6);
    if(!r)return {need:"目標の電子数"+" "+q+"    n₁ ≤ "+num(.8*q)+"   n₂ ≥ "+num(1.25*q)+"   "+ "同じ板間隔で最大と最小の電圧を試す。両方とも小さすぎるなら板間隔を広げよう。"};
    r.sort((a,b)=>a.z-b.z);
    const [lo,hi]=r.map(s=>s.ys[0]),fall=n=>250*(1-q/n),rise=n=>250*(q/n-1);
    // Allow the half-unit in the last place of each four-significant-figure
    // reading. Both depth and return time increase with either relevant n.
    const ulp=n=>.5*10**(Math.floor(Math.log10(n))-3);
    const limits=[-1,1].map(sign=>{
      const depth=fall(lo+sign*ulp(lo));
      return [depth,1+depth/rise(hi+sign*ulp(hi))];
    });
    const fits=(k,x,half)=>x>=limits[0][k]-half-1e-8&&x<=limits[1][k]+half+1e-8;
    const depth=i=>5*i,time=j=>1+j/20,D=i=>depth(i)+" µm",T=j=>num(time(j))+" s";
    const Y=d=>36+.77*d,X=s=>143+77*s;
    return {
      keys:r.map(s=>s.k),
      ask:"余分な電子数 N = "+q+"。無電場では毎秒 250 µm 沈む。抵抗力は速さに比例し、加速時間は無視する。低電圧を1秒かけて高電圧に替える。光の線を1秒時の深さに、シャッターを元の高さに戻るまでの総時間に合わせよう。1目盛りは 5 µm、0.05 s。最も近い目盛りを選ぶ。",
      hint:"上向きの電気力は有効重量の N/n 倍。N は実際の電子数、n は静止に必要な数。まず 250 × (1 − N/n) で沈む速さを出し、上がる速さから戻る時間を求めよう。",
      axes:[axis("1秒後の深さ",44,0,D),axis("元の高さに戻るまでの総時間",62,0,T)],
      draw([i,j],t){
        const y=Y(depth(i)),x=X(time(j)),u=t*time(j);
        const z=u<=1?u:(time(j)-u)/(time(j)-1);
        const level=Y(0)+(y-Y(0))*z;
        W(55,15,"N = "+q,ink,18);
        // A cropped microscope view and a time record, not a lateral flight.
        R(47,26,74,188,"#102c46",steel,14);
        L(47,36,121,36,dim,2,true);
        for(let n=0;n<=220;n+=5){
          const h=Y(n);
          L(47,h,n%25?52:58,h,dim,1.3);
          if(n%50===0)W(24,h,n,ink,16);
        }
        W(57,225,"µm",dim,16);
        L(59,y,132,y,gold,2.6);C(77,level,7,gold,ink,1.5);C(75,level-2,2,ink);
        P([[102,y-8],[90,y],[102,y+8]],gold,1.5,bg,true);
        W(177,15,r[0].z+" V",gold,17);W(338,15,r[1].z+" V",mint,17);
        R(143,36,77,Y(220)-36,"#2f2b28",steel,1);
        R(220,36,3.1*77,Y(220)-36,"#102941",steel,1);
        for(const n of [50,100,150,200])L(143,Y(n),459,Y(n),steel,1.5,true);
        for(let n=0;n<=4;n++){
          L(X(n),36,X(n),Y(220),n===1?gold:steel,n===1?2:1.5,n!==1);
          W(X(n),224,n+(n===4?" s":""),ink,17);
        }
        stops(143,Y(220),X(4.1),Y(220),82,5,-6);
        L(143,36,459,36,dim,2);
        L(143,36,X(220/250),Y(220),dim,2.1,true);
        W(165,176,"0 V",dim,16);L(151,190,179,190,dim,2.1,true);
        L(121,y,141,y,gold,1.6,true);L(186,y,220,y,gold,1.6,true);
        L(143,36,220,y,gold,3.6);C(143,36,4,ink);
        if(j)L(220,y,x,36,mint,3.6);
        L(x,36,x,Y(220),mint,1.8,true);C(220,y,5,gold,bg);
        C(X(u),level,4.5,ink,bg);
      },
      grips:()=>[rail(0,line(44,112,Y(0),112,Y(220)),gold),rail(1,line(62,X(1),36,X(4.1),36),mint)],
      live:([i,j])=>"N = "+q+"     1 s → "+D(i)+"     0 µm → "+T(j),
      judge([i,j]){
        const down=fits(0,depth(i),2.5),end=fits(1,time(j),.025),ok=down&&end;
        const msg=ok?"油滴は沈んでから上がった。二つの変位は打ち消し合うが、戻る時間は1秒とは限らない。":
          !down&&depth(i)>=250*q/lo&&fall(lo)<250*q/lo?"低電圧でも電気力は上向きだ。有効重量から電気力を引き、無電場で沈む速さと比べよう。":
          !down?"まず1秒で折り返す深さを合わせよう。上向きの電気力が有効重量の一部を打ち消すので、無電場のときよりゆっくり沈む。":
          time(j)<=1?"高電圧に切り替えたとき、油滴はまだ下にある。シャッターを切るのはその後だよ。":
          time(j)<1+fall(lo)/rise(hi)?"シャッターが早すぎる。電気力が有効重量を上回る分で上がる速さが決まる。初めの1秒も忘れずに。":
          "シャッターが遅すぎる。戻る距離は同じだ。電気力が有効重量を上回るほど、短い時間で戻れる。";
        return {ok,note:msg+"  "+D(i)+"    "+T(j)};
      }
    };
  });

  register("rutherford","金原子核が受け取る運動量","90°より大きい散乱と小さい散乱を1回ずつ測る。小さい方の入射線を原子核の下側に移すと、角度の大きさは同じで下向きになる。重い原子核に移るわずかな運動エネルギーは無視する。",c=>{
    const r=pair(c.rows,(a,b)=>min(a.ys[0],b.ys[0])<90&&max(a.ys[0],b.ys[0])>90);
    if(!r)return {need:"片方が後方、もう片方が前方に散乱する記録を取る。両方とも戻ったら、入射線を遠ざけよう。"};
    r.sort((a,b)=>b.ys[0]-a.ys[0]);
    const [p,q]=r.map((s,i)=>(i?-1:1)*s.ys[0]*PI/180);
    const dx=2-cos(p)-cos(q),dy=-sin(p)-sin(q),phi=atan2(dy,dx)*180/PI,F=hypot(dx,dy);
    const len=i=>1+i/10,theta=j=>4*(j-6),tip=(i,j)=>turn(216,120,70*len(i),-theta(j)*PI/180);
    return {
      keys:r.map(s=>s.k),
      ask:"2粒子とも運動量1で右へ入射する。左図は飛び出す2方向。右の矢印を動かし、2つの金原子核が受け取る運動量の合計を大きさも角度も最寄りの目盛で示そう。",
      hint:"入射の合計は(2, 0)。出ていく2本の単位矢印を水平と垂直に分けて差し引こう。下向きの角度は負で数える。",
      axes:[axis("合計の運動量の大きさ",22,0,i=>num(len(i))+" p₀"),axis("合計の運動量の向き",12,12,j=>pm(theta(j))+"°")],
      draw([i,j],t){
        C(99,120,72,bg,steel,2);L(20,120,178,120,dim,1.6,true);L(99,45,99,195,dim,1.6,true);
        for(const [k,u]of [p,q].entries()){
          const [x,y]=turn(99,120,72,-u),col=k?gold:blue;
          L(x,120,x,y,col,1.4,true);L(x,y,99,y,col,1.4,true);
          A(99,120,x,y,col,3.4);C(99+(x-99)*t,120+(y-120)*t,4,col);
          W(97,k?216:22,pm(r[k].ys[0]*(k?-1:1))+"°",col,18);
        }
        post(99,120,ink,4);
        for(let z=0;z<=12;z++)L(216,120,...tip(22,z),z===6?dim:steel,z===6?1.8:1.2);
        for(let m=0;m<=22;m+=2)P(arc(216,120,len(m)*70,-PI*2/15,PI*2/15,36),steel,1.5);
        A(216,120,...tip(i,j),mint,4);post(216,120,mint,5);
        W(278,28,num(len(i))+" p₀",mint,20);W(278,212,pm(theta(j))+"°",mint,20);
      },
      grips:()=>[pad(0,1,grid(22,12,tip),mint)],
      live:([i,j])=>"Δp = "+num(len(i))+" p₀    "+pm(theta(j))+"°    ("+pm(len(i)*cos(theta(j)*PI/180),3)+", "+pm(len(i)*sin(theta(j)*PI/180),3)+") p₀",
      judge([i,j]){
        const angle=abs(theta(j)-phi)<=2.000001,ok=angle&&abs(len(i)-F)<=.0500001;
        const msg=ok?"向きが変わるだけでも運動量が移る。2つの原子核の反跳が粒子の運動量変化を補っている。":
          !angle?"向きを見直そう。出ていく粒子が合わせて上に偏れば、原子核は合わせて下に偏る。":"長さを見直そう。戻った粒子は左に飛ぶので入射の水平成分から負の値を引く。";
        return {ok,note:msg+"  Δp = "+num(len(i))+" p₀  "+pm(theta(j))+"°"};
      }
    };
  });

  register("blackbody","2つのスペクトルの山をそろえる","温度差800 K以上で、光度の比が1.5倍以内の星を2つ測る。同じ距離で比べると、同じ高さに描いた山は本当に同じだろうか。",c=>{
    const r=pair(c.rows,(a,b)=>abs(a.x-b.x)>=800&&max(a.ys[1],b.ys[1])<=1.5*min(a.ys[1],b.ys[1])+1e-9);
    if(!r)return {need:"低温で半径の大きい星と、高温で半径の小さい星を試そう。温度差は800 K以上で光度の比は1.5以内にする。"};
    const H=r.map(s=>s.ys[1]/s.ys[0]),peak=(i,j,k)=>H[k]*(i===k?j/32:1);
    const mismatch=(i,j)=>abs(peak(i,j,0)-peak(i,j,1));
    const target=min(...[0,1].map(i=>min(...list(32,j=>mismatch(i,j)))));
    const x=i=>117+246*i,point=(i,j)=>turn(x(i),101,69,PI+j*PI/32);
    const pct=j=>num(j/32*100,3)+"%";
    const profile=u=>(exp(4.965114)-1)/(exp(4.965114/u)-1)/u**5;
    return {
      keys:r.map(s=>s.k),
      ask:"下の2つのスペクトルの縦軸は同じ尺度。白い減光板をどちらかのレンズの弧に移し、弧に沿って透過率を変えて山の高さをできるだけそろえよう。",
      hint:"黒体の曲線はピーク波長を横方向の単位にすると形が同じ。山の高さは光度をピーク波長で割って比べよう。減光板は高さだけを下げる。",
      axes:[choice("減光板を使うレンズ",["青のレンズ","金のレンズ"]),axis("透過率",32,0,pct)],
      draw([i,j],t){
        for(const k of [0,1]){
          const c=k?gold:blue,[lambda,l]=r[k].ys,h=82*peak(i,j,k)/max(...H);
          P(arc(x(k),101,69,PI,2*PI),k===i?c:dim,3);
          for(let u=0;u<=32;u+=4)C(...point(k,u),2.8,c);
          W(x(k),69,k===i?pct(j):"100%",c,17);
          W(x(k),100,lambda+" nm",c,16);
          L(x(k)-98,218,x(k)+98,218,dim,1.5);
          for(const v of [1,2,3])L(x(k)-98,218-21*v,x(k)+98,218-21*v,steel,1.3,true);
          const at=u=>[x(k)-98+196*u,218-h*profile((120+1080*u)/lambda)];
          P(curve(72,at),c,2.8);
          C(...at((lambda-120)/1080),4,c);
          if(t<1)C(...at(t),3,ink);
        }
        L(240,22,240,221,dim,1.3,true);
      },
      grips:()=>[pad(0,1,grid(1,32,point),ink)],
      live:([i,j])=>"H₁ : H₂ = "+num(peak(i,j,0)/max(...H),3)+" : "+num(peak(i,j,1)/max(...H),3)+"    T = "+pct(j),
      judge([i,j]){
        const e=mismatch(i,j),ok=e<=target+1e-10;
        const msg=ok?"山の高さは波長の幅当たりの光の量で決まる。山が同じ高さでも曲線全体の面積は違ってよい。":
          H[i]<H[1-i]?"こちらの山はもともと低い。反対に移し、光度をピーク波長で割った値を比べよう。":
          peak(i,j,i)<H[1-i]?"減光しすぎて元の高い山が低くなった。":"山がまだ高い。減光で曲線全体は下がるがピークの位置は変わらない。";
        return {ok,note:msg+"  T = "+pct(j)+"   ΔH / Hₘₐₓ = "+num(100*e/max(...H),2)+"%"};
      }
    };
  });

  register("radiation-shielding","半円板の重なり","教材モデルで2枚を測る。薄い方は3〜6 cmでもう1枚は2 cm以上厚くする。両方を半円にし、円全体に均等に分布した平行信号に重ねる。",c=>{
    const r=pair(c.rows,(a,b)=>min(a.x,b.x)>=3&&min(a.x,b.x)<=6&&abs(a.x-b.x)>=2);
    if(!r)return {need:"まず厚さ3〜6 cmを試し、次に2 cm以上厚い板を測ろう。"};
    r.sort((a,b)=>a.x-b.x);
    const [a,b]=r.map(s=>(s.ys[0]-5)/160),T=r[0].ys[0];
    const rate=i=>5+160*((36-i)*(1+a*b)+i*(a+b))/72;
    const theta=i=>PI*(i/36-.5),edge=i=>turn(121,120,97,theta(i));
    const sector=(u,v,c)=>{if(v-u>1e-8)P([[121,120],...arc(121,120,98,u,v,52)],bg,1.4,c,true);};
    return {
      keys:r.map(s=>s.k),
      ask:"青い薄板は右半円に固定。金の厚板の端を回して、検出器の合計を、薄板だけで円全体を覆った記録に最も近づけよう。",
      hint:"各記録から毎秒5回の背景を引き、160で割ると透過率。重なりは積になり、隙間は全部通る。面積で平均した後に背景を1回だけ戻す。",
      axes:[axis("半円板の開き角",36,0,i=>i*5+"°")],
      draw([i],t){
        const phi=theta(i),x=121;
        sector(-PI/2,phi,"#265579");sector(phi,PI/2,"#70568b");sector(PI/2,phi+PI,"#79572c");
        sector(phi+PI,1.5*PI,"#162d40");
        C(x,120,98,"none",ink,2);L(x,22,x,218,blue,3);
        for(const n of [0,1])L(x,120,...turn(x,120,98,phi+n*PI),gold,3);
        for(let m=0;m<=36;m+=2)C(...turn(x,120,m%6?103:106,theta(m)),m%6?1.5:2.6,dim);
        post(x,120,ink,5);
        const parts=[["0",dim,36-i],["A",blue,i],["B",gold,i],["A+B",violet,36-i]];
        for(const [k,[name,col,n]]of parts.entries()){
          const y=32+39*k;
          W(273,y,name,col,17);
          R(303,y-6,78,12,steel);
          if(n)R(303,y-6,78*n/36,12,col);
          W(426,y,num(100*n/72,1)+"%",ink,16);
        }
        L(251,174,458,174,steel,2);
        W(352,202,5*i+"°    "+num(rate(i),2)+" s⁻¹",ink,18);
        if(t<1)C(...turn(x,120,63,phi+2*PI*t),3.5,ink);
      },
      grips:()=>[rail(0,list(36,edge),gold)],
      live:([i])=>"A "+r[0].x+" cm   B "+r[1].x+" cm    A+B "+num(100*(36-i)/72,1)+"%    "+num(rate(i))+" s⁻¹",
      judge([i]){
        const e=rate(i)-T,ok=abs(e)<=min(abs(rate(max(0,i-1))-T),abs(rate(min(36,i+1))-T))+1e-8;
        const msg=ok?"重なりが増えると反対側の隙間も広がる。同じ材料でも継ぎ目の位置で平均の信号は変わる。":
          e>0?"合計が強すぎる。重なりの反対側に同じ大きさの隙間ができ、そこでは減衰しない。":"合計が弱すぎる。2枚がぴったりつながるほど隙間が小さくなる。";
        return {ok,note:msg+"  ΔR = "+pm(e,3)+" s⁻¹"};
      }
    };
  });

  register("cathode-ray-em","2枚の写真の交点を探す","半径の違う2枚の写真を向かい合わせに重ねる。発射口は7 cm離れ、ともに下の線から真上へ出て、左は右に、右は左に曲がる。",c=>{
    const r=pair(c.rows,(a,b)=>a.ys[0]!==b.ys[0]);
    if(!r)return {need:"別の設定で異なる半径を測ろう。電圧を4倍、磁場を2倍にすると変化が相殺される。"};
    const [a,b]=r.map(s=>s.ys[0]),u=i=>.4+.1*i,v=j=>.5+.1*j;
    const mark=(i,j)=>[100+40*u(i),200-40*v(j)];
    const trial=(i,j,k)=>{const x=k?7-u(i):u(i);return (x*x+v(j)**2)/(2*x);};
    const errors=(i,j)=>[hypot(u(i)-a,v(j))-a,hypot(u(i)+b-7,v(j))-b];
    return {
      keys:r.map(s=>s.k),
      ask:"白い針を2つの軌道が交わるはずの位置へ動かす。針を通る円弧が仮に描かれる。青と金をそれぞれ測定した円に合わせよう。1目盛0.1 cm。",
      hint:"円の中心は下の線上で発射口から内側に半径だけ進んだ点。針先と中心の距離も半径になる。各誤差はマスの対角線の半分まで。",
      axes:[axis("左の発射口からの水平距離",62,31,i=>num(u(i))+" cm"),axis("写真上の高さ",25,25,j=>num(v(j))+" cm")],
      draw([i,j],t){
        for(let n=0;n<=7;n++)L(100+40*n,46,100+40*n,200,steel,1.3);
        for(let n=0;n<=3;n++)L(100,200-40*n,380,200-40*n,steel,1.3);
        L(100,200,380,200,dim,1.6);stops(100,200,380,200,70,10,7);
        const [x,y]=mark(i,j);
        for(let k=0;k<2;k++){
          const p=k?380:100,n=k?-1:1,h=trial(i,j,k),c=k?gold:blue;
          const angle=2*atan2(k?7-u(i):u(i),v(j));
          const at=z=>[p+n*40*h*(1-cos(angle*z)),200-40*h*sin(angle*z)];
          P(curve(48,at),c,3);
          C(...at(t),4,ink);R(p-9,204,18,20,steel,c,2);
          const center=p+n*40*r[k].ys[0];
          post(center,200,c,4);L(center,200,x,y,c,1.5,true);
          W(p,17,"d = "+num(hypot(x-center,200-y)/40,3)+" cm",c,16);
        }
        L(x,y,x,200,dim,1.3,true);
        W(240,222,"7 cm",ink,17);
      },
      grips:([i,j])=>[handle([0,1],...mark(i,j),(a,p,f)=>[snap(i+(p[0]-f[0])/4,62),snap(j-(p[1]-f[1])/4,25)],ink)],
      live:([i,j])=>"("+num(u(i))+", "+num(v(j))+") cm    d₁ / d₂ = "+num(a+errors(i,j)[0],3)+" / "+num(b+errors(i,j)[1],3)+" cm",
      judge([i,j]){
        const [l,r]=errors(i,j),d=.05*sqrt(2),ok=max(abs(l),abs(r))<=d+1e-8;
        const msg=ok?"発射口も円の中心も異なる。交点は2つの半径を満たすが、電子が同時に着くとは限らない。":
          abs(l)>d?"まず青の破線を見よう。針から左の円の中心までの距離は1つ目の半径になる。":"右側も合わせよう。金の破線は右の円の中心から測る。";
        return {ok,note:msg+"  Δr = "+pm(l,3)+" / "+pm(r,3)+" cm"};
      }
    };
  });

  register("spectroscopy","直接遷移の光を同じ穴に通す","連続して下がれる2つの遷移を探す。長波側を間隔1200 nmの格子の1次光で見る。同じ原子が直接下の準位まで光を出して移れるなら、どの間隔の格子に替える？",c=>{
    const levels=[[-1,-3],[-3,-6.1],[-.5,-2],[-1.2,-3.7],[-2,-6]];
    const follows=(a,b)=>levels[a.i][1]===levels[b.i][0];
    const r=pair(c.rows,(a,b)=>follows(a,b)||follows(b,a));
    if(!r)return {need:"片方の終点がもう片方の始点になるように測ろう。測定の順はどちらでもよい。"};
    if(!follows(...r))r.reverse();
    const [a,b]=r.map(s=>s.ys[0]),direct=1/(1/a+1/b),m=c.variant+1,s=max(a,b)/1200;
    const pitch=i=>225+25*i,lambda=i=>s*pitch(i)/m;
    const tooth=i=>[42+.268*pitch(i),201];
    return {
      keys:r.map(s=>s.k),
      ask:"下の格子の右端の線を引く。丸い穴は長波側の1次光の方向に固定。直接遷移の光が右図のm次で同じ方向に出るよう、25 nm刻みの最寄りを選ぼう。",
      hint:"2回の発光で足すのはエネルギー。1240を波長で割ればeVになる。垂直入射ではm×波長÷格子間隔が回折角の正弦なので、交換後もこの比を保つ。",
      axes:[axis("格子の間隔",49,39,i=>pitch(i)+" nm")],
      draw([i],t){
        const [x,y]=tooth(i),dx=86*s,dy=86*sqrt(1-s*s);
        for(const k of [0,1]){
          const h=64+224*k,col=k?gold:blue;
          L(h,19,h,146,dim,1.5,true);A(h,140,h,101,ink,2.5);
          const d=k?pitch(i):1200;
          for(let n=-3;n<=3;n++)L(h+n*d/114,91,h+n*d/114,102,col,2.3);
          A(h,96,h+dx,96-dy,col,3);post(h+dx,96-dy,col,5);
          C(h+dx*t,96-dy*t,3,ink);
          W(h+100,98,"m = "+(k?m:1),col,18);W(h+100,127,(k?num(lambda(i),1):max(a,b))+" nm",col,17);
        }
        L(240,19,240,149,steel,2);
        R(25,167,430,60,bg,steel,5);
        for(let n=0;n<=10;n++)L(42+n*(x-42)/10,177,42+n*(x-42)/10,218,gold,2.6);
        L(42,201,x,201,gold,1.3,true);
        W(240,155,pitch(i)+" nm",gold,16);
      },
      grips:()=>[rail(0,list(49,tooth),gold)],
      live:([i])=>"m = "+m+"   d = "+pitch(i)+" nm   λ = "+num(lambda(i),2)+" nm",
      judge([i]){
        const e=lambda(i)-direct,ok=abs(e)<=12.5*s/m+1e-8;
        const msg=ok?"直接遷移の光子エネルギーは2回の和で、波長は両方より短い。格子間隔を合わせると同じ方向で受け取れる。":
          e>0?"この間隔で受ける波長はまだ長く、光子エネルギーが足りない。":"穴に届く波長が短すぎる。次数が大きいほど同じ方向に必要な格子間隔は広い。";
        return {ok,note:msg+"  m = "+m+"  λ = "+num(lambda(i))+" nm"};
      }
    };
  });

  register("solar-cell","パネルを列ごとに2つの学校へ","2校の等価日照時間はともに3時間以上で長さは違う。それぞれの発電量を測り、同じパネルの分割できない4列を2校へ配る。",c=>{
    const r=pair(c.rows,(a,b)=>min(a.z,b.z)>=3&&a.z!==b.z);
    if(!r)return {need:"日照3時間以上の異なる条件で1回ずつ測ろう。パネルの枚数は違ってよい。"};
    const E=r.map(s=>s.ys[0]/s.x),need=c.target/2;
    const x=i=>94+i*146,y=j=>47+j*48;
    const tally=a=>{
      const n=[0,0,0];for(const [k,q]of a.entries())n[q]+=1<<k;
      const A=n[0]*E[0],B=n[2]*E[1];
      return {A,B,total:n[0]+n[2],enough:min(A,B)+1e-9>=need};
    };
    let few=Infinity;
    for(let s=0;s<81;s++){
      const f=tally(list(3,i=>Math.floor(s/3**i)%3));if(f.enough)few=min(few,f.total);
    }
    const demand=num(need)+" kWh";
    return {
      keys:r.map(s=>s.k),
      ask:"列ごとに左の学校、右の学校、中央の倉庫へ動かす。各校とも1日当たり次の電力量を確保し、使う合計枚数を最小にしよう。"+" "+demand,
      hint:"発電量をパネルの枚数で割り、各校に最低何枚必要か考えよう。列ごとに運び、倉庫の列は発電しない。",
      axes:[1,2,4,8].map(n=>choice(n+" "+ "枚の列",["左の学校","倉庫","右の学校"],1)),
      draw(a,t){
        const f=tally(a);
        W(94,18,"A "+r[0].z+" h",blue,17);W(240,18,"倉庫",dim,19);W(386,18,"B "+r[1].z+" h",gold,17);
        for(let k=0;k<4;k++){
          const u=x(a[k]),v=y(k),count=1<<k,w=12*count,col=[blue,dim,gold][a[k]];
          L(75,v,405,v,steel,1.5,true);
          for(let j=0;j<3;j++)C(x(j)+54,v,4,steel,dim,1);
          R(u-55,v-15,109,30,bg,col,3);
          for(let h=0;h<count;h++){
            const z=u-w/2+12*h;
            R(z,v-11,10,22,"#203e5b",col,1);
            L(z,v,z+10,v,col,1);
            if(a[k]!==1)L(z,v-10+20*t,z+10,v-10+20*t,ink,1.2);
          }
          W(26,v,count,ink,17);
        }
        W(94,220,num(f.A)+" kWh",blue,17);W(240,220,"× "+f.total,ink,17);W(386,220,num(f.B)+" kWh",gold,17);
      },
      grips:()=>list(3,k=>rail(k,list(2,j=>[x(j)+54,y(k)]),mint)),
      live:a=>{const f=tally(a);return "A "+num(f.A)+" kWh   B "+num(f.B)+" kWh    N = "+f.total;},
      judge(a){
        const f=tally(a),ok=f.enough&&f.total===few;
        const msg=ok?"日照が違うので列の配分で各校の発電量が変わる。必要な枚数で両方を満たせた。":
          f.A<need-1e-9?"左の学校が足りない。最初の記録から1枚当たりの発電量を求めよう。":
          f.B<need-1e-9?"右の学校が足りない。2校は別々に達成する必要がある。":"両方とも足りた。列を組み替えると使う枚数を減らせる。";
        return {ok,note:msg+"  A "+num(f.A)+" kWh   B "+num(f.B)+" kWh"};
      }
    };
  });

  register("geiger-statistics","2回の測定にどう重みを付けるか","同じ一定の信号を独立に2回数える。長い方の時間は短い方の2倍以上にし、2つの毎秒の計数率からより安定した推定値を作ろう。",c=>{
    const r=pair(c.rows,(a,b)=>max(a.x,b.x)>=2*min(a.x,b.x));
    if(!r)return {need:"短い時間で測り、もう1回は2倍以上長く測ろう。"};
    r.sort((a,b)=>a.x-b.x);
    const [a,b]=r.map(s=>s.ys[0]);
    const w=i=>i/32,sigma=i=>hypot(a*w(i),b*(1-w(i))),pct=v=>num(v*100,3)+"%";
    const point=i=>[40+180*w(i),207-180*b*(1-w(i))/a];
    return {
      keys:r.map(s=>s.k),
      ask:"白線上で点を動かし、2回の計数率の重みを配分する。独立な2つの誤差は直角をなす青と金の辺のように合成される。緑の線が最短の目盛を探そう。",
      hint:"各辺は相対標準偏差にその重みを掛けた長さ。緑の線は白線と直角に近いほど短い。長時間の側は安定するので重みを大きくしよう。",
      axes:[axis("短時間測定の重み",32,32,i=>pct(w(i)))],
      draw([i],t){
        const [x,y]=point(i);
        L(40,27,40,207,dim,1.5);L(40,207,226,207,dim,1.5);
        L(...point(0),...point(32),ink,2);
        for(let n=0;n<=32;n++)C(...point(n),n%4?1.25:2.7,ink);
        L(40,207,x,207,blue,5);L(x,207,x,y,gold,4);L(40,207,x,y,mint,3);
        const h=hypot(x-40,207-y);
        P(arc(40,207,h,-PI/2,-PI/2+t*PI/2),mint,1.2);
        post(40,207,mint,4);
        for(const [k,s]of r.entries()){
          const col=k?gold:blue,z=42+65*k;
          W(355,z,s.x+" s   "+s.ys[0]+"%",col,17);
          W(355,z+25,"× "+pct(k?1-w(i):w(i)),col,17);
        }
        L(272,157,439,157,dim,1.5);
        W(355,192,"σ/μ = "+num(sigma(i),3)+"%",mint,18);
      },
      grips:()=>[rail(0,list(32,point),ink)],
      live:([i])=>"w("+r[0].x+" s) = "+pct(w(i))+"    w("+r[1].x+" s) = "+pct(1-w(i))+"    σ/μ = "+num(sigma(i),4)+"%",
      judge([i]){
        const v=sigma(i),ok=v<=min(sigma(max(0,i-1)),sigma(min(32,i+1)))+1e-9;
        const msg=ok?"長く数えると相対的なばらつきは小さい。時間の比で合わせると全事象をまとめて数えるのと同じになる。":
          sigma(min(i+1,32))<v?"短時間の重みが小さすぎる。独立な短い測定にも情報がある。":"短い方の重みが大きすぎる。平均の計数率は同じでも推定の不確かさは異なる。";
        return {ok,note:msg+"  σ/μ = "+num(v,4)+"%"};
      }
    };
  });

  register("atom-structure","電子をどこに渡すか","異なる元素で正味の電荷が3単位以上違う2つの記録を探す。2つの原子と電子の貯蔵槽を合わせて電子28個にする。電荷だけを数え、イオンの安定性は考えない。",c=>{
    const r=pair(c.rows,(a,b)=>a.x!==b.x&&abs(a.ys[0]-b.ys[0])>=3);
    if(!r)return {need:"酸素とマグネシウムを比べよう。電子数を同じにして電荷の差を見よう。"};
    const name=r.map(s=>["O","Na","Mg"][s.i]),goal=c.target;
    const ports=[[101,104],[379,104],[240,165]],count=([i,j])=>[i+6,j+6,16-i-j];
    const charge=([i,j])=>[r[0].x-i-6,r[1].x-j-6];
    function dock(k){
      const positions=ports.filter((_,n)=>n!==k);
      const place=handle(k===0?[0,1]:[1,0],...ports[k],(a,[x,y],f)=>{
        const dest=ports.findIndex(([u,v])=>hypot(x-f[0]+ports[k][0]-u,y-f[1]+ports[k][1]-v)<=39);
        if(dest<0||dest===k)return a;
        const n=count(a);
        if(n[k]<=(k===2?0:6)||n[dest]>=(dest===2?16:14))return a;
        n[k]--;n[dest]++;
        return [n[0]-6,n[1]-6];
      },[blue,gold,mint][k],{name:k<2?name[k]+" e⁻":"貯蔵槽の電子"});
      return {...place,targets:positions};
    }
    return {
      keys:r.map(s=>s.k),
      ask:"輪から別の輪へ電子を1個ずつドラッグする。2つの輪を順に押してもよい。両方の原子で次の電荷にしよう。各原子は電子6〜14個を持てる。微調整では貯蔵槽とやり取りする。"+"  Q/e = "+pm(goal),
      hint:"電子が1個増えると正味の電荷は1減り、陽子数は変わらない。片方で減らしもう片方で増やすなら直接渡せる。",
      axes:r.map((s,k)=>axis(name[k]+" e⁻",8,s.z-6,n=>String(n+6))),
      draw(a,t){
        const n=count(a),q=charge(a);
        P(ports,dim,2,"none",true);
        W(240,27,"Q/e = "+pm(goal),ink,17);
        for(const k of [0,1,2]){
          const [x,y]=ports[k],col=[blue,gold,mint][k],m=k<2?7:8;
          if(k===2)W(240,137,"e⁻ × "+n[2],col,16);
          else{
            W(x,22,name[k]+" · Z = "+r[k].x,col,17);
            W(x,156,"e⁻ × "+n[k],ink,17);
            W(x,184,"Q/e = "+pm(q[k]),col,17);
          }
          const top=k<2?49:198;
          for(let p=0;p<m*2;p++){
            const u=x+16*((p%m)-(m-1)/2),v=top+18*Math.floor(p/m);
            C(u,v,5.5,p<n[k]?col:bg,p<n[k]?col:steel,1.6);
            if(p<n[k])L(u-2.6,v,u+2.6,v,bg,1.8);
          }
          C(x,y,15,bg,col,1.5);
          if(t<1)C(x,y,18+5*t,"none",col,1.3);
        }
      },
      grips:()=>[dock(0),dock(1),dock(2)],
      live:a=>{const [A,B,D]=count(a),[x,y]=charge(a);return name[0]+" "+pm(x)+" e   "+name[1]+" "+pm(y)+" e    e⁻  "+A+" + "+B+" + "+D+" = 28";},
      judge(a){
        const [x,y]=charge(a),ok=x===goal&&y===goal;
        const msg=ok?"両方の正味の電荷は同じでも電子数は違う。陽子数は元素で決まり、電子は3か所を移動しただけだ。":
          x>goal||y>goal?"正の側に大きすぎる原子がある。電子を渡すと電荷は1単位減る。":"電子が多すぎる原子がある。1個取ると正の電荷が1単位増える。";
        return {ok,note:msg+"  "+name[0]+" "+pm(x)+" e   "+name[1]+" "+pm(y)+" e"};
      }
    };
  });

  register("bohr-hydrogen","水素の光で2方向に定在波を作る","水素のスペクトル線を2本測り、低いエネルギーの光を横方向の2枚の鏡の間に、もう一方を縦方向に置く。各辺に半波を10個まで入れ、指定の縦横比を作れる組を探そう。",c=>{
    const aspect=c.variant===2?2:1,grow=c.variant===1;
    const close=(a,b)=>abs(a/b/aspect-1)<=.002;
    const fits=(p,q)=>{
      const a=min(p.ys[0],q.ys[0]),b=max(p.ys[0],q.ys[0]);
      for(let i=1;i<=10;i++)for(let j=1;j<=10;j++)if(close(i/a,j/b))return true;
      return false;
    };
    const r=pair(c.rows,fits);
    if(!r)return {need:"まず第3準位を始点か終点とする2つの遷移を試す。エネルギー比が小さな整数の比に近いと鏡の枠に収まりやすい。"};
    r.sort((a,b)=>a.ys[0]-b.ys[0]);
    const [a,b]=r.map(s=>620/s.ys[0]),x=i=>(i+1)*a,y=j=>(j+1)*b;
    const wide=b/a<.23,step=wide?40:18;
    const end=(i,j)=>[38+(i+1)*step,209-step*(j+1)*b/a];
    let best=grow?0:Infinity;
    for(let i=0;i<10;i++)for(let j=0;j<10;j++)if(close(x(i),y(j)))best=grow?max(best,x(i)):min(best,x(i));
    const shape=aspect===2?"幅が高さの2倍になる最小の長方形":grow?"最大の正方形":"最小の正方形";
    return {
      keys:r.map(s=>s.k),
      ask:"右上の角を動かす。幅と高さには半波を整数個ずつ入れ、幅と高さの比の相対誤差は0.2%以内にする。目標は"+" "+shape+"。",
      hint:"鏡面は電場の節になる。620を光子エネルギーのeV数で割れば半波長のnm数が分かる。同じ長さならエネルギーの高い方が多くの半波を入れられる。枠の中は同じ縮尺で、外の拡大図では波を数えよう。",
      axes:[axis("横方向の半波の数",9,9,i=>String(i+1)),axis("縦方向の半波の数",9,5,j=>String(j+1))],
      draw([i,j],t){
        const [u,v]=end(i,j),gain=.68+.32*cos(2*PI*t);
        for(let m=0;m<10;m++){
          L(38+step*(m+1),wide?117:29,38+step*(m+1),209,steel,1);
          const y=end(0,m)[1];L(38,y,38+step*10,y,steel,1);
        }
        R(38,v,u-38,209-v,bg,ink,0);L(38,v,u,v,dim,3);L(u,v,u,209,dim,3);
        const y0=(209+v)/2,x0=(38+u)/2;
        P(curve(90,z=>[38+z*(u-38),y0+min(8,(209-v)*.35)*gain*sin(z*(i+1)*PI)]),blue,2.3);
        P(curve(90,z=>[x0+6*gain*sin(z*(j+1)*PI),v+z*(209-v)]),gold,2.3);
        L(38,209,u,209,blue,3);L(38,209,38,v,gold,3);
        for(let k=0;k<2;k++){
          const col=k?gold:blue,h=20+(wide?0:89*k),cx=wide?119+242*k:351,n=k?j+1:i+1;
          W(cx,h,(k?"↕ ":"↔ ")+n+" × "+num(k?b:a,1)+" nm",col,17);
          L(cx-90,h+29,cx+90,h+29,steel,1.6,true);
          for(const x0 of [cx-90,cx+90])L(x0,h+16,x0,h+42,dim,3);
          P(curve(96,z=>[cx-90+180*z,h+29-10*gain*sin(z*n*PI)]),col,2.5);
          W(cx,h+58,"= "+num(k?y(j):x(i),1)+" nm",ink,17);
        }
        W(wide?240:351,wide?102:211,num(x(i)/y(j),4)+" : 1",mint,19);
      },
      grips:()=>[pad(0,1,grid(9,9,end),mint)],
      live:([i,j])=>"↔ "+num(x(i))+" nm   ↕ "+num(y(j))+" nm    "+num(x(i)/y(j),4)+" : 1",
      judge([i,j]){
        const w=x(i)/y(j),match=close(x(i),y(j)),ok=match&&abs(x(i)-best)<1e-8;
        const msg=ok?"どちらの鏡も定在波の節に合った。高エネルギーの光ほど波長が短く、同じ長さに多くの半波が収まる。":
          match?"比は合った。別の半波の組で求める大きさにできないか確かめよう。":
          w>aspect?"幅が広すぎる。横方向の半波は縦より長い。":"幅が狭すぎる。半波の数に加えて実際のnm数も比べよう。";
        return {ok,note:msg+"  "+num(w,4)+" : 1"};
      }
    };
  });

  register("matter-wave","しま写真2枚から一様な濃さを作る","電子の波長が違い、しまの間隔が同じ2つの記録を探す。独立に撮影した画像は明るさが正弦状に変化し、平均とコントラストが等しい。",c=>{
    const r=pair(c.rows,(a,b)=>a.ys[1]!==b.ys[1]&&a.ys[0]===b.ys[0]);
    if(!r)return {need:"加速電圧を上げてスクリーンを遠ざける。間隔の表示が同じで波長の違う2点を探そう。"};
    const D=r[0].ys[0],theta=i=>(i-8)*PI/60,z=j=>(j-15)/20;
    const arm=i=>turn(126,120,98,theta(i)-PI/2);
    const push=(i,j)=>turn(126,120,90*z(j),theta(i));
    const worst=(i,j)=>{
      const gap=2*102*abs(sin(theta(i)/2))/90;
      return sin(PI*min(.5,abs(abs(z(j))-.5)+gap));
    };
    return {
      keys:r.map(s=>s.k),
      ask:"青と金の線は明線。上の金の輪で2枚目を回し、金の破線に沿って平行移動する。右の3本の明るさを平らにし、円内のどこでも残るコントラストを元の12%以内にしよう。",
      hint:"別々の画像で足すのは明るさ。片方の明線をもう片方の暗線に重ねる。中央だけでなく上下でも合わせよう。",
      axes:[axis("金の画像の回転",16,0,i=>pm(3*(i-8))+"°"),axis("法線方向の移動",30,15,j=>pm(D*z(j),5)+" mm")],
      draw([i,j],t){
        const a=theta(i),s=z(j);
        C(126,120,102,bg,dim,2);
        for(const [u,k,col]of [[0,0,blue],[a,s,gold]]){
          for(let n=-2;n<=2;n++){
            const d=90*(n+k);
            if(abs(d)>102)continue;
            const [x,y]=turn(126,120,d,u),r=sqrt(102**2-d**2);
            L(...turn(x,y,-r,u+PI/2),...turn(x,y,r,u+PI/2),col,3.5);
          }
        }
        L(...turn(126,120,-101,a),...turn(126,120,101,a),gold,1.8,true);
        P(arc(126,120,98,-PI/2-PI*8/60,-PI/2+PI*8/60),gold,3);
        for(const [k,y]of [-66,0,66].entries()){
          const h=38+63*k;
          const sample=u=>{
            const x=150*(u-.5);
            return [265+182*u,h-11*(cos(2*PI*x/90)+cos(2*PI*((x*cos(a)+y*sin(a))/90-s)))];
          };
          L(265,h,447,h,dim,1.4,true);P(curve(76,sample),mint,2.6);C(...sample(t),3,mint);
        }
        W(355,211,"Δx = "+D+" mm",ink,17);
      },
      grips:([i])=>[rail(0,list(16,arm),gold),rail(1,list(30,j=>push(i,j)),ink)],
      live:([i,j])=>"θ = "+pm((i-8)*3)+"°   δ = "+pm(D*z(j),5)+" mm    Cₘₐₓ = "+num(100*worst(i,j),1)+"%",
      judge([i,j]){
        const c=worst(i,j),ok=c<=.12+1e-9;
        const msg=ok?"2枚の明暗が補い合って重ねた画像からしまが消えた。各写真の電子の干渉は残り、電子の波長も異なる。":
          i!==8?"上下で明暗が同時に消えていない。まず明線を平行にそろえよう。":"向きは平行。明線をもう一方の明線の中間へ移そう。左右どちらでもよい。";
        return {ok,note:msg+"  Cₘₐₓ = "+num(100*c,1)+"%"};
      }
    };
  });

  register("x-ray-tube","中間のフィルムの管電圧を復元する","モデルの分光器で、比が1.5倍以上になる2つの管電圧を測る。管電圧の記録がないフィルムの短波長端は、この2枚のちょうど中間にある。",c=>{
    const r=pair(c.rows,(a,b)=>max(a.x,b.x)>=1.5*min(a.x,b.x));
    if(!r)return {need:"管電圧の比を1.5以上にして2つの短波長端を離そう。"};
    const possible=c.zs.filter(k=>r.every(q=>abs(q.ys[0]-1240/q.x-k)<.005));
    if(possible.length!==1)return {need:"さらに離れた組を探し、同じ零点で両方の測定に合うか調べよう。"};
    r.sort((a,b)=>a.x-b.x);
    const [a,b]=r,d=possible[0],mid=(a.ys[0]+b.ys[0])/2,D=(b.x-a.x)/30;
    const X=z=>245+354*(z-mid)/(a.ys[0]-b.ys[0]+20),V=j=>a.x+D*j;
    const read=(i,j)=>1240/V(j)+i-5,pt=(i,j)=>[X(read(i,j)),158-4*j];
    return {
      keys:[a.k,b.k],
      ask:"下の金の台で計器の一定のずれを再現して曲線を青い2点に通す。白い点を曲線に沿って動かし、短波長端が破線に来る管電圧を最も近い目盛で予測しよう。",
      hint:"縦軸は管電圧、横軸は波長の表示。1240を管電圧のkV数で割り、零点のずれを足すと表示のpm数になる。波長の中点が管電圧の平均とは限らない。",
      axes:[axis("零点のずれ",10,10,i=>pm(i-5)+" pm"),axis("中間の管電圧",30,30,j=>num(V(j),3)+" kV")],
      draw([i,j],t){
        const [x,y]=pt(i,j);
        L(45,159,453,159,dim,1.7);L(45,159,45,34,dim,1.7);L(245,29,245,159,ink,1.7,true);
        for(let k=0;k<=30;k+=5)L(45,158-4*k,453,158-4*k,steel,1);
        W(31,18,"kV",dim,16);W(447,178,"pm",dim,16);
        P(curve(72,u=>pt(i,30*u)),gold,3);
        for(let k=0;k<=30;k++)C(...pt(i,k),k%5?1.4:2.5,gold);
        post(X(a.ys[0]),158,blue,7);post(X(b.ys[0]),38,blue,7);
        L(x,159,x,y,mint,1.6,true);C(...pt(i,j*t),4,mint);
        W(227,17,num(V(j),3)+" kV · "+num(read(i,j),2)+" pm",ink,16);
        L(25,191,453,191,steel,1.6);
        W(132,213,"Δλ = "+pm(i-5)+" pm",gold,19);
        L(285,211,445,211,gold,3);stops(285,211,445,211,10,5,8);
      },
      grips:([i])=>[rail(0,line(10,285,211,445,211),gold),rail(1,list(30,j=>pt(i,j)),ink)],
      live:([i,j])=>"Δλ = "+pm(i-5)+" pm    V = "+num(V(j),3)+" kV    λ = "+num(read(i,j),3)+" pm",
      judge([i,j]){
        const matched=i-5===d,ok=matched&&abs(V(j)-1240/(mid-d))<=D/2+1e-9;
        const msg=ok?"同じ零点で2枚を説明できた。真の波長は管電圧に反比例するため、短波長端が中央でも管電圧は低い側に寄る。":
          !matched?"曲線が青の2点を通っていない。それぞれの表示から理論上の短波長端を引くと同じ符号付きの差が残る。":
          read(i,j)>mid?"表示波長が長すぎる。曲線に沿って管電圧が高い方へ動かそう。":"表示波長が短すぎる。曲線に沿って管電圧が低い方へ動かそう。";
        return {ok,note:msg+"  "+num(V(j),3)+" kV   "+num(read(i,j))+" pm"};
      }
    };
  });

  register("mass-energy","エネルギーが移ると箱はどうなる？","2種類の蓄積エネルギーを選ぶ。思考実験では両方とも密閉箱の中にあり、直交する2方向に移る。エネルギーを含む全質量は1 kg。外力と回転はなく、前後は静止とする。",c=>{
    const r=pair(c.rows);
    if(!r)return {need:"単位や電力の異なるカードをもう1枚選び、相当する質量を読もう。"};
    const [dx,dy]=[[1,1],[-1,.5],[.5,-1]][c.variant];
    const tx=-dx*r[0].ys[0],ty=-dy*r[1].ys[0],v=i=>5*(i-23),label=i=>pm(v(i))+" fm";
    const pt=(i,j)=>[351+.84*v(i),120-.84*v(j)];
    return {
      keys:r.map(s=>s.k),
      ask:"青が1つ目、金が2つ目で、矢印は箱に対するエネルギーの移動。右図の箱の中心を動かし、箱自体の微小な移動を示す。右と上が正で各軸5 fm刻み。",
      hint:"全エネルギーが保存されるので全質量は変わらず、系の重心も動かない。箱内で質量換算1 pgのエネルギーが1 m移れば、全体1 kgが逆向きに1 fmずれる。",
      axes:[axis("箱の右向き変位",46,23,label),axis("箱の上向き変位",46,23,label)],
      draw([i,j],t){
        const [x,y]=pt(i,j),h=351+(x-351)*t,k=120+(y-120)*t;
        card(23,33,174,174);
        const u=73*dx,v=73*dy;
        A(110-u,120,110+u,120,blue,4);A(110,120+v,110,120-v,gold,4);
        C(110+u*(2*t-1),120,5,blue);C(110,120-v*(2*t-1),5,gold);
        W(110,17,"x  "+pm(dx)+" m",blue,16);
        W(110,223,"y  "+pm(dy)+" m",gold,16);
        for(let n=-4;n<=4;n++){
          const X=351+n*21,Y=120+n*21;
          L(249,Y,453,Y,n?steel:dim,1.5);L(X,18,X,222,n?steel:dim,1.5);
        }
        L(351,120,h,k,mint,2,true);
        R(h-14,k-14,28,28,bg,mint,3);
        post(351,120,ink,4);
        L(220,22,220,218,steel,2);
        W(468,120,"x",ink,16);W(236,22,"y",ink,16);
      },
      grips:([i,j])=>[handle([0,1],...pt(i,j),(a,p,f)=>[snap(i+(p[0]-f[0])/4.2,46),snap(j-(p[1]-f[1])/4.2,46)],mint)],
      live:([i,j])=>"Δx = "+label(i)+"    Δy = "+label(j)+"    ΔM = 0 kg",
      judge([i,j]){
        const x=abs(v(i)-tx)<=2.500001,y=abs(v(j)-ty)<=2.500001,ok=x&&y;
        const msg=ok?"外とエネルギーをやり取りせず、全質量は変わらない。内部でエネルギーが動くと箱が逆向きにずれて全体の重心が保たれる。":
          !x?"最初の記録を見よう。青のエネルギーに相当する質量と水平移動の積を箱が逆向きに補う。":"次は2つ目。箱の上下の移動は金の矢印と逆向きで、移動距離も関係する。";
        return {ok,note:msg+"  Δx = "+label(i)+"   Δy = "+label(j)};
      }
    };
  });

  register("nuclear-chain-reaction","2つのリレーと合流橋","数学の分岐モデルで、5世代後に100未満と200超の2つを測る。最初の100個をその2経路に分け、途中で一度だけ合流させる。",c=>{
    const r=pair(c.rows,(a,b)=>min(a.ys[0],b.ys[0])<100&&max(a.ys[0],b.ys[0])>200);
    if(!r)return {need:"まず減るリレーを測り、さらに5世代後に200を超えるリレーを測ろう。"};
    r.sort((a,b)=>a.ys[0]-b.ys[0]);
    const [a,b]=r.map(s=>s.ys[0]/100),weight=i=>i/20;
    const mult=(i,h)=>weight(i)*a**(h/5)+(1-weight(i))*b**(h/5);
    const end=(i,j)=>100*mult(i,j+1)*mult(i,4-j),err=(i,j)=>abs(end(i,j)-100);
    const best=min(...list(20,i=>min(...list(3,j=>err(i,j)))));
    const X=n=>109+66*n,split=i=>[39,53+6.7*i];
    return {
      keys:r.map(s=>s.k),
      ask:"左の分配板で青の割合を変える。橋を第1〜4世代のどこかに置き、合流した後で同じ割合に分け直す。第5世代の期待値を100に最も近づけよう。",
      hint:"青は減り、金は増える。合流しなければ金の割合は増え続ける。橋を移し、分け直した後に何世代その差が広がるかを比べよう。",
      axes:[axis("青の割合",20,20,i=>5*i+"%"),axis("合流する世代",3,0,j=>String(j+1))],
      draw([i,j],t){
        const m=j+1,mid=100*mult(i,m),w=weight(i);
        R(29,53,20,134,steel,dim,3);
        if(i)R(29,53,20,134*w,blue,blue,2);
        if(i<20)R(29,53+134*w,20,134*(1-w),gold,gold,2);
        W(46,26,5*i+"%",blue,17);
        W(46,214,(100-5*i)+"%",gold,17);
        for(let n=0;n<=5;n++){
          const x=X(n);
          W(x,21,n,dim,17);
          L(x,49,x,178,steel,1.5,true);
          if(n>0&&n<5)C(x,117,6,bg,dim,1.5);
        }
        for(const [start,finish,total]of [[0,m,100],[m,5,mid]]){
          for(const [k,rate]of [a,b].entries()){
            const col=k?gold:blue,h=k?165:69,frac=k?1-w:w;
            const value=n=>total*frac*rate**((n-start)/5);
            for(let n=start;n<finish;n++){
              const x=X(n),u=X(n+1),y=n===start?117:h,v=n+1===finish?117:h;
              const path=[[x,y],[x+19,h],[u-19,h],[u,v]];
              P(path,frac?col:steel,1.5+value(n)/21);
              C(x+19,h,2.5+value(n)/32,frac?col:steel);
              if(frac&&5*t>=n&&5*t<n+1)C(x+19+(5*t-n)*28,h,4.5,ink);
            }
          }
        }
        for(const n of [0,m,5])post(X(n),117,n===5?ink:mint,7);
        W(X(0),212,100,ink,17);
        W(X(m),193,num(mid,1),mint,17);
        W(438,215,num(end(i,j),1),ink,18);
      },
      grips:()=>[rail(0,list(20,split),blue),rail(1,list(3,j=>[X(j+1),117]),mint)],
      live:([i,j])=>"A "+5*i+"%    B "+(100-5*i)+"%   E(N"+(j+1)+") = "+num(100*mult(i,j+1),2)+"    E(N5) = "+num(end(i,j),2),
      judge([i,j]){
        const ok=err(i,j)<=best+1e-9;
        const msg=ok?"2区間の倍率を掛けるので、区間の長さを入れ替えても同じ結果になる。何度も試した平均であり、1回の事象数を保証しない。":
          err(i,j)>min(...list(3,k=>err(i,k)))+1e-8?"割合を保って橋を移そう。増える側は長い区間ほど多くなる。":
          end(i,j)>100?"期待値が高い。減る青の割合を増やし、橋の位置を比べ直そう。":"期待値が低い。金の割合を増やしてから橋の位置を確かめよう。";
        return {ok,note:msg+"  E(N5) = "+num(end(i,j),3)};
      }
    };
  });
})(window.ProbeLab);
