/* Transfer stations for oscillations, fluids, thermal physics, waves and light. */
(function(kit){
  "use strict";
  const F=kit.format,pi=Math.PI,rad=a=>a*pi/180;
  const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
  const pick=(x,n)=>clamp(Math.round(x),0,n-1);
  // Catch the centre of a handle for a precise drop. Outside its core, keep
  // the finger offset so grabbing the edge will not jump a whole tick.
  const travel=(now,down,centre)=>now-down+clamp(down-centre,-3.5,3.5);
  const range=(a,b,d=1)=>Array.from({length:1+Math.round((b-a)/d)},(_,i)=>+(a+d*i).toFixed(6));
  const line=(n,fn)=>Array.from({length:n+1},(_,j)=>fn(j/n));

  kit.field("spring","貨物台車の帰着時刻",v=>{
    const [empty,loaded,minimum,goal]=[[2,4,4,2],[1.5,2.5,3,3],[2,6,4,4]][v];
    const time=(ratio,n)=>Math.sqrt((empty+n*(loaded-empty)/2)/ratio);
    return {
      prompt:"ばね 1 本の台車で、空荷と 2 kg 積載時の T² はそれぞれ "+empty+"、"+loaded+" s²。軽い同形のばねを使い、1 箱 1 kg の荷物を最低 "+minimum+" 箱積んで、摩擦のない振動の周期を次の値に合わせてください。目標は "+goal+" s。",
      hint:"荷物が 1 箱増えると、ばね 1 本で T² はどれだけ増えますか。2 本を並列につなぐと、同じ伸びで引く力は何倍になりますか。",
      why:"T²＝4π²m/k。同じばね 2 本を並列にすると k は 2 倍、直列では半分です。1 箱の質量が 2 倍になっても間に合うのはどの接続ですか。",
      axes:[{label:"ばねの接続",choices:[[.5,"直列"],[1,"1 本"],[2,"並列"]],start:v===2?2:1},
        {label:"積載箱数",choices:range(0,12),rail:true}],
      gesture:"左のレールで接続を選び、右の下段から数えて最後の箱を押します。パレットを押すと空荷に戻ります。",
      action:"台車を放す",
      aim(x,y,values,g){
        if(g.x<291)return x<=290&&y>7&&y<163?[0,pick((y-33)/51,3)]:null;
        if(y>=155)return [1,0];
        return [1,1+3*pick((139-y)/36,4)+pick((x-325)/54,3)];
      },
      judge([k,n]){
        const T=time(k,n),ok=Math.abs(T-goal)<1e-8;
        return [ok&&n>=minimum,"T = "+F(T)+" s。"+(n<minimum?"荷物が足りません。必要な箱数を運べる接続を考えてください。":ok?"積載量と帰着時刻の両方を満たしました。":T>goal?"到着が遅れました。復元力を強めるか、荷物を減らしてください。":"早く着きました。荷物を増やすか、ばね全体を軟らかくしてください。")];
      },
      motion:{ms:3150,labels:["台車を放す","反対の端へ","戻って周期を読む"]},
      draw({L,R,C,S,W,steel,dim,bg,ink,gold,blue,mint},[k,n],tested,replay=1){
        for(const [i,ratio] of [.5,1,2].entries()){
          const y=33+51*i,c=k===ratio?mint:dim;
          const dx=tested&&k===ratio?24*(Math.cos(2*pi*replay)-1):0;
          R(13,y-22,259,46,bg,k===ratio?mint:steel,7);
          L(24,y-16,24,y+15,c,5);L(24,y+16,258,y+16,dim,2);
          if(!i){
            S(24,y,109+dx/2,y,6,5,c);C(109+dx/2,y,4,blue);S(109+dx/2,y,196+dx,y,6,5,c);
          }else if(i===1)S(24,y,196+dx,y,9,7,c);
          else for(const d of [-7,7])S(24,y+d,196+dx,y+d,9,4,c);
          R(196+dx,y-12,50,20,steel,c);
          for(const a of [206,236])C(a+dx,y+12,4,bg,c);
          if(k===ratio)W(221+dx,y-3,n,gold,17);
        }
        for(let j=0;j<12;j++){
          const x=325+54*(j%3),y=139-36*Math.floor(j/3),on=j<n;
          R(x-24,y-16,48,32,on?gold:steel,on?ink:dim,3);
          W(x,y,j+1,on?bg:ink,17);
        }
        R(290,157,177,12,blue);
        W(377,183,n+" kg",gold,18);
        W(143,181,(tested&&replay<1?"t = ":"T = ")+(tested?F(time(k,n)*replay):"?")+" s",mint,18);
      }
    };
  });

  kit.field("pendulum-measure-g","別の惑星で光ゲートを設置",v=>{
    const [length,first,last,at,bt]=[[1,6.4,14.4,1,2],[1.8,9.2,21.2,.5,1.5],[1.6,12.5,28.5,1,3]][v];
    const T=(last-first)/4,gravity=40*length/T**2,t=h=>Math.sqrt(2*h/gravity);
    const y=h=>18+7.5*h;
    return {
      prompt:"小振幅の振り子の長さは "+length+" m。3 周期と 7 周期の表示は "+first+"、"+last+" s で、同じゼロ点のずれを含みます。π²＝10 とします。静かに放した球が "+at+"、"+bt+" s に順に A、B を通るようにしてください。",
      hint:"計測時間の差を取るとゼロ点のずれが消えます。T²＝4π²L/g で g を求め、落下距離 h＝gt²/2 を使います。",
      why:"時間差はちょうど 4 周期分です。同じ重力が自由落下の加速度を決めます。球に下向きの初速があれば、どちらのゲートをより遠くに移しますか。",
      axes:[{label:"A の落下距離（m）",choices:range(1,22),rail:true,start:6},
        {label:"B の落下距離（m）",choices:range(1,22),rail:true,start:13}],
      gesture:"塔の左で青の A、右で金色の B を動かします。落下距離は塔の上端から測ります。",
      action:"落下を計時",
      aim(x,h,values,g){
        return g.x<218?null:[g.x<347?0:1,pick((h-y(1))/7.5,22)];
      },
      judge([a,b]){
        const pass=h=>F(t(h))+" s",okA=Math.abs(t(a)-at)<1e-7,okB=Math.abs(t(b)-bt)<1e-7;
        return [okA&&okB,"A "+pass(a)+" · B "+pass(b)+"。"+(okA&&okB?"両ゲートを定刻に通過しました。g = "+F(gravity)+" m/s²。":a>=b?"球はまず A を通ります。":!okA?"まず A を修正してください。落下距離は時間の 2 乗に比例します。":"A は定刻です。落下距離の比と時間の比を比較してください。")];
      },
      motion:{ms:2900,labels:["振り子と球を放す","落下距離と時間を比較","両方の通過を記録"]},
      draw({L,C,R,W,P,gold,blue,ink,dim,steel,mint,bg},[a,b],tested,replay=1){
        L(27,18,180,18,steel,6);
        const len=42*length,elapsed=tested?t(Math.max(a,b))*replay:0;
        const angle=.18*Math.cos(2*pi*elapsed/T),drop=gravity*elapsed**2/2;
        P(line(32,t=>[102+len*Math.sin(.8*t-.4),18+len*Math.cos(.8*t-.4)]),dim,1);
        L(102,18,102,18+len,dim,1,true);
        L(102,18,102+len*Math.sin(angle),18+len*Math.cos(angle),ink,2);
        C(102+len*Math.sin(angle),18+len*Math.cos(angle),8,gold);C(102,18,4,mint);
        W(104,116,"L = "+length+" m",ink,17);
        W(104,145,"N = 3  ·  "+first+" s",mint,18);W(104,174,"N = 7  ·  "+last+" s",mint,18);
        R(308,14,78,174,bg,steel);
        for(let j=0;j<=22;j++)L(311,y(j),j%2?316:322,y(j),dim,1);
        L(347,18,347,185,dim,1.5,true);
        for(const [i,h] of [a,b].entries()){
          const left=i?348:282,c=i?gold:blue,cy=y(h);
          R(left,cy-8,64,16,steel,c);C(left+(i?7:57),cy,4,c);
          W(i?439:255,cy,(i?"B ":"A ")+h,c,17);
          if(tested&&drop>=h-1e-8)C(347,cy,5,c,bg);
        }
        if(tested)L(347,18,347,y(drop),mint,2);
        C(347,y(drop),8,ink,bg);
        if(tested)W(185,49,F(elapsed)+" s",mint,17);
      }
    };
  });

  kit.field("spring-scale-buoyancy","液面下の境界を探す",v=>{
    const [top,bottom,boundary]=[[.8,1.2,14],[.9,1.3,18],[.7,1.1,22]][v];
    const force=(h,H,d)=>6-.1*(top*Math.min(h,H)+d*Math.max(0,h-H));
    const sample=h=>force(h,boundary,bottom);
    const densities=range(1,1.4,.1);
    const y=h=>30+4.25*h;
    return {
      prompt:"重さ 6 N、断面積 10 cm² の柱をつり、2 層の液体に浸します。表は浸した深さ h（cm）と張力 F（N）です。g＝10 m/s² とし、深さ 10～25 cm にある境界と下層の密度を求めてください。",
      hint:"25～35 cm で増える排液量はすべて下層の分です。張力差から下層の密度を、10 cm の値から上層の密度を求めます。",
      why:"1 cm 深く浸すと、さらに 10 mL の液体が押しのけられます。境界で浮力の増え方が変わります。上ほど太い柱にも同じ計算を使えますか。",
      axes:[{label:"境界の深さ（cm）",choices:range(11,24),rail:true,start:4},
        {label:"下層の密度（g/mL）",choices:densities.map(n=>[n,n.toFixed(1)])}],
      gesture:"水槽の境界を上下に動かし、下段の試料を選びます。測定後に表と実測値を比較してください。",
      action:"順に浸す",
      aim(x,h,values,g){
        if(g.x<177)return [0,pick((h-y(11))/4.25,14)];
        return h<126?null:[1,pick((x-207)/58,5)];
      },
      judge([H,d]){
        const f25=force(25,H,d),f35=force(35,H,d),ok=Math.abs(f25-sample(25))+Math.abs(f35-sample(35))<1e-8;
        return [ok,"F₂₅ = "+F(f25)+" N、F₃₅ = "+F(f35)+" N。"+(ok?"2 点の張力も減少量も一致しました。":d!==bottom?"最後の 10 cm の張力変化が違います。先に下層の液体を替えてください。":f25>sample(25)?"浮力が小さすぎます。柱が下層に入る体積を増やしてください。":"浮力が大きすぎます。柱が下層に入る体積を減らしてください。")];
      },
      motion:{ms:3300,mid:0.71,labels:["柱の底が液面に接する","下の液体に入る","区間ごとの張力を比較"]},
      draw({L,C,R,W,P,S,bg,dim,blue,mint,ink,steel,gold},[H,d],tested,replay=1){
        R(25,30,135,y(H)-30,"#204b68","none",0);
        R(25,y(H),135,186-y(H),"#165356","none",0);
        P([[25,19],[25,186],[160,186],[160,19]],dim,3);L(25,30,160,30,blue,2);
        for(let j=0;j<=35;j++)L(25,y(j),j%5?31:38,y(j),ink,1);
        const depth=tested?35*replay:35,top=y(depth)-151.75;
        if(top>10)S(75,4,75,top,4,4,dim);
        const visible=Math.max(4,top);
        R(65,visible,20,y(depth)-visible,steel,ink);
        if(top<4)for(const yy of [9,15])L(62,yy+2,88,yy-2,bg,3);
        for(let j=1;j<7;j++){
          const mark=top+j*21.25;
          if(mark>17)L(66,mark,84,mark,dim,1);
        }
        for(const h of [10,25,35])L(40,y(h),58,y(h),depth>=h-1e-8?blue:dim,2);
        if(tested)L(60,y(depth),90,y(depth),mint,3);
        L(26,y(H),160,y(H),gold,3);C(146,y(H),7,gold);
        W(118,y(H)-14,H+" cm",gold,17);
        for(const [i,h] of ["h",0,10,25,35].entries()){
          const x=201+57*i;
          W(x,23,h,ink,17);
          W(x,55,i?F(sample(h)):"F",blue,17);
          if(tested&&(!i||depth+1e-6>=h))W(x,88,i?F(force(h,H,d)):"F′",mint,17);
        }
        L(179,39,459,39,dim,1);W(247,114,d.toFixed(1)+" g/mL",mint,17);
        if(tested)W(389,114,"F′ "+F(force(depth,H,d))+" N",ink,17);
        for(const [i,val] of densities.entries()){
          const x=207+58*i;
          R(x-9,131,18,16,steel,dim);
          R(x-24,144,48,40,val===d?mint:steel,val===d?ink:dim,7);
          W(x,165,val.toFixed(1),val===d?bg:ink,18);
        }
      }
    };
  });

  kit.field("heat","2 槽で共有するヒーター",v=>{
    const [pa,pb,power,initialA,initialB,target]=[[2,1,100,31,33,37],[1,2,50,27,26,30],[4,2,200,20,36,48]][v];
    const temps=(change,off)=>[initialA+pa*power*Math.min(change,off)/200,initialB+pb*power*Math.max(0,off-change)/200];
    const xy=(s,r)=>[112+r*Math.sin(rad(12.5*s-150)),100-r*Math.cos(rad(12.5*s-150))];
    return {
      prompt:"A、B は 200 J ずつ吸収すると、それぞれ "+pa+"、"+pb+"°C 上昇します。初めは "+initialA+"、"+initialB+"°C。出力 "+power+" W で A、B の順に加熱します。切り替えと停止時刻を調節してください。両槽の目標は "+target+"°C。放熱は無視します。",
      hint:"200 J 当たりの温度上昇を 1 秒当たりに換算します。B の加熱時間は 2 つの時刻の差です。",
      why:"ヒーターが毎秒与える熱量は同じなので、熱容量が大きい槽ほどゆっくり温まります。両槽が目標より 1 度低ければ、それぞれあと何秒必要ですか。",
      axes:[{label:"B に切り替え（s）",choices:range(1,21),rail:true,start:4},
        {label:"通電停止時刻（s）",choices:range(2,24),rail:true,start:10}],
      gesture:"内側の青い針で切り替え、外側の金色の針で停止を設定します。どちらも電源を入れた時点から計ります。",
      action:"通電する",
      aim(x,y,values,g){
        const r=Math.hypot(g.x-112,g.y-100);
        if(r<26||r>102)return null;
        const s=(Math.atan2(x-112,100-y)*180/pi+150)/12.5;
        return r<68?[0,pick(s-1,21)]:[1,pick(s-2,23)];
      },
      judge([change,off]){
        const [a,b]=temps(change,off),ok=a===target&&b===target;
        return [ok,"A "+F(a)+"°C、B "+F(b)+"°C。"+(ok?"両槽が目標に達しました。B の加熱時間は "+(off-change)+" s。":off<=change?"切り替え以前に電源が切れたため、B は温まっていません。":a!==target?"先に切り替え時刻で A を調節してください。":"切り替え時刻を保ち、B の通電時間だけを変えてください。")];
      },
      motion:{ms:3300,labels:["A 槽に接続","通電時間を追う","電源を切り温度を確認"]},
      draw({L,C,W,R,P,dim,gold,steel,bg,ink,blue,mint,red},[change,off],tested,replay=1){
        C(112,100,92,steel,dim);C(112,100,86,bg);C(112,100,62,"none",steel,2);
        for(let j=0;j<=24;j++)L(...xy(j,84),...xy(j,j%4?79:73),dim,2);
        for(const [i,s] of [off,change].entries()){
          const r=i?50:76,c=i?blue:gold;
          P(line(48,u=>xy(s*u,r)),c,3);
          L(112,100,...xy(s,r),c,2);C(...xy(s,r),7,c,ink);
        }
        const elapsed=tested?off*replay:0;
        if(tested){
          L(112,100,...xy(elapsed,85),mint,3);C(...xy(elapsed,85),6,mint,bg);
        }
        R(87,126,50,50,bg,"none",5);
        C(112,100,5,ink);W(112,137,change+" s",blue,17);W(112,164,off+" s",gold,17);
        const values=tested?temps(change,elapsed):[initialA,initialB];
        for(const [i,t] of values.entries()){
          const x=273+133*i,c=i?gold:blue;
          W(x,21,i?"B":"A",c,19);
          R(x-46,40,92,99,bg,dim,9);
          R(x-41,67,82,66,steel,"none",0);
          L(x-41,67,x+41,67,c,2);
          if(tested&&replay<1&&i===Number(elapsed>=change)){
            P(line(40,u=>[x-31+62*u,128-4*Math.sin(8*pi*u)**2]),gold,3);
            L(x-40,62,x-40,128,gold,3);L(x-40,128,x-31,128,gold,3);
          }
          const stop=clamp(t,0,130);
          R(x-6,46,12,74,bg,dim);
          L(x,115,x,115-stop/2,tested&&t===target?mint:red,6);C(x,115,8,red,dim);
          W(x,160,F(t)+"°C",ink,18);
          W(x,183,Number((i?Math.max(0,elapsed-change):Math.min(change,elapsed)).toFixed(2))+" s",c,17);
        }
      }
    };
  });

  kit.field("hydrostatic-pressure","湖に沈んだ発信機を追跡",v=>{
    const [slope,offset,rangeM,depth]=[[10,3,15,12],[11,-2,13,5],[9,7,10,6]][v];
    const read=h=>slope*h+offset;
    const x=m=>199+15*m,y=h=>27+9.5*h;
    return {
      prompt:"圧力計のゼロ点のずれは一定です。深さ 2、6 m の表示は "+read(2)+"、"+read(6)+" kPa。発信機の最終報告は "+read(depth)+" kPa で、水面のブイから直線で "+rangeM+" m。湖水の密度は一定です。右の断面で発信機の位置を指定してください。",
      hint:"圧力差から 1 m 当たりの増加量を求めます。深さと水平距離が直角を挟む 2 辺なら、直線距離はどの辺ですか。",
      why:"深さが静水圧を決め、斜距離が水平位置を絞ります。深さと斜距離だけで、ブイのどちら側か不明でも位置は一つに決まりますか。",
      axes:[{label:"右へ（m）",choices:range(0,16),rail:true,start:6},
        {label:"下へ（m）",choices:range(0,16),rail:true,start:7}],
      gesture:"湖の断面で発信機を動かします。縦横とも 1 目盛り 1 m で、縮尺は異なります。",
      action:"位置を測る",
      aim(a,b,values,g){
        return g.x<175?null:[[0,pick((a-x(0))/15,17)],[1,pick((b-y(0))/9.5,17)]];
      },
      judge([u,h]){
        const r=Math.hypot(u,h),ok=h===depth&&r===rangeM;
        return [ok,"圧力計 "+read(h)+" kPa、斜距離 "+F(r)+" m。"+(ok?"深さも斜距離も一致しました。":h!==depth?"まず圧力差を基に上下に動かしてください。水平方向では圧力は変わりません。":"深さは合っています。深さを保ち、ブイからの水平距離を調節してください。")];
      },
      motion:{ms:2700,labels:["ブイから発信","標識で水圧を記録","信号から斜距離を確認"]},
      draw({L,C,R,P,W,dim,mint,blue,gold,ink,bg,steel},[u,h],tested,replay=1){
        R(186,27,268,160,"#103553",dim,0);
        for(let j=0;j<=16;j++){
          L(x(j),27,x(j),179,j%4?steel:dim,1,true);
          L(199,y(j),439,y(j),j%4?steel:dim,1,true);
        }
        L(186,27,454,27,blue,3);
        L(199,27,x(u),y(h),gold,2,true);
        P([[187,19],[211,19],[206,27],[192,27]],gold,2,gold,true);L(199,5,199,19,gold,3);
        C(x(u),y(h),8,gold,ink);
        if(tested){
          const path=1-Math.abs(2*replay-1),cx=x(u*path),cy=y(h*path);
          if(replay>=.5){
            for(const r of [11,15])C(x(u),y(h),r,"none",mint,1.5);
            L(x(u),y(h),cx,cy,mint,3);
          }else L(199,27,cx,cy,blue,3);
          C(cx,cy,5,ink,bg);
        }
        W(85,29,"→ "+u+" m",gold,18);W(85,60,"↓ "+h+" m",blue,18);
        R(13,91,150,87,bg,steel);
        W(88,115,(tested&&replay>=.5?read(h):"?")+" kPa",blue,18);
        W(88,151,(tested&&replay===1?F(Math.hypot(u,h)):"?")+" m",mint,18);
      }
    };
  });

  kit.field("atmospheric-pressure","2 個の吸盤を同時に外す",v=>{
    const [l,r,ambient,load]=[[12,8,100,90],[5,15,95,130],[13,7,80,60]][v];
    const forces=(x,p)=>[{cap:(ambient-p)*l/10,demand:(100-x)*load/100},{cap:(ambient-p)*r/10,demand:x*load/100}];
    const stem=p=>16+36*p/ambient;
    return {
      prompt:"水平で軽い板に 100 cm 間隔で付いた吸盤の面積は、左右それぞれ "+l+"、"+r+" cm²。内圧は共通で、外圧は "+ambient+" kPa。重さ "+load+" N のおもりを動かし、両方の吸盤が同時に限界に達するように内圧を調節してください。",
      hint:"1 cm² に 1 kPa が作用すると 0.1 N です。まず吸引力の合計を重さに合わせ、左の吸盤を軸にモーメントを比べます。",
      why:"吸引力の上限は投影面積に比例し、荷重の分担はつるす位置で決まります。左右の面積を交換したら、圧力と位置をどう調節しますか。",
      axes:[{label:"左の吸盤から（cm）",choices:range(0,100,5),rail:true,start:10},
        {label:"共通の内圧（kPa）",choices:range(5,ambient-5,5),rail:true,start:Math.round(ambient/10)-1}],
      gesture:"板に沿っておもりを動かそう。左右の青い取っ手は上に引くと排気、下に押すと吸気。右の圧力計の調整リングでも両側の共通の内圧を変えられます。試したら両端の荷重の矢印が短い横線に届くか見よう。",
      action:"試し吊り",
      aim(x,y,values,g){
        if(g.x>=365&&Math.abs(Math.hypot(g.x-416,g.y-73)-41)<=13){
          // The closed sector at the bottom keeps the two limits apart.
          let a=Math.atan2(73-y,416-x)/pi;
          if(a<-.5)a+=2;
          if(Math.hypot(x-416,y-73)<16||a<-.34||a>1.34)return [1,g.values[1]/5-1];
          return [1,pick((a+.25)*ambient/7.5-1,ambient/5-1)];
        }
        if(g.y<88&&Math.min(Math.abs(g.x-49),Math.abs(g.x-329))<=43){
          // 兩個抽氣口接到同一管路，行程是相對調壓，鬆手後停在當前內壓。
          return [1,pick(g.values[1]/5-1+travel(y,g.y,stem(g.values[1]))/9,ambient/5-1)];
        }
        if(g.y>=88&&g.y<=162&&g.x>=32&&g.x<=346){
          if(g.y>116){
            if(Math.abs(g.x-(49+2.8*g.values[0]))>34)return null;
            return [0,pick(g.values[0]/5+travel(x,g.x,49+2.8*g.values[0])/14,21)];
          }
          return [0,pick((x-49)/14,21)];
        }
        return null;
      },
      judge([x,p]){
        const [a,b]=forces(x,p).map(f=>f.cap-f.demand),ok=!a&&!b;
        return [ok,"吸引力の余裕は左 "+F(a)+" N、右 "+F(b)+" N。"+(ok?"両方が同時に限界に達しました。":a+b===0?"合計は合っています。余裕がある側におもりを寄せてください。":a+b<0?"吸引力が不足しています。圧力差を大きくしてください。":"吸引力に余裕があります。圧力差を小さくしてください。")];
      },
      motion:{ms:3000,labels:["吸着力の上限を記録","モーメントから荷重を配分","残る吸着力を比較"]},
      draw({L,C,P,A,R,W,dim,steel,bg,gold,mint,red,blue,ink},[x,p],tested,replay=1){
        const fraction=tested?replay:1;
        P([[49,62],[49,44],[329,44],[329,62]],blue,4);
        P([[189,44],[189,12],[418,12],[418,30]],blue,3);
        R(16,89,346,12,steel,dim,3);
        for(let j=0;j<=20;j++)L(49+j*14,102,49+j*14,j%5?108:114,dim,1.5);
        for(const [i,f] of forces(x,p).entries()){
          const cx=i?329:49,w=7*Math.sqrt(i?r:l),margin=f.cap-f.demand*fraction;
          const c=!tested||margin>1e-8?blue:margin< -1e-8?red:mint;
          const where=stem(p);
          R(cx-11,29,22,32,steel,dim,3);
          L(cx,where,cx,58,ink,5);
          R(cx-20,where-5,40,10,blue,ink);
          P([[cx-7,58],[cx+7,58],[cx+w,88],[cx-w,88]],c,2,steel,true);
          L(cx-w,87,cx+w,87,c,5);
          W(i?274:110,67,(i?r:l)+" cm²",ink,17);
          if(tested){
            const demand=f.demand*fraction;
            W(i?265:119,28,F(Math.abs(margin)<1e-8?0:margin)+" N",c,17);
            const gx=i?358:20;
            L(gx,115,gx,115+f.cap*.5,dim,5);
            L(gx-8,115+f.cap*.5,gx+8,115+f.cap*.5,mint,3);
            if(demand>0)A(gx,115,gx,115+demand*.5,c,4);
          }
        }
        const a=49+2.8*x;
        C(a,96,7,gold);L(a,103,a,130,gold,3);
        R(a-21,129,42,30,gold,ink);W(a,144,load,bg,17);
        if(tested&&replay<1)W(88,182,"↓ "+F(load*fraction)+" N",gold,17);
        W(189,182,x+" cm",gold,18);
        C(416,73,46,"#1b3345",dim);
        C(416,73,36,bg,steel);
        const at=(u,r)=>[416-r*Math.cos(pi*(1.5*u-.25)),73-r*Math.sin(pi*(1.5*u-.25))];
        for(let n=0;n<=ambient;n+=5)L(...at(n/ambient,n%10?36:32),...at(n/ambient,42),n%10?dim:ink,1.8);
        C(...at(p/ambient,41),5.5,blue,ink);
        A(416,73,...at(p/ambient,28),blue,3);C(416,73,4,ink);
        W(416,132,p+" kPa",blue,17);
        W(416,159,"Δ "+(ambient-p),mint,17);
      }
    };
  });

  kit.field("metal-specific-heat","放熱ディスクを復元する",v=>{
    const [change,Q]=[[40,1968],[60,4185],[30,2394]][v];
    const heat=(n,c)=>5*change*(n*.9+(20-n)*c);
    const pos=(n,r)=>[120+r*Math.sin(n*pi/10),100-r*Math.cos(n*pi/10)];
    return {
      prompt:"円盤は 1 枚 5 g の板 20 枚からなります。アルミ以外の板は銅・鉄・スズのいずれか 1 種類です。円盤が "+change+" K 冷えると "+Q+" J を放出します。アルミ・銅・鉄・スズの比熱は順に 0.90、0.39、0.45、0.23 J/(g·K) です。構成を復元してください。",
      hint:"円盤全体が 1 度冷えるときの放熱量を求めます。母材の板を 1 枚アルミに替えると、1 度あたりの放熱量はどれだけ増えますか。",
      why:"各板の温度変化は等しく、全熱容量は各板の質量と比熱の積を足したものです。各板の質量が不明でも、枚数だけで判断できますか。",
      axes:[{label:"アルミ板の枚数",choices:range(1,19),start:7,rail:true},
        {label:"残りの金属",choices:[[.39,"銅"],[.45,"鉄"],[.23,"スズ"]],start:[1,0,2][v]}],
      gesture:"上端から時計回りに青いアルミ板の範囲を選び、右上の見本をタップして残りの金属を決めます。",
      action:"放熱量を測る",
      aim(x,y,values,g){
        if(g.x>222)return g.y<=92?[1,pick((g.x-266)/79,3)]:null;
        if(Math.hypot(x-120,y-100)<23)return null;
        const count=(Math.atan2(x-120,100-y)*10/pi+20)%20;
        return [0,pick(count-1,19)];
      },
      judge([n,c]){
        const q=heat(n,c),ok=Math.abs(q-Q)<.001;
        return [ok,"放熱量 "+F(q)+" J、円盤の熱容量 "+F(q/change)+" J/K。"+(ok?"合計の放熱量が一致しました。":q<Q?"熱容量を増やす必要があります。アルミ板を 1 枚増やすと超える場合は、ほかの金属を試してください。":"熱容量が大き過ぎます。金属の種類ごとにアルミ板 1 枚と交換したときの差を比べてください。")];
      },
      motion:{ms:3100,labels:["円盤の構成を確認","金属ごとの放熱を追う","放熱量の合計を照合"]},
      draw({P,L,C,R,W,dim,ink,bg,steel,gold,mint,blue},[n,c],tested,replay=1){
        const metals=[.39,.45,.23],swatches=["#cb8856","#98a7bd","#c9b9e8"];
        const index=metals.indexOf(c),material=swatches[index],K=change*(tested?replay:1);
        for(let j=0;j<20;j++){
          const wedge=[...line(5,t=>pos(j+t,89)),...line(5,t=>pos(j+1-t,45))];
          P(wedge,bg,2,j<n?blue:material,true);
          if(tested){
            const d=90+7*replay*(j<n?1:c/.9);
            L(...pos(j+.5,90),...pos(j+.5,d),mint,4);
          }
        }
        L(...pos(0,44),...pos(0,94),ink,3);C(...pos(n,85),6,gold,bg);
        W(120,87,"Al × "+n,blue,18);
        W(120,113,["Cu","Fe","Sn"][index]+" × "+(20-n),ink,17);
        for(const [j,label] of ["Cu","Fe","Sn"].entries()){
          const x=266+j*79;
          R(x-34,24,68,57,index===j?gold:steel,dim,6);
          R(x-28,30,56,45,swatches[j],bg,4);W(x,53,label,bg,19);
        }
        W(345,109,"ΔT = "+(+K.toFixed(1)?"−":"")+(+K.toFixed(1))+" K",ink,18);
        R(241,131,208,14,steel);
        if(tested){
          const w=208*n*.9*K/(18*change);
          R(241,131,w,14,blue,"none",0);
          R(241+w,131,208*(20-n)*c*K/(18*change),14,material,"none",0);
        }
        const mark=241+208*Q/(90*change);
        L(mark,124,mark,151,gold,3);
        W(345,175,"Q = "+(tested?F(heat(n,c)*replay):"?")+" J",mint,18);
      }
    };
  });

  kit.field("doppler","通過時に周波数を切り替える",v=>{
    const [emitted,heard,target]=[[360,400,400],[380,400,600],[400,500,350]][v];
    const knob=(f,r=68)=>[90+r*Math.sin(rad((f-500)*.75)),95-r*Math.cos(rad((f-500)*.75))];
    const output=(speed,f)=>[340*emitted/(340-speed),340*f/(340+speed)];
    return {
      prompt:"スピーカーが道沿いのマイクの前を等速直線運動で通過します。音速は 340 m/s です。正面から接近中に "+emitted+" Hz を発信し、受信した周波数は "+heard+" Hz でした。速さを求め、直線上を遠ざかるときに次の周波数で受信できるように発信周波数を変えてください。 "+target+" Hz。",
      hint:"接近時の受信周波数に (340−v)/340 を掛けると発信周波数です。遠ざかるとき、1 周期で音源が移動すると波長は伸びますか、縮みますか。",
      why:"音源の移動は隣り合う波の山の間隔を変えます。通過後も同じ高さの音を聞くには、発信周波数をどう変えるとよいですか。",
      axes:[{label:"速さ（m/s）",choices:range(0,85,8.5),rail:true,start:3},
        {label:"通過後の発信周波数（Hz）",choices:range(300,700,10),rail:true,start:5}],
      gesture:"車を横に引いて 1 秒間の走行距離を決め、左のダイヤルで通過後の音の高さだけを変えます。通過時の青い発信ピークの変化を見て、接近時の金色と遠ざかるときの緑のピークを比べよう。",
      action:"通過させる",
      aim(x,y,values,g){
        const radius=Math.hypot(g.x-90,g.y-95),angle=(x,y)=>Math.atan2(x-90,95-y)*180/pi;
        if(radius>=34&&radius<=89&&Math.abs(angle(g.x,g.y))<163){
          const a=angle(x,y);
          if(Math.hypot(x-90,y-95)<24||Math.abs(a)>163)return [1,(values[1]-300)/10];
          return [1,pick((a+150)/7.5,41)];
        }
        const u=g.values[0];
        const onRail=g.y>=27&&g.y<=110&&Math.abs(g.x-(220+2.35*u))<36;
        const onCar=g.y>=44&&g.y<=95&&Math.abs(g.x-(325+1.175*u))<33;
        if(!onRail&&!onCar)return null;
        return [0,pick(u/8.5+(x-g.x)/(2.35*8.5),11)];
      },
      judge([speed,f]){
        const [before,after]=output(speed,f),match=Math.abs(before-heard)<1e-7,ok=match&&Math.abs(after-target)<1e-7;
        return [ok,"接近時 "+F(before)+" Hz、通過後 "+F(after)+" Hz。"+(ok?"両方の受信周波数が合いました。":!match?"まず接近時の受信周波数から車の速さを求めてください。":"速さが合いました。通過後は発信周波数が受信周波数より高くなります。")];
      },
      motion:{ms:3600,labels:["マイクに近づく","通過時に送信周波数を変更","前後の受信音を比較"]},
      draw({L,C,R,W,P,A,steel,mint,bg,dim,ink,blue,gold},[speed,f],tested,replay=1){
        C(90,95,78,"#192d46",steel,2);
        for(let hz=300;hz<=700;hz+=10)L(...knob(hz,hz%50?65:57),...knob(hz,72),hz%50?dim:ink,hz%50?1.4:2);
        P(Array.from({length:1+(f-300)/10},(_,i)=>knob(300+10*i,50)),blue,3);
        C(...knob(f),9,blue,ink,2);
        C(90,95,43,bg,steel);
        W(90,83,f,blue,19);W(90,106,"Hz",ink,17);
        const elapsed=replay-.5;
        const x=tested?325+2.35*speed*elapsed:220+2.35*speed;
        L(180,92,467,92,dim,3);
        for(let j=0;j<=10;j++)L(220+19.975*j,94,220+19.975*j,102,dim,1);
        if(tested){
          L(325,48,325,91,dim,3);R(318,34,14,25,dim);
          const dir=elapsed<0?1:-1,tx=elapsed<0?emitted:f;
          // 固定每八個波峰取一個，兩邊用同一距離標尺。
          for(let k=0;k<=11;k++){
            const age=(8*k+((elapsed*tx)%8+8)%8)/tx;
            if(elapsed>=0&&age>elapsed)break;
            const cx=x+dir*age*2.35*(340-dir*speed);
            if((cx-325)*dir>0)break;
            L(cx,49,cx,83,dir>0?gold:mint,2);
          }
        }
        C(220+2.35*speed,99,6,gold,bg);
        R(x-24,50,40,32,steel,blue,5);R(x+16,60,14,22,blue);
        for(const a of [x-13,x+21])C(a,85,7,bg,dim);
        C(x,66,11,bg,dim);C(x,66,5,mint);
        const start=tested?325-1.175*speed:220;
        L(start,37,x,37,gold,2);C(start,37,4,gold);C(x,37,5,gold);
        W(328,17,speed+" m/s",ink,17);
        const mic=tested?325:460;
        if(!tested)L(mic,49,mic,90,dim,3);
        R(mic-7,35,14,24,dim,bg);
        const tx=tested&&replay<.5?emitted:f,bin=h=>194+.51*(h-200);
        const px=bin(tx);
        for(let j=0;j<=50;j++)L(194+5.1*j,151,194+5.1*j,j%5?155:161,j<10?steel:dim,1);
        L(194,150,449,150,steel,3);
        P([[px-8,150],[px,113],[px+8,150]],blue,2,blue,true);
        if(tested){
          const [a,b]=output(speed,f);
          L(bin(a),111,bin(a),150,gold,3);C(bin(a),111,4,gold,bg);W(248,180,"→ "+F(a)+" Hz",gold,17);
          if(replay>.5){
            L(bin(b),126,bin(b),150,mint,3);C(bin(b),126,4,mint,bg);W(400,180,"← "+F(b)+" Hz",mint,17);
          }
        }else{W(220,180,"200",dim,17);W(417,180,"700 Hz",dim,17);}
      }
    };
  });

  kit.field("sound-properties","雑音の中から基本周波数を探す",v=>{
    const lines=[[270,360,400,450,540],[240,300,360,480,600],[310,450,600,750,900]][v];
    const lo=lines[0],scale=396/(lines[4]-lo),px=f=>42+(f-lo)*scale;
    const clean=i=>lines.filter((_,j)=>j!==i);
    const anchor=(i,f)=>f*Math.round(clean(i)[0]/f);
    return {
      prompt:"受信機が基本音を除去しました。上の 5 本の線のうち 1 本は雑音で、残りは基本周波数の連続する 4 つの整数倍です。雑音を特定し、くしの歯の間隔を調整して基本周波数を復元してください。単位は Hz です。",
      hint:"繰り返し現れる周波数差を探します。1 本を除いた後、最初の線もその間隔の整数倍か確かめてください。",
      why:"基本音が消えても連続する倍音の間隔は基本周波数と等しくなります。奇数次の倍音しか出さない楽器では、隣の線との差を使うと何倍に見積もりますか。",
      axes:[{label:"除く線（Hz）",choices:lines.map((f,i)=>[i,String(f)]),start:4},
        {label:"歯の間隔（Hz）",choices:range(65,165,5),rail:true,start:1}],
      gesture:"スペクトル線を押して雑音を外し、残った線から他の線まで引いて、区間数で周波数差を割ります。金色のくしで微調整し、実験時に一本ずつ照合しよう。",
      action:"倍音と照合",
      aim(x,y,values,g){
        const [i,f]=g.values;
        const nearest=u=>lines.reduce((a,b,j)=>Math.abs(px(b)-u)<Math.abs(px(lines[a])-u)?j:a,0);
        if(g.first){
          const k=nearest(g.x);
          if(g.y>=10&&g.y<=99&&Math.abs(px(lines[k])-g.x)<=25)g.line=k;
          else if(g.y>=105&&g.y<=169)g.tooth=true;
        }
        if(g.tooth)return [1,pick((f-65)/5+(x-g.x)/9,21)];
        if(g.line==null)return null;
        if(Math.abs(x-g.x)<18)return [0,g.line];
        const from=g.line,to=nearest(x);
        if(from===i||to===i||to===from)return [[0,i],[1,(f-65)/5]];
        const kept=clean(i),a=kept.indexOf(lines[from]),b=kept.indexOf(lines[to]);
        const average=(lines[to]-lines[from])/(b-a);
        return [[0,i],[1,pick((average-65)/5,21)]];
      },
      judge([i,f]){
        const notes=clean(i),gaps=notes.slice(1).map((a,j)=>a-notes[j]);
        const equal=gaps.every(g=>g===gaps[0]),ok=equal&&gaps[0]===f&&notes[0]%f===0;
        return [ok,"残りの間隔 "+gaps.join("、")+" Hz。"+(ok?"4 本の周波数が連続する整数倍になりました。":!equal?"まだ等間隔ではありません。別の線を除いてみてください。":notes[0]%f?"残した最初の線が整数倍の位置にありません。":"歯を飛ばしています。隣り合う間隔を確かめてください。")];
      },
      motion:{ms:2900,labels:["雑音候補を除く","整数倍に合わせる","各目盛りと照合"]},
      draw({L,C,W,P,bg,dim,gold,mint,red,blue,ink,steel},[i,f],tested,replay=1){
        const kept=clean(i),root=anchor(i,f),step=tested?Math.min(2*replay,1):0;
        L(20,91,460,91,dim,2);
        for(const [j,n] of lines.entries()){
          const x=px(n),c=j===i?dim:blue;
          W(x,21,n,c,17);L(x,39,x,91,c,7);
          if(j===i){L(x-12,51,x+12,75,red,4);L(x+12,51,x-12,75,red,4)}
        }
        // 每段括號是相鄰保留線的實際頻差，與下方的等距梳使用同一比例。
        if(!tested)for(let j=0;j<3;j++){
          const a=px(kept[j]),b=px(kept[j+1]);
          P([[a,94],[a,102],[b,102],[b,94]],j===1?ink:mint,1.9);
          C((a+b)/2,102,3.3,j===1?ink:mint,bg);
        }
        const base=px(kept[0]+step*(root-kept[0]));
        L(21,155,459,155,steel,5);
        for(let j=0;j<=3;j++){
          const x=base+j*scale*f;
          if(x<19)continue;
          if(x>461)break;
          const lift=tested?clamp((replay-.35-j/6)/.15,0,1):0;
          L(x,155,x,120-22*lift,gold,3);
          if(!tested&&j>0)C(x,126,j===1?8:5,gold,bg);
        }
        if(!tested)L(base,135,base+scale*f,135,gold,2);
        if(tested){
          const cursor=clamp(base+scale*f*clamp((replay-.5)*6,0,3),20,460);
          C(cursor,155,6,gold,bg);
          for(const [j,n]of kept.entries()){
            if(replay<.5+j/6)break;
            const x=px(n);
            if(n===root+f*j)C(x,103,5,bg,mint,2.6);
            else{
              L(x-5,98,x+5,108,red,3);
              L(x+5,98,x-5,108,red,3);
            }
          }
        }
        W(239,180,"Δf = "+f+" Hz",gold,18);
      }
    };
  });

  kit.field("resonance-tube-sound-speed","2 音を奏でる管を切り出す",v=>{
    const [a,b,f1,f2]=[[32,15,340,1020],[31,15,400,800],[34,16,150,450]][v];
    const speed=20*(a-b);
    const notes=(length,cap)=>{
      const low=100*speed/((cap?4:2)*length);
      return [low,low*(cap?3:2)];
    };
    const pos=l=>31+l*4.4;
    return {
      prompt:"一端を閉じた管の最初の共鳴点は 250、500 Hz の順に "+a+"、"+b+" cm で、ゼロ点のずれは共通です。同じ空気で左端の開いた管を作ります。開口端補正を無視し、低い方から 2 つの周波数を次の値に合わせてください。 "+f1+"、"+f2+" Hz。",
      hint:"最初の共鳴点の有効長は波長の 4 分の 1 です。2 つの測定値の差から音速を求め、低い方の 2 音の周波数比から右端を閉じるか決めます。",
      why:"低い方の 2 音の周波数比は両端が開いていれば 1 対 2、片端を閉じると 1 対 3 です。同じ管のふたを外すと基本周波数は何倍になりますか。",
      axes:[{label:"管の長さ（cm）",choices:range(15,75),rail:true,start:15},
        {label:"右端",choices:[[0,"開く"],[1,"ふたをする"]],start:v===1?1:0}],
      gesture:"第2音の白い輪で最初の変位の節を微調整すると、のこぎりも動きます。直接切ることもできます。右上のふたを切り替え、吹いて上下の節を比べよう。",
      action:"2 音を試す",
      aim(x,y,values,g){
        if(g.x>377&&g.y<75)return g.first?[1,1-values[1]]:null;
        const [length,cap]=g.values,mode=cap?3:4;
        if(g.y>136&&Math.abs(g.x-pos(length/mode))<22){
          // The first displacement node of mode two is a third or a
          // quarter of the tube length from the open end.
          // A thumb-sized fine adjustment. The ring moves more slowly
          // than the finger so a centimetre can be isolated on a phone.
          return [0,pick(length-15+(x-g.x)/4.4,61)];
        }
        if(g.x>375||g.y>88)return null;
        return [0,pick((x-pos(15))/4.4,61)];
      },
      judge([l,c]){
        const [low,next]=notes(l,c),ok=Math.abs(low-f1)+Math.abs(next-f2)<1e-6;
        return [ok,"低い方の 2 音 "+F(low)+"、"+F(next)+" Hz。"+(ok?"両方が一致しました。音速 "+speed+" m/s。":(c?3:2)*f1!==f2?"周波数比が違います。右端を確かめてください。":low>f1?"どちらも高過ぎます。管を長めに残してみてください。":"どちらも低過ぎます。管を短くしてみてください。")];
      },
      motion:{ms:3900,labels:["気柱の振動開始","両モードの節を比較","低い二つの振動数を読む"]},
      draw({L,R,P,W,C,wave,ink,dim,blue,steel,gold,mint,bg},[l,c],tested,replay=1){
        const x=pos(l);
        R(29,49,337,23,bg,dim);R(31,50,x-31,21,blue);
        for(let j=0;j<=75;j+=5)L(pos(j),73,pos(j),j%10?79:85,dim,1.5);
        P([[x-13,13],[x+13,13],[x+8,36],[x,50],[x-8,36]],gold,2,gold,true);
        W(48,23,l+" cm",ink,17);
        C(421,37,28,steel,dim);C(421,37,20,c?gold:bg,blue);
        for(const i of [0,1]){
          const y=111+i*55;
          L(31,y-22,x,y-22,dim,2);L(31,y+22,x,y+22,dim,2);
          if(c)L(x,y-23,x,y+23,gold,5);
          L(31,y,x,y,steel,1,true);
          if(tested){
            const cycles=c?(1+2*i)/4:(1+i)/2;
            const phase=2*pi*1.125*replay*(i?(c?3:2):1),color=i?blue:mint;
            for(const d of [-1,1])wave(31,x,y,d*16,cycles,pi/2,steel,1.5);
            wave(31,x,y,16*Math.sin(phase),cycles,pi/2,color,2.8);
            for(let j=.25;j<=cycles;j+=.5)C(31+(x-31)*j/cycles,y,3,ink);
          }
          if(i){
            const knot=pos(l/(c?3:4));
            C(knot,y,8,"none",ink,2);
            L(knot,y-17,knot,y-10,dim,2);
          }
          W(415,y,(tested&&1.125*replay*(i?(c?3:2):1)>=1?F(notes(l,c)[i]):"?")+" Hz",i?blue:mint,17);
        }
      }
    };
  });

  kit.field("refraction-slab","2 本の光跡からガラス板を戻す",v=>{
    const [f,label,mid,end]=[[.5,"1/2",8,18],[1/3,"1/3",9,16],[2/3,"2/3",8,20]][v];
    const height=(x,a,b)=>x-(1-f)*clamp(x-a,0,b-a);
    const X=x=>36+17*x,Y=y=>165-6*y;
    return {
      prompt:"レーザー光が原点から右上に進みます。傾きは空気中で 1、ガラス中で "+label+"。ガラス板の位置や厚さを変えて、板の中の (11, "+mid+") と板外の (24, "+end+") を順に通してください。単位は mm です。",
      hint:"両面を通過すると傾きが元に戻ります。入射点は板内の光路を、厚さは出射光と元の経路の高さの差を決めます。",
      why:"板内で 1 mm 進んだときの高さの増加は空気中より小さくなります。厚さを変えずにガラス板をずらすと、板内の光点と出射位置はどう変わりますか。",
      axes:[{label:"左面 x（mm）",choices:range(1,10),start:2,rail:true},
        {label:"右面 x（mm）",choices:range(12,23),start:6,rail:true}],
      gesture:"青か金色の縁を引くと板の厚さが変わります。中央の白いつまみで板全体を平行移動し、どちらの穴のずれが変わらないか見よう。縦軸と横軸の縮尺は異なります。",
      action:"レーザーを点灯",
      aim(x,y,values,g){
        const [a,b]=g.values,l=X(a),r=X(b),center=(l+r)/2;
        if(g.first){
          if(g.y<9||g.y>171)return null;
          if((Math.abs(g.x-center)<23&&g.y<=59)||(g.x>l+18&&g.x<r-18))g.glass=true;
          else if(Math.abs(g.x-l)<25||Math.abs(g.x-r)<25)g.rim=+(Math.abs(g.x-r)<Math.abs(g.x-l));
        }
        const steps=Math.round((x-g.x)/17);
        if(g.glass){
          const shift=clamp(steps,Math.max(1-a,12-b),Math.min(10-a,23-b));
          return [[0,a-1+shift],[1,b-12+shift]];
        }
        if(g.rim==null)return null;
        return g.rim?[1,pick(b-12+steps,12)]:[0,pick(a-1+steps,10)];
      },
      judge([a,b]){
        const p=height(11,a,b),q=height(24,a,b),ok=Math.abs(p-mid)+Math.abs(q-end)<1e-7;
        return [ok,"2 点の高さ "+F(p)+"、"+F(q)+" mm。"+(ok?"2 つの穴を通りました。":Math.abs(p-mid)>1e-7?"まず左面を調整します。空気中を長く進むと高さはどう変わりますか。":"板内は合っています。右面だけを動かし、厚さの効果を調べてください。")];
      },
      motion:{ms:2650,mid:0.4583333333333333,labels:["レーザー口から光路を追う","板内の高さを確認","射出後の高さを比較"]},
      draw({L,R,C,W,P,ink,blue,gold,mint,dim,steel},[a,b],tested,replay=1){
        R(X(a),14,X(b)-X(a),151,"#173e58","none",0);
        for(let j=0;j<=24;j+=2){
          L(X(j),21,X(j),165,steel,1,true);
          L(X(0),Y(j),X(24),Y(j),steel,1,true);
        }
        L(36,14,36,165,dim,2);L(36,165,454,165,dim,2);
        for(const [j,c] of [[a,blue],[b,gold]]){
          L(X(j),14,X(j),165,c,3);R(X(j)-7,17,14,25,c);
          W(X(j),181,j,c,17);
        }
        const center=X((a+b)/2);
        L(X(a),19,X(b),19,dim,2);
        R(center-11,12,22,21,ink,steel,5);
        for(const dx of [-5,0,5])L(center+dx,16,center+dx,28,steel,1.8);
        // 兩面的縮尺相同，厚度讀數放在尺下，靠近兩邊時仍留給讀數足夠寬度。
        if((b-a)>=7)W(center,181,(b-a)+" mm",ink,17);
        const head=tested?24*replay:a;
        const pts=[0,Math.min(a,head),Math.min(b,head),head];
        if(tested){
          L(36,165,X(head),Y(head),dim,1.5,true);
          C(X(head),Y(height(head,a,b)),5,mint);
        }
        P(pts.map(x=>[X(x),Y(height(x,a,b))]),mint,3);
        for(const [x,y] of [[11,mid],[24,end]]){
          const u=X(x),h=Y(y),offset=height(x,a,b)-y;
          C(u,h,6,"none",ink,2);
          if(!tested||head<x-1e-8)continue;
          if(Math.abs(offset)<1e-8)C(u,h,2.2,ink);
          else{
            const side=Math.sign(offset);
            P([[u-5,h-side*16],[u,h-side*10],[u+5,h-side*16]],gold,2.5);
          }
        }
        C(36,165,5,mint);
      }
    };
  });

  kit.field("malus-law","偏光した背景を消して露光する",v=>{
    const [axis,signal,goal]=[[30,0,120],[120,90,80],[150,90,180]][v];
    const rate=(a,b,p)=>p*Math.cos(rad(a-b))**2;
    const leak=a=>rate(a,axis,100),photo=(a,t)=>rate(a,signal,80)*t;
    const pt=(a,r)=>[114+r*Math.cos(rad(a)),102-r*Math.sin(rad(a))];
    return {
      prompt:"どちらも直線偏光です。背景は毎秒 100 目盛りで、検光子を 0°、60° にしたときの値は順に "+Math.round(leak(0))+"、"+Math.round(leak(60))+" です。信号は毎秒 80 目盛りで、偏光方向は "+signal+"° です。検光子を回して背景を消し、露光量を次の値に合わせてください。 "+goal+" 目盛り。",
      hint:"透過率は角度差の余弦の 2 乗です。背景の 2 つの値で左右の候補を区別し、検光軸を背景の偏光方向と直交させます。",
      why:"検光子で背景を消すと信号も弱まりますが、露光時間で補えます。2 つの偏光方向が同じなら背景だけを消せますか。",
      axes:[{label:"検光軸（°）",choices:range(0,165,15),rail:true},
        {label:"露光時間（s）",choices:range(1,9),rail:true,start:1}],
      gesture:"左の検光子を回し、フィルム上で露光秒数を選びます。1 コマは 1 秒です。",
      action:"試し撮り",
      aim(x,y,values,g){
        if(g.x>226)return [1,pick((x-246)/25,9)];
        if(Math.hypot(x-114,y-102)<12)return null;
        return [0,((Math.round(Math.atan2(102-y,x-114)*12/pi)%12)+12)%12];
      },
      judge([a,t]){
        const noise=leak(a)*t,s=photo(a,t),ok=noise<1e-7&&Math.abs(s-goal)<1e-7;
        return [ok,"背景 "+F(Math.round(noise*100)/100)+" 目盛り、信号 "+F(Math.round(s*100)/100)+" 目盛り。"+(ok?"指定した信号だけがフィルムに記録されました。":noise>1e-7?"露光時間では光漏れを消せません。先に検光軸を調整してください。":"背景が消えました。角度を保って露光時間だけを調整してください。")];
      },
      motion:{ms:3000,labels:["検光子の軸を固定","背景と信号の露光を追う","総露光量を読む"]},
      draw({L,R,C,W,bg,ink,dim,steel,mint,gold,blue},[a,t],tested,replay=1){
        C(114,102,88,steel,dim);C(114,102,79,bg);
        for(let j=0;j<360;j+=15)L(...pt(j,71),...pt(j,80),dim,2);
        L(...pt(signal,-63),...pt(signal,63),blue,2,true);
        L(...pt(a,-72),...pt(a,72),gold,4);C(...pt(a,72),7,gold,ink);
        R(82,84,64,36,steel);W(114,102,a+"°",ink,19);
        const elapsed=t*(tested?replay:1);
        for(let i=0;i<9;i++){
          const x=246+25*i,c=i<t?mint:dim;
          R(x-11,39,22,56,steel,c,2);
          for(const y of [44,84])R(x-6,y,12,6,c);
          W(x,67,i+1,i<t?mint:ink,17);
          if(tested&&elapsed>i)R(x-10,28,20*clamp(elapsed-i,0,1),5,mint);
        }
        W(346,116,(+elapsed.toFixed(2))+" s",ink,18);
        for(const [i,q] of [leak(a)*elapsed,photo(a,elapsed)].entries()){
          const y=144+25*i;
          const c=i?blue:gold;
          R(233,y,161,13,steel);
          if(tested){
            if(q>1e-8)R(233,y,161*q/900,13,c);
            W(430,y+6,+q.toFixed(1),c,17);
          }
          if(i)L(233+161*goal/900,y-4,233+161*goal/900,y+17,mint,2);
        }
      }
    };
  });

  kit.field("fiber-optics","4 街区に光ファイバーを引く",v=>{
    const [paths,length,limit]=[
      [[[9,1],[8,1],[7,1],[6,1]],33,9.6],
      [[[4,2],[8,1],[5,1],[7,1]],29,10.3],
      [[[9,1],[7,1],[6,2],[8,1]],31,12.2]
    ][v];
    const total=route=>{
      let l=0,b=0;
      for(const [i,shortcut] of route.entries()){
        l+=shortcut?paths[i][0]:10;
        if(shortcut)b+=paths[i][1];
      }
      return [l,b,.2*l+1.5*b];
    };
    return {
      prompt:"各街区ごとに上下のどちらかを通します。表示は km です。1 km につき 0.2 dB、金色の急カーブごとにさらに 1.5 dB 失われます。全長は最大 "+length+" km、損失は最大 "+limit+" dB。",
      hint:"それぞれの近道で何 km 短くなるか、1 km 短縮するために急カーブがいくつ必要かを比べてください。短い区間にも長さに応じた損失があります。",
      why:"各区間の出力の透過率は掛け合わせますが、デシベルで表すと損失を足せます。曲げに強い光ファイバーなら、遠回りが不利になるのはどんな場合ですか。",
      axes:["A","B","C","D"].map((label,i)=>({label,choices:[[0,"上の経路"],[1,"下の経路"]],start:i<2?1:0})),
      gesture:"各経路の中央の輪を押して配線を変えます。接続点から各区の輪を順にたどることもできます。明るい線が現在の経路です。",
      action:"回線を試験",
      aim(x,y,values,g){
        // A spool leaves a junction only when it passes through a socket.
        // Interpolate between pointer events so fast strokes do not skip a block.
        if(g.first){
          const j=pick((x-20)/110,5),i=pick((x-75)/110,4);
          if(Math.hypot(x-20-110*j,y-87)<=21){
            g.route=g.values.slice();g.u=x;g.v=y;
          }else if(Math.abs(x-75-110*i)<=29&&Math.min(Math.abs(y-40),Math.abs(y-130))<=25){
            g.street=i;g.branch=y<87?0:1;
          }else return null;
        }
        if(g.route){
          for(let i=0;i<4;i++){
            const a=75+110*i;
            const p=g.u===x?1:clamp((a-g.u)/(x-g.u),0,1);
            if(Math.abs(g.u+p*(x-g.u)-a)>15)continue;
            const h=g.v+p*(y-g.v);
            if(Math.abs(h-40)<=21)g.route[i]=0;
            if(Math.abs(h-130)<=21)g.route[i]=1;
          }
          g.u=x;g.v=y;
          return g.route.map((d,i)=>[i,d]);
        }
        if(g.street==null)return null;
        if(y<=62)g.branch=0;
        if(y>=108)g.branch=1;
        return [g.street,g.branch];
      },
      judge(route){
        const [l,b,d]=total(route),ok=l<=length&&d<=limit+1e-8;
        return [ok,l+" km、"+b+" か所の急カーブ、損失 "+F(d)+" dB。"+(ok?"長さと損失が条件を満たしました。":l>length?"長さが足りません。下の経路で急カーブ 1 つにつきどれだけ短縮できるか比べてください。":"曲げ損失が大き過ぎます。一部を上の経路にするか、近道にする区間を入れ替えてください。")];
      },
      motion:{ms:4050,labels:["光パルスを送る","距離と曲げの損失を比較","全経路の損失を集計"]},
      draw({L,C,P,R,W,ink,mint,dim,gold,steel,bg},route,tested,replay=1){
        const [l,b]=total(route),travel=l*replay;
        let covered=0,passed=0,spot;
        for(const [i,lower] of route.entries()){
          const x=20+110*i,[length,bends]=paths[i],a=lower?dim:mint,b=lower?mint:dim;
          const upper=line(32,t=>[x+110*t,87-47*Math.sin(pi*t)**2]);
          P(upper,a,lower?2:4);
          const turns=bends===1?[[x+55,130]]:[[x+28,130],[x+82,130]];
          const lowerPath=[[x,87],...turns,[x+110,87]];
          P(lowerPath,b,lower?4:2);
          const km=lower?length:10;
          if(tested&&travel>=covered){
            const active=lower?lowerPath:upper;
            const dist=active.slice(1).map(([x,y],j)=>Math.hypot(x-active[j][0],y-active[j][1]));
            let left=clamp((travel-covered)/km,0,1)*dist.reduce((x,y)=>x+y,0);
            for(const [j,len] of dist.entries()){
              const [x,y]=active[j],f=clamp(left/len,0,1);
              spot=[x+(active[j+1][0]-x)*f,y+(active[j+1][1]-y)*f];
              if(left<len-1e-7)break;
              if(lower&&j<bends)passed++;
              left-=len;
            }
          }
          covered+=km;
          C(x+55,40,9,bg,a,2.5);C(x+55,130,9,bg,b,2.5);
          if(!lower)C(x+55,40,4,mint);
          if(lower&&bends===2)C(x+55,130,4,mint);
          for(const p of turns)C(...p,5,gold,bg);
          R(x+39,71,32,32,steel,dim);W(x+55,87,"ABCD"[i],ink,17);
          W(x+55,21,"10",a,17);W(x+55,150,length,b,17);
          C(x,87,10,steel,ink,2);C(x,87,5,mint,bg);
        }
        C(460,87,10,steel,ink,2);C(460,87,5,mint,bg);
        const loss=.2*travel+1.5*passed;
        if(tested){
          C(...spot,9,"none",ink,1.5);
          C(...spot,7*Math.pow(10,-loss/20),ink);
        }
        W(240,181,(tested?+travel.toFixed(1):l)+" km    ·    "+(tested?passed:b)+" × 1.5 dB    ·    Σ "+(tested?F(loss):"?")+" dB",ink,18);
      }
    };
  });

  kit.field("prism-spectrometer","赤と青を同じ方向に曲げる",v=>{
    const [a1,a2,b1,b2,target]=[[1.5,1.52,1.6,1.64,1.6],[1.45,1.46,1.55,1.58,2.4],[1.6,1.62,1.5,1.53,2.4]][v];
    const deflect=(a,b)=>[(a1-1)*a-(b1-1)*b,(a2-1)*a-(b2-1)*b];
    return {
      prompt:"薄いプリズムを逆向きに 2 枚置きます。赤と青の屈折率は順に A で "+a1+"、"+a2+"、B で "+b1+"、"+b2+" です。薄いプリズムの近似を使い、両方の光が A の底辺側に次の角度だけ曲がるよう頂角を調整してください。 "+target+"°。",
      hint:"偏角はほぼ (n−1) と頂角の積です。2 枚それぞれで生じる赤と青の角度差をそろえ、全体の偏角を調整します。向きが逆なので角度を引きます。",
      why:"ガラスの分散の違いを利用し、赤と青のずれを消しつつ共通の偏角を残せます。2 枚が同じガラスなら、色を重ねても偏角を残せますか。",
      axes:[{label:"A の頂角（°）",choices:range(1,12),rail:true,start:5},
        {label:"B の頂角（°）",choices:range(1,12),rail:true,start:4}],
      gesture:"各プリズムの外側の角を左右にドラッグします。図では角度を拡大しています。右のスクリーンに偏角を記録します。",
      action:"光点を重ねる",
      aim(x,y,values,g){
        if(g.x>306)return null;
        return g.x<150?[0,pick((x-89)/4.5,12)]:[1,pick((x-228)/4.5,12)];
      },
      judge([a,b]){
        const [r,s]=deflect(a,b),same=Math.abs(r-s)<1e-8,ok=same&&Math.abs(r-target)<1e-8;
        const angle=x=>F(Math.round(x*100)/100)+"°";
        return [ok,"赤 "+angle(r)+"、青 "+angle(s)+"。"+(ok?"指定の方向で 2 色が重なりました。":same?"色は重なっています。頂角の比を保ってください。":s>r?"青の方が大きく曲がっています。B による分散の補正を強めてください。":"B の補正が強過ぎます。B の頂角を小さくしてみてください。")];
      },
      motion:{ms:2900,mid:0.69,labels:["二色を同時に入射","第 1 プリズムでの分散","合成した偏角を比較"]},
      draw({P,L,R,W,C,ink,dim,mint,gold,blue,steel,red,bg},[a,b],tested,replay=1){
        for(const [j,n] of [a,b].entries()){
          const x=77+139*j,w=12+4.5*(n-1),tip=j?39:161,base=j?161:39;
          P([[x,tip],[x-w,base],[x+w,base]],blue,2,steel,true);
          C(x+w,base,7,gold,bg);
          W(x,181,(j?"B ":"A ")+n+"°",ink,18);
        }
        const head=tested?14+295*replay:78;
        L(14,100,Math.min(78,head),100,ink,3);
        const panel=angle=>110-9.5*angle;
        R(300,5,176,186,bg,dim);
        for(let i=-7;i<=7;i++)L(320,panel(i),330,panel(i),dim,1);
        L(326,panel(0),461,panel(0),steel,1.5,true);
        L(332,panel(target),461,panel(target),mint,1.5,true);
        const [r,s]=deflect(a,b);
        if(tested){
          if(head<=78)C(head,100,5,ink);
          for(const [i,angle] of [r,s].entries()){
            if(head<=78)break;
            const component=a*((i?a2:a1)-1),c=i?blue:red;
            const y=100-5*component*clamp((head-78)/138,0,1);
            L(78,100,Math.min(head,216),y,c,i?1.6:3.5);
            const out=y-5*angle*Math.max(head-216,0)/138;
            if(head>216)L(216,y,head,out,c,i?1.6:3.5);
            C(head,out,i?3:6,c);
            if(head>=216){
              const h=panel(head>=309?angle:component),x=372+42*i;
              L(x-14,h,x+14,h,c,1.5);C(x,h,6,c,ink);
              const degrees=Math.round(100*(head>=309?angle:component))/100;
              W(i?432:344,21,(i?"δB ":"δR ")+F(degrees)+"°",c,17);
            }
          }
        }
      }
    };
  });

  kit.field("apparent-depth","透明な標本ケースを復元する",v=>{
    const [a,b,p,q]=[[8,20,10,19],[9,15,8,12],[6,18,11,21]][v];
    const liquids=[1.2,4/3,1.5,1.6];
    const focus=(n,l,h)=>h/n+2*l;
    return {
      prompt:"液面下 "+a+"、"+b+" mm にそれぞれ印があります。液面に厚さ 3 mm、屈折率 1.5 のガラス板を何枚か重ねます。空気中からほぼ垂直に見ると、上面からの見かけの深さは "+p+"、"+q+" mm です。液体と板の枚数を復元してください。",
      hint:"見かけの深さの差は液体だけで決まります。各層の厚さを屈折率で割り、上面から順に足すと見かけの深さになります。",
      why:"ふたは両方の印に同じ見かけの深さを加えます。印が 1 つだけなら、ふたの厚さの変化と液体の交換を見分けられますか。",
      axes:[{label:"液体の屈折率",choices:[[1.2,"1.2"],[4/3,"4/3"],[1.5,"1.5"],[1.6,"1.6"]],start:3},
        {label:"ふたの枚数",choices:range(1,6),start:3}],
      gesture:"左のびんで液体を選び、ケース上部の取っ手をドラッグして板の枚数を変えます。右に最上面からの焦点の深さが現れます。",
      action:"順に焦点を合わす",
      aim(x,y,values,g){
        return g.x<126?[0,pick((y-34)/44,4)]:g.x<=324?[1,pick((80-y)/10,6)]:null;
      },
      judge([n,l]){
        const u=focus(n,l,a),w=focus(n,l,b),ok=Math.abs(u-p)+Math.abs(w-q)<1e-7;
        return [ok,"見かけの深さ "+F(u)+"、"+F(w)+" mm。"+(ok?"間隔も深さも一致しました。":Math.abs(w-u-q+p)>1e-6?"間隔が違います。まず液体を替えてください。":"間隔は合っています。ふたを調整して 2 つの焦点を一緒に動かせます。")];
      },
      motion:{ms:3100,labels:["ふたの上面から測る","ガラスの見かけの厚さ","印の見かけの深さを比較"]},
      draw({L,R,C,W,P,blue,dim,bg,mint,ink,gold,steel},[n,l],tested,replay=1){
        for(const [i,val] of liquids.entries()){
          const h=34+44*i;
          R(47,h-22,36,17,dim);
          R(24,h-15,82,32,val===n?mint:steel,ink);
          W(65,h,i===1?"4/3":val,val===n?bg:ink,17);
        }
        R(148,90,143,90,"#1b505d","none",0);
        P([[148,87],[148,180],[291,180],[291,87]],dim,4);
        for(let j=0;j<l;j++)R(145,80-10*j,149,9,steel,blue,1);
        R(197,80-10*l,45,13,gold);
        W(219,117,"× "+l,ink,18);
        R(341,15,109,170,bg,dim);
        for(let i=0;i<=28;i++)L(344,24+i*5.5,i%5?349:354,24+i*5.5,dim,1);
        const glass=l*Math.min(2*replay,1),liquid=b*Math.max(0,2*replay-1);
        if(tested){
          const top=90-10*l;
          for(let j=0;j<l;j++){
            const amount=clamp(glass-j,0,1);
            R(307,top+10*j,10,9*amount,blue,"none",0);
            R(356,24+11*j,7,10*amount,blue,"none",0);
          }
        }
        for(const [i,h] of [a,b].entries()){
          const c=i?gold:mint,x=i?263:171;
          C(x,90+10*h/3,6,c,ink);L(x,89,x,90+10*h/3,c,1.5,true);
          L(365,24+5.5*(i?q:p),434,24+5.5*(i?q:p),c,2,true);
          if(tested){
            const u=Math.min(h,liquid),where=i?421:380;
            const yy=24+5.5*focus(n,glass,u);
            L(x,90-10*l,x,90-10*(l-glass)+10*u/3,c,3);
            L(where,24,where,yy,c,2);
            C(where,yy,6,liquid>=h?c:bg,c);
          }
        }
      }
    };
  });

  kit.field("resonance","共鳴箱の使用禁止帯を決める",v=>{
    const [natural,z,limit]=[[100,.1,3],[80,.2,2],[120,.3,1.55]][v];
    const bands=range(natural/2,1.5*natural,natural/20);
    const gain=f=>1/Math.hypot(1-(f/natural)**2,2*z*f/natural);
    const danger=bands.filter(f=>gain(f)>=limit);
    const px=f=>38+(f/natural-.5)*404;
    return {
      prompt:"外力の振幅は一定です。共鳴箱の固有振動数は "+natural+" Hz、減衰比は "+z+" です。変位の倍率が "+limit+" 倍以上の試験周波数をすべて除きます。これらを含む最も狭い区間を 2 本の旗で囲ってください。",
      hint:"試験周波数を固有振動数で割った値を r とすると、倍率は 1/√[(1−r²)²＋(2ζr)²] です。走査後に両端とその隣の倍率を比べてください。",
      why:"減衰があると変位のピークはやや低い周波数側にずれます。区間の中心は固有振動数とは限りません。減衰を増すと禁止帯は広がりますか、狭まりますか。",
      axes:[{label:"下限（Hz）",choices:bands,rail:true,start:3},
        {label:"上限（Hz）",choices:bands,rail:true,start:17}],
      gesture:"下の鍵盤をなぞると、その区間の両端に旗が立ちます。上の旗を一つずつ動かして微調整。棒が赤い破線に届けば停止対象です。",
      action:"局所走査",
      aim(x,y,values,g){
        const [l,h]=g.values;
        const at=u=>pick((u-38)/20.2,21);
        if(g.first){
          if(g.y>=117&&g.y<=167&&g.x>=21&&g.x<=459)g.key=at(g.x);
          else if(g.y<=58){
            const dl=Math.abs(g.x-px(l)),dh=Math.abs(g.x-px(h));
            if(Math.min(dl,dh)<=24)g.flag=dl===dh?+(g.x<px(h)):Number(dh<dl);
          }
        }
        if(g.flag!=null)return [g.flag,at(px(g.values[g.flag])+x-g.x)];
        if(g.key==null)return null;
        if(Math.abs(x-g.x)<8)return [[0,at(l)],[1,at(h)]];
        const end=at(x);
        return [[0,Math.min(g.key,end)],[1,Math.max(g.key,end)]];
      },
      judge([a,b]){
        const ok=a===danger[0]&&b===danger.at(-1);
        const missed=danger.filter(f=>f<a||f>b).length;
        const extra=bands.filter(f=>f>=a&&f<=b&&gain(f)<limit).length;
        return [ok,"両端の倍率 "+F(gain(a))+"、"+F(gain(b))+"。"+(ok?"区間内はすべてしきい値以上、すぐ外側は両方とも安全です。":a>b?"下限を上限より低くしてください。":missed?"漏れた危険な周波数は "+missed+" 個です。旗のすぐ外側を確認してください。":"余分に除いた安全な周波数は "+extra+" 個です。しきい値を下回る側から狭めてください。")];
      },
      motion:{ms:3400,labels:["青旗の周囲を走査","黄旗の周囲に移動","しきい値の両側を確認"]},
      draw({L,R,W,P,C,bg,dim,steel,ink,blue,mint,gold,red},[a,b],tested,replay=1){
        const y=g=>149-104*g/(.6/z),step=natural/20;
        const sweep=(f,s)=>{
          const low=Math.max(bands[0],f-step),high=Math.min(bands.at(-1),f+step);
          return low+(high-low)*clamp(s,0,1);
        };
        const blueHz=sweep(a,2*replay),goldHz=sweep(b,2*replay-1);
        if(a<=b)R(px(a)-9,37,18+px(b)-px(a),111,steel,"none",0);
        L(19,y(limit),461,y(limit),red,2,true);
        L(23,149,457,149,ink,2);
        for(const f of bands){
          const x=px(f),reading=gain(f);
          const enabled=f>=a&&f<=b;
          R(x-9,137,18,23,enabled?"#11675e":"#253b51",enabled?mint:dim,3);
          if(f%(.25*natural)===0)C(x,155,2.4,ink);
          const measured=(Math.abs(f-a)<=step&&f<=blueHz)||(replay>=.5&&Math.abs(f-b)<=step&&f<=goldHz);
          if(tested&&measured){
            R(x-5,y(reading),10,149-y(reading),reading>=limit?red:mint);
            L(x-7,y(reading),x+7,y(reading),ink,1.5);
          }else if(enabled)L(x,141,x,148,mint,3);
        }
        for(const [i,f] of [a,b].entries()){
          const x=px(f),c=i?gold:blue,k=i?-1:1;
          P([[x,11],[x+17*k,20],[x,30]],c,2,c,true);
          L(x,10,x,148,c,1.5);C(x,28,5,c,bg);
        }
        if(tested){
          const hz=replay<.5?blueHz:goldHz;
          const x=px(hz),h=y(gain(hz)),tint=replay<.5?blue:gold;
          L(x,149,x,h,tint,3.5);L(x-8,h,x+8,h,ink,4);
        }
        W(94,178,a+" Hz",blue,17);W(240,178,"× "+limit,red,17);W(385,178,b+" Hz",gold,17);
      }
    };
  });

  kit.field("physical-pendulum","手に響かない打点を見つける",v=>{
    const [mass,d,T2,goal]=[[2,30,2.4,1.5],[1.5,50,3.2,2],[3,40,2,.5]][v];
    const inertia=mass*d/100*10*T2/40;
    const response=(r,J)=>{
      const angular=J*r/100/inertia,speed=angular*d/100;
      return [speed,mass*speed-J];
    };
    const Y=r=>19+1.58*r;
    return {
      prompt:"振り子の板の質量は "+mass+" kg、重心は軸の下 "+d+" cm、T²＝"+T2+" s² です。g＝10、π²＝10 とします。水平方向にたたいて瞬時に重心の速さを "+goal+" m/s にし、軸に水平の力積が働かないようにしてください。",
      hint:"小振幅では T²＝4π²I/(mgd) です。軸から打点までの距離を r とすると Jr＝Iω、重心の速さは ωd です。軸の力積がゼロなら J は重心の運動量とも等しくなります。",
      why:"持ち手に響かないためには回転と全体の運動量が両方の条件を満たす必要があります。打つ力積だけを増やすと、手に響かない打点も変わりますか。",
      axes:[{label:"軸からの距離（cm）",choices:range(10,100,5),rail:true,start:4},
        {label:"水平の力積（N·s）",choices:range(.5,5,.5),rail:true,start:1}],
      gesture:"板に沿ってハンマーを動かします。左の三角形の頂点か底辺の端を横に引いて接触時間を変えます。最大の力は 1 kN で、面積が力積です。衝突中の回転は無視します。打った後に軸の水平な力積を確認します。",
      action:"板をたたく",
      aim(x,y,values,g){
        const [r,J]=g.values;
        if(g.x>=244&&g.x<=300&&g.y>=17&&g.y<=195)
          return [0,pick((y-Y(10))/7.9,19)];
        if(g.x>=193&&g.x<244&&Math.abs(g.y-Y(r))<=26)
          return [0,pick((r-10)/5+(y-g.y)/7.9,19)];
        if(Math.hypot(g.x-22-16*J,g.y-56)<=22)
          return [1,pick(2*J-1+(x-g.x)/8,10)];
        if(g.x>=12&&g.x<=193&&g.y>=124&&g.y<=174)
          return [1,pick((x-22)/16-1,10)];
        return null;
      },
      judge([r,J]){
        const [speed,impulse]=response(r,J),still=Math.abs(impulse)<1e-8,ok=still&&Math.abs(speed-goal)<1e-8;
        return [ok,"重心 "+F(speed)+" m/s、軸から振り子への力積 "+F(Math.round(impulse*1000)/1000)+" N·s。"+(ok?"打撃の中心をたたき、水平の反動が消えました。":still?"打撃の中心です。力積だけを調整してください。":impulse<0?"軸が押す力を一部打ち消しています。打点を軸から離してみてください。":"軸も加速を助けています。軸に近い場所をたたいてみてください。")];
      },
      motion:{ms:2500,labels:["ハンマーが板に近づく","板に接触する","重心と軸の応答を比較"]},
      draw({L,R,C,W,A,P,steel,ink,bg,dim,blue,mint,gold,red},[r,J],tested,replay=1){
        const h=Y(r),start=218;
        const x=tested?start+(240-start)*Math.min(2*replay,1):start;
        R(248,14,36,174,steel,dim,8);R(228,6,76,11,dim);
        C(266,19,8,ink,bg);C(266,19,3,bg);
        for(let j=0;j<=20;j++)L(248,Y(5*j),j%2?254:259,Y(5*j),dim,1);
        C(266,Y(d),8,blue,ink);
        L(x-14,h,x-24,h,dim,7);R(x-16,h-12,24,24,gold,ink);
        if(x<235)A(x+9,h,245,h,gold,3);
        // 三角形力脈衝的部分面積是相接的兩段二次函數，不由時間線性插值。
        const phase=tested?clamp(2*replay-1,0,1):1;
        const applied=J*(phase<=.5?2*phase**2:1-2*(1-phase)**2);
        const tau=2*J,at=u=>[22+16*tau*u,150-94*(1-Math.abs(2*u-1))];
        L(22,45,22,151,dim,2);L(22,150,187,150,dim,2);
        L(22,56,183,56,steel,1.5,true);
        for(let i=1;i<=10;i++)L(22+16*i,150,22+16*i,157,dim,1.5);
        P([at(0),at(.5),at(1)],gold,2,"#56422a",true);
        if(tested&&phase>0){
          const [end]=at(phase);
          P([at(0),at(Math.min(phase,.5)),at(phase),[end,150]],mint,1.5,"#236957",true);
          C(...at(phase),4,ink);
        }
        C(...at(.5),5,bg,gold,2);C(...at(1),7,gold,ink);
        W(57,32,"1 kN",ink,17);W(99,179,tau+" ms",gold,17);
        W(383,122,r+" cm",ink,18);W(383,149,(+applied.toFixed(2))+" N·s",gold,18);
        if(tested){
          const [speed,impulse]=response(r,applied);
          if(speed>1e-8)A(278,Y(d),278+Math.min(178,32*speed),Y(d),mint,3);
          const fixed=Math.abs(impulse)<1e-8;
          if(!fixed)A(266,19,266+clamp(22*impulse,-160,160),19,red,3);
          else if(applied>0)C(266,19,11,"none",mint,2);
          W(382,48,"J₀ = "+F(Math.round(impulse*1000)/1000)+" N·s",fixed?mint:red,17);
          W(382,176,F(speed)+" m/s",mint,18);
        }
      }
    };
  });

  kit.field("beats","2 組のうなりの最大を再びそろえる",v=>{
    const [f,p,q,seconds]=[[432,2,3,.5],[427,1,2,.25],[434,3,1,.2]][v];
    function gcd(a,b){return b?gcd(b,a%b):a}
    const pair=(a,b)=>[Math.abs(a-f),Math.abs(b-f)];
    const forkY=n=>31+(450-n)*3.3;
    return {
      prompt:"基準の音叉は 420、440 Hz の音叉とそれぞれ毎秒 "+(f-420)+"、"+(440-f)+" 回うなります。低い音叉と高い音叉を別々に基準音と録音します。うなりの振動数比を "+p+"∶"+q+" にし、同時に最大になってから次にそろうまでを次の時間にしてください。 "+seconds+" s。",
      hint:"うなりの振動数は 2 音の振動数差の絶対値です。比は最も簡単な整数比です。最初に再びそろうとき、両者はこの整数と同じ回数だけうなります。",
      why:"2 組の強弱の包絡線が再び同時に最大になる時間は、2 つのうなりの周期の最小公倍数です。低い方だけをさらに 1 Hz 下げると、必ず早くそろいますか。",
      axes:[{label:"低い音叉（Hz）",choices:range(415,450),rail:true,start:5},
        {label:"高い音叉（Hz）",choices:range(415,450),rail:true,start:25}],
      gesture:"音叉の枝を上下に動かします。左が低音、右が高音で、枝が短いほど高くなります。指定時間の強弱を左から右へ記録します。",
      action:"うなりを記録",
      aim(x,y,values,g){
        if(g.x>120&&g.x<360)return null;
        return [g.x<230?0:1,pick((forkY(415)-y)/3.3,36)];
      },
      judge([a,b]){
        const [l,r]=pair(a,b);
        if(!l||!r)return [false,"片方が基準と同じ振動数でうなりません。両方に強弱の変化が必要です。"];
        const repeat=1/gcd(l,r),ok=a<f&&b>f&&l*q===r*p&&Math.abs(repeat-seconds)<1e-7;
        return [ok,l+"、"+r+" 回/秒、再びそろうまで "+F(repeat)+" s。"+(ok?"両方が同時に最大に戻りました。":a>=f||b<=f?"基準の振動数を 2 つの音叉の間に挟んでください。":l*q!==r*p?"指定時間に各曲線が何周期進めばよいか考えてください。":"比は合っていますが時間が違います。両方のうなりの振動数を同じ倍率で調整してください。")];
      },
      motion:{ms:3450,labels:["両方とも音量が最大","強弱の変化を追う","次のピークの一致を確認"]},
      draw({C,R,W,L,P,steel,dim,ink,bg,gold,mint,blue},[a,b],tested,replay=1){
        const [l,r]=pair(a,b);
        for(const [i,n] of [a,b].entries()){
          const x=i?422:58,y=forkY(n),c=i?mint:blue,h=i?126:54;
          P([[x-21,y],[x-21,157],[x,164],[x+21,157],[x+21,y]],c,6);L(x,163,x,171,c,6);
          for(const u of [x-21,x+21])C(u,y,6,c,ink);
          W(x,185,n+" Hz",c,17);
          R(118,h-27,244,54,bg,steel);
          L(122,h+19,358,h+19,dim,1,true);
          if(tested){
            const point=u=>[122+236*u,h+19-38*Math.cos(pi*seconds*(i?r:l)*u)**2];
            P(line(150,t=>point(t*replay)),c,2.2);
            const [xx,yy]=point(replay);
            L(xx,h+19,xx,yy,c,2);C(xx,yy,4,c,ink);
            const beat=i?r:l;
            for(let j=1;j<=seconds*beat*replay+1e-8;j++)C(...point(j/(seconds*beat)),3,gold);
          }
        }
        L(358,21,358,157,gold,1.5,true);W(241,179,"0 → "+(tested?+(replay*seconds).toFixed(3):seconds)+" s",gold,17);
      }
    };
  });

  kit.field("seismic-waves","つり橋と縦管に必要な余裕を求める",v=>{
    const [g,a,b,pa,pb]=[[4,3,8,90,180],[5,12,4,90,90],[4,9,12,180,90]][v];
    const diff=(u,w,phase)=>Math.hypot(u-w*Math.cos(rad(phase)),w*Math.sin(rad(phase)));
    const needs=[diff(g,a,pa),diff(a,b,pb-pa)];
    const enough=(x,i)=>x>=needs[i]-1e-8;
    return {
      prompt:"地面、屋上 A、B が同じ振動数で水平方向に単振動します。振幅は "+[g,a,b].join("、")+" mm、位相は "+[0,pa,pb].join("°、")+"° です。地面から A への縦管と A から B へのつり橋に必要な片側の伸縮量を最小の整数 mm で設定してください。",
      hint:"両端の変位の差を考えます。同位相なら振幅差の絶対値、逆位相なら和です。90° ずれていれば 2 つの振幅が直角三角形の直角を挟む 2 辺になります。",
      why:"継ぎ手では両端の相対運動が重要です。振幅が大きくても大きな伸縮量が必要とは限りません。2 棟が完全に同じ動きをしたら、橋と縦管の両方で力がなくなりますか。",
      axes:[{label:"縦管の片側（mm）",choices:range(0,18),rail:true,start:2},
        {label:"つり橋の片側（mm）",choices:range(0,18),rail:true,start:4}],
      gesture:"立て管の青い継ぎ手を右の下側の弧へ、橋の金色の継ぎ手を上側の弧へ引きます。左から右まで 0〜18 mm です。振動後、ベクトルが同色の円をはみ出すか確認します。赤い点は超過を表します。",
      action:"地震を再現",
      aim(x,y,_,g){
        if(g.first){
          if(Math.abs(g.x-35)<29&&Math.abs(g.y-116)<27)g.joint=0;
          else if(Math.abs(g.x-150)<36&&Math.abs(g.y-61)<25)g.joint=1;
          else{
            const r=Math.hypot(g.x-365,g.y-100);
            if(r>42&&r<=89)g.joint=g.y<100?1:0;
          }
        }
        if(g.joint==null)return null;
        const dy=(g.joint?-1:1)*(y-100)-7;
        if(x<275||dy< -18||Math.hypot(x-365,dy)<29)return [g.joint,g.values[g.joint]];
        return [g.joint,pick(18*Math.atan2(Math.max(0,dy),365-x)/pi,19)];
      },
      judge([p,q]){
        const small=!enough(p,0)||!enough(q,1);
        const ok=!small&&!enough(p-1,0)&&!enough(q-1,1);
        return [ok,"最大相対変位は縦管 "+F(needs[0])+" mm、橋 "+F(needs[1])+" mm。"+(ok?"両方とも必要最小限の整数で設定できました。":small?"限界を超えた継ぎ手があります。両端の位相差を確認してください。":"余裕は十分ですが、まだ狭められます。")];
      },
      motion:{ms:3900,labels:["同じ振動数で揺らす","両端の変位差を確認","最大ストロークを比較"]},
      draw({L,C,R,P,W,dim,steel,bg,blue,gold,ink,mint,red},[p,q],tested,replay=1){
        const phi=2*pi*replay;
        const at=z=>[g*Math.sin(z),a*Math.sin(z+rad(pa)),b*Math.sin(z+rad(pb))];
        const offsets=tested?at(phi):[0,0,0];
        const [base,roof,far]=offsets.map(d=>1.5*d);
        // Keep the exact maxima even when the play head skips an extremum.
        const peaks=[0,1].map(i=>{
          const u=i?a:g,w=i?b:a,left=rad(i?pa:0),right=rad(i?pb:pa);
          const sine=w*Math.cos(right)-u*Math.cos(left),cosine=w*Math.sin(right)-u*Math.sin(left);
          const first=(Math.atan2(sine,cosine)+pi)%pi;
          return phi>=first?needs[i]:Math.max(Math.abs(cosine),Math.abs(offsets[i+1]-offsets[i]));
        });
        const limit=(i,n)=>tested?(peaks[i]<=n+1e-8?mint:red):(i?gold:blue);
        R(14+base,163,240,9,steel,dim);W(132+base,185,"G",dim,17);
        for(const [i,x] of [66,186].entries()){
          const top=i?far:roof,shift=y=>base+(top-base)*(163-y)/102;
          const rect=(a,h,w,l,c,border)=>P([[a+shift(h),h],[a+w+shift(h),h],[a+w+shift(h+l),h+l],[a+shift(h+l),h+l]],border,1.5,c,true);
          rect(x,61,48,102,steel,dim);R(x-4+top,54,56,8,dim);
          for(let j=0;j<3;j++)for(let k=0;k<2;k++)rect(x+7+20*k,75+30*j,13,18,bg,steel);
          W(x+24+top,32,i?"B":"A",ink,19);
        }
        P([[21+base,163],[21+base,116],[50+roof,116],[50+roof,58],[65+roof,58]],blue,5);
        const joint=(21+base+50+roof)/2;
        R(joint-10,106,20,20,blue,bg,5);C(joint,116,4,limit(0,p),ink,1.3);
        const a0=114+roof,b0=186+far,xm=(a0+b0)/2;
        for(const x of [a0,b0])L(x,39,x,61,dim,3);
        P(line(20,u=>[a0+(b0-a0)*u,39+60*u*(1-u)]),gold,2);
        L(a0,61,b0,61,gold,5);
        R(xm-10,51,20,20,gold,bg,5);C(xm,61,4,limit(1,q),ink,1.3);
        // 盤心代表屋頂 A。旋轉向量的鉛直分量為兩端瞬時水平位移差。
        const X=365,Y=100,k=2.8;
        W(X,14,"|B−A| ≤ "+q+" mm?",gold,17);W(X,187,"|G−A| ≤ "+p+" mm?",blue,17);
        C(X,Y,k*18,"#102237",steel,1.8);
        for(let n=3;n<18;n+=3)C(X,Y,k*n,"none",steel,1);
        L(X-52,Y,X+52,Y,dim,1.3,true);L(X,Y-52,X,Y+52,dim,1.3,true);
        W(280,100,"0",dim,17);W(457,100,"18",dim,17);
        for(let i=0;i<2;i++){
          const cap=i?q:p,c=i?gold:blue,s=i?-1:1;
          const mark=(n,r=62)=>[X-r*Math.cos(pi*n/18),Y+s*(7+r*Math.sin(pi*n/18))];
          P(line(60,t=>mark(18*t)),steel,2);
          for(let n=0;n<=18;n++)L(...mark(n,58),...mark(n,n%3?63:67),n%3?dim:c,1.8);
          C(...mark(cap),6.5,c,ink,1.4);
          if(cap)C(X,Y,cap*k,"none",c+"80",1.4);
          if(cap)P(line(50,t=>[X+cap*k*Math.cos(pi*t),Y+s*cap*k*Math.sin(pi*t)]),c,2.5);
          C(X,Y+s*cap*k,5,c,bg);
          if(tested){
            const phase=phi+(i?rad(pb):0),amp=i?b:g;
            const dx=amp*Math.cos(phase)-a*Math.cos(phi+rad(pa));
            const dy=amp*Math.sin(phase)-a*Math.sin(phi+rad(pa));
            const tx=X+k*dx,ty=Y-k*dy;
            L(X,Y,tx,ty,c,2.6);C(tx,ty,5,limit(i,cap),ink,1.2);
            L(tx,ty,X,ty,c,1,true);
          }
        }
        C(X,Y,3,ink,bg);
      }
    };
  });

  kit.field("sound-interference","録音地点で低い音を打ち消す",v=>{
    const [a,b,wavelength]=[[2,3,4],[4,3,2],[4,5,1.5]][v];
    const result=(gain,delay)=>{
      const ratio=gain*a/b,theta=2*pi*(b-a)/wavelength+rad(delay);
      const x=ratio*Math.cos(theta),y=ratio*Math.sin(theta);
      return {x,y,amplitude:Math.hypot(1+x,y)};
    };
    const level=i=>[27+6*i,162-18*i];
    const socket=i=>[130+26*clamp(i-4,0,4),40+26*Math.min(i,4,12-i)];
    const polar=(x,y,r,angle)=>[x+r*Math.cos(rad(angle)),y+r*Math.sin(rad(angle))];
    return {
      prompt:"同位相の点音源 A、B からマイクまでの距離はそれぞれ "+a+"、"+b+" m、波長は "+wavelength+" m です。振幅は距離に反比例し、初めの音源の振幅は同じです。B の振幅の倍率と位相の遅れを変え、マイクで完全に打ち消してください。",
      hint:"先に両方の到達振幅をそろえます。B の方が余計に進む波長数に 360° を掛け、発信時の遅れを足します。合計が半回転の奇数倍になるようにします。",
      why:"打ち消すには振幅が同じで位相が逆である必要があります。経路差が同じ別の場所にマイクを移しても、両方の到達振幅は同じですか。",
      axes:[{label:"B の振幅倍率",choices:range(.25,2,.25),rail:true,start:3},
        {label:"B の遅れ（°）",choices:range(0,330,30),rail:true,start:2}],
      gesture:"左の振幅端子から右の U 字形の遅延線につなぎます。0 から下へたどり、1 目盛りで周期の 1/12 ずつ遅れます。片端だけの変更もできます。測定後に右の受音盤を見ます。",
      action:"受信音を合成",
      aim(x,y,_,g){
        const near=(pin,n)=>{
          let best=22,slot=-1;
          for(let i=0;i<n;i++){
            const [u,v]=pin(i),d=Math.hypot(x-u,y-v);
            if(d<best){best=d;slot=i;}
          }
          return slot;
        };
        const i=near(level,8),j=near(socket,12);
        if(g.first){
          if(i<0&&j<0)return null;
          g.end=i>=0?0:1;g.slot=i>=0?i:j;
        }
        if(g.end==null)return null;
        // Patch the source gain to a tap of the lossless delay line.
        // Passing through the blank space in between cannot change a plug.
        if(g.end===0&&j>=0)return [[0,g.slot],[1,j]];
        if(g.end===1&&i>=0)return [[0,i],[1,g.slot]];
        if(i>=0)return [[0,i],[1,g.values[1]/30]];
        if(j>=0)return [[0,g.values[0]*4-1],[1,j]];
        return [[g.end,g.slot],[1-g.end,g.end?g.values[0]*4-1:g.values[1]/30]];
      },
      judge([gain,delay]){
        const {x,y,amplitude}=result(gain,delay),ok=amplitude<1e-8;
        return [ok,"合成振幅は A の到達振幅の "+F(Math.round(amplitude*1000)/1000)+" 倍です。"+(ok?"2 つのベクトルが打ち消し合いました。":Math.abs(Math.hypot(x,y)-1)>1e-7?"まず距離による振幅の差を補ってください。":"振幅はそろいました。伝わる間と発信時の遅れの合計を確かめてください。")];
      },
      motion:{ms:3150,labels:["二つの音源のベクトル","到達時の振幅に換算","距離による位相差を加算"]},
      draw({L,C,W,P,A,mint,dim,ink,gold,steel,blue,bg},[gain,delay],tested,replay=1){
        const i=4*gain-1,j=delay/30,[x,y]=level(i),[u,v]=socket(j);
        W(62,14,"B × "+gain,gold,17);W(211,14,delay+"° · "+j+"/12",ink,17);
        L(...level(0),...level(7),steel,8);
        for(let a=0;a<8;a++){
          const [p,q]=level(a);
          L(15,q,p,q,dim,2);C(p,q,6,bg,a===i?gold:dim);
        }
        for(let a=1;a<12;a++)L(...socket(a-1),...socket(a),a<=j?gold:steel,4);
        for(let a=0;a<12;a++)C(...socket(a),6,bg,a<=j?gold:dim);
        W(130,14,"0",dim,17);
        P(line(40,t=>{
          const r=1-t;
          return [r*r*r*x+3*r*r*t*104+3*r*t*t*105+t*t*t*u,r*r*r*y+3*r*r*t*(y+7)+3*r*t*t*(v+8)+t*t*t*v];
        }),mint,3.8);
        for(const p of [[x,y],[u,v]]){
          C(...p,8,gold,ink);C(...p,3,bg);
        }
        C(374,100,87,"none",steel);
        L(288,100,461,100,dim,1,true);L(374,15,374,185,dim,1,true);
        const scale=80/(1+2*Math.max(1,a/b)),adjust=Math.min(1,replay*2),turn=Math.max(0,2*replay-1);
        const theta=delay+360*(b-a)/wavelength*turn;
        // Offset collinear arrows so both directions remain readable.
        const gap=tested?14*clamp(1-3*Math.abs(Math.sin(rad(theta))),0,1):0;
        A(374,100-gap,374+scale,100-gap,blue,3);
        if(tested){
          const ratio=gain*a/(a+adjust*(b-a)),base=374+scale*adjust;
          const [px,py]=polar(base,100,scale*ratio,theta);
          if(turn>0)for(let j=0;j<10*turn;j++)C(...polar(base,100,scale*ratio,delay+36*(b-a)*j/wavelength),1.5,dim);
          if(gap>5)L(base,100-gap,base,100+gap,dim,1,true);
          A(base,100+gap,px,py+gap,gold,3);
          if(adjust===1){
            const sum=Math.hypot(px-374,py-100)/scale;
            if(sum>1e-8)A(374,100,px,py,mint,2);
            C(px,py,4,mint,bg);
            W(199,186,"Σ "+F(Math.round(1000*sum)/1000),mint,17);
          }
          W(69,186,"B/A "+F(ratio),gold,17);
        }
      }
    };
  });

  kit.field("polarization","偏光窓に暗号を浮かべる",v=>{
    const columns=[[0,60],[0,30],[60,120]][v];
    const illuminate=(angle,j)=>Math.round(100*50*Math.cos(rad(angle-columns[j]))**2)/100;
    const desired=[[[37.5,37.5],[0,37.5]],[[12.5,0],[50,37.5]],[[0,37.5],[37.5,0]]][v];
    return {
      prompt:"四つの窓にそれぞれ強度 100 の自然光が入ります。左右の列には透過軸が "+columns[0]+"°、"+columns[1]+"° の理想偏光板があり、その先に横長の偏光板を上下に一枚ずつ差し込みます。同じ種類も使えます。中央の明暗パターンを再現してください。",
      hint:"自然光が最初の層を通ると強度は半分になります。同じ段の 2 区画で、第 2 層の軸と左右それぞれの軸の角度差を求めてください。",
      why:"横に置いた 1 枚の膜に左右から異なる向きの偏光が届くため、模様ができます。窓全体を裏返して反対側から自然光を当てると、明るさは変わりますか。",
      axes:[{label:"上段の偏光板（°）",choices:range(0,150,30),start:2},{label:"下段の偏光板（°）",choices:range(0,150,30),start:2}],
      gesture:"右の棚から左の窓の上段か下段に偏光板をドラッグします。段から棚へ引く操作でも交換できます。照射後に中央の目標と各窓を比べてください。",
      action:"透過光を照合",
      aim(x,y,_,g){
        // A strip belongs to the entire row. Crossing the divider while
        // previewing a drop must restore the other row, even on a retouch.
        const card=(u,w)=>2*pick((w-36)/64,3)+pick((u-357)/79,2);
        const row=w=>Number(w>=100);
        if(g.x<194){
          const i=row(g.y);
          return [i,x>317?card(x,y):g.values[i]/30];
        }
        if(g.x<=317)return null;
        const chosen=card(g.x,g.y);
        return g.values.map((a,i)=>[i,x<194&&row(y)===i?chosen:a/30]);
      },
      judge(angles){
        const rows=angles.map(a=>[illuminate(a,0),illuminate(a,1)]);
        const matches=rows.map((r,i)=>r.every((x,j)=>x===desired[i][j]));
        return [matches.every(Boolean),"上段 "+rows[0].join(" / ")+"、下段 "+rows[1].join(" / ")+"。"+(matches.every(Boolean)?"4 か所の明るさが一致しました。":matches[0]?"上段を保ち、下段だけを調整してください。":matches[1]?"下段を保ち、上段だけを調整してください。":"最も暗い区画を探します。2 本の軸が直交するのはいつですか。")];
      },
      motion:{ms:3300,labels:["自然光を入射","縦の偏光板を下ろす","横の偏光板を差し込む"]},
      draw({L,R,W,C,A,steel,bg,ink,dim,gold,blue,mint},angles,tested,replay=1){
        const shade=value=>{
          const n=Math.round(240*Math.sqrt(value/100));
          return "rgb("+n+","+n+","+n+")";
        };
        const axis=(x,y,degrees,r,c,w)=>{
          const dx=r*Math.cos(rad(degrees)),dy=-r*Math.sin(rad(degrees));
          L(x-dx,y-dy,x+dx,y+dy,c,w);
        };
        const drop=clamp((replay-.06)/.35,0,1),insert=clamp((replay-.54)/.42,0,1);
        R(195,11,115,178,bg,mint,6);
        for(let i=0;i<2;i++){
          const y=55+90*i,col=clamp((156*drop-90*i)/66,0,1);
          R(7,y-39,177,78,bg,gold,7);
          W(32,y,angles[i]+"°",gold,17);
          for(let j=0;j<2;j++){
            const x=85+64*j,target=226+53*j,goal=desired[i][j];
            R(target-24,y-32,48,64,shade(goal),dim,4);
            W(target,y,goal,goal>=25?"#0b1523":"#ffffff",17);
            if(!tested){
              R(x-29,y-33,58,66,steel,dim,4);
              axis(x,y,columns[j],25,blue,6);
              axis(x,y,angles[i],21,gold,3);
              C(x,y,3,bg,ink);
              continue;
            }
            // A single strip enters from the right edge of both apertures.
            const row=clamp((122*insert-64*(1-j))/58,0,1),after=illuminate(angles[i],j);
            R(x-29,y-33,58,66,shade(100),dim,0);
            if(col>0)R(x-29,y-33,58,66*col,shade(50),"none",0);
            if(row>0)R(x+29-58*row,y-33,58*row,66,shade(after),"none",0);
            if(col>0&&col<1)L(x-29,y-33+66*col,x+29,y-33+66*col,blue,3);
            else if(row>0&&row<1)L(x+29-58*row,y-33,x+29-58*row,y+33,gold,3);
            if(col===0||(col===1&&!row)||row===1){
              const value=!col?100:!row?50:after;
              W(x,y,value,value>=25?"#0b1523":"#ffffff",17);
            }
          }
        }
        for(let n=0;n<6;n++){
          const x=357+79*(n%2),y=36+64*Math.floor(n/2),a=n*30;
          R(x-34,y-28,68,56,steel,dim,7);
          axis(x,y-10,a,13,gold,3);
          W(x,y+13,a+"°",ink,17);
          for(let i=0;i<2;i++)if(angles[i]===a){
            const r=y+(i?28:-28);
            L(x-24,r,x+24,r,gold,3.4);
          }
        }
        for(const y of [55,145])A(46,y+22,17,y+22,gold,2);
      }
    };
  });

  kit.field("thin-film","明暗を分ける偽造防止膜を作る",v=>{
    const [on,off]=[[600,400],[450,600],[480,600]][v];
    const phase=(d,n,w)=>2*pi*(3*d/w+(n<1.5?.5:0));
    const intensity=(d,n,w)=>Math.cos(phase(d,n,w)/2)**2;
    const h=d=>52+d*.19;
    return {
      prompt:"空気から屈折率 1.5 の膜へ垂直に入射します。基板と膜厚を選び、 "+on+" nm の反射を最も明るく、 "+off+" nm の反射を完全に暗くしてください。等振幅の反射光 2 本だけを考えます。",
      hint:"往復の光路長は膜厚の 3 倍です。屈折率の低い側から高い側へ進むと反射時に位相が反転します。2 つの境界で何回反転するか数えてください。",
      why:"光路差と 2 つの反射による位相差が明暗を決めます。基板だけを替えて下面での位相反転の有無を逆にすると、元の明暗はどう入れ替わりますか。",
      axes:[{label:"膜厚（nm）",choices:range(80,440,20),rail:true,start:2},
        {label:"基板の屈折率",choices:[1.3,1.8],start:v===2?1:0}],
      gesture:"左下で基板を選び、どちらかの位相盤を反時計回りに回すと厚く、時計回りで薄くなります。1 周で往復光路長が 1 波長分変わります。膜の下の金線を上下して微調整できます。",
      action:"膜に光を当てる",
      aim(x,y,values,g){
        const d=g.values[0];
        if(g.x<249){
          if(g.x<18||g.x>238)return null;
          if(g.y>=147&&g.y<=191)return [1,x<128?0:1];
          if(Math.abs(g.y-h(d))>16)return null;
          return [0,pick((d-80)/20+(y-g.y)/16,19)];
        }
        const cy=g.y<100?53:147,w=cy===53?on:off;
        const r=Math.hypot(x-299,cy-y),theta=Math.atan2(cy-y,x-299);
        if(g.first){
          if(r<18||r>47)return null;
          g.film=d;g.last=theta;
        }
        if(g.film==null)return null;
        // One turn adds a wavelength of round-trip optical path. Integrate
        // continuous angles before snapping so a slow drag never stalls.
        if(r<9)g.last=null;
        else{
          if(g.last!=null){
            const a=theta-g.last,turn=Math.atan2(Math.sin(a),Math.cos(a));
            if(Math.abs(turn)<.9*pi)g.film=clamp(g.film+turn*w/(6*pi),80,440);
          }
          g.last=theta;
        }
        return [0,pick((g.film-80)/20,19)];
      },
      judge([d,n]){
        const a=intensity(d,n,on),b=intensity(d,n,off),ok=a>1-1e-8&&b<1e-8;
        const pct=x=>F(Math.round(x*10000)/100)+"%";
        return [ok,on+" nm → "+pct(a)+"、"+off+" nm → "+pct(b)+"。"+(ok?"最初の波長では同位相で強め合い、次の波長では逆位相で打ち消し合いました。":a<1e-8&&b>1-1e-8?"明暗が逆です。下面の位相反転を確かめてください。":"往復の光路長をそれぞれの波長で割り、半周期のずれがあるか比べてください。")];
      },
      motion:{ms:3700,labels:["表面の反射を基準に","裏面の位相反転を確認","二つの反射光を重ねる"]},
      draw({L,R,C,W,A,P,steel,bg,dim,blue,gold,ink,mint,violet},[d,n],tested,replay=1){
        const y=h(d);
        R(19,52,218,y-52,"#225979",dim,0);
        R(19,y,218,184-y,n===1.3?steel:"#544273",dim,0);
        L(19,y,237,y,gold,4);C(120,y,9,gold,bg);
        L(115,y,125,y,bg,2);
        W(63,25,d+" nm",gold,17);
        for(const [j,m]of [1.3,1.8].entries()){
          const x=25+106*j,chosen=m===n;
          R(x,149,100,31,bg,chosen?gold:dim);W(x+50,164,"n = "+m,chosen?gold:ink,17);
        }
        A(142,10,142,49,ink,2);A(157,50,157,9,mint,2);
        if(tested){
          const yy=52+(y-52)*(1-Math.abs(2*replay-1));
          L(180,52,180,replay<.5?yy:y,ink,2);
          if(replay>=.5){
            L(180,y,195,y,ink,2);L(195,y,195,yy,violet,2);
            if(replay===1)A(195,52,195,9,violet,2);
          }
          C(replay<.5?180:195,yy,5,replay<.5?ink:violet,bg);
        }
        for(const [j,w] of [on,off].entries()){
          // The upper reflection already has a π shift. The lower one can add its own.
          const a=2*pi*(3*d*replay/w+(replay<.5||n<1.5?.5:0)),y=53+94*j;
          C(299,y,38,bg,dim,2.5);
          for(let i=0;i<12;i++){
            const a=pi*i/6,c=Math.cos(a),s=Math.sin(a),len=i%3?40:43;
            L(299+36*c,y-36*s,299+len*c,y-len*s,i%3?dim:ink,2);
          }
          const u=2*pi*3*d/w;
          C(299+39*Math.cos(u),y-39*Math.sin(u),6,gold,bg);
          const offset=tested?7*clamp((Math.cos(a)-.9)*10,0,1):0;
          A(299,y-offset,331,y-offset,mint,3);
          if(tested)A(299,y+offset,299+32*Math.cos(a),y+offset-32*Math.sin(a),violet,3);
          W(402,y-14,w+" nm",ink,17);
          R(353,y+10,99,12,steel);
          if(tested&&replay===1){
            const q=intensity(d,n,w);
            if(q>1e-8)R(353,y+10,99*q,12,j?violet:mint);
            W(402,y+34,F(Math.round(q*1e4)/100)+"%",ink,17);
          }
        }
      }
    };
  });

  kit.field("human-eye","模型眼の視力表を作る",v=>{
    const [min,max,threshold,near]=[[51,54,.2,false],[52,56,.24,false],[51.5,55,.3,true]][v];
    const required=d=>50+100/d,project=(d,h)=>2*h/d;
    const limit=100/((near?max:min)-50);
    const length=d=>331-2.4*d;
    return {
      prompt:"模型眼のレンズから網膜までの距離は 20 mm、屈折力の調節範囲は "+min+" ～ "+max+" D です。焦点が合う範囲で視標を "+(near?"最も近くに置きます":"最も遠くに置きます")+"。像の高さが少なくとも次の値になるように、最小の整数 mm で文字の高さを選んでください。 "+threshold+" mm。",
      hint:"物体距離は m で表します。焦点を合わせるのに必要な屈折力は 50 に物体距離の逆数を加えた値です。像と文字の高さの比は像距離を物体距離で割った値です。",
      why:"焦点が合う距離は調節範囲で決まり、像の大きさは倍率にも左右されます。視標を 2 倍遠ざけたとき、像を同じ大きさに保つには文字の高さをどうしますか。",
      axes:[{label:"視標までの距離（cm）",choices:range(10,120,5),rail:true,start:10},
        {label:"文字の高さ（mm）",choices:range(1,16),rail:true,start:4}],
      gesture:"金色の点を上下に引くと文字の高さだけが変わります。横に引くと視角に合わせて表ごと動き、高さは 1 mm 単位に丸めます。距離だけなら下の台を動かし、ピントと像の高さを別々に確かめよう。",
      action:"焦点を調整",
      aim(x,y,values,g){
        const [d,h]=g.values,sx=length(d),sy=129-6*h;
        if(g.first){
          if(g.y>=132&&g.y<=163&&g.x>=26&&g.x<=326)g.knob="rail";
          else if(Math.hypot(g.x-sx,g.y-sy)<=29)g.knob="letter";
        }
        if(g.knob==="rail")return [0,pick((length(10)-x)/12,23)];
        if(g.knob!=="letter")return null;
        const dx=travel(x,g.x,sx),dy=travel(y,g.y,sy);
        if(!g.motion&&Math.max(Math.abs(dx),Math.abs(dy))>=4.5)g.motion=Math.abs(dy)>Math.abs(dx)?"height":"angle";
        if(g.motion==="height")return [1,pick(h-1-dy/8.5,16)];
        if(!g.motion)return [1,h-1];
        // 同一視角要求 h/d 不變。超出印刷範圍時，整個滑座一起止動。
        const choices=range(10,120,5).filter(n=>Math.round(n*h/d)>=1&&Math.round(n*h/d)<=16);
        const next=clamp(d-5*Math.round(dx/12),choices[0],choices.at(-1));
        return [[0,(next-10)/5],[1,Math.round(next*h/d)-1]];
      },
      judge([d,h]){
        const p=required(d),size=project(d,h),focused=p>=min&&p<=max;
        const ok=focused&&d===limit&&size>=threshold&&project(d,h-1)<threshold;
        return [ok,"必要な屈折力は "+F(p)+" D。"+(!focused?"模型眼の調節範囲を超えています。":d!==limit?"焦点は合いましたが、指定された距離の限界には達していません。":"像の高さ "+F(size)+" mm。"+(ok?"条件を満たす最小の文字です。":size<threshold?"文字が小さ過ぎます。":"文字を 1 段階小さくしてみてください。"))];
      },
      motion:{ms:2750,labels:["視標から光路を追う","水晶体を通過","網膜上の像を確認"]},
      draw({L,C,R,W,P,dim,bg,gold,blue,ink,steel,mint,red},[d,h],tested,replay=1){
        const x=length(d),top=129-6*h;
        L(28,129,328,129,steel,1,true);
        P([[x,129],[x,top],[331,129]],steel,1.2,"#11293b",true);
        L(x,top,331,129,dim,1.6,true);
        C(331,129,4,blue);
        const letter=(x0,y0,k)=>{
          const sw=k*Math.min(3,1.15*h),w=k*(6+1.55*h);
          L(x0,y0,x0,y0+6*h*k,ink,sw);
          for(const i of [0,.5,1])L(x0,y0+i*6*h*k,x0+w*(i===.5?.7:1),y0+i*6*h*k,ink,sw);
        };
        L(x,top,x+11,top,gold,1.5);letter(x+10,top,1);
        C(x,top,7,gold,bg);
        L(x-4,top,x+4,top,bg,1.7);L(x,top-4,x,top+4,bg,1.7);
        if(h<=3){
          R(114,30,116,73,bg,steel,11);
          letter(138,66-9*h,3);W(201,66,"×3",dim,17);
        }
        L(31,145,318,145,dim,3);
        for(let j=10;j<=120;j+=5)L(length(j),145,length(j),j%20?151:155,dim,1.5);
        L(x,132,x,145,gold,4);R(x-11,138,22,14,blue,bg,4);
        W(112,178,d+" cm",gold,18);W(275,178,h+" mm",ink,18);
        // Enlarged eye inset. On-axis rays focus at q=1/(P−1/p).
        P(line(36,t=>[408+47*Math.cos(2*pi*t),99+70*Math.sin(2*pi*t)]),blue,2,bg,true);
        P(line(32,t=>[381+10*Math.cos(2*pi*t),99+49*Math.sin(2*pi*t)]),blue,2,steel,true);
        L(438,49,438,149,dim,5);
        if(tested){
          const p=clamp(required(d),min,max),q=50/(p-100/d),c=p===required(d)?mint:red;
          const enter=Math.min(1,replay*2),exit=Math.max(0,2*replay-1),height=14*project(d,h);
          for(const s of [-1,1]){
            L(351,99+s*33*(1-60/(57*d)),351+30*enter,99+s*33*(1-60*(1-enter)/(57*d)),c,2);
            if(exit>0){
              const u=381+57*exit,v=99+s*33*(1-exit/q);
              L(381,99+s*33,u,v,c,2);C(u,v,2,c);
            }
          }
          L(351,99-30*height/57,351+30*enter,99-30*(1-enter)*height/57,gold,1.8);
          if(exit>0)L(381,99,381+57*exit,99+exit*height,gold,1.8);
          if(exit===1&&p===required(d)){
            L(438,99,438,99+height,gold,5);C(438,99,3,c);
            W(407,182,"h′ "+F(project(d,h))+" mm",gold,17);
          }
          if(enter===1)W(260,15,F(p)+" D",c,17);
          if(exit===1)W(108,15,"q = "+F(20*q)+" mm",c,17);
        }
      }
    };
  });

  kit.field("brewster-angle","反射のない出口を狙う",v=>{
    const [n1,n2,below,above]=[[1.5,1,12,8],[1,1.5,12,12],[4/3,1,16,12]][v];
    const trace=x=>{
      const i=Math.atan(x/below),s=n1*Math.sin(i)/n2;
      if(s>=1)return null;
      const r=Math.asin(s),a=n2*Math.cos(i),b=n1*Math.cos(r);
      return {r,hit:above*Math.tan(r),power:((a-b)/(a+b))**2};
    };
    const name=n=>n===4/3?"4/3":String(n);
    return {
      prompt:"下と上の媒質の屈折率は順に "+name(n1)+"、"+name(n2)+" です。下方 "+below+" cm から p 偏光を境界の中心に向けます。受光器は上方 "+above+" cm にあります。両方を動かし、反射をゼロにして屈折光を受けてください。",
      hint:"反射がゼロのとき、入射角の正接は上側の屈折率を下側の屈折率で割った値です。屈折角は入射角の余角です。",
      why:"ブリュースター角は光の進む向きで変わります。光源と受光器を入れ替えると、元の入射角と屈折角はどう入れ替わりますか。",
      axes:[{label:"光源を左へ（cm）",choices:range(2,22,2),rail:true,start:2},
        {label:"受光器を右へ（cm）",choices:range(2,22,2),rail:true,start:4}],
      gesture:"左下から右上へ予想する光路を描きます。両端の向きは境界面の中心から測り、腕を別々に回すこともできます。右下の短い破線が反射方向です。実験後は緑の屈折光を見よう。",
      action:"反射を確認",
      aim(x,y,values,g){
        const side=(u,w)=>{
          if(Math.hypot(u-240,w-100)<30)return null;
          if(w>105&&u>=110&&u<240)return 0;
          if(w<95&&u>=240&&u<=371)return 1;
          return null;
        };
        const setting=(i,u,w)=>{
          const h=i?above:below,d=Math.abs(w-100);
          // On a physical rail, sideways motion should not amplify a
          // small vertical touch error. Away from it, follow the ray.
          return pick(Math.abs(d-5*h)<=6?Math.abs(u-240)/10-1:Math.abs(u-240)*h/(2*Math.max(d,1))-1,11);
        };
        if(g.first){
          g.arm=side(g.x,g.y);
          if(g.arm!=null)g.from=setting(g.arm,g.x,g.y);
        }
        if(g.arm==null)return null;
        const i=side(x,y);
        if(i==null)return [g.arm,g.from];
        if(i===g.arm)return [i,setting(i,x,y)];
        return [[g.arm,g.from],[i,setting(i,x,y)]];
      },
      judge([x,u]){
        const beam=trace(x);
        if(!beam)return [false,"全反射が起き、屈折光がありません。光源を法線に近づけてください。"];
        const dark=beam.power<1e-10,ok=dark&&Math.abs(beam.hit-u)<1e-8;
        return [ok,"反射 "+F(Math.round(beam.power*1e6)/1e4)+"%。"+(ok?"反射が消え、受光器にも届きました。":!dark?"まず反射光と屈折光が直交するように調整してください。":beam.hit>u?"屈折光は受光器の右に届きます。":"屈折光は受光器の左に届きます。")];
      },
      motion:{ms:2650,labels:["入射光線を追う","境界面に到達","反射光と受光を確認"]},
      draw({L,R,C,W,P,A,gold,blue,ink,mint,dim,steel,bg},[x,u],tested,replay=1){
        const low=100+below*5,top=100-above*5,a=240-5*x,b=240+5*u;
        R(8,100,464,93,"#183e55","none",0);L(8,100,472,100,blue,2);
        L(240,13,240,189,dim,1.5,true);
        L(118,low,240,low,dim,3);L(240,top,362,top,dim,3);
        for(let z=1;z<=11;z++){
          L(240-10*z,low+2,240-10*z,low+7,dim,1.3);
          L(240+10*z,top-2,240+10*z,top-7,dim,1.3);
        }
        // 兩臂以界面交點為支點，虛線只表示預測與對稱方向，不預畫折射結果。
        const ray=(angle,d,s)=>[240+s*d*Math.sin(angle),100-s*d*Math.cos(angle)];
        const i=Math.atan(x/below),r=Math.atan(u/above);
        for(const [s,a,c]of [[-1,i,gold],[1,r,blue]]){
          P(line(28,t=>ray(a*t,33,s)),c,2);
          C(...ray(a,33,s),4,c,bg);
        }
        L(240,100,b,top,blue,1.7,true);
        L(240,100,240+50*Math.sin(i),100+50*Math.cos(i),dim,1.6,true);
        C(240,100,4,ink,bg);
        const approach=tested?Math.min(2*replay,1):1,exit=Math.max(0,2*replay-1);
        A(a,low,a+(240-a)*approach,low+(100-low)*approach,gold,3);C(a,low,8,gold,bg);
        R(b-9,top-9,18,18,steel,blue);C(b,top,5,blue);
        W(61,74,"n = "+name(n2),ink,17);W(61,125,"n = "+name(n1),ink,17);
        W(60,169,x+" cm",gold,18);W(426,top,u+" cm",blue,18);
        if(tested){
          const beam=trace(x);
          if(exit>0&&(!beam||beam.power>1e-10))A(240,100,240+5*x*exit,100+(low-100)*exit,dim,2);
          if(exit===1)W(78,29,"Rₚ = "+F(beam?Math.round(beam.power*1e6)/1e4:100)+"%",ink,17);
          if(beam){
            const k=Math.min(1,148/(5*beam.hit));
            L(240,100,240+5*k*beam.hit*exit,100+(top-100)*k*exit,mint,2.5);
            if(k===1&&exit===1){
              C(240+5*beam.hit,top,4,mint,bg);
              if(Math.abs(beam.hit-u)<1e-8)C(b,top,12,"none",mint,2);
              if(beam.power<1e-10){
                const s=14*Math.sin(beam.r),c=14*Math.cos(beam.r);
                P([[240+s,100-c],[240+s+c,100+s-c],[240+c,100+s]],mint,2);
              }
            }
          }
        }
      }
    };
  });
})(window.ProbeLab);
