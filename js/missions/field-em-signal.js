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

  kit.field("closed-circuit-emf","拼一組不掉電的電池",v=>{
    const [limit,amps,mini,rest,cap]=[[6,2,3.8,0,5],[12,3,5.1,.5,5.95],[8,4,2.5,0,0]][v];
    const voltage=(n,m,i)=>n*(1.5-.2*i/m);
    const read=([n,m])=>[n*m,voltage(n,m,amps),v===2?amps/m:voltage(n,m,rest)];
    // Test one cell, a series pair, or a parallel pair. Both readings use
    // the total current of the reference pack, not each cell's current.
    const [cols,rows,low,high]=[[1,1,0,2],[2,1,1,2],[1,2,2,4]][v];
    const sample=i=>i+" A → "+fmt(voltage(cols,rows,i))+" V";
    const second=["空載 ≤ 5 V","0.5 A 時 ≤ 5.95 V","每顆電流 ≤ 1 A"][v];
    return {
      prompt:"同款電池內阻固定。"+["單顆試測 ","兩顆串聯試測 ","兩顆並聯試測 "][v]+
        sample(low)+"、"+sample(high)+"。限 "+limit+" 顆，各排相同。總電流 "+
        amps+" A 時 ≥ "+mini+" V，"+second+"。",
      hint:["空載電壓是電動勢。比較兩次讀值，電流每增加一安培，單顆少了幾伏？",
        "試測時兩顆分到相同的電壓，電流相同。先把每次電壓除以二，再往回推到零安培。",
        "試測時兩顆電壓相同，總電流各分一半。改變並聯排數後，先算每顆分到幾安培。"][v],
      why:"串聯提高電動勢，也會增加整排內阻。並聯能減輕每顆的負擔。若只有啟動時會掉電，該先從哪個方向擴充？",
      axes:[{label:"每排串聯顆數",choices:series(1,5),start:1},{label:"並聯排數",choices:series(1,4)}],
      motion:{ms:2650,labels:["先量輕載電壓","分攤各排電流","比較內阻壓降"]},
      gesture:"拖電池矩陣的右下角。左右增減串聯顆數，上下改排數。紅條是每顆內阻造成的壓降。",
      action:"啟動負載",
      aim(x,y){
        if(x>303||y<10||y>190)return null;
        return [[0,pick((x-46)/52,5)],[1,pick((y-35)/43,4)]];
      },
      judge(s){
        const [count,volts,b]=read(s),ok=count<=limit&&volts>=mini&&b<=(cap||1);
        return [ok,count+" 顆，"+amps+" A → "+fmt(volts)+" V · "+(v===2?"每顆 "+fmt(b)+" A":rest+" A → "+fmt(b)+" V")+"。"+
          (ok?"兩項限制都守住了。":count>limit?"電池數超出庫存。":b>(cap||1)?v===2?"讓更多排分攤電流。":"輕載電壓過高，先縮短每排。":"電壓不足。比較增加一排與每排多接一顆的效果。")];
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
          W(347,65,"試測",dim,17);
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
      gesture:"沿電阻串拖動表筆。上方控制紅筆，下方控制黑筆。藍條代表每格壓降。",
      action:"接表量測",
      aim(x,y,s,g){
        if(g.first&&x>=8&&x<=472&&y>23&&y<166)g.probe=y<94?0:1;
        return g.probe==null?null:[g.probe,pick((x-30)/35,13)];
      },
      judge(s){
        const {ref,drop,current}=meter(s);
        const gapOk=Math.abs(drop-want)<=.02,ok=gapOk&&Math.abs(ref-zero)<=.02;
        return [ok,"I = "+fmt(current)+" mA，黑筆 "+fmt(ref)+" V，表讀 "+sign(drop)+" V。"+
          (ok?"兩個電位都已復原。":drop*want<=0?"先讓兩筆的高低符合讀值正負。":gapOk?"讀值吻合。兩筆同時平移，保持間距。":
          Math.abs(drop)<Math.abs(want)?"兩筆電壓差太小，拉開間距。":"兩筆電壓差太大，縮短間距。")];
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
      gesture:"拖金色框的四邊，或拉動角落同時改兩邊。中央導線始終在框內。",
      action:"巡測一圈",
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
      gesture:"點兩個離子改電荷，左右拖金色電極改間距。第三排隨動，白線是原底片。彎軌以斜視圖呈現。",
      action:"疊印底片",
      aim(x,y,[a,b],g){
        if(g.first)g.plate=x>=92&&x<233;
        if(g.plate)return [2,pick((x-108)/15-2,5)];
        if(g.first&&x<92&&y<131)return y<66?[0,a%3]:[1,b%3];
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
        if(tested)W(96,15,fmt(10*progress)+" μs",ink,17);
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
    const point=(k,R)=>[37+240*k+172*read(R).eta,37+109*read(R).eta];
    return {
      prompt:emf+" V 電源內阻 "+r+" Ω，分別接 A、B。讓負載功率完全相等，A 電流較大，"+
        ["各至少 4 W，B 效率至少 72%。","各為 8 W，B 電壓至少是 A 的兩倍。","A、B 效率分別至少 35%、60%。"][v]+
        "效率為端電壓除以電動勢。",
      hint:"橫軸是端電壓，縱軸是電流。沿斜線移動時，哪個矮寬矩形能與高窄矩形面積相同？試比較兩邊電壓的和。",
      why:"等功率的兩個不同工作點，端電壓相加等於電動勢。若兩邊接一樣大的散熱器，哪台電源內部更容易過熱？",
      axes:["A","B"].map((d,k)=>({label:d+" (Ω)",choices:loads,rail:true,start:k?8:4})),
      motion:{ms:2750,labels:["框出 A 的功率","保持面積變形","疊到 B 比較"]},
      gesture:"拖兩張圖上的工作點，改變電壓和電流。亮框面積表示負載功率。回放時金框保持面積，交換兩軸所占比例。",
      action:"量功率",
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
          (ok?"同功率下 B 的內阻損耗較少。":a>=b?"讓左圖高於右圖，先分出兩種電流。":
          !equal?"比較兩張圖。把一點移到斜線中點另一側，讓兩點對稱。":
          v===0?A.P<4?"功率太低，往中點靠近。":"加寬右圖，提高 B 的效率。":
          v===1?"功率已相等，改變兩點離中點的距離讓面積對準目標。":
          A.eta<.35?"加寬左圖，提高 A 的效率。":"加寬右圖，提高 B 的效率。")];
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

  kit.field("rl-transient","截取能量分流的片段",v=>{
    const current=t=>1-Math.exp(-t/100); // A; t in ms, tau = L/R = 100 ms
    function energy([t,d]){
      const a=current(t),b=current(t+d),mag=500*(b*b-a*a);
      const supply=10*(d-100*(b-a));
      return {mag,heat:supply-mag,b};
    }
    return {
      prompt:"10 V、10 Ω、1 H 串聯，從零接通。截一段紀錄，使"+
        ["磁能增加 200 ± 5 mJ，末電流不超過 0.75 A。","磁能增量和焦耳熱各至少 80 mJ，相差不超過 3 mJ。",
          "磁能增加 140 ± 3 mJ，焦耳熱為增量的 2 至 3 倍。"][v],
      hint:"t 用 ms，I = 1−exp(−t/100) A。綠線功率為 10I(1−I)，紅線為 10I²。比較窗內曲線下的面積，哪一條在前段占優勢？",
      why:"綠線面積等於兩端 ½LI² 的差。電流接近穩態後，即使電源持續輸出，為何幾乎全變成熱？",
      axes:[{label:"起點（ms）",choices:series(0,150,10),rail:true,start:3},
        {label:"窗寬（ms）",choices:series(10,160,10),rail:true,start:5}],
      motion:{ms:2700,labels:["窗內從零累計","比較前半窗面積","核對全窗能量"]},
      gesture:"拖上方橫桿平移整扇窗，在曲線上拖出右界。綠為儲能功率，紅為發熱功率。",
      action:"積分取樣",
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
          (ok?"時間窗保留了所需的能量分配。":v===0&&b>.75?"末電流過大，把右界往前移。":
          v===1&&Math.min(mag,heat)<80?"兩種能量至少有一項不足，試著加寬。":
          (v===1&&difference>3)||(v===2&&heat>3*mag)?"紅色面積占比過高，往較早的時刻移。":
          (v===1&&difference< -3)||(v===2&&heat<2*mag)?"紅色面積占比不足，往較晚的時刻移。":
          mag<(v===0?200:140)?"儲能不足，試著加寬。":"儲能太多，試著縮窗。")];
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
      gesture:"左圖上拉綠箭頭調線圈，從綠端下拉藍箭頭調電容。金色為電源，右圖縮小一半。",
      action:"定電流測試",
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
          (ok?"兩個頻率都能閉合電壓向量。":!phase?
          (v===0?"電流落後，線圈箭頭應該較長。":"電流超前，電容箭頭應該較長。"):
          !match(a,0)?"先調兩支箭頭的長度差，讓左圖金色向量達標。":
          "左圖符合。兩支箭頭同步增減相同的電壓，再檢查右圖。")];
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
      gesture:"每列由一球拖到另一球，或點一下換線。由上往下接線。送驗後顯示各次電位（V）和正電荷移動方向。",
      action:"逐次接線",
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

  kit.field("dc-motor","替吊車配齒輪與捲筒",v=>{
    const loads=[[20],[30],[40,10]][v];
    function lift([teeth,r],F){
      const arm=.01*r*12/teeth,I=F*r*12/(10*teeth);
      return {I,speed:(12-I)*arm/.1,turns:100/(pi*r),eta:(12-I)/12};
    }
    return {
      prompt:"12 V 直流馬達，1 Ω，兩常數均 0.1（SI）。12 齒驅動，理想傳動，等速吊升 2 m。"+
        ["20 N：1.60 ± 0.01 m/s、至多 5 A、捲 7～8 圈。",
        "30 N：至少 1.10 m/s，效率至少 60%，捲不超過 8 圈。",
        "40、10 N 分別至少 0.8、1.6 m/s。限 7 A、7 圈。"][v],
      hint:"從動齒數除以 12 為減速比。筒半徑用 m，除以減速比得等效力臂 a。0.1I = Fa，0.1ω = 12−I，繩速 aω。捲繩圈數仍要用真實筒半徑。",
      why:"加大捲筒能讓每圈收更多繩，但馬達會因負載加重而減速。若筒半徑和從動齒數一起加倍，繩速和捲繩圈數會怎麼變？",
      axes:[{label:"從動齒數",choices:series(12,42,6),start:2},
        {label:"筒半徑（cm）",choices:series(1,7),rail:true,start:1}],
      motion:{ms:3050,mid:0.4,labels:["比較負載與扭矩","檢查起吊門檻","試看等速 20 ms"]},
      gesture:"點左側齒輪換從動輪，從右捲筒中心往外拖改半徑。虛線表示同軸，I 是平衡所需電流。底條白線是堵轉上限。",
      action:"試吊重物",
      aim(x,y,[teeth],g){
        if(g.first)g.gear=x<235;
        if(g.gear)return g.first?[0,((teeth-12)/6+1)%6]:null;
        return [1,pick(Math.hypot(x-309,y-77)/8-1,7)];
      },
      judge(s){
        const {turns,I,speed,eta}=lift(s,loads[0]),other=lift(s,10).speed;
        if(speed<=0)return [false,"平衡所需電流為 "+fmt(I)+" A，已無法上升。縮小筒徑或增加從動齒數。"];
        const ok=[Math.abs(speed-1.6)<=.01&&I<=5&&turns>=7&&turns<=8,
          speed>=1.1&&eta>=.6-1e-12&&turns<=8,speed>=.8&&other>=1.6&&I<=7&&turns<=7][v];
        return [ok,fmt(speed)+(v===2?" / "+fmt(other):"")+" m/s · "+fmt(I)+" A · η = "+fmt(eta*100)+"% · "+fmt(turns)+" 圈。"+
          (ok?"捲繩量和馬達工作點同時達標。":turns>(v===2?7:8)?"圈數過多，先換較大捲筒。":
          v===0&&turns<7?"圈數太少，縮小捲筒。":I>[5,4.8,7][v]?"電流太大，用較多從動齒分擔負載。":
          "比較增減齒數時，轉速和每轉捲繩距離的變化。")];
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
