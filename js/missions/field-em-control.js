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
      motion:{ms:2850,labels:["兩束同時入板","看快束先出板","在屏上量間距"]},
      gesture:"在左側極板上下拖動換電壓，左右拉銀幕。短箭頭為電子受力，藍、金束分別從下、上出發。",
      action:"投影雙束",
      aim(x,y,s,g){
        if(g.first)g.plate=x<126;
        if(g.plate)return [0,pick((100-y)/7+12,25)];
        return [1,pick((x-88)/33-2,9)];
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

  kit.field("circuit-sandbox","替雙切換開關畫跳線",v=>{
    const target=["0110","0011","0111"][v],pins=["00","01","10","11"];
    function lamps(s){
      return pins.map((p,i)=>{
        // The middle link in the alternate three-link route must conduct backwards.
        return !!(s[i]||(s[i^1]&&s[i^3]===1&&s[i^2]));
      });
    }
    const points=[[130,32],[130,80],[206,72],[130,168]];
    return {
      prompt:"正端選 A0 或 A1，燈泡接 B0 或 B1。交叉處絕緣，理想二極體只許 A→B。"+
        ["兩開關選不同數字才亮。","A 選 1 就亮，選 0 就滅，與 B 無關。",
        "只有 A0、B0 同時選到才滅，其餘都亮。"][v],
      hint:"先試直接配線，再追蹤有沒有經其他接點繞回來的電流。未被開關選到的接點仍能串起兩條跳線。",
      why:"跨接越多，旁路也越多。若只能用雙向導線，為什麼四種狀態中剛好三種亮很難做到？",
      axes:pins.map(p=>({label:"A"+p[0]+"—B"+p[1],choices:[[0,"開路"],[1,"導線"],[2,"二極體"]]})),
      motion:{ms:3750,labels:["先選 A0 和 B0","換到 A1 測另外兩路","核對四個開關狀態"]},
      gesture:"點四條路上的圓鈕切換元件。右表白圈是目標，試電後金燈顯示實際亮滅。",
      action:"巡測四態",
      aim(x,y,s,g){
        if(!g.first||x>306)return null;
        const d=points.map(([u,w])=>Math.hypot(x-u,y-w)),k=d.indexOf(Math.min(...d));
        if(d[k]>40)return null;
        return [k,(s[k]+1)%3];
      },
      judge(s){
        const bits=lamps(s).map(Number).join(""),extra=Array.from(bits).some((b,i)=>b==="1"&&target[i]==="0");
        return [bits===target,"00 → 11："+bits+"。"+
          (bits===target?"四種切換都吻合。":extra?
          "有不應亮的狀態。找直接跨接或經三條線的路徑，注意中間一段會從 B 流回 A。":"有應亮的狀態仍斷路，從該狀態的 A 追到 B。")];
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

  kit.field("oscilloscope","用三個閃點鎖定李沙育圖形",v=>{
    const goal=[[.5,.87,-.5],[.5,-.97,.87],[-1,1,-1]][v],start=[1,-1,0][v];
    const y=([n,phi],t)=>Math.sin(n*t+phi*pi/180);
    const marks=s=>[0,pi/4,pi/2].map(t=>y(s,t));
    return {
      prompt:"XY 顯示 x=sin t，y=sin(nt+φ)。t=0°、45°、90° 時 y="+goal.join("、")+
        "（±0.01）。起點"+["往上","往下","在谷底"][v]+"。復原訊號。",
      hint:"起點高度是 sin φ。相同起點也可能往不同方向移動，先看斜率再找 n。右圖橫向是一個 X 週期。",
      why:"幾個取樣點相同，波形仍可能不同。若只有三個位置、沒有移動方向，哪兩組設定可能讓照片相同？",
      axes:[{label:"頻率比 n",choices:series(1,5)},{label:"相位 φ（°）",choices:series(0,330,30),rail:true}],
      motion:{ms:3800,mid:0.125,labels:["標定起點和方向","比對 45° 閃點","合成完整軌跡"]},
      gesture:"沿右側波形上下拖動改頻率，左右移動改相位。左圖白圈為閃點，金箭頭顯示起步方向。",
      action:"閃光取樣",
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
          (ok?"三個閃點與起步方向都符合。":Math.abs(shots[0]-goal[0])>.01?
          "起點高度不合，先沿時間方向拖動波形。":dir!==start?
          "高度符合，起步方向仍不對。比較同高度的另一個相位。":"起點已正確。看下一個閃點之前，Y 走了幾分之幾圈。")];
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
    const X=u=>24+68*Math.log2(u/250);
    return {
      prompt:"一階低通串接純延遲。"+f+" Hz 測得 "+target[0]+" dB、"+target[1]+"°。"+
        "250 Hz 相位 "+target[2]+"°。重建兩項參數，角度按整圈折返，讀值各 ±0.02。",
      hint:"延遲不改增益。低通增益為 −10 log₁₀(1+(f/fc)²)，相位為 −arctan(f/fc)。每延遲 1 ms 還要再減 0.36f 度。",
      why:"同一頻率相差整圈的延遲無法區分。為什麼較低頻率能幫忙確認高頻訊號繞了幾圈？",
      axes:[{label:"fc (Hz)",choices:[250,500,1000,2000,4000]},
        {label:"延遲（ms）",choices:series(0,1,.125),rail:true}],
      motion:{ms:3750,labels:["從 250 Hz 起掃","量高頻增益與相移","返回低頻辨圈數"]},
      gesture:"拖左圖金點改截止頻率，轉右圖 250 Hz 相位針改延遲。右針從水平順時針量落後角。回放中藍針隨掃頻移動。",
      action:"雙頻取樣",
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
          (bad<0?"增益和兩個頻率的相位都吻合。":bad===0?"先用增益固定低通的轉角頻率。":bad===2?
          "高頻吻合仍可能差整圈。比較 250 Hz 的相位。":"從低頻落後角扣除低通本身的部分，剩下來自延遲。")];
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

  kit.field("ac-generator","替發電機排三相繞組",v=>{
    const radians=a=>a*pi/180;
    const voltage=(a,t)=>6*Math.sin(radians(t-a));
    function sum(angles){
      const x=angles.reduce((a,d)=>a+Math.cos(radians(d)),0);
      const y=angles.reduce((a,d)=>a+Math.sin(radians(d)),0);
      const peak=6*Math.hypot(x,y);
      return peak<1e-9?0:peak;
    }
    return {
      prompt:"同轉速，A、B、C 峰值各 6 V。A 首先由負轉正。"+
        ["排成三相，三電壓總和恆為 0。B 須比 C 早過上升零點。",
        "三電壓總和必須恆為 0。A 到達正峰時，要先等 C、再等 B 到達正峰。",
        "單獨串起 B、C，總和恆為 0。A 剛由負轉正時，B 必須為 −6 V。"][v],
      hint:"若繞組位置為 α，電壓是 6 sin(θ−α)。由右起逆時針量角，角度越大，上升零點越晚。只在一個瞬間加起來為零還夠嗎？",
      why:"相同的合成電壓峰值也能有不同的相序。若把轉子反轉，各相依次到達正峰的次序會怎麼變？",
      axes:["B (°)","C (°)"].map((label,j)=>({label,choices:series(30,330,30),rail:true,start:1+6*j})),
      motion:{ms:3300,labels:["轉子從 A 起步","看半圈相位差","檢查整圈總和"]},
      gesture:"拖左側內圈 B 和外圈 C 配置線圈。右圖白線是待測總和，橫軸是一圈轉角。",
      action:"轉一整圈",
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
          (ok?"全週期抵銷且相位吻合。":peak?"比較正負半波的重疊，讓相位向量剛好相消。":
          "總和已吻合，還要確認 B、C 到達同一波峰的先後次序。")];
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
      gesture:"拖上方箭頭調左棒、下方調右棒。畫面跟著質心移動，箭頭仍代表相對地面的速度。極限畫面會壓縮後段時間。",
      action:"放手滑行",
      aim(x,y,s,g){
        if(g.first)g.k=y<100?0:1;
        const start=240+144*(g.k?a:-b)/(a+b);
        return [g.k,pick((x-start)/20+3,7)];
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
      gesture:"從左星中心往外拖動小星邊緣，點下方色帶選溫度。左圖小星在前，右圖在後。",
      action:"測量食深",
      aim(x,y,s,g){
        if(g.first)g.k=y>146?1:0;
        if(g.k)return [1,pick((x-64)/88,5)];
        const r=Math.hypot(x-119,y-60)/37,dev=sizes.map(n=>Math.abs(r-n));
        return [0,dev.indexOf(Math.min(...dev))];
      },
      judge(s){
        const m=eclipse(s),ok=m.every((num,j)=>Math.abs(num-goal[j])<=.03);
        return [ok,m.map(n=>n.toFixed(2)+"%").join(" / ")+"。"+
          (ok?"前後兩次失去的光量都吻合。":Math.abs(m[0]/m[1]-goal[0]/goal[1])<.01?
          "兩次食深的比例接近，保留溫度再改遮住的面積。":"先看哪次下降較深。誰被遮住時掉得多，誰的表面就更亮。")];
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

  kit.field("induction","翻動雙框追蹤淨電荷",v=>{
    const B=[15,20,-30][v],angles=[0,30,45,60,90,120,135,150,180];
    const cos=a=>Math.cos(pi*a/180);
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
      gesture:"繞兩個圓框中心拖金色法向箭頭。青色是外磁場，朝上為正。回放時從初始磁場連續變到末態。",
      action:"積分電流",
      aim(x,y,s,g){
        if(g.first)g.k=x<240?0:1;
        const a=Math.atan2(Math.max(0,x-(128+224*g.k)),100-y)*180/pi;
        const diff=angles.map(n=>Math.abs(a-n));
        return [g.k,diff.indexOf(Math.min(...diff))];
      },
      judge(s){
        const {link,q}=flux(s),target=[3,0,-3][v],ok=Math.abs(q-target)<1e-8;
        return [ok,"ΣNΦ = "+sign(link)+" mWb · Q = "+(Math.abs(q)<1e-8?"0":sign(q))+" mC。"+
          (ok?"兩框的磁通變化加總後給出所需淨電荷。":v===2?
          "磁場已向下。使法向也朝下，兩個負號相乘會得到正磁通。":v===1?
          "磁場加倍，若要末態與起點抵消，兩框總投影面積該剩幾成？":"右框面積較大，同一角度的投影權重也較大。")];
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

  kit.field("antenna-resonance","讓雙天線避開指定干擾",v=>{
    const station=[90,60,60][v],noise=[[0],[120],[0,180]][v],angles=[station,...noise];
    const power=([d,h],a)=>Math.cos(pi*(d*Math.cos(a*pi/180)/100-h/8))**2;
    const response=s=>angles.map(a=>power(s,a));
    return {
      prompt:"兩支等幅諧振天線，波長 1 m，方向由右起量。調間距和 B 的延遲，讓 "+
        station+"° 訊號同相疊加，"+noise.join("°、")+"° 干擾完全抵消，忽略互耦。",
      hint:"B 在 A 右方，對 θ 方向的遠方電臺，B 提早 d cosθ 的路程。扣掉延遲的等效路程後，整波長同相，奇數個半波長反相。",
      why:"同一條延遲線在不同頻率下占的波長比例不同。換一個電臺頻率，原本的低谷方向還會一樣嗎？",
      axes:[{label:"天線距離 d（cm）",choices:series(25,150,25)},
        {label:"B 延遲（1/8 週期）",choices:series(0,7),rail:true,start:1}],
      motion:{ms:3850,labels:["從右方啟動掃描","檢查反方向","核對完整波瓣"]},
      gesture:"左右移動 B 天線，點折返線上的接頭選延遲。右圖徑向長度是相對功率，金線為電臺，紅線為干擾。",
      action:"掃描方位",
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
          (clean&&loud?"電臺落在波瓣頂端，干擾在零點。":!loud?
          "先看電臺。算 B 比 A 提早幾個八分之一週期，用接頭補回。":"保持電臺同相，再用間距改變干擾與電臺的路程差。")];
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
    return {
      prompt:"1s² 2s² 已滿。三個等能 2p 軌域先各放平行自旋電子才配對。找出元素並填電子，達成"+
        ["帶 +e，兩顆未成對電子都朝上，另有空軌域。","中性，兩顆未成對電子都朝下，沒有空軌域。",
        "帶 −e，未成對電子數最多且全朝上。"][v],
      hint:"每個框最多容納兩顆自旋相反的電子。先處理未成對電子，再決定有幾對。加上內層四顆，電子總數再加 Q/e 就是原子序。",
      why:"同樣兩顆未成對電子，2p 可以有不同電子總數。只知道磁性和電荷，還缺什麼資料才能認出元素？",
      axes:[{label:"元素",choices:nuclei},...["2p (x)","2p (y)","2p (z)"].map(label=>({label,choices:boxes}))],
      motion:{ms:3050,labels:["先數內側四個電子","逐框配對自旋","核對全原子電荷"]},
      gesture:"上排選原子核，數字是原子序。點各軌域左、右槽放入或取出對應自旋的電子。箭頭只代表自旋。",
      action:"核對組態",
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
        return [ready&&match&&q===charge,"N = "+e+" · Q/e = "+sign(q)+" · "+"未成對 "+single+"。"+
          (!ready?"先分占三個等能軌域，讓未成對的自旋平行。":!match?
          "核對單獨的箭頭方向和空框數，兩支相反箭頭在同一框會抵消。":q!==charge?
          "保留電子排法。正電荷表示質子數更多，負電荷則相反。":"電子配置和電荷一起確定了原子序。")];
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
