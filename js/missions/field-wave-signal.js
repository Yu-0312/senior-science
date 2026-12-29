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

  kit.field("spring","讓貨車準時回站",v=>{
    const [empty,loaded,minimum,goal]=[[2,4,4,2],[1.5,2.5,3,3],[2,6,4,4]][v];
    const time=(ratio,n)=>Math.sqrt((empty+n*(loaded-empty)/2)/ratio);
    return {
      prompt:"單簧台車空載和加 2 kg 時，T² 分別為 "+empty+"、"+loaded+" s²。用同款輕簧，每箱 1 kg。至少載 "+minimum+" 箱，讓無摩擦振動的週期為 "+goal+" s。",
      hint:"先算多一箱會把單簧的 T² 增加多少。兩簧並聯時，同樣伸長量產生幾倍拉力？",
      why:"T²＝4π²m/k。兩支同款彈簧並聯使 k 加倍，串聯使 k 減半。若改成每箱重兩倍，哪種接法還能準時？",
      axes:[{label:"彈簧接法",choices:[[.5,"串聯"],[1,"單簧"],[2,"並聯"]],start:v===2?2:1},
        {label:"貨箱數",choices:range(0,12),rail:true}],
      gesture:"點左側軌道換接法。右邊從底層往上點到最後一箱，點棧板卸空。",
      action:"釋放台車",
      aim(x,y,values,g){
        if(g.x<291)return x<=290&&y>7&&y<163?[0,pick((y-33)/51,3)]:null;
        if(y>=155)return [1,0];
        return [1,1+3*pick((139-y)/36,4)+pick((x-325)/54,3)];
      },
      judge([k,n]){
        const T=time(k,n),ok=Math.abs(T-goal)<1e-8;
        return [ok&&n>=minimum,"T = "+F(T)+" s。"+(n<minimum?"載貨不足。先檢查哪種接法能帶動足夠的貨箱。":ok?"滿足載重和回站時間。":T>goal?"回站太晚。增加回復力或減輕載重。":"太早回站。加載或改用較柔軟的接法。")];
      },
      motion:{ms:3150,labels:["放開台車","到達另一端","回站讀週期"]},
      draw({L,R,C,S,W,steel,dim,bg,ink,gold,blue,mint},[k,n],tested,replay=1){
        for(const [i,ratio] of [.5,1,2].entries()){
          const y=33+51*i,c=k===ratio?mint:dim;
          const dx=tested&&k===ratio?24*(Math.cos(2*pi*replay)-1):0;
          R(13,y-22,259,46,bg,k===ratio?mint:steel,7);
          L(24,y-16,24,y+15,c,5);L(24,y+16,258,y+16,dim,2);
          if(!i){
            S(24,y,109+dx/2,y,6,5,c);C(109+dx/2,y,4,blue);S(109+dx/2,y,196+dx,y,6,5,c);
          }else if(i===1)S(24,y,196+dx,y,9,7,c);
          else for(const d of [-7,7])S(24,y+d,196+dx,y+d,9,4,c);
          R(196+dx,y-12,50,20,steel,c);
          for(const a of [206,236])C(a+dx,y+12,4,bg,c);
          if(k===ratio)W(221+dx,y-3,n,gold,17);
        }
        for(let j=0;j<12;j++){
          const x=325+54*(j%3),y=139-36*Math.floor(j/3),on=j<n;
          R(x-24,y-16,48,32,on?gold:steel,on?ink:dim,3);
          W(x,y,j+1,on?bg:ink,17);
        }
        R(290,157,177,12,blue);
        W(377,183,n+" kg",gold,18);
        W(143,181,(tested&&replay<1?"t = ":"T = ")+(tested?F(time(k,n)*replay):"?")+" s",mint,18);
      }
    };
  });

  kit.field("pendulum-measure-g","在異星架設兩道光閘",v=>{
    const [length,first,last,at,bt]=[[1,6.4,14.4,1,2],[1.8,9.2,21.2,.5,1.5],[1.6,12.5,28.5,1,3]][v];
    const T=(last-first)/4,gravity=40*length/T**2,t=h=>Math.sqrt(2*h/gravity);
    const y=h=>18+7.5*h;
    return {
      prompt:"小角擺長 "+length+" m。3、7 個週期分別讀 "+first+"、"+last+" s，兩次有相同零偏。取 π²＝10。球從靜止自由落下，讓它在 "+at+"、"+bt+" s 依序通過 A、B。",
      hint:"總時間相減可以消去零偏。由 T²＝4π²L/g 找 g，再用落距 h＝gt²/2。",
      why:"兩段計時的差只含四個完整週期。重力也決定自由落下的加速度。若球有向下的初速，哪一閘要移得更遠？",
      axes:[{label:"A 落距（m）",choices:range(1,22),rail:true,start:6},
        {label:"B 落距（m）",choices:range(1,22),rail:true,start:13}],
      gesture:"沿落球塔左邊拖藍閘 A，右邊拖金閘 B。落距從塔頂算起。",
      action:"放球計時",
      aim(x,h,values,g){
        return g.x<218?null:[g.x<347?0:1,pick((h-y(1))/7.5,22)];
      },
      judge([a,b]){
        const pass=h=>F(t(h))+" s",okA=Math.abs(t(a)-at)<1e-7,okB=Math.abs(t(b)-bt)<1e-7;
        return [okA&&okB,"A "+pass(a)+" · B "+pass(b)+"。"+(okA&&okB?"兩道光閘都準時，g = "+F(gravity)+" m/s²。":a>=b?"球必須先經過 A。":!okA?"先修正 A。落距和時間的平方成正比。":"A 準時了。比較兩次落距之比和時間之比。")];
      },
      motion:{ms:2900,labels:["擺錘與球同放","比對落距與時間","記下兩次過閘"]},
      draw({L,C,R,W,P,gold,blue,ink,dim,steel,mint,bg},[a,b],tested,replay=1){
        L(27,18,180,18,steel,6);
        const len=42*length,elapsed=tested?t(Math.max(a,b))*replay:0;
        const angle=.18*Math.cos(2*pi*elapsed/T),drop=gravity*elapsed**2/2;
        P(line(32,t=>[102+len*Math.sin(.8*t-.4),18+len*Math.cos(.8*t-.4)]),dim,1);
        L(102,18,102,18+len,dim,1,true);
        L(102,18,102+len*Math.sin(angle),18+len*Math.cos(angle),ink,2);
        C(102+len*Math.sin(angle),18+len*Math.cos(angle),8,gold);C(102,18,4,mint);
        W(104,116,"L = "+length+" m",ink,17);
        W(104,145,"N = 3  ·  "+first+" s",mint,18);W(104,174,"N = 7  ·  "+last+" s",mint,18);
        R(308,14,78,174,bg,steel);
        for(let j=0;j<=22;j++)L(311,y(j),j%2?316:322,y(j),dim,1);
        L(347,18,347,185,dim,1.5,true);
        for(const [i,h] of [a,b].entries()){
          const left=i?348:282,c=i?gold:blue,cy=y(h);
          R(left,cy-8,64,16,steel,c);C(left+(i?7:57),cy,4,c);
          W(i?439:255,cy,(i?"B ":"A ")+h,c,17);
          if(tested&&drop>=h-1e-8)C(347,cy,5,c,bg);
        }
        if(tested)L(347,18,347,y(drop),mint,2);
        C(347,y(drop),8,ink,bg);
        if(tested)W(185,49,F(elapsed)+" s",mint,17);
      }
    };
  });

  kit.field("spring-scale-buoyancy","找出藏在液面下的分界",v=>{
    const [top,bottom,boundary]=[[.8,1.2,14],[.9,1.3,18],[.7,1.1,22]][v];
    const force=(h,H,d)=>6-.1*(top*Math.min(h,H)+d*Math.max(0,h-H));
    const sample=h=>force(h,boundary,bottom);
    const densities=range(1,1.4,.1);
    const y=h=>30+4.25*h;
    return {
      prompt:"重 6 N 的直柱截面 10 cm²，懸空浸入兩層液體。表列浸深 h（cm）與拉力 F（N）。分界在 10 至 25 cm 間。取 g＝10 m/s²，找分界及下層密度。",
      hint:"用 25 至 35 cm 的拉力差估下層密度，這段新增的排液量全在下層。再從 10 cm 的讀數算上層密度。",
      why:"每多浸 1 cm，就多排開 10 mL。浮力增量會在進入另一層時改變。若柱子越往上越粗，還能用同一算法嗎？",
      axes:[{label:"分界深度（cm）",choices:range(11,24),rail:true,start:4},
        {label:"下層密度（g/mL）",choices:densities.map(n=>[n,n.toFixed(1)])}],
      gesture:"上下拖水槽中的分界，點下排試液。浸入後對照表格和試驗讀值。",
      action:"逐段浸入",
      aim(x,h,values,g){
        if(g.x<177)return [0,pick((h-y(11))/4.25,14)];
        return h<126?null:[1,pick((x-207)/58,5)];
      },
      judge([H,d]){
        const f25=force(25,H,d),f35=force(35,H,d),ok=Math.abs(f25-sample(25))+Math.abs(f35-sample(35))<1e-8;
        return [ok,"F₂₅ = "+F(f25)+" N、F₃₅ = "+F(f35)+" N。"+(ok?"兩筆拉力和下降量都吻合。":d!==bottom?"最後 10 cm 的拉力變化不符，先換下層液體。":f25>sample(25)?"浮力太小，讓柱子有更多體積進入下層。":"浮力太大，讓柱子少浸入下層。")];
      },
      motion:{ms:3300,mid:0.71,labels:["柱底碰到液面","跨到下層液體","比較兩段拉力"]},
      draw({L,C,R,W,P,S,bg,dim,blue,mint,ink,steel,gold},[H,d],tested,replay=1){
        R(25,30,135,y(H)-30,"#204b68","none",0);
        R(25,y(H),135,186-y(H),"#165356","none",0);
        P([[25,19],[25,186],[160,186],[160,19]],dim,3);L(25,30,160,30,blue,2);
        for(let j=0;j<=35;j++)L(25,y(j),j%5?31:38,y(j),ink,1);
        const depth=tested?35*replay:35,top=y(depth)-151.75;
        if(top>10)S(75,4,75,top,4,4,dim);
        const visible=Math.max(4,top);
        R(65,visible,20,y(depth)-visible,steel,ink);
        if(top<4)for(const yy of [9,15])L(62,yy+2,88,yy-2,bg,3);
        for(let j=1;j<7;j++){
          const mark=top+j*21.25;
          if(mark>17)L(66,mark,84,mark,dim,1);
        }
        for(const h of [10,25,35])L(40,y(h),58,y(h),depth>=h-1e-8?blue:dim,2);
        if(tested)L(60,y(depth),90,y(depth),mint,3);
        L(26,y(H),160,y(H),gold,3);C(146,y(H),7,gold);
        W(118,y(H)-14,H+" cm",gold,17);
        for(const [i,h] of ["h",0,10,25,35].entries()){
          const x=201+57*i;
          W(x,23,h,ink,17);
          W(x,55,i?F(sample(h)):"F",blue,17);
          if(tested&&(!i||depth+1e-6>=h))W(x,88,i?F(force(h,H,d)):"F′",mint,17);
        }
        L(179,39,459,39,dim,1);W(247,114,d.toFixed(1)+" g/mL",mint,17);
        if(tested)W(389,114,"F′ "+F(force(depth,H,d))+" N",ink,17);
        for(const [i,val] of densities.entries()){
          const x=207+58*i;
          R(x-9,131,18,16,steel,dim);
          R(x-24,144,48,40,val===d?mint:steel,val===d?ink:dim,7);
          W(x,165,val.toFixed(1),val===d?bg:ink,18);
        }
      }
    };
  });

  kit.field("heat","兩槽共用一支加熱器",v=>{
    const [pa,pb,power,initialA,initialB,target]=[[2,1,100,31,33,37],[1,2,50,27,26,30],[4,2,200,20,36,48]][v];
    const temps=(change,off)=>[initialA+pa*power*Math.min(change,off)/200,initialB+pb*power*Math.max(0,off-change)/200];
    const xy=(s,r)=>[112+r*Math.sin(rad(12.5*s-150)),100-r*Math.cos(rad(12.5*s-150))];
    return {
      prompt:"A、B 各吸熱 200 J 分別升溫 "+pa+"、"+pb+"°C。從 "+initialA+"、"+initialB+"°C 起，用 "+power+" W 先加熱 A 再換 B。設切換和斷電時刻，讓兩槽都到 "+target+"°C。忽略散熱。",
      hint:"先把每 200 J 的升溫換成每秒的升溫。B 實際加熱多久，取決於兩個時刻的差。",
      why:"同一加熱器每秒輸出相同熱量，熱容量較大的槽升溫較慢。若兩槽都從目標溫度往下降一度，補熱時間要各多幾秒？",
      axes:[{label:"切到 B（s）",choices:range(1,21),rail:true,start:4},
        {label:"總斷電時刻（s）",choices:range(2,24),rail:true,start:10}],
      gesture:"轉內圈藍針決定換槽時刻，轉外圈金針決定斷電時刻。都從開機算起。",
      action:"接通加熱器",
      aim(x,y,values,g){
        const r=Math.hypot(g.x-112,g.y-100);
        if(r<26||r>102)return null;
        const s=(Math.atan2(x-112,100-y)*180/pi+150)/12.5;
        return r<68?[0,pick(s-1,21)]:[1,pick(s-2,23)];
      },
      judge([change,off]){
        const [a,b]=temps(change,off),ok=a===target&&b===target;
        return [ok,"A "+F(a)+"°C、B "+F(b)+"°C。"+(ok?"兩槽都達標，B 加熱了 "+(off-change)+" s。":off<=change?"斷電早於換槽或同時發生，B 還沒加熱。":a!==target?"先用切換時刻控制 A。":"保持切換時刻，只改變 B 的通電時間。")];
      },
      motion:{ms:3300,labels:["接上 A 槽","追蹤通電時間","斷電看溫度"]},
      draw({L,C,W,R,P,dim,gold,steel,bg,ink,blue,mint,red},[change,off],tested,replay=1){
        C(112,100,92,steel,dim);C(112,100,86,bg);C(112,100,62,"none",steel,2);
        for(let j=0;j<=24;j++)L(...xy(j,84),...xy(j,j%4?79:73),dim,2);
        for(const [i,s] of [off,change].entries()){
          const r=i?50:76,c=i?blue:gold;
          P(line(48,u=>xy(s*u,r)),c,3);
          L(112,100,...xy(s,r),c,2);C(...xy(s,r),7,c,ink);
        }
        const elapsed=tested?off*replay:0;
        if(tested){
          L(112,100,...xy(elapsed,85),mint,3);C(...xy(elapsed,85),6,mint,bg);
        }
        R(87,126,50,50,bg,"none",5);
        C(112,100,5,ink);W(112,137,change+" s",blue,17);W(112,164,off+" s",gold,17);
        const values=tested?temps(change,elapsed):[initialA,initialB];
        for(const [i,t] of values.entries()){
          const x=273+133*i,c=i?gold:blue;
          W(x,21,i?"B":"A",c,19);
          R(x-46,40,92,99,bg,dim,9);
          R(x-41,67,82,66,steel,"none",0);
          L(x-41,67,x+41,67,c,2);
          if(tested&&replay<1&&i===Number(elapsed>=change)){
            P(line(40,u=>[x-31+62*u,128-4*Math.sin(8*pi*u)**2]),gold,3);
            L(x-40,62,x-40,128,gold,3);L(x-40,128,x-31,128,gold,3);
          }
          const stop=clamp(t,0,130);
          R(x-6,46,12,74,bg,dim);
          L(x,115,x,115-stop/2,tested&&t===target?mint:red,6);C(x,115,8,red,dim);
          W(x,160,F(t)+"°C",ink,18);
          W(x,183,Number((i?Math.max(0,elapsed-change):Math.min(change,elapsed)).toFixed(2))+" s",c,17);
        }
      }
    };
  });

  kit.field("hydrostatic-pressure","追蹤沉入湖中的信標",v=>{
    const [slope,offset,rangeM,depth]=[[10,3,15,12],[11,-2,13,5],[9,7,10,6]][v];
    const read=h=>slope*h+offset;
    const x=m=>199+15*m,y=h=>27+9.5*h;
    return {
      prompt:"壓力計零偏固定，深 2、6 m 時讀 "+read(2)+"、"+read(6)+" kPa。信標最後回報 "+read(depth)+" kPa，距水面浮標直線 "+rangeM+" m。在右側剖面定位信標。湖水密度均勻。",
      hint:"由壓差求出每米的壓力增量。深度和水平距離是直角三角形的兩股，直線距離是哪一邊？",
      why:"深度決定靜水壓，斜距則限制水平位置。若只知深度和斜距，不知道信標在浮標哪一側，答案還唯一嗎？",
      axes:[{label:"向右（m）",choices:range(0,16),rail:true,start:6},
        {label:"向下（m）",choices:range(0,16),rail:true,start:7}],
      gesture:"拖動湖底剖面的信標。橫、直刻度每小格各 1 m，兩軸比例不同。",
      action:"發送定位脈衝",
      aim(a,b,values,g){
        return g.x<175?null:[[0,pick((a-x(0))/15,17)],[1,pick((b-y(0))/9.5,17)]];
      },
      judge([u,h]){
        const r=Math.hypot(u,h),ok=h===depth&&r===rangeM;
        return [ok,"壓力計 "+read(h)+" kPa，斜距 "+F(r)+" m。"+(ok?"深度和斜距都吻合。":h!==depth?"先按壓差上下移動，沿水平方向壓力不變。":"深度正確。保持深度，調整與浮標的水平距離。")];
      },
      motion:{ms:2700,labels:["浮標發出脈衝","信標附上水壓","回收斜距訊號"]},
      draw({L,C,R,P,W,dim,mint,blue,gold,ink,bg,steel},[u,h],tested,replay=1){
        R(186,27,268,160,"#103553",dim,0);
        for(let j=0;j<=16;j++){
          L(x(j),27,x(j),179,j%4?steel:dim,1,true);
          L(199,y(j),439,y(j),j%4?steel:dim,1,true);
        }
        L(186,27,454,27,blue,3);
        L(199,27,x(u),y(h),gold,2,true);
        P([[187,19],[211,19],[206,27],[192,27]],gold,2,gold,true);L(199,5,199,19,gold,3);
        C(x(u),y(h),8,gold,ink);
        if(tested){
          const path=1-Math.abs(2*replay-1),cx=x(u*path),cy=y(h*path);
          if(replay>=.5){
            for(const r of [11,15])C(x(u),y(h),r,"none",mint,1.5);
            L(x(u),y(h),cx,cy,mint,3);
          }else L(199,27,cx,cy,blue,3);
          C(cx,cy,5,ink,bg);
        }
        W(85,29,"→ "+u+" m",gold,18);W(85,60,"↓ "+h+" m",blue,18);
        R(13,91,150,87,bg,steel);
        W(88,115,(tested&&replay>=.5?read(h):"?")+" kPa",blue,18);
        W(88,151,(tested&&replay===1?F(Math.hypot(u,h)):"?")+" m",mint,18);
      }
    };
  });

  kit.field("atmospheric-pressure","讓兩個吸盤同時脫離",v=>{
    const [l,r,ambient,load]=[[12,8,100,90],[5,15,95,130],[13,7,80,60]][v];
    const forces=(x,p)=>[{cap:(ambient-p)*l/10,demand:(100-x)*load/100},{cap:(ambient-p)*r/10,demand:x*load/100}];
    const stem=p=>16+36*p/ambient;
    return {
      prompt:"水平輕板兩吸盤相距 100 cm，左右面積 "+l+"、"+r+" cm²，共用內壓。外壓 "+ambient+" kPa。移動 "+load+" N 掛重，調內壓使兩盤恰好同時達吸力上限。",
      hint:"1 kPa 作用於 1 cm² 產生 0.1 N。先讓吸力總和等於重量，再以左盤為軸比較力矩。",
      why:"吸力上限與投影面積成正比，掛點則決定兩側分擔的重量。若兩盤的面積互換，壓力與掛點各要怎麼調？",
      axes:[{label:"距左盤（cm）",choices:range(0,100,5),rail:true,start:10},
        {label:"共用內壓（kPa）",choices:range(5,ambient-5,5),rail:true,start:Math.round(ambient/10)-1}],
      gesture:"沿板移動掛重。任一藍柄上拉抽氣、下壓進氣，也能轉右錶的調壓環。兩盤共用內壓。試吊後看兩端的負載箭頭是否都碰到短橫線。",
      action:"試吊",
      aim(x,y,values,g){
        if(g.x>=365&&Math.abs(Math.hypot(g.x-416,g.y-73)-41)<=13){
          // The closed sector at the bottom keeps the two limits apart.
          let a=Math.atan2(73-y,416-x)/pi;
          if(a<-.5)a+=2;
          if(Math.hypot(x-416,y-73)<16||a<-.34||a>1.34)return [1,g.values[1]/5-1];
          return [1,pick((a+.25)*ambient/7.5-1,ambient/5-1)];
        }
        if(g.y<88&&Math.min(Math.abs(g.x-49),Math.abs(g.x-329))<=43){
          // 兩個抽氣口接到同一管路，行程是相對調壓，鬆手後停在當前內壓。
          return [1,pick(g.values[1]/5-1+travel(y,g.y,stem(g.values[1]))/9,ambient/5-1)];
        }
        if(g.y>=88&&g.y<=162&&g.x>=32&&g.x<=346){
          if(g.y>116){
            if(Math.abs(g.x-(49+2.8*g.values[0]))>34)return null;
            return [0,pick(g.values[0]/5+travel(x,g.x,49+2.8*g.values[0])/14,21)];
          }
          return [0,pick((x-49)/14,21)];
        }
        return null;
      },
      judge([x,p]){
        const [a,b]=forces(x,p).map(f=>f.cap-f.demand),ok=!a&&!b;
        return [ok,"剩餘吸力，左 "+F(a)+" N，右 "+F(b)+" N。"+(ok?"兩盤同時到達上限。":a+b===0?"總吸力正確。把掛重移向還有餘力的一盤。":a+b<0?"總吸力不足，增大壓差。":"還有多餘的總吸力，減小壓差。")];
      },
      motion:{ms:3000,labels:["記下吸力上限","按力矩分配載荷","比較剩餘吸力"]},
      draw({L,C,P,A,R,W,dim,steel,bg,gold,mint,red,blue,ink},[x,p],tested,replay=1){
        const fraction=tested?replay:1;
        P([[49,62],[49,44],[329,44],[329,62]],blue,4);
        P([[189,44],[189,12],[418,12],[418,30]],blue,3);
        R(16,89,346,12,steel,dim,3);
        for(let j=0;j<=20;j++)L(49+j*14,102,49+j*14,j%5?108:114,dim,1.5);
        for(const [i,f] of forces(x,p).entries()){
          const cx=i?329:49,w=7*Math.sqrt(i?r:l),margin=f.cap-f.demand*fraction;
          const c=!tested||margin>1e-8?blue:margin< -1e-8?red:mint;
          const where=stem(p);
          R(cx-11,29,22,32,steel,dim,3);
          L(cx,where,cx,58,ink,5);
          R(cx-20,where-5,40,10,blue,ink);
          P([[cx-7,58],[cx+7,58],[cx+w,88],[cx-w,88]],c,2,steel,true);
          L(cx-w,87,cx+w,87,c,5);
          W(i?274:110,67,(i?r:l)+" cm²",ink,17);
          if(tested){
            const demand=f.demand*fraction;
            W(i?265:119,28,F(Math.abs(margin)<1e-8?0:margin)+" N",c,17);
            const gx=i?358:20;
            L(gx,115,gx,115+f.cap*.5,dim,5);
            L(gx-8,115+f.cap*.5,gx+8,115+f.cap*.5,mint,3);
            if(demand>0)A(gx,115,gx,115+demand*.5,c,4);
          }
        }
        const a=49+2.8*x;
        C(a,96,7,gold);L(a,103,a,130,gold,3);
        R(a-21,129,42,30,gold,ink);W(a,144,load,bg,17);
        if(tested&&replay<1)W(88,182,"↓ "+F(load*fraction)+" N",gold,17);
        W(189,182,x+" cm",gold,18);
        C(416,73,46,"#1b3345",dim);
        C(416,73,36,bg,steel);
        const at=(u,r)=>[416-r*Math.cos(pi*(1.5*u-.25)),73-r*Math.sin(pi*(1.5*u-.25))];
        for(let n=0;n<=ambient;n+=5)L(...at(n/ambient,n%10?36:32),...at(n/ambient,42),n%10?dim:ink,1.8);
        C(...at(p/ambient,41),5.5,blue,ink);
        A(416,73,...at(p/ambient,28),blue,3);C(416,73,4,ink);
        W(416,132,p+" kPa",blue,17);
        W(416,159,"Δ "+(ambient-p),mint,17);
      }
    };
  });

  kit.field("metal-specific-heat","重建散熱轉盤",v=>{
    const [change,Q]=[[40,1968],[60,4185],[30,2394]][v];
    const heat=(n,c)=>5*change*(n*.9+(20-n)*c);
    const pos=(n,r)=>[120+r*Math.sin(n*pi/10),100-r*Math.cos(n*pi/10)];
    return {
      prompt:"轉盤有 20 片各 5 g，除了鋁片，只用銅、鐵、錫之一。整盤降溫 "+change+" K 放熱 "+Q+" J。鋁、銅、鐵、錫比熱各為 0.90、0.39、0.45、0.23 J/(g·K)。還原組成。",
      hint:"先算整盤每降一度會放出多少熱。把一片底材換成鋁，每度又多放出多少熱？",
      why:"各片降溫相同，總熱容量等於各片的質量乘比熱後相加。如果每片質量未知，只數片數足夠嗎？",
      axes:[{label:"鋁片數",choices:range(1,19),start:7,rail:true},
        {label:"其餘金屬",choices:[[.39,"銅"],[.45,"鐵"],[.23,"錫"]],start:[1,0,2][v]}],
      gesture:"從頂端順時針選藍色鋁片的範圍，點右上樣片選另一種金屬。",
      action:"冷卻量熱",
      aim(x,y,values,g){
        if(g.x>222)return g.y<=92?[1,pick((g.x-266)/79,3)]:null;
        if(Math.hypot(x-120,y-100)<23)return null;
        const count=(Math.atan2(x-120,100-y)*10/pi+20)%20;
        return [0,pick(count-1,19)];
      },
      judge([n,c]){
        const q=heat(n,c),ok=Math.abs(q-Q)<.001;
        return [ok,"放熱 "+F(q)+" J，整盤熱容量 "+F(q/change)+" J/K。"+(ok?"總放熱量吻合。":q<Q?"需要增加熱容量。若換一片鋁就超量，可比較其他底材。":"熱容量偏大。比較各種底材替換一片鋁的效果。")];
      },
      motion:{ms:3100,labels:["先看整盤組成","追蹤各金屬放熱","核對總放熱"]},
      draw({P,L,C,R,W,dim,ink,bg,steel,gold,mint,blue},[n,c],tested,replay=1){
        const metals=[.39,.45,.23],swatches=["#cb8856","#98a7bd","#c9b9e8"];
        const index=metals.indexOf(c),material=swatches[index],K=change*(tested?replay:1);
        for(let j=0;j<20;j++){
          const wedge=[...line(5,t=>pos(j+t,89)),...line(5,t=>pos(j+1-t,45))];
          P(wedge,bg,2,j<n?blue:material,true);
          if(tested){
            const d=90+7*replay*(j<n?1:c/.9);
            L(...pos(j+.5,90),...pos(j+.5,d),mint,4);
          }
        }
        L(...pos(0,44),...pos(0,94),ink,3);C(...pos(n,85),6,gold,bg);
        W(120,87,"Al × "+n,blue,18);
        W(120,113,["Cu","Fe","Sn"][index]+" × "+(20-n),ink,17);
        for(const [j,label] of ["Cu","Fe","Sn"].entries()){
          const x=266+j*79;
          R(x-34,24,68,57,index===j?gold:steel,dim,6);
          R(x-28,30,56,45,swatches[j],bg,4);W(x,53,label,bg,19);
        }
        W(345,109,"ΔT = "+(+K.toFixed(1)?"−":"")+(+K.toFixed(1))+" K",ink,18);
        R(241,131,208,14,steel);
        if(tested){
          const w=208*n*.9*K/(18*change);
          R(241,131,w,14,blue,"none",0);
          R(241+w,131,208*(20-n)*c*K/(18*change),14,material,"none",0);
        }
        const mark=241+208*Q/(90*change);
        L(mark,124,mark,151,gold,3);
        W(345,175,"Q = "+(tested?F(heat(n,c)*replay):"?")+" J",mint,18);
      }
    };
  });

  kit.field("doppler","音箱過站時換頻",v=>{
    const [emitted,heard,target]=[[360,400,400],[380,400,600],[400,500,350]][v];
    const knob=(f,r=68)=>[90+r*Math.sin(rad((f-500)*.75)),95-r*Math.cos(rad((f-500)*.75))];
    const output=(speed,f)=>[340*emitted/(340-speed),340*f/(340+speed)];
    return {
      prompt:"音箱直線等速駛過路旁麥克風，聲速 340 m/s。正面接近時發射 "+emitted+" Hz，收到 "+heard+" Hz。重建車速，再換發射頻率，使沿直線離站時收到 "+target+" Hz。",
      hint:"接近時接收頻率乘以 (340−v)/340 得到發射頻率。遠離時，一個週期內波源移動使波長增加還是減少？",
      why:"音源運動改變相鄰波峰的距離。過站後若希望聽到的頻率保持不變，發射端要朝哪個方向換頻？",
      axes:[{label:"車速（m/s）",choices:range(0,85,8.5),rail:true,start:3},
        {label:"離站發射（Hz）",choices:range(300,700,10),rail:true,start:5}],
      gesture:"橫拖音箱車設定一秒路程，轉左側調音輪只改離站音高。過站時注意藍色發射峰如何切換，再比對進站金峰與離站綠峰。",
      action:"模擬過站",
      aim(x,y,values,g){
        const radius=Math.hypot(g.x-90,g.y-95),angle=(x,y)=>Math.atan2(x-90,95-y)*180/pi;
        if(radius>=34&&radius<=89&&Math.abs(angle(g.x,g.y))<163){
          const a=angle(x,y);
          if(Math.hypot(x-90,y-95)<24||Math.abs(a)>163)return [1,(values[1]-300)/10];
          return [1,pick((a+150)/7.5,41)];
        }
        const u=g.values[0];
        const onRail=g.y>=27&&g.y<=110&&Math.abs(g.x-(220+2.35*u))<36;
        const onCar=g.y>=44&&g.y<=95&&Math.abs(g.x-(325+1.175*u))<33;
        if(!onRail&&!onCar)return null;
        return [0,pick(u/8.5+(x-g.x)/(2.35*8.5),11)];
      },
      judge([speed,f]){
        const [before,after]=output(speed,f),match=Math.abs(before-heard)<1e-7,ok=match&&Math.abs(after-target)<1e-7;
        return [ok,"接近 "+F(before)+" Hz，遠離 "+F(after)+" Hz。"+(ok?"兩次收音都正確。":!match?"先用進站時的收音校準車速。":"車速正確。離站時的發射頻率會高於收音頻率。")];
      },
      motion:{ms:3600,labels:["接近麥克風","過站更換發射頻率","比對兩次收音"]},
      draw({L,C,R,W,P,A,steel,mint,bg,dim,ink,blue,gold},[speed,f],tested,replay=1){
        C(90,95,78,"#192d46",steel,2);
        for(let hz=300;hz<=700;hz+=10)L(...knob(hz,hz%50?65:57),...knob(hz,72),hz%50?dim:ink,hz%50?1.4:2);
        P(Array.from({length:1+(f-300)/10},(_,i)=>knob(300+10*i,50)),blue,3);
        C(...knob(f),9,blue,ink,2);
        C(90,95,43,bg,steel);
        W(90,83,f,blue,19);W(90,106,"Hz",ink,17);
        const elapsed=replay-.5;
        const x=tested?325+2.35*speed*elapsed:220+2.35*speed;
        L(180,92,467,92,dim,3);
        for(let j=0;j<=10;j++)L(220+19.975*j,94,220+19.975*j,102,dim,1);
        if(tested){
          L(325,48,325,91,dim,3);R(318,34,14,25,dim);
          const dir=elapsed<0?1:-1,tx=elapsed<0?emitted:f;
          // 固定每八個波峰取一個，兩邊用同一距離標尺。
          for(let k=0;k<=11;k++){
            const age=(8*k+((elapsed*tx)%8+8)%8)/tx;
            if(elapsed>=0&&age>elapsed)break;
            const cx=x+dir*age*2.35*(340-dir*speed);
            if((cx-325)*dir>0)break;
            L(cx,49,cx,83,dir>0?gold:mint,2);
          }
        }
        C(220+2.35*speed,99,6,gold,bg);
        R(x-24,50,40,32,steel,blue,5);R(x+16,60,14,22,blue);
        for(const a of [x-13,x+21])C(a,85,7,bg,dim);
        C(x,66,11,bg,dim);C(x,66,5,mint);
        const start=tested?325-1.175*speed:220;
        L(start,37,x,37,gold,2);C(start,37,4,gold);C(x,37,5,gold);
        W(328,17,speed+" m/s",ink,17);
        const mic=tested?325:460;
        if(!tested)L(mic,49,mic,90,dim,3);
        R(mic-7,35,14,24,dim,bg);
        const tx=tested&&replay<.5?emitted:f,bin=h=>194+.51*(h-200);
        const px=bin(tx);
        for(let j=0;j<=50;j++)L(194+5.1*j,151,194+5.1*j,j%5?155:161,j<10?steel:dim,1);
        L(194,150,449,150,steel,3);
        P([[px-8,150],[px,113],[px+8,150]],blue,2,blue,true);
        if(tested){
          const [a,b]=output(speed,f);
          L(bin(a),111,bin(a),150,gold,3);C(bin(a),111,4,gold,bg);W(248,180,"→ "+F(a)+" Hz",gold,17);
          if(replay>.5){
            L(bin(b),126,bin(b),150,mint,3);C(bin(b),126,4,mint,bg);W(400,180,"← "+F(b)+" Hz",mint,17);
          }
        }else{W(220,180,"200",dim,17);W(417,180,"700 Hz",dim,17);}
      }
    };
  });

  kit.field("sound-properties","從雜音裡找回基頻",v=>{
    const lines=[[270,360,400,450,540],[240,300,360,480,600],[310,450,600,750,900]][v];
    const lo=lines[0],scale=396/(lines[4]-lo),px=f=>42+(f-lo)*scale;
    const clean=i=>lines.filter((_,j)=>j!==i);
    const anchor=(i,f)=>f*Math.round(clean(i)[0]/f);
    return {
      prompt:"收音機濾掉了基頻。上圖五條譜線中有一條雜音，其餘是基頻的四個連續整數倍。找出雜音，調整梳齒間隔還原基頻。單位 Hz。",
      hint:"先找出一再出現的頻率差。刪掉一條線後，要檢查起點也是這個間隔的整數倍。",
      why:"即使基頻消失，連續諧波的間距仍等於基頻。若樂器只發出奇數倍諧波，直接用相鄰頻率差會高估幾倍？",
      axes:[{label:"排除的譜線（Hz）",choices:lines.map((f,i)=>[i,String(f)]),start:4},
        {label:"梳齒間隔（Hz）",choices:range(65,165,5),rail:true,start:1}],
      gesture:"輕點譜線排除雜音，再從一條保留線拉到另一條，按跨過的間隔數平分頻差。金色梳齒可微調。試驗時逐根核對。",
      action:"對準諧波",
      aim(x,y,values,g){
        const [i,f]=g.values;
        const nearest=u=>lines.reduce((a,b,j)=>Math.abs(px(b)-u)<Math.abs(px(lines[a])-u)?j:a,0);
        if(g.first){
          const k=nearest(g.x);
          if(g.y>=10&&g.y<=99&&Math.abs(px(lines[k])-g.x)<=25)g.line=k;
          else if(g.y>=105&&g.y<=169)g.tooth=true;
        }
        if(g.tooth)return [1,pick((f-65)/5+(x-g.x)/9,21)];
        if(g.line==null)return null;
        if(Math.abs(x-g.x)<18)return [0,g.line];
        const from=g.line,to=nearest(x);
        if(from===i||to===i||to===from)return [[0,i],[1,(f-65)/5]];
        const kept=clean(i),a=kept.indexOf(lines[from]),b=kept.indexOf(lines[to]);
        const average=(lines[to]-lines[from])/(b-a);
        return [[0,i],[1,pick((average-65)/5,21)]];
      },
      judge([i,f]){
        const notes=clean(i),gaps=notes.slice(1).map((a,j)=>a-notes[j]);
        const equal=gaps.every(g=>g===gaps[0]),ok=equal&&gaps[0]===f&&notes[0]%f===0;
        return [ok,"剩餘間隔 "+gaps.join("、")+" Hz。"+(ok?"四條線都是連續整數倍。":!equal?"還有不等的間隔，試著排除另一條線。":notes[0]%f?"第一條保留線沒有對準整數倍。":"有梳齒被跳過，檢查相鄰間隔。")];
      },
      motion:{ms:2900,labels:["先排除雜音","對齊整數倍","逐一檢查梳齒"]},
      draw({L,C,W,P,bg,dim,gold,mint,red,blue,ink,steel},[i,f],tested,replay=1){
        const kept=clean(i),root=anchor(i,f),step=tested?Math.min(2*replay,1):0;
        L(20,91,460,91,dim,2);
        for(const [j,n] of lines.entries()){
          const x=px(n),c=j===i?dim:blue;
          W(x,21,n,c,17);L(x,39,x,91,c,7);
          if(j===i){L(x-12,51,x+12,75,red,4);L(x+12,51,x-12,75,red,4)}
        }
        // 每段括號是相鄰保留線的實際頻差，與下方的等距梳使用同一比例。
        if(!tested)for(let j=0;j<3;j++){
          const a=px(kept[j]),b=px(kept[j+1]);
          P([[a,94],[a,102],[b,102],[b,94]],j===1?ink:mint,1.9);
          C((a+b)/2,102,3.3,j===1?ink:mint,bg);
        }
        const base=px(kept[0]+step*(root-kept[0]));
        L(21,155,459,155,steel,5);
        for(let j=0;j<=3;j++){
          const x=base+j*scale*f;
          if(x<19)continue;
          if(x>461)break;
          const lift=tested?clamp((replay-.35-j/6)/.15,0,1):0;
          L(x,155,x,120-22*lift,gold,3);
          if(!tested&&j>0)C(x,126,j===1?8:5,gold,bg);
        }
        if(!tested)L(base,135,base+scale*f,135,gold,2);
        if(tested){
          const cursor=clamp(base+scale*f*clamp((replay-.5)*6,0,3),20,460);
          C(cursor,155,6,gold,bg);
          for(const [j,n]of kept.entries()){
            if(replay<.5+j/6)break;
            const x=px(n);
            if(n===root+f*j)C(x,103,5,bg,mint,2.6);
            else{
              L(x-5,98,x+5,108,red,3);
              L(x+5,98,x-5,108,red,3);
            }
          }
        }
        W(239,180,"Δf = "+f+" Hz",gold,18);
      }
    };
  });

  kit.field("resonance-tube-sound-speed","裁出一支雙音管",v=>{
    const [a,b,f1,f2]=[[32,15,340,1020],[31,15,400,800],[34,16,150,450]][v];
    const speed=20*(a-b);
    const notes=(length,cap)=>{
      const low=100*speed/((cap?4:2)*length);
      return [low,low*(cap?3:2)];
    };
    const pos=l=>31+l*4.4;
    return {
      prompt:"閉管第一峰，250、500 Hz 分別讀 "+a+"、"+b+" cm，零偏相同。用同一空氣做新管，左端開口，忽略管口修正。使最低兩頻為 "+f1+"、"+f2+" Hz。",
      hint:"第一峰的有效長度是四分之一波長。用兩個舊讀數的差推聲速，再由最低兩頻之比決定封不封右端。",
      why:"兩端開口時最低兩頻比為 1 比 2，一端封閉則為 1 比 3。若把同一根管的封蓋拔掉，基頻會變成幾倍？",
      axes:[{label:"管長（cm）",choices:range(15,75),rail:true,start:15},
        {label:"右端",choices:[[0,"開口"],[1,"加蓋"]],start:v===1?1:0}],
      gesture:"拖白環微調第二音，把第一個位移節放到指定位置，鋸片會跟著移動。也能直接裁管。切換右上管蓋，試吹比較上下兩列的節。",
      action:"試吹兩音",
      aim(x,y,values,g){
        if(g.x>377&&g.y<75)return g.first?[1,1-values[1]]:null;
        const [length,cap]=g.values,mode=cap?3:4;
        if(g.y>136&&Math.abs(g.x-pos(length/mode))<22){
          // The first displacement node of mode two is a third or a
          // quarter of the tube length from the open end.
          // A thumb-sized fine adjustment. The ring moves more slowly
          // than the finger so a centimetre can be isolated on a phone.
          return [0,pick(length-15+(x-g.x)/4.4,61)];
        }
        if(g.x>375||g.y>88)return null;
        return [0,pick((x-pos(15))/4.4,61)];
      },
      judge([l,c]){
        const [low,next]=notes(l,c),ok=Math.abs(low-f1)+Math.abs(next-f2)<1e-6;
        return [ok,"最低兩頻 "+F(low)+"、"+F(next)+" Hz。"+(ok?"兩音吻合，聲速 "+speed+" m/s。":(c?3:2)*f1!==f2?"兩頻的比值不對，檢查右端。":low>f1?"兩音都偏高，試著保留更長的管。":"兩音都偏低，考慮縮短管長。")];
      },
      motion:{ms:3900,labels:["空氣柱開始振動","比較兩模態的節","讀出最低兩頻"]},
      draw({L,R,P,W,C,wave,ink,dim,blue,steel,gold,mint,bg},[l,c],tested,replay=1){
        const x=pos(l);
        R(29,49,337,23,bg,dim);R(31,50,x-31,21,blue);
        for(let j=0;j<=75;j+=5)L(pos(j),73,pos(j),j%10?79:85,dim,1.5);
        P([[x-13,13],[x+13,13],[x+8,36],[x,50],[x-8,36]],gold,2,gold,true);
        W(48,23,l+" cm",ink,17);
        C(421,37,28,steel,dim);C(421,37,20,c?gold:bg,blue);
        for(const i of [0,1]){
          const y=111+i*55;
          L(31,y-22,x,y-22,dim,2);L(31,y+22,x,y+22,dim,2);
          if(c)L(x,y-23,x,y+23,gold,5);
          L(31,y,x,y,steel,1,true);
          if(tested){
            const cycles=c?(1+2*i)/4:(1+i)/2;
            const phase=2*pi*1.125*replay*(i?(c?3:2):1),color=i?blue:mint;
            for(const d of [-1,1])wave(31,x,y,d*16,cycles,pi/2,steel,1.5);
            wave(31,x,y,16*Math.sin(phase),cycles,pi/2,color,2.8);
            for(let j=.25;j<=cycles;j+=.5)C(31+(x-31)*j/cycles,y,3,ink);
          }
          if(i){
            const knot=pos(l/(c?3:4));
            C(knot,y,8,"none",ink,2);
            L(knot,y-17,knot,y-10,dim,2);
          }
          W(415,y,(tested&&1.125*replay*(i?(c?3:2):1)>=1?F(notes(l,c)[i]):"?")+" Hz",i?blue:mint,17);
        }
      }
    };
  });

  kit.field("refraction-slab","沿兩條光跡裝回玻璃",v=>{
    const [f,label,mid,end]=[[.5,"1/2",8,18],[1/3,"1/3",9,16],[2/3,"2/3",8,20]][v];
    const height=(x,a,b)=>x-(1-f)*clamp(x-a,0,b-a);
    const X=x=>36+17*x,Y=y=>165-6*y;
    return {
      prompt:"雷射從原點向右上射出，在空氣與玻璃的斜率各為 1、"+label+"。平移平行板或改變板厚，讓光穿過板內 (11, "+mid+")，再穿過板外 (24, "+end+")。單位 mm。",
      hint:"光通過兩面後恢復原斜率。進入點控制板內光路，板厚決定出射光和原路徑的垂直高度差。",
      why:"板內每前進 1 mm，高度增量比空氣中少。若保持板厚只平移玻璃，板內的光點和出射位置會各自怎麼變？",
      axes:[{label:"左面 x（mm）",choices:range(1,10),start:2,rail:true},
        {label:"右面 x（mm）",choices:range(12,23),start:6,rail:true}],
      gesture:"拉藍邊或金邊改板厚。拖玻璃中央的白柄會一起平移兩面，觀察哪個孔的誤差不再改變。兩軸的縮尺不同。",
      action:"打開雷射",
      aim(x,y,values,g){
        const [a,b]=g.values,l=X(a),r=X(b),center=(l+r)/2;
        if(g.first){
          if(g.y<9||g.y>171)return null;
          if((Math.abs(g.x-center)<23&&g.y<=59)||(g.x>l+18&&g.x<r-18))g.glass=true;
          else if(Math.abs(g.x-l)<25||Math.abs(g.x-r)<25)g.rim=+(Math.abs(g.x-r)<Math.abs(g.x-l));
        }
        const steps=Math.round((x-g.x)/17);
        if(g.glass){
          const shift=clamp(steps,Math.max(1-a,12-b),Math.min(10-a,23-b));
          return [[0,a-1+shift],[1,b-12+shift]];
        }
        if(g.rim==null)return null;
        return g.rim?[1,pick(b-12+steps,12)]:[0,pick(a-1+steps,10)];
      },
      judge([a,b]){
        const p=height(11,a,b),q=height(24,a,b),ok=Math.abs(p-mid)+Math.abs(q-end)<1e-7;
        return [ok,"兩處高度 "+F(p)+"、"+F(q)+" mm。"+(ok?"兩個孔都透光。":Math.abs(p-mid)>1e-7?"先調左面。讓光在空氣中多走一段，高度會怎麼變？":"板內已對準。只移動右面，看看改變板厚的效果。")];
      },
      motion:{ms:2650,mid:0.4583333333333333,labels:["從雷射口描光路","核對板內高度","比對出射高度"]},
      draw({L,R,C,W,P,ink,blue,gold,mint,dim,steel},[a,b],tested,replay=1){
        R(X(a),14,X(b)-X(a),151,"#173e58","none",0);
        for(let j=0;j<=24;j+=2){
          L(X(j),21,X(j),165,steel,1,true);
          L(X(0),Y(j),X(24),Y(j),steel,1,true);
        }
        L(36,14,36,165,dim,2);L(36,165,454,165,dim,2);
        for(const [j,c] of [[a,blue],[b,gold]]){
          L(X(j),14,X(j),165,c,3);R(X(j)-7,17,14,25,c);
          W(X(j),181,j,c,17);
        }
        const center=X((a+b)/2);
        L(X(a),19,X(b),19,dim,2);
        R(center-11,12,22,21,ink,steel,5);
        for(const dx of [-5,0,5])L(center+dx,16,center+dx,28,steel,1.8);
        // 兩面的縮尺相同，厚度讀數放在尺下，靠近兩邊時仍留給讀數足夠寬度。
        if((b-a)>=7)W(center,181,(b-a)+" mm",ink,17);
        const head=tested?24*replay:a;
        const pts=[0,Math.min(a,head),Math.min(b,head),head];
        if(tested){
          L(36,165,X(head),Y(head),dim,1.5,true);
          C(X(head),Y(height(head,a,b)),5,mint);
        }
        P(pts.map(x=>[X(x),Y(height(x,a,b))]),mint,3);
        for(const [x,y] of [[11,mid],[24,end]]){
          const u=X(x),h=Y(y),offset=height(x,a,b)-y;
          C(u,h,6,"none",ink,2);
          if(!tested||head<x-1e-8)continue;
          if(Math.abs(offset)<1e-8)C(u,h,2.2,ink);
          else{
            const side=Math.sign(offset);
            P([[u-5,h-side*16],[u,h-side*10],[u+5,h-side*16]],gold,2.5);
          }
        }
        C(36,165,5,mint);
      }
    };
  });

  kit.field("malus-law","消除偏光背景後曝光",v=>{
    const [axis,signal,goal]=[[30,0,120],[120,90,80],[150,90,180]][v];
    const rate=(a,b,p)=>p*Math.cos(rad(a-b))**2;
    const leak=a=>rate(a,axis,100),photo=(a,t)=>rate(a,signal,80)*t;
    const pt=(a,r)=>[114+r*Math.cos(rad(a)),102-r*Math.sin(rad(a))];
    return {
      prompt:"兩光皆線偏振。背景原 100 格/s，在 0°、60° 檢偏各讀 "+Math.round(leak(0))+"、"+Math.round(leak(60))+"。訊號原 80 格/s，方向 "+signal+"°。轉片消去背景，讓曝光累積 "+goal+" 格。",
      hint:"透射率是夾角餘弦的平方。用兩筆背景值排除鏡像角，再把檢偏軸轉到與背景垂直。",
      why:"檢偏片消除背景也會減弱訊號，曝光時間可補足訊號。若兩束光的偏振方向相同，還能只消去背景嗎？",
      axes:[{label:"檢偏軸（°）",choices:range(0,165,15),rail:true},
        {label:"曝光（s）",choices:range(1,9),rail:true,start:1}],
      gesture:"轉動左邊的檢偏片，沿膠卷點選曝光秒數。每格膠片代表一秒。",
      action:"試曝光",
      aim(x,y,values,g){
        if(g.x>226)return [1,pick((x-246)/25,9)];
        if(Math.hypot(x-114,y-102)<12)return null;
        return [0,((Math.round(Math.atan2(102-y,x-114)*12/pi)%12)+12)%12];
      },
      judge([a,t]){
        const noise=leak(a)*t,s=photo(a,t),ok=noise<1e-7&&Math.abs(s-goal)<1e-7;
        return [ok,"背景 "+F(Math.round(noise*100)/100)+" 格，訊號 "+F(Math.round(s*100)/100)+" 格。"+(ok?"底片只有指定的訊號。":noise>1e-7?"曝光時間不能消除漏光，先調檢偏軸。":"背景已消失，維持角度，只調曝光時間。")];
      },
      motion:{ms:3000,labels:["鎖定檢偏軸","分看背景和訊號","讀取累積曝光"]},
      draw({L,R,C,W,bg,ink,dim,steel,mint,gold,blue},[a,t],tested,replay=1){
        C(114,102,88,steel,dim);C(114,102,79,bg);
        for(let j=0;j<360;j+=15)L(...pt(j,71),...pt(j,80),dim,2);
        L(...pt(signal,-63),...pt(signal,63),blue,2,true);
        L(...pt(a,-72),...pt(a,72),gold,4);C(...pt(a,72),7,gold,ink);
        R(82,84,64,36,steel);W(114,102,a+"°",ink,19);
        const elapsed=t*(tested?replay:1);
        for(let i=0;i<9;i++){
          const x=246+25*i,c=i<t?mint:dim;
          R(x-11,39,22,56,steel,c,2);
          for(const y of [44,84])R(x-6,y,12,6,c);
          W(x,67,i+1,i<t?mint:ink,17);
          if(tested&&elapsed>i)R(x-10,28,20*clamp(elapsed-i,0,1),5,mint);
        }
        W(346,116,(+elapsed.toFixed(2))+" s",ink,18);
        for(const [i,q] of [leak(a)*elapsed,photo(a,elapsed)].entries()){
          const y=144+25*i;
          const c=i?blue:gold;
          R(233,y,161,13,steel);
          if(tested){
            if(q>1e-8)R(233,y,161*q/900,13,c);
            W(430,y+6,+q.toFixed(1),c,17);
          }
          if(i)L(233+161*goal/900,y-4,233+161*goal/900,y+17,mint,2);
        }
      }
    };
  });

  kit.field("fiber-optics","替四個街區繞線",v=>{
    const [paths,length,limit]=[
      [[[9,1],[8,1],[7,1],[6,1]],33,9.6],
      [[[4,2],[8,1],[5,1],[7,1]],29,10.3],
      [[[9,1],[7,1],[6,2],[8,1]],31,12.2]
    ][v];
    const total=route=>{
      let l=0,b=0;
      for(const [i,shortcut] of route.entries()){
        l+=shortcut?paths[i][0]:10;
        if(shortcut)b+=paths[i][1];
      }
      return [l,b,.2*l+1.5*b];
    };
    return {
      prompt:"每街區接上、下其中一路。標示為 km。光纖每公里損失 0.2 dB，每個金點急彎另損 1.5 dB。總長至多 "+length+" km，總損耗至多 "+limit+" dB。",
      hint:"比較每個捷徑能省下幾公里，以及每公里的節省要用多少急彎換來。不要忘了短路段也有長度損耗。",
      why:"不同路段的功率傳輸率相乘，換成分貝後損耗可以相加。若改用耐彎光纖，什麼情況下繞遠路反而不划算？",
      axes:["A","B","C","D"].map((label,i)=>({label,choices:[[0,"上路"],[1,"下路"]],start:i<2?1:0})),
      gesture:"點一路中央的小圈換線。也能從接頭拉線，依序穿過各區小圈。亮線是目前路徑。",
      action:"測試鏈路",
      aim(x,y,values,g){
        // A spool leaves a junction only when it passes through a socket.
        // Interpolate between pointer events so fast strokes do not skip a block.
        if(g.first){
          const j=pick((x-20)/110,5),i=pick((x-75)/110,4);
          if(Math.hypot(x-20-110*j,y-87)<=21){
            g.route=g.values.slice();g.u=x;g.v=y;
          }else if(Math.abs(x-75-110*i)<=29&&Math.min(Math.abs(y-40),Math.abs(y-130))<=25){
            g.street=i;g.branch=y<87?0:1;
          }else return null;
        }
        if(g.route){
          for(let i=0;i<4;i++){
            const a=75+110*i;
            const p=g.u===x?1:clamp((a-g.u)/(x-g.u),0,1);
            if(Math.abs(g.u+p*(x-g.u)-a)>15)continue;
            const h=g.v+p*(y-g.v);
            if(Math.abs(h-40)<=21)g.route[i]=0;
            if(Math.abs(h-130)<=21)g.route[i]=1;
          }
          g.u=x;g.v=y;
          return g.route.map((d,i)=>[i,d]);
        }
        if(g.street==null)return null;
        if(y<=62)g.branch=0;
        if(y>=108)g.branch=1;
        return [g.street,g.branch];
      },
      judge(route){
        const [l,b,d]=total(route),ok=l<=length&&d<=limit+1e-8;
        return [ok,l+" km、"+b+" 個急彎，損耗 "+F(d)+" dB。"+(ok?"線長與損耗都合格。":l>length?"線材不夠。比較下路每個急彎省下的距離。":"彎損過大。改走一段上路，或交換兩段捷徑。")];
      },
      motion:{ms:4050,labels:["光脈衝進站","比較直線和彎損","累計全線損耗"]},
      draw({L,C,P,R,W,ink,mint,dim,gold,steel,bg},route,tested,replay=1){
        const [l,b]=total(route),travel=l*replay;
        let covered=0,passed=0,spot;
        for(const [i,lower] of route.entries()){
          const x=20+110*i,[length,bends]=paths[i],a=lower?dim:mint,b=lower?mint:dim;
          const upper=line(32,t=>[x+110*t,87-47*Math.sin(pi*t)**2]);
          P(upper,a,lower?2:4);
          const turns=bends===1?[[x+55,130]]:[[x+28,130],[x+82,130]];
          const lowerPath=[[x,87],...turns,[x+110,87]];
          P(lowerPath,b,lower?4:2);
          const km=lower?length:10;
          if(tested&&travel>=covered){
            const active=lower?lowerPath:upper;
            const dist=active.slice(1).map(([x,y],j)=>Math.hypot(x-active[j][0],y-active[j][1]));
            let left=clamp((travel-covered)/km,0,1)*dist.reduce((x,y)=>x+y,0);
            for(const [j,len] of dist.entries()){
              const [x,y]=active[j],f=clamp(left/len,0,1);
              spot=[x+(active[j+1][0]-x)*f,y+(active[j+1][1]-y)*f];
              if(left<len-1e-7)break;
              if(lower&&j<bends)passed++;
              left-=len;
            }
          }
          covered+=km;
          C(x+55,40,9,bg,a,2.5);C(x+55,130,9,bg,b,2.5);
          if(!lower)C(x+55,40,4,mint);
          if(lower&&bends===2)C(x+55,130,4,mint);
          for(const p of turns)C(...p,5,gold,bg);
          R(x+39,71,32,32,steel,dim);W(x+55,87,"ABCD"[i],ink,17);
          W(x+55,21,"10",a,17);W(x+55,150,length,b,17);
          C(x,87,10,steel,ink,2);C(x,87,5,mint,bg);
        }
        C(460,87,10,steel,ink,2);C(460,87,5,mint,bg);
        const loss=.2*travel+1.5*passed;
        if(tested){
          C(...spot,9,"none",ink,1.5);
          C(...spot,7*Math.pow(10,-loss/20),ink);
        }
        W(240,181,(tested?+travel.toFixed(1):l)+" km    ·    "+(tested?passed:b)+" × 1.5 dB    ·    Σ "+(tested?F(loss):"?")+" dB",ink,18);
      }
    };
  });

  kit.field("prism-spectrometer","把紅藍兩束偏到同一處",v=>{
    const [a1,a2,b1,b2,target]=[[1.5,1.52,1.6,1.64,1.6],[1.45,1.46,1.55,1.58,2.4],[1.6,1.62,1.5,1.53,2.4]][v];
    const deflect=(a,b)=>[(a1-1)*a-(b1-1)*b,(a2-1)*a-(b2-1)*b];
    return {
      prompt:"兩片薄稜鏡反向放置。紅、藍折射率 A 為 "+a1+"、"+a2+"，B 為 "+b1+"、"+b2+"。用薄稜鏡近似調頂角，讓兩色都朝 A 的底邊偏 "+target+"°。",
      hint:"偏向角近似 (n−1) 乘頂角。先讓兩片的紅藍角距相同，再調整總偏向。方向相反，角度要相減。",
      why:"兩片玻璃的色散率不同，可以消除兩色分離並保留共同的偏向角。若兩片來自同一塊玻璃，合色後還能保留偏向嗎？",
      axes:[{label:"A 頂角（°）",choices:range(1,12),rail:true,start:5},
        {label:"B 頂角（°）",choices:range(1,12),rail:true,start:4}],
      gesture:"向左右拖動兩片稜鏡外角。圖中角度已放大，右方光屏會記下偏向角。",
      action:"疊合光斑",
      aim(x,y,values,g){
        if(g.x>306)return null;
        return g.x<150?[0,pick((x-89)/4.5,12)]:[1,pick((x-228)/4.5,12)];
      },
      judge([a,b]){
        const [r,s]=deflect(a,b),same=Math.abs(r-s)<1e-8,ok=same&&Math.abs(r-target)<1e-8;
        const angle=x=>F(Math.round(x*100)/100)+"°";
        return [ok,"紅 "+angle(r)+"，藍 "+angle(s)+"。"+(ok?"兩色在指定方向重合。":same?"兩色已重合，保持兩個頂角的比值。":s>r?"藍光偏得更多，需增加 B 的色散補償。":"B 補償過頭，試著減少 B 的頂角。")];
      },
      motion:{ms:2900,mid:0.69,labels:["兩色一同入射","看第一片色散","比對合成偏向"]},
      draw({P,L,R,W,C,ink,dim,mint,gold,blue,steel,red,bg},[a,b],tested,replay=1){
        for(const [j,n] of [a,b].entries()){
          const x=77+139*j,w=12+4.5*(n-1),tip=j?39:161,base=j?161:39;
          P([[x,tip],[x-w,base],[x+w,base]],blue,2,steel,true);
          C(x+w,base,7,gold,bg);
          W(x,181,(j?"B ":"A ")+n+"°",ink,18);
        }
        const head=tested?14+295*replay:78;
        L(14,100,Math.min(78,head),100,ink,3);
        const panel=angle=>110-9.5*angle;
        R(300,5,176,186,bg,dim);
        for(let i=-7;i<=7;i++)L(320,panel(i),330,panel(i),dim,1);
        L(326,panel(0),461,panel(0),steel,1.5,true);
        L(332,panel(target),461,panel(target),mint,1.5,true);
        const [r,s]=deflect(a,b);
        if(tested){
          if(head<=78)C(head,100,5,ink);
          for(const [i,angle] of [r,s].entries()){
            if(head<=78)break;
            const component=a*((i?a2:a1)-1),c=i?blue:red;
            const y=100-5*component*clamp((head-78)/138,0,1);
            L(78,100,Math.min(head,216),y,c,i?1.6:3.5);
            const out=y-5*angle*Math.max(head-216,0)/138;
            if(head>216)L(216,y,head,out,c,i?1.6:3.5);
            C(head,out,i?3:6,c);
            if(head>=216){
              const h=panel(head>=309?angle:component),x=372+42*i;
              L(x-14,h,x+14,h,c,1.5);C(x,h,6,c,ink);
              const degrees=Math.round(100*(head>=309?angle:component))/100;
              W(i?432:344,21,(i?"δB ":"δR ")+F(degrees)+"°",c,17);
            }
          }
        }
      }
    };
  });

  kit.field("apparent-depth","重建透明標本盒",v=>{
    const [a,b,p,q]=[[8,20,10,19],[9,15,8,12],[6,18,11,21]][v];
    const liquids=[1.2,4/3,1.5,1.6];
    const focus=(n,l,h)=>h/n+2*l;
    return {
      prompt:"液面下 "+a+"、"+b+" mm 各有標記。液面緊貼數片厚 3 mm、折射率 1.5 的玻璃。從空氣近乎垂直看，兩點距盒頂視深 "+p+"、"+q+" mm。還原液體和片數。",
      hint:"兩點的視深差只跟液體有關。每層的視厚等於實厚除以該層折射率，從盒頂往下逐層累加。",
      why:"同一上蓋對兩個標記增加相同視深。若只有一個標記，能分辨是上蓋改厚還是換了液體嗎？",
      axes:[{label:"液體折射率",choices:[[1.2,"1.2"],[4/3,"4/3"],[1.5,"1.5"],[1.6,"1.6"]],start:3},
        {label:"上蓋片數",choices:range(1,6),start:3}],
      gesture:"點左側瓶子選液體，再拖盒頂把手增減玻璃片。右欄顯示從最上表面量的焦點深度。",
      action:"逐層對焦",
      aim(x,y,values,g){
        return g.x<126?[0,pick((y-34)/44,4)]:g.x<=324?[1,pick((80-y)/10,6)]:null;
      },
      judge([n,l]){
        const u=focus(n,l,a),w=focus(n,l,b),ok=Math.abs(u-p)+Math.abs(w-q)<1e-7;
        return [ok,"視深 "+F(u)+"、"+F(w)+" mm。"+(ok?"間距和絕對深度都吻合。":Math.abs(w-u-q+p)>1e-6?"兩點間距不符，先換液體。":"兩點間距正確。調上蓋可一起移動兩個焦點。")];
      },
      motion:{ms:3100,labels:["從上蓋頂面起算","累加玻璃視厚","比較標記視深"]},
      draw({L,R,C,W,P,blue,dim,bg,mint,ink,gold,steel},[n,l],tested,replay=1){
        for(const [i,val] of liquids.entries()){
          const h=34+44*i;
          R(47,h-22,36,17,dim);
          R(24,h-15,82,32,val===n?mint:steel,ink);
          W(65,h,i===1?"4/3":val,val===n?bg:ink,17);
        }
        R(148,90,143,90,"#1b505d","none",0);
        P([[148,87],[148,180],[291,180],[291,87]],dim,4);
        for(let j=0;j<l;j++)R(145,80-10*j,149,9,steel,blue,1);
        R(197,80-10*l,45,13,gold);
        W(219,117,"× "+l,ink,18);
        R(341,15,109,170,bg,dim);
        for(let i=0;i<=28;i++)L(344,24+i*5.5,i%5?349:354,24+i*5.5,dim,1);
        const glass=l*Math.min(2*replay,1),liquid=b*Math.max(0,2*replay-1);
        if(tested){
          const top=90-10*l;
          for(let j=0;j<l;j++){
            const amount=clamp(glass-j,0,1);
            R(307,top+10*j,10,9*amount,blue,"none",0);
            R(356,24+11*j,7,10*amount,blue,"none",0);
          }
        }
        for(const [i,h] of [a,b].entries()){
          const c=i?gold:mint,x=i?263:171;
          C(x,90+10*h/3,6,c,ink);L(x,89,x,90+10*h/3,c,1.5,true);
          L(365,24+5.5*(i?q:p),434,24+5.5*(i?q:p),c,2,true);
          if(tested){
            const u=Math.min(h,liquid),where=i?421:380;
            const yy=24+5.5*focus(n,glass,u);
            L(x,90-10*l,x,90-10*(l-glass)+10*u/3,c,3);
            L(where,24,where,yy,c,2);
            C(where,yy,6,liquid>=h?c:bg,c);
          }
        }
      }
    };
  });

  kit.field("resonance","劃出琴箱的禁用頻段",v=>{
    const [natural,z,limit]=[[100,.1,3],[80,.2,2],[120,.3,1.55]][v];
    const bands=range(natural/2,1.5*natural,natural/20);
    const gain=f=>1/Math.hypot(1-(f/natural)**2,2*z*f/natural);
    const danger=bands.filter(f=>gain(f)>=limit);
    const px=f=>38+(f/natural-.5)*404;
    return {
      prompt:"固定外力振幅。琴箱自然頻率 "+natural+" Hz，阻尼比 "+z+"。位移放大至少 "+limit+" 倍的測試頻率都要停用。用兩旗圈出剛好涵蓋這些檔位的最窄區間。",
      hint:"設 r＝測試頻率除以自然頻率。放大倍率＝1/√[(1−r²)²＋(2ζr)²]。試掃後比較兩端和相鄰檔位。",
      why:"阻尼會讓位移峰稍偏向低頻，邊界不必以自然頻率為中心。增加阻尼後，必須封鎖的頻帶會擴大還是縮小？",
      axes:[{label:"下界（Hz）",choices:bands,rail:true,start:3},
        {label:"上界（Hz）",choices:bands,rail:true,start:17}],
      gesture:"沿底下的琴鍵劃過一段連續頻率，兩端會自動插旗。拖上方單旗修邊。試掃時，柱頂碰到紅虛線就算超標。",
      action:"局部掃頻",
      aim(x,y,values,g){
        const [l,h]=g.values;
        const at=u=>pick((u-38)/20.2,21);
        if(g.first){
          if(g.y>=117&&g.y<=167&&g.x>=21&&g.x<=459)g.key=at(g.x);
          else if(g.y<=58){
            const dl=Math.abs(g.x-px(l)),dh=Math.abs(g.x-px(h));
            if(Math.min(dl,dh)<=24)g.flag=dl===dh?+(g.x<px(h)):Number(dh<dl);
          }
        }
        if(g.flag!=null)return [g.flag,at(px(g.values[g.flag])+x-g.x)];
        if(g.key==null)return null;
        if(Math.abs(x-g.x)<8)return [[0,at(l)],[1,at(h)]];
        const end=at(x);
        return [[0,Math.min(g.key,end)],[1,Math.max(g.key,end)]];
      },
      judge([a,b]){
        const ok=a===danger[0]&&b===danger.at(-1);
        const missed=danger.filter(f=>f<a||f>b).length;
        const extra=bands.filter(f=>f>=a&&f<=b&&gain(f)<limit).length;
        return [ok,"兩端倍率 "+F(gain(a))+"、"+F(gain(b))+"。"+(ok?"區內全達門檻，外側兩檔都安全。":a>b?"下界必須低於上界。":missed?"漏掉 "+missed+" 個危險檔位。檢查旗外相鄰一檔。":"多封鎖 "+extra+" 個安全檔位，從低於門檻的一端收窄。")];
      },
      motion:{ms:3400,labels:["掃過藍旗附近","換到金旗附近","核對門檻兩側"]},
      draw({L,R,W,P,C,bg,dim,steel,ink,blue,mint,gold,red},[a,b],tested,replay=1){
        const y=g=>149-104*g/(.6/z),step=natural/20;
        const sweep=(f,s)=>{
          const low=Math.max(bands[0],f-step),high=Math.min(bands.at(-1),f+step);
          return low+(high-low)*clamp(s,0,1);
        };
        const blueHz=sweep(a,2*replay),goldHz=sweep(b,2*replay-1);
        if(a<=b)R(px(a)-9,37,18+px(b)-px(a),111,steel,"none",0);
        L(19,y(limit),461,y(limit),red,2,true);
        L(23,149,457,149,ink,2);
        for(const f of bands){
          const x=px(f),reading=gain(f);
          const enabled=f>=a&&f<=b;
          R(x-9,137,18,23,enabled?"#11675e":"#253b51",enabled?mint:dim,3);
          if(f%(.25*natural)===0)C(x,155,2.4,ink);
          const measured=(Math.abs(f-a)<=step&&f<=blueHz)||(replay>=.5&&Math.abs(f-b)<=step&&f<=goldHz);
          if(tested&&measured){
            R(x-5,y(reading),10,149-y(reading),reading>=limit?red:mint);
            L(x-7,y(reading),x+7,y(reading),ink,1.5);
          }else if(enabled)L(x,141,x,148,mint,3);
        }
        for(const [i,f] of [a,b].entries()){
          const x=px(f),c=i?gold:blue,k=i?-1:1;
          P([[x,11],[x+17*k,20],[x,30]],c,2,c,true);
          L(x,10,x,148,c,1.5);C(x,28,5,c,bg);
        }
        if(tested){
          const hz=replay<.5?blueHz:goldHz;
          const x=px(hz),h=y(gain(hz)),tint=replay<.5?blue:gold;
          L(x,149,x,h,tint,3.5);L(x-8,h,x+8,h,ink,4);
        }
        W(94,178,a+" Hz",blue,17);W(240,178,"× "+limit,red,17);W(385,178,b+" Hz",gold,17);
      }
    };
  });

  kit.field("physical-pendulum","找到不震手的敲擊點",v=>{
    const [mass,d,T2,goal]=[[2,30,2.4,1.5],[1.5,50,3.2,2],[3,40,2,.5]][v];
    const inertia=mass*d/100*10*T2/40;
    const response=(r,J)=>{
      const angular=J*r/100/inertia,speed=angular*d/100;
      return [speed,mass*speed-J];
    };
    const Y=r=>19+1.58*r;
    return {
      prompt:"擺板質量 "+mass+" kg，質心在軸下 "+d+" cm、T²＝"+T2+" s²。取 g＝10、π²＝10。水平敲擊，讓質心立刻達 "+goal+" m/s 且軸不受水平衝量。",
      hint:"小角擺 T²＝4π²I/(mgd)。敲擊點距軸 r 時，Jr＝Iω，質心速率是 ωd。若軸無衝量，J 也要等於質心動量。",
      why:"受擊後的轉動和整體動量要同時符合，才能不震動握把。若只加大敲擊衝量，不震手的位置也會改變嗎？",
      axes:[{label:"距軸（cm）",choices:range(10,100,5),rail:true,start:4},
        {label:"水平衝量（N·s）",choices:range(.5,5,.5),rail:true,start:1}],
      gesture:"沿擺板移動槌頭。橫拉左圖三角形的頂點或底端改接觸時間，峰值固定 1 kN，面積就是衝量。忽略碰撞中的轉角。試敲後看軸的水平衝量。",
      action:"敲擊擺板",
      aim(x,y,values,g){
        const [r,J]=g.values;
        if(g.x>=244&&g.x<=300&&g.y>=17&&g.y<=195)
          return [0,pick((y-Y(10))/7.9,19)];
        if(g.x>=193&&g.x<244&&Math.abs(g.y-Y(r))<=26)
          return [0,pick((r-10)/5+(y-g.y)/7.9,19)];
        if(Math.hypot(g.x-22-16*J,g.y-56)<=22)
          return [1,pick(2*J-1+(x-g.x)/8,10)];
        if(g.x>=12&&g.x<=193&&g.y>=124&&g.y<=174)
          return [1,pick((x-22)/16-1,10)];
        return null;
      },
      judge([r,J]){
        const [speed,impulse]=response(r,J),still=Math.abs(impulse)<1e-8,ok=still&&Math.abs(speed-goal)<1e-8;
        return [ok,"質心 "+F(speed)+" m/s，軸對擺的衝量 "+F(Math.round(impulse*1000)/1000)+" N·s。"+(ok?"擊中打擊中心，沒有水平反衝。":still?"已找到打擊中心，只調衝量。":impulse<0?"軸抵消了部分推力，試著把敲擊點移遠。":"軸還要幫忙加速，試著靠近軸敲擊。")];
      },
      motion:{ms:2500,labels:["槌頭朝擺板移動","槌頭接觸擺板","比較質心與軸"]},
      draw({L,R,C,W,A,P,steel,ink,bg,dim,blue,mint,gold,red},[r,J],tested,replay=1){
        const h=Y(r),start=218;
        const x=tested?start+(240-start)*Math.min(2*replay,1):start;
        R(248,14,36,174,steel,dim,8);R(228,6,76,11,dim);
        C(266,19,8,ink,bg);C(266,19,3,bg);
        for(let j=0;j<=20;j++)L(248,Y(5*j),j%2?254:259,Y(5*j),dim,1);
        C(266,Y(d),8,blue,ink);
        L(x-14,h,x-24,h,dim,7);R(x-16,h-12,24,24,gold,ink);
        if(x<235)A(x+9,h,245,h,gold,3);
        // 三角形力脈衝的部分面積是相接的兩段二次函數，不由時間線性插值。
        const phase=tested?clamp(2*replay-1,0,1):1;
        const applied=J*(phase<=.5?2*phase**2:1-2*(1-phase)**2);
        const tau=2*J,at=u=>[22+16*tau*u,150-94*(1-Math.abs(2*u-1))];
        L(22,45,22,151,dim,2);L(22,150,187,150,dim,2);
        L(22,56,183,56,steel,1.5,true);
        for(let i=1;i<=10;i++)L(22+16*i,150,22+16*i,157,dim,1.5);
        P([at(0),at(.5),at(1)],gold,2,"#56422a",true);
        if(tested&&phase>0){
          const [end]=at(phase);
          P([at(0),at(Math.min(phase,.5)),at(phase),[end,150]],mint,1.5,"#236957",true);
          C(...at(phase),4,ink);
        }
        C(...at(.5),5,bg,gold,2);C(...at(1),7,gold,ink);
        W(57,32,"1 kN",ink,17);W(99,179,tau+" ms",gold,17);
        W(383,122,r+" cm",ink,18);W(383,149,(+applied.toFixed(2))+" N·s",gold,18);
        if(tested){
          const [speed,impulse]=response(r,applied);
          if(speed>1e-8)A(278,Y(d),278+Math.min(178,32*speed),Y(d),mint,3);
          const fixed=Math.abs(impulse)<1e-8;
          if(!fixed)A(266,19,266+clamp(22*impulse,-160,160),19,red,3);
          else if(applied>0)C(266,19,11,"none",mint,2);
          W(382,48,"J₀ = "+F(Math.round(impulse*1000)/1000)+" N·s",fixed?mint:red,17);
          W(382,176,F(speed)+" m/s",mint,18);
        }
      }
    };
  });

  kit.field("beats","讓兩組拍音再次同時最響",v=>{
    const [f,p,q,seconds]=[[432,2,3,.5],[427,1,2,.25],[434,3,1,.2]][v];
    function gcd(a,b){return b?gcd(b,a%b):a}
    const pair=(a,b)=>[Math.abs(a-f),Math.abs(b-f)];
    const forkY=n=>31+(450-n)*3.3;
    return {
      prompt:"標準叉和 420、440 Hz 各起 "+(f-420)+"、"+(440-f)+" 拍/s。與較低、較高兩叉分開收音。調成拍頻比 "+p+"∶"+q+"，從同時最響起，首次再同步最響在 "+seconds+" s。",
      hint:"拍頻是音高頻率差的絕對值。比例已約成最簡整數，第一次重逢時剛好完成這兩個數目的拍週期。",
      why:"兩組響度包絡同時回到峰值，時間是兩個拍週期的最小公倍數。單獨把低音叉再調低 1 Hz，首次重逢一定更快嗎？",
      axes:[{label:"較低音叉（Hz）",choices:range(415,450),rail:true,start:5},
        {label:"較高音叉（Hz）",choices:range(415,450),rail:true,start:25}],
      gesture:"上下拖兩支音叉的叉齒。左低右高，叉齒越短音越高。試聽圖從左到右記錄指定時段的響度。",
      action:"疊錄拍音",
      aim(x,y,values,g){
        if(g.x>120&&g.x<360)return null;
        return [g.x<230?0:1,pick((forkY(415)-y)/3.3,36)];
      },
      judge([a,b]){
        const [l,r]=pair(a,b);
        if(!l||!r)return [false,"有一支和標準叉同頻，不會起拍。兩組都要能聽見強弱起伏。"];
        const repeat=1/gcd(l,r),ok=a<f&&b>f&&l*q===r*p&&Math.abs(repeat-seconds)<1e-7;
        return [ok,l+"、"+r+" 拍/s，首次重逢 "+F(repeat)+" s。"+(ok?"兩組同時回到峰值。":a>=f||b<=f?"把標準叉的頻率夾在兩支音叉之間。":l*q!==r*p?"先看指定時段兩條曲線各應走幾個週期。":"比值對了，但重逢時刻不同。把兩組拍頻同比例調整。")];
      },
      motion:{ms:3450,labels:["兩組同時最響","追蹤強弱起伏","檢查再次同步"]},
      draw({C,R,W,L,P,steel,dim,ink,bg,gold,mint,blue},[a,b],tested,replay=1){
        const [l,r]=pair(a,b);
        for(const [i,n] of [a,b].entries()){
          const x=i?422:58,y=forkY(n),c=i?mint:blue,h=i?126:54;
          P([[x-21,y],[x-21,157],[x,164],[x+21,157],[x+21,y]],c,6);L(x,163,x,171,c,6);
          for(const u of [x-21,x+21])C(u,y,6,c,ink);
          W(x,185,n+" Hz",c,17);
          R(118,h-27,244,54,bg,steel);
          L(122,h+19,358,h+19,dim,1,true);
          if(tested){
            const point=u=>[122+236*u,h+19-38*Math.cos(pi*seconds*(i?r:l)*u)**2];
            P(line(150,t=>point(t*replay)),c,2.2);
            const [xx,yy]=point(replay);
            L(xx,h+19,xx,yy,c,2);C(xx,yy,4,c,ink);
            const beat=i?r:l;
            for(let j=1;j<=seconds*beat*replay+1e-8;j++)C(...point(j/(seconds*beat)),3,gold);
          }
        }
        L(358,21,358,157,gold,1.5,true);W(241,179,"0 → "+(tested?+(replay*seconds).toFixed(3):seconds)+" s",gold,17);
      }
    };
  });

  kit.field("seismic-waves","吊橋和立管各留多少餘量",v=>{
    const [g,a,b,pa,pb]=[[4,3,8,90,180],[5,12,4,90,90],[4,9,12,180,90]][v];
    const diff=(u,w,phase)=>Math.hypot(u-w*Math.cos(rad(phase)),w*Math.sin(rad(phase)));
    const needs=[diff(g,a,pa),diff(a,b,pb-pa)];
    const enough=(x,i)=>x>=needs[i]-1e-8;
    return {
      prompt:"地面、屋頂 A、B 同頻水平簡諧。振幅 "+[g,a,b].join("、")+" mm，相位 "+[0,pa,pb].join("°、")+"°。替地面到 A 的立管和 A 到 B 的吊橋各留最小整毫米單側伸縮量。",
      hint:"比較兩端的位移差。同相取振幅差的絕對值，反相相加。差 90° 時，兩振幅是直角三角形的兩股。",
      why:"連接件在意的是兩端的相對運動，絕對振幅大未必需要很大的伸縮量。若兩棟樓完全同步移動，橋和立管會一起不受力嗎？",
      axes:[{label:"立管單側（mm）",choices:range(0,18),rail:true,start:2},
        {label:"吊橋單側（mm）",choices:range(0,18),rail:true,start:4}],
      gesture:"把立管藍接頭拖到右盤下弧尺，橋上金接頭拖到上弧尺。從左到右是 0 到 18 mm。試震後看向量有沒有伸出同色圓，紅點表示曾超限。",
      action:"模擬地震",
      aim(x,y,_,g){
        if(g.first){
          if(Math.abs(g.x-35)<29&&Math.abs(g.y-116)<27)g.joint=0;
          else if(Math.abs(g.x-150)<36&&Math.abs(g.y-61)<25)g.joint=1;
          else{
            const r=Math.hypot(g.x-365,g.y-100);
            if(r>42&&r<=89)g.joint=g.y<100?1:0;
          }
        }
        if(g.joint==null)return null;
        const dy=(g.joint?-1:1)*(y-100)-7;
        if(x<275||dy< -18||Math.hypot(x-365,dy)<29)return [g.joint,g.values[g.joint]];
        return [g.joint,pick(18*Math.atan2(Math.max(0,dy),365-x)/pi,19)];
      },
      judge([p,q]){
        const small=!enough(p,0)||!enough(q,1);
        const ok=!small&&!enough(p-1,0)&&!enough(q-1,1);
        return [ok,"最大相對位移，立管 "+F(needs[0])+" mm，橋 "+F(needs[1])+" mm。"+(ok?"都剛好用最小整數留足行程。":small?"有接頭超限，先找兩端的相位差。":"行程足夠，但還能收窄。")];
      },
      motion:{ms:3900,labels:["開始同頻震動","檢查兩端位移差","比較最大行程"]},
      draw({L,C,R,P,W,dim,steel,bg,blue,gold,ink,mint,red},[p,q],tested,replay=1){
        const phi=2*pi*replay;
        const at=z=>[g*Math.sin(z),a*Math.sin(z+rad(pa)),b*Math.sin(z+rad(pb))];
        const offsets=tested?at(phi):[0,0,0];
        const [base,roof,far]=offsets.map(d=>1.5*d);
        // Keep the exact maxima even when the play head skips an extremum.
        const peaks=[0,1].map(i=>{
          const u=i?a:g,w=i?b:a,left=rad(i?pa:0),right=rad(i?pb:pa);
          const sine=w*Math.cos(right)-u*Math.cos(left),cosine=w*Math.sin(right)-u*Math.sin(left);
          const first=(Math.atan2(sine,cosine)+pi)%pi;
          return phi>=first?needs[i]:Math.max(Math.abs(cosine),Math.abs(offsets[i+1]-offsets[i]));
        });
        const limit=(i,n)=>tested?(peaks[i]<=n+1e-8?mint:red):(i?gold:blue);
        R(14+base,163,240,9,steel,dim);W(132+base,185,"G",dim,17);
        for(const [i,x] of [66,186].entries()){
          const top=i?far:roof,shift=y=>base+(top-base)*(163-y)/102;
          const rect=(a,h,w,l,c,border)=>P([[a+shift(h),h],[a+w+shift(h),h],[a+w+shift(h+l),h+l],[a+shift(h+l),h+l]],border,1.5,c,true);
          rect(x,61,48,102,steel,dim);R(x-4+top,54,56,8,dim);
          for(let j=0;j<3;j++)for(let k=0;k<2;k++)rect(x+7+20*k,75+30*j,13,18,bg,steel);
          W(x+24+top,32,i?"B":"A",ink,19);
        }
        P([[21+base,163],[21+base,116],[50+roof,116],[50+roof,58],[65+roof,58]],blue,5);
        const joint=(21+base+50+roof)/2;
        R(joint-10,106,20,20,blue,bg,5);C(joint,116,4,limit(0,p),ink,1.3);
        const a0=114+roof,b0=186+far,xm=(a0+b0)/2;
        for(const x of [a0,b0])L(x,39,x,61,dim,3);
        P(line(20,u=>[a0+(b0-a0)*u,39+60*u*(1-u)]),gold,2);
        L(a0,61,b0,61,gold,5);
        R(xm-10,51,20,20,gold,bg,5);C(xm,61,4,limit(1,q),ink,1.3);
        // 盤心代表屋頂 A。旋轉向量的鉛直分量為兩端瞬時水平位移差。
        const X=365,Y=100,k=2.8;
        W(X,14,"|B−A| ≤ "+q+" mm?",gold,17);W(X,187,"|G−A| ≤ "+p+" mm?",blue,17);
        C(X,Y,k*18,"#102237",steel,1.8);
        for(let n=3;n<18;n+=3)C(X,Y,k*n,"none",steel,1);
        L(X-52,Y,X+52,Y,dim,1.3,true);L(X,Y-52,X,Y+52,dim,1.3,true);
        W(280,100,"0",dim,17);W(457,100,"18",dim,17);
        for(let i=0;i<2;i++){
          const cap=i?q:p,c=i?gold:blue,s=i?-1:1;
          const mark=(n,r=62)=>[X-r*Math.cos(pi*n/18),Y+s*(7+r*Math.sin(pi*n/18))];
          P(line(60,t=>mark(18*t)),steel,2);
          for(let n=0;n<=18;n++)L(...mark(n,58),...mark(n,n%3?63:67),n%3?dim:c,1.8);
          C(...mark(cap),6.5,c,ink,1.4);
          if(cap)C(X,Y,cap*k,"none",c+"80",1.4);
          if(cap)P(line(50,t=>[X+cap*k*Math.cos(pi*t),Y+s*cap*k*Math.sin(pi*t)]),c,2.5);
          C(X,Y+s*cap*k,5,c,bg);
          if(tested){
            const phase=phi+(i?rad(pb):0),amp=i?b:g;
            const dx=amp*Math.cos(phase)-a*Math.cos(phi+rad(pa));
            const dy=amp*Math.sin(phase)-a*Math.sin(phi+rad(pa));
            const tx=X+k*dx,ty=Y-k*dy;
            L(X,Y,tx,ty,c,2.6);C(tx,ty,5,limit(i,cap),ink,1.2);
            L(tx,ty,X,ty,c,1,true);
          }
        }
        C(X,Y,3,ink,bg);
      }
    };
  });

  kit.field("sound-interference","為錄音點抵消低鳴",v=>{
    const [a,b,wavelength]=[[2,3,4],[4,3,2],[4,5,1.5]][v];
    const result=(gain,delay)=>{
      const ratio=gain*a/b,theta=2*pi*(b-a)/wavelength+rad(delay);
      const x=ratio*Math.cos(theta),y=ratio*Math.sin(theta);
      return {x,y,amplitude:Math.hypot(1+x,y)};
    };
    const level=i=>[27+6*i,162-18*i];
    const socket=i=>[130+26*clamp(i-4,0,4),40+26*Math.min(i,4,12-i)];
    const polar=(x,y,r,angle)=>[x+r*Math.cos(rad(angle)),y+r*Math.sin(rad(angle))];
    return {
      prompt:"同相點音源 A、B 距麥克風 "+a+"、"+b+" m，波長 "+wavelength+" m。振幅隨距離成反比，初始源振幅相同。調 B 的振幅倍率和相位延遲，在麥克風處完全相消。",
      hint:"先讓兩路到達的振幅相同。B 比 A 多走的波長數乘 360°，加上發射時的延遲，要相差半圈的奇數倍。",
      why:"相消需要等振幅且反相。把麥克風移到另一個等路程差的位置，兩路到達的振幅還會相同嗎？",
      axes:[{label:"B 源振幅倍率",choices:range(.25,2,.25),rail:true,start:3},
        {label:"B 延遲（°）",choices:range(0,330,30),rail:true,start:2}],
      gesture:"把左側振幅插孔接到右邊的 U 形延遲線。每前進一孔多等 1/12 週期，從 0 往下繞。也可單點換一端。試音看最右邊的收音盤。",
      action:"合成收音",
      aim(x,y,_,g){
        const near=(pin,n)=>{
          let best=22,slot=-1;
          for(let i=0;i<n;i++){
            const [u,v]=pin(i),d=Math.hypot(x-u,y-v);
            if(d<best){best=d;slot=i;}
          }
          return slot;
        };
        const i=near(level,8),j=near(socket,12);
        if(g.first){
          if(i<0&&j<0)return null;
          g.end=i>=0?0:1;g.slot=i>=0?i:j;
        }
        if(g.end==null)return null;
        // Patch the source gain to a tap of the lossless delay line.
        // Passing through the blank space in between cannot change a plug.
        if(g.end===0&&j>=0)return [[0,g.slot],[1,j]];
        if(g.end===1&&i>=0)return [[0,i],[1,g.slot]];
        if(i>=0)return [[0,i],[1,g.values[1]/30]];
        if(j>=0)return [[0,g.values[0]*4-1],[1,j]];
        return [[g.end,g.slot],[1-g.end,g.end?g.values[0]*4-1:g.values[1]/30]];
      },
      judge([gain,delay]){
        const {x,y,amplitude}=result(gain,delay),ok=amplitude<1e-8;
        return [ok,"合成振幅為 A 到達振幅的 "+F(Math.round(amplitude*1000)/1000)+" 倍。"+(ok?"兩向量恰好抵消。":Math.abs(Math.hypot(x,y)-1)>1e-7?"先補償距離造成的振幅差。":"兩路振幅已相等，檢查傳播與發射延遲合計。")];
      },
      motion:{ms:3150,labels:["比較兩源向量","換算到達振幅","加上路程相位"]},
      draw({L,C,W,P,A,mint,dim,ink,gold,steel,blue,bg},[gain,delay],tested,replay=1){
        const i=4*gain-1,j=delay/30,[x,y]=level(i),[u,v]=socket(j);
        W(62,14,"B × "+gain,gold,17);W(211,14,delay+"° · "+j+"/12",ink,17);
        L(...level(0),...level(7),steel,8);
        for(let a=0;a<8;a++){
          const [p,q]=level(a);
          L(15,q,p,q,dim,2);C(p,q,6,bg,a===i?gold:dim);
        }
        for(let a=1;a<12;a++)L(...socket(a-1),...socket(a),a<=j?gold:steel,4);
        for(let a=0;a<12;a++)C(...socket(a),6,bg,a<=j?gold:dim);
        W(130,14,"0",dim,17);
        P(line(40,t=>{
          const r=1-t;
          return [r*r*r*x+3*r*r*t*104+3*r*t*t*105+t*t*t*u,r*r*r*y+3*r*r*t*(y+7)+3*r*t*t*(v+8)+t*t*t*v];
        }),mint,3.8);
        for(const p of [[x,y],[u,v]]){
          C(...p,8,gold,ink);C(...p,3,bg);
        }
        C(374,100,87,"none",steel);
        L(288,100,461,100,dim,1,true);L(374,15,374,185,dim,1,true);
        const scale=80/(1+2*Math.max(1,a/b)),adjust=Math.min(1,replay*2),turn=Math.max(0,2*replay-1);
        const theta=delay+360*(b-a)/wavelength*turn;
        // Offset collinear arrows so both directions remain readable.
        const gap=tested?14*clamp(1-3*Math.abs(Math.sin(rad(theta))),0,1):0;
        A(374,100-gap,374+scale,100-gap,blue,3);
        if(tested){
          const ratio=gain*a/(a+adjust*(b-a)),base=374+scale*adjust;
          const [px,py]=polar(base,100,scale*ratio,theta);
          if(turn>0)for(let j=0;j<10*turn;j++)C(...polar(base,100,scale*ratio,delay+36*(b-a)*j/wavelength),1.5,dim);
          if(gap>5)L(base,100-gap,base,100+gap,dim,1,true);
          A(base,100+gap,px,py+gap,gold,3);
          if(adjust===1){
            const sum=Math.hypot(px-374,py-100)/scale;
            if(sum>1e-8)A(374,100,px,py,mint,2);
            C(px,py,4,mint,bg);
            W(199,186,"Σ "+F(Math.round(1000*sum)/1000),mint,17);
          }
          W(69,186,"B/A "+F(ratio),gold,17);
        }
      }
    };
  });

  kit.field("polarization","讓偏光窗浮出暗碼",v=>{
    const columns=[[0,60],[0,30],[60,120]][v];
    const illuminate=(angle,j)=>Math.round(100*50*Math.cos(rad(angle-columns[j]))**2)/100;
    const desired=[[[37.5,37.5],[0,37.5]],[[12.5,0],[50,37.5]],[[0,37.5],[37.5,0]]][v];
    return {
      prompt:"四格各入射 100 格非偏振光。先過左右兩列軸向 "+columns[0]+"°、"+columns[1]+"° 的理想偏振膜，再過兩條橫膜。每排挑一條，可用同款，重現中間的亮度暗碼。",
      hint:"非偏振光穿過第一層只剩一半。對同一排的兩個格子，分別算出第二層和左右兩軸的角差。",
      why:"同一片橫膜在兩列收到的偏振方向不同，因此可以形成圖案。若把整片窗翻過來，從另一側照入非偏振光，圖案亮度會改變嗎？",
      axes:[{label:"上排橫膜（°）",choices:range(0,150,30),start:2},{label:"下排橫膜（°）",choices:range(0,150,30),start:2}],
      gesture:"從右邊取一款膜，拖進左窗上排或下排。也能從整排拉向膜架換片。試照後逐格比對中間的目標。",
      action:"透光比對",
      aim(x,y,_,g){
        // A strip belongs to the entire row. Crossing the divider while
        // previewing a drop must restore the other row, even on a retouch.
        const card=(u,w)=>2*pick((w-36)/64,3)+pick((u-357)/79,2);
        const row=w=>Number(w>=100);
        if(g.x<194){
          const i=row(g.y);
          return [i,x>317?card(x,y):g.values[i]/30];
        }
        if(g.x<=317)return null;
        const chosen=card(g.x,g.y);
        return g.values.map((a,i)=>[i,x<194&&row(y)===i?chosen:a/30]);
      },
      judge(angles){
        const rows=angles.map(a=>[illuminate(a,0),illuminate(a,1)]);
        const matches=rows.map((r,i)=>r.every((x,j)=>x===desired[i][j]));
        return [matches.every(Boolean),"上排 "+rows[0].join(" / ")+"，下排 "+rows[1].join(" / ")+"。"+(matches.every(Boolean)?"四個亮度都吻合。":matches[0]?"保留上排，只調下排。":matches[1]?"保留下排，只調上排。":"先找最暗的一格。兩軸何時互相垂直？")];
      },
      motion:{ms:3300,labels:["未偏振光入射","放下直欄偏振膜","插入整排橫膜"]},
      draw({L,R,W,C,A,steel,bg,ink,dim,gold,blue,mint},angles,tested,replay=1){
        const shade=value=>{
          const n=Math.round(240*Math.sqrt(value/100));
          return "rgb("+n+","+n+","+n+")";
        };
        const axis=(x,y,degrees,r,c,w)=>{
          const dx=r*Math.cos(rad(degrees)),dy=-r*Math.sin(rad(degrees));
          L(x-dx,y-dy,x+dx,y+dy,c,w);
        };
        const drop=clamp((replay-.06)/.35,0,1),insert=clamp((replay-.54)/.42,0,1);
        R(195,11,115,178,bg,mint,6);
        for(let i=0;i<2;i++){
          const y=55+90*i,col=clamp((156*drop-90*i)/66,0,1);
          R(7,y-39,177,78,bg,gold,7);
          W(32,y,angles[i]+"°",gold,17);
          for(let j=0;j<2;j++){
            const x=85+64*j,target=226+53*j,goal=desired[i][j];
            R(target-24,y-32,48,64,shade(goal),dim,4);
            W(target,y,goal,goal>=25?"#0b1523":"#ffffff",17);
            if(!tested){
              R(x-29,y-33,58,66,steel,dim,4);
              axis(x,y,columns[j],25,blue,6);
              axis(x,y,angles[i],21,gold,3);
              C(x,y,3,bg,ink);
              continue;
            }
            // A single strip enters from the right edge of both apertures.
            const row=clamp((122*insert-64*(1-j))/58,0,1),after=illuminate(angles[i],j);
            R(x-29,y-33,58,66,shade(100),dim,0);
            if(col>0)R(x-29,y-33,58,66*col,shade(50),"none",0);
            if(row>0)R(x+29-58*row,y-33,58*row,66,shade(after),"none",0);
            if(col>0&&col<1)L(x-29,y-33+66*col,x+29,y-33+66*col,blue,3);
            else if(row>0&&row<1)L(x+29-58*row,y-33,x+29-58*row,y+33,gold,3);
            if(col===0||(col===1&&!row)||row===1){
              const value=!col?100:!row?50:after;
              W(x,y,value,value>=25?"#0b1523":"#ffffff",17);
            }
          }
        }
        for(let n=0;n<6;n++){
          const x=357+79*(n%2),y=36+64*Math.floor(n/2),a=n*30;
          R(x-34,y-28,68,56,steel,dim,7);
          axis(x,y-10,a,13,gold,3);
          W(x,y+13,a+"°",ink,17);
          for(let i=0;i<2;i++)if(angles[i]===a){
            const r=y+(i?28:-28);
            L(x-24,r,x+24,r,gold,3.4);
          }
        }
        for(const y of [55,145])A(46,y+22,17,y+22,gold,2);
      }
    };
  });

  kit.field("thin-film","做出一亮一暗的防偽膜",v=>{
    const [on,off]=[[600,400],[450,600],[480,600]][v];
    const phase=(d,n,w)=>2*pi*(3*d/w+(n<1.5?.5:0));
    const intensity=(d,n,w)=>Math.cos(phase(d,n,w)/2)**2;
    const h=d=>52+d*.19;
    return {
      prompt:"從空氣正入射折射率 1.5 的膜。選基板及膜厚，讓 "+on+" nm 的反射最亮，"+off+" nm 的反射全暗。只計兩束等振幅反射光。",
      hint:"往返光程為膜厚三倍。從低折射率射向高折射率時反射翻相。先數兩個界面共有幾次翻相。",
      why:"光程差和兩次反射的相位差共同決定明暗。若只換基板，讓下界面的翻相條件反轉，原來的亮暗會怎樣交換？",
      axes:[{label:"膜厚（nm）",choices:range(80,440,20),rail:true,start:2},
        {label:"基板折射率",choices:[1.3,1.8],start:v===2?1:0}],
      gesture:"點左下方選基板。逆時針轉任一相位盤加厚，順時針減薄，一圈改變一個波長的往返光程。上下拖膜底金線可微調。",
      action:"照射薄膜",
      aim(x,y,values,g){
        const d=g.values[0];
        if(g.x<249){
          if(g.x<18||g.x>238)return null;
          if(g.y>=147&&g.y<=191)return [1,x<128?0:1];
          if(Math.abs(g.y-h(d))>16)return null;
          return [0,pick((d-80)/20+(y-g.y)/16,19)];
        }
        const cy=g.y<100?53:147,w=cy===53?on:off;
        const r=Math.hypot(x-299,cy-y),theta=Math.atan2(cy-y,x-299);
        if(g.first){
          if(r<18||r>47)return null;
          g.film=d;g.last=theta;
        }
        if(g.film==null)return null;
        // One turn adds a wavelength of round-trip optical path. Integrate
        // continuous angles before snapping so a slow drag never stalls.
        if(r<9)g.last=null;
        else{
          if(g.last!=null){
            const a=theta-g.last,turn=Math.atan2(Math.sin(a),Math.cos(a));
            if(Math.abs(turn)<.9*pi)g.film=clamp(g.film+turn*w/(6*pi),80,440);
          }
          g.last=theta;
        }
        return [0,pick((g.film-80)/20,19)];
      },
      judge([d,n]){
        const a=intensity(d,n,on),b=intensity(d,n,off),ok=a>1-1e-8&&b<1e-8;
        const pct=x=>F(Math.round(x*10000)/100)+"%";
        return [ok,on+" nm → "+pct(a)+"，"+off+" nm → "+pct(b)+"。"+(ok?"第一束同相增強，第二束反相抵消。":a<1e-8&&b>1-1e-8?"明暗剛好相反，檢查下界面翻相。":"用往返光程分別除以兩種波長，比較是否差了半個週期。")];
      },
      motion:{ms:3700,labels:["以表面反射為準","查看底面翻相","疊加兩束反射光"]},
      draw({L,R,C,W,A,P,steel,bg,dim,blue,gold,ink,mint,violet},[d,n],tested,replay=1){
        const y=h(d);
        R(19,52,218,y-52,"#225979",dim,0);
        R(19,y,218,184-y,n===1.3?steel:"#544273",dim,0);
        L(19,y,237,y,gold,4);C(120,y,9,gold,bg);
        L(115,y,125,y,bg,2);
        W(63,25,d+" nm",gold,17);
        for(const [j,m]of [1.3,1.8].entries()){
          const x=25+106*j,chosen=m===n;
          R(x,149,100,31,bg,chosen?gold:dim);W(x+50,164,"n = "+m,chosen?gold:ink,17);
        }
        A(142,10,142,49,ink,2);A(157,50,157,9,mint,2);
        if(tested){
          const yy=52+(y-52)*(1-Math.abs(2*replay-1));
          L(180,52,180,replay<.5?yy:y,ink,2);
          if(replay>=.5){
            L(180,y,195,y,ink,2);L(195,y,195,yy,violet,2);
            if(replay===1)A(195,52,195,9,violet,2);
          }
          C(replay<.5?180:195,yy,5,replay<.5?ink:violet,bg);
        }
        for(const [j,w] of [on,off].entries()){
          // The upper reflection already has a π shift. The lower one can add its own.
          const a=2*pi*(3*d*replay/w+(replay<.5||n<1.5?.5:0)),y=53+94*j;
          C(299,y,38,bg,dim,2.5);
          for(let i=0;i<12;i++){
            const a=pi*i/6,c=Math.cos(a),s=Math.sin(a),len=i%3?40:43;
            L(299+36*c,y-36*s,299+len*c,y-len*s,i%3?dim:ink,2);
          }
          const u=2*pi*3*d/w;
          C(299+39*Math.cos(u),y-39*Math.sin(u),6,gold,bg);
          const offset=tested?7*clamp((Math.cos(a)-.9)*10,0,1):0;
          A(299,y-offset,331,y-offset,mint,3);
          if(tested)A(299,y+offset,299+32*Math.cos(a),y+offset-32*Math.sin(a),violet,3);
          W(402,y-14,w+" nm",ink,17);
          R(353,y+10,99,12,steel);
          if(tested&&replay===1){
            const q=intensity(d,n,w);
            if(q>1e-8)R(353,y+10,99*q,12,j?violet:mint);
            W(402,y+34,F(Math.round(q*1e4)/100)+"%",ink,17);
          }
        }
      }
    };
  });

  kit.field("human-eye","為模型眼排一張視力表",v=>{
    const [min,max,threshold,near]=[[51,54,.2,false],[52,56,.24,false],[51.5,55,.3,true]][v];
    const required=d=>50+100/d,project=(d,h)=>2*h/d;
    const limit=100/((near?max:min)-50);
    const length=d=>331-2.4*d;
    return {
      prompt:"模型眼視網膜距鏡 20 mm，屈光度可調 "+min+" 至 "+max+" D。把視標放到能合焦的"+(near?"最近處":"最遠處")+"。選最小整毫米字高，讓像高至少 "+threshold+" mm。",
      hint:"物距用公尺。合焦時所需屈光度是 50 加物距的倒數，像高與字高之比是像距除以物距。",
      why:"調節範圍限制了可合焦的距離，像的大小還受放大率限制。視標退到兩倍遠時，字高怎麼改才會有一樣大的像？",
      axes:[{label:"視標距離（cm）",choices:range(10,120,5),rail:true,start:10},
        {label:"字高（mm）",choices:range(1,16),rail:true,start:4}],
      gesture:"金點上下拖只改字高，橫拖則按原視角推拉整張表，字高取最近整毫米。只想改距離就拖下方滑座。試讀時分開檢查合焦與像高。",
      action:"調焦試讀",
      aim(x,y,values,g){
        const [d,h]=g.values,sx=length(d),sy=129-6*h;
        if(g.first){
          if(g.y>=132&&g.y<=163&&g.x>=26&&g.x<=326)g.knob="rail";
          else if(Math.hypot(g.x-sx,g.y-sy)<=29)g.knob="letter";
        }
        if(g.knob==="rail")return [0,pick((length(10)-x)/12,23)];
        if(g.knob!=="letter")return null;
        const dx=travel(x,g.x,sx),dy=travel(y,g.y,sy);
        if(!g.motion&&Math.max(Math.abs(dx),Math.abs(dy))>=4.5)g.motion=Math.abs(dy)>Math.abs(dx)?"height":"angle";
        if(g.motion==="height")return [1,pick(h-1-dy/8.5,16)];
        if(!g.motion)return [1,h-1];
        // 同一視角要求 h/d 不變。超出印刷範圍時，整個滑座一起止動。
        const choices=range(10,120,5).filter(n=>Math.round(n*h/d)>=1&&Math.round(n*h/d)<=16);
        const next=clamp(d-5*Math.round(dx/12),choices[0],choices.at(-1));
        return [[0,(next-10)/5],[1,Math.round(next*h/d)-1]];
      },
      judge([d,h]){
        const p=required(d),size=project(d,h),focused=p>=min&&p<=max;
        const ok=focused&&d===limit&&size>=threshold&&project(d,h-1)<threshold;
        return [ok,"需要 "+F(p)+" D。"+(!focused?"超出模型眼調節範圍。":d!==limit?"已合焦，還沒到指定的距離極限。":"像高 "+F(size)+" mm。"+(ok?"字高最小且達標。":size<threshold?"字太小。":"試著把字縮小一格。"))];
      },
      motion:{ms:2750,labels:["從視標追光路","通過晶狀體","檢查視網膜像"]},
      draw({L,C,R,W,P,dim,bg,gold,blue,ink,steel,mint,red},[d,h],tested,replay=1){
        const x=length(d),top=129-6*h;
        L(28,129,328,129,steel,1,true);
        P([[x,129],[x,top],[331,129]],steel,1.2,"#11293b",true);
        L(x,top,331,129,dim,1.6,true);
        C(331,129,4,blue);
        const letter=(x0,y0,k)=>{
          const sw=k*Math.min(3,1.15*h),w=k*(6+1.55*h);
          L(x0,y0,x0,y0+6*h*k,ink,sw);
          for(const i of [0,.5,1])L(x0,y0+i*6*h*k,x0+w*(i===.5?.7:1),y0+i*6*h*k,ink,sw);
        };
        L(x,top,x+11,top,gold,1.5);letter(x+10,top,1);
        C(x,top,7,gold,bg);
        L(x-4,top,x+4,top,bg,1.7);L(x,top-4,x,top+4,bg,1.7);
        if(h<=3){
          R(114,30,116,73,bg,steel,11);
          letter(138,66-9*h,3);W(201,66,"×3",dim,17);
        }
        L(31,145,318,145,dim,3);
        for(let j=10;j<=120;j+=5)L(length(j),145,length(j),j%20?151:155,dim,1.5);
        L(x,132,x,145,gold,4);R(x-11,138,22,14,blue,bg,4);
        W(112,178,d+" cm",gold,18);W(275,178,h+" mm",ink,18);
        // Enlarged eye inset. On-axis rays focus at q=1/(P−1/p).
        P(line(36,t=>[408+47*Math.cos(2*pi*t),99+70*Math.sin(2*pi*t)]),blue,2,bg,true);
        P(line(32,t=>[381+10*Math.cos(2*pi*t),99+49*Math.sin(2*pi*t)]),blue,2,steel,true);
        L(438,49,438,149,dim,5);
        if(tested){
          const p=clamp(required(d),min,max),q=50/(p-100/d),c=p===required(d)?mint:red;
          const enter=Math.min(1,replay*2),exit=Math.max(0,2*replay-1),height=14*project(d,h);
          for(const s of [-1,1]){
            L(351,99+s*33*(1-60/(57*d)),351+30*enter,99+s*33*(1-60*(1-enter)/(57*d)),c,2);
            if(exit>0){
              const u=381+57*exit,v=99+s*33*(1-exit/q);
              L(381,99+s*33,u,v,c,2);C(u,v,2,c);
            }
          }
          L(351,99-30*height/57,351+30*enter,99-30*(1-enter)*height/57,gold,1.8);
          if(exit>0)L(381,99,381+57*exit,99+exit*height,gold,1.8);
          if(exit===1&&p===required(d)){
            L(438,99,438,99+height,gold,5);C(438,99,3,c);
            W(407,182,"h′ "+F(project(d,h))+" mm",gold,17);
          }
          if(enter===1)W(260,15,F(p)+" D",c,17);
          if(exit===1)W(108,15,"q = "+F(20*q)+" mm",c,17);
        }
      }
    };
  });

  kit.field("brewster-angle","瞄準無反光出口",v=>{
    const [n1,n2,below,above]=[[1.5,1,12,8],[1,1.5,12,12],[4/3,1,16,12]][v];
    const trace=x=>{
      const i=Math.atan(x/below),s=n1*Math.sin(i)/n2;
      if(s>=1)return null;
      const r=Math.asin(s),a=n2*Math.cos(i),b=n1*Math.cos(r);
      return {r,hit:above*Math.tan(r),power:((a-b)/(a+b))**2};
    };
    const name=n=>n===4/3?"4/3":String(n);
    return {
      prompt:"下、上介質折射率 "+name(n1)+"、"+name(n2)+"。p 偏振光從下方 "+below+" cm 瞄準界面中央，接收器在上方 "+above+" cm。移動兩者，讓反射為零且接住折射光。",
      hint:"反射為零時，入射角的正切等於上層折射率除以下層折射率。折射角是入射角的餘角。",
      why:"布魯斯特角取決於傳播方向。若調換光源和接收器，原先的入射角和折射角會怎樣交換？",
      axes:[{label:"光源向左（cm）",choices:range(2,22,2),rail:true,start:2},
        {label:"接收向右（cm）",choices:range(2,22,2),rail:true,start:4}],
      gesture:"從左下向右上劃出預期光路，兩端方向都從界面中心量。也可分別旋轉兩臂。右下短虛線標出反射方向，驗光後再看綠色折射線。",
      action:"檢查反射",
      aim(x,y,values,g){
        const side=(u,w)=>{
          if(Math.hypot(u-240,w-100)<30)return null;
          if(w>105&&u>=110&&u<240)return 0;
          if(w<95&&u>=240&&u<=371)return 1;
          return null;
        };
        const setting=(i,u,w)=>{
          const h=i?above:below,d=Math.abs(w-100);
          // On a physical rail, sideways motion should not amplify a
          // small vertical touch error. Away from it, follow the ray.
          return pick(Math.abs(d-5*h)<=6?Math.abs(u-240)/10-1:Math.abs(u-240)*h/(2*Math.max(d,1))-1,11);
        };
        if(g.first){
          g.arm=side(g.x,g.y);
          if(g.arm!=null)g.from=setting(g.arm,g.x,g.y);
        }
        if(g.arm==null)return null;
        const i=side(x,y);
        if(i==null)return [g.arm,g.from];
        if(i===g.arm)return [i,setting(i,x,y)];
        return [[g.arm,g.from],[i,setting(i,x,y)]];
      },
      judge([x,u]){
        const beam=trace(x);
        if(!beam)return [false,"發生全反射，沒有折射光。把光源往法線移。"];
        const dark=beam.power<1e-10,ok=dark&&Math.abs(beam.hit-u)<1e-8;
        return [ok,"反射 "+F(Math.round(beam.power*1e6)/1e4)+"%。"+(ok?"反射消失，接收器也對準了。":!dark?"先讓反射方向與折射方向互相垂直。":beam.hit>u?"折射光落在接收器右邊。":"折射光落在接收器左邊。")];
      },
      motion:{ms:2650,labels:["沿入射線前進","到達介質界面","檢查反光和收光"]},
      draw({L,R,C,W,P,A,gold,blue,ink,mint,dim,steel,bg},[x,u],tested,replay=1){
        const low=100+below*5,top=100-above*5,a=240-5*x,b=240+5*u;
        R(8,100,464,93,"#183e55","none",0);L(8,100,472,100,blue,2);
        L(240,13,240,189,dim,1.5,true);
        L(118,low,240,low,dim,3);L(240,top,362,top,dim,3);
        for(let z=1;z<=11;z++){
          L(240-10*z,low+2,240-10*z,low+7,dim,1.3);
          L(240+10*z,top-2,240+10*z,top-7,dim,1.3);
        }
        // 兩臂以界面交點為支點，虛線只表示預測與對稱方向，不預畫折射結果。
        const ray=(angle,d,s)=>[240+s*d*Math.sin(angle),100-s*d*Math.cos(angle)];
        const i=Math.atan(x/below),r=Math.atan(u/above);
        for(const [s,a,c]of [[-1,i,gold],[1,r,blue]]){
          P(line(28,t=>ray(a*t,33,s)),c,2);
          C(...ray(a,33,s),4,c,bg);
        }
        L(240,100,b,top,blue,1.7,true);
        L(240,100,240+50*Math.sin(i),100+50*Math.cos(i),dim,1.6,true);
        C(240,100,4,ink,bg);
        const approach=tested?Math.min(2*replay,1):1,exit=Math.max(0,2*replay-1);
        A(a,low,a+(240-a)*approach,low+(100-low)*approach,gold,3);C(a,low,8,gold,bg);
        R(b-9,top-9,18,18,steel,blue);C(b,top,5,blue);
        W(61,74,"n = "+name(n2),ink,17);W(61,125,"n = "+name(n1),ink,17);
        W(60,169,x+" cm",gold,18);W(426,top,u+" cm",blue,18);
        if(tested){
          const beam=trace(x);
          if(exit>0&&(!beam||beam.power>1e-10))A(240,100,240+5*x*exit,100+(low-100)*exit,dim,2);
          if(exit===1)W(78,29,"Rₚ = "+F(beam?Math.round(beam.power*1e6)/1e4:100)+"%",ink,17);
          if(beam){
            const k=Math.min(1,148/(5*beam.hit));
            L(240,100,240+5*k*beam.hit*exit,100+(top-100)*k*exit,mint,2.5);
            if(k===1&&exit===1){
              C(240+5*beam.hit,top,4,mint,bg);
              if(Math.abs(beam.hit-u)<1e-8)C(b,top,12,"none",mint,2);
              if(beam.power<1e-10){
                const s=14*Math.sin(beam.r),c=14*Math.cos(beam.r);
                P([[240+s,100-c],[240+s+c,100+s-c],[240+c,100+s]],mint,2);
              }
            }
          }
        }
      }
    };
  });
})(window.ProbeLab);
