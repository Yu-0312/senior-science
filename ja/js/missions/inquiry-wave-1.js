/* Measured evidence, wave and thermal lab 1. Each setup uses only the public notebook. */
(function(kit){
  "use strict";
  const {L,A,C,R,P,W,S,mint,gold,blue,red,violet,ink,dim,steel,bg}=kit.art.tools;
  const {register,axis,choice,rail,handle,line}=kit.inquiry;
  const {pi,tau,deg,clamp,round,num,pts,mix,polar,arc,scale,diamond,near,duo,triple,keys,unit,reading,verdict,mark}=kit.inquiryWave;

  register("spring","透明な定規で台車の質量を探る",
    "おもりの差を 1 kg 以上にして周期を2回測ろう。定規を負の側に延ばすと、もとの台車全体の質量がわかるかな。",c=>{
    const pair=duo(c,(a,b)=>Math.abs(a.x-b.x)>=1);
    if(!pair)return {need:"傾きがわかりやすいように、おもりの差を 1 kg 以上にして測ろう。"};
    const [a,b]=pair.sort((u,v)=>v.x-u.x),A=reading(a)**2,B=reading(b)**2;
    const X=x=>278+66*x,Y=y=>191-y*15.5,M=i=>i/10,fit=i=>A*(M(i)+b.x)/(M(i)+a.x);
    const intercept=(A*b.x-B*a.x)/(A-B);
    const value=i=>(i?"Δm = −":"Δm = ")+unit(M(i),"kg");
    const live=([i])=>value(i)+" · #"+b.n+" T² ≈ "+unit(fit(i),"s²",3);
    return {
      keys:keys(pair),
      ask:"定規の途中を持って固定点の周りに回し、T² の2点を通そう。原点から左へ測った長さが箱と台車の合計質量だ。",
      hint:"T² は総質量に比例する。直線を T²＝0 まで延ばすには、何 kg 引けばよいかな。",
      axes:[axis("推定した元の質量",35,2,i=>unit(M(i),"kg"))],
      grips:([i])=>{
        const u=X(a.x),v=Y(A),w=mix(u,X(-M(i)),.68),h=mix(v,191,.68);
        return [handle([0],w,h,(_,[x,y],[s,t])=>{
          const cut=u+(x-s+w-u)*(191-v)/Math.max(1,y-t+h-v);
          return [round((X(0)-cut)/6.6,35)];
        },gold,{radius:32})];
      },
      draw([i],t){
        const x=X(-M(i)),u=X(a.x),v=Y(A),w=X(b.x);
        R(34,34,244,156,"#18263b","none",3);
        for(let j=2;j<=10;j+=2){
          L(40,Y(j),422,Y(j),steel,1,true);
          W(447,Y(j),j,dim,17);
        }
        scale(X(-3.5),191,X(2),191,55,5,8);
        for(let j=-3;j<=2;j++)W(X(j),216,j,ink,18);
        W(42,216,"kg",dim,18);W(444,180,"s²",ink,19);
        L(X(0),28,X(0),191,dim,1.8);L(x,191,X(0),191,gold,4);
        const dx=u-x,dy=v-191,len=Math.hypot(dx,dy),p=dy*12/len,q=-dx*12/len;
        P([[x,191],[x+p,191+q],[u+p,v+q],[u,v]],gold,1.4,"#52462c",true);
        L(u,v,mix(u,x,t),mix(v,191,t),gold,2.5);
        for(let j=1;j<20;j++){
          const h=j%5?.34:.8,px=mix(x,u,j/20),py=mix(191,v,j/20);
          L(px,py,px+h*p,py+h*q,dim,1);
        }
        L(w,Y(B),w,Y(fit(i)),red,2,true);
        mark(u,v,blue,7);diamond(w,Y(B),7,mint);
        W(88,20,"T² / s²",blue,18);
        W(253,20,value(i),gold,19);
      },
      live,
      judge([i]){
        const delta=M(i)+intercept,ok=Math.abs(delta)<.06;
        return verdict(ok,live([i]),ok?"2点が直線上にある。負の切片の絶対値が元の質量だ。":delta<0?"定規が軽い方の測定点より下を通る。傾きが急すぎる。":"定規が軽い方の測定点より上を通る。傾きが緩すぎる。");
      }
    };
  });

  register("pendulum","2つの鐘を同時に鳴らそう",
    "長さを変えて周期を測り、短い方が3往復、長い方が2往復で一緒に戻る組を探そう。",c=>{
    const pair=duo(c,(a,b)=>Math.abs(3*Math.min(reading(a),reading(b))-2*Math.max(reading(a),reading(b)))<.003);
    if(!pair)return {need:"短い周期を3倍、長い周期を2倍して、差が 0.003 s 未満になる2件を探そう。"};
    pair.sort((a,b)=>a.x-b.x);
    const periods=pair.map(reading),sec=i=>i/20,X=s=>257+42*s,phi=i=>tau*(sec(i)/5-.25);
    const live=([i])=>unit(sec(i),"s")+" · "+periods.map((p,j)=>"#"+pair[j].n+" × "+num(sec(i)/p,2)).join(" / ");
    return {
      keys:keys(pair),
      ask:"左端から同時に放す。5秒で1周する針を動かし、短い方の3往復目と長い方の2往復目が左端に戻る時刻に合わせよう。許容差は 0.05 s。",
      hint:"紙テープには最初の1往復がある。中央ですれ違っても出発点には戻っていない。",
      axes:[axis("鐘を鳴らす時刻",90,24,i=>unit(sec(i),"s"))],
      grips:()=>[rail(0,pts(90,i=>polar(105,115,83,phi(i))),gold)],
      draw([i],t){
        const s=sec(i)*t,x=X(s);
        C(105,115,87,steel,dim,2);
        C(105,115,68,bg);
        for(let k=0;k<100;k+=2)L(...polar(105,115,k%10?77:70,phi(k)),...polar(105,115,85,phi(k)),ink,1.5);
        L(105,115,...polar(105,115,83,phi(i*t)),gold,3.5);
        C(105,115,6,ink);W(105,222,unit(sec(i),"s"),gold,19);
        scale(X(0),192,X(4.5),192,45,5,7);
        for(let k=0;k<=4;k++)W(X(k),217,k,dim,17);
        W(454,217,"s",ink,17);W(349,24,"3T₁ ≈ 2T₂",ink,20);
        for(const [j,p] of periods.entries()){
          const y=82+73*j,r=31+9*j,col=j?mint:blue;
          R(252,y-26,202,52,bg,steel);
          const angle=.56*Math.cos(tau*s/p),pt=polar(221,y-23,r,pi/2+angle);
          arc(221,y-23,r,pi/2-.56,pi/2+.56,dim);
          L(221,y-23,...pt,ink,2);mark(...pt,col,6);
          const trace=z=>[X(z),y-17*Math.cos(tau*z/p)];
          P(pts(42,(_,u)=>trace(u*p)),col,2.6);
          L(X(0),y,X(4.5),y,dim,1,true);
          if(s>p)P(pts(80,(_,u)=>trace(mix(p,s,u))),col,1.8);
          mark(...trace(s),gold);
        }
        L(x,40,x,185,gold,2);
        for(let j=0;j<2;j++)R(x-8,60+73*j,16,8,gold);
        C(221,59,3,dim);C(221,132,3,dim);
      },
      live,
      judge([i]){
        const s=sec(i),d=periods.map((p,j)=>s-p*(3-j)),ok=d.every(v=>Math.abs(v)<=.05);
        return verdict(ok,live([i]),ok?"3往復と2往復で同時に戻り、次の往復も同じ向きから始まる。":d[0]<0?"早すぎる。短い振り子はまだ3往復していない。":"鐘を鳴らすころには、長い振り子は次の往復に入っている。");
      }
    };
  });

  register("shm-energy","シャッターまでの仕事",
    "同じ振幅で位置を変えて2回撮ろう。ばねの仕事から指定の運動エネルギーを再現できるかな。",c=>{
    const rows=duo(c,(a,b)=>a.x===b.x&&a.z!==b.z);
    if(!rows)return {need:"振幅を変えず、シャッター位置だけ変えて撮ろう。"};
    const [a,b]=rows,offset=r=>r.x*r.z/100;
    // A four-significant-digit reading can shift the fitted coefficient by
    // up to 0.016 mJ/cm² for a 25% exposure. Keep only supported digits.
    const k=+((reading(a)-reading(b))/(offset(b)**2-offset(a)**2)).toFixed(1);
    const X=x=>54+47*x,Y=x=>166-16*x;
    const shape=([i,j])=>{
      const A=c.xs[i],x=A*c.zs[j]/100;
      return {A,x,K:k*(A*A-x*x)};
    };
    const live=s=>{
      const {A,x}=shape(s);
      return "A = "+unit(A,"cm")+" · x = "+unit(x,"cm")+" · |F| "+unit(2*A,"N")+" → "+unit(2*x,"N");
    };
    return {
      keys:keys(rows),
      ask:"斜線上で放す点を、下の軌道でシャッターを動かそう。塗った部分の目標は "+c.target+" mJ。",
      hint:"斜線は弾性力の大きさ。放した点からシャッターまで左に進んだ部分の面積が仕事だ。2枚の運動エネルギーの差で確かめよう。",
      axes:[axis("放す位置",c.xs.length-1,1,i=>unit(c.xs[i],"cm")),axis("シャッター位置の比率",c.zs.length-1,3,j=>c.zs[j]+"%")],
      grips:([i])=>[rail(0,c.xs.map(x=>[X(x),Y(x)]),gold),rail(1,c.zs.map(z=>[X(c.xs[i]*z/100),203]),mint)],
      draw(s,t){
        const {A,x}=shape(s),z=mix(A,x,t);
        for(let f=0;f<=16;f+=4){
          L(X(0),Y(f/2),X(8),Y(f/2),steel,1,true);
          W(29,Y(f/2),f,dim,18);
        }
        W(88,21,"|F| / N",ink,18);
        W(250,21,c.target+" mJ",gold,20);
        scale(X(0),166,X(8),166,32,4,7);
        P([[X(z),166],[X(z),Y(z)],[X(A),Y(A)],[X(A),166]],gold,1.5,"#564425",true);
        L(X(0),166,X(8),Y(8),blue,3);
        for(const r of rows){
          diamond(X(offset(r)),Y(offset(r)),5.6,violet);
          L(X(offset(r)),Y(offset(r)),X(offset(r)),166,violet,1.5,true);
        }
        L(X(A),Y(A),X(A),166,gold,2.2);
        L(X(x),Y(x),X(x),203,mint,1.8);
        L(X(0),203,X(A),203,mint,2);
        for(const v of c.zs)C(X(A*v/100),203,3,mint);
        for(const j of [2,4,6,8])W(X(j),223,j,dim,17);
        W(32,219,"cm",ink,18);
      },
      live,
      judge(s){
        const {K}=shape(s),ok=near(K,c.target,.45);
        return verdict(ok,"K ≈ "+unit(K,"mJ",1),ok?"塗った部分が運動エネルギーで、シャッターの左には弾性エネルギーが残る。":K<c.target?"面積が足りない。遠くから放すか、中央に近づいてから撮ろう。":"面積が大きすぎる。少し早めに撮ろう。");
      }
    };
  });

  register("damped-oscillation","照明の揺れと保護カバー",
    "中心から 1 cm を超えるとカバーに当たる。振幅が大きすぎる時刻と、安全な時刻を測ろう。",c=>{
    const rows=duo(c,(a,b)=>(reading(a)>1)!==(reading(b)>1));
    if(!rows)return {need:"振幅の上限が 1 cm を超える記録と超えない記録を1件ずつ取ろう。"};
    const [a,b]=rows,rate=Math.log(reading(b)/reading(a))/(b.x-a.x);
    const amp=s=>reading(a)*Math.exp(rate*(s-a.x)),X=s=>38+40*s,Y=y=>112-10.5*y;
    const sec=i=>i/10,when=a.x-Math.log(reading(a))/rate;
    const live=([i])=>unit(sec(i),"s")+" · "+"次の整数秒の点検 "+unit(Math.ceil(sec(i)),"s");
    return {
      keys:keys(rows),
      ask:"カバーを右から左へ動かし、揺れの幅がすべて収まる最初の時刻に合わせよう。遅れは 0.1 s まで。",
      hint:"中央を通る瞬間だけを見ないように。振幅の上限は毎秒 0.72 倍になる。2回の点検の間を見積もろう。",
      axes:[axis("カバーの始点",100,85,i=>unit(sec(i),"s"))],
      grips:()=>[rail(0,line(100,X(0),69,X(10),69),gold)],
      draw([i],t){
        const x=X(sec(i));
        for(const y of [0,1,-1])L(38,Y(y),438,Y(y),y?dim:steel,1.4,true);
        for(const r of rows)for(const d of [-1,1]){
          const y=Y(d*reading(r));L(X(r.x),112,X(r.x),y,steel,2);
          diamond(X(r.x),y,5,mint);
        }
        const q=pts(180,(_,u)=>[X(10*u),Y(amp(10*u)*Math.cos(6*tau*u))]);
        P(q.slice(0,Math.max(2,Math.ceil(t*q.length))),blue,2);
        for(const d of [-1,1]){
          P(pts(92,(_,u)=>[X(u*10),Y(d*amp(u*10))]),mint,1.7);
          const y=Y(d);R(x,d>0?y-9:y,451-x,9,steel,gold,2);
        }
        L(x,69,x,92,gold,5);R(x-6,82,12,11,gold);
        scale(38,200,438,200,20,2,6);
        for(let j=0;j<=10;j+=2)W(X(j),219,j+" s",ink,17);
        W(235,22,unit(sec(i),"s"),gold,20);
        W(392,22,"±1 cm",mint,18);
      },
      live,
      judge([i]){
        const d=sec(i)-when,ok=d>=-1e-7&&d<=.100001;
        return verdict(ok,"A ≈ "+unit(amp(sec(i)),"cm",3),ok?"揺れの幅が収まり、これからは小さくなるだけだ。":d<0?"まだ早い。照明が中央にあっても振幅の上限が大きい。":"安全だが、もう少し早くカバーを入れられる。");
      }
    };
  });

  register("resonance","振動板の接点",
    "周波数を変え、両隣より大きいピークを探そう。そのときだけ接点を鳴らせるかな。",c=>{
    const rows=triple(c,(a,b,d)=>b.i===a.i+1&&d.i===b.i+1&&reading(b)>Math.max(reading(a),reading(d)));
    if(!rows)return {need:"よく響く周波数の両隣を測ろう。連続した3点で上昇と下降を確かめる。"};
    const Y=a=>202-760*(a-2.32),gap=i=>2.32+.005*i;
    const crank=i=>[335+Math.sqrt(94**2-(Y(gap(i))-110.8)**2),Y(gap(i))];
    const live=([i])=>"× "+num(gap(i),3);
    return {
      keys:keys(rows),
      ask:"右の輪のピンを回すと溝を滑って接点が上下する。振れ幅の上端を拡大した。中央の周波数でだけ触れるようにしよう。",
      hint:"振れ幅が隙間と同じなら接点に触れる。両隣の高い方をピークと比べよう。",
      axes:[axis("接触する倍率",48,9,i=>"× "+num(gap(i),3))],
      grips:()=>[rail(0,pts(48,crank),gold)],
      draw([i],t){
        const y=Y(gap(i));
        W(390,224,live([i]),gold,18);
        for(const u of [2.35,2.45,2.55]){
          W(38,Y(u),num(u,2),dim,18);L(64,Y(u),309,Y(u),steel,1,true);
        }
        for(const [j,r] of rows.entries()){
          const x=97+j*83,v=Y(reading(r)),p=mix(201,v,clamp(3*t-j));
          R(x-26,p,52,203-p,j===1?"#276058":"#244565",j===1?mint:blue,3);
          L(x-28,v,x+28,v,ink,2.5);
          W(x,224,r.x+" Hz",ink,18);
        }
        scale(306,Y(gap(48)),306,Y(gap(0)),48,4,7);
        P(pts(48,crank),steel,7);
        L(335,110.8,...crank(i),blue,4);
        C(335,110.8,5,ink);
        R(64,y-6,263,6,"#715331",gold,2);
        R(327,y-7,117,14,bg,gold,4);
        for(const x of [97,180,263])C(x,y,3,gold);
      },
      live,
      judge([i]){
        const hits=rows.map(r=>reading(r)+1e-9>=gap(i)),count=hits.filter(Boolean).length;
        return verdict(count===1&&hits[1],live([i]),!count?"接点が高すぎて、どの振れも届かない。":count===1?"ピークだけが届き、左右には隙間が残る。":hits[0]?"低い周波数でも接触する。隙間が小さい。":"高い周波数でも接触する。");
      }
    };
  });

  register("coupled-oscillators","受け渡しの瞬間の位相",
    "台車の質量を固定し、結合を2通り測ろう。同位相の振動数は受け渡し時間と逆位相の振動数から求められる。",c=>{
    const rows=duo(c,(a,b)=>a.z===b.z);
    if(!rows)return {need:"台車の質量は固定し、中央のばねだけを替えてもう一度測ろう。"};
    const hz=i=>.5+i/100,turns=(r,i)=>(r.ys[1]-hz(i))*reading(r);
    const path=pts(100,(_,u)=>polar(240,188,155,pi+u*pi));
    const live=([i])=>"f = "+unit(hz(i),"Hz")+" · Δφ "+rows.map(r=>num(360*turns(r,i),1)+"°").join(" / ");
    return {
      keys:keys(rows),
      ask:"大きな弧で同位相の振動数を合わせよう。各回の受け渡し時刻で、逆位相の針が初めて半周先になるようにする。許容差は 8°。",
      hint:"金の針は測った逆位相の振動数。周回数の差は振動数の差と受け渡し時間の積だ。1周余分に回さないようにしよう。",
      axes:[axis("同位相の振動数",100,54,i=>unit(hz(i),"Hz"))],
      grips:()=>[rail(0,path,mint)],
      draw([i],t){
        P(path,steel,8);
        for(let j=0;j<=100;j+=2){
          const a=pi*(1+j/100);
          L(...polar(240,188,j%10?151:143,a),...path[j],dim,1.7);
        }
        for(const [j,r] of rows.entries()){
          const x=181+118*j,y=147;
          C(x,y,45,bg,steel,3);
          for(let k=0;k<12;k++)C(...polar(x,y,39,k*tau/12),1.7,dim);
          for(const [f,col] of [[r.ys[1],gold],[hz(i),mint]]){
            const angle=tau*t*f*reading(r)-pi/2;
            A(x,y,...polar(x,y,36,angle),col,3);
          }
          C(x,y,4,ink);W(x,214,unit(reading(r),"s",3),ink,18);
        }
        W(240,76,unit(hz(i),"Hz"),mint,20);
        W(75,215,"0.5",dim,18);W(408,215,"1.5",dim,18);
      },
      live,
      judge([i]){
        const err=rows.map(r=>(turns(r,i)-.5)/reading(r)),ok=err.every((d,j)=>Math.abs(d*reading(rows[j]))<=8/360);
        return verdict(ok,live([i]),ok?"どちらも初めて反対向きになり、元の台車では2つの振動が打ち消し合う。":err[0]>0?"金の針が半周を超えて先に進んだ。振動数の差が大きすぎる。":"金の針がまだ半周先にいない。針の進む順番に注目しよう。");
      }
    };
  });

  register("physical-pendulum","コンパスでつり穴を探す",
    "つり穴を2つ試し、周期が同じ単振り子の長さに換算しよう。半円で最も速く振れる位置を探す。",c=>{
    const rows=duo(c);
    if(!rows)return {need:"別のつり穴で周期を測ろう。重心から穴までの距離を d とする。"};
    const spans=rows.map(r=>[r.x,9.8*(reading(r)/tau)**2-r.x]);
    const r=i=>.1+i*.025,X=176,Y=177,u=155;
    const live=([i])=>"d = "+unit(r(i),"m",3)+" · L = "+spans.map(([a,b])=>num(a+b,3)).join(" / ")+" m";
    return {
      keys:keys(rows),
      ask:"コンパスの先を2つの半円に共通する高さに合わせよう。点線に沿って水平に移した半径が、最も速いつり穴と重心の距離だ。",
      hint:"直径は L＝g(T/2π)²。重心で d と L−d に分かれ、垂線の長さの2乗がその積だ。両者が等しいと L は最短になる。",
      axes:[axis("コンパスの半径",36,29,i=>unit(r(i),"m",3))],
      grips:([i])=>[handle([0],X,Y-u*r(i),(_,[x,y],[s,t])=>[round((Math.hypot(x-s,y-t-u*r(i))/u-.1)/.025,36)],gold)],
      draw([i],t){
        const q=u*r(i);
        L(27,Y,425,Y,dim,2);
        for(const [j,[a,b]] of spans.entries()){
          const c=j?mint:blue;
          arc(X+u*(b-a)/2,Y,u*(a+b)/2,pi,tau,c,2.8,68);
          diamond(X-a*u,Y,5,c);mark(X+b*u,Y,c,4);
        }
        L(X,Y-159,X,Y+6,dim,1.7,true);
        scale(X,Y+12,X+u,Y+12,10,5,7);
        for(let j=0;j<28;j+=2)arc(X,Y,q,pi*(j/28-1)/2,pi*((j+1)/28-1)/2,gold,1.8,3);
        L(X,Y,X,Y-q,gold,3);
        L(X,Y,...polar(X,Y,q,(t-1)*pi/2),gold,2.5);
        C(X,Y,5,ink);C(X+q,Y,6,bg,gold);
        W(44,30,"L₁",blue,19);W(98,30,"L₂",mint,19);
        W(X,216,"0",dim,18);W(X+u,216,"1 m",dim,18);W(405,216,unit(r(i),"m",3),gold,19);
      },
      live,
      judge([i]){
        const err=spans.map(([a,b])=>r(i)-Math.sqrt(a*b)),ok=err.every(d=>Math.abs(d)<.013);
        return verdict(ok,live([i]),ok?"2つの長さが等しく、有効な振り子の長さも周期も最小だ。":err[0]<0?"コンパスが半円に届かない。重心に近すぎると戻す力のモーメントが小さい。":"共通の高さを超えた。重心から遠すぎると慣性モーメントが大きくなる。");
      }
    };
  });

  register("torsion-pendulum","二重リングのねじり振り子",
    "2種類のビーズの周期を測ろう。各組を24等分し、どの部分も元の半径を保つ対称な一対とする。",c=>{
    const rows=duo(c);
    if(!rows)return {need:"異なる2組の周期をそれぞれ測ろう。"};
    const [a,b]=rows,ta=reading(a),tb=reading(b);
    const five=i=>5*Math.sqrt(mix(tb*tb,ta*ta,i/24));
    const target=+five([7,13,17][c.variant]).toFixed(3);
    const path=pts(24,(_,u)=>polar(143,118,99,(u+1)*pi));
    const live=([i])=>"#"+a.n+" × "+i+"/24 · #"+b.n+" × "+(24-i)+"/24";
    return {
      keys:keys(rows),
      ask:"半円に沿って、2組から合計24組のペアを選ぼう。5周期の目標は "+unit(target,"s",3)+" ± 0.004 s。",
      hint:"使った割合だけ慣性モーメントが加わる。周期をそれぞれ2乗して割合を掛け、足してから平方根を取ろう。",
      axes:[axis("1組目から取る数",24,1,i=>i+" / 24")],
      grips:()=>[rail(0,path,gold)],
      draw([i],t){
        const radii=[15,8,25,10],max=Math.max(...rows.map(q=>radii[q.x]));
        P(path,steel,6);
        const ang=pi*(i/24+1);
        const drift=.12*Math.sin(tau*5*t);
        L(143,118,...path[i],gold,1.8,true);
        L(143,118,...polar(143,118,83,ang-pi),gold,1.5,true);
        for(const [j,r] of rows.entries()){
          const R=radii[r.x]*78/max,col=j?blue:mint;
          C(143,118,R,"none",steel,2);
          for(let n=j?i:0;n<(j?24:i);n++){
            for(const flip of [0,pi])C(...polar(143,118,R,pi+flip+(n+.5)*pi/24+drift),Math.min(4,R*.052),col);
          }
        }
        C(143,118,8,bg,gold);C(143,118,3,ink);
        for(const [j,r] of rows.entries()){
          const y=48+72*j,col=j?blue:mint;
          W(353,y,"#"+r.n+"   "+radii[r.x]+" cm",col,19);
          for(let k=0;k<24;k++)R(258+8*k,y+17,6,16,k<(j?24-i:i)?col:steel,"none",2);
        }
        W(353,192,"5T ≈ "+unit(target,"s",3),gold,20);
      },
      live,
      judge([i]){
        const time=five(i),ok=near(time,target,.004);
        return verdict(ok,"5T ≈ "+unit(time,"s",3),ok?"慣性モーメントを足すと5往復が拍に合った。":time<target?"5拍が早すぎる。周期の長い組からもう少し取ろう。":"5拍が遅れた。周期が短い方に何対か替えよう。");
      }
    };
  });

  register("resonance-phase-lag","4分の1周期のテープ",
    "遅れが直角をまたぐ隣り合う2つの振動数を探し、記録紙で山の時間差を見積もろう。",c=>{
    const rows=duo(c,(a,b)=>Math.abs(a.i-b.i)===1&&(reading(a)<90)!==(reading(b)<90));
    if(!rows)return {need:"隣り合う2点で、遅れが 90° 未満のものと 90° 以上のものを見つけよう。"};
    rows.sort((a,b)=>a.x-b.x);
    const [a,b]=rows,f=mix(a.x,b.x,(90-reading(a))/(reading(b)-reading(a)));
    const ms=i=>80+i,step=4.6,X=d=>94+step*(d-80);
    const at=r=>1000*reading(r)/(360*r.x);
    const live=([i])=>"Δt = "+unit(ms(i),"ms")+" · "+rows.map(r=>num(reading(r),2)+"°").join(" / ");
    return {
      keys:keys(rows),
      ask:"2点間で角度が直線的に変わるとしよう。刃を動かして、遅れが 90° のときの山の時間差を切り取ろう。許容差は 1 ms。",
      hint:"まず直角になる振動数を内挿し、その周期の4分の1を取ろう。目盛りは力の山の 80 ms 後から始まる。",
      axes:[axis("テープの時間差",75,11,i=>unit(ms(i),"ms"))],
      grips:()=>[rail(0,line(75,X(80),29,X(155),29),gold)],
      draw([i],t){
        R(81,48,371,125,"#152d42",steel,6);
        for(const [j,r] of rows.entries()){
          const y=78+j*66,p=at(r),col=j?mint:blue;
          W(45,y-10,num(r.x,1),col,18);W(45,y+10,"Hz",dim,17);
          L(94,y+10,439,y+10,steel,1);
          P(pts(72,(_,u)=>{
            const d=80+75*u,phase=(d-p)*r.x*tau/1000;
            return [X(d),y-15+96*(1-Math.cos(phase))];
          }),col,2.8);diamond(X(p),y-15,5,col);
        }
        const cut=X(ms(i));
        L(cut,35,cut,47+128*t,gold,2.3,true);
        P([[cut-9,45],[cut+9,45],[cut,55]],gold,1,gold,true);
        scale(X(80),185,X(155),185,75,5,9);
        for(let j=80;j<=150;j+=10)W(X(j),213,j,ink,17);
        W(46,213,"ms",gold,18);
      },
      live,
      judge([i]){
        const angle=.36*f*ms(i),ok=near(ms(i),250/f,1);
        return verdict(ok,live([i]),ok?"切り取った時間はこの周期の約4分の1だ。":angle<90?"この長さは4分の1周に届かない。角度を秒に直すには同じ振動数での周期を求めよう。":"テープが長すぎる。2つの測定では1度に対応する時間が違う。");
      }
    };
  });

  register("pendulum-measure-g","停止の遅れを打ち消す",
    "往復数が8回以上違う2つの記録を取ろう。等間隔の目盛りで本当に1往復にかかる時間を求める。",c=>{
    const rows=duo(c,(a,b)=>Math.abs(a.x-b.x)>=8);
    if(!rows)return {need:"往復数の差を8回以上にし、時間の丸めの影響を減らそう。"};
    const [a,b]=rows.sort((a,b)=>a.x-b.x),count=b.x-a.x,span=reading(b)-reading(a);
    const sec=i=>1.96+i*.002,X=p=>243+4800*(p-2);
    const live=([i])=>"T = "+unit(sec(i),"s",3)+" · "+count+"T = "+unit(sec(i)*count,"s",3);
    return {
      keys:keys(rows),
      ask:"等間隔の目盛りを広げ、最後の歯を長い方の停止位置に合わせよう。下で歯の間隔を拡大し、合計時間を比べよう。",
      hint:"どちらも 0.20 s 多い。長い記録から短い記録を引き、増えた往復数で割って最も近い目盛りを選ぼう。",
      axes:[axis("目盛りの間隔",40,5,i=>unit(sec(i),"s",3))],
      grips:()=>[rail(0,line(40,X(1.96),169,X(2.04),169),gold)],
      draw([i],t){
        const T=sec(i),start=35,k=401/reading(b);
        for(const [j,r] of rows.entries()){
          const y=45+39*j,col=j?mint:blue,x=start+k*reading(r);
          R(start,y-9,x-start,18,steel,col,4);
          for(let n=0;n<r.x;n++)C(start+(n+.5)*(x-start)/r.x,y,2.4,col);
          L(x,y-12,x,y+12,ink,2.5);
          W(121+232*j,18,r.x+"T  "+r.values[0]+" s",col,18);
        }
        const left=start+k*reading(a);
        L(left,56,left,117,blue,1.7,true);
        L(left,111,left+k*T*count,111,gold,3);
        for(let j=0;j<=count;j++)L(left+k*T*j,103,left+k*T*j,119,gold,1.8);
        const x=X(T);
        scale(51,188,435,188,40,5,7);
        for(let j=0;j<=40;j+=10)W(X(sec(j)),215,num(sec(j),3),dim,18);
        W(242,138,count+"T = "+unit(T*count,"s",3),mint,18);
        L(x,151,x,188,gold,2.6);
        C(x,169,12,"none",gold,1);
        L(left,112,left+k*T*count*t,112,ink,1.2,true);
        W(29,139,"T",ink,19);
      },
      live,
      judge([i]){
        const diff=sec(i)-span/count,ok=Math.abs(diff)<=.00101;
        return verdict(ok,live([i])+" · g ≈ "+unit((tau/sec(i))**2,"m/s²",2),ok?"差を取ると停止の遅れが消え、この周期から重力加速度を求められる。":diff<0?"最後の歯が届かない。周期が短すぎ、重力加速度を大きく見積もる。":"目盛りが広すぎる。短い方の合計時間を先に引こう。");
      }
    };
  });

  register("spring-measure-k","ばねばかりの目盛り合わせ",
    "目盛りが 4 cm 以上違う2点を測り、おもりを外したときのゼロ点を探そう。",c=>{
    const rows=duo(c,(a,b)=>Math.abs(reading(a)-reading(b))>=3.9999);
    if(!rows)return {need:"指針の差を 4 cm 以上にしよう。前と質量の大きく異なるおもりを使うとよい。"};
    const zero=i=>i*.05,X=x=>24+21*x,phi=i=>pi*(-1.21+1.42*i/60);
    const slope=(reading(rows[0])-reading(rows[1]))/(rows[0].x-rows[1].x);
    const estimate=(r,i)=>9.8*r.x/10/(reading(r)-zero(i));
    const live=([i])=>"0 g → "+unit(zero(i),"cm");
    return {
      keys:keys(rows),
      ask:"右の輪で補助目盛りを動かし、2本の指針をそれぞれ元のおもりの質量に合わせよう。0 g は元の物差しのどこかな。",
      hint:"質量の差が伸びの差に対応する。100 g あたりの伸びを求め、補助目盛りをもとの位置まで戻そう。",
      axes:[axis("補助目盛りのゼロ点",60,44,i=>unit(zero(i),"cm"))],
      grips:()=>[rail(0,pts(60,i=>polar(392,115,65,phi(i))),gold)],
      draw([i],t){
        const x=X(zero(i)),d=slope;
        W(40,22,"cm",ink,17);
        scale(24,72,276,72,60,5,9);
        for(let j=0;j<=12;j+=2)W(X(j),51,j,ink,18);
        R(x-9,131,228,63,"#344238",gold,6);
        scale(x,139,x+5250*d,139,50,5,10,gold);
        for(let j=0;j<=250;j+=50)W(x+21*j*d,163,j,gold,17);
        W(292,111,"g",gold,18);
        const angle=phi(i);
        C(392,115,65,steel,dim,2);
        arc(392,115,55,phi(0),phi(60),dim,2.2);
        for(let k=0;k<=60;k+=5)L(...polar(392,115,50,phi(k)),...polar(392,115,58,phi(k)),ink,2);
        L(392,115,...polar(392,115,65,angle),gold,3);
        L(392,115,329,176,dim,3);
        C(329,176,14,steel,ink,2);
        for(let n=0;n<8;n++)L(329,176,...polar(329,176,15,-angle+pi*n/4),ink,1.3);
        L(x+199,192,x+323,192,gold,4);
        for(let k=0;k<=20;k++)L(x+201+k*6,192,x+201+k*6,188,gold,2);
        W(396,22,unit(zero(i),"cm"),gold,18);
        for(const [j,r] of rows.entries()){
          const pos=X(reading(r)),marker=x+21*d*r.x,col=j?mint:blue;
          L(pos,72,pos,114,col,3);diamond(pos,115,5,col);
          L(marker,139,marker,123,col,3);diamond(marker,122,5,col);
          L(marker,116,mix(marker,pos,t),116,col,1.5,true);
          W(120+j*227,217,r.x+" g · "+r.values[0]+" cm",col,17);
        }
      },
      live,
      judge([i]){
        const ok=rows.every(r=>near(9.8*r.x/10,.98*(reading(r)-zero(i))/slope,.75));
        const r=rows[0];
        const k=reading(r)>zero(i)?" · k ≈ "+unit(estimate(r,i),"N/m",1):"";
        return verdict(ok,live([i])+k,ok?"共通のずれを引くと、ばね定数が一致する。":zero(i)>.04?"同じ色の印を比べよう。補助目盛りの印が右なら、引いた長さが大きすぎる。":"物差しのゼロ点が無荷重の位置とは限らない。");
      }
    };
  });

  register("buoyancy","浮き箱の積載帯",
    "喫水が違う2件を測ろう。機器を4台以上積む。喫水が 14～16 cm になる荷物全体の質量範囲を示そう。",c=>{
    const rows=duo(c,(a,b)=>a.ys[1]!==b.ys[1]);
    if(!rows)return {need:"機器かおもりの数を変え、喫水を変えて測ろう。"};
    const [a,b]=rows,weight=r=>r.ys[0]+2*r.z;
    const rate=(weight(a)-weight(b))/(a.ys[1]-b.ys[1]),depth=w=>a.ys[1]+(w-weight(a))/rate;
    const X=w=>31+(w-10)*8,edge=i=>i+10;
    const live=s=>s.map(i=>edge(i)).sort((a,b)=>a-b).join("–")+" kg";
    return {
      keys:keys(rows),
      ask:"トングを左右に動かし、上に引いて開こう。安全な積載量の範囲を 1 kg 刻みで挟もう。機器とおもりを含め、空箱は除く。",
      hint:"喫水が 1 cm 深くなると何 kg 増やせるかな。測った水位と上下の安全線の差を荷重に換算しよう。",
      axes:[axis("1本目の脚",30,8,i=>unit(edge(i),"kg")),axis("2本目の脚",30,16,i=>unit(edge(i),"kg"))],
      grips:([i,j])=>[handle([0,1],31+4*(i+j),162-4*Math.abs(i-j),(_,[x,y],[s,t])=>{
        const m=(i+j)/2+(x-s)/8,r=Math.max(0,Math.abs(i-j)/2-(y-t)/8);
        const ends=[round(m-r,30),round(m+r,30)];
        return i>j?ends.reverse():ends;
      },gold)],
      draw([i,j],t){
        for(const [n,r] of rows.entries()){
          const x=344,z=95+112*n,y=z-2.9*r.ys[1];
          R(x+4,z-58,77,58,"none",dim,3);
          R(x,y,86,z-y,"#255273","none",1);L(x-8,y,x+94,y,blue,2.5);
          for(const d of [14,16])L(x+55,z-2.9*d,x+89,z-2.9*d,gold,2.5);
          W(385,z-74,weight(r)+" kg · "+r.values[1]+" cm",ink,17);
        }
        const u=X(edge(i)),v=X(edge(j)),l=Math.min(u,v),h=Math.max(u,v);
        const x=(u+v)/2,y=162-(h-l)/2;
        for(const a of [u,v]){
          L(x,y,a,162,gold,4);L(a,162,a,194,gold,3);
        }
        L(x,y-14,x,y+11,ink,4);
        R(l-4,173,8+(h-l)*t,24,"#245b52",mint,4);
        scale(X(10),179,X(40),179,30,5,9,ink);
        for(let n=10;n<=40;n++)if(n%5===0)W(X(n),213,n,ink,17);
        W(150,19,live([i,j]),gold,18);
      },
      live,
      judge(s){
        const [lo,hi]=s.map(i=>depth(edge(i))).sort((a,b)=>a-b);
        const ok=near(lo,14,.01)&&near(hi,16,.01);
        return verdict(ok,"d = "+num(lo)+"–"+unit(hi,"cm"),ok?"この積載範囲ならセンサーが水に入り、安全線も越えない。":lo<13.99?"帯に、センサーがまだ水に届かない軽い荷重が入っている。":hi>16.01?"重い側で安全な喫水を超える。":"まだ塗っていない安全な荷重がある。");
      }
    };
  });

  register("spring-scale-buoyancy","浮きの水面を刻む",
    "同じ柱で押しのけた液体の体積とばねばかりの値を2組測ろう。質量 120 g、断面積 10 cm² の浮きならどこまで沈むかな。",c=>{
    const rows=duo(c);
    if(!rows)return {need:"沈める体積を変えて張力をもう一度測ろう。"};
    const [a,b]=rows,loss=(reading(a)-reading(b))/(b.x-a.x);
    const h=i=>4+i/2,Y=d=>210-9*d;
    const live=([i])=>"h = "+unit(h(i),"cm")+" · V = "+unit(10*h(i),"mL");
    return {
      keys:keys(rows),
      ask:"浮きの底から上へ水面の印を動かし、浮力と重さを釣り合わせよう。g＝10 m/s² とする。",
      hint:"体積を増やしたとき、張力の減少分は浮力の増加分だ。1 mL あたりの浮力を求めよう。",
      axes:[axis("水面の高さ",32,5,i=>unit(h(i),"cm"))],
      grips:()=>[rail(0,line(32,419,Y(4),419,Y(20)),gold)],
      draw([i],t){
        const y=Y(h(i));
        for(const [j,r] of rows.entries()){
          const x=71+105*j;
          L(x-32,44,x+32,44,steel,6);S(x,44,x,67+12*reading(r),7,10,ink);
          R(x-15,67+12*reading(r),30,39,steel,blue);
          L(x-28,106+12*reading(r)-r.x*.14,x+28,106+12*reading(r)-r.x*.14,blue,3);
          W(x,22,r.values[0]+" N",ink,18);W(x,210,r.x+" mL",blue,18);
        }
        R(270,y,180,222-y,"#1e4158","none",2);
        R(321,21,52,189,"#3e4657",ink,6);
        scale(373,210,373,30,20,5,7,ink);
        L(270,y,450,y,blue,2.4);L(316,y,419,y,gold,3);
        for(let d=0;d<=20;d+=5)W(251,Y(d),d,dim,17);
        L(330,33,364,33,red,4);L(330,42,364,42,red,4);
        A(339,112,339,112+43*t,gold,3);
        A(355,112,355,112-43*t*(10*h(i)*loss)/1.2,mint,3);
        W(414,209,"cm",ink,17);
      },
      live,
      judge([i]){
        const F=10*h(i)*loss,ok=near(F,1.2,.015);
        return verdict(ok,"F = "+unit(F,"N",3),ok?"押しのけた液体の重さが 1.2 N で、この水面で釣り合う。":F<1.2?"浮力が足りない。浮きはさらに沈み、印より上に水面が来る。":"押しのけた液体が多すぎる。浮きは上がる。");
      }
    };
  });

// A sealed sample of this same liquid acts as ballast. Each section has
  // volume 80 mL. Flipping changes the draft but never the equilibrating volume.
  kit.inquiry.revise("spring-scale-buoyancy","細い部分に水面の印をつけよう",
    "押しのけた体積とばねばかりの値を2組記録しよう。体積の差の40%だけ液体を取り、空の質量が30 gの浮きに入れて密閉する。摩擦のないガイドで浮きは鉛直に保たれる。",c=>{
    const rows=duo(c);
    if(!rows)return {need:"沈める体積を変えて張力をもう一度測ろう。"};
    const [a,b]=rows,loss=(reading(a)-reading(b))/(b.x-a.x);
    const fill=.4*Math.abs(b.x-a.x),weight=.30+fill*loss;
    const ends=["細い方が下","太い方が下"];
    const Y=h=>216-8*h;
    function displaced(f,h){
      const bottom=f?8:16;
      return Math.min(bottom,h)*(f?10:5)+Math.max(0,h-bottom)*(f?5:10);
    }
    const neck=(f,h)=>f?h>8:h<16;
    const live=([f,k])=>ends[f]+" · h = "+unit(k/2,"cm")+" · V = "+unit(displaced(f,k/2),"mL");
    return {
      keys:keys(rows),
      ask:"同じ液体を "+unit(fill,"mL")+" 入れた。矢印をタップして上下を返し、1目盛り0.5 cmの水面を動かそう。つり合いの水面を1 cmあたり5 mLの細い部分に合わせる。g＝10 m/s²。",
      hint:"張力の減少を押しのけた体積の増加で割ると、1 mLあたりの重さになる。浮きと中の液体を支える体積を求め、下から部分ごとに高さに直そう。",
      axes:[choice("浮きの向き",ends,1),axis("底から水面まで",48,6,k=>unit(k/2,"cm"))],
      grips:()=>[
        handle([0],179,194,([f,k])=>[1-f,k],mint,{tap:true}),
        rail(1,line(48,445,Y(0),445,Y(24)),gold)
      ],
      draw([f,k],t){
        const h=k/2,y=Y(h),F=displaced(f,h)*loss;
        const joint=Y(f?8:16),lower=f?49:35,upper=f?35:49,cx=307;
        // The two scale readings, and a key for the two cross-sections.
        for(const [j,r] of rows.entries()){
          const v=21+30*j;
          W(54,v,r.x+" mL",blue,18);A(97,v,117,v,dim,1.7);
          W(159,v,r.values[0]+" N",ink,18);
        }
        L(13,69,205,69,steel,1.5);
        for(const j of [0,1]){
          const v=94+j*36,w=j?28:20;
          R(44-w,v-10,2*w,20,steel,ink,3);
          W(140,v,j?"10 cm² × 8 cm":"5 cm² × 16 cm",ink,17);
        }
        W(78,174,"30 g",ink,19);
        W(78,204,"+ "+unit(fill,"mL"),blue,19);
        arc(179,194,26,-1.28,1.08,mint,2.5);
        arc(179,194,26,pi-1.28,pi+1.08,mint,2.5);
        A(192,217,178,221,mint,2.5);A(166,171,180,167,mint,2.5);
        // The gold mark moves in 5 mm increments on a continuous ruler.
        L(222,12,222,228,steel,2);
        R(237,13,132,214,"#11283e",steel,6);
        R(238,y,130,226-y,"#1a4561","none",0);
        L(cx,9,cx,231,dim,4);
        P([[cx-upper,24],[cx+upper,24],[cx+upper,joint],[cx+lower,joint],
          [cx+lower,216],[cx-lower,216],[cx-lower,joint],[cx-upper,joint]],ink,2.1,"#273c53",true);
        L(cx-upper+7,30,cx-upper+7,joint-6,dim,2);
        L(cx-lower+7,joint+6,cx-lower+7,210,dim,2);
        L(cx-upper,32,cx+upper,32,steel,3);
        L(cx-lower,208,cx+lower,208,steel,3);
        L(cx-31,joint,cx+31,joint,dim,1.4,true);
        for(let v=0;v<=24;v+=4)W(388,Y(v),v,ink,17);
        scale(409,216,409,24,48,8,13,dim);
        L(237,y,368,y,blue,3);
        L(406,y,445,y,gold,3);
        diamond(363,y,6,gold);
        A(cx-10,120,cx-10,120+43*weight*t,gold,4);
        A(cx+10,120,cx+10,120-43*F*t,mint,4);
      },
      live,
      judge([f,k]){
        const h=k/2,F=displaced(f,h)*loss,balance=near(F,weight,1e-7),thin=neck(f,h);
        const result="F = "+unit(F,"N",3)+" · W = "+unit(weight,"N",3);
        if(!thin&&!balance&&near(F,weight,loss*2.5)&&!!f===(weight/loss<80))
          return verdict(false,result,"つり合う位置が太い部分に近い。上下を返し、同じ排水体積になる高さを探そう。");
        return verdict(balance&&thin,result,!balance?
          (F<weight?"浮力が足りない。浮きが沈むと、水面の印は浮きに沿って上がる。":"浮力が重さを超えている。水面より上に出る部分を長くしよう。"):
          thin?"浮力と全体の重さがつり合った。細い部分は1 cmで5 mLしか押しのけないので、目盛りの間隔が広がる。":
          "つり合っているが、太い部分では5 mLで0.5 cmしか動かない。同じ排水体積になるように上下を返そう。");
      }
    };
  });

  register("bernoulli","側孔での出入りを止める",
    "入口速度を2通りにしてのど部のゲージ圧を測ろう。速い方の条件で円形の穴を調整し、側孔で水も空気も出入りしないようにしよう。",c=>{
    const rows=duo(c);
    if(!rows)return {need:"入口の流速を変えて、のど部のゲージ圧をもう一度測ろう。"};
    const [a,b]=rows.sort((p,q)=>q.x-p.x);
    const k=(reading(b)-reading(a))/(a.x*a.x-b.x*b.x),p0=reading(a)+k*a.x*a.x;
    // Only sweep bores whose ideal pressure stays within the original
    // instrument's −50 kPa lower limit.
    const low=Math.ceil(200*(1+8*(p0+50)/(k*a.x*a.x))**(-.25)),last=150-low;
    const ratio=i=>(low+i)/200,pressure=i=>p0-k*a.x*a.x*(ratio(i)**-4-1)/8;
    const path=pts(last,(_,u)=>polar(129,119,99,pi*.75+u*pi*1.5));
    const live=([i])=>"v₁ = "+unit(a.x,"m/s")+" · D₂/D₁ = "+num(ratio(i)*100,1)+"%";
    return {
      keys:keys(rows),
      ask:"大きい方の入口速度で、絞りを回してのど部の直径を変えよう。ゲージ圧が 0 kPa に最も近い目盛りを選ぶ。",
      hint:"直径の比を2乗すると面積の比になる。流速は面積に反比例し、圧力差は動圧の差に等しい。",
      axes:[axis("直径の比",last,last,i=>num(100*ratio(i),1)+"%")],
      grips:()=>[rail(0,path,gold)],
      draw([i],t){
        const r=ratio(i),h=57*r;
        C(129,119,91,steel,ink,1.4);C(129,119,82,bg);
        P(path,dim,2);
        for(let j=0;j<=last;j+=5)L(...path[j],...polar(129,119,j%20?94:89,pi*(.75+1.5*j/last)),dim,2);
        for(let j=0;j<9;j++){
          const d=tau*j/9;
          L(...polar(129,119,81,d+.63),...polar(129,119,82*r,d),steel,3);
        }
        C(129,119,82*r,"#205879",blue,2);
        L(129-82*r,119,129+82*r,119,gold,2);
        W(129,220,num(100*r,1)+"%",gold,19);
        for(const s of [-1,1])P([[250,119+s*57],[292,119+s*57],[360,119+s*h],[451,119+s*h]],blue,3);
        for(let j=-1;j<=1;j++)A(258,119+j*32,293,119+j*32,mint,1.6);
        for(let j=-1;j<=1;j++)A(360,119+j*h*.57,383+t*44,119+j*h*.57,mint,2);
        L(411,119-h,411,54,steel,7);C(411,54,5,gold);
        W(292,36,unit(a.x,"m/s"),ink,18);
        W(372,206,"P₂ = 0 kPa ?",gold,18);
      },
      live,
      judge([i]){
        const p=pressure(i),ok=[i-1,i+1].filter(j=>j>=0&&j<=last).every(j=>Math.abs(p)<=Math.abs(pressure(j)));
        return verdict(ok,"P₂ ≈ "+unit(p,"kPa",1),ok?"外気圧に最も近い。主流は流れていて、ゲージ圧ゼロは真空を表さない。":p>0?"水が外へ出る。のど部がまだ広すぎる。":"外気が入る。絞りすぎて流速が大きい。");
      }
    };
  });

  register("gas","プレスの配管をつなぐ",
    "ボンベ2本の絶対圧力を測ろう。上下の膜でガイド付きの板を押し合う。板は回転せず、各ボンベの圧力は一定だ。",c=>{
    const rows=duo(c);if(!rows)return {need:"条件が異なるもう1本のボンベを測ろう。"};
    const areas=[1,2,4,8],labels=["A ↓","閉じる","B ↑"];
    const area=(a,n)=>a.reduce((sum,v,i)=>sum+(v===n?areas[i]:0),0);
    const force=(a,n)=>area(a,2*n)*reading(rows[n])/10;
    const useful=a=>Math.abs(force(a,0)-force(a,1))<=6+1e-8?Math.min(force(a,0),force(a,1)):0;
    // A three-position spool at each station feeds only one side.
    const limit=Math.max(...pts(80,n=>useful(areas.map((_,i)=>Math.floor(n/3**i)%3))));
    const X=i=>96+95*i,Y=j=>68+52*j;
    const live=a=>"A ↓ "+unit(area(a,0),"cm²")+" · B ↑ "+unit(area(a,2),"cm²");
    return {
      keys:keys(rows),
      ask:"弁を上に動かすと A、下なら B、中央なら閉じる。上下の力の差を 6 N 以内にして、小さい方の力を最大にしよう。",
      hint:"膜の裏は真空だ。1 cm² に 1 kPa かけると 0.1 N。高圧側は小さな面積でも押せる。弁を1つ閉じた方がよいこともある。",
      axes:areas.map(d=>choice(d+" cm²",labels,1)),
      grips:()=>areas.map((_,i)=>rail(i,line(2,X(i),Y(0),X(i),Y(2)),gold)),
      draw(a,t){
        W(238,19,"A ↓ "+unit(reading(rows[0]),"kPa"),mint,18);
        W(238,221,"B ↑ "+unit(reading(rows[1]),"kPa"),blue,18);
        W(34,120,"cm²",dim,17);
        L(48,38,431,38,mint,4);L(48,201,431,201,blue,4);
        R(60,111,357,18,"#35475a",dim,3);
        for(const [i,d] of areas.entries()){
          const x=X(i),w=10*Math.sqrt(d),p=a[i];
          W(x+29,120,d,ink,17);
          for(const [n,y,col] of [[0,38,mint],[2,201,blue]]){
            const side=n?-1:1,on=p===n;
            L(x,y,x,y+side*28,on?col:steel,5);
            R(x-w,y+(n?-47:18),2*w,29,on?(n?"#234d76":"#28554d"):bg,on?col:steel,2);
            L(x-w,y+side*47,x+w,y+side*47,on?col:dim,3.5);
            if(on)A(x+18,y+side*45,x+18,y+side*(55+15*t),col,2.4);
          }
          L(x,68,x,172,ink,2.3,true);
          for(const j of [0,1,2])C(x,Y(j),j===p?7:4,j===p?gold:steel,j===0?mint:j===2?blue:dim,1.7);
        }
      },
      live,
      judge(a){
        const u=force(a,0),v=force(a,1),ok=near(useful(a),limit,1e-7);
        return verdict(ok,"A ↓ "+unit(u,"N",3)+" · B ↑ "+unit(v,"N",3),ok?"許された差の範囲で、両側が出せる共通の力が最大になった。":Math.abs(u-v)>6?(u>v?"A 側の力が強すぎる。上の面積を少し減らそう。":"B 側の力が強すぎる。下の合計面積を確かめよう。"):"力の差は小さい。両側の力をもっと大きくできる。");
      }
    };
  });

  register("gas-laws","ピストン用の定圧カム",
    "水槽の温度を2通りにして測ろう。低温から高温まで圧力が一定になるよう、体積をカムで連動させる。",c=>{
    const rows=duo(c,(a,b)=>a.z!==b.z);
    if(!rows)return {need:"恒温槽の温度を変えて測り、異なる温度の記録を2件残そう。"};
    rows.sort((a,b)=>a.z-b.z);
    const cal=rows.reduce((z,r)=>z+reading(r)*r.x/r.z,0)/2;
    const V=i=>2+i/10,X=i=>81+3.75*i;
    const limits=rows.map(r=>cal*r.z/c.target);
    const live=values=>values.map((i,j)=>rows[j].z+" K → "+unit(V(i),"L")).join(" / ");
    return {
      keys:keys(rows),
      ask:"2本の位置決めピンを動かそう。温度が上がる間の目標圧力は "+unit(c.target,"kPa")+"。新しいカムは 0.1 L 刻み。最も近い目盛りを使おう。",
      hint:"各記録から PV/T を求められる。指定の圧力とそれぞれの絶対温度を使い、体積を逆算しよう。",
      axes:[axis("低温側のピン",100,72,i=>unit(V(i),"L")),axis("高温側のピン",100,25,i=>unit(V(i),"L"))],
      grips:()=>[rail(0,line(100,81,51,456,51),blue),rail(1,line(100,81,175,456,175),gold)],
      draw([i,j],t){
        const lo=X(i),hi=X(j),x=mix(lo,hi,t);
        P([[81,51],[lo,51],[hi,175],[81,175]],dim,1.6,"#1e3d51",true);
        for(let k=0;k<=100;k+=10)L(X(k),48,X(k),181,steel,1,true);
        L(lo,51,hi,175,mint,3);
        L(81,51,456,51,blue,2);L(81,175,456,175,gold,2);
        const y=mix(51,175,t);
        L(81,y,x,y,ink,3);C(x,y,6,ink,bg,1.5);
        scale(81,191,456,191,100,10,8);
        for(let k=0;k<=100;k+=20)W(X(k),215,V(k),ink,18);
        W(47,215,"L",ink,19);
        for(const [n,r] of rows.entries()){
          const col=n?gold:blue;
          W(39,n?175:51,r.z+" K",col,17);
          W(n?380:145,20,unit(V(n?j:i),"L"),col,18);
        }
        W(260,20,unit(c.target,"kPa"),mint,19);
      },
      live,
      judge(a){
        const p=a.map((i,j)=>cal*rows[j].z/V(i));
        const err=a.map((i,j)=>V(i)-limits[j]),k=err.findIndex(d=>Math.abs(d)>.051);
        return verdict(k<0,p.map(x=>num(x,1)).join(" → ")+" kPa",k<0?"両端が定圧の条件に合う。直線の縁で体積が絶対温度に比例する。":rows[k].z+" K · "+(err[k]<0?"ピストンを押し込みすぎて体積が小さい。":"気体が膨らみすぎて圧力が低い。"));
      }
    };
  });

  register("heat","カップは水何グラム分か",
    "水の量を変えて平衡温度を2回測ろう。カップを表す板の幅を変え、水が放った熱をちょうど受け取らせよう。",c=>{
    const rows=duo(c);
    if(!rows)return {need:"熱い水の量を前と変えよう。カップは同じ 20°C から始める。"};
    const water=r=>r.x*(60-reading(r)),gain=r=>reading(r)-20;
    const live=([i])=>i*2+" g · C = "+unit(i*8.4,"J/K",1);
    return {
      keys:keys(rows),
      ask:"金色の板を 2 g 刻みで広げよう。各段で青い水と金色のカップの面積をそろえる。幅は水の量、高さは温度変化だ。",
      hint:"水の量と温度低下の積をカップの温度上昇で割ろう。水量が変わっても同じカップの水当量は変わらない。",
      axes:[axis("カップの水当量",30,2,i=>i*2+" g")],
      grips:()=>[rail(0,line(30,318,111,435,111),gold)],
      draw([i],t){
        for(const [j,r] of rows.entries()){
          const h=reading(r),y=90+117*j,dh=(60-h)*1.73,dg=(h-20)*1.73;
          L(13,y,445,y,dim,1.5);
          R(306-r.x*1.95,y-dh,r.x*1.95,dh,"#1c4460",blue,2);
          R(318,y-dg,i*3.9,dg,"#554028",gold,2);
          W(102,y-63,r.x+" g   −"+unit(60-h,"K"),blue,18);
          W(247,y-63,"+"+unit(h-20,"K"),gold,17);
          L(318,y+4,318+i*3.9*t,y+4,gold,2);
        }
        L(318+3.9*i,89,318+3.9*i,210,gold,2);
        scale(318,111,435,111,30,5,6);
        W(120,111,i*2+" g",gold,19);
      },
      live,
      judge([i]){
        const err=rows.map(r=>2*i-water(r)/gain(r)),ok=err.every(x=>Math.abs(x)<=1.001);
        return verdict(ok,live([i]),ok?"両段で熱量がつり合った。カップが1度上がるのに必要な熱は水量によらない。":err[0]<0?"水が放った熱が余る。カップの板がまだ狭い。":"カップ側が大きすぎる。水はそこまで熱を放っていない。");
      }
    };
  });

  register("thermo1","内部エネルギーが戻ったら仕事は",
    "内部エネルギーの変化が打ち消し合い、外への正味の仕事が正になる2区間を測ろう。仕事を巻き上げ機に伝える。",c=>{
    const Q=[90,-20,10,-50,40],Wout=r=>Q[r.x]-reading(r);
    const rows=duo(c,(a,b)=>reading(a)+reading(b)===0&&Wout(a)+Wout(b)>0);
    if(!rows)return {need:"ΔU の大きさが等しく符号が逆で、合計の吸熱が正の2操作を探そう。"};
    const work=rows.reduce((s,r)=>s+Wout(r),0);
    const height=i=>(i-20)/4,Y=h=>193-6*h,angle=i=>(229-4*i)*deg;
    const live=([i])=>"Δh = "+unit(height(i),"m")+" · ΔE = "+unit(10*height(i),"J");
    return {
      keys:keys(rows),
      ask:"巻き上げハンドルを回し、2区間で重さ 10 N の物体を何 m 持ち上げるか予測しよう。損失はなく、下げると物体が気体に仕事をする。",
      hint:"各区間の外への仕事は Q−ΔU。内部エネルギーが元に戻っても物体まで戻るとは限らない。",
      axes:[axis("フックの変位",72,20,i=>unit(height(i),"m"))],
      grips:()=>[rail(0,pts(72,i=>polar(302,108,69,angle(i))),gold)],
      draw([i],t){
        const y=Y(height(i)),x=122;
        for(const y of [79,162])L(x,y-13,x,y+13,dim,1.5,true);
        for(const [j,r] of rows.entries()){
          const v=reading(r),z=89+83*j,col=j?mint:blue;
          W(115,z-44,String.fromCharCode(65+r.x)+"   Q = "+Q[r.x]+" J",ink,18);
          A(x,z-10,x+v*1.45,z-10,col,4);
          W(115,z+13,"ΔU = "+v+" J",col,18);
        }
        const len=6/(16*deg);
        arc(302,108,69,angle(0),angle(72),dim,1.8,72);
        for(let k=0;k<=72;k+=4)L(...polar(302,108,65,angle(k)),...polar(302,108,73,angle(k)),k===20?mint:dim,k===20?4:1.4);
        C(302,108,len,steel,ink,2);
        L(302,108-len,392,108-len,ink,2.5);
        C(392,122-len,14,steel,ink,2.5);
        L(406,122-len,406,y,ink,2.5);
        L(302,108,...polar(302,108,69,angle(i)),gold,4);C(302,108,5,gold);
        R(387,y-8,38,18,steel,gold);
        L(382,193,429,193,mint,1.3,true);
        scale(436,Y(-5),436,Y(13),18,5,8);
        for(const u of [-5,0,5,10])W(454,Y(u),u,dim,17);
        W(296,215,unit(height(i),"m"),gold,18);
        W(410,51,"10 N",gold,18);
      },
      live,
      judge([i]){
        const delta=height(i)*10-work,ok=Math.abs(delta)<.1;
        return verdict(ok,live([i]),ok?"正味の吸熱が物体の位置エネルギーになった。体積まで戻るとは限らない。":delta<0?"まだ物体に伝えていない仕事がある。外への仕事は正だ。":"物体の位置エネルギーの増加が正味の仕事を超えた。");
      }
    };
  });

  register("hydrostatic-pressure","液柱の差でゼロ点のずれを消す",
    "深さを変えて2回測ろう。上が開いた別々の柱に湖水と淡水を入れ、底の膜にかかる力をつり合わせる。",c=>{
    const rows=duo(c);if(!rows)return {need:"探針の深さを変え、圧力の差から一定のずれを消そう。"};
    const [a,b]=rows,k=(reading(b)-reading(a))/(b.x-a.x),cm=i=>85+i;
    const Y=h=>197-3.8*(h-85),live=([i])=>"h = "+unit(cm(i),"cm")+" · Δp = "+unit(.098*cm(i),"kPa",3);
    return {
      keys:keys(rows),
      ask:"左は高さ 100 cm の湖水。右の淡水の高さを変え、同じ深さの底で圧力をそろえよう。淡水は 1 m で 9.8 kPa 増える。",
      hint:"圧力差を深さの差で割ろう。1 m あたりの増加分には圧力計のずれが影響しない。",
      axes:[axis("淡水柱の高さ",45,4,i=>unit(cm(i),"cm"))],
      grips:()=>[rail(0,line(45,388,Y(85),388,Y(130)),gold)],
      draw([i],t){
        for(const [j,h] of [100,cm(i)].entries()){
          const x=j?276:123,c=j?blue:mint,y=Y(h);
          P([[x-37,18],[x-37,225],[x+37,225],[x+37,18]],ink,3);
          R(x-35,y,70,223-y,j?"#25496d":"#205950","none",1);
          L(x-37,y,x+37,y,c,3);
          P([[x-41,204],[x-24,209],[x+24,204],[x+41,209]],bg,6);
          if(!j)W(x,36,h+" cm",ink,18);
        }
        R(158,213,82,13,steel,dim,2);
        L(199,209,199,230,gold,4);
        L(312,Y(cm(i)),388,Y(cm(i)),blue,2);
        scale(375,Y(85),375,Y(130),45,5,-8);
        for(let h=90;h<=130;h+=10)W(430,Y(h),h,ink,18);
        for(const p of [100,cm(i)])L(170,Y(p),227,Y(p),dim,1.4,true);
        A(162,219,162+30*t,219,mint,2.5);A(236,219,236-30*t,219,blue,2.5);
        W(406,220,cm(i)+" cm",gold,18);
      },
      live,
      judge([i]){
        const err=.098*cm(i)-k,ok=Math.abs(err)<.05;
        return verdict(ok,live([i]),ok?"底の圧力が等しい。高さの比と密度の比は逆の関係だ。":err<0?"湖水の圧力が強く、膜は淡水側に膨らむ。":"淡水の圧力が強い。ゼロ点のずれを含めていないか確認しよう。");
      }
    };
  });

  register("phase-change","氷浴の電源タイマー",
    "氷が残り、消費エネルギーが異なる2回を測ろう。測った融解熱で 150 W のヒーターを調整し、氷を 20～25 g 残す。",c=>{
    const rows=duo(c,(a,b)=>reading(a)>0&&reading(b)>0&&Math.abs(a.ys[1]-b.ys[1])>=5);
    if(!rows)return {need:"どちらも氷が残り、入力エネルギーが 5 kJ 以上違う2件を取ろう。すべて溶けた後の値は使えない。"};
    const [a,b]=rows,Lg=(b.ys[1]-a.ys[1])/(reading(a)-reading(b));
    const pack=i=>16+.5*i,heat=i=>20+.25*i;
    const live=([i,j])=>"100 g → "+unit(pack(i),"kJ")+" · 150 W × "+unit(heat(j)/.15,"s",1);
    const X=E=>36+11.5*E,angle=i=>(136+i*5.5)*deg;
    return {
      keys:keys(rows),
      ask:"氷の目盛りの 100 g 側を全融解に必要な熱量へ動かそう。タイマーで通電時間を決め、180秒以内で氷を残そう。",
      hint:"エネルギーの差を溶けた質量の差で割ろう。全部溶ける熱量は 0.5 kJ 単位で合わせ、切るときは 75～80 g だけ溶かす。",
      axes:[axis("全融解の目盛り",40,18,i=>unit(pack(i),"kJ")),axis("遮断時間",48,8,i=>unit(heat(i)/.15,"s",1))],
      grips:()=>[rail(0,line(40,X(16),46,X(36),46),mint),rail(1,pts(48,j=>polar(379,176,48,angle(j))),gold)],
      draw([i,j],t){
        const total=X(pack(i));
        R(36,38,total-36,22,"#214659",blue,3);
        scale(36,60,total,60,20,5,8,blue);
        W(95,18,"0 → 100 g",blue,18);
        W(338,18,unit(pack(i),"kJ"),mint,18);
        for(const r of rows){
          const x=X(r.ys[1]),x2=X(pack(i)*(100-reading(r))/100);
          L(x,84,x2,60,violet,1.8,true);diamond(x,84,5,violet);C(x2,60,4,mint);
        }
        scale(X(0),88,X(36),88,36,5,8);
        for(let n=0;n<=35;n+=5)W(X(n),106,n?n:"0 kJ",ink,17);
        C(379,176,50,steel,dim,1.6);
        arc(379,176,39,angle(0),angle(48),ink,1.7);
        for(let n=1;n<=48;n+=3)L(...polar(379,176,36,angle(n)),...polar(379,176,43,angle(n)),n===28?red:ink,n===28?4:1.7);
        L(379,176,...polar(379,176,48,angle(j)),gold,3);
        C(379,176,4,gold);
        R(22,137,125,81,"#14344a",dim,8);
        for(let k=0;k<4;k++)R(32+k*27,146+(k%2)*6,22,25,blue,ink,3);
        P(pts(50,(_,u)=>[33+u*103,194+9*Math.sin(u*12*pi)]),red,3);
        P([[136,194],[147,194],[147,216],[314,216],[314,176],[329,176]],dim,2);
        C(mix(314,147,t),216,4,gold);
        W(232,141,"150 W",dim,17);
        W(232,167,unit(heat(j)/.15,"s",1),gold,19);
        W(232,192,unit(heat(j),"kJ"),gold,18);
      },
      live,
      judge([i,j]){
        const cal=near(pack(i),100*Lg,.251),left=Math.max(0,100-heat(j)/Lg),ok=cal&&left>=20&&left<=25&&heat(j)<=27;
        return verdict(ok,live([i,j]),ok?"両方の実測と目盛りが合い、電源を切った後も十分な氷が残る。":!cal?"氷の目盛りを先に合わせよう。紫の測定点と溶けた質量をそろえる。":left>25?"切るのが早すぎて、溶けた量が足りない。":"熱を与えすぎて残る氷が少ないか、時間を超えている。");
      }
    };
  });

  register("heat-transfer","壁を裏返すと境目は何度",
    "熱抵抗の違う2層を選び、内外を入れ替えてもう一度測ろう。室内 20°C、屋外 0°C なら、どちらの境目が暖かいかな。",c=>{
    const rows=duo(c,(a,b)=>a.x===b.z&&a.z===b.x&&a.x!==a.z);
    if(!rows)return {need:"2以下の異なる熱抵抗を2つ選んで測り、2つの値を入れ替えて再測定しよう。"};
    const T=i=>i/4,X=v=>448-15.5*v;
    const temp=([i])=>[T(i),20-T(i)];
    const live=a=>temp(a).map((v,i)=>"#"+rows[i].n+" "+unit(v,"°C")).join(" / ");
    return {
      keys:keys(rows),
      ask:"上図の境目を左右に動かし、2つの温度分布を完成させよう。どちらも上が室内、下が屋外だ。1目盛りは 0.25°C。",
      hint:"合計熱抵抗は同じ。境目から外までの温度差は外層の熱抵抗と単位面積あたりの熱流の積だ。壁全体は 12 m²。",
      axes:[axis("最初の境目",80,4,i=>unit(T(i),"°C"))],
      grips:()=>[rail(0,line(80,X(0),54,X(20),54),gold)],
      draw(a,t){
        const ts=temp(a);
        for(const [j,r] of rows.entries()){
          const y=54+110*j,x=X(ts[j]);
          for(const s of [-1,1]){
            const val=s<0?r.x:r.z;
            R(138,y+(s<0?-37:0),310,37,val===rows[0].x?"#464135":"#203d56",dim,2);
            W(73,y+s*26,"R "+val,dim,17);
          }
          scale(138,y,448,y,40,5,4);
          P([[138,y-37],[x,y],[448,y+37]],ink,3);
          if(j)mark(x,y,mint,6);
          W(70,y,"#"+r.n+" · "+unit(ts[j],"°C"),j?mint:gold,17);
          A(18,y-31,18,y-31+62*t,red,2.4);
        }
        for(let v=0;v<=20;v+=5)W(X(v),221,v+"°",ink,17);
      },
      live,
      judge(a){
        const d=temp(a).map((v,i)=>v-reading(rows[i])*rows[i].z/12),ok=d.every(e=>Math.abs(e)<.13);
        return verdict(ok,live(a),ok?"全体の熱流は同じでも、層を入れ替えると境界温度が変わる。":d[0]>0?"最初の外層の温度低下が大きく、放熱量が実測を超える。":"最初の外層の温度低下が足りない。どちらの熱抵抗が大きいかな。");
      }
    };
  });

  register("thermal-expansion","橋の隙間を1 mm残す",
    "温度上昇を変えて余裕を2回測ろう。左と右でそれぞれ片方の温度上昇だけが起こるとき、最初の隙間はどれだけ必要かな。",c=>{
    const rows=duo(c);if(!rows)return {need:"温度上昇を変え、同じ 9 mm の隙間からもう一度測ろう。"};
    const [a,b]=rows,k=(reading(a)-reading(b))/(b.x-a.x)/2,close=k*(a.x+b.x);
    const gap=i=>3+i*.1,live=([i])=>"ΔT = "+a.x+" / "+b.x+" K · d = "+unit(gap(i),"mm");
    const path=pts(100,i=>[40+4*i,100-3.4*gap(i)]);
    return {
      keys:keys(rows),
      ask:"くさびの斜面に沿って器具を動かし、厚さを読み取ろう。左右それぞれの温度上昇後に 1 mm のすきまゲージがぴったり入るようにする。",
      hint:"測った余裕は両端の伸びで減る。片側だけの1度あたりの伸びはその半分だ。",
      axes:[axis("施工時の隙間",100,7,i=>unit(gap(i),"mm"))],
      grips:()=>[rail(0,path,gold)],
      draw([i],t){
        const h=7*gap(i),[x,y]=path[i];
        P([...path,[440,200-path[100][1]],[40,200-path[0][1]]],gold,1.8,"#523d1e",true);
        for(let n=0;n<=100;n+=2){
          const [sx,sy]=path[n];
          L(sx,sy,sx,sy+(n%10?6:12),ink,1.3);
        }
        for(let n=0;n<=100;n+=20)if(Math.abs(path[n][0]-x)>38)W(path[n][0],200-path[n][1]+13,gap(n),gold,17);
        R(x-25,y-18,48,14,steel,mint,3);
        R(x-25,204-y,48,14,steel,blue,3);
        L(x,y,x,200-y,gold,3);
        diamond(x,200-y,5,gold);
        W(240,22,unit(gap(i),"mm"),gold,19);
        W(76,22,"+"+a.x+" K",mint,18);
        W(404,22,"+"+b.x+" K",blue,18);
        for(const s of [-1,1])L(240+s*h,183,240+s*h,225,dim,1.4,true);
        const q=Math.min(t,gap(i)/close),l=240-h+14*k*a.x*q,r=240+h-14*k*b.x*q;
        R(26,197,l-26,27,"#315844",mint,3);R(r,197,454-r,27,"#254866",blue,3);
        R((l+r)/2-7,175,14,14,gold);
      },
      live,
      judge([i]){
        const free=gap(i)-close,ok=near(free,1,.051);
        return verdict(ok,"Δd = "+unit(free,"mm"),ok?"ゲージがぴったり入る。左右の伸びは違うので、両方を足して引く。":free<0?"伸びが隙間を超える。梁は接触して圧縮され、重なりはしない。":free<1?"膨張後にゲージが入らない。":"ゲージを入れても余る。最初の隙間が広すぎる。");
      }
    };
  });

  register("viscosity-reynolds","2本の染料線を比べる",
    "同じ 1 mm 管で動粘度の違う液体を測ろう。次に同じ管を2本使い、両方のレイノルズ数をそろえる。",c=>{
    const rows=duo(c,(a,b)=>a.z!==b.z);
    if(!rows)return {need:"動粘度が違う液体に替え、流量と Re を記録しよう。"};
    const k=rows.map(r=>r.ys[1]/reading(r)),flow=i=>[i/50,(90-i)/50];
    const live=([i])=>"Q₁ / Q₂ = "+flow(i).map(v=>num(v)).join(" / ")+" mL/s";
    const path=pts(90,(_,u)=>polar(240,44,130,(15+150*u)*deg));
    return {
      keys:keys(rows),
      ask:"2台のポンプの分配レバーを回そう。合計 1.8 mL/s。両方を Re 2000 未満にし、差を最小にする。",
      hint:"管径が同じなら Re は流量に比例し、動粘度に反比例する。等分でよいかな。",
      axes:[axis("左ポンプの流量",90,45,i=>unit(i/50,"mL/s"))],
      grips:()=>[rail(0,path,gold)],
      draw([i],t){
        C(240,44,13,steel,gold);P(path,dim,3);L(240,44,...path[i],gold,6);C(240,44,5,bg);
        for(let j=0;j<=90;j+=5)C(...path[j],2,ink);
        for(const [j,r] of rows.entries()){
          const x=j?402:78,q=flow(i)[j],c=j?blue:mint;
          W(x,25,"ν "+unit(r.z,"mm²/s"),c,17);
          R(x-23,47,46,66,"none",dim);R(x-19,110-30*q,38,30*q,steel,c,2);
          L(x,113,x,147,c,1+3*q);
          if(q>0)C(x,113+34*t,1.6+q,ink);
          R(x-48,196-24*q*t,96,24*q*t,j?"#294970":"#235446","none",1);
          P([[x-48,147],[x-48,196],[x+48,196],[x+48,147]],ink,2.4);
          W(x,216,unit(q,"mL"),c,18);
        }
        W(241,207,"1 s",ink,19);
      },
      live,
      judge([i]){
        const pair=x=>flow(x).map((q,j)=>q*k[j]),err=x=>Math.abs(pair(x)[0]-pair(x)[1]);
        const re=pair(i),ok=re.every(r=>r<2000)&&[i-1,i+1].every(j=>j<0||j>90||err(i)<=err(j)+1e-7);
        return verdict(ok,"Re ≈ "+re.map(r=>num(r,0)).join(" / "),ok?"流量は違うが、動粘度の違いが流速の差を補っている。":re[0]>re[1]?"左の Re が高い。左への配分が大きすぎる。":"右の Re が高い。右への配分が大きすぎる。");
      }
    };
  });

  register("continuity-hydraulic","同じ仕事でどこまで上がる",
    "入力の力を固定し、口径を替えよう。押す力と無負荷の行程から、1000 N を持ち上げる高さの限界を求める。",c=>{
    const rows=duo(c,(a,b)=>a.z===b.z);
    if(!rows)return {need:"入力の力を変えず、大きいシリンダーの口径だけを替えて測ろう。"};
    const work=Math.round(rows.reduce((s,r)=>s+reading(r)*r.ys[1],0)/2);
    const X=h=>66+h*123,Y=f=>202-f*.087,h=i=>.92+i*.04;
    const path=pts(27,i=>[X(h(i)),Y(work/h(i))]);
    const live=([i])=>"h = "+unit(h(i),"cm")+" · F ≈ "+unit(work/h(i),"N",0);
    return {
      keys:keys(rows),
      ask:"同じ仕事を表す曲線上で長方形の角を 0.04 cm 刻みで動かそう。新しいシリンダーは口径を連続に変えられる。押す力が 1000 N 以上になる最大の目盛りを探す。",
      hint:"損失がなければ力と距離の積は一定。無負荷で遠くまで動いても、力が足りなければ荷物を持ち上げられない。",
      axes:[axis("持ち上げの限界",27,10,i=>unit(h(i),"cm"))],
      grips:()=>[rail(0,path,gold)],
      draw([i],t){
        const [x,y]=path[i];
        for(const [j,r] of rows.entries()){
          const a=X(r.ys[1]),b=Y(reading(r)),col=j?mint:blue;
          R(66,b,a-66,202-b,"none",col,1);diamond(a,b,5,col);
        }
        R(66,y,(x-66)*t,202-y,"#283d52",gold,2);
        L(66,203,66,24,dim,2);
        scale(66,202,435,202,30,5,7);
        for(const v of [0,1,2,3])W(X(v),220,v+" cm",ink,17);
        for(const v of [500,1000,1500,2000]){
          W(35,Y(v),v,ink,17);
          L(66,Y(v),v===1000?94:445,Y(v),v===1000?red:steel,v===1000?2:1,true);
        }
        P(path,gold,2.5);
        W(392,20,"F / N",ink,18);
      },
      live,
      judge([i]){
        const ok=near(h(i),work/1000,.0201);
        return verdict(ok,live([i]),ok?"力が釣り合う理想の限界だ。実際に動かし始めるにはもう少し力が要る。":h(i)>work/1000?"行程が長すぎて、押す力が不足する。":"力に余裕がある。もう少し距離を取れる。");
      }
    };
  });

  register("heat-engine-principle","同時に動き出すピストン",
    "2台の始動ゲージ圧を測ろう。同じ管からゆっくり加圧し、片側だけを減圧して同時に始動させよう。",c=>{
    const rows=duo(c);if(!rows)return {need:"面積と抵抗に注目し、別のピストンの始動ゲージ圧も測ろう。"};
    const p=rows.map(reading),share=i=>[1-Math.max(0,40-i)/50,1-Math.max(0,i-40)/50];
    const live=([i])=>share(i).map((x,j)=>"#"+rows[j].n+" × "+num(100*x,0)+"%").join(" / ");
    const path=pts(80,i=>[240+3.35*(i-40),45+2.7*Math.abs(i-40)]);
    return {
      keys:keys(rows),
      ask:"減圧弁をどちらかの枝に差し込む。奥ほどゲージ圧が下がる。100% は減圧なし。両側が始動するときの供給圧の差を最小にしよう。",
      hint:"先に動く方を減圧する。始動ゲージ圧をもう一方の値で割ると、必要な割合がわかる。",
      axes:[axis("減圧弁",80,40,i=>live([i]))],
      grips:()=>[rail(0,path,gold)],
      draw([i],t){
        const areas=[4,2,6,5];
        P(path,steel,10);
        A(240,11,240,43,gold,3);
        for(let k=0;k<=80;k+=4)C(...path[k],k===40?5:2,dim);
        for(const [j,r] of rows.entries()){
          const x=j?413:67,w=16*Math.sqrt(areas[r.x]),d=share(i)[j],col=j?blue:mint;
          W(x,23,"#"+r.n,col,19);
          P([[x,128],[x,153],path[j?80:0]],steel,10);
          P([path[40],path[j?80:0],[x,153],[x,133]],col,2.1);
          R(x-w,83,2*w,62,"#22425c",dim,3);
          R(x-w,83,2*w,11,steel,col,3);
          L(x,55,x,83,ink,8);L(x-21,55,x+21,55,ink,5);
          A(x,137,x,137-39*d*t,col,3.2);
          W(x,188,num(d*100,0)+"%",col,19);
          W(x,215,unit(p[j],"kPa"),dim,17);
        }
        L(...path[40],...path[i],gold,5);
        const [x,y]=path[i],s=i<40?1:-1;
        L(x-10,y-s*12,x+10,y+s*12,ink,4);
      },
      live,
      judge([i]){
        const source=k=>share(k).map((ratio,j)=>p[j]/ratio);
        const diff=k=>Math.abs(source(k)[0]-source(k)[1]),a=source(i);
        const ok=[i-1,i+1].filter(k=>k>=0&&k<=80).every(k=>diff(i)<=diff(k)+1e-8)&&diff(i)<diff(40);
        return verdict(ok,a.map(x=>num(x)).join(" / ")+" kPa",ok?"始動に必要な供給圧の差が最小だ。さらに加圧するとピストンが動く。":a[0]<a[1]?"左が先に動く。左の圧力上昇を緩めよう。":"右が先に動く。両側の減圧比を確かめよう。");
      }
    };
  });

  register("density-lab","岩石試料の継ぎ目",
    "岩石2種類の密度を測ろう。断面が一定の棒につないだ。総質量から隠れた継ぎ目がわかるかな。",c=>{
    const rows=duo(c);if(!rows)return {need:"もう1個の岩石を完全に沈め、2つ目の密度を求めよう。"};
    const [a,b]=rows.map(reading),grams=i=>mix(b,a,i/100)*10;
    const mass=grams([25,46,71][c.variant]),X=i=>39+4*i;
    const live=([i])=>"#"+rows[0].n+" "+unit(i,"mm")+" · #"+rows[1].n+" "+unit(100-i,"mm");
    return {
      keys:keys(rows),
      ask:"棒に継ぎ目を付けよう。左は1つ目の試料。断面積 1 cm²、全長 100 mm、総質量 "+unit(mass,"g",3)+"。",
      hint:"長さを cm に直し、それぞれ断面積と密度を掛けよう。2区間の質量の和はいくらかな。",
      axes:[axis("試料の継ぎ目",100,50,i=>unit(i,"mm"))],
      grips:()=>[rail(0,line(100,X(0),91,X(100),91),gold)],
      draw([i],t){
        const x=X(i);
        for(const [a,b,col] of [[39,x,"#2b6266"],[x,439,"#485687"]]){
          R(a,65,b-a,53,col,dim,2);
          for(let k=9;k<b-a-5;k+=19){
            const y=77+24*(.5+.5*Math.sin(k));
            L(a+k-3,y+4,a+k+3,y-4,dim,2);
          }
        }
        for(const [j,r] of rows.entries())W(117+245*j,29,"#"+r.n+"  "+r.values[0]+" g/cm³",j?blue:mint,18);
        L(x,48,x,126,gold,3);
        scale(39,124,439,124,100,10,9);
        for(let k=0;k<=100;k+=20)W(X(k),148,k,ink,18);
        R(146,174,186,47,steel,dim,10);R(162,181,154,33,bg);
        W(239,198,unit(mass,"g",3),gold,21);
        L(87,168,391,168,mint,1.5+2*t);
      },
      live,
      judge([i]){
        const g=grams(i),ok=near(g,mass,.006);
        return verdict(ok,live([i])+" · "+unit(g,"g",3),ok?"2区間の質量の和が測定値と合い、継ぎ目が決まった。":g<mass?"試料が軽すぎる。密度の大きい方を長くしよう。":"試料が重すぎる。密度の小さい方を増やそう。");
      }
    };
  });

  register("atmospheric-pressure","吸盤の中央に穴を開ける",
    "2つの面積で片側の力を測ろう。同じ圧力差で投影面積 30 cm² の円板を使う。中央の丸い穴は外気に通じる。",c=>{
    const rows=duo(c);if(!rows)return {need:"外気圧を保ち、開口面積を変えてもう一度引こう。"};
    const slope=rows.reduce((s,r)=>s+reading(r)/r.x,0)/2;
    const radius=i=>i*.05,area=i=>30-pi*radius(i)**2,force=i=>slope*area(i);
    const live=([i])=>"r = "+unit(radius(i),"cm")+" · A ≈ "+unit(area(i),"cm²",3);
    return {
      keys:keys(rows),
      ask:"内外の縁は気密だ。扇形の拡大図でコンパスを広げよう。片側 50 N に耐えられる範囲で通気孔を最大にする。",
      hint:"測った力を開口面積で割ると 1 cm² あたりの力がわかる。圧力差が働くのは環の部分だけだ。",
      axes:[axis("通気孔の半径",60,15,i=>unit(radius(i),"cm"))],
      grips:([i])=>{
        const [a,b]=polar(36,120,3.8*i,-17*deg);
        return [handle([0],a,b,(_,[x,y],[s,t])=>[round(Math.hypot(x-s+a-36,y-t+b-120)/3.8,60)],gold)];
      },
      draw([i],t){
        const r=76*radius(i),R=76*Math.sqrt(30/pi);
        const sector=s=>pts(32,(_,u)=>polar(36,120,s,(52*u-26)*deg));
        P([...sector(R),...sector(r).reverse()],mint,2.3,"#204c59",true);
        arc(36,120,r,-26*deg,26*deg,gold,2.8);
        L(36,120,...polar(36,120,r,-17*deg),gold,3);C(36,120,4,gold);
        if(i)C(...polar(36,120,r,(52*t-26)*deg),4,ink);
        scale(36,120,264,120,60,10,8);
        for(let j=0;j<=3;j++)W(36+j*76,142,j,ink,18);
        W(122,200,unit(radius(i),"cm"),gold,18);
        for(const [j,v] of rows.entries()){
          const y=31+53*j;
          W(375,y,v.x+" cm² · "+v.values[0]+" N",ink,17);
          L(299,y+17,299+148*reading(v)/225,y+17,j?mint:blue,6);
        }
        C(374,171,R*.203,"#204c59",mint,2.5);
        C(374,171,r*.203,bg,gold,2);
        arc(374,171,R*.203,-26*deg,26*deg,ink,4);
      },
      live,
      judge([i]){
        const ok=force(i)>=50&&(i===60||force(i+1)<50);
        return verdict(ok,"F ≈ "+unit(force(i),"N",2),ok?"環の部分で支えられる。もう1目盛り大きくすると支えられない。":force(i)<50?"穴が大きすぎて、圧力差が働く面積が足りない。":"まだ吸着力に余裕がある。穴をもう少し広げられる。");
      }
    };
  });

  register("surface-tension","傾けた毛細管",
    "半径の違う2本で測ろう。細い方は鉛直に固定し、太い方で水が管に沿って同じ距離を上がるようにする。",c=>{
    const rows=duo(c);if(!rows)return {need:"半径の違うもう1本の管を水に入れ、高さを測ろう。"};
    rows.sort((a,b)=>a.x-b.x);
    const [a,b]=rows.map(reading);
    const distance=i=>b/Math.cos(i*deg),miss=i=>Math.abs(distance(i)-a);
    const path=pts(82,i=>polar(218,227,212.5,(i-90)*deg));
    const live=([i])=>"θ = "+i+"° · L ≈ "+unit(distance(i),"mm",1);
    return {
      keys:keys(rows),
      ask:"太い管を鉛直から右へ傾け、管に沿う水柱の長さを細い管の上昇高さに近づけよう。長い管は途中まで示す。",
      hint:"メニスカスの大きさは無視する。鉛直の高さ h は管径で決まり、管に沿う長さ L とは h＝L cos θ の関係にある。",
      axes:[axis("鉛直からの角度",82,6,i=>i+"°")],
      grips:()=>[rail(0,path,gold)],
      draw([i],t){
        R(22,227,436,10,"#22517c",blue,3);
        const angle=(i-90)*deg,length=148*distance(i)/a;
        L(71,79,218,79,dim,1.4,true);
        L(146,227-148*b/a,418,227-148*b/a,blue,1.4,true);
        L(218,17,218,227,steel,1.6,true);
        for(const [x,ang,w,l] of [[71,-pi/2,11*rows[0].x/rows[1].x,148],[218,angle,11,length]]){
          for(const d of [-1,1]){
            const pt=polar(x,227,d*w,ang+pi/2);
            L(...pt,...polar(...pt,207,ang),ink,2.3);
          }
          L(x,227,...polar(x,227,Math.min(207,l*t),ang),mint,w*1.5);
          if(l<207)C(...polar(x,227,l,ang),4,mint);
        }
        P(path,dim,1.5);arc(218,227,57,-pi/2,angle,gold,2);
        W(131,24,unit(a,"mm"),ink,18);
        W(409,25,i+"°",gold,20);
      },
      live,
      judge([i]){
        const ok=[i-1,i+1].every(j=>j<0||j>82||miss(i)<=miss(j)+1e-9);
        return verdict(ok,live([i]),ok?"管に沿った長さがほぼ等しくても、鉛直の高さは違う。":distance(i)<a?"管に沿う長さがまだ短い。同じ高さで斜めの道を長くするにはどうするかな。":"管を寝かせすぎて、水柱が管に沿って長くなりすぎた。");
      }
    };
  });
})(window.ProbeLab);
