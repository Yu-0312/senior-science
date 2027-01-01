/* Mechanics. Instruments for the second investigation, independent of saved runs. */
(function(kit) {
  "use strict";
  const {abs,cos,sin,sqrt,hypot,atan2,min,max,round,PI}=Math, fmt=kit.format;
  const range=(n,first=0,step=1)=>Array.from({length:n},(_,i)=>Number((first+i*step).toFixed(6)));
  const tick=(v,last)=>max(0,min(last,round(v)));
  const rad=degrees=>PI*degrees/180, close=(a,b)=>abs(a-b)<1e-7;
  // A grab keeps its original part even when the pointer crosses a second one.
  const from=(grab,x,y)=>[grab?.x??x,grab?.y??y];
  const fresh=grab=>!grab||grab.first;


  kit.field("projectile","壁越しの仕分け台車",v=>{
    const [x0,w,hole]=[[8,2,18],[15,-2,10],[4.5,.5,2]][v];
    const X=z=>60+22*z,Y=z=>152-6.5*z;
    const shot=(h,u)=>{
      const t=sqrt(h/5),atWall=h-5*(4/u)**2,dx=(u-w)*t-x0;
      return {t,atWall,dx,through:abs(atWall-hole)<=.5+1e-8};
    };
    return {
      prompt:"x＝0 から球を水平に投げます。x＝4 m にある穴の高さは "+hole+"±0.5 m。台車は "+x0+" m から同時に "+w+" m/s で動きます。空気抵抗を無視し、g＝10 m/s² とします。穴を通して台車の中心から 0.25 m 以内に落としてください。",
      hint:"まず壁に届くまでの時間を求めます。鉛直方向の落下距離は時間だけで決まります。次に着地までの時間から台車の中心位置を求めます。",
      why:"台車から見た水平方向の速度は両者の速度の差です。壁も台車と一緒に動くとき、壁に届く時刻はどの速度から求めますか？",
      axes:[{label:"投げ出す高さ（m）",choices:range(13,5,1.25),rail:true,start:4},{label:"初速（m/s）",choices:range(6,3),start:4}],
      gesture:"左の発射口を上下に動かし、水平の矢印の長さを変えてください。",action:"投げる",
      aim(x,y,z,g){
        const [u,a]=from(g,x,y);
        if(u<82)return [0,tick(((152-y)/6.5-5)/1.25,12)];
        if(u<206&&abs(a-Y((g?.values||z)[0]))<29)return [1,tick((x-60)/16-3,5)];
        return null;
      },
      judge([h,u]){
        const {atWall,dx,through}=shot(h,u);
        if(!through)return [false,atWall<0?"壁の手前で落ちました。発射口を高くするか初速を上げてください。":"壁に届いた高さは "+fmt(atWall)+" m。"+(atWall>hole?"壁に届く前にもう少し落下させてください。":"壁までの時間を短くするか発射口を高くしてください。")];
        const ok=abs(dx)<=.25+1e-8;
        return [ok,"穴を通った高さは "+fmt(atWall)+" m。落下位置から台車の中心位置を引くと "+fmt(dx)+" m。"+(ok?"台車に入りました。":dx>0?"落下位置が右にずれています。":"落下位置が左にずれています。")];
      },
      motion:{ms:2600,labels:["球と台車が同時に出発","水平移動を比較","球の到達点を確認"]},
      draw({L,A,C,R,W,P,mint,gold,blue,red,ink,dim,steel,bg},[h,u],tested,phase=1){
        const {t,through,dx}=shot(h,u),y=Y(h),end=tested?phase*(through?t:min(t,4/u)):min(.38,t);
        const missed=tested&&phase===1&&(!through||abs(dx)>.25+1e-8);
        R(30,17,14,142,steel);R(22,y-11,42,22,blue,ink,4);C(60,y,5,bg,ink,2);
        const a=X(4),b=Y(hole);R(a-4,10,8,b-13,steel);R(a-4,b+3,8,149-b,steel);
        for(const k of [-1,1])L(a-8,b+k*3.25,a+8,b+k*3.25,gold,2);
        L(22,154,459,154,steel,2);
        const cart=(q,c)=>{R(q-7,152,14,8,c,ink,2);L(q-5.5,152,q+5.5,152,c,3);for(const d of [-5,5])C(q+d,163,3,dim);};
        cart(X(x0),blue);A(X(x0),140,X(x0)+w*22,140,blue,2);
        if(tested)cart(X(x0+w*end),gold);
        P(range(31).map(i=>{const k=end*i/30;return [X(u*k),Y(h-5*k*k)]}),missed?red:mint,2.5);
        C(X(u*end),Y(h-5*end*end),3,missed?red:mint);
        if(tested)C(X(u*end),Y(h-5*end*end),6,"none",missed?red:mint,1.6);
        A(60,y,60+16*u,y,ink,2.5);C(60+16*u,y,6,mint,bg,2);
        W(67,183,fmt(h)+" m",blue,19);W(185,183,u+" m/s",mint,19);W(352,183,"x₀ = "+x0+" m",ink,19);
      }
    };
  });

  kit.field("motion-sensor","移動しながら受け取る反響音",v=>{
    const speed=[-34,68,-68][v],last=speed*.02;
    const X=t=>39+17.5*t,Y=d=>147-20*d;
    const echo=(t,d)=>[1000*d/t,1000*(d-last)/(20-t)];
    return {
      prompt:"センサーは x＝0 から "+speed+" m/s で等速運動し、発音から 20 ms 後に右の固定壁からの反響音を受けました。静止した空気中での音速は 340 m/s。反射時刻と壁の位置を復元してください。",
      hint:"横軸は時間、縦軸は位置です。音の進路を出発点から右上へ、受信点から時間をさかのぼって左上へ描きます。傾きの大きさは同じです。",
      why:"受信点が動くと往路と復路の距離が異なります。往復時間の半分から推定した距離は、実際より長くなりますか、短くなりますか？",
      axes:[{label:"反射時刻（ms）",choices:range(11,5),rail:true,start:5},{label:"壁までの距離（m）",choices:range(11,1.7,.34),rail:true,start:5}],
      gesture:"発音点から緑の音線を引くか測定リングを動かし、右側の金色の反射板を上下させます。往復の傾きを比べ、リングが壁に重なるか確かめよう。",action:"時刻を検証",
      aim(x,y,[t,d],g){
        const [u,w]=from(g,x,y);
        if(u>391&&u<463&&w>=30&&w<=133)return [1,tick((147-y)/6.8-5,10)];
        // Orthogonal projection on the calibrated 340 m/s outgoing wavefront.
        const time=(a,b)=>((a-39)*17.5+(147-b)*6.8)/(17.5**2+6.8**2);
        const [base]=g?.values||[t];
        if(hypot(u-X(base),w-Y(.34*base))<=26)return [0,tick(base-5+time(x,y)-time(u,w),10)];
        if(hypot(u-39,w-147)<=24){
          if(hypot(x-u,y-w)<=8)return [0,base-5];
          return [0,tick(time(x,y)-5,10)];
        }
        return null;
      },
      judge([t,d]){
        const [a,b]=echo(t,d),ok=close(a,340)&&close(b,340);
        return [ok,"往路の速さは "+fmt(a)+" m/s、復路 "+fmt(b)+" m/s。"+(ok?"往復とも音速に一致しました。":close(a,b)?"往路と復路の距離を一緒に直してください。":a>b?"往路が速いです。反射点を右にずらしてみてください。":"復路が速いです。反射を早めてみてください。")];
      },
      motion:{ms:3000,labels:["センサーから発音","壁に届く時刻を確認","反響音の到着を照合"]},
      draw({L,A,C,W,R,mint,gold,blue,ink,dim,steel},[t,d],tested,phase=1){
        const x=X(t),y=Y(d),r=Y(last);
        L(39,21,39,183,steel,2);L(39,147,389,147,steel,2,"4 5");
        for(const k of range(11,5)){L(X(k),Y(5.1),X(k),Y(1.7),steel,1);L(X(5),Y(k*.34),X(15),Y(k*.34),steel,1);}
        L(427,Y(1.7),427,Y(5.1),dim,3);
        for(let k=5;k<=15;k++)L(418,Y(.34*k),436,Y(.34*k),dim,1.5);
        R(405,y-6,44,12,gold,ink,4);L(394,y,405,y,gold,2);
        A(39,Y(0),389,r,blue,3);C(389,r,4,blue);C(39,147,4,blue);
        L(39,y,394,y,gold,2,"5 4");L(39,147,x,y,tested?steel:mint,3);L(x,y,389,r,tested?steel:ink,3);C(x,y,7,gold,ink,2);
        if(!tested){
          L(39,Y(0),X(15),Y(.34*15),mint,2.5,"3 3");
          const sample=Y(.34*t);
          L(x,sample,x,y,mint,1.5,"3 3");C(x,sample,10,"none",mint,3);
        }
        if(tested){
          // Draw a wave at 340 m/s, even if the proposed kink implies
          // a different speed. Stop the ray at the moving receiver.
          const now=phase*20,bounce=d/.34,end=min(now,2*d/(.34+speed/1000)),up=min(bounce,end);
          L(39,147,X(up),Y(.34*up),mint,3);
          if(end>bounce)L(X(bounce),y,X(end),Y(2*d-.34*end),ink,3);
          C(X(now),Y(now*speed/1000),6,"none",blue,2);
          C(X(end),Y(end<=bounce ? .34*end : 2*d-.34*end),5,ink,mint,2);
        }
        W(221,24,t+" ms  ·  "+fmt(d)+" m",gold,19);W(429,max(137,r+6),"20 ms",blue,19);
        W(73,172,"0 ms",blue,19);
        if(tested){const [a,b]=echo(t,d);if(20*phase>=t)W(165,187,fmt(a)+" m/s",mint,19);if(phase===1)W(280,187,fmt(b)+" m/s",ink,19);}
      }
    };
  });

  kit.field("chase-and-meet","周回コースの撮影地点",v=>{
    const [u,w,lead,n]=[[5,-5,40,1],[10,5,20,2],[-5,10,15,3]][v];
    const wrap=z=>(z%60+60)%60, step=60/abs(u-w);
    const first=(u>w?lead:60-lead)/abs(u-w);
    const lap=t=>({a:wrap(u*t),b:wrap(lead+w*t),count:max(0,1+Math.floor((t-first)/step))});
    const pos=(cx,r,angle)=>[cx+r*sin(angle),100-r*cos(angle)];
    const angle=(x,y)=>atan2(x,100-y)/(2*PI)+1;
    return {
      prompt:"1 周 60 m、時計回りを正とします。A は 0 m 地点から "+u+" m/s、B は "+lead+" m 地点から "+w+" m/s で同時に出発し、等速で動きます。カメラの位置と時刻を選び、2 人が "+n+" 回目に並ぶ瞬間を撮ってください。",
      hint:"毎秒どれだけ弧に沿った距離が縮まるかを考えます。再び並ぶまでに相対位置が 1 周分進みます。最後に A が進んだ距離をコース上の位置に直します。",
      why:"並ぶ時間間隔は一定でも、場所が変わることがあります。何回目に再び同じ場所で並びますか？",
      axes:[{label:"撮影地点（m）",choices:range(12,0,5),rail:true,start:2},{label:"撮影時刻（s）",choices:range(18,1),rail:true,start:7}],
      gesture:"甲か乙をつかみ、走る方向に何周でもなぞろう。シャッター時刻のその選手の位置にカメラが移ります。カメラや秒針も個別に動かせます。",action:"撮影",
      aim(x,y,z,g){
        const [a,b]=from(g,x,y);
        const near=([p,q])=>hypot(a-p,b-q)<18;
        const [s,start]=near(pos(118,54,0))?[u,0]:near(pos(118,68,PI*lead/30))?[w,lead]:[];
        const radius=hypot(x-118,y-100);
        if(s&&g){
          const now=atan2(x-118,100-y);
          if(g.first){g.last=now;g.arc=0;return [0,z[0]/5];}
          if(radius<24)return [0,z[0]/5];
          // Unwrap successive bearings so one continuous lap advances
          // by the runner's own period, even for anticlockwise travel.
          const d=now-g.last;
          g.arc=max(0,min(18*abs(s)*PI/30,g.arc+Math.sign(s)*atan2(sin(d),cos(d))));
          g.last=now;
          if(g.arc<.04)return [0,z[0]/5];
          const duration=1+tick(g.arc*30/(PI*abs(s))-1,17);
          return [[0,wrap(start+s*duration)/5],[1,duration-1]];
        }
        if(abs(hypot(a-118,b-100)-80)<20&&radius>=24)return [0,round(12*angle(x-118,y))%12];
        if(abs(hypot(a-358,b-100)-69)<24&&hypot(x-358,y-100)>14)return [1,(round(18*angle(x-358,y))+17)%18];
        return null;
      },
      judge([z,t]){
        const {a,b,count}=lap(t),ok=z===a&&a===b&&count===n;
        return [ok,"A "+a+" m、B "+b+" m。並んだ回数は "+count+" 回です。"+(ok?"時刻も場所も一致しました。":count>n||count===n&&a!==b?"シャッターを切るのが遅すぎます。":count<n?"次に並ぶ時刻はまだ先です。":"2 人がいる位置にカメラを移してください。")];
      },
      motion:{ms:4000,labels:["2 人が同時に出発","並んだ回数を数える","選んだ時刻に撮影"]},
      draw({C,L,A,W,R,mint,gold,blue,ink,dim,steel,bg},[z,t],tested,phase=1){
        for(const r of [47,61,75])C(118,100,r,"none",steel,2);
        for(let i=0;i<12;i++)C(...pos(118,75,PI*i/6),3,dim);
        const [x,y]=pos(118,80,PI*z/30);
        if(!tested)L(x,y,...pos(118,46,PI*z/30),gold,1.5,true);
        R(x-11,y-8,22,16,gold,ink,3);C(x,y,5,bg,ink,1.5);
        const time=tested?phase*t:0,{a,b,count}=lap(time);
        if(!tested){
          const predicted=lap(t);
          for(const [d,r,c]of [[predicted.a,54,mint],[predicted.b,68,blue]])C(...pos(118,r,PI*d/30),6,"none",c,1.8);
        }
        if(tested)for(let i=0;i<count;i++){
          const angle=PI*wrap(u*(first+i*step))/30;
          C(...pos(118,41,angle),4,gold,bg,1.5);
        }
        for(const [d,r,c,s] of [[a,54,mint,u],[b,68,blue,w]]){
          const p=PI*d/30,q=pos(118,r,p),f=Math.sign(s);A(...q,...pos(118,r,p+.36*f),c,2);C(...q,6,c,bg,2);
        }
        W(118,tested?87:105,z+" m",gold,19);
        if(tested)W(118,113,"× "+count,ink,19);
        W(230,92,"0 ↑",ink,19);W(230,118,"↻ +",dim,19);
        C(358,100,80,bg,steel,3);
        for(let i=1;i<=18;i++){const k=PI*i/9;L(...pos(358,72,k),...pos(358,80,k),dim,i%3?1:3);}
        const tip=pos(358,68,PI*t/9),hand=tested?pos(358,68,PI*time/9):tip;
        L(358,100,...hand,ink,3);C(...tip,7,gold);
        if(tested)C(...hand,5,blue,ink,1.5);
        C(358,100,33,bg,steel,1);W(358,106,t+" s",ink,19);
      }
    };
  });

  kit.field("inertia","斜めの布端と二枚の皿",v=>{
    const [a,b,c,d]=[[2,2,3,2],[4,2,2,1],[1,2,4,1]][v];
    const bands=[[[0,.5],[0,.25]],[[.5,.6],[.3,.55]],[[.25,.35],[.25,.35]]][v];
    const goal=["青と金の皿の移動をそれぞれ 0.5、0.25 m 以内に抑える最小の半径を探す。","青の皿は 0.5～0.6 m、金の皿は 0.3～0.55 m 移動させる。","両方の皿を 0.25～0.35 m 移動させる。"][v];
    // At equality the trailing edge never passes the point contact.
    const roll=(l,r)=>[[l,a,b],[1.4-l,c,d]].map(([s,h,k],j)=>{
      const u=r/5,D=u*u-2*h*s,clear=D>1e-8;
      const t=clear?2*s/(u+sqrt(D)):u/h,w=h*t;
      const end=t+(clear?w/k:0),x=w*t/2+(clear?w*w/(2*k):0);
      const [lo,hi]=bands[j],ok=clear&&x>=lo-1e-8&&x<=hi+1e-8;
      return {s,h,k,t,w,end,x,clear,ok};
    });
    const tail=range(13,.1,.1),radii=range(13,5);
    const best=v?null:radii.find(r=>tail.some(l=>roll(l,r).every(z=>z.ok)));
    return {
      prompt:"静止した二枚の皿を質点とみなし、布で右に引く。青と金の皿の布上での加速度は順に "+a+"、"+c+" m/s²、布を離れた後の減速度は順に "+b+"、"+d+" m/s²。巻き筒は 20 rad/s で等速回転する。布端から各皿までの距離の和は 1.4 m。両方とも布を抜いて机の上で止める。"+goal,
      hint:"布の速さ u は角速度と半径の積。半径はメートルに直す。布端が皿に追いつくとき、ut から皿の変位を引くと初めの間隔になる。そのとき同速なら布は抜けない。",
      why:"皿は布を離れた後も机の上を滑る。机の表面だけを滑らかにすると、布が抜けるかどうかは変わるだろうか。止まる位置はどうだろうか。",
      axes:[{label:"青の皿から布端（m）",choices:tail,rail:true,start:6},{label:"巻き筒の半径（cm）",choices:radii,rail:true,start:3}],
      gesture:"三角の印を左右に引くと、布の両端が逆向きに動く。巻き筒の縁を引いて半径を変える。白い帯が停止範囲。",action:"布を巻き取る",
      aim(x,y,z,g){
        const [u,h]=from(g,x,y);
        if(u>=322)return [1,tick(hypot(x-398,y-97)/3.6-5,12)];
        const j=tick((157-x)/9-1,12);
        return [0,h<100?j:12-j];
      },
      judge([l,r]){
        const q=roll(l,r),ok=q.every(z=>z.ok),note=q.map(z=>z.clear?fmt(z.x)+" m":"布と同速").join("、");
        return [ok&&(v>0||r===best),"布の速さは "+r/5+" m/s。青、金の皿の順に "+note+"。"+
          (ok?(!v&&r>best?"両方とも白い帯に止まった。さらに小さな巻き筒が使える。":"どちらも指定範囲で止まった。"):
           q.some(z=>!z.clear)?"布と同速になって抜けなかった。その側の布端を近づけてみよう。":
           "布を抜いた後に滑る距離も見る。角を動かすと一方の皿が引かれる時間は延び、もう一方は縮む。")];
      },
      motion:{ms:3750,labels:["二枚の皿の出発位置","布端は皿を通り過ぎるか","二つの停止位置を比べる"]},
      draw({R,L,C,P,A,W,gold,mint,blue,ink,red,dim,steel,bg},[l,r],tested,phase=1){
        const q=roll(l,r),u=r/5,now=tested?phase*max(...q.map(z=>z.end)):0;
        const X=d=>157+90*d,edge=z=>X(u*now-z.s);
        const top=edge(q[0]),base=edge(q[1]);
        if(min(top,base)<308){
          const cut=top===base?0:59+90*(308-top)/(base-top);
          const hi=top<308?[top,59]:[308,cut],lo=base<308?[base,149]:[308,cut];
          P([hi,[308,hi[1]],[308,lo[1]],lo],dim,1.5,steel,true);
          L(...hi,...lo,ink,2.5);
        }
        for(const [j,z]of q.entries()){
          const {s,h,k,t,w,end,x,clear,ok}=z,y=59+90*j,c=j?gold:blue;
          const up=min(t,now),down=max(0,now-t);
          const d=h*up*up/2+(clear?0:u*down)+(clear?w*min(down,w/k)-k*min(down,w/k)**2/2:0);
          const p=X(d),ready=tested&&now>=end-1e-8,y0=j?185:18;
          const [lo,hi]=bands[j];
          const tab=X(-s);
          P([[tab-8,y-23],[tab+8,y-23],[tab,y-12]],c,1.5,c,true);
          L(21,y,308,y,dim,2);L(X(lo),y+19,X(hi),y+19,ink,7);
          L(157,y-18,157,y+23,ink,1.5,true);
          if(edge(z)<308){L(edge(z),y,308,y,c,6);C(edge(z),y,7,c,ink);}
          if(p<294){
            C(p,y,14,steel,ready?(ok?mint:red):ink,2.5);C(p,y,7,c);
          }else A(277,y,309,y,red,4);
          W(65,y0,fmt(s)+" m",c,19);
          W(225,y0,tested?(ready&&!clear?"同速":fmt(ready?x:d)+" m"):lo+"–"+hi+" m",ready?(ok?mint:red):ink,19);
        }
        const radius=r*3.6;
        C(398,97,64,bg,dim,1.5);C(398,97,radius,steel,mint,3);
        for(let j=0;j<4;j++){
          const a=20*now+j*PI/2;
          L(398,97,398+(radius-3)*cos(a),97+(radius-3)*sin(a),j?dim:gold,j?2:4);
        }
        C(398,97,6,ink);C(398+radius,97,7,mint,ink);
        W(398,17,r+" cm",mint,19);W(398,184,u+" m/s",ink,19);
      }
    };
  });

  kit.field("friction","摩擦力の 3 秒間の記録",v=>{
    const pushes=[[4,6,2],[6,1,-2],[-7,2,5]][v],samples=[];
    let u=0;
    for(const p of pushes){
      const f=t=>abs(t)<1e-7&&abs(p)<=5?-p:-3*Math.sign(t||p);
      const a=p+f(u),stop=u*a<0?-u/a:Infinity;
      const start=u,at=t=>t<stop?start+a*t:(p+f(0))*(t-stop);
      samples.push({u,f:f(at(.5)),at,drag:t=>f(at(t))});
      u=at(1);
    }
    const X=i=>111+137*i,Y=f=>100-10*f;
    return {
      prompt:"静止した 1 kg の木片を押します。右向きが正です。1 秒ごとの押す力は順に "+pushes.join("、")+" N。最大静止摩擦力は 5 N、動摩擦力は 3 N。各 1 秒の中間時点の摩擦力を復元してください。",
      hint:"各区間の初めの速度を追います。滑っている間の摩擦力は速度と逆向きです。途中で止まったら、押す力で再び動き出せるかを調べます。",
      why:"同じ力で押しても摩擦力は異なることがあります。押す力の記録に加え、摩擦力の向きを決めるにはどんな情報が要りますか？",
      axes:[.5,1.5,2.5].map(t=>({label:t+" s（N）",choices:range(11,-5),rail:true,start:5})),
      gesture:"3 つの枠に摩擦力を上下に描いてください。上が正で、横線がゼロです。",action:"再生",
      aim(x,y){return [tick((x-111)/137,2),tick((150-y)/10,10)];},
      judge(fs){
        const i=fs.findIndex((f,j)=>f!==samples[j].f);
        if(i<0)return [true,"3 回の摩擦力は "+fs.join("、")+" N。滑っているときと静止したときの記録が復元できました。"];
        return [false,"第 "+(i+1)+" 区間の初速は "+samples[i].u+" m/s。"+(abs(pushes[i])<=5&&samples[i].u?"測定前に止まっていなかったか確かめてください。":abs(pushes[i])<=5?"静止時は押す力を打ち消す分だけで足ります。":"静止摩擦力の上限を超えました。滑る向きを確かめてください。")];
      },
      motion:{ms:3300,labels:["静止から力を加える","2 回目の記録を読む","3 回の摩擦力を照合"]},
      draw({L,R,C,A,W,mint,gold,ink,steel,blue,bg,dim},fs,tested,phase=1){
        for(const [i,f] of fs.entries()){
          const x=X(i),y=Y(f);
          R(x-59,43,118,116,bg,steel,6);L(x-49,100,x+49,100,dim,1.5);
          for(const s of range(11,-5))L(x-45,Y(s),x-38,Y(s),dim,1);
          if(f)L(x,100,x,y,mint,12);
          C(x,y,7,mint,ink,2);W(x,30,"F = "+pushes[i]+" N",gold,19);
          const time=3*phase-i,active=tested&&time>=0,h=min(1,max(0,time));
          if(active){
            const force=samples[i].drag(h);
            L(x-47,146,x-47+94*h,146,blue,2);
            if(force)A(x+30,100,x+30,Y(force),blue,3);
            if(h>=.5)C(x+22,Y(samples[i].f),4,ink,blue,1.5);
          }
          const label=active?(h===1?"v₀ = "+samples[i].u:"v = "+Number(samples[i].at(h).toFixed(2)))+" m/s":i+.5+" s";
          W(x,180,label,active?blue:ink,19);
        }
        W(27,58,"+",dim,19);W(27,153,"−",dim,19);
      }
    };
  });

  kit.field("atwood","途中で荷を降ろす滑車",v=>{
    const [l,r,p,target]=[[3,1,5,2],[2,1,2,2],[3,2,2,1.41]][v];
    const a=10*(r+p-l)/(l+r+p),b=10*(l-r)/(l+r);
    const rise=h=>({u:sqrt(2*a*h),top:h*(1+a/b)});
    const crank=i=>[406+40*cos(rad(-225+30*i)),82+40*sin(rad(-225+30*i))];
    return {
      prompt:"理想滑車の左に "+l+" kg、右に "+r+" kg と荷物 "+p+" kg をつるします。静止から離し、衝撃なしで荷を降ろします。そのときの速さを "+target+"±0.01 m/s にし、左のセンサーを最高点から 0.01 m 以内に合わせてください。g＝10 m/s²。",
      hint:"荷を降ろす前は右が重く、降ろすと糸の速さは急変せず加速度が逆転します。左端は荷の落下距離だけ上昇し、その後さらにどれだけ上がりますか？",
      why:"荷を降ろすと質量差と総質量が変わります。降ろした後に左右が同じ質量になる場合、左端に最高点はありますか？",
      axes:[{label:"荷を降ろす落差（m）",choices:range(10,.3,.1),rail:true,start:2},{label:"左の上昇距離（m）",choices:range(19,.4,.1),rail:true,start:10}],
      gesture:"右のハンドルを時計回りに回して荷受けを下げます。左の緑のクリップで最高点を狙おう。短い破線は荷を降ろす瞬間の左端の高さです。",action:"荷下ろし",
      aim(x,y,z,g){
        const [u,h]=from(g,x,y),d=hypot(u-406,h-82);
        if(d>16&&d<64){
          const angle=atan2(y-82,x-406)*180/PI;
          return [0,tick(((angle>90?angle-360:angle)+225)/30,9)];
        }
        if(abs(u-174)<=24&&h>=23&&h<=161)return [1,tick((161-y)/5.5-4,18)];
        return null;
      },
      judge([h,d]){
        const {u,top}=rise(h),ok=abs(u-target)<=.01000001&&abs(top-d)<=.01000001;
        return [ok,"荷を降ろしたとき "+fmt(u)+" m/s、左はそこからさらに "+fmt(top-h)+" m。"+(ok?"センサーが折り返しを捉えました。":abs(u-target)>.01000001?"まず荷を降ろすまでの加速距離を調整してください。":"センサー位置には最初の上昇距離も加えてください。")];
      },
      motion:{ms:3300,labels:["両端を離す","荷物を台で受け取る","降ろした後の上昇距離"]},
      draw({L,R,W,C,A,mint,blue,gold,ink,dim,steel,bg},[h,d],tested,phase=1){
        const a=161-55*d,b=57+55*h;
        const {u,top}=rise(h),p=tested?min(1,phase*2):0,q=tested?max(0,phase*2-1):0;
        const distance=h*p*p+(top-h)*q*(2-q);
        const tip=161-55*distance,hook=57+55*distance,box=57+55*min(h,distance);
        L(240,10,240,30,steel,7);C(240,30,17,steel,ink,3);C(240,30,6,bg,dim,2);
        L(223,30,223,tip,ink,2);L(257,30,257,hook-12,ink,2);
        R(211,tip,24,17,steel,ink,4);R(245,hook-12,24,22,steel,ink,4);
        R(288,box-11,33,22,gold,ink,3);if(!q)L(269,hook,288,hook,ink,3);
        L(174,33,174,161,steel,3);L(334,57,334,134,steel,3);
        for(const [i,x,y,c] of [[-1,174,a,mint],[1,334,b,blue]]){
          if(i>0){L(x,y,x,y+13,c,4);L(x,y+13,x-49,y+13,c,4);}
          else L(x,y,x+49,y,c,4);
          R(x-8,y-10,16,20,c,ink,4);if(i<0)W(112,y,d+" m",c,19);
        }
        const [cx,cy]=crank(round(10*h-3));
        L(334,b,353,b,blue,3);L(353,b,353,82,blue,2);L(353,82,366,82,blue,2);
        C(406,82,40,steel,dim,2);
        for(let j=0;j<10;j++)C(...crank(j),2.7,ink);
        L(406,82,cx,cy,blue,5);C(406,82,6,bg,dim,2);C(cx,cy,8,blue,ink,2);
        W(406,144,h+" m",blue,19);
        L(151,161-h*55,223,161-h*55,gold,2,"4 3");
        L(173,161,199,161,dim,2,"4 3");L(321,57,360,57,dim,2,"4 3");
        if(tested){
          A(185,161,185,tip,ink,2);C(223,tip,5,bg,ink,2);
          W(377,170,fmt(u*p*(1-q))+" m/s",gold,19);
        }
      }
    };
  });

  kit.field("collision","反射壁から戻る二度目の衝突",v=>{
    const m=v+1,target=[.75,.625,.24][v];
    const task=["壁が受ける力積の大きさは 9.6±0.1 N·s。","二度目の衝突までに甲が 1.50±0.02 m 進む。","二度目の衝突後、甲の速度は 0～0.2 m/s で後退しない。"][v];
    const result=(h,l)=>{
      const e=sqrt(h/100),b=6*m*(1+e)/(m+1),a=6-b/m;
      const wall=l/b,end=2*l/(a+b),x=a*end;
      const kick=(1+e)*(a+b)/(m+1),A=a-kick,B=m===1?0:-b+m*kick;
      const reading=[2*b,x,A][v],time=abs(end-target)<=.010000001;
      const met=[abs(2*b-9.6)<=.100000001,abs(x-1.5)<=.020000001,A>=0&&A<=.2][v];
      return {e,a,b,wall,end,A,B,time,met,reading};
    };
    const X=l=>217+64*l;
    // A 1 m pendulum hits the pad horizontally at its lowest point.
    const bob=h=>[100-82*sqrt(1-(1-h/100)**2),49+82*(1-h/100)];
    return {
      prompt:"滑らかな直線上で、青の甲 "+m+" kg が右へ 6 m/s で走り、静止した金の乙 1 kg に衝突する。乙は壁で速さを変えずに跳ね返る。車同士の衝突には同じパッドを使い、1 m から落としたときの反発の高さで選ぶ。乙と壁の初めの隙間を調整し、車同士の二度の衝突の間隔を "+target+"±0.01 s にし、次の記録とも一致させる。"+task,
      hint:"パッドの反発係数 e＝√(跳ね返る高さ／落下高さ)。車同士の衝突では運動量が保存され、離れる速さは近づく速さの e 倍。乙が戻る間も甲は進んでいる。",
      why:"二台の衝突では全運動量が保存されるが、壁から乙への力積は外力によるものだ。壁だけを遠ざけると、どの速度が変わり、何が距離に比例するだろうか。",
      axes:[{label:"跳ね返る高さ（cm）",choices:range(25,4,4),rail:true,start:11},
        {label:"壁との隙間（m）",choices:range(13,.5,.25),rail:true,start:4}],
      gesture:"左の円弧に沿って、試験用の振り子を跳ね返りの最高点まで引こう。右の壁を動かすと往復距離が変わります。車体は一マス 1 kg、右が正です。",action:"二回の衝突を観察",
      aim(x,y,z,g){
        const [u,w]=from(g,x,y);
        if(u<124&&u<=102&&w>=28&&w<=150&&abs(hypot(100-u,w-49)-82)<25){
          const dz=max(0,y-49),dx=max(0,100-x);
          if(hypot(dx,dz)<16)return null;
          return [0,tick(25*(1-dz/hypot(dx,dz))-1,24)];
        }
        if(u>=229&&u<=467&&w>=61&&w<=133)return [1,tick((x-X(.5))/16,12)];
        return null;
      },
      judge([h,l]){
        const {e,a,b,A,B,time,met,end,reading}=result(h,l);
        return [time&&met,"e = "+fmt(e)+"。一度目の衝突後の甲と乙の速度は "+fmt(a)+"、"+fmt(b)+" m/s。間隔は "+fmt(end)+" s。"+
         ["壁の力積は ","甲の移動は ","甲の最終速度は "][v]+fmt(reading)+[" N·s"," m"," m/s"][v]+"。"+
         (time&&met?"時間ももう一つの記録も一致した。":
          !time?"乙の往復を直線に開くと、両車の移動距離の和は隙間の二倍になる。":
          ["壁は乙の運動量の大きさを変えずに向きを逆にする。","甲の移動を衝突間隔で割り、一度目の衝突直後の速度を逆算する。","乙は戻って甲と向かい合う。二度目に近づく速さを計算し直そう。"][v])];
      },
      motion:{ms:3550,labels:["甲が乙に追いつく","乙が壁で反射","二台が再び衝突"]},
      draw({R,L,C,W,A,P,ink,blue,mint,gold,dim,bg,steel,red},[h,l],tested,phase=1){
        const {a,b,A:va,B:vb,wall,end,time,met,reading}=result(h,l);
        const p=tested?phase:0,t=p<=.5?2*p*wall:wall+(2*p-1)*(end-wall);
        const pos=178+64*a*t,front=p<=.5?217+64*b*t:X(l)-64*b*(t-wall);
        const left=p===0?6:p===1?va:a,right=p===0?0:p===1?vb:p<.5?b:-b;
        const [cx,cy]=bob(h);
        W(59,18,"1 m",ink,19);
        P(range(41).map(i=>[100-82*cos(PI*i/80),49+82*sin(PI*i/80)]),dim,2);
        for(let i=0;i<=25;i++){
          const [x,y]=bob(4*i),k=i%5?.95:.90;
          L(x,y,100+k*(x-100),49+k*(y-49),dim,1.6);
        }
        L(18,49,100,49,dim,1.6,true);C(18,49,6,bg,dim,2);
        R(108,112,7,38,steel,dim,2);C(100,131,6,bg,dim,2);
        L(100,49,cx,cy,mint,3);C(100,49,5,ink);
        L(11,131,100,131,dim,1.5,true);
        L(11,cy,cx,cy,mint,1.7,true);L(11,cy,11,131,mint,2);
        C(cx,cy,7,mint,ink);W(61,177,h+" cm",mint,19);
        L(124,13,124,186,steel,2);
        W(211,17,fmt(left)+" m/s",blue,19);W(371,17,fmt(right)+" m/s",gold,19);
        W(293,43,"L = "+l+" m",ink,19);
        L(142,109,465,109,dim,3);
        for(let j=0;j<13;j++)L(249+16*j,118,249+16*j,j%4?124:129,dim,1.6);
        R(X(l),63,14,51,steel,mint,2);C(X(l),120,6,mint,ink);
        for(let i=0;i<3;i++)L(X(l)+2,78+11*i,X(l)+11,69+11*i,mint,2);
        for(const [x,u,n,c]of [[pos-19.5,left,m,blue],[front-19.5,right,1,gold]]){
          R(x-19.5,77,39,20,steel,c,3);
          for(let j=0;j<n;j++)R(x-6*n+1+j*12,80,10,14,c);
          for(const z of [-12,12])C(x+z,103,5,bg,dim,2);
          if(abs(u)>.005)A(x,67,x+3.6*u,67,c,3.2);
        }
        if(tested&&p>0)L(178,118,pos,118,blue,3);
        const show=p===1||(v===0&&p>=.5);
        W(207,149,"t = "+fmt(t)+" s",p===1?(time?mint:red):ink,19);
        W(378,149,show?["J = ","x = ","v = "][v]+fmt(reading)+[" N·s"," m"," m/s"][v]:"—",show?(met?mint:red):dim,19);
        W(207,182,target+"±0.01 s",dim,19);
        W(378,182,["9.6±0.1 N·s","1.5±0.02 m","0–0.2 m/s"][v],dim,19);
      }
    };
  });

  kit.field("center-of-mass","穴を開けてもつり合う板",v=>{
    const holes=[[[-3,2,1],[-1,0,1]],[[2,2,2],[-1,2,1]],[[2,-1,2],[-1,1,1]]][v];
    const X=x=>150+25*x,Y=y=>100-25*y;
    const moment=(x,y,m)=>holes.reduce(([p,q],[a,b,c])=>[p-a*c,q-b*c],[-x*m,-y*m]);
    const plugs=holes.map(([x,y,m])=>"("+x+","+y+") "+m+" g").join("、");
    return {
      prompt:"一様な板の中心が原点です。右と上を正、1 マスを 1 cm とします。すでに取り除いたのは "+plugs+"。もう 1 枚円板を抜き、残りの板の重心を原点に戻してください。",
      hint:"各穴から質量が取り除かれています。穴の中心の横と縦の座標にそれぞれ取り除いた質量を掛け、どちら側が足りないかを考えます。",
      why:"元の板の重心が原点にあるので、抜いた円板全体の重心も原点なら残った板はつり合います。すべての穴を同じ倍率で広げても、この条件は保たれますか？",
      axes:[{label:"x（cm）",choices:range(9,-4),rail:true,start:4},{label:"y（cm）",choices:range(5,-2),start:2},{label:"抜く質量（g）",choices:[1,2,3],start:1}],
      gesture:"右の型を板まで引いて丸印をつけ、印をつかんで微調整しよう。既存の穴は打ち抜けません。型の大きさを変えたら腕の長さを見直そう。",action:"試し抜き",
      aim(x,y,z,g){
        const [u,w]=from(g,x,y),[a,b]=g?.values||z;
        const mold=tick((w-39)/52,2);
        const rack=u>=299&&u<=455&&abs(w-(39+52*mold))<=24;
        if(!rack&&hypot(u-X(a),w-Y(b))>25)return null;
        if(rack&&(x>273||y<20||y>180))return [2,mold];
        const punch=[[0,tick((x-50)/25,8)],[1,tick((150-y)/25,4)]];
        if(rack)punch.push([2,mold]);
        return punch;
      },
      judge([x,y,m]){
        if(holes.some(([a,b])=>a===x&&b===y))return [false,"ここはすでに穴です。位置を変えてください。"];
        const [a,b]=moment(x,y,m),ok=!a&&!b;
        return [ok,"残った板の Σmx、Σmy は順に "+a+"、"+b+" g·cm。"+(ok?"両方向でつり合っています。":"残った板が重い側に穴を開けてください。")];
      },
      motion:{ms:3000,labels:["元の板の中心","元の 2 穴を合計","抜いた後の偏りを見る"]},
      draw({L,R,C,A,W,bg,dim,ink,steel,mint,blue,gold,red},[x,y,m],tested,phase=1){
        R(25,25,250,150,steel,ink,4);
        for(const i of range(9,-4))L(X(i),25,X(i),175,i?dim:ink,1);
        for(const i of range(5,-2))L(25,Y(i),275,Y(i),i?dim:ink,1);
        for(const [a,b,c] of holes)C(X(a),Y(b),6*sqrt(c),bg,ink,1.5);
        const blocked=holes.some(([a,b])=>a===x&&b===y);
        const punched=tested&&phase>=.75&&!blocked;
        if(!tested){
          // The moment contributed by a single missing piece points away
          // from its hole. Display its two arms without giving away the sum.
          L(150,Y(y),X(x),Y(y),mint,3,true);L(X(x),100,X(x),Y(y),mint,3,true);
          C(X(x),Y(y),6*sqrt(m)+6,"none",blocked?red:mint,1.6);
        }
        C(X(x),Y(y),6*sqrt(m),blocked?"none":punched?bg:mint,blocked?red:ink,2.5);
        for(const i of [1,2,3]){
          const t=39+52*(i-1);R(309,t-19,136,38,bg,i===m?mint:steel,6);
          C(347,t,6*sqrt(i),i===m?mint:dim,ink,2);W(398,t,i+" g",ink,19);
        }
        if(tested){
          let px=150,py=100;
          const sequence=blocked?holes:[...holes,[x,y,m]];
          for(const [i,[a,b,c]]of sequence.entries()){
            const f=min(1,max(0,i<2?4*phase-i:2*phase-1));
            if(f===0)continue;
            const u=px-4*a*c*f,w=py+4*b*c*f;
            C(X(a),Y(b),6*sqrt(c)+3,"none",i===2?mint:blue,1.5);
            A(px,py,u,w,i===2?mint:blue,2.5);px=u;py=w;
          }
          C(px,py,4,gold,ink,1);
          if(phase===1){
            if(blocked){L(X(x)-11,Y(y)-11,X(x)+11,Y(y)+11,red,3);L(X(x)+11,Y(y)-11,X(x)-11,Y(y)+11,red,3);}
            else if(px===150&&py===100)C(150,100,10,"none",gold,3);
            else A(150,100,px,py,gold,2.5);
          }
        }
      }
    };
  });

  kit.field("work-power","浮き台を引く 2 本のロープ",v=>{
    const [u,total,condition]=[[2,0,"上のロープから 80 W を供給"],[-3,240,"両方の仕事率を同じに設定"],[1,-40,"上のロープの仕事をゼロに設定"]][v];
    const power=x=>50*u*x/hypot(3,x);
    return {
      prompt:"上から見ると浮き台は x 軸に沿って "+u+" m/s で進みます。現在は原点で、上下の岸まで各 3 m、両ロープの張力は各 50 N です。岸のくいを動かし、"+condition+"、合計の仕事率は "+total+" W。",
      hint:"速度方向の張力成分を見ます。岸まで 3 m ありますが、ロープは x 軸方向にはどれだけ伸びていますか？負の仕事をするのはどちらですか？",
      why:"速度に垂直な張力成分はその瞬間の運動エネルギーを変えません。浮き台の速度が逆向きになると両方の仕事率はどうなりますか？",
      axes:["上のくい x（m）","下のくい x（m）"].map((label,i)=>({label,choices:range(9,-4),rail:true,start:i?6:2})),
      gesture:"浮台の中央から岸の杭を狙ってロープを引こう。岸に沿って杭を動かしたり、対岸まで引いて両端を一度に結んだりできます。",action:"仕事率を測る",
      aim(x,y,z,g){
        const [u,w]=from(g,x,y),[a,b]=g?.values||z;
        const post=x=>tick((x-150)/22.5,8);
        if(hypot(u-240,w-100)<=27){
          if(abs(y-100)<15)return [0,a+4];
          return [y<100?0:1,post(240+67.5*(x-240)/abs(y-100))];
        }
        const bank=w>100?1:0;
        if(u<124||u>356||abs(abs(w-100)-67.5)>21)return null;
        if((bank?100-y:y-100)>38)return [[bank,post(u)],[1-bank,post(x)]];
        return [bank,post(x)];
      },
      judge([a,b]){
        const p=power(a),q=power(b),ok=close(p+q,total)&&close(p,[80,120,0][v]);
        return [ok,"上のロープ "+fmt(p)+" W、下のロープ "+fmt(q)+" W、合計 "+fmt(p+q)+" W。"+(ok?"両方の条件を満たしています。":"まず x 方向の分力が速度と同じ向きか逆向きかを調べてください。")];
      },
      motion:{ms:2900,labels:["浮き台の向きを確認","上の張力を投影","下の仕事率と比較"]},
      draw({R,L,P,C,A,W,ink,steel,bg,mint,gold,blue,dim},[a,b],tested,phase=1){
        R(119,32.5,242,135,steel,bg,4);
        for(const i of range(6))L(131,55+i*18,349,55+i*18,dim,.7,"8 8");
        for(const [d,y,c]of [[a,32.5,gold],[b,167.5,mint]]){
          L(112,y,368,y,dim,8);for(const k of range(9,-4))C(240+22.5*k,y,3,bg);
          const x=240+22.5*d;L(240,100,x,y,bg,5);L(240,100,x,y,c,2.5);C(x,y,8,c,bg,2);
          W(62,y,d+" m",c,19);
          if(tested){
            const t=max(0,min(1,2*phase-(y>100?1:0))),s=60/hypot(3,d);
            const u=240+s*d,v=100+Math.sign(y-100)*3*s;
            if(t>0){
              L(240,100,u,v,ink,3);
              L(240,100,240,v,dim,1.5,"4 3");
              if(d)A(240,v,240+(u-240)*t,v,c,3);else C(240,v,4,c,ink,1);
            }
            if(t===1)W(424,y,fmt(power(d))+" W",c,19);
          }
        }
        P([[219,87],[261,87],[271,100],[261,113],[219,113],[209,100]],ink,2,bg,true);
        C(240,100,11,bg,ink,1.5);
        for(const [d,s,c] of [[a,-1,gold],[b,1,mint]])C(240+9*d/hypot(3,d),100+s*27/hypot(3,d),3.5,c,ink,1);
        C(240,100,4,ink);A(240,100,240+31*u,100,blue,3);W(424,100,u+" m/s",blue,19);
      }
    };
  });

  kit.field("work-angle","等しい仕事を結ぶ直線",v=>{
    const [a,b,level]=[[1,2,2],[-1,2,-4],[-1,-1,0]][v];
    const work=(l,r)=>[-4*a+b*l,4*a+b*r],Y=t=>100-18*t;
    return {
      prompt:"水平面上の 1 マスは 1 m。右と上を正とし、一定の力の x、y 成分は "+a+"、"+b+" N。原点から直線上のどの点に移っても力の仕事が "+level+" J になるように直線を引いてください。",
      hint:"両端までのそれぞれの変位で、力の x、y 成分がする仕事を足します。両端で合計が同じなら、直線に沿う移動での仕事はいくらですか。",
      why:"等しい仕事を結ぶ直線は力に垂直です。力を 2 倍にすると、元の直線上までの仕事はどう変わりますか？",
      axes:["左端 y（m）","右端 y（m）"].map((label,i)=>({label,choices:range(9,-4),rail:true,start:i?5:3})),
      gesture:"線上の四角いつまみで中点を軸に回し、中央の輪で線全体を平行移動しよう。端に当たったら左右の丸いピンも動かせます。",action:"走査",
      aim(x,y,z,g){
        const [u,w]=from(g,x,y),[l,r]=g?.values||z;
        const mid=(l+r)/2,right=(r-l)/2;
        if(abs(u-168)<21||abs(u-312)<21){
          if(w<10||w>190)return null;
          return [u<240?0:1,tick((172-y)/18,8)];
        }
        if(hypot(u-240,w-Y(mid))<19){
          const shift=max(-4-min(l,r),min(4-max(l,r),round((w-y)/18)));
          return [[0,l+4+shift],[1,r+4+shift]];
        }
        if(abs(u-240)>57||abs(w-Y(mid+right*(u-240)/72))>20)return null;
        // A rigid pivot holds the sum of the two ordinates fixed. The
        // nearest integer pair may have a half-integer midpoint.
        const side=u<240?-1:1;
        const dx=36*side+x-u,dy=9*side*right+w-y;
        if(abs(dx)<9||hypot(x-u,y-w)<4)return [[0,l+4],[1,r+4]];
        const desired=mid+4*dy/dx;
        const b=max(-4,l+r-4,min(4,l+r+4,round(desired)));
        return [[0,l+r-b+4],[1,b+4]];
      },
      judge([l,r]){
        const [p,q]=work(l,r),ok=p===q&&p===level;
        return [ok,"左端までは "+p+" J、右端までは "+q+" J。"+(ok?"線に沿って移動すると仕事はゼロです。":p===q?"傾きが合いました。直線を平行に移動してください。":"まず傾きを変え、両端で仕事を同じにしてください。")];
      },
      motion:{ms:2600,labels:["左端から計算","線分の中点を通る","右端の仕事を照合"]},
      draw({L,A,C,W,P,R,bg,steel,dim,ink,gold,mint,blue},[l,r],tested,phase=1){
        const u=Y(l),w=Y(r);
        for(const i of range(9,-4)){L(168,Y(i),312,Y(i),i?steel:dim,i?1:2);L(240+18*i,28,240+18*i,172,i?steel:dim,i?1:2);}
        L(168,28,168,172,blue,2);L(312,28,312,172,blue,2);
        if(tested)P([[168,u],[240,100],[312,w]],dim,1.5);
        L(168,u,312,w,mint,3);C(168,u,7,mint,bg,2);C(312,w,7,mint,bg,2);
        if(!tested){
          C(240,(u+w)/2,11,"none",ink,2);
          for(const s of [-1,1])R(240+36*s-6,(u+w)/2+s*(w-u)/4-6,12,12,bg,mint,2);
        }
        C(240,100,4,ink);A(240,100,240+18*a,100-18*b,gold,3);
        W(77,100,"x = −4",blue,19);W(403,100,"x = 4",blue,19);
        W(77,62,l+" m",mint,19);W(403,62,r+" m",mint,19);
        if(tested){
          const [p,q]=work(l,r),x=168+144*phase,y=u+(w-u)*phase;
          L(240,100,x,y,ink,2.5);C(x,y,6,bg,gold,3);
          W(77,138,p+" J",ink,19);
          W(403,138,fmt(p+(q-p)*phase)+" J",phase===1?ink:gold,19);
        }
      }
    };
  });

  kit.field("angular-momentum","2 つのはずみ車を連結",v=>{
    const [spin,loss]=[[0,12],[1,3],[-2,3]][v];
    const join=(a,b)=>[(2*a+b)/3,(a-b)**2/3];
    return {
      prompt:"同軸のはずみ車の慣性モーメントは順に 2、1 kg·m²。外力のモーメントはなく、連結後は一体で回転します。初速を調整し、共通の角速度を "+spin+" rad/s、失う運動エネルギーを "+loss+" J にしてください。反時計回りが正です。",
      hint:"角運動量保存則から共通の角速度を見積もります。初めの回転速度の差が大きいほど、連結時に失う運動エネルギーは増えます。",
      why:"摩擦で両方の回転速度がそろうと、角運動量は保たれても運動エネルギーは減ります。初めから同じ速度なら、連結時にも損失が生じますか？",
      axes:["左の車輪（rad/s）","右の車輪（rad/s）"].map((label,i)=>({label,choices:range(9,-4),rail:true,start:i?2:5})),
      gesture:"輪の縁を真上から半秒後の位置まで回そう。反時計回りが正で、1 目盛りは 1 rad/s です。厚い輪と薄い輪の回転角を比べよう。",action:"連結",
      aim(x,y,z,g){
        const [u,w]=from(g,x,y),i=u<240?0:1,cx=120+240*i;
        if(abs(hypot(u-cx,w-100)-63)>27||w>155||hypot(x-cx,y-100)<17)return null;
        // Half a second of free rotation gives θ=ω/2 from the top.
        return [i,tick(4+2*atan2(cx-x,100-y),8)];
      },
      judge([a,b]){
        const [w,q]=join(a,b),ok=close(w,spin)&&close(q,loss);
        return [ok,"共通の角速度は "+fmt(w)+" rad/s、損失は "+fmt(q)+" J。"+(ok?"角速度と運動エネルギーが一致しました。":!close(w,spin)?"左の車輪を 1 目盛り変えると角運動量の変化は右の 2 倍です。":"全角運動量を保ったまま回転速度の差を変えてください。")];
      },
      motion:{ms:3200,labels:["別々に回す","摩擦で角運動量を交換","連結後の損失を確認"]},
      draw({R,C,W,L,A,mint,gold,blue,ink,dim,steel,bg},[a,b],tested,phase=1){
        const [w,q]=join(a,b),f=min(1,phase/.75);
        for(const [x,u,c,n] of [[120,a,mint,2],[360,b,gold,1]]){
          const point=(k,r)=>[x-r*sin(.5*k),100-r*cos(.5*k)];
          C(x,100,58,bg,steel,12*n);C(x,100,42,bg,c,2);
          for(let i=0;i<6;i++){
            // A constant internal clutch torque preserves 2ω₁+ω₂.
            const angle=.75*f*(u+.5*(w-u)*f)+max(0,phase-.75)*w;
            const k=i*PI/3-PI/2-(tested?1.6*angle:.5*u);
            L(x+43*cos(k),100+43*sin(k),x+56*cos(k),100+56*sin(k),dim,4);
          }
          for(let i=-4;i<=4;i++)L(...point(i,62),...point(i,i?73:79),i?dim:ink,i?2:3);
          if(!tested){
            for(let j=0;j<28;j++)L(...point(j*u/28,66),...point((j+1)*u/28,66),c,3);
            C(...point(u,66),7,c,ink,1.6);
            if(u)A(...point(.78*u,66),...point(.93*u,66),c,2.6);
          }else C(x-62*sin(1.6*(.75*f*(u+.5*(w-u)*f)+max(0,phase-.75)*w)),100-62*cos(1.6*(.75*f*(u+.5*(w-u)*f)+max(0,phase-.75)*w)),5,c,ink,1.6);
          W(x,87,"I = "+n,ink,19);W(x,113,tested?Number((u+(w-u)*f).toFixed(2)):u,c,20);W(x,185,"rad/s",c,19);
        }
        if(tested){
          if(f===1){W(240,83,fmt(w),blue,19);W(240,106,"rad/s",blue,19);}
          W(240,140,fmt(q*f*(2-f))+" J",ink,19);
        }
      }
    };
  });

  kit.field("cavendish-balance","ねじれを打ち消す",v=>{
    // The reference lies on the transverse axis. Both pulls act on
    // the same probe, so the moment arm cancels in their torque ratio.
    const [m,n,dir]=[[25,15,1],[25,20,-1],[16,25,0]][v];
    const ratio=(x,y)=>25*m*y/(n*hypot(x,y)**3);
    const X=x=>226+16*x,Y=y=>100-16*y;
    return {
      prompt:"ねじりばかりを上から見ます。水平な腕の先端の測定球は原点にあり、1 マスは 1 dm。右と上が正です。固定球 "+n+" kg は (0,−5) にあります。"+m+" kg の球を動かし、2 球が測定球に及ぼす合力を"+["水平左向き","ゼロ","水平右向き"][dir+1]+"にして、ねじれをなくしてください。",
      hint:"両方の球を質点とみなします。逆二乗則で引力を比べ、斜めの引力を腕に垂直な方向に投影します。この成分だけが腕を回します。",
      why:"モーメントがゼロになるには垂直成分が相殺されれば十分です。腕に沿う合力が残るとき、支点はどの向きに反力を及ぼしますか？",
      axes:[{label:"x（dm）",choices:range(11,-5),rail:true,start:6},{label:"y（dm）",choices:range(5,1),start:1}],
      gesture:"てこの先の探針から金色の球へ線を引こう。白抜きの丸は探針から同じ距離にある格子点です。丸を押して引力の向きを比べ、球をつかんで距離を変えられます。",action:"トルクを測る",
      aim(x,y,z,g){
        const [u,w]=from(g,x,y),[a,b]=g?.values||z;
        if(hypot(u-226,w-100)<14&&hypot(x-u,y-w)<6)return [0,a+5];
        if(hypot(u-226,w-100)<=14||hypot(u-X(a),w-Y(b))<=18)
          return [[0,tick((x-146)/16,10)],[1,tick((84-y)/16,4)]];
        const l=tick((u-146)/16,10)-5,r=tick((84-w)/16,4)+1;
        if(l*l+r*r!==a*a+b*b||hypot(u-X(l),w-Y(r))>12)return null;
        // A same-radius comparison changes direction without changing
        // the magnitude of the force from this ball.
        return [[0,l+5],[1,r-1]];
      },
      judge([x,y]){
        const q=ratio(x,y),ok=close(q,1)&&Math.sign(x)===dir;
        return [ok,"上下の球によるモーメントの大きさの比は "+fmt(q)+"。"+(ok?"腕に垂直な二つの成分がちょうど打ち消し合います。":close(q,1)?"モーメントは打ち消し合いました。合力の向きを確かめてください。":q>1?"金色の球の引力で、腕に垂直な成分が大きすぎます。":"下の球のモーメントがまだ大きいです。")];
      },
      motion:{ms:3000,labels:["両球の引力の向き","腕に垂直な成分","両モーメントを比較"]},
      draw({C,L,W,A,mint,gold,blue,bg,ink,steel,dim},[x,y],tested,phase=1){
        const h=X(x),k=Y(y);
        for(const i of range(11,-5))L(X(i),20,X(i),100,steel);
        for(const i of range(5,1))L(146,Y(i),306,Y(i),steel);
        if(!tested){
          const d=hypot(x,y),arc=i=>[X(d*cos(PI*i/80)),Y(d*sin(PI*i/80))];
          const visible=([x,y])=>x>=140&&x<=312&&y>=13&&y<=97;
          for(let i=0;i<80;i+=2){
            const a=arc(i),b=arc(i+1);
            if(visible(a)&&visible(b))L(...a,...b,gold,1.8);
          }
          for(let a=-5;a<=5;a++)for(let b=1;b<=5;b++){
            if(a*a+b*b===x*x+y*y)C(X(a),Y(b),5.6,bg,gold,2);
          }
          C(226,100,10,"none",ink,1.6);
          W(123,133,"r² = "+(x*x+y*y)+" dm²",ink,19);
        }
        L(226,100,226,180,blue,2,"4 4");L(63,100,226,100,dim,7);C(63,100,11,steel,ink,2);
        L(226,100,h,k,gold,2);C(226,100,5,ink);C(h,k,9,gold,ink,2);C(226,180,9,blue,ink,2);
        W(392,35,m+" kg",gold,19);W(392,63,"("+x+", "+y+")",ink,19);W(123,167,n+" kg",blue,19);
        if(tested){
          const q=ratio(x,y),a=39/max(1,q),f=min(1,2*phase);
          L(h,k,h+(226-h)*f,k,ink,2,"3 3");
          L(226,100,226,100+(k-100)*f,mint,3);
          if(phase>=.5){
            const step=2*phase-1;
            A(342,119,342,119-a*q*step,gold,3);
            A(342,119,342,119+a*step,blue,3);C(342,119,4,ink);
          }
          if(phase===1)W(406,119,"× "+fmt(q),mint,19);
        }
      }
    };
  });

  kit.field("reaction-time","最も近づく瞬間",v=>{
    const [a,b,lag]=[[2,4,1],[3,4,1.5],[4,6,.5]][v];
    const stop=lag+12/b;
    // After the lag, separation is minimal when the two speeds match
    // again. If the lead cart stops first, clamp to the rear stop.
    const nearest=min(stop,lag*b/(b-a));
    const run=(t,r,d)=>{
      const k=max(0,min(t-d,12/r));
      return [12-r*k,12*min(t,d)+12*k-r*k*k/2];
    };
    const gain=t=>run(t,b,lag)[1]-run(t,a,0)[1];
    const X=t=>65+70*t,Y=u=>166-6*u;
    return {
      prompt:"2 台の模型車がともに 12 m/s で進みます。前の車はすぐに "+a+" m/s² で減速し、後ろの車は "+lag+" s 遅れて "+b+" m/s² で減速し、それぞれ停止します。最も近づく最初の時刻と、常に 1 m 以上離れるための最小の初期間隔を決めてください。",
      hint:"後ろの車が速い間は間隔が縮まります。再び同速になる時刻を探します。前の車が先に止まったら、後ろの車の停止まで考えます。速さのグラフの下の面積の差が接近距離です。",
      why:"停止する前に間隔が最小になることがあります。最終的な停止距離だけを比べると、どの間の接近を見落としますか？",
      axes:[{label:"最接近時刻（s）",choices:range(11,0,.5),rail:true,start:6},{label:"初期間隔（m）",choices:range(27,1,.5),rail:true,start:9}],
      gesture:"緑の速度線に沿って動かすと、2 台の移動距離の差が塗られます。上の破線の出発位置を動かそう。実線の後車は測定時の位置を示し、接触したら止まります。",action:"再生",
      aim(x,y,z,g){
        const [u,h]=from(g,x,y),[t,d]=g?.values||z;
        const start=342-d*20;
        if(abs(h-31)<25&&abs(u-start)<35)return [1,tick(2*d-2+(u-x)/10,26)];
        const sample=max(0,min(5,(u-65)/70));
        if(abs(u-X(sample))<=20&&abs(h-Y(run(sample,b,lag)[0]))<=24)return [0,tick((x-65)/35,10)];
        return null;
      },
      judge([t,d]){
        const u=run(t,b,lag)[0]-run(t,a,0)[0],ok=close(t,nearest)&&close(d-gain(nearest),1);
        const contact=d<=gain(nearest)+1e-8;
        return [ok,(contact?"2台は接触します。以下は互いに影響しない場合の速さのグラフから求めた値です。":"")+"測定時に後ろの車の速度から前の車の速度を引くと "+fmt(u)+" m/s、接近距離は "+fmt(gain(t))+" m。"+(ok?"最小間隔がちょうど 1 m です。":!close(t,nearest)?t<nearest?"まだ近づきます。":"最小間隔になったのはもっと前です。":"接近距離に確保する間隔を足してください。")];
      },
      motion:{ms:3900,labels:["前の車が減速","後ろの車が接近","車間と速度を照合"]},
      draw({R,C,L,P,W,mint,gold,dim,steel,bg,ink,blue},[t,d],tested,phase=1){
        // The road follows the lead cart. Stop the replay at first
        // contact; sampling later on the speed plot remains hypothetical.
        let now=tested?5*phase:t;
        if(gain(min(now,nearest))>=d){
          let lo=0,hi=nearest;
          for(let j=0;j<28;j++){
            const m=(lo+hi)/2;
            if(gain(m)<d)lo=m;else hi=m;
          }
          now=hi;
        }
        const gap=max(0,d-gain(now)),x=342-gap*20;
        L(22,54,455,54,steel,3);
        for(const [i,c] of [[x,mint],[392,gold]]){
          if(i<29){P([[29,24],[14,35],[29,46]],mint,3);continue;}
          R(i-25,22,50,24,c,ink,4);for(const j of [-15,15])C(i+j,48,5,bg,dim,2);
        }
        if(!tested){
          const start=342-20*d;
          for(const h of [14,48])L(start-27,h,start+27,h,ink,2,"4 3");
          for(const k of [-27,27])L(start+k,14,start+k,48,ink,2,"4 3");
          C(start,14,6,ink,mint,2);
          for(let n=.025;n<t;n+=.05){
            const l=Y(run(n,a,0)[0]),r=Y(run(n,b,lag)[0]);
            if(abs(r-l)>.3)L(X(n),l,X(n),r,l>r?blue:gold,2.5);
          }
          W(218,69,"Δx = "+fmt(gain(t))+" m",ink,19);
        }
        L(max(26,x+25),35,367,35,blue,2,"3 3");W(427,69,fmt(gap)+" m",blue,19);
        for(const i of range(11))L(X(i/2),94,X(i/2),166,steel,1);
        L(65,166,415,166,dim,2);W(33,94,"12",ink,19);W(33,166,"0",ink,19);
        P([[65,94],[X(min(5,12/a)),Y(run(5,a,0)[0])],[415,Y(run(5,a,0)[0])]],gold,3);
        P([[65,94],[X(lag),94],[X(stop),166],[415,166]],mint,3);
        L(X(t),85,X(t),170,ink,2);C(X(t),Y(run(t,b,lag)[0]),7,mint,ink,2);
        W(X(t),186,t+" s",ink,19);
        if(tested){
          const p=X(now);
          L(p,91,p,166,blue,2,"4 3");
          C(p,Y(run(now,a,0)[0]),6,gold,bg,1.5);
          C(p,Y(run(now,b,lag)[0]),4,mint,bg,1.5);
          W(218,69,"Δx = "+fmt(gain(now))+" m",ink,19);
        }
      }
    };
  });

  kit.field("table-hanger","切り離した後の二つの停止位置",v=>{
    const [brake,k,goal,low,high]=[[10,400,1.4,0,.14],[5,300,2.25,.45,1],[8,250,1.35,.30,.33]][v];
    // The line releases without an impulse as the basket meets the
    // unloaded spring. A ratchet holds the first maximum compression.
    const motion=(m,h)=>{
      const cart=4-m,speed=sqrt(5*m*h),stop=h+cart*speed*speed/(2*brake);
      const w=sqrt(k/m),e=10*m/k,z=e+hypot(e,speed/w);
      const tc=cart*speed/brake,tb=(PI-atan2(speed,e*w))/w;
      const frame=phase=>{
        if(phase<=.5)return [h*(2*phase)**2,h*(2*phase)**2];
        const t=max(tc,tb)*(2*phase-1),u=min(t,tc),a=w*min(t,tb);
        return [h+speed*u-brake*u*u/(2*cart),h+e*(1-cos(a))+speed*sin(a)/w];
      };
      return {speed,stop,z,frame,hit:abs(stop-goal)<=.01000001,held:z>=low&&z<=high};
    };
    const X=x=>43+99*x,Y=y=>67+61*y;
    return {
      prompt:"台車とかごは合計 4 kg。理想滑車で静止から放し、他の抵抗は無視します。g＝10 m/s²。かごがばね（"+k+
        " N/m）に触れた瞬間、衝撃なく切り離し、台車に初めて "+brake+
        " N のブレーキをかけます。台車の全行程を "+goal+"±0.01 m にします。かごはばねを最も縮めた所で止めます。圧縮量は"+
        [" 14 cm 以下です。"," 45 cm 以上です。"," 30 cm 以上 33 cm 以下です。"][v],
      hint:"かごの落下で失う位置エネルギーを同じ速さの台車とかごに分けます。切り離した後、台車は自分の運動エネルギーで制動を受けます。かごはばねを縮める間も下がるので、重力の仕事も加えます。",
      why:"落差を保って台車とかごの質量を交換しても、制動距離には二つの質量の積だけが現れます。ばねの圧縮量が大きく変わることがあるのはなぜですか。",
      axes:[{label:"かごの質量（kg）",choices:range(13,.5,.25),rail:true,start:5},
        {label:"ばねまでの落差（m）",choices:range(9,.2,.1),rail:true,start:2}],
      gesture:"左下の二本の重りのどちらかを上下すると、片方が増えた分だけもう片方が減ります。右のばね台を上下して切り離す落差を選びます。",
      action:"かごを放す",
      aim(x,y,z,g){
        const [u,h]=from(g,x,y);
        if(u>346&&h>61){
          const grab=Y((g?.values||z)[1]);
          const offset=u<429&&h>grab+8?h-grab:0;
          return [1,tick((y-offset-Y(.2))/6.1,8)];
        }
        if(u>164||h<65)return null;
        const n=tick((164-y)/7,12);
        return [0,u<84?12-n:n];
      },
      judge([m,h]){
        const {speed,stop,z,hit,held}=motion(m,h);
        const note="切り離す速さ "+fmt(speed)+" m/s、台車の全行程 "+stop.toFixed(4)+" m、圧縮量 "+fmt(z*100)+" cm。";
        return [hit&&held,note+(!hit?(stop>goal?"台車が行き過ぎました。まず切り離すまでの距離を縮めてください。":"落差を大きくすると引かれる距離も制動距離も伸びます。"):
          !held?(z<low?"台車の位置は合います。かごを重くすると圧縮量はどうなりますか。":"ばねが縮みすぎました。重りの一部を台車に戻してください。"):
          "台車の停止位置とかごの固定位置が両方とも合いました。")];
      },
      motion:{ms:3850,labels:["両側の重りを確認","ばねに触れて切り離す","二つの停止位置を確認"]},
      draw({L,R,P,C,W,A,S,blue,gold,dim,steel,bg,ink,mint,red},[m,h],tested,phase=1){
        const {frame,speed,stop,z,hit,held}=motion(m,h);
        const f=tested?phase:0,[d,b]=frame(f),x=X(d),y=Y(b),bed=Y(h),end=tested&&phase===1;
        const rope=max(0,1-9*(f-.5));
        L(18,42,372,42,steel,7);
        for(let i=0;i<=30;i++)L(X(i/10),47,X(i/10),i%5?51:56,dim,1.3);
        L(X(goal),10,X(goal),59,mint,2,true);
        C(375,32,11,steel,dim,2);C(375,32,4,ink);
        L(375-min(1,rope)*(375-x-20),21,375,21,ink,2);L(386,32,386,32+max(0,y-53)*min(1,rope),ink,2);
        R(x-20,12,40,18,blue,bg,4);
        for(const j of [-12,12])C(x+j,34,5,bg,ink,1.4);
        C(x,21,4,end?(hit?mint:red):ink);
        R(370,y-21,32,20,gold,bg,4);
        for(let j=0;j<12;j++){
          const side=j<(m-.5)*4,i=side?j:j-(m-.5)*4;
          const cx=side?373:x-13,cy=side?y-16:16;
          C(cx+5*(i%6),cy+10*Math.floor(i/6),1.5,bg);
        }
        R(365,y,42,5,end?(held?mint:red):steel);
        S(386,y+5,386,bed+56,7,10,dim);R(361,bed+56,50,7,steel,dim,3);
        L(411,bed,463,bed,ink,1.5,true);
        L(440,Y(.2),440,Y(1),steel,5);
        for(let i=0;i<=8;i++)L(440,Y(.2+.1*i),449,Y(.2+.1*i),dim,1.4);
        C(440,bed,7,mint,ink,2);W(439,39,h+" m",mint,19);
        if(v===2)R(411,bed+61*low,14,61*(high-low),gold,"none",0);
        else L(411,bed+61*(v?low:high),425,bed+61*(v?low:high),gold,2.5);
        for(const [a,w,c]of [[44,4-m,blue],[124,m,gold]]){
          R(a-15,74,30,93,bg,dim,4);
          for(let i=0;i<12;i++)R(a-12,158-i*7,24,5,i<(w-.5)*4?c:steel,"none",1);
          R(a-19,161-7*(w-.5)*4,38,5,c,ink,2);
          W(a,183,w+" kg",c,19);
        }
        L(77,98,91,98,dim,2);L(77,123,91,123,dim,2);
        A(84,91,84,74,blue,2);A(84,130,84,147,gold,2);
        R(177,69,161,118,bg,steel,7);
        W(257,91,f>=.5?fmt(speed)+" m/s":"? m/s",ink,19);
        W(257,128,end?stop.toFixed(4)+" m":goal+" m",end?(hit?mint:red):blue,19);
        W(257,v===2?157:163,end?fmt(z*100)+" cm":["≤ 14 cm","≥ 45 cm","30–33 cm"][v],end?(held?mint:red):gold,19);
        if(v===2){
          // Magnify the three-centimetre tolerance so the two boundaries
          // are distinguishable even when the spring is drawn to scale.
          const gauge=cm=>257+12*(cm-31.5);
          L(197,176,317,176,steel,5);L(gauge(30),176,gauge(33),176,gold,5);
          if(end){
            const at=gauge(z*100),color=held?mint:red;
            if(at<197||at>317)A(at<197?214:300,176,at<197?194:320,176,color,2.5);
            else L(at,170,at,182,color,4);
          }
        }
      }
    };
  });

  kit.field("wall-friction","斜めの支柱の 2 つの止め輪",v=>{
    const [w,m]=[[12,.25],[18,.375],[10,.5]][v];
    const load=f=>({want:w-.6*f,limit:.8*f*m});
    const pin=(f,o)=>[335-2.88*f+.6*o,38+2.16*f+.8*o];
    const height=f=>100-2.8*load(f).want,side=[410,460];
    return {
      prompt:"小物体を質点とみなします。斜めの棒で重さ "+w+" N の小片を鉛直な壁に押しつけます。押す力の水平成分は 0.8F、上向き成分は 0.6F、μₛ＝"+m+"。静止できる最小と最大の力を求め、2 つの止め輪を設定してください。",
      hint:"押す力が小さいと摩擦力は上向きで、さらに強く押すと逆向きになります。両方の限界でそのときの垂直抗力を使います。",
      why:"強く押すと上に滑ることもあります。棒が水平に近づくと、どんな条件で押す力の上限がなくなりますか？",
      axes:["最小の力（N）","最大の力（N）"].map((label,i)=>({label,choices:range(12,5,5),rail:true,start:i?8:0})),
      gesture:"棒に沿って止め輪を動かし、左の 2 点を帯の上下の縁に合わせます。右の目盛りの中央をなぞって両端を決め、左右の印で微調整することもできます。",action:"支持を試す",
      aim(x,y,z,g){
        const [u,h]=from(g,x,y),[a,b]=g?.values||z;
        if(u>=398&&u<=476&&h>=18&&h<=183){
          // A sweep measures two signed friction demands. Touching just
          // one edge of the gauge must never erase the other stop.
          const force=p=>tick((w-(100-p)/2.8)/3-1,11);
          if(abs(u-435)>12){
            const i=u<435?0:1,p=height(i?b:a);
            if(abs(h-p)>21)return null;
            return [i,force(p+y-h)];
          }
          if(abs(y-h)<4||y<0||y>200)return [[0,a/5-1],[1,b/5-1]];
          const i=force(h),j=force(y);
          return [[0,min(i,j)],[1,max(i,j)]];
        }
        const d=(f,o)=>{const [x,y]=pin(f,o);return hypot(x-u,y-h);};
        const r=d(a,-10),s=d(b,10);
        if(min(r,s)>24)return null;
        const i=r<s?0:1,f=i?b:a;
        return [i,tick(f/5-1+((u-x)*.8+(y-h)*.6)/18,11)];
      },
      judge([a,b]){
        const low=load(a),high=load(b),i=close(low.want,low.limit),ok=i&&close(high.want,-high.limit);
        const reading=({want,limit})=>(close(want,0)?"":want>0?"↑":"↓")+fmt(abs(want))+"/"+fmt(limit)+" N";
        const note="必要な摩擦力／限界 · 下限 "+reading(low)+" · 上限 "+reading(high)+"。";
        if(ok)return [true,note+"両方の輪が下向きと上向きに滑り出す境界に合いました。"];
        if(a>=b)return [false,note+"小さい力から順に試し、摩擦力の向きにも注目してください。"];
        const {want,limit}=i?high:low;
        const feedback=want>limit+1e-7?"上向きの成分と最大静止摩擦力を合わせても足りず、小片は下に滑ります。":
          want< -limit-1e-7?"重力と下向きの最大静止摩擦力を合わせても足りず、小片は上に滑ります。":
          i?"まだ静止できます。押す力を増やして、下向きの摩擦力が限界になる点を探してください。":
          "まだ静止できます。押す力を減らして、上向きの摩擦力が限界になる点を探してください。";
        return [false,note+(i?"上限を確認します。":"下限を確認します。")+feedback];
      },
      motion:{ms:2850,labels:["ゼロから力を増やす","下限の摩擦を確認","上限の摩擦を確認"]},
      draw({C,L,P,R,W,A,mint,blue,gold,steel,bg,ink,dim,red},[a,b],tested,phase=1){
        R(379,15,19,169,steel,dim,3);R(335,18,44,40,blue,ink,5);
        L(335,38,162.2,167.6,steel,16);
        for(const k of range(12,5,5))L(...pin(k,-5),...pin(k,5),dim,2);
        // The wedge contains all possible static friction forces.
        // The sloping white segment is the *required* force. Its end can
        // lie outside the wedge; that is not an actual friction force.
        const X=f=>29+1.94*f,Y=z=>98-2.28*z,point=f=>[X(f),Y(load(f).want)];
        const reach=load(60).limit;
        P([[X(0),Y(0)],[X(60),Y(reach)],[X(60),Y(-reach)]],blue,1.8,"#18384f",true);
        L(X(0),36,X(0),162,dim,1.4);L(X(0),Y(0),X(60),Y(0),dim,1.4,true);
        W(14,42,"f",ink,18);W(92,183,"F (N)",ink,17);
        for(let j=0;j<=60;j+=5)L(X(j),162,X(j),j%10?158:154,dim,1.4);
        W(40,17,a+" N",mint,18);W(116,17,b+" N",gold,18);
        const trial=j=>j?a+(b-a)*max(0,2*phase-1):a*min(1,2*phase);
        const first=tested?trial(0):a,last=tested?(phase<.5?first:trial(1)):b;
        L(...point(tested?0:first),...point(last),ink,2.4);
        L(435,19,435,181,dim,2);
        L(401,100,471,100,dim,1.6,true);
        for(let i=5;i<=60;i+=5)L(429,height(i),441,height(i),dim,1.5);
        if(!tested)L(435,height(a),435,height(b),ink,3);
        for(const [j,f,c] of [[0,a,mint],[1,b,gold]]){
          const [x,y]=pin(f,j?10:-10);
          C(x,y,8,c,bg,2);
          if(tested&&j&&phase<.5)continue;
          const effort=j?last:first,{want,limit}=load(effort);
          const z=side[j],target=height(effort),[px,py]=point(effort);
          L(px,py,px,162,c,1.3,true);
          if(j)P([[px,py-7],[px+7,py],[px,py+7],[px-7,py]],bg,1.4,c,true);
          else C(px,py,5.5,c,bg,1.4);
          const top=100-2.8*limit,end=100+2.8*limit;
          L(z,top,z,end,steel,9);
          for(const y of [top,end])L(z-9,y,z+9,y,c,2);
          if(!tested)L(435,target,z,target,c,2.5);
          else{
            // Draw the demand up to the static limit. Beyond it, leave
            // a gap and a red cross instead of claiming a kinetic force.
            const hit=max(top,min(end,target));
            if(abs(hit-100)>.1)A(z,100,z,hit,c,3);
            C(...pin(effort,0),4,c,ink);
          }
          if(tested&&abs(want)>limit+1e-7){
            for(const s of [-1,1])L(z-5,target-s*5,z+5,target+s*5,red,2.6);
          }else if(!tested)C(z,target,6,c,ink,1.5);
        }
        A(319,50,343,32,ink,3);A(358,63,358,105,gold,3);
        W(336,137,w+" N",gold,19);
      }
    };
  });

  kit.field("truss-bridge","二台が橋を渡るときの最大軸力",v=>{
    const caps=[[14,21,19,19,12],[11,16,21,20,11],[11.5,16,18,16,10]][v];
    const sites=[2,4,6,8,10],gaps=[...range(8,-9),...range(8,2)];
    // At section x, the influence line is triangular. The load enters
    // and exits continuously. A maximum must have one axle at x.
    const unit=(x,y)=>max(0,min(x,y)*(12-max(x,y))/24);
    const force=(x,p,d)=>12*unit(x,p)+6*unit(x,p+d);
    const high=(x,d,p=24)=>max(force(x,min(p,x),d),force(x,min(p,x-d),d));
    const anchor=(x,d)=>force(x,x,d)>=force(x,x-d,d)?x:x-d;
    const capacity=(s,j)=>caps[j]+(s===sites[j]?4:0);
    const fits=(s,d)=>sites.every((x,j)=>high(x,d)<=capacity(s,j)+1e-8);
    const best=min(...gaps.filter(d=>sites.some(s=>fits(s,d))).map(abs));
    const X=x=>108+22*x;
    return {
      prompt:"支間 12 m、高さ 2 m の単純支持トラスです。青い車 12 kN、黄色い車 6 kN を右にゆっくり進む点荷重とします。2 m おきに曲げモーメントを橋の高さで割って両側の上弦材の軸力の合計を求め、一か所だけ 4 kN 補強します。車の順を選び、全区間で耐力を超えない最短の車間距離を求めてください。",
      hint:"橋の重さを無視し、断面の曲げモーメントを橋の高さで割った値を軸力とします。どちらの車がその断面に来たときも最大になり得ます。橋の外の車は除き、橋全体のモーメントのつり合いから左の反力を求めます。",
      why:"各断面の最大値は同時に現れるとは限りません。補強具と元の耐力を左右反転した場合、同じ余裕を保つには二台をどの順に並べますか。",
      axes:[{label:"補強位置（m）",choices:sites,start:v===2?3:0},
        {label:"青から見た黄の位置（m）",choices:gaps,rail:true,start:v===1?12:4}],
      gesture:"上弦の節点を押して補強し、青い車をその位置に合わせ、橋面に向けて黄色い車の位置まで引こう。下段でも車間を調整できます。試走後に、この瞬間が最大荷重かを確かめよう。",
      action:"渡らせる",
      aim(x,y,z,g){
        const [u,h]=from(g,x,y),[s,d]=g?.values||z;
        const gap=dx=>dx<0?tick(round(dx)+9,7):8+tick(round(dx)-2,7);
        if(h>=144&&h<=193&&u>=58&&u<=421)return [1,gap((x-240)/18)];
        if(h>=19&&h<=51&&u>=130&&u<=350){
          const j=tick((u-152)/44,4);
          if(y>=60&&abs(x-X(sites[j]))>20)return [[0,j],[1,gap((x-X(sites[j]))/22)]];
          return [[0,j],[1,gaps.indexOf(d)]];
        }
        if(h>51&&h<90&&abs(u-X(s+d))<21)return [1,gap((x-X(s))/22)];
        return null;
      },
      judge([s,d]){
        const peak=sites.map(x=>high(x,d)),bad=peak.findIndex((p,j)=>p>capacity(s,j)+1e-8);
        if(bad>=0){
          const x=sites[bad],p=anchor(x,d),other=p===x?p+d:p;
          return [false,x+" m 地点で必要なのは "+peak[bad]+" kN、上限は "+capacity(s,bad)+" kN。"+
            (p===x?"青い車がここを通る時に最大になります。":"黄色い車がここを通る時に最大になります。")+
            (other<=0||other>=12?"もう一台は橋の内部に荷重をかけていません。":"もう一台の位置は "+other+" m。")];
        }
        const ok=abs(d)===best;
        return [ok,"各断面の最大値は "+peak.join("、")+" kN。"+
          (ok?"もう一目盛り近づけると、どちらを先頭にしても耐力を超える断面が生じます。":"五か所とも支えられます。車の順や補強位置を変えれば、車間距離をさらに縮められますか。")];
      },
      motion:{ms:4700,labels:["先頭車が橋に入る","補強断面の軸力が最大","五か所の最大値"]},
      draw({L,R,P,A,C,W,ink,steel,bg,mint,blue,gold,red,dim},[s,d],tested,phase=1){
        const start=min(0,-d),end=max(12,12-d),at=anchor(s,d);
        const p=phase<=.5?start+(at-start)*2*phase:at+(end-at)*(2*phase-1);
        L(16,78,464,78,steel,6);L(108,78,372,78,dim,4);
        for(const x of [108,372])P([[x,80],[x+9,95],[x-9,95]],dim,2,steel,true);
        L(152,34,328,34,dim,5);
        for(let j=0;j<=5;j++){
          const a=X(j*2),b=X(j*2+2);
          L(a,j<3?78:34,b,j<3?34:78,steel,4);
        }
        for(const [j,x]of sites.entries()){
          const h=X(x),cap=capacity(s,j);
          L(h,35,h,77,dim,2);C(h,34,4,dim);
          if(s===x)R(h-11,25,22,18,mint,ink,4);
          W(h,13,x,s===x?mint:dim,19);
          W(h,106,cap,s===x?mint:ink,19);
          const f=Number(high(x,d,p).toFixed(1));
          W(h,130,tested?fmt(f):"—",tested?(f>cap+1e-8?red:mint):dim,19);
        }
        W(83,15,"m",dim,19);W(78,106,"上限 kN",ink,19);W(78,130,"最大値 kN",dim,19);
        W(420,33,"+4 kN",mint,19);A(24,40,80,40,ink,2);
        const wheel=(x,y,c)=>{
          if(x<17||x>463)return;
          R(x-12,y-19,17,11,c,bg,2);R(x+5,y-16,7,8,c,bg,2);
          for(const i of [-7,7])C(x+i,y-5,3,bg,ink,1.4);
          L(x,y-6,x,y,c,2);
        };
        if(tested){wheel(X(p),76,blue);wheel(X(p+d),76,gold);}
        else{
          L(X(s),45,X(s),78,mint,1.6,true);
          wheel(X(s),76,blue);wheel(X(s+d),76,gold);
          const x=X(s+d);
          if(x<17)A(32,65,12,65,gold,2);
          if(x>463)A(448,65,468,65,gold,2);
        }
        L(78,176,402,176,steel,4);
        for(const gap of gaps)L(240+18*gap,177,240+18*gap,185,dim,1.5);
        L(240,177,240,190,blue,2);
        wheel(240,175,blue);wheel(240+d*18,175,gold);
        W(440,164,(d>0?"+":"")+d+" m",gold,19);
      }
    };
  });

  kit.field("rocket-equation","噴射の合間に試料を受け取る",v=>{
    const [M,w,m,K,target,budget]=[[20,100,4,40,65,750],[20,100,9,14.4,44.5,750],[16,80,4,10,62.5,2]][v];
    // A stationary launch rail transfers a sample to a freely coasting
    // probe. Synchronisation is external. Only the inelastic catch dissipates
    // the relative kinetic energy counted here.
    const trial=(fuel,x)=>{
      const rest=M-fuel,u=x/100*sqrt(1000*K/m),a=w*Math.log(M/rest);
      const b=(rest*a+m*u)/(rest+m),loss=.5*m*rest/(rest+m)*(u-a)**2;
      const speed=b+w*Math.log((rest+m)/(M-10+m));
      return {u,a,b,loss,speed,soft:loss<=budget,fast:abs(speed-target)<=.25};
    };
    const joules=h=>h<1?fmt(1000*h)+" mJ":fmt(h)+" J";
    return {
      prompt:"外力は無視します。探査船は燃料 10 kg 込みで "+M+" kg。静止から同じ向きに二度加速し、排気の相対速度は "+w+
        " m/s です。噴射の間に静止した発射台のばね（"+K+" kN/m）で同じ向きに送り出した "+m+
        " kg の試料を受け止めて一体になります。全燃料を使い、最終速度を "+target+"±0.25 m/s、合体で失う運動エネルギーを "+budget+" J 以下にしてください。",
      hint:"各噴射の増速は排気速度と ln（その区間の初めの質量／終わりの質量）の積です。ばねのエネルギーはすべて試料の運動エネルギーになります。合体後の速さを運動量保存から求め、前後の運動エネルギーの合計を比べます。",
      why:"途中で質量が増えると二度目の増速も変わります。試料と船を同じ速さで合体させると、どのエネルギー損失を完全に防げますか。",
      axes:[{label:"最初の燃料（kg）",choices:range(9,1),rail:true,start:1},
        {label:"ばねの圧縮量（cm）",choices:range(15,0,5),rail:true,start:6}],
      gesture:"上の仕切りで燃料を配分します。下で試料を左に押し、ばねで加速します。船と試料の速さを別々に測り、出会う時刻は自動で合わせます。",
      action:"合体試験",
      aim(x,y,z,g){
        const [u,h]=from(g,x,y);
        if(u>260)return null;
        if(h<61)return [0,tick((x-28)/21-1,8)];
        return h>122?[1,tick((211-x)/11,14)]:null;
      },
      judge([fuel,x]){
        const {a,b,u,loss,speed,soft,fast}=trial(fuel,x);
        const note="船と試料の速さは "+a.toFixed(3)+"、"+fmt(u)+" m/s、合体後 "+b.toFixed(3)+" m/s。損失 "+joules(loss)+"、最終速度 "+speed.toFixed(3)+" m/s。";
        return [soft&&fast,note+(!soft?(u>a?"試料の追い付きが速すぎます。船との速度差を小さくしてください。":"船が試料に追い付くときの速さの差を小さくしてください。"):
          !fast?(speed>target?"衝撃は小さいですが、最終速度が高すぎます。":"衝撃は小さいですが、最終速度が不足しています。"):
          u>a?"試料を受け取ると船が速くなり、両方の条件を満たしました。":"試料を受け取ると船が遅くなり、両方の条件を満たしました。")];
      },
      motion:{ms:4100,labels:["二度の噴射に燃料を配分","合体前の二つの速さ","試料と一緒に加速"]},
      draw({L,R,C,P,A,S,W,bg,steel,dim,ink,gold,blue,mint,red},[fuel,x],tested,phase=1){
        const {a,b,u,loss,speed,fast,soft}=trial(fuel,x);
        const f=tested?min(1,2*phase):0,r=tested?max(0,2*phase-1):0;
        const used=f*fuel+r*(10-fuel);
        const ship=r>0?b+w*Math.log((M-fuel+m)/(M-used+m)):w*Math.log(M/(M-used));
        const sample=u*sin(PI*f/2);
        W(79,16,fuel+" kg",blue,19);W(193,16,10-fuel+" kg",gold,19);
        for(let j=0;j<10;j++){
          const p=28+21*j,d=18*max(0,min(1,1+j-used));
          R(p,34,18,19,bg,dim,2);
          if(d>0)R(p+18-d,34,d,19,j<fuel?blue:gold,"none",2);
        }
        R(22+21*fuel,28,9,30,mint,ink,3);
        R(65,81,70,24,blue,ink,6);
        P([[135,81],[156,93],[135,105]],ink,2,steel,true);
        P([[65,86],[48,80],[48,106],[65,100]],dim,2,steel,true);
        if(tested&&phase>0&&phase!==.5&&phase<1)P([[47,87],[23,93],[47,99]],gold,1.8,gold,true);
        if(r>0)R(97,83,19,20,gold,bg,3);
        for(const y of [67,120]){
          L(73,y,246,y,steel,1.5);L(73,y-4,73,y+4,dim,2);
        }
        if(ship>0)A(73,67,73+1.85*ship,67,blue,3);
        const h=211-2.2*x*cos(PI*f/2);
        L(23,166,241,166,steel,5);R(19,131,10,35,dim);
        S(29,151,h-11,151,9,7,dim);
        R(204-2.2*x,164,14,10,mint,ink,2);
        if(!r){
          R(h-11,138,22,25,gold,ink,3);
          if(sample>0)A(73,120,73+1.85*sample,120,gold,3);
        }
        W(132,185,x+" cm",mint,19);
        R(266,8,205,184,bg,steel,10);
        const fields=[
          ["一段目",tested?(f===1?a:ship).toFixed(3)+" m/s":"—",blue],
          ["試料",tested?sample.toFixed(3)+" m/s":"—",gold],
          ["合体後",r>0?b.toFixed(3)+" m/s":"—",ink],
          ["損失",r>0?joules(loss):"≤ "+budget+" J",r>0?(soft?mint:red):dim],
          [r>0?"船速":"目標",r>0?ship.toFixed(3)+" m/s":target+" m/s",tested&&phase===1?(fast?mint:red):ink]
        ];
        for(const [i,[label,val,c]]of fields.entries()){
          W(303,30+35*i,label,dim,19);W(400,30+35*i,val,c,19);
        }
      }
    };
  });

  kit.field("energy-track","3 つの山頂の写真",v=>{
    const [p,q,n,rule]=[[10,10,9,"3 つの山頂で運動エネルギーを等しくしてください"],[10,10,11,"中央の運動エネルギーを両側それぞれの 2 倍にしてください"],[0,20,11,"両側の運動エネルギーをそれぞれ中央の 2 倍にしてください"]][v];
    const energy=[60,60-p,60-p-q],factors=[[1,1,1],[1,2,1],[2,1,2]][v];
    const kinetic=h=>h.map((x,i)=>energy[i]-10*x);
    const X=i=>100+140*i,Y=z=>151-23*z;
    return {
      prompt:"質量 1 kg の台車の初期力学的エネルギーは 60 J、g＝10 m/s²。2 つの谷での損失は順に "+p+"、"+q+" J、他は摩擦なしです。高さ 1 m のブロックを "+n+" 個使い切って 3 つの山頂を通過し、"+rule+"。",
      hint:"通過した谷での損失を引き、その場所の位置エネルギーを引きます。3 つの山頂の高さの合計が一定なので、先に運動エネルギーの合計を求められます。",
      why:"左から右へブロックを 1 個移すと両方の運動エネルギーはどう変わりますか？ある山頂でゼロになっても、次の山頂まで同じ推論を続けられますか？",
      axes:["左の山（m）","中央の山（m）","右の山（m）"].map((label,i)=>({label,choices:range(5,1),start:[2,1,3][i]})),
      gesture:"頂上を引くと台を増減できます。途中のブロックをつかんで、その上の分と一緒に別の山へ移すと、合計を変えずに配分を変えられます。",action:"山頂を撮影",
      aim(x,y,z,g){
        const [u,w]=from(g,x,y),h=g?.values||z;
        const i=tick((u-100)/140,2),j=tick((x-100)/140,2);
        const top=Y(h[i]);
        if(abs(u-X(i))>29||w<top-21||w>150)return null;
        const q=h.map((v,k)=>[k,v-1]);
        if(i!==j&&abs(x-X(j))<=50){
          const count=min(1+Math.floor(max(0,w-top)/23),h[i]-1,5-h[j]);
          q[i][1]-=count;q[j][1]+=count;return q;
        }
        if(w-top<=8&&abs(x-u)<38)q[i][1]=tick(h[i]-1+(w-y)/23,4);
        return q;
      },
      judge(h){
        const k=kinetic(h),count=h[0]+h[1]+h[2],stall=k.findIndex(x=>x<=0);
        if(stall>=0)return [false,"第 "+(stall+1)+" の山を越えるだけの力学的エネルギーがありません。まずこの山を低くしてください。"];
        const ok=count===n&&k.every((x,i)=>x*factors[0]===k[0]*factors[i]);
        return [ok,"3 つの山頂での運動エネルギーは "+k.join("、")+" J、使用したブロックは "+count+" 個。"+(ok?"3 枚とも条件を満たしました。":count!==n?"まずブロックの合計を確かめてください。":"運動エネルギーを増やしたい山を低くし、そのブロックを別の山に移してください。")];
      },
      motion:{ms:3500,mid:0.4,labels:["斜面の下からエネルギーを読む","谷での損失を引く","到達可能な範囲"]},
      draw({P,L,R,W,C,steel,dim,gold,mint,bg,ink,blue},h,tested,phase=1){
        const k=kinetic(h),curve=[[30,151]],stall=k.findIndex(e=>e<=0);
        // Scrub horizontal position, ending at the limiting height
        // if a crest is inaccessible. No negative kinetic energy.
        const stop=stall<0?2.5:stall+Math.acos(1-2*energy[stall]/(10*h[stall]))/(2*PI);
        const at=min(stop,2.5*phase);
        for(const [i,z]of h.entries()){
          const x=X(i),y=Y(z);
          for(let j=0;j<z;j++)R(x-16,130-23*j,32,20,steel,dim,3);
          for(let j=1;j<=28;j++)curve.push([x-70+5*j,Y(z*(1-cos(PI*j/14))/2)]);
          if(!tested)for(let j=1;j<z;j++){
            const u=141-23*j;
            L(x-7,u-2,x+7,u-2,ink,1.2);L(x-7,u+2,x+7,u+2,ink,1.2);
          }
          C(x,y,7,blue,ink,2);
          if(tested&&k.slice(0,i).every(w=>w>0)&&(at>=i+.5||i===stall&&at===stop))W(x,y-18,k[i]<0?"×":k[i]+" J",mint,19);
        }
        P(curve,ink,2.5);L(30,157,450,157,dim,2);
        for(const [i,d]of [p,q].entries())W(170+140*i,178,(d?"−":"")+d+" J",tested&&at<i+1?dim:gold,19);
        if(tested){
          const i=Math.floor(at),height=h[i]*(1-cos(2*PI*(at-i)))/2;
          const x=30+140*at,y=Y(height);
          L(x,y,x,150,mint,1.5,"4 4");C(x,y,6,gold,bg,2);
        }
        W(50,177,"× "+(h[0]+h[1]+h[2]),blue,19);
      }
    };
  });

  kit.field("simple-machine-efficiency","油圧式の昇降台",v=>{
    const [eta,cap,rise]=[[.75,55,4],[.8,40,5],[.6,40,4]][v];
    const lift=(area,d)=>({h:2*d/area,f:240/(eta*area)});
    const best=min(...range(5,4,2).map(a=>lift(a,0).f<=cap+1e-8?a*rise/2:Infinity));
    return {
      prompt:"昇降台の荷重は 120 N、効率は "+eta*100+"% で液漏れはありません。小ピストンの面積は 2 cm²、押す力の上限は "+cap+" N。大ピストンと小ピストンの行程を選び、台を等速で "+rise+" cm 持ち上げ、行程を最短にしてください。",
      hint:"両側で押し出す液体の体積は同じです。入力仕事に効率を掛けると出力仕事になります。大ピストンを広くすると必要な力は減りますが、行程はどうなりますか？",
      why:"出力の力を増やすと入力側で押す距離が長くなります。液漏れなしで効率が低下するとき、面積と行程のどちらを先に変えるべきですか？",
      axes:[{label:"大ピストン（cm²）",choices:range(5,4,2),start:0},{label:"押し込み（cm）",choices:range(25,1),rail:true,start:6}],
      gesture:"右のピストンの縁を引いて径を変え、左の小ピストンに沿ってストッパーを動かし行程を決めます。",action:"持ち上げる",
      aim(x,y,z,g){
        const [p,q]=from(g,x,y),handle=abs(p-83)<=30&&abs(q-17)<10;
        if(p<230)return [1,tick((y+(handle?24:0)-41)/4.6-1,24)];
        return [0,tick((abs(x-338)/22)**2-2,4)];
      },
      judge([a,d]){
        const {h,f}=lift(a,d),ok=close(h,rise)&&d===best&&f<=cap+1e-8;
        return [ok,"必要な力は "+fmt(f)+" N。"+(f>cap+1e-8?"上限を超えました。出力側のピストンを広げてみてください。":"台の上昇距離は "+fmt(h)+" cm。"+(ok?"最短の行程です。":!close(h,rise)?"両側で押し出す体積を比べてください。":"より小さい出力ピストンでも力の上限内で動かせますか？"))];
      },
      motion:{ms:3000,mid:0.3,labels:["小ピストンに力を加える","持ち上がるかを確認","両側の行程を照合"]},
      draw({L,R,W,C,A,blue,mint,steel,bg,dim,ink,gold},[a,d],tested,phase=1){
        const {h,f}=lift(a,d),canLift=f<=cap+1e-8;
        const travel=tested&&canLift?max(0,(phase-.3)/.7):0;
        const y=41+4.6*d*travel,t=127-4.6*h*travel,r=22*sqrt(a/2);
        R(75,163,276,15,blue,dim,5);
        for(const [x,w,k] of [[83,22,y],[338,r,t]]){
          R(x-w,k,2*w,178-k,blue);L(x-w,35,x-w,178,steel,5);L(x+w,35,x+w,178,steel,5);
          R(x-w,k-6,2*w,12,steel,ink,3);
        }
        L(83,y-7,83,y-23,ink,5);R(58,y-28,50,8,mint,ink,3);
        R(305,t-35,66,28,steel,ink,3);W(338,t-21,"120 N",ink,19);
        const target=41+4.6*d;
        L(126,41,126,target,mint,2);L(116,41,136,41,mint,2);L(60,target,136,target,mint,2,"4 3");
        C(126,target,6,mint,ink,1.5);
        W(174,(target+41)/2,d+" cm",mint,19);
        C(338+r,t,8,gold,ink,2);C(338-r,t,8,gold,ink,2);
        W(338,24,a+" cm²",gold,19);
        if(tested){
          const pull=min(f,cap)*min(1,phase/.3);
          const output=eta*pull*a/2;
          if(output>0)A(435,133,435,133-.66*output,gold,3);
          L(422,53.8,447,53.8,ink,2);
          W(204,122,fmt(pull)+" N",canLift?ink:gold,19);
          W(204,147,Number((h*travel).toFixed(2))+" cm",blue,19);
        }
      }
    };
  });

  kit.field("loop-track","軌道を離れる瞬間",v=>{
    const h=[1.75,2.2,1.3][v];
    const normal=t=>{
      const raw=20*(h-1)+30*cos(t);
      return abs(raw)<1e-9?0:raw;
    };
    const theta=Math.acos(2*(1-h)/3),speed=sqrt(-10*cos(theta));
    // Non-uniform motion on the arc. Accumulate dt = R dθ/v and
    // invert before switching to the exact free-flight solution.
    const times=[0];
    for(let i=0;i<96;i++){
      const angle=theta*(i+.5)/96;
      times.push(times[i]+theta/(96*sqrt(20*(h-1+cos(angle)))));
    }
    const arc=f=>{
      const t=times[96]*f,i=max(1,times.findIndex(z=>z>=t));
      return theta*(i-1+(t-times[i-1])/(times[i]-times[i-1]))/96;
    };
    const point=(t,x=0,y=0)=>[201+67*(sin(t)+x),105+67*(cos(t)+y)];
    const mark=(angle,u)=>{
      const k=rad(angle);
      return {p:point(k),tip:point(k,.24*u*cos(k),-.24*u*sin(k))};
    };
    return {
      prompt:"最下点から高さ "+h+" m の静止状態から球を滑らせ、滑らかな円の内側を底から右へ上らせます。半径 1 m、g＝10 m/s²。離れるまでの角度とその瞬間の速さを、それぞれ誤差 2°、0.08 m/s 以内で示してください。",
      hint:"軌道に接していると仮定し、高さの差から速さを求め、重力の中心方向成分を計算します。軌道が押す力が不要になるのはいつですか？離れる瞬間の速度は接線方向です。",
      why:"離れるとき垂直抗力はゼロですが、重力は働き続けます。その後の軌跡は円弧ですか、放物線ですか？両者はどこで再び交わりますか？",
      axes:[{label:"最下点からの角度（°）",choices:range(18,90,5),rail:true,start:7},{label:"速さ（m/s）",choices:range(17,0,.2),rail:true,start:5}],
      gesture:"円の右上で離れる点を押し、接線に沿って速度の矢印を引いてください。",action:"離れる瞬間を撮る",
      aim(x,y,z,g){
        const [a,b]=from(g,x,y),i=tick((atan2(max(0,a-201),b-105)*180/PI-90)/5,17);
        if(fresh(g))return [0,i];
        const t=rad(90+i*5),[u,w]=point(t);
        return [[0,i],[1,tick(((x-u)*cos(t)-(y-w)*sin(t))/3.216,16)]];
      },
      judge([angle,u]){
        if(1-cos(rad(angle))>h+1e-8)return [false,"ここは出発点より高く、軌道に沿って上がるだけの力学的エネルギーがありません。離れる点をより低い位置で探してください。"];
        const n=normal(rad(angle)),ok=abs(angle-theta*180/PI)<=2+1e-8&&abs(u-speed)<=.08000001;
        return [ok,"高さの差から、選んだ角度まで接していると仮定して垂直抗力を質量で割ると "+fmt(n)+" m/s²。"+(ok?"垂直抗力がゼロになるのは "+fmt(theta*180/PI)+"° で、離れる速さは "+fmt(speed)+" m/s です。両方とも許容誤差内です。":abs(angle-theta*180/PI)>2?n>0?"軌道がまだ球を押しています。円弧に沿って先に進めてください。":"軌道は球を引けないので、この時点ではすでに離れています。":"高さの差から接線方向の速さをもう一度計算してください。")];
      },
      motion:{ms:3350,labels:["円の底から上る","垂直抗力が消える","放物線と円が再び交わる"]},
      draw({C,L,P,A,W,dim,gold,blue,ink,steel,mint,bg},[angle,u],tested,phase=1){
        C(201,105,67,"none",steel,6);C(201,105,4,dim);L(201,105,201,172,dim,1.5,"4 4");
        const y=172-67*h;
        P([[33,y],[43,y],[112,148],[151,166],[186,172],[201,172]],dim,3);C(43,y,6,blue,ink,1.5);
        const {p,tip}=mark(angle,u);L(201,105,...p,gold,2);C(...p,6,gold,ink,2);if(u)A(...p,...tip,gold,3);
        W(382,72,angle+"°",gold,19);W(382,108,u+" m/s",gold,19);W(67,173,h+" m",blue,19);
        if(tested){
          const k=arc(min(1,2*phase)),n=max(0,normal(k));
          P(range(37).map(i=>point(k*i/36)),mint,2.5);
          if(phase<=.5){
            const p=point(k);
            if(n>.01)A(...p,p[0]-n*sin(k),p[1]-n*cos(k),blue,2.5);
            C(...p,6,mint,bg,2);
          }
          if(phase>=.5){
            const end=4*speed*sin(theta)/10*(2*phase-1);
            const flight=t=>point(theta,t*speed*cos(theta),5*t*t-t*speed*sin(theta));
            P(range(29).map(i=>flight(end*i/28)),mint,2.5);
            C(...point(theta),4,mint,bg,2);C(...flight(end),6,mint,ink,1.5);
            W(382,151,fmt(speed)+" m/s",mint,19);
          }
        }
      }
    };
  });

  kit.field("conical-pendulum","上から見た光跡を立体に戻す",v=>{
    const [l,dt,arc,g]=[[1,.2,.8,9.6],[.75,.1,.5,11.25],[1,.2,.6,7.2]][v];
    const check=(r,h)=>({length:hypot(r,h),w:sqrt(g/h)});
    const top=(r,t)=>[113+74*r*cos(t),90-74*r*sin(t)];
    return {
      prompt:"円すい振り子の糸の長さは "+l+" m。g＝"+g+" m/s²。球は安定して回転し、"+dt+" s ごとに "+arc+" rad 回ります。上から見た軌道半径と、横から見た支点から球までの鉛直距離を復元してください。",
      hint:"2 回の閃光の間の角度から角速度を求めます。張力の水平成分は向心力を与え、鉛直成分は重力とつり合います。両式の比からまず鉛直距離を求めます。",
      why:"同じ重力場では角速度が同じなら鉛直距離も同じです。この距離より短い糸に変えても円すい状の運動はできますか？",
      axes:[{label:"半径（m）",choices:range(15,.2,.05),rail:true,start:3},{label:"落差（m）",choices:range(15,.2,.05),rail:true,start:6}],
      gesture:"上面図の光の輪を広げたり縮めたりしてから、側面図の球を上下に動かしてください。",action:"閃光を照合",
      aim(x,y,z,g){
        return from(g,x,y)[0]<231?[0,tick((hypot(x-113,y-90)/74-.2)/.05,14)]:[1,tick(((y-30)/110-.2)/.05,14)];
      },
      judge([r,h]){
        const {length,w}=check(r,h),ok=close(length,l)&&close(w*dt,arc);
        return [ok,"糸の長さ "+fmt(length)+" m、2 回の閃光の間の回転角は "+fmt(w*dt)+" rad。"+(ok?"両方の図が一致しました。":!close(w*dt,arc)?"まず鉛直距離を調整してください。鉛直距離が長いほど角速度は小さくなります。":"鉛直距離を保ち、糸の長さから上面図の半径を修正してください。")];
      },
      motion:{ms:2600,labels:["最初の閃光から出発","上面図と側面図を比較","次の閃光と照合"]},
      draw({C,L,R,W,P,mint,gold,blue,dim,ink,steel,bg},[r,h],tested,phase=1){
        const {w}=check(r,h),x=344+110*r,y=30+110*h;
        C(113,90,r*74,"none",steel,4);C(113,90,4,ink);
        for(const k of [0,arc]){L(113,90,...top(r,k),gold,2);C(...top(r,k),6,gold,ink,1.5);}
        const turn=w*dt*phase,side=tested?344+110*r*cos(turn):x;
        if(tested){
          P(range(31).map(i=>top(r,turn*i/30)),mint,3);
          C(...top(r,turn),9,"none",mint,2.5);
        }
        L(231,22,231,178,steel,2);L(344,30,344,y,dim,2,"4 4");
        L(688-x,y,x,y,blue,2);L(344,30,side,y,ink,2);L(344,30,688-x,y,dim,2);
        C(344,30,6,dim,ink,2);C(side,y,8,mint,ink,2);C(688-x,y,6,steel,dim,1.5);
        W(113,177,r+" m",gold,19);W(344,163,h+" m",mint,19);
      }
    };
  });

})(window.ProbeLab);
