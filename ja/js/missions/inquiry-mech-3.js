(function(kit){
  "use strict";
  const {register,axis,choice,rail,pad,handle,line}=kit.inquiry;
  const {L,A,C,R,P,W,S,wave,mint,gold,blue,red,violet,ink,dim,steel,bg}=kit.art.tools;
  const {clamp,snap,seq,n,text,deg,arc,pair,xy,scale,ticks,dial,cart}=kit.inquiryMech;
  const {abs,sin,cos,tan,sqrt,min,max,round,PI,hypot,atan2}=Math;

  register("work-power","二本のロープの仕事率を保つ",
    "速さが違い仕事率が等しい二つを測ります。次は両方で斜めに等速移動する台を引きます。角度と張力は変えません。",c=>{
    const rows=pair(c.rows,(a,b)=>a.x!==b.x&&a.ys[0]===b.ys[0]);
    if(!rows)return {need:"速さを倍にしながら水平成分を小さくし、仕事率が同じ二つを測ります。"};
    const angles=rows.map(r=>deg([0,30,45,60,45,60][r.x]));
    const out=(i,j)=>angles.map(q=>.4*(i*cos(q)+j*sin(q)));
    const X=i=>47+3.8*i,Y=j=>205-3.8*j;
    return {
      keys:rows.map(r=>r.k),
      ask:"左下が出発点です。台を 5 秒後の位置まで動かし、20 N の二本の仕事率をそれぞれ実測値の 0.2 W 以内にします。",
      hint:"台の変位をそれぞれのロープに投影します。上がるときは斜めの力の鉛直成分も仕事をし、水平な力には水平移動だけが効きます。",
      axes:[scale("水平移動",60,16,i=>i/10," m"),scale("上昇",34,0,j=>j/10," m")],
      grips:a=>[xy(a,0,1,60,34,X(0),Y(0),3.8,-3.8)],
      draw([i,j],t){
        for(let k=0;k<=65;k+=5)L(X(k),Y(0),X(k),Y(34),steel,1);
        for(let k=0;k<=35;k+=5)L(X(0),Y(k),X(68),Y(k),steel,1);
        const [x,y]=[X(i),Y(j)];
        for(const q of angles){
          const u=i*cos(q)+j*sin(q),b=q?gold:blue;
          L(x,y,X(u*cos(q)),Y(u*sin(q)),dim,1.3,true);
          A(X(0),Y(0),X(47*cos(q)),Y(47*sin(q)),b,2.5);
          C(X(u*cos(q)),Y(u*sin(q)),4,b);
          W(399,q?48:134,q?"60°":"0°",b,18);
          W(399,q?79:165,n(u/10)+" m",b,18);
        }
        L(X(0),Y(0),x,y,mint,3);R(X(i*t)-16,Y(j*t)-12,32,24,steel,mint,4);
        W(185,225,i/10+" m   ↑ "+j/10+" m",ink,17);
      },
      live:([i,j])=>text("右に @0 m、上に @1 m。各ロープ方向の変位は順に @2、@3 m です。",i/10,j/10,...out(i,j).map(v=>n(v/4))),
      judge([i,j]){
        const p=out(i,j),ok=rows.every((r,k)=>abs(r.ys[0]-p[k])<=.2);
        return {ok,note:text(ok?"二本の仕事率は @0、@1 W。台の上昇で斜めの力の鉛直成分も正の仕事をします。":"二本の仕事率は @0、@1 W。各ロープ方向への投影を 5 秒で割って速度成分を求めます。",...p.map(v=>n(v)))};
      }
    };
  });

  register("work-energy","余った仕事をためて返す",
    "違う位置で運動エネルギーが同じ二点を測ります。その間に損失のない蓄勢輪を入れて、区間中ずっと同じ速さを保ちます。",c=>{
    const rows=pair(c.rows,(a,b)=>a.x<b.x&&a.ys[0]===b.ys[0]);
    if(!rows)return {need:"引く力が抵抗より大きい側と小さい側で同じ運動エネルギーを探します。"};
    const [a,b]=rows,L0=b.x-a.x,peak=(a.x+b.x)/2,capacity=5+10*peak-peak**2-(a.ys[0]+b.ys[0])/2;
    const at=i=>a.x+i*L0/40,X=i=>36+5.2*i,Y=i=>119-11*(10-2*at(i));
    const fly=arc(40,367,113,76,130,410);
    return {
      keys:rows.map(r=>r.k),
      ask:"左の切替器で蓄勢輪がエネルギーを返し始める位置を決め、右で必要最小の容量を選びます。車が初めから持つ分はためません。",
      hint:"合力の符号が変わる点を見ます。正の仕事をため、負の仕事を補います。力と位置の図でゼロより上の三角形の面積はどれだけですか。",
      axes:[scale("切替位置",40,0,at," m"),scale("蓄勢輪の容量",40,2,j=>j/4," J")],
      grips:()=>[rail(0,line(40,X(0),119,X(40),119)),rail(1,fly,gold)],
      draw([i,j],t){
        W(141,20,"F (N)",ink,17);
        P([[X(0),119],[X(0),Y(0)],[X(20),119]],mint,2,"#153d39",true);
        P([[X(20),119],[X(40),Y(40)],[X(40),119]],gold,2,steel,true);
        L(X(i),47,X(i),188,ink,2);ticks(line(40,X(0),119,X(40),119),2,10,5);
        C(X(40*t),Y(40*t),4,ink);
        W(58,213,a.x+" m",mint,18);W(225,213,b.x+" m",gold,18);
        C(367,113,57,steel,dim);
        for(let k=0;k<6;k++){
          const q=k*PI/3+t*2*PI;
          L(367,113,367+53*cos(q),113+53*sin(q),dim,3);
        }
        dial(fly,367,113,j,4,gold);W(367,216,j/4+" J",gold,19);
      },
      live:([i,j])=>text("@0 m で切り替え、元の合力は @1 N。蓄勢輪の容量は @2 J です。",n(at(i),3),n(10-2*at(i)),j/4),
      judge([i,j]){
        if(abs(10-2*at(i))>.001)return {ok:false,note:text("切替位置で元の合力は @0 N。余分な力が消えてから不足分を補います。",n(10-2*at(i)))};
        const ok=abs(j/4-capacity)<.001;
        return {ok,note:text(ok?"蓄勢輪は @0 J をためて同じ量を返します。両端は @1 J でも、途中では仕事が余っていました。":"選んだ容量は @0 J、入口の運動エネルギーは @1 J。蓄勢輪が受けるのはこの区間の増加分だけです。",j/4,a.ys[0])};
      }
    };
  });

  register("energy-track","ブレーキを挟む二つの等速点",
    "ちょうど頂上に届く高さと一つ前を測ります。高い出発点の下りと、低い出発点で谷を越えた上りに一つずつ光ゲートを置き、同じ速さを測ります。",c=>{
    const rows=pair(c.rows,(a,b)=>a.i+1===b.i&&a.ys[0]<0&&b.ys[0]>=0);
    if(!rows)return {need:"一つは届かず次はちょうど頂上に届く、隣の二つを探します。"};
    const [a,b]=rows,G=(b.ys[0]-a.ys[0])/(b.x-a.x);
    const path=(k,i)=>[k?266+172*sqrt(i/24):214-172*sqrt(i/28),196-5.6*i];
    const slopes=[seq(28,i=>path(0,i)),seq(24,i=>path(1,i))];
    return {
      keys:rows.map(r=>r.k),
      ask:"どちらも運動エネルギー 4.9 J の瞬間を捉えます。左は高い出発点、右は低い出発点の回を使い、坂に沿って動かします。",
      hint:"余りの差を出発点の高さの差で割り、1 m 分のエネルギーを求めます。左はブレーキの前、右ではすでに 9.8 J 減っています。",
      axes:[scale("下り側の高さ",28,1,i=>i/8," m"),scale("上り側の高さ",24,1,j=>j/8," m")],
      grips:()=>[rail(0,slopes[0]),rail(1,slopes[1],gold)],
      draw([i,j],t){
        L(214,196,266,196,red,9);W(240,223,"−9.8 J",red,17);
        for(const [k,r] of [b,a].entries()){
          const p=slopes[k],q=k?j:i,col=k?gold:mint,[x,y]=p[q];
          P(p,dim,7);P(p,col,2);ticks(p,1,4,6);
          const [u,v]=p[round(k?min(q,22)*t:28-(28-q)*t)];
          C(u,v-8,6,ink,col);
          P([[x-11,y+9],[x-11,y-18],[x+11,y-18],[x+11,y+9]],col,2);
          W(178+k*124,30,"h₀ "+r.x+" m",dim,17);
          W(178+k*124,66,q/8+" m",col,19);
        }
        W(240,102,"K = 4.9 J",ink,18);
      },
      live:([i,j])=>text("左は谷底から @0 m、ブレーキ前です。右は @1 m、ブレーキ後です。",i/8,j/8),
      judge([i,j]){
        const left=G*(b.x-i/8),right=G*(3-j/8)+a.ys[0];
        if(right<0)return {ok:false,note:text("低い出発点の車は右まで @0 J 足りません。負の運動エネルギーで通ることはありません。",n(-right))};
        const ok=abs(left-4.9)<.001&&abs(right-4.9)<.001;
        return {ok,note:text(ok?"左は @0 J、右は @1 J。出発点とブレーキの有無が違えば、異なる高さで同じ速さになります。":"左は @0 J、右は @1 J。ブレーキ分は谷を越えた場合だけ引きます。",n(left),n(right))};
      }
    };
  });

  register("potential","二つの発射筒を一本の糸で結ぶ",
    "目標の上昇量を測り、同じばねで圧縮量を変えます。二つを連動する台に載せて、球の最高点をそろえられますか。",c=>{
    const above=r=>r.ys[0]-r.z;
    const rows=pair(c.rows,(a,b)=>a.x===b.x&&a.ys[0]===c.target&&abs(above(a)-above(b))>=.25&&abs(above(a)-above(b))<=2);
    if(!rows)return {need:text("上昇 @0 m を測り、近い圧縮量を試します。各高さから圧縮量を引いた値の差が 0.25〜2 m ならこの台で比べられます。",c.target)};
    const lift=i=>(i-20)/20,arm=k=>line(40,119+k*242,k?28:180,119+k*242,k?180:28);
    const gap=i=>above(rows[0])-above(rows[1])+2*lift(i);
    return {
      keys:rows.map(r=>r.k),
      ask:"片方の口を動かすと他方が逆に同じ距離動きます。固定してから発射し、地面からの最高点の差を最小にします。拡大図は自然長の白線までを示します。",
      hint:"計器は手を離した場所から測ります。口までに圧縮量ぶん上がっています。口からさらにどれだけ上がりますか。",
      axes:[scale("目標の筒の上下移動",40,20,lift," m")],
      grips:()=>[rail(0,arm(0)),rail(0,arm(1),gold)],
      draw([i],t){
        for(const [k,r] of rows.entries()){
          const col=k?gold:mint,[x,y]=arm(k)[i],s=k?-1:1;
          const u=x-52*s;
          C(u,22,10,steel,dim);L(u-10*s,22,u-10*s,y,col,2);
          L(u-10*s,y,x,y,col,2);L(x-29,104,x+29,104,dim,1.5,true);
          R(x-23,y-5,46,57,steel,col,4);L(x-23,y,x+23,y,ink,2);
          const v=y+76*r.z*(1-t);
          S(x+14*s,y+50,x+14*s,v,5,5,col);C(x+14*s,v,4,ink);
          W(242,68+k*91,(k?"Ⅱ  ":"Ⅰ  ")+n(s*lift(i))+" m",col,18);
          W(242,96+k*91,"x = "+r.z+" m",ink,17);
        }
        L(67,12,413,12,dim,2);
      },
      live:([i])=>text("目標の筒は @0 m、他方は @1 m。負は下げる向きです。球は口からそれぞれ @2 m、@3 m 下で放します。",lift(i),-lift(i),rows[0].z,rows[1].z),
      judge([i]){
        const diff=gap(i),ok=abs(diff)<=.0501;
        return {ok,note:text(ok?"最高点の差は @0 m。上昇量が違っても地面を共通の基準にすればそろいます。":"最高点の差はまだ @0 m。一方が上がり他方が下がると、高さの差は片側の移動距離の 2 倍変わります。",n(abs(diff),4))};
      }
    };
  });

  register("conservative","一周で電池はどれだけ減る？",
    "長さの違う二本の上り道を測ります。今度は巻き上げ機で等速のまま短い道を上り、長い道を下ります。下降時はエネルギーを回収できます。",c=>{
    const rows=pair(c.rows,(a,b)=>a.x<b.x);
    if(!rows)return {need:"到着点の高さは変えず長さの違う道を試します。"};
    const [a,b]=rows,F=(b.ys[0]-a.ys[0])/(b.x-a.x),used=F*(a.x+b.x);
    const supply=F*b.x>39.2,dialPts=arc(72,354,122,97,135,405);
    const modes=["回収","供給"];
    return {
      keys:rows.map(r=>r.k),
      ask:"下りの端子で回収か供給を選び、右の計器で一周の正味の消費量を示します。理想的な装置で、箱は同じ位置に同じ速さで戻ります。",
      hint:"仕事の差を距離の差で割って抵抗を求めます。下りでは重力が助けますが抵抗は妨げます。抵抗の仕事の大きさが重力の仕事を超えたらどうなりますか。",
      axes:[choice("下りの端子",modes,1),scale("一周の正味の消費",72,5,i=>i," J")],
      grips:()=>[handle([0],195,134,v=>{v[0]=1-v[0];return v;},gold,{tap:true}),rail(1,dialPts)],
      draw([h,i],t){
        const pts=[[115,185],[45,134],[45,62],[115,30],[195,62],[195,134],[115,185]];
        P(pts,steel,7);A(...pts[1],...pts[2],mint,3);A(...pts[4],...pts[5],gold,3);
        if(h)A(135,134,178,134,gold,3);else A(178,134,135,134,gold,3);
        R(79,119,54,30,steel,dim,4);
        W(106,135,"±",ink,20);W(105,73,a.x+" m ↑",mint,18);W(194,36,b.x+" m",gold,18);
        W(158,215,modes[h],gold,18);
        const k=min(5,Math.floor(6*t)),f=6*t-k;
        C(...pts[k].map((v,m)=>v+(pts[k+1][m]-v)*f),5,ink);
        C(354,122,82,steel,dim);dial(dialPts,354,122,i,6,mint);W(354,184,i+" J",ink,20);
      },
      live:([h,i])=>text("下りは@0、一周で電池が @1 J 減る設定です。上りの入力は @2 J です。",modes[h],i,a.ys[0]),
      judge([h,i]){
        if(!!h!==supply)return {ok:false,note:text("長い下りでは重力が 39.2 J を与え、抵抗で @0 J 失います。余れば回収、不足すれば供給です。",n(F*b.x))};
        const ok=abs(i-used)<.001;
        return {ok,note:text(ok?"一周で @0 J を消費。重力の仕事は相殺し、両方の道で抵抗に失う分は戻りません。":"一周で @0 J の設定です。両方の距離を抵抗の仕事に含めます。位置エネルギーは元に戻ります。",i)};
      }
    };
  });

  register("work-angle","六区間の切替ドラム",
    "3 m 進む間の仕事が符号だけ逆で絶対値が 100 J を超える二つの角度を測ります。六つの区間にこの二通りを割り当てます。",c=>{
    const rows=pair(c.rows,(a,b)=>a.ys[0]<-100&&b.ys[0]===-a.ys[0]);
    if(!rows)return {need:"右寄りと左寄りに引きます。仕事の和はゼロで、絶対値はどちらも 100 J を超える組を測ります。"};
    const len=[1,1,2,2,1,1],stops=[0,1,2,4,6,7,8],limit=rows[1].ys[0];
    const edge=u=>deg(45*u-90),at=(u,r)=>[137+r*cos(edge(u)),122+r*sin(edge(u))];
    const account=a=>{let w=0;return a.map((j,k)=>w+=rows[j].ys[0]*len[k]/3);};
    const stages=["区間 1","区間 2","区間 3","区間 4","区間 5","区間 6"];
    return {
      keys:rows.map(r=>r.k),
      ask:text("上から時計回りに読みます。扇形を押して引く向きを変えます。狭い区間 1 m、広い区間 2 m。累積仕事は 0～@0 J で、ゼロから始まりゼロに戻します。",limit),
      hint:"箱は常に右へ進みます。各区間の仕事は 3 m の実測値を長さに比例させ、向きを替えると符号が逆です。二つの長い区間をどう通すか試します。",
      axes:stages.map(label=>choice(label,rows.map(r=>r.x+"°"))),
      grips:()=>len.map((l,k)=>handle([k],...at(stops[k]+l/2,76),a=>{
        a[k]=1-a[k];return a;
      },mint,{tap:true,radius:29,mark:false,name:stages[k]})),
      draw(a,t){
        C(137,122,107,steel,dim,2);
        for(const [k,l] of len.entries()){
          const u=stops[k],b=a[k]?mint:gold,q=deg(rows[a[k]].x),[x,y]=at(u+l/2,76);
          L(...at(u,40),...at(u,107),ink,1.6);C(x,y,22,bg,b,2);
          A(x-14*cos(q),y+14*sin(q),x+14*cos(q),y-14*sin(q),b,2.7);
        }
        C(137,122,37,bg,dim);A(119,122,155,122,ink,3);
        C(...at(8*t,105),5,ink);
        const X=d=>279+21*d,Y=w=>121-39*w/limit;
        L(X(0),Y(0),X(8),Y(0),dim,2);L(X(0),Y(limit),X(8),Y(limit),red,2,true);
        const w=account(a);
        P([[X(0),Y(0)],...w.map((v,k)=>[X(stops[k+1]),Y(v)])],blue,3);
        W(365,29,n(w[5])+" J",ink,19);
      },
      live:a=>text("各区間を終えた累積仕事は順に @0 J です。",account(a).map(v=>n(v,1)).join(" / ")),
      judge(a){
        const w=account(a),k=w.findIndex(v=>v<-.0001||v>limit+.0001);
        if(k>=0)return {ok:false,note:text("区間 @0 で累積 @1 J となり範囲外です。広い区間の仕事は狭い区間の 2 倍です。",k+1,n(w[k]))};
        return {ok:abs(w[5])<.0001,note:abs(w[5])<.0001?text("二つの角度を各 4 m で使い、合計の仕事はゼロ。途中の最大 @0 J も範囲内です。",n(max(...w))):
          text("途中は範囲内ですが最後に @0 J 残ります。二つの角度で進む合計距離をそろえます。",n(w[5]))};
      }
    };
  });

  register("power-lab","どの高さで受け渡す？",
    "二回の平均仕事率を測ります。上下の台が連携し、上が前の箱を上げる間に下は次の箱を運びます。どこで受け渡すと最も速く出荷できますか。",c=>{
    const rows=pair(c.rows);
    if(!rows)return {need:"二件の運搬記録から、それぞれの平均の仕事率を測ります。"};
    const W0=[300,450,600][c.variant],[a,b]=rows.map(r=>r.ys[0]);
    const lower=i=>W0*i/40,times=i=>[lower(i)/a,(W0-lower(i))/b];
    const slow=i=>max(...times(i)),best=min(...seq(40,slow));
    const tray=line(40,142,201,142,35),clock=arc(40,355,112,85,140,400);
    return {
      keys:rows.map(r=>r.k),
      ask:text("各箱で計 @0 J 増えます。受け渡し板を動かし、遅い段の時間を最短にします。右の時計で早過ぎない最短周期を 0.1 秒刻みで決めます。空の戻りは無視します。",W0),
      hint:"一箱の位置エネルギーを高さに比例して分けます。各区間の仕事を仕事率で割った時間のうち、長い方を待ちます。",
      axes:[scale("下段での増加",40,0,lower," J"),scale("出発周期",40,4,i=>i/10," s")],
      grips:()=>[rail(0,tray,mint),rail(1,clock,gold)],
      draw([i,j],t){
        const y=tray[i][1];
        for(const x of [38,112,174,241])L(x,28,x,207,dim,3);
        L(38,201,112,201,steel,6);L(174,35,241,35,steel,6);
        for(const [x,w,z,b] of [[75,201,y,mint],[207,y,35,gold]]){
          const u=w+(z-w)*t;
          R(x-17,u-18,34,18,steel,b,4);L(x-25,u,x+25,u,b,3);
        }
        L(105,y,180,y,mint,5);ticks(tray,2,10,6);
        W(77,222,a+" W",mint,17);W(207,222,b+" W",gold,17);
        dial(clock,355,112,j,5,gold);W(355,188,j/10+" s",gold,19);
        W(355,220,W0+" J",dim,17);
      },
      live:([i,j])=>text("一箱の仕事は下段 @0 J、上段 @1 J。@2 秒ごとに一箱出します。",lower(i),W0-lower(i),j/10),
      judge([i,j]){
        const ok=slow(i)<=best+1e-8&&j===Math.ceil(10*best-1e-8);
        return {ok,note:text(ok?"二台はそれぞれ @0、@1 秒。流れ始めると同時に動くため、周期は遅い方で決まります。":"二台はそれぞれ @0、@1 秒。遅い方の行程を減らし、両方が終わってから次を出します。",...times(i).map(t=>n(t,3)))};
      }
    };
  });

  register("friction-thermal","帰り道の感熱紙",
    "左から右への累積発熱を測り、粗い区間を特定できる二つを探します。紙を替え、右端の 9 m から逆向きに進んで同じ座標で記録します。",c=>{
    const choices=(a,b)=>c.zs.filter(s=>[a,b].every(r=>abs(r.ys[0]-4.9*clamp(r.x-s,0,2))<.001));
    const rows=pair(c.rows,(a,b)=>a.ys[0]<b.ys[0]&&(a.ys[0]===4.9||b.ys[0]===4.9)&&choices(a,b).length===1);
    if(!rows)return {need:"発熱量の違う二点を測ります。一方は発熱が始まってから終わるまでの間に置きます。"};
    const s=choices(...rows)[0],X=x=>53+43*x,Y=d=>d?63:173;
    const labels=["右で大きい","左で大きい"];
    const film=[0,1].flatMap(d=>seq(28,i=>[X(i/4),Y(d),i,d]));
    return {
      keys:rows.map(r=>r.k),
      ask:"斜線の左端を動かすと帯全体が左右に動き、上下で反転します。横軸は左端からの距離、縦軸は帰りに発生した累積熱量です。",
      hint:"右端を出発した時点の熱量を考えます。逆向きに粗い区間を通り過ぎると、累積値は増える、変わらない、減るのどれでしょう。",
      axes:[scale("斜線の左端",28,0,i=>i/4," m"),choice("変化の向き",labels)],
      grips:()=>[pad(0,1,film,gold)],
      draw([i,d],t){
        const x=i/4;
        for(let k=0;k<=9;k++){
          L(X(k),54,X(k),185,steel,1.5);
          W(X(k),205,k,dim,17);
        }
        W(28,62,"9.8",ink,16);W(28,173,"0",ink,16);
        W(23,17,"J",dim,17);W(456,224,"m",dim,17);
        P([[X(0),Y(d)],[X(x),Y(d)],[X(x+2),Y(1-d)],[X(9),Y(1-d)]],mint,4);
        R(X(x),185,86,6,steel,gold,2);
        A(407,28,80,28,blue,2.5);cart(X(9-9*t),40,blue);
        if(t<1){
          const r=9*(1-t),f=clamp((r-x)/2,0,1);
          C(X(r),Y(d)*(1-f)+Y(1-d)*f,5,gold);
        }
      },
      live:([i,d])=>text("変化するのは @0～@1 m、@2。9 m での値は @3 J です。",i/4,i/4+2,labels[d],d?0:9.8),
      judge([i,d]){
        if(!d)return {ok:false,note:"右端ですでに 9.8 J です。今回は右端が出発点で、まだ粗い区間を通っていません。"};
        const ok=i/4===s,r=rows.find(r=>r.ys[0]===4.9);
        return {ok,note:ok?text("右から左へ @0 m から @1 m まで進み計 9.8 J 発生します。位置は小さくなっても熱は増えます。",s+2,s):
          text("この配置では行きの @0 m で @1 J になります。元の記録と比べて位置を確かめます。",r.x,n(4.9*clamp(r.x-i/4,0,2),3))};
      }
    };
  });

  register("energy-forms","照明パネルを何枚替える？",
    "入力をそろえ、過熱する灯と、明るさも放熱も条件を満たす灯を測ります。合計百枚の同じ消費電力の小型灯にし、高効率の灯を最少にします。",c=>{
    const rows=pair(c.rows,(a,b)=>a.x===b.x&&a.ys[0]>=720&&a.ys[1]<=250&&b.ys[1]>250);
    if(!rows)return {need:"光が 720 J 以上、熱が 250 J 以下の灯を測り、入力を変えず効率を下げて過熱する例も測ります。"};
    const [a,b]=rows,output=(i,k)=>(i*a.ys[k]+(100-i)*b.ys[k])/100;
    const safe=i=>output(i,0)>=720&&output(i,1)<=250;
    // The panel is wired in a continuous zigzag. Adjacent row ends connect.
    const wire=seq(100,i=>{
      if(!i)return [24,30];
      const j=Math.floor((i-1)/10),k=(i-1)%10;
      return [52+27*(j%2?9-k:k),30+20*j];
    });
    return {
      keys:rows.map(r=>r.k),
      ask:text("蛇行配線に沿って接点を動かし、通過した灯を高効率に替えます。全体は @0 J のまま。光 720 J 以上、熱 250 J 以下で高効率の灯を最少にします。",a.x),
      hint:"一枚は元の灯の 100 分の 1。替えるごとに二回の熱量差の 100 分の 1 が光に移ります。両方の条件を確かめます。",
      axes:[axis("高効率の枚数",100,0,i=>i+" / 100")],
      grips:()=>[rail(0,wire,gold)],
      draw([i],t){
        R(34,15,278,210,bg,steel,7);
        P(wire,dim,2);
        for(let k=1;k<=100;k++){
          const [x,y]=wire[k],b=k<=i*t?mint:steel;
          R(x-10,y-7,20,14,b,k<=i*t?mint:dim,3);
          if(k<=i*t)L(x-5,y,x+5,y,bg,2);
        }
        W(393,42,a.z+" %",mint,18);W(393,77,"× "+i,ink,22);
        W(393,139,b.z+" %",dim,18);W(393,175,"× "+(100-i),ink,22);
        W(393,214,a.x+" J",gold,17);
      },
      live:([i])=>text("効率 @0％ の灯が @1 枚、@2％ が @3 枚。一枚の入力は @4 J です。",a.z,i,b.z,100-i,a.x/100),
      judge([i]){
        const ok=safe(i)&&!safe(i-1);
        return {ok,note:text(ok?"光 @0 J、熱 @1 J。一枚少ないと条件を外れます。減った熱のぶんが光に移りました。":safe(i)?
          "光 @0 J、熱 @1 J。両方を満たしますが、高効率の枚数をさらに減らせます。":
          "光 @0 J、熱 @1 J。どちらの条件を外れたか確かめ、高効率の枚数を増やします。",n(output(i,0),3),n(output(i,1),3))};
      }
    };
  });

  kit.inquiry.revise("energy-forms","2 灯の明かりと 2 杯の冷却水",
    "入力電力量を固定し、光が 720 J 以上、熱が 250 J 以下の灯と、熱が上限を超える灯を測ります。次は電力一定の電源に交互につなぎます。",c=>{
    const rows=pair(c.rows,(a,b)=>a.x===b.x&&a.ys[0]>=720&&a.ys[1]<=250&&b.ys[1]>250);
    if(!rows)return {need:"光が 720 J 以上、熱が 250 J 以下の灯を測り、入力を変えず効率を下げて過熱する例も測ります。"};
    const [a]=rows,dialRadius=82,arm=arc(60,240,110,dialRadius,-198,18);
    const Y=g=>214-2*g;
    // The switch completes one revolution at constant speed. A conducts
    // until the movable stop, B for the remainder. The two cups are isolated.
    function split([i,j]){
      const duty=20+i,water=10+2*j;
      return rows.map((r,k)=>{
        const p=k?100-duty:duty,m=k?100-water:water;
        return {p,m,input:r.x*p/100,light:r.ys[0]*p/100,heat:r.ys[1]*p/100};
      });
    }
    function lamp(k,{m,p,input,light,heat},t){
      const x=k?360:120,u=k?434:46,sign=k?1:-1,color=k?gold:mint;
      const f=clamp(k?1-(1-t)*100/p:t*100/p,0,1);
      const y=Y(m);
      R(u-22,12,44,204,bg,dim,6);
      R(u-19,y,38,214-y,blue,"none",1);
      L(u-19,y,u+19,y,ink,3);
      for(let g=10;g<=90;g+=10)L(u+19*sign,Y(g),u+(g===50?6:12)*sign,Y(g),g<m?bg:dim,1.5);
      W(x,26,(k?"B  ":"A  ")+rows[k].z+"%",color,18);
      L(x-sign*14,110,240+sign*dialRadius,110,steel,5);
      for(let z=0;z<=8;z++){
        const angle=deg(135+z*33.75),r=20+light*f/70;
        L(x+cos(angle)*19,84+sin(angle)*19,x+cos(angle)*r,84+sin(angle)*r,color,2.2);
      }
      C(x,84,16,light*f>0?color:steel,ink,1.4);
      R(x-10,99,20,17,steel,ink,3);
      L(x-9,107,x+9,107,dim,2);
      const bend=x+sign*31;
      P([[x,116],[x,125],[bend,125],[bend,203],[u+sign*13,203],[u+sign*13,210],[u-sign*13,210]],red,3);
      if(f>0)C(bend,125+78*f,3.4,ink);
      W(x,149,input+" J",ink,18);
      W(x,182,m+" g",blue,18);
      // The thermometer uses one common scale. Water mass alone sets the
      // drag positions. A warm cup cannot change the allocation by itself.
      const sx=u-sign*29;
      L(sx,193,sx,30,steel,5);
      L(sx,193,sx,193-16*heat*f/(4.2*m),red,3);
      C(sx,193,4.8,red);
    }
    return {
      keys:rows.map(r=>r.k),
      ask:text("接点を回して @0 J を A、B の順に配分し、水面を動かして 100 g の水を分けます。光エネルギーの差は 10 J 以内、水温の上昇幅の差は 0.05°C 以内です。",a.x),
      hint:"各灯の光と熱の測定値に通電時間の割合を掛けます。熱はすべて各灯の水に伝わり、1 g を 1°C 温めるには 4.2 J が必要です。水は時間と熱のどちらに合わせますか。",
      axes:[scale("A の通電時間の割合",60,30,i=>20+i,"%"),scale("A の水量",40,20,j=>10+2*j," g")],
      grips:()=>[rail(0,arm,gold),rail(1,line(40,46,Y(10),46,Y(90)),blue),rail(1,line(40,434,Y(90),434,Y(10)),blue)],
      draw(s,t){
        const [i]=s,port=arm[i],p=20+i,results=split(s);
        for(let k=0;k<2;k++)lamp(k,results[k],t);
        const ring=arc(100,240,110,dialRadius,-270,90);
        P(ring,steel,10);P(ring.slice(0,p+1),mint,5);P(ring.slice(p),gold,5);
        ticks(arm,1,5,7,ink);
        L(240,110,...port,gold,4);C(240,110,8,steel,ink);
        // The inner sweep shows elapsed time, distinct from the gold stop.
        const q=round(100*t);
        if(q>0)P(arc(q,240,110,53,-270,-270+3.6*q),ink,2);
        W(240,141,"A "+p+"%",mint,18);
        W(240,215,a.x+" J",ink,20);
      },
      live(s){
        const [u,v]=split(s);
        return text("A は時間の @0%、電気 @1 J、水 @2 g。B は @3%、@4 J、@5 g です。",u.p,u.input,u.m,v.p,v.input,v.m);
      },
      judge(s){
        const [u,v]=split(s),light=u.light-v.light,dT=(u.heat/u.m-v.heat/v.m)/4.2;
        const lit=abs(light)<=10+1e-10,cool=abs(dT)<=.05+1e-10;
        const reading=text("光は A が @0 J、B が @1 J。水温の上昇幅の差は @2°C。",n(u.light),n(v.light),n(abs(dT),5));
        const why=!lit?text("@0 の光が多くなりました。同じ時間だけつなぐと、より多くの電気エネルギーを光に変えるのはどちらですか。",light>0?"A":"B"):
          !cool?text("光は近いのに @0 の水温の方が大きく上がりました。水 1 g あたりの吸収熱量を比べます。",dT>0?"A":"B"):
            "同じ光を得るのに、効率の高い A は電力を使う時間が短く、放出する熱も少なくなります。温度上昇をそろえるには熱に応じて水を分けます。";
        return {ok:lit&&cool,note:reading+why};
      }
    };
  });

  register("simple-machine-efficiency","二台で何 kg の水を残せる？",
    "3 m 上げられる場合と届かない場合の隣り合う損失率を測ります。二台を上下に置き、各 500 J ずつ使います。",c=>{
    const rows=pair(c.rows,(a,b)=>a.i+1===b.i&&a.ys[0]>=3&&b.ys[0]<3);
    if(!rows)return {need:"満水で 15 kg、同じ 500 J を使い、3 m をまたぐ隣の二つを測ります。"};
    const sum=rows[0].ys[0]+rows[1].ys[0],arm=arc(29,215,132,135,-180,-122);
    const water=i=>{
      const x=tan(deg(2*i));
      return 10*(x<=1?1-x/2:.5/x);
    };
    const height=i=>15*sum/(5+water(i));
    return {
      keys:rows.map(r=>r.k),
      ask:"空の容器は 5 kg、水は満水で 10 kg。柄を回して少し注ぎ、二台で 7.5 m 上がる最小角を探します。直してから上げ、各効率は変わりません。",
      hint:"各段の有効な仕事は元の重力と測った高さの積です。足して今の重力で割ります。断面は正方形で、水面は水平に保たれます。",
      axes:[scale("注ぐ角度",29,0,i=>i*2,"°")],
      grips:()=>[rail(0,arm,gold)],
      draw([i],t){
        const q=deg(i*2*t),c=cos(q),s=sin(q),z=tan(q),at=(u,v)=>[215-85*(u*c+v*s),132+85*(v*c-u*s)];
        const edge=z<=1?[at(1,z),at(1,1)]:[at(1/z,1)];
        P([...edge,at(0,1),at(0,0)],blue,2,"#154573",true);
        P([at(1,0),at(1,1),at(0,1),at(0,0)],ink,4);
        L(...at(1,0),...at(135/85,0),gold,4);P(arm,dim,1.5);ticks(arm,1,5,5);
        C(215,132,5,gold);
        W(58,185,2*i+"°",gold,20);
        W(349,37,"Ⅰ   "+rows[0].ys[0]+" m",mint,18);
        W(349,79,"Ⅱ   "+rows[1].ys[0]+" m",mint,18);
        W(349,148,n(water(i),3)+" kg",blue,20);
        W(349,194,"+ 5 kg",ink,18);
      },
      live:([i])=>text("傾き @0°、水は @1 kg 残ります。容器込みの重さ @2 N です。",2*i,n(water(i),3),n((5+water(i))*9.8,2)),
      judge([i]){
        const h=height(i),ok=h>=7.5&&(i===0||height(i-1)<7.5);
        return {ok,note:text(ok?"二台で計 @0 m 上がります。さらに多く残すと不足します。二台の損失は実測値に含まれています。":
          h<7.5?"二台で計 @0 m。まだ重いため、もう少し水を減らすと同じ仕事でより高く上がります。":
          "二台で計 @0 m。注ぎ過ぎなので角度を一目盛り戻してみます。",n(h,3))};
      }
    };
  });

  register("hydroelectric-power","四立方メートルの分水器",
    "落差が違い、目標と同じ電力を出す二つを測ります。二台を同時に使い、合計は元の一台分、それぞれが半分を受け持ちます。",c=>{
    const hit=Number(c.target.toPrecision(4));
    const rows=pair(c.rows,(a,b)=>a.ys[0]===hit&&b.ys[0]===hit&&a.z<b.z);
    if(!rows)return {need:text("違う落差でそれぞれ @0 kW を測ります。落差を増やすとき流量を絞り、表示をそろえます。",hit)};
    const at=(i,j)=>[240+13*(j-i),40+10*(i+j)];
    const fork=seq(8,i=>seq(8,j=>[...at(i,j),i,j])).flat();
    const output=a=>rows.map((r,k)=>r.ys[0]*a[k]/(4*r.x));
    return {
      keys:rows.map(r=>r.k),
      ask:text("毎秒 4 m³ 流入します。栓を下げて送水を増やし、斜めで配分します。残りは下流へ。各機が半分ずつ合計約 @0 kW を発電します。",hit),
      hint:"各機の実測電力を流量で割り、水量あたりの電力を比べます。落差が違うので水を半分ずつにする必要はありません。",
      axes:[scale("低落差側",8,0,i=>i/4," m³/s"),scale("高落差側",8,0,i=>i/4," m³/s")],
      grips:()=>[pad(0,1,fork,gold)],
      draw(a,t){
        const [i,j]=a,[x,y]=at(i,j);
        for(let k=0;k<=8;k++){
          L(...at(k,0),...at(k,8),steel,1.6);L(...at(0,k),...at(8,k),steel,1.6);
        }
        L(240,35,x,y,blue,5);
        for(const [k,r] of rows.entries()){
          const u=k?410:70,v=80+1.25*r.z,col=k?gold:mint;
          P([[x,y],[u,64],[u,v]],col,1+a[k]*.9);
          C(u,v,20,steel,col);
          for(let l=0;l<6;l++){
            const q=l*PI/3+t*a[k];
            L(u,v,u+17*cos(q),v+17*sin(q),col,2.5);
          }
          W(u,24,r.z+" m",col,18);W(u,204,a[k]/4+" m³/s",ink,17);
        }
        W(240,18,"4 m³/s",blue,18);W(240,223,"↓ "+(4-(i+j)/4)+" m³/s",dim,17);
      },
      live:([i,j])=>text("低落差側 @0、高落差側 @1、下流に直送 @2 m³/s です。",i/4,j/4,4-(i+j)/4),
      judge(a){
        const [p,q]=output(a),ok=abs(p-hit/2)<.01&&abs(q-hit/2)<.01;
        return {ok,note:text(ok?"二台は約 @0、@1 kW。落差が大きい側では 1 m³ あたりのエネルギーが大きくなります。":
          "実測の比例から各約 @0、@1 kW です。合計だけでなく各機の電力もそろえます。",n(p),n(q))};
      }
    };
  });

  register("wind-turbine","強風時の余りを弱風時へ",
    "出力が 10 kW 以上違う二台を測ります。出力の大きい方、次に小さい方を使います。最初は空の理想電池でどこまで一定に供給できますか。",c=>{
    const rows=pair(c.rows,(a,b)=>a.ys[0]-b.ys[0]>=10);
    if(!rows)return {need:"別の風車も試し、電力が 10 kW 以上違う二つの記録を探します。"};
    const [A0,B0]=rows.map(r=>r.ys[0]),[a,b]=[[1,1],[1,3],[3,1]][c.variant];
    const level=i=>30+2*i,net=i=>[(A0-level(i))*a,(level(i)-B0)*b];
    const best=2*Math.floor((A0*a+B0*b)/((a+b)*2)),Y=p=>205-2.1*(p-30);
    const split=40+230*a/(a+b);
    return {
      keys:rows.map(r=>r.k),
      ask:text("前半 @0 時間、後半 @1 時間。供給線を上下し、維持できる最大の 2 kW 刻みに合わせます。電池の縁を横に引き容量を最小にします。余剰分は捨てられます。",a,b),
      hint:"線より上の余りが前半の蓄電、足りない面積が後半に補う分です。電力の差と時間の積が電池で移すエネルギーです。",
      axes:[scale("一定出力",40,0,level," kW"),scale("電池容量",28,0,j=>2*j," kWh")],
      grips:()=>[rail(0,line(40,149,Y(30),149,Y(110))),rail(1,line(28,323,137,449,137),gold)],
      draw([i,j],t){
        const y=Y(level(i)),[extra,lack]=net(i),w=4.5*j;
        R(40,Y(A0),split-40,Y(30)-Y(A0),steel,mint,2);R(split,Y(B0),270-split,Y(30)-Y(B0),steel,blue,2);
        for(let x=45;x<split;x+=9)L(x,Y(A0),x,min(205,max(Y(A0),y)),mint,2);
        for(let x=split+4;x<270;x+=9)L(x,Y(B0),x,max(36,min(Y(B0),y)),gold,2);
        L(33,y,278,y,ink,3);L(40,205,270,205,dim,2);
        W((40+split)/2,17,A0+"",mint,16);W((270+split)/2,17,B0+"",blue,16);
        W(20,204,"30",dim,16);W(291,17,"kW",dim,16);
        W((40+split)/2,223,a+" h",mint,17);W((270+split)/2,223,b+" h",blue,17);
        R(323,91,126,82,bg,dim,5);R(323,91,w,82,steel,gold,3);
        const stored=min(2*j,max(0,extra)),now=stored*min(2*t,1)-max(0,2*t-1)*max(0,lack);
        if(t<1)R(323,94,2.25*max(0,now),76,mint,"none");
        W(382,44,level(i)+" kW",ink,19);W(382,202,(2*j)+" kWh",gold,19);
      },
      live:([i,j])=>text("一定供給 @0 kW、容量 @1 kWh。発電は前半 @2 kW、後半 @3 kW です。",level(i),2*j,A0,B0),
      judge([i,j]){
        const [extra,lack]=net(i);
        if(level(i)!==best)return {ok:false,note:text(level(i)>best?
          "必要量 @0 kWh に対し発電は @1 kWh。電池を増やしても足りません。":
          "消費 @0 kWh に対し発電 @1 kWh。一定供給をさらに上げられます。",level(i)*(a+b),n(a*A0+b*B0))};
        const ok=2*j>=lack-1e-8&&2*j-2<lack-1e-8;
        return {ok,note:text(ok?"前半の余り @0 kWh、後半の不足 @1 kWh。この容量なら補え、一段小さいと不足します。":
          "前半は @0 kWh 余り、後半は @1 kWh 不足。後半を補う分だけためれば十分です。",n(extra),n(lack))};
      }
    };
  });

  register("loop-track","浮きかけた物体を頂上まで",
    "頂上で必要な垂直抗力が負からゼロ以上に変わる隣の二つを測ります。低い方でも一周するには、頂上の両側をどこまで挟む必要がありますか。",c=>{
    const rows=pair(c.rows,(a,b)=>a.i+1===b.i&&a.ys[0]<0&&b.ys[0]>=0);
    if(!rows)return {need:"頂上で負の力が必要な高さと、一つ高くて接触が保てる高さを測ります。"};
    const [a,b]=rows,mg=(b.ys[0]-a.ys[0])*.4/(2*(b.x-a.x));
    const normal=i=>a.ys[0]+3*mg*(1-cos(deg(i*3)));
    const left=arc(30,143,125,91,-90,-180),right=arc(30,143,125,91,-90,0);
    const dir=["中心へ","中心から外へ"];
    return {
      keys:rows.map(r=>r.k),
      ask:"右端を引き、左右対称に押さえを広げます。補助が要る区間を覆う最短の 3° 刻みを選び、右の矢印で追加の力の向きを決めます。",
      hint:"頂上から h 下がると内向きに必要な抗力は頂上より 3mgh/R 増えます。元の軌道は内側にしか押せません。負ならどちら向きに押しますか。",
      axes:[scale("片側の押さえ角",30,0,i=>3*i,"°"),choice("追加の力の向き",dir)],
      grips:()=>[rail(0,right,gold),handle([1],364,127,v=>{v[1]=1-v[1];return v;},mint,{tap:true})],
      draw([i,d],t){
        C(143,125,103,"none",dim,4);C(143,125,4,ink);
        ticks(right,1,5,5);
        for(const p of [left,right]){
          L(143,125,...p[i],dim,1.4);if(i)P(p.slice(0,i+1),gold,6);
        }
        const cutoff=-Math.acos(1+a.ys[0]/(3*mg)),q=PI*(t-.5);
        const clear=d&&normal(i)>=0,u=clear?q:min(q,cutoff);
        const x=143+97*sin(u),y=125-97*cos(u);
        if(!clear&&q>=cutoff)A(x,y,x+28*cos(u),y+28*sin(u),red,2);
        C(x,y,5,clear||q<cutoff?blue:red);
        W(143,165,"± "+3*i+"°",gold,18);
        R(312,100,104,54,steel,dim,7);
        A(364,d?102:68,364,d?66:104,mint,3);
        W(364,32,dir[d],mint,18);
        W(364,194,a.ys[0]+" N",ink,18);
      },
      live:([i,d])=>text("追加の押さえは頂上の両側に各 @0°、反力は@1。元の軌道で頂上に必要な力は @2 N です。",3*i,dir[d],a.ys[0]),
      judge([i,d]){
        if(!d)return {ok:false,note:"頂上では重力が中心向きで、必要な向心力より大きくなります。さらに内側へ押しても補えません。"};
        const N=normal(i),ok=N>=0&&i>0&&normal(i-1)<0;
        return {ok,note:text(ok?"境界では元の軌道が @0 N を供給できます。頂上近くは内側の押さえが外へ押します。":
          N<0?"境界で内向きの力は @0 N 必要です。負なら元の軌道では支えられず押さえを延ばします。":
          "境界で元の軌道が @0 N 押せます。一目盛り短くしても接触を保てるか確認します。",n(N,3))};
      }
    };
  });

  kit.inquiry.revise("loop-track","2 回の走行に一つの円弧",
    "頂上で必要な垂直抗力が負の A と、ゼロ以上の B を測ります。滑らかな円弧に交換し、元の各高さから静かに放して、頂上だけを調べます。",c=>{
    const rows=pair(c.rows,(a,b)=>a.ys[0]<0&&b.ys[0]>=0);
    if(!rows)return {need:"出発高を変えて、頂上で必要な垂直抗力が負の記録と、ゼロ以上の記録を取ります。"};
    const [a,b]=rows,weight=n((b.ys[0]-a.ys[0])*.4/(2*(b.x-a.x)),6);
    const unit=170,X=138,height=i=>(14+i)/40,radius=j=>(3+j)/40,Y=h=>211-unit*h;
    // The replacement is a short circular arc, not a full loop. Its two
    // shoulders drop 0.4 R from the apex and are each 0.8 R off the axis.
    const angle=Math.atan2(.8,.6)*180/PI;
    const slider=line(28,25,Y(height(0)),25,Y(height(28)));
    // An extending horizontal sleeve keeps the grip clear of small arcs
    // and gives each radius stop enough travel on a phone.
    const edge=(i,j)=>[X+12+1.1*unit*radius(j),Y(height(i))+.4*unit*radius(j)];
    function forces([i,j]){
      const H=height(i),R=radius(j);
      return rows.map(r=>r.x<=H?null:n(weight*(2*(r.x-H)/R-1),9));
    }
    return {
      keys:rows.map(r=>r.k),
      ask:"左の支柱で頂上の高さ H、右端で半径 R を変えます。頂上で A の垂直抗力は 0〜0.25 N、B は自身に働く重力との差が 0.25 N 以内になるようにします。",
      hint:"元の半径は 0.4 m です。垂直抗力の差は半径に反比例します。頂上の高さを変えると両方の運動エネルギーが変わります。頂上では重力と垂直抗力の和が向心力です。",
      axes:[scale("頂上の高さ H",28,0,height," m"),scale("曲率半径 R",31,31,radius," m")],
      grips:([i])=>[rail(0,slider,mint),rail(1,seq(31,j=>edge(i,j)),gold)],
      draw(s,t){
        const [i,j]=s,y=Y(height(i)),r=unit*radius(j),f=forces(s);
        const path=arc(48,X,y+r,r,-90-angle,-90+angle);
        const track=seq(31,k=>edge(i,k));
        P(slider,steel,7);ticks(slider,1,4,6);
        L(25,y,X,y,mint,2.4);
        L(X,y,X,211,dim,1.5,true);
        L(20,211,287,211,steel,2);
        P(track,steel,5);ticks(track,1,4,5);
        P(path,steel,9);P(path,ink,2.2);
        L(...path.at(-1),...edge(i,j),gold,4);
        W(77,229,"H "+height(i)+" m",mint,17);
        W(223,229,"R "+radius(j)+" m",gold,17);
        // At the crest, positive normal force points down. The common
        // scale contracts for large loads, keeping both arrows in view.
        R(322,9,150,222,bg,steel,8);
        const scale=62/max(weight,...f.map(v=>abs(v||0)));
        for(const k of [0,1]){
          const x=360+73*k,color=k?gold:mint;
          W(x,29,k?"B":"A",color,18);
          W(x,52,rows[k].x+" m",ink,16);
          L(x-27,131,x+27,131,dim,1.5);
          if(f[k]===null){
            L(x-10,121,x+10,141,red,3);L(x-10,141,x+10,121,red,3);
          }else{
            const u=f[k]*scale*t;
            if(u)A(x,131,x,131+u,color,3);
            C(x,131,2.8,ink);
            W(x+18,117,f[k]===0?"0":f[k]<0?"−":"+",color,17);
          }
        }
        L(329,131+weight*scale,465,131+weight*scale,ink,1.4,true);
        W(397,214,"− ↑     N     ↓ +",dim,17);
      },
      live(s){
        const [i,j]=s;
        return text("頂上の高さ @0 m、半径 @1 m。右は頂上で必要な垂直抗力を同じ縮尺で比較した図です。下向きが正、破線は重力、× は正の速さで通過できないことを示します。",height(i),radius(j));
      },
      judge(s){
        const [u,v]=forces(s);
        if(u===null)return {ok:false,note:"頂上が A の出発点以上の高さです。途中をガイドで支えても、頂上で前進する速さは残りますか。"};
        const first=u>=0&&u<=.25,last=abs(v-weight)<=.25+1e-9;
        const reading=text("頂上で必要な垂直抗力は A が @0 N、B が @1 N。重力は @2 N。",n(u,4),n(v,4),weight);
        const why=u<0?"負なら上向きの力が必要ですが、レールが押せるのは下向きだけです。A の運動エネルギーと円弧の曲がり方を考えます。":
          first&&last?"A はほぼ重力だけで曲がり、B にはレールからさらに重力と同じくらいの力が必要です。確認したのは頂上だけです。":
          abs(v-u-weight)>.5?"二つの値の差が合いません。円弧全体を上下すると、この差は変わりますか。":
          "高さを変えると両方の垂直抗力が一緒に増減します。半径を変えると二つの値の差も変わります。";
        return {ok:first&&last,note:reading+why};
      }
    };
  });

  register("circular","弦が同じなら矢先はどちら？",
    "回転角が違い、速度変化の大きさが同じでゼロではない二つを測ります。初速度が右向きなら二つの終速度の矢印はどちらを向きますか。",c=>{
    const rows=pair(c.rows,(a,b)=>a.x<b.x&&a.ys[0]>0&&a.ys[0]===b.ys[0]);
    if(!rows)return {need:"一周より手前で半周の前後を測り、ゼロでない矢先の距離が等しい二つを探します。"};
    // Set the compass opening from the two observation strings. Its
    // fixed point is the initial velocity tip. Mirror the trial chord.
    const d=rows.reduce((s,r)=>s+r.ys[0],0)/2,S0=min(25,98/d);
    const X=210-4*S0,q=i=>(i-32)*180/64;
    const arms=arc(64,210,120,d*S0,90,270);
    const speed=i=>hypot(4-d*cos(deg(q(i))),d*sin(deg(q(i))));
    const best=min(...seq(31,i=>abs(speed(i+33)-4)));
    return {
      keys:rows.map(r=>r.k),
      ask:"コンパスの左脚を弧に沿って動かします。緑は反時計回りの小さい回転角に対応する終速度で、金色は鏡映です。向きが合い、速さが最も 4 m/s に近い目盛りを探します。",
      hint:"コンパスの固定脚は初速度の矢先で、脚の間隔は測定した速度変化の大きさです。終速度の矢先は速さの円のどちら側に来ますか。",
      axes:[scale("左向きからの緑の弦の仰角",64,25,q,"°")],
      grips:()=>[rail(0,arms,mint)],
      draw([i],t){
        C(X,120,4*S0,"none",dim,2);
        L(X,120,210,120,blue,4);L(X,16,X,224,steel,1.4);
        P(arms,steel,3);ticks(arms,1,8,4);
        for(const [k,r] of rows.entries()){
          const [x,y]=arms[k?64-i:i],b=k?gold:mint;
          A(X,120,x,y,b,3);L(210,120,x,y,b,2.2,true);
          C(210+t*(x-210),120+t*(y-120),5,b);
          W(358,33+87*k,r.x+"°",b,19);
          W(358,64+87*k,"Δv  "+r.ys[0]+" m/s",b,18);
        }
        C(210,120,6,blue,ink);C(X,120,4,ink);
        W(358,208,"|v|  "+n(speed(i),3)+" m/s",ink,18);
      },
      live:([i])=>text("緑の弦は左向きをゼロとして仰角 @0°。速さはどちらも @1 m/s、上向き成分は @2 と @3 m/s です。",q(i),n(speed(i),3),n(d*sin(deg(q(i))),3),n(-d*sin(deg(q(i))),3)),
      judge([i]){
        const ok=i>32&&abs(speed(i)-4)<=best+1e-8;
        return {ok,note:text(ok?"両方とも約 @0 m/s。同じ弦の長さでも速度変化の向きは違います。":
          "矢印は @0 m/s です。矢先を円に合わせ、反時計回りで半周する前は上か下かを考えます。",n(speed(i),3))};
      }
    };
  });

  register("centripetal","二組の分銅を一緒に浮かせる",
    "指定質量で静止させ、同じ角速度で半径を変えてもう一度測ります。二組の分銅をまとめ、98 g のゴム栓で支えるにはどの回転アームを使いますか。",c=>{
    const rows=pair(c.rows,(a,b)=>a.ys[0]===c.target&&a.z===b.z&&a.x!==b.x);
    if(!rows)return {need:text("@0 g を測った後は角速度を保ち、半径だけ変えて測ります。",c.target)};
    const w=rows[0].z,m=rows[0].ys[0]+rows[1].ys[0];
    const rate=rows.reduce((s,r)=>s+r.ys[0]/r.x,0);
    const R0=i=>(i+1)/40,X=(k,i)=>k?410-6*(i+1):70+6*(i+1),Y=k=>65+111*k;
    const pegs=[0,1].flatMap(k=>seq(35,i=>[X(k,i),Y(k),k,i]));
    return {
      keys:rows.map(r=>r.k),
      ask:"元の速さか角速度 2 倍のアームへ栓を運び、二組の分銅が静止する半径を選びます。元の栓は 49 g、穴の間隔は 0.025 m です。",
      hint:"浮かせた質量を半径で割ります。栓の質量を倍にすると同じ角速度なら 1 m あたり 2 倍です。角速度も倍なら二乗はどうなりますか。",
      axes:[choice("アームの角速度",[w+" rad/s",2*w+" rad/s"]),scale("栓の半径",35,0,R0," m")],
      grips:()=>[pad(0,1,pegs,mint)],
      draw([k,i],t){
        for(let l=0;l<2;l++){
          const x=l?410:70,y=Y(l),b=l?gold:blue,dir=l?-1:1;
          C(x,y,28,steel,b);
          for(let h=0;h<(l?8:4);h++){
            const q=PI*2*h/(l?8:4)+t*w*(l+1);
            L(x,y,x+26*cos(q),y+26*sin(q),b,2);
          }
          L(x,y,X(l,35),y,steel,13);ticks(line(36,x,y,X(l,35),y),1,4,6);
          C(x,y,6,bg,ink);
          W(x+dir*96,y-38,(l+1)*w+" rad/s",b,18);
          W(l?94:386,y,m+" g",ink,19);
        }
        L(k?410:70,Y(k),X(k,i),Y(k),mint,3);
        C(X(k,i),Y(k),13,steel,mint,2);
        W(240,222,"r = "+R0(i)+" m",mint,19);
      },
      live:([k,i])=>text("アームは @0 rad/s、半径 @1 m。回るのは 98 g、つるすのは @2 g です。",w*(k+1),R0(i),m),
      judge([k,i]){
        const held=rate*R0(i)*(k+1)**2,ok=abs(held-m)<.001;
        return {ok,note:text(ok?"この穴では @0 g を支えられます。同じ荷重なら角速度を倍にすると半径は 4 分の 1 です。":
          "この穴では @0 g 支えられます。回る栓の質量と角速度の二乗を入れ、どの穴でも合わなければアームを替えます。",n(held,3))};
      }
    };
  });

  register("angular-momentum","二つのシャッターが掃く面積",
    "角速度が 9 倍違う二つの半径を測ります。同じ 0.04 秒の露光でシャッターと歯車を合わせ、掃く面積を比べます。",c=>{
    const rows=pair(c.rows,(a,b)=>a.x<b.x&&abs(a.ys[0]-9*b.ys[0])<.005);
    if(!rows)return {need:"半径を縮めて測り、角速度が元の 9 倍に近い組を探します。表示の丸めに注意します。"};
    const [a,b]=rows,ratio=[1,3,9],fast=a.ys[0]*.04,slow=b.ys[0]*.04;
    const crank=seq(64,i=>[123+97*sin(i*.05),120-97*cos(i*.05)]);
    const gears=line(2,277,125,434,125);
    return {
      keys:rows.map(r=>r.k),
      ask:"長い柄で小半径の開き角を 0.05 rad 単位に合わせます。次に連結部を歯車に掛け、大半径の開き角を正しい比率に縮めます。",
      hint:"角速度と秒数の積が回転角です。面積は半径の二乗と回転角の積の半分です。半径が 3 倍なら減速比はいくつでしょう。",
      axes:[scale("小半径の開き角",64,0,i=>i/20," rad"),choice("減速比",["1 : 1","1 : 3","1 : 9"])],
      grips:()=>[rail(0,crank,mint),rail(1,gears,gold)],
      draw([i,j],t){
        for(const [r,d,b] of [[87,ratio[j],gold],[29,1,mint]]){
          C(123,120,r,bg,dim);
          const edge=seq(30,k=>[123+r*sin(k*i*t/(600*d)),120-r*cos(k*i*t/(600*d))]);
          P([[123,120],...edge,[123,120]],b,2,steel,true);
        }
        L(123,120,...crank[i],mint,2);ticks(crank,1,5,5);
        for(const [k,[x,y]] of gears.entries()){
          const r=13+k*6,col=k===j?gold:dim;
          C(x,y,r,steel,col);
          for(let l=0;l<12;l++){
            const q=PI*l/6;
            L(x+r*cos(q),y+r*sin(q),x+(r+4)*cos(q),y+(r+4)*sin(q),col,3);
          }
          W(x,y+49,"1:"+ratio[k],col,17);
        }
        W(352,31,a.x+" m   "+i/20+" rad",mint,18);
        W(352,68,b.x+" m   "+n(i/(20*ratio[j]),3)+" rad",gold,18);
        W(352,216,"0.04 s",ink,18);
      },
      live:([i,j])=>text("小さい円 @0 rad、大きい円 @1 rad。面積は @2 と @3 m² です。",i/20,n(i/(20*ratio[j]),3),n(a.x*a.x*i/40,3),n(b.x*b.x*i/(40*ratio[j]),3)),
      judge([i,j]){
        const ok=abs(i/20-fast)<=.02501&&abs(ratio[j]*slow-fast)<.001;
        return {ok,note:text(ok?"回転角は違いますが面積はともに約 @0 m²。角速度が 9 倍で半径の二乗は 9 分の 1 です。":
          "小さな円の面積は @0 m²。実測角速度と 0.04 秒で開き角を決め、両方の面積を近づけます。",n(ok?a.x*a.x*fast/2:a.x*a.x*i/40,3))};
      }
    };
  });

  register("rotation","同じ速さで印をそろえる",
    "通電時間を変えて同じ終角速度を測ります。同時に始動し、先に切れた盤はそのまま回ります。二台目が切れた後ずっと針をそろえます。",c=>{
    const rows=pair(c.rows,(a,b)=>a.z<b.z&&a.ys[0]===b.ys[0]);
    if(!rows)return {need:"短く強い力のモーメントと長く弱い場合を比べ、終角速度が等しく通電時間の違う二つを測ります。"};
    const [a,b]=rows,coast=b.z-a.z,w=a.ys[0],rim=arc(119,126,120,96,-90,267);
    const miss=i=>{
      const q=deg(3*i)+a.ys[1]+coast*w-b.ys[1];
      return atan2(sin(q),cos(q));
    };
    return {
      keys:rows.map(r=>r.k),
      ask:"両方とも時計回り、右の初めの向きは真上です。左の開始線を 3° 刻みで動かし、両方の通電が終わった後の向きを最も近づけます。",
      hint:"左は通電中の角に終角速度と空転時間の積を足します。右の角と比べるとき一周ぶん回っても同じ向きです。",
      axes:[scale("左の開始角",119,0,i=>3*i,"°")],
      grips:()=>[rail(0,rim,gold)],
      draw([i],t){
        ticks(rim,1,10,6);
        const time=t*b.z;
        for(const [k,r] of rows.entries()){
          const x=k?361:126,y=120,b0=k?0:deg(i*3),col=k?blue:mint;
          C(x,y,82,steel,dim);C(x,y,68,bg,dim);
          const angle=b0+r.ys[1]*min(1,time/r.z)**2+max(0,time-r.z)*w;
          L(x,y,x+86*sin(b0),y-86*cos(b0),gold,2,true);
          A(x,y,x+63*sin(angle),y-63*cos(angle),col,4);
          C(x,y,6,steel,ink);
        }
        W(359,20,a.z+" s  /  "+b.z+" s",ink,17);
        W(365,221,"Δt = "+n(coast)+" s",gold,17);
      },
      live:([i])=>text("左の開始角は時計回りに @0°、右より @1 秒長く空転します。終角速度は両方 @2 rad/s です。",3*i,n(coast),w),
      judge([i]){
        const d=miss(i),ok=abs(d)<=deg(1.5001);
        return {ok,note:text(ok?"最後の差は約 @0°。空転で @1 rad 進み、同じ角速度になるとその差が保たれます。":
          "まだ約 @0° の差です。左は空転で @1 rad 進みます。この間は加速中の平均角速度を使いません。",n(abs(d)*180/PI,1),n(coast*w,3))};
      }
    };
  });

  register("vertical-circle","二つの円を同じ高さで撮る",
    "異なる半径の最下点の張力を測ります。それぞれ上昇中に、最下点から同じ高さで撮影します。張力は同じでしょうか。",c=>{
    const R0=r=>[1,.5,1.5,.8,2][r.x],target=[1,0,-1][c.variant];
    const slope=(a,b)=>5.88*(1/R0(a)-1/R0(b));
    const rows=pair(c.rows,(a,b)=>{
      if(R0(a)>=R0(b))return false;
      const h=(a.ys[0]-b.ys[0]-target)/slope(a,b);
      return h>.01&&h<2*R0(a);
    });
    if(!rows)return {need:text("小さい円の最下点の張力が大きく、上昇中に小から大を引いた差が @0 N になる組を探します。半径 0.5 m と 1.5 m も試せます。",target)};
    const [a,b]=rows,h=i=>R0(a)*(1-cos(deg(i*3)));
    const tension=(r,i)=>r.ys[0]-5.88*h(i)/R0(r);
    const diff=i=>tension(a,i)-tension(b,i),best=min(...seq(60,i=>abs(diff(i)-target)));
    const lens=arc(60,117,120,81,90,-90);
    return {
      keys:rows.map(r=>r.k),
      ask:text("二つの図は別々に拡大しています。左の撮影点を動かすと右は同じ実際の高さに連動します。小から大の張力を引いた差を @0 N に最も近づけます。",target),
      hint:"高さ h で張力は最下点より 3mgh/r 小さくなります。同じ高さまで上がると半径が小さい方ほど張力が減ります。",
      axes:[scale("小さい円の回転角",60,0,i=>i*3,"°")],
      grips:()=>[rail(0,lens,mint)],
      draw([i],t){
        for(const [k,r] of rows.entries()){
          const x=k?359:117,b=k?gold:mint,R1=R0(r),angle=Math.acos(clamp(1-h(i)*t/R1,-1,1));
          C(x,120,81,"none",dim,2);
          const u=x+81*sin(angle),v=120+81*cos(angle);
          L(x,120,u,v,b,3);C(x,120,5,steel,ink);C(u,v,8,bg,b,3);
          L(x-76,v,u,v,dim,1.6,true);
          W(x,17,"r = "+R1+" m",b,17);W(x,223,"T₀ = "+r.ys[0]+" N",b,18);
        }
        ticks(lens,2,5,4);
      },
      live:([i])=>text("両方とも最下点から @0 m 上昇。左は @1°、右は約 @2° 回転します。",n(h(i),4),3*i,n(Math.acos(1-h(i)/R0(b))*180/PI,1)),
      judge([i]){
        const d=diff(i),ok=abs(d-target)<=best+1e-8;
        return {ok,note:text(ok?"張力は @0 と @1 N。同じ高さでも小さい円の回転角が大きく、張力も大きく減ります。":
          "張力は @0 と @1 N。高くなるほど小から大を引いた符号付きの差は小さくなります。",n(tension(a,i),3),n(tension(b,i),3))};
      }
    };
  });

  register("banked-curve","タイヤの摩擦が反転する点",
    "隣り合う二つの傾きで、必要な摩擦力がともに 1 kg 当たり 0.15 N 未満となる組を測ります。向きを補い、摩擦が不要な傾きを推定します。",c=>{
    const rows=pair(c.rows,(a,b)=>a.i+1===b.i&&max(a.ys[0],b.ys[0])<.15);
    if(!rows)return {need:"小さな値の両側を調べ、隣の二つがともに 0.15 N/kg を下回る組を探します。"};
    const [a,b]=rows,lo=a.ys[0],hi=b.ys[0],sign=["上らせる","下り側"];
    const angle=i=>n(a.x+(b.x-a.x)*i/100),edge=line(100,44,216,436,216);
    const f=([d,e,i])=>((1-2*d)*lo*(100-i)+(1-2*e)*hi*i)/100;
    return {
      keys:rows.map(r=>r.k),
      ask:"車輪の中心を押し、路面が車に及ぼす摩擦の向きを決めます。右上を正とし、カーブの中心は左です。下の指標を動かし、直線で推定した反転角に 0.01° 以内で合わせます。",
      hint:"傾きが小さいと垂直抗力だけでは曲がれません。どちら向きに押す力が足りないでしょう。この狭い範囲では符号付きの摩擦力はほぼ直線です。",
      axes:[choice(a.x+"°",sign),choice(b.x+"°",sign),scale("反転角",100,25,angle,"°")],
      grips:()=>[...rows.map((r,k)=>handle([k],100+280*k,40,v=>{v[k]=1-v[k];return v;},k?gold:mint,{tap:true})),rail(2,edge,blue)],
      draw(z,t){
        const i=z[2],x=edge[i][0],Y=v=>151-320*v;
        const ends=rows.map((r,k)=>{
          const u=100+280*k,q=deg(r.x),s=1-2*z[k],col=k?gold:mint;
          const pt=(d,h)=>[u+d*cos(q)+h*sin(q),40-d*sin(q)+h*cos(q)];
          L(...pt(-67,23),...pt(67,23),steel,8);
          C(u,40,19,bg,col,4);A(...pt(0,19),...pt(s*r.ys[0]*550,19),col,4);
          const p=[44+392*k,Y(s*r.ys[0])];
          L(p[0],151,...p,col,3);C(...p,5,col);
          W(180+120*k,75,r.x+"°",col,18);
          return p;
        });
        W(240,25,angle(i)+"°",blue,20);
        L(24,151,456,151,dim,2,true);W(17,151,"0",ink,16);
        P(ends,ink,2.5);ticks(edge,1,10,7);
        L(x,103,x,215,blue,2);C(x,Y(f(z)),5,blue);
        C(44+392*t,ends[0][1]*(1-t)+ends[1][1]*t,3,ink);
      },
      live:z=>text("小さい傾きは@0、大きい傾きは@1。@2° の符号付き摩擦力は推定 @3 N/kg です。",sign[z[0]],sign[z[1]],angle(z[2]),n(f(z),4)),
      judge(z){
        if(!z[0]||z[1])return {ok:false,note:"緩い傾斜では外側に滑りやすく、急になると逆になります。静止摩擦力はその傾向を抑えます。"};
        const ok=abs(z[2]/100-lo/(lo+hi))*(b.x-a.x)<=.010001;
        return {ok,note:text(ok?"約 @0° で垂直抗力の水平成分だけでほぼ曲がれます。":
          "指標の位置ではまだ @0 N/kg です。反転点は摩擦力の小さい方に寄ります。",ok?angle(z[2]):n(f(z),4))};
      }
    };
  });

  register("rotation-dynamics","逆向きクラッチで一周",
    "小さい方が 4 N·m 以上で倍率が 2 倍のトルクを選びます。最初の一周の時間で同じはずみ車を校正し、静止から回して逆向きのトルクで止めます。",c=>{
    const rows=pair(c.rows,(a,b)=>a.x>=4&&b.x===2*a.x);
    if(!rows)return {need:"4 N·m 以上で倍にできるトルクを測り、その 2 倍でも測ります。"};
    const [a,b]=rows,I=(a.x*a.ys[0]**2+b.x*b.ys[0]**2)/(8*PI);
    // L rises with the driving torque and falls with the reverse torque.
    // Integrating L/I through the changeover also handles overshoot.
    const turns=(u,v)=>a.x*(u*u/2+u*v-v*v)/(2*PI*I);
    const error=i=>abs(turns(.08*i,.04*i)-1);
    const peak=i=>[32+7.2*i,126-1.6*i],end=(i,j)=>[32+7.2*i+3.6*j,126-1.6*(i-j)];
    const seam=seq(40,i=>[peak(i)[0],peak(i)[1]-20]);
    return {
      keys:rows.map(r=>r.k),
      ask:text("上り線に沿って切替点を動かし @0 N·m で始動します。下り線に沿って解除点を動かし @1 N·m で逆に制動します。最後の角運動量をゼロにし、目盛りの中で最も一周に近づけます。",a.x,b.x),
      hint:"高さは角運動量、傾きはトルクです。正逆それぞれのトルクと時間の積を相殺します。面積を慣性モーメントで割ると回転角。慣性モーメントはトルクと一周の時間の二乗の積を 4π で割って求めます。",
      axes:[scale("駆動時間",40,15,i=>.08*i," s"),scale("逆トルクの時間",40,6,j=>.04*j," s")],
      grips:([i])=>[rail(0,seam),rail(1,seq(40,j=>[end(i,j)[0],end(i,j)[1]+20]),gold)],
      draw([i,j],t){
        const [x,y]=peak(i),[u,v]=end(i,j);
        W(74,20,n(.08*i)+" s",mint,18);W(177,20,n(.04*j)+" s",gold,18);
        W(322,20,"L = "+n(.08*(i-j)*a.x)+" N·m·s",ink,17);
        const z=[32,126];
        P([z,[x,y],[u,v],[u,126]],steel,1,steel,true);
        L(24,126,469,126,ink,1.5);L(...z,32,51,dim);
        ticks(line(60,32,126,464,126),1,5,5);
        L(...z,...peak(40),dim,1.5,true);L(x,y,...end(i,40),dim,1.5,true);
        L(...z,x,y,mint,4);L(x,y,u,v,gold,4);
        L(x,y,x,y-21,mint,3);L(u,v,u,v+21,gold,3);
        C(x,y,4,mint);C(u,v,4,gold);
        const elapsed=t*(.08*i+.04*j),p=min(.08*i,elapsed),q=elapsed-p;
        const angle=2*PI*turns(p,q);
        C(433,64,25,bg,ink);L(433,39,433,45,ink,3);
        A(433,64,433+21*sin(angle),64-21*cos(angle),blue,3);
        C(32+90*elapsed,126-20*(p-2*q),4,blue);
        W(75,217,n(turns(.08*i,.04*j),3)+" rev",ink,20);
      },
      live:([i,j])=>text("駆動 @0 s、逆向き @1 s。最後の角運動量は @2 N·m·s、正味の回転は約 @3 周です。",n(.08*i),n(.04*j),n(.08*a.x*(i-j)),n(turns(.08*i,.04*j),3)),
      judge([i,j]){
        if(i!==j)return {ok:false,note:text("角運動量は @0 N·m·s。ゼロを過ぎても解除しないと逆転します。",n(.08*a.x*(i-j)))};
        const ok=error(i)<=min(error(i-1),error(i+1));
        return {ok,note:text(ok?"約 @0 周で静止します。二つの測定から求めた慣性モーメントは @1 kg·m² です。":
          "止まりましたが、角運動量をゼロにするだけでは角度は決まりません。今は @0 周。両方の時間を変えて面積を一周分に近づけます。",n(turns(.08*i,.04*i),3),n(I,3))};
      }
    };
  });

  register("cavendish-balance","ねじれがゼロでも支えに力が働く？",
    "質量が異なり、ねじれ角が同じ二組を測ります。大球を同じ台に載せ、棒の両端にある同じ小球を引かせます。正面の一対ごとの引力だけを考えます。",c=>{
    const rows=pair(c.rows,(a,b)=>a.x<b.x&&a.ys[0]===b.ys[0]);
    if(!rows)return {need:"大球を替え、中心間の距離を変えて同じねじれ角を探します。"};
    const M=[10,20,30,40,60,80],D=[20,30,40,40,50,60];
    const mass=rows.map(r=>M[r.x]),d=j=>14+2*j;
    const force=j=>rows.map(r=>r.ys[0]/rows[0].ys[0]*(D[r.x]/d(j))**2);
    const X=[85,395],Y=201,suspension=line(50,X[0],Y,X[1],Y);
    const slides=X.map(x=>seq(20,j=>[x,Y-3.1*d(j)]));
    return {
      keys:rows.map(r=>r.k),
      ask:"上から見た図で大球のどちらかを動かし、合力を元の一球の引力の 1.92～2.08 倍にします。つり糸を移し、左右の力のモーメントを打ち消します。",
      hint:"元のねじれ角が等しいので、元の引力も等しくなります。各球について、元と今の中心間距離の比を二乗して引力に掛けます。腕の長さはつり糸から小球までです。",
      axes:[scale("左端からつり糸まで",50,25,i=>2*i," cm"),scale("球の中心どうしの距離",20,11,d," cm")],
      grips:()=>[rail(0,suspension,blue),...slides.map((p,k)=>rail(1,p,k?gold:mint))],
      draw([i,j],t){
        const [x]=suspension[i],F=force(j),y=slides[0][j][1];
        for(const p of slides){P(p,steel,5);ticks(p,1,5,6);}
        L(85,y,395,y,steel,11);L(85,y,395,y,dim,2);
        L(85,Y,395,Y,dim,9);ticks(suspension,1,5,6,ink);
        for(const [k,u] of X.entries()){
          const col=k?gold:mint;
          C(u,y,k?21:13,col,ink);C(u,Y,7,ink,col);
          A(u,Y-7,u,Y-7-min(3.1*d(j)-30,30+10*max(...F))*F[k]/max(...F)*t,col,3);
          W(k?446:34,112,mass[k]+" kg",col,16);
          W(k?348:132,224,(k?100-2*i:2*i)+" cm",col,17);
        }
        C(x,Y,13,bg,blue);L(x,Y-14,x,Y-31,blue,2);
        R(189,13,102,30,bg,dim,6);W(240,28,d(j)+" cm",ink,18);
      },
      live:([i,j])=>text("中心間距離 @0 cm、腕の長さは左 @1 cm、右 @2 cm。元の一球の引力を 1 とすると、現在は @3 と @4 です。",d(j),2*i,100-2*i,...force(j).map(x=>n(x,3))),
      judge([i,j]){
        const [a,b]=force(j),net=a+b,twist=2*i*a-(100-2*i)*b;
        if(abs(twist)>1e-6)return {ok:false,note:text(twist>0?
          "合力は元の @0 倍ですが、左のモーメントが大きくなります。引力は同じ向きでも、つり糸の周りの回転方向は逆です。":
          "合力は元の @0 倍ですが、右のモーメントが大きくなります。どちらの腕を短くすればよいでしょう。",n(net,3))};
        const ok=abs(net-2)<=.08;
        return {ok,note:text(ok?"ねじれはゼロでも支えには元の @0 倍の合力がかかります。モーメントがつり合っても合力は残ります。":
          "モーメントはつり合い、合力は元の @0 倍です。腕の長さを保って台ごと動かします。",n(net,3))};
      }
    };
  });

  register("kepler-orbits","内惑星が太陽から最も離れて見える夜",
    "外側の半径が内側の 1.65～2.25 倍の円軌道を二つ測ります。両惑星は太陽の右から同時に反時計回りに出発します。外側から見て内惑星と太陽の角度が初めて最大になるのはいつでしょう。",c=>{
    const rows=pair(c.rows,(a,b)=>!a.z&&!b.z&&b.x>=1.65*a.x&&b.x<=2.25*a.x);
    if(!rows)return {need:"離心率をゼロにして、長半径が 1.65～2.25 倍違う二つを測ります。"};
    const [a,b]=rows,r=a.x/b.x,T=a.ys[0],U=b.ys[0];
    // The line of sight is tangent at greatest elongation. The angle at
    // the Sun grows at the difference of the measured angular rates.
    const year=Math.acos(r)/(2*PI*(1/T-1/U));
    const X=139,Y=120,R0=102,inside=arc(36,X,Y,r*R0,0,-180),outside=arc(36,X,Y,R0,0,-90);
    const sep=(i,j)=>deg(5*i-2.5*j);
    const apparent=(i,j)=>atan2(r*abs(sin(sep(i,j))),1-r*cos(sep(i,j)))*180/PI;
    return {
      keys:rows.map(r=>r.k),
      ask:"二つの惑星を同じ時刻に最も近い目盛りに置きます。内側は 5°、外側は 2.5° 刻みです。内側が先行し、金色の観測点で離角が最大となる瞬間を探します。",
      hint:"視線が内側の円に接すると最も離れて見え、太陽・内惑星・観測点が直角三角形を作ります。それぞれの回転数に公転周期を掛けると、同じ時間になるはずです。",
      axes:[scale("内惑星の公転角",36,6,i=>5*i,"°"),scale("観測点の公転角",36,5,j=>2.5*j,"°")],
      grips:()=>[rail(0,inside),rail(1,outside,gold)],
      draw([i,j],t){
        C(X,Y,r*R0,"none",steel,4);C(X,Y,R0,"none",steel,4);
        ticks(inside,1,3,5);ticks(outside,1,3,5);L(X,Y,X+R0,Y,dim,1,true);
        const p=inside[i],q=outside[j];
        L(X,Y,...p,mint,2);L(X,Y,...q,gold,2);L(...p,...q,ink,3);
        const u=atan2(Y-q[1],X-q[0]),v=atan2(p[1]-q[1],p[0]-q[0]);
        const delta=atan2(sin(v-u),cos(v-u));
        P(seq(20,k=>[q[0]+25*cos(u+k*delta/20),q[1]+25*sin(u+k*delta/20)]),gold,3);
        C(X,Y,10,gold,ink);
        C(X+r*R0*cos(deg(5*i*t)),Y-r*R0*sin(deg(5*i*t)),5,mint);
        C(X+R0*cos(deg(2.5*j*t)),Y-R0*sin(deg(2.5*j*t)),6,gold);
        W(361,34,5*i+"°    "+n(i*T/72,3)+" yr",mint,18);
        W(361,74,2.5*j+"°    "+n(j*U/144,3)+" yr",gold,18);
        W(361,137,"離角",ink,18);
        W(361,176,n(apparent(i,j),2)+"°",ink,24);
      },
      live:([i,j])=>text("内側では @0 年、外側では @1 年経過。離角 @2°、内側の先行角 @3° です。",n(i*T/72,3),n(j*U/144,3),n(apparent(i,j),2),5*i-2.5*j),
      judge([i,j]){
        const ok=abs(i-72*year/T)<=.500001&&abs(j-144*year/U)<=.500001;
        if(ok)return {ok,note:text("約 @0 年後に視線が接します。内惑星と太陽の距離は一定でも、外側から見た離角は大きくなった後に小さくなります。",n(year,3))};
        if(abs(i*T/72-j*U/144)>T/144+U/288)return {ok,note:text("二つの位置の日付が @0 年ずれ、各円の半目盛りずつを合わせた誤差を超えています。同じ時刻にそろえます。",n(abs(i*T/72-j*U/144),3))};
        return {ok,note:text("離角は @0° です。半径の比から接する時の太陽を頂点とする角を求め、公転角速度の差で時刻を決めます。",n(apparent(i,j),2))};
      }
    };
  });

  register("satellite-orbit","二つの衛星が通る観測点",
    "地心距離が最短の衛星と速さが 2 番目の衛星を測ります。どちらも地球の右側の近地点から接線方向に出発し、両方が通る点を上半分で探します。同時に着く必要はありません。",c=>{
    const rows=pair(c.rows,(a,b)=>a.x===0&&b.x===2);
    if(!rows)return {need:"地心距離が最短の衛星と、速さが 2 番目の衛星を測ります。エネルギーの負号に注意します。"};
    // Distances in 1000 km. At an intersection (-x, y) a focus-centred
    // ellipse has r - e*x = p*(1+e), where p is its perigee radius.
    const work=[0,1,-1][c.variant],target=rows.map((r,k)=>r.ys[0]+(k?0:work));
    const p=[7,10],X=311,Y=191,s=4.5;
    function orbit(i,j,k){
      const x=i+12,y=j+10,d=p[k],e=(hypot(x,y)-d)/(x+d);
      return {e,energy:398.6*(e-1)/(2*d)};
    }
    const energy=(i,j)=>p.map((_,k)=>orbit(i,j,k).energy);
    return {
      keys:rows.map(r=>r.k),
      ask:text("A（近地点 7,000 km）には接線方向に 1 kg 当たり @0 MJ の仕事を加え、B は変えません。観測点を動かし、二つの軌道の比力学的エネルギーを各目標の 0.22 MJ/kg 以内に合わせます。",work),
      hint:"測定値に 1 kg 当たりの仕事を加えた値が目標です。比力学的エネルギーが負で小さすぎると長軸が短くなります。左右に動かすと両軌道が変わり、上下の移動は近地点が近い A に強く効きます。",
      axes:[scale("地心から左へ",32,2,i=>1000*(i+12)," km"),scale("地心から上へ",12,1,j=>1000*(j+10)," km")],
      grips:a=>[xy(a,0,1,32,12,X-12*s,Y-10*s,-s,-s,blue)],
      draw([i,j],t){
        const x=X-s*(12+i),y=Y-s*(10+j);
        for(let k=0;k<=6;k++)L(X-10*s*k,35,X-10*s*k,Y,steel,1,true);
        L(14,Y,361,Y,dim,1.5);L(X,12,X,Y,dim,1.5);
        L(x,y,x,Y,blue,1.5,true);L(x,y,X,y,blue,1.5,true);
        C(X,Y,6.371*s,steel,blue,2);C(X,Y,3,ink);
        for(const [k,d] of p.entries()){
          const {e,energy:E}=orbit(i,j,k),far=d*(1+e)/(1-e),col=k?gold:mint;
          // Draw the upper half in fixed physical scale, clipping distant
          // arcs at the frame instead of shrinking the Earth's scale.
          let segment=[];
          for(let u=-d;u<=min(66,far)+.5;u+=.5){
            const z=min(u,far),v=Y-s*sqrt(max(0,(1-e*e)*(z+d)*(far-z)));
            if(v>=10)segment.push([X-s*z,v]);
            if(v<10||u>=min(66,far)){
              if(segment.length>1)P(segment,col,2.5);
              segment=[];
            }
            if(u>=far)break;
          }
          C(X+s*d,Y,4,col);
          const z=-d+t*(12+i+d);
          C(X-s*z,Y-s*sqrt(max(0,(1-e*e)*(z+d)*(far-z))),4,col);
          W(417,31+k*84,k?"B":"A",col,18);
          W(417,62+k*84,n(E,3),col,20);
        }
        W(417,189,"MJ/kg",ink,18);
        W(148,218,"(−"+(i+12)+", "+(j+10)+") × 10³ km",ink,17);
      },
      live:([i,j])=>text("地心から左 @0 km、上 @1 km。軌道から推定した値は A が @2、B が @3 MJ/kg です。",(i+12)*1000,(j+10)*1000,...energy(i,j).map(x=>n(x,3))),
      judge([i,j]){
        const E=energy(i,j),delta=E.map((x,k)=>x-target[k]),k=abs(delta[0])>=abs(delta[1])?0:1;
        const ok=abs(delta[k])<=.22;
        return {ok,note:ok?text("両軌道とも許容範囲です。どちらも束縛されますが、目標の比力学的エネルギーが約 @0 MJ/kg 違うため同じ位置での速さも異なります。",n(abs(target[0]-target[1]),3)):
          text(delta[k]<0?"@0 は目標より @1 MJ/kg 低い値です。近地点を保って楕円の反対側をもっと遠くにします。":
          "@0 は目標より @1 MJ/kg 高い値です。仕事の符号を確認し、長軸を短くします。",k?"B":"A",n(abs(delta[k]),3))};
      }
    };
  });

  register("conical-pendulum","二つの座席を同じ大きさの円に",
    "同じ 0.8 m のひもで開き角が 15～35° と 50° を超える二つの回転を測ります。二つの座席を別々に回し、円の大きさと支えへの横向きの力を近づけます。",c=>{
    const rows=pair(c.rows,(a,b)=>a.ys[0]>=15&&a.ys[0]<=35&&b.ys[0]>50);
    if(!rows)return {need:"開き角が 15～35° の記録を取り、さらに速くして 50° を超える記録を取ります。"};
    const H=rows.map(r=>.8*cos(deg(r.ys[0]))),plate=[5,10,20,40,60];
    const len=(k,i)=>.8+(k?-1:1)*.025*i;
    const radius=(k,i)=>sqrt(len(k,i)**2-H[k]**2);
    const mass=z=>100+plate.reduce((s,m,k)=>s+m*z[k+1],0);
    const force=(k,z)=>(k?100:mass(z))/1000*rows[k].x**2*radius(k,z[0]);
    const X=240,Y=23,s=150;
    const seats=rows.map((r,k)=>seq(11,i=>[X+(k?1:-1)*s*radius(k,i),Y+s*H[k]]));
    const rack=k=>70+85*k;
    return {
      keys:rows.map(r=>r.k),
      ask:"両席は各 100 g。どちらかを引き 1.6 m のひもを分け、半径差を 3 cm 以内にします。おもりを遅い席に着脱し、横向きの力の差を速い席の 3% 以内にします。",
      hint:"開いたまま同じ角速度で回るとき、高低差は一定で、元のひもの長さと開き角の余弦の積です。横向きの力は質量、角速度の二乗、半径の積です。",
      axes:[scale("遅い席のひも",11,0,i=>len(0,i)," m"),...plate.map(m=>choice(m+" g",["台に置く","遅い席に載せる"]))],
      grips:()=>[...seats.map((p,k)=>rail(0,p,k?gold:mint)),...plate.map((m,k)=>handle([k+1],rack(k),190,z=>{z[k+1]=1-z[k+1];return z;},mint,{tap:true}))],
      draw(z,t){
        const i=z[0];L(X,Y,X,155,dim,1,true);C(X,Y,8,steel,ink);
        for(const [k,r] of rows.entries()){
          const [x,y]=seats[k][i],u=k?422:58,col=k?gold:mint;
          P(seats[k],steel,6);ticks(seats[k],1,2,5);
          L(X,Y,x,y,col,3);L(X,y,x,y,col,1.5,true);
          const q=r.x*(1-t);
          C(X+(x-X)*cos(q),y+6*sin(q),4,col);
          R(x-15,y-5,30,13,steel,col,5);
          W(u,26,r.x+" rad/s",col,17);W(u,57,n(len(k,i),3)+" m",ink,17);
          W(u,104,(k?100:mass(z))+" g",col,18);
          W(u,139,n(100*radius(k,i),1)+" cm",ink,17);
        }
        L(30,162,450,162,steel,2);
        for(const [k,m] of plate.entries()){
          const x=rack(k),on=z[k+1];
          R(x-27,175,54,30,on?mint:steel,on?ink:dim,5);
          W(x,222,m+" g",on?mint:dim,17);
          if(on){L(x-22,190,x-18,195,bg,3);L(x-18,195,x-13,185,bg,3);}
        }
      },
      live:z=>text("遅い席は @0 g、速い席は 100 g。半径は @1、@2 cm、横向きの力は @3、@4 N です。",mass(z),...rows.map((r,k)=>n(100*radius(k,z[0]),2)),n(force(0,z),3),n(force(1,z),3)),
      judge(z){
        const d=abs(radius(0,z[0])-radius(1,z[0]));
        if(d>.03)return {ok:false,note:text("半径差は @0 cm。おもりでは安定した開き角は変わりません。小さい円の側にひもを分けます。",n(100*d,1))};
        const f=100*(force(0,z)/force(1,z)-1),ok=abs(f)<=3;
        return {ok,note:text(ok?"半径差は @0 cm、横向きの力の差は @1%。遅い席に加えた質量が角速度の低さを補いました。":
          "半径差は約 @0 cm。速い席に対する遅い席の横向きの力の差は @1%。正なら遅い席が重すぎます。",n(100*d),n(ok?abs(f):f,2))};
      }
    };
  });
})(window.ProbeLab);
