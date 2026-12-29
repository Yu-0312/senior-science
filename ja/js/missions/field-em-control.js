/* Independent C-series transfer problems for electricity, magnetism and modern physics. */
(function (kit) {
  "use strict";
  const {format:fmt}=kit;
  const series=(start,last,step=1)=>Array.from({length:Math.round((last-start)/step)+1},
    (_,i)=>Number((start+i*step).toPrecision(10)));
  const clip=(x,a,b)=>Math.max(a,Math.min(b,x));
  const pick=(x,count)=>clip(Math.round(x),0,count-1);
  const sign=x=>(x>0?"+":"")+fmt(x);
  const pi=Math.PI;
  const dots=(n,f)=>Array.from({length:n+1},(_,i)=>f(i/n));

  kit.field("e-deflection","速さの違う2本の電子線を合わせる",v=>{
    const voltages=v===1?[600,300]:[200,400];
    function flight([V,D]){
      // Coordinates along the beam are in cm, vertical displacements in mm.
      const y=(i,x)=>(i?4:-4)+10*V/voltages[i]*(x<4?x*x/8:x-2);
      const h=voltages.map((_,i)=>y(i,D+4));
      return {y,h,separation:h[0]-h[1]};
    }
    return {
      prompt:"電子を −4、+4 mm から水平に入射します。加速電圧は順に "+voltages.join("、")+" V、極板の長さは 4 cm、間隔は 2 cm です。"+
        ["2本をスクリーン上で重ねます。電位差は 20 V 以下、極板の出口からスクリーンまでは 15 cm 以内です。",
        "2本をスクリーン上で重ねます。電位差は 40 V 以下、出口からスクリーンまでは 12 cm 以内です。",
        "上下が入れ替わって間隔が 8 mm になるようにします。出口からスクリーンまでは 15 cm 以上です。"][v],
      hint:"上の板の電位が下より V 高いと電子は上向きに力を受けます。加速電圧 U、出口からの距離 D cm で、上昇量は 10V(D+2)/U mm です。入れ替えるには遅い方がどれだけ余分に動く必要がありますか？",
      why:"同じ電場では遅い電子ほど大きく曲がります。両方の加速電圧を2倍にしたとき、元の光点を保つにはスクリーンをどう動かしますか？",
      axes:[{label:"上板−下板（V）",choices:series(-48,48,4),rail:true,start:12},
        {label:"出口からの距離 D（cm）",choices:series(4,20,2),rail:true,start:2}],
      motion:{ms:2850,labels:["2 束が同時に入射","速い方が先に通過","スクリーン上の間隔を測る"]},
      gesture:"左の極板を上下になぞって電圧を変え、スクリーンを左右に動かします。短い矢印は電子に働く力で、青は下、金色は上から出ます。",
      action:"2本を投影",
      aim(x,y,s,g){
        if(g.first)g.plate=x<126;
        if(g.plate)return [0,pick((100-y)/7+12,25)];
        return [1,pick((x-88)/33-2,9)];
      },
      judge(s){
        const {h,separation}=flight(s),volts=Math.abs(s[0]),d=s[1],goal=v===2?8:0;
        const ok=Math.abs(separation-goal)<1e-7&&[volts<=20&&d<=15,volts<=40&&d<=12,d>=15][v];
        return [ok,"青と金の高さ "+h.map(a=>a.toFixed(2)).join("、")+" mm。"+
          (ok?"指定の距離で2本の位置関係が一致しました。":Math.abs(separation-goal)<1e-7?
          "位置関係は正解です。V(D+2) を一定に保ち、制約を満たします。":separation< -8?
          "2本が離れています。まず上下の極性を入れ替えます。":separation<goal?
          "遅い方をもっと曲げます。電位差を上げるか、出口からの距離を伸ばします。":"遅い方が行き過ぎました。電位差を下げるか、スクリーンを近づけます。")];
      },
      draw({P,C,L,W,R,A,mint,ink,dim,steel,bg,red,blue,gold},s,tested,progress=1){
        const [V,D]=s,{y,separation}=flight(s),end=88+16.5*D;
        const u=V>0?red:V<0?blue:dim,w=V>0?blue:V<0?red:dim;
        L(16,100,454,100,steel,1.5,true);
        R(22,76,66,7,u,"none",3);R(22,117,66,7,w,"none",3);
        W(55,40,sign(V)+" V",u,17);
        W(55,160,D+" cm",ink,17);
        if(tested&&progress===1){
          const gap=Math.abs(separation)<1e-9?0:separation;
          W(79,185,"Δy "+gap.toFixed(2)+" mm",gap===0?mint:gap>0?blue:gold,17);
        }
        for(const x of [31,54,77])if(V)A(x,100+7*Math.sign(V),x,100-7*Math.sign(V),mint,1.8);
        R(end-3,5,6,190,dim,"none",2);
        for(let j=-5;j<=5;j++)L(end-5,100+16.5*j,end+7,100+16.5*j,ink,1.3);
        [blue,gold].forEach((c,i)=>{
          const point=x=>[22+16.5*x,100-1.65*y(i,x)];
          const reach=D+4;
          const distance=tested?Math.min(reach,reach*progress*Math.sqrt(voltages[i]/Math.min(...voltages))):4;
          P(dots(18,t=>point(Math.min(4,distance)*t)),c,3);C(...point(0),4,c);
          if(tested){
            if(distance>4)L(...point(4),...point(distance),c,2.5);
            C(...point(distance),i?3:5,c,bg,1);
          }
        });
      }
    };
  });

  kit.field("circuit-sandbox","2個の切替スイッチを配線",v=>{
    const target=["0110","0011","0111"][v],pins=["00","01","10","11"];
    function lamps(s){
      return pins.map((p,i)=>{
        // The middle link in the alternate three-link route must conduct backwards.
        return !!(s[i]||(s[i^1]&&s[i^3]===1&&s[i^2]));
      });
    }
    const points=[[130,32],[130,80],[206,72],[130,168]];
    return {
      prompt:"正極を A0 または A1、電球を B0 または B1 につなぎます。交差部は絶縁され、理想ダイオードは A→B のみ通します。"+
        ["両スイッチの番号が違うときだけ点灯させます。","B に関係なく A が1で点灯、0で消灯させます。",
        "A0 と B0 を同時に選んだときだけ消灯させます。"][v],
      hint:"直接の配線を試し、他の接点を回る電流も追います。スイッチで選んでいない接点でも2本の線をつなげます。",
      why:"線を増やすと迂回路も増えます。双方向の導線だけでは4状態のうち3状態だけを点灯できないのはなぜですか？",
      axes:pins.map(p=>({label:"A"+p[0]+"—B"+p[1],choices:[[0,"開放"],[1,"導線"],[2,"ダイオード"]]})),
      motion:{ms:3750,labels:["A0 と B0 を選ぶ","A1 に替えて残りを調べる","4 状態を照合"]},
      gesture:"4本の経路の丸ボタンで素子を切り替えます。右の白丸が目標、テスト後の金色のランプが実際の点灯です。",
      action:"4状態を測定",
      aim(x,y,s,g){
        if(!g.first||x>306)return null;
        const d=points.map(([u,w])=>Math.hypot(x-u,y-w)),k=d.indexOf(Math.min(...d));
        if(d[k]>40)return null;
        return [k,(s[k]+1)%3];
      },
      judge(s){
        const bits=lamps(s).map(Number).join(""),extra=Array.from(bits).some((b,i)=>b==="1"&&target[i]==="0");
        return [bits===target,"00 → 11："+bits+"。"+
          (bits===target?"4状態が一致しました。":extra?
          "余分な点灯があります。直接の経路と3本を回る経路を調べます。中央の1本は B から A へ戻ります。":"点灯すべき状態で断線しています。その状態の A から B へたどります。")];
      },
      draw({L,C,W,A,P,R,dim,steel,mint,gold,ink,bg,blue},s,tested,progress=1){
        const bits=lamps(s),stage=4*progress,index=Math.min(3,Math.floor(stage));
        [0,1,2,3].forEach(j=>{
          const a=j<2?32:168,b=j%2?168:32,c=s[j]?s[j]===1?mint:blue:steel;
          L(54,a,268,b,c,s[j]?3:1.5,!s[j]);
        });
        if(tested&&bits[index]){
          // Highlight one valid path. A three-link detour must conduct from B back to A in the middle.
          const a=index<2?32:168,b=index%2?168:32;
          const path=s[index]?[[54,a],[268,b]]:[[54,a],[268,200-b],[54,200-a],[268,b]];
          for(let j=0;j<path.length-1;j++){
            const [x0,y0]=path[j],[x1,y1]=path[j+1],h=clip((stage-index)*(path.length-1)-j,0,1);
            if(h>0)L(x0,y0,x0+(x1-x0)*h,y0+(y1-y0)*h,gold,4);
          }
        }
        C(161,100,6,bg);L(154,95.55,168,104.45,s[1]===1?mint:s[1]===2?blue:steel,s[1]?3:1.5,!s[1]);
        points.forEach(([x,y],j)=>{
          const c=s[j]===1?mint:s[j]===2?blue:dim;
          C(x,y,17,bg,c,2);
          if(s[j]===2){
            P([[x-8,y-9],[x+7,y],[x-8,y+9]],c,2,c,true);L(x+7,y-9,x+7,y+9,c,2);
          }else if(s[j])L(x-10,y,x+10,y,c,4);
          else{C(x-8,y,3,c);C(x+8,y,3,c);L(x-8,y,x+5,y-9,c,2);}
        });
        [32,168].forEach((y,j)=>{
          C(54,y,6,gold);C(268,y,6,gold);
          W(24,y,"A"+j,ink,17);W(295,y,"B"+j,ink,17);
        });
        if(tested){
          C(54,index<2?32:168,11,"none",gold,2);C(268,index%2?168:32,11,"none",gold,2);
        }
        R(323,10,145,180,bg,steel,8);
        pins.forEach((p,k)=>{
          const y=34+44*k;
          W(351,y,p,ink,18);
          if(target[k]==="1")C(399,y,9,bg,ink,2);
          else L(391,y,407,y,dim,2);
          if(tested&&index===k)R(329,y-19,133,38,"none",gold,5);
          if(tested&&stage>=k+1)C(442,y,9,bits[k]?gold:steel);
          else W(442,y,"?",dim,17);
        });
      }
    };
  });

  kit.field("diode-rectifier","整流パルスの導通区間を決める",v=>{
    function conduct([n,E,R]){
      const threshold=E+.5*n,alpha=Math.asin(threshold/10),span=pi-2*alpha;
      return {threshold,duty:n*span*50/pi,peak:1000*(10-threshold)/R,
        mean:500*n*(20*Math.cos(alpha)-threshold*span)/(pi*R)};
    }
    return {
      prompt:"波高 10 V の正弦波です。半波では1個、ブリッジでは2個のダイオードを通り、各 0.5 V 低下します。逆向きの電圧 E と R が直列です。"+
        ["導通率 66〜67%、ピーク 250 mA にします。","導通率 31〜32%、ピーク 112.5 mA にします。",
        "平均 72 ± 1 mA、ピーク 150 mA 以下にします。"][v],
      hint:"しきい値を超えた分の電圧を R で割ります。1周期中の導通区間の数と幅を比較します。電流曲線下の面積を周期で割ると平均電流です。",
      why:"E を上げるとピークが下がり、導通時間も短くなります。R だけを2倍にすると導通時間も半分になりますか？",
      axes:[{label:"整流",choices:[[1,"半波"],[2,"ブリッジ"]]},
        {label:"E (V)",choices:series(0,6),rail:true},{label:"R (Ω)",choices:[10,20,40,80]}],
      motion:{ms:3150,labels:["ゼロ交差から出発","正の半周期の導通時間","1 周期の導通率を比較"]},
      gesture:"破線を上下に動かして E を調整し、右上で整流方式、右下で R を変えます。灰色は整流前の電圧、緑はしきい値を超えた分です。百分率は 1 周期のうち導通した時間の累計です。",
      action:"パルス測定",
      aim(x,y,[n,e,R],g){
        if(g.first)g.k=x<322?1:y<94?0:2;
        if(g.k===1)return [1,pick((103-y)/8-n*.5,7)];
        return g.first?(g.k?[2,(Math.log2(R/10)+1)%4]:[0,2-n]):null;
      },
      judge(s){
        const {duty,peak,mean}=conduct(s);
        const span=v===0?duty>=66&&duty<=67:duty>=31&&duty<=32;
        const ok=v===2?Math.abs(mean-72)<=1&&peak<=150:span&&peak===[250,112.5][v];
        return [ok,"導通率 "+duty.toFixed(2)+"% · Iₘₐₓ = "+peak+" mA · Ī = "+mean.toFixed(2)+" mA。"+
          (ok?"導通時間と電流が両方とも一致しました。":v===2?peak>150?"ピークが大きすぎます。抵抗またはしきい値を上げます。":
          "ピークは範囲内です。もう半周期も電流に寄与しているか確認します。":span?"幅は合っています。抵抗だけを変えてピークを調整します。":
          "各周期の導通区間の数と幅を比較して、導通率を先に合わせます。")];
      },
      draw({P,L,C,R,W,steel,dim,mint,ink,gold,blue,bg},s,tested,progress=1){
        const [n,E,ohm]=s,{threshold,duty,peak}=conduct(s),Y=u=>103-8*u;
        L(14,103,310,103,steel,2);L(162,14,162,190,steel,1,true);
        P(dots(96,t=>[14+296*t,Y(10*Math.sin(2*pi*t))]),dim,2);
        const alpha=Math.asin(threshold/10)/pi;
        let active=0;
        for(let j=0;j<n;j++){
          const stop=tested?clip(progress*2-j,0,1):1;
          active+=Math.max(0,Math.min(1-alpha,stop)-alpha);
          const upper=dots(48,t=>[14+148*(j+t*stop),Y(Math.max(threshold,10*Math.sin(pi*t*stop)))]);
          upper.push([14+148*(j+stop),Y(threshold)]);
          P(upper,mint,2,"#18534c",true);
        }
        L(14,Y(threshold),310,Y(threshold),gold,2,true);
        C(162,Y(threshold),7,gold,bg,1);
        R(325,12,144,72,bg,blue,8);
        W(397,34,n===1?"½":"∣∿∣",blue,22);W(397,64,n+" × 0.5 V",ink,17);
        R(325,95,144,43,bg,gold,8);W(397,116,ohm+" Ω",gold,19);
        if(tested){
          const x=14+296*progress,V=10*Math.sin(2*pi*progress);
          const I=1000*Math.max(0,(n===2?Math.abs(V):V)-threshold)/ohm;
          L(x,17,x,188,ink,1.5,true);C(x,Y(V),5,ink,bg,1);
          if(I>0)C(x,Y(Math.abs(V)),5,mint,bg,1);
          W(397,154,(progress===1?"max "+peak:Math.round(I*10)/10)+" mA",ink,17);
        }
        W(397,tested?181:167,tested?(progress===1?duty:50*active).toFixed(1)+"%":"?",mint,19);
      }
    };
  });

  kit.field("oscilloscope","3つの光点からリサージュ図形を復元",v=>{
    const goal=[[.5,.87,-.5],[.5,-.97,.87],[-1,1,-1]][v],start=[1,-1,0][v];
    const y=([n,phi],t)=>Math.sin(n*t+phi*pi/180);
    const marks=s=>[0,pi/4,pi/2].map(t=>y(s,t));
    return {
      prompt:"XY 表示で x=sin t、y=sin(nt+φ) です。t=0°、45°、90° で y="+goal.join("、")+
        "（±0.01）です。始点は"+["上向き","下向き","谷底"][v]+"です。信号を復元します。",
      hint:"始点の高さは sin φ です。同じ始点でも進む向きが違うので、傾きを見てから n を探します。右の横幅は X の1周期です。",
      why:"いくつかの標本点が同じでも波形は異なる場合があります。位置3点だけで向きがわからないと、どの2組の設定で写真が同じになりますか？",
      axes:[{label:"周波数比 n",choices:series(1,5)},{label:"位相 φ（°）",choices:series(0,330,30),rail:true}],
      motion:{ms:3800,mid:0.125,labels:["始点と向きを確認","45° の点を照合","全軌跡を合成"]},
      gesture:"右の波形を上下に動かして周波数、左右に動かして位相を変えます。左の白丸は光点、金色の矢印は始点での向きです。",
      action:"閃光で標本化",
      aim(x,y,s,g){
        if(g.first&&x<218)return null;
        if(g.first)g.scope=true;
        if(!g.scope)return null;
        const [n,phi]=g.values;
        return [[0,pick(n-1+(g.y-y)/26,5)],[1,((phi/30+Math.round((g.x-x)/15))%12+12)%12]];
      },
      judge(s){
        const shots=marks(s),c=Math.cos(s[1]*pi/180),dir=Math.abs(c)<1e-8?0:Math.sign(c);
        const ok=dir===start&&shots.every((m,i)=>Math.abs(m-goal[i])<=.01);
        return [ok,"y = "+shots.map(t=>Math.round(t*100)/100).join("、")+"。"+
          (ok?"3点と始点の向きが一致しました。":Math.abs(shots[0]-goal[0])>.01?
          "始点の高さが違います。時間方向に波形を動かします。":dir!==start?
          "高さは合っていますが向きが違います。同じ高さになるもう1つの位相を試します。":"始点は正しいです。次の光点までに Y が何周分進んだかを調べます。")];
      },
      draw({L,P,C,A,W,R,dim,steel,ink,mint,gold,blue,bg},s,tested,progress=1){
        const point=t=>[107+78*Math.sin(t),100-78*y(s,t)];
        for(let k=-2;k<=2;k++){
          L(107+39*k,22,107+39*k,178,k?steel:dim,1);L(29,100+39*k,185,100+39*k,k?steel:dim,1);
        }
        P(dots(180,f=>point(2*pi*f*(tested?progress:1))),mint,2);
        goal.forEach((m,i)=>{
          const x=107+78*Math.sin(i*pi/4);
          C(x,100-78*m,7,"none",ink,2);
          if(tested&&8*progress>=i)C(...point(i*pi/4),5,blue,bg,1);
        });
        const [u,z]=point(0),slope=s[0]*Math.cos(s[1]*pi/180),d=18/Math.hypot(1,slope);
        A(u,z,u+d,z-slope*d,gold,3);
        W(346,21,"Y · n = "+s[0],blue,18);
        R(232,44,225,100,bg,steel,6);
        L(237,94,452,94,dim,1.5);
        for(let j=0;j<3;j++)L(237+j*215/8,47,237+j*215/8,141,steel,1,true);
        P(dots(165,t=>[237+215*t,94-42*y(s,2*pi*t)]),blue,2.5);
        if(tested){
          const x=237+215*progress,a=2*pi*progress;
          L(x,47,x,141,ink,1.5);C(x,94-42*y(s,a),5,mint,bg,1);
          C(...point(a),6,gold,bg,1.5);
        }
        W(345,173,"φ = "+s[1]+"°",gold,18);
      }
    };
  });

  kit.field("household-circuit","待機時と運転時の無効電力を補償",v=>{
    const bank=[100,200,300,500],loads=[[200,800],[300,1000],[440,860]][v];
    function phases(s){
      return loads.map((q,k)=>{
        const Q=s.reduce((left,n,i)=>left-(n===1||n===2&&k?bank[i]:0),q);
        return {Q,I:Math.hypot(k?900:400,Q)/100};
      });
    }
    return {
      prompt:"100 V 正弦波のモデルで、待機時と運転時の有効電力は 400、900 W、無効電力は "+loads.join("、")+
        " var。"+["補償後の電流をそれぞれ 4.05、9.03 A 以下にします。","両状態で電流と電圧の位相を一致させます。",
        "待機時は進みなし、運転時は遅れなしとし、残る無効電力の絶対値を各 50 var 以下にします。"][v],
      hint:"電流は √(P²+Q²)/100 です。各素子は表示分だけ無効電力 Q を減らします。常時は両状態、連動は運転時だけ働きます。Q が負なら電流が進みます。",
      why:"電流が小さくなると線路の発熱を抑えられます。線路損失を無視し、負荷の有効電力量だけで課金する場合、料金は変わりますか？",
      axes:bank.map(n=>({label:n+" var",choices:[[0,"未使用"],[1,"常時"],[2,"連動"]]})),
      motion:{ms:3400,labels:["補償前の電流を測る","待機時の補償を合計","運転に連動して切替"]},
      gesture:"4個の補償素子を未使用、常時、連動の行へ動かします。右の上段は待機時、下段は運転時です。",
      action:"2状態を試験",
      aim(x,y,s,g){
        if(g.first){
          if(x<59||x>344||y>185)return null;
          g.k=pick((x-93)/70,4);
        }
        return g.k==null?null:[g.k,pick((y-43)/57,3)];
      },
      judge(s){
        const [a,b]=phases(s),ok=[a.I<=4.05&&b.I<=9.03,!a.Q&&!b.Q,
          a.Q>=0&&a.Q<=50&&b.Q<=0&&b.Q>=-50][v];
        return [ok,"I = "+a.I.toFixed(3)+" / "+b.I.toFixed(3)+" A · Q = "+a.Q+" / "+b.Q+" var。"+
          (ok?"両状態が条件を満たし、有効電力も一定です。":Math.abs(a.Q)>50?
          "常時接続の素子を先に調整します。待機時の無効電力は連動素子に依存しません。":"待機時は近い値です。常時接続の総量を保ち、連動素子の組合せを変えます。")];
      },
      draw({R,L,C,W,dim,steel,bg,ink,gold,mint,blue},s,tested,progress=1){
        const rows=["未使用","常時","連動"],colors=[dim,gold,mint],count=Math.floor(8*progress);
        const data=phases(s.map((m,i)=>i<(count<=4?count:Math.max(0,count-4))?m:0));
        const ready=phases(s);
        rows.forEach((label,j)=>{
          const y=43+57*j,c=colors[j];
          W(32,y,label,c,17);
          if(j)L(63,y,335,y,c,2);
          s.forEach((mode,k)=>{
            const x=93+70*k;
            if(mode!==j){C(x,y,5,bg,steel,2);return;}
            R(x-30,y-24,60,48,bg,c,6);
            if(tested&&mode&&((count<=4&&mode===1&&k<count)||(count>4&&k<count-4)))R(x-26,y-20,52,40,"none",ink,5);
            W(x,y-6,bank[k],ink,18);
            L(x-12,y+9,x+12,y+9,c,2);L(x-12,y+14,x+12,y+14,c,2);
          });
        });
        data.forEach((row,j)=>{
          const {I,Q}=count>4&&!j?ready[j]:row,seen=tested&&(!j||count>4);
          const y=53+94*j;
          R(346,y-38,124,76,bg,steel,8);
          W(408,y-15,seen?I.toFixed(2)+" A":"I ?",blue,18);
          W(408,y+15,seen?sign(Q)+" var":"Q ?",ink,17);
        });
      }
    };
  });

  kit.field("bode-low-pass","低域通過の位相差と伝送遅延を分ける",v=>{
    const f=v===1?2000:1000,target=[[-3.01,-135,-36.54],[-12.3,-165.96,-82.82],[-.26,-14.04,-93.58]][v];
    const gain=(u,c)=>-10*Math.log10(1+(u/c)**2);
    const phase=(u,[c,t])=>-Math.atan(u/c)*180/pi-.36*u*t;
    const wrap=a=>((a%360+540)%360)-180;
    const X=u=>24+68*Math.log2(u/250);
    return {
      prompt:"一次ローパスに純遅延を直列接続します。"+f+" Hz で "+target[0]+" dB、"+target[1]+"°。"+
        "250 Hz で位相は "+target[2]+"°。両方のパラメータを求めます。角度は一周単位で折り返し、許容差は各 ±0.02 です。",
      hint:"遅延で利得は変わりません。低域通過の利得は −10 log₁₀(1+(f/fc)²)、位相は −arctan(f/fc) です。遅延 1 ms ごとにさらに 0.36f 度を引きます。",
      why:"同じ周波数では一周分の違いを識別できません。低い周波数を使うと高周波の周回数がわかるのはなぜですか？",
      axes:[{label:"fc (Hz)",choices:[250,500,1000,2000,4000]},
        {label:"遅延（ms）",choices:series(0,1,.125),rail:true}],
      motion:{ms:3750,labels:["250 Hz から走査","高周波の利得と位相差","低周波に戻り周回数を判別"]},
      gesture:"左の金色の点で遮断周波数を、右の 250 Hz の針で遅延を変えます。針は右水平から時計回りに遅れ角を示します。再生時は周波数に沿って青い針が動きます。",
      action:"2 周波数で測定",
      aim(x,y,[c],g){
        if(g.first)g.part=x<318?0:1;
        if(!g.part)return [0,pick((x-24)/68,5)];
        const lag=Math.atan2(Math.max(0,y-89),x-396)*180/pi;
        return [1,pick((lag+phase(250,[c,0]))/11.25,9)];
      },
      judge(s){
        const m=[gain(f,s[0]),wrap(phase(f,s)),phase(250,s)];
        const bad=m.findIndex((n,k)=>Math.abs(n-target[k])>.02);
        return [bad<0,m[0].toFixed(2)+" dB · "+m[1].toFixed(2)+"° / "+m[2].toFixed(2)+"°。"+
          (bad<0?"利得と両周波数の位相が一致しました。":bad===0?"まず利得から遮断周波数を決めます。":bad===2?
          "高周波が合っても一周分ずれているかもしれません。250 Hz の位相を比較します。":"低周波の遅れ角からローパスの分を引くと、遅延の分が残ります。")];
      },
      draw({P,L,C,A,W,mint,ink,steel,bg,blue,gold,dim},s,tested,progress=1){
        const [c]=s,Y=g=>23-5*g,tip=(a,r)=>[396+r*Math.cos(a*pi/180),89-r*Math.sin(a*pi/180)];
        for(let j=0;j<5;j++){
          const x=24+68*j;
          L(x,21,x,149,steel,1);
          if(j%2===0)W(x,174,250*2**j,dim,17);
        }
        for(let j=0;j<5;j++)L(24,Y(-6*j),296,Y(-6*j),steel,1);
        P(dots(64,t=>[24+t*272,Y(gain(250*2**(4*t),c))]),mint,3);
        C(X(c),Y(gain(c,c)),7,gold,bg,1.5);
        L(X(f)-9,Y(target[0]),X(f)+9,Y(target[0]),ink,2);
        C(396,89,65,bg,steel,3);
        for(let k=0;k<12;k++)L(...tip(k*30,57),...tip(k*30,64),dim,1.5);
        P(dots(32,t=>tip(phase(250,[c,t]),61)),gold,3);
        const u=tested?250*(f/250)**(1-Math.abs(progress*2-1)):250;
        A(396,89,...tip(phase(u,s),54),blue,3);C(396,89,5,blue);
        if(tested){
          L(X(u),21,X(u),149,blue,2,true);
          C(X(u),Y(gain(u,c)),6,blue,bg,1);
          if(progress>=.5){
            C(X(f),Y(gain(f,c)),5,blue,bg,1);
            C(...tip(target[1],45),5,"none",mint,2);
          }
          C(...tip(target[2],54),7,"none",ink,2);
        }
        W(396,177,tested?wrap(phase(u,s)).toFixed(2)+"°":"250 Hz",blue,18);
      }
    };
  });

  kit.field("parallel-plate-capacitor","2 つの静電容量で変位計を校正",v=>{
    const step=v===2?1:0;
    function sensor([d,x]){
      const left=24/(d+x),right=24/(d-x);
      return {left,right,D:x/d,afterL:24/(d+x+step),afterR:d-x===step?null:24/(d-x-step)};
    }
    return {
      prompt:"外側の両極板は中心から各 d mm、中央板の右への変位は x mm です。各側の静電容量は 24 をすき間（mm）で割った値で、単位は pF です。"+
        ["(右−左)/合計=0.5、合計 ≥14 にします。","(右−左)/合計=−1/3、合計=9 にします。",
        "さらに右へ 1 mm 動かすと右の容量は 2 倍、左は ≤2.8 となり、板が接触しないようにします。"][v],
      hint:"左のすき間は d+x、右は d−x です。逆数を通分し、差を和で割ると何が消えますか？ 容量が 2 倍になるのはすき間が何倍のときですか？",
      why:"片側の容量は変位とともに曲線的に変わりますが、差を和で割ると変位の比を直接測れます。両側に同じ浮遊容量が加わっても正確に測れますか？",
      axes:[{label:"間隔の半分 d（mm）",choices:series(4,8),start:3},
        {label:"変位 x（mm）",choices:series(-3,3),rail:true,start:3}],
      motion:{ms:2750,labels:v===2?["中央板を中心に戻す","設定した変位を測る","さらに右へ 1 目盛り"]:["中央板を中心に置く","測定位置へ移動","両側のすき間と値を比較"]},
      gesture:"外板で左右対称に開閉し、金色の中央板で変位を調節します。下の 2 欄は左右の容量です。",
      action:"両側を測定",
      aim(x,y,[d,u],g){
        if(g.first)g.k=Math.abs(x-240-u*24)<=Math.abs(Math.abs(x-240)-d*24)?1:0;
        return g.k?[1,pick((x-240)/24+3,7)]:[0,pick(Math.abs(x-240)/24-4,5)];
      },
      judge(s){
        const {left,right,D,afterL,afterR}=sensor(s);
        if(afterR==null)return [false,"さらに右へ動かすと接触します。すき間がゼロになるとこのモデルは使えません。"];
        const ok=[D===.5&&left+right>=14,Math.abs(D+1/3)<1e-8&&left+right===9,
          afterR===2*right&&afterL<=2.8][v];
        return [ok,"C = "+fmt(left)+" / "+fmt(right)+(step?" → "+fmt(afterL)+" / "+fmt(afterR):
          " · D = "+fmt(D)+" · Σ = "+fmt(left+right))+" pF。"+
          (ok?"両側のすき間と静電容量の関係が一致しました。":step?
          "まず右のすき間が半分になるか調べ、次に右のすき間を保って左を調節します。":"まず両側の大小と比を見ます。比を保ってすき間を狭めると合計は大きくなります。")];
      },
      draw({C,L,A,R,W,P,ink,dim,steel,blue,gold,mint,bg},s,tested,progress=1){
        const [d,u]=s,{afterR}=sensor(s),x=240+24*u;
        const travel=tested?Math.min(1,progress*2):1,extra=tested&&afterR!=null?Math.max(0,progress*2-1)*step:0;
        const displacement=travel*u+extra,p=240+24*displacement,{left,right}=sensor([d,displacement]);
        R(24,17,432,113,bg,steel,7);
        for(let i=-8;i<=8;i++)L(240+i*24,18,240+i*24,129,i?steel:dim,1,i!==0);
        const moved=extra>0;
        for(const sign of [-1,1]){
          const q=240+24*sign*d,c=sign<0?blue:mint;
          R(q-5,25,10,96,c,"none",2);
          L(q+6*sign,73,sign<0?9:471,73,c,3);
          for(let j=0;j<5;j++)L(q-6*sign,39+17*j,p+7*sign,39+17*j,c,1,true);
        }
        if(moved)R(x-5,30,10,86,"none",dim,2);
        if(tested&&progress>.5){
          const h=progress*2-1;
          for(const i of [-1,1]){
            const q=240+i*24*d;
            L(q,109,q+h*(p-q),109,i<0?blue:mint,3);
          }
        }
        R(p-6,25,12,96,gold,"none",3);C(p,73,9,gold,bg,2);
        [left,right].forEach((q,k)=>{
          const x=130+220*k,c=k?mint:blue;
          R(x-91,144,182,43,bg,c,7);
          W(x,165,tested?fmt(q)+" pF":"?",c,19);
        });
      }
    };
  });

  kit.field("ac-generator","発電機の三相巻線を配置",v=>{
    const radians=a=>a*pi/180;
    const voltage=(a,t)=>6*Math.sin(radians(t-a));
    function sum(angles){
      const x=angles.reduce((a,d)=>a+Math.cos(radians(d)),0);
      const y=angles.reduce((a,d)=>a+Math.sin(radians(d)),0);
      const peak=6*Math.hypot(x,y);
      return peak<1e-9?0:peak;
    }
    return {
      prompt:"同じ回転数で A、B、C の最大値は各 6 V です。最初に A が負から正に変わります。"+
        ["三相の電圧の和を常に 0 とし、B が C より先に負から正に変わるようにします。",
        "電圧の和を常に 0 とします。正のピークが A の後に C、次に B の順で来るようにします。",
        "B と C だけを直列接続し、和を常に 0 にします。A が負から正に変わる瞬間の B を −6 V とします。"][v],
      hint:"巻線の位置が α なら電圧は 6 sin(θ−α) です。右から反時計回りに測る角度が大きいほど、負から正に変わる時刻は遅れます。一瞬だけ和がゼロなら十分ですか？",
      why:"合成電圧の最大値が同じでも相順は変わります。回転子を逆転すると各相の正のピークの順はどう変わりますか？",
      axes:["B (°)","C (°)"].map((label,j)=>({label,choices:series(30,330,30),rail:true,start:1+6*j})),
      motion:{ms:3300,labels:["回転子が A から出発","半周で位相差を見る","一周の和を確認"]},
      gesture:"左図で内側の B と外側の C をドラッグしてコイルを配置します。右図の白線は測る電圧の和、横軸は一周分の角度です。",
      action:"一周回転",
      aim(x,y,s,g){
        if(g.first&&x>216)return null;
        if(g.first)g.k=Math.hypot(x-106,y-100)<71?0:1;
        if(g.k==null)return null;
        const a=(Math.atan2(100-y,x-106)*6/pi+12)%12;
        return [g.k,pick(a-1,11)];
      },
      judge([b,c]){
        const peak=sum(v===2?[b,c]:[0,b,c]),eb=voltage(b,0);
        const ok=!peak&&[b<c,c<b,Math.abs(eb+6)<1e-8][v];
        return [ok,"Σ (peak) = "+fmt(peak)+" V · B(0°) = "+fmt(Math.round(eb*100)/100)+" V。"+
          (ok?"全周期で打ち消し合い、位相も合いました。":peak?"正負の半波の重なりを比較し、位相ベクトルが打ち消し合うようにします。":
          "和は合いました。B と C の対応するピークの順を確認します。")];
      },
      draw({L,C,W,P,blue,dim,gold,mint,steel,ink,bg},s,tested,progress=1){
        const cols=[mint,blue,gold],angles=[0,...s];
        const pt=(a,r)=>[106+r*Math.cos(radians(a)),100-r*Math.sin(radians(a))];
        C(106,100,84,bg,steel,2);
        C(106,100,55,"none",steel,2);
        for(let j=0;j<12;j++)L(...pt(j*30,40),...pt(j*30,89),steel,1,true);
        if(tested){
          L(106,100,...pt(360*progress,90),ink,2.5);C(...pt(360*progress,90),6,ink,bg,1);
        }
        angles.forEach((a,k)=>{
          const r=[27,55,84][k];
          C(...pt(a,r),13,cols[k],bg,1.5);W(...pt(a,r),"ABC"[k],bg,17);
        });
        for(let j=0;j<=4;j++)L(230+j*58,22,230+j*58,179,steel,1);
        L(225,100,468,100,dim,1.5);
        angles.forEach((a,k)=>P(dots(78,t=>[230+232*t,100-4.3*voltage(a,360*t)]),cols[k],2.5));
        if(tested){
          const x=230+232*progress;
          L(x,22,x,179,dim,1.5,true);
          angles.forEach((a,k)=>C(x,100-4.3*voltage(a,360*progress),4,cols[k],bg,1));
          const total=t=>[230+232*t,100-4.3*(v===2?s:angles).reduce((n,a)=>n+voltage(a,360*t),0)];
          P(dots(78,t=>total(progress*t)),ink,2);
          C(...total(progress),5,ink,bg,1);
        }
      }
    };
  });

  kit.field("rail-rods","手を離した 2 本の棒の速度",v=>{
    const [a,b]=[[1,1],[2,1],[1,2]][v],mu=a*b/(a+b),rest=v===2?.5:0;
    function slide([u,w],fraction=rest){
      const center=(a*u+b*w)/(a+b),delta=w-u;
      const left=center-b*delta*fraction/(a+b),right=center+a*delta*fraction/(a+b);
      return {left,right,gap:6+mu*delta*(1-fraction),heat:.5*mu*delta**2*(1-fraction**2)};
    }
    return {
      prompt:"棒の間隔は 6 m、左と右の質量は各 "+a+"、"+b+" kg です。摩擦と自己誘導はなく、B=1 T、レール間隔 1 m、全抵抗 1 Ω です。"+
        ["両方の終速度を右向き 1 m/s、最後の間隔を 8 m にします。","最後に両方とも止まり、発熱が 3 J で間隔が狭くなるようにします。","初速を異なる値にし、速度差が半分のときに左の棒が止まり、間隔が 7 m となるようにします。"][v],
      hint:"逆向きの磁力を受け、重心速度は一定です。質量の積を和で割った値を μ、初速度差を Δ=右−左 とすると、ここでは速度差が f 倍のとき間隔が μΔ(1−f) m 増えます。運動エネルギーの減少分が熱になります。",
      why:"抵抗で消費されるのは相対運動のエネルギーです。両方の初速に 1 m/s を加えると、最後の間隔や発熱は変わりますか？",
      axes:["左の棒の初速","右の棒の初速"].map(label=>({label:label+" (m/s)",choices:series(-3,3),rail:true,start:3})),
      motion:{ms:3300,labels:v===2?["2 本の棒を放す","速度差の減少を見る","速度差が半分に"]:["2 本の棒を放す","速度差が半分に","長時間後の極限を見る"]},
      gesture:"上の矢印で左の棒、下で右の棒を調節します。画面は重心とともに動きますが、矢印は地面に対する速度です。極限を示すときは後半の時間を圧縮します。",
      action:"手を離す",
      aim(x,y,s,g){
        if(g.first)g.k=y<100?0:1;
        const start=240+144*(g.k?a:-b)/(a+b);
        return [g.k,pick((x-start)/20+3,7)];
      },
      judge(s){
        const {left,right,gap,heat}=slide(s);
        const ok=[left===1&&gap===8,!left&&heat===3&&gap<6,!left&&gap===7&&s[0]!==s[1]][v];
        return [ok,"v = "+fmt(left)+" / "+fmt(right)+" m/s · d = "+fmt(gap)+" m · Q = "+fmt(heat)+" J。"+
          (ok?"速度、間隔、エネルギーの変化が一致しました。":v===1&&gap>=6?"左の棒がまず右の棒に近づき、両方とも減速する必要があります。":
          (v===1?heat!==3:gap!==(v===2?7:8))?"まず初速度の差を変え、間隔と相対運動のエネルギーを調節します。":"初速度差を保ち、両方の矢印に同じ速度を加減します。")];
      },
      draw({L,C,A,R,W,gold,blue,dim,ink,mint,steel,bg},s,tested,progress=1){
        // Exponential relative-speed decay. For the asymptotic cases compress
        // the infinite time interval into p/(1-p) half-lives.
        const f=rest?2**(-progress):progress<1?2**(-progress/(1-progress)):0;
        const {left,right,gap,heat}=slide(s,tested?f:1);
        const x=240-24*gap*b/(a+b),z=x+24*gap;
        for(const y of [73,127])L(19,y,461,y,dim,5);
        L(240,55,240,145,steel,1.5,true);
        [x,z].forEach((u,i)=>{
          const c=i?gold:blue,y=i?167:33,w=i?right:left;
          R(u-7,62,14,76,c,"none",4);
          L(u-60,y,u+60,y,steel,2);
          for(let j=-3;j<=3;j++)C(u+j*20,y,2.5,dim);
          L(u,y,u,i?138:62,c,2,true);
          A(u,y,u+20*w,y,c,4);C(u,y,5,c,bg,1);
        });
        if(tested){
          W(41,100,Number(gap.toFixed(2))+" m",mint,17);
          if(progress>0)W(440,100,Number(heat.toFixed(2))+" J",gold,17);
          if(progress>0&&progress<1)L(236,98,244,98,ink,2.5);
        }
        else W(44,100,"6 m",ink,18);
      }
    };
  });

  kit.field("electromagnet","3 回の通電で残留磁化を書き込む",v=>{
    const polarity=v===1?-1:1,level=[1,2,3,4];
    function rows(s){
      const domains=level.map(()=>-polarity);
      return s.map(I=>{
        level.forEach((h,k)=>{if(Math.abs(I)>=h)domains[k]=Math.sign(I);});
        return domains.slice();
      });
    }
    return {
      prompt:"等しい磁気モーメントをもつ 4 領域のしきい値は 1～4 A です。初めは全て"+(v===1?"右向き":"左向き")+
        "です。しきい値に達すると電流に従って向きが決まり、切っても保ちます。3 回のパルスを順に加え、最後は"+
        ["しきい値が低い順に右、左、右、左にします。","しきい値 2 A の領域だけ右向きにします。","全磁気モーメントをゼロとし、最も反転しにくい領域は右向きにします。"][v],
      hint:"正電流で右、負電流で左を記録します。各領域の最終方向は、最後にしきい値に達したパルスで決まります。まず反転しにくい領域から考えます。",
      why:"同じゼロ電流に戻しても、鉄心には履歴の一部が残ります。全磁気モーメントだけから各領域の向きを特定できますか？",
      axes:[1,2,3].map(k=>({label:"I"+k+" (A)",choices:level.map(n=>n*(k===2?-polarity:polarity))})),
      motion:{ms:3850,labels:["初めの磁区を確認","第 2 パルスが最大","通電後の残留磁化"]},
      gesture:"3 つのつまみの外周で電流を選びます。下段の左から順に各パルス後の磁区です。4 枠はしきい値の昇順です。",
      action:"電源を切って測定",
      aim(x,y,s,g){
        if(g.first&&y>120)return null;
        if(g.first)g.k=pick((x-80)/160,3);
        if(g.k==null)return null;
        const a=Math.atan2(x-80-160*g.k,60-y);
        return [g.k,Math.floor((a*2/pi+4)%4)];
      },
      judge(s){
        const state=rows(s)[2],word=state.map(n=>n>0?"→":"←").join(" ");
        const ok=[state.every((q,k)=>q===(k%2?-1:1)),state.every((q,k)=>q===(k===1?1:-1)),
          !state.reduce((a,b)=>a+b,0)&&state[3]>0][v];
        return [ok,"M = "+word+"。"+(ok?"各領域が指定の方向を保ちました。":Math.abs(s[0])<Math.abs(s[1])?
          "2 回目のパルスが初回の効果を全て上書きしました。":"最後に反転した時点を各領域で確認します。最後の電流が強すぎると、それまでの向きが上書きされます。")];
      },
      draw({C,R,L,W,P,A,dim,steel,bg,ink,blue,gold,red,mint},s,tested,progress=1){
        const sequence=rows(s),stage=3*progress;
        s.forEach((I,j)=>{
          const x=80+j*160,c=I>0?red:blue;
          const p=(r,a)=>[x+r*Math.sin(a),60-r*Math.cos(a)];
          C(x,60,48,bg,steel,4);
          level.forEach(k=>{
            const a=(k-.5)*pi/2;
            P(dots(10,t=>p(46,a+(t-.5)*1.36)),k===Math.abs(I)?gold:steel,8);
            C(...p(35,a),3,c);
          });
          const t=clip(stage-j,0,1),peak=Math.min(1,2*t)*Math.abs(I);
          const pulse=I*(1-Math.abs(2*t-1));
          if(tested&&t>0&&t<1)P(dots(30,u=>p(55,u*pi*Math.abs(pulse)/2)),c,3);
          W(x,60,sign(tested&&t>0&&t<1?Math.round(pulse*100)/100:I)+" A",c,17);
          R(x-69,125,138,62,bg,dim,7);
          sequence[j].forEach((n,k)=>{
            const u=x+33*(k-1.5);
            W(u,142,k+1,dim,17);
            if(tested&&stage>=j){
              const dir=peak+1e-9>=k+1?n:j?sequence[j-1][k]:-polarity;
              A(u-11*dir,167,u+11*dir,167,dir>0?red:blue,3);
            }
            else W(u,168,"?",ink,17);
          });
          if(j<2)A(x+56,60,x+104,60,mint,2);
        });
      }
    };
  });

  kit.field("blackbody","2 回の食から連星を分けて見る",v=>{
    const goal=[[23.17,7.33],[24.98,60.98],[26.47,26.47]][v],sizes=[.2,.4,.5,.6,.8,1];
    const temps=[3000,4500,6000,7500,9000];
    function eclipse([r,T]){
      const a=r*r,l=a*(T/6000)**4;
      return [100*a/(1+l),100*l/(1+l)];
    }
    return {
      prompt:"同距離の黒体連星で円盤の明るさは一様です。主星は 6000 K です。小さい星が中央を通ると、手前と奥で全光量がそれぞれ "+
        goal.join("%、")+"% 低下しました（±0.03 ポイント）。小さい星の条件を求めます。",
      hint:"2 回とも隠れる面積は同じです。減った光量の比が単位面積当たりの明るさの比を表します。黒体の単位面積当たりの全放射強度は T⁴ に比例します。",
      why:"食の深さが同じなら、等しいのは 2 つの星の温度ですか、半径ですか？ 縁をかすめる場合も食の深さだけで半径を求められますか？",
      axes:[{label:"小さい星の半径比",choices:sizes,start:1},{label:"小さい星の温度（K）",choices:temps}],
      motion:{ms:2900,labels:["両星が外接","一部が隠れた状態を比較","中央の食を 2 回記録"]},
      gesture:"左の星の中心から外側へ小さい星の縁をドラッグし、下の色帯で温度を選びます。小さい星は左図では手前、右図では奥にあります。",
      action:"食の深さを測定",
      aim(x,y,s,g){
        if(g.first)g.k=y>146?1:0;
        if(g.k)return [1,pick((x-64)/88,5)];
        const r=Math.hypot(x-119,y-60)/37,dev=sizes.map(n=>Math.abs(r-n));
        return [0,dev.indexOf(Math.min(...dev))];
      },
      judge(s){
        const m=eclipse(s),ok=m.every((num,j)=>Math.abs(num-goal[j])<=.03);
        return [ok,m.map(n=>n.toFixed(2)+"%").join(" / ")+"。"+
          (ok?"手前と奥で減った光量が両方とも合いました。":Math.abs(m[0]/m[1]-goal[0]/goal[1])<.01?
          "食の深さの比が近いので、温度を保って隠れる面積を変えます。":"まずどちらの食が深いかを見ます。隠れたときの減少が大きい星ほど表面が明るくなります。")];
      },
      draw({C,L,R,W,mint,dim,ink,bg,gold,steel},s,tested,progress=1){
        const [r,T]=s,depth=eclipse(s),stars=["#efa16e","#ffc28e","#ffedc9","#dee9ff","#b6d7ff"];
        const d=tested?(1+r)*(1-progress):0;
        // Uniform disks. Scale both central eclipse depths by their true overlap.
        let obscured=1;
        if(d>=1+r)obscured=0;
        else if(d>1-r){
          const arc=x=>Math.acos(clip(x,-1,1));
          const a=arc((d*d+1-r*r)/(2*d)),b=arc((d*d+r*r-1)/(2*d*r));
          obscured=clip((a+r*r*b-d*Math.sin(a))/(pi*r*r),0,1);
        }
        for(const [k,x] of [119,359].entries()){
          const u=x+(k?-1:1)*37*d;
          L(x-89,60,x+89,60,steel,1.5,true);
          if(k)C(u,60,37*r,stars[temps.indexOf(T)],bg,1.5);
          C(x,60,37,stars[2],ink,1);
          if(!k)C(u,60,37*r,stars[temps.indexOf(T)],bg,1.7);
          else C(u,60,37*r,"none",dim,1.6);
          W(x,130,tested?(obscured*depth[k]<.005?"":"−")+(depth[k]*obscured).toFixed(2)+"%":"?",mint,18);
        }
        temps.forEach((t,k)=>{
          const x=64+88*k;
          R(x-41,151,82,39,t===T?gold:bg,t===T?gold:steel,6);
          R(x-31,155,62,8,stars[k],"none",2);
          W(x,176,t,t===T?bg:ink,17);
        });
      }
    };
  });

  kit.field("matter-wave","結晶台を回して電子線の回折を捉える",v=>{
    const U=[140.5,28.5,108.4][v],wl=1.227/Math.sqrt(U);
    const path=([d,a])=>2*d*Math.sin(a*pi/180)/wl;
    const pos=(a,r)=>[198+r*Math.cos(a*pi/180),122-r*Math.sin(a*pi/180)];
    return {
      prompt:"電子線が左から入り、λ=1.227/√U nm です。U="+U+" V。面間隔を選び、結晶と検出器を回して"+
        ["一次のピーク","左上に向かうピーク","真上に向かうピーク"][v]+"を捉えます。経路差の許容差は ±0.005λ です。",
      hint:"結晶面から測る入射角が θ なら反射による偏角は 2θ です。隣り合う結晶面で経路差は 2d sinθ となり、波長の整数倍で山が重なります。",
      why:"結晶面は向きと経路差を決めます。加速電圧を上げると、同じ結晶面の同じ次数のピークは前方と後方のどちらに動きますか？",
      axes:[{label:"d (nm)",choices:[.2,.25,.3]},{label:"θ (°)",choices:series(10,65,5),rail:true,start:3},
        {label:"検出器の偏角（°）",choices:series(20,130,10),rail:true,start:5}],
      motion:{ms:3250,labels:["隣り合う結晶面を比較","入射側の経路差を求める","反射側の経路差を加える"]},
      gesture:"下段で結晶を交換し、中央の金色の結晶面を回して外周の検出器をドラッグします。右の目盛りは一周が 1 波長です。",
      action:"電子を入射",
      aim(x,y,s,g){
        if(g.first)g.part=y>157?0:Math.hypot(x-198,y-122)<80?1:x<346?2:-1;
        const a=Math.atan2(Math.max(0,122-y),x-198)*180/pi;
        return g.part===0?[0,pick((x-88)/150,3)]:g.part<0?null:[g.part,pick(a/(5*g.part)-2,12)];
      },
      judge(s){
        const [,a,b]=s,n=path(s),m=Math.round(n),peak=m>=1&&Math.abs(n-m)<=.005;
        const goal=v===0?m===1:v===1?b>90:b===90;
        return [peak&&goal&&b===2*a,"Δs/λ = "+n.toFixed(4)+" · 2θ = "+2*a+"°。"+
          (b!==2*a?"検出器が反射方向から外れています。入射方向から結晶角の 2 倍だけ回します。":!peak?
          "波の山がまだ重なりません。面間隔を変えるか、結晶と検出器を一緒に回します。":!goal?
          "ピークを捉えました。指定の次数と方向を確認します。":"2 経路の山が重なり、検出器も反射方向に合いました。")];
      },
      draw({L,A,C,P,W,R,mint,ink,gold,blue,bg,steel,dim},s,tested,progress=1){
        const [d,a,b]=s,m=path(s);
        P(dots(50,u=>pos(20+110*u,108)),steel,3);
        for(let k=20;k<=130;k+=10)L(...pos(k,100),...pos(k,110),dim,1.5);
        L(20,122,323,122,steel,1.5,true);
        A(22,122,191,122,blue,3);
        W(52,96,"e⁻",blue,18);
        for(let i=-1;i<=1;i++){
          const [x,y]=pos(a+90,i*d*54),[dx,dy]=pos(a,55);
          L(x+.5*(198-dx),y+.5*(122-dy),x+dx-198,y+dy-122,gold,i?1.5:3);
        }
        C(...pos(a,55),6,gold,bg,1.5);C(198,122,4,ink);
        C(...pos(b,108),10,bg,mint,4);
        C(405,68,42,bg,steel,3);L(405,20,405,35,ink,2);
        if(tested){
          const [x,y]=pos(a+90,-d*54),h=x-198;
          const first=clip(progress*2,0,1),next=clip(progress*2-1,0,1);
          L(22,y,198,y,dim,1.5,true);
          L(198,122,198,y,ink,1.6);
          L(198,y,198+h*first,y,mint,3);
          if(next>0){
            const angle=2*a*pi/180;
            const u=x+h*next*Math.cos(angle),b=y-h*next*Math.sin(angle);
            L(x,y,u,b,mint,3);
            L(198,122,...pos(2*a,108*next),blue,2.5,true);
            C(...pos(2*a,108*next),4,blue);
            if(progress===1)L(198,122,u,b,ink,1.6);
          }
          A(405,68,405+37*Math.sin(2*pi*m*progress),68-37*Math.cos(2*pi*m*progress),gold,3);
        }
        W(405,133,tested?(m*progress).toFixed(4)+" λ":"Δs",gold,18);
        [.2,.25,.3].forEach((z,k)=>{
          R(20+150*k,161,136,32,z===d?gold:bg,z===d?gold:steel,7);
          W(88+150*k,177,z+" nm",z===d?bg:ink,18);
        });
      }
    };
  });

  kit.field("wheatstone","ブリッジで曲げと温度上昇を見分ける",v=>{
    const types=[[0,"固定抵抗 R"],[1,"上層 A"],[2,"中層 B"],[3,"下層 C"]];
    const bend=[100,110,100,90],warm=[100,106,106,106],name=["R","A","B","C"];
    const goal=[[1,0],[-.5,0],[0,.291]][v];
    const voltage=([a,b,c,d])=>[bend,warm].map(r=>10*(r[b]/(r[a]+r[b])-r[d]/(r[c]+r[d])));
    const socket=(x,y)=>x<243||x>462||y>153?-1:(x<351?0:2)+(y<82?0:1);
    return {
      prompt:"上端 10 V、下端は接地、各辺の初期抵抗は 100 Ω です。表は曲げと昇温を別々に加えたときの抵抗です。左から右を引いた電圧を順に "+
        goal.join("、")+" V にします（各 ±0.001 V）。",
      hint:"各中点の電位は 10 V に下側の抵抗の割合を掛けた値です。曲げでは上層が伸びて下層が縮み、昇温では全層の抵抗が増えます。固定抵抗ははりの外です。",
      why:"上下の抵抗が同じ割合で増えると中点電位は変わりません。はりの片側だけ先に温まっても温度差を打ち消せますか？",
      axes:["左上の辺","左下の辺","右上の辺","右下の辺"].map(label=>({label,choices:types})),
      motion:{ms:3550,mid:0.4,labels:["4 辺を同じ抵抗に","曲げだけを加える","元に戻してから昇温"]},
      gesture:"左表ははりの 3 層と外の固定抵抗です。表の行を各辺にドラッグします。同じ行は何度でも使えます。辺をタップしても切り替わります。測定中の枠内は抵抗値（Ω）です。",
      action:"個別に測定",
      aim(x,y,s,g){
        const k=socket(x,y);
        if(g.first){
          if(k>=0)return [k,(s[k]+1)%4];
          if(x<219&&y>31&&y<161)g.type=[1,2,3,0][pick((y-48)/32,4)];
        }
        return g.type==null?null:g.values.map((value,j)=>[j,j===k?g.type:value]);
      },
      judge(s){
        const r=voltage(s),bad=r.findIndex((n,k)=>Math.abs(n-goal[k])>.001);
        return [bad<0,r.map(n=>n.toFixed(4)+" V").join(" / ")+"。"+
          (bad<0?"両方の試験が合い、選んだ効果を識別できました。":bad?
          "昇温で変わらないのは R だけです。左右のどちらで上側か下側にあるかを見ます。":
          "まず曲げを調べます。引っ張られる A を上から下へ移すと、その側の電位変化が逆になります。")];
      },
      draw({R,L,W,C,ink,steel,mint,blue,bg,gold,dim,violet},s,tested,progress=1){
        const colors=[dim,gold,violet,blue],result=voltage(s);
        const flex=progress<=.4,heat=progress>=.6,ratio=flex?progress/.4:heat?(progress-.6)/.4:1-(progress-.4)/.2;
        const r=(heat?warm:bend).map(x=>100+(x-100)*ratio);
        const out=10*(r[s[1]]/(r[s[0]]+r[s[1]])-r[s[3]]/(r[s[2]]+r[s[3]]));
        W(103,18,"曲げ",mint,17);W(178,18,"昇温",gold,17);
        [1,2,3,0].forEach((z,i)=>{
          const y=48+i*32;
          R(16,y-14,198,28,bg,colors[z],z?2:9);
          W(39,y,name[z],colors[z],18);W(103,y,bend[z],ink,17);W(178,y,warm[z],ink,17);
        });
        L(274,30,426,30,steel,2);L(274,152,426,152,steel,2);
        W(350,15,"10 V",ink,17);L(350,152,350,156,dim,2);L(340,156,360,156,dim,2);L(345,160,355,160,dim,2);
        L(274,86,426,86,steel,2);C(350,86,22,bg,mint,2);W(350,86,"V",mint,18);
        for(const x of [274,426]){
          L(x,30,x,152,steel,2);C(x,86,4,mint);
        }
        s.forEach((z,k)=>{
          const x=k<2?274:426,y=k%2===0?53:119;
          R(x-29,y-17,58,34,bg,colors[z],6);W(x,y,tested?fmt(r[z]):name[z],colors[z],tested?17:19);
        });
        W(116,180,tested?"曲げ "+(flex?out:result[0]).toFixed(4)+" V":"曲げ ?",mint,18);
        W(358,180,tested&&heat?"昇温 "+out.toFixed(4)+" V":"昇温 ?",gold,18);
      }
    };
  });

  kit.field("semiconductor-led","光子の割合で 3 色光源を校正",v=>{
    const redPart=[[0,"0"],[.25,"1/4"],[1/3,"1/3"],[.4,"2/5"],[.5,"1/2"],[2/3,"2/3"],[.75,"3/4"]];
    const greenSplit=[[0,"0"],[.25,"1/4"],[1/3,"1/3"],[.5,"1/2"],[5/9,"5/9"],[2/3,"2/3"],[.75,"3/4"],[1,"1"]];
    const E=[2,2.4,3],nearest=(choices,val)=>choices.reduce((a,[b],k)=>Math.abs(b-val)<Math.abs(choices[a][0]-val)?k:a,0);
    const position=(r,g)=>[142*r+(1-r)*(245-206*g),158-130*r];
    function light([r,g,i]){
      const powers=[r,(1-r)*g,(1-r)*(1-g)].map((f,k)=>i*f*E[k]),P=powers.reduce((a,b)=>a+b);
      return {powers,P,avg:P/i};
    }
    return {
      prompt:"3 色の LED は電子 1 個につき光子を 1 個放ち、赤緑青の光子のエネルギーは順に 2、2.4、3 eV です。"+
        ["各色の毎秒光子数を等しくし、全光出力を 29.6 mW にします。","各色の光出力を 12 mW にします。",
        "赤と青の毎秒光子数を等しくし、平均光子エネルギーを 2.45 eV、全光出力を 29.4 mW にします。"][v],
      hint:"三角形の頂点は単色です。全電流のうち赤の分を決め、残りを緑と青に分けます。各色の電流（mA）と光子エネルギー（eV）の積が光出力（mW）です。",
      why:"同じ数の青色光子と赤色光子では、どちらのエネルギーが大きいですか？ 緑が電子 2 個に対して光子 1 個しか出さないなら、配分をどう変えますか？",
      axes:[{label:"R / (R+G+B)",choices:redPart,rail:true,start:3},
        {label:"G / (G+B)",choices:greenSplit,rail:true,start:3},{label:"全電流（mA）",choices:series(3,18,3),start:2}],
      motion:{ms:3100,labels:["赤の経路から開始","緑の電流を加える","3 色の光出力を合計"]},
      gesture:"左の三角形の点を頂点に近づけると、その色の電流の比率が上がります。右の電池の目盛りで全電流を設定します。1 目盛りは 3 mA です。",
      action:"分光測定",
      aim(x,y,s,g){
        if(g.first)g.part=x>412?1:x<280?0:-1;
        if(g.part)return g.part>0?[2,pick((173-y)/28,6)]:null;
        const a=nearest(redPart,(158-y)/130),r=redPart[a][0];
        return [[0,a],[1,nearest(greenSplit,.5+(142-x)/(206*(1-r)))]];
      },
      judge(s){
        const [r,g]=s,{powers,P,avg}=light(s),eq=(a,b)=>Math.abs(a-b)<1e-7;
        const ratio=v===0?eq(r,1/3)&&eq(g,.5):v===1?powers.every(a=>eq(a,P/3)):eq(r,(1-r)*(1-g))&&eq(avg,2.45);
        const ok=ratio&&eq(P,[29.6,36,29.4][v]);
        return [ok,powers.map(a=>fmt(a)).join(" / ")+" mW · Σ "+fmt(P)+" mW · "+fmt(avg)+" eV。"+
          (ok?"色の配分と全出力が合いました。":ratio?"配分を保ち、全電流だけを変えます。":v===1?
          "光子エネルギーが大きいほど、同じ出力に必要な電流は小さくなります。":"毎秒光子数を比べるときは、各色の光出力を光子エネルギーで割ります。")];
      },
      draw({C,L,P,R,W,blue,mint,red,ink,gold,steel,bg,dim},s,tested,progress=1){
        const [r,g,current]=s,colors=[red,mint,blue];
        const levels=[r,(1-r)*g,(1-r)*(1-g)].map((n,k)=>n*clip(progress*3-k,0,1));
        const lit=levels.reduce((x,y)=>x+y),other=levels[1]+levels[2];
        const powers=levels.map((f,k)=>f*E[k]*current);
        P([[142,28],[39,158],[245,158]],dim,2,"none",true);
        redPart.forEach(([u])=>L(...position(u,0),...position(u,1),steel,1));
        greenSplit.forEach(([w])=>L(142,28,...position(0,w),steel,1));
        L(...position(r,0),...position(r,1),red,2);
        L(142,28,...position(0,g),gold,2);
        C(...position(r,g),7,tested?bg:ink,tested?ink:bg,2);
        if(tested&&lit>0)C(...position(levels[0]/lit,other?levels[1]/other:0),5,gold,bg,1);
        W(142,15,"R",red,18);W(38,180,"G",mint,18);W(246,180,"B",blue,18);
        if(tested)W(142,180,fmt(powers.reduce((a,b)=>a+b))+" mW",ink,17);
        colors.forEach((c,k)=>{
          const y=53+57*k;
          W(344,y-20,"RGB"[k]+" "+(tested?fmt(powers[k])+" mW":"?"),c,17);
          R(280,y,128,11,bg,steel,4);
          if(tested)R(280,y,128*powers[k]/54,11,c,"none",3);
        });
        for(let k=0;k<6;k++){
          const y=173-28*k,z=current>k*3;
          R(426,y-12,40,24,z?gold:bg,dim,3);W(446,y,3+3*k,z?bg:ink,17);
        }
      }
    };
  });

  kit.field("induction","2 つのコイルを回して正味の電荷を追う",v=>{
    const B=[15,20,-30][v],angles=[0,30,45,60,90,120,135,150,180];
    const cos=a=>Math.cos(pi*a/180);
    function flux([a,b]){
      const z=B*(cos(a)+2*cos(b)),link=Math.abs(z)<1e-9?0:z;
      return {link,q:(30-link)/10};
    }
    return {
      prompt:"同じ向きに直列接続した 2 つのコイルは各 100 巻、合計 10 Ω。初めの法線は上向きで B = +10 mT です。コイルを回し、B が "+
        sign(B)+" mT に変わるときの正味の電荷を "+[3,0,-3][v]+" mC にします。正の電流が正の磁束を作ります。",
      hint:"角度は上向きから測ります。両コイルの N B A cosθ を足し、初めの値から最後の値を引いて全抵抗で割ります。1 dm² は 0.01 m² です。初めも終わりも電流がゼロになるまで待ちます。",
      why:"正味の電荷は初めと終わりの鎖交磁束で決まります。先に磁場を変えてからコイルを回すと、電荷、瞬時電流、発熱量のどれが変わりますか？",
      axes:["左コイルの法線（°）","右コイルの法線（°）"].map((label,k)=>({label,choices:angles,rail:true,start:k+1})),
      motion:{ms:3350,labels:["両コイルは初め水平","回転中の磁束を見る","磁束の差から電荷を求める"]},
      gesture:"両コイルの中心で金色の法線を回します。青緑の外部磁場は上向きが正で、再生時は初期値から最終値まで連続的に変わります。",
      action:"電流を積分",
      aim(x,y,s,g){
        if(g.first)g.k=x<240?0:1;
        const a=Math.atan2(Math.max(0,x-(128+224*g.k)),100-y)*180/pi;
        const diff=angles.map(n=>Math.abs(a-n));
        return [g.k,diff.indexOf(Math.min(...diff))];
      },
      judge(s){
        const {link,q}=flux(s),target=[3,0,-3][v],ok=Math.abs(q-target)<1e-8;
        return [ok,"ΣNΦ = "+sign(link)+" mWb · Q = "+(Math.abs(q)<1e-8?"0":sign(q))+" mC。"+
          (ok?"両コイルの磁束変化によって必要な正味電荷が得られました。":v===2?
          "磁場は下向きです。法線も下を向くと負の符号が 2 つ重なって磁束が正になります。":v===1?
          "磁場は 2 倍です。初めと終わりが打ち消し合うなら投影面積の合計は何割になりますか？":"右のコイルは面積が大きいので、同じ角度でも投影面積への寄与が大きくなります。")];
      },
      draw({P,C,L,A,W,steel,ink,mint,blue,dim,gold,bg},s,tested,progress=1){
        const f=tested?progress:1,field=10+(B-10)*f;
        for(const x of [24,240,456])A(x,100+2*field,x,100-2*field,mint,2.5);
        s.forEach((target,i)=>{
          const a=target*f;
          const x=128+224*i,u=cos(a),h=Math.sin(pi*a/180),r=41*Math.sqrt(1+i);
          // Oblique projection of a circular winding. The axle tips toward
          // the viewer, down and to the left. Its z = 0 diameter has
          // endpoints (x ± r cos θ, 100 ± r sin θ), with matching signs.
          const ring=(f,k)=>[x+r*(u*Math.cos(f)-.3*Math.sin(f))+k*h,100+r*(h*Math.cos(f)+.39*Math.sin(f))-k*u];
          L(x-18,123.4,x+18,76.6,steel,2,true);
          for(const k of [-3,0,3])P(dots(56,t=>ring(2*pi*t,k)),k?dim:blue,k?1.5:3);
          if(tested){
            for(const d of [-1,1]){
              L(x+d*r*u,100+d*r*h,x+d*r*u,100,ink,1.5,true);
              C(x+d*r*u,100+d*r*h,2.7,ink);
            }
            L(x-r*u,100,x+r*u,100,ink,3);
          }
          A(x,100,x+60*h,100-60*u,gold,3);C(x,100,4,gold,bg,1);
          W(x,18,(i+1)+" dm²",ink,18);
          const w=field*(i+1)*u;
          W(x+(i?11:-11),182,tested?sign(Math.round(w*100)/100)+" mWb":a+"°",blue,17);
        });
        if(tested){
          const q=(30-field*(cos(f*s[0])+2*cos(f*s[1])))/10;
          W(240,18,sign(Math.round(field*10)/10)+" mT",mint,17);
          if(progress>0)W(240,182,sign(Math.round(q*100)/100)+" mC",gold,17);
        }
      }
    };
  });

  kit.field("transformer","2 台のスピーカーの配線とインピーダンス整合",v=>{
    const turns=[25,40,50,60,75,80,100,120,150,200],wire=[[0,"直列"],[1,"並列"]];
    function drive([n,k,b]){
      const RL=k?4:16,Z=RL*(100/n)**2,I=24/(Z+16),U=I*Z*n/100;
      return {Z,I,U,J:U/RL,P:U*U/RL,phase:v===1?-b:b};
    }
    return {
      prompt:"実効値 24 V、内部抵抗 16 Ω、理想変圧器の一次側は 100 巻、スピーカー 2 台は各 8 Ω の純抵抗です。"+
        ["等距離で同相に到達させ、全電力を 9 W、二次電流を 1 A 以下にします。","経路差が半波長で同相に到達させ、全電力を 9 W、二次電圧を 8 V 以下にします。",
        "等距離で逆相に到達させ、全電力を 8 W 以上、一次電流を 0.55 A 以下にします。"][v],
      hint:"負荷の合成抵抗に (100/N)² を掛けた値が一次側換算の Z です。一次電流 I=24/(16+Z)、全負荷電力は I²Z です。逆接続でも半波長の経路差でも位相は反転します。",
      why:"インピーダンス整合で負荷への電力が決まり、音圧には到着時の位相も関係します。聞く人が移動しても変わらない測定値は何ですか？",
      axes:[{label:"二次巻数 N",choices:turns,rail:true,start:3},{label:"負荷の接続",choices:wire,start:1},
        {label:"B の極性",choices:[[1,"同方向"],[-1,"逆接続"]]}],
      motion:{ms:3250,labels:["電源電圧がゼロを通過","1 周期の位相差を見る","2 周期で電力を比較"]},
      gesture:"金色の巻線を上下にドラッグし、配線部をタップして直列と並列を切り替えます。B をタップすると逆接続になります。右の 2 つの波は到着時の位相を示します。電力は開始からその時点までの平均です。",
      action:"純音を試す",
      aim(x,y,s,g){
        if(g.first){
          if(x<200)g.coil=true;
          else if(x<294)return [1,1-s[1]];
          else if(y>80)return [2,s[2]>0?1:0];
        }
        return g.coil?[0,pick((134-y)/13,10)]:null;
      },
      judge(s){
        const {U,J,P,I,phase}=drive(s),okPhase=phase===(v===2?-1:1);
        const safe=[J<=1,U<=8,I<=.55][v],power=v===2?P>=8:Math.abs(P-9)<1e-7;
        return [safe&&power&&okPhase,fmt(P)+" W · I₁ "+fmt(I)+" A · I₂ "+fmt(J)+" A · U₂ "+fmt(U)+" V。"+
          (!okPhase?"まず両方の波を比べます。B を逆接続すると電力は同じで位相が変わります。":!safe?
          "制限を超えています。直列では合成抵抗が上がり、同じ電力での電流が小さくなります。":!power?
          "一次側換算の負荷を 16 Ω に近づけ、出力を上げてみます。":"電力と音波の位相が両方とも合いました。")];
      },
      draw({A,C,P,L,R,W,bg,ink,steel,dim,gold,blue,mint},s,tested,progress=1){
        const [n,k,b]=s,{P:power,Z,phase}=drive(s),count=turns.indexOf(n)+1;
        L(36,39,97,39,steel,2);L(36,39,36,131,steel,2);L(36,131,97,131,steel,2);
        C(36,84,19,bg,blue,2);
        P(dots(24,t=>[22+t*28,84+7*Math.sin(2*pi*t)]),blue,2);
        W(66,19,"24 V",ink,17);W(63,151,"16 Ω",dim,17);
        R(115,16,15,128,dim,steel,4);
        for(let j=0;j<7;j++)P(dots(12,t=>[97+13*Math.sin(pi*t),39+(j+t)*92/7]),blue,3);
        for(let j=0;j<count;j++)P(dots(12,t=>[150-12*Math.sin(pi*t),147-13*(j+t)]),gold,3);
        L(150,147,164,147,gold,3);L(150,147-13*count,164,147-13*count,gold,3);
        C(164,147-13*count,6,gold,bg,1);
        W(168,164,n,gold,17);
        R(201,10,86,140,bg,steel,8);
        W(244,80,wire[k][1],ink,18);
        L(164,147,195,147,steel,2);L(195,147,195,136,steel,2);L(195,136,284,136,ink,2);
        L(164,147-13*count,186,147-13*count,steel,2);L(186,147-13*count,186,25,steel,2);L(186,25,284,25,ink,2);
        if(k){
          const bridge=dots(12,t=>[272-6*Math.sin(pi*t),107-12*t]);
          L(216,25,216,101,mint,2);L(216,101,284,101,mint,2);
          P(bridge,bg,5);
          L(272,136,272,107,blue,2);P(bridge,blue,2);L(272,95,272,60,blue,2);L(272,60,284,60,blue,2);
          C(216,25,3,mint);C(272,136,3,blue);
        }else{
          L(284,60,272,60,mint,2);L(272,60,272,101,mint,2);L(272,101,284,101,mint,2);
        }
        for(const [j,c] of [blue,mint].entries()){
          const y=42.5+76*j;
          R(284,y-20,43,40,bg,c,4);W(306,y,j?(b>0?"B+":"B−"):"A+",c,18);
          P([[327,y-10],[349,y-24],[349,y+24],[327,y+10]],c,2,steel,true);
          if(tested){
            const trace=t=>[360+106*t,y-6*Math.sqrt(power)*(j?phase:1)*Math.sin(4*pi*t)];
            P(dots(64,t=>trace(progress*t)),c,2.5);
            C(...trace(progress),4,c,bg,1);
          }
        }
        const p=progress>0?power*(1-Math.sin(8*pi*progress)/(8*pi*progress)):0;
        W(350,177,tested?"Z "+fmt(Z)+" Ω · "+fmt(p)+" W":"Z ? · P ?",ink,17);
      }
    };
  });

  kit.field("motional-emf","逆向き磁場の円盤で等電位のブラシを探す",v=>{
    const radii=series(0,40,5);
    // r in cm and potential in mV. Positive B points out of the disk.
    const voltage=(r,flipped=false)=>1.2*Math.min(r*r,400)+(flipped?.4:-.4)*Math.max(0,r*r-400);
    const dv=([a,b],f=false)=>voltage(a,f)-voltage(b,f);
    return {
      prompt:"円盤は反時計回りに 40 rad/s で回転します。半径 20 cm 以内は手前向きに 0.6 T、その外は奥向きに 0.2 T です。開放時の A から B を引いた電圧を測ります。"+
        ["+130 mV にします。","ブラシを等電位とし、半径に 20 cm 以上の差をつけます。","初めは −110 mV、外側だけ反転すると +110 mV にします。"][v],
      hint:"手前向きを正とします。半径 r での速さは 40r です。中心から外へ 40Br を積分し、磁場の境界で区切ります。各区間の電圧は 20B と両端の半径の二乗の差の積です。m と V を使います。",
      why:"両ブラシが等電位でも途中に電場があり得ます。全ての磁場を反転したら等電位になる位置は変わりますか？",
      axes:["ブラシ A の半径（cm）","ブラシ B の半径（cm）"].map((label,i)=>({label,choices:radii,rail:true,start:1+2*i})),
      motion:{ms:3350,labels:["中心から電位を積算","磁場の境界に到達","両ブラシの電位差を比較"]},
      gesture:"円盤の左側で A、右側で B を半径方向にドラッグします。右図は中心に対する電位です。紫の破線は外側を反転するときだけ表示されます。",
      action:"電圧計をつなぐ",
      aim(x,y,s,g){
        if(g.first){
          if(x>220||Math.abs(y-100)>62)return null;
          g.k=x<115?0:1;
        }
        return g.k==null?null:[g.k,pick((x-115)*(g.k?1:-1)/10.5,9)];
      },
      judge(s){
        const p=dv(s),q=dv(s,true),ok=[p===130,!p&&Math.abs(s[0]-s[1])>=20,p===-110&&q===110][v];
        return [ok,"A−B = "+sign(p)+(v===2?" / "+sign(q):"")+" mV。"+
          (ok?"条件を満たす 2 つの接点が見つかりました。":!p&&v===1?"同じ半径なら等電位です。半径の異なる接点を探します。":
          v===2?"反転で符号だけが変わるなら、反転させない内側の寄与は両側で同じです。":"まず電位が最高となる円周を探し、両方のブラシがその頂点のどちら側にあるかを見ます。")];
      },
      draw({C,L,P,A,W,mint,blue,dim,steel,ink,gold,bg,violet},s,tested,progress=1){
        C(115,100,84,"#23293b",blue,2);C(115,100,42,"#173436",mint,2);
        for(const a of [pi/3,-pi/3,2*pi/3,-2*pi/3]){
          const x=115+64*Math.cos(a),y=100+64*Math.sin(a);
          C(x,y,7,bg,blue,1.5);L(x-3,y-3,x+3,y+3,blue,2);L(x-3,y+3,x+3,y-3,blue,2);
        }
        for(const [x,y] of [[135,81],[95,119]]){C(x,y,7,bg,mint,1.5);C(x,y,2.5,mint);}
        P(dots(18,t=>[115+90*Math.cos(1.8+t),100-90*Math.sin(1.8+t)]),dim,2);
        A(39,51,30,71,dim,2.5);
        L(31,100,199,100,steel,2);
        for(let j=-8;j<=8;j++)C(115+10.5*j,100,2,ink);
        const X=r=>246+5.25*r,Y=m=>154-m/(v===2?12:4);
        L(246,154,456,154,steel,2);L(246,154,246,19,steel,2);
        L(X(20),20,X(20),154,steel,1.5,true);
        if(tested){
          const dist=40*progress;
          P(dots(80,t=>[X(dist*t),Y(voltage(dist*t))]),ink,2.5);
          C(X(dist),Y(voltage(dist)),5,ink,bg,1);
          L(115-2.1*dist,105,115+2.1*dist,105,ink,1.6);
          if(v===2)for(let j=0;20+j<dist;j+=2){
            const stop=Math.min(dist,21+j);
            L(X(20+j),Y(voltage(20+j,true)),X(stop),Y(voltage(stop,true)),violet,3);
          }
        }
        s.forEach((r,i)=>{
          const x=115+(i?1:-1)*r*2.1,c=i?mint:gold;
          L(x,100,x,i?129:71,c,3);
          C(x,100,!i&&!s[0]&&!s[1]?8:5,c,bg,1);C(x,i?143:57,11,bg);W(x,i?143:57,"AB"[i],c,18);
          if(tested&&40*progress>=r){
            C(X(r),Y(voltage(r)),i?4:7,i?c:bg,c,2);
            if(v===2)C(X(r),Y(voltage(r,true)),4,violet);
          }
        });
        W(351,179,tested?40*progress>=Math.max(...s)?"A−B "+sign(dv(s))+(v===2?" / "+sign(dv(s,true)):"")+" mV":"r = "+fmt(40*progress)+" cm":"0 → 40 cm",ink,18);
      }
    };
  });

  kit.field("antenna-resonance","2 本のアンテナで特定方向の干渉を除く",v=>{
    const station=[90,60,60][v],noise=[[0],[120],[0,180]][v],angles=[station,...noise];
    const power=([d,h],a)=>Math.cos(pi*(d*Math.cos(a*pi/180)/100-h/8))**2;
    const response=s=>angles.map(a=>power(s,a));
    return {
      prompt:"2 本の共振アンテナは等振幅で波長 1 m です。向きは右から測ります。間隔と B の遅延を調節し、"+
        station+"° の信号を同相で重ね、"+noise.join("°、")+"° の干渉を完全に打ち消します。相互結合は無視します。",
      hint:"B は A の右にあり、θ 方向の遠方局からの信号は B に距離 d cosθ の分だけ早く着きます。遅延分の距離を引いた差が波長の整数倍なら同相、半波長の奇数倍なら逆相です。",
      why:"同じ遅延線でも周波数によって波長に対する割合は変わります。周波数を変えても谷の向きは同じですか？",
      axes:[{label:"アンテナ間隔 d（cm）",choices:series(25,150,25)},
        {label:"B の遅延（1/8 周期）",choices:series(0,7),rail:true,start:1}],
      motion:{ms:3850,labels:["右から走査開始","反対方向を調べる","全方向のパターンを照合"]},
      gesture:"B を左右に動かし、折り返し線の端子で遅延を選びます。右図の半径方向の長さが相対電力で、金色の線が目的局、赤い線が干渉です。",
      action:"方向を走査",
      aim(x,y,s,g){
        if(g.first)g.k=x>260?-1:y<106?0:1;
        if(g.k<0)return null;
        if(!g.k)return [0,pick((x-57)/33,6)];
        const k=pick((x-47)/57,4);
        return [1,y<150?k:7-k];
      },
      judge(s){
        const p=response(s),clean=p.slice(1).every(x=>x<1e-9),loud=p[0]>1-1e-9;
        return [clean&&loud,angles.map((a,j)=>a+"° "+(100*p[j]).toFixed(1)+"%").join(" · ")+"。"+
          (clean&&loud?"目的局はピーク、干渉は零点に来ました。":!loud?
          "まず目的局を見ます。B への到着が A より 1/8 周期の何倍早いかを求め、端子で補います。":"目的局を同相に保ち、間隔を変えて干渉と目的局の経路差を調節します。")];
      },
      draw({P,C,L,A,R,W,mint,gold,red,blue,ink,dim,steel,bg},s,tested,progress=1){
        const [d,h]=s,x=24+1.32*d;
        const plug=j=>[47+(j<4?j:7-j)*57,j<4?126:174];
        L(24,88,222,88,steel,3);
        for(let k=0;k<7;k++)C(24+33*k,88,3,dim);
        for(const [i,u] of [24,x].entries()){
          L(u,38,u,88,i?blue:dim,4);L(u-8,46,u+8,46,i?blue:dim,4);
          W(u,19,"AB"[i],i?blue:ink,18);
        }
        L(x,88,x,104,blue,2);L(x,104,47,104,blue,2);L(47,104,47,126,blue,2);
        P(series(0,7).map(plug),steel,4);
        if(h)P(series(0,h).map(plug),blue,3);
        for(let k=0;k<8;k++){
          C(...plug(k),14,k===h?blue:bg,dim,1.5);W(...plug(k),k,k===h?bg:ink,17);
        }
        const tip=(a,r)=>[369+r*Math.cos(a*pi/180),100-r*Math.sin(a*pi/180)];
        for(const r of [40,80])C(369,100,r,"none",steel,1.5);
        L(280,100,458,100,steel,1.5);L(369,11,369,189,steel,1.5);
        if(tested){
          P(dots(240,t=>tip(360*t*progress,80*power(s,360*t*progress))),mint,2.8);
          const a=progress*360,R=80*power(s,a);
          L(369,100,...tip(a,90),ink,1.3,true);
          C(...tip(a,R),4,ink,bg,1);
        }
        angles.forEach((a,j)=>{
          const c=j?red:gold;
          L(369,100,...tip(a,87),c,1.7,true);
          if(tested&&360*progress>=a)C(...tip(a,80*power(s,a)),5,c,bg,1);
          else A(...tip(a,93),...tip(a,69),c,3);
        });
      }
    };
  });

  kit.field("millikan","油滴の電荷が急に変わった時刻を復元",v=>{
    const field=[[1,1,1,1,1,1],[1,1,1,-1,-1,-1],[1,1,0,0,1,1]][v];
    const photo=[[0,-.25,-.5,.25,1,1.75,2.5],[0,.5,1,1.5,0,-1,-2],[0,.25,.5,0,-.5,-.75,-1]][v];
    const X=j=>36+j*68;
    function trace([a,b,k]){
      let y=0;
      return [0,...field.map((f,j)=>y+=-.5+f*(j<k?a:b)/4)];
    }
    return {
      prompt:"油滴は無電場で 0.5 mm/s で沈み、すぐ終速度になります。余分な電子 1 個につき矢印方向に 0.25 mm/s を加えます。毎秒の写真から電荷と変化時刻を求めます。"+
        (v===2?"無電場の間は矛盾しない時刻ならどれでも正解です。":""),
      hint:"白い点が写真、下段は上向き変位（mm）、上段は電気力の向きです。隣り合う写真の変位差から毎秒 0.5 mm 沈む分を差し引きます。",
      why:"向きの反転と電子数の変化はどちらも軌跡を折り曲げます。電場を切った数秒間にいつ電荷が変わったか、沈む速さからわかりますか？",
      axes:[{label:"前半の電子数",choices:series(1,5),start:1},{label:"後半の電子数",choices:series(1,5),start:2},
        {label:"電荷が変わる時刻（s）",choices:series(1,5),start:2}],
      motion:{ms:3800,labels:["最初の写真で位置を確認","前半 3 秒の変位を比較","後半 3 秒の変化を照合"]},
      gesture:"金色の線を左右にドラッグして時刻を選びます。線の両側でそれぞれ上にドラッグすると電子が増え、下にドラッグすると減ります。タップで順に切り替えます。",
      action:"写真を重ねる",
      aim(x,y,s,g){
        if(g.first){
          g.k=y>163||Math.abs(x-X(s[2]))<19?2:x<X(s[2])?0:1;
          if(g.k!==2)return [g.k,s[g.k]%5];
        }
        if(g.k===2)return [2,pick((x-104)/68,5)];
        const n=g.values[g.k],delta=g.y-y;
        return [g.k,Math.abs(delta)<5?n%5:pick(n-1+delta/17,5)];
      },
      judge(s){
        const y=trace(s),bad=y.findIndex((n,k)=>n!==photo[k]);
        return [bad<0,bad<0?"6 区間の変位が再現されました。変化前後の電荷は "+(-s[0])+"e / "+(-s[1])+"e。":
          "t = "+bad+" s · "+y[bad]+" mm ≠ "+photo[bad]+" mm。"+
          (bad===1?"最初の 1 秒の速度から初めの電子数を求めます。":bad<s[2]?
          "指定した時刻より先に写真の傾きが変わっています。時刻を早めてみます。":"最後の 1 秒の速度を比べて後半の電子数を決め、次に変化時刻を探します。")];
      },
      draw({C,A,L,P,W,R,blue,mint,steel,ink,gold,bg,dim,red},s,tested,progress=1){
        const y=trace(s),k=s[2],Y=n=>38+118*([4.5,2.25,2][v]-n)/[6,8.25,4][v];
        for(let j=0;j<=6;j++){
          const x=X(j);
          L(x,33,x,162,steel,1);
          if(j<6){
            if(field[j])A(x+34,17+10*field[j],x+34,17-10*field[j],dim,2.5);
            else W(x+34,18,"0",dim,18);
          }
          W(x,181,photo[j],ink,17);
        }
        L(X(0),Y(0),X(6),Y(0),dim,1.5,true);
        L(X(k),17,X(k),164,gold,2);
        C(X(k),17,6,gold,bg,1);
        const points=y.map((n,j)=>[X(j),Y(n)]);
        if(tested){
          const t=6*progress;
          for(let j=0;j<6&&j<t;j++){
            const f=clip(t-j,0,1),x=X(j+f),h=Y(y[j]+f*(y[j+1]-y[j]));
            L(...points[j],x,h,j<k?mint:blue,3);
            if(f<1)C(x,h,6,ink,bg,1);
          }
        }else{
          P(points.slice(0,k+1),mint,3);P(points.slice(k),blue,3);
        }
        photo.forEach((z,j)=>{
          if(tested&&6*progress>=j&&y[j]!==z)L(X(j),Y(z),X(j),Y(y[j]),red,3);
          C(X(j),Y(z),6,bg,ink,2);
          if(tested&&6*progress>=j)C(...points[j],3.5,y[j]===z?mint:red);
        });
      }
    };
  });

  kit.field("solar-cell","日射を生かす屋根のパネル配置",v=>{
    const sin=a=>Math.sin(pi*a/180),cos=a=>Math.cos(pi*a/180),X=67,Lm=50;
    function roof([b,d,n]){
      const spans=[30,60].map(a=>{
        const full=sin(a+b),lit=Math.min(full,d*sin(a));
        return {p:200*(full+(n-1)*lit),shadow:1-lit/full};
      });
      return {width:(n-1)*d+cos(b),spans};
    }
    return {
      prompt:"幅 4 m の屋根に 1 m 四方のパネルを等間隔に並べます。垂直入射で 200 W、出力は影を除いた受光投影面積に比例します。"+
        ["仰角 30° で互いに影を作らず、合計 500 W 以上にします。","仰角 60° で合計 715 W 以上にします。部分的な影は許容します。",
        "仰角 30° と 60° で各 1 時間照らし、合計 1.2 kWh 以上にします。"][v],
      hint:"光は左上から入ります。傾き β、水平間隔 d、仰角 α とすると、最初の受光幅は sin(α+β)、後ろは各 d sinα までです。必要な幅には最後のパネルの水平投影も加えます。",
      why:"各パネルを太陽に向けても後ろが日陰になることがあります。屋根が広がったら枚数と間隔のどちらを先に増やしますか？",
      axes:[{label:"傾き β（°）",choices:series(0,90,15),rail:true,start:1},
        {label:"間隔 d（m）",choices:series(1,2.25,.25),start:5},{label:"パネル枚数",choices:[2,3,4]}],
      motion:{ms:3400,labels:["左上から日光が入射","低い仰角の影を測る","高い仰角の出力を比較"]},
      gesture:"上下の図は仰角が異なります。左端を回して全体の傾きを変え、2 枚目の底をドラッグして間隔を変えます。右の数字で枚数を選びます。太い線が屋根です。",
      action:"屋根を照らす",
      aim(x,y,s,g){
        if(g.first){
          if(y>74&&y<111){
            if(x>324)return [2,pick((x-352)/51,3)];
            return null;
          }
          g.y0=y<74?66:163;
          g.k=Math.hypot(x-X-Lm*s[1],y-g.y0)<13||x>X+Lm+5?1:0;
        }
        if(g.k==null)return null;
        if(g.k)return [1,pick(((x-X)/Lm-1)*4,6)];
        const a=Math.atan2(Math.max(0,g.y0-y),Math.max(0,x-X))*180/pi;
        return [0,pick(a/15,7)];
      },
      judge(s){
        const {width,spans:[a,b]}=roof(s),room=width<=4+1e-8,clear=a.shadow<1e-8;
        const ok=room&&[clear&&a.p>=500,b.p>=715,a.p+b.p>=1200][v];
        return [ok,fmt(width)+" m · "+fmt(a.p)+" / "+fmt(b.p)+" W · "+fmt(a.p+b.p)+" Wh。"+
          (ok?"全て屋根に収まり、受光投影面積も十分です。":!room?"屋根からはみ出しています。間隔に加え、最後のパネルの水平長さも計算します。":
          v===0&&!clear?"低い角度の光が前に遮られています。間隔を広げる場合とパネルを立てる場合を比べます。":
          "まず手前の受光が最大となる角度を調べ、その角度で後ろの投影面積をどれだけ増やせるか考えます。")];
      },
      draw({L,C,A,R,W,steel,dim,blue,gold,mint,red,ink,bg},s,tested,progress=1){
        const [b,d,n]=s,{spans}=roof(s),dx=Lm*cos(b),dy=Lm*sin(b);
        spans.forEach(({p,shadow},j)=>{
          const y=66+j*97,a=30+j*30,fraction=clip(2*progress-j,0,1);
          L(X,y+4,X+4*Lm,y+4,ink,5);
          A(36-24*cos(a),y-28-24*sin(a),36,y-28,gold,2.5);
          W(31,y-6,a+"°",gold,17);
          for(let k=0;k<n;k++){
            const x=X+k*Lm*d,f=k&&tested&&fraction>0&&shadow>1e-10?shadow:0,c=x+dx>X+4*Lm+.001?red:k?blue:mint;
            if(k&&tested&&f>1e-7){
              L(x-Lm*d+dx,y-dy,x+dx*f,y-dy*f,gold,1.6,true);
              L(x,y,x+dx*f,y-dy*f,dim,6);
            }
            L(x+dx*f,y-dy*f,x+dx,y-dy,tested?steel:c,6);
            if(tested&&fraction>0){
              const r=1-fraction*(1-f),u=x+dx*r,z=y-dy*r;
              const length=Math.min(32,(z-y+(j&&u>322?51:60))/sin(a),(u-54)/cos(a));
              L(u-length*cos(a),z-length*sin(a),u,z,gold,1.5);
              L(u,z,x+dx,y-dy,c,6);
            }
            C(x,y,k===1?6:3,k===1?gold:c,bg,1);
            if(!k)C(x+dx,y-dy,6,mint,bg,1);
          }
          W(161,j?186:93,tested&&fraction===1?fmt(p)+" W":b+"° · "+d+" m",ink,17);
        });
        for(let j=0;j<3;j++){
          const x=352+j*51,z=n===j+2;
          R(x-20,76,40,34,z?gold:bg,steel,5);W(x,93,j+2,z?bg:ink,18);
        }
      }
    };
  });

  kit.field("atom-structure","不対電子から元素を特定",v=>{
    const nuclei=[[6,"C"],[7,"N"],[8,"O"],[9,"F"],[10,"Ne"]],boxes=[[0,"—"],[1,"↑"],[2,"↓"],[3,"↑↓"]];
    const charge=[1,0,-1][v],unpaired=[2,-2,3][v];
    function atom([z,...p]){
      const up=p.filter(n=>n===1).length,down=p.filter(n=>n===2).length,pairs=p.filter(n=>n===3).length;
      const e=4+up+down+2*pairs;
      return {q:z-e,e,pairs,spin:up-down,single:up+down,min:Math.max(0,e-7)};
    }
    return {
      prompt:"1s² 2s² は満たされています。等エネルギーの 2p 軌道 3 個には、対を作る前に平行スピンの電子を 1 個ずつ入れます。元素を選んで電子を配置し、"+
        ["電荷 +e、上向きの不対電子 2 個、空の軌道ありとします。","中性で下向きの不対電子 2 個、空の軌道なしとします。",
        "電荷 −e、不対電子は最多で全て上向きにします。"][v],
      hint:"各枠には逆向きスピンの電子が 2 個まで入ります。不対電子を決め、次に対の数を考えます。内側の 4 個を含む全電子数に Q/e を加えると原子番号です。",
      why:"不対電子が同じ 2 個でも 2p の電子数は異なることがあります。磁性と電荷に加えて、元素の特定には何が必要ですか？",
      axes:[{label:"元素",choices:nuclei},...["2p (x)","2p (y)","2p (z)"].map(label=>({label,choices:boxes}))],
      motion:{ms:3050,labels:["内側の電子 4 個を数える","枠ごとにスピンを確認","原子全体の電荷を照合"]},
      gesture:"上段で原子核を選びます。数字は原子番号です。各軌道の左右をタップし、対応するスピンの電子を出し入れします。矢印はスピンだけを表します。",
      action:"配置を照合",
      aim(x,y,s,g){
        if(g.first)g.top=y<62;
        if(g.top)return [0,pick((x-56)/92,5)];
        if(!g.first||y>158)return null;
        const i=pick((x-88)/152,3);
        return [i+1,s[i+1]^(x<88+152*i?1:2)];
      },
      judge(s){
        const {q,e,pairs,spin,single,min}=atom(s),ready=pairs===min&&Math.abs(spin)===single;
        const match=spin===unpaired&&pairs===[0,1,0][v];
        return [ready&&match&&q===charge,"N = "+e+" · Q/e = "+sign(q)+" · "+"不対電子 "+single+"。"+
          (!ready?"まず 3 つの等エネルギー軌道に分けて入れ、不対電子のスピンを平行にします。":!match?
          "単独の矢印の向きと空の枠を確認します。同じ枠の逆向きの矢印は打ち消し合います。":q!==charge?
          "電子の並びはそのままにします。電荷が正なら陽子の方が多く、負ならその逆です。":"電子配置と電荷から原子番号を特定できました。")];
      },
      draw({C,R,W,L,A,ink,bg,steel,mint,gold,blue,dim,red},s,tested,progress=1){
        const [z,...p]=s,{q,e,spin,single,min,pairs}=atom(s);
        nuclei.forEach(([n,symbol],k)=>{
          const x=56+92*k,c=n===z?gold:steel;
          R(x-40,9,80,42,n===z?gold:bg,c,7);
          W(x,30,symbol+" "+n,n===z?bg:ink,19);
        });
        const inspected=Math.floor(progress*3);
        p.forEach((n,k)=>{
          const x=88+152*k;
          R(x-65,66,130,80,bg,tested&&k===inspected?gold:steel,8);
          L(x,90,x,144,steel,2);W(x,79,"xyz"[k],dim,17);
          for(const side of [-1,1]){
            const on=n&(side<0?1:2),h=x+31*side,c=side<0?mint:blue;
            A(h,106-22*side,h,106+22*side,on?c:steel,on?5:1.3);
            if(on)C(h,106,7,c,bg,1.5);else C(h,106,6,bg,dim,1.5);
          }
          if(tested&&k<inspected&&n===3)L(x-31,106,x+31,106,pairs>min?red:ink,1.8,true);
        });
        const part=atom([z,...p.slice(0,inspected)]);
        W(88,175,"N = "+(tested?part.e:"?"),ink,18);
        W(240,175,"Q/e = "+(tested&&progress===1?sign(q):"?"),gold,18);
        W(392,175,"↑−↓ = "+(tested?sign(part.spin):"?"),!tested||Math.abs(part.spin)===part.single?mint:red,18);
      }
    };
  });

})(window.ProbeLab);
