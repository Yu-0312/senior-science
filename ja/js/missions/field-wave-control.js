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

  kit.field("coupled-oscillators","2 台の初速度から撮影位置を合わせる",v=>{
    const [omega,k,left,right]=[[3,1,4,2],[5,1,-2,0],[3,3,1,-3]][v],time=k*pi/2;
    const travel=(u,w,t)=>{
      const same=(u+w)*Math.sin(t)/2,opp=(u-w)*Math.sin(omega*t)/(2*omega);
      return [same+opp,same-opp];
    };
    return {
      prompt:"対称に連結した 2 台の台車が平衡位置から出発します。減衰はなく、同位相と逆位相の角振動数は順に 1、 "+omega+" rad/s です。初速度を調整し、 "+(k===1?"π/2":"3π/2")+" s 後の左と右の変位を順に "+left+"、"+right+" cm にしてください。右を正とします。",
      hint:"変位の和は同位相、差は逆位相のモードに従います。変位ゼロから始まる各モードの式 x＝v₀ sin(ωt)/ω に初速度の和または差を入れます。",
      why:"1 台だけに初速度を与えると両方のモードが生じます。t＝π s で撮影した場合、その写真だけから 2 台の初速度を求められますか。",
      axes:[{label:"左の初速度（cm/s）",choices:range(-8,8),start:10,rail:true},{label:"右の初速度（cm/s）",choices:range(-8,8),start:6,rail:true}],
      gesture:"上の矢印を横にドラッグ。左は両車の初速度を同じだけ、右は逆向きに変えます。車体ごとにも調整できます。走行後は下の変位曲線の終点を比べよう。",
      action:"2 台を発進",
      aim(x,y,_,g){
        const [u,w]=g.values;
        if(g.first){
          if(g.y<=51&&Math.abs(g.x-(g.x<240?120:360))<=104)g.mode=g.x<240?1:-1;
          else if(g.y>=52&&g.y<=108){
            const i=+(g.x>=240),dx=g.x-(130+220*i);
            if(Math.abs(dx)<=30||Math.abs(dx-8*travel(u,w,time)[i])<=29)g.car=i;
          }
        }
        if(g.car!=null)return [g.car,pick(g.values[g.car]+(x-g.x)/11+8,17)];
        if(g.mode==null)return null;
        // 差動架的兩端反向聯動。遇到一端的限位時，另一端也必須停下。
        const b=w*g.mode,sign=g.mode===-1&&g.y>27?-1:1;
        const pin=(g.mode===1?120:360)+5*sign*(u+b);
        const grip=Math.abs(g.x-pin)<4.5?pin:g.x;
        const d=clamp(Math.round(sign*(x-grip)/10),-8-Math.min(u,b),8-Math.max(u,b));
        return [[0,u+d+8],[1,w+g.mode*d+8]];
      },
      judge([u,w]){
        const [a,b]=travel(u,w,time),ok=Math.abs(a-left)+Math.abs(b-right)<1e-7;
        return [ok,"変位 "+F(+a.toFixed(4))+"、"+F(+b.toFixed(4))+" cm。"+(ok?"2 台が同時に指定位置に着きました。":Math.abs(a+b-left-right)>1e-7?"初速度の和で変位の和を先に合わせてください。":"平均位置は合いました。一方の初速度を増やし、他方を同じ量だけ減らしてください。")];
      },
      motion:{ms:3900,labels:["平衡位置から出発","速度と変位を追う","両方の位置を記録"]},
      draw({L,A,S,C,R,W,P,blue,gold,mint,bg,dim,ink,steel},[u,w],tested,replay=1){
        const elapsed=tested?time*replay:0;
        const xs=travel(u,w,elapsed).map((d,i)=>130+220*i+8*d);
        for(const [c,n,d] of [[120,(u+w)/2,1],[360,(u-w)/2,-1]]){
          R(c-102,5,204,45,"#162b41",steel,8);
          L(c,10,c,45,dim,1.5,true);
          for(let i=-8;i<=8;i+=2)L(c+10*i,25,c+10*i,29,steel,2);
          for(const [r,s,color] of [[16,n,blue],[38,n*d,gold]]){
            L(c-80,r,c+80,r,steel,2);
            const end=c+10*s;
            A(c,r,end,r,color,3);C(end,r,6,color,ink,1.4);
          }
          if(d===1)L(c+10*n,21,c+10*n,33,mint,3);
          else{L(c+10*n,21,c-10*n,33,mint,2);C(c,27,3,mint,bg);}
        }
        L(20,101,460,101,steel,4);
        for(const x of [24,456])R(x-5,56,10,45,steel);
        S(29,76,xs[0]-20,76,5,5,dim);S(xs[0]+20,76,xs[1]-20,76,11,9,mint);
        S(xs[1]+20,76,451,76,5,5,dim);
        if(tested)L(32,148,448,148,steel,1.5,true);
        [u,w].forEach((speed,i)=>{
          const c=i?gold:blue,x=xs[i],p=130+i*220;
          R(x-20,65,40,22,c);C(x-12,91,6,bg,dim);C(x+12,91,6,bg,dim);
          L(p,56,p,99,c,1.5,true);
          if(!tested){
            A(p,59,p+10*speed,59,c,3);
            for(const dx of [-5,0,5])L(x+dx,71,x+dx,81,bg,2);
          }
          if(tested){
            const v=((u+w)*Math.cos(elapsed)+(i?-1:1)*(u-w)*Math.cos(omega*elapsed))/2;
            A(x,59,x+6*v,59,c,3);
            P(line(104,t=>[32+416*t*replay,148-4.6*travel(u,w,t*elapsed)[i]]),c,2.6);
            C(32+416*replay,148-4.6*travel(u,w,elapsed)[i],4,c,bg);
          }
          else W(p,145,speed+" cm/s",c,17);
        });
        if(tested)L(448,109,448,187,ink,1.5);
        else {
          W(120,114,"(u+w)/2 = "+F((u+w)/2),mint,17);
          W(360,114,"(u−w)/2 = "+F((u-w)/2),mint,17);
          W(130,174,"u",blue,17);W(350,174,"w",gold,17);
        }
      }
    };
  });


  kit.field("buoyancy","深さで浮力が変わる袋を調整する",v=>{
    const [h,z,m,body,target]=[[10,0,5,3,40],[20,10,7,4,20],[10,30,4,2,-30]][v];
    const volume=(air,d)=>air/(1+d/10),force=(air,b,d)=>10*(body+volume(air,d)-m-b);
    return {
      prompt:"淡水中で "+m+" kg の容器が "+body+" L の水を押しのけます。等温の柔らかい空気袋と容器内のおもりを使います。10 m 深くなるごとに 1 atm 増え、g＝10 とします。深さ "+h+" m でつり合い、 "+z+" m で合力が"+(target<0?"下へ":"上へ")+Math.abs(target)+" N。",
      hint:"水面では 1 atm です。袋の体積は絶対圧に反比例し、淡水を 1 L 多く押しのけると浮力が 10 N 増えます。2 地点の合力の差は袋の体積差だけで決まります。",
      why:"袋が上がると膨らみ、浮力も増えます。つり合った容器を少し上げて放すと、元の深さに戻りますか。硬い容器ではどうですか。",
      axes:[{label:"水面での空気量（L）",choices:range(3,18),start:4,rail:true},{label:"容器内のおもり（kg）",choices:range(0,6),rail:true}],
      gesture:"左のポンプで水面での空気量を設定します。容器の下でおもりを選び、左端で外せます。試験後に 2 地点の袋と合力を比べます。",
      action:"2 地点で測定",
      aim(x,y){
        if(x<123)return [0,pick((149-y)/8,16)];
        if(y>=144)return [1,pick((x-155)/45,7)];
        return null;
      },
      judge([air,b]){
        const u=force(air,b,h),w=force(air,b,z),ok=Math.abs(u)+Math.abs(w-target)<1e-7;
        return [ok,"上向きを正とします。"+h+" m で "+F(u)+" N、"+z+" m で "+F(w)+" N。"+(ok?"つり合いと別の深さの合力が両方とも合いました。":Math.abs(w-u-target)>1e-7?"合力の変化量が違います。おもりでは 2 地点の力の差は変わりません。":u>0?"空気量は合っています。おもりを増やして最初の地点でつり合わせてください。":"空気量は合っています。おもりを減らして最初の地点でつり合わせてください。")];
      },
      motion:{ms:3200,labels:["水面を基準にする","袋の圧縮を比較","両地点の合力を読む"]},
      draw({L,A,C,R,P,W,mint,gold,blue,ink,dim,steel,bg},[air,b],tested,replay=1){
        const y=149-8*(air-3);
        R(42,22,42,132,bg,dim);
        R(45,y,36,154-y,blue+"35","none",0);
        R(32,y-5,62,10,blue);
        for(let j=0;j<16;j++)L(43,149-j*8,50,149-j*8,dim,1);
        W(63,176,air+" L",blue,17);
        [h,z].forEach((goal,i)=>{
          const d=goal*(tested?replay:1);
          const x=209+i*171,r=12*Math.cbrt(volume(air,d)),c=i?gold:mint;
          R(x-68,13,136,121,"#113048",steel,10);
          P([[x-22,87],[x,49],[x+22,87]],dim,2);
          C(x,49,r,c,ink);
          R(x-31,86,62,19,steel,dim);
          for(let j=0;j<b;j++)R(x-26+9*j,91,7,9,gold);
          W(x-(tested?39:0),119,(+d.toFixed(1))+" m",c,17);
          if(tested){
            const net=force(air,b,d);
            W(x+26,119,(+net.toFixed(1))+" N",ink,17);
            L(x+39,60,x+58,60,dim,1.5);A(x+48,60,x+48,60-net/4,c,4);
          }
        });
        for(let j=0;j<=6;j++){
          const x=155+45*j,on=j<=b;
          R(x-17,151,34,32,on&&j?gold:bg,dim);
          W(x,167,j,on&&j?bg:ink,17);
        }
      }
    };
  });


  kit.field("phase-change","2 種類の蓄熱材で保温時間を調整する",v=>{
    const [a,b,total,condition]=[[120,80,270,"高温の水平部分は 90 s です"],[100,160,310,"低温の水平部分は 80 s です"],[80,120,340,"2 つの水平部分の時間は同じです"]][v];
    const durations=(m,n)=>[m*a/40,m+n,n*b/40],scale=395/(200+2.5*(a+b)),X=t=>62+scale*t;
    return {
      prompt:"同温の 2 液の凝固点は 60、40°C、潜熱は順に "+a+"、"+b+" J/g、比熱は共に 2 J/(g·K) です。40 W で放熱し、凝固の開始から完了まで "+total+" s。"+condition+"。質量を調整してください。",
      hint:"各水平部分の時間は凝固の潜熱で決まります。60°C から 40°C に下がる間は一方が固体、他方が液体で、両方とも温度低下に伴う熱を放出します。",
      why:"材料を増やすとその凝固時間に加え、2 つの水平部分の間の冷却時間も延びます。放熱の出力だけを 2 倍にすると、水平部分の温度と時間はどう変わりますか。",
      axes:[{label:"60°C の材料（g）",choices:range(10,100,10),start:1,rail:true},{label:"40°C の材料（g）",choices:range(10,100,10),start:6,rail:true}],
      gesture:"金色と青色の水平部の右端で材料の質量を変えます。斜面の白いひし形を左右にドラッグすると、総質量を保って配分を変えられます。冷却後に時間を読み取ります。",
      action:"冷却して凝固",
      aim(x,y,_,g){
        if(g.x<41||g.y<28||g.y>159)return null;
        const [m,n]=g.values,[t,u]=durations(m,n),dt=(x-62)/scale;
        if(g.y<72)return [0,pick(dt*4/a-1,10)];
        if(g.y>113)return [1,pick((dt-t-m)/(10+b/4)-1,10)];
        if(Math.abs(g.x-X(t+u/2))>32)return null;
        // A translating ramp exchanges equal masses. The sensible-heat
        // interval retains its width, while the two latent heats change.
        const change=clamp(Math.round((x-g.x)*4/(a*scale)),Math.max(1-m/10,n/10-10),Math.min(10-m/10,n/10-1));
        return [[0,m/10-1+change],[1,n/10-1-change]];
      },
      judge([m,n]){
        const [t,u,w]=durations(m,n),aok=[t===90,w===80,t===w][v],ok=aok&&t+u+w===total;
        return [ok,"高温、降温、低温の時間は順に "+[t,u,w].join("、")+" s、合計 "+(t+u+w)+" s。"+(ok?"水平部分と合計時間が合いました。":!aok?"まず 1 g あたりの潜熱と出力から水平部分の時間を確かめてください。":v===2?"水平部分の時間はそろいました。質量比を保って両方を増減してください。":"指定の水平部分は合っています。他方の量を変えると降温時間も変わります。")];
      },
      motion:{ms:3600,labels:["高温側の凝固開始","停滞区間と温度低下を追う","両方の凝固時間を確認"]},
      draw({L,A,C,W,P,blue,gold,steel,bg,mint,ink,dim},[m,n],tested,replay=1){
        const [t,u,w]=durations(m,n),sum=t+u+w,elapsed=sum*replay;
        const times=[Math.min(t,elapsed),clamp(elapsed-t,0,u),clamp(elapsed-t-u,0,w)];
        const h=52,l=132,z=X(t+u/2),c=tested?dim:ink;
        W(105,16,m+" g",gold,18);W(390,16,n+" g",blue,18);
        W(245,16,tested?(+elapsed.toFixed(1))+" s":"t = ? s",ink,18);
        W(30,h,"60°C",gold,17);W(30,l,"40°C",blue,17);
        L(62,33,62,159,dim,1.7);A(62,159,466,159,dim,1.7);
        for(const y of [h,l])L(62,y,457,y,steel,1.5,true);
        L(62,h,X(t),h,tested?steel:gold,5);
        L(X(t),h,X(t+u),l,tested?steel:mint,3);
        L(X(t+u),l,X(sum),l,tested?steel:blue,5);
        if(tested){
          const y=h+(l-h)*times[1]/u;
          L(62,h,X(times[0]),h,gold,5);
          if(elapsed>t)L(X(t),h,X(t+times[1]),y,mint,4);
          if(elapsed>t+u)L(X(t+u),l,X(elapsed),l,blue,5);
          L(X(elapsed),y,X(elapsed),158,dim,1.5,true);
          C(X(elapsed),y,5,ink,bg);
        }
        C(X(t),h,7,"none",gold,3);C(X(sum),l,7,"none",blue,3);
        P([[z-8,92],[z,84],[z+8,92],[z,100]],c,2,bg,true);
        for(const sign of [-1,1])A(z+sign*11,92,z+sign*26,92,c,2);
        times.forEach((s,i)=>W(104+137*i,180,tested?(+s.toFixed(1))+" s":"? s",[gold,mint,blue][i],17));
      }
    };
  });


  kit.field("viscosity-reynolds","3 本の管に層流を分配する",v=>{
    const [length,speed,ratio]=[[[1,2,4],.05,[4,32,1]],[[2,4,1],.08,[2,1,4]],[[4,2,1],.15,[8,1,2]]][v];
    const flow=ds=>ds.map((d,j)=>{
      // Use the integral coefficient in mm/s so half-step Reynolds readings
      // do not slip below their rounding boundary.
      const u=1000*speed*d*d/length[j];
      return [u*d*d/4000,u*d];
    });
    const valid=r=>r.every(([q,re],j)=>re<2000&&Math.abs(q*ratio[0]-r[0][0]*ratio[j])<1e-8);
    return {
      prompt:"3 本の管の圧力差は同じです。長さ L＝"+length.join("、")+" m、管径 D は mm 単位です。層流の平均流速は "+speed+"D²/L m/s、ν＝1 mm²/s です。各管で Re＜2000、流量比を "+ratio.join("∶")+" として合計の流量を最大にしてください。",
      hint:"流量は流速と断面積の積なので D⁴/L に比例します。比を満たす最小の組を探し、同じ倍率で拡大します。レイノルズ数の計算では長さの単位をそろえます。",
      why:"同じ圧力差で管径を増すと、層流の流量とレイノルズ数は異なるべきで増加します。圧力差と管径を保って各管を 2 倍に延ばすと、流量比とレイノルズ数はどうなりますか。",
      axes:length.map((l,j)=>({label:["A","B","C"][j]+"（mm）",choices:[1,2,3,4],start:2})),
      gesture:"下のゲージを管口にドラッグして内径を選びます。管口を横になぞって複数の管を設定したり、管からゲージに引いたりできます。通液後は各管の流速分布と Re を比べます。",
      action:"3 本に流す",
      aim(x,y,_,g){
        const pipe=x=>pick((x-80)/160,3),plug=x=>pick((x-60)/120,4);
        if(g.y<134){
          const i=pipe(g.x);
          return [i,y>=134?plug(x):g.values[i]-1];
        }
        const d=plug(g.x),i=pipe(x);
        // A deliberate sweep through the ports stamps several sockets.
        // Sliding above their rims gives a reversible single-port preview.
        if(!g.ports)g.ports=[];
        if(Math.abs(y-64)<25&&Math.abs(x-45-160*i)<30)g.ports[i]=true;
        return g.values.map((v,j)=>[j,(g.ports[j]||y<134&&i===j)?d:v-1]);
      },
      judge(ds){
        const r=flow(ds),laminar=r.every(v=>v[1]<2000);
        const ok=valid(r)&&!range(1,4).some(d=>{
          const sizes=ds.map(n=>n*d/ds[0]);
          return d>ds[0]&&sizes.every(x=>Number.isInteger(x)&&x<=4)&&valid(flow(sizes));
        });
        return [ok,(!laminar?"層流の仮定で Re＝"+r.map(v=>v[1]).join("、")+"。少なくとも 1 本が上限を超え、この層流での流量は使えません。":"流量係数 "+r.map(z=>z[0]).join("、")+"（×π mL/s）。"+(ok?"比が正しく、使える最大の流量です。":!valid(r)?"管径の 4 乗をそれぞれの長さで割り、比を調べてください。":"比は合っています。全体をまだ拡大できます。"))];
      },
      motion:{ms:2950,labels:["圧力差ゼロから開始","管内の速度分布を比較","層流の条件を確認"]},
      draw({L,P,R,W,C,blue,gold,mint,ink,dim,steel,bg,red},ds,tested,replay=1){
        const r=flow(ds),peak=Math.max(...ds.map((d,i)=>r[i][0]*4/(d*d)));
        ds.forEach((d,i)=>{
          const x=45+160*i,y=64,h=5*d,c=[blue,mint,gold][i],re=r[i][1]*(tested?replay:1);
          R(x-37,5,145,120,bg,steel,10);
          W(x+35,19,"ABC"[i]+"   "+length[i]+" m",ink,17);
          const tint=tested&&re>=2000?red:c;
          C(x,y,28,steel,dim);C(x,y,h,bg,c,3);
          L(x+29,y-h,x+100,y-h,c,2);L(x+29,y+h,x+100,y+h,c,2);
          const cross=Math.min(4,h*.4);
          L(x-cross,y,x+cross,y,dim,1.3);L(x,y-cross,x,y+cross,dim,1.3);
          // Preserve exact half units at rest. A still-laminar replay
          // reading must not round across the 2000 threshold.
          const rounded=Math.round((re+1e-9)*10)/10,shown=re<2000&&rounded===2000?1999.9:rounded;
          W(x+35,108,tested?"Re "+shown:"Ø "+d+" mm",tint,17);
          if(tested){
            // The same speed scale applies to all profiles. Beyond the
            // laminar limit the extrapolated profile is dashed in red.
            const width=61*replay*r[i][0]*4/(d*d*peak);
            const edge=z=>[x+33+width*(1-z*z),y+h*z];
            if(re<2000)P(line(26,u=>edge(2*u-1)),tint,1.6,tint+"1a",true);
            for(const z of (d>1?[-.65,0,.65]:[0])){
              const [xx,yy]=edge(z);
              L(x+33,yy,xx,yy,tint,1.65,re>=2000);
              if(width>10&&re<2000){
                const tip=Math.min(3,h*.36);
                P([[xx-2*tip,yy-tip],[xx,yy],[xx-2*tip,yy+tip]],tint,1.3);
              }
            }
          }else L(x+34,y,x+97,y,steel,1.5,true);
        });
        for(let d=1;d<=4;d++){
          const x=33+120*(d-1);
          R(x-26,137,106,55,bg,dim,9);C(x,164,22,steel,dim);
          C(x,164,4.5*d,bg,ink,2);
          W(x+51,164,d+" mm",ink,17);
        }
      }
    };
  });


  kit.field("continuity-hydraulic","複動シリンダーのロッドを選ぶ",v=>{
    const [p,q,goal]=[[20,12,"押す力を 280 N、戻り時間を 10 s にしてください。"],[25,8,"押し出す時間を 24 s、引く力を 275 N にしてください。"],[15,20,"押す力と引く力の比を 4∶3 にし、戻り時間を押し出す時間より 3 s 短くしてください。"]][v];
    const sizes=[[8,11,14,16,20,24],[1,2,3,4,5,7]],scale=11.5;
    const strokes=(a,b)=>[a*p,(a-b)*p,12*a/q,12*(a-b)/q];
    return {
      prompt:"油圧シリンダーの行程は 12 cm、供給側のゲージ圧は "+p+" N/cm²、流量は "+q+" cm³/s で、戻り側のゲージ圧はゼロです。損失を無視し、ピストンとロッドの断面積を変えて、"+goal,
      hint:"押すときはピストン全面に圧力がかかり、引くときはロッドの面積を引きます。有効面積に圧力を掛けると力、行程を掛けると供給する油量です。",
      why:"同じ圧力と流量では、引くときの方が速く力は小さくなります。反対側にもロッドを通すと、両方向の速さと力はどうなりますか。",
      axes:[{label:"ピストン面積（cm²）",choices:sizes[0],start:1},{label:"ロッド面積（cm²）",choices:sizes[1],start:2}],
      gesture:"中央の青いピストンの端と右の金色のロッドを上下に動かして直径を変えます。試験後に両方向の力と時間を比べます。",
      action:"往復させる",
      aim(x,y,_,g){
        const i=g.x<255?0:1,offset=a=>Math.abs(Math.abs(y-100)-scale*Math.sqrt(a));
        return [i,sizes[i].reduce((best,d,j)=>offset(d)<offset(sizes[i][best])?j:best,0)];
      },
      judge([a,b]){
        const [f,r,t,u]=strokes(a,b);
        const one=[f===280,t===24,Math.abs(t-u-3)<1e-8][v],ok=one&&[u===10,r===275,f*3===r*4][v];
        return [ok,"押す力 "+f+" N、"+F(t)+" s。引く力 "+r+" N、"+F(u)+" s。"+(ok?"両方向で条件を満たしました。":!one?v===2?"時間差はロッドの体積と流量だけで決まります。":"先にピストンを調整し、押し出す側を合わせてください。":v===2?"ロッドの体積は合いました。ピストン面積で力の比を調整してください。":"押し出す側は合っています。ロッドだけを変え、戻る側の有効面積を確認してください。")];
      },
      motion:{ms:3750,labels:["縮めた位置から給油","ピストンの移動量を確認","往復の所要時間を比較"]},
      draw({L,A,R,C,W,blue,gold,mint,ink,bg,steel,dim},[a,b],tested,replay=1){
        const h=scale*Math.sqrt(a),r=scale*Math.sqrt(b),[f,u,t,w]=strokes(a,b);
        const elapsed=(t+w)*replay,forward=elapsed<t;
        const part=forward?elapsed/t:1-(elapsed-t)/w,dx=tested?90*(part-.5):0;
        R(37,92-h,311,2*h+16,steel,dim,9);
        R(44,100-h,295,2*h,"#154364","none",0);
        if(tested){
          const left=forward?44:203+dx,right=forward?173+dx:339;
          R(left,100-h,right-left,2*h,"#245c66","none",0);
        }
        R(201+dx,100-r,tested?209:239,2*r,gold,bg,3);R(173+dx,100-h,30,2*h,blue,bg,4);
        for(const s of [-1,1]){
          C(188+dx,100+s*h,6,blue,ink);C(393+dx,100+s*r,6,gold,ink);
          const x=s<0?96:288;L(x,100-h,x,74-h,steel,10);
          if((!tested||forward)!==(s<0))A(x,100-h,x,74-h,dim,3);
          else A(x,74-h,x,100-h,blue,3);
        }
        if(tested){
          if(forward)A(85,100,159+dx,100,mint,4);
          else A(309,100-r-(h-r)/2,219+dx,100-r-(h-r)/2,mint,3);
        }
        W(130,179,tested?f+" N · "+F(Math.min(t,elapsed))+" s":"→  A = "+a,blue,17);
        W(354,179,tested?u+" N · "+F(clamp(elapsed-t,0,w))+" s":"←  B = "+b,gold,17);
      }
    };
  });


  kit.field("four-stroke-engine","4 気筒エンジンの点火間隔をそろえる",v=>{
    const [pair,probe,mark,stroke]=[[3,1,210,0],[2,3,210,2],[1,2,30,3]][v],names=["A","B","C","D"];
    const phases=["膨張","排気","吸気","圧縮"],at=d=>Math.floor(((mark-d+720)%720)/180);
    return {
      prompt:"4 気筒の 4 サイクルエンジンで、圧縮の終わりに点火します。A はクランク角 0° で点火し、 "+names[pair]+" と同時に上死点に達します。"+mark+"° のとき "+names[probe]+" は"+phases[stroke]+"行程です。各気筒の出力間隔が均等になるように点火角を選んでください。",
      hint:"クランク角 720° で 1 周期なので、4 等分します。同時に上死点に来る 2 気筒はちょうど 1 回転ずれて点火します。点火後は 180° ごとに膨張、排気、吸気、圧縮の順に進みます。",
      why:"同時に上死点に来る 2 つのピストンは異なる行程にある場合があります。1 回転分のクランク角だけでは、点火する方を区別できないのはなぜですか。",
      axes:[1,2,3].map(i=>({label:names[i]+"（°）",choices:[0,180,360,540],start:i===1?1:0})),
      gesture:"B、C、D の下の点火ダイヤルを回します。上端は 0° で、時計回りに 1 目盛り 180° です。試運転後に指定の角度での行程を確認します。",
      action:"点火を確認",
      aim(x,y,_,g){
        const i=pick((g.x-62)/118,4);
        if(!i)return null;
        return [i-1,(Math.round(Math.atan2(x-62-i*118,135-y)*2/pi)+4)%4];
      },
      judge(ds){
        const a=[0,...ds],even=new Set(a).size===4,ok=even&&a[pair]===360&&at(a[probe])===stroke;
        return [ok,mark+"° → "+a.map((d,i)=>names[i]+" "+phases[at(d)]).join("、")+"。"+(ok?"半回転ごとに 1 気筒が膨張を始め、指定の行程にも合いました。":!even?"2 気筒が同時に点火し、出力のない区間があります。":a[pair]!==360?"A と同時に上死点に来る気筒を確認してください。":"点火間隔は合っています。残り 2 気筒の直前の点火から測定時までに何度回ったか比べてください。")];
      },
      motion:{ms:4050,labels:["A 気筒の点火から開始","各気筒の行程を比較","指定のクランク角に戻る"]},
      draw({L,A,C,P,R,W,blue,gold,mint,red,ink,dim,bg,steel},ds,tested,replay=1){
        const angle=tested?((720+mark)*replay)%720:mark;
        [0,...ds].forEach((d,i)=>{
          const step=(angle-d+720)%720,stage=Math.floor(step/180);
          const x=62+i*118,y=39+16*(1-Math.cos(rad(step))),a=rad(d/2),c=i?gold:dim;
          W(x,17,names[i]+(tested?" "+phases[stage]:""),i===probe?mint:ink,18);
          R(x-27,32,54,54,bg,steel);
          if(tested){
            R(x-24,34,48,y-34,[red,steel,blue,gold][stage]+"65","none",0);
            A(x-38,stage%2?78:38,x-38,stage%2?38:78,mint,2.5);
          }
          if(tested&&step<25)C(x,36,4,gold);
          R(x-23,y,46,10,c);L(x,y+10,x,84,dim,5);
          C(x,135,29,bg,steel,6);
          for(let j=0;j<4;j++)C(x+29*Math.sin(j*pi/2),135-29*Math.cos(j*pi/2),3,dim);
          L(x,135,x+29*Math.sin(a),135-29*Math.cos(a),c,5);
          C(x+29*Math.sin(a),135-29*Math.cos(a),6,c,ink);
          if(tested){
            const phase=rad(angle/2);
            C(x+29*Math.sin(phase),135-29*Math.cos(phase),4,mint,bg);
            if(i===0){R(x-22,124,44,22,bg);W(x,135,Math.floor(angle)+"°",mint,17)}
          }
          W(x,183,d+"°",c,17);
        });
      }
    };
  });


  kit.field("sound-intensity","3 区間に音のエネルギーを配分する",v=>{
    const [seconds,ratio,base,goal]=[[[1,4,9],[1,1,1],60,68.87],[[2,3,4],[2,12,1],65,73.24],[[6,2,3],[1,3,2],50,61.17]][v];
    const energy=gs=>gs.map((g,i)=>g*g*seconds[i]);
    const sum=a=>a.reduce((s,n)=>s+n,0);
    return {
      prompt:"元の音は 3 区間とも "+base+" dB で、長さは順に "+seconds.join("、")+" s です。音圧の倍率を調整し、エネルギー比を "+ratio.join("∶")+" にしてください。全体の等価音圧レベルの目標は "+goal+" ± 0.05 dB。",
      hint:"各区間のエネルギーは音圧倍率の 2 乗と秒数の積に比例します。合計を総秒数で割ると、元の音に対する平均強度比 R になります。音圧レベルの増加は 10 log₁₀R です。",
      why:"平均レベルは各区間のエネルギーの合計から求めるので、長さで重みが異なります。各区間を 2 倍に延ばすと、総エネルギーと等価音圧レベルはどう変わりますか。",
      axes:seconds.map((s,i)=>({label:["A","B","C"][i]+"（×）",choices:range(1,8),start:2,rail:true})),
      gesture:"3 つの波形を上下に動かして振幅を変えます。各区間は同じ幅で、上に秒数を記しています。試験後に下の色帯でエネルギー比を確認します。",
      action:"音圧を合成",
      aim(x,y,_,g){return [pick((g.x-92)/148,3),pick(Math.abs(y-94)/7-1,8)]},
      judge(gs){
        const e=energy(gs),db=base+10*Math.log10(sum(e)/sum(seconds)),shape=e.every((z,i)=>z*ratio[0]===e[0]*ratio[i]);
        const ok=shape&&Math.abs(db-goal)<=.05+1e-9;
        return [ok,e.join("∶")+"、"+db.toFixed(3)+" dB。"+(ok?"エネルギー配分と全体の等価音圧レベルが合いました。":!shape?"まず各区間の秒数に倍率の 2 乗を掛けた値を比べてください。":db<goal?"比は合いました。3 区間の音圧を同じ倍率で上げてください。":"比は合いました。3 区間の音圧を同じ倍率で下げてください。")];
      },
      motion:{ms:3300,labels:["最初の区間で受音開始","音圧の二乗を積算","各区間のエネルギーを確認"]},
      draw({L,R,C,W,P,blue,gold,mint,dim,steel,bg,ink},gs,tested,replay=1){
        const e=energy(gs);
        let left=22,time=sum(seconds)*replay;
        gs.forEach((g,i)=>{
          const x=92+i*148,c=[blue,gold,mint][i],h=7*g,w=436*e[i]/sum(e);
          const elapsed=tested?clamp(time,0,seconds[i]):seconds[i],part=elapsed/seconds[i];
          time-=seconds[i];
          W(x,20,["A","B","C"][i]+"  "+(+elapsed.toFixed(2))+" s",c,17);
          R(x-69,33,138,122,bg,steel);
          L(x-65,94,x+65,94,dim,1.2,true);
          P(line(96,t=>[x-65+t*130,94-h*Math.sin(8*pi*t)]),tested?steel:c,2.4);
          if(tested&&part>0){
            P(line(96,t=>[x-65+t*130*part,94-h*Math.sin(8*pi*t*part)]),c,2.4);
            if(part<1)L(x-65+130*part,36,x-65+130*part,152,ink,1.5);
          }
          for(const d of [-1,1]){L(x-60,94+d*h,x+60,94+d*h,c,1.4,true);C(x,94+d*h,5,c,ink)}
          if(tested){R(left,168,w*part,14,c,"none",0);left+=w*part}
        });
      }
    };
  });


  kit.field("seismic-triangulation","震央の下で震源と発生時刻を探す",v=>{
    const [d,e,c,sa,sb,t,u]=[[5,16,5,1,2,5.6,11],[6,15,4,2,1,11,10.25],[8,20,5,1,1,5.4,7]][v];
    const arrival=(h,z)=>[z+sa*Math.hypot(d,h)/c,z+sb*Math.hypot(e,h)/c];
    return {
      prompt:"震央から A、B までの水平距離は順に "+d+"、"+e+" km です。直線伝播とし、P 波、S 波の速さは順に "+c+"、"+c/2+" km/s です。A の "+(sa===1?"P":"S")+" 波は "+t+" s、B の "+(sb===1?"P":"S")+" 波は "+u+" s に到着しました。深さと発生時刻を求めてください。",
      hint:"震源から観測点までの斜距離は水平距離と深さの 2 乗和の平方根です。到着時刻の差を取ると発生時刻が消えますが、両経路で波の速さが同じとは限りません。",
      why:"震央が分かっても、初動の時刻には深さと発生時刻の両方が影響します。両観測点が震央から等距離で P 波だけを記録した場合、2 つの未知量を区別できますか。",
      axes:[{label:"震源の深さ（km）",choices:range(1,20),start:5,rail:true},{label:"発生時刻（s）",choices:range(0,8,.5),start:8,rail:true}],
      gesture:"左図で震央の下の震源を下に動かし、時間軸の下の時計を右に動かします。試すと、2 つの波の始まりを金色の線と比較できます。",
      action:"初動を再現",
      aim(x,y,_,g){return g.x<260?[0,pick((y-43)/6-1,20)]:[1,pick((x-266)/4.8,17)]},
      judge([h,z]){
        const [a,b]=arrival(h,z),ok=Math.abs(a-t)+Math.abs(b-u)<1e-7;
        return [ok,"A "+F(a)+" s、B "+F(b)+" s。"+(ok?"震源の深さと発生時刻が合いました。":Math.abs(a-b-t+u)>1e-8?"到着時刻の差が違います。時計を動かしても両方とも同じ量ずれます。":a>t?"両方とも同じだけ遅れています。発生時刻を早めてください。":"両方とも同じだけ早過ぎます。発生時刻を遅らせてください。")];
      },
      motion:{ms:4050,labels:["震源から波が出る","各局へ進む波面を追う","二つの到着時刻を照合"]},
      draw({L,R,C,W,P,blue,gold,ink,dim,steel,mint,bg},[h,z],tested,replay=1){
        const y=43+h*6,times=arrival(h,z),X=s=>266+9.6*s;
        const elapsed=replay*(Math.max(...times)-z+1.5),clock=z+elapsed;
        R(17,43,226,137,"#182e43",steel);
        for(let j=1;j<=6;j++)L(19,43+18*j,241,43+18*j,steel,1.3,true);
        L(112,42,112,172,dim,2,true);
        if(tested){
          for(const mode of new Set([sa,sb])){
            const radius=6*c*elapsed/mode;
            let arc=[];
            const finish=()=>{if(arc.length>1)P(arc,mode===sa?blue:mint,1.5);arc=[]};
            for(let i=0;i<=104;i++){
              const u=112+radius*Math.cos(2*pi*i/104),v=y+radius*Math.sin(2*pi*i/104);
              if(u>=18&&u<=242&&v>=43&&v<=179)arc.push([u,v]);else finish();
            }
            finish();
          }
        }
        [d,e].forEach((p,i)=>{
          const x=112+(i?1:-1)*6*p,c=i?mint:blue,q=50+i*63,s=X(times[i]);
          L(112,y,x,43,tested?steel:c,2.5);
          if(tested){
            const k=Math.min(1,elapsed/(times[i]-z));
            L(112,y,112+k*(x-112),y+k*(43-y),c,2.5);
          }
          C(x,43,6,c,bg);
          W(x,22,(i?"B":"A")+" · "+((i?sb:sa)===1?"P":"S"),c,17);
          L(266,q,458,q,steel,2);L(X(i?u:t),q-22,X(i?u:t),q+22,gold,2,true);
          if(tested){
            const width=Math.min(22,458-s),part=clamp((X(clock)-s)/width,0,1);
            if(part>0)P(line(58,k=>[s+k*part*width,q-18*Math.sin(7*pi*k*part)*(1-k*part)]),c,2.4);
            if(clock>=times[i])C(Math.min(s,458),q,3,c);
            L(X(clock),q-21,X(clock),q+21,dim,1.5);
          }
        });
        C(112,y,8,gold,ink);
        L(266,164,X(8),164,steel,4);C(X(z),164,9,gold,ink);
        W(402,164,(tested?+clock.toFixed(2):z)+" s",ink,17);
      }
    };
  });


  kit.field("noise-barrier","防音窓に通風と採光を確保する",v=>{
    const [lo,hi]=[[7,7],[8,8],[9,10]][v];
    const loss=(open,glass)=>{
      const wall=20-open-glass;
      return [[.02,.1],[.08,.01]].map(([g,w])=>-10*Math.log10((open+glass*g+wall*w)/20));
    };
    // Relative to an all-wall façade, a vent adds (.90,.99) and
    // a pane adds (−.08,.07) units of transmitted low/high energy.
    // Use sum and difference to separate the two nearly parallel dB traces.
    const at=(o,g)=>[264+60*(.09*o+.15*g),153-11*(1.89*o-.01*g)];
    const pass=ds=>ds[0]>=lo-1e-9&&ds[1]>=hi-1e-9;
    const feasible=range(0,5).flatMap(o=>range(0,15).map(g=>[o,g])).filter(r=>pass(loss(...r)));
    const [maxO,maxG]=feasible.at(-1);
    return {
      prompt:"面積の等しい 20 区画に一様に音が当たり、エネルギーは加算されます。低音と高音の透過率は壁が 10%、1%、ガラスが 2%、8%、開口部は全透過です。順に最低 "+lo+"、"+hi+" dB 下げてください。開口数を最大にし、その上でガラスを最大にします。",
      hint:"周波数ごとに 3 種の透過エネルギーを足し、20 で割ると透過率 T が得られます。減衰量は −10 log₁₀T です。壁をガラスに替えるとどちらの音に有利ですか。",
      why:"異なる材料を並べた場合は音のエネルギーを合計するため、わずかな開口でも全体の性能が制限されます。ガラスを壁の手前に重ねた場合、透過率を足しますか、掛けますか。",
      axes:[{label:"上段の開口数",choices:range(0,5),start:4},{label:"下 3 段のガラス数",choices:range(0,15),start:4,rail:true}],
      gesture:"右図の白い点を動かして窓を組み替えます。上ほど低音と高音が合わせて多く漏れ、右ほど高音寄りです。左図でも上段の開口と下 3 段のガラスを選べます。0 でその部分を空にします。",
      action:"帯域別に測定",
      aim(x,y,_,g){
        const [a,b]=at(...g.values);
        if(g.x>228){
          if(Math.hypot(g.x-a,g.y-b)>29)return null;
          const dx=travel(x,g.x,a),dy=travel(y,g.y,b);
          let best=Infinity,change;
          for(let i=0;i<=5;i++)for(let j=0;j<=15;j++){
            const [u,v]=at(i,j),d=(u-a-dx)**2+(v-b-dy)**2;
            if(d<best){best=d;change=[[0,i],[1,j]];}
          }
          return change;
        }
        const i=g.y<62?0:1;
        if(g.y<10||g.y>191)return null;
        if(g.x<36&&Math.abs(g.y-(i?126:34))>25)return null;
        if(x<36)return [i,0];
        return [i,1+pick((x-54)/38,5)+(i?5*pick((y-87)/40,3):0)];
      },
      judge([o,g]){
        const data=loss(o,g),ok=o===maxO&&g===maxG;
        return [ok,"低音と高音の減衰は順に "+data.map(n=>n.toFixed(3)).join("、")+" dB。"+(ok?"開口数と採光が最大になりました。":!pass(data)?data[0]<lo?"低音が漏れています。開口を 1 つ減らすか壁をガラスに替えてください。":"高音が漏れています。ガラスか開口を減らしてください。":o<maxO?"防音条件を満たしました。壁とガラスを配分し直すと、開口をまだ増やせます。":"開口は最大です。ガラスをまだ増やせます。")];
      },
      motion:{ms:3900,labels:["各区画の透過音を測る","両帯域の音響エネルギー","窓全体の減衰量に換算"]},
      draw({L,C,R,W,P,blue,gold,mint,steel,ink,dim,bg},[o,g],tested,replay=1){
        const area=20*replay,through=[0,0];
        for(let i=0;i<4;i++)for(let j=0;j<5;j++){
          const x=54+38*j,y=i?47+40*i:34,air=i===0&&j<o,glass=i&&5*(i-1)+j<g;
          R(x-17,y-16,34,32,air?bg:glass?blue+"46":steel,air?gold:glass?blue:dim);
          if(air)for(const z of [-7,0,7])L(x-13,y+z,x+13,y+z-3,gold,2);
          else if(glass)for(const z of [-5,4])L(x-7+z,y+9,x+7+z,y-9,blue,1.5);
          else{L(x-15,y,x+15,y,bg,2);L(x-7,y-15,x-7,y,bg);L(x+6,y,x+6,y+15,bg)}
          if(tested){
            const fraction=clamp(area-5*i-j,0,1),row=air?[1,1]:glass?[.02,.08]:[.1,.01];
            if(!fraction)R(x-16,y-15,32,30,"rgba(12,24,42,.7)");
            else{
              for(let k=0;k<2;k++){
                through[k]+=row[k]*fraction;
                L(x-14,y+7+5*k,x-14+28*row[k],y+7+5*k,k?mint:gold,3);
              }
              if(fraction<1)L(x-16+32*fraction,y-14,x-16+32*fraction,y+14,ink,2);
            }
          }
        }
        for(const y of [34,126]){C(19,y,14,bg,dim);W(19,y,"0",ink,17)}
        const [a,b]=at(o,g);
        for(let i=0;i<=5;i++){
          L(...at(i,0),...at(i,15),i===o?gold:steel,1.5);
          for(let j=0;j<=15;j++)C(...at(i,j),j%5?1.8:3,j===g?blue:dim);
        }
        L(...at(0,g),...at(5,g),blue,2);
        C(a,b,9,bg,ink,2.5);C(a,b,4,ink);
        W(243,101,"Σ ↑",dim,17);W(344,183,"H − L  →",dim,17);
        [lo,hi].forEach((n,i)=>{
          const d=area>0?-10*Math.log10(through[i]/area):0;
          const c=i?mint:gold;
          W(i?411:283,19,(i?"H ":"L ")+(tested&&area>0?+d.toFixed(2):"?")+" dB",c,17);
          if(tested&&area>0)L(i?370:242,32,i?452:324,32,d>=n-1e-8?mint:dim,2.5);
        });
      }
    };
  });


  kit.field("lens","前後の光点を両方鮮明に撮る",v=>{
    const [f,a,b,limit]=[[50,100,200,1.2],[50,100,300,1.25],[40,80,240,1]][v];
    const images=[a,b].map(p=>f*p/(p-f)),X=q=>23+4.28*q;
    const polar=(angle,r)=>[84+r*Math.cos(angle),75+r*Math.sin(angle)];
    const notch=i=>polar(rad(135+i*30),65);
    const blur=(q,d)=>images.map(z=>d*Math.abs(1-q/z));
    // Round the reported diameter only. Compare unrounded circles to the
    // physical limit, even on the nearest half-micrometre boundary.
    const mm=w=>(Math.round(w*1000+1e-8)/1000).toFixed(3);
    const fits=spots=>spots.every(w=>w<=limit+1e-9);
    const maxD=Math.max(...range(1,10).filter(d=>range(50,100).some(q=>fits(blur(q,d)))));
    return {
      prompt:"2 つの光点から薄い凸レンズまでの距離は "+a+"、"+b+" mm、焦点距離は "+f+" mm です。回折を無視し、フィルム上の両方のぼけの直径を "+limit+" mm 以下にできる最大の開口径を選んでください。",
      hint:"レンズの式で各像距離 q を求めます。レンズからフィルムまでが s なら、光束の断面の直径は開口径と |1−s/q| の積です。大きい方のぼけをなるべく小さくします。",
      why:"物体距離が異なると焦点の合う面も異なります。その間にフィルムを置くと両方を鮮明に近づけられます。物体距離が近いほど、使える最大開口径はどうなりますか。",
      axes:[{label:"フィルムまでの距離（mm）",choices:range(50,100),start:17,rail:true},{label:"開口径（mm）",choices:range(1,10),start:6,rail:true}],
      gesture:"時計回りに絞りを開き、金色のフィルムで蛇腹を伸縮します。窓の間の ＋、− で 1 mm ずつ動かせます。数値を左右にドラッグしても微調整できます。立体図では上のレールで焦点を合わせます。",
      action:"両方を試し撮り",
      aim(x,y,_,g){
        if(g.y>=145)return [0,pick((x-23)/4.28-50,51)];
        // The focus wheel is a relative vernier. One tap is exactly 1 mm
        // even on a small display, and dragging has six times the travel.
        if(Math.abs(g.x-320)<=42){
          const step=g.y<47?1:g.y>90?-1:0;
          return [0,pick(g.values[0]-50+step+(x-g.x)/26,51)];
        }
        if(g.x>169||Math.hypot(g.x-84,g.y-75)<25)return null;
        const dist=range(0,9).map(j=>{const [u,w]=notch(j);return (u-x)**2+(w-y)**2});
        return [1,dist.indexOf(Math.min(...dist))];
      },
      judge([q,d]){
        const spots=blur(q,d),ok=fits(spots)&&d===maxD;
        return [ok,"2 つの直径 "+spots.map(mm).join("、")+" mm。"+(ok?"両方とも上限内で、開口径は最大です。":fits(spots)?"両方とも鮮明です。ぼけの大きい方の像面にフィルムを近づけ、絞りをさらに開けられます。":d>maxD?"この開口径では両方の光束が十分細くなる位置がありません。":"まずぼけの大きい方の像面に近づけてください。")];
      },
      motion:{ms:3300,labels:["近い光源から光が進む","近い光源の光点を記録","両方の光点を比べる"]},
      draw({L,A,C,R,W,P,blue,gold,mint,ink,bg,steel,dim},[q,d],tested,replay=1){
        // Lens face. The ring turns through 270°, shifting the tangent
        // between neighboring iris blades as the clear diameter changes.
        C(84,75,71,bg,steel,3);
        const r=4.2*d;
        for(let i=0;i<10;i++){
          const u=pi*i/5,twist=Math.acos(r/54),inner=polar(u,r),rim=polar(u+twist,54);
          P([inner,rim,...line(6,t=>polar(u+twist+pi*t/5,54)),...line(6,t=>polar(u+pi*(1-t)/5,r))],dim,.8,i%2?steel:"#2a425b",true);
          L(...polar(rad(135+30*i),59),...polar(rad(135+30*i),69),dim,2);
        }
        C(84,75,r,"#193c58",blue,2);
        R(44,122,80,22,bg);
        W(84,133,"Ø "+d+" mm",blue,17);
        C(...notch(d-1),7,blue,ink);
        // Cross-sections of the actual light cones as they reach the film.
        const x=X(q);
        for(const j of [-1,1]){
          const zig=line(16,u=>[23+(x-23)*u,169+j*(Math.round(u*16)%2?17:24)]);
          P(zig,steel,4.5);
          L(23,169+j*14,x,169+j*14,dim,1.4);
        }
        L(23,169,x,169,steel,1.3,true);
        R(18,145,10,48,blue);
        R(x-4,145,8,48,gold);
        for(const [i,s] of images.entries()){
          const cx=235+170*i,c=i?mint:blue,travel=tested?clamp(2*replay-i,0,1):0;
          C(cx,60,52,steel,c,2);
          C(cx,60,49,bg);
          const radius=d*(1-q*travel/s);
          // Both loupes and the threshold reticle use the same fixed scale.
          // A spot larger than the window is clipped at the circular border.
          const size=29*Math.abs(radius)/limit;
          if(travel>0){
            for(const j of [-1,1])L(23,169+1.2*j*d,X(q*travel),169+j*1.2*radius,c,2);
            C(cx,60,Math.min(48,size),c+"5e",size>48?"none":c,2.4);
            if(size>48)for(const j of [-1,1])A(cx+j*34,60,cx+j*47,60,c,1.7);
            C(cx,60,1.6,c);
          }
          for(let j=0;j<12;j++){
            P(line(4,t=>[cx+29*Math.cos(pi*(j+.53*t)/6),60+29*Math.sin(pi*(j+.53*t)/6)]),gold,2);
          }
          for(const j of [-1,1])L(cx,60+48*j,cx,60+37*j,dim,1.5);
          W(cx,127,(travel===1?mm(Math.abs(radius)):"?")+" mm",c,17);
        }
        R(292,5,56,135,bg,gold,8);
        for(const j of [-1,1]){
          const y=j<0?25:118,c=(j<0?q<100:q>50)?gold:dim;
          R(296,y-16,48,32,steel,"none",5);
          L(311,y,329,y,c,3.2);
          if(j<0)L(320,y-9,320,y+9,c,3.2);
        }
        W(320,59,q,gold,19);W(320,82,"mm",ink,17);
        for(let m=50;m<=100;m+=5)L(X(m),189,X(m),m%10?194:198,dim,1.6);
        C(x,169,7,gold,bg);
      }
    };
  });


  kit.field("diffraction","暗点からスリットの向きを復元する",v=>{
    const [w,a,b]=[[500,3,4],[500,0,10],[600,4,-3]][v];
    const dirs=[[1,0],[4,3],[3,4],[0,1],[-3,4],[-4,3]];
    const axes=i=>{
      const [x,y]=dirs[i],r=Math.hypot(x,y);
      return [x/r,y/r];
    };
    const dark=(i,d)=>{const [x,y]=axes(i);return [y*w/d,-x*w/d]};
    return {
      prompt:w+" nm のレーザー光を長い単スリットに垂直に当てます。スクリーン距離は 1 m、主軸上の最初の暗点の対は ±("+a+", "+b+") mm で、右と上を正とします。近軸近似で長軸の向きと幅を復元してください。",
      hint:"光が広がる向きはスリットの長軸に垂直です。最初の暗点と中心の距離を座標から求めます。これは波長とスクリーン距離の積をスリット幅で割った値です。",
      why:"スリットの短辺が横方向の広がりを決めます。より長い波長に替えてスリットを 90° 回すと、最初の暗点はどう動きますか。",
      axes:[{label:"長軸の方向 (x, y)",choices:dirs.map((r,j)=>[j,"("+r.join(", ")+")"]),start:1},{label:"スリット幅（μm）",choices:range(40,160,10),start:3,rail:true}],
      gesture:"左の外周の青い点で長軸を回し、中央の短辺方向に金色の羽根を広げます。照射後に最初の 2 つの暗点を右の金色の輪と比べます。",
      action:"スリットを照射",
      aim(x,y,[i],g){
        if(g.x>235)return null;
        const dx=x-119,dy=100-y,[u,w]=axes(i);
        if(Math.hypot(g.x-119,100-g.y)<42)return [1,pick((Math.abs(dx*w-dy*u)-6)/2,13)];
        const score=j=>{const [p,q]=axes(j);return Math.abs(dx*p+dy*q)};
        return [0,dirs.reduce((best,_,j)=>score(j)>score(best)?j:best,0)];
      },
      judge([i,d]){
        const [p,q]=dark(i,d),same=Math.abs(a*q-b*p)<1e-8,ok=same&&Math.abs(Math.hypot(p,q)-Math.hypot(a,b))<1e-8;
        return [ok,"±("+F(p)+", "+F(q)+") mm。"+(ok?"暗点が重なり、広がりの向きと大きさが一致しました。":!same?"まず長軸を 2 つの暗点を結ぶ線と直交させてください。":Math.hypot(p,q)>Math.hypot(a,b)?"暗点が中心から遠過ぎます。スリットを広げてください。":"暗点が中心に近過ぎます。スリットを狭めてください。")];
      },
      motion:{ms:2850,labels:["中央の明線から走査","スリットと直交して測る","最初の暗点対を確認"]},
      draw({L,P,C,blue,dim,gold,bg,ink,steel,mint},[i,d],tested,replay=1){
        const [u,z]=axes(i),h=6+(d-40)/5;
        const pos=(x,s,t)=>[x+u*s+z*t,100-z*s+u*t];
        C(119,100,81,bg,steel,5);
        for(const j of [-1,1]){
          P([pos(119,-44,j*h),pos(119,44,j*h),pos(119,44,46*j),pos(119,-44,46*j)],dim,1.5,steel,true);
          L(...pos(119,-44,j*h),...pos(119,44,j*h),gold,3);C(...pos(119,0,j*h),5,gold);
          L(...pos(119,j*45,0),...pos(119,j*77,0),blue,3);C(...pos(119,j*77,0),7,blue,ink);
        }
        C(359,100,81,bg,steel,4);
        L(281,100,437,100,steel,1,true);L(359,22,359,178,steel,1,true);
        if(tested){
          const gap=4.8*w/d,scan=76*replay;
          for(let j=-38;j<=38;j++){
            const t=j*2,k=pi*t/gap,alpha=j===0?1:(Math.sin(k)/k)**2;
            if(Math.abs(t)<=scan)L(...pos(359,-4,t),...pos(359,4,t),"rgba(115,236,203,"+alpha+")",2.5);
          }
          for(const s of [-1,1]){
            L(...pos(359,-7,s*scan),...pos(359,7,s*scan),dim,1.8);
            if(scan>=gap)C(...pos(359,0,s*gap),3,ink);
          }
        }
        for(const s of [-1,1])C(359+s*4.8*a,100-s*4.8*b,7,"none",gold,2.5);
      }
    };
  });


  kit.field("optical-instruments","顕微鏡の中間像を調整する",v=>{
    const [fo,fe,goal]=[[10,25,50],[12,20,75],[8,50,20]][v];
    const focus=j=>[415+47*Math.cos(rad(135+27*j)),97+47*Math.sin(rad(135+27*j))];
    const optics=(extra,l)=>{
      const mag=fo/extra,q=fo*(mag+1);
      return [q,l-q,mag*250/fe];
    };
    return {
      prompt:"複式顕微鏡の対物レンズと接眼レンズの焦点距離は順に "+fo+"、"+fe+" mm です。平面鏡二枚で光路を折り返し、レンズ間の距離は光路に沿って測ります。明視の距離は 250 mm とし、光が平行に出るように調整してください。総合角倍率の大きさは "+goal+" 倍です。",
      hint:"平行に出射するとき、中間像は接眼レンズの前焦点面にあり、接眼倍率は 250 を接眼レンズの焦点距離で割った値です。必要な対物倍率を求め、レンズの式で標本と中間像の位置を探します。",
      why:"接眼レンズは虫眼鏡のように対物レンズが作った実像を観察します。焦点距離の短い接眼レンズに替えたとき、鏡筒の長さを再調整するのはなぜですか。",
      axes:[{label:"前焦点から標本まで（mm）",choices:range(1,6,.5),start:6,rail:true},{label:"光路に沿ったレンズ間隔（mm）",choices:range(64,120),start:11,rail:true}],
      gesture:"青いダイヤルで標本を微調整し、金色の二枚鏡を左右に動かして光路を伸縮します。鏡を 1 mm 動かすとレンズ間の距離は 2 mm 変わります。像点と金色の破線を比べます。",
      action:"標本を観察",
      aim(x,y,_,g){
        if(g.x>=354){
          const dist=range(0,10).map(j=>{const [u,w]=focus(j);return (x-u)**2+(y-w)**2});
          return [0,dist.indexOf(Math.min(...dist))];
        }
        if(g.x<135)return null;
        if(g.y>=167){
          const bump=g.x<210?-1:g.x>295?1:0;
          return [1,pick(g.values[1]-64+bump+(x-g.x)/14,57)];
        }
        if(g.first)g.nearGrip=g.x>=90+2.2*(g.values[1]-20)+12&&Math.abs(g.y-98)<37;
        return [1,pick((x-90-(g.nearGrip?26:0))/2.2-44,57)];
      },
      judge([e,l]){
        const [q,r,m]=optics(e,l),ok=Math.abs(r-fe)+Math.abs(m-goal)<1e-8;
        return [ok,"対物倍率 "+F(fo/e)+"、像距離 "+F(q)+" mm。"+(ok?"中間像が接眼レンズの前焦点面にあります。総合倍率 "+goal+"。":Math.abs(m-goal)>1e-8?"まず青いダイヤルで標本の位置を調整し、必要な対物レンズの倍率を求めます。":r<=0?"接眼レンズが中間像の手前にあります。鏡筒を延ばしてください。":"倍率の条件は合いました。中間像と接眼レンズを焦点距離だけ離してください。")];
      },
      motion:{ms:3300,labels:["標本から光が出る","対物レンズの像を追う","射出方向を確認"]},
      draw({L,C,R,P,W,blue,gold,steel,bg,ink,mint,dim},[e,l],tested,replay=1){
        const [q]=optics(e,l),D=4.4,span=20*D,length=D*l,arm=(length-span)/2;
        const x=90+arm,object=D*(fo+e),ref=D*(l-fe);
        // Unfold the two 45° flats for paraxial propagation. z measures
        // distance along the optical axis, h is the transverse coordinate.
        // Each ray meets the two physical mirrors at a different point.
        const at=(z,h=0)=>z<=arm+h?[90+z,54+h]:z<=arm+span-h?[x+h,54+z-arm]:[90+length-z,142-h];
        R(x+23,47,7,102,steel);R(x+16,76,21,44,gold,bg,6);
        for(const y of [89,98,107])L(x+21,y,x+32,y,bg,2);
        for(const s of [-1,1]){
          const y=s<0?54:142;
          L(x-21,y+21*s,x+21,y-21*s,steel,9);
          L(x-22,y+22*s,x+22,y-22*s,gold,2.6);
          L(11,y,x,y,dim,1.3,true);
          P(line(28,t=>[90+7*Math.cos(2*pi*t),y+37*Math.sin(2*pi*t)]),s<0?blue:gold,2,(s<0?blue:gold)+"20",true);
        }
        L(x,54,x,142,dim,1.4,true);
        for(let k=-24;k<24;k+=6)L(...at(ref,k),...at(ref,k+3),gold,2);
        L(90-D*fo,42,90-D*fo,66,blue,1.7,true);
        L(90-object,57,90-object,83,blue,4);C(90-object,51.9,3.4,blue,ink);
        if(tested){
          const head=-object+(length+79+object)*replay,h=2.1*fo/e;
          for(const y of [-3,0,3]){
            const slope=(h-y)/(D*q),first=(arm+y)/(1-slope),last=(arm+span-y)/(1+slope);
            const height=z=>z<=0?-2.1+(y+2.1)*(z+object)/object:y+z*slope-Math.max(0,z-length)*(y+length*slope)/(D*fe);
            const steps=[-object,0,first,last,length].filter(d=>d<head);
            if(steps.length)P([...steps,head].map(z=>at(z,height(z))),mint,1.8);
          }
          if(q<l&&head>=D*q){
            P(line(24,u=>at(D*q,h*u)),blue,2);
            C(...at(D*q,h),4,mint,bg);
          }
        }
        C(415,97,55,bg,steel,4);C(415,97,37,"none",steel,2);
        for(let j=0;j<=10;j++)C(...focus(j),2.6,dim);
        C(...focus(2*e-2),7,blue,ink);
        W(415,84,"Δu",blue,18);W(415,108,e+" mm",ink,17);
        W(413,18,tested&&replay===1?"δ "+F(+(q-l+fe).toFixed(6))+" mm":"δ ? mm",mint,17);
        W(252,183,l+" mm",gold,18);
        for(const j of [-1,1]){
          const x=252+j*64;
          R(x-18,169,36,28,steel,"none",5);L(x-7,183,x+7,183,gold,2.4);
          if(j>0)L(x,176,x,190,gold,2.4);
        }
      }
    };
  });


  kit.field("photometry-inverse-square","指定の照度で油の染みを消す",v=>{
    const [a,b,ref,L,goal]=[[2,1,100,9,25],[3,4,400,8,9],[3,2,100,10,25]][v];
    const bulbs=[81,100,225,400,625,900,1225],power=ref*(a/b)**2,X=x=>36+x*232/L;
    const span=L;
    const lamp=i=>[338+84*(i%2),27+47*Math.floor(i/2)];
    const levels=(d,j)=>[power/(d*d),j/(L-d)**2];
    return {
      prompt:"紙の両側が同じ照度になると油の染みが消えます。元の左のランプは紙から "+a+" m で、紙から "+b+" m の "+ref+" cd の標準光源とつり合いました。今度は左右の点光源を "+L+" m 離し、光を垂直に当てます。右のランプと紙の位置を調整してください。両側の目標は "+goal+" lx。",
      hint:"元のつり合いで標準光源の光度を距離の 2 乗で割り、その照度から左の光度を求めます。次に左の光で目標の照度になる距離を探します。",
      why:"染みが消えても両側が等しいことしか分かりません。照度の指定を外し、両光源までの距離を 2 倍にすると、染みは再び見えますか。紙面の照度はどうなりますか。",
      axes:[{label:"左のランプまで（m）",choices:range(.5,L-.5,.5),start:3,rail:true},{label:"右の光度（cd）",choices:bulbs,start:2,rail:true}],
      gesture:"緑の台で紙を動かし、右の一覧で電球を替えます。点灯中の電球を他の枠へ引くと、右の照度をなるべく保つよう光度の平方根に応じて距離が 0.5 m 単位で変わります。左から油のしみを見よう。",
      action:"染みを照らす",
      aim(x,y,_,g){
        const [d,j]=g.values;
        const index=(x,y)=>bulbs.findIndex((_,i)=>{
          const [u,w]=lamp(i);
          return Math.abs(x-u)<=39&&Math.abs(y-w)<=22;
        });
        if(g.first){
          const i=index(g.x,g.y);
          if(i>=0)g.lamp=i;
          else if(g.y>=69&&g.y<=164&&Math.abs(X(d)-g.x)<=30)g.sheet=true;
        }
        if(g.sheet)return [0,pick(2*d-1+travel(x,g.x,X(d))*L/116,2*L-1)];
        if(g.lamp==null)return null;
        if(bulbs[g.lamp]!==j)return [1,g.lamp];
        const k=index(x,y);
        if(k<0)return [[0,2*d-1],[1,g.lamp]];
        const spacing=(L-d)*Math.sqrt(bulbs[k]/j);
        return [[0,pick(2*(L-spacing)-1,2*L-1)],[1,k]];
      },
      judge([d,j]){
        const [l,r]=levels(d,j),ok=Math.abs(l-goal)+Math.abs(r-goal)<1e-7;
        return [ok,"左 "+F(l)+" lx、右 "+F(r)+" lx。"+(ok?"紙と染みが同じ明るさで、両側の照度も合いました。":Math.abs(l-r)<1e-7?"染みは消えましたが、照度が違います。":Math.abs(l-goal)>1e-7?"紙を動かし、まず左側を目標に合わせてください。":"左側は合っています。位置を保って右のランプを替えてください。")];
      },
      motion:{ms:2700,labels:["左のランプを点灯","片側照明の油斑を確認","右も点灯して比較"]},
      draw({L,C,R,P,W,blue,gold,mint,bg,dim,steel,ink},[d,j],tested,replay=1){
        const x=X(d),[l,r]=levels(d,j),left=clamp(replay*2,0,1),right=clamp(replay*2-1,0,1);
        const t=replay>0?(r*right-l*left)/(r*right+l*left):0;
        L(22,136,281,136,steel,6);
        for(let i=1;i<2*span;i++)L(X(i/2),139,X(i/2),i%2?144:150,dim,1.5);
        for(const a of [36,268]){
          const c=a<100?blue:gold;
          R(a-7,112,14,24,steel);
          const part=a<100?left:right;
          C(a,106,10,tested&&!part?steel:c,ink);
          if(tested&&part){
            for(const k of [-1,1])L(a,106,x,106+k*24,c,part*2);
            W(a<100?65:240,37,F((a<100?l:r)*part)+" lx",c,17);
          }
        }
        R(x-4,75,8,61,mint,bg);C(x,106,6,bg,mint);
        R(x-11,129,22,16,mint,bg);
        W(150,176,d+" m   |   "+(span-d)+" m",ink,18);
        C(152,37,31,steel,bg);C(152,37,26,tested&&!replay?bg:"#8a9bab");
        if(!tested||Math.abs(t)>1e-7)C(152,37,12,tested?"rgba("+(t>0?"255,255,255":"0,0,0")+","+Math.abs(t)+")":steel);
        L(290,14,290,186,steel,1.5);
        bulbs.forEach((p,i)=>{
          const [u,y]=lamp(i),active=p===j,c=active?gold:dim;
          R(u-38,y-20,76,40,active?"#453825":"#182e42",active?gold:steel,9);
          R(u-28,y+4,11,9,steel);
          C(u-22,y-2,8,active?gold:bg,c);
          W(u+11,y,p,c,17);
        });
        W(422,168,"cd",gold,17);
      }
    };
  });


  kit.field("plane-mirror","2 枚の鏡で 2 つの像を並べる",v=>{
    const [a,b]=[[80,100],[95,145],[120,180]][v];
    const bearings=(s,q)=>[2*s-q,2*s+q];
    return {
      prompt:"直立した 2 枚の鏡を上から見ます。固定鏡が 0°、反時計回りを正とします。第 2 の鏡と内側の球を動かし、第 2 の鏡だけによる像を "+a+"°、固定鏡の次に第 2 の鏡で反射した像を "+b+"°。",
      hint:"角度 θ の鏡面を対称軸とし、物体と像はその両側で軸から等しい角度にあります。最初の鏡は球の方位角を負に変えます。",
      why:"2 回の鏡映は鏡のなす角の 2 倍の回転に相当します。順序を入れ替えると回転角の大きさと向きはどう変わりますか。",
      axes:[{label:"鏡のなす角（°）",choices:range(40,80,5),start:3,rail:true},{label:"球の方位（°）",choices:range(5,35,5),start:3,rail:true}],
      gesture:"外側の弧で青い取っ手を、内側の弧で金色の球を回します。緑と白の輪が目標です。試験後に破線が固定鏡による最初の像につながります。",
      action:"順に結像",
      aim(x,y,_,g){
        if(g.x>335)return null;
        const i=Math.hypot(g.x-181,g.y-119)<81?1:0;
        const angle=Math.atan2(119-y,x-181)*180/pi;
        return [i,pick((angle-(i?5:40))/5,i?7:9)];
      },
      judge([s,q]){
        const [u,w]=bearings(s,q),ok=u===a&&w===b;
        return [ok,"1 回 "+u+"°、2 回 "+w+"°。"+(ok?"両方とも指定の方位に像ができました。":w-u!==b-a?"像の角度差は固定鏡に対する球の角度で決まります。":"像の間隔は合っています。第 2 の鏡で両方の像を一緒に回してください。")];
      },
      motion:{ms:3000,labels:["小球から作図","各鏡で一度反射した像","固定鏡の像を再び映す"]},
      draw({L,C,P,W,steel,dim,gold,blue,mint,bg,ink},[s,q],tested,replay=1){
        const at=(d,r=62)=>[181+r*Math.cos(rad(d)),119-r*Math.sin(rad(d))];
        P(line(60,t=>at(-38+237*t)),steel,1.8);
        P(line(26,t=>at(34+50*t,99)),steel,4);
        L(181,119,304,119,dim,6);
        L(181,119,...at(s,99),blue,5);C(...at(s,99),9,blue,ink);
        for(let j=0;j<=180;j+=15)L(...at(j,70),...at(j,75),dim,1.5);
        if(tested){
          const [m,n]=bearings(s,q);
          const reflect=(from,to,part,c)=>{
            const [x,y]=at(from),[u,v]=at(to);
            const a=x+(u-x)*part,b=y+(v-y)*part;
            L(x,y,a,b,c,1.5,true);
            if(part>=.5)C((x+u)/2,(y+v)/2,2,c);
            C(a,b,4,c,bg);
          };
          const step=Math.min(2*replay,1);
          reflect(q,-q,step,gold);reflect(q,m,step,mint);
          if(replay>.5){
            if(s+q>90)L(...at(s,-31),181,119,blue,1.5,true);
            reflect(-q,n,2*replay-1,ink);
          }
        }
        C(...at(a),8,"none",mint,2.5);C(...at(b),8,"none",ink,2.5);
        C(...at(q),7,gold,bg);C(181,119,5,dim,bg);
        W(390,52,"θ = "+s+"°",blue,18);W(390,91,"φ = "+q+"°",gold,18);
        W(390,130,"1  →  "+a+"°",mint,17);W(390,162,"2  →  "+b+"°",ink,17);
      }
    };
  });


  kit.field("shm-energy","振動する台車で荷物を受け取る",v=>{
    const [a,goal,period]=[[10,6,1.2],[11,7,1.6],[13,8,3.2]][v],X=x=>225+14*x;
    const capture=(x,m)=>[Math.sqrt(x*x+(a*a-x*x)/(1+m)),.4*(1+m)];
    return {
      prompt:"1 kg の台車が水平なばねで振動しています。k＝100 N/m、振幅は "+a+" cm です。中央から右へ進む途中で水平速度ゼロの荷物を受け取ります。π²＝10 とし、受け取り後の目標は振幅 "+goal+" cm、T²＝"+period+" s²。",
      hint:"受け取り後の総質量で周期が決まります。瞬間的に水平方向の運動量は保存され、ばねの弾性エネルギーも変わりません。運動エネルギーは元の何分の 1 になりますか。",
      why:"荷物を受け取るときは非弾性衝突で、エネルギーの損失は運動エネルギーから生じます。端で同じ荷物を受け取ると、振幅と周期はどう変わりますか。",
      axes:[{label:"受け取り位置（cm）",choices:range(0,a-1),start:3,rail:true},{label:"荷物（kg）",choices:range(1,8),start:3,rail:true}],
      gesture:"右半分のフックを動かします。左上で 1 段 1 kg の荷物を選びます。試走後に元の振幅と荷物を受け取った後の両端を比べます。",
      action:"荷物を受け取る",
      aim(x,y,_,g){return g.x<198&&g.y<111?[1,pick((90-y)/10,8)]:[0,pick((x-225)/14,a)]},
      judge([x,m]){
        const [z,t]=capture(x,m),ok=Math.abs(z-goal)+Math.abs(period-t)<1e-8;
        return [ok,"A = "+F(z)+" cm、T² = "+F(t)+" s²。"+(ok?"振幅と周期が合いました。":Math.abs(period-t)>1e-8?"まず総質量で周期を決めてください。受け取り位置では周期は変わりません。":z>goal?"残るエネルギーが多過ぎます。運動エネルギーの大きいところで受け取ってください。":"エネルギー損失が多過ぎます。元の端に近づけてください。")];
      },
      motion:{ms:3050,mid:0.4,labels:["空の台車が右へ進む","荷を受けた瞬間を比較","積載後の振幅を測る"]},
      draw({L,A,R,C,P,S,W,blue,gold,mint,dim,bg,steel,ink},[x,m],tested,replay=1){
        const [z]=capture(x,m),caught=tested&&replay>=.4;
        const before=tested?Math.min(replay/.4,1):0,after=Math.max(0,(replay-.4)/.6);
        const angle=Math.asin(x/z);
        const position=caught?z*Math.sin(angle+(pi/2-angle)*after):a*Math.sin(before*Math.asin(x/a));
        const p=X(tested?position:0);
        L(224,25,416,25,dim,5);
        for(let i=0;i<8;i++)R(50,85-i*10,76,8,i<m?gold:bg,steel,3);
        W(162,55,m+" kg",gold,17);
        R(X(x)-12,17,24,16,gold);L(X(x),33,X(x),114,gold,1.6,true);
        R(31,128,412,10,steel);S(34,116,p-20,116,12,6,blue);
        R(p-20,103,40,16,blue);for(const j of [-1,1])C(p+j*12,123,5,bg,dim);
        R((caught?p:X(x))-15,83+(tested?20*before:0)-4*m,30,4*m,gold,bg,2);
        if(tested){
          const speed=10*Math.sqrt(Math.max(0,(caught?z*z:a*a)-position**2)/(caught?1+m:1));
          A(p,56,p+.8*speed,56,caught?mint:blue,3);
        }
        L(X(-a),151,X(a),151,dim,2.5);
        for(const j of [-1,1])C(X(j*a),151,4,dim);
        if(caught){
          L(X(-z),175,X(z),175,mint,3);
          for(const j of [-1,1])C(X(j*z),175,5,mint);
        }
      }
    };
  });


  kit.field("gas-laws","分圧を指定して混合気体を作る",v=>{
    const [p,t,q,u,V,T,P,a,b]=[[100,300,200,300,4,300,125,3,2],[100,200,100,400,5,300,120,1,1],[300,300,150,300,6,400,200,2,1]][v];
    const bank=(j,i)=>[86+308*j+58*Math.sin(pi*(i-1)/3),94-58*Math.cos(pi*(i-1)/3)];
    // With a fixed cartridge volume, p/T is proportional to the particle count.
    const particles=p*u<q*t?[1,2]:[2,1];
    const partial=(m,n)=>[p*m*T/(t*V),q*n*T/(u*V)];
    return {
      prompt:"理想気体のカートリッジは各 1 L です。A、B の圧力は順に "+p+"、"+q+" kPa、温度は "+t+"、"+u+" K です。すべてを "+V+" L の真空容器に移します。 "+T+" K での目標は全圧 "+P+" kPa、分圧比 "+a+"∶"+b+"。",
      hint:"全圧と分圧比から必要な分圧を求めます。各カートリッジの PV/T は移す前後で等しく、移した後は両方の気体が容器全体を占めます。",
      why:"同じ体積のカートリッジでも分子数が等しいとは限りません。気体の量と容器の体積を固定して温度を上げると、全圧と分圧比はどう変わりますか。",
      axes:[{label:"A の本数",choices:range(1,6),start:3},{label:"B の本数",choices:range(1,6),start:2}],
      gesture:"回転盤の番号を押すと、その本数まで装填されます。光る輪を反対側の増やしたい目盛りまで引くと、分子数を保ってカートリッジを交換できます。測定後、2 色の分圧を比べます。",
      action:"混ぜて測定",
      aim(x,y,_,g){
        const j=g.x<240?0:1;
        const slot=k=>1+((6+Math.round(3*Math.atan2(x-86-k*308,94-y)/pi))%6);
        if(g.first){
          const [cx,cy]=bank(j,slot(j));
          if(Math.hypot(x-cx,y-cy)>28)return null;
          g.swap=slot(j)===g.values[j];
        }
        if(g.swap==null)return null;
        const k=1-j;
        if(g.swap&&Math.abs(x-86-308*k)<88){
          const from=particles[k],to=particles[j],a=g.values[j],b=g.values[k];
          const count=clamp(Math.round((slot(k)-b)/to),0,Math.min(Math.floor((a-1)/from),Math.floor((6-b)/to)));
          return [[j,a-count*from-1],[k,b+count*to-1]];
        }
        const r=Math.hypot(x-86-j*308,y-94);
        if(r<25||r>98)return [[0,g.values[0]-1],[1,g.values[1]-1]];
        return [[j,slot(j)-1],[k,g.values[k]-1]];
      },
      judge([m,n]){
        const [x,y]=partial(m,n),ok=Math.abs(x+y-P)+Math.abs(x*b-y*a)<1e-7;
        return [ok,"分圧 "+F(x)+"、"+F(y)+" kPa、合計 "+F(x+y)+" kPa。"+(ok?"全圧と組成が一致しました。":Math.abs(x*b-y*a)>1e-8?"まず各カートリッジの圧力を温度で割った値を比べてください。":"比は合っています。両方の本数を同じ倍率で変えてください。")];
      },
      motion:{ms:3300,labels:["真空容器を用意","まず A の分圧を読む","B を入れて比較"]},
      draw({L,C,R,P:trace,W,blue,gold,dim,ink,bg,steel},[m,n],tested,replay=1){
        const fraction=[Math.min(2*replay,1),Math.max(0,2*replay-1)];
        const [x,y]=partial(m*fraction[0],n*fraction[1]);
        for(const [j,k] of [m,n].entries()){
          const h=86+308*j,c=j?gold:blue;
          C(h,94,80,"#172b40",steel,2);
          L(h+(j?-74:74),84,240,84,c,3);
          C(h,94,28,bg,c,2);W(h,94,(j?"B×":"A×")+k,c,17);
          for(let i=1;i<=6;i++){
            const [u,v]=bank(j,i),used=tested&&i<=k?clamp(fraction[j]*k-i+1,0,1):0;
            C(u,v,19,i<=k?c:bg,i===k?ink:steel,i===k?3:1.5);
            if(used>0){
              C(u,v,17,bg);
              if(used<1)trace(line(24,r=>[u+15*Math.sin(2*pi*r*(1-used)),v-15*Math.cos(2*pi*r*(1-used))]),c,2.8);
            }
            const tint=i<=k&&!used?bg:i<=k?ink:dim;
            W(u,v-2,i,tint,17);
            for(let n=0;n<particles[j];n++)C(u+(2*n+1-particles[j])*4,v+11,2.4,tint);
          }
          if(!tested)for(let i=0;i<k*particles[j];i++)C(190+9*i,165+14*j,3.4,c);
        }
        R(222,23,36,39,steel);R(175,49,130,101,bg,dim,20);
        if(tested){
          const unit=Math.min(...partial(1,1));
          for(let j=0;j<Math.round((x+y)/unit);j++){
            const slot=(j*13)%48;
            const a=187+15*(slot%8)+2*Math.sin(j+9*replay),b=69+14*Math.floor(slot/8)+2*Math.cos(3*j+9*replay);
            C(a,b,4,j<Math.round(x/unit)?blue:gold);
          }
          W(240,176,F(x)+" / "+F(y)+" kPa",ink,17);
        }else W(240,101,"P = ?",dim,19);
      }
    };
  });


  kit.field("heat-transfer","熱画像の放射と反射を分ける",v=>{
    const [a,b,p,q]=[[200,300,160,186],[200,400,42,186],[100,400,500.2,551.2]][v];
    const read=(t,e,w)=>e*(t/100)**4+(1-e)*(w/100)**4;
    return {
      prompt:"不透明な灰色板を一定温度に保ちます。一様な黒い壁の温度が "+a+"、"+b+" K のとき、カメラの表示は順に "+p+"、"+q+" です。黒体の表示は (T/100)⁴、反射率は ρ＝1−ε です。板の温度と放射率 ε を求めてください。",
      hint:"カメラの表示は板の温度での黒体の値の ε 倍と、壁の温度での黒体の値の (1−ε) 倍の和です。2 回の差を取るとどの項が消えますか。",
      why:"カメラは測定対象が反射した周囲の放射も受けます。板と壁が同じ温度なら、1 回の測定で表面の放射率の高低を見分けられますか。",
      // An isothermal reference makes the second exposure invariant to
      // emissivity. It also keeps one detent of a compensator from
      // answering the inverse problem on an untouched instrument.
      axes:[{label:"板の温度（K）",choices:range(200,550,25),start:(b-200)/25,rail:true},{label:"放射率 ε",choices:range(.1,1,.1),start:4,rail:true}],
      gesture:"最初の板の温度は下段の壁と同じです。左のつまみで温度、灰色板で放射率を変えます。片方の青い点を横に動かすと反射率が変わり、その段の値がなるべく変わらないように温度が調整されます。撮影してもう一方の値を比べます。",
      action:"黒い壁を交換",
      aim(x,y,_,g){
        const [t,e]=g.values;
        if(g.x>=19&&g.x<=79&&g.y>=10&&g.y<=186)return [0,pick((165-y)/10,15)];
        if(g.x>=92&&g.x<=278&&g.y>=38&&g.y<=157)return [1,pick((x-107)/17,10)];
        const j=+(g.y>=129),w=j?b:a;
        if(Math.hypot(g.x-(304+160*(1-e)),g.y-81-100*j)>23)return null;
        const step=pick(10*e-1-(x-g.x)/16,10),level=read(t,e,w);
        // Keep this camera exposure as close as possible while varying
        // reflectance. The other wall measurement breaks the ambiguity.
        let best=Infinity,temperature=0;
        for(let i=0;i<15;i++){
          const error=Math.abs(read(200+25*i,(1+step)/10,w)-level);
          if(error<best){best=error;temperature=i;}
        }
        return [[0,temperature],[1,step]];
      },
      judge([t,e]){
        const x=read(t,e,a),y=read(t,e,b),ok=Math.abs(x-p)+Math.abs(y-q)<1e-7;
        const gap=y-x,goal=q-p;
        const clue=ok?"2 回の反射の差も板の温度も復元できました。":Math.abs(gap-goal)<1e-7?
          x<p?"反射率は合っています。板自体の放射が足りません。":"反射率は合っています。板の温度を下げてください。":
          (x-p)*(y-q)<0?"一方は暗すぎ、もう一方は明るすぎます。板の温度だけを変えると、両方とも同じ向きに変化します。":
          Math.abs(x-p)<Math.abs(y-q)?"上段の方が目標に近いです。上段の青い点を動かして値をほぼ一定に保ち、下段の反射を比べます。":
          "下段の方が目標に近いです。下段の青い点を動かして値をほぼ一定に保ち、上段の反射を比べます。";
        return [ok,"熱画像の値 "+F(x)+"、"+F(y)+"。壁を替えたときの増加量は "+F(gap)+"、目標の増加量は "+F(goal)+"。"+clue];
      },
      motion:{ms:3100,labels:["最初の熱画像を露光","放射と反射を見分ける","壁温を変えた値と比較"]},
      draw({L,C,R,P,A,W,blue,gold,red,dim,bg,steel,ink},[t,e],tested,replay=1){
        const y=165-(t-200)*.4;
        for(let i=0;i<15;i++)L(i%5?35:28,165-10*i,43,165-10*i,dim,1.5);
        R(44,23,12,151,steel);R(44,y,12,174-y,red);R(29,y-6,42,12,gold,bg);
        R(94,40,182,116,"#283748",dim);
        for(let i=0;i<10;i++){
          R(100+i*17,47,15,101,i<e*10?"#101b26":dim);
          if(i<e*10)R(103+i*17,55,9,84,"rgba(255,136,122,"+(.13+.6*(t/550)**4)+")");
        }
        W(184,21,t+" K",red,18);
        W(134,176,"ε "+e,ink,18);W(229,176,"ρ "+F(1-e),blue,18);
        // Within each trial the two exposures have a common linear
        // scale. White hairlines stay fixed while the bars accumulate.
        const warm=e*(t/100)**4,scale=164/Math.max(q,read(t,e,b));
        [a,b].forEach((w,i)=>{
          const z=37+i*100,s=read(t,e,w),reflection=(1-e)*(w/100)**4;
          const part=tested?clamp(2*replay-i,0,1):0,x=304+160*(1-e);
          W(330,z-23,w+" K",dim,16);
          W(423,z-23,part===1?"= "+F(s):"—",ink,17);
          R(296,z-8,164,16,bg,steel);
          if(part>0){
            const k=scale*part,goal=296+(i?q:p)*scale;
            R(296,z-8,warm*k,16,red,"none",0);
            if(reflection)R(296+warm*k,z-8,reflection*k,16,blue,"none",0);
            L(goal,z-11,goal,z+11,bg,4);
            L(goal,z-11,goal,z+11,ink,2);
            if(part===1){
              W(333,z+22,F(warm),red,17);
              W(417,z+22,"+"+F(reflection),blue,17);
            }
          }
          L(304,z+44,448,z+44,steel,3);
          L(304,z+44,x,z+44,blue,3);
          for(let j=0;j<10;j++)C(304+16*j,z+44,2,dim);
          C(x,z+44,7,blue,ink,1.5);
        });
      }
    };
  });


  kit.field("calorimetry-mixing","熱量計の容器が受け取る熱を求める",v=>{
    const [a,b]=[[50,60],[40,44],[16,14]][v];
    const final=(w,t,m)=>(w*20+t*m)/(w+m);
    return {
      prompt:"同じ空のカップ 2 個が 20°C にあります。同じポットから 100、200 g の水をそれぞれ注ぐと、外部への放熱はなく、平衡温度は順に "+a+"、"+b+"°C でした。元の水温と各カップの水当量を求めてください。",
      hint:"水当量 w は容器と同じ熱容量を持つ水の質量です。平衡温度と 20°C の差は、元の温度差の m/(m+w) 倍です。まず両方の変化量の比を取ります。",
      why:"容器と水は熱を交換するので、少量の水ほど平衡温度は容器の影響を受けます。容器を先にポットと同温にすると、水当量を測れますか。",
      axes:[{label:"カップの水当量（g）",choices:range(25,250,25),start:2,rail:true},{label:"ポットの水温（°C）",choices:range(4,90,2),start:20,rail:true}],
      gesture:"どちらかのカップの底の白いおもりを広げると、両方が連動します。ポットの温度計を上下に動かし、注いだ後で両方の温度を読みます。",
      action:"注いで平衡にする",
      aim(x,y,_,g){
        if(g.x>161&&g.x<319)return [1,pick((159-y)/3-2,44)];
        const cx=g.x<240?92:388;
        return [0,pick((Math.abs(x-cx)-13)/5,10)];
      },
      judge([w,t]){
        const x=final(w,t,100),y=final(w,t,200),ok=Math.abs(x-a)+Math.abs(y-b)<1e-8;
        return [ok,"両カップ "+F(x)+"、"+F(y)+"°C。"+(ok?"両方の水量で元の記録を再現できました。":t===20?"カップと水が同温なので、水当量の影響が現れません。":Math.abs((x-20)*(b-20)-(y-20)*(a-20))>1e-8?"まずカップの水当量で 2 つの温度変化の比を調整してください。":"水当量は合っています。ポットの元の水温を調整してください。")];
      },
      motion:{ms:3200,labels:["両方の空カップは同温","注ぎながら平衡温度を測る","両カップの最終温度を比較"]},
      draw({L,C,R,W,P,blue,gold,steel,dim,ink,bg,red},[w,t],tested,replay=1){
        const h=159-1.5*t,d=8+w/5;
        R(193,19,94,148,steel,dim,15);
        R(202,29,76,130,bg,dim,11);
        L(240,33,240,151,dim,7);
        L(240,h,240,154,t<20?blue:red,7);R(222,h-6,36,12,gold);
        W(240,181,t+"°C",ink,17);
        [100,200].forEach((m,i)=>{
          const x=i?388:92,mass=tested?m*replay:0,T=final(w,t,mass);
          P([[x-51,59],[x-44,142],[x+44,142],[x+51,59]],dim,4);
          if(tested&&replay>0){
            const y=140-mass*.36,c=T===20?steel:T<20?"#25658b":"#8e483e";
            R(x-41,y,82,mass*.36,c,"none",0);
            L(x-41,y,x+41,y,T===20?ink:T<20?blue:red,2);
            if(replay<1)L(x,51,x,y,T===20?ink:T<20?blue:red,3);
          }
          R(x-d,145,2*d,13,ink);C(x+d,151,6,gold);
          W(x,32,(tested?+mass.toFixed(1):m)+" g",dim,17);W(x,179,tested?F(T)+"°C":"20°C",ink,17);
        });
      }
    };
  });


  kit.field("heat-conduction","温度の段差から接触熱抵抗を探す",v=>{
    const [power,a,b]=[[2,90,62],[4,95,73],[3,90,52]][v],metals=[100,125,150,200,250,300,400];
    const profile=(k,r,x,after=x>10)=>100-power*(100*x/k+(after?r:0));
    const X=x=>41+19.8*x,Y=t=>27+1.03*(100-t);
    return {
      prompt:"同じ材質の棒が 2 本あり、長さは各 10 cm、断面積は 1 cm² です。左端は 100°C で定常熱流は "+power+" W です。左端から 5、15 cm の位置の温度は順に "+a+"、"+b+"°C です。側面は断熱として、熱伝導率と接触熱抵抗を求めてください。",
      hint:"棒の熱抵抗は L/(kA) です。長さを m、面積を m² に換算します。最初の測定点で棒内の温度勾配を求めます。次の点で直線から余分に下がる温度が接触面の影響です。",
      why:"同じ材質の棒では定常状態の勾配が等しく、接触熱抵抗が温度の段差を作ります。熱流を 2 倍にすると、段差と棒内の勾配はそれぞれどうなりますか。",
      axes:[{label:"熱伝導率（W/(m·K)）",choices:metals,start:3,rail:true},{label:"接触熱抵抗（K/W）",choices:range(0,8),start:2,rail:true}],
      gesture:"下の金属を選び、右の目盛りで金色のつまみを上下に動かします。測定後に左右の温度線と白い測定点を比べます。黄色の線は接触面での温度低下です。",
      action:"温度を作図",
      aim(x,y,_,g){return g.y>155?[0,pick((x-54)/62,7)]:[1,pick((y-42)/12,9)]},
      judge([k,r]){
        const p=profile(k,r,5),q=profile(k,r,15),ok=Math.abs(p-a)+Math.abs(q-b)<1e-8;
        return [ok,"2 点の温度 "+F(p)+"、"+F(q)+"°C。"+(ok?"棒内の勾配と接触面での温度差が合いました。":Math.abs(p-a)>1e-8?"最初の点は接触面より手前にあります。先に金属を替えてください。":"最初の点は合いました。次の点のずれを接触面での温度低下と比べてください。")];
      },
      motion:{ms:3000,labels:["高温端から測る","接触面の両側を比較","2 本目の端まで測る"]},
      draw({L,C,R,W,P,blue,gold,steel,dim,bg,mint,ink},[k,r],tested,replay=1){
        L(41,22,41,148,dim,2);L(41,148,437,148,steel,2);
        for(let j=0;j<=20;j+=5)L(X(j),28,X(j),145,steel,1,true);
        if(tested){
          const y=Y(profile(k,r,10)),z=Y(profile(k,r,10,true));
          const x=20*replay,stop=Math.min(10,x),temp=profile(k,r,x,x>=10);
          L(X(0),Y(100),X(stop),Y(profile(k,r,stop)),blue,3);
          if(x>=10){
            L(X(10),y,X(10),z,gold,4);L(X(10),z,X(x),Y(temp),mint,3);
            C(X(10),y,4,gold,bg);W(242,13,"ΔT "+power*r+" K",gold,17);
          }
          L(X(x),Y(temp),X(x),148,dim,1.5,true);
          C(X(x),Y(temp),5,x<10?blue:mint,bg);
        }
        C(X(5),Y(a),6,"none",ink,2.5);C(X(15),Y(b),6,"none",ink,2.5);
        L(457,42,457,138,steel,5);
        for(let j=0;j<=8;j++)L(448,42+12*j,457,42+12*j,dim,1.5);
        R(445,35+r*12,22,14,gold);W(453,20,r,gold,17);
        metals.forEach((m,i)=>{
          const x=54+62*i;
          R(x-27,158,54,29,m===k?blue:bg,steel);
          W(x,173,m,m===k?bg:ink,17);
        });
      }
    };
  });


  kit.field("superposition","2 軸の光ペンの閉じた軌跡を復元する",v=>{
    const [height,y,rising]=[[12,3,false],[8,-2,true],[10,0,true]][v];
    const point=(b,d,t)=>[5*Math.cos(t),b*Math.cos(t+rad(d))];
    return {
      prompt:"光ペンの両軸は同じ振動数です。x＝5 cos θ、y＝B cos(θ＋φ)、単位は mm で、θ は時間とともに増えます。軌跡の高さは "+height+" mm、右端で y＝"+y+" mm、通過時の向きは"+(rising?"上":"下")+"です。B と φ を復元してください。",
      hint:"全高は縦の振幅の 2 倍です。右端では θ＝0 なので、まず φ の余弦を確認します。角度が少し増えると余弦は増えますか、減りますか。",
      why:"同じだ円でも進む向きが異なる場合があります。両軸の位相を 90° ずつ増やすと、閉じた軌跡と光ペンの始点はどう変わりますか。",
      axes:[{label:"縦の振幅（mm）",choices:range(1,8),start:2,rail:true},{label:"位相 φ（°）",choices:range(0,330,30),start:1,rail:true}],
      gesture:"左図の山を左に動かすと位相が進み、上に引くと振幅が増します。白抜き丸の谷を上下に動かすと振幅だけが変わります。描画後に右図の矢印で描き始めの向きを判断します。",
      action:"1 周描く",
      aim(x,y,_,g){
        if(g.x>230||g.y<24||g.y>177)return null;
        if(g.y>100)return [0,pick((y-100)/8.5-1,8)];
        return [[0,pick((100-y)/8.5-1,8)],[1,pick((218-x)/16,13)%12]];
      },
      judge([b,d]){
        const [,h]=point(b,d,0),up=-Math.sin(rad(d)),ok=height===2*b&&Math.abs(y-h)<1e-8&&(rising?up>0:up<0);
        return [ok,"全高 "+2*b+" mm、始点 y＝"+F(+h.toFixed(4))+" mm。"+(ok?"軌跡と向きが合いました。":height!==2*b?"左図の山と谷の高低差から振幅を確かめてください。":Math.abs(y-h)>1e-8?"全高は合っています。山を左右に移し、右図の描き始めの位置を観察してください。":"始点は合っています。波形の中で同じ高さを逆の傾きで通るもう一つの位置を探してください。")];
      },
      motion:{ms:3600,labels:["両軸の初期値を同時に読む","左端の位置を確認","始点と進む向きを比較"]},
      draw({L,P,A,C,W,R,blue,gold,mint,bg,ink,dim,steel},[b,d],tested,replay=1){
        const q=rad(d),X=t=>26+192*t,Y=v=>100-8.5*v,at=f=>point(b,d,2*pi*f);
        const crest=218-16*(d/30),trough=218-16*((d/30+6)%12);
        R(17,24,210,152,bg,steel,6);
        for(let j=0;j<=12;j++)L(X(j/12),27,X(j/12),173,steel,j%3?1:1.8);
        for(const j of [-4,0,4])L(20,Y(j),224,Y(j),j?steel:dim,1.5,!j);
        P(line(96,f=>[X(f),Y(at(f)[0])]),blue,4);
        P(line(96,f=>[X(f),Y(at(f)[1])]),gold,2.6);
        C(crest,Y(b),6.6,gold,bg);
        C(trough,Y(-b),6.6,bg,gold,3);
        W(27,13,"x",blue,17);W(218,13,"y",gold,17);
        W(122,13,"B "+b+" mm · φ "+d+"°",ink,17);
        W(31,187,"0°",dim,17);W(210,187,"360°",dim,17);
        A(57,187,172,187,dim,1.7);
        if(tested){
          const xy=at(replay),u=X(replay);
          L(u,25,u,175,mint,1.8);
          for(const i of [0,1])C(u,Y(xy[i]),i?4:5,i?gold:blue,bg);
        }
        L(233,100,451,100,dim,1.5);L(342,15,342,185,dim,1.5);
        for(const i of [-1,1])L(237,100+i*5*height,447,100+i*5*height,steel,2,true);
        const pos=t=>{const [u,z]=point(b,d,t);return [342+10*u,100-10*z]};
        if(tested){
          const theta=2*pi*replay,[xx,yy]=pos(theta);
          L(xx,100,xx,yy,blue,1.6,true);L(342,yy,xx,yy,gold,1.6,true);
          P(line(88,t=>pos(theta*t)),mint,2.6);
          if(theta>.46){
            const dir=Math.sin(q),start=pos(0)[1];
            if(Math.abs(dir)>1e-8)A(421,start-11*Math.sign(dir),421,start+11*Math.sign(dir),gold,3);
          }
          C(...pos(0),5,gold);C(xx,yy,5,mint,bg);
        }
        C(392,100-10*y,8,"none",ink,2.5);
      }
    };
  });


  kit.field("string-wave-speed","短い弦で継ぎ目の反射を消す",v=>{
    const [a,b,T,f]=[[1,16,40,125],[9,1,30,100],[4,9,60,250]][v];
    const X=d=>53+6.8*d;
    const read=(m,d)=>{
      const c=Math.sqrt(1000*T/m),angle=4*pi*f*d/(100*c);
      const u=(Math.sqrt(a)-Math.sqrt(m))/(Math.sqrt(a)+Math.sqrt(m));
      const w=(Math.sqrt(m)-Math.sqrt(b))/(Math.sqrt(m)+Math.sqrt(b));
      const p=Math.hypot(u+w*Math.cos(angle),w*Math.sin(angle))/Math.hypot(1+u*w*Math.cos(angle),u*w*Math.sin(angle));
      return [c,angle,p];
    };
    return {
      prompt:"両側の長い弦の線密度は順に "+a+"、"+b+" g/m、共通の張力は "+T+" N です。間に同じ張力の弦をつなぎ、左から入る "+f+" Hz の定常的な横波の反射をなくしてください。条件を満たす最短の弦を使います。",
      hint:"4 分の 1 波長整合では、中央の線密度は両側の幾何平均です。v＝√(張力/線密度) で中央の波の速さを求め、往復の距離を半波長の奇数倍にします。",
      why:"両継ぎ目の反射の強さをそろえ、往復でさらに半周期ずれると打ち消し合います。中央の弦を保って振動数を 2 倍にしても、左に戻る反射は消えますか。",
      axes:[{label:"中央の線密度（g/m）",choices:range(1,9),start:1,rail:true},{label:"継ぎ弦の長さ（cm）",choices:range(5,45),start:10,rail:true}],
      gesture:"下のリールから弦を引き出し、上の目盛にドラッグして継ぎ目を決めます。リールを押すと材質だけ、金色の継ぎ目を引くと長さだけが変わります。測定時に針の回転数を見よう。",
      action:"反射波を測る",
      aim(x,y,_,g){
        if(g.first){
          const j=pick((g.x-47)/48,9);
          if(g.y>=130&&g.y<=194&&Math.abs(g.x-47-48*j)<=22)g.spool=j;
          if(g.y>=42&&g.y<=118&&Math.abs(g.x-X(g.values[1]))<=30)g.splice=true;
        }
        if(g.splice)return [1,pick(g.values[1]-5+(x-g.x)/6.8,41)];
        if(g.spool==null)return null;
        return y<=117?[[0,g.spool],[1,pick((x-X(5))/6.8,41)]]:[[0,g.spool],[1,g.values[1]-5]];
      },
      judge([m,d]){
        const [c,q,p]=read(m,d),zero=p<1e-8,ok=zero&&q<2*pi;
        return [ok,"中央 "+F(c)+" m/s、反射 "+(100*p*p).toFixed(3)+"%。"+(ok?"最短の継ぎ弦で反射が消えました。":zero?"反射は消えました。同じ効果を得られる短い長さがまだあります。":m*m!==a*b?"先に線密度を合わせます。左と中央の比が中央と右の比に等しくなります。":"線密度は合いました。継ぎ弦の長さを波長の 4 分の 1 と比べてください。")];
      },
      motion:{ms:3150,labels:["左の継ぎ目を基準に","右の継ぎ目まで加算","定常時の反射を確認"]},
      draw({L,C,R,P,A,W,blue,gold,mint,dim,bg,steel,ink},[m,d],tested,replay=1){
        const x=X(d),[c,q,p]=read(m,d);
        L(9,78,X(0),78,blue,3.7*Math.sqrt(a));
        L(X(0),78,x,78,mint,3.7*Math.sqrt(m));
        L(x,78,369,78,blue,3.7*Math.sqrt(b));
        C(X(0),78,8,dim,bg);R(x-7,61,14,34,gold,bg);
        A(8,44,42,44,blue,3);
        L(X(0),56,X(45),56,dim,1.5);
        for(let n=0;n<=45;n++)L(X(n),56,X(n),n%5?53:48,n%5?steel:dim,1.3);
        P([[x-5,47],[x,55],[x+5,47]],gold,1,gold,true);
        if(!tested){
          W(222,25,d+" cm",gold,17);
          P([[47+48*(m-1),135],[47+48*(m-1),114],[X(0),114],[X(0),89]],mint,1.7);
          C(X(0),114,4,mint,bg);
        }
        C(421,76,34,bg,steel);
        if(tested){
          const pos=X(0)+(x-X(0))*(1-Math.abs(2*replay-1));
          const h=replay<.5?66:90,angle=q*replay;
          L(X(0),66,Math.min(1,replay*2)*(x-X(0))+X(0),66,mint,2);
          if(replay>=.5){L(x,66,x,90,mint,2);L(x,90,pos,90,mint,2)}
          C(pos,h,5,ink,bg);
          A(421,76,421+30*Math.cos(angle),76-30*Math.sin(angle),mint,3);
          A(421,76,452,76,blue,2);
          R(28,108,317,11,bg,steel);
          if(replay===1&&p>.001)R(28,108,317*p*p,11,gold);
          W(222,30,F(c)+" m/s",ink,17);
          if(replay===1)W(335,30,(100*p*p).toFixed(3)+"%",gold,17);
        }
        for(let i=1;i<=9;i++){
          const h=47+(i-1)*48;
          C(h,148,17,i===m?"#174a47":"#1b3247",i===m?mint:dim,2);
          C(h,148,6+2*Math.sqrt(i),"none",mint,1.35*Math.sqrt(i));
          C(h,148,3,dim,bg);W(h,181,i,i===m?mint:ink,17);
        }
      }
    };
  });


  kit.field("double-slit","干渉縞の明暗差を調整する",v=>{
    const [bright,dark]=[[19,7],[9,1],[20,20]][v],angles=[0,30,45,60,75,90];
    const levels=(g,d)=>[4+g*g+4*g*Math.cos(rad(d)),4+g*g-4*g*Math.cos(rad(d))];
    return {
      prompt:"コヒーレントな二重スリットで、A だけの強度は 4、B だけでは振幅の 2 乗です。B の振幅と偏光方向の角度差を調整してください。縞の目標は最大 "+bright+"、最小 "+dark+" です。回折による包絡線を無視します。",
      hint:"最大と最小の平均は両スリットの強度の和です。干渉項の振幅は、2 つの振幅の積の 2 倍に偏光方向の角度差の余弦を掛けた値です。",
      why:"直交する偏光成分どうしでは明暗の干渉が生じません。両スリットの偏光が直交するとき、スクリーンの前に 45° 傾けた偏光板を置くと縞はどう変わりますか。",
      axes:[{label:"B の振幅",choices:range(1,6),start:1},{label:"偏光方向の角度差（°）",choices:angles,start:2}],
      gesture:"左下で B の波形の高さを変え、中央の偏光の矢印を右上の 0° から 90° の間で回します。照射後に縞と強度曲線を確認します。",
      action:"明暗差を記録",
      aim(x,y,_,g){
        if(g.x<160)return g.y<97?null:[0,pick(Math.abs(y-143)/7-1,6)];
        if(g.x>290)return null;
        const a=clamp(Math.atan2(105-y,x-218)*180/pi,0,90);
        return [1,angles.reduce((j,d,i)=>Math.abs(d-a)<Math.abs(angles[j]-a)?i:j,0)];
      },
      judge([g,d]){
        const [a,b]=levels(g,d),ok=Math.abs(a-bright)+Math.abs(b-dark)<1e-7;
        return [ok,"最大 "+F(a)+"、最小 "+F(+b.toFixed(4))+"。"+(ok?"平均の明るさと明暗差が合いました。":Math.abs(a+b-bright-dark)>1e-8?"まず B の振幅で最大と最小の平均を調整してください。":a-b>bright-dark?"平均は合いました。偏光の角度差を大きくすると明暗差は小さくなります。":"平均は合いました。両方に共通の偏光成分を増やしてください。")];
      },
      motion:{ms:3200,labels:["同位相の位置から測る","スクリーン上の強度を追う","極大と極小を比較"]},
      draw({L,C,R,A,P,W,blue,gold,mint,bg,steel,dim,ink},[g,d],tested,replay=1){
        for(const [i,r] of [2,g].entries()){
          const y=55+i*88,c=i?gold:blue;
          W(28,y,i?"B":"A",c,17);
          P(line(48,t=>[48+104*t,y-7*r*Math.sin(4*pi*t+(i&&tested?8*pi*replay:0))]),c,2.4);
          if(i&&!tested)C(113,y-7*g,6,c,ink);
        }
        C(218,105,48,bg,steel,4);
        L(175,105,261,105,blue,3);
        const x=44*Math.cos(rad(d)),y=44*Math.sin(rad(d));
        A(218-x,105+y,218+x,105-y,gold,3);C(218+x,105-y,5,gold);
        W(218,177,d+"°",gold,17);
        R(300,19,151,164,bg,steel);
        if(tested){
          const value=t=>4+g*g+4*g*Math.cos(rad(d))*Math.cos(8*pi*t);
          for(let j=0;j<80*replay;j++)R(307,25+1.89*j,48,1.98,"rgba(115,236,203,"+Math.sqrt(value((j+.5)/80)/64)+")","none",0);
          P(line(128,t=>[369+value(t*replay)*1.15,25+151*t*replay]),mint,2.3);
          const h=25+151*replay;
          L(304,h,446,h,dim,1.5,true);C(369+value(replay)*1.15,h,4,mint,bg);
        }
      }
    };
  });


  kit.field("shadow-pinhole","本影と半影の境界を合わせる",v=>{
    const [inner,outer]=[[3,9],[4,16],[8,16]][v],X=b=>174+6.5*b;
    const size=(d,b)=>[4+(4-d)*b/20,4+(4+d)*b/20];
    return {
      prompt:"円形光源の前方 20 cm に直径 4 cm の不透明な円板があります。3 面は平行で同軸です。光源の直径と円板からスクリーンまでの距離を調整してください。目標は本影の直径 "+inner+" cm、半影を含む外径 "+outer+" cm。",
      hint:"光源の上下端から円板の同じ側と反対側の端を通る光を考えます。2 組の直線を延長し、相似な三角形を使って影の直径の和と差を比べます。",
      why:"本影がスクリーン距離とともに広がるか、変わらないか、縮むかは光源と円板の大小で決まります。光源を点に縮めると、両方の直径はどうなりますか。",
      axes:[{label:"光源の直径（cm）",choices:range(2,10,2),start:3},{label:"円板から画面まで（cm）",choices:range(5,40),start:10,rail:true}],
      gesture:"白い輪で境界の中間を動かすと、円板からスクリーンまでの距離が変わります。金の光源を上下に引いて二つの境界が逆に動く様子を見よう。スクリーンを左右にも動かせます。",
      action:"影の境界を見る",
      aim(x,y,_,g){
        const [d,b]=g.values;
        if(g.x<102&&Math.abs(g.y-100)<=44)return [0,pick(Math.abs(y-100)/5-1,5)];
        // Mean of the two edge rays = projection of the source centre.
        // This remains a ray construction even beyond the umbra's tip.
        const side=g.y<100?-1:1;
        if(Math.hypot(g.x-X(b)-18,g.y-100-side*(10+.5*b))<15){
          return [1,pick(b-5+side*(y-g.y)/5,36)];
        }
        if(g.x<153||g.y<12||g.y>191)return null;
        return [1,pick((x-174)/6.5-5,36)];
      },
      judge([d,b]){
        const [u,w]=size(d,b),ok=Math.abs(u-inner)+Math.abs(w-outer)<1e-8;
        return [ok,"本影 "+F(Math.max(0,u))+" cm、外径 "+F(w)+" cm。"+(ok?"2 つの境界が合いました。":u<=0?"本影が消えています。光源を小さくするかスクリーンを近づけてください。":Math.abs(u+w-inner-outer)>1e-8?"まずスクリーン距離を調整します。光源の大きさは両方の直径の平均に影響しません。":"スクリーン距離は合っています。光源の大きさで半影の幅を合わせてください。")];
      },
      motion:{ms:2900,labels:["光源の両端から作図","遮光板の縁を確認","本影と半影を比較"]},
      draw({L,R,P,W,C,blue,gold,dim,ink,bg,mint,steel},[d,b],tested,replay=1){
        const x=X(b),[u,w]=size(d,b);
        L(28,100,455,100,steel,1.6,true);
        R(x-6,13,12,174,ink);R(39,100-2.5*d,10,5*d,gold);
        for(const j of [-1,1]){
          C(44,100+2.5*d*j,5,gold,bg);
          if(tested){
            const sign=2.5*j,first=Math.min(2*replay,1),last=Math.max(0,2*replay-1);
            for(const s of [-1,1]){
              const c=s>0?blue:gold,start=100+sign*d,edge=100+sign*4*s;
              L(44,start,44+130*first,start+first*(edge-start),c,2);
              if(last>0){
                const tip=100+sign*(s>0?u:-w);
                L(174,edge,174+last*(x-174),edge+last*(tip-edge),c,2);
              }
            }
          }
        }
        if(tested&&replay===1){
          R(x-6,100-2.5*w,12,5*w,dim,"none",0);
          if(u>0)R(x-6,100-2.5*u,12,5*u,bg,"none",0);
        }
        for(const s of [-1,1]){
          const mid=100+s*(10+.5*b);
          L(44,100,174,100+10*s,dim,1.25,true);
          L(174,100+10*s,x,mid,dim,1.25,true);
          L(x+5,mid,x+18,mid,ink,1.6);
          C(x+18,mid,5.5,bg,ink,1.8);
          if(tested&&replay===1){
            for(const n of [u,w])C(x,100+s*2.5*n,3.5,n===u?blue:gold,bg);
          }
        }
        R(169,90,10,20,steel,ink);
        W(106,41,d+" cm",gold,17);W(108,165,20+" cm",dim,17);
        W(174,165,b+" cm",ink,17);
      }
    };
  });


  kit.field("lens-combination","偏心レンズで光軸を動かす",v=>{
    const [a,b]=[[2,2],[1,3],[-1.5,-3.5]][v],Y=y=>100-y*3.6;
    const path=(c,d)=>[0,c/2,1.5*c-d,2.5*c-2*d];
    return {
      prompt:"高さ 0 の細い水平光線が焦点距離 +20、−10 cm のレンズを通ります。間隔は 10 cm です。両中心を上下に動かし、2 枚目の後方 10、20 cm での高さを順に "+a+"、"+b+" mm にしてください。上を正とします。",
      hint:"近軸近似では出射光の傾きは、入射光の傾きから（光線の高さ−レンズ中心の高さ）を焦点距離で割った値を引いたものです。2 つの目標を逆にたどり、2 枚目での高さを求めます。",
      why:"レンズ中心をずらすと光の向きが変わります。両中心を同時に同じ距離ずらすと、出射光の傾きと光路の位置はそれぞれどうなりますか。",
      axes:[{label:"凸レンズの中心（mm）",choices:range(-5,5),start:5,rail:true},{label:"凹レンズの中心（mm）",choices:range(-5,5),start:6,rail:true}],
      gesture:"左の偏心カムの丸いつまみをつかんで回します。青は凸レンズ、金色は凹レンズです。白い連結棒を上下すると両方の高さが変わります。照射後、白い二つの輪で光の高さを確認します。縦方向は拡大表示です。",
      action:"光軸を追う",
      aim(x,y,_,g){
        const [c,d]=g.values;
        if(g.first){
          const i=+(g.y>=100),cy=i?148:52;
          if(Math.abs(g.x-124)<=20&&Math.abs(g.y-(100-4.5*(c+d)))<=24)g.joint=true;
          else if(g.x>=29&&g.x<=105&&Math.abs(Math.hypot(x-55,cy-y)-42)<=18){
            g.cam=i;g.phase=Math.asin(g.values[i]/5);g.last=Math.atan2(cy-y,x-55);
            // A grip close to the pin follows the pointer angle directly.
            // Elsewhere on the rim use relative rotation without a jump.
            g.pin=Math.abs(g.last-g.phase)<.14;
          }
        }
        if(g.joint){
          const dz=clamp(Math.round((g.y-y)/9),-5-Math.min(c,d),5-Math.max(c,d));
          return [[0,c+5+dz],[1,d+5+dz]];
        }
        if(g.cam==null)return null;
        const dy=(g.cam?148:52)-y,dx=x-55,a=Math.atan2(dy,dx);
        if(g.pin){
          if(Math.hypot(x-g.x,y-g.y)<4)return [g.cam,g.values[g.cam]+5];
          g.last=g.phase;g.pin=false;
        }
        if(Math.hypot(dx,dy)<9)g.last=null;
        else{
          if(g.last!=null){
            const delta=Math.atan2(Math.sin(a-g.last),Math.cos(a-g.last));
            if(Math.abs(delta)<.92*pi)g.phase=clamp(g.phase+delta,-pi/2,pi/2);
          }
          g.last=a;
        }
        return [g.cam,pick(5+5*Math.sin(g.phase),11)];
      },
      judge([c,d]){
        const [,h,u,w]=path(c,d),ok=Math.abs(u-a)+Math.abs(w-b)<1e-8;
        return [ok,"2 点の光線の高さ "+u+"、"+w+" mm。"+(ok?"位置と傾きが両方合いました。":Math.abs(h-2*a+b)>1e-7?"白い輪を結ぶ線を左に延ばし、先に凸レンズで 2 枚目での高さを合わせてください。":"2 枚目での高さは合っています。凹レンズだけを調整して向きを変えてください。")];
      },
      motion:{ms:2900,mid:0.42295081967213116,labels:["水平な光を入射","第 2 レンズで再び屈折","二地点の高さを確認"]},
      draw({L,C,R,P,W,blue,gold,mint,dim,steel,ink,bg},[c,d],tested,replay=1){
        const [z,m,u,w]=path(c,d),at=x=>178+x*88;
        L(121,100,459,100,dim,1.5,true);
        // 凸輪偏心量的鉛直投影決定升降量，刻度並非等角分布。
        for(let i=0;i<2;i++){
          const h=i?d:c,cy=i?148:52,color=i?gold:blue;
          const tip=(n,r=42)=>[55+r*Math.sqrt(1-(n/5)**2),cy-r*n/5];
          C(55,cy,47,"#142a43",steel,2);
          L(55,cy-42,55,cy+42,dim,1.5,true);
          for(let n=-5;n<=5;n++)L(...tip(n,35),...tip(n,45),n?dim:ink,1.7);
          L(55,cy,...tip(h),color,4);
          C(55,cy,5,dim,bg);C(...tip(h),7,color,ink);
          L(14,cy,31,cy,color,3);
          if(!i)L(22,cy-8,22,cy+8,color,3);
        }
        const joint=100-4.5*(c+d);
        L(124,22,266,22,steel,3);L(124,22,124,161,steel,3);
        L(178,22,178,36,steel,3);L(266,22,266,36,steel,3);
        R(114,joint-12,20,24,ink,bg);
        for(const i of [-1,0,1])L(119,joint+i*4,129,joint+i*4,steel,1.8);
        [c,d].forEach((h,i)=>{
          const x=at(i),y=Y(h),color=i?gold:blue;
          L(x,36,x,163,steel,5);
          const side=(t,s)=>[x+s*(i?5+t*t*8:13-11*t*t),y+t*37];
          P([...line(16,t=>side(2*t-1,-1)),...line(16,t=>side(1-2*t,1))],color,2,color+"25",true);
          C(x,y,5,color);W(x,176,h+" mm",color,17);
        });
        const front=tested?137+305*replay:178;
        L(137,100,Math.min(front,178),100,mint,3);
        for(const [i,t] of [a,b].entries()){
          const x=at(i+2);L(x,16,x,184,steel,2);C(x,Y(t),8,"none",ink,2.4);
        }
        if(tested){
          const ys=[z,m,u,w];
          for(let i=1;i<=3;i++){
            if(front<at(i-1))break;
            const h=ys[i-1],part=clamp((front-at(i-1))/88,0,1);
            L(at(i-1),Y(h),Math.min(at(i),front),Y(h+part*(ys[i]-h)),mint,2.8);
            if(part===1)C(at(i),Y(ys[i]),4,mint,bg);
          }
        }
      }
    };
  });

})(window.ProbeLab);
