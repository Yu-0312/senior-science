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
    // Each grip sights along a line through the detector. Two distances from
    // the pivot keep both grips reachable even if the bearings coincide.
    const sight=(z,i)=>[240+44*z*(i?.55:1),i?88.6:49];
    return {
      prompt:"地面から見た雨の速度は下向き 4 m/s、右向き成分 "+wind+" m/s。試験車は毎回 "+lo+" ～ "+hi+" m/s の範囲のどれかの速度で等速走行し、右向きが正です。車上のセンサーの真上 2 m のレールに、どの速度でも雨を防げる最短の雨よけを付けてください。",
      hint:"車から見た雨の水平速度は雨の水平速度から車速を引いた値です。センサーの位置から雨の通り道を 0.5 秒さかのぼり、レールを通った位置を探します。最低速と最高速の両方を考えます。",
      why:"最短の雨よけの長さは車速の範囲で決まります。右向きの風が強まると、雨よけを伸ばす必要がありますか、それとも移動だけで足りますか？",
      axes:["左端（m）","右端（m）"].map((label,i)=>({label,choices:range(19,-4.5,.5),rail:true,start:i?12:5})),
      gesture:"屋根の金色の点から雨の経路を逆にたどります。緑の外輪か金色の内輪をつかんで向きを変え、延長線が上のレールのどこに届くか見よう。",action:"雨を降らす",
      aim(x,y,values,g){
        const q=g?.values||values,[u,w]=from(g,x,y);
        const handles=q.map(sight),dist=handles.map(([a,b])=>hypot(u-a,w-b));
        const axis=dist[0]<=dist[1]?0:1;
        if(dist[axis]>27)return null;
        const [a,b]=handles[axis],rise=max(17,137-(b+y-w));
        return [axis,tick(9+4*(a+x-u-240)/rise,18)];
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
          const color=i?gold:mint,[u,w]=sight(z,i);
          L(240,137,X(z),49,color,2.7,i?"5 3":"");
          C(X(z),49,5,color,bg,1.5);
          C(u,w,9,bg,color,3);C(u,w,2.5,color);
          W(102+276*i,21,z+" m",color,19);
        }
        W(240,21,"0",dim,19);
        if(tested)for(const [i,u] of [lo,hi].entries()){
          // Both extremes traced upstream in the car's frame, never through a roof.
          const f=min(1,2*phase-i);
          if(f<=0)continue;
          const x=hit(u),c=a<b&&a<=x&&b>=x?mint:red;
          L(240,137,X(x*f),137-88*f,c,2,"5 4");
          C(X(x*f),137-88*f,5,c,bg,1.5);
          if(f===1)C(X(x),49,9,"none",c,2);
        }
        W(240,154,lo+" ～ "+hi+" m/s",ink,19);
      }
    };
  });

  kit.field("incline","帰りの速さを撮るカメラ",v=>{
    const [u,mu,s]=[[4,.25,.4],[6,.5,.6],[8,.25,.8]][v];
    const stop=u*u/(2*(6+8*mu)),back=8*s>=6?0:sqrt(2*stop*(6-8*mu));
    const mark=d=>[37+44*d,169-33*d];
    // A lossless guide turns the returning speed into a 0.10 s exposure
    // on a horizontal, frictionless measuring track.
    const exposure=w=>446-30*w;
    return {
      prompt:"物体が斜面を "+u+" m/s で上ります。sinθ＝0.6、cosθ＝0.8、μₖ＝"+mu+"、μₛ＝"+s+"、g＝10 m/s²。最高点までの斜面に沿った距離を示し、下端に戻る速さを誤差 0.09 m/s 以内で予測してください。戻らない場合は 0 です。",
      hint:"上る間は重力の斜面方向の成分と摩擦力が同じ向きです。止まったら、静止摩擦でその場にとどまれるか調べます。滑り下りる場合の摩擦力は上りと逆向きです。",
      why:"上るときの加速度が同じでも、止まった後で戻るかは静止摩擦で決まります。上った距離だけで最大静止摩擦力は分かりますか？",
      axes:[{label:"斜面に沿う距離（m）",choices:range(20,.2,.2),rail:true,start:6},{label:"帰り（m/s）",choices:range(31,0,.2),rail:true,start:10}],
      gesture:"坂に旗を立て、右の二つの露光位置を引き離そう。戻った物体は水平な測定区間を等速で進み、撮影間隔は 0.10 秒です。坂で止まればゼロにします。",action:"上らせる",
      aim(x,y,z,g){
        const [a,b]=from(g,x,y);
        const along=((a-37)*.8+(169-b)*.6)/11;
        if(along>=-1&&along<=22&&abs((a-37)*.6+(b-169)*.8)<26)return [0,tick(((x-37)*.8+(169-y)*.6)/11-1,19)];
        if(a>=250&&a<=463&&b>=61&&b<=122)return [1,tick((446-x)/6,30)];
        return null;
      },
      judge([d,w]){
        const ok=close(d,stop)&&abs(w-back)<=.09+1e-8;
        return [ok,"上りの減速度は "+fmt(6+8*mu)+" m/s²、最大静止摩擦力を質量で割ると "+fmt(8*s)+" m/s²。"+(ok?back?"帰りの速さを捉えました。":"物体は斜面にとどまります。":!close(d,stop)?"まず上りの減速度で最高点を探してください。":"静止摩擦の上限を質量で割って 6 m/s² と比べ、帰りの速さを計算する必要があるか判断してください。")];
      },
      motion:{ms:3200,labels:["物体が斜面を上る","静止摩擦を調べる","戻りの速さを照合"]},
      draw({P,L,C,A,W,R,dim,bg,mint,gold,blue,ink,steel},[d,w],tested,phase=1){
        P([[37,169],[213,37],[213,169]],dim,2,steel,true);
        for(const a of range(21,0,.2)){const [x,y]=mark(a);L(x,y,x+3,y+4,ink,1);}
        const [x,y]=mark(d);
        L(x,y,x,y-20,gold,2.5);P([[x,y-20],[x-17,y-16],[x,y-11]],gold,1,gold,true);C(x,y,6,gold,bg,2);
        W(160,145,d+" m",ink,19);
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
        R(239,44,229,98,bg,steel,9);
        L(266,107,446,107,dim,2);
        for(let i=0;i<=30;i++)L(446-6*i,107,446-6*i,i%5?112:119,dim,1.6);
        const second=exposure(w);
        W(352,24,"Δt = 0.10 s",ink,19);
        R(436,71,20,24,steel,dim,4);C(446,83,4,ink);
        if(w){
          A(446,60,second,60,blue,2);
          R(second-10,71,20,24,bg,blue,4);C(second,83,4,blue);
        }else{
          L(435,72,457,94,blue,2.5);L(435,94,457,72,blue,2.5);
        }
        W(354,129,10*w+" cm",blue,19);
        W(300,167,w+" m/s",blue,19);
        if(tested&&phase===1){
          if(back){C(exposure(back),82,7,mint,ink,1.5);L(exposure(back),85,exposure(back),107,mint,2);}
          W(415,167,fmt(back)+" m/s",mint,19);
        }
      }
    };
  });

  kit.field("stacked-block-friction","板の中央で同じ速度に",v=>{
    const [u,w]=[[5,1],[-1,3],[0,-2]][v],a=Math.sign(u-w),t=abs(u-w)/4;
    const slip=(u-w)*t-2*a*t*t,travel=w*t+a*t*t/2;
    // One position scale from launch through contact loss, including a
    // touch that begins on an already tested drawing.
    const scale=min(59,211/(abs(travel)+2.5)),X=x=>240+x*scale;
    return {
      prompt:"質点とみなす 1 kg の小片が "+u+" m/s で長さ 5 m、質量 3 kg の板の上を滑ります。板の初速は "+w+" m/s、机は滑らかで μₖ＝0.3、g＝10 m/s²。板の中心は原点から出発します。同速になるとき小片が板の中央に来るよう初期位置を決め、そのときの板の中心を机上に示してください。",
      hint:"摩擦力は等大逆向きですが加速度の大きさは異なります。まず相対速度がゼロになる時間を求め、次に相対的な滑りと板の変位を別々に計算します。",
      why:"同速になると相対速度はゼロでも板の中心は動いています。両方の初速に 1 m/s を加えると、どの目印を変える必要がありますか？",
      axes:[{label:"初期位置（m）",choices:range(11,-2.5,.5),rail:true,start:5},{label:"机上の位置（m）",choices:range(49,-3,.125),rail:true,start:24}],
      gesture:"板の上の小片の出発点から、速度がそろう机上の位置まで線を引きます。上段は板の中心からの距離、下段は単独でも調整できます。",action:"放す",
      aim(x,y,z,g){
        const [u,h]=from(g,x,y);
        const start=p=>tick(5+2*(p-240)/scale,10),end=p=>tick(24+8*(p-240)/scale,48);
        if(abs(u-240)<=2.5*scale+18&&h>=35&&h<=96){
          return y<113?[0,start(x)]:[[0,start(u)],[1,end(x)]];
        }
        if(abs(u-240)<=3*scale+18&&h>=123&&h<=167)return [1,end(x)];
        return null;
      },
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
        if(!tested){
          L(X(p),72,X(z),142,mint,2.5,"6 4");
          W(240,18,"Δx = "+fmt(z-p)+" m",ink,19);
        }
        R(X(board-2.5),72,X(5)-X(0),24,steel,ink,4);
        for(const dx of range(11,-2.5,.5))C(X(board+dx),94,2.4,dim);
        L(240,58,240,156,dim,2,"4 4");
        R(X(block)-14,50,28,22,blue,ink,3);
        const high=u-3*a*now,low=w+a*now;
        if(high)A(X(block),39,min(471,max(9,X(block)+12*high)),39,blue,2);
        if(low)A(X(board),84,X(board)+12*low,84,ink,2);
        L(47,153,433,153,steel,4);for(const [i,d]of range(49,-3,.125).entries())L(X(d),151,X(d),i%2?155:159,dim,i%2?1:1.5);
        R(X(z)-11,142,22,19,gold,ink,4);L(X(z),114,X(z),142,gold,2);
        W(130,179,p+" m",blue,19);W(348,179,z+" m",gold,19);
        if(tested){
          const h=X(board),k=X(block),c=edge&&phase===1?red:blue;
          L(h,68,h,150,mint,2,"3 4");C(h,126,5,mint,ink,2);
          L(h,111,k,111,c,2);C(k,111,6,c,bg,2);
          W(240,18,fmt(now)+" s",ink,19);
          if(edge&&phase===1)C(k,61,18,"none",red,2);
        }
      }
    };
  });

  kit.field("two-rope-equilibrium","風が変わっても灯りを高く保つ",v=>{
    const [weight,low,high,A,B,minT]=[[40,-5,15,35,35,0],[40,-15,10,40,35,0],[30,-10,25,40,35,10]][v];
    const caps=[A,B],offsets=range(17,-2,.25),depth=range(13,.75,.25);
    // The required forces are affine in wind. Their extrema are reached
    // at the two endpoints whenever both support strings remain taut.
    const need=(x,h,f)=>{
      const l=3-x,r=3+x;
      return [(weight*r+f*h)*hypot(l,h)/(6*h),(weight*l-f*h)*hypot(r,h)/(6*h)];
    };
    const valid=(z,i)=>z>0&&z>=minT-1e-8&&z<=caps[i]+1e-8;
    const endpoints=(x,h)=>[need(x,h,low),need(x,h,high)];
    const safe=(x,h)=>endpoints(x,h).every(row=>row.every(valid));
    const best=depth.find(h=>offsets.some(x=>safe(x,h)));
    const out=n=>Number(n.toFixed(2)),pair=z=>z.map(n=>n>0?out(n)+" N":"緩み").join("、");
    return {
      prompt:"重さ "+weight+" N の灯りを白線上に固定する。梁の二つの支点は同じ高さで 6 m 離れている。梁と二本のひもを調整して固定する。風の右向き成分がゆっくり "+low+" から "+high+" N まで変わる。左と右の張力の上限は順に "+A+"、"+B+" N。両方のひもが常に"+(minT?"少なくとも 10 N の張力を保つこと。":"張った状態になるようにする。")+"灯りをできるだけ高くする。",
      hint:"二本の水平分力の差が風を打ち消し、鉛直分力の和が灯りを支える。各ひもの水平分力と鉛直分力の比は水平距離と落差の比。配置を固定したとき、左が最も張るのはどちらの風ですか。",
      why:"配置が一定なら、つり合いに必要な各張力は風の力の一次関数。両端を調べればよい。灯りが揺れてもこの判断をそのまま使えるだろうか。",
      axes:[{label:"梁の中心の右向き変位（m）",choices:offsets,rail:true,start:8},{label:"支点からの落差（m）",choices:depth,rail:true,start:4}],
      gesture:"どちらかのロープの中央の輪を引いて梁と照明を一緒に動かそう。別々の調整もできます。二本の破線は風力の両端で必要な張力の合力の向きです。",action:"風の強さを変える",
      aim(x,y,z,g){
        const [u,w]=from(g,x,y),[a,h]=g?.values||z;
        const top=164+28*a,light=54+28*h;
        if(u>320)return null;
        if(abs(w-42)<=14&&abs(u-top)<=97)return [0,tick(8+4*a+(x-u)/7,16)];
        if(abs(u-164)<20&&w>=light-11&&w<=light+31)return [1,tick(4*h-3+(y-w)/7,12)];
        for(const s of [-1,1]){
          if(hypot(u-164-14*(a+3*s),w-54-14*h)>21)continue;
          if(hypot(x-u,y-w)<3)return [0,4*a+8];
          return [[0,tick((x-164-42*s)/3.5+8,16)],[1,tick((y-54)/3.5-3,12)]];
        }
        return null;
      },
      judge([x,h]){
        const [l,r]=endpoints(x,h),z=[...l,...r],ok=safe(x,h);
        return [ok&&h===best,"両端の風で必要な左右の張力は順に "+pair(l)+" / "+pair(r)+"。"+
          (ok?(h===best?"両方のひもが支えられ、灯りも最も高い。":"どちらの風にも耐えられる。灯りを一目盛上げるとどちらのひもが先に限界に達するだろうか。"):
           min(...z)<=0?"つり合うには一方が押すか張力ゼロになる。ひもは引くことしかできない。梁を逆に動かしてみよう。":
           min(...z)<minT?"一方の張力が低過ぎる。風向きが変わったときにどちらが緩むかを見る。":
           "赤い数字は過負荷。水平距離を変えて、重さの一部をもう一方のひもに移してみよう。")];
      },
      motion:{ms:3700,labels:["初めの風","風をゆっくり変える","両端の張力を確認"]},
      draw({C,R,W,L,A,P,mint,blue,gold,dim,steel,ink,bg,red},[x,h],tested,phase=1){
        const X=164+28*x,Y=54+28*h,f=tested?low+(high-low)*phase:low;
        const now=need(x,h,f),tints=[blue,gold];
        W(74,17,"x = "+x+" m",mint,19);W(230,17,"h = "+h+" m",ink,19);
        L(164,32,164,189,dim,1.5,true);L(14,42,313,42,dim,5);
        R(X-91,35,182,15,steel,ink,5);
        for(let j=0;j<3;j++)L(X-6+j*6,38,X-6+j*6,48,mint,3);
        if(!tested){
          // A positive combination of tensions must lie between their
          // directions. At the beam its intercept is −h F / W.
          for(const wind of [low,high]){
            const z=164-28*h*wind/weight;
            L(164,Y,z,54,dim,1.7,true);C(z,54,3.5,bg,ink,1);
          }
        }
        for(const [j,base]of [X-84,X+84].entries()){
          const color=tints[j],slack=tested&&now[j]<=0;
          C(base,54,7,color,ink);
          if(slack)P([[base,54],[(base+164)/2,(54+Y)/2+14],[164,Y]],red,2);
          else L(base,54,164,Y,tested&&!valid(now[j],j)?red:color,3);
          if(!tested)C((base+164)/2,(54+Y)/2,6.2,bg,color,2.5);
        }
        C(164,Y,6,ink,mint);P([[155,Y+4],[173,Y+4],[181,Y+17],[147,Y+17]],ink,2,steel,true);
        C(164,Y+20,6,gold);
        if(abs(f)>.01)A(164+21*Math.sign(f),Y+11,164+21*Math.sign(f)+3.6*f,Y+11,mint,3);
        L(321,8,321,192,steel,2);
        const prefix=minT?"10–":"≤";
        W(363,18,prefix+caps[0]+" N",blue,19);W(441,18,prefix+B+" N",gold,19);
        for(const [i,g]of [low,high].entries()){
          const y=58+78*i,ready=tested&&(!i||phase===1),row=need(x,h,g);
          R(329,y-19,144,67,bg,ready?dim:steel,6);
          W(401,y,(g>0?"+":"")+g+" N",ink,19);
          for(let j=0;j<2;j++){
            const v=row[j],c=valid(v,j)?tints[j]:red;
            W(363+77*j,y+29,ready?(v>0?out(v):"緩"):"—",ready?c:tints[j],19);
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
      gesture:"上の棒の穴を押さえ、そのままばねを下へ押し込もう。下の棒で穴だけを変えると、ばねの力を保てます。",action:"加圧",
      aim(x,y,z,g){
        const [u,w]=from(g,x,y),[p,d]=g?.values||z;
        if(u<95||u>385)return null;
        if(abs(w-53)<=18){
          const hole=tick((u-112)/32,8);
          if(y-w<12)return [0,hole];
          return [[0,hole],[1,tick((y-w-16)/9,10)]];
        }
        if(abs(w-147)<=18)return [0,tick((x-112)/32,8)];
        if(abs(u-X(p))<=25&&abs(w-Y(d))<=21)return [1,tick(d-2+(y-w)/6,10)];
        return null;
      },
      judge([p,d]){
        const [a,b]=torque(p,d),ok=!a&&!b;
        return [ok,"上と下の棒で、ばねによるモーメントの大きさから外力のモーメントの大きさを引くと "+a+"、"+b+" N·マス。"+(ok?"両方の棒がつり合いました。":a+b?"2 つの差の合計がゼロになっていません。まず縮みを調整してください。":"合計は合いました。柱を動かして腕の長さを配分してください。")];
      },
      motion:{ms:3000,labels:["二つの支点を探す","上の腕の長さを測る","下の腕は右から測る"]},
      draw({R,L,C,S,W,A,mint,gold,ink,blue,bg,dim,steel},[p,d],tested,phase=1){
        const x=X(p),y=Y(d);
        for(const [i,t]of [[0,53],[10,147]]){
          R(66,t-7,348,14,steel,ink,4);
          for(let j=1;j<=9;j++)C(X(j),t,j===p?6:4,j===p?mint:bg,j===p?ink:dim,1.4);
          C(X(i),t,12,bg,gold,3);C(X(i),t,4,ink);
        }
        L(x,61,x,y,dim,10);
        for(let j=0;j<=10;j++)L(x+15,Y(j+2),x+(j%5?20:25),Y(j+2),j<=d-2?mint:dim,1.8);
        S(x,y,x,139,5,11,mint);R(x-16,y-5,32,10,mint,ink,3);
        A(400,14,400,45,gold,3);W(331,20,input+" N",gold,19);
        A(80,186,80,155,gold,3);W(151,180,output+" N",gold,19);
        const k=x<240?334:148;
        W(k,85,tested&&phase>=.5?5*d+" × "+p:p+"/10",blue,19);
        W(k,115,tested&&phase===1?5*d+" × "+(10-p):d+" cm",mint,19);
        if(tested){
          W(40,100,d*5+" N",ink,19);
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
          const x=57+120*i;L(x,33,x,183,i<2?steel:dim,2);W(x,16,i+" s",ink,19);
        }
        for(const x of [-4,0,6])W(25,Y(x),x,dim,19);
        const p1=[177,Y(u)],p2=[297,Y(p)],p3=[417,Y(q)];
        L(57,Y(0),...p1,blue,3);C(...p1,5,blue,ink,2);P([p1,p2,p3],mint,3);
        for(const k of [p2,p3])C(...k,7,mint,bg,2);
        if(tested){
          const t=3*phase,speeds=[u,first,last];
          let a=57,b=Y(0);
          for(let j=0;j<3&&j<=t;j++){
            const f=min(1,t-j),x=a+120*f,y=b-15*speeds[j]*f;
            W(117+120*j,16,(2+j)+" kg",gold,19);
            L(a,b,x,y,gold,2.5);C(a,b,4,gold,bg,1);
            a=x;b=y;
          }
          C(a,b,6,gold,ink,2);
        }
      }
    };
  });

  kit.field("multistage-rocket","二段の点火の間にある空白",v=>{
    // Each stage burns 1 kg/s. Integrate the instantaneous rocket speed
    // exactly. Separation changes the mass but gives no velocity impulse.
    const target=[[30,146],[153,168],[361,2400]][v],tol=[[1,.5],[5,1.5],[8,20]][v];
    const plan=["一段目の分離時の速さは 30±1 m/s、二段目の燃焼終了時は 146±0.5 m/s。","二段目を高度 153±5 m で点火し、燃焼終了時の速さを 168±1.5 m/s にする。","二段目の燃焼終了時は高度 361±8 m、最高点は 2400±20 m。"][v];
    const burn=(m,c,t)=>{
      const z=Math.log(m/(m-t));
      return [c*z-5*t,c*(t-(m-t)*z)-2.5*t*t];
    };
    const flight=(a,d)=>{
      const [u,h]=burn(15,180,a),ign=h+d*(u-2.5*d),w=u-5*d;
      const [delta,rise]=burn(7,120,5),V=w+delta,H=ign+5*w+rise,peak=H+V*V/10;
      const read=[[u,V],[ign,V],[H,peak]][v];
      const ok=read.map((z,i)=>abs(z-target[i])<=tol[i]+1e-8);
      return {u,h,ign,w,V,H,peak,read,ok};
    };
    const X=t=>172+20*t,Y=v=>154-.43*v;
    const show=z=>Number(z.toFixed(z<200?3:1));
    return {
      prompt:"静止から鉛直に発射する。空気抵抗なし、g＝5 m/s²。全体で 15 kg。一段目は機体 2 kg と燃料 6 kg、二段目は荷物込みで 7 kg、そのうち燃料 5 kg。各段の消費は毎秒 1 kg、相対排気速度は順に 180、120 m/s。一段目は燃料を残して分離でき、分離時に速度は変わらない。二段目は燃料を使い切る。"+plan,
      hint:"単位は kg、m、s。各段は初めの質量 M、排気速度 c で t 秒燃焼すると c ln[M／(M−t)]−5t だけ増速する。空白の区間では毎秒 5 m/s 減速する。"+
       ["最初の折れ目を見てから、空白の区間で失った速さを読む。","速度グラフの下の面積が高度。点火前は推力がなく、この部分は台形になる。","グラフ下の面積が燃焼終了時の高度。各段の初速を u とすると、燃焼中の上昇量は ut＋c[t−(M−t) ln(M／(M−t))]−2.5t²。その後さらに最終速度の二乗を 10 で割った分だけ上がる。"][v],
      why:"二段目の点火を遅らせると、点火時の位置は高く、速度は低くなる。真空でも待つほど最高点が下がるのはなぜだろうか。",
      axes:[{label:"一段目の燃焼（s）",choices:range(17,2,.25),rail:true,start:8},{label:"分離後の待ち時間（s）",choices:range(13,0,.25),rail:true,start:5}],
      action:"試験飛行",gesture:"速度グラフの金色の曲線で分離時刻を押さえ、右へ引いて無推力の区間を描こう。左の金色の環や上の青い帯で個別に調整できます。横軸は秒です。",
      aim(x,y,z,g){
        const [u,w]=from(g,x,y),[a,d]=g?.values||z;
        if(u>=18&&u<=116&&w>=86&&w<=174)return [0,tick((y-106)/3.5,16)];
        if(u>=X(a+d)-8&&u<=X(a+d+5)+8&&w>=27&&w<=62)return [1,tick(4*d+(x-u)/5,12)];
        const j=tick((u-X(2))/5,16),fuel=2+j/4;
        if(u<X(2)-12||u>X(6)+12||abs(w-Y(burn(15,180,fuel)[0]))>23)return null;
        return [[0,j],[1,tick((x-X(fuel))/5,12)]];
      },
      judge([a,d]){
        const {u,ign,w,V,H,peak,ok}=flight(a,d),pass=ok.every(Boolean);
        return [pass,"分離時の速さ "+show(u)+" m/s。二段目の点火時 "+show(ign)+" m、"+show(w)+" m/s、燃焼終了時 "+show(H)+" m、"+show(V)+" m/s。最高 "+show(peak)+" m。"+
          (pass?"二つの観測値が一致した。":ok[0]?"一つ目は範囲内。待ち時間が 0.25 s 長くなると燃焼終了時の速さは 1.25 m/s 下がる。":
           ["一段目の分離時の速さは青い帯の位置によらない。先にここを合わせる。","青い帯の左端での高度を確かめる。待つ間も上昇している。","まず燃焼終了時の高度を確認し、上昇する運動エネルギーの過不足を考える。"][v])];
      },
      motion:{ms:4250,labels:["一段目の燃焼","二段目の点火","燃焼終了から最高点を推定"]},
      draw({R,P,C,L,W,mint,gold,ink,blue,dim,bg,steel,red},[a,d],tested,phase=1){
        const {u,w,V,read,ok}=flight(a,d),b=a+d;
        const t=tested?(phase<=.5?2*b*phase:b+10*(phase-.5)):0;
        const speed=z=>z<a?burn(15,180,z)[0]:z<=b?u-5*(z-a):w+burn(7,120,z-b)[0];
        P([[38,30],[61,9],[84,30]],ink,1.5,steel,true);
        R(38,31,46,41,steel,ink,6);R(44,36,34,31,bg);
        const prop=5-max(0,t-b);
        if(prop>1e-8)R(45,67-6*prop,32,6*prop,blue);
        R(34,75,54,94,steel,ink,6);R(41,78,40,84,bg);
        if(a<6||t<a)R(42,78+14*min(a,t),38,14*(6-min(a,t)),gold);
        const ring=78+14*a;
        L(25,ring,97,ring,gold,5);C(96,ring,7,gold,ink);
        for(let j=0;j<=4;j++)L(13,106+14*j,21,106+14*j,dim,1.6);
        if(tested&&t>=a)L(30,74,92,74,mint,3.5,true);
        W(60,184,a+" s",gold,19);
        W(203,17,"待ち "+d+" s",mint,19);
        W(392,17,show(speed(t))+" m/s",ink,19);
        R(172,36,20*a,14,gold,ink,3);R(X(b),36,100,14,blue,ink,3);
        if(d>0)L(X(a),43,X(b),43,mint,3);
        for(const j of [-1,0,1])L(X(b+2.5)+6*j,38,X(b+2.5)+6*j,48,bg,2);
        L(172,65,172,154,dim,2);
        for(const z of [0,100,200]){L(172,Y(z),454,Y(z),steel,1.5,z>0);W(141,Y(z),z,dim,19);}
        for(let j=0;j<=14;j++)L(X(j),154,X(j),j%5?158:163,dim,1.5);
        for(const h of [a,b,b+5])L(X(h),53,X(h),154,dim,1,true);
        if(!tested){
          P(range(25).map(i=>[X(i/4),Y(burn(15,180,i/4)[0])]),dim,1.5);
          P(range(25).map(i=>[X(a*i/24),Y(burn(15,180,a*i/24)[0])]),gold,2.8);
          for(let i=2;i<=6;i++)C(X(i),Y(burn(15,180,i)[0]),3.6,gold,ink,1);
          L(X(a),Y(u),X(a+3),Y(u-15),mint,1.6,true);
          L(X(a),Y(u),X(b),Y(w),mint,3);
          C(X(a),Y(u),7,gold,ink,1.5);C(X(b),Y(w),4,blue,ink,1.5);
        }
        if(tested){
          const trace=(lo,hi,c)=>{
            if(t<=lo+1e-9||hi<=lo+1e-9)return;
            const pts=range(24).map(k=>{const z=lo+(min(t,hi)-lo)*k/23;return [X(z),Y(speed(z))];});
            P([[X(lo),154],...pts,[X(min(t,hi)),154]],steel,.8,steel,true);
            P(pts,c,3);
          };
          trace(0,a,gold);trace(a,b,mint);trace(b,b+5,blue);
          C(X(t),Y(speed(t)),5,ink);
        }
        const names=[["v₁","v₂"],["hᵢ","v₂"],["h₂","H"]][v];
        for(let j=0;j<2;j++){
          const ready=tested&&t>=(j?b+5:[a,b,b+5][v])-1e-8;
          const val=ready?show(read[j]):target[j]+"±"+tol[j];
          W(199+178*j,184,names[j]+" "+val+(names[j][0]==="v"?" m/s":" m"),ready?(ok[j]?mint:red):dim,19);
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
      gesture:"左下の原点から右へ押し込み、へこみの深さまで引き戻そう。最も深く押した位置は図に残ります。頂点と終点も個別に動かせます。",action:"圧縮試験",
      aim(x,y,z,g){
        const [u,w]=from(g,x,y),[d,r]=g?.values||z,depth=tick((x-48)/13,30);
        if(hypot(u-48,w-154)<21){
          if(!g||g.first)return [0,d-5];
          if(!g.peak&&depth<3)return [0,d-5];
          // A return stroke preserves the deepest indentation reached.
          g.peak=max(5,g.peak||0,depth);
          return [[0,g.peak-5],[1,min(29,depth)]];
        }
        if(hypot(u-X(d),w-40)<24){
          if(y-w>21)return [[0,d-5],[1,min(29,depth)]];
          return [0,max(0,depth-5)];
        }
        if(abs(w-154)<20&&u>=48&&u<=447)return [1,min(29,depth)];
        return null;
      },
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
        C(48,154,8,bg,mint,2);A(42,154,58,154,mint,2.4);
        if(r<d){
          const u=(x+z)/2;
          A(u+(x-z)*.1,85.6,u-(x-z)*.1,108.4,gold,2.8);
        }
        C(x,40,7,mint,ink,2);C(z,154,7,gold,ink,2);
        W(43,20,f+" N",ink,19);W(x,19,d+" cm",mint,19);W(z,180,r+" cm",gold,19);
        if(tested){
          const [a,b]=work(d,r);
          if(rebound&&r<d)C(z2,y2,6,ink,bg,1.5);else C(h,k,6,ink,bg,1.5);
          if(r<d||!rebound)W(x<282?363:185,19,fmt(a*load*load-b*rebound*(2-rebound))+" J",ink,19);
          else{
            const width=11*rebound;
            L(z-width,142,z+width,160,red,3);L(z-width,160,z+width,142,red,3);
          }
        }
      }
    };
  });

  kit.field("energy-forms","落下するおもりで蓄電",v=>{
    const efficiency=[.75,.6,.8][v];
    const start=range(10,.5,.5),stop=range(10,5.5,.5),coils=range(9,25,5);
    const task=["電気として 90 J 回収し、発電区間を出た瞬間の運動エネルギーは 30 J。使うコイルは最短にする。",
      "冷却水の熱容量は 12 J/K。温度をちょうど 3 K 上げる。制動の機械的な仕事率は最大 275 W、区間を出る時の運動エネルギーは 48 J 以上。",
      "使えるコイルは 3.5 m まで。発電区間では速さを 4～8.5 m/s に保つ。蓄えられる電気エネルギーを最大にする。"][v];
    const run=(a,b,F)=>{
      // A catch latches the mass if it loses all its kinetic energy
      // inside the active sleeve. Do not count the remaining length.
      const cross=20*b>F*(b-a),s=cross?b:a+20*a/(F-20);
      const work=F*(s-a),E=efficiency*work,Q=work-E;
      const inV=sqrt(20*a),outK=cross?20*b-work:0,outV=sqrt(outK);
      const power=F*inV,len=b-a;
      const ready=cross&&[close(E,90)&&close(outK,30),
        close(Q,36)&&power<=275&&outK>=48,len<=3.5&&inV<=8.5&&outV>=4][v];
      return {s,cross,inV,outV,outK,work,E,Q,power,len,ready};
    };
    const eligible=start.flatMap(a=>stop.flatMap(b=>coils.map(f=>run(a,b,f)))).filter(z=>z.ready);
    const shortest=min(...eligible.map(z=>z.len)),most=max(...eligible.map(z=>z.E));
    const Y=h=>15+16.8*h,X=f=>197+2.2*(f-25);
    return {
      prompt:"質量 2 kg のおもりが静止から 10 m 落下する。g＝10 m/s²。コイル内だけで一定の制動力が上向きに働き、制動による仕事の "+100*efficiency+"% が電気、残りが熱になる。出口までに止まるとロックされるので、必ず通過させる。"+task,
      hint:"おもりが 1 m 下がると 20 J が放出される。コイルの手前では全部が運動エネルギー。中では制動力と進んだ距離の積をさらに引く。"+
       ["出口の後でも加速する。最下点の運動エネルギーと混同しないように。",
        "吸熱量は熱容量と温度上昇の積。機械的な仕事率は制動力とその瞬間の速さの積で、入口で最大。",
        "制動力が重力より大きく、コイルの中で減速し続ける。入口と出口が範囲内か確かめてから回収量を増やす。"][v],
      why:"同じ長さのコイルを下にずらしても、通過したときの制動の仕事は同じ。入口の仕事率と出口の運動エネルギーはどうだろうか。途中で止まる位置があるのはなぜだろうか。",
      axes:[{label:"入口までの落下距離（m）",choices:start,rail:true,start:3},
        {label:"出口までの落下距離（m）",choices:stop,rail:true,start:6},
        {label:"制動力（N）",choices:coils,rail:true,start:5}],
      action:"おもりを放す",gesture:"左の金の入口と青の出口を上下して発電区間を決める。中央の鉄心を左右に動かして制動力を調整する。右は位置、運動、電気、熱の各エネルギー。",
      aim(x,y,z,g){
        const [u,h]=from(g,x,y);
        if(u>=312)return null;
        if(u>=174)return [2,tick((x-197)/11,8)];
        return h<103?[0,tick((y-15)/8.4-1,9)]:[1,tick((y-15)/8.4-11,9)];
      },
      judge([a,b,f]){
        const z=run(a,b,f),ok=z.ready&&(v===1||(v===0?z.len===shortest:close(z.E,most)));
        if(!z.cross)return [false,"落下距離 "+fmt(z.s)+" m で停止し、実際の蓄電は "+fmt(z.E)+" J だけ。出口で運動エネルギーが必要なので、自由落下の距離を増やすか制動の仕事を減らす。"];
        return [ok,"コイル長 "+z.len+" m、蓄電 "+fmt(z.E)+" J、発熱 "+fmt(z.Q)+" J。出口の運動エネルギー "+fmt(z.outK)+" J。"+
          ["","温度上昇 "+fmt(z.Q/12)+" K、入口の仕事率 "+fmt(z.power)+" W。","入口と出口の速さ "+fmt(z.inV)+"、"+fmt(z.outV)+" m/s。"][v]+
          (ok?"エネルギーの配分と条件がすべて合った。":
          [!close(z.E,90)?"まず制動力と長さの積を見る。":z.ready?"蓄電量も出口の運動エネルギーも合った。コイルはまだ短くできる。":"制動の仕事を保ち、コイルをずらす。",
           !close(z.Q,36)?"温度上昇から必要な熱を求める。":z.power>275?"入口の仕事率が高過ぎる。力を弱めてみよう。":"出口の運動エネルギーが不足。区間全体を下げてみよう。",
           z.len>3.5?"コイルが足りないので発電区間を短くする。":z.inV>8.5?"制動の開始が遅く、入口で速過ぎる。":z.outV<4?"出口で遅過ぎる。おもりに運動エネルギーを残す。":"速さは範囲内。制動の仕事を増やしてみよう。"][v])];
      },
      motion:{ms:3950,mid:.3,labels:["自由落下","発電区間に入る","エネルギーの行き先"]},
      draw({R,L,C,W,A,P,ink,gold,steel,bg,blue,mint,dim,red},[a,b,f],tested,phase=1){
        const z=run(a,b,f),p=tested?phase:0,middle=min(1,max(0,(p-.3)/.45));
        const iv=z.inV,ov=z.outV,kv=sqrt(max(0,200-z.work)),late=max(0,(p-.75)*4);
        const s=p<.3?a*(p/.3)**2:p<.75?a+(z.s-a)*middle*(2*iv+(ov-iv)*middle)/(iv+ov):
          z.s+(z.cross?(10-b)*late*(2*ov+(kv-ov)*late)/(ov+kv):0);
        const work=f*max(0,min(z.s,s)-a),stalled=!z.cross&&p>=.75;
        const kin=stalled?0:max(0,20*s-work),speed=sqrt(kin);
        const E=efficiency*work,Q=work-E;
        const y=Y(s),top=Y(a),base=Y(b),pull=X(f);
        for(const x of [68,115])L(x,12,x,189,steel,4);
        for(let j=0;j<=20;j++)L(65,Y(j/2),69,Y(j/2),dim,1.6);
        R(76,top,30,base-top,steel,ink,3);
        for(let h=top+4;h<base-3;h+=7)L(77,h+2,105,h-2,gold,2);
        L(67,top,114,top,gold,4);C(67,top,6,gold,ink);W(32,top,a+" m",gold,19);
        L(67,base,115,base,blue,4);C(115,base,6,blue,ink);W(149,base,b+" m",blue,19);
        R(80,y-9,22,18,bg,stalled?red:ink,3);C(91,y,5,stalled?red:mint);
        L(72,195,110,195,dim,3);
        W(238,18,f+" N",gold,19);
        R(186,45,116,12,steel,ink,4);R(258,32,42,38,bg,dim,5);
        for(let j=0;j<5;j++)R(262+7*j,35,6,32,gold);
        R(179,45,pull-176,12,dim,ink,3);C(pull,51,8,gold,bg);
        const passed=p>=.75&&z.cross;
        const finalRead=v===2?Number(z.outV.toFixed(2))+" m/s":fmt(z.outK)+" J";
        W(244,94,passed?"出口 "+finalRead:fmt(speed)+" m/s",stalled?red:ink,19);
        const entrance=v===2?Number(z.inV.toFixed(2))+" m/s":Number(z.power.toFixed(1))+" W";
        W(244,131,p>=.3?"入口 "+entrance:"—",gold,19);
        W(238,170,v===1?fmt(Q/12)+" K":fmt(b-a)+" m",v===1?red:dim,19);
        const rows=[["位置 · ",200-20*s,blue],["運動 · ",kin,gold],["電気 · ",E,mint],["熱量 · ",Q,red]];
        for(const [j,[name,n,c]]of rows.entries()){
          const v=20+47*j;
          W(389,v,name+fmt(abs(n)<1e-8?0:n)+" J",c,19);
          R(318,v+15,142,9,steel);if(n>1e-8)R(318,v+15,.71*n,9,c);
        }
      }
    };
  });

  kit.field("rotation","三回の閃光の間にどちらへ回ったか",v=>{
    const time=[[.25,.5,1],[.5,.75,1],[.25,.75,1]][v];
    const photo=[[67.5,180,180],[0,247.5,180],[135,135,0]][v];
    // The two dials set signed instantaneous speeds. The camera sees
    // orientation modulo one turn, never the accumulated angle.
    const angle=(u,w,t)=>360*(u*t+(w-u)*t*t/2);
    const read=(u,w)=>time.map(t=>(angle(u,w,t)%360+360)%360);
    const hand=(x,y,r,a)=>[x+r*sin(rad(a)),y-r*cos(rad(a))];
    return {
      prompt:"円盤の印は真上から出発し、一秒間の角加速度は一定です。時計回りが正です。始めと終わりの回転速度を調整し、向きだけが残った三枚の写真を再現してください。途中で逆転することもあります。",
      hint:"始めと終わりの回転速度を直線で結びます。各撮影時刻までの回転速度と時間のグラフの符号付き面積が回転数です。一回転の違いは写真に写りますか。",
      why:"印が元の向きを示すのは、一周したときも引き返したときも同じです。二つを見分けるには、四回目の閃光をいつにしますか。",
      axes:["初め（回転/s）","一秒後（回転/s）"].map(label=>({label,choices:range(13,-3,.5),start:8,rail:true})),
      gesture:"内側の目盛りは初め、外側は 一秒後の回転速度です。真上をゼロとして左に回すと負の値になります。",
      action:"三回発光",
      aim(x,y,z,g){
        const [u,h]=from(g,x,y),r=hypot(u-99,h-97);
        if(r<40||r>99||hypot(x-99,y-97)<18)return null;
        const axis=r<69?0:1;
        let a=atan2(x-99,97-y)*180/PI;
        if(abs(a)>143)a=(z[axis]<0?-1:1)*135;
        return [axis,tick(a/22.5+6,12)];
      },
      judge([u,w]){
        const obs=read(u,w),i=obs.findIndex((a,j)=>a!==photo[j]);
        const result="時計回りに読んだ角度は "+obs.join("°、")+"°。角加速度は "+(w-u)+" 回転/s²。";
        if(i<0)return [true,result+(u*w<0?"逆転した時刻は "+fmt(u/(u-w))+" s。":"向きは変わらず、合計の回転数は "+(u+w)/2+" 回転。")];
        return [false,result+time[i]+" 秒の向きが合いません。"+
          (obs[2]===photo[2]?"最後の写真は一致します。早い時刻までの回転角を見直してください。":
           "平均回転速度から 一秒間の総回転角を調べてください。一周分の違いにも注意してください。")];
      },
      motion:{ms:4100,mid:time[1],labels:["印は真上","二枚目の写真を重ねる","三回の向きを比べる"]},
      draw({L,R,P,C,A,W,ink,dim,steel,bg,mint,gold,blue,red},[u,w],tested,phase=1){
        const now=tested?phase:0,obs=read(u,w);
        for(const [r,z,c]of [[55,u,mint],[83,w,gold]]){
          const p=(a,d=0)=>hand(99,97,r+d,a);
          P(range(73).map(j=>p(-135+j*3.75)),steel,10);
          for(let j=-6;j<=6;j++)L(...p(22.5*j,-5),...p(22.5*j,j%2?4:8),j?dim:ink,2);
          P(range(33).map(j=>p(z*45*j/32)),c,3);
          C(...p(z*45),7,c,ink,2);
        }
        W(41,177,"−3",ink,19);W(156,177,"+3",ink,19);
        C(99,97,37,bg,dim,1.6);
        for(let a=0;a<360;a+=90)C(...hand(99,97,32,a),2,ink);
        A(99,97,...hand(99,97,29,angle(u,w,now)),blue,4);
        C(99,97,4,ink);W(99,174,Number(now.toFixed(2))+" s",blue,19);
        W(260,18,"ω₀  "+u+" 回転/s",mint,19);W(397,18,"ω₁  "+w+" 回転/s",gold,19);
        for(const [j,t]of time.entries()){
          const y=58+53*j,show=tested&&now>=t,c=obs[j]===photo[j]?mint:red;
          R(194,y-24,277,48,bg,steel,8);
          W(228,y,t+" s",dim,19);
          C(277,y,19,steel,dim,1.3);L(277,y,277,y-17,dim,1.3);
          C(...hand(277,y,15,photo[j]),4,bg,ink,2);
          W(341,y,photo[j]+"°",ink,19);
          if(show){
            A(277,y,...hand(277,y,15,obs[j]),c,2.6);
            W(427,y,obs[j]+"°",c,19);
          }else W(427,y,"—",dim,19);
        }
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
      gesture:"楕円の一番上のペン先を動かそう。左右に動かすと青いピンが移り、上下に動かすと糸の長さが変わります。ピンや右の糸の端だけでも調整できます。",action:"軌道を描く",
      aim(x,y,z,g){
        const [u,w]=from(g,x,y),[d,l]=g?.values||z;
        if(abs(u-337)<24&&w>=46&&w<=192)return [1,tick((y-65)/11,10)];
        if(abs(w-100)<=17&&u>=131&&u<=227)return [0,tick((x-148)/9,7)];
        const o=orbit(d,l);
        if(!o||hypot(u-X(o.c),w-Y(o.b))>25)return null;
        // At the top vertex the pen bisects the foci. Infer the total
        // string length as the sum of the two actual pen-to-pin distances.
        if(hypot(x-u,y-w)<3)return [0,2*d-1];
        const i=tick((x-139)/4.5-1,7),c=(i+1)/4;
        const length=2*hypot(c,max(0,(100-y)/18));
        return [[0,i],[1,tick((length-4)*2,10)]];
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
          if(!tested){
            L(pen[0],pen[1],pen[0],100,mint,1.8,true);
            C(...pen,9,bg,mint,1.7);
          }
          P([[139,100],pen,[X(d),100]],ink,1.5);C(...pen,5,ink);
          if(tested&&phase>=.5)C(139,Y(o.p),7,"none",gold,2);
        }else if(tested){
          L(139,83,X(l*phase),83,gold,3);
          C(X(l*phase),83,4,ink);
        }
        C(139,100,8,gold);C(X(d),100,6,blue,ink,2);
        C(316,40,21,steel,ink,2);C(316,40,10,bg,dim,2);L(337,40,337,y,ink,3);C(337,y,8,mint,ink,2);
        W(406,48,l+" AU",mint,19);W(406,100,d+" AU",blue,19);
        if(tested&&o&&phase>=.5)W(406,153,fmt(sqrt(o.t2))+" yr",ink,19);
      }
    };
  });

  kit.field("ticker-tape","折り返しから打点の間隔を復元する",v=>{
    const [lo,end,pairs]=[[14,30,4],[22.32,35.12,4],[15.42,26.76,0]][v];
    const X=x=>24+9.3*x,N=n=>112+40*n;
    // At the turning point the velocity vanishes. Count pairs of punches
    // by reflection in time, not by distances rounded for the display.
    const place=(n,b,ms)=>30+100*(ms/1000)**2*n*(n-2*b);
    const measure=(b,ms)=>{
      const all=range(9).map(n=>place(n,b,ms)),first=min(...all);
      const double=range(9).filter(n=>n<b&&Number.isInteger(2*b-n)&&2*b-n<=8);
      return {all,first,last:all[8],count:double.length};
    };
    const read=x=>Number(x.toFixed(8));
    return {
      prompt:"台車は 30 cm の位置から左向きに動き、右向きの加速度は 200 cm/s² です。等間隔で 0 番から 8 番まで打点します。折り返す時刻と打点間隔を復元してください。左端の穴は "+lo+" cm、最後の穴は "+end+" cm、二重の穴は "+pairs+" か所です。",
      hint:"折り返しからの時間が同じなら行きと帰りの位置は重なります。番号を折り重ねて何組重なるか調べます。折り返しからの距離は加速度と時間の二乗の積の半分です。",
      why:"左端の穴も打点した瞬間の位置です。各区間の中点でもう一つ打点すると、どんな場合に折り返しの位置を記録できますか。",
      axes:[{label:"折り返す拍",choices:range(9,3,.25),start:1,rail:true},
        {label:"打点間隔（ms）",choices:range(9,60,5),start:2,rail:true}],
      gesture:"上の折り目で折り返す拍を選び、下の金色の三角を動かして一拍の時間を調整します。三角は実際の折り返し位置を示します。",
      action:"打って折る",
      aim(x,y,z,g){
        const [u,h]=from(g,x,y);
        if(h<83)return u>170&&u<370?[0,tick((x-N(3))/10,8)]:null;
        if(u>333||h>166)return null;
        const b=(g?.values||z)[0],ms=100*sqrt(max(0,30-(x-24)/9.3))/b;
        return [1,tick((ms-60)/5,8)];
      },
      judge([b,ms]){
        const m=measure(b,ms),ok=close(m.first,lo)&&close(m.last,end)&&m.count===pairs;
        const note="左端の穴 "+read(m.first)+" cm、最後の穴 "+read(m.last)+" cm、二重の穴 "+m.count+" か所。";
        if(ok)return [true,note+"実際の折り返しは "+read(place(b,b,ms))+" cm。"];
        return [false,note+(m.count!==pairs?"折り目の両側で対になる点はどれですか。":
          !close(m.last,end)&&Math.sign(m.last-30)!==Math.sign(end-30)?"始点と終点から折り目までの時間を比べると、どちらが右に来ますか。":
          "打点間隔を変えても穴の間隔が変わるだけで、重なる組数は変わりません。")];
      },
      motion:{ms:4400,mid:.65,labels:["左に出発","最後の打点","往復の拍を重ねる"]},
      draw({L,C,R,P,A,W,ink,bg,dim,steel,mint,blue,red,gold},[b,ms],tested,phase=1){
        const m=measure(b,ms),n=tested?min(8,8*phase/.65):0;
        const fold=tested?max(0,(phase-.65)/.35):0,turn=X(place(b,b,ms));
        const right=N(b+(8-b)*cos(PI*fold));
        R(99,33,N(b)-99,27,steel,dim,4);
        P([[N(b),33+16*fold],[right,33+18*fold],[right,60+18*fold],[N(b),60+16*fold]],gold,1.4,bg,true);
        for(let i=0;i<=8;i++){
          W(N(i),17,i,i<=b?blue:gold,19);
          if(i<=b)C(N(i),47,4,blue);
          else{
            const h=N(b+(i-b)*cos(PI*fold));
            if(fold>.98&&2*b>=i&&Number.isInteger(2*b))L(h,48,h,47+16*fold,mint,2);
            C(h,47+16*fold,4,gold,ink,1);
          }
        }
        L(N(b),27,N(b),79,mint,3);R(N(b)-8,68,16,10,mint,ink,3);
        W(49,17,"n = "+b,mint,19);
        if(fold>.98){
          const pairs=range(9).filter(i=>i<b&&2*b-i<=8&&Number.isInteger(2*b-i)).map(i=>i+" ↔ "+(2*b-i));
          if(!pairs.length)W(387,54,"n₁ + n₂ = "+2*b,gold,19);
          else for(let row=0;row<2;row++)W(387,41+24*row,pairs.slice(row*2,row*2+2).join("  ·  "),gold,19);
        }
        R(16,95,447,34,steel,dim,3);
        for(let i=0;i<=46;i++)L(X(i),128,X(i),i%5?124:120,dim,1.3);
        C(X(lo),110,7,"none",ink,1.5);R(X(end)-7,103,14,14,"none",ink,2);
        C(X(30),110,3.5,blue);
        if(tested){
          for(let i=0;i<=n;i++){
            const h=X(m.all[i]);
            if(i>b&&Number.isInteger(2*b-i)&&2*b>=i)C(h,110,5.5,"none",gold,1.9);
            else C(h,110,2.8,i<=b?blue:gold);
          }
          const x=X(place(n,b,ms));
          L(x,85,x,102,mint,3);C(x,103,3,mint);
        }else A(X(30),87,X(30)-35,87,blue,2);
        P([[turn,129],[turn-9,145],[turn+9,145]],ink,1,gold,true);
        W(turn<174?256:84,145,"x* ≈ "+Number(place(b,b,ms).toFixed(3))+" cm",gold,19);
        W(386,144,ms+" ms",gold,19);
        if(tested&&n===8){
          W(92,176,"○ "+read(m.first)+" cm",close(m.first,lo)?mint:red,19);
          W(263,176,"□ "+read(m.last)+" cm",close(m.last,end)?mint:red,19);
          W(408,176,"◎ × "+m.count,m.count===pairs?mint:red,19);
        }else{
          W(92,176,"○ "+lo+" cm",ink,19);W(263,176,"□ "+end+" cm",ink,19);W(408,176,"◎ × "+pairs,ink,19);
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
      gesture:"上の目盛りを読み、下のスリーブを引いて主尺を早送りしよう。右の円盤を時計回りに回すと 1 目盛りで 0.01 mm 広がり、ゼロを越えると主尺も動きます。",action:"リングを試す",
      aim(x,y,z,g){
        const [a,w]=from(g,x,y),[h,b]=g?.values||z;
        const sleeve=X(2*h)+.4*b;
        if(abs(w-148)<32&&a>=19&&a<292){
          const offset=a>=sleeve-9&&a<=sleeve+48?a-sleeve:0;
          return [0,tick((x-offset-X(0)-.4*b)/20,10)];
        }
        if(abs(hypot(a-382,w-100)-65)>25||hypot(x-382,y-100)<16)return null;
        // Accumulate sub-ticks; crossing zero advances the sleeve one
        // full 0.5 mm pitch. The upper and lower stops cannot wrap.
        const phi=atan2(x-382,100-y);
        if(!g||g.first){
          const j=round(50*(1+phi/(2*PI)))%50;
          if(g){g.last=phi;g.diameter=100*h+j;}
          return [1,j];
        }
        const d=phi-g.last;
        g.last=phi;g.diameter=max(0,min(549,g.diameter+25*atan2(sin(d),cos(d))/PI));
        const count=round(g.diameter);
        return [[0,Math.floor(count/50)],[1,count%50]];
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
            if(!(i%2))W(min(t,x-9),y-26,i/2,ink,19);
          }
          R(x,y-26,42,52,bg,c,4);
          if(!k)L(X(n),y,X(n),y+(n%2?11:-11),ink,2);
          for(const i of [-2,-1,0,1,2])L(x,y+10*i,x+(i?6:11),y+10*i,c,1.5);
          W(x+26,y,k,c,19);
        }
        C(382,100,76,steel,dim,2);C(382,100,57,bg,dim,1);
        for(let i=0;i<50;i++)C(...edge(i),i%5?1.5:3,ink);
        L(382,22,382,41,ink,2.5);
        const p=edge(b);L(382,100,...p,mint,2);C(...p,7,mint,ink,1.5);C(382,100,44,bg);
        W(382,tested?86:100,tested?(h+b/100).toFixed(2):String(b),mint,19);
        if(tested){
          const f=min(1,phase*2),g=max(0,phase*2-1),raw=whole/2+j*f/100;
          const z=raw+2*g*coat/100;
          W(382,114,"mm",dim,19);
          // The diameter grows on both sides of the fixed centre.
          const mid=257,r=8.5*z,a=8.5*raw;
          C(mid,43,r,gold,ink,1);C(mid,43,a,steel,dim,1);
          L(mid-r,43,mid+r,43,ink,2);
          for(const x of [mid-r,mid+r])L(x,39,x,47,gold,3);
          W(mid,91,z.toFixed(2)+" mm",gold,19);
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
      gesture:"机上の金の輪を横に引くと垂れた長さを片側から反対側へ移せます。脚の矢印を上下に動かすと両端がそろって伸縮します。端だけを引くこともできます。",action:"手を離す",
      aim(x,y,z,g){
        const [u,h]=from(g,x,y),[l,r]=(g?.values||z).map(d=>2*d-1);
        const edge=96+8*(l+r);
        if(abs(u-240)<27&&abs(h-38)<22){
          const shift=max(l-7,-r,min(l,7-r,round((x-u)/16)));
          return [[0,l-shift],[1,r+shift]];
        }
        if(abs(u-240)<25&&abs(h-105)<29){
          const shift=max(-min(l,r),min(7-max(l,r),round((y-h)/16)));
          return [[0,l+shift],[1,r+shift]];
        }
        const side=u>240?1:0;
        if(hypot(u-(side?480-edge:edge),h-54-16*(side?r:l))>28)return null;
        return [side,tick((side?r:l)+(y-h)/16,7)];
      },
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
          C(z,38+d*32,7,c,ink,2);W(z,187,d+" m",c,19);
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
              W(z+52*side,p,d*10+" N",c,19);
            }
          }
        }
        if(!tested){
          C(240,38,10,bg,gold,3);
          L(224,38,256,38,gold,2);
          for(const d of [-1,1]){
            P([[240+d*12,33],[240+d*17,38],[240+d*12,43]],gold,2);
            P([[233,105+d*10],[240,105+d*17],[247,105+d*10]],ink,2);
          }
          L(240,88,240,122,ink,2);C(240,105,6,gold,bg,2);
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
    // The second dial lies normal to the slot. Its positive ray follows
    // the force applied to the wall (opposite the contact force on the ring).
    const dial=(p,q)=>{
      const s=(x*q-c*p<0?-1:1)/hypot(p,q);
      return [q*s,p*s];
    };
    return {
      prompt:"水平な力の実験台を真上から見ます。リングに盤面内で右向き "+a+" N、左向き "+b+" N と"+(c>0?"上向き ":"下向き ")+abs(c)+" N が働きます。滑らかな直線の溝で運動を制限します。溝に沿う合力をゼロにし、側面が受ける垂直抗力を示してください。",
      hint:"3 つの力を合成します。溝の壁は溝に垂直な方向にだけ押すことができ、溝に沿う成分は消せません。原点と結ぶと合力に垂直になる格子点はどこですか？",
      why:"滑らかな溝だけでリングをつり合わせられます。水平な力の 1 つを少し強くすると、リングは溝のどちらの端へ滑りますか？",
      axes:[{label:"溝の穴 x",choices:range(11,-5),rail:true,start:5},{label:"溝の穴 y",choices:range(5,1),start:3},{label:"溝の壁の力（N）",choices:range(13),rail:true,start:3}],
      gesture:"左の盤の上半分で溝を回して格子点に固定します。右の盤も連動して回ります。溝に垂直な破線に沿い、輪が壁を押す力を 1 目盛り 1 N で引き出そう。",action:"溝を固定",
      aim(x,y,z,g){
        const [u,w]=from(g,x,y),[p,q]=g?.values||z;
        if(u>=43&&u<=246&&w>=6&&w<=103)
          return [[0,tick((x-65)/16,10)],[1,tick((84-y)/16,4)]];
        const [dx,dy]=dial(p,q);
        if(hypot(u-365,w-88)>89||abs((u-365)*dy-(w-88)*dx)>27)return null;
        return [2,tick(abs((x-365)*dx+(y-88)*dy)/5.5,12)];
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
        const [dx,dy]=dial(p,q),at=d=>[365+5.5*d*dx,88+5.5*d*dy];
        C(365,88,76,bg,dim,2);
        L(365-60*dy,88+60*dx,365+60*dy,88-60*dx,steel,14);
        L(...at(-12),...at(12),dim,2,"3 3");
        for(const k of range(25,-12))C(...at(k),k%3?1.8:3,dim);
        if(n)A(365,88,...at(n),gold,3);
        C(...at(n),6,gold,ink,2);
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
            const point=at(f*g);
            L(365,88,...point,mint,3);
            C(...point,7,"none",mint,2.4);
          }
        }
        C(145,100,7,bg,ink,2);
        W(365,183,n+" N",gold,19);
      }
    };
  });

  kit.field("spring-series-parallel","2 本目のばねが働く瞬間",v=>{
    const [x,y,p,q]=[[5,9,9.5,19.5],[7,9,13,19],[1,4,1,11.5]][v];
    const load=(g,k,d)=>d+k*max(d-g,0)/100;
    const Y=d=>108+6*d;
    return {
      prompt:"1 本目のばねは 100 N/m。並列の 2 本目にはフックに隙間があります。水平板をゆっくり "+x+"、"+y+" cm 下げたときの張力の合計はそれぞれ "+p+"、"+q+" N。隙間と 2 本目のばね定数を復元してください。",
      hint:"まず 1 本目の張力を引きます。板の下降距離が隙間を超えると 2 本目が伸び始めます。2 本目の 2 回の張力の差から何が分かりますか？",
      why:"遅れて働くばねがあると、力と変位のグラフの傾きはどこで変わりますか？張力の合計を 1 回測るだけで隙間と硬さは区別できますか？",
      axes:[{label:"隙間（cm）",choices:range(8,1),rail:true,start:2},{label:"2 本目（N/m）",choices:range(6,50,50),start:1}],
      gesture:"右のばねを、板がフックに触れ始める高さまで引こう。板を動かして接触位置を変えることもできます。左の二つの印は指定された測定位置です。",action:"ゆっくり引く",
      aim(x,y,z,g){
        const [u,w]=from(g,x,y);
        const col=tick((u-306)/64,2),row=w>100?1:0;
        const rack=abs(u-306-64*col)<31&&abs(w-57-86*row)<38;
        const gap=tick((y-Y(1))/6,7);
        if(rack){
          const spring=col+3*row;
          if(x<=239&&x>=12&&y>=90&&y<=177)return [[0,gap],[1,spring]];
          return [1,spring];
        }
        if(u>=7&&u<=240&&w>=92&&w<=176)return [0,gap];
        return null;
      },
      judge([g,k]){
        const a=load(g,k,x),b=load(g,k,y),ok=close(a,p)&&close(b,q);
        return [ok,"張力の合計は順に "+fmt(a)+"、"+fmt(b)+" N。"+(ok?"両方の荷重で一致しました。":a===x&&b===y?"2 本目にはまだ力がかかっていません。":"2 本目の力の増分と実際に伸びた距離を比べてください。")];
      },
      motion:{ms:3200,mid:x/y,labels:["フックの隙間を見る","最初の張力を記録","張力の増分を調べる"]},
      draw({S,R,L,C,W,ink,mint,gold,blue,steel,bg,dim},[g,k],tested,phase=1){
        // The setup shows first contact. It is the displacement at
        // which the second spring takes up the slack, still at zero load.
        const d=tested?phase*y:g;
        const plate=Y(d),h=86+6*max(0,d-g),tip=86+6*(d-g);
        L(30,22,235,22,steel,6);S(80,26,80,plate-1,10,9,blue);S(184,26,184,h-10,8,6+k/60,mint);
        L(184,h-10,184,h,ink,2);L(166,h,202,h,ink,4);
        for(const s of [-1,1]){L(184+22*s,tip,184+14*s,tip,gold,5);L(184+22*s,tip,184+22*s,plate,gold,3);}
        R(39,plate,190,11,steel,ink,2);
        W(127,45,g+" cm",gold,19);
        // Show just the unclosed gap, not the entire travel of the plate.
        if(tip<h){
          L(217,tip,217,h,dim,1.8);
          for(const y of [tip,h])L(211,y,223,y,gold,2);
        }
        L(22,Y(0),22,Y(9),dim,1.6);L(22,Y(0),22,plate,blue,3);
        for(const i of range(10))L(18,Y(i),26,Y(i),dim,1.3);
        for(const a of [x,y])L(12,Y(a),35,Y(a),ink,2.3);
        C(22,plate,4,blue);
        if(!tested){
          L(39,Y(0),229,Y(0),dim,1.4,true);
          C(165,h,4,gold,ink,1);C(203,h,4,gold,ink,1);
        }
        if(tested){
          const current=Number(load(g,k,d).toFixed(2));
          W(136,186,phase===1?fmt(load(g,k,x))+" / "+current+" N":Number(d.toFixed(2))+" cm · "+current+" N",ink,19);
        }
        for(const i of range(6)){
          const x=306+i%3*64,h=i<3?57:143;
          R(x-28,h-35,56,71,bg,(i+1)*50===k?mint:steel,5);
          S(x,h-28,x,h+4,4,6+(i+1)*.85,(i+1)*50===k?mint:dim);
          W(x,h+20,50*(i+1),ink,19);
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
        W(271,56,r+" cm",gold,19);W(271,144,s+" cm",mint,19);
        R(307,28,151,144,bg,ink,5);
        if(tested){
          // Construct the footprint before applying the full load.
          const u=min(1,phase/.8),theta=i=>-PI/2+2*PI*u*i/64;
          const arc=d=>range(65).map(i=>[382+8*d*cos(theta(i)),100+8*d*sin(theta(i))]);
          if(s>r){
            P([...arc(s),...arc(r).reverse()],blue,1.5,blue,true);
            L(382+8*r*cos(theta(64)),100+8*r*sin(theta(64)),382+8*s*cos(theta(64)),100+8*s*sin(theta(64)),ink,2);
            if(u===1)W(382,184,phase===1?fmt(pressure(r,s))+" kPa":force+" N",ink,19);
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
        W(122,47,n+" ×",gold,19);A(95,100,151,100,gold,3);
        C(303,100,78,"none",steel,2);for(let t=-150;t<=150;t+=30)C(...tip(t,78),3,dim);
        // Equal entrance and exit tangents meet at the dial centre.
        // A circular bend keeps even the sharpest turn wider than the bore.
        const end=tip(a,78),theta=rad(a),r=a?78*cos(theta/2)/sin(theta/2):0;
        const pos=u=>a?[225+r*sin(theta*u),100-r*(1-cos(theta*u))]:[225+156*u,100];
        const line=range(33).map(i=>pos(i/32));
        for(const [c,w]of [[steel,17],[bg,10]]){
          L(174,100,225,100,c,w);P(line,c,w);
        }
        C(...end,8,mint,ink,2);W(427,99,a+"°",mint,19);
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
          W(c,79,m+" N·s",ink,19);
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
        W(210,176,"0",ink,19);W(X(goal),176,goal+" m",gold,19);
        if(tested){
          W(78,176,fmt(time)+" s",mint,19);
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
      gesture:"位置エネルギーの折れ線上の一点から別の点まで引き、往復できる区間を描こう。両端の輪は別々に動かせます。両端の高さと途中の山を比べよう。",action:"出発",
      aim(x,y,[a,b],g){
        const [p,q]=g?.values||[a,b],[u,w]=from(g,x,y);
        const distance=(u,w,z)=>hypot(X(z)-u,Y(potential(z))-w);
        const closest=(u,w)=>range(21).reduce((i,j)=>distance(u,w,j/2)<distance(u,w,i/2)?j:i,0);
        const i=closest(u,w),j=closest(x,y);
        if(distance(u,w,i/2)>23)return null;
        const l=distance(u,w,p),r=distance(u,w,q);
        if(min(l,r)<16)return [l<r||l===r&&x<X(p)?0:1,j];
        if(hypot(x-u,y-w)<7)return [abs(i-2*p)<abs(i-2*q)?0:1,i];
        return [[0,min(i,j)],[1,max(i,j)]];
      },
      judge([a,b]){
        const ok=a<start&&b>start&&reachable(a)&&reachable(b);
        return [ok,"全エネルギーは "+E+" J、両方の輪の位置エネルギーは "+potential(a)+"、"+potential(b)+" J。"+(ok?"両端で運動エネルギーがゼロになり、途中に越えられない山はありません。":a>=start||b<=start?"両方の輪を出発点の左右に置いてください。":potential(a)!==E||potential(b)!==E?"運動エネルギーがちょうどゼロになる所に輪を移してください。":"途中にもっと高い位置エネルギーの山があります。範囲を狭めてください。")];
      },
      motion:{ms:3900,labels:["全エネルギーを読む","右の折り返し点まで","同じ道を左にたどる"]},
      draw({L,C,P,A,W,dim,gold,mint,blue,ink,steel,bg},[a,b],tested,phase=1){
        for(const i of range(11)){L(X(i),31,X(i),161,steel,1);if(i%2===0)W(X(i),180,i,dim,19);}
        for(const u of [1,4,7,10]){L(47,Y(u),437,Y(u),steel,1);W(23,Y(u),u,dim,19);}
        W(67,13,"U (J)",dim,19);W(462,180,"m",dim,19);
        P(heights.map((u,i)=>[X(i),Y(u)]),ink,2.5);
        C(X(start),Y(1),5,ink,bg,1);A(X(start)+5,Y(1),X(start)+34,Y(1),ink,2);
        if(!tested){
          const h=Y(potential(a));
          L(X(a),h,X(b),h,mint,1.6,true);
          L(X(b),h,X(b),Y(potential(b)),blue,1.6,true);
          for(let i=0;i<=20;i++)C(X(i/2),Y(potential(i/2)),1.9,ink);
        }
        if(tested){
          const [x,k]=phase<=.5?right(2*phase):left(2*phase-1);
          L(47,Y(E),437,Y(E),gold,1.5,"6 4");
          L(X(phase<=.5?start:x),Y(E),X(phase<=.5?x:stops[1]),Y(E),gold,3);
          L(X(x),Y(E),X(x),Y(E-k),gold,2);
          C(X(x),Y(E-k),5,gold,bg,1);
          W(240,15,"K = "+fmt(k)+" J",gold,19);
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
    const X=t=>277+t*.41,Y=h=>164-11*h;
    const dial=(i,r)=>[203+r*cos(rad(-225+270*i/14)),96+r*sin(rad(-225+270*i/14))];
    return {
      prompt:"貯水池の水面積は 100 m²、最初の落差は "+h+" m。流量一定で補給なし、下流の水位は一定です。効率 80%、水の密度は 1000 kg/m³、g＝10 m/s²。発電量は合計 "+e+" MJ、停止直前の出力は "+p+" kW。",
      hint:"水面積に水位の低下量を掛けると水量です。発電量には平均落差、停止直前の出力には最後の落差を使います。流量から時間を逆算します。",
      why:"流量が同じでも出力は一定ではありません。水位が下がる間も出力を一定に保つには流量をどう調整しますか？",
      axes:[{label:"最後の落差（m）",choices:range(h-1,1),rail:true,start:h/2-1},{label:"時間（s）",choices:range(15,50,25),rail:true,start:2}],
      gesture:"貯水槽の壁で停止用の浮標を動かし、中央のタイマーを回そう。一度に一つずつ変え、右図の傾きと流量を比べよう。",action:"放水",
      aim(x,y,z,g){
        const [u,w]=from(g,x,y);
        if(u>=14&&u<=142&&w>=Y(h)-6&&w<=166)return [0,tick((153-y)/11,h-2)];
        if(abs(hypot(u-203,w-96)-48)>25||w>155||hypot(x-203,y-96)<13)return null;
        const start=(g?.values||z)[1]/25-2;
        if(hypot(x-u,y-w)<4)return [1,start];
        const dist=i=>{const [a,b]=dial(i,48);return hypot(a-x,b-y);};
        return [1,range(15).reduce((p,i)=>dist(i)<dist(p)?i:p,0)];
      },
      judge([z,t]){
        const {flow,E,end}=run(z,t),ok=close(E,e)&&close(end,p);
        return [ok,"流量は "+fmt(flow)+" m³/s、発電量は "+fmt(E)+" MJ、最後の出力は "+fmt(end)+" kW。"+(ok?"総発電量と最後の出力が合いました。":!close(E,e)?"まず最後の水位で使えるエネルギーを変えてください。":"最後の水位を保ち、放水時間で流量を変えてください。")];
      },
      motion:{ms:3300,labels:["最高水位から放流","平均落差に印を付ける","終値と総発電量を比べる"]},
      draw({R,C,L,P,W,dim,steel,blue,mint,gold,ink,bg},[z,t],tested,phase=1){
        const x=X(t),y=Y(z),now=tested?h-(h-z)*phase:z;
        R(19,Y(h),112,164-Y(h),steel);R(19,Y(now),112,164-Y(now),blue);
        P([[19,23],[19,164],[131,164],[131,23]],dim,5);
        L(19,Y(h),131,Y(h),ink,2,"4 4");W(74,181,Number(now.toFixed(2))+" m",blue,19);
        for(let i=1;i<h;i++)L(24,Y(i),35,Y(i),ink,1.5);
        C(130,y,8,mint,ink,2);L(110,y,130,y,ink,2);
        const j=t/25-2;
        C(203,96,53,bg,dim,2);
        for(let i=0;i<=14;i++)L(...dial(i,41),...dial(i,51),i<=j?mint:dim,2.5);
        L(203,96,...dial(j,47),mint,3);C(...dial(j,47),6,mint,ink,1.5);C(203,96,5,ink);
        if(tested)L(203,96,...dial(-2+(j+2)*phase,36),ink,2.5);
        W(203,176,t+" s",mint,19);
        if(!tested)W(203,17,fmt(run(z,t).flow)+" m³/s",ink,19);
        for(const i of range(h+1))L(277,Y(i),441,Y(i),steel,1);
        for(let i=0;i<=400;i+=50)L(X(i),164,X(i),171,dim,1.5);
        L(277,Y(h),x,y,blue,3);C(x,y,6,mint,ink,2);L(x,y,x,164,mint,1.5,"3 4");
        W(277,184,"0",dim,19);W(435,184,"400 s",dim,19);
        if(tested){
          const {flow}=run(z,t),k=X(t*phase),a=Y((h+z)/2);
          const energy=.008*flow*phase*t*(h+now)/2;
          P([[277,164],[277,Y(h)],[k,Y(now)],[k,164]],steel,1,steel,true);
          L(277,Y(h),k,Y(now),blue,3);C(k,Y(now),6,mint,ink,1.5);
          if(phase>=.5){L(277,a,x,a,gold,2,"5 4");L(38,a,117,a,gold,2);}
          W(266,14,fmt(energy)+" MJ",gold,19);
          W(398,14,fmt(8*flow*now)+" kW",mint,19);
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
      gesture:"内側のセンサーを引くと、間隔を保ったまま両方が腕に沿って動きます。外周の目盛りに沿って青い丸印を動かすと回転角だけが変わります。平面図では外側のセンサーを動かして、半径と回転角を一緒に調整できます。",action:"1 秒回す",
      aim(x,y,z,g){
        const [u,h]=from(g,x,y),[r,w]=g?.values||z;
        const dist=d=>{const [a,b]=point(d,w);return hypot(a-u,b-h);};
        const angle=[1,tick((atan2(max(0,172-y),x-169)-.5)*10,13)];
        const d=dist(r),k=dist(r-2);
        if(dist(13)<=min(21,d,k))return angle;
        if(k<d&&k<23){
          // Radial motion of the inner sensor must carry the outer one
          // by the same distance, without changing angular speed.
          const along=((x-u)*cos(w)+(h-y)*sin(w))/12;
          return [0,tick(r-4+along,8)];
        }
        if(d>23)return null;
        if(hypot(x-u,y-h)<4)return [0,r-4];
        return [[0,tick(hypot(x-169,172-y)/12-4,8)],angle];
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
        C(...point(13,w),6,blue,ink,1.3);
        L(169,172,...point(r,0),dim,2,"4 4");
        const a=tested?phase*w:w;
        L(169,172,...point(r,a),ink,4);C(169,172,7,steel,ink,2);
        if(!tested){
          for(let i=2;i<=12;i++)C(...point(i,w),2,ink);
          const mark=(d,x)=>{const [u,h]=point(d,w);return [u-x*sin(w),h-x*cos(w)];};
          L(...mark(r-2,13),...mark(r,13),gold,1.8);
          for(const d of [r-2,r])L(...mark(d,9),...mark(d,17),gold,1.6);
        }
        const accel=sensors(r,w);
        for(const [d,c,i]of [[r,mint,0],[r-2,gold,1]]){
          const [h,k]=point(d,a);
          P(range(41).map(j=>point(d,a*j/40)),c,2);C(h,k,7,c,bg,2);
          if(tested){
            const s=i?-12:12,x=h-s*sin(a),y=k-s*cos(a),size=3.5*accel[i];
            L(h,k,x,y,c,1.5);
            if(size<7)L(x,y,x-size*cos(a),y+size*sin(a),c,3);
            else A(x,y,x-size*cos(a),y+size*sin(a),c,2.5);
            W(391,110+i*36,fmt(accel[i])+" m/s²",c,19);
          }
        }
        W(391,35,r+" m",mint,19);W(391,68,w+" rad/s",ink,19);
      }
    };
  });

})(window.ProbeLab);
