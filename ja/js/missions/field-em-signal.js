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

  kit.field("closed-circuit-emf","電池を模擬する電源を調整する",v=>{
    // Separate current regulators draw the same signed current from
    // the two supplies. The null detector draws no current itself.
    const [lo,hi,e,r]=[[0,1,2.8,.8],[.5,1.25,3.4,.6],[-1,1,2.2,.3]][v];
    const ref=i=>e-r*i;
    const delta=([E,R],i)=>E-R*i-ref(i);
    const read=x=>sign(Math.round(1000*x)/1000);
    const zero=x=>Math.abs(x)<1e-8;
    const mark=n=>{const a=pi*(1.25-n/8);return [93+43*Math.cos(a),62-43*Math.sin(a)];};
    const row=i=>i+" A → "+fmt(ref(i))+" V";
    return {
      prompt:"元の電池の記録は "+row(lo)+"、"+row(hi)+" です。模擬電源と直列抵抗を調整し、両方で電圧差をゼロにします。"+
        (v===2?"負の電流は電源へ流れ込む向きです。":"二つの回路にそれぞれ同じ電流を流します。"),
      hint:["開放時には抵抗で電圧が下がりません。最初の値を合わせてから、電流を取り出すとどちらの電圧が大きく下がるか見ます。",
        "誤差が等しければ傾きが一致しています。後の誤差が小さい場合、模擬電源の抵抗は増やすべきでしょうか、減らすべきでしょうか？",
        "電流を逆にすると抵抗の電圧降下も逆になります。二つの電圧差の平均と間隔はどの設定で決まりますか？"][v],
      why:"起電力を変えると端子電圧の直線が平行移動し、内部抵抗を変えると傾きが変わります。放電を続けると発熱する電池でも、2点の一致で十分ですか？",
      axes:[{label:"模擬電源の起電力（V）",choices:series(1.6,4,.2),rail:true,start:4},
        {label:"直列抵抗（Ω）",choices:series(.1,1.2,.1),rail:true,start:9}],
      motion:{ms:3100,labels:[v===0?"開放電圧を測る":v===1?"軽負荷で測る":"逆向きの電流から始める","両回路の電流を変える","最後の電圧差を確認する"]},
      gesture:"左上のつまみを回し、下の抵抗の接点を動かします。指針の右振れは模擬電源の端子電圧が高いことを示します。下の2行は最初と最後の電圧差です。",
      action:"電圧を比較",
      aim(x,y,s,g){
        if(g.first){
          if(y>=123&&y<195&&x>15&&x<264)g.arm=1;
          else if(Math.hypot(x-93,y-62)<66)g.arm=0;
          else return null;
        }
        if(g.arm===1)return [1,pick((x-40)/17-1,12)];
        if(g.arm!==0)return null;
        const a=Math.atan2(62-y,x-93);
        return [0,pick((1.25-(a<-.5*pi?a/pi+2:a/pi))*8,13)];
      },
      judge(s){
        const a=delta(s,lo),b=delta(s,hi),ok=zero(a)&&zero(b);
        return [ok,"最初と最後の電圧差 "+read(a)+"、"+read(b)+" V。"+
          (ok?"全範囲で端子電圧が一致します。":zero(b-a)?"電流を変えても誤差は一定です。両方の直線の傾きが一致しています。":
            b<a?"電流を増やすと模擬電源の電圧がより下がります。1 A 当たりの電圧降下を比べます。":"電流を増やしても模擬電源の電圧はあまり下がりません。抵抗線の有効長を確認します。")];
      },
      draw({L,A,C,R,P,W,S,steel,dim,ink,blue,red,mint,gold,bg},s,tested,t=1){
        const [E,Rh]=s,I=lo+t*(hi-lo),x=40+170*Rh,d=delta(s,I),X=373;
        R(13,5,253,190,bg,steel,15);
        for(let j=0;j<=12;j++)C(...mark(j),j%4?2:3,dim);
        C(93,62,35,steel,dim);C(93,62,27,bg);
        const [u,w]=mark(Math.round((E-1.6)*5));
        L(93,62,93+.8*(u-93),62+.8*(w-62),mint,5);C(93,62,6,mint);
        W(202,39,"ε",mint,21);W(202,70,fmt(E)+" V",ink,22);
        W(93,110,fmt(Rh)+" Ω",gold,18);
        L(39,133,250,133,steel,6);L(x,133,250,133,gold,4);
        L(27,165,40,165,mint,3);C(27,165,4,mint);C(250,133,4,gold);
        for(let j=0;j<12;j++)S(40+j*17,165,57+j*17,165,2,9,j<Math.round(Rh*10)?gold:steel);
        L(x,133,x,151,gold,4);R(x-11,123,22,18,gold,ink,5);
        P([[x-6,147],[x+6,147],[x,157]],gold,2,gold,true);
        W(202,106,tested?"U "+fmt(E-Rh*I)+" V":"U —",ink,18);
        if(tested&&Math.abs(I)>.02)A(I>0?40:x,183,I>0?x:40,183,I>0?mint:blue,2+Math.abs(I)*2);
        R(277,5,191,190,bg,steel,15);
        W(X,21,tested?sign(Math.round(100*I)/100)+" A":"ΔV",mint,18);
        const needle=(q,r)=>[X+r*Math.sin(q*pi/8),110-r*Math.cos(q*pi/8)];
        P(dots(30,j=>needle(j*6-3,71)),dim,2);
        for(let j=-6;j<=6;j++)L(...needle(j/2,j%2?65:61),...needle(j/2,71),j?dim:mint,2);
        W(304,106,"−",dim,20);W(442,106,"+",dim,20);
        if(tested){
          L(X,110,...needle(d,68),gold,3);
          C(X,110,6,gold);
        }else C(X,110,5,steel);
        for(const [j,i] of [lo,hi].entries()){
          const y=142+j*33,c=j?gold:mint,measured=tested&&(!j||t>=1);
          // Keep the moving pointer clear. Each trace shares the same
          // signed scale, with an open stamp only at a measured null.
          const h=y-16;
          L(X-75,h,X+75,h,steel,2.5);
          L(X,h-5,X,h+5,ink,1.7);
          W(324,y,i+" A",dim,17);
          if(!measured){W(412,y,"—",c,17);continue;}
          const d=delta(s,i),x=X+(zero(d)?0:23*d);
          if(!zero(d)){
            L(X,h,x,h,c,2.8);
            // Even a 25 mV offset can be smaller than one display pixel.
            // Light the corresponding end without stretching the scale.
            const edge=X+Math.sign(d)*75;
            L(edge,h-3,edge,h+3,c,3);
          }
          if(j)P([[x,h-5],[x+5,h],[x,h+5],[x-5,h]],c,2,zero(d)?bg:c,true);
          else C(x,h,4,zero(d)?bg:c,c,2);
          W(412,y,read(d)+" V",c,17);
        }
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
    const pos=i=>30+35*i;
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
      gesture:"測定棒を 1 本ずつ動かして間隔を調整する。下の金色の横棒を引くと間隔を保ったまま移動できる。接続後は青い棒と各区間の 1 V の白線を比べる。黒い測定棒の対地電位にも注目。",
      action:"接続して測定",
      aim(x,y,[red,black],g){
        if(g.first){
          const a=pos(red),b=pos(black),m=(a+b)/2;
          if(Math.hypot(x-a,y-61)<=26)g.part=0;
          else if(Math.hypot(x-b,y-127)<=26)g.part=1;
          else if(y>=152&&y<=196&&(Math.abs(x-m)<=34||(x-a)*(x-b)<=0))g.part=2;
          else return null;
        }
        if(g.part==null)return null;
        const p=g.values,d=Math.round((x-g.x)/35);
        if(g.part!==2)return [g.part,p[g.part]+d];
        // A carriage stop clips the common displacement, never the span.
        const shift=clip(d,-Math.min(...p),12-Math.max(...p));
        return [[0,p[0]+shift],[1,p[1]+shift]];
      },
      judge(s){
        const {ref,drop,current}=meter(s);
        const gapOk=Math.abs(drop-want)<=.02,ok=gapOk&&Math.abs(ref-zero)<=.02;
        return [ok,"I = "+fmt(current)+" mA、黒 "+fmt(ref)+" V、指示値 "+sign(drop)+" V。"+
          (ok?"両方の電位を復元しました。":drop*want<=0?"端子の高低と指示値の符号を合わせます。":gapOk?"表示値が合った。金色の横棒で 2 本を動かし、対地電位を調整しよう。":
          Math.abs(drop)<Math.abs(want)?"電位差が小さすぎます。間隔を広げます。":"電位差が大きすぎます。間隔を狭めます。")];
      },
      draw({L,C,R,W,P,A,ink,mint,gold,bg,red,dim,steel,blue},s,tested,progress=1){
        const {ref,drop,current}=meter(s),[p,n]=s.map(pos),mid=(p+n)/2;
        const connected=!tested||progress>=.5,span=Math.abs(s[0]-s[1]);
        R(9,5,462,36,bg,steel,7);
        W(62,23,load+" kΩ",gold,17);
        W(213,23,(tested&&connected?sign(drop):"?")+" V",mint,20);
        W(386,23,"V₋ = "+(tested?fmt(connected?ref:s[1]):"?")+" V",blue,17);
        P([[153,41],[153,58],[p,58]],red,2.8);
        P([[278,41],[278,48],[472,48],[472,147],[n,147],[n,137]],blue,2.5);
        for(let i=0;i<12;i++){
          const x=pos(i),on=i>=Math.min(...s)&&i<Math.max(...s),c=on?gold:dim;
          L(x,94,x+35,94,c,2.5);
          R(x+6,84,23,20,bg,c,3);
          if(tested){
            const V=!connected?1:on?Math.abs(drop)/span:current;
            R(x+9,90,5.8*V,8,blue,"none",1);
            L(x+14.8,85,x+14.8,89,ink,1.6);
            if(11-i<12*(progress*2-(connected?1:0)))L(x+7,107,x+28,107,blue,2.2);
          }
        }
        for(let i=0;i<=12;i++){
          C(pos(i),94,4,ink);
          if(i%3===0&&s[1]!==i)W(pos(i),127,i,dim,17);
        }
        A(p,69,p,connected?90:78,red,4);A(n,129,n,98,blue,4);
        for(const [x,h,c,k] of [[p,61,red,s[0]],[n,127,blue,s[1]]]){
          C(x,h,16,bg,c,2.5);W(x,h,k,c,17);
        }
        // A mechanical link below the wires preserves the signed interval.
        L(30,177,450,177,steel,4);
        for(let i=0;i<=12;i++)C(pos(i),177,3,dim);
        for(const z of [p,n])L(z,156,z,181,gold,2.5);
        L(p,162,n,162,gold,3);
        R(mid-24,158,48,33,"#47391d",gold,6);
        for(const d of [-1,1])A(mid,174,mid+17*d,174,gold,2.4);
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
          R(j-42,122,84,58,i?"#60333c":"#143c59","none",5);
          W(j,104,(i?50:0)+"°C",c,18);
          const n=clip(Math.floor(stage)-4*i,0,4);
          const total=n===4?pair[i]:sample(s.slice(0,n))[i];
          W(j,138,tested&&stage>=4*i?fmt(total):"?",ink,19);
          if(tested&&n>0){
            let x0=j-39;
            for(let k=0;k<n;k++){
              const w=78*(2**k*factors[s[k]][i])/(i?16.5:43.95);
              R(x0,173,w,5,cols[s[k]],"none",0);x0+=w;
            }
          }
          W(j,160,"kΩ",ink,17);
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
      gesture:"金色の辺を引くと 1 辺、角を引くと 2 辺が動く。枠内からドラッグするとマス数を保って枠全体が移る。中央の導線は常に枠内。白い点は指定方向に進みながら値を積算する。",
      action:"1周を測定",
      aim(x,y,s,g){
        if(g.first){
          const {x1,x2,y1,y2}=loop(s);
          if(x<x1-21||x>x2+21||y<y1-17||y>y2+17)return null;
          const left=x<(x1+x2)/2,top=y<(y1+y2)/2;
          const dx=Math.abs(x-(left?x1:x2)),dy=Math.abs(y-(top?y1:y2));
          if(Math.hypot(dx,dy)<=14){g.h=left?0:1;g.k=top?2:3;}
          else if(dx<=17&&dx<=dy)g.h=left?0:1;
          else if(dy<=13)g.k=top?2:3;
          else if(x>x1&&x<x2&&y>y1&&y<y2)g.shift=true;
          else return null;
        }
        const a=[],p=g.values,dx=Math.round((x-g.x)/50),dy=Math.round((y-g.y)/34);
        if(g.shift){
          // Shift a fixed aperture. Opposite edges stop together at the
          // physical board boundary or when the reference wire would exit.
          const u=clip(dx,Math.max(-p[1],p[0]-3),Math.min(p[0],3-p[1]));
          const w=clip(dy,Math.max(-p[3],p[2]-2),Math.min(p[2],2-p[3]));
          return [[0,p[0]-u],[1,p[1]+u],[2,p[2]-w],[3,p[3]+w]];
        }
        if(g.h!=null)a.push([g.h,p[g.h]+(g.h?dx:-dx)]);
        if(g.k!=null)a.push([g.k,p[g.k]+(g.k===3?dy:-dy)]);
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
          if(x>x1&&x<x2&&y>y1&&y<y2)C(x,y,12,"none",gold,1.6);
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
        for(const [x,y] of [[x1,y1],[x1,y2],[x2,y1],[x2,y2]])C(x,y,6.5,gold,bg,1.4);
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
      gesture:"アルゴン、マグネシウムのイオンを押して電荷を替え、電極の数字を動かして間隔（cm）を調整します。3 段が連動し、白線が元の記録です。軌道は斜めから見ています。",
      action:"重ねて露光",
      aim(x,y,[a,b],g){
        if(g.first){
          g.plate=x>=92&&x<233;
          g.offset=y>=133?step:0;
        }
        if(g.plate)return [2,pick((x-108)/15-2-g.offset,5)];
        if(g.first&&x<92){
          const ion=y<66?0:y<133?1:ref;
          return ion?[1,b%3]:[0,a%3];
        }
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
          R(x-12,y+5,24,24,i===2?violet:gold,bg,5);
          W(x,y+17,i===2?d+step:d,bg,17);
          R(231,y-24,235,48,"#101f31",steel,6);
          for(let j=0;j<=5;j++)L(243+24*j,y+12,243+24*j,y+17,dim,1);
          const mark=243+2.4*target[i];
          L(mark,y-18,mark,y+18,ink,3);
          const {turn,accel}=paths[i],fraction=clip((time-accel)/turn,0,1);
          if(tested&&time<accel)C(108+(x-108)*(time/accel)**2,y,5,c,bg,1);
          if(tested&&time>=accel){
            const path=t=>[243+1.2*data[i]*(1-Math.cos(pi*t)),y-.30*data[i]*Math.sin(pi*t)];
            P(dots(28,t=>path(t*fraction)),c,2);
            C(...path(fraction),fraction>=1-1e-8?7:4,c,bg,1);
          }
          W(425,y,(tested&&fraction>=1-1e-8?data[i].toFixed(1):"?")+" cm",c,18);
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
        if(tested)W(96,11,fmt(10*progress)+" μs",ink,17);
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
    const tile=j=>[342+54*(j%3),28+48*Math.floor(j/3)];
    const plug=y=>Math.abs(y-48)<=44?0:Math.abs(y-151)<=44?1:-1;
    return {
      prompt:emf+" V の電源の内部抵抗は "+r+" Ω です。A、B を別々につなぎ、負荷電力を等しくして A の電流を大きくします。"+
        ["各 4 W 以上、B の効率は 72% 以上です。","各 8 W、B の電圧は A の2倍以上です。","A、B の効率はそれぞれ 35%、60% 以上です。"][v]+
        "効率は端子電圧を起電力で割った値です。",
      hint:"二つの長方形の原点は共通。重なりを除き、はみ出た面積だけを比べる。A の電流を大きくするにはどちらを縦長にすればよい？",
      why:"異なる2点で負荷電力が等しいとき、端子電圧の和は起電力です。同じ大きさの放熱器を付けた場合、どちらの電源内部が過熱しやすいですか？",
      axes:["A","B"].map((d,k)=>({label:d+" (Ω)",choices:loads,rail:true,start:k?8:4})),
      motion:{ms:2850,labels:["A の電力を囲む","面積を保って縦横を変える","B に重ねて比較"]},
      gesture:"右の抵抗器を A か B のソケットへドラッグする。ソケットから抵抗値へ向けてもよい。ソケットどうしを結ぶと交換できる。金枠は A の面積を保った変形を示す。",
      action:"電力を測定",
      aim(x,y,s,g){
        // The two sockets connect to the same source in separate runs.
        // Either end can start a patch. Leaving both ends cancels the draft.
        const slot=x>=214&&x<309?plug(y):-1;
        const j=loads.findIndex((_,i)=>{
          const [a,b]=tile(i);return Math.abs(x-a)<=26&&Math.abs(y-b)<=23;
        });
        if(g.first){
          if(slot<0&&j<0)return null;
          g.slot=slot;g.resistor=j;
          g.before=g.values.map(R=>loads.indexOf(R));
        }
        if(!g.before)return null;
        const next=g.before.slice();
        if(g.slot>=0){
          if(j>=0)next[g.slot]=j;
          else if(slot>=0&&slot!==g.slot)next.reverse();
        }else if(slot>=0)next[slot]=g.resistor;
        return [[0,next[0]],[1,next[1]]];
      },
      judge([a,b]){
        const A=read(a),B=read(b),equal=a!==b&&a*b===r*r;
        const pass=[A.P>=4&&B.eta>=.72,Math.abs(A.P-8)<1e-9&&B.U>=2*A.U,A.eta>=.35&&B.eta>=.60-1e-12][v];
        const ok=equal&&a<b&&pass;
        return [ok,"A/B：P = "+[A,B].map(d=>fmt(d.P)).join("/")+" W · η = "+
          [A,B].map(d=>fmt(100*d.eta)).join("/")+"%。"+
          (ok?"同じ電力で B は内部抵抗の損失が小さくなりました。":a>=b?"A の動作点が B より高くなるよう、二つの負荷の抵抗値を比べよう。":
          !equal?"片方の抵抗を固定し、金枠の右上の角ともう一方の動作点を比べよう。":
          v===0?A.P<4?"電力が小さすぎます。中点に近づけます。":"B の枠の幅を広げて効率を上げよう。":
          v===1?"電力は同じです。両点から中点までの距離を変え、面積を目標に合わせます。":
          A.eta<.35?"A の枠の幅を広げて効率を上げよう。":"B の枠の幅を広げて効率を上げよう。")];
      },
      draw({L,R,C,W,A,P,steel,dim,mint,blue,ink,bg,gold},s,tested,progress=1){
        const x=35,y=158,w=161,h=121,eta=s.map(r=>read(r).eta);
        const point=a=>[x+w*a,y-h*(1-a)],colors=[mint,blue];
        // The neutral rectangle is the shared U·I area. The unshared
        // corners retain the two colours in either order, even after a swap.
        const small=Number(eta[1]<eta[0]),a=eta[small],b=eta[1-small];
        R(x,y-h*(1-b),w*a,h*(1-b),"#264460","none",0);
        if(b>a){
          R(x,y-h*(1-a),w*a,h*(b-a),small?"#164973":"#105449","none",0);
          R(x+w*a,y-h*(1-b),w*(b-a),h*(1-b),small?"#105449":"#164973","none",0);
        }
        for(let j=1;j<5;j++){
          L(x+w*j/4,y-h,x+w*j/4,y,steel,1,true);
          L(x,y-h*j/4,x+w,y-h*j/4,steel,1,true);
        }
        A(x,y,x+w+10,y,dim,2);A(x,y,x,y-h-6,dim,2);
        W(35,15,emf/r+" A",dim,17);W(174,180,emf+" V",dim,17);
        W(15,97,"I",ink,18);W(103,180,"U",ink,18);
        L(...point(0),...point(1),ink,1.8);
        for(const r of loads)C(...point(read(r).eta),3,dim,bg,1);
        eta.forEach((u,k)=>{
          const [px,py]=point(u);
          P([[x,py],[px,py],[px,y]],colors[k],2.5);
          C(px,py,k?5:7.5,colors[k],bg,1.5);
        });
        if(tested){
          // Interchange normalized voltage and current at constant power.
          const u=eta[0],width=u**(1-progress)*(1-u)**progress,height=u*(1-u)/width;
          const px=x+w*width,py=y-h*height;
          P([[x,py],[px,py],[px,y]],gold,2);
          C(px,py,10,"none",gold,2.2);
        }
        for(let j=0;j<2;j++){
          const c=colors[j],v=48+103*j;
          R(219,v-42,86,84,"#102639",c,11);
          W(262,v-25,"AB"[j],c,18);
          for(const x of [230,294])C(x,v-25,4,bg,c,1);
          W(262,v,s[j]+" Ω",ink,19);
          W(262,v+25,tested?fmt(read(s[j]).P)+" W":"P ?",gold,17);
        }
        for(const [j,r] of loads.entries()){
          const [u,v]=tile(j),chosen=s.includes(r);
          R(u-24,v-20,48,40,chosen?"#1b3449":"#112538",chosen?ink:steel,7);
          W(u,v,r,ink,18);
          for(const k of [0,1]){
            const d=v+(k?15:-15);
            L(u-14,d,u+14,d,s[k]===r?colors[k]:steel,s[k]===r?4:2);
          }
        }
      }
    };
  });

  kit.field("rl-transient","エネルギーの分配を時間窓で調べる",v=>{
    const current=t=>1-Math.exp(-t/100); // A; t in ms, tau = L/R = 100 ms
    const X=t=>32+1.04*t;
    function energy([t,d]){
      const a=current(t),b=current(t+d),mag=500*(b*b-a*a);
      const supply=10*(d-100*(b-a));
      return {mag,heat:supply-mag,b};
    }
    return {
      prompt:"10 V、10 Ω、1 H の直列回路を電流ゼロから接続します。記録を切り出し、"+
        ["磁気エネルギーの増加を 200 ± 5 mJ、終了時の電流を 0.75 A 以下にします。","磁気エネルギーの増加とジュール熱を各 80 mJ 以上、差を 3 mJ 以内にします。",
          "磁気エネルギーの増加を 140 ± 3 mJ、ジュール熱をその2〜3倍にします。"][v],
      hint:"t の単位は ms で、I = 1−exp(−t/100) A。緑の帯の厚さは 10I(1−I)、赤は 10I²。上端は電源の電力 10I。両方の厚さが等しくなるのはいつ？",
      why:"緑の面積は両端での ½LI² の差。電流が定常値に近づくと、電源が供給を続けてもほとんど熱になるのはなぜ？",
      axes:[{label:"開始点（ms）",choices:series(0,150,10),rail:true,start:3},
        {label:"窓の幅（ms）",choices:series(10,160,10),rail:true,start:5}],
      motion:{ms:2700,labels:["区間内をゼロから積算","前半の面積を比較","全区間のエネルギーを照合"]},
      gesture:"電力のグラフを横になぞって区間を選ぶ。上の金色の取っ手は区間全体、青い玉は右端だけを動かす。緑の帯は蓄えた磁気エネルギー、赤は発生した熱を積算する。右下の棒は両者の合計を 1 とした割合。",
      action:"区間を積分",
      aim(x,y,[t,d],g){
        if(g.first){
          if(Math.hypot(x-X(t),y-20)<=23)g.part=0;
          else if(Math.hypot(x-X(t+d),y-151)<=21)g.part=1;
          else if(x>=24&&x<=359&&y>=40&&y<=158)g.part=2;
          else return null;
        }
        if(g.part==null)return null;
        const delta=Math.round((x-g.x)/10.4);
        if(g.part<2)return [g.part,g.values[g.part]/10-g.part+delta];
        if(Math.abs(x-g.x)<6)return [[0,g.values[0]/10],[1,g.values[1]/10-1]];
        // Either direction paints a single interval. Its two end points
        // determine both settings independently of the previous window.
        const a=pick((g.x-32)/10.4,32),b=pick((x-32)/10.4,32);
        const left=Math.min(15,a,b),right=Math.max(a,b);
        return [[0,left],[1,clip(right-left-1,0,15)]];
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
      draw({L,R,W,C,P,A,blue,red,mint,dim,steel,ink,gold,bg},s,tested,progress=1){
        const [t,d]=s,width=d*progress,{mag,heat}=energy([t,width]),x=X(t),z=X(t+d);
        const top=u=>[X(u),151-115*current(u)];
        const split=u=>{const i=current(u);return [X(u),151-115*i*(1-i)];};
        // Stacked power bands never cover each other. The upper boundary
        // is the electrical input, not the resistor's dissipation.
        const band=(a,b,hot,cold,N)=>{
          const at=f=>a+(b-a)*f;
          P([...dots(N,f=>top(at(f))),...dots(N,f=>split(at(1-f)))],"none",0,hot,true);
          P([[X(a),151],...dots(N,f=>split(at(f))),[X(b),151]],"none",0,cold,true);
        };
        band(0,310,"#2e2736","#133830",64);
        band(t,t+d,"#61323c","#156151",40);
        if(tested&&width>0)band(t,t+width,"#b94847","#198568",40);
        for(let i=0;i<4;i++){
          L(X(100*i),36,X(100*i),152,steel,1,true);
          W(i===3?322:X(100*i),180,i===3?"300 ms":i*100,dim,17);
        }
        L(32,93.5,X(310),93.5,dim,1.2,true);
        L(32,36,32,151,dim,1.7);L(32,151,X(310),151,dim,1.7);
        W(14,43,"10",dim,17);W(14,68,"W",dim,17);W(14,93,"5",dim,17);
        P(dots(70,f=>top(f*310)),red,2.7);P(dots(70,f=>split(f*310)),mint,2.7);
        for(const a of [x,z])L(a,33,a,151,gold,2,true);
        L(x,20,z,20,gold,3);
        R(x-15,8,30,24,"#493b1f",gold,5);
        for(const d of [-1,1])A(x,20,x+11*d,20,gold,2);
        C(z,151,9,blue,bg,2);
        if(tested){
          L(X(t+width),33,X(t+width),151,ink,1.5);
          C(...top(t+width),4,red,bg,1.5);
          C(...split(t+width),4,mint,bg,1.5);
        }
        R(364,8,111,184,bg,steel,10);
        W(419,28,"ΔU (mJ)",mint,17);W(419,59,tested?mag.toFixed(1):"?",ink,21);
        W(419,96,"Q (mJ)",red,17);W(419,124,tested?Math.max(0,heat).toFixed(1):"?",ink,21);
        R(378,151,82,20,steel,"none",3);
        if(tested&&mag+heat>1e-8){
          const width=82*clip(mag/(mag+heat),0,1);
          R(378,151,width,20,mint,"none",0);R(378+width,151,82-width,20,red,"none",0);
        }
        L(419,147,419,175,ink,2);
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
      gesture:"左図の緑の玉でコイルを、青い玉でコンデンサーを調整する。間の金色の留め具を動かすと、2 本の矢印が同じ長さだけ伸び縮みする。右図の縮尺は半分。測定後の金色の矢印は電源電圧。",
      action:"定電流で測定",
      aim(x,y,[a,b],g){
        if(g.first){
          const top=100-10*a,end=top+10*b;
          if(Math.hypot(x-110,y-top)<=22)g.part=2;
          else if(Math.abs(x-65)<=22&&y>=top-22&&y<=115)g.part=0;
          else if(Math.abs(x-155)<=22&&y>=top-15&&y<=end+22)g.part=1;
          else return null;
        }
        if(g.part==null)return null;
        const [u,w]=g.values,step=Math.round((g.y-y)/10);
        if(g.part===0)return [0,u-1+step];
        if(g.part===1)return [1,w-1-step];
        // Moving the junction leaves the original resultant unchanged,
        // even at the two limits. The other frequency breaks the tie.
        const d=clip(step,1-Math.min(u,w),8-Math.max(u,w));
        return [[0,u-1+d],[1,w-1+d]];
      },
      judge(s){
        const a=read(s,1),b=read(s,scale),match=(d,i)=>Math.abs(d.U-target[i])<=.02;
        const phase=v===0?a.d>0:a.d<0,ok=phase&&match(a,0)&&match(b,1);
        return [ok,"U = "+a.U.toFixed(2)+" / "+b.U.toFixed(2)+" V。"+
          (ok?"両周波数で電圧ベクトルが閉じました。":!phase?
          (v===0?"電流が遅れるため、コイルの矢印が長くなります。":"電流が進むため、コンデンサーの矢印が長くなります。"):
          !match(a,0)?"両矢印の長さの差を変え、左図の金色のベクトルを目標に合わせます。":
          "左図は合った。金色の留め具を上下させて左図の電圧の差を保ち、右図の変化を見よう。")];
      },
      draw({L,W,C,A,R,steel,mint,gold,blue,dim,ink,bg},s,tested,progress=1){
        L(259,13,259,187,steel,2);
        const time=tested?progress:1;
        [1,scale].forEach((f,k)=>{
          const {L:up,C:down,d,U}=read(s,f),unit=k?5:10,x=k?302:65,o=x-unit*3,q=k?353:155;
          const top=100-up*unit,end=100-d*unit;
          L(o-24,100,q+12,100,steel,1.5,true);
          if(!k)for(let j=1;j<=8;j++){
            L(46,100-10*j,52,100-10*j,dim,1.5);
            L(168,top+10*j,174,top+10*j,dim,1.5);
          }
          A(o,100,x,100,ink,3);
          const y1=100-(100-top)*Math.min(2*time,1),y2=top+(end-top)*clip((time-.5)/.35,0,1);
          if(time>0){A(x,100,x,y1,mint,4);C(x,y1,k?4:8,mint,bg,1.5);}
          if(time>=.5){
            L(x,top,q,top,mint,1.5,true);A(q,top,q,y2,blue,4);
            L(q,y2,x,y2,blue,1.5,true);C(q,y2,k?4:8,blue,bg,1.5);
            if(!k){
              R(98,top-10,24,20,gold,bg,5);
              for(const j of [-3,3])L(104,top+j,116,top+j,bg,1.7);
            }
          }
          if(tested&&time>.85){
            const h=(time-.85)/.15;
            A(o,100,o+(x-o)*h,100+(end-100)*h,gold,3);
          }
          const t=k?419:214;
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
      gesture:"各行で球から別の球へドラッグして接続し、上から順に実行する。金色の留め具をドラッグすると行全体が移り、ほかの行が順にずれる。第 1 行は最初に接続前の電位を示す。",
      action:"順に接続",
      aim(x,y,s,g){
        const site=i=>66+141*i,ball=pick((x-66)/141,3);
        if(g.first){
          const i=pick((y-41)/66,3),j=pick((y-13)/66,3);
          const mid=(site(s[j])+site((s[j]+1)%3))/2;
          if(Math.abs(x-mid)<=31&&Math.abs(y-13-66*j)<=18)g.wire=j;
          else if(Math.hypot(x-site(ball),y-41-66*i)<=27){g.row=i;g.source=ball;}
          else return null;
        }
        if(g.wire!=null){
          // Inserting a lead shifts the intervening contacts in time.
          const i=g.wire,j=pick(i+(y-g.y)/66,3),p=g.values.slice();
          p.splice(j,0,p.splice(i,1)[0]);
          return p.map((n,i)=>[i,n]);
        }
        if(g.row==null)return null;
        const hit=ball!==g.source&&Math.hypot(x-site(ball),y-41-66*g.row)<=34;
        return [g.row,hit?[0,0,2,1][ball+g.source]:g.values[g.row]];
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
          if(tested&&seen&&Math.abs(flow)>1e-6){
            R((x+z)/2-18,y-36,36,16,bg,gold,5);
          }else{
            const m=(x+z)/2;
            R(m-16,y-36,32,16,gold,bg,5);
            L(m-7,y-30,m+7,y-30,bg,1.7);L(m-7,y-26,m+7,y-26,bg,1.7);
          }
          if(seen&&Math.abs(flow)>1e-6){
            const mid=(x+z)/2,d=13*Math.sign((z-x)*flow);
            A(mid-d,y-28,mid+d,y-28,gold,3);
            if(fraction<1)C(x+(z-x)*(flow>0?fraction:1-fraction),y-28,6,red,bg,1);
          }
          for(let k=0;k<3;k++){
            const cx=66+141*k,value=seen?V[k]:!tested&&!i?900*initial[k]/radii[k]:null;
            const c=value==null?mint:value<0?blue:value>0?red:dim;
            C(cx,y,12+4*k,c,bg,1);
            if(!tested)C(cx,y,14+4*k,"none",a===k||b===k?gold:steel,1.5);
            W(cx,y,"ABC"[k],bg,17);
            W(cx+66,y,value==null?"?":Math.round(value),ink,18);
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

  kit.field("dc-motor","はずみ車のエネルギーを電源に戻す",v=>{
    // k = 0.1 SI, J = 0.01 kg m², R = 1 Ω. In terms of the open-circuit
    // EMF e = kω, de/dt = U - e, and the rotor stores e²/2 joules.
    const stop=(U,w)=>Math.log((12-U)/(.1*w-U));
    function coast([U,w],t){
      const time=t*stop(U,w),e=t>=1?w/10:U+(12-U)*Math.exp(-time);
      const saved=U*(12-e),spin=e*e/2,heat=Math.max(0,72-spin-saved);
      return {time,saved,spin,heat,w:10*e};
    }
    const energy=q=>String(Math.round(1000*q)/1000);
    const cut=w=>191+169*(w/120)**2;
    const point=(w,r)=>{const a=(215-(w-70)*5)*pi/180;return [94+Math.cos(a)*r,92-Math.sin(a)*r];};
    return {
      prompt:"はずみ車の初期角速度は 120 rad/s、運動エネルギーは 72 J です。モーターから定電圧の蓄電器に電流を送り、設定した角速度で回路を切ります。"+
        ["0.50 s 以内にちょうど 12 J を回収します。","23 J 以上を回収し、コイルの発熱を 18 J 以下にします。","0.65 s 以内にフライホイールの運動エネルギーを 32 J 以下に減らし、10 J 以上を回収する。"][v],
      hint:"摩擦は無視し、巻線抵抗は 1 Ω です。角速度 ω のとき起電力 e＝ω/10 V、蓄電側の電圧を U とします。電流は (e−U) A、回収量は U(12−e) J、残る運動エネルギーは e²/2 J です。"+
        ["同じ量を回収する二つの設定なら、どちらが先に回路を切れますか？","失った運動エネルギーから回収量を引くと、残りはどこに行きましたか？","蓄電側の電圧が起電力に近づくほど電流は小さくなります。回収量と減速時間の両方に注目します。"][v],
      why:"回生電流は回転を妨げるトルクを生じます。蓄電側の電圧を上げると損失は減りますが、減速に時間がかかることがあります。起電力がその電圧まで下がると電流は流れますか？",
      axes:[{label:"蓄電側の電圧 U（V）",choices:series(1.5,6,.5),start:1,rail:true},
        {label:"遮断時の角速度（rad/s）",choices:series(70,110,5),start:7,rail:true}],
      motion:{ms:3300,labels:["回生開始","減速と発熱を追う","設定角速度で遮断"]},
      gesture:"下段で蓄電電圧を選ぶ。金色の切り離し印を回すか、青い棒の上の金色の留め具を引いて、残す運動エネルギーから切り離す回転速度を逆算する。緑は回収したエネルギー、赤は発熱量。",
      action:"回生を試す",
      aim(x,y,[U,w],g){
        if(g.first){
          if(y>147&&y<195&&x>179&&x<=468)g.plug=true;
          else if(y>=66&&y<=102&&Math.abs(x-cut(w))<=25)g.energy=true;
          else if(Math.abs(Math.hypot(x-94,y-92)-64)<26)g.dial=true;
          else return null;
        }
        if(g.plug)return [0,pick((x-200)/28,10)];
        if(g.energy){
          const target=cut(g.values[1])+x-g.x;
          const dist=series(70,110,5).map(a=>Math.abs(cut(a)-target));
          return [1,dist.indexOf(Math.min(...dist))];
        }
        if(!g.dial)return null;
        const a=Math.atan2(92-y,x-94)*180/pi;
        return [1,pick((215-(a< -90?a+360:a))/25,9)];
      },
      judge(s){
        const {saved,time,heat,spin}=coast(s,1);
        const ok=[saved===12&&time<=.5,saved>=23&&heat<=18,s[1]<=80&&time<=.65&&saved>=10][v];
        return [ok,fmt(time)+" s、回収 "+energy(saved)+" J、発熱 "+energy(heat)+" J、残り "+energy(spin)+" J。"+
          (ok?"三つのエネルギーの合計は 72 J のままです。":v===2&&s[1]>80?"切り離しが早く、運動エネルギーが多く残っている。回転速度が半分になると運動エネルギーはどれだけ残る？":
            v!==1&&time>(v===0 ? .5 : .65)?"減速が遅すぎます。起電力と蓄電側の電圧の差を比べます。":
            v===1&&heat>18?"同じ終速ならどの電圧で損失を減らせますか？":"回収量は蓄電側の電圧と流れた総電荷量の積です。片方を変えて比べます。")];
      },
      draw({L,A,R,C,P,W,dim,steel,mint,red,blue,gold,ink,bg},s,tested,t=1){
        const [U,w]=s,state=coast(s,tested?t:0);
        C(94,92,82,bg,steel,3);C(94,92,63,steel);C(94,92,58,bg);
        P(dots(60,t=>point(70+50*t,71)),dim,2);
        for(let j=70;j<=120;j+=5)L(...point(j,j%10?65:61),...point(j,72),j<=110?ink:dim,2);
        P([point(w,57),point(w-1.1,79),point(w+1.1,79)],gold,2,gold,true);
        A(94,92,...point(state.w,61),blue,3);C(94,92,7,blue);
        W(94,129,fmt(state.w),ink,21);R(62,143,64,24,bg,"none",6);W(94,154,"rad/s",dim,17);
        W(94,184,"↓ "+w,gold,18);
        for(const [j,q] of [state.saved,state.heat,state.spin].entries()){
          const y=19+j*33,c=[mint,red,blue][j];
          R(190,y-6,171,12,bg,steel,4);
          if(q>1e-7)R(191,y-5,169*q/72,10,c,"none",2);
          W(414,y,(tested&&t>=1?energy(q):fmt(q))+" J",c,17);
        }
        // The dial is uniform in angular speed. The linked witness on the
        // kinetic energy gauge is quadratic and remains fixed during braking.
        for(let j=0;j<=4;j++)L(191+169*j/4,92,191+169*j/4,97,dim,1.5);
        const stop=cut(w);
        L(stop,77,stop,94,gold,2.4);
        R(stop-10,69,20,10,gold,bg,3);
        W(250,121,tested?fmt(state.time)+" s":"— s",ink,18);
        W(411,121,fmt(U)+" V",mint,19);
        for(let j=0;j<10;j++){
          const x=200+j*28;
          L(x,157,x,184,steel,3);C(x,174,7,bg,dim);
        }
        const X=200+56*(U-1.5);
        P([[185,139],[X,139],[X,174]],mint,4);
        C(X,174,10,mint,ink);C(X,174,3,bg);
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
        R(54,93,211,99,"#252b37","none",4);
        for(let j=1;j<=9;j++)L(56,93+j*10,261,93+j*10,steel,1,true);
        L(83,93,265,93,dim,2);L(135,12,135,188,dim,1.5,true);
        for(let k=0;k<3;k++){
          const y=93-10*h[k];
          W(28,y,h[k]+" cm",dim,17);
          L(52,y,115,y,steel,1.5,true);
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
