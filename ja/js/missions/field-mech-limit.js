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
        W(67,183,fmt(h)+" m",blue,17);W(185,183,u+" m/s",mint,17);W(352,183,"x₀ = "+x0+" m",ink,17);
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
      axes:[{label:"反射時刻（ms）",choices:range(11,5),rail:true,start:5},{label:"壁までの距離（m）",choices:range(11,1.7,.34),rail:true,start:3}],
      gesture:"折れ線の頂点を動かし、往復とも音速に合わせてください。",action:"時刻を検証",
      aim(x,y){return [[0,tick((x-39)/17.5-5,10)],[1,tick((147-y)/6.8-5,10)]];},
      judge([t,d]){
        const [a,b]=echo(t,d),ok=close(a,340)&&close(b,340);
        return [ok,"往路の速さは "+fmt(a)+" m/s、復路 "+fmt(b)+" m/s。"+(ok?"往復とも音速に一致しました。":close(a,b)?"往路と復路の距離を一緒に直してください。":a>b?"往路が速いです。反射点を右にずらしてみてください。":"復路が速いです。反射を早めてみてください。")];
      },
      motion:{ms:3000,labels:["センサーから発音","壁に届く時刻を確認","反響音の到着を照合"]},
      draw({L,A,C,W,mint,gold,blue,ink,dim,steel},[t,d],tested,phase=1){
        const x=X(t),y=Y(d),r=Y(last);
        L(39,21,39,183,steel,2);L(39,147,389,147,steel,2,"4 5");
        for(const k of range(11,5)){L(X(k),Y(5.1),X(k),Y(1.7),steel,1);L(X(5),Y(k*.34),X(15),Y(k*.34),steel,1);}
        A(39,Y(0),389,r,blue,3);C(389,r,4,blue);C(39,147,4,blue);
        L(39,y,394,y,gold,2,"5 4");L(39,147,x,y,tested?steel:mint,3);L(x,y,389,r,tested?steel:ink,3);C(x,y,7,gold,ink,2);
        if(tested){
          // Draw a wave at 340 m/s, even if the proposed kink implies
          // a different speed. Stop the ray at the moving receiver.
          const now=phase*20,bounce=d/.34,end=min(now,2*d/(.34+speed/1000)),up=min(bounce,end);
          L(39,147,X(up),Y(.34*up),mint,3);
          if(end>bounce)L(X(bounce),y,X(end),Y(2*d-.34*end),ink,3);
          C(X(now),Y(now*speed/1000),6,"none",blue,2);
          C(X(end),Y(end<=bounce ? .34*end : 2*d-.34*end),5,ink,mint,2);
        }
        W(221,24,t+" ms  ·  "+fmt(d)+" m",gold,17);W(429,r+6,"20 ms",blue,17);
        W(73,172,"0 ms",blue,17);
        if(tested){const [a,b]=echo(t,d);if(20*phase>=t)W(183,181,fmt(a)+" m/s",mint,17);if(phase===1)W(304,181,fmt(b)+" m/s",ink,17);}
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
      gesture:"左のコースでカメラを動かし、右の秒針を回してください。",action:"撮影",
      aim(x,y,z,g){
        if(from(g,x,y)[0]<242)return [0,round(12*angle(x-118,y))%12];
        return [1,(round(18*angle(x-358,y))+17)%18];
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
        R(x-11,y-8,22,16,gold,ink,3);C(x,y,5,bg,ink,1.5);
        const time=tested?phase*t:0,{a,b,count}=lap(time);
        if(tested)for(let i=0;i<count;i++){
          const angle=PI*wrap(u*(first+i*step))/30;
          C(...pos(118,41,angle),4,gold,bg,1.5);
        }
        for(const [d,r,c,s] of [[a,54,mint,u],[b,68,blue,w]]){
          const p=PI*d/30,q=pos(118,r,p),f=Math.sign(s);A(...q,...pos(118,r,p+.36*f),c,2);C(...q,6,c,bg,2);
        }
        W(118,tested?87:105,z+" m",gold,17);
        if(tested)W(118,113,"× "+count,ink,17);
        W(230,92,"0 ↑",ink,17);W(230,118,"↻ +",dim,17);
        C(358,100,80,bg,steel,3);
        for(let i=1;i<=18;i++){const k=PI*i/9;L(...pos(358,72,k),...pos(358,80,k),dim,i%3?1:3);}
        const tip=pos(358,68,PI*t/9),hand=tested?pos(358,68,PI*time/9):tip;
        L(358,100,...hand,ink,3);C(...tip,7,gold);
        if(tested)C(...hand,5,blue,ink,1.5);
        C(358,100,33,bg,steel,1);W(358,106,t+" s",ink,17);
      }
    };
  });

  kit.field("inertia","クロスが皿を離れる瞬間",v=>{
    // At a tie (u²=2aL), relative velocity vanishes exactly at the edge.
    // Require positive relative speed there to clear the point contact.
    const [a,b,goal]=[[2,2,.5],[4,2,.375],[3,1,1.5]][v];
    const stop=(l,u)=>{
      const D=u*u-2*a*l;
      if(D<1e-8)return null;
      const t=2*l/(u+sqrt(D)),w=a*t;
      return {t,w,x:w*t/2,end:w*t/2+w*w/(2*b)};
    };
    const dial=u=>rad(90*u+90);
    return {
      prompt:"テーブルクロスを右へ等速で引きます。質点とみなす皿は静止からクロス上で "+a+" m/s² で加速し、離れた後はテーブル上で "+b+" m/s² で減速します。クロスの端が皿を追い越し、皿が出発点の右 "+goal+"±0.03 m の所で止まるようにしてください。",
      hint:"クロスの端が皿に追いつく必要があります。クロスが動いた距離と皿の変位の差が、皿の下から抜けた長さです。離れたときの速度で皿はさらに滑ります。",
      why:"皿に慣性があっても、摩擦は速度を変えます。引く速さだけを大きくすると、摩擦が働く時間や最後の移動距離はどう変わりますか？",
      axes:[{label:"皿と端の距離（m）",choices:range(10,.125,.125),rail:true,start:v===0?4:7},{label:"巻き取り速度（m/s）",choices:range(6,.5,.5),start:1}],
      gesture:"左のクロスの端で長さを調整し、右の巻き取り軸のハンドルを回してください。",action:"引き抜く",
      aim(x,y,z,g){
        if(from(g,x,y)[0]<345)return [0,tick((177-x)/13-1,9)];
        const a=atan2(y-96,x-408)*180/PI;
        return [1,tick(((a+270)%360-45)/45,5)];
      },
      judge([l,u]){
        const q=stop(l,u);
        if(!q)return [false,"クロスは皿に対して最大 "+fmt(u*u/(2*a))+" m 滑ると皿と同じ速さになります。端までの距離を縮めるか巻き取りを速くしてください。"];
        const ok=abs(q.end-goal)<=.03+1e-8;
        return [ok,"離れた速さは "+fmt(q.w)+" m/s、計算上の停止位置は "+fmt(q.end)+" m。"+(ok?"目印の範囲内です。":q.end>goal?"皿がクロスに引かれる時間を短くしてください。":"クロスが皿を引く時間を長くしてみてください。")];
      },
      motion:{ms:3400,labels:["皿の下から引き抜く","端と皿の速さを比べる","停止位置を照合"]},
      draw({R,L,C,A,W,gold,mint,blue,ink,red,dim,steel,bg},[l,u],tested,phase=1){
        const q=stop(l,u),x=177-104*l,p=177+104*goal;
        R(26,119,318,18,steel,dim,4);
        const contact=q?q.t:u/a,post=q?q.w/b:.15/u;
        const t=tested?phase*(contact+post):0,slide=min(contact,t),coast=max(0,t-contact);
        const speed=a*slide-(q?b*coast:0);
        const center=177+104*(a*slide*slide/2+a*slide*coast-(q?b*coast*coast/2:0));
        const edge=min(349,x+104*u*t);
        R(edge,108,349-edge,10,blue,ink,3);
        L(177,79,177,151,dim,2,"4 4");C(edge,113,7,blue,ink,2);
        L(x,68,177,68,blue,2);L(x,63,x,78,blue,2);
        W(106,46,fmt(l)+" m",blue,17);
        R(p-4,117,8,23,gold);W(p,165,goal+" m",gold,17);
        const plate=(x,y,c)=>{R(x-23,y,46,7,c,ink,3);R(x-14,y+7,28,11,c,ink,3);};
        if(tested){
          A(177,81,min(338,177+52*a*slide*slide),81,blue,2);
          if(center<338)plate(center,q&&coast>0?100:89,q&&coast>0?mint:steel);
          else A(300,96,347,96,red,3);
          if(!q&&t>=contact)A(min(center,303),82,min(center,303)+31,82,red,3);
        }else plate(177,89,steel);
        L(348,113,365,113,blue,8);C(408,96,46,steel,blue,5);C(408,96,34,bg,dim,2);
        for(const s of range(6,.5,.5))C(408+38*cos(dial(s)),96+38*sin(dial(s)),3,ink);
        const h=408+38*cos(dial(u)),k=96+38*sin(dial(u));
        L(408,96,h,k,ink,4);C(h,k,8,gold,bg,2);C(408,96,6,ink);
        W(408,174,u+" m/s",ink,17);
        if(tested){
          const spin=u*t*104/46;
          for(let i=0;i<4;i++){
            const a=spin+i*PI/2;
            L(408+42*cos(a),96+42*sin(a),408+47*cos(a),96+47*sin(a),i?dim:mint,3);
          }
          W(262,43,fmt(speed<1e-9?0:speed)+" m/s",!q&&t>=contact?red:mint,17);
        }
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
          C(x,y,7,mint,ink,2);W(x,30,"F = "+pushes[i]+" N",gold,17);
          const time=3*phase-i,active=tested&&time>=0,h=min(1,max(0,time));
          if(active){
            const force=samples[i].drag(h);
            L(x-47,146,x-47+94*h,146,blue,2);
            if(force)A(x+30,100,x+30,Y(force),blue,3);
            if(h>=.5)C(x+22,Y(samples[i].f),4,ink,blue,1.5);
          }
          const label=active?(h===1?"v₀ = "+samples[i].u:"v = "+Number(samples[i].at(h).toFixed(2)))+" m/s":i+.5+" s";
          W(x,180,label,active?blue:ink,17);
        }
        W(27,58,"+",dim,17);W(27,153,"−",dim,17);
      }
    };
  });

  kit.field("atwood","途中で荷を降ろす滑車",v=>{
    const [l,r,p,target]=[[3,1,5,2],[2,1,2,2],[3,2,2,1.41]][v];
    const a=10*(r+p-l)/(l+r+p),b=10*(l-r)/(l+r);
    const rise=h=>({u:sqrt(2*a*h),top:h*(1+a/b)});
    return {
      prompt:"理想滑車の左に "+l+" kg、右に "+r+" kg と荷物 "+p+" kg をつるします。静止から離し、衝撃なしで荷を降ろします。そのときの速さを "+target+"±0.01 m/s にし、左のセンサーを最高点から 0.01 m 以内に合わせてください。g＝10 m/s²。",
      hint:"荷を降ろす前は右が重く、降ろすと糸の速さは急変せず加速度が逆転します。左端は荷の落下距離だけ上昇し、その後さらにどれだけ上がりますか？",
      why:"荷を降ろすと質量差と総質量が変わります。降ろした後に左右が同じ質量になる場合、左端に最高点はありますか？",
      axes:[{label:"荷を降ろす落差（m）",choices:range(10,.3,.1),rail:true,start:2},{label:"左の上昇距離（m）",choices:range(19,.4,.1),rail:true,start:10}],
      gesture:"右の荷受け台を上下し、左のセンサーを動かしてください。",action:"荷下ろし",
      aim(x,y,z,g){return from(g,x,y)[0]>240?[0,tick((y-57)/5.5-3,9)]:[1,tick((161-y)/5.5-4,18)];},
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
          R(x-8,y-10,16,20,c,ink,4);W(x+i*62,y,i<0?d+" m":h+" m",c,17);
        }
        L(173,161,199,161,dim,2,"4 3");L(321,57,360,57,dim,2,"4 3");
        if(tested){
          A(185,161,185,tip,ink,2);C(223,tip,5,bg,ink,2);
          W(377,170,fmt(u*p*(1-q))+" m/s",gold,17);
        }
      }
    };
  });

  kit.field("collision","3 台の台車のリレー",v=>{
    const goal=[6.3,5.6,9][v],pads=range(5,.2,.2);
    const run=(e,f)=>{
      const b=5*(1+e);
      return [10-b,b*(1-f)/2,b*(1+f)/2];
    };
    return {
      prompt:"等質量の A、B、C を滑らかな直線レールに順に並べます。A は右に 10 m/s で進み、他の 2 台は静止しています。反発係数 e のパッドを 2 つ選び、C が "+goal+" m/s で進み、A が B に再衝突しないようにしてください。",
      hint:"各衝突で運動量保存則と「離れる速さ＝e × 近づく速さ」を使います。2 回目の衝突後は A と B の速度を比べます。",
      why:"速度の伝達率の積は順序によらず、パッドを入れ替えても C の速度は変わりません。A は B に追いつきますか。",
      axes:["A・B","B・C"].map(label=>({label,choices:pads,start:0})),
      gesture:"下のパッドを 2 台の間にドラッグしてください。同じ材質を繰り返し使えます。",action:"車を放す",
      aim(x,y,[e,f],g){
        const [u,a]=from(g,x,y),i=tick((u-64)/88,4);
        if(a<111||abs(u-64-88*i)>41)return null;
        return y<111?[x<240?0:1,i]:[0,pads.indexOf(e)];
      },
      judge([e,f]){
        const [a,b,c]=run(e,f),ok=close(c,goal)&&a<=b+1e-8;
        return [ok,"2 回目の衝突後、A、B、C の速度は順に "+[a,b,c].map(x=>fmt(x)).join("、")+" m/s。"+(ok?"順番を保てます。":!close(c,goal)?"次の台車に速さがそれぞれ何割伝わるかを調べてください。":"A がまだ B より速いです。パッドを入れ替えてみてください。")];
      },
      motion:{ms:3300,labels:["A が出発","B が進み始める","2 回目の後の速度"]},
      draw({R,L,C,W,A,ink,blue,mint,gold,dim,bg,steel},[e,f],tested,phase=1){
        const pad=(x,y,a)=>{R(x-13,y-14,26,28,steel,ink,4);for(let i=0;i<round(5*a);i++)L(x-8+4*i,y-8,x-8+4*i,y+8,gold,2);};
        L(25,95,455,95,dim,3);
        const speed=run(e,f),vB=5*(1+e),t2=5+50/vB;
        // Contact separation is 60 px of body plus the 26 px pad.
        // Stop before any possible third impact, even for soft pads.
        const time=(t2+3)*phase,between=max(0,min(time,t2)-5),after=max(0,time-t2);
        const places=tested?[64+10*min(5,time)+speed[0]*max(0,time-5),200+vB*between+speed[1]*after,336+speed[2]*after]:[80,240,400];
        const speeds=!tested||time<5?[10,0,0]:time<t2?[speed[0],vB,0]:speed;
        for(const [i,x] of places.entries()){
          R(x-30,54,60,28,i?blue:mint,ink,5);for(const s of [-19,19])C(x+s,88,6,bg,ink,2);
          const u=speeds[i];
          W(x,24,fmt(u)+" m/s",ink,17);
          if(u>0)A(x-27,42,x-27+5.4*u,42,gold,2);
        }
        if(tested){
          pad(places[1]-43,68,e);pad(places[2]-43,68,f);
        }else for(const [x,k] of [[160,e],[320,f]]){pad(x,68,k);W(x,36,k,gold,17);}
        for(const [i,a]of pads.entries()){
          const x=64+i*88;R(x-30,117,60,66,bg,steel,6);pad(x,137,a);W(x,169,a,ink,17);
        }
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
      gesture:"右のパンチを選び、板の上で円板を動かしてください。暗い穴はすでに抜いた部分です。",action:"試し抜き",
      aim(x,y,z,g){
        return from(g,x,y)[0]<294?[[0,tick((x-50)/25,8)],[1,tick((150-y)/25,4)]]:[2,tick((y-39)/52,2)];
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
        C(X(x),Y(y),6*sqrt(m),blocked?"none":punched?bg:mint,blocked?red:ink,2.5);
        for(const i of [1,2,3]){
          const t=39+52*(i-1);R(309,t-19,136,38,bg,i===m?mint:steel,6);
          C(347,t,6*sqrt(i),i===m?mint:dim,ink,2);W(398,t,i+" g",ink,17);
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
      gesture:"上下の岸に沿ってくいを動かし、ロープの向きを観察してください。",action:"仕事率を測る",
      aim(x,y,z,g){return [from(g,x,y)[1]<100?0:1,tick((x-150)/22.5,8)];},
      judge([a,b]){
        const p=power(a),q=power(b),ok=close(p+q,total)&&close(p,[80,120,0][v]);
        return [ok,"上のロープ "+fmt(p)+" W、下のロープ "+fmt(q)+" W、合計 "+fmt(p+q)+" W。"+(ok?"両方の条件を満たしています。":"まず x 方向の分力が速度と同じ向きか逆向きかを調べてください。")];
      },
      motion:{ms:2900,labels:["浮き台の向きを確認","上の張力を投影","下の仕事率と比較"]},
      draw({R,L,P,C,A,W,ink,steel,bg,mint,gold,blue,dim},[a,b],tested,phase=1){
        R(119,32.5,242,135,steel,bg,4);
        for(const i of range(6))L(131,55+i*18,349,55+i*18,dim,.7,"8 8");
        for(const [d,y,c]of [[a,32.5,gold],[b,167.5,mint]]){
          L(107,y,373,y,dim,8);for(const k of range(9,-4))C(240+22.5*k,y,3,bg);
          const x=240+22.5*d;L(240,100,x,y,bg,5);L(240,100,x,y,c,2.5);C(x,y,8,c,bg,2);
          W(62,y,d+" m",c,17);
          if(tested){
            const t=max(0,min(1,2*phase-(y>100?1:0))),s=60/hypot(3,d);
            const u=240+s*d,v=100+Math.sign(y-100)*3*s;
            if(t>0){
              L(240,100,u,v,ink,3);
              L(240,100,240,v,dim,1.5,"4 3");
              if(d)A(240,v,240+(u-240)*t,v,c,3);else C(240,v,4,c,ink,1);
            }
            if(t===1)W(417,y,fmt(power(d))+" W",c,17);
          }
        }
        P([[219,87],[261,87],[271,100],[261,113],[219,113],[209,100]],ink,2,bg,true);
        C(240,100,5,ink);A(240,100,240+31*u,100,blue,3);W(418,100,u+" m/s",blue,17);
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
      gesture:"格子の片側から反対側へ線を引くか、両端のピンを動かしてください。",action:"走査",
      aim(x,y,[l,r],g){
        const [u,a]=from(g,x,y),left=u<240;
        if((x<240)!==left){
          return [[left?0:1,tick((172-a)/18,8)],[left?1:0,tick((172-y)/18,8)]];
        }
        return [left?0:1,tick((172-y)/18,8)];
      },
      judge([l,r]){
        const [p,q]=work(l,r),ok=p===q&&p===level;
        return [ok,"左端までは "+p+" J、右端までは "+q+" J。"+(ok?"線に沿って移動すると仕事はゼロです。":p===q?"傾きが合いました。直線を平行に移動してください。":"まず傾きを変え、両端で仕事を同じにしてください。")];
      },
      motion:{ms:2600,labels:["左端から計算","線分の中点を通る","右端の仕事を照合"]},
      draw({L,A,C,W,P,bg,steel,dim,ink,gold,mint,blue},[l,r],tested,phase=1){
        const u=Y(l),w=Y(r);
        for(const i of range(9,-4)){L(168,Y(i),312,Y(i),i?steel:dim,i?1:2);L(240+18*i,28,240+18*i,172,i?steel:dim,i?1:2);}
        L(168,28,168,172,blue,2);L(312,28,312,172,blue,2);
        if(tested)P([[168,u],[240,100],[312,w]],dim,1.5);
        L(168,u,312,w,mint,3);C(168,u,7,mint,bg,2);C(312,w,7,mint,bg,2);
        C(240,100,4,ink);A(240,100,240+18*a,100-18*b,gold,3);
        W(77,100,"x = −4",blue,17);W(403,100,"x = 4",blue,17);
        W(77,62,l+" m",mint,17);W(403,62,r+" m",mint,17);
        if(tested){
          const [p,q]=work(l,r),x=168+144*phase,y=u+(w-u)*phase;
          L(240,100,x,y,ink,2.5);C(x,y,6,bg,gold,3);
          W(77,138,p+" J",ink,17);
          W(403,138,fmt(p+(q-p)*phase)+" J",phase===1?ink:gold,17);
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
      gesture:"車輪上端のベルトを左右に引いてください。左向きが正です。",action:"連結",
      aim(x,y,z,g){
        const i=from(g,x,y)[0]<240?0:1;
        return [i,tick(4+(120+240*i-x)/18,8)];
      },
      judge([a,b]){
        const [w,q]=join(a,b),ok=close(w,spin)&&close(q,loss);
        return [ok,"共通の角速度は "+fmt(w)+" rad/s、損失は "+fmt(q)+" J。"+(ok?"角速度と運動エネルギーが一致しました。":!close(w,spin)?"左の車輪を 1 目盛り変えると角運動量の変化は右の 2 倍です。":"全角運動量を保ったまま回転速度の差を変えてください。")];
      },
      motion:{ms:3200,labels:["別々に回す","摩擦で角運動量を交換","連結後の損失を確認"]},
      draw({R,C,W,L,A,mint,gold,blue,ink,dim,steel,bg},[a,b],tested,phase=1){
        const [w,q]=join(a,b),f=min(1,phase/.75);
        for(const [x,u,c,n] of [[120,a,mint,2],[360,b,gold,1]]){
          const t=x-18*u;
          C(x,100,62,bg,steel,12*n);C(x,100,42,bg,c,2);
          for(let i=0;i<6;i++){
            // A constant internal clutch torque preserves 2ω₁+ω₂.
            const angle=.75*f*(u+.5*(w-u)*f)+max(0,phase-.75)*w;
            const k=i*PI/3-.28*u-(tested?1.6*angle:0);
            L(x+43*cos(k),100+43*sin(k),x+60*cos(k),100+60*sin(k),dim,4);
          }
          L(x-84,29,x+84,29,dim,6);L(x,15,x,42,ink,2);
          if(t!==x)A(x,29,t,29,c,4);R(t-8,20,16,18,c,ink,3);
          W(x,86,"I = "+n,ink,17);W(x,114,(tested?Number((u+(w-u)*f).toFixed(2)):u)+" rad/s",c,17);
        }
        if(tested){
          if(f===1){W(240,83,fmt(w),blue,17);W(240,106,"rad/s",blue,17);}
          W(240,140,fmt(q*f*(2-f))+" J",ink,17);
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
      gesture:"上の格子で金色の球を動かし、腕が回転しないようにしてください。",action:"トルクを測る",
      aim(x,y){return [[0,tick((x-146)/16,10)],[1,tick((84-y)/16,4)]];},
      judge([x,y]){
        const q=ratio(x,y),ok=close(q,1)&&Math.sign(x)===dir;
        return [ok,"上下の球によるモーメントの大きさの比は "+fmt(q)+"。"+(ok?"腕に垂直な二つの成分がちょうど打ち消し合います。":close(q,1)?"モーメントは打ち消し合いました。合力の向きを確かめてください。":q>1?"金色の球の引力で、腕に垂直な成分が大きすぎます。":"下の球のモーメントがまだ大きいです。")];
      },
      motion:{ms:3000,labels:["両球の引力の向き","腕に垂直な成分","両モーメントを比較"]},
      draw({C,L,W,A,mint,gold,blue,bg,ink,steel,dim},[x,y],tested,phase=1){
        const h=X(x),k=Y(y);
        for(const i of range(11,-5))L(X(i),20,X(i),100,steel);
        for(const i of range(5,1))L(146,Y(i),306,Y(i),steel);
        L(226,100,226,180,blue,2,"4 4");L(63,100,226,100,dim,7);C(63,100,11,steel,ink,2);
        L(226,100,h,k,gold,2);C(226,100,5,ink);C(h,k,9,gold,ink,2);C(226,180,9,blue,ink,2);
        W(392,35,m+" kg",gold,17);W(392,63,"("+x+", "+y+")",ink,17);W(123,167,n+" kg",blue,17);
        if(tested){
          const q=ratio(x,y),a=39/max(1,q),f=min(1,2*phase);
          L(h,k,h+(226-h)*f,k,ink,2,"3 3");
          L(226,100,226,100+(k-100)*f,mint,3);
          if(phase>=.5){
            const step=2*phase-1;
            A(342,119,342,119-a*q*step,gold,3);
            A(342,119,342,119+a*step,blue,3);C(342,119,4,ink);
          }
          if(phase===1)W(406,119,"× "+fmt(q),mint,17);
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
      gesture:"速さのグラフ上で測定線を動かし、上の 2 台の初期間隔を調整してください。",action:"再生",
      aim(x,y,z,g){
        const [u,h]=from(g,x,y);
        return h>=71?[0,tick((x-65)/35,10)]:[1,tick((342-x)/10-2,26)];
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
        let now=tested?5*phase:0;
        if(tested&&gain(min(now,nearest))>=d){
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
        L(max(26,x+25),35,367,35,blue,2,"3 3");W(427,69,fmt(gap)+" m",blue,17);
        for(const i of range(11))L(X(i/2),94,X(i/2),166,steel,1);
        L(65,166,415,166,dim,2);W(33,94,"12",ink,17);W(33,166,"0",ink,17);
        P([[65,94],[X(min(5,12/a)),Y(run(5,a,0)[0])],[415,Y(run(5,a,0)[0])]],gold,3);
        P([[65,94],[X(lag),94],[X(stop),166],[415,166]],mint,3);
        L(X(t),85,X(t),170,ink,2);C(X(t),85,5,ink);
        W(X(t),182,t+" s",ink,17);
        if(tested){
          const p=X(now);
          L(p,91,p,166,blue,2,"4 3");
          C(p,Y(run(now,a,0)[0]),6,gold,bg,1.5);
          C(p,Y(run(now,b,lag)[0]),4,mint,bg,1.5);
          W(218,69,"Δx = "+fmt(gain(now))+" m",ink,17);
        }
      }
    };
  });

  kit.field("table-hanger","かごが着地した後の滑走",v=>{
    // The rough strip exerts 10 N, exactly the hanging weight. Before
    // release on-strip motion is uniform. Afterwards friction brakes.
    const [h,speed]=[[.9,2],[.6,2],[1.2,1.41]][v];
    const X=x=>47+178*x;
    // Split at both strip edges and at release. Interpolate in time
    // within each half using the actual constant acceleration on each span.
    const motion=(x,y,f)=>{
      const pieces=[];
      let s=0,u=0,t=0;
      const span=(z,a)=>{
        if(z<=s)return;
        const w=sqrt(max(0,u*u+2*a*(z-s))),dt=2*(z-s)/(w+u);
        pieces.push({s,u,a,t,dt});
        t+=dt;s=z;u=w;
      };
      const valid=x<y;
      if(valid){span(min(h,x),10/3);span(min(h,y),0);}
      span(h,10/3);
      const release=t;
      if(valid&&y>h){
        span(x,0);
        span(min(y,max(x,h)+u*u/10),-5);
      }
      if(u>1e-6)span(1.8,0);
      const now=f<.5?2*f*release:release+(2*f-1)*(t-release);
      const seg=pieces.find(z=>now<=z.t+z.dt+1e-8)||pieces.at(-1);
      const dt=max(0,min(now-seg.t,seg.dt));
      return seg.s+seg.u*dt+.5*seg.a*dt*dt;
    };
    const test=(x,y)=>{
      if(y<=x)return null;
      const free=h-max(0,min(h,y)-x),u=sqrt(20*free/3);
      const stop=max(h,x)+u*u/10;
      return {u,stop};
    };
    return {
      prompt:"机上で静止した 2 kg の台車を 1 kg のつりかごが引きます。かごが "+h+" m 落ちて着地し、外れるときの車速を "+speed+"±0.01 m/s にしてください。テープ上だけで 10 N の抵抗が働きます。テープの端で台車を止めてください。滑車は理想的で g＝10 m/s² です。",
      hint:"かごが空中にある間、テープの抵抗はかごの重力を打ち消します。かごが着地すると台車だけが滑ります。減速はいつ始まりますか？",
      why:"着地時に台車の速度は急変しませんが、運動する物体の総質量は変わります。テープの始点を遅らせると、着地時の速さは必ず増えますか？",
      axes:[{label:"テープ始点（m）",choices:range(15,.1,.1),rail:true,start:3},{label:"テープ終点（m）",choices:range(17,.2,.1),rail:true,start:6}],
      gesture:"机の上を左から右へなぞり、押した所から離した所までテープを貼ってください。",action:"かごを離す",
      aim(x,y,z,g){
        const i=tick((from(g,x,y)[0]-47)/17.8-1,14);
        return fresh(g)?[0,i]:[[0,i],[1,tick((x-47)/17.8-2,16)]];
      },
      judge([x,y]){
        const q=test(x,y);
        if(!q)return [false,"終点は始点の右側です。左から右に貼ってください。"];
        const ok=abs(q.u-speed)<=.01000001&&close(q.stop,y);
        return [ok,"かごが着地したときの車速は "+fmt(q.u)+" m/s。"+(ok?"台車がテープの端で止まりました。":abs(q.u-speed)>.01000001?"着地までにテープ上を走る距離を変えてください。":q.stop>y?"テープを離れるときも台車は滑っています。":"テープの端の手前で止まりました。")];
      },
      motion:{ms:3500,labels:["かごが台車を引く","かごが着地して外れる","停止位置を確認"]},
      draw({C,L,R,W,A,bg,ink,mint,gold,steel,red,dim,blue},[x,y],tested,phase=1){
        R(20,79,372,14,steel,dim,3);C(406,69,13,steel,ink,2);
        const d=tested?motion(x,y,phase):0,cart=X(d),drop=44*min(h,d);
        if(!tested||phase<=.5){L(cart,56,406,56,ink,2);L(419,69,419,86+drop,ink,2);}
        R(402,86+drop,34,23,gold,ink,4);
        R(cart-24,42,48,25,blue,ink,5);for(const s of [-15,15])C(cart+s,73,6,bg,ink,2);
        L(393,109+h*44,450,109+h*44,gold,3);
        for(let i=0;i<=18;i++)L(X(.1*i),94,X(.1*i),i%5?101:108,dim,1.5);
        L(X(h),45,X(h),120,gold,2,"3 4");W(X(h),28,h+" m",gold,17);
        const q=test(x,y);
        if(q)R(X(x),76,X(y)-X(x),13,mint,ink,1);
        for(const z of [x,y])C(X(z),82,6,q?mint:red,bg,2);
        W(177,167,x+" m   →   "+y+" m",q?mint:red,17);
        if(tested&&q&&phase>=.5){
          if(phase===1&&q.stop<=y+1e-8)C(X(q.stop),64,6,ink);
          else if(phase===1)A(X(y),65,X(y)+20,65,red,3);
          W(379,28,"切離時 "+fmt(q.u)+" m/s",ink,17);
        }
      }
    };
  });

  kit.field("wall-friction","斜めの支柱の 2 つの止め輪",v=>{
    const [w,m]=[[12,.25],[18,.375],[10,.5]][v];
    const load=f=>({want:w-.6*f,limit:.8*f*m});
    const pin=(f,o)=>[335-2.88*f+.6*o,38+2.16*f+.8*o];
    return {
      prompt:"小物体を質点とみなします。斜めの棒で重さ "+w+" N の小片を鉛直な壁に押しつけます。押す力の水平成分は 0.8F、上向き成分は 0.6F、μₛ＝"+m+"。静止できる最小と最大の力を求め、2 つの止め輪を設定してください。",
      hint:"押す力が小さいと摩擦力は上向きで、さらに強く押すと逆向きになります。両方の限界でそのときの垂直抗力を使います。",
      why:"強く押すと上に滑ることもあります。棒が水平に近づくと、どんな条件で押す力の上限がなくなりますか？",
      axes:["最小の力（N）","最大の力（N）"].map((label,i)=>({label,choices:range(12,5,5),rail:true,start:i?8:0})),
      gesture:"斜めの棒に沿って輪を動かしてください。上側の緑の輪が下限、下側の金色の輪が上限です。",action:"支持を試す",
      aim(x,y,z,g){
        const [u,h]=from(g,x,y);
        return [.6*(u-335)+.8*(h-38)>0?1:0,tick(((335-x)*.8+(y-38)*.6)/18-1,11)];
      },
      judge([a,b]){
        const low=load(a),high=load(b),i=close(low.want,low.limit),ok=i&&close(high.want,-high.limit);
        const {want,limit}=i?high:low;
        return [ok,(i?"上限":"下限")+"で必要な摩擦力は "+fmt(abs(want))+" N、最大 "+fmt(limit)+" N。"+(ok?"両方の輪が下向きと上向きに滑り出す境界に合いました。":i?"上限では下向きの摩擦力が最大になります。":"まず上向きの摩擦力が最大になる位置を探してください。")];
      },
      motion:{ms:2850,labels:["ゼロから力を増やす","下限の摩擦を確認","上限の摩擦を確認"]},
      draw({C,L,P,R,W,A,mint,blue,gold,steel,bg,ink,dim},[a,b],tested,phase=1){
        R(379,15,19,169,steel,dim,3);R(335,18,44,40,blue,ink,5);
        L(335,38,162.2,167.6,steel,16);
        for(const k of range(12,5,5))L(...pin(k,-5),...pin(k,5),dim,2);
        for(const [f,c,o] of [[a,mint,-10],[b,gold,10]]){
          const [x,y]=pin(f,o);
          C(x,y,8,c,bg,2);
          if(tested){
            const z=o<0?421:449;
            if(o<0||phase>=.5){
              const effort=o<0?a*min(1,2*phase):a+(b-a)*(2*phase-1);
              const {want,limit}=load(effort);
              L(z,100-2.8*limit,z,100+2.8*limit,steel,10);
              for(const s of [-1,1])L(z-8,100+s*2.8*limit,z+8,100+s*2.8*limit,dim,2);
              L(z-6,100,z+6,100,ink,2);
              if(abs(want)>.01)A(z,100,z,100-2.8*want,c,3);
              C(...pin(effort,0),4,c,ink);
            }
          }
        }
        W(92,42,a+" N",mint,17);W(92,76,b+" N",gold,17);
        A(324,46,343,32,ink,3);A(358,63,358,105,gold,3);
        W(336,137,w+" N",gold,17);
      }
    };
  });

  kit.field("truss-bridge","橋の弦材を 3 か所で補強",v=>{
    const cases=[[[2,4],[4,6]],[[2,6],[4,6]],[[2,4],[2,6]]][v];
    const force=([a,b],x)=>{
      const left=4*(16-a-b)/8;
      return (left*x-4*max(x-a,0)-4*max(x-b,0))/2;
    };
    const sections=[2,4,6],peaks=sections.map(x=>max(...cases.map(q=>force(q,x))));
    const stock=[7,6,6][v],X=x=>49+x*47.5;
    return {
      prompt:"単純支持トラスの支間は 8 m、高さは 2 m。4 kN の車 2 台が図の 2 通りの位置に止まります。2、4、6 m 地点の上弦材はそれぞれ両側の合計で 3 kN に耐えます。"+stock+" 個の補強環を配分し、どちらの配置でも過負荷を防いでください。1 個で 1 kN 増強できます。",
      hint:"橋全体のモーメントのつり合いから左の支点反力を求めます。断面の曲げモーメントは反力と位置の積から、左側の各車の重さと断面までの距離の積を引いた値です。弦材の軸力はこの値を橋の高さで割ります。",
      why:"各部分に最も厳しい荷重位置は同じとは限りません。どちらかの写真だけで補強すると、どこを見落としやすいでしょうか？",
      axes:sections.map(x=>({label:x+" m",choices:[0,1,2,3]})),
      gesture:"上弦材の 3 つの継ぎ目を押して環を追加します。最大数でもう一度押すと外せます。",action:"試運転",
      aim(x,y,a,g){
        const [u,h]=from(g,x,y),i=tick((u-144)/95,2);
        if(fresh(g))return [i,(a[i]+1)%4];
        if(abs(y-h)<12)return null;
        return [i,tick((g?.values||a)[i]+(h-y)/25,3)];
      },
      judge(a){
        const left=stock-a.reduce((s,n)=>s+n,0),bad=peaks.findIndex((p,i)=>p>3+a[i]);
        if(left<0)return [false,"環の超過数は "+(-left)+" 個。各継ぎ目で必要な最大の軸力を確認してください。"];
        const ok=bad<0;
        return [ok,"3 か所で必要な耐力は順に "+peaks.join("、")+" kN。"+(ok?"どちらの配置でも支えられます。":sections[bad]+" m 地点にはさらに補強が必要です。")];
      },
      motion:{ms:3300,labels:["最初の配置で停止","次の配置に移す","各部の最大軸力を比較"]},
      draw({L,R,C,P,W,A,ink,steel,dim,gold,mint,blue,bg,red},a,tested,phase=1){
        const f=min(1,2*phase),positions=cases[0].map((x,i)=>x+f*(cases[1][i]-x));
        L(49,105,429,105,dim,6);L(144,50,334,50,dim,6);
        L(30,50,30,105,dim,1.5);L(24,50,36,50,dim);L(24,105,36,105,dim);
        W(59,68,"2 m",dim,17);
        for(const x of [49,429])P([[x,105],[x-16,124],[x+16,124]],ink,1.5,steel,true);
        for(const [i,z] of sections.entries()){
          const x=X(z);L(x,50,x,105,steel,3);L(x,50,x-95,105,dim,3);L(x,50,x+95,105,dim,3);
          C(x,50,11,steel,ink,2);
          for(let j=0;j<a[i];j++)R(x-16+12*j,38,8,24,gold,ink,2);
          const envelope=phase>=.85,pressure=envelope?peaks[i]:force(positions,z);
          const color=pressure>3+a[i]+1e-9?red:envelope?gold:f===1?blue:mint;
          W(x,21,tested?fmt(pressure)+" kN":z+" m",tested?color:ink,17);
        }
        if(tested)for(const [i,axles] of (phase>=.85?cases:[positions]).entries()){
          const c=phase>=.85?i?blue:mint:f===1?blue:mint;
          for(const p of axles){
            const x=X(p)+(phase>=.85?(i?6:-6):0);
            A(x,70,x,101,c,3);
          }
        }
        for(const [i,loads]of cases.entries()){
          const y=141+34*i,c=i?blue:mint;L(49,y,429,y,steel,2);
          for(let j=0;j<=8;j++)C(X(j),y,2,dim);
          W(26,y,i+1,c,17);
          for(const z of loads){
            const x=X(z);R(x-20,y-11,40,22,c,ink,3);W(x,y,z,bg,17);
          }
        }
      }
    };
  });

  kit.field("rocket-equation","探査船の受け渡し記録",v=>{
    const [sign,end,delta]=[[1,11,.620],[-1,3,1.597],[1,9,.924]][v];
    const load=sign>0?"受け取り":"引き渡し";
    const log=(a,b)=>{
      const mid=10-a+sign*b;
      return {mid,final:mid-1,dv:2*Math.log(10/(10-a))+2*Math.log(mid/(mid-1))};
    };
    return {
      prompt:"外力のない空間で初期質量 10 kg の探査船が同方向に 2 回加速します。相対排気速度は 2 km/s。途中で相対速度ゼロの試料を"+load+"ます。2 回目の燃料は 1 kg。記録を補ってください。最終質量は "+end+" kg、速度増分の合計は "+delta.toFixed(3)+"±0.001 km/s。",
      hint:"まず最終質量から 2 回目の燃料消費前の質量を逆算します。各速度増分＝相対排気速度 × ln(その回の初期質量／最終質量)。受け渡し自体では速度は変わりません。",
      why:"受け渡しで変わるのは次の加速時の質量です。同じ試料の受け渡しを 2 回の加速後に延ばすと、最終質量と速度増分はそれぞれどうなりますか？",
      axes:[{label:"最初の燃料（kg）",choices:[1,2,3,4]},{label:"試料（kg）",choices:[1,2,3,4]}],
      gesture:"左の列で最初に使った燃料、右の列で受け渡す試料をなぞってください。",action:"照合",
      aim(x,y,z,g){return [from(g,x,y)[0]<240?0:1,tick((145-y)/33,3)];},
      judge([a,b]){
        const {final,dv}=log(a,b),ok=final===end&&abs(dv-delta)<=.00100001;
        return [ok,"最終質量は "+final+" kg、速度増分の合計は "+dv.toFixed(4)+" km/s。"+(ok?"両方の記録と一致しました。":final!==end?"まず質量の増減を確認してください。":"最終質量が決まると 2 回目の速度増分も確定します。最初の速度増分に注目してください。")];
      },
      motion:{ms:3400,labels:["初期質量を確認","受け渡しで速度は不変","速度増分を合計"]},
      draw({L,C,R,W,A,blue,steel,gold,ink,mint,bg,dim},[a,b],tested,phase=1){
        for(const [x,n,c]of [[105,a,gold],[375,b,mint]]){
          R(x-51,29,102,135,bg,dim,6);
          for(let i=0;i<4;i++){
            const y=145-i*33;
            const fraction=!tested?1:x===105?max(0,min(1,2*phase*a-i)):phase>=.5?1:0;
            R(x-45,y-13,90,26,steel,bg,4);
            if(i<n){
              if(fraction>0)R(x-45,y-13,90*fraction,26,c,bg,4);
              W(x,y,(x===105||sign<0?"−1":"+1")+" kg",fraction>.5?bg:ink,17);
            }
          }
        }
        if(!tested||phase<.5)A(211,96,175,96,gold,3);
        if(!tested||phase>=.5)A(sign>0?305:269,96,sign>0?269:305,96,mint,3);
        C(240,96,23,steel,ink,2);C(240,96,9,blue,bg,2);
        if(tested){
          const {mid}=log(a,b),before=10-a*min(1,2*phase);
          const mass=phase<.5?before:mid-(2*phase-1);
          const dv=2*Math.log(10/before)+(phase<.5?0:2*Math.log(mid/mass));
          W(240,35,fmt(mass)+" kg",ink,17);
          W(240,142,dv.toFixed(3),blue,17);W(240,168,"km/s",blue,17);
        }else{W(240,35,"10 kg",ink,17);W(240,152,"−1 kg",ink,17);}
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
      gesture:"山頂を上下に動かして支えのブロックを増減してください。",action:"山頂を撮影",
      aim(x,y,z,g){return [tick((from(g,x,y)[0]-100)/140,2),tick((128-y)/23,4)];},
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
          C(x,y,7,blue,ink,2);
          if(tested&&k.slice(0,i).every(w=>w>0)&&(at>=i+.5||i===stall&&at===stop))W(x,y-18,k[i]<0?"×":k[i]+" J",mint,17);
        }
        P(curve,ink,2.5);L(30,157,450,157,dim,2);
        for(const [i,d]of [p,q].entries())W(170+140*i,178,(d?"−":"")+d+" J",tested&&at<i+1?dim:gold,17);
        if(tested){
          const i=Math.floor(at),height=h[i]*(1-cos(2*PI*(at-i)))/2;
          const x=30+140*at,y=Y(height);
          L(x,y,x,150,mint,1.5,"4 4");C(x,y,6,gold,bg,2);
        }
        W(50,177,"× "+(h[0]+h[1]+h[2]),blue,17);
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
        R(310,t-35,56,28,steel,ink,3);W(338,t-21,"120 N",ink,17);
        const target=41+4.6*d;
        L(126,41,126,target,mint,2);L(116,41,136,41,mint,2);L(60,target,136,target,mint,2,"4 3");
        C(126,target,6,mint,ink,1.5);
        W(174,(target+41)/2,d+" cm",mint,17);
        C(338+r,t,8,gold,ink,2);C(338-r,t,8,gold,ink,2);
        W(338,24,a+" cm²",gold,17);
        if(tested){
          const pull=min(f,cap)*min(1,phase/.3);
          const output=eta*pull*a/2;
          if(output>0)A(435,133,435,133-.66*output,gold,3);
          L(422,53.8,447,53.8,ink,2);
          W(204,141,fmt(pull)+" N",canLift?ink:gold,17);
          W(338,162,fmt(h*travel)+" cm",bg,17);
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
        W(382,72,angle+"°",gold,17);W(382,108,u+" m/s",gold,17);W(67,173,h+" m",blue,17);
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
            W(382,151,fmt(speed)+" m/s",mint,17);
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
        W(113,177,r+" m",gold,17);W(344,163,h+" m",mint,17);
      }
    };
  });

})(window.ProbeLab);
