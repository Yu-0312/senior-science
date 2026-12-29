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

  kit.field("e-deflection","讓兩束不同速度的電子對焦",v=>{
    const voltages=v===1?[600,300]:[200,400];
    const slow=voltages[0]<voltages[1]?0:1,scale=1.14,screen=D=>101+15*D;
    function flight([V,D]){
      // Coordinates along the beam are in cm, vertical displacements in mm.
      const y=(i,x)=>(i?4:-4)+10*V/voltages[i]*(x<4?x*x/8:x-2);
      const h=voltages.map((_,i)=>y(i,D+4));
      return {y,h,separation:h[0]-h[1]};
    }
    return {
      prompt:"電子從 −4、+4 mm 水平入射，先各經 "+voltages.join("、")+" V 加速。板長 4、距 2 cm。"+
        ["兩束在屏上重合，板壓差 ≤20 V，出板到屏 ≤15 cm。",
        "兩束在屏上重合，板壓差 ≤40 V，出板到屏 ≤12 cm。",
        "屏上上下對調仍相隔 8 mm，出板到屏 ≥15 cm。"][v],
      hint:"設上板比下板高 V，電子受力向上。加速電壓 U，出板到屏 D cm，升高量為 10V(D+2)/U mm。若要對調，慢束須多走多少高度？",
      why:"同一電場使較慢的電子偏轉更多。若兩束的加速電壓一起加倍，怎麼移動屏幕才能維持原來的光點？",
      axes:[{label:"上板減下板（V）",choices:series(-48,48,4),rail:true,start:12},
        {label:"出板到屏 D（cm）",choices:series(4,20,2),rail:true,start:2}],
      motion:{ms:3350,mid:.3,labels:["兩束同時入板","看快束先出板","在屏上量間距"]},
      gesture:"拖空心準星，讓慢束瞄準屏上某點。橫移時也會重算板壓。只改屏距就拉右側銀把手，只改板壓就撥底軌。一起發射兩束核對。",
      action:"投影雙束",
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
        return [ok,"藍、金高度 "+h.map(a=>a.toFixed(2)).join("、")+" mm。"+
          (ok?"兩束在指定屏距達成相對位置。":Math.abs(separation-goal)<1e-7?
          "相對位置正確，保持 V(D+2) 不變再配合限制。":separation< -8?
          "兩束越拉越開，先交換上、下板的電性。":separation<goal?
          "慢束還要多偏一些。加大板壓或延長出板後的飛行。":"慢束已超過目標，降低壓差或拉近銀幕。")];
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

  kit.field("circuit-sandbox","一條訊號線分辨三鍵合按",v=>{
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
      prompt:"12 V 經 "+pull+" kΩ 接訊號線。按鍵各把自己的電阻接到地。"+
        ["含全放開與同時按，八種電壓都可能偏差 ±0.22 V，讓讀值區間互不相碰。",
        "含全放開與同時按，八種電壓至少相隔 0.35 V，電源電流都不超過 3.7 mA。",
        "線上另有 5 kΩ 永久接地。含全放開與同時按，八種電壓至少相隔 0.37 V。"][v],
      hint:"先看哪兩列最接近。一起按時，接地支路的電導相加。支路越多，訊號線電壓越低。"+
        ["兩邊的誤差可能相向靠近。","哪一列的接地總電導最大？","沒有按鍵時，先算漏電支路造成的分壓。"][v],
      why:"接地電導相同的組合會送出同一個電壓。即使電導等距，分壓也不等距。若再加一顆按鍵，同樣的判讀精度還夠用嗎？",
      axes:["A","B","C"].map(k=>({label:k+" (kΩ)",choices:rack,start:2})),
      motion:{ms:4050,labels:["記下全放開的電壓","試按第一組雙鍵","找最接近的一對"]},
      gesture:"上下拉各支路的金色接點選阻值。右表依序試按，橫線代表全放開，亮框圈出目前電壓最接近的一對。",
      action:"試按八組",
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
          " V。最小差 "+d.toFixed(3)+" V，全按 "+i.toFixed(3)+" mA。"+
          (ok?"八種狀態都能辨認。":separate?"間距足夠，但全按時電流太大。試著提高接地支路的等效電阻。":
          "比較這兩組的接地支路。先換只出現在其中一組的阻值，觀察電壓差。")];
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

  kit.field("diode-rectifier","替整流脈衝劃出導通區",v=>{
    function conduct([n,E,R]){
      const threshold=E+.5*n,alpha=Math.asin(threshold/10),span=pi-2*alpha;
      return {threshold,duty:n*span*50/pi,peak:1000*(10-threshold)/R,
        mean:500*n*(20*Math.cos(alpha)-threshold*span)/(pi*R)};
    }
    return {
      prompt:"10 V 峰值正弦，半波經 1 管、橋式經 2 管，每管降 0.5 V，再串反向電壓 E 和 R。"+
        ["導通占 66～67%，峰值 250 mA。","導通占 31～32%，峰值 112.5 mA。",
        "平均 72 ± 1 mA，峰值 ≤150 mA。"][v],
      hint:"把超過門檻的電壓減去門檻再除以 R。先看每週期有幾段導通，再比較導通寬度。電流曲線下面積除以週期便是平均電流。",
      why:"提高 E 會同時壓低峰值和縮短導通時間。若只把 R 加倍，導通時間也會減半嗎？",
      axes:[{label:"整流",choices:[[1,"半波"],[2,"橋式"]]},
        {label:"E (V)",choices:series(0,6),rail:true},{label:"R (Ω)",choices:[10,20,40,80]}],
      motion:{ms:3150,labels:["由過零點出發","正半波導通多久","比較全週期占空比"]},
      gesture:"上下拖虛線調 E，點右上換整流方式，點右下換 R。灰線是整流前電壓，綠色是導通餘量。百分比累計本週期已導通的部分。",
      action:"量脈衝",
      aim(x,y,[n,e,R],g){
        if(g.first)g.k=x<322?1:y<94?0:2;
        if(g.k===1)return [1,pick((103-y)/8-n*.5,7)];
        return g.first?(g.k?[2,(Math.log2(R/10)+1)%4]:[0,2-n]):null;
      },
      judge(s){
        const {duty,peak,mean}=conduct(s);
        const span=v===0?duty>=66&&duty<=67:duty>=31&&duty<=32;
        const ok=v===2?Math.abs(mean-72)<=1&&peak<=150:span&&peak===[250,112.5][v];
        return [ok,"導通 "+duty.toFixed(2)+"% · Iₘₐₓ = "+peak+" mA · Ī = "+mean.toFixed(2)+" mA。"+
          (ok?"導通時間與電流都符合。":v===2?peak>150?"峰值過大，增加電阻或提高門檻。":
          "峰值已受控，檢查另一半週有沒有貢獻電流。":span?"寬度吻合，只換電阻就能改變峰值。":
          "比較每週期的導通段數和各段寬度，先調到要求的占比。")];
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

  kit.field("oscilloscope","從示波器紀錄挑出異常脈衝",v=>{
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
      prompt:"示波器按脈寬搜尋，只計嚴格高於門檻的時間。峰值沒超過門檻或脈寬等於設定值都排除。"+
        ["只找出峰值最低的 D。","只保留 B、C、E，排除高而窄的脈衝。","只留下 E、F。注意兩個同高的低峰。"][v],
      hint:"三角脈衝高 H、底寬 D，在門檻 h 下量得的寬度為 D(1−h/H)，前提是 H>h。"+
        ["把門檻逐漸靠近最低峰，原本最寬的底還對應最寬的脈衝嗎？",
          "從較低門檻開始，找出要保留的三個脈寬中最小的那個，再和其他脈寬比。",
          "提高門檻能完全跳過哪些脈衝？剩下的脈衝中，哪兩個比較窄？"][v],
      why:"脈寬取決於兩次越過同一電壓的時刻。若所有峰值都加倍而底寬不變，怎樣重設示波器才能抓回原來的事件？",
      axes:[{label:"搜尋門檻（V）",choices:series(1,7,.5),rail:true,start:6},
        {label:"寬度基準（μs）",choices:series(.5,6,.5),rail:true,start:1},
        {label:"保留條件",choices:[[-1,"< 短於基準"],[1,"> 長於基準"]],start:1}],
      motion:{ms:3650,labels:["從紀錄左端起讀","比較前半段脈寬","檢查保留的脈衝"]},
      gesture:"上下拉金色門檻線，拖下方放大的時間尺，點選 < 或 >。每格 1 V、1 μs。測後各峰下列出脈寬，綠色打勾表示保留。",
      action:"搜尋脈衝",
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
        return [ok,"A 至 F 的脈寬 "+note+" μs。"+(hit?"保留 "+hit+"。":"未保留脈衝。")+
          (ok?"目標脈衝全部留下，沒有誤收。":
          rows.some(({width},i)=>!width&&want.includes("ABCDEF"[i]))?"有目標脈衝沒跨過門檻，先觀察峰值。":
          rows.some(({width},i)=>width===s[1]&&want.includes("ABCDEF"[i]))?"目標剛好等於基準，嚴格比較會略過它。":
          !hit?"檢查時間尺位於目標脈寬的哪一側。":
          "比較目標和其他脈衝的寬度。若交錯在一起，可換個高度再量。")];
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

  kit.field("household-circuit","分配待機與運轉的無功補償",v=>{
    const bank=[100,200,300,500],loads=[[200,800],[300,1000],[440,860]][v];
    function phases(s){
      return loads.map((q,k)=>{
        const Q=s.reduce((left,n,i)=>left-(n===1||n===2&&k?bank[i]:0),q);
        return {Q,I:Math.hypot(k?900:400,Q)/100};
      });
    }
    return {
      prompt:"模擬 100 V 正弦系統，待機與運轉各 400、900 W，無功 "+loads.join("、")+
        " var。"+["補償後電流各 ≤4.05、9.03 A。","使兩狀態電流都與電壓同相。",
        "待機不超前、運轉不落後，殘餘無功大小各 ≤50 var。"][v],
      hint:"電流為 √(P²+Q²)/100。每片按標值扣減無功 Q，常接兩時段都扣，聯動只在運轉時扣。Q 為負代表電流超前。",
      why:"電流變小能減少供電線路發熱。若忽略線路損失，只按負載消耗的有功電量計費，費用會變嗎？",
      axes:bank.map(n=>({label:n+" var",choices:[[0,"閒置"],[1,"常接"],[2,"聯動"]]})),
      motion:{ms:3400,labels:["先量補償前的電流","算完待機補償","切入運轉聯動"]},
      gesture:"把四片補償模組上下拖到閒置、常接或聯動列。右側試算表上方是待機，下方是運轉。",
      action:"模擬兩態",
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
          (ok?"兩狀態都符合，負載有功功率保持不變。":Math.abs(a.Q)>50?
          "先調常接片。待機的無功與聯動片無關。":"待機已接近，保留常接總量，再改變聯動片的組合。")];
      },
      draw({R,L,C,W,dim,steel,bg,ink,gold,mint,blue},s,tested,progress=1){
        const rows=["閒置","常接","聯動"],colors=[dim,gold,mint],count=Math.floor(8*progress);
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

  kit.field("bode-low-pass","把低通相移和傳輸延遲拆開",v=>{
    const f=v===1?2000:1000,target=[[-3.01,-135,-36.54],[-12.3,-165.96,-82.82],[-.26,-14.04,-93.58]][v];
    const gain=(u,c)=>-10*Math.log10(1+(u/c)**2);
    const phase=(u,[c,t])=>-Math.atan(u/c)*180/pi-.36*u*t;
    const wrap=a=>((a%360+540)%360)-180;
    const cut=[250,500,1000,2000,4000];
    // H = 1 / (1 + i f/fc). Its tip traces the lower semicircle.
    const tip=c=>{const r=f/c;return [21+154/(1+r*r),56+154*r/(1+r*r)];};
    return {
      prompt:"一階低通串接純延遲。"+f+" Hz 測得 "+target[0]+" dB、"+target[1]+"°。"+
        "250 Hz 相位 "+target[2]+"°。重建兩項參數，角度按整圈折返，讀值各 ±0.02。",
      hint:"延遲不改增益。低通增益為 −10 log₁₀(1+(f/fc)²)，相位為 −arctan(f/fc)。每延遲 1 ms 還要再減 0.36f 度。",
      why:"同一頻率相差整圈的延遲無法區分。為什麼較低頻率能幫忙確認高頻訊號繞了幾圈？",
      axes:[{label:"fc (Hz)",choices:[250,500,1000,2000,4000]},
        {label:"延遲（ms）",choices:series(0,1,.125),rail:true}],
      motion:{ms:3700,labels:["由振幅看低通","追高頻波峰","換低頻辨圈數"]},
      gesture:"沿半圓選低通的箭頭。再左右拖波形，兩列會平移相同時間。灰線只經低通，彩線另加延遲。底下金尺全長為 1 ms。",
      action:"雙頻取樣",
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
          (bad<0?"增益和兩個頻率的相位都吻合。":bad===0?"先用增益固定低通的轉角頻率。":bad===2?
          "高頻吻合仍可能差整圈。比較 250 Hz 的相位。":"從低頻落後角扣除低通本身的部分，剩下來自延遲。")];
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

  kit.field("parallel-plate-capacitor","校準雙電容位移尺",v=>{
    const step=v===2?1:0;
    function sensor([d,x]){
      const left=24/(d+x),right=24/(d-x);
      return {left,right,D:x/d,afterL:24/(d+x+step),afterR:d-x===step?null:24/(d-x-step)};
    }
    return {
      prompt:"兩外板離中心各 d mm，中板右移 x mm。每側電容為 24 除以間隙（mm），單位 pF。"+
        ["讓 (右−左)/總和=0.5，總和 ≥14。","讓 (右−左)/總和=−1/3，總和=9。",
        "再右移 1 mm，右電容加倍、左電容 ≤2.8，不能碰板。"][v],
      hint:"左縫為 d+x，右縫為 d−x。先把兩個倒數通分，差除以和能約去什麼？電容加倍時，間隙要變成幾倍？",
      why:"單側電容隨位移呈曲線，兩側的差除以和卻能直接測位移比例。若兩端各多一樣大的雜散電容，比例尺還準嗎？",
      axes:[{label:"半間距 d（mm）",choices:series(4,8),start:3},
        {label:"位移 x（mm）",choices:series(-3,3),rail:true,start:3}],
      motion:{ms:2750,labels:v===2?["中板先回中心","量設定偏移量","再試右移一格"]:["先把中板置中","移到測試位置","比兩邊間隙和讀數"]},
      gesture:"拖外板對稱開合，拖金色中板調位移。下方兩格顯示左右電容。",
      action:"讀取兩側",
      aim(x,y,[d,u],g){
        if(g.first)g.k=Math.abs(x-240-u*24)<=Math.abs(Math.abs(x-240)-d*24)?1:0;
        return g.k?[1,pick((x-240)/24+3,7)]:[0,pick(Math.abs(x-240)/24-4,5)];
      },
      judge(s){
        const {left,right,D,afterL,afterR}=sensor(s);
        if(afterR==null)return [false,"再右移會碰板，間隙為零時模型失效。"];
        const ok=[D===.5&&left+right>=14,Math.abs(D+1/3)<1e-8&&left+right===9,
          afterR===2*right&&afterL<=2.8][v];
        return [ok,"C = "+fmt(left)+" / "+fmt(right)+(step?" → "+fmt(afterL)+" / "+fmt(afterR):
          " · D = "+fmt(D)+" · Σ = "+fmt(left+right))+" pF。"+
          (ok?"兩側的間隙與電容關係吻合。":step?
          "先檢查右縫能否減半，再保持右縫不變調整左縫。":"先看兩側大小與比例，比例不變時縮小間隙能提高總和。")];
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

  kit.field("ac-generator","用三組繞線消掉發電機的雜波",v=>{
    // One turn in a slot offset by α contributes
    // sin(θ+α) + sin(3θ+3α)/3 volts at the specified rotation rate.
    const seriesOf=([l,m,r])=>[m+(l+r)/2,Math.sqrt(3)*(r-l)/2,(m-l-r)/3];
    const target=[[6,0,0],[0,0,3],[4.5,1.5*Math.sqrt(3),0]][v];
    const wave=([a,b,c],p)=>a*Math.sin(p)+b*Math.cos(p)+c*Math.sin(3*p);
    const value=x=>String(Math.round(100*x)/100);
    return {
      prompt:"定速發電機，三槽相位 α 為 −60°、0°、+60°。每匝產生 sin(θ+α)＋sin(3θ+3α)/3 V。"+
        ["串聯得到純 6 sin θ V。","串聯只留下 3 sin(3θ) V。","串聯得到純 3√3 sin(θ+30°) V。"][v],
      hint:"左右各一正匝的基頻為 ½ sin θ ∓ (√3/2) cos θ，三倍頻都與中央反相。反繞讓整槽電壓反號。"+
        ["怎樣分配左右兩組，能讓 cos θ 項先消失？","先讓左右兩槽的 cos θ 抵銷，再讓中央抵銷剩下的基頻。","把目標拆成 sin θ、cos θ 兩項。左右匝數的差只會改變其中一項。"][v],
      why:"繞線在空間上錯開，對不同頻率造成不同相位差。若轉速加倍，原本透過繞組抵銷的成分會重新出現嗎？",
      axes:["左槽（匝）","中槽（匝）","右槽（匝）"].map(label=>({label,choices:series(-4,4),rail:true,start:5})),
      motion:{ms:3300,mid:.25,labels:["轉子從零度出發","轉過四分之一圈","比對整圈波形"]},
      gesture:"從槽心往上捲正匝、往下反捲，拖回中央拆線。右圖虛線是目標，下排依序讀 sin θ、cos θ、sin 3θ 的係數。",
      action:"轉一圈",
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
        return [ok,"三個係數為 "+c.map(value).join("、")+" V。"+
          (ok?"三個成分都吻合，整圈波形一致。":!b?"先比較轉子在零度時的輸出。兩側各正繞一匝，在這裡的電壓正負相反。":!h?
            "三倍頻不合。正繞一匝時，側槽和中央槽的三倍頻相差半圈。":"左右匝數差和三倍頻都已吻合。調整兩側匝數總和時，別改變這兩個關係。")];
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

  kit.field("rail-rods","放手後兩棒如何追速",v=>{
    const [a,b]=[[1,1],[2,1],[1,2]][v],mu=a*b/(a+b),rest=v===2?.5:0;
    function slide([u,w],fraction=rest){
      const center=(a*u+b*w)/(a+b),delta=w-u;
      const left=center-b*delta*fraction/(a+b),right=center+a*delta*fraction/(a+b);
      return {left,right,gap:6+mu*delta*(1-fraction),heat:.5*mu*delta**2*(1-fraction**2)};
    }
    return {
      prompt:"兩棒相隔 6 m，左、右各 "+a+"、"+b+" kg。無摩擦與自感，B=1 T，軌距 1 m，總阻 1 Ω。"+
        ["終速都向右 1 m/s，終距 8 m。","最後都靜止，發熱 3 J，間距縮小。","初速不同，速差減半時左棒靜止、間距 7 m。"][v],
      hint:"兩棒受相反磁力，質心速度不變。令 μ 為兩質量乘積除以總和，初速差 Δ=右減左。此題速差剩 f 倍時，間距增加 μΔ(1−f) m。熱來自動能減少。",
      why:"電阻消耗的是兩棒相對運動的能量。若兩棒初速一起增加 1 m/s，最後的間距與熱量會改變嗎？",
      axes:["左棒初速","右棒初速"].map(label=>({label:label+" (m/s)",choices:series(-3,3),rail:true,start:3})),
      motion:{ms:3300,labels:v===2?["放開兩根棒","看速度差衰減","速度差減到一半"]:["放開兩根棒","速度差減到一半","觀察長時間極限"]},
      gesture:"拖上尺調左棒、下尺調右棒。空圈留在初速，箭頭和讀值顯示對地速度。畫面跟著質心移動，極限畫面會壓縮後段時間。",
      action:"放手滑行",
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
          (ok?"速度、間距與能量變化吻合。":v===1&&gap>=6?"左棒要先追近右棒，再一起減速。":
          (v===1?heat!==3:gap!==(v===2?7:8))?"先改初速之差，控制間距和相對動能。":"保留初速差，兩支箭頭一起加減相同的速度。")];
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

  kit.field("electromagnet","用三次通電寫入剩磁",v=>{
    const polarity=v===1?-1:1,level=[1,2,3,4];
    function rows(s){
      const domains=level.map(()=>-polarity);
      return s.map(I=>{
        level.forEach((h,k)=>{if(Math.abs(I)>=h)domains[k]=Math.sign(I);});
        return domains.slice();
      });
    }
    return {
      prompt:"四個等磁矩區門檻為 1～4 A，起初全"+(v===1?"指向右側":"指向左側")+
        "。達門檻才隨電流定向，斷電保留。依序送三脈衝，最後"+
        ["由易到難呈右、左、右、左。","只讓門檻 2 A 的區向右。","總磁矩為零，最難翻轉的區向右。"][v],
      hint:"正電流寫右，負電流寫左。某區最後的方向，只取決於最後一次達到它門檻的脈衝。先考慮最難翻轉的區。",
      why:"同樣回到零電流，鐵芯仍會記住一部分歷史。若只量總磁矩，能不能知道每個區域實際朝哪裡？",
      axes:[1,2,3].map(k=>({label:"I"+k+" (A)",choices:level.map(n=>n*(k===2?-polarity:polarity))})),
      motion:{ms:3850,labels:["先看初始磁區","第二脈衝到峰值","斷電觀察剩磁"]},
      gesture:"沿三個旋鈕外圈選電流。下排從左往右是各脈衝之後的磁區，四格門檻依序增加。",
      action:"斷電讀磁",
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
        return [ok,"M = "+word+"。"+(ok?"每一區都保留了指定方向。":Math.abs(s[0])<Math.abs(s[1])?
          "第二脈衝蓋掉了第一脈衝的全部效果。":"逐區回看最後一次翻轉。若末次電流太大，前面留下的方向會被改寫。")];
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

  kit.field("blackbody","從兩次食變拆開雙星",v=>{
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
      prompt:"同距黑體雙星，圓面均亮，主星 6000 K。小星從正中通過，前、後兩次總光度各跌 "+
        goal.join("%、")+"%（±0.03 個百分點）。復原小星。",
      hint:"兩次遮住的面積相同，失去的光度比直接反映兩星的單位面積亮度比。黑體每單位面積的總輻射功率正比於 T⁴。",
      why:"兩次下降一樣深，究竟代表兩顆星溫度相同，還是半徑相同？若只擦過邊緣，單靠食深還能求出半徑嗎？",
      axes:[{label:"小星半徑比",choices:sizes,start:1},{label:"小星溫度（K）",choices:temps}],
      motion:{ms:2900,labels:["從兩星外切開始","比較部分遮掩","記錄兩次中央食"]},
      gesture:"拖小星邊緣或金色半徑尺改大小。調下方分界改表溫，紫色占兩次失光之和的比例來自小星被遮住，綠色來自主星被遮住。",
      action:"測量食深",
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
          (ok?"前後兩次失去的光量都吻合。":Math.abs(m[0]/m[1]-goal[0]/goal[1])<.01?
          "兩次食深的比例接近，保留溫度再改遮住的面積。":"先看哪次下降較深。誰被遮住時掉得多，誰的表面就更亮。")];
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

  kit.field("matter-wave","轉晶台捕捉電子繞射",v=>{
    const U=[140.5,28.5,108.4][v],wl=1.227/Math.sqrt(U);
    const path=([d,a])=>2*d*Math.sin(a*pi/180)/wl;
    const pos=(a,r)=>[198+r*Math.cos(a*pi/180),122-r*Math.sin(a*pi/180)];
    return {
      prompt:"電子束由左射入，λ=1.227/√U nm。U="+U+" V。選晶面間距，轉晶片和探頭接收"+
        ["一階亮峰","朝左上方的亮峰","垂直向上的亮峰"][v]+"，程差容許 ±0.005λ。",
      hint:"沿晶面量入射角 θ，鏡向偏轉角是 2θ。相鄰晶面的路程差為 2d sinθ，差整數倍波長時波峰相疊。",
      why:"晶面選出方向，也決定兩路相差幾個波長。加速電壓升高，同一晶面的同階亮峰往前移還是往後移？",
      axes:[{label:"d (nm)",choices:[.2,.25,.3]},{label:"θ (°)",choices:series(10,65,5),rail:true,start:3},
        {label:"探頭偏轉角（°）",choices:series(20,130,10),rail:true,start:5}],
      motion:{ms:3250,labels:["比對相鄰晶面","算進入的額外路程","加上反射程差"]},
      gesture:"在下排抽換晶片，轉動中央金色晶面，拖外圈探頭。右盤一圈為一個波長。",
      action:"打入電子",
      aim(x,y,s,g){
        if(g.first)g.part=y>157?0:Math.hypot(x-198,y-122)<80?1:x<346?2:-1;
        const a=Math.atan2(Math.max(0,122-y),x-198)*180/pi;
        return g.part===0?[0,pick((x-88)/150,3)]:g.part<0?null:[g.part,pick(a/(5*g.part)-2,12)];
      },
      judge(s){
        const [,a,b]=s,n=path(s),m=Math.round(n),peak=m>=1&&Math.abs(n-m)<=.005;
        const goal=v===0?m===1:v===1?b>90:b===90;
        return [peak&&goal&&b===2*a,"Δs/λ = "+n.toFixed(4)+" · 2θ = "+2*a+"°。"+
          (b!==2*a?"探頭錯過鏡向。從入射方向算，要轉晶片角度的兩倍。":!peak?
          "兩路還沒對上波峰。調整晶面間距，或把晶片與探頭一起轉。":!goal?
          "收到亮峰了，再核對指定的階次或方向。":"兩路波峰相合，探頭也對準鏡向。")];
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

  kit.field("wheatstone","讓電橋分清彎曲和溫升",v=>{
    const types=[[0,"定阻 R"],[1,"上層 A"],[2,"中層 B"],[3,"下層 C"]];
    const bend=[100,110,100,90],warm=[100,106,106,106],name=["R","A","B","C"];
    const goal=[[1,0],[-.5,0],[0,.291]][v];
    const voltage=([a,b,c,d])=>[bend,warm].map(r=>10*(r[b]/(r[a]+r[b])-r[d]/(r[c]+r[d])));
    const socket=(x,y)=>x<243||x>462||y>153?-1:(x<351?0:2)+(y<82?0:1);
    return {
      prompt:"電橋上端 10 V，下端接地。各臂原為 100 Ω，表列單獨彎曲和升溫時阻值。讓左減右依序為 "+
        goal.join("、")+" V（各 ±0.001 V）。",
      hint:"每邊的中點電位是 10 V 乘下臂電阻占比。彎曲時上拉下壓，升溫時三層同增。定阻留在梁外。",
      why:"上、下臂同比例增阻，中點電位就不變。若梁的一面先熱，還能抵消溫差嗎？",
      axes:["左上臂","左下橋臂","右上臂","右下臂"].map(label=>({label,choices:types})),
      motion:{ms:3550,mid:0.4,labels:["先讓四臂同阻","只讓梁彎曲","復位後再升溫"]},
      gesture:"左表對應梁的三層及梁外定阻。把左表各列拖到橋臂，可重複選用。也可點橋臂輪換。量測時框內改顯示 Ω。",
      action:"分開施測",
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
          (bad<0?"兩次測試都符合，電橋能分辨所選效應。":bad?
          "升溫時只有 R 不變。看它出現在兩邊的上臂還是下臂。":
          "先看彎曲。把受拉的 A 從上臂換到下臂，同一邊的電位變化就會反向。")];
      },
      draw({R,L,W,C,ink,steel,mint,blue,bg,gold,dim,violet},s,tested,progress=1){
        const colors=[dim,gold,violet,blue],result=voltage(s);
        const flex=progress<=.4,heat=progress>=.6,ratio=flex?progress/.4:heat?(progress-.6)/.4:1-(progress-.4)/.2;
        const r=(heat?warm:bend).map(x=>100+(x-100)*ratio);
        const out=10*(r[s[1]]/(r[s[0]]+r[s[1]])-r[s[3]]/(r[s[2]]+r[s[3]]));
        W(103,18,"彎曲",mint,17);W(178,18,"加溫",gold,17);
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
        W(116,180,tested?"彎曲 "+(flex?out:result[0]).toFixed(4)+" V":"彎曲 ?",mint,18);
        W(358,180,tested&&heat?"升溫 "+out.toFixed(4)+" V":"升溫 ?",gold,18);
      }
    };
  });

  kit.field("semiconductor-led","用光子配比校準三色光源",v=>{
    const redPart=[[0,"0"],[.25,"1/4"],[1/3,"1/3"],[.4,"2/5"],[.5,"1/2"],[2/3,"2/3"],[.75,"3/4"]];
    const greenSplit=[[0,"0"],[.25,"1/4"],[1/3,"1/3"],[.5,"1/2"],[5/9,"5/9"],[2/3,"2/3"],[.75,"3/4"],[1,"1"]];
    const E=[2,2.4,3],nearest=(choices,val)=>choices.reduce((a,[b],k)=>Math.abs(b-val)<Math.abs(choices[a][0]-val)?k:a,0);
    const position=(r,g)=>[142*r+(1-r)*(245-206*g),158-130*r];
    function light([r,g,i]){
      const powers=[r,(1-r)*g,(1-r)*(1-g)].map((f,k)=>i*f*E[k]),P=powers.reduce((a,b)=>a+b);
      return {powers,P,avg:P/i};
    }
    return {
      prompt:"三色 LED 每電子發一光子，紅綠藍能量各 2、2.4、3 eV。"+
        ["讓三色每秒光子數相同，總光功率 29.6 mW。","讓三色光功率各為 12 mW。",
        "紅藍每秒光子數相同，平均光子能量 2.45 eV，總光功率 29.4 mW。"][v],
      hint:"三角形三個頂點代表單色。紅光占總電流的一部分，剩餘電流再分給綠藍。每色電流的 mA 數乘光子能量的 eV 數就是 mW 數。",
      why:"同樣數目的藍光光子和紅光光子，哪一邊能量較多？若綠光每兩個電子只發一個光子，要如何調配？",
      axes:[{label:"R / (R+G+B)",choices:redPart,rail:true,start:3},
        {label:"G / (G+B)",choices:greenSplit,rail:true,start:3},{label:"總電流（mA）",choices:series(3,18,3),start:2}],
      motion:{ms:3100,labels:["由紅光通道開始","加入綠光電流","量三色總光功率"]},
      gesture:"在左方三角形拖動配光點，往頂點增加該色電流比例。點右邊的電池格設定總電流，每格 3 mA。",
      action:"分光量測",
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
          (ok?"色比和總輸出都吻合。":ratio?"保留配光點，只需改變總電流。":v===1?
          "光子能量越大，達到同功率所需電流越小。":"看每秒光子數時，先把各色光功率除以光子能量。")];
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

  kit.field("induction","翻動雙框追蹤淨電荷",v=>{
    const B=[15,20,-30][v],angles=[0,30,45,60,90,120,135,150,180];
    const cos=a=>Math.cos(pi*a/180);
    const center=i=>120+240*i,radius=i=>40*Math.sqrt(1+i);
    function flux([a,b]){
      const z=B*(cos(a)+2*cos(b)),link=Math.abs(z)<1e-9?0:z;
      return {link,q:(30-link)/10};
    }
    return {
      prompt:"同向串聯雙框各 100 匝，共 10 Ω。初始法向朝上，B = +10 mT。翻框且 B 變成 "+
        sign(B)+" mT，令淨電荷為 "+[3,0,-3][v]+" mC。正電流產生正向磁通。",
      hint:"角度從向上量。將兩框的 N B A cosθ 相加，初值減末值，再除總電阻。1 dm² 是 0.01 m²。起點和終點都等電流歸零再讀數。",
      why:"淨電荷只看起點和終點的磁通鏈。若先改磁場再翻框，總電荷、瞬間電流和發熱量哪些會不同？",
      axes:["左框法向（°）","右框法向（°）"].map((label,k)=>({label,choices:angles,rail:true,start:k+1})),
      motion:{ms:3350,labels:["兩框起初平放","翻動時看磁通","由磁通差找電荷"]},
      gesture:"從上方看，左右拖框緣金珠翻面，也能撥下方放大的投影尺。金珠越過中軸，法向的上下就反轉。中央的點表示磁場朝你，叉表示朝下。",
      action:"積分電流",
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
          (ok?"兩框的磁通變化加總後給出所需淨電荷。":v===2?
          "磁場已向下。使法向也朝下，兩個負號相乘會得到正磁通。":v===1?
          "磁場加倍，若要末態與起點抵消，兩框總投影面積該剩幾成？":"右框面積較大，同一角度的投影權重也較大。")];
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

  kit.field("transformer","替雙喇叭配線與匹配阻抗",v=>{
    const turns=[25,40,50,60,75,80,100,120,150,200],wire=[[0,"串聯"],[1,"並聯"]];
    function drive([n,k,b]){
      const RL=k?4:16,Z=RL*(100/n)**2,I=24/(Z+16),U=I*Z*n/100;
      return {Z,I,U,J:U/RL,P:U*U/RL,phase:v===1?-b:b};
    }
    return {
      prompt:"有效值 24 V、內阻 16 Ω，理想變壓器一次 100 匝，雙喇叭各 8 Ω 純阻。"+
        ["等程同相到達，總功率 9 W，二次電流 ≤1 A。","路差半波長，同相到達，總功率 9 W，二次電壓 ≤8 V。",
        "等程反相到達，總功率 ≥8 W，一次電流 ≤0.55 A。"][v],
      hint:"把兩喇叭的等效電阻乘 (100/N)² 折回一次側得 Z。一次電流 I=24/(16+Z)，喇叭總功率為 I²Z。反接與多走半波長都使相位翻轉。",
      why:"阻抗匹配決定送到負載的功率，兩路聲壓還要看抵達時的相位。若聽者移動，哪一項讀數不會改變？",
      axes:[{label:"二次匝數 N",choices:turns,rail:true,start:3},{label:"負載接法",choices:wire,start:1},
        {label:"B 的極性",choices:[[1,"同向"],[-1,"反接"]]}],
      motion:{ms:3250,labels:["源電壓過零","看一週期相位差","兩週期比較功率"]},
      gesture:"上下拖動金色繞組，點接線區切換串並聯，點 B 喇叭反接。右方雙波為到達時的相位示意。功率為從起點到當下的平均。",
      action:"試播純音",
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
          (!okPhase?"先比較兩條波。反接 B 會保留功率，並改變相位。":!safe?
          "超出限制。串聯會提高等效電阻，同功率下電流較小。":!power?
          "讓折算到一次側的負載更靠近 16 Ω，試著提高輸出功率。":"電力和聲波的相位條件都符合。")];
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

  kit.field("motional-emf","在反向磁環中尋找等勢電刷",v=>{
    const radii=series(0,40,5);
    // r in cm and potential in mV. Positive B points out of the disk.
    const voltage=(r,flipped=false)=>1.2*Math.min(r*r,400)+(flipped?.4:-.4)*Math.max(0,r*r-400);
    const dv=([a,b],f=false)=>voltage(a,f)-voltage(b,f);
    return {
      prompt:"圓盤逆時針 40 rad/s。內 20 cm 磁場向外 0.6 T，其外向內 0.2 T。電刷開路，量 A 減 B。"+
        ["調到 +130 mV。","兩刷等電位，半徑相差至少 20 cm。","原讀 −110 mV，反轉外環後 +110 mV。"][v],
      hint:"向外為正，半徑 r 處速率是 40r。從中心往外積分 40Br，遇到磁場交界就分段。每段電壓為 20B 乘兩端半徑平方差，用公尺和伏特。",
      why:"即使兩支電刷等電位，中間也可能有電場。若整片磁場反轉，原本的等勢位置會不會改變？",
      axes:["電刷 A 半徑（cm）","電刷 B 半徑（cm）"].map((label,i)=>({label,choices:radii,rail:true,start:1+2*i})),
      motion:{ms:3350,labels:["由圓心累加電位","抵達磁場交界","比較兩刷電位差"]},
      gesture:"沿圓盤左半徑拖 A，右半徑拖 B。右圖按半徑畫相對中心的電位，紫色虛線僅用於反轉外環的測試。",
      action:"接上電壓表",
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
          (ok?"已找到符合條件的兩個接觸位置。":!p&&v===1?"同半徑當然等勢，再找不同半徑的接點。":
          v===2?"若反轉後剛好變號，沒有反轉的內圈貢獻應相同。":"先找電位最高的圓周，再看兩刷落在峰頂的哪一側。")];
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

  kit.field("antenna-resonance","在屋頂收進電臺並消掉干擾",v=>{
    const north=Math.PI/2,west=pi,south=3*north;
    const station=[[0],[Math.atan2(3,4)],[0,north]][v];
    const noise=[[north,west],[0,west],[Math.atan2(4,3),south]][v];
    const rays=station.concat(noise),names=[["正東","正北","正西"],["東 4 北 3","正東","正西"],["正東","正北","東 3 北 4","正南"]][v];
    const power=([x,y,h],a)=>Math.cos(pi*((x*Math.cos(a)+y*Math.sin(a))/100-h/8))**2;
    const grid=(x,y)=>[20+.98*x,90-.98*y];
    const plug=j=>[j<4?211:253,28+(j<4?j:7-j)*47];
    return {
      prompt:"等幅諧振天線收波長 1 m 的遠方訊號，忽略互耦。以 A 為原點，移 B 並延遲它的接收訊號。"+
        ["正東同相，正北、正西都抵消。","東 4 北 3 方向同相，正東、正西都抵消。","正東、正北都同相，東 3 北 4 方向和正南都抵消。"][v],
      hint:"把 B 的座標投影到來波來源方向，減去延遲的等效路程。相差整數個波長會同相，相差奇數個半波長會抵消。"+
        ["正北的波只看哪個座標？","東 4 北 3 的投影是 (4x + 3y) / 5。","東 3 北 4 的投影是 (3x + 4y) / 5。"][v],
      why:"兩天線只能比較基線在各方向的投影。哪些方向雖然不同，投影卻相同？如果再加一支天線，該排在哪裡才能區分它們？",
      axes:[{label:"B 東向 x（cm）",choices:series(25,150,25),start:1},
        {label:"B 北向 y（cm）",choices:series(-75,75,25),rail:true,start:3},
        {label:"B 延遲（1/8 週期）",choices:series(0,7),rail:true,start:1}],
      motion:{ms:3900,labels:["從正東接收","掃過北側到正西","檢查整圈方向圖"]},
      gesture:"拖 B 到屋頂格點，點折返線的接頭選延遲。右圖金線指向電臺，紅線指向干擾。左圖相鄰波峰線相隔一個波長。",
      action:"掃描屋頂",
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
          (ok?"電臺都在峰頂，干擾都在零點。":!full?
            "先看電臺。把 B 提前的路程換成八分之一波長，再試接頭。":
            ["保持正東同相，先單獨檢查南北移動對正北干擾的效果。",
            "要讓東、西同時抵消，兩個相反投影相差的路程必須是整數個波長。",
            p[3]>1e-9?"正南和正北的投影互為相反數。要把峰頂變成零點，兩者得差多少個半波長？":
              "移動一個波長可保留正東和正北的讀值，斜向的投影卻會改變。"][v])];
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

  kit.field("millikan","重建油滴突然換電荷的時刻",v=>{
    const field=[[1,1,1,1,1,1],[1,1,1,-1,-1,-1],[1,1,0,0,1,1]][v];
    const photo=[[0,-.25,-.5,.25,1,1.75,2.5],[0,.5,1,1.5,0,-1,-2],[0,.25,.5,0,-.5,-.75,-1]][v];
    const X=j=>36+j*68;
    function trace([a,b,k]){
      let y=0;
      return [0,...field.map((f,j)=>y+=-.5+f*(j<k?a:b)/4)];
    }
    return {
      prompt:"油滴無場下沉 0.5 mm/s，瞬達終速。每顆多餘電子沿箭頭增加 0.25 mm/s。每秒拍照，復原電荷與變化時刻。"+
        (v===2?"無場段內任一相容時刻皆可。":""),
      hint:"白點為照片，底列是向上的位移（mm），頂列是電力方向。比較相鄰兩張的位移差，先扣掉每秒下沉 0.5 mm 的部分。",
      why:"方向反轉和電子數改變都能讓軌跡轉折。電場關閉的幾秒內，能從下沉速度知道何時換了電荷嗎？",
      axes:[{label:"前段電子數",choices:series(1,5),start:1},{label:"後段電子數",choices:series(1,5),start:2},
        {label:"換電荷時刻（s）",choices:series(1,5),start:2}],
      motion:{ms:3800,labels:["第一張照片定位","比較前三秒位移","對照後三秒轉折"]},
      gesture:"左右拖金線選換電荷時刻。在金線兩側分別向上拖增添電子，向下拖減少。點一下輪換。",
      action:"疊合底片",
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
        return [bad<0,bad<0?"六段位移都重現了。前後電荷為 "+(-s[0])+"e / "+(-s[1])+"e。":
          "t = "+bad+" s · "+y[bad]+" mm ≠ "+photo[bad]+" mm。"+
          (bad===1?"從第一秒的速度判斷原有電子數。":bad<s[2]?
          "選定的事件還沒發生，照片已離開原斜率。試著提早。":"比較最後一秒的速度，先確定末段電子數，再找變化時刻。")];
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

  kit.field("solar-cell","在屋頂排出不浪費的日照",v=>{
    const sin=a=>Math.sin(pi*a/180),cos=a=>Math.cos(pi*a/180),X=67,Lm=50;
    function roof([b,d,n]){
      const spans=[30,60].map(a=>{
        const full=sin(a+b),lit=Math.min(full,d*sin(a));
        return {p:200*(full+(n-1)*lit),shadow:1-lit/full};
      });
      return {width:(n-1)*d+cos(b),spans};
    }
    return {
      prompt:"4 m 寬屋頂等距排板，每片 1 m 見方，正入射 200 W，輸出按無遮擋迎光投影算。"+
        ["仰角 30° 時不互遮，總功率 ≥500 W。","仰角 60° 時總功率 ≥715 W，允許部分遮蔽。",
        "仰角 30°、60° 各照一小時，合計 ≥1.2 kWh。"][v],
      hint:"陽光從左上射入。板傾角 β，地面間距 d，仰角 α。第一片迎光寬 sin(α+β)，後面每片最多接到 d sinα。屋頂用寬還要加最後一片的水平投影。",
      why:"把每片都朝向太陽，可能讓後排大片失去陽光。若屋頂加寬，先增加片數還是先拉開間距？",
      axes:[{label:"板傾角 β（°）",choices:series(0,90,15),rail:true,start:1},
        {label:"間距 d（m）",choices:series(1,2.25,.25),start:5},{label:"排板數",choices:[2,3,4]}],
      motion:{ms:3400,labels:["日光從左上入射","量低仰角的遮蔽","比較高仰角輸出"]},
      gesture:"兩排圖對應不同仰角。轉最左片改全排傾角，拖第二片底座改間距。點右側數字選片數。粗底線是屋頂。",
      action:"照射屋頂",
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
          (ok?"面板全在屋頂內，迎光投影足夠。":!room?"有板超出屋頂。除了間距，還要算最後一片的水平長度。":
          v===0&&!clear?"低角度陽光被前排擋住。比較拉開間距與立起面板的效果。":
          "先看前排最亮的角度，再看同一傾角下還能增加多少後排投影。")];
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

  kit.field("atom-structure","從未成對電子反推元素",v=>{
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
      prompt:"1s² 2s² 已滿，三個等能 2p 軌域先各放平行自旋電子才配對。只交換指定電子，其餘不變。復原交換前的元素與排法。"+
        ["接收一顆 ↑ 後呈中性，三個 2p 軌域各有一顆 ↑，沒有 ↓。",
          "移走一顆 ↑ 後帶 +e，三個 2p 軌域各有一顆 ↓，沒有 ↑。",
          "移走兩顆 ↑ 後帶 +e，整個 2p 只剩一顆 ↑。"][v],
      hint:"同一軌域最多有一顆 ↑ 和一顆 ↓。先把交換倒著做，找出原來的 2p 排法。再比較交換後的電子總數與電荷，哪個量從頭到尾都不變？",
      why:"同樣兩顆未成對電子，2p 可以有不同電子總數。只知道磁性和電荷，還缺什麼資料才能認出元素？",
      axes:[{label:"元素",choices:nuclei},...["2p (x)","2p (y)","2p (z)"].map(label=>({label,choices:boxes}))],
      motion:{ms:3350,labels:["辨認交換前的組態","追蹤指定自旋","讀交換後的電荷"]},
      gesture:"上排選元素，數字是原子序。點自旋槽增減電子，或拖實心電子換軌域，移動時保留自旋。回放時金框標出交換的槽，紅框表示無法交換。",
      action:"檢驗電子交換",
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
        const visible=valid?"交換後 N = "+after.e+"，Q/e = "+sign(after.q)+"，↑−↓ = "+sign(after.spin)+"。":
          delta>0?"三個 ↑ 槽都滿了，無法再接收。":"沒有足夠的 ↑ 可移走。";
        return [ready&&match&&q===charge,"原來 N = "+e+"，Q/e = "+sign(q)+"。"+visible+
          (!ready?"先分占三個等能軌域，讓未成對的自旋平行。":!valid?"先確認交換所需的自旋槽。":!match?
          "比較交換後的空框與箭頭方向，再把交換倒過來。":q!==charge?
          "保持電子排法，改變原子序。試著從交換後的電荷倒推質子數。":"交換前後的質子數相同，電荷變化與電子數變化方向相反。")];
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
