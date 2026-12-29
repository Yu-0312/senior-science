/* Independent transfer problems for electricity, magnetism and modern physics. */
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

  // Different sources can give exactly the same force vector at one probe.
  kit.field("coulomb","2本のプローブで電荷を探す",v=>{
    const probe=v===2?5:-5,other=[1.8,18,18][v],left=probe<0;
    const charges=[-4,-1,1,4];
    function force([x,y,q],u){
      const r=Math.hypot(u-x,y),f=90*q/r**3;
      return [f*(u-x),-f*y];
    }
    function read(s){
      const primary=force(s,probe),secondary=force(s,-probe);
      return [...primary,Math.hypot(...secondary)];
    }
    return {
      prompt:"A、B を (−5,0)、(5,0) cm に置き、+1 μC で個別に測ります。"+
        (left?"A":"B")+" の右向き、上向きの分力を −8.54、−2.85 N、他方の力の大きさを "+other+" N にします。各 ±0.05 N。",
      hint:"cm、μC を使うと力の大きさは 90|q|/r² N です。分力から方向を求め、最初のプローブからの距離を2倍にしたら電荷を何倍にするか考えます。",
      why:"電荷が4倍、距離が2倍なら、ある点で受ける力は同じです。2本目のプローブで2つの候補を区別できるのはなぜですか？",
      axes:[{label:"x（cm）",choices:series(-3,3),rail:true,start:3},{label:"y（cm）",choices:series(-3,3),rail:true,start:3},
        {label:"q（μC）",choices:charges,start:1}],
      motion:{ms:2900,labels:["電荷の位置を示す","最初の力を分解","両地点の合力を比較"]},
      gesture:"右で電荷を選び、方眼上で動かします。1目盛りは 1 cm、矢印は方向のみです。",
      action:"順に測定",
      aim(x,y,s,g){
        if(x>=323&&x<=470&&y>=40)return [2,(y<117?0:2)+(x<396?0:1)];
        if(x<64||x>240||y>179)return null;
        return [[0,pick((x-152)/22+3,7)],[1,pick((92-y)/22+3,7)]];
      },
      judge(s){
        const [x,y,b]=read(s),a=Math.abs(x+8.54)<=.05&&Math.abs(y+2.85)<=.05,ok=a&&Math.abs(b-other)<=.05;
        return [ok,(left?"A":"B")+" ("+sign(x)+", "+sign(y)+") N · "+(left?"B":"A")+" "+fmt(b)+" N。"+
          (ok?"両方の観測と一致しました。":x>0?"水平成分が逆です。電荷の符号を確認します。":a?"1か所は一致しました。同じ半直線上で距離と電荷を変えます。":
          Math.abs(y/x-1/3)>.02?"2つの分力の比から、電荷がある方向を探します。":"方向は正解です。距離や電荷を変えると力の大きさが変わります。")];
      },
      draw({L,W,C,R,A,steel,dim,ink,blue,red,gold,mint,bg},s,tested,progress=1){
        const [x,y,q]=s;
        for(let i=-3;i<=3;i++){
          L(86,92+i*22,218,92+i*22,i?steel:dim,i?1:2);
          L(152+i*22,26,152+i*22,158,i?steel:dim,i?1:2);
        }
        const X=152+22*x,Y=92-22*y;
        const arrows=[-5,5].map(u=>force(s,u));
        for(const [i,u] of [42,262].entries()){
          const t=clip(progress*2-(u===152+22*probe?0:1),0,1);
          if(!tested)L(u,92,X,Y,dim,1,true);
          else if(t>0){
            const h=Math.min(1,t*2.5);
            L(X,Y,X+(u-X)*h,Y+(92-Y)*h,dim,1.6,true);
            if(h<1)C(X+(u-X)*h,Y+(92-Y)*h,4,gold);
          }
          const [a,b]=arrows[i];
          if(tested&&t>=.4){
            const magnitude=Math.hypot(a,b),scale=32/magnitude;
            const x1=u+a*scale,y1=92-b*scale;
            L(u,92,u+(x1-u)*clip((t-.4)/.2,0,1),92,blue,2);
            if(t>.6)L(x1,92,x1,92+(y1-92)*clip((t-.6)/.2,0,1),mint,2);
            if(t>=.8)A(u,92,x1,y1,gold,3.5);
            if(t>=.8)W(u,181,Number(magnitude.toPrecision(3))+" N",gold,17);
          }
          C(u,92,6,mint);
          W(u,42,i?"B":"A",ink,21);
          W(u,140,i?"+5":"−5",dim,17);
        }
        C(X,Y,12,q>0?red:blue,bg);W(X,Y,q>0?"+":"−",bg,18);
        W(152,183,"("+sign(x)+", "+sign(y)+") cm",ink,17);
        W(396,21,"q (μC)",ink,18);
        charges.forEach((n,i)=>{
          const c=n>0?red:blue,a=360+72*(i%2),b=i<2?80:151;
          R(a-31,b-28,62,56,q===n?c:bg,c,12);W(a,b,sign(n),q===n?bg:c,22);
        });
      }
    };
  });

  kit.field("closed-circuit-emf","電圧の低下を抑える組電池",v=>{
    const [limit,amps,mini,rest,cap]=[[6,2,3.8,0,5],[12,3,5.1,.5,5.95],[8,4,2.5,0,0]][v];
    const voltage=(n,m,i)=>n*(1.5-.2*i/m);
    const read=([n,m])=>[n*m,voltage(n,m,amps),v===2?amps/m:voltage(n,m,rest)];
    // Test one cell, a series pair, or a parallel pair. Both readings use
    // the total current of the reference pack, not each cell's current.
    const [cols,rows,low,high]=[[1,1,0,2],[2,1,1,2],[1,2,2,4]][v];
    const sample=i=>i+" A → "+fmt(voltage(cols,rows,i))+" V";
    const second=["無負荷で 5 V 以下","0.5 A で 5.95 V 以下","電池一個につき 1 A 以下"][v];
    return {
      prompt:"同じ電池を使い、内部抵抗は一定です。"+["単電池の測定値 ","電池二個を直列にした測定値 ","電池二個を並列にした測定値 "][v]+
        sample(low)+"、"+sample(high)+"。最大 "+limit+" 個で各列の構成は同じです。全電流 "+
        amps+" A で端子電圧 ≥ "+mini+" V，"+second+"。",
      hint:["無負荷の電圧が起電力です。測定値を比べると、電流が一アンペア増すとき、電池一個の電圧は何ボルト下がりますか？",
        "直列の同じ電池では端子電圧も電流も同じです。測定電圧を半分にし、電流ゼロのときまでさかのぼります。",
        "並列の電池の電圧は同じで、電流は半分ずつです。列数を変えたら、電池一個に何アンペア流れるかを先に求めます。"][v],
      why:"直列で起電力も列の内部抵抗も増え、並列で各電池の負担が減ります。起動時だけ電圧が下がる場合はどちらに増やしますか？",
      axes:[{label:"1列の直列数",choices:series(1,5),start:1},{label:"並列の列数",choices:series(1,4)}],
      motion:{ms:2650,labels:["軽負荷で先に測定","各列に電流を分配","内部の電圧降下を比較"]},
      gesture:"組電池の右下をドラッグします。左右で直列数、上下で列数が変わります。赤い部分は各電池の内部抵抗による電圧降下です。",
      action:"負荷を接続",
      aim(x,y){
        if(x>303||y<10||y>190)return null;
        return [[0,pick((x-46)/52,5)],[1,pick((y-35)/43,4)]];
      },
      judge(s){
        const [count,volts,b]=read(s),ok=count<=limit&&volts>=mini&&b<=(cap||1);
        return [ok,count+" 個、"+amps+" A → "+fmt(volts)+" V · "+(v===2?"各電池 "+fmt(b)+" A":rest+" A → "+fmt(b)+" V")+"。"+
          (ok?"両方の制約を満たしました。":count>limit?"電池が足りません。":b>(cap||1)?v===2?"電流をより多くの列に分けます。":"軽負荷時の電圧が高すぎます。各列を短くします。":"電圧が足りません。列を増やす場合と各列に1個足す場合を比べます。")];
      },
      draw({L,W,C,R,A,steel,dim,ink,gold,mint,red,bg,blue},s,tested,progress=1){
        const [n,m]=s,[count,,b]=read(s),I=tested?rest+(amps-rest)*progress:amps,volts=voltage(n,m,I),lastX=46+(n-1)*52,lastY=35+(m-1)*43;
        for(const x of [13,lastX+30])L(x,35,x,lastY,ink,3);
        for(let i=0;i<4;i++){
          const y=35+i*43;
          if(i<m)L(13,y,lastX+30,y,ink,3);
          for(let j=0;j<5;j++){
            const x=46+j*52,on=j<n&&i<m;
            R(x-19,y-13,36,26,on?mint:bg,on?mint:steel,5);
            R(x+17,y-5,5,10,on?gold:steel,"none",1);
            if(on&&tested){
              const w=31*.2*I/m/1.5;
              R(x-17,y+7,31-w,4,blue,"none",1);
              if(w>.01)R(x+14-w,y+7,w,4,red,"none",1);
            }
            if(on){L(x-14,y,x-6,y,bg,2);L(x+2,y,x+12,y,bg,2);L(x+7,y-5,x+7,y+5,bg,2);}
          }
        }
        C(lastX+18,lastY+12,8,gold,bg);
        L(300,13,300,187,steel,2);
        W(389,24,count+" / "+limit,count>limit?red:gold,20);
        if(!tested){
          R(316,44,146,139,bg,steel,8);
          W(347,65,"測定例",dim,17);
          const start=415-15*(cols-1),top=65-9*(rows-1);
          for(const x of [382,449])L(x,top,x,130-top,ink,2);
          for(let j=0;j<rows;j++){
            const y=top+18*j;
            L(382,y,449,y,ink,2);
            for(let i=0;i<cols;i++){
              const x=start+30*i;
              R(x-11,y-6,21,12,blue,"none",2);
              R(x+10,y-3,3,6,gold,"none",1);
            }
          }
          for(const [j,i] of [low,high].entries()){
            const y=103+44*j;
            W(389,y,sample(i),ink,17);
            R(327,y+13,124,5,steel,"none",2);
            R(327,y+13,124*voltage(cols,rows,i)/3,5,blue,"none",2);
          }
          return;
        }
        const meter=(y,label,u,unit,threshold,max,c)=>{
          R(316,y,146,69,bg,steel,8);
          W(389,y+15,label,dim,17);
          W(389,y+39,fmt(u)+unit,c,19);
          R(327,y+54,124,5,steel,"none",2);
          if(u>0)R(327,y+54,124*u/max,5,c,"none",2);
          const x=327+124*threshold/max;
          L(x,y+51,x,y+62,gold,2.5);
        };
        meter(42,fmt(I)+" A",volts," V",mini,7.5,mint);
        if(v===2)meter(119,"I / "+m,I/m," A",1,4,blue);
        else meter(119,rest+" A",b," V",cap,7.5,blue);
      }
    };
  });

  kit.field("kirchhoff","三角回路の電流を復元",v=>{
    const feed=[[5,-4,-1],[-2,5,-3],[-1,-5,6]][v],r=[[1,1,1],[1,2,1],[2,1,1]][v];
    const vertices=[[80,51],[400,51],[240,157]];
    const branches=vertices.map(([x,y],i)=>{
      const [a,b]=vertices[(i+1)%3],d=Math.hypot(a-x,b-y);
      return [(x+a)/2,(y+b)/2,(a-x)/d,(b-y)/d];
    });
    const check=s=>[s.map((q,i)=>feed[i]+s[(i+2)%3]-q),s.reduce((u,q,i)=>u+q*r[i],0)];
    return {
      prompt:"A、B、C の外部電流は順に "+feed.map(sign).join("、")+" A で、流入を正とします。3辺は順に "+r.join("、")+" Ω です。各点で電荷がたまらず、1周の電圧降下の和がゼロになるよう電流を復元します。",
      hint:"A → B → C → A を正とします。各点で流入と流出を合わせ、3つの電流に同じ値を足すと、どの条件が変わりますか？",
      why:"各点の電荷保存で電流の差が決まり、閉回路の電圧降下で共通の循環電流が決まります。接点の外部電流だけでは循環電流を検出できないのはなぜですか？",
      axes:["A → B","B → C","C → A"].map(label=>({label:label+"（A）",choices:series(-4,4),rail:true,start:4})),
      motion:{ms:3200,mid:0.6666666666666666,labels:["A から回路をたどる","2 区間の電圧降下を加算","A に戻り閉路を確認"]},
      gesture:"各辺の中点から電流を流したい方向へ矢印をドラッグします。",
      action:"回路を検証",
      aim(x,y,s,g){
        const project=([a,b,u,w])=>[(x-a)*u+(y-b)*w,(x-a)*w-(y-b)*u];
        if(g.first){
          const distances=branches.map(edge=>{
            const [p,h]=project(edge);
            return Math.abs(p)<82?Math.abs(h):Infinity;
          });
          const best=Math.min(...distances);
          if(best<=26)g.edge=distances.indexOf(best);
        }
        if(g.edge==null)return null;
        const [p]=project(branches[g.edge]);
        return [g.edge,pick(4+p/16,9)];
      },
      judge(s){
        const [balance,drop]=check(s),bad=balance.findIndex(Boolean),ok=bad===-1&&!drop;
        return [ok,"A、B、C の正味流入 "+balance.map(sign).join("、")+" A · ΣIR = "+sign(drop)+" V。"+
          (ok?"電荷と電圧の両方がつり合いました。":bad!==-1?"まず "+"ABC"[bad]+" の流入と流出を合わせます。":"各点はつり合いました。3辺とも同じ周回方向に調整します。")];
      },
      draw({L,W,C,R,A,ink,steel,dim,gold,bg,blue,mint,red},s,tested,progress=1){
        const [balance]=check(s),distance=3*progress;
        let drop=0;
        for(let i=0;i<3;i++){
          const [a,b,u,w]=branches[i],dir=s[i],p=t=>[a+u*t,b+w*t];
          L(...vertices[i],...vertices[(i+1)%3],steel,6);
          if(tested&&distance>i){
            const [u0,v0]=vertices[i],[u1,v1]=vertices[(i+1)%3],h=Math.min(distance-i,1);
            const x=u0+h*(u1-u0),y=v0+h*(v1-v0);
            L(u0,v0,x,y,blue,4);
            if(h===1)drop+=r[i]*dir;
            else C(x,y,7,ink,bg,1.5);
          }
          for(let t=-4;t<=4;t++)C(...p(t*16),t?2.2:4,dim);
          if(dir)A(a,b,...p(dir*16),gold,4);
          C(a,b,dir?4:8,dir?gold:bg,gold,2);
          const X=[240,401,79][i];
          if(!i)W(X,19,r[i]+" Ω  ·  "+sign(dir)+" A",gold,18);
          else{W(X,116,r[i]+" Ω",dim,18);W(X,145,sign(dir)+" A",gold,19);}
        }
        vertices.forEach(([x,y],i)=>{
          const c=!tested||distance<i?ink:balance[i]?red:mint;
          C(x,y,13,c);W(x,y,"ABC"[i],bg,17);
          W(x,i===2?184:19,sign(feed[i])+" A",c,17);
        });
        W(240,83,"ΣIR",dim,17);
        W(240,108,(tested?sign(drop):"?")+" V",tested&&distance===3&&drop?red:blue,19);
      }
    };
  });

  kit.field("voltage-divider","内部抵抗のある電圧計をつなぐ",v=>{
    const [load,zero,want]=[[5,3.79,3.16],[7,7.76,-4.94],[10,5.81,3.87]][v];
    function meter([red,black]){
      const gap=Math.abs(red-black),eq=gap*load/(gap+load);
      const current=12/(12-gap+eq),drop=Math.sign(red-black)*current*eq;
      const ref=current*Math.min(red,black)-Math.min(0,drop);
      return {ref,drop,current,eq};
    }
    return {
      prompt:"1 kΩ の抵抗12個を直列にして 12 V をかけます。"+load+" kΩ の電圧計を2点につなぎ、黒の対地電位を "+zero+" V、指示値（赤−黒）を "+sign(want)+" V にします。各 ±0.02 V。",
      hint:"端子間の抵抗と電圧計は並列です。この区間は1目盛り 1 V からずれます。低電位側から最初の端子まで全電流が流れる抵抗は何個ですか？",
      why:"電圧計をつなぐと回路全体の電流が変わり、黒の対地電位も変わり得ます。内部抵抗が大きいほど1目盛りは何 V に近づきますか？",
      axes:["赤の接続点","黒の接続点"].map((label,i)=>({label,choices:series(0,12),rail:true,start:i?6:9})),
      motion:{ms:2900,labels:["計器をつなぐ前の分圧","電圧計を並列接続","各区間の電圧降下を比較"]},
      gesture:"抵抗列に沿って端子を動かします。上側は赤、下側は黒です。青い棒は各区間の電圧降下です。",
      action:"接続して測定",
      aim(x,y,s,g){
        if(g.first&&x>=8&&x<=472&&y>23&&y<166)g.probe=y<94?0:1;
        return g.probe==null?null:[g.probe,pick((x-30)/35,13)];
      },
      judge(s){
        const {ref,drop,current}=meter(s);
        const gapOk=Math.abs(drop-want)<=.02,ok=gapOk&&Math.abs(ref-zero)<=.02;
        return [ok,"I = "+fmt(current)+" mA、黒 "+fmt(ref)+" V、指示値 "+sign(drop)+" V。"+
          (ok?"両方の電位を復元しました。":drop*want<=0?"端子の高低と指示値の符号を合わせます。":gapOk?"指示値は一致しました。間隔を保って両端子を一緒にずらします。":
          Math.abs(drop)<Math.abs(want)?"電位差が小さすぎます。間隔を広げます。":"電位差が大きすぎます。間隔を狭めます。")];
      },
      draw({L,C,R,W,P,A,ink,mint,gold,bg,red,dim,steel,blue},s,tested,progress=1){
        const {ref,drop,current}=meter(s),pos=i=>30+35*i;
        const [p,n]=s.map(pos),connected=!tested||progress>=.5;
        const probeY=connected?89:78,common=connected?current:1,span=Math.abs(s[0]-s[1]);
        R(142,8,196,40,bg,steel,8);W(240,28,(tested&&connected?sign(drop):"?")+" V",mint,21);
        W(70,22,"0 V",dim,17);W(409,22,"12 V",dim,17);
        P([[160,48],[160,56],[p,56],[p,probeY-8]],red,3);
        P([[320,48],[320,61],[468,61],[468,157],[n,157],[n,109]],blue,3);
        for(let i=0;i<12;i++){
          const x=pos(i),on=i>=Math.min(...s)&&i<Math.max(...s),c=on?gold:dim;
          L(x,94,x+35,94,c,2.5);
          R(x+8,87,19,14,bg,c,2);
          if(tested){
            // Blue bars encode the voltage drop of each 1 kΩ section before and after contact.
            const V=connected&&on?Math.abs(drop)/span:common;
            const w=4*V;
            R(x+10,91,w,6,blue,"none",1);
            if(11-i<12*(progress*2-(connected?1:0)))L(x+5,105,x+30,105,blue,2.5);
          }
        }
        for(let i=0;i<=12;i++){
          const x=pos(i);
          C(x,94,4,ink);
          if(i%3===0&&s[1]!==i)W(x,128,i,dim,17);
        }
        A(p,65,p,probeY,red,4);A(n,157,n,99,blue,4);
        for(const [x,h,c,k] of [[p,60,red,s[0]],[n,130,blue,s[1]]]){
          C(x,h,14,bg,c,2);W(x,h,k,c,17);
        }
        W(115,182,load+" kΩ",gold,18);
        W(324,182,"V₋ = "+(tested?fmt(connected?ref:s[1]):"?")+" V",blue,18);
      }
    };
  });

  kit.field("resistance-vs-temperature","色帯を失ったセンサーの識別",v=>{
    const target=[[17.96,14.7],[16.73,14.6],[25.78,12.2]][v];
    const choices=[[0,"M 金属"],[1,"N サーミスタ"],[2,"K 固定抵抗"]];
    // Empirical cold/hot calibration factors for the three sensor families.
    const factors=[[.9,1.1],[2.93,.4],[1,1]];
    const sample=s=>[0,1].map(t=>s.reduce((total,k,i)=>total+2**i*factors[k][t],0));
    return {
      prompt:"4個を直列にし、25°C の抵抗値を示しました。左表は氷水と温水での各素材の倍率です。0°C、50°C の合成抵抗が順に "+
        target.join("、")+" kΩ となるように素材を復元します。各 ±0.03 kΩ。",
      hint:"室温の合成抵抗はどの組合せでも同じです。氷水で増加量が最も大きいのはどの素材ですか？温水での値で残り2種を見分けます。",
      why:"金属とサーミスタの温度変化への応答は逆で、サーミスタの変化は非対称です。4個の抵抗値が同じなら並び順までわかりますか？",
      axes:[1,2,4,8].map(n=>({label:n+" kΩ",choices,start:2})),
      motion:{ms:3500,labels:["最初の素子から開始","氷水での抵抗を合計","温水での合計を比較"]},
      gesture:"上の色帯を押して素材を切り替えます。下表は左が氷水、右が温水です。",
      action:"2槽に浸す",
      aim(x,y,s,g){
        if(!g.first||y>78)return null;
        const i=pick((x-66)/116,4);
        return [i,(s[i]+1)%3];
      },
      judge(s){
        const pair=sample(s),ice=pair[0]-target[0],hot=pair[1]-target[1];
        const ok=Math.abs(ice)<=.03&&Math.abs(hot)<=.03;
        return [ok,"0°C → "+fmt(pair[0])+" kΩ · 50°C → "+fmt(pair[1])+" kΩ。"+
          (ok?"両方の合成抵抗が一致しました。":ice+hot>.05?"2槽の和が大きすぎます。サーミスタの抵抗の割合を減らします。":
          ice+hot< -.05?"2槽の和が小さすぎます。サーミスタの抵抗の割合を増やします。":
          hot>0?"温水の合成抵抗が高めです。金属と固定抵抗の違いを比べます。":"温水の合成抵抗が低めです。温めると抵抗が増える素材を探します。")];
      },
      draw({L,C,R,W,mint,blue,gold,dim,steel,ink,bg,red},s,tested,progress=1){
        const cols=[gold,blue,mint],pair=sample(s),stage=progress*8;
        L(10,35,470,35,dim,4);
        s.forEach((k,i)=>{
          const x=66+116*i,c=cols[k];
          R(x-46,12,92,46,bg,c,12);
          R(x-38,17,26,36,c,"none",5);W(x-25,35,"MNK"[k],bg,17);
          W(x+15,35,2**i+" kΩ",ink,17);
          if(tested){
            for(let j=0;j<2;j++){
              const z=clip(stage-4*j-i,0,1);
              if(z>0)L(x-42,62+j*6,x-42+84*z,62+j*6,j?red:blue,3);
            }
          }
        });
        for(let i=0;i<2;i++){
          const x=109+100*i,c=i?red:blue,j=313+105*i;
          W(x,84,(i?50:0)+"°C",c,17);
          for(let k=0;k<3;k++)W(x,114+29*k,"×"+factors[k][i],ink,17);
          R(j-46,84,92,99,bg,steel,8);
          R(j-42,126,84,53,i?"#60333c":"#143c59","none",5);
          W(j,104,(i?50:0)+"°C",c,18);
          const n=clip(Math.floor(stage)-4*i,0,4);
          const total=n===4?pair[i]:sample(s.slice(0,n))[i];
          W(j,143,tested&&stage>=4*i?fmt(total):"?",ink,19);
          if(tested&&n>0){
            let x0=j-39;
            for(let k=0;k<n;k++){
              const w=78*(2**k*factors[s[k]][i])/(i?16.5:43.95);
              R(x0,152,w,4,cols[s[k]],"none",0);x0+=w;
            }
          }
          W(j,167,"kΩ",ink,17);
        }
        for(let i=0;i<3;i++)W(31,114+29*i,"MNK"[i],cols[i],18);
      }
    };
  });

  kit.field("current-field","閉曲線に沿って電流を調べる",v=>{
    const wires=[[0,0,2],[-1,-1,5],[2,0,3],[-2,0,-4],[2,1,-6],[0,1,1],[-3,1,-2],
      [3,-1,-5],[0,-2,-3],[3,-2,4],[-2,2,7],[1,2,-4],[-3,-1,6],[1,-1,-1]];
    const goal=[9,0,6][v],sense=v===2?-1:1;
    function loop([l,r,t,b]){
      const inside=wires.filter(([x,y])=>x>=-l&&x<=r&&y>=-t&&y<=b);
      const out=inside.reduce((a,[,,i])=>a+Math.max(i,0),0);
      const into=inside.reduce((a,[,,i])=>a-Math.min(i,0),0);
      return {out,into,n:inside.length,net:sense*(out-into),area:(1+l+r)*(1+t+b),
        x1:161-l*50,x2:211+r*50,y1:83-34*t,y2:117+34*b};
    }
    return {
      prompt:"定常電流で ⊙ は手前、⊗ は奥向きです。単位は A です。矢印に沿う ∮B·dℓ/μ₀ は枠内の正味電流です。"+
        (v===2?"時計回りで奥向きを正とし、12マス以内で +6 A にします。":
        v===1?"9本以上を囲んでゼロにします。":"反時計回りで手前を正とし、8マス以内で +9 A にします。"),
      hint:"枠内の同じ向きの電流を足してから、両方向の差を調べます。1辺を動かすと1列の導線が一緒に出入りします。",
      why:"枠外の電流も各点の磁場を変えますが、1周の積分への寄与はゼロです。枠内の正味電流がゼロなら、どの点でも磁場はゼロですか？",
      axes:["左に拡張","右に拡張","上に拡張","下に拡張"].map((d,i)=>({label:d+"（マス）",choices:series(0,i<2?3:2),start:1})),
      motion:{ms:3550,labels:["矢印に沿って開始","最初の 2 辺を進む","閉路の正味電流を求める"]},
      gesture:"金色の枠の各辺を動かします。角を引くと2辺が動きます。中央の導線は常に枠内です。",
      action:"1周を測定",
      aim(x,y,s,g){
        if(g.first){
          const {x1,x2,y1,y2}=loop(s);
          g.h=x<(x1+x2)/2?0:1;g.k=y<(y1+y2)/2?2:3;
          if(x<x1-22||x>x2+22||y<y1-22||y>y2+22){g.h=g.k=null;}
          else{
            if(Math.min(Math.abs(x-x1),Math.abs(x-x2))>16)g.h=null;
            if(Math.min(Math.abs(y-y1),Math.abs(y-y2))>14)g.k=null;
          }
        }
        const a=[];
        if(g.h!=null)a.push([g.h,pick((g.h?x-211:161-x)/50,4)]);
        if(g.k!=null)a.push([g.k,pick((g.k===3?y-117:83-y)/34,3)]);
        return a.length?a:null;
      },
      judge(s){
        const {out,into,n,net,area}=loop(s),size=v===1?n>=9:area<=(v===0?8:12);
        return [size&&net===goal,"手前 "+out+" A、奥 "+into+" A。矢印に沿う測定値は "+sign(net)+" A。"+
          (!size?(v===1?"導線が少なすぎます。向きが逆の電流を対で入れます。":"枠が大きすぎます。少ないマスで差を補える導線を探します。"):
          net===goal?"1周の測定値が一致しました。":(net<goal)===(sense>0)?"手前向きの電流を増やすか、奥向きの電流を除きます。":"奥向きの電流を増やすか、手前向きの電流を除きます。")];
      },
      draw({C,L,A,W,R,ink,steel,dim,blue,gold,mint,red,bg},s,tested,progress=1){
        const {x1,x2,y1,y2,n,net,area}=loop(s);
        R(x1,y1,x2-x1,y2-y1,"#183f4a","none",4);
        for(let j=0;j<=7;j++)L(11+50*j,15,11+50*j,185,steel,1,true);
        for(let j=0;j<=5;j++)L(11,15+34*j,361,15+34*j,steel,1,true);
        for(const [a,b,i] of wires){
          const x=176+50*a,y=100+34*b,c=i>0?mint:red;
          C(x,y,9,bg,c,2);
          if(i>0)C(x,y,3.7,c);
          else{L(x-4,y-4,x+4,y+4,c,2);L(x+4,y-4,x-4,y+4,c,2);}
          W(x+21,y,Math.abs(i),ink,17);
        }
        R(x1,y1,x2-x1,y2-y1,"none",gold,3);
        const mx=(x1+x2)/2;
        // For each long straight current the line integral is I times its signed
        // change in polar angle, divided by 2π. The SVG y axis points down.
        let sum=0;
        if(tested){
          const path=[[x2,y1],[x1,y1],[x1,y2],[x2,y2],[x2,y1]];
          if(sense<0)path.reverse();
          const length=2*(x2-x1+y2-y1);
          let remaining=progress*length,tip=path[0];
          for(let j=0;j<4&&remaining>0;j++){
            const [x,y]=path[j],[u,w]=path[j+1],d=Math.hypot(u-x,w-y),part=Math.min(1,remaining/d);
            const a=x+part*(u-x),b=y+part*(w-y);
            L(x,y,a,b,ink,3);
            for(const [cx,cy,I] of wires){
              const i=x-176-50*cx,k=y-100-34*cy,h=a-176-50*cx,g=b-100-34*cy;
              sum+=I*Math.atan2(k*h-i*g,i*h+k*g)/(2*pi);
            }
            remaining-=d;tip=[a,b];
          }
          C(...tip,7,ink,bg,2);
        }
        for(const [x,y] of [[x1,y1],[x1,y2],[x2,y1],[x2,y2]])C(x,y,6,gold,bg,1);
        A(mx+sense*13,y1,mx-sense*13,y1,gold,3);A(mx-sense*13,y2,mx+sense*13,y2,gold,3);
        W(419,24,"マス "+area,blue,18); W(419,61,n+" 本",ink,18);
        R(376,88,94,95,bg,steel,8);
        W(423,112,tested&&progress<1?"∫B·dℓ/μ₀":"∮B·dℓ/μ₀",dim,17);
        W(423,152,tested?sign(progress===1?net:Math.round(sum*100)/100)+" A":"?",mint,20);
      }
    };
  });

  // Unlike a crossed-field selector, a common accelerating voltage does not give all ions the same speed.
  kit.field("mass-spec","3つの露光記録からイオン源を復元",v=>{
    const ref=v===1?1:0,step=v===2?-1:1,codes=["⁴⁰Ar","²⁴Mg"];
    const target=[[20.4,15.8,24.9],[40.7,22.3,24.9],[28.8,22.3,26.3]][v];
    const gap=d=>108+15*d;
    function scan([a,b,d]){
      const diameter=(k,l)=>Math.sqrt(10.364*[40,24][k]*l/[a,b][k]);
      return [diameter(0,d),diameter(1,d),diameter(ref,d+step)];
    }
    return {
      prompt:"静止した ⁴⁰Ar、²⁴Mg を 500 V/cm で d cm 加速し、0.2 T の磁場へ垂直に入れます。直径は "+
        target.slice(0,2).join("、")+" cm。"+(step>0?"d+1":"d−1")+" のとき "+codes[ref]+" "+target[2]+" cm、各 ±0.1 です。",
      hint:"電場は 500 V/cm で一定、運動エネルギーは電荷と電圧の積です。質量数 M、電荷 +ze では直径の2乗は約 10.364 Md/z（cm²）です。同じイオンの2乗の比で何を消せますか？",
      why:"同じ電圧では電荷が大きいほど速くなり、より急に曲がります。距離と両イオンの電荷を同時に2倍にしたとき、どの記録で見分けられますか？",
      axes:[...codes.map(label=>({label:label+" (+e)",choices:[1,2,3],start:0})),
        {label:"d (cm)",choices:series(2,6),start:1}],
      motion:{ms:3600,labels:["3 束が同時に出発","曲がる速さを比較","半周の直径を測る"]},
      gesture:"2つのイオンを押して電荷を変え、金色の電極を左右に動かします。3行目は連動し、白線は元の記録です。曲がる軌道は斜めから見た図です。",
      action:"重ねて露光",
      aim(x,y,[a,b],g){
        if(g.first)g.plate=x>=92&&x<233;
        if(g.plate)return [2,pick((x-108)/15-2,5)];
        if(g.first&&x<92&&y<131)return y<66?[0,a%3]:[1,b%3];
        return null;
      },
      judge(s){
        const data=scan(s),miss=data.findIndex((a,i)=>Math.abs(a-target[i])>.1);
        return [miss<0,"D = "+data.map(a=>a.toFixed(2)).join("、")+" cm。"+
          (miss<0?"2条件とも元の記録を再現しました。":miss===2?"最初の2本は一致しました。d/z を一定に保ち、d を変えます。":
          (data[miss]>target[miss]?"直径が大きすぎます。間隔を狭めるか電荷を増やします。":"直径が小さすぎます。間隔を広げるか電荷を減らします。"))];
      },
      draw({L,C,A,R,W,P,blue,mint,gold,ink,bg,steel,dim,violet},[a,b,d],tested,progress=1){
        const data=scan([a,b,d]);
        // Flight in the gap starts from rest. In units of the magnetic half-period,
        // gap time is 4d/(πD). The detector projects the semicircle obliquely.
        const paths=data.map((D,j)=>{
          const k=j===2?ref:j,m=[40,24][k],z=k?b:a;
          const turn=m/z,accel=4*(j===2?d+step:d)*turn/(pi*D);
          return {turn,accel};
        });
        const time=progress*Math.max(...paths.map(p=>p.turn+p.accel));
        for(let i=0;i<3;i++){
          const k=i<2?i:ref,y=33+i*67,x=gap(i===2?d+step:d),z=k?b:a,c=i===2?violet:k?mint:blue;
          R(9,y-23,77,46,bg,c,18);
          W(47,y,codes[k]+["⁺","²⁺","³⁺"][z-1],c,20);
          L(108,y-21,108,y+21,dim,4);
          R(110,y-18,x-110,36,"#193047","none",2);
          A(111,y,x-2,y,c,3);
          R(x-3,y-24,6,48,i===2?violet:gold,"none",1);
          C(x,y+19,5,i===2?violet:gold,bg,1);
          R(231,y-24,235,48,"#101f31",steel,6);
          for(let j=0;j<=5;j++)L(243+30*j,y+12,243+30*j,y+17,dim,1);
          const mark=243+3*target[i];
          L(mark,y-18,mark,y+18,ink,3);
          const {turn,accel}=paths[i],fraction=clip((time-accel)/turn,0,1);
          if(tested&&time<accel)C(108+(x-108)*(time/accel)**2,y,5,c,bg,1);
          if(tested&&time>=accel){
            const path=t=>[243+1.5*data[i]*(1-Math.cos(pi*t)),y-.30*data[i]*Math.sin(pi*t)];
            P(dots(28,t=>path(t*fraction)),c,2);
            C(...path(fraction),fraction>=1-1e-8?7:4,c,bg,1);
          }
          W(433,y,tested&&fraction>=1-1e-8?data[i].toFixed(1):"?",c,18);
        }
      }
    };
  });

  kit.field("hall-effect","プローブを回して磁場ベクトルを復元",v=>{
    const step=[90,60,120][v],axes=[0,step,2*step],rad=angle=>angle*pi/180;
    const target=[[-4,4.2,2],[7.93,1,-5.93],[-1.46,2,5.46]][v];
    const signal=([angle,B,zero])=>axes.map(n=>zero+2*B*Math.cos(rad(angle-n)));
    return {
      prompt:"法線成分 1 mT 当たり 2 mV 増えます。法線が "+axes.join("°、")+
        "° のとき測定値は "+target.join("、")+" mV です。平面内の磁場とゼロ点のずれを復元します。各 ±0.02 mV。",
      hint:["逆向きの測定値を平均します。その平均を引くと、どの2つの値から水平・鉛直成分がわかりますか？",
        "0° と 120° の単位ベクトルの和は 60° の単位ベクトルです。対応する電圧を足して中央の測定値を引くと何が残りますか？",
        "3本の法線は円を等分するので射影の和はゼロです。共通のずれを求め、最も値が大きいプローブで方向を絞ります。"][v],
      why:"プローブは法線方向の成分だけを測ります。磁場に図の面と垂直な成分があれば、この3つの測定値で検出できますか？",
      axes:[{label:"磁場の角度（°）",choices:series(0,330,30),rail:true},
        {label:"B (mT)",choices:[1,2,3,4],start:2},{label:"ゼロ点のずれ（mV）",choices:series(-2,2),start:2}],
      motion:{ms:3050,labels:["最初の法線で測定","第 2 の方向へ回転","3 方向の投影を比較"]},
      gesture:"右から反時計回りに測ります。金色の矢印は磁場、中央のつまみはゼロ点、白線は元の値です。",
      action:"回して測定",
      aim(x,y,[angle],g){
        if(g.first)g.part=x<201?0:x<270?1:2;
        if(g.part===1)return [2,4-pick((y-36)/32,5)];
        if(g.part!==0)return null;
        const r=Math.hypot(100-y,x-98),a=r<5?angle/30:Math.round(Math.atan2(100-y,x-98)*6/pi);
        return [[0,(a+12)%12],[1,pick(r/19-1,4)]];
      },
      judge(s){
        const data=signal(s),delta=data.map((a,k)=>a-target[k]);
        const ok=delta.every(d=>Math.abs(d)<=.02);
        return [ok,data.map(a=>fmt(Math.round(a*100)/100)).join("、")+" mV。"+
          (ok?"3つの射影と共通のずれが一致しました。":Math.max(...delta)-Math.min(...delta)<.03?
          "3点とも差は同じです。ゼロ点だけを動かします。":"共通のずれを求め、補正後の値が正になる向きへ矢印を回します。")];
      },
      draw({L,C,A,W,R,blue,gold,mint,violet,dim,steel,ink,bg},s,tested,progress=1){
        const [angle,B,zero]=s,cols=[mint,blue,violet],data=signal(s);
        const p=(r,a)=>[98+r*Math.cos(rad(a)),100-r*Math.sin(rad(a))];
        for(let r=19;r<=76;r+=19)C(98,100,r,"none",steel,1.5);
        for(let n=0;n<360;n+=30)L(...p(0,n),...p(82,n),steel,1);
        axes.forEach((n,k)=>{L(...p(0,n),...p(83,n),cols[k],2,true);C(...p(86,n),5,cols[k]);});
        if(tested){
          const active=2*step*progress,projected=19*B*Math.cos(rad(angle-active)),c=cols[Math.ceil(progress*2)];
          L(...p(-83,active),...p(83,active),dim,1.5,true);
          L(...p(B*19,angle),...p(projected,active),ink,1.5,true);
          A(98,100,...p(projected,active),c,4);
          C(...p(projected,active),5,c,bg,1);
        }
        A(98,100,...p(B*19,angle),gold,4);C(98,100,5,gold,bg,1);
        L(231,36,231,164,steel,6);
        for(let i=-2;i<=2;i++)C(231,100-32*i,4,dim);
        R(209,87-zero*32,44,26,gold,bg,6);
        W(231,100-zero*32,sign(zero),bg,18);
        for(let k=0;k<3;k++){
          const x=300+65*k,c=cols[k],base=100-5.7*zero,y=100-5.7*data[k],mark=100-5.7*target[k];
          R(x-19,39,38,122,bg,steel,5);
          L(x-18,100,x+18,100,steel,1.5);
          const sampled=tested&&2*progress>=k;
          if(sampled)L(x,base,x,y,c,11);
          L(x-17,base,x+17,base,gold,2);L(x-12,mark,x+12,mark,ink,3);
          W(x,19,sampled?fmt(Math.round(data[k]*100)/100):"?",c,17);
          W(x,181,axes[k]+"°",c,18);
        }
      }
    };
  });

  kit.field("cyclotron-frequency","ストロボ写真に隠れた周回を探す",v=>{
    const first=[78,300,234][v],last=60*(v+1),scale=[1.5,-1.5,2/3][v];
    const roll=a=>((a%360)+360)%360;
    function expose([sense,n]){
      const total=sense*360*n+(sense>0?last:last-360);
      return [roll(total/10),roll(total*scale)];
    }
    return {
      prompt:"低速イオンは右端から出発し、反時計回りを正とします。1、10 μs 後の角度は "+first+"°、"+last+"° です。向きと完了した周回数（≤4）を求め、"+
        ["磁場を 1.5 倍にした","磁場を反転して 1.5 倍にした","電荷を2倍、質量を3倍にした"][v]+"ときの 10 μs 後の角度を予測します。",
      hint:"時計回りは負の角度で表します。最終角度に周回分を加え、10で割って最初の写真と比べます。角速度の大きさは |q|B/m です。",
      why:"1枚の写真では周回数がわかりません。撮影間隔を短くすると周波数の候補を絞れます。入射速度だけを2倍にしたら角度と実際の半径はどう変わりますか？",
      axes:[{label:"回転方向",choices:[[1,"反時計回り"],[-1,"時計回り"]]},
        {label:"完了した周回数",choices:series(0,4)},{label:"新しい角度（°）",choices:series(0,330,30),rail:true}],
      motion:{ms:4000,mid:0.1,labels:["右端から出発","1 μs で撮影","10 μs と比較"]},
      gesture:"左の円盤で向き、中央のフィルムで周回数、右の金色の切り欠きで角度を設定します。白点は 1 μs、青点は 10 μs です。",
      action:"再露光で比較",
      aim(x,y,[sense],g){
        if(g.first)g.part=x<192?0:x<271?1:2;
        if(g.part===0)return g.first?[0,sense>0?1:0]:null;
        if(g.part===1)return [1,pick((y-28)/36,5)];
        if(Math.hypot(100-y,x-373)<15)return null;
        return [2,(Math.round(Math.atan2(100-y,x-373)*6/pi)+12)%12];
      },
      judge(s){
        const [early,gate]=expose(s);
        return [early===first&&gate===s[2],"1 μs → "+early+"°。"+
          (early!==first?"最初の写真を確認します。1周を加えても最初の写真では 1/10 周しか動きません。":
          gate!==s[2]?"周回数は合っています。磁場や比電荷を変えるときは、周回分にも同じ倍率をかけます。":
          "新しい条件で 10 μs → "+gate+"°、切り欠きを通過しました。")];
      },
      draw({L,C,P,W,A,R,blue,steel,mint,gold,dim,ink,bg},s,tested,progress=1){
        const [sense,n,target]=s,[early,a]=expose(s);
        const pt=(x,r,u)=>[x+r*Math.cos(u*pi/180),100-r*Math.sin(u*pi/180)];
        for(const x of [96,373]){
          C(x,100,68,bg,steel,2);
          for(let i=0;i<12;i++)L(...pt(x,61,30*i),...pt(x,77,30*i),i?steel:ink,i?2:3);
        }
        P(dots(28,u=>pt(96,68,u*(sense>0?last:last-360))),blue,3);
        C(...pt(96,68,last),7,blue);
        C(...pt(96,68,first),7,ink,bg,1);
        const total=sense*360*n+(sense>0?last:last-360);
        if(tested){
          const angle=progress*total;
          if(progress>=.1)C(...pt(96,55,early),6,mint,bg,1);
          C(...pt(96,68,angle),5,gold,bg,1);
          if(progress>=.1&&early===first)C(...pt(373,61,progress===1?a:angle*scale),8,mint,bg,2);
        }
        C(96,100,31,bg,gold,2);
        P(dots(28,u=>pt(96,20,sense*(270*u+90))),gold,3);
        A(...pt(96,20,-36*sense),...pt(96,20,0),gold,3);
        R(201,9,57,182,bg,steel,4);
        for(let k=0;k<5;k++){
          const y=28+36*k;
          R(210,y-14,39,28,k===n?gold:steel,"none",3);
          W(229,y,k,k===n?bg:ink,18);
          for(const x of [205,254])for(const dy of [-9,9])C(x,y+dy,2,dim);
        }
        P(dots(12,u=>pt(373,74,target+20*u-10)),gold,11);
        L(...pt(373,29,target),...pt(373,63,target),gold,2,true);
        if(tested)W(96,15,fmt(10*progress)+" μs",ink,17);
        W(373,100,target+"°",ink,19);
      }
    };
  });

  kit.field("photoelectric","4つの光パルスを振り分ける",v=>{
    // Photon energies in tenths of an eV, so equality tests are exact.
    const energies=[22,26,30,36],counts=[3,4,2,1],work=[20,24];
    function pulse(s){
      const N=[0,0],K=[0,0];
      let light=0;
      s.forEach((k,i)=>{
        if(!k)return;
        const n=counts[i],e=energies[i];
        light+=n*e;
        if(e>work[k-1]){N[k-1]+=n;K[k-1]+=n*(e-work[k-1]);}
      });
      return {N,K,light};
    }
    return {
      prompt:"各パルスは分割できません。A、B の仕事関数は 2、2.4 eV です。しきい値を超えると光子1個で電子1個が出て、余剰分は全て運動エネルギーになります。"+
        ["光は 21 eV 以内、両板の電子数を各4個以上で同じにします。","光は 20 eV 以内、両板の電子の総運動エネルギーを等しくし、各3個以上出します。",
        "全て点灯し、両板から合わせて電子7個、総運動エネルギー 4 eV を得ます。"][v],
      hint:"各行は光子1個のエネルギーと個数の積です。各パルスがそれぞれの素材から出せる電子数を考えます。運動エネルギーを求める際は電子1個ごとに仕事関数を引きます。",
      why:"光のエネルギーが同じでも、小さなエネルギーの光子に分けると電子が出ない場合があります。電子数が同じなら総運動エネルギーも同じですか？",
      axes:energies.map((e,i)=>({label:(e/10).toFixed(1)+" eV × "+counts[i],choices:[[0,"消灯"],[1,"A"],[2,"B"]]})),
      motion:{ms:2850,labels:["光子パルスを出す","光子が次々に到着","電子数と運動エネルギーを照合"]},
      gesture:"各光源を A か B にドラッグし、左に戻すと消灯します。押しても切り替えられます。N は電子数、K は総運動エネルギーです。",
      action:"同時に露光",
      aim(x,y,s,g){
        if(g.first){
          if(x>212){g.row=null;return null;}
          g.row=pick((y-25)/50,4);
          return [g.row,(s[g.row]+1)%3];
        }
        if(g.row==null)return null;
        if(Math.hypot(x-g.x,y-g.y)<8)return [g.row,(g.values[g.row]+1)%3];
        return [g.row,x<206?0:y<100?1:2];
      },
      judge(s){
        const {N,K,light}=pulse(s),active=s.every(Boolean),limit=[210,200,266][v];
        const ok=light<=limit&&(v===0?N[0]===N[1]&&N[0]>=4:
          v===1?K[0]===K[1]&&Math.min(...N)>=3:active&&Math.min(...N)>0&&N[0]+N[1]===7&&K[0]+K[1]===40);
        return [ok,"A/B：N = "+N.join("/")+" · K = "+K.map(k=>k/10).join("/")+" eV。光のエネルギー "+light/10+" eV。"+
          (ok?"電子数とエネルギーが一致しました。":light>limit?"光のエネルギーが上限を超えました。電子が出ない光に注目します。":
          v===2&&!active?"全ての光を接続します。1つだけしきい値を下回るようにできますか？":
          Math.min(...N)<[4,3,1][v]?"一方の電子が少なすぎます。光子のエネルギーがしきい値を超えていますか？":
          v===0?"光子数が等しくなるよう2組に分けます。":v===1?"光を入れ替えて、各板での電子1個の余剰エネルギーを変えます。":
          "電子が何個足りないか確認し、両板の仕事関数を比べます。")];
      },
      draw({C,L,R,A,W,blue,gold,mint,violet,bg,dim,ink,steel},s,tested,progress=1){
        const {N,K}=pulse(s),arrived=[0,0],kinetic=[0,0],colors=[gold,mint,blue,violet];
        s.forEach((k,i)=>{
          const y=25+50*i,c=colors[i];
          R(10,y-19,145,38,bg,c,8);W(82,y,energies[i]/10+" eV × "+counts[i],c,19);
          L(155,y,176,y,c,3);C(185,y,12,k?c:steel,bg,2);
          W(185,y,k?"AB"[k-1]:"×",k?bg:ink,17);
          if(k){
            const y2=49+102*(k-1)+7*(i-1.5);
            A(201,y,336,y2,c,2);
            for(let j=0;j<counts[i];j++){
              const length=Math.hypot(135,y2-y);
              const t=tested?(progress*318-j*35)/length:.1+j*.16;
              if(t>=0&&t<1)C(201+135*t,y+(y2-y)*t,4.5,c,bg,1);
              if(t>=1&&energies[i]>work[k-1]){
                arrived[k-1]++;
                kinetic[k-1]+=energies[i]-work[k-1];
              }
            }
          }else if(tested&&progress<.67){
            const h=progress/.67;
            L(163,y-10+5*h,163,y+10-5*h,dim,3);
          }
        });
        [mint,blue].forEach((c,k)=>{
          const y=49+102*k;
          R(341,y-40,125,80,"#142c3e",c,9);
          R(345,y-32,6,64,c,"none",3);
          W(408,y-25,"AB"[k]+" · "+work[k]/10+" eV",c,17);
          W(408,y,"N = "+(tested?(progress===1?N[k]:arrived[k]):"?"),ink,17);
          W(408,y+24,"K = "+(tested?(progress===1?K[k]:kinetic[k])/10:"?"),ink,17);
        });
      }
    };
  });

  kit.field("x-ray-tube","フィルムの波長目盛りを校正",v=>{
    const observed=[[18,38,29],[27.5,42.5,24.125],[22.5,47.5,28.5]][v];
    const pos=x=>53+x*5.6;
    const point=(a,b,pm)=>a+(pm-10)*(b-a)/40;
    const marks=([a,b,U])=>[62,31,U].map(kV=>point(a,b,1240/kV));
    return {
      prompt:"波長とフィルムの目盛りは直線関係です。62、31 kV と未知の管電圧で短波長端は順に "+observed.join("、")+
        " 目盛りです。10、50 pm の位置と管電圧を復元します。各 ±0.1 目盛り。",
      hint:"短波長端は 1240 を電圧（kV）で割った値（pm）です。2つの既知電圧から 1 pm 当たりの目盛り数を求めます。3つ目は両基準の外側にある場合もあります。",
      why:"原点と倍率の両方がずれる可能性があるので、直線を決めるには2点が必要です。中間に基準を追加すれば、フィルムの曲がりを誤差から見つけられますか？",
      axes:[{label:"10 pm（目盛り）",choices:series(8,20,2),rail:true,start:3},
        {label:"50 pm（目盛り）",choices:series(44,60,2),rail:true,start:4},
        {label:"未知の管電圧（kV）",choices:series(25,80,5),rail:true,start:2}],
      motion:{ms:2900,mid:0.6666666666666666,labels:["波長目盛りから投影","2 つの基準を照合","未知の管電圧を求める"]},
      gesture:"下の定規の両端を動かして校正し、3つ目のスペクトルの青点で管電圧を変えます。白線は元の短波長端です。",
      action:"3本を照合",
      aim(x,y,[a,b],g){
        if(g.first)g.part=y>=143?(x<pos((a+b)/2)?0:1):y>91?2:-1;
        const u=(x-53)/5.6;
        if(g.part===0)return [0,pick((u-8)/2,7)];
        if(g.part===1)return [1,pick((u-44)/2,9)];
        if(g.part===2){
          const pm=10+40*(u-a)/(b-a);
          return [2,pick((1240/Math.max(1,pm)-25)/5,12)];
        }
        return null;
      },
      judge(s){
        const m=marks(s),[a,b,c]=m.map((x,k)=>x-observed[k]),hit=d=>Math.abs(d)<=.1;
        const ok=hit(a)&&hit(b)&&hit(c);
        return [ok,"Δx = "+[a,b,c].map(d=>sign(Math.round(d*100)/100)).join("、")+" 目盛り。"+
          (ok?"3つの短波長端が一致しました。":!hit(a)||!hit(b)?Math.abs(a-b)<.1?
          "両基準のずれが同じです。定規全体を平行に動かします。":a>b?"両基準の間隔が狭すぎます。定規を伸ばします。":"両基準の間隔が広すぎます。定規を縮めます。":
          c>0?"目盛りは合っています。管電圧が低すぎて短波長端が右にずれています。":"目盛りは合っています。管電圧が高すぎて短波長端が左にずれています。")];
      },
      draw({L,A,P,R,C,W,blue,mint,gold,ink,bg,steel,dim},s,tested,progress=1){
        const [a,b,U]=s,m=marks(s);
        for(let k=0;k<3;k++){
          const y=27+44*k,x=pos(observed[k]),guess=pos(m[k]),c=k===2?blue:gold;
          W(30,y,[62,31,U][k],k===2?blue:ink,18);
          R(53,y-18,345,36,bg,steel,5);
          // Recorded film densities are illustrative. Only the short-wavelength edge is used.
          P([[x,y+13],...dots(28,t=>[x+(396-x)*t,y+13-26*(t*6)*Math.exp(1-t*6)]),[396,y+13]],
            dim,1,"#264965",true);
          L(x,y-15,x,y+15,ink,2.5);
          const t=clip(progress*3-k,0,1);
          if(tested&&t>0){
            const y0=146+(y-146)*t;
            L(guess,146,guess,y0,c,1.5,true);
            C(guess,y0,4,c,bg,1);
          }
          if(tested?t===1:k===2){
            L(guess,y-12,guess,y+12,c,3);
            C(guess,y-8,5,c,bg,1);
          }
          W(438,y,observed[k],ink,17);
        }
        const p=pos(a),q=pos(b);
        R(p,148,q-p,18,"#544832",gold,2);
        for(let j=1;j<8;j++){
          const x=p+(q-p)*j/8;
          L(x,149,x,j%2?155:162,gold,2);
        }
        for(const [x,n] of [[p,10],[q,50]]){
          C(x,157,9,gold,bg,1.5);W(x,182,n+" pm",gold,17);
        }
      }
    };
  });

  kit.field("ohms","同じ面積を持つ2つの負荷図",v=>{
    const emf=[12,12,24][v],r=[6,4,12][v],loads=[1,2,3,4,6,8,9,12,16,18,24,36];
    function read(R){
      const I=emf/(r+R),U=emf-I*r;
      return {I,U,P:I*U,eta:U/emf};
    }
    const point=(k,R)=>[37+240*k+172*read(R).eta,37+109*read(R).eta];
    return {
      prompt:emf+" V の電源の内部抵抗は "+r+" Ω です。A、B を別々につなぎ、負荷電力を等しくして A の電流を大きくします。"+
        ["各 4 W 以上、B の効率は 72% 以上です。","各 8 W、B の電圧は A の2倍以上です。","A、B の効率はそれぞれ 35%、60% 以上です。"][v]+
        "効率は端子電圧を起電力で割った値です。",
      hint:"横軸は端子電圧、縦軸は電流です。斜線上で縦長の長方形と同じ面積になる横長の長方形はどれですか？両者の電圧の和を調べます。",
      why:"異なる2点で負荷電力が等しいとき、端子電圧の和は起電力です。同じ大きさの放熱器を付けた場合、どちらの電源内部が過熱しやすいですか？",
      axes:["A","B"].map((d,k)=>({label:d+" (Ω)",choices:loads,rail:true,start:k?8:4})),
      motion:{ms:2750,labels:["A の電力を囲む","面積を保ち変形","B に重ねて比較"]},
      gesture:"両図の動作点を動かし、電圧と電流を変えます。明るい枠の面積は負荷電力です。再生時の金枠は面積を保ち、両軸に対する割合を入れ替えます。",
      action:"電力を測定",
      aim(x,y,s,g){
        if(g.first)g.k=x<240?0:1;
        const distances=loads.map(R=>{
          const [u,i]=point(g.k,R);
          return Math.hypot(u-x,i-y);
        });
        return [g.k,distances.indexOf(Math.min(...distances))];
      },
      judge([a,b]){
        const A=read(a),B=read(b),equal=a!==b&&a*b===r*r;
        const pass=[A.P>=4&&B.eta>=.72,Math.abs(A.P-8)<1e-9&&B.U>=2*A.U,A.eta>=.35&&B.eta>=.60-1e-12][v];
        const ok=equal&&a<b&&pass;
        return [ok,"A/B：P = "+[A,B].map(d=>fmt(d.P)).join("/")+" W · η = "+
          [A,B].map(d=>fmt(100*d.eta)).join("/")+"%。"+
          (ok?"同じ電力で B は内部抵抗の損失が小さくなりました。":a>=b?"左の図を右より高くして、異なる電流にします。":
          !equal?"両図を比較し、斜線の中点に対して対称になるように片方を移します。":
          v===0?A.P<4?"電力が小さすぎます。中点に近づけます。":"右の図を広げて B の効率を上げます。":
          v===1?"電力は同じです。両点から中点までの距離を変え、面積を目標に合わせます。":
          A.eta<.35?"左の図を広げて A の効率を上げます。":"右の図を広げて B の効率を上げます。")];
      },
      draw({L,R,C,W,A,steel,dim,mint,blue,ink,bg,gold},s,tested,progress=1){
        L(240,18,240,181,steel,2);
        s.forEach((Rload,k)=>{
          const x=37+240*k,[u,i]=point(k,Rload),c=k?blue:mint;
          for(let j=1;j<4;j++){
            L(x+43*j,37,x+43*j,146,steel,1,true);
            L(x,37+27.25*j,x+172,37+27.25*j,steel,1,true);
          }
          R(x,i,u-x,146-i,k?"#18426a":"#16473f",c,1);
          A(x,146,x+184,146,dim,2);A(x,146,x,30,dim,2);
          L(x,37,x+172,146,ink,2);
          for(const r of loads)C(...point(k,r),3.5,ink,bg,1);
          C(u,i,8,c,bg,2);
          W(x,16,emf/r+" A",dim,17);W(x+108,17,"AB"[k]+" · "+Rload+" Ω",c,18);
          W(x+158,172,emf+" V",dim,17);
          W(x+43,174,tested?fmt(read(Rload).P)+" W":"P = ?",gold,18);
        });
        if(tested){
          // Interchange normalized U and I while preserving the power area.
          const a=read(s[0]).eta,w=a**(1-progress)*(1-a)**progress,h=a*(1-a)/w;
          const x=37+240*progress,y=146-109*h;
          R(x,y,172*w,109*h,"none",gold,1);
          C(x+172*w,y,4,gold,bg,1);
        }
      }
    };
  });

  kit.field("rl-transient","エネルギーの分配を時間窓で調べる",v=>{
    const current=t=>1-Math.exp(-t/100); // A; t in ms, tau = L/R = 100 ms
    function energy([t,d]){
      const a=current(t),b=current(t+d),mag=500*(b*b-a*a);
      const supply=10*(d-100*(b-a));
      return {mag,heat:supply-mag,b};
    }
    return {
      prompt:"10 V、10 Ω、1 H の直列回路を電流ゼロから接続します。記録を切り出し、"+
        ["磁気エネルギーの増加を 200 ± 5 mJ、終了時の電流を 0.75 A 以下にします。","磁気エネルギーの増加とジュール熱を各 80 mJ 以上、差を 3 mJ 以内にします。",
          "磁気エネルギーの増加を 140 ± 3 mJ、ジュール熱をその2〜3倍にします。"][v],
      hint:"t を ms で表すと I = 1−exp(−t/100) A です。緑は 10I(1−I)、赤は 10I² の電力です。窓内の曲線下の面積を比べると、初期はどちらが優勢ですか？",
      why:"緑の面積は両端の ½LI² の差です。電流が定常値に近づくと、電源からの供給がほぼ全て熱に変わるのはなぜですか？",
      axes:[{label:"開始点（ms）",choices:series(0,150,10),rail:true,start:3},
        {label:"窓の幅（ms）",choices:series(10,160,10),rail:true,start:5}],
      motion:{ms:2700,labels:["区間内をゼロから積算","前半の面積を比較","全区間のエネルギーを照合"]},
      gesture:"上の棒で窓全体を動かし、曲線上で右端を調整します。緑は蓄積、赤は発熱に使われる電力です。",
      action:"区間を積分",
      aim(x,y,[t],g){
        if(g.first)g.move=y<53;
        if(g.move){
          const a=g.values[0],inside=g.x>=36+a&&g.x<=36+a+g.values[1];
          return [0,pick((inside?a+x-g.x:x-36)/10,16)];
        }
        return [1,pick((x-36-t)/10-1,16)];
      },
      judge(s){
        const {mag,heat,b}=energy(s),difference=heat-mag;
        const ok=[Math.abs(mag-200)<=5&&b<=.75,
          Math.min(mag,heat)>=80&&Math.abs(difference)<=3,
          Math.abs(mag-140)<=3&&heat>=2*mag&&heat<=3*mag][v];
        return [ok,"ΔU = "+mag.toFixed(1)+" mJ · Q = "+heat.toFixed(1)+" mJ · I₂ = "+b.toFixed(3)+" A。"+
          (ok?"指定のエネルギー配分を記録できました。":v===0&&b>.75?"終了時の電流が大きすぎます。右端を早めます。":
          v===1&&Math.min(mag,heat)<80?"少なくとも一方のエネルギーが不足しています。窓を広げます。":
          (v===1&&difference>3)||(v===2&&heat>3*mag)?"赤の割合が高すぎます。早い時刻に移します。":
          (v===1&&difference< -3)||(v===2&&heat<2*mag)?"赤の割合が低すぎます。遅い時刻に移します。":
          mag<(v===0?200:140)?"蓄積量が不足しています。窓を広げます。":"蓄積量が大きすぎます。窓を狭めます。")];
      },
      draw({L,R,W,C,P,blue,red,mint,dim,steel,ink,gold,bg},s,tested,progress=1){
        const [t,d]=s,width=d*progress,{mag,heat}=energy([t,width]),x=36+t,z=x+d;
        R(x,35,d,115,"#1a3446","none",0);
        for(let i=0;i<4;i++){
          L(36+100*i,35,36+100*i,154,steel,1,true);
          W(i===3?317:36+100*i,175,i===3?"300 ms":i*100,dim,17);
        }
        for(const [k,c] of [[1,red],[0,mint]]){
          const point=u=>{const i=current(u);return [36+u,150-120*i*(k?i:1-i)];};
          if(tested)P([[x,150],...dots(40,f=>point(t+f*width)),[x+width,150]],c,1,k?"#532d37":"#18564e",true);
        }
        for(const [k,c] of [[1,red],[0,mint]]){
          P(dots(70,f=>{const i=current(310*f);return [36+310*f,150-120*i*(k?i:1-i)];}),c,3);
        }
        L(36,35,36,150,dim,2);L(36,150,346,150,dim,2);
        W(15,30,"10",dim,17);W(15,55,"W",dim,17);W(15,90,"5",dim,17);
        for(const a of [x,z])L(a,29,a,150,gold,2,true);
        R(x,13,d,15,gold,"none",4);C(z,149,7,gold,bg,1);
        if(tested){
          const i=current(t+width);
          L(x+width,33,x+width,149,ink,1.5);
          C(x+width,150-120*i*i,5,red,bg,1.5);
          C(x+width,150-120*i*(1-i),5,mint,bg,1.5);
        }
        R(359,12,110,176,bg,steel,10);
        W(414,34,"ΔU (mJ)",mint,17);W(414,70,tested?mag.toFixed(1):"?",ink,21);
        W(414,114,"Q (mJ)",red,17);W(414,149,tested?Math.max(0,heat).toFixed(1):"?",ink,21);
      }
    };
  });

  kit.field("rlc-resonance","2つの周波数の電圧ベクトルを合成",v=>{
    const scale=[2,.5,2][v],target=[[5,11.4],[5,12.85],[6.71,3]][v];
    function read([a,b],f){
      const L=a*f,C=b/f,d=L-C;
      return {L,C,d,U:Math.hypot(3,d)};
    }
    return {
      prompt:"直列 RLC で電流の実効値はどちらも 1 A、抵抗の電圧は 3 V です。元の周波数で電源は "+target[0]+" V。"+
        ["電流は遅れます。周波数を2倍にすると ","電流は進みます。周波数を半分にすると ","電流は進みます。周波数を2倍にすると共振し、"][v]+target[1]+
        " V です。元の周波数でのコイルとコンデンサーの電圧を復元します。各 ±0.02 V。",
      hint:"抵抗の電圧は電流と同じ向きです。コイルは上向き、コンデンサーは下向きで、差が直角三角形のもう一辺です。周波数を2倍にするとどちらが2倍になり、どちらが半分になりますか？",
      why:"電流一定で周波数を上げると、誘導リアクタンスは増え、容量リアクタンスは減ります。共振時の電源は 3 V ですが、各素子の電圧はそれを超えられますか？",
      axes:[{label:"コイル電圧（V）",choices:series(1,8),rail:true,start:3},
        {label:"コンデンサー電圧（V）",choices:series(1,8),rail:true,start:3}],
      motion:{ms:2800,labels:["抵抗の電圧から開始","コイルの電圧を加える","コンデンサーの電圧を合成"]},
      gesture:"左図で緑の矢印を上へ、緑の先から青の矢印を下へ動かします。金色は電源、右図は半分の縮尺です。",
      action:"定電流で測定",
      aim(x,y,[a],g){
        if(g.first)g.part=x<108?0:x<235?1:2;
        if(g.part===0)return [0,pick((100-y)/10-1,8)];
        if(g.part===1)return [1,pick((y-100)/10+a-1,8)];
        return null;
      },
      judge(s){
        const a=read(s,1),b=read(s,scale),match=(d,i)=>Math.abs(d.U-target[i])<=.02;
        const phase=v===0?a.d>0:a.d<0,ok=phase&&match(a,0)&&match(b,1);
        return [ok,"U = "+a.U.toFixed(2)+" / "+b.U.toFixed(2)+" V。"+
          (ok?"両周波数で電圧ベクトルが閉じました。":!phase?
          (v===0?"電流が遅れるため、コイルの矢印が長くなります。":"電流が進むため、コンデンサーの矢印が長くなります。"):
          !match(a,0)?"両矢印の長さの差を変え、左図の金色のベクトルを目標に合わせます。":
          "左図は一致しました。両矢印を同じ電圧分だけ増減して右図を確認します。")];
      },
      draw({L,W,C,A,steel,mint,gold,blue,dim,ink,bg},s,tested,progress=1){
        L(237,13,237,187,steel,2);
        const time=tested?progress:1;
        [1,scale].forEach((f,k)=>{
          const {L:up,C:down,d,U}=read(s,f),unit=k?5:10,x=k?309:92,o=x-unit*3,q=x+32;
          const top=100-up*unit,end=100-d*unit;
          L(o-30,100,q+14,100,steel,1.5,true);
          A(o,100,x,100,ink,3);
          const y1=100-(100-top)*Math.min(2*time,1),y2=top+(end-top)*clip((time-.5)/.35,0,1);
          if(time>0){A(x,100,x,y1,mint,4);C(x,y1,k?3:6,mint,bg,1);}
          if(time>=.5){
            L(x,top,q,top,mint,1.5,true);A(q,top,q,y2,blue,4);
            L(q,y2,x,y2,blue,1.5,true);C(q,y2,k?3:6,blue,bg,1);
          }
          if(tested&&time>.85){
            const h=(time-.85)/.15;
            A(o,100,o+(x-o)*h,100+(end-100)*h,gold,3);
          }
          const t=k?417:184;
          W(t,23,f===1?"f":f===2?"2f":"f/2",dim,18);
          W(t,60,"L "+up+" V",mint,18);
          W(t,104,tested&&time>.98?U.toFixed(2)+" V":"U ?",gold,19);
          W(t,146,"C "+down+" V",blue,18);
          W(t,177,"R 3 V",ink,17);
        });
      }
    };
  });

  kit.field("electric-potential","3個の金属球に電荷を分配",v=>{
    const radii=[1,2,3],initial=[[12,0,0],[8,-6,4],[-2,-10,-6]][v];
    function share(s){
      const q=initial.slice();
      return s.map(a=>{
        const b=(a+1)%3,ratio=(q[a]+q[b])/(radii[a]+radii[b]);
        const flow=q[a]-ratio*radii[a];
        q[a]=ratio*radii[a];q[b]=ratio*radii[b];
        return {q:q.slice(),V:q.map((n,k)=>900*n/radii[k]),flow};
      });
    }
    return {
      prompt:"十分離れた A、B、C 球の半径は 1、2、3 cm、初期電荷は "+initial.map(sign).join("、")+
        " nC です。2球をつないで等電位になったら離す操作を3回行います。"+
        ["最後に A、B を等電位、B、C を同じゼロ以外の電荷にします。","最後に A を −900 V、B と C を同じ正の電位にします。",
          "最後に最高電位と最低電位の差を 120 V 以内にします。"][v],
      hint:"半径 r を cm、電荷 q を nC とすると表面電位は 900q/r V です。毎回2球の電荷の和を半径の比で分けます。最後に等電位になる球から逆算します。",
      why:"2球をつなぐと等電位になりますが、前の平衡が崩れることもあります。3通りの組を順に何度もつなぐと、電荷の比は何に近づきますか？",
      axes:[1,2,3].map(i=>({label:i+" →",start:[1,0,2][i-1],choices:[[0,"A—B"],[1,"B—C"],[2,"C—A"]]})),
      motion:{ms:3900,labels:["初めの電位を比較","2 回目の電荷移動","3 回目の等電位"]},
      gesture:"各行で球から別の球へドラッグするか、押して配線を切り替えます。上から順に接続し、測定後に電位（V）と正電荷の移動方向を示します。",
      action:"順に接続",
      aim(x,y,s,g){
        const j=pick((x-66)/141,3);
        if(g.first){g.row=pick((y-41)/66,3);g.src=j;return [g.row,(s[g.row]+1)%3];}
        if(j===g.src)return [g.row,(g.values[g.row]+1)%3];
        return [g.row,j+g.src===3?1:j+g.src===2?2:0];
      },
      judge(s){
        const {q,V}=share(s)[2],gap=Math.max(...V)-Math.min(...V);
        const ok=[Math.abs(V[0]-V[1])<1e-6&&Math.abs(q[1]-q[2])<1e-6&&Math.abs(q[1])>1e-6,
          Math.abs(V[0]+900)<1e-6&&Math.abs(V[1]-V[2])<1e-6&&V[1]>0,gap<=120+1e-6][v];
        return [ok,"Q ≈ "+q.map(n=>n.toFixed(2)).join("、")+" nC · ΔV ≈ "+fmt(gap)+" V。"+
          (ok?"最終的な電荷分布が一致しました。":v===0?"半径の違う球では電荷が同じでも等電位とは限りません。最後につなぐ球に注目します。":
          v===1?"A は最後に負の電荷を持ちます。最後に A をつなぐときの2球の合計電荷の符号を確認します。":
          "大きな電位差を解消してから、3個目の球で再分配します。")];
      },
      draw({L,A,W,C,R,gold,mint,blue,steel,dim,red,bg,ink},s,tested,progress=1){
        const states=share(s);
        s.forEach((a,i)=>{
          const {flow,q}=states[i],b=(a+1)%3,y=41+66*i,x=66+141*a,z=66+141*b;
          const fraction=clip(progress*3-i,0,1),seen=tested&&progress*3>=i;
          const before=i?states[i-1].q:initial,V=q.map((n,j)=>900*(before[j]+(n-before[j])*fraction)/radii[j]);
          if(i)L(10,y-38,468,y-38,steel,1);
          W(20,y,i+1,dim,17);
          const wire=seen&&fraction<1?ink:tested?dim:gold;
          L(x,y,x,y-28,wire,3);L(z,y,z,y-28,wire,3);
          L(x,y-28,z,y-28,wire,3);
          if(seen&&Math.abs(flow)>1e-6){
            const mid=(x+z)/2,d=13*Math.sign((z-x)*flow);
            A(mid-d,y-28,mid+d,y-28,gold,3);
            if(fraction<1)C(x+(z-x)*(flow>0?fraction:1-fraction),y-28,6,red,bg,1);
          }
          for(let k=0;k<3;k++){
            const cx=66+141*k,c=seen?(V[k]<0?blue:V[k]>0?red:dim):mint;
            C(cx,y,11+4*k,c,bg,1);W(cx,y,"ABC"[k],bg,17);
            W(cx+66,y,seen?Math.round(V[k]):"?",ink,18);
          }
        });
      }
    };
  });

  kit.field("coil-torque","回転コイルの通電区間を描く",v=>{
    const budget=[2,4.5,6][v],cos=a=>Math.cos(a*pi/180);
    function work([start,span,I]){
      const end=start+span,exact=I*(cos(start)-cos(end)),net=Math.abs(exact)<1e-12?0:exact;
      const crossing=start<180&&end>180;
      const positive=crossing?I*(cos(start)+1):start<180?net:
        end>360?I*(1-cos(end)):0;
      return {positive,net,heat:I*I*span/180,crossing};
    }
    return {
      prompt:"1 Ω のコイルを外力で 180°/s に保ち、1回転に1区間だけ通電します。トルクは I sinθ mN·m、1回転の発熱上限は "+
        budget+" J。"+["磁力の仕事を 2.7 mJ 以上にします。","磁力により機械的エネルギーを 4 mJ 以上吸収させます。",
        "先に 1.5 mJ 以上の正の仕事、次に負の仕事をさせて、正味の仕事をゼロにします。"][v],
      hint:"θ₁ から θ₂ までの磁力の仕事は I(cosθ₁−cosθ₂) mJ です。面積には正負がありますが、発熱は打ち消し合いません。通電時間に I² を掛けるとジュール熱です。",
      why:"磁力の仕事は電流に比例し、発熱は電流の2乗に比例します。トルクが大きい区間に移せば、より少ない発熱で同じ仕事ができますか？",
      axes:[{label:"開始角（°）",choices:series(0,330,30),rail:true},
        {label:"通電角（°）",choices:series(30,180,30),start:2},{label:"I (A)",choices:[1,2,3]}],
      motion:{ms:3150,labels:["通電の始点へ回転","前半の仕事を測る","符号付き面積を集計"]},
      gesture:"右を 0° とし、円周に反時計回りで通電区間を描きます。中央で電流を変えます。右図は1回転の磁気トルクです。",
      action:"1回転を試す",
      aim(x,y,[a,d,I],g){
        const n=(Math.round(Math.atan2(100-y,x-102)*6/pi)+12)%12;
        if(g.first){
          if(x>207)return null;
          if(Math.hypot(x-102,y-100)<43)return [2,I%3];
          g.begin=n;
          return [[0,n],[1,0]];
        }
        if(g.begin==null)return null;
        const len=(n-g.begin+12)%12;
        return [[0,g.begin],[1,clip(len,1,6)-1]];
      },
      judge(s){
        const {net,heat,positive,crossing}=work(s),cool=heat<=budget;
        const ok=cool&&[net>=2.7,net<=-4+1e-9,crossing&&positive>=1.5-1e-9&&Math.abs(net)<1e-9][v];
        return [ok,"W⁺ = "+positive.toFixed(2)+" mJ · W = "+fmt(net)+" mJ · Q = "+fmt(heat)+" J。"+
          (ok?"磁力の仕事と発熱が両方とも条件を満たしました。":!cool?"発熱が大きすぎます。通電区間を短くするか、電流を下げます。":
          v===0?"正のトルクが大きい領域をより多く含めます。":v===1?"トルクが負の側を探し、赤の面積を増やします。":
          !crossing?"通電中に正のトルクから負のトルクへ移るようにします。":positive<1.5?"正の仕事が不足しています。緑の面積を広げます。":
          "区間の長さを保ち、正負の面積が等しくなるまでずらします。")];
      },
      draw({L,C,A,P,W,mint,red,steel,ink,gold,bg,dim,blue},s,tested,progress=1){
        const [a,d,I]=s,pt=(r,n)=>[102+r*cos(n),100-r*Math.sin(n*pi/180)];
        C(102,100,74,bg,steel,15);
        for(let i=0;i<12;i++)L(...pt(63,30*i),...pt(85,30*i),i?dim:ink,i?2:4);
        P(dots(30,t=>pt(74,a+d*t)),gold,12);
        C(...pt(74,a),8,gold,bg,2);C(...pt(74,a+d),7,blue,bg,2);
        A(...pt(51,a+d/2-14),...pt(51,a+d/2+14),ink,2);
        C(102,100,32,bg,gold,2);W(102,100,I+" A",gold,19);
        const p=u=>[220+u*2/3,84-18*I*Math.sin(u*pi/180)];
        if(tested){
          const angle=a+d*progress;
          L(...pt(38,angle),...pt(76,angle),ink,2);
          C(...pt(74,angle),6,ink,bg,1);
        }
        L(220,84,460,84,steel,2);L(340,22,340,147,steel,1,true);
        P(dots(60,t=>p(360*t)),steel,2);
        for(let j=0;j<d;j+=30){
          const u=(a+j)%360,c=u<180?mint:red,path=dots(6,t=>p(u+30*t));
          const swept=clip(d*progress-j,0,30);
          if(tested&&swept>0)P([[p(u)[0],84],...dots(6,t=>p(u+swept*t)),[p(u+swept)[0],84]],c,1,u<180?"#143f36":"#572d3b",true);
          P(path,c,3);
        }
        if(tested){
          const u=(a+d*progress)%360;
          C(...p(u===0&&progress>0?360:u),5,ink,bg,1);
        }
        W(340,174,tested?"W = "+fmt(work([a,d*progress,I]).net)+" mJ":"W = ?",ink,18);
      }
    };
  });

  kit.field("eddy-current","渦電流ブレーキの配置",v=>{
    const screen=4;
    function trip([x,d,b]){
      const slope=2*b,mid=8-slope*clip(screen-x,0,d),exit=8-slope*d;
      const time=exit>0?x/8+Math.log(8/exit)/slope+(8-x-d)/exit:null;
      const heat=.25*(64-exit*exit);
      return {mid,exit,time,heat};
    }
    return {
      prompt:"0.5 kg の台車が 8 m の水平路に 8 m/s で入ります。磁場区間だけで抵抗力 −bv（SI）を受けます。"+
        ["出口を 4 m/s、所要時間を 1.44 ± 0.01 s にします。",
        "中点は 5 m/s、出口は 2 m/s、区間 1 m 当たりの平均吸熱量は 4 J 以下です。",
        "中点を 3 m/s とし、台車が 5.5 m 地点に限りなく近づいても磁場区間を抜けないようにします。"][v],
      hint:"ma = mv dv/dx から、区間内を 1 m 進むごとに速さは 2b m/s 減ります。時間に対しては指数関数的に減少します。磁場区間を後ろにずらすと、どの速さで走る距離が増えますか？",
      why:"区間の位置は到着時刻を変え、区間の長さと抵抗は通過の可否を決めます。区間を平行移動しても総吸熱量が変わらない条件は何ですか？",
      axes:[{label:"磁気ブレーキの始点（m）",choices:series(0,4,.5),rail:true,start:2},
        {label:"区間の長さ（m）",choices:[1,2,3,4],start:1},{label:"b (kg/s)",choices:[.25,.5,.75,1],start:1}],
      motion:{ms:3250,labels:["台車が原点から出発","減速と間隔を追う","0.2 秒ごとの間隔を比較"]},
      gesture:"金色の始点と青い終点を動かし、下で減衰係数を変えます。試走後の白点は 0.2 s ごとの位置です。",
      action:"試走して測定",
      aim(x,y,[a,d],g){
        if(g.first)g.part=y>140?2:x<32+52*(a+d/2)?0:1;
        if(g.part===2)return [2,pick((x-100)/106,4)];
        if(g.part===0)return [0,pick((x-32)/26,9)];
        return [1,pick((x-32)/52-a-1,4)];
      },
      judge(s){
        const {mid,exit,time,heat}=trip(s),average=heat/s[1];
        const ok=[exit===4&&Math.abs(time-1.44)<=.01,mid===5&&exit===2&&average<=4,!exit&&mid===3][v];
        return [ok,"中点 "+mid+" m/s。"+(time?"出口 "+exit+" m/s · "+time.toFixed(3)+" s。":"通過できません。")+
          "Q/L = "+fmt(average)+" J/m。"+
          (ok?"軌跡が速度と制動の条件を満たしました。":v===2&&exit?"まだ通過できます。b を増やすか、区間を伸ばします。":
          v===1&&average>4?"発熱が集中しています。より長い区間に減速を分散させます。":
          v!==2&&exit!==[4,2][v]?"まず抵抗係数と区間の長さの積で出口の速さを調整します。":
          v===0?"出口の速さは合っています。区間を移動して高速と低速の距離を変えます。":"始点を移動し、中点までに減速する距離を変えます。")];
      },
      draw({L,P,C,W,R,ink,steel,dim,mint,gold,blue,red,bg},s,tested,progress=1){
        const [a,d,b]=s,{time}=trip(s),x=32+52*a,z=x+52*d;
        P([[22,60],[458,60],[470,95],[10,95]],dim,1,"#173249",true);
        R(10,95,460,11,steel,"none",2);
        R(x,55,z-x,43,"#294956",mint,2);
        for(let i=0;i<d*2;i++){
          const u=x+26*i+3;
          R(u,56,20,10,red,"none",2);R(u,87,20,10,blue,"none",2);
        }
        for(let i=0;i<=8;i++){
          const u=32+52*i;
          L(u,104,u,111,dim,1);
          if(i%2===0)W(u,127,i+" m",ink,17);
        }
        L(240,28,240,103,ink,1.5,true);
        L(x,27,x,103,gold,3);C(x,27,9,gold,bg,1);
        L(z,27,z,103,blue,3);C(z,27,9,blue,bg,1);
        W(26,169,"b",dim,18);
        for(let i=0;i<4;i++){
          const u=100+106*i,n=(i+1)/4;
          R(u-46,150,92,37,b===n?mint:bg,steel,6);W(u,168,n,b===n?bg:ink,18);
        }
        if(tested){
          const inside=time?Math.log(8/(8-2*b*d))/(2*b):Infinity;
          const position=u=>{
            const t=u-a/8;
            return t<=0?8*u:t<=inside?a+4/b*(1-Math.exp(-2*b*t)):a+d+(t-inside)*(8-2*b*d);
          };
          const elapsed=progress*(time||3.2);
          for(let k=0;k*.2<elapsed;k++)C(32+52*position(k*.2),76,4,ink,bg,1);
          const u=32+52*position(elapsed);
          R(u-10,69,20,14,gold,bg,4);
          C(u-6,84,3,bg,ink,1);C(u+6,84,3,bg,ink,1);
        }
      }
    };
  });

  kit.field("dc-motor","クレーンの歯車と巻胴を選ぶ",v=>{
    const loads=[[20],[30],[40,10]][v];
    function lift([teeth,r],F){
      const arm=.01*r*12/teeth,I=F*r*12/(10*teeth);
      return {I,speed:(12-I)*arm/.1,turns:100/(pi*r),eta:(12-I)/12};
    }
    return {
      prompt:"12 V の直流モーターで抵抗は 1 Ω、両定数は 0.1（SI）です。12歯で駆動する理想伝動で 2 m 等速で巻き上げます。"+
        ["20 N で 1.60 ± 0.01 m/s、5 A 以下、7〜8回転です。",
        "30 N で 1.10 m/s 以上、効率 60% 以上、8回転以下です。",
        "40、10 N でそれぞれ 0.8、1.6 m/s 以上です。上限は 7 A、7回転です。"][v],
      hint:"従動歯数を12で割ると減速比です。巻胴の半径（m）を減速比で割ると有効な腕の長さ a です。0.1I = Fa、0.1ω = 12−I、ロープ速度は aω です。巻数には実際の半径を使います。",
      why:"巻胴を大きくすると1回転で巻く長さは増えますが、負荷でモーターは遅くなります。巻胴の半径と従動歯数を同時に2倍にするとロープ速度と巻数はどうなりますか？",
      axes:[{label:"従動歯数",choices:series(12,42,6),start:2},
        {label:"巻胴の半径（cm）",choices:series(1,7),rail:true,start:1}],
      motion:{ms:3050,mid:0.4,labels:["負荷とトルクを比較","巻き上げの限界を確認","定速の 20 ms を見る"]},
      gesture:"左の歯車をタップして従動輪を交換し、右のドラムの中心から外にドラッグして半径を変えます。破線は同軸、I はつり合いに必要な電流です。下の白線は拘束電流の上限です。",
      action:"試しに吊る",
      aim(x,y,[teeth],g){
        if(g.first)g.gear=x<235;
        if(g.gear)return g.first?[0,((teeth-12)/6+1)%6]:null;
        return [1,pick(Math.hypot(x-309,y-77)/8-1,7)];
      },
      judge(s){
        const {turns,I,speed,eta}=lift(s,loads[0]),other=lift(s,10).speed;
        if(speed<=0)return [false,"負荷とのつり合いに "+fmt(I)+" A 必要で、巻き上げられません。ドラムを細くするか従動輪の歯数を増やします。"];
        const ok=[Math.abs(speed-1.6)<=.01&&I<=5&&turns>=7&&turns<=8,
          speed>=1.1&&eta>=.6-1e-12&&turns<=8,speed>=.8&&other>=1.6&&I<=7&&turns<=7][v];
        return [ok,fmt(speed)+(v===2?" / "+fmt(other):"")+" m/s · "+fmt(I)+" A · η = "+fmt(eta*100)+"% · "+fmt(turns)+" 回転。"+
          (ok?"巻数とモーターの動作点が条件を満たしました。":turns>(v===2?7:8)?"巻数が多すぎます。巻胴を大きくします。":
          v===0&&turns<7?"巻数が少なすぎます。巻胴を小さくします。":I>[5,4.8,7][v]?"電流が大きすぎます。従動歯数を増やして負荷を軽くします。":
          "歯数を変えたときの回転速度と、1回転で巻く長さを比べます。")];
      },
      draw({L,C,W,P,R,blue,gold,steel,dim,mint,bg,ink},s,tested,progress=1){
        const [teeth,r]=s,rad=teeth*1.75,x=60+rad,t=8*r;
        const obj=lift(s,loads[0]),moving=tested&&obj.speed>0;
        // The gear close-up shows a 20 ms interval at steady speed, not startup.
        const dt=moving?.02*clip((progress-.4)/.6,0,1):0,motor=dt*(12-obj.I)/.1;
        const wind=-motor*12/teeth,height=-wind*t;
        function gear(u,n,color,shift,angle){
          const outline=[];
          for(let j=0;j<n;j++)for(const h of [-.38,-.2,.2,.38]){
            const a=(j+h+shift)*2*pi/n+angle,radius=n*1.75+(Math.abs(h)<.3?2:-3);
            outline.push([u+radius*Math.cos(a),91+radius*Math.sin(a)]);
          }
          P(outline,color,1.5,steel,true);C(u,91,n*1.75*.7,bg,color,2);
          C(u+n*1.45*Math.cos(angle),91+n*1.45*Math.sin(angle),2.5,ink);
          W(u,91,n,color,17);
        }
        L(x,91,309,77,dim,3,true);
        gear(39,12,blue,0,motor);gear(x,teeth,gold,.5,wind);
        C(309,77,62,bg,steel,2);
        C(309,77,t,"#234962",mint,3);
        for(let j=1;j<r;j++)C(309,77,8*j,"none",steel,2);
        L(309,77,309+t*Math.cos(wind),77+t*Math.sin(wind),gold,3);C(309,77,5,gold,bg,1);
        const y=77-t;
        C(422,y+10,10,bg,dim,2);
        L(309,y,422,y,ink,2);
        P(Array.from({length:12},(_,j)=>[422+10*Math.sin(pi*j/22),y+10-10*Math.cos(pi*j/22)]),ink,2);
        L(432,y+10,432,151-height,ink,2);
        R(398,151-height,68,38,gold,bg,5);W(432,170-height,loads[0]+" N",bg,17);
        if(tested){
          // Compare I required at the shaft with the motor's 12 A stall limit.
          const level=obj.I*clip(progress/(moving?.4:1),0,1);
          L(20,183,216,183,steel,6);
          L(20,183,20+7*level,183,level>12?gold:mint,6);
          L(104,173,104,193,ink,2);
          W(52,157,"12 A",ink,17);L(75,163,104,173,dim,1.5);
        }
        W(306,155,"v "+(tested?Math.max(0,obj.speed).toFixed(2):"?")+" m/s",mint,18);
        W(306,181,"I "+(tested?fmt(obj.I):"?")+" A",blue,18);
      }
    };
  });

  kit.field("biot-savart-axis","床下の円形コイルを探す",v=>{
    const goal=[[64.34,21.45,8.42],[12.63,9.98,5.22],[32.97,-14.39,14.3]][v],h=[0,3,6];
    function readings([r,d,n]){
      const B=z=>20*pi*n*r*r/(r*r+(z+d)**2)**1.5;
      return h.map((z,i)=>v===1?B(z)-B(z+2):B(z)*(v===2?[1,-1,2][i]:1));
    }
    return {
      prompt:"埋設コイルの軸上、床から 0、3、6 cm の位置で"+
        ["1 A を流して磁場を測る","1 A を流し、各点から 2 cm 上の磁場を引く","順に 1、−1、2 A を流して磁場を測る"][v]+
        "と、結果は "+goal.join("、")+" μT です。コイルを復元します。各 ±0.1 μT。",
      hint:"cm、A、μT で表すと、巻数 N、半径 r の軸上磁場は 20πNIr²/(r²+z²)³ᐟ² です。z には深さも加えます。異なる高さでの測定値の比から、どの未知数を消せますか？",
      why:"巻数は曲線の倍率だけ、半径と深さは形も変えます。全てのプローブを遠ざけると半径と巻数は区別しやすくなりますか？",
      axes:[{label:"半径（cm）",choices:series(2,8),rail:true,start:3},
        {label:"埋設深さ（cm）",choices:series(2,7),start:2},{label:"コイルの巻数",choices:series(2,12,2),start:1}],
      motion:{ms:3300,labels:["地表で磁場を読む","センサーを 3 cm に","6 cm までの曲線を比較"]},
      gesture:"中心を上下に動かして深さ、金色の端点で半径、右下で巻数を調整します。白字は記録値です。横の長さは今回の最大測定値を基準にしています。",
      action:"プローブを照合",
      aim(x,y,[r,d,n],g){
        if(g.first)g.part=x>285?(y>125?2:-1):Math.abs(x-135)<r*5?1:0;
        if(g.part===2)return g.first?[2,(n/2)%6]:null;
        if(g.part===1)return [1,pick((y-93)/10-2,6)];
        if(g.part===0)return [0,pick(Math.abs(x-135)/10-2,7)];
        return null;
      },
      judge(s){
        const m=readings(s),err=m.map((a,i)=>a-goal[i]),ok=err.every(d=>Math.abs(d)<=.1);
        const ratios=m.map((a,i)=>a/goal[i]);
        return [ok,m.map(a=>a.toFixed(2)).join("、")+" μT。"+
          (ok?"3点での磁場データが一致しました。":Math.max(...ratios)-Math.min(...ratios)<.005?
          "3点とも倍率が同じだけずれています。巻数を確認します。":v===2?"各測定値を符号付き電流で割ってから減衰の速さを比べます。":
          v===1?"床付近と高い位置での差分の比を調べ、高さによる変化が最も急な位置に注目します。":
          "高さに対する場の減衰の速さを比べ、半径と深さを変えます。")];
      },
      draw({L,W,C,R,P,blue,mint,ink,steel,gold,dim,bg,red},s,tested,progress=1){
        const [r,d,n]=s,depth=93+10*d,m=readings(s);
        R(10,93,255,99,"#252b37","none",4);
        for(let j=1;j<=9;j++)L(j===1?83:13,93+j*10,261,93+j*10,steel,1,true);
        L(83,93,265,93,dim,2);L(135,12,135,188,dim,1.5,true);
        for(let k=0;k<3;k++){
          const y=93-10*h[k];
          W(51,y,h[k]+" cm",dim,17);
          if(v===1){L(135,y,135,y-20,mint,3);C(135,y-20,5,bg,mint,2);}
          C(135,y,6,blue,bg,1);
          L(145,y,275,y,steel,1.5,true);
          W(318,y,goal[k],ink,18);W(419,y,tested&&progress*2>=k?m[k].toFixed(2):"?",mint,18);
        }
        if(tested){
          const z=6*progress,y=93-10*z,B=h=>20*pi*n*r*r/(r*r+(h+d)**2)**1.5;
          const value=h=>v===1?B(h)-B(h+2):B(h)*(v===2?[1,-1,2][Math.round(h/3)]:1);
          const gain=48/Math.max(...m.map(Math.abs));
          const point=h=>[211+value(h)*gain,93-10*h];
          L(211,15,211,95,steel,1.5);
          if(v!==2)P(dots(36,t=>point(z*t)),mint,2.5);
          for(const h0 of h)if(z>=h0)L(211,93-10*h0,...point(h0),mint,3);
          C(135,y,8,"none",gold,2);
          if(v===1)C(135,y-20,8,"none",gold,2);
          if(v!==2||h.includes(z))C(...point(z),5,gold,bg,1);
        }
        const loop=(a,k)=>[135+10*r*Math.cos(a),depth+1.65*r*Math.sin(a)+k];
        for(let j=0;j<n;j++)P(dots(36,u=>loop(2*pi*u,j-(n-1)/2)),j%2?red:gold,1.2);
        for(const a of [0,pi])C(...loop(a,0),6,gold,bg,1);
        C(135,depth,8,blue,bg,2);
        R(299,130,155,50,gold,bg,10);
        W(376,155,"N = "+n,bg,21);
      }
    };
  });

})(window.ProbeLab);
