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
  kit.field("coulomb","從兩支探針找回電荷",v=>{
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
      prompt:"A、B 在 (−5,0)、(5,0) cm，各用 +1 μC 探測。使 "+
        (left?"A":"B")+" 的右、上分力為 −8.54、−2.85 N，另一處合力大小 "+other+" N。各 ±0.05 N。",
      hint:"用 cm、μC 時，力的大小為 90|q|/r² N。先依分力方向定位，再想離第一支探針兩倍遠的電荷要放大幾倍。",
      why:"電量增為四倍、距離增為兩倍，一處的力可以完全相同。第二支探針為什麼能分辨這兩個來源？",
      axes:[{label:"x（cm）",choices:series(-3,3),rail:true,start:3},{label:"y（cm）",choices:series(-3,3),rail:true,start:3},
        {label:"q（μC）",choices:charges,start:1}],
      motion:{ms:2900,labels:["標出電荷位置","拆出第一處分力","比對兩處合力"]},
      gesture:"點右側換電量，在方格中拖電荷。每格 1 cm，箭頭只示方向。",
      action:"輪流探測",
      aim(x,y,s,g){
        if(x>=323&&x<=470&&y>=40)return [2,(y<117?0:2)+(x<396?0:1)];
        if(x<64||x>240||y>179)return null;
        return [[0,pick((x-152)/22+3,7)],[1,pick((92-y)/22+3,7)]];
      },
      judge(s){
        const [x,y,b]=read(s),a=Math.abs(x+8.54)<=.05&&Math.abs(y+2.85)<=.05,ok=a&&Math.abs(b-other)<=.05;
        return [ok,(left?"A":"B")+" ("+sign(x)+", "+sign(y)+") N · "+(left?"B":"A")+" "+fmt(b)+" N。"+
          (ok?"兩處都吻合。":x>0?"水平分力反向，檢查電性。":a?"第一處吻合。沿同一條射線調整距離與電量。":
          Math.abs(y/x-1/3)>.02?"先比較兩分力的比值，找出電荷所在的方向。":"方向正確。改變距離或電量能改變力的大小。")];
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

  kit.field("closed-circuit-emf","調出原電池的替身",v=>{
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
      prompt:"原電池的兩筆紀錄為 "+row(lo)+"、"+row(hi)+"。調模擬電源與串聯電阻，兩次都讓電壓差歸零。"+
        (v===2?"負電流表示電流灌回電源。":"兩路各自流過相同電流。"),
      hint:["空載時電阻沒有壓降。先讓第一個讀值重合，再看抽出電流後，哪一路降得更多。",
        "兩個誤差相等，代表斜率已相同。若後一次比較偏低，替身的串聯電阻該加大還是減小？",
        "電流反向時，電阻的壓降也反向。比較兩個電壓差的平均與間距，各由哪個設定決定？"][v],
      why:"電動勢改變會把整條端電壓曲線平移，內阻改變會使它傾斜。若換成長時間放電後會發熱的電池，兩點相符還夠嗎？",
      axes:[{label:"替身電動勢（V）",choices:series(1.6,4,.2),rail:true,start:4},
        {label:"串聯電阻（Ω）",choices:series(.1,1.2,.1),rail:true,start:9}],
      motion:{ms:3100,labels:[v===0?"量開路電壓":v===1?"量輕載電壓":"從回灌開始","同步改變電流","核對最後的電壓差"]},
      gesture:"轉左上旋鈕，拖下方電阻滑片。指針右偏代表替身端電壓較高，兩行依序記下起、末的電壓差。",
      action:"比較電壓",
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
        return [ok,"起、末電壓差 "+read(a)+"、"+read(b)+" V。"+
          (ok?"全程兩路端電壓都相同。":zero(b-a)?"誤差不隨電流變，兩路壓降斜率相同。":
            b<a?"電流增加時，替身掉的電壓較多。比較每安培的壓降。":"電流增加時，替身掉的電壓較少。檢查滑片接入的長度。")];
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

  kit.field("kirchhoff","修復三角網的電流紀錄",v=>{
    const feed=[[5,-4,-1],[-2,5,-3],[-1,-5,6]][v],r=[[1,1,1],[1,2,1],[2,1,1]][v];
    const vertices=[[80,51],[400,51],[240,157]];
    const branches=vertices.map(([x,y],i)=>{
      const [a,b]=vertices[(i+1)%3],d=Math.hypot(a-x,b-y);
      return [(x+a)/2,(y+b)/2,(a-x)/d,(b-y)/d];
    });
    const check=s=>[s.map((q,i)=>feed[i]+s[(i+2)%3]-q),s.reduce((u,q,i)=>u+q*r[i],0)];
    return {
      prompt:"A、B、C 的外接電流依序為 "+feed.map(sign).join("、")+" A，正為流入。三邊依序為 "+r.join("、")+" Ω。復原支路電流，使各點不積電、繞一圈電壓降總和為零。",
      hint:"沿 A → B → C → A 設正向。先讓每點流入等於流出。再把三支電流同加一個量，哪個條件會改變？",
      why:"節點守恆決定各段的電流差，迴路電壓降再決定共同的環流。若只有節點電表，為什麼可能看不出整圈多了同一股電流？",
      axes:["A → B","B → C","C → A"].map(label=>({label:label+"（A）",choices:series(-4,4),rail:true,start:4})),
      motion:{ms:3200,mid:0.6666666666666666,labels:["從 A 沿迴路檢查","累加兩段電壓降","回到 A 核對閉合"]},
      gesture:"沿每條邊拖箭頭。從中點往哪邊拖，電流就往哪邊流。",
      action:"核對迴路",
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
        return [ok,"A、B、C 淨流入 "+balance.map(sign).join("、")+" A · ΣIR = "+sign(drop)+" V。"+
          (ok?"電荷與電壓都平衡。":bad!==-1?"先讓 "+"ABC"[bad]+" 的流入與流出相等。":"各點已平衡。三條支路都沿同一繞行方向修正。")];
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

  kit.field("voltage-divider","跨接有負載的電壓表",v=>{
    const [load,zero,want]=[[5,3.79,3.16],[7,7.76,-4.94],[10,5.81,3.87]][v];
    const pos=i=>30+35*i;
    function meter([red,black]){
      const gap=Math.abs(red-black),eq=gap*load/(gap+load);
      const current=12/(12-gap+eq),drop=Math.sign(red-black)*current*eq;
      const ref=current*Math.min(red,black)-Math.min(0,drop);
      return {ref,drop,current,eq};
    }
    return {
      prompt:"12 個 1 kΩ 串聯跨接 12 V。把 "+load+" kΩ 電表接到兩個抽頭，黑筆對地 "+zero+" V，表讀值（紅減黑）"+sign(want)+" V，各容許 ±0.02 V。",
      hint:"兩筆之間的電阻和電表並聯，這段不能再當成每格 1 V。從低電位端到第一筆有幾個電阻仍流過總電流？",
      why:"電表會改變整串的電流，連黑筆的對地電壓也可能改變。內阻很大的電表會讓每格更接近幾伏？",
      axes:["紅筆抽頭","黑筆抽頭"].map((label,i)=>({label,choices:series(0,12),rail:true,start:i?6:9})),
      motion:{ms:2900,labels:["看未接表的分壓","電表接通並聯","比較每段壓降"]},
      gesture:"各抓一支表筆調整跨距。拖底下金色橫架，保持跨距一起平移。接通後比藍條與每段 1 V 的白刻線，別忘了黑筆也有對地電位。",
      action:"接表量測",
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
        return [ok,"I = "+fmt(current)+" mA，黑筆 "+fmt(ref)+" V，表讀 "+sign(drop)+" V。"+
          (ok?"兩個電位都已復原。":drop*want<=0?"先讓兩筆的高低符合讀值正負。":gapOk?"讀值吻合。拖金色橫架平移兩筆，調整對地電位。":
          Math.abs(drop)<Math.abs(want)?"兩筆電壓差太小，拉開間距。":"兩筆電壓差太大，縮短間距。")];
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

  kit.field("resistance-vs-temperature","辨認失去色環的探頭",v=>{
    const target=[[17.96,14.7],[16.73,14.6],[25.78,12.2]][v];
    const choices=[[0,"M 金屬"],[1,"N 熱敏"],[2,"K 定阻"]];
    // Empirical cold/hot calibration factors for the three sensor families.
    const factors=[[.9,1.1],[2.93,.4],[1,1]];
    const sample=s=>[0,1].map(t=>s.reduce((total,k,i)=>total+2**i*factors[k][t],0));
    return {
      prompt:"四格串聯，標的是 25°C 阻值。左表為各材料在冰水、熱水中的阻值倍率。復原材料，使 0°C、50°C 總阻分別為 "+
        target.join("、")+" kΩ，各容許 ±0.03 kΩ。",
      hint:"所有材料在室溫的總阻都相同。先看冰水中的增加量，哪種材料影響最大？再用熱水的讀值分辨另外兩種。",
      why:"金屬和熱敏電阻對溫度的反應相反，熱敏電阻的變化也不對稱。若四格阻值都相同，還能復原各格順序嗎？",
      axes:[1,2,4,8].map(n=>({label:n+" kΩ",choices,start:2})),
      motion:{ms:3500,labels:["從第一片開始","加完冰水中的電阻","比較熱水中的總和"]},
      gesture:"點上方色環切換材料。下表兩欄依序是冰水和熱水。",
      action:"浸入兩槽",
      aim(x,y,s,g){
        if(!g.first||y>78)return null;
        const i=pick((x-66)/116,4);
        return [i,(s[i]+1)%3];
      },
      judge(s){
        const pair=sample(s),ice=pair[0]-target[0],hot=pair[1]-target[1];
        const ok=Math.abs(ice)<=.03&&Math.abs(hot)<=.03;
        return [ok,"0°C → "+fmt(pair[0])+" kΩ · 50°C → "+fmt(pair[1])+" kΩ。"+
          (ok?"兩槽的總阻都吻合。":ice+hot>.05?"兩槽總和過高，減少熱敏材料的阻值占比。":
          ice+hot< -.05?"兩槽總和過低，增加熱敏材料的阻值占比。":
          hot>0?"熱水的總阻偏高。比較金屬和定阻的差別。":"熱水的總阻偏低，找出受熱會增阻的色環。")];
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

  kit.field("current-field","沿封閉路徑巡查電流",v=>{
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
      prompt:"穩定直流，⊙ 向外、⊗ 向內，單位 A。沿箭頭繞線，∮B·dℓ/μ₀ 等於框內淨電流。"+
        (v===2?"順時針以向內為正，圈至多 12 格使它為 +6 A。":
        v===1?"圈至少 9 條線，使它為零。":"逆時針以向外為正，圈至多 8 格使它為 +9 A。"),
      hint:"先加框內同方向的電流，再看兩個方向相差多少。推動一條邊時，整排導線會一起進出。",
      why:"框外電流會改變沿途的磁場，但繞完整圈後貢獻為零。若框內淨電流為零，就能斷言每一處的磁場都為零嗎？",
      axes:["左擴","右擴","上擴","下擴"].map((d,i)=>({label:d+"（格）",choices:series(0,i<2?3:2),start:1})),
      motion:{ms:3550,labels:["依箭頭起算","繞過前兩條邊","閉合算出淨電流"]},
      gesture:"拉金邊改一邊，拉角落改兩邊。從框內拖，可保持格數平移整圈。中央導線始終在框內，白點沿指定方向累計讀值。",
      action:"巡測一圈",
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
        return [size&&net===goal,"向外 "+out+" A，向內 "+into+" A。沿箭頭得 "+sign(net)+" A。"+
          (!size?(v===1?"導線太少，試著成對納入方向相反的電流。":"框太大，找能用較少格數補足差額的導線。"):
          net===goal?"整圈量測吻合。":(net<goal)===(sense>0)?"納入更多向外電流，或排除向內電流。":"納入更多向內電流，或排除向外電流。")];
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
        W(419,24,"格數 "+area,blue,18); W(419,61,n+" 條線",ink,18);
        R(376,88,94,95,bg,steel,8);
        W(423,112,tested&&progress<1?"∫B·dℓ/μ₀":"∮B·dℓ/μ₀",dim,17);
        W(423,152,tested?sign(progress===1?net:Math.round(sum*100)/100)+" A":"?",mint,20);
      }
    };
  });

  // Unlike a crossed-field selector, a common accelerating voltage does not give all ions the same speed.
  kit.field("mass-spec","從三條曝光帶重建離子源",v=>{
    const ref=v===1?1:0,step=v===2?-1:1,codes=["⁴⁰Ar","²⁴Mg"];
    const target=[[20.4,15.8,24.9],[40.7,22.3,24.9],[28.8,22.3,26.3]][v];
    const gap=d=>108+15*d;
    function scan([a,b,d]){
      const diameter=(k,l)=>Math.sqrt(10.364*[40,24][k]*l/[a,b][k]);
      return [diameter(0,d),diameter(1,d),diameter(ref,d+step)];
    }
    return {
      prompt:"⁴⁰Ar、²⁴Mg 靜止起，經 500 V/cm 加速 d cm，垂直入 0.2 T。直徑 "+
        target.slice(0,2).join("、")+" cm。"+(step>0?"d+1":"d−1")+" 時 "+codes[ref]+" "+target[2]+" cm，各 ±0.1。",
      hint:"電場固定 500 V/cm，動能為電荷乘電壓。質量數 M、電荷 +ze 時，直徑平方約 10.364 Md/z（cm²）。同種離子兩次的平方比能消掉什麼？",
      why:"同一電壓下電荷越大，離子跑得越快，卻彎得更急。若同時把距離和兩種電荷加倍，哪一條曝光帶能分辨？",
      axes:[...codes.map(label=>({label:label+" (+e)",choices:[1,2,3],start:0})),
        {label:"d (cm)",choices:series(2,6),start:1}],
      motion:{ms:3600,labels:["三束同步起步","比較彎轉快慢","量半圈的直徑"]},
      gesture:"點氬、鎂離子改電荷，拖任一電極的數字改間距（cm）。三排連動，白線是原底片，彎軌為斜視圖。",
      action:"疊印底片",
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
          (miss<0?"兩次加速都能重現原底片。":miss===2?"前兩條相符。保持 d/z 不變，改變 d 再試。":
          (data[miss]>target[miss]?"直徑太大，縮短間距或增加電荷。":"直徑太小，拉開電極或減少電荷。"))];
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

  kit.field("hall-effect","旋轉探頭還原磁場向量",v=>{
    const step=[90,60,120][v],axes=[0,step,2*step],rad=angle=>angle*pi/180;
    const target=[[-4,4.2,2],[7.93,1,-5.93],[-1.46,2,5.46]][v];
    const signal=([angle,B,zero])=>axes.map(n=>zero+2*B*Math.cos(rad(angle-n)));
    return {
      prompt:"每 1 mT 法向磁場加 2 mV。法線在 "+axes.join("°、")+
        "° 時讀到 "+target.join("、")+" mV。復原平面磁場和零偏，各讀值 ±0.02 mV。",
      hint:["先平均相反方向的讀值。扣掉平均後，哪兩筆能給水平與垂直分量？",
        "0° 和 120° 的單位向量相加等於 60° 的單位向量。把對應電壓相加再扣除中間那筆，還剩什麼？",
        "三條法線均分一圈，三個投影的和為零。先找共同零偏，再用讀值最大的探頭縮小方向範圍。"][v],
      why:"探頭只看得見磁場在法線方向的分量。若磁場還有垂直圖面的分量，這三個讀值能發現嗎？",
      axes:[{label:"磁場角度（°）",choices:series(0,330,30),rail:true},
        {label:"B (mT)",choices:[1,2,3,4],start:2},{label:"零偏（mV）",choices:series(-2,2),start:2}],
      motion:{ms:3050,labels:["量第一支法線","旋轉到第二方向","比對三個投影"]},
      gesture:"由右逆時針量角，拖金箭頭改磁場，拖中央滑塊調零偏。白線為原讀值。",
      action:"轉動取樣",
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
          (ok?"三個投影與共同零偏都吻合。":Math.max(...delta)-Math.min(...delta)<.03?
          "三筆相差同一個量，平移零偏即可。":"先找三筆的共同零偏，再把磁場箭頭朝扣除零偏後讀值為正的方向旋轉。")];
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

  kit.field("cyclotron-frequency","拆解頻閃照片的漏圈",v=>{
    const first=[78,300,234][v],last=60*(v+1),scale=[1.5,-1.5,2/3][v];
    const roll=a=>((a%360)+360)%360;
    function expose([sense,n]){
      const total=sense*360*n+(sense>0?last:last-360);
      return [roll(total/10),roll(total*scale)];
    }
    return {
      prompt:"低速離子從最右起，逆時針為正。第 1、10 μs 在 "+first+"°、"+last+"°。還原轉向與完整圈數（≤4）。若"+
        ["磁場增至 1.5 倍","磁場反向且增至 1.5 倍","電荷加倍、質量變三倍"][v]+"，預測第 10 μs 新方位。",
      hint:"順時針走到同一點要用負角。先把末幀補上完整圈數，除以 10 比對早期照片。角速度大小為 |q|B/m。",
      why:"單張照片藏住整圈。較短曝光間隔能把候選頻率分開。若只把入射速率加倍，方位和實際半徑各如何改變？",
      axes:[{label:"繞行方向",choices:[[1,"逆時針"],[-1,"順時針"]]},
        {label:"完整圈數",choices:series(0,4)},{label:"新方位（°）",choices:series(0,330,30),rail:true}],
      motion:{ms:4000,mid:0.1,labels:["從最右端開始","拍第 1 微秒","對照第 10 微秒"]},
      gesture:"點左盤換向，點中間底片補圈，拖右盤的金色缺口。白點為 1 μs，藍點為 10 μs。",
      action:"重曝比對",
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
          (early!==first?"先核對早期照片。每補一整圈，早期照片只移動十分之一圈。":
          gate!==s[2]?"圈數已確認。改變磁場或質荷比時，連完整的圈數也要一起縮放。":
          "新條件下 10 μs → "+gate+"°，正好通過缺口。")];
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

  kit.field("photoelectric","分派四束光子脈衝",v=>{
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
      prompt:"每束不拆分，A、B 功函數 2、2.4 eV。超過門檻每光子出一電子，餘能全轉動能。"+
        ["限 21 eV 光能，兩片出電子數相同且各至少 4 顆。","限 20 eV 光能，兩片電子總動能相同且各出至少 3 顆。",
        "四束全開，兩片都出電子，共 7 顆、總動能 4 eV。"][v],
      hint:"每列是單顆能量乘光子數。先判斷每束照兩種材料時能各放出幾顆電子。算動能時，每顆都要付一次功函數。",
      why:"相同光能分給許多低能光子，可能一顆電子也放不出。若要求電子數相同，兩片電子的總動能也一定相同嗎？",
      axes:energies.map((e,i)=>({label:(e/10).toFixed(1)+" eV × "+counts[i],choices:[[0,"熄燈"],[1,"A"],[2,"B"]]})),
      motion:{ms:2850,labels:["發出光子脈衝","光子陸續到達","核對電子數與動能"]},
      gesture:"把每列光源拖到 A 或 B，拖回左邊關閉。也能點光源切換。N 為電子數，K 為總動能。",
      action:"同步曝光",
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
        return [ok,"A/B：N = "+N.join("/")+" · K = "+K.map(k=>k/10).join("/")+" eV。光能 "+light/10+" eV。"+
          (ok?"電子數和能量都吻合。":light>limit?"光能超額，留意沒有放出電子的光束。":
          v===2&&!active?"接通每束光。能否讓其中一束低於門檻？":
          Math.min(...N)<[4,3,1][v]?"有一片電子太少，看看光子能量是否超過門檻。":
          v===0?"先把光子數合成相同的兩組。":v===1?"調換光束，改變各片每顆電子的餘能。":
          "核對少掉幾顆電子，再比較兩片功函數。")];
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

  kit.field("x-ray-tube","校直底片上的波長尺",v=>{
    const observed=[[18,38,29],[27.5,42.5,24.125],[22.5,47.5,28.5]][v];
    const pos=x=>53+x*5.6;
    const point=(a,b,pm)=>a+(pm-10)*(b-a)/40;
    const marks=([a,b,U])=>[62,31,U].map(kV=>point(a,b,1240/kV));
    return {
      prompt:"波長與底片格號呈直線關係。62、31 kV 和未知管壓的短波端在第 "+observed.join("、")+
        " 格。復原 10、50 pm 刻度的位置及管壓，各 ±0.1 格。",
      hint:"短波端的 pm 數等於 1240 除以 kV 數。兩個已知電壓可求出每 pm 跨幾格。第三條可能落在兩個參考點之外。",
      why:"尺的零點和倍率都可能偏移，兩個標準才定得下一條直線。若中間再放一個標準，量到的誤差能否揭露底片彎曲？",
      axes:[{label:"10 pm（格）",choices:series(8,20,2),rail:true,start:3},
        {label:"50 pm（格）",choices:series(44,60,2),rail:true,start:4},
        {label:"未知管壓（kV）",choices:series(25,80,5),rail:true,start:2}],
      motion:{ms:2900,mid:0.6666666666666666,labels:["從波長尺投影","核對兩個標準","反查未知管壓"]},
      gesture:"拉下方尺的兩端校準，拖第三條光譜的藍點換管壓。白線是原始截止位置。",
      action:"比對三譜",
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
        return [ok,"Δx = "+[a,b,c].map(d=>sign(Math.round(d*100)/100)).join("、")+" 格。"+
          (ok?"三條短波端都已對齊。":!hit(a)||!hit(b)?Math.abs(a-b)<.1?
          "兩個參考點偏移相同，整把尺平移。":a>b?"兩個參考點相距太近，拉長尺。":"兩個參考點相距太遠，縮短尺。":
          c>0?"刻度已對齊。未知管壓過低，短波端太靠右。":"刻度已對齊。未知管壓過高，短波端太靠左。")];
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

  kit.field("ohms","兩塊等面積的負載圖",v=>{
    const emf=[12,12,24][v],r=[6,4,12][v],loads=[1,2,3,4,6,8,9,12,16,18,24,36];
    function read(R){
      const I=emf/(r+R),U=emf-I*r;
      return {I,U,P:I*U,eta:U/emf};
    }
    const tile=j=>[342+54*(j%3),28+48*Math.floor(j/3)];
    const plug=y=>Math.abs(y-48)<=44?0:Math.abs(y-151)<=44?1:-1;
    return {
      prompt:emf+" V 電源內阻 "+r+" Ω，分別接 A、B。讓負載功率完全相等，A 電流較大，"+
        ["各至少 4 W，B 效率至少 72%。","各為 8 W，B 電壓至少是 A 的兩倍。","A、B 效率分別至少 35%、60%。"][v]+
        "效率為端電壓除以電動勢。",
      hint:"兩個矩形共用一個原點。扣掉重疊部分，只比較多出的兩塊面積。要讓 A 的電流較大，哪一塊該高而窄？",
      why:"等功率的兩個不同工作點，端電壓相加等於電動勢。若兩邊接一樣大的散熱器，哪台電源內部更容易過熱？",
      axes:["A","B"].map((d,k)=>({label:d+" (Ω)",choices:loads,rail:true,start:k?8:4})),
      motion:{ms:2850,labels:["框出 A 的功率","保持面積換寬高","疊到 B 比較"]},
      gesture:"從右邊拖一個電阻到 A 或 B 插座，也能從插座拖去挑阻值。兩插座互拖可交換。金框回放 A 的等面積變形。",
      action:"量功率",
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
          (ok?"同功率下 B 的內阻損耗較少。":a>=b?"讓 A 的工作點高於 B。先比較兩個負載的阻值。":
          !equal?"保持一個電阻不動，對照金框的右上角和另一個工作點。":
          v===0?A.P<4?"功率太低，往中點靠近。":"讓 B 的框變寬，提高它的效率。":
          v===1?"功率已相等，改變兩點離中點的距離讓面積對準目標。":
          A.eta<.35?"讓 A 的框變寬，提高它的效率。":"讓 B 的框變寬，提高它的效率。")];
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

  kit.field("rl-transient","截取能量分流的片段",v=>{
    const current=t=>1-Math.exp(-t/100); // A; t in ms, tau = L/R = 100 ms
    const X=t=>32+1.04*t;
    function energy([t,d]){
      const a=current(t),b=current(t+d),mag=500*(b*b-a*a);
      const supply=10*(d-100*(b-a));
      return {mag,heat:supply-mag,b};
    }
    return {
      prompt:"10 V、10 Ω、1 H 串聯，從零接通。截一段紀錄，使"+
        ["磁能增加 200 ± 5 mJ，末電流不超過 0.75 A。","磁能增量和焦耳熱各至少 80 mJ，相差不超過 3 mJ。",
          "磁能增加 140 ± 3 mJ，焦耳熱為增量的 2 至 3 倍。"][v],
      hint:"t 用 ms，I = 1−exp(−t/100) A。綠帶厚度為 10I(1−I)，紅帶厚度為 10I²。上緣是電源功率 10I。兩帶在哪個時刻一樣厚？",
      why:"綠帶面積等於兩端 ½LI² 的差。電流接近穩態後，即使電源持續輸出，為何幾乎全變成熱？",
      axes:[{label:"起點（ms）",choices:series(0,150,10),rail:true,start:3},
        {label:"窗寬（ms）",choices:series(10,160,10),rail:true,start:5}],
      motion:{ms:2700,labels:["窗內從零累計","比較前半窗面積","核對全窗能量"]},
      gesture:"在功率圖上橫刷一段時間。拖上方金把手平移，拖藍珠只改右界。綠帶累積磁能，紅帶累積熱量。右下長條將兩者合成一整份。",
      action:"積分取樣",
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
          (ok?"時間窗保留了所需的能量分配。":v===0&&b>.75?"末電流過大，把右界往前移。":
          v===1&&Math.min(mag,heat)<80?"兩種能量至少有一項不足，試著加寬。":
          (v===1&&difference>3)||(v===2&&heat>3*mag)?"紅色面積占比過高，往較早的時刻移。":
          (v===1&&difference< -3)||(v===2&&heat<2*mag)?"紅色面積占比不足，往較晚的時刻移。":
          mag<(v===0?200:140)?"儲能不足，試著加寬。":"儲能太多，試著縮窗。")];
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

  kit.field("rlc-resonance","拼接兩個頻率的電壓向量",v=>{
    const scale=[2,.5,2][v],target=[[5,11.4],[5,12.85],[6.71,3]][v];
    function read([a,b],f){
      const L=a*f,C=b/f,d=L-C;
      return {L,C,d,U:Math.hypot(3,d)};
    }
    return {
      prompt:"串聯 RLC，兩次都維持 1 A 有效值，電阻端 3 V。原頻率電源 "+target[0]+" V。"+
        ["電流落後。倍頻後 ","電流超前。半頻後 ","電流超前。倍頻後共振，"][v]+target[1]+
        " V。復原原頻率下線圈與電容電壓，各次 ±0.02 V。",
      hint:"電阻電壓沿電流方向。線圈向上、電容向下，兩者相減才是直角三角形的另一邊。倍頻時，哪支箭頭加倍，哪支減半？",
      why:"電流固定時，感抗隨頻率增大，容抗隨頻率減小。共振時電源只需 3 V，線圈或電容單獨的電壓能高過它嗎？",
      axes:[{label:"線圈電壓（V）",choices:series(1,8),rail:true,start:3},
        {label:"電容電壓（V）",choices:series(1,8),rail:true,start:3}],
      motion:{ms:2800,labels:["從電阻電壓出發","加上線圈電壓","疊加電容電壓"]},
      gesture:"拖左圖綠珠調線圈，拖藍珠調電容。拉中間的金扣，兩支箭頭會等量伸縮。右圖比例尺縮半，測後金箭頭是電源電壓。",
      action:"定電流測試",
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
          (ok?"兩個頻率都能閉合電壓向量。":!phase?
          (v===0?"電流落後，線圈箭頭應該較長。":"電流超前，電容箭頭應該較長。"):
          !match(a,0)?"先調兩支箭頭的長度差，讓左圖金色向量達標。":
          "左圖符合。上下拉金扣保持左圖的電壓差，觀察右圖怎麼變。")];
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

  kit.field("electric-potential","接力分配三顆金屬球的電荷",v=>{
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
      prompt:"相距很遠的 A、B、C 球半徑 1、2、3 cm，起初 "+initial.map(sign).join("、")+
        " nC。接線三次，每次等電位後斷開。"+
        ["最後 A、B 等電位，B、C 電量相同且非零。","最後 A 為 −900 V，B、C 同為正等電位。",
          "最後最高與最低電位差不超過 120 V。"][v],
      hint:"半徑 r 用 cm、電量 q 用 nC 時，球面電位是 900q/r V。每次只重分配兩球電量的總和，按半徑比例分。從最後同電位的球倒推。",
      why:"一條線能讓兩球同電位，卻可能破壞上次的平衡。若依序把三對球反覆相接，最後各球分到的電荷會接近什麼比例？",
      axes:[1,2,3].map(i=>({label:i+" →",start:[1,0,2][i-1],choices:[[0,"A—B"],[1,"B—C"],[2,"C—A"]]})),
      motion:{ms:3900,labels:["比較初始電位","追蹤第二次分電","第三次達到等勢"]},
      gesture:"每排從一球拖到另一球接線，從上往下執行。拖金扣移動整排接線，其餘各排依序讓位。第一排先顯示初始電位。",
      action:"逐次接線",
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
          (ok?"最後的電荷分布吻合。":v===0?"電量相同的兩顆異徑球並不等電位。留意最後接線的球。":
          v===1?"A 最後要帶負電，檢查它最後接線時兩球總電量的正負。":
          "先消除明顯的電位差，再用第三球重新分配。")];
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

  kit.field("coil-torque","給旋轉線圈畫一段通電弧",v=>{
    const budget=[2,4.5,6][v],cos=a=>Math.cos(a*pi/180);
    function work([start,span,I]){
      const end=start+span,exact=I*(cos(start)-cos(end)),net=Math.abs(exact)<1e-12?0:exact;
      const crossing=start<180&&end>180;
      const positive=crossing?I*(cos(start)+1):start<180?net:
        end>360?I*(1-cos(end)):0;
      return {positive,net,heat:I*I*span/180,crossing};
    }
    return {
      prompt:"1 Ω 線圈由外力維持 180°/s，每圈通電一段，力矩 I sinθ mN·m。每圈限熱 "+
        budget+" J。"+["磁力做功至少 2.7 mJ。","磁力吸收機械能至少 4 mJ。",
        "先做正功至少 1.5 mJ，再做負功，淨功為零。"][v],
      hint:"掃過 θ₁ 到 θ₂，磁力做功為 I(cosθ₁−cosθ₂) mJ。面積有正負，發熱卻不會互相抵銷。通電時間乘 I² 是焦耳熱。",
      why:"磁功隨電流成比例，發熱卻隨電流平方成長。若把通電弧移到力矩最高的一段，能否以更少的熱達到相同做功？",
      axes:[{label:"起始角（°）",choices:series(0,330,30),rail:true},
        {label:"弧長（°）",choices:series(30,180,30),start:2},{label:"I (A)",choices:[1,2,3]}],
      motion:{ms:3150,labels:["轉到通電起點","量前半弧做功","累加有號面積"]},
      gesture:"從右方算 0°，在圓環逆時針畫出通電弧，點中央換電流。右圖為一圈的磁力矩。",
      action:"試轉一圈",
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
          (ok?"磁功和熱量都符合要求。":!cool?"熱量過高，縮短通電弧或減小電流。":
          v===0?"讓通電弧多覆蓋正力矩較大的區域。":v===1?"找力矩為負的一側，增加紅色面積。":
          !crossing?"通電時先跨過正力矩，再進入負力矩。":positive<1.5?"正功不足，擴大綠色面積。":
          "固定弧長平移，直到正負面積相等。")];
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

  kit.field("eddy-current","鋪設渦流減速帶",v=>{
    const screen=4;
    function trip([x,d,b]){
      const slope=2*b,mid=8-slope*clip(screen-x,0,d),exit=8-slope*d;
      const time=exit>0?x/8+Math.log(8/exit)/slope+(8-x-d)/exit:null;
      const heat=.25*(64-exit*exit);
      return {mid,exit,time,heat};
    }
    return {
      prompt:"0.5 kg 車以 8 m/s 滑過 8 m 平道，只有磁帶內受阻力 −bv（SI）。"+
        ["出口 4 m/s，全程 1.44 ± 0.01 s。",
        "中點 5 m/s，出口 2 m/s，每米帶長平均吸熱至多 4 J。",
        "中點 3 m/s，車無限接近 5.5 m 處但不穿出磁帶。"][v],
      hint:"由 ma = mv dv/dx，磁帶內每前進 1 m，速率就少 2b m/s。速度隨時間按指數衰減。把磁帶後移，車會多跑哪一段速度？",
      why:"磁帶位置會改變到達時間，帶長和阻力則決定能否穿出。若把磁帶平移，什麼條件下總吸熱量不變？",
      axes:[{label:"磁帶起點（m）",choices:series(0,4,.5),rail:true,start:2},
        {label:"帶長（m）",choices:[1,2,3,4],start:1},{label:"b (kg/s)",choices:[.25,.5,.75,1],start:1}],
      motion:{ms:3250,labels:["滑車從零點出發","追蹤減速和間距","比較每 0.2 秒間距"]},
      gesture:"在軌道上拖金色帶頭和藍色尾端，點下方換阻尼。試車後白點每隔 0.2 s 留一筆位置。",
      action:"滑行測速",
      aim(x,y,[a,d],g){
        if(g.first)g.part=y>140?2:x<32+52*(a+d/2)?0:1;
        if(g.part===2)return [2,pick((x-100)/106,4)];
        if(g.part===0)return [0,pick((x-32)/26,9)];
        return [1,pick((x-32)/52-a-1,4)];
      },
      judge(s){
        const {mid,exit,time,heat}=trip(s),average=heat/s[1];
        const ok=[exit===4&&Math.abs(time-1.44)<=.01,mid===5&&exit===2&&average<=4,!exit&&mid===3][v];
        return [ok,"中點 "+mid+" m/s。"+(time?"出口 "+exit+" m/s · "+time.toFixed(3)+" s。":"無法穿出。")+
          "Q/L = "+fmt(average)+" J/m。"+
          (ok?"軌跡符合測速與煞車條件。":v===2&&exit?"磁帶仍能穿出，增加 b 或帶長。":
          v===1&&average>4?"熱量太集中，把減速分散到更長的磁帶。":
          v!==2&&exit!==[4,2][v]?"先用阻力和帶長的乘積控制出口速度。":
          v===0?"出口速度已對準，平移磁帶改變快慢兩段的長度。":"移動帶頭，改變中點前已經減速的距離。")];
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

  kit.field("dc-motor","把飛輪的動能送回電源",v=>{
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
      prompt:"飛輪初速 120 rad/s，動能 72 J。馬達回送電流給定電壓儲能器，降到設定轉速就斷開。"+
        ["在 0.50 s 內恰好回收 12 J。","回收至少 23 J，線圈發熱不超過 18 J。","在 0.65 s 內把飛輪的動能降至 32 J 以下，並回收至少 10 J。"][v],
      hint:"忽略摩擦，線阻 1 Ω。轉速 ω 時電動勢 e＝ω/10 V，儲能器電壓 U。電流為 (e−U) A，回收 U(12−e) J，剩餘動能 e²/2 J。"+
        ["若兩組設定回收一樣多，哪一組比較快斷開？","把少掉的動能扣除回收量，剩下的能量去了哪裡？","儲能器電壓越貼近電動勢，電流越小。試著兼顧回收量和減速時間。"][v],
      why:"回送電流也產生反向力矩。調高儲能器電壓能少浪費一部分能量，卻可能煞得更慢。當電動勢降到與它相等，還有電流嗎？",
      axes:[{label:"儲能器電壓 U（V）",choices:series(1.5,6,.5),start:1,rail:true},
        {label:"斷開轉速（rad/s）",choices:series(70,110,5),start:7,rail:true}],
      motion:{ms:3300,labels:["飛輪開始回送","追蹤減速與發熱","到達斷開轉速"]},
      gesture:"下排選儲能電壓。轉動金色斷開標，或拉藍條上方的金扣，從剩餘動能反推斷開轉速。綠條記回收電能，紅條記發熱量。",
      action:"測試回送",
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
        return [ok,fmt(time)+" s，回收 "+energy(saved)+" J，發熱 "+energy(heat)+" J，剩餘 "+energy(spin)+" J。"+
          (ok?"三種能量合計仍為 72 J。":v===2&&s[1]>80?"斷得太早，飛輪還留著太多動能。想想轉速減半時動能剩多少。":
            v!==1&&time>(v===0 ? .5 : .65)?"煞得太慢。比較電動勢與儲能電壓的差。":
            v===1&&heat>18?"同樣的末速，哪個儲能電壓能減少內耗？":"回收量等於儲能電壓乘上流過的總電量。試著改變其中一項。")];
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

  kit.field("biot-savart-axis","探出地板下的圓線圈",v=>{
    const goal=[[64.34,21.45,8.42],[12.63,9.98,5.22],[32.97,-14.39,14.3]][v],h=[0,3,6];
    function readings([r,d,n]){
      const B=z=>20*pi*n*r*r/(r*r+(z+d)**2)**1.5;
      return h.map((z,i)=>v===1?B(z)-B(z+2):B(z)*(v===2?[1,-1,2][i]:1));
    }
    return {
      prompt:"沿埋藏線圈軸線，在離地 0、3、6 cm 處"+
        ["通 1 A 測磁場","通 1 A，測各處減去再高 2 cm 的磁場差","依序通 1、−1、2 A 測磁場"][v]+
        "，得 "+goal.join("、")+" μT。復原線圈，各 ±0.1 μT。",
      hint:"以 cm、A、μT 計，N 匝半徑 r 的軸上磁場為 20πNIr²/(r²+z²)³ᐟ²。z 要加上埋深。先看不同高度讀值的比，能消掉哪個未知數？",
      why:"匝數只改變整條曲線的倍率，半徑和埋深還能改變形狀。若所有探頭都離線圈很遠，半徑和匝數會更容易分開嗎？",
      axes:[{label:"半徑（cm）",choices:series(2,8),rail:true,start:3},
        {label:"埋深（cm）",choices:series(2,7),start:2},{label:"線圈匝數",choices:series(2,12,2),start:1}],
      motion:{ms:3300,labels:["沿地面讀磁場","探頭升至 3 cm","量到 6 cm 比曲線"]},
      gesture:"上下拖線圈中心改埋深，左右拖金色端點改半徑，點右下角換匝數。白字為紀錄。圖中橫向長度以這次最大讀值為準。",
      action:"比對探頭",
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
          (ok?"三處磁場資料都符合。":Math.max(...ratios)-Math.min(...ratios)<.005?
          "三筆都相差同一倍率，檢查匝數。":v===2?"先把各次讀值除以對應的帶符號電流，再比較衰減快慢。":
          v===1?"比較近地和高處兩組差分的比率，留意場隨高度變化最快的位置。":
          "比較磁場隨高度衰減的快慢，改變半徑和埋深。")];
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
