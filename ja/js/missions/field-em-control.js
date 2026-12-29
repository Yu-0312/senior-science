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
    const slow=voltages[0]<voltages[1]?0:1,scale=1.14,screen=D=>101+15*D;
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
      motion:{ms:3350,mid:.3,labels:["2 束が同時に入射","速い方が先に通過","スクリーン上の間隔を測る"]},
      gesture:"白抜きの照準をドラッグして遅い電子線の到達点を決める。横に動かすと極板間電圧も変わる。距離だけなら銀色の取っ手、電圧だけなら下のレールを動かし、2 本を同時に発射して確かめる。",
      action:"2本を投影",
      aim(x,y,[V,D],g){
        if(g.first){
          const u=screen(D),h=flight([V,D]).h[slow],w=81-scale*h;
          if(x>=77&&x<=468&&y>=162)g.rail=true;
          else if(Math.hypot(x-u,y-w)<=22)g.h=h;
          else if(Math.abs(x-u-36)<=21&&Math.abs(y-81)<=29)g.screen=true;
          else return null;
        }
        if(g.rail)return [0,pick((x-91)/15,25)];
        if(!g.screen&&g.h==null)return null;
        const j=pick((g.values[1]-4)/2+(x-g.x)/30,9);
        if(g.screen)return [1,j];
        // Invert the slow ray at the new screen plane. Vertical distance
        // is relative to the grab, so a wide hit area cannot change V on down.
        const diff=g.h-(y-g.y)/scale-(slow?4:-4);
        return [[0,pick(12+diff*voltages[slow]/(40*(6+2*j)),25)],[1,j]];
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
        const [V,D]=s,{y,h,separation}=flight(s),end=screen(D),Y=81,reach=D+4;
        const colors=[blue,gold],u=V>0?red:V<0?blue:dim,w=V>0?blue:V<0?red:dim;
        const point=(i,x)=>[41+15*x,Y-scale*y(i,x)];
        L(16,Y,465,Y,steel,1.5,true);
        R(41,Y-10*scale-7,60,7,u,"none",3);R(41,Y+10*scale,60,7,w,"none",3);
        W(65,22,"D "+D+" cm",ink,18);
        if(V)for(const x of [50,71,92])A(x,Y+7*Math.sign(V),x,Y-7*Math.sign(V),mint,1.7);
        R(end-4,7,8,148,steel,"none",3);
        for(let j=-6;j<=6;j++)L(end-6,Y+10*scale*j,end+7,Y+10*scale*j,dim,1.7);
        L(end+4,Y,end+36,Y,dim,3);
        R(end+24,Y-21,24,42,dim,ink,7);
        for(const d of [-3,3])L(end+36+d,Y-10,end+36+d,Y+10,bg,2);
        // Both paths start together. At the middle stop the fast ray
        // has just reached the plate edge while the slow one is inside.
        const first=4*Math.sqrt(Math.min(...voltages)/Math.max(...voltages));
        const span=progress<=.3?first*progress/.3:first+(reach-first)*(progress-.3)/.7;
        colors.forEach((c,i)=>{
          const distance=tested?Math.min(reach,span*Math.sqrt(voltages[i]/voltages[slow])):4;
          P(dots(18,t=>point(i,Math.min(4,distance)*t)),c,2.5);C(...point(i,0),3.5,c);
          if(tested){
            if(distance>4)L(...point(i,4),...point(i,distance),c,2.5);
            C(...point(i,distance),i?3.2:5.6,c,bg,1);
          }else if(i===slow)L(...point(i,4),...point(i,reach),c,1.8,true);
        });
        const y0=Y-scale*h[slow],c=colors[slow];
        C(end,y0,10,"none",c,2.6);
        for(const d of [-1,1])L(end+8*d,y0,end+15*d,y0,c,2.4);
        const gap=Math.abs(separation)<1e-9?0:separation;
        W(77,136,"Δy "+(tested&&progress===1?gap.toFixed(2):"?")+" mm",mint,17);
        W(40,179,sign(V)+" V",V?u:ink,18);
        L(91,179,451,179,steel,4);
        for(let j=-12;j<=12;j++){
          const x=271+15*j,r=j%3?3:8;
          L(x,179-r,x,179+r,j<0?blue:j>0?red:ink,2.6);
        }
        R(264+15*V/4,166,14,26,V?u:dim,ink,4);
      }
    };
  });

  kit.field("circuit-sandbox","信号線 1 本で三つのキーの同時押しを見分ける",v=>{
    const rack=[1,2,3,4,6,8],keys=["—","A","B","C","AB","AC","BC","ABC"];
    const pull=[1,2,.5][v],gap=[.44,.35,.37][v];
    function scan(resistors,count=8){
      const read=keys.slice(0,count).map(code=>{
        let g=v===2?.2:0;
        resistors.forEach((r,i)=>{if(code.includes("ABC"[i]))g+=1/r;});
        const u=12/(1+pull*g);
        return {u,i:g*u};
      });
      let d=Infinity,pair=[];
      for(let j=1;j<read.length;j++)for(let i=0;i<j;i++){
        const step=Math.abs(read[j].u-read[i].u);
        if(step<d-1e-9){d=step;pair=[i,j];}
      }
      return {read,d,pair};
    }
    return {
      prompt:"12 V の電源から "+pull+" kΩ を介して信号線につなぎます。キーを押すと、その抵抗を通じて信号線が接地されます。"+
        ["何も押さない場合や同時押しを含む 8 通りで、電圧に ±0.22 V の誤差があっても読みの範囲が重ならないようにします。",
        "何も押さない場合と同時押しを含む 8 通りで、電圧差は最小 0.35 V 以上、電源電流は常に 3.7 mA 以下とします。",
        "別に 5 kΩ の抵抗が常時接地されています。何も押さない場合と同時押しを含む 8 通りで、電圧差を最小 0.37 V 以上にします。"][v],
      hint:"最も近い 2 行を探します。同時に押すと、接地した枝のコンダクタンスが加算されます。枝が増えると信号線の電圧は下がります。"+
        ["二つの誤差が互いに近づく向きに出る場合もあります。","接地側の合成コンダクタンスが最大になるのはどの行ですか。","まず、何も押さないときの漏れ電流による分圧を求めてください。"][v],
      why:"接地側のコンダクタンスが同じ組み合わせは同じ電圧を送ります。コンダクタンスが等間隔でも電圧は等間隔になりません。キーを一つ増やしても、今の測定精度で足りますか。",
      axes:["A","B","C"].map(k=>({label:k+" (kΩ)",choices:rack,start:2})),
      motion:{ms:4050,labels:["全キーを離した電圧","最初の同時押し","最も近い組を探す"]},
      gesture:"各枝の金色の接点を上下に動かし、抵抗値を選びます。右の表の横棒はどのキーも押さない状態、枠は現時点で電圧が最も近い 2 行です。",
      action:"8 通りを測定",
      aim(x,y,s,g){
        if(g.first&&x>4&&x<235&&y>=80)g.key=pick((x-44)/73,3);
        if(g.key==null)return null;
        return [g.key,pick((y-113)/14,6)];
      },
      judge(s){
        const {read,d,pair}=scan(s),i=read[7].i;
        const separate=v===0?d>gap+1e-9:d>=gap-1e-9;
        const ok=separate&&(v!==1||i<=3.7+1e-9);
        return [ok,keys[pair[0]]+" "+read[pair[0]].u.toFixed(3)+" V · "+keys[pair[1]]+" "+read[pair[1]].u.toFixed(3)+
          " V。最小差 "+d.toFixed(3)+" V、全押し "+i.toFixed(3)+" mA。"+
          (ok?"8 通りをすべて識別できます。":separate?"電圧差は十分ですが、全押し時の電流が大きすぎます。接地側の合成抵抗を大きくしてください。":
          "2 組の接地経路を比べます。一方だけに含まれる抵抗値を変え、電圧差を確認してください。")];
      },
      draw({L,C,R,P,W,dim,steel,mint,gold,ink,bg,blue},s,tested,t=1){
        const count=tested?Math.min(8,Math.floor(8*t+1e-9)+1):0;
        const {read,pair}=scan(s,count),now=keys[count-1]||"";
        W(34,15,"12 V",ink,17);W(106,15,pull+" kΩ",blue,17);
        W(194,15,count?read[count-1].i.toFixed(2)+" mA":"— mA",mint,17);
        C(15,33,4,ink);L(15,33,69,33,dim,2);
        P(series(0,14).map(j=>[69+j*5,33+(j===0||j===14?0:j%2?5:-5)]),blue,2.5);
        P([[139,33],[226,33],[226,48],[44,48]],mint,2.5);C(226,48,4,mint);
        L(20,192,230,192,dim,2);L(12,186,12,197,dim,2);L(12,192,20,192,dim,2);
        if(v===2){
          L(237,48,237,192,blue,2,true);L(226,48,237,48,blue,2);L(230,192,237,192,blue,2);
          R(231,103,12,31,bg,blue,3);
        }
        s.forEach((r,i)=>{
          const x=44+73*i,key="ABC"[i],on=now.includes(key),y=113+14*rack.indexOf(r);
          L(x,48,x,58,mint,2);C(x,69,14,on?mint:bg,on?mint:dim,2);
          W(x,69,key,on?bg:ink,18);
          W(x,96,r+" kΩ",gold,17);
          P([[x-13,74],[x-29,74],[x-29,113],[x-6,113]],on?mint:steel,2);
          P(series(0,20).map(j=>[x+(j%2?6:-6),113+j*3.5]),dim,2.5);
          for(let j=0;j<6;j++)C(x+12,113+14*j,2.8,steel);
          P([[x,y],[x+24,y],[x+24,192]],on?mint:dim,2.4);
          C(x+12,y,7,gold,bg,1.5);C(x+24,192,3,dim);
        });
        L(247,9,247,191,steel,1.5);
        keys.forEach((key,j)=>{
          const y=16+j*24,isPair=pair.includes(j),c=isPair?gold:ink;
          if(isPair)R(252,y-11,223,22,"#362e20",gold,5);
          W(278,y,key,c,17);L(306,y,383,y,steel,3);
          if(j<count){
            const x=306+77*read[j].u/12;
            L(306,y,x,y,isPair?gold:mint,4);C(x,y,4,c);
          }
          W(431,y,j<count?read[j].u.toFixed(3)+" V":"— V",j<count?c:dim,17);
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

  kit.field("oscilloscope","オシロスコープの記録から異常パルスを探す",v=>{
    // Offline positive pulse-width search. A triangular pulse of height
    // H and base D stays above level h for D(1-h/H). Compare without
    // quotient rounding. Equality on either threshold is excluded.
    const heights=[[4,7,5,3,6,8],[5,4,6,8,4,7],[6,3,8,3,4,7]][v];
    const bases=[[6,4,8,9,5,3],[3,8,6,4,9,5],[5,7,4,9,6,4]][v];
    const want=["D","BCE","EF"][v];
    const search=([h,w,z])=>heights.map((H,i)=>{
      const D=bases[i],start=1+i+bases.slice(0,i).reduce((a,b)=>a+b,0),centre=start+D/2;
      const width=H>h?D*(H-h)/H:0;
      return {H,D,start,centre,width,ok:H>h&&z*(D*(H-h)-H*w)>0};
    });
    const selected=rows=>rows.map((a,i)=>a.ok?"ABCDEF"[i]:"").join("");
    return {
      prompt:"しきい値を超えた時間をパルス幅として検索します。ピークがしきい値以下の場合と、幅が設定値に等しい場合は除外します。"+
        ["ピークが最も低い D だけを見つけます。","高くて狭いパルスを除き、B、C、E だけを残します。","E、F だけを残します。同じ高さの低い二つのピークに注目します。"][v],
      hint:"高さ H、底辺の幅 D の三角波で H>h なら、しきい値 h での幅は D(1−h/H) です。"+
        ["しきい値を最も低いピークに近づけます。底辺が最も広いパルスが依然として最も広いですか？",
          "低めのしきい値から始め、残す三つの幅の最小値をほかの幅と比べます。",
          "しきい値を上げるとどのパルスが完全に除外されますか？残るパルスのうち狭い二つはどれですか？"][v],
      why:"幅は同じ電圧を2回横切る時刻で決まります。底辺の幅はそのままで全てのピークが2倍になったら、どう設定すれば同じパルスを選べますか？",
      axes:[{label:"検索しきい値（V）",choices:series(1,7,.5),rail:true,start:6},
        {label:"基準幅（μs）",choices:series(.5,6,.5),rail:true,start:1},
        {label:"選択条件",choices:[[-1,"< 基準より短い"],[1,"> 基準より長い"]],start:1}],
      motion:{ms:3650,labels:["左端から読み取る","前半の幅を比べる","選んだパルスを確認"]},
      gesture:"金色のしきい線を上下に動かし、下の拡大時間尺を引いて < か > を選びます。1目盛りは 1 V、1 μs です。測定後に各波の下に幅が表示され、選ばれた波は緑のチェック付きです。",
      action:"パルスを検索",
      aim(x,y,s,g){
        if(g.first){
          if(y<139)g.which=0;
          else if(x<216)g.which=1;
          else if(x>=332)g.which=2;
          else return null;
        }
        if(g.which===0)return [0,pick((119-y)/5.75-2,13)];
        if(g.which===1)return [1,pick((x-25)/14-1,12)];
        return g.which===2?[2,x<397?0:1]:null;
      },
      judge(s){
        const rows=search(s),hit=selected(rows),ok=hit===want;
        const note=rows.map(({width})=>width?Math.round(100*width)/100:"—").join("、");
        return [ok,"A から F のパルス幅は "+note+" μs。"+(hit?"該当 "+hit+"。":"該当なし。")+
          (ok?"指定のパルスだけが全て残りました。":
          rows.some(({width},i)=>!width&&want.includes("ABCDEF"[i]))?"しきい値を超えない目標があります。まずピークを確認します。":
          rows.some(({width},i)=>width===s[1]&&want.includes("ABCDEF"[i]))?"目標の幅が基準と一致し、等号を含まないため除外されます。":
          !hit?"時間尺と目標の幅の大小関係を確認します。":
          "目標とほかのパルスの幅を比べます。大小が入り交じるなら別の高さで測ります。")];
      },
      draw({L,P,R,W,C,steel,dim,mint,ink,blue,gold,bg},s,tested,t=1){
        const [h,w,z]=s,X=t=>30+10*t,Y=U=>119-11.5*U,u=42*t,rows=search(s);
        R(14,24,451,101,bg,steel,5);
        for(let j=0;j<=42;j++)L(X(j),27,X(j),119,steel,j%5?.6:1.3);
        for(let j=0;j<=8;j++)L(30,Y(j),450,Y(j),steel,j%2?.6:1.3);
        L(30,119,450,119,dim,1.4);
        for(const [i,{H,D,start,centre,width,ok}] of rows.entries()){
          const a=centre-width/2,b=centre+width/2,done=tested&&u>=(width?b:start+D);
          const x=X(centre),c=done&&ok?mint:ink;
          P([[X(start),119],[x,Y(H)],[X(start+D),119]],blue,2.4);
          W(x,14,"ABCDEF"[i]+(done&&ok?" ✓":""),c,17);
          if(done)W(x,138,width?Math.round(width*100)/100:"—",c,17);
          if(tested&&width&&u>=a){
            L(X(a),Y(h),X(Math.min(u,b)),Y(h),done&&ok?mint:ink,5);
            C(X(a),Y(h),3,ink);if(done)C(X(b),Y(h),3,ink);
          }
        }
        L(18,Y(h),462,Y(h),gold,1.7,true);
        P([[13,Y(h)-7],[29,Y(h)],[13,Y(h)+7]],gold,2,gold,true);
        if(tested&&t<1)L(X(u),26,X(u),122,mint,2);
        const x=25+28*w;
        L(25,173,193,173,steel,4);
        for(let i=0;i<=12;i++)L(25+14*i,167,25+14*i,179,dim,1.8);
        L(25,173,x,173,blue,4);L(25,160,25,186,blue,4);R(x-7,159,14,28,blue,ink,5);
        W(267,160,h+" V",gold,17);W(267,184,w+" μs",blue,17);
        for(const j of [-1,1]){
          const x=397+j*34;
          R(x-27,155,54,36,j===z?mint:bg,dim,9);W(x,173,j<0?"<":">",j===z?bg:ink,21);
        }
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
    const cut=[250,500,1000,2000,4000];
    // H = 1 / (1 + i f/fc). Its tip traces the lower semicircle.
    const tip=c=>{const r=f/c;return [21+154/(1+r*r),56+154*r/(1+r*r)];};
    return {
      prompt:"一次ローパスに純遅延を直列接続します。"+f+" Hz で "+target[0]+" dB、"+target[1]+"°。"+
        "250 Hz で位相は "+target[2]+"°。両方のパラメータを求めます。角度は一周単位で折り返し、許容差は各 ±0.02 です。",
      hint:"遅延で利得は変わりません。低域通過の利得は −10 log₁₀(1+(f/fc)²)、位相は −arctan(f/fc) です。遅延 1 ms ごとにさらに 0.36f 度を引きます。",
      why:"同じ周波数では一周分の違いを識別できません。低い周波数を使うと高周波の周回数がわかるのはなぜですか？",
      axes:[{label:"fc (Hz)",choices:[250,500,1000,2000,4000]},
        {label:"遅延（ms）",choices:series(0,1,.125),rail:true}],
      motion:{ms:3700,labels:["振幅から低域特性を読む","高周波の山を追う","低周波で周回数を確認"]},
      gesture:"半円上でフィルターの矢印を選ぶ。波形を左右にドラッグすると両方が同じ時間だけ移動する。灰色はフィルターだけを通した波、色つきは遅延を加えた波。金色の目盛りの全長は 1 ms。",
      action:"2 周波数で測定",
      aim(x,y,s,g){
        if(g.first){
          if(x<203)g.arc=true;
          else if(x>=208&&x<=470&&y>=166)g.tape=true;
          else if(x>=211&&x<=470&&(Math.abs(y-62)<32||Math.abs(y-141)<31))g.wave=true;
          else return null;
        }
        if(g.wave)return [1,pick(8*g.values[1]+(x-g.x)/28,9)];
        if(g.tape)return [1,pick((x-224)/28,9)];
        if(!g.arc)return null;
        const d=cut.map(c=>{const [a,b]=tip(c);return Math.hypot(x-a,y-b);});
        return g.first&&Math.min(...d)>25?null:[0,d.indexOf(Math.min(...d))];
      },
      judge(s){
        const m=[gain(f,s[0]),wrap(phase(f,s)),phase(250,s)];
        const bad=m.findIndex((n,k)=>Math.abs(n-target[k])>.02);
        return [bad<0,m[0].toFixed(2)+" dB · "+m[1].toFixed(2)+"° / "+m[2].toFixed(2)+"°。"+
          (bad<0?"利得と両周波数の位相が一致しました。":bad===0?"まず利得から遮断周波数を決めます。":bad===2?
          "高周波が合っても一周分ずれているかもしれません。250 Hz の位相を比較します。":"低周波の遅れ角からローパスの分を引くと、遅延の分が残ります。")];
      },
      draw({P,L,C,A,W,R,mint,ink,steel,bg,blue,gold,dim},s,tested,progress=1){
        const [c,delay]=s;
        W(97,21,"f = "+f+" Hz",ink,18);
        P(dots(50,t=>[98-77*Math.cos(pi*t),56+77*Math.sin(pi*t)]),steel,6);
        A(21,56,175,56,dim,2.6);
        for(const stop of cut)C(...tip(stop),5,dim,bg,1.2);
        L(21,56,...tip(c),mint,3);
        C(21,56,4,ink);C(...tip(c),8,gold,bg,2);
        if(tested){
          const r=154*10**(target[0]/20);
          P(dots(18,t=>[21+r*Math.cos(pi*t/2),56+r*Math.sin(pi*t/2)]).filter(p=>p[1]<=148),ink,1.6);
        }
        W(99,174,(tested?gain(f,c).toFixed(2):"?")+" dB",mint,18);
        L(201,14,201,186,steel,2);
        // Independent, normalized traces of equal duration. A complete
        // period can leave one trace unchanged but shift the other one.
        for(let i=0;i<2;i++){
          const hz=i?250:f,y=i?141:62,col=i?blue:mint;
          const dt=tested?delay*clip(progress*2-i,0,1):delay;
          const angle=phase(hz,[c,dt]),px=224+224*dt;
          W(264,y-44,i?"250 Hz":"f",ink,17);
          W(396,y-44,(tested?wrap(angle).toFixed(2):"?")+"°",col,17);
          L(224,y,448,y,steel,1.6);
          const at=(t,a)=>[224+224*t,y-22*Math.sin((.36*hz*t+a)*pi/180)];
          P(dots(80,t=>at(t,phase(hz,[c,0]))),dim,4.5);
          P(dots(80,t=>at(t,angle)),col,2.2);
          L(px,y-25,px,y+25,gold,1.5,true);
          C(...at(dt,angle),5,gold,bg,1);
        }
        L(224,182,448,182,gold,2);
        for(let j=0;j<=8;j++)L(224+28*j,176,224+28*j,188,gold,2);
        R(217+224*delay,171,14,22,gold,bg,4);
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

  kit.field("ac-generator","三つの巻線で発電機の波形を整える",v=>{
    // One turn in a slot offset by α contributes
    // sin(θ+α) + sin(3θ+3α)/3 volts at the specified rotation rate.
    const seriesOf=([l,m,r])=>[m+(l+r)/2,Math.sqrt(3)*(r-l)/2,(m-l-r)/3];
    const target=[[6,0,0],[0,0,3],[4.5,1.5*Math.sqrt(3),0]][v];
    const wave=([a,b,c],p)=>a*Math.sin(p)+b*Math.cos(p)+c*Math.sin(3*p);
    const value=x=>String(Math.round(100*x)/100);
    return {
      prompt:"一定速度の発電機で、3か所の位相 α は −60°、0°、+60° です。1巻きで sin(θ+α)＋sin(3θ+3α)/3 V が生じます。"+
        ["直列接続で 6 sin θ V だけを取り出します。","直列接続で 3 sin(3θ) V だけを残します。","直列接続で 3√3 sin(θ+30°) V だけを取り出します。"][v],
      hint:"左右を正方向に1巻きすると基本波は ½ sin θ ∓ (√3/2) cos θ、3次高調波は中央と逆位相です。巻く向きを逆にすると全成分の符号が反転します。"+
        ["左右をどう配分すれば cos θ の項が消えますか？","左右の cos θ を打ち消し、中央で残りの基本波を打ち消します。","目標を sin θ と cos θ の2項に分けます。左右の巻数の差が影響するのは一方だけです。"][v],
      why:"空間的にずらした巻線は周波数ごとに異なる位相差を生みます。回転速度を2倍にすると打ち消された成分は再び現れますか？",
      axes:["左の巻数","中央の巻数","右の巻数"].map(label=>({label,choices:series(-4,4),rail:true,start:5})),
      motion:{ms:3300,mid:.25,labels:["0° から出発","4分の1回転","1回転の波形を比較"]},
      gesture:"中心から上に引くと正巻き、下は逆巻きです。中心に戻すと巻数はゼロです。右の破線が目標で、下段は順に sin θ、cos θ、sin 3θ の係数です。",
      action:"1回転させる",
      aim(x,y,s,g){
        if(g.first){
          if(x<8||x>213||y<19||y>177)return null;
          g.slot=pick((x-45)/66,3);
        }
        if(g.slot===undefined)return null;
        return [g.slot,pick(4+(95-y)/15,9)];
      },
      judge(s){
        const c=seriesOf(s),[a,b,h]=c.map((q,i)=>Math.abs(q-target[i])<1e-9),ok=a&&b&&h;
        return [ok,"三つの係数は "+c.map(value).join("、")+" V。"+
          (ok?"全成分が一致し、1回転を通じて波形が合いました。":!b?"0° での出力を比べます。左右を正方向に1巻きしたときの電圧はここで逆符号です。":!h?
            "3次高調波が合いません。正方向に1巻きしたとき、両側と中央の3次高調波には半周期のずれがあります。":"左右の巻数の差と3次高調波が合っています。両側の巻数の和を調整するとき、この二つの関係を保ちます。")];
      },
      draw({L,P,C,R,W,dim,steel,ink,gold,mint,bg,blue},s,tested,t=1){
        for(const [j,n] of s.entries()){
          const x=45+66*j,dir=Math.sign(n),c=n<0?blue:gold;
          W(x,16,["−60°","0°","+60°"][j],ink,17);
          R(x-15,32,30,126,steel,dim,6);
          for(let k=-4;k<=4;k++)C(x,95-k*15,2.1,dim);
          for(let k=0;k<Math.abs(n);k++){
            const y=95-dir*(k+.5)*15;
            R(x-22,y-5,44,10,c,"none",5);
            L(x-15,y-3*dir,x+15,y+3*dir,bg,1.6);
          }
          L(x-25,95,x+25,95,dim,2);
          const y=95-n*15;
          C(x,y,7,n?c:steel,ink,1.6);L(x-4,y,x+4,y,bg,2);
          if(n>0)L(x,y-4,x,y+4,bg,2);
          W(x,181,sign(n),n?c:ink,19);
        }
        const c=seriesOf(s),coord=(q,p)=>[235+224*p,76-5*wave(q,2*pi*p)];
        R(226,8,242,136,bg,steel,9);
        for(let j=1;j<4;j++)L(235+56*j,14,235+56*j,138,steel,1);
        L(235,76,459,76,dim,1.2);
        for(let j=0;j<36;j++)P(dots(2,u=>coord(target,(j+u*.58)/36)),gold,2.6);
        if(tested){
          P(dots(112,p=>coord(c,t*p)),mint,2.7);
          const [x,y]=coord(c,t);
          L(x,13,x,139,ink,1,true);C(x,y,4.5,mint,bg,1);
        }
        for(let j=0;j<3;j++){
          const x=268+79*j;
          W(x,156,["sin θ","cos θ","sin 3θ"][j],dim,17);
          W(x,182,tested&&t>=1?value(c[j]):"—",mint,18);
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
      gesture:"上の目盛りで左の棒、下の目盛りで右の棒を調整します。白抜きの円は初速度、矢印と数値は対地速度です。画面は重心を追い、極限に近づくほど時間を圧縮します。",
      action:"手を離す",
      aim(x,y,s,g){
        if(g.first){
          const i=y<100?0:1;
          const center=240+144*(i?a:-b)/(a+b);
          if(Math.abs(y-(i?167:33))<=33&&Math.abs(x-center)<=102)g.k=i;
        }
        if(g.k==null)return null;
        const start=240+144*(g.k?a:-b)/(a+b);
        return [g.k,pick((x-start)/28+3,7)];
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
          const origin=240+144*(i?a:-b)/(a+b),speed=Math.round(w*1000)/1000;
          L(origin-84,y,origin+84,y,steel,2);
          for(let j=-3;j<=3;j++)C(origin+j*28,y,3,dim);
          L(origin,y,u,i?138:62,c,2,true);
          C(origin+28*s[i],y,9,"none",c,2);
          A(origin,y,origin+28*w,y,c,4);C(origin,y,5,c,bg,1);
          W(i?97:383,y,sign(speed)+" m/s",c,18);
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
    // Equal obscured areas make the secondary's share of the combined
    // losses proportional to T⁴ / (6000⁴ + T⁴), regardless of radius.
    const share=T=>T**4/(6000**4+T**4),split=T=>114+339*share(T);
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
      gesture:"小さい星の縁か金色の半径目盛りで大きさを変える。下の境界を動かして表面温度を調整する。2 回の減光量の合計のうち、小さい星が隠れた分が紫、主星が隠れた分が緑。",
      action:"食の深さを測定",
      aim(x,y,[r],g){
        if(g.first){
          const X=x<240?112:368;
          if(y>=151&&x>=102&&x<=465)g.part=0;
          else if(Math.abs(y-127)<=19&&x>=150&&x<=469)g.part=1;
          else if((x<157||x>323)&&y<92&&Math.abs(Math.hypot(x-X,y-45)-35*r)<20){
            g.part=2;g.X=X;g.d=Math.hypot(x-X,y-45);
          }else return null;
        }
        if(g.part===0){
          const d=temps.map(T=>Math.abs(x-split(T)));
          return [1,d.indexOf(Math.min(...d))];
        }
        if(g.part==null)return null;
        const next=g.part===1?(x-103)/350:g.values[0]+(Math.hypot(x-g.X,y-45)-g.d)/35;
        const d=sizes.map(n=>Math.abs(next-n));
        return [0,d.indexOf(Math.min(...d))];
      },
      judge(s){
        const m=eclipse(s),ok=m.every((num,j)=>Math.abs(num-goal[j])<=.03);
        return [ok,m.map(n=>n.toFixed(2)+"%").join(" / ")+"。"+
          (ok?"手前と奥で減った光量が両方とも合いました。":Math.abs(m[0]/m[1]-goal[0]/goal[1])<.01?
          "食の深さの比が近いので、温度を保って隠れる面積を変えます。":"まずどちらの食が深いかを見ます。隠れたときの減少が大きい星ほど表面が明るくなります。")];
      },
      draw({C,L,R,W,P,mint,dim,ink,bg,gold,steel,violet},s,tested,progress=1){
        const [r,T]=s,depth=eclipse(s),stars=["#efa16e","#ffc28e","#ffedc9","#dee9ff","#b6d7ff"];
        const d=tested?(1+r)*(1-progress):0;
        // One ingress, with the same projected speed in both transits.
        // Compute both light curves from the exact area of the overlap.
        function overlap(d){
          if(d>=1+r)return 0;
          if(d<=1-r)return 1;
          const arc=x=>Math.acos(clip(x,-1,1));
          const a=arc((d*d+1-r*r)/(2*d)),b=arc((d*d+r*r-1)/(2*d*r));
          return clip((a+r*r*b-d*Math.sin(a))/(pi*r*r),0,1);
        }
        R(160,7,160,96,bg,steel,6);
        for(let j=0;j<5;j++)L(168,14+20*j,312,14+20*j,steel,1,true);
        const trace=tested?dots(48,u=>[168+144*progress*u,overlap((1+r)*(1-progress*u))]):[];
        for(const [k,x] of [112,368].entries()){
          const u=x+(k?1:-1)*35*d,c=k?violet:mint;
          L(k?326:10,45,k?470:154,45,steel,1.5,true);
          if(k)C(u,45,35*r,stars[temps.indexOf(T)],bg,1.5);
          C(x,45,35,stars[2],ink,1);
          if(!k)C(u,45,35*r,stars[temps.indexOf(T)],bg,1.7);
          else C(u,45,35*r,"none",dim,1.6);
          const dip=depth[k]*overlap(d);
          W(k?394:86,95,tested?(dip<.005?"":"−")+dip.toFixed(2)+"%":"?",c,18);
          C(312,14+.8*goal[k],k?4:6,"none",c,1.7);
          if(tested){
            const curve=trace.map(([x,f])=>[x,14+.8*f*depth[k]]);
            P(curve,c,k?2:4);
            C(168+144*progress,14+.8*dip,k?2.5:4,c);
          }
        }
        const X=r=>103+350*r;
        W(54,127,r+"×",gold,19);
        L(X(0),127,X(1),127,steel,4);
        L(X(0),127,X(r),127,gold,3);
        for(let j=0;j<=10;j++)L(X(j/10),119,X(j/10),135,j?steel:ink,1.5);
        for(const size of sizes)C(X(size),127,4,dim,bg,1);
        R(X(r)-8,111,16,32,gold,bg,5);L(X(r),118,X(r),136,bg,2);
        // This bar compares two different eclipses. It does not subdivide
        // the total luminosity of a single observation.
        const p=split(T);
        W(55,172,T+" K",ink,18);
        R(114,163,p-114,18,violet,"none",1);
        R(p,163,453-p,18,mint,"none",1);
        for(const m of temps)C(split(m),172,4,bg,ink,1.5);
        L(283.5,154,283.5,190,ink,1.5);
        R(p-8,155,16,34,stars[temps.indexOf(T)],ink,5);
        L(p,161,p,183,bg,2);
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
        W(166,15,"R",red,18);W(38,180,"G",mint,18);W(246,180,"B",blue,18);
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
    const center=i=>120+240*i,radius=i=>40*Math.sqrt(1+i);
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
      gesture:"真上から見て、縁の金色の玉を左右に動かしコイルを裏返す。下の拡大目盛りでも調整できる。玉が中心軸を越えると法線の上下が反転する。中央の点は手前向き、ばつ印は下向きの磁場。",
      action:"電流を積分",
      aim(x,y,s,g){
        if(g.first){
          const i=x<240?0:1,X=center(i),r=radius(i);
          if(Math.abs(x-X)<=105&&Math.abs(y-154)<=20)g.scale=true;
          else if(Math.hypot(x-X-r*cos(s[i]),y-84)<=28)g.rim=true;
          else return null;
          g.k=i;
        }
        if(g.k==null)return null;
        const k=g.k;
        const u=g.rim?cos(g.values[k])+(x-g.x)/radius(k):(x-center(k))/88;
        const d=angles.map(a=>Math.abs(cos(a)-u));
        return [k,d.indexOf(Math.min(...d))];
      },
      judge(s){
        const {link,q}=flux(s),target=[3,0,-3][v],ok=Math.abs(q-target)<1e-8;
        return [ok,"ΣNΦ = "+sign(link)+" mWb · Q = "+(Math.abs(q)<1e-8?"0":sign(q))+" mC。"+
          (ok?"両コイルの磁束変化によって必要な正味電荷が得られました。":v===2?
          "磁場は下向きです。法線も下を向くと負の符号が 2 つ重なって磁束が正になります。":v===1?
          "磁場は 2 倍です。初めと終わりが打ち消し合うなら投影面積の合計は何割になりますか？":"右のコイルは面積が大きいので、同じ角度でも投影面積への寄与が大きくなります。")];
      },
      draw({P,C,L,A,W,steel,ink,mint,blue,dim,gold,bg,violet},s,tested,progress=1){
        const f=tested?progress:1,field=10+(B-10)*f;
        const symbol=(x,y,r)=>{
          if(Math.abs(field)<1e-8)return;
          if(field>0)C(x,y,r,mint);
          else for(const d of [-1,1])L(x-r,y+d*r,x+r,y-d*r,mint,Math.max(1.5,.52*r));
        };
        C(240,84,20,bg,mint,2.5);symbol(240,84,8);
        W(240,16,sign(Math.round(field*10)/10)+" mT",mint,17);
        s.forEach((target,i)=>{
          const a=target*f,x=center(i),u=cos(a),r=radius(i),d=r*u,side=u<0?violet:blue;
          W(x,16,(i+1)+" dm²",ink,17);
          // Seen along the field axis, the projected area scales as cos θ.
          // The marked rim crosses the hinge at 90° and identifies the face.
          C(x,84,r,"none",steel,1.6);
          const ring=dots(56,t=>[x+d*Math.cos(2*pi*t),84+r*Math.sin(2*pi*t)]);
          if(Math.abs(d)>1)P(ring,side,3,u<0?"#382d56":"#123952",true);
          else L(x,84-r,x,84+r,ink,3);
          for(let j=-3;j<=3;j++)for(let k=-3;k<=3;k++){
            if((15*j/(Math.abs(d)||1))**2+(15*k/r)**2>.7||!j)continue;
            symbol(x+15*j,84+15*k,2.5);
          }
          L(x,82-r,x,86+r,dim,2,true);
          L(x,84,x+d,84,gold,3);C(x+d,84,9,gold,bg,2);
          L(x-88,154,x+88,154,steel,4);
          for(const o of angles)C(x+88*cos(o),154,3.6,dim,bg,1);
          L(x,147,x,161,ink,1.7);
          L(x,154,x+88*u,154,side,3);
          C(x+88*cos(target),154,7,gold,bg,2);
          W(x,182,tested?sign(Math.round(field*(i+1)*u*100)/100)+" mWb":target+"°",ink,17);
        });
        if(tested){
          const q=(30-field*(cos(f*s[0])+2*cos(f*s[1])))/10;
          W(240,182,sign(Math.round(q*100)/100)+" mC",gold,17);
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

  kit.field("antenna-resonance","屋上で放送を受け、妨害波を打ち消す",v=>{
    const north=Math.PI/2,west=pi,south=3*north;
    const station=[[0],[Math.atan2(3,4)],[0,north]][v];
    const noise=[[north,west],[0,west],[Math.atan2(4,3),south]][v];
    const rays=station.concat(noise),names=[["真東","真北","真西"],["東 4 北 3","真東","真西"],["真東","真北","東 3 北 4","真南"]][v];
    const power=([x,y,h],a)=>Math.cos(pi*((x*Math.cos(a)+y*Math.sin(a))/100-h/8))**2;
    const grid=(x,y)=>[20+.98*x,90-.98*y];
    const plug=j=>[j<4?211:253,28+(j<4?j:7-j)*47];
    return {
      prompt:"等振幅の共振アンテナで遠方から波長 1 m の信号を受けます。相互結合は無視します。A を原点に B を動かし、B の受信信号を遅らせます。"+
        ["真東は同位相、真北と真西は打ち消し合うようにします。","東 4 北 3 の方向は同位相、真東と真西は打ち消し合うようにします。","真東と真北は同位相、東 3 北 4 の方向と真南は打ち消し合うようにします。"][v],
      hint:"B の位置を電波の到来方向に投影し、遅延に相当する距離を引きます。波長の整数倍の差なら同位相、半波長の奇数倍なら打ち消し合います。"+
        ["真北からの波では、どちらの座標だけを見ればよいですか。","東 4 北 3 の方向への投影は (4x + 3y) / 5 です。","東 3 北 4 の方向への投影は (3x + 4y) / 5 です。"][v],
      why:"2 本のアンテナで比較できるのは基線を各方向に投影した長さです。方向が違っても投影が同じになるのはどの方向ですか。3 本目をどこに置けば区別できますか。",
      axes:[{label:"B 東向き x（cm）",choices:series(25,150,25),start:1},
        {label:"B 北向き y（cm）",choices:series(-75,75,25),rail:true,start:3},
        {label:"B の遅延（1/8 周期）",choices:series(0,7),rail:true,start:1}],
      motion:{ms:3900,labels:["真東から受信","北側を通り真西へ","全方位を確認"]},
      gesture:"B を屋上の格子点に動かし、折り返し線の端子で遅延を選びます。右図の金色の線は放送局、赤線は妨害波の方向です。左図の隣り合う波の山の間隔は 1 波長です。",
      action:"方位を走査",
      aim(x,y,s,g){
        if(g.first){
          if(x<=184&&y<=175)g.part=0;
          else if(x>188&&x<=273)g.part=1;
        }
        if(g.part===0)return [[0,pick((x-20)/24.5-1,6)],[1,pick((90-y)/24.5+3,7)]];
        if(g.part!==1)return null;
        const j=pick((y-28)/47,4);
        return [2,x<232?j:7-j];
      },
      judge(s){
        const p=rays.map(a=>power(s,a)),full=station.every((_,i)=>p[i]>=1-1e-9);
        const ok=full&&p.slice(station.length).every(n=>n<=1e-9);
        return [ok,p.map((n,i)=>names[i]+" "+(100*n).toFixed(1)+"%").join(" · ")+"。"+
          (ok?"放送局はすべてピーク、妨害波はすべてゼロです。":!full?
            "まず放送局に注目します。B に早く届く距離を波長の 8 分の 1 を単位に表し、端子を試してください。":
            ["真東を同位相に保ち、南北の移動で真北の妨害波がどう変わるか確かめてください。",
            "東西を同時に打ち消すには、逆向きの二つの投影の差が波長の整数倍になる必要があります。",
            p[3]>1e-9?"真南と真北の投影は符号が逆です。ピークをゼロに変えるには半波長の何倍の差が必要ですか。":
              "1 波長だけ動かすと、真東と真北の値を保ったまま斜め方向への投影を変えられます。"][v])];
      },
      draw({P,C,L,A,R,W,mint,gold,red,blue,ink,dim,steel,bg},s,tested,t=1){
        const [x,y,h]=s,theta=2*pi*t;
        R(7,5,173,169,bg,steel,6);
        for(let j=0;j<=6;j++){
          L(...grid(25*j,-75),...grid(25*j,75),j===0?dim:steel,1.25,true);
          L(...grid(0,25*j-75),...grid(150,25*j-75),j===3?dim:steel,1.25,true);
        }
        if(tested){
          // Snapshot at the phase where A lies on a crest. The same
          // projection x cos θ + y sin θ governs the live polar trace.
          const u=Math.cos(theta),w=Math.sin(theta);
          for(let j=-1;j<=1;j++){
            const marks=[],d=100*j;
            if(Math.abs(w)>1e-8)for(const X of [-10,160]){
              const Y=(d-X*u)/w;
              if(Math.abs(Y)<=83)marks.push(grid(X,Y));
            }
            if(Math.abs(u)>1e-8)for(const Y of [-83,83]){
              const X=(d-Y*w)/u;
              if(X>=-10&&X<=160)marks.push(grid(X,Y));
            }
            if(marks.length>=2)L(...marks[0],...marks[1],mint,1.8);
          }
        }
        L(...grid(0,0),...grid(x,y),blue,3);
        C(...grid(0,0),11,ink,bg,1);W(...grid(0,0),"A",bg,17);
        C(...grid(x,y),11,blue,bg,1);W(...grid(x,y),"B",bg,17);
        W(93,186,"("+x+", "+y+") cm",blue,17);
        P(series(0,7).map(plug),steel,4);
        if(h)P(series(0,h).map(plug),blue,3);
        for(let i=0;i<=7;i++){
          C(...plug(i),15,i===h?blue:bg,dim,1.6);W(...plug(i),i,i===h?bg:ink,17);
        }
        const tip=(a,r)=>[375+r*Math.cos(a),100-r*Math.sin(a)];
        for(const radius of [34,68])C(375,100,radius,"none",steel,1.5);
        for(let i=0;i<4;i++){
          const a=i*pi/2;
          L(375,100,...tip(a,72),steel,1.5);
          W(...tip(a,85),"ENWS"[i],dim,17);
        }
        if(tested){
          P(dots(258,u=>tip(u*theta,68*power(s,u*theta))),mint,3);
          L(375,100,...tip(theta,71),ink,1.4,true);
          C(...tip(theta,68*power(s,theta)),4,ink,bg,1);
        }
        rays.forEach((a,j)=>{
          const c=j<station.length?gold:red;
          L(375,100,...tip(a,72),c,2,true);
          if(tested&&theta>=a)C(...tip(a,68*power(s,a)),4.5,c,bg,1);
          else A(...tip(a,70),...tip(a,51),c,3);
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
    // The observation occurs after a known exchange of spin-up electrons.
    // Slots retain their original meaning: reconstruct the pre-event state.
    const delta=[1,-1,-2][v];
    function event(q,time){
      const [z,...p]=q,slots=[0,1,2].filter(i=>Boolean(p[i]&1)===(delta<0));
      const count=Math.abs(delta),valid=slots.length>=count;
      const affected=valid?slots.slice(0,count):[];
      for(const i of affected)if(time>=.65)p[i]^=1;
      return {p,valid,affected,after:atom([z,...p])};
    }
    return {
      prompt:"1s² と 2s² は満たされている。同じエネルギーの 3 本の 2p 軌道には、平行なスピンの電子を 1 個ずつ入れてから対を作る。指定した電子だけを受け渡し、ほかは変えない。受け渡し前の元素と配置を復元する。"+
        ["↑ を 1 個受け取ると中性になり、3 本の 2p 軌道にはそれぞれ ↑ が 1 個ずつ入り、↓ はない。",
          "↑ を 1 個取り去ると電荷が +e になり、3 本の 2p 軌道にはそれぞれ ↓ が 1 個ずつ残り、↑ はない。",
          "↑ を 2 個取り去ると電荷が +e になり、2p 全体に ↑ が 1 個だけ残る。"][v],
      hint:"一つの軌道に入るのは ↑ と ↓ が各 1 個まで。受け渡しを逆にたどってもとの 2p の配置を求めよう。受け渡し後の電子総数と電荷を見比べると、最初から変わらない数は何？",
      why:"不対電子が同じ 2 個でも 2p の電子数は異なることがあります。磁性と電荷に加えて、元素の特定には何が必要ですか？",
      axes:[{label:"元素",choices:nuclei},...["2p (x)","2p (y)","2p (z)"].map(label=>({label,choices:boxes}))],
      motion:{ms:3350,labels:["もとの配置を確認","指定したスピンを追う","受け渡し後の電荷を読む"]},
      gesture:"上段で元素を選ぶ。数字は原子番号。スピンの枠を押すと電子が増減し、塗りつぶした電子をドラッグするとスピンを保って軌道を移れる。再生時の金枠は受け渡す場所、赤枠は受け渡しができない印。",
      action:"電子の受け渡しを検証",
      aim(x,y,[z,...p],g){
        const i=pick((x-88)/152,3),x0=88+152*i;
        if(g.first){
          if(y>=6&&y<=55&&x>=12&&x<=468)g.nucleus=true;
          else if(y>=73&&y<=148&&Math.abs(x-x0)<=64&&Math.abs(x-x0)>=6){
            g.slot=i;g.bit=x<x0?1:2;
          }else return null;
        }
        if(g.nucleus)return [0,pick((x-56)/92,5)];
        if(g.slot==null)return null;
        const q=g.values.slice(1),j=g.slot,b=g.bit;
        if(i===j&&y>=66&&y<=151)q[j]^=b;
        else if(y>=66&&y<=151&&Math.abs(x-x0)<=64&&(q[j]&b)&&!(q[i]&b)){
          q[j]^=b;q[i]|=b;
        }
        return q.map((n,i)=>[i+1,n]);
      },
      judge(s){
        const {q,e,pairs,spin,single,min}=atom(s),ready=pairs===min&&Math.abs(spin)===single;
        const match=spin===unpaired&&pairs===[0,1,0][v];
        const {after,valid}=event(s,1);
        const visible=valid?"受け渡し後 N = "+after.e+"，Q/e = "+sign(after.q)+"、↑−↓ = "+sign(after.spin)+"。":
          delta>0?"↑ の枠は三つとも埋まっているため、これ以上受け取れない。":"取り去る ↑ が足りない。";
        return [ready&&match&&q===charge,"受け渡し前 N = "+e+"，Q/e = "+sign(q)+"。"+visible+
          (!ready?"まず 3 つの等エネルギー軌道に分けて入れ、不対電子のスピンを平行にします。":!valid?"まず受け渡しに必要なスピンの枠を確認しよう。":!match?
          "受け渡し後の空き枠と矢印の向きを比べ、受け渡しを逆にたどろう。":q!==charge?
          "電子の配置を保って原子番号を変えよう。受け渡し後の電荷から陽子の数を逆算できる。":"受け渡しの前後で陽子数は変わらず、電荷の変化と電子数の変化は逆向きになる。")];
      },
      draw({C,R,W,L,A,ink,bg,steel,mint,gold,blue,dim,red},s,tested,progress=1){
        const [z]=s,before=atom(s),t=tested?progress:0,{p,valid,affected,after}=event(s,t);
        nuclei.forEach(([n,symbol],k)=>{
          const x=56+92*k,c=n===z?gold:steel;
          R(x-40,9,80,42,n===z?gold:bg,c,7);
          W(x,30,symbol+" "+n,n===z?bg:ink,19);
        });
        p.forEach((n,k)=>{
          const x=88+152*k,active=t>.2&&affected.includes(k);
          R(x-65,64,130,81,bg,steel,8);
          L(x,89,x,143,steel,2);W(x,77,"xyz"[k],dim,17);
          if(active||!valid&&t>.2)R(x-54,70,43,69,"none",valid?gold:red,6);
          for(const side of [-1,1]){
            const on=n&(side<0?1:2),h=x+32*side,c=side<0?mint:blue;
            A(h,107-22*side,h,107+22*side,on?c:steel,on?5:1.5);
            if(on)C(h,107,7,c,bg,1.5);else C(h,107,6,bg,dim,1.5);
            if(active&&side<0&&t<.8){
              const a=clip((t-.2)/.6,0,1);
              C(h,delta>0?75+32*a:107-32*a,6,gold,bg,1);
            }
          }
        });
        const value=(a,b)=>tested?String(a)+(t>=.65&&valid?" → "+b:""):"?";
        W(80,174,"N "+value(before.e,after.e),ink,17);
        W(240,174,"Q/e "+value(sign(before.q),sign(after.q)),gold,17);
        W(398,174,"↑−↓ "+value(sign(before.spin),sign(after.spin)),mint,17);
      }
    };
  });

})(window.ProbeLab);
