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


  kit.field("relative-motion","車上の最短の雨よけ",v=>{
    const [wind,lo,hi]=[[1,-2,5],[-3,-1,5],[4,-4,3]][v];
    // In the moving frame, trace each drop backwards from the detector.
    const hit=u=>(u-wind)/2,X=x=>240+44*x;
    return {
      prompt:"地面から見た雨の速度は下向き 4 m/s、右向き成分 "+wind+" m/s。試験車は毎回 "+lo+" ～ "+hi+" m/s の範囲のどれかの速度で等速走行し、右向きが正です。車上のセンサーの真上 2 m のレールに、どの速度でも雨を防げる最短の雨よけを付けてください。",
      hint:"車から見た雨の水平速度は雨の水平速度から車速を引いた値です。センサーの位置から雨の通り道を 0.5 秒さかのぼり、レールを通った位置を探します。最低速と最高速の両方を考えます。",
      why:"最短の雨よけの長さは車速の範囲で決まります。右向きの風が強まると、雨よけを伸ばす必要がありますか、それとも移動だけで足りますか？",
      axes:["左端（m）","右端（m）"].map((label,i)=>({label,choices:range(19,-4.5,.5),rail:true,start:i?12:5})),
      gesture:"レール上で両端の留め具を動かしてください。センサーの真上が原点です。",action:"雨を降らす",
      aim(x,y,[a,b],g){
        const [p,q]=g?.values||[a,b],u=from(g,x,y)[0];
        return [(u<X((p+q)/2))===(p<=q)?0:1,tick((x-42)/22,18)];
      },
      judge([a,b]){
        if(b<=a)return [false,"左端が右端より左になるように留め具を離してください。"];
        const ok=a===hit(lo)&&b===hit(hi),dry=a<=hit(lo)&&b>=hit(hi);
        if(ok)return [true,"最低速と最高速での雨とレールの交点は "+hit(lo)+"、"+hit(hi)+" m。"+"両端でぴったり雨を防げます。"];
        return [false,"左右の端で雨筋より先まで覆う長さは順に "+(hit(lo)-a)+"、"+(b-hit(hi))+" m。"+(dry?"雨を防げますが余分な部分があります。":"負の値は雨が入ることを示します。"+"雨が通り抜けた線から留め具を動かす向きを考えてください。")];
      },
      motion:{ms:3250,labels:["検出点から逆にたどる","車速を下限にする","車速を上限にする"]},
      draw({L,R,C,P,A,W,ink,dim,steel,bg,mint,blue,gold,red},[a,b],tested,phase=1){
        R(137,137,206,28,steel,dim,5);for(const x of [174,307])C(x,171,11,bg,ink,3);
        C(240,137,7,gold,ink,2);L(240,49,240,128,dim,1.5,"4 4");
        L(25,49,455,49,dim,4);
        for(const i of range(19,-4.5,.5))C(X(i),49,2,bg);
        if(a<b){
          R(X(a),41,X(b)-X(a),15,blue,ink,3);
          for(let i=0;i<2*(b-a);i++)L(X(a+.5*i)+3,54,X(a+.5*i)+11,43,ink,1.5);
        }
        for(const [i,z]of [a,b].entries()){
          C(X(z),49,7,i?gold:mint,bg,2);W(102+276*i,21,z+" m",i?gold:mint,17);
        }
        W(240,21,"0",dim,17);
        if(tested)for(const [i,u] of [lo,hi].entries()){
          // Both extremes traced upstream in the car's frame, never through a roof.
          const f=min(1,2*phase-i);
          if(f<=0)continue;
          const x=hit(u),c=a<b&&a<=x&&b>=x?mint:red;
          L(240,137,X(x*f),137-88*f,c,2,"5 4");
          C(X(x*f),137-88*f,5,c,bg,1.5);
          if(f===1)C(X(x),49,9,"none",c,2);
        }
        W(240,154,lo+" ～ "+hi+" m/s",ink,17);
      }
    };
  });

  kit.field("incline","帰りの速さを撮るカメラ",v=>{
    const [u,mu,s]=[[4,.25,.4],[6,.5,.6],[8,.25,.8]][v];
    const stop=u*u/(2*(6+8*mu)),back=8*s>=6?0:sqrt(2*stop*(6-8*mu));
    const mark=d=>[37+44*d,169-33*d];
    const dial=w=>rad(150+40*w);
    return {
      prompt:"物体が斜面を "+u+" m/s で上ります。sinθ＝0.6、cosθ＝0.8、μₖ＝"+mu+"、μₛ＝"+s+"、g＝10 m/s²。最高点までの斜面に沿った距離を示し、下端に戻る速さを誤差 0.09 m/s 以内で予測してください。戻らない場合は 0 です。",
      hint:"上る間は重力の斜面方向の成分と摩擦力が同じ向きです。止まったら、静止摩擦でその場にとどまれるか調べます。滑り下りる場合の摩擦力は上りと逆向きです。",
      why:"上るときの加速度が同じでも、止まった後で戻るかは静止摩擦で決まります。上った距離だけで最大静止摩擦力は分かりますか？",
      axes:[{label:"斜面に沿う距離（m）",choices:range(20,.2,.2),rail:true,start:6},{label:"帰り（m/s）",choices:range(31,0,.2),rail:true,start:10}],
      gesture:"旗を斜面に沿って動かし、右の速度計の針を回してください。",action:"上らせる",
      aim(x,y,z,g){
        if(from(g,x,y)[0]<246)return [0,tick(((x-37)*.8+(169-y)*.6)/11-1,19)];
        const a=atan2(y-108,x-354)*180/PI;
        return [1,tick(((a+240)%360-30)/8,30)];
      },
      judge([d,w]){
        const ok=close(d,stop)&&abs(w-back)<=.09+1e-8;
        return [ok,"上りの減速度は "+fmt(6+8*mu)+" m/s²、最大静止摩擦力を質量で割ると "+fmt(8*s)+" m/s²。"+(ok?back?"帰りの速さを捉えました。":"物体は斜面にとどまります。":!close(d,stop)?"まず上りの減速度で最高点を探してください。":"静止摩擦の上限を質量で割って 6 m/s² と比べ、帰りの速さを計算する必要があるか判断してください。")];
      },
      motion:{ms:3200,labels:["物体が斜面を上る","静止摩擦を調べる","戻りの速さを照合"]},
      draw({P,L,C,A,W,dim,bg,mint,gold,blue,ink,steel},[d,w],tested,phase=1){
        P([[37,169],[213,37],[213,169]],dim,2,steel,true);
        for(const a of range(21,0,.2)){const [x,y]=mark(a);L(x,y,x+3,y+4,ink,1);}
        const [x,y]=mark(d);
        L(x,y,x,y-20,gold,2.5);P([[x,y-20],[x-17,y-16],[x,y-11]],gold,1,gold,true);C(x,y,6,gold,bg,2);
        W(160,145,d+" m",ink,17);
        const f=min(1,phase*2),q=max(0,2*phase-1);
        if(tested){
          // Rescale each leg separately. The friction direction changes at the apex.
          const [a,b]=mark(stop*(f*(2-f)-(back?q*q:0)));
          const [h,k]=mark(stop);
          if(f===1)C(h,k,9,"none",mint,3);
          P([[a-7.2,b+5.4],[a+7.2,b-5.4],[a-.6,b-15.8],[a-15,b-5]],ink,1.5,mint,true);
          const speed=u*(1-f)-back*q;
          if(abs(speed)>.1)A(a-13,b-18,a-13+6.4*speed,b-18-4.8*speed,mint,2.5);
          if(q>0&&!back){
            // After stopping, static friction exactly balances the downslope force.
            A(h-37,k+43,h-37+24*q,k+43-18*q,mint,2.5);
            A(h-6,k+34,h-6-24*q,k+34+18*q,gold,2.5);
          }
        }
        C(354,108,77,bg,steel,5);
        for(const s of range(31,0,.2)){const a=dial(s);L(354+64*cos(a),108+64*sin(a),354+72*cos(a),108+72*sin(a),dim,close(s,round(s))?3:1);}
        const a=dial(w),p=354+59*cos(a),yTip=108+59*sin(a);
        L(354,108,p,yTip,blue,3);C(p,yTip,7,blue,ink,2);if(tested&&f===1){
          const k=dial(back*q);
          L(354,108,354+65*cos(k),108+65*sin(k),mint,2.5);
          C(354+65*cos(k),108+65*sin(k),4,mint);
          W(354,14,fmt(back*q)+" m/s",mint,17);
        }
        C(354,108,6,ink);W(354,151,w+" m/s",ink,17);
      }
    };
  });

  kit.field("stacked-block-friction","板の中央で同じ速度に",v=>{
    const [u,w]=[[5,1],[-1,3],[0,-2]][v],a=Math.sign(u-w),t=abs(u-w)/4;
    const slip=(u-w)*t-2*a*t*t,travel=w*t+a*t*t/2;
    return {
      prompt:"質点とみなす 1 kg の小片が "+u+" m/s で長さ 5 m、質量 3 kg の板の上を滑ります。板の初速は "+w+" m/s、机は滑らかで μₖ＝0.3、g＝10 m/s²。板の中心は原点から出発します。同速になるとき小片が板の中央に来るよう初期位置を決め、そのときの板の中心を机上に示してください。",
      hint:"摩擦力は等大逆向きですが加速度の大きさは異なります。まず相対速度がゼロになる時間を求め、次に相対的な滑りと板の変位を別々に計算します。",
      why:"同速になると相対速度はゼロでも板の中心は動いています。両方の初速に 1 m/s を加えると、どの目印を変える必要がありますか？",
      axes:[{label:"初期位置（m）",choices:range(11,-2.5,.5),rail:true,start:5},{label:"机上の位置（m）",choices:range(49,-3,.125),rail:true,start:24}],
      gesture:"板に小片を置き、下の机上でセンサーを動かしてください。右が正です。",action:"放す",
      aim(x,y,z,g){return from(g,x,y)[1]<106?[0,tick((x-240)/29.5+5,10)]:[1,tick((x-240)/7.375+24,48)];},
      judge([p,z]){
        const off=p+slip,ok=close(off,0)&&close(z,travel);
        return [ok,"板が十分長ければ同速まで "+t+" s、その間の相対変位は "+slip+" m。"+(ok?"センサーが板の中心と合いました。":!close(off,0)?abs(off)>2.5?"小片が先に板から落ちます。初期位置を変えてください。":"まず滑る分だけ逆側にずらしておいてください。":"摩擦で板の速度も変わることに注意してください。")];
      },
      motion:{ms:2900,labels:["初速を比べる","板とのずれを追う","板の中心を照合"]},
      draw({L,R,A,C,W,ink,steel,blue,mint,gold,dim,bg,red},[p,z],tested,phase=1){
        // Stop the contact model at the edge even when the chosen start is too close.
        const edge=abs(p+slip)>2.5;
        const end=edge?t-sqrt(t*t-(2.5-a*p)/2):t;
        const now=tested?phase*end:0;
        const board=w*now+a*now*now/2,block=p+u*now-1.5*a*now*now;
        // Keep the table and fixed receiver still throughout a replay.
        const extent=tested?abs(w*end+a*end*end/2)+2.5:2.5;
        const X=x=>240+x*min(59,211/extent);
        R(X(board-2.5),72,X(5)-X(0),24,steel,ink,4);
        L(240,58,240,156,dim,2,"4 4");
        R(X(block)-14,50,28,22,blue,ink,3);
        const high=u-3*a*now,low=w+a*now;
        if(high)A(X(block),39,min(471,max(9,X(block)+12*high)),39,blue,2);
        if(low)A(X(board),84,X(board)+12*low,84,ink,2);
        L(47,153,433,153,steel,4);for(const [i,d]of range(49,-3,.125).entries())L(X(d),151,X(d),i%2?155:159,dim,i%2?1:1.5);
        R(X(z)-11,142,22,19,gold,ink,4);L(X(z),114,X(z),142,gold,2);
        W(130,179,p+" m",blue,17);W(348,179,z+" m",gold,17);
        if(tested){
          const h=X(board),k=X(block),c=edge&&phase===1?red:blue;
          L(h,68,h,150,mint,2,"3 4");C(h,126,5,mint,ink,2);
          L(h,111,k,111,c,2);C(k,111,6,c,bg,2);
          W(240,18,fmt(now)+" s",ink,17);
          if(edge&&phase===1)C(k,61,18,"none",red,2);
        }
      }
    };
  });

  kit.field("two-rope-equilibrium","風を受ける照明とおもりかご",v=>{
    const [wind,w]=[[10,20],[-7,26],[8,31]][v];
    const sum=(l,r)=>[wind-4*l+3*r,3*l+4*r-w];
    return {
      prompt:"照明の重さは "+w+" N、風の力の右向き成分は "+wind+" N。左右の糸が理想的な定滑車を通り、各端におもりをつるします。照明から滑車までの水平距離と高さの比は順に 4∶3、3∶4。1 個 5 N のおもりを両方のかごに配り、照明を静止させてください。",
      hint:"静止するとき糸の張力はかごの総重量に等しくなります。左に 1 個足すと左に 4 N、上に 3 N 多く引きます。右の場合はどうですか？",
      why:"鉛直に近い糸は大きな上向き成分を提供できます。風向きが逆になったら、かごを入れ替えるだけでつり合いますか？",
      axes:["左かご（個）","右かご（個）"].map(label=>({label,choices:range(6,1),start:2})),
      gesture:"両端のかごで上に積み、下へ動かしておもりを外してください。",action:"つり合いを検証",
      aim(x,y,z,g){return [from(g,x,y)[0]<239?0:1,tick((157-y)/17,5)];},
      judge([l,r]){
        const [x,y]=sum(l,r),ok=!x&&!y;
        return [ok,"両方のかごが静止するとき、照明に働く合力の右向きと上向きの成分は "+x+"、"+y+" N。"+(ok?"両方向でつり合いました。":x?"まず両方の糸の水平成分の差で風の力を打ち消してください。":"左右がつり合ったまま両方のかごを調整し、上向き成分を確認してください。")];
      },
      motion:{ms:3550,labels:["ランプの力の図から","張力の矢印をつなぐ","風と重力を加える"]},
      draw({C,R,W,L,A,P,mint,blue,gold,dim,steel,ink,bg},[l,r],tested,phase=1){
        for(const [x,y,side,k,c] of [[103,34,-1,l,blue],[323,24,1,r,mint]]){
          const h=x+14*side;
          L(239,136,x,y,c,3);L(h,y,h,167,c,2);
          C(x,y,14,steel,c,2);C(x,y,5,bg,dim,2);
          R(h-29,165,58,7,steel,ink,2);
          for(let i=0;i<k;i++)R(h-22,149-17*i,44,15,c,ink,3);
          W(h+side*47,68,5*k+" N",c,17);
        }
        P([[228,137],[250,137],[264,157],[214,157]],ink,2,steel,true);
        C(239,136,5,ink);C(239,167,7,gold);
        A(239,119,239+wind*5,119,gold,2.5);
        if(tested){
          // Construct the force polygon at one common scale. The lamp remains fixed.
          let h=220,k=76;
          C(h,k,4,ink);
          for(const [i,[x,y,c]] of [[-4*l,3*l,blue],[3*r,4*r,mint],[wind,0,gold],[0,-w,ink]].entries()){
            const f=min(1,4*phase-i);
            if(f<=0)break;
            const a=h+1.56*x*f,b=k-1.56*y*f;
            if(hypot(a-h,b-k)>8)A(h,k,a,b,c,2.5);else L(h,k,a,b,c,2.5);
            h=a;k=b;
          }
          if(phase===1){
            if(hypot(h-220,k-76)>.1)L(h,k,220,76,ink,2,"3 3");
            else C(220,76,9,"none",mint,2);
          }
        }
      }
    };
  });

  kit.field("lever-machine","二段プレスのばね柱",v=>{
    const [input,output]=[[15,35],[30,20],[28,12]][v];
    const X=x=>80+32*x,Y=z=>65+4*z;
    const torque=(p,d)=>[5*d*p-input*10,5*d*(10-p)-output*10];
    return {
      prompt:"質量を無視できる長さ 10 マスの棒が 2 本あり、上の左端と下の右端に回転軸があります。上の棒の右端に下向き "+input+" N、下の棒の左端に上向き "+output+" N が働きます。中央の鉛直ばねを動かし、縮みを調整して両方の棒をつり合わせてください。k＝5 N/cm。",
      hint:"ばねは上の棒を上に、下の棒を同じ強さで下に押します。腕の長さはそれぞれの回転軸から測ります。2 式を足すとどちらの未知数が消えますか？",
      why:"上下の棒でそれぞれモーメントがつり合います。ばねを上の棒の支点に近づけると、同じ入力で出力は大きくなりますか、小さくなりますか？",
      axes:[{label:"左端から（マス）",choices:range(9,1),rail:true,start:4},{label:"縮み（cm）",choices:range(11,2),rail:true,start:3}],
      gesture:"ばね柱のスリーブを動かしてください。左右で取り付け穴、上下で予圧を変えます。",action:"加圧",
      aim(x,y){return [[0,tick((x-112)/32,8)],[1,tick((y-73)/4,10)]];},
      judge([p,d]){
        const [a,b]=torque(p,d),ok=!a&&!b;
        return [ok,"上と下の棒で、ばねによるモーメントの大きさから外力のモーメントの大きさを引くと "+a+"、"+b+" N·マス。"+(ok?"両方の棒がつり合いました。":a+b?"2 つの差の合計がゼロになっていません。まず縮みを調整してください。":"合計は合いました。柱を動かして腕の長さを配分してください。")];
      },
      motion:{ms:3000,labels:["二つの支点を探す","上の腕の長さを測る","下の腕は右から測る"]},
      draw({R,L,C,S,W,A,mint,gold,ink,blue,bg,dim,steel},[p,d],tested,phase=1){
        const x=X(p),y=Y(d);
        for(const [i,t]of [[0,53],[10,147]]){
          R(66,t-7,348,14,steel,ink,4);
          for(let j=1;j<=9;j++)C(X(j),t,3,bg);
          C(X(i),t,12,bg,gold,3);C(X(i),t,4,ink);
        }
        L(x,61,x,y,dim,10);S(x,y,x,139,5,11,mint);R(x-16,y-5,32,10,mint,ink,3);
        A(400,14,400,45,gold,3);W(331,20,input+" N",gold,17);
        A(80,186,80,155,gold,3);W(151,180,output+" N",gold,17);
        const k=x<240?334:148;
        W(k,85,tested&&phase>=.5?5*d+" × "+p:p+"/10",blue,17);
        W(k,115,tested&&phase===1?5*d+" × "+(10-p):d+" cm",mint,17);
        if(tested){
          W(40,100,d*5+" N",ink,17);
          for(const [i,pivot,h,s] of [[0,80,36,-1],[1,400,164,1]]){
            const f=max(0,min(1,phase*2-i)),edge=pivot+f*(x-pivot);
            L(pivot,h-5,pivot,h+5,blue,2);L(pivot,h,edge,h,blue,3);
            if(f)C(edge,h,4,mint);
            if(f===1)A(x+(x<240?-21:21),100+s*6,x+(x<240?-21:21),100+s*38,mint,3);
          }
        }
      }
    };
  });

  kit.field("momentum-cons","球を受け取るそりの折れ線",v=>{
    const [u,a,b]=[[3,-3,-7],[-2,4,4],[2,2,-2]][v];
    const first=(2*u+a)/3,last=(3*first+b)/4;
    const Y=x=>123-15*x;
    return {
      prompt:"滑らかな氷上で 2 kg のそりが原点から "+u+" m/s で出発します。1 秒後と 2 秒後に 1 kg の球を 1 個ずつ受け取ります。球の元の水平速度は順に "+a+"、"+b+" m/s。2 秒後と 3 秒後のそりの位置を補ってください。",
      hint:"球を受け取るたびに総質量が増えます。水平方向の運動量保存則で受け取り直後の速度を求め、1 秒ごとの変位を前の位置に足します。",
      why:"折れ線が水平になるのは何を意味しますか？2 個目の球がそりと同じ速度なら、受け取った瞬間に位置のグラフは折れ曲がりますか？",
      axes:["2 s（m）","3 s（m）"].map(label=>({label,choices:range(11,-4),rail:true,start:4})),
      gesture:"時間のグラフの最後の 2 本の縦線上で軌跡を補ってください。上に行くほど位置が増えます。",action:"球を受け取る",
      aim(x,y){return [x<357?0:1,tick((183-y)/15,10)];},
      judge([p,q]){
        const ok=p-u===first&&q-p===last;
        return [ok,"折れ線から求めた各受け取り後の運動量は "+3*(p-u)+"、"+4*(q-p)+" kg·m/s。"+(ok?"2 回とも運動量保存則に合います。":p-u!==first?"まず元のそりと最初の球の運動量を足してください。":"2 回目はすでに受け取った球も含めてください。")];
      },
      motion:{ms:3450,mid:0.6666666666666666,labels:["そりが原点を離れる","二つ目の球を受ける","最後の変位を比べる"]},
      draw({C,L,P,W,blue,mint,gold,ink,bg,steel,dim},[p,q],tested,phase=1){
        for(let i=0;i<=10;i++)L(46,Y(i-4),438,Y(i-4),i===4?dim:steel,1);
        for(let i=0;i<=3;i++){
          const x=57+120*i;L(x,33,x,183,i<2?steel:dim,2);W(x,16,i+" s",ink,17);
        }
        for(const x of [-4,0,6])W(25,Y(x),x,dim,17);
        const p1=[177,Y(u)],p2=[297,Y(p)],p3=[417,Y(q)];
        L(57,Y(0),...p1,blue,3);C(...p1,5,blue,ink,2);P([p1,p2,p3],mint,3);
        for(const k of [p2,p3])C(...k,7,mint,bg,2);
        if(tested){
          const t=3*phase,speeds=[u,first,last];
          let a=57,b=Y(0);
          for(let j=0;j<3&&j<=t;j++){
            const f=min(1,t-j),x=a+120*f,y=b-15*speeds[j]*f;
            W(117+120*j,16,(2+j)+" kg",gold,17);
            L(a,b,x,y,gold,2.5);C(a,b,4,gold,bg,1);
            a=x;b=y;
          }
          C(a,b,6,gold,ink,2);
        }
      }
    };
  });

  kit.field("multistage-rocket","分離後の空の機体の質量",v=>{
    // First-stage dry mass no longer contributes during the second burn.
    const signal=(a,b)=>[2*Math.log((10+a+b)/(5+a+b)),2*Math.log((5+b)/(2+b))];
    const logged=signal(...[[3,2],[1,4],[5,1]][v]).map(k=>Number(k.toFixed(3)));
    return {
      prompt:"理想的な 2 段式探査機の搭載物は 2 kg、燃料は 5、3 kg、相対排気速度はともに 2 km/s。使い切った段は衝撃なしで分離します。空の各段の質量を復元してください。速度増分は順に "+logged.join("、")+" km/s、誤差はそれぞれ 0.001 以内です。",
      hint:"各段の速度増分＝2 ln(その段の初期質量／最終質量)。最終質量には分離直前の空の機体も含みます。2 段目から逆算し、次に 1 段目を計算します。",
      why:"同じ質量の部品を 1 段目から 2 段目に移すと、どちらの速度増分が先に変わりますか？なぜですか？",
      axes:["空の 1 段目（kg）","空の 2 段目（kg）"].map((label,i)=>({label,choices:range(5,1),start:i?2:1})),
      gesture:"両段の外装を左右に引いてください。金色の燃料と上部の搭載物は固定です。",action:"記録と照合",
      aim(x,y,z,g){return [from(g,x,y)[1]<108?1:0,tick((abs(x-163)-44)/12,4)];},
      judge([a,b]){
        const [f,s]=signal(a,b),ok=abs(f-logged[0])<=.00100001&&abs(s-logged[1])<=.00100001;
        return [ok,"各段の速度増分は "+f.toFixed(4)+"、"+s.toFixed(4)+" km/s。"+(ok?"記録と一致しました。":abs(s-logged[1])>.00100001?"まず空の 2 段目を調整してください。":"2 段目は一致しました。空の 1 段目だけを変えてください。")];
      },
      motion:{ms:3500,labels:["最初の質量を確かめる","第1段の燃料を使い切る","第2段の増速を照合"]},
      draw({R,P,C,L,W,mint,gold,ink,blue,dim,bg,steel},[a,b],tested,phase=1){
        // Each half runs from full to empty. Dry stage separation itself adds no Δv.
        const burn=tested?phase*2:0;
        if(tested){
          const mass=burn<1?10+a+b-5*burn:burn<2?5+b-3*(burn-1):2;
          W(350,186,fmt(mass)+" kg",ink,17);
        }
        P([[133,47],[144,23],[163,15],[182,23],[193,47]],ink,1.5,steel,true);W(163,35,"2 kg",ink,17);
        for(const [i,k,y,c]of [[0,a,burn>=1?149:143,mint],[1,b,burn>=2?80:77,blue]]){
          const w=32+12*k,m=i?3:5,h=i?5+b:10+a+b,f=max(0,min(1,burn-i));
          const remaining=m*(1-f),empty=f===1;
          R(163-w,y-28,2*w,56,empty?steel:c,empty?dim:ink,7);
          R(131,y-21,64,42,bg,empty?dim:ink,4);
          if(!empty){
            R(133,y+16-8*(1-f),60,8*(1-f),gold,gold,1);
            W(163,y-4,Number(remaining.toFixed(1))+" kg",gold,17);
            L(169+w,y,285,y,c,2,"5 4");C(163+w,y,7,c,ink,2);
          }else W(163,y,"0 kg",dim,17);
          W(358,y-10,(i+1)+" · "+k+" kg",c,17);
          if(tested&&burn>=i)W(358,y+14,(2*Math.log(h/(h-m*f))).toFixed(4)+" km/s",ink,17);
        }
      }
    };
  });

  kit.field("crumple-zone","緩衝材に残ったへこみ",v=>{
    const [u,f,w]=[[4,160,2],[3,100,1],[5,200,3]][v];
    const X=x=>48+13*x;
    const work=(d,r)=>[f*d/200,f*(d-r)/200];
    return {
      prompt:"質量 2 kg の模型車が "+u+" m/s で緩衝材を押し込みます。力はゼロから直線的に "+f+" N まで増え、反発時には直線的にゼロに戻り、車は "+w+" m/s で離れます。他の損失を無視し、最大圧縮量と残るへこみを復元してください。",
      hint:"力と圧縮量のグラフの下の面積が仕事です。圧縮で元の運動エネルギーを吸収し、反発時には一部だけを返します。その部分はどの三角形ですか？",
      why:"2 本の線の間の面積は戻らないエネルギーに対応します。ピークを変えずに残るへこみを浅くすると、反発時の速さはどうなりますか？",
      axes:[{label:"最大圧縮（cm）",choices:range(26,5),rail:true,start:9},{label:"残るへこみ（cm）",choices:range(30),rail:true,start:8}],
      gesture:"上のピークを動かし、下の線上で反発終了点を調整してください。",action:"圧縮試験",
      aim(x,y,z,g){return from(g,x,y)[1]<97?[0,tick((x-48)/13-5,25)]:[1,tick((x-48)/13,29)];},
      judge([d,r]){
        if(r>=d)return [false,"反発時の行程は正です。へこみの点を最大圧縮量より左に移してください。"];
        const [a,b]=work(d,r),ok=close(a,u*u)&&close(b,w*w);
        return [ok,"圧縮時の吸収は "+fmt(a)+" J、反発時に戻るのは "+fmt(b)+" J。"+(ok?"差の "+fmt(a-b)+" J が緩衝材に残ります。":!close(a,u*u)?"まず大きな三角形の面積を元の運動エネルギーに合わせてください。":"離れるときの運動エネルギーから反発時の行程を決めてください。")];
      },
      motion:{ms:3100,labels:["圧縮を始める","押し込む仕事を測る","戻る仕事を差し引く"]},
      draw({L,C,P,W,A,mint,gold,ink,dim,steel,bg,red},[d,r],tested,phase=1){
        const x=X(d),z=X(r);
        L(48,40,438,40,dim,1,"5 5");L(48,40,48,154,dim,2);L(48,154,438,154,dim,2);
        const load=min(1,2*phase),rebound=max(0,2*phase-1);
        const h=X(d*load),k=154-114*load,z2=X(d-(d-r)*rebound),y2=40+114*rebound;
        if(!tested&&r<d)P([[48,154],[x,40],[z,154]],steel,1,steel,true);
        if(tested){
          P([[48,154],[h,k],[h,154]],steel,1,steel,true);
          if(rebound&&r<d)P([[x,154],[x,40],[z2,y2],[z2,154]],gold,1,bg,true);
        }
        for(let i=0;i<=30;i++)L(X(i),154,X(i),i%5?159:165,dim,1);
        L(48,154,x,40,mint,3);L(x,40,z,154,r<d?gold:red,3);
        C(x,40,7,mint,ink,2);C(z,154,7,gold,ink,2);
        W(43,20,f+" N",ink,17);W(x,19,d+" cm",mint,17);W(z,180,r+" cm",gold,17);
        if(tested){
          const [a,b]=work(d,r);
          if(rebound&&r<d)C(z2,y2,6,ink,bg,1.5);else C(h,k,6,ink,bg,1.5);
          if(r<d||!rebound)W(x<282?363:185,19,fmt(a*load*load-b*rebound*(2-rebound))+" J",ink,17);
          else{
            const width=11*rebound;
            L(z-width,142,z+width,160,red,3);L(z-width,160,z+width,142,red,3);
          }
        }
      }
    };
  });

  kit.field("energy-forms","重力蓄電池と 2 本の温度計",v=>{
    const [out,rule]=[[55,"両方の温度上昇は同じ"],[60,"左の温度上昇は右の 2 倍"],[50,"右の温度上昇は左より 2 K 大きい"]][v];
    const meter=(a,b)=>({stored:100-5*a,back:100-5*a-10*b});
    const Y=k=>154-20*k;
    return {
      prompt:"100 J の電気エネルギーでおもりを上げ、下ろして発電します。回収したのは "+out+" J。上げ下げの損失は順に左と右の容器だけを温めます。熱容量は 5、10 J/K。"+rule+"として温度計の値を復元してください。",
      hint:"各容器の吸熱量＝熱容量 × 温度上昇。両方の合計が入力と回収電力のエネルギー差に等しくなります。同じ温度上昇なら吸熱量も同じですか？",
      why:"回収できなかった分は両方の容器にあります。各段階の損失を変えずに容器を入れ替えた場合、温度上昇の大小関係も同じですか？",
      axes:["左の温度上昇（K）","右の温度上昇（K）"].map(label=>({label,choices:range(7),rail:true,start:1})),
      gesture:"左右の温度計の液柱を動かし、中央のおもりの高さを観察してください。",action:"電力量を読む",
      aim(x,y,z,g){return [from(g,x,y)[0]<240?0:1,tick((154-y)/20,6)];},
      judge([a,b]){
        const q=meter(a,b),ok=q.back===out&&[a===b,a===2*b,b===a+2][v];
        return [ok,"両方の吸熱量は "+(5*a)+"、"+(10*b)+" J、回収は "+q.back+" J。"+(ok?"エネルギー収支と温度上昇が一致しました。":q.back!==out?"まず吸熱量の合計を電力量計の差に合わせてください。":"熱容量の違いに注意して配分を調整してください。")];
      },
      motion:{ms:3350,labels:["低い位置から充電する","左の容器と蓄えを確認","下降して発電し放熱"]},
      draw({R,L,C,W,A,ink,gold,steel,bg,blue,mint,dim},[a,b],tested,phase=1){
        const q=meter(a,b),up=tested?min(1,2*phase):1,down=tested?max(0,2*phase-1):0;
        // Both strokes are indexed by fractional height, not elapsed seconds.
        const stored=q.stored*up*(1-down),y=152-stored;
        for(const [x,k,c] of [[84,a,gold],[396,b,blue]]){
          R(x-40,116,80,51,steel,dim,8);R(x-34,129,68,30,c,bg,4);
          const now=tested?k*(x<240?up:down):k;
          R(x-9,21,18,133,bg,ink,8);R(x-5,Y(now),10,156-Y(now),c,bg,3);C(x,154,10,c,ink,2);
          if(tested)L(x-16,Y(k),x+9,Y(k),ink,2);
          for(let i=0;i<=6;i++)L(x+13,Y(i),x+22,Y(i),ink,1.5);
          W(x,182,Number(now.toFixed(1))+" K",c,17);
        }
        L(240,18,240,y,dim,4);R(211,y-11,58,22,steel,ink,4);
        if(stored>5)A(191,152,191,y,mint,2);
        L(169,164,311,164,dim,3);
        W(175,26,fmt(stored)+" J",mint,17);
        if(tested)W(240,182,fmt(q.back*down)+" J",ink,17);
      }
    };
  });

  kit.field("rotation","ストロボが見逃した回転数",v=>{
    // Difference between successive one-second angular displacements
    // in revolutions equals the constant acceleration in rev/s².
    const [u,p,q]=[[1,.25,.75],[3,.75,.25],[1,.5,.5]][v];
    const film=(a,b)=>{
      const s=p+a,alpha=q+b-s;
      return {u:s-alpha/2,alpha,last:s+1.5*alpha};
    };
    const pt=(x,r,z)=>[x+r*sin(2*PI*z),94-r*cos(2*PI*z)];
    return {
      prompt:"回転盤は "+u+" 回転/s から回り始めます。角加速度は一定で 2 秒間は逆転しません。1 秒ごとの写真では時計回りにそれぞれ "+p+"、"+q+" 回転ずれました。各区間で実際の回転数は 4 未満です。写らなかった整数回転を補ってください。",
      hint:"整数回転と余りを足すと、1 秒ずつの回転数の差が回転/s² で表した角加速度です。最初の 1 秒の平均回転速度から初期回転速度を逆算します。",
      why:"同じ写真の角度でも実際の回転速度が違うことがあります。初期回転速度が不明なら、角加速度は一意に求まりますか？",
      axes:["最初の 1 秒（整数回転）","次の 1 秒（整数回転）"].map(label=>({label,choices:range(4)})),
      gesture:"左右の写真を押すと 1 回転ずつ足せます。3 回転でもう一度押すとゼロに戻ります。",action:"現像",
      aim(x,y,z,g){
        const [u,h]=from(g,x,y),i=u<240?0:1;
        if(fresh(g))return [i,(z[i]+1)%4];
        if(abs(h-y)<12)return null;
        return [i,tick((g?.values||z)[i]+(h-y)/25,3)];
      },
      judge([a,b]){
        const s=film(a,b),ok=close(s.u,u)&&s.last>=0;
        return [ok,"推定した初期回転速度は "+s.u+" 回転/s、角加速度は "+s.alpha+" 回転/s²。"+(ok?"整数回転を補うと初速が一致しました。":s.u<0||s.last<0?"この設定だと回転が逆転します。":"最初の区間と次の区間のどちらに 1 回転足すかで、初速への影響は異なります。")];
      },
      motion:{ms:4150,labels:["回り始めの向きを確認","1秒目を撮る","2秒目の写真と比べる"]},
      draw({P,L,C,W,steel,mint,gold,dim,ink,bg},[a,b],tested,phase=1){
        const s=film(a,b);
        for(const [x,start,part,n,col] of [[117,0,p,a,mint],[363,p,q,b,gold]]){
          C(x,94,70,bg,steel,4);
          for(let j=0;j<n;j++)C(x,94,55-j*9,"none",dim,3);
          P(range(37).map(i=>pt(x,70,start+part*i/36)),col,6);
          C(...pt(x,70,start),5,bg,ink,2);C(...pt(x,70,start+part),7,col,ink,2);
          if(tested){
            // Replay the implied constant angular acceleration, including inconsistent reversals.
            const j=x<240?0:1,t=min(1,max(0,phase*2-j));
            const turns=(s.u+s.alpha*(j+.5*t))*t;
            for(let i=0;i<n&&turns>i;i++){
              const fraction=min(1,turns-i);
              P(range(31).map(k=>pt(x,55-i*9,start+fraction*k/30)),col,3);
            }
            if(phase*2>=j){
              L(...pt(x,19,start+turns),...pt(x,62,start+turns),ink,3);
              C(...pt(x,62,start+turns),5,ink,bg,1.5);
            }
          }
          W(x,94,"+"+n,ink,17);W(x,181,"+"+part,col,17);
        }
        if(tested){W(240,84,Number((s.u+2*s.alpha*phase).toFixed(2)),ink,17);W(240,111,"回転/s",ink,17);}
      }
    };
  });

  kit.field("kepler-orbits","2 本のピンと糸で描く惑星軌道",v=>{
    const [period2,r]=[[64,3],[27,2.667],[8,.875]][v];
    const orbit=(d,l)=>{
      if(d>=l)return null;
      const a=l/2,c=d/2,b=sqrt(a*a-c*c);
      return {a,c,b,t2:a**3,p:b*b/a};
    };
    const X=x=>139+18*x,Y=y=>100-18*y;
    return {
      prompt:"惑星は左の焦点にある太陽を回ります。周期の二乗は "+period2+" 年²、太陽の真上 "+r+" AU を誤差 0.005 AU 以内で通ります。第 2 の焦点にピンを置き、両ピンからペンまでの糸の全長を調整して軌道を描いてください。",
      hint:"年と AU を使うと周期の二乗は長半径の三乗に等しくなります。楕円上の点から 2 焦点までの距離の和は一定です。長軸の端を通るときの和はいくらですか？",
      why:"糸の長さを固定して焦点を動かすと楕円の形が変わります。公転周期と近日点距離はどう変わりますか？",
      axes:[{label:"焦点間の距離（AU）",choices:range(8,.5,.5),rail:true,start:2},{label:"糸の全長（AU）",choices:range(11,4,.5),rail:true,start:5}],
      gesture:"左図の青いピンを動かし、右の糸巻きの端を引いてください。",action:"軌道を描く",
      aim(x,y,z,g){
        return from(g,x,y)[0]<290?[0,tick((x-148)/9,7)]:[1,tick((y-65)/11,10)];
      },
      judge([d,l]){
        const q=orbit(d,l);
        if(!q)return [false,"糸がピンの間隔以下の長さなので楕円を描けません。"];
        const ok=close(q.t2,period2)&&abs(q.p-r)<=.00500001;
        return [ok,"周期の二乗は "+fmt(q.t2)+" 年²、真上までの距離は "+fmt(q.p)+" AU。"+(ok?"軌道が観測点を通りました。":!close(q.t2,period2)?"まず周期から糸の全長を決めてください。":"観測点にペンを置き、青いピンまでの距離を計算してください。")];
      },
      motion:{ms:3650,labels:["長軸の端から描く","太陽の真上で測る","軌道が閉じるか確認"]},
      draw({C,L,W,P,blue,gold,ink,steel,bg,mint,dim},[d,l],tested,phase=1){
        const o=orbit(d,l),y=65+(l-4)*22;
        L(40,100,274,100,steel,1);L(139,19,139,178,dim,1.5,"4 4");
        C(139,Y(r),5,bg,mint,2);
        if(o){
          // Pen angle parameterizes the construction, not orbital time.
          const top=Math.acos(-o.c/o.a);
          const end=!tested?2*PI:phase<=.5?2*phase*top:top+(phase*2-1)*(2*PI-top);
          const at=e=>[X(o.c+o.a*cos(e)),Y(o.b*sin(e))];
          P(range(97).map(i=>at(i*end/96)),blue,2.5);
          const pen=at(tested?end:PI/2);
          P([[139,100],pen,[X(d),100]],ink,1.5);C(...pen,5,ink);
          if(tested&&phase>=.5)C(139,Y(o.p),7,"none",gold,2);
        }else if(tested){
          L(139,83,X(l*phase),83,gold,3);
          C(X(l*phase),83,4,ink);
        }
        C(139,100,8,gold);C(X(d),100,6,blue,ink,2);
        C(316,40,21,steel,ink,2);C(316,40,10,bg,dim,2);L(337,40,337,y,ink,3);C(337,y,8,mint,ink,2);
        W(406,48,l+" AU",mint,17);W(406,100,d+" AU",blue,17);
        if(tested&&o&&phase>=.5)W(406,153,fmt(sqrt(o.t2))+" yr",ink,17);
      }
    };
  });

  kit.field("ticker-tape","折り返す紙テープの重複穴",v=>{
    const [x,u,marks]=[[10,-.6,[1,5,10,17]],[5,-.4,[1,5,10,21]],[7,-.5,[1,5,7,13]]][v];
    const path=range(8).map(i=>round(x+10*u*i+i*i));
    const arrivals=p=>path.flatMap((d,i)=>d===p?[i/10]:[]);
    const X=d=>43+15*d;
    return {
      prompt:"台車は "+x+" cm 地点から "+u+" m/s で出発し、加速度は +2 m/s² です。台車の打点器が固定した紙テープの上を往復し、0 から 0.7 s まで両端を含め 0.1 s ごとに穴を開けます。指定した 4 か所がそれぞれ何回打たれたか示してください。",
      hint:"毎回同じ原点から位置を計算します。台車は止まってから逆向きに動きます。左端付近の穴は折り返した瞬間の 1 回ですか、往復それぞれ 1 回ですか？",
      why:"同じ位置を異なる時刻に通ることがあります。見分けられる穴だけを数えると記録時間は実際より短くなりますか、長くなりますか？",
      axes:marks.map(d=>({label:d+" cm",choices:[0,1,2]})),
      gesture:"4 つの打点ヘッドを押して回数を補ってください。2 回でもう一度押すとゼロに戻ります。",action:"透かして見る",
      aim(x,y,z,g){
        const [u,h]=from(g,x,y),i=marks.reduce((j,d,i)=>abs(X(d)-u)<abs(X(marks[j])-u)?i:j,0);
        if(fresh(g))return [i,(z[i]+1)%3];
        if(abs(h-y)<10)return null;
        return [i,tick((g?.values||z)[i]+(h-y)/24,2)];
      },
      judge(z){
        const j=marks.findIndex((d,i)=>arrivals(d).length!==z[i]);
        if(j<0)return [true,"記録と一致しました。8 回の打点で "+new Set(path).size+" か所に穴が開きました。"];
        const hits=arrivals(marks[j]);
        return [false,marks[j]+" cm 地点は"+(hits.length?"時刻 "+hits.join("、")+" s に打たれました。":"打点がありません。")+"速度の符号の変化に注意し、時刻順に穴を並べ直してください。"];
      },
      motion:{ms:3400,mid:-5*u/7,labels:["出発点に最初の穴","折り返す時刻を調べる","8回の打点を数える"]},
      draw({R,W,C,L,A,mint,blue,gold,dim,steel,ink,bg},z,tested,phase=1){
        R(22,72,434,53,steel,ink,3);
        for(let d=0;d<=26;d++)L(X(d),114,X(d),d%5?125:131,ink,1.5);
        for(const [i,d]of marks.entries()){
          const x=X(d);
          L(x,50,x,85,dim,3);R(x-13,22,26,31,bg,gold,5);W(x,37,z[i],gold,17);
          C(x,97,9,bg,dim,1.5);if(z[i])C(x,97,z[i]===1?4:8,z[i]===1?mint:gold);
          W(x,146,d,ink,17);
        }
        W(428,146,"cm",ink,17);
        if(!tested)A(X(x),62,X(x)-33,62,blue,3);
        else{
          const t=7*phase,h=X(x+10*u*t+t*t),vel=u+.2*t;
          if(abs(vel)>.05)A(h,62,h+38*vel,62,blue,2.5);
          C(h,62,5,blue,ink,1.5);W(423,35,Number((t/10).toFixed(2))+" s",blue,17);
          for(const d of new Set(path)){
            const n=arrivals(d).filter(k=>k*10<=t+1e-8).length;
            if(n>0)C(X(d),174,4,mint,ink,1);
            if(n===2)C(X(d),174,9,"none",gold,2.5);
          }
        }
      }
    };
  });

  kit.field("vernier-micrometer","成膜後の検査リング",v=>{
    const [whole,j,coat]=[[5,38,8],[6,46,3],[4,7,11]][v];
    const target=50*whole+j+2*coat,read=(a,b)=>50*a+b;
    const X=i=>34+i*20;
    const edge=i=>[382+65*sin(i*PI/25),100-65*cos(i*PI/25)];
    return {
      prompt:"上のマイクロメーターで成膜前の軸を測ります。ねじのピッチは 0.5 mm、1 回転は 50 目盛りでゼロ点は正確です。軸に均一に "+(coat/100).toFixed(2)+" mm の膜を付けます。下の検査リングの内径を成膜後の直径に合わせてください。",
      hint:"上の主尺の最後に見える 0.5 mm 刻みの目盛りに回転目盛りの値を足します。膜は軸の両側に付きます。49 目盛りを越えると主尺はどう繰り上がりますか？",
      why:"膜厚が変えるのは半径で、リングで調べるのは直径です。成膜前後の回転目盛りだけを比べると、半ミリをまたいだ場合にどれだけ見落としますか？",
      axes:[{label:"主尺（mm）",choices:range(11,0,.5),rail:true,start:5},{label:"回転目盛り",choices:range(50),rail:true,start:15}],
      gesture:"上の値を読み、下の筒を引いて右の微調整ダイヤルを回してください。",action:"リングを試す",
      aim(x,y,z,g){
        if(from(g,x,y)[0]<292)return [0,tick((x-44)/20,10)];
        return [1,round(50*(1+atan2(x-382,100-y)/(2*PI)))%50];
      },
      judge([h,b]){
        const d=read(2*h,b),ok=d===target;
        return [ok,"検査リングの直径は "+(d/100).toFixed(2)+" mm。"+(ok?"両側の膜厚を含めました。":d<target?"リングが小さすぎます。半ミリの目盛りと両側の膜厚を確認してください。":"リングが大きすぎます。最後に見える目盛りを確認してください。")];
      },
      motion:{ms:3300,labels:["まず本尺を読む","目盛環の分を足す","両側の被膜を加える"]},
      draw({L,C,R,W,steel,dim,ink,bg,mint,gold},[h,b],tested,phase=1){
        for(const [n,k,y,c] of [[whole,j,55,gold],[2*h,b,148,mint]]){
          // A full turn uncovers one half-millimetre interval.
          const x=X(n)+.2+.4*k;
          R(22,y-12,x-22,24,steel,dim,3);L(22,y,x+15,y,ink,1.5);
          for(let i=0;i<=n;i++){
            const t=X(i);L(t,y,t,y+(i%2?11:-11),ink,2);
            if(!(i%2))W(min(t,x-9),y-26,i/2,ink,17);
          }
          R(x,y-26,42,52,bg,c,4);
          if(!k)L(X(n),y,X(n),y+(n%2?11:-11),ink,2);
          for(const i of [-2,-1,0,1,2])L(x,y+10*i,x+(i?6:11),y+10*i,c,1.5);
          W(x+26,y,k,c,17);
        }
        C(382,100,76,steel,dim,2);C(382,100,57,bg,dim,1);
        for(let i=0;i<50;i++)C(...edge(i),i%5?1.5:3,ink);
        const p=edge(b);L(382,100,...p,mint,2);C(...p,7,mint,ink,1.5);C(382,100,44,bg);
        W(382,100,tested?(h+b/100).toFixed(2):String(b),mint,17);
        if(tested){
          const f=min(1,phase*2),g=max(0,phase*2-1),raw=whole/2+j*f/100;
          const z=raw+2*g*coat/100;
          W(382,122,"mm",dim,17);
          // The diameter grows on both sides of the fixed centre.
          const mid=257,r=8.5*z,a=8.5*raw;
          C(mid,43,r,gold,ink,1);C(mid,43,a,steel,dim,1);
          L(mid-r,43,mid+r,43,ink,2);
          for(const x of [mid-r,mid+r])L(x,39,x,47,gold,3);
          W(mid,91,z.toFixed(2)+" mm",gold,17);
          L(X(whole),69,X(whole)+j*f*.4,69,gold,3);
          if(g>0){
            const d=8.5*(h+b/100);
            for(const x of [mid-d,mid+d])L(x,33,x,53,mint,2);
          }
        }
      }
    };
  });

  kit.field("rope-over-edge","両側に垂れるロープ",v=>{
    const [a,u]=[[2,-50],[-2,-72.5],[0,-40]][v];
    const read=(l,r)=>[r-l,-5*(l*l+r*r)];
    return {
      prompt:"長さ 10 m、1 m あたり 1 kg の一様なロープを伸縮する滑らかな机に掛けます。机上を位置エネルギーゼロとし g＝10 m/s²。両側の長さを調整してください。目標は離した瞬間の机上部分の加速度（右が正）が "+a+" m/s²、位置エネルギーの合計が "+u+" J。",
      hint:"垂れた両端が引き合い、ロープ全体が加速します。各部分の重心はその中点なので、位置エネルギーを別々に計算します。",
      why:"両端を同じ長さだけ伸ばすと初期加速度は変わりますか？初期加速度が同じ場合、どちらのロープの重心が低いかどう判断できますか？",
      axes:["左の垂れ（m）","右の垂れ（m）"].map(label=>({label,choices:range(8,.5,.5),rail:true,start:4})),
      gesture:"ロープの端を上下に引いてください。残りの長さに合わせて机の幅が変わります。",action:"手を離す",
      aim(x,y,z,g){return [from(g,x,y)[0]<240?0:1,tick((y-54)/16,7)];},
      judge([l,r]){
        const [x,y]=read(l,r),ok=close(x,a)&&close(y,u);
        return [ok,"右向き加速度は "+x+" m/s²、位置エネルギーは "+y+" J。"+(ok?"両方の値が一致しました。":x!==a?"まず両端の長さの差で加速度を修正してください。":"長さの差を保ち、両端を一緒に伸ばすか縮めてください。")];
      },
      motion:{ms:2900,labels:["机の端から長さを測る","垂れた部分の重心を探す","左右の引きを比べる"]},
      draw({R,C,L,P,A,W,dim,ink,steel,mint,gold,bg,blue},[l,r],tested,phase=1){
        const x=240-(10-l-r)*16,y=480-x;
        R(x+4,42,y-x-8,16,steel,dim,3);R(222,58,36,108,steel,bg,4);
        P([[x,38+l*32],[x,38],[y,38],[y,38+r*32]],ink,4);
        for(let i=0;i<=20;i++){
          const k=.5*i;C(k<l?x:k>10-r?y:x+32*(k-l),38+32*max(0,l-k,k-10+r),2,dim);
        }
        for(const [z,d,c]of [[x,l,blue],[y,r,mint]]){
          C(z,38+d*32,7,c,ink,2);W(z,182,d+" m",c,17);
          if(tested){
            const f=min(1,phase*2),g=max(0,phase*2-1),side=z<240?-1:1;
            // Bisect each hanging segment, then compare the opposing weights.
            const p=38+16*d;
            for(const y of [38+16*d*f,38+16*d*(2-f)])
              L(z-8,y,z+8,y,gold,2);
            if(f===1){
              C(z,p,5,gold,bg,2);
              const h=z+18*side;
              if(g>.05)A(h,p,h,p+13*d*g,c,3);
              W(z+52*side,p,d*10+" N",c,17);
            }
          }
        }
        if(tested&&phase>.5){
          const g=2*phase-1;
          if(l!==r)A(240,20,240+35*(r-l)*g,20,gold,3);
          else C(240,20,8*g,"none",gold,3);
        }
      }
    };
  });

  kit.field("force-table","溝の中の測力リング",v=>{
    const [a,b,c]=[[7,4,4],[2,10,6],[3,7,-3]][v],x=a-b;
    const load=(p,q)=>[(x*p+c*q)/hypot(p,q),abs(x*q-c*p)/hypot(p,q)];
    return {
      prompt:"水平な力の実験台を真上から見ます。リングに盤面内で右向き "+a+" N、左向き "+b+" N と"+(c>0?"上向き ":"下向き ")+abs(c)+" N が働きます。滑らかな直線の溝で運動を制限します。溝に沿う合力をゼロにし、側面が受ける垂直抗力を示してください。",
      hint:"3 つの力を合成します。溝の壁は溝に垂直な方向にだけ押すことができ、溝に沿う成分は消せません。原点と結ぶと合力に垂直になる格子点はどこですか？",
      why:"滑らかな溝だけでリングをつり合わせられます。水平な力の 1 つを少し強くすると、リングは溝のどちらの端へ滑りますか？",
      axes:[{label:"溝の穴 x",choices:range(11,-5),rail:true,start:5},{label:"溝の穴 y",choices:range(5,1),start:3},{label:"溝の壁の力（N）",choices:range(13),rail:true,start:3}],
      gesture:"溝の上端を格子点に留め、右の力計で値を設定してください。",action:"溝を固定",
      aim(x,y,z,g){
        if(from(g,x,y)[0]>290)return [2,tick((172-y)/12,12)];
        return [[0,tick((x-65)/16,10)],[1,tick((84-y)/16,4)]];
      },
      judge([p,q,n]){
        const [t,s]=load(p,q),ok=close(t,0)&&close(s,n);
        return [ok,"溝の穴に向かう成分は "+fmt(t)+" N、溝の壁の力は "+fmt(s)+" N。"+(ok?"溝の壁が合力の全体を受け止めました。":!close(t,0)?"溝を回し、沿う成分をなくしてください。":"力計を合力の大きさに合わせてください。")];
      },
      motion:{ms:3450,labels:["左右の力を先に合成","外力の合力を描く","溝に沿って射影する"]},
      draw({R,L,W,C,A,mint,gold,bg,dim,ink,blue,steel},[p,q,n],tested,phase=1){
        for(const i of range(11,-5))L(145+16*i,20,145+16*i,180,steel,1);
        for(const j of range(11,-5))L(65,100+16*j,225,100+16*j,steel,1);
        const u=145+16*p,w=100-16*q;
        L(290-u,200-w,u,w,dim,13);L(290-u,200-w,u,w,bg,6);
        C(u,w,7,mint,ink,2);
        A(145,100,145+a*10,100,blue,2.5);A(145,100,145-b*10,100,blue,2.5);A(145,100,145,100-c*10,blue,2.5);
        if(tested){
          const [t,f]=load(p,q),h=145+10*x,b=100-10*c;
          const g=max(0,phase*2-1),k=hypot(p,q);
          if(phase<.5){
            const i=min(1,4*phase),j=max(0,4*phase-1);
            L(145,100,145+10*x*i,100,gold,3);L(h,100,h,100-10*c*j,gold,2);
            C(145+10*x*i,100-10*c*j,5,gold,bg,1);
          }else{
            A(145,100,h,b,gold,3);
            // Project the force tip onto the groove along its normal.
            const a=145+10*t*p/k,y=100-10*t*q/k;
            L(h,b,h+g*(a-h),b+g*(y-b),mint,2.5,"4 3");
            C(h+g*(a-h),b+g*(y-b),4,ink);
            if(g===1&&abs(t)>.01)A(145,100,a,y,ink,2);
            L(310,172,310,172-12*f*g,mint,4);
            C(310,172-12*f*g,5,mint,ink,1);
          }
        }
        C(145,100,7,bg,ink,2);
        R(324,18,28,164,steel,dim,4);
        for(let i=0;i<=12;i++)L(325,172-12*i,338,172-12*i,ink,1.5);
        L(344,172,344,172-12*n,gold,7);R(327,166-12*n,36,12,gold,ink,3);
        W(406,172-12*n,n+" N",gold,17);
      }
    };
  });

  kit.field("spring-series-parallel","2 本目のばねが働く瞬間",v=>{
    const [x,y,p,q]=[[5,9,9.5,19.5],[7,9,13,19],[1,4,1,11.5]][v];
    const load=(g,k,d)=>d+k*max(d-g,0)/100;
    const Y=g=>120-8*g;
    return {
      prompt:"1 本目のばねは 100 N/m。並列の 2 本目にはフックに隙間があります。水平板をゆっくり "+x+"、"+y+" cm 下げたときの張力の合計はそれぞれ "+p+"、"+q+" N。隙間と 2 本目のばね定数を復元してください。",
      hint:"まず 1 本目の張力を引きます。板の下降距離が隙間を超えると 2 本目が伸び始めます。2 本目の 2 回の張力の差から何が分かりますか？",
      why:"遅れて働くばねがあると、力と変位のグラフの傾きはどこで変わりますか？張力の合計を 1 回測るだけで隙間と硬さは区別できますか？",
      axes:[{label:"隙間（cm）",choices:range(8,1),rail:true,start:2},{label:"2 本目（N/m）",choices:range(6,50,50),start:1}],
      gesture:"金色のフックを上下して隙間を変え、右の棚からばねを選んでください。",action:"ゆっくり引く",
      aim(x,y,z,g){
        return from(g,x,y)[0]<268?[0,tick((112-y)/8,7)]:[1,3*(y>100?1:0)+tick((x-306)/64,2)];
      },
      judge([g,k]){
        const a=load(g,k,x),b=load(g,k,y),ok=close(a,p)&&close(b,q);
        return [ok,"張力の合計は順に "+fmt(a)+"、"+fmt(b)+" N。"+(ok?"両方の荷重で一致しました。":a===x&&b===y?"2 本目にはまだ力がかかっていません。":"2 本目の力の増分と実際に伸びた距離を比べてください。")];
      },
      motion:{ms:3200,mid:x/y,labels:["フックの隙間を見る","最初の張力を記録","張力の増分を調べる"]},
      draw({S,R,L,C,W,ink,mint,gold,blue,steel,bg,dim},[g,k],tested,phase=1){
        const d=tested?phase*y:0;
        const plate=tested?115+5*d:152,h=tested?91+5*max(0,d-g):120,tip=tested?91+5*(d-g):Y(g);
        L(30,22,235,22,steel,6);S(80,26,80,plate-1,10,9,blue);S(184,26,184,h-10,8,6+k/60,mint);
        L(184,h-10,184,h,ink,2);L(166,h,202,h,ink,4);
        for(const s of [-1,1]){L(184+22*s,tip,184+14*s,tip,gold,5);L(184+22*s,tip,184+22*s,plate,gold,3);}
        R(39,plate,190,11,steel,ink,2);
        W(127,tested?45:119,g+" cm",gold,17);
        // Show just the unclosed gap, not the entire travel of the plate.
        if(tip<h){
          L(217,tip,217,h,dim,1.8);
          for(const y of [tip,h])L(211,y,223,y,gold,2);
        }
        if(tested){
          L(22,115,22,115+5*y,dim,1.5);L(22,115,22,plate,blue,3);C(22,plate,4,blue);
          for(const a of [x,y])L(13,115+5*a,30,115+5*a,ink,2);
          const current=Number(load(g,k,d).toFixed(2));
          W(136,181,phase===1?fmt(load(g,k,x))+" / "+current+" N":Number(d.toFixed(2))+" cm · "+current+" N",ink,17);
        }
        for(const i of range(6)){
          const x=306+i%3*64,h=i<3?57:143;
          R(x-28,h-35,56,71,bg,(i+1)*50===k?mint:steel,5);
          S(x,h-28,x,h+4,4,6+(i+1)*.85,(i+1)*50===k?mint:dim);
          W(x,h+20,50*(i+1),ink,17);
        }
      }
    };
  });

  kit.field("contact-pressure","リング状の印の幅",v=>{
    const [force,width,p]=[[80,2,15.9],[44,1,12.7],[60,4,4.8]][v];
    const pressure=(r,s)=>10*force/(PI*(s*s-r*r));
    const edge=(r,t)=>[141+10*r*cos(t),100+10*r*sin(t)];
    return {
      prompt:"垂直に合計 "+force+" N の力で印を押すと、リング状の面だけが紙に均等に接します。幅 "+width+" cm の印を平均圧力 "+p+"±0.05 kPa で押してください。内外の円はどちらも半径で指定します。",
      hint:"印の幅は半径の差です。印の面積は外円の面積から内円の面積を引きます。幅を変えず両方の円を広げると圧力はどうなりますか？",
      why:"同じ幅のリングでも外径が大きいほど接触面積は増えます。外径と力を保って中まで埋まった円形の印に変えたら、平均圧力はどう変わりますか？",
      axes:[{label:"内側の半径（cm）",choices:range(8),rail:true,start:2},{label:"外側の半径（cm）",choices:range(7,2),rail:true,start:2}],
      gesture:"左の金色の内円と右の緑の外円を引いて、印の範囲を変えてください。",action:"試し押し",
      aim(x,y,z,g){
        const inside=from(g,x,y)[0]<141,r=hypot(x-141,y-100)/10;
        return inside?[0,tick(r,7)]:[1,tick(r-2,6)];
      },
      judge([r,s]){
        if(r>=s)return [false,"内側の半径を外側より小さくしてください。"];
        const a=pressure(r,s),ok=s-r===width&&abs(a-p)<=.05000001;
        return [ok,"印の幅は "+(s-r)+" cm、平均圧力は "+fmt(a)+" kPa。"+(ok?"印と圧力が両方一致しました。":s-r!==width?"まず半径の差を合わせてください。":"幅を保ち、両方の円を一緒に調整してください。")];
      },
      motion:{ms:3000,labels:["内外の半径を測る","インクが付く面積を描く","環全体の圧力を比べる"]},
      draw({C,L,R,W,P,gold,mint,blue,bg,ink,steel,red},[r,s],tested,phase=1){
        C(141,100,10*s,s>r?steel:bg,s>r?mint:red,2);
        C(141,100,10*r,s>r?bg:"none",gold,2);
        L(141,100,...edge(r,PI),gold,2);L(141,100,...edge(s,0),mint,2);
        C(...edge(r,PI),7,gold,ink,2);C(...edge(s,0),7,mint,ink,2);
        W(271,56,r+" cm",gold,17);W(271,144,s+" cm",mint,17);
        R(307,28,151,144,bg,ink,5);
        if(tested){
          // Construct the footprint before applying the full load.
          const u=min(1,phase/.8),theta=i=>-PI/2+2*PI*u*i/64;
          const arc=d=>range(65).map(i=>[382+8*d*cos(theta(i)),100+8*d*sin(theta(i))]);
          if(s>r){
            P([...arc(s),...arc(r).reverse()],blue,1.5,blue,true);
            L(382+8*r*cos(theta(64)),100+8*r*sin(theta(64)),382+8*s*cos(theta(64)),100+8*s*sin(theta(64)),ink,2);
            if(u===1)W(382,184,phase===1?fmt(pressure(r,s))+" kPa":force+" N",ink,17);
          }else{
            P(arc(r),gold,3);P(arc(s),red,2);
            if(u===1){L(355,73,409,127,red,3);L(355,127,409,73,red,3);}
          }
        }
      }
    };
  });

  kit.field("impulse","曲がった管が受ける反作用の力積",v=>{
    const [px,py]=[[3,-3],[4,4],[2,-3.46]][v];
    const reaction=(a,n)=>[n*(1-cos(rad(a))),-n*sin(rad(a))];
    const tip=(u,r)=>[303+r*cos(rad(u)),100-r*sin(rad(u))];
    return {
      prompt:"固定した滑らかな曲管を真上から見ます。質量 0.25 kg の球が右向きに 4 m/s で入り、速さを保って向きを変えます。右と上を正として、管が受ける力積の各成分が順に "+px+"、"+py+" N·s となるように出口と球数を調整してください。各成分の許容誤差は 0.01 N·s です。",
      hint:"各球の運動量の大きさは出入りで同じです。管が球に与える力積は終わりと初めの運動量の差です。求めるのは球が管に与える力積です。",
      why:"運動量には向きがあるので、速さが同じでも力積が生じます。球がすべて来た道を戻るなら、1 球が管に与える水平の力積はいくらですか？",
      axes:[{label:"出口方向（°）",choices:range(11,-150,30),rail:true,start:6},{label:"球数",choices:range(6,1),start:1}],
      gesture:"左のケースに球を入れ、円弧に沿って管の出口を動かしてください。",action:"球を送る",
      aim(x,y,z,g){
        if(from(g,x,y)[0]<172)return [1,tick((156-y)/22,5)];
        return [0,tick(atan2(100-y,x-303)*6/PI+5,10)];
      },
      judge([a,n]){
        const [x,y]=reaction(a,n),ok=abs(x-px)<=.01000001&&abs(y-py)<=.01000001;
        return [ok,"管が受けた力積の成分は "+fmt(x)+"、"+fmt(y)+" N·s。"+(ok?"両成分が正しいです。":y*py<=0?"まず出口での球の上下成分を目標の逆向きにしてください。":"成分の比で向きを調整し、球数で大きさを調整してください。")];
      },
      motion:{ms:4050,labels:["球が右向きに管に入る","管の力積を積み上げる","出入口の運動量を比較"]},
      draw({L,C,R,A,P,W,mint,gold,ink,dim,steel,bg,blue},[a,n],tested,phase=1){
        const sent=tested?n*phase:0,count=min(n-1,Math.floor(sent)),left=tested?n-1-count:n;
        R(26,24,46,152,bg,steel,5);
        for(let i=0;i<6;i++)C(49,156-22*i,8,i<left?gold:bg,i<left?ink:dim,1.5);
        W(122,47,n+" ×",gold,17);A(95,100,151,100,gold,3);
        C(303,100,78,"none",steel,2);for(let t=-150;t<=150;t+=30)C(...tip(t,78),3,dim);
        // Equal entrance and exit tangents meet at the dial centre.
        // A circular bend keeps even the sharpest turn wider than the bore.
        const end=tip(a,78),theta=rad(a),r=a?78*cos(theta/2)/sin(theta/2):0;
        const pos=u=>a?[225+r*sin(theta*u),100-r*(1-cos(theta*u))]:[225+156*u,100];
        const line=range(33).map(i=>pos(i/32));
        for(const [c,w]of [[steel,17],[bg,10]]){
          L(174,100,225,100,c,w);P(line,c,w);
        }
        C(...end,8,mint,ink,2);W(427,99,a+"°",mint,17);
        if(tested){
          // Traverse the straight entrance and curved tube at constant speed.
          const len=a?r*theta:156,at=(51+len)*(sent-count);
          const u=max(0,(at-51)/len),h=u*theta;
          const [p,q]=at<51?[174+at,100]:pos(u);
          const [tx,ty]=reaction(a,count),x=tx+1-cos(h),y=ty-sin(h);
          A(p,q,p+16*cos(h),q-16*sin(h),gold,2);C(p,q,5,gold,ink,1.5);
          C(108,152,4,ink);
          if(hypot(x,y)>.05)A(108,152,108+6*x,152-6*y,blue,3);
        }
      }
    };
  });

  kit.field("skateboard-push","スケートボードで 3 人リレー",v=>{
    const [d,t,goal]=[[2,4,4],[3,4,6],[2,3,5]][v];
    const run=(j,k)=>{
      const u=j/40,meet=d/u,x=-u*t,back=u-k/40,w=k/80;
      return {meet,x,y:d+back*(t-meet),z:d+w*(t-meet),back,w};
    };
    const X=x=>210+19*x;
    return {
      prompt:"A と B は原点、C は右に "+d+" m。質量は 40、40、80 kg で全員静止しています。滑らかな床で A と B が瞬間的に押し合い、B は右へ滑って C と押し合います。2 回の力積を調整してください。目標は "+t+" s 後に B が原点、C が "+goal+" m。",
      hint:"B が最初に得た運動量で C と出会う時刻が決まります。次に B が失う運動量は C が得る運動量と同じです。2 人に残された移動時間は出会った後の分だけです。",
      why:"3 人の水平全運動量は常にゼロです。B が原点に戻るとき、押し合いの詳細を計算せずに C の変位から A の位置を求められますか？",
      axes:["A・B（N·s）","B・C（N·s）"].map(label=>({label,choices:range(7,20,20),rail:true,start:4})),
      gesture:"2 組の手を外に引いてそれぞれが受ける力積の大きさを調整してください。",action:"リレー",
      aim(x,y,z,g){
        const i=from(g,x,y)[0]<240?0:1;
        return [i,tick(abs(x-120-240*i)/13-1,6)];
      },
      judge([j,k]){
        const {meet,x,y,z,back,w}=run(j,k);
        if(meet>=t)return [false,"B が C と出会うまで "+fmt(meet)+" s かかります。最初の押し合いを強めてください。"];
        if(back>=w)return [false,"2 回目の後も B が C と同じか速いため離れられません。2 回目の力積を増やしてください。"];
        if(y<=x)return [false,"B が速く戻りすぎて A に追いつきました。2 回目の力積を減らしてください。"];
        const ok=close(y,0)&&close(z,goal);
        return [ok,"B は "+fmt(meet)+" s 後に C と出会いました。最後に B は "+fmt(y)+" m、C は "+fmt(z)+" m。"+(ok?"両方の位置が合いました。":"まず 3 人の重心が動かないことから A の位置を逆算してください。")];
      },
      motion:{ms:3650,labels:["甲と乙が押し合う","出会う時刻を確かめる","三人の位置を照合"]},
      draw({R,W,C,L,A,blue,mint,gold,ink,steel,dim,bg},[j,k],tested,phase=1){
        for(const [c,m,n,a,b]of [[120,j,1,blue,mint],[360,k,2,mint,gold]]){
          const s=.65*m;
          L(c-92,45,c+92,45,steel,3);C(c,45,5,ink);
          for(const [f,h]of [[-1,a],[1,b]]){
            const x=c+f*s;
            A(c,45,x,45,h,3);R(x-8,32,16,27,h,ink,4);
            for(let i=-1;i<=1;i++)L(x+5*i,23+3*abs(i),x+5*i,39,h,4);
          }
          W(c,79,m+" N·s",ink,17);
        }
        const {meet,x,y,z,back,w}=run(j,k);
        // Never advance a failed trial through the next unmodelled collision.
        const u=j/40,stop=meet>=t?t:back>=w?meet:y<=x?(back*meet-d)/(back+u):t;
        const time=!tested?0:meet>=t?phase*t:phase<.5?2*phase*meet:meet+(2*phase-1)*(stop-meet);
        const dt=max(0,time-meet),z1=-u*time,z2=u*min(meet,time)+back*dt,z3=d+w*dt;
        L(21,153,459,153,dim,3);L(210,105,210,166,dim,2,"4 4");L(X(goal),105,X(goal),166,gold,2,"4 4");
        for(const [p,c,i]of [[z1,blue,0],[z2,mint,1],[z3,gold,2]]){
          const y=142-14*i,x=X(p);
          if(x<31||x>449)A(x<31?57:423,y,x<31?18:462,y,c,3);
          else{R(x-11,y-4,22,8,c,ink,3);C(x-6,y+6,2,c);C(x+6,y+6,2,c);}
        }
        W(210,176,"0",ink,17);W(X(goal),176,goal+" m",gold,17);
        if(tested){
          W(78,176,fmt(time)+" s",mint,17);
          if(close(time,meet))C(X(d),121,16,"none",gold,2);
        }
      }
    };
  });

  kit.field("potential","中央の山を越えられるか",v=>{
    const [start,k]=[[3,4.5],[7,3],[3,7.5]][v];
    const heights=[10,7,4,1,4,7,4,1,4,7,10];
    const potential=x=>(heights[Math.floor(x)]+heights[Math.ceil(x)])/2;
    const E=potential(start)+k,X=x=>47+39*x,Y=u=>161-13*u;
    const reachable=x=>potential(x)===E&&heights.every((h,i)=>i<min(x,start)||i>max(x,start)||h<=E);
    // On each linear part of U, acceleration is constant. A common
    // sqrt(2/m) in the speed cancels when normalizing each leg's time.
    const stops=range(21,0,.5).filter(reachable);
    const leg=(a,b)=>{
      const segments=[];
      const step=.5*Math.sign(b-a);
      let total=0;
      for(let j=a;j!==b;j+=step){
        const v=sqrt(E-potential(j)),w=sqrt(E-potential(j+step)),dt=1/(v+w);
        segments.push({j,v,w,t:total,dt});total+=dt;
      }
      return f=>{
        if(f<=0)return [a,E-potential(a)];
          if(f>=1)return [b,E-potential(b)];
          const seg=segments.find(s=>s.t+s.dt>=f*total)||segments.at(-1);
        const {j,v,w,t,dt}=seg,u=max(0,min(1,(f*total-t)/dt));
        const speed=v+(w-v)*u;
        return [j+step*u*(v+speed)/(v+w),speed*speed];
      };
    };
    const right=leg(start,stops[1]),left=leg(stops[1],stops[0]);
    return {
      prompt:"図は質点の位置エネルギー U(x) です。各区間で直線的に変わります。x＝"+start+" m から運動エネルギー "+k+" J で右に出発し、散逸はありません。最も左と最も右の折り返し位置を示してください。",
      hint:"まず出発点の位置エネルギーを読み、初めの運動エネルギーを足します。折り返しで運動エネルギーはゼロです。水平なエネルギー線との交点が複数あれば、途中で位置エネルギーが高くなり通れない場所はありませんか？",
      why:"全エネルギーが同じでも出発点で到達範囲は変わります。初めの運動エネルギーを増やすと、離れていたどの範囲がつながりますか？",
      axes:["左端（m）","右端（m）"].map((label,i)=>({label,choices:range(21,0,.5),rail:true,start:i?14:4})),
      gesture:"位置エネルギー曲線に沿って左右の折り返しの輪を動かしてください。白い点が出発位置です。",action:"出発",
      aim(x,y,[a,b],g){
        const [p,q]=g?.values||[a,b],u=from(g,x,y)[0];
        return [(u<X((p+q)/2))===(p<=q)?0:1,tick((x-47)/19.5,20)];
      },
      judge([a,b]){
        const ok=a<start&&b>start&&reachable(a)&&reachable(b);
        return [ok,"全エネルギーは "+E+" J、両方の輪の位置エネルギーは "+potential(a)+"、"+potential(b)+" J。"+(ok?"両端で運動エネルギーがゼロになり、途中に越えられない山はありません。":a>=start||b<=start?"両方の輪を出発点の左右に置いてください。":potential(a)!==E||potential(b)!==E?"運動エネルギーがちょうどゼロになる所に輪を移してください。":"途中にもっと高い位置エネルギーの山があります。範囲を狭めてください。")];
      },
      motion:{ms:3900,labels:["全エネルギーを読む","右の折り返し点まで","同じ道を左にたどる"]},
      draw({L,C,P,A,W,dim,gold,mint,blue,ink,steel,bg},[a,b],tested,phase=1){
        for(const i of range(11)){L(X(i),31,X(i),161,steel,1);if(i%2===0)W(X(i),180,i,dim,17);}
        for(const u of [1,4,7,10]){L(47,Y(u),437,Y(u),steel,1);W(23,Y(u),u,dim,17);}
        W(67,13,"U (J)",dim,17);W(462,180,"m",dim,17);
        P(heights.map((u,i)=>[X(i),Y(u)]),ink,2.5);
        C(X(start),Y(1),5,ink,bg,1);A(X(start)+5,Y(1),X(start)+34,Y(1),ink,2);
        if(tested){
          const [x,k]=phase<=.5?right(2*phase):left(2*phase-1);
          L(47,Y(E),437,Y(E),gold,1.5,"6 4");
          L(X(phase<=.5?start:x),Y(E),X(phase<=.5?x:stops[1]),Y(E),gold,3);
          L(X(x),Y(E),X(x),Y(E-k),gold,2);
          C(X(x),Y(E-k),5,gold,bg,1);
          W(240,15,"K = "+fmt(k)+" J",gold,17);
        }
        for(const [x,c]of [[a,mint],[b,blue]])C(X(x),Y(potential(x)),8,"none",c,3);
      }
    };
  });

  kit.field("hydroelectric-power","水位が下がったときの発電出力",v=>{
    const [h,e,p]=[[10,25.6,96],[12,25.2,144],[8,22,48]][v];
    const run=(z,t)=>{
      const V=100*(h-z);
      return {flow:V/t,E:.008*V*(h+z)/2,end:8*V*z/t};
    };
    const X=t=>238+t*.5,Y=h=>164-11*h;
    return {
      prompt:"貯水池の水面積は 100 m²、最初の落差は "+h+" m。流量一定で補給なし、下流の水位は一定です。効率 80%、水の密度は 1000 kg/m³、g＝10 m/s²。発電量は合計 "+e+" MJ、停止直前の出力は "+p+" kW。",
      hint:"水面積に水位の低下量を掛けると水量です。発電量には平均落差、停止直前の出力には最後の落差を使います。流量から時間を逆算します。",
      why:"流量が同じでも出力は一定ではありません。水位が下がる間も出力を一定に保つには流量をどう調整しますか？",
      axes:[{label:"最後の落差（m）",choices:range(h-1,1),rail:true,start:2},{label:"時間（s）",choices:range(15,50,25),rail:true,start:2}],
      gesture:"右図の放水線の端を動かしてください。下げると最後の水位が下がり、右へ引くと時間が延びます。",action:"放水",
      aim(x,y){return [[0,tick((153-y)/11,h-2)],[1,tick((x-263)/12.5,14)]];},
      judge([z,t]){
        const {flow,E,end}=run(z,t),ok=close(E,e)&&close(end,p);
        return [ok,"流量は "+fmt(flow)+" m³/s、発電量は "+fmt(E)+" MJ、最後の出力は "+fmt(end)+" kW。"+(ok?"総発電量と最後の出力が合いました。":!close(E,e)?"まず最後の水位で使えるエネルギーを変えてください。":"最後の水位を保ち、放水時間で流量を変えてください。")];
      },
      motion:{ms:3300,labels:["最高水位から放流","平均落差に印を付ける","終値と総発電量を比べる"]},
      draw({R,C,L,P,W,dim,steel,blue,mint,gold,ink,bg},[z,t],tested,phase=1){
        const x=X(t),y=Y(z),now=tested?h-(h-z)*phase:z;
        R(27,Y(h),128,164-Y(h),steel);R(27,Y(now),128,164-Y(now),blue);
        P([[27,23],[27,164],[155,164],[155,23]],dim,5);
        L(27,Y(h),155,Y(h),ink,2,"4 4");W(92,181,Number(now.toFixed(2))+" m",blue,17);
        for(const i of range(h+1))L(238,Y(i),438,Y(i),steel,1);
        L(238,Y(h),x,y,blue,3);C(x,y,7,mint,ink,2);L(x,y,x,164,mint,1.5,"3 4");W(x,181,t+" s",mint,17);
        if(tested){
          const {flow}=run(z,t),k=X(t*phase),a=Y((h+z)/2);
          const energy=.008*flow*phase*t*(h+now)/2;
          P([[238,164],[238,Y(h)],[k,Y(now)],[k,164]],steel,1,steel,true);
          L(238,Y(h),k,Y(now),blue,3);C(k,Y(now),6,mint,ink,1.5);
          if(phase>=.5){L(238,a,x,a,gold,2,"5 4");L(38,a,144,a,gold,2);}
          W(266,14,fmt(energy)+" MJ",gold,17);
          W(398,14,fmt(8*flow*now)+" kW",mint,17);
        }
      }
    };
  });

  kit.field("centripetal","回転する室内の 2 つのセンサー",v=>{
    const [outer,inner]=[[8,6],[6.4,5.12],[9.8,5.88]][v];
    const sensors=(r,w)=>[r*w*w,(r-2)*w*w];
    const point=(r,a)=>[169+12*r*cos(a),172-12*r*sin(a)];
    return {
      prompt:"等速で回転する部屋を上から見ます。同じ半径方向の棒に加速度センサーを 2 m 間隔で固定します。棒の長さと角速度を調整してください。外側と内側の向心加速度の目標は順に "+outer+"、"+inner+" m/s²。",
      hint:"両方のセンサーの 1 秒間の回転角は同じです。向心加速度の差と既知の半径差から先に角速度を求め、次に外側の位置を決めます。",
      why:"同じ室内でも半径が異なると向心加速度は異なります。外側の値を保ったまま両方の値を近づけるには、どう調整しますか？",
      axes:[{label:"外側の半径（m）",choices:range(9,4),rail:true,start:2},{label:"角速度（rad/s）",choices:range(14,.5,.1),rail:true,start:4}],
      gesture:"外側のセンサーを引いて半径と 1 秒間の回転角を変えます。縁の青い点を動かすと角度だけを変えられます。",action:"1 秒回す",
      aim(x,y,z,g){
        const [u,h]=from(g,x,y),turn=[1,tick((atan2(max(0,172-y),x-169)-.5)*10,13)];
        if(abs(hypot(u-169,h-172)-156)<6.5)return turn;
        return [[0,tick(hypot(x-169,172-y)/12-4,8)],turn];
      },
      judge([r,w]){
        const [a,b]=sensors(r,w),ok=close(a,outer)&&close(b,inner);
        return [ok,"外側 "+fmt(a)+" m/s²、内側 "+fmt(b)+" m/s²。"+(ok?"両方の値が一致しました。":!close(a-b,outer-inner)?"まず 1 秒間の回転角で両者の値の差を合わせてください。":"角速度を保ち、半径を変えて両方の値を一緒に動かしてください。")];
      },
      motion:{ms:2750,labels:["二つのセンサーを0度へ","0.5秒の弧の長さを比較","向心加速度を照合"]},
      draw({L,P,C,A,W,ink,gold,mint,dim,blue,steel,bg},[r,w],tested,phase=1){
        // Radius marks are in metres. The rim is graduated in tenths
        // of a radian for this one-second sweep.
        for(let j=4;j<=12;j++)L(...point(j,0),169+12*j,179,dim,1.5);
        P(range(55).map(j=>point(13,1.84*j/54)),steel,2);
        for(let j=5;j<=18;j++)L(...point(j%5?12.65:12.4,j/10),...point(13.25,j/10),dim,1.5);
        C(...point(13,w),4,blue,ink,1);
        L(169,172,...point(r,0),dim,2,"4 4");
        const a=tested?phase*w:w;
        L(169,172,...point(r,a),ink,4);C(169,172,7,steel,ink,2);
        const accel=sensors(r,w);
        for(const [d,c,i]of [[r,mint,0],[r-2,gold,1]]){
          const [h,k]=point(d,a);
          P(range(41).map(j=>point(d,a*j/40)),c,2);C(h,k,7,c,bg,2);
          if(tested){
            const s=i?-12:12,x=h-s*sin(a),y=k-s*cos(a),size=3.5*accel[i];
            L(h,k,x,y,c,1.5);
            if(size<7)L(x,y,x-size*cos(a),y+size*sin(a),c,3);
            else A(x,y,x-size*cos(a),y+size*sin(a),c,2.5);
            W(391,110+i*36,fmt(accel[i])+" m/s²",c,17);
          }
        }
        W(391,35,r+" m",mint,17);W(391,68,w+" rad/s",ink,17);
      }
    };
  });

})(window.ProbeLab);
